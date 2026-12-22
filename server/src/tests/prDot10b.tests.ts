/**
 * Đợt 10, phần B (chủ SP 22/12): tên mới của mức vi phạm (N346), chữ "Đã huỷ" (N342), panel Chuyển lớp, Admin nhập hộ (N324),
 * "Dời MT theo" (N351), hai điểm màn Công việc (N353). Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot10bTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  console.log('\nĐợt 10 B · tên mức vi phạm, Đã huỷ, Chuyển lớp, nhập hộ, dời MT, Công việc');
  const { readFileSync, readdirSync } = await import('node:fs');
  const { join } = await import('node:path');
  const doc = (f: string) => readFileSync(join(process.cwd(), f), 'utf8').replace(/\r\n/g, '\n');
  const shared: any = await import('../../../shared/domain/index.ts');

  /* ---------------------------------------------------------------- Việc 9 (N346) */
  const { bacNgan, nhanLoaiXuLy, THANG } = shared;
  check('Dot10-9 · mỗi loại xử lý một tên mới; tên cũ đã lưu ra tên mới, gọi lại không đổi; Report 3, 6 và chữ khác để nguyên', () => {
    const ten: Record<string, string> = { report_1: 'RP 1.1', report_2: 'RP 1.2', wl_1: 'WL1', report_4_meeting: 'RP 2.1 + M', report_5: 'RP 2.2', wl_2: 'WL2', report_7: 'RP 3.1', report_8: 'RP 3.2', report_9: 'RP 3.3', report_12: 'RP 3.6', report_tiep: 'RP 3.1 trở lên', wl_3: 'WL3' };
    for (const [k, v] of Object.entries(ten)) assert(nhanLoaiXuLy(k) === v, `${k}: ${nhanLoaiXuLy(k)}`);
    assert(THANG.map((k: string) => nhanLoaiXuLy(k)).join(' · ') === 'RP 1.1 · RP 1.2 · WL1 · RP 2.1 + M · RP 2.2 · WL2', 'thang');
    const cu: Record<string, string> = {
      'Report 1': 'RP 1.1', RP1: 'RP 1.1', 'Report 2 bổ sung': 'RP 1.2 bổ sung', 'WL 1': 'WL1', WL1: 'WL1', 'Report 4 + Meeting CX/GĐCN': 'RP 2.1 + M', 'Report 4 + Meeting CX/GĐCN đã thu hồi': 'RP 2.1 + M đã thu hồi',
      'RP4+M': 'RP 2.1 + M', 'Report 5': 'RP 2.2', RP5: 'RP 2.2', 'WL 2': 'WL2', 'Report 7': 'RP 3.1', RP8: 'RP 3.2', 'Report 9': 'RP 3.3', 'WL 3': 'WL3', 'Report 3': 'Report 3', 'Report 6': 'Report 6',
      'Vi phạm · Report 1 · HV A (2)': 'Vi phạm · RP 1.1 · HV A (2)', 'Report 2 → Report 1': 'RP 1.2 → RP 1.1', 'Meeting CX/GĐCN': 'Meeting CX/GĐCN',
    };
    for (const [k, v] of Object.entries(cu)) { assert(bacNgan(k) === v, `${k} → ${bacNgan(k)}`); assert(bacNgan(bacNgan(k)) === v, `${k} gọi hai lần → ${bacNgan(bacNgan(k))}`); }
    assert(bacNgan(null) === '' && shared.bacDu('Report 4 + Meeting CX/GĐCN · 2') === 'RP\u00A02.1\u00A0+\u00A0M · 2' && shared.bacDu(shared.bacDu('RP1')) === 'RP\u00A01.1', 'rỗng không sập; chỗ hiện: dấu cách không ngắt');
  });
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  check('Dot10-9b · mô tả máy ghi tên bậc cũ vẫn là máy ghi; chữ người gõ giữ nguyên, kể cả khi có tên cũ', () => {
    const g = (kind: string, note: string) => bp.ghiChuNguoiGo({ kind, note }, ['Không làm bài', 'Đi trễ']);
    for (const [k, n] of [['report_1', '**Report 1** · Không làm bài, Đi trễ'], ['report_4_meeting', '**Report 4 + Meeting CX/GĐCN** · Đi trễ'], ['wl_1', '**WL 1**'], ['report_1', '**RP 1.1** · Đi trễ']]) assert(g(k, n) === '', `${n} → ${g(k, n)}`);
    for (const n of ['**Report 1** · Đã gặp phụ huynh', '**Report 2** · Đi trễ', 'Đã đưa Report 1 cho HV']) assert(g('report_1', n) === n, `${n} → ${g('report_1', n)}`);
  });
  check('Dot10-9c · việc cũ "Report 1" và việc mới "RP 1.1" gộp một bậc', () => {
    const ds = ['Report 1', 'RP 1.1'].map((nhan) => shared.veGiBaoPh({ nhan, viPham: true }));
    assert(ds[0] === 'Vi phạm · RP 1.1' && new Set(ds).size === 1, ds.join(' | '));
  });
  const tep = (d: string): string[] => readdirSync(join(process.cwd(), d), { withFileTypes: true }).flatMap((x) => x.name === 'tests' || /^migrate/i.test(x.name) ? [] : x.isDirectory() ? tep(`${d}/${x.name}`) : /\.tsx?$/.test(x.name) ? [`${d}/${x.name}`] : []);
  check('Dot10-9d · mã nguồn không còn tên bậc cũ ngoài chú thích, `bacNgan`, migrate; không nơi nào cắt "+ M"', () => {
    const sot: string[] = [];
    for (const f of ['shared', 'web/src', 'server/src'].flatMap(tep)) {
      const s = doc(f).replace(/\/\*[\s\S]*?\*\//g, (x) => x.replace(/[^\n]/g, '')).split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, ''));
      s.forEach((l, i) => { if (/\bReport \d|\bRP\d|\bWL \d/.test(l) && !/\.replace\(\/\\b\(\?:Report 4/.test(l)) sot.push(`${f}:${i + 1} ${l.trim().slice(0, 90)}`); });
    }
    assert(!sot.length, sot.join('\n'));
    assert(!/split\(' \+ '\)/.test(doc('web/src/modules/students/DanhSachHvLop.tsx')), 'chip bậc ở hồ sơ lớp đủ "+ M"');
  });

  /* ---------------------------------------------------------------- dùng chung cho các ca ghi DB */
  const { conn, P } = t as any;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { ensurePeriod }: any = await import('../platform/week.ts');
  const { ensureSkillRows }: any = await import('../fasttrack/skillSchedule.ts');
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const classId = (ma: string) => one('SELECT id FROM classes WHERE code = ?', ma).id as number;
  const dem = (b: string) => one(`SELECT COUNT(*) n FROM ${b}`).n as number;

  /* ---------------------------------------------------------------- Việc 7 (N342) */
  const attempts: any = await import('../fasttrack/attempts.ts');
  const regular: any = await import('../normal/regular.ts');
  /** Đưa mọi kỹ năng của lượt về tuần thi `tuan`, chưa điểm, chưa vắng. */
  const datTuan = (aid: number, tuan: string) => {
    const pid = ensurePeriod(tuan).id as number;
    ensureSkillRows(aid);
    conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ?').run(aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0 WHERE attempt_id = ?`).run(pid, aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', planned_period_id = ? WHERE id = ?`).run(pid, aid);
    xoaNho();
    return pid;
  };
  const luotCua = (lop: string, kind: string) => one(
    `SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
       JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'
      WHERE a.class_id = ? AND a.kind = ? AND a.status != 'cancelled' AND a.lich_su = 0
        AND a.cycle_id = (SELECT MAX(x.cycle_id) FROM assessment_attempts x WHERE x.student_id = a.student_id) ORDER BY a.id LIMIT 1`, classId(lop), kind)?.id as number;
  const kn = (aid: number, k: string) => one('SELECT * FROM attempt_skills WHERE attempt_id = ? AND skill = ?', aid, k);
  const diem = (aid: number, k: string) => one('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?', aid, k);
  check('Dot10-7 · Mock: "-" ở tuần thi cách 2 tuần = "Đã huỷ", không dời, không tính vắng, không Case / chuông; Khôi phục về ô chờ điểm; tuần gần vẫn dời', () => thu(() => {
    const a = luotCua('MB FT 101', 'mock'), W = datTuan(a, '2026-11-02');
    const truoc = [dem('sos_cases'), dem('notifications')];
    const r = attempts.saveScore(P.lrTeacher, a, 'listening', { noShow: true }, '2026-11-25');
    assert(shared.cauDaGhiVang('L', 'HV A', r.vang) === 'Đã huỷ L · HV A', JSON.stringify(r.vang));
    const lop = classId('MB FT 101');
    const o = (n: string) => (attempts.classScoreSheet(P.mbManager, lop, W, n) as any).rows.find((r: any) => r.attemptId === a).cells.find((c: any) => c.skill === 'listening');
    assert(o('2026-11-25').noShow?.text === 'Đã huỷ · không thi · Tuần W1 NOV', JSON.stringify(o('2026-11-25').noShow));
    assert(diem(a, 'listening').no_show_cu === 1 && kn(a, 'listening').absence_move_count === 0 && kn(a, 'listening').planned_period_id === W && kn(a, 'listening').sit_status === 'scheduled', 'dữ liệu như cũ');
    assert(JSON.stringify([dem('sos_cases'), dem('notifications')]) === JSON.stringify(truoc), 'không Case, không chuông');
    assert(attempts.saveScore(P.lrTeacher, a, 'listening', { noShow: false }, '2026-11-25').boKhongDuThi === true && !o('2026-11-25').noShow, 'Khôi phục về ô chờ điểm');
    const gan = attempts.saveScore(P.lrTeacher, a, 'listening', { noShow: true }, '2026-11-04').vang;
    assert(gan?.kq === 'doi' && /^Đã ghi vắng L · dời /.test(shared.cauDaGhiVang('L', undefined, gan)) && kn(a, 'listening').absence_move_count === 1, `tuần gần: ${JSON.stringify(gan)}`);
  }));
  check('Dot10-7b · lớp thường: cùng luật, cùng chữ; Khôi phục trả ô về chờ điểm, tuần đứng yên', () => thu(() => {
    const a = one(`SELECT a.id FROM assessment_attempts a JOIN classes c ON c.id = a.class_id JOIN students s ON s.id = a.student_id AND s.status = 'active' WHERE a.kind = 'progress' AND a.status != 'cancelled' AND c.status = 'active' ORDER BY a.id LIMIT 1`).id as number;
    const W = datTuan(a, '2026-11-02'), k = kn(a, 'listening') ? 'listening' : all('SELECT skill FROM attempt_skills WHERE attempt_id = ?', a)[0].skill;
    const r = regular.reportRegularNoShow(P.mbManager, a, k, true, '2026-11-25');
    assert(r.khongDuThi === true && !r.moved && diem(a, k).no_show_cu === 1 && kn(a, k).planned_period_id === W, JSON.stringify({ ...r, result: undefined }));
    const g = regular.reportRegularNoShow(P.mbManager, a, k, false, '2026-11-25');
    assert(!g.moved && !g.giuLich && diem(a, k).no_show_cu === 0 && kn(a, k).planned_period_id === W, 'Khôi phục');
    assert(regular.reportRegularNoShow(P.mbManager, a, k, true, '2026-11-04').moved === true, 'tuần gần vẫn dời');
  }));
  check('Dot10-7c · chip và chữ: "Đã huỷ" không thành việc còn nợ; mã nguồn hết chữ "Không dự thi"; ô vẫn bấm được, mục ⋯ là Khôi phục', () => {
    const o = { trangThai: 'co-lich', tuan: '2026-11-02', periodId: 1, doiTu: null, batBuoc: true, khoa: null, sit: 'scheduled', khongDuThi: true };
    const c = shared.chipDongKyNang(o, '2026-11-25'), n = shared.nhomKyNang({ listening: o }, '2026-11-25')[0];
    assert(c.chu === 'Đã huỷ' && c.tone === 'muted' && n.viec === 'đã huỷ' && n.kieu === 'chua-lich' && /đã huỷ · không thi/.test(n.title), JSON.stringify([c, n]));
    const sot = ['shared', 'web/src'].flatMap(tep).filter((f) => /không dự thi/i.test(doc(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '')));
    assert(!sot.length, sot.join(', '));
    const hop = doc('web/src/modules/fasttrack/HopNhapDiem.tsx');
    assert(/state === 'khong-du-thi'\) return \{ chu: t\('Đã huỷ'\), doc: .*kieu: 'huy' \}/.test(hop) && !/disabled=\{h\.kieu/.test(hop), 'ô Đã huỷ cùng dáng ô huỷ, không khoá');
    assert(/boKhongDuThi \? \[\{ key: 'bo-vang', nhan: t\('Khôi phục'\)/.test(doc('web/src/modules/fasttrack/HopNhapDiemHop.tsx')), 'mục ⋯ Khôi phục');
  });
  check('Dot10-8 · Học viên & Lớp: panel ⋯ do TRANG vẽ, ngoài danh sách; dòng HV chỉ gọi mở (Chuyển lớp "Ngay hôm nay" xong panel còn)', () => {
    const ds = doc('web/src/modules/students/DanhSachHvLop.tsx'), trang = doc('web/src/modules/students/StudentsPage.tsx'), hook = doc('web/src/modules/classes/thaoTacDongHocVien.tsx');
    const menu = ds.slice(ds.indexOf('function MenuEm('), ds.indexOf('const boDau'));
    assert(menu.length > 200 && !/useThaoTacDongHocVien\(|createPortal|panels/.test(menu) && !/useThaoTacDongHocVien\(/.test(ds), 'MenuEm không giữ hook, không vẽ panel');
    assert((trang.match(/useThaoTacDongHocVien\(/g) ?? []).length === 1 && /\n      \{thaoTac\.panels\}\n/.test(trang), 'trang vẽ panel ngoài mọi nhánh danh sách');
    assert(/const maLop = mo\?\.lop \?\? bang\.maLop/.test(hook) && (hook.match(/setMo\(\{ viec/g) ?? []).length === (hook.match(/setMo\(\{ viec[^;]*lop: (d\.maLop|mo\?\.lop)/g) ?? []).length + 1, 'mọi lần mở nhớ mã lớp lúc bấm (trừ `moCase` của hồ sơ lớp)');
  });

  /* ---------------------------------------------------------------- Việc 4 (N324) */
  const { loadPrincipal }: any = await import('../permissions.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const ck: any = await import('../normal/cuoiKhoa.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const ghiDe: any = await import('../worklist/ghiDe.ts');
  const theoDoi: any = await import('../worklist/theoDoiViec.ts');
  const hoSo: any = await import('../students/profile.ts');
  const cfg: any = await import('../demoConfig.ts');
  const { KHOA_MOC_BC_PH_VIEC_GV } = await import('../migrate/prBcPhViecGv.ts');
  const TODAY = cfg.demoToday() as string;
  const adminCua = (cn: string) => loadPrincipal(one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
    WHERE r.key = 'office_admin' AND b.code = ? ORDER BY ur.user_id LIMIT 1`, cn).id);
  const adMb = adminCua('MB'), adCp = adminCua('CP');
  let loiCuoi = '';
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { loiCuoi = String(e.message); return e.status ?? e.statusCode ?? 500; } };
  /** Đợt tháng 12 đang mở, việc Báo cáo PH của GV bật (như prN234). */
  const thuBc = (fn: () => void) => thu(() => {
    try { cfg.setConfig('demo_date', '2026-12-25'); cfg.setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2026-11-01'); xoaNho(); fn(); }
    finally { cfg.setConfig('demo_date', TODAY); }
  });
  /** Công việc + chuông của Admin: khoá dòng, số đếm, số tin. */
  const viecAdmin = () => { xoaNho(); const r = mw.myWork(adMb, {}); return JSON.stringify([(r.dong ?? r.items).map((x: any) => x.key).sort(), dem(`notifications WHERE user_id = ${adMb.userId}`)]); };
  check('Dot10-4 · Admin viết, sửa hộ Báo cáo PH ở chi nhánh mình; chi nhánh khác 403; lịch sử ghi tên Admin; việc của GV đóng như GV tự viết', () => thuBc(() => {
    const lop = classId('MB FT 101'), tr = bc.trangBaoCaoPh(adMb, lop, null);
    assert(tr.vietHo === true && tr.em.length && tr.phan.every((p: any) => !p.cuaToi), 'Admin viết hộ, không phần nào "của tôi"');
    const viec = () => { xoaNho(); return (mw.myWork(P.lrTeacher, {}).items as any[]).filter((x) => x.group === 'bao_cao_ph' && x.classId === lop && x.key.includes(tr.dot)); };
    const truoc = viec();
    for (const ph of tr.phan.filter((p: any) => p.gv.some((g: any) => g.id === P.lrTeacher.userId))) for (const e of tr.em) if (!e.khong[ph.khoa]) {
      assert(bc.luuBaoCaoPh(adMb, lop, { dot: tr.dot, phan: ph.khoa, studentId: e.id, muc: {}, chu: 'Nhập hộ' }).du, 'đủ');
    }
    const e0 = tr.em.find((e: any) => !e.khong.listening);
    bc.luuBaoCaoPh(adMb, lop, { dot: tr.dot, phan: 'listening', studentId: e0.id, muc: {}, chu: 'Nhập hộ, sửa' });
    const ls = one('SELECT nguoi, sau FROM bao_cao_ph_ls WHERE dot = ? AND student_id = ? AND phan = ? ORDER BY id DESC LIMIT 1', tr.dot, e0.id, 'listening');
    assert(ls.nguoi === adMb.userId && /sửa/.test(ls.sau), JSON.stringify(ls));
    assert(truoc.length && !viec().length, `việc của GV: ${truoc.length} → ${viec().length}`);
    const than = { dot: tr.dot, phan: 'listening', studentId: e0.id, muc: {}, chu: 'x' };
    assert(ma(() => bc.luuBaoCaoPh(adCp, lop, than)) === 403 && ma(() => bc.datNhanhBaoCaoPh(adCp, lop, { dot: tr.dot, phan: 'listening', muc: 'tot', o: { [e0.id]: ['c1'] } })) === 403, 'Admin chi nhánh khác 403');
  }));
  check('Dot10-4b · quyền viết hộ không kéo thêm việc: /my-work và chuông của Admin trước = sau; Admin không nhận ghi đè, không sửa người theo dõi việc Báo cáo PH', () => thuBc(() => {
    const lop = classId('MB FT 101'), tr = bc.trangBaoCaoPh(adMb, lop, null), e = tr.em.find((x: any) => !x.khong.listening);
    const truoc = viecAdmin();
    assert(!/"bc-ph:/.test(truoc) && !/"minitest:/.test(truoc), 'Admin không giữ việc của GV');
    bc.luuBaoCaoPh(adMb, lop, { dot: tr.dot, phan: 'listening', studentId: e.id, muc: {}, chu: 'x' });
    assert(viecAdmin() === truoc, 'viết hộ xong: việc, chuông không đổi');
    const cn = one('SELECT branch_id b FROM classes WHERE id = ?', lop).b;
    for (const loai of ['bc_ph', 'bc_ph_qh']) {
      const c = { loai, classId: lop, branchId: cn, gv: P.lrTeacher.userId };
      assert(!ghiDe.lamDuoc(adMb, c) && ghiDe.lamDuoc(P.mbManager, c), `${loai}: Admin không vào danh sách nhận việc, Head vẫn có`);
    }
    const khoa = `bc-ph:${P.lrTeacher.userId}:${lop}:${tr.dot}`;
    const them = (p: any) => ma(() => theoDoi.themTheoDoiViec(p, 'bc_ph', khoa, { userIds: [P.coreTeacher.userId] }));
    assert(them(adMb) === 403 && them(P.mbManager) === 200, `Admin không thêm người theo dõi khác, Head thêm được: ${loiCuoi}`);
  }));
  check('Dot10-4c · Mini Test: Admin ghi lần đầu, sửa, hoàn tác; hồ sơ HV mở ô tại chỗ (không qua Kết quả PA); chi nhánh khác 403', () => thu(() => {
    const mt = one(`SELECT m.* FROM mini_test m JOIN students s ON s.id = m.student_id JOIN branches b ON b.id = s.branch_id AND b.code = 'MB'
      WHERE m.ty_le IS NULL AND EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.nhom_bo_tro = m.nhom_bo_tro AND iv.status IN ('planned', 'started')) ORDER BY m.id LIMIT 1`);
    assert(mt, 'bộ demo thiếu Mini Test chưa ghi ở MB');
    conn.prepare('UPDATE mini_test SET ngay_du_kien = ? WHERE id = ?').run(TODAY, mt.id);
    const o = (p: any) => { xoaNho(); return hoSo.studentProfile(p, mt.student_id).miniTest; };
    const truoc = viecAdmin();
    assert(o(adMb).nhapTaiCho === true && o(adMb).coTheGhi === false && o(P.mbManager).nhapTaiCho === false && o(P.mbManager).coTheGhi === true, JSON.stringify([o(adMb), o(P.mbManager)]));
    assert(ma(() => ck.ghiMiniTest(adCp, mt.id, { dung: 9, tong: 10, ngay: TODAY })) === 403, 'chi nhánh khác 403');
    const r1 = ck.ghiMiniTest(adMb, mt.id, { dung: 6, tong: 10, ngay: TODAY });
    assert(one('SELECT ty_le t FROM mini_test WHERE id = ?', mt.id).t === 0.6 && !one(`SELECT 1 x FROM case_interventions WHERE nhom_bo_tro = ? AND status IN ('planned', 'started')`, mt.nhom_bo_tro), 'ghi đầu: PA nhóm khép như GV ghi');
    assert(o(adMb).coTheSua === true && o(adMb).nhapTaiCho === true, 'đã ghi: Admin sửa tại chỗ');
    const r2 = ck.ghiMiniTest(adMb, mt.id, { dung: 8, tong: 10, ngay: TODAY });
    const nk = one(`SELECT actor_user_id a FROM audit_logs WHERE action = 'cuoi_khoa.mini_test' AND entity_id = ? ORDER BY id DESC LIMIT 1`, mt.student_id);
    assert(nk.a === adMb.userId && viecAdmin() === truoc, 'nhật ký tên Admin; Công việc, chuông của Admin không đổi');
    ck.hoanTacMiniTest(adMb, r2.dao); ck.hoanTacMiniTest(adMb, r1.dao);
    assert(one('SELECT ty_le t FROM mini_test WHERE id = ?', mt.id).t === null, 'hoàn tác về chưa ghi');
  }));
  check('Dot10-4d · MT, MT0, S chéo, Progress, Final: Admin chi nhánh nhập được; chi nhánh khác không', () => thu(() => {
    const T2 = shared.mondayOfDate(TODAY);
    for (const [kind, skill] of [['mock', 'listening'], ['mock', 'speaking'], ['mt0', 'reading']] as const) {
      /* Bộ demo không có MT0: mượn một lượt MT, cùng đường nhập điểm. */
      if (kind === 'mt0') conn.prepare(`UPDATE assessment_attempts SET kind = 'mt0' WHERE id = (SELECT a.id FROM assessment_attempts a JOIN classes c ON c.id = a.class_id AND c.status = 'active' JOIN branches b ON b.id = c.branch_id AND b.code = 'MB'
        JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active' WHERE a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0 ORDER BY a.id DESC LIMIT 1)`).run();
      const a = one(`SELECT a.id FROM assessment_attempts a JOIN classes c ON c.id = a.class_id AND c.status = 'active' JOIN branches b ON b.id = c.branch_id AND b.code = 'MB'
        JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
        WHERE a.kind = ? AND a.status != 'cancelled' AND a.lich_su = 0 ORDER BY a.id LIMIT 1`, kind)?.id;
      assert(a, `bộ demo thiếu lượt ${kind}`);
      datTuan(a, T2);
      assert(ma(() => attempts.saveScore(adCp, a, skill, { band: 6 })) === 403, `${kind} ${skill}: chi nhánh khác`);
      attempts.saveScore(adMb, a, skill, { band: 6 });
      assert(diem(a, skill).band === 6 && diem(a, skill).entered_by === adMb.userId, `${kind} ${skill}`);
    }
    for (const kind of ['progress', 'final']) {
      const a = one(`SELECT a.id FROM assessment_attempts a JOIN classes c ON c.id = a.class_id AND c.status = 'active' JOIN branches b ON b.id = c.branch_id AND b.code = 'MB'
        JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active' WHERE a.kind = ? AND a.status != 'cancelled' ORDER BY a.id LIMIT 1`, kind)?.id;
      assert(a, `bộ demo thiếu bài ${kind}`);
      datTuan(a, T2);
      const k = kn(a, 'listening') ? 'listening' : all('SELECT skill FROM attempt_skills WHERE attempt_id = ?', a)[0].skill;
      assert(ma(() => regular.saveRegularScore(adCp, a, k, { score: 20, total: 40 })) === 403, `${kind}: chi nhánh khác`);
      regular.saveRegularScore(adMb, a, k, { score: 20, total: 40 });
      assert(diem(a, k).entered_by === adMb.userId, kind);
    }
  }));
}
