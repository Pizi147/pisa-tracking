/**
 * PR-64 (đợt dọn sau N273, `docs/superpowers/specs/2026-12-18-n273/ke-hoach-don.md` mục PR-64): 5 đề xuất PTA + 4 câu chủ SP chốt 17/12 + 2 lỗi K5 (khop-khac-pr62).
 * Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { emailThu } from '../seed/emailThu.ts';

const REPO = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), '..');

export async function runPrDon64Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  const mt: any = await import('../worklist/mgmttasks.ts');
  const cases: any = await import('../cases/cases.ts');
  const intake: any = await import('../classes/intake.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { headGdcnO } = await import('../worklist/nguoiNhan.ts');
  const { khoiPhucRac } = await import('../platform/khoiPhucRac.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nPR-64 · đợt dọn N273: việc tay (Khẩn, Xoá báo, quá hạn gộp, GĐCN, dừng cũ, việc con, theo dõi) · K5 kết quả PA / Chốt Case');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r/g, '');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const xem = (p: any, id: number): any => { xoaNho(); return mt.mgmtTaskDetail(p, id); };
  const viecGv = (ten: string, han = addDays(TODAY, 5)) =>
    mt.createMgmtTask(P.mbManager, { title: ten, group: 'teacher', assigneeUserId: P.coreTeacher.userId, due: han }).id as number;
  const con = (cha: number, ten: string, nguoi = P.w1Teacher.userId, han = addDays(TODAY, 4)) => {
    xoaNho(); return mt.createMgmtTask(P.mbManager, { title: ten, parentTaskId: cha, assigneeUserId: nguoi, due: han }).id as number;
  };

  check('PR-64 · Khẩn ở việc con: người giữ việc chính bật / tắt được (nút + máy chủ); người nhận việc con thì không', thu(() => {
    const id = viecGv('Don64 Khẩn việc con');
    const c = con(id, 'Con Khẩn');
    assert(xem(P.coreTeacher, c).viewer.canKhan === true, 'người giữ việc chính thấy nút Khẩn');
    assert(ma(() => mt.datKhanVh(P.coreTeacher, c, true, false)) === 200, 'người giữ việc chính bật Khẩn được');
    assert(xem(P.w1Teacher, c).viewer.canKhan === false && ma(() => mt.datKhanVh(P.w1Teacher, c, false, true)) === 403, 'người nhận việc con không đổi Khẩn');
  }));

  check('PR-64 · Xoá việc báo người nhận (cả việc con, trừ người xoá); Khôi phục rút tin', thu(() => {
    const id = viecGv('Don64 Xoá báo');
    con(id, 'Con Xoá báo');
    const tin = () => conn.prepare(`SELECT user_id u, title FROM notifications WHERE dedup_key = ?`).all(`xoa-vh:${id}`) as any[];
    xoaNho(); const r = mt.xoaViec(P.mbManager, id);
    const a = tin();
    assert(a.some((n) => n.u === P.coreTeacher.userId) && a.some((n) => n.u === P.w1Teacher.userId), `người nhận việc chính + việc con: ${JSON.stringify(a)}`);
    assert(!a.some((n) => n.u === P.mbManager.userId), 'người xoá không tự nhận tin');
    assert(a.every((n) => n.title.includes('đã xoá việc') && n.title.includes('Don64 Xoá báo')), `chữ tin: ${a.map((n) => n.title)}`);
    xoaNho(); khoiPhucRac(P.mbManager, r.thungRacId);
    assert(tin().length === 0, 'khôi phục → rút tin xoá');
  }));

  check('PR-64 · tin quá hạn việc con gộp vào việc chính: người giao MỘT tin (link việc chính, liệt kê việc con); người nhận việc con vẫn tin riêng', thu(() => {
    const id = viecGv('Don64 Quá hạn chính', addDays(TODAY, 9));
    const c1 = con(id, 'Con quá hạn 1'), c2 = con(id, 'Con quá hạn 2');
    conn.prepare('UPDATE tasks SET due_date = ? WHERE id IN (?, ?)').run(addDays(TODAY, -1), c1, c2);
    mt.baoQuaHanViecTay(TODAY);
    const giao = conn.prepare(`SELECT title, body, dedup_key k FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`).all(P.mbManager.userId, `qua-han-vh:%`) as any[];
    const gop = giao.filter((n) => n.k === `qua-han-vh:${id}:con:${addDays(TODAY, -1)}`);
    assert(gop.length === 1 && !giao.some((n) => n.k.startsWith(`qua-han-vh:${c1}:`) || n.k.startsWith(`qua-han-vh:${c2}:`)), `người giao một tin gộp: ${JSON.stringify(giao)}`);
    assert(gop[0].title.includes('Don64 Quá hạn chính') && gop[0].body.includes('Con quá hạn 1') && gop[0].body.includes('Con quá hạn 2') && gop[0].body.startsWith(`Phụ trách: ${P.w1Teacher.fullName} · Việc con: `), `chữ tin gộp: ${JSON.stringify(gop[0])}`);
    const nhan = conn.prepare(`SELECT dedup_key k FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`).all(P.w1Teacher.userId, `qua-han-vh:%`) as any[];
    assert(nhan.some((n) => n.k.startsWith(`qua-han-vh:${c1}:`)) && nhan.some((n) => n.k.startsWith(`qua-han-vh:${c2}:`)), `người nhận việc con tin riêng: ${JSON.stringify(nhan)}`);
    mt.baoQuaHanViecTay(TODAY);
    assert((conn.prepare(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key = ?`).get(P.mbManager.userId, `qua-han-vh:${id}:con:${addDays(TODAY, -1)}`) as any).n === 1, 'chạy lại không thêm tin');
  }));

  check('PR-64 · GĐCN tự thành người theo dõi khi Head giao việc tay (việc chính); việc con thì không', thu(() => {
    const mb = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
    if (!headGdcnO(mb).some((x) => x.k === 'branch_director')) {   // seed không có GĐCN MB → gán một người trong giao dịch thử
      conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', '2026-01-01T00:00:00Z' FROM roles WHERE key = 'branch_director'`).run(P.sTeacher.userId, mb);
      xoaNho();
    }
    const id = viecGv('Don64 GĐCN');
    const cn = one('SELECT branch_id b FROM tasks WHERE id = ?', id).b as number;
    const gd = headGdcnO(cn).filter((x) => x.k === 'branch_director').map((x) => x.u).filter((u) => u !== P.coreTeacher.userId);
    assert(gd.length > 0, `cần GĐCN chi nhánh của việc (cn ${cn})`);
    const td = (tid: number) => (conn.prepare(`SELECT user_id u FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ?`).all(tid) as any[]).map((r) => r.u);
    assert(gd.every((u) => td(id).includes(u)), `GĐCN theo dõi việc chính: ${JSON.stringify(td(id))}`);
    const c = con(id, 'Con GĐCN');
    assert(!gd.some((u) => td(c).includes(u)), 'việc con không tự thêm GĐCN (N258)');
  }));

  check('PR-64 · việc tay đã dừng từ trước: panel một dòng "Đã dừng (cũ) · Mở lại" (cờ `viecTay`), ⋯ không lặp Mở lại', thu(() => {
    const id = viecGv('Don64 Dừng cũ');
    conn.prepare(`UPDATE tasks SET progress = 'stopped', stop_reason = 'Cũ' WHERE id = ?`).run(id);
    const v = xem(P.mbManager, id);
    assert(v.viewer.viecTay === true && v.viewer.canMoLai === true, `cờ: ${JSON.stringify({ tay: v.viewer.viecTay, mo: v.viewer.canMoLai })}`);
    const m = doc('web/src/modules/worklist/MgmtTasksPage.tsx');
    assert(/data\.progress === 'stopped' && data\.viewer\.viecTay \?/.test(m) && /t\('Đã dừng \(cũ\)'\)/.test(m), 'dòng Trạng thái "Đã dừng (cũ)"');
    assert(/data\.viewer\.canMoLai && !data\.viewer\.viecTay \? \[\{ key: 'mo-lai'/.test(m), '⋯ Mở lại chỉ cho việc tuyến');
  }));

  check('PR-64 (chủ SP 17/12) · chuyển việc chính KHÔNG kéo việc con — việc con giữ người cũ', thu(() => {
    const id = viecGv('Don64 Chuyển chính');
    const c = con(id, 'Con giữ người');
    xoaNho(); mt.editMgmtTask(P.mbManager, id, { assigneeUserId: P.sTeacher.userId, phienBan: xem(P.mbManager, id).updatedAt });
    assert(one('SELECT assignee_user_id a FROM tasks WHERE id = ?', id).a === P.sTeacher.userId, 'việc chính đổi người');
    assert(one('SELECT assignee_user_id a FROM tasks WHERE id = ?', c).a === P.w1Teacher.userId, 'việc con giữ người cũ');
  }));

  check('PR-64 (chủ SP 17/12) · việc con tạo mới: hạn mặc định = hạn việc chính (form giao, "+ Việc con" mọi loại việc)', () => {
    assert(d.giaTriDauGiaoViec({ branchId: null, parent: { due: '2026-10-10' } }, '2026-10-03').due === '2026-10-10', 'hạn = hạn việc chính');
    assert(d.giaTriDauGiaoViec({ branchId: null, parent: { due: '2026-10-10T00:00:00Z' } }, '2026-10-03').due === '2026-10-10', 'hạn có giờ → ngày');
    assert(/han: v\.han, gio: v\.gio, hanLap: null \}\]\);/.test(doc('web/src/modules/worklist/PanelViecNhap.tsx')), 'form giao: việc con thêm mới lấy hạn việc chính');
    assert(/hanDau=\{giaTriDauGiaoViec\(\{ branchId: null, parent: \{ due: g\.han \} \}, homNay\)\.due\}/.test(doc('web/src/modules/congViec/MucViecCon.tsx')), '"+ Việc con" việc khác loại: hạn đầu');
  });

  check('PR-64 → N637 (chủ SP 02/01/2027 "Cho Hoàn thành hộ luôn") · Head ở ô theo dõi việc giao người khác Hoàn thành hộ được; GV chỉ theo dõi thì không nút, máy chủ 403; người nhận + Quản trị như cũ', thu(() => {
    const id = mt.createMgmtTask(P.admin, { title: 'Don64 Theo dõi', group: 'teacher', assigneeUserId: P.coreTeacher.userId, due: addDays(TODAY, 5), branchId: one(`SELECT branch_id b FROM classes WHERE id = ?`, classId('MB FT 101')).b }).id as number;
    conn.prepare(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('van_hanh', ?, ?, 'tay', ?, ?)`).run(id, P.mbManager.userId, P.admin.userId, TODAY);
    const v = xem(P.mbManager, id);
    assert(v.viewer.canXong === true, 'Head theo dõi: có nút Hoàn thành');
    assert(ma(() => { conn.exec('SAVEPOINT ho'); try { mt.updateMgmtTask(P.mbManager, id, { progress: 'done', on: TODAY, phienBan: v.updatedAt }); } finally { conn.exec('ROLLBACK TO ho'); conn.exec('RELEASE ho'); } }) === 200, 'Head Hoàn thành hộ');
    conn.prepare(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('van_hanh', ?, ?, 'tay', ?, ?)`).run(id, P.subjectTeacher.userId, P.admin.userId, TODAY);
    assert(P.subjectTeacher.userId !== P.coreTeacher.userId, 'seed: GV theo dõi khác người nhận');
    const g0 = xem(P.subjectTeacher, id);
    assert(g0.viewer.canXong === false, 'GV chỉ theo dõi: không nút Hoàn thành');
    assert(ma(() => mt.updateMgmtTask(P.subjectTeacher, id, { progress: 'done', on: TODAY, phienBan: g0.updatedAt })) === 403, 'GV chỉ theo dõi: máy chủ chặn');
    assert(xem(P.coreTeacher, id).viewer.canXong === true, 'người nhận có nút');
    assert(xem(P.admin, id).viewer.canXong === true, 'Quản trị giữ quyền');
    const g = viecGv('Don64 người giao có nút');
    const c = con(g, 'Con người giữ việc chính');
    assert(xem(P.mbManager, g).viewer.canXong === true, 'người giao có nút');
    assert(xem(P.coreTeacher, c).viewer.canXong === true, 'người giữ việc chính có nút ở việc con');
    xoaNho(); mt.updateMgmtTask(P.mbManager, id, { progress: 'doing', note: 'Head theo dõi vẫn ghi được' });
    assert(/canXong \?\? d\.viewer\?\.canUpdate/.test(doc('web/src/modules/worklist/MgmtTasksPage.tsx')), 'web: nút Hoàn thành theo `canXong`');
  }));

  let seq = 0;
  const caseMotPa = () => {
    const ten = `DON64 HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `don64-${seq}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    const c = cases.reportIssue(P.lrTeacher, { studentId: sid, topic: 'listening', primaryCode: d.issuesForTopic('listening')[0].code, title: 'Listening · thử',
      summary: 'HV bỏ sót số ở Section 2.', idempotencyKey: `don64-c-${seq}` });
    const iv = cases.recordIntervention(P.lrTeacher, c.id, { kind: 'self_study', description: 'Tự học nghe chép 15 phút', performerSelf: true, status: 'started', startedDate: TODAY });
    return { caseId: c.id as number, ivId: (iv.interventions ?? iv).find?.((x: any) => x.kind === 'self_study')?.id ?? iv.id };
  };

  check('PR-64 (K5) · Hoàn tác kết quả PA giữ chữ vừa ghi: mức + nhận xét thành nháp của PA (form Ghi mở lại thấy ngay)', thu(() => {
    const { ivId } = caseMotPa();
    xoaNho(); const ct = cases.updateResult(P.lrTeacher, ivId, { decision: 'keep', outcome: 'improved', note: 'HV nghe số đúng 8/10' });
    const f = (ct.followups ?? []).find((x: any) => x.interventionId === ivId);
    assert(one('SELECT nhap_ket_qua n FROM case_interventions WHERE id = ?', ivId).n == null, 'lưu kết quả bỏ nháp (như cũ)');
    xoaNho(); cases.hoanTacKetQua(P.lrTeacher, f.id);
    const n = cases.docNhapKetQua(one('SELECT nhap_ket_qua n FROM case_interventions WHERE id = ?', ivId).n);
    assert(n?.outcome === 'improved' && n.note === 'HV nghe số đúng 8/10', `nháp sau Hoàn tác: ${JSON.stringify(n)}`);
  }));

  check('PR-64 (K5) · Chốt Case có "✓ Đã chốt Case · Hoàn tác" tại Kết luận; lưu kết quả + chốt Case cùng lần bấm cũng Hoàn tác được', thu(() => {
    const { caseId, ivId } = caseMotPa();
    xoaNho(); const ct = cases.updateResult(P.mbManager, ivId, { decision: 'end', outcome: 'improved', note: 'HV nghe số đúng hết' });
    const f = (ct.followups ?? []).find((x: any) => x.interventionId === ivId);
    xoaNho(); cases.closeCaseOutcome(P.lrTeacher, caseId, { outcome: 'much_better', note: 'HV nghe số đúng hết' });
    xoaNho(); cases.moLaiCase(P.lrTeacher, caseId, { hoanTac: true });
    xoaNho(); cases.hoanTacKetQua(P.lrTeacher, f.id);
    assert(one('SELECT status FROM sos_cases WHERE id = ?', caseId).status !== 'done', 'Case mở lại');
    assert(cases.docNhapKetQua(one('SELECT nhap_ket_qua n FROM case_interventions WHERE id = ?', ivId).n)?.note === 'HV nghe số đúng hết', 'chữ kết quả thành nháp');
    const tt = doc('web/src/modules/cases/ThaoTacCase.tsx'), cp = doc('web/src/modules/cases/CasePanel.tsx'), cn = doc('web/src/modules/cases/CapNhatTuan.tsx');
    assert(/onSaved\(\{ chu: t\('Đã chốt Case'\), hoanTac:/.test(tt) && !/toast\.hoanTac\(t\('Đã chốt Case'\)/.test(tt), 'form Chốt Case trả Hoàn tác cho nơi gọi, không toast');
    assert(/\{vuaHt && <DaiVuaDoi/.test(cp) && /setVuaHt\(x \?\? null\)/.test(cp), 'Kết luận vẽ "✓ … · Hoàn tác"');
    assert(/const fMoi = sua \? null :/.test(cn) && /\/hoan-tac`, \{\}\); lamMoi\(true\); \}/.test(cn), 'kết quả cuối kèm chốt Case: một lần Hoàn tác đảo cả hai (Đợt 39b)');
  }));
}
