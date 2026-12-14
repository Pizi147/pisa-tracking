/**
 * PHÉP KIỂM N219 A1 (chủ SP 13/12 — `docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/02-prompt-n219.md` A1):
 *  N213a · máy chủ kiểm nhóm nguyên nhân theo chương trình GỐC của Case (như panel) — Case G+V của em đã lên BE xác nhận được bằng nhóm G+V
 *  N215  · không nguồn Báo PH Progress khi lượt không còn điểm · rút nguồn chưa làm khi em rời lớp của lượt / lớp kết thúc · dòng việc ghi lớp của lượt
 *  migrate `prN215` · dọn nguồn chờ sai (lượt không điểm, em rời lớp, lớp kết thúc); chạy lặp không đổi gì
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN219a1Tests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, classId } = t as any;
  console.log('\nN219 A1 · nhóm nguyên nhân theo chương trình gốc của Case · nguồn Báo PH Progress theo điểm + lớp của lượt');

  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const regular: any = await import('../normal/regular.ts');
  const transitionSvc: any = await import('../classes/transition.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const baoPh: any = await import('../yThuc/baoPhTvv.ts');
  const phoiHop: any = await import('../yThuc/phoiHop.ts');
  const ketThuc: any = await import('../classes/xoaKetThucLop.ts');
  const { migratePrN215 } = await import('../migrate/prN215.ts');
  const students: any = await import('../students/students.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const audit: any = await import('../platform/audit.ts');
  const chSvc: any = await import('../platform/cauHinhCaseSos.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const { xoaNho, voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const MB = get("SELECT id FROM branches WHERE code = 'MB'").id as number;

  let seq = 0;
  const taoEm = (lop: string) => {
    const ten = `N219A1 HV ${++seq}`;
    const cid = classId(lop);
    intake.commitIntake(P.admin, { classId: cid, rows: [{ fullName: ten, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n219a1-${seq}` });
    regular.planRegularTests(P.admin, cid);
    const sid = get('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    const luot = get(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'progress' AND class_id = ? ORDER BY id DESC`, sid, cid)?.id as number;
    assert(luot, `${lop}: HV chưa có bài Progress Test`);
    return { sid, luot, cid };
  };
  const nhap = (aid: number, dd: Record<string, number>) => { for (const [k, v] of Object.entries(dd)) regular.saveRegularScore(P.admin, aid, k, { score: v, total: 20, lyDo: 'Phép kiểm N219 A1' }); };
  const nguon = (aid: number) => get(`SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'bao_ph_tvv'`, aid);
  const viec = (phId: number) => get('SELECT * FROM viec_bao_ph WHERE phoi_hop_id = ?', phId);
  const lopKhac = (tru: number, ct: string) => get(`SELECT id FROM classes WHERE programme_code = ? AND branch_id = ? AND status = 'active' AND id != ? ORDER BY id LIMIT 1`, ct, MB, tru).id as number;
  const loi = (fn: () => unknown): any => { try { fn(); return null; } catch (e: any) { return e; } finally { xoaNho(); } };

  check('N213a · Case G+V (FOU) của em đã lên BE: xác nhận bằng nhóm G+V như panel → được (không 400 "không thuộc bộ phân loại của Writing")', () => {
    const em = taoEm('MB FOU 12');
    nhap(em.luot, { listening: 18, reading: 18, writing: 11, speaking: 18 });
    const c = get(`SELECT * FROM sos_cases WHERE student_id = ? AND topic = 'writing'`, em.sid);
    assert(c?.goc_programme_code === 'FOU', `Case gốc FOU: ${c?.goc_programme_code}`);
    const be = lopKhac(em.cid, 'BE');
    const r = transitionSvc.applyTransition(P.admin, { fromClassId: em.cid, effectiveDate: TODAY, dongs: [{ studentId: em.sid, huong: 'len_lop', toClassId: be }] });
    assert(r.done.length === 1, `không lên lớp được: ${JSON.stringify(r)}`);
    const sau = get('SELECT s.status, l.programme_code ct FROM sos_cases s LEFT JOIN learning_cycles l ON l.id = s.cycle_id WHERE s.id = ?', c.id);
    assert(sau.status !== 'done', `Case G+V bị đóng khi lên lớp (${sau.status}) — không dựng được tình huống 1513`);
    /* Panel: `caseDetail.chuongTrinh` (gốc) → `issuesForTopic(topic, chuongTrinh)`. */
    const nhomGv = d.issuesForTopic('writing', 'FOU')[0].code;
    const e = loi(() => sosAuto.xacNhanCase(P.admin, c.id, { nhom: [nhomGv], urgency: 'attention', moTa: 'HV mất điểm ở phần này, thiếu nền tảng cơ bản.' }));
    assert(!e, `xác nhận bằng nhóm G+V (lộ trình ${sau.ct}): ${e?.status} ${e?.message}`);
  });

  check('N215 ① · Huỷ điểm hết môn trượt của bài Progress → nguồn Báo PH chưa làm rút, việc TVV đóng; Khôi phục điểm → nguồn hồi', () => {
    const em = taoEm('MB BE 04');
    nhap(em.luot, { writing: 10 });
    const n0 = nguon(em.luot);
    assert(n0?.status === 'pending', `nguồn sau trượt: ${n0?.status}`);
    absence.huyDiemKn(P.admin, em.luot, 'writing', true, 'Phép kiểm N219 A1'); xoaNho();
    const n1 = nguon(em.luot);
    assert(n1.status === 'removed', `nguồn sau huỷ điểm: ${n1.status}/${n1.remove_reason_code}`);
    const v1 = viec(n1.id);
    assert(!v1 || v1.trang_thai !== 'mo', `việc TVV còn mở sau huỷ điểm (${v1?.trang_thai})`);
    absence.huyDiemKn(P.admin, em.luot, 'writing', false, 'Phép kiểm N219 A1'); xoaNho();
    assert(nguon(em.luot).status === 'pending', `nguồn sau khôi phục điểm: ${nguon(em.luot).status}`);
  });

  check('N219 A1 · Huỷ điểm lớp thường (khuôn điểm 2, ca Case 1225): huỷ hết môn trượt → tín hiệu rút, Case dựng trên điểm đó máy đóng có lý do', () => {
    const em = taoEm('MB BE 04');
    nhap(em.luot, { writing: 10 });
    const c0 = get(`SELECT * FROM sos_cases WHERE attempt_id = ? AND topic = 'writing'`, em.luot);
    assert(c0 && c0.status !== 'done', `chưa có Case Writing mở: ${c0?.status}`);
    absence.huyDiemKn(P.admin, em.luot, 'writing', true, 'Phép kiểm N219 A1'); xoaNho();
    const tin = get(`SELECT status FROM case_signals WHERE attempt_id = ? AND skill = 'writing'`, em.luot);
    assert(tin?.status === 'withdrawn', `tín hiệu sau huỷ điểm: ${tin?.status}`);
    /* Cùng đường với FT (`retireCaseForCorrectedScore`): máy đóng, lý do ghi ở `outcome_note` ("… điểm Writing đã bị xoá" + mã `dong_do_xoa`). */
    const c1 = get('SELECT status, outcome_note FROM sos_cases WHERE id = ?', c0.id);
    assert(c1.status === 'done' && /huỷ|xoá/.test(c1.outcome_note ?? ''), `Case sau huỷ hết điểm: ${c1.status}/${c1.outcome_note}`);
    /* Khôi phục điểm: tín hiệu trượt lại có căn cứ — Case không đóng oan mãi (Case mới / mở lại theo luật Giữa khoá). */
    absence.huyDiemKn(P.admin, em.luot, 'writing', false, 'Phép kiểm N219 A1'); xoaNho();
    const mo = get(`SELECT COUNT(*) n FROM sos_cases WHERE attempt_id = ? AND topic = 'writing' AND status != 'done'`, em.luot).n;
    assert(mo === 1, `Case Writing mở sau khôi phục điểm: ${mo}`);
  });

  check('N215 ② · Bài Progress không còn điểm nào mà tín hiệu còn → đồng bộ lại (dongBoBaoPhCuaBai) KHÔNG hồi / sinh nguồn', () => {
    const em = taoEm('MB BE 04');
    nhap(em.luot, { writing: 10 });
    const n0 = nguon(em.luot);
    /* Dựng ca lượt 3134: điểm về NULL (như "Huỷ điểm" cũ không đồng bộ), tín hiệu còn `linked`. */
    conn.prepare('UPDATE assessment_scores SET raw_score = NULL WHERE attempt_id = ?').run(em.luot);
    phoiHop.dongBoBaoPhCuaBai(em.luot); xoaNho();
    const n1 = nguon(em.luot);
    assert(n1.id === n0.id && n1.status === 'removed', `nguồn của bài không điểm: ${n1.status}`);
  });

  check('N215 ③ · Em lên lớp khác (bài Progress đã đủ điểm ở lại lớp cũ) → nguồn chưa làm rút "Học viên đã rời lớp của bài", việc TVV đóng; sửa điểm ở lớp cũ không hồi', () => {
    const em = taoEm('MB BE 04');
    nhap(em.luot, { listening: 18, reading: 18, writing: 10, speaking: 18 });
    const n0 = nguon(em.luot);
    assert(n0?.status === 'pending' && viec(n0.id)?.trang_thai === 'mo', `nguồn / việc trước khi chuyển: ${n0?.status} · ${viec(n0?.id)?.trang_thai}`);
    const den = lopKhac(em.cid, 'ELE');
    const r = transitionSvc.applyTransition(P.admin, { fromClassId: em.cid, effectiveDate: TODAY, dongs: [{ studentId: em.sid, huong: 'len_lop', toClassId: den }] });
    assert(r.done.length === 1, `không lên lớp được: ${JSON.stringify(r)}`);
    assert(get('SELECT class_id FROM assessment_attempts WHERE id = ?', em.luot).class_id === em.cid, 'bài đủ điểm phải ở lại lớp cũ');
    const n1 = nguon(em.luot);
    assert(n1.status === 'removed' && n1.remove_reason_code === 'system_roi_lop', `nguồn sau khi rời lớp: ${n1.status}/${n1.remove_reason_code}`);
    assert(viec(n1.id)?.trang_thai !== 'mo', `việc TVV còn mở sau khi em rời lớp (${viec(n1.id)?.trang_thai})`);
    assert(d.COORDINATION_REMOVE_REASON_LABEL.system_roi_lop, 'thiếu nhãn system_roi_lop');
    /* Nhập lại điểm ở lớp cũ (GV lớp cũ sửa) → không sinh lại nguồn. */
    regular.saveRegularScore(P.admin, em.luot, 'writing', { score: 9, total: 20, lyDo: 'Phép kiểm N219 A1 sửa' }); xoaNho();
    assert(nguon(em.luot).status === 'removed', 'sửa điểm ở lớp cũ hồi lại nguồn');
  });

  check('N215 ④ · Dòng việc Trao đổi với PH · Kết quả Progress ghi lớp của BÀI (không phải lớp đang học / trống khi em tạm dừng)', () => {
    const em = taoEm('MB BE 04');
    nhap(em.luot, { writing: 10 });
    const n0 = nguon(em.luot);
    const v0 = viec(n0.id);
    assert(v0?.trang_thai === 'mo', 'chưa có việc TVV');
    /* Em tạm dừng (ghi danh `paused`) — vẫn thuộc lớp của bài, việc còn; dòng phải ghi lớp của bài. */
    conn.prepare(`UPDATE enrollments SET status = 'paused' WHERE student_id = ? AND class_id = ?`).run(em.sid, em.cid);
    xoaNho();
    const dong = baoPh.viecBaoPhCuaToi(P.admin, { today: TODAY, tatCa: true, branchId: null }).find((x: any) => x.key === `bao-ph:${v0.id}`);
    conn.prepare(`UPDATE enrollments SET status = 'active' WHERE student_id = ? AND class_id = ?`).run(em.sid, em.cid);
    xoaNho();
    assert(dong, 'không thấy dòng việc');
    assert(dong.classId === em.cid && dong.classCode === get('SELECT code FROM classes WHERE id = ?', em.cid).code, `lớp của dòng: ${dong.classId}/${dong.classCode}`);
  });

  check('N215 ⑤ · migrate prN215: nguồn chờ của bài không điểm / em rời lớp / lớp kết thúc → rút; nguồn hợp lệ giữ; chạy lần hai không đổi gì', () => {
    const giu = taoEm('MB BE 04');
    nhap(giu.luot, { writing: 10 });
    const khongDiem = taoEm('MB BE 04');
    nhap(khongDiem.luot, { writing: 10 });
    conn.prepare('UPDATE assessment_scores SET raw_score = NULL WHERE attempt_id = ?').run(khongDiem.luot);
    const roi = taoEm('MB BE 04');
    nhap(roi.luot, { writing: 10 });
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ?`).run(TODAY, roi.sid, roi.cid);
    xoaNho();
    const applied: string[] = [];
    migratePrN215(conn, applied); xoaNho();
    assert(nguon(giu.luot).status === 'pending', `nguồn hợp lệ bị rút: ${nguon(giu.luot).status}`);
    assert(nguon(khongDiem.luot).status === 'removed', `nguồn bài không điểm: ${nguon(khongDiem.luot).status}`);
    assert(nguon(roi.luot).status === 'removed' && nguon(roi.luot).remove_reason_code === 'system_roi_lop', `nguồn em rời lớp: ${nguon(roi.luot).status}/${nguon(roi.luot).remove_reason_code}`);
    assert(viec(nguon(roi.luot).id)?.trang_thai !== 'mo', 'việc TVV của nguồn rút còn mở');
    assert(applied.length === 1, `ghi chú migrate: ${JSON.stringify(applied)}`);
    const lan2: string[] = [];
    migratePrN215(conn, lan2);
    assert(lan2.length === 0, `chạy lần hai: ${JSON.stringify(lan2)}`);
  });

  /* Rà PTA #2897 vòng 2: chạy trong giao dịch rồi bỏ — dựng lớp kết thúc / em Tạm dừng thẳng trên dữ liệu, không để lại cho phép sau. */
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); chSvc.quenNhoCauHinh(); }
  };
  /** Em Tạm dừng (ghi danh `paused`) có điểm Progress nhập SAU khi tạm dừng → nguồn chờ (không qua Lưu trữ). */
  const emTamDungCoNguon = (lop: string) => {
    const em = taoEm(lop);
    conn.prepare(`UPDATE enrollments SET status = 'paused' WHERE student_id = ? AND class_id = ?`).run(em.sid, em.cid);
    nhap(em.luot, { writing: 10 });
    assert(nguon(em.luot)?.status === 'pending', `tiền đề: em Tạm dừng có nguồn chờ — ${nguon(em.luot)?.status}`);
    return em;
  };

  check('N215 ⑧ · Hoàn tác Học lại đóng lại lớp → nguồn của em Tạm dừng (hồi lúc Mở lại lớp) rút lại, không để việc TVV mồ côi ở lớp đã kết thúc', () => thu(() => {
    const a = taoEm('MB BE 04');
    const b = emTamDungCoNguon('MB BE 04');
    students.setStudentStatus(P.admin, a.sid, 'finished', TODAY, 'Phép kiểm N219 A1');
    conn.prepare(`UPDATE enrollments SET status = 'completed' WHERE class_id = ? AND status = 'active'`).run(a.cid);   // lớp kết thúc thật thì không còn ai đang học
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, a.cid);
    phoiHop.rutBaoPhRoiLop({ classIds: [a.cid] }); xoaNho();   // như `ketThucLop`
    assert(nguon(b.luot).remove_reason_code === 'system_roi_lop', `tiền đề: nguồn rút vì lớp kết thúc — ${nguon(b.luot).status}/${nguon(b.luot).remove_reason_code}`);
    students.hocLai(P.admin, a.sid, { moLaiLop: true }); xoaNho();
    assert(nguon(b.luot).status === 'pending', `Mở lại lớp lúc Học lại: nguồn phải hồi — ${nguon(b.luot).status}`);
    students.hoanTacHocLai(P.admin, a.sid); xoaNho();
    assert(get('SELECT status FROM classes WHERE id = ?', a.cid).status === 'finished', 'tiền đề: Hoàn tác Học lại đóng lại lớp');
    const n = nguon(b.luot);
    assert(n.status === 'removed' && n.remove_reason_code === 'system_roi_lop', `nguồn sau Hoàn tác Học lại: ${n.status}/${n.remove_reason_code}`);
    assert(viec(n.id)?.trang_thai !== 'mo', 'việc TVV còn mở ở lớp đã kết thúc');
  }));

  check('N215 ⑨ · Chuyển ngay em đang học cuối → lớp tự kết thúc, nguồn em Tạm dừng rút; Hoàn tác chuyển ngay mở lại lớp → nguồn hồi, việc TVV mở lại', () => thu(() => {
    const a = taoEm('MB BE 04');
    const b = emTamDungCoNguon('MB BE 04');
    const dich = lopKhac(a.cid, 'BE');
    const enr = llt.lopHienTaiCua(a.sid);
    const den = llt.lopDichHopLe(dich, enr.class_id);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, den, TODAY, llt.tuCuoiKhoaCua(enr, TODAY, undefined));
    const r = htcn.chuyenNgayCoHoanTac(P.admin, a.sid, [a.cid, dich], () => {   // như POST /students/:id/transfer tuần = hôm nay
      const kq = lenh.raLenh(P.admin, { lopNguonId: a.cid, boiCanh, tuanChung: TODAY,
        dongs: [lenh.dongTuBody({ studentId: a.sid, huong, toClassId: dich, lyDo: 'Phép kiểm N219 A1', mucTieu: 6.5 })] });
      /* Lớp kết thúc (trước: `dongLopNeuHet`; N229: lượt quét `dongLopTrong`) + rút nguồn theo lớp (dựng thẳng — lớp mẫu chưa tới tuần Final). */
      conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, a.cid);
      phoiHop.rutBaoPhRoiLop({ classIds: [a.cid] });
      return kq;
    }, (x: any) => x.daChuyen.includes(a.sid));
    assert(r.dao, `tiền đề: chuyển ngay có bản Hoàn tác — ${JSON.stringify(r).slice(0, 200)}`);
    assert(nguon(b.luot).remove_reason_code === 'system_roi_lop', `tiền đề: nguồn rút vì lớp kết thúc — ${nguon(b.luot).status}/${nguon(b.luot).remove_reason_code}`);
    xoaNho();
    htcn.hoanTacChuyenNgay(P.admin, a.sid, r.dao); xoaNho();
    assert(get('SELECT status FROM classes WHERE id = ?', a.cid).status === 'active', 'tiền đề: Hoàn tác mở lại lớp');
    const n = nguon(b.luot);
    assert(n.status === 'pending', `nguồn sau Hoàn tác chuyển ngay: ${n.status}/${n.remove_reason_code}`);
    assert(viec(n.id)?.trang_thai === 'mo', `việc TVV sau Hoàn tác chuyển ngay: ${viec(n.id)?.trang_thai}`);
  }));

  /* Rà #2949 ①: N229 — lớp KHÔNG đóng lúc chuyển; lượt quét ngày (hệ thống) đóng SAU bản chụp. Hoàn tác vẫn được: mở lại lớp (Mở lại lớp `heQua`) rồi đảo.
     Lớp do NGƯỜI đóng tay sau bản chụp → 409 như cũ (không tự mở lại quyết định của người). */
  for (const [nguoi, ten] of [[null, 'lượt quét (hệ thống)'], [P.admin.userId, 'người đóng tay']] as const) {
    check(`N229 (rà #2949 ①) · Chuyển ngay em cuối → lớp còn chạy; ${ten} đóng lớp sau đó → Hoàn tác chuyển ngay ${nguoi === null ? 'mở lại lớp, nguồn hồi' : 'báo 409'}`, () => thu(() => {
      const a = taoEm('MB BE 04');
      const b = emTamDungCoNguon('MB BE 04');
      const dich = lopKhac(a.cid, 'BE');
      const enr = llt.lopHienTaiCua(a.sid);
      const den = llt.lopDichHopLe(dich, enr.class_id);
      const { boiCanh, huong } = llt.huongChuyenMotEm(enr, den, TODAY, llt.tuCuoiKhoaCua(enr, TODAY, undefined));
      const r = htcn.chuyenNgayCoHoanTac(P.admin, a.sid, [a.cid, dich], () => lenh.raLenh(P.admin, { lopNguonId: a.cid, boiCanh, tuanChung: TODAY,
        dongs: [lenh.dongTuBody({ studentId: a.sid, huong, toClassId: dich, lyDo: 'Phép kiểm N229', mucTieu: 6.5 })] }), (x: any) => x.daChuyen.includes(a.sid));
      assert(r.dao && get('SELECT status FROM classes WHERE id = ?', a.cid).status === 'active', `tiền đề: chuyển ngay có bản Hoàn tác, lớp còn chạy — ${JSON.stringify(r).slice(0, 200)}`);
      /* Đóng sau bản chụp — cùng phần ghi của `ketThucLop` (lớp mẫu còn em Tạm dừng nên dựng thẳng). */
      conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, a.cid);
      audit.writeAudit({ actorUserId: nguoi, action: 'class.finished', entityType: 'class', entityId: a.cid, after: { status: 'finished', lyDo: 'Tự động — hết khoá, đủ Báo cáo PH và điểm' } });
      phoiHop.rutBaoPhRoiLop({ classIds: [a.cid] });
      xoaNho();
      if (nguoi !== null) {
        let ma = 0;
        try { htcn.hoanTacChuyenNgay(P.admin, a.sid, r.dao); } catch (e: any) { ma = e.status; }
        assert(ma === 409 && get('SELECT status FROM classes WHERE id = ?', a.cid).status === 'finished', `người đóng tay: ${ma}`);
        return;
      }
      htcn.hoanTacChuyenNgay(P.admin, a.sid, r.dao); xoaNho();
      assert(get('SELECT status FROM classes WHERE id = ?', a.cid).status === 'active', 'Hoàn tác không mở lại lớp');
      assert(llt.lopHienTaiCua(a.sid)?.class_id === a.cid, 'HV không về lớp cũ');
      assert(get(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'class.reopened' AND entity_id = ?`, a.cid).n === 1, 'thiếu nhật ký Mở lại lớp');
      assert(nguon(b.luot).status === 'pending', `nguồn em Tạm dừng sau Hoàn tác: ${nguon(b.luot).status}`);
    }));
  }

  check('N215 ⑩ · Em rời lớp: chỉ Trao đổi với PH rút (system_roi_lop) — việc điền sẵn khác của mốc Progress giữ nguyên, cùng phạm vi với rutBaoPhRoiLop', () => thu(() => {
    const ch = JSON.parse(JSON.stringify(d.cauHinh('moc_sos').du_lieu));
    ch.thuong.progress.viec = ['bao_ph_tvv', 'talk_family'];
    chSvc.luuCauHinh(P.admin, 'moc_sos', { duLieu: ch, tuPhienBan: d.cauHinh('moc_sos').id }); xoaNho();
    const em = taoEm('MB BE 04');
    nhap(em.luot, { writing: 10 });
    const khac = () => get(`SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'talk_family' AND preset = 1`, em.luot);
    assert(khac()?.status === 'pending', `tiền đề: việc khác của mốc sinh — ${khac()?.status}`);
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ?`).run(TODAY, em.sid, em.cid);
    phoiHop.dongBoBaoPhCuaBai(em.luot); xoaNho();
    const n = nguon(em.luot);
    assert(n.status === 'removed' && n.remove_reason_code === 'system_roi_lop', `Trao đổi với PH: ${n.status}/${n.remove_reason_code}`);
    assert(khac().status === 'pending', `việc khác của mốc bị đụng khi em rời lớp: ${khac().status}/${khac().remove_reason_code}`);
  }));

  check('N213a ② · Xác nhận Case cũ (không ghi chương trình gốc, không lộ trình trên Case) dùng lộ trình của bài như panel / sửa Case (eff_cycle_id)', () => thu(() => {
    const em = taoEm('MB FOU 12');
    nhap(em.luot, { listening: 18, reading: 18, writing: 11, speaking: 18 });
    const c = get(`SELECT * FROM sos_cases WHERE student_id = ? AND topic = 'writing'`, em.sid);
    assert(c?.attempt_id, 'tiền đề: Case có bài');
    conn.prepare('UPDATE sos_cases SET goc_programme_code = NULL, cycle_id = NULL WHERE id = ?').run(c.id);
    const nhomGv = d.issuesForTopic('writing', 'FOU')[0].code;
    const e = loi(() => sosAuto.xacNhanCase(P.admin, c.id, { nhom: [nhomGv], urgency: 'attention', moTa: 'HV mất điểm ở phần này, thiếu nền tảng cơ bản.' }));
    assert(!e, `xác nhận bằng nhóm của lộ trình bài (FOU): ${e?.status} ${e?.message}`);
  }));

  /* PTA rà #2897: rút `system_roi_lop` phải khôi phục được. Kết thúc lớp bằng nút thì em đang học / Tạm dừng vào Lưu trữ (`system_luu_tru`, Hoàn tác Kết thúc học trả);
     `system_roi_lop` vì lớp kết thúc rơi vào lớp đã kết thúc mà em còn ghi danh (dữ liệu cũ — migrate prN215 rút) → Mở lại lớp phải hồi. */
  check('N215 ⑦ · Lớp đã kết thúc mà em còn ghi danh: migrate rút nguồn (system_roi_lop) → Mở lại lớp → nguồn hồi, việc TVV mở lại', () => {
    const em = taoEm('MB BE 04');
    nhap(em.luot, { writing: 10 });
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, em.cid);   // dữ liệu cũ: lớp kết thúc trước N215
    migratePrN215(conn, []); xoaNho();
    const n1 = nguon(em.luot);
    assert(n1.status === 'removed' && n1.remove_reason_code === 'system_roi_lop', `nguồn sau migrate: ${n1.status}/${n1.remove_reason_code}`);
    assert(viec(n1.id)?.trang_thai !== 'mo', 'việc TVV còn mở sau rút');
    ketThuc.moLaiLop(P.admin, em.cid, { lyDo: 'Phép kiểm N219 A1' }); xoaNho();
    const n2 = nguon(em.luot);
    assert(n2.status === 'pending', `nguồn sau Mở lại lớp: ${n2.status}/${n2.remove_reason_code}`);
    assert(viec(n2.id)?.trang_thai === 'mo', `việc TVV sau Mở lại lớp: ${viec(n2.id)?.trang_thai}`);
  });

  check('N215 ⑥ · Kết thúc lớp → nguồn Báo PH chưa làm của bài lớp đó rút, việc TVV đóng', () => {
    const em = taoEm('MB BE 04');
    nhap(em.luot, { writing: 10 });
    const n0 = nguon(em.luot);
    assert(n0.status === 'pending', 'chưa có nguồn');
    const cho = all(`SELECT id FROM lenh_chuyen_lop WHERE lop_dich_id = ? AND trang_thai = 'cho'`, em.cid).length;
    assert(!cho, `lớp còn ${cho} quyết định chuyển đến — đổi lớp thử`);
    voiXacNhan(() => ketThuc.ketThucLop(P.admin, em.cid, { lyDo: 'Phép kiểm N219 A1' })); xoaNho();
    const n1 = nguon(em.luot);
    assert(n1.status === 'removed', `nguồn sau kết thúc lớp: ${n1.status}/${n1.remove_reason_code}`);
    assert(viec(n1.id)?.trang_thai !== 'mo', 'việc TVV còn mở sau kết thúc lớp');
  });
}
