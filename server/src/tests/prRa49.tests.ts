/**
 * PHÉP KIỂM PR-49 (link việc + lỗi nhỏ, PTA 17/12) — mọi ca ghi chạy trong giao dịch cuộn lại:
 *  ① hai người cùng lưu một kỳ PA → người sau 409 `daChot` ("đã được lưu, tải lại"), không "Chưa tới kỳ"
 *  ② link việc của người khác: việc đã xong (QT / Head mở được, có "Hoàn thành"; GV khác 403) · dòng gộp `gop:` của GV (Head mở được)
 *  ③ Case biết lượt có Phối hợp (`coTuyenPhoiHop`) — web chỉ đọc Tuyến khi có · ④ GET `/interventions/luoi-ket-qua` đã gỡ
 *  ⑤ dòng Case W1 / W2 mang `kn` (tab "Writing Task 1 / 2") · ⑥ việc đã xong mở bằng khoá việc có ngày + người lúc xong
 *  ⑦ câu chặn Ý thức không nói "giáo viên bộ môn" · ⑧ ngày "Giao việc" theo giờ VN · ⑨ ChuNhe không trong <p> · ⑩ sr-only đọc dd/mm/yy hh:mm
 */
export async function runPrRa49Tests(t: any) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const cases: any = await import('../cases/cases.ts');
  const vx: any = await import('../phanTich/viecDaXong.ts');
  const { moViecTheoKhoa } = await import('../worklist/moViec.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { docTuyenCha } = await import('../worklist/tuyenChinh.ts');
  const { MANAGE_MESSAGE } = await import('../yThuc/xuLy.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, soCauSql, trongBoNho } = await import('../platform/nguCanhRequest.ts');
  const { TRAN_MO_NGUOI_KHAC } = await import('./tocDoDuong.ts');
  const dem = (fn: () => unknown) => { xoaNho(); const s0 = soCauSql(); trongBoNho(fn); return soCauSql() - s0; };
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  console.log('\nPR-49 · link việc + lỗi nhỏ');

  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r/g, '');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const run = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const loi = (fn: () => unknown): { ma: number; chu: string; ct: any } => {
    try { xoaNho(); fn(); return { ma: 200, chu: '', ct: null }; } catch (e: any) { return { ma: e?.status ?? 500, chu: String(e?.message), ct: e?.details ?? null }; } finally { xoaNho(); }
  };
  const cns = (conn.prepare('SELECT id FROM branches').all() as any[]).map((r) => r.id as number);

  check('R49-1 · hai người cùng mở một kỳ: người lưu sau (kỳ đã sang, chưa tới hạn) → 409 daChot, không "Chưa tới kỳ"', () => thu(() => {
    const GV = P.lrTeacher;
    const LOP = t.classId('MB FT 101');
    const now = new Date().toISOString();
    const sid = Number(run(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at)
      VALUES ('PISA-R49-1', 'Hoc vien R49', 'hoc vien r49', (SELECT branch_id FROM classes WHERE id = ?), 'active', ?)`, LOP, now).lastInsertRowid);
    run(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-07-27', ?)`, sid, LOP, now);
    run(`INSERT INTO learning_cycles (student_id, seq, route, started_at, status, created_at) VALUES (?, 1, 'LT1', '2026-07-27', 'active', ?)`, sid, now);
    const caseId = cases.reportIssue(GV, { studentId: sid, topic: 'listening', title: 'Nghe sót số liệu', summary: 'Section 1–2 sai 6/20 câu điền số, nhầm 15 và 50.',
      primaryCode: d.issuesForTopic('listening')[0].code, idempotencyKey: `r49-case-${sid}` }).id as number;
    const r = cases.recordIntervention(GV, caseId, { kind: 'self_study', description: 'Tự học Listening Part 1', status: 'started', startedDate: addDays(TODAY, -7) });
    const iv = Math.max(...r.interventions.map((i: any) => i.id)) as number;
    run('UPDATE case_interventions SET action_due = ? WHERE id = ?', addDays(TODAY, 1), iv);
    xoaNho();
    const ky = one('SELECT cycle_no FROM case_interventions WHERE id = ?', iv).cycle_no ?? 1;
    const than = { decision: 'keep', outcome: 'partial', note: 'Nghe lại Part 1 hai lần, đúng thêm 3 câu', observedOn: TODAY, ky, nhapCoSo: null };
    cases.updateResult(P.mbManager, iv, than);   // Head lưu trước
    const l = loi(() => cases.updateResult(GV, iv, than));   // GV mở cùng kỳ, lưu sau
    assert(l.ma === 409 && l.ct?.daChot === true && !l.chu.includes('Chưa tới kỳ'), `người lưu sau: ${l.ma} ${l.chu}`);
  }));

  check('R49-2 · việc đã xong của người khác mở theo khoá: QT mở được (mine false, có ngày xong); GV ngoài phạm vi 403', () => thu(() => {
    const v = ([...vx.viecXongCn({ cns, khung: 'ft', tu: '2000-01-01', cuoi: '2999-12-31', homNay: TODAY }).values()].flat() as any[])
      .find((x) => x.ownerId > 0 && x.ownerId !== P.admin.userId && !String(x.key).startsWith('mgmt'));
    assert(!!v, 'không có việc đã xong có người giữ');
    run('INSERT INTO viec_xong_nguoi (khoa, nguoi, xong, cn) VALUES (?, ?, ?, ?) ON CONFLICT (khoa) DO UPDATE SET nguoi = excluded.nguoi, xong = excluded.xong', v.key, v.ownerId, v.xong, cns[0]);
    const r: any = moViecTheoKhoa(P.admin, v.key);
    const cau = dem(() => moViecTheoKhoa(P.admin, v.key));
    console.log(`    đo: mở việc đã xong của người khác ${cau} câu`);
    assert(cau <= TRAN_MO_NGUOI_KHAC.xong, `mở việc đã xong của người khác ${cau} câu > trần ${TRAN_MO_NGUOI_KHAC.xong}`);
    assert(r.key === v.key && r.xong === v.xong && r.mine === false && !!r.nguoiXong, `${v.key}: QT mở việc đã xong của người khác — ${JSON.stringify({ key: r.key, xong: r.xong, mine: r.mine })}`);
    const ngoai = loadPrincipal(accounts.createAccount(P.admin, { email: `r49.gv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-r49-gv', fullName: 'R49 GV',
      roles: [{ role: 'teacher', branches: ['BC'] }] }).userId as number);
    const l = loi(() => moViecTheoKhoa(ngoai, v.key));
    assert(l.ma === 403 && l.chu.length > 0, `GV ngoài: cần 403 + lý do, được ${l.ma} ${l.chu}`);
  }));

  check('R49-2b · dòng gộp `gop:` của GV (link) — Head / CX mở được đúng dòng (CX: dù "Tất cả" ẩn Case & PA); GV khác 403 có lý do; khoá gộp lạ 404', () => thu(() => {
    xoaNho();
    const ds = ((myWork(P.mbManager, { nguoi: 'tat-ca' }) as any).dong ?? []) as any[];
    const g = ds.find((x) => /^gop:.*:u[1-9]\d*$/.test(String(x.key)) && x.ownerId !== P.mbManager.userId);   // dòng gộp có người giữ (`u0` = chấm chéo chưa ai nhận)
    if (g) {
      const r: any = moViecTheoKhoa(P.mbManager, g.key);
      assert(r.key === g.key, `${g.key}: Head mở dòng gộp của GV ra ${r.key}`);
      const cau = dem(() => moViecTheoKhoa(P.mbManager, g.key));
      console.log(`    đo: Head mở dòng gộp của GV ${cau} câu`);
      assert(cau <= TRAN_MO_NGUOI_KHAC.gop, `mở dòng gộp ${cau} câu > trần ${TRAN_MO_NGUOI_KHAC.gop}`);
      const cx = loadPrincipal(accounts.createAccount(P.admin, { email: `r49.cx${accounts.EMAIL_SUFFIX}`, password: 'matkhau-r49-cx', fullName: 'R49 CX', roles: [{ role: 'cx', branches: [] }] }).userId as number);
      assert(moViecTheoKhoa(cx, g.key).key === g.key, `${g.key}: CX mở dòng gộp`);
      const gv = loadPrincipal(accounts.createAccount(P.admin, { email: `r49.gv2${accounts.EMAIL_SUFFIX}`, password: 'matkhau-r49-gv2', fullName: 'R49 GV2', roles: [{ role: 'teacher', branches: ['MB'] }] }).userId as number);
      const l = loi(() => moViecTheoKhoa(gv, g.key));
      assert(l.ma === 403 && l.chu.length > 0, `GV khác mở dòng gộp ${g.key}: cần 403 + lý do, được ${l.ma} ${l.chu}`);
    }
    assert(loi(() => moViecTheoKhoa(P.mbManager, 'gop:kq-pa:case:999999:u999999')).ma === 404, 'khoá gộp lạ: 404');
  }));

  check('R49-2c · Kết quả PA đã ghi (sổ người làm không có dòng): Head / QT mở link `action:` ra dòng đã xong, Phụ trách có tên', () => thu(() => {
    const gvs = (conn.prepare(`SELECT DISTINCT f.observer_user_id id FROM case_followups f WHERE f.observer_user_id IS NOT NULL ORDER BY f.id DESC LIMIT 20`).all() as any[]).map((r) => r.id as number);
    let v: any = null;
    for (const id of gvs) { xoaNho(); v = vx.daXongCua(loadPrincipal(id), { tu: '2000-01-01', boTuGiao: true }).ds.find((x: any) => x.group === 'ghi_ket_qua_pa'); if (v && id !== P.admin.userId) break; v = null; }
    assert(!!v, 'seed không có Kết quả PA đã ghi');
    run('DELETE FROM viec_xong_nguoi WHERE khoa = ?', v.key);
    const r: any = moViecTheoKhoa(P.admin, v.key);
    assert(r.key === v.key && !!r.xong && r.mine === false && !!r.owner, `${v.key}: ${JSON.stringify({ key: r.key, xong: r.xong, owner: r.owner })}`);
  }));

  check('R49-6 · việc giao đã xong mở theo khoá việc (Head) — dòng có ngày + người lúc xong (K8 "Hoàn thành …")', () => thu(() => {
    const bp = one(`SELECT v.id FROM viec_bao_ph v JOIN students s ON s.id = v.student_id JOIN branches b ON b.id = s.branch_id WHERE b.code = 'MB' ORDER BY v.id LIMIT 1`);
    assert(!!bp, 'không có việc Trao đổi với PH ở MB');
    run(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ?`, bp.id);
    run('INSERT INTO viec_xong_nguoi (khoa, nguoi, xong, cn) VALUES (?, ?, ?, ?) ON CONFLICT (khoa) DO UPDATE SET nguoi = excluded.nguoi, xong = excluded.xong', `bao-ph:${bp.id}`, P.admin.userId, TODAY, cns[0]);
    const r: any = moViecTheoKhoa(P.mbManager, `bao-ph:${bp.id}`);
    assert(r.xong === TODAY && r.nguoiXong === P.admin.fullName, `bao-ph:${bp.id}: ${JSON.stringify({ xong: r.xong, nguoiXong: r.nguoiXong })}`);
  }));

  check('R49-3 · Case biết lượt có Phối hợp — Ngăn Case chỉ đọc Tuyến khi có', () => {
    xoaNho();
    const co = one(`SELECT sc.id FROM sos_cases sc WHERE sc.origin_kind = 'mock' AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = sc.attempt_id) ORDER BY sc.id LIMIT 1`);
    const khong = one(`SELECT sc.id FROM sos_cases sc WHERE sc.origin_kind = 'mock' AND sc.attempt_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = sc.attempt_id) ORDER BY sc.id LIMIT 1`);
    if (co) assert(cases.caseDetail(P.admin, co.id).coTuyenPhoiHop === true, `Case ${co.id} có Phối hợp`);
    if (khong) assert(cases.caseDetail(P.admin, khong.id).coTuyenPhoiHop === false, `Case ${khong.id} không Phối hợp`);
    assert(!!co || !!khong, 'seed không có Case từ Test');
    assert(/data\?\.coTuyenPhoiHop && data\.attemptId/.test(doc('web/src/modules/students/NganCase.tsx')), 'NganCase còn đọc Tuyến mọi Case từ Test');
  });

  check('R49-4 · GET /interventions/luoi-ket-qua đã gỡ (web không gọi)', () => {
    assert(!doc('server/src/routes/index.ts').includes('/interventions/luoi-ket-qua') && !fs.existsSync(path.join(REPO, 'server/src/cases/luoiKetQua.ts')), 'route / dịch vụ lưới còn');
  });

  check('R49-5 · dòng Case W1 / W2 mang `kn` → tab "Writing Task 1 / 2" (ô kỹ năng vẫn "W")', () => {
    xoaNho();
    const ds = ((myWork(P.admin, { nguoi: 'tat-ca' }) as any).dong ?? []) as any[];
    const caRow = ds.flatMap((x) => [x, ...(x.con ?? [])]).filter((x) => x.caseId && x.kyNang?.includes('W'));
    for (const x of caRow) if (x.kn) assert(x.kn === 'writing1' || x.kn === 'writing2' || x.kn === 'writing' || x.group === 'ghi_nhan_xet', `${x.key}: kn lạ ${x.kn}`);
    assert(d.tenKyNangViec({ kn: 'writing1', kyNang: ['W'] }) !== d.tenKyNangViec({ kn: 'writing2', kyNang: ['W'] }), 'hai tab W1 / W2 cùng tên');
    const m = doc('server/src/worklist/mywork.ts');
    assert((m.match(/c\.topic === 'writing1' \|\| c\.topic === 'writing2' \? \{ kn: c\.topic \}/g) ?? []).length === 2, 'truongCase / dòng Case chưa mang kn W1 / W2');
  });

  check('R49-7 · câu chặn Ý thức nói đúng người làm được (không "giáo viên bộ môn")', () => {
    assert(!MANAGE_MESSAGE.includes('bộ môn') && MANAGE_MESSAGE.includes('người được giao'), MANAGE_MESSAGE);
  });

  check('R49-8 · ngày "Giao việc" của Tuyến theo giờ VN (tạo 23:30 UTC = sáng hôm sau ở VN)', () => {
    const r = docTuyenCha(1, 'x', { cha_gl: '2026-12-16T23:30:00.000Z', cha_con: '[]' });
    assert(r.giaoLuc === '2026-12-17', `giaoLuc ${r.giaoLuc}`);
    assert(!/giaoLuc: data\.createdAt \? String\(data\.createdAt\)\.slice\(0, 10\)/.test(doc('web/src/modules/worklist/MgmtTasksPage.tsx')), 'MgmtTasksPage còn cắt ngày UTC');
  });

  check('R49-9/10 · ChuNhe không nằm trong <p>; OChu sr-only đọc dd/mm/yy hh:mm', () => {
    for (const f of ['web/src/modules/congViec/KhoiEmBaoPh.tsx', 'web/src/modules/congViec/PanelMeeting.tsx', 'web/src/modules/yThuc/BangPhoiHop.tsx', 'web/src/modules/yThuc/KhoiViecChinh.tsx',
      'web/src/modules/yThuc/XemXuLyPanel.tsx', 'web/src/modules/yThuc/XuLyDaXong.tsx']) {
      assert(!doc(f).split('\n').some((l) => /<p[ >]/.test(l) && l.includes('<ChuNhe')), `${f}: ChuNhe trong <p>`);
    }
    assert(doc('web/src/modules/congViec/KhoiGiaoViec.tsx').includes('<span className="sr-only">{lucVn(luc)}</span>'), 'sr-only còn ISO thô');
  });
}
