/**
 * PHÉP KIỂM "SO VỚI MT TRƯỚC" (N426, docs/superpowers/specs/2026-12-24-sos-so-truoc/ke-hoach.md): ST-1 … ST-10.
 * Dữ liệu thử dựng trong giao dịch rồi ROLLBACK (`thu`), phần so toàn bảng chạy trên bộ demo.
 */
export async function runSoTruocTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { tongHop, oTongHop, luotTrongKhoang, phanLoaiCacLuot } = await import('../phanTich/tongHop.ts');
  const { bangXuatTongHop, cotHienDaLuu, cotTongHopFor, soVoiLuotTruoc } = await import('../../../shared/domain/phanTich.ts');
  const { nhomSoTruoc } = await import('../../../shared/domain/bangLuot.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal, xemTestSos } = await import('../permissions.ts');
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
  const THEO = ['tuan', 'dot', 'lop', 'cn'] as const;
  const ST = ['st-tien', 'st-giu', 'st-kem'] as const;
  let so = 0;

  const lopFt = (code: string, branchId: number) => {
    const start = addDays(T2, -140);
    return intake.createClass(P.admin, { code, branchId, kind: 'FT', isFastTrack: true, route: 'RF', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
  };
  const loTrinh = (sid: number, seq: number) => Number(chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?,?,'RF','FT',6,?,?,?)`,
    sid, seq, addDays(T2, -140 + seq), seq === 1 ? 'active' : 'completed', NOW).lastInsertRowid);
  const hvMoi = (lop: number, cnId = MB) => {
    const ten = `Thử ST HV ${++so}`;
    const sid = Number(chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-ST-${so}`, ten, util.normalizeName(ten), cnId, NOW).lastInsertRowid);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, lop, addDays(T2, -140), NOW);
    return { sid, cy: loTrinh(sid, 1) };
  };
  /** Band theo mức SOS mong muốn: kỳ vọng 6 (lộ trình RF), `muc` kỹ năng dưới 6 và Overall dưới 6. */
  const BAND: Record<number, number[]> = { 0: [6, 6, 6, 6], 1: [3, 6, 6, 6], 2: [3, 3, 6, 6], 3: [3, 3, 3, 6] };
  const KN = ['listening', 'reading', 'speaking', 'writing'] as const;
  /** Một MT: `diem` = mức SOS 0–3, bộ band [L, R, S, W], hoặc null = chưa chấm; `-1` ở một kỹ năng = chưa có điểm (thiếu). */
  const mt = (hv: { sid: number; cy: number }, lop: number, no: number, tuan: string, diem: number | number[] | null) => {
    const ky = week.ensurePeriod(tuan).id as number;
    const id = Number(chay(`INSERT INTO assessment_attempts (student_id, class_id, cycle_id, kind, attempt_no, status, planned_period_id, plan_source, target_at_attempt, created_at) VALUES (?,?,?,'mock',?,'planned',?,'auto',6,?)`,
      hv.sid, lop, hv.cy, no, ky, NOW).lastInsertRowid);
    for (const k of KN) chay(`INSERT INTO attempt_skills (attempt_id, skill, required, sit_status, planned_period_id, created_at) VALUES (?,?,1,'scheduled',?,?)`, id, k, ky, NOW);
    const b = diem === null ? [] : typeof diem === 'number' ? BAND[diem] : diem;
    b.forEach((v, i) => { if (v >= 0) for (const k of KN[i] === 'writing' ? ['writing1', 'writing2'] : [KN[i]]) chay(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?,?,?,?)`, id, k, v, NOW); });
    return id;
  };
  const f = (o: Record<string, unknown> = {}) => ({ ct: 'ft' as const, soTuan: 4, theo: 'tuan' as const, tu: addDays(T2, -21), den: T2, ...o }) as any;
  const xem = (o: Record<string, unknown> = {}) => { xoaNho(); return tongHop(P.admin, f(o)); };
  const stCua = (o: Record<string, number>) => ST.map((k) => o[k]);
  /** Mọi dòng của bảng, phẳng: khoá → số các cột cũ (bỏ nhóm mới). */
  const cotCu = (kq: any) => JSON.stringify([...kq.hang.flatMap((h: any) => [h, ...(h.con ?? [])]), { khoa: 'tong', o: kq.tong }, { khoa: 'soHv', o: { n: kq.soHv } }]
    .map((h: any) => [h.khoa, Object.fromEntries(Object.entries(h.o).filter(([k]) => !k.startsWith('st-')))]));

  console.log('\nN426 — SOS so với MT trước');
  check('ST-1 · soVoiLuotTruoc: nhẹ đi = Tiến bộ, bằng = Giữ nguyên, nặng hơn = Kém đi; MT2 thiếu điểm thì MT3 không so', () => {
    const cap = (cu: string | null, moi: string | null) => soVoiLuotTruoc([{ id: 2, cycleId: 9, attemptNo: 2, loai: moi }, { id: 1, cycleId: 9, attemptNo: 1, loai: cu }]).get(2)?.kq ?? null;
    bang([cap('sos3', 'sos1'), cap('sos1', 'dat')], ['st-tien', 'st-tien'], 'nhẹ đi');
    bang([cap('sos2', 'sos2'), cap('dat', 'dat')], ['st-giu', 'st-giu'], 'bằng');
    bang([cap('sos1', 'sos2'), cap('dat', 'sos1')], ['st-kem', 'st-kem'], 'nặng hơn');
    bang([cap('chuaDu', 'dat'), cap('dat', 'chuaDu'), cap(null, 'dat')], [null, null, null], 'thiếu điểm / KCK');
    const ba = soVoiLuotTruoc([{ id: 1, cycleId: 9, attemptNo: 1, loai: 'sos3' }, { id: 2, cycleId: 9, attemptNo: 2, loai: 'chuaDu' }, { id: 3, cycleId: 9, attemptNo: 3, loai: 'dat' }]);
    bang(ba.size, 0, 'không nhảy qua MT2 thiếu điểm');
  });

  check('ST-2 · MT trước ngoài khoảng tuần, ở lớp và chi nhánh khác vẫn so; MT chưa chấm thì bỏ qua; mọi cột cũ giữ nguyên số', () => {
    thu(() => {
      const [X, Y] = [lopFt('MB FT ST1', MB), lopFt('CP FT ST2', CP)];
      const a = hvMoi(Y, CP), b = hvMoi(Y, CP), c = hvMoi(Y, CP);
      mt(a, X, 1, addDays(T2, -70), 3); mt(a, Y, 2, addDays(T2, -7), 1);                                             // SOS 3 → SOS 1
      mt(b, X, 1, addDays(T2, -70), 0); mt(b, Y, 2, addDays(T2, -14), null); mt(b, Y, 3, addDays(T2, -7), 2);        // MT2 chưa chấm: MT3 so MT1, Đạt → SOS 2
      mt(c, X, 1, addDays(T2, -70), 1); mt(c, X, 2, addDays(T2, -42), [6, 6, -1, 6]); mt(c, Y, 3, addDays(T2, -7), 0);   // MT2 thiếu điểm: không so
      const kq = xem({ theo: 'lop', classId: Y });
      bang([kq.tong.luot, ...stCua(kq.tong)], [3, 1, 0, 1], 'lớp Y: Lượt MT · Tiến bộ · Giữ nguyên · Kém đi');
      bang([xem({ theo: 'cn', branchId: CP }).hang.length, xem({ theo: 'lop', classId: X }).hang.length], [1, 0], 'lượt trước không tạo dòng mới');
    });
    const cu = THEO.map((theo) => xem({ theo }));
    assert(ST.some((k) => cu[0].tong[k] > 0), 'demo phải có lượt so được trong 4 tuần');
    thu(() => {
      chay(`UPDATE assessment_attempts SET status = 'cancelled' WHERE kind = 'mock' AND planned_period_id IN (SELECT id FROM report_periods WHERE week_start < ?)`, addDays(T2, -21));
      THEO.forEach((theo, i) => {
        const moi = xem({ theo });
        assert(cotCu(cu[i]) === cotCu(moi), `${theo}: cột cũ đổi số khi có lượt trước ngoài khoảng`);
        assert(JSON.stringify(stCua(moi.tong)) !== JSON.stringify(stCua(cu[i].tong)), `${theo}: huỷ hết lượt trước mà nhóm mới không đổi`);
      });
    });
  });

  check('ST-3 · hai lộ trình: MT1 của lộ trình mới không so với MT cuối của lộ trình cũ', () => thu(() => {
    const X = lopFt('MB FT ST3', MB);
    const a = hvMoi(X), moi = { sid: a.sid, cy: loTrinh(a.sid, 2) };
    mt(a, X, 1, addDays(T2, -21), 3); mt(a, X, 2, addDays(T2, -14), 2);
    mt(moi, X, 1, addDays(T2, -7), 0);
    const kq = xem({ classId: X, theo: 'dot' });
    bang([kq.tong.luot, ...stCua(kq.tong)], [3, 1, 0, 0], 'chỉ MT2 của lộ trình cũ được so');
    bang(kq.hang.map((h) => [h.nhan, !!h.chiMt1]), [['MT1', true], ['MT2', false]], 'hàng MT1: "—"');
    bang(kq.tongChiMt1 ?? false, false, 'Tổng có MT2');
    assert(xem({ classId: X, theo: 'dot', tu: addDays(T2, -7) }).tongChiMt1 === true, 'chỉ còn MT1 thì Tổng cũng "—"');
  }));

  check('ST-4 · bốn cách xếp: Σ hàng = Tổng, Σ dòng con = hàng, đúng bằng phép tính tay; lượt đã huỷ không tính', () => {
    const [tu, den] = [addDays(T2, -84), T2];
    /* Tính tay: mọi MT đã chấm của mọi HV, lượt liền trước theo số MT trong cùng lộ trình. */
    const tay = () => {
      xoaNho();
      const moiLuot = luotTrongKhoang(`a.kind = 'mock' AND a.status != 'cancelled' AND c.is_fast_track = 1`, []);
      const pl = phanLoaiCacLuot(moiLuot);
      const co = new Set((conn.prepare('SELECT DISTINCT attempt_id i FROM assessment_scores WHERE band IS NOT NULL OR raw_score IS NOT NULL').all() as any[]).map((r) => r.i));
      const muc = (id: number) => ['dat', 'sos1', 'sos2', 'sos3'].indexOf(pl.get(id)?.loai ?? '');
      const dem = [0, 0, 0];
      for (const a of moiLuot) {
        if (a.week_start < tu || a.week_start > den || !co.has(a.id)) continue;
        const truoc = moiLuot.filter((x) => x.cycle_id === a.cycle_id && x.attempt_no < a.attempt_no && co.has(x.id)).sort((x, y) => y.attempt_no - x.attempt_no)[0];
        if (!truoc || muc(a.id) < 0 || muc(truoc.id) < 0) continue;
        dem[muc(a.id) < muc(truoc.id) ? 0 : muc(a.id) === muc(truoc.id) ? 1 : 2]++;
      }
      return dem;
    };
    const kiem = (ten: string) => {
      const mong = tay();
      for (const theo of THEO) {
        const kq = xem({ theo, tu, den });
        const cong = (ds: any[]) => ST.map((k) => ds.reduce((s, h) => s + h.o[k], 0));
        bang(stCua(kq.tong), mong, `${ten} · ${theo}: Tổng`);
        bang(cong(kq.hang), mong, `${ten} · ${theo}: Σ hàng`);
        for (const h of kq.hang) bang(cong(h.con ?? []), stCua(h.o), `${ten} · ${theo} · ${h.khoa}: Σ dòng con`);
      }
      return mong;
    };
    const goc = kiem('demo');
    assert(goc.every((n) => n > 0), `demo phải có đủ ba nhóm: ${goc}`);
    thu(() => {
      const X = lopFt('MB FT ST4', MB), a = hvMoi(X);
      mt(a, X, 1, addDays(T2, -21), 3);
      const huy = mt(a, X, 2, addDays(T2, -14), 2);
      mt(a, X, 3, addDays(T2, -7), 3);
      bang(stCua(xem({ classId: X }).tong), [1, 0, 1], 'trước khi huỷ MT2');
      chay(`UPDATE assessment_attempts SET status = 'cancelled' WHERE id = ?`, huy);
      bang(stCua(xem({ classId: X }).tong), [0, 1, 0], 'MT2 đã huỷ: MT3 so với MT1');
      kiem('có lượt huỷ');
    });
  });

  check('ST-5 · lớp thường: không cột st-…, không thêm câu nào; Fast Track thêm đúng một câu', () => {
    const cauCua = (o: Record<string, unknown>) => {
      xoaNho();
      const sql: string[] = [], goc = conn.prepare;
      conn.prepare = (s: string) => { sql.push(s); return goc.call(conn, s); };
      try { const kq = tongHop(P.admin, f(o)); return { kq, them: sql.filter((s) => s.includes('a.cycle_id IN')).length }; } finally { conn.prepare = goc; }
    };
    const thuong = cauCua({ ct: 'thuong', theo: 'dot' }), ft = cauCua({});
    assert(!JSON.stringify(thuong.kq).includes('"st-') && !/chiMt1|ChiMt1/.test(JSON.stringify(thuong.kq)), 'lớp thường không có nhóm mới');
    assert(cotTongHopFor('thuong').every((c) => c.nhom !== 'so-truoc'), 'cột lớp thường');
    bang([thuong.them, ft.them], [0, 1], 'số câu lấy lượt trước (lớp thường · Fast Track)');
    bang(cotTongHopFor('ft').map((c) => c.khoa).slice(6, 10), [...ST, 'kn:listening'], 'nhóm mới ngay sau Kết quả');
  });

  check('ST-6 · Excel có ba cột ngay sau Thiếu điểm, đúng số từng dòng, hàng MT1 "—"; "Cột hiện" đã lưu trước đây vẫn thấy nhóm mới', () => {
    const NHOM = ['ket-qua', 'so-truoc', 'ky-nang', 'xu-ly'] as const;
    for (const theo of THEO) {
      const kq = xem({ theo }), aoa = bangXuatTongHop(kq, new Set(NHOM), 'thử');
      const dau = aoa.findIndex((r) => r.includes('Tiến bộ')), i = aoa[dau].indexOf('Tiến bộ');
      bang(aoa[dau].slice(i - 1, i + 3), ['Thiếu điểm', 'Tiến bộ', 'Giữ nguyên', 'Kém đi'], `${theo}: đầu cột`);
      const dong = kq.hang.flatMap((h) => [h, ...(h.con ?? [])]).map((h) => (h.chiMt1 ? ['—', '—', '—'] : stCua(h.o)));
      bang(aoa.slice(dau + 1).map((r) => r.slice(i, i + 3)), [...dong, stCua(kq.tong)], `${theo}: số`);
    }
    assert(xem({ theo: 'dot' }).hang.some((h) => h.chiMt1), 'demo phải có hàng MT1');
    assert(!bangXuatTongHop(xem(), new Set(['ket-qua', 'xu-ly']), 'thử').some((r) => r.includes('Tiến bộ')), 'tắt nhóm thì Excel cũng bỏ');
    const hien = (moi: string | null, cu: string | null) => [...cotHienDaLuu(moi, cu)].sort();
    bang(hien(null, null), [...NHOM].sort(), 'chưa lưu gì: đủ nhóm');
    bang(hien(null, '["ket-qua","xu-ly"]'), ['ket-qua', 'so-truoc', 'xu-ly'], 'lựa chọn cũ + nhóm mới');
    bang(hien('["ket-qua"]', '["ket-qua","xu-ly"]'), ['ket-qua'], 'đã tắt nhóm mới thì tôn trọng');
    bang([hien('hỏng', null), hien('[]', '["lạ"]')], [[...NHOM].sort(), [...NHOM].sort()], 'dữ liệu hỏng / rỗng: đủ nhóm');
  });

  /* Mọi ô của nhóm mới trên bảng: dòng, dòng con, Tổng. */
  const oCua = (kq: any) => [...kq.hang.flatMap((h: any) => [h, ...(h.con ?? [])]), { khoa: 'tong', o: kq.tong }].flatMap((h: any) => ST.map((cot) => ({ khoa: h.khoa as string, cot, so: h.o[cot] as number })));
  const mo = (o: Record<string, unknown>): any => { xoaNho(); return oTongHop(P.admin, f(o)); };

  check('ST-7 · bấm số: số dòng = số ở ô, cả bốn cách xếp, dòng con và Tổng; mức trước → sau đúng cột', () => {
    let dem = 0;
    for (const theo of THEO) for (const { khoa, cot, so: n } of oCua(xem({ theo }))) {
      if (!n) continue;
      const r = mo({ theo, khoa, cot });
      bang([r.kieu, r.n, r.rows.length], ['so-truoc', n, n], `${theo} ${khoa} ${cot}`);
      for (const { luotDiem: s, soTruoc: x } of r.rows) {
        assert(s.studentId && x.attemptId !== s.attemptId && x.mt < s.mt && s.ovr && x.ovr !== null && s.kyVong !== null, `${khoa} ${cot}: dòng thiếu dữ liệu ${JSON.stringify([s.attemptId, x])}`);
        bang(x.mucSau < x.muc ? 'st-tien' : x.mucSau > x.muc ? 'st-kem' : 'st-giu', cot, `${khoa}: mức ${x.muc} → ${x.mucSau}`);
      }
      dem++;
    }
    assert(dem > 20, `quá ít ô có số để kiểm: ${dem}`);
  });

  check('ST-8 · nhóm trong danh sách: đúng luật tăng điểm theo OVR, mỗi dòng đúng một nhóm của cột', () => {
    const n = (muc: number, mucSau: number, truoc: number | null, sau: number | null) => nhomSoTruoc({ attemptId: 1, mt: 1, tuan: '', muc, mucSau, ovr: truoc }, sau);
    bang([n(3, 0, 5, 6), n(3, 1, 5, 5), n(2, 2, 5, 5.5), n(2, 2, 5, 5), n(2, 2, 5, 4.5), n(0, 0, 6, 7), n(1, 2, 5, 6), n(0, 1, 6, 5)],
      ['het', 'nhe', 'tang', 'chua', 'chua', 'dat', 'nang', 'moi'], 'luật nhóm');
    /* Mức đã chốt nhưng còn thiếu một kỹ năng → chưa có OVR: không được coi là tăng điểm. */
    bang([n(2, 2, null, 5), n(2, 2, 5, null)], ['chua', 'chua'], 'một lượt chưa có OVR');
    const DUNG = { 'st-tien': ['het', 'nhe'], 'st-giu': ['tang', 'chua', 'dat'], 'st-kem': ['nang', 'moi'] };
    thu(() => {
      const X = lopFt('MB FT ST8', MB);
      const cap = (a: number, b: number | number[]) => { const h = hvMoi(X); mt(h, X, 1, addDays(T2, -14), a); mt(h, X, 2, addDays(T2, -7), b); };
      cap(3, 0); cap(3, 1); cap(3, 3); cap(3, [5, 5, 5, 6]); cap(0, 0); cap(1, 3); cap(0, 1);
      const kq = xem({ classId: X });
      bang(stCua(kq.tong), [2, 3, 2], 'lớp thử');
      for (const cot of ST) bang(mo({ classId: X, khoa: 'tong', cot }).rows.map((r: any) => nhomSoTruoc(r.soTruoc, r.luotDiem.ovr.v)).sort(), [...DUNG[cot]].sort(), cot);
    });
  });

  check('ST-9 · Chuyên viên Xếp lịch xem ngoài phạm vi Phân tích: chỉ mức SOS của hai lượt, không điểm, không kỳ vọng', () => {
    thu(() => {
      const X = lopFt('MB FT ST9', MB);
      for (const [x, y] of [[3, 1], [2, 2], [0, 1]]) { const h = hvMoi(X); mt(h, X, 1, addDays(T2, -14), x); mt(h, X, 2, addDays(T2, -7), y); }
      const id = accounts.createAccount(P.admin, { email: `st9${accounts.EMAIL_SUFFIX}`, password: 'matkhau-st9', fullName: 'Thử ST Xếp lịch', roles: [{ role: 'scheduler', branches: ['MB'] }] }).userId;
      const goc = loadPrincipal(id), p = xemTestSos(goc);
      const CAM = /"(luotDiem|soTruoc|baiThuong|diemHv|diemCase|ovr|overall|band|kyVong|nguong)":|\d\.\d/;
      for (const cot of ST) {
        xoaNho();
        const r: any = oTongHop(p, f({ theo: 'cn', khoa: 'tong', cot }), goc);
        assert(r.n > 0 && r.rows.length === r.n && !r.kieu && !r.bangLuot, `${cot}: ${r.n} dòng, kiểu ${r.kieu}`);
        assert(!CAM.test(JSON.stringify(r)), `${cot}: lộ điểm ${JSON.stringify(r).match(CAM)?.[0]}`);
        assert(r.rows.every((x: any) => /(Đạt|SOS [123]) → (Đạt|SOS [123])$/.test(x.sub)), `${cot}: thiếu mức hai lượt, "${r.rows[0].sub}"`);
        assert(CAM.test(JSON.stringify(mo({ theo: 'cn', khoa: 'tong', cot }))), 'Quản trị vẫn thấy điểm');
      }
    });
  });

  await checkAsync('ST-10 · ô "Xem theo": link cũ `theo=dot` vẫn mở đúng cách xếp, cả lớp thường; tham số lạ về Tuần; màn vẫn ghi `theo` như trước', async () => {
    const { createApp } = await import('../app.ts');
    const may = createApp().listen(0);
    try {
      const goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
      const vao = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: P.admin.userId }) });
      const cookie = (vao.headers.get('set-cookie') ?? '').split(';')[0];
      for (const ct of ['ft', 'thuong']) for (const [theo, mong] of [['dot', 'dot'], ['lop', 'lop'], ['cn', 'cn'], ['tuan', 'tuan'], ['la-gi', 'tuan']]) {
        const kq: any = await (await fetch(`${goc}/phan-tich/tong-hop?ct=${ct}&theo=${theo}`, { headers: { cookie } })).json();
        bang([kq.theo, kq.hang.length > 0 && kq.hang.every((h: any) => h.khoa.startsWith(`${mong}:`))], [mong, true], `${ct} theo=${theo}`);
      }
    } finally { may.close(); }
    const web = (await import('node:fs')).readFileSync(`${process.cwd()}/web/src/modules/phanTich/TongHopTestSos.tsx`, 'utf8');
    assert(web.includes("next.delete('theo'); else next.set('theo', v)") && web.includes('aria-pressed={theo === k}') && !web.includes('OChon'), 'ô đoạn phải dùng đúng tham số `theo` cũ, không còn ô thả xuống');
  });
}
