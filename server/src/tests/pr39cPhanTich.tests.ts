/**
 * PHÉP KIỂM 39c (docs/superpowers/specs/2026-12-26-sau-v75/39c-phan-tich.md): hiệu quả PA theo điểm MT sau, "Kỹ năng và phương án" (Phân tích › SOS),
 * tab Phân tích lớp. Dữ liệu thử dựng trong giao dịch rồi ROLLBACK (`thu`).
 */
export async function runPr39cPhanTichTests(t: { check: any; checkAsync: any; assert: any; assertThrows: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, checkAsync, assert, assertThrows, conn, P, TODAY, addDays } = t;
  const nguCanh = await import('../platform/nguCanhRequest.ts');
  const { xoaNho } = nguCanh;
  const { capDiemPa, moiHvMotCap, demCap } = await import('../phanTich/capDiemPa.ts');
  const { paTotNhat, tiLeCap, bangXuatKyNangPa } = await import('../../../shared/domain/phanTich.ts');
  const { kyNangPa, oKyNangPa } = await import('../phanTich/kyNangPa.ts');
  const { tongHop } = await import('../phanTich/tongHop.ts');
  const { oPhanTichLop } = await import('../classes/phanTichLop.ts');
  const { clearScoringModeCache } = await import('../fasttrack/skillSchedule.ts');
  const hvLop: any = await import('../../../shared/domain/hocVienLop.ts');
  const khoang: any = await import('../../../shared/domain/khoangThoiGian.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { createApp } = await import('../app.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const quyen = await import('../permissions.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const cn = (ma: string) => get('SELECT id FROM branches WHERE code = ?', ma).id as number;
  const [MB, CP] = [cn('MB'), cn('CP')];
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

  /** PA lên kế hoạch, chưa chạy: `planned`, không ngày bắt đầu. */
  const paCho = (caId: number, tu: number, o: Parameters<typeof pa>[2] = {}) => { const id = pa(caId, tu, { ...o, status: 'planned' }); chay(`UPDATE case_interventions SET started_date = NULL, planned_date = ? WHERE id = ?`, ngay(tu), id); return id; };
  check('CD-14 · PTA 26/12: PA chưa bắt đầu vẫn là "có PA" nhưng không được đo; cùng ô có PA đã chạy thì lấy PA đã chạy, dù chưa có MT sau', () => thu(() => {
    const X = lopFt('MB FT 39A'), [h, k, m] = [hvMoi(X), hvMoi(X), hvMoi(X)];
    for (const x of [h, k]) { mt(x, X, 2, -42); mt(x, X, 3, -14, { listening: 6 }); }
    paCho(ca(h, 'listening'), -35);
    const [c] = cap(h);
    bang([c.chuaChay, c.truoc?.v, c.sau, c.dat], [true, 5, null, null], 'chưa chạy');
    bang(dem([c]), { hv: 1, sau: 0, tang: 0, dat: 0 }, 'đếm');
    const ck = ca(k, 'listening'), chayRoi = pa(ck, -35); paCho(ck, -28);
    bang([...moiHvMotCap(cap(k), () => '').values()].flat().map((x) => [x.ivId, x.sau?.v]), [[chayRoi, 6]], 'đã chạy, có MT sau');
    mt(m, X, 2, -42); const cm = ca(m, 'listening'), dang = pa(cm, -10); paCho(cm, -3);
    bang([...moiHvMotCap(cap(m), () => '').values()].flat().map((x) => x.ivId), [dang], 'đã chạy, chưa có MT sau');
  }));

  // ---------------------------------------------------------------- việc 2 · màn 9
  console.log('\n39c — kỹ năng × phương án (Phân tích › SOS)');
  const loc = (o: Record<string, unknown> = {}) => ({ ct: 'ft' as const, soTuan: 26, ...o }) as any;
  const xem9 = (o: Record<string, unknown> = {}, p = P.admin) => { xoaNho(); return kyNangPa(p, loc(o)); };
  const o9 = (kn: string, dong: string, cot: string, o: Record<string, unknown> = {}, p = P.admin) => { xoaNho(); return oKyNangPa(p, { ...loc(o), kn, dong, cot }); };
  const hang9 = (kn: string, o: Record<string, unknown> = {}, p = P.admin) => xem9(o, p).hang.find((h) => h.kn === kn)!;

  check('KP-1 · bộ demo: mọi kỹ năng × dòng × cột, số ở bảng = n = số dòng mở ra, không trùng', () => {
    let dem2 = 0;
    for (const ct of ['ft', 'thuong'] as const) {
      const kq = xem9({ ct });
      if (ct === 'ft') bang(kq.hang.map((h) => h.kn), ['listening', 'reading', 'writing1', 'writing2', 'speaking'], 'Fast Track đủ năm hàng');
      for (const h of kq.hang) {
        const dong: [string, any][] = [['', h], ...h.pa.map((x): [string, any] => [`pa:${x.ma}`, x]), ...h.nhom.map((x): [string, any] => [`nhom:${x.ma}`, x]), ...(h.khongPa ? [['khong-pa', h.khongPa] as [string, any]] : [])];
        assert(h.nhom.reduce((n, x) => n + x.hv, 0) >= h.hv && h.pa.every((x) => x.hv <= h.hv && x.sau <= x.hv && x.tang <= x.sau), `${h.kn}: dòng con`);
        for (const [k, x] of dong) for (const cot of ['hv', 'sau', 'tang', 'dat']) {
          const r = o9(h.kn, k, cot, { ct });
          assert(r.n === x[cot] && r.rows.length === r.n && new Set(r.rows.map((y) => y.id)).size === r.n, `${ct} ${h.kn} ${k} ${cot}: bảng ${x[cot]}, n ${r.n}, dòng ${r.rows.length}`);
          if (r.n) dem2++;
        }
      }
    }
    assert(dem2 > 10, `demo phải có số để so (${dem2})`);
    assertThrows(() => o9('listening', 'pa:la', 'hv'), /Không tìm thấy dòng này/);
    assertThrows(() => o9('listening', '', 'la'), /không hợp lệ/);
  });

  /** n HV có PA `kind` Listening, đã có MT sau (tăng khi `tang`). */
  const nhieuPa = (lop: number, n: number, o: { kind?: string; tang?: boolean; nhom?: string; moTa?: string; md?: number } = {}) => Array.from({ length: n }, () => {
    const h = hvMoi(lop); mt(h, lop, 2, -42); mt(h, lop, 3, -14, o.tang === false ? {} : { listening: 5.5 }); pa(ca(h, 'listening', { nhom: o.nhom }), -35, { kind: o.kind, moTa: o.moTa }); return h;
  });
  check('KP-2 · dưới 5 HV có MT sau thì không có phương án tốt nhất; HV thứ 5 thì có', () => thu(() => {
    const X = lopFt('MB FT 39A');
    nhieuPa(X, 4);
    bang([hang9('listening', { classId: X }).totNhat, hang9('listening', { classId: X }).sau], [null, 4], '4 HV');
    nhieuPa(X, 1);
    bang(hang9('listening', { classId: X }).totNhat, { ma: 'tutor', nhan: 'Học Tutor', hv: 5, sau: 5, tang: 5, dat: 0 }, '5 HV');
  }));
  check('KP-4b · Học Tutor và Kèm 1-1 với GV là hai dòng riêng, số không lẫn (N634)', () => thu(() => {
    const X = lopFt('MB FT 39A');
    nhieuPa(X, 2); nhieuPa(X, 1, { kind: 'kem_gv' });
    bang(hang9('listening', { classId: X }).pa.map((x) => [x.ma, x.nhan, x.hv]).sort(), [['kem_gv', 'Kèm 1-1 với GV', 1], ['tutor', 'Học Tutor', 2]], 'loại PA');
    bang(o9('listening', 'pa:kem_gv', 'hv', { classId: X }).rows.length, 1, 'mở dòng Kèm 1-1 với GV');
  }));
  check('KP-4 · Case không PA chỉ vào dòng "Không có PA" · chưa chọn nhóm vào dòng riêng · "Khác" gộp một dòng, mở ra thấy tên GV đặt', () => thu(() => {
    const X = lopFt('MB FT 39A');
    nhieuPa(X, 1); nhieuPa(X, 1, { kind: 'other_proposal', moTa: 'Câu lạc bộ nói — A', nhom: 'student.listening.language' }); nhieuPa(X, 1, { kind: 'other_proposal', moTa: 'Đọc cặp đôi — B' });
    const truoc = hang9('listening', { classId: X });
    const h = hvMoi(X); mt(h, X, 2, -42); mt(h, X, 3, -14, { listening: 6 }); ca(h, 'listening');
    const sau = hang9('listening', { classId: X });
    bang([truoc.khongPa, sau.khongPa], [null, { hv: 1, sau: 1, tang: 1, dat: 1 }], 'Không có PA');
    bang([sau.hv, sau.sau], [truoc.hv, truoc.sau], 'dòng kỹ năng không đổi');
    bang(sau.pa.map((x) => [x.ma, x.nhan, x.hv]), [['tutor', 'Học Tutor', 1], ['other_proposal', 'Khác', 2]], 'loại PA');
    bang(sau.nhom.map((x) => [x.ma, x.hv]), [['student.listening.language', 1], ['chua', 2]], 'nhóm nguyên nhân');
    bang(o9('listening', 'pa:other_proposal', 'hv', { classId: X }).rows.map((r) => r.sub).sort(), ['Câu lạc bộ nói · MT2 5.0 → MT3 5.5', 'Đọc cặp đôi · MT2 5.0 → MT3 5.5'], 'tên GV đặt');
    { const x = o9('listening', '', 'hv'); bang(x.unit, 'hoc-vien', 'đầu khung ghi số HV, không ghi "mục"'); assert(x.rows.some((r) => / FT /.test(r.sub.split(' · ')[0]!)), 'danh sách nhiều lớp thì mỗi dòng ghi lớp'); }
    const t2 = o9('listening', '', 'tang', { classId: X });
    bang([t2.kieu, { mt: (t2.rows[0] as any).tangGiam.truoc.mt, v: (t2.rows[0] as any).tangGiam.truoc.v }, (t2.rows[0] as any).tangGiam.sau.v], ['tang-giam', { mt: 2, v: 5 }, 5.5], 'khung Trước · Sau · Chênh');
    { const x = (t2.rows[0] as any).tangGiam, a = conn.prepare('SELECT student_id AS hv, attempt_no AS no FROM assessment_attempts WHERE id = ?').get(x.truoc.attemptId) as any; bang([a.hv, a.no], [x.studentId, 2], 'link lượt trước mở đúng phiếu (N604)'); }
  }));
  check('KP-9 · màn 9: 5 HV có PA chưa bắt đầu và điểm tăng → vẫn 5 HV, mẫu số 0, không phương án tốt nhất; danh sách ghi "Chưa bắt đầu"', () => thu(() => {
    const X = lopFt('MB FT 39K');
    Array.from({ length: 5 }, () => hvMoi(X)).forEach((h) => { mt(h, X, 2, -42); mt(h, X, 3, -14, { listening: 6 }); paCho(ca(h, 'listening'), -35); });
    const d = hang9('listening', { classId: X });
    bang([d.hv, d.sau, d.tang, d.dat, d.khongPa, d.totNhat, d.pa.map((x) => [x.ma, x.hv, x.sau])], [5, 0, 0, 0, null, null, [['tutor', 5, 0]]], 'bảng');
    bang(['hv', 'sau', 'tang', 'dat'].map((cot) => o9('listening', 'pa:tutor', cot, { classId: X }).n), [5, 0, 0, 0], 'số bấm ra');
    bang([...new Set(o9('listening', '', 'hv', { classId: X }).rows.map((r) => r.sub))], ['Học Tutor · Chưa bắt đầu'], 'dòng');
  }));
  check('KP-5 · PA bắt đầu đúng thứ Hai `tu`, đúng Chủ nhật tuần `den` nằm trong; lệch thêm một ngày thì ngoài', () => thu(() => {
    const X = lopFt('MB FT 39A');
    for (const n of [-36, -35, -22, -21]) pa(ca(hvMoi(X), 'reading'), n);
    bang(hang9('reading', { classId: X, tu: ngay(-35), den: ngay(-28) }).hv, 2, 'hai biên');
  }));
  check('KP-6 · lọc GV: chỉ Case người đó phụ trách; GV ngoài chi nhánh người xem → mọi số 0', () => thu(() => {
    const X = lopFt('MB FT 39A'); const gv = P.lrTeacher.userId;
    pa(ca(hvMoi(X), 'reading', { gv }), -21); pa(ca(hvMoi(X), 'reading'), -21);
    bang(hang9('reading', { classId: X, gv }).hv, 1, 'Case của GV');
    const ngoai = get(`SELECT g.user_id AS id FROM user_roles g WHERE g.status = 'active' AND g.branch_id = ? AND NOT EXISTS (SELECT 1 FROM user_roles k WHERE k.user_id = g.user_id AND k.branch_id IS NOT ?) LIMIT 1`, CP, CP)?.id;
    assert(ngoai, 'demo phải có người chỉ ở CP'); assert(xem9({ gv: ngoai }, P.mbManager).hang.every((h) => h.hv + h.sau + h.tang + h.dat === 0), 'GV chi nhánh khác');
  }));
  check('KP-7 · Dưới kỳ vọng: số ở bảng = cột kỹ năng của bảng con số = số dòng mở ra; có điểm ≥ dưới; không thêm câu cho Tổng hợp', () => {
    for (const ct of ['ft', 'thuong'] as const) {
      xoaNho();
      const kq = tongHop(P.admin, { ct, soTuan: 26, theo: 'tuan' });
      const kns = Object.entries(kq.kyNang);
      assert(kns.length > 0 && kns.every(([, x]) => x.co >= x.duoi), `${ct}: ${JSON.stringify(kq.kyNang)}`);
      if (ct === 'ft') bang(kns.filter(([k]) => k !== 'x').every(([k, x]) => x.duoi === kq.tong[`kn:${k}`]), true, 'cùng cột kn:');
      for (const [k, x] of kns) { const r = o9(k, '', 'duoi', { ct }); bang([r.n, r.rows.length], [x.duoi, x.duoi], `${ct} ${k}`); }
    }
  });
  await (async () => {
    /* Không bọc giao dịch: máy chủ HTTP tự cuộn giao dịch bỏ dở. DB của tệp này là bản chép riêng. */
    const may = createApp().listen(0);
    try {
      const X = lopFt('MB FT 39A'), Y = lopFt('CP FT 39B', CP), h = hvMoi(null);
      ghiDanh(h.sid, X, -140, -25); ghiDanh(h.sid, Y, -24); mt(h, X, 2, -42); pa(ca(h, 'speaking'), -35);
      const bp = accounts.createAccount(P.admin, { email: `pt39c${accounts.EMAIL_SUFFIX}`, password: 'matkhau-39c', fullName: 'Thử PT Xếp lịch', roles: [{ role: 'scheduler', branches: ['MB'] }] }).userId;
      const tvv = get(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' LIMIT 1`)?.id;
      const cong = (may.address() as any).port as number;
      const vao = async (userId: number) => ((await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) })).headers.get('set-cookie') ?? '').split(';')[0];
      const goi = async (cookie: string, url: string) => { const r = await fetch(`http://127.0.0.1:${cong}/api${url}`, { headers: { cookie } }); return { status: r.status, json: await r.json().catch(() => null) as any }; };
      const O = '/phan-tich/ky-nang-pa/o?ct=ft&tg=26&kn=speaking&dong=&cot=hv';
      await checkAsync('KP-3 · HTTP: BPXL, GVCN, TVV gọi hai đường đều 403; Head MB hỏi CP 403; Head MB thấy HV có PA làm ở MB dù nay học CP', async () => {
        for (const [ten, id] of [['BPXL', bp], ['GVCN', P.coreTeacher.userId], ['TVV', tvv]] as const) {
          assert(id, `thiếu tài khoản ${ten}`);
          const ck = await vao(id);
          for (const u of ['/phan-tich/ky-nang-pa?ct=ft', O]) { const r = await goi(ck, u); assert(r.status === 403, `${ten} ${u}: ${r.status}`); }
        }
        const mb = await vao(P.mbManager.userId), cp = await vao(P.cpManager.userId);
        assert((await goi(mb, `/phan-tich/ky-nang-pa?ct=ft&branchId=${CP}`)).status === 403, 'MB hỏi CP');
        const [a, b] = [await goi(mb, O), await goi(cp, O)];
        assert(a.status === 200 && a.json.rows.some((r: any) => r.id === h.sid), 'MB thấy PA làm ở MB');
        assert(b.status === 200 && !b.json.rows.some((r: any) => r.id === h.sid), 'CP không nhận PA làm ở MB');
        const bang9 = await goi(mb, '/phan-tich/ky-nang-pa?ct=ft&tg=26');
        assert(bang9.status === 200 && bang9.json.hang.find((x: any) => x.kn === 'speaking').hv === a.json.n, 'bảng = danh sách');
      });
    } finally { may.close(); xoaNho(); }
  })();

  // ---------------------------------------------------------------- việc 6 · tab Phân tích lớp
  const { tabPhanTichLop } = await import('../classes/kyNangLop.ts');
  const { classIssueBoard } = await import('../cases/effectiveness.ts');
  const { soTenViet } = await import('../../../shared/domain/tenViet.ts');
  const knLop = (lop: number, p: any = P.admin) => { xoaNho(); return tabPhanTichLop(p, lop).kyNang!; };
  const dongKn = (lop: number, kn: string) => knLop(lop).hang.find((x) => x.kn === kn)!;

  check('PL-1 · 5 / 8 HV dưới kỳ vọng Listening đứng đầu; vắng L ở MT3 thì lấy MT2', () => thu(() => {
    const X = lopFt('MB FT 39M'), hv = Array.from({ length: 8 }, () => hvMoi(X));
    hv.forEach((h, i) => { mt(h, X, 2, -42, { listening: i < 5 ? 4 : 6 }, { md: 6 }); mt(h, X, 3, -14, { listening: i === 0 ? null : i < 5 ? 4 : 6 }, { md: 6 }); });
    const k = knLop(X), l = k.hang[0];
    bang([l.kn, l.duoi, l.co, k.yeuNhat], ['listening', 5, 8, 'listening'], 'Listening');
    bang(l.hv.find((x) => x.id === hv[0].sid)!.mt?.lan, 'MT2', 'HV vắng L ở MT3');
    bang(k.hang.slice(1).map((x) => x.duoi), [0, 0, 0, 0], 'kỹ năng khác');
  }));

  check('PL-2 · mọi số ở dòng = đếm lại từ HV mở ra; HV xếp A-Z; số Case = bảng Case cũ của lớp', () => thu(() => {
    const X = lopFt('MB FT 39M');
    ['Trần Thử An', 'Lê Thử Vy', 'Ngô Thử Bình', 'Phạm Thử Đào'].forEach((ten, i) => {
      const h = hvMoi(X, { ten });
      mt(h, X, 2, -42, { listening: 4 + i / 2 }); mt(h, X, 3, -14, { listening: 5 }); pa(ca(h, 'listening', { nhom: i ? 'student.listening.language' : undefined, status: i === 3 ? 'done' : 'in_progress' }), -35, { kind: i % 2 ? 'tutor' : 'self_study' });
      if (i === 1) ca(h, 'reading');
    });
    const k = knLop(X);
    for (const d of k.hang) {
      bang(d.duoi, d.hv.filter((x) => x.mt?.dat === false).length, `${d.kn} duoi`);
      for (const p of d.pa) {
        const cua = d.hv.flatMap((x) => x.pa.filter((y) => y.ma === p.ma));
        bang([p.hv, p.tang], [cua.length, cua.filter((y) => y.truoc && y.sau && y.sau.v > y.truoc.v).length], `${d.kn} ${p.ma}`);
      }
      assert(d.tang + d.giam <= d.co, `${d.kn}: tăng + giảm > có điểm`);
      bang(d.hv.map((x) => x.ten), [...d.hv].map((x) => x.ten).sort(soTenViet), `${d.kn} A-Z`);
      const cu = classIssueBoard(X, d.kn).tong;
      bang(d.soCase, { dang: cu.dangTheoDoi.length, coPa: cu.daCoPa.length, xong: cu.daXong.length }, `${d.kn} số Case`);
    }
    const l = dongKn(X, 'listening');
    bang([l.tang, l.giam, l.chenh, l.soCase], [2, 1, 0.125 * 2, { dang: 3, coPa: 4, xong: 1 }], 'Listening');
    bang(l.nhom.at(-1)!.nhan, 'Chưa chọn nhóm', 'chưa chọn nhóm đứng cuối');
  }));

  check('PL-2b · lớp đã kết thúc: số Case chỉ của lộ trình học ở lớp đó, không đếm Case lộ trình sau', () => thu(() => {
    const F = lopThuong('MB FOU 39M'), h = hvMoi(F, { ct: 'FOU' }), cu = h.cy;
    bai(h, F, 'final', -42, { listening: 50 }); ca(h, 'listening', { status: 'done', mo: -42 });
    chay(`UPDATE learning_cycles SET status = 'completed' WHERE id = ?`, cu);
    const moi = loTrinh(h.sid, 2); chay(`UPDATE learning_cycles SET status = 'active' WHERE id = ?`, moi);
    ca({ ...h, cy: moi }, 'listening', { mo: -7 });
    chay(`UPDATE classes SET status = 'finished' WHERE id = ?`, F); chay(`UPDATE enrollments SET status = 'completed', ended_at = ? WHERE class_id = ?`, ngay(-30), F);
    bang(dongKn(F, 'listening').soCase, { dang: 0, coPa: 0, xong: 1 }, 'số Case');
  }));

  check('PL-3 · chuyển đi: PA ở lại lớp cũ, `roi`, không vào `co`; chuyển đến: vào `co`, PA lớp cũ không theo', () => thu(() => {
    const X = lopFt('MB FT 39M'), Y = lopFt('MB FT 39N'), h = hvMoi(null);
    ghiDanh(h.sid, X, -140, -25); ghiDanh(h.sid, Y, -24);
    mt(h, X, 2, -42); mt(h, Y, 3, -14, { listening: 5.5 }); pa(ca(h, 'listening'), -35);
    const x = dongKn(X, 'listening'), y = dongKn(Y, 'listening');
    bang([x.co, x.pa.map((p) => [p.ma, p.hv, p.tang]), x.hv.map((v) => [v.roi, v.mt])], [0, [['tutor', 1, 1]], [[true, null]]], 'lớp cũ');
    bang([y.co, y.pa.length, y.hv.map((v) => [v.roi, v.mt?.lan, v.coCase])], [1, 0, [[false, 'MT3', true]]], 'lớp mới');
  }));

  check('PL-4, PL-5 · nhóm "Khác" không đứng đầu; hai PA "Khác" tên khác nhau là hai dòng; loại chỉ 4 HV có MT sau thì không "hiệu quả nhất"', () => thu(() => {
    const X = lopFt('MB FT 39M');
    Array.from({ length: 10 }, () => hvMoi(X)).forEach((h, i) => {
      mt(h, X, 2, -42); if (i < 4) mt(h, X, 3, -14, { listening: 6 });
      const c = ca(h, 'listening', { nhom: i < 6 ? 'student.listening.other' : 'student.listening.language' });
      if (i < 4) pa(c, -35); else if (i < 6) pa(c, -35, { kind: 'other_proposal', moTa: i === 4 ? 'Đọc cặp đôi — mỗi tối' : 'Câu lạc bộ nói — thứ Bảy' });
    });
    const k = knLop(X), l = k.hang.find((x) => x.kn === 'listening')!;
    bang([k.nguyenNhan?.hv, k.nguyenNhan?.nhan === l.nhom.find((x) => x.ma === 'student.listening.language')?.nhan], [4, true], 'nguyên nhân');
    bang(l.pa.filter((x) => x.ma.startsWith('khac:')).map((x) => [x.nhan, x.hv]).sort(), [['Câu lạc bộ nói', 1], ['Đọc cặp đôi', 1]], 'PA Khác');
    bang(k.paTot, null, 'phương án hiệu quả nhất');
  }));

  check('PL-10 · PA chưa bắt đầu: đếm HV, không đo, không "hiệu quả nhất"; HV lưu trữ có dấu riêng, không ghi "Đã rời lớp"', () => thu(() => {
    const X = lopFt('MB FT 39M'), ds = Array.from({ length: 5 }, () => hvMoi(X));
    for (const h of ds) { mt(h, X, 2, -42); mt(h, X, 3, -14, { listening: 6 }); paCho(ca(h, 'listening'), -35); }
    chay(`UPDATE students SET archived_at = ? WHERE id = ?`, TODAY, ds[0].sid);
    const k = knLop(X), l = k.hang.find((x) => x.kn === 'listening')!;
    bang([k.paTot, l.pa.map((x) => [x.ma, x.hv, x.sau, x.tang])], [null, [['tutor', 5, 0, 0]]], 'dòng');
    bang(l.hv.map((v) => [v.pa[0].sau, v.pa[0].chuaChay]), Array(5).fill([null, true]), 'từng HV');
    bang(l.hv.filter((v) => v.luuTru).map((v) => [v.id, v.roi]), [[ds[0].sid, true]], 'lưu trữ');
  }));

  check('PL-7 · lớp thường: lần thi là Progress / Final; Pre FOU, lớp chưa thi không lỗi', () => thu(() => {
    const F = lopThuong('MB FOU 39M'), Q = lopThuong('MB Pre FOU 39N', MB, 'PREFOU'), T = lopFt('MB FT 39T'), h = hvMoi(F, { ct: 'FOU' }), q = hvMoi(Q, { ct: 'PREFOU' });
    hvMoi(T);
    bai(h, F, 'progress', -42, { listening: 50 }); bai(h, F, 'final', -14, { listening: 80 }); pa(ca(h, 'listening'), -35);
    const l = dongKn(F, 'listening'), v = l.hv[0];
    bang([v.mt?.lan, v.mt?.v, v.mt?.dat, v.lanTruoc?.lan, l.chenh, l.pa.map((x) => [x.sau, x.tang])], ['Final', 80, true, 'Progress', 30, [[1, 1]]], 'FOU');
    bai(q, Q, 'final', -14, { listening: 50 }); pa(ca(q, 'listening'), -35);
    bang(knLop(Q).hang.flatMap((x) => x.pa.map((y) => y.sau)).every((n) => n === 0), true, 'Pre FOU');
    const k = knLop(T);
    bang([k.hang.map((x) => x.co), k.yeuNhat, k.nguyenNhan, k.paTot], [[0, 0, 0, 0, 0], null, null, null], 'lớp chưa thi');
  }));

  check('PL-8 · Đợt 50a: môn tự đặt ("Toán & Lý") ở lớp có Test đủ điểm, Case, PA, mở số ra đúng HV; lớp không xét đạt (Đạt từ 0) không lỗi, không HV nào "dưới kỳ vọng"', () => thu(() => {
    const F = lopThuong('MB FOU 39Q'), h = hvMoi(F, { ct: 'FOU' }), M = 'm:Toán & Lý';
    chay(`INSERT INTO programme_skills (programme_code, skill, seq) VALUES ('FOU', ?, 9)`, M); clearScoringModeCache(); xoaNho();
    bai(h, F, 'progress', -42, { listening: 80, [M]: 50 }); bai(h, F, 'final', -14, { listening: 80, [M]: 65 }); pa(ca(h, M), -35);
    const m = dongKn(F, M);
    bang([m.co, m.duoi, m.hv[0].mt?.v, m.pa.map((x) => [x.sau, x.tang]), m.soCase], [1, 1, 65, [[1, 1]], { dang: 1, coPa: 1, xong: 0 }], 'môn tự đặt');
    bang(oPhanTichLop(P.admin, F, M, 'dang-theo-doi', null).rows.length, 1, 'mở số Case');
    const o9 = kyNangPa(P.admin, { ct: 'thuong', soTuan: 26, classId: F } as any).hang.find((x: any) => x.kn === M)!;
    bang([o9.hv, o9.sau, o9.tang], [1, 1, 1], 'màn 9');
    chay(`UPDATE classes SET moc_lap = 0, nguong_dat = 0 WHERE id = ?`, F); xoaNho();
    const k = knLop(F);
    bang([k.yeuNhat, k.hang.reduce((n, x) => n + x.duoi, 0)], [null, 0], 'Đạt từ 0');
  }));

  check('53c-3 · Lớp của chương trình không có Test: phương án của HV không vào bảng Kỹ năng và phương án (không có MT để đo), mở số cũng không; lớp thường khác vẫn đếm', () => thu(() => {
    const F = lopThuong('MB FOU 39U'), G = lopThuong('MB FOU 39V'), h = hvMoi(F, { ct: 'FOU' }), g = hvMoi(G, { ct: 'FOU' });
    for (const [x, l] of [[h, F], [g, G]] as const) { bai(x, l, 'progress', -42, { listening: 50 }); bai(x, l, 'final', -14, { listening: 80 }); pa(ca(x, 'listening'), -35); }
    const dem9 = (o: Record<string, unknown>) => xem9({ ct: 'thuong', ...o }).hang.find((x) => x.kn === 'listening')?.hv ?? 0;
    const truoc = dem9({}); bang([dem9({ classId: F }), dem9({ classId: G })], [1, 1], 'có Test');
    chay(`UPDATE classes SET moc_lap = 0 WHERE id = ?`, F); xoaNho();
    bang([dem9({ classId: F }), dem9({ classId: G }), dem9({})], [0, 1, truoc - 1], 'không có Test');
    bang(o9('listening', '', 'hv', { ct: 'thuong' }).rows.some((r) => r.id === h.sid), false, 'danh sách mở ra');
  }));

  check('PL-9 · PTA 26/12: HV đã sang chi nhánh khác — điểm thi ở lớp khác không ra khỏi máy chủ, tên không là link; số ở dòng không đổi; người còn quyền xem HV thì thấy đủ', () => thu(() => {
    const X = lopFt('MB FT 39R'), Y = lopFt('CP FT 39R', CP), Z = lopFt('MB FT 39S');
    const di = (lop: number, cnId: number) => { const h = hvMoi(null, { cnId }); ghiDanh(h.sid, X, -140, -25); ghiDanh(h.sid, lop, -24); mt(h, X, 2, -42); const l = mt(h, lop, 3, -14, { listening: 5.5 }); pa(ca(h, 'listening'), -35); return { ...h, luot: l }; };
    const xa = di(Y, CP), gan = di(Z, MB);
    const dongHv = (p: any, sid: number) => knLop(X, p).hang.find((x) => x.kn === 'listening')!.hv.find((v) => v.id === sid)! as any;
    const moi = (p: any) => { const d = knLop(X, p).hang.find((x) => x.kn === 'listening')!; return [d.co, d.pa.map((x) => [x.ma, x.hv, x.sau, x.tang])]; };
    chay(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, status, effective_from, created_at) VALUES (?,?,?,1,'active',?,?)`, X, P.coreTeacher.userId, 'listening', ngay(-140), NOW); xoaNho();
    const gv = quyen.loadPrincipal(P.coreTeacher.userId);
    for (const [ten, p] of [['Head MB', P.mbManager], ['GVCN lớp cũ', gv]] as const) {
      const x = dongHv(p, xa.sid), y = dongHv(p, gan.sid);
      /* GV từng dạy còn xem hồ sơ 30 ngày sau ngày rời (N48): HV rời ngày -25 nên GVCN còn thấy. */
      const thay = ten !== 'Head MB';
      bang([x.roi, x.xemHoSo, x.pa.map((v: any) => [v.nhan, v.sau?.v ?? null, v.an])], [true, thay ? undefined : false, [['Học Tutor', thay ? 5.5 : null, thay ? undefined : true]]], `${ten}: HV ở CP`);
      bang([y.xemHoSo, y.pa[0].sau.v], [undefined, 5.5], `${ten}: HV còn ở MB`);
      bang(moi(p), moi(P.admin), `${ten}: số ở dòng`);
      if (!thay) assert(!JSON.stringify(knLop(X, p)).includes(`"luot":${xa.luot}`), `${ten}: lượt thi ở CP lọt ra`);
    }
    chay(`UPDATE enrollments SET ended_at = ? WHERE student_id = ? AND class_id = ?`, ngay(-60), xa.sid, X); chay(`UPDATE enrollments SET started_at = ? WHERE student_id = ? AND class_id = ?`, ngay(-59), xa.sid, Y);
    chay(`UPDATE case_interventions SET started_date = ? WHERE case_id IN (SELECT id FROM sos_cases WHERE student_id = ?)`, ngay(-62), xa.sid);
    const kyCu = week.ensurePeriod(ngay(-70)).id, l2 = get(`SELECT id FROM assessment_attempts WHERE student_id = ? AND attempt_no = 2`, xa.sid).id;
    chay(`UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?`, kyCu, l2); chay(`UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ?`, kyCu, l2); xoaNho();
    const het = dongHv(quyen.loadPrincipal(P.coreTeacher.userId), xa.sid);
    bang([het.xemHoSo, het.pa.map((v: any) => [v.nhan, v.sau, v.dat, v.an])], [false, [['Học Tutor', null, null, true]]], 'GVCN lớp cũ, quá 30 ngày');
    /* Lớp đã kết thúc: HV không mang dấu "Đã rời lớp" nhưng luật điểm như vậy. */
    chay(`UPDATE classes SET status = 'finished' WHERE id = ?`, X); xoaNho();
    bang([dongHv(P.mbManager, xa.sid).roi, dongHv(P.mbManager, xa.sid).xemHoSo, dongHv(P.mbManager, xa.sid).pa[0].sau], [false, false, null], 'lớp đã kết thúc');
  }));

  check('KP-8 · màn 9: HV nay ở chi nhánh khác — Head chi nhánh cũ thấy tên (không link) và phương án, không thấy điểm thi ở chi nhánh kia; n không đổi', () => thu(() => {
    const X = lopFt('MB FT 39R'), Y = lopFt('CP FT 39R', CP), h = hvMoi(null, { cnId: CP }), k = hvMoi(X);
    ghiDanh(h.sid, X, -140, -25); ghiDanh(h.sid, Y, -24); mt(h, X, 2, -42); mt(h, Y, 3, -14, { listening: 5.5 }); pa(ca(h, 'listening'), -35);
    mt(k, X, 2, -42); mt(k, X, 3, -14, { listening: 6 }); pa(ca(k, 'listening'), -35);
    for (const cot of ['hv', 'tang']) {
      const [a, b] = [o9('listening', '', cot, { classId: X }, P.mbManager), o9('listening', '', cot, { classId: X })];
      bang([a.n, a.rows.length, b.n], [2, 2, 2], `${cot}: n`);
      const x = a.rows.find((r) => r.id === h.sid) as any, y = a.rows.find((r) => r.id === k.sid) as any;
      bang([x?.href, x?.sub, x?.tangGiam], ['', 'Học Tutor', undefined], `${cot}: HV ở CP`);
      bang(y?.sub, 'Học Tutor · MT2 5.0 → MT3 6.0', `${cot}: HV ở MB`);
      assert(!JSON.stringify(a).includes('5.5'), `${cot}: điểm ở CP lọt ra`);
    }
    bang(o9('listening', '', 'tang', { classId: X }).kieu, 'tang-giam', 'Admin vẫn khung Trước · Sau');
    /* Điểm sau thi ngay ở lớp làm PA, rồi mới sang CP: thấy điểm (của lớp mình), tên không link. */
    chay(`UPDATE assessment_attempts SET class_id = ? WHERE student_id = ?`, X, h.sid);
    const t2 = o9('listening', '', 'tang', { classId: X }, P.mbManager);
    bang([t2.kieu, t2.rows.map((r: any) => r.tangGiam.xemHoSo)], ['tang-giam', [false, undefined]], 'khung Trước · Sau, tên không link');
    assert(!JSON.stringify(o9('listening', '', 'hv', {}, P.mbManager)).includes('CP FT 39R'), 'mọi lớp: lớp mới ở CP không lọt ra');
    for (const la of ['constructor', 'toString', '__proto__']) assertThrows(() => o9('listening', '', la), /không hợp lệ/);
  }));

  await (async () => {
    const may = createApp().listen(0);
    try {
      const { loadPrincipal, can, boVaiBpxl, PERMISSIONS }: any = { ...(await import('../permissions.ts')), ...(await import('../../../shared/domain/index.ts')) };
      const cong = (may.address() as any).port as number;
      const goi = async (userId: number, url: string) => {
        const ck = ((await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) })).headers.get('set-cookie') ?? '').split(';')[0];
        const r = await fetch(`http://127.0.0.1:${cong}/api${url}`, { headers: { cookie: ck } });
        return { status: r.status, json: await r.json().catch(() => null) as any };
      };
      const id = get(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number;
      const tim = (vai: string, thay: boolean) => (conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = ? AND ur.status = 'active'`).all(vai) as any[])
        .map((r) => loadPrincipal(r.id)).find((p) => can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: id }) === thay);
      const tvv = tim('consultant', true), ngoai = tim('teacher', false);
      await checkAsync('PL-6 · HTTP: Xếp lịch 200 nhưng `kyNang` null; GVCN, GVBM, TVV, Head có; GV không dạy lớp 403; "PA chưa có kết quả" cả lớp', async () => {
        const bp = get(`SELECT id FROM users WHERE email = ?`, `pt39c${accounts.EMAIL_SUFFIX}`).id as number;
        const u = `/classes/${id}/phan-tich-lop`, x = await goi(bp, u);
        bang([x.status, x.json.kyNang, Object.keys(x.json.o).length > 0], [200, null, true], 'Xếp lịch');
        bang((await goi(bp, `/classes/${id}/issue-board/needs-evaluation`)).status, 403, 'Xếp lịch · needs-evaluation');
        for (const [ten, p] of [['GVCN', P.coreTeacher], ['GVBM', P.subjectTeacher], ['TVV', tvv], ['Head', P.mbManager]] as const) {
          assert(p, `bộ demo thiếu ${ten} xem được MB FT 101`);
          const r = await goi(p.userId, u);
          assert(r.status === 200 && r.json.kyNang?.hang.length === 5, `${ten}: ${r.status} ${JSON.stringify(r.json).slice(0, 120)}`);
          const e = await goi(p.userId, `/classes/${id}/issue-board/needs-evaluation`);
          bang([e.status, e.json.count], [200, r.json.kyNang.chuaGhi], `${ten}: PA chưa có kết quả`);
        }
        assert(ngoai, 'bộ demo thiếu GV không dạy MB FT 101');
        bang((await goi(ngoai.userId, u)).status, 403, 'GV không dạy lớp');
      });
    } finally { may.close(); xoaNho(); }
  })();

  // ---------------------------------------------------------------- việc 3 · khối ở web
  const fs = await import('node:fs');
  const doc = (f: string) => fs.readFileSync(new URL(`../../../../${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  check('KP-W1 · Excel một sheet: dưới 5 HV có điểm sau thì ô % trống, đủ 5 thì có; mỗi loại PA một dòng, "Không có PA" cuối', () => {
    const x = { ma: 'tutor', nhan: 'Học Tutor', hv: 4, sau: 3, tang: 2, dat: 1 }, y = { ma: 'self_study', nhan: 'Xếp tự học', hv: 7, sau: 6, tang: 3, dat: 0 };
    const aoa = bangXuatKyNangPa({ chuaGhi: 0, scopeEmpty: false, loc: null as any, hang: [{ kn: 'listening', hv: 9, sau: 8, tang: 5, dat: 1, nhom: [], pa: [y, x], khongPa: { hv: 1, sau: 0, tang: 0, dat: 0 }, totNhat: y }] });
    bang(aoa, [['Kỹ năng', 'Phương án', 'HV', 'Có MT sau', 'Tăng điểm', '%', 'Đạt kỳ vọng'], ['Listening', 'Mọi phương án', 9, 8, 5, 63, 1],
      ['Listening', 'Xếp tự học', 7, 6, 3, 50, 0], ['Listening', 'Học Tutor', 4, 3, 2, '', 1], ['Listening', 'Không có PA', 1, 0, 0, '', 0]], 'Excel');
  });
  check('KP-W2 · web: khối mới thay "PA nào hiệu quả", ẩn với Xếp lịch, giữ #khoi-pa và viên lọc GV; bảng dùng `Bang`; không "Nên dùng"', () => {
    const tab = doc('web/src/modules/phanTich/TongHopTestSos.tsx'), khoi = doc('web/src/modules/phanTich/KyNangPhuongAn.tsx');
    assert(!/HieuQuaPa/.test(tab) && /\{!anPhanRieng && <div[^>]*><KyNangPhuongAn /.test(tab), 'TongHopTestSos');
    assert(/id="khoi-pa"/.test(khoi) && /nut-loc/.test(khoi) && /cuon/.test(khoi) && /<Bang</.test(khoi) && !/<table/.test(khoi) && !/Nên dùng/.test(khoi), 'KyNangPhuongAn');
    assert(/'\/phan-tich\/ky-nang-pa'\)\) return t\('Số · Kỹ năng và phương án'\)/.test(doc('web/src/ui/BangLuotPanel.tsx')), 'đầu panel');
  });

  check('PL-W1 · tab Phân tích lớp ẩn với Xếp lịch, vai khác không đổi', () => {
    bang([...hvLop.tabHienCuaLop(false, false, false)], ['hoc-vien'], 'Xếp lịch');
    bang(hvLop.tabMacDinhLop('phan-tich', false, false, false), 'hoc-vien', 'link cũ của Xếp lịch');
    bang([...hvLop.tabHienCuaLop(true, true)], ['tong-ket', 'hoc-vien', 'y-thuc', 'tinh-hinh', 'phan-tich', 'bao-cao-ph'], 'vai khác');
  });
  check('PL-W2 · web: tab có ba ô trả lời, bảng dùng `Bang`, phần gập giữ ô Overall bấm được, "PA chưa có kết quả", `?ky-nang=`; không "Thiếu TB"', () => {
    const tab = doc('web/src/modules/classes/PhanTichLopTab.tsx');
    for (const x of ['<BaOTraLoi', '<Bang<DongKnLop>', '<NeedsEvaluation', "get('ky-nang')", 'category=overall', '<NutDiemMt']) assert(tab.includes(x), `thiếu ${x}`);
    assert(tab.includes("h.pa.length ? '–' : t('Chưa có Case')"), 'HV đã rời lớp có phương án thì không ghi "Chưa có Case"');
    assert(tab.includes('if (p.chuaChay) return') && tab.includes("chuaChay(h, x.ma) ? t('Chưa bắt đầu')") && tab.includes("h.luuTru ? t('Lưu trữ') : t('Đã rời lớp')"), 'chữ PA chưa bắt đầu, HV lưu trữ');
    assert(!/Thiếu TB|<table/.test(tab), 'chữ / bảng cũ');
    /* Môn tự đặt (Đợt 50a) được chứa "&", "#", "+": tên môn trong đường gọi phải mã hoá. */
    assert(tab.includes('category=${encodeURIComponent(h.kn)}') && doc('web/src/modules/phanTich/KyNangPhuongAn.tsx').includes('kn=${encodeURIComponent(kn)}'), 'mã hoá tên môn');
  });

  // ---------------------------------------------------------------- việc 4, 5
  check('KP-T1 · góc SOS mở 3 tháng gần nhất, URL trống vẫn là mặc định; góc khác giữ 2 tuần', () => {
    const md = khoang.khoangSosMacDinh('2026-10-14');
    bang(md, { kieu: '2-tuan', tu: '2026-07-20', den: '2026-10-18' }, 'khoảng');
    bang(khoang.thamSoKhoang(md, '2026-10-14', md), {}, 'không ghi URL');
    bang(khoang.khoangTuUrl(new URLSearchParams(''), '2026-10-14', md), md, 'URL trống');
    assert(/goc === 'tong-hop' \? khoangSosMacDinh\(homNay\)/.test(doc('web/src/modules/phanTich/PhanTich.tsx')), 'PhanTich.tsx');
  });
  check('KP-C1 · nút chi nhánh (có ghim) nổi: nền nhấn nhạt, viền 1,5 px màu nhấn, chữ 15 / 700, cao 38; ô khác không đổi', () => {
    const css = doc('web/src/index.css'), luat = css.match(/\.o-cn:has\(> \.o-cn-ic\) \{([^}]*)\}/)?.[1] ?? '';
    for (const x of ['height: 38px', '1.5px solid var(--accent)', 'var(--accent-soft)', 'var(--accent-strong)', 'font-size: 15px', 'font-weight: 700']) assert(luat.includes(x), `thiếu ${x}`);
    assert(css.indexOf('.o-cn, .o-cn:has(> .o-cn-ic) { height: 44px; }') > css.indexOf('.o-cn:has(> .o-cn-ic) {'), 'điện thoại giữ 44');
  });
}
