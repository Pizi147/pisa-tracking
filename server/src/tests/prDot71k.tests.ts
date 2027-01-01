/**
 * PHÉP KIỂM ĐỢT 71k (`docs/superpowers/specs/2026-12-30-dot-71-sua-loi-ra/ke-hoach.md` nhóm 19): tài khoản, vai và việc của người nghỉ.
 * L2-L01 việc Trao đổi với PH về Lead TVV khi TVV nghỉ, bị gỡ vai, bị gỡ khỏi HV · L2-L04 (K10-L01) đổi vai trả bảng việc trước khi lưu · K10-L02, K10-L03 hộp Sửa tài khoản ·
 * K9-L05 không khôi phục việc báo PH khi GV đã rút tin · L1-L06 số PA trong tin nhận lớp. Tên trong ca là tên giả.
 */
import { moDomGia } from './domGia.ts';

export async function runPrDot71kTests({ check, checkAsync, assert, conn, P }: any) {
  console.log('\nĐợt 71k · Tài khoản, vai và việc của người nghỉ');
  const accounts: any = await import('../platform/accounts.ts'), xoa: any = await import('../platform/xoaTaiKhoan.ts');
  const intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts');
  const hs: any = await import('../students/students.ts'), th: any = await import('../yThuc/tinhHinh.ts'), bp: any = await import('../yThuc/baoPhTvv.ts');
  const ht: any = await import('../worklist/hoanThanh.ts'), sua: any = await import('../classes/suaCaLop.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho, voiXacNhan }: any = await import('../platform/nguCanhRequest.ts');
  const { demoToday }: any = await import('../demoConfig.ts');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const loiCua = (fn: () => unknown): any => { try { lam(fn); return null; } catch (e) { return e; } };
  const { headCua }: any = await import('../worklist/nguoiNhan.ts');
  const NOW = new Date().toISOString(), MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  /* Chi nhánh MB không Lead TVV, không việc Trao đổi với PH sẵn: ca nào cần thì tự tạo. */
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { chay(`UPDATE user_roles SET status = 'ended' WHERE role_id = (SELECT id FROM roles WHERE key = 'lead_consultant')`); chay(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE trang_thai = 'mo'`); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  let so = 0;
  type Vai = [role: string, ...branches: string[]];
  const vai = (...ds: Vai[]) => ds.map(([role, ...branches]) => ({ role, branches }));
  const nguoi = (...ds: Vai[]) => lam(() => accounts.createAccount(P.admin, { email: `d71k.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d71k', fullName: `Người D71K ${so}`, roles: vai(...ds) })).userId as number;
  const ten = (u: number) => String(one('SELECT full_name n FROM users WHERE id = ?', u).n).replace(' (đã xoá)', '');
  const lop = (gv: Record<string, number>) => {
    const start = week.mondayOf(demoToday()), id = lam(() => intake.createClass(P.admin, { code: `MB D71K-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id })).id as number;
    for (const [k, u] of Object.entries(gv)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    xoaNho();
    return id;
  };
  const em = (l: number, tvv: number | null) => {
    const t = `Học viên D71K ${++so}`, start = week.mondayOf(demoToday());
    const sid = chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D71K-${so}`, t, t.toLowerCase(), MB, tvv, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, start, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(start).id, start, NOW);
    xoaNho();
    return sid;
  };
  /** GV báo tình hình học tập → một việc Trao đổi với PH, đúng đường thật. */
  const viec = (gv: number, sid: number) => { const id = lam(() => th.guiTinhHinh(loadPrincipal(gv), { chieu: 'gv_tvv', studentIds: [sid], noiDung: `HV nghỉ ${++so} buổi Writing` })).ids[0] as number; return { tin: id, v: one('SELECT id FROM viec_bao_ph WHERE tinh_hinh_id = ?', id).id as number }; };
  const giu = (v: number) => { const r = one('SELECT student_id s, nguoi_luat l, phu_trach_id p FROM viec_bao_ph WHERE id = ?', v); return r.p ?? lam(() => bp.nguoiGiuBaoPh(r.s, r.l))[0] ?? null; };
  const theoDoi = (v: number) => all(`SELECT user_id u FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? ORDER BY 1`, v).map((r) => r.u as number);
  const tinVe = (u: number) => all(`SELECT title FROM notifications WHERE user_id = ? AND dedup_key LIKE 'bao-ph-ve:%' ORDER BY id`, u).map((r) => r.title as string);
  /** Việc, người theo dõi, chuông của một nhóm người: so trước và sau Hoàn tác. */
  const anh = (vs: number[], us: number[]) => ({ viec: all(`SELECT * FROM viec_bao_ph WHERE id IN (${vs.join(',')}) ORDER BY id`), theoDoi: vs.map((v) => all(`SELECT user_id, nguon FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? ORDER BY user_id`, v)),
    tin: all(`SELECT id, title FROM notifications WHERE user_id IN (${us.join(',')}) AND dedup_key LIKE 'bao-ph%' ORDER BY id`), giu: vs.map(giu) });
  const doiVai = (u: number, ...ds: Vai[]) => lam(() => voiXacNhan(() => accounts.setRoles(P.admin, u, vai(...ds)))) as any;
  /** Lớp có GVCN, một TVV giữ hai HV (ba việc), một HV chưa có TVV mà Head đang giữ việc từ trước. */
  const dung = (o: { lead?: number; khac?: Vai[] } = {}) => {
    const gv = nguoi(['teacher', 'MB']), tvv = nguoi(['consultant', 'MB'], ...(o.khac ?? [])), l = lop({ gvcn: gv });
    const cu = em(l, null), vCu = viec(gv, cu).v;   // trước khi có Lead: Head giữ và đã ghi một lần báo nên không nhảy (Đợt 76b)
    chay(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_boi, ghi_luc) VALUES (?, 'chua_lien_he', '2026-01-01', ?, ?)`, vCu, P.admin.userId, NOW);
    const leads = Array.from({ length: o.lead ?? 0 }, () => nguoi(['lead_consultant', 'MB']));
    const [a, b] = [em(l, tvv), em(l, tvv)], v = [viec(gv, a).v, viec(gv, a).v, viec(gv, b).v];
    return { gv, tvv, l, a, b, v, vCu, leads, head: giu(vCu) as number };
  };

  // ---------------------------------------------------------------- L2-L01 · việc về Lead TVV
  check('71k-1 · L2-L01: gỡ vai TVV → mọi việc Trao đổi với PH của HV người đó về Lead TVV, Head chỉ theo dõi; Lead một tin gộp; việc Head giữ từ trước đứng yên; Hoàn tác trả đủ', thu(() => {
    const { tvv, v, vCu, leads: [L], head } = dung({ lead: 1 });
    bang(v.map(giu), [tvv, tvv, tvv], 'dựng'); assert(head && head !== L && head !== tvv, 'dựng: Head giữ việc cũ');
    const truoc = anh([...v, vCu], [L, head, tvv]);
    const kq = doiVai(tvv, ['teacher', 'MB']);
    bang(v.map(giu), [L, L, L], 'người giữ sau khi gỡ vai');
    bang(giu(vCu), head, 'việc Head giữ từ trước');
    for (const x of v) { const td = theoDoi(x); assert(td.includes(head) && !td.includes(L), `người theo dõi: ${JSON.stringify({ td, head, L })}`); }
    bang([tinVe(L), tinVe(head)], [[`3 việc Trao đổi với PH của ${ten(tvv)} về bạn`], []], 'tin');
    lam(() => accounts.hoanTacDoiVai(P.admin, tvv, kq.nhatKyId));
    bang(anh([...v, vCu], [L, head, tvv]), truoc, 'Hoàn tác');
  }));

  check('71k-2 · L2-L01: xoá tài khoản TVV → về Lead TVV, hộp Xoá ghi đúng tên Lead; Khôi phục trả đủ, kể cả sau 15 phút TVV vẫn giữ lại việc', thu(() => {
    const { tvv, v, vCu, leads: [L], head } = dung({ lead: 1 });
    const truoc = anh([...v, vCu], [L, head, tvv]);
    const xem = lam(() => xoa.xemXoaTaiKhoan(P.admin, tvv)).viec;
    bang(xem.loai.find((x: any) => x.nhan === 'Trao đổi với PH')?.den, [{ ai: ten(L), so: 3 }], 'hộp Xoá');
    bang(anh([...v, vCu], [L, head, tvv]), truoc, 'xem trước không để lại gì');
    lam(() => xoa.xoaTaiKhoan(P.admin, tvv));
    bang([v.map(giu), giu(vCu)], [[L, L, L], head], 'sau khi xoá');
    for (const x of v) { const td = theoDoi(x); assert(td.includes(head) && !td.includes(L), `người theo dõi: ${JSON.stringify({ td, head, L })}`); }
    bang(tinVe(L), [`3 việc Trao đổi với PH của ${ten(tvv)} về bạn`], 'tin Lead');
    const kp = lam(() => xoa.khoiPhucTaiKhoan(P.admin, tvv));
    bang(anh([...v, vCu], [L, head, tvv]), truoc, 'Khôi phục'); assert(!kp.canhBao.some((c: string) => /giữ nguyên/.test(c)), kp.canhBao.join(' | '));
    lam(() => xoa.xoaTaiKhoan(P.admin, tvv));
    chay(`UPDATE audit_logs SET created_at = ? WHERE action = 'user.delete' AND entity_id = ?`, new Date(Date.now() - 16 * 60_000).toISOString(), tvv);
    const muon = lam(() => xoa.khoiPhucTaiKhoan(P.admin, tvv));
    bang([v.map(giu), tinVe(L)], [[tvv, tvv, tvv], []], 'Khôi phục muộn'); assert(!muon.canhBao.some((c: string) => c.includes(ten(L))), `không báo sai việc ở lại Lead: ${muon.canhBao.join(' | ')}`);
  }));

  check('71k-3 · L2-L01: gỡ TVV của một HV → việc HV đó về Lead TVV, HV kia vẫn của TVV; gán lại (Hoàn tác) thì như trước, tin chưa đọc gỡ; đổi sang TVV khác thì không qua Lead', thu(() => {
    const { tvv, a, b, v, leads: [L], head } = dung({ lead: 1 }), kia = nguoi(['consultant', 'MB']);
    const xem = () => { const { viec: _, ...con } = anh(v, [L, head, tvv]); return con; }, truoc = xem();   // `nguoi_luat` không đọc khi HV có TVV
    lam(() => hs.updateStudent(P.admin, a, { consultantUserId: null }));
    bang(v.map(giu), [L, L, tvv], 'người giữ'); bang(tinVe(L), [`2 việc Trao đổi với PH của ${ten(tvv)} về bạn`], 'tin');
    assert(theoDoi(v[0]).includes(head) && !theoDoi(v[0]).includes(L), `người theo dõi ${theoDoi(v[0])}`);
    lam(() => hs.updateStudent(P.admin, a, { consultantUserId: tvv }));
    bang(xem(), truoc, 'Hoàn tác');
    lam(() => hs.updateStudent(P.admin, b, { consultantUserId: kia }));
    bang([giu(v[2]), tinVe(L), one('SELECT nguoi_luat l FROM viec_bao_ph WHERE id = ?', v[2]).l], [kia, [], null], 'sang TVV khác');
  }));

  check('71k-3b · L2-L01: Sửa cả lớp gỡ TVV nhiều HV: về Lead TVV, Lead MỘT tin; gán lại một HV thì tin còn, gán lại hết thì tin gỡ', thu(() => {
    const { tvv, l, a, b, v, leads: [L], head } = dung({ lead: 1 });
    const luu = (u: number | null, ...hv: number[]) => lam(() => sua.luuSuaCaLop(P.mbManager, l, { rows: hv.map((studentId) => ({ studentId, consultantUserId: u })) }));
    luu(null, a, b);
    bang([v.map(giu), tinVe(L)], [[L, L, L], [`3 việc Trao đổi với PH của ${ten(tvv)} về bạn`]], 'gỡ cả hai');
    assert(v.every((x) => theoDoi(x).includes(head) && !theoDoi(x).includes(L)), 'người theo dõi');
    luu(tvv, a); bang([v.map(giu), tinVe(L).length], [[tvv, tvv, L], 1], 'gán lại một HV');
    luu(tvv, b); bang([v.map(giu), tinVe(L).length], [[tvv, tvv, tvv], 0], 'gán lại hết');
  }));

  check('71k-4 · L2-L01: chi nhánh không có Lead TVV → về Head như nay, Head một tin gộp để gán TVV; Hoàn tác gỡ tin', thu(() => {
    const { tvv, v, head } = dung();
    const truoc = anh(v, [head, tvv]), kq = doiVai(tvv, ['teacher', 'MB']);
    bang([v.map(giu), v.map((x) => one('SELECT nguoi_luat l FROM viec_bao_ph WHERE id = ?', x).l)], [[head, head, head], [null, null, null]], 'về Head');
    bang(tinVe(head), [`2 HV của ${ten(tvv)} cần gán TVV`], 'tin Head');
    lam(() => accounts.hoanTacDoiVai(P.admin, tvv, kq.nhatKyId));
    bang(anh(v, [head, tvv]), truoc, 'Hoàn tác');
  }));

  check('71k-5 · L2-L01: hai Lead → mỗi HV một Lead, chia đều; Lead kiêm TVV hết vai → sang Lead kia, cả việc người đó giữ với vai Lead', thu(() => {
    const { tvv, v, leads } = dung({ lead: 2 });
    doiVai(tvv, ['teacher', 'MB']);
    const g = v.map(giu);
    assert(g[0] === g[1] && g[0] !== g[2] && g.every((u) => leads.includes(u)), `mỗi HV một Lead, chia đều: ${JSON.stringify({ g, leads })}`);
  }));
  check('71k-5b · L2-L01: Lead kiêm TVV bị gỡ hết vai hoặc xoá → sang Lead khác; Hoàn tác trả đủ người giữ, người theo dõi', thu(() => {
    const K = nguoi(['consultant', 'MB'], ['lead_consultant', 'MB']), gv = nguoi(['teacher', 'MB']), l = lop({ gvcn: gv });
    const co = em(l, K), khong = em(l, null), v = [viec(gv, co).v, viec(gv, khong).v];
    bang(v.map(giu), [K, K], 'dựng: K giữ cả hai (TVV và Lead)');
    const L = nguoi(['lead_consultant', 'MB']), truoc = anh(v, [K, L]);
    const kq = doiVai(K);
    bang([v.map(giu), tinVe(L)], [[L, L], [`2 việc Trao đổi với PH của ${ten(K)} về bạn`]], 'gỡ hết vai');
    lam(() => accounts.hoanTacDoiVai(P.admin, K, kq.nhatKyId)); bang(anh(v, [K, L]), truoc, 'Hoàn tác');
    lam(() => voiXacNhan(() => xoa.xoaTaiKhoan(P.admin, K))); bang(v.map(giu), [L, L], 'xoá');
    lam(() => xoa.khoiPhucTaiKhoan(P.admin, K)); bang(anh(v, [K, L]), truoc, 'Khôi phục');
  }));

  check('71k-6 · L2-L01: Hoàn tác khi ở giữa có việc đã xong, việc đã giao tay: giữ nguyên hai việc đó, trả việc còn lại', thu(() => {
    const { tvv, v, leads: [L], head } = dung({ lead: 1 });
    const kq = doiVai(tvv, ['teacher', 'MB']);
    chay(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ?`, v[0]);
    chay('UPDATE viec_bao_ph SET phu_trach_id = ?, giao_boi = ?, giao_luc = ? WHERE id = ?', head, L, NOW, v[1]);
    lam(() => accounts.hoanTacDoiVai(P.admin, tvv, kq.nhatKyId));
    bang(v.map((x) => { const r = one('SELECT trang_thai t, nguoi_luat l, phu_trach_id p FROM viec_bao_ph WHERE id = ?', x); return [r.t, r.l, r.p]; }), [['xong', L, null], ['mo', L, head], ['mo', null, null]], 'ba việc');
  }));

  // ---------------------------------------------------------------- sửa sau rà mã
  check('71k-12 · rà 1: TVV kiêm GV đang báo PH nốt cho HV đã sang chi nhánh không có Lead TVV: gỡ vai TVV rồi Hoàn tác thì việc về lại người đó', thu(() => {
    const { tvv, l, v } = dung({ khac: [['teacher', 'MB']] });
    chay(`UPDATE classes SET branch_id = (SELECT id FROM branches WHERE code = 'CP') WHERE id = ?`, l);
    chay('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?', tvv, v[0]); xoaNho();
    const kq = doiVai(tvv, ['teacher', 'MB']); assert(giu(v[0]) !== tvv, 'dựng: việc phải rời người vừa hết vai TVV');
    lam(() => accounts.hoanTacDoiVai(P.admin, tvv, kq.nhatKyId));
    bang(one('SELECT phu_trach_id p, giao_boi b FROM viec_bao_ph WHERE id = ?', v[0]), { p: tvv, b: null }, 'Hoàn tác');
  }));
  check('71k-13 · rà 2: cấp lại vai TVV bằng tay thì việc về người đó, tin chưa đọc của Lead gỡ; cấp vai ở chi nhánh khác thì tin giữ', thu(() => {
    const { tvv, v, leads: [L] } = dung({ lead: 1 });
    doiVai(tvv, ['teacher', 'MB']); bang(tinVe(L).length, 1, 'gỡ vai');
    doiVai(tvv, ['teacher', 'MB'], ['consultant', 'CP']); bang([v.map(giu), tinVe(L).length], [[L, L, L], 1], 'cấp ở chi nhánh khác');
    doiVai(tvv, ['consultant', 'MB']); bang([v.map(giu), tinVe(L)], [[tvv, tvv, tvv], []], 'cấp lại');
  }));
  check('71k-14 · rà 3: Hoàn tác lần cấp lại vai: việc lại về Lead và Lead có tin', thu(() => {
    const { tvv, v, leads: [L] } = dung({ lead: 1 });
    doiVai(tvv, ['teacher', 'MB']); const kq = doiVai(tvv, ['consultant', 'MB']);
    lam(() => accounts.hoanTacDoiVai(P.admin, tvv, kq.nhatKyId));
    bang([v.map(giu), tinVe(L)], [[L, L, L], [`3 việc Trao đổi với PH của ${ten(tvv)} về bạn`]], 'Hoàn tác lần cấp lại');
  }));
  check('71k-15 · rà 4: khôi phục Lead TVV sau 15 phút: việc ở lại Lead mới, Quản trị được báo, tin của Lead mới giữ', thu(() => {
    const K = nguoi(['lead_consultant', 'MB']), gv = nguoi(['teacher', 'MB']), v = viec(gv, em(lop({ gvcn: gv }), null)).v; bang(giu(v), K, 'dựng');
    const L = nguoi(['lead_consultant', 'MB']);
    lam(() => voiXacNhan(() => xoa.xoaTaiKhoan(P.admin, K)));
    chay(`UPDATE audit_logs SET created_at = ? WHERE action = 'user.delete' AND entity_id = ?`, new Date(Date.now() - 16 * 60_000).toISOString(), K);
    const kp = lam(() => xoa.khoiPhucTaiKhoan(P.admin, K));
    bang([giu(v), tinVe(L).length], [L, 1], 'việc, tin'); assert(kp.canhBao.some((c: string) => c.includes(ten(L)) && c.includes('Trao đổi với PH')), `cảnh báo: ${kp.canhBao.join(' | ')}`);
  }));
  check('71k-16 · rà 5: HV đã có Lead ở một việc còn mở thì việc khác loại cũng theo đúng Lead đó', thu(() => {
    const gv = nguoi(['teacher', 'MB']), tvv = nguoi(['consultant', 'MB']), l = lop({ gvcn: gv }), a = em(l, null), L1 = nguoi(['lead_consultant', 'MB']);
    const v1 = viec(gv, a).v; chay('UPDATE viec_bao_ph SET tinh_hinh_id = NULL WHERE id = ?', v1);   // khác loại với việc sau: cùng loại thì trigger đã chép Lead
    bang(giu(v1), L1, 'dựng: Lead 1 chốt từ trước'); for (let i = 0; i < 3; i++) viec(gv, em(l, null));   // Lead 1 bận hơn Lead 2
    chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', tvv, a); xoaNho();
    const v2 = viec(gv, a).v, L2 = nguoi(['lead_consultant', 'MB']);
    doiVai(tvv, ['teacher', 'MB']);
    bang([giu(v1), giu(v2), tinVe(L1), tinVe(L2)], [L1, L1, [`2 việc Trao đổi với PH của ${ten(tvv)} về bạn`], []], 'một HV một Lead');
  }));

  // ---------------------------------------------------------------- L2-L04, K10-L01 · bảng việc trước khi đổi vai
  check('71k-7 · L2-L04: gỡ vai TVV thì hỏi trước, kèm bảng việc (số HV, loại việc, sang ai), chưa ghi gì; đồng ý thì lưu', thu(() => {
    const { tvv, v, leads: [L] } = dung({ lead: 1 });
    const chup = () => JSON.stringify([all('SELECT * FROM viec_bao_ph ORDER BY id'), all('SELECT * FROM user_roles WHERE user_id = ? ORDER BY id', tvv), one('SELECT COUNT(*) n FROM audit_logs').n, one('SELECT COUNT(*) n FROM notifications').n]);
    const truoc = chup(), e = loiCua(() => accounts.setRoles(P.admin, tvv, vai(['teacher', 'MB'])));
    assert(e?.status === 409 && e.details?.canXacNhan && e.details.viec, `phải hỏi kèm bảng: ${e?.status} ${e?.message}`);
    bang([e.details.viec.hv, e.details.viec.loai.map((x: any) => [x.nhan, x.so, x.den])], [2, [['Trao đổi với PH', 3, [{ ai: ten(L), so: 3 }]], ['Bổ sung hồ sơ thiếu', 1, [{ ai: ten(L), so: 1 }]]]], 'bảng');
    assert(chup() === truoc, 'chưa đồng ý mà đã ghi');
    const kq = doiVai(tvv, ['teacher', 'MB']); bang([v.map(giu), kq.chuyen?.soBaoPh], [[L, L, L], 3], 'đồng ý');
  }));
  check('71k-7b · L2-L04: không có HV, việc nào đổi người thì không hỏi: thêm vai, người chưa có việc, gỡ một vai mà việc vẫn của mình', thu(() => {
    const { tvv, gv, v } = dung({ lead: 1, khac: [['teacher', 'MB']] });
    bang(loiCua(() => accounts.setRoles(P.admin, tvv, vai(['consultant', 'MB'], ['teacher', 'MB', 'CP']))), null, 'thêm chi nhánh');
    bang(loiCua(() => accounts.setRoles(P.admin, tvv, vai(['consultant', 'MB']))), null, 'gỡ vai GV, không lớp nào'); bang(v.map(giu), [tvv, tvv, tvv], 'việc TVV');
    bang(loiCua(() => accounts.setRoles(P.admin, nguoi(['consultant', 'MB']), vai(['teacher', 'MB']))), null, 'TVV chưa có HV');
    assert(gv, '');
  }));
  check('71k-7c · K10-L01: gỡ chi nhánh của GV: Case đã xong kỳ cuối ghi đúng GVCN được mời nhận (Đợt 79c; trước ghi "Head làm thay"), không đếm là chuyển; số Case, PA khớp lần lưu thật', thu(() => {
    const gv = nguoi(['teacher', 'MB', 'CP']), gvcn = nguoi(['teacher', 'MB']), l = lop({ gvcn, reading: gv }), sid = em(l, null);
    const c = chay(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind, tam) VALUES (?, 'reading', 'reading', ?, 'open', ?, 'teacher_report', 0)`, sid, gv, NOW);
    chay(`INSERT INTO case_interventions (case_id, kind, status, performer_user_id, created_at) VALUES (?, 'bo_tro', 'started', ?, ?)`, c, gv, NOW);
    const e = loiCua(() => accounts.setRoles(P.admin, gv, vai(['teacher', 'CP'])));
    bang(e?.details?.viec?.casePa, [{ nhan: 'Case', so: 1, den: [{ ai: ten(gvcn), so: 1 }] }, { nhan: 'PA', so: 1, den: [{ ai: ten(headCua(MB)), so: 1 }] }], 'bảng Case, PA (Đợt 76b: PA về Head)');
    bang(e.details.viec.hv, 0, 'HV mất TVV');
    const kq = doiVai(gv, ['teacher', 'CP']); bang([kq.chuyen.soCase, kq.chuyen.soCaseGiu, kq.chuyen.soPa], [0, 1, 1], 'lưu thật');
    bang(one(`SELECT nguoi_moi u FROM viec_han_lan WHERE loai = 'cho_nhan' AND viec_id = ?`, c)?.u, gvcn, 'lưu thật: người được mời nhận Case');
  }));

  // ---------------------------------------------------------------- K9-L05 · khôi phục việc khi GV đã rút tin
  check('71k-8 · K9-L05: TVV bỏ việc, GV rút tin → TVV không khôi phục được, nói rõ GV đã rút, nút ẩn; GV hoàn tác rút thì khôi phục lại được', thu(() => {
    const { gv, tvv, a } = dung(), T = loadPrincipal(tvv), G = loadPrincipal(gv), x = viec(gv, a);
    lam(() => bp.boViecBaoPh(T, x.v, { lyDo: 'other', lyDoKhac: 'PH đã biết qua GVCN' }));
    assert(lam(() => bp.xemViecBaoPh(T, x.v)).khoiPhucDuoc === true, 'chưa rút thì khôi phục được');
    lam(() => th.rutTinhHinh(G, x.tin));
    assert(lam(() => bp.xemViecBaoPh(T, x.v)).khoiPhucDuoc === false, 'đã rút mà nút Khôi phục còn');
    const e = loiCua(() => bp.khoiPhucViecBaoPh(T, x.v));
    assert(e?.status === 409 && /GV đã rút/.test(e.message), `khôi phục: ${e?.status} ${e?.message}`);
    assert(loiCua(() => bp.ghiKetQuaBaoPh(T, { viecIds: [x.v], ketQua: 'da_bao', ghiChu: 'Đã gọi PH, PH nắm được' }))?.status === 400, 'tin đã rút mà vẫn ghi được "Đã báo PH"');
    bang(one('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', x.v).t, 'bo', 'việc đứng yên');
    lam(() => th.boRutTinhHinh(G, x.tin)); lam(() => bp.khoiPhucViecBaoPh(T, x.v));
    bang(one('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', x.v).t, 'mo', 'GV hoàn tác rút'); assert(ht, '');
  }));

  // ---------------------------------------------------------------- L1-L06 · số PA trong tin nhận lớp
  const pc: any = await import('../classes/phanCongGv.ts');
  check('71k-9 · L1-L06: tin nhận lớp đếm cả PA để trống người thực hiện của Case vừa sang; không PA thì không ghi "0 PA"; hộp Lưu cùng số; lưu nhiều lớp như lưu một lớp', thu(() => {
    const [A, B] = [nguoi(['teacher', 'MB']), nguoi(['teacher', 'MB'])];
    const dungLop = () => { const l = lop({ gvcn: A, listening: A, reading: A }), s = em(l, null); return { l, s, ma: one('SELECT code c FROM classes WHERE id = ?', l).c as string }; };
    const ca = (sid: number, chu: number | null, ...pa: (string | null)[]) => {
      const c = chay(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind, tam) VALUES (?, 'listening', 'listening', ?, 'open', ?, 'teacher_report', 0)`, sid, chu, NOW);
      for (const n of pa) chay(`INSERT INTO case_interventions (case_id, kind, status, performer_name, created_at) VALUES (?, 'teaching_adjust', 'started', ?, ?)`, c, n, NOW);
    };
    const slots = (l: number, u: number) => all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, l).map((r) => ({ userId: r.skill === 'listening' ? u : r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
    const tin = (l: number) => one(`SELECT title FROM notifications WHERE user_id = ? AND kind = 'phan_cong_moi' AND entity_id = ? ORDER BY id DESC`, B, l)?.title;
    const x = dungLop(), y = dungLop(), z = dungLop();
    ca(x.s, A, null); ca(x.s, A, null, 'Tutor ngoài'); ca(x.s, null, null);
    ca(y.s, A); ca(z.s, A, null);
    const xem = JSON.stringify(lam(() => pc.xemTruocLuu(P.mbManager, { lop: [{ classId: z.l, slots: slots(z.l, B) }] })));
    assert(/"soCase":1,"soPa":1/.test(xem), `hộp Lưu: ${xem.slice(0, 600)}`);
    lam(() => pc.luuPhanCong(P.mbManager, { lop: [{ classId: x.l, slots: slots(x.l, B) }] }));
    bang(tin(x.l), `Bạn nhận ${x.ma} · L · 3 Case · 3 PA`, 'một lớp');
    lam(() => pc.luuPhanCong(P.mbManager, { lop: [y, z].map((k) => ({ classId: k.l, slots: slots(k.l, B) })) }));
    bang([tin(y.l), tin(z.l)], [`Bạn nhận ${y.ma} · L · 1 Case`, `Bạn nhận ${z.ma} · L · 1 Case · 1 PA`], 'hai lớp');
  }));

  // ---------------------------------------------------------------- hộp Sửa tài khoản (component thật)
  const TK = { id: 5, code: 'NV-5', fullName: 'Người A', email: 'a.pisa@gmail.com', phone: null, title: null, status: 'active', approvalState: 'approved', roles: [{ role: 'consultant', roleName: 'TVV', branchCode: 'MB', branchName: 'Monbay' }, { role: 'teacher', roleName: 'GV', branchCode: 'MB', branchName: 'Monbay' }], skills: ['reading'], extra: [], extraEmails: [] };
  const CN = [{ code: 'MB', name: 'Monbay' }, { code: 'CP', name: 'Cẩm Phả' }];
  /** Đợt 77e: bớt vai thì hỏi `/chuyen-nguoi/:id/xem`, người đó đang giữ gì thì mở hộp chuyển. */
  const XEM = { id: 5, ten: 'Người A', vai: ['TVV'], chiNhanh: ['Monbay'], chan: null, lopHv: [{ id: 1, code: 'MB FT 1', em: [{ id: 11, ten: 'HV 1', cn: 1 }, { id: 12, ten: 'HV 2', cn: 1 }] }], tvv: [{ id: 8, ten: 'TVV C', cn: [1], hv: 3 }], lopGv: [], gv: [], nguoi: [],
    viec: { ds: [{ nhan: 'Trao đổi với PH', so: 3, tre: 0, cho: ['h:11'], san: 'Lead B' }], casePa: [], theoHv: [[11, 3]] }, seGiao: [] };
  const KHONG = { ...XEM, lopHv: [], viec: { ds: [], casePa: [], theoHv: [] } };
  /** Nút lưu của hộp chuyển khoá 5 giây: đẩy đồng hồ qua mốc rồi bấm. */
  const bamLuuHop = async (g: any) => { const that = Date.now; Date.now = () => that() + 6000; try { await g.yen(260); } finally { Date.now = that; } await g.phat(g.go1('.nut-khoa-giay'), 'click'); await g.yen(20); };
  const moHop = async (api: (m: string, u: string, b: any, lan: number) => any) => {
    const gui: [string, string, any][] = []; let xong = 0;
    const g = await moDomGia(`export { AccountDialog } from './modules/platform/AccountsAdmin.tsx';`, { api: (m, u, b) => { if (m === 'GET') return []; gui.push([m, u, b]); return api(m, u, b, gui.filter((x) => x[1] === u).length); } });
    await g.ve('AccountDialog', { account: TK, branches: CN, onClose: () => {}, onDone: () => { xong++; } });
    return { ...g, gui, duong: () => gui.map((x) => x[1].split('/').pop()), xong: () => xong };
  };
  await checkAsync('71k-10 · L2-L04, K10-L03, Đợt 77e: hộp Sửa gỡ vai TVV: mở hộp chuyển HV, việc, chưa lưu; lưu ở hộp mới lưu, có Hoàn tác vai; đóng hộp thì chưa lưu, lựa chọn còn', async () => {
    const g = await moHop((_m, u) => (u.endsWith('/xem') ? XEM : u.endsWith('/roles') ? { ok: true, nhatKyId: 77, chuyen: { soCase: 0, soPa: 0, soTinHieu: 0, soXuLy: 0, soBaoPh: 3, ds: [] } } : { ok: true, traLai: 3, giu: 0 }));
    await g.bam('Gỡ', 0); await g.bam('Lưu'); await g.yen(20);
    assert(g.chu().includes('MB FT 1') && g.chu().includes('Lead B') && g.xong() === 0, `hộp chưa hiện: ${g.chu().slice(-500)}`); bang([g.duong(), g.gui[0][2].cua], [['xem'], 'vai'], 'chưa lưu');
    await g.phat(g.go1('.nut-khoa-giay'), 'click'); bang(g.duong(), ['xem'], 'nút còn khoá');
    await bamLuuHop(g);
    bang([g.duong(), g.gui[1][2].chia, g.gui[1][2].baoDoi], [['xem', 'roles'], { hv: [], phan: [], viec: null, xem: { hv: [11, 12], phan: [] } }, true], 'gửi'); assert(g.xong() === 1 && g.chu().includes('Đã đổi vai Người A'), `chưa lưu: ${g.chu().slice(-300)}`);
    await g.bam('Hoàn tác (10)'); await g.yen(20);
    assert(g.gui.at(-1)![1].endsWith('/roles/hoan-tac') && g.gui.at(-1)![2].nhatKyId === 77, `Hoàn tác gọi ${JSON.stringify(g.gui.at(-1))}`);
    const h = await moHop(() => XEM); await h.bam('Gỡ', 0); await h.bam('Lưu'); await h.yen(20); await h.bam('Đóng', h.tim('button', 'Đóng').length - 1); await h.yen(20);
    assert(!h.chu().includes('MB FT 1') && h.tim('button', 'Gỡ').length === 1 && h.xong() === 0, `đóng hộp: ${h.chu().slice(-300)}`); await h.bam('Lưu'); await h.yen(20); bang(h.duong(), ['xem', 'xem'], 'hỏi lại');
  });
  await checkAsync('71k-17 · rà 6: ô Vai trò tại dòng: đóng hộp chuyển thì ô hiện lại với lựa chọn cũ; bỏ thay đổi rồi gỡ lại thì phải hỏi lại', async () => {
    const g = await moDomGia(`export { OVaiTaiDong } from './modules/platform/SuaTaiDong.tsx';`, { api: () => XEM });
    await g.ve('OVaiTaiDong', { u: TK, branches: CN, laMinh: false, mat: 'Vai', onDaLuu: () => {} });
    const go = async () => { await g.bam('Vai✎'); await g.bam('Gỡ', 0); };
    await go(); await g.bam('Lưu'); await g.yen(20); assert(g.chu().includes('Lead B') && !g.tim('button', 'Gỡ').length, `dựng: hộp chưa hiện ${g.chu().slice(-300)}`);
    await g.bam('Đóng'); await g.yen(20); assert(!g.chu().includes('Lead B') && g.tim('button', 'Gỡ').length === 1, `ô chưa hiện lại: ${g.chu().slice(-300)}`);
    await g.bam('Huỷ thay đổi'); await g.bam('Bỏ thay đổi'); await go();
    assert(!g.chu().includes('Lead B'), `hộp cũ còn: ${g.chu().slice(-300)}`);
  });
  await checkAsync('71k-11 · K10-L02: lưu nửa chừng: nói rõ đã lưu gì, chưa lưu gì, tải lại bảng; Lưu lần nữa chỉ gửi phần chưa lưu; không giữ gì thì không mở hộp chuyển', async () => {
    const g = await moHop((_m, u, _b, lan) => (u.endsWith('/xem') ? KHONG : u.endsWith('/roles') ? { ok: true, nhatKyId: 9 } : u.endsWith('/skills') && lan === 1 ? { ma: 500, than: { error: 'Máy chủ hỏng' } } : { ok: true }));
    await g.bam('Gỡ', 0);
    await g.bam('L'); await g.bam('Lưu'); await g.yen(20);
    bang([g.duong(), g.xong()], [['xem', 'roles', 'skills'], 0], 'lần một'); assert(g.chu().includes('Đã lưu vai, chưa lưu kỹ năng') && g.chu().includes('Máy chủ hỏng'), `câu báo: ${g.chu().slice(-300)}`);
    await g.bam('Lưu'); await g.yen(20);
    bang([g.duong(), g.xong()], [['xem', 'roles', 'skills', 'skills'], 1], 'lần hai');
  });
}
