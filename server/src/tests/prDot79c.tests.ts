/** PHÉP KIỂM ĐỢT 79c — sửa lỗi bấm thử: dán Excel, chuyển người, bàn giao, lịch sử. Mỗi ca cuộn lại; tên trong ca là tên giả. */
import { readFileSync } from 'node:fs';
import { moDomGia } from './domGia.ts';

export async function runPrDot79cTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, classId } = t;
  console.log('\nĐợt 79c · sửa lỗi bấm thử: dán Excel, chuyển người, bàn giao, lịch sử');
  const D: any = await import('../../../shared/domain/danBang.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const json = (x: unknown) => JSON.stringify(x);
  const bang = (co: unknown, can: unknown, ten = '') => assert(json(co) === json(can), `${ten}: có ${json(co)}, cần ${json(can)}`);
  const FT = classId('MB FT 101');

  // ---------------------------------------------------------------- 1 · Dán Excel: ô Họ và tên gộp hai cột
  const o = (...d: string[][]) => d.map((r) => r.join('\t')).join('\r\n') + '\r\n';
  const bc = (luoi: string) => ({ homNay: TODAY, luoi, cot: luoi === 'them' ? D.cotDanThem(false, true) : D.cotDanSua({ lopThuong: false, coMonHoc: true, coTheDoiMon: true, coTheDoiTuan: true, coTheSuaTarget: true, nhapLienHe: true }), tvv: [], mon: null, kyThi: null });
  check('79c-1 · ô Họ và tên gộp hai cột: ghép đủ chữ, vàng để soát; cột sau là số hoặc ngày thì không ghép; hai cột không liền nhau thì không đoán', () => {
    for (const luoi of ['them', 'sua']) {
      const b = bc(luoi), cot = (raw: string[][]) => D.doanCot(raw, true, b).map((c: any) => (c.f ?? '-') + (c.chac ? '' : '?')).join(' ');
      const raw = D.tachBang(o(['Họ và tên', '', 'Target'], ['Người Lạ', 'Thử', '6'], ['Bình', 'Một', '7']));
      bang(cot(raw), 'fullName? fullName? target', luoi);
      const doc = D.docBang(raw, true, ['fullName', 'fullName', 'target'], b);
      bang(doc.map((d: any) => [d[0].v, d[1], d[2].v]), [['Người Lạ Thử', null, '6.0'], ['Bình Một', null, '7.0']], `${luoi}: đọc`);
      bang(D.loiBanDo(['fullName', 'fullName', 'target'], 3, b), null, 'bản đồ cột'); bang(D.loiBanDo(['target', 'target', null], 3, b), 'Hai cột chọn cùng một trường.', 'trường khác vẫn một cột');
      const hv = [{ id: 9, ten: 'Bình Một', dob: null }]; bang(D.khopBang(raw, true, ['fullName', 'fullName', 'target'], b, hv).map((k: any) => k.id), luoi === 'them' ? ['moi', 9] : [null, 9], `${luoi}: ghép theo tên đủ`);
      bang(cot(D.tachBang(o(['Họ và tên', '', 'Target'], ['An Thử', '05/03/2010', '6']))), 'fullName? dob? target', `${luoi}: cột sau là ngày`);
      for (const [s1, s2] of [['Nữ', 'Nam'], ['THPT Mẫu Một', 'THCS Mẫu Hai'], ['Hay nghỉ học', 'Chăm']]) assert(!cot(D.tachBang(o(['Họ và tên', '', 'Target'], ['Trần Thị Mẫu', s1, '6'], ['Lê Văn Mẫu', s2, '7']))).startsWith('fullName? fullName'), `${luoi}: "${s1}" không phải phần sau của tên`);
      bang(cot(D.tachBang(o(['Họ và tên', '', 'Target'], ['Nguyễn', 'Văn Mẫu', '6'], ['Trần', 'Thị Mẫu', '7']))), 'fullName? fullName? target', `${luoi}: cột đầu chỉ có họ`);
      bang(D.doanCot(D.tachBang(o(['Người Lạ', 'Thử', '6'])), false, b, { truoc: ['fullName', 'fullName', 'target'] }).map((c: any) => c.f), ['fullName', 'fullName', 'target'], `${luoi}: nhớ lần dán trước`);
    }
  });
  await checkAsync('79c-2 · bảng dán: tự chọn Họ và tên cho cột liền sau thì ghép, cột đầu giữ nguyên; cột cách xa thì chỉ một cột', async () => {
    const intake: any = await import('../classes/intake.ts'), l = conn.prepare('SELECT id, code, programme_code, branch_id, start_date, route FROM classes WHERE id = ?').get(FT) as any;
    const g = await moDomGia(`export { IntakePanel } from './modules/students/IntakePanel.tsx';`, { nhanh: 50, api: (_m: string, u: string, b: any) => {
      xoaNho();
      if (u === '/ref/classes') return [{ ...l, scoring_mode: 'ielts_band' }];
      if (u === '/intake/preview') return JSON.parse(json(intake.xemTruocNhap(P.admin, b)));
      if (u === '/intake/parse') return JSON.parse(json(intake.parsePaste(b.text, { classId: b.classId, coTieuDe: b.coTieuDe, cot: b.cot })));
      return null;
    } });
    await g.ve('IntakePanel', { defaultClass: { id: FT, code: l.code }, onClose: () => {}, onDone: () => {} }); await g.yen(30);
    const chu = o(['Người Lạ', 'Thử', '6'], ['Bình', 'Một', '7']);
    await g.phat(g.go1('textarea'), 'paste', { clipboardData: { getData: (k: string) => (k === 'text/html' ? '' : chu) } }); await g.yen(60);
    const cot = () => [1, 2, 3].map((j) => g.go1(`select[aria-label="Cột ${j}: dán vào"]`).value), chon = async (j: number, f: string) => { await g.go(g.go1(`select[aria-label="Cột ${j}: dán vào"]`), f); await g.yen(30); };
    await chon(3, 'target'); await chon(1, 'fullName'); await chon(2, 'fullName'); bang(cot(), ['fullName', 'fullName', 'target'], 'chọn cột liền sau');
    assert(g.chu().includes('Người Lạ Thử'), g.chu().slice(0, 600));
    await chon(2, ''); await chon(3, 'fullName'); bang(cot(), ['', '', 'fullName'], 'cột cách xa'); await chon(3, 'target'); await chon(1, 'fullName'); await chon(2, 'fullName');
    await g.bam(/Dán \d+ cột cho/); await g.yen(60);
    bang(g.doc.body.querySelectorAll('input').filter((x: any) => /^Họ và tên dòng/.test(x.getAttribute('aria-label') ?? '')).map((x: any) => x.value), ['Người Lạ Thử', 'Bình Một'], 'lưới');
    await g.het();
  });

  // ---------------------------------------------------------------- 2, 3, 9 · một lần chuyển người: mỗi người một tin, số như hộp; Hoàn tác không để lại tin; hộp nói đúng ai nhận Case
  const X: any = await import('../../../shared/domain/index.ts'), { loadPrincipal }: any = await import('../permissions.ts'), { voiXacNhan }: any = await import('../platform/nguCanhRequest.ts');
  const xoa: any = await import('../platform/xoaTaiKhoan.ts'), chia: any = await import('../platform/chiaNghi.ts'), accounts: any = await import('../platform/accounts.ts'), mgmt: any = await import('../worklist/mgmttasks.ts'), tb: any = await import('../platform/thongBao.ts'), tim: any = await import('../platform/timNguoi.ts'), tin79: any = await import('../platform/tinNghi.ts'), ca: any = await import('../classes/suaCaLop.ts');
  const all = (q: string, ...a: any[]) => conn.prepare(q).all(...a) as any[], one = (q: string, ...a: any[]) => all(q, ...a)[0], chay = (q: string, ...a: any[]) => Number(conn.prepare(q).run(...a).lastInsertRowid);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const nhieuNhat = (sql: string): number[] => all(`${sql} GROUP BY u ORDER BY COUNT(*) DESC, u LIMIT 3`).map((r) => r.u);
  const GV = nhieuNhat(`SELECT ta.user_id AS u FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id AND c.status = 'active' JOIN users x ON x.id = ta.user_id AND x.status = 'active' WHERE ta.status = 'active' AND ta.user_id != ${P.admin.userId}`);
  const TVV = nhieuNhat(`SELECT s.consultant_user_id AS u FROM students s JOIN users x ON x.id = s.consultant_user_id AND x.status = 'active' WHERE s.archived_at IS NULL`);
  const moc = () => one('SELECT COALESCE(MAX(id), 0) m FROM notifications').m as number;
  const tinSau = (m: number, cu: number) => all('SELECT user_id u, title, body, dedup_key k, read_at doc FROM notifications WHERE id > ? AND user_id != ? ORDER BY id', m, cu);
  const xoaTk = (u: number, c: any) => lam(() => voiXacNhan(() => xoa.xoaTaiKhoan(P.admin, u, { chia: c })));
  const tenCua = (u: number) => one('SELECT full_name t FROM users WHERE id = ?', u).t as string;
  const hop = (u: number, cua = 'xoa') => lam(() => chia.xemChuyen(P.admin, u, { cua }));
  const chon = (x: any, u: number | null) => (u === null ? { hv: [], phan: [], viec: null } : X.chiaCua(x, { ...X.CHUA_CHON, tat: u }));
  /** Case sang ai sau khi lưu: đổi chủ hẳn, hoặc đang được mời nhận. */
  const caseSang = (ids: number[]) => { const m: Record<string, number> = {}; for (const r of all(`SELECT u.full_name t FROM sos_cases c LEFT JOIN viec_han_lan h ON h.viec_id = c.id AND h.loai = 'cho_nhan' JOIN users u ON u.id = COALESCE(h.nguoi_moi, c.owner_user_id) WHERE c.id IN (SELECT value FROM json_each(?))`, json(ids))) { const k = / \(đã xoá\)$/.test(r.t) ? 'Head làm thay' : r.t; m[k] = (m[k] ?? 0) + 1; } return Object.entries(m).sort(); };
  for (const [ten, ds] of [['GV', GV], ['TVV', TVV]] as const) for (const [i, cu] of ds.entries()) for (const trong of [false, true]) {
    check(`79c-3 · xoá ${ten} thứ ${i + 1}, ${trong ? 'để trống người nhận' : 'chọn một người thay'}: mỗi người một tin, số trên tin và Case trên hộp đúng như đã ghi; Khôi phục thì không còn tin nào`, thu(() => {
      const x = hop(cu), nguoi = x.lopGv.length ? x.gv[0]?.id : x.tvv[0]?.id, c = chon(x, trong ? null : nguoi ?? null), m = moc(), cs = all(`SELECT id FROM sos_cases WHERE owner_user_id = ? AND status != 'done'`, cu).map((r) => r.id);
      const v = X.tinhViec(x, c), so = X.viecTheoTen(v), soCase = (t: string) => v.casePa.find((d: any) => d.nhan === 'Case')?.den.find((q: any) => q.ai === t)?.so ?? 0;
      xoaTk(cu, c); const tin = tinSau(m, cu), dem = new Map<number, number>(); for (const t of tin) dem.set(t.u, (dem.get(t.u) ?? 0) + 1);
      bang([...dem].filter(([, n]) => n > 1).map(([u, n]) => `${tenCua(u)} ${n}: ${tin.filter((t) => t.u === u).map((t) => t.title).join(' | ')}`), [], 'người có hai tin trở lên');
      bang((v.casePa.find((d: any) => d.nhan === 'Case')?.den ?? []).map((q: any) => [q.ai, q.so]).sort(), caseSang(cs), 'Case trên hộp');
      for (const t of tin.filter((n) => /:gom:/.test(n.k) && /^Bạn nhận việc của/.test(n.title))) {
        const s = (d: string) => Number(new RegExp(`(\\d+) ${d}(?: · |$)`).exec(t.title.split(': ')[1])?.[1] ?? 0), n = tenCua(t.u);
        bang([s('lớp'), s('HV'), s('Case'), s('việc')], [new Set(c.phan.filter((q: any) => q[2] === t.u).map((q: any) => q[0])).size, c.hv.filter((q: any) => q[1] === t.u).length, soCase(n), so.get(n) ?? 0], `số trên tin: ${t.title}`);
        const dong = JSON.parse(t.body).ds; bang(dong.filter((d: any) => c.hv.some(([h]: any) => d.duong === `/hoc-vien/${h}`)).length, s('HV'), 'dòng HV'); assert(dong.length > 1 && dong.every((d: any) => d.ten), json(dong).slice(0, 300));
      }
      lam(() => xoa.khoiPhucTaiKhoan(P.admin, cu)); bang(tinSau(m, cu).map((t) => `${tenCua(t.u)}: ${t.title}`), [], 'tin còn lại sau Khôi phục');
    }));
  }
  check('79c-17 · người nhận chỉ được báo lớp thiếu GV và một tin khác: tiêu đề tin gom vẫn nói lớp nào thiếu GV', thu(() => {
    const cu = GV[0], u = P.admin.userId, x = hop(cu), m = tin79.mocTin(), chen = (k: string, title: string) => chay(`INSERT INTO notifications (user_id, kind, title, dedup_key, created_at) VALUES (?, 'nghi_chua_nguoi', ?, ?, ?)`, u, title, k, new Date().toISOString());
    chen(`nghi-chua-nguoi:${cu}:79`, 'Lớp MẪU 1 thiếu GV'); chen('vh:lap:79c', 'Việc mới · Việc mẫu');
    lam(() => tin79.gomTinChuyen({ ...x, viec: { ds: [], casePa: [], theoHv: [] } }, tin79.CHUA_CHIA, m, 79));
    bang(all(`SELECT title FROM notifications WHERE user_id = ? AND dedup_key = ?`, u, `nguoi_nghi:${cu}:gom:79`).map((r) => r.title), ['Lớp MẪU 1 thiếu GV'], 'tiêu đề');
  }));
  check('79c-4 · Khôi phục khi người nhận đã đọc: mỗi người đọc rồi nhận đúng một tin trả lại, người chưa đọc không có tin', thu(() => {
    const cu = GV[0], x = hop(cu), m = moc(); xoaTk(cu, chon(x, x.gv[0].id));
    const nhan = [...new Set(tinSau(m, cu).filter((t) => /^(nguoi_nghi|phan_cong_moi)/.test(t.k)).map((t) => t.u as number))], doc = nhan.filter((_, i) => i % 2 === 0); assert(nhan.length > 1, 'dựng: một người nhận');
    chay(`UPDATE notifications SET read_at = '2026-12-31T00:00:00Z' WHERE id > ? AND user_id IN (SELECT value FROM json_each(?))`, m, json(doc));
    lam(() => xoa.khoiPhucTaiKhoan(P.admin, cu)); bang(tinSau(m, cu).filter((t) => t.k.startsWith('tra_lai_nguoi_nghi:')).map((t) => t.u).sort(), [...doc].sort(), 'tin trả lại');
    bang(tinSau(m, cu).filter((t) => !doc.includes(t.u)).map((t) => t.title), [], 'người chưa đọc');
  }));
  check('79c-5 · TVV nghỉ có HV và việc giao tay, giao hết cho một TVV: một tin, số việc như hộp, mở ra có từng HV với lớp', thu(() => {
    const cu = TVV[0], cn = one(`SELECT branch_id b FROM user_roles WHERE user_id = ? AND status = 'active' AND branch_id IS NOT NULL`, cu).b;
    for (let i = 0; i < 2; i++) lam(() => mgmt.createMgmtTask(P.admin, { title: `Việc 79c ${i}`, branchId: cn, assigneeUserId: cu, due: TODAY }));
    const x = hop(cu), u = x.tvv[0].id, c = chon(x, u), m = moc(), so = X.viecTheoTen(X.tinhViec(x, c)).get(tenCua(u)); xoaTk(cu, c);
    const t = tinSau(m, cu).filter((n) => n.u === u); bang(t.length, 1, t.map((n) => n.title).join(' | '));
    bang(t[0].title, `Bạn nhận việc của ${x.ten}: ${c.hv.length} HV · ${so} việc`, 'tiêu đề');
    const d = X.dongTinChuong([{ id: 1, loai: 'giao', cua_ban: 1, gop: null, boi: 1, ten_boi: 'Quản Trị', hv: null, kind: 'case_giao', title: t[0].title, body: t[0].body, dedup_key: t[0].k, created_at: '2026-12-31T00:00:00Z', read_at: null, duong: '/cong-viec', danh_dau: 0 }])[0], hang = X.hangTrai(d, TODAY);
    const cau = X.cauDong(d, TODAY, '10:00'); assert(d.traiDuoc && cau.dau.map((q: any) => q.chu).join('') === `Quản Trị giao bạn việc của ${X.tenGon(x.ten)}` && cau.duoi[0].chu === `${c.hv.length} HV · ${so} việc`, json(cau));
    const e = x.lopHv[0].em[0]; bang(hang.filter((h: any) => h.n.duong === `/hoc-vien/${e.id}`).map((h: any) => [h.ten, h.chu]), [[e.ten, x.lopHv[0].code ?? '']], 'dòng HV');
  }));
  check('79c-16 · người nhận chỉ có một tin (việc giao tay): Khôi phục, Hoàn tác gỡ vai vẫn rút, kể cả khi việc mang lúc chuyển lệch vài phần nghìn giây', thu(() => {
    const cu = TVV[0], cn = one(`SELECT branch_id b FROM user_roles WHERE user_id = ? AND status = 'active' AND branch_id IS NOT NULL`, cu).b; lam(() => mgmt.createMgmtTask(P.admin, { title: 'Việc 79c', branchId: cn, assigneeUserId: cu, due: TODAY }));
    const lech = () => chay(`UPDATE audit_logs SET after_json = json_set(after_json, '$.chuyen.ds[0].luc', strftime('%Y-%m-%dT%H:%M:%fZ', json_extract(after_json, '$.chuyen.ds[0].luc'), '+0.002 seconds')) WHERE id = (SELECT MAX(id) FROM audit_logs WHERE action IN ('user.delete', 'user_roles_set'))`), le = (m: number) => tinSau(m, cu).filter((t) => t.k.startsWith('nguoi_nghi:')).length;
    let m = moc(); xoaTk(cu, { hv: [], phan: [], viec: null }); bang(le(m), 1, 'dựng'); lech(); lam(() => xoa.khoiPhucTaiKhoan(P.admin, cu)); bang(le(m), 0, 'Khôi phục');
    m = moc(); const r = lam(() => voiXacNhan(() => accounts.setRoles(P.admin, cu, []))) as any; bang(le(m), 1, 'dựng gỡ vai'); lech(); lam(() => accounts.hoanTacDoiVai(P.admin, cu, r.nhatKyId)); bang(le(m), 0, 'Hoàn tác gỡ vai');
  }));
  check('79c-6 · gỡ hết vai, thay GV nhiều lớp: người nhận một tin; Hoàn tác thì hết tin', thu(() => {
    const cu = GV[0], x = hop(cu, 'gv'), u = x.gv[0].id, c = { ...chon(x, u), viec: null }; let m = moc();
    const kq = lam(() => chia.thayGv(P.admin, cu, { phan: c.phan })); bang(tinSau(m, cu).filter((t) => t.u === u).length, 1, 'thay GV'); lam(() => chia.hoanTacThay(P.admin, cu, kq.nhatKyId)); bang(tinSau(m, cu).filter((t) => t.u === u).map((t) => t.title), [], 'Hoàn tác thay GV');
    m = moc(); const y = lam(() => chia.xemChuyen(P.admin, cu, { cua: 'vai', roles: [] })), r = lam(() => voiXacNhan(() => accounts.setRoles(P.admin, cu, [], { chia: chon(y, u) }))) as any;
    bang(tinSau(m, cu).filter((t) => t.u === u).length, 1, 'gỡ vai'); lam(() => accounts.hoanTacDoiVai(P.admin, cu, r.nhatKyId)); bang(tinSau(m, cu).map((t) => t.title), [], 'Hoàn tác gỡ vai');
  }));

  // ---------------------------------------------------------------- 4 · Lịch sử: Dự kiến thi từ tháng sang ngày
  const cycles: any = await import('../fasttrack/cycles.ts'), ls: any = await import('../students/lichSuSua.ts');
  check('79c-7 · Lịch sử: Dự kiến thi tháng sang ngày ghi "03/2027 → tuần đó", ngày về tháng cũng đủ hai đầu; Sửa cả lớp ghi như vậy', thu(() => {
    const hv = one(`SELECT cy.id, cy.student_id sid FROM learning_cycles cy JOIN enrollments e ON e.student_id = cy.student_id AND e.status = 'active' WHERE e.class_id = ? AND cy.status = 'active' LIMIT 1`, FT), nam = Number(TODAY.slice(0, 4)) + 1;
    lam(() => cycles.updateCycle(P.admin, hv.id, { examDate: `${nam}-03` })); const m = one('SELECT MAX(id) m FROM audit_logs').m;
    lam(() => cycles.updateCycle(P.admin, hv.id, { examDate: `${nam}-03-15` })); chay(`UPDATE audit_logs SET created_at = '2020-01-01T00:00:00Z' WHERE id <= ?`, m);
    const o = (ds: any[]) => ds.filter((x) => x.ten === 'Dự kiến thi').map((x) => [x.cu, /^W\d MAR/.test(x.moi)]);
    bang(o(lam(() => ls.lichSuSua(P.admin, hv.sid, {})).dong[0].truong), [[`03/${nam}`, true]], 'hồ sơ'); bang(o(lam(() => ls.truongSuaCaLop(m, 1e12))), [[`03/${nam}`, true]], 'Sửa cả lớp');
    chay(`UPDATE audit_logs SET created_at = '2020-01-01T00:00:00Z' WHERE id > ?`, m); lam(() => cycles.updateCycle(P.admin, hv.id, { examDate: `${nam}-05` }));
    const v = lam(() => ls.lichSuSua(P.admin, hv.sid, {})).dong[0].truong.find((x: any) => x.ten === 'Dự kiến thi'); bang([/^W\d MAR/.test(v.cu), v.moi], [true, `05/${nam}`], 'ngày về tháng');
  }));

  // ---------------------------------------------------------------- dựng người, lớp, HV riêng cho các ca dưới
  const intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts'), hvSvc: any = await import('../students/students.ts'), lenh: any = await import('../classes/lenhChuyen.ts'), bg: any = await import('../classes/banGiao.ts'), gv: any = await import('../classes/banGiaoGv.ts'), pc: any = await import('../classes/phanCongGv.ts');
  const { addDays }: any = await import('../util.ts'), P2: any = await import('../permissions.ts');
  const NOW = new Date().toISOString(), MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, T2 = week.mondayOf(TODAY) as string, HEAD = P.mbManager;
  let so = 0;
  const nguoi = (role: string, ten = '') => lam(() => accounts.createAccount(P.admin, { email: `d79c.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d79c', fullName: ten || `Người D79C ${so}`, roles: [{ role, branches: ['MB'] }] })).userId as number;
  const lop = (gan: Record<string, number> = {}) => {
    const id = lam(() => intake.createClass(P.admin, { code: `MB D79C-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: T2, startPeriodId: week.ensurePeriod(T2).id })).id as number;
    for (const [k, u] of Object.entries(gan)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    xoaNho(); return id;
  };
  const em = (l: number, tvv: number | null = null) => {
    const ten = `Học viên D79C ${++so}`, bd = addDays(T2, -70);
    const sid = chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D79C-${so}`, ten, ten.toLowerCase(), MB, tvv, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, bd, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(bd).id, bd, NOW);
    xoaNho(); return sid;
  };
  const ma = (fn: () => unknown) => { try { lam(fn); return 200; } catch (e: any) { return e.status; } };

  // ---------------------------------------------------------------- 5 · tin nhận nhiều HV
  check('79c-8 · tin "HV mới về bạn" nhiều HV: mỗi dòng chỉ tên và lớp, bấm mở hồ sơ HV; câu chung chỉ ở dòng đầu', thu(() => {
    const a = nguoi('consultant'), b = nguoi('consultant'), l1 = lop(), l2 = lop(), hv = [em(l1, a), em(l1, a), em(l2, a)];
    lam(() => chia.doiTvv(P.admin, a, { hv: hv.map((s) => [s, b]) }));
    const [d] = X.dongTinChuong(lam(() => tb.thongBaoCua(b)).filter((n: any) => n.loai === 'tvv_moi')), hang = X.hangTrai(d, TODAY), ma2 = (l: number) => one('SELECT code c FROM classes WHERE id = ?', l).c, ten = (s: number) => one('SELECT full_name t FROM students WHERE id = ?', s).t;
    bang(hang.map((h: any) => [h.ten, h.chu, h.duong ?? h.n?.duong]).sort(), hv.map((s, i) => [ten(s), ma2(i < 2 ? l1 : l2), `/hoc-vien/${s}`]).sort(), 'dòng');
  }));

  // ---------------------------------------------------------------- 6 · Hoàn tác đổi TVV gỡ đúng dấu "đã từng phụ trách"
  const dau = (s: number) => all('SELECT user_id u FROM hv_tvv_da_giu WHERE student_id = ? ORDER BY user_id', s).map((r) => r.u), LUI = '2026-01-01T00:00:00.000Z', cu2 = (s: number) => chay('UPDATE hv_tvv_da_giu SET tu_luc = ? WHERE student_id = ?', LUI, s);
  const xem = (u: number, s: number) => P2.can(P2.moXemCaCn(loadPrincipal(u)), X.PERMISSIONS.STUDENT_VIEW, { studentId: s });
  check('79c-9 · Hoàn tác đổi TVV ở hồ sơ, Sửa cả lớp, chuyển hàng loạt: TVV nhận tạm hết xem được hồ sơ; dấu có từ trước và TVV đang giữ vẫn còn; đổi lại sau đó (không phải Hoàn tác) thì giữ dấu', thu(() => {
    const [a, b] = [nguoi('consultant'), nguoi('consultant')], l = lop({ gvcn: nguoi('teacher') }), doi = (s: number, u: number | null) => lam(() => hvSvc.updateStudent(HEAD, s, { consultantUserId: u })), xep = (...u: number[]) => u.sort((p, q) => p - q);
    let s = em(l, a); cu2(s); doi(s, b); chay(`UPDATE user_roles SET branch_id = (SELECT id FROM branches WHERE code = 'CP') WHERE user_id = ?`, b); bang([dau(s), lam(() => xem(b, s))], [xep(a, b), true], 'sau đổi'); doi(s, a); bang([dau(s), lam(() => xem(b, s))], [[a], false], 'hồ sơ'); chay('UPDATE user_roles SET branch_id = ? WHERE user_id = ?', MB, b);
    s = em(l); doi(s, b); doi(s, null); bang(dau(s), [], 'HV chưa có TVV');
    s = em(l, a); doi(s, b); cu2(s); doi(s, a); chay(`UPDATE audit_logs SET created_at = '2026-01-02T00:00:00.000Z' WHERE entity_type = 'student' AND entity_id = ?`, s); doi(s, b); doi(s, a); bang(dau(s), xep(a, b), 'dấu có từ trước');
    s = em(l, a); cu2(s); doi(s, b); chay(`UPDATE audit_logs SET created_at = '2026-01-02T00:00:00.000Z' WHERE entity_type = 'student' AND entity_id = ?`, s); doi(s, a); bang(dau(s), xep(a, b), 'đổi lại, quá hạn Hoàn tác');
    const hai = [em(l, a), em(l, a)], scl = (cu: number, moi: number, hoanTac = false) => { xoaNho(); return lam(() => ca.luuSuaCaLop(HEAD, l, { rows: hai.map((x) => ({ studentId: x, consultantUserId: moi, cu: { consultantUserId: cu } })), hoanTac })); };
    hai.forEach(cu2); scl(a, b); bang(hai.map(dau), [xep(a, b), xep(a, b)], 'Sửa cả lớp'); scl(b, a, true); bang(hai.map(dau), [[a], [a]], 'Sửa cả lớp, Hoàn tác');
    const kq: any = lam(() => chia.doiTvv(P.admin, a, { hv: hai.map((x) => [x, b]) })); bang(hai.map(dau), [xep(a, b), xep(a, b)], 'hàng loạt'); lam(() => chia.hoanTacThay(P.admin, a, kq.nhatKyId)); bang(hai.map(dau), [[a], [a]], 'hàng loạt, Hoàn tác');
    lam(() => xoa.xoaTaiKhoan(P.admin, a, { chia: { hv: hai.map((x) => [x, b]), phan: [], viec: null } })); lam(() => xoa.khoiPhucTaiKhoan(P.admin, a)); bang(hai.map(dau), [[a], [a]], 'xoá tài khoản, Khôi phục');
  }));

  // ---------------------------------------------------------------- 7 · huỷ rồi duyệt lại chuyển lớp
  const raLenh = (tu: number, den: number, ds: number[]) => bang(lam(() => lenh.raLenh(HEAD, { lopNguonId: tu, boiCanh: 'giua-khoa', tuanChung: null, dongs: ds.map((s) => ({ studentId: s, huong: 'chuyen_lop', toClassId: den, tuan: addDays(T2, 14), lyDo: 'Thử' })) })).ok.length, ds.length, 'dựng quyết định');
  const lenhCua = (s: number) => one(`SELECT * FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, s), NX1 = 'Nhận xét thứ nhất, đủ dài.', NX2 = 'Nhận xét thứ hai, đủ dài.';
  const chuCua = (id: number) => all('SELECT mon, noi_dung FROM ban_giao_mon WHERE lenh_id = ? ORDER BY mon', id).map((r) => [r.mon, r.noi_dung]);
  check('79c-10 · huỷ rồi duyệt lại chuyển lớp cùng lớp cũ, lớp mới: chữ bàn giao còn nguyên, chưa xác nhận; lớp mới khác thì phiếu trống; HV khác không dính', thu(() => {
    const [g, b] = [nguoi('teacher'), nguoi('teacher')], G = loadPrincipal(g), B = loadPrincipal(b), A = lop({ gvcn: g, listening: b }), C = lop({ gvcn: nguoi('teacher') }), C2 = lop({ gvcn: nguoi('teacher') }), [s, s2] = [em(A), em(A)];
    raLenh(A, C, [s, s2]); const l1 = lenhCua(s).id; lam(() => bg.ghiMon(B, l1, 'listening', 'Câu Listening.')); lam(() => bg.xacNhanBanGiao(G, l1, NX1)); assert(lenhCua(s).xac_nhan_luc, 'dựng: đã xác nhận');
    lam(() => lenh.huyLenh(HEAD, l1, 'Thử')); raLenh(A, C, [s]); const l2 = lenhCua(s);
    bang([l2.id !== l1, chuCua(l2.id), l2.nhan_xet_chung, l2.xac_nhan_luc], [true, [['listening', 'Câu Listening.']], NX1, null], 'duyệt lại'); bang([chuCua(lenhCua(s2).id), lenhCua(s2).nhan_xet_chung], [[], null], 'HV khác');
    const p = lam(() => bg.phieuBanGiao(G, { lopNguonId: A })).ds.find((e: any) => e.studentId === s); bang([p.nhanXetChung, p.xacNhan, p.mon.find((m: any) => m.ma === 'listening').noiDung], [NX1, null, 'Câu Listening.'], 'phiếu GVCN mở');
    lam(() => bg.luuNhapNhanXet(G, l2.id, NX2)); lam(() => lenh.huyLenh(HEAD, l2.id, 'Thử')); raLenh(A, C, [s]); bang(lenhCua(s).nhan_xet_chung, NX2, 'lần huỷ gần nhất');
    lam(() => lenh.huyLenh(HEAD, lenhCua(s).id, 'Thử')); raLenh(A, C2, [s]); bang([chuCua(lenhCua(s).id), lenhCua(s).nhan_xet_chung], [[], null], 'lớp mới khác');
    lam(() => lenh.huyLenh(HEAD, lenhCua(s).id, 'Thử')); chay(`UPDATE enrollments SET created_at = '2099-01-01T00:00:00Z' WHERE student_id = ?`, s); raLenh(A, C, [s]); bang(lenhCua(s).nhan_xet_chung, null, 'HV vào lại lớp cũ sau lần huỷ');
  }));

  // ---------------------------------------------------------------- 8 · hai người cùng ghi một ô bàn giao
  const khac = (fn: () => unknown) => { try { lam(fn); return null; } catch (e: any) { return [e.status, e.details?.moTa, Array.isArray(e.details?.nhom)]; } };
  check('79c-11 · hai người ghi một ô bàn giao: người sau gửi chữ cũ đang thấy thì 409 kèm bản mới, không đè; chọn Lưu đè thì được; gửi lại đúng chữ đang lưu thì được; câu môn, nhận xét, xác nhận, góp ý Đổi GV, nhận xét chung', thu(() => {
    const [g, b, n] = [nguoi('teacher'), nguoi('teacher'), nguoi('teacher')], G = loadPrincipal(g), B = loadPrincipal(b), A = lop({ gvcn: g, listening: b }), C = lop({ gvcn: nguoi('teacher') }), s = em(A); raLenh(A, C, [s]); const l = lenhCua(s).id;
    const thu5 = (ten: string, ghi: (p: any, c: string, v?: string) => unknown, p1: any, p2: any) => { lam(() => ghi(p1, NX1, '')); bang([khac(() => ghi(p2, NX2, '')), ma(() => ghi(p2, NX1, '')), ma(() => ghi(p2, NX2, NX1)), khac(() => ghi(p1, NX1, NX1))], [[409, NX1, true], 200, 200, [409, NX2, true]], ten); };
    thu5('câu môn', (p, c, v) => bg.ghiMon(p, l, 'listening', c, v), B, G); thu5('nhận xét', (p, c, v) => bg.luuNhapNhanXet(p, l, c, v), G, HEAD);
    bang([khac(() => bg.xacNhanBanGiao(G, l, NX1, NX1)), lenhCua(s).xac_nhan_luc, ma(() => bg.xacNhanBanGiao(G, l, NX1, NX2))], [[409, NX2, true], null, 200], 'xác nhận');
    const L = lop({ gvcn: g, listening: b }), s2 = em(L); lam(() => pc.luuPhanCong(HEAD, { lop: [{ classId: L, slots: [{ userId: n, skill: null, isCore: true }, { userId: n, skill: 'reading', isCore: false }, { userId: b, skill: 'listening', isCore: false }] }] }));
    const id = one('SELECT id FROM ban_giao_gv WHERE class_id = ?', L).id, cot = lam(() => gv.phieuBanGiaoGv(G, id)).cot[0].mon;
    thu5('góp ý', (p, c, v) => gv.ghiGopYGv(p, id, { studentId: s2, mon: cot, noiDung: c, ...(v === undefined ? {} : { vuaLuu: v }) }), G, HEAD); thu5('nhận xét chung', (p, c, v) => gv.ghiNhanXetChungGv(p, id, c, v), G, HEAD);
  }));
  await checkAsync('79c-12 · web, phiếu bàn giao: người khác vừa lưu ô thì chữ đang gõ giữ nguyên, hiện bản kia với hai nút; Đóng, rời ô lần nữa không gửi đè; Lưu đè và Lấy bản mới đúng', async () => {
    conn.exec('BEGIN IMMEDIATE'); let dom: any = null;
    try {
      const [g, b] = [nguoi('teacher'), nguoi('teacher')], G = loadPrincipal(g), A = lop({ gvcn: g, listening: b }), C = lop({ gvcn: nguoi('teacher') }), s = em(A); raLenh(A, C, [s]); const l = lenhCua(s).id; let lan = 0, bgv = 0;
      dom = await moDomGia(`export { BanGiaoPanel } from './modules/classes/BanGiaoPanel.tsx'; export { BanGiaoGvPanel } from './modules/classes/BanGiaoGvPanel.tsx';`, { nhanh: 50, toi: g, api: (m: string, u: string, body: any) => lam(() => {
        if (m === 'GET' && u.startsWith('/lenh-chuyen')) return JSON.parse(json(bg.phieuBanGiao(G, { lopNguonId: A })));
        if (m === 'PUT' && u.endsWith('/nhan-xet-nhap')) { lan++; bg.luuNhapNhanXet(G, l, body.nhanXetChung, body.vuaLuu); return { ok: true }; }
        if (m === 'PUT' && u.endsWith('/ban-giao-mon')) { bg.ghiMon(G, l, body.mon, body.noiDung, body.vuaLuu); return { ok: true }; }
        if (m === 'GET' && u.startsWith('/ban-giao-gv')) return JSON.parse(json(gv.phieuBanGiaoGv(HEAD, bgv)));
        if (m === 'PUT' && u.endsWith('/gop-y')) { gv.ghiGopYGv(HEAD, bgv, body); return { ok: true }; }
        return m === 'GET' ? [] : { ok: true };
      }) });
      await dom.ve('BanGiaoPanel', { classId: A, onClose: () => {}, onDone: () => {} }); await dom.yen(60);
      const o = () => dom.go1('textarea[data-nx]'), roi = async () => { await dom.phat(o(), 'focusout'); await dom.yen(80); }, luu = () => lenhCua(s).nhan_xet_chung, coNut = () => /Lưu đè/.test(dom.chu());
      await dom.go(o(), NX1); lam(() => bg.luuNhapNhanXet(HEAD, l, NX2)); await roi();
      bang([o().value, luu(), coNut(), dom.chu().includes(NX2)], [NX1, NX2, true, true], 'bị chặn'); const daGui = lan; await roi(); bang([lan, luu()], [daGui, NX2], 'rời ô lần nữa');
      await dom.bam(/Lưu đè/); await dom.yen(80); bang([o().value, luu(), coNut()], [NX1, NX1, false], 'Lưu đè');
      await dom.go(o(), 'Chữ gõ tiếp, đủ mười lăm.'); lam(() => bg.luuNhapNhanXet(HEAD, l, NX2)); await roi(); bang([luu(), coNut()], [NX2, true], 'bị chặn lần hai');
      await dom.bam(/Lấy bản mới/); await dom.yen(80); bang([o().value, luu(), coNut()], [NX2, NX2, false], 'Lấy bản mới');
      await dom.go(o(), NX1); await roi(); bang([luu(), coNut()], [NX1, false], 'gõ tiếp sau khi lấy bản mới');
      /* Câu môn (GVCN điền thay) và góp ý ở phiếu Đổi GV: cùng cách. */
      const ca2 = async (ten: string, tim: () => any, ghiKhac: (c: string) => void, dang: () => string | undefined) => {
        const roi2 = async () => { await dom.phat(tim(), 'focusout'); await dom.yen(80); };
        await dom.go(tim(), NX1); ghiKhac(NX2); await roi2(); bang([tim().value, dang(), coNut()], [NX1, NX2, true], ten); await dom.bam(/Lưu đè/); await dom.yen(80); bang([tim().value, dang(), coNut()], [NX1, NX1, false], `${ten}, Lưu đè`);
        await dom.go(tim(), 'Chữ gõ tiếp, đủ dài.'); ghiKhac(NX2); await roi2(); await dom.bam(/Lấy bản mới/); await dom.yen(80); bang([tim().value, dang(), coNut()], [NX2, NX2, false], `${ten}, Lấy bản mới`);
        await dom.go(tim(), 'Chữ gõ sau cùng, đủ dài.'); await roi2(); bang([dang(), coNut()], ['Chữ gõ sau cùng, đủ dài.', false], `${ten}, gõ tiếp`);
      };
      await ca2('câu môn', () => dom.go1(`textarea[id="o-mon-${l}|listening"]`), (c) => lam(() => bg.ghiMon(loadPrincipal(b), l, 'listening', c)), () => chuCua(l)[0]?.[1]);
      const L = lop({ gvcn: g, listening: b }), s2 = em(L), n = nguoi('teacher'); lam(() => pc.luuPhanCong(HEAD, { lop: [{ classId: L, slots: [{ userId: n, skill: null, isCore: true }, { userId: n, skill: 'reading', isCore: false }, { userId: b, skill: 'listening', isCore: false }] }] }));
      bgv = one('SELECT id FROM ban_giao_gv WHERE class_id = ?', L).id; const cot = lam(() => gv.phieuBanGiaoGv(G, bgv)).cot[0].mon; await dom.ve('BanGiaoGvPanel', { id: bgv, onClose: () => {}, onDone: () => {} }); await dom.yen(60);
      await ca2('góp ý', () => dom.doc.body.querySelectorAll('textarea')[0], (c) => lam(() => gv.ghiGopYGv(G, bgv, { studentId: s2, mon: cot, noiDung: c })), () => one('SELECT noi_dung c FROM ban_giao_gv_em WHERE ban_giao_id = ? AND student_id = ? AND mon = ?', bgv, s2, cot)?.c);
    } finally { await dom?.het(); conn.exec('ROLLBACK'); xoaNho(); }
  });

  // ---------------------------------------------------------------- 11 · hồ sơ Chỉ xem
  check('79c-15 · hồ sơ "Chỉ xem" (TVV cũ, GV khác lớp cùng chi nhánh): không vẽ nút "+ Task" ở đầu trang lẫn nút nổi', () => {
    const f = readFileSync(new URL('../../../../web/src/modules/students/StudentDetailPage.tsx', import.meta.url), 'utf8');
    assert(/const nutTask = \([^)]*\) => !data\.viewer\.chiXemCaCn &&/.test(f) && (f.match(/<NutTask /g) ?? []).length === 1, 'mọi nút "+ Task" ở hồ sơ đi qua nutTask, có chặn chiXemCaCn');
  });

  // ---------------------------------------------------------------- 12 · tìm tên: khớp đúng chữ lên trước
  check('79c-13 · ô chọn người: gõ "Hà Thu" thì người khớp đúng chữ đứng trước, không dấu vẫn ra; nhóm vẫn liền nhau; bằng nhau thì giữ thứ tự cũ', () => {
    const ds = ['Bùi Kha Thuận', 'Lê Hà Thuỳ', 'Đỗ Hạ Thu', 'Trần Hà Thu', 'Hà Thu Bình', 'Mai Lan'].map((ten) => ({ ten }));
    const go = (q: string, d: any[] = ds) => X.locNguoiChon(d, q).map((x: any) => x.ten);
    bang(go('Hà Thu'), ['Trần Hà Thu', 'Hà Thu Bình', 'Lê Hà Thuỳ', 'Đỗ Hạ Thu', 'Bùi Kha Thuận'], 'có dấu'); bang(go('ha thu'), ['Đỗ Hạ Thu', 'Trần Hà Thu', 'Hà Thu Bình', 'Lê Hà Thuỳ', 'Bùi Kha Thuận'], 'không dấu'); bang(go('hathu').length, 5, 'viết liền'); bang(go(''), ds.map((x) => x.ten), 'chưa gõ');
    bang(go('Hà Thu', [{ ten: 'Lê Hà Thuỳ', nhom: 'A' }, { ten: 'Trần Hà Thu', nhom: 'B' }, { ten: 'Kha Thu', nhom: 'A' }, { ten: 'Hà Thuỷ', nhom: 'B' }]), ['Trần Hà Thu', 'Hà Thuỷ', 'Lê Hà Thuỳ', 'Kha Thu'], 'nhóm');
  });
  check('79c-14 · máy chủ /ref/nguoi xếp cùng cách', thu(() => {
    const ten = ['Bùi Kha Thuzz', 'Lê Hà Thuzzỳ', 'Trần Hà Thuzz']; ten.forEach((x) => nguoi('teacher', x));
    bang(lam(() => tim.timNguoi(HEAD, { q: 'Hà Thuzz', nhom: 'giao_vien' })).map((x: any) => x.name), [ten[2], ten[1], ten[0]], 'thứ tự');
  }));
}
