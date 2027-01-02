/**
 * PHÉP KIỂM ĐỢT 44 (A6, N478 câu 19; `docs/superpowers/specs/2026-12-26-sau-v75/44-mt-4-1.md`): MT thêm (MT4.1) của HV Fast Track. Phần máy chủ dựng trong giao dịch
 * rồi cuộn lại (`thu`).
 */
export async function runPrDot44Tests(t: any) {
  const { assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 44 · MT thêm (MT4.1)');
  const d: any = await import('../../../shared/domain/index.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const check = t.check as (ten: string, fn: () => void) => void;
  const checkAsync = t.checkAsync as (ten: string, fn: () => Promise<void>) => Promise<void>;
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { xoaBoNhoDoc }: any = await import('../platform/boNhoDoc.ts');
  const { mondayOf, ensurePeriod }: any = await import('../platform/week.ts');
  const { createApp }: any = await import('../app.ts');
  const at: any = await import('../fasttrack/attempts.ts');
  const { ghiGvChamCot }: any = await import('../cham/gvChamCot.ts');
  const { lopLucThiThat }: any = await import('../phanTich/lopLucThi.ts');
  const { huyMtLoTrinhDong, moLaiMtLoTrinh }: any = await import('../fasttrack/mt0.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const them = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const NOW = new Date().toISOString(), T2 = mondayOf(TODAY) as string, QL = P.mbManager.userId as number;
  const LOP = get(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number;
  /** Lượt MT thêm chèn thẳng vào DB (chưa có đường tạo): bốn kỹ năng, `band` null = chưa chấm. */
  const chenMtThem = (cycleId: number, so: number, tuan: string, band: number | null) => {
    const m = get(`SELECT * FROM assessment_attempts WHERE cycle_id = ? AND kind = 'mock' AND status = 'done' ORDER BY attempt_no DESC LIMIT 1`, cycleId);
    const ky = ensurePeriod(tuan).id, cn = get('SELECT branch_id b FROM classes WHERE id = ?', m.class_id).b;
    const id = them(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, plan_source, status, target_at_attempt, created_by, created_at, updated_at, o_cho_tu, tuan_goc_id)
      VALUES (?,?,?,'mtp',?,?,'manual',?,?,?,?,?,NULL,?)`, cycleId, m.student_id, so, m.class_id, ky, band === null ? 'planned' : 'done', m.target_at_attempt, QL, NOW, NOW, ky);
    for (const k of ['listening', 'reading', 'writing', 'speaking']) them(`INSERT INTO attempt_skills (attempt_id, skill, required, planned_period_id, plan_source, sit_status, created_at, branch_id) VALUES (?,?,1,?,'manual',?,?,?)`, id, k, ky, band === null ? 'scheduled' : 'sat', NOW, cn);
    if (band !== null) for (const k of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) {
      const r = !/\d|speak/.test(k), c = r ? null : band;
      them(`INSERT INTO assessment_scores (attempt_id, skill, raw_score, c1, c2, c3, c4, band, entered_by, entered_at, nhap_dau_ngay) VALUES (?,?,?,?,?,?,?,?,?,?,?)`, id, k, r ? 5 : null, c, c, c, c, band, QL, NOW, TODAY);
    }
    xoaNho(); xoaBoNhoDoc(); return id;
  };
  const xaBo = () => { xoaNho(); xoaBoNhoDoc(); };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xaBo(); fn(); } finally { conn.exec('ROLLBACK'); xaBo(); } };
  const may = createApp().listen(0);
  const goc = `http://127.0.0.1:${(may.address() as any).port}/api`, ck = new Map<number, string>();
  const goi = async (u: number, method: string, url: string, body?: unknown): Promise<{ status: number; json: any }> => {
    if (!ck.has(u)) {
      const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: u }) });
      ck.set(u, (s.headers.get('set-cookie') ?? '').split(';')[0]);
    }
    const r = await fetch(`${goc}${url}`, { method, headers: { 'content-type': 'application/json', cookie: ck.get(u)! }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, json: await r.json().catch(() => null) };
  };
  /** HV đang học lớp demo, MT mới nhất đã xong, chưa có MT nào chờ ở tuần `tuan`. */
  const HV = all(`SELECT a.student_id AS sid, a.cycle_id AS cy, MAX(a.attempt_no) AS n, s.consultant_user_id AS tvv FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.status = 'active' AND cy.route IS NOT NULL
    JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = ? AND e.status = 'active' JOIN students s ON s.id = a.student_id WHERE a.kind = 'mock' AND a.status = 'done' GROUP BY a.cycle_id ORDER BY a.student_id`, LOP);

  // ---------------------------------------------------------------- Việc 1
  check('44-1 · số MT thêm: 4.1, 4.2, dùng lại số đã huỷ, chưa thi thì 0.1; MT kế vẫn là số nguyên; mã lượt mt:4.1', () => {
    const L = (attempt_no: number, o: object = {}) => ({ attempt_no, status: 'done', coDiem: true, ...o });
    const bon = [1, 2, 3, 4].map((n) => L(n));
    bang([d.soMtThem(bon), d.soMtThem([...bon, L(4.1)]), d.soMtThem([...bon, L(4.1, { status: 'cancelled', coDiem: false })])], [4.1, 4.2, 4.1], 'đã thi MT4');
    bang(d.soMtThem([...bon, L(4.1, { status: 'cancelled', coDiem: true })]), 4.2, 'số huỷ còn điểm không dùng lại');
    bang([d.soMtThem([]), d.soMtThem([L(1, { status: 'planned', coDiem: false })])], [0.1, 0.1], 'chưa thi MT nào');
    bang(d.soMtThem([L(1), L(2, { status: 'planned', coDiem: false, daThi: true }), L(3, { status: 'planned', coDiem: false })]), 2.1, 'MT2 đã làm bài, chưa chấm');
    bang(d.soMtThem([L(2, { status: 'cancelled' }), L(1)]), 1.1, 'MT đã huỷ không là gốc');
    bang(d.soMtThem([L(1), ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => L(Number(`1.${k}`)))]), null, 'hết 9 số');
    bang([d.soMtKeTiep([1, 2, 3, 4, 4.1].map((n) => L(n))), d.soMtKeTiep([L(0.1)])], [5, 1], 'MT kế');
    for (const m of ['mt:4.1', 'mt:0.1', 'mt:12.9']) bang(d.vietMaLuot(d.docMaLuot(m)), m, m);
    bang([d.docMaLuot('mt:4.1'), d.nhanMaLuot(d.docMaLuot('mt:4.1'))], [{ loai: 'mt', so: 4.1 }, 'MT4.1'], 'mã MT4.1');
    bang(['mt:4.0', 'mt:4.10', 'cp:2.1', 'mt:04.1', 'mt:4.'].map((m) => d.docMaLuot(m)), [null, null, null, null, null], 'mã sai');
    bang([d.laMtThem({ kind: 'mtp' }), d.laMtThem({ kind: 'mock' }), d.khongKyVong({ kind: 'mtp' }), d.khongKyVong({ kind: 'mt0' }), d.khongKyVong({ kind: 'mock' }), d.laMt0({ kind: 'mtp' })], [true, false, true, true, false, false], 'loại');
  });

  try {
  // ---------------------------------------------------------------- Việc 2
    await checkAsync('44-2 · MT thêm điểm 2.0 không đổi con số nào: Danh sách, Hồ sơ HV, Hồ sơ Lớp, Tổng quan, Phân tích, SOS, Báo cáo PH, theo năm vai', async () => {
      assert(HV.length >= 3, `bộ demo: cần 3 HV có MT đã xong (được ${HV.length})`);
      const vai = [QL, P.admin.userId, P.coreTeacher.userId, P.sTeacher.userId, HV.find((x) => x.tvv)?.tvv].filter(Boolean) as number[];
      const duong = ['/hoc-vien-lop', '/hoc-vien-lop?goc=sos', '/hoc-vien-lop?kem=sos', '/students', `/classes/${LOP}`, `/classes/${LOP}/roster`, `/classes/${LOP}/progress`, `/classes/${LOP}/tien-do`, `/classes/${LOP}/tong-ket`,
        `/classes/${LOP}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1`, `/classes/${LOP}/phan-tich-lop`, `/classes/${LOP}/issue-board`, `/classes/${LOP}/phoi-hop-sos`, `/classes/${LOP}/y-thuc`, `/classes/${LOP}/transition`, `/classes/${LOP}/bao-cao-ph`,
        '/tong-quan/v5?ct=ft', '/tong-quan/ql?ct=ft', '/tong-quan/chi-nhanh', '/tong-quan/lop-toi-day?ct=ft', '/tong-quan/mock-test', '/phan-tich/tong-hop?ct=ft', '/phan-tich/giao-vien', '/phan-tich/ket-qua-thi', '/phan-tich/bao-cao/ket-qua-mt', '/phan-tich/hieu-qua-pa',
        '/metrics/hv-sos-hien-tai', '/metrics/hv-duoi-ky-vong-mon?skill=reading', '/metrics/hv-duoi-ky-vong-mon?skill=speaking', '/my-work', '/cases', '/highlights', '/xuat-mt/xem-truoc',
        ...HV.slice(0, 3).flatMap((h) => [...['', '/hanh-trinh', '/skill-board', '/lo-trinh', '/phoi-hop-sos', '/y-thuc', '/bai-tren-lop', '/handover', '/quay-lai'].map((x) => `/students/${h.sid}${x}`), `/hoc-vien-lop/em/${h.sid}`, `/lo-trinh/${h.cy}/tong-ket`, `/cycles/${h.cy}/buoc-tiep`])];
      const chup = async () => {
        const o = new Map<string, string>();
        for (const u of vai) for (const x of duong) { const r = await goi(u, 'GET', x); if (/^\/students\/\d+$/.test(x) && r.json) delete r.json.mtThem; o.set(`${u} ${x}`, `${r.status} ${JSON.stringify(r.json)}`); }
        return o;
      };
      await chup(); const truoc = await chup();
      /* Hai HV đã chấm 2.0 tuần trước, một HV mới xếp ba tuần nữa. */
      const ids = HV.slice(0, 3).map((h, i) => (i < 2 ? chenMtThem(h.cy, Number(`${h.n}.1`), addDays(T2, -7), 2) : chenMtThem(h.cy, Number(`${h.n}.1`), addDays(T2, 21), null)));
      const sau = await chup();
      assert([...truoc.values()].filter((x) => x.startsWith('200')).length > 150, `ít đường đọc được: ${[...truoc.values()].filter((x) => x.startsWith('200')).length}`);
      const khac = [...truoc].filter(([k, v]) => sau.get(k) !== v).map(([k]) => k);
      for (const id of ids) for (const b of ['assessment_scores', 'attempt_skills']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(id);
      for (const id of ids) conn.prepare('DELETE FROM assessment_attempts WHERE id = ?').run(id);
      xoaBoNhoDoc();
      assert(!khac.length, `${khac.length} đường đổi: ${khac.join(' · ')}`);
    });
    check('44-2b · MT thêm không có kỳ vọng, không có mức SOS', () => {
      const a = { kind: 'mtp', attempt_no: 2.1, target_at_attempt: 6.5, route_at_attempt: 'LT1', route: 'LT1', created_at: NOW };
      bang([at.kyVongCuaLuot(a), at.kyVongCuaLuot({ ...a, kind: 'mock', attempt_no: 2 }) === null], [null, false], 'kỳ vọng');
    });
  // ---------------------------------------------------------------- Việc 3
    const KN = ['listening', 'reading', 'writing', 'speaking'], tuanDu = (w: string) => { const id = ensurePeriod(w).id; return Object.fromEntries(KN.map((k) => [k, id])); };
    const luotCua = (cy: number) => all(`SELECT a.id, a.attempt_no AS so, a.kind, a.status, p.week_start AS tuan FROM assessment_attempts a LEFT JOIN report_periods p ON p.id = a.planned_period_id WHERE a.cycle_id = ? ORDER BY a.attempt_no`, cy);
    const MAX_TRUOC = get('SELECT MAX(id) AS m FROM assessment_attempts').m as number;
    const xep = (u: number, sid: number, w: string, o: object = {}) => goi(u, 'POST', '/ke-hoach-test/xep-moi', { studentId: sid, tuan: tuanDu(w), force: true, ...o });
    const h = HV[0]!, nen = Number(h.n);
    /* MT kế đã xếp bốn tuần nữa (HV có sẵn thì dùng luôn tuần của lượt đó). */
    let ke = luotCua(h.cy).find((x) => x.kind === 'mock' && x.so === nen + 1);
    if (!ke) { const r = await xep(QL, h.sid, addDays(T2, 28)); assert(r.status === 200, `xếp MT kế: ${r.status} ${JSON.stringify(r.json)}`); ke = luotCua(h.cy).find((x) => x.so === nen + 1)!; }
    const ban = new Set(luotCua(h.cy).map((x) => x.tuan)), ranh: string[] = [];
    for (let i = 0; ranh.length < 4; i += 1) { const w = addDays(T2, 7 * i); if (!ban.has(w)) ranh.push(w); }
    await checkAsync('44-3a · xếp MT thêm: n.1, n.2, MT kế giữ số và tuần; trùng tuần, lớp thường 400; GV bộ môn 403; bỏ rồi xếp lại dùng lại số; Hoàn tác', async () => {
      const r1 = await xep(QL, h.sid, ranh[0]!, { them: true, hoanTac: true });
      bang([r1.status, r1.json?.kind, r1.json?.attempt_no], [200, 'mtp', Number(`${nen}.1`)], `lần 1 ${r1.json?.error ?? ''}`);
      const r2 = await xep(QL, h.sid, ranh[1]!, { them: true, hoanTac: true });
      bang([r2.status, r2.json?.attempt_no], [200, Number(`${nen}.2`)], 'lần 2');
      bang(luotCua(h.cy).find((x) => x.so === nen + 1), ke, 'MT kế');
      bang(all('SELECT skill, required FROM attempt_skills WHERE attempt_id = ? ORDER BY skill', r1.json.id).length, 4, 'bốn kỹ năng');
      for (const [ten, w] of [['MT kế', ke!.tuan], ['MT thêm khác', ranh[0]!]]) { const r = await xep(QL, h.sid, w, { them: true }); assert(r.status === 400 && /đã có MT/.test(JSON.stringify(r.json)), `trùng tuần ${ten}: ${r.status} ${JSON.stringify(r.json)}`); }
      const doi = await goi(QL, 'POST', `/attempts/${r2.json.id}/skills/reading/week`, { periodId: ensurePeriod(ranh[0]!).id });
      assert(doi.status >= 400, `dời vào tuần đã có MT thêm khác: ${doi.status}`);
      const lt = get(`SELECT e.student_id AS s FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN learning_cycles cy ON cy.student_id = e.student_id AND cy.status = 'active' AND cy.route IS NULL
        WHERE c.code = 'MB FOU 12' AND e.status = 'active' LIMIT 1`).s as number;
      const rt = await xep(QL, lt, ranh[2]!, { them: true });
      assert(rt.status === 400 && /Chỉ Fast Track có MT thêm/.test(JSON.stringify(rt.json)), `lớp thường: ${rt.status} ${JSON.stringify(rt.json)}`);
      const gv = await xep(P.subjectTeacher.userId, h.sid, ranh[2]!, { them: true });
      bang(gv.status, 403, 'GV bộ môn');
      const kep = await xep(QL, h.sid, ranh[2]!, { attemptNo: Number(`${nen}.3`) });
      assert(kep.status === 400, `số lẻ không qua "them": ${kep.status} ${JSON.stringify(kep.json)}`);
      const ht = await goi(QL, 'POST', '/ke-hoach-test/hoan-tac', { dao: r2.json.dao });
      bang([ht.status, luotCua(h.cy).some((x) => x.id === r2.json.id)], [200, false], `Hoàn tác ${JSON.stringify(ht.json)}`);
      /* Bỏ (đường xoá MT đang có) rồi xếp lại: dùng lại số, đủ bốn kỹ năng; Hoàn tác lần xếp lại trả về đúng "đã bỏ". */
      const bo = await goi(QL, 'POST', `/attempts/${r1.json.id}/xoa`, {});
      bang(bo.status, 200, `bỏ ${JSON.stringify(bo.json)}`);
      const lai = await xep(QL, h.sid, ranh[1]!, { them: true, hoanTac: true });
      bang([lai.status, lai.json?.id, lai.json?.attempt_no], [200, r1.json.id, Number(`${nen}.1`)], `xếp lại ${JSON.stringify(lai.json)}`);
      bang(all('SELECT DISTINCT required FROM attempt_skills WHERE attempt_id = ?', r1.json.id).map((x) => x.required), [1], 'kỹ năng sau khi xếp lại');
      const ht2 = await goi(QL, 'POST', '/ke-hoach-test/hoan-tac', { dao: lai.json.dao });
      bang([ht2.status, all('SELECT DISTINCT required FROM attempt_skills WHERE attempt_id = ?', r1.json.id).map((x) => x.required)], [200, [0]], `Hoàn tác xếp lại ${JSON.stringify(ht2.json)}`);
      const dua = await goi(QL, 'POST', `/attempts/${r1.json.id}/dua-lai-ca-luot`, {});
      bang([dua.status, luotCua(h.cy).find((x) => x.id === r1.json.id)?.tuan], [200, ranh[0]], `Hoàn tác bỏ ${JSON.stringify(dua.json)}`);
    });
    await checkAsync('44-3b · chấm đủ điểm 2.0: lượt xong, không Case, PA, chuông; GV Speaking chi nhánh khác chấm S được, GV đọc thì không; MT kế vẫn là số nguyên', async () => {
      const w = [0, 1].map((i) => addDays(T2, -7 * i)).find((x) => !ban.has(x));
      assert(w, 'cần HV trống tuần này hoặc tuần trước');
      const { json: m } = await xep(QL, h.sid, w, { them: true });
      bang([m?.kind, m?.status], ['mtp', 'planned'], `xếp tuần ${w} ${JSON.stringify(m)}`);
      const dem = () => ['sos_cases', 'case_interventions', 'sos_coordination_actions', 'notifications', 'tasks'].map((b) => get(`SELECT COUNT(*) AS n FROM ${b}`).n);
      const accounts: any = await import('../platform/accounts.ts');
      const gv = (ma: string, cn: string, kn: string) => accounts.createAccount(P.admin, { email: `d44.${ma}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d44', fullName: `Thử Đợt 44 ${ma}`, roles: [{ role: 'teacher', branches: [cn] }], skills: [kn] }).userId as number;
      const gvS = gv('s', 'CP', 'speaking'), gvCheo = gv('c', 'MB', 'speaking'), gvR = gv('r', 'MB', 'reading');
      xoaNho(); xoaBoNhoDoc();
      const d0 = dem(), tc = { criteria: [2, 2, 2, 2] };
      const { loadPrincipal }: any = await import('../permissions.ts');
      const cho = at.listAttempts(loadPrincipal(gvCheo), { classIds: [LOP], chiConO: true, scope: 'managed', phamViCham: true, chiSCheoNgoai: true }).rows;
      assert(cho.some((r: any) => r.id === m.id), 'GV Speaking cùng chi nhánh, không dạy lớp: danh sách bài cần chấm thiếu MT thêm');
      const sai = await goi(gvR, 'PUT', `/attempts/${m.id}/scores/speaking`, tc);
      const dung = await goi(gvS, 'PUT', `/attempts/${m.id}/scores/speaking`, tc);
      bang([sai.status, dung.status], [403, 200], `S: ${JSON.stringify([sai.json, dung.json?.error])}`);
      for (const [k, b] of [['listening', { band: 2 }], ['reading', { band: 2 }], ['writing1', tc], ['writing2', tc]] as const) { const r = await goi(QL, 'PUT', `/attempts/${m.id}/scores/${k}`, b); bang(r.status, 200, `${k} ${JSON.stringify(r.json?.error ?? '')}`); }
      bang(get('SELECT status FROM assessment_attempts WHERE id = ?', m.id).status, 'done', 'trạng thái lượt');
      bang(dem(), d0, 'Case, PA, Phối hợp, chuông, việc');
      if (luotCua(h.cy).some((x) => x.so === nen + 1 && x.id > MAX_TRUOC)) conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE id = ?`).run(ke!.id);
      xoaNho(); xoaBoNhoDoc();
      const { nextAttemptNo }: any = await import('../fasttrack/cycles.ts');
      const n = nextAttemptNo(h.cy); assert(Number.isInteger(n) && n > nen, `MT kế: ${n}`);
    });
    check('44-3c · kết thúc lộ trình: MT thêm chưa tới tuần huỷ cùng MT chính, mở lại thì về như trước', thu(() => {
      const x = HV[1], id = chenMtThem(x.cy, x.n + 0.9, addDays(T2, 7 * 30), null), tt = () => get('SELECT status FROM assessment_attempts WHERE id = ?', id).status;
      conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?`).run(TODAY, x.cy); xaBo();
      assert(huyMtLoTrinhDong(null, [x.cy]).includes(id) && tt() === 'cancelled', `chưa huỷ: ${tt()}`);
      moLaiMtLoTrinh(null, [x.cy], 'thử'); bang(tt(), 'planned', 'mở lại lộ trình');
    }));
    check('44-3d · chọn GV chấm S ở đầu cột MT4.1 được nhớ', thu(() => {
      const kq = ghiGvChamCot(P.admin, { classId: LOP, dot: 'mt4.1', gv: { kieu: 'ngoai', ten: 'Thử Đợt 44' } });
      bang(kq.gv, { kieu: 'ngoai', ten: 'Thử Đợt 44' }, 'GV chấm');
      let loi = 0; for (const dot of ['mt4.10', 'mt4.0', 'mt4.']) try { ghiGvChamCot(P.admin, { classId: LOP, dot, gv: null }); } catch { loi += 1; }
      bang(loi, 3, 'mã đợt sai phải 400');
    }));
    check('44-3e · lớp lúc thi thật không đổi theo MT thêm', thu(() => {
      const x = HV[0], khac = get('SELECT id FROM classes WHERE id != ? AND is_fast_track = 1 ORDER BY id LIMIT 1', LOP).id, lop = () => lopLucThiThat([{ id: x.cy, student_id: -1, ngay: TODAY }]).get(x.cy);
      const truoc = lop(), id = chenMtThem(x.cy, x.n + 0.9, addDays(T2, 7 * 30), null);
      conn.prepare('UPDATE assessment_attempts SET class_id = ? WHERE id = ?').run(khac, id); xaBo();
      assert(truoc && lop() === truoc, `lớp ${truoc} → ${lop()}`);
    }));
  // ---------------------------------------------------------------- Việc 4
    await checkAsync('44-4 · nhãn "MT2.1" và đường mở: Công việc, Lịch Test, bảng Điểm theo lượt, bảng GV trễ; không chỗ nào hiện chữ "mtp"', async () => {
      const x = HV[1]!, so = Number(`${x.n}.1`), nhan = `MT${so}`, id = chenMtThem(x.cy, so, addDays(T2, -7), null), ky = ensurePeriod(addDays(T2, -7)).id;
      (await import('../fasttrack/conOCho.ts') as any).capNhatConOChoTatCa(); xoaNho(); xoaBoNhoDoc();
      const nhanMtp = (o: any, duong = ''): string[] => o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => nhanMtp(v, `${duong}.${k}`))
        : typeof o === 'string' && /mtp/i.test(o) && !/kind$|^\.?.*\.key$|khoa$|viec$|\.bai$/i.test(duong) ? [`${duong}=${o}`] : [];
      const gvR = P.lrTeacher.userId as number;
      const mw = await goi(gvR, 'GET', '/my-work'), dong = (mw.json?.dong ?? mw.json?.items ?? []).filter((d: any) => JSON.stringify(d).includes(nhan));
      assert(dong.length, `/my-work của GV không có dòng ${nhan}: ${JSON.stringify(mw.json).slice(0, 400)}`);
      const viec = dong.find((v: any) => v.luot === `mt:${so}`);
      assert(viec && String(viec.contextLabel).includes(nhan), `dòng việc: ${JSON.stringify(dong).slice(0, 500)}`);
      const lt = await goi(QL, 'GET', `/cham/lich-test?periodId=${ky}`);
      assert(JSON.stringify(lt.json).includes(`"dotLabel":"${nhan}"`), `Lịch Test không có ${nhan}: ${JSON.stringify(lt.json).slice(0, 300)}`);
      const bg = await goi(QL, 'GET', `/classes/${LOP}/diem-theo-luot/${encodeURIComponent(`mt:${so}`)}`);
      bang([bg.status, bg.json?.luot?.nhan, bg.json?.ft?.rows?.some((r: any) => r.attemptId === id), bg.json?.chuaCoLich], [200, nhan, true, []], `bảng lượt ${JSON.stringify(bg.json).slice(0, 200)}`);
      const ct = await goi(QL, 'GET', `/attempts/${id}`);
      bang([ct.status, ct.json?.kind, ct.json?.attemptNo, ct.json?.result?.expectation ?? null, ct.json?.result?.sosLevel ?? null, ct.json?.caseLuot ?? []], [200, 'mtp', so, null, null, []], 'phiếu Test');
      const duong = ['/cham/lich-test', `/cham/lich-test?periodId=${ky}`, '/cham/lich-test/qua-han', '/cham/thieu-diem', '/cham/qua-30-ngay', `/classes/${LOP}/diem-theo-luot`, `/classes/${LOP}/ho-so?phan=viecCuaToi,overview&tuy=1`, '/my-work', '/my-work/cham-speaking', '/tong-quan/v5?ct=ft', '/tong-quan/ql?ct=ft', '/ke-hoach-test/lop',
        `/ke-hoach-test/ft/${LOP}`, `/students/${x.sid}`, `/students/${x.sid}/quay-lai`, `/attempts/${id}`, '/hoc-vien-lop', `/hoc-vien-lop/em/${x.sid}`];
      const sai: string[] = [];
      for (const u of [QL, gvR, P.coreTeacher.userId]) for (const w of duong) { const r = await goi(u, 'GET', w); if (r.status === 200) sai.push(...nhanMtp(r.json).map((s) => `${w} ${s}`)); }
      assert(!sai.length, `chữ mtp: ${[...new Set(sai)].slice(0, 12).join(' · ')}`);
      bang([d.duongDotTest({ id: 9, kind: 'mtp' }), d.duongDotTest({ id: 9, kind: 'mtp', classId: 1 }, 'reading'), d.nhanDotNgan('mtp', 4.1)], ['/mock-test/9', '/mock-test/9?kn=reading', 'MT4.1'], 'đường mở');
      for (const b of ['assessment_scores', 'attempt_skills']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(id);
      conn.prepare('DELETE FROM assessment_attempts WHERE id = ?').run(id); xoaBoNhoDoc();
    });
    check('44-4b · chuông, tên việc không cắt "MT4.1" thành "MT4"', () => {
      const tin = { id: 1, kind: 'nhan_xet_speaking', title: 'Nhận xét Speaking chấm chéo · HV Thử · MT4.1', body: 'FT 101 · chấm bởi Người Chấm', dedup_key: 'nxs:9', duong: null, entity_type: null, entity_id: null, created_at: NOW, read_at: null, danh_dau: 0,
        student_id: 1, ten_hv: 'HV Thử', lop: 'FT 101', han: null, loai: 'nx_speaking', cua_ban: 1, gop: 'nxs:1:4.1', boi: null, ten_boi: null, hv: [{ id: 1, ten: 'HV Thử' }] };
      const cau = JSON.stringify(d.cauDong(d.dongTinChuong([tin])[0], TODAY));
      assert(cau.includes('MT4.1'), cau);
      const ten = JSON.stringify(d.tenViecDu({ key: 'mt-trung:1:2026-09-14', group: 'missing_data', tieuDe: 'Xếp lại MT trùng tuần · HV Thử', phu: 'MT4 · MT4.1 · W3 SEP', studentName: 'HV Thử', contextLabel: null, reason: '', kind: null }));
      assert(ten.includes('MT4, 4.1'), ten);
    });
    check('44-4c · tab Hành trình: MT thêm không mở giai đoạn; chưa thi thì ở Sắp tới, đã qua thì ở Sự kiện khác của MT chính trước nó', () => {
      const L = [{ khoa: 'a4', id: 4, iso: '2026-08-17', coDiem: true }, { khoa: 'a5', id: 5, iso: '2026-10-19', coDiem: false }];
      const mt = (so: string, id: number, iso: string, coDiem: boolean) => ({ khoa: `mtp${id}`, id, iso, coDiem, them: { khoa: `mtp${id}`, loai: 'mt_them', luotId: id, ngay: iso, ten: so } });
      const sk = { moc: [{ khoa: 'case', ngay: '2026-09-09', loai: 'case', luotId: 4, ten: 'Case' }, { khoa: 'cl', ngay: '2026-09-10', loai: 'chuyen_lop', ten: 'Chuyển lớp' }], khac: [] };
      const r = d.chiaGiaiDoan([...L, mt('MT4.1', 41, '2026-09-07', true), mt('MT4.2', 42, '2026-09-28', false)], '2026-09-16', sk);
      bang([r.sapToi, r.giaiDoan.map((g: any) => [g.khoa, g.moc.map((m: any) => m.khoa), g.khac.map((m: any) => m.ten)])], [['mtp42', 'a5'], [['a4', ['cl', 'case'], ['MT4.1']]]], 'có MT thêm');
      const r0 = d.chiaGiaiDoan(L, '2026-09-16', sk); bang(r0.giaiDoan.map((g: any) => [g.khoa, g.moc]), r.giaiDoan.map((g: any) => [g.khoa, g.moc]), 'mốc của MT chính');
      bang(d.chiaGiaiDoan([mt('MT0.1', 1, '2026-08-03', false)], '2026-09-16', { moc: [], khac: [] }).dau.khac.map((m: any) => m.ten), ['MT0.1'], 'chưa có MT chính: ở Bắt đầu lộ trình');
    });
  // ---------------------------------------------------------------- Việc 5
    await checkAsync('44-5 · Hồ sơ HV có `mtThem` riêng, Kế hoạch Test có MT thêm mà cột, MT kế y hệt; hộp "+ MT" chỉ đưa tuần xếp được; HV đã bỏ MT thêm thì không hiện', async () => {
      const x = HV[2]!, so = Number(`${x.n}.1`), luoi = async () => (await goi(QL, 'GET', `/ke-hoach-test/ft/${LOP}`)).json, emO = (l: any) => l.hang.find((q: any) => q.studentId === x.sid);
      const bo = (l: any) => { const { mtThem, soThem, ...h } = emO(l); return JSON.stringify([l.cot, l.cotMt0, h]); };
      /* MT kế của HV này (bộ mẫu xếp tuần này) dời sang bốn tuần nữa để có chỗ xen. */
      for (const [b, k] of [['attempt_skills', 'attempt_id'], ['assessment_attempts', 'id']]) conn.prepare(`UPDATE ${b} SET planned_period_id = ? WHERE ${k} IN (SELECT id FROM assessment_attempts WHERE cycle_id = ? AND kind = 'mock' AND attempt_no > ? AND status = 'planned')`).run(ensurePeriod(addDays(T2, 28)).id, x.cy, x.n);
      xaBo();
      const l0 = await luoi(); bang([emO(l0).mtThem, emO(l0).soThem], [[], so], 'chưa có MT thêm');
      const ch = await goi(QL, 'GET', `/ke-hoach-test/them-mt/${x.sid}`);
      bang([ch.status, ch.json?.them?.so, ch.json?.ke?.so], [200, so, emO(l0).soKeTiep], `hộp + MT ${JSON.stringify(ch.json).slice(0, 200)}`);
      const lich = new Set(all(`SELECT DISTINCT p.week_start AS w FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id AND k.required = 1 JOIN report_periods p ON p.id = k.planned_period_id WHERE a.cycle_id = ? AND a.status != 'cancelled'`, x.cy).map((r) => r.w));
      for (const k of ['ke', 'them'] as const) assert(ch.json[k].tuan.length && ch.json[k].tuan.every((w: any) => w.weekStart >= T2 && !lich.has(w.weekStart) && w.periodId), `tuần của ${k}: ${JSON.stringify(ch.json[k]).slice(0, 300)}`);
      const r = await xep(QL, x.sid, ch.json.them.tuan[0].weekStart, { them: true, force: false }), id = r.json?.id;
      bang([r.status, r.json?.attempt_no], [200, so], `xếp tuần đầu của hộp ${JSON.stringify(r.json)}`);
      const l1 = await luoi(); assert(bo(l1) === bo(l0), 'lưới Kế hoạch Test đổi ngoài MT thêm');
      bang([emO(l1).mtThem.map((q: any) => [q.attemptId, q.attemptNo, Object.keys(q.kn).length]), emO(l1).soThem], [[[id, so, 4]], Number(`${x.n}.2`)], 'lưới');
      const hs = (await goi(QL, 'GET', `/students/${x.sid}`)).json;
      bang([hs.mtThem, hs.attempts.some((a: any) => a.id === id)], [[{ id, nhan: `MT${so}`, tuan: ch.json.them.tuan[0].weekStart, diem: {}, overall: null }], false], 'hồ sơ, chưa chấm');
      bang((await goi(QL, 'POST', `/attempts/${id}/xoa`, {})).status, 200, 'bỏ');
      const l2 = await luoi(); bang([(await goi(QL, 'GET', `/students/${x.sid}`)).json.mtThem, emO(l2).mtThem, emO(l2).soThem], [[], [], so], 'đã bỏ');
      bang((await goi(QL, 'POST', `/attempts/${id}/dua-lai-ca-luot`, {})).status, 200, 'Hoàn tác bỏ');
      for (const [k, b] of [['listening', { band: 5 }], ['reading', { band: 6 }], ['writing1', { criteria: [5, 5, 5, 5] }], ['writing2', { criteria: [6, 6, 6, 6] }], ['speaking', { criteria: [5, 5, 5, 5] }]] as const) { const q = await goi(QL, 'PUT', `/attempts/${id}/scores/${k}`, b); bang(q.status, 200, `${k} ${JSON.stringify(q.json?.error ?? '')}`); }
      conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ?').run(ensurePeriod(ch.json.them.tuan[0].weekStart).id, id);
      const h2 = (await goi(QL, 'GET', `/students/${x.sid}`)).json.mtThem[0];
      bang([h2.diem.listening, h2.diem.reading, h2.diem.speaking, h2.diem.writing1, h2.diem.writing2, typeof h2.diem.writing, typeof h2.overall], [5, 6, 5, 5, 6, 'number', 'number'], `hồ sơ, đã chấm ${JSON.stringify(h2)}`);
      bang([(await goi(P.sTeacher.userId, 'GET', `/ke-hoach-test/them-mt/${x.sid}`)).status, (await goi(QL, 'GET', `/students/${x.sid}`)).json.viewer.xepMt, (await goi(P.sTeacher.userId, 'GET', `/students/${x.sid}`)).json.viewer.xepMt], [403, true, false], 'quyền nút + MT');
    });
    // ---------------------------------------------------------------- Việc 6
    const { quayLaiHoc, doiTrangThai }: any = await import('../students/trangThaiHv.ts');
    for (const [ten, ngayDung, cach, mong] of [
      ['Fast Track nghỉ 5 tuần', -36, 'hoc_tiep', 5], ['Fast Track nghỉ 6 ngày', -6, 'hoc_tiep', 0], ['Fast Track nghỉ 5 tuần, Lộ trình mới', -36, 'lo_trinh_moi', 0], ['lớp thường nghỉ 5 tuần', -36, 'hoc_tiep', 0],
    ] as const) check(`44-6 · Quay lại học, HV ${ten}: ${mong ? 'mô tả việc có dòng xem MT thêm' : 'không có dòng xem MT thêm'}`, thu(() => {
      const ft = ten.startsWith('Fast'), sid = ft ? HV[1]!.sid : get(`SELECT e.student_id AS s FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN students s ON s.id = e.student_id AND s.status = 'active'
        WHERE c.code = 'MB BE 03' AND e.status = 'active' ORDER BY 1 LIMIT 1`).s as number;
      doiTrangThai(P.mbManager, sid, { status: 'inactive', date: addDays(TODAY, ngayDung), reason: 'Thử 44', huyLenh: true }); xaBo();
      quayLaiHoc(P.mbManager, sid, { cach, date: TODAY, taoViec: true, ...(cach === 'lo_trinh_moi' ? { mucTieu: 7 } : {}) });
      const v = get(`SELECT note, tuyen_loai AS loai FROM tasks WHERE tuyen_loai IN ('quay_lai', 'lo_trinh_moi') ORDER BY id DESC LIMIT 1`);
      const n = all(`SELECT note FROM tasks WHERE tuyen_loai IN ('quay_lai', 'lo_trinh_moi') AND id >= (SELECT MAX(id) FROM tasks WHERE tuyen_loai IS NOT NULL AND parent_task_id IS NULL)`).map((r) => r.note).join('\n');
      assert(v && (cach === 'hoc_tiep' ? v.loai === 'quay_lai' : v.loai === 'lo_trinh_moi'), `việc: ${JSON.stringify(v)}`);
      bang([v.note.split('\n').filter((x: string) => /xem có cần/.test(x)), /xem có cần/.test(n)], [mong ? [`- Nghỉ ${mong} tuần, xem có cần MT${HV[1]!.n}.1`] : [], !!mong], `mô tả: ${v.note}`);
    }));
  } finally { may.close(); }
}
