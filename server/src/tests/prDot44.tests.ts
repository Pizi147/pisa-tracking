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
        `/classes/${LOP}/ho-so?phan=overview,roster,diemTheoLuot,hvCu`, `/classes/${LOP}/phan-tich-lop`, `/classes/${LOP}/issue-board`, `/classes/${LOP}/phoi-hop-sos`, `/classes/${LOP}/y-thuc`, `/classes/${LOP}/transition`, `/classes/${LOP}/bao-cao-ph`,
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
  } finally { may.close(); }
}
