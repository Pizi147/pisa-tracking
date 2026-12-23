/**
 * PHÉP KIỂM ĐỢT 22a (N395, chủ SP 24/12): lỗi có sẵn ở máy chủ. Hoàn tác Kết thúc học / Tạm dừng không đóng nhầm việc chính SOS · Huỷ quyết định đổi lộ trình Khác
 * trả đúng tên · HV cũ bấm mở được hồ sơ (N388 ③) · dải "Chỉ xem", "Sắp nhận" ở hồ sơ lớp · SĐT lúc đăng ký. Mỗi ca trong giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrDot22aTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { mondayOf, ensurePeriod } = await import('../platform/week.ts');
  const intake: any = await import('../classes/intake.ts');
  const students: any = await import('../students/students.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  const { chayTrongRequest, voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal, moXemCaCn } = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const dx: any = await import('../duyet/deXuatSua.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const cl: any = await import('../classes/classes.ts');
  const profile: any = await import('../students/profile.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const dai: any = await import('../classes/daiChuyenLop.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  console.log('\nĐỢT 22a · Lỗi có sẵn ở máy chủ');

  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const them = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const NOW = new Date().toISOString(), T2 = mondayOf(TODAY) as string, QL = P.mbManager;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let seq = 0;
  const lop = (cn = MB, ma = 'MB') => {
    const start = addDays(T2, -70);
    return intake.createClass(P.admin, { code: `${ma} D22A-${++seq}`, branchId: cn, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: ensurePeriod(start).id }).id as number;
  };
  /** HV đang học lớp FT, lộ trình `route` (tên `ten` khi Khác), Target 6.5, một lượt MT1. */
  const em = (classId: number, route = 'LT1', ten: string | null = null, cn = MB) => {
    seq += 1;
    const bd = addDays(T2, -70);
    const sid = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D22A-${seq}`, `Học viên D22A ${seq}`, `hoc vien d22a ${seq}`, cn, NOW);
    them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, classId, bd, NOW);
    const cy = them(`INSERT INTO learning_cycles (student_id, seq, route, route_ten, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,?,?,'FT',6.5,?,?, 'active', ?)`,
      sid, route, ten, ensurePeriod(bd).id, bd, NOW);
    const mt1 = them(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,1,'mock',?,?,'completed',?)`,
      cy, sid, classId, ensurePeriod(addDays(T2, -28)).id, NOW);
    xoaNho();
    return { sid, cy, mt1 };
  };

  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e: any) { return e; } };
  const nguoi = (cn = ['MB']) => accounts.createAccount(P.admin, { email: `d22a.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d22a', fullName: `GV D22A ${seq}`, roles: [{ role: 'teacher', branches: cn }] }).userId as number;
  const gan = (l: number, u: number, skill: string | null = null) => them(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, l, skill, skill === null ? 1 : 0, NOW);

  // ---------------------------------------------------------------- Việc 1 · Hoàn tác Kết thúc học / Tạm dừng
  type Con = 'ph' | 'meeting' | 'gvcn';
  /** Việc phối hợp của lượt SOS: Trao đổi với PH (TVV giữ) · Meeting CX (hai phần) · việc GVCN. */
  const sos = (a: { sid: number; mt1: number }, con: Con[], xongGvcn = false) => {
    const nguon = (kind: string, status = 'pending') => them(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?,?,?,1,?,?)`, a.mt1, a.sid, kind, status, NOW);
    if (con.includes('ph')) them(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, phoi_hop_id) VALUES (?, 'Thử', ?, 'mo', ?, ?)`, a.sid, addDays(TODAY, 4), NOW, nguon('talk_family'));
    if (con.includes('meeting')) {
      const m = nguon('cx_meeting_student');
      for (const phan of ['xep_lich', 'ket_qua']) them(`INSERT INTO meeting_phan (phoi_hop_id, phan, branch_id, trang_thai, tao_luc, student_id) VALUES (?,?,?, 'mo', ?, ?)`, m, phan, MB, NOW, a.sid);
    }
    if (con.includes('gvcn')) nguon('talk_student', xongGvcn ? 'done' : 'pending');
  };
  const chaXong = (a: { mt1: number }) => !!get('SELECT xong_luc x FROM viec_sos_cha WHERE attempt_id = ?', a.mt1)?.x;
  const lanTuXong = (a: { mt1: number }) => get(`SELECT COUNT(*) n FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = 'tu_xong_con'`, a.mt1).n as number;
  const conMo = (a: { mt1: number }) => get('SELECT con_mo n FROM v_sos_cha_dem WHERE attempt_id = ?', a.mt1).n as number;
  const DUONG = [['Kết thúc học', 'finished', 'hoanTacKetThuc'], ['Tạm dừng', 'inactive', 'hoanTacTamDung']] as const;
  const diVe = (sid: number, status: string, ham: string) => {
    thv.doiTrangThai(QL, sid, { status, date: TODAY }); xoaNho();
    students[ham](QL, sid); xoaNho();
  };

  for (const [ten, status, ham] of DUONG) {
    for (const [nhan, con] of [['Trao đổi với PH', ['ph']], ['Meeting', ['meeting']], ['Trao đổi với PH + Meeting', ['ph', 'meeting']], ['Trao đổi với PH + Meeting + việc GVCN', ['ph', 'meeting', 'gvcn']]] as [string, Con[]][]) {
      check(`D22A-1 · Hoàn tác ${ten}, việc con ${nhan}: việc con về, việc chính SOS còn mở, Nhật ký không có "tự xong"`, thu(() => {
        const a = em(lop()); sos(a, con);
        const truoc = conMo(a);
        assert(truoc > 0 && !chaXong(a), 'dựng: việc chính đang mở');
        diVe(a.sid, status, ham);
        assert(conMo(a) === truoc, `việc con mở: ${conMo(a)}, trước ${truoc}`);
        assert(!chaXong(a) && lanTuXong(a) === 0, `việc chính bị đóng: xong ${chaXong(a)}, "tự xong" ${lanTuXong(a)}`);
      }));
    }
    check(`D22A-1b · Hoàn tác ${ten}, việc chính đã Hoàn thành từ trước: vẫn xong, giữ người bấm`, thu(() => {
      const a = em(lop()); sos(a, ['ph', 'gvcn']);
      conn.prepare('INSERT INTO viec_sos_cha (attempt_id, xong_luc, xong_boi) VALUES (?,?,?)').run(a.mt1, NOW, QL.userId);
      diVe(a.sid, status, ham);
      const c = get('SELECT xong_luc, xong_boi, ly_do FROM viec_sos_cha WHERE attempt_id = ?', a.mt1);
      assert(c.xong_luc === NOW && c.xong_boi === QL.userId && c.ly_do === null && lanTuXong(a) === 0, JSON.stringify(c));
    }));
    check(`D22A-1c · Hoàn tác ${ten}, một việc con đã xong từ trước, việc con khác còn chờ: việc chính còn mở`, thu(() => {
      const a = em(lop()); sos(a, ['ph', 'gvcn'], true);
      assert(!chaXong(a), 'dựng: việc chính đang mở');
      diVe(a.sid, status, ham);
      assert(conMo(a) === 1 && !chaXong(a), `việc con mở ${conMo(a)}, việc chính xong ${chaXong(a)}, "tự xong" ${lanTuXong(a)}`);
      assert(!get(`SELECT 1 FROM notifications WHERE dedup_key GLOB ? AND read_at IS NULL`, `gv:sos:${a.mt1}:xong:*`), 'còn tin "Xong · SOS" chưa đọc');
      /* Meeting xong, còn Trao đổi với PH sau họp: dòng phối hợp đã xong nên không nằm trong các dòng bị đóng. */
      const b = em(lop()); sos(b, ['meeting']);
      const m = get('SELECT id FROM sos_coordination_actions WHERE attempt_id = ?', b.mt1).id;
      them(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, phoi_hop_id) VALUES (?, 'Thử', ?, 'mo', ?, ?)`, b.sid, addDays(TODAY, 4), NOW, m);
      conn.prepare(`UPDATE meeting_phan SET trang_thai = 'xong' WHERE phoi_hop_id = ?`).run(m);
      conn.prepare(`UPDATE sos_coordination_actions SET status = 'done' WHERE id = ?`).run(m);
      assert(!chaXong(b) && conMo(b) === 1, 'dựng: còn Trao đổi với PH');
      diVe(b.sid, status, ham);
      assert(conMo(b) === 1 && !chaXong(b), `sau họp: việc con mở ${conMo(b)}, việc chính xong ${chaXong(b)}`);
    }));
  }
  check('D22A-1d · Quay lại học (Học tiếp) không mở lại việc cũ (luật 26/11): việc con vẫn đóng, việc chính không bị ghi "tự xong"', thu(() => {
    const a = em(lop()); sos(a, ['ph', 'meeting', 'gvcn']);
    thv.doiTrangThai(QL, a.sid, { status: 'inactive', date: TODAY }); xoaNho();
    thv.quayLaiHoc(QL, a.sid, { cach: 'hoc_tiep' }); xoaNho();
    assert(conMo(a) === 0 && !chaXong(a) && lanTuXong(a) === 0, `việc con mở ${conMo(a)}, việc chính xong ${chaXong(a)}`);
  }));

  // ---------------------------------------------------------------- Việc 2 · Huỷ quyết định đổi lộ trình
  const TEN = 'Luyện Speaking 1–1';   // 18 ký tự: tên đặt trước N381 (tối đa 15) vẫn trả được
  const lt = (a: { cy: number }) => get('SELECT route, route_ten FROM learning_cycles WHERE id = ?', a.cy);
  const mt = (a: { cy: number }) => (conn.prepare(`SELECT id, attempt_no n, status, route_at_attempt r FROM assessment_attempts WHERE cycle_id = ? AND status != 'cancelled' ORDER BY attempt_no`).all(a.cy) as any[]);
  /** GV gửi đề xuất đổi sang `moi`, Head duyệt; trả id thẻ. */
  const duyetDoi = (a: { sid: number }, l: number, moi: string) => {
    const gv = nguoi(); gan(l, gv); xoaNho();
    const { id } = dx.guiDeXuatSua(loadPrincipal(gv), a.sid, { truong: 'lo-trinh', moi, lyDo: 'PH đổi kế hoạch' }); xoaNho();
    yc.duyetYeuCau(QL, id, {}); xoaNho();
    return id as number;
  };
  const vanHuy = (id: number) => { const e = loiCua(() => voiXacNhan(() => yc.huyQuyetDinh(QL, id))); xoaNho(); return e; };
  /** Lộ trình bị sửa tiếp sau quyết định → bản chụp không đảo được, hộp hỏi "Vẫn huỷ quyết định". */
  const suaTiep = (a: { cy: number }) => conn.prepare(`UPDATE learning_cycles SET note = 'sửa sau duyệt' WHERE id = ?`).run(a.cy);
  const trangThai = (id: number) => get('SELECT trang_thai t FROM yeu_cau_duyet WHERE id = ?', id).t;

  check('D22A-2a · Khác → LT2 → "Vẫn huỷ quyết định": về đúng mã và tên cũ (18 ký tự), MT do lần duyệt tạo huỷ, MT có sẵn giữ; Hoàn tác huỷ về LT2', thu(() => {
    const l = lop(), a = em(l, 'KHAC', TEN);
    const san = them(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, plan_source, created_at) VALUES (?,?,2,'mock',?,?,'planned','auto','2026-01-01T00:00:00.000Z')`,
      a.cy, a.sid, l, ensurePeriod(addDays(T2, 14)).id); xoaNho();
    const truoc = mt(a).map((x) => x.id).join();
    const id = duyetDoi(a, l, 'LT2');
    assert(lt(a).route === 'LT2' && mt(a).length > 2, `dựng: ${JSON.stringify([lt(a), mt(a)])}`);
    suaTiep(a);
    assert(loiCua(() => yc.huyQuyetDinh(QL, id))?.details?.canXacNhan, 'phải hỏi trước'); xoaNho();
    const e = vanHuy(id);
    assert(!e, `báo lỗi: ${e?.message}`);
    assert(lt(a).route === 'KHAC' && lt(a).route_ten === TEN && trangThai(id) === 'cho', JSON.stringify(lt(a)));
    assert(mt(a).map((x) => x.id).join() === truoc && truoc.split(',').includes(String(san)), `MT: ${JSON.stringify(mt(a))}, trước ${truoc}`);
    yc.boHuyQuyetDinh(QL, id); xoaNho();
    assert(lt(a).route === 'LT2' && lt(a).route_ten === null && mt(a).length > 2 && trangThai(id) === 'duyet', JSON.stringify([lt(a), mt(a)]));
  }));
  check('D22A-2b · Khác → LT2 → duyệt lại sau khi huỷ rồi huỷ lần nữa: vẫn về đúng tên và số MT', thu(() => {
    const l = lop(), a = em(l, 'KHAC', TEN), truoc = mt(a).length;
    const id = duyetDoi(a, l, 'LT2'); suaTiep(a);
    assert(!vanHuy(id), 'huỷ lần 1');
    yc.duyetYeuCau(QL, id, {}); xoaNho(); assert(lt(a).route === 'LT2', 'duyệt lại');
    conn.prepare(`UPDATE learning_cycles SET note = 'sửa lần hai' WHERE id = ?`).run(a.cy);
    const e = vanHuy(id);
    assert(!e && lt(a).route_ten === TEN && mt(a).length === truoc, `${e?.message} ${JSON.stringify([lt(a), mt(a)])}`);
  }));
  check('D22A-2c · thẻ cũ không ghi tên và không có bản chụp: báo rõ phải làm gì, không đổi gì; không sửa tiếp thì đảo theo bản chụp, đúng tên', thu(() => {
    const l = lop(), a = em(l, 'KHAC', TEN), id = duyetDoi(a, l, 'LT2');
    conn.prepare(`UPDATE yeu_cau_duyet SET du_lieu = json_remove(du_lieu, '$.cuTen') WHERE id = ?`).run(id);
    conn.prepare(`DELETE FROM ghi_dao WHERE bang = 'yeu_cau_duyet' AND doi_tuong_id = ?`).run(id);
    const e = vanHuy(id);
    assert(e?.status === 400 && /tên/.test(e.message) && /Bước tiếp/.test(e.message), `câu báo: ${e?.message}`);
    const b = em(l, 'KHAC', TEN), id2 = duyetDoi(b, l, 'LT2');
    yc.huyQuyetDinh(QL, id2); xoaNho();
    assert(lt(b).route === 'KHAC' && lt(b).route_ten === TEN, JSON.stringify(lt(b)));
  }));
  check('D22A-2d · LT1 → LT2 → "Vẫn huỷ quyết định": về LT1 như trước', thu(() => {
    const l = lop(), a = em(l), id = duyetDoi(a, l, 'LT2'); suaTiep(a);
    const e = vanHuy(id);
    assert(!e && lt(a).route === 'LT1' && lt(a).route_ten === null && trangThai(id) === 'cho', `${e?.message} ${JSON.stringify(lt(a))}`);
  }));

  // ---------------------------------------------------------------- Việc 3 · HV cũ mở được hồ sơ (N388 ③)
  const CP = get(`SELECT id FROM branches WHERE code = 'CP'`).id as number;
  /** HV rời lớp `l` 10 ngày trước, sang lớp `den` (chi nhánh `cn`). */
  const roi = (l: number, den: number, cn = MB) => {
    const a = em(l), D = addDays(TODAY, -10);
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ?`).run(D, a.sid, l);
    them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, a.sid, den, D, NOW);
    conn.prepare('UPDATE students SET branch_id = ? WHERE id = ?').run(cn, a.sid);
    return a;
  };
  /** GV vào lớp `l` ngày `tu`. */
  const gvTu = (l: number, tu: string) => { const u = nguoi(); conn.prepare('UPDATE teacher_assignments SET effective_from = ? WHERE id = ?').run(tu, gan(l, u, 'listening')); xoaNho(); return u; };
  const cuCua = (u: number, l: number) => { xoaNho(); return cl.hvCuCuaLop(loadPrincipal(u), l) as any[]; };

  check('D22A-3a · GV vào lớp sau ngày HV rời: HV còn cùng chi nhánh thì bấm được và trang mở chỉ xem; HV sang chi nhánh khác thì chỉ có tên; GV từng dạy như cũ', thu(() => {
    const l = lop(), gan1 = roi(l, lop()), xa = roi(l, lop(CP, 'CP'), CP);
    const moi = gvTu(l, addDays(TODAY, -5)), cuGv = gvTu(l, '2026-01-05');
    const ds = cuCua(moi, l), h = (s: { sid: number }, x = ds) => x.find((r) => r.id === s.sid);
    assert(h(gan1) && h(xa), `thiếu HV cũ: ${ds.map((r) => r.id)}`);
    assert(h(gan1).xemHoSo !== false, 'HV còn cùng chi nhánh mà không bấm được');
    assert(h(xa).xemHoSo === false, 'HV sang chi nhánh khác mà vẫn có link');
    const cu = cuCua(cuGv, l); assert(h(gan1, cu).xemHoSo !== false && h(xa, cu).xemHoSo !== false, 'GV từng dạy');
    const mo = (u: number, sid: number) => { xoaNho(); return profile.studentProfile(moXemCaCn(loadPrincipal(u)), sid); };
    const v = mo(moi, gan1.sid).viewer;
    const nutGhi = Object.entries(v).filter(([k, x]) => x === true && k !== 'chiXemCaCn').map(([k]) => k);
    assert(v.chiXemCaCn === true && !nutGhi.length, `nhãn Chỉ xem: ${v.chiXemCaCn}, nút ghi: ${nutGhi}`);
    assert(loiCua(() => mo(moi, xa.sid))?.status === 403, 'trang HV chi nhánh khác phải 403');
    assert(!(cl.classRoster(loadPrincipal(moi), l) as any[]).some((r) => r.id === gan1.sid), 'bảng chính không đổi');
  }));
  check('D22A-3b · số câu đọc của nhóm HV cũ không tăng theo số HV', thu(() => {
    const dem = (n: number) => {
      const l = lop(), sang = lop(); for (let i = 0; i < n; i++) roi(l, sang);
      const p = loadPrincipal(gvTu(l, addDays(TODAY, -5))); xoaNho();
      let c = 0; const goc = conn.prepare.bind(conn); (conn as any).prepare = (q: string) => { c += 1; return goc(q); };
      try { assert(chayTrongRequest('GET', () => cl.hvCuCuaLop(p, l)).length === n, 'dựng'); } finally { (conn as any).prepare = goc; }
      return c;
    };
    const it = dem(2), nhieu = dem(8);
    assert(it === nhieu, `2 HV: ${it} câu, 8 HV: ${nhieu} câu`);
  }));

  // ---------------------------------------------------------------- Việc 4 · Dải "Chỉ xem" và "Sắp nhận" ở hồ sơ lớp
  const PR = { phase: 'running', finalWeekStart: null, startWeekStart: addDays(T2, -70), totalWeeks: 8 };
  const daiCua = (u: number, l: number) => { xoaNho(); return dai.daiLop(loadPrincipal(u), l, { pr: PR, ft: true, ct: null }); };
  /** GV cũ dạy Listening + Speaking của lớp; Head giao từng môn cho người trong `cho`. Trả dải "Chỉ xem" của GV cũ. */
  const giao = (cho: Record<string, number>) => {
    const l = lop(), cu = nguoi(), gvcn = nguoi(); em(l);
    gan(l, gvcn); gan(l, gvcn, 'reading'); gan(l, cu, 'listening'); gan(l, cu, 'speaking'); xoaNho();
    pc.luuPhanCong(QL, { lop: [{ classId: l, slots: [{ userId: gvcn, skill: null, isCore: true }, { userId: gvcn, skill: 'reading', isCore: false }, ...Object.entries(cho).map(([skill, userId]) => ({ userId, skill, isCore: false }))] }] });
    return daiCua(cu, l).xemTam;
  };
  const tenCua = (u: number) => get('SELECT full_name t FROM users WHERE id = ?', u).t as string;
  check('D22A-4a · GV thôi hai môn, mỗi môn giao một người: dải "Chỉ xem" ghi đúng môn của từng người; hai môn một người thì một dòng như cũ', thu(() => {
    const [a, b] = [nguoi(), nguoi()];
    const hai = giao({ listening: a, speaking: b });
    assert(JSON.stringify(hai?.giao?.map((x: any) => [x.ten, x.monNgan])) === JSON.stringify([[tenCua(a), ['L']], [tenCua(b), ['S']]]), `hai người: ${JSON.stringify(hai)}`);
    const mot = giao({ listening: a, speaking: a });
    assert(JSON.stringify(mot?.giao?.map((x: any) => [x.ten, x.monNgan])) === JSON.stringify([[tenCua(a), ['L', 'S']]]), `một người: ${JSON.stringify(mot)}`);
  }));
  /** Hai HV từ lớp `l` sắp sang lớp `den`; `phieu[i]` = HV thứ i có phiếu bàn giao. Trả dải và chuông của GVCN lớp đến. */
  const sapVao = (phieu: boolean[]) => {
    const l = lop(), den = lop(), gvcn = nguoi(); gan(l, nguoi()); gan(den, gvcn); xoaNho();
    const hv = phieu.map(() => em(l).sid);
    const r = lenh.raLenh(QL, { lopNguonId: l, boiCanh: 'giua-khoa', tuanChung: null, dongs: hv.map((studentId) => ({ studentId, huong: 'chuyen_lop', toClassId: den, tuan: addDays(T2, 14) })) });
    assert(!r.failed.length, `dựng: ${JSON.stringify(r.failed)}`);
    phieu.forEach((co, i) => { if (!co) conn.prepare(`UPDATE lenh_chuyen_lop SET han_gvcn = NULL WHERE student_id = ?`).run(hv[i]); });
    const tin = get(`SELECT title FROM notifications WHERE user_id = ? AND kind = 'sap_nhan'`, gvcn)?.title as string;
    return { l, den, gvcn, hv, dai: daiCua(gvcn, den).sapNhan, chuong: Number(/Sắp nhận (\d+)/.exec(tin ?? '')?.[1]) };
  };
  check('D22A-4b · hai HV sắp vào, một có phiếu bàn giao một không: dải và chuông cùng ghi 2; phần đã xác nhận chỉ tính HV có phiếu', thu(() => {
    const x = sapVao([true, false]);
    assert(x.chuong === 2, `chuông ${x.chuong}`);
    assert(x.dai?.n === 2 && x.dai.hv.length === 2, `dải: ${JSON.stringify(x.dai)}`);
    assert(x.dai.phieu === 1 && x.dai.daXacNhan === 0 && x.dai.lopXem === null, `phiếu: ${JSON.stringify(x.dai)}`);
    conn.prepare('UPDATE lenh_chuyen_lop SET xac_nhan_luc = ? WHERE student_id = ?').run(NOW, x.hv[0]);
    const sau = daiCua(x.gvcn, x.den).sapNhan;
    assert(sau.phieu === 1 && sau.daXacNhan === 1 && sau.lopXem === x.l, `đã xác nhận: ${JSON.stringify(sau)}`);
  }));
  check('D22A-4c · không HV nào có phiếu: dải vẫn ghi đủ HV, không phần bàn giao; HV đã vào lớp không phiếu vẫn không vào "Đã nhận" (N268 ②)', thu(() => {
    const x = sapVao([false, false]);
    assert(x.dai?.n === 2 && x.dai.phieu === 0, `dải: ${JSON.stringify(x.dai)}`);
    conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'da_chuyen', tuan_bat_dau = ? WHERE student_id IN (?, ?)`).run(T2, x.hv[0], x.hv[1]);
    const d = daiCua(x.gvcn, x.den); assert(d.sapNhan === null && d.daNhan === null, `đã vào: ${JSON.stringify([d.sapNhan, d.daNhan])}`);
  }));

  // ---------------------------------------------------------------- Việc 6 · SĐT tài khoản
  check('D22A-6a · đăng ký: SĐT gõ chữ hoặc thiếu số bị trả về; trống và số đúng vẫn nhận', thu(() => {
    const dk = (phone: unknown) => accounts.kiemDangKy({ email: `d22a.moi${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d22a', fullName: 'Người Thử', phone, branches: ['MB'] });
    for (const sai of ['không có', '0912 abc 345', '12345', '0912345678901234']) assert(/^Điện thoại: /.test(loiCua(() => dk(sai))?.message ?? '') && loiCua(() => dk(sai)).status === 400, `nhận "${sai}"`);
    assert(!loiCua(() => dk('không có')).message.includes('không có'), 'câu lỗi lặp lại chữ đã gõ');
    assert(dk('').phone === null && dk(undefined).phone === null && dk(' 0912  345.678 ').phone === '0912 345.678' && dk('+84 912 345 678').phone === '+84 912 345 678', 'trống / số đúng');
  }));
  check('D22A-6b · Quản trị sửa tài khoản: SĐT gõ chữ bị trả về, không ô nào đổi; số cũ sai không chặn khi lưu ô khác; xoá trống được', thu(() => {
    const u = nguoi(), hang = () => get('SELECT full_name t, phone s FROM users WHERE id = ?', u), sua = (o: object) => accounts.adminUpdateAccount(P.admin, u, o);
    const truoc = hang().t;
    assert(loiCua(() => sua({ fullName: 'Tên mới', phone: 'gọi sau' }))?.status === 400 && hang().t === truoc, 'nhận chữ');
    conn.prepare('UPDATE users SET phone = ? WHERE id = ?').run('số cũ sai', u);
    sua({ fullName: 'Tên mới', phone: 'số cũ sai' }); assert(hang().t === 'Tên mới' && hang().s === 'số cũ sai', 'số cũ chặn ô khác');
    sua({ phone: '0912345678' }); assert(hang().s === '0912345678', 'số đúng');
    sua({ phone: '' }); assert(hang().s === null, 'xoá trống');
  }));
}
