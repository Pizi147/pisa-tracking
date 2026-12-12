/**
 * PHÉP KIỂM YT-BAO-PH (rà toàn bộ 11/11 #7 + [XM 1] — G3-9, G3-10): Trao đổi với PH theo trạng thái thật của biện pháp.
 *  · Meeting CX/GĐCN có PH dự → GVCN ghi Đã thực hiện thì việc Trao đổi với PH của TVV tự xong (một dòng lịch sử ghi rõ); "Chưa thực hiện" → mở lại.
 *  · Thu hồi lần xử lý TVV đã báo PH → việc "Báo lại PH" cho TVV (mặc định bật, QL tắt được); Huỷ quyết định → việc báo lại gỡ.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrYtBaoPhTests(t: YThucTestKit) {
  const { checkAsync, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nYT-BAO-PH · Trao đổi với PH theo trạng thái thật của biện pháp');

  const thu = async (fn: () => void | Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao, xinThuHoiCho, napXinThuHoi } = await import('./luotThu.ts'); await napXinThuHoi();   // N125: thẻ chờ (đường cũ còn khi Head Huỷ quyết định)
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const att: any = await import('../platform/attachments.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { xoaNho, soCauSql, trongBoNho } = await import('../platform/nguCanhRequest.ts');
  const chuong: any = await import('../../../shared/domain/chuong.ts');
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const gvbm = P.w1Teacher; const gvcn = P.coreTeacher; const ql = P.mbManager;
  let dem = 0;
  const tvv = (() => {
    const uid = accounts.createAccount(P.admin, { email: `ytbaoph.tvv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-ytbaoph', fullName: 'TVV YTBAOPH', roles: [{ role: 'consultant', branches: ['MB'] }] }).userId as number;
    return loadPrincipal(uid);
  })();
  const moiEm = (): number => {
    const ten = `YTBAOPH HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `ytbaoph-${ten}` } as any);
    const st = conn.prepare('SELECT id FROM students WHERE full_name = ?').get(ten) as any;
    const cy = conn.prepare("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'").get(st.id) as any;
    boLichTuTao(conn, cy.id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, st.id);
    return st.id as number;
  };
  const vp = (sid: number): number => viol.recordViolation(gvbm, { studentId: sid, category: 'conduct', ten: 'Xúc phạm bạn trong giờ', occurredOn: addDays(TODAY, -1) }).violation.id;
  const theYc = (loai: string, mid: number) => (conn.prepare('SELECT id FROM yeu_cau_duyet WHERE loai = ? AND doi_tuong_id = ? ORDER BY id DESC').get(loai, mid) as any).id as number;
  const viecCuaXl = (mid: number) => hang('SELECT * FROM viec_bao_ph WHERE measure_id = ?', mid)[0];
  const baoLaiCua = (mid: number) => hang('SELECT * FROM viec_bao_ph WHERE bao_lai_cua = ?', mid);
  const lanCua = (viecId: number) => hang('SELECT * FROM viec_bao_ph_lan WHERE viec_id = ? ORDER BY id', viecId);
  const meetingDaDuyet = (sid: number): number => {
    const nhap = xu.deXuat(gvcn, sid, { kind: 'meeting_cx', violationIds: [vp(sid)], note: 'Xúc phạm bạn, cần họp với gia đình và CX' });
    att.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bien-ban', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id);
    yc.duyetYeuCau(ql, theYc('y_thuc', nhap.id));
    return nhap.id;
  };
  const thucHien = (mid: number, o: Record<string, unknown> = {}) =>
    xu.daThucHien(gvcn, mid, { performedOn: TODAY, performerName: 'Cô Hà', note: 'Đã họp PH, CX và GĐCN', ...o });

  await checkAsync('BPH-1 · Meeting CX/GĐCN: Đã thực hiện (PH dự — mặc định) → việc Trao đổi với PH tự xong, lịch sử ghi rõ; Chưa thực hiện → mở lại', () => thu(() => {
    const sid = moiEm(); const mid = meetingDaDuyet(sid);
    assert(viecCuaXl(mid).trang_thai === 'mo', 'trước: việc mở');
    thucHien(mid);
    const v = viecCuaXl(mid); const lan = lanCua(v.id);
    assert(v.trang_thai === 'xong' && lan.length === 1 && lan[0].ket_qua === 'da_bao' && /Meeting CX\/GĐCN/.test(lan[0].ghi_chu) && lan[0].ngay === TODAY,
      JSON.stringify({ v: v.trang_thai, lan }));
    xoaNho();
    assert(!((myWork(tvv, {}) as any).items as any[]).some((x) => x.group === 'bao_ph_yt' && x.studentId === sid), 'TVV hết việc');
    xu.chuaThucHien(gvcn, mid);
    assert(viecCuaXl(mid).trang_thai === 'mo' && lanCua(v.id).length === 0, 'Chưa thực hiện → việc mở lại, gỡ dòng tự ghi');
  }));

  await checkAsync('BPH-2 · Meeting CX/GĐCN PH không dự (phDu = false) → việc Trao đổi với PH vẫn mở; TVV đã báo trước → giữ nguyên lịch sử', () => thu(() => {
    const sid = moiEm(); const mid = meetingDaDuyet(sid);
    thucHien(mid, { phDu: false });
    assert(viecCuaXl(mid).trang_thai === 'mo', 'PH không dự');
    const sid2 = moiEm(); const mid2 = meetingDaDuyet(sid2);
    const v2 = viecCuaXl(mid2);
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [v2.id], ketQua: 'da_bao', ghiChu: 'Đã gọi mẹ HV, hẹn họp' });
    thucHien(mid2);
    assert(lanCua(v2.id).length === 1, 'đã báo: không thêm dòng');
  }));

  await checkAsync('BPH-3 · loại khác Meeting (WL 3) → Đã thực hiện không đụng việc Trao đổi với PH', () => thu(() => {
    const sid = moiEm();
    const nhap = xu.deXuat(gvcn, sid, { kind: 'wl_3', violationIds: [vp(sid)], note: 'Vi phạm lặp lại, cần WL 3' });
    att.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/wl3', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id); yc.duyetYeuCau(ql, theYc('y_thuc', nhap.id));
    thucHien(nhap.id);
    assert(viecCuaXl(nhap.id).trang_thai === 'mo', 'WL 3: TVV vẫn báo');
  }));

  const ht: any = await import('../worklist/hoanThanh.ts'); const gv: any = await import('../worklist/giaoViec.ts');
  await checkAsync('N204-5 · WL 3 Head đã duyệt: Trao đổi với PH Hoàn thành → việc chính "Thực hiện xử lý" nhận Kết quả + tự Hoàn thành; mở lại → mở lại theo; Kết quả có sẵn giữ; người tự bấm lại thì không đụng', () => thu(() => {
    const wl3 = (): number => {
      const sid = moiEm();
      const nhap = xu.deXuat(gvcn, sid, { kind: 'wl_3', violationIds: [vp(sid)], note: 'Vi phạm lặp lại, cần WL 3' });
      att.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/wl3', displayName: 'Biên bản' });
      xu.guiDeXuat(gvcn, nhap.id); yc.duyetYeuCau(ql, theYc('y_thuc', nhap.id));
      return nhap.id;
    };
    const tt = (mid: number) => hang('SELECT status FROM discipline_measures WHERE id = ?', mid)[0].status;
    const kqChinh = (mid: number) => hang(`SELECT noi_dung FROM viec_ket_qua WHERE loai = 'da_thuc_hien' AND ref_id = ?`, mid)[0]?.noi_dung;
    const mid = wl3(); const v = viecCuaXl(mid);
    const kq = 'Đã gọi bố HV, bố hứa nhắc HV không dùng điện thoại trong giờ.';
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [v.id], ketQua: 'da_bao', ngay: TODAY, ghiChu: kq });
    xoaNho();
    const c = gv.xemGiaoViec(gvcn, 'da_thuc_hien', mid);
    assert(tt(mid) === 'done' && c.hoanThanh?.xong === true && c.ketQua?.noiDung === kq, `việc chính chưa tự xong / chưa nhận Kết quả: ${tt(mid)} · ${c.ketQua?.noiDung}`);
    assert(c.lichSu.some((l: any) => l.truong === 'tu_xong'), 'Nhật ký việc chính thiếu dòng tự xong');
    bp.moLaiBaoPh(tvv, v.id); xoaNho();
    assert(tt(mid) === 'da_duyet' && kqChinh(mid) === undefined, 'mở lại Trao đổi với PH mà việc chính không mở lại / còn Kết quả máy chép');
    assert(gv.xemGiaoViec(gvcn, 'da_thuc_hien', mid).lichSu.some((l: any) => l.truong === 'tu_mo_lai'), 'Nhật ký việc chính thiếu dòng mở lại');
    /* Tốc độ: phần thêm của N204 ⑤ (chỉ khi Trao đổi với PH có lần xử lý) — đếm thẳng hai hàm. */
    const demCau = (fn: () => unknown) => { xoaNho(); const s0 = soCauSql(); trongBoNho(fn); return soCauSql() - s0; };
    const nXong = demCau(() => xu.tuXongTheoBaoPh(mid, TODAY, kq, tvv.userId)); const nMo = demCau(() => xu.moLaiTheoBaoPh(mid, tvv.userId));
    console.log(`    (N204 ⑤: tự xong +${nXong} câu · mở lại +${nMo} câu)`);
    assert(nXong <= 8 && nMo <= 10, `N204 ⑤ thêm quá nhiều câu: ${nXong} / ${nMo}`);
    /* Kết quả GVCN đã ghi dở ở việc chính → giữ chữ GVCN. */
    const mid2 = wl3(); const v2 = viecCuaXl(mid2);
    ht.suaKhoiChu(gvcn, 'da_thuc_hien', mid2, { khoi: 'ket_qua', noiDung: 'GVCN đã gặp HV, HV hứa sửa.', noiDungCu: null });
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [v2.id], ketQua: 'da_bao', ngay: TODAY, ghiChu: kq }); xoaNho();
    assert(tt(mid2) === 'done' && kqChinh(mid2) === 'GVCN đã gặp HV, HV hứa sửa.', `đè Kết quả GVCN: ${kqChinh(mid2)}`);
    /* GVCN tự bấm lại việc chính (bỏ rồi Hoàn thành) → mở lại Trao đổi với PH không đụng việc chính. */
    ht.hoanThanhViec(gvcn, 'da_thuc_hien', mid2, { xong: false }); ht.hoanThanhViec(gvcn, 'da_thuc_hien', mid2, { xong: true });
    bp.moLaiBaoPh(tvv, v2.id); xoaNho();
    assert(tt(mid2) === 'done', 'việc chính GVCN tự Hoàn thành bị mở lại theo Trao đổi với PH');
  }));

  const daXuLyDaBao = (sid: number): number => {
    const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: [vp(sid)], performedOn: TODAY, performerName: 'Cô Hà', note: 'Gặp HV sau giờ học, ký Report 1' });
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [viecCuaXl(m.id).id], ketQua: 'da_bao', ghiChu: 'Đã báo mẹ HV về Report 1' });
    return m.id;
  };

  await checkAsync('BPH-4 · thu hồi (QL duyệt thẻ GVCN) lần TVV đã báo → việc "Báo lại PH" mở cho TVV, ghi được; Huỷ quyết định → gỡ', () => thu(() => {
    const sid = moiEm(); const mid = daXuLyDaBao(sid);
    xinThuHoiCho(conn, gvcn, mid, 'Ghi nhầm HV, vi phạm của bạn khác');
    const the = theYc('thu_hoi_y_thuc', mid);
    yc.duyetYeuCau(ql, the);
    const bl = baoLaiCua(mid);
    assert(bl.length === 1 && bl[0].trang_thai === 'mo' && bl[0].measure_id === null, JSON.stringify(bl));
    xoaNho();
    const viec = ((myWork(tvv, {}) as any).items as any[]).find((x) => x.group === 'bao_ph_yt' && x.studentId === sid);
    assert(viec && /đã thu hồi/.test(viec.tieuDe), `việc TVV: ${JSON.stringify(viec)}`);
    const xem = bp.xemViecBaoPh(tvv, bl[0].id);
    assert(xem.coTheGhi === true && xem.boiCanh.viPham.length === 1, JSON.stringify({ coTheGhi: xem.coTheGhi, vp: xem.boiCanh.viPham }));
    assert(xem.boiCanh.viPham.every((r: any) => Number.isInteger(r.id) && typeof r.moTa === 'string') && Number.isInteger(xem.boiCanh.xuLyId), `VI-PHAM-MO: dòng vi phạm thiếu id / mô tả: ${JSON.stringify(xem.boiCanh)}`);
    yc.huyQuyetDinh(ql, the);
    assert(baoLaiCua(mid).length === 0, 'Huỷ quyết định: việc báo lại gỡ (chưa ghi lần nào)');
  }));

  await checkAsync('BPH-5 · QL tắt "Nhờ TVV báo lại" → không sinh việc; TVV chưa báo → không sinh (việc cũ "Đã bỏ" như cũ)', () => thu(() => {
    const sid = moiEm(); const mid = daXuLyDaBao(sid);
    xinThuHoiCho(conn, gvcn, mid, 'Ghi nhầm HV, vi phạm của bạn khác');
    yc.duyetYeuCau(ql, theYc('thu_hoi_y_thuc', mid), { duLieu: { baoLai: false } });
    assert(baoLaiCua(mid).length === 0, 'QL tắt');
    const sid2 = moiEm();
    const m2 = xu.xacNhanXuLy(gvcn, sid2, { violationIds: [vp(sid2)], performedOn: TODAY, performerName: 'Cô Hà', note: 'Gặp HV sau giờ học, ký Report 1' });
    xinThuHoiCho(conn, gvcn, m2.id, 'Ghi nhầm HV, vi phạm của bạn khác');
    yc.duyetYeuCau(ql, theYc('thu_hoi_y_thuc', m2.id));
    assert(baoLaiCua(m2.id).length === 0 && viecCuaXl(m2.id).trang_thai === 'bo', 'chưa báo');
  }));

  await checkAsync('BPH-6 · QL thu hồi thẳng lần TVV đã báo → "Báo lại PH" mặc định bật; baoLai = false → không', () => thu(() => {
    const sid = moiEm(); const mid = daXuLyDaBao(sid);
    xu.thuHoiXuLy(ql, mid, { lyDo: 'Ghi nhầm HV, vi phạm của bạn khác' });
    assert(baoLaiCua(mid).length === 1, 'QL thẳng: có việc báo lại');
    const sid2 = moiEm(); const m2 = daXuLyDaBao(sid2);
    xu.thuHoiXuLy(ql, m2, { lyDo: 'Ghi nhầm HV, vi phạm của bạn khác', baoLai: false });
    assert(baoLaiCua(m2).length === 0, 'QL thẳng tắt');
  }));

  /* LG-10 (chủ SP 15/11, lời 33): thẻ Thu hồi hết hạn duyệt → tự chốt theo GVCN, dùng chung `quetYThucHetHan` với thẻ xử lý. */
  const the = (mid: number) => hang(`SELECT * FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_id = ? ORDER BY id DESC`, mid)[0];
  const stXl = (mid: number) => hang('SELECT status FROM discipline_measures WHERE id = ?', mid)[0].status;
  /* N125 ① (rà #2503 (4)): thẻ "xin thu hồi" còn chờ (gửi trước lúc lên bản) → lượt quét đầu áp NGAY theo GVCN, không chờ hạn. */
  await checkAsync('LG-10a · (N125) thẻ Thu hồi còn chờ → lượt quét áp theo GVCN: "Đã thu hồi" đúng một lần, TVV đã báo → "Báo lại PH", nhật ký "áp theo GVCN (N125)"', () => thu(() => {
    const sid = moiEm(); const mid = daXuLyDaBao(sid);
    xinThuHoiCho(conn, gvcn, mid, 'Ghi nhầm HV, vi phạm của bạn khác');
    const han = the(mid).han_duyet as string;
    assert(xu.quetYThucHetHan(conn, TODAY) >= 1, 'áp ngay, không chờ hạn');
    const y = the(mid);
    assert(y.trang_thai === 'tu_dong' && /áp theo GVCN/.test(y.ly_do_dong) && stXl(mid) === 'thu_hoi', JSON.stringify({ tt: y.trang_thai, ld: y.ly_do_dong, st: stXl(mid) }));
    assert(JSON.parse(y.du_lieu).bacVe !== undefined, 'thẻ giữ số lúc chốt');
    assert(baoLaiCua(mid).length === 1 && baoLaiCua(mid)[0].trang_thai === 'mo', 'TVV đã báo → Báo lại PH');
    const au = hang(`SELECT * FROM audit_logs WHERE action = 'discipline.revoke' AND entity_id = ? ORDER BY id DESC`, mid);
    assert(au.length === 1 && au[0].actor_user_id === gvcn.userId && /áp theo GVCN \(N125\)/.test(au[0].entity_label), JSON.stringify(au[0]));
    xu.quetYThucHetHan(conn, addDays(han, 2));
    assert(baoLaiCua(mid).length === 1 && hang(`SELECT 1 FROM audit_logs WHERE action = 'discipline.revoke' AND entity_id = ?`, mid).length === 1, 'quét lại không làm lại');
    const v = xu.xemXuLy(gvcn, mid);
    assert(v.status === 'thu_hoi' && v.thuHoi?.trangThai === 'tu_dong', JSON.stringify({ st: v.status, th: v.thuHoi?.trangThai }));
  }));

  await checkAsync('LG-10b · QL duyệt / từ chối trước hạn như cũ — quét sau hạn không đụng; TVV chưa báo → không "Báo lại PH"', () => thu(() => {
    const sid = moiEm(); const mid = daXuLyDaBao(sid);
    xinThuHoiCho(conn, gvcn, mid, 'Ghi nhầm HV, vi phạm của bạn khác');
    const han = the(mid).han_duyet as string;
    yc.tuChoiYeuCau(ql, the(mid).id, 'Vi phạm đúng của HV');
    xu.quetYThucHetHan(conn, addDays(han, 1));
    assert(the(mid).trang_thai === 'tu_choi' && stXl(mid) === 'done' && baoLaiCua(mid).length === 0, 'từ chối giữ nguyên');
    const sid2 = moiEm();
    const m2 = xu.xacNhanXuLy(gvcn, sid2, { violationIds: [vp(sid2)], performedOn: TODAY, performerName: 'Cô Hà', note: 'Gặp HV sau giờ học, ký Report 1' }).id;
    xinThuHoiCho(conn, gvcn, m2, 'Ghi nhầm HV, vi phạm của bạn khác');
    yc.duyetYeuCau(ql, the(m2).id);
    xu.quetYThucHetHan(conn, addDays(han, 1));
    assert(the(m2).trang_thai === 'duyet' && stXl(m2) === 'thu_hoi' && hang(`SELECT 1 FROM audit_logs WHERE action = 'discipline.revoke' AND entity_id = ?`, m2).length === 1, 'duyệt như cũ');
    const sid3 = moiEm();
    const m3 = xu.xacNhanXuLy(gvcn, sid3, { violationIds: [vp(sid3)], performedOn: TODAY, performerName: 'Cô Hà', note: 'Gặp HV sau giờ học, ký Report 1' }).id;
    xinThuHoiCho(conn, gvcn, m3, 'Ghi nhầm HV, vi phạm của bạn khác');
    xu.quetYThucHetHan(conn, addDays(the(m3).han_duyet, 1));
    assert(stXl(m3) === 'thu_hoi' && baoLaiCua(m3).length === 0 && viecCuaXl(m3).trang_thai === 'bo', 'TVV chưa báo: việc cũ Đã bỏ, không báo lại');
  }));

  const board: any = await import('../yThuc/board.ts');
  const vte: any = await import('../classes/viecTheoEm.ts');
  await checkAsync('BPH-7 · G3-14: việc "Báo lại PH" có dòng ở tab Ý thức lớp (lần đã thu hồi, baoLai mở, TVV ghi được) — HV Trao đổi với PH của TVV: tab = dải Việc của tôi = Công việc', () => thu(() => {
    const sid = moiEm(); const mid = daXuLyDaBao(sid);
    xu.thuHoiXuLy(ql, mid, { lyDo: 'Ghi nhầm HV, vi phạm của bạn khác' });
    const sid2 = moiEm(); xu.xacNhanXuLy(gvcn, sid2, { violationIds: [vp(sid2)], performedOn: TODAY, performerName: 'Cô Hà', note: 'Gặp HV sau giờ học, ký Report 1' });
    const lop = classId('MB FT 101');
    xoaNho();
    const bd = board.bangYThucLop(tvv, lop);
    const dong = bd.dongThoiGian.find((x: any) => x.loai === 'xu-ly' && x.id === mid);
    assert(dong?.status === 'thu_hoi' && dong.baoLai?.trangThai === 'mo' && dong.baoLai.coTheGhi === true && dong.baoPh?.trangThai === 'xong', JSON.stringify(dong && { st: dong.status, bl: dong.baoLai, bp: dong.baoPh?.trangThai }));
    /* Tập em mà TVV giữ việc Trao đổi với PH đang mở — ba nơi. */
    const giu = new Set([...Object.values(bd.nhom).flat(), ...bd.choBaoPh, ...bd.choThuHoi].filter((e: any) => e.giuBaoPh).map((e: any) => e.studentId));
    const tab = new Set(bd.dongThoiGian.filter((x: any) => x.loai === 'xu-ly' && giu.has(x.studentId)
      && ((x.status === 'thu_hoi' ? x.baoLai : x.baoPh)?.trangThai === 'mo')).map((x: any) => x.studentId));
    xoaNho();
    const cv = new Set(((myWork(tvv, {}) as any).items as any[]).filter((x) => x.group === 'bao_ph_yt' && x.classId === lop).map((x) => x.studentId));
    xoaNho();
    const dai = new Set((vte.viecTheoEmCuaLop(tvv, lop, { chiToi: true }).cuaToi as any[]).filter((x) => x.group === 'bao_ph_yt').map((x) => x.studentId));
    const s = (x: Set<any>) => JSON.stringify([...x].sort((a, b) => a - b));
    assert(tab.has(sid) && tab.has(sid2) && s(tab) === s(cv) && s(cv) === s(dai), JSON.stringify({ tab: s(tab), cv: s(cv), dai: s(dai) }));
  }));

  /* YT-b — kiểm nguồn web (đọc tệp mã). */
  const nguon = (f: string) => fs.readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), f), 'utf8');
  await checkAsync('YT-b · panel Phối hợp ở Công việc chỉ còn HV cần làm (bỏ nhóm Đã làm / Đã báo), link "Đã làm · hồ sơ lớp ›", hết HV → câu xong; dải bước không số', async () => {
    const b = nguon('web/src/modules/yThuc/BangPhoiHop.tsx');
    const fn = b.slice(b.indexOf('export function BangPhoiHop('), b.indexOf('const HANG ='));
    assert(!/da\.map|t\('Đã làm'\)|t\('Đã báo'\)/.test(fn) && /Xong việc này ở \{lop\}/.test(fn) && /HANG_GOP/.test(fn), 'BangPhoiHop chỉ HV cần làm');
    assert(/Đã làm · hồ sơ lớp ›/.test(nguon('web/src/modules/congViec/PanelViec.tsx')), 'link chân panel');
    const tt = nguon('web/src/modules/yThuc/BangLan.tsx');
    assert(!/\{i \+ 1\}/.test(tt.slice(tt.indexOf('export function TienTrinh'))), 'TienTrinh không số');
  });
  /* 2.7 (chủ SP 13/11): TVV báo PH về vi phạm xong → GVCN nhận MỘT tin Cập nhật (không phải việc); Chưa liên hệ được → không tin. */
  await checkAsync('BPH-7 · 2.7: TVV ghi Đã báo PH vi phạm → GVCN một tin Cập nhật (không vào việc, không lặp khi ghi lại); Chưa liên hệ được → không tin', () => thu(() => {
    const d: any = chuong;
    const sid = moiEm();
    const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: [vp(sid)], performedOn: TODAY, performerName: 'Cô Hà', note: 'Gặp HV sau giờ học, ký Report 1' });
    const v = viecCuaXl(m.id);
    const tin = () => hang("SELECT * FROM notifications WHERE user_id = ? AND dedup_key = ?", gvcn.userId, `bao-ph-vp:${v.id}`);
    let loiCl = ''; try { bp.ghiKetQuaBaoPh(tvv, { viecIds: [v.id], ketQua: 'chua_lien_he', ghiChu: 'Gọi mẹ HV không nghe máy' }); } catch (e: any) { loiCl = String(e?.message); }
    assert(/Kết quả/.test(loiCl) && tin().length === 0, 'CV-M2: "Chưa liên hệ được" không ghi mới được, không tin');
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [v.id], ketQua: 'da_bao', ghiChu: 'Đã báo mẹ HV về Report 1' });
    const r = tin();
    assert(r.length === 1 && r[0].kind === 'discipline_de_biet' && /TVV đã báo PH vi phạm/.test(r[0].title) && /Đã báo mẹ HV/.test(r[0].body ?? ''), JSON.stringify(r));
    assert(!d.laTinViec({ kind: r[0].kind, entity_type: r[0].entity_type }), 'tin Cập nhật, không phải việc');
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [v.id], ketQua: 'da_bao', ghiChu: 'Báo lại mẹ HV lần hai' });
    assert(tin().length === 1, 'ghi lại không thêm tin');
  }));
}
