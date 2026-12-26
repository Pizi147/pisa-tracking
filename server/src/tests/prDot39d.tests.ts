import fs from 'node:fs';

/**
 * PHÉP KIỂM ĐỢT 39d (`docs/superpowers/specs/2026-12-26-gop-y-v75/theo-doi.md` T1 + mục 4, N494, N499, N478 câu 20 · 21): người theo dõi hiện đủ ở mọi khung việc.
 * Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrDot39dTests(t: any) {
  const { check, assert, conn, P } = t;
  console.log('\nĐợt 39d · người theo dõi hiện đủ ở mọi khung việc');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const sc: any = await import('../yThuc/sosCha.ts');
  const ty: any = await import('../yThuc/tuyen.ts');
  const mt: any = await import('../worklist/mgmttasks.ts');
  const perms: any = await import('../permissions.ts');
  const thm: any = await import('../yThuc/tinhHinh.ts');
  const bph: any = await import('../yThuc/baoPhTvv.ts');
  const tdv: any = await import('../worklist/theoDoiViec.ts');
  const tl: any = await import('../worklist/tuyenLe.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown) => { try { fn(); return 200; } catch (e: any) { return e?.status ?? 500; } };
  const nguoi = (uid: number) => perms.loadPrincipal(uid);
  /** GV cùng chi nhánh, không phải GVCN / GVBM của MB FT 101. */
  const gvKhac = () => nguoi(one(`SELECT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id AND u.status = 'active' WHERE r.key = 'teacher' AND ur.status = 'active'
    AND ur.branch_id = (SELECT branch_id FROM classes WHERE code = 'MB FT 101') AND ur.user_id NOT IN (SELECT ta.user_id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE c.code = 'MB FT 101') ORDER BY u LIMIT 1`).u);
  const dongTd = () => one('SELECT COUNT(*) AS n FROM viec_theo_doi').n as number;

  /* Lượt SOS của MB FT 101, việc chính chưa Hoàn thành (như `prSosChinh`). */
  const luot = one(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
      JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101'
      LEFT JOIN viec_sos_cha vc ON vc.attempt_id = a.id WHERE vc.xong_luc IS NULL AND COALESCE(a.kind, 'mock') = 'mock' ORDER BY x.attempt_id LIMIT 1`)?.id as number;
  const cha = () => { xoaNho(); return sc.chaCuaLuot([luot], undefined, { boMoTa: true }).get(luot); };
  const nguoiCha = () => { const c = cha(); return [c.phuTrach?.id, ...c.theoDoi.map((x: any) => x.id)].filter(Boolean) as number[]; };
  const conSos = (): [string, number][] => [
    ...all(`SELECT id, kind FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending'`, luot).filter((r) => !d.laViecTvvBaoPh(r.kind)).map((r) => ['phoi_hop', r.id] as [string, number]),
    ...all(`SELECT m.id FROM meeting_phan m JOIN sos_coordination_actions x ON x.id = m.phoi_hop_id WHERE x.attempt_id = ? AND m.trang_thai = 'mo'`, luot).map((r) => ['meeting', r.id] as [string, number]),
    ...all(`SELECT b.id FROM viec_bao_ph b JOIN sos_coordination_actions x ON x.id = b.phoi_hop_id WHERE x.attempt_id = ? AND b.trang_thai = 'mo'`, luot).map((r) => ['bao_ph', r.id] as [string, number]),
  ];

  check('39D-1 · bước SOS: khung hiện đủ người giữ + người theo dõi của việc chính, trừ người đang làm bước; chỉ tên, không ghi dòng, không thêm quyền', thu(() => {
    const n0 = dongTd(), ds = conSos(), can = nguoiCha();
    assert(ds.length > 0 && can.length > 1, `seed: ${JSON.stringify([ds.length, can])}`);
    for (const [loai, id] of ds) {
      const g = gv.xemGiaoViec(P.mbManager, loai, id), lam = new Set(g.phuTrach.map((x: any) => x.id));
      const co = new Map<number, any>(g.theoDoi.map((x: any) => [x.id, x]));
      for (const u of can) assert(lam.has(u) ? !co.has(u) : !!co.get(u)?.ten, `${loai}:${id} người ${u}: ${JSON.stringify(g.theoDoi)}`);
      assert(co.size === g.theoDoi.length, `${loai}:${id} trùng người: ${JSON.stringify(g.theoDoi)}`);
      for (const x of g.theoDoi) if (x.nguon === 'viec_chinh') {
        assert(x.vai === null, `nhãn vai của người từ việc chính: ${JSON.stringify(x)}`);
        const q = nguoi(x.id);
        if (!q.roleKeys.some((k: string) => ['manager', 'branch_director', 'cx', 'system_admin'].includes(k)) && x.id !== cha().phuTrach?.id) {
          assert(ma(() => gv.themTheoDoi(q, loai, id, { userIds: [P.mbManager.userId] })) !== 200, `người ${x.id} hiện nhờ việc chính sửa được theo dõi của bước`);
        }
      }
    }
    assert(dongTd() === n0, 'xem khung không được ghi dòng theo dõi');
  }));

  check('39D-2 · N470: TVV đang giữ một bước vẫn có tên ở việc chính SOS, tự bỏ và Hoàn tác được; Đang theo dõi của TVV không thêm dòng', thu(() => {
    const tvv = one(`SELECT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id AND u.status = 'active'
      WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY u LIMIT 1`, cha().branchId).u as number;
    chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', tvv, cha().studentId);
    chay(`UPDATE sos_coordination_actions SET phu_trach_id = ? WHERE id = (SELECT MIN(id) FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending')`, tvv, luot);
    chay(`DELETE FROM viec_theo_doi WHERE loai = 'sos' AND ref_id = ? AND user_id = ?`, luot, tvv);
    assert(cha().theoDoi.some((x: any) => x.id === tvv && x.vai === 'tvv' && x.ten), `việc chính thiếu TVV: ${JSON.stringify(cha().theoDoi)}`);
    const co = () => { xoaNho(); return ty.theoDoiTuyen(nguoi(tvv)).tuyen.some((x: any) => x.loai === 'phoi_hop' && x.khoa === String(luot)); };
    assert(!co(), 'TVV đang giữ một bước mà Đang theo dõi thêm dòng');
    sc.boTheoDoiCha(nguoi(tvv), luot, tvv);
    assert(!cha().theoDoi.some((x: any) => x.id === tvv), 'TVV tự bỏ mà vẫn hiện');
    sc.themTheoDoiCha(nguoi(tvv), luot, { userIds: [tvv] });
    assert(cha().theoDoi.some((x: any) => x.id === tvv), 'Hoàn tác không thêm lại');
    assert(!co(), 'Hoàn tác làm Đang theo dõi thêm dòng');
  }));

  check('39D-3 · việc con tay (của việc tay, của SOS): khung hiện người giữ + người theo dõi việc chính; việc chính tự giao (N226 ④) không lộ người', thu(() => {
    const [a, c] = [P.coreTeacher, P.subjectTeacher], b = gvKhac();
    const goc = mt.createMgmtTask(P.mbManager, { title: 'Việc chính 39d', assigneeUserId: a.userId, theoDoiIds: [c.userId], due: t.TODAY, idempotencyKey: '39d-goc' });
    const con = mt.createMgmtTask(P.mbManager, { title: 'Việc con 39d', parentTaskId: goc.id, assigneeUserId: b.userId, due: t.TODAY, idempotencyKey: '39d-con' });
    const td = (id: number) => { xoaNho(); return mt.mgmtTaskDetail(P.mbManager, id).theoDoi as any[]; };
    for (const u of [a.userId, c.userId]) assert(td(con.id).some((x) => x.id === u && x.nguon === 'viec_chinh' && x.ten && x.vai === null), `thiếu người ${u}: ${JSON.stringify(td(con.id))}`);
    assert(!td(con.id).some((x) => x.id === b.userId), 'người đang làm việc con theo dõi việc của mình');
    assert(new Set(td(con.id).map((x) => x.id)).size === td(con.id).length, 'trùng người');
    assert(ma(() => mt.editMgmtTask(c, con.id, { title: 'Đổi' })) === 403, 'người theo dõi việc chính sửa được việc con');
    const rieng = mt.createMgmtTask(a, { title: 'Việc riêng 39d', assigneeUserId: a.userId, theoDoiIds: [c.userId], due: t.TODAY, idempotencyKey: '39d-rieng' });
    const conR = mt.createMgmtTask(a, { title: 'Con việc riêng 39d', parentTaskId: rieng.id, assigneeUserId: b.userId, due: t.TODAY, idempotencyKey: '39d-rieng-con' });
    assert(!td(conR.id).some((x) => x.id === c.userId), `lộ người theo dõi việc riêng: ${JSON.stringify(td(conR.id))}`);
    const s = mt.createMgmtTask(P.mbManager, { title: 'Con SOS 39d', chaLoai: 'sos', chaId: luot, assigneeUserId: b.userId, due: t.TODAY, idempotencyKey: '39d-sos' });
    for (const u of nguoiCha()) assert(u === b.userId || td(s.id).some((x) => x.id === u), `việc con tay của SOS thiếu ${u}`);
  }));

  check('39D-4 · Case của SOS: ô Theo dõi có người của việc chính, chỉ tên, trừ người giữ Case; không ghi dòng (N204 ②), Đang theo dõi không thêm Case', thu(() => {
    const c = one(`SELECT id, owner_user_id AS giu FROM sos_cases WHERE attempt_id = ? AND tam = 0 AND status != 'done' AND owner_user_id IS NOT NULL ORDER BY id LIMIT 1`, luot);
    assert(c, 'seed: lượt cần một Case đang mở');
    const n0 = dongTd(), g = tdv.docTheoDoiViec(P.mbManager, 'case', String(c.id));
    const co = new Map<number, any>(g.theoDoi.map((x: any) => [x.id, x]));
    assert(!co.has(c.giu), 'người giữ Case theo dõi Case của mình');
    for (const u of nguoiCha()) assert(u === c.giu || (co.get(u)?.ten && co.get(u).nguon === 'viec_chinh' && !co.get(u).vai) || one(`SELECT 1 AS x FROM case_interventions WHERE case_id = ? AND performer_user_id = ?`, c.id, u), `Case thiếu ${u}: ${JSON.stringify(g.theoDoi)}`);
    assert(dongTd() === n0, 'đọc Case ghi dòng theo dõi');
    xoaNho();
    assert(!tdv.nhomTheoDoiViec(P.mbManager).some((x: any) => x.loai === 'case' && [...x.mo, ...x.vuaXong].some((y: any) => String(y.khoa ?? y.refId) === String(c.id))), 'Đang theo dõi thêm dòng Case');
  }));

  const tin = (n0: number) => all(`SELECT user_id AS u, title, body, duong, dedup_key AS k FROM notifications WHERE id > ? ORDER BY id`, n0);
  const maxTin = () => (one('SELECT COALESCE(MAX(id), 0) AS n FROM notifications').n as number);
  check('39D-7 · N499 ⑩: bước SOS có kết quả → mỗi người giữ / theo dõi việc chính MỘT tin mở việc chính, không kèm nội dung; trừ người làm, người đã tự bỏ ở bước hoặc ở việc chính; bấm lại không thêm tin', thu(() => {
    const [loai, id] = conSos().find(([l]) => l === 'meeting' || l === 'bao_ph')!, v = gv.docViec(loai, id), c = cha();
    const boiCn = P.admin.userId, [boCon, boChinh] = c.theoDoi.map((x: any) => x.id) as number[];
    assert(boChinh, `seed: cần hai người theo dõi việc chính: ${JSON.stringify(c.theoDoi)}`);
    chay('DELETE FROM viec_theo_doi WHERE loai = ? AND ref_id = ? AND user_id = ?', loai, id, boCon);
    chay(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, boi, luc) VALUES (?, ?, 'theo_doi', ?, ?, '2026-01-01T00:00:00.000Z')`, loai, id, String(boCon), boCon);
    sc.boTheoDoiCha(nguoi(boChinh), luot, boChinh);
    const them = gvKhac().userId;
    sc.themTheoDoiCha(P.admin, luot, { userIds: [them] });
    const n0 = maxTin();
    const bao = () => { xoaNho(); return gv.baoTheoDoi(loai, id, boiCn, { suKien: 'ket_qua', tieuDe: v.tieuDe, chiTiet: 'NỘI DUNG KÍN', khoa: '39d', studentId: v.studentId }); };
    bao(); bao();
    const ds = tin(n0), cua = (u: number) => ds.filter((x) => x.u === u);
    for (const u of new Set(nguoiCha())) assert(cua(u).length === (u === boiCn || u === boCon ? 0 : 1), `người ${u}: ${cua(u).length} tin: ${JSON.stringify(ds)}`);
    assert(cua(boCon).length === 0 && cua(boChinh).length === 0, `người đã tự bỏ vẫn nhận: ${JSON.stringify(ds)}`);
    const x = cua(them)[0];
    assert(x && x.duong === `/cong-viec?viec=sos_cha:${luot}` && x.body === null, `tin của người theo dõi việc chính: ${JSON.stringify(x)}`);
    const n1 = maxTin();
    xoaNho(); gv.baoTheoDoi(loai, id, boiCn, { suKien: 'han', tieuDe: v.tieuDe, khoa: '39d-han', studentId: v.studentId });
    assert(!tin(n1).some((y) => y.u === them), 'đổi hạn việc con cũng báo người theo dõi việc chính');
  }));

  check('39D-8 · N499 ⑩: việc con tay xong → người theo dõi việc chính một tin; việc con CUỐI xong làm việc chính tự xong → chỉ một tin Xong của việc chính', thu(() => {
    const [a, c] = [P.coreTeacher, P.subjectTeacher], b = gvKhac();
    const goc = mt.createMgmtTask(P.mbManager, { title: 'Chính 39d8', assigneeUserId: a.userId, theoDoiIds: [c.userId], due: t.TODAY, idempotencyKey: '39d8' });
    const con = [1, 2].map((i) => mt.createMgmtTask(P.mbManager, { title: `Con 39d8 ${i}`, parentTaskId: goc.id, assigneeUserId: b.userId, due: t.TODAY, idempotencyKey: `39d8-${i}` }));
    const xong = (id: number) => { const n0 = maxTin(); xoaNho(); mt.updateMgmtTask(b, id, { progress: 'done', note: 'xong nhé' }); return tin(n0); };
    const t1 = xong(con[0].id).filter((x) => x.u === c.userId);
    assert(t1.length === 1 && t1[0].duong.includes(`van_hanh:${goc.id}`) && t1[0].body === null, `việc con đầu xong: ${JSON.stringify(t1)}`);
    const t2 = xong(con[1].id), cua = (u: number) => t2.filter((x) => x.u === u);
    for (const u of [a.userId, c.userId]) assert(cua(u).length === 1 && cua(u)[0].k.startsWith(`gv:van_hanh:${goc.id}:xong:`), `việc con cuối, người ${u}: ${JSON.stringify(cua(u))}`);

  }));

  check('39D-9 · N478 câu 21: "Có kết quả" của Trao đổi với PH, Tình hình học tập, Họp vi phạm tới cả người theo dõi mặc định: mỗi người một tin, mở được việc; trừ người làm và người đã tự bỏ', thu(() => {
    const nay = '2026-01-02T00:00:00.000Z', so = (sql: string, ...a: unknown[]) => Number(chay(sql, ...a).lastInsertRowid);
    const m = one(`SELECT m.id, m.student_id AS sid, s.consultant_user_id AS tvv FROM discipline_measures m JOIN students s ON s.id = m.student_id JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' WHERE s.consultant_user_id IS NOT NULL ORDER BY m.id LIMIT 1`);
    const lop = one(`SELECT class_id AS c FROM enrollments WHERE student_id = ? AND status = 'active'`, m.sid).c as number;
    const cn = one('SELECT branch_id AS b FROM classes WHERE id = ?', lop).b as number;
    const th = so(`INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc, han, trang_thai) VALUES (?, ?, 'tvv_gvcn', '39d hỏi', ?, ?, ?, 'mo')`, m.sid, lop, m.tvv, nay, t.TODAY);
    const gui = so(`INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc, han, trang_thai) VALUES (?, ?, 'gvcn_tvv', '39d báo', ?, ?, ?, 'mo')`, m.sid, lop, P.admin.userId, nay, t.TODAY);
    const ph = so(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, tinh_hinh_id) VALUES (?, '39d lẻ', ?, 'mo', ?, ?)`, m.sid, t.TODAY, nay, gui);
    const hop = so(`INSERT INTO meeting_phan (xu_ly_id, student_id, phan, branch_id, trang_thai, tao_luc) VALUES (?, ?, 'ket_qua', ?, 'mo', ?)`, m.id, m.sid, cn, nay);
    const lam: [string, number, () => unknown][] = [
      ['tinh_hinh', th, () => thm.traLoiTinhHinh(P.admin, th, { traLoi: 'HV học ổn, đã nhắc làm bài' })],
      ['bao_ph', ph, () => bph.ghiKetQuaBaoPh(P.admin, { viecIds: [ph], ketQua: 'da_bao', ghiChu: 'Đã gọi, PH đồng ý' })],
      ['meeting', hop, () => gv.xongPhanMeeting(P.admin, hop, { ngayGio: t.TODAY + 'T09:00', ketQua: 'PH đồng ý phương án mới' })],
    ];
    for (const [loai, id, ghi] of lam) {
      xoaNho();
      const md = gv.xemGiaoViec(P.admin, loai, id).theoDoi.filter((x: any) => x.nguon === 'mac_dinh').map((x: any) => x.id) as number[];
      assert(md.length >= 2, `${loai}: thiếu người theo dõi mặc định: ${JSON.stringify(md)}`);
      const bo = md[0]; gv.boTheoDoi(nguoi(bo), loai, id, bo);
      const n0 = maxTin(); xoaNho(); ghi(); xoaNho();
      const ds = tin(n0);
      for (const u of md) {
        const n = ds.filter((x) => x.u === u).length;
        assert(n === (u === bo || u === P.admin.userId ? 0 : 1), `${loai}: người ${u} nhận ${n} tin: ${JSON.stringify(ds)}`);
        assert(gv.docDuoc(nguoi(u), gv.docViec(loai, id)), `${loai}: người ${u} nhận tin mà không mở được việc`);
      }
    }
  }));

  check('39D-10 · N499: ở việc Vận hành ai cũng tự bỏ theo dõi được (người thêm tay, người mặc định của việc chính tuyến), bỏ rồi không tự vào lại, có Hoàn tác về đúng như cũ; bỏ hộ người khác vẫn đòi quyền', thu(() => {
    const [a, c] = [P.coreTeacher, P.subjectTeacher];
    const viec = mt.createMgmtTask(P.mbManager, { title: 'Tự bỏ 39d', assigneeUserId: a.userId, theoDoiIds: [c.userId], due: t.TODAY, idempotencyKey: '39d-tu-bo' });
    const td = (id: number) => { xoaNho(); return mt.mgmtTaskDetail(P.admin, id).theoDoi as any[]; };
    const n0 = dongTd(), dong = () => one(`SELECT nguon, them_boi, luc FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ? AND user_id = ?`, viec.id, c.userId), cu = dong();
    assert(ma(() => mt.tuTheoDoi(P.lrTeacher, viec.id, true)) === 403, 'chưa từng theo dõi mà tự thêm mình được');
    const la = gvKhac();
    assert(ma(() => mt.mgmtTaskDetail(la, viec.id)) === 403 && ma(() => mt.tuTheoDoi(la, viec.id, false)) === 403 && dongTd() === n0, 'người ngoài việc gọi tự bỏ phải 403');
    mt.tuTheoDoi(c, viec.id, false);
    assert(!td(viec.id).some((x) => x.id === c.userId) && !dong(), 'tự bỏ mà còn');
    mt.tuTheoDoi(c, viec.id, true); mt.tuTheoDoi(c, viec.id, true);
    assert(JSON.stringify(dong()) === JSON.stringify(cu) && dongTd() === n0, `Hoàn tác: ${JSON.stringify([cu, dong()])}`);
    assert(ma(() => mt.editMgmtTask(c, viec.id, { theoDoiIds: [] })) === 403, 'người theo dõi bỏ hộ người khác được');
    /* Người mặc định của việc chính tuyến: không có dòng. */
    const vc = all(`SELECT id FROM tasks WHERE tuyen_loai IS NOT NULL AND tuyen_loai != 'ket_luan_ft' AND progress NOT IN ('done', 'stopped') ORDER BY id`).map((r) => ({ id: r.id, md: td(r.id).filter((x) => x.nguon === 'mac_dinh') })).find((x) => x.md.length);
    assert(vc, 'seed: cần việc chính tuyến có người theo dõi mặc định');
    const u = nguoi(vc!.md[0].id);
    mt.tuTheoDoi(u, vc!.id, false);
    assert(!td(vc!.id).some((x) => x.id === u.userId), 'người mặc định tự bỏ mà còn');
    mt.tuTheoDoi(u, vc!.id, true);
    assert(td(vc!.id).some((x) => x.id === u.userId && x.nguon === 'mac_dinh') && dongTd() === n0, 'Hoàn tác người mặc định phải về mặc định, không sinh dòng');
  }));

  check('39D-11 · N478 câu 20: chọn HV ở Liên quan → gợi ý Head, GĐCN, GVCN, GVBM, TVV của HV; nhiều HV lấy hợp; trừ người giao; HV không xem được thì không lộ ai', thu(() => {
    const hv = one(`SELECT s.id, s.consultant_user_id AS tvv FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101' ORDER BY s.id LIMIT 1`);
    const khac = one(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.branch_id = (SELECT branch_id FROM classes WHERE code = 'MB FT 101') AND c.code != 'MB FT 101' ORDER BY s.id LIMIT 1`);
    const ids = (p: any, ds: number[]) => { xoaNho(); return mt.goiYTheoDoi(p, ds).map((x: any) => x.id) as number[]; };
    const g = ids(P.admin, [hv.id]);
    for (const u of [P.coreTeacher.userId, P.subjectTeacher.userId, P.mbManager.userId, ...(hv.tvv ? [hv.tvv] : [])]) assert(g.includes(u), `thiếu ${u}: ${g}`);
    assert(!ids(P.coreTeacher, [hv.id]).includes(P.coreTeacher.userId), 'gồm cả người giao');
    const hai = ids(P.admin, [hv.id, khac.id]);
    assert(new Set(hai).size === hai.length && g.every((u) => hai.includes(u)) && hai.length <= 20, `hợp hai HV: ${hai}`);
    const hvCp = one(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.branch_id != (SELECT branch_id FROM classes WHERE code = 'MB FT 101') ORDER BY s.id LIMIT 1`);
    assert(ids(P.coreTeacher, [hvCp.id]).length === 0, 'HV chi nhánh khác mà vẫn lộ người');
    const n0 = dongTd(); ids(P.admin, [hv.id]); assert(dongTd() === n0, 'gợi ý không được ghi');
  }));

  /** Mỗi loại việc khung máy sinh có việc đang mở chưa giao ai (seed). */
  const khungMo = () => (['buoc_tiep', 'thi_that', 'ban_giao', 'ban_giao_mon', 'ban_giao_gv', 'bo_sung_ho_so', 'chot_lo_trinh', 'xep_lich_mt'] as const).flatMap((loai) => {
    const ids: Record<string, string> = { buoc_tiep: 'SELECT id FROM learning_cycles', thi_that: 'SELECT id FROM learning_cycles', ban_giao: 'SELECT DISTINCT lop_nguon_id AS id FROM lenh_chuyen_lop', ban_giao_mon: 'SELECT id FROM viec_ban_giao_mon',
      ban_giao_gv: 'SELECT DISTINCT ban_giao_id AS id FROM ban_giao_gv_mon', bo_sung_ho_so: 'SELECT id FROM students', chot_lo_trinh: 'SELECT id FROM classes', xep_lich_mt: 'SELECT id FROM classes' };
    for (const { id } of all(`${ids[loai]} ORDER BY id LIMIT 400`)) { try { const v = gv.docViec(loai, id); if (v.mo && !v.pt) return [{ loai, id, v }]; } catch { /* không có việc */ } }
    return [];
  });
  check('39D-5 · việc máy sinh chưa giao: khung hiện người theo luật trừ người giữ; bỏ rồi không hiện lại, Hoàn tác được; Đang theo dõi và chuông không đổi', thu(() => {
    const ds = khungMo();
    console.log(`    loại thử: ${ds.map((x) => x.loai).join(', ')}`);
    assert(ds.length >= 1, 'seed: cần một việc khung chưa giao');
    for (const { loai, id, v } of ds) {
      const doc = () => { xoaNho(); return gv.xemGiaoViec(P.admin, loai, id); }, n0 = dongTd();
      const md = doc().theoDoi.filter((x: any) => x.nguon === 'mac_dinh');
      if (!md.length && loai === 'chot_lo_trinh') continue;   // seed: Head là người giữ, chi nhánh không có GĐCN
      assert(md.length > 0 && md.every((x: any) => x.ten && x.vai && !v.phuTrach.includes(x.id)), `${loai}:${id} ${JSON.stringify(doc().theoDoi)}`);
      const u = md[0].id as number, q = nguoi(u), khoa = `${loai}:${id}`;
      const tab = () => { xoaNho(); return gv.viecTheoDoi(q).nhom.some((g: any) => [...g.mo, ...g.vuaXong].some((x: any) => `${x.loai}:${x.refId}` === khoa)); };
      const truoc = tab();
      gv.boTheoDoi(q, loai, id, u);
      assert(!doc().theoDoi.some((x: any) => x.id === u), `${khoa}: tự bỏ rồi vẫn hiện`);
      gv.themTheoDoi(q, loai, id, { userIds: [u] });
      assert(doc().theoDoi.some((x: any) => x.id === u), `${khoa}: Hoàn tác không thêm lại`);
      assert(tab() === truoc && dongTd() === n0, `${khoa}: Hoàn tác làm Đang theo dõi thêm dòng`);
    }
  }));

  check('39D-6 · việc con của tuyến HV mới / Lộ trình mới / Quay lại học: người giao vào Theo dõi (N287 ②), trừ khi tự nhận; Đang theo dõi không thêm dòng việc con', thu(() => {
    const lop = one(`SELECT c.id FROM classes c JOIN teacher_assignments ta ON ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' AND ta.effective_to IS NULL WHERE c.code = 'MB FT 101'`).id as number;
    const hv = one(`SELECT s.id, s.full_name AS ten FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' WHERE e.class_id = ? ORDER BY s.id LIMIT 1`, lop);
    let khoa = 990_000;
    for (const loai of ['hv_moi', 'lo_trinh_moi', 'quay_lai']) {
      khoa += 1;
      const nhan = tl.tuyenLe(P.mbManager, loai, { khoa, lop, hv: [hv], dong: [], tao: true });
      assert(nhan.length > 0, `${loai}: không sinh việc con`);
      const con = all(`SELECT c.id, c.assignee_user_id AS u, (SELECT COUNT(*) FROM viec_theo_doi t WHERE t.loai = 'van_hanh' AND t.ref_id = c.id AND t.user_id = ?1 AND t.nguon = 'tay') AS n
        FROM tasks c JOIN tasks p ON p.id = c.parent_task_id WHERE p.tuyen_loai = ?2 AND p.tuyen_khoa = ?3`, P.mbManager.userId, loai, khoa);
      assert(con.length === nhan.length && con.every((x) => x.n === (x.u === P.mbManager.userId ? 0 : 1)), `${loai}: ${JSON.stringify(con)}`);
      xoaNho();
      const mo = gv.viecTheoDoi(P.mbManager).nhom.filter((g: any) => g.loai === 'van_hanh').flatMap((g: any) => g.mo.map((x: any) => x.refId));
      assert(!con.some((x) => mo.includes(x.id)), `${loai}: Đang theo dõi thêm dòng việc con`);
    }
  }));

  check('39D-12 · web: người của việc chính không có ✕, không gửi lên khi sửa ô; Chấm / Báo cáo PH ô trống thì ẩn, trừ người thêm được; điền sẵn không đè tay; Đóng từ link chuông bỏ cả `theo-doi`', () => {
    const doc = (f: string) => fs.readFileSync(`web/src/modules/${f}`, 'utf8');
    const khoi = doc('congViec/KhoiGiaoViec.tsx'), td = doc('congViec/theoDoiViec.tsx'), vh = doc('worklist/MgmtTasksPage.tsx'), nhap = doc('worklist/PanelViecNhap.tsx');
    assert(khoi.includes("n.nguon !== 'viec_chinh' && (suaDuoc || n.id === toi)") && !khoi.includes('da={new Set(nguoi.keys())}'), 'ô Theo dõi còn ✕ ở người của việc chính');
    for (const [ten, m] of [['theoDoiViec', td], ['PanelViec', doc('congViec/PanelViec.tsx')]]) assert(!/\.\.\.[nx], nguon: 'tay'/.test(m), `${ten}: ghi đè nguồn máy chủ trả`);
    assert(td.includes('!(gom && !g.theoDoi.length && !g.coTheSuaTheoDoi)'), 'Chấm / Báo cáo PH chưa ai theo dõi: người khác vẫn thấy ô, hoặc người thêm được mất chỗ thêm');
    assert(vh.includes("x.nguon !== 'viec_chinh'") && !vh.includes('data.theoDoi.map((x: any) => x.id)') && vh.includes('/tu-theo-doi'), 'việc Vận hành gửi lên người của việc chính / thiếu đường tự bỏ');
    assert(nhap.includes('v.theoSua ? v.theo') && nhap.includes('theoSua: true'), 'điền sẵn đè lên phần đã sửa tay');
    assert(/const dongTheo = .*delete\('theo'\).*delete\('theo-doi'\)/.test(doc('congViec/HoTroHocVienTab.tsx')), 'Đóng từ link chuông: panel tự mở lại');
  });
}
