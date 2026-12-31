/**
 * PHÉP KIỂM ĐỢT 65b (N560): ⑩ dừng việc chính Chuyển lớp kèm "Huỷ luôn việc chuyển" · ⑫ số việc ở hộp xoá tài khoản, tin cho Head ·
 * ⑬ HV nào còn trống ô nào ở Báo cáo PH · ⑮ tin cho GV khi Head thêm đợt Báo cáo PH. Mỗi ca chạy trong giao dịch cuộn lại (`thu`).
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot65bTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 65b · Chuyển lớp, tài khoản, Báo cáo PH');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const week: any = await import('../platform/week.ts');
  const ngu: any = await import('../platform/nguCanhRequest.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const perm: any = await import('../permissions.ts');
  const mgmt: any = await import('../worklist/mgmttasks.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const { tuyenCua }: any = await import('../worklist/tuyenChinh.ts');
  const { xoaNho } = ngu;

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const lam = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  const loi = (fn: () => unknown): any => { try { lam(fn); return null; } catch (e) { xoaNho(); return e; } };
  const HEAD = P.mbManager, NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string;
  const W = (n: number) => addDays(T2, 7 * n) as string;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let so = 0;
  const nguoi = (role = 'teacher') => accounts.createAccount(P.admin, { email: `d65b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d65b', fullName: `Thử D65B ${so}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  const lop = (kind: string, bat: string) => intake.createClass(P.admin, { code: `MB ${kind} ${9850 + ++so}`, branchId: MB, kind, isFastTrack: kind === 'FT', route: kind === 'FT' ? 'LT1' : null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
  const gan = (l: number, u: number, skill: string | null) => chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-01-01', 'active', ?)`, u, l, skill, skill ? 0 : 1, NOW);
  const mocTin = () => get('SELECT COALESCE(MAX(id), 0) m FROM notifications').m as number;
  const doi = (id: number, progress: string, o: object = {}) => ngu.voiXacNhan(() => lam(() => mgmt.updateMgmtTask(HEAD, id, { progress, ...o })));

  // ------------------------------------------------------------------ câu 10 · dừng việc chính Chuyển lớp, huỷ luôn quyết định
  /** Lớp nguồn (GVCN, GV Listening), hai lớp đích, ba HV có TVV; hai HV đầu đã ra quyết định "Từ tuần sau". */
  const chuyenLop = () => {
    const [tvv, cn, gvbm] = [nguoi('consultant'), nguoi(), nguoi()], [nguon, dich, khac] = [lop('FOU', W(-7)), lop('BE', W(0)), lop('BE', W(0))];
    gan(nguon, cn, null); gan(nguon, gvbm, 'listening');
    const ss = lam(() => intake.commitIntake(P.admin, { classId: nguon, taoViec: false, rows: [1, 2, 3].map((i) => ({ fullName: `Thu D65B CL${i}`, startWeek: W(-7), email: emailThu(), dob: '2012-01-01' })) })).studentIds as number[];
    chay(`UPDATE students SET consultant_user_id = ? WHERE id IN (${ss.join()})`, tvv);
    const ra = (ids: number[]) => { const r = lam(() => lenh.raLenh(HEAD, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: ids.map((s) => ({ studentId: s, huong: 'len_lop', toClassId: s === ss[1] ? khac : dich, tuan: d.tuanChonDuoc(TODAY)[0] })) })); bang(r.failed ?? [], [], 'ra lệnh'); };
    ra(ss.slice(0, 2));
    const chinh = () => all(`SELECT id, tuyen_khoa AS k, progress AS p, title FROM tasks WHERE tuyen_loai = 'chuyen_lop' AND class_id = ? ORDER BY id`, nguon);
    const mo = (k = chinh().at(-1)!.k) => { xoaNho(); return tuyen.dungTuyen(P.admin, tuyenCua('chuyen_lop', k)).buoc.filter((b: any) => b.viec && b.trangThai === 'dang').map((b: any) => b.khoa).sort() as string[]; };
    const dong = () => JSON.stringify([all('SELECT * FROM lenh_chuyen_lop WHERE lop_nguon_id = ? ORDER BY id', nguon), all('SELECT * FROM viec_bao_ph WHERE lenh_chuyen_id IN (SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ?) ORDER BY id', nguon),
      all(`SELECT v.*, d.mau, d.id AS did FROM viec_nhan_tin v JOIN viec_nhan_tin_dong d ON d.viec_id = v.id WHERE d.lenh_id IN (SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ?) ORDER BY d.id`, nguon)]);
    return { ss, nguon, dich, tvv, cn, gvbm, ra, chinh, mo, dong };
  };
  const huyCho = (id: number) => lam(() => mgmt.mgmtTaskDetail(HEAD, id)).viewer.huyChuyen as number | undefined;
  const ttLenh = (x: any) => all('SELECT trang_thai t FROM lenh_chuyen_lop WHERE lop_nguon_id = ? ORDER BY id', x.nguon).map((r) => r.t);
  check('65b-10a · Dừng việc chính, chọn "Huỷ luôn việc chuyển": quyết định chờ huỷ hết, mọi bước dừng, mỗi người một tin; Hoàn tác, Mở lại trả cả hai; Hoàn tác Mở lại thì huỷ lại', thu(() => {
    const x = chuyenLop(), c = x.chinh()[0], mo0 = x.mo();
    bang(huyCho(c.id), 2, 'số HV ở lựa chọn');
    for (const kieu of [{ nhanh: true }, {}]) {
      const moc = mocTin();
      doi(c.id, 'stopped', { reason: 'Đổi ý', huyChuyen: true });
      bang([x.chinh().map((v) => v.p), x.mo(), ttLenh(x)], [['stopped'], [], ['huy', 'huy']], 'dừng + huỷ');
      const tin = all('SELECT user_id u, COUNT(*) n FROM notifications WHERE id > ? GROUP BY user_id', moc);
      assert(tin.every((r) => r.n === 1) && [x.tvv, x.cn, x.gvbm].every((u) => tin.some((r) => r.u === u)), `tin: ${JSON.stringify(all('SELECT user_id u, title, dedup_key k FROM notifications WHERE id > ?', moc))}`);
      bang(all('SELECT DISTINCT ly_do_huy l FROM lenh_chuyen_lop WHERE lop_nguon_id = ?', x.nguon).map((r) => r.l), ['Đổi ý'], 'lý do huỷ');
      doi(c.id, 'not_started', kieu);
      bang([x.chinh().map((v) => v.p), x.mo(), ttLenh(x)], [['not_started'], mo0, ['cho', 'cho']], `trả cả hai ${JSON.stringify(kieu)}`);
      assert(!get(`SELECT 1 FROM notifications WHERE id > ? AND dedup_key GLOB 'gv:van_hanh:${c.id}:dung:*'`, moc) || !(kieu as any).nhanh, 'Hoàn tác gỡ tin dừng');
    }
    doi(c.id, 'stopped', { reason: 'Đổi ý', nhanh: true });
    bang([x.chinh().map((v) => v.p), ttLenh(x)], [['stopped'], ['huy', 'huy']], 'Hoàn tác "Mở lại"');
  }));
  check('65b-10b · Không chọn thì quyết định còn (N167); Hoàn tác "Mở lại" của lần đó không huỷ gì; quyết định đã chạy, người không huỷ được thì không có lựa chọn', thu(() => {
    const x = chuyenLop(), c = x.chinh()[0];
    doi(c.id, 'stopped', { reason: 'Đổi ý' }); bang(ttLenh(x), ['cho', 'cho'], 'mặc định');
    doi(c.id, 'not_started'); doi(c.id, 'stopped', { reason: 'Đổi ý', nhanh: true }); bang(ttLenh(x), ['cho', 'cho'], 'Hoàn tác Mở lại');
    doi(c.id, 'not_started', { nhanh: true });
    const [l1] = all('SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ? ORDER BY id', x.nguon);
    chay(`UPDATE lenh_chuyen_lop SET trang_thai = 'da_chuyen' WHERE id = ?`, l1.id);
    bang(huyCho(c.id), 1, 'còn một quyết định chờ');
    doi(c.id, 'stopped', { reason: 'Đổi ý', huyChuyen: true }); bang(ttLenh(x), ['da_chuyen', 'huy'], 'quyết định đã chạy giữ');
    doi(c.id, 'not_started', { nhanh: true }); bang(ttLenh(x), ['da_chuyen', 'cho'], 'Hoàn tác');
    chay(`UPDATE lenh_chuyen_lop SET trang_thai = 'da_chuyen' WHERE lop_nguon_id = ?`, x.nguon);
    bang(huyCho(c.id), 0, 'đã chạy hết: không có lựa chọn');
  }));
  check('65b-10c · Quyết định vừa có người đổi, không khôi phục được: Hoàn tác báo lỗi, không đổi nửa chừng; Mở lại sau đó vẫn mở việc', thu(() => {
    const x = chuyenLop(), c = x.chinh()[0];
    doi(c.id, 'stopped', { reason: 'Đổi ý', huyChuyen: true });
    chay(`UPDATE enrollments SET status = 'transferred' WHERE class_id = ? AND student_id = ?`, x.nguon, x.ss[0]);
    let e: any; conn.exec('SAVEPOINT x65'); try { doi(c.id, 'not_started', { nhanh: true }); } catch (y) { e = y; } conn.exec('ROLLBACK TO x65'); xoaNho();
    assert(e?.status === 409 && /không còn học lớp nguồn/.test(e.message), `Hoàn tác: ${e?.message}`);
    doi(c.id, 'not_started');
    bang([x.chinh().at(-1)!.p, ttLenh(x)], ['not_started', ['huy', 'cho']], 'Mở lại: trả quyết định còn hợp lệ');
  }));
  check('65b-10d · Hơn 8 HV trong một lần chuyển: dừng kèm huỷ, Hoàn tác, Mở lại đều chạy cho cả lô', thu(() => {
    const x = chuyenLop(), them = lam(() => intake.commitIntake(P.admin, { classId: x.nguon, taoViec: false, rows: [4, 5, 6, 7, 8, 9, 10, 11].map((i) => ({ fullName: `Thu D65B CL${i}`, startWeek: W(-7), email: emailThu(), dob: '2012-01-01' })) })).studentIds as number[];
    x.ra(them); const c = x.chinh()[0];
    bang([x.chinh().length, huyCho(c.id)], [1, 10], 'mười HV một việc chính');
    for (const kieu of [{ nhanh: true }, {}]) {
      doi(c.id, 'stopped', { reason: 'Đổi ý', huyChuyen: true }); bang([...new Set(ttLenh(x))], ['huy'], 'huỷ hết');
      doi(c.id, 'not_started', kieu); bang([...new Set(ttLenh(x))], ['cho'], `trả hết ${JSON.stringify(kieu)}`);
    }
  }));
  check('65b-10e · CX mở lại việc Head đã dừng kèm huỷ: không trả được quyết định nào thì báo nhờ Head; lần chuyển còn HV đã sang lớp thì mở phần của HV đó, quyết định Head huỷ vẫn huỷ', thu(() => {
    const x = chuyenLop(), c = x.chinh()[0], cx = perm.loadPrincipal(nguoi('cx'));
    doi(c.id, 'stopped', { reason: 'Đổi ý', huyChuyen: true });
    const moLai = () => ngu.voiXacNhan(() => lam(() => mgmt.updateMgmtTask(cx, c.id, { progress: 'not_started' })));
    conn.exec('SAVEPOINT x65e'); const e = loi(moLai); conn.exec('ROLLBACK TO x65e'); xoaNho(); assert(e?.status === 403 && /nhờ Head/.test(e.message), `báo: ${e?.message}`);
    doi(c.id, 'not_started', { nhanh: true });
    chay(`UPDATE lenh_chuyen_lop SET trang_thai = 'da_chuyen' WHERE lop_nguon_id = ? AND student_id = ?`, x.nguon, x.ss[0]);
    doi(c.id, 'stopped', { reason: 'Đổi ý', huyChuyen: true }); moLai();
    bang([x.chinh().at(-1)!.p, ttLenh(x)], ['not_started', ['da_chuyen', 'huy']], 'CX mở lại');
  }));

  // ------------------------------------------------------------------ câu 12 · số việc ở hộp xoá tài khoản, tin cho Head
  const xoa: any = await import('../platform/xoaTaiKhoan.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const { headCua }: any = await import('../worklist/nguoiNhan.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const tay = (u: number, ten: string) => lam(() => mgmt.createMgmtTask(HEAD, { title: ten, branchId: MB, assigneeUserId: u, due: addDays(TODAY, 5) })).id as number;
  const cong = (ds: { so: number }[]) => ds.reduce((n, x) => n + x.so, 0);
  const chuaNguoi = (u: number, cn: number | null) => (lam(() => myWork(loadPrincipal(u), { nguoi: 'tat-ca', branchId: cn })).dong as any[]).filter((x) => d.khopLocNhanh(x, 'chua-nguoi', TODAY));
  const xoaTk = (u: number, o?: object) => ngu.voiXacNhan(() => lam(() => xoa.xoaTaiKhoan(P.admin, u, o)));
  check('65b-12a · Hộp xoá tài khoản: tổng = số việc người đó đang có ở Công việc, mỗi loại ghi sang ai; xem trước không để lại gì; sau khi xoá đúng như đã ghi', thu(() => {
    const moi = nguoi(); tay(moi, 'Thử 65b A'); tay(moi, 'Thử 65b B');
    let coViec = 0;
    for (const u of [P.coreTeacher.userId, P.w1Teacher.userId, moi] as number[]) {
      const viec = lam(() => myWork(loadPrincipal(u))).summary.viec as number;
      const chup = () => JSON.stringify([get('SELECT COUNT(*) n, MAX(id) m FROM audit_logs'), get('SELECT COUNT(*) n, MAX(id) m FROM notifications'), all('SELECT id, assignee_user_id, updated_at FROM tasks'), all('SELECT id, owner_user_id, status FROM sos_cases'), get('SELECT * FROM users WHERE id = ?', u), all('SELECT * FROM teacher_assignments WHERE user_id = ?', u)]);
      const truoc = chup(), x = lam(() => xoa.xemXoaTaiKhoan(P.admin, u)).viec;
      assert(chup() === truoc, `xem trước để lại dữ liệu: ${u}`);
      bang([x.tong, cong(x.loai), x.loai.every((l: any) => cong(l.den) === l.so)], [viec, viec, true], `số việc của ${u}`);
      if (viec) coViec++;
      conn.exec('SAVEPOINT x65');
      const tr = new Set((lam(() => myWork(P.admin, { nguoi: 'tat-ca' })).items as any[]).filter((i) => i.ownerId === null).map((i) => i.key));
      xoaTk(u);
      const sau = lam(() => myWork(P.admin, { nguoi: 'tat-ca' })).items as any[];
      const ghi = x.loai.flatMap((l: any) => l.den.map((g: any) => ({ nhan: l.nhan, ...g })));
      for (const g of ghi.filter((y: any) => !['Chưa có người', 'Head làm thay', 'Chờ người mới', 'Người cùng vai'].includes(y.ai)))
        assert(sau.some((i) => i.owner === g.ai), `${g.nhan} → ${g.ai}: sau khi xoá không có việc nào của người này`);
      assert(ghi.some((y: any) => y.ai === 'Chưa có người') === sau.some((i) => d.khopLocNhanh(i, 'chua-nguoi', TODAY) && !tr.has(i.key)), `việc chưa có người của ${u}: ${JSON.stringify(ghi)}`);
      conn.exec('ROLLBACK TO x65'); xoaNho();
    }
    assert(coViec >= 2, 'dựng: người thử phải có việc');
    const v = lam(() => xoa.xemXoaTaiKhoan(P.admin, moi)).viec;
    bang([v.tong, v.loai.flatMap((l: any) => l.den)], [2, [{ ai: HEAD.fullName, so: 2 }]], 'hai việc giao tay (Đợt 76b: về Head)');
    bang(lam(() => xoa.xemXoaTaiKhoan(P.admin, nguoi())).viec, { tong: 0, loai: [], casePa: [], theoHv: [] }, 'không có việc');
  }));
  check('65b-12b · Xoá xong Head chi nhánh nhận một tin; số trên tin = số việc ở danh sách mở ra; Khôi phục gỡ tin chưa đọc, giữ tin đã đọc; không có việc thì không tin', thu(() => {
    const u = nguoi(), h = headCua(MB) as number; for (const k of ['A', 'B', 'C']) tay(u, `Thử 65b ${k}`);
    const tin = () => all(`SELECT * FROM notifications WHERE kind = 'nghi_chua_nguoi' ORDER BY id`);
    xoaTk(u, { theoLop: true });   // Đợt 76b: chỉ khi chọn theo lớp thì việc Vận hành mới thành chưa có người
    const [n] = tin(), q = new URLSearchParams(String(n?.duong).split('?')[1]);
    bang([tin().length, n?.user_id, n?.cua_ban, q.get('nguoi'), q.get('loc'), q.get('cn')], [1, h, 1, 'tat-ca', 'chua-nguoi', String(MB)], 'tin');
    const ds = chuaNguoi(h, MB);
    assert(n.title.startsWith(`${d.demDongViec(ds).n} việc chưa có người`) && /3 việc/.test(n.body), `${n.title} | ${n.body} | danh sách ${d.demDongViec(ds).n}`);
    assert(['A', 'B', 'C'].every((k) => JSON.stringify(ds).includes(`Thử 65b ${k}`)), 'danh sách có đủ ba việc');
    lam(() => xoa.khoiPhucTaiKhoan(P.admin, u)); bang(tin().length, 0, 'Khôi phục gỡ tin chưa đọc');
    xoaTk(u, { theoLop: true }); chay(`UPDATE notifications SET read_at = ? WHERE kind = 'nghi_chua_nguoi'`, NOW);
    lam(() => xoa.khoiPhucTaiKhoan(P.admin, u)); bang(tin().length, 1, 'giữ tin đã đọc');
    xoaTk(u, { theoLop: true }); bang(tin().map((r) => !r.read_at), [false, true], 'xoá lại sau khi Head đã đọc: có tin mới');
    chay(`DELETE FROM notifications WHERE kind = 'nghi_chua_nguoi'`);
    xoaTk(nguoi()); bang(tin().length, 0, 'không có việc thì không tin');
  }));

  // ------------------------------------------------------------------ câu 13 · HV nào còn trống ô nào ở Báo cáo PH
  const bc: any = await import('../classes/baoCaoPh.ts');
  const dotBc: any = await import('../classes/dotBaoCaoPh.ts');
  /** Lớp BE: GVCN, GV Listening, hai HV; một đợt thêm mở hôm nay. */
  const lopBc = () => {
    const [cn, gv] = [nguoi(), nguoi()], l = lop('BE', W(-4)); gan(l, cn, null); gan(l, gv, 'listening');
    const ss = lam(() => intake.commitIntake(P.admin, { classId: l, taoViec: false, rows: [1, 2].map((i) => ({ fullName: `Thu D65B BC${i}`, startWeek: W(-4), email: emailThu(), dob: '2012-01-01' })) })).studentIds as number[];
    return { l, cn, gv, ss };
  };
  const themDot = (l: number, p: any = HEAD, o: object = {}) => lam(() => dotBc.doiDotBaoCaoPh(p, { viec: 'them', classIds: [l], ten: 'Đợt thử 65b', mo: TODAY, han: addDays(TODAY, 7), ...o })).ma[0].ma as string;
  check('65b-13 · Báo cáo PH: có nhận xét là đủ như cũ; người viết và Head thấy HV nào còn trống ô nào; chưa viết gì thì không kể', thu(() => {
    const x = lopBc(), ma = themDot(x.l), [a, b] = x.ss;
    const luu = (u: number, phan: string, s: number, muc: object, chu: string) => lam(() => bc.luuBaoCaoPh(loadPrincipal(u), x.l, { dot: ma, phan, studentId: s, muc, datSan: [], chu, diemSua: null }));
    const xem = (p: any) => lam(() => bc.trangBaoCaoPh(p, x.l, ma)), em = (p: any, s: number) => xem(p).em.find((e: any) => e.id === s);
    luu(x.gv, 'listening', a, { c1: 'tot', c3: 'kha' }, 'Nghe tốt');
    luu(x.cn, 'chung', a, { i1: 'tot' }, '');
    for (const p of [HEAD, loadPrincipal(x.gv)]) {
      bang([em(p, a).o.listening, em(p, a).o.chung, em(p, a).o.reading], ['du', 'nhap', null], 'cách tính đủ giữ nguyên');
      bang(em(p, a).trong, { chung: ['i2', 'i3', 'ii1', 'ii2', 'ii3', 'ii4', 'chu'], listening: ['c2', 'c4'] }, 'ô còn trống');
      bang(em(p, b).trong, {}, 'HV chưa viết gì');
    }
    const L = d.boPhanBc('BE').find((k: any) => k.khoa === 'listening'), C = d.boPhanBc('BE')[0];
    bang(d.tenOTrong(L, ['c2', 'c4']), ['Nắm bắt các thông tin cụ thể trong bài', 'Nghe hiểu đại ý chung của bài'], 'tên ô');
    bang([d.tenOTrong(L, ['c1', 'c2', 'c3', 'c4']), d.tenOTrong(C, ['chu'])], [['Cả 4 tiêu chí'], ['Nhận xét cho PH']], 'trống hết tiêu chí');
    luu(x.gv, 'listening', a, { c1: 'tot', c2: 'tot', c3: 'kha', c4: 'kha' }, 'Nghe tốt');
    bang(Object.keys(em(HEAD, a).trong), ['chung'], 'điền hết thì hết nhắc');
  }));

  // ------------------------------------------------------------------ câu 15 · Head thêm đợt Báo cáo PH, GV nhận tin
  const tinDot = () => all(`SELECT * FROM notifications WHERE kind = 'bc_ph_moi' ORDER BY user_id`);
  const goi = (o: object, p: any = HEAD) => lam(() => dotBc.doiDotBaoCaoPh(p, o));
  check('65b-15a · Head thêm đợt Báo cáo PH: mỗi GV phải viết một tin (đợt, lớp, hạn), mở đúng phần mình; người thêm tự viết thì không tin; Xoá đợt gỡ tin chưa đọc, Hoàn tác xoá gửi lại', thu(() => {
    const x = lopBc(); gan(x.l, HEAD.userId, 'reading');
    const ma = themDot(x.l), id = Number(ma.slice(5)), ten = get('SELECT code c FROM classes WHERE id = ?', x.l).c;
    bang(tinDot().map((n) => [n.user_id, n.cua_ban, n.han]), [x.cn, x.gv].sort((a, b) => a - b).map((u) => [u, 1, addDays(TODAY, 7)]), 'người nhận');
    for (const n of tinDot()) {
      assert(n.title.includes('Đợt thử 65b') && n.title.includes(ten), n.title);
      const khoa = decodeURIComponent(n.duong.split('viec=')[1]);
      bang(khoa, `bc-ph:${n.user_id}:${x.l}:${ma}`, 'đường mở');
      assert(lam(() => myWork(loadPrincipal(n.user_id))).items.some((i: any) => i.key === khoa), 'có đúng việc đó ở Công việc');
    }
    goi({ viec: 'sua', dotId: id, ten: 'Đợt đổi tên', mo: TODAY, han: addDays(TODAY, 9) });
    assert(tinDot().every((n) => n.title.includes('Đợt đổi tên') && n.han === addDays(TODAY, 9)), 'sửa đợt: tin chưa đọc theo đợt mới');
    goi({ viec: 'xoa', dotIds: [id] }); bang(tinDot().length, 0, 'xoá đợt');
    goi({ viec: 'hoan-xoa', dotIds: [id] }); bang(tinDot().length, 2, 'Hoàn tác xoá');
    chay(`UPDATE notifications SET read_at = ? WHERE kind = 'bc_ph_moi' AND user_id = ?`, NOW, x.gv);
    goi({ viec: 'xoa', dotIds: [id] }); bang(tinDot().map((n) => n.user_id), [x.gv], 'tin đã đọc giữ');
    goi({ viec: 'hoan-xoa', dotIds: [id] }); bang(tinDot().map((n) => [n.user_id, !n.read_at]), [x.cn, x.gv].sort((a, b) => a - b).map((u) => [u, u === x.cn]), 'người đã đọc không bị báo lại');
  }));
  check('65b-15b · Thêm đợt cho nhiều lớp: GV dạy hai lớp vẫn một tin; xoá một lớp thì tin còn lớp kia, xoá hết thì gỡ; đợt chưa tới ngày mở cũng báo, mở ra tab của lớp', thu(() => {
    const x = lopBc(), y = lopBc(); gan(y.l, x.gv, 'reading');
    const r = goi({ viec: 'them', classIds: [x.l, y.l], ten: 'Hai lớp', mo: TODAY, han: addDays(TODAY, 7) });
    const cua = (u: number) => tinDot().filter((n) => n.user_id === u), code = (l: number) => get('SELECT code c FROM classes WHERE id = ?', l).c as string;
    assert([x.gv, x.cn, y.cn, y.gv].every((u) => cua(u).length === 1), JSON.stringify(tinDot().map((n) => [n.user_id, n.title])));
    assert(cua(x.gv)[0].title.includes(code(x.l)) && cua(x.gv)[0].title.includes(code(y.l)) && !cua(y.gv)[0].title.includes(code(x.l)), 'tên lớp');
    goi({ viec: 'xoa', dotIds: [r.dotIds[0]] });
    assert(cua(x.cn).length === 0 && !cua(x.gv)[0].title.includes(code(x.l)) && cua(x.gv)[0].title.includes(code(y.l)), 'xoá một lớp');
    goi({ viec: 'hoan-xoa', dotIds: [r.dotIds[0]] });
    assert(cua(x.gv).length === 1 && [x.l, y.l].every((l) => cua(x.gv)[0].title.includes(code(l))) && cua(x.cn).length === 1, `Hoàn tác xoá một lớp: ${cua(x.gv).map((n) => n.title)}`);
    goi({ viec: 'xoa', dotIds: r.dotIds }); bang(tinDot().length, 0, 'xoá hết');
    const sau = themDot(x.l, HEAD, { mo: addDays(TODAY, 5), han: addDays(TODAY, 12) });
    bang(tinDot().map((n) => [n.user_id, n.duong]), [x.cn, x.gv].sort((a, b) => a - b).map((u) => [u, `/hoc-vien/lop/${x.l}?tab=bao-cao-ph&dot=${encodeURIComponent(sau)}`]), 'đợt sắp mở');
  }));
}
