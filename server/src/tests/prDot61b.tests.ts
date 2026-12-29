/** PHÉP KIỂM ĐỢT 61, lô 4 và lô 5 (`docs/superpowers/specs/2026-12-29-dot-61/ke-hoach.md`, ý 30 đến 45). Mỗi ca cuộn lại (`thu`). */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot61bTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays } = t as any;
  console.log('\nĐợt 61 · lô 4, 5: Hoàn tác thu tin, trạng thái HV, đầu ra, sau thi');
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const week: any = await import('../platform/week.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const ltt: any = await import('../classes/loTrinhTiep.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const st: any = await import('../students/students.ts');
  const tt: any = await import('../students/trangThaiHv.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const kq: any = await import('../loTrinh/thiThat.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { getConfig, setConfig }: any = await import('../demoConfig.ts');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const NGAY_GOC = getConfig('demo_date');
  const datNgay = (n: string) => { setConfig('demo_date', n); xoaNho(); };
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); datNgay(NGAY_GOC); }
  };
  const HEAD = P.mbManager, NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let so = 0;
  const nguoi = (role = 'teacher') => loadPrincipal(accounts.createAccount(P.admin, { email: `d61b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d61b', fullName: `Thử D61B ${so}`, roles: [{ role, branches: ['MB'] }] }).userId);
  const lop = (kind: string, bat: string, gvcn?: any) => {
    const ft = kind === 'FT', id = intake.createClass(P.admin, { code: `MB D61B-${++so}`, branchId: MB, kind, isFastTrack: ft, route: ft ? 'LT1' : null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
    if (gvcn) conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-01-01','active',?)`).run(gvcn.userId, id, NOW);
    return id;
  };
  const hv = (lopId: number, ma: string | null, tvv: any = null, bd = '2026-07-20') => {
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`)
      .run(`PISA-D61B-${++so}`, `Hoc vien D61B ${so}`, `hoc vien d61b ${so}`, MB, tvv?.userId ?? null, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, lopId, bd, NOW);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?, 1, ?, ?, 6.5, ?, ?, 'active', ?)`)
      .run(sid, ma ? null : 'LT1', ma ?? 'FT', week.ensurePeriod(bd).id, bd, NOW);
    return sid;
  };
  const cy = (sid: number) => get('SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1', sid).id as number;
  const mocTin = () => get('SELECT COALESCE(MAX(id), 0) m FROM notifications').m as number;
  const tinCua = (u: any, tu = 0) => all('SELECT title, body, read_at FROM notifications WHERE user_id = ? AND id > ? ORDER BY id', u.userId, tu);
  const chuTin = (u: any, tu = 0) => tinCua(u, tu).map((x) => x.title as string);
  const doc = (u: any, tu: number) => conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND id > ?').run(NOW, u.userId, tu);
  const lam = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  /** Cả DB trừ nhật ký, sổ đảo. */
  const BO = new Set(['audit_logs', 'ghi_dao', 'moc_he_thong']);
  const ds = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => !BO.has(b));
  const chup = () => new Map(ds.map((b) => [b, JSON.stringify(all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`))]));
  const khac = (a: Map<string, string>) => { const b = chup(); return ds.filter((x) => a.get(x) !== b.get(x)); };

  // ---------------------------------------------------------------- ý 38 · Lưu nháp, chốt "Ngay hôm nay", Hoàn tác
  const NAY = '2026-09-24', SAU = '2026-09-28';
  const dauRa = () => {
    const gv = nguoi(), gv2 = nguoi(), tvv = nguoi('consultant'), be = lop('BE', '2026-07-20', gv), ele = lop('ELE', SAU, gv2);
    datNgay(NAY);
    return { gv, gv2, tvv, be, ele, a: hv(be, 'BE', tvv), b: hv(be, 'BE', tvv), c: hv(be, 'BE', tvv) };
  };
  type DauRa = ReturnType<typeof dauRa>;
  const nhap = (s: DauRa, ...sids: number[]) => bang(lam(() => ltt.luuNhap(HEAD, s.be, { items: sids.map((studentId) => ({ studentId, huong: 'len_lop', toClassId: s.ele, ghiChu: 'Nháp của Head' })) })).failed, [], 'lưu nháp');
  const chot = (s: DauRa, tuan: string, ...sids: number[]) => lam(() => htcn.chotCaLop(HEAD, s.be, { tuanChung: null, dongs: sids.map((studentId) => ({ studentId, huong: 'len_lop', toClassId: s.ele, tuan, lyDo: 'D61b' })) }));
  const lui = (s: DauRa, dao: number) => lam(() => htcn.hoanTacChuyenNgay(HEAD, s.be, [dao], 'classes'));
  check('D61b-38a · Lưu nháp hai HV, chốt "Ngay hôm nay", Hoàn tác: mọi bảng y như trước, nháp còn nguyên', thu(() => {
    const s = dauRa(); nhap(s, s.a, s.b);
    const truoc = chup(), tuTin = mocTin(), r = chot(s, NAY, s.a, s.b);
    assert(r.daChuyen.length === 2 && r.dao, JSON.stringify(r));
    assert(!get('SELECT 1 x FROM lo_trinh_nhap WHERE student_id = ?', s.a), 'chốt xoá nháp');
    lui(s, r.dao);
    bang(all('SELECT user_id u, title, body, dedup_key k, read_at FROM notifications WHERE id > ?', tuTin), [], 'tin còn');
    bang(khac(truoc), [], 'bảng còn khác');
  }));
  check('D61b-38b · sau lúc chốt Head lưu nháp HV khác (số dòng nháp dùng lại): vẫn Hoàn tác được, hai nháp cùng còn', thu(() => {
    const s = dauRa(); nhap(s, s.a);
    const r = chot(s, NAY, s.a); nhap(s, s.b);
    lui(s, r.dao);
    bang(all('SELECT student_id s, ghi_chu g FROM lo_trinh_nhap WHERE class_id = ? ORDER BY student_id', s.be), [s.a, s.b].map((x) => ({ s: x, g: 'Nháp của Head' })), 'nháp');
  }));
  check('D61b-38c · HV có nháp, Head duyệt đề xuất chuyển lớp "Ngay hôm nay" rồi Huỷ quyết định: HV về lớp cũ, nháp còn', thu(() => {
    const s = dauRa(); nhap(s, s.a);
    lam(() => lenh.guiDeXuatChuyenLop(loadPrincipal(s.gv.userId), s.a, { toClassId: s.ele, tuan: NAY, lyDo: 'Hợp trình độ của HV' }));
    const the = get(`SELECT id FROM yeu_cau_duyet WHERE loai = 'de_xuat_chuyen_lop' AND hoc_vien_id = ? AND trang_thai = 'cho'`, s.a).id as number;
    lam(() => yc.duyetYeuCau(HEAD, the, { duLieu: { lopDichId: s.ele, tuan: NAY, lyDo: 'Hợp trình độ của HV' } }));
    const o = () => get(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, s.a).c;
    bang([o(), get('SELECT count(*) n FROM lo_trinh_nhap WHERE student_id = ?', s.a).n], [s.ele, 0], 'đã duyệt');
    lam(() => yc.huyQuyetDinh(HEAD, the));
    bang([o(), get('SELECT ghi_chu g FROM lo_trinh_nhap WHERE student_id = ?', s.a)?.g], [s.be, 'Nháp của Head'], 'sau Huỷ');
  }));

  // ---------------------------------------------------------------- ý 39 · Hoàn tác chốt "từ tuần sau" thu tin của TVV
  check('D61b-39 · chốt "Từ tuần" một HV và cả lô rồi Hoàn tác: TVV không còn tin Trao đổi với PH (đọc rồi cũng thu, như GVCN); chốt lại thì đúng một tin', thu(() => {
    const s = dauRa();
    for (const sids of [[s.a], [s.b, s.c]]) for (const daDoc of [false, true]) {
      const tu = mocTin(), r = chot(s, SAU, ...sids);
      const co = chuTin(s.tvv, tu).filter((x) => /Trao đổi với PH/.test(x)).length;
      assert(co === 1, `chốt ${sids.length} HV: TVV có ${co} tin ${JSON.stringify(chuTin(s.tvv, tu))}`);
      if (daDoc) doc(s.tvv, tu);
      lui(s, r.dao);
      bang([chuTin(s.tvv, tu), chuTin(s.gv, tu), chuTin(s.gv2, tu)], [[], [], []], `Hoàn tác ${sids.length} HV: TVV, GVCN cũ, GVCN mới`);
      const lai = mocTin(), r2 = chot(s, SAU, ...sids);
      bang(chuTin(s.tvv, lai).filter((x) => /Trao đổi với PH/.test(x)).length, 1, 'chốt lại');
      lui(s, r2.dao);
    }
  }));

  // ---------------------------------------------------------------- ý 30 · Đổi TVV rồi Hoàn tác
  check('D61b-30 · đổi TVV rồi Hoàn tác (web gửi lại TVV cũ): TVV gán nhầm hết tin chưa đọc, TVV cũ không thêm tin; đã đọc thì giữ; người khác hoặc lâu sau đổi về thì TVV đó có tin như thường', thu(() => {
    const [cu, moi, head2] = [nguoi('consultant'), nguoi('consultant'), nguoi('manager')], lopFt = lop('FT', addDays(T2, -70)), sid = hv(lopFt, null, cu);
    const doi = (p: any, u: any) => lam(() => st.updateStudent(p, sid, { consultantUserId: u?.userId ?? null }));
    let tu = mocTin();
    doi(HEAD, moi); bang([chuTin(moi, tu).length, chuTin(cu, tu).length], [1, 0], 'đổi');
    doi(HEAD, cu); bang([chuTin(moi, tu), chuTin(cu, tu)], [[], []], 'Hoàn tác');
    tu = mocTin(); doi(HEAD, moi); doc(moi, tu); doi(HEAD, cu);
    bang([tinCua(moi, tu).length, chuTin(cu, tu)], [1, []], 'đã đọc');
    tu = mocTin(); doi(HEAD, moi); doi(head2, cu);
    bang([chuTin(moi, tu).length, chuTin(cu, tu).length], [1, 1], 'người khác đổi về: không phải Hoàn tác');
    tu = mocTin(); doi(HEAD, moi);
    conn.prepare(`UPDATE audit_logs SET created_at = ? WHERE id = (SELECT MAX(id) FROM audit_logs WHERE action = 'student.update' AND entity_id = ?)`).run(new Date(Date.now() - 16 * 60_000).toISOString(), sid);
    doi(HEAD, cu); bang(chuTin(cu, tu).length, 1, 'quá 15 phút: gán lại thật');
    tu = mocTin(); doi(HEAD, null); doi(HEAD, cu); bang(chuTin(cu, tu), [], 'bỏ trống rồi Hoàn tác');
  }));

  // ---------------------------------------------------------------- ý 31 · Quay lại học, Lộ trình mới có giao việc, Hoàn tác
  const LOP_DEMO = get(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number;
  const hvDemo = () => get(`SELECT e.student_id AS s FROM enrollments e JOIN students s ON s.id = e.student_id AND s.status = 'active' JOIN learning_cycles c ON c.student_id = s.id AND c.status = 'active' AND c.route IS NOT NULL
    WHERE e.class_id = ? AND e.status = 'active' ORDER BY 1 LIMIT 1`, LOP_DEMO).s as number;
  for (const cach of ['lo_trinh_moi', 'hoc_tiep'] as const) check(`D61b-31 · Quay lại học · ${cach}, giao việc, Hoàn tác: không ai còn tin; ai đang giữ việc và đã đọc thì đúng một tin Dừng hẳn, đúng tên thao tác`, thu(() => {
    const sid = hvDemo(), lui2 = () => lam(() => tt.hoanTacQuayLai(HEAD, sid)), vao = () => lam(() => tt.quayLaiHoc(HEAD, sid, { cach, date: TODAY, taoViec: true, ...(cach === 'lo_trinh_moi' ? { mucTieu: 7 } : {}) }));
    /* Case vào lại Thùng rác khi HV về Tạm dừng có tin riêng cho người phụ trách Case: đúng việc vừa xảy ra, không phải tin của lần Quay lại học. */
    const tin = (tu: number) => all(`SELECT user_id u, title, body FROM notifications WHERE id > ? AND title NOT LIKE 'Case % vào Thùng rác%'`, tu);
    lam(() => tt.doiTrangThai(HEAD, sid, { status: 'inactive', date: addDays(TODAY, -8), reason: 'Thử 61b', huyLenh: true }));
    let tu = mocTin(); vao();
    assert(tin(tu).filter((x) => /Việc mới/.test(x.title)).length >= 1, `tiền đề: ${JSON.stringify(tin(tu))}`);
    lui2(); bang(tin(tu), [], 'chưa ai đọc');
    conn.prepare(`DELETE FROM notifications WHERE title LIKE 'Case % vào Thùng rác%'`).run();   // quay lại học gỡ tin này: số dòng dùng lại, mốc `tu` lệch
    tu = mocTin(); vao();
    const giu = get(`SELECT t.assignee_user_id u FROM tasks t WHERE t.parent_task_id = (SELECT MAX(id) FROM tasks WHERE tuyen_loai = ?) ORDER BY t.id LIMIT 1`, cach === 'lo_trinh_moi' ? 'lo_trinh_moi' : 'quay_lai').u as number;
    doc({ userId: giu }, tu); lui2();
    const con = tin(tu);
    assert(con.every((x) => x.u === giu) && con.filter((x) => x.title.startsWith('Dừng hẳn')).length === 1, JSON.stringify(con));
    bang(con.find((x) => x.title.startsWith('Dừng hẳn')).body, 'Hoàn tác Quay lại học', 'tên thao tác');
  }));

  // ---------------------------------------------------------------- ý 32 · Quay lại học khi quyết định chuyển lớp đã tới tuần
  check('D61b-32 · HV Tạm dừng, quyết định chuyển lớp đã tới tuần, Học tiếp về "lớp cũ": tin ghi lớp HV thật sự vào, người nhận giữ nguyên; hẹn máy chạy cũng vậy', thu(() => {
    const gvCu = nguoi(), gvMoi = nguoi(), A = lop('FT', addDays(T2, -70), gvCu), B = lop('FT', addDays(T2, -70), gvMoi), ma = (id: number) => get('SELECT code FROM classes WHERE id = ?', id).code as string;
    for (const hen of [false, true]) {
      datNgay(TODAY);
      const sid = hv(A, null, null, addDays(T2, -70)), T1 = addDays(T2, 7);
      lam(() => lenh.raLenh(HEAD, { lopNguonId: A, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: sid, huong: 'chuyen_lop', toClassId: B, tuan: T1, lyDo: 'Thử 61b' }] }));
      lam(() => tt.doiTrangThai(HEAD, sid, { status: 'inactive', date: TODAY, reason: 'Thử 61b' }));
      const luu = mocTin();
      if (hen) lam(() => tt.quayLaiHoc(HEAD, sid, { cach: 'hoc_tiep', tuan: T1 }));
      datNgay(T1);
      const tu = hen ? luu : mocTin();   // N543: hẹn báo ngay lúc lưu
      if (hen) lam(() => tt.chayHenQuayLai(T1)); else lam(() => tt.quayLaiHoc(HEAD, sid, { cach: 'hoc_tiep' }));
      bang(get(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, sid).c, B, 'lớp HV vào');
      const cua = tinCua(gvCu, tu).filter((x) => /Quay lại học/.test(x.title));
      assert(cua.length === 1 && !`${cua[0].title} ${cua[0].body}`.includes(ma(A)) && `${cua[0].title} ${cua[0].body}`.includes(ma(B)), `GVCN lớp cũ (hẹn ${hen}): ${JSON.stringify(cua)}`);
      const saiLop = all('SELECT title, body FROM notifications WHERE id > ?', tu).filter((x) => /^Quay lại học/.test(x.title) && `${x.title} ${x.body}`.includes(ma(A)));
      bang(saiLop, [], 'tin còn ghi lớp cũ');
    }
  }));

  // ---------------------------------------------------------------- ý 40, 41 · Bước tiếp sau thi, Hoàn tác
  const sauThi = (coKq: boolean) => {
    const gv = nguoi(), tvv = nguoi('consultant'), L = lop('FT', addDays(T2, -70), gv), sid = hv(L, null, tvv, addDays(T2, -70)), c = cy(sid);
    const KQ = { ngayThi: addDays(TODAY, -5), l: 7, r: 6.5, w: 6, s: 6.5 };
    const nhapKq = (p: any, o: object = KQ) => lam(() => kq.datKetQuaThiThat(p, c, o)).khoiPhucId as number;
    if (coKq) nhapKq(HEAD);
    return { gv: loadPrincipal(gv.userId), tvv, sid, c, nhapKq, chon: (p: any, o: object) => lam(() => bt.chonBuocTiepCoHoanTac(p, c, o)), bo: (p: any) => lam(() => bt.boChonBuocTiep(p, c)), traKq: (p: any, id: number) => lam(() => kq.khoiPhucThiThat(p, c, { auditId: id, hoanTac: true })) };
  };
  check('D61b-40 · GVCN lưu KQ + Kết thúc rồi Hoàn tác cả hai: TVV không còn tin "đã bỏ chọn bước tiếp"; HV đã có KQ từ trước (TVV từng có việc) thì tin giữ', thu(() => {
    const x = sauThi(false); let tu = mocTin();
    const id = x.nhapKq(x.gv); x.chon(x.gv, { chon: 'ket_thuc', lyDo: 'Đủ điểm', taoViec: true }); x.bo(x.gv); x.traKq(x.gv, id);
    bang(get('SELECT thi_that_l l, buoc_tiep b FROM learning_cycles WHERE id = ?', x.c), { l: null, b: null }, 'dữ liệu về như trước');
    bang(chuTin(x.tvv, tu), [], 'TVV');
    const y = sauThi(true); tu = mocTin();
    const id2 = y.nhapKq(y.gv, { ngayThi: addDays(TODAY, -5), l: 7.5, r: 6.5, w: 6, s: 6.5 }); y.chon(y.gv, { chon: 'ket_thuc' }); y.bo(y.gv); y.traKq(y.gv, id2);
    assert(chuTin(y.tvv, tu).some((s) => /bỏ chọn bước tiếp/.test(s)), `TVV từng có việc: ${JSON.stringify(chuTin(y.tvv, tu))}`);
  }));
  check('D61b-41 · TVV lưu Không thi + Học tiếp rồi Hoàn tác: GVCN hết tin "Học tiếp" chưa đọc, đã đọc thì giữ; sửa một ô thì tin giữ; Kết thúc đổi sang Học tiếp rồi Hoàn tác cũng thu', thu(() => {
    const ht = (u: any, tu: number) => chuTin(u, tu).filter((s) => s.startsWith('Học tiếp')).length;
    for (const daDoc of [false, true]) {
      const x = sauThi(false), tu = mocTin(), id = x.nhapKq(x.tvv, { khongThi: true });
      x.chon(x.tvv, { chon: 'hoc_tiep' }); bang(ht(x.gv, tu), 1, 'có tin');
      if (daDoc) doc(x.gv, tu);
      x.bo(x.tvv); x.traKq(x.tvv, id); bang(ht(x.gv, tu), Number(daDoc), `Hoàn tác, đã đọc ${daDoc}`);
    }
    const y = sauThi(true), tu = mocTin();
    y.chon(y.tvv, { chon: 'hoc_tiep' }); y.chon(y.tvv, { chon: 'hoc_tiep', mucTieu: 7, sua: true });
    lam(() => bt.boChonBuocTiep(y.tvv, y.c)); bang(ht(y.gv, tu), 1, 'Hoàn tác lần sửa ô: còn Học tiếp');
    const z = sauThi(true), tu2 = mocTin();
    z.chon(z.tvv, { chon: 'ket_thuc' }); z.chon(z.tvv, { chon: 'hoc_tiep' }); z.bo(z.tvv);
    bang([get('SELECT buoc_tiep b FROM learning_cycles WHERE id = ?', z.c).b, ht(z.gv, tu2)], ['ket_thuc', 0], 'về Kết thúc');
  }));

  // ---------------------------------------------------------------- ý 35, 36 · Hồ sơ HV
  const ho: any = await import('../students/profile.ts');
  const at: any = await import('../fasttrack/attempts.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const hoSo = (p: any, sid: number) => lam(() => ho.studentProfile(p, sid));
  check('D61b-35 · HV đã hẹn quay lại: hồ sơ trả tuần hẹn; chưa hẹn thì null', thu(() => {
    const L = lop('FT', addDays(T2, -70)), sid = hv(L, null, null, addDays(T2, -70)), T1 = addDays(T2, 7);
    lam(() => tt.doiTrangThai(HEAD, sid, { status: 'inactive', date: TODAY, reason: 'Thử 61b' }));
    bang(hoSo(HEAD, sid).henQuayLai, null, 'chưa hẹn');
    lam(() => tt.quayLaiHoc(HEAD, sid, { cach: 'hoc_tiep', tuan: T1 }));
    bang(hoSo(HEAD, sid).henQuayLai, T1, 'đã hẹn');
  }));
  check('D61b-36 · MT thêm đã có điểm: cờ khoaBo khớp đúng người bấm Bỏ bị máy chủ từ chối; chưa có điểm thì ai xếp được cũng bỏ được', thu(() => {
    const L = lop('FT', addDays(T2, -70)), sid = hv(L, null, null, addDays(T2, -70)), c = cy(sid), W = addDays(T2, 7), bpxl = nguoi('scheduler');
    const id = Number(conn.prepare(`INSERT INTO assessment_attempts (student_id, class_id, cycle_id, kind, attempt_no, status, planned_period_id, created_at) VALUES (?,?,?, 'mtp', 4.1, 'planned', ?, ?)`).run(sid, L, c, week.ensurePeriod(W).id, NOW).lastInsertRowid);
    xoaNho(); at.ensureSkillRows?.(id);
    const xem = (p: any) => { const h = hoSo(p, sid); return [h.viewer.xepMt, h.mtThem.map((x: any) => !!x.khoaBo)]; };
    const boDuoc = (p: any) => { conn.exec('SAVEPOINT bo'); try { lam(() => at.xoaLuot(p, id)); return true; } catch (e: any) { if (e.status === 403) return false; return true; } finally { conn.exec('ROLLBACK TO bo'); conn.exec('RELEASE bo'); xoaNho(); } };
    bang([xem(bpxl), boDuoc(bpxl), xem(HEAD), boDuoc(HEAD)], [[true, [false]], true, [true, [false]], true], 'chưa có điểm');
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_by, entered_at) VALUES (?, 'reading', 3, ?, ?)`).run(id, HEAD.userId, NOW);
    bang([xem(bpxl), boDuoc(bpxl), xem(HEAD), boDuoc(HEAD)], [[true, [true]], false, [true, [false]], true], 'đã có điểm');
  }));

  // ---------------------------------------------------------------- ý 45 · Câu báo của ô ngày
  check('D61b-45 · ô ngày: gõ tháng ở ô chỉ nhận ngày thì nhắc cách gõ, ô nhận tháng thì nhận; ngày sai vẫn "Ngày không có thật"; tuần đã qua nói rõ mốc', () => {
    const N = '2026-12-29', doc2 = (s: string, k: string, l: object = {}) => d.docONgay(s, k, N, l);
    bang([doc2('02/2027', 'ngay').loi, doc2('02/2027', 'ngay-hoac-thang').iso, doc2('31/02/2027', 'ngay').loi, doc2('05/01', 'ngay').iso], ['Gõ dạng dd/mm/yy', '2027-02', 'Ngày không có thật', '2026-01-05'], 'ô ngày');
    bang([doc2('W5 DEC', 'tuan', { toiThieu: '2027-01-04' }).loi, doc2('22/12/26', 'tuan', { toiThieu: '2027-01-04' }).loi], Array(2).fill(`Không được trước ${d.tuanLich('2027-01-04', N)}`), 'ô tuần');
  });
}
