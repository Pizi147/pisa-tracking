/**
 * PHÉP KIỂM 39c (docs/superpowers/specs/2026-12-26-sau-v75/39c-phan-tich.md): hiệu quả PA theo điểm MT sau, "Kỹ năng và phương án" (Phân tích › SOS),
 * tab Phân tích lớp. Dữ liệu thử dựng trong giao dịch rồi ROLLBACK (`thu`).
 */
export async function runPr39cPhanTichTests(t: { check: any; checkAsync: any; assert: any; assertThrows: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const nguCanh = await import('../platform/nguCanhRequest.ts');
  const { xoaNho } = nguCanh;
  const { capDiemPa, moiHvMotCap, demCap } = await import('../phanTich/capDiemPa.ts');
  const { paTotNhat, tiLeCap } = await import('../../../shared/domain/phanTich.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const cn = (ma: string) => get('SELECT id FROM branches WHERE code = ?', ma).id as number;
  const MB = cn('MB');
  const NOW = new Date().toISOString();
  const T2 = week.mondayOf(TODAY) as string;
  const ngay = (n: number) => addDays(T2, n);
  let so = 0;

  // ---------------------------------------------------------------- dựng dữ liệu
  type Hv = { sid: number; cy: number; ten: string };
  const lopFt = (code: string, branchId = MB) => intake.createClass(P.admin, { code, branchId, kind: 'FT', isFastTrack: true, route: 'RF', startDate: ngay(-140), startPeriodId: week.ensurePeriod(ngay(-140)).id }).id as number;
  const lopThuong = (code: string, branchId = MB, ct = 'FOU') => intake.createClass(P.admin, { code, branchId, kind: ct, isFastTrack: false, programmeCode: ct, startDate: ngay(-140), startPeriodId: week.ensurePeriod(ngay(-140)).id }).id as number;
  const loTrinh = (sid: number, seq: number, ct = 'FT', kck = 0) => Number(chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, khong_cam_ket, created_at) VALUES (?,?,?,?,6,?,?,?,?)`,
    sid, seq, ct === 'FT' ? 'RF' : null, ct, ngay(-140 + seq), seq === 1 ? 'active' : 'completed', kck, NOW).lastInsertRowid);
  const ghiDanh = (sid: number, lop: number, tu: number, den: number | null = null) => chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?,?,?,?,?,?)`,
    sid, lop, den === null ? 'active' : 'transferred', ngay(tu), den === null ? null : ngay(den), NOW);
  const hvMoi = (lop: number | null, o: { ct?: string; kck?: number; ten?: string; cnId?: number } = {}): Hv => {
    const ten = o.ten ?? `Thử PT HV ${String(++so).padStart(3, '0')}`;
    const sid = Number(chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-39C-${++so}`, ten, util.normalizeName(ten), o.cnId ?? MB, NOW).lastInsertRowid);
    if (lop) ghiDanh(sid, lop, -140);
    return { sid, cy: loTrinh(sid, 1, o.ct ?? 'FT', o.kck ?? 0), ten };
  };
  const KN = ['listening', 'reading', 'speaking', 'writing1', 'writing2'] as const;
  type Diem = Partial<Record<(typeof KN)[number], number | null>>;
  /** Một MT: kỹ năng không nhắc tới thì 5.0; `null` = vắng, chưa có điểm. `tuanKn` = tuần dời riêng của kỹ năng (số ngày so với T2). `md` = điểm mặc định. */
  const mt = (hv: Hv, lop: number, no: number, tu: number, diem: Diem = {}, o: { md?: number; tuanKn?: Record<string, number>; kind?: string; cy?: number } = {}) => {
    const ky = week.ensurePeriod(ngay(tu)).id as number;
    const id = Number(chay(`INSERT INTO assessment_attempts (student_id, class_id, cycle_id, kind, attempt_no, status, planned_period_id, plan_source, target_at_attempt, created_at) VALUES (?,?,?,?,?,'planned',?,'auto',6,?)`,
      hv.sid, lop, o.cy ?? hv.cy, o.kind ?? 'mock', no, ky, NOW).lastInsertRowid);
    for (const k of ['listening', 'reading', 'speaking', 'writing']) {
      chay(`INSERT INTO attempt_skills (attempt_id, skill, required, sit_status, planned_period_id, created_at) VALUES (?,?,1,'scheduled',?,?)`, id, k, o.tuanKn?.[k] !== undefined ? week.ensurePeriod(ngay(o.tuanKn[k])).id : ky, NOW);
    }
    for (const k of KN) { const v = diem[k] === undefined ? o.md ?? 5 : diem[k]; if (v !== null) chay(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?,?,?,?)`, id, k, v, NOW); }
    return id;
  };
  /** Bài lớp thường: % từng môn. */
  const bai = (hv: Hv, lop: number, kind: 'progress' | 'final', tu: number, pt: Record<string, number>) => {
    const ky = week.ensurePeriod(ngay(tu)).id as number;
    const id = Number(chay(`INSERT INTO assessment_attempts (student_id, class_id, cycle_id, kind, attempt_no, status, planned_period_id, plan_source, created_at) VALUES (?,?,?,?,?,'planned',?,'auto',?)`,
      hv.sid, lop, hv.cy, kind, kind === 'progress' ? 1 : 2, ky, NOW).lastInsertRowid);
    for (const [k, v] of Object.entries(pt)) {
      chay(`INSERT INTO attempt_skills (attempt_id, skill, required, sit_status, planned_period_id, created_at) VALUES (?,?,1,'scheduled',?,?)`, id, k, ky, NOW);
      chay(`INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total, entered_at) VALUES (?,?,?,100,?)`, id, k, v, NOW);
    }
    return id;
  };
  const ca = (hv: Hv, kn: string, o: { mo?: number; nhom?: string; tam?: number; goc?: string; status?: string; gv?: number | null; luot?: number } = {}) => {
    const id = Number(chay(`INSERT INTO sos_cases (student_id, cycle_id, attempt_id, category, topic, origin_kind, status, tam, owner_user_id, detected_at, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      hv.sid, hv.cy, o.luot ?? null, kn, kn, o.goc ?? 'teacher_report', o.status ?? 'in_progress', o.tam ?? 0, o.gv ?? null, ngay(o.mo ?? -35), NOW).lastInsertRowid);
    if (o.nhom) chay(`INSERT INTO case_issues (case_id, role, taxonomy_code, created_at) VALUES (?, 'primary', ?, ?)`, id, o.nhom, NOW);
    return id;
  };
  const pa = (caId: number, tu: number, o: { kind?: string; moTa?: string; status?: string; duyet?: string; preset?: number; xacNhan?: boolean; dong?: string } = {}) =>
    Number(chay(`INSERT INTO case_interventions (case_id, kind, description, status, started_date, approval_state, preset, confirmed_at, closed_reason, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      caId, o.kind ?? 'tutor', o.moTa ?? null, o.status ?? 'started', ngay(tu), o.duyet ?? null, o.preset ?? 0, o.xacNhan ? NOW : null, o.dong ?? null, NOW).lastInsertRowid);
  const cap = (...hv: Hv[]) => { xoaNho(); return capDiemPa({ hv: hv.map((h) => h.sid) }); };
  const dem = (ds: ReturnType<typeof cap>, khoa: (c: any) => string = () => '') => demCap([...moiHvMotCap(ds, khoa).values()].flat());

  console.log('\n39c — ghép cặp điểm trước và sau phương án');
  check('CD-1 · L 5.0 → 5.5: tăng điểm, chưa đạt kỳ vọng', () => thu(() => {
    const X = lopFt('MB FT 39A'), h = hvMoi(X);
    mt(h, X, 2, -42); mt(h, X, 3, -14, { listening: 5.5 }); pa(ca(h, 'listening'), -35);
    const [c] = cap(h);
    bang([c.truoc?.v, c.truoc?.lan, c.sau?.v, c.sau?.lan, c.dat, c.loai, c.kn, c.classId, c.branchId, c.thuong], [5, 'MT2', 5.5, 'MT3', false, 'tutor', 'listening', X, MB, false], 'cặp');
    bang(dem([c]), { hv: 1, sau: 1, tang: 1, dat: 0 }, 'đếm');
  }));

  check('CD-2 · MT3 mọi kỹ năng 6.0: đạt kỳ vọng · thiếu Overall thì không tính đạt, vẫn xét tăng', () => thu(() => {
    const X = lopFt('MB FT 39A'), h = hvMoi(X), k = hvMoi(X);
    mt(h, X, 2, -42); mt(h, X, 3, -14, {}, { md: 6 }); pa(ca(h, 'listening'), -35);
    mt(k, X, 2, -42); mt(k, X, 3, -14, { reading: null }, { md: 6 }); pa(ca(k, 'listening'), -35);
    bang(dem(cap(h)), { hv: 1, sau: 1, tang: 1, dat: 1 }, 'đủ Overall');
    bang(dem(cap(k)), { hv: 1, sau: 1, tang: 1, dat: 0 }, 'thiếu Overall');
  }));

  check('CD-3 · PA bắt đầu thứ Sáu, MT của tuần kế (chưa đủ 7 ngày) không là điểm sau', () => thu(() => {
    const X = lopFt('MB FT 39A'), h = hvMoi(X);
    mt(h, X, 3, -14); pa(ca(h, 'listening'), -17);
    const ds = cap(h);
    bang([ds.length, ds[0].sau], [1, null], 'không có điểm sau');
    bang(dem(ds), { hv: 1, sau: 0, tang: 0, dat: 0 }, 'đếm');
  }));

  check('CD-4 · vắng MT kế thì lấy MT sau nữa · kỹ năng dời tuần tính theo tuần của kỹ năng', () => thu(() => {
    const X = lopFt('MB FT 39A'), h = hvMoi(X), k = hvMoi(X), w = hvMoi(X);
    mt(h, X, 2, -56); mt(h, X, 3, -28, { listening: null }); mt(h, X, 4, -7, { listening: 6 }); pa(ca(h, 'listening'), -49);
    bang(cap(h).map((c) => [c.sau?.lan, c.sau?.v]), [['MT4', 6]], 'MT3 vắng');
    mt(k, X, 2, -42, { listening: 4.5 }, { tuanKn: { listening: -21 } }); mt(k, X, 3, -7, { listening: 5.5 }); pa(ca(k, 'listening'), -30);
    bang(cap(k).map((c) => [c.truoc, c.sau?.lan, c.sau?.tuan]), [[null, 'MT2', ngay(-21)]], 'L của MT2 thi sau khi bắt đầu PA');
    mt(w, X, 2, -42, {}, { tuanKn: { writing: -21 } }); pa(ca(w, 'writing2'), -30);
    bang(cap(w).map((c) => [c.truoc, c.sau?.tuan]), [[null, ngay(-21)]], 'Writing 2 theo tuần của Writing');
  }));

  check('CD-5 · hai PA cùng loại: lấy PA muộn nhất đã có MT sau, chưa có thì PA muộn nhất', () => thu(() => {
    const X = lopFt('MB FT 39A'), h = hvMoi(X), k = hvMoi(X), z = hvMoi(X);
    for (const x of [h, k]) { mt(x, X, 1, -70, { listening: 5 }); mt(x, X, 2, -42, { listening: 4.5 }); }
    const c1 = ca(h, 'listening'); pa(c1, -63); const p2 = pa(c1, -35); mt(h, X, 3, -14, { listening: 5 });
    const c2 = ca(k, 'listening'); const q1 = pa(c2, -63); pa(c2, -7);
    const chon = (x: Hv) => [...moiHvMotCap(cap(x), (c) => c.loai).values()].flat();
    bang([chon(h)[0].ivId, demCap(chon(h))], [p2, { hv: 1, sau: 1, tang: 1, dat: 0 }], 'HV 1 lấy PA2');
    bang([chon(k)[0].ivId, demCap(chon(k))], [q1, { hv: 1, sau: 1, tang: 0, dat: 0 }], 'HV 2 lấy PA1');
    const c3 = ca(z, 'listening'); pa(c3, -14); const r2 = pa(c3, -7);
    bang(chon(z).map((c) => c.ivId), [r2], 'chưa có MT sau: PA muộn nhất');
  }));

  check('CD-6 · MT0, MT của lộ trình khác, lượt đã huỷ không làm điểm trước hay sau', () => thu(() => {
    const X = lopFt('MB FT 39A'), h = hvMoi(X), cu = loTrinh(h.sid, 2);
    mt(h, X, 1, -70, { listening: 4 }); mt(h, X, 0, -42, { listening: 8 }, { kind: 'mt0' }); mt(h, X, 9, -40, { listening: 7 }, { cy: cu });
    const huy = mt(h, X, 2, -28, { listening: 9 }); chay(`UPDATE assessment_attempts SET status = 'cancelled' WHERE id = ?`, huy);
    mt(h, X, 3, -14, { listening: 5 }); pa(ca(h, 'listening'), -35);
    bang(cap(h).map((c) => [c.truoc?.v, c.sau?.v]), [[4, 5]], 'chỉ MT của đúng lộ trình');
  }));

  check('CD-7 · PA huỷ / chờ duyệt / quy chế chưa xác nhận → "Không có PA" · PA bị thay, đang chạy → có cặp · Case tạm, nhập bù → không', () => thu(() => {
    const X = lopFt('MB FT 39A');
    const mot = (o: any, c: any = {}) => { const h = hvMoi(X); mt(h, X, 2, -42); mt(h, X, 3, -14); pa(ca(h, 'listening', c), -35, o); return cap(h).map((x) => x.loai); };
    bang([mot({ status: 'cancelled' }), mot({ duyet: 'pending' }), mot({ preset: 1 })], [['khong-pa'], ['khong-pa'], ['khong-pa']], 'không tính');
    bang([mot({ status: 'completed', dong: 'superseded' }), mot({ status: 'started' }), mot({ preset: 1, xacNhan: true })], [['tutor'], ['tutor'], ['tutor']], 'tính');
    bang([mot({}, { tam: 1 }), mot({}, { goc: 'backfill' })], [[], []], 'Case tạm · nhập bù');
    bang(mot({ kind: 'other', moTa: 'x — y' }), ['other_proposal'], 'mã cũ "Khác"');
  }));

  check('CD-8 · PA "Khác" hai GV gõ khác hoa thường, dư cách: cùng một tên', () => thu(() => {
    const X = lopFt('MB FT 39A'), h = hvMoi(X), k = hvMoi(X);
    pa(ca(h, 'reading'), -35, { kind: 'other_proposal', moTa: 'Đọc truyện tranh — mô tả A' });
    pa(ca(k, 'reading'), -35, { kind: 'other_proposal', moTa: ' đọc  truyện tranh  — mô tả B' });
    const ds = cap(h, k);
    bang([new Set(ds.map((c) => util.normalizeName(c.tenRieng!))).size, new Set(ds.map((c) => c.hv)).size], [1, 2], 'một tên, hai HV');
  }));

  check('CD-9 · HV KCK ngoài phép đo, kể cả khi chưa có lượt nào', () => thu(() => {
    const X = lopFt('MB FT 39A'), h = hvMoi(X, { kck: 1 }), k = hvMoi(X, { kck: 1 });
    mt(h, X, 2, -42); mt(h, X, 3, -14); pa(ca(h, 'listening'), -35); pa(ca(k, 'listening'), -35);
    bang(cap(h, k), [], 'KCK');
  }));

  check('CD-10 · lớp thường: % của môn, đạt theo ngưỡng của lớp', () => thu(() => {
    const X = lopThuong('MB FOU 39A'), h = hvMoi(X, { ct: 'FOU' });
    const mon = { listening: 80, reading: 60, writing: 80, speaking: 80 };
    bai(h, X, 'progress', -56, mon); bai(h, X, 'final', -14, { ...mon, reading: 75 }); pa(ca(h, 'reading'), -49, { kind: 'bo_tro' });
    const [c] = cap(h);
    bang([c.thuong, c.truoc?.v, c.truoc?.lan, c.sau?.v, c.sau?.lan, c.dat], [true, 60, 'Progress', 75, 'Final', true], 'cặp');
    bang(dem([c]), { hv: 1, sau: 1, tang: 1, dat: 1 }, 'đếm');
  }));

  check('CD-11 · chuyển lớp: PA thuộc lớp đang học lúc bắt đầu PA', () => thu(() => {
    const [A, B] = [lopFt('MB FT 39A'), lopFt('MB FT 39B')], h = hvMoi(null);
    ghiDanh(h.sid, A, -140, -25); ghiDanh(h.sid, B, -24);
    mt(h, A, 2, -42); mt(h, B, 3, -14, { listening: 5.5 }); pa(ca(h, 'listening'), -35);
    bang(cap(h).map((c) => [c.classId, c.sau?.v]), [[A, 5.5]], 'lớp A');
  }));

  check('CD-12 · 1 HV và 40 HV cùng số câu, ≤ 9', () => thu(() => {
    const X = lopFt('MB FT 39A');
    const ds = Array.from({ length: 40 }, () => { const h = hvMoi(X); mt(h, X, 2, -42); mt(h, X, 3, -14); pa(ca(h, 'listening', { nhom: 'student.listening.language' }), -35); return h; });
    const soCau = (hv: Hv[]) => nguCanh.chayTrongRequest('GET', () => { const a = nguCanh.soCauSql(); capDiemPa({ hv: hv.map((h) => h.sid) }); return nguCanh.soCauSql() - a; });
    soCau(ds.slice(0, 1));   // làm nóng bảng tham chiếu
    const [mot, nhieu] = [soCau(ds.slice(0, 1)), soCau(ds)];
    assert(mot === nhieu && nhieu <= 9, `1 HV ${mot} câu, 40 HV ${nhieu} câu`);
  }));

  check('CD-13 · paTotNhat: đủ 5 HV, % cao nhất, hoà thì mẫu lớn hơn; tiLeCap dưới 5 HV → null', () => {
    const d = (ma: string, tang: number, sau: number) => ({ ma, nhan: ma, hv: sau, sau, tang, dat: 0 });
    bang(paTotNhat([d('a', 4, 4), d('b', 3, 6), d('c', 5, 10)])?.ma, 'c', '4/4 · 3/6 · 5/10');
    bang(paTotNhat([d('a', 4, 4)]), null, 'chưa đủ 5');
    bang([tiLeCap(d('a', 2, 3)), tiLeCap(d('b', 3, 6)), tiLeCap(d('c', 2, 7))], [null, 50, 29], 'tiLeCap');
  });
}
