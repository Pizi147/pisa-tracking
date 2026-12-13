/**
 * PHÉP KIỂM N219 A4 (N216, chủ SP 13/12 — `docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/02-prompt-n219.md` mục A4):
 *  A4-1 · Học tiếp rồi tới lần thi SAU (qua ngày thi / KQ một phần): mục Bước tiếp chờ KQ lần này (null) — không còn hiện Học tiếp lần trước; chọn bước tiếp khi chưa có KQ → 400
 *  A4-2 · nhập đủ KQ lần sau → Bước tiếp của CHÍNH lần đó; Học tiếp lần 2 → hai dòng lịch sử, KQ lần 1 giữ nguyên
 *  A4-3 · Case / PA ẩn chờ Bước tiếp: chọn Học tiếp → hạn tính lại từ ngày chọn (không quá hạn ngay), người giữ giữ nguyên; Hoàn tác trả hạn cũ
 *  A4-4 · migrate một lần cho lộ trình đang Học tiếp (trước bản sửa): hạn tính lại từ ngày chọn, chạy lại không đổi
 *  A4-5 · "Việc đã xong" giữ việc của MỌI lần thi (KQ + Bước tiếp lần 1 đọc từ `thi_that_lich_su`) — không mất dòng lần trước sau Học tiếp (số câu: đo ở tocDo)
 *  A4-6 · (rà #2896 ①) khoá `hanLuc` riêng từng lộ trình — migrate hai lộ trình rồi Hoàn tác một: hạn + nhật ký lộ trình kia giữ
 *  A4-7 · (rà #2896 ②) Hoàn tác Học tiếp giữ KQ lần sau → Việc đã xong + Phân tích Thi thật không còn "Chọn bước tiếp" / "Học tiếp" của lựa chọn đã huỷ (không đếm hai lần)
 *  A4-8 · (rà #2896 ③) migrate ghi khoá ngay lần chạy đầu (kể cả không đổi gì) — lần deploy sau không quét lại
 *  A4-9 · (rà lại #2896) Hoàn tác Học tiếp GIỮ KQ lần sau → hạn Case / PA kéo dài giữ (em đã sang lần thi sau — không quá hạn ngay)
 *  A4-10 · (rà lại #2896) Hoàn tác Học tiếp ĐỔI LỚP → không còn nhật ký `hoc_tiep:*` mồ côi
 *  A4-11 · (rà lại #2896) Học tiếp chưa có lịch thi lần sau + lộ trình có `ended_at` → không coi là "lần thi mới" (panel giữ Học tiếp, Hoàn tác được)
 */
export async function runPrN219a4Tests(t: any) {
  const { check, assert, conn, P, classId } = t;
  console.log('\nN219 A4 · thi thật theo lần thi (Học tiếp) · hạn Case / PA khi Học tiếp');
  const cases: any = await import('../cases/cases.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const thiThat: any = await import('../loTrinh/thiThat.ts');
  const buocTiep: any = await import('../loTrinh/buocTiep.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { viecCaseQuaHan } = await import('../migrate/prResetHanCase.ts');
  const mig: any = await import('../migrate/prN219HocTiep.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const vx: any = await import('../phanTich/viecDaXong.ts');
  const kqThi: any = await import('../phanTich/ketQuaThi.ts');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const maLoi = (fn: () => unknown): number | string => { try { fn(); return 'không ném'; } catch (e: any) { return e?.status ?? String(e?.message ?? e); } };
  const ngayCu = getConfig('demo_date');
  const ngay = (iso: string) => { setConfig('demo_date', iso); xoaNho(); };
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', ngayCu); xoaNho(); }
  };
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const LOP = classId('MB FT 101');
  const GV = P.lrTeacher;
  const TVV = loadPrincipal(accounts.createAccount(P.admin, {
    email: `n219a4.tvv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n219a4', fullName: 'N219 A4 TVV', roles: [{ role: 'consultant', branches: ['MB'] }],
  }).userId as number);
  let seq = 0;
  /** Em FT đang học MB FT 101, lộ trình LT1 bắt đầu 27/07, TVV của em = TVV. */
  const em = () => {
    seq += 1;
    const now = new Date().toISOString();
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`)
      .run(`PISA-N219A4-${seq}`, `Hoc vien N219 A4 ${seq}`, `hoc vien n219 a4 ${seq}`, MB, TVV.userId, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-07-27', ?)`).run(sid, LOP, now);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, 'LT1', 'FT', 6.5, '2026-07-27', 'active', ?)`)
      .run(sid, now).lastInsertRowid);
    return { sid, cy };
  };
  /** Case Listening báo tay + PA Tự học bắt đầu `batDau` (gắn lộ trình của em). */
  const caseVaPa = (sid: number, batDau: string) => {
    const caseId = cases.reportIssue(GV, {
      studentId: sid, topic: 'listening', title: 'Nghe sót số liệu', summary: 'Section 1–2 sai 6/20 câu điền số, nhầm 15 và 50.',
      primaryCode: d.issuesForTopic('listening')[0].code, idempotencyKey: `n219a4-case-${sid}`,
    }).id as number;
    const r = cases.recordIntervention(GV, caseId, { kind: 'self_study', description: 'Tự học Listening — nghe chép 15 phút mỗi ngày', status: 'started', startedDate: batDau });
    return { caseId, ivId: Math.max(...r.interventions.map((i: any) => i.id)) as number };
  };
  const ls = (cy: number) => all('SELECT id, thi_that_l, thi_that_r, thi_that_w, thi_that_s, ngay_thi, chon_luc FROM thi_that_lich_su WHERE cycle_id = ? ORDER BY id', cy);
  const kq = (cy: number, ngayThi: string, l: number, r: number, w: number, s: number) => thiThat.datKetQuaThiThat(TVV, cy, { ngayThi, l, r, w, s });

  check('N219 A4-1 · Học tiếp, tới lần thi sau (qua ngày thi): Bước tiếp chờ KQ lần này — không hiện Học tiếp lần trước; KQ một phần vẫn chờ; chọn khi chưa có KQ → 400', () => thu(() => {
    ngay('2026-11-20');
    const a = em();
    kq(a.cy, '2026-11-19', 6, 6, 5.5, 6);
    ngay('2026-11-29');
    buocTiep.chonBuocTiep(TVV, a.cy, { chon: 'hoc_tiep', thiTiep: '2026-12-12' });
    const truoc = buocTiep.trangThaiBuocTiep(TVV, a.cy);
    assert(truoc?.chon === 'hoc_tiep', `trước ngày thi lần sau vẫn là Học tiếp đã chọn (Đổi / Hoàn tác): ${JSON.stringify(truoc?.chon)}`);
    ngay('2026-12-13');
    const sau = buocTiep.trangThaiBuocTiep(TVV, a.cy);
    assert(sau === null, `qua ngày thi lần sau mà panel còn Học tiếp lần trước: ${JSON.stringify(sau && { chon: sau.chon, daXong: sau.daXong, ngayThi: sau.ngayThi })}`);
    const v = thiThat.viecThiThat(TVV, { today: '2026-12-13', tatCa: false, branchId: null }).find((x: any) => x.cycleId === a.cy);
    assert(v && v.contextLabel.includes('12/12'), `việc thi thật lần sau (thi 12/12): ${JSON.stringify(v?.contextLabel)}`);
    assert(maLoi(() => buocTiep.chonBuocTiep(TVV, a.cy, { chon: 'ket_thuc' })) === 400, 'chọn bước tiếp lần này khi chưa có KQ lần này phải 400');
    thiThat.datKetQuaThiThat(TVV, a.cy, { ngayThi: '2026-12-12', l: 7 });   // KQ một phần
    assert(buocTiep.trangThaiBuocTiep(TVV, a.cy) === null, 'KQ một phần: Bước tiếp vẫn chờ KQ lần này');
    assert(get('SELECT buoc_tiep FROM learning_cycles WHERE id = ?', a.cy).buoc_tiep === 'hoc_tiep', 'Học tiếp lần trước chưa bị gỡ khi KQ chưa đủ');
  }));

  check('N219 A4-2 · đủ KQ lần sau → Bước tiếp của chính lần đó; Học tiếp lần 2 → hai dòng lịch sử, KQ lần 1 giữ nguyên; Hoàn tác lần 2 trả KQ lần 2', () => thu(() => {
    ngay('2026-11-20');
    const a = em();
    kq(a.cy, '2026-11-19', 6, 6, 5.5, 6);
    ngay('2026-11-29');
    buocTiep.chonBuocTiep(TVV, a.cy, { chon: 'hoc_tiep', thiTiep: '2026-12-12' });
    ngay('2026-12-13');
    kq(a.cy, '2026-12-12', 7, 6.5, 6, 6.5);
    const bt = buocTiep.trangThaiBuocTiep(TVV, a.cy);
    assert(bt && bt.chon === null && bt.ngayThi === '2026-12-12' && bt.daXong.includes('6.5'), `Bước tiếp lần 2: ${JSON.stringify(bt && { chon: bt.chon, ngayThi: bt.ngayThi, daXong: bt.daXong })}`);
    ngay('2026-12-14');
    buocTiep.chonBuocTiep(TVV, a.cy, { chon: 'hoc_tiep', thiTiep: '2027-01-16' });
    const h = ls(a.cy);
    assert(h.length === 2, `hai lần Học tiếp → hai dòng lịch sử: ${h.length}`);
    assert(h[0].thi_that_l === 6 && h[0].thi_that_w === 5.5 && h[0].ngay_thi === '2026-11-19' && h[0].chon_luc === '2026-11-29', `KQ lần 1 đổi: ${JSON.stringify(h[0])}`);
    assert(h[1].thi_that_l === 7 && h[1].thi_that_r === 6.5 && h[1].ngay_thi === '2026-12-12' && h[1].chon_luc === '2026-12-14', `KQ lần 2: ${JSON.stringify(h[1])}`);
    buocTiep.boChonBuocTiep(TVV, a.cy);
    const c = get('SELECT thi_that_l, thi_that_ngay, buoc_tiep FROM learning_cycles WHERE id = ?', a.cy);
    assert(c.thi_that_l === 7 && c.thi_that_ngay === '2026-12-12' && c.buoc_tiep === null, `Hoàn tác Học tiếp lần 2: ${JSON.stringify(c)}`);
    assert(ls(a.cy).length === 1 && ls(a.cy)[0].thi_that_l === 6, 'Hoàn tác lần 2 giữ lịch sử lần 1');
  }));

  check('N219 A4-3 · Case / PA ẩn chờ Bước tiếp: chọn Học tiếp → hạn tính lại từ ngày chọn, người giữ giữ nguyên; Hoàn tác trả hạn cũ', () => thu(() => {
    ngay('2026-10-26');
    const a = em();
    const x = caseVaPa(a.sid, '2026-10-26');
    const chu0 = get('SELECT owner_user_id FROM sos_cases WHERE id = ?', x.caseId).owner_user_id;
    const due0 = get('SELECT action_due FROM case_interventions WHERE id = ?', x.ivId).action_due as string;
    ngay('2026-10-30');
    kq(a.cy, '2026-10-29', 6, 6, 5.5, 6);   // Case / PA ẩn (N46)
    ngay('2026-11-30');
    buocTiep.chonBuocTiep(TVV, a.cy, { chon: 'hoc_tiep' });
    const mo = viecCaseQuaHan(conn, '2026-11-30', [x.caseId]);
    assert(mo.length > 0 && mo.every((v: any) => v.han >= '2026-11-30'), `việc Case / PA hiện lại quá hạn ngay: ${JSON.stringify(mo)}`);
    const due1 = get('SELECT action_due FROM case_interventions WHERE id = ?', x.ivId).action_due as string;
    assert(due1 === d.hanKyGhiKetQua('2026-11-30'), `hạn Kết quả PA tính từ ngày chọn: ${due0} → ${due1}`);
    assert(get('SELECT owner_user_id FROM sos_cases WHERE id = ?', x.caseId).owner_user_id === chu0, 'người giữ Case đổi');
    assert(all(`SELECT loai FROM viec_han_lan WHERE loai LIKE 'chuyen_lop:%' AND viec_id IN (?, ?)`, x.caseId, x.ivId).length === 0, 'Học tiếp không là chuyển lớp (sổ nghĩa vụ "GV cũ")');
    buocTiep.boChonBuocTiep(TVV, a.cy);
    assert(get('SELECT action_due FROM case_interventions WHERE id = ?', x.ivId).action_due === due0, 'Hoàn tác Học tiếp trả hạn cũ');
    assert(all(`SELECT 1 FROM viec_han_lan WHERE loai LIKE 'hoc_tiep:%' AND viec_id IN (?, ?)`, x.caseId, x.ivId).length === 0, 'Hoàn tác bỏ nhật ký hạn Học tiếp');
  }));

  check('N219 A4-4 · migrate: lộ trình Học tiếp trước bản sửa (hạn gốc) → hạn tính lại từ ngày chọn; chạy lại không đổi', () => thu(() => {
    ngay('2026-10-26');
    const a = em();
    const x = caseVaPa(a.sid, '2026-10-26');
    const due0 = get('SELECT action_due FROM case_interventions WHERE id = ?', x.ivId).action_due as string;
    ngay('2026-10-30');
    kq(a.cy, '2026-10-29', 6, 6, 5.5, 6);
    ngay('2026-11-30');
    buocTiep.chonBuocTiep(TVV, a.cy, { chon: 'hoc_tiep' });
    /* trạng thái của bản cũ: hạn gốc, không nhật ký Học tiếp */
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run(due0, x.ivId);
    conn.prepare(`DELETE FROM viec_han_lan WHERE loai LIKE 'hoc_tiep:%'`).run();
    conn.prepare(`UPDATE learning_cycles SET buoc_tiep_json = json_remove(buoc_tiep_json, '$.hanLuc') WHERE id = ?`).run(a.cy);
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mig.KHOA_N219_HAN_HOC_TIEP);
    ngay('2026-12-15');
    const ap: string[] = [];
    mig.migrateN219HanHocTiep(conn, ap);
    const due1 = get('SELECT action_due FROM case_interventions WHERE id = ?', x.ivId).action_due as string;
    assert(due1 === d.hanKyGhiKetQua('2026-11-30'), `migrate: hạn Kết quả PA tính từ ngày chọn 30/11: ${due0} → ${due1}`);
    assert(ap.length === 1, `migrate báo: ${JSON.stringify(ap)}`);
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run(due0, x.ivId);
    mig.migrateN219HanHocTiep(conn, ap);
    assert(get('SELECT action_due FROM case_interventions WHERE id = ?', x.ivId).action_due === due0 && ap.length === 1, 'migrate chạy lại (đã khoá) không đổi');
  }));

  check('N219 A4-5 · Việc đã xong: Học tiếp 2 lần → KQ + Bước tiếp của CẢ hai lần (lần trước từ lịch sử), khoá riêng từng lần', () => thu(() => {
    const xong = (cy: number) => (vx.viecXongCn({ cns: [MB], khung: 'ft', tu: '2000-01-01', cuoi: '2100-12-31', homNay: '2026-12-20' }).get(MB) as any[])
      .filter((x) => /^(thi_that|buoc_tiep):/.test(x.key) && x.key.split(/[:@]/)[1] === String(cy)).map((x) => `${x.group}|${x.xong}`).sort();
    ngay('2026-11-20');
    const a = em();
    kq(a.cy, '2026-11-19', 6, 6, 5.5, 6);
    ngay('2026-11-29');
    buocTiep.chonBuocTiep(TVV, a.cy, { chon: 'hoc_tiep', thiTiep: '2026-12-12' });
    const sau1 = xong(a.cy);
    assert(JSON.stringify(sau1) === JSON.stringify(['buoc_tiep|2026-11-29', 'thi_that|2026-11-20']), `sau Học tiếp lần 1 (KQ + Bước tiếp lần 1 còn): ${JSON.stringify(sau1)}`);
    ngay('2026-12-13');
    kq(a.cy, '2026-12-12', 7, 6.5, 6, 6.5);
    ngay('2026-12-14');
    buocTiep.chonBuocTiep(TVV, a.cy, { chon: 'hoc_tiep', thiTiep: '2027-01-16' });
    ngay('2026-12-20');
    const sau2 = xong(a.cy);
    assert(JSON.stringify(sau2) === JSON.stringify(['buoc_tiep|2026-11-29', 'buoc_tiep|2026-12-14', 'thi_that|2026-11-20', 'thi_that|2026-12-13']), `sau Học tiếp lần 2 (đủ hai lần): ${JSON.stringify(sau2)}`);
    const k = (vx.viecXongCn({ cns: [MB], khung: 'ft', tu: '2000-01-01', cuoi: '2100-12-31', homNay: '2026-12-20' }).get(MB) as any[]).filter((x) => x.key.split(/[:@]/)[1] === String(a.cy)).map((x) => x.key);
    assert(new Set(k).size === k.length, `khoá trùng: ${JSON.stringify(k)}`);
  }));

  /** Lộ trình Học tiếp như bản cũ (hạn gốc, không nhật ký Học tiếp, không `hanLuc`) — cho migrate. */
  const hocTiepBanCu = (ngayChon: string) => {
    ngay('2026-10-26');
    const a = em();
    const x = caseVaPa(a.sid, '2026-10-26');
    const due0 = get('SELECT action_due FROM case_interventions WHERE id = ?', x.ivId).action_due as string;
    ngay('2026-10-30');
    kq(a.cy, '2026-10-29', 6, 6, 5.5, 6);
    ngay(ngayChon);
    buocTiep.chonBuocTiep(TVV, a.cy, { chon: 'hoc_tiep' });
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run(due0, x.ivId);
    conn.prepare(`DELETE FROM viec_han_lan WHERE loai LIKE 'hoc_tiep:%' AND viec_id IN (?, ?)`).run(x.caseId, x.ivId);
    conn.prepare(`UPDATE learning_cycles SET buoc_tiep_json = json_remove(buoc_tiep_json, '$.hanLuc') WHERE id = ?`).run(a.cy);
    return { ...a, ...x, due0 };
  };

  check('N219 A4-6 · (rà #2896 ①) migrate hai lộ trình rồi Hoàn tác MỘT: hạn + nhật ký Học tiếp của lộ trình kia giữ (khoá `hanLuc` riêng từng lộ trình)', () => thu(() => {
    const a = hocTiepBanCu('2026-11-30');
    const b = hocTiepBanCu('2026-11-30');
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mig.KHOA_N219_HAN_HOC_TIEP);
    ngay('2026-12-01');
    mig.migrateN219HanHocTiep(conn, []);
    const luc = (cy: number) => JSON.parse(get('SELECT buoc_tiep_json FROM learning_cycles WHERE id = ?', cy).buoc_tiep_json).hanLuc as string;
    /* khoá mang id lộ trình — không phụ thuộc hai lần chạy rơi cùng mili giây */
    assert(luc(a.cy)?.endsWith(`#${a.cy}`) && luc(b.cy)?.endsWith(`#${b.cy}`), `khoá hanLuc không riêng từng lộ trình: ${luc(a.cy)} / ${luc(b.cy)}`);
    const dueB = get('SELECT action_due FROM case_interventions WHERE id = ?', b.ivId).action_due as string;
    assert(dueB === d.hanKyGhiKetQua('2026-11-30'), `migrate lộ trình b: ${dueB}`);
    buocTiep.boChonBuocTiep(TVV, a.cy);
    assert(get('SELECT action_due FROM case_interventions WHERE id = ?', a.ivId).action_due === a.due0, 'Hoàn tác a trả hạn cũ của a');
    assert(get('SELECT action_due FROM case_interventions WHERE id = ?', b.ivId).action_due === dueB, 'Hoàn tác a KHÔNG đổi hạn của b');
    assert(all(`SELECT 1 FROM viec_han_lan WHERE loai LIKE 'hoc_tiep:%' AND viec_id IN (?, ?)`, b.caseId, b.ivId).length > 0, 'Hoàn tác a KHÔNG xoá nhật ký của b');
  }));

  check('N219 A4-7 · (rà #2896 ②) Hoàn tác Học tiếp giữ KQ lần sau → Việc đã xong không còn "Chọn bước tiếp" đã huỷ; chọn lại → mỗi lần thi một dòng', () => thu(() => {
    const xong = (cy: number) => (vx.viecXongCn({ cns: [MB], khung: 'ft', tu: '2000-01-01', cuoi: '2100-12-31', homNay: '2026-12-20' }).get(MB) as any[])
      .filter((x) => /^(thi_that|buoc_tiep):/.test(x.key) && x.key.split(/[:@]/)[1] === String(cy)).map((x) => `${x.group}|${x.xong}`).sort();
    ngay('2026-11-20');
    const a = em();
    kq(a.cy, '2026-11-19', 6, 6, 5.5, 6);
    ngay('2026-11-29');
    buocTiep.chonBuocTiep(TVV, a.cy, { chon: 'hoc_tiep', thiTiep: '2026-12-12' });
    ngay('2026-12-05');
    thiThat.datKetQuaThiThat(TVV, a.cy, { l: 7 });   // KQ một phần lần sau, trước ngày thi (HT-7)
    buocTiep.boChonBuocTiep(TVV, a.cy);
    assert(ls(a.cy).length === 1, 'KQ lần trước ở lại lịch sử (giữ KQ lần sau)');
    const sauHoan = xong(a.cy);
    assert(JSON.stringify(sauHoan) === JSON.stringify(['thi_that|2026-11-20']), `sau Hoàn tác (không còn Bước tiếp đã huỷ): ${JSON.stringify(sauHoan)}`);
    /* Phân tích Thi thật cùng nguồn: lần 1 vẫn là một dòng KQ, nhưng không còn bước tiếp "Học tiếp" đã huỷ */
    const pt = kqThi.thiThatTrongKhoang(null, { tu: '2026-11-01', den: '2026-11-30' }, { boQuyen: true }).map((r: any) => r.dong).filter((r: any) => r.cycleId === a.cy);
    assert(pt.length === 1 && pt[0].buocTiep === null, `Phân tích sau Hoàn tác giữ KQ: ${JSON.stringify(pt.map((r: any) => ({ buocTiep: r.buocTiep, ngayChon: r.ngayChon })))}`);
    ngay('2026-12-13');
    kq(a.cy, '2026-12-12', 7, 6.5, 6, 6.5);
    ngay('2026-12-14');
    buocTiep.chonBuocTiep(TVV, a.cy, { chon: 'hoc_tiep', thiTiep: '2027-01-16' });
    ngay('2026-12-20');
    const sau = xong(a.cy);
    assert(sau.filter((x) => x.startsWith('buoc_tiep|')).length === 1 && sau.filter((x) => x.startsWith('thi_that|')).length === 2,
      `chọn lại: một Bước tiếp, hai KQ: ${JSON.stringify(sau)}`);
  }));

  check('N219 A4-8 · (rà #2896 ③) migrate ghi khoá ngay lần chạy đầu dù không đổi gì → lần deploy sau không quét lại (không đè hạn Head rút tay)', () => thu(() => {
    ngay('2026-11-20');
    const a = em();
    kq(a.cy, '2026-11-19', 6, 6, 5.5, 6);
    ngay('2026-11-29');
    buocTiep.chonBuocTiep(TVV, a.cy, { chon: 'hoc_tiep' });   // chưa có Case → không `hanLuc`
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mig.KHOA_N219_HAN_HOC_TIEP);
    const ap: string[] = [];
    mig.migrateN219HanHocTiep(conn, ap);
    assert(get('SELECT 1 x FROM demo_config WHERE key = ?', mig.KHOA_N219_HAN_HOC_TIEP), 'lần chạy đầu không đổi gì vẫn ghi khoá');
    assert(ap.length === 0, `không đổi gì thì không báo: ${JSON.stringify(ap)}`);
    const x = caseVaPa(a.sid, '2026-11-29');
    const due = get('SELECT action_due FROM case_interventions WHERE id = ?', x.ivId).action_due as string;
    mig.migrateN219HanHocTiep(conn, ap);
    assert(get('SELECT action_due FROM case_interventions WHERE id = ?', x.ivId).action_due === due, 'lần sau không quét lại');
  }));

  check('N219 A4-9 · (rà lại #2896) Hoàn tác Học tiếp giữ KQ lần sau (một phần, trước ngày thi) → hạn Case / PA kéo dài GIỮ (không quá hạn ngay)', () => thu(() => {
    ngay('2026-10-26');
    const a = em();
    const x = caseVaPa(a.sid, '2026-10-26');
    ngay('2026-10-30');
    kq(a.cy, '2026-10-29', 6, 6, 5.5, 6);
    ngay('2026-11-30');
    buocTiep.chonBuocTiep(TVV, a.cy, { chon: 'hoc_tiep', thiTiep: '2026-12-19' });
    const due1 = get('SELECT action_due FROM case_interventions WHERE id = ?', x.ivId).action_due as string;
    ngay('2026-12-05');
    thiThat.datKetQuaThiThat(TVV, a.cy, { l: 7 });   // KQ một phần lần sau → Hoàn tác giữ KQ
    buocTiep.boChonBuocTiep(TVV, a.cy);
    assert(get('SELECT thi_that_l FROM learning_cycles WHERE id = ?', a.cy).thi_that_l === 7, 'giữ KQ lần sau');
    const due2 = get('SELECT action_due FROM case_interventions WHERE id = ?', x.ivId).action_due as string;
    assert(due2 === due1, `hạn PA kéo dài phải giữ khi Hoàn tác giữ KQ lần sau: ${due1} → ${due2}`);
  }));

  check('N219 A4-10 · (rà lại #2896) Hoàn tác Học tiếp ĐỔI LỚP → hạn về như trước, không còn nhật ký `hoc_tiep:*` mồ côi', () => thu(() => {
    ngay('2026-10-26');
    const a = em();
    const x = caseVaPa(a.sid, '2026-10-26');
    const due0 = get('SELECT action_due FROM case_interventions WHERE id = ?', x.ivId).action_due as string;
    ngay('2026-10-30');
    kq(a.cy, '2026-10-29', 6, 6, 5.5, 6);
    ngay('2026-11-30');
    const lop2 = get(`SELECT id FROM classes WHERE branch_id = ? AND is_fast_track = 1 AND id != ? AND status = 'active' ORDER BY id LIMIT 1`, MB, LOP).id as number;
    const r = buocTiep.chonBuocTiepCoHoanTac(TVV, a.cy, { chon: 'hoc_tiep', lopMoiId: lop2 });
    assert(r.dao && all(`SELECT 1 FROM viec_han_lan WHERE loai LIKE 'hoc_tiep:%' AND viec_id IN (?, ?)`, x.caseId, x.ivId).length > 0, `Học tiếp đổi lớp ghi nhật ký hạn: ${JSON.stringify(r.dao)}`);
    buocTiep.hoanTacHocTiepDoiLop(TVV, a.cy, r.dao);
    assert(get('SELECT action_due FROM case_interventions WHERE id = ?', x.ivId).action_due === due0, 'hạn về như trước');
    const con = all(`SELECT loai, viec_id FROM viec_han_lan WHERE loai LIKE 'hoc_tiep:%' AND viec_id IN (?, ?)`, x.caseId, x.ivId);
    assert(con.length === 0, `nhật ký hoc_tiep:* mồ côi sau Hoàn tác đổi lớp: ${JSON.stringify(con)}`);
  }));

  check('N219 A4-11 · (rà lại #2896) Học tiếp chưa có lịch thi lần sau, lộ trình có `ended_at` → KHÔNG là lần thi mới (panel giữ Học tiếp, Hoàn tác được)', () => thu(() => {
    ngay('2026-11-20');
    const a = em();
    kq(a.cy, '2026-11-19', 6, 6, 5.5, 6);
    ngay('2026-11-29');
    buocTiep.chonBuocTiep(TVV, a.cy, { chon: 'hoc_tiep' });   // không "Thi tiếp" → lần sau chưa có lịch thi
    conn.prepare(`UPDATE learning_cycles SET ended_at = '2026-12-01' WHERE id = ?`).run(a.cy);   // như Kết thúc học từ hồ sơ (cột ngày kết thúc của lộ trình)
    ngay('2026-12-10');
    const s1 = buocTiep.trangThaiBuocTiep(TVV, a.cy);
    assert(s1 && s1.chon === 'hoc_tiep', `panel mất Học tiếp (ended_at bị coi là ngày thi lần sau): ${JSON.stringify(s1 && { chon: s1.chon })}`);
    assert(maLoi(() => buocTiep.boChonBuocTiep(TVV, a.cy)) === 'không ném', 'Hoàn tác Học tiếp được');
  }));
}
