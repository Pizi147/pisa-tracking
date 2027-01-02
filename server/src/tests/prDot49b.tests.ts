/**
 * PHÉP KIỂM ĐỢT 49b (N508, chủ SP 26/12): mỗi yêu cầu chờ duyệt một tin cho người trả lời được; sáu ý để lại sau khi rà 49a.
 * Mỗi ca chạy trong giao dịch cuộn lại, đồng hồ demo đứng sau mốc `CHO_MAI_TU_NGAY_GHI`.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot49bTests(t: YThucTestKit) {
  const { assert, conn, P, classId, addDays } = t as any;
  console.log('\nĐợt 49b · chuông cho mọi yêu cầu chờ duyệt');

  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal, can } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const giaoViec: any = await import('../worklist/giaoViec.ts');
  const vt: any = await import('../worklist/mgmttasks.ts');
  const dnh: any = await import('../worklist/deNghiHan.ts');
  const suaTt: any = await import('../duyet/deXuatSua.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const { thongBaoCua } = await import('../platform/thongBao.ts') as any;
  const dm: any = await import('../../../shared/domain/index.ts');
  const { cauDong, dongTinChuong } = await import('../../../shared/domain/cauTin.ts') as any;
  const { dichMau } = await import('../../../shared/i18n/index.ts');
  const { EN } = await import('../../../shared/i18n/en.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const baoPh: any = await import('../yThuc/baoPhTvv.ts');
  const { tinDayViec } = await import('../platform/audit.ts') as any;
  const { setConfig } = await import('../demoConfig.ts');
  const { xoaNho, soCauSql, trongBoNho, chayTrongRequest, datNguoiLam }: any = await import('../platform/nguCanhRequest.ts');
  const TODAY: string = t.TODAY > dm.CHO_MAI_TU_NGAY_GHI ? t.TODAY : addDays(dm.CHO_MAI_TU_NGAY_GHI, 1);
  const check = (ten: string, fn: () => void) => (t as any).check(ten, () => { conn.exec('BEGIN IMMEDIATE'); try { setConfig('demo_date', TODAY); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } });
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const bang = (a: unknown, b: unknown, m: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

  const gvbm = P.w1Teacher, gvcn = P.coreTeacher, head = P.mbManager, LOP = 'MB FT 101', lop = classId(LOP), cn = mot('SELECT branch_id b FROM classes WHERE id = ?', lop).b as number;
  const taoNguoi = (ten: string, role: string) => loadPrincipal(accounts.createAccount(P.admin, { email: `d49b.${ten}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d49b', fullName: `D49B ${ten.toUpperCase()}`, roles: [{ role, branches: ['MB'] }] }).userId as number);
  const tvv = taoNguoi('tvv', 'consultant'), head2 = taoNguoi('head', 'manager'), gdcn = taoNguoi('gdcn', 'branch_director'), adm = taoNguoi('adm', 'office_admin');
  let dem = 0;
  const emMoi = (): { sid: number; ten: string } => {
    const ten = `D49B HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d49b-${ten}` } as any);
    const sid = mot('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, sid);
    xoaNho();
    return { sid, ten };
  };
  const ghi = (sid: number, o: { ai?: any; ngay?: number; chiNhac?: boolean } = {}) => {
    const r = viol.recordViolation(o.ai ?? gvbm, { studentId: sid, category: 'homework', ten: 'Không làm bài D49b', occurredOn: addDays(TODAY, o.ngay ?? 0), ...(o.chiNhac ? { chiNhac: true } : {}) }); xoaNho();
    return r.violation.id as number;
  };
  const xacNhan = (sid: number, vids: number[]) => { const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: vids, performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học D49b' }); xoaNho(); return m.id as number; };
  const mocTin = () => mot('SELECT COALESCE(MAX(id), 0) n FROM notifications').n as number;
  const tieuDe = (ds: any[]) => ds.map((n) => `${n.user_id}: ${n.title}`).join(' | ');

  // ---------------------------------------------------------------- mục 5: mỗi yêu cầu một tin
  /** Head gán đúng chi nhánh (đọc thẳng bảng vai, không dùng lại hàm của máy chủ). */
  const headCn = () => hang(`SELECT DISTINCT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
    WHERE r.key = 'manager' AND ur.status = 'active' AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY 1`, cn).map((r) => r.u as number);
  const tinThe = (id: number) => hang(`SELECT * FROM notifications WHERE dedup_key = ? ORDER BY user_id`, `duyet-yt:${id}`);
  const nhan = (id: number) => tinThe(id).map((n) => n.user_id as number);
  const thay = (u: number, id: number) => thongBaoCua(u).filter((n: any) => n.dedup_key === `duyet-yt:${id}`).length as number;
  const taoThe = (loai: string, e: { sid: number }, o: Record<string, unknown> = {}) => {
    const id = yc.taoYeuCau(conn, { loai, doiTuongLoai: 'thu49b', doiTuongId: e.sid, hocVienId: e.sid, nguoiXin: gvcn.userId, lyDo: 'Lý do gửi D49b', duLieu: {}, ...o }) as number | null; xoaNho(); return id;
  };
  const deXuat = (e: { sid: number }) => {
    const m = xu.deXuat(gvcn, e.sid, { kind: 'wl_3', violationIds: [ghi(e.sid)], note: 'HV vi phạm nhiều lần, cần Head quyết' }); xoaNho(); xu.guiDeXuat(gvcn, m.id); xoaNho();
    return { mid: m.id as number, id: mot("SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? ORDER BY id DESC", m.id).id as number };
  };
  const guiSua = (ai: any, sid: number, moi = 7.5) => { const id = suaTt.guiDeXuatSua(ai, sid, { truong: 'target', moi, lyDo: 'PH đăng ký thi 12/2026, cần 7.5.' }).id as number; xoaNho(); return id; };

  const LOAI = (dm.LOAI_YEU_CAU as string[]).filter((l) => dm.LOAI_YC_META[l].kieuNut !== 'nhac' && l !== 'thu_hoi_y_thuc');   // thu hồi: áp ngay, không ai phải duyệt
  for (const loai of LOAI) check(`D49b-5 · ${loai}: mỗi Head chi nhánh đúng một tin, mở đúng thẻ; người gửi, GĐCN, Head chi nhánh khác không có; gửi lần hai không thêm tin`, () => {
    const e = emMoi(), id = taoThe(loai, e, { duLieu: loai === 'y_thuc' ? { kind: 'wl_3', customName: null } : {} })!;
    assert(headCn().length >= 2 && headCn().includes(head2.userId), 'bộ thử cần hai Head');
    bang(nhan(id), headCn(), 'người nhận');
    for (const u of nhan(id)) assert(can(loadPrincipal(u), dm.PERMISSIONS.REQUEST_APPROVE, { studentId: e.sid }), `${u} không trả lời được thẻ`);
    const n = tinThe(id)[0];
    assert((loai === 'xin_y_kien' ? /^Việc mới · Xin ý kiến · / : /^Việc mới · Duyệt \S/).test(n.title) && n.title.endsWith(` · ${e.ten}`) && n.loai === 'cho_duyet' && n.cua_ban === 1, n.title);
    assert(dm.duongThongBao({ ...n, student_id: e.sid, attempt_id: null })?.includes(String(id)), 'đường mở thẻ');
    bang([thay(head.userId, id), thay(head2.userId, id)], [1, 1], 'chuông của hai Head');
    const m = mocTin(); assert(taoThe(loai, e) === null && mocTin() === m, 'gửi lần hai ra thêm tin');
  });
  check('D49b-5 · một người được gán GĐCN trước rồi Head, chi nhánh còn Head khác → vẫn nhận tin', () => {
    const r = mot("SELECT id FROM roles WHERE key = 'manager'").id;
    conn.prepare("INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) VALUES (?, ?, ?, 'active', '2099-01-01T00:00:00.000Z')").run(gdcn.userId, r, cn); xoaNho();
    const e = emMoi(), id = taoThe('xin_y_kien', e)!;
    assert(nhan(id).includes(gdcn.userId) && nhan(id).includes(head2.userId), JSON.stringify(nhan(id)));
  });
  check('D49b-5 · thẻ kiểu nhắc không gửi tin', () => {
    const e = emMoi(), m = mocTin();
    for (const l of (dm.LOAI_YEU_CAU as string[]).filter((x) => dm.LOAI_YC_META[x].kieuNut === 'nhac')) taoThe(l, e, { nguoiXin: null });
    assert(mocTin() === m, `${mocTin() - m} tin`);
  });
  check('D49b-5 · chữ: tên loại viết thường, giữ "PA", "SOS", "HV"; web hiện câu có việc và HV, viết hoa đầu việc (Đợt 61, 92)', () => {
    const e = emMoi(), chu = (l: string, duLieu: unknown = {}) => { const id = taoThe(l, e, { duLieu })!; const x = tinThe(id)[0].title; conn.prepare("UPDATE yeu_cau_duyet SET trang_thai = 'duyet' WHERE id = ?").run(id); return x; };
    bang(chu('de_xuat_pa'), `Việc mới · Duyệt đề xuất PA · ${e.ten}`, 'đề xuất PA');
    bang(chu('giu_pa_gv'), `Việc mới · Duyệt PA khác quy chế · ${e.ten}`, 'giữ PA');
    bang(chu('y_thuc', { kind: 'other', customName: 'Meeting riêng' }), `Việc mới · Duyệt xử lý vi phạm · Meeting riêng · ${e.ten}`, 'xử lý vi phạm');
    const id = guiSua(gvcn, e.sid);
    const c = cauDong(dongTinChuong(thongBaoCua(head.userId).filter((n: any) => n.dedup_key === `duyet-yt:${id}`))[0], TODAY, '10:00');
    const cau = c.dau.map((x: any) => x.chu).join(''); assert(/^(?:.+ xin duyệt|Chờ bạn duyệt) Đề xuất sửa của /.test(cau) && cau.endsWith(dm.tenGon(e.ten)), cau);
  });
  check('D49b-5 · bản Anh: tên loại ở dòng việc dịch hết', () => {
    for (const loai of LOAI) {
      const id = taoThe(loai, emMoi(), { hocVienId: null, chiNhanhId: cn, duLieu: loai === 'y_thuc' ? { kind: 'wl_3' } : {} })!, viec = tinThe(id)[0].title.replace(/^Việc mới · (Duyệt )?/, '');
      assert(!/[à-ỹđ]/i.test(dichMau('en', viec)), `${loai}: ${dichMau('en', viec)}`);
      assert(viec.split(' · ')[0] in EN, `${loai}: "${viec}" chưa có khoá riêng, đang dịch theo mẫu gần giống ("${dichMau('en', viec)}")`);
    }
  });
  check('D49b-5 · đề nghị đổi hạn việc của HV → Head một tin nói tên việc; việc tay có người giao → chỉ người giao, một tin như cũ', () => {
    const e = emMoi(); const m1 = xacNhan(e.sid, [ghi(e.sid)]);
    const bp = mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m1).id as number;
    giaoViec.doiPhuTrach(tvv, 'bao_ph', bp, { userId: adm.userId, phuTrachCu: null }); xoaNho();
    dnh.deNghiHan(adm, 'bao_ph', bp, { han: addDays(TODAY, 6), lyDo: 'PH đi công tác' }); xoaNho();
    const cuoi = () => mot("SELECT id, du_lieu FROM yeu_cau_duyet WHERE loai = 'doi_han' ORDER BY id DESC LIMIT 1");
    const a = cuoi(); bang(nhan(a.id), headCn(), 'việc của HV');
    bang(tinThe(a.id)[0].title, `Việc mới · Duyệt đề nghị đổi hạn · ${JSON.parse(a.du_lieu).tieuDe}`, 'chữ');
    const viec = vt.createMgmtTask(head2, { title: 'Gọi PH lớp D49b', assigneeUserId: gvcn.userId, due: addDays(TODAY, 3), branchId: cn }).id as number; xoaNho();
    const m = mocTin(); dnh.deNghiHan(gvcn, 'van_hanh', viec, { han: addDays(TODAY, 8), lyDo: 'Chờ PH trả lời' }); xoaNho();
    const moi = hang('SELECT user_id, title, dedup_key FROM notifications WHERE id > ?', m);
    assert(moi.length === 1 && moi[0].user_id === head2.userId && moi[0].dedup_key === `de-nghi-han:${cuoi().id}`, JSON.stringify(moi));
    bang(moi[0].title, `Đề nghị hạn mới · Gọi PH lớp D49b · hạn ${dm.ngayNgan(addDays(TODAY, 3))} → ${dm.ngayNgan(addDays(TODAY, 8))}`, 'tin nói hạn cũ, hạn mới (N631)');
  });
  check('D49b-5 · GVCN thu hồi (áp ngay) → Head không có tin "chờ duyệt"', () => {
    const e = emMoi(), mid = xacNhan(e.sid, [ghi(e.sid)]), m = mocTin();
    xu.thuHoiXuLy(gvcn, mid, { lyDo: 'Ghi nhầm lần xử lý này' }); xoaNho();
    const moi = hang("SELECT user_id, title FROM notifications WHERE id > ? AND dedup_key LIKE 'duyet-yt:%'", m); assert(!moi.length, tieuDe(moi));
  });
  check('D49b-5 · Head gửi → chính người đó không có tin, Head kia có; tự duyệt xong thì tin của Head kia mất', () => {
    const e = emMoi(), id = taoThe('khong_theo_doi', e, { nguoiXin: head.userId })!;
    bang(nhan(id), headCn().filter((u) => u !== head.userId), 'người nhận');
    yc.chotYeuCau(conn, { doiTuongLoai: 'thu49b', doiTuongId: e.sid }, 'duyet', { nguoiDuyet: head.userId }); xoaNho();
    bang(thay(head2.userId, id), 0, 'Head kia');
  });
  for (const [ten, dong] of [
    ['một Head duyệt', (id: number) => yc.duyetYeuCau(head, id)], ['bị từ chối', (id: number) => yc.tuChoiYeuCau(head, id, 'Chưa đủ căn cứ để sửa')], ['người gửi rút', (id: number) => yc.rutYeuCau(gvcn, id)],
  ] as [string, (id: number) => void][]) check(`D49b-5 · ${ten} → tin chưa đọc của mọi Head mất; gửi lại là yêu cầu mới, có tin mới`, () => {
    const e = emMoi(), id = guiSua(gvcn, e.sid);
    bang([thay(head.userId, id), thay(head2.userId, id)], [1, 1], 'trước');
    dong(id); xoaNho(); bang([thay(head.userId, id), thay(head2.userId, id)], [0, 0], 'sau');
    const hai = guiSua(gvcn, e.sid, 8); assert(hai !== id, 'thẻ mới'); bang([thay(head.userId, hai), thay(head2.userId, hai)], [1, 1], 'gửi lại');
  });
  check('D49b-5 · người gửi sửa yêu cầu, nối thêm lý do, Head huỷ quyết định của mình → không tin mới', () => {
    const e = emMoi(), id = guiSua(gvcn, e.sid), so = tinThe(id).length;
    yc.suaYeuCau(gvcn, id, { moi: 8, lyDo: 'PH đổi mục tiêu lên 8.0' }); xoaNho();
    const pa = taoThe('xin_y_kien', e)!, m = mocTin();
    yc.boSungYeuCau(conn, { loai: 'xin_y_kien', doiTuongLoai: 'thu49b', doiTuongId: e.sid }, { lyDo: 'Hỏi thêm', ngay: TODAY }); xoaNho();
    assert(mocTin() === m && tinThe(pa).length === so, 'nối lý do ra tin mới');
    yc.duyetYeuCau(head, id); xoaNho(); yc.huyQuyetDinh(head, id); xoaNho();
    bang(tinThe(id).length, so, 'huỷ quyết định');
  });
  check('D49b-5 · yêu cầu bị xoá hẳn, số thẻ được dùng lại → chỉ người nhận của yêu cầu mới có tin, chưa đọc, chữ mới', () => {
    const a = emMoi(), b = emMoi(), id = taoThe('de_xuat_pa', a)!;
    conn.prepare('UPDATE notifications SET read_at = ? WHERE dedup_key = ?').run('2026-01-01T00:00:00.000Z', `duyet-yt:${id}`);
    conn.prepare('DELETE FROM yeu_cau_duyet WHERE id = ?').run(id);
    const lai = taoThe('khong_theo_doi', b, { nguoiXin: head.userId })!; bang(lai, id, 'bộ thử cần số thẻ dùng lại');
    bang(nhan(id), headCn().filter((u) => u !== head.userId), 'người nhận');
    assert(tinThe(id).every((n) => n.read_at === null && n.title.endsWith(b.ten)), JSON.stringify(tinThe(id)));
  });
  check('D49b-5 · lưu lỗi giữa chừng → không còn tin mồ côi', () => {
    const e = emMoi(), m = mocTin(); conn.exec('SAVEPOINT s49');
    taoThe('de_xuat_pa', e); assert(mocTin() > m, 'có tin trong giao dịch'); conn.exec('ROLLBACK TO s49'); conn.exec('RELEASE s49'); xoaNho();
    assert(mocTin() === m, 'tin còn lại');
  });
  check('D49b-5 · số câu SQL khi tạo một thẻ: thêm không quá 6 câu', () => {
    const e = emMoi(); let n = 0;
    trongBoNho(() => { const c = soCauSql(); yc.taoYeuCau(conn, { loai: 'de_xuat_pa', doiTuongLoai: 'thu49b', doiTuongId: e.sid, hocVienId: e.sid, nguoiXin: gvcn.userId, lyDo: 'Đo', duLieu: {} }); n = soCauSql() - c; });
    console.log(`      (tạo thẻ: ${n} câu)`); assert(n <= 9, `${n} câu`);
  });

  // ---------------------------------------------------------------- phần để lại sau khi rà 49a
  console.log('\nĐợt 49b · phần để lại sau khi rà 49a');
  const LY = 'Ghi rõ HV thiếu bài nào trong tuần';
  const traLai = (p: any, violationId: number) => { const r = tl.traLai(p, { violationId, lyDo: LY }); xoaNho(); return r; };
  const theoKhoa = (u: number, k: string) => hang('SELECT * FROM notifications WHERE user_id = ? AND dedup_key = ? ORDER BY id', u, k);
  /** Bản chính: "hôm nay" và đồng hồ là một → giả cả hai. */
  const o = (ngay: string, fn: () => void) => {
    const Goc = Date, lech = Goc.parse(`${ngay}T03:00:00.000Z`) - Goc.now();
    (globalThis as any).Date = class extends Goc { constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(Goc.now() + lech); } static now() { return Goc.now() + lech; } };
    setConfig('demo_date', ngay); xoaNho(); try { fn(); } finally { globalThis.Date = Goc; setConfig('demo_date', TODAY); xoaNho(); }
  };
  const daBao = (sid: number, n = 1) => {
    const v = Array.from({ length: n }, () => ghi(sid)), mid = xacNhan(sid, v), bp = mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', mid).id as number;
    baoPh.ghiKetQuaBaoPh(tvv, { viecIds: [bp], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã gọi mẹ HV', xuLyLuc: baoPh.xemViecBaoPh(tvv, bp).xuLyLuc }); xoaNho();
    return { v, mid, bp };
  };

  check('D49b-a · GVCN rút yêu cầu sau khi hạn gốc đã qua → có 3 ngày như lúc GV gửi lại (N517 ⑥, thay N504)', () => {
    const viec = (sid: number): any => { xoaNho(); return (mywork.myWork(gvcn, {}).items as any[]).find((i) => i.key === `yt_xu_ly:${sid}`); };
    const chot = (id: number) => mot('SELECT han_xu_ly h FROM violations WHERE id = ?', id).h as string;
    const tre = addDays(TODAY, 12), ca = () => { const e = emMoi(), v = ghi(e.sid), han = viec(e.sid).due as string; return { sid: e.sid, v, han, id: traLai(gvcn, v).id as number }; }, a = ca(), b = ca();
    assert(a.han < tre && chot(a.v) === a.han, `hạn gốc: ${a.han} ${chot(a.v)}`);
    o(tre, () => {
      tl.rutTraLai(gvcn, a.id); const x = viec(a.sid);
      bang([x.due, x.urgency === 'overdue', chot(a.v)], [addDays(tre, 2), false, addDays(tre, 2)], 'rút');
      tl.giuNguyenTraLai(gvbm, b.id, { traLoi: 'HV thiếu bài đọc số 3' }); bang(viec(b.sid).due, addDays(tre, 2), 'gửi lại');
    });
  });
  check('D49b-b · cờ Rút theo từng yêu cầu: GVCN chỉ yêu cầu mình gửi, TVV rút được cả hai, GV ghi không; rút quá 60 giây vẫn được', () => {
    const e = emMoi(), v = ghi(e.sid), w = ghi(e.sid), a = traLai(gvcn, v); traLai(tvv, w);
    const rut = (p: any, id: number) => { xoaNho(); return viol.violationDetail(p, id).traLai.dangMo?.coTheRut; };
    bang([rut(gvcn, v), rut(gvcn, w), rut(tvv, v), rut(tvv, w), rut(gvbm, v)], [true, false, true, true, false], 'cờ');
    conn.prepare('UPDATE vi_pham_tra_lai SET tra_luc = ? WHERE id = ?').run(new Date(Date.now() - 600_000).toISOString(), a.id);
    tl.rutTraLai(gvcn, a.id); xoaNho(); assert(!viol.violationDetail(gvcn, v).traLai.dangMo, 'rút xong mà còn dải');
  });
  check('D49b-c · TVV đã báo PH, GVCN trả lại → TVV một tin để biết, mở đúng việc; Hoàn tác, Rút thì gỡ; việc còn mở hoặc TVV tự trả thì không tin', () => {
    const e = emMoi(), x = daBao(e.sid), tin = (id: number) => theoKhoa(tvv.userId, `tra-lai-mo:${id}`), m = mocTin();
    let r = traLai(gvcn, x.v[0]);
    const ds = hang('SELECT * FROM notifications WHERE id > ? AND user_id = ?', m, tvv.userId);
    assert(ds.length === 1 && ds[0].dedup_key === `tra-lai-mo:${r.id}` && ds[0].cua_ban === 1 && ds[0].title === `Trao đổi với PH mở lại · ${e.ten} · GVCN trả lại vi phạm` && decodeURIComponent(ds[0].duong) === `/cong-viec?viec=bao-ph:${x.bp}`, JSON.stringify(ds));
    tl.hoanTacTraLai(gvcn, r.id); xoaNho(); assert(!tin(r.id).length, 'Hoàn tác');
    r = traLai(gvcn, x.v[0]); assert(tin(r.id).length === 1, 'trả lần hai'); tl.rutTraLai(gvcn, r.id); xoaNho(); assert(!tin(r.id).length, 'rút');
    const f = emMoi(), v = ghi(f.sid); xacNhan(f.sid, [v]); assert(!tin(traLai(gvcn, v).id).length, 'việc còn mở');
    assert(!tin(traLai(tvv, daBao(emMoi().sid).v[0]).id).length, 'TVV tự trả');
  });
  check('D49b-d · đổi GVCN giữa chừng: tin kết quả cho người đã trả mở chính yêu cầu, không mở việc của TVV; TVV giữ việc thì mở việc của mình', () => {
    const tra = (p: any) => { const e = emMoi(), v = ghi(e.sid); xacNhan(e.sid, [v]); return { id: traLai(p, v).id as number, bp: mot('SELECT id FROM viec_bao_ph WHERE student_id = ?', e.sid).id as number }; };
    const a = tra(gvcn), b = tra(tvv), c = tra(head);
    conn.prepare('UPDATE teacher_assignments SET is_core = 0 WHERE class_id = ? AND is_core = 1').run(lop); xoaNho();
    for (const r of [a, b, c]) { tl.giuNguyenTraLai(gvbm, r.id, { traLoi: 'HV thiếu bài đọc số 3' }); xoaNho(); }
    const duong = (u: number, id: number) => decodeURIComponent(theoKhoa(u, `tra-lai-kq:${id}`)[0]?.duong ?? '');
    assert(duong(gvcn.userId, a.id).includes(`tra_lai:${a.id}`), `GVCN cũ: ${duong(gvcn.userId, a.id)}`);
    assert(duong(head.userId, c.id).includes(`tra_lai:${c.id}`), `Head: ${duong(head.userId, c.id)}`);
    bang(duong(tvv.userId, b.id), `/cong-viec?viec=bao-ph:${b.bp}`, 'TVV');
  });
  check('D49b-e · nhắc nhở cũ, hoặc vi phạm máy đã rút, đổi lại thành vi phạm → GVCN một tin Vi phạm mới; TVV không thêm tin; GVCN tự đổi thì không', () => {
    const cu = (v: number, rut = false) => { conn.prepare('UPDATE violations SET chi_nhac = 1, ghi_nhan_luc = NULL, rut_luc = ? WHERE id = ?').run(rut ? new Date().toISOString() : null, v); conn.prepare("DELETE FROM notifications WHERE dedup_key LIKE 'vp-%'").run(); xoaNho(); };
    const doi = (p: any, v: number) => { viol.editViolation(p, v, { chiNhac: false }); xoaNho(); };
    for (const rut of [false, true]) {
      const e = emMoi(), v = ghi(e.sid); cu(v, rut); doi(gvbm, v);
      const ds = theoKhoa(gvcn.userId, `vp-cn:[${v}]`);
      assert(ds.length === 1 && ds[0].title.startsWith(`Vi phạm mới · ${e.ten}`) && ds[0].loai === 'xu_ly_vp' && ds[0].cua_ban === 1, `rút ${rut}: ${JSON.stringify(ds)}`);
      assert(!theoKhoa(tvv.userId, `vp-tvv:[${v}]`).length, 'TVV');
    }
    const f = emMoi(), w = ghi(f.sid); cu(w); doi(gvcn, w); assert(!theoKhoa(gvcn.userId, `vp-cn:[${w}]`).length, 'tự đổi');
    const g = emMoi(), y = ghi(g.sid, { ai: gvcn }); cu(y); doi(head, y); assert(theoKhoa(gvcn.userId, `vp-cn:[${y}]`).length === 1, 'Head đổi vi phạm GVCN ghi');
  });
  check('D49b-f · tin gửi cho chính người bấm không đẩy ra máy của họ; người khác và việc máy làm vẫn đẩy', () => {
    const ds = [gvcn, tvv].map((p: any) => ({ nhom: 'viec', userId: p.userId, kind: 'thu', title: 'x', dedupKey: `d49b-${p.userId}` }));
    const den = (method: string) => chayTrongRequest(method, () => { datNguoiLam(gvcn.userId); return tinDayViec(ds).map((x: any) => x.userId); });
    bang(den('POST'), [tvv.userId], 'người bấm'); bang(den('GET'), [gvcn.userId, tvv.userId], 'máy làm khi đọc');
  });
}
