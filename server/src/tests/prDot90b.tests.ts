/** PHÉP KIỂM ĐỢT 90b (N623, chủ SP 02/01/2027): Mô tả nói đủ. Tên trong ca là tên giả. */
export async function runPrDot90bTests({ check, assert, conn, P, TODAY, addDays }: any) {
  console.log('\nĐợt 90b · Mô tả nói đủ');
  const accounts: any = await import('../platform/accounts.ts'), intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts'), { myWork }: any = await import('../worklist/mywork.ts'), ghiDe: any = await import('../worklist/ghiDe.ts'), { dongMacDinh }: any = await import('../worklist/dongMacDinh.ts');
  const { loadPrincipal }: any = await import('../permissions.ts'), { xoaNho }: any = await import('../platform/nguCanhRequest.ts'), { tuanLich }: any = await import('../../../shared/domain/index.ts'), { demoToday }: any = await import('../demoConfig.ts');
  const { moTaChinhChuyenLop }: any = await import('../worklist/moTaChinh.ts'), { chiXemBaoPh }: any = await import('../yThuc/baoPhTvv.ts');
  const { cauChuyenLopNhieu: cauNhieu, chuMoTaChinhLop }: any = await import('../../../web/src/modules/congViec/chuyenLopNhieu.ts'), cauChuyenLopNhieu = (...a: unknown[]) => cauNhieu(...a)?.replaceAll('\u00a0', ' ') ?? null, { dichMau, dichSang }: any = await import('../../../shared/i18n/index.ts');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const NOW = new Date().toISOString(), MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, T2 = week.mondayOf(TODAY) as string, HEAD = P.mbManager;
  let so = 0;
  const nguoi = (role: string, cn = 'MB') => lam(() => accounts.createAccount(P.admin, { email: `d90b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d90b', fullName: `Người D90b ${so}`, roles: [{ role, branches: [cn] }] })).userId as number;
  const lop = (gan: Record<string, number> = {}) => {
    const id = lam(() => intake.createClass(P.admin, { code: `MB D90b-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: T2, startPeriodId: week.ensurePeriod(T2).id })).id as number;
    for (const [k, u] of Object.entries(gan)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    xoaNho(); return id;
  };
  const em = (l: number, tvv: number | null = null) => {
    const t = `Học viên D90b ${++so}`, bd = addDays(T2, -70);
    const sid = chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D90b-${so}`, t, t.toLowerCase(), MB, tvv, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, bd, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(bd).id, bd, NOW);
    xoaNho(); return sid;
  };
  const TUAN = addDays(T2, 14), tuan = tuanLich(TUAN, demoToday()) as string;
  const raLenh = (tu: number, ds: [number, number, string?][]) => bang(lam(() => lenh.raLenh(HEAD, { lopNguonId: tu, boiCanh: 'giua-khoa', tuanChung: null, dongs: ds.map(([s, den, t]) => ({ studentId: s, huong: 'chuyen_lop', toClassId: den, tuan: t ?? TUAN, lyDo: '' })) })).ok.length, ds.length, 'dựng');
  const huy = (s: number) => lam(() => lenh.huyLenh(HEAD, one('SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC', s).id, 'Thử'));
  const ten = (s: number) => one('SELECT full_name n FROM students WHERE id = ?', s).n as string, maLop = (l: number) => one('SELECT code c FROM classes WHERE id = ?', l).c as string;
  const khung = (tu: number) => one(`SELECT t.* FROM tasks t WHERE t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa IN (SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ?) ORDER BY t.id DESC`, tu);

  check('90b-1 · Mô tả Bàn giao (cả lớp, từng môn) không kể lớp mới của HV đã tạm dừng hoặc đã tắt Cần bàn giao', thu(() => {
    const A = lop({ gvcn: nguoi('teacher') }), B = lop(), C = lop(), D = lop(), [a, b, c] = [em(A), em(A), em(A)];
    raLenh(A, [[a, B], [b, C], [c, D]]);
    const cau = (loai: string) => lam(() => dongMacDinh({ loai, id: A, row: { class_id: A, mon: 'listening', ct: 'FT' }, tieuDe: '', tenEm: maLop(A), giu: null, giaoTay: false, tenGiu: null, gvcn: null, tvv: null, cn: MB })) as string;
    const can = (ds: number[], ten: string) => { const l = ds.map(maLop).sort().join(', '); for (const k of ['ban_giao', 'ban_giao_mon']) assert(cau(k).endsWith(`lớp ${l}.`), `${ten} · ${k}: "${cau(k)}", cần lớp ${l}`); };
    can([B, C, D], 'đủ ba lớp');
    chay(`UPDATE students SET status = 'inactive' WHERE id = ?`, c); can([B, C], 'một HV tạm dừng');
    chay(`UPDATE lenh_chuyen_lop SET han_gvcn = NULL WHERE student_id = ?`, b); can([B], 'tắt Cần bàn giao');
  }));
  check('90b-2 · Mô tả việc chính Chuyển lớp luôn có tên HV: cả nhóm cùng lớp mới cũng kể; thêm, huỷ HV thì theo; một HV giữ như cũ; chữ người sửa không bị ghi đè', thu(() => {
    const A = lop({ gvcn: nguoi('teacher') }), B = lop(), [a, b, c] = [em(A), em(A), em(A)];
    raLenh(A, [[a, B], [b, B]]);
    const dau = [`**${maLop(A)} → ${maLop(B)}**`, `- Bắt đầu ở lớp mới: ${tuan}`, '- Hướng: Chuyển lớp'];
    bang(khung(A).note, [...dau, `- 2 HV: ${ten(a)}, ${ten(b)}`].join('\n'), 'hai HV');
    raLenh(A, [[c, B]]); bang(khung(A).note, [...dau, `- 3 HV: ${ten(a)}, ${ten(b)}, ${ten(c)}`].join('\n'), 'thêm một HV');
    huy(a); huy(b); bang(khung(A).note, dau.join('\n'), 'còn một HV');
    chay(`UPDATE tasks SET note = 'Chữ của Head' WHERE id = ?`, khung(A).id); chay(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, created_at) VALUES (?, 'mgmt_task.edit', 'task', ?, ?)`, HEAD.userId, khung(A).id, NOW);
    raLenh(A, [[a, B]]); bang(khung(A).note, 'Chữ của Head', 'chữ người sửa');
  }));
  const dsLenh = (...hv: number[]) => hv.map((x) => one('SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC', x).id as number);
  const gap = (u: number, ...hv: number[]) => lam(() => moTaChinhChuyenLop(loadPrincipal(u), dsLenh(...hv))) as any[];
  check('90b-3 · dòng gập "Mô tả việc chính": đủ HV của lần chuyển kể cả HV của TVV khác, xếp theo lớp mới rồi tên; huỷ thì mất, thêm thì có; chữ người gõ và tệp hiện cùng chỗ', thu(() => {
    const [t1, t2] = [nguoi('consultant'), nguoi('consultant')], A = lop({ gvcn: nguoi('teacher') }), B = lop(), C = lop(), [a, b, c, d] = [em(A, t1), em(A, t2), em(A, t1), em(A, t2)];
    raLenh(A, [[a, C], [b, B], [c, B]]);
    const dong = (s: number, l: number) => ({ ten: ten(s), lopMoi: maLop(l), tuan });
    bang(gap(t1, a, c), [{ lop: maLop(A), chu: null, tep: [], ds: [dong(b, B), dong(c, B), dong(a, C)] }], 'TVV thứ nhất');
    bang(gap(t2, b), gap(t1, a, c), 'TVV thứ hai thấy cùng danh sách');
    bang(chuMoTaChinhLop(gap(t1, a)), [`**${maLop(A)} · 3 HV**`, `- ${ten(b)} → ${maLop(B)} · ${tuan}`, `- ${ten(c)} → ${maLop(B)} · ${tuan}`, `- ${ten(a)} → ${maLop(C)} · ${tuan}`].join('\n'), 'chữ dòng gập');
    raLenh(A, [[d, C]]); huy(b);
    bang(gap(t1, a)[0].ds, [dong(c, B), dong(a, C), dong(d, C)], 'huỷ một, thêm một');
    chay(`UPDATE tasks SET note = note || char(10) || 'Gọi PH trước thứ Sáu' WHERE id = ?`, khung(A).id);
    chay(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, khoi, uploaded_by, created_at) VALUES ('task', ?, 'link', 'https://example.com/d90b', 'Danh sách', 'mo_ta', ?, ?)`, khung(A).id, HEAD.userId, NOW);
    const g = gap(t1, a)[0];
    bang([g.chu, g.tep.length, chuMoTaChinhLop([g]).split('\n').at(-1)], ['Gọi PH trước thứ Sáu', 1, 'Gọi PH trước thứ Sáu'], 'chữ người gõ + tệp');
    /* HV của hai lớp cũ trong cùng panel: mỗi lớp cũ một đoạn. */
    const A2 = lop({ gvcn: nguoi('teacher') }), e = em(A2, t1); raLenh(A2, [[e, B]]);
    bang(gap(t1, a, e).map((x) => [x.lop, x.ds.length]), [[maLop(A), 3], [maLop(A2), 1]], 'hai lớp cũ');
  }));
  check('90b-4 · QUYỀN: người không mở được việc chính không nhận danh sách HV (TVV khác, GV chi nhánh khác, người chỉ theo dõi một việc Trao đổi với PH, người đã nghỉ)', thu(() => {
    const [t1, la, xa, theo] = [nguoi('consultant'), nguoi('consultant'), nguoi('teacher', 'CP'), nguoi('consultant', 'CP')], A = lop({ gvcn: nguoi('teacher') }), B = lop(), [a, b] = [em(A, t1), em(A, t1)];
    raLenh(A, [[a, B], [b, B]]);
    const v = one('SELECT id FROM viec_bao_ph WHERE lenh_chuyen_id = ?', dsLenh(a)[0]).id as number;
    chay(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('bao_ph', ?, ?, 'tay', ?, ?)`, v, theo, HEAD.userId, NOW);
    assert(lam(() => chiXemBaoPh(loadPrincipal(theo), { student_id: a, em_branch: MB }, v)) === true, 'nền: người theo dõi phải đọc được việc Trao đổi với PH đó');
    bang([la, xa, theo].map((u) => gap(u, a, b)), [[], [], []], 'người không mở được việc chính');
    for (const [u, k] of [[t1, 'TVV của HV'], [HEAD.userId, 'Head'], [P.admin.userId, 'Admin']] as const) bang(gap(u, a)[0]?.ds.length, 2, k);
    chay(`UPDATE users SET status = 'inactive' WHERE id = ?`, t1); chay(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`, t1);
    bang(gap(t1, a), [], 'TVV đã nghỉ');
  }));
  check('90b-5 · câu Mô tả nhiều HV: đếm theo lớp cũ → lớp mới, không tên HV, bỏ HV đã bỏ việc; một lớp, nhiều lớp, khác tuần; bản Anh', () => {
    const x = (lopCu: string, lopMoi: string, t = 'W1 JAN 2027', trangThai = 'mo') => ({ lopCu, lopMoi, tuan: t, trangThai }), A = 'CP FT 131', B = 'CP FT 142', C = 'CP FT 143', mot = 'TVV báo PH: **Học viên** chuyển CP FT 131 → CP FT 143 từ W1 JAN 2027.';
    bang(cauChuyenLopNhieu([x(A, C), x(A, C, undefined, 'xong'), x(A, C), x(A, B, undefined, 'bo')], mot), 'TVV báo PH: 3 HV chuyển CP FT 131 → **CP FT 143** từ W1 JAN 2027.', 'một lớp');
    const hai = cauChuyenLopNhieu([x(A, C), x(A, B), x(A, C), x(A, B), x(A, C)], mot);
    bang(hai, 'TVV báo PH: 2 HV chuyển CP FT 131 → **CP FT 142**, 3 HV chuyển CP FT 131 → **CP FT 143**, từ W1 JAN 2027.', 'hai lớp');
    bang(cauChuyenLopNhieu([x(A, C), x(A, C, 'W2 JAN 2027')], 'Người D90b báo lại PH: con không chuyển lớp nữa.'), 'Người D90b báo PH: 1 HV chuyển CP FT 131 → **CP FT 143** từ W1 JAN 2027, 1 HV chuyển CP FT 131 → **CP FT 143** từ W2 JAN 2027.', 'khác tuần, người giữ không phải TVV');
    bang(cauChuyenLopNhieu([x(A, C, undefined, 'bo')]), null, 'bỏ hết');
    bang(dichSang('en', '{ai} báo PH: {cum}, từ {tuan}.', { ai: 'TVV', cum: [[2, B], [1, C]].map(([n, l]) => dichSang('en', '{n} HV chuyển {lop} → **{lopMoi}**', { n, lop: A, lopMoi: l })).join(', '), tuan: 'W1 JAN 2027' }),
      `${dichSang('en', '{ai}', { ai: 'TVV' })} tells the parents: 2 students move CP FT 131 → **CP FT 142**, 1 student moves CP FT 131 → **CP FT 143**, from W1 JAN 2027.`, 'bản Anh');
  });
  const viec = (u: any) => new Map<string, any>(lam(() => myWork(u, { nguoi: 'tat-ca' })).items.map((i: any) => [i.key, i]));
  const RE_VIET = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
  check('90b-6 · năm việc trước đây trống Mô tả có câu tự điền đúng chữ chủ SP; giao cho người không giữ vai thì ghi tên, giao cho Head khác vẫn ghi Head; có bản Anh', thu(() => {
    const A = lop({ gvcn: nguoi('teacher') }), K = lop();
    for (const s of [em(A), em(A), em(K)]) chay('UPDATE students SET created_at = ? WHERE id = ?', `${TODAY}T01:00:00.000Z`, s);
    const thi = one(`SELECT a.cycle_id AS cy, rp.week_start AS w, c.code FROM assessment_attempts a JOIN report_periods rp ON rp.id = a.planned_period_id JOIN learning_cycles lc ON lc.id = a.cycle_id JOIN students s ON s.id = a.student_id JOIN classes c ON c.id = a.class_id
      WHERE c.code = 'MB FT 101' AND a.kind = 'mock' AND a.status = 'planned' AND a.lich_su = 0 AND lc.route IS NOT NULL AND lc.status = 'active' AND s.status = 'active' AND s.archived_at IS NULL AND rp.week_start >= ? ORDER BY rp.week_start DESC, a.id LIMIT 1`, T2);
    chay(`UPDATE learning_cycles SET exam_date = date(?, '-1 day'), thi_that_ngay = NULL, thi_that_khong_thi = 0, outcome_score = NULL WHERE id = ?`, thi.w, thi.cy);
    const ds = viec(P.admin), cau = (k: string) => ds.get(k)?.moTaMay as string | undefined;
    const BAC = 'chọn bậc vi phạm của HV trước khi có trên web, để lần tiếp theo xử lý vi phạm được nâng đúng bậc.';
    bang([cau(`khai_bac:${A}`), cau(`khai_bac:${K}`)], [`GVCN ${BAC}`, `Head ${BAC}`], 'Xác nhận cấp bậc: lớp có GVCN, lớp không GVCN');
    const mt = cau(`mt-thi:${thi.cy}`); assert(/^Head dời (MT\d(?:, \d)*) của HV lớp \*\*MB FT 101\*\* về trước ngày thi, hoặc xoá \1\.$/.test(mt ?? ''), `MT sau ngày thi: ${mt}`);
    const tm = [...ds.values()].filter((i) => i.key.startsWith('thieu-mt:')); assert(tm.length > 0, 'nền: cần việc xếp MT còn thiếu');
    for (const i of tm) bang(i.moTaMay, `Head xếp ${i.tieuDe.match(/MT\d/)[0]} cho HV lớp **${i.classCode}**.`, 'Xếp MT còn thiếu');
    const bc = [...ds.values()].filter((i) => i.key.startsWith('bc-dot:')); assert(bc.length > 0, 'nền: cần việc theo dõi Báo cáo PH');
    for (const i of bc) bang(i.moTaMay, `Admin nhắc GV viết đủ ${i.tieuDe.replace(' · ', ' ')} của ${i.reason.split('/')[0]} lớp.`, 'Theo dõi Báo cáo PH');
    /* việc khác không mang câu này */
    assert([...ds.values()].every((i) => !i.moTaMay || ['khai_bac', 'missing_data', 'bc_ph_dot', 'ky_vong_dau_ra'].includes(i.group)), 'loại việc khác mang câu tự điền');
    for (const k of [cau(`khai_bac:${A}`)!, mt!, tm[0].moTaMay, bc[0].moTaMay, 'Admin nhắc GV viết đủ Báo cáo tháng 12 của 2 lớp.', 'Admin nhắc GV viết đủ Báo cáo Checkpoint tháng 11 của 2 lớp.', 'Head chọn Đạt hay Không đạt kỳ vọng đầu ra cho 8 HV đã lên **CP FT 148**, theo điểm MT0. 2 HV chờ điểm MT0.',
      'Head chọn Đạt hay Không đạt kỳ vọng đầu ra cho 1 HV lớp **CP ELE 08** sắp lên FT, theo điểm MT0.']) assert(!RE_VIET.test(dichMau('en', k)), `thiếu bản Anh: "${k}" → "${dichMau('en', k)}"`);
    /* giao tay */
    const head2 = nguoi('manager'), tenCua = (u: number) => one('SELECT full_name n FROM users WHERE id = ?', u).n as string;
    const giao = (loai: string, khoa: string, u: number, cu: number | null = null) => { lam(() => ghiDe.doiGhiDe(P.admin, loai, { khoa, userId: u, phuTrachCu: cu })); return viec(P.admin).get(khoa); };
    const k = tm.find((i) => i.classCode === 'MB FT 101') ?? tm.find((i) => String(i.classCode).startsWith('MB'));
    assert(giao('thieu_mt', k.key, head2).moTaMay === k.moTaMay, 'Head khác giữ: vẫn ghi Head');
    const kb = giao('khai_bac', `khai_bac:${A}`, head2); bang([kb.owner, kb.moTaMay], [tenCua(head2), `${tenCua(head2)} ${BAC}`], 'Xác nhận cấp bậc giao tay: ghi tên');
    bang(lam(() => myWork(loadPrincipal(head2), {})).items.find((i: any) => i.key === `khai_bac:${A}`)?.moTaMay, kb.moTaMay, 'người được giao thấy cùng câu');
  }));
}
