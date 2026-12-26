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
  const khoang: any = await import('../../../shared/domain/khoangThoiGian.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { createApp } = await import('../app.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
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
    bang(hang9('listening', { classId: X }).totNhat, { ma: 'tutor', nhan: 'Kèm 1-1 với GV', hv: 5, sau: 5, tang: 5, dat: 0 }, '5 HV');
  }));
  check('KP-4 · Case không PA chỉ vào dòng "Không có PA" · chưa chọn nhóm vào dòng riêng · "Khác" gộp một dòng, mở ra thấy tên GV đặt', () => thu(() => {
    const X = lopFt('MB FT 39A');
    nhieuPa(X, 1); nhieuPa(X, 1, { kind: 'other_proposal', moTa: 'Câu lạc bộ nói — A', nhom: 'student.listening.language' }); nhieuPa(X, 1, { kind: 'other_proposal', moTa: 'Đọc cặp đôi — B' });
    const truoc = hang9('listening', { classId: X });
    const h = hvMoi(X); mt(h, X, 2, -42); mt(h, X, 3, -14, { listening: 6 }); ca(h, 'listening');
    const sau = hang9('listening', { classId: X });
    bang([truoc.khongPa, sau.khongPa], [null, { hv: 1, sau: 1, tang: 1, dat: 1 }], 'Không có PA');
    bang([sau.hv, sau.sau], [truoc.hv, truoc.sau], 'dòng kỹ năng không đổi');
    bang(sau.pa.map((x) => [x.ma, x.nhan, x.hv]), [['tutor', 'Kèm 1-1 với GV', 1], ['other_proposal', 'Khác', 2]], 'loại PA');
    bang(sau.nhom.map((x) => [x.ma, x.hv]), [['student.listening.language', 1], ['chua', 2]], 'nhóm nguyên nhân');
    bang(o9('listening', 'pa:other_proposal', 'hv', { classId: X }).rows.map((r) => r.sub).sort(), ['Câu lạc bộ nói · MT2 5.0 → MT3 5.5', 'Đọc cặp đôi · MT2 5.0 → MT3 5.5'], 'tên GV đặt');
    const t2 = o9('listening', '', 'tang', { classId: X });
    bang([t2.kieu, (t2.rows[0] as any).tangGiam.truoc, (t2.rows[0] as any).tangGiam.sau.v], ['tang-giam', { mt: 2, v: 5 }, 5.5], 'khung Trước · Sau · Chênh');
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

  // ---------------------------------------------------------------- việc 3 · khối ở web
  const fs = await import('node:fs');
  const doc = (f: string) => fs.readFileSync(new URL(`../../../../${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  check('KP-W1 · Excel một sheet: dưới 5 HV có điểm sau thì ô % trống, đủ 5 thì có; mỗi loại PA một dòng, "Không có PA" cuối', () => {
    const x = { ma: 'tutor', nhan: 'Kèm 1-1 với GV', hv: 4, sau: 3, tang: 2, dat: 1 }, y = { ma: 'self_study', nhan: 'Xếp tự học', hv: 7, sau: 6, tang: 3, dat: 0 };
    const aoa = bangXuatKyNangPa({ chuaGhi: 0, scopeEmpty: false, loc: null as any, hang: [{ kn: 'listening', hv: 9, sau: 8, tang: 5, dat: 1, nhom: [], pa: [y, x], khongPa: { hv: 1, sau: 0, tang: 0, dat: 0 }, totNhat: y }] });
    bang(aoa, [['Kỹ năng', 'Phương án', 'HV', 'Có MT sau', 'Tăng điểm', '%', 'Đạt kỳ vọng'], ['Listening', 'Mọi phương án', 9, 8, 5, 63, 1],
      ['Listening', 'Xếp tự học', 7, 6, 3, 50, 0], ['Listening', 'Kèm 1-1 với GV', 4, 3, 2, '', 1], ['Listening', 'Không có PA', 1, 0, 0, '', 0]], 'Excel');
  });
  check('KP-W2 · web: khối mới thay "PA nào hiệu quả", ẩn với Xếp lịch, giữ #khoi-pa và viên lọc GV; bảng dùng `Bang`; không "Nên dùng"', () => {
    const tab = doc('web/src/modules/phanTich/TongHopTestSos.tsx'), khoi = doc('web/src/modules/phanTich/KyNangPhuongAn.tsx');
    assert(!/HieuQuaPa/.test(tab) && /\{!anPhanRieng && <div[^>]*><KyNangPhuongAn /.test(tab), 'TongHopTestSos');
    assert(/id="khoi-pa"/.test(khoi) && /nut-loc/.test(khoi) && /cuon/.test(khoi) && /<Bang</.test(khoi) && !/<table/.test(khoi) && !/Nên dùng/.test(khoi), 'KyNangPhuongAn');
    assert(/'\/phan-tich\/ky-nang-pa'\)\) return t\('Số · Kỹ năng và phương án'\)/.test(doc('web/src/ui/BangLuotPanel.tsx')), 'đầu panel');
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
