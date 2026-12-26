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
  const dm: any = await import('../../../shared/domain/index.ts');
  const { trangThaiYThuc }: any = await import('../yThuc/trangThai.ts');
  const { setConfig } = await import('../demoConfig.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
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
}
