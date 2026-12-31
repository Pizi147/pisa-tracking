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
      'Report 1': 'RP 1.1', RP1: 'RP1', 'Report 2 bổ sung': 'RP 1.2 bổ sung', 'WL 1': 'WL1', WL1: 'WL1', 'Report 4 + Meeting CX/GĐCN': 'RP 2.1 + M', 'Report 4 + Meeting CX/GĐCN đã thu hồi': 'RP 2.1 + M đã thu hồi',
      'RP4+M': 'RP 2.1 + M', 'Report 5': 'RP 2.2', RP5: 'RP 2.2', 'WL 2': 'WL2', 'Report 7': 'RP 3.1', RP8: 'RP 3.2', 'Report 9': 'RP 3.3', 'WL 3': 'WL3', 'Report 3': 'Report 3', 'Report 6': 'Report 6',
      'Vi phạm · Report 1 · HV A (2)': 'Vi phạm · RP 1.1 · HV A (2)', 'Report 2 → Report 1': 'RP 1.2 → RP 1.1', 'Meeting CX/GĐCN': 'Meeting CX/GĐCN',
    };
    for (const [k, v] of Object.entries(cu)) { assert(bacNgan(k) === v, `${k} → ${bacNgan(k)}`); assert(bacNgan(bacNgan(k)) === v, `${k} gọi hai lần → ${bacNgan(bacNgan(k))}`); }
    assert(bacNgan(null) === '' && shared.bacDu('Report 4 + Meeting CX/GĐCN · 2') === 'RP\u00A02.1\u00A0+\u00A0M · 2' && shared.bacDu(shared.bacDu('Report 1')) === 'RP\u00A01.1', 'rỗng không sập; chỗ hiện: dấu cách không ngắt');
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
      s.forEach((l, i) => { if (/\bReport \d|\bRP(?![12]\b)\d|\bWL \d/.test(l) && !/\.replace\(\/\\b\(\?:Report 4/.test(l)) sot.push(`${f}:${i + 1} ${l.trim().slice(0, 90)}`); });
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
  const prof: any = await import('../students/profile.ts');
  const classes: any = await import('../classes/classes.ts');
  const tongHop: any = await import('../phanTich/tongHop.ts');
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
  check('Dot10-7d · bảng Mock Test ở hồ sơ HV, hồ sơ lớp, Phân tích, SOS: ô "-" ở MT cũ ghi "Đã huỷ" (không thi), W1 và W2 gộp một kỹ năng; có điểm thì thôi', () => thu(() => {
    const a = luotCua('MB FT 101', 'mock'); datTuan(a, '2026-11-02');
    const x = one('SELECT student_id sid, cycle_id cy, class_id lop FROM assessment_attempts WHERE id = ?', a);
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?, 'speaking', 6, '2026-11-24')`).run(a);   // bảng hồ sơ lớp chỉ lấy MT có ít nhất một điểm
    for (const k of ['listening', 'writing1', 'writing2']) attempts.saveScore(P.mbManager, a, k, { noShow: true }, '2026-11-25');
    const hs = () => { xoaNho(); return (prof.studentProfile(P.admin, x.sid, x.cy) as any).attempts.find((y: any) => y.id === a); };
    const mong = JSON.stringify({ listening: 4, writing: 4 });
    assert(JSON.stringify(hs().huyKn) === mong && shared.lyDoHuyTuMa(4) === 'không thi', JSON.stringify(hs().huyKn));
    xoaNho();
    const ds = (classes.classRoster(P.admin, x.lop) as any[]).flatMap((r) => r.history ?? []), lop = ds.find((y: any) => y.id === a);
    assert(lop, `bảng hồ sơ lớp không có lượt ${a}: ${JSON.stringify(ds.map((y: any) => y.id))}`);
    assert(JSON.stringify(lop.huyKn) === mong, `hồ sơ lớp: ${JSON.stringify(lop.huyKn)}`);
    xoaNho();
    const pt = tongHop.dongLuotDiemCua(P.admin, [a]).get(a);
    assert(pt.huyKn?.l === 4 && pt.huyKn?.w1 === 4 && pt.huyKn?.w2 === 4 && pt.huyKn?.r === undefined, `Phân tích: ${JSON.stringify(pt.huyKn)}`);
    attempts.saveScore(P.mbManager, a, 'listening', { noShow: false }, '2026-11-25');
    assert(JSON.stringify(hs().huyKn) === JSON.stringify({ writing: 4 }), `Khôi phục: ${JSON.stringify(hs().huyKn)}`);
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
  check('Dot10-8 · Danh sách học sinh: panel ⋯ do TRANG vẽ, ngoài danh sách; dòng HV chỉ gọi mở (Chuyển lớp "Ngay hôm nay" xong panel còn)', () => {
    const ds = doc('web/src/modules/students/DanhSachHvLop.tsx'), trang = doc('web/src/modules/students/StudentsPage.tsx'), hook = doc('web/src/modules/classes/thaoTacDongHocVien.tsx');
    const menu = ds.slice(ds.indexOf('function MenuEm('), ds.indexOf('const boDau'));
    assert(menu.length > 200 && !/useThaoTacDongHocVien\(|createPortal|panels/.test(menu) && !/useThaoTacDongHocVien\(/.test(ds), 'MenuEm không giữ hook, không vẽ panel');
    assert((trang.match(/useThaoTacDongHocVien\(/g) ?? []).length === 1 && /\n      \{thaoTac\.panels\}\n/.test(trang), 'trang vẽ panel ngoài mọi nhánh danh sách');
    /* Đợt 22 Việc 10: chip Ý thức cũng chỉ gọi mở panel của trang. */
    const chip = ds.slice(ds.indexOf('function OYThuc('), ds.indexOf('const COT_HV'));
    assert(/onClick=\{\(\) => \{ dong\(\); onXuLy\(\); \}\}/.test(chip) && !/XacNhanXuLyPanel|createPortal/.test(ds) && (trang.match(/moXuLy=\{thaoTac\.moXuLy\}/g) ?? []).length === 2, 'chip Ý thức: đóng hộp nhỏ rồi mở panel của trang');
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
    assert(ma(() => bc.luuBaoCaoPh(adCp, lop, than)) === 403, 'Admin chi nhánh khác 403');
  }));
  check('Dot10-4b · quyền viết hộ không kéo thêm việc: /my-work và chuông của Admin trước = sau; Admin không nhận ghi đè, không sửa người theo dõi việc Báo cáo PH', () => thuBc(() => {
    const lop = classId('MB FT 101'), tr = bc.trangBaoCaoPh(adMb, lop, null), e = tr.em.find((x: any) => !x.khong.listening);
    const truoc = viecAdmin();
    assert(!/"bc-ph:/.test(truoc) && !/"minitest:/.test(truoc), 'Admin không giữ việc của GV');
    bc.luuBaoCaoPh(adMb, lop, { dot: tr.dot, phan: 'listening', studentId: e.id, muc: {}, chu: 'x' });
    assert(viecAdmin() === truoc, 'viết hộ xong: việc, chuông không đổi');
    const cn = one('SELECT branch_id b FROM classes WHERE id = ?', lop).b;
    const c = { loai: 'bc_ph', classId: lop, branchId: cn, gv: P.lrTeacher.userId };
    assert(!ghiDe.lamDuoc(adMb, c) && ghiDe.lamDuoc(P.mbManager, c), 'Admin không vào danh sách nhận việc, Head vẫn có');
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
    assert(one('SELECT ty_le t FROM mini_test WHERE id = ?', mt.id).t === 0.6 && !!one(`SELECT 1 x FROM case_interventions WHERE nhom_bo_tro = ? AND status IN ('planned', 'started')`, mt.nhom_bo_tro), 'ghi đầu: PA nhóm chạy tiếp, mỗi người dạy ghi Kết quả của mình (Đợt 11 · Việc 7)');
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

  /* ---------------------------------------------------------------- Việc 10 (N351) */
  const schedule: any = await import('../classes/schedule.ts');
  const cycles: any = await import('../fasttrack/cycles.ts');
  const suaCaLop: any = await import('../classes/suaCaLop.ts');
  const intake: any = await import('../classes/intake.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const { mondayOf }: any = await import('../platform/week.ts');
  const { addDays } = await import('../util.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { soCauSql } = await import('../platform/nguCanhRequest.ts');
  const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
  const T2 = mondayOf(demoToday()) as string;
  const W = (n: number) => addDays(T2, 7 * n) as string;
  const pid = (w: string) => ensurePeriod(w).id as number;
  let soLop = 0;
  /** Lớp FT khai giảng `W(kg)`; mỗi phần tử = tuần bắt đầu của một HV (MT mặc định tự tạo: tuần học 6 · 12 · 16). */
  const lopFt = (kg: number, bd: number[]) => {
    const lop = intake.createClass(P.admin, { code: `MB FT D10-${++soLop}`, branchId: one(`SELECT id FROM branches WHERE code = 'MB'`).id, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: W(kg), startPeriodId: pid(W(kg)) }).id as number;
    const r = intake.commitIntake(P.admin, { classId: lop, rows: bd.map((n, i) => ({ fullName: `D10 HV ${soLop}-${i}`, target: 6.5, startWeek: W(n), email: emailThu(), dob: '2010-01-01' })) });
    assert(r.added === bd.length, JSON.stringify(r.failed));
    xoaNho();
    return { lop, hv: (r.studentIds as number[]).map((sid) => ({ sid, cy: one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id as number })) };
  };
  /** Toàn bộ lịch MT của lộ trình: tuần gốc, tuần từng kỹ năng, nguồn xếp. */
  const lich = (cy: number) => JSON.stringify(all(
    `SELECT a.attempt_no, a.planned_period_id, a.tuan_goc_id, a.plan_source, a.status, k.skill, k.planned_period_id kp, k.plan_source ks FROM assessment_attempts a
       LEFT JOIN attempt_skills k ON k.attempt_id = a.id WHERE a.cycle_id = ? ORDER BY a.id, k.skill`, cy));
  const tuanMt = (cy: number) => new Map(all(`SELECT a.attempt_no no, p.week_start w FROM assessment_attempts a LEFT JOIN report_periods p ON p.id = a.planned_period_id
      WHERE a.cycle_id = ? AND a.kind = 'mock' AND a.status != 'cancelled'`, cy).map((r) => [r.no as number, r.w as string | null]));
  const batDau = (cy: number) => one('SELECT p.week_start w FROM learning_cycles c JOIN report_periods p ON p.id = c.start_period_id WHERE c.id = ?', cy).w as string;
  const luotSo = (cy: number, no: number) => one(`SELECT id FROM assessment_attempts WHERE cycle_id = ? AND kind = 'mock' AND attempt_no = ?`, cy, no).id as number;
  const xepLai = (cy: number, no: number, w: string, nguon = 'auto') => {
    const a = luotSo(cy, no);
    conn.prepare('UPDATE assessment_attempts SET planned_period_id = ?, plan_source = ? WHERE id = ?').run(pid(w), nguon, a);
    conn.prepare('UPDATE attempt_skills SET planned_period_id = ?, plan_source = ? WHERE attempt_id = ?').run(pid(w), nguon, a);
    xoaNho();
  };
  const tayKn = (cy: number, no: number, k?: string) => {
    conn.prepare(`UPDATE attempt_skills SET plan_source = 'manual' WHERE attempt_id = ?1 AND (?2 IS NULL OR skill = ?2)`).run(luotSo(cy, no), k ?? null);
    xoaNho();
  };
  /** Ba đường đổi tuần, cùng dáng: xem trước · lưu · Hoàn tác. Lớp FT đi đường khai giảng nên HV phải bắt đầu đúng khai giảng cũ. */
  const DUONG = {
    'Sửa thông tin HV': (_lop: number, h: any) => ({
      xem: (w: string) => cycles.xemMtSeDoi(P.admin, h.cy, w), luu: (w: string, them: object) => cycles.updateCycleCoHoanTac(P.admin, h.cy, { startWeek: w, ...them }),
      hoan: (_cu: string, _moi: string, r: any) => cycles.hoanTacTuanBatDau(P.admin, h.cy, r.dao) }),
    'Sửa cả lớp': (lop: number, h: any) => ({
      xem: (w: string) => suaCaLop.xemTruocSuaCaLop(P.admin, lop, { rows: [{ studentId: h.sid, startWeek: w }] }).mtSeDoi, luu: (w: string, them: object) => suaCaLop.luuSuaCaLop(P.admin, lop, { rows: [{ studentId: h.sid, startWeek: w }], ...them }),
      hoan: (cu: string, moi: string, r: any) => suaCaLop.luuSuaCaLop(P.admin, lop, { rows: [{ studentId: h.sid, startWeek: cu, cu: { startWeek: moi } }], hoanTac: true, daoMt: r.daoMt }) }),
    'Khai giảng lớp FT': (lop: number, _h: any) => ({
      xem: (w: string) => schedule.xemMtKhaiGiang(P.admin, lop, pid(w)), luu: (w: string, them: object) => schedule.setClassProgress(P.admin, lop, { startPeriodId: pid(w), ...them }),
      hoan: (cu: string, _moi: string, r: any) => schedule.setClassProgress(P.admin, lop, { startPeriodId: pid(cu), dao: r.dao }) }),
  };
  for (const [ten, mo] of Object.entries(DUONG)) {
    check(`Dot10-10 · ${ten}: không gửi / gửi khác \`true\` → mọi MT đứng yên, Tuần bắt đầu vẫn đổi; \`true\` → dời theo`, () => thu(() => {
      const { lop, hv: [h] } = lopFt(1, [1]), d = mo(lop, h), goc = lich(h.cy), cu = tuanMt(h.cy);
      [{}, { doiMt: false }, { doiMt: 'true' }, { doiMt: 1 }].forEach((them, i) => {
        d.luu(W(2 + i), them); xoaNho();
        assert(lich(h.cy) === goc && batDau(h.cy) === W(2 + i), `${JSON.stringify(them)}: ${lich(h.cy)} · ${batDau(h.cy)}`);
      });
      d.luu(W(9), { doiMt: true }); xoaNho();
      assert([...tuanMt(h.cy)].every(([no, w]) => w === addDays(cu.get(no)!, 56)), `dời 8 tuần: ${JSON.stringify([...tuanMt(h.cy)])}`);
      assert(one(`SELECT COUNT(*) n FROM journey_events WHERE cycle_id = ? AND title = 'Dời MT theo Tuần bắt đầu LT'`, h.cy).n === 1, 'một dòng hành trình');
    }));
    check(`Dot10-10b · ${ten}: "Không dời" rồi về tuần cũ → không hỏi; Hoàn tác lần "Dời" → MT về chỗ TRƯỚC lần đó, không về tuần công thức`, () => thu(() => {
      const { lop, hv: [h] } = lopFt(1, [1]), d = mo(lop, h), goc = lich(h.cy);
      d.luu(W(3), {}); xoaNho();
      assert(d.xem(W(1)).length === 0, `về tuần cũ: ${JSON.stringify(d.xem(W(1)))}`);
      const r = d.luu(W(5), { doiMt: true }); xoaNho();
      assert(lich(h.cy) !== goc && batDau(h.cy) === W(5), 'tiền đề: đã dời');
      d.hoan(W(3), W(5), r); xoaNho();
      assert(lich(h.cy) === goc && batDau(h.cy) === W(3), `Hoàn tác: ${batDau(h.cy)} ${lich(h.cy)}`);
    }));
  }

  check('Dot10-10c · xem trước = kết quả thật, cả ba đường: MT xếp tay, có điểm, đã qua, trùng tuần, đảo thứ tự; xem trước không ghi dòng nào', () => {
    const CA: Record<string, (cy: number) => void> = {
      'thường': () => {},
      'xếp tay': (cy) => xepLai(cy, 2, W(13), 'manual'),
      'có điểm': (cy) => { conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?, 'listening', 6, ?)`).run(luotSo(cy, 1), demoToday()); },
      'đã qua': (cy) => xepLai(cy, 1, W(-3)),
      'trùng tuần': (cy) => xepLai(cy, 3, W(13), 'manual'),
      'đảo thứ tự': (cy) => xepLai(cy, 2, W(8), 'manual'),
      /* Bấm dời ở lưới / Kế hoạch Test ghi dấu người xếp ở KỸ NĂNG, lượt vẫn `auto` (bấm thử 23/12: hộp hứa dời, tải lại vẫn tuần cũ). */
      'xếp tay cả bốn kỹ năng': (cy) => tayKn(cy, 2),
      'xếp tay một kỹ năng': (cy) => tayKn(cy, 2, 'speaking'),
      'xếp tay kỹ năng, tuần muộn': (cy) => { xepLai(cy, 2, W(13)); tayKn(cy, 2, 'writing'); },
      'mọi kỹ năng ngoài phạm vi': (cy) => { const a = luotSo(cy, 3); conn.prepare('UPDATE attempt_skills SET required = 0 WHERE attempt_id = ?').run(a); conn.prepare('UPDATE assessment_attempts SET planned_period_id = NULL WHERE id = ?').run(a); xoaNho(); },
      'một kỹ năng đang vắng': (cy) => { conn.prepare(`UPDATE attempt_skills SET sit_status = 'absent' WHERE attempt_id = ? AND skill = 'reading'`).run(luotSo(cy, 2)); xoaNho(); },
      'chưa có tuần': (cy) => { const a = luotSo(cy, 3); conn.prepare('UPDATE assessment_attempts SET planned_period_id = NULL WHERE id = ?').run(a); conn.prepare('UPDATE attempt_skills SET planned_period_id = NULL WHERE attempt_id = ?').run(a); xoaNho(); },
    };
    let coDoi = 0, coGiu = 0;
    for (const [ten, mo] of Object.entries(DUONG)) for (const [ca, dung] of Object.entries(CA)) for (const buoc of [-9, -2, 2, 7]) thu(() => {
      const { lop, hv: [h] } = lopFt(1, [1]);
      dung(h.cy);
      const d = mo(lop, h), w = W(1 + buoc);
      if (ten === 'Khai giảng lớp FT') pid(w);   // đường này nhận id tuần: tuần khai giảng có sẵn, tuần MT thì không
      const bang = ['report_periods', 'assessment_attempts', 'attempt_skills', 'journey_events', 'audit_logs', 'attempt_schedule_history', 'ghi_dao'];
      const demTruoc = bang.map(dem).join(), l0 = lich(h.cy), t0 = tuanMt(h.cy);
      const xem = (d.xem(w) as any[]).filter((x) => !x.giu);   // N365: dòng `giu` = MT xếp tay, đứng yên
      assert(bang.map(dem).join() === demTruoc && lich(h.cy) === l0, `${ten} · ${ca} · ${buoc}: xem trước có ghi`);
      d.luu(w, { doiMt: true }); xoaNho();
      const that = [...tuanMt(h.cy)].filter(([no, x]) => t0.has(no) && x !== t0.get(no)).map(([no, x]) => ({ studentId: h.sid, mt: no, tuanCu: t0.get(no) ?? null, tuan: x }));
      const sx = (x: any[]) => JSON.stringify([...x].sort((a, b) => a.mt - b.mt).map((m) => [m.studentId, m.mt, m.tuanCu, m.tuan]));
      assert(sx(xem) === sx(that), `${ten} · ${ca} · ${buoc}: xem ${sx(xem)} · thật ${sx(that)}`);
      if (that.length) coDoi += 1; if (that.length < t0.size) coGiu += 1;
      /* Tuần của lượt = tuần muộn nhất của kỹ năng (tải lại, tính lại không kéo về); N204: MT đã dời thì tuần gốc theo tuần mới, MT đứng yên giữ mọi dòng. */
      for (const a of all(`SELECT a.attempt_no no, a.planned_period_id p, a.tuan_goc_id g, (SELECT k.planned_period_id FROM attempt_skills k JOIN report_periods r ON r.id = k.planned_period_id
          WHERE k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled' ORDER BY r.week_start DESC LIMIT 1) kp FROM assessment_attempts a WHERE a.cycle_id = ? AND a.kind = 'mock'`, h.cy)) {
        assert((a.p ?? null) === (a.kp ?? null), `${ten} · ${ca} · ${buoc}: MT${a.no} tuần lượt ${a.p} · kỹ năng ${a.kp}`);
        if (that.some((x) => x.mt === a.no)) assert(a.g === a.p, `${ten} · ${ca} · ${buoc}: MT${a.no} đã dời, tuần gốc còn ${a.g}, tuần ${a.p}`);
      }
      const dong = (s: string) => JSON.stringify((JSON.parse(s) as any[]).filter((x) => !that.some((y) => y.mt === x.attempt_no)));
      assert(dong(lich(h.cy)) === dong(l0), `${ten} · ${ca} · ${buoc}: MT không có trong hộp phải đứng yên từng kỹ năng`);
    });
    assert(coDoi > 20 && coGiu > 20, `tiền đề: phải có cả ca dời lẫn ca giữ (${coDoi} / ${coGiu})`);
  });

  check('Dot10-10d · khai giảng W1 → W3 rồi Hoàn tác: HV vốn bắt đầu W3 đứng yên, HV còn lại về W1 cùng MT; `dao` của lớp khác bị từ chối', () => thu(() => {
    const { lop, hv: [a, b] } = lopFt(1, [1, 3]), goc = [lich(a.cy), lich(b.cy)];
    const r = schedule.setClassProgress(P.admin, lop, { startPeriodId: pid(W(3)), doiMt: true }); xoaNho();
    assert(r.hvDoiMt === 1 && r.dao > 0 && batDau(a.cy) === W(3) && lich(b.cy) === goc[1], JSON.stringify([r.hvDoiMt, r.dao]));
    const khac = lopFt(3, [3]);
    assert(ma(() => schedule.setClassProgress(P.admin, khac.lop, { startPeriodId: pid(W(1)), dao: r.dao })) === 404, 'dao lớp khác');
    schedule.setClassProgress(P.admin, lop, { startPeriodId: pid(W(1)), dao: r.dao }); xoaNho();
    assert(batDau(a.cy) === W(1) && batDau(b.cy) === W(3) && lich(a.cy) === goc[0] && lich(b.cy) === goc[1], `${batDau(a.cy)} / ${batDau(b.cy)}`);
    /* Không HV nào phải đổi (dao null): Hoàn tác vẫn không kéo HV khác theo. */
    schedule.setClassProgress(P.admin, lop, { startPeriodId: pid(W(3)), dao: null }); xoaNho();
    assert(batDau(a.cy) === W(1), 'dao null: không chạy A7');
  }));

  check('Dot10-10e · Sửa cả lớp, có người vừa sửa MT: Hoàn tác giữ MT, các ô khác về cũ, đếm vào ô giữ; `daoMt` lớp khác không đảo gì', () => thu(() => {
    const { lop, hv: [a] } = lopFt(1, [1]);
    const r = suaCaLop.luuSuaCaLop(P.admin, lop, { rows: [{ studentId: a.sid, startWeek: W(3) }], doiMt: true }); xoaNho();
    assert(r.daoMt > 0, JSON.stringify(r));
    xepLai(a.cy, 2, W(18), 'manual');
    const nguoiSua = lich(a.cy);
    const h = suaCaLop.luuSuaCaLop(P.admin, lop, { rows: [{ studentId: a.sid, startWeek: W(1), cu: { startWeek: W(3) } }], hoanTac: true, daoMt: r.daoMt }); xoaNho();
    assert(h.giu === 1 && lich(a.cy) === nguoiSua && batDau(a.cy) === W(1), JSON.stringify(h));
    const khac = lopFt(1, [1]), g = lich(khac.hv[0].cy);
    assert(suaCaLop.luuSuaCaLop(P.admin, khac.lop, { rows: [{ studentId: khac.hv[0].sid, fullName: 'D10 Tên Khác' }], hoanTac: true, daoMt: r.daoMt }).giu === 1 && lich(khac.hv[0].cy) === g && lich(a.cy) === nguoiSua, 'daoMt lớp khác');
  }));

  check('Dot10-10e2 · Hoàn tác cả lớp: `daoMt` của người khác lưu thì MT đứng yên, ô vẫn về cũ', () => thu(() => {
    const { lop, hv: [a] } = lopFt(1, [1]);
    const r = suaCaLop.luuSuaCaLop(P.admin, lop, { rows: [{ studentId: a.sid, startWeek: W(3) }], doiMt: true }); xoaNho();
    const daDoi = lich(a.cy);
    const h = suaCaLop.luuSuaCaLop(P.mbManager, lop, { rows: [{ studentId: a.sid, fullName: 'D10 Tên Khác' }], hoanTac: true, daoMt: r.daoMt }); xoaNho();
    assert(h.giu === 1 && lich(a.cy) === daDoi, JSON.stringify(h));
  }));

  check('Dot10-10i · đổi Tuần bắt đầu và tăng Số lượng MT một lần lưu: MT mới theo tuần mới, MT cũ chỉ dời khi chọn, câu báo không kể MT mới; Hoàn tác trả cả hai', () => thu(() => {
    const mau = lopFt(3, [3]).hv[0];
    cycles.updateCycle(P.admin, mau.cy, { soMt: 5 }); xoaNho();
    const chuan = tuanMt(mau.cy);
    assert(chuan.size === 5, JSON.stringify([...chuan]));
    for (const doiMt of [false, true]) for (const lui of [false, true]) {
      const tu = lui ? 9 : 1, { hv: [h] } = lopFt(tu, [tu]), goc = lich(h.cy), cu = tuanMt(h.cy);
      const xem = cycles.xemMtSeDoi(P.admin, h.cy, W(3)).map((x: any) => x.mt);
      const r = cycles.updateCycleCoHoanTac(P.admin, h.cy, { startWeek: W(3), soMt: '5', doiMt }); xoaNho();
      const m = tuanMt(h.cy), ca = `doiMt ${doiMt} · từ W${tu}: ${JSON.stringify([...m])}`;
      assert(m.size === 5 && [1, 2, 3].every((n) => m.get(n) === (doiMt ? chuan : cu).get(n)), ca);
      if (doiMt || !lui) assert([4, 5].every((n) => m.get(n) === chuan.get(n)), ca);
      else assert(m.get(4)! > cu.get(3)! && m.get(5)! > m.get(4)!, `MT mới vẫn sau MT cũ: ${ca}`);
      assert(JSON.stringify(r.mtDoi ?? []) === JSON.stringify(doiMt ? xem : []) && xem.length === 3, `câu báo: ${JSON.stringify([r.mtDoi, xem])}`);
      cycles.hoanTacTuanBatDau(P.admin, h.cy, r.dao); xoaNho();
      assert(lich(h.cy) === goc && batDau(h.cy) === W(tu) && one('SELECT so_mt n FROM learning_cycles WHERE id = ?', h.cy).n !== 5, `Hoàn tác: ${ca}`);
    }
    const s = doc('web/src/modules/students/StudentManagePanel.tsx');
    assert(/startWeek: tuan, \.\.\.oSo/.test(s) && /doiTuanBd \? \{\} : oSo/.test(s), 'panel gửi Số lượng MT cùng Tuần bắt đầu');
  }));

  check('Dot10-10f · điền lần đầu: không hỏi, MT chưa có tuần được xếp, MT xếp tay đứng yên', () => thu(() => {
    const { hv: [a] } = lopFt(1, [1]);
    xepLai(a.cy, 1, W(9), 'manual');
    for (const no of [2, 3]) { const x = luotSo(a.cy, no); conn.prepare('UPDATE assessment_attempts SET planned_period_id = NULL WHERE id = ?').run(x); conn.prepare('UPDATE attempt_skills SET planned_period_id = NULL WHERE attempt_id = ?').run(x); }
    conn.prepare('UPDATE learning_cycles SET start_period_id = NULL WHERE id = ?').run(a.cy); xoaNho();
    assert(cycles.xemMtSeDoi(P.admin, a.cy, W(2)).length === 0, 'không hỏi');
    cycles.updateCycle(P.admin, a.cy, { startWeek: W(2) }); xoaNho();
    const m = tuanMt(a.cy);
    assert(m.get(1) === W(9) && m.get(2) === W(13) && m.get(3) === W(17), JSON.stringify([...m]));
  }));

  check('Dot10-10g · xem trước cùng quyền và cùng phép chặn với lưu; nhiều HV không thêm câu theo HV', () => thu(() => {
    const { lop, hv } = lopFt(1, [1, 1, 1, 1, 1, 1]), a = hv[0];
    for (const p of [P.normalSubjectTeacher]) {
      assert(ma(() => cycles.xemMtSeDoi(p, a.cy, W(3))) === 403 && ma(() => cycles.updateCycle(p, a.cy, { startWeek: W(3) })) === 403, 'HV: 403');
      assert(ma(() => schedule.xemMtKhaiGiang(p, lop, pid(W(3)))) === 403 && ma(() => schedule.setClassProgress(p, lop, { startPeriodId: pid(W(3)) })) === 403, 'lớp: 403');
    }
    assert(ma(() => cycles.xemMtSeDoi(P.admin, a.cy, 'abc')) === 400 && ma(() => schedule.xemMtKhaiGiang(P.admin, lop, 0)) === 400, 'tuần sai');
    conn.prepare(`UPDATE learning_cycles SET seq = 2 WHERE id = ?`).run(a.cy);
    conn.prepare(`INSERT INTO learning_cycles (id, student_id, seq, route, programme_code, started_at, ended_at, status, created_at) VALUES ((SELECT MIN(id) - 1 FROM learning_cycles), ?, 1, NULL, 'FOU', ?, ?, 'closed', ?)`).run(a.sid, W(-20), W(0), W(-20)); xoaNho();   // mở trước nên id nhỏ hơn (N558)
    assert(ma(() => cycles.xemMtSeDoi(P.mbManager, a.cy, W(-2))) === 400 && loiCuoi.startsWith('Tuần bắt đầu LT: '), `N221 ⓑ báo ngay: ${loiCuoi}`);
    assert(ma(() => cycles.xemMtSeDoi(P.admin, a.cy, W(-2))) === 200, 'Quản trị vẫn gõ được');
    const cau = (fn: () => unknown) => { xoaNho(); const s = soCauSql(); fn(); return soCauSql() - s; };
    const motHv = cau(() => cycles.xemMtSeDoi(P.admin, hv[1].cy, W(3))), caLop = cau(() => schedule.xemMtKhaiGiang(P.admin, lop, pid(W(3))));
    console.log(`    (đo: xem trước một HV ${motHv} câu · cả lớp 6 HV ${caLop} câu)`);
    assert(motHv <= TRAN_GHI_LO.xemMtSeDoi && caLop <= TRAN_GHI_LO.xemMtKhaiGiang, `${motHv} / ${caLop}`);
  }));

  check('N365 · đổi khai giảng lớp FT: HV chỉ có điểm đầu vào / MT0 vẫn đi theo lớp; có điểm MT1 trở lên thì giữ nguyên; xem trước = lúc lưu; Hoàn tác về đủ', () => thu(() => {
    const { lop, hv: [vao, mt0, mt1] } = lopFt(1, [1, 1, 1]);
    conn.prepare('UPDATE learning_cycles SET baseline_score = 5 WHERE id = ?').run(vao.cy);
    const a0 = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, status, plan_source, created_at) VALUES (?, ?, 0, 'mt0', ?, 'done', 'auto', ?)`)
      .run(mt0.cy, mt0.sid, lop, demoToday()).lastInsertRowid);
    const diem = conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?, 'listening', 5, ?)`);
    diem.run(a0, demoToday()); diem.run(luotSo(mt1.cy, 1), demoToday()); xoaNho();
    const l1 = lich(mt1.cy), goc = [vao, mt0].map((h) => lich(h.cy));
    const xem = schedule.xemMtKhaiGiang(P.admin, lop, pid(W(3))) as any[];
    assert([...new Set(xem.map((x) => x.studentId))].sort().join() === [vao.sid, mt0.sid].sort().join(), JSON.stringify(xem));
    const r = schedule.setClassProgress(P.admin, lop, { startPeriodId: pid(W(3)), doiMt: true }); xoaNho();
    assert(r.hvDoiMt === 2 && batDau(vao.cy) === W(3) && batDau(mt0.cy) === W(3) && batDau(mt1.cy) === W(1) && lich(mt1.cy) === l1, `${r.hvDoiMt} · ${[vao, mt0, mt1].map((h) => batDau(h.cy))}`);
    schedule.setClassProgress(P.admin, lop, { startPeriodId: pid(W(1)), dao: r.dao }); xoaNho();
    assert([vao, mt0].every((h, i) => batDau(h.cy) === W(1) && lich(h.cy) === goc[i]), 'Hoàn tác');
  }));
  check('N365 · xem trước kèm MT xếp tay sẽ đứng yên (`giu`), cả ba đường; không MT nào dời thì MT đã có điểm, đã qua, vắng không kể (có MT dời: 62e-12); về đúng tuần đề xuất thì không kể', () => {
    for (const [ten, mo] of Object.entries(DUONG)) thu(() => {
      const { lop, hv: [h] } = lopFt(1, [1]), d = mo(lop, h);
      const giu = (w: string) => { xoaNho(); return (d.xem(w) as any[]).filter((x) => x.giu).map((x) => `${x.studentId === h.sid}:${x.mt}:${x.tuanCu}`).join(' '); };
      assert(giu(W(3)) === '', `${ten}: chưa ai xếp tay`);
      xepLai(h.cy, 2, W(13), 'manual'); tayKn(h.cy, 3, 'speaking');
      const t3 = tuanMt(h.cy).get(3);
      assert(giu(W(3)) === `true:2:${W(13)} true:3:${t3}`, `${ten}: ${giu(W(3))}`);
      assert((d.xem(W(3)) as any[]).some((x) => !x.giu && x.mt === 1), `${ten}: MT1 vẫn dời`);
      tayKn(h.cy, 1);
      assert((d.xem(W(3)) as any[]).every((x) => x.giu) && giu(W(3)).split(' ').length === 3, `${ten}: mọi MT xếp tay → chỉ còn dòng giữ`);
      xepLai(h.cy, 1, W(-3), 'manual');
      conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?, 'listening', 6, ?)`).run(luotSo(h.cy, 2), demoToday());
      if (ten !== 'Khai giảng lớp FT') assert(giu(W(3)) === `true:3:${t3}`, `${ten}: đã qua, có điểm: ${giu(W(3))}`);
    });
  });
  const { coDongTieuDe, doanCot, cotDanThem }: any = await import('../../../shared/domain/danBang.ts');
  check('Dot10-10h · hộp: khoá đủ 5 giây bằng `disabled`, "Không dời" nhận focus, hỏi trước mọi lần gửi; dán Excel nhận tên cột cũ và mới', () => {
    const hop = doc('web/src/ui/HopDoiMt.tsx');
    assert(/giay = 5\)/.test(doc('web/src/ui/khoaGiay.ts')) && /const con = useKhoaGiay\(\)/.test(hop) && /disabled=\{con > 0\} onClick=\{\(\) => onChon\(true\)\}/.test(hop) && /khong\.current\?\.focus\(\)/.test(hop) && /onClose=\{\(\) => onChon\(null\)\}/.test(hop), 'hộp');
    const truoc = (f: string, hoi: string, gui: RegExp) => { const s = doc(f), i = s.indexOf(hoi), j = s.slice(i).search(gui); assert(i > 0 && j > 0 && /doiMt === null\) return/.test(s.slice(i, i + j)), `${f}: hỏi trước khi gửi`); };
    truoc('web/src/modules/students/StudentManagePanel.tsx', 'doiMt = await hoiDoiMt()', /luuChiO\(doiMt\)|api\.patch/);
    truoc('web/src/modules/students/SuaCaLopPanel.tsx', 'const doiMt = await hoi(', /api\.post/);
    truoc('web/src/modules/classes/ClassProgressPanel.tsx', 'doiMt = await hoi(', /api\.patch/);
    for (const cot of ['Tuần bắt đầu', 'Tuần bắt đầu LT', 'Tuần bắt đầu học']) {
      const d = [['Họ tên', 'Ngày sinh', 'Email', cot], ['D10 A', '01/01/2010', 'a@example.com', 'W1 JAN']];
      assert(coDongTieuDe(d) && doanCot(d, true, { homNay: '2026-12-01', luoi: 'them', cot: cotDanThem(false, true), tvv: [], mon: null, kyThi: null })[3].f === 'startWeek', cot);
    }
    const con = ['web/src', 'server/src', 'shared'].flatMap(tep).filter((f) => /cauMtSeDoi|canhBaoMt/.test(doc(f)));
    assert(!con.length, `còn câu cảnh báo cũ: ${con.join()}`);
  });

  // ------------------------------------------------------------------ Việc 11 · Yêu cầu của tôi, MT sau ngày thi (N353)
  const luc = (n: number) => `${addDays(TODAY, -n)}T03:00:00.000Z`;
  const yeuCau: any = await import('../duyet/yeuCau.ts');
  const hoSoGv: any = await import('../giaoVien/hoSo.ts');
  const gvYc = () => {
    const p = P.coreTeacher;
    conn.prepare(`UPDATE yeu_cau_duyet SET nguoi_xin = NULL WHERE nguoi_xin = ?`).run(p.userId);
    const hv = all(`SELECT e.student_id sid, e.class_id lop, c.branch_id cn FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.status = 'active' ORDER BY e.id LIMIT 6`);
    const the = (i: number, tt: string, tao: number, xuLy: number | null) => Number(conn.prepare(
      `INSERT INTO yeu_cau_duyet (loai, phan_loai, doi_tuong_loai, doi_tuong_id, hoc_vien_id, lop_id, chi_nhanh_id, nguoi_xin, ly_do, ly_do_tu_choi, du_lieu, trang_thai, tu_duyet, tao_luc, xu_ly_luc)
       VALUES ('sua_thong_tin', ?, 'student', ?, ?, ?, ?, ?, 'Lý do D10', ?, '{"truong":"khac","moi":"D10"}', ?, 0, ?, ?)`)
      .run(shared.LOAI_YC_META.sua_thong_tin.phanLoai, hv[i].sid, hv[i].sid, hv[i].lop, hv[i].cn, p.userId, tt === 'tu_choi' ? 'Chưa đủ' : null, tt, luc(tao), xuLy === null ? null : luc(xuLy)).lastInsertRowid);
    const xem = () => { xoaNho(); const d = yeuCau.demYeuCau(p), ds = yeuCau.yeuCauCuaToi(p).the as any[];
      const tc = ds.filter((y) => y.trangThai === 'tu_choi' && y.conViec), cho = ds.filter((y) => y.trangThai === 'cho');
      return { so: d.cuaToiCho + d.cuaToiTuChoi, cho: cho.length, tc: tc.map((y) => y.id), xl: ds.length - cho.length - tc.length }; };
    return { p, the, xem };
  };

  check('Dot10-11 · Yêu cầu của tôi: số ở cột = Đang chờ + Bị từ chối còn việc; đã gửi lại, quá 30 ngày, đã duyệt vào Đã xử lý', () => thu(() => {
    const { p, the, xem } = gvYc();
    const con = the(0, 'tu_choi', 5, 1);
    the(1, 'tu_choi', 6, 4); the(1, 'cho', 2, null);   // gửi lại cùng HV
    the(2, 'cho', 1, null); the(3, 'tu_choi', 45, 40); the(4, 'duyet', 9, 8);
    const x = xem();
    assert(x.so === 3 && x.cho === 2 && x.tc.join() === String(con) && x.xl === 3, JSON.stringify(x));
    const xua = the(5, 'tu_choi', 70, 1), y = xem();
    assert(y.so === 4 && y.tc.includes(xua) && y.xl === 3, `gửi 70 ngày trước, từ chối hôm qua: ${JSON.stringify(y)}`);
    /* Hồ sơ GV đếm trên cùng tập dòng. */
    const dem2 = hoSoGv.hoSoGiaoVien(P.admin, p.userId).yeuCau, ds2 = hoSoGv.theYeuCauCuaGv(P.admin, p.userId);
    assert(dem2.cho === ds2.filter((t: any) => t.trangThai === 'cho').length && ds2.some((t: any) => t.id === xua), JSON.stringify(dem2));
  }));

  check('Dot10-11b · Rút tại dòng: thẻ rời Đang chờ, số giảm 1; Hoàn tác thì về; người khác 403', () => thu(() => {
    const { p, the, xem } = gvYc();
    const a = the(0, 'cho', 1, null); the(1, 'cho', 1, null);
    assert(xem().so === 2, 'đầu');
    assert(ma(() => yeuCau.rutYeuCau(P.normalSubjectTeacher, a)) === 403, 'người khác');
    const r = yeuCau.rutYeuCau(p, a), x = xem();
    assert(x.so === 1 && x.cho === 1, JSON.stringify(x));
    assert(r.coTheHoanTac, 'loại này hoàn tác được');
    yeuCau.boRutYeuCau(p, a);
    assert(xem().so === 2 && xem().cho === 2, JSON.stringify(xem()));
  }));

  check('Dot10-11c · web: cột mục dùng đủ danh sách; đang gõ thì hỏi; "MT sau ngày thi" không ghi ngày ở cột Hạn, Chi tiết có số MT và ngày thi', () => {
    const yc = doc('web/src/modules/duyet/YeuCauCuaToi.tsx'), ds = doc('web/src/modules/congViec/DanhSachViec.tsx');
    assert(!/gon/.test(yc) && /<YeuCauCuaToi \/>/.test(doc('web/src/modules/congViec/HoTroHocVienTab.tsx')) && /conViec/.test(yc) && !/y\.loai === x\.loai/.test(yc), 'một danh sách, không lọc gần đúng');
    assert(/<GacChuDo /.test(yc) && (yc.match(/boChuRoi\(/g) ?? []).length === 3, 'đổi dòng / gập dòng / gập nhóm đều hỏi');
    const han = ds.slice(ds.indexOf('export function HanA'), ds.indexOf('const MuiDi'));
    assert(!han.includes('mt-thi'), 'cột Hạn');
    assert(shared.chuDuTen(shared.tenViecDu({ key: 'mt-thi:1', group: 'missing_data', tieuDe: 'MT2, 3 sau ngày thi · Lê An', statusLabel: 'Thi 02/10/26' })) === 'MT sau ngày thi · MT2, 3 · Thi 02/10/26', 'ô Việc');
    const con = ['web/src', 'shared'].flatMap(tep).filter((f) => /Tất cả yêu cầu ›|yêu cầu chờ duyệt ›/.test(doc(f)));
    assert(!con.length, con.join());
  });
}
