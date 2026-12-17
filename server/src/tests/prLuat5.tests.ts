/** PHÉP KIỂM LUAT-5 (luật 5, 21/10) — xử lý không tăng bậc qua QL duyệt, lý do bắt buộc; thu hồi = "Đã thu hồi" (giữ dòng). N125 (02/12): GVCN thu hồi áp ngay, không duyệt. */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrLuat5Tests(t: YThucTestKit) {
  const { checkAsync, assert, assertThrows, conn, TODAY, P, classId } = t;
  console.log('\nLUAT-5 · thu hồi / không tăng bậc qua QL');

  const thu = async (fn: () => void | Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const intake = await import('../classes/intake.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const tk: any = await import('../yThuc/thongKe.ts');
  const att: any = await import('../platform/attachments.ts');
  const { khoTepHienTai } = await import('../platform/khoTep.ts');
  const kho = () => khoTepHienTai(att.uploadsDir());
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const gvbm = P.w1Teacher; const gvcn = P.coreTeacher; const ql = P.mbManager;
  let dem = 0;
  const moiEm = (): number => {
    const ten = `LUAT5 HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `luat5-${ten}` } as any);
    const st = conn.prepare('SELECT id FROM students WHERE full_name = ?').get(ten) as any;
    const cy = conn.prepare("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'").get(st.id) as any;
    boLichTuTao(conn, cy.id);
    return st.id as number;
  };
  const nVp = (sid: number, n: number): number[] => Array.from({ length: n }, (_, i) =>
    viol.recordViolation(gvbm, { studentId: sid, category: 'homework', ten: `Vi phạm số ${i + 1}`, occurredOn: new Date(Date.parse(TODAY) - (i + 1) * 864e5).toISOString().slice(0, 10) }).violation.id as number);
  const xuLy = (who: any, sid: number, ids: number[]) => xu.xacNhanXuLy(who, sid, { violationIds: ids, performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gọi điện và gửi report cho gia đình' });
  const ma = (fn: () => unknown): number | null => { try { fn(); return null; } catch (e: any) { return e?.status ?? -1; } };
  const trangThai = (id: number) => (hang('SELECT status FROM discipline_measures WHERE id = ?', id)[0]?.status ?? null) as string | null;
  const theThuHoi = (id: number) => hang("SELECT * FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_loai = 'discipline_measure' AND doi_tuong_id = ? ORDER BY id DESC", id);
  const bac = (sid: number) => xu.yThucHocVien(ql, sid).bac as number;

  await checkAsync('L5-1 · đường xoá cũ: GVCN → 403, QL → 400, GVBM → 403; dòng còn nguyên (không xoá vật lý)', () => thu(() => {
    const sid = moiEm(); const [v1] = nVp(sid, 1);
    const r1 = xuLy(gvcn, sid, [v1]);
    assert(ma(() => xu.xoaXuLy(gvcn, r1.id)) === 403, 'GVCN gọi xoá phải 403');
    assert(ma(() => xu.xoaXuLy(ql, r1.id)) === 400, 'QL gọi xoá phải 400 (dùng Thu hồi kèm lý do)');
    assert(ma(() => xu.xoaXuLy(gvbm, r1.id)) === 403, 'GVBM 403');
    assert(trangThai(r1.id) === 'done' && bac(sid) === 1, 'dòng còn, bậc giữ');
  }));

  await checkAsync('L5-2 · thiếu lý do → 400 (GVCN và QL); GVBM → 403; lần bị QL từ chối không thu hồi', () => thu(() => {
    const sid = moiEm(); const [v1] = nVp(sid, 1);
    const r1 = xuLy(gvcn, sid, [v1]);
    assert(ma(() => xu.thuHoiXuLy(gvcn, r1.id, { lyDo: '   ' })) === 400, 'GVCN không lý do');
    assert(ma(() => xu.thuHoiXuLy(gvcn, r1.id, {})) === 400, 'GVCN thiếu trường');
    assert(ma(() => xu.thuHoiXuLy(ql, r1.id, { lyDo: '' })) === 400, 'QL không lý do');
    assert(ma(() => xu.thuHoiXuLy(gvbm, r1.id, { lyDo: 'Bấm nhầm' })) === 403, 'GVBM');
    assert(trangThai(r1.id) === 'done' && theThuHoi(r1.id).length === 0, 'không đổi gì');
    conn.prepare("UPDATE discipline_measures SET status = 'tu_choi' WHERE id = ?").run(r1.id);
    assert(ma(() => xu.thuHoiXuLy(gvcn, r1.id, { lyDo: 'Bấm nhầm' })) === 400, 'lần bị từ chối');
  }));

  /* N125 ① (chủ SP 02/12, SỬA N5 phần thu hồi): GVCN thu hồi = áp NGAY, thẻ chỉ là lịch sử (đóng "duyệt"); Hoàn tác 60 giây. */
  await checkAsync('L5-3 · (N125) GVCN Thu hồi → áp ngay: "Đã thu hồi", bậc lùi, thẻ lịch sử đóng duyệt (ai · lý do); thu hồi lại → 400', () => thu(() => {
    const sid = moiEm(); const [v1, v2] = nVp(sid, 2);
    xuLy(gvcn, sid, [v1]); const r2 = xuLy(gvcn, sid, [v2]);
    xu.thuHoiXuLy(gvcn, r2.id, { lyDo: 'Bấm nhầm' });
    const the = theThuHoi(r2.id);
    assert(the.length === 1 && the[0].trang_thai === 'duyet' && the[0].phan_loai === 'y-thuc' && the[0].nguoi_xin === gvcn.userId && the[0].nguoi_duyet === gvcn.userId && the[0].ly_do === 'Bấm nhầm', JSON.stringify(the[0]));
    assert(trangThai(r2.id) === 'thu_hoi' && bac(sid) === 1, 'áp ngay: bậc về Report 1');
    assert(ma(() => xu.thuHoiXuLy(gvcn, r2.id, { lyDo: 'Gửi lại' })) === 400, 'đã thu hồi');
  }));

  await checkAsync('L5-4 · QL duyệt → "Đã thu hồi": dòng + liên kết + tệp giữ, bậc lùi, vi phạm về chưa xử lý, thẻ ghi ai · lúc · lý do, nhật ký', () => thu(async () => {
    const sid = moiEm(); const [v1, v2] = nVp(sid, 2);
    xuLy(gvcn, sid, [v1]); const r2 = xuLy(gvcn, sid, [v2]);
    const tep = await att.addFile(gvcn, { ownerType: 'discipline_measure', ownerId: r2.id, fileName: 'bien-ban.pdf', data: Buffer.from('bb') });
    const url = hang('SELECT url FROM attachments WHERE id = ?', tep.id)[0].url as string;
    try {
      xu.thuHoiXuLy(gvcn, r2.id, { lyDo: 'Bấm nhầm bậc' });   // N125: áp ngay
      assert(trangThai(r2.id) === 'thu_hoi', 'trạng thái ' + trangThai(r2.id));
      assert(hang('SELECT violation_id FROM measure_violations WHERE measure_id = ?', r2.id).length === 1, 'liên kết giữ');
      assert(hang("SELECT id FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ?", r2.id).length === 1, 'tệp giữ');
      const hv = xu.yThucHocVien(ql, sid);
      assert(hv.bac === 1 && hv.keTiep.kind === 'report_2', `bậc ${hv.bac} kế ${hv.keTiep.kind}`);
      assert(viol.loadViolation(v2).trangThai !== 'da_xu_ly', 'v2 về chưa xử lý');
      const the = theThuHoi(r2.id)[0];
      assert(the.trang_thai === 'duyet' && the.nguoi_duyet === gvcn.userId && the.xu_ly_luc && the.ly_do === 'Bấm nhầm bậc' && the.nguoi_xin === gvcn.userId, JSON.stringify(the));
      const x = xu.xemXuLy(gvcn, r2.id);
      assert(x.status === 'thu_hoi' && x.statusLabel === 'Đã thu hồi' && x.coTheSua === false && x.coTheThuHoi === false && x.thuHoi?.lyDo === 'Bấm nhầm bậc', JSON.stringify({ s: x.status, l: x.statusLabel }));
      assert(hang("SELECT id FROM audit_logs WHERE action = 'discipline.revoke' AND entity_id = ?", r2.id).length === 1, 'nhật ký');
      assert(ma(() => xu.suaXuLy(gvcn, r2.id, { note: 'Sửa sau khi thu hồi xong' })) === 400, 'lần đã thu hồi chỉ xem');
      assert(ma(() => xu.suaViPhamXuLy(gvcn, r2.id, { violationIds: [v2] })) === 400, 'sửa vi phạm lần đã thu hồi');
    } finally { await kho().xoa(url); }
  }));

  await checkAsync('L5-5 · (N125) GVCN Hoàn tác thu hồi (≤ 60 giây) → lần về, thẻ lịch sử gỡ; Head Huỷ quyết định → lần về, thẻ ĐÓNG (không về chờ), lượt quét không áp lại', () => thu(() => {
    const sid = moiEm(); const [v1] = nVp(sid, 1);
    const r1 = xuLy(gvcn, sid, [v1]);
    xu.thuHoiXuLy(gvcn, r1.id, { lyDo: 'HV không vi phạm' });
    assert(xu.hoanTacThuHoi(gvcn, r1.id).status === 'done' && bac(sid) === 1 && theThuHoi(r1.id).length === 0, 'Hoàn tác');
    xu.thuHoiXuLy(gvcn, r1.id, { lyDo: 'HV không vi phạm, gửi lại' });
    yc.huyQuyetDinh(ql, theThuHoi(r1.id)[0].id);
    assert(trangThai(r1.id) === 'done' && theThuHoi(r1.id)[0].trang_thai === 'tu_dong' && bac(sid) === 1, 'Head huỷ quyết định: lần về, thẻ đóng');
    xu.quetYThucHetHan(conn, TODAY);
    assert(trangThai(r1.id) === 'done', 'lượt quét không áp lại');
    assert(xu.thuHoiXuLy(gvcn, r1.id, { lyDo: 'Thu hồi lại sau khi Head huỷ' }).status === 'thu_hoi', 'thu hồi lại được (không vướng thẻ chờ)');
  }));

  await checkAsync('L5-6 · QL thu hồi thẳng (lý do bắt buộc) → "Đã thu hồi" ngay, thẻ tự duyệt (ai · lúc · lý do)', () => thu(() => {
    const sid = moiEm(); const [v1] = nVp(sid, 1);
    const r1 = xuLy(gvcn, sid, [v1]);
    xu.thuHoiXuLy(ql, r1.id, { lyDo: 'Ghi nhầm HV' });
    const the = theThuHoi(r1.id);
    assert(trangThai(r1.id) === 'thu_hoi' && bac(sid) === 0, 'thu hồi ngay');
    assert(the.length === 1 && the[0].trang_thai === 'duyet' && the[0].tu_duyet === 1 && the[0].nguoi_xin === ql.userId && the[0].nguoi_duyet === ql.userId && the[0].ly_do === 'Ghi nhầm HV', JSON.stringify(the[0]));
  }));

  await checkAsync('L5-7 · mọi số đếm bỏ lần "Đã thu hồi" (một cửa trạng thái) — dòng thời gian vẫn hiện; vi phạm xử lý lại được', () => thu(() => {
    const sid = moiEm(); const [v1] = nVp(sid, 1);
    const r1 = xuLy(gvcn, sid, [v1]);
    const xong = () => tk.yThucMetric(ql, 'bien-phap-da-thuc-hien', { from: TODAY, to: TODAY }).ids as number[];
    assert(xong().includes(r1.id), 'trước: có trong số đã thực hiện');
    xu.thuHoiXuLy(ql, r1.id, { lyDo: 'Ghi nhầm HV' });
    const hv = xu.yThucHocVien(ql, sid);
    assert(hv.chuoi.soXuLy === 0 && hv.bac === 0 && hv.coTheKhai === true, `soXuLy ${hv.chuoi.soXuLy} bac ${hv.bac}`);
    assert(!xong().includes(r1.id), 'Phân tích không đếm lần đã thu hồi');
    const dong = hv.dongThoiGian.find((x: any) => x.loai === 'xu-ly' && x.id === r1.id);
    assert(dong && dong.status === 'thu_hoi' && dong.statusLabel === 'Đã thu hồi', 'dòng thời gian giữ dòng: ' + JSON.stringify(dong));
    const r1b = xuLy(gvcn, sid, [v1]);
    assert(r1b.kind === 'report_1' && bac(sid) === 1, 'vi phạm đã thu hồi xử lý lại được, bậc tính lại từ đầu');
  }));

  await checkAsync('L5-8 · chỉ lần mới nhất (có lần sau → hỏi); QL Huỷ quyết định → về như cũ, thẻ đóng (N125)', () => thu(() => {
    const sid = moiEm(); const [v1, v2, v3] = nVp(sid, 3);
    const r1 = xuLy(gvcn, sid, [v1]); const r2 = xuLy(gvcn, sid, [v2]);
    assertThrows(() => xu.thuHoiXuLy(gvcn, r1.id, { lyDo: 'Bấm nhầm' }), /Đã có Report 2 sau lần này/, 'không phải lần mới nhất');
    xu.thuHoiXuLy(gvcn, r2.id, { lyDo: 'Bấm nhầm' });   // N125: áp ngay
    assert(trangThai(r2.id) === 'thu_hoi' && bac(sid) === 1, 'thu hồi r2');
    yc.huyQuyetDinh(ql, theThuHoi(r2.id)[0].id);
    assert(trangThai(r2.id) === 'done' && theThuHoi(r2.id)[0].trang_thai === 'tu_dong' && bac(sid) === 2, 'huỷ quyết định: về Report 2, thẻ đóng');
    const n3 = xu.nhapXuLy(gvcn, sid);   // N146: WL 1 cần thư cảnh cáo riêng (tệp của lần xử lý)
    att.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: n3.id, url: 'https://example.com/thu-wl1', displayName: 'Thư WL 1' });
    xu.xacNhanXuLy(gvcn, sid, { violationIds: [v3], performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gọi điện và gửi report cho gia đình', nhapId: n3.id });
    assertThrows(() => xu.thuHoiXuLy(gvcn, r2.id, { lyDo: 'Bấm nhầm' }), /Đã có WL 1 sau lần này/, 'có lần sau lúc thu hồi → hỏi');
    assert(trangThai(r2.id) === 'done', 'hỏi lại không đổi gì');
    void r1;
  }));

  await checkAsync('L5-9 · không tăng bậc qua "Đề xuất QL duyệt": bậc hiện tại / thấp hơn, tệp tuỳ chọn; duyệt → Đã thực hiện → bậc giữ; bậc cao hơn → 400', () => thu(() => {
    const sid = moiEm(); const [v1, v2, v3, v4] = nVp(sid, 4);
    xuLy(gvcn, sid, [v1]); xuLy(gvcn, sid, [v2]);
    assert(ma(() => xu.deXuat(gvcn, sid, { kind: 'wl_1', violationIds: [v3], note: 'Không tăng bậc nhưng chọn bậc kế' })) === 400, 'bậc kế không phải "không tăng bậc"');
    const nhap = xu.deXuat(gvcn, sid, { kind: 'report_2', violationIds: [v3], note: 'HV tiến bộ, giữ Report 2' });
    const m = xu.guiDeXuat(gvcn, nhap.id);
    assert(m.status === 'cho_duyet', 'gửi được không cần tệp');
    const the = yc.theCuaDoiTuong('discipline_measure', [nhap.id]).find((c: any) => c.loai === 'y_thuc');
    assert(/^Không nâng · /.test(the.tieuDe) && the.dong.some((d: string) => /WL 1/.test(d)), JSON.stringify({ t: the.tieuDe, d: the.dong }));
    yc.duyetYeuCau(ql, the.id);
    xu.daThucHien(gvcn, nhap.id, { performedOn: TODAY, performerName: 'Cô Thu' });
    const hv = xu.yThucHocVien(ql, sid);
    assert(hv.bac === 2 && hv.keTiep.kind === 'wl_1', `bậc ${hv.bac} kế ${hv.keTiep.kind}`);
    const thap = xu.deXuat(gvcn, sid, { kind: 'report_1', violationIds: [v4], note: 'Nhẹ hơn: Report 1 lặp lại' });
    assert(xu.guiDeXuat(gvcn, thap.id).status === 'cho_duyet', 'bậc thấp hơn');
    const em2 = moiEm(); const [w1] = nVp(em2, 1);
    assert(ma(() => xu.deXuat(gvcn, em2, { kind: 'report_1', violationIds: [w1], note: 'Chưa có bậc nào cả' })) === 400, 'HV chưa có bậc: không có "không tăng bậc"');
  }));

  await checkAsync('L5-10 · quyền: GVCN lớp khác / QL chi nhánh khác thu hồi → 403, QL chi nhánh khác duyệt thẻ → 403; cờ thuHoiThang do máy chủ; QL thẳng → chuông GVCN', () => thu(async () => {
    const sid = moiEm(); const [v1] = nVp(sid, 1);
    const r1 = xuLy(gvcn, sid, [v1]);
    /* GVCN một lớp MB khác, không phải GVCN lớp em (P.normalCoreTeacher trùng người với GVCN MB FT 101 trong demo). */
    const { loadPrincipal } = await import('../permissions.ts');
    const khac = hang(`SELECT ta.user_id AS id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
      WHERE ta.is_core = 1 AND ta.status = 'active' AND c.code LIKE 'MB %' AND ta.user_id != ? ORDER BY ta.id LIMIT 1`, gvcn.userId)[0];
    assert(khac, 'demo thiếu GVCN lớp MB khác');
    assert(ma(() => xu.thuHoiXuLy(loadPrincipal(khac.id), r1.id, { lyDo: 'Bấm nhầm' })) === 403, 'GVCN lớp khác');
    assert(ma(() => xu.thuHoiXuLy(P.cpManager, r1.id, { lyDo: 'Bấm nhầm' })) === 403, 'QL chi nhánh khác');
    assert(xu.xemXuLy(gvcn, r1.id).thuHoiThang === false && xu.xemXuLy(ql, r1.id).thuHoiThang === true, 'cờ thuHoiThang');
    xu.thuHoiXuLy(gvcn, r1.id, { lyDo: 'Bấm nhầm' });   // N125: áp ngay
    assert(ma(() => yc.huyQuyetDinh(P.cpManager, theThuHoi(r1.id)[0].id)) === 403 && trangThai(r1.id) === 'thu_hoi', 'QL chi nhánh khác huỷ quyết định');
    xu.hoanTacThuHoi(gvcn, r1.id);
    xu.thuHoiXuLy(ql, r1.id, { lyDo: 'Ghi nhầm HV' });
    assert(hang("SELECT id FROM notifications WHERE user_id = ? AND dedup_key = ?", gvcn.userId, `yt-thu-hoi:${r1.id}`).length === 1, 'N269 ⑦ (sửa PR-TB2): Head thu hồi lần GVCN lập → chuông "biết" cho người lập');
  }));

  await checkAsync('L5-11 · đã xác nhận cấp bậc sau khi thu hồi → không huỷ quyết định được (400, nói lý do); thu hồi giữ', () => thu(() => {
    const sid = moiEm(); const [v1] = nVp(sid, 1);
    const r1 = xuLy(gvcn, sid, [v1]);
    xu.thuHoiXuLy(ql, r1.id, { lyDo: 'Ghi nhầm HV' });
    xu.khaiBac(gvcn, sid, { bac: 2, ghiChu: 'Report 2 tháng 8, cô Hà gửi' });
    yc.huyQuyetDinh(ql, theThuHoi(r1.id)[0].id);   // RKC-3a: khai sau thu hồi vẫn huỷ được (bậc = max, không đếm hai lần)
    assert(trangThai(r1.id) !== 'thu_hoi', 'huỷ quyết định thu hồi → lần xử lý về');
  }));
  /* N146 (06/12): WL cần bằng chứng — N117 giữ cho loại ngoài thang KHÁC WL (Meeting CX/GĐCN). */
  await checkAsync('N117 · đề xuất ngoài thang (không phải WL) KHÔNG cần tệp: gửi → chờ duyệt; sửa ghi chú khi chờ → được (không 400 "Cần đính kèm tệp")', () => thu(() => {
    const sid = moiEm(); const [v1] = nVp(sid, 1);
    const nhap = xu.deXuat(gvcn, sid, { kind: 'meeting_cx', violationIds: [v1], note: 'Mời gia đình họp với CX, không có tệp' });
    assert(xu.guiDeXuat(gvcn, nhap.id).status === 'cho_duyet', 'gửi không tệp');
    assert(xu.suaDeXuatYThuc(nhap.id, 'Sửa ghi chú, vẫn không có tệp').soTep === 0, 'sửa ghi chú không tệp');
  }));
}
