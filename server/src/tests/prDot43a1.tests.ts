/**
 * PHÉP KIỂM ĐỢT 43a-1 (N477 mục 6, N496 ③; `docs/superpowers/specs/2026-12-26-sau-v75/43a-ho-so-hv.md` Việc 1 đến 4): đầu Hồ sơ HV. Phần máy chủ dựng trong giao dịch
 * rồi cuộn lại (`thu`).
 */
export async function runPrDot43a1Tests(t: any) {
  const { assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 43a-1 · Đầu Hồ sơ HV: người dạy, lớp để Quay lại, lớp trước');
  const d: any = await import('../../../shared/domain/index.ts');
  const { chayTrongRequest, xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { mondayOf, ensurePeriod }: any = await import('../platform/week.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const intake: any = await import('../classes/intake.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const bg: any = await import('../classes/banGiao.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { studentProfile }: any = await import('../students/profile.ts');
  const { setConfig }: any = await import('../demoConfig.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const { daiLop }: any = await import('../classes/daiChuyenLop.ts');
  const { classRoster }: any = await import('../classes/classes.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const check = t.check as (ten: string, fn: () => void) => void;

  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', TODAY); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const them = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const NOW = new Date().toISOString(), T2 = mondayOf(TODAY) as string, QL = P.mbManager;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let seq = 0;
  const lop = (kind = 'FT') => {
    const start = addDays(T2, -70);
    return intake.createClass(P.admin, { code: `MB D43A1-${++seq}`, branchId: MB, kind, isFastTrack: kind === 'FT', route: kind === 'FT' ? 'LT1' : null, startDate: start, startPeriodId: ensurePeriod(start).id }).id as number;
  };
  const ma = (id: number) => get('SELECT code FROM classes WHERE id = ?', id).code as string;
  const em = (classId: number, ct = 'FT') => {
    seq += 1; const bd = addDays(T2, -70);
    const sid = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D43A1-${seq}`, `Học viên D43A1 ${seq}`, `hoc vien d43a1 ${seq}`, MB, NOW);
    them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, classId, bd, NOW);
    them(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,?,?,6.5,?,?, 'active', ?)`, sid, ct === 'FT' ? 'LT1' : null, ct, ensurePeriod(bd).id, bd, NOW);
    xoaNho(); return sid;
  };
  const nguoi = () => accounts.createAccount(P.admin, { email: `d43a1.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d43a1', fullName: `GV D43A1 ${seq}`, roles: [{ role: 'teacher', branches: ['MB'] }] }).userId as number;
  const ten = (u: number) => get('SELECT full_name n FROM users WHERE id = ?', u).n as string;
  const gan = (l: number, u: number, skill: string | null = null) => them(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, l, skill, skill === null ? 1 : 0, NOW);
  /** Head chuyển một HV ngay hôm `n` → id quyết định, `dao` để Hoàn tác. */
  const chuyen = (sid: number, den: number, n = TODAY, banGiao = true) => {
    setConfig('demo_date', n); xoaNho();
    const enr = llt.lopHienTaiCua(sid);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, llt.lopDichHopLe(den, enr.class_id), n, llt.tuCuoiKhoaCua(enr, n, undefined));
    const r = htcn.chuyenNgayCoHoanTac(QL, sid, [enr.class_id, den], () => lenh.raLenh(QL, { lopNguonId: enr.class_id, boiCanh, tuanChung: n,
      dongs: [lenh.dongTuBody({ studentId: sid, huong, toClassId: den, lyDo: 'Phép kiểm 43a', mucTieu: 6, banGiao })] }), (k: any) => k.daChuyen.includes(sid));
    assert(r.dao, `chuyển ngay: ${JSON.stringify(r).slice(0, 300)}`); xoaNho();
    return { id: get('SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC', sid).id as number, dao: r.dao as number };
  };
  const nguoiXem = (u: number | any) => (typeof u === 'number' ? loadPrincipal(u) : u);
  const hs = (u: number | any, sid: number, cy: number | null = null) => { xoaNho(); return chayTrongRequest('GET', () => studentProfile(nguoiXem(u), sid, cy)); };
  const demCau = (fn: () => void) => { let n = 0; const goc = conn.prepare.bind(conn); (conn as any).prepare = (s: string) => { n += 1; return goc(s); }; try { fn(); } finally { (conn as any).prepare = goc; } return n; };

  // ---------------------------------------------------------------- Việc 1
  check('43a1-1a · gopGvKyNang: GVCN đứng đầu, một người nhiều môn gộp, W1 + W2 cùng người thành W, môn chưa có GV để trống', () => {
    const FT = [['listening', 'L'], ['reading', 'R'], ['writing1', 'W1'], ['writing2', 'W2'], ['speaking', 'S']].map(([k, n]) => ({ ma: k, ngan: n }));
    const g = (userId: number, t1: string, skill: string | null, isCore = false) => ({ userId, ten: t1, skill, isCore });
    const A = g(1, 'A', null, true);
    bang(d.gopGvKyNang([A, g(1, 'A', 'listening'), g(1, 'A', 'reading'), g(2, 'B', 'writing1'), g(2, 'B', 'writing2')], FT),
      [{ nhan: 'L R', ten: 'A', gvcn: true }, { nhan: 'W', ten: 'B', gvcn: false }, { nhan: 'S', ten: null, gvcn: false }], 'A dạy L R, B dạy W, không ai dạy S');
    bang(d.gopGvKyNang([A, g(2, 'B', 'writing1'), g(3, 'C', 'writing2')], FT.slice(2, 4)),
      [{ nhan: '', ten: 'A', gvcn: true }, { nhan: 'W1', ten: 'B', gvcn: false }, { nhan: 'W2', ten: 'C', gvcn: false }], 'W1, W2 khác người; GVCN không dạy môn nào');
    bang(d.gopGvKyNang([A, g(2, 'B', 'writing'), g(3, 'C', 'reading_writing')], FT.slice(1, 4)),
      [{ nhan: '', ten: 'A', gvcn: true }, { nhan: 'R W', ten: 'C', gvcn: false }, { nhan: 'W', ten: 'B', gvcn: false }], 'dữ liệu cũ writing, reading_writing');
    bang(d.gopGvKyNang([g(2, 'B', 'listening')], FT.slice(0, 1)), [{ nhan: '', ten: null, gvcn: true }, { nhan: 'L', ten: 'B', gvcn: false }], 'lớp chưa có GVCN');
  });
  check('43a1-1a2 · hồ sơ HV: đủ GV từng kỹ năng của lớp đang học, tên GVCN như cũ; HV chưa có lớp thì không có', thu(() => {
    const X = lop(), [a, b] = [nguoi(), nguoi()], sid = em(X);
    gan(X, a); gan(X, a, 'listening'); gan(X, a, 'reading'); gan(X, b, 'writing1'); gan(X, b, 'writing2');
    const r = hs(QL, sid);
    bang(r.dauHoSo.thongTin.gv, [{ nhan: 'L R', ten: ten(a), gvcn: true }, { nhan: 'W', ten: ten(b), gvcn: false }, { nhan: 'S', ten: null, gvcn: false }], 'gv');
    bang([r.dauHoSo.thongTin.gvcn, r.currentClass.coreTeacher], [ten(a), ten(a)], 'GVCN');
    conn.prepare(`UPDATE enrollments SET status = 'completed', ended_at = ? WHERE student_id = ?`).run(TODAY, sid);
    bang(hs(QL, sid).dauHoSo.thongTin.gv ?? null, null, 'chưa xếp lớp');
  }));
  check('43a1-1b · Quay lại về lớp nào: GV lớp cũ về lớp mình dạy, GV lớp mới và Head về lớp đang học, Tạm dừng về lớp giữ chỗ, không mở được lớp nào thì trống', thu(() => {
    const X = lop(), Y = lop(), [a, b, la] = [nguoi(), nguoi(), nguoi()], sid = em(X);
    gan(X, a); gan(X, a, 'listening'); gan(Y, b); gan(Y, b, 'listening');
    chuyen(sid, Y);
    const ve = (u: number | any) => hs(u, sid).viewer.lopVe;
    bang([ve(a), ve(b), ve(QL)], [{ id: X, code: ma(X) }, { id: Y, code: ma(Y) }, { id: Y, code: ma(Y) }], 'sau khi chuyển X → Y');
    conn.prepare(`UPDATE enrollments SET status = 'paused' WHERE student_id = ? AND class_id = ?`).run(sid, Y);
    conn.prepare(`UPDATE students SET status = 'inactive' WHERE id = ?`).run(sid);
    bang(ve(QL), { id: Y, code: ma(Y) }, 'Tạm dừng');
    /* Người chỉ dạy bổ trợ một HV khác lớp: xem được hồ sơ, không mở được lớp. */
    const s2 = em(X); xoaNho();
    const p = { ...loadPrincipal(la), boTro: [{ classId: Y, studentId: s2 }] };
    bang(hs(p, s2).viewer.lopVe, null, 'không mở được lớp nào');
  }));
  check('43a1-1c · lớp trước cùng lộ trình: mới trước, có phiếu hay không, ai đọc được; chờ, Hoàn tác, lên Fast Track thì không', thu(() => {
    const [X, Y, Z] = [lop(), lop(), lop()], [a, b, c] = [nguoi(), nguoi(), nguoi()], sid = em(X), D1 = addDays(TODAY, -28);
    for (const [l, u] of [[X, a], [Y, b], [Z, c]]) gan(l, u);
    const l1 = chuyen(sid, Y, D1), l2 = chuyen(sid, Z, TODAY, false), truoc = (u: number | any, s = sid) => hs(u, s).dauHoSo.lopTruoc;
    bang(truoc(QL), [{ lenhId: l2.id, code: ma(Y), coPhieu: false, doc: false, chuyen: { tu: ma(Y), den: ma(Z), tuan: TODAY, nguoi: ten(QL.userId), lyDo: 'Phép kiểm 43a' } }, { lenhId: l1.id, code: ma(X), coPhieu: true, doc: true }], 'X → Y → Z');
    const bp = get(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'scheduler' AND NOT EXISTS (SELECT 1 FROM user_roles k WHERE k.user_id = ur.user_id AND k.id != ur.id) LIMIT 1`);
    assert(bp, 'thiếu tài khoản BPXL'); bang(truoc(bp.id).map((x: any) => [x.doc, !!x.chuyen]), [[false, false], [false, false]], 'BPXL không đọc phiếu');
    htcn.hoanTacChuyenNgay(QL, sid, l2.dao, 'students'); xoaNho();
    bang(truoc(QL).map((x: any) => x.lenhId), [l1.id], 'Hoàn tác lần sau');
    const cho = em(X); lenh.raLenh(QL, { lopNguonId: X, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: cho, huong: 'chuyen_lop', toClassId: Y, tuan: addDays(T2, 7) }] });
    bang(truoc(QL, cho), [], 'quyết định còn chờ');
    const F = lop('FOU'), len = em(F, 'FOU'); chuyen(len, X);
    bang(truoc(QL, len), [], 'lên Fast Track mở lộ trình mới');
  }));
  check('43a1-1d · nhãn Mới vào ở đầu hồ sơ: cùng luật với Hồ sơ Lớp, mở đúng phiếu, BPXL không có nút đọc', thu(() => {
    const X = lop(), Y = lop(), [a, b] = [nguoi(), nguoi()], sid = em(X); gan(X, a); gan(Y, b);
    const l1 = chuyen(sid, Y, addDays(TODAY, -16)); setConfig('demo_date', TODAY);
    const m = (u: number | any) => hs(u, sid).dauHoSo.moiVao;
    bang([m(b), m(QL)], [{ lenhId: l1.id, phieu: true }, { lenhId: l1.id, phieu: true }], 'chưa đủ bàn giao, 16 ngày');
    setConfig('demo_date', addDays(TODAY, 30)); bang(m(QL), null, 'quá 1 tháng');
  }));
  check('43a1-1d2 · HV vừa lên Fast Track (mở lộ trình mới): có nhãn Mới vào như Hồ sơ Lớp, không thêm lớp trước; xem lộ trình cũ thì không có nhãn', thu(() => {
    const X = lop(), F = lop('FOU'), [a, b] = [nguoi(), nguoi()], sid = em(F, 'FOU'); gan(F, a); gan(X, b);
    const l1 = chuyen(sid, X, addDays(TODAY, -3)); setConfig('demo_date', TODAY); xoaNho();
    const lenhF = get('SELECT huong, trang_thai tt FROM lenh_chuyen_lop WHERE id = ?', l1.id); bang([lenhF.huong, lenhF.tt], ['fast_track', 'da_chuyen'], 'lệnh lên Fast Track');
    const cu = get('SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq LIMIT 1', sid).id, doc = (u: number | any, cy: number | null = null) => { const h = hs(u, sid, cy).dauHoSo; return [h.moiVao, h.lopTruoc]; };
    for (const u of [QL, b]) {
      const l = chayTrongRequest('GET', () => daiLop(nguoiXem(u), X, { pr: null, ft: true, ct: 'FT' })).moiVao.find((x: any) => x.studentId === sid);
      assert(l, 'Hồ sơ Lớp không có nhãn'); bang(doc(u), [{ lenhId: l.lenhId, phieu: l.phieu }, []], 'hồ sơ HV');
    }
    bang(doc(QL, cu)[0], null, 'lộ trình cũ');
    conn.prepare(`UPDATE lenh_chuyen_lop SET huong = 'bao_luu' WHERE id = ?`).run(l1.id); bang(doc(QL)[0], null, 'bảo lưu không phải mới vào');
  }));
  check('43a1-1e · GET hồ sơ HV: đúng +1 câu so với trước (lớp trước), số câu không theo số lần chuyển', thu(() => {
    const [X, Y, Z] = [lop(), lop(), lop()], [a, b, c] = [nguoi(), nguoi(), nguoi()], sid = em(X), s2 = em(Z);
    for (const [l, u] of [[X, a], [Y, b], [Z, c]]) gan(l, u);
    chuyen(sid, Y, addDays(TODAY, -40)); chuyen(sid, Z, addDays(TODAY, -20)); setConfig('demo_date', TODAY);
    const so = (u: any, s: number) => { const p = nguoiXem(u); hs(p, s); return demCau(() => hs(p, s)); };
    console.log(`      (đo câu hồ sơ HV: chưa chuyển QL ${so(QL, s2)} GVCN ${so(c, s2)} · chuyển 2 lần QL ${so(QL, sid)} GVCN ${so(c, sid)})`);
    assert(Math.abs(so(QL, sid) - so(QL, s2)) <= 2 && Math.abs(so(c, sid) - so(c, s2)) <= 2, 'số câu tăng theo số lần chuyển');
  }));

  // ---------------------------------------------------------------- Việc 2
  check('43a1-2 · nút Quay lại của Hồ sơ HV luôn về lớp: có bước của đúng lớp thì về đúng tab, chỗ cuộn; trang khác như cũ', () => {
    const cha = { url: '/hoc-vien/lop/7', ten: 'MB FT 7' }, cv = { url: '/cong-viec', ten: 'Công việc', cuon: 40 }, l7 = { url: '/hoc-vien/lop/7?tab=y-thuc', ten: 'Hồ sơ lớp MB FT 7', chiTiet: 'Ý thức', cuon: 300 };
    const v = (chong: any[], luon?: boolean, c: any = cha) => { const x = d.dichVe(chong, c, luon); return [x.url, x.ten, x.laCha]; };
    bang(v([cv], true), ['/hoc-vien/lop/7', 'MB FT 7', true], 'từ Công việc');
    bang(v([cv, l7], true), ['/hoc-vien/lop/7?tab=y-thuc', 'MB FT 7', false], 'từ Công việc qua lớp');
    bang(v([{ ...l7, url: '/hoc-vien/lop/77' }], true), ['/hoc-vien/lop/7', 'MB FT 7', true], 'lớp khác trùng đầu mã');
    bang(v([{ url: '/hoc-vien?q=an', ten: 'Danh sách học sinh', cuon: 0 }], true, { url: '/hoc-vien', ten: 'Danh sách học sinh' }), ['/hoc-vien?q=an', 'Danh sách học sinh', false], 'không mở được lớp nào: về danh sách, giữ bộ lọc');
    bang([v([cv, l7]), v([])], [['/cong-viec', 'Công việc', false], ['/hoc-vien/lop/7', 'MB FT 7', true]], 'trang khác như nay');
  });

  // ---------------------------------------------------------------- Việc 3
  check('43a1-3 · tomPa: chỉ đếm PA đang chạy (đang làm, sắp làm), không tính PA đã xong, đã huỷ; một PA ở hai hàng đếm một lần', () => {
    const pa = (id: number, status: string, o = {}) => ({ id, status, name: `PA ${id}`, performer: 'GV A', actionDue: null, actionOverdue: false, ...o });
    const ca = { id: 9, plans: [pa(1, 'started', { actionDue: '2026-12-30' }), pa(2, 'planned', { actionDue: '2026-12-20', actionOverdue: true }), pa(3, 'done'), pa(4, 'cancelled')] };
    const r = d.tomPa([{ short: 'R', cases: [ca] }, { short: 'W1', cases: [{ id: 10, plans: [pa(5, 'done')] }] }, { short: 'L', cases: [ca] }]);
    assert(r.so === 2, `so = ${r.so}`);
    bang(r.dong.map((x: any) => [x.caseId, x.paId, x.kn, x.ten, x.nguoi, x.han, x.quaHan]), [[9, 2, 'R', 'PA 2', 'GV A', '2026-12-20', true], [9, 1, 'R', 'PA 1', 'GV A', '2026-12-30', false]], 'hai dòng, hạn gần trước');
    const tt = (o: object) => d.tomPa([{ short: 'R', cases: [{ id: 9, plans: [pa(1, 'planned', o)] }] }]).dong[0].tt;
    bang([tt({ choXacNhan: true, preset: true }), tt({ chuaChay: true, preset: true }), tt({ preset: true }), tt({ pendingApproval: true }), tt({ status: 'started', preset: true })], ['Chờ xác nhận', 'Chưa bắt đầu', 'Chờ Head duyệt', 'Chờ Head duyệt', 'Đang chạy'], 'trạng thái như thẻ PA trong Case');
    bang([d.tomPa([]), d.tomPa(null)], [{ so: 0, dong: [] }, { so: 0, dong: [] }], 'không có gì');
  });
  // ---------------------------------------------------------------- Việc 4
  check('43a1-4 · link cũ mở đúng tab: phối hợp, tình hình → Tình hình học tập; còn lại của Ý thức → Ý thức; Hành trình → Hành trình', () => {
    const tab = (q: string) => { const x = new URLSearchParams(q); return d.docThamSoHoSo((k: string) => x.get(k)).tab; };
    bang(['tab=y-thuc&sub=phoi-hop', 'tab=y-thuc&sub=tinh-hinh', 'tab=tinh-hinh'].map(tab), ['tinh-hinh', 'tinh-hinh', 'tinh-hinh'], 'tab thứ ba');
    bang(['tab=y-thuc', 'tab=y-thuc&mo=xu-ly&xl=5', 'tab=y-thuc&vp=9', 'tab=y-thuc&sub=la'].map(tab), ['y-thuc', 'y-thuc', 'y-thuc', 'y-thuc'], 'tab Ý thức');
    bang([tab('tab=hanh-trinh') ?? null, tab('sub=phoi-hop') ?? null, tab('tab=hoc-thuat&sub=phoi-hop')], ['hanh-trinh', null, 'hoc-thuat'], 'không có tab Ý thức thì sub không đổi tab');
    bang(d.HO_SO_TABS.map((k: string) => d.HO_SO_TAB_LABEL[k]), ['Học thuật', 'Ý thức - Vi phạm', 'Tình hình học tập - SOS', 'Hành trình'], 'nhãn');
  });
  check('43a1-4b · mọi link hồ sơ HV có `sub=` mà máy chủ sinh trong bộ mẫu mở tab Tình hình học tập', () => {
    const ds = new Set<string>();
    const gom = (x: any): void => { if (typeof x === 'string') { if (/^\/hoc-vien\/\d+\?.*sub=/.test(x)) ds.add(x); } else if (x && typeof x === 'object') Object.values(x).forEach(gom); };
    for (const p of [P.admin, P.mbManager, P.coreTeacher, P.normalCoreTeacher]) { xoaNho(); gom(myWork(p)); }
    gom(conn.prepare(`SELECT duong FROM notifications WHERE duong LIKE '%sub=%'`).all());
    gom(d.duongThongBao({ entity_type: 'assessment_attempt', entity_id: 1, kind: 'phoi_hop', student_id: 1, attempt_id: 1 }));
    assert(ds.size > 0, 'bộ mẫu không có link nào');
    for (const u of ds) { const q = new URLSearchParams(u.split('?')[1]); assert(d.docThamSoHoSo((k: string) => q.get(k)).tab === 'tinh-hinh', u); }
  });
  check('43a1-4c · SOS các đợt trước: chỉ MT trước lượt mới nhất, cũ trước, đánh dấu tái diễn; huỷ, Đầu vào, lớp thường không tính', () => {
    const l = (id: number, no: number, muc: number | null, o = {}) => ({ id, attemptNo: no, kind: 'mock', status: 'done', mode: 'ielts', sosLevel: muc, truot: ['writing1', 'speaking'], overall: 5, expectation: 6, ...o });
    const ds = [l(14, 4, 1), l(11, 1, 2), l(12, 2, 0), l(13, 3, 1, { truot: ['reading'] }), l(15, 5, 3), l(16, 1, 2, { status: 'cancelled' }), l(17, 0, 2, { kind: 'mt0' })];
    const v = (nay: number | null, x: any[] = ds) => d.sosTruocCua(x, nay).map((y: any) => [y.attemptId, y.muc, y.kn.join(''), !!y.taiDien]);
    bang(v(14), [[11, 2, 'WS', false], [13, 1, 'R', true]], 'MT4 là lượt mới nhất');
    bang([v(11), v(null), v(14, ds.map((x) => ({ ...x, mode: 'ratio' })))], [[], [], []], 'không có đợt trước');
    bang(v(13, ds.map((x) => (x.id === 12 ? { ...x, provisional: true } : x))), [[11, 2, 'WS', false]], 'MT tạm chưa đủ điểm');
  });
  check('43a1-4d · hồ sơ HV gửi kỹ năng dưới kỳ vọng của từng MT, đúng như Hồ sơ Lớp', () => {
    const lopFt = get(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id;
    let n = 0;
    for (const r of classRoster(P.mbManager, lopFt).slice(0, 6)) {
      const hsHv = new Map((hs(P.mbManager, r.id).attempts as any[]).map((a) => [a.id, a.truot]));
      for (const m of r.timeline) if (hsHv.has(m.id)) { bang(hsHv.get(m.id), m.truot, `HV ${r.id} lượt ${m.id}`); n += m.truot.length; }
    }
    assert(n > 0, 'bộ mẫu không có kỹ năng nào dưới kỳ vọng');
  });

  void bg;
}
