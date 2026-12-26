/**
 * PHÉP KIỂM ĐỢT 39e (N496 ⑪, bảng `docs/superpowers/specs/2026-12-26-gop-y-v75/admin-lop-hv.md`): Admin vận hành tạo lớp, sửa thông tin lớp, lịch lớp Fast Track,
 * thêm HV, sửa thông tin cả lớp; N499 ①: Target, môn, tuần bắt đầu, ghi chú, kết thúc / mở lại lớp — CHỈ trong chi nhánh mình phụ trách, quyền suy từ vai
 * (`laAdminCua`). Giữ chặn: xoá lớp, xoá HV (N143), dấu KCK. Mọi ca đi qua HTTP thật.
 */
import { emailThu } from '../seed/emailThu.ts';

const MONG_VAI_KHAC: Record<string, string> = {
  QT: '11111 11111 5', 'Head MB': '11111 11111 1', 'GVCN FT': '10001 10011 0', 'GVBM FT': '00000 00000 0', TVV: '10001 10001 1', CX: '11001 11001 1',
  BPXL: '00000 00010 0', 'Admin CP kiêm BPXL MB': '00000 00010 1',   // ở lớp MB vẫn chỉ là BPXL; 1 = tạo lớp ở CP (trước 39e: 0)
};

const MONG_VAI_KHAC_N499: Record<string, string> = {
  QT: '11111', 'Head MB': '11111', 'GVCN FT': '00011', TVV: '00111', CX: '11111', BPXL: '00000', 'Admin CP kiêm BPXL MB': '00000',
};

export async function runPrDot39eTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 39e · Admin sửa lớp, HV, tạo lớp trong chi nhánh mình');
  const { loadPrincipal } = await import('../permissions.ts');
  const { ROLE_PERMISSIONS } = await import('../seed/data.ts');
  const { createApp } = await import('../app.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const week: any = await import('../platform/week.ts');
  const classes: any = await import('../classes/classes.ts');
  const hvLop: any = await import('../classes/hocVienLop.ts');
  const intake: any = await import('../classes/intake.ts');
  const suaCa: any = await import('../classes/suaCaLop.ts');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const cn = (ma: string) => one('SELECT id FROM branches WHERE code = ?', ma).id as number;
  const MB = cn('MB'), CP = cn('CP');
  let seq = 0;
  const tao = (roles: { role: string; branches: string[] }[]) => accounts.createAccount(P.admin, {
    email: `d39e.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot39e', fullName: `Thử D39e ${seq}`, roles }).userId as number;
  const mot = (role: string, ma: string) => tao([{ role, branches: [ma] }]);
  const ID = {
    adminMb: mot('office_admin', 'MB'), adminCp: mot('office_admin', 'CP'), tvv: mot('consultant', 'MB'), cx: mot('cx', 'MB'), bpxl: mot('scheduler', 'MB'),
    /* Vai kép: ở lớp MB chỉ là BPXL, không phải Admin. */
    kep: tao([{ role: 'office_admin', branches: ['CP'] }, { role: 'scheduler', branches: ['MB'] }]),
  };

  const may = createApp().listen(0);
  const goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
  const nho = new Map<number, string>();
  const goi = async (ai: number, method: string, url: string, body?: unknown, xacNhan: string[] = []) => {
    if (!nho.has(ai)) {
      const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: ai }) });
      nho.set(ai, (s.headers.get('set-cookie') ?? '').split(';')[0]);
    }
    const res = await fetch(`${goc}${url}`, { method, headers: { 'content-type': 'application/json', cookie: nho.get(ai)!,
      ...(xacNhan.length ? { 'x-xac-nhan': xacNhan.map(encodeURIComponent).join(',') } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const j: any = await res.json().catch(() => null);
    xoaNho();
    return { ma: res.status, loi: j?.error as string | undefined, ct: j?.details, kq: j };
  };
  let so = 3900;
  const lopMoi = (branchId: number, them: object = {}) => ({ branchId, chuongTrinh: 'FT', loTrinh: 'LT1', so: String(++so), ...them });
  /** Lớp FT trống vừa dựng (Quản trị tạo) — mỗi ca một lớp, không đụng dữ liệu seed. */
  const lopTrong = (branchId: number, them: object = {}) => intake.taoLopVaPhanCong(P.admin, lopMoi(branchId, them)).id as number;
  const lop = (id: number) => one('SELECT * FROM classes WHERE id = ?', id);
  const hv = (lopId: number, ten: string, them: object = {}) => {
    intake.commitIntake(P.admin, { classId: lopId, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01', ...them }], idempotencyKey: `d39e-${++seq}` });
    return one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
  };
  const co = (ai: number, lopId: number) => { const v = classes.classOverview(loadPrincipal(ai), lopId).viewer; xoaNho(); return v; };
  const tuan = (n: number) => week.ensurePeriod(week.mondayOf(addDays(TODAY, n * 7)));

  try {
    /* Ảnh chụp cờ TRƯỚC Đợt 39e (chạy trên main d7b3679fb): vai khác không được đổi. [thêm HV, sửa thông tin lớp, đổi chương trình, sửa lịch, sửa cả lớp] ở FT · lớp thường MB; tạo lớp. */
    check('D39e-0 · các vai khác giữ nguyên quyền; vai Admin không được cấp thêm quyền nào (N143)', () => {
      const FT = classId('MB FT 101'), TH = classId('MB FOU 12');
      const chup = (p: any) => {
        const mot5 = (id: number) => { const v = classes.classOverview(p, id).viewer; return [v.canAddStudents, v.canEditProgress, v.canDoiChuongTrinh, v.canEditSchedule, v.coTheSuaCaLop].map((x) => (x ? 1 : 0)).join(''); };
        const ref = [mot5(FT), mot5(TH), hvLop.chiNhanhTaoLop(p).length].join(' ');
        xoaNho();
        return ref;
      };
      const kq = Object.fromEntries(([['QT', P.admin], ['Head MB', P.mbManager], ['GVCN FT', P.coreTeacher], ['GVBM FT', P.subjectTeacher], ['TVV', loadPrincipal(ID.tvv)], ['CX', loadPrincipal(ID.cx)],
        ['BPXL', loadPrincipal(ID.bpxl)], ['Admin CP kiêm BPXL MB', loadPrincipal(ID.kep)]] as const).map(([k, p]) => [k, chup(p)]));
      assert(JSON.stringify(kq) === JSON.stringify(MONG_VAI_KHAC), `đổi quyền vai khác: ${JSON.stringify(kq)}`);
      /* N499 ①, ảnh chụp trước khi sửa: [kết thúc lớp, mở lại lớp, Target, môn, tuần bắt đầu] ở lớp FT MB. */
      const FD = one(`SELECT c.id FROM classes c WHERE c.branch_id = ? AND c.status = 'finished' LIMIT 1`, MB).id as number;
      const chup2 = (p: any) => {
        const v = classes.classOverview(p, FT).viewer, d = classes.classOverview(p, FD).viewer;
        const s = v.coTheSuaCaLop ? suaCa.duLieuSuaCaLop(p, FT) : {} as any;
        xoaNho();
        return [v.coTheKetThucLop, d.coTheMoLaiLop, s.coTheSuaTarget, s.coTheDoiMon, s.coTheDoiTuan].map((x) => (x ? 1 : 0)).join('');
      };
      const kq2 = Object.fromEntries(([['QT', P.admin], ['Head MB', P.mbManager], ['GVCN FT', P.coreTeacher], ['TVV', loadPrincipal(ID.tvv)], ['CX', loadPrincipal(ID.cx)],
        ['BPXL', loadPrincipal(ID.bpxl)], ['Admin CP kiêm BPXL MB', loadPrincipal(ID.kep)]] as const).map(([k, p]) => [k, chup2(p)]));
      assert(JSON.stringify(kq2) === JSON.stringify(MONG_VAI_KHAC_N499), `đổi quyền vai khác (N499): ${JSON.stringify(kq2)}`);
      for (const q of ['class.create', 'class.edit', 'class.assign', 'student.add', 'student.edit', 'student.edit_more', 'cycle.edit']) assert(!ROLE_PERMISSIONS.office_admin.includes(q), `Admin được cấp ${q}`);
    });

    await checkAsync('D39e-1 · tạo lớp: Admin đúng chi nhánh 200 (kèm phân công GV như N461); chi nhánh khác, lô có một dòng chi nhánh khác, BPXL 403 và không ghi lớp nào', async () => {
      const dem = () => one('SELECT COUNT(*) n FROM classes').n as number;
      let r = await goi(ID.adminMb, 'POST', '/classes', lopMoi(MB));
      assert(r.ma === 200 && lop(r.kq.id)?.branch_id === MB, `Admin MB: ${r.ma} ${r.loi}`);
      assert(one(`SELECT actor_user_id a FROM audit_logs WHERE action = 'class.create' AND entity_id = ?`, r.kq.id)?.a === ID.adminMb, 'thiếu nhật ký tạo lớp');
      const gv = P.subjectTeacher.userId;
      r = await goi(ID.adminMb, 'POST', '/classes', lopMoi(MB, { slots: [{ skill: 'reading', userId: gv }] }));
      assert(r.ma === 200 && one(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND skill = 'reading' AND status = 'active'`, r.kq?.id)?.u === gv, `kèm phân công: ${r.ma} ${r.loi}`);
      /* "+ Mở lớp mới…" trong Chuyển nhiều HV: cùng đường, kèm lớp nguồn. */
      r = await goi(ID.adminMb, 'POST', '/classes', lopMoi(MB, { previousClassId: classId('MB FT 101'), slots: [] }));
      assert(r.ma === 200, `Mở lớp mới từ Chuyển lớp: ${r.ma} ${r.loi}`);
      const n0 = dem();
      for (const [vai, ai, body] of [['Admin MB tạo ở CP', ID.adminMb, lopMoi(CP)], ['Admin CP tạo ở MB', ID.adminCp, lopMoi(MB)], ['BPXL', ID.bpxl, lopMoi(MB)], ['vai kép', ID.kep, lopMoi(MB)], ['GVCN', P.coreTeacher.userId, lopMoi(MB)]] as const) {
        r = await goi(ai, 'POST', '/classes', body);
        assert(r.ma === 403, `${vai}: ${r.ma}`);
      }
      r = await goi(ID.adminMb, 'POST', '/classes/bulk', { rows: [lopMoi(MB), lopMoi(CP)] });
      assert(r.ma === 403 && dem() === n0, `lô có dòng CP: ${r.ma}, lớp ${n0} → ${dem()}`);
      r = await goi(ID.adminMb, 'GET', '/ref/branches?muc=tao-lop');
      assert(r.ma === 200 && r.kq.map((b: any) => `${b.id}:${b.phanCong}`).join() === `${MB}:true`, `ô chi nhánh: ${JSON.stringify(r.kq)}`);
      r = await goi(ID.adminMb, 'GET', '/hoc-vien-lop');
      assert(r.ma === 200 && r.kq.coTheTaoLop === true, `nút "+ Lớp": ${r.ma} ${r.kq?.coTheTaoLop}`);
      assert((await goi(ID.bpxl, 'GET', '/hoc-vien-lop')).kq.coTheTaoLop === false, 'BPXL thấy nút "+ Lớp"');
    });

    await checkAsync('D39e-2 · thông tin lớp: Admin đúng chi nhánh sửa số lớp, chương trình, lịch MT mặc định 200 (có nhật ký, đổi lại được); Admin chi nhánh khác, BPXL, vai kép 403; ghi chú lớp (N499 ①) cùng quyền', async () => {
      const id = lopTrong(MB);
      const url = `/classes/${id}/thong-tin`;
      const cu = lop(id);
      for (const [vai, ai] of [['Admin CP', ID.adminCp], ['BPXL', ID.bpxl], ['vai kép', ID.kep], ['TVV', ID.tvv], ['GVBM', P.subjectTeacher.userId]] as const) {
        const r = await goi(ai, 'PATCH', url, { so: String(++so) });
        assert(r.ma === 403 && lop(id).code === cu.code, `${vai}: ${r.ma} ${lop(id).code}`);
      }
      const soMoi = String(++so);
      let r = await goi(ID.adminMb, 'PATCH', url, { so: soMoi });
      assert(r.ma === 200 && lop(id).code.endsWith(soMoi), `số lớp: ${r.ma} ${r.loi}`);
      r = await goi(ID.adminMb, 'PATCH', url, { loTrinh: 'LT2' });
      assert(r.ma === 200 && lop(id).route === 'LT2', `lịch MT mặc định: ${r.ma} ${r.loi}`);
      r = await goi(ID.adminMb, 'PATCH', url, { programmeCode: 'FOU' });
      assert(r.ma === 200 && lop(id).programme_code === 'FOU' && lop(id).is_fast_track === 0, `chương trình: ${r.ma} ${r.loi}`);
      r = await goi(ID.adminMb, 'PATCH', url, { programmeCode: 'FT', loTrinh: 'LT2' });
      assert(r.ma === 200 && lop(id).route === 'LT2', `Hoàn tác = đổi lại: ${r.ma} ${r.loi}`);
      assert(one(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'class.info' AND entity_id = ? AND actor_user_id = ?`, id, ID.adminMb).n === 4, 'mỗi lần sửa một dòng nhật ký');
      r = await goi(ID.adminMb, 'PATCH', url, { so: soMoi, note: 'Admin ghi' });
      assert(r.ma === 200 && lop(id).note === 'Admin ghi', `ghi chú: ${r.ma} ${r.loi}`);
      assert((await goi(ID.adminCp, 'PATCH', url, { note: 'Admin CP ghi' })).ma === 403 && lop(id).note === 'Admin ghi', 'Admin CP ghi chú lớp MB');
      const v = co(ID.adminMb, id), k = co(ID.adminCp, lopTrong(CP));
      assert(v.canEditProgress && v.canDoiChuongTrinh && k.canEditProgress, 'nút Sửa ở Thông tin lớp');
      assert(!v.coTheChuyenTiep && !v.coTheXoaKetThuc && !v.coTheSuaLoTrinh, `mở lây sang Cuối khoá / Xoá: ${JSON.stringify(v)}`);
    });

    await checkAsync('D39e-3 · đổi lớp sang chi nhánh khác không lách được quyền: gửi kèm chi nhánh thì bỏ qua, tên lớp không mang mã chi nhánh khác; lớp đã sang CP thì Admin MB hết quyền, Admin CP có', async () => {
      const id = lopTrong(MB);
      let r = await goi(ID.adminMb, 'PATCH', `/classes/${id}/thong-tin`, { so: String(++so), branchId: CP, branch_id: CP });
      assert(r.ma === 200 && lop(id).branch_id === MB && /^MB /.test(lop(id).code), `chi nhánh lớp: ${lop(id).branch_id} ${lop(id).code}`);
      r = await goi(ID.adminMb, 'PATCH', `/classes/${id}/thong-tin`, { so: 'CP FT 77' });
      assert(r.ma === 400 && lop(id).branch_id === MB, `số lớp chứa mã chi nhánh: ${r.ma}`);
      conn.prepare('UPDATE classes SET branch_id = ? WHERE id = ?').run(CP, id);
      xoaNho();
      const viec: [string, string, object][] = [['PATCH', `/classes/${id}/thong-tin`, { so: String(++so) }], ['PATCH', `/classes/${id}/progress`, { startPeriodId: tuan(1).id }],
        ['POST', '/intake/commit', { classId: id, rows: [{ fullName: 'D39e Lách', email: emailThu(), dob: '2010-01-01' }] }], ['POST', `/classes/${id}/sua-ca-lop`, { rows: [] }]];
      for (const [m, url, body] of viec) assert((await goi(ID.adminMb, m, url, body)).ma === 403, `Admin MB còn quyền ở lớp đã sang CP: ${url}`);
      r = await goi(ID.adminCp, 'PATCH', `/classes/${id}/thong-tin`, { so: String(++so) });
      assert(r.ma === 200, `Admin CP: ${r.ma} ${r.loi}`);
    });

    await checkAsync('D39e-4 · lịch lớp Fast Track: Admin đúng chi nhánh đổi khai giảng 200, HV theo khai giảng, Hoàn tác về y cũ; Admin chi nhánh khác, BPXL, vai kép, GVCN 403', async () => {
      const id = lopTrong(MB, { startPeriodId: tuan(3).id });
      const sid = hv(id, 'D39e Lịch FT');
      const bd = () => one(`SELECT start_period_id s FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).s as number;
      const url = `/classes/${id}/progress`, moi = tuan(5).id;
      assert(bd() === tuan(3).id, 'tiền đề: HV bắt đầu đúng tuần khai giảng');
      for (const [vai, ai] of [['Admin CP', ID.adminCp], ['BPXL', ID.bpxl], ['vai kép', ID.kep], ['GVCN', P.coreTeacher.userId], ['TVV', ID.tvv]] as const) {
        assert((await goi(ai, 'PATCH', url, { startPeriodId: moi })).ma === 403 && lop(id).start_period_id === tuan(3).id, vai);
        assert((await goi(ai, 'GET', `${url}/mt-se-doi?startPeriodId=${moi}`)).ma === 403, `${vai} xem trước`);
      }
      assert((await goi(ID.adminMb, 'GET', `${url}/mt-se-doi?startPeriodId=${moi}`)).ma === 200, 'xem trước MT sẽ dời');
      let r = await goi(ID.adminMb, 'PATCH', url, { startPeriodId: moi, doiMt: true });
      assert(r.ma === 200 && lop(id).start_period_id === moi && bd() === moi, `đổi khai giảng: ${r.ma} ${r.loi}`);
      r = await goi(ID.adminMb, 'PATCH', url, { startPeriodId: tuan(3).id, dao: r.kq.dao });
      assert(r.ma === 200 && lop(id).start_period_id === tuan(3).id && bd() === tuan(3).id, `Hoàn tác: ${r.ma} ${r.loi}`);
      assert(co(ID.adminMb, id).canEditSchedule === true, 'nút Sửa ở Tuần khai giảng');
    });

    await checkAsync('D39e-5 · thêm HV: Admin đúng chi nhánh xem trước + lưu 200, Hoàn tác lô của mình; lớp chi nhánh khác, BPXL, vai kép 403 và không ghi HV; chọn môn cho lô được (N499 ①); lớp đã kết thúc phải mở lại trước', async () => {
      const id = lopTrong(MB), cp = lopTrong(CP);
      const dem = (l: number) => one(`SELECT COUNT(*) n FROM enrollments WHERE class_id = ?`, l).n as number;
      const lo = (ten: string) => ({ rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-02-02' }], idempotencyKey: `d39e-hv-${++seq}` });
      let r = await goi(ID.adminMb, 'POST', '/intake/preview', { classId: id, ...lo('D39e Xem trước') });
      assert(r.ma === 200 && r.kq.rows.length === 1 && !r.kq.issues.some((i: any) => i.muc === 'loi') && r.kq.coTheDoiMon === true, `xem trước: ${r.ma} ${JSON.stringify(r.kq?.issues)}`);
      r = await goi(ID.adminMb, 'POST', '/intake/preview', { classId: cp, ...lo('D39e Ngoài') });
      assert(r.ma === 200 && !r.kq.rows.length && r.kq.issues[0].field === 'classId', `xem trước lớp CP: ${JSON.stringify(r.kq)}`);
      for (const [vai, ai, l] of [['Admin MB vào lớp CP', ID.adminMb, cp], ['Admin CP vào lớp MB', ID.adminCp, id], ['BPXL', ID.bpxl, id], ['vai kép', ID.kep, id], ['GVBM', P.subjectTeacher.userId, id]] as const) {
        r = await goi(ai, 'POST', '/intake/commit', { classId: l, ...lo(`D39e ${vai}`) });
        assert(r.ma === 403 && dem(l) === 0, `${vai}: ${r.ma} · ${dem(l)} HV`);
      }
      r = await goi(ID.adminMb, 'POST', '/intake/commit', { classId: lopTrong(MB), ...lo('D39e Môn'), monDangKy: ['listening', 'reading'] });
      assert(r.ma === 200 && /listening/.test(one('SELECT mon_dang_ky m FROM learning_cycles WHERE student_id = ?', r.kq.studentIds[0]).m ?? ''), `chọn môn: ${r.ma} ${r.loi}`);
      r = await goi(ID.adminMb, 'POST', '/intake/commit', { classId: id, ...lo('D39e Thêm') });
      assert(r.ma === 200 && r.kq.added === 1 && dem(id) === 1, `thêm: ${r.ma} ${r.loi}`);
      assert(one('SELECT branch_id b FROM students WHERE id = ?', r.kq.studentIds[0]).b === MB, 'HV thuộc chi nhánh của lớp');
      assert((await goi(ID.adminCp, 'POST', '/intake/hoan-tac', { nhap: r.kq.nhap })).ma === 403 && dem(id) === 1, 'Admin CP hoàn tác lô của người khác');
      const h = await goi(ID.adminMb, 'POST', '/intake/hoan-tac', { nhap: r.kq.nhap });
      assert(h.ma === 200 && h.kq.ok.length === 1 && dem(id) === 0, `Hoàn tác lô: ${h.ma} ${h.loi}`);
      assert(co(ID.adminMb, id).canAddStudents === true, 'nút "+ Học viên" ở hồ sơ lớp');
      const ds = (await goi(ID.adminMb, 'GET', '/hoc-vien-lop')).kq;
      assert(ds.coTheThemHocVien === true && ds.rows.every((x: any) => x.viewer.coTheThemHocVien === true), 'nút ở Danh sách học sinh');
      conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, id);
      xoaNho();
      r = await goi(ID.adminMb, 'POST', '/intake/commit', { classId: id, ...lo('D39e Lớp đóng') });
      assert(r.ma === 409 && /Mở lại lớp/.test(r.loi ?? '') && dem(id) === 0, `lớp đã kết thúc: ${r.ma} ${r.loi}`);
      assert(co(ID.adminMb, id).canAddStudents === true, 'lớp đã kết thúc: nút hỏi "Mở lại lớp để thêm học viên?" như Head');
    });

    await checkAsync('D39e-6 · sửa thông tin cả lớp: Admin sửa hồ sơ, dự kiến thi, đầu vào như sửa một HV; Target, môn, tuần bắt đầu (N499 ①) lưu cùng một lần; dấu KCK vẫn chặn; chi nhánh khác, BPXL, vai kép 403', async () => {
      const id = lopTrong(MB);
      const sid = hv(id, 'D39e Cả lớp');
      const url = `/classes/${id}/sua-ca-lop`;
      const xem = await goi(ID.adminMb, 'GET', url);
      assert(xem.ma === 200 && xem.kq.rows.length === 1 && xem.kq.coTheSuaTarget && xem.kq.coTheDoiMon && xem.kq.coTheDoiTuan && xem.kq.nhapLienHe, `mở panel: ${xem.ma} ${JSON.stringify({ ...xem.kq, tvv: 0 })}`);
      const hs = () => one(`SELECT s.full_name ten, s.dob, s.phone, c.target_score tg, c.exam_date thi, c.baseline_listening l, c.start_period_id bd, c.mon_dang_ky mon FROM students s JOIN learning_cycles c ON c.student_id = s.id WHERE s.id = ?`, sid);
      const cu = hs(), thi = addDays(TODAY, 90);
      for (const [vai, ai] of [['Admin CP', ID.adminCp], ['BPXL', ID.bpxl], ['vai kép', ID.kep], ['GVBM', P.subjectTeacher.userId]] as const) {
        assert((await goi(ai, 'GET', url)).ma === 403, `${vai} mở panel`);
        assert((await goi(ai, 'POST', url, { rows: [{ studentId: sid, dob: '2009-09-09' }] })).ma === 403, `${vai} lưu`);
      }
      const kck = await goi(ID.adminMb, 'POST', url, { rows: [{ studentId: sid, dob: '2009-09-09', target: '7 KCK' }], lyDoTarget: 'thử' });
      assert(kck.ma !== 200 && JSON.stringify(hs()) === JSON.stringify(cu), `dấu KCK: ${kck.ma}, hoặc lần bị chặn vẫn ghi một phần`);
      const rows = [{ studentId: sid, fullName: 'D39e Cả lớp sửa', dob: '2009-09-09', phone: '0912345678', examDate: thi, dvL: 5.5, dvR: 5.5, dvW: 5, dvS: 5 }];
      const xt = await goi(ID.adminMb, 'POST', `${url}/xem-truoc`, { rows });
      assert(xt.ma === 200 && !xt.kq.rows[0].issues.some((i: any) => i.muc === 'loi'), `xem trước: ${xt.ma} ${JSON.stringify(xt.kq)}`);
      const r = await goi(ID.adminMb, 'POST', url, { rows });
      const m = hs();
      assert(r.ma === 200 && m.ten === 'D39e Cả lớp sửa' && m.dob === '2009-09-09' && m.phone && m.thi === thi && m.l === 5.5, `lưu: ${r.ma} ${r.loi} ${JSON.stringify(m)}`);
      assert(m.tg === cu.tg && m.bd === cu.bd && m.mon === cu.mon, 'ô không gửi (Target / tuần / môn) phải đứng yên');
      const r2 = await goi(ID.adminMb, 'POST', url, { rows: [{ studentId: sid, target: 8, startWeek: tuan(2).weekStart, monDangKy: ['listening', 'reading'] }], lyDoTarget: 'Phụ huynh xin' });
      const n = hs();
      assert(r2.ma === 200 && n.tg === 8 && n.bd === tuan(2).id && /listening/.test(n.mon ?? ''), `Target · tuần · môn: ${r2.ma} ${r2.loi} ${JSON.stringify(n)}`);
      assert(co(ID.adminMb, id).coTheSuaCaLop === true, 'mục ⋯ "Sửa thông tin học viên"');
      assert((await goi(ID.adminMb, 'POST', url, { rows: [{ studentId: one(`SELECT student_id s FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE c.branch_id = ? AND e.status = 'active' LIMIT 1`, CP).s, dob: '2009-09-09' }] })).ma === 400, 'HV lớp CP gửi qua lớp MB');
    });

    await checkAsync('D39e-7 · vẫn chặn Admin: xoá lớp (cả lớp đã kết thúc), xoá HV (một HV và hàng loạt), Cuối khoá', async () => {
      const id = lopTrong(MB), dong = lopTrong(MB), coHv = lopTrong(MB);
      const sid = hv(coHv, 'D39e Không xoá');
      conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, dong);
      xoaNho();
      for (const [viec, m, url, body] of [
        ['xoá lớp', 'POST', `/classes/${id}/xoa`, {}], ['xoá lớp đã kết thúc', 'POST', `/classes/${dong}/xoa`, {}],
        ['xoá HV', 'POST', `/students/${sid}/xoa`, { maXacNhan: one('SELECT student_code m FROM students WHERE id = ?', sid).m }], ['xoá HV hàng loạt', 'POST', '/hang-loat-hoc-vien', { viec: 'xoa', studentIds: [sid], xacNhan: 'XOÁ' }],
      ] as const) {
        const r = await goi(ID.adminMb, m, url, body);
        assert(r.ma === 403, `${viec}: ${r.ma} ${r.loi} ${JSON.stringify(r.kq)?.slice(0, 200)}`);
      }
      assert(lop(id)?.status === 'active' && lop(dong)?.status === 'finished' && one('SELECT COUNT(*) n FROM students WHERE id = ?', sid).n === 1, 'dữ liệu đã đổi');
      const v = co(ID.adminMb, id), d = co(ID.adminMb, dong);
      assert(!v.coTheXoaKetThuc && !d.coTheXoaKetThuc && !v.coTheChuyenTiep, 'nút Xoá / Cuối khoá');
      /* Kết thúc lớp mở cho Admin (N499 ①) nên đường này trả 200 — lớp trống vẫn không bày Xoá. */
      const xk = await goi(ID.adminMb, 'GET', `/classes/${id}/xoa-ket-thuc`);
      assert(xk.ma === 200 && xk.kq.coTheXoa === false && xk.kq.coTheKetThuc === true, `xem trước kết thúc: ${xk.ma} ${JSON.stringify(xk.kq)}`);
      assert((await goi(P.mbManager.userId, 'GET', `/classes/${id}/xoa-ket-thuc`)).kq.coTheXoa === true, 'Head vẫn xoá được lớp trống');
    });

    await checkAsync('D39e-8 · một HV (N499 ①): Admin đúng chi nhánh đổi Target (phải có lý do), Tuần bắt đầu (Hoàn tác được), môn, ghi chú lộ trình; dấu KCK vẫn chặn; chi nhánh khác, BPXL, vai kép 403', async () => {
      const sid = hv(lopTrong(MB), 'D39e Một HV');
      const cyId = one(`SELECT id FROM learning_cycles WHERE student_id = ?`, sid).id as number;
      const cy = () => one('SELECT target_score tg, khong_cam_ket kck, start_period_id bd, mon_dang_ky mon, note FROM learning_cycles WHERE id = ?', cyId);
      const cu = cy();
      const viec: [string, string, string, object][] = [['Target', 'POST', `/cycles/${cyId}/target-revision`, { newTarget: 8, reason: 'Phụ huynh xin' }],
        ['Tuần bắt đầu', 'PATCH', `/cycles/${cyId}`, { startWeek: tuan(3).weekStart }], ['Môn học', 'POST', `/cycles/${cyId}/mon-dang-ky`, { monDangKy: ['listening', 'reading'] }], ['Ghi chú', 'PATCH', `/cycles/${cyId}`, { note: 'Admin ghi' }]];
      for (const [vai, ai] of [['Admin CP', ID.adminCp], ['BPXL', ID.bpxl], ['vai kép', ID.kep]] as const) for (const [ten, m, url, body] of viec) {
        const r = await goi(ai, m, url, body);
        assert(r.ma === 403, `${vai} · ${ten}: ${r.ma} ${r.loi}`);
      }
      assert(JSON.stringify(cy()) === JSON.stringify(cu), 'lần bị chặn vẫn ghi');
      assert((await goi(ID.adminMb, 'POST', viec[0][2], { newTarget: 8 })).ma === 400, 'đổi Target thiếu lý do');
      let r = await goi(ID.adminMb, 'POST', viec[0][2], { newTarget: '7 KCK', reason: 'thử' });
      assert(r.ma === 403 && JSON.stringify(cy()) === JSON.stringify(cu), `dấu KCK: ${r.ma}`);
      const dao: Record<string, any> = {};
      for (const [ten, m, url, body] of viec) { r = await goi(ID.adminMb, m, url, body); assert(r.ma === 200, `${ten}: ${r.ma} ${r.loi}`); dao[ten] = r.kq; }
      const n = cy();
      assert(n.tg === 8 && n.bd === tuan(3).id && /listening/.test(n.mon ?? '') && n.note === 'Admin ghi', `sau lưu: ${JSON.stringify(n)}`);
      assert(one(`SELECT actor_user_id a, reason r FROM cycle_target_revisions WHERE cycle_id = ? ORDER BY id DESC LIMIT 1`, cyId).a === ID.adminMb, 'lịch sử Target ghi đúng người');
      const v = (await goi(ID.adminMb, 'GET', `/students/${sid}`)).kq.viewer;
      assert(v.doiTarget && v.doiTuanBatDau && !v.doiKck && !v.canEditCycle && !v.coTheXoa, `cờ Sửa thông tin: ${JSON.stringify(v)}`);
      const s2 = hv(lopTrong(MB), 'D39e Hoàn tác tuần'), c2 = one(`SELECT id, start_period_id b FROM learning_cycles WHERE student_id = ?`, s2);
      r = await goi(ID.adminMb, 'PATCH', `/cycles/${c2.id}`, { startWeek: tuan(4).weekStart, doiMt: true });
      assert(r.ma === 200 && (await goi(ID.adminMb, 'GET', `/cycles/${c2.id}/mt-se-doi?startWeek=${tuan(5).weekStart}`)).ma === 200, `dời tuần, xem trước MT: ${r.ma} ${r.loi}`);
      assert(r.kq.dao, 'thiếu bản ghi đảo');
      const h = await goi(ID.adminMb, 'POST', `/cycles/${c2.id}/tuan-bat-dau/hoan-tac`, { dao: r.kq.dao });
      assert(h.ma === 200 && one('SELECT start_period_id b FROM learning_cycles WHERE id = ?', c2.id).b === c2.b, `Hoàn tác tuần: ${h.ma} ${h.loi}`);
    });

    await checkAsync('D39e-9 · kết thúc / mở lại lớp (N499 ①): Admin đúng chi nhánh như Head (lớp còn HV thì hỏi trước, có nhật ký, mở lại được); chi nhánh khác, BPXL, vai kép 403; ngoài chi nhánh không thấy nút Mở lại ở Lưu trữ', async () => {
      const id = lopTrong(MB), sid = hv(id, 'D39e Kết thúc lớp'), cp = lopTrong(CP);
      const kt = `/classes/${id}/ket-thuc`, ml = `/classes/${id}/mo-lai`;
      for (const [vai, ai] of [['Admin CP', ID.adminCp], ['BPXL', ID.bpxl], ['vai kép', ID.kep], ['GVCN', P.coreTeacher.userId]] as const) assert((await goi(ai, 'POST', kt, {})).ma === 403, `${vai} kết thúc`);
      assert((await goi(ID.adminMb, 'POST', `/classes/${cp}/ket-thuc`, {})).ma === 403 && lop(cp).status === 'active', 'Admin MB kết thúc lớp CP');
      assert(co(ID.adminMb, id).coTheKetThucLop === true, 'nút Kết thúc lớp');
      const hoi = await goi(ID.adminMb, 'POST', kt, {});
      assert(hoi.ma === 409 && lop(id).status === 'active', `lớp còn HV phải hỏi: ${hoi.ma} ${hoi.loi}`);
      let r = await goi(ID.adminMb, 'POST', kt, {}, [hoi.ct.ma]);
      assert(r.ma === 200 && lop(id).status === 'finished' && one('SELECT status s FROM students WHERE id = ?', sid).s === 'finished', `kết thúc: ${r.ma} ${r.loi} ${JSON.stringify(hoi.ct)}`);
      assert(one(`SELECT actor_user_id a FROM audit_logs WHERE action = 'class.finished' AND entity_id = ?`, id)?.a === ID.adminMb, 'nhật ký kết thúc');
      const nut = async (ai: number, l: number) => (await goi(ai, 'GET', '/hoc-vien-lop/luu-tru')).kq.lop.find((x: any) => x.id === l)?.coTheMoLai;
      assert(await nut(ID.adminMb, id) === true && !(await nut(ID.adminCp, id)) && co(ID.adminMb, id).coTheMoLaiLop === true, 'nút Mở lại');
      for (const [vai, ai] of [['Admin CP', ID.adminCp], ['BPXL', ID.bpxl], ['vai kép', ID.kep]] as const) assert((await goi(ai, 'POST', ml, {})).ma === 403 && lop(id).status === 'finished', `${vai} mở lại`);
      r = await goi(ID.adminMb, 'POST', ml, {});
      assert(r.ma === 200 && lop(id).status === 'active', `mở lại: ${r.ma} ${r.loi}`);
      /* Nút Hoàn tác của hộp báo = Mở lại lớp rồi trả các HV vừa Kết thúc học (`XoaKetThucLopPanel`). */
      const tra = { viec: 'hoan-tac-ket-thuc', studentIds: [sid], chiCuaToi: true };
      const tt = () => one('SELECT s.status s, e.status e FROM students s JOIN enrollments e ON e.student_id = s.id WHERE s.id = ? AND e.class_id = ?', sid, id);
      await goi(ID.adminCp, 'POST', '/hang-loat-hoc-vien', tra);
      assert(tt().s === 'finished', 'Admin CP trả HV của lớp MB');
      r = await goi(ID.adminMb, 'POST', '/hang-loat-hoc-vien', tra);
      assert(r.ma === 200 && r.kq.ok.length === 1 && tt().s === 'active' && tt().e === 'active', `Hoàn tác: HV về lớp: ${r.ma} ${JSON.stringify(r.kq)} ${JSON.stringify(tt())}`);
    });

    await checkAsync('D39e-10 · tạo lớp nối từ lớp trước (`previousClassId`): lớp trước phải có thật và ở chi nhánh mình tạo lớp được; ngoài chi nhánh 403, không ghi lớp nào, không đụng lớp kia; Head hai đầu như cũ', async () => {
      const cp = lopTrong(CP), n0 = one('SELECT COUNT(*) n FROM classes').n;
      const tao = (ai: number, prev: unknown) => goi(ai, 'POST', '/classes', lopMoi(MB, { previousClassId: prev, slots: [] }));
      for (const [vai, ai] of [['Admin MB', ID.adminMb], ['Head MB', P.mbManager.userId]] as const) {
        const r = await tao(ai, cp);
        assert(r.ma === 403, `${vai} nối từ lớp CP: ${r.ma} ${r.loi}`);
      }
      for (const sai of [999999, 'abc']) { const r = await tao(ID.adminMb, sai); assert(r.ma === 404, `lớp trước ${sai}: ${r.ma} ${r.loi}`); }
      assert(one('SELECT COUNT(*) n FROM classes').n === n0, 'lần bị chặn vẫn tạo lớp');
      const lo = await goi(ID.adminMb, 'POST', '/classes/bulk', { rows: [lopMoi(MB, { slots: [] }), lopMoi(MB, { previousClassId: cp, slots: [] })] });
      assert(lo.ma === 403 && one('SELECT COUNT(*) n FROM classes').n === n0, `lô có một dòng nối lớp CP: ${lo.ma}`);
      const cu = lopTrong(MB), r = await tao(ID.adminMb, cu);
      assert(r.ma === 200 && one('SELECT previous_class_id x FROM classes WHERE id = ?', r.kq.id).x === cu, `nối từ lớp MB: ${r.ma} ${r.loi}`);
    });

    await checkAsync('D39e-11 · lớp đã kết thúc: Admin đổi chương trình rồi gán lại GV được — phân công hỏi "Mở lại lớp", đồng ý thì mở và lưu; Admin chi nhánh khác 403', async () => {
      const id = lopTrong(MB), u = P.subjectTeacher.userId;
      assert((await goi(ID.adminMb, 'POST', `/classes/${id}/ket-thuc`, {})).ma === 200, 'kết thúc lớp trống');
      const dct = await goi(ID.adminMb, 'PATCH', `/classes/${id}/thong-tin`, { programmeCode: 'FOU' });
      assert(dct.ma === 200 && lop(id).programme_code === 'FOU', `đổi chương trình lớp đã kết thúc: ${dct.ma} ${dct.loi}`);
      const gui = { lop: [{ classId: id, slots: [{ skill: 'reading', userId: u }] }], hieuLuc: { loai: 'hom-nay' } };
      assert((await goi(ID.adminCp, 'POST', '/phan-cong/luu', gui)).ma === 403, 'Admin CP');
      const hoi = await goi(ID.adminMb, 'POST', '/phan-cong/luu', gui);
      assert(hoi.ma === 409 && lop(id).status === 'finished', `phải hỏi: ${hoi.ma} ${hoi.loi}`);
      const r = await goi(ID.adminMb, 'POST', '/phan-cong/luu', gui, [hoi.ct.ma]);
      assert(r.ma === 200 && lop(id).status === 'active', `gán lại: ${r.ma} ${r.loi}`);
      assert(one(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND skill = 'reading' AND status = 'active'`, id)?.u === u, 'GV chưa vào lớp');
    });
/*CA*/
  } finally { may.close(); }
}
