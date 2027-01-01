/** PHÉP KIỂM ĐỢT 80a (N596): số ở nút Nhắc việc, hồ sơ HV, "Xem thêm", thanh "Chờ {tên}", tên kết quả xử lý, tin nhận lớp kèm phiếu bàn giao, GVCN lớp đến xem Tuyến. Tên trong ca là tên giả. */
import { moDomGia } from './domGia.ts';

export async function runPrDot80aTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY } = t;
  console.log('\nĐợt 80a · Công việc, Nhắc việc, tuyến, vi phạm');
  const D: any = await import('../../../shared/domain/index.ts');
  const { xoaNho, voiXacNhan }: any = await import('../platform/nguCanhRequest.ts'), { loadPrincipal }: any = await import('../permissions.ts'), { addDays }: any = await import('../util.ts');
  const mw: any = await import('../worklist/mywork.ts'), prof: any = await import('../students/profile.ts');
  const json = (x: unknown) => JSON.stringify(x), bang = (co: unknown, can: unknown, ten = '') => assert(json(co) === json(can), `${ten}: có ${json(co)}, cần ${json(can)}`);
  const all = (q: string, ...a: any[]) => conn.prepare(q).all(...a) as any[], one = (q: string, ...a: any[]) => all(q, ...a)[0], chay = (q: string, ...a: any[]) => Number(conn.prepare(q).run(...a).lastInsertRowid);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const NGAY = '2026-12-30', viec = (key: string, o: any = {}) => ({ key, studentId: 1, studentName: 'HV Mẫu', urgency: 'normal', mine: true, group: 'cause', due: addDays(NGAY, 9), tieuDe: `Việc ${key}`, statusLabel: '', actionLabel: '', href: '', ...o });

  // ---------------------------------------------------------------- câu 1
  check('80a-1 · số ở nút Nhắc việc = số ở menu: quá hạn + còn tối đa 2 ngày; dòng SOS của người khác chỉ tính việc con của mình', () => {
    const ds = [viec('muon', { urgency: 'overdue', due: addDays(NGAY, -3) }), viec('nay', { urgency: 'today', due: NGAY }), viec('mai-kia', { due: addDays(NGAY, 2) }), viec('ba-ngay', { due: addDays(NGAY, 3) }),
      viec('sos_cha:1', { mine: false, urgency: 'overdue', due: addDays(NGAY, -5), con: [viec('con-toi', { due: addDays(NGAY, 1) }), viec('con-ho', { mine: false, urgency: 'overdue' })] })];
    const k = D.chiaNhacViec(ds, NGAY, '09:00');
    bang([k.n, D.demDongViec(D.dongCuaToi(ds), NGAY).canLamNgay], [4, 4], 'số'); bang(k.toi.map((x: any) => x.key), ['con-toi', 'mai-kia', 'ba-ngay'], 'mục Sắp tới giữ nguyên');
  });
  check('80a-2 · dữ liệu demo, mọi người: số ở nút = `summary.canLamNgay` (menu)', () => {
    const lech: string[] = []; let co = 0;
    for (const { id } of all(`SELECT id FROM users WHERE status = 'active' AND deleted_at IS NULL`)) { const w = lam(() => mw.myWork(loadPrincipal(id))), n = D.chiaNhacViec(w.dong, TODAY, '00:00').n; if (n) co++; if (n !== w.summary.canLamNgay) lech.push(`${id}: ${n} / ${w.summary.canLamNgay}`); }
    assert(co > 3, 'dựng: nhiều người có việc'); bang(lech, [], 'lệch');
  });
  const NV = `import { SessionCtx } from './lib/session.tsx'; import { NhacViec } from './modules/platform/NhacViec.tsx';
    export const Nut = ({ duyet, ...p }) => <SessionCtx.Provider value={{ session: { demoDate: '${NGAY}', user: { id: 7 }, nav: { work: true, workApprove: duyet } } }}><NhacViec {...p} tinMoi={undefined} /></SessionCtx.Provider>;`;
  await checkAsync('80a-3 · nút Nhắc việc: số việc và số chờ duyệt đứng riêng, không cộng; đỏ theo phần của mình; không quyền duyệt thì không có số duyệt; không việc gấp vẫn thấy số duyệt', async () => {
    const g = await moDomGia(NV), so = () => g.doc.body.querySelectorAll('.nv-so').map((x: any) => [x.getAttribute('class'), x.textContent]), ten = () => g.doc.body.querySelector('.nv-nut').getAttribute('aria-label');
    const dong = [viec('a', { due: addDays(NGAY, 1) }), viec('b', { urgency: 'today', due: NGAY })], dem = { cho: 5, quaHan: 2, homNay: 1, toi: 1 };
    await g.ve('Nut', { dong, dem, duyet: true }); bang(so(), [['nv-so', '2'], ['nv-so duyet do', '5']], 'hai số'); bang(ten(), 'Nhắc việc, 2 việc, 5 chờ duyệt', 'tên đọc');
    await g.ve('Nut', { dong: [...dong, viec('c', { urgency: 'overdue', due: addDays(NGAY, -1) })], dem: { ...dem, quaHan: 0 }, duyet: true }); bang(so(), [['nv-so do', '3'], ['nv-so duyet', '5']], 'đỏ theo việc'); bang(ten(), 'Nhắc việc, 3 việc, 1 quá hạn, 5 chờ duyệt', 'tên đọc');
    await g.ve('Nut', { dong, dem, duyet: false }); bang(so(), [['nv-so', '2']], 'không duyệt');
    await g.ve('Nut', { dong: [], dem: { ...dem, quaHan: 0 }, duyet: true }); bang(so(), [['nv-so duyet', '5']], 'chỉ có thẻ duyệt'); await g.het();
  });

  // ---------------------------------------------------------------- câu 4
  check('80a-4 · hồ sơ HV tải lại: việc vừa xong trừ ngay, Hoàn tác trả lại, việc mới hoặc dòng chung nhiều HV thì tải bản mới, không đổi gì thì không tải', () => {
    const ban = [viec('x', { studentId: 9 }), viec('sos_cha:2', { studentId: 9, con: [viec('con', { studentId: 9 })] }), viec('bo-sung-ho-so:1:2', { studentId: null })], an = (...k: string[]) => new Set(k);
    const so = (cu: string[], nay: string[], a = an()) => { const r = D.doiViecHoSo(9, cu, nay, ban, a); return [r.xong, r.lai, r.tai]; };
    bang(so(['x', 'con'], ['con']), [['x'], [], false], 'Hoàn thành'); bang(so(['x', 'con'], ['x']), [['con'], [], false], 'việc con'); bang(so([], ['x'], an('x')), [[], ['x'], false], 'Hoàn tác');
    bang(so(['x'], ['x', 'moi']), [[], [], true], 'việc mới'); bang(so(['bo-sung-ho-so:1:2'], []), [[], [], true], 'dòng chung của lớp'); bang(so(['x'], ['x']), [[], [], false], 'không đổi'); bang(so(['la'], []), [[], [], false], 'bản đang giữ đã mới hơn');
  });
  await checkAsync('80a-5 · số ở menu đổi ngay sau khi hồ sơ tải lại; chỉ gọi tải khi máy không tự tính được', async () => {
    const g = await moDomGia(`import { useViecSauLam } from './lib/viecCuaToi.ts'; export { hoSoDoiViec } from './lib/viecCuaToi.ts'; export const So = ({ ban, tai }) => <b>{useViecSauLam(ban, tai).summary?.canLamNgay}</b>;`); let tai = 0;
    const dong = [viec('x', { studentId: 9, urgency: 'overdue' }), viec('y', { studentId: 9, urgency: 'overdue' }), viec('sos_cha:3', { mine: false, studentId: 9, con: [viec('c', { studentId: 9, urgency: 'overdue' }), viec('h', { mine: false, studentId: 9, urgency: 'overdue' })] })], ban = { dong, summary: mw.demSo(dong) }, so = () => Number(g.chu()), doi = async (cu: string[], nay: string[]) => { g.m.hoSoDoiViec(9, cu, nay); await g.yen(); return [so(), tai]; };
    await g.ve('So', { ban, tai: () => { tai++; } }); bang(so(), 3, 'đầu');
    bang(await doi(['x', 'y', 'c'], ['y', 'c']), [2, 0], 'Hoàn thành'); bang(await doi(['y', 'c'], ['x', 'y', 'c']), [3, 0], 'Hoàn tác'); bang(await doi(['x', 'y', 'c'], ['x', 'y', 'c', 'moi']), [3, 1], 'việc mới'); await g.het();
  });
  check('80a-6 · dữ liệu demo: khoá "việc của bạn" ở hồ sơ HV có trong `/my-work` của chính người đó, nên trừ đúng dòng', () => {
    const lech: string[] = []; let n = 0;
    for (const { u } of all(`SELECT ta.user_id AS u FROM teacher_assignments ta JOIN users x ON x.id = ta.user_id AND x.status = 'active' WHERE ta.status = 'active' AND ta.is_core = 1 GROUP BY u ORDER BY COUNT(*) DESC, u LIMIT 4`)) {
      const dong = lam(() => mw.myWork(loadPrincipal(u))).dong as any[], co = new Set(dong.flatMap((d) => [d.key, ...(d.con ?? []).map((c: any) => c.key)]));
      for (const sid of [...new Set(dong.flatMap((d) => [d, ...(d.con ?? [])]).map((d) => d.studentId).filter(Boolean))].slice(0, 6)) for (const v of lam(() => prof.studentProfile(loadPrincipal(u), sid)).dauHoSo.viec.cuaBan) { n++; if (!co.has(v.key)) lech.push(`${u}/${sid} ${v.key}`); }
    }
    assert(n > 10, `dựng: ${n} việc`); bang(lech, [], 'khoá lệch');
  });

  // ---------------------------------------------------------------- câu 7
  await checkAsync('80a-7 · "Xem thêm": lần đầu mở 10 dòng, từ lần hai 50; nút ghi đúng số sẽ mở; Thu gọn rồi mở lại thì như lần đầu', async () => {
    const g = await moDomGia(`export { DanhSachViec } from './modules/congViec/DanhSachViec.tsx';`), items = Array.from({ length: 85 }, (_, i) => viec(`v${i}`, { studentId: 100 + i, classId: 100 + i, classCode: `MB M ${i}`, studentName: `HV ${i}` }));
    await g.ve('DanhSachViec', { muc: [{ key: 'han-tuan-nay', label: 'Tuần này', items }], dem: new Map(), soHien: 10, onOpen() {}, chon: null, xong: new Set(), moTrang: () => false, moCaDong() {}, theoDoi: () => false });
    const dong = () => g.doc.body.querySelectorAll('li.cvA-sub').length, nut = () => g.doc.body.querySelector('.xem-them').textContent, bam = async () => { await g.bam(/Xem thêm|Thu gọn/); return [dong(), nut()]; };
    bang([dong(), nut()], [10, 'Xem thêm 10'], 'đầu'); bang(await bam(), [20, 'Xem thêm 50'], 'lần một'); bang(await bam(), [70, 'Xem thêm 15'], 'lần hai'); bang(await bam(), [85, 'Thu gọn'], 'lần ba'); bang(await bam(), [10, 'Xem thêm 10'], 'thu gọn'); await g.het();
  });

  // ---------------------------------------------------------------- câu 8
  await checkAsync('80a-8 · thanh trong khung SOS: có việc của mình thì "Bạn cần làm" như cũ; không có thì "Chờ {tên}", hạn sớm nhất trước, bấm mở bước; không quyền thì dòng chữ; không ai phải làm thì không có thanh', async () => {
    const g = await moDomGia(`import { ThanhCanLam } from './modules/congViec/ThanhCanLam.tsx'; import { MoViecBuoc } from './modules/yThuc/moViecBuoc.ts'; import { MoCaseTaiCho } from './modules/congViec/KhoiCasePa.tsx';
      export const Thanh = ({ tuyen, mo }) => <MoViecBuoc.Provider value={(v) => () => mo('buoc', v.id)}><MoCaseTaiCho.Provider value={(id) => mo('case', id)}><ThanhCanLam tuyen={tuyen} /></MoCaseTaiCho.Provider></MoViecBuoc.Provider>;`);
    const b = (id: number, o: any = {}) => ({ khoa: `b${id}`, ten: `Bước ${id}`, trangThai: 'dang', nguoi: 'Người Mẫu', laToi: false, han: addDays(NGAY, id), viec: { loai: 'phoi_hop', id }, khongQuyen: false, ...o }), cs = (o: any = {}) => ({ id: 50, kyNang: 'reading', cacPa: [], trangThai: 'cho_mo_ta', tiepMt: null, nguoiGiu: 'GV Mẫu', nguoiGiuId: 8, viecTiep: { han: addDays(NGAY, -4) }, ...o });
    let mo: any[] = []; const ve = async (buoc: any[], cases: any[] = []) => { mo = []; await g.ve('Thanh', { tuyen: { buoc, em: null, cha: { cases } }, mo: (...x: any[]) => mo.push(x) }); return g.doc.body.querySelectorAll('.can-v').map((x: any) => [x.nodeName, x.querySelector('.nh').textContent, x.querySelector('b').textContent]); };
    bang(await ve([b(1), b(2, { laToi: true })]), [['BUTTON', 'Bạn cần làm', 'Bước 2']], 'việc của mình');
    bang(await ve([b(3), b(1, { nguoi: 'TVV Mẫu' }), b(4, { trangThai: 'xong' }), b(5, { trangThai: 'cho' })]), [['BUTTON', 'Chờ TVV Mẫu', 'Bước 1']], 'chờ người khác'); await g.bam(/^Chờ TVV Mẫu/); bang(mo, [['buoc', 1]], 'bấm');
    await g.bam(/Thêm 1 việc/); bang(g.doc.body.querySelectorAll('.nh').map((x: any) => x.textContent), ['Chờ TVV Mẫu', 'Chờ Người Mẫu'], 'xổ ra'); await g.bam('Thu gọn');
    bang(await ve([b(1)], [cs()]), [['BUTTON', 'Chờ GV Mẫu', 'Mô tả Case R']], 'Case trễ trước'); await g.bam(/^Chờ GV Mẫu/); bang(mo, [['case', 50]], 'bấm Case');
    bang(await ve([b(1, { khongQuyen: true })]), [['DIV', 'Chờ Người Mẫu', 'Bước 1']], 'không quyền'); bang(await ve([b(1, { nguoi: 'Chưa có TVV' })]), [['BUTTON', 'Chưa có TVV', 'Bước 1']], 'chưa có TVV');
    bang(await ve([b(1, { nguoi: null }), b(2, { trangThai: 'xong' })], [cs({ trangThai: 'xong' })]), [], 'không ai'); await g.het();
  });

  // ---------------------------------------------------------------- câu 14
  check('80a-9 · kết quả xử lý một tên: dòng việc báo PH và nhãn vi phạm đều "Không nâng bậc VP"; lần nâng bậc vẫn ghi bậc; câu Mô tả giữ "Chỉ nhắc nhở, không report"', () => {
    const KN = D.TEN_KHONG_NANG, v = (customName: string | null) => D.trangThaiViPham({ id: 1, occurredOn: TODAY, reportedOn: TODAY, xuLy: [{ id: 1, kind: customName ? 'other' : 'report_1', status: 'done', performedOn: TODAY, quyetLuc: null, customName }] }, null, { homNay: TODAY, mocLop: null, tamDung: false }).nhan;
    bang([v(KN), v(null)], [`Đã xử lý · ${KN}`, 'Đã xử lý · RP 1.1'], 'nhãn vi phạm');
    const dong = (o: any) => D.tenViecDu(viec('bao-ph:1', { group: 'bao_ph_yt', loaiBaoPh: 'vi_pham', contextLabel: 'Vi phạm · RP 1.1', ...o })).nhat;
    bang([dong({ chiNhac: true }), dong({ contextLabel: `Vi phạm · ${KN}` }), dong({})], [KN, KN, 'RP 1.1'], 'dòng việc');
    assert(/Chỉ nhắc nhở, không report/.test(D.cauBaoPh({ loai: 'vi_pham', khongNang: true }, TODAY, 'TVV')), 'câu Mô tả');
  });

  // ---------------------------------------------------------------- dựng người, lớp, HV riêng (câu 16, 17)
  const accounts: any = await import('../platform/accounts.ts'), intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts'), lenh: any = await import('../classes/lenhChuyen.ts'), pc: any = await import('../classes/phanCongGv.ts'), xoa: any = await import('../platform/xoaTaiKhoan.ts'), tuyen: any = await import('../yThuc/tuyen.ts'), bg: any = await import('../classes/banGiao.ts');
  const NOW = new Date().toISOString(), MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, CN2 = one(`SELECT code FROM branches WHERE code != 'MB' ORDER BY id LIMIT 1`).code as string, T2 = week.mondayOf(TODAY) as string, HEAD = P.mbManager;
  let so = 0;
  const nguoi = (role = 'teacher', cn = 'MB') => lam(() => accounts.createAccount(P.admin, { email: `d80a.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d80a', fullName: `Người D80A ${so}`, roles: [{ role, branches: [cn] }] })).userId as number;
  const gan = (u: number, l: number, mon: string | null = null) => { chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, l, mon, mon ? 0 : 1, NOW); xoaNho(); };
  const lop = (g: number | null = null) => { const id = lam(() => intake.createClass(P.admin, { code: `MB D80A-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: T2, startPeriodId: week.ensurePeriod(T2).id })).id as number; if (g) { gan(g, id); gan(g, id, 'listening'); } return id; };
  const em = (l: number) => {
    const ten = `Học viên D80A ${++so}`, bd = addDays(T2, -70), sid = chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, phone, created_at) VALUES (?,?,?,?, 'active', '0900000080', ?)`, `PISA-D80A-${so}`, ten, ten.toLowerCase(), MB, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, bd, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(bd).id, bd, NOW);
    xoaNho(); return sid;
  };
  const raLenh = (tu: number, ds: [number, number][]) => bang(lam(() => lenh.raLenh(HEAD, { lopNguonId: tu, boiCanh: 'giua-khoa', tuanChung: null, dongs: ds.map(([s, den]) => ({ studentId: s, huong: 'chuyen_lop', toClassId: den, tuan: addDays(T2, 14), lyDo: 'Thử' })) })).ok.length, ds.length, 'dựng quyết định');
  const lenhCua = (s: number) => one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC`, s).id as number;

  // ---------------------------------------------------------------- câu 16
  const PHIEU = / · phải viết 2 phiếu bàn giao, hạn \d\d\/\d\d\/\d\d/, tinCua = (u: number) => all('SELECT title, body FROM notifications WHERE user_id = ? ORDER BY id', u), doiGv = (l: number, u: number) => lam(() => voiXacNhan(() => pc.luuPhanCong(HEAD, { lop: [{ classId: l, slots: [{ userId: u, skill: null, isCore: true }, { userId: u, skill: 'listening', isCore: false }] }] })));
  const xoaTk = (u: number, phan: any[]) => lam(() => voiXacNhan(() => xoa.xoaTaiKhoan(P.admin, u, { chia: { hv: [], phan, viec: null } })));
  const ca = (l: number, u: number) => [[l, 'gvcn', u], [l, 'listening', u]];   // GVCN phải dạy ít nhất một kỹ năng
  const dungNghi = () => { const g = nguoi(), A = lop(g), C = lop(nguoi()); raLenh(A, [[em(A), C], [em(A), C]]); return { g, A }; };
  check('80a-10 · GVCN nghỉ còn phiếu bàn giao chưa viết: tin nhận lớp của GVCN mới ghi số phiếu và hạn, cả khi chỉ có một tin và khi nhiều tin gom lại; lớp không có phiếu thì không ghi; GV bộ môn không ghi', thu(() => {
    const { g, A } = dungNghi(), B = lop(g), [n, n2] = [nguoi(), nguoi()]; gan(g, A, 'reading');
    xoaTk(g, [...ca(A, n), ...ca(B, n2), [A, 'reading', n2]]);
    const t1 = tinCua(n), chu = (x: any) => `${x.title} ${x.body ?? ''}`; bang(t1.length, 1, `một tin: ${t1.map(chu).join(' | ')}`); assert(PHIEU.test(t1[0].title) || /phải viết 2 phiếu bàn giao, hạn \d\d\/\d\d\/\d\d/.test(t1[0].body ?? ''), chu(t1[0]));
    const han = D.ngayNgan(lam(() => bg.viecBanGiao(n, null, A)).find((v: any) => v.loai === 'gvcn').han); assert(chu(t1[0]).includes(`hạn ${han}`), `đúng hạn của việc: ${han}`);
    assert(tinCua(n2).length && !tinCua(n2).some((x) => /phiếu bàn giao/.test(chu(x))), 'người không phải viết phiếu');
  }));
  check('80a-11 · một GVCN mới nhận hai lớp của người nghỉ: tin gom, dòng của lớp có phiếu ghi số phiếu và hạn, dòng lớp kia không', thu(() => {
    const { g, A } = dungNghi(), B = lop(g), n = nguoi(); xoaTk(g, [...ca(A, n), ...ca(B, n)]);
    const ma = (l: number) => one('SELECT code c FROM classes WHERE id = ?', l).c, t1 = tinCua(n); bang(t1.length, 1, 'một tin'); const ds = JSON.parse(t1[0].body).ds, cua = (l: number) => ds.find((x: any) => x.ten === ma(l)).chu;
    bang([/^GVCN, \S+ · phải viết 2 phiếu bàn giao, hạn \d\d\/\d\d\/\d\d$/.test(cua(A)), /^GVCN, \S+$/.test(cua(B))], [true, true], json(ds));
  }));
  check('80a-12 · lớp đang trống GVCN còn phiếu: Head phân công thì tin ghi phiếu; GVCN cũ còn đi dạy thì phiếu vẫn của người cũ (N83), tin không ghi; chuông dịch được', thu(() => {
    const { g, A } = dungNghi(), n = nguoi(); xoaTk(g, []); doiGv(A, n); const x = tinCua(n).find((y) => /^Bạn nhận /.test(y.title)); assert(x && PHIEU.test(x.title), json(tinCua(n)));
    const h = nguoi(), K = lop(h), C = lop(nguoi()), m = nguoi(); raLenh(K, [[em(K), C]]); chay('UPDATE lenh_chuyen_lop SET ngay_ra_lenh = ? WHERE lop_nguon_id = ?', addDays(TODAY, -3), K); doiGv(K, m); assert(tinCua(m).length && !tinCua(m).some((y) => /phiếu/.test(y.title)), json(tinCua(m)));
  }));
  await checkAsync('80a-13 · tiếng Anh: đoạn phiếu bàn giao trong tin nhận lớp có bản dịch', async () => {
    const { EN }: any = await import('../../../shared/i18n/en.ts'); const f = EN['phải viết {n} phiếu bàn giao, hạn {ngay}'];
    bang([f({ n: 1, ngay: '05/01/27' }), f({ n: 2, ngay: '05/01/27' })], ['1 handover note to write, due 05/01/27', '2 handover notes to write, due 05/01/27'], 'dịch');
  });

  // ---------------------------------------------------------------- câu 17
  check('80a-14 · GVCN, GV bộ môn (N600) đang dạy lớp đến xem Tuyến Chuyển lớp bản rút gọn, kể cả lần chuyển sang hai lớp; GVCN, GV bộ môn lớp khác, GVCN và GV bộ môn cũ của lớp đến, GVCN chi nhánh khác: 404; thôi dạy, lệnh huỷ, hết vai: 404', thu(() => {
    const g = nguoi(), A = lop(g), [b, c, mon, khac, cn2] = [nguoi(), nguoi(), nguoi(), nguoi(), nguoi('teacher', CN2)], B = lop(b), C = lop(c), K = lop(khac); gan(mon, B, 'reading'); const [monC, monK, monCu] = [nguoi(), nguoi(), nguoi()]; gan(monC, C, 'writing'); gan(monK, K, 'reading');
    const [s1, s2] = [em(A), em(A)], cu = nguoi(); chay(`INSERT INTO teacher_assignments (user_id, class_id, is_core, effective_from, effective_to, status, created_at) VALUES (?,?,1,'2026-01-01',?,'ended',?)`, cu, B, addDays(TODAY, -1), NOW); chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, effective_to, status, created_at) VALUES (?,?,'listening',0,'2026-01-01',?,'ended',?)`, monCu, B, addDays(TODAY, -1), NOW);
    raLenh(A, [[s1, B], [s2, C]]); lam(() => bg.luuNhapNhanXet(loadPrincipal(g), lenhCua(s1), 'Nhận xét kín của thầy cô, đủ dài.'));
    const k = { loai: 'chuyen_lop_lo', khoa: String(lenhCua(s1)) }, ma = (u: number, f = (p: any) => tuyen.xemTuyen(p, k)) => { try { lam(() => f(loadPrincipal(u))); return 200; } catch (e: any) { return e.status; } };
    /* Việc "GVCN nhận thông tin" mở cùng đường (N566): gỡ người để chỉ còn quyền theo lớp. */
    chay(`UPDATE tasks SET assignee_user_id = NULL WHERE assignee_user_id IN (SELECT value FROM json_each(?))`, json([b, c])); xoaNho();
    bang([b, c, mon, monC].map((u) => ma(u)), [200, 200, 200, 200], 'GVCN, GV bộ môn lớp đến (hai lớp)'); bang([khac, monK, cu, monCu, cn2].map((u) => ma(u)), [404, 404, 404, 404, 404], 'GVCN, GV bộ môn lớp khác, GVCN cũ, GV bộ môn cũ, GVCN chi nhánh khác');
    bang(json(lam(() => tuyen.xemTuyen(loadPrincipal(mon), k))), json(lam(() => tuyen.xemTuyen(loadPrincipal(b), k))), 'GV bộ môn thấy đúng bản của GVCN');
    const r = lam(() => tuyen.xemTuyen(loadPrincipal(b), k)), chu = json(r); assert(r.buoc.length >= 3 && r.buoc.every((x: any) => x.ten && x.trangThai), 'có tên bước, trạng thái');
    for (const x of r.buoc) bang([x.noiDung ?? null, x.chiTiet, x.viec, x.them ?? null, x.coNoiDung], [null, null, null, null, false], `bước ${x.khoa}`);
    const ten = (s: number) => one('SELECT full_name t FROM students WHERE id = ?', s).t; for (const kin of ['Nhận xét kín', '0900000080', 'http', '/hoc-vien/', ten(s1), ten(s2)]) assert(!chu.includes(kin), `lộ "${kin}"`); assert(!r.nguoiIds && !r.khung, 'không trả thêm');
    const buoc = lam(() => tuyen.xemTuyen(HEAD, k)).buoc.find((x: any) => x.viec && x.viec.loai !== 'mgmt').viec;
    for (const u of [b, mon]) bang([ma(u, (p) => tuyen.xemViecQuaTuyen(p, k, buoc.loai, buoc.id)), ma(u, (p) => tuyen.kiemXemTuyen(p, k)), ma(u, (p) => tuyen.kiemDocTuyen(p, k)), ma(u, (p) => tuyen.dungTuyen(p, k))], [404, 404, 404, 404], 'nội dung bước, theo dõi, bình luận, tệp vẫn chặn');
    lam(() => lenh.huyLenh(HEAD, lenhCua(s2), 'Thử')); bang([ma(b), ma(c), ma(mon), ma(monC)], [200, 404, 200, 404], 'lệnh sang lớp mình đã huỷ');
    chay(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE user_id = ? AND class_id = ?`, TODAY, mon, B); bang(ma(mon), 404, 'GV bộ môn thôi dạy lớp đến');
    chay(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE user_id = ? AND class_id = ?`, TODAY, b, B); gan(khac, B); bang([ma(b), ma(khac)], [404, 200], 'đổi GVCN lớp đến: quyền theo người đang phụ trách');
    chay(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`, khac); bang(ma(khac), 404, 'hết vai'); assert(K, '');
  }));
}
