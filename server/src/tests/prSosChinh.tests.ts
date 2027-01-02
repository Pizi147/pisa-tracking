/**
 * PHÉP KIỂM PR SOS-chính (PTA 02/12, N87 · N91): việc chính "SOS · {HV}" có
 *  · "+ Thêm việc con" — việc tay `tasks.cha_loai = 'sos'` (`POST /mgmt-tasks` chaLoai 'sos'); GVCN / Head của HV; tính vào "còn n việc con"; việc chính Hoàn thành tay → không thêm;
 *  · Theo dõi — `viec_theo_doi` loai 'sos'; GVCN / Head thêm / bỏ, mỗi người tự bỏ mình; người theo dõi thấy tuyến ở "Đang theo dõi".
 * Đọc việc chính vẫn MỘT câu (theo dõi + việc con đi cùng câu). Mọi ghi trong giao dịch huỷ.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrSosChinhTests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  const sc: any = await import('../yThuc/sosCha.ts');
  const mt: any = await import('../worklist/mgmttasks.ts');
  const ty: any = await import('../yThuc/tuyen.ts');
  const ht: any = await import('../worklist/hoanThanh.ts');
  const xoaHV: any = await import('../students/xoaHocVien.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const at: any = await import('../fasttrack/attempts.ts');
  const perms: any = await import('../permissions.ts');
  const ac: any = await import('../platform/accounts.ts');
  const ca: any = await import('../cases/cases.ts');
  const bl: any = await import('../worklist/binhLuan.ts');
  const tn: any = await import('../platform/timNguoi.ts');
  const cl: any = await import('../cases/caseLop.ts');
  const { xoaNho, soCauSql, trongBoNho, voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const dem = <T>(fn: () => T): { x: T; n: number } => { xoaNho(); const s0 = soCauSql(); const x = trongBoNho(fn); return { x, n: soCauSql() - s0 }; };
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown) => { try { fn(); return 200; } catch (e: any) { return e?.status ?? 500; } };
  console.log('\nPR SOS-chính · việc chính SOS: + Thêm việc con, Theo dõi');

  const luot = (conn.prepare(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
      JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101'
      LEFT JOIN viec_sos_cha vc ON vc.attempt_id = a.id WHERE vc.xong_luc IS NULL AND COALESCE(a.kind, 'mock') = 'mock' ORDER BY x.attempt_id LIMIT 1`).get() as any)?.id as number;
  const doc = (p: any) => sc.chaCuaLuot([luot], p).get(luot);

  check('SOSC-1 · + Thêm việc con: GVCN tạo việc tay dưới việc chính, vào "còn n việc con"; GVBM / Head chi nhánh khác 403; Hoàn thành tay vẫn thêm được (N283)', () => thu(() => {
    assert(luot, 'seed: cần lượt SOS của HV MB FT 101, việc chính chưa Hoàn thành');
    const c0 = doc(P.coreTeacher);
    assert(c0.quanViecCon && c0.coTheSua && c0.viecCon.length === 0, `GVCN quản việc con: ${JSON.stringify({ q: c0.quanViecCon, s: c0.coTheSua, n: c0.viecCon.length })}`);
    const tao = (p: any, k: string) => mt.createMgmtTask(p, { title: 'Gọi lại PH sau buổi họp', chaLoai: 'sos', chaId: luot, assigneeUserId: P.lrTeacher.userId, idempotencyKey: k });
    assert(ma(() => tao(P.subjectTeacher, 'sosc-gvbm')) === 403, 'GVBM không phải GVCN thêm được việc con việc chính');
    assert(ma(() => tao(P.cpManager, 'sosc-cp')) === 403, 'Head chi nhánh khác thêm được việc con');
    const v = tao(P.coreTeacher, 'sosc-gvcn');
    const c1 = doc(P.coreTeacher);
    assert(c1.viecCon.length === 1 && c1.viecCon[0].id === v.id && c1.viecCon[0].nguoi, `viecCon: ${JSON.stringify(c1.viecCon)}`);
    assert(c1.conMo === c0.conMo + 1, `còn n việc con: ${c0.conMo} → ${c1.conMo}`);
    const r = conn.prepare('SELECT cha_loai, cha_id, branch_id FROM tasks WHERE id = ?').get(v.id) as any;
    assert(r.cha_loai === 'sos' && r.cha_id === luot && r.branch_id === c1.branchId, JSON.stringify(r));
    assert(ma(() => mt.mgmtTaskDetail(P.coreTeacher, v.id)) === 200 && ma(() => mt.mgmtTaskDetail(P.lrTeacher, v.id)) === 200, 'GVCN / người nhận không mở được việc con');
    sc.hoanThanhCha(P.coreTeacher, luot, {});
    assert(doc(P.coreTeacher).quanViecCon && ma(() => tao(P.coreTeacher, 'sosc-xong')) === 200 && doc(P.coreTeacher).trangThai === 'xong', 'việc chính Hoàn thành tay: thêm được việc con, giữ xong (N283)');
  }));

  check('SOSC-2 · Theo dõi việc chính: GVCN thêm / bỏ (lịch sử có tên), GVBM khác 403, người theo dõi tự bỏ được; thấy tuyến ở Đang theo dõi', () => thu(() => {
    const ai = P.lrTeacher.userId;
    assert(ma(() => sc.themTheoDoiCha(P.subjectTeacher, luot, { userIds: [ai] })) === 403, 'GVBM thêm được người theo dõi việc chính');
    const c = sc.themTheoDoiCha(P.coreTeacher, luot, { userIds: [ai] });
    assert(c.theoDoi.some((x: any) => x.id === ai && x.ten), `theoDoi: ${JSON.stringify(c.theoDoi)}`);
    const l = c.lichSu.find((x: any) => x.truong === 'theo_doi' && x.moi === String(ai));
    assert(l && l.ten && l.nguoi, `lịch sử theo dõi: ${JSON.stringify(l)}`);
    const td = ty.theoDoiTuyen(P.lrTeacher).tuyen;
    assert(td.some((x: any) => x.loai === 'phoi_hop' && x.khoa === String(luot)), `Đang theo dõi thiếu tuyến lượt ${luot}: ${td.map((x: any) => `${x.loai}:${x.khoa}`)}`);
    assert(ma(() => sc.boTheoDoiCha(P.subjectTeacher, luot, ai)) === 403, 'GVBM bỏ được người theo dõi khác');
    const sau = sc.boTheoDoiCha(P.lrTeacher, luot, ai);
    assert(!sau.theoDoi.some((x: any) => x.id === ai) && sau.lichSu.some((x: any) => x.truong === 'theo_doi' && x.cu === String(ai)), 'tự bỏ theo dõi không ghi');
  }));

  check('SOSC-6 · N470 (sửa N258): việc chính SOS theo dõi mặc định = GVCN · GVBM lớp · TVV · Head CN · GĐCN (tính khi đọc, không dòng), trừ người phụ trách; GVBM / TVV đang giữ một bước vẫn có tên, gắn `giu` (N494 ④); tự bỏ / tự thêm lại = lịch sử; dòng cũ giữ', () => thu(() => {
    const c = doc(P.mbManager), hd = P.mbManager.userId;
    const head = c.theoDoi.find((x: any) => x.id === hd);
    assert(head?.nguon === 'mac_dinh' && head.vai === 'head' && head.ten, `Head CN không theo dõi mặc định: ${JSON.stringify(c.theoDoi)}`);
    assert(c.theoDoi.filter((x: any) => x.nguon === 'mac_dinh').every((x: any) => ['head', 'gdcn', 'gvcn', 'gv', 'tvv'].includes(x.vai)), `mặc định ngoài GVCN · GVBM · TVV · Head · GĐCN: ${JSON.stringify(c.theoDoi)}`);
    assert(!c.theoDoi.some((x: any) => x.id === c.phuTrach?.id), 'người phụ trách theo dõi việc của chính mình');
    /* Seed: ba GVBM của MB FT 101, hai người giữ Case của lượt (đã thấy SOS ở "Của tôi"), người còn lại không giữ bước nào. */
    const gvbm = (conn.prepare(`SELECT DISTINCT ta.user_id AS u, EXISTS (SELECT 1 FROM case_signals g JOIN sos_cases k ON k.id = g.case_id WHERE g.attempt_id = ?1 AND g.status != 'withdrawn' AND k.status != 'done' AND k.owner_user_id = ta.user_id) AS giu
      FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id AND c.code = 'MB FT 101' WHERE ta.status = 'active' AND ta.user_id != ?2`).all(luot, P.coreTeacher.userId) as any[]);
    assert(gvbm.some((g) => g.giu) && gvbm.some((g) => !g.giu), `seed: cần GVBM giữ Case và GVBM không giữ bước: ${JSON.stringify(gvbm)}`);
    for (const g of gvbm) assert(c.theoDoi.some((x: any) => x.id === g.u && x.vai === 'gv' && !!x.giu === !!g.giu), `GVBM ${g.u} (giữ Case: ${g.giu}) theo dõi: ${JSON.stringify(c.theoDoi)}`);
    const gvGiu = perms.loadPrincipal(gvbm.find((g) => g.giu)!.u);
    assert(ma(() => sc.themTheoDoiCha(gvGiu, luot, { userIds: [gvGiu.userId] })) === 200 && !conn.prepare(`SELECT 1 FROM viec_theo_doi WHERE loai = 'sos' AND ref_id = ?`).get(luot), 'GVBM đang giữ bước (đã theo dõi mặc định) tự thêm mình mà sinh dòng');
    const bo = sc.boTheoDoiCha(P.mbManager, luot, hd);
    assert(!bo.theoDoi.some((x: any) => x.id === hd) && bo.lichSu.some((l: any) => l.truong === 'theo_doi' && l.cu === String(hd)), `Head tự bỏ: ${JSON.stringify(bo.theoDoi)}`);
    const lai = sc.themTheoDoiCha(P.mbManager, luot, { userIds: [hd] });
    assert(lai.theoDoi.some((x: any) => x.id === hd && x.nguon === 'mac_dinh'), `Head tự thêm lại: ${JSON.stringify(lai.theoDoi)}`);
    assert(!conn.prepare(`SELECT 1 FROM viec_theo_doi WHERE loai = 'sos' AND ref_id = ?`).get(luot), 'người mặc định thêm dòng viec_theo_doi');
    /* Dòng `viec_theo_doi` cũ (vd. nguồn tag) vẫn hiện; tự bỏ = xoá dòng + lịch sử. */
    conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('sos', ?, ?, 'tag', ?, ?)`).run(luot, gvGiu.userId, hd, new Date().toISOString());
    assert(doc(P.coreTeacher).theoDoi.some((x: any) => x.id === gvGiu.userId), 'dòng theo dõi cũ không hiện');
    assert(!sc.boTheoDoiCha(gvGiu, luot, gvGiu.userId).theoDoi.some((x: any) => x.id === gvGiu.userId), 'tự bỏ dòng cũ không ẩn');
  }));

  check('SOSC-7 · N253 ②: Head · GĐCN · QT cùng chi nhánh xem + SỬA Case; TVV · CX · Admin chỉ XEM (sửa 403, không theo dõi); khác chi nhánh · BPXL · GV ngoài lớp 403', () => thu(() => {
    const cs = (conn.prepare(`SELECT sc.id, sc.student_id AS sid, sc.attempt_id AS aid, e.class_id AS lop FROM sos_cases sc JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active'
      JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101' WHERE sc.status != 'done' AND sc.attempt_id IS NOT NULL ORDER BY sc.id LIMIT 1`).get() as any);
    assert(cs, 'seed: cần Case đang mở có lượt của HV MB FT 101');
    let k = 0;
    const tao = (role: string, cn: string) => perms.loadPrincipal(ac.createAccount(P.admin, { email: `n253.${++k}${ac.EMAIL_SUFFIX}`, password: 'matkhau-n253', fullName: `Thử N253 ${role}`, roles: [{ role, branches: [cn] }] }).userId);
    const xem: [string, any, boolean][] = [['Head', P.mbManager, true], ['GĐCN', tao('branch_director', 'MB'), true], ['QT', P.admin, true],
      ['TVV', tao('consultant', 'MB'), false], ['CX', tao('cx', 'MB'), false], ['Admin', tao('office_admin', 'MB'), false]];
    for (const [ten, p, sua] of xem) {
      const d = (() => { try { return ca.caseDetail(p, cs.id); } catch (e: any) { throw new Error(`${ten} không xem được Case: ${e?.status} ${e?.message}`); } })();
      assert(!!d.viewer?.canEdit === sua, `${ten} canEdit = ${d.viewer?.canEdit}`);
      const m = ma(() => ca.suaCase(p, cs.id, { summary: 'N253 ② thử sửa Case theo quyền vai' }));
      assert(sua ? m !== 403 : m === 403, `${ten} sửa Case: ${m}`);   // N253 ②: Head · GĐCN · QT giữ SOS_EDIT; TVV · CX · Admin chỉ xem
      assert(!!doc(p)?.coTheSua === sua, `${ten} sửa việc chính SOS: ${!sua}`);   // N253 ② · N203: CX thuần chỉ xem việc chính
      const mt = (cl.caseCuaLuot(p, { id: cs.aid, class_id: cs.lop, student_id: cs.sid }) ?? null) as any[] | null;
      assert(Array.isArray(mt) && mt.some((x) => x.id === cs.id), `${ten} không thấy Case ở hồ sơ MT: ${JSON.stringify(mt?.map((x) => x.id))}`);
    }
    assert(!conn.prepare(`SELECT 1 FROM viec_theo_doi WHERE loai IN ('case', 'sos') AND user_id IN (SELECT value FROM json_each(?))`).get(JSON.stringify(xem.slice(3).map(([, p]) => p.userId))), 'TVV / CX / Admin bị thêm vào theo dõi');
    const gvNgoai = (conn.prepare(`SELECT ta.user_id AS id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id AND c.branch_id = (SELECT branch_id FROM classes WHERE id = ?)
      WHERE ta.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ?) AND NOT EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ta.user_id AND r.key != 'teacher')
      ORDER BY ta.user_id LIMIT 1`).get(cs.lop, cs.lop) as any)?.id;
    assert(gvNgoai, 'seed: cần GV cùng chi nhánh không dạy lớp HV');
    const chan: [string, any][] = [['Head khác CN', P.cpManager], ['TVV khác CN', tao('consultant', 'CP')], ['Admin khác CN', tao('office_admin', 'CP')],
      ['BPXL', tao('scheduler', 'MB')], ['GV ngoài lớp', perms.loadPrincipal(gvNgoai)]];
    for (const [ten, p] of chan) assert(ma(() => ca.caseDetail(p, cs.id)) === 403, `${ten} xem được Case`);
  }));

  check('SOSC-3 · số câu: đọc việc chính không thêm câu (theo dõi + việc con cùng câu); thêm theo dõi · thêm việc con có trần', () => thu(() => {
    const doc1 = dem(() => doc(P.coreTeacher));
    const them = dem(() => sc.themTheoDoiCha(P.coreTeacher, luot, { userIds: [P.lrTeacher.userId] }));
    const con = dem(() => mt.createMgmtTask(P.coreTeacher, { title: 'Việc con đo câu', chaLoai: 'sos', chaId: luot, idempotencyKey: 'sosc-dem' }));
    console.log(`    đọc việc chính ${doc1.n} câu · thêm theo dõi ${them.n} · thêm việc con ${con.n}`);
    assert(doc1.n <= TRAN.doc && them.n <= TRAN.theoDoi && con.n <= TRAN.con, `vượt trần: đọc ${doc1.n}/${TRAN.doc} · theo dõi ${them.n}/${TRAN.theoDoi} · việc con ${con.n}/${TRAN.con}`);
  }));

  check('SOSC-4 · xoá HV: việc con tay của việc chính tách khỏi lượt (cha_id NULL — việc của người nhận giữ), theo dõi / lịch sử / Kết quả loai sos xoá; khôi phục thùng rác → trở lại đủ', () => thu(() => {
    const v = mt.createMgmtTask(P.coreTeacher, { title: 'Việc con trước khi xoá HV', chaLoai: 'sos', chaId: luot, assigneeUserId: P.lrTeacher.userId, idempotencyKey: 'sosc-xoa' });
    sc.themTheoDoiCha(P.coreTeacher, luot, { userIds: [P.lrTeacher.userId] });
    ht.suaKetQuaRieng(P.coreTeacher, 'sos', luot, { khoi: 'ket_qua', noiDung: 'Đã gọi PH, hẹn họp', noiDungCu: '' });
    const n = (sql: string) => (conn.prepare(sql).get(luot) as any).n as number;
    const dem = () => ({
      con: n(`SELECT COUNT(*) n FROM tasks WHERE cha_loai = 'sos' AND cha_id = ?`), td: n(`SELECT COUNT(*) n FROM viec_theo_doi WHERE loai = 'sos' AND ref_id = ?`),
      ls: n(`SELECT COUNT(*) n FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?`), kq: n(`SELECT COUNT(*) n FROM viec_ket_qua WHERE loai = 'sos' AND ref_id = ?`),
    });
    const truoc = dem();
    assert(truoc.con >= 1 && truoc.td >= 1 && truoc.ls >= 1 && truoc.kq === 1, `dữ liệu trước xoá: ${JSON.stringify(truoc)}`);
    const em = conn.prepare('SELECT s.id, s.student_code FROM assessment_attempts a JOIN students s ON s.id = a.student_id WHERE a.id = ?').get(luot) as any;
    const x = xoaHV.xoaHocVien(P.admin, em.id, { maXacNhan: em.student_code });
    const sau = dem();
    assert(!sau.con && !sau.td && !sau.ls && !sau.kq, `còn dữ liệu loai sos của lượt đã xoá: ${JSON.stringify(sau)}`);
    const t = conn.prepare('SELECT cha_loai, cha_id FROM tasks WHERE id = ?').get(v.id) as any;
    assert(t && t.cha_loai === 'sos' && t.cha_id === null, `việc con của người nhận phải còn, tách khỏi lượt: ${JSON.stringify(t)}`);
    rac.khoiPhucRac(P.admin, x.thungRacId);
    xoaNho();
    assert(JSON.stringify(dem()) === JSON.stringify(truoc), `khôi phục chưa đủ: ${JSON.stringify(dem())} ≠ ${JSON.stringify(truoc)}`);
    assert(doc(P.coreTeacher).viecCon.some((y: any) => y.id === v.id), 'khôi phục em → việc con chưa gắn lại việc chính');
  }));

  check('SOSC-5 · huỷ lượt: việc con tay của việc chính KHÔNG tự dừng; người nhận có tin "Việc chính đã huỷ · {việc}" (một tin, gửi lại không nhân đôi)', () => thu(() => {
    const v = mt.createMgmtTask(P.coreTeacher, { title: 'Việc con trước khi huỷ lượt', chaLoai: 'sos', chaId: luot, assigneeUserId: P.lrTeacher.userId, idempotencyKey: 'sosc-huy' });
    const tin = () => conn.prepare(`SELECT title, body FROM notifications WHERE user_id = ? AND kind = 'giao_viec' AND dedup_key LIKE ?`).all(P.lrTeacher.userId, `gv:van_hanh:${v.id}:huy_cha:%`) as any[];
    assert(!tin().length, 'đã có tin huỷ trước khi huỷ');
    let loi = ''; try { at.huyLuot(P.admin, luot, { lyDo: 'Kiểm SOSC-5' }); } catch (e: any) { loi = e?.message ?? String(e); }
    assert(!loi, `huỷ lượt lỗi: ${loi}`);
    const ds = tin();
    assert(ds.length === 1 && ds[0].title === 'Việc chính đã huỷ · Việc con trước khi huỷ lượt' && /đã huỷ/.test(ds[0].body ?? ''), `tin: ${JSON.stringify(ds)}`);
    const t = conn.prepare('SELECT progress, cha_id FROM tasks WHERE id = ?').get(v.id) as any;
    assert(t.progress === 'not_started' && t.cha_id === luot, `việc con bị đổi khi huỷ lượt: ${JSON.stringify(t)}`);
  }));

  check('SOSC-RC12 · Lead BPXL thấy tuyến Phối hợp (bước Xếp lịch họp) mở việc con tay dưới SOS: đọc đủ mô tả / kết quả / tệp, đọc + trả lời bình luận, không ghi (N152 · N267)', () => thu(() => {
    const l2 = (conn.prepare(`SELECT x.attempt_id AS id FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id
        WHERE mp.phan = 'xep_lich' AND mp.trang_thai = 'mo' AND x.attempt_id IS NOT NULL ORDER BY mp.id LIMIT 1`).get() as any)?.id as number;
    assert(l2, 'seed: cần lượt SOS có phần Xếp lịch họp đang mở');
    const lead = perms.loadPrincipal(ac.createAccount(P.admin, { email: `sosc.lead.bpxl${ac.EMAIL_SUFFIX}`, password: 'matkhau-sosc-lead', fullName: 'SOSC Lead BPXL',
      roles: [{ role: 'scheduler', branches: [] }] }).userId as number);
    assert(ma(() => ty.kiemXemTuyen(lead, { loai: 'phoi_hop', khoa: String(l2) })) === 200, 'seed: Lead BPXL phải thấy khung tuyến Phối hợp có bước Xếp lịch họp');
    const v = mt.createMgmtTask(P.admin, { title: 'Việc con SOS có chữ riêng', chaLoai: 'sos', chaId: l2, assigneeUserId: P.lrTeacher.userId, idempotencyKey: 'sosc-rc12' });
    conn.prepare(`UPDATE tasks SET note = 'Mô tả riêng về HV' WHERE id = ?`).run(v.id);
    conn.prepare(`INSERT INTO viec_ket_qua (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('van_hanh', ?, 'Kết quả riêng', ?, '2026-12-15T00:00:00Z')`).run(v.id, P.admin.userId);
    conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at) VALUES ('task', ?, 'link', 'https://example.com/sosc', 'Biên bản', ?, '2026-12-15T00:00:00Z')`).run(v.id, P.admin.userId);
    xoaNho();
    const d = mt.mgmtTaskDetail(lead, v.id);
    assert(d.id === v.id && d.note === 'Mô tả riêng về HV' && d.ketQua?.noiDung === 'Kết quả riêng' && d.tep.length === 1, `Lead BPXL phải đọc đủ: ${JSON.stringify({ n: d.note, kq: d.ketQua, tep: d.tep.length })}`);
    assert(!Object.entries(d.viewer).some(([k, x]) => k.startsWith('can') && k !== 'canNhanBan' && x === true) && d.viewer.canNhanBan && d.coTheSuaKetQua === false, 'Lead BPXL: không cờ ghi, nhân bản được (N639)');
    assert(mt.ketQuaVh(lead, v.id).ketQua?.noiDung === 'Kết quả riêng' && mt.ketQuaVh(lead, v.id).coThe === false, 'ketQuaVh: đọc được, không sửa');
    assert(ma(() => mt.taskOwnerAccess(v.id).requireView(lead)) === 200 && ma(() => mt.taskOwnerAccess(v.id).requireEdit(lead)) === 403, 'tệp: xem / tải được, không thêm / xoá');
    assert(ma(() => bl.dsBinhLuan(lead, 'van_hanh', v.id)) === 200, 'Lead BPXL đọc bình luận');
    const r = bl.vietBinhLuan(lead, 'van_hanh', v.id, { noiDung: 'BPXL trả lời' }); xoaNho();
    assert(bl.dsBinhLuan(lead, 'van_hanh', v.id).some((x: any) => x.id === r.id), 'Lead BPXL viết / trả lời bình luận');
    assert(ma(() => mt.updateMgmtTask(lead, v.id, { progress: 'done' })) === 403, 'Lead BPXL ghi được việc con');
  }));

  check('SOSC-N267 · "+ Việc con" dưới SOS giao được cho TVV / Lead BPXL: ô chọn người có họ, máy chủ nhận', () => thu(() => {
    const lead = perms.loadPrincipal(ac.createAccount(P.admin, { email: `sosc.n267.bpxl${ac.EMAIL_SUFFIX}`, password: 'matkhau-sosc-n267', fullName: 'SOSC N267 BPXL',
      roles: [{ role: 'scheduler', branches: [] }] }).userId as number);
    const tvv = perms.loadPrincipal(ac.createAccount(P.admin, { email: `sosc.n267.tvv${ac.EMAIL_SUFFIX}`, password: 'matkhau-sosc-n267', fullName: 'SOSC N267 TVV',
      roles: [{ role: 'consultant', branches: ['MB'] }] }).userId as number);
    const cn = sc.chaCuaLuot([luot], P.admin).get(luot)!.branchId as number;
    for (const [u, ten] of [[tvv, 'TVV'], [lead, 'Lead BPXL']] as const) {
      const ds = tn.timNguoi(P.admin, { moiVai: true, chiNhanh: cn, q: conn.prepare('SELECT full_name AS n FROM users WHERE id = ?').get(u.userId).n });
      assert(ds.some((x: any) => x.id === u.userId), `${ten} phải có trong ô chọn người (chi nhánh ${cn})`);
      const v = mt.createMgmtTask(P.admin, { title: `Việc con cho ${ten}`, chaLoai: 'sos', chaId: luot, assigneeUserId: u.userId, idempotencyKey: `sosc-n267-${ten}` });
      assert(conn.prepare('SELECT assignee_user_id AS a FROM tasks WHERE id = ?').get(v.id).a === u.userId, `${ten} phải nhận việc con`);
      assert(mt.mgmtTaskDetail(u, v.id).id === v.id, `${ten} mở được việc con của mình`);
    }
  }));

  /* PR-47 (② · (b) · (c) · ⑤). */
  check('PR47-1 · việc con SOS: tin người nhận "Việc mới · …" (không "Đổi người phụ trách"); GĐCN chi nhánh KHÔNG tự Theo dõi việc con SOS / việc tay (N258); thêm ở việc con → gắn vào việc chính SOS (N283)', () => thu(() => {
    const c = doc(P.coreTeacher);
    /* Người nhận phải có vai ở chi nhánh việc (tin chỉ tới người còn vai ở đó). */
    const [gd, pt] = (conn.prepare(`SELECT DISTINCT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
      WHERE ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL AND ur.branch_id = ? AND r.key = 'teacher' AND ur.user_id != ? ORDER BY ur.user_id LIMIT 2`)
      .all(c.branchId, P.coreTeacher.userId) as any[]).map((r) => r.id as number);
    assert(gd && pt, 'seed: cần hai GV khác ở chi nhánh HV');
    conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', '2099-01-01T00:00:00Z' FROM roles WHERE key = 'branch_director'`).run(gd, c.branchId);
    xoaNho();
    const v = mt.createMgmtTask(P.coreTeacher, { title: 'PR47 gọi PH', chaLoai: 'sos', chaId: luot, assigneeUserId: pt, idempotencyKey: 'pr47-1' });
    const tin = conn.prepare(`SELECT user_id u, title FROM notifications WHERE kind = 'giao_viec' AND dedup_key LIKE ?`).all(`gv:van_hanh:${v.id}:giao:%`) as any[];
    assert(tin.some((r) => r.u === pt) && tin.every((r) => r.title === 'Việc mới · PR47 gọi PH'), `tin giao: ${JSON.stringify(tin)} · người nhận ${pt}`);
    const td = (conn.prepare(`SELECT user_id FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ?`).all(v.id) as any[]).map((r) => r.user_id);
    assert(!td.includes(gd), `GĐCN tự theo dõi việc con SOS: ${JSON.stringify(td)}`);
    /* N283 (PTA 20/12, thay PR-47 ①): việc con có "+ Việc con", việc mới gắn vào việc chính SOS — tuyến vẫn hai tầng. */
    assert(mt.mgmtTaskDetail(P.coreTeacher, v.id).viewer.canThemCon === true, 'việc con SOS thiếu "+ Việc con"');
    const them = mt.createMgmtTask(P.coreTeacher, { title: 'PR47 thêm ở việc con', parentTaskId: v.id, assigneeUserId: pt, due: '2099-01-01', idempotencyKey: 'pr47-1c' });
    const dThem = conn.prepare('SELECT parent_task_id p, cha_loai l, cha_id i FROM tasks WHERE id = ?').get(them.id) as any;
    assert(dThem.p === null && dThem.l === 'sos' && dThem.i === luot, `không gắn vào việc chính SOS: ${JSON.stringify(dThem)}`);
    mt.xoaViec(P.coreTeacher, them.id);
    /* Xoá (Hoàn tác thêm việc con) rút tin giao của id đó — id dùng lại không mở tin cũ. */
    const ch = mt.createMgmtTask(P.coreTeacher, { title: 'PR47 con 2', chaLoai: 'sos', chaId: luot, assigneeUserId: pt, idempotencyKey: 'pr47-1e' });
    const tinCh = () => conn.prepare(`SELECT 1 FROM notifications WHERE dedup_key LIKE ?`).get(`gv:van_hanh:${ch.id}:%`);
    assert(tinCh(), 'seed: việc cháu phải có tin giao');
    mt.xoaViec(P.coreTeacher, ch.id);
    assert(!tinCh(), 'xoá việc còn tin giao của id cũ');
    /* Việc con SOS tạo chưa có người → giao lần đầu qua Đổi người: "Việc mới", không "Đổi người phụ trách". */
    const trong = mt.createMgmtTask(P.coreTeacher, { title: 'PR47 chưa người', chaLoai: 'sos', chaId: luot, idempotencyKey: 'pr47-1d' });
    mt.editMgmtTask(P.coreTeacher, trong.id, { assigneeUserId: pt });
    const tinTrong = conn.prepare(`SELECT title FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`).all(pt, `gv:van_hanh:${trong.id}:giao:%`) as any[];
    assert(tinTrong.length === 1 && tinTrong[0].title === 'Việc mới · PR47 chưa người', `giao lần đầu: ${JSON.stringify(tinTrong)}`);
    /* Việc tay thường (không dưới SOS) vẫn có GĐCN theo dõi (L04). */
    const vt = mt.createMgmtTask(P.coreTeacher, { title: 'PR47 việc tay', branchId: c.branchId, assigneeUserId: pt, due: '2099-01-01', idempotencyKey: 'pr47-1b' });
    assert(vt.theoDoi.some((x: any) => x.id === gd), `việc tay thường mất GĐCN theo dõi: ${JSON.stringify(vt.theoDoi)}`);
    /* N258 (PTA 17/12): việc con của việc tay cũng không tự thêm GĐCN; việc chính việc tay vẫn còn "+ Việc con". */
    const vc = mt.createMgmtTask(P.coreTeacher, { title: 'PR47 con việc tay', parentTaskId: vt.id, assigneeUserId: pt, due: '2099-01-01', idempotencyKey: 'pr47-1f' });
    assert(!vc.theoDoi.some((x: any) => x.id === gd && x.nguon !== 'viec_chinh'), `GĐCN tự theo dõi việc con việc tay: ${JSON.stringify(vc.theoDoi)}`);
    assert(vc.viewer.canThemCon === true, 'việc con việc tay thiếu "+ Việc con" (N283)');
  }));

  check('PR47-2 · (b) GET /tuyen trả `nguoiIds` (người có bước); ô giao việc `uuTien` đưa họ lên đầu trước khi cắt 20 — id ngoài phạm vi không thêm người', () => thu(() => {
    const c = doc(P.coreTeacher);
    const t1 = ty.dungTuyen(P.coreTeacher, ty.docKhoaTuyen('phoi_hop', String(luot)));
    assert(Array.isArray(t1.nguoiIds) && t1.nguoiIds.length > 0 && t1.nguoiIds.every((x: unknown) => Number.isInteger(x)), `nguoiIds: ${JSON.stringify(t1.nguoiIds)}`);
    const goc = tn.timNguoi(P.coreTeacher, { moiVai: true, chiNhanh: c.branchId, q: '' });
    assert(goc.length >= 2, 'seed: cần ≥ 2 người ở chi nhánh');
    const cuoi = goc[goc.length - 1].id;
    const ut = tn.timNguoi(P.coreTeacher, { moiVai: true, chiNhanh: c.branchId, q: '', uuTien: [cuoi, 999999999] });
    assert(ut[0].id === cuoi && ut.length === goc.length && !ut.some((r: any) => r.id === 999999999), `uuTien: ${JSON.stringify(ut.slice(0, 3).map((r: any) => r.id))}`);
    assert(JSON.stringify(ut.slice(1).map((r: any) => r.id)) === JSON.stringify(goc.slice(0, -1).map((r: any) => r.id)), 'phần còn lại giữ thứ tự chữ cái');
  }));

  check('PR47-4 · (e) Hoàn tác Dừng hẳn (khép cả việc con) mở lại việc con / cháu vừa khép cùng, rút tin "Dừng hẳn"; việc con đã xong trước đó giữ nguyên', () => thu(() => {
    const c = doc(P.coreTeacher);
    const me = P.coreTeacher.userId;
    const tao = (title: string, o: object) => mt.createMgmtTask(P.coreTeacher, { title, assigneeUserId: me, due: '2099-01-01', idempotencyKey: `pr47-4 ${title}`, ...o });
    const cha = tao('cha', { branchId: c.branchId });
    const khac = (conn.prepare(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
      WHERE ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL AND ur.branch_id = ? AND r.key = 'teacher' AND ur.user_id != ? ORDER BY ur.user_id LIMIT 1`).get(c.branchId, me) as any).id as number;
    const con = tao('con', { parentTaskId: cha.id, assigneeUserId: khac });
    const tinDung = () => conn.prepare(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`).get(khac, `gv:van_hanh:${con.id}:dung:%`) as any;
    const chau = tao('cháu', { parentTaskId: cha.id });
    conn.prepare('UPDATE tasks SET parent_task_id = ? WHERE id = ?').run(con.id, chau.id);   // việc cháu CŨ (trước tuyến hai tầng)
    const daXong = tao('con xong', { parentTaskId: cha.id });
    mt.updateMgmtTask(P.coreTeacher, daXong.id, { progress: 'done' });
    const tienDo = (id: number) => (conn.prepare('SELECT progress FROM tasks WHERE id = ?').get(id) as any).progress;
    /* N273 c15: việc tay không còn Dừng hẳn — logic khép cây còn ở việc tuyến: dựng việc cha thành việc tuyến. */ conn.prepare(`UPDATE tasks SET source_type = 'tuyen' WHERE id = ?`).run(cha.id);
    const d = voiXacNhan(() => mt.updateMgmtTask(P.coreTeacher, cha.id, { progress: 'stopped', reason: 'thử' }));
    assert(tienDo(con.id) === 'stopped' && tienDo(chau.id) === 'stopped', 'seed: Dừng hẳn chưa khép cùng việc con / cháu');
    assert(tinDung().n === 1, 'seed: người giữ việc con phải có tin "Dừng hẳn"');
    mt.updateMgmtTask(P.coreTeacher, cha.id, { progress: 'not_started', nhanh: true, phienBan: d.updatedAt });
    const ra = [cha, con, chau, daXong].map((x) => tienDo(x.id)).join();
    assert(ra === 'not_started,not_started,not_started,done', `sau Hoàn tác: ${ra}`);
    assert(tinDung().n === 0, 'Hoàn tác còn tin "Dừng hẳn" ở chuông người giữ việc con');
  }));

  const lc: any = await import('../classes/lenhChuyen.ts');
  const { HttpError } = await import('../util.ts');
  check('PR47-3 · ⑤ lỗi thi hành lệnh chuyển lớp: lỗi luật giữ câu, lỗi kỹ thuật (SQL) không lộ ra chuông / lệnh', () => {
    assert(lc.chuLoi(new HttpError(400, 'Lớp đích đã đủ chỗ.')) === 'Lớp đích đã đủ chỗ.', 'lỗi luật mất câu');
    const goc = console.error; console.error = () => {};
    try { assert(!/SQLITE|column/i.test(lc.chuLoi(new Error('SQLITE_ERROR: no such column: x'))), 'lộ lỗi SQL'); } finally { console.error = goc; }
  });
}
/** Trần câu = đo + đệm (02/12: đọc 11 — như trước PR, theo dõi + việc con đi cùng câu · thêm theo dõi 26 = đọc + kiểm người + ghi + đọc lại · thêm việc con 42 — đường `POST /mgmt-tasks` sẵn có). */
const TRAN = { doc: 15, theoDoi: 36, con: 52 };   // N573: việc con +1 câu (Mô tả + tệp của việc chính) · Đợt 60a: thêm người theo dõi +2 câu (gỡ và đọc "Bỏ theo dõi" cả tuyến);   // Đợt 33c (N470): +1 mỗi lần đọc việc chính — phân công GV (`phanCongDangHoatDong`), nhớ theo tiến trình nên chỉ lần đọc đầu / sau lần ghi trong phép kiểm;   // Đợt 10 (N326): việc con +1 câu bảng giờ hạn
