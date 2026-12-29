/**
 * PR-87 (N295 ③ ⑤ ⑥ ⑧–⑬ ⑰, N298 ②–④, N303, N305 ① ②): chuông và báo PH bổ sung. Ca ghi chạy trong giao dịch cuộn lại; ca chuyển lớp gọi HTTP thật.
 */
import { hopDaHuy } from './hopDaHuy.ts';
import fs from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN298Tests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const qh: any = await import('../worklist/dongQuaHan30.ts');
  const gvDomain: any = await import('../../../shared/domain/index.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  console.log('\nPR-87 · N298 / N295 / N303 / N305: chuông và báo PH bổ sung');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const gvcn = P.coreTeacher;
  let seq = 0;
  const viPham = (sid: number, ten = 'Không làm bài N298') => { const id = viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten, occurredOn: addDays(TODAY, -1) }).violation.id as number; xoaNho(); return id; };
  /** HV mới ở MB FT 101 (TVV chi nhánh MB) + một vi phạm Mới. */
  const emMoi = () => {
    const ten = `N298 ${++seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n298-${ten}` } as any);
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    const tvv = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).id as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid);
    return { sid, vp: viPham(sid), tvv, ten };
  };
  const xuLy = (sid: number, vps: number[]) => { const id = xu.xacNhanXuLy(gvcn, sid, { violationIds: vps, performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV N298' }).id as number; xoaNho(); return id; };
  /* N384: mục ghi SAU khi lần trước còn việc mở thì tự vào lần đó — ca cần mục chờ / lần thứ hai ghi mục TRƯỚC lần đầu. */
  const viecCua = (mid: number) => one('SELECT * FROM viec_bao_ph WHERE measure_id = ?', mid);
  const congViec = (u: number) => { xoaNho(); const ds = mw.myWork(loadPrincipal(u), {}).items as any[]; xoaNho(); return ds; };

  // ------------------------------------------------------------------ N295 ③ việc báo PH quá hạn > 30 ngày
  for (const n of [31, 90]) {
    check(`N295 ③ · việc báo PH quá hạn ${n} ngày: còn ở Công việc của TVV và ở Đang theo dõi của GVCN, hàm đêm không đóng, ghi kết quả được`, thu(() => {
      const e = emMoi(), v = viecCua(xuLy(e.sid, [e.vp]));
      conn.prepare('UPDATE viec_bao_ph SET han = ?, han_chon = NULL WHERE id = ?').run(addDays(TODAY, -n), v.id);
      assert(congViec(e.tvv).some((x) => x.key === `bao-ph:${v.id}`), 'không còn ở Công việc của TVV');
      const td = gv.viecTheoDoi(loadPrincipal(gvcn.userId)).nhom.flatMap((g: any) => g.mo) as any[];
      assert(td.some((x) => x.loai === 'bao_ph' && x.refId === v.id), 'không còn ở Đang theo dõi của GVCN');
      const kq = qh.dongQuaHan30([{ kieu: 'bao_ph_yt', khoa: `viec:bao-ph:${v.id}`, han: addDays(TODAY, -n), nguoi: e.tvv }], { homNay: TODAY, lyDo: 'qua_han_30', ghi: true, chuong: true });
      assert(!kq.chup.baoPh.length && viecCua(v.measure_id).trang_thai === 'mo', 'hàm đêm đã đóng việc báo PH');
      bp.ghiKetQuaBaoPh(loadPrincipal(e.tvv), { viecIds: [v.id], ketQua: 'da_bao', ghiChu: 'Đã gọi PH' }, { traVe: false });
      assert(viecCua(v.measure_id).trang_thai === 'xong', 'không kết thúc được');
    }));
  }
  check('N295 ③ · luật thuần: báo PH (kể cả sau Meeting) không ẩn; loại việc khác vẫn ẩn sau 30 ngày', () => {
    for (const l of ['bao_ph', 'bao_ph_yt', 'phoi_hop_tvv']) assert(!gvDomain.anQuaHan30(l, addDays(TODAY, -90), TODAY), `${l} bị ẩn`);
    for (const l of ['tinh_hinh', 'phoi_hop_sos', 'meeting_xep_lich', 'nhan_tin']) assert(gvDomain.anQuaHan30(l, addDays(TODAY, -31), TODAY), `${l} không còn ẩn`);
  });

  // ------------------------------------------------------------------ N295 ⑤ ⑥ ⑩ · họp
  const { bl, ht, ph, ngu, tb, tlMod } = { bl: await import('../worklist/binhLuan.ts') as any, ht: await import('../worklist/hoanThanh.ts') as any, ph: await import('../yThuc/phoiHop.ts') as any,
    tlMod: await import('../yThuc/traLai.ts') as any, ngu: await import('../platform/nguCanhRequest.ts') as any, tb: await import('../platform/thongBao.ts') as any };
  const mocTin = () => one('SELECT COALESCE(MAX(id), 0) m FROM notifications').m as number;
  /** Bảng tin (không giờ) sau mốc — so trước / sau Hoàn tác. */
  const bangTin = (moc: number) => JSON.stringify(all('SELECT user_id, title, dedup_key, read_at, duong FROM notifications WHERE id > ? ORDER BY user_id, dedup_key', moc));
  /** Tin người dùng THẤY ở chuông. */
  const chuong = (u: number, moc: number) => { xoaNho(); const ds = (tb.thongBaoCua(u) as any[]).filter((x) => x.id > moc); xoaNho(); return ds; };
  const doc = (u: number) => conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL').run(TODAY, u);
  const phan = (mid: number) => all('SELECT * FROM meeting_phan WHERE xu_ly_id = ? ORDER BY phan DESC', mid);   // xep_lich trước
  const giu = (r: any) => { xoaNho(); const u = gv.docViecBinhLuan(null, 'meeting', r.id).pt[0] as number; xoaNho(); return u; };
  /** Như request thật của người `u` (chuông trừ người bấm). */
  const nhu = <T>(u: number, fn: () => T): T => { xoaNho(); const kq = ngu.chayTrongRequest('POST', () => { ngu.datNguoiLam(u); return fn(); }); xoaNho(); return kq as T; };
  const lanHop = (truoc?: () => void) => {
    const e = emMoi();
    truoc?.();
    xu.khaiBac(gvcn, e.sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' });
    const moc = mocTin(), mid = nhu(gvcn.userId, () => xuLy(e.sid, [e.vp]));
    const [xep, kq] = phan(mid);
    return { ...e, mid, moc, xep, kq, bpxl: giu(xep), gd: giu(kq) };
  };
  const xepXong = (x: any) => nhu(x.bpxl, () => ht.hoanThanhViec(loadPrincipal(x.bpxl), 'meeting', x.xep.id, { xong: true }));
  const thuHoi = (x: any) => nhu(gvcn.userId, () => xu.thuHoiXuLy(gvcn, x.mid, { lyDo: 'GVCN ghi nhầm bậc xử lý cho HV', baoLai: false }));
  const tinHop = (moc: number, dau: string) => all('SELECT * FROM notifications WHERE id > ? AND dedup_key LIKE ? ORDER BY user_id', moc, `${dau}:%`);

  check('N295 ⑩ · chốt lần xử lý có họp: người xếp lịch và người ghi kết quả mỗi người một tin "Việc mới" mở đúng việc, không tên bậc; một người giữ hai phần → một tin; người bấm không có tin', thu(() => {
    const x = lanHop();
    assert(x.bpxl !== x.gd, 'dữ liệu thử: hai người khác nhau');
    for (const [u, r] of [[x.bpxl, x.xep], [x.gd, x.kq]] as const) {
      const ds = chuong(u, x.moc).filter((t) => /họp/i.test(t.title));
      assert(ds.length === 1 && /^Việc mới · /.test(ds[0].title) && ds[0].title.includes(x.ten) && !/Report|RP ?4/.test(ds[0].title + (ds[0].body ?? '')), JSON.stringify(ds));
      assert(ds[0].duong === `/cong-viec?theo-doi=meeting:${r.id}`, ds[0].duong);   // link tin họp như mọi tin họp (TB3 B2)
      assert(congViec(u).some((v) => v.key === `meeting_${r === x.xep ? 'xep_lich' : 'ket_qua'}:${r.id}`), 'người nhận có dòng việc để tin mở');
    }
    gv.moPhanMeetingXuLy(x.mid, x.sid);
    assert(tinHop(x.moc, 'hop-moi').length === 2, 'sinh lại không gửi lần hai');
  }));
  check('N295 ⑩ · một người giữ cả hai phần → một tin kể cả hai', thu(() => {
    const x = lanHop(() => conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE role_id IN (SELECT id FROM roles WHERE key IN ('scheduler', 'branch_director', 'cx', 'consultant'))`).run());
    assert(x.bpxl === x.gd, `một người giữ hai phần: ${x.bpxl} ${x.gd}`);
    const ds = tinHop(x.moc, 'hop-moi');
    assert(ds.length === 1 && ds[0].user_id === x.bpxl, JSON.stringify(ds));
  }));
  check('N295 ⑤ · thu hồi khi CHƯA xếp lịch: hai người giữ phần họp mỗi người một tin huỷ họp (N539 ⑲); tin "Việc mới" chưa đọc không hiện nữa, đã đọc giữ; Hoàn tác / Khôi phục / Hoàn tác khôi phục → đúng như trước', thu(() => {
    const x = lanHop();
    doc(x.gd);
    const truoc = bangTin(x.moc);
    thuHoi(x);
    assert(tinHop(x.moc, 'hop-bo').map((t) => t.user_id).join() === [x.bpxl, x.gd].sort((a, b) => a - b).join(), 'chưa có lịch: vẫn báo huỷ họp');
    assert(!chuong(x.bpxl, x.moc).some((t) => /Việc mới/.test(t.title)), 'tin Việc mới chưa đọc phải ẩn');
    assert(chuong(x.gd, x.moc).some((t) => /Việc mới/.test(t.title)), 'tin đã đọc giữ');
    tb.docHet(x.bpxl, TODAY);
    nhu(gvcn.userId, () => xu.hoanTacThuHoi(gvcn, x.mid));
    assert(bangTin(x.moc) === truoc, `Hoàn tác: ${bangTin(x.moc)}`);
    assert(chuong(x.bpxl, x.moc).some((t) => /Việc mới/.test(t.title) && !t.read_at && !t.readAt), 'tin hiện lại, chưa đọc');
  }));
  check('N295 ⑤ · thu hồi khi ĐÃ xếp lịch: người xếp lịch và người ghi kết quả mỗi người một tin, không tên bậc; Hoàn tác, Khôi phục gỡ; Hoàn tác khôi phục đưa lại; thu hồi lần nữa báo lại', thu(() => {
    const x = lanHop();
    xepXong(x);
    const truoc = bangTin(x.moc);
    thuHoi(x);
    const ds = tinHop(x.moc, 'hop-bo');
    assert(ds.map((t) => t.user_id).join() === [x.bpxl, x.gd].sort((a, b) => a - b).join(), JSON.stringify(ds));
    assert(ds.every((t) => t.title.startsWith('Huỷ họp · ') && t.title.includes(x.ten) && !/Report|RP ?4|nhầm bậc/.test(t.title + (t.body ?? ''))), JSON.stringify(ds));
    nhu(gvcn.userId, () => xu.hoanTacThuHoi(gvcn, x.mid));
    assert(bangTin(x.moc) === truoc, 'Hoàn tác: bảng tin như trước');
    thuHoi(x);
    doc(x.bpxl);
    const sauThu = bangTin(x.moc);
    nhu(gvcn.userId, () => xu.khoiPhucThuHoi(gvcn, x.mid));
    assert(!tinHop(x.moc, 'hop-bo').length, 'Khôi phục gỡ tin huỷ họp');
    nhu(gvcn.userId, () => xu.hoanTacKhoiPhucThuHoi(gvcn, x.mid));
    assert(bangTin(x.moc) === sauThu, `Hoàn tác khôi phục: ${bangTin(x.moc)}`);
  }));
  check('N295 ⑤ · họp đã có kết quả: thu hồi không báo huỷ họp', thu(() => {
    const x = lanHop();
    gv.xongPhanMeeting(P.admin, x.kq.id, { ketQua: 'Đã họp với PH, HV cam kết' });
    thuHoi(x);
    assert(!tinHop(x.moc, 'hop-bo').length, 'họp đã diễn ra');
  }));
  check('N295 ⑤ · họp SOS: bỏ Meeting khi đã xếp lịch → hai người mỗi người một tin; chưa xếp → 0; đưa lại gỡ tin', thu(() => {
    const sos = all(`SELECT x.id, x.attempt_id, x.student_id FROM sos_coordination_actions x JOIN meeting_phan a ON a.phoi_hop_id = x.id AND a.phan = 'xep_lich' AND a.trang_thai = 'mo'
      JOIN meeting_phan k ON k.phoi_hop_id = x.id AND k.phan = 'ket_qua' AND k.trang_thai = 'mo' WHERE x.status = 'pending' ORDER BY x.id`);
    assert(sos.length >= 2, `dữ liệu thử có ${sos.length} họp SOS còn mở`);
    for (const daXep of [false, true]) {
      const s = sos[daXep ? 1 : 0], hai = all('SELECT * FROM meeting_phan WHERE phoi_hop_id = ? ORDER BY phan DESC', s.id), nguoi = hai.map(giu);
      if (daXep) ht.hoanThanhViec(P.admin, 'meeting', hai[0].id, { xong: true });
      const moc = mocTin();
      nhu(P.admin.userId, () => ph.ghiBo(P.admin, ph.kiemBo(P.admin, s.id), 'other', 'HV không cần họp nữa'));
      const nhan = [...new Set(nguoi)].filter((u) => u !== P.admin.userId).sort((a, b) => a - b);
      assert(tinHop(moc, 'hop-bo').map((t) => t.user_id).join() === (daXep ? nhan.join() : ''), `${daXep}: ${JSON.stringify(tinHop(moc, 'hop-bo'))} · ${nhan}`);
      nhu(P.admin.userId, () => ph.moLaiCoordination(P.admin, s.id));
      assert(!tinHop(moc, 'hop-bo').length, 'đưa lại: gỡ tin huỷ họp');
    }
  }));
  check('N295 ⑥ · bình luận ở việc họp vi phạm: GVCN, TVV của HV và người giữ phần kia mỗi người một tin mở đúng việc; người viết không có tin; người tự bỏ theo dõi thôi', thu(() => {
    const x = lanHop(), moc = mocTin();
    nhu(x.bpxl, () => bl.vietBinhLuan(loadPrincipal(x.bpxl), 'meeting', x.xep.id, { noiDung: 'PH rảnh sau 18:00' }));
    const ds = all('SELECT user_id, duong FROM notifications WHERE id > ? ORDER BY user_id', moc);
    assert(ds.map((t) => t.user_id).join() === [...new Set([gvcn.userId, x.tvv, x.gd])].sort((a, b) => a - b).join(), JSON.stringify(ds));
    assert(ds.every((t) => t.duong.startsWith(`/cong-viec?theo-doi=meeting:${x.xep.id}&bl=`)), JSON.stringify(ds));
  }));
  check('Họp đã huỷ từ trước rồi Khôi phục: chưa đọc tin huỷ → gỡ, không tin mới; đã đọc → nhận "Khôi phục họp"', thu(() => {
    const x = lanHop(), moc = mocTin();
    hopDaHuy(conn, x.xep.id, P.admin.userId, 'PH xin dời', [gvcn.userId, x.tvv]);
    doc(gvcn.userId);
    nhu(P.admin.userId, () => gv.khoiPhucHop(P.admin, x.xep.id));
    const sau = tinHop(moc, 'gv:meeting');
    assert(!sau.some((t) => /Huỷ họp/.test(t.title) && t.read_at == null), 'tin huỷ chưa đọc phải gỡ');
    assert(sau.some((t) => t.user_id === gvcn.userId && /^Khôi phục họp/.test(t.title)), 'đã đọc tin huỷ: được báo họp trở lại');
    assert(!sau.some((t) => t.user_id === x.tvv), `chưa đọc: không còn tin nào: ${JSON.stringify(sau.filter((t) => t.user_id === x.tvv))}`);
  }));
  check('N312 ① · không còn đường Huỷ họp ở máy chủ, web; Xếp lịch họp chỉ có Kết quả + Hoàn thành', thu(() => {
    const nguon = ['server/src/routes/index.ts', 'web/src/modules/congViec/PanelMeeting.tsx'].map((f) => fs.readFileSync(f, 'utf8')).join();
    assert(!('huyHop' in gv) && !/huy-hop/.test(nguon) && /khoi-phuc-hop/.test(nguon), 'còn đường Huỷ họp / mất Khôi phục họp');
    const x = lanHop(), g = nhu(x.bpxl, () => gv.xemGiaoViec(loadPrincipal(x.bpxl), 'meeting', x.xep.id));
    assert(!('coTheHuy' in g.meeting) && !g.meeting.coTheKhoiPhuc && g.hoanThanh.coThe && g.coTheSuaKetQua, JSON.stringify(g.meeting));
  }));
  check('N312 ② · BPXL Hoàn thành Xếp lịch họp vi phạm: người giữ Kết quả họp + GVCN mỗi người một tin mở được việc, TVV không, người bấm không; Hoàn tác gỡ tin chưa đọc; Hoàn thành lại → vẫn một tin', thu(() => {
    const x = lanHop(), moc = mocTin();
    const tin = () => tinHop(moc, `gv:meeting:${x.xep.id}:ket_qua`);
    /* Người theo dõi (CX) đã nhận tin này từ trước — không đổi. N524: CX giữ luôn Kết quả họp → vẫn một tin, mở việc của mình. */
    const theo = all(`SELECT user_id FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id = ?`, x.xep.id).map((r) => r.user_id as number);
    const du = [...new Set([x.gd, gvcn.userId, ...theo])].filter((u) => u !== x.bpxl).sort((a, b) => a - b).join();
    assert(!du.split(',').includes(String(x.tvv)), 'TVV không nhận');
    xepXong(x);
    assert(tin().map((t) => t.user_id).join() === du && tin().every((t) => t.duong === (t.user_id === x.gd ? `/cong-viec?theo-doi=meeting:${x.kq.id}` : `/cong-viec?theo-doi=meeting:${x.xep.id}`)), JSON.stringify(tin()));
    for (const t of tin()) { xoaNho(); assert(gv.xemGiaoViec(loadPrincipal(t.user_id), 'meeting', x.xep.id).id === x.xep.id, 'người nhận mở được việc'); }
    const hoanTac = () => nhu(x.bpxl, () => ht.hoanThanhViec(loadPrincipal(x.bpxl), 'meeting', x.xep.id, { xong: false }));
    hoanTac();
    assert(!tin().length, `Hoàn tác: ${JSON.stringify(tin())}`);
    xepXong(x);
    assert(tin().map((t) => t.user_id).join() === du, 'Hoàn thành lại: mỗi người một tin');
    doc(x.gd);
    hoanTac();
    assert(tin().map((t) => t.user_id).join() === String(x.gd), 'Hoàn tác: tin đã đọc giữ, chưa đọc gỡ');
  }));
  check('N312 ② · tin mang chữ BPXL vừa ghi; người giữ Kết quả họp đọc "Đến lượt bạn · Kết quả họp" (Đợt 3 · Việc 12); Kết quả họp đã xong → người giữ mở việc Xếp lịch họp như cũ', thu(() => {
    const x = lanHop();
    let moc = mocTin();
    const xong = () => nhu(x.bpxl, () => gv.xongPhanMeeting(loadPrincipal(x.bpxl), x.xep.id, { ketQua: '19h thứ Tư 23/12, phòng 201' }));
    const cua = () => tinHop(moc, `gv:meeting:${x.xep.id}:ket_qua`).find((t) => t.user_id === x.gd);
    xong();
    assert(cua()?.body === '19h thứ Tư 23/12, phòng 201' && cua().duong === `/cong-viec?theo-doi=meeting:${x.kq.id}`, JSON.stringify(cua()));
    /* Đợt 3 · Việc 12 (PTA 21/12): người giữ Kết quả họp đọc "Đến lượt bạn · Kết quả họp", GVCN giữ "Có kết quả". */
    const gv0 = tinHop(moc, `gv:meeting:${x.xep.id}:ket_qua`).find((t) => t.user_id === gvcn.userId);
    assert(cua().title.startsWith('Đến lượt bạn · Kết quả họp') && gv0?.title.startsWith('Có kết quả · '), JSON.stringify([cua().title, gv0?.title]));
    assert(/^Đến lượt bạn · Kết quả họp với (HV|PH) · [^·]+$/.test(cua().title) && !gv0!.title.includes('Meeting CX/GĐCN'), JSON.stringify([cua().title, gv0?.title]));   // N319 ②: một tên như dòng Công việc
    nhu(x.bpxl, () => ht.hoanThanhViec(loadPrincipal(x.bpxl), 'meeting', x.xep.id, { xong: false }));
    conn.prepare("UPDATE meeting_phan SET trang_thai = 'xong' WHERE id = ?").run(x.kq.id);
    moc = mocTin();
    xong();
    assert(cua()?.duong === `/cong-viec?theo-doi=meeting:${x.xep.id}` && cua().title.startsWith('Có kết quả · '), JSON.stringify(cua()));   // Kết quả họp đã xong → không "Đến lượt bạn"
  }));
  check('N312 ② · một người giữ cả hai phần tự bấm Hoàn thành → không tự nhận tin', thu(() => {
    const x = lanHop(() => conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE role_id IN (SELECT id FROM roles WHERE key IN ('scheduler', 'branch_director', 'cx', 'consultant'))`).run());
    const moc = mocTin();
    xepXong(x);
    assert(!tinHop(moc, 'gv:meeting').some((t) => t.user_id === x.bpxl), 'người bấm không có tin');
  }));
  check('N312 ② · chiều ngược lại (GĐCN / CX ghi Kết quả họp) không thêm tin cho BPXL', thu(() => {
    const y = lanHop(), moc = mocTin();
    nhu(y.gd, () => gv.xongPhanMeeting(loadPrincipal(y.gd), y.kq.id, { ketQua: 'Đã họp với PH' }));
    assert(!tinHop(moc, 'gv:meeting').some((t) => t.user_id === y.bpxl), 'BPXL không nhận tin Kết quả họp');
  }));
  check('N312 ② · họp SOS: Hoàn thành Xếp lịch họp → người giữ Kết quả họp có một tin mở việc họp; Hoàn tác gỡ', thu(() => {
    const h = one(`SELECT a.id xep, k.id kq FROM meeting_phan a JOIN meeting_phan k ON k.phoi_hop_id = a.phoi_hop_id AND k.phan = 'ket_qua' AND k.trang_thai = 'mo'
      JOIN sos_coordination_actions x ON x.id = a.phoi_hop_id AND x.status = 'pending' WHERE a.phan = 'xep_lich' AND a.trang_thai = 'mo' ORDER BY a.id`);
    assert(h, 'dữ liệu thử có họp SOS còn mở');
    const gd = giu({ id: h.kq }), moc = mocTin();
    const tin = () => tinHop(moc, `gv:meeting:${h.xep}:ket_qua`);
    nhu(P.admin.userId, () => ht.hoanThanhViec(P.admin, 'meeting', h.xep, { xong: true }));
    const cua = tin().filter((t) => t.user_id === gd);
    assert(cua.length === 1 && cua[0].duong === `/cong-viec?theo-doi=meeting:${h.kq}`, JSON.stringify(tin()));
    assert(new Set(tin().map((t) => t.user_id)).size === tin().length, 'không ai nhận hai tin');
    nhu(P.admin.userId, () => ht.hoanThanhViec(P.admin, 'meeting', h.xep, { xong: false }));
    assert(!tin().length, 'Hoàn tác gỡ');
  }));
  check('Kết quả họp vi phạm: tin của GVCN mở panel việc, không mở hồ sơ HV', thu(() => {
    const x = lanHop(), moc = mocTin();
    nhu(x.gd, () => gv.xongPhanMeeting(loadPrincipal(x.gd), x.kq.id, { ketQua: 'Đã họp với PH, HV cam kết' }));
    const ds = all('SELECT duong FROM notifications WHERE id > ? AND user_id = ?', moc, gvcn.userId);
    assert(ds.length === 1 && ds[0].duong === `/cong-viec?theo-doi=meeting:${x.kq.id}`, JSON.stringify(ds));
  }));

  // ------------------------------------------------------------------ N295 ⑧ ⑨ · N303: nội dung thêm vào việc đang mở
  const tinBp = (moc: number) => all(`SELECT * FROM notifications WHERE id > ? AND dedup_key LIKE 'bao-ph-moi:%' ORDER BY id`, moc);
  const giuBp = (id: number) => { xoaNho(); const u = gv.docViec('bao_ph', id).phuTrach[0] as number; xoaNho(); return u; };
  const tvvKhac = (u: number) => one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
    WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' AND ur.user_id <> ? ORDER BY ur.user_id`, u)?.id as number | undefined;
  const suaVp = (mid: number, vps: number[], boi = gvcn) => nhu(boi.userId, () => xu.suaViPhamXuLy(boi, mid, { violationIds: vps }));
  const luc = (mid: number) => { const m = one('SELECT updated_at u, created_at c FROM discipline_measures WHERE id = ?', mid); return m.u ?? m.c; };
  const suaLan = (mid: number, vps: number[], them: object = {}) => nhu(gvcn.userId, () => xu.suaLanXuLy(gvcn, mid, { violationIds: vps, capNhatLuc: luc(mid), ...them }));
  const daBaoPh = (e: any, mid: number) => bp.ghiKetQuaBaoPh(loadPrincipal(e.tvv), { viecIds: [viecCua(mid).id], ketQua: 'da_bao', ghiChu: 'Đã gọi PH' }, { traVe: false });

  check('N295 ⑧ · lần xử lý mới khi TVV còn việc báo PH cũ: một tin "Nội dung mới", mở đúng dòng việc; gọi lại không thêm tin', thu(() => {
    const e = emMoi(), vp2 = viPham(e.sid, 'Đi học muộn N298'), v1 = viecCua(nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])));
    const moc = mocTin(), v2 = viecCua(nhu(gvcn.userId, () => xuLy(e.sid, [vp2])));
    const ds = tinBp(moc);
    assert(ds.length === 1 && ds[0].user_id === e.tvv && /^Nội dung mới · Trao đổi với PH · /.test(ds[0].title) && ds[0].title.endsWith(e.ten), JSON.stringify(ds));
    assert(ds[0].duong === `/cong-viec?viec=bao-ph:${v2.id}`, ds[0].duong);
    const dong = congViec(e.tvv).filter((x) => x.noiDung?.ids?.includes(v2.id));
    assert(dong.length === 1 && dong[0].key === `bao-ph:${v1.id}`, 'nội dung nằm trong dòng việc cũ');
    nhu(gvcn.userId, () => bp.chotLeadBaoPh([v2.id]));
    assert(tinBp(moc).length === 1, 'gọi lại: không tin thứ hai');
  }));
  check('N295 ⑧ · việc đã giao tay cho người khác: tin tới người đang giữ, không tới TVV của HV', thu(() => {
    const e = emMoi(), vp2 = viPham(e.sid, 'Đi học muộn N298'), v1 = viecCua(nhu(gvcn.userId, () => xuLy(e.sid, [e.vp]))), khac = tvvKhac(e.tvv)!;
    assert(khac, 'dữ liệu thử cần TVV thứ hai ở MB');
    conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?').run(khac, v1.id);
    const moc = mocTin();
    nhu(gvcn.userId, () => xuLy(e.sid, [vp2]));
    assert(tinBp(moc).map((x) => x.user_id).join() === String(khac), JSON.stringify(tinBp(moc)));
  }));
  check('N295 ⑧ · HV không TVV: nội dung thêm theo người giữ của việc cũ, không chốt Lead TVV lần nữa', thu(() => {
    const e = emMoi();
    conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(e.sid);
    const vp2 = viPham(e.sid, 'Đi học muộn N298'), v1 = viecCua(nhu(gvcn.userId, () => xuLy(e.sid, [e.vp]))), giu1 = giuBp(v1.id);
    const moc = mocTin(), v2 = viecCua(nhu(gvcn.userId, () => xuLy(e.sid, [vp2])));
    assert(v2.nguoi_luat === v1.nguoi_luat && giuBp(v2.id) === giu1, `${v1.nguoi_luat} · ${v2.nguoi_luat}`);
    assert(tinBp(moc).map((x) => x.user_id).join() === String(giu1), JSON.stringify(tinBp(moc)));
  }));
  for (const [ten, sua] of [['sửa vi phạm', suaVp], ['sửa cả lần', suaLan]] as const) {
    check(`N303 · ${ten}: thêm vi phạm vào lần xử lý TVV chưa báo → một tin ghi tên vi phạm, hạn giữ; bỏ ra → gỡ tin chưa đọc`, thu(() => {
      const e = emMoi(), vp2 = viPham(e.sid, 'Đi học muộn N298'), mid = nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])) as number, v = viecCua(mid);
      const moc = mocTin();
      sua(mid, [e.vp, vp2]);
      const ds = tinBp(moc);
      assert(ds.length === 1 && ds[0].user_id === e.tvv && /^Nội dung mới · /.test(ds[0].title) && /Đi học muộn N298/.test(ds[0].body ?? ''), JSON.stringify(ds));
      assert(ds[0].duong === `/cong-viec?viec=bao-ph:${v.id}` && ds[0].entity_id === v.id && viecCua(mid).han === v.han, JSON.stringify(ds));
      sua(mid, [e.vp]);
      assert(!tinBp(moc).length, `bỏ ra: ${JSON.stringify(tinBp(moc))}`);
    }));
  }
  check('N303 · lần đã báo PH: thêm vi phạm → việc bổ sung một tin; thêm nữa vào việc bổ sung còn mở → một tin nữa', thu(() => {
    const e = emMoi(), mid = nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])) as number;
    daBaoPh(e, mid);
    const moc = mocTin(), vp2 = viPham(e.sid, 'Đi học muộn N298'), vp3 = viPham(e.sid, 'Nói chuyện riêng N298');
    suaVp(mid, [e.vp, vp2]);
    assert(tinBp(moc).length === 1 && /^Việc mới · /.test(tinBp(moc)[0].title), JSON.stringify(tinBp(moc)));
    suaVp(mid, [e.vp, vp2, vp3]);
    const ds = tinBp(moc);
    assert(ds.length === 2 && /^Nội dung mới · /.test(ds[1].title) && /Nói chuyện riêng N298/.test(ds[1].body) && ds[1].entity_id === ds[0].entity_id, JSON.stringify(ds));
  }));
  check('N303 · chính người giữ việc thêm vi phạm: không tin', thu(() => {
    const e = emMoi(), vp2 = viPham(e.sid, 'Đi học muộn N298'), mid = nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])) as number;
    conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE measure_id = ?').run(gvcn.userId, mid);
    const moc = mocTin();
    suaVp(mid, [e.vp, vp2]);
    assert(!tinBp(moc).length, JSON.stringify(tinBp(moc)));
  }));
  for (const daBao of [false, true]) {
    check(`N303 · Hoàn tác sửa cả lần (TVV ${daBao ? 'đã' : 'chưa'} báo PH): chuông về đúng như trước`, thu(() => {
      const e = emMoi(), vp2 = viPham(e.sid, 'Đi học muộn N298'), mid = nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])) as number;
      if (daBao) daBaoPh(e, mid);
      const moc = mocTin(), truoc = bangTin(0);
      suaLan(mid, [e.vp, vp2]);
      assert(tinBp(moc).length === 1, 'phải có một tin trước khi Hoàn tác');
      nhu(gvcn.userId, () => xu.hoanTacSuaLan(gvcn, mid));
      assert(bangTin(0) === truoc, `còn: ${JSON.stringify(tinBp(moc))}`);
    }));
  }
  check('N303 · Hoàn tác lần sửa BỎ vi phạm: tin "Nội dung mới" vừa gỡ trở lại như trước', thu(() => {
    const e = emMoi(), vp2 = viPham(e.sid, 'Đi học muộn N298'), mid = nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])) as number, moc = mocTin();
    suaVp(mid, [e.vp, vp2]);
    const truoc = bangTin(0);
    suaLan(mid, [e.vp]);
    assert(!tinBp(moc).length, 'bỏ: gỡ tin');
    nhu(gvcn.userId, () => xu.hoanTacSuaLan(gvcn, mid));
    assert(bangTin(0) === truoc, JSON.stringify(tinBp(moc)));
  }));
  check('N303 · sửa xong yêu cầu trả lại có thêm vi phạm: người trả lại chỉ nhận tin "đã sửa"', thu(() => {
    const e = emMoi(), vp2 = viPham(e.sid, 'Đi học muộn N298'), mid = nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])) as number;
    const tl = nhu(e.tvv, () => tlMod.traLai(loadPrincipal(e.tvv), { measureId: mid, lyDo: 'Ghi rõ buổi nào giúp mình' })) as any;
    const moc = mocTin();
    suaLan(mid, [e.vp, vp2], { traLaiId: tl.id });
    const ds = all('SELECT dedup_key k FROM notifications WHERE id > ? AND user_id = ?', moc, e.tvv);
    assert(ds.length === 1 && ds[0].k === `tra-lai-kq:${tl.id}`, JSON.stringify(ds));
  }));
  check('N303 · việc báo PH bị bỏ (thu hồi): tin "Nội dung mới" ẩn khỏi chuông', thu(() => {
    const e = emMoi(), vp2 = viPham(e.sid, 'Đi học muộn N298'), mid = nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])) as number, moc = mocTin();
    suaVp(mid, [e.vp, vp2]);
    const id = tinBp(moc)[0].id;
    assert(chuong(e.tvv, moc).some((x) => x.id === id), 'tin phải hiện trước');
    nhu(gvcn.userId, () => xu.thuHoiXuLy(gvcn, mid, { lyDo: 'GVCN ghi nhầm vi phạm cho HV', baoLai: false }));
    assert(!chuong(e.tvv, moc).some((x) => x.id === id), 'việc đã bỏ mà tin còn hiện');
  }));
  check('N295 ⑨ · nội dung mới không tích sẵn; người dùng đã chọn thì giữ khi tải lại', () => {
    const nd = [{ id: 1, moi: false }, { id: 2, moi: true }, { id: 3, moi: false }], f = gvDomain.tichNoiDung;
    assert(f(nd, new Map()).join() === '1,3', 'mặc định');
    assert(f(nd, new Map([[1, false], [2, true]])).join() === '2,3', 'theo người dùng');
    assert(f([...nd, { id: 4, moi: true }], new Map([[2, true]])).join() === '1,2,3', 'tải lại có nội dung mới: giữ lựa chọn, nội dung mới không tích');
  });
  // ------------------------------------------------------------------ N298 ② trả lại từng nội dung
  const LY = 'Ghi rõ HV làm gì, bao lâu', ma = (f: () => unknown) => { try { f(); return 200; } catch (e: any) { return e.status ?? e.message; } };
  const haiNd = (tenThem?: string) => {
    const e = emMoi(), vp2 = viPham(e.sid, 'Đi học muộn N298'), vp3 = tenThem ? viPham(e.sid, tenThem) : 0, m1 = nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])) as number, m2 = nhu(gvcn.userId, () => xuLy(e.sid, [vp2])) as number;
    const p = loadPrincipal(e.tvv), v1 = viecCua(m1).id as number, v2 = viecCua(m2).id as number;
    const nd = (ai: any = p) => { xoaNho(); const ds = bp.xemViecBaoPh(ai, v1).noiDung as any[]; xoaNho(); return ds; };
    return { ...e, vp3, m1, m2, v1, v2, p, nd, tra: (mid = m1, ai: any = p, lyDo = LY) => nhu(ai.userId, () => tlMod.traLai(ai, { measureId: mid, lyDo })) as any };
  };
  check('N298 ② · hai nội dung: trả một → nội dung đó chờ GVCN, không tích; nội dung kia trả lại / báo được, việc còn mở', thu(() => {
    const x = haiNd(), d0 = x.nd();
    assert(d0.length === 2 && d0.map((d) => d.measureId).join() === [x.m1, x.m2].join() && d0.every((d) => d.coTheTraLai && !d.traLai.length), JSON.stringify(d0));
    const tl = x.tra(), d1 = x.nd();
    assert(d1[0].traLai.length === 1 && d1[0].traLai[0].id === tl.id && !d1[0].coTheTraLai && d1[1].coTheTraLai && !d1[1].traLai.length, JSON.stringify(d1));
    assert(gvDomain.tichNoiDung(d1.map((d) => ({ ...d, moi: false })), new Map([[x.v1, true]])).join() === String(x.v2), 'nội dung đang chờ không tích được');
    /* Dòng Công việc: theo nội dung còn báo được — không "Chờ GV sửa", hạn của nó. */
    conn.prepare('UPDATE viec_bao_ph SET han = ? WHERE id = ?').run(addDays(TODAY, -3), x.v1); conn.prepare('UPDATE viec_bao_ph SET han = ? WHERE id = ?').run(addDays(TODAY, 2), x.v2);
    const cv = congViec(x.p.userId).filter((i) => i.studentId === x.sid && i.group === 'bao_ph_yt');
    assert(cv.length === 1 && cv[0].viecId === x.v2 && !cv[0].choGvSua, JSON.stringify(cv));
    const dong = bp.gomBaoPhTheoEm(bp.viecBaoPhCuaToi(x.p, { today: TODAY, tatCa: true, branchId: null, studentId: x.sid })).find((i: any) => i.noiDung);   // hồ sơ HV
    assert(dong?.viecId === x.v2 && !dong.choGvSua && dong.due === addDays(TODAY, 2) && dong.urgency !== 'overdue' && dong.noiDung.ids.join() === [x.v1, x.v2].join(), JSON.stringify(dong));
    bp.ghiKetQuaBaoPh(x.p, { viecIds: [x.v2], ketQua: 'da_bao', ghiChu: 'Đã gọi PH' }, { traVe: false });
    assert(viecCua(x.m1).trang_thai === 'mo' && viecCua(x.m1).tra_lai_id === tl.id && viecCua(x.m2).trang_thai === 'xong', 'việc phải còn mở với nội dung đang chờ');
  }));
  check('N298 ② · GVCN gửi lại → tích lại được; Hoàn tác, Rút trả về như trước', thu(() => {
    const x = haiNd('Nói chuyện riêng N298'), truoc = JSON.stringify(x.nd()), tl = x.tra();
    nhu(x.p.userId, () => tlMod.hoanTacTraLai(x.p, tl.id));
    assert(JSON.stringify(x.nd()) === truoc, 'Hoàn tác');
    const t2 = x.tra();
    nhu(x.p.userId, () => tlMod.rutTraLai(x.p, t2.id));
    assert(x.nd().every((d) => d.coTheTraLai && !d.traLai.length), 'Rút');
    const t3 = x.tra();
    suaLan(x.m1, [x.vp, x.vp3], { traLaiId: t3.id });
    const d = x.nd();
    assert(!d[0].traLai.length && d[0].coTheTraLai && gvDomain.tichNoiDung(d.map((y) => ({ ...y, moi: false })), new Map()).includes(x.v1), JSON.stringify(d));
  }));
  check('N298 ② · quyền và trùng: người khác trả nội dung đang chờ → 409; GVBM, GVCN → 403, không có nút; GVCN đang xin thu hồi → không nút', thu(() => {
    const x = haiNd(), khac = loadPrincipal(tvvKhac(x.tvv)!);
    for (const ai of [P.subjectTeacher, gvcn]) assert(ma(() => x.tra(x.m1, ai)) === 403, 'GV không trả lại');
    assert(x.nd(gvcn).every((d) => !d.coTheTraLai), 'GVCN chỉ xem: không nút');
    x.tra();
    assert(ma(() => x.tra(x.m1, khac, 'Lý do khác của TVV thứ hai')) === 409, 'trả hai lần');
    assert(all(`SELECT 1 FROM vi_pham_tra_lai WHERE measure_id = ? AND trang_thai = 'mo'`, x.m1).length === 1, 'một yêu cầu');
    const cot = all('PRAGMA table_info(yeu_cau_duyet)').map((c) => c.name as string);
    const gt: Record<string, unknown> = { loai: 'thu_hoi_y_thuc', doi_tuong_loai: 'discipline_measure', doi_tuong_id: x.m2, trang_thai: 'cho', hoc_vien_id: x.sid, nguoi_xin: gvcn.userId, xin_luc: TODAY, tao_luc: TODAY, ly_do: 'x', du_lieu: '{}', bang_chung: '[]' };
    const bat = all('PRAGMA table_info(yeu_cau_duyet)').filter((c) => c.notnull && c.dflt_value == null && !c.pk && !(c.name in gt)).map((c) => c.name);
    for (const c of bat) gt[c] = TODAY;
    const co = Object.keys(gt).filter((k) => cot.includes(k));
    conn.prepare(`INSERT INTO yeu_cau_duyet (${co.join()}) VALUES (${co.map(() => '?').join()})`).run(...co.map((k) => gt[k]));
    assert(!x.nd()[1].coTheTraLai, 'đang chờ duyệt thu hồi');
  }));
  check('N298 ② · trả lại ở nội dung ĐÃ báo: chỉ nội dung đó mở lại; số câu đọc không theo số nội dung', thu(() => {
    const x = haiNd();
    bp.ghiKetQuaBaoPh(x.p, { viecIds: [x.v1, x.v2], ketQua: 'da_bao', ghiChu: 'Đã gọi PH' }, { traVe: false });
    assert(x.nd().length === 2 && x.nd().every((d) => d.coTheTraLai), 'nội dung đã báo vẫn trả lại được');
    x.tra(x.m2);
    assert(viecCua(x.m1).trang_thai === 'xong' && viecCua(x.m2).trang_thai === 'mo', 'nội dung kia phải còn xong');
    const cau = (ids: number[]) => { const goc = conn.prepare; let n = 0; conn.prepare = function (s: string) { if (/FROM vi_pham_tra_lai t LEFT JOIN users/.test(s)) n++; return goc.call(conn, s); }; try { bp.noiDungCacEm(x.p, ids, TODAY, null); } finally { conn.prepare = goc; } return n; };
    const a = haiNd(), b = haiNd();
    assert(cau([a.sid]) === 1 && cau([a.sid, b.sid]) === 1, `câu đọc yêu cầu mở: ${cau([a.sid])} · ${cau([a.sid, b.sid])}`);
  }));

  // ------------------------------------------------------------------ N279 ④ (mục 10) + N295 ⑪: tin "Có kết quả"
  const bao = (x: ReturnType<typeof haiNd>, ids: number[], ghiChu = 'Đã gọi PH N298') => nhu(x.p.userId, () => bp.ghiKetQuaBaoPh(x.p, { viecIds: ids, ketQua: 'da_bao', ghiChu }, { traVe: false }));
  check('N279 ④ · TVV báo PH: báo gộp hai lần xử lý → GVCN một tin; ghi lại cùng nội dung → vẫn một tin; kèm nội dung từng bị trả lại → vẫn một tin', thu(() => {
    const x = haiNd(); let m = mocTin();
    bao(x, [x.v1, x.v2]);
    assert(chuong(gvcn.userId, m).length === 1, `gộp: ${JSON.stringify(chuong(gvcn.userId, m).map((t) => t.title))}`);
    bao(x, [x.v1, x.v2], 'Đã gọi PH lần nữa');
    assert(chuong(gvcn.userId, m).length === 1, `ghi lại: ${JSON.stringify(chuong(gvcn.userId, m).map((t) => t.title))}`);
    const y = haiNd(); y.tra(); m = mocTin();
    bao(y, [y.v1, y.v2]);
    assert(chuong(gvcn.userId, m).length === 1, `đang chờ sửa: ${JSON.stringify(chuong(gvcn.userId, m).map((t) => t.title))}`);
  }));
  check('N279 ④ · TVV báo từng nội dung ở hai lần bấm → GVCN một tin ghi đủ nội dung (cùng một việc)', thu(() => {
    const x = haiNd(), m = mocTin();
    bao(x, [x.v1]); bao(x, [x.v2]);
    const c = chuong(gvcn.userId, m);
    assert(c.length === 1 && c[0].title.includes('RP 1.1, RP 1.2'), JSON.stringify(c.map((t) => t.title)));
    nhu(x.p.userId, () => bp.moLaiBaoPh(x.p, x.v1, { traVe: false }));
    const d = chuong(gvcn.userId, m);
    assert(d.length === 1 && !d[0].title.includes('RP 1.1') && d[0].title.includes('RP 1.2') && d[0].duong.endsWith(`bao_ph:${x.v2}`), `mở lại một: ${JSON.stringify(d)}`);
    nhu(x.p.userId, () => bp.moLaiBaoPh(x.p, x.v2, { traVe: false }));
    assert(!chuong(gvcn.userId, m).length, 'mở lại hết');
    bao(x, [x.v1]); doc(gvcn.userId); bao(x, [x.v2]);
    assert(chuong(gvcn.userId, m).filter((t) => !t.read_at).length === 1 && chuong(gvcn.userId, m).length === 2, 'đã đọc tin trước → tin mới');
  }));
  check('N295 ⑪ · người chỉ theo dõi nhận đúng một tin "Có kết quả" dù theo dõi từ nhiều nguồn; người được giao việc con không thấy nội dung', thu(() => {
    const x = haiNd(), gvs = all(`SELECT DISTINCT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'teacher' AND b.code = 'MB' AND ur.status = 'active' AND u.status = 'active' AND ur.user_id <> ? ORDER BY 1`, gvcn.userId).map((r) => r.id as number);
    const a = gvs[0], b = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id WHERE r.key = 'scheduler' AND ur.status = 'active' AND u.status = 'active' ORDER BY 1`).id as number;   // BPXL không xem được ý thức của HV
    const cn = one('SELECT branch_id b FROM students WHERE id = ?', x.sid).b;
    for (const v of [x.v1, x.v2]) { gv.themTheoDoiDong('bao_ph', v, [a], 'them', gvcn.userId, cn); gv.themTheoDoiDong('bao_ph', v, [a], 'giao', gvcn.userId, cn); }
    const t0 = `${TODAY}T01:02:03.000Z`, vc = one('SELECT * FROM tasks ORDER BY id DESC LIMIT 1');
    const cot = Object.keys(vc).filter((k) => k !== 'id'), gt: any = { ...vc, code: 'N298-VC', cha_loai: 'bao_ph', cha_id: x.v1, parent_task_id: null, assignee_user_id: b, created_at: t0, tuyen_loai: null, tuyen_khoa: null };
    conn.prepare(`INSERT INTO tasks (${cot.join()}) VALUES (${cot.map(() => '?').join()})`).run(...cot.map((k) => gt[k]));   // việc con giao cho `b` ở nội dung 1
    conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('bao_ph', ?, ?, 'tay', ?, ?)`).run(x.v1, b, P.admin.userId, t0);
    const m = mocTin();
    bao(x, [x.v1, x.v2], 'Nội dung riêng của HV');
    const ta = chuong(a, m), tb1 = chuong(b, m);
    assert(ta.length === 1 && /Có kết quả/.test(ta[0].title), `theo dõi: ${JSON.stringify(ta)}`);
    assert(tb1.length === 1 && !JSON.stringify(tb1).includes('Nội dung riêng của HV'), `việc con: ${JSON.stringify(tb1)}`);
  }));

  // ------------------------------------------------------------------ N298 ⑫ người nhận cũ cũng biết
  check('N298 ⑫ · việc sửa vi phạm đổi người nhận: người cũ và người mới mỗi người một tin; hai yêu cầu → người cũ một tin; đã giao tay thì không', thu(() => {
    const x = haiNd(), moi = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id WHERE r.key = 'teacher' AND ur.status = 'active' AND u.status = 'active' AND ur.user_id <> ? ORDER BY ur.user_id`, gvcn.userId).id as number;
    const t1 = x.tra(x.m1), t2 = x.tra(x.m2), lop = one(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c;
    const doiGvcn = (u: number) => { conn.prepare(`UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND is_core = 1 AND status = 'active'`).run(u, lop); xoaNho(); nhu(P.admin.userId, () => gv.theoGvcnHienTai([x.sid])); };
    const moc = mocTin(), cua = (u: number) => all('SELECT title, duong FROM notifications WHERE id > ? AND user_id = ?', moc, u).filter((n) => /bị trả lại|Không còn/.test(n.title));
    doiGvcn(moi);
    assert(cua(moi).length === 2 && cua(moi).every((n) => n.title.startsWith('Việc về bạn · ')), `người mới: ${JSON.stringify(cua(moi))}`);
    assert(cua(gvcn.userId).length === 1 && /2 việc/.test(cua(gvcn.userId)[0].title), `người cũ: ${JSON.stringify(cua(gvcn.userId))}`);
    conn.prepare('UPDATE vi_pham_tra_lai SET phu_trach_id = ? WHERE id IN (?, ?)').run(P.admin.userId, t1.id, t2.id);
    const n0 = mocTin();
    doiGvcn(gvcn.userId);
    assert(!all(`SELECT 1 FROM notifications WHERE id > ? AND title LIKE '%bị trả lại%'`, n0).length, 'việc đã giao tay: không ai mất / nhận việc');
  }));

  // ------------------------------------------------------------------ N298 ⑬ gửi lại mà chưa sửa
  const CAU = 'Chưa sửa gì, vẫn gửi?';
  const hoi = (f: () => unknown) => { try { f(); return null; } catch (e: any) { return { s: e.status, m: e.message, d: e.details }; } };
  const tinKq = (id: number) => all('SELECT user_id, title FROM notifications WHERE dedup_key = ?', `tra-lai-kq:${id}`);
  check('N298 ⑬ · cả lần xử lý: chưa sửa → hỏi, không đổi gì; đồng ý → "Gửi lại, không sửa", một tin TVV; Hoàn tác được', thu(() => {
    const e = emMoi(), mid = nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])) as number, p = loadPrincipal(e.tvv);
    const tl = nhu(e.tvv, () => tlMod.traLai(p, { measureId: mid, lyDo: LY })) as any;
    for (const f of [() => suaLan(mid, [e.vp], { traLaiId: tl.id }), () => nhu(gvcn.userId, () => tlMod.guiLaiTraLai(gvcn, tl.id, {}))]) {
      const h = hoi(f);
      assert(h?.s === 409 && h.d?.canXacNhan && h.m === CAU && h.d.nut === 'Vẫn gửi' && h.d.khong === 'Sửa tiếp', JSON.stringify(h));
      assert(tlMod.load(tl.id).trang_thai === 'mo' && !tinKq(tl.id).length, 'chưa đồng ý: không đổi gì');
    }
    const truoc = bangTin(0);
    nhu(gvcn.userId, () => ngu.voiXacNhan(() => tlMod.guiLaiTraLai(gvcn, tl.id, {})));
    const v = tlMod.xemTraLai(gvcn, tl.id);
    assert(v.ketQua === 'khong_sua' && v.nhanKetQua === 'Gửi lại, không sửa' && v.hoanTacDuoc, JSON.stringify(v));
    assert(tinKq(tl.id).length === 1 && tinKq(tl.id)[0].user_id === e.tvv && tinKq(tl.id)[0].title.startsWith('Gửi lại, không sửa · '), JSON.stringify(tinKq(tl.id)));
    assert(one(`SELECT 1 x FROM audit_logs WHERE action = 'tra_lai.khong_sua' AND entity_id = ?`, tl.id), 'nhật ký');
    nhu(gvcn.userId, () => tlMod.hoanTacTraLai(gvcn, tl.id));
    assert(tlMod.load(tl.id).trang_thai === 'mo' && bangTin(0) === truoc, 'Hoàn tác');
  }));
  check('N298 ⑬ · gửi lại không sửa qua Sửa lần xử lý: ghi "không sửa", Hoàn tác đúng đường', thu(() => {
    const e = emMoi(), mid = nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])) as number, p = loadPrincipal(e.tvv);
    const tl = nhu(e.tvv, () => tlMod.traLai(p, { measureId: mid, lyDo: LY })) as any;
    nhu(gvcn.userId, () => ngu.voiXacNhan(() => xu.suaLanXuLy(gvcn, mid, { violationIds: [e.vp], capNhatLuc: luc(mid), traLaiId: tl.id })));
    assert(tlMod.load(tl.id).ket_qua === 'khong_sua' && tinKq(tl.id).length === 1, JSON.stringify(tlMod.load(tl.id)));
    assert(tlMod.suaLanCuaTraLai(tl.id) === mid, 'Hoàn tác của yêu cầu đi đường sửa lần');
    nhu(gvcn.userId, () => xu.hoanTacSuaLan(gvcn, mid));
    assert(tlMod.load(tl.id).trang_thai === 'mo' && !tinKq(tl.id).length, 'Hoàn tác');
  }));
  check('N298 ⑬ · đã sửa vi phạm (hoặc thêm tệp) trước rồi mới gửi lại → không hỏi, "GV đã sửa"; sửa TRƯỚC khi bị trả lại thì vẫn hỏi', thu(() => {
    const sua = (vid: number, moTa: string) => nhu(gvcn.userId, () => viol.editViolation(gvcn, vid, { description: moTa }));
    for (const cach of ['sua', 'tep'] as const) {
      const e = emMoi(), mid = nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])) as number, p = loadPrincipal(e.tvv);
      sua(e.vp, 'Sửa từ trước khi TVV trả lại');
      const tl = nhu(e.tvv, () => tlMod.traLai(p, { measureId: mid, lyDo: LY })) as any;
      assert(hoi(() => nhu(gvcn.userId, () => tlMod.guiLaiTraLai(gvcn, tl.id, {})))?.s === 409, 'sửa trước khi bị trả lại không tính');
      if (cach === 'sua') sua(e.vp, 'HV không nộp bài Writing, đã nhắc hai lần');
      else conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at) VALUES ('violation', ?, 'link', 'https://example.com/a', 'Ảnh vở', ?, ?)`).run(e.vp, gvcn.userId, new Date().toISOString());
      nhu(gvcn.userId, () => tlMod.guiLaiTraLai(gvcn, tl.id, {}));
      assert(tlMod.load(tl.id).ket_qua === 'da_sua', `${cach}: ${tlMod.load(tl.id).ket_qua}`);
    }
  }));
  check('N298 ⑬ · một vi phạm: gửi lại đúng chữ cũ → hỏi; đổi chữ → không hỏi', thu(() => {
    const e = emMoi(); nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])); const p = loadPrincipal(e.tvv), vp = one('SELECT * FROM violations WHERE id = ?', e.vp);
    const tl = nhu(e.tvv, () => tlMod.traLai(p, { violationId: e.vp, lyDo: LY })) as any;
    const gui = (them: object) => nhu(gvcn.userId, () => tlMod.guiLaiTraLai(gvcn, tl.id, { sua: { occurredOn: vp.occurred_on, ten: vp.ten, description: vp.description ?? '', ...them } }));
    assert(hoi(() => gui({}))?.m === CAU, 'chữ như cũ phải hỏi');
    gui({ description: 'HV không nộp bài Writing, đã nhắc hai lần' });
    assert(tlMod.load(tl.id).ket_qua === 'da_sua', 'đã sửa');
  }));
  // ------------------------------------------------------------------ N295 ⑰ HV sang chi nhánh khác
  const cn = (ma: string) => one('SELECT id FROM branches WHERE code = ?', ma).id as number;
  const nguoiO = (vai: string, ma: string) => {
    const id = Number(conn.prepare(`INSERT INTO users (code, full_name, status, created_at) VALUES (?, ?, 'active', ?)`).run(`n298-u${++seq}`, `N298 ${vai} ${ma} ${seq}`, new Date().toISOString()).lastInsertRowid);
    conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', ? FROM roles WHERE key = ?`).run(id, cn(ma), new Date().toISOString(), vai);
    xoaNho();
    return id;
  };
  /** Như chuyển lớp: hồ sơ sang chi nhánh mới rồi đường chung `sauDoiChiNhanhEm`. */
  const sangCn = (sid: number, ma: string, boi: number) => {
    const cu = one('SELECT branch_id b FROM students WHERE id = ?', sid).b as number, doi = cu !== cn(ma);
    if (doi) conn.prepare("UPDATE enrollments SET status = 'ended' WHERE student_id = ? AND status = 'active'").run(sid);
    conn.prepare('UPDATE students SET branch_id = ? WHERE id = ?').run(cn(ma), sid);
    const moc = mocTin();
    nhu(boi, () => gv.sauDoiChiNhanhEm([sid], boi, doi ? [sid] : [], new Map([[sid, cu]])));
    return all('SELECT user_id u, kind, title, duong FROM notifications WHERE id > ? ORDER BY id', moc).filter((n) => n.kind !== 'tvv_lam_not');
  };
  check('N295 ⑰ · TVV cũ báo PH nốt: một tin dù nhiều việc; người bấm là TVV cũ, hoặc cùng chi nhánh: 0 tin', thu(() => {
    const dung = () => { const e = emMoi(), vp2 = viPham(e.sid); const v = viecCua(nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])) as number); nhu(gvcn.userId, () => xuLy(e.sid, [vp2])); return { ...e, v }; };
    const a = dung(), ds = sangCn(a.sid, 'CP', P.admin.userId);
    assert(ds.length === 1 && ds[0].u === a.tvv && ds[0].title.includes(a.ten) && /báo PH nốt/.test(ds[0].title), JSON.stringify(ds));
    assert(ds[0].duong === `/cong-viec?viec=${encodeURIComponent(`bao-ph:${a.v.id}`)}` || ds[0].duong === `/cong-viec?viec=bao-ph:${a.v.id}`, ds[0].duong);
    const b = dung();
    assert(!sangCn(b.sid, 'CP', b.tvv).length, 'người bấm là TVV cũ');
    assert(!sangCn(dung().sid, 'MB', P.admin.userId).length, 'cùng chi nhánh');
  }));
  check('N295 ⑰ · việc giao tay rời người hết vai ở chi nhánh mới: người cũ một tin, người nhận theo luật một tin, một HV hai việc vẫn mỗi người một tin; trừ người bấm', thu(() => {
    const tvvMb = nguoiO('consultant', 'MB'), tvvCp = nguoiO('consultant', 'CP');
    const dung = () => {
      const e = emMoi(), v = viecCua(nhu(gvcn.userId, () => xuLy(e.sid, [e.vp])) as number);
      conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvvCp, e.sid);
      conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ?, giao_boi = ?, giao_luc = ? WHERE student_id = ?').run(tvvMb, P.admin.userId, TODAY, e.sid);
      xoaNho();
      return { ...e, v };
    };
    const a = dung(), ds = sangCn(a.sid, 'CP', P.admin.userId);
    assert(one('SELECT phu_trach_id u FROM viec_bao_ph WHERE id = ?', a.v.id).u === null, 'việc về người theo luật');
    const cu = ds.filter((n) => n.u === tvvMb), moi = ds.filter((n) => n.u === tvvCp);
    assert(cu.length === 1 && /^Việc chuyển sang /.test(cu[0].title) && cu[0].title.includes(a.ten), `người cũ: ${JSON.stringify(ds)}`);
    assert(moi.length === 1 && /^Việc về bạn · /.test(moi[0].title) && /viec=/.test(moi[0].duong), `người mới: ${JSON.stringify(ds)}`);
    assert(ds.length === 2, JSON.stringify(ds));
    const b = dung();
    viPham(b.sid); suaVp(b.v.measure_id, [b.vp]);   // N384: mục mới tự vào lần; GVCN bỏ ra thì về hàng chờ
    conn.prepare(`INSERT INTO viec_xu_ly (id, student_id, tao_luc, trang_thai, phu_trach_id, giao_boi, giao_luc) VALUES (?1, ?1, ?4, 'mo', ?2, ?3, ?4) ON CONFLICT(id) DO UPDATE SET trang_thai = 'mo', phu_trach_id = excluded.phu_trach_id`).run(b.sid, tvvMb, P.admin.userId, TODAY);
    const hai = sangCn(b.sid, 'CP', P.admin.userId).filter((n) => n.u === tvvMb);
    assert(hai.length === 1 && hai[0].title === `2 việc chuyển sang người khác · ${b.ten}`, `hai việc: ${JSON.stringify(hai)}`);
    /* Việc giao tay của người khác về TVV cũ làm nốt: TVV cũ vẫn MỘT tin. */
    const d = dung(); conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(d.tvv, d.sid); xoaNho();
    const not = sangCn(d.sid, 'CP', P.admin.userId);
    assert(one('SELECT phu_trach_id u FROM viec_bao_ph WHERE id = ?', d.v.id).u === d.tvv && not.filter((n) => n.u === d.tvv).length === 1 && not.length === 2, `TVV cũ nhận lại: ${JSON.stringify(not)}`);
    const c = dung(), tu = sangCn(c.sid, 'CP', tvvMb);
    assert(tu.length === 1 && tu[0].u === tvvCp, `người bấm không có tin: ${JSON.stringify(tu)}`);
  }));
}
