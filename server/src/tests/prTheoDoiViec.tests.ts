/**
 * PHÉP KIỂM PR Theo dõi việc (PTA 02/12, kiểu #2432): người theo dõi + Nhật ký cho việc chấm (`cham`), Báo cáo PH (`bc_ph`), Case (`case`).
 *  · Người giữ việc / Head thêm, bỏ người khác; GV không giữ việc 403; Head chi nhánh khác 403; người theo dõi tự bỏ mình.
 *  · Chấm / Báo cáo PH: bảng phụ `viec_khoa` chỉ có dòng khi có người theo dõi (đọc không tạo dòng).
 *  · Đọc MỘT câu sau câu kiểm việc; `/my-work` không đổi số câu. Mọi ghi trong giao dịch huỷ.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrTheoDoiViecTests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  const td: any = await import('../worklist/theoDoiViec.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const giaoViec: any = await import('../worklist/giaoViec.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, soCauSql, trongBoNho } = await import('../platform/nguCanhRequest.ts');
  const dem = <T>(fn: () => T): { x: T; n: number } => { xoaNho(); const s0 = soCauSql(); const x = trongBoNho(fn); return { x, n: soCauSql() - s0 }; };
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown) => { try { fn(); return 200; } catch (e: any) { return e?.status ?? 500; } };
  console.log('\nPR Theo dõi việc · chấm / Báo cáo PH / Case: người theo dõi + Nhật ký');

  xoaNho();
  const dong = (mw.myWork(P.coreTeacher, {}).dong as any[]).flatMap((x) => [x, ...(x.con ?? [])]);
  const kCham = dong.find((x) => /^score:\d+\|[a-z0-9_]+\|p\d+\|u\d+$/.test(x.key) && x.ownerId === P.coreTeacher.userId && x.classCode === 'MB FT 101')?.key as string;
  /* TDV-4: việc chấm còn hạn (tab) — kCham seed quá hạn > 30 ngày (N81: rời tab). */
  const kChamMo = dong.find((x) => /^score:\d+\|[a-z0-9_]+\|p\d+\|u\d+$/.test(x.key) && x.ownerId === P.coreTeacher.userId && x.urgency !== 'overdue')?.key as string;
  const kBc = dong.find((x) => x.group === 'bao_cao_ph' && String(x.key).startsWith(`bc-ph:${P.coreTeacher.userId}:`))?.key as string;
  const caseId = (conn.prepare(`SELECT sc.id FROM sos_cases sc JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active'
      JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101' ORDER BY sc.id LIMIT 1`).get() as any)?.id as number;
  const ai = P.lrTeacher.userId;

  check('TDV-1 · chấm: người giữ việc thêm / bỏ (Nhật ký có tên), GV không giữ việc 403, Head chi nhánh khác 403, Head lớp thêm được; người theo dõi tự bỏ', () => thu(() => {
    assert(kCham, 'seed: cần việc chấm MB FT 101 của GVCN');
    const truoc = td.docTheoDoiViec(P.coreTeacher, 'cham', kCham);
    assert(truoc.coTheSua && truoc.theoDoi.length === 0, JSON.stringify(truoc));
    assert(!conn.prepare(`SELECT 1 FROM viec_khoa WHERE loai = 'cham' AND khoa = ?`).get(kCham), 'đọc đã tạo dòng viec_khoa');
    assert(ma(() => td.themTheoDoiViec(P.subjectTeacher, 'cham', kCham, { userIds: [ai] })) === 403, 'GV không giữ việc thêm được người theo dõi');
    assert(ma(() => td.themTheoDoiViec(P.cpManager, 'cham', kCham, { userIds: [ai] })) === 403, 'Head chi nhánh khác thêm được');
    const c = td.themTheoDoiViec(P.coreTeacher, 'cham', kCham, { userIds: [ai] });
    assert(c.theoDoi.some((x: any) => x.id === ai && x.ten), `theoDoi: ${JSON.stringify(c.theoDoi)}`);
    const l = c.lichSu.find((x: any) => x.truong === 'theo_doi' && x.moi === String(ai));
    assert(l && l.ten && l.nguoi, `Nhật ký: ${JSON.stringify(c.lichSu)}`);
    assert(td.themTheoDoiViec(P.mbManager, 'cham', kCham, { userIds: [P.subjectTeacher.userId] }).theoDoi.length === 2, 'Head lớp không thêm được');
    assert(ma(() => td.boTheoDoiViec(P.subjectTeacher, 'cham', kCham, ai)) === 403, 'người theo dõi bỏ được người khác');
    const sau = td.boTheoDoiViec(P.lrTeacher, 'cham', kCham, ai);
    assert(!sau.theoDoi.some((x: any) => x.id === ai) && sau.lichSu.some((x: any) => x.truong === 'theo_doi' && x.cu === String(ai)), 'tự bỏ không ghi');
    assert(ma(() => td.docTheoDoiViec(P.coreTeacher, 'cham', 'score:abc')) === 400 && ma(() => td.docTheoDoiViec(P.coreTeacher, 'xyz', kCham)) === 400, 'khoá / loại sai không 400');
  }));

  check('TDV-2 · Báo cáo PH + Case: người giữ phần / Head thêm; GV khác 403; Case: người sửa Case thêm, Head chi nhánh khác không xem', () => thu(() => {
    if (kBc) {
      assert(ma(() => td.themTheoDoiViec(P.subjectTeacher, 'bc_ph', kBc, { userIds: [ai] })) === 403, 'GV không giữ phần thêm được (Báo cáo PH)');
      assert(td.themTheoDoiViec(P.coreTeacher, 'bc_ph', kBc, { userIds: [ai] }).theoDoi.some((x: any) => x.id === ai), 'người giữ phần không thêm được');
      assert(td.themTheoDoiViec(P.mbManager, 'bc_ph', kBc, { userIds: [P.subjectTeacher.userId] }).theoDoi.length === 2, 'Head không thêm được (Báo cáo PH)');
    } else console.log('    (seed không có việc Báo cáo PH của GVCN MB FT 101 — bỏ phần BC)');
    assert(caseId, 'seed: cần Case mở của MB FT 101');
    assert(ma(() => td.docTheoDoiViec(P.cpManager, 'case', String(caseId))) === 403, 'Head chi nhánh khác đọc được người theo dõi Case');
    /* PR ① (N167): GVCN lớp (ai) theo dõi Case MẶC ĐỊNH — không dòng; thêm lại là thừa; tự bỏ / tự thêm lại = lịch sử theo id Case. */
    const k = String(caseId);
    assert(td.docTheoDoiViec(P.mbManager, 'case', k).theoDoi.some((x: any) => x.id === ai && x.nguon === 'mac_dinh'), 'GVCN không theo dõi Case mặc định');
    assert(td.themTheoDoiViec(P.mbManager, 'case', k, { userIds: [ai] }).lichSu.length === 0, 'thêm người đang theo dõi mặc định ghi lịch sử thừa');
    const bo = td.boTheoDoiViec(P.lrTeacher, 'case', k, ai);
    assert(!bo.theoDoi.some((x: any) => x.id === ai) && bo.lichSu.length === 1, `tự bỏ mặc định: ${JSON.stringify(bo)}`);
    const lai = td.themTheoDoiViec(P.lrTeacher, 'case', k, { userIds: [ai] });
    assert(lai.theoDoi.some((x: any) => x.id === ai) && lai.lichSu.length === 2, `tự thêm lại: ${JSON.stringify(lai)}`);
    assert(!conn.prepare(`SELECT 1 FROM viec_theo_doi WHERE loai = 'case' AND ref_id = ?`).get(caseId)
      && (conn.prepare(`SELECT COUNT(*) AS n FROM viec_giao_lan WHERE loai = 'case' AND ref_id = ?`).get(caseId) as any).n === 2, 'Case: người mặc định thêm dòng / lịch sử không theo id Case');
  }));

  check('TDV-3 · số câu: đọc 1 câu + kiểm việc; thêm có trần; /my-work không đổi số câu khi có người theo dõi', () => thu(() => {
    const doc = dem(() => td.docTheoDoiViec(P.coreTeacher, 'cham', kCham));
    const them = dem(() => td.themTheoDoiViec(P.coreTeacher, 'cham', kCham, { userIds: [ai] }));
    xoaNho(); const a = dem(() => mw.myWork(P.coreTeacher, {}));
    td.themTheoDoiViec(P.coreTeacher, 'cham', kCham, { userIds: [P.subjectTeacher.userId] });
    xoaNho(); const b = dem(() => mw.myWork(P.coreTeacher, {}));
    console.log(`    đọc ${doc.n} câu · thêm ${them.n} · /my-work ${a.n} → ${b.n}`);
    assert(doc.n <= TRAN.doc && them.n <= TRAN.them, `vượt trần: đọc ${doc.n}/${TRAN.doc} · thêm ${them.n}/${TRAN.them}`);
    assert(b.n <= a.n, `/my-work tăng câu: ${a.n} → ${b.n}`);
  }));

  check('TDV-4 · tab Đang theo dõi: người theo dõi thấy việc chấm (kèm dòng Công việc cùng khoá) / Báo cáo PH / Case; người giữ việc không thấy lại; câu riêng — mọi câu ≤ 20 vế UNION, trần câu', () => thu(() => {
    const gv: any = td; const giao = giaoViec, ng = P.subjectTeacher;   // người theo dõi KHÁC người giữ (lrTeacher seed = GVCN = người giữ)
    assert(kChamMo, 'seed: cần việc chấm còn hạn của GVCN');
    for (const k of [kCham, kChamMo]) td.themTheoDoiViec(P.coreTeacher, 'cham', k, { userIds: [ng.userId] });
    td.themTheoDoiViec(P.mbManager, 'cham', kChamMo, { userIds: [P.coreTeacher.userId] });   // người giữ tự theo dõi việc mình → vẫn chỉ ở "Của tôi"
    if (kBc) td.themTheoDoiViec(P.coreTeacher, 'bc_ph', kBc, { userIds: [ng.userId] });
    td.themTheoDoiViec(P.mbManager, 'case', String(caseId), { userIds: [ng.userId] });
    /* Bắt mọi câu SQL (prepare vá ở db.ts luôn đi qua prototype) — đếm vế UNION từng câu như PR-DEPLOY (3b). */
    const proto = Object.getPrototypeOf(conn), goc = proto.prepare, cau: { f: string; sql: string }[] = [];
    let f = '';
    proto.prepare = function (this: unknown, sql: string) { cau.push({ f, sql }); return goc.call(this, sql); };
    let r: any[] = [], n = 0;
    try {
      f = 'chinh'; xoaNho(); giao.viecTheoDoi(ng); tuyen.theoDoiTuyen(ng);
      f = 'rieng'; ({ x: r, n } = dem(() => gv.nhomTheoDoiViec(ng)));
    } finally { proto.prepare = goc; }
    const ve = (k: string) => Math.max(0, ...cau.filter((c) => c.f === k).map((c) => (c.sql.replace(/'(?:[^']|'')*'/g, "''").match(/\bUNION\b/gi) ?? []).length + 1));
    console.log(`    tab: ${n} câu · vế UNION lớn nhất: câu chính + tuyến ${ve('chinh')} · câu riêng ${ve('rieng')}`);
    assert(ve('chinh') <= 20 && ve('rieng') <= 20, `vượt 20 vế UNION: chính ${ve('chinh')} · riêng ${ve('rieng')}`);
    assert(n <= TRAN.tab, `tab vượt trần câu: ${n}/${TRAN.tab}`);
    const tim = (l: string, k: string) => r.find((g) => g.loai === l)?.mo.find((d: any) => d.khoa === k);
    const c = tim('cham', kChamMo);
    assert(!tim('cham', kCham), 'N81: việc chấm quá hạn > 30 ngày vẫn ở tab');
    assert(c && c.viec?.key === kChamMo && c.viec.mine === false && c.phuTrach, `chấm: ${JSON.stringify(r)}`);
    if (kBc) assert(tim('bc_ph', kBc)?.classCode, `Báo cáo PH: ${JSON.stringify(r)}`);
    const chu = (conn.prepare('SELECT owner_user_id AS u FROM sos_cases WHERE id = ?').get(caseId) as any)?.u;
    if (chu !== ng.userId) assert(tim('case', String(caseId))?.studentName, `Case: ${JSON.stringify(r)}`);
    assert(!gv.nhomTheoDoiViec(P.coreTeacher).some((g: any) => g.loai === 'cham' && g.mo.some((d: any) => d.khoa === kChamMo)), 'người giữ việc thấy việc mình ở Đang theo dõi');
  }));

  check('TDV-5 · người được thêm phải XEM được việc (rà PTA #2442): chỉ vai BPXL / GV lớp khác → 400 nêu tên; tab + đọc lọc lại theo quyền xem (quyền đổi sau khi thêm)', () => thu(() => {
    const bpxl = accounts.createAccount(P.admin, { email: `tdv.bpxl${accounts.EMAIL_SUFFIX}`, password: 'matkhau-tdv-bpxl', fullName: 'Thử TDV BPXL', roles: [{ role: 'scheduler', branches: ['MB'] }] }).userId as number;
    /* GV chi nhánh MB KHÔNG có phân công nào ở MB FT 101 (GV chỉ xem lớp mình dạy) — qua `kiemNguoiNhanLo`, không qua quyền xem. */
    const idNgoai = (conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
        WHERE r.key = 'teacher' AND ur.status = 'active' AND b.code = 'MB' AND ur.user_id NOT IN (SELECT ta.user_id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE c.code = 'MB FT 101')
          AND NOT EXISTS (SELECT 1 FROM user_roles x JOIN roles y ON y.id = x.role_id WHERE x.user_id = ur.user_id AND y.key != 'teacher') ORDER BY ur.user_id LIMIT 1`).get() as any)?.id;
    assert(idNgoai, 'seed: cần GV MB không dạy MB FT 101');
    const ngoai = loadPrincipal(idNgoai);
    const loiCua = (fn: () => unknown) => { try { fn(); return null; } catch (e: any) { return { st: e?.status, msg: String(e?.message ?? '') }; } };
    for (const [loai, k] of [['cham', kChamMo], ['case', String(caseId)], ...(kBc ? [['bc_ph', kBc]] : [])] as [string, string][]) {
      const nguoiThem = loai === 'case' ? P.mbManager : P.coreTeacher;
      const e1 = loiCua(() => td.themTheoDoiViec(nguoiThem, loai, k, { userIds: [bpxl] }));
      assert(e1?.st === 400, `${loai}: thêm BPXL không 400: ${JSON.stringify(e1)}`);
      const e2 = loiCua(() => td.themTheoDoiViec(nguoiThem, loai, k, { userIds: [ngoai.userId] }));
      assert(e2?.st === 400 && e2.msg.includes(ngoai.fullName), `${loai}: thêm GV lớp khác không 400 nêu tên: ${JSON.stringify(e2)}`);
    }
    /* Dòng có sẵn (thêm khi còn quyền) của người nay không xem được → tab không hiện, đọc 403. */
    td.themTheoDoiViec(P.coreTeacher, 'cham', kChamMo, { userIds: [P.subjectTeacher.userId] });
    const id = (conn.prepare(`SELECT id FROM viec_khoa WHERE loai = 'cham' AND khoa = ?`).get(kChamMo) as any).id;
    const luc = new Date().toISOString();
    conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('cham', ?, ?, 'tay', ?, ?)`).run(id, ngoai.userId, P.coreTeacher.userId, luc);
    conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('case', ?, ?, 'tay', ?, ?)`).run(caseId, ngoai.userId, P.mbManager.userId, luc);
    xoaNho();
    /* GV `ngoai` vẫn theo dõi mặc định Case lớp mình dạy (PR ①) — chỉ kiểm việc của MB FT 101 không lộ. */
    const r = td.nhomTheoDoiViec(ngoai), lo = r.flatMap((g: any) => g.mo.concat(g.vuaXong)).filter((d: any) => d.khoa === kChamMo || d.khoa === String(caseId));
    assert(!lo.length, `tab lộ việc người xem không xem được: ${JSON.stringify(lo)}`);
    assert(ma(() => td.docTheoDoiViec(ngoai, 'cham', kChamMo)) === 403, 'GV lớp khác đọc được người theo dõi việc chấm');
  }));

  const meeting: any = await import('../worklist/meeting.ts');
  check('TDV-6 · PR ① (bảng 8.1): việc Giao GV theo lớp (teacher_task) vào tab Đang theo dõi của người theo dõi', () => thu(() => {
    const lop = (conn.prepare(`SELECT id FROM classes WHERE code = 'MB FT 101'`).get() as any).id;
    const ng = P.subjectTeacher;
    const v = meeting.createTask(P.mbManager, { kind: 'teacher_task', classId: lop, topic: 'listening', title: 'TDV-6 giao GV theo lớp', assigneeUserId: P.coreTeacher.userId, followerIds: [ng.userId] });
    const id = Number(v?.id ?? v?.taskId ?? (conn.prepare(`SELECT id FROM tasks WHERE title = 'TDV-6 giao GV theo lớp'`).get() as any)?.id);
    assert(conn.prepare(`SELECT 1 FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ? AND user_id = ?`).get(id, ng.userId), 'seed: người theo dõi chưa lưu');
    xoaNho();
    const g = giaoViec.viecTheoDoi(ng).nhom.find((x: any) => x.loai === 'van_hanh');
    assert(g?.mo.some((d: any) => d.refId === id), `tab thiếu việc Giao GV theo lớp: ${JSON.stringify(g ?? null)}`);
  }));

  const tdm: any = await import('../worklist/theoDoiMacDinh.ts');
  check('TDV-7 · PR ① (PTA 08/12): việc con lẻ ĐỨNG MỘT MÌNH (Trao đổi với PH không gắn SOS / tuyến) — GVBM lớp em theo dõi mặc định khi đọc (panel + tab), không dòng; nhận chuông đổi hạn; bỏ = lịch sử, rời tab; Trao đổi với PH của SOS không tính (thấy qua việc chính SOS)', () => thu(() => {
    const lop = (conn.prepare(`SELECT id FROM classes WHERE code = 'MB FT 101'`).get() as any).id;
    const em = (conn.prepare(`SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY id LIMIT 1`).get(lop) as any).id;
    const gvbm = (tdm.gvCuaLop([lop]) as number[]).find((u) => u !== tdm.gvcnCuaLop(lop));
    assert(gvbm, 'seed: MB FT 101 không có GVBM');
    const gv = loadPrincipal(gvbm!);
    const now = new Date().toISOString();
    /* Việc lẻ thật đứng một mình = Trao đổi với PH · Tình hình học tập (tinh_hinh_id, liên kết mềm); không nguồn nào thì máy chủ coi là đề xuất đã rút. */
    const le = Number(conn.prepare(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, tinh_hinh_id) VALUES (?, 'TDV-7 lẻ', ?, 'mo', ?, 9000007)`).run(em, now.slice(0, 10), now).lastInsertRowid);
    assert(giaoViec.nhomViecLe('bao_ph', {}, false) === 'hv' && giaoViec.nhomViecLe('tra_lai', {}, false) === 'vi_pham' && giaoViec.nhomViecLe('nhan_tin', {}, false) === 'ban_giao', 'nhóm việc lẻ đứng một mình sai');
    assert(giaoViec.nhomViecLe('phoi_hop', {}, false) === null && giaoViec.nhomViecLe('bao_ph', { lenh_chuyen_id: 1 }, true) === null && giaoViec.nhomViecLe('nhan_tin', {}, true) === null, 'việc trong việc chính vẫn tính mặc định');
    const k = giaoViec.xemGiaoViec(gv, 'bao_ph', le);
    assert(k.theoDoi.some((x: any) => x.id === gvbm && x.nguon === 'mac_dinh') && k.toiTheoDoi, `panel thiếu GVBM mặc định: ${JSON.stringify(k.theoDoi)}`);
    assert(!conn.prepare(`SELECT 1 FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ?`).get(le), 'mặc định đã ghi dòng viec_theo_doi');
    xoaNho();
    assert(giaoViec.viecTheoDoi(gv).nhom.find((x: any) => x.loai === 'bao_ph')?.mo.some((d: any) => d.refId === le), 'tab GVBM thiếu việc lẻ đứng một mình');
    giaoViec.suaHan(P.mbManager, 'bao_ph', le, { han: new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10), hanCu: null });
    assert(conn.prepare(`SELECT 1 FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`).get(gvbm, `gv:bao_ph:${le}:han:%`), 'người theo dõi mặc định không nhận chuông đổi hạn');
    giaoViec.boTheoDoi(gv, 'bao_ph', le, gvbm);
    xoaNho();
    assert(!giaoViec.xemGiaoViec(gv, 'bao_ph', le).theoDoi.some((x: any) => x.id === gvbm), 'bỏ theo dõi mặc định vẫn còn ở panel');
    assert(!giaoViec.viecTheoDoi(gv).nhom.find((x: any) => x.loai === 'bao_ph')?.mo.some((d: any) => d.refId === le), 'bỏ theo dõi mặc định vẫn còn ở tab');
    const ph = conn.prepare(`SELECT x.id, x.student_id FROM sos_coordination_actions x JOIN enrollments e ON e.student_id = x.student_id AND e.status = 'active' AND e.class_id = ? WHERE NOT EXISTS (SELECT 1 FROM viec_bao_ph b WHERE b.phoi_hop_id = x.id) ORDER BY x.id LIMIT 1`).get(lop) as any;
    if (ph) {
      const sos = Number(conn.prepare(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, phoi_hop_id) VALUES (?, 'TDV-7 SOS', ?, 'mo', ?, ?)`).run(ph.student_id, now.slice(0, 10), now, ph.id).lastInsertRowid);
      assert(!giaoViec.xemGiaoViec(P.mbManager, 'bao_ph', sos).theoDoi.some((x: any) => x.nguon === 'mac_dinh'), 'Trao đổi với PH của SOS vẫn tính mặc định riêng');
    }
  }));
}
/** Trần câu = đo + đệm (02/12): đọc = kiểm lớp / quyền + 1 câu đọc · thêm = kiểm + người nhận + ghi + đọc lại · tab = 1 câu + ngữ cảnh Case (1 câu) + mỗi người giữ (nạp vai + lượt + Báo cáo PH; đo 23) · thêm +1 câu / người được thêm (nạp vai kiểm quyền xem; đo 9). */
const TRAN = { doc: 4, them: 12, tab: 26 };
