/**
 * PHÉP KIỂM ĐỢT 40b, PR 1 (N479, N492 ①, N494, N499 ④): cột và ô "Đề xuất nâng bậc", câu hay dùng theo nhóm, Khôi phục vi phạm máy tự rút có Hoàn tác,
 * tin vi phạm cho TVV nói rõ vi phạm nào. Mỗi ca chạy trong giao dịch cuộn lại, đồng hồ demo đứng sau mốc `CHO_MAI_TU_NGAY_GHI`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot40bTests(t: YThucTestKit) {
  const { assert, conn, P, classId, addDays } = t as any;
  console.log('\nĐợt 40b · đề xuất nâng bậc · câu hay dùng · Khôi phục vi phạm máy rút · tin TVV');

  const { default: SqliteDb } = await import('libsql');
  const { migratePrDot40b } = await import('../migrate/prDot40b.ts');
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const SCHEMA = fs.readFileSync(path.join(REPO, 'server/src/schema.sql'), 'utf8').replace(/\r\n/g, '\n');

  (t as any).check('40b-1a · migrate: DB cũ và DB mới cùng cột, cùng thứ tự; chạy lần hai không đổi; dòng cũ = 0', () => {
    const cot = (d: any) => JSON.stringify((d.prepare('PRAGMA table_info(violations)').all() as any[]).map((c) => [c.name, c.type, c.notnull, c.dflt_value]));
    const cat = SCHEMA.replace(/,\n  -- Đợt 40b[^\n]*\n  de_xuat_nang_bac [^\n]*\n\);/, '\n);');
    assert(cat !== SCHEMA && !cat.includes('de_xuat_nang_bac'), 'bộ cắt schema.sql');
    const cu = new SqliteDb(':memory:'), moi = new SqliteDb(':memory:');
    cu.exec(cat); moi.exec(SCHEMA);
    cu.exec('PRAGMA foreign_keys = OFF');
    cu.exec(`INSERT INTO violations (id, student_id, category, occurred_on, reported_on, reported_by, description, created_at) VALUES (1, 1, 'homework', '2026-12-01', '2026-12-01', 1, '', '2026-12-01T00:00:00.000Z')`);
    const a: string[] = [], b: string[] = [], c: string[] = [];
    migratePrDot40b(cu, a); migratePrDot40b(cu, b); migratePrDot40b(conn, c);
    assert(a.length === 1 && b.length === 0 && c.length === 0, `${a} | ${b} | ${c}`);
    assert(cot(cu) === cot(moi), `lệch cột: ${cot(cu)} / ${cot(moi)}`);
    assert((cu.prepare('SELECT de_xuat_nang_bac AS x FROM violations WHERE id = 1').get() as any).x === 0, 'dòng cũ = 0');
  });

  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const board: any = await import('../yThuc/board.ts');
  const pt: any = await import('../phanTich/yThucPhanTich.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { trangThaiYThuc }: any = await import('../yThuc/trangThai.ts');
  const { setConfig } = await import('../demoConfig.ts');
  const { xoaNho, soCauSql, trongBoNho }: any = await import('../platform/nguCanhRequest.ts');
  const { TRAN_GHI_LO }: any = await import('./tocDoDuong.ts');
  const TODAY: string = t.TODAY > dm.CHO_MAI_TU_NGAY_GHI ? t.TODAY : addDays(dm.CHO_MAI_TU_NGAY_GHI, 1);
  const check = (ten: string, fn: () => void) => (t as any).check(ten, () => { conn.exec('BEGIN IMMEDIATE'); try { setConfig('demo_date', TODAY); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } });
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const gvbm = P.w1Teacher, gvcn = P.coreTeacher, lop = classId('MB FT 101');
  const assertThrows = (fn: () => unknown, re: RegExp, chu: string, ma?: number) => {
    try { fn(); } catch (e: any) { assert(re.test(e.message) && (!ma || e.status === ma), `${chu}: ${e.status} ${e.message}`); return; }
    assert(false, `${chu}: không bị chặn`);
  };
  const taiKhoan = (role: string, ten: string, cn = 'MB') => loadPrincipal(accounts.createAccount(P.admin, { email: `d40b.${ten}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d40b-thu', fullName: `D40B ${ten}`, roles: [{ role, branches: [cn] }] }).userId as number);
  const tvv = taiKhoan('consultant', 'tvv'), bpxl = taiKhoan('scheduler', 'bpxl');
  let dem = 0;
  const emMoi = (): number => {
    const ten = `D40B HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d40b-${ten}` } as any);
    const sid = mot('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, sid); xoaNho();
    return sid;
  };
  const ghi = (sid: number, o: Record<string, unknown> & { ai?: any; ngay?: number } = {}): number => {
    const { ai, ngay, ...con } = o;
    const r = viol.recordViolation(ai ?? gvbm, { studentId: sid, category: 'homework', ten: 'Không làm bài D40B', occurredOn: addDays(TODAY, ngay ?? 0), ...con }); xoaNho();
    return r.violation.id as number;
  };
  const em = (sid: number) => { xoaNho(); return trangThaiYThuc([sid], TODAY).get(sid); };
  const cot = (id: number, c: string) => mot(`SELECT ${c} AS x FROM violations WHERE id = ?`, id).x;
  const dongBoard = (p: any, id: number) => { xoaNho(); return board.bangYThucLop(p, lop).dongThoiGian.find((x: any) => x.loai === 'vi-pham' && x.id === id); };

  // ---------------------------------------------------------------- Việc 2: GV đề xuất nâng bậc
  check('40b-2a · GV bộ môn đề xuất nâng bậc → cột 1, dòng bảng lớp và chi tiết có cờ; tin, bậc, 3 / 2, hạn y như lần ghi không cờ; GVCN, Head, Admin gửi cờ → 0', () => {
    const a = emMoi(), b = emMoi();
    const soTin = () => mot('SELECT COUNT(*) n FROM notifications').n as number;
    const t0 = soTin(), co = ghi(a, { deXuatNangBac: true }), t1 = soTin(), khong = ghi(b), t2 = soTin();
    assert(cot(co, 'de_xuat_nang_bac') === 1 && cot(khong, 'de_xuat_nang_bac') === 0, 'cột');
    assert(viol.loadViolation(co).deXuatNangBac === true && !('deXuatNangBac' in viol.loadViolation(khong)), 'ViolationView');
    assert(dongBoard(gvcn, co)?.deXuatNangBac === true && !dongBoard(gvcn, khong)?.deXuatNangBac, 'dòng bảng lớp');
    const cho = Object.values(board.bangYThucLop(gvcn, lop).nhom).flat().flatMap((x: any) => x.viPhamCho) as any[];
    assert(cho.find((v) => v.id === co)?.deXuatNangBac === true && !cho.find((v) => v.id === khong)?.deXuatNangBac, 'viPhamCho');
    const tt = (s: number) => { const x = em(s); return JSON.stringify([x.bac, x.soBatBuoc, x.han, x.hanXem, x.nhom]); };
    assert(t1 - t0 === t2 - t1 && tt(a) === tt(b), `tin ${t1 - t0} / ${t2 - t1}; ${tt(a)} / ${tt(b)}`);
    for (const [ten, ai] of [['GVCN', gvcn], ['Head', P.mbManager], ['Admin', P.admin]] as const) assert(cot(ghi(emMoi(), { ai, deXuatNangBac: true }), 'de_xuat_nang_bac') === 0, ten);
    const r = viol.recordViolations(gvbm, { studentIds: [a, b], lines: [{ category: 'conduct', ten: 'Nói chuyện D40B', occurredOn: TODAY }], deXuatNangBac: true, idempotencyKey: 'd40b-lo-2a' });
    assert(r.ok.length === 2 && r.ok.every((x: any) => cot(x.ids[0], 'de_xuat_nang_bac') === 1), 'ghi nhiều HV');
  });
  check('40b-2b · người ghi tắt cờ → 0 + lịch sử; GVCN sửa thì cờ còn, GVCN gửi cờ bị bỏ qua; xử lý xong thì dòng hết cờ; BPXL vẫn 403', () => {
    const sid = emMoi(), v = ghi(sid, { deXuatNangBac: true });
    viol.editViolation(gvcn, v, { ten: 'Không làm bài D40B, đã sửa', deXuatNangBac: false }); xoaNho();
    assert(cot(v, 'de_xuat_nang_bac') === 1, 'GVCN sửa làm mất cờ');
    viol.editViolation(gvbm, v, { deXuatNangBac: false }); xoaNho();
    const h = hang("SELECT old_value o, new_value n FROM violation_history WHERE violation_id = ? AND field = 'de_xuat_nang_bac'", v);
    assert(cot(v, 'de_xuat_nang_bac') === 0 && h.length === 1 && h[0].o === '1' && h[0].n === '0', JSON.stringify(h));
    const nhan = (n: string) => dm.nhanLichSuViPham({ id: 1, field: 'de_xuat_nang_bac', oldValue: null, newValue: n, actorUserId: 1, actorName: null, createdAt: '' });
    assert(nhan('1').moi === 'Đề xuất nâng bậc' && nhan('0').moi === 'Bỏ đề xuất nâng bậc' && !nhan('0').truong, 'nhãn lịch sử');
    viol.editViolation(gvbm, v, { deXuatNangBac: true }); xoaNho(); assert(cot(v, 'de_xuat_nang_bac') === 1, 'bật lại');
    xu.xacNhanXuLy(gvcn, sid, { violationIds: [v], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học D40B' }); xoaNho();
    assert(!viol.loadViolation(v).deXuatNangBac && !dongBoard(gvcn, v)?.deXuatNangBac, 'xử lý xong mà còn cờ');
    assertThrows(() => xu.yThucHocVien(bpxl, sid), /phạm vi/, 'BPXL xem Ý thức');
  });

  // ---------------------------------------------------------------- Việc 3: câu hay dùng theo nhóm
  (t as any).check('40b-3a · batTatCau: nối " · ", bấm lại thì gỡ, chỉ so nguyên đoạn, không phân biệt hoa thường, dọn dấu thừa', () => {
    const bt = dm.batTatCau as (a: string, b: string) => string;
    for (const [ten, cau, ra] of [['', 'Đi muộn', 'Đi muộn'], ['Đi muộn', 'Không nộp BTVN', 'Đi muộn · Không nộp BTVN'], ['Đi muộn · Không nộp BTVN', 'Đi muộn', 'Không nộp BTVN'],
      ['Đi muộn 20 phút', 'Đi muộn', 'Đi muộn 20 phút · Đi muộn'], ['đi muộn', 'Đi muộn', ''], ['Đi muộn · ', 'Về sớm', 'Đi muộn · Về sớm'], [' · Đi muộn ·', 'Đi muộn', '']])
      assert(bt(ten, cau) === ra, `«${ten}» + «${cau}» → «${bt(ten, cau)}»`);
  });
  check('40b-3b · hai nhóm một lần ghi = một vi phạm, đếm 1 vào 3 / 2; lọc và Phân tích thấy ở cả hai nhóm; sửa về một nhóm thì nhom_ds rỗng', () => {
    const sid = emMoi(); ghi(sid, { ngay: -1 });
    const f = { from: addDays(TODAY, -13), to: TODAY, ct: null, branchId: null };
    const dem2 = () => { xoaNho(); return ['attendance', 'homework'].map((n) => pt.oYThucPhanTich(P.mbManager, { ...f, dong: `lop:${lop}|${n}`, cot: 'vi-pham' }).n).join(); };
    const [a0, b0] = dem2().split(',').map(Number), v = ghi(sid, { category: undefined, categories: ['homework', 'attendance'] });
    const r = mot('SELECT category, nhom_ds FROM violations WHERE id = ?', v);
    assert(r.category === 'attendance' && r.nhom_ds === 'attendance,homework', JSON.stringify(r));   // thứ tự theo `VIOLATION_CATEGORIES`
    assert(em(sid).soBatBuoc === 0 && em(sid).soMoi === 2, `đếm ${em(sid).soBatBuoc} / ${em(sid).soMoi}`);
    for (const n of ['attendance', 'homework']) assert(viol.listViolations(gvcn, { studentId: sid, category: n }).rows.some((x: any) => x.id === v), `lọc ${n}`);
    assert(dem2() === `${a0 + 1},${b0 + 1}`, `Phân tích: ${a0},${b0} → ${dem2()}`);
    viol.editViolation(gvbm, v, { categories: ['homework'] }); assert(cot(v, 'nhom_ds') === null, 'sửa về một nhóm');
  });

  // ---------------------------------------------------------------- Việc 4: Khôi phục vi phạm máy tự rút
  const tl: any = await import('../yThuc/traLai.ts');
  const tqh: any = await import('../yThuc/tuyenQuaHan.ts');
  const cn = mot('SELECT branch_id FROM classes WHERE id = ?', lop).branch_id as number;
  const NOTE = 'Nhắc nhở HV sau giờ học D40B';
  const xacNhan = (sid: number, ids: number[]) => { const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: ids, performedOn: TODAY, performerName: null, note: NOTE }).id as number; xoaNho(); return m; };
  /** TVV trả lại `v`, GV im lặng quá mốc → lượt đêm của máy rút. */
  const mayRut = (v: number) => {
    const t1 = tl.traLai(tvv, { lyDo: 'Ghi rõ HV thiếu bài nào D40B', violationId: v }).id as number;
    conn.prepare('UPDATE vi_pham_tra_lai SET han = ? WHERE id = ?').run(addDays(TODAY, -3), t1); xoaNho();
    tqh.tuyenQuaHanChiNhanh(cn, TODAY); xoaNho();
    assert(cot(v, 'rut_luc') !== null, 'máy chưa rút');
  };
  /** HV có một vi phạm máy đã rút (ghi từ 12 ngày trước), lần xử lý chỉ có nó nên đã huỷ. */
  const daRut = (o: Record<string, unknown> = {}) => {
    const sid = emMoi();
    conn.prepare("UPDATE enrollments SET started_at = ? WHERE student_id = ?").run(addDays(TODAY, -40), sid);
    const v = ghi(sid, { ngay: -3, ten: 'Vi phạm bị rút D40B', ...o });
    conn.prepare('UPDATE violations SET reported_on = ? WHERE id = ?').run(addDays(TODAY, -3), v); xoaNho();
    const mid = xacNhan(sid, [v]); mayRut(v);
    return { sid, v, mid };
  };
  const dongVp = (id: number) => JSON.stringify(mot('SELECT * FROM violations WHERE id = ?', id));
  const tinKhoa = (k: string) => hang('SELECT * FROM notifications WHERE dedup_key = ?', k);
  const khoiPhuc = (p: any, id: number) => { const r = xu.khoiPhucViPham(p, id); xoaNho(); return r; };
  const hoanTac = (p: any, id: number) => { const r = xu.hoanTacKhoiPhuc(p, id); xoaNho(); return r; };

  check('40b-4a · Khôi phục: đủ 3 / 2 → bắt buộc, GVCN đúng một tin, tin "máy rút" chưa đọc gỡ, hạn tính từ hôm nay; Hoàn tác: dòng vi phạm y từng cột, tin về như cũ', () => {
    const { sid, v } = daRut(); ghi(sid, { ngay: -1 }); ghi(sid);
    const truoc = dongVp(v), kb = `yt-bat-buoc:${sid}:${TODAY}`, kr = `vp-rut:${v}`;
    assert(em(sid).soBatBuoc === 0 && em(sid).soMoi === 2, `trước: ${em(sid).soBatBuoc} / ${em(sid).soMoi}`);
    const rut0 = JSON.stringify(tinKhoa(kr)), tvv0 = mot('SELECT COUNT(*) n FROM notifications WHERE user_id = ?', tvv.userId).n;
    assert(tinKhoa(kr).length === 1 && tinKhoa(kb).length === 0, 'tin trước');
    const r = khoiPhuc(gvbm, v);
    assert(em(sid).soBatBuoc === 3 && r.violation.nhanTrangThai !== 'Đã rút · GV không phản hồi' && !r.violation.rutLuc && cot(v, 'chi_nhac') === 0, `sau: ${em(sid).soBatBuoc} ${r.violation.nhanTrangThai}`);
    assert(tinKhoa(kb).length === 1 && tinKhoa(kb)[0].user_id === gvcn.userId && tinKhoa(kr).length === 0, 'tin sau');
    assert(mot('SELECT COUNT(*) n FROM notifications WHERE user_id = ?', tvv.userId).n === tvv0, 'TVV nhận tin lần hai');
    assert(cot(v, 'phan_hoi_ngay') === JSON.parse(truoc).phan_hoi_ngay, 'đổi phan_hoi_ngay');
    hoanTac(gvbm, v);
    assert(dongVp(v) === truoc, `dòng khác:\n${truoc}\n${dongVp(v)}`);
    assert(em(sid).soBatBuoc === 0 && em(sid).soMoi === 2 && tinKhoa(kb).length === 0 && JSON.stringify(tinKhoa(kr)) === rut0, 'sau Hoàn tác');
    const ls = hang("SELECT field, old_value o, new_value n, reason r FROM violation_history WHERE violation_id = ? AND field IN ('rut', 'khoi_phuc') ORDER BY id", v);
    assert(ls.length === 3 && ls[0].field === 'rut' && ls[0].o === '0' && ls[0].n && ls[1].n && ls[2].n === null && ls[2].r === 'Hoàn tác', JSON.stringify(ls));
    const n = dm.nhanLichSuViPham({ id: 1, field: 'rut', oldValue: '0', newValue: 'x', actorUserId: null, actorName: null, createdAt: '' });
    assert(n.moi === 'Hệ thống rút · GV không phản hồi' && !n.truong, 'nhãn lịch sử');
  });
  check('40b-4a2 · hạn đếm từ ngày Khôi phục dù ghi từ lâu, kể cả khi bắt buộc; Hoàn tác thì HV hết việc, dòng giao việc không còn mở', () => {
    const { sid, v } = daRut();
    conn.prepare('UPDATE violations SET occurred_on = ?1, reported_on = ?1, han_xu_ly = ?2 WHERE id = ?3').run(addDays(TODAY, -12), addDays(TODAY, -8), v);
    conn.prepare("INSERT OR REPLACE INTO viec_xu_ly (id, student_id, tao_luc, trang_thai) VALUES (?, ?, ?, 'xong')").run(sid, sid, new Date().toISOString()); xoaNho();
    const truoc = dongVp(v), nayVN = dm.ngayTheoGioVN(new Date().toISOString()), moc = nayVN > TODAY ? TODAY : nayVN;
    khoiPhuc(gvcn, v);
    const han = dm.hanTheoNgay(moc, 5);
    assert(em(sid).soMoi === 1 && em(sid).viPham.get(v).t === 'moi' && em(sid).viPham.get(v).han === han && cot(v, 'han_xu_ly') === han, `${JSON.stringify(em(sid).viPham.get(v))} ${cot(v, 'han_xu_ly')} / ${han}`);
    conn.prepare("UPDATE viec_xu_ly SET trang_thai = 'mo' WHERE id = ?").run(sid);
    hoanTac(gvcn, v);
    assert(dongVp(v) === truoc && em(sid).soMoi === 0 && mot('SELECT trang_thai t FROM viec_xu_ly WHERE id = ?', sid).t !== 'mo', 'sau Hoàn tác');
    for (const n of [-11, -10]) { const w = ghi(sid, { ngay: n }); conn.prepare('UPDATE violations SET reported_on = ?, ghi_nhan_luc = ? WHERE id = ?').run(addDays(TODAY, -9), new Date().toISOString(), w); }
    khoiPhuc(gvcn, v);
    const k = em(sid).viPham.get(v);
    assert(k.t === 'can_xu_ly' && k.han === han, `bắt buộc: ${JSON.stringify(k)} / ${han}`);
  });
  check('40b-4f · Khôi phục khi chưa tới mức bắt buộc: GVCN một tin Vi phạm mới, TVV không; Hoàn tác thì gỡ; GVCN tự khôi phục, nhắc nhở cũ: không tin', () => {
    const { sid, v } = daRut(), kc = `vp-cn:[${v}]`, truoc = JSON.stringify(tinKhoa(kc)), tvv0 = mot('SELECT COUNT(*) n FROM notifications WHERE user_id = ?', tvv.userId).n;
    khoiPhuc(gvbm, v);
    const ds = tinKhoa(kc);
    assert(em(sid).soBatBuoc === 0 && ds.length === 1 && ds[0].user_id === gvcn.userId && ds[0].read_at === null && JSON.stringify(ds) !== truoc, `tin GVCN: ${JSON.stringify(ds)}`);
    assert(mot('SELECT COUNT(*) n FROM notifications WHERE user_id = ?', tvv.userId).n === tvv0, 'TVV có tin');
    hoanTac(gvbm, v);
    assert(JSON.stringify(tinKhoa(kc)) === truoc, 'Hoàn tác chưa trả tin');
    khoiPhuc(gvcn, v);
    assert(JSON.stringify(tinKhoa(kc)) === truoc, 'GVCN tự khôi phục mà có tin');
  });
  check('40b-4g · sửa thẳng vi phạm máy rút thành vi phạm thường: hạn cũng đếm từ hôm nay, không quá hạn ngay', () => {
    const { sid, v } = daRut();
    conn.prepare('UPDATE violations SET occurred_on = ?1, reported_on = ?1, han_xu_ly = ?1 WHERE id = ?2').run(addDays(TODAY, -12), v); xoaNho();
    viol.editViolation(gvbm, v, { chiNhac: false }); xoaNho();
    assert(cot(v, 'rut_luc') === null && cot(v, 'khoi_phuc_luc') !== null && em(sid).viPham.get(v).han >= TODAY, `${JSON.stringify(em(sid).viPham.get(v))}`);
  });
  check('40b-4b · quyền: người ghi còn dạy, GVCN, Head, Admin được; người ghi đã thôi dạy, GV khác, TVV, BPXL, GVCN lớp khác, Head chi nhánh khác → 403, dòng không đổi; lộ trình cũ 403', () => {
    const { sid, v } = daRut();
    const co = (p: any): boolean => { xoaNho(); return !!xu.yThucHocVien(p, sid).dongThoiGian.find((x: any) => x.loai === 'vi-pham' && x.id === v)?.coTheKhoiPhuc; };
    for (const [ten, p] of [['người ghi', gvbm], ['GVCN', gvcn], ['Head', P.mbManager], ['Admin', P.admin]] as const) {
      assert(co(p) && !!dongBoard(p, v)?.coTheKhoiPhuc, `${ten}: thiếu cờ`); khoiPhuc(p, v); assert(!co(p), `${ten}: còn cờ`); hoanTac(p, v);
    }
    const khac = [P.sTeacher, P.lrTeacher, P.w2Teacher, P.subjectTeacher].find((x: any) => x.userId !== gvbm.userId && x.userId !== gvcn.userId);
    const gvcnKhac = loadPrincipal(mot(`SELECT a.user_id u FROM teacher_assignments a WHERE a.is_core = 1 AND a.status = 'active' AND a.class_id != ?1
      AND NOT EXISTS (SELECT 1 FROM teacher_assignments b WHERE b.user_id = a.user_id AND b.class_id = ?1) AND NOT EXISTS (SELECT 1 FROM user_roles r JOIN roles l ON l.id = r.role_id WHERE r.user_id = a.user_id AND l.key != 'teacher') LIMIT 1`, lop).u);
    const truoc = dongVp(v);
    const chan = (ten: string, p: any) => { assertThrows(() => xu.khoiPhucViPham(p, v), /./, ten, 403); assert(dongVp(v) === truoc, `${ten}: dòng đổi`); };
    for (const [ten, p] of [['GV khác', khac], ['TVV', tvv], ['BPXL', bpxl], ['GVCN lớp khác', gvcnKhac], ['Head chi nhánh khác', P.cpManager]] as const) chan(ten, p);
    assert(!co(khac) && !co(tvv), 'GV khác, TVV có cờ');
    khoiPhuc(gvcn, v); assertThrows(() => xu.hoanTacKhoiPhuc(khac, v), /./, 'GV khác Hoàn tác', 403); hoanTac(gvcn, v);
    conn.exec('SAVEPOINT q');
    conn.prepare("UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id = ?").run(addDays(TODAY, -1), lop, gvbm.userId); xoaNho();
    chan('người ghi đã thôi dạy', loadPrincipal(gvbm.userId));
    conn.exec('ROLLBACK TO q'); xoaNho();
    const c = mot("SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid);
    conn.prepare("UPDATE learning_cycles SET status = 'completed' WHERE id = ?").run(c.id);
    const { id: _, ...con } = { ...c, seq: c.seq + 1 }, cotLt = Object.keys(con);
    conn.prepare(`INSERT INTO learning_cycles (${cotLt.join(', ')}) VALUES (${cotLt.map(() => '?').join(', ')})`).run(...Object.values(con)); xoaNho();
    chan('lộ trình cũ', gvcn); chan('lộ trình cũ, Admin', P.admin);
    assert(!xu.yThucHocVien(gvcn, sid, { loTrinh: c.id }).dongThoiGian.some((x: any) => x.coTheKhoiPhuc), 'lộ trình cũ có cờ');
  });
  check('40b-4c · hai lần → 409; đã xử lý, đã sửa, đã ghi nhận, đang bị trả lại, quá 15 phút → Hoàn tác 409 và giữ nguyên; Hoàn tác xong Khôi phục lại được', () => {
    const { sid, v } = daRut();
    const thu = (ten: string, fn: () => void) => { conn.exec('SAVEPOINT s'); xoaNho(); khoiPhuc(gvbm, v); fn(); const sau = dongVp(v); assertThrows(() => xu.hoanTacKhoiPhuc(gvbm, v), /./, ten, 409); assert(dongVp(v) === sau, `${ten}: dòng đổi`); conn.exec('ROLLBACK TO s'); xoaNho(); };
    thu('đã xử lý', () => { const m = xacNhan(sid, [v]); assertThrows(() => xu.hoanTacKhoiPhuc(gvbm, v), /./, 'đã xử lý', 409); assert(mot('SELECT COUNT(*) n FROM measure_violations WHERE measure_id = ?', m).n === 1, 'lần xử lý mất vi phạm'); });
    thu('đã sửa tên', () => { viol.editViolation(gvcn, v, { ten: 'Tên sửa giữa chừng D40B' }); xoaNho(); });
    thu('đã ghi nhận', () => { xu.chiGhiNhan(gvcn, sid); xoaNho(); });
    thu('đang bị trả lại', () => { tl.traLai(gvcn, { lyDo: 'Ghi rõ HV thiếu bài nào D40B', violationId: v }); xoaNho(); });
    thu('quá 15 phút', () => {
      const cu = new Date(Date.now() - 16 * 60_000).toISOString();
      conn.prepare("UPDATE ghi_dao SET luc = ? WHERE loai = 'khoi_phuc_rut' AND doi_tuong_id = ?").run(cu, v); conn.prepare('UPDATE violations SET khoi_phuc_luc = ? WHERE id = ?').run(cu, v); xoaNho();
      assertThrows(() => xu.hoanTacKhoiPhuc(gvbm, v), /Quá thời gian/, 'quá 15 phút', 409);
    });
    khoiPhuc(gvbm, v);
    for (const p of [gvbm, gvcn]) assertThrows(() => xu.khoiPhucViPham(p, v), /./, 'lần hai', 409);
    hoanTac(gvbm, v); assertThrows(() => xu.hoanTacKhoiPhuc(gvbm, v), /./, 'Hoàn tác hai lần', 409);
    khoiPhuc(gvcn, v); assert(em(sid).soMoi === 1, 'Khôi phục lại');
    /* Ghi nhận rồi Khôi phục từ Lịch sử (N158): Hoàn tác là của lần sau, không đụng lần máy rút. */
    xu.chiGhiNhan(gvcn, sid); xoaNho(); khoiPhuc(gvcn, v); hoanTac(gvcn, v);
    assert(cot(v, 'rut_luc') === null && em(sid).viPham.get(v).t === 'da_ghi_nhan', 'N158 sau Khôi phục');
  });
  check('40b-4d · lần đã huỷ vẫn huỷ, bậc không đổi, vi phạm ở Chờ xử lý; nhắc nhở cũ bị rút → về nhắc nhở, 3 / 2 không đổi', () => {
    const { sid, v, mid } = daRut(), bac = em(sid).bac;
    khoiPhuc(gvcn, v);
    assert(em(sid).bac === bac && mot('SELECT status s FROM discipline_measures WHERE id = ?', mid).s === 'huy' && em(sid).viPham.get(v).t === 'moi', `bậc ${bac} → ${em(sid).bac}`);
    const nhac = (cu: boolean) => {
      const s = emMoi(), a = ghi(s, { chiNhac: true, ngay: -1 }); ghi(s);
      conn.prepare('UPDATE violations SET rut_luc = ? WHERE id = ?').run(new Date().toISOString(), a);
      if (!cu) conn.prepare("INSERT INTO violation_history (violation_id, field, old_value, new_value, created_at) VALUES (?, 'rut', '1', 'x', ?)").run(a, new Date().toISOString());
      const bb = em(s).soBatBuoc, m = em(s).soMoi; khoiPhuc(gvbm, a);
      assert(cot(a, 'chi_nhac') === 1 && cot(a, 'rut_luc') === null && em(s).soBatBuoc === bb && em(s).soMoi === m && viol.loadViolation(a).nhanTrangThai === 'Nhắc nhở', `nhắc nhở (dòng ${cu ? 'cũ' : 'mới'})`);
      hoanTac(gvbm, a); assert(cot(a, 'rut_luc') !== null, 'Hoàn tác nhắc nhở');
    };
    nhac(true); nhac(false);
  });
  check('40b-4e · số câu: Khôi phục, Hoàn tác dưới trần; cờ ở bảng lớp thêm một câu cho cả lớp, không theo số HV, hồ sơ không theo số vi phạm đã rút', () => {
    const cau = (fn: () => unknown) => { xoaNho(); const s = soCauSql(); fn(); return soCauSql() - s; };
    const { sid, v } = daRut(); ghi(sid); ghi(sid);
    const kp = cau(() => xu.khoiPhucViPham(gvcn, v)), ht = cau(() => xu.hoanTacKhoiPhuc(gvcn, v));
    const ems = [emMoi(), emMoi(), emMoi()], ids = ems.flatMap((s) => [ghi(s, { chiNhac: true }), ghi(s, { chiNhac: true })]);
    const rut = (n: number) => { for (const id of ids.slice(0, n)) conn.prepare('UPDATE violations SET rut_luc = ? WHERE id = ?').run(new Date().toISOString(), id); xoaNho(); };
    const bang = (p: any) => cau(() => trongBoNho(() => board.bangYThucLop(p, lop))), hs = () => cau(() => trongBoNho(() => xu.yThucHocVien(gvcn, ems[0])));
    for (const p of [gvcn, gvbm, P.mbManager]) bang(p);
    const b0 = [gvcn, gvbm, P.mbManager].map(bang), h0 = hs(); rut(1); const h1 = hs(); rut(5); const b5 = [gvcn, gvbm, P.mbManager].map(bang);
    console.log(`    [đo] Khôi phục ${kp} · Hoàn tác ${ht} câu · bảng lớp GVCN, GV, Head ${b0} → ${b5} (3 HV, 5 dòng rút thêm) · hồ sơ ${h0} → ${h1}`);
    assert(kp <= TRAN_GHI_LO.khoiPhucRut && ht <= TRAN_GHI_LO.hoanTacKhoiPhucRut && b5.every((n, i) => n <= b0[i] + 1) && h1 <= h0 + 1, 'vượt trần');
  });

  // ---------------------------------------------------------------- Việc 5: tin cho TVV nói rõ vi phạm nào
  check('40b-5 · tin TVV: thân = tên vi phạm, mở đúng vi phạm; chưa có TVV → Lead; xoá vi phạm → tin mất; TVV tự ghi không tự nhận; nhiều vi phạm một HV, nhiều HV', () => {
    const tin = (u: number, sid?: number) => hang(`SELECT * FROM notifications WHERE user_id = ? AND dedup_key LIKE 'vp-tvv:%' ${sid ? 'AND entity_type = \'student\' AND entity_id = ' + sid : ''} ORDER BY id`, u);
    const soViec = () => mot("SELECT COUNT(*) n FROM viec_bao_ph WHERE trang_thai = 'mo'").n as number;
    const TEN = 'Không nộp BTVN Reading', a = emMoi(), v0 = soViec(), v = ghi(a, { ten: TEN, skill: 'reading' });
    const [x, ...du] = tin(tvv.userId, a);
    assert(x && !du.length && x.body === TEN && x.duong === `/hoc-vien/${a}?tab=y-thuc&vp=${v}` && soViec() === v0, JSON.stringify(x));
    assert(dm.docThamSoHoSo((k: string) => new URL(`http://x${x.duong}`).searchParams.get(k)).vp === v, 'đọc lại vp');
    assert(!hang("SELECT body, duong FROM notifications WHERE user_id = ? AND entity_id = ? AND dedup_key LIKE 'vp-cn:%'", gvcn.userId, a).some((y: any) => /vp=/.test(y.duong)), 'tin GVCN đổi đường');
    viol.deleteViolation(gvbm, v); xoaNho(); assert(!tin(tvv.userId, a).length, 'xoá mà tin còn');
    const lead = taiKhoan('lead_consultant', 'lead'), b = emMoi();
    conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(b); xoaNho();
    conn.prepare("UPDATE user_roles SET created_at = '2000-01-01' WHERE user_id = ?").run(lead.userId); xoaNho();
    ghi(b, { ten: TEN }); assert(tin(lead.userId, b).length === 1 && tin(lead.userId, b)[0].body === TEN, 'Lead không nhận');
    const c = emMoi(), e = emMoi();
    const r = viol.recordViolations(gvbm, { studentIds: [c], lines: [{ category: 'homework', ten: 'Tên một D40B', occurredOn: TODAY }, { category: 'conduct', ten: 'Tên hai D40B', occurredOn: TODAY }], idempotencyKey: 'd40b-5-c' });
    const y = tin(tvv.userId, c); assert(y.length === 1 && y[0].body === 'Tên một D40B · Tên hai D40B' && y[0].duong.endsWith(`&vp=${Math.max(...r.ok[0].ids)}`), JSON.stringify(y));
    viol.recordViolations(gvbm, { studentIds: [c, e], lines: [{ category: 'homework', ten: TEN, occurredOn: TODAY }], idempotencyKey: 'd40b-5-ce' });
    const z = tin(tvv.userId).at(-1); assert(z.entity_type === 'class' && Object.keys(JSON.parse(z.body).rieng).length === 2 && !/vp=/.test(z.duong), JSON.stringify(z));
    const tu = emMoi(); conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(gvbm.userId, tu); xoaNho();
    ghi(tu, { ten: TEN }); assert(!tin(gvbm.userId, tu).length, 'người ghi tự nhận');
  });

  // ---------------------------------------------------------------- PR 2, Việc 6: nút ở dòng Lịch sử, một hàm
  const web = (f: string) => fs.readFileSync(path.join(REPO, 'web/src', f), 'utf8').replace(/\r\n/g, '\n');
  const { nutLichSu, tangCuaDong, conXuLyDuoc } = dm;
  check('40b-6 · nút ở dòng Lịch sử: đã ghi nhận → Xử lý, máy rút có cờ → Khôi phục, đã xử lý / Dừng / Không xử lý / nhắc nhở / lộ trình cũ → không nút', () => {
    const nut = (x: any, canManage = true) => { const y = { loai: 'vi-pham', id: 1, trangThai: 'da_ghi_nhan', ...x }; return nutLichSu(y, conXuLyDuoc([y], 1), canManage); };
    assert(nut({}) === 'xu-ly' && nut({ trongChuoi: true }) === 'xu-ly', 'đã ghi nhận');
    for (const x of [{ trangThai: 'da_xu_ly' }, { trangThai: 'cho_duyet' }, { rutLuc: 'x' }, { chiNhac: true }, { dung: true }, { khongXuLy: { luc: 'x', lyDo: '', boiName: null } }, { trongChuoi: false }])
      assert(nut(x) === null, `phải không nút: ${JSON.stringify(x)}`);
    assert(nut({ rutLuc: 'x', coTheKhoiPhuc: true }) === 'khoi-phuc' && nut({ rutLuc: 'x', coTheKhoiPhuc: true }, false) === 'khoi-phuc' && nut({}, false) === null, 'quyền');
    assert(nutLichSu({ coTheKhoiPhuc: true }, false, true) === 'khoi-phuc', 'lần đã thu hồi'); assert(dm.khongTangBac('report_1', 1) && !dm.khongTangBac('report_1', 0) && !dm.khongTangBac('wl_3', 6) && web('modules/yThuc/TangViPham.tsx').includes("khongTangBac(x.kind, bac) ? "), 'đề xuất giữ bậc ghi "Không nâng bậc VP"');
    const tep = (fs.readdirSync(path.join(REPO, 'web/src'), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
    assert(!tep.some((f) => web(f).includes('Xử lý lại')), 'web có "Xử lý lại" (N494)');
    for (const f of ['ClassYThucCard', 'StudentYThucSection']) assert(/nutLichSu\(/.test(web(`modules/yThuc/${f}.tsx`) + web('modules/yThuc/TangViPham.tsx')) && /<LichSu(Vp|Lop) /.test(web(`modules/yThuc/${f}.tsx`)), `${f} chưa dùng chung Lịch sử`);
  });

  // ---------------------------------------------------------------- PR 2, Việc 7: bốn tầng ở Hồ sơ Lớp
  check('40b-7 · bốn tầng: mỗi vi phạm đúng một tầng; người ghi; trả lại → Đang chờ kèm người trả và lý do, GV gửi lại thì về Cần xử lý; hai hồ sơ cùng tầng; số câu', () => {
    const cho = emMoi(), v1 = ghi(cho), v2 = ghi(cho, { ten: 'Đi muộn D40B' });
    const gn = emMoi(), v3 = ghi(gn); xu.chiGhiNhan(gvcn, gn); xoaNho();
    const xong = emMoi(), v4 = ghi(xong), mid = xu.xacNhanXuLy(gvcn, xong, { violationIds: [v4], performedOn: TODAY, note: 'Đã đưa RP 1.1 cho HV' }).id; xoaNho();
    const { v: v5, sid: rut } = daRut();
    const bang = (p: any = gvcn) => { xoaNho(); return trongBoNho(() => board.bangYThucLop(p, lop)); };
    const dong = (sid: number, p: any = gvcn) => bang(p).dongThoiGian.filter((x: any) => x.studentId === sid);
    const tang = (sid: number, id: number, loai = 'vi-pham') => tangCuaDong(dong(sid).find((x: any) => x.loai === loai && x.id === id));
    assert(tang(cho, v1) === 'can' && tang(cho, v2) === 'can' && tang(gn, v3) === 'cho' && tang(rut, v5) === 'ls', 'can / cho / ls');
    assert(tang(xong, v4) === null && tang(xong, mid, 'xu-ly') === 'cho', 'vi phạm đã vào lần đi theo dòng của lần');
    /* Cả lớp: vi phạm có tầng riêng thì không nằm trong lần nào đang hiện, không có tầng thì phải nằm trong một lần. */
    const b = bang(), trongLan = new Set(b.dongThoiGian.flatMap((x: any) => (x.loai === 'xu-ly' && x.status !== 'thu_hoi' && x.status !== 'tu_choi' ? x.viPhamIds : [])));
    for (const x of b.dongThoiGian) if (x.loai === 'vi-pham' && x.trongChuoi !== false) assert((tangCuaDong(x) === null) === trongLan.has(x.id), `lặp hoặc rơi: ${JSON.stringify(x)}`);
    assert(dong(cho).every((x: any) => x.nguoiGhiId === gvbm.userId), 'người ghi');
    const cau = (fn: () => unknown) => { xoaNho(); const s = soCauSql(); fn(); return soCauSql() - s; };
    bang(); const c0 = cau(() => trongBoNho(() => board.bangYThucLop(gvcn, lop)));
    tl.traLai(gvcn, { violationId: v1, lyDo: 'Ghi rõ buổi nào giúp mình' }); xoaNho();
    const c1 = cau(() => trongBoNho(() => board.bangYThucLop(gvcn, lop))), t1 = dong(cho).find((x: any) => x.id === v1).traLai;
    console.log(`    [đo] bảng lớp ${c0} → ${c1} câu khi có vi phạm bị trả lại`);
    assert(c1 <= c0 + 1 && tang(cho, v1) === 'cho' && tang(cho, v2) === 'can', `trả lại: ${c0} → ${c1}`);
    assert(t1.lyDo === 'Ghi rõ buổi nào giúp mình' && t1.nguoi === mot('SELECT full_name t FROM users WHERE id = ?', gvcn.userId).t, JSON.stringify(t1));
    const hs = trongBoNho(() => xu.yThucHocVien(gvcn, cho)).dongThoiGian.find((x: any) => x.id === v1);
    assert(tangCuaDong(hs) === 'cho' && hs.traLai.lyDo === t1.lyDo, 'hồ sơ HV');
    tl.giuNguyenTraLai(gvbm, mot("SELECT id FROM vi_pham_tra_lai WHERE violation_id = ? AND trang_thai = 'mo'", v1).id, { traLoi: 'Buổi thứ Ba, có ảnh' });
    assert(tang(cho, v1) === 'can', 'GV gửi lại');
  });
  check('40b-7b · web lớp: bốn tầng theo thứ tự, tầng Bậc gập sẵn, Tìm HV bỏ dấu, nút theo quyền', () => {
    const s = web('modules/yThuc/ClassYThucCard.tsx'), vt = ['Cần xử lý', 'Đang chờ', 'Bậc của HV', 'Lịch sử'].map((x) => s.indexOf(`<TangVp`) >= 0 ? s.indexOf(`ten={t('${x}')}`) : -1);
    assert(vt.slice(0, 3).every((x, i) => x > 0 && (!i || x > vt[i - 1])) && s.indexOf('<LichSuLop') > vt[2], `thứ tự tầng ${vt}`);   // N641: tầng Lịch sử của lớp chia theo từng HV (`LichSuLop`)
    assert(/boDau\(/.test(s), 'tìm bỏ dấu');   // Đợt 42b: hết tab con, số cạnh tab lớn ở phép 42b2-5
    assert(/d\.canManage && \(d\.laGvcn \|\| !!viecVp\(sid\)\)/.test(s) && /d\.canRecord && <button/.test(s) && /t\('Khai cấp bậc'\)/.test(s) && /t\('Tôi ghi'\)/.test(s), 'nút theo quyền');
  });

  // ---------------------------------------------------------------- N487 ⑥: HV chưa có TVV, Head chỉ gán
  check('40b-8 · bước Trao đổi với PH của HV chưa có TVV: Head thấy "Gán TVV", chi nhánh không có TVV thì vẫn Ghi kết quả, GVCN và HV có TVV không đổi', () => {
    const o = (p: any, sid: number) => { xoaNho(); return trongBoNho(() => tuyen.tuyenCuaEm(p, sid)).chuoiTuyen.find((x: any) => x.dangO?.viec?.loai === 'bao_ph')?.dangO; };
    const lam = (tvvId: number | null) => { const s = emMoi(); conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvvId, s); xoaNho(); xu.xacNhanXuLy(gvcn, s, { violationIds: [ghi(s)], performedOn: TODAY, note: 'Đã đưa RP 1.1 cho HV' }); return s; };
    conn.prepare("UPDATE user_roles SET status = 'revoked' WHERE role_id IN (SELECT id FROM roles WHERE key = 'lead_consultant')").run(); xoaNho();
    const co = lam(tvv.userId), khong = lam(null);
    assert(o(P.mbManager, khong)?.ganTvv === true && !o(gvcn, khong)?.ganTvv && !o(P.mbManager, co)?.ganTvv, JSON.stringify(o(P.mbManager, khong)));
    conn.prepare("UPDATE user_roles SET status = 'revoked' WHERE role_id IN (SELECT id FROM roles WHERE key = 'consultant')").run();
    assert(o(P.mbManager, khong) && !o(P.mbManager, khong).ganTvv, 'chi nhánh không có TVV');
    assert(/o\.ganTvv && !o\.laToi \? t\('Gán TVV'\)/.test(web('modules/yThuc/DongYtHv.tsx')) && !/vua\?: boolean/.test(web('modules/yThuc/DongYtHv.tsx')), 'web');
  });
}
