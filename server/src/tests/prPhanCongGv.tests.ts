/**
 * PHÉP KIỂM PC-GV-A (đặc tả 2026-10-30-phan-cong-gv-design.md · kế hoạch PR-A): luật thuần đổi người, lõi lưu nhiều lớp có hiệu lực,
 * chuyển Case / PA, áp lịch đổi tới hạn, Hoàn tác, GV cũ chỉ xem có hạn, đường đọc góc Phân công GV.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrPhanCongGvTests(t: YThucTestKit) {
  const { check, assert } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nPC-GV-A · Phân công GV có hiệu lực (máy chủ)');

  /* ---------------------------------------------------------------- A1 · luật thuần */
  const FT = ['listening', 'reading', 'writing1', 'writing2', 'speaking'];
  const LRWS = ['listening', 'reading', 'writing', 'speaking'];
  const s = (userId: number, skill: string | null) => ({ userId, skill, isCore: skill === null });

  check('A1 · demPhanCong dữ liệu mockup v9 (16 lớp): FT 47 · thường 18 · GVCN FT 10 · thường 6; Hà FT = 7; Châu không có', () => {
    const G: Record<string, number> = {};
    const id = (k: string) => (G[k] ??= Object.keys(G).length + 1);
    const COT: Record<string, Record<string, string>> = {
      FT: { L: 'listening', R: 'reading', W1: 'writing1', W2: 'writing2', S: 'speaking' },
      FOU: { L: 'listening', R: 'reading', 'G+V': 'writing', P: 'speaking' }, BE: { L: 'listening', R: 'reading', W: 'writing', S: 'speaking' }, PREFOU: {},
    };
    const LOP: [string, Record<string, string>][] = [
      ['FT', { L: 'ha', R: 'ha', W1: 'miguel', W2: 'miguel', S: 'thea', CN: 'ha' }], ['FT', { L: 'dung', R: 'hang', W1: 'yen', W2: 'yen', S: 'miguel', CN: 'dung' }],
      ['FT', { L: 'ha', R: 'phong', W1: 'uyen', W2: 'lien', S: 'thea', CN: 'phong' }], ['FT', { L: 'ha', R: 'linh', W1: 'duy', W2: 'duy', S: 'miguel', CN: 'ha' }],
      ['FT', { L: 'phong', R: 'ha', W1: 'yen', W2: 'anh', S: 'thea', CN: 'anh' }], ['FT', { L: 'hang', R: 'hang', W1: 'miguel', W2: 'uyen', S: '', CN: 'hang' }],
      ['FT', { L: 'dung', R: 'ha', W1: 'linh', W2: 'linh', S: 'miguel', CN: 'linh' }], ['FT', { L: 'ha', R: 'dung', W1: 'duy', W2: 'yen', S: 'thea', CN: 'duy' }],
      ['FT', { L: 'phong', R: 'linh', W1: 'anh', W2: 'anh', S: 'miguel', CN: 'phong' }], ['FT', { L: 'uyen', R: 'uyen', W1: '', W2: '', S: 'thea', CN: 'uyen' }],
      ['FOU', { L: 'anh', R: 'anh', 'G+V': 'anh', P: 'miguel', CN: 'anh' }], ['FOU', { L: 'yen', R: 'yen', 'G+V': 'yen', P: 'thea', CN: 'yen' }],
      ['BE', { L: 'linh', R: 'linh', W: 'duy', S: 'thea', CN: 'linh' }], ['BE', { L: 'dung', R: 'hang', W: 'hang', S: 'miguel', CN: 'hang' }],
      ['PREFOU', { CN: 'uyen' }], ['PREFOU', { CN: 'ha' }],
    ];
    id('chau');
    const lop = LOP.map(([ct, o]) => {
      const slots = Object.entries(o).filter(([, g]) => g).map(([k, g]) => (k === 'CN' ? s(id(g), null) : s(id(g), COT[ct][k])));
      return { ft: ct === 'FT', slots: d.moRongPhanCong(ct === 'FT' ? null : ct, ct === 'PREFOU' ? ['tong_hop'] : ct === 'FT' ? FT : LRWS, slots) };
    });
    const m = d.demPhanCong(lop);
    const tong = { ft: 0, th: 0, cnFt: 0, cnTh: 0 };
    for (const x of m.values()) for (const k of Object.keys(tong) as (keyof typeof tong)[]) tong[k] += x[k];
    assert(tong.ft === 47 && tong.th === 18 && tong.cnFt === 10 && tong.cnTh === 6, `tổng ${JSON.stringify(tong)}`);
    assert(m.get(id('ha')).ft === 7, `Hà FT ${m.get(id('ha')).ft}`);
    assert(m.get(id('chau')) === undefined, 'Châu 0 lớp không có dòng');
  });

  const A = 1, B = 2, C = 3;
  check('A1 · doiTheoO FT đổi L: A dạy L + GVCN, L sang B → một dòng listening A → B', () => {
    const r = d.doiTheoO('FT', FT, [s(A, null), s(A, 'listening'), s(C, 'reading')], [s(A, null), s(B, 'listening'), s(C, 'reading')]);
    assert(JSON.stringify(r) === JSON.stringify([{ khoa: 'listening', nguoiCu: A, nguoiMoi: B }]), JSON.stringify(r));
  });
  check('A1 · doiTheoO Pre FOU đổi GVCN → đúng một dòng gvcn (không dòng tong_hop)', () => {
    const cu = d.moRongPhanCong('PREFOU', ['tong_hop'], [s(A, null)]);
    const moi = d.moRongPhanCong('PREFOU', ['tong_hop'], [s(B, null)]);
    const r = d.doiTheoO('PREFOU', ['tong_hop'], cu, moi);
    assert(r.length === 1 && r[0].khoa === 'gvcn' && r[0].nguoiCu === A && r[0].nguoiMoi === B, JSON.stringify(r));
  });
  check('A1 · doiTheoO bỏ người (A → Chưa có) và Chưa có → B: không phải cặp bàn giao', () => {
    const r = d.doiTheoO('FT', FT, [s(A, null), s(A, 'reading'), s(A, 'listening')], [s(A, null), s(A, 'reading')]);
    assert(r.length === 1 && r[0].nguoiCu === A && r[0].nguoiMoi === null && !d.laCapBanGiao(r[0]), JSON.stringify(r));
    const r2 = d.doiTheoO('FT', FT, [s(A, null), s(A, 'reading')], [s(A, null), s(A, 'reading'), s(B, 'speaking')]);
    assert(r2.length === 1 && r2[0].nguoiCu === null && r2[0].nguoiMoi === B && !d.laCapBanGiao(r2[0]), JSON.stringify(r2));
  });
  check('A1 · doiTheoO giữ môn gộp cũ: lớp PET có dòng listening_speaking cũ → không sinh dòng đổi; apDoi bỏ dòng đó (ghiPhanCong tự giữ)', () => {
    const cu = [s(A, null), s(A, 'listening'), s(C, 'listening_speaking')];
    const r = d.doiTheoO('PET', LRWS, cu, [s(A, null), s(A, 'listening')]);
    assert(r.length === 0, JSON.stringify(r));
    assert(!d.apDoi(cu, [], LRWS).some((x: any) => x.skill === 'listening_speaking'), 'apDoi bỏ dòng môn gộp cũ');
  });
  check('A1 · apDoi áp đổi L A → B + giữ ô khác', () => {
    const r = d.apDoi([s(A, null), s(A, 'listening'), s(C, 'reading')], [{ khoa: 'listening', nguoiCu: A, nguoiMoi: B }], FT);
    const k = r.map((x: any) => `${x.isCore ? 'gvcn' : x.skill}:${x.userId}`).sort().join(',');
    assert(k === `gvcn:${A},listening:${B},reading:${C}`, k);
  });
  check('A1 · caseThuocO: ô L → Case L, không R; ô GVCN (A còn dạy L) → Case R + không kỹ năng, không L; ô W1 → Case W1', () => {
    assert(d.caseThuocO('FT', 'listening', new Set(), 'listening') && !d.caseThuocO('FT', 'listening', new Set(), 'reading'), 'ô L');
    const con = new Set(['listening']);
    assert(d.caseThuocO('FT', 'gvcn', con, 'reading') && !d.caseThuocO('FT', 'gvcn', con, 'listening') && d.caseThuocO('FT', 'gvcn', con, null), 'ô GVCN');
    assert(d.caseThuocO('FT', 'writing1', new Set(), 'writing1') && !d.caseThuocO('FT', 'writing1', new Set(), 'writing2'), 'ô W1');
  });
  check('A1 · mốc (N68: 30 ngày): xemDen 30/10 → 29/11, 02/11 → 02/12; hạn bàn giao 30/10 (T6) → 02/11, tối thiểu 3 ngày (N479)', () => {
    assert(d.xemDen('2026-10-30') === '2026-11-29' && d.xemDen('2026-11-02') === '2026-12-02', 'xemDen');
    assert(d.hanBanGiaoGv('2026-10-30') === '2026-11-02', d.hanBanGiaoGv('2026-10-30'));
  });
  check('A1 · nguoiVietBanGiao: A không nghỉ → gv-cu; A nghỉ → GVCN P; A nghỉ và là GVCN → QL', () => {
    const P0 = 9;
    const a = d.nguoiVietBanGiao({ cuNghi: false, nguoiCu: A, gvcn: P0, gvcnNghi: false });
    const b = d.nguoiVietBanGiao({ cuNghi: true, nguoiCu: A, gvcn: P0, gvcnNghi: false });
    const c = d.nguoiVietBanGiao({ cuNghi: true, nguoiCu: A, gvcn: A, gvcnNghi: true });
    assert(a.loai === 'gv-cu' && a.id === A && b.loai === 'gvcn' && b.id === P0 && c.loai === 'ql' && c.id === null, JSON.stringify([a, b, c]));
  });

  /* ---------------------------------------------------------------- dựng dữ liệu (một lần; mỗi phép kiểm ghi cuộn lại) */
  const { conn, P, TODAY, addDays } = t;
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const classes: any = await import('../classes/classes.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const mig: any = await import('../migrate/prPhanCongGv.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const { setConfig } = await import('../demoConfig.ts');
  const datNgay = (n: string) => { setConfig('demo_date', n); xoaNho(); };
  const maLoi = (fn: () => unknown): any => { try { fn(); return null; } catch (e: any) { return e; } };
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const NOW = new Date().toISOString();
  const T2 = week.mondayOf(TODAY) as string;
  /* N79: ngày demo là thứ Hai — "lưu ngay" thứ Hai / thứ Ba để Case GV cũ tới hết thứ Ba. Phép kiểm đường CHUYỂN NGAY chạy ở thứ Tư (giữa tuần). */
  const T4 = addDays(T2, 2);
  const giuaTuan = <T>(fn: () => T) => () => thu(() => { datNgay(T4); try { return fn(); } finally { datNgay(TODAY); } });
  const tuan = (thuHai: string) => week.ensurePeriod(thuHai).id as number;
  let seq = 0;
  const nguoi = (roles: any[] = [{ role: 'teacher', branches: ['MB'] }]) => accounts.createAccount(P.admin, {
    email: `pcgv.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-pcgv', fullName: `Thử PCGV ${seq}`, roles,
  }).userId as number;
  const start = addDays(T2, -7 * 4);
  const lopMoi = (code: string) => intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: tuan(start) }).id as number;
  const gan = (l: number, u: number, skill: string | null) => conn.prepare(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`,
  ).run(u, l, skill, skill === null ? 1 : 0, NOW);
  /* gA: GVCN + L + S · gC: R · gD: W1, W2 — lớp X, Y, Z cùng bức tranh. gB, gF: chưa dạy. */
  const [gA, gB, gC, gD, gF] = [nguoi(), nguoi(), nguoi(), nguoi(), nguoi()];
  const X = lopMoi('MB PCGV-X'), Y = lopMoi('MB PCGV-Y'), Z = lopMoi('MB PCGV-Z');
  /* Thêm 5 lớp cùng bức tranh — đo lưu / Hoàn tác 8 lớp (trần một lần lưu). */
  const THEM = [1, 2, 3, 4, 5].map((i) => lopMoi(`MB PCGV-L${i}`));
  for (const l of [X, Y, Z, ...THEM]) { gan(l, gA, null); gan(l, gA, 'listening'); gan(l, gC, 'reading'); gan(l, gD, 'writing1'); gan(l, gD, 'writing2'); gan(l, gA, 'speaking'); }
  xoaNho();
  const QL = P.mbManager;
  const slotsCua = (l: number) => all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, l)
    .map((r) => ({ userId: r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
  const doiO = (l: number, khoa: string, u: number) => slotsCua(l).filter((x) => (x.isCore ? 'gvcn' : x.skill) !== khoa)
    .concat(khoa === 'gvcn' ? [{ userId: u, skill: null, isCore: true }] : [{ userId: u, skill: khoa, isCore: false }]);
  const ai = (l: number, khoa: string) => all(`SELECT user_id FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND ${khoa === 'gvcn' ? 'is_core = 1' : 'skill = ?'}`,
    ...(khoa === 'gvcn' ? [l] : [l, khoa])).map((r) => r.user_id);
  const T14 = tuan(addDays(T2, 14));

  /* ---------------------------------------------------------------- A2 · bảng doi_phan_cong + luuPhanCong */
  check('A2 · migrate chạy hai lần không lỗi, bảng + 3 chỉ mục có', () => {
    mig.migratePrPhanCongGv(conn, []); mig.migratePrPhanCongGv(conn, []);
    const cm = all(`SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'doi_phan_cong' AND name LIKE 'ix_doi_pc_%'`).map((r) => r.name).sort().join(',');
    assert(cm === 'ix_doi_pc_cho,ix_doi_pc_cu,ix_doi_pc_lop', cm);
  });
  check('A2 · Ngay hôm nay: QL đổi L X → dòng da_ap; dòng cũ ended effective_to = hôm nay; người mới active từ hôm nay; xem_den = +30 (N68)', () => thu(() => {
    const r = pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }] });
    const dong = one(`SELECT * FROM doi_phan_cong WHERE id = ?`, r.lo);
    assert(dong.trang_thai === 'da_ap' && dong.khoa === 'listening' && dong.nguoi_cu === gA && dong.nguoi_moi === gB && dong.lo === r.lo, JSON.stringify(dong));
    assert(dong.xem_den === addDays(TODAY, 30) && dong.tao_ban_giao === 1, `xem_den ${dong.xem_den}`);
    const cu = one(`SELECT * FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND skill = 'listening' ORDER BY id DESC LIMIT 1`, X, gA);
    const moi = one(`SELECT * FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND skill = 'listening' AND status = 'active'`, X, gB);
    assert(cu.status === 'ended' && cu.effective_to === TODAY && moi?.effective_from === TODAY, JSON.stringify({ cu, moi }));
    assert(ai(X, 'gvcn')[0] === gA, 'GVCN giữ');
  }));
  check('A2 · Từ tuần: dòng cho, teacher_assignments KHÔNG đổi; chọn tuần này → 400', () => thu(() => {
    const truoc = JSON.stringify(slotsCua(X));
    const r = pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }], hieuLuc: { loai: 'tuan', tuanId: T14 } });
    const dong = one(`SELECT * FROM doi_phan_cong WHERE id = ?`, r.lo);
    assert(dong.trang_thai === 'cho' && dong.hieu_luc === addDays(T2, 14) && r.lop[0].cho === true, JSON.stringify(dong));
    assert(JSON.stringify(slotsCua(X)) === truoc, 'phân công giữ nguyên');
    const e = maLoi(() => pc.luuPhanCong(QL, { lop: [{ classId: Y, slots: doiO(Y, 'listening', gB) }], hieuLuc: { loai: 'tuan', tuanId: tuan(T2) } }));
    assert(e?.status === 400 && /tuần sau tuần này/.test(e.message), e?.message);
  }));
  check('A2 · RF2 thay lịch đổi cùng ô: A→B từ tuần +14, rồi A→C cùng tuần → dòng B huỷ, còn đúng một dòng cho A→C', () => thu(() => {
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }], hieuLuc: { loai: 'tuan', tuanId: T14 } });
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gF) }], hieuLuc: { loai: 'tuan', tuanId: T14 } });
    const ds = all(`SELECT nguoi_moi, trang_thai, ly_do_huy FROM doi_phan_cong WHERE class_id = ? ORDER BY id`, X);
    assert(ds.length === 2 && ds[0].trang_thai === 'huy' && ds[0].ly_do_huy === 'thay bằng lần đổi sau' && ds[1].trang_thai === 'cho' && ds[1].nguoi_moi === gF, JSON.stringify(ds));
  }));
  check('A2 · RF5 hai lớp, lớp 2 sai phiên bản → 409 details.classId = lớp 2; lớp 1 không có dòng đổi, phân công giữ', () => thu(() => {
    const truoc = JSON.stringify(slotsCua(X));
    const e = maLoi(() => pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }, { classId: Y, slots: doiO(Y, 'reading', gB), phienBan: '1,2,3' }] }));
    assert(e?.status === 409 && e.details?.classId === Y, `${e?.status} ${JSON.stringify(e?.details)}`);
    assert(!one(`SELECT 1 FROM doi_phan_cong WHERE class_id IN (?, ?)`, X, Y) && JSON.stringify(slotsCua(X)) === truoc, 'không ghi lớp 1');
    const e2 = maLoi(() => pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }, { classId: Y, slots: doiO(Y, 'gvcn', gB) }] }));
    assert(e2?.status === 400 && e2.details?.classId === Y && e2.details?.khoa === 'gvcn' && e2.message.startsWith('MB PCGV-Y · '), `${e2?.message} ${JSON.stringify(e2?.details)}`);
    assert(!one(`SELECT 1 FROM doi_phan_cong WHERE class_id = ?`, X), 'sai luật lớp 2 → lớp 1 không ghi');
  }));
  check('A2 · RF1 GV nghỉ: người giữ W2 lớp X hết vai → lưu lớp Y (không có người đó) đạt; lưu X đổi ô khác mà giữ W2 → 400 "đã nghỉ"; đổi cả W2 → đạt', () => thu(() => {
    const gN = nguoi();
    conn.prepare(`UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND skill = 'writing2' AND status = 'active'`).run(gN, X);
    conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(gN);
    xoaNho();
    pc.luuPhanCong(QL, { lop: [{ classId: Y, slots: doiO(Y, 'speaking', gB) }] });
    const e = maLoi(() => pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'speaking', gB) }] }));
    assert(e?.status === 400 && /đã nghỉ/.test(e.message) && e.details?.khoa === 'writing2', `${e?.message} ${JSON.stringify(e?.details)}`);
    const moi = doiO(X, 'speaking', gB).filter((x: any) => x.skill !== 'writing2').concat([{ userId: gD, skill: 'writing2', isCore: false }]);
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: moi }] });
    assert(ai(X, 'writing2')[0] === gD && ai(X, 'speaking')[0] === gB, 'đổi cả W2 đạt');
  }));
  check('A2 · quyền: CX, TVV, GVBM → 403; GVCN đổi ô bộ môn lớp mình đạt, đổi ô GVCN → 403; PUT /teachers cũ vẫn trả bức tranh', () => thu(() => {
    const cx = loadPrincipal(nguoi([{ role: 'cx', branches: [] }]));
    const tvv = loadPrincipal(nguoi([{ role: 'consultant', branches: ['MB'] }]));
    for (const [ten, p] of [['CX', cx], ['TVV', tvv], ['GVBM', loadPrincipal(gC)]] as const) {
      assert(maLoi(() => pc.luuPhanCong(p, { lop: [{ classId: X, slots: doiO(X, 'speaking', gB) }] }))?.status === 403, `${ten} phải 403`);
    }
    const gvcn = loadPrincipal(gA);
    pc.luuPhanCong(gvcn, { lop: [{ classId: X, slots: doiO(X, 'speaking', gB) }] });
    assert(ai(X, 'speaking')[0] === gB, 'GVCN đổi S');
    assert(one(`SELECT COUNT(*) n FROM notifications WHERE kind = 'phan_cong_gvcn' AND entity_id = ?`, X).n === 0, 'PR-TB2: GVCN đổi phân công là nhật ký — không chuông QL');
    assert(maLoi(() => pc.luuPhanCong(gvcn, { lop: [{ classId: X, slots: doiO(X, 'gvcn', gC) }] }))?.status === 403, 'GVCN đổi GVCN 403');
    const v = classes.setClassTeachers(QL, Y, { slots: doiO(Y, 'reading', gF), phienBan: classes.classTeachers(QL, Y).phienBan });
    assert(v.bySkill.some((x: any) => x.skill === 'reading' && x.userId === gF) && v.core[0]?.userId === gA, 'PUT cũ trả bức tranh mới');
  }));
  check('A2 · (AUDIT-2111 P1-05) PUT /teachers: thiếu / sai `slots` → 400, phân công lớp không đổi (cả POST /phan-cong/luu); thiếu phiên bản → 400 (sau quyền: CX 403); trả `lo` → Hoàn tác', () => thu(() => {
    const truoc = JSON.stringify(slotsCua(Y));
    for (const sai of [{}, { teachers: 'x' }, { slots: 'x' }, { slots: null }]) {
      const e = maLoi(() => classes.setClassTeachers(QL, Y, { ...sai, phienBan: classes.classTeachers(QL, Y).phienBan }));
      assert(e?.status === 400 && /phân công/.test(e.message), `${JSON.stringify(sai)}: ${e?.status} ${e?.message}`);
    }
    const e2 = maLoi(() => pc.luuPhanCong(QL, { lop: [{ classId: Y }] }));
    assert(e2?.status === 400 && /Thiếu danh sách phân công/.test(e2.message), `luu thiếu slots: ${e2?.status} ${e2?.message}`);
    const e3 = maLoi(() => classes.setClassTeachers(QL, Y, { slots: doiO(Y, 'reading', gF) }));
    assert(e3?.status === 400 && /phiên bản/.test(e3.message), `thiếu phiên bản: ${e3?.status} ${e3?.message}`);
    const cx = loadPrincipal(nguoi([{ role: 'cx', branches: [] }]));
    assert(maLoi(() => classes.setClassTeachers(cx, Y, { slots: [] }))?.status === 403, 'CX không phiên bản → 403 (quyền trước)');
    assert(JSON.stringify(slotsCua(Y)) === truoc, 'phân công lớp không đổi');
    const v = classes.setClassTeachers(QL, Y, { slots: doiO(Y, 'reading', gF), phienBan: classes.classTeachers(QL, Y).phienBan });
    assert(typeof v.lo === 'number' && ai(Y, 'reading')[0] === gF, `trả lo: ${v.lo}`);
    pc.hoanTacLuu(QL, { lo: v.lo });
    assert(JSON.stringify(slotsCua(Y)) === truoc, 'Hoàn tác trả lại như cũ');
  }));

  /* ---------------------------------------------------------------- A3 · chuyển Case / PA sang người mới */
  const util: any = await import('../util.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const at: any = await import('../fasttrack/attempts.ts');
  const own: any = await import('../cases/owner.ts');
  const ss: any = await import('../cases/sosState.ts');
  let soEm = 0;
  const emMoi = (l: number) => {
    const ten = `Thử PCGV HV ${++soEm}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-PCGV-${soEm}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, l, start, NOW);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at)
      VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`).run(sid, tuan(start), start, NOW);
    return sid;
  };
  const caseMoi = (sid: number, category: string | null, owner: number | null) => Number(conn.prepare(
    `INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind) VALUES (?,?,?,?, 'open', ?, 'teacher_report')`,
  ).run(sid, category, category, owner, NOW).lastInsertRowid);
  const paMoi = (caseId: number, performer: number) => Number(conn.prepare(
    `INSERT INTO case_interventions (case_id, kind, status, performer_user_id, created_at) VALUES (?, 'teaching_adjust', 'started', ?, ?)`,
  ).run(caseId, performer, NOW).lastInsertRowid);
  const chu = (caseId: number) => one(`SELECT owner_user_id AS u FROM sos_cases WHERE id = ?`, caseId).u;
  const emX = emMoi(X);
  xoaNho();
  /** N140 PR-A2: thả = chờ người nhận chọn; người nhận Tiếp tục → chủ + PA đổi. */
  const nhanSvc: any = await import('../cases/nhanCase.ts');
  const tiepTuc = (u: number, cid: number) => { xoaNho(); nhanSvc.nhanCase(loadPrincipal(u), cid, { chon: 'tiep_tuc' }); xoaNho(); };

  check('A3 · đổi L ngay: Case L mở của A → B (có lịch sử); Case R của A giữ A; PA L A thực hiện → B', giuaTuan(() => {
    const cL = caseMoi(emX, 'listening', gA), cR = caseMoi(emX, 'reading', gA), pa = paMoi(cL, gA);
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }] });
    assert(chu(cL) === gA && one(`SELECT nguoi_moi u FROM viec_han_lan WHERE loai = 'cho_nhan' AND viec_id = ?`, cL)?.u === gB, 'N140 PR-A2: thả ngay → chờ B nhận');
    tiepTuc(gB, cL);
    assert(chu(cL) === gB && chu(cR) === gA, `L ${chu(cL)} R ${chu(cR)}`);
    const h = one(`SELECT * FROM sos_case_history WHERE case_id = ? AND field = 'owner_user_id' ORDER BY id DESC LIMIT 1`, cL);
    assert(h && h.old_value === String(gA) && h.new_value === String(gB) && h.actor_user_id === gB, JSON.stringify(h));
    const p = one(`SELECT performer_user_id AS u, performer_name AS n FROM case_interventions WHERE id = ?`, pa);
    assert(p.u === gB && p.n === null, JSON.stringify(p));
    assert(one(`SELECT 1 FROM sos_case_history WHERE case_id = ? AND field = 'pa_performer'`, cL), 'lịch sử PA');
  }));
  check('A3 · đổi GVCN, A còn dạy L: Case R (A giữ vì là GVCN) → B; Case L giữ A; Case không kỹ năng → B', giuaTuan(() => {
    const cL = caseMoi(emX, 'listening', gA), cR = caseMoi(emX, 'reading', gA), c0 = caseMoi(emX, null, gA);
    paMoi(c0, gA);   // Case có PA (không còn Thêm PA) → thả ngay; Case R chưa PA (Thêm PA phát sinh trước mốc — việc của A) → giữ A (N140)
    const moi = doiO(X, 'gvcn', gB).concat([{ userId: gB, skill: 'speaking', isCore: false }]).filter((x: any) => !(x.skill === 'speaking' && x.userId === gA));
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: moi }] });
    assert(ai(X, 'gvcn')[0] === gB, 'GVCN mới');
    const giuR = one(`SELECT nguoi_cu, nguoi_moi FROM viec_han_lan WHERE loai = 'cho_chuyen' AND viec_id = ?`, cR);
    const nhanLa = (cid: number) => one(`SELECT nguoi_moi u FROM viec_han_lan WHERE loai = 'cho_nhan' AND viec_id = ?`, cid)?.u;
    assert(chu(cR) === gA && giuR?.nguoi_moi === gB && chu(cL) === gA && nhanLa(c0) === gB, `R ${chu(cR)} ${JSON.stringify(giuR)} L ${chu(cL)} 0 ${nhanLa(c0)}`);
    paMoi(cR, gA); xoaNho(); ss.dongBoTrangThaiCase(cR);   // A thêm PA → hết việc trước mốc → chờ B nhận
    assert(nhanLa(cR) === gB, `A thêm PA → R chờ B nhận: ${nhanLa(cR)}`);
  }));
  check('A3 · điểm A đã nhập giữ entered_by A sau khi đổi L', () => thu(() => {
    const id = kh.xepMoi(QL, { studentId: emX, attemptNo: 1, tuan: Object.fromEntries(['listening', 'reading', 'writing', 'speaking'].map((k) => [k, tuan(T2)])), force: true }).id as number;
    at.saveScore(QL, id, 'listening', { band: 6 }, TODAY);
    conn.prepare(`UPDATE assessment_scores SET entered_by = ? WHERE attempt_id = ? AND skill = 'listening'`).run(gA, id);
    const truoc = JSON.stringify(one(`SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, id));
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }] });
    assert(JSON.stringify(one(`SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, id)) === truoc, 'ô điểm không đổi');
  }));
  check('A3 · B nhận MỘT thông báo phan_cong_moi (có số Case · PA); lưu lại cùng ô không báo lần hai', giuaTuan(() => {
    paMoi(caseMoi(emX, 'listening', gA), gA);   // N140: Case không còn gì của A → thả ngay, chờ B nhận (chuông "Nhận Case") — Đợt 24d: không tính vào tin nhận lớp
    caseMoi(emX, 'listening', null);            // chưa có người → B đứng tên ngay
    const r = pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }] });
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: slotsCua(X) }] });
    const tb = all(`SELECT * FROM notifications WHERE user_id = ? AND kind = 'phan_cong_moi'`, gB);
    assert(tb.length === 1 && tb[0].dedup_key === `phan_cong_moi:${r.lo}` && /MB PCGV-X · L · 1 Case/.test(tb[0].title) && tb[0].duong === `/hoc-vien/lop/${X}`, JSON.stringify(tb));
  }));
  check('A3 · bỏ người (A → Chưa có): không chuyển Case', () => thu(() => {
    const cR = caseMoi(emX, 'reading', gC);
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: slotsCua(X).filter((x: any) => x.skill !== 'reading') }] });
    assert(chu(cR) === gC, `R ${chu(cR)}`);
  }));
  check('A3 · chonViecChuyen trả cùng Case / PA mà chuyenViecKhiDoi ghi (không ghi gì khi chọn)', () => thu(() => {
    const cL = caseMoi(emX, 'listening', gA), pa = paMoi(cL, gA);
    const doi = [{ khoa: 'listening', nguoiCu: gA, nguoiMoi: gB }];
    const m = own.chonViecChuyen(X, 'FT', doi, () => new Set(['speaking']));
    const v = m.get('listening');
    /* N140 PR-A2 (K1): mọi Case của A ở ô đổi vào danh sách giữ (PA đi theo Case lúc người nhận chọn) — không chuyển thẳng. */
    assert(v?.caseIds.length === 0 && v?.paIds.length === 0 && v?.giu?.length === 1 && v.giu[0].caseId === cL && v.giu[0].nguoiMoi === gB && chu(cL) === gA && pa > 0,
      JSON.stringify([...m]));
  }));

  /* ---------------------------------------------------------------- A4 · tới hạn · Đổi mốc · Huỷ lịch đổi · Hoàn tác */
  const demTa = (l: number) => one(`SELECT COUNT(*) n FROM teacher_assignments WHERE class_id = ?`, l).n as number;
  const henL = (u: number) => pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', u) }], hieuLuc: { loai: 'tuan', tuanId: T14 } });
  const sd: any = await import('../worklist/scoreDebt.ts');
  const cases: any = await import('../cases/cases.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const nguoiPa = (id: number) => one(`SELECT performer_user_id AS u FROM case_interventions WHERE id = ?`, id).u;
  const tbSauHan = (u: number) => all(`SELECT title FROM notifications WHERE user_id = ? AND kind = 'phan_cong_moi' AND dedup_key LIKE '%:sau-han'`, u);
  const cho = (cid: number) => one(`SELECT * FROM viec_han_lan WHERE loai IN ('cho_chuyen', 'cho_khep') AND viec_id = ?`, cid);
  /** PA đang chạy bắt đầu `bd`, kỳ chứa ngày trước mốc `moc` CHƯA ghi (`action_due` = hạn kỳ đó — N140 kỳ cuối). */
  const kyCuoiChuaGhi = (pa: number, bd: string, moc: string) => conn.prepare(`UPDATE case_interventions SET started_date = ?, action_due = ? WHERE id = ?`).run(bd, d.hanKyGhiKetQua(bd, moc), pa);
  /** GV cũ ghi xong kỳ cuối (hạn sang kỳ kế) — đường ghi gọi `dongBoTrangThaiCase` → thả. */
  const ghiKyCuoi = (pa: number) => {
    conn.prepare(`UPDATE case_interventions SET action_due = date(action_due, '+14 days') WHERE id = ?`).run(pa);
    xoaNho(); ss.dongBoTrangThaiCase(one('SELECT case_id c FROM case_interventions WHERE id = ?', pa).c);
  };
  check('A4 · tới hạn (N140 thay N79): lịch L A→B hiệu lực thứ Hai → áp; Case L còn kỳ cuối chưa ghi GIỮ A (chờ chuyển, người nhận B); bài tuần trước mốc vẫn của A; A ghi kỳ cuối → Case + PA về B, B một thông báo', () => thu(() => {
    const cL = caseMoi(emX, 'listening', gA), pa = paMoi(cL, gA);
    kyCuoiChuaGhi(pa, addDays(T2, -14), T2);
    const r = henL(gB);
    conn.prepare(`UPDATE doi_phan_cong SET hieu_luc = ? WHERE id = ?`).run(T2, r.lo);
    const k1 = pc.apDoiDenHan(T2);
    const dong = one(`SELECT * FROM doi_phan_cong WHERE id = ?`, r.lo);
    const moi = one(`SELECT effective_from FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND skill = 'listening' AND status = 'active'`, X, gB);
    assert(k1.daAp === 1 && dong.trang_thai === 'da_ap' && dong.xem_den === addDays(T2, 30) && moi?.effective_from === T2, JSON.stringify({ k1, dong, moi }));
    assert(chu(cL) === gA && nguoiPa(pa) === gA && cho(cL)?.nguoi_cu === gA && cho(cL)?.nguoi_moi === gB && cho(cL)?.ngay === T2,
      `N140: Case / PA giữ A tới hết kỳ cuối: ${chu(cL)} ${nguoiPa(pa)} ${JSON.stringify(cho(cL))}`);
    const n = demTa(X);
    const k2 = pc.apDoiDenHan(T2);
    assert(k2.daAp === 0 && demTa(X) === n, JSON.stringify(k2));
    /* N79 ý 1: bài thi tuần TRƯỚC mốc thuộc GV cũ, từ tuần mốc thuộc GV mới (người phân công lúc thi — `nguoiGiuO`). */
    const giu = sd.nguoiGiuO([X], T2);
    assert(giu(X, 'listening', addDays(T2, -7))?.userId === gA && giu(X, 'listening', T2)?.userId === gB,
      `bài tuần trước ${giu(X, 'listening', addDays(T2, -7))?.userId} · tuần mốc ${giu(X, 'listening', T2)?.userId}`);
    assert(own.banGiaoCaseCho() === 0 && chu(cL) === gA, 'quét khi chưa ghi kỳ cuối: không chuyển');
    ghiKyCuoi(pa);
    assert(chu(cL) === gA && !cho(cL) && one(`SELECT nguoi_moi u FROM viec_han_lan WHERE loai = 'cho_nhan' AND viec_id = ?`, cL)?.u === gB, 'ghi xong kỳ cuối → chờ B nhận');
    tiepTuc(gB, cL);
    assert(chu(cL) === gB && nguoiPa(pa) === gB, `B Tiếp tục → B: ${chu(cL)} · ${nguoiPa(pa)}`);
    const ls = JSON.stringify(all(`SELECT * FROM sos_case_history WHERE case_id = ? AND field = 'pa_performer'`, cL));
    assert(ls.includes('nhận Case sau kỳ cuối'), `lịch sử PA: ${ls}`);
    assert(all(`SELECT 1 FROM notifications WHERE user_id = ? AND kind = 'case_giao' AND entity_id = ?`, gB, cL).length === 1, 'B một thông báo nhận Case');
  }));
  check('N140 (thay N79) · đổi R "Ngay hôm nay" thứ Hai (C → B): Case / PA R của C GIỮ C (xem trước đếm 2 Case); C có việc Ghi kết quả PA + ghi được; ghi xong kỳ cuối → Case đó về B ngay; Case chưa ghi vẫn ở C, sang thứ Tư không tự chuyển', () => thu(() => {
    try {
      datNgay(T2);
      const cR = caseMoi(emX, 'reading', gC), paR = paMoi(cR, gC), cR2 = caseMoi(emX, 'reading', gC), paR2 = paMoi(cR2, gC);
      for (const p of [paR, paR2]) kyCuoiChuaGhi(p, addDays(T2, -7), T2);
      /* Việc "Ghi kết quả PA" chỉ hiện khi hạn ≤ hôm nay + 2 (`hanGhiKetQuaToi`): hạn = thứ Hai mốc — vẫn trong kỳ cuối, vẫn "chưa ghi". */
      conn.prepare(`UPDATE case_interventions SET action_due = ? WHERE id IN (?, ?)`).run(T2, paR, paR2);
      const xt = pc.xemTruocLuu(QL, { lop: [{ classId: X, slots: doiO(X, 'reading', gB) }] });
      assert(xt.lop[0].cap[0].soCase === 2 && xt.lop[0].cap[0].soPa === 0, `xem trước đếm Case sẽ bàn giao (PA đi theo Case): ${JSON.stringify(xt.lop[0].cap[0])}`);
      pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'reading', gB) }] });
      xoaNho();
      assert(ai(X, 'reading')[0] === gB && chu(cR) === gC && chu(cR2) === gC && nguoiPa(paR) === gC && cho(cR)?.nguoi_moi === gB, 'lưu thứ Hai — Case / PA giữ C');
      const viecC = (id: number) => { xoaNho(); return (myWork(loadPrincipal(gC), {}).items as any[]).find((x) => x.key === `action:${id}`); };
      const it = viecC(paR);
      assert(it?.group === 'ghi_ket_qua_pa' && it.mine === true, `C phải có việc Ghi kết quả PA: ${JSON.stringify(it && { g: it.group, mine: it.mine })}`);
      assert(!(myWork(loadPrincipal(gB), {}).items as any[]).some((x) => x.key === `action:${paR}` && x.mine), 'B chưa có việc của kỳ cuối C');
      assert(cases.kiemQuyenPa(loadPrincipal(gC), one('SELECT * FROM case_interventions WHERE id = ?', paR), cases.loadCase(cR)) === 'thuong', 'C ghi như người giữ (không phải lần cuối N71)');
      ghiKyCuoi(paR);
      tiepTuc(gB, cR);
      assert(chu(cR) === gB && nguoiPa(paR) === gB && chu(cR2) === gC, `ghi xong kỳ cuối → B; Case kia còn C: ${chu(cR)} ${nguoiPa(paR)} · ${chu(cR2)}`);
      datNgay(T4);
      assert(own.banGiaoCaseCho() === 0 && chu(cR2) === gC && viecC(paR2)?.mine === true, 'thứ Tư: không chuyển theo ngày, C vẫn có việc');
    } finally { datNgay(TODAY); }
  }));
  check('N140 · D dạy W1 + W2, đổi W2: CHỈ Case W2 của D giữ (người nhận B); Case W1 (D vẫn dạy) không vào lần đổi', () => thu(() => {
    try {
      datNgay(T2);
      const c1 = caseMoi(emX, 'writing1', gD), p1 = paMoi(c1, gD), c2 = caseMoi(emX, 'writing2', gD), p2 = paMoi(c2, gD);
      for (const p of [p1, p2]) kyCuoiChuaGhi(p, addDays(T2, -7), T2);
      pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'writing2', gB) }] });
      xoaNho();
      assert(cho(c2)?.nguoi_moi === gB && !cho(c1) && chu(c1) === gD && nguoiPa(p1) === gD && chu(c2) === gD, `W2 giữ, W1 không đụng: ${JSON.stringify(cho(c2))} ${JSON.stringify(cho(c1))}`);
    } finally { datNgay(TODAY); }
  }));
  check('A4 · RF4: lịch L GVCN→B hợp lệ lúc lưu; đổi NGAY S GVCN→C; tới hạn → không áp, giữ cho + lỗi "GVCN phải dạy", thu_ngay; người tạo đúng 1 thông báo; quét lại không ghi', () => thu(() => {
    const r = henL(gB);
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'speaking', gC) }] });
    conn.prepare(`UPDATE doi_phan_cong SET hieu_luc = ? WHERE id = ?`).run(TODAY, r.lo);
    const truoc = JSON.stringify(slotsCua(X));
    pc.apDoiDenHan(TODAY);
    const dong = one(`SELECT * FROM doi_phan_cong WHERE id = ?`, r.lo);
    assert(dong.trang_thai === 'cho' && /GVCN: Phải dạy/.test(dong.loi ?? '') && dong.thu_ngay === TODAY && JSON.stringify(slotsCua(X)) === truoc, JSON.stringify(dong));
    const tb = () => one(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND kind = 'phan_cong_loi'`, QL.userId).n;
    const dongDoi = () => JSON.stringify(all(`SELECT * FROM doi_phan_cong WHERE class_id = ? ORDER BY id`, X));
    assert(tb() === 1, `thông báo ${tb()}`);
    const d0 = dongDoi();
    pc.apDoiDenHan(TODAY);
    assert(tb() === 1 && dongDoi() === d0, 'quét lại trong ngày không ghi');
  }));
  check('A4 · Hoàn tác lưu ngay: phân công, chủ Case, người thực hiện PA, thông báo về như trước; ghi_dao có dao_luc', giuaTuan(() => {
    const cL = caseMoi(emX, 'listening', gA), pa = paMoi(cL, gA);
    const truoc = JSON.stringify(all(`SELECT * FROM teacher_assignments WHERE class_id = ? ORDER BY id`, X));
    const r = pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }] });
    const choB = () => one(`SELECT nguoi_moi u FROM viec_han_lan WHERE loai = 'cho_nhan' AND viec_id = ?`, cL)?.u;
    assert(chu(cL) === gA && choB() === gB, 'N140 PR-A2: chờ B nhận');
    pc.hoanTacLuu(QL, { lo: r.lo });
    assert(choB() === undefined, 'Hoàn tác bỏ dòng chờ nhận');
    assert(JSON.stringify(all(`SELECT * FROM teacher_assignments WHERE class_id = ? ORDER BY id`, X)) === truoc, 'phân công về như trước');
    assert(chu(cL) === gA && one(`SELECT performer_user_id u FROM case_interventions WHERE id = ?`, pa).u === gA, 'Case / PA về A');
    assert(!one(`SELECT 1 FROM notifications WHERE user_id = ? AND kind = 'phan_cong_moi'`, gB) && !one(`SELECT 1 FROM doi_phan_cong WHERE id = ?`, r.lo), 'thông báo + dòng đổi gỡ');
    assert(one(`SELECT dao_luc FROM ghi_dao WHERE loai = 'phan_cong.luu' AND doi_tuong_id = ?`, r.lo)?.dao_luc, 'dao_luc');
  }));
  /* PR-08 (rà 16/12 B3-01 · B3-06): đổi A → B rồi B → A cùng ngày (sửa nhầm) — Case giữ / chờ nhận của A không còn trỏ B, chuông "Nhận Case" của B gỡ,
     lần sửa nhầm mặc định KHÔNG tạo bàn giao / việc BPXL thứ hai; Hoàn tác trả lại như sau lần đầu. */
  const nhanCua = (cid: number) => one(`SELECT loai, nguoi_moi FROM viec_han_lan WHERE loai IN ('cho_chuyen', 'cho_khep', 'cho_nhan') AND viec_id = ?`, cid);
  const chuongNhan = (cid: number, u: number) => !!one(`SELECT 1 FROM notifications WHERE user_id = ? AND dedup_key = ?`, u, `case_nhan:${cid}:${u}`);
  check('A4 · PR-08: A → B rồi B → A cùng ngày: Case chờ nhận / giữ của A hết trỏ B, chuông B gỡ; không bàn giao, không việc BPXL thứ hai; Hoàn tác trả lại', giuaTuan(() => {
    const cNhan = caseMoi(emX, 'listening', gA);
    paMoi(cNhan, gA);   // không còn gì của A → thả ngay, chờ B nhận
    const cGiu = caseMoi(emX, 'listening', gA);   // chưa PA (Thêm PA trước mốc — việc của A) → giữ A, người nhận B
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }] });
    assert(nhanCua(cNhan)?.loai === 'cho_nhan' && nhanCua(cNhan)?.nguoi_moi === gB && chuongNhan(cNhan, gB), `lần 1 chờ B nhận: ${JSON.stringify(nhanCua(cNhan))}`);
    assert(nhanCua(cGiu)?.loai === 'cho_chuyen' && nhanCua(cGiu)?.nguoi_moi === gB, `lần 1 giữ A cho B: ${JSON.stringify(nhanCua(cGiu))}`);
    conn.prepare(`UPDATE ban_giao_gv SET trang_thai = 'xong' WHERE class_id = ? AND nguoi_cu = ? AND trang_thai = 'mo'`).run(X, gA);   // A đã xác nhận bàn giao (không còn cột mở)
    const xt = pc.xemTruocLuu(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gA) }] }).lop[0].cap[0];
    assert(xt.suaNham === true && xt.soCase === 0, `xem trước: sửa nhầm, không Case nào chuyển: ${JSON.stringify(xt)}`);
    const nt = () => one(`SELECT COUNT(*) n FROM viec_nhan_tin WHERE loai = 'doi_gv' AND class_id = ?`, X).n;
    const nt1 = nt();
    const r2 = pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gA) }] });
    assert(ai(X, 'listening')[0] === gA && chu(cNhan) === gA && chu(cGiu) === gA, 'về A');
    assert(!nhanCua(cNhan) && !nhanCua(cGiu), `không còn dòng giữ / chờ nhận: ${JSON.stringify([nhanCua(cNhan), nhanCua(cGiu)])}`);
    assert(!chuongNhan(cNhan, gB), 'chuông Nhận Case của B gỡ');
    assert(one(`SELECT tao_ban_giao t FROM doi_phan_cong WHERE id = ?`, r2.lo).t === 0 && r2.viec === 0, 'sửa nhầm: không tạo bàn giao');
    assert(!one(`SELECT 1 FROM ban_giao_gv WHERE class_id = ? AND nguoi_cu = ? AND trang_thai = 'mo'`, X, gB), 'B không có việc bàn giao');
    assert(nt() === nt1, `không việc BPXL Đổi GV thứ hai: ${nt1} → ${nt()}`);
    pc.hoanTacLuu(QL, { lo: r2.lo });
    assert(nhanCua(cNhan)?.nguoi_moi === gB && chuongNhan(cNhan, gB) && nhanCua(cGiu)?.nguoi_moi === gB, 'Hoàn tác: chờ B nhận như sau lần đầu');
  }));
  check('A4 · PR-08: A → B rồi B → C cùng ngày: Case chờ nhận của A chuyển người nhận sang C (chuông C, gỡ chuông B)', giuaTuan(() => {
    const c = caseMoi(emX, 'listening', gA);
    paMoi(c, gA);
    const g = caseMoi(emX, 'listening', gA);   // chưa PA → A giữ, người nhận B
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }] });
    const xt = pc.xemTruocLuu(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gF) }] }).lop[0].cap[0];
    assert(xt.soCase === 2 && JSON.stringify(xt.nguoiGiu) === JSON.stringify([gA]), `hộp: người giữ là A, không phải B: ${JSON.stringify(xt)}`);
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gF) }] });
    assert(chu(g) === gA && nhanCua(g)?.loai === 'cho_chuyen' && nhanCua(g)?.nguoi_moi === gF, `A vẫn giữ, người nhận C: ${JSON.stringify(nhanCua(g))}`);
    assert(chu(c) === gA && nhanCua(c)?.loai === 'cho_nhan' && nhanCua(c)?.nguoi_moi === gF, JSON.stringify(nhanCua(c)));
    assert(chuongNhan(c, gF) && !chuongNhan(c, gB), 'chuông C, không B');
  }));
  check('A4 · RF3: lưu ngay → đổi chủ Case vừa chuyển → Hoàn tác 409, phân công KHÔNG đổi', giuaTuan(() => {
    const cL = caseMoi(emX, 'listening', gA);
    paMoi(cL, gA);   // N140: Case không còn gì của A → thả ngay
    const r = pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }] });
    tiepTuc(gB, cL);   // N140 PR-A2: B nhận Case vừa thả → đổi chủ sau lần lưu
    const n = one(`SELECT COUNT(*) n FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, X).n;
    const e = maLoi(() => pc.hoanTacLuu(QL, { lo: r.lo }));
    assert(e?.status === 409 && /Không hoàn tác được/.test(e.message), `${e?.status} ${e?.message}`);
    assert(one(`SELECT COUNT(*) n FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, X).n === n && ai(X, 'listening')[0] === gB, 'không đảo nửa chừng');
  }));
  check('A4 · Huỷ lịch đổi → huy; Hoàn tác huỷ → cho lại; Đổi mốc sang Ngay hôm nay → áp ngay', () => thu(() => {
    const r = henL(gB);
    const h = pc.huyCho(QL, [r.lo]);
    assert(one(`SELECT trang_thai t FROM doi_phan_cong WHERE id = ?`, r.lo).t === 'huy', 'huỷ');
    pc.hoanTacLuu(QL, { dao: h.dao });
    assert(one(`SELECT trang_thai t FROM doi_phan_cong WHERE id = ?`, r.lo).t === 'cho', 'hoàn tác huỷ');
    const m = pc.doiMocCho(QL, [r.lo], { loai: 'hom-nay' });
    const dong = one(`SELECT * FROM doi_phan_cong WHERE id = ?`, r.lo);
    assert(dong.trang_thai === 'da_ap' && dong.hieu_luc === TODAY && ai(X, 'listening')[0] === gB && m.dao, JSON.stringify(dong));
    const r2 = pc.luuPhanCong(QL, { lop: [{ classId: Y, slots: doiO(Y, 'reading', gB) }], hieuLuc: { loai: 'tuan', tuanId: T14 } });
    pc.doiMocCho(QL, [r2.lo], { loai: 'tuan', tuanId: tuan(addDays(T2, 21)) });
    assert(one(`SELECT hieu_luc h FROM doi_phan_cong WHERE id = ?`, r2.lo).h === addDays(T2, 21), 'đổi mốc sang tuần khác');
  }));
  check('A4 · CX / GVBM gọi Hoàn tác, Huỷ / Đổi mốc lịch đổi → 403', () => thu(() => {
    const r = henL(gB);
    const cx = loadPrincipal(nguoi([{ role: 'cx', branches: [] }]));
    for (const [ten, p] of [['CX', cx], ['GVBM', loadPrincipal(gC)]] as const) {
      assert(maLoi(() => pc.hoanTacLuu(p, { lo: r.lo }))?.status === 403, `${ten} hoàn tác`);
      assert(maLoi(() => pc.huyCho(p, [r.lo]))?.status === 403, `${ten} huỷ`);
      assert(maLoi(() => pc.doiMocCho(p, [r.lo], { loai: 'hom-nay' }))?.status === 403, `${ten} đổi mốc`);
    }
  }));

  /* ---------------------------------------------------------------- A5 · GV cũ chỉ xem lớp cũ có hạn */
  const perm: any = await import('../permissions.ts');
  const mwHvl: any = await import('../classes/hocVienLop.ts');
  const mwMod: any = await import('../worklist/mywork.ts');
  const PM = (await import('../../../shared/domain/index.ts')).PERMISSIONS;
  check('A5 · đổi R ngay (GV R không còn ô nào): xem lượt + học viên được; nhập điểm R, báo Case, ghi vi phạm không', () => thu(() => {
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'reading', gB) }] });
    const c = loadPrincipal(gC);
    assert(perm.can(c, PM.ATTEMPT_VIEW, { classId: X }) && perm.can(c, PM.STUDENT_VIEW, { classId: X }) && perm.can(c, PM.STUDENT_VIEW, { studentId: emX }), 'xem được');
    assert(!perm.can(c, PM.SCORE_EDIT, { classId: X, skill: 'reading' }) && !perm.can(c, PM.SOS_REPORT, { classId: X }) && !perm.can(c, PM.VIOLATION_RECORD, { classId: X }), 'không sửa');
  }));
  /* PR-B: còn việc bàn giao mở thì GV cũ xem tới khi xong (lâu hơn của hai mốc) — hai phép kiểm mốc 30 ngày (N68) dưới đây lưu KHÔNG tạo việc bàn giao. */
  check('A5 · hết mốc (hiệu lực + 31 ngày): không xem; PTA 30/10: lớp cũ KHÔNG vào phạm vi danh sách / việc / chỉ số (scopeFor không có lớp)', () => thu(() => {
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'reading', gB), banGiao: { reading: false } }] });
    const c = loadPrincipal(gC);
    assert(!perm.can(c, PM.ATTEMPT_VIEW, { classId: X, date: addDays(TODAY, 31) }), '+31 không xem');
    conn.prepare(`UPDATE doi_phan_cong SET xem_den = ? WHERE class_id = ? AND nguoi_cu = ?`).run(addDays(TODAY, 7), X, gC);   // N68: dòng cũ lưu mốc 7 ngày
    assert(perm.can(loadPrincipal(gC), PM.ATTEMPT_VIEW, { classId: X, date: addDays(TODAY, 20) }), 'N68: dòng đã lưu mốc 7 ngày vẫn xem tới 30 ngày (tính lại bằng xemCuDen)');
    for (const q of [PM.ATTEMPT_VIEW, PM.STUDENT_VIEW]) assert(!perm.scopeFor(c, q, TODAY).classIds.includes(X), `scopeFor ${q} không có lớp cũ`);
  }));
  check('A5 · PTA 30/10: Công việc / Tổng quan GV cũ không tính lớp cũ; trang Danh sách học sinh trả lớp cũ ở lopChiXem (Chỉ xem · đã bàn giao), hết mốc thì mất', () => thu(() => {
    const hvl: any = mwHvl;
    const mw: any = mwMod;
    const c0 = loadPrincipal(gC);
    const truoc = JSON.stringify(mw.myWork(c0).items?.map((x: any) => x.classId).filter((id: any) => id === X) ?? []);
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'reading', gB), banGiao: { reading: false } }] });
    const c = loadPrincipal(gC);
    const viec = (mw.myWork(c).items ?? []).filter((x: any) => x.classId === X);
    assert(viec.length === 0, `việc lớp cũ: ${viec.length} (trước ${truoc})`);
    const tr = hvl.danhSachHocVienLop(c, {});
    assert(!tr.rows.some((r: any) => r.id === X), 'không là hàng lớp thường');
    assert(tr.lopChiXem?.length === 1 && tr.lopChiXem[0].id === X && tr.lopChiXem[0].code === 'MB PCGV-X' && tr.lopChiXem[0].den === addDays(TODAY, 30), JSON.stringify(tr.lopChiXem));
    assert(perm.lopXemTam(c, addDays(TODAY, 31)).length === 0, 'hết mốc');
  }));
  check('A5 · classOverview của GV cũ đọc được, không có quyền nhập điểm / + Case', () => thu(() => {
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'reading', gB) }] });
    const v = classes.classOverview(loadPrincipal(gC), X).viewer;
    assert(!v.canEnterScores && !v.canReportCase && !v.canRecordViolation, JSON.stringify(v));
  }));
  check('A5 · GV chi nhánh khác / TVV không được thêm quyền gì (scopeFor trước = sau lần đổi)', () => thu(() => {
    const cpGv = loadPrincipal(nguoi([{ role: 'teacher', branches: ['CP'] }]));
    const tvv = loadPrincipal(nguoi([{ role: 'consultant', branches: ['MB'] }]));
    const sc = (p: any) => JSON.stringify([perm.scopeFor(p, PM.ATTEMPT_VIEW), perm.scopeFor(p, PM.STUDENT_VIEW), perm.can(p, PM.ATTEMPT_VIEW, { classId: X })]);
    const truoc = [sc(cpGv), sc(tvv)];
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'reading', gB) }] });
    assert(sc(loadPrincipal(cpGv.userId)) === truoc[0] && sc(loadPrincipal(tvv.userId)) === truoc[1], 'không đổi');
  }));

  /* ---------------------------------------------------------------- A6 · GET góc theo chi nhánh · xem trước hộp Lưu · số câu cố định */
  const ngc: any = await import('../platform/nguCanhRequest.ts');
  check('A6 · QL MB: mọi lớp active của MB, slots đúng teacher_assignments, gv = ứng viên MB ∪ người giữ ô', () => thu(() => {
    const tr = pc.trangPhanCongGv(QL, MB);
    const lopSql = all(`SELECT id FROM classes WHERE branch_id = ? AND status = 'active' ORDER BY id`, MB).map((r) => r.id).join(',');
    assert(tr.sua === true && tr.chiNhanh?.id === MB && tr.lop.map((l: any) => l.id).sort((a: number, b: number) => a - b).join(',') === lopSql, 'tập lớp');
    const x = tr.lop.find((l: any) => l.id === X);
    const k = (ds: any[]) => ds.map((s: any) => `${s.isCore ? 'gvcn' : s.skill}:${s.userId}`).sort().join(',');
    assert(x && k(x.slots) === k(slotsCua(X)) && x.ft === true && x.soHv >= 1 && x.phienBan === classes.classTeachers(QL, X).phienBan, JSON.stringify(x));
    const ungVien = new Set(classes.teacherCandidatesBranch(MB).map((u: any) => u.id));
    const giu = new Set(tr.lop.flatMap((l: any) => l.slots.map((s: any) => s.userId)));
    assert(tr.gv.every((g: any) => ungVien.has(g.id) || giu.has(g.id)) && [...ungVien].every((id) => tr.gv.some((g: any) => g.id === id)), 'gv');
  }));
  check('A6 · CX đọc được (sua = false); GVCN, GVBM, TVV → 403; Admin chi nhánh sửa được (N461)', () => thu(() => {
    const cx = loadPrincipal(nguoi([{ role: 'cx', branches: [] }]));
    const tr = pc.trangPhanCongGv(cx, MB);
    assert(tr.sua === false && tr.lop.length > 0, 'CX xem');
    const adminMt = loadPrincipal(nguoi([{ role: 'office_admin', branches: ['MB'] }]));
    assert(pc.trangPhanCongGv(adminMt, MB).sua === true, 'Admin sửa');
    const tvv = loadPrincipal(nguoi([{ role: 'consultant', branches: ['MB'] }]));
    for (const [ten, p] of [['GVCN', loadPrincipal(gA)], ['GVBM', loadPrincipal(gC)], ['TVV', tvv]] as const) {
      const e = maLoi(() => pc.trangPhanCongGv(p, MB));
      assert(e?.status === 403, `${ten} phải 403, được ${e?.status}`);
    }
    const tq = pc.trangPhanCongGv(P.admin, null);
    assert(tq.canChonChiNhanh === true && tq.chiNhanh === null && tq.lop.length === 0, 'Quản trị nhiều chi nhánh: chọn chi nhánh');
  }));
  check('A6 · demPhanCong(trang.lop) khớp đếm SQL trực tiếp (một nguồn)', () => thu(() => {
    const tr = pc.trangPhanCongGv(QL, MB);
    const m = d.demPhanCong(tr.lop);
    const sql = all(`SELECT ta.user_id u, SUM(ta.is_core = 0 AND c.is_fast_track = 1) ft, SUM(ta.is_core = 0 AND c.is_fast_track = 0) th,
        SUM(ta.is_core = 1 AND c.is_fast_track = 1) cnFt, SUM(ta.is_core = 1 AND c.is_fast_track = 0) cnTh
      FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE ta.status = 'active' AND c.status = 'active' AND c.branch_id = ? GROUP BY ta.user_id`, MB);
    for (const r of sql) {
      const x = m.get(r.u);
      assert(x && x.ft === r.ft && x.th === r.th && x.cnFt === r.cnFt && x.cnTh === r.cnTh, `GV ${r.u}: ${JSON.stringify(x)} ≠ ${JSON.stringify(r)}`);
    }
    assert(m.size === sql.length, `${m.size} ≠ ${sql.length}`);
  }));
  check('A6 · xemTruocLuu đổi L có 1 Case L của A → soCase 1, người viết GV cũ, soEm; lưu thật chuyển đúng Case đó', giuaTuan(() => {
    const cL = caseMoi(emX, 'listening', gA);
    paMoi(cL, gA);   // N140 PR-A2: Case không còn gì của A → thả ngay, chờ B nhận (PA đi theo Case)
    const xt = pc.xemTruocLuu(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }] });
    const cap = xt.lop[0].cap;
    assert(cap.length === 1 && cap[0].soCase === 1 && cap[0].soPa === 0 && cap[0].nhan === 'L' && cap[0].nguoiViet.loai === 'gv-cu' && cap[0].nguoiViet.id === gA, JSON.stringify(xt));
    assert(xt.lop[0].soEm >= 1 && xt.lop[0].code === 'MB PCGV-X' && chu(cL) === gA, 'không ghi');
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }] });
    assert(chu(cL) === gA && one(`SELECT nguoi_moi u FROM viec_han_lan WHERE loai = 'cho_nhan' AND viec_id = ?`, cL)?.u === gB, 'cùng Case — chờ B nhận');
    assert(maLoi(() => pc.xemTruocLuu(loadPrincipal(gC), { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }] }))?.status === 403, 'GVBM 403');
  }));
  check('A6 · số câu SQL của GET góc không tăng theo số lớp (thêm 2 lớp có phân công: chênh 0)', () => thu(() => {
    const dem = () => ngc.trongBoNho(() => { const a = ngc.soCauSql(); pc.trangPhanCongGv(QL, MB); return ngc.soCauSql() - a; });
    dem();
    const n1 = dem();
    for (const code of ['MB PCGV-T1', 'MB PCGV-T2']) { const l = lopMoi(code); gan(l, gA, null); gan(l, gA, 'listening'); gan(l, gF, 'reading'); }
    xoaNho();
    dem();
    const n2 = dem();
    assert(n1 === n2, `${n1} → ${n2}`);
  }));

  const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
  check('A6 · lưu 8 lớp một ô (hôm nay, mỗi lớp 1 Case + 1 PA chuyển) ≤ TRAN_GHI_LO.luuPhanCong8Lop · Hoàn tác cả lô ≤ hoanTacPhanCong8Lop', () => {
    thu(() => {
      const tam = [X, Y, Z, ...THEM];
      for (const l of tam) { const em = emMoi(l); paMoi(caseMoi(em, 'listening', gA), gA); }
      xoaNho();
      const vao = tam.map((l) => ({ classId: l, slots: doiO(l, 'listening', gB) }));
      let a = ngc.soCauSql();
      const r = pc.luuPhanCong(QL, { lop: vao });
      const n = ngc.soCauSql() - a;
      a = ngc.soCauSql();
      pc.hoanTacLuu(QL, { lo: r.lo });
      const n2 = ngc.soCauSql() - a;
      console.log(`    (đo: lưu 8 lớp = ${n} câu · Hoàn tác 8 lớp = ${n2} câu)`);
      assert(n <= (TRAN_GHI_LO as any).luuPhanCong8Lop && n2 <= (TRAN_GHI_LO as any).hoanTacPhanCong8Lop,
        `${n} / ${n2} câu > trần ${(TRAN_GHI_LO as any).luuPhanCong8Lop} / ${(TRAN_GHI_LO as any).hoanTacPhanCong8Lop}`);
      assert(tam.every((l) => ai(l, 'listening')[0] === gA), 'Hoàn tác đủ 8 lớp');
    });
  });

  /* PC-LO: gom câu đọc theo lô KHÔNG đổi kết quả — một lô nhiều lớp (Case có chủ + Case chưa chủ + PA + GVCN + bàn giao) = lưu lẻ lần lượt từng lớp;
     Hoàn tác cả lô trả đúng từng bảng như trước khi lưu (ảnh chụp ghi_dao dựng từ dòng đọc cả lô). */
  const BANG_PC = ['teacher_assignments', 'sos_cases', 'case_interventions', 'sos_case_history', 'notifications', 'ban_giao_gv', 'ban_giao_gv_mon', 'doi_phan_cong', 'audit_logs'];
  /* N140 PR-A2: chuông "Nhận Case" của lô chèn MỘT lần sau vòng lớp — thứ tự chèn khác lưu lẻ; so theo khoá (user, dedup_key), không theo rowid / id. */
  /* S3 D1: việc chính "Đổi GV" của lô tạo MỘT lần sau vòng lớp (audit mgmt_task.create sau mọi class.assign) — nhật ký so theo khoá, không theo rowid. */
  /* Đợt 13 (N367): tin "Việc mới" gộp MỘT tin mỗi lần lưu → lô khác lưu lẻ (đúng ý); so lô với lưu lẻ thì bỏ (`prDot13` kiểm), so trước khi lưu với Hoàn tác thì giữ. */
  const boTinGop = (s: string) => { const x = JSON.parse(s) as any[][], i = BANG_PC.indexOf('notifications'); x[i] = x[i].filter((r) => !String(r.dedup_key).startsWith('doi-gv:')); return JSON.stringify(x); };
  const chupBang = () => JSON.stringify(BANG_PC.map((b) => all(`SELECT * FROM ${b} ORDER BY ${b === 'notifications' ? 'user_id, dedup_key' : b === 'audit_logs' ? 'action, entity_type, entity_id, rowid' : 'rowid'}`).map((r) => Object.fromEntries(
    Object.entries(r).filter(([k]) => !/(_at|_luc|^luc|^lo)$/.test(k) && !((b === 'audit_logs' || b === 'notifications') && k === 'id')))))).replace(/HV \d+/g, 'HV #');   // tên HV đánh số theo lượt dựng (khác giữa hai lượt)
  const kichBanLo = () => {
    for (const l of [X, Y, Z]) { const em = emMoi(l); paMoi(caseMoi(em, 'listening', gA), gA); caseMoi(emMoi(l), 'speaking', gA); }
    caseMoi(emMoi(Y), 'listening', null);
    caseMoi(emMoi(Z), 'reading', null);
    xoaNho();
    const slotsY = slotsCua(Y).filter((x) => !x.isCore && x.skill !== 'listening').concat([{ userId: gB, skill: null, isCore: true }, { userId: gB, skill: 'listening', isCore: false }]);
    return [{ classId: X, slots: doiO(X, 'listening', gB) }, { classId: Y, slots: slotsY }, { classId: Z, slots: doiO(Z, 'reading', gF) }];
  };
  check('PC-LO · lô 3 lớp = lưu lẻ từng lớp (mọi bảng); Hoàn tác cả lô = trước khi lưu', () => {
    const lo = thu(() => { const vao = kichBanLo(); const r = pc.luuPhanCong(QL, { lop: vao }); return { r, bang: chupBang() }; });
    const le = thu(() => { const vao = kichBanLo(); let viec = 0; for (const v of vao) viec += pc.luuPhanCong(QL, { lop: [v] }).viec; return { viec, bang: chupBang() }; });
    assert(lo.r.viec === le.viec && lo.r.lop.length === 3 && lo.r.viec >= 2, `viec ${lo.r.viec} / ${le.viec}`);
    assert(boTinGop(lo.bang) === boTinGop(le.bang), 'lô khác lưu lẻ');
    thu(() => {
      const vao = kichBanLo();
      const truoc = chupBang();
      const r = pc.luuPhanCong(QL, { lop: vao });
      assert(chupBang() !== truoc, 'lưu phải đổi dữ liệu');
      pc.hoanTacLuu(QL, { lo: r.lo });
      const a = JSON.parse(truoc), b = JSON.parse(chupBang());
      BANG_PC.forEach((t, i) => { if (t !== 'audit_logs') assert(JSON.stringify(a[i]) === JSON.stringify(b[i]), 'Hoàn tác không trả đủ bảng ' + t); });
    });
  });

  /* RA-LOI-MAY: em hai ghi danh (X, Y) có Case không lượt → Case thuộc cả hai lớp. Lô X L A→B + Y L A→C: lớp X chuyển Case trước, lớp Y không được
     dùng dòng đọc trước khi X ghi (UPDATE khớp 0 dòng → 409 mãi, kẹt) — phải ra đúng như lưu lẻ X rồi Y. */
  check('PC-LO · HV hai ghi danh, Case không lượt, hai lớp cùng lô đổi đúng người cũ → lưu được, = lưu lẻ', () => {
    const kichBan = () => {
      const em = emMoi(X);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(em, Y, start, NOW);
      paMoi(caseMoi(em, 'listening', gA), gA);
      xoaNho();
      return [{ classId: X, slots: doiO(X, 'listening', gB) }, { classId: Y, slots: doiO(Y, 'listening', gF) }];
    };
    const lo = thu(() => { const vao = kichBan(); const e = maLoi(() => pc.luuPhanCong(QL, { lop: vao })); return { e, bang: e ? '' : chupBang() }; });
    const le = thu(() => { const vao = kichBan(); for (const v of vao) pc.luuPhanCong(QL, { lop: [v] }); return chupBang(); });
    assert(!lo.e, `lô lỗi ${lo.e?.status} ${lo.e?.message}`);
    assert(!!lo.bang && boTinGop(lo.bang) === boTinGop(le), 'lô khác lưu lẻ');
  });

  /* ---------------------------------------------------------------- Rà cuối (reviewer): Hoàn tác không tạo hai lịch chờ một ô · trần lớp · lịch chờ gộp */
  check('Rà-1a · Huỷ lịch L A→B, lưu lịch L A→C cùng tuần, Hoàn tác huỷ → 409 (không thành hai lịch chờ một ô)', () => thu(() => {
    const r = henL(gB);
    const h = pc.huyCho(QL, [r.lo]);
    henL(gF);
    const e = maLoi(() => pc.hoanTacLuu(QL, { dao: h.dao }));
    assert(e?.status === 409, `${e?.status} ${e?.message}`);
    assert(one(`SELECT COUNT(*) n FROM doi_phan_cong WHERE class_id = ? AND khoa = 'listening' AND trang_thai = 'cho'`, X).n === 1, 'một lịch chờ');
  }));
  check('Rà-1b · Lưu ngay L A→B, rồi lịch L B→C từ tuần sau, Hoàn tác lần lưu ngay → 409', () => thu(() => {
    const r1 = pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }] });
    henL(gF);
    assert(maLoi(() => pc.hoanTacLuu(QL, { lo: r1.lo }))?.status === 409, '409');
    assert(ai(X, 'listening')[0] === gB, 'không đảo');
  }));
  check('Rà-2 · quá trần số lớp một lần lưu → 400', () => thu(() => {
    const e = maLoi(() => pc.luuPhanCong(QL, { lop: Array.from({ length: 9 }, (_, i) => ({ classId: 900000 + i, slots: [] })) }));
    assert(e?.status === 400 && /tối đa 8 lớp/.test(e.message), e?.message);
  }));
  check('Rà-3 · lịch tới hạn lỗi: quét các ngày sau vẫn chỉ MỘT thông báo cho người tạo', () => thu(() => {
    const r = henL(gB);
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'speaking', gC) }] });
    conn.prepare(`UPDATE doi_phan_cong SET hieu_luc = ? WHERE id = ?`).run(TODAY, r.lo);
    pc.apDoiDenHan(TODAY); pc.apDoiDenHan(addDays(TODAY, 1)); pc.apDoiDenHan(addDays(TODAY, 2));
    assert(one(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND kind = 'phan_cong_loi'`, QL.userId).n === 1, 'một thông báo');
  }));
  check('Rà-4 · lịch S GVCN→C tuần X (GVCN còn L), rồi lịch L GVCN→B cùng tuần X → 400 (gộp lại GVCN hết môn), không chờ tới hạn mới lỗi', () => thu(() => {
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'speaking', gC) }], hieuLuc: { loai: 'tuan', tuanId: T14 } });
    const e = maLoi(() => pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gB) }], hieuLuc: { loai: 'tuan', tuanId: T14 } }));
    assert(e?.status === 400 && /GVCN: Phải dạy/.test(e.message) && e.details?.classId === X, `${e?.status} ${e?.message}`);
  }));
  check('Rà-5 · GVCN lưu lịch đổi ô bộ môn từ tuần sau — PR-TB2: nhật ký, không chuông QL', () => thu(() => {
    pc.luuPhanCong(loadPrincipal(gA), { lop: [{ classId: X, slots: doiO(X, 'reading', gB) }], hieuLuc: { loai: 'tuan', tuanId: T14 } });
    assert(one(`SELECT COUNT(*) n FROM notifications WHERE kind = 'phan_cong_gvcn' AND entity_id = ?`, X).n === 0, 'PR-TB2: không chuông phan_cong_gvcn');
  }));
  check('Rà-6 · Đổi mốc không gửi hiệu lực → 400, không áp', () => thu(() => {
    const r = henL(gB);
    assert(maLoi(() => pc.doiMocCho(QL, [r.lo], undefined))?.status === 400, '400');
    assert(one(`SELECT trang_thai t FROM doi_phan_cong WHERE id = ?`, r.lo).t === 'cho', 'còn chờ');
  }));
  check('Rà-8 · lớp đã kết thúc: lịch chờ tới hạn không áp, không báo', () => thu(() => {
    const r = henL(gB);
    conn.prepare(`UPDATE doi_phan_cong SET hieu_luc = ? WHERE id = ?`).run(TODAY, r.lo);
    conn.prepare(`UPDATE classes SET status = 'finished' WHERE id = ?`).run(X);
    const k = pc.apDoiDenHan(TODAY);
    assert(k.daAp === 0 && k.loi === 0 && ai(X, 'listening')[0] === gA, JSON.stringify(k));
  }));

  /* ---------------------------------------------------------------- PTA rà sâu 30/10 */
  const xkt: any = await import('../classes/xoaKetThucLop.ts');
  check('PTA-P2 · xoá lớp trống đã có lần đổi phân công → xoá được (không lỗi khoá ngoài), không còn dòng doi_phan_cong', () => thu(() => {
    const W = lopMoi('MB PCGV-W'); gan(W, gA, null); gan(W, gA, 'listening'); gan(W, gC, 'reading'); xoaNho();
    pc.luuPhanCong(QL, { lop: [{ classId: W, slots: doiO(W, 'reading', gB) }] });
    pc.luuPhanCong(QL, { lop: [{ classId: W, slots: doiO(W, 'reading', gF) }], hieuLuc: { loai: 'tuan', tuanId: T14 } });
    xkt.xoaLop(P.admin, W);
    assert(!one(`SELECT 1 FROM classes WHERE id = ?`, W) && !one(`SELECT 1 FROM doi_phan_cong WHERE class_id = ?`, W), 'đã xoá');
  }));
  check('PTA-P3 · áp muộn (hiệu lực 3 ngày trước): effective_from và xem_den tính từ HÔM NAY, không ghi lùi', () => thu(() => {
    const r = henL(gB);
    conn.prepare(`UPDATE doi_phan_cong SET hieu_luc = ? WHERE id = ?`).run(addDays(TODAY, -3), r.lo);
    pc.apDoiDenHan(TODAY);
    const moi = one(`SELECT effective_from f FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND skill = 'listening' AND status = 'active'`, X, gB);
    const cu = one(`SELECT effective_to t FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND skill = 'listening' ORDER BY id DESC LIMIT 1`, X, gA);
    const dong = one(`SELECT xem_den FROM doi_phan_cong WHERE id = ?`, r.lo);
    assert(moi?.f === TODAY && cu?.t === TODAY && dong.xem_den === addDays(TODAY, 30), JSON.stringify({ moi, cu, dong }));
  }));
  check('PTA-P3 · Huỷ lịch L A→B, rồi đổi NGAY L A→C, Hoàn tác huỷ → 409 (không dựng lại lịch lỗi thời)', () => thu(() => {
    const r = henL(gB);
    const h = pc.huyCho(QL, [r.lo]);
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'listening', gF) }] });
    assert(maLoi(() => pc.hoanTacLuu(QL, { dao: h.dao }))?.status === 409, '409');
    assert(one(`SELECT trang_thai t FROM doi_phan_cong WHERE id = ?`, r.lo).t === 'huy', 'giữ huỷ');
  }));
  check('PTA-nhỏ · Chưa có → B: B nhận thông báo phan_cong_moi', () => thu(() => {
    pc.luuPhanCong(QL, { lop: [{ classId: Z, slots: slotsCua(Z).filter((x: any) => x.skill !== 'reading') }] });
    const r = pc.luuPhanCong(QL, { lop: [{ classId: Z, slots: slotsCua(Z).concat([{ userId: gF, skill: 'reading', isCore: false }]) }] });
    const tb = one(`SELECT title FROM notifications WHERE user_id = ? AND kind = 'phan_cong_moi' AND dedup_key = ?`, gF, `phan_cong_moi:${r.lo}`);
    assert(tb && /MB PCGV-Z · R/.test(tb.title), JSON.stringify(tb));
  }));
  check('PTA-nhỏ · PA của GVBM cũ trên Case không kỹ năng: GV cũ rời lớp → sang GVCN; còn dạy lớp → giữ', giuaTuan(() => {
    const c0 = caseMoi(emX, null, gA), pa = paMoi(c0, gC);
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'reading', gB) }] });
    assert(one(`SELECT performer_user_id u FROM case_interventions WHERE id = ?`, pa).u === gA, 'sang GVCN');
    const pa2 = paMoi(c0, gD);
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'writing1', gB) }] });
    assert(one(`SELECT performer_user_id u FROM case_interventions WHERE id = ?`, pa2).u === gD, 'còn dạy W2 → giữ');
  }));

  /* ---------------------------------------------------------------- PTA check đầy đủ 30/10: xem tạm CHỈ cho cặp A → B; bỏ người / GV không liên quan → 403 mọi đường */
  const viol: any = await import('../yThuc/violations.ts');
  const phoiHop: any = await import('../yThuc/phoiHop.ts');
  const tep: any = await import('../platform/attachments.ts');
  const hoSo: any = await import('../students/profile.ts');
  const bi403 = (fn: () => unknown) => [403, 404].includes(maLoi(fn)?.status ?? 200);
  let vid = 0;
  const viPhamMoi = () => { vid = viol.recordViolation(QL, { studentId: emX, category: 'homework', description: 'Không nộp bài Writing Task 2 buổi này' }).violation.id; };
  const cacDuong = (p: any) => ({
    lopTongQuan: bi403(() => classes.classOverview(p, X)),
    viPhamLop: bi403(() => viol.listViolations(p, { activeInClassId: X })),
    phoiHopLop: bi403(() => phoiHop.coordinationOfClass(p, X, {})),
    phoiHopEm: bi403(() => phoiHop.coordinationOfStudent(p, emX)),
    hoSoEm: bi403(() => hoSo.studentProfile(p, emX)),
    tepViPham: bi403(() => tep.listAttachments(p, 'violation', vid)),
  });
  check('PTA-Q1 · bỏ người (S của GVCN → Chưa có, ô khác giữ) và R GV → Chưa có: GV R bị bỏ mất quyền xem NGAY (không xem tạm), mọi đường 403', () => thu(() => {
    viPhamMoi();
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: slotsCua(X).filter((x: any) => x.skill !== 'reading') }] });
    const c = loadPrincipal(gC);
    assert(!perm.can(c, PM.ATTEMPT_VIEW, { classId: X }) && !perm.can(c, PM.STUDENT_VIEW, { classId: X }) && !perm.can(c, PM.STUDENT_VIEW, { studentId: emX }), 'can');
    assert(!one(`SELECT xem_den FROM doi_phan_cong WHERE class_id = ? AND nguoi_cu = ?`, X, gC).xem_den, 'không có xem_den');
    const d0 = cacDuong(c);
    assert(Object.values(d0).every(Boolean), `còn mở: ${JSON.stringify(d0)}`);
  }));
  check('PTA-Q2 · GV không liên quan (chưa từng dạy lớp, không dòng đổi) → mọi đường 403; GV cũ A → B trong hạn → các đường xem 200', () => thu(() => {
    viPhamMoi();
    const la = loadPrincipal(nguoi());
    const d1 = cacDuong(la);
    assert(Object.values(d1).every(Boolean), `GV lạ còn mở: ${JSON.stringify(d1)}`);
    pc.luuPhanCong(QL, { lop: [{ classId: X, slots: doiO(X, 'reading', gB) }] });
    const d2 = cacDuong(loadPrincipal(gC));
    assert(!d2.lopTongQuan && !d2.hoSoEm, `GV cũ xem tạm: ${JSON.stringify(d2)}`);
    const d3 = cacDuong(loadPrincipal(gF));
    assert(Object.values(d3).every(Boolean), `GV khác (không liên quan lần đổi) còn mở: ${JSON.stringify(d3)}`);
  }));

  /* ---------------------------------------------------------------- PR-D · hồ sơ lớp dùng cùng đường + hộp Lưu */
  check('D1 · GVCN lưu đổi R (C → B) lớp mình qua POST /phan-cong/luu có banGiao → đạt, có việc bàn giao; CX → 403', () => thu(() => {
    const cx = loadPrincipal(nguoi([{ role: 'cx', branches: [] }]));
    assert(maLoi(() => pc.luuPhanCong(cx, { lop: [{ classId: X, slots: doiO(X, 'reading', gB) }], hieuLuc: { loai: 'hom-nay' } }))?.status === 403, 'CX 403');
    const gvcn = loadPrincipal(gA);
    const n0 = one(`SELECT COUNT(*) n FROM ban_giao_gv WHERE class_id = ?`, X).n;
    pc.luuPhanCong(gvcn, { lop: [{ classId: X, slots: doiO(X, 'reading', gB), banGiao: { reading: true } }], hieuLuc: { loai: 'hom-nay' } });
    assert(ai(X, 'reading')[0] === gB, 'R sang B');
    assert(one(`SELECT COUNT(*) n FROM ban_giao_gv WHERE class_id = ?`, X).n === n0 + 1, 'có việc bàn giao');
  }));
  check('D2 · classOverview có phanCongCho đúng dòng cho (tên cũ / mới, mốc); lỗi áp chỉ QL thấy; số câu SQL không đổi khi có lịch chờ', () => thu(() => {
    const dem = (p: any) => ngc.trongBoNho(() => { const a = ngc.soCauSql(); classes.classOverview(p, X); return ngc.soCauSql() - a; });
    assert(classes.classOverview(QL, X).phanCongCho.length === 0, 'chưa có lịch');
    dem(QL);
    const n0 = dem(QL);
    const r = henL(gB);
    const ds = classes.classOverview(QL, X).phanCongCho;
    assert(ds.length === 1 && ds[0].khoa === 'listening' && ds[0].nguoiCu === gA && ds[0].nguoiMoi === gB && ds[0].hieuLuc === addDays(T2, 14), JSON.stringify(ds));
    assert(typeof ds[0].tenCu === 'string' && typeof ds[0].tenMoi === 'string', 'có tên');
    assert(dem(QL) === n0, `số câu đổi: ${n0} → ${dem(QL)}`);
    conn.prepare(`UPDATE doi_phan_cong SET loi = 'GVCN phải dạy' WHERE id = ?`).run(r.lo);
    assert(classes.classOverview(QL, X).phanCongCho[0].loi === 'GVCN phải dạy', 'QL thấy lỗi');
    assert(classes.classOverview(loadPrincipal(gA), X).phanCongCho[0].loi === null, 'GVCN không thấy lỗi');
  }));
}
