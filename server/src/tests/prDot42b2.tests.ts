/**
 * PHÉP KIỂM ĐỢT 42b-2 (N497 ②, N498, N501, N506; `docs/superpowers/specs/2026-12-26-sau-v75/42b-ho-so-lop.md` Việc 6 đến 10): Hồ sơ Lớp, dải Sắp chuyển,
 * Mới vào, tab Tình hình học tập - SOS, Kết quả đầu ra tại chỗ, ⋯ chia tầng. Phần máy chủ dựng trong giao dịch rồi cuộn lại (`thu`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export async function runPrDot42b2Tests(t: any) {
  const { assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 42b-2 · Hồ sơ Lớp: Sắp chuyển, SOS so từng đợt, ⋯ chia tầng');
  const d: any = await import('../../../shared/domain/index.ts');
  const { chayTrongRequest, xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { mondayOf, ensurePeriod }: any = await import('../platform/week.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { setConfig }: any = await import('../demoConfig.ts');
  const intake: any = await import('../classes/intake.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const bg: any = await import('../classes/banGiao.ts');
  const dai: any = await import('../classes/daiChuyenLop.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r\n/g, '\n');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const check = t.check as (ten: string, fn: () => void) => void;

  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const them = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const NOW = new Date().toISOString(), T2 = mondayOf(TODAY) as string, SAU = addDays(T2, 7) as string, QL = P.mbManager;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let seq = 0;
  const lop = () => {
    const start = addDays(T2, -70);
    return intake.createClass(P.admin, { code: `MB D42B2-${++seq}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: ensurePeriod(start).id }).id as number;
  };
  const em = (classId: number) => {
    seq += 1; const bd = addDays(T2, -70);
    const sid = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D42B2-${seq}`, `Học viên D42B2 ${seq}`, `hoc vien d42b2 ${seq}`, MB, NOW);
    them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, classId, bd, NOW);
    them(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, ensurePeriod(bd).id, bd, NOW);
    xoaNho(); return sid;
  };
  const nguoi = () => accounts.createAccount(P.admin, { email: `d42b2.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d42b2', fullName: `GV D42B2 ${seq}`, roles: [{ role: 'teacher', branches: ['MB'] }] }).userId as number;
  const gan = (l: number, u: number, skill: string | null = null) => them(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, l, skill, skill === null ? 1 : 0, NOW);
  const chuyen = (tu: number, den: number, ids: number[], tuan = SAU) => {
    const r = lenh.raLenh(QL, { lopNguonId: tu, boiCanh: 'giua-khoa', tuanChung: null, dongs: ids.map((studentId) => ({ studentId, huong: 'chuyen_lop', toClassId: den, tuan })) }); xoaNho();
    assert(!r.failed?.length, `ra lệnh: ${JSON.stringify(r.failed)}`);
    return ids.map((id) => get('SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC', id).id as number);
  };
  const PR = { phase: 'running', finalWeekStart: null, startWeekStart: null, totalWeeks: null } as any;
  const daiCua = (u: number, l: number) => { xoaNho(); return dai.daiLop(loadPrincipal(u), l, { pr: PR, ft: true, ct: 'FT' }); };
  /** Lớp cũ (GVCN dạy W, S; GV Listening; GV Reading) và lớp mới (GV khác hết). */
  const canh = () => {
    const cu = lop(), moi = lop(), [cn, gl, gr, cnMoi] = [nguoi(), nguoi(), nguoi(), nguoi()];
    gan(cu, cn); for (const k of ['writing1', 'writing2', 'speaking']) gan(cu, cn, k); gan(cu, gl, 'listening'); gan(cu, gr, 'reading');
    gan(moi, cnMoi); for (const k of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) gan(moi, cnMoi, k);
    return { cu, moi, cn, gl, gr, cnMoi };
  };
  const cho = (x: any) => x.cho.map((c: any) => [c.mon, c.toi]);

  // ---------------------------------------------------------------- Việc 6
  check('42b2-1 · nhãn Mới vào: 14 ngày sau khi vào và đủ bàn giao, chưa đủ thì tới hết 1 tháng, đã mất thì không hiện lại', () => {
    const h = (vao: string, du: string | null, homNay: string) => d.hienMoiVao({ vao, du, homNay });
    bang([h('2026-09-07', '2026-09-02', '2026-09-21'), h('2026-09-07', '2026-09-02', '2026-09-22')], [true, false], 'đủ trước khi vào');
    bang([h('2026-09-07', '2026-09-20', '2026-10-04'), h('2026-09-07', '2026-09-20', '2026-10-05')], [true, false], 'đủ sau khi vào');
    bang([h('2026-09-07', null, '2026-10-07'), h('2026-09-07', null, '2026-10-08')], [true, false], 'chưa đủ');
    bang([h('2026-09-07', '2026-10-09', '2026-10-10'), h('2027-01-31', null, '2027-02-28'), h('2027-01-31', null, '2027-03-01')], [false, true, false], 'đủ sau khi nhãn đã mất, tháng ngắn');
  });
  check('42b2-2 · Sắp chuyển hai chiều: ai còn nợ, đọc được phiếu chưa, huỷ quyết định thì rời dải, tới tuần thì sang Mới vào', thu(() => {
    const c = canh(), sid = em(c.cu), [id] = chuyen(c.cu, c.moi, [sid]);
    bg.ghiMon(loadPrincipal(c.gl), id, 'listening', 'Nghe ổn.'); xoaNho();
    const diR = daiCua(c.gr, c.cu), di = diR.sapChuyen[0];
    bang([diR.sapChuyen.length, di.lenhId, di.studentId, di.chieu, di.lopId, di.tuan, di.huong, di.phieu], [1, id, sid, 'di', c.moi, SAU, 'chuyen_lop', true], 'lớp cũ');
    bang(cho(di).sort(), [['reading', true], [null, false]].sort(), 'GV Reading còn nợ, GVCN còn nợ');
    bang(cho(daiCua(c.gl, c.cu).sapChuyen[0]).filter((x: any) => x[1]), [], 'GV Listening đã ghi');
    bang([cho(daiCua(c.cn, c.cu).sapChuyen[0]).filter((x: any) => x[1]), daiCua(c.cn, c.cu).gop.banGiao], [[[null, true]], true], 'GVCN nợ phần mình');
    const den = daiCua(c.cnMoi, c.moi);
    bang([den.sapChuyen.map((x: any) => [x.chieu, x.lopId, x.doc]), den.moiVao, den.gop.sapNhan], [[['den', c.cu, true]], [], true], 'lớp mới, chưa xác nhận: đọc trước (N532)');
    assert(den.sapChuyen[0].cho.every((x: any) => x.ten && !x.toi), 'lớp mới thấy tên người còn nợ ở lớp cũ');

    /* GVCN xác nhận, còn Reading: lớp mới đọc được; Reading vẫn còn nợ. */
    bg.xacNhanBanGiao(loadPrincipal(c.cn), id, 'Học đều, PH nghe máy buổi tối.'); xoaNho();
    bang([daiCua(c.cnMoi, c.moi).sapChuyen[0].doc, cho(daiCua(c.gr, c.cu).sapChuyen[0])], [true, [['reading', true]]], 'đã xác nhận');

    /* BPXL thấy dải, không đọc phiếu. */
    const b = get(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'scheduler' AND NOT EXISTS (SELECT 1 FROM user_roles k WHERE k.user_id = ur.user_id AND k.id != ur.id) LIMIT 1`);
    if (b) assert(daiCua(b.id, c.moi).sapChuyen.every((x: any) => !x.doc && x.cho.every((y: any) => !y.toi)), 'BPXL đọc được phiếu');

    const [id2] = chuyen(c.cu, c.moi, [em(c.cu)]);
    lenh.huyLenh(QL, id2, 'Đổi ý'); xoaNho();
    bang([daiCua(c.cn, c.cu).sapChuyen.length, daiCua(c.cnMoi, c.moi).sapChuyen.length], [1, 1], 'huỷ quyết định thứ hai');

    setConfig('demo_date', SAU);
    try {
      lenh.thiHanhLenhDenHan(SAU); xoaNho();
      assert(get('SELECT trang_thai t FROM lenh_chuyen_lop WHERE id = ?', id).t === 'da_chuyen', 'chưa chuyển khi tới tuần');
      const m = daiCua(c.cnMoi, c.moi), n = daiCua(c.gr, c.cu);
      bang([m.sapChuyen, m.moiVao, m.gop.daNhan], [[], [{ studentId: sid, lenhId: id, phieu: true }], true], 'lớp mới sau khi chuyển');
      bang([n.sapChuyen.length, !!(n.banGiao || n.daChuyen || n.banGiaoMon.length), n.gop.banGiao], [0, true, false], 'lớp cũ: HV đã đi thì dải cũ còn');
    } finally { setConfig('demo_date', TODAY); }
  }));
  check('42b2-2b · HV đã đi mà GV lớp cũ còn nợ phiếu: dải Bàn giao cũ vẫn còn; tạm dừng, kết thúc học không vào Sắp chuyển', thu(() => {
    const c = canh(), [id] = chuyen(c.cu, c.moi, [em(c.cu)], T2);
    conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'da_chuyen' WHERE id = ?`).run(id);
    const x = daiCua(c.gr, c.cu);
    bang([x.sapChuyen, x.banGiaoMon.length, x.gop.banGiao], [[], 1, false], 'GV Reading còn chỗ ghi');
    const m = daiCua(c.cnMoi, c.moi);
    bang([m.moiVao.length, m.gop.daNhan], [1, true], 'lớp mới');
    const [id2] = chuyen(c.cu, c.moi, [em(c.cu)]);
    conn.prepare(`UPDATE lenh_chuyen_lop SET huong = 'bao_luu', lop_dich_id = NULL WHERE id = ?`).run(id2);
    bang(daiCua(c.cn, c.cu).sapChuyen, [], 'bảo lưu');
  }));
  check('42b2-2c · việc Bàn giao đã giao người khác: người được giao còn nợ, GV bộ môn thì không; môn đã bỏ, môn cùng GV không tính', thu(() => {
    const c = canh(), sid = em(c.cu), [id] = chuyen(c.cu, c.moi, [sid]), thay = nguoi();
    them(`INSERT INTO viec_ban_giao_mon (lop_id, mon, phu_trach_id, trang_thai, tao_luc) VALUES (?, 'reading', ?, 'mo', ?)`, c.cu, thay, NOW);
    bang([cho(daiCua(thay, c.cu).sapChuyen[0]).filter((x: any) => x[1]), cho(daiCua(c.gr, c.cu).sapChuyen[0]).filter((x: any) => x[1])], [[['reading', true]], []], 'giao Reading cho người khác');
    conn.prepare(`UPDATE lenh_chuyen_lop SET mon_bo = '["reading"]' WHERE id = ?`).run(id);
    gan(c.moi, c.gl, 'listening'); conn.prepare(`DELETE FROM teacher_assignments WHERE class_id = ? AND skill = 'listening' AND user_id = ?`).run(c.moi, c.cnMoi);
    bang(cho(daiCua(c.cn, c.cu).sapChuyen[0]), [[null, true]], 'bỏ Reading, Listening cùng GV');
  }));
  check('42b2-2d · HV tạm dừng mà quyết định còn chờ: không ai nợ bàn giao, dải ghi Tạm dừng; người dạy bổ trợ chỉ mở được hồ sơ HV mình dạy', thu(() => {
    const c = canh(), s1 = em(c.cu), s2 = em(c.cu); chuyen(c.cu, c.moi, [s1, s2]);
    conn.prepare(`UPDATE students SET status = 'inactive' WHERE id = ?`).run(s1);
    const cua = (u: number, sid: number) => daiCua(u, c.cu).sapChuyen.find((x: any) => x.studentId === sid);
    bang([cua(c.gr, s1).cho, cua(c.gr, s1).nghi, d.nutBanGiao(cua(c.gr, s1)) === 'viet'], [[], true, false], 'HV tạm dừng');
    bang([cho(cua(c.gr, s2)).some((x: any) => x[1]), cua(c.gr, s2).nghi, cua(c.gr, s2).mo], [true, false, true], 'HV đang học, GV dạy lớp');
    xoaNho(); const p = { ...loadPrincipal(nguoi()), boTro: [{ classId: c.cu, studentId: s2 }] };
    bang(dai.daiLop(p, c.cu, { pr: PR, ft: true, ct: 'FT' }).sapChuyen.map((x: any) => [x.studentId, x.mo]).sort(), [[s1, false], [s2, true]].sort(), 'người dạy bổ trợ');
  }));
  /* 43b-2 (N83): việc Bàn giao ở người giữ môn / GVCN ngày ra quyết định của TỪNG HV; đổi GV sau đó thì dải gọi đúng tên người đó, không gọi GV mới. */
  check('42b2-2e · đổi GV bộ môn, GVCN sau quyết định chuyển lớp: dải gọi tên người giữ ngày ra quyết định của từng HV, trùng người có việc Bàn giao', thu(() => {
    const c = canh(), s1 = em(c.cu), s2 = em(c.cu), [r2, cn2] = [nguoi(), nguoi()], QUA = addDays(TODAY, -3), KIA = addDays(TODAY, -6);
    const [l1, l2] = chuyen(c.cu, c.moi, [s1, s2]);
    conn.prepare('UPDATE lenh_chuyen_lop SET ngay_ra_lenh = ? WHERE id = ?').run(KIA, l1);
    conn.prepare('UPDATE lenh_chuyen_lop SET ngay_ra_lenh = ? WHERE id = ?').run(TODAY, l2);
    for (const [u, moi, sk] of [[c.gr, r2, 'reading'], [c.cn, cn2, null]] as const) {
      conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id = ? AND ${sk ? `skill = '${sk}'` : 'is_core = 1'}`).run(QUA, c.cu, u);
      them(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,?,'active',?)`, moi, c.cu, sk, sk ? 0 : 1, QUA, NOW);
    }
    xoaNho();
    const ten = (u: number) => get('SELECT full_name n FROM users WHERE id = ?', u).n as string;
    const goi = (u: number, sid: number, l = c.cu) => { const x = daiCua(u, l).sapChuyen.find((y: any) => y.studentId === sid); return ['reading', null].map((m) => x.cho.filter((y: any) => y.mon === m).map((y: any) => [y.ten, y.toi])); };
    bang(goi(c.gr, s1), [[[ten(c.gr), true]], [[ten(c.cn), false]]], 'HV có quyết định lúc GV cũ còn dạy');
    bang(goi(r2, s2), [[[ten(r2), true]], [[ten(cn2), false]]], 'HV có quyết định sau khi đổi GV');
    bang([goi(r2, s1)[0], goi(c.cnMoi, s1, c.moi)[0]], [[[ten(c.gr), false]], [[ten(c.gr), false]]], 'GV mới, lớp mới thấy đúng tên');
    for (const [u, n1, n2] of [[c.gr, 1, 0], [r2, 0, 1]] as const) {
      const v = bg.viecBanGiao(u).filter((x: any) => x.lopId === c.cu && x.mon === 'reading').flatMap((x: any) => x.emIds);
      bang([v.filter((i: number) => i === s1).length, v.filter((i: number) => i === s2).length], [n1, n2], 'việc Bàn giao cùng người với dải');
    }
  }));
  check('42b2-3 · số câu của daiLop: 1 hay 10 HV như nhau, một câu UNION (cộng một câu quyền tạm của GV lớp đến); bảng tham chiếu nhớ theo tiến trình không tính', thu(() => {
    const demCau = (fn: () => void) => { let n = 0; const goc = conn.prepare.bind(conn); (conn as any).prepare = (s: string) => { if (!/^\s*SELECT (value FROM demo_config|\* FROM classes$|p\.\*)/.test(s)) n += 1; return goc(s); }; try { fn(); } finally { (conn as any).prepare = goc; } return n; };
    const c = canh(), so = (u: number, l: number) => { const p = loadPrincipal(u); xoaNho(); return demCau(() => chayTrongRequest('GET', () => dai.daiLop(p, l, { pr: PR, ft: true, ct: 'FT' }))); };
    const do4 = () => [so(QL.userId, c.cu), so(QL.userId, c.moi), so(c.gr, c.cu), so(c.cnMoi, c.moi)];
    const k0 = do4(); chuyen(c.cu, c.moi, [em(c.cu)]); const k1 = do4(); chuyen(c.cu, c.moi, Array.from({ length: 9 }, () => em(c.cu))); const k10 = do4();
    console.log(`      (đo câu daiLop: 0 HV ${k0} · 1 HV ${k1} · 10 HV ${k10})`);
    bang([k1, k10], [[1, 1, 1, 2], [1, 1, 1, 2]], '1 và 10 HV');
  }));

  // ---------------------------------------------------------------- Việc 7
  check('42b2-4 · nút ở dòng Sắp chuyển; nền màu lớp học chỉ ở dải này; dải đứng trong thẻ Tổng hợp của cả hai loại lớp; dải cũ nhường chỗ theo `gop`', () => {
    const x = (toi: boolean, dd: boolean) => d.nutBanGiao({ cho: [{ ten: 'A', toi, mon: 'reading' }], doc: dd });
    bang([x(true, false), x(true, true), x(false, true), x(false, false), d.nutBanGiao({ cho: [], doc: true })], ['viet', 'viet', 'doc', null, 'doc'], 'nút');
    const css = doc('web/src/index.css').split('\n').filter((l) => l.includes('var(--lop-n)') && !/^\s*(\.hs-|--)/.test(l));
    assert(css.length > 0 && css.every((l) => l.startsWith('.sap-chuyen')), `--lop-n ngoài dải: ${css.filter((l) => !l.startsWith('.sap-chuyen'))}`);
    for (const tep of ['BangHoSoLop', 'BangDiemLopThuong']) assert(/\{sapChuyen\}/.test(doc(`web/src/modules/classes/${tep}.tsx`)) && /nhanChuyen\(/.test(doc(`web/src/modules/classes/${tep}.tsx`)), `${tep} thiếu dải hoặc nhãn`);
    const w = doc('web/src/modules/classes/DaiChuyenLop.tsx');
    for (const k of ['banGiao', 'sapNhan', 'daNhan']) assert(w.includes(`!dai.gop.${k} &&`), `dải ${k} không xét gop`);
    assert(/dai\.daChuyen && \(/.test(w) && /dai\.chuaChuyenDuoc && \(/.test(w) && /<DaiDoiGv dai=/.test(w) && /dai\.sapDay &&/.test(w), 'mất dải Đã chuyển, Chưa chuyển được, đổi GV, Chỉ xem');
  });

  // ---------------------------------------------------------------- Việc 8
  check('42b2-5 · Ý thức tách hai tab: link cũ mở đúng tab, BPXL không có cả hai; mỗi việc nằm ở đúng một tab', () => {
    const m = (tab: string, sub: string | null = null, yt = true) => d.tabMacDinhLop(tab, false, false, yt, true, sub);
    bang([m('y-thuc', 'phoi-hop'), m('y-thuc', 'tinh-hinh'), m('y-thuc'), m('tinh-hinh'), m('y-thuc', null, false), m('tinh-hinh', null, false), m('y-thuc', 'phoi-hop', false)],
      ['tinh-hinh', 'tinh-hinh', 'y-thuc', 'tinh-hinh', 'hoc-vien', 'hoc-vien', 'hoc-vien'], 'tab');
    const v = (group: string, them = {}) => d.laViecTinhHinhLop({ group, ...them });
    bang([v('phoi_hop_sos'), v('yt_hoi_tinh_hinh'), v('meeting_ket_qua'), v('meeting_ket_qua', { xuLyId: 3 }), v('yt_xu_ly'), v('bao_ph_yt', { loaiBaoPh: 'tinh_hinh' }), v('bao_ph_yt', { loaiBaoPh: 'sos' }), v('bao_ph_yt', { loaiBaoPh: 'vi_pham' }), v('bao_ph_yt')],
      [true, true, true, false, false, true, true, false, false], 'chia việc');
    const pg = doc('web/src/modules/classes/ClassOverviewPage.tsx'), c = doc('web/src/modules/yThuc/ClassYThucCard.tsx');
    assert(!/TabNho/.test(c) && /laViecTinhHinhLop\(/.test(c) && /laViecTinhHinhLop\(/.test(pg) && /params\.get\('sub'\)/.test(pg), 'web chưa tách tab bằng hàm chung');
  });

  // ---------------------------------------------------------------- Việc 9
  check('42b2-6 · SOS so từng đợt: nhẹ hơn hoặc ít kỹ năng hơn là tiến bộ, cùng mức thì không kèm dòng đếm kỹ năng (N624); MT cũ, MT nhập bù đều ra đợt; không còn chữ "Hết SOS" ở hồ sơ lớp', () => {
    const dot = (muc: number, kn: string[]) => ({ attemptId: 1, muc, kn, overall: null, kyVong: null });
    const so = (a: [number, string[]] | null, b: [number, string[]]) => d.soDotSos(a && dot(...a), { muc: b[0], kn: b[1] });
    bang([so([3, ['L', 'R', 'W']], [1, ['L']]), so([3, ['L', 'R', 'W', 'S']], [3, ['L', 'R', 'W']]), so([2, ['L', 'R']], [2, ['L', 'W']]), so([1, ['L']], [2, ['L', 'R']]), so(null, [2, ['L']]), so([2, ['L']], [0, []])],
      [{ loai: 'tien-bo', phu: 'SOS 3 → SOS 1' }, { loai: 'tien-bo', phu: null }, { loai: 'khong-tien-bo', phu: null }, { loai: 'nang-hon', phu: 'SOS 1 → SOS 2' }, { loai: 'dau', phu: null }, { loai: 'khong', phu: null }], 'so đợt');
    const tam = (a: [number, string[]], b: [number, string[]]) => d.soDotSos(dot(...a), { muc: b[0], kn: b[1], thieu: true }).loai;
    bang([tam([3, ['L', 'R', 'W', 'S']], [1, ['R']]), tam([2, ['L', 'R']], [2, ['L']]), tam([1, ['L']], [2, ['L', 'R']]), tam([2, ['L', 'R']], [2, ['L', 'W']])], ['thieu', 'thieu', 'nang-hon', 'khong-tien-bo'], 'MT còn thiếu điểm chưa kết luận tiến bộ');
    bang(d.dotSosCua([{ id: 9, kind: 'mock', status: 'done', sosLevel: 1, truot: ['reading'], thieu: ['listening'] }])[0].thieu, true, 'cờ thiếu điểm theo lượt');
    const mt = (id: number, sosLevel: number | null, them = {}) => ({ id, kind: 'mock', status: 'done', sosLevel, truot: ['writing', 'listening'], ...them });
    bang(d.dotSosCua([mt(1, 1), mt(2, 0), mt(3, 2, { status: 'planned', truot: ['writing2', 'writing1'] }), mt(4, null), mt(5, 3, { status: 'cancelled' }), mt(6, 1, { kind: 'mt0' })]).map((x: any) => [x.attemptId, x.muc, x.kn.join('')]),
      [[1, 1, 'LW'], [3, 2, 'W']], 'các đợt');
    for (const f of ['web/src/modules/yThuc/BangSosLop.tsx', 'web/src/modules/yThuc/ClassYThucCard.tsx', 'web/src/modules/yThuc/NhomYThucLop.tsx', 'web/src/modules/classes/BangHoSoLop.tsx', 'shared/domain/soSos.ts', 'shared/domain/bangLuot.ts']) assert(!/Hết SOS|hết SOS/.test(doc(f)), f);
  });

  check('42b2-6b · lớp đã kết thúc: từ Kết quả đầu ra đổi cách xem vẫn ở tab Học viên, không nhảy sang Tổng kết', () => {
    bang([d.tabMacDinhLop('hoc-vien', true), d.tabMacDinhLop(null, true)], ['hoc-vien', 'tong-ket'], 'tab');
    assert(/cuoiKhoa \? \{ tab: daKetThuc \? 'hoc-vien' : null, xem: null/.test(doc('web/src/modules/classes/ClassOverviewPage.tsx')), 'đổi cách xem không giữ tab');
  });

  // ---------------------------------------------------------------- Việc 10
  check('42b2-7 · ⋯ HV chia tầng: không mục nào mất hay thêm ở từng vai, khoá lạ vào Hồ sơ, Xoá cuối; TVV không có Case, Vi phạm', () => {
    const q = { suaHocVien: false, chuyenTiep: false, suaThongTin: false, suaThem: false, suaLoTrinh: false, gvLop: false };
    const VAI: Record<string, { ql: any; ngay: string[] }> = {
      GVCN: { ql: { ...q, suaHocVien: true, gvLop: true }, ngay: ['viec-rieng', 'vi-pham', 'tinh-hinh', 'case', 'xu-ly-y-thuc', 'nhap-diem'] },
      GV: { ql: { ...q, gvLop: true }, ngay: ['viec-rieng', 'case', 'vi-pham', 'tinh-hinh', 'nhap-diem'] },
      TVV: { ql: { ...q, suaThongTin: true, suaThem: true }, ngay: ['viec-rieng', 'tinh-hinh', 'ho-so'] },
      Head: { ql: { ...q, suaHocVien: true, chuyenTiep: true, suaThongTin: true, suaLoTrinh: true, tamDung: true }, ngay: ['viec-rieng', 'case', 'vi-pham', 'tinh-hinh', 'nhap-diem', 'ghi-kq-thi'] },
      Admin: { ql: { ...q, suaThongTin: true, chuyenLop: true, tamDung: true, nhapThiThat: true }, ngay: ['viec-rieng', 'ho-so'] },
    };
    for (const [vai, v] of Object.entries(VAI)) for (const status of ['active', 'inactive', 'finished']) for (const ft of [true, false]) {
      const muc = [...v.ngay.map((key) => ({ key })), ...d.mucQuanLyDong(v.ql, { status, ft }), { key: 'hoan-tac' }, { key: 'khoa-la' }] as { key: string; nguyHiem?: boolean }[];
      const tang = d.tangMenuHv(muc), ra = tang.flatMap((x: any) => x.muc.map((m: any) => m.key));
      bang([...ra].sort(), muc.map((m) => m.key).sort(), `${vai} ${status}`);
      assert(tang.every((x: any) => x.muc.length > 0), 'tầng rỗng');
      assert(tang.find((x: any) => x.tang === 'Hồ sơ').muc.at(-1).key === 'khoa-la', 'khoá lạ');
      assert(!ra.includes('xoa-hoc-vien') || (ra.at(-1) === 'xoa-hoc-vien' && tang.at(-1).muc.length === 1), 'Xoá cuối');
      if (vai === 'TVV') assert(!ra.includes('case') && !ra.includes('vi-pham'), 'TVV có Case / Vi phạm');
    }
    const h = d.tangMenuHv([...VAI.Head.ngay.map((key) => ({ key })), ...d.mucQuanLyDong(VAI.Head.ql, { status: 'active', ft: true })]);
    bang(h.map((x: any) => `${x.tang}: ${x.muc.map((m: any) => m.key).join(' ')}`), ['+ Task: viec-rieng case vi-pham tinh-hinh', 'Học tập: nhap-diem lo-trinh outcome ghi-kq-thi', 'Hồ sơ: info tam-dung-ket-thuc', 'Lớp: chuyen-lop', 'null: lich-su-sua', 'null: xoa-hoc-vien'], 'Head');
    assert(/menuHvTheoTang\(/.test(doc('web/src/modules/classes/thaoTacDongHocVien.tsx')) && /menuHvTheoTang\(mucMenu\)/.test(doc('web/src/modules/students/StudentDetailPage.tsx')), 'dòng HV và Hồ sơ HV chưa cùng cách chia');
  });
  check('42b2-8 · Cuối khoá lớp thường nằm trong cách xem Kết quả đầu ra: ai xem lớp cũng mở được như dải "Chốt lộ trình"; link cũ giữ, đổi cách xem lúc sửa dở vẫn hỏi', () => {
    const c = (vai: string | null, coDot: boolean) => d.cacCheDoLop({ vai, thuong: true, coDot }).includes('ket-qua');
    bang([c(null, true), c('admin', true), c('tvv', true), c(null, false), d.cacCheDoLop({ vai: 'admin', thuong: false, coDot: true }).includes('ket-qua')], [true, true, true, false, false], 'cách xem');
    const u = (s: string) => ({ pathname: '/hoc-vien/lop/7', search: s });
    bang([d.conTrongCuoiKhoa(u('?xem=cuoi-khoa'), u('?xem=cuoi-khoa&em=3')), d.conTrongCuoiKhoa(u('?xem=cuoi-khoa'), u('')), d.conTrongCuoiKhoa(u('?xem=cuoi-khoa'), u('?che-do=tien-do'))], [true, false, false], 'hỏi khi rời');
    const pg = doc('web/src/modules/classes/ClassOverviewPage.tsx'), tab = doc('web/src/modules/classes/TabHocVienLop.tsx'), ck = doc('web/src/modules/classes/CuoiKhoaLop.tsx');
    assert(!/<CuoiKhoaLop/.test(pg) && /cuoiKhoa \? 'ket-qua' : cheDo/.test(pg) && /xem: 'cuoi-khoa'/.test(pg) && /<CuoiKhoaLop [^>]*cachXem=\{cachXem\}/.test(tab) && !/<h1/.test(ck), 'Cuối khoá còn là trang riêng');
  });
}
