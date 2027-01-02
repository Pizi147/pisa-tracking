/**
 * DANH SÁCH ĐƯỜNG ĐO (PR-TD, tốc độ trên Turso) — dùng chung bởi `tocDo.run.ts` (phép kiểm ĐO: trần câu SQL, nhân
 * dữ liệu) và `scripts/chup-api.mjs` (chụp JSON để so trước/sau).
 *
 * PR SAU THÊM ĐƯỜNG MỚI VÀO ĐÂY — mỗi trang/tab mới của các trang chính (Tổng quan, Học viên & Lớp, hồ sơ lớp, hồ sơ
 * HV, Lịch Test, Danh sách Case, Việc cần làm) phải có ít nhất một dòng ở đây, nếu không phép kiểm ĐO không biết mà đo.
 *
 * Đường của Qa (`/hoc-vien-lop`, `/classes/:id/phan-tich-lop`) và Rc1 (`/cham/can-cham`, `/cham/lich-test`,
 * `/classes/:id/cham`) đã thêm ở Task 4 sau khi rebase lên #69/#70.
 *
 * URL có chỗ thay bằng ID thật lúc chạy: `{lopFT}`, `{lopThuong}`, `{lopBe}`, `{lopPet}`, `{hv}`, `{case}`, `{cn}`, `{vp}` (vi phạm MB).
 */

/** OV-10c: ADMIN (Admin MT, Móng Bình), TVV, CX chỉ đo đường Tổng quan của vai đó — không nằm trong MOI_VAI. */
/* BPXL-1 (N57): BPXL = Chuyên viên Xếp lịch MB — chỉ đo đường trang đầu Kế hoạch Test + Công việc + Tổng quan MT (PR giao diện BPXL-2 dùng). */
/* VAI-0 (N75 / N76): GDCN = GĐCN Monbay (quyền Head, không việc tự động của Head) · LEADTVV = Lead TVV Monbay (quyền CX, giữ việc em chưa có TVV) — đo /my-work. */
export type Vai = 'QL' | 'GVCN' | 'GVBM' | 'GVCN_THUONG' | 'QT' | 'ADMIN' | 'TVV' | 'CX' | 'BPXL' | 'GDCN' | 'LEADTVV';

export const MOI_VAI: readonly Vai[] = ['QL', 'GVCN', 'GVBM', 'GVCN_THUONG', 'QT'];

export type MucDo = {
  /** Nhóm trang — chỉ để đọc log/báo cáo cho dễ, không dùng để lọc. */
  trang: string;
  vai: readonly Vai[];
  url: string;
  /** Mã trạng thái mong đợi khi KHÁC 200 cho một vai cụ thể (ví dụ GV bị từ chối một đường của riêng Quản lý). */
  maChuDich?: Partial<Record<Vai, number>>;
};

export const DUONG_DO: MucDo[] = [
  // ---------------------------------------------------------------- Chung
  { trang: 'Chung', vai: MOI_VAI, url: '/demo/session' },
  { trang: 'Chung', vai: MOI_VAI, url: '/ref/branches' },
  /* DOC-IT-4: ô chọn lớp (IntakePanel, LuoiTaoLop, bộ lọc Phân tích…) — trước đọc mọi lớp cả hệ thống rồi lọc trong mã. */
  { trang: 'Chung', vai: MOI_VAI, url: '/ref/classes' },
  { trang: 'Chung', vai: ['QL', 'QT'], url: '/ref/classes?branchId={cn}' },
  /* GD-1 (Overhaul V6): "+ Task" ở trang đầu GV — ô gõ tên em (một câu mỗi lần gõ, ≥ 2 ký tự). */
  { trang: 'Chung', vai: ['QL', 'GVCN', 'GVBM'], url: '/tim/hoc-vien?q=ng' },
  /* GD-4a [XM-A]: "+ Task" gọi kèm `lop=toi` (GV chỉ em lớp mình) — cùng một câu. */
  { trang: 'Chung', vai: ['QL', 'GVCN', 'GVBM'], url: '/tim/hoc-vien?q=ng&lop=toi' },

  // ---------------------------------------------------------------- Tổng quan · Quản lý
  {
    trang: 'Tổng quan QL', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/tong-quan/quan-ly',
    maChuDich: { GVCN: 403, GVBM: 403 },
  },
  { trang: 'Tổng quan QL', vai: ['QL', 'QT'], url: '/highlights' },
  { trang: 'Tổng quan TVV / CX', vai: ['TVV', 'CX', 'QT'], url: '/tong-quan/hoc-vien' },   // OV-10c: QT đi nhánh CX (mọi em) trên chi nhánh mẫu
  { trang: 'Tổng quan CX', vai: ['CX'], url: '/tong-quan/hoc-vien?branchId={cn}' },
  { trang: 'Tổng quan CX', vai: ['CX'], url: '/tong-quan/hoc-vien?hop=1' }, { trang: 'Tổng quan CX', vai: ['CX'], url: '/tong-quan/hoc-vien?hop=1&branchId={cn}' },   // Đợt 71c (L2-L05): kèm việc Kết quả họp của chi nhánh đang chọn
  { trang: 'Tổng quan Admin', vai: ['ADMIN'], url: '/tong-quan/mock-test' },
  { trang: 'Tổng quan Admin', vai: ['ADMIN'], url: '/highlights' },
  { trang: 'Tổng quan QL', vai: ['QL', 'QT'], url: '/tong-quan/chi-nhanh' },
  { trang: 'Tổng quan QL', vai: ['QL', 'QT'], url: '/tong-quan/chi-nhanh/o?cot=caseMo&khoa=tong' },
  /* OV-15h1: Tổng quan QL phần theo khung MỘT GET (Lớp cần chú ý + Tuần này + Trễ chấm) · Chờ bạn duyệt theo chi nhánh. */
  { trang: 'Tổng quan QL', vai: ['QL', 'QT', 'GVCN'], url: '/tong-quan/ql?ct=ft', maChuDich: { GVCN: 403 } },
  { trang: 'Tổng quan QL', vai: ['QL', 'QT'], url: '/tong-quan/ql?ct=thuong' },
  /* UI-TONG-QUAN: Tổng quan V5 MỘT GET (QL chế độ lớp · QT chế độ chi nhánh · CX) + TVV (Trao đổi với PH đúng hạn, Thi tháng này) và panel Trao đổi với PH. */
  { trang: 'Tổng quan V5', vai: ['QL', 'QT'], url: '/tong-quan/v5?ct=ft' },
  { trang: 'Tổng quan V5', vai: ['QL', 'QT'], url: '/tong-quan/v5?ct=thuong' },
  { trang: 'Tổng quan V5', vai: ['QT'], url: '/tong-quan/v5?ct=ft&branchId={cn}' },
  /* TQ-SOS-CN: panel ô SOS 2–3 của bảng Theo chi nhánh — chỉ đọc khi bấm (một chi nhánh / cả phạm vi). */
  { trang: 'Tổng quan V5 · panel SOS 2–3', vai: ['QL', 'QT'], url: '/tong-quan/chi-nhanh/sos23?branchId={cn}&ids={sos23}' },
  { trang: 'Tổng quan V5 · panel SOS 2–3', vai: ['QT'], url: '/tong-quan/chi-nhanh/sos23?ids={sos23}' },
  { trang: 'Tổng quan V5', vai: ['CX'], url: '/tong-quan/v5?ct=ft' },
  /* NHẸ HƠN PR-3: Admin vào Tổng quan V5 (thay /tong-quan/mock-test + /highlights) + Công việc "Tất cả" đã nạp; CX "Em cần chú ý" = panel SOS 2–3 lúc mở trang. */
  /* PTA rà #2002 (Turso): Tổng quan v23 = MỘT GET `gon=1` (bảng chỉ SOS) + `kemViec=1` (việc Công việc "Tất cả" cùng request) — Head / QT / Admin; CX chỉ `gon=1`. */
  { trang: 'Tổng quan V5 v23', vai: ['QL', 'QT', 'ADMIN'], url: '/tong-quan/v5?ct=ft&gon=1&kemViec=1' },
  /* TQ-QT-NHE A2: trang Tổng quan (`/`) kèm "Của tôi" của badge (`cuaToi`) — thay GET `/my-work` riêng của badge ở trang này. */
  { trang: 'Tổng quan V5 v23', vai: ['QL', 'QT', 'ADMIN'], url: '/tong-quan/v5?ct=ft&gon=1&kemViec=1&cuaToi=0' },
  { trang: 'Tổng quan V5 v23', vai: ['CX'], url: '/tong-quan/v5?ct=ft&gon=1' },
  { trang: 'Tổng quan V5 · Công việc Tất cả', vai: ['ADMIN'], url: '/my-work?nguoi=tat-ca&branchId={cn}' },
  { trang: 'Tổng quan V5 · HV cần chú ý', vai: ['CX'], url: '/tong-quan/chi-nhanh/sos23?ids={sos23}' },
  /* Đợt 77e: bảng "HV cần chú ý" của CX (đang thiếu gì, ai phải làm) — thay `sos23` lúc mở trang. */
  { trang: 'Tổng quan CX · HV cần chú ý', vai: ['CX'], url: '/tong-quan/hv-can-chu-y?ct=ft' },
  /* PR-15 (K1-01 · K1-21): ô HV SOS cần chú ý / CX "HV cần chú ý" = SOS 2 + 3 của Tình hình — panel lọc `tong=1&ct=` (tập `hv-sos-hien-tai`), không id trên URL. */
  { trang: 'Tổng quan V5 · panel SOS 2–3 tổng', vai: ['QL', 'QT', 'CX'], url: '/tong-quan/chi-nhanh/sos23?branchId={cn}&ct=ft&tong=1' },
  { trang: 'Tổng quan V5 · panel SOS 2–3 tổng', vai: ['QT', 'CX'], url: '/tong-quan/chi-nhanh/sos23?ct=thuong&tong=1' },
  /* PR-15 K1-20: CX ô Chưa chốt bước tiếp mở panel tại chỗ (cùng chip `cho-buoc-tiep`). */
  { trang: 'Tổng quan CX · panel Chưa chốt bước tiếp', vai: ['CX', 'QT'], url: '/tong-quan/hoc-vien?o=cho-buoc-tiep&branchId={cn}' },
  { trang: 'Tổng quan V5', vai: ['TVV'], url: '/tong-quan/tvv/o?o=bao-ph' },
  /* GD-8a: trang đầu TVV MỘT GET — em của TVV (HV của tôi) + chỉ số; thay `/tong-quan/tvv` + `/tong-quan/hoc-vien` khi GD-8 giao diện merge. */
  { trang: 'Trang đầu TVV', vai: ['TVV', 'QL', 'GVCN'], url: '/tong-quan/tvv/em', maChuDich: { QL: 400, GVCN: 400 } },
  { trang: 'Công việc', vai: ['QL', 'QT'], url: '/yeu-cau/dem?branchId={cn}' },
  /* GD-20c: lưới Ghi kết quả PA (một dòng gộp lớp × kỳ) — MỘT câu đọc các PA của dòng khi mở lưới. */
  /* PR-S6F-b (UXF-a P1): Báo cáo đơn vị — tín hiệu đọc sổ chỉ số MỘT lần mỗi chỉ số (không theo chi nhánh). */
  { trang: 'Báo cáo đơn vị', vai: ['QL', 'QT'], url: '/signals' },
  { trang: 'Tổng quan QL', vai: ['QL', 'QT'], url: '/metrics/case-mo' },
  /* PR-UXF-a Task 5: danh sách bấm ra "bài chưa nhập điểm quá hạn" — mỗi dòng một bài (ô điểm). */
  { trang: 'Tổng quan QL', vai: ['QL', 'QT'], url: '/metrics/bai-qua-han-nhap-diem?rows=1' },
  { trang: 'Tổng quan QL', vai: ['QL', 'QT'], url: '/metrics/hv-sos-hien-tai' },
  /* PANEL-MC: mở panel (rows=1) — dòng HV kèm điểm đúng lượt (0 câu thêm: lượt đi cùng tập) · Lịch sử một thẻ Chờ duyệt. */
  { trang: 'Tổng quan QL · panel', vai: ['QL', 'QT'], url: '/metrics/hv-sos-hien-tai?rows=1' },
  { trang: 'Tổng quan QL · panel', vai: ['QL', 'QT'], url: '/metrics/hv-duoi-ky-vong-mon?rows=1&skill=reading' },
  { trang: 'Công việc · panel duyệt', vai: ['QL', 'QT', 'GVCN'], url: '/lich-su?loai=yeu-cau&id={ycPa}', maChuDich: { GVCN: 403 } },
  { trang: 'Tổng quan QL', vai: ['QL', 'QT'], url: '/metrics/hv-duoi-ky-vong-mon' },
  { trang: 'Tổng quan QL', vai: ['QL', 'QT'], url: '/metrics/hv-co-case-mo' },
  { trang: 'Tổng quan QL', vai: ['QL', 'QT'], url: '/metrics/do-phu-danh-gia' },

  // ---------------------------------------------------------------- Phân tích Ý thức cho QL (PR-YT2, P13/P14)
  { trang: 'Phân tích Ý thức QL', vai: ['QL', 'QT'], url: '/metrics/vi-pham-theo-nhom' },
  { trang: 'Phân tích Ý thức QL', vai: ['QL', 'QT'], url: '/metrics/vi-pham-tong?classId={lopFT}' },

  // ---------------------------------------------------------------- Phân tích v2 cho QL (PR-UX4) — GV không có meeting.view nên 403
  {
    trang: 'Phân tích QL', vai: ['QL', 'QT', 'GVCN'], url: '/phan-tich/hieu-qua-pa',
    maChuDich: { GVCN: 403 },
  },
  { trang: 'Phân tích QL', vai: ['QL', 'QT'], url: '/phan-tich/hieu-qua-pa?tg=26' },
  /* 39c: Kỹ năng và phương án — bảng + hai kiểu danh sách mở từ ô (`tang` = khung Trước · Sau, `duoi` = cùng tập bảng con số). */
  { trang: 'Phân tích QL', vai: ['QL', 'QT', 'GVCN'], url: '/phan-tich/ky-nang-pa?ct=ft&tg=26', maChuDich: { GVCN: 403 } },
  { trang: 'Phân tích QL', vai: ['QT'], url: '/phan-tich/ky-nang-pa?ct=thuong&tg=26' },
  { trang: 'Phân tích · panel bảng', vai: ['QL', 'QT'], url: '/phan-tich/ky-nang-pa/o?ct=ft&tg=26&kn=listening&dong=&cot=tang' },
  { trang: 'Phân tích · panel bảng', vai: ['QL', 'QT'], url: '/phan-tich/ky-nang-pa/o?ct=ft&tg=26&kn=listening&dong=&cot=duoi' },
  {
    trang: 'Phân tích QL', vai: ['QL', 'QT', 'GVCN'], url: '/phan-tich/y-thuc',
    maChuDich: { GVCN: 403 },
  },
  { trang: 'Tổng quan QL', vai: ['QL', 'QT'], url: '/metrics/lop-thieu-gv-mon' },   // PR-VAI-a: thay chỉ số U3 đã xoá
  /* PR-LT2a: thay chỉ số "Bỏ qua tín hiệu" đã bỏ bằng chỉ số Case chờ nguyên nhân quá hạn (FT + Giữa khoá lớp thường — ô Tổng quan). */
  { trang: 'Phân tích QL', vai: ['QL', 'QT'], url: '/metrics/case-xac-dinh-nguyen-nhan-qua-han' },

  // ---------------------------------------------------------------- Tổng quan · Giáo viên
  { trang: 'Tổng quan GV', vai: ['GVCN', 'GVBM', 'GVCN_THUONG'], url: '/my-work' },
  /* PR-Ra: trang "Công việc" — Hỗ trợ học viên dùng lại `/my-work`, nay có thêm `nguoi`. */
  { trang: 'Công việc', vai: ['QL', 'QT'], url: '/my-work' },
  /* RA-DOC-0611: Admin — `/my-work` gọi ở mỗi lần mở app (badge `App.tsx`), kèm việc "Xuất báo cáo PH" (`viecXuatBaoCaoPh`, BAO-CAO-PH b). */
  { trang: 'Công việc Admin', vai: ['ADMIN'], url: '/my-work' },
  /* N234 PR-C: panel đợt theo dõi Báo cáo PH (khi mở dòng) + chi tiết một lớp (khi bấm lớp) — GV 403. */
  { trang: 'Công việc · Theo dõi Báo cáo PH', vai: ['ADMIN', 'QT', 'GVCN'], url: '/bao-cao-ph/theo-doi/{bcDot}', maChuDich: { GVCN: 403 } },
  { trang: 'Công việc · Theo dõi Báo cáo PH', vai: ['ADMIN', 'GVCN'], url: '/bao-cao-ph/theo-doi/{bcDot}/lop/{bcDotLop}', maChuDich: { GVCN: 403 } },
  /* MYWORK-TVV: việc của TVV (Trao đổi với PH, Sau thi, Chốt ngày thi, Bổ sung hồ sơ…) — trang đầu TVV (GD-8) gọi cùng `/tong-quan/tvv/em`. */
  { trang: 'Công việc TVV', vai: ['TVV'], url: '/my-work' },
  /* SV-YT-TVV + SV-TVV-VIEC: việc của TVV (Trao đổi với PH, Chốt ngày thi, Bước tiếp, Bổ sung hồ sơ, KQ thi thật) ở Tổng quan TVV (TVV không có khu Công việc). */
  {
    trang: 'Công việc', vai: ['QL', 'QT', 'GVCN'], url: '/my-work?nguoi=tat-ca',
    maChuDich: { GVCN: 403 },
  },
  { trang: 'Công việc', vai: ['QL'], url: '/my-work?nguoi={gv}' },
  /* DOC-THUA (05/11): Công việc lọc một chi nhánh — việc "Trao đổi với PH về kết quả Test" lọc chi nhánh trong SQL (trước đọc mọi chi nhánh rồi lọc ở JS). */
  { trang: 'Công việc', vai: ['QL', 'QT'], url: '/my-work?nguoi=tat-ca&branchId={cn}' },
  /* N52 (chủ SP 18/11): CX có Công việc — badge `/my-work` (không việc của mình: 0 câu nghiệp vụ) · trang Công việc "Tất cả" (đọc như QL, không ai là chủ việc). */
  { trang: 'Công việc CX', vai: ['CX'], url: '/my-work' },
  /* VAI-0: Công việc GĐCN / Lead TVV — Của tôi + Tất cả. */
  { trang: 'Công việc vai mới', vai: ['GDCN', 'LEADTVV'], url: '/my-work' },
  { trang: 'Công việc vai mới', vai: ['GDCN', 'LEADTVV'], url: '/my-work?nguoi=tat-ca' },
  { trang: 'Công việc CX', vai: ['CX'], url: '/my-work?nguoi=tat-ca' },
  /* N141 (v34): hộp chọn người — chỉ gọi khi mở hộp; Lead TVV, Lead BPXL gọi khi mở trang (cột nhóm, N585); một lần dựng "Tất cả" + hai câu danh sách người. Lead TVV: xem TVV đội. */
  { trang: 'Công việc · chọn người', vai: ['QL', 'QT', 'GDCN', 'LEADTVV'], url: '/my-work/nguoi-chon' },
  /* N154 PR2: hộp Đổi người của việc tính lúc đọc — chỉ gọi khi bấm tên người phụ trách (người hiện tại + ứng viên). */
  { trang: 'Công việc · đổi người việc tính', vai: ['QL', 'QT'], url: '/ghi-de/khai_bac?khoa=khai_bac:{lopFT}' },
  /* Đợt 3 · Việc 8: khuôn dòng nhắc theo khoá (mở panel Khai bậc / Kỳ vọng / Theo dõi BC đợt / Chưa có người). */
  { trang: 'Công việc · khuôn dòng nhắc', vai: ['QL', 'QT'], url: '/giao-viec-khoa/khai_bac?khoa=khai_bac:{lopFT}' },
  { trang: 'Công việc CX', vai: ['CX'], url: '/my-work?nguoi=tat-ca&branchId={cn}' },
  /* GV-1 (N58): tab "Đang theo dõi" — đường riêng, chỉ gọi khi mở tab (không vào /my-work, không số đếm), mọi vai. */
  { trang: 'Công việc · Đang theo dõi', vai: ['QL', 'QT', 'GVCN', 'GVBM', 'TVV', 'CX', 'ADMIN'], url: '/my-work/theo-doi' },
  /* CV-M2b (PTA 02/12): mục "Vừa xong 7 ngày" — đường riêng, chỉ gọi khi mở mục (không vào /my-work, không số đếm), mọi vai. */
  { trang: 'Công việc · Vừa xong 7 ngày', vai: ['QL', 'QT', 'GVCN', 'GVBM', 'TVV', 'CX', 'ADMIN'], url: '/my-work/vua-xong' },
  /* N142 (v34): Đã hoàn thành 30 ngày (thay Vừa xong 7 ngày) + Lưu trữ › Công việc (`cu=1`, trống Từ = mọi ngày) — chỉ khi mở mục / tab, tìm, Xem thêm. */
  { trang: 'Công việc · Đã hoàn thành', vai: ['QL', 'QT', 'GVCN', 'GVBM', 'TVV', 'CX', 'ADMIN'], url: '/my-work/da-xong' },
  { trang: 'Công việc · Đã hoàn thành', vai: ['GVCN'], url: '/my-work/da-xong?q=ng' },
  /* N274 (PR-59): Leader xem Đã hoàn thành "Tất cả" / "Của GV" — mọi câu lọc `IN` cả tập người (số câu không theo số người). */
  { trang: 'Công việc · Đã hoàn thành', vai: ['QL', 'QT', 'CX', 'ADMIN'], url: '/my-work/da-xong?nguoi=tat-ca' },
  { trang: 'Công việc · Đã hoàn thành', vai: ['QL', 'QT'], url: '/my-work/da-xong?nguoi=gv' },
  { trang: 'Lưu trữ · Công việc', vai: ['QL', 'GVCN', 'GVBM'], url: '/my-work/da-xong?cu=1' },
  /* N251 ① (PR-38a): mở MỘT việc theo khoá khi không có trong danh sách (chuông / F5) — đường dài nhất: tra Đã hoàn thành mọi ngày, không thấy → việc giao (Xử lý vi phạm của {hv}). */
  { trang: 'Công việc · mở việc theo khoá', vai: ['QL', 'QT', 'GVCN'], url: '/my-work/mo?khoa=yt_xu_ly:{hv}' },
  /* PR-38c: Bàn giao môn theo khoá — tra Đã hoàn thành mọi ngày, không thấy → cổng bàn giao lớp nguồn + khung theo môn đầu (2 câu). */
  { trang: 'Công việc · mở Bàn giao môn theo khoá', vai: ['QL', 'QT', 'GVCN'], url: '/my-work/mo?khoa=ban_giao_mon:{lopFT}:listening' },
  /* GV-2 (PTA rà #1930 B): ô Đổi người / Thêm theo dõi — một câu theo chi nhánh của việc, LIMIT ở SQL. */
  { trang: 'Công việc · giao việc', vai: ['QL', 'QT', 'TVV', 'CX'], url: '/ref/nguoi?nhom=giao_viec&chiNhanh={cn}' },
  { trang: 'Công việc · giao việc', vai: ['QL', 'QT', 'TVV', 'CX'], url: '/ref/nguoi?q=ng&nhom=giao_viec&chiNhanh={cn}' },
  { trang: 'Công việc · việc nháp (N226)', vai: ['QT', 'CX'], url: '/ref/nguoi?q=ng&nhom=giao_viec' },
  /* N52: CX xem Phân tích phần GV + Test (như QL). */
  { trang: 'Phân tích GV CX', vai: ['CX'], url: '/phan-tich/giao-vien?cn={cn}&ct=ft&v2=1' },
  { trang: 'Lịch Test CX', vai: ['CX'], url: '/cham/lich-test' },
  /* SUA-2211-B2 (PTA rà #1987): TVV xem Lịch Test tuần (test.view, chỉ đọc) — đo trên TVV MB (49 em). */
  { trang: 'Lịch Test TVV', vai: ['TVV'], url: '/cham/lich-test' },
  { trang: 'Lịch Test TVV', vai: ['TVV'], url: '/cham/lich-test/qua-han' },
  /* LOC-TVV (chủ SP 28/11): TVV bỏ lọc (`all` = như trước) · Head / CX chọn một TVV (`{tvv}` = TVV MB) · lưới mở tại chỗ lọc theo TVV. */
  { trang: 'Lịch Test TVV', vai: ['TVV'], url: '/cham/lich-test?tvv=all' },
  { trang: 'Lịch Test', vai: ['QL', 'CX'], url: '/cham/lich-test?tvv={tvv}' },
  { trang: 'Lịch Test', vai: ['QL'], url: '/cham/lich-test/qua-han?tvv={tvv}' },
  { trang: 'Lịch Test', vai: ['QL', 'TVV'], url: '/classes/{lopFT}/cham?tvv={tvv}' },
  /* OV-14c: hàng đợi Chấm Speaking (panel của việc) — GV Speaking: mọi lớp FT chi nhánh; GV khác: rỗng. */
  { trang: 'Công việc', vai: ['GVCN', 'GVBM', 'QL'], url: '/my-work/cham-speaking' },
  /* S-CHEO-CN (16/11): mục "Chi nhánh khác" của panel Chấm Speaking — chỉ tải khi mở; GV Speaking đo ở prSCheoCn (`TRAN_CHAM_SPEAKING_CN_KHAC`). */
  { trang: 'Công việc', vai: ['GVCN', 'GVBM', 'QL'], url: '/my-work/cham-speaking?cn=khac' },
  /* PR-DUYET: hộp Chờ duyệt (GV 403), Yêu cầu của tôi, số đếm cho badge/dải Tổng quan. */
  { trang: 'Công việc', vai: ['QL', 'QT', 'GVCN'], url: '/yeu-cau?hop=cho-duyet', maChuDich: { GVCN: 403 } },
  { trang: 'Công việc', vai: ['QL', 'QT'], url: '/yeu-cau?hop=cho-duyet&cuaToi=1' },   // PR-05 (B1-01): danh sách cùng phạm vi chuông — chi nhánh mình làm Head
  { trang: 'Công việc', vai: ['QL', 'QT'], url: '/yeu-cau?hop=cho-duyet&xem=da-xu-ly' },
  { trang: 'Công việc · panel duyệt', vai: ['QL', 'QT'], url: '/yeu-cau?hop=cho-duyet&boiCanh=1' },   // PANEL-MC: + chip SOS, điểm, Lịch sử · n
  { trang: 'Công việc', vai: ['GVCN', 'GVBM'], url: '/yeu-cau?hop=cua-toi' },
  { trang: 'Công việc', vai: MOI_VAI, url: '/yeu-cau/dem' },
  { trang: 'Công việc · chuông', vai: ['QL', 'QT'], url: '/yeu-cau/dem?cuaToi=1' },   // N210: badge / chuông — chi nhánh mình là Head
  /* PR-VAI-a (Q12, Q16): Lớp tôi dạy thay Học viên cần hỗ trợ; badge việc quá hạn của GV. */
  { trang: 'Tổng quan GV', vai: ['GVCN', 'GVBM', 'GVCN_THUONG'], url: '/tong-quan/lop-toi-day?ct=ft' },
  { trang: 'Tổng quan GV', vai: ['GVCN_THUONG'], url: '/tong-quan/lop-toi-day?ct=thuong' },
  { trang: 'Tổng quan GV', vai: ['GVCN'], url: '/tong-quan/lop-toi-day/o?ct=ft&classId={lopFT}&cot=duoiKyVong' },
  /* PR-S6F-b (D10): cột Bài chờ chấm / quá hạn bấm ra danh sách bài (cùng `noDiemCuaGv`). */
  { trang: 'Tổng quan GV', vai: ['GVCN'], url: '/tong-quan/lop-toi-day/o?ct=ft&classId={lopFT}&cot=bai-qua-han' },
  { trang: 'Tổng quan GV', vai: ['GVCN', 'GVBM', 'GVCN_THUONG'], url: '/highlights' },
  /* SV-TQ-GV: Tổng quan GV hai khối (cả hai khung + hồ sơ GV theo kỳ + Thi tháng này) và ô Thi tháng này của lớp chủ nhiệm. */
  { trang: 'Tổng quan GV', vai: ['GVCN', 'GVBM', 'GVCN_THUONG'], url: '/tong-quan/lop-toi-day/hai-khoi' },
  /* TURSO-5: hồ sơ GV của chính mình gọi `?gon=1` (không `chiSoHoSoGv`); URL không tham số giữ cho web đã deploy. */
  { trang: 'Hồ sơ GV tự xem', vai: ['GVCN', 'GVBM', 'GVCN_THUONG'], url: '/tong-quan/lop-toi-day/hai-khoi?gon=1' },
  { trang: 'Tổng quan GV', vai: ['GVCN'], url: '/tong-quan/lop-toi-day/o?ct=ft&classId={lopFT}&cot=thi-thang-nay' },

  /* OV6-DOC-CHON: ô tìm thanh trên (Ctrl K) — trước `/students?q` không LIMIT (QL "ng": 544 câu / 1 063 dòng, ×3 dữ liệu 1 622 câu), web chỉ hiện 6. */
  { trang: 'Chung · tìm', vai: MOI_VAI, url: '/students?q=ng&gioiHan=6&gon=1' },
  /* GD-5 (ô chọn có tìm chung `ChonNguoi`): chưa gõ (20 người, nhóm GV của lớp → cùng chi nhánh → khác) · mỗi lần gõ (12 người) · GV Speaking. */
  { trang: 'Chung · tìm', vai: MOI_VAI, url: '/ref/nguoi?nhom=nhan_vien' },
  { trang: 'Chung · tìm', vai: MOI_VAI, url: '/ref/nguoi?q=ng&nhom=nhan_vien' },
  { trang: 'Chung · tìm', vai: MOI_VAI, url: '/ref/nguoi?q=ng&nhom=gv_speaking' },
  /* OV6-DOC-CHON: ô Lớp của Giao việc — trước `/classes` đầy đủ (QL 15 câu / 470 dòng) chỉ để lấy mã + sĩ số. */
  { trang: 'Công việc · Giao việc', vai: ['QL', 'QT'], url: '/classes?gon=1' },

  // ---------------------------------------------------------------- Học viên & Lớp
  { trang: 'Danh sách học sinh', vai: MOI_VAI, url: '/classes' },
  { trang: 'Danh sách học sinh', vai: ['QL', 'QT'], url: '/classes?branchId={cn}' },
  { trang: 'Danh sách học sinh', vai: MOI_VAI, url: '/hoc-vien-lop' },
  { trang: 'Danh sách học sinh', vai: ['QL', 'QT'], url: '/hoc-vien-lop?phamVi=chi-nhanh&branchId={cn}' },
  { trang: 'Danh sách học sinh · Bộ lọc thêm', vai: ['QL'], url: '/hoc-vien-lop?phamVi=chi-nhanh&branchId={cn}&them=1' },   // OV-15h2: nhãn Case / PA · kết quả · tuần
  /* OV-10b: Học viên & Lớp của TVV / CX (mỗi em một dòng, chip = chipHocVien) — TVV "HV của tôi" / Cả chi nhánh, CX mọi / một chi nhánh. */
  { trang: 'Danh sách học sinh TVV / CX', vai: ['TVV', 'CX'], url: '/hoc-vien-lop/theo-vai' },
  { trang: 'Danh sách học sinh TVV', vai: ['TVV'], url: '/hoc-vien-lop/theo-vai?phamVi=chi-nhanh' },
  { trang: 'Danh sách học sinh CX', vai: ['CX'], url: '/hoc-vien-lop/theo-vai?branchId={cn}' },
  { trang: 'Danh sách học sinh Admin', vai: ['ADMIN'], url: '/hoc-vien-lop' },
  /* HV-LOC-TVV (chủ SP 28/11): ô "TVV ▾" — máy chủ lọc (Chưa có TVV · TVV bỏ "Tôi" xem Tất cả · theo vai cùng lọc). */
  { trang: 'Danh sách học sinh · ô TVV', vai: ['QL', 'TVV'], url: '/hoc-vien-lop?tvv=-' },
  { trang: 'Danh sách học sinh · ô TVV', vai: ['TVV'], url: '/hoc-vien-lop?tvv=tat-ca' },
  { trang: 'Danh sách học sinh · ô TVV', vai: ['TVV', 'CX'], url: '/hoc-vien-lop/theo-vai?theoTrang=1&tvv=-' },
  /* OV-12f: góc Đang SOS (tuần mặc định · Toàn bộ 8 tuần) + panel một em; Admin không có góc này (403). */
  { trang: 'Danh sách học sinh · Đang SOS', vai: [...MOI_VAI, 'TVV', 'CX'], url: '/hoc-vien-lop?goc=sos' },
  { trang: 'Danh sách học sinh · Đang SOS', vai: ['QL', 'QT', 'CX'], url: '/hoc-vien-lop?goc=sos&tuan=tat-ca' },
  { trang: 'Danh sách học sinh · Đang SOS', vai: ['ADMIN'], url: '/hoc-vien-lop?goc=sos', maChuDich: { ADMIN: 403 } },
  /* TURSO-1211: trang Học viên & Lớp mở = danh sách + Đang SOS CÙNG request (`kem=sos`); Admin: `sos: null`. */
  { trang: 'Danh sách học sinh', vai: [...MOI_VAI, 'TVV', 'CX', 'ADMIN'], url: '/hoc-vien-lop?kem=sos' },
  /* TD-QUET (17/11): trang mở = danh sách + SỐ tab Đang SOS (`kem=sos-dem`); bảng SOS `goc=sos` chỉ khi mở tab. */
  { trang: 'Danh sách học sinh', vai: [...MOI_VAI, 'TVV', 'CX', 'ADMIN', 'BPXL'], url: '/hoc-vien-lop?kem=sos-dem' },
  { trang: 'Danh sách học sinh · panel một HV', vai: MOI_VAI, url: '/hoc-vien-lop/em/{hv}' },
  { trang: 'Hồ sơ HV CX / Admin', vai: ['CX', 'ADMIN'], url: '/students/{hv}' },
  { trang: 'Danh sách học sinh', vai: MOI_VAI, url: '/hoc-vien-lop/luu-tru' },
  /* OV-15f: góc Lịch thi — em có tháng dự kiến thi chọn + em chưa có dự kiến (lọc tháng ngay trong SQL), kết luận ở cột `learning_cycles.lich_thi_*`. */
  { trang: 'Danh sách học sinh · Lịch thi', vai: ['QL', 'QT', 'GVCN', 'GVBM', 'TVV', 'CX'], url: '/hoc-vien-lop/lich-thi?thang=2026-10,2026-11' },
  /* PC-GV-A: góc Phân công GV — cả chi nhánh MỘT GET (số câu cố định, không theo số lớp); GV / TVV 403. */
  { trang: 'Danh sách học sinh · Phân công GV', vai: ['QL', 'QT', 'CX', 'GVCN', 'GVBM', 'TVV'], url: '/hoc-vien-lop/phan-cong?branchId={cn}', maChuDich: { GVCN: 403, GVBM: 403, TVV: 403 } },
  /* PR-B: phiếu bàn giao khi đổi GV (MB FT 101, đã xác nhận, chưa chụp — đường tự điền sống, nặng nhất) — số câu không theo số em. */
  { trang: 'Bàn giao đổi GV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/ban-giao-gv/{bgGv}' },
  /* BAN-GIAO-NHAN (05/11): một phiếu chuyển lớp đã xác nhận, đọc theo lệnh — panel tại hồ sơ HV (dải Đã chuyển, thẻ chương, chuông của GV lớp mới). */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT'], url: '/lenh-chuyen/{lenhBg}/ban-giao' },
  { trang: 'Danh sách học sinh', vai: MOI_VAI, url: '/hoc-vien-lop/ids' },   // PR-TD2-b: Trước/Sau của hồ sơ lớp
  { trang: 'Danh sách học sinh', vai: MOI_VAI, url: '/hoc-vien-lop/luu-tru?branchId={cn}' },
  /* GD-16: Lưu trữ — số tab Đã xoá khi mở trang (một câu, chỉ mục học viên) · danh sách Đã xoá khi bấm tab. */
  { trang: 'Lưu trữ', vai: MOI_VAI, url: '/thung-rac/dem?loai=hoc_vien,viec&branchId=1' },
  { trang: 'Lưu trữ · Đã xoá', vai: MOI_VAI, url: '/thung-rac?loai=hoc_vien,viec' },

  // ---------------------------------------------------------------- Hồ sơ lớp (FT)
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/overview' },
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/roster' },
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/roster?chiId=1' },   // PR-TD2-b: Trước/Sau của hồ sơ HV
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/hv-cu' },   // N359 ③: nhóm HV cũ cuối bảng
  /* SV-LOP · UI-HO-SO-LOP: việc theo em + thanh Việc cần làm (GV: /my-work của mình + từng GV dạy lớp — trần đo ở TRAN). */
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/viec-theo-em?chi=toi' },
  { trang: 'Hồ sơ lớp FT', vai: [...MOI_VAI, 'CX'], url: '/classes/{lopFT}/viec-da-xong' },   // 41c: "Đã xong" ở cột Công việc, chỉ gọi khi tắt "Chưa làm"
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/issue-board?category=listening' },
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/phan-tich-lop' },
  /* BAO-CAO-PH: tab Báo cáo PH (một lớp × một đợt) + panel một phần (em + bản ghi đợt này / đợt trước + điểm gốc một câu). */
  { trang: 'Hồ sơ lớp FT', vai: [...MOI_VAI, 'ADMIN', 'TVV'], url: '/classes/{lopFT}/bao-cao-ph' },   // B2-14: TVV mẫu nay cùng chi nhánh lớp (MB) → 200; TVV chi nhánh khác 403 ở `tocDo.run` B2-14
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/bao-cao-ph/phan?phan=listening' },
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/bao-cao-ph/tham-khao' },   // N587: mở cụm Tham khảo lần đầu
  /* LG-13 (H1, H2): "Bạn đã ghi" cả lớp — chỉ gọi khi mở panel viết Báo cáo PH / bàn giao (4 câu, theo em của lớp). */
  { trang: 'Hồ sơ lớp FT', vai: [...MOI_VAI, 'TVV'], url: '/classes/{lopFT}/chu-da-ghi?tu=2026-06-01&den=2026-09-28' },   // B2-14: TVV MB → 200 (TVV chi nhánh khác 403: `tocDo.run` B2-14)
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'GVCN_THUONG'], url: '/classes/{lopThuong}/chu-da-ghi?tu=2026-06-01&den=2026-09-28' },
  /* GD-20a: panel viết Báo cáo PH gọi theo đợt (`?dot=`) — máy chủ tự tính "tháng này" / "đợt này". */
  { trang: 'Hồ sơ lớp FT', vai: ['QL', 'GVCN', 'GVBM'], url: '/classes/{lopFT}/chu-da-ghi?dot=thang:2026-08' },
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/bao-cao-ph' },
  /* BAO-CAO-PH b: Excel một lớp (GV không xuất → 403). */
  { trang: 'Hồ sơ lớp FT', vai: ['QL', 'QT', 'ADMIN', 'GVCN'], url: '/classes/{lopFT}/bao-cao-ph/xuat', maChuDich: { GVCN: 403 } },
  { trang: 'Hồ sơ lớp FT', vai: ['QL', 'QT', 'ADMIN', 'GVCN'], url: '/classes/{lopFT}/bao-cao-ph/xuat?kieu=pdf', maChuDich: { GVCN: 403 } },   // BCPH-PDF
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/bao-cao-ph/phan?phan=writing' },
  /* PR-HVL (7): panel Tuần khai giảng — thêm `coGiuaKhoa` và `tomTatMt` (một câu). */
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/progress' },
  /* PR-HVL (6): danh sách sau một số ở bảng vấn đề / hiệu quả PA — tính lại bằng chính `issueBoard`. */
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/issue-board/o?category=listening&cot=case' },
  /* V8-HSL-2: ô dòng Overall bảng FT — chạy khi MỞ, tính bằng chính `phanTichNhieuLop`. */
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/issue-board/o?category=overall&cot=overall&kind=mt1' },
  /* PR-HVL (5): tab Học viên › Cần hỗ trợ — trần = `/cases?classId=` + 8. */
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/can-ho-tro' },
  /* OV-3c: cách xem Kết quả đầu ra (KQĐR lớp trước, 4 tuần theo đợt) — em · MT0 · Final · Case theo lô. */
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/ket-qua-dau-ra' },
  /* OV-12g: cách xem Góp ý hàng tuần — 4 tuần một câu + cột / GV phân công một câu. */
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/gop-y' },
  /* S12: cách xem Tiến độ trên lớp — MỘT GET mỗi tuần (ô lớp + bài các em); danh sách em dùng lại roster đã tải. */
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/tien-do' },
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/y-thuc' },
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/violations' },
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/cham' },
  /* PR-DL: bảng Điểm theo lớp — danh sách lượt (hồ sơ lớp gọi mỗi lần mở), một lượt MT, danh sách lớp của tab Test (trang web /test/diem-lop). */
  { trang: 'Điểm theo lớp', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/classes/{lopFT}/diem-theo-luot' },
  { trang: 'Điểm theo lớp', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/classes/{lopFT}/diem-theo-luot/mt:2' },
  /* OV-6b2: lớp liên tục MB PET 01 — lượt Checkpoint (quét Checkpoint kế tiếp khi đọc) + Kế hoạch Test cột Checkpoint. */
  { trang: 'Điểm theo lớp', vai: ['QL', 'QT'], url: '/classes/{lopPet}/diem-theo-luot' },
  { trang: 'Điểm theo lớp', vai: ['QL', 'QT'], url: '/classes/{lopPet}/diem-theo-luot/cp:1' },
  { trang: 'Kế hoạch Test', vai: ['QL', 'QT'], url: '/ke-hoach-test/thuong/{lopPet}' },
  /* PR-UX3: ⋮ Xoá lớp / Kết thúc lớp. PR-LUI-b (06/10): Quản lý của lớp cũng xem + Kết thúc được; GV nhận 403 (máy chủ kiểm quyền, không chỉ ẩn nút). */
  {
    trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/classes/{lopFT}/xoa-ket-thuc',
    maChuDich: { GVCN: 403, GVBM: 403, GVCN_THUONG: 403 },
  },
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/cases?classId={lopFT}' },
  /* PR-SL: ⋮ Sửa thông tin học viên — giá trị hiện tại cả lớp; người không có student.edit của lớp nhận 403. */
  { trang: 'Hồ sơ lớp FT', vai: ['QL', 'GVCN'], url: '/classes/{lopFT}/sua-ca-lop' },

  // ---------------------------------------------------------------- Hồ sơ lớp (thường)
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/overview' },
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/roster' },
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/danh-gia-dau-ra' },   // UI-HO-SO-LOP (C17)
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/phan-tich-lop' },
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/can-ho-tro' },
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/gop-y' },
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/tien-do' },
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/y-thuc' },
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/cham' },
  /* PR-LT, Task 5: GVCN_THUONG đọc được kế hoạch Chuyển tiếp lớp (canEdit=false ở đó), không sửa được (chỉ QL/QT gọi POST). */
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/transition' },
  /* DUONG-LUI-2 (N50 câu 7, rà PTA ⑨): lớp đích chi nhánh khác — chỉ tải khi QL mở ô lớp của một em; GVCN 403. */
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/transition/lop-khac', maChuDich: { GVCN_THUONG: 403 } },
  /* PR-K26: bảng Ghi lộ trình tiếp theo cả lớp (⋮ hồ sơ lớp) — đọc theo lô, không tăng theo số em. */
  /* PR-KV: panel Kỳ vọng đầu ra (lớp BE `{lopBe}`) — chỉ Quản lý. */
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopBe}/ky-vong', maChuDich: { GVCN_THUONG: 403 } },
  /* PR-CT (Q30-2): phiếu bàn giao cả lớp nguồn — số câu KHÔNG đổi theo số em (phép kiểm CT 5h). */
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/lenh-chuyen/ban-giao?lop={lopThuong}' },
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/cases?classId={lopThuong}' },

  // ---------------------------------------------------------------- Lịch Test (PR-UX1: gộp Cần chấm)
  { trang: 'Lịch Test', vai: MOI_VAI, url: '/cham/lich-test' },
  { trang: 'Lịch Test', vai: MOI_VAI, url: '/cham/lich-test?phamVi=tat-ca' },
  { trang: 'Lịch Test', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/cham/lich-test?classId={lopFT}' },

  /*
   * {hv} và {case} nằm trong lớp FT (MB FT 101) — GVCN_THUONG (chủ nhiệm MB FOU 12, lớp khác) không có phân công ở
   * lớp/HV này nên bị 403 đúng luật, không đưa vào vai của các dòng dưới.
   */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}/skill-board' },
  /* SV-BAI-LOP: Bài trên lớp của em + lịch sử sửa. */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}/bai-tren-lop' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/lich-su?loai=bai-lop&id={hv}' },
  /* PR-Dọn-a (Q2): ô chọn người theo một em — kiểm STUDENT_VIEW trước, rồi lọc theo phạm vi người xem. */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/ref/nguoi?nhom=giao_vien&studentId={hv}' },
  /* TU-a: nhóm "Tutor" của ô Người dạy PA Tutor (Thêm / Sửa / Xác nhận PA) — một câu đọc tutor + kết luận mới nhất. */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/tutors/chon?paId={paTutor}', maChuDich: { GVBM: 403 } },   // GVBM không dạy kỹ năng của PA: không ghi được
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/cases/{case}' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/cases/{case}/goi-y-bai' },   // Đợt 39b: gợi ý ô "Bài, dạng bài", chỉ gọi khi bấm vào ô
  /* PR-VAI-b (V1/K3-47): dải "n yêu cầu chờ bạn duyệt" của hồ sơ HV — chỉ Quản lý / Quản trị gọi (GVCN 403). */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN'], url: '/yeu-cau?studentId={hv}', maChuDich: { GVCN: 403 } },
  /* PR-Qb (sửa sau rà #75, vấn đề 5) — tab Hành trình, cả giai đoạn mặc định lẫn ?giai-doan=thuong. */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}/hanh-trinh' },
  /* Đợt 43a: tab Hành trình, chỉ gọi khi mở tab; số câu không theo số mốc. */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM', 'TVV', 'BPXL'], url: '/students/{hv}/su-kien' },
  /* PR-TK (TK-7): khối Các lộ trình + ngăn Tổng kết lộ trình đọc từ bản chụp; KHÔNG nạp trong `GET /students/{hv}` (trần 90 câu giữ nguyên). */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}/lo-trinh' },
  /* OV-13j: Lịch sử sửa — GVBM không xem (403). */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}/lich-su-sua', maChuDich: { GVBM: 403 } },
  /* OV-15g: Lịch sử thay đổi — một đường cho mọi đối tượng (hồ sơ HV · lớp · góp ý tuần · nhập HV). */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/lich-su?loai=hv&id={hv}', maChuDich: { GVBM: 403 } },
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/lich-su?loai=lop&id={lopFT}' },
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/lich-su?loai=gop-y&id={lopFT}' },
  { trang: 'Hồ sơ lớp FT', vai: ['QL', 'QT'], url: '/lich-su?loai=nhap-hv&id={lopFT}' },
  /* OV-15i1: ba loại còn lại — thi thật / Bước tiếp (cùng cổng hv: GVBM 403), phân công lớp, ô điểm một lượt. */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/lich-su?loai=thi-that&id={loTrinhHv}', maChuDich: { GVBM: 403 } },
  { trang: 'Hồ sơ lớp FT', vai: MOI_VAI, url: '/lich-su?loai=phan-cong&id={lopFT}' },
  { trang: 'Hồ sơ MT', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/lich-su?loai=o&id={luotHv}' },
  /* HSL-MAY-CHU: trang một lượt lớp thường (một dòng của bảng điểm lớp + lịch sử). */
  { trang: 'Hồ sơ lượt thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/regular/attempts/{luotThuong}' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/lo-trinh/{loTrinhDong}/tong-ket' },
  /* OV-13m: panel Bước tiếp sau thi (đọc trạng thái + quét hẹn bắt đầu). */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/cycles/{loTrinhDong}/buoc-tiep' },
  /* Đợt 40c-2: việc và người nhận dưới ô "Giao việc" của khung Nhập KQ — chỉ khi tích ô. */
  { trang: 'Hồ sơ HV', vai: ['QL', 'TVV', 'GVCN'], url: '/cycles/{loTrinhHv}/buoc-tiep/viec?chon=hoc_tiep' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'TVV', 'GVCN'], url: '/cycles/{loTrinhHv}/buoc-tiep/viec?chon=ket_thuc' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'TVV', 'GVCN'], url: '/cycles/{loTrinhHv}/buoc-tiep/viec?chon=hoc_tiep&tuan={tuanToi}' },
  { trang: 'Hồ sơ HV', vai: ['QL'], url: '/cycles/{loTrinhHv}/buoc-tiep/viec?chon=hoc_tiep&tuan={tuanToi}&lop={lopFtKhac}' },
  /* THI-LAI-1-KN: panel Kết quả thi thật / Sau thi đọc lộ trình + KQ thi thật lần trước (+1 câu). */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/cycles/{loTrinhDong}' },
  /* TL-GV (v20): hộp Tuần dạy khi bấm điểm thi thật — chỉ đọc khi bấm, một request cả 5 kỹ năng. */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/cycles/{loTrinhThi}/tuan-day' },
  { trang: 'Hồ sơ lớp', vai: ['QL', 'QT', 'GVCN', 'GVBM', 'GVCN_THUONG'], url: '/classes/{lopKetThuc}/tong-ket' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}/hanh-trinh?giai-doan=thuong' },
  /* PR-YT4: tab Ý thức của HV (thang, thanh việc, dòng thời gian trộn) — cũng là khung phải của tab lớp khi chọn em. */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}/y-thuc' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}/y-thuc?pham-vi=tat-ca' },
  /* PR-XOA: ⋮ › Xoá học viên — xem trước "những gì sẽ mất", chỉ Quản trị hệ thống. */
  { trang: 'Hồ sơ HV', vai: ['QT', 'QL', 'GVCN'], url: '/students/{hv}/xoa', maChuDich: { GVCN: 403 } },   // OV-12a: QL của em xem / xoá được
  /* PR-LUI-b (5f): panel Học lại — lớp cũ + lộ trình + lớp đang hoạt động kèm sĩ số; chỉ Quản lý / Quản trị của em (GV 403). */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}/hoc-lai/lop-dich', maChuDich: { GVBM: 403 } },
  /* P7 SV-LO-TRINH: "Khi lưu, web sẽ" hộp Tạm dừng / Kết thúc học · panel Lộ trình mới · Quay lại học (em Tạm dừng ở Lưu trữ). */
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}/trang-thai/xem-truoc?ketThuc=1' },
  /* Panel Lộ trình mới + Quay lại học cần em đã thi / tạm dừng — bộ demo đo không có; trần đo ở phép kiểm SV-9b (`prSvLoTrinh.tests.ts`). */
  /* PR-LT: {hv} là em lớp FT nên `lop.laLopThuong=false`, nhưng đường vẫn 200 với mọi vai xem được hồ sơ. */
  /* PR-LT, Q3 → PR-CT (Q30-1): quyền chuyển lớp kiểm Ở LỚP NGUỒN và chỉ Quản lý có (`class.edit`); GVCN, GVBM bị 403. */
  {
    trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/chuyen-lop/lop-dich?studentId={hv}',
    maChuDich: { GVBM: 403 },
  },
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}/chuyen-lop', maChuDich: { GVCN: 403, GVBM: 403 } },
  {
    /* {lopThuong} khác lớp nguồn của {hv} (MB FT 101) — {lopFT} sẽ trùng lớp nguồn, lopDichHopLe từ chối. */
    trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}/chuyen-lop?toClassId={lopThuong}',
    maChuDich: { GVCN: 403, GVBM: 403 },
  },

  // ---------------------------------------------------------------- Danh sách Case
  { trang: 'Danh sách Case', vai: MOI_VAI, url: '/cases' },

  // ---------------------------------------------------------------- Việc cần làm
  { trang: 'Việc cần làm', vai: MOI_VAI, url: '/tasks' },
  /* PR-Qb (sửa sau rà #75, vấn đề 5). */
  { trang: 'Việc cần làm', vai: MOI_VAI, url: '/notifications' },
  { trang: 'Chuông', vai: MOI_VAI, url: '/notifications/trang' },   // N638

  // ---------------------------------------------------------------- Kế hoạch Test (PR-Rc2)
  { trang: 'Kế hoạch Test', vai: MOI_VAI, url: '/ke-hoach-test/lop?branchId={cn}' },
  /* BPXL-1 (N57): trang đầu BPXL = Kế hoạch Test; Công việc (không việc theo luật — 0 câu); Tổng quan MT (không lượt `myWork`). */
  { trang: 'Kế hoạch Test BPXL', vai: ['BPXL'], url: '/demo/session' },
  { trang: 'Kế hoạch Test BPXL', vai: ['BPXL'], url: '/ke-hoach-test/lop' },
  { trang: 'Kế hoạch Test BPXL', vai: ['BPXL'], url: '/ke-hoach-test/ft/{lopFT}' },
  /* VAI-0 (N77): CVXL nhận lớp — đọc người đã nhận (hồ sơ lớp / Kế hoạch Test). */
  { trang: 'Kế hoạch Test BPXL', vai: ['BPXL', 'QL'], url: '/classes/{lopFT}/xep-lich' },
  { trang: 'Công việc BPXL', vai: ['BPXL'], url: '/my-work' },
  { trang: 'Tổng quan MT BPXL', vai: ['BPXL'], url: '/tong-quan/mock-test' },
  {
    trang: 'Kế hoạch Test', vai: ['QL', 'QT', 'GVCN', 'GVBM', 'GVCN_THUONG', 'TVV'], url: '/ke-hoach-test/ft/{lopFT}',
    /* QUYEN-LICH-MT (chủ SP 28/10): GV xem Kế hoạch Test lớp mình dạy / chấm S chéo → 200 (chỉ xem); TVV không dạy lớp nào → vẫn 403. */
    maChuDich: { TVV: 403 },
  },
  /* Đợt 44: hộp "+ MT" (Hồ sơ HV, Kế hoạch Test) — chỉ gọi khi bấm. */
  { trang: 'Kế hoạch Test · MT thêm', vai: ['QL', 'QT', 'BPXL', 'GVBM'], url: '/ke-hoach-test/them-mt/{hv}', maChuDich: { GVBM: 403 } },
  /* N201: ngăn Xếp lịch MT — lưới nhiều lớp một request (cùng `luoiFT` từng lớp). */
  { trang: 'Kế hoạch Test · Xếp lịch MT', vai: ['QL'], url: '/ke-hoach-test/ft?phan={lopFT}' },
  {
    trang: 'Kế hoạch Test', vai: ['QL', 'QT', 'GVCN', 'GVBM', 'GVCN_THUONG', 'TVV'], url: '/ke-hoach-test/thuong/{lopThuong}',
    maChuDich: { TVV: 403 },   // QUYEN-LICH-MT: GV dạy lớp → 200 chỉ xem; TVV → 403
  },
  /* OV-15c (C18): ô tìm lớp / học viên / email — một câu lớp + một câu học viên. */
  { trang: 'Kế hoạch Test', vai: ['QL', 'QT', 'GVCN'], url: '/ke-hoach-test/tim?q=minh&branchId={cn}' },   // QUYEN-LICH-MT: GV tìm trong lớp mình dạy
  /* OV-15c (C21): lịch sử ghi chú lịch thi (ghi chú lớp — một câu quyền lớp + một câu lịch sử). */
  { trang: 'Kế hoạch Test', vai: ['QL', 'QT', 'GVCN'], url: '/ke-hoach-test/ghi-chu/lich-su?classId={lopFT}', maChuDich: { GVCN: 403 } },

  // ---------------------------------------------------------------- Công việc · Vận hành (PR-Ra)
  /* GVCN không vào được tab Vận hành, nhưng `listMgmtTasks` trả `scopeEmpty` chứ không 403 — mã thật là 200. */
  { trang: 'Công việc', vai: ['QL', 'QT', 'GVCN', 'CX'], url: '/mgmt-tasks' },   // VH-1 (N59): CX xem bảng Vận hành
  /* VH-1: hộp Nhóm công việc — một câu nhóm của phạm vi. */
  { trang: 'Công việc', vai: ['QL', 'QT', 'CX'], url: '/mgmt-tasks/nhom' },
  { trang: 'Công việc · Việc lặp', vai: ['QL', 'TVV', 'BPXL'], url: '/viec-lap' },   // Đợt 98 (N640): chỉ việc lặp mình tạo
  { trang: 'Công việc · Việc lặp', vai: ['QL', 'BPXL'], url: '/viec-lap/{khungLap}' },
  { trang: 'Quản trị', vai: ['QT', 'QL'], url: '/mgmt-tasks/nhom?dem=1' },   // N427: Quản trị › Hạng mục (một câu đếm)
  /* VH-1b (N62): khối giao việc N58 (Phụ trách · Hạn · Theo dõi · Mô tả) — panel một việc. */
  { trang: 'Công việc · khối giao việc', vai: ['QL', 'QT', 'TVV'], url: '/giao-viec/bao_ph/{viecBaoPh}' },
  { trang: 'Công việc · khối giao việc Xử lý vi phạm (BAOPH-0)', vai: ['QL', 'QT'], url: '/giao-viec/xu_ly/{emXl}' },
  /* NHẸ HƠN PR-2b: panel Trao đổi với PH — mở một dòng vi phạm thì tải tệp của vi phạm đó (người dùng bấm, một GET mỗi lần mở). */
  { trang: 'Công việc · khối giao việc', vai: ['QL', 'QT', 'TVV'], url: '/attachments?ownerType=violation&ownerId={vp}' },   // B2-14: TVV MB (em của TVV) → 200; TVV chi nhánh khác 403: `tocDo.run` B2-14
  { trang: 'Công việc', vai: ['QL', 'QT'], url: '/mgmt-tasks?hang=qua-han' },
  { trang: 'Công việc', vai: ['QL', 'QT'], url: '/meeting/board' },

  // ---------------------------------------------------------------- PR-XUAT — xem trước Xuất Excel kết quả Test (GVBM không xuất → 403)
  /* Không đo vai GVBM: `USER.GVBM` (GV bộ môn MB FT 101) ở bộ demo kiêm GVCN lớp khác nên được xuất lớp đó (200); 403 của GVBM thuần kiểm ở prXuat.tests.ts. */
  { trang: 'Xuất Excel MT', vai: ['QL', 'QT', 'GVCN'], url: '/xuat-mt/xem-truoc?tg=dot&dot=mt:1,mt:2,mt:3,mt:4,mt:5,mt:6,mt:7,mt:8' },
  { trang: 'Xuất Excel MT', vai: ['GVCN_THUONG'], url: '/xuat-mt/xem-truoc?khung=thuong&tg=dot&dot=giua,cuoi' },

  // ---------------------------------------------------------------- PR-GV — hồ sơ giáo viên + ô danh sách (GV chỉ xem chính mình: GVBM → 403; GVCN và GVCN_THUONG là cùng một người, id 7)
  { trang: 'Hồ sơ GV', vai: MOI_VAI, url: '/giao-vien/{gv}', maChuDich: { GVBM: 403 } },
  { trang: 'Hồ sơ GV', vai: MOI_VAI, url: '/giao-vien/{gv}/viec', maChuDich: { GVBM: 403 } },
  /* UI-HO-SO-GV: `/ket-qua` (mốc gần nhất của lớp) đã xoá — GV nhiều lớp nhất bộ demo (Phạm Thu Trang, id 9 — 18 lớp) đo ở `/chi-so` (bảng Học thuật theo lớp). */
  { trang: 'Hồ sơ GV', vai: ['QL', 'QT'], url: '/giao-vien/9/chi-so' },
  { trang: 'Hồ sơ GV', vai: MOI_VAI, url: '/giao-vien/{gv}/o?cot=chua-nhap', maChuDich: { GVBM: 403 } },
  { trang: 'Hồ sơ GV', vai: MOI_VAI, url: '/giao-vien/{gv}/o?cot=case-mo', maChuDich: { GVBM: 403 } },
  /* GD-15 (GD-4c D3): panel "Việc đang tồn" tại chỗ — đọc khi bấm, CÙNG `myWork` / `viecCuaNguoi` như `/giao-vien/:id/viec` (không câu thêm). */
  { trang: 'Hồ sơ GV', vai: MOI_VAI, url: '/giao-vien/{gv}/o?cot=viec&nhom=case-hoc-thuat&qh=1', maChuDich: { GVBM: 403 } },
  /* Bảng giáo viên của chi nhánh (Tổng quan › Theo lớp › Theo giáo viên): chỉ Quản lý / Quản trị; GVCN → 403. */
  { trang: 'Tổng quan QL', vai: ['QL', 'QT', 'GVCN'], url: '/giao-vien?cn={cn}&ct=ft', maChuDich: { GVCN: 403 } },
  { trang: 'Tổng quan QL', vai: ['QL', 'QT', 'GVCN'], url: '/giao-vien?cn={cn}&ct=thuong', maChuDich: { GVCN: 403 } },
  /* PR-Pb2-a: Hiệu quả PA lọc giáo viên + khoảng tuần (URL Hợp đồng a↔b, link từ hồ sơ GV / bảng giáo viên). */
  { trang: 'Phân tích QL', vai: ['QL', 'QT'], url: '/phan-tich/hieu-qua-pa?gv={gv}&tu=2026-08-31&den=2026-09-14' },
  /* PR-Pb2-a (4): Tổng hợp Test — lớp thường thêm một câu Mini Test cố định (theo lô), không tăng theo số bài. */
  { trang: 'Phân tích QL', vai: ['QL', 'QT'], url: '/phan-tich/tong-hop?ct=ft' },
  { trang: 'Phân tích QL', vai: ['QL', 'QT'], url: '/phan-tich/tong-hop?ct=thuong&theo=dot' },

  // ---------------------------------------------------------------- PR-Pb2-b — bảng Phân tích giáo viên + panel Chấm điểm (QL, QT; GVCN → 403)
  { trang: 'Phân tích GV', vai: ['QL', 'QT', 'GVCN'], url: '/phan-tich/giao-vien?cn={cn}&ct=ft', maChuDich: { GVCN: 403 } },
  { trang: 'Phân tích GV', vai: ['QL', 'QT'], url: '/phan-tich/giao-vien?cn={cn}&ct=thuong&thang=2026-09' },
  /* SỔ NGHĨA VỤ (PR-2): tổng mọi chi nhánh (QT, không cn) · panel một người mọi chi nhánh · panel "Chưa phân công" (gv = 0). */
  { trang: 'Phân tích GV', vai: ['QT'], url: '/phan-tich/giao-vien?ct=ft' },
  { trang: 'Phân tích GV', vai: ['QT'], url: '/phan-tich/giao-vien/o?ct=ft&gv={gv}&cot=viec-dung-han' },
  { trang: 'Phân tích GV', vai: ['QL'], url: '/phan-tich/giao-vien/o?cn={cn}&ct=ft&gv=0&cot=cham-diem' },
  /* PHÂN TÍCH V2 · Giáo viên (đặc tả 6): `v2=1` chỉ phần báo cáo cần; tổng = bảng một chi nhánh × từng chi nhánh (Đạt kỳ vọng, Chưa phân công) · panel Chưa phân công mọi chi nhánh. */
  { trang: 'Phân tích GV', vai: ['QL', 'QT'], url: '/phan-tich/giao-vien?cn={cn}&ct=ft&v2=1' },
  { trang: 'Phân tích GV', vai: ['QL'], url: '/phan-tich/giao-vien?cn={cn}&ct=thuong&v2=1' },
  { trang: 'Phân tích GV', vai: ['QT'], url: '/phan-tich/giao-vien?ct=ft&v2=1' },
  { trang: 'Phân tích GV', vai: ['QT'], url: '/phan-tich/giao-vien/o?ct=ft&gv=0&cot=cham-diem' },
  /* PT-V2 · PR-5: sheet Danh sách của Excel Giáo viên (chỉ gọi lúc bấm Xuất) — một chi nhánh · tất cả chi nhánh; GV bộ môn bị chặn. */
  { trang: 'Phân tích GV', vai: ['QL', 'QT', 'GVBM'], url: '/phan-tich/giao-vien/danh-sach?cn={cn}&ct=ft', maChuDich: { GVBM: 403 } },
  { trang: 'Phân tích GV', vai: ['QT'], url: '/phan-tich/giao-vien/danh-sach?ct=ft' },
  /* BẢNG VẬN HÀNH (mockup v32, spec tuyến quá hạn mục 8): MỘT câu gộp theo người + MỘT câu tên / vai (+ `lamMoiViec` khi sổ việc cũ) · panel việc nạp khi mở. */
  { trang: 'Bảng vận hành', vai: ['QL', 'QT', 'GVCN'], url: '/phan-tich/van-hanh?cn={cn}', maChuDich: { GVCN: 403 } },
  { trang: 'Bảng vận hành', vai: ['QT'], url: '/phan-tich/van-hanh' },
  { trang: 'Bảng vận hành', vai: ['QL'], url: '/phan-tich/van-hanh/viec?cn={cn}&nguoi={gv}' },
  { trang: 'Bảng vận hành', vai: ['QL'], url: '/phan-tich/van-hanh/viec?cn={cn}' },
  { trang: 'Bảng vận hành', vai: ['QL'], url: '/phan-tich/van-hanh/viec?cn={cn}&nguoi=0' },

  // ---------------------------------------------------------------- OV-15e — Báo cáo + Kết quả thi (QL, QT; GVCN → 403) + panel chỉ số GV
  /* Phân tích V2 · Chi nhánh (XM-2): MỘT GET chỉ phần cần — FT một chi nhánh 31 câu / 1 376 dòng trên seed (trước 74 / 3 254), lớp thường 16 / 749; QT 55 câu (Tiến bộ theo từng chi nhánh). */
  { trang: 'Phân tích · Chi nhánh', vai: ['QL', 'QT', 'GVCN'], url: '/tong-quan/v5?ct=ft&baoCao=chi-nhanh&kieu=tuan&tu=2026-08-31&den=2026-09-27', maChuDich: { GVCN: 403 } },
  { trang: 'Phân tích · Chi nhánh', vai: ['QL', 'QT'], url: '/tong-quan/v5?ct=thuong&baoCao=chi-nhanh&kieu=tuan&tu=2026-08-31&den=2026-09-27' },
  { trang: 'Phân tích · Chi nhánh', vai: ['QT'], url: '/tong-quan/v5?ct=ft&baoCao=chi-nhanh&branchId={cn}&kieu=tuan&tu=2026-08-31&den=2026-09-27' },
  { trang: 'Phân tích · panel Chi nhánh', vai: ['QL', 'QT'], url: '/tong-quan/chi-nhanh-v2/o?ct=ft&o=vao&kieu=tuan&tu=2026-08-31&den=2026-09-27' },
  { trang: 'Phân tích · panel Chi nhánh', vai: ['QL', 'QT'], url: '/tong-quan/chi-nhanh-v2/o?ct=ft&o=chua-co-kq' },
  /* PTA rà #1408: Cuối khoá lớp thường theo EM — panel một dải (mỗi em một bài, % tổng). */
  { trang: 'Phân tích · panel Chi nhánh', vai: ['QL', 'QT'], url: '/tong-quan/chi-nhanh-v2/o?ct=thuong&o=ck-dat&khoa=tong&kieu=tuan&tu=2026-08-31&den=2026-09-27' },
  { trang: 'Phân tích · panel Chi nhánh', vai: ['QL', 'QT'], url: '/phan-tich/bao-cao/o?ct=ft&o=tien-bo:tat-ca&kieu=tuan&tu=2026-08-31&den=2026-09-27' },
  { trang: 'Phân tích · panel Chi nhánh', vai: ['QL', 'QT'], url: '/phan-tich/thi-that/o?o=tong:co-target&kieu=tuan&tu=2026-07-06&den=2026-09-20' },
  { trang: 'Phân tích · panel Chi nhánh', vai: ['QL', 'QT'], url: '/phan-tich/tong-hop/o?ct=thuong&theo=lop&khoa=tong&cot=dat-test&kieu=tuan&tu=2026-08-31&den=2026-09-27' },
  { trang: 'Phân tích QL', vai: ['QL', 'QT'], url: '/phan-tich/bao-cao/o?ct=ft&o=bai-qua-han' },
  { trang: 'Phân tích QL', vai: ['QL', 'QT', 'GVCN'], url: '/phan-tich/ket-qua-thi?loai=mock&xep=sos&kieu=tuan&tu=2026-07-06&den=2026-09-20', maChuDich: { GVCN: 403 } },
  { trang: 'Phân tích QL', vai: ['QL', 'QT'], url: '/phan-tich/ket-qua-thi?loai=thi-that&kieu=tuan&tu=2026-07-06&den=2026-09-20' },
  /* PR-4 THI-THAT: tab Thi thật — danh sách + Tổng · Từng kỹ năng · Theo GV (QL / QT / CX; TVV không chạy 2 câu Theo GV); panel ô chỉ khi bấm. */
  { trang: 'Phân tích QL', vai: ['QL', 'QT', 'GVCN', 'TVV', 'CX'], url: '/phan-tich/thi-that?kieu=tuan&tu=2026-07-06&den=2026-09-20', maChuDich: { GVCN: 403, TVV: 403 } },   // SUA-2211-B: TVV không Phân tích
  { trang: 'Phân tích · panel thẻ', vai: ['QL', 'QT'], url: '/phan-tich/thi-that/o?o=kn:w:fail&kieu=tuan&tu=2026-07-06&den=2026-09-20' },
  /* GD-12b-a: panel ô "Sắp thi · còn SOS" (đọc khi bấm — cùng `tapSapThiSos` với ô kèm `/phan-tich/thi-that`). */
  { trang: 'Phân tích · panel thẻ', vai: ['QL', 'QT', 'TVV', 'CX'], url: '/phan-tich/thi-that/o?o=sap-thi&kieu=tuan&tu=2026-07-06&den=2026-09-20', maChuDich: { TVV: 403 } },
  { trang: 'Phân tích · panel thẻ', vai: ['QL', 'QT', 'TVV'], url: '/phan-tich/thi-that/o?o=gv:{gv}:w1:hv&kieu=tuan&tu=2026-07-06&den=2026-09-20', maChuDich: { TVV: 403 } },
  { trang: 'Phân tích GV', vai: ['QL', 'QT'], url: '/phan-tich/giao-vien/o?cn={cn}&ct=ft&gv={gv}&cot=ghi-pa' },
  /* DEM-QUA-HAN b: ô Chấm Test đúng hạn mở panel số chung (dòng việc) thay panel Chấm điểm riêng. */
  { trang: 'Phân tích GV', vai: ['QL', 'QT'], url: '/phan-tich/giao-vien/o?cn={cn}&ct=ft&gv={gv}&cot=cham-diem' },
  /* PT-PANEL (PR-1, 05/11): panel BẢNG có điểm — chỉ khi MỞ; dòng lượt + điểm theo lô (`dongLuotDiemCua`). */
  { trang: 'Phân tích · panel bảng', vai: ['QL', 'QT'], url: '/phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=kn:listening' },
  { trang: 'Phân tích · panel bảng', vai: ['QL', 'QT'], url: '/phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=luot' },
  { trang: 'Phân tích · panel bảng', vai: ['QL', 'QT'], url: '/phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=st-giu' },   // N426: hai lượt mỗi dòng, một lần gọi
  /* PT-LOP-THUONG (PR-2): panel bài lớp thường + Đạt Test GV lớp thường. */
  { trang: 'Phân tích · panel bảng', vai: ['QL', 'QT'], url: '/phan-tich/tong-hop/o?ct=thuong&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=luot' },
  { trang: 'Phân tích · panel bảng', vai: ['QL', 'QT'], url: '/phan-tich/giao-vien/o?cn={cn}&ct=thuong&gv={gv}&tu=2026-03-02&den=2026-09-14&cot=ket-qua' },
  { trang: 'Phân tích · panel bảng', vai: ['QL', 'QT'], url: '/phan-tich/bao-cao/o?ct=ft&branchId={cn}&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=tien-bo:writing1:tang' },
  { trang: 'Phân tích · panel bảng', vai: ['QL', 'QT'], url: '/phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=dat-mt' },
  { trang: 'Phân tích · panel bảng', vai: ['QL', 'QT'], url: '/phan-tich/giao-vien/o?cn={cn}&ct=ft&gv={gv}&tu=2026-03-02&den=2026-09-14&cot=tien-bo' },
  { trang: 'Phân tích · panel bảng', vai: ['QL', 'QT'], url: '/phan-tich/giao-vien/o?cn={cn}&ct=ft&gv={gv}&tu=2026-03-02&den=2026-09-14&cot=dat-mt' },
  { trang: 'Phân tích · panel bảng', vai: ['QL', 'QT'], url: '/phan-tich/giao-vien/o?cn={cn}&ct=ft&gv={gv}&cot=hv-chu-y' },
  { trang: 'Phân tích · panel bảng', vai: MOI_VAI, url: '/giao-vien/{gv}/chi-so/o?cot=tien-bo&tu=2026-06-22&den=2026-09-14', maChuDich: { GVBM: 403 } },
  /* V8-PT-2: panel thẻ chỉ số — chỉ gọi khi MỞ (0 câu khi vẽ); đường vẽ `/phan-tich/*` giữ trần cũ. */
  { trang: 'Phân tích · panel thẻ', vai: ['QL', 'QT'], url: '/phan-tich/ket-qua-thi/o?loai=mock&o=dat&kieu=tuan&tu=2026-07-06&den=2026-09-20' },
  { trang: 'Phân tích · panel thẻ', vai: ['QL', 'QT'], url: '/phan-tich/ket-qua-thi/o?loai=thi-that&o=luot&kieu=tuan&tu=2026-07-06&den=2026-09-20' },
  { trang: 'Phân tích · panel thẻ', vai: ['QL', 'QT'], url: '/phan-tich/hieu-qua-pa/o?dong=tong&cot=pa' },
  { trang: 'Phân tích · panel thẻ', vai: ['QL', 'QT'], url: '/phan-tich/y-thuc/o?dong=tong&cot=lop' },
  /* PT-VP-PA (PR-3): panel vi phạm (dòng đủ cột) + Việc đúng hạn của GV (nghĩa vụ ghi kết quả PA). */
  { trang: 'Phân tích · panel bảng', vai: ['QL', 'QT'], url: '/phan-tich/y-thuc/o?dong=tong&cot=vi-pham' },
  { trang: 'Phân tích · panel bảng', vai: ['QL', 'QT'], url: '/phan-tich/giao-vien/o?cn={cn}&ct=ft&gv={gv}&cot=viec-dung-han' },
  // ---------------------------------------------------------------- SV-SO2 — hồ sơ GV theo kỳ (GV tự xem / QL / QT), Đạt MT, Thi tháng này; khoảng ~29 tuần (P9 không trần)
  { trang: 'Hồ sơ GV', vai: MOI_VAI, url: '/giao-vien/{gv}/chi-so', maChuDich: { GVBM: 403 } },
  { trang: 'Hồ sơ GV', vai: MOI_VAI, url: '/giao-vien/{gv}/chi-so?tu=2026-03-02&den=2026-09-14', maChuDich: { GVBM: 403 } },
  { trang: 'Hồ sơ GV', vai: MOI_VAI, url: '/giao-vien/{gv}/chi-so/o?cot=cham-diem', maChuDich: { GVBM: 403 } },
  { trang: 'Hồ sơ GV', vai: MOI_VAI, url: '/giao-vien/{gv}/chi-so/o?cot=ket-qua&tu=2026-03-02&den=2026-09-14', maChuDich: { GVBM: 403 } },
  { trang: 'Phân tích QL', vai: ['QL', 'QT', 'GVCN'], url: '/phan-tich/bao-cao/o?ct=ft&o=dat-mt', maChuDich: { GVCN: 403 } },
  { trang: 'Phân tích QL', vai: ['QL', 'QT', 'GVCN'], url: '/phan-tich/bao-cao/o?ct=ft&o=thi-thang-nay', maChuDich: { GVCN: 403 } },
  { trang: 'Phân tích QL', vai: ['QL', 'QT', 'GVCN'], url: '/phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=kq-mt:mt2:dat', maChuDich: { GVCN: 403 } },   // SV-SO3
  { trang: 'Tổng quan QT / CX · panel Đạt Target thi thật', vai: ['QT', 'CX', 'QL'], url: '/phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=dat-target-thi' },   // O-TQ-BAM
  { trang: 'Phân tích QL', vai: ['QL', 'QT', 'GVCN'], url: '/phan-tich/bao-cao/ket-qua-mt?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20', maChuDich: { GVCN: 403 } },   // SV-SO3
  { trang: 'Phân tích GV', vai: ['QL', 'QT'], url: '/phan-tich/giao-vien?cn={cn}&ct=ft&tu=2026-03-02&den=2026-09-14' },
  /* SUA-NHO-QUYEN: Quản trị › Tài khoản — bốn câu mỗi tài khoản gom thành một câu mỗi bảng. */
  { trang: 'Quản trị', vai: ['QT'], url: '/admin/accounts' },
  /* GIAM-DOC-0611: đường GET web đang gọi mà chưa có ở đây (từ #1025 + panel cũ chưa đo). */
  { trang: 'Chung', vai: MOI_VAI, url: '/ref/periods' },
  /* N369: ảnh đại diện — một câu cho cả app, tải một lần mỗi lần mở. */
  { trang: 'Chung', vai: MOI_VAI, url: '/anh-nguoi' },
  { trang: 'Hồ sơ lớp FT · Ý thức', vai: MOI_VAI, url: '/classes/{lopFT}/phoi-hop-sos' },
  { trang: 'Hồ sơ lớp FT · Ý thức', vai: ['QL', 'GVCN'], url: '/classes/{lopFT}/y-thuc/lo' },
  { trang: 'Hồ sơ HV', vai: MOI_VAI, url: '/students/{hv}/phoi-hop-sos' },
  { trang: 'Hồ sơ HV', vai: MOI_VAI, url: '/students/{hv}/s-expert' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'GVCN'], url: '/cycles/{loTrinhHv}/suggested-mocks' },
  { trang: 'Danh sách học sinh · Lịch thi', vai: ['QL', 'GVCN'], url: '/hoc-vien-lop/lich-thi/{loTrinhHv}/lich-su' },
  { trang: 'Hồ sơ lớp FT · Báo cáo PH', vai: ['QL', 'QT'], url: '/bao-cao-ph/lop?branchId={cn}' },
  { trang: 'Hồ sơ lớp FT', vai: ['QL', 'QT'], url: '/classes/{lopFT}/teachers' },
  { trang: 'Tổng quan V5 · panel', vai: ['ADMIN'], url: '/tong-quan/gv-tre' },
  { trang: 'Tổng quan V5 · panel', vai: ['QL', 'QT'], url: '/tong-quan/gv-tre?gv={gv}' },
  /* 40a-1: khối Thiếu điểm đầu trang Test (chi nhánh của Head · mọi chi nhánh của Quản trị · lớp chủ nhiệm) + dòng đầu hồ sơ Lớp. */
  { trang: 'Lịch Test · Thiếu điểm', vai: ['QL', 'QT', 'GVCN'], url: '/cham/thieu-diem' },
  { trang: 'Hồ sơ lớp FT · Thiếu điểm', vai: ['QL', 'GVCN'], url: '/cham/thieu-diem?classId={lopFT}' },
  { trang: 'Lịch Test', vai: ['QL', 'GVCN'], url: '/cham/lich-test/qua-han' },
  /* 41a: bài quá 30 ngày — panel (Test, Lưu trữ › Công việc). */
  { trang: 'Lưu trữ · Bài quá 30 ngày', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/cham/qua-30-ngay?rows=1' },
  /* TD-CHAM (17/11): web gửi khung đang xem (chờ Lịch Test về) — khung FT chỉ nạp nợ điểm lớp FT. */
  { trang: 'Lịch Test', vai: ['QL', 'GVCN'], url: '/cham/lich-test/qua-han?khung=ft' },
  { trang: 'Quản trị', vai: ['QT'], url: '/admin/mo-sua-lich-test' },
  /* CAU-HINH-CASE-SOS: tab Case & SOS — bản đang dùng (1 câu) + 30 dòng nhật ký + đếm "đang dùng" (1 câu UNION). QL chỉ xem. */
  { trang: 'Quản trị', vai: ['QT', 'QL'], url: '/admin/cau-hinh-case-sos' },
  /* QTV2-QUYEN: tab Quyền & nhật ký — nhật ký chung (thay /admin/overview) + đơn vị báo cáo ở tab Chi nhánh. */
  { trang: 'Quản trị', vai: ['QT', 'QL'], url: '/admin/nhat-ky' },
  { trang: 'Quản trị', vai: ['QT', 'QL'], url: '/admin/nhat-ky?muc=chi-nhanh' },
  { trang: 'Quản trị', vai: ['QT', 'QL'], url: '/admin/don-vi' },
  /* QTV2-CAU-HINH: cột Nhật ký của tab cấu hình — 8 dòng, không đọc danh sách người. */
  { trang: 'Quản trị', vai: ['QT', 'QL'], url: '/admin/nhat-ky?muc=chi-nhanh&gioi-han=8' },
  /* QTV2-HAN: tab Hạn mặc định — bản đang dùng (nhớ đệm) + 30 lần đổi; cột Nhật ký 8 dòng. */
  { trang: 'Quản trị', vai: ['QT', 'QL'], url: '/admin/cau-hinh/han' },
  { trang: 'Quản trị', vai: ['QT', 'QL'], url: '/admin/nhat-ky?muc=han&gioi-han=8' },
  { trang: 'Quản trị', vai: ['QT', 'QL'], url: '/admin/nhat-ky?muc=hang-muc&gioi-han=8' },   // N427
  /* QTV2-BAND: tab Band & ngưỡng — hai khối (bản đang dùng nhớ đệm + 30 lần đổi) + cột Nhật ký mục Band 8 dòng. */
  { trang: 'Quản trị', vai: ['QT', 'QL'], url: '/admin/cau-hinh/ky-vong-ft' },
  { trang: 'Quản trị', vai: ['QT', 'QL'], url: '/admin/cau-hinh/nguong-thuong' },
  { trang: 'Quản trị', vai: ['QT', 'QL'], url: '/admin/nhat-ky?muc=band&gioi-han=8' },
  /* TD-QUET (17/11, đề xuất 2): hồ sơ lớp một GET — các phần trang mở gọi cùng lúc, đọc chung trong một request. */
  /* B2-14 (TURSO-5): đo đúng HAI lời gọi gộp trang gửi (`ClassOverviewPage` — tải trước tab Học viên · phần sau khi có `overview`; phần sau đo tập lớn nhất
     mọi vai, vai nào trang không gửi phần nào thì trang thật nhẹ hơn) — trước đo MỘT URL gộp 7 phần trang không bao giờ gửi. */
  { trang: 'Hồ sơ lớp FT', vai: [...MOI_VAI, 'TVV', 'CX', 'ADMIN'], url: '/classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1' },
  { trang: 'Hồ sơ lớp FT', vai: [...MOI_VAI, 'TVV', 'CX', 'ADMIN'], url: '/classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases' },
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1' },
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/classes/{lopThuong}/ho-so?phan=viecCuaToi,xoaKetThuc' },
  /* R3-T4 / T5 (rà 24/11): lưu xong ở hồ sơ lớp — phần đang hiện tải lại theo hai bó gộp (`gopKhiVoHieu`): tab Học viên = hai URL mở trang (không `cases`) · tab Ý thức (không bảng điểm). */
  /* R3-T3 (rà 24/11): bó phần 2 gửi cùng lúc phần 1 (`tuy=1`: phần không áp dụng / 403 → 204, không gọi lẻ). */
  { trang: 'Hồ sơ lớp FT', vai: ['QL', 'GVCN', 'GVBM'], url: '/classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases&tuy=1' },
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'GVCN_THUONG'], url: '/classes/{lopThuong}/ho-so?phan=viecCuaToi,xoaKetThuc,cases&tuy=1' },
  { trang: 'Hồ sơ lớp FT · sau lưu', vai: ['QL', 'GVCN'], url: '/classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc' },
  { trang: 'Hồ sơ lớp FT · sau lưu Ý thức', vai: ['QL', 'GVCN'], url: '/classes/{lopFT}/ho-so?phan=overview,roster' },
  /* TD-QUET (17/11): GET còn thiếu trong bảng đo (đo toàn bộ trên bản chép thật — docs/superpowers/specs/2026-11-17-toc-do/do-toan-bo.md) — có trần để không tăng âm thầm. */
  { trang: 'Chung', vai: ['QL', 'QT', 'GVCN'], url: '/ref/period-window' },
  { trang: 'Chung', vai: ['QL', 'QT'], url: '/ref/users' },
  { trang: 'Chung', vai: ['QL', 'QT'], url: '/ref/teachers' },
  { trang: 'Chung', vai: ['QL', 'QT'], url: '/ref/teachers?branchId={cn}' },
  { trang: 'Chung', vai: ['QL', 'QT', 'GVCN'], url: '/ref/programmes' },
  { trang: 'Chung', vai: ['QL', 'QT'], url: '/ref/routes' },
  { trang: 'Chung', vai: ['QL', 'QT', 'GVCN'], url: '/ref/bang-quy-doi' },
  { trang: 'Chung · tìm', vai: ['QL', 'QT', 'GVCN'], url: '/tim/giao-vien?q=ng' },
  { trang: 'Chung', vai: ['QL', 'QT', 'GVCN'], url: '/auth/branches' },
  { trang: 'Chung', vai: ['QL', 'GVCN'], url: '/me/profile' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/attempts?studentId={hv}' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/attempts/{luotHv}' },
  /* Đợt 9: tuần chọn sẵn ở ô "Thi tuần" (mở hộp nhập điểm của phần đã huỷ). */
  { trang: 'Nhập điểm', vai: ['QL', 'QT', 'GVCN'], url: '/attempts/{luotHv}/tuan-thi/listening' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}/violations' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/violations/similar?studentId={hv}&category=homework' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN'], url: '/students/{hv}/cycles' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/cycles/{loTrinhHv}/han-sau-thi' },
  { trang: 'Hồ sơ HV', vai: ['QL', 'QT', 'GVCN', 'GVBM'], url: '/students/{hv}/case-topics' },
  { trang: 'Hồ sơ lớp FT', vai: ['QL', 'QT', 'GVCN'], url: '/classes/{lopFT}/issue-board/needs-evaluation?category=academic' },
  { trang: 'Hồ sơ lớp FT', vai: ['QT'], url: '/classes/{lopChuaGhi}/phan-tich-lop/needs-evaluation' },   // 39c: lớp mẫu có PA chưa ghi kết quả (lớp trên có 0 dòng nên không đo được danh sách)
  { trang: 'Hồ sơ lớp thường', vai: ['QL', 'QT', 'GVCN_THUONG'], url: '/regular/classes/{lopThuong}/sheet' },
  { trang: 'Quản trị', vai: ['QT'], url: '/admin/permissions/matrix' },
  { trang: 'Quản trị', vai: ['QT'], url: '/admin/routes' },
  { trang: 'Quản trị', vai: ['QT'], url: '/admin/programmes' },
  { trang: 'Quản trị', vai: ['QT'], url: '/admin/programmes/xem-truoc-nguong?code=FOU&nguongDat=95&apCho=chay' },   // Đợt 80b câu 9
  { trang: 'Quản trị', vai: ['QT'], url: '/admin/chi-nhanh' },
  { trang: 'Quản trị', vai: ['QT'], url: '/admin/bang-quy-doi' },
];

/**
 * TRẦN CÂU SQL (PR-TD Task 5, Q6) — khoá `vai + ' ' + url` (url đã thay id thật, đúng như `tocDo.run.ts` in ra ở
 * "Bảng đo"). Cách đếm: `get`/`run`/`iterate` (không `all` — xem `db.ts`). Cách tính trần, chốt trên số đo NGAY SAU
 * Task 4 (bộ demo gốc, chưa nhân dữ liệu): `max(sau + 10, ⌈sau × 1.3⌉)`, và trần cứng `100`.
 *
 * PR SAU làm một đường tăng số câu PHẢI nâng trần ở đây KÈM LÝ DO trong Nhật ký của PR đó — không âm thầm sửa số.
 * Đường mới thêm vào `DUONG_DO` mà chưa có trong bảng này thì phép kiểm trần bỏ qua (chưa có mốc để so).
 *
 * PR-TD2-d (07/10): phiên + quyền 6 câu → 1 câu (mọi đường −5). Mọi trần đo lại: min(trần cũ, max(đo+10, ⌈đo×1,3⌉)) —
 * số "đo …" trong chú thích từng dòng dưới đây là số đo CŨ, trước TD2-d.
 */
export const TRAN: Record<string, number> = {
  'QL /cham/qua-30-ngay?rows=1': 6, 'QT /cham/qua-30-ngay?rows=1': 6, 'GVCN /cham/qua-30-ngay?rows=1': 6, 'GVBM /cham/qua-30-ngay?rows=1': 6,   // Đợt 41a: đo 5 · 6 · 5 · 5; phiếu chốt tối đa 6, không theo số dòng
  'QL /cham/thieu-diem': 21, 'QT /cham/thieu-diem': 22, 'GVCN /cham/thieu-diem': 21, 'QL /cham/thieu-diem?classId={lopFT}': 21, 'GVCN /cham/thieu-diem?classId={lopFT}': 21,   // Đợt 40a-1: đo 11 (Quản trị 12) → max(đo + 10, ⌈đo × 1,3⌉)
  /* 41c "Đã xong" ở cột Công việc của lớp (chỉ khi tắt "Chưa làm"). Đợt 48 lượt 2 (chỉ đọc HV của lớp): đo QL 29 · GVCN 31 · GVBM 27 · CX 30. */
  'QL /classes/{lopFT}/viec-da-xong': 39, 'GVCN /classes/{lopFT}/viec-da-xong': 41, 'GVBM /classes/{lopFT}/viec-da-xong': 37, 'CX /classes/{lopFT}/viec-da-xong': 40,
  'QL /giao-viec-khoa/khai_bac?khoa=khai_bac:{lopFT}': 15, 'QT /giao-viec-khoa/khai_bac?khoa=khai_bac:{lopFT}': 15,   // Đợt 3 · Việc 8: đo 5 (QL, QT)
  'QL /ghi-de/khai_bac?khoa=khai_bac:{lopFT}': 21, 'QT /ghi-de/khai_bac?khoa=khai_bac:{lopFT}': 21,   // N154 PR2: đo 11 · 11 (hộp Đổi người — nạp vai từng ứng viên) → max(đo + 10, ⌈đo × 1,3⌉)
  /* LOC-TVV (28/11): TVV mặc định lọc em của mình (+1 câu em của TVV: 19, bỏ lọc 18) · quá hạn TVV 8 → 9 · CX + ô chọn TVV 22 → 24 · Head chọn TVV 21 ·
     lưới lớp lọc TVV 12 → 14 (TVV 12) → đo + 10. */
  'TVV /cham/lich-test?tvv=all': 28, 'QL /cham/lich-test?tvv={tvv}': 31, 'CX /cham/lich-test?tvv={tvv}': 31, 'QL /cham/lich-test/qua-han?tvv={tvv}': 19,
  'QL /classes/{lopFT}/cham?tvv={tvv}': 24, 'TVV /classes/{lopFT}/cham?tvv={tvv}': 22,
  /* R3-T3 (24/11): bó phần 2 hồ sơ lớp gửi cùng lúc phần 1 (`tuy=1`). */
  'QL /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases&tuy=1': 82,   // đo 73   // TOC-4: đo QL 74 → 61 (trần −13)
  'GVCN /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases&tuy=1': 79, /* 41c: việc cả lớp, đo 69 */   // đo 44
  'GVBM /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases&tuy=1': 50,   // đo 38
  'QL /classes/{lopThuong}/ho-so?phan=viecCuaToi,xoaKetThuc,cases&tuy=1': 75,   // đo 67   // TOC-4: đo QL 67 → 54 (trần −13)
  'GVCN_THUONG /classes/{lopThuong}/ho-so?phan=viecCuaToi,xoaKetThuc,cases&tuy=1': 69, /* 41c: việc cả lớp, đo 59 */   // đo 37
  /* R3-T4 / T5 (24/11): bó gộp sau lưu ở hồ sơ lớp (trước 6 GET lẻ 145 câu QL tab Học viên → 2 GET 125; Ý thức "Đã xem" 9 GET 178 → 5 GET 152). */
  'QL /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc': 78,   // đo 70   // TOC-4: đo QL 71 → 58 (trần −13)
  'GVCN /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc': 76, /* 41c: việc cả lớp, đo 66 */   // đo 41
  'QL /classes/{lopFT}/ho-so?phan=overview,roster': 64,   // đo 49
  'GVCN /classes/{lopFT}/ho-so?phan=overview,roster': 67,   // đo 51
  'QL /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 55,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 45
  'GVCN /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 73,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 67
  'GVBM /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 73,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 67
  'GVCN_THUONG /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 73,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 67
  'QT /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 54,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 44
  'TVV /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 54,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 44
  'CX /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 53,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 43
  'ADMIN /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 55,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 45
  'QL /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 81,   // B2-14 (TURSO-5): URL trang gửi, đo 72   // TOC-4: đo QL 74 → 61 (trần −13)
  'GVCN /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 79, /* 41c: việc cả lớp, đo 69 */   // B2-14 (TURSO-5): URL trang gửi, đo 44
  'GVBM /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 50,   // B2-14 (TURSO-5): URL trang gửi, đo 38
  'GVCN_THUONG /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 79, /* 41c: việc cả lớp, đo 69 */   // B2-14 (TURSO-5): URL trang gửi, đo 44
  'QT /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 81,   // B2-14 (TURSO-5): URL trang gửi, đo 72   // TOC-4: đo QT 73 → 60 (trần −13)
  'TVV /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 25,   // B2-14 (TURSO-5): URL trang gửi, đo 15
  'CX /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 45, /* 41c: nhóm SOS, vi phạm, PH của lớp, đo 35 */   // B2-14 (TURSO-5): URL trang gửi, đo 24   // TOC-4: đo CX 24 → 11 (trần −13)
  'ADMIN /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 32,   // B2-14 (TURSO-5): URL trang gửi, đo 22
  'QL /classes/{lopThuong}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 79,   // B2-14 (TURSO-5): URL trang gửi, đo 64
  'QT /classes/{lopThuong}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 77,   // B2-14 (TURSO-5): URL trang gửi, đo 63
  'GVCN_THUONG /classes/{lopThuong}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 80,   // B2-14 (TURSO-5): URL trang gửi, đo 65
  'QL /classes/{lopThuong}/ho-so?phan=viecCuaToi,xoaKetThuc': 73,   // B2-14 (TURSO-5): URL trang gửi, đo 66   // TOC-4: đo QL 67 → 54 (trần −13)
  'QT /classes/{lopThuong}/ho-so?phan=viecCuaToi,xoaKetThuc': 75,   // B2-14 (TURSO-5): URL trang gửi, đo 67   // TOC-4: đo QT 67 → 54 (trần −13)
  'GVCN_THUONG /classes/{lopThuong}/ho-so?phan=viecCuaToi,xoaKetThuc': 69, /* 41c: việc cả lớp, đo 59 */   // B2-14 (TURSO-5): URL trang gửi, đo 37
  'GVCN /tong-quan/lop-toi-day/hai-khoi?gon=1': 35,   // B2-14 (TURSO-5): URL trang gửi, đo 25
  'GVBM /tong-quan/lop-toi-day/hai-khoi?gon=1': 35,   // B2-14 (TURSO-5): URL trang gửi, đo 25
  'GVCN_THUONG /tong-quan/lop-toi-day/hai-khoi?gon=1': 35,   // B2-14 (TURSO-5): URL trang gửi, đo 25
  /* GV-1 (N58): tab "Đang theo dõi" — đo 2–3 câu (phiên + MỘT câu theo dõi) → đo + 10. /my-work mọi vai: +1 câu (việc giao cho tôi, UNION ALL), +0 dòng — trần cũ đủ. */
  /* GV-2: ô giao việc — 1 câu tìm (+ quyền), trần 4 / lần gõ. */
  'QL /ref/nguoi?nhom=giao_viec&chiNhanh={cn}': 4, 'QL /ref/nguoi?q=ng&nhom=giao_viec&chiNhanh={cn}': 4, 'QT /ref/nguoi?nhom=giao_viec&chiNhanh={cn}': 4, 'QT /ref/nguoi?q=ng&nhom=giao_viec&chiNhanh={cn}': 4, 'TVV /ref/nguoi?nhom=giao_viec&chiNhanh={cn}': 4, 'TVV /ref/nguoi?q=ng&nhom=giao_viec&chiNhanh={cn}': 4, 'CX /ref/nguoi?nhom=giao_viec&chiNhanh={cn}': 4, 'CX /ref/nguoi?q=ng&nhom=giao_viec&chiNhanh={cn}': 4,
  'QL /my-work/nguoi-chon': 68, 'QT /my-work/nguoi-chon': 69, 'GDCN /my-work/nguoi-chon': 68, 'LEADTVV /my-work/nguoi-chon': 69,   // N141 (v34): đo 58–59 (= một lần dựng "Tất cả" của người xem + hai câu danh sách người; chỉ khi mở hộp chọn) → đo + 10
  'QL /my-work/da-xong': 31, 'QT /my-work/da-xong': 32, 'GVCN /my-work/da-xong': 32, 'GVBM /my-work/da-xong': 32, 'TVV /my-work/da-xong': 31, 'CX /my-work/da-xong': 32, 'ADMIN /my-work/da-xong': 31, 'GVCN /my-work/da-xong?q=ng': 33,   // N142 (v34): đo 21–22 câu (= vua-xong — cùng `viecXongCua`, cửa sổ 30 ngày; tìm +1 câu mã HV) → đo + 10
  'QL /my-work/da-xong?cu=1': 29, 'GVCN /my-work/da-xong?cu=1': 30, 'GVBM /my-work/da-xong?cu=1': 30,   // N142 Lưu trữ › Công việc (trống Từ = mọi ngày): đo 19–20 → đo + 10
  'ADMIN /my-work/da-xong?nguoi=tat-ca': 39,   // N539 ⑯: như Head
  'QL /my-work/da-xong?nguoi=tat-ca': 39, 'QT /my-work/da-xong?nguoi=tat-ca': 41, 'CX /my-work/da-xong?nguoi=tat-ca': 40, 'QL /my-work/da-xong?nguoi=gv': 40, 'QT /my-work/da-xong?nguoi=gv': 41,   // N274 (PR-59): đo 29–31 (một người 26–28: + câu tập người, tên người làm) → đo + 10
  'QL /my-work/mo?khoa=yt_xu_ly:{hv}': 41, 'QT /my-work/mo?khoa=yt_xu_ly:{hv}': 43, 'GVCN /my-work/mo?khoa=yt_xu_ly:{hv}': 42,   // N251 ① (PR-38a) mở việc theo khoá: đo 33–35 câu (Đã hoàn thành mọi ngày + đọc việc giao) → đo + 8
  'QL /my-work/mo?khoa=ban_giao_mon:{lopFT}:listening': 38, 'QT /my-work/mo?khoa=ban_giao_mon:{lopFT}:listening': 40, 'GVCN /my-work/mo?khoa=ban_giao_mon:{lopFT}:listening': 38,   // PR-38c Bàn giao môn theo khoá: đo 30 / 32 / 30 câu → đo + 8
  'QL /my-work/vua-xong': 29, 'QT /my-work/vua-xong': 30, 'GVCN /my-work/vua-xong': 30, 'GVBM /my-work/vua-xong': 30, 'TVV /my-work/vua-xong': 29, 'CX /my-work/vua-xong': 30, 'ADMIN /my-work/vua-xong': 29,   // CV-M2b: đo 13–14 câu (`viecXongCn` 7 câu + chi nhánh + phiên; không theo số việc) · VX-DU: 19–20 (+ Kết quả PA 1 + người giữ 3 · sổ chấm 1 · việc tay 1 · bảng lớp 1) → đo + 10
  /* N204 H1 (chủ SP 11/12): khung Chuyển lớp của người ra lệnh rời "Của tôi" sang Đang theo dõi — QL dựng thêm tuyến lô khung của mình: đo 17 → 18 (GV-1 dữ liệu ×3: 19), trần 19. Vai khác −1 (bỏ Bàn giao môn ở Đang theo dõi). */
  /* N258 (PR-25, chủ SP 16/12): mỗi SOS một dòng — việc chính SOS theo dõi mặc định GVCN · Head CN · GĐCN tính khi đọc: +1 câu tìm lượt + 3 câu `chaCuaLuot` (boMoTa) CỐ ĐỊNH cho mọi lượt, không N+1. Đo QL 16 → 20, GVCN 17 → 20, GVBM 15 → 18; QT / TVV / CX / ADMIN không đổi. Trần QL 19 → 20. */
  'QL /my-work/theo-doi': 32, 'QT /my-work/theo-doi': 13, 'GVCN /my-work/theo-doi': 33, 'GVBM /my-work/theo-doi': 32, 'TVV /my-work/theo-doi': 31, 'CX /my-work/theo-doi': 19, 'ADMIN /my-work/theo-doi': 13,   // Đợt 42a (N479, A9): đo QL 29 · GVCN 30 · GVBM 29 · TVV 28 → trần đo + 3 — một câu Case mở của các lượt SOS (`caseMoLo`) + các câu dựng tuyến vi phạm một lô cho GVCN, GV bộ môn, Head (trước đây thoát sớm); CỐ ĐỊNH, không theo số tuyến · Đợt 33c (N470): TVV 17 → 29 (đo 10 → 27) — TVV nay theo dõi SOS, vi phạm, việc khung của HV: thêm các câu dựng tuyến một lô mà QL / GVCN vốn có, CỐ ĐỊNH, không theo số tuyến · Đợt 2 (PR-87 / PR-90): GVBM 20 → 21 — GV là GVCN lớp khác nay theo dõi Trao đổi với PH của SOS (N279 ③), thêm một câu CỐ ĐỊNH đọc phối hợp của các lượt; đo 21 · N219 A5: TVV 10 → 15 (main 49c6be746 → nhánh, seed): Q7 — Kết quả Progress chờ Báo cáo PH là bước ○ của TVV trong tuyến Phối hợp → TVV theo dõi tuyến SOS, thêm câu dựng tuyến Phối hợp một lô (cố định, không theo số tuyến) → trần đo + 2 · PR ① (N167, N173 — PTA 08/12): đo QL 15 → 17 · GVCN 16 → 21 · GVBM 13 → 18 · CX 15 → 18 · QT / TVV 5 → 11 · ADMIN 5 → 12 → trần đo + 1 — +1 câu việc chính tuyến ứng viên (con / lệnh lớp / lần bỏ cùng câu) · ~+4 câu dựng tuyến một lô `theoDoiViecChinh` (người giữ bước / chờ tới lượt — CÙNG hàm với panel; không theo số việc chính) · +1 câu Case theo lớp (GV / QL) · +1 câu `giaoKhung` cho GVBM · mất đường thoát sớm khi không có dòng theo dõi (QT / TVV / ADMIN) · PR Theo dõi việc (PTA 02/12): QL · GVCN 15 → 16, CX 14 → 15 — câu riêng việc chấm / Báo cáo PH / Case theo dõi (`nhomTheoDoiViec`; không gộp vào câu tuyến đã 19–20 vế UNION; một câu, không theo số dòng) · N91: QL · GVCN 14 → 15 (`nguoiGiuVai` người giữ vai Meeting — MỘT câu mỗi request, chỉ khi danh sách có phần Meeting; bộ demo nay có phần Meeting ngay khi lên SOS; không theo số dòng) · RA-2711 (LOI-2): GVCN · CX theo dõi tuyến 13 → 14 câu (vai TVV còn hiệu lực — `tvvConVai`, nhớ request; không theo số tuyến) · PTA 28/11 [XM-3]: QL 13 → 14 (Head / GĐCN theo dõi mặc định việc khung đã giao — tập `giaoKhung`, một câu, nhớ request)
  /* N52 (chủ SP 18/11): CX có Công việc — badge `/my-work` (không việc của mình: chỉ câu phiên) đo 2 · "Tất cả" (danh sách QL cùng phạm vi, CX demo toàn hệ thống) đo 51 / 51
     · Lịch Test đo 22 · Phân tích GV đo 17 (trước N52: 403) → max(đo + 10, ⌈đo × 1,3⌉). */
  'CX /my-work': 12, 'CX /my-work?nguoi=tat-ca': 67, 'CX /my-work?nguoi=tat-ca&branchId={cn}': 67, 'CX /cham/lich-test': 32, 'TVV /cham/lich-test': 29, 'TVV /cham/lich-test/qua-han': 18,   // SUA-2211-B2: đo 19 · 8 (TVV MB) → đo + 10 'CX /phan-tich/giao-vien?cn={cn}&ct=ft&v2=1': 30,
  /* TQ-SOS-CN: panel ô SOS 2–3 (đọc đúng các em của ô, dữ liệu ×3): đo 9 / 9 / 8 câu → đo + 10. Cách cũ (tính lại cả chi nhánh) đo 10 câu · 3 358 dòng. */
  'QL /tong-quan/chi-nhanh/sos23?branchId={cn}&ids={sos23}': 19, 'QT /tong-quan/chi-nhanh/sos23?branchId={cn}&ids={sos23}': 19, 'QT /tong-quan/chi-nhanh/sos23?ids={sos23}': 18,
  /* GD-7a (XM-10): hồ sơ HV thêm Nhập điểm + Trả lời tình hình của người xem (listAttempts theo em + câu tình hình): đo 66 / 66 / 74 / 72 câu → đo + 10. */
  /* AU-VIEC P1-04: thanh việc hồ sơ HV + Phối hợp SOS (1 câu) + Trao đổi với PH của em (1 câu, chỉ người giữ được — QL / TVV / GVCN): đo QL 66 → 68 · GVCN 74 → 76, trần giữ. */
  'QL /students/{hv}': 73, 'QT /students/{hv}': 73, 'GVCN /students/{hv}': 81, 'GVBM /students/{hv}': 79,   // SO-LIEU-4 B2-10: GVCN +1 câu (MT cũ của lớp em, chỉ GVCN) đo 77 → 78, trần giữ   // TOC-4: đo QL 68 → 65 (trần −3) · QT 68 → 65 · GVCN 73 → 70 · GVBM 69 → 66
  /* GD-5 (ô chọn có tìm `ChonNguoi`): `/ref/nguoi` đo 3 câu mọi vai (chưa gõ / gõ / GV Speaking) — trần 25 câu / lần gõ (plan GD-5). */
  'QL /ref/nguoi?nhom=nhan_vien': 25, 'GVCN /ref/nguoi?nhom=nhan_vien': 25, 'GVBM /ref/nguoi?nhom=nhan_vien': 25, 'GVCN_THUONG /ref/nguoi?nhom=nhan_vien': 25, 'QT /ref/nguoi?nhom=nhan_vien': 25,
  'QL /ref/nguoi?q=ng&nhom=nhan_vien': 25, 'GVCN /ref/nguoi?q=ng&nhom=nhan_vien': 25, 'GVBM /ref/nguoi?q=ng&nhom=nhan_vien': 25, 'GVCN_THUONG /ref/nguoi?q=ng&nhom=nhan_vien': 25, 'QT /ref/nguoi?q=ng&nhom=nhan_vien': 25,
  'QL /ref/nguoi?q=ng&nhom=gv_speaking': 25, 'GVCN /ref/nguoi?q=ng&nhom=gv_speaking': 25, 'GVBM /ref/nguoi?q=ng&nhom=gv_speaking': 25, 'GVCN_THUONG /ref/nguoi?q=ng&nhom=gv_speaking': 25, 'QT /ref/nguoi?q=ng&nhom=gv_speaking': 25,
  /* OV6-DOC-CHON (14/11): ô tìm thanh trên — trước `/students?q=ng` 360–845 câu (×3 dữ liệu tới 2 517); nay LIMIT 6 + gon đo 15 câu mọi vai · ô Lớp của Giao
     việc — trước `/classes` 15 câu, nay `gon=1` đo 3 → max(đo + 10, ⌈đo × 1,3⌉). */
  'QL /students?q=ng&gioiHan=6&gon=1': 25, 'QT /students?q=ng&gioiHan=6&gon=1': 25, 'GVCN /students?q=ng&gioiHan=6&gon=1': 25,
  'GVBM /students?q=ng&gioiHan=6&gon=1': 25, 'GVCN_THUONG /students?q=ng&gioiHan=6&gon=1': 25, 'QL /classes?gon=1': 13, 'QT /classes?gon=1': 13,
  /* TL-GV (v20): hộp Tuần dạy — lộ trình · ghi danh · lớp FT · phân công (+ lần thi trước khi thi lại) trên nền phiên; đo 9 · 6 · 10 · 10 câu → max(đo + 10, ⌈đo × 1,3⌉). */
  'QL /cycles/{loTrinhThi}/tuan-day': 19, 'QT /cycles/{loTrinhThi}/tuan-day': 16, 'GVCN /cycles/{loTrinhThi}/tuan-day': 20, 'GVBM /cycles/{loTrinhThi}/tuan-day': 20,
  /* CAU-HINH-CASE-SOS (11/11): 3 câu riêng của tab (bản đang dùng · nhật ký · đếm đang dùng) trên nền phiên như /admin/mo-sua-lich-test (12). */
  'QT /admin/cau-hinh-case-sos': 15, 'QL /admin/cau-hinh-case-sos': 15,
  /* SỔ NGHĨA VỤ (PR-2): tổng mọi chi nhánh (đọc sổ, không ghi lại sổ việc) · panel một người mọi chi nhánh · panel Chưa phân công — đo 7 · 8 · 6 câu, trần max(đo + 10, ⌈đo × 1,3⌉). */
  'QT /phan-tich/giao-vien?ct=ft': 17, 'QT /phan-tich/giao-vien/o?ct=ft&gv={gv}&cot=viec-dung-han': 18, 'QL /phan-tich/giao-vien/o?cn={cn}&ct=ft&gv=0&cot=cham-diem': 16,
  /* PT-V2 Giáo viên: một chi nhánh bỏ Tiến bộ / PA / Thi thật / Case (đo QL FT 44 → 18 câu); tổng tính MỘT lần cho mọi chi nhánh (PTA rà #1414: đo 63 → 16 câu). */
  'QL /phan-tich/giao-vien?cn={cn}&ct=ft&v2=1': 30, 'QT /phan-tich/giao-vien?cn={cn}&ct=ft&v2=1': 30, 'QL /phan-tich/giao-vien?cn={cn}&ct=thuong&v2=1': 30, 'QT /phan-tich/giao-vien?ct=ft&v2=1': 26, 'QT /phan-tich/giao-vien/o?ct=ft&gv=0&cot=cham-diem': 20,
  /* Bảng vận hành: đo 4 · 4 · 5 (QT mọi chi nhánh) · panel 8 · 8 · 6 → trang 6 (mục tiêu spec ≤ 5 câu đọc + phiên), panel đo + 2. */
  'QL /phan-tich/van-hanh?cn={cn}': 6, 'QT /phan-tich/van-hanh?cn={cn}': 6, 'QT /phan-tich/van-hanh': 7, 'QL /phan-tich/van-hanh/viec?cn={cn}&nguoi={gv}': 10, 'QL /phan-tich/van-hanh/viec?cn={cn}': 10, 'QL /phan-tich/van-hanh/viec?cn={cn}&nguoi=0': 8,
  'QL /phan-tich/giao-vien/danh-sach?cn={cn}&ct=ft': 20, 'QT /phan-tich/giao-vien/danh-sach?cn={cn}&ct=ft': 20, 'QT /phan-tich/giao-vien/danh-sach?ct=ft': 20,   // PT-V2 PR-5: dev đo 10 · 9
  /* DEM-QUA-HAN (chủ SP 06/11 — quá hạn vẫn phải tính): Phân tích GV bảng / panel Việc đúng hạn / hồ sơ GV dựng Công việc "Tất cả" của chi nhánh (`viecQuaHanMo`,
     một lần mỗi chi nhánh mỗi request) → +~30–40 câu. Trần nâng = min(100, max(đo + 10, ⌈đo × 1,3⌉)): đo bảng FT 79 · 78, thường 69 · 68, khoảng dài 75 · 74,
     panel 56 · 55, hồ sơ GV 80–82. Đã cảnh báo PTA (dòng / ngày trong mô tả PR). */
  /* GIAM-DOC-0611: đường GET mới đo (DUONG_DO cuối) — max(đo + 10, ⌈đo × 1,3⌉), đo 06/11 ×1; `/classes/3/phoi-hop-sos` GIAM-DOC-0611d: đo 11 (trước 23). */
  'ADMIN /tong-quan/gv-tre': 24, 'GVBM /classes/3/phoi-hop-sos': 22, 'GVBM /ref/periods': 14, 'GVBM /students/1/phoi-hop-sos': 17, 'GVBM /students/1/s-expert': 16, 'GVCN /cham/lich-test/qua-han': 19, 'GVCN /cham/lich-test/qua-han?khung=ft': 20, 'QL /cham/lich-test/qua-han?khung=ft': 19, 'GVCN /classes/3/phoi-hop-sos': 21, 'GVCN /classes/3/y-thuc/lo': 18, 'GVCN /cycles/3/suggested-mocks': 32, 'GVCN /hoc-vien-lop/lich-thi/3/lich-su': 18, 'GVCN /ref/periods': 14, 'GVCN /students/1/phoi-hop-sos': 17, 'GVCN /students/1/s-expert': 16, 'GVCN_THUONG /classes/3/phoi-hop-sos': 21, 'GVCN_THUONG /ref/periods': 14, 'GVCN_THUONG /students/1/phoi-hop-sos': 17, 'GVCN_THUONG /students/1/s-expert': 16, 'QL /bao-cao-ph/lop?branchId=1': 12, 'QL /cham/lich-test/qua-han': 18, 'QL /classes/3/phoi-hop-sos': 21, 'QL /classes/3/teachers': 17, 'QL /classes/3/y-thuc/lo': 18, 'QL /cycles/3/suggested-mocks': 31, 'QL /hoc-vien-lop/lich-thi/3/lich-su': 17, 'QL /ref/periods': 14, 'QL /students/1/phoi-hop-sos': 17, 'QL /students/1/s-expert': 15, 'QL /tong-quan/gv-tre?gv=7': 23, 'QT /admin/mo-sua-lich-test': 12, 'QT /bao-cao-ph/lop?branchId=1': 12, 'QT /classes/3/phoi-hop-sos': 21, 'QT /classes/3/teachers': 17, 'QT /ref/periods': 14, 'QT /students/1/phoi-hop-sos': 15, 'QT /students/1/s-expert': 13, 'QT /tong-quan/gv-tre?gv=7': 23,
  /* BAO-CAO-PH b: Excel một lớp (MB FT 101 33 em: em + bản ghi + GV + điểm gốc 5 kỹ năng) — max(đo + 10, ⌈đo × 1,3⌉), đo 06/11 QL / QT / Admin 12 · GVCN 403 2. */
  'QL /classes/3/bao-cao-ph/xuat': 21, 'QT /classes/3/bao-cao-ph/xuat': 22, 'ADMIN /classes/3/bao-cao-ph/xuat': 22, 'GVCN /classes/3/bao-cao-ph/xuat': 12,
  /* BCPH-PDF: cùng câu Excel + 1 câu địa chỉ / SĐT chi nhánh (1 dòng) — trần = Excel + 1. */
  'QL /classes/3/bao-cao-ph/xuat?kieu=pdf': 23, 'QT /classes/3/bao-cao-ph/xuat?kieu=pdf': 23, 'ADMIN /classes/3/bao-cao-ph/xuat?kieu=pdf': 23, 'GVCN /classes/3/bao-cao-ph/xuat?kieu=pdf': 12,
  /* BAO-CAO-PH: tab + panel một phần — trần = max(đo + 10, ⌈đo × 1,3⌉), đo 06/11: FT tab 5 · panel 5; lớp thường (FOU, tính đợt từ tiến độ lớp) 7 · 7. */
  'QL /classes/3/bao-cao-ph': 14, 'GVCN /classes/3/bao-cao-ph': 15, 'GVBM /classes/3/bao-cao-ph': 15, 'GVCN_THUONG /classes/3/bao-cao-ph': 15, 'QT /classes/3/bao-cao-ph': 15, 'ADMIN /classes/3/bao-cao-ph': 15,
  'QL /classes/3/bao-cao-ph/phan?phan=listening': 15, 'GVCN /classes/3/bao-cao-ph/phan?phan=listening': 15, 'GVBM /classes/3/bao-cao-ph/phan?phan=listening': 15, 'GVCN_THUONG /classes/3/bao-cao-ph/phan?phan=listening': 15, 'QT /classes/3/bao-cao-ph/phan?phan=listening': 15,
  'QL /classes/3/bao-cao-ph/tham-khao': 10, 'GVCN /classes/3/bao-cao-ph/tham-khao': 10, 'GVBM /classes/3/bao-cao-ph/tham-khao': 10, 'GVCN_THUONG /classes/3/bao-cao-ph/tham-khao': 10, 'QT /classes/3/bao-cao-ph/tham-khao': 10,   // Đợt 77b: cụm Tham khảo, một câu chữ (đo 6 câu)
  'QL /classes/6/bao-cao-ph': 16, 'QL /classes/6/bao-cao-ph/phan?phan=writing': 17, 'QT /classes/6/bao-cao-ph': 17, 'QT /classes/6/bao-cao-ph/phan?phan=writing': 17, 'GVCN_THUONG /classes/6/bao-cao-ph': 17, 'GVCN_THUONG /classes/6/bao-cao-ph/phan?phan=writing': 17,
  /* PT-PANEL (PR-1, 05/11): panel bảng có điểm — trần = max(đo + 10, ⌈đo × 1,3⌉). */
  'QL /phan-tich/y-thuc/o?dong=tong&cot=vi-pham': 20, 'QT /phan-tich/y-thuc/o?dong=tong&cot=vi-pham': 20, 'QL /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&cot=viec-dung-han': 72, 'QT /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&cot=viec-dung-han': 71,   // PT-VP-PA: đo 10 · 10 · 15 · 14
  'QL /phan-tich/tong-hop/o?ct=thuong&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=luot': 22, 'QT /phan-tich/tong-hop/o?ct=thuong&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=luot': 22, 'QL /phan-tich/giao-vien/o?cn=1&ct=thuong&gv=7&tu=2026-03-02&den=2026-09-14&cot=ket-qua': 22, 'QT /phan-tich/giao-vien/o?cn=1&ct=thuong&gv=7&tu=2026-03-02&den=2026-09-14&cot=ket-qua': 22,   // PT-LOP-THUONG: đo 12 · 12 · 13 · 13
  'QL /phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=kn:listening': 22, 'QT /phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=kn:listening': 22,   // PT-PANEL: đo 12
  'QL /phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=luot': 21, 'QT /phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=luot': 21,   // PT-PANEL: đo 11
  'QL /phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=st-giu': 22, 'QT /phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=st-giu': 22,   // N426: đo 12
  'QL /phan-tich/bao-cao/o?ct=ft&branchId=1&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=tien-bo:writing1:tang': 36, 'QT /phan-tich/bao-cao/o?ct=ft&branchId=1&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=tien-bo:writing1:tang': 36,   // PT-PANEL: đo 28
  'QL /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=dat-mt': 28, 'QT /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=dat-mt': 28,   // PT-PANEL: đo 18
  'QL /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&tu=2026-03-02&den=2026-09-14&cot=tien-bo': 24, 'QT /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&tu=2026-03-02&den=2026-09-14&cot=tien-bo': 24,   // PT-PANEL: đo 15
  'QL /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&tu=2026-03-02&den=2026-09-14&cot=dat-mt': 24, 'QT /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&tu=2026-03-02&den=2026-09-14&cot=dat-mt': 24,   // PT-PANEL: đo 15
  'QL /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&cot=hv-chu-y': 24, 'QT /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&cot=hv-chu-y': 24,   // PT-PANEL: đo 15
  'QL /giao-vien/7/chi-so/o?cot=tien-bo&tu=2026-06-22&den=2026-09-14': 28, 'GVCN /giao-vien/7/chi-so/o?cot=tien-bo&tu=2026-06-22&den=2026-09-14': 26, 'GVBM /giao-vien/7/chi-so/o?cot=tien-bo&tu=2026-06-22&den=2026-09-14': 14, 'GVCN_THUONG /giao-vien/7/chi-so/o?cot=tien-bo&tu=2026-06-22&den=2026-09-14': 26, 'QT /giao-vien/7/chi-so/o?cot=tien-bo&tu=2026-06-22&den=2026-09-14': 27,   // PT-PANEL: đo 21 · 19 · 4 (403) · 19 · 20
  /* SUA-NHO-QUYEN: Quản trị › Tài khoản — đo 30/10 trước 138 câu (4 câu × tài khoản) → sau 11; trần = max(đo+10, ⌈đo×1,3⌉). */
  'QT /admin/accounts': 21,
  /* QTV2-QUYEN: nhật ký chung + đơn vị báo cáo (thay /admin/overview: đọc mọi tài khoản + 6 COUNT(*)) — đo 11/11: 4 · 3 câu; trần = max(đo+10, ⌈đo×1,3⌉). */
  'QT /admin/nhat-ky': 14, 'QL /admin/nhat-ky': 14, 'QT /admin/nhat-ky?muc=chi-nhanh': 14, 'QL /admin/nhat-ky?muc=chi-nhanh': 14, 'QT /admin/don-vi': 13, 'QL /admin/don-vi': 13, 'QT /admin/nhat-ky?muc=chi-nhanh&gioi-han=8': 13, 'QL /admin/nhat-ky?muc=chi-nhanh&gioi-han=8': 13,
  /* QTV2-HAN: Hạn mặc định — trần = max(đo+10, ⌈đo×1,3⌉). */
  'QT /admin/cau-hinh/han': 13, 'QL /admin/cau-hinh/han': 13, 'QT /admin/nhat-ky?muc=han&gioi-han=8': 13, 'QL /admin/nhat-ky?muc=han&gioi-han=8': 13,
  'QT /admin/nhat-ky?muc=hang-muc&gioi-han=8': 13, 'QL /admin/nhat-ky?muc=hang-muc&gioi-han=8': 13,   // N427: đo 3
  /* QTV2-BAND — trần = max(đo+10, ⌈đo×1,3⌉). */
  'QT /admin/cau-hinh/ky-vong-ft': 13, 'QL /admin/cau-hinh/ky-vong-ft': 13, 'QT /admin/cau-hinh/nguong-thuong': 13, 'QL /admin/cau-hinh/nguong-thuong': 13,
  'QT /admin/nhat-ky?muc=band&gioi-han=8': 13, 'QL /admin/nhat-ky?muc=band&gioi-han=8': 13,
  /* PR-B: phiếu bàn giao đổi GV (MB FT 101, 33 em, tự điền sống) — trần = max(đo + 10, ⌈đo × 1,3⌉), đo 30/10: QL 21 · QT 20 · GVCN 21 · GVBM 20. */
  'QL /ban-giao-gv/1': 30, 'QT /ban-giao-gv/1': 30, 'GVCN /ban-giao-gv/1': 31, 'GVBM /ban-giao-gv/1': 30,
  'QL /lenh-chuyen/{lenhBg}/ban-giao': 23, 'QT /lenh-chuyen/{lenhBg}/ban-giao': 23,   // BAN-GIAO-NHAN 05/11: đo 13 → max(n+10, ⌈n×1,3⌉)
  /* PR-B BAN-GIAO-GV: /my-work + viec-theo-em +1 câu (việc bàn giao khi đổi GV — một câu cho mọi việc; phân công lớp đích "Cùng GV" đi cùng câu lệnh sẵn có). */
  /* PC-GV-A: góc Phân công GV cả chi nhánh — trần = max(đo+10, ⌈đo×1,3⌉), đo 30/10 (QL · QT · CX 16 · GV / TVV 403: 4). */
  'QL /hoc-vien-lop/phan-cong?branchId=1': 26, 'QT /hoc-vien-lop/phan-cong?branchId=1': 26, 'CX /hoc-vien-lop/phan-cong?branchId=1': 26,
  'GVCN /hoc-vien-lop/phan-cong?branchId=1': 14, 'GVBM /hoc-vien-lop/phan-cong?branchId=1': 14, 'TVV /hoc-vien-lop/phan-cong?branchId=1': 14,
  /* HSL-MAY-CHU: một lượt lớp thường — trần = max(đo+10, ⌈đo×1,3⌉), đo 27/10 (27 · 24 · 27). */
  'QL /regular/attempts/24': 30, 'QT /regular/attempts/24': 34, 'GVCN_THUONG /regular/attempts/24': 37,   // TL-NEN: đo 20 (trước 26)
  /* UI-HO-SO-LOP (22/10): thanh Việc cần làm = `/my-work` của người xem lọc theo lớp (đo GV 61 · QL / QT 78 = cùng số `/my-work`) — trần như `/my-work` (+2);
     LOP-1-LOP: đo GV 60–61 · QL / QT 79 (trước 61–62 · 80) — câu gần như không đổi (các khối khác của `myWork` đọc theo chi nhánh rồi lọc — chờ TRANG-LON); trần giữ;
     Đánh giá đầu ra lớp thường đo 8 / 7 / 9 — trần max(đo+10, ⌈đo×1,3⌉). */
  'GVCN /classes/3/viec-theo-em?chi=toi': 76, /* 41c: việc cả lớp, đo 66 */ /* PR-20b K2-08 +4 (lý do ở 'GVCN /my-work') */ 'GVBM /classes/3/viec-theo-em?chi=toi': 44, 'GVCN_THUONG /classes/3/viec-theo-em?chi=toi': 76, /* 41c: việc cả lớp, đo 66 */ /* PR-20b K2-08 +4 (lý do ở 'GVCN /my-work') */
  'QL /classes/3/viec-theo-em?chi=toi': 64, /* PR-20b K2-08 +3 (lý do ở 'GVCN /my-work') */ 'QT /classes/3/viec-theo-em?chi=toi': 64, /* PR-20b K2-08 +3 (lý do ở 'GVCN /my-work') */   // N204 H1: `chiTietChuyenLop` đã bỏ (khung rời danh sách, −1 câu; trần giữ) · S9 PR 2 +1: lớp đích + tuần của việc chính Chuyển lớp (`chiTietChuyenLop`, MỘT câu cho cả danh sách, chỉ khi có dòng hạng mục chuyen-lop) · N154 PR2 +1: đọc ghi đè người phụ trách (`ghiDeHieuLuc`, một câu mỗi request) · N140 PR-A2 +1: dòng "Nhận Case" (một câu, chỉ khi có Case chờ nhận) · N91: 56 → 58 (việc chính SOS theo HV + mô tả lập sẵn — một lô) · TL-VIEC: đo 46 · 46 (trước 66 · 66), GV đo 35 · 34 · 35 (trước 48 · 47 · 48); còn > 30 câu → trần = đo + 10 (PTA 31/10)
  'QL /classes/6/danh-gia-dau-ra': 18, 'QT /classes/6/danh-gia-dau-ra': 17, 'GVCN_THUONG /classes/6/danh-gia-dau-ra': 19,
  /* SV-SO2: hồ sơ GV theo kỳ, Đạt MT, Thi tháng này, khoảng ~29 tuần (P9) — trần = max(đo+10, ⌈đo×1,3⌉), đo ×3 22/10. `/giao-vien/…`: GIAM-DOC-HSGV hạ lại (xem khối PR-GV (3)). */
  'QL /giao-vien/7/chi-so': 42, 'GVCN /giao-vien/7/chi-so': 41, 'GVBM /giao-vien/7/chi-so': 14, 'GVCN_THUONG /giao-vien/7/chi-so': 41, 'QT /giao-vien/7/chi-so': 42, 'QL /giao-vien/7/chi-so?tu=2026-03-02&den=2026-09-14': 43, 'GVCN /giao-vien/7/chi-so?tu=2026-03-02&den=2026-09-14': 41, 'GVBM /giao-vien/7/chi-so?tu=2026-03-02&den=2026-09-14': 14, 'GVCN_THUONG /giao-vien/7/chi-so?tu=2026-03-02&den=2026-09-14': 41, 'QT /giao-vien/7/chi-so?tu=2026-03-02&den=2026-09-14': 42, 'QL /giao-vien/7/chi-so/o?cot=cham-diem': 21, 'GVCN /giao-vien/7/chi-so/o?cot=cham-diem': 19, 'GVBM /giao-vien/7/chi-so/o?cot=cham-diem': 14, 'GVCN_THUONG /giao-vien/7/chi-so/o?cot=cham-diem': 19, 'QT /giao-vien/7/chi-so/o?cot=cham-diem': 20, 'QL /giao-vien/7/chi-so/o?cot=ket-qua&tu=2026-03-02&den=2026-09-14': 34, 'GVCN /giao-vien/7/chi-so/o?cot=ket-qua&tu=2026-03-02&den=2026-09-14': 32, 'GVBM /giao-vien/7/chi-so/o?cot=ket-qua&tu=2026-03-02&den=2026-09-14': 14, 'GVCN_THUONG /giao-vien/7/chi-so/o?cot=ket-qua&tu=2026-03-02&den=2026-09-14': 32, 'QT /giao-vien/7/chi-so/o?cot=ket-qua&tu=2026-03-02&den=2026-09-14': 33, 'QL /phan-tich/bao-cao/o?ct=ft&o=dat-mt': 33, 'QT /phan-tich/bao-cao/o?ct=ft&o=dat-mt': 33, 'GVCN /phan-tich/bao-cao/o?ct=ft&o=dat-mt': 14, 'QL /phan-tich/bao-cao/o?ct=ft&o=thi-thang-nay': 29, 'QT /phan-tich/bao-cao/o?ct=ft&o=thi-thang-nay': 33, 'GVCN /phan-tich/bao-cao/o?ct=ft&o=thi-thang-nay': 14, 'QL /phan-tich/giao-vien?cn=1&ct=ft&tu=2026-03-02&den=2026-09-14': 97, 'QT /phan-tich/giao-vien?cn=1&ct=ft&tu=2026-03-02&den=2026-09-14': 96,   // TL-TQ: đo 22 (trước 29) · 23 (trước 28) · 19 (trước 23) · 23 (trước 26) · 41 (trước 47) · 40 (trước 44) · TL-NEN: đo 39 (trước 44)   // DOC-PT: Phân tích GV khoảng dài đo 36 · 35 (trước 43 · 42)
  /* OV-15g: Lịch sử thay đổi — trần = max(đo+10, ⌈đo×1,3⌉), đo 20/10. */
  'QL /lich-su?loai=hv&id=1': 16, 'QT /lich-su?loai=hv&id=1': 14, 'GVCN /lich-su?loai=hv&id=1': 19, 'GVBM /lich-su?loai=hv&id=1': 18,
  'QL /lich-su?loai=lop&id=3': 16, 'GVCN /lich-su?loai=lop&id=3': 17, 'GVBM /lich-su?loai=lop&id=3': 17, 'GVCN_THUONG /lich-su?loai=lop&id=3': 17, 'QT /lich-su?loai=lop&id=3': 15,
  'QL /lich-su?loai=gop-y&id=3': 15, 'GVCN /lich-su?loai=gop-y&id=3': 16, 'GVBM /lich-su?loai=gop-y&id=3': 16, 'GVCN_THUONG /lich-su?loai=gop-y&id=3': 16, 'QT /lich-su?loai=gop-y&id=3': 14,
  'QL /lich-su?loai=nhap-hv&id=3': 16, 'QT /lich-su?loai=nhap-hv&id=3': 15,
  /* OV-15i1: thi thật · phân công · ô điểm — trần = max(đo+10, ⌈đo×1,3⌉), đo 20/10 (thi-that 7 · 5 · 10 · 8 · phan-cong 6 · 7 · 7 · 7 · 5 · o 10 · 7 · 11 · 11). */
  'QL /lich-su?loai=thi-that&id=3': 17, 'QT /lich-su?loai=thi-that&id=3': 15, 'GVCN /lich-su?loai=thi-that&id=3': 20, 'GVBM /lich-su?loai=thi-that&id=3': 18,
  'QL /lich-su?loai=phan-cong&id=3': 16, 'GVCN /lich-su?loai=phan-cong&id=3': 17, 'GVBM /lich-su?loai=phan-cong&id=3': 17, 'GVCN_THUONG /lich-su?loai=phan-cong&id=3': 17, 'QT /lich-su?loai=phan-cong&id=3': 15,
  'QL /lich-su?loai=o&id=5': 20, 'QT /lich-su?loai=o&id=5': 17, 'GVCN /lich-su?loai=o&id=5': 21, 'GVBM /lich-su?loai=o&id=5': 21,
  /* TU-b: trang Tutor — trần = max(đo+10, ⌈đo×1,3⌉), đo 20/10. */
  /* TU-a: ô chọn tutor — trần = max(đo+10, ⌈đo×1,3⌉), đo 20/10. */
  'QL /tutors/chon?paId=7': 20, 'QT /tutors/chon?paId=7': 17, 'GVCN /tutors/chon?paId=7': 21,
  /* DOC-IT-1: isInitialised nhớ theo kết nối (−1 câu sqlite_master) — đo 3 · 4 · 4 · 4 · 3 → max(đo+10, ⌈đo×1,3⌉). */
  'QL /demo/session': 13,
  'GVCN /demo/session': 14,
  'GVBM /demo/session': 14,
  'GVCN_THUONG /demo/session': 14,
  'QT /demo/session': 13,
  /* DOC-IT-4: đo 3 câu mọi vai → max(đo+10, ⌈đo×1,3⌉). */
  'QL /ref/classes': 13, 'GVCN /ref/classes': 13, 'GVBM /ref/classes': 13, 'GVCN_THUONG /ref/classes': 13, 'QT /ref/classes': 13,
  'QL /ref/classes?branchId={cn}': 13, 'QT /ref/classes?branchId={cn}': 13,
  /* GD-1: `/tim/hoc-vien` một câu đọc — đo 3 câu (cả phiên) → đo + 10. */
  'QL /tim/hoc-vien?q=ng': 13, 'GVCN /tim/hoc-vien?q=ng': 13, 'GVBM /tim/hoc-vien?q=ng': 13,
  'QL /tim/hoc-vien?q=ng&lop=toi': 13, 'GVCN /tim/hoc-vien?q=ng&lop=toi': 13, 'GVBM /tim/hoc-vien?q=ng&lop=toi': 13,
  'QL /ref/branches': 14,
  /* PR-LUI-b (5f): trần = max(đo+10, ⌈đo×1,3⌉) — đo 06/10. */
  /* P7 SV-LO-TRINH: trần = max(đo+10, ⌈đo×1,3⌉), đo 25/10 — xem trước hộp Tạm dừng / Kết thúc học. */
  'QL /students/1/trang-thai/xem-truoc?ketThuc=1': 19, 'QT /students/1/trang-thai/xem-truoc?ketThuc=1': 17, 'GVCN /students/1/trang-thai/xem-truoc?ketThuc=1': 21, 'GVBM /students/1/trang-thai/xem-truoc?ketThuc=1': 21,
  'QL /students/1/hoc-lai/lop-dich': 27,
  'QT /students/1/hoc-lai/lop-dich': 25,
  /* PR-TK (TK-7): ba đường đọc bản chụp — trần = max(đo+10, ⌈đo×1,3⌉), đo 07/10. */
  'QL /students/1/lo-trinh': 21, 'QT /students/1/lo-trinh': 19, 'GVCN /students/1/lo-trinh': 22, 'GVBM /students/1/lo-trinh': 22,
  /* OV-13m: panel Bước tiếp — trần = max(đo+10, ⌈đo×1,3⌉), đo 15/10: QL 10 · QT 8 · GVCN 11 · GVBM 11. */
  'QL /cycles/1/buoc-tiep': 16, 'QT /cycles/1/buoc-tiep': 18, 'GVCN /cycles/1/buoc-tiep': 21, 'GVBM /cycles/1/buoc-tiep': 21,   // TL-NEN: đo 6 (trước 11)
  /* THI-LAI-1-KN: GET /cycles/:id + KQ thi thật lần trước — trần = max(đo+10, ⌈đo×1,3⌉), đo 05/11: QL 5 · QT 3 · GVCN 6 · GVBM 6. */
  'QL /cycles/1': 15, 'QT /cycles/1': 13, 'GVCN /cycles/1': 16, 'GVBM /cycles/1': 16,
  'QL /lo-trinh/1/tong-ket': 20, 'QT /lo-trinh/1/tong-ket': 18, 'GVCN /lo-trinh/1/tong-ket': 21, 'GVBM /lo-trinh/1/tong-ket': 21,
  'QL /classes/1/tong-ket': 19, 'QT /classes/1/tong-ket': 18, 'GVCN /classes/1/tong-ket': 19, 'GVBM /classes/1/tong-ket': 19, 'GVCN_THUONG /classes/1/tong-ket': 19,
  'GVCN /ref/branches': 15,
  'GVBM /ref/branches': 15,
  'GVCN_THUONG /ref/branches': 15,
  'QT /ref/branches': 14,
  /* PR-VAI-a: trần đường mới = max(đo+10, ⌈đo×1,3⌉) — đo 01/10. */
  'QL /metrics/lop-thieu-gv-mon': 20,
  'QT /metrics/lop-thieu-gv-mon': 20,
  'GVCN /tong-quan/lop-toi-day?ct=ft': 47,
  'GVBM /tong-quan/lop-toi-day?ct=ft': 47,
  'GVCN_THUONG /tong-quan/lop-toi-day?ct=ft': 47,
  'GVCN_THUONG /tong-quan/lop-toi-day?ct=thuong': 47,
  'GVCN /tong-quan/lop-toi-day/o?ct=ft&classId=3&cot=duoiKyVong': 47,   // {lopFT} = MB FT 101
  'GVCN /tong-quan/lop-toi-day/o?ct=ft&classId=3&cot=bai-qua-han': 54,   // PR-S6F-b D10 — đo 46 (01/10)
  /* SV-TQ-GV: trần = max(đo+10, ⌈đo×1,3⌉), đo 24/10 — hai khối = `lopToiDay` FT (34) + Lớp thường (36) + hồ sơ GV theo kỳ (đã nhớ) + Thi tháng này. */
  'GVCN /tong-quan/lop-toi-day/hai-khoi': 61, 'GVBM /tong-quan/lop-toi-day/hai-khoi': 64, 'GVCN_THUONG /tong-quan/lop-toi-day/hai-khoi': 64,   // TL-NEN: đo 57 (trước 65); RA-DOC-0611: đo 49 (trước 61)
  'GVCN /tong-quan/lop-toi-day/o?ct=ft&classId=3&cot=thi-thang-nay': 45,   // đo 34
  'QL /signals': 40,   // PR-S6F-b: đo 37 (một metricSet mỗi chỉ số)
  'QT /signals': 37,   // đo 34
  'QL /tong-quan/quan-ly': 69,   // OV-15d: + "Cần bạn quyết" (Case quá hạn · Bước tiếp · Chốt lộ trình) — đo 71; trang Tổng quan QL bỏ 6 ô số + Điểm đáng chú ý nên tổng trang giảm; TL-NEN: đo 54 (trước 69)
  'QT /tong-quan/quan-ly': 65,   // OV-15d: đo 74   // PR-LCb: đo 60 (PR-MT0 đo 76); TL-NEN: đo 51 (trước 66)
  'GVCN /tong-quan/quan-ly': 12,   // TL-NEN: đo 2 (trước 7)
  'GVBM /tong-quan/quan-ly': 12,   // TL-NEN: đo 2 (trước 7)
  'QL /highlights': 24,
  'QT /highlights': 24,
  /* OV-10c: Tổng quan theo vai — CX / QT gọi thêm danh sách Học viên & Lớp (chip Thiếu thông tin cùng nguồn): đo TVV 71, CX 95, QT 94, CX một CN 77, Admin 62 / 15. */
  'TVV /my-work': 21,   // Đợt 10 (N326): +1 câu cố định — bảng giờ của hạn (`moc_he_thong`, nhớ theo mốc) · PR-63: +1 câu cố định — hạn phần Meeting đọc bản Case & SOS đang dùng (nhớ request, không theo số dòng) · MYWORK-TVV: đo 9 câu (seed, không kèm quét nền) → max(đo + 10, ⌈đo × 1,3⌉); bản chép TVV 66: 14–21 câu
  'TVV /tong-quan/tvv/em': 23,   // GD-8a: đo 13 câu (thay /tong-quan/hoc-vien 17 + /tong-quan/tvv 4) → max(đo + 10, ⌈đo × 1,3⌉)
  'TVV /tong-quan/hoc-vien': 25,   // TL-NEN: đo 54 (trước 68); RA-DOC-0611: đo 46 (trước 48); GIAM-DOC-0611: đo 16 (trước 46) — cờ Thiếu thông tin không dựng cả danh sách
  'CX /tong-quan/hoc-vien?hop=1': 31, 'CX /tong-quan/hoc-vien?hop=1&branchId=1': 31,   // Đợt 71c (L2-L05): đo 21 (không hop 18) → max(đo + 10, ⌈đo × 1,3⌉)
  'CX /tong-quan/hoc-vien': 26,   // TL-NEN: đo 71 (trước 80); RA-DOC-0611: đo 60 (trước 62); GIAM-DOC-0611: đo 17 (trước 60) — cờ Thiếu thông tin không dựng cả danh sách
  'QT /tong-quan/hoc-vien': 25,   // TL-NEN: đo 70 (trước 81); RA-DOC-0611: đo 59 (trước 61); GIAM-DOC-0611: đo 16 (trước 59) — cờ Thiếu thông tin không dựng cả danh sách
  'CX /tong-quan/hoc-vien?branchId=1': 26,   // {cn} = Móng Bình; TL-NEN: đo 62 (trước 75); RA-DOC-0611: đo 52 (trước 54); GIAM-DOC-0611: đo 16 (trước 52) — cờ Thiếu thông tin không dựng cả danh sách
  /* OV-10b: Học viên & Lớp / hồ sơ HV theo vai — trần = min(max(đo+10, ⌈đo×1,3⌉), 100); đo 13/10: TVV 74 · TVV cả CN 72 · CX 97 (chip = chipHocVien, 95 như Tổng quan) · CX một CN 80 · Admin 70 · hồ sơ CX 83 / Admin 86. */
  'TVV /hoc-vien-lop/theo-vai': 29,   // TL-NEN: đo 59 (trước 73); TL-HVL: đo 53 (trước 57); RA-DOC-0611: đo 49; GIAM-DOC-0611: đo 21 (trước 49) — cờ Thiếu thông tin không dựng cả danh sách
  'TVV /hoc-vien-lop/theo-vai?phamVi=chi-nhanh': 31,   // TL-NEN: đo 60 (trước 72); TL-HVL: đo 52 (trước 56); RA-DOC-0611: đo 48; GIAM-DOC-0611: đo 21 (trước 48) — cờ Thiếu thông tin không dựng cả danh sách
  'CX /hoc-vien-lop/theo-vai': 28,   // TL-NEN: đo 73 (trước 84); TL-HVL: đo 64 (trước 70); RA-DOC-0611: đo 62; GIAM-DOC-0611: đo 20 (trước 62) — cờ Thiếu thông tin không dựng cả danh sách
  'CX /hoc-vien-lop/theo-vai?branchId=1': 30,   // TL-NEN: đo 67 (trước 79); TL-HVL: đo 58 (trước 62); RA-DOC-0611: đo 56; GIAM-DOC-0611: đo 20 (trước 56) — cờ Thiếu thông tin không dựng cả danh sách
  'ADMIN /hoc-vien-lop': 58,   // TL-NEN: đo 52 (trước 69); TL-HVL: đo 48 (trước 51)
  'CX /students/1': 82,   // TL-NEN: đo 73 (trước 82); GIAM-COMPUTE: đo 67 (trước 79); TURSO-LOG-1311: đo 65 (checkpoint dùng lại kết quả lượt, tên Case theo lô)
  'ADMIN /students/1': 82,   // GIAM-COMPUTE: đo 64 (trước 79); TURSO-LOG-1311: đo 65
  'ADMIN /tong-quan/mock-test': 35,   // TL-NEN: đo 25 (trước 42)
  'ADMIN /highlights': 19,
  /* OV-15h1: trần = đo + 6 (đo demo 20/10: QL 56 · 54 · 21 · 15; QT 52 · 50 · 19 · 14). */
  'QL /tong-quan/ql?ct=ft': 62, 'QT /tong-quan/ql?ct=ft': 58, 'GVCN /tong-quan/ql?ct=ft': 15, 'QL /tong-quan/ql?ct=thuong': 60, 'QT /tong-quan/ql?ct=thuong': 56,
  'QL /yeu-cau/dem?branchId=1': 15, 'QT /yeu-cau/dem?branchId=1': 20,   // TL-NEN: đo 5 (trước 16)
  'QL /tong-quan/chi-nhanh': 25,   // TL-TQ: đo 15 (trước 21)
  'QT /tong-quan/chi-nhanh': 24,   // TL-TQ: đo 14 (trước 20)
  'QL /tong-quan/chi-nhanh/o?cot=caseMo&khoa=tong': 36,   // TL-TQ: đo 26 (trước 31) · OV-15d: + tập Case chưa chốt PA (cột Lớp cần chú ý) — đo 48
  'QT /tong-quan/chi-nhanh/o?cot=caseMo&khoa=tong': 35,   // TL-TQ: đo 25 (trước 30) · OV-15d: + tập Case chưa chốt PA — đo 46
  'QL /metrics/case-mo': 22,
  'QT /metrics/case-mo': 19,
  'QL /metrics/bai-qua-han-nhap-diem?rows=1': 30,   // PR-UXF-a Task 5: đo 25 → max(25+10, ⌈25×1.3⌉)
  'QT /metrics/bai-qua-han-nhap-diem?rows=1': 28,   // PR-UXF-a Task 5: đo 23
  /* PANEL-MC: mở panel — dòng HV kèm điểm đúng lượt (đo 10 = ô số + dòng; lượt đi cùng tập, 0 câu thêm; chương trình 1 câu thay 3) · Lịch sử một thẻ Chờ duyệt (đo QL 6 · QT 5 qua HTTP; `{ycPa}` = thẻ PA chờ duyệt của chi nhánh MB, lấy lúc chạy). */
  'QL /metrics/hv-sos-hien-tai?rows=1': 20,
  'QT /metrics/hv-sos-hien-tai?rows=1': 20,
  'QL /metrics/hv-duoi-ky-vong-mon?rows=1&skill=reading': 20,
  'QT /metrics/hv-duoi-ky-vong-mon?rows=1&skill=reading': 20,
  'QL /yeu-cau?hop=cho-duyet&boiCanh=1': 29,   // PANEL-MC: không cờ đo 27 · cờ đo 31 (QT 30) = + lượt · chương trình · lịch kỹ năng · điểm (mỗi loại 1 câu theo lô); số Lịch sử đếm trong câu đọc thẻ; TL-NEN: đo 19 (trước 31)
  'QT /yeu-cau?hop=cho-duyet&boiCanh=1': 29,   // TL-NEN: đo 19 (trước 30)
  'QL /lich-su?loai=yeu-cau&id={ycPa}': 16,
  'QT /lich-su?loai=yeu-cau&id={ycPa}': 15,
  'QL /metrics/hv-sos-hien-tai': 22,
  'QT /metrics/hv-sos-hien-tai': 22,
  'QL /metrics/hv-duoi-ky-vong-mon': 22,
  'QT /metrics/hv-duoi-ky-vong-mon': 22,
  'QL /metrics/hv-co-case-mo': 22,
  'QT /metrics/hv-co-case-mo': 19,
  'QL /metrics/do-phu-danh-gia': 22,
  'QT /metrics/do-phu-danh-gia': 22,
  // PR-YT2 (8), 23/09/2026 — mốc chốt ngay sau khi thêm đường, đo được 11/12 câu: max(sau+10, ⌈sau×1.3⌉).
  /* PR-DON (ghi chú SAU PR-KV): panel Kỳ vọng đầu ra — trần = max(đo+10, ⌈đo×1,3⌉), đo 10/10: QL 8, QT 7, GVCN_THUONG 403 3. */
  'QL /classes/2/ky-vong': 18,
  'QT /classes/2/ky-vong': 17,
  'GVCN_THUONG /classes/2/ky-vong': 13,
  'QL /metrics/vi-pham-theo-nhom': 18,
  'QT /metrics/vi-pham-theo-nhom': 18,
  'QL /metrics/vi-pham-tong?classId=3': 16,
  'QT /metrics/vi-pham-tong?classId=3': 16,
  // PR-UX4 (2)(3), 24/09/2026 — mốc chốt ngay sau khi thêm đường (đo 13–16 câu): max(sau+10, ⌈sau×1.3⌉).
  'QL /phan-tich/hieu-qua-pa': 21,
  'QT /phan-tich/hieu-qua-pa': 21,
  'GVCN /phan-tich/hieu-qua-pa': 14,
  'QL /phan-tich/ky-nang-pa?ct=ft&tg=26': 21,   // 39c: đo 11
  'QT /phan-tich/ky-nang-pa?ct=ft&tg=26': 21,   // 39c: đo 11
  'GVCN /phan-tich/ky-nang-pa?ct=ft&tg=26': 12,   // 39c: đo 2
  'QT /phan-tich/ky-nang-pa?ct=thuong&tg=26': 21,   // 39c: đo 11
  'QL /phan-tich/ky-nang-pa/o?ct=ft&tg=26&kn=listening&dong=&cot=tang': 21,   // 39c: đo 11
  'QT /phan-tich/ky-nang-pa/o?ct=ft&tg=26&kn=listening&dong=&cot=tang': 21,   // 39c: đo 11
  'QL /phan-tich/ky-nang-pa/o?ct=ft&tg=26&kn=listening&dong=&cot=duoi': 23,   // 39c: đo 13
  'QT /phan-tich/ky-nang-pa/o?ct=ft&tg=26&kn=listening&dong=&cot=duoi': 23,   // 39c: đo 13
  'QL /phan-tich/hieu-qua-pa?tg=26': 21,
  'QT /phan-tich/hieu-qua-pa?tg=26': 21,
  'QL /phan-tich/y-thuc': 21,
  'QT /phan-tich/y-thuc': 21,
  'GVCN /phan-tich/y-thuc': 14,
  // PR-VAI-a (Q7): đường /phan-tich/bo-quen đã gỡ cùng boQuen.ts.
  'QL /metrics/case-xac-dinh-nguyen-nhan-qua-han': 24,
  'QT /metrics/case-xac-dinh-nguyen-nhan-qua-han': 21,
  /* LG-13 (H1, H2): "Bạn đã ghi" cả lớp — 4 câu (em · nhận xét · Case + kết quả PA · vi phạm + xử lý) + 2 câu phiên; bản chép 15/11: ≤ 210 dòng trả / lớp (CP FT 137). */
  'QL /classes/3/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 11, 'GVCN /classes/3/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 11, 'GVBM /classes/3/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 11,
  'GVCN_THUONG /classes/3/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 11, 'QT /classes/3/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 11, 'TVV /classes/3/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 16,   // B2-14: TVV MB 49 em đo 6 (trần cũ 4, TVV Cẩm Phả 4 em)
  'QL /classes/6/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 11, 'GVCN_THUONG /classes/6/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 11,
  /* GD-20a: `?dot=` +3 câu (tiến độ lớp, tuỳ chỉnh đợt — tính "tháng này" / "đợt này") = 9; trần đo + 2. Đợt 42d-2: +3 câu Ý thức (bậc, cách xử lý; N498 ④) = 11. */
  'QL /classes/3/chu-da-ghi?dot=thang:2026-08': 13, 'GVCN /classes/3/chu-da-ghi?dot=thang:2026-08': 13, 'GVBM /classes/3/chu-da-ghi?dot=thang:2026-08': 13,
  'GVCN /my-work': 52, /* Đợt 32b (N459) +1: người viết Báo cáo PH đã đổi (`bao_cao_ph_nguoi`) — một câu cho cả danh sách, +0 lượt mạng (đo Turso giả: 4 lượt trước và sau) · PR-21b −1 (gợi ý tập lớp: tiến độ lớp + đợt Báo cáo PH, người giữ ô — một câu mỗi bảng; bản chép thật GV21 52 → 49) · PR-20b K2-08 +5: số bước tuyến SOS của dòng "SOS · HV" (demBuocSos — một lô `dungLo`, số câu không theo số dòng, 0 câu khi không có dòng SOS; không dùng lại được dữ liệu /my-work vì phải cùng hàm dựng tuyến với khối Tuyến) */   // PR-TB3: +1 câu (tin chuông chưa đọc ≤ 6 dòng cho pop-up Nhắc việc) → 47 · N219 A3: 45 → 46 — +1 câu ngày rời lớp (`roiLop`, một câu cho cả lô, CHỈ khi có em đã rời lớp gốc của việc Ý thức: seed HV 93 chuyển FT 101 → 102 trước hạn) · TU2-2 (PA đang chạy): + 0 câu (cùng câu Sắp tới, bỏ cận trên 7 ngày), trần giữ · LG-13 (Sắp tới): +2 câu (PA tới kỳ đi từ em lớp GV · em đợt BC PH sắp mở — chỉ tuần trước ngày mở), +~50 dòng trả; trần đo + 2 · LG-3 (việc GV Báo cáo PH): đo 35 → 42 (+5 câu: tiến độ lớp, tuỳ chỉnh đợt, em, bản ghi đủ; +43 dòng ×1 · +101 ×3), trần đo + 2 · LG-8: đo 35 → 38 (+3 câu: FT 1 + tiến độ lớp thường 2; +64 dòng), trần giữ · TD4: đo 61 (trước 64), trần đo + 2; TL-NEN: đo 46 (trước 61) · TL-VIEC: đo 33 (trước 46)
  'GVBM /my-work': 44,   // PR-21b −1 (như GVCN) · TU2-2 (PA đang chạy): + 0 câu (cùng câu Sắp tới, bỏ cận trên 7 ngày), trần giữ · LG-13 (Sắp tới): +2 câu (PA tới kỳ đi từ em lớp GV · em đợt BC PH sắp mở — chỉ tuần trước ngày mở), +~50 dòng trả; trần đo + 2 · LG-3: đo 35 → 42 (+5 câu, +65 dòng ×1 · +147 ×3), trần đo + 2 · LG-8: đo 34 → 37 (+3 câu, +88 dòng), trần giữ · TD4: đo 61 (trước 64); TL-NEN: đo 45 (trước 60) · TL-VIEC: đo 32 (trước 45)
  'GVCN_THUONG /my-work': 52, /* Đợt 32b +1 (lý do ở 'GVCN /my-work') · PR-21b −1 · PR-20b K2-08 +5 (lý do ở 'GVCN /my-work') */   // PR-TB3: +1 câu (tin chuông chưa đọc ≤ 6 dòng cho pop-up Nhắc việc) → 47 · N219 A3: 45 → 46 — +1 câu ngày rời lớp (`roiLop`, một câu cho cả lô, CHỈ khi có em đã rời lớp gốc của việc Ý thức: seed HV 93 chuyển FT 101 → 102 trước hạn) · TU2-2 (PA đang chạy): + 0 câu (cùng câu Sắp tới, bỏ cận trên 7 ngày), trần giữ · LG-13 (Sắp tới): +2 câu (PA tới kỳ đi từ em lớp GV · em đợt BC PH sắp mở — chỉ tuần trước ngày mở), +~50 dòng trả; trần đo + 2 · LG-3: đo 35 → 42 (+5 câu, +43 dòng), trần đo + 2 · LG-8: đo 34 → 37 (+3 câu, +64 dòng), trần giữ · TD4: đo 61 (trước 64); TL-NEN: đo 46 (trước 61) · TL-VIEC: đo 33 (trước 46)
  /* PR-Ra: trang "Công việc" dùng lại /my-work cho QL·QT, cộng chế độ nguoi=tat-ca/{gv} (Q1–Q2). */
  /* BPXL-1 (N57): đường mới đo — trần = max(đo + 10, ⌈đo × 1,3⌉). /my-work: BPXL không việc theo luật (không lượt myWork); Tổng quan MT: không lượt myWork (Admin đo 28). */
  'BPXL /demo/session': 13, 'BPXL /ke-hoach-test/lop': 20, 'BPXL /ke-hoach-test/ft/{lopFT}': 23, 'BPXL /my-work': 12, 'BPXL /tong-quan/mock-test': 27,   // đo 3 · 10 · 13 · 2 · 17
  'BPXL /classes/{lopFT}/xep-lich': 13, 'QL /classes/{lopFT}/xep-lich': 13,   // VAI-0 (N77): đo 3 · 3 → max(đo + 10, ⌈đo × 1,3⌉)
  /* VAI-0 (N75 / N76): Công việc GĐCN / Lead TVV — đo 31 · 10 (Của tôi) · 51 · 54 (Tất cả) → max(đo + 10, ⌈đo × 1,3⌉). */
  'GDCN /my-work': 41, 'LEADTVV /my-work': 20, 'GDCN /my-work?nguoi=tat-ca': 67, 'LEADTVV /my-work?nguoi=tat-ca': 71,
  'ADMIN /my-work': 19,   // N234 PR-C: đo 6 → 9 (+3 câu của dòng theo dõi Báo cáo PH `dongTheoDoiBcPh`: một lô cho mọi lớp chi nhánh, không theo số lớp; nhớ tới lần ghi kế tiếp) → max(đo + 10, ⌈đo × 1,3⌉) · RA-DOC-0611: đường mới đo — đo 12 (gồm 4 câu việc Xuất báo cáo PH, N108 bỏ)
  /* N234 PR-C: panel đợt theo dõi Báo cáo PH — đo 3 (dòng đã nhớ + 1 câu phân công cho mọi lớp); chi tiết lớp — đo 7 (= trang Báo cáo PH của lớp). → max(đo + 10, ⌈đo × 1,3⌉). */
  'ADMIN /bao-cao-ph/theo-doi/{bcDot}': 13, 'QT /bao-cao-ph/theo-doi/{bcDot}': 13, 'ADMIN /bao-cao-ph/theo-doi/{bcDot}/lop/{bcDotLop}': 17,
  'QL /my-work': 49,   // PR-TB3 +1 (tin chuông chưa đọc ≤ 6 dòng cho pop-up Nhắc việc — `tinChuaDoc`, một câu; GV-1 ×3 sau gộp A3 đo 49) · AU-VIEC N49: đo 39 → 45 (+5 câu như dòng `branchId` dưới), trần giữ · PC-GV-A +1 (quét lịch đổi phân công GV tới hạn — một câu rẻ trong `quetLenhDenHan`, mọi đường đọc có quét); SV-NX-CASE +1 (MT mới nhất của em, một câu / trang); TD4: đo 61 (trước 64); SV-YT-TVV +1 (việc Trao đổi với PH: một câu); SV-TVV-VIEC +1 (Chốt ngày thi + Bổ sung hồ sơ: một câu); SEED-UX +1 (em "Đã thi · chờ KQ" theo ngày → câu đọc việc Cập nhật KQ thi thật có dữ liệu); MAIN-DO +1 (SEED-UX BU_MT2: 4 em MT2 chưa đạt có Case → `napTruocPhamVi` nạp thêm một lô; ×1 = ×3); P9a XET-LAI +2 (tập Xét lại: Final + mốc + Mini Test + Trao đổi với PH một câu, quyết định, bổ trợ — thay 4 câu cũ; đo 70); TL-NEN: đo 54 (trước 69) · TL-VIEC: đo 39 (trước 54)
  'QT /my-work': 48,   // PC-GV-A +1 (quét lịch đổi phân công GV tới hạn); SV-NX-CASE +1; TD4: đo 60 (trước 64); SV-YT-TVV +1; SV-TVV-VIEC +1; SEED-UX +1 (em "Đã thi · chờ KQ" theo ngày → câu đọc việc Cập nhật KQ thi thật có dữ liệu); MAIN-DO +1 (SEED-UX BU_MT2: 4 em MT2 chưa đạt có Case → `napTruocPhamVi` nạp thêm một lô; ×1 = ×3); P9a XET-LAI +2 (tập Xét lại: Final + mốc + Mini Test + Trao đổi với PH một câu, quyết định, bổ trợ — thay 4 câu cũ; đo 70); TL-NEN: đo 54 (trước 69) · TL-VIEC: đo 39 (trước 54)
  'QL /my-work?nguoi=tat-ca': 82,   // Đợt 10 +3: bảng giờ của hạn (`viec_han_gio`, nhớ tiến trình) · thẻ quá hạn chờ tự duyệt · mốc `tu_duyet_tu` (chỉ khi có thẻ quá hạn), hai câu sau tối đa 1 lần / phút · PR-21b −1 (như GVCN) · N204 H1: `chiTietChuyenLop` đã bỏ (khung rời danh sách, −1 câu; trần giữ) · S9 PR 2 +1: lớp đích + tuần của việc chính Chuyển lớp (`chiTietChuyenLop`, MỘT câu cho cả danh sách, chỉ khi có dòng hạng mục chuyen-lop) · N167 tên ghi đè +1: `tenGhiDeMap` (nhớ theo bảng — nguội trong phép kiểm sau xoaNho; request thật 0 câu khi không ai đổi tên việc) · N154 PR2 +1: đọc ghi đè người phụ trách (`ghiDeHieuLuc`, một câu mỗi request) · N140 PR-A2 +1: dòng "Nhận Case" (một câu, chỉ khi có Case chờ nhận — demo 4) · N91 +2: dòng việc chính "SOS · {HV}" (`dongChaCongViec`, một câu cho tập lớp) + giữ vai Head (phần Meeting có ngay — lùi MỘT Head, một câu / request) · KHAN (N84) +1: cờ Khẩn cấp một câu (`ganKhan`, khoá chính viec_khan) · đo 70 + 2 (rà PTA: như các dòng khác) — gộp main 26/11 (4 PR) + VAI-0 · VAI-0 (N74) +1: người giữ vai Head / Quản trị / Lead TVV một câu mỗi request (Head lùi MỘT người `headCua`) · AU-VIEC N49: đo (phép OV11c-9, demo MB) 66 sau khi gộp AU-SO gói 1 (+3 câu: tiến độ lớp + tuỳ chỉnh đợt của chi nhánh; em + bản ghi chỉ khi có đợt quá hạn > 7 ngày), trần đo + 2 · LG-3: "Tất cả" có việc Báo cáo PH của GV trong phạm vi (= "Của một GV") — +5 câu (phân công nhớ, tiến độ lớp, tuỳ chỉnh đợt, em, bản ghi đủ), demo MB đo 63, trần đo + 2; ×3 45 → 50 câu, 2085 → 2252 dòng · GV-CU-BO-TRO +1 (Người dạy nhóm `mt:` — `nguoiDayNhom`, một câu khi tập có PA bổ trợ miễn phí) · PHOI-HOP-SOS-INFO: đo 57 (+3 câu: lượt + điểm + lịch kỹ năng của thẻ kết quả SOS, một lô cho cả tập lớp, không theo lớp / em), trần đo + 2; TD4: đo 69 (trước 76) — một lần `listAttempts`; 16/10 +1 OV-13k (xem_nx_s) +1 OV-13m (Chọn bước tiếp) = 73; SV-YT-TVV +1, SV-TVV-VIEC +1 = 75; SEED-UX +1 (em "Đã thi · chờ KQ" theo ngày → câu đọc việc Cập nhật KQ thi thật có dữ liệu); MAIN-DO +1 (SEED-UX BU_MT2: 4 em MT2 chưa đạt có Case → `napTruocPhamVi` nạp thêm một lô; ×1 = ×3); V5 SV-SO1 +1 (ngữ cảnh Case "Làm thay" một câu); P9a XET-LAI +2 (Xét lại lộ trình: Final + mốc + Mini Test + Trao đổi với PH một câu, quyết định, bổ trợ thay 4 câu cũ — đo 80) · TL-VIEC: đo 44 (trước 64)
  'QT /my-work?nguoi=tat-ca': 64, /* Đợt 36a +1: việc Xếp lịch MT của HV FT thiếu MT (`docThieuMt`), một câu cho cả phạm vi, đo 63 → 64 · PR-21b −1 · PR-20b K2-08 +3 (lý do ở 'GVCN /my-work') */   // N204 H1: `chiTietChuyenLop` đã bỏ (khung rời danh sách, −1 câu; trần giữ) · S9 PR 2 +1: lớp đích + tuần của việc chính Chuyển lớp (`chiTietChuyenLop`, MỘT câu cho cả danh sách, chỉ khi có dòng hạng mục chuyen-lop) · N154 PR2 +1: đọc ghi đè người phụ trách (một câu mỗi request) · PHOI-HOP-SOS-INFO: +3 câu như QL (đo 57); TD4: đo 69 (trước 76); 16/10 +1 OV-13k +1 OV-13m = 73; SV-YT-TVV +1, SV-TVV-VIEC +1 = 75; SEED-UX +1 (em "Đã thi · chờ KQ" theo ngày → câu đọc việc Cập nhật KQ thi thật có dữ liệu); MAIN-DO +1 (SEED-UX BU_MT2: 4 em MT2 chưa đạt có Case → `napTruocPhamVi` nạp thêm một lô; ×1 = ×3); V5 SV-SO1 +1 (ngữ cảnh Case "Làm thay" một câu); P9a XET-LAI +2 (Xét lại lộ trình: Final + mốc + Mini Test + Trao đổi với PH một câu, quyết định, bổ trợ thay 4 câu cũ — đo 80) · TL-VIEC: đo 44 (trước 64)
  'GVCN /my-work?nguoi=tat-ca': 12,   // TL-NEN: đo 2 (trước 7)
  'QL /my-work?nguoi=tat-ca&branchId={cn}': 63, /* PR-20b K2-08 +3 (lý do ở 'GVCN /my-work') */ 'QT /my-work?nguoi=tat-ca&branchId={cn}': 63, /* PR-20b K2-08 +3 (lý do ở 'GVCN /my-work') */   // N204 H1: `chiTietChuyenLop` đã bỏ (khung rời danh sách, −1 câu; trần giữ) · S9 PR 2 +1: lớp đích + tuần của việc chính Chuyển lớp (`chiTietChuyenLop`, MỘT câu cho cả danh sách, chỉ khi có dòng hạng mục chuyen-lop) · N154 PR2 +1: đọc ghi đè người phụ trách (một câu mỗi request) · N140 PR-A2 +1: dòng "Nhận Case" (một câu, chỉ khi có Case chờ nhận — demo 4) · N91: 56 → 57 (`dongChaCongViec` — một câu cho tập lớp) · AU-VIEC N49 (Báo cáo PH quá hạn cho QL): đo 49 → 54 (+5: tiến độ lớp, tuỳ chỉnh đợt — chi nhánh; em + bản ghi chỉ khi có đợt quá hạn > 7 ngày sau ngày bật), trần đo + 2 · LG-3: đo 50 (+5 câu như trên; dòng 2037 → 2204 ×3), trần đo + 2 · PHOI-HOP-SOS-INFO: đo 47 (+3 như trên, demo chi nhánh có ít lớp SOS hơn), trần đo + 2; DOC-THUA: đo 44 (Trao đổi với PH lọc chi nhánh trong SQL — cùng số câu), trần đo + 2
  'QL /my-work?nguoi=7': 54, /* Đợt 32b +1 (lý do ở 'GVCN /my-work') · PR-20b K2-08 +5 (lý do ở 'GVCN /my-work') */   // P13 KET-PET +1: dữ liệu demo MB PET 01 tách 4 môn (GV 7 dạy L và S thay L+S) — mã P13 trên dữ liệu main đo 68, trên dữ liệu mới 69; TL-NEN: đo 52 (trước 67) · TL-VIEC: đo 38 (trước 52)
  /* OV-14c: GV không phải GV Speaking — rỗng (đo 4); GV Speaking đo ở prOv14c (`TRAN_CHAM_SPEAKING`, đo 14). */
  'GVCN /my-work/cham-speaking': 14, 'GVBM /my-work/cham-speaking': 14, 'QL /my-work/cham-speaking': 14,   // TD4: đo 66 (trước 70)
  'GVCN /my-work/cham-speaking?cn=khac': 14, 'GVBM /my-work/cham-speaking?cn=khac': 14, 'QL /my-work/cham-speaking?cn=khac': 14,   // S-CHEO-CN: cùng trần đường chính (GV không S rỗng)
  /* PR-DUYET: đo khi hộp đã có thẻ thật (Task 4) — trần max(sau+10, ⌈sau×1,3⌉). */
  'QL /yeu-cau?hop=cho-duyet': 26,   // PR-CT gộp LT2b: 34 → 38   // PR-LT2a (11): demo G1–G5 có thẻ ke_hoach_bo_tro → loại thẻ thêm câu nạp (đo 32, MỘT lần mỗi loại, không theo số thẻ); PR-YT4 sau khi gộp PR-SOS: thẻ khong_theo_doi + bao_len_y_thuc cùng nạp (đo 29, +3,6%); PR-HVL (10): demo H1 thêm một thẻ "không theo dõi" chờ duyệt → đo 30   // PR-LT2b: hai loại thẻ Báo QL mới (+1–2 câu nap); TL-NEN: đo 16 (trước 27)
  'QT /yeu-cau?hop=cho-duyet': 26,   // PR-CT gộp LT2b: 33 → 37; TL-NEN: đo 16 (trước 26)
  'GVCN /yeu-cau?hop=cho-duyet': 12,
  'QL /yeu-cau?hop=cho-duyet&cuaToi=1': 24, 'QT /yeu-cau?hop=cho-duyet&cuaToi=1': 14,   // PR-05: đo 14 / 4 (QT thuần không làm Head → rỗng) — max(đo + 10, ⌈đo × 1,3⌉)
  /* PR-VAI-b (V1/K3-47): dải chờ duyệt của hồ sơ HV — đo 21/20/7, trần max(sau+10, ⌈sau×1,3⌉). */
  'QL /yeu-cau?studentId=1': 14,   // TL-NEN: đo 4 (trước 15)
  'QT /yeu-cau?studentId=1': 14,   // TL-NEN: đo 4 (trước 14)
  'GVCN /yeu-cau?studentId=1': 12,
  'QL /yeu-cau?hop=cho-duyet&xem=da-xu-ly': 24,   // PR-CT gộp main (LT2a + GV + demo CT): 29 → 30   // PR-SOS: loại thẻ khong_theo_doi thêm câu nạp (đo 23); + thẻ Ý thức PR-YT4 (đo 27)   // PR-CT: 28 → 29 (gộp main); TL-NEN: đo 14 (trước 25)
  'QT /yeu-cau?hop=cho-duyet&xem=da-xu-ly': 24,   // PR-CT gộp main (LT2a + GV + demo CT): 28 → 29   // PR-SOS: loại thẻ khong_theo_doi thêm câu nạp (đo 22)   // PR-CT: 27 → 28 (gộp main); TL-NEN: đo 14 (trước 24)
  'GVCN /yeu-cau?hop=cua-toi': 23,   // PR-CT gộp main (LT2a + GV + demo CT): 27 → 28   // PR-CT: 25 → 27 (gộp main); TL-NEN: đo 13 (trước 23)
  'GVBM /yeu-cau?hop=cua-toi': 13,   // PR-CT gộp main (LT2a + GV + demo CT): 21 → 22; TL-NEN: đo 3 (trước 13)
  'QL /yeu-cau/dem': 15,   // TL-NEN: đo 5 (trước 16)
  'GVCN /yeu-cau/dem': 13,   // TL-NEN: đo 3 (trước 13)
  'GVBM /yeu-cau/dem': 13,   // TL-NEN: đo 3 (trước 13)
  'GVCN_THUONG /yeu-cau/dem': 13,   // TL-NEN: đo 3 (trước 13)
  'QT /yeu-cau/dem': 15,   // TL-NEN: đo 5 (trước 15)
  'QL /yeu-cau/dem?cuaToi=1': 15, 'QT /yeu-cau/dem?cuaToi=1': 15,   // N210: cùng câu với không lọc (lọc chi nhánh Head trong JS)
  'QL /mgmt-tasks': 17,
  'QT /mgmt-tasks': 17,
  'CX /mgmt-tasks': 17,   // VH-1: đo 8 (main QL / QT 6: +1 người theo dõi, +1 nhóm)
  'QL /mgmt-tasks/nhom': 10, 'QT /mgmt-tasks/nhom': 10, 'CX /mgmt-tasks/nhom': 10,   // VH-1: đo 3
  'QL /viec-lap': 13, 'TVV /viec-lap': 13, 'BPXL /viec-lap': 13, 'QL /viec-lap/{khungLap}': 20, 'BPXL /viec-lap/{khungLap}': 20,   // Đợt 98: đo 3 (danh sách một câu) · 10 (khung bốn câu, lịch sử, quyền)
  'QT /mgmt-tasks/nhom?dem=1': 11, 'QL /mgmt-tasks/nhom?dem=1': 11,   // N427: đo 4 (+1 câu đếm)
  'QL /giao-viec/xu_ly/{emXl}': 25, 'QT /giao-viec/xu_ly/{emXl}': 24,   // BAOPH-0 (4.6): đo 13 (trạng thái Ý thức của em + việc con) → đo + 10 · L61 (N158): cụm vi phạm + trả lại mở + Trao đổi với PH (Head trả lại được) đo 12 → 16
  'QL /giao-viec/bao_ph/{viecBaoPh}': 23, 'QT /giao-viec/bao_ph/{viecBaoPh}': 23, 'TVV /giao-viec/bao_ph/{viecBaoPh}': 23,   // Đợt 72 (N571): đo 23 (+1 câu tệp của việc chính; web thôi gọi `/attachments` từng vi phạm) · N244: đo 22 (+1 câu ảnh Mô tả / Kết quả của việc — `tepCuaNhieu`, một câu cho cả khối, không theo số ô) · PR-16 ④ (N238): TVV đo 20 → 21 (+1 câu nội dung đã báo cùng lần — `noiDungDaBao`, một câu cho mọi em, chỉ khi việc đã xong) · PR ① (N173): TVV đo 19 → 20 (+1 câu người giữ vai — người theo dõi mặc định của việc con lẻ; QL · QT đo 21 · 20 trong trần) · VH-1b: đo 10 · 10 · 8 (+1 câu Mô tả); BAOPH-0: đo 11 (+1 câu việc con) · CV-M2b (N103): +1 câu (mô tả lập sẵn việc chính SOS đọc việc con theo vai — một câu, không theo số việc): đo 20 · 19 · 19
  'QL /attachments?ownerType=violation&ownerId={vp}': 13, 'QT /attachments?ownerType=violation&ownerId={vp}': 11, 'TVV /attachments?ownerType=violation&ownerId={vp}': 13,   // NHẸ HƠN PR-2b: đo 7 · 5 · 7 (tệp vi phạm khi mở dòng)
  'GVCN /mgmt-tasks': 12,
  'QL /mgmt-tasks?hang=qua-han': 17,
  'QT /mgmt-tasks?hang=qua-han': 17,
  'QL /meeting/board': 23,
  'QT /meeting/board': 23,
  'GVCN /highlights': 24,
  'GVBM /highlights': 24,
  'GVCN_THUONG /highlights': 24,
  'QL /classes': 30,
  'GVCN /classes': 30,
  'GVBM /classes': 30,
  'GVCN_THUONG /classes': 30,
  'QT /classes': 29,
  'QL /classes?branchId=1': 32,
  'QT /classes?branchId=1': 31,
  /* PR-HVL (3): mốc 51 (QT 49) + việc tiếp theo/Ý thức/thẻ chờ duyệt theo lô đo 59 (QT 57) — trần kế hoạch = mốc + 12. */
  /* PR-S4F #5: +3 câu — `quetYeuCau` trước khi đếm thẻ chờ duyệt (badge = hộp); nhớ theo request nên chỉ một lần. */
  /* PR-LT2a (Task 7): +1 câu `emCoBaoPhChuaLam` (việc Trao đổi với PH về kết quả Test của GVCN, MỘT câu theo lô) — đo 67; trần 66 → 72 (+9%, < 30%). */
  /* TURSO-1211: danh sách + Đang SOS CÙNG request — đo QL 68 · GVCN / GVBM / GVCN_THUONG 70 · QT 69 · TVV 49 · CX 73 · Admin 52 (riêng: QL 52 + 22) → max(đo + 10, ⌈đo × 1,3⌉). */
  'QL /hoc-vien-lop?kem=sos': 87, 'GVCN /hoc-vien-lop?kem=sos': 89, 'GVBM /hoc-vien-lop?kem=sos': 89, 'GVCN_THUONG /hoc-vien-lop?kem=sos': 89,
  'QT /hoc-vien-lop?kem=sos': 88, 'TVV /hoc-vien-lop?kem=sos': 88, 'CX /hoc-vien-lop?kem=sos': 93, 'ADMIN /hoc-vien-lop?kem=sos': 66,
  'QL /hoc-vien-lop': 58,   // SV-SO3: +2 câu (hàng HV khu d: tuần thi + lượt trước có Overall, một lần / trang): đo 70, trần đo+10; TL-NEN: đo 55 (trước 69); TL-HVL: đo 48 (trước 51)
  'GVCN /hoc-vien-lop': 59,   // PR-UXF-a VN29: +4 câu (listAttempts một lần/trang cho việc nhập điểm của GV — chỉ lớp người xem dạy): đo 72, trần min(max(đo+10, ⌈đo×1.3⌉), ⌊cũ×1.3⌋); TL-NEN: đo 57 (trước 71); TL-HVL: đo 50 (trước 53)
  'GVBM /hoc-vien-lop': 60,   // PR-UXF-a VN29: +4 câu (listAttempts một lần/trang cho việc nhập điểm của GV — chỉ lớp người xem dạy): đo 73, trần min(max(đo+10, ⌈đo×1.3⌉), ⌊cũ×1.3⌋); TL-NEN: đo 57 (trước 71); TL-HVL: đo 50 (trước 53)
  'GVCN_THUONG /hoc-vien-lop': 59,   // PR-UXF-a VN29: +4 câu (listAttempts một lần/trang cho việc nhập điểm của GV — chỉ lớp người xem dạy): đo 72, trần min(max(đo+10, ⌈đo×1.3⌉), ⌊cũ×1.3⌋); TL-NEN: đo 57 (trước 71); TL-HVL: đo 50 (trước 53)
  'QT /hoc-vien-lop': 58,   // TL-NEN: đo 52 (trước 69); TL-HVL: đo 48 (trước 51)
  'QL /hoc-vien-lop?phamVi=chi-nhanh&branchId=1': 61,   // SV-SO3: +2 câu (hàng HV khu d: tuần thi + lượt trước có Overall, một lần / trang): đo 73, trần đo+10; TL-NEN: đo 55 (trước 69); TL-HVL: đo 48 (trước 51)
  'QT /hoc-vien-lop?phamVi=chi-nhanh&branchId=1': 61,   // SV-SO3: +2 câu (hàng HV khu d: tuần thi + lượt trước có Overall, một lần / trang): đo 73, trần đo+10; TL-NEN: đo 55 (trước 69); TL-HVL: đo 48 (trước 51)
  'QL /hoc-vien-lop?phamVi=chi-nhanh&branchId=1&them=1': 62,   // OV-15h2: đo 77 (= trang 71 + `chiTietCaseMo` Case đang mở + một câu tuần thi) → đo + 10; TL-NEN: đo 61 (trước 75); TL-HVL: đo 49 (trước 57)
  'QL /classes/3/overview': 41,   // PR-CT gộp LT2b: 61 → 62; TL-NEN: đo 37 (trước 55); TL-HVL: đo 33 (trước 37)
  'GVCN /classes/3/overview': 44,   // PR-UXF-a VN29: +6 câu (listAttempts một lần/trang cho việc nhập điểm của GV — chỉ lớp người xem dạy): đo 66, trần min(max(đo+10, ⌈đo×1.3⌉), ⌊cũ×1.3⌋)   // PR-CT gộp LT2b: 61 → 62; TL-NEN: đo 41 (trước 57); TL-HVL: đo 35 (trước 39)
  'GVBM /classes/3/overview': 44,   // PR-UXF-a VN29: +6 câu (listAttempts một lần/trang cho việc nhập điểm của GV — chỉ lớp người xem dạy): đo 66, trần min(max(đo+10, ⌈đo×1.3⌉), ⌊cũ×1.3⌋)   // PR-CT gộp LT2b: 61 → 62; TL-NEN: đo 41 (trước 57); TL-HVL: đo 35 (trước 39)
  'GVCN_THUONG /classes/3/overview': 44,   // PR-UXF-a VN29: +6 câu (listAttempts một lần/trang cho việc nhập điểm của GV — chỉ lớp người xem dạy): đo 66, trần min(max(đo+10, ⌈đo×1.3⌉), ⌊cũ×1.3⌋)   // PR-CT gộp LT2b: 61 → 62; TL-NEN: đo 41 (trước 57); TL-HVL: đo 35 (trước 39)
  'QT /classes/3/overview': 40,   // PR-CT gộp LT2b: 58 → 59   // PR-CT gộp main (LT2a + GV + demo CT): 57 → 58   // PR-S4F #5: +3 câu quét thẻ chờ duyệt   // PR-CT: 54 → 57 (gộp main); TL-NEN: đo 36 (trước 53); TL-HVL: đo 32 (trước 36)
  /* PR-HVL (2): mốc 46 (QT 43) + Case mở theo lô (`chiTietCaseMo`) đo 50 (QT 47) — trần kế hoạch = mốc + 6. */
  /* PR-HVL (5): `/classes/:id/can-ho-tro` đo 25 (QT 22) = `/cases?classId=` 17 (QT 14) + 8 — đúng trần kế hoạch. */
  /* PR-HVL (7): `/classes/:id/progress` đo 17 (QT 16) sau khi thêm `tomTatMt` — trần = đo + 3. */
  'QL /classes/3/progress': 20,
  'GVCN /classes/3/progress': 20,
  'GVBM /classes/3/progress': 20,
  'GVCN_THUONG /classes/3/progress': 20,
  'QT /classes/3/progress': 19,
  /* PR-SL: ⋮ Sửa thông tin học viên đo 16 (GVCN 17), đọc theo lô — trần = đo + 3. */
  'QL /classes/3/sua-ca-lop': 19,
  'GVCN /classes/3/sua-ca-lop': 20,
  'QL /classes/3/can-ho-tro': 25,
  'GVCN /classes/3/can-ho-tro': 25,
  'GVBM /classes/3/can-ho-tro': 25,
  'GVCN_THUONG /classes/3/can-ho-tro': 25,
  'QT /classes/3/can-ho-tro': 22,
  /* OV-3c: đo 13 (QT 12) — trần max(đo + 10, ⌈đo × 1.3⌉). */
  'QL /classes/3/ket-qua-dau-ra': 23, 'GVCN /classes/3/ket-qua-dau-ra': 23, 'GVBM /classes/3/ket-qua-dau-ra': 23,
  'GVCN_THUONG /classes/3/ket-qua-dau-ra': 23, 'QT /classes/3/ket-qua-dau-ra': 22,
  /* OV-12g: Góp ý hàng tuần đo 9 (QT 8) — trần max(đo + 10, ⌈đo × 1.3⌉). */
  /* SV-BAI-LOP: trần ≈ ⌈đo × 1,3⌉ + 1 (đo 22/10: bài trên lớp 15 · 12 · 15 · 15 · lịch sử 6 · 4 · 7 · 7). */
  'QL /students/1/bai-tren-lop': 20, 'QT /students/1/bai-tren-lop': 16, 'GVCN /students/1/bai-tren-lop': 20, 'GVBM /students/1/bai-tren-lop': 20,
  'QL /lich-su?loai=bai-lop&id=1': 9, 'QT /lich-su?loai=bai-lop&id=1': 6, 'GVCN /lich-su?loai=bai-lop&id=1': 10, 'GVBM /lich-su?loai=bai-lop&id=1': 10,
  'QL /classes/3/gop-y': 19, 'GVCN /classes/3/gop-y': 19, 'GVBM /classes/3/gop-y': 19, 'GVCN_THUONG /classes/3/gop-y': 19, 'QT /classes/3/gop-y': 18,
  'QL /classes/6/gop-y': 19, 'GVCN_THUONG /classes/6/gop-y': 19, 'QT /classes/6/gop-y': 18,
  /* S12: Tiến độ trên lớp của lớp — đo 7 câu (09/12), trần 9. */
  'QL /classes/3/tien-do': 9, 'GVCN /classes/3/tien-do': 9, 'GVBM /classes/3/tien-do': 9, 'GVCN_THUONG /classes/3/tien-do': 9, 'QT /classes/3/tien-do': 9,
  'QL /classes/6/tien-do': 9, 'GVCN_THUONG /classes/6/tien-do': 9, 'QT /classes/6/tien-do': 9,
  /* XM-K6: lớp thường + MỘT câu Kết quả PA / buổi / Mini Test theo lô Case (bản chép thật 15/11: 8 → 9 câu, 111–132 → 125–148 dòng, không thêm quét cả bảng); FT không đổi. */
  'QL /classes/6/can-ho-tro': 26,
  'GVCN_THUONG /classes/6/can-ho-tro': 26,
  'QT /classes/6/can-ho-tro': 23,
  'QL /classes/3/roster': 32,   // TL-NEN: đo 27 (trước 32); TL-HVL: đo 23 (trước 27)
  'GVCN /classes/3/roster': 32,   // PR-UXF-a VN29: +6 câu (listAttempts một lần/trang cho việc nhập điểm của GV — chỉ lớp người xem dạy): đo 57, trần min(max(đo+10, ⌈đo×1.3⌉), ⌊cũ×1.3⌋); TL-NEN: đo 28 (trước 32); TL-HVL: đo 23 (trước 27)
  'GVBM /classes/3/roster': 32,   // PR-UXF-a VN29: +6 câu (listAttempts một lần/trang cho việc nhập điểm của GV — chỉ lớp người xem dạy): đo 57, trần min(max(đo+10, ⌈đo×1.3⌉), ⌊cũ×1.3⌋); TL-NEN: đo 28 (trước 32); TL-HVL: đo 23 (trước 27)
  'GVCN_THUONG /classes/3/roster': 32,   // PR-UXF-a VN29: +6 câu (listAttempts một lần/trang cho việc nhập điểm của GV — chỉ lớp người xem dạy): đo 57, trần min(max(đo+10, ⌈đo×1.3⌉), ⌊cũ×1.3⌋); TL-NEN: đo 28 (trước 32); TL-HVL: đo 23 (trước 27)
  'QT /classes/3/roster': 31,   // TL-NEN: đo 26 (trước 30); TL-HVL: đo 22 (trước 26)
  /* PR-TD2-b: danh sách Trước/Sau nhẹ (đo 07/10, ×3 không đổi) — trần max(đo+10, ⌈đo×1,3⌉). */
  'QL /classes/3/roster?chiId=1': 21,
  'GVCN /classes/3/roster?chiId=1': 22,
  'GVBM /classes/3/roster?chiId=1': 22,
  'GVCN_THUONG /classes/3/roster?chiId=1': 22,
  'QT /classes/3/roster?chiId=1': 20,
  'QL /hoc-vien-lop/ids': 20,
  /* OV-15f: góc Lịch thi — đo 15–16 câu; quyền sửa tính theo LỚP (không theo em: 102 câu → 16). Trần = đo + 6.
     UI-HV-LOP: + chi tiết dưới hàng (lượt sắp tới, 2 câu nhật ký, điểm, Case mở qua `listCases` — cùng nguồn "Case mở" hàng HV) → đo 23–25, trần = đo + 4. */
  'QL /hoc-vien-lop/lich-thi?thang=2026-10,2026-11': 28,
  'QT /hoc-vien-lop/lich-thi?thang=2026-10,2026-11': 28,
  'TVV /hoc-vien-lop/lich-thi?thang=2026-10,2026-11': 29,
  'CX /hoc-vien-lop/lich-thi?thang=2026-10,2026-11': 27,
  'GVCN /hoc-vien-lop/lich-thi?thang=2026-10,2026-11': 28,   // OV-15f: đo 15 → đo + 6
  'GVBM /hoc-vien-lop/lich-thi?thang=2026-10,2026-11': 28,   // OV-15f: đo 15 → đo + 6
  'GVCN /hoc-vien-lop/ids': 19,
  'GVBM /hoc-vien-lop/ids': 19,
  'GVCN_THUONG /hoc-vien-lop/ids': 19,
  'QT /hoc-vien-lop/ids': 21,
  /* PR-HVL (6): `issueBoard` chỉ gọi `planOutcomes` MỘT lần — mốc 22 (QT 21) → đo 16 (QT 15); trần = đo + 2 (kế hoạch: ≤ mốc + 2). Đường `/o` (danh sách sau số) đo 17 (QT 16). */
  'QL /classes/3/issue-board?category=listening': 18,
  'GVCN /classes/3/issue-board?category=listening': 18,
  'GVBM /classes/3/issue-board?category=listening': 18,
  'GVCN_THUONG /classes/3/issue-board?category=listening': 18,
  'QT /classes/3/issue-board?category=listening': 17,
  'QL /classes/3/issue-board/o?category=listening&cot=case': 19,
  'GVCN /classes/3/issue-board/o?category=listening&cot=case': 19,
  'GVBM /classes/3/issue-board/o?category=listening&cot=case': 19,
  'GVCN_THUONG /classes/3/issue-board/o?category=listening&cot=case': 19,
  'QT /classes/3/issue-board/o?category=listening&cot=case': 18,
  'QL /classes/3/issue-board/o?category=overall&cot=overall&kind=mt1': 11,
  'GVCN /classes/3/issue-board/o?category=overall&cot=overall&kind=mt1': 11,
  'GVBM /classes/3/issue-board/o?category=overall&cot=overall&kind=mt1': 11,
  'GVCN_THUONG /classes/3/issue-board/o?category=overall&cot=overall&kind=mt1': 11,
  'QT /classes/3/issue-board/o?category=overall&cot=overall&kind=mt1': 11,
  'QL /classes/3/phan-tich-lop': 23,
  'GVCN /classes/3/phan-tich-lop': 22,   // 39c: đo 17 (thêm bảng kỹ năng, bớt /issue-board mỗi lần mở dòng)
  'GVBM /classes/3/phan-tich-lop': 22,   // 39c: đo 17 (thêm bảng kỹ năng, bớt /issue-board mỗi lần mở dòng)
  'GVCN_THUONG /classes/3/phan-tich-lop': 22,   // 39c: đo 17 (thêm bảng kỹ năng, bớt /issue-board mỗi lần mở dòng)
  'QT /classes/3/phan-tich-lop': 22,
  'QL /classes/3/y-thuc': 32,   // PR-79: +1 câu cố định cả 5 vai — việc con của mọi tuyến một lô (`themViecCon`) ·   // PR-D: +2 câu cố định cả 5 vai — lượt SOS còn mở của lớp (số tab "Tình hình học tập") + tuyến các lượt đó một lô (màu theo hạn) ·   // N282 (PR-78): +1 câu cố định cả 5 vai — bước Meeting của lần RP4 + Meeting (bộ demo có) đọc người giữ vai (`nguoiGiuVai`, nhớ request, không theo số dòng) ·   // PR-70 N278 ②: Meeting CX Head duyệt còn việc TVV mở (không còn "Đã thực hiện · PH dự" tự đóng) → tóm tắt tuyến thêm một lần xử lý, dựng theo lô (+2–3 câu, không theo số dòng) — đo 28 / 29 / 30 / 29 / 27
  'GVCN /classes/3/y-thuc': 33,
  'GVBM /classes/3/y-thuc': 34,   // PR-70 +3 · N269 ③: GV bộ môn + một câu quyền xử lý Ý thức (panel chỉ đọc qua Tuyến) — đo 27
  'GVCN_THUONG /classes/3/y-thuc': 33,
  'QT /classes/3/y-thuc': 31,   /* PR-70 +1 · PR-35 RC05: bước "Xử lý vi phạm" ở tóm tắt tuyến = người giữ (`nguoiGiuYThuc`, N83 lúc hạn — một câu cho cả lô, cùng nguồn danh sách) 25 → 26 · v31 hồ sơ lớp: + tóm tắt tuyến cùng lời gọi (`chuoiYThucLop`, một lô) · + đếm tệp vi phạm (một câu) — QT 23 → 24 · nhãn Khẩn dòng hồ sơ (`tomTat`, một câu `viec_khan`) 24 → 25 */
  // PR-YT2 (2), 23/09/2026 — mốc chốt ngay sau khi thêm đường, đo được 13 câu (QT 12 câu): max(sau+10, ⌈sau×1.3⌉).
  'QL /classes/3/violations': 20,
  'GVCN /classes/3/violations': 20,
  'GVBM /classes/3/violations': 20,
  'GVCN_THUONG /classes/3/violations': 20,
  'QT /classes/3/violations': 19,
  'QL /classes/3/cham': 30,
  'GVCN /classes/3/cham': 30,
  'GVBM /classes/3/cham': 30,
  'GVCN_THUONG /classes/3/cham': 30,
  'QT /classes/3/cham': 29,
  // PR-DL (7), 05/10/2026 — mốc chốt sau khi thêm đường (đo 17/16, 32/31, 16 câu): max(sau+10, ⌈sau×1.3⌉).
  'QL /classes/3/diem-theo-luot': 21,
  'GVCN /classes/3/diem-theo-luot': 21,
  'GVBM /classes/3/diem-theo-luot': 21,
  'QT /classes/3/diem-theo-luot': 20,
  'QL /classes/3/diem-theo-luot/mt:2': 35,   // TD2-a: đo 30 → max(đo+10, ⌈đo×1,3⌉), cũ 42
  'GVCN /classes/3/diem-theo-luot/mt:2': 35,   // TD2-a: đo 30 → max(đo+10, ⌈đo×1,3⌉), cũ 42
  'GVBM /classes/3/diem-theo-luot/mt:2': 35,   // TD2-a: đo 30 → max(đo+10, ⌈đo×1,3⌉), cũ 42
  'QT /classes/3/diem-theo-luot/mt:2': 34,   // TD2-a: đo 29 → max(đo+10, ⌈đo×1,3⌉), cũ 41
  /* OV-6b2: lớp liên tục MB PET 01 (id 30) — trần = max(đo+10, ⌈đo×1,3⌉), đo 12/10 (gồm 1–3 câu quét Checkpoint kế tiếp khi đọc). */
  'QL /classes/30/diem-theo-luot': 23, 'QT /classes/30/diem-theo-luot': 23,
  'QL /classes/30/diem-theo-luot/cp:1': 29, 'QT /classes/30/diem-theo-luot/cp:1': 31,   // TL-NEN: đo 19 (trước 25)
  'QL /ke-hoach-test/thuong/30': 30, 'QT /ke-hoach-test/thuong/30': 30,
  'QL /cases?classId=3': 22,
  'GVCN /cases?classId=3': 22,
  'GVBM /cases?classId=3': 22,
  'GVCN_THUONG /cases?classId=3': 22,
  'QT /cases?classId=3': 19,
  /* PR-S6F-b (UXF-a P2): roster lớp thường — id lớp {lopThuong} nay là 6 (các khoá /classes/5/… cũ không còn khớp, xem thân PR). Đo 01/10. */
  'QL /classes/6/roster': 36,   // TL-NEN: đo 29 (trước 35); TL-HVL: đo 27 (trước 30)
  'QT /classes/6/roster': 35,   // TL-HVL: đo 25 (trước 29)
  'GVCN_THUONG /classes/6/roster': 36,   // TD2-a: đo 55 → max(đo+10, ⌈đo×1,3⌉), cũ 76; TL-NEN: đo 30 (trước 35); TL-HVL: đo 27 (trước 30)
  // PR-UX1 (3), 23/09/2026 — Lịch Test gộp Cần chấm (thêm `listAttempts` cho khối Nợ tuần trước): 16 → 26 câu (QT 28),
  // vẫn ít hơn hai trang cũ cộng lại (16 + 24). Trần max(sau+10, ⌈sau×1.3⌉).
  // PR-LT3 06/10 — ba khối (khối 2 = hàng lớp tuần trước, thêm ~3 câu; mỗi tuần có ô hạn riêng thêm ~3): đo 30–34 câu (QT 34) — trong trần cũ, giữ.
  // LT-DONG-GV 23/11 — dòng "GV …" dưới mã lớp (`gvLop`, một lô phân công mọi lớp trên trang): +1 câu mọi vai, +4–15 dòng —
  // đo QL 20→21 · QT 23→24 · GVCN 18→19 · GVBM 18→19 · CX 22→23 · TVV 19→20; `?classId=` không đổi (19). Trong trần, giữ.
  // GO-GVLOP 28/11 — web bỏ dòng GV (#2312) → máy chủ gỡ `gvLop`: −1 câu mọi vai — đo QL 20→19 · QT 25→24 · GVCN 17→16 · GVBM 17→16 · CX 24→23 · TVV 19→18;
  // `?classId=` không đổi (18). Trần giữ.
  'QL /cham/lich-test': 30,   // TL-NEN: đo 20 (trước 27)
  'GVCN /cham/lich-test': 28,   // TL-NEN: đo 18 (trước 25)
  'GVBM /cham/lich-test': 29,   // TL-NEN: đo 19 (trước 26)
  'GVCN_THUONG /cham/lich-test': 28,   // TL-NEN: đo 18 (trước 25)
  'QT /cham/lich-test': 36,
  'QL /cham/lich-test?phamVi=tat-ca': 32,   // TL-NEN: đo 22 (trước 27)
  'GVCN /cham/lich-test?phamVi=tat-ca': 30,   // TL-NEN: đo 20 (trước 25)
  'GVBM /cham/lich-test?phamVi=tat-ca': 31,   // TL-NEN: đo 21 (trước 26)
  'GVCN_THUONG /cham/lich-test?phamVi=tat-ca': 30,   // TL-NEN: đo 20 (trước 25)
  'QT /cham/lich-test?phamVi=tat-ca': 38,
  'QL /cham/lich-test?classId=3': 36,
  'QT /cham/lich-test?classId=3': 35,
  'GVCN /cham/lich-test?classId=3': 36,
  'GVBM /cham/lich-test?classId=3': 36,
  // PR-VAI-b: đầu hồ sơ 30 giây (việc theo người, câu tóm tắt, bốn ô, Tạm dừng) — đo 97/94/99/99 (phiên 2, Task 9 bỏ `journeyRows`/`episodes`: 96/93/98/98) sau khi nhớ `programmeOfClass` theo request
  // và lấy tên người làm qua JOIN; giữ trần cứng 100 (luật +10/+30 % cho 107–109, vượt trần cứng).
  /* PR-Dọn (Task 9): gom câu hồ sơ HV 93–98 → 81–86 (JSON 4 vai × 3 em giống hệt) — trần hạ xuống đo + 10. */
  /* GIAM-COMPUTE: phần thẻ Case của mọi Case trên bảng kỹ năng nạp một câu mỗi loại (trước ~11 câu × số Case) — đo 67 · 67 · 69 · 67 (trước 79 · 79 · 81 · 79), trần max(đo + 10, ⌈đo × 1,3⌉). */
  'QL /students/1': 82,   // TURSO-LOG-1311: đo 62 → max(đo + 10, ⌈đo × 1,3⌉)
  'QT /students/1': 82,
  'GVCN /students/1': 84,   // TURSO-LOG-1311: đo 63
  'GVBM /students/1': 81,
  /* PR-Dọn (Task 1, Q2): ô chọn người theo một em — đo + 10. */
  'QL /ref/nguoi?nhom=giao_vien&studentId=1': 19,
  'QT /ref/nguoi?nhom=giao_vien&studentId=1': 17,
  'GVCN /ref/nguoi?nhom=giao_vien&studentId=1': 20,
  'GVBM /ref/nguoi?nhom=giao_vien&studentId=1': 20,
  /* PR-Dọn (9c): khoá lớp thường đổi /5 → /6 ({lopThuong} thật) — đo 01/10, trần max(đo + 10, ⌈đo × 1,3⌉), trần cứng 100. */
  'QL /classes/6/overview': 50,   // TD2-a: đo 70 → max(đo+10, ⌈đo×1,3⌉), cũ 97; TL-NEN: đo 49 (trước 65); TL-HVL: đo 42 (trước 46); RA-DOC-0611: đo 40 (trước 44)
  'QT /classes/6/overview': 49,   // TD2-a: đo 67 → max(đo+10, ⌈đo×1,3⌉), cũ 93; TL-NEN: đo 48 (trước 63); TL-HVL: đo 41 (trước 45); RA-DOC-0611: đo 39 (trước 43)
  'GVCN_THUONG /classes/6/overview': 52,   // TD2-a: đo 74 → max(đo+10, ⌈đo×1,3⌉), cũ 100; TL-NEN: đo 46 (trước 63); TL-HVL: đo 41 (trước 45)
  'QL /classes/6/phan-tich-lop': 23,
  'QT /classes/6/phan-tich-lop': 22,
  'GVCN_THUONG /classes/6/phan-tich-lop': 18,   // 39c: đo 14
  'QL /classes/6/y-thuc': 23,
  'QT /classes/6/y-thuc': 22,
  'GVCN_THUONG /classes/6/y-thuc': 23,
  'QL /classes/6/cham': 25,   // TD2-a: đo 22 → max(đo+10, ⌈đo×1,3⌉), cũ 35; TL-NEN: đo 17 (trước 22)
  'QT /classes/6/cham': 26,   // TD2-a: đo 21 → max(đo+10, ⌈đo×1,3⌉), cũ 34
  'GVCN_THUONG /classes/6/cham': 23,   // TD2-a: đo 22 → max(đo+10, ⌈đo×1,3⌉), cũ 35; TL-NEN: đo 15 (trước 20)
  'QL /cases?classId=6': 22,
  'QT /cases?classId=6': 19,
  'GVCN_THUONG /cases?classId=6': 22,
  'QL /ke-hoach-test/thuong/6': 29,
  'QT /ke-hoach-test/thuong/6': 28,
  /* PR-CL (B3): HV 1 (FT) → MB FOU 12 = nhánh FT → thường của xem trước (kế hoạch lượt, tuLopThuong, Case theo chương trình) — đo 08/10 QL 15 / QT 14;
     min(trần cũ, max(đo+10, ⌈đo×1,3⌉)) = trần cũ. */
  'QL /students/1/chuyen-lop?toClassId=6': 26,   // Đợt 13 +2: hạn việc môn đang mở của GV bộ môn (đọc đúng lớp đó) · Đợt 13 (N367) +2: người được giao việc Bàn giao của lớp, tên GV bộ môn (hộp báo giao việc)
  'QT /students/1/chuyen-lop?toClassId=6': 26,   // Đợt 13 +2: hạn việc môn đang mở của GV bộ môn (đọc đúng lớp đó) · Đợt 13 như QL · PR-84 (N291 B3) +1: đề xuất của GVCN đang chờ (theo chỉ mục đối tượng)
  'GVCN /students/1/chuyen-lop?toClassId=6': 13,
  'GVBM /students/1/chuyen-lop?toClassId=6': 13,
  /* GIAM-COMPUTE: đo 28 · 26 · 28 · 28 (trước 40 · 38 · 40 · 40). */
  'QL /students/1/skill-board': 38,
  'QT /students/1/skill-board': 36,
  'GVCN /students/1/skill-board': 38,
  'GVBM /students/1/skill-board': 38,
  'QL /cases/1': 41,
  'QT /cases/1': 38,
  'GVCN /cases/1': 41,
  'GVBM /cases/1': 41,
  // PR-Qb (sửa sau rà #75, vấn đề 5) — trần đo NGAY SAU khi bỏ isRatioClass/classProgressMany thừa ở profile.ts.
  // PR-VAI-b: thêm chương theo lớp (ghi danh, GVCN, quyết định chuyển lớp, Tạm dừng — số câu cố định) → đo 26/24/27/27 (trước 22/20/23/23); trần giữ.
  // Bù lại tab không còn gọi `/lich-su-lop` (21–23 câu một lượt — đường đã bỏ).
  'QL /students/1/hanh-trinh': 31,
  'QT /students/1/hanh-trinh': 29,
  'GVCN /students/1/hanh-trinh': 32,
  'GVBM /students/1/hanh-trinh': 32,
  'QL /students/1/hanh-trinh?giai-doan=thuong': 31,
  'QT /students/1/hanh-trinh?giai-doan=thuong': 29,
  'GVCN /students/1/hanh-trinh?giai-doan=thuong': 32,
  'GVBM /students/1/hanh-trinh?giai-doan=thuong': 32,
  'QL /students/1/su-kien': 22,   // Đợt 43a: đo 18
  'QT /students/1/su-kien': 21,   // Đợt 43a: đo 17
  'GVCN /students/1/su-kien': 23,   // Đợt 43a: đo 19
  'GVBM /students/1/su-kien': 23,   // Đợt 43a: đo 19
  'TVV /students/1/su-kien': 22,   // Đợt 43a: đo 18
  'BPXL /students/1/su-kien': 10,   // Đợt 43a: đo 6
  'QL /cases': 22,
  'GVCN /cases': 22,
  'GVBM /cases': 22,
  'GVCN_THUONG /cases': 22,
  'QT /cases': 19,
  'QL /tasks': 17,
  'GVCN /tasks': 14,
  'GVBM /tasks': 14,
  'GVCN_THUONG /tasks': 14,
  'QT /tasks': 17,
  // PR-Qb (sửa sau rà #75, vấn đề 5).
  'QL /notifications': 13,
  'GVCN /notifications': 13,
  'GVBM /notifications': 13,
  'GVCN_THUONG /notifications': 13,
  'QT /notifications': 13,   // CHUONG-V2 (XM-3): bỏ đồng bộ thông báo tự động — đo 3 (trước 3 trong mốc / ~21 khi đồng bộ, QT vừa ghi) → max(3 + 10, ⌈3 × 1,3⌉)
  'QL /notifications/trang': 13, 'GVCN /notifications/trang': 14, 'GVBM /notifications/trang': 13, 'GVCN_THUONG /notifications/trang': 14, 'QT /notifications/trang': 13,
  'QL /ke-hoach-test/lop?branchId=1': 22,   // PR-XLMT: +1 câu đếm "cần xếp lại"
  'GVCN /ke-hoach-test/lop?branchId=1': 15,   // QUYEN-LICH-MT: GV nay thấy lớp mình dạy (chỉ xem) → chạy các câu đếm theo lớp (HV, lượt, cần xếp lại, tiến độ) như QL; đo 15 / 14
  'GVBM /ke-hoach-test/lop?branchId=1': 15,   // QUYEN-LICH-MT: GV nay thấy lớp mình dạy (chỉ xem) → chạy các câu đếm theo lớp (HV, lượt, cần xếp lại, tiến độ) như QL; đo 15 / 14
  'GVCN_THUONG /ke-hoach-test/lop?branchId=1': 15,   // QUYEN-LICH-MT: như GVCN / GVBM — GV nay thấy lớp mình dạy
  'QT /ke-hoach-test/lop?branchId=1': 22,   // PR-XLMT: +1 câu đếm "cần xếp lại"
  'QL /ke-hoach-test/tim?q=minh&branchId=1': 15, 'QT /ke-hoach-test/tim?q=minh&branchId=1': 14,   // OV-15c: đo 5 / 4 → đo + 10
  'QL /ke-hoach-test/ghi-chu/lich-su?classId=3': 15, 'QT /ke-hoach-test/ghi-chu/lich-su?classId=3': 14,   // OV-15c: đo 5 / 4 → đo + 10
  'QL /ke-hoach-test/ft/3': 22,   // TD2-a: đo 17 → max(đo+10, ⌈đo×1,3⌉), cũ 30   // PR-XLMT: +1 câu đề nghị dời chờ duyệt (chip chờ Quản lý duyệt)
  'QL /ke-hoach-test/ft?phan={lopFT}': 22,   // N201: lô một lớp = lượt lẻ (đo 12)
  'QT /ke-hoach-test/ft/3': 21,   // TD2-a: đo 16 → max(đo+10, ⌈đo×1,3⌉), cũ 30   // PR-XLMT: +1 câu đề nghị dời chờ duyệt (chip chờ Quản lý duyệt)
  // PR-UX2: lưới lớp thường theo HV × kỹ năng — đo 25/24 câu, trần = max(đo+10, ⌈đo×1.3⌉).
  // PR-LT (rà PR #86) — mốc chốt trên số đo sau khi rà, giống công thức chung: max(sau+10, ⌈sau×1.3⌉).
  'QL /hoc-vien-lop/luu-tru': 21,
  'GVCN /hoc-vien-lop/luu-tru': 20,
  'GVBM /hoc-vien-lop/luu-tru': 20,
  'GVCN_THUONG /hoc-vien-lop/luu-tru': 20,
  'QT /hoc-vien-lop/luu-tru': 20,
  'QL /hoc-vien-lop/luu-tru?branchId=1': 21,
  'GVCN /hoc-vien-lop/luu-tru?branchId=1': 20,
  'GVBM /hoc-vien-lop/luu-tru?branchId=1': 20,
  'GVCN_THUONG /hoc-vien-lop/luu-tru?branchId=1': 20,
  'QT /hoc-vien-lop/luu-tru?branchId=1': 20,
  /* PR-HVL (8): `/classes/:id/transition` thêm `ketQua` từng em (một lần `standingFor`, 7 câu): 28 → 35 (QT 27 → 34). Kế hoạch dự kiến mốc + 5 = 33; `standingFor` tự nó tốn 7 câu nên lệch 2 — ghi Nhật ký. */
  /* PR-LT2b (3): `cuoiKhoaTheoHocVien` cho cả lớp (+2 câu: lượt Cuối khoá · lộ trình tiếp theo; điểm + chương trình đã đọc chung): QL 37 → 39, QT 36 → 38, GVCN_THUONG 37 → 39 (+5 %). */
  'QL /classes/6/transition': 53,   // Đợt 83a (N601): 52 → 53, PH đã nghe gì từ các quyết định trước (hộp Chốt báo đúng số việc), một câu cho cả lớp · Đợt 70 (N569): 51 → 52 — Admin sẽ nhận việc của từng chi nhánh lớp đến, một câu cho cả hộp, không theo số HV hay số lớp · Đợt 13 +2: hạn việc môn đang mở của GV bộ môn · Đợt 13 (N367): người nhận việc cho hộp báo giao việc + tên GV bộ môn có việc Bàn giao, đọc theo lô (không theo số HV), đo 49 · trước: PR-CT gộp LT2b: 39 → 42; PR-MT0: + một câu MT0 cả lớp, đo 41; trần max(n+10, ⌈n×1,3⌉) = 56 (planning 07/10); TL-NEN: đo 34 (trước 42)
  'QT /classes/6/transition': 53,   // Đợt 83a như QL · Đợt 70 như QL · Đợt 13 +2: hạn việc môn đang mở của GV bộ môn · Đợt 13 như QL · trước: PR-CT gộp LT2b: 38 → 41; PR-MT0 → 42; TL-NEN: đo 32 (trước 41)
  'QL /classes/6/transition/lop-khac': 15, 'QT /classes/6/transition/lop-khac': 16, 'GVCN_THUONG /classes/6/transition/lop-khac': 13,   // đo 5 / 6 / 3 (403) câu → max(n + 10, ⌈n × 1,3⌉)
  'GVCN_THUONG /classes/6/transition': 37,   // PR-CT gộp LT2b: 39 → 42; PR-MT0 → 43; TL-NEN: đo 27 (trước 36)
  /* PR-CT (Task 6): phiếu bàn giao cả lớp nguồn — đo 14 / 13 / 13 câu (chưa có lệnh) → trần max(sau+10, ⌈sau×1.3⌉). Task 12 đo lại với bộ demo có lệnh. */
  'QL /lenh-chuyen/ban-giao?lop=6': 19,
  'QT /lenh-chuyen/ban-giao?lop=6': 18,
  'GVCN_THUONG /lenh-chuyen/ban-giao?lop=6': 18,
  /* PR-YT4: tab Ý thức của HV — đo 29/09: QL/GVCN/GVBM 23, QT 20 → trần max(sau+10, ⌈sau×1,3⌉). */
  'QL /students/1/y-thuc': 29,   // N282 (PR-78): +1 câu cố định (cả các dòng y-thuc dưới và giao-viec/xu_ly) — bậc kế có Meeting, Tuyến hiện trước BPXL / GĐCN (`nguoiGiuVai`, nhớ request, không theo số dòng)
  'QT /students/1/y-thuc': 28,   // N246: HV 1 có việc Vi phạm chờ GVCN quyết → người giữ việc (`nguoiGiuYThuc`, "Người xử lý" + nút của người giữ — RC03 a): QT đo 24 → 26, trần như vai khác
  'GVCN /students/1/y-thuc': 29,
  'GVBM /students/1/y-thuc': 33,   // N269 ③: như trên — đo 28; Đợt 3: +1 vai Khai bậc của người được giao (N287 ③), +2 tên người sẽ chọn Bước tiếp (N295 ⑮) — đo 31
  'QL /students/1/y-thuc?pham-vi=tat-ca': 30,   // Đợt 25a: +1 câu đọc vi phạm đã xoá (N406 ②, nút Khôi phục) — ba vai như nhau
  'QT /students/1/y-thuc?pham-vi=tat-ca': 29,   // N246: như trên
  'GVCN /students/1/y-thuc?pham-vi=tat-ca': 30,
  'GVBM /students/1/y-thuc?pham-vi=tat-ca': 33,   // N269 ③ — đo 28; Đợt 3: như trên — đo 31
  /* PR-CL (B2): + câu sĩ số (QL/QT), branchCode cùng câu lớp — đo 08/10 QL 14 / QT 13 / GVCN 13; min(trần cũ, max(đo+10, ⌈đo×1,3⌉)) = trần cũ. */
  'QL /chuyen-lop/lop-dich?studentId=1': 23,
  'QT /chuyen-lop/lop-dich?studentId=1': 22,
  'GVCN /chuyen-lop/lop-dich?studentId=1': 23,
  'GVBM /chuyen-lop/lop-dich?studentId=1': 15,
  'QL /students/1/chuyen-lop': 19,
  'QT /students/1/chuyen-lop': 18,
  'GVCN /students/1/chuyen-lop': 13,
  'GVBM /students/1/chuyen-lop': 13,
  // PR-XUAT (5), 30/09/2026 — mốc chốt ngay sau khi thêm đường, đo 16 câu (khung thường 19), KHÔNG đổi khi nhân dữ liệu ×3: max(sau+10, ⌈sau×1.3⌉).
  'QL /xuat-mt/xem-truoc?tg=dot&dot=mt:1,mt:2,mt:3,mt:4,mt:5,mt:6,mt:7,mt:8': 21,
  'QT /xuat-mt/xem-truoc?tg=dot&dot=mt:1,mt:2,mt:3,mt:4,mt:5,mt:6,mt:7,mt:8': 21,
  'GVCN /xuat-mt/xem-truoc?tg=dot&dot=mt:1,mt:2,mt:3,mt:4,mt:5,mt:6,mt:7,mt:8': 21,
  'GVCN_THUONG /xuat-mt/xem-truoc?khung=thuong&tg=dot&dot=giua,cuoi': 24,
  // PR-GV (3), 30/09/2026 — hồ sơ GV tách 3 lời gọi (gộp một lời gọi đo 113–126 câu, vượt trần cứng 100): max(sau+10, ⌈sau×1.3⌉). Đo GVCN id 7 (6 lớp, 17 Case): hồ sơ 60–65, việc 61–72, kết quả 44–45, ô 20–27 câu; 403 = 10 câu.
  /* GIAM-DOC-HSGV (09/11): mọi đường hồ sơ GV — trần = min(trần cũ, max(đo + 10, ⌈đo × 1,3⌉)), đo ×1 (trước → sau): hồ sơ 45 · 40 · 40 · 42 → 30 · 27 · 27 · 28
     (một câu đầu hồ sơ, số yêu cầu đếm dòng gốc), việc 44 · 37 · 37 · 42 → 41 · 37 · 37 · 40 (thân `myWork` không đổi — chỉ bỏ kiểm quyền lặp), chỉ số 46 · 44 · 44 · 45 → 33 · 31 · 31 · 32
     (một câu ngữ cảnh, câu lượt UNION ALL, phần nạp theo lượt / em một lượt, sổ bài + việc một câu), panel chỉ số −4 câu (ngữ cảnh); `/giao-vien/9/chi-so` QL 46 → 33,
     QT 68 → 46 (gồm lượt ghi lại sổ việc chi nhánh thứ hai của GV — đường đầu tiên của lượt đo chạm chi nhánh đó). */
  'QL /giao-vien/9/chi-so': 42, 'QT /giao-vien/9/chi-so': 60,
  'QL /giao-vien/7': 39,   // TL-NEN: đo 45 (trước 59)
  'GVCN /giao-vien/7': 36,   // TL-NEN: đo 40 (trước 54)
  'GVBM /giao-vien/7': 14,
  'GVCN_THUONG /giao-vien/7': 36,   // TL-NEN: đo 40 (trước 54)
  'QT /giao-vien/7': 37,   // TL-NEN: đo 42 (trước 56)
  'QL /giao-vien/7/viec': 57, /* Đợt 32b +1 (lý do ở 'GVCN /my-work') · PR-20b K2-08 +4 (lý do ở 'GVCN /my-work') */   // TL-NEN: đo 53 (trước 67)
  'GVCN /giao-vien/7/viec': 49, /* PR-20b K2-08 +2 (lý do ở 'GVCN /my-work') */   // TL-NEN: đo 45 (trước 59)
  'GVBM /giao-vien/7/viec': 14,
  'GVCN_THUONG /giao-vien/7/viec': 49, /* PR-20b K2-08 +2 (lý do ở 'GVCN /my-work') */   // TL-NEN: đo 45 (trước 59)
  'QT /giao-vien/7/viec': 56, /* Đợt 32b +1 (lý do ở 'GVCN /my-work') · PR-20b K2-08 +5 (lý do ở 'GVCN /my-work') */   // TL-NEN: đo 51 (trước 65)
  /* GD-15: panel Việc đang tồn = cùng đọc với `/giao-vien/7/viec` → cùng trần. */
  'QL /giao-vien/7/o?cot=viec&nhom=case-hoc-thuat&qh=1': 57, /* Đợt 32b +1 (lý do ở 'GVCN /my-work') · PR-20b K2-08 +2 (lý do ở 'GVCN /my-work') */ 'GVCN /giao-vien/7/o?cot=viec&nhom=case-hoc-thuat&qh=1': 49, 'GVBM /giao-vien/7/o?cot=viec&nhom=case-hoc-thuat&qh=1': 14,
  'GVCN_THUONG /giao-vien/7/o?cot=viec&nhom=case-hoc-thuat&qh=1': 49, 'QT /giao-vien/7/o?cot=viec&nhom=case-hoc-thuat&qh=1': 56, /* Đợt 32b +1 (lý do ở 'GVCN /my-work') · PR-20b K2-08 +3 (lý do ở 'GVCN /my-work') */
  'QL /giao-vien/7/o?cot=chua-nhap': 26,
  'GVCN /giao-vien/7/o?cot=chua-nhap': 24,
  'GVBM /giao-vien/7/o?cot=chua-nhap': 14,
  'GVCN_THUONG /giao-vien/7/o?cot=chua-nhap': 24,
  'QT /giao-vien/7/o?cot=chua-nhap': 25,
  /* 6c-2 (#632 XM-1): +1 câu điểm lượt mở Case (`diemCase`, `case_milestones` theo lô — một câu cho cả trang). GVBM không có Case trong tập nên không đổi. */
  'QL /giao-vien/7/o?cot=case-mo': 31,
  'GVCN /giao-vien/7/o?cot=case-mo': 29,
  'GVBM /giao-vien/7/o?cot=case-mo': 14,
  'GVCN_THUONG /giao-vien/7/o?cot=case-mo': 29,
  'QT /giao-vien/7/o?cot=case-mo': 28,   // OV-13a (B): +1 câu MT cuối của lộ trình (chữ mốc "đến MT{n}") khi danh sách có PA "đến lúc thi" — một câu cho cả trang
  // PR-GV (4), 30/09/2026 — bảng GV chi nhánh: 36 (QL) / 34 (QT) câu, 403 = 9 câu; KHÔNG tăng theo số GV / lớp / Case (phép kiểm prGv.tests.ts).
  'QL /giao-vien?cn=1&ct=ft': 40,
  'QT /giao-vien?cn=1&ct=ft': 38,
  'GVCN /giao-vien?cn=1&ct=ft': 14,
  'QL /giao-vien?cn=1&ct=thuong': 40,
  'QT /giao-vien?cn=1&ct=thuong': 38,
  'GVCN /giao-vien?cn=1&ct=thuong': 14,
  // PR-Pb2-a (3), 01/10/2026 — Hiệu quả PA lọc gv + tu/den: đo 17 (QL) / 16 (QT) câu → max(đo+10, ⌈đo×1.3⌉).
  'QL /phan-tich/hieu-qua-pa?gv=7&tu=2026-08-31&den=2026-09-14': 24,
  'QT /phan-tich/hieu-qua-pa?gv=7&tu=2026-08-31&den=2026-09-14': 23,
  // PR-Pb2-a (4) — Tổng hợp Test: FT 19 câu; lớp thường 20 (+1 câu Mini Test theo lô) → max(đo+10, ⌈đo×1.3⌉).
  'QL /phan-tich/tong-hop?ct=ft': 24,
  'QT /phan-tich/tong-hop?ct=ft': 24,
  'QL /phan-tich/tong-hop?ct=thuong&theo=dot': 25,
  'QT /phan-tich/tong-hop?ct=thuong&theo=dot': 25,
  // PR-Pb2-b — bảng Phân tích giáo viên (đo 01/10, bộ demo D18): max(đo+10, ⌈đo×1.3⌉)
  'QL /phan-tich/giao-vien?cn=1&ct=ft': 99,   // DOC-PT: đo 38 (trước 43) — Case có PA không dựng chi tiết, HV cần chú ý chỉ em lớp đang dạy
  'QT /phan-tich/giao-vien?cn=1&ct=ft': 99,   // DOC-PT: đo 37 (trước 42)
  'GVCN /phan-tich/giao-vien?cn=1&ct=ft': 14,   // 403, đo 9
  'QL /phan-tich/giao-vien?cn=1&ct=thuong&thang=2026-09': 89,   // DOC-PT: đo 28 (trước 32)
  'QT /phan-tich/giao-vien?cn=1&ct=thuong&thang=2026-09': 88,   // DOC-PT: đo 27 (trước 31)
  /* DEM-QUA-HAN b: ô Chấm Test đúng hạn → panel số chung (thay panel Chấm điểm riêng, đo 24) — max(đo + 10, ⌈đo × 1,3⌉), đo 13 · 13. */
  'QL /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&cot=cham-diem': 22, 'QT /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&cot=cham-diem': 22,
  // OV-15e (19/10): Báo cáo · Kết quả thi · panel chỉ số GV — max(đo + 10, ⌈đo × 1,3⌉)
  'QL /phan-tich/bao-cao/ket-qua-mt?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20': 23,   // TL-TQ: đo 13 (trước 15) · SV-SO3: đo 18
  'QT /phan-tich/bao-cao/ket-qua-mt?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20': 24,   // TL-TQ: đo 14 (trước 16) · SV-SO3: đo 19
  'GVCN /phan-tich/bao-cao/ket-qua-mt?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20': 14,   // SV-SO3: đo 4 (403)
  'QL /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=kq-mt:mt2:dat': 24,   // TL-TQ: đo 14 (trước 16) · SV-SO3: đo 19
  'QT /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=kq-mt:mt2:dat': 25,   // TL-TQ: đo 15 (trước 17) · SV-SO3: đo 20
  'GVCN /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=kq-mt:mt2:dat': 14,   // SV-SO3: đo 4 (403)
  'QT /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=dat-target-thi': 27, 'CX /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=dat-target-thi': 27, 'QL /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=dat-target-thi': 25,   // O-TQ-BAM: panel Đạt Target thi thật (chỉ khi bấm) — max(đo + 10, ⌈đo × 1,3⌉), đo 17 · 17 · 15
  /* Phân tích V2 · Chi nhánh (`baoCao=chi-nhanh`): đo seed QL FT 31 · LT 16 · QT FT 55 câu (Tiến bộ theo từng chi nhánh) — trần max(đo + 10, ⌈đo × 1,3⌉). */
  'QL /tong-quan/v5?ct=ft&baoCao=chi-nhanh&kieu=tuan&tu=2026-08-31&den=2026-09-27': 40, 'QT /tong-quan/v5?ct=ft&baoCao=chi-nhanh&kieu=tuan&tu=2026-08-31&den=2026-09-27': 67,
  'GVCN /tong-quan/v5?ct=ft&baoCao=chi-nhanh&kieu=tuan&tu=2026-08-31&den=2026-09-27': 14,
  'QL /tong-quan/v5?ct=thuong&baoCao=chi-nhanh&kieu=tuan&tu=2026-08-31&den=2026-09-27': 26,
  'QL /phan-tich/bao-cao/o?ct=ft&o=bai-qua-han': 30,   // TL-TQ: đo 20 (trước 24)
  'QT /phan-tich/bao-cao/o?ct=ft&o=bai-qua-han': 30,   // TL-TQ: đo 20 (trước 23)
  'QL /phan-tich/ket-qua-thi?loai=mock&xep=sos&kieu=tuan&tu=2026-07-06&den=2026-09-20': 34,   // đo 24
  'QT /phan-tich/ket-qua-thi?loai=mock&xep=sos&kieu=tuan&tu=2026-07-06&den=2026-09-20': 34,   // đo 24
  'GVCN /phan-tich/ket-qua-thi?loai=mock&xep=sos&kieu=tuan&tu=2026-07-06&den=2026-09-20': 14,   // đo 4
  'QL /phan-tich/ket-qua-thi?loai=thi-that&kieu=tuan&tu=2026-07-06&den=2026-09-20': 15,   // đo 5
  'QT /phan-tich/ket-qua-thi?loai=thi-that&kieu=tuan&tu=2026-07-06&den=2026-09-20': 15,   // đo 5
  /* PR-4 THI-THAT: tab Thi thật (danh sách + thống kê; Theo GV +1 câu phân công, ghi danh nhớ chung với lớp lúc thi) · panel ô — trần = max(đo+10, ⌈đo×1,3⌉), đo 05/11. */
  'QL /phan-tich/thi-that?kieu=tuan&tu=2026-07-06&den=2026-09-20': 16, 'QT /phan-tich/thi-that?kieu=tuan&tu=2026-07-06&den=2026-09-20': 17, 'TVV /phan-tich/thi-that?kieu=tuan&tu=2026-07-06&den=2026-09-20': 18, 'CX /phan-tich/thi-that?kieu=tuan&tu=2026-07-06&den=2026-09-20': 17,   // đo 6 · 7 · 8 · 7 · GD-12b-a (ô Sắp thi · còn SOS): đo 8 · 9 · 10 · 9 — seed 14/09 không em sắp thi; bản chép thật (14/11, một chi nhánh) +5 câu, +470–705 dòng
  /* GD-12b-a: panel Sắp thi · còn SOS (đọc khi bấm): seed đo 3 câu → max(3 + 10, ⌈3 × 1,3⌉); bản chép thật 8–9 câu (lượt mới nhất của em sắp thi). */
  'QL /phan-tich/thi-that/o?o=sap-thi&kieu=tuan&tu=2026-07-06&den=2026-09-20': 13, 'QT /phan-tich/thi-that/o?o=sap-thi&kieu=tuan&tu=2026-07-06&den=2026-09-20': 13, 'TVV /phan-tich/thi-that/o?o=sap-thi&kieu=tuan&tu=2026-07-06&den=2026-09-20': 13, 'CX /phan-tich/thi-that/o?o=sap-thi&kieu=tuan&tu=2026-07-06&den=2026-09-20': 13,
  'QL /phan-tich/thi-that/o?o=kn:w:fail&kieu=tuan&tu=2026-07-06&den=2026-09-20': 16, 'QT /phan-tich/thi-that/o?o=kn:w:fail&kieu=tuan&tu=2026-07-06&den=2026-09-20': 16,   // đo 6 · 6
  'QL /phan-tich/thi-that/o?o=gv:{gv}:w1:hv&kieu=tuan&tu=2026-07-06&den=2026-09-20': 16, 'QT /phan-tich/thi-that/o?o=gv:{gv}:w1:hv&kieu=tuan&tu=2026-07-06&den=2026-09-20': 17,   // đo 6 · 7
  'QL /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&cot=ghi-pa': 28,   // đo 19
  'QT /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&cot=ghi-pa': 26,   // đo 17
  /* V8-PT-2: panel thẻ chỉ số (chỉ khi MỞ, gồm ~4 câu đăng nhập) — max(đo+10, ⌈đo×1,3⌉). */
  'QL /phan-tich/ket-qua-thi/o?loai=mock&o=dat&kieu=tuan&tu=2026-07-06&den=2026-09-20': 17,   // đo 7
  'QT /phan-tich/ket-qua-thi/o?loai=mock&o=dat&kieu=tuan&tu=2026-07-06&den=2026-09-20': 17,   // đo 7
  'QL /phan-tich/ket-qua-thi/o?loai=thi-that&o=luot&kieu=tuan&tu=2026-07-06&den=2026-09-20': 16,   // đo 6
  'QT /phan-tich/ket-qua-thi/o?loai=thi-that&o=luot&kieu=tuan&tu=2026-07-06&den=2026-09-20': 16,   // đo 6
  'QL /phan-tich/hieu-qua-pa/o?dong=tong&cot=pa': 25,   // đo 15
  'QT /phan-tich/hieu-qua-pa/o?dong=tong&cot=pa': 25,   // đo 15
  'QL /phan-tich/y-thuc/o?dong=tong&cot=lop': 22,   // đo 12
  'QT /phan-tich/y-thuc/o?dong=tong&cot=lop': 22,   // đo 12
  'QL /tong-quan/v5?ct=ft': 46,   // DOC-PT: đo 35 (trước 40) · NHẸ HƠN PR-3: bỏ Trễ chấm + caseGv — đo 34
  'ADMIN /my-work?nguoi=tat-ca&branchId={cn}': 26, 'CX /tong-quan/chi-nhanh/sos23?ids={sos23}': 18,
  /* PR-15 (K1-01 · K1-21 · K1-20): panel SOS 2–3 tổng `tong=1` đo 8 câu (= đường theo id 7–8) · panel Chưa chốt bước tiếp đo 18 (= `/tong-quan/hoc-vien` CX) → max(đo + 10, ⌈đo × 1,3⌉). */
  'QL /tong-quan/chi-nhanh/sos23?branchId={cn}&ct=ft&tong=1': 18, 'QT /tong-quan/chi-nhanh/sos23?branchId={cn}&ct=ft&tong=1': 18, 'CX /tong-quan/chi-nhanh/sos23?branchId={cn}&ct=ft&tong=1': 18,
  'QT /tong-quan/chi-nhanh/sos23?ct=thuong&tong=1': 18, 'CX /tong-quan/chi-nhanh/sos23?ct=thuong&tong=1': 18,
  'CX /tong-quan/hoc-vien?o=cho-buoc-tiep&branchId={cn}': 28, 'QT /tong-quan/hoc-vien?o=cho-buoc-tiep&branchId={cn}': 28,   // NHẸ HƠN PR-3: đo 16 · 8 → max(đo + 10, ⌈đo × 1,3⌉)
  'QL /tong-quan/v5?ct=ft&gon=1&kemViec=1': 94, 'QT /tong-quan/v5?ct=ft&gon=1&kemViec=1': 99, 'ADMIN /tong-quan/v5?ct=ft&gon=1&kemViec=1': 46, 'QL /tong-quan/v5?ct=ft&gon=1&kemViec=1&cuaToi=0': 111, 'QT /tong-quan/v5?ct=ft&gon=1&kemViec=1&cuaToi=0': 115, 'ADMIN /tong-quan/v5?ct=ft&gon=1&kemViec=1&cuaToi=0': 48,   // TQ-QT-NHE A2: kèm "Của tôi" của badge — đo 89 · 91 · 39 (không kèm 73 · 77 · 35 + `/my-work` riêng 32 · 32 · 9) → max(đo + 10, ⌈đo × 1,3⌉)   // TOC-DO-2511c: Admin −3 câu lặp (việc giao, Báo cáo PH ×2 — `docNho`) → 51 − 3   // TOC-4: đo QL 73 → 72 (trần −1) · QT 75 → 74
  'CX /tong-quan/hv-can-chu-y?ct=ft': 50,   // Đợt 77e: đo 38 → max(đo + 10, ⌈đo × 1,3⌉)
  'CX /tong-quan/v5?ct=ft&gon=1': 35,   // TQ-QT-NHE: đo QL 73 · QT 77 (trước 74 · 78) → max(đo + 10, ⌈đo × 1,3⌉) · NHẸ HƠN PR-3 (PTA rà #2002): đo 74 · 78 · 35 · 25 → max(đo + 10, ⌈đo × 1,3⌉)
  'QT /tong-quan/v5?ct=ft': 47,   // TL-TQ: đo 36 (trước 49)
  'QL /tong-quan/v5?ct=thuong': 35,   // DOC-PT: đo 25 (trước 29)
  'QT /tong-quan/v5?ct=thuong': 33,   // TL-TQ: đo 23 (trước 31)
  'QT /tong-quan/v5?ct=ft&branchId={cn}': 45,   // DOC-PT: đo 34 (trước 39)
  'CX /tong-quan/v5?ct=ft': 46,   // TL-TQ: đo 35 (trước 48)
  /* TD-QUET (17/11): mọi (vai × đường) của DUONG_DO chưa có trần — khoá không cho tăng: max(đo + 10, ⌈đo × 1,3⌉), đo seed sau PR TD-QUET-1. */
  'TVV /tong-quan/tvv/o?o=bao-ph': 13,   // đo 3
  'QL /tong-quan/tvv/em': 12,   // đo 2
  'GVCN /tong-quan/tvv/em': 12,   // đo 2
  'GVCN /lich-su?loai=yeu-cau&id={ycPa}': 12,   // đo 2
  'QL /hoc-vien-lop?goc=sos': 31,   // đo 21
  'GVCN /hoc-vien-lop?goc=sos': 31,   // đo 21
  'GVBM /hoc-vien-lop?goc=sos': 31,   // đo 21
  'GVCN_THUONG /hoc-vien-lop?goc=sos': 31,   // đo 21
  'QT /hoc-vien-lop?goc=sos': 31,   // đo 21
  'TVV /hoc-vien-lop?goc=sos': 33,   // đo 9 · B2-14: TVV MB 49 em đo 23 (trần cũ 19, TVV Cẩm Phả 4 em)
  'CX /hoc-vien-lop?goc=sos': 37,   // đo 27
  'QL /hoc-vien-lop?goc=sos&tuan=tat-ca': 31,   // đo 21
  'QT /hoc-vien-lop?goc=sos&tuan=tat-ca': 31,   // đo 21
  'CX /hoc-vien-lop?goc=sos&tuan=tat-ca': 37,   // đo 27
  'ADMIN /hoc-vien-lop?goc=sos': 12,   // đo 2
  'QL /hoc-vien-lop/em/{hv}': 33,   // đo 23 · PR-30 24 (điểm 2 lượt + Đầu vào cho vùng mở rộng Đang SOS)
  'GVCN /hoc-vien-lop/em/{hv}': 34,   // đo 24 · PR-30 25
  'GVBM /hoc-vien-lop/em/{hv}': 34,   // đo 24 · PR-30 25
  'GVCN_THUONG /hoc-vien-lop/em/{hv}': 34,   // đo 24 · PR-30 25
  'QT /hoc-vien-lop/em/{hv}': 30,   // đo 20 · PR-30 22
  'QL /thung-rac/dem?loai=hoc_vien,viec&branchId=1': 13,   // đo 3
  'GVCN /thung-rac/dem?loai=hoc_vien,viec&branchId=1': 13,   // đo 3
  'GVBM /thung-rac/dem?loai=hoc_vien,viec&branchId=1': 13,   // đo 3
  'GVCN_THUONG /thung-rac/dem?loai=hoc_vien,viec&branchId=1': 13,   // đo 3
  'QT /thung-rac/dem?loai=hoc_vien,viec&branchId=1': 13,   // đo 3
  'QL /thung-rac?loai=hoc_vien,viec': 13,   // đo 3
  'GVCN /thung-rac?loai=hoc_vien,viec': 13,   // đo 3
  'GVBM /thung-rac?loai=hoc_vien,viec': 13,   // đo 3
  'GVCN_THUONG /thung-rac?loai=hoc_vien,viec': 13,   // đo 3
  'QT /thung-rac?loai=hoc_vien,viec': 13,   // đo 3
  'TVV /classes/{lopFT}/bao-cao-ph': 12,   // đo 2
  'QL /classes/{lopFT}/hv-cu': 4,   // N359 ③
  'GVCN /classes/{lopFT}/hv-cu': 28,   // N359 ③
  'GVBM /classes/{lopFT}/hv-cu': 28,   // N359 ③
  'GVCN_THUONG /classes/{lopFT}/hv-cu': 28,   // N359 ③
  'QT /classes/{lopFT}/hv-cu': 4,   // N359 ③
  'QL /classes/{lopFT}/xoa-ket-thuc': 14,   // đo 17   // TOC-4: đo QL 17 → 4 (trần −13)
  'GVCN /classes/{lopFT}/xoa-ket-thuc': 12,   // đo 2
  'GVBM /classes/{lopFT}/xoa-ket-thuc': 12,   // đo 2
  'GVCN_THUONG /classes/{lopFT}/xoa-ket-thuc': 12,   // đo 2
  'QT /classes/{lopFT}/xoa-ket-thuc': 14,   // đo 17   // TOC-4: đo QT 17 → 4 (trần −13)
  'GVBM /tutors/chon?paId={paTutor}': 17,   // đo 7
  'QL /students/{hv}/lich-su-sua': 16,   // đo 6
  'QT /students/{hv}/lich-su-sua': 14,   // đo 4
  'GVCN /students/{hv}/lich-su-sua': 18,   // đo 8
  'GVBM /students/{hv}/lich-su-sua': 17,   // đo 7
  'QT /students/{hv}/xoa': 14,   // đo 4
  'QL /students/{hv}/xoa': 16,   // đo 6
  'GVCN /students/{hv}/xoa': 13,   // đo 3
  'GVCN /students/{hv}/hoc-lai/lop-dich': 16,   // N499 ②: GVCN chọn được (Lớp khác) — đo 12 (trước: 403)
  /* Đợt 40c-2: xem trước "Giao việc" của bước tiếp — trần = đo + 4. */
  'QL /cycles/{loTrinhHv}/buoc-tiep/viec?chon=hoc_tiep': 14, 'TVV /cycles/{loTrinhHv}/buoc-tiep/viec?chon=hoc_tiep': 14, 'GVCN /cycles/{loTrinhHv}/buoc-tiep/viec?chon=hoc_tiep': 14,   // đo 10
  /* Đợt 62i: hẹn tuần, sang lớp khác từ tuần đó. */
  'QL /cycles/{loTrinhHv}/buoc-tiep/viec?chon=hoc_tiep&tuan={tuanToi}': 14, 'TVV /cycles/{loTrinhHv}/buoc-tiep/viec?chon=hoc_tiep&tuan={tuanToi}': 14, 'GVCN /cycles/{loTrinhHv}/buoc-tiep/viec?chon=hoc_tiep&tuan={tuanToi}': 14,   // đo 10
  'QL /cycles/{loTrinhHv}/buoc-tiep/viec?chon=hoc_tiep&tuan={tuanToi}&lop={lopFtKhac}': 19,   // đo 15
  'QL /cycles/{loTrinhHv}/buoc-tiep/viec?chon=ket_thuc': 15, 'TVV /cycles/{loTrinhHv}/buoc-tiep/viec?chon=ket_thuc': 15, 'GVCN /cycles/{loTrinhHv}/buoc-tiep/viec?chon=ket_thuc': 15,   // đo 11
  'GVBM /students/{hv}/hoc-lai/lop-dich': 12,   // đo 2
  'GVCN /ke-hoach-test/ft/{lopFT}': 23,   // đo 13
  'GVBM /ke-hoach-test/ft/{lopFT}': 23,   // đo 13
  'GVCN_THUONG /ke-hoach-test/ft/{lopFT}': 23,   // đo 13
  'TVV /ke-hoach-test/ft/{lopFT}': 12,   // đo 2
  'GVCN /ke-hoach-test/thuong/{lopThuong}': 26,   // đo 16
  'GVBM /ke-hoach-test/thuong/{lopThuong}': 26,   // đo 16
  'GVCN_THUONG /ke-hoach-test/thuong/{lopThuong}': 26,   // đo 16
  'TVV /ke-hoach-test/thuong/{lopThuong}': 12,   // đo 2
  'GVCN /ke-hoach-test/tim?q=minh&branchId={cn}': 14,   // đo 4
  'GVCN /ke-hoach-test/ghi-chu/lich-su?classId={lopFT}': 12,   // đo 2
  'GVBM /phan-tich/giao-vien/danh-sach?cn={cn}&ct=ft': 12,   // đo 2
  'QT /tong-quan/v5?ct=thuong&baoCao=chi-nhanh&kieu=tuan&tu=2026-08-31&den=2026-09-27': 27,   // đo 17
  'QT /tong-quan/v5?ct=ft&baoCao=chi-nhanh&branchId={cn}&kieu=tuan&tu=2026-08-31&den=2026-09-27': 37,   // đo 27
  'QL /tong-quan/chi-nhanh-v2/o?ct=ft&o=vao&kieu=tuan&tu=2026-08-31&den=2026-09-27': 19,   // đo 9
  'QT /tong-quan/chi-nhanh-v2/o?ct=ft&o=vao&kieu=tuan&tu=2026-08-31&den=2026-09-27': 19,   // đo 9
  'QL /tong-quan/chi-nhanh-v2/o?ct=ft&o=chua-co-kq': 13,   // đo 3
  'QT /tong-quan/chi-nhanh-v2/o?ct=ft&o=chua-co-kq': 18,   // đo 8
  'QL /tong-quan/chi-nhanh-v2/o?ct=thuong&o=ck-dat&khoa=tong&kieu=tuan&tu=2026-08-31&den=2026-09-27': 24,   // đo 14
  'QT /tong-quan/chi-nhanh-v2/o?ct=thuong&o=ck-dat&khoa=tong&kieu=tuan&tu=2026-08-31&den=2026-09-27': 24,   // đo 14
  'QL /phan-tich/bao-cao/o?ct=ft&o=tien-bo:tat-ca&kieu=tuan&tu=2026-08-31&den=2026-09-27': 40,   // đo 31
  'QT /phan-tich/bao-cao/o?ct=ft&o=tien-bo:tat-ca&kieu=tuan&tu=2026-08-31&den=2026-09-27': 67,   // đo 55
  'QL /phan-tich/thi-that/o?o=tong:co-target&kieu=tuan&tu=2026-07-06&den=2026-09-20': 16,   // đo 6
  'QT /phan-tich/thi-that/o?o=tong:co-target&kieu=tuan&tu=2026-07-06&den=2026-09-20': 16,   // đo 6
  'QL /phan-tich/tong-hop/o?ct=thuong&theo=lop&khoa=tong&cot=dat-test&kieu=tuan&tu=2026-08-31&den=2026-09-27': 24,   // đo 14
  'QT /phan-tich/tong-hop/o?ct=thuong&theo=lop&khoa=tong&cot=dat-test&kieu=tuan&tu=2026-08-31&den=2026-09-27': 24,   // đo 14
  'GVCN /phan-tich/thi-that?kieu=tuan&tu=2026-07-06&den=2026-09-20': 12,   // đo 2
  'TVV /phan-tich/thi-that/o?o=gv:{gv}:w1:hv&kieu=tuan&tu=2026-07-06&den=2026-09-20': 12,   // đo 2
  'QL /ref/period-window': 14,   // đo 4
  'QT /ref/period-window': 14,   // đo 4
  'GVCN /ref/period-window': 14,   // đo 4
  'QL /ref/users': 13,   // đo 3
  'QT /ref/users': 13,   // đo 3
  'QL /ref/teachers': 13,   // đo 3
  'QT /ref/teachers': 13,   // đo 3
  'QL /ref/teachers?branchId={cn}': 13,   // đo 3
  'QT /ref/teachers?branchId={cn}': 13,   // đo 3
  'QL /ref/programmes': 12,   // đo 2
  'QT /ref/programmes': 12,   // đo 2
  'GVCN /ref/programmes': 12,   // đo 2
  'QL /ref/routes': 13,   // đo 3
  'QT /ref/routes': 13,   // đo 3
  'QL /ref/bang-quy-doi': 13,   // đo 3
  'QT /ref/bang-quy-doi': 13,   // đo 3
  'GVCN /ref/bang-quy-doi': 13,   // đo 3
  'QL /tim/giao-vien?q=ng': 13,   // đo 3
  'QT /tim/giao-vien?q=ng': 13,   // đo 3
  'GVCN /tim/giao-vien?q=ng': 12,   // đo 2
  'QL /auth/branches': 13,   // đo 3
  'QT /auth/branches': 13,   // đo 3
  'GVCN /auth/branches': 13,   // đo 3
  'QL /me/profile': 15,   // đo 5
  'GVCN /me/profile': 15,   // đo 5
  'QL /attempts?studentId={hv}': 20,   // đo 10
  'QT /attempts?studentId={hv}': 20,   // đo 10
  'GVCN /attempts?studentId={hv}': 20,   // đo 10
  'GVBM /attempts?studentId={hv}': 20,   // đo 10
  'QL /attempts/{luotHv}': 42,   // đo 32
  'QT /attempts/{luotHv}': 39,   // đo 29
  'GVCN /attempts/{luotHv}': 42,   // đo 32
  'GVBM /attempts/{luotHv}': 42,   // đo 32
  'QL /attempts/{luotHv}/tuan-thi/listening': 18,   // đo 8
  'QT /attempts/{luotHv}/tuan-thi/listening': 17,   // đo 7
  'GVCN /attempts/{luotHv}/tuan-thi/listening': 18,   // đo 8
  'QL /students/{hv}/violations': 21,   // đo 11
  'QT /students/{hv}/violations': 19,   // đo 9
  'GVCN /students/{hv}/violations': 21,   // đo 11
  'GVBM /students/{hv}/violations': 21,   // đo 11
  'QL /violations/similar?studentId={hv}&category=homework': 18,   // đo 8
  'QT /violations/similar?studentId={hv}&category=homework': 16,   // đo 6
  'GVCN /violations/similar?studentId={hv}&category=homework': 18,   // đo 8
  'GVBM /violations/similar?studentId={hv}&category=homework': 18,   // đo 8
  'QL /students/{hv}/cycles': 15,   // đo 5
  'QT /students/{hv}/cycles': 13,   // đo 3
  'GVCN /students/{hv}/cycles': 16,   // đo 6
  'QL /cycles/{loTrinhHv}/han-sau-thi': 16,   // đo 6
  'QT /cycles/{loTrinhHv}/han-sau-thi': 14,   // đo 4
  'GVCN /cycles/{loTrinhHv}/han-sau-thi': 17,   // đo 7
  'GVBM /cycles/{loTrinhHv}/han-sau-thi': 17,   // đo 7
  'QL /students/{hv}/case-topics': 21,   // đo 11
  'QT /students/{hv}/case-topics': 19,   // đo 9
  'GVCN /students/{hv}/case-topics': 21,   // đo 11
  'GVBM /students/{hv}/case-topics': 21,   // đo 11
  'QL /classes/{lopFT}/issue-board/needs-evaluation?category=academic': 15,   // đo 5
  'QT /classes/{lopFT}/issue-board/needs-evaluation?category=academic': 15,   // đo 5
  'QT /classes/{lopChuaGhi}/phan-tich-lop/needs-evaluation': 25,   // 39c
  'GVCN /classes/{lopFT}/issue-board/needs-evaluation?category=academic': 15,   // đo 5
  'QL /regular/classes/{lopThuong}/sheet': 26,   // đo 16
  'QT /regular/classes/{lopThuong}/sheet': 24,   // đo 14
  'GVCN_THUONG /regular/classes/{lopThuong}/sheet': 24,   // đo 14
  'QT /admin/permissions/matrix': 22,   // đo 12
  'QT /admin/routes': 25,   // đo 15
  'QT /admin/programmes': 41,   // đo 31
  'QT /admin/programmes/xem-truoc-nguong?code=FOU&nguongDat=95&apCho=chay': 18,   // đo 8
  'QT /admin/chi-nhanh': 13,   // đo 3
  'QT /admin/bang-quy-doi': 13,   // đo 3
  /* TD-QUET (17/11, đề xuất 2): hồ sơ lớp một GET — max(đo + 10, ⌈đo × 1,3⌉). QL / QT (đo 112–122 = bảy GET lẻ trong một request) vượt trần cứng 100 của
     phép kiểm chung → không khoá ở đây; khoá bằng "gộp ≤ tổng các GET lẻ" (tocDo.run, TD-QUET hồ sơ lớp). */
  /* TD-QUET (17/11): Học viên & Lớp mở với số tab Đang SOS (`kem=sos-dem`) — max(đo + 10, ⌈đo × 1,3⌉). */
  'QL /hoc-vien-lop?kem=sos-dem': 73,   // đo 57
  'GVCN /hoc-vien-lop?kem=sos-dem': 75,   // đo 59
  'GVBM /hoc-vien-lop?kem=sos-dem': 75,   // đo 59
  'GVCN_THUONG /hoc-vien-lop?kem=sos-dem': 75,   // đo 59
  'QT /hoc-vien-lop?kem=sos-dem': 74,   // đo 58
  'TVV /hoc-vien-lop?kem=sos-dem': 63,   // đo 50
  'CX /hoc-vien-lop?kem=sos-dem': 80,   // đo 63
  'ADMIN /hoc-vien-lop?kem=sos-dem': 66,   // đo 52
  'BPXL /hoc-vien-lop?kem=sos-dem': 66,   // N539 ⑮: như Admin
};

/**
 * TRẦN CÂU SQL CỦA ĐƯỜNG GHI THEO LÔ (PR-TOC) — đo qua HTTP trong `tocDo.run.ts` (cuối file, sau mọi phép đo GET). Trên Turso mỗi
 * câu là một lượt mạng 20–50 ms; trước PR-TOC Thêm 35 em FT tốn ~1900 câu (~1 phút) → Netlify cắt, cả lô thất bại. Mốc chốt ngay
 * sau PR-TOC theo cùng công thức `max(sau + 10, ⌈sau × 1.3⌉)`. PR sau làm tăng PHẢI nâng trần kèm lý do, không âm thầm sửa số.
 */
/**
 * TRẦN DÒNG ĐỌC (TD2-a) — khoá như `TRAN`. Số dòng mọi câu SQL trả về trong request (`all` → length, `get` → 0/1; đếm ở db.ts).
 * Turso: khối dữ liệu đọc (dòng × cột) chiếm phần lớn thời gian các trang chậm, số câu không bắt được — trần này bắt đọc lặp/đọc thừa.
 * Trần = max(đo + 50, ⌈đo × 1,3⌉), đo NGAY SAU TD2-a trên bộ demo gốc. Sau nhân dữ liệu ×3: ≤ 3 × trần.
 * TD7b: dòng TRẢ VỀ không đổi (cùng tập lượt, JSON trùng) nên trần giữ nguyên; phần giảm là dòng DUYỆT (điểm + lịch của MỌI lượt cho từng lượt) — không đếm ở đây,
 * khoá bằng EXPLAIN (không SCAN assessment_attempts, đi idx_attempt_o_cho[_lop]) ở khối "TD7b" của tocDo.run.ts.
 */
export const TRAN_DONG: Record<string, number> = {
  'QL /cham/thieu-diem': 830, 'QT /cham/thieu-diem': 1245, 'GVCN /cham/thieu-diem': 606, 'QL /cham/thieu-diem?classId={lopFT}': 309, 'GVCN /cham/thieu-diem?classId={lopFT}': 309,   // Đợt 40a-1: đo 638 · 957 · 466 · 237 · 237 → ⌈đo × 1,3⌉
  'QL /classes/{lopFT}/viec-da-xong': 839, 'GVCN /classes/{lopFT}/viec-da-xong': 878, 'GVBM /classes/{lopFT}/viec-da-xong': 246, 'CX /classes/{lopFT}/viec-da-xong': 856,   // Đợt 48 lượt 2: đo 645 · 675 · 189 · 658 (41c: 754 · 784 · 219 · 793)
  'QL /giao-viec-khoa/khai_bac?khoa=khai_bac:{lopFT}': 12, 'QT /giao-viec-khoa/khai_bac?khoa=khai_bac:{lopFT}': 12,   // Đợt 3 · Việc 8: đo 2 (QL, QT)
  'QL /ghi-de/khai_bac?khoa=khai_bac:{lopFT}': 30, 'QT /ghi-de/khai_bac?khoa=khai_bac:{lopFT}': 30,   // N154 PR2: đo 15 · 15 dòng
  'QL /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 2188,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 1683
  'GVCN /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 2302,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 1771
  'GVBM /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 2302,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 1771
  'GVCN_THUONG /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 2302,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 1771
  'QT /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 2163,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 1664
  'TVV /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 2098,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 1614
  'CX /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 2074,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 1595
  'ADMIN /classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 2188,   // Đợt 42b: lớp Fast Track bỏ lưới điểm (`diemTheoLuot` → 204), đo 1683
  'QL /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 1040,   // B2-14 (TURSO-5): URL trang gửi, đo 800
  'GVCN /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 1339, /* 41c: đo 1030 */   // B2-14 (TURSO-5): URL trang gửi, đo 611
  'GVBM /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 656,   // B2-14 (TURSO-5): URL trang gửi, đo 504
  'GVCN_THUONG /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 1339, /* 41c: đo 1030 */   // B2-14 (TURSO-5): URL trang gửi, đo 611
  'QT /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 1048,   // B2-14 (TURSO-5): URL trang gửi, đo 806
  'TVV /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 292,   // B2-14 (TURSO-5): URL trang gửi, đo 211   // VH3 d26: + dòng Bổ sung hồ sơ của lớp (trước chỉ ở /my-work), đo 276, trần cũ 275   // Đợt 51 (N509): 290 → 292 (tập vai thêm CX cùng câu: +1 dòng mỗi CX, đo 291, 0 câu thêm)
  'CX /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 636, /* 41c: đo 489 */   // B2-14 (TURSO-5): URL trang gửi, đo 182
  'ADMIN /classes/{lopFT}/ho-so?phan=viecCuaToi,xoaKetThuc,cases': 604,   // B2-14 (TURSO-5): URL trang gửi, đo 464
  'QL /classes/{lopThuong}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 517,   // B2-14 (TURSO-5): URL trang gửi, đo 397
  'QT /classes/{lopThuong}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 513,   // B2-14 (TURSO-5): URL trang gửi, đo 394
  'GVCN_THUONG /classes/{lopThuong}/ho-so?phan=overview,roster,diemTheoLuot,hvCu&tuy=1': 526,   // B2-14 (TURSO-5): URL trang gửi, đo 404
  'QL /classes/{lopThuong}/ho-so?phan=viecCuaToi,xoaKetThuc': 586,   // Đợt 55c (N524): đo 585 · Đợt 36a +51 dòng: HV FT của chi nhánh cho việc Xếp lịch MT (`docThieuMt`), đo 532 → 583 · Đợt 33c (N470): +7 dòng, tập vai thêm BPXL · TVV cùng câu (đo 522 → 529) · S9 PR 2: +13 dòng (lớp đích việc chính Chuyển lớp, đo 509 → 522) · S3 L30: + việc chính Chuyển lớp của lệnh seed lớp này (QL ra lệnh), đo 506 · N140 PR-A2: đo 493 (dòng Case chờ nhận + dòng Nhận Case; trần cũ 490) · B2-14 (TURSO-5): URL trang gửi, đo 353   // VH3 d26: + dòng Bổ sung hồ sơ của lớp (trước chỉ ở /my-work), đo 473, trần cũ 459
  'QT /classes/{lopThuong}/ho-so?phan=viecCuaToi,xoaKetThuc': 613,   // Đợt 55c (N524): đo 612 · Đợt 36a +72 dòng: HV FT mọi chi nhánh cho việc Xếp lịch MT (`docThieuMt`), đo 538 → 610 · Đợt 33c (N470): +7 dòng, tập vai thêm BPXL · TVV cùng câu (đo 528 → 535) · S9 PR 2: +13 dòng (đo 515 → 528) · S3 L30: + việc chính Chuyển lớp của lệnh seed, đo 512 · N140 PR-A2: đo 499 (dòng Case chờ nhận + dòng Nhận Case; trần cũ 495) · B2-14 (TURSO-5): URL trang gửi, đo 362   // VH3 d26: + dòng Bổ sung hồ sơ của lớp (trước chỉ ở /my-work), đo 479, trần cũ 471
  'GVCN_THUONG /classes/{lopThuong}/ho-so?phan=viecCuaToi,xoaKetThuc': 783, /* 41c: đo 602 */   // B2-14 (TURSO-5): URL trang gửi, đo 193
  'GVCN /tong-quan/lop-toi-day/hai-khoi?gon=1': 1710,   // B2-14 (TURSO-5): URL trang gửi, đo 1315
  'GVBM /tong-quan/lop-toi-day/hai-khoi?gon=1': 1943,   // B2-14 (TURSO-5): URL trang gửi, đo 1494
  'GVCN_THUONG /tong-quan/lop-toi-day/hai-khoi?gon=1': 1710,   // B2-14 (TURSO-5): URL trang gửi, đo 1315
  /* GV-1 (N58): tab "Đang theo dõi" — đo 1–2 dòng (seed chưa có ai theo dõi) → đo + 50. ponytail: dòng tăng theo số việc từng theo dõi (đọc hết rồi lọc 7 ngày ở mã). */
  /* GV-2: ô giao việc đọc người có vai ở MỘT chi nhánh (seed MB 19), lọc tên không dấu ở JS — trần 40 (LIMIT SQL 300 cho bản chính). */
  'QL /ref/nguoi?nhom=giao_viec&chiNhanh={cn}': 40, 'QL /ref/nguoi?q=ng&nhom=giao_viec&chiNhanh={cn}': 40, 'QT /ref/nguoi?nhom=giao_viec&chiNhanh={cn}': 40, 'QT /ref/nguoi?q=ng&nhom=giao_viec&chiNhanh={cn}': 40, 'TVV /ref/nguoi?nhom=giao_viec&chiNhanh={cn}': 40, 'TVV /ref/nguoi?q=ng&nhom=giao_viec&chiNhanh={cn}': 40, 'CX /ref/nguoi?nhom=giao_viec&chiNhanh={cn}': 40, 'CX /ref/nguoi?q=ng&nhom=giao_viec&chiNhanh={cn}': 40,
  /* BAOPH-0 (N72 ⑤): Head + CX theo dõi MỌI việc Trao đổi với PH (không chỉ vi phạm) — QL đo 57 dòng (seed) → đo + 50.
     TUYEN-0 (N72 ①): + một dòng một tuyến (tìm tuyến người xem đã làm bước / theo dõi việc N58 + dựng theo lô) — câu không đổi trần; sau gộp BAOPH-0 đo QL 173 → max(173 + 50, ⌈173 × 1,3⌉) = 225; GVCN 135 → 185 · CX 149 → 200 · vai khác đo ≤ 25 → 100. */
  'ADMIN /my-work/da-xong?nguoi=tat-ca': 995,
  'QL /my-work/da-xong?nguoi=tat-ca': 995, 'QT /my-work/da-xong?nguoi=tat-ca': 1115, 'CX /my-work/da-xong?nguoi=tat-ca': 1061, 'QL /my-work/da-xong?nguoi=gv': 1017, 'QT /my-work/da-xong?nguoi=gv': 1086,   // Đợt 48 (N502): chỉ đọc việc xong trong khoảng, hạ trần (đo 765–857 · một người 37–242, cùng công thức) · N274 (PR-59): đo 1 231–1 366 dòng (việc đã xong 30 ngày của cả phạm vi) → ⌈đo × 1,3⌉
  'QL /my-work/da-xong': 225, 'QT /my-work/da-xong': 319, 'GVCN /my-work/da-xong': 362, 'GVBM /my-work/da-xong': 348, 'TVV /my-work/da-xong': 226, 'CX /my-work/da-xong': 279, 'ADMIN /my-work/da-xong': 224, 'GVCN /my-work/da-xong?q=ng': 392, 'QL /my-work/da-xong?cu=1': 187, 'GVCN /my-work/da-xong?cu=1': 189, 'GVBM /my-work/da-xong?cu=1': 187,   // Đợt 48 (N502): chỉ đọc việc xong trong khoảng, hạ trần (đo 765–857 · một người 37–242, cùng công thức) · N142 (v34): đo 170–391 dòng (30 ngày; = vua-xong + 15–38 vì cửa sổ xong rộng hơn) · tìm 406 (+ mã HV) · Lưu trữ mọi ngày 148–368 → max(đo + 150, ⌈đo × 1,3⌉)
  'QL /my-work/mo?khoa=yt_xu_ly:{hv}': 351, 'QT /my-work/mo?khoa=yt_xu_ly:{hv}': 457, 'GVCN /my-work/mo?khoa=yt_xu_ly:{hv}': 585,   // N251 ① (PR-38a): đo 201 / 307 / 435 dòng → max(đo + 150, ⌈đo × 1,3⌉)
  'QL /my-work/vua-xong': 325, 'QT /my-work/vua-xong': 395, 'GVCN /my-work/vua-xong': 480, 'GVBM /my-work/vua-xong': 460, 'TVV /my-work/vua-xong': 325, 'CX /my-work/vua-xong': 395, 'ADMIN /my-work/vua-xong': 325,   // CV-M2b: đo 135–169 dòng (việc đã xong ±60 ngày hạn của chi nhánh, lọc của tôi ở JS) → max(đo + 50, ⌈đo × 1,3⌉) + đệm của bộ đo · VX-DU: GVCN 368 · GVBM 351 (+ ô bài của tôi hạn ≥ −60 ngày, kỳ Kết quả PA 7 ngày) → ⌈đo × 1,3⌉
  'QL /my-work/theo-doi': 545, 'QT /my-work/theo-doi': 100, 'GVCN /my-work/theo-doi': 412, 'GVBM /my-work/theo-doi': 354, 'TVV /my-work/theo-doi': 172, 'CX /my-work/theo-doi': 280, 'ADMIN /my-work/theo-doi': 125,   // Đợt 42a (N479, A9): đo QL 494 · GVCN 374 · GVBM 321 → trần đo + ~10 % — người theo dõi vi phạm nay có dòng (`viPhamMacDinh`: vi phạm và lần xử lý còn mở của HV mình) + Case của tuyến chỉ còn Case · Đợt 33c (N470): GVBM đo 134 → 194, TVV 44 → 155 → trần đo + ~10 % — dòng SOS (GVBM, TVV), vi phạm và việc khung (TVV) của HV mình · PR ① (N167, N173): đo QL 246 → 356 · GVCN 225 → 300 · GVBM 85 → 162 · CX 227 → 256 · ADMIN 25 → 112 · QT / TVV 1 → 70 → trần đo + ~10 % — việc chính tuyến ứng viên của chi nhánh + dựng tuyến một lô (bước / người giữ) để tính người theo dõi mặc định khi đọc (không ghi dòng) · N91: GVCN 220 → 227, CX 225 → 227 (việc con SOS có ngay khi lên SOS → thêm tuyến đang chạy) · LPB-0: QL 225 → 250, CX 200 → 225, GVCN 185 → 200 — đo 235 · 210 · 191 (GVCN = phụ trách chính, theo dõi tuyến Chuyển lớp) (+10 dòng: tra việc Nhận thông tin theo dòng theo dõi + vế phụ trách chính tuyến Chuyển lớp; chủ SP 23/11 bỏ lo dòng đọc) · RA-2711 (LOI-2, rà #2290): GVCN 200 → 220 — đo 198 → đo + ~10 % (vế người ghi Trao đổi với PH · người xác nhận Đã thực hiện)
  /* N52: CX Công việc "Tất cả" đo 1 198 · một chi nhánh 925 dòng → ⌈đo × 1,3⌉. */
  'CX /my-work?nguoi=tat-ca': 1541, 'CX /my-work?nguoi=tat-ca&branchId={cn}': 1203,
  /* TQ-SOS-CN: đo 477 / 477 / 476 dòng (×3: chi nhánh đo 36 em, cả hệ thống 36 em) → max(đo + 50, ⌈đo × 1,3⌉). */
  'QL /tong-quan/chi-nhanh/sos23?branchId={cn}&ids={sos23}': 621, 'QT /tong-quan/chi-nhanh/sos23?branchId={cn}&ids={sos23}': 621, 'QT /tong-quan/chi-nhanh/sos23?ids={sos23}': 619,
  /* PR-15: panel SOS 2–3 tổng đo 1 127 (FT một chi nhánh) · 1 654 (lớp thường cả hệ thống) dòng — dựng tập `hv-sos-hien-tai` (cùng hàm ô Tình hình) thay id trên URL;
     Chưa chốt bước tiếp đo 1 617 (cùng `chipHocVien` của ô) → ⌈đo × 1,3⌉. */
  'QL /tong-quan/chi-nhanh/sos23?branchId={cn}&ct=ft&tong=1': 1466, 'QT /tong-quan/chi-nhanh/sos23?branchId={cn}&ct=ft&tong=1': 1466, 'CX /tong-quan/chi-nhanh/sos23?branchId={cn}&ct=ft&tong=1': 1466,
  'QT /tong-quan/chi-nhanh/sos23?ct=thuong&tong=1': 2151, 'CX /tong-quan/chi-nhanh/sos23?ct=thuong&tong=1': 2151,
  'CX /tong-quan/hoc-vien?o=cho-buoc-tiep&branchId={cn}': 2103, 'QT /tong-quan/hoc-vien?o=cho-buoc-tiep&branchId={cn}': 2103,
  /* MYWORK-TVV: đo 13 dòng (seed, không kèm quét nền) → max(đo + 50, ⌈đo × 1,3⌉). Bản chép 12/11, TVV 66 (109 em): 920–1 121 dòng (14–21 câu); lượt quét nền đầu ngày ~200 câu chạy một lần cho cả hệ thống, không thuộc TVV. */
  'TVV /my-work': 117,   // BAOPH-0: + việc TVV Trao đổi gia đình / kết quả Progress / Final — đo 67 → đo + 50
  /* GD-8a: em của TVV (HV của tôi) — đo 74 dòng (thay /tong-quan/hoc-vien 234 + /tong-quan/tvv 2) → max(đo + 50, ⌈đo × 1,3⌉). Bản chép 12/11, TVV 109 em: 1 641 dòng (trước 2 168). */
  'TVV /tong-quan/tvv/em': 782,   // B2-14: TVV MB 49 em đo 601 (trần cũ 124, TVV Cẩm Phả 4 em)
  /* KY-VONG-MT0 (14/11): bảng Kết quả đầu ra lớp FT — đo 14 dòng (kỹ năng Đã huỷ đọc bằng câu con, 0 câu thêm) → max(đo + 50, ⌈đo × 1,3⌉). */
  'QL /classes/{lopFT}/ket-qua-dau-ra': 64, 'GVCN /classes/{lopFT}/ket-qua-dau-ra': 64,
  /* GD-5: `/ref/nguoi` đo 12 dòng (QT 22) chưa gõ / có gõ, GV Speaking 6 (QT 10) — đọc trong phạm vi + cắt 20 / 12 ở máy chủ → max(đo + 50, ⌈đo × 1,3⌉). */
  'QL /ref/nguoi?nhom=nhan_vien': 62, 'GVCN /ref/nguoi?nhom=nhan_vien': 62, 'GVBM /ref/nguoi?nhom=nhan_vien': 62, 'GVCN_THUONG /ref/nguoi?nhom=nhan_vien': 62, 'QT /ref/nguoi?nhom=nhan_vien': 72,
  'QL /ref/nguoi?q=ng&nhom=nhan_vien': 62, 'GVCN /ref/nguoi?q=ng&nhom=nhan_vien': 62, 'GVBM /ref/nguoi?q=ng&nhom=nhan_vien': 62, 'GVCN_THUONG /ref/nguoi?q=ng&nhom=nhan_vien': 62, 'QT /ref/nguoi?q=ng&nhom=nhan_vien': 72,
  'QL /ref/nguoi?q=ng&nhom=gv_speaking': 56, 'GVCN /ref/nguoi?q=ng&nhom=gv_speaking': 56, 'GVBM /ref/nguoi?q=ng&nhom=gv_speaking': 56, 'GVCN_THUONG /ref/nguoi?q=ng&nhom=gv_speaking': 56, 'QT /ref/nguoi?q=ng&nhom=gv_speaking': 60,
  /* OV6-DOC-CHON (14/11): trước `/students?q=ng` 712–1 722 dòng, `/classes` 308–709 dòng; nay đo 14–17 · 23 / 33 dòng → max(đo + 50, ⌈đo × 1,3⌉). */
  'QL /students?q=ng&gioiHan=6&gon=1': 64, 'QT /students?q=ng&gioiHan=6&gon=1': 64, 'GVCN /students?q=ng&gioiHan=6&gon=1': 67,
  'GVBM /students?q=ng&gioiHan=6&gon=1': 64, 'GVCN_THUONG /students?q=ng&gioiHan=6&gon=1': 67, 'QL /classes?gon=1': 73, 'QT /classes?gon=1': 83,
  /* TL-GV: hộp Tuần dạy một em — đo 11 dòng (lộ trình · ghi danh · lớp · phân công) → đo + 50. */
  'QL /cycles/{loTrinhThi}/tuan-day': 61,
  /* CAU-HINH-CASE-SOS (11/11): bản đang dùng (≤ 3 dòng) + ≤ 30 dòng nhật ký + nhóm đếm theo mã (≈ 40 mã) trên nền phiên (≈ 51 như mo-sua-lich-test). */
  'QT /admin/cau-hinh-case-sos': 160, 'QL /admin/cau-hinh-case-sos': 160,
  /* Y-THUC-V2 (11/11): tab Ý thức lớp / HV — Trao đổi với PH theo LẦN + Nội dung trong câu phụ sẵn có; đo trước = sau (340 · 336 · 53 dòng ×1) → max(đo + 50, ⌈đo × 1,3⌉). */
  'QL /classes/3/y-thuc': 450, 'GVCN /classes/3/y-thuc': 450, 'GVBM /classes/3/y-thuc': 450, 'QL /students/1/y-thuc': 103, 'GVCN /students/1/y-thuc': 103,
  /* SỔ NGHĨA VỤ (PR-2): đo 333 · 49 · 58 dòng → max(đo + 50, ⌈đo × 1,3⌉). */
  'QT /phan-tich/giao-vien?ct=ft': 433, 'QT /phan-tich/giao-vien/o?ct=ft&gv={gv}&cot=viec-dung-han': 99, 'QL /phan-tich/giao-vien/o?cn={cn}&ct=ft&gv=0&cot=cham-diem': 108,
  'QL /phan-tich/giao-vien?cn={cn}&ct=ft&v2=1': 1000, 'QT /phan-tich/giao-vien?ct=ft&v2=1': 1100,   // PT-V2 Giáo viên: đo 719 · 834 (QT tổng trước #1414: 1271)
  /* O-TQ-BAM: panel Đạt Target thi thật (chỉ khi bấm) — max(đo + 50, ⌈đo × 1,3⌉), đo 07/11 kỳ 6 tháng: 1 259 · 1 259 · 691. */
  'QT /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=dat-target-thi': 1637, 'CX /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=dat-target-thi': 1637, 'QL /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=dat-target-thi': 899,
  /* GIAM-DOC-TQGV: Tổng quan GV — max(đo + 50, ⌈đo × 1,3⌉), đo 07/11 ×1 (GVCN 1 839, GVBM 2 101; hai vai đều có lớp chủ nhiệm nên số không đổi — GV không chủ nhiệm khoá ở prSvTqGv). */
  'GVCN /tong-quan/lop-toi-day/hai-khoi': 2269, 'GVBM /tong-quan/lop-toi-day/hai-khoi': 2606, 'GVCN_THUONG /tong-quan/lop-toi-day/hai-khoi': 2269,   // TD-HVL: đo 1745 · 2004 · 1745 → max(đo + 50, ⌈đo × 1,3⌉)
  /* GIAM-DOC-0711a: napCaseMo tập cha theo chi nhánh (QL "Tất cả", lọc chi nhánh, Phân tích GV / hồ sơ GV — DEM-QUA-HAN) — trần dòng mới = max(đo + 50, ⌈đo × 1,3⌉), đo 07/11 ×1. */
  'QL /my-work?nguoi=7': 721, 'QL /my-work?nguoi=tat-ca&branchId=1': 1149, 'QT /my-work?nguoi=tat-ca&branchId=1': 1155,   /* TD-VIEC-2: đo 562 · 891 · 896 (trước 604 · 988 · 993) → ⌈đo × 1,3⌉ · GIAM-DOC-1011 (12b): phân công nhớ theo tiến trình — đo 652 · 943 · 948 (trước 818 · 1 109 · 1 114) */
  /* GIAM-DOC-HSGV: đường hồ sơ GV = min(trần cũ, max(đo + 50, ⌈đo × 1,3⌉)), đo 09/11 ×1 — chỉ số 1 267–1 885, việc 651–652, `/giao-vien/9/chi-so` QL 1 332 · QT 1 431
     (SỔ NGHĨA VỤ PR-2 đo QL 2 385 khi lượt ghi lại sổ việc MB rơi vào đường này; nay lượt đo chạm sổ MB ở đường trước đó). */
  'QL /giao-vien/7/viec': 838, 'QT /giao-vien/7/viec': 837, 'QL /giao-vien/9/chi-so': 1732, 'QT /giao-vien/9/chi-so': 1861, 'QL /giao-vien/7/chi-so': 1648, 'GVCN /giao-vien/7/chi-so': 1657, 'GVCN_THUONG /giao-vien/7/chi-so': 1657, 'QT /giao-vien/7/chi-so': 1658, 'QL /giao-vien/7/chi-so?tu=2026-03-02&den=2026-09-14': 2441, 'GVCN /giao-vien/7/chi-so?tu=2026-03-02&den=2026-09-14': 2450, 'GVCN_THUONG /giao-vien/7/chi-so?tu=2026-03-02&den=2026-09-14': 2450, 'QT /giao-vien/7/chi-so?tu=2026-03-02&den=2026-09-14': 2451,
  /* DEM-QUA-HAN b: panel Chấm Test đúng hạn (số chung) — ⌈đo × 1,3⌉, đo 285 · 285. */
  'QL /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&cot=cham-diem': 371, 'QT /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&cot=cham-diem': 371,
  /* DEM-QUA-HAN: Phân tích GV + panel Việc đúng hạn — trần = ⌈đo × 1,3⌉, đo bảng FT 2 349 · 2 347, thường 2 168 · 2 166, khoảng dài 2 702 · 2 700, panel 1 192 · 1 190. */
  /* GIAM-DOC-0611: đường GET mới đo — max(đo + 50, ⌈đo × 1,3⌉), đo 06/11 ×1; `/classes/3/phoi-hop-sos` GIAM-DOC-0611d: đo 205 (trước 217). */
  'ADMIN /tong-quan/gv-tre': 597, 'GVBM /classes/3/phoi-hop-sos': 267, 'GVBM /ref/periods': 78, 'GVBM /students/1/phoi-hop-sos': 55, 'GVBM /students/1/s-expert': 56, 'GVCN /cham/lich-test/qua-han': 305, 'GVCN /cham/lich-test/qua-han?khung=ft': 214, 'QL /cham/lich-test/qua-han?khung=ft': 299, 'GVCN /classes/3/phoi-hop-sos': 267, 'GVCN /classes/3/y-thuc/lo': 275, 'GVCN /cycles/3/suggested-mocks': 98, 'GVCN /hoc-vien-lop/lich-thi/3/lich-su': 57, 'GVCN /ref/periods': 78, 'GVCN /students/1/phoi-hop-sos': 55, 'GVCN /students/1/s-expert': 56, 'GVCN_THUONG /classes/3/phoi-hop-sos': 267, 'GVCN_THUONG /ref/periods': 78, 'GVCN_THUONG /students/1/phoi-hop-sos': 55, 'GVCN_THUONG /students/1/s-expert': 56, 'QL /bao-cao-ph/lop?branchId=1': 51, 'QL /cham/lich-test/qua-han': 409, 'QL /classes/3/phoi-hop-sos': 267, 'QL /classes/3/teachers': 69, 'QL /classes/3/y-thuc/lo': 275, 'QL /cycles/3/suggested-mocks': 95, 'QL /hoc-vien-lop/lich-thi/3/lich-su': 54, 'QL /ref/periods': 78, 'QL /students/1/phoi-hop-sos': 55, 'QL /students/1/s-expert': 53, 'QL /tong-quan/gv-tre?gv=7': 497, 'QT /admin/mo-sua-lich-test': 51, 'QT /bao-cao-ph/lop?branchId=1': 51, 'QT /classes/3/phoi-hop-sos': 267, 'QT /classes/3/teachers': 69, 'QT /ref/periods': 78, 'QT /students/1/phoi-hop-sos': 53, 'QT /students/1/s-expert': 51, 'QT /tong-quan/gv-tre?gv=7': 757,
  /* BAO-CAO-PH b: Excel một lớp — max(đo + 50, ⌈đo × 1,3⌉), đo 06/11 139 dòng (chưa có bản ghi; đủ bản ghi + 198). */
  'QL /classes/3/bao-cao-ph/xuat': 189, 'QT /classes/3/bao-cao-ph/xuat': 189, 'ADMIN /classes/3/bao-cao-ph/xuat': 189, 'GVCN /classes/3/bao-cao-ph/xuat': 51,
  /* BAO-CAO-PH: trần = max(đo + 50, ⌈đo × 1,3⌉), đo 06/11 (MB FT 101 33 em, chưa có bản ghi): tab 38 · panel 52; FOU 12 (7 em): 15 · 11. Bản ghi đầy đủ: + em × phần (tab) / + 2 × em (panel). */
  'QL /classes/3/bao-cao-ph': 88, 'GVCN /classes/3/bao-cao-ph': 88, 'GVBM /classes/3/bao-cao-ph': 88, 'GVCN_THUONG /classes/3/bao-cao-ph': 88, 'QT /classes/3/bao-cao-ph': 88, 'ADMIN /classes/3/bao-cao-ph': 88,
  'QL /classes/3/bao-cao-ph/phan?phan=listening': 102, 'GVCN /classes/3/bao-cao-ph/phan?phan=listening': 102, 'GVBM /classes/3/bao-cao-ph/phan?phan=listening': 102, 'GVCN_THUONG /classes/3/bao-cao-ph/phan?phan=listening': 102, 'QT /classes/3/bao-cao-ph/phan?phan=listening': 102,
  'QL /classes/3/bao-cao-ph/tham-khao': 56, 'GVCN /classes/3/bao-cao-ph/tham-khao': 56, 'GVBM /classes/3/bao-cao-ph/tham-khao': 56, 'GVCN_THUONG /classes/3/bao-cao-ph/tham-khao': 56, 'QT /classes/3/bao-cao-ph/tham-khao': 56,   // Đợt 77b: cụm Tham khảo, một câu chữ (đo 33 dòng)
  'QL /classes/6/bao-cao-ph': 65, 'QL /classes/6/bao-cao-ph/phan?phan=writing': 61, 'QT /classes/6/bao-cao-ph': 65, 'QT /classes/6/bao-cao-ph/phan?phan=writing': 61, 'GVCN_THUONG /classes/6/bao-cao-ph': 65, 'GVCN_THUONG /classes/6/bao-cao-ph/phan?phan=writing': 61,
  /* DOC-PT (05/11): Phân tích GV — trước chưa có trần dòng (đo 2 219 · 2 167 · 1 972 · 1 920 · 2 572 · 2 520). */
  'QL /phan-tich/giao-vien?cn=1&ct=ft': 2699, 'QT /phan-tich/giao-vien?cn=1&ct=ft': 2697,   // đo 1554 · 1502
  'QL /phan-tich/giao-vien?cn=1&ct=thuong&thang=2026-09': 2463, 'QT /phan-tich/giao-vien?cn=1&ct=thuong&thang=2026-09': 2460,   // đo 1328 · 1276
  'QL /phan-tich/giao-vien?cn=1&ct=ft&tu=2026-03-02&den=2026-09-14': 3166, 'QT /phan-tich/giao-vien?cn=1&ct=ft&tu=2026-03-02&den=2026-09-14': 3163,   // đo 1907 · 1855
  'QL /phan-tich/y-thuc/o?dong=tong&cot=vi-pham': 663, 'QT /phan-tich/y-thuc/o?dong=tong&cot=vi-pham': 1000, 'QL /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&cot=viec-dung-han': 1190, 'QT /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&cot=viec-dung-han': 1187,   // PT-VP-PA: đo 510 · 769 · 352 · 300 — max(đo + 50, ⌈đo × 1,3⌉)
  /* PR-4 THI-THAT: tab + panel thi thật — trần = max(đo+50, ⌈đo×1,3⌉), đo 05/11 (bộ demo ít thi thật: QL 12 · QT / CX 22 · TVV 14 dòng). Ước bản chính 2 tháng ~1 000 dòng (ghi chú v13 mục 4). */
  /* Phân tích V2 · Thi thật: + "Chưa có KQ" hiện tại (em FT trong phạm vi → giai đoạn sau thi, `sauThiTheoEm`) — QL đo 283 dòng (trước ~48). */
  'QL /phan-tich/thi-that?kieu=tuan&tu=2026-07-06&den=2026-09-20': 62, 'QT /phan-tich/thi-that?kieu=tuan&tu=2026-07-06&den=2026-09-20': 72, 'CX /phan-tich/thi-that?kieu=tuan&tu=2026-07-06&den=2026-09-20': 72, 'TVV /phan-tich/thi-that?kieu=tuan&tu=2026-07-06&den=2026-09-20': 64,   // PTA rà #1410: Chưa có KQ một câu (chỉ mục chờ KQ) — đo 12 · 23 · 23 · 14 (trước 232 · 329 · 329 · 26); trần về mức trước V2
  'QL /phan-tich/thi-that/o?o=gv:{gv}:w1:hv&kieu=tuan&tu=2026-07-06&den=2026-09-20': 62, 'QT /phan-tich/thi-that/o?o=gv:{gv}:w1:hv&kieu=tuan&tu=2026-07-06&den=2026-09-20': 72,
  'QL /phan-tich/tong-hop/o?ct=thuong&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=luot': 914, 'QT /phan-tich/tong-hop/o?ct=thuong&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=luot': 1349, 'QL /phan-tich/giao-vien/o?cn=1&ct=thuong&gv=7&tu=2026-03-02&den=2026-09-14&cot=ket-qua': 688, 'QT /phan-tich/giao-vien/o?cn=1&ct=thuong&gv=7&tu=2026-03-02&den=2026-09-14&cot=ket-qua': 688,   // PT-LOP-THUONG: đo 703 · 1 037 · 529 · 529 — max(đo + 50, ⌈đo × 1,3⌉)
  /* PT-PANEL (PR-1, 05/11): panel bảng có điểm — max(đo + 50, ⌈đo × 1,3⌉); phần thêm (lượt theo id + điểm) ≈ +4 dòng so panel cũ (đo dat-mt 911 → 915). */
  'QL /phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=kn:listening': 1085, 'QT /phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=kn:listening': 1893,
  'QL /phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=luot': 1161, 'QT /phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=luot': 2104,
  'QL /phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=st-giu': 1034, 'QT /phan-tich/tong-hop/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-14&khoa=tong&cot=st-giu': 1921,   // N426: đo 795 · 1477
  'QL /phan-tich/bao-cao/o?ct=ft&branchId=1&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=tien-bo:writing1:tang': 2075, 'QT /phan-tich/bao-cao/o?ct=ft&branchId=1&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=tien-bo:writing1:tang': 2075,
  'QL /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=dat-mt': 1566, 'QT /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=dat-mt': 2885,
  'QL /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&tu=2026-03-02&den=2026-09-14&cot=tien-bo': 1091, 'QT /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&tu=2026-03-02&den=2026-09-14&cot=tien-bo': 1091,
  'QL /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&tu=2026-03-02&den=2026-09-14&cot=dat-mt': 894, 'QT /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&tu=2026-03-02&den=2026-09-14&cot=dat-mt': 894,
  'QL /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&cot=hv-chu-y': 879, 'QT /phan-tich/giao-vien/o?cn=1&ct=ft&gv=7&cot=hv-chu-y': 879,   // DOC-PT: đo 676 (trước 1289)
  'QL /giao-vien/7/chi-so/o?cot=tien-bo&tu=2026-06-22&den=2026-09-14': 1186, 'GVCN /giao-vien/7/chi-so/o?cot=tien-bo&tu=2026-06-22&den=2026-09-14': 1183, 'GVCN_THUONG /giao-vien/7/chi-so/o?cot=tien-bo&tu=2026-06-22&den=2026-09-14': 1183, 'QT /giao-vien/7/chi-so/o?cot=tien-bo&tu=2026-06-22&den=2026-09-14': 1185,
  'QL /classes/3/issue-board/o?category=overall&cot=overall&kind=mt1': 360,   // V8-HSL-2: đo 276 (một đợt)
  'GVCN /classes/3/issue-board/o?category=overall&cot=overall&kind=mt1': 360,
  'GVBM /classes/3/issue-board/o?category=overall&cot=overall&kind=mt1': 360,
  'GVCN_THUONG /classes/3/issue-board/o?category=overall&cot=overall&kind=mt1': 360,
  'QT /classes/3/issue-board/o?category=overall&cot=overall&kind=mt1': 360,
  /* LOP-1-LOP: hồ sơ lớp chỉ đọc lượt của lớp (`myWork({ classIds })`) — đo QL / QT 1 278 (trước 1 448), GVCN / GVCN_THUONG 854 (trước 935), GVBM 850 (trước 958);
     badge quá hạn nay trong cùng đường (trước thêm `/my-work` QL 1 414 · GV 921–944 dòng). Trần = max(đo + 50, ⌈đo × 1,3⌉). */
  'QL /classes/3/viec-theo-em?chi=toi': 881, 'QT /classes/3/viec-theo-em?chi=toi': 953,   // Đợt 36a: QT +72 dòng (`docThieuMt`), đo 828 → 900 · TD-VIEC `chiLop`: đo 680 · 685 → ⌈đo × 1,3⌉ · TL-NEN: đo 1155 · 1155 (trước 1245 · 1245); TL-VIEC: đo 1003 · 1003 (trước 1155 · 1155)
  'GVCN /classes/3/viec-theo-em?chi=toi': 1165, /* 41c: đo 896 */ 'GVBM /classes/3/viec-theo-em?chi=toi': 517, 'GVCN_THUONG /classes/3/viec-theo-em?chi=toi': 1165, /* 41c: đo 896 */   // TD-VIEC `chiLop`: đo 501 · 401 · 501 → ⌈đo × 1,3⌉ · TL-NEN: đo 731 (trước 821); TL-VIEC: đo 759 · 745 · 759 (trước 731 · 727 · 731 — nạp mọi phân công đổi lấy −13 câu; ×3 giảm 1601 → 1537)   // RA-DOC-0611b: đo 715 · 707 · 715 (trước 779 · 765 · 779)
  /* CHUONG-V2 (XM-3): không đồng bộ, không đọc thông báo tự động cũ — trần = max(đo+50, ⌈đo×1,3⌉), đo 12/11 QL 19 · GVCN 39 · GVBM 10 · GVCN_THUONG 39 · QT 18 (trước 25 · 45 · 14 · 45 · 26; QT đồng bộ khi vừa ghi ~241). */
  'QL /notifications/trang': 60, 'GVCN /notifications/trang': 60, 'GVBM /notifications/trang': 60, 'GVCN_THUONG /notifications/trang': 60, 'QT /notifications/trang': 60,
  'QL /notifications': 69, 'GVCN /notifications': 89, 'GVBM /notifications': 60, 'GVCN_THUONG /notifications': 89, 'QT /notifications': 68,
  /* QUET-THEO-KY Q3: Báo cáo HV một GET — trần = max(đo+50, ⌈đo×1,3⌉), đo 30/10 (trước hai GET: QL ft 2 629 + 2 443, QT 3 419 + 3 310 dòng). */
  /* Phân tích V2 · Chi nhánh: đo seed QL FT 1 376 · LT 749 · QT FT 1 984 dòng (trước kemBaoCao 2 901 + Kết quả MT 353). */
  'QL /tong-quan/v5?ct=ft&baoCao=chi-nhanh&kieu=tuan&tu=2026-08-31&den=2026-09-27': 1789, 'QT /tong-quan/v5?ct=ft&baoCao=chi-nhanh&kieu=tuan&tu=2026-08-31&den=2026-09-27': 2580,
  'QL /tong-quan/v5?ct=thuong&baoCao=chi-nhanh&kieu=tuan&tu=2026-08-31&den=2026-09-27': 974,
  /* SUA-NHO-QUYEN: Quản trị › Tài khoản — trần = max(đo+50, ⌈đo×1,3⌉), đo 30/10 (163 dòng). */
  'QT /admin/accounts': 213,
  'QL /metrics/hv-sos-hien-tai?rows=1': 1440,   // PANEL-MC: đo 1107
  'QT /metrics/hv-sos-hien-tai?rows=1': 2092,   // PANEL-MC: đo 1609
  'QL /metrics/hv-duoi-ky-vong-mon?rows=1&skill=reading': 1412,   // PANEL-MC: đo 1086
  'QT /metrics/hv-duoi-ky-vong-mon?rows=1&skill=reading': 2062,   // PANEL-MC: đo 1586
  'QL /yeu-cau?hop=cho-duyet&boiCanh=1': 468,   // PANEL-MC: đo 360 (thẻ + lượt / lịch / điểm em các thẻ + đếm nhật ký trong câu thẻ)
  'QT /yeu-cau?hop=cho-duyet&boiCanh=1': 470,   // PANEL-MC: đo 361
  'QL /lich-su?loai=yeu-cau&id={ycPa}': 88,   // PANEL-MC: đo 38 (≤ 50 dòng nhật ký + phạm vi)
  'QT /lich-su?loai=yeu-cau&id={ycPa}': 54,   // PANEL-MC: đo 4
  /* PR-B: phiếu bàn giao đổi GV 33 em (tự điền sống: kết quả, Case, Ý thức theo lô) — đo 30/10 QL 661 · QT 627 · GVCN 661 · GVBM 627 → max(đo + 50, ⌈đo × 1,3⌉). */
  'QL /ban-giao-gv/1': 860, 'QT /ban-giao-gv/1': 816, 'GVCN /ban-giao-gv/1': 860, 'GVBM /ban-giao-gv/1': 816,
  'QL /lenh-chuyen/{lenhBg}/ban-giao': 193, 'QT /lenh-chuyen/{lenhBg}/ban-giao': 193,   // PR-39 (chủ SP 16/12, một nguồn số): phiếu dựng cờ `canGhi` từ việc GVBM của lớp (`viecBanGiaoGoc`) — đo 148 → max(148 + 10, ⌈148 × 1,3⌉) · BAN-GIAO-NHAN 05/11: đo 27 dòng
  /* PC-GV-A: góc Phân công GV — trần = max(đo+50, ⌈đo×1,3⌉), đo 30/10 (235 dòng: lớp + phân công + ứng viên chi nhánh). */
  'QL /hoc-vien-lop/phan-cong?branchId=1': 306, 'QT /hoc-vien-lop/phan-cong?branchId=1': 306, 'CX /hoc-vien-lop/phan-cong?branchId=1': 306,
  /* HSL-MAY-CHU: trần = max(đo+50, ⌈đo×1,3⌉), đo 27/10 (100 · 64 · 100 dòng). */
  'QL /regular/attempts/24': 150, 'QT /regular/attempts/24': 114, 'GVCN_THUONG /regular/attempts/24': 150,
  /* OV-15g: Lịch sử thay đổi — trần = max(đo+50, ⌈đo×1,3⌉), đo 20/10 (hv 4 · 2 · 9 · lop 33 · 34 · 34 · 34 · 3 · gop-y 32 · 33 · 33 · 33 · 2 · nhap-hv 62 · 32 dòng). */
  'QL /lich-su?loai=hv&id=1': 54, 'QT /lich-su?loai=hv&id=1': 52, 'GVCN /lich-su?loai=hv&id=1': 59, 'QL /lich-su?loai=lop&id=3': 83, 'GVCN /lich-su?loai=lop&id=3': 84, 'GVBM /lich-su?loai=lop&id=3': 84, 'GVCN_THUONG /lich-su?loai=lop&id=3': 84, 'QT /lich-su?loai=lop&id=3': 53, 'QL /lich-su?loai=gop-y&id=3': 82, 'GVCN /lich-su?loai=gop-y&id=3': 83, 'GVBM /lich-su?loai=gop-y&id=3': 83, 'GVCN_THUONG /lich-su?loai=gop-y&id=3': 83, 'QT /lich-su?loai=gop-y&id=3': 52, 'QL /lich-su?loai=nhap-hv&id=3': 112, 'QT /lich-su?loai=nhap-hv&id=3': 82,
  /* OV-15i1: trần = max(đo+50, ⌈đo×1,3⌉), đo 20/10 (thi-that 5 · 3 · 10 · phan-cong 33 · 34 · 34 · 34 · 3 · o 36 · 4 · 37 · 37 dòng). nhap-hv đo 62 → 82 · 32 → 52:
     +1 câu kiểm em của trang còn hay đã xoá (20 em) — vẫn dưới trần 112 / 82. */
  'QL /lich-su?loai=thi-that&id=3': 55, 'QT /lich-su?loai=thi-that&id=3': 53, 'GVCN /lich-su?loai=thi-that&id=3': 60,
  'QL /lich-su?loai=phan-cong&id=3': 83, 'GVCN /lich-su?loai=phan-cong&id=3': 84, 'GVBM /lich-su?loai=phan-cong&id=3': 84, 'GVCN_THUONG /lich-su?loai=phan-cong&id=3': 84, 'QT /lich-su?loai=phan-cong&id=3': 53,
  'QL /lich-su?loai=o&id=5': 86, 'QT /lich-su?loai=o&id=5': 54, 'GVCN /lich-su?loai=o&id=5': 87, 'GVBM /lich-su?loai=o&id=5': 87,
  /* TU-b: trang Tutor — trần = max(đo+50, ⌈đo×1,3⌉), đo 20/10. */
  'QL /hoc-vien-lop/lich-thi?thang=2026-10,2026-11': 1154,   // OV-15f: đo 593 (FT + lớp thường; ×3 → 1 659); trần = max(đo + 50, ⌈đo × 1,3⌉). UI-HV-LOP: + chi tiết dưới hàng (lượt sắp tới, nhật ký, điểm, Case mở qua `listCases`) đo 1 104 (×3 → 2 936) → đo + 50
  /* LICH-THI-UI (dải mở hàng bản 3): + 3 cột thi thật trên cùng hàng lộ trình (không thêm dòng), + so MT trước (`luotTheoLoTrinh` 1 câu + `diemCuaLuot` lượt trước, nhớ theo lượt) + đếm PA theo Case (1 câu theo lô);
     đo 20 câu / 946 dòng (×3 → 2 704) — dưới trần cũ, giữ nguyên trần. */
  'QL /hoc-vien-lop?phamVi=chi-nhanh&branchId=1&them=1': 3462,   // OV-15h2: đo 2816 (×3 → 7094; trang không them ~2545) → max(đo + 50, ⌈đo × 1,3⌉); TL-HVL: đo 2668 (trước 3023)
  /* TU-a: ô chọn tutor — trần = max(đo+50, ⌈đo×1,3⌉), đo 20/10 (13 · 11 · 17 · 17 · 44 · 12 · 45 dòng). */
  'QL /tutors/chon?paId=7': 94, 'QT /tutors/chon?paId=7': 62, 'GVCN /tutors/chon?paId=7': 95,
  'QL /my-work?nguoi=tat-ca&branchId={cn}': 1420, 'QT /my-work?nguoi=tat-ca&branchId={cn}': 1427,   // DOC-THUA: đo QL 1092 · QT 1097 (trước 1093 · 1098 — seed chỉ 1 dòng Trao đổi với PH ở chi nhánh khác; DB thật bớt mọi dòng Trao đổi với PH chờ của chi nhánh khác)
  /* BPXL-1 (N57): đường mới đo — trần = max(đo + 50, ⌈đo × 1,3⌉); ×3: 3 · 626 · 2 184 · 1 · 657. Tổng quan MT BPXL 281 dòng (Admin 755: không lượt myWork). */
  'BPXL /demo/session': 53, 'BPXL /ke-hoach-test/lop': 325, 'BPXL /ke-hoach-test/ft/{lopFT}': 978, 'BPXL /my-work': 79, 'BPXL /tong-quan/mock-test': 366,   // Đợt 33c (N470): BPXL /my-work 70 → 77 (+7 dòng, tập vai thêm BPXL · TVV cùng câu, 0 câu thêm) · Đợt 51 (N509): 77 → 79 (tập vai thêm CX cùng câu: +1 dòng mỗi CX, đo 78, 0 câu thêm) · đo 3 · 250 · 752 · 1 · 281 · PR-TB3: BPXL /my-work 64 → 70 (đo 69: tin chuông chưa đọc ≤ 6 dòng + lớp HV của tin, seed BPXL có tin chưa đọc) · N91: BPXL /my-work 51 → 56 (phần Xếp lịch Meeting có ngay khi lên SOS) · lỗi cẩm nang 03/12: 56 → 60 (seed: BPXL giữ thêm 3 Nhận thông tin · tên người phụ trách + vai quản lý, một câu mỗi loại)
  'ADMIN /my-work': 423,   // AUDIT-1611 PR 5: đo 325 (trước 449 — lượt chỉ lớp nhập điểm được) → max(đo + 50, ⌈đo × 1,3⌉) · RA-DOC-0611: đo 449 (việc Xuất báo cáo PH: ghi danh lớp có đợt ~100) → max(đo + 50, ⌈đo × 1,3⌉)
  'QL /my-work': 292,   // N91: 288 → 292 (dòng việc chính SOS + việc con có ngay) · TD-VIEC-2: đo 221 (trước 379 — MT cũ "Của tôi" chỉ lớp chưa có GVCN khác · Case mở chỉ dòng thành việc · em Ý thức theo GVCN) → ⌈đo × 1,3⌉ · TD-VIEC: đo 379 (Xác nhận PA theo tập cha Case mở · QL / QT "Của tôi" chỉ Case cần · Ý thức em lớp GVCN) → ⌈đo × 1,3⌉ · AUDIT-1611 PR 5: đo 921 (trước 1089 — "Của tôi" đọc lượt chỉ lớp nhập điểm được, em TVV lọc trong SQL; bản chép QL 33: 9 260 → 4 998) → ⌈đo × 1,3⌉ · TD4: đo 849 (trước 2155); V5 SV-SO1: đo 1193 (trước 1104) — ô có band thiếu nhận xét bắt buộc (seed: 327 ô) là việc thật → đọc thêm lượt còn ô chờ; TL-NEN: đo 1089 (trước 1147)
  'GVCN /my-work': 977,   // TD-VIEC-2: đo 759 (trước 820 — Case mở chỉ dòng thành việc · tiến độ lớp nhớ theo lớp) → ⌈đo × 1,3⌉ · TD4: đo 822 (trước 1784)   // V5 SV-SO1 sau gộp main: đo 1139 (trần cũ 1069) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ; TL-NEN: đo 830 (trước 888)   // RA-DOC-0611b: đo 789 (trước 852) — Case mở tập cha theo lớp
  'GVBM /my-work': 684,   // TD-VIEC-2: đo 530 (trước 609) → ⌈đo × 1,3⌉ · TD-VIEC: đo 672 (Xác nhận PA theo tập cha Case mở · QL / QT "Của tôi" chỉ Case cần · Ý thức em lớp GVCN) → ⌈đo × 1,3⌉ · TD4: đo 847 (trước 2016)   // V5 SV-SO1 sau gộp main: đo 1194 (trần cũ 1102) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ; TL-NEN: đo 853 (trước 911); TL-VIEC: đo 834 (trước 853)   // RA-DOC-0611b: đo 798 (trước 855)
  'GVCN_THUONG /my-work': 763,   // TD-VIEC-2: đo 594 (trước 655) → ⌈đo × 1,3⌉ · TD4: đo 822 (trước 1784)   // V5 SV-SO1 sau gộp main: đo 1139 (trần cũ 1069) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ; TL-NEN: đo 830 (trước 888)   // RA-DOC-0611b: đo 789 (trước 852)
  'QT /my-work': 329,   // TD-VIEC-2: đo 253 (trước 416) → ⌈đo × 1,3⌉ · TD-VIEC: đo 416 (Xác nhận PA theo tập cha Case mở · QL / QT "Của tôi" chỉ Case cần · Ý thức em lớp GVCN) → ⌈đo × 1,3⌉ · AUDIT-1611 PR 5: đo 1058 (trước 1249) → ⌈đo × 1,3⌉ · TD4: đo 971 (trước 2889); V5 SV-SO1: đo 1741 (trước 1263) — ô có band thiếu nhận xét bắt buộc (seed: 327 ô) là việc thật → đọc thêm lượt còn ô chờ; TL-NEN: đo 1271 (trước 1329); TL-VIEC: đo 1249 (trước 1271)
  'QL /my-work?nguoi=tat-ca': 1204,   // TD-VIEC-2: đo 939 (trước 1007) → ⌈đo × 1,3⌉ · TD4: đo 1119 (trước 2793); V5 SV-SO1: đo 1494 (trước 1455) — ô có band thiếu nhận xét bắt buộc (seed: 327 ô) là việc thật → đọc thêm lượt còn ô chờ; TL-NEN: đo 1446 (trước 1504); TL-VIEC: đo 1183 (trước 1446)
  'QT /my-work?nguoi=tat-ca': 1503,   // TD-VIEC-2: đo 1169 (trước 1266) → ⌈đo × 1,3⌉ · TD4: đo 1254 (trước 3688); V5 SV-SO1: đo 2062 (trước 1631) — ô có band thiếu nhận xét bắt buộc (seed: 327 ô) là việc thật → đọc thêm lượt còn ô chờ; TL-NEN: đo 1655 (trước 1713); TL-VIEC: đo 1346 (trước 1655)
  'QL /classes/3/roster': 1931,   // đo 1712; TL-HVL: đo 1485 (trước 1734)
  'GVCN /classes/3/roster': 1931,   // đo 1882; TL-NEN: đo 1735 (trước 1778); TL-HVL: đo 1485 (trước 1734)
  'GVBM /classes/3/roster': 1931,   // đo 1894; TL-HVL: đo 1485 (trước 1734)
  'GVCN_THUONG /classes/3/roster': 1931,   // đo 1882; TL-HVL: đo 1485 (trước 1734)
  'QT /classes/3/roster': 1905,   // đo 1656; TL-HVL: đo 1465 (trước 1714)
  'QL /cham/lich-test': 1079,   // TD7c: đo 575 (trước TD7c 720; khối 1 chỉ nạp lượt có ô thi trước tuần trước)   // V5 SV-SO1 sau gộp main: đo 830 (trần cũ 748) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ
  'TVV /cham/lich-test': 643, 'TVV /cham/lich-test/qua-han': 394,   // SUA-2211-B2: đo 494 · 303 (TVV MB) → max(đo + 50, ⌈đo × 1,3⌉)
  'GVCN /cham/lich-test': 835,   // TD7c: đo 445 (trước TD7c 561; khối 1 chỉ nạp lượt có ô thi trước tuần trước)   // V5 SV-SO1 sau gộp main: đo 642 (trần cũ 579) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ
  'GVBM /cham/lich-test': 922,   // TD7c: đo 485 (trước TD7c 614; khối 1 chỉ nạp lượt có ô thi trước tuần trước)   // V5 SV-SO1 sau gộp main: đo 709 (trần cũ 631) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ
  'GVCN_THUONG /cham/lich-test': 835,   // TD7c: đo 445 (trước TD7c 561; khối 1 chỉ nạp lượt có ô thi trước tuần trước)   // V5 SV-SO1 sau gộp main: đo 642 (trần cũ 579) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ
  'QT /cham/lich-test': 2095,   // TD7c: đo 661 (trước TD7c 868; khối 1 chỉ nạp lượt có ô thi trước tuần trước)   // SEED-UX: 893 — BC FT 205 MT2 dời W1 SEP (K3) + lớp HD mới; trước 860   // V5 SV-SO1 sau gộp main: đo 1611 (trần cũ 900) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ
  'QL /cham/lich-test?phamVi=tat-ca': 1079,   // TD7c: đo 575 (trước TD7c 720; khối 1 chỉ nạp lượt có ô thi trước tuần trước)   // V5 SV-SO1 sau gộp main: đo 830 (trần cũ 748) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ
  'GVCN /cham/lich-test?phamVi=tat-ca': 835,   // TD7c: đo 445 (trước TD7c 561; khối 1 chỉ nạp lượt có ô thi trước tuần trước)   // V5 SV-SO1 sau gộp main: đo 642 (trần cũ 579) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ
  'GVBM /cham/lich-test?phamVi=tat-ca': 922,   // TD7c: đo 485 (trước TD7c 614; khối 1 chỉ nạp lượt có ô thi trước tuần trước)   // V5 SV-SO1 sau gộp main: đo 709 (trần cũ 631) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ
  'GVCN_THUONG /cham/lich-test?phamVi=tat-ca': 835,   // TD7c: đo 445 (trước TD7c 561; khối 1 chỉ nạp lượt có ô thi trước tuần trước)   // V5 SV-SO1 sau gộp main: đo 642 (trần cũ 579) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ
  'QT /cham/lich-test?phamVi=tat-ca': 2095,   // TD7c: đo 661 (trước TD7c 868; khối 1 chỉ nạp lượt có ô thi trước tuần trước)   // SEED-UX: 893 — BC FT 205 MT2 dời W1 SEP (K3) + lớp HD mới; trước 860   // V5 SV-SO1 sau gộp main: đo 1611 (trần cũ 900) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ
  'QL /cham/lich-test?classId=3': 225,   // TD-CHAM (17/11): đo 173 (trước 407) — hàng tuần chỉ nạp lớp đang lọc → max(đo + 50, ⌈đo × 1,3⌉)
  'QT /cham/lich-test?classId=3': 225,   // TD-CHAM (17/11): đo 173 (trước 479) — hàng tuần chỉ nạp lớp đang lọc → max(đo + 50, ⌈đo × 1,3⌉)
  'GVCN /cham/lich-test?classId=3': 225,   // TD-CHAM (17/11): đo 173 (trước 324) — hàng tuần chỉ nạp lớp đang lọc → max(đo + 50, ⌈đo × 1,3⌉)
  'GVBM /cham/lich-test?classId=3': 225,   // TD-CHAM (17/11): đo 173 (trước 361) — hàng tuần chỉ nạp lớp đang lọc → max(đo + 50, ⌈đo × 1,3⌉)
  /* OV-15h1: trần = max(đo + 50, ⌈đo × 1,3⌉), đo demo 20/10 (QL 1 914 · 1 862 · 483; QT 2 393 · 2 322 · 583). */
  'QL /tong-quan/ql?ct=ft': 2489, 'QL /tong-quan/ql?ct=thuong': 2421, 'QT /tong-quan/ql?ct=ft': 4402, 'QT /tong-quan/ql?ct=thuong': 4073,   // V5 SV-SO1 sau gộp main: đo 3386 (trần cũ 3111) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ   // V5 SV-SO1 sau gộp main: đo 3133 (trần cũ 3019) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ
  'QL /tong-quan/chi-nhanh': 3336,   // đo 2566
  'QT /tong-quan/chi-nhanh': 4397,   // đo 3382
  'GVCN /tong-quan/lop-toi-day?ct=ft': 1827,   // đo 2079 · DOC-IT-3: đo 1405 (Case của GV lọc theo lớp trong SQL) → ⌈đo × 1,3⌉
  'GVBM /tong-quan/lop-toi-day?ct=ft': 2073,   // đo 2353 · DOC-IT-3: đo 1594
  'GVCN_THUONG /tong-quan/lop-toi-day?ct=ft': 1827,   // đo 2079 · DOC-IT-3: đo 1405
  'QL /metrics/hv-duoi-ky-vong-mon': 2093,   // đo 1610
  'QT /metrics/hv-duoi-ky-vong-mon': 3040,   // đo 2338
  'QL /hoc-vien-lop?kem=sos': 4421,   // TD-HVL: đo 3406 (lượt nhớ theo em — Đang SOS không đọc lại) · TURSO-1211: đo 3541 (riêng: 2636 + 1864 = 4500) → max(đo + 50, ⌈đo × 1,3⌉)
  'QL /hoc-vien-lop': 3367,   // TD3-b: đo 2627 (68 câu); TL-HVL: đo 2595 (trước 2648)
  /* DOC-IT-4: lọc phạm vi trong SQL — đo 23 · 11 · 18 · 11 · 33 (trước 33 mọi vai) → ⌈đo × 1,3⌉. */
  'QL /ref/classes': 30, 'GVCN /ref/classes': 15, 'GVBM /ref/classes': 24, 'GVCN_THUONG /ref/classes': 15, 'QT /ref/classes': 43, 'QL /ref/classes?branchId={cn}': 30,
  'GVCN /hoc-vien-lop': 2512,   // TD3-b: đo 2001 (72 câu); TL-HVL: đo 1965 (trước 1991); DOC-IT-3: đo 1937
  'GVBM /hoc-vien-lop': 2922,   // TD3-b: đo 2288 (72 câu); TL-HVL: đo 2253 (trước 2295)
  'GVCN_THUONG /hoc-vien-lop': 2548,   // TD3-b: đo 2001 (72 câu); TL-HVL: đo 1965 (trước 1991)
  'QT /hoc-vien-lop': 3298,   // TD3-b: đo 2542 (67 câu); TL-HVL: đo 2549 (trước 2602)
  'QL /classes/3/overview': 883,   // TD3-b: đo 886 (56 câu)   // V5 SV-SO1 sau gộp main: đo 1234 (trần cũ 1152) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ; TL-NEN: đo 713 (trước 808); TL-HVL: đo 679 (trước 711)
  'GVCN /classes/3/overview': 918,   // TD3-b: đo 931 (60 câu)   // V5 SV-SO1 sau gộp main: đo 1288 (trần cũ 1211) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ; TL-NEN: đo 743 (trước 838); TL-HVL: đo 706 (trước 741)
  'GVBM /classes/3/overview': 918,   // TD3-b: đo 929 (60 câu)   // V5 SV-SO1 sau gộp main: đo 1286 (trần cũ 1208) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ; TL-HVL: đo 706 (trước 739)
  'GVCN_THUONG /classes/3/overview': 918,   // TD3-b: đo 931 (60 câu)   // V5 SV-SO1 sau gộp main: đo 1288 (trần cũ 1211) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ; TL-HVL: đo 706 (trước 741)
  'QT /classes/3/overview': 857,   // TD3-b: đo 827 (53 câu)   // V5 SV-SO1 sau gộp main: đo 1182 (trần cũ 1076) — ô có band thiếu nhận xét bắt buộc (seed 385 ô) là việc / bài chờ thật → đọc thêm lượt còn ô chờ; TL-NEN: đo 693 (trước 754); TL-HVL: đo 659 (trước 691)
  'QL /classes/6/overview': 283,   // TD3-b: đo 616 (68 câu); TL-HVL: đo 221 (trước 230); RA-DOC-0611: đo 217
  'QT /classes/6/overview': 279,   // TD3-b: đo 581 (65 câu); TL-HVL: đo 218 (trước 227); RA-DOC-0611: đo 214
  'GVCN_THUONG /classes/6/overview': 296,   // TD3-b: đo 630 (72 câu); TL-HVL: đo 229 (trước 241); RA-DOC-0611: đo 227
  'ADMIN /my-work?nguoi=tat-ca&branchId={cn}': 752, 'CX /tong-quan/chi-nhanh/sos23?ids={sos23}': 213,   // NHẸ HƠN PR-3: seed đo 2218 · 578 · 163 → max(đo + 50, ⌈đo × 1,3⌉)
  'QL /tong-quan/v5?ct=ft&gon=1&kemViec=1': 3112, 'QT /tong-quan/v5?ct=ft&gon=1&kemViec=1': 4133, 'ADMIN /tong-quan/v5?ct=ft&gon=1&kemViec=1': 2318, 'CX /tong-quan/v5?ct=ft&gon=1': 2964,   // NHẸ HƠN PR-3: đo 2401 · 3192 · 1783 · 2280 → max(đo + 50, ⌈đo × 1,3⌉)
  'QL /tong-quan/v5?ct=ft': 2905,   // TD-HVL: đo 2234 (nợ điểm chỉ đếm — bỏ câu "MT mới nhất") · DOC-PT: đo 2270 (trước 2449)
  'QT /tong-quan/v5?ct=ft': 4128,   // TD-HVL: đo 3175 · TL-TQ: đo 3230 (trước 3381)
  'GVCN /my-work?nguoi=tat-ca': 51,   // TL-NEN: đo 1 (trước 3)
  'QL /tong-quan/v5?ct=thuong': 2486,   // TD-HVL: đo 1912 · DOC-PT: đo 1938 (trước 2061)
  'QT /tong-quan/v5?ct=thuong': 3435,   // TD-HVL: đo 2642 · TL-TQ: đo 2676 (trước 2659)
  'QT /tong-quan/v5?ct=ft&branchId={cn}': 2884,   // DOC-PT: đo 2218 (trước 2397)
  'CX /tong-quan/v5?ct=ft': 4098,   // TL-TQ: đo 3152 (trước 3303)
  'QL /tong-quan/chi-nhanh/o?cot=caseMo&khoa=tong': 2723,   // TL-TQ: đo 2098 (trước 2076)
  'QT /tong-quan/chi-nhanh/o?cot=caseMo&khoa=tong': 3701,   // TL-TQ: đo 2854 (trước 2832)
  'QL /phan-tich/bao-cao/o?ct=ft&o=bai-qua-han': 995,   // TL-TQ: đo 765 (trước 787)
  'QT /phan-tich/bao-cao/o?ct=ft&o=bai-qua-han': 1386,   // TL-TQ: đo 1066 (trước 1088)
  'QL /phan-tich/bao-cao/o?ct=ft&o=dat-mt': 1185,   // TL-TQ: đo 911 (trước 1023)
  'QT /phan-tich/bao-cao/o?ct=ft&o=dat-mt': 1885,   // TL-TQ: đo 1450 (trước 1605)
  'QL /phan-tich/bao-cao/o?ct=ft&o=thi-thang-nay': 936,   // TL-TQ: đo 720 (trước 742)
  'QT /phan-tich/bao-cao/o?ct=ft&o=thi-thang-nay': 1297,   // TL-TQ: đo 997 (trước 1019)
  'QL /phan-tich/bao-cao/ket-qua-mt?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20': 877,   // TL-TQ: đo 674 (trước 692)
  'QT /phan-tich/bao-cao/ket-qua-mt?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20': 1603,   // TL-TQ: đo 1233 (trước 1261)
  /* TD-QUET (17/11): mọi (vai × đường) của DUONG_DO chưa có trần dòng — max(đo + 50, ⌈đo × 1,3⌉), đo seed sau PR TD-QUET-1. */
  'QL /demo/session': 60,   // đo 10
  'GVCN /demo/session': 65,   // đo 15
  'GVBM /demo/session': 72,   // đo 22
  'GVCN_THUONG /demo/session': 65,   // đo 15
  'QT /demo/session': 53,   // đo 3
  'QL /ref/branches': 56,   // đo 6
  'GVCN /ref/branches': 57,   // đo 7
  'GVBM /ref/branches': 57,   // đo 7
  'GVCN_THUONG /ref/branches': 57,   // đo 7
  'QT /ref/branches': 56,   // đo 6
  'QT /ref/classes?branchId={cn}': 73,   // đo 23
  'QL /tim/hoc-vien?q=ng': 91,   // đo 41
  'GVCN /tim/hoc-vien?q=ng': 82,   // đo 32
  'GVBM /tim/hoc-vien?q=ng': 91,   // đo 41
  'QL /tim/hoc-vien?q=ng&lop=toi': 91,   // đo 41
  'GVCN /tim/hoc-vien?q=ng&lop=toi': 82,   // đo 32
  'GVBM /tim/hoc-vien?q=ng&lop=toi': 91,   // đo 41
  'QL /tong-quan/quan-ly': 1204,   // đo 930
  'QT /tong-quan/quan-ly': 1647,   // đo 1276
  'GVCN /tong-quan/quan-ly': 51,   // đo 1
  'GVBM /tong-quan/quan-ly': 51,   // đo 1
  'QL /highlights': 135,   // đo 85
  'QT /highlights': 174,   // đo 124
  'TVV /tong-quan/hoc-vien': 1100,   // đo 234 · B2-14: TVV MB 49 em đo 846 (trần cũ 305, TVV Cẩm Phả 4 em)
  'CX /tong-quan/hoc-vien': 2771,   // đo 2131
  'QT /tong-quan/hoc-vien': 2771,   // đo 2131
  'CX /tong-quan/hoc-vien?branchId={cn}': 2112,   // đo 1624
  'ADMIN /tong-quan/mock-test': 982,   // đo 755
  'ADMIN /highlights': 135,   // đo 85
  'GVCN /tong-quan/ql?ct=ft': 51,   // đo 1
  'TVV /tong-quan/tvv/o?o=bao-ph': 51,   // đo 1
  'QL /tong-quan/tvv/em': 51,   // đo 1
  'GVCN /tong-quan/tvv/em': 51,   // đo 1
  'QL /yeu-cau/dem?branchId={cn}': 81,   // đo 31
  'QT /yeu-cau/dem?branchId={cn}': 80,   // đo 30
  'QL /signals': 905,   // đo 700
  'QT /signals': 1195,   // đo 928
  'QL /metrics/case-mo': 387,   // đo 297
  'QT /metrics/case-mo': 419,   // đo 322
  'QL /metrics/bai-qua-han-nhap-diem?rows=1': 504,   // đo 387
  'QT /metrics/bai-qua-han-nhap-diem?rows=1': 822,   // đo 632
  'QL /metrics/hv-sos-hien-tai': 1369,   // đo 1053
  'QT /metrics/hv-sos-hien-tai': 2026,   // đo 1558
  'GVCN /lich-su?loai=yeu-cau&id={ycPa}': 51,   // đo 1
  'QL /metrics/hv-co-case-mo': 387,   // đo 297
  'QT /metrics/hv-co-case-mo': 419,   // đo 322
  'QL /metrics/do-phu-danh-gia': 1369,   // đo 1053
  'QT /metrics/do-phu-danh-gia': 2026,   // đo 1558
  'QL /metrics/vi-pham-theo-nhom': 218,   // đo 167
  'QT /metrics/vi-pham-theo-nhom': 366,   // đo 281
  'QL /metrics/vi-pham-tong?classId={lopFT}': 97,   // đo 47
  'QT /metrics/vi-pham-tong?classId={lopFT}': 97,   // đo 47
  'QL /phan-tich/hieu-qua-pa': 200,   // đo 150
  'QT /phan-tich/hieu-qua-pa': 290,   // đo 223
  'GVCN /phan-tich/hieu-qua-pa': 51,   // đo 1
  'QL /phan-tich/ky-nang-pa?ct=ft&tg=26': 849,   // 39c: đo 653
  'QT /phan-tich/ky-nang-pa?ct=ft&tg=26': 1419,   // 39c: đo 1091
  'GVCN /phan-tich/ky-nang-pa?ct=ft&tg=26': 51,   // 39c: đo 1
  'QT /phan-tich/ky-nang-pa?ct=thuong&tg=26': 839,   // 39c: đo 645
  'QL /phan-tich/ky-nang-pa/o?ct=ft&tg=26&kn=listening&dong=&cot=tang': 762,   // 39c: đo 586
  'QT /phan-tich/ky-nang-pa/o?ct=ft&tg=26&kn=listening&dong=&cot=tang': 1282,   // 39c: đo 986
  'QL /phan-tich/ky-nang-pa/o?ct=ft&tg=26&kn=listening&dong=&cot=duoi': 1083,   // 39c: đo 833
  'QT /phan-tich/ky-nang-pa/o?ct=ft&tg=26&kn=listening&dong=&cot=duoi': 1896,   // 39c: đo 1458
  'QL /phan-tich/hieu-qua-pa?tg=26': 200,   // đo 150
  'QT /phan-tich/hieu-qua-pa?tg=26': 302,   // đo 232
  'QL /phan-tich/y-thuc': 605,   // đo 465
  'QT /phan-tich/y-thuc': 903,   // đo 694
  'GVCN /phan-tich/y-thuc': 51,   // đo 1
  'QL /metrics/lop-thieu-gv-mon': 176,   // đo 126
  'QT /metrics/lop-thieu-gv-mon': 244,   // đo 187
  'QL /metrics/case-xac-dinh-nguyen-nhan-qua-han': 487,   // đo 374
  'QT /metrics/case-xac-dinh-nguyen-nhan-qua-han': 545,   // đo 419
  'GVCN /my-work/cham-speaking': 51,   // đo 1
  'GVBM /my-work/cham-speaking': 51,   // đo 1
  'QL /my-work/cham-speaking': 51,   // đo 1
  'GVCN /my-work/cham-speaking?cn=khac': 51,   // đo 1
  'GVBM /my-work/cham-speaking?cn=khac': 51,   // đo 1
  'QL /my-work/cham-speaking?cn=khac': 51,   // đo 1
  'QL /yeu-cau?hop=cho-duyet': 113,   // đo 63
  'QT /yeu-cau?hop=cho-duyet': 121,   // đo 71
  'GVCN /yeu-cau?hop=cho-duyet': 51,   // đo 1
  'QL /yeu-cau?hop=cho-duyet&cuaToi=1': 106, 'QT /yeu-cau?hop=cho-duyet&cuaToi=1': 73,   // PR-05: đo 56 / 23 — max(đo + 50, ⌈đo × 1,3⌉)
  'QL /yeu-cau?hop=cho-duyet&xem=da-xu-ly': 91,   // đo 41
  'QT /yeu-cau?hop=cho-duyet&xem=da-xu-ly': 91,   // đo 41
  'GVCN /yeu-cau?hop=cua-toi': 97,   // đo 47
  'GVBM /yeu-cau?hop=cua-toi': 51,   // đo 1
  'QL /yeu-cau/dem': 81,   // đo 31
  'GVCN /yeu-cau/dem': 53,   // đo 3
  'GVBM /yeu-cau/dem': 51,   // đo 1
  'GVCN_THUONG /yeu-cau/dem': 53,   // đo 3
  'QT /yeu-cau/dem': 80,   // đo 30
  'QL /yeu-cau/dem?cuaToi=1': 81, 'QT /yeu-cau/dem?cuaToi=1': 80,   // N210: như không lọc
  'GVCN_THUONG /tong-quan/lop-toi-day?ct=thuong': 1707,   // đo 1313
  'GVCN /tong-quan/lop-toi-day/o?ct=ft&classId={lopFT}&cot=duoiKyVong': 1709,   // đo 1314
  'GVCN /tong-quan/lop-toi-day/o?ct=ft&classId={lopFT}&cot=bai-qua-han': 1736,   // đo 1335
  'GVCN /highlights': 94,   // đo 44
  'GVBM /highlights': 120,   // đo 70
  'GVCN_THUONG /highlights': 94,   // đo 44
  'GVCN /tong-quan/lop-toi-day/o?ct=ft&classId={lopFT}&cot=thi-thang-nay': 1690,   // đo 1300
  'QL /classes': 589,   // đo 453
  'GVCN /classes': 387,   // đo 297
  'GVBM /classes': 481,   // đo 370
  'GVCN_THUONG /classes': 387,   // đo 297
  'QT /classes': 883,   // đo 679
  'QL /classes?branchId={cn}': 589,   // đo 453
  'QT /classes?branchId={cn}': 589,   // đo 453
  'QL /hoc-vien-lop?phamVi=chi-nhanh&branchId={cn}': 3388,   // đo 2606
  'QT /hoc-vien-lop?phamVi=chi-nhanh&branchId={cn}': 3328,   // đo 2560
  'TVV /hoc-vien-lop/theo-vai': 1265,   // đo 249 · B2-14: TVV MB 49 em đo 973 (trần cũ 324, TVV Cẩm Phả 4 em)
  'CX /hoc-vien-lop/theo-vai': 3026,   // đo 2327
  'TVV /hoc-vien-lop/theo-vai?phamVi=chi-nhanh': 2435,   // đo 573 · B2-14: TVV MB 49 em đo 1873 (trần cũ 745, TVV Cẩm Phả 4 em)
  'CX /hoc-vien-lop/theo-vai?branchId={cn}': 2296,   // đo 1766
  'ADMIN /hoc-vien-lop': 3381,   // đo 2606
  'QL /hoc-vien-lop?goc=sos': 2274,   // đo 1749
  'GVCN /hoc-vien-lop?goc=sos': 1675,   // đo 1288
  'GVBM /hoc-vien-lop?goc=sos': 1896,   // đo 1458
  'GVCN_THUONG /hoc-vien-lop?goc=sos': 1675,   // đo 1288
  'QT /hoc-vien-lop?goc=sos': 2213,   // đo 1702
  'TVV /hoc-vien-lop?goc=sos': 2144,   // đo 80 · B2-14: TVV MB 49 em đo 1649 (trần cũ 130, TVV Cẩm Phả 4 em)
  'CX /hoc-vien-lop?goc=sos': 3039,   // đo 2337
  'QL /hoc-vien-lop?goc=sos&tuan=tat-ca': 2274,   // đo 1749
  'QT /hoc-vien-lop?goc=sos&tuan=tat-ca': 2213,   // đo 1702
  'CX /hoc-vien-lop?goc=sos&tuan=tat-ca': 3039,   // đo 2337
  'ADMIN /hoc-vien-lop?goc=sos': 51,   // đo 1
  'GVCN /hoc-vien-lop?kem=sos': 3294,   // đo 2539
  'GVBM /hoc-vien-lop?kem=sos': 3762,   // đo 2899
  'GVCN_THUONG /hoc-vien-lop?kem=sos': 3294,   // đo 2539
  'QT /hoc-vien-lop?kem=sos': 4368,   // đo 3365
  'TVV /hoc-vien-lop?kem=sos': 3311,   // đo 290 · B2-14: TVV MB 49 em đo 2552 (trần cũ 377, TVV Cẩm Phả 4 em)
  'CX /hoc-vien-lop?kem=sos': 5983,   // đo 4607
  'ADMIN /hoc-vien-lop?kem=sos': 3381,   // đo 2606
  'QL /hoc-vien-lop/em/{hv}': 95,   // đo 45 · PR-30 58
  'GVCN /hoc-vien-lop/em/{hv}': 98,   // đo 48 · PR-30 61
  'GVBM /hoc-vien-lop/em/{hv}': 98,   // đo 48 · PR-30 61
  'GVCN_THUONG /hoc-vien-lop/em/{hv}': 98,   // đo 48 · PR-30 61
  'QT /hoc-vien-lop/em/{hv}': 90,   // đo 40 · PR-30 52
  'CX /students/{hv}': 187,   // đo 137
  'ADMIN /students/{hv}': 187,   // đo 137
  'QL /hoc-vien-lop/luu-tru': 65,   // đo 15
  'GVCN /hoc-vien-lop/luu-tru': 65,   // đo 15
  'GVBM /hoc-vien-lop/luu-tru': 65,   // đo 15
  'GVCN_THUONG /hoc-vien-lop/luu-tru': 65,   // đo 15
  'QT /hoc-vien-lop/luu-tru': 65,   // đo 15
  'QT /hoc-vien-lop/lich-thi?thang=2026-10,2026-11': 1222,   // đo 940
  'GVCN /hoc-vien-lop/lich-thi?thang=2026-10,2026-11': 940,   // đo 723
  'GVBM /hoc-vien-lop/lich-thi?thang=2026-10,2026-11': 1039,   // đo 799
  'TVV /hoc-vien-lop/lich-thi?thang=2026-10,2026-11': 695,   // đo 52 · B2-14: TVV MB 49 em đo 534 (trần cũ 102, TVV Cẩm Phả 4 em)
  'CX /hoc-vien-lop/lich-thi?thang=2026-10,2026-11': 1605,   // đo 1234
  'GVCN /hoc-vien-lop/phan-cong?branchId={cn}': 51,   // đo 1
  'GVBM /hoc-vien-lop/phan-cong?branchId={cn}': 51,   // đo 1
  'TVV /hoc-vien-lop/phan-cong?branchId={cn}': 51,   // đo 1
  'QL /hoc-vien-lop/ids': 73,   // đo 23
  'GVCN /hoc-vien-lop/ids': 61,   // đo 11
  'GVBM /hoc-vien-lop/ids': 68,   // đo 18
  'GVCN_THUONG /hoc-vien-lop/ids': 61,   // đo 11
  'QT /hoc-vien-lop/ids': 78,   // đo 28
  'QL /hoc-vien-lop/luu-tru?branchId={cn}': 61,   // đo 11
  'GVCN /hoc-vien-lop/luu-tru?branchId={cn}': 61,   // đo 11
  'GVBM /hoc-vien-lop/luu-tru?branchId={cn}': 61,   // đo 11
  'GVCN_THUONG /hoc-vien-lop/luu-tru?branchId={cn}': 61,   // đo 11
  'QT /hoc-vien-lop/luu-tru?branchId={cn}': 61,   // đo 11
  'QL /thung-rac/dem?loai=hoc_vien,viec&branchId=1': 51,   // đo 1
  'GVCN /thung-rac/dem?loai=hoc_vien,viec&branchId=1': 51,   // đo 1
  'GVBM /thung-rac/dem?loai=hoc_vien,viec&branchId=1': 51,   // đo 1
  'GVCN_THUONG /thung-rac/dem?loai=hoc_vien,viec&branchId=1': 51,   // đo 1
  'QT /thung-rac/dem?loai=hoc_vien,viec&branchId=1': 51,   // đo 1
  'QL /thung-rac?loai=hoc_vien,viec': 51,   // đo 1
  'GVCN /thung-rac?loai=hoc_vien,viec': 51,   // đo 1
  'GVBM /thung-rac?loai=hoc_vien,viec': 51,   // đo 1
  'GVCN_THUONG /thung-rac?loai=hoc_vien,viec': 51,   // đo 1
  'QT /thung-rac?loai=hoc_vien,viec': 51,   // đo 1
  'QL /classes/{lopFT}/roster?chiId=1': 84,   // đo 34
  'GVCN /classes/{lopFT}/roster?chiId=1': 84,   // đo 34
  'GVBM /classes/{lopFT}/roster?chiId=1': 84,   // đo 34
  'GVCN_THUONG /classes/{lopFT}/roster?chiId=1': 84,   // đo 34
  'QT /classes/{lopFT}/roster?chiId=1': 84,   // đo 34
  'QL /classes/{lopFT}/issue-board?category=listening': 185,   // đo 135
  'GVCN /classes/{lopFT}/issue-board?category=listening': 185,   // đo 135
  'GVBM /classes/{lopFT}/issue-board?category=listening': 185,   // đo 135
  'GVCN_THUONG /classes/{lopFT}/issue-board?category=listening': 185,   // đo 135
  'QT /classes/{lopFT}/issue-board?category=listening': 185,   // đo 135
  'QL /classes/{lopFT}/phan-tich-lop': 1240,   // 39c: đo 948 (trước 736), thay /issue-board (135) mỗi lần mở dòng
  'GVCN /classes/{lopFT}/phan-tich-lop': 1240,   // 39c: đo 948 (trước 736), thay /issue-board (135) mỗi lần mở dòng
  'GVBM /classes/{lopFT}/phan-tich-lop': 1240,   // 39c: đo 948 (trước 736), thay /issue-board (135) mỗi lần mở dòng
  'GVCN_THUONG /classes/{lopFT}/phan-tich-lop': 1240,   // 39c: đo 948 (trước 736), thay /issue-board (135) mỗi lần mở dòng
  'QT /classes/{lopFT}/phan-tich-lop': 1240,   // 39c: đo 948 (trước 736), thay /issue-board (135) mỗi lần mở dòng
  'TVV /classes/{lopFT}/bao-cao-ph': 51,   // đo 1
  'QL /classes/{lopFT}/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 323,   // đo 273 (42d-2: +139 dòng Ý thức cả lớp)
  'GVCN /classes/{lopFT}/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 323,   // đo 273 (42d-2: +139 dòng Ý thức cả lớp)
  'GVBM /classes/{lopFT}/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 323,   // đo 273 (42d-2: +139 dòng Ý thức cả lớp)
  'GVCN_THUONG /classes/{lopFT}/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 323,   // đo 273 (42d-2: +139 dòng Ý thức cả lớp)
  'QT /classes/{lopFT}/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 323,   // đo 273 (42d-2: +139 dòng Ý thức cả lớp)
  'TVV /classes/{lopFT}/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 323,   // đo 273 · trước 42d-2: đo 1 · B2-14: TVV MB 49 em đo 134 (trần cũ 51, TVV Cẩm Phả 4 em)
  'QL /classes/{lopThuong}/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 77,   // đo 27
  'GVCN_THUONG /classes/{lopThuong}/chu-da-ghi?tu=2026-06-01&den=2026-09-28': 77,   // đo 27
  'QL /classes/{lopFT}/chu-da-ghi?dot=thang:2026-08': 397,   // đo 347 (42d-2: +138 dòng Ý thức, +147 dòng điểm bài Test cả lớp)
  'GVCN /classes/{lopFT}/chu-da-ghi?dot=thang:2026-08': 397,   // đo 347 (42d-2: +138 dòng Ý thức, +147 dòng điểm bài Test cả lớp)
  'GVBM /classes/{lopFT}/chu-da-ghi?dot=thang:2026-08': 397,   // đo 347 (42d-2: +138 dòng Ý thức, +147 dòng điểm bài Test cả lớp)
  'QL /classes/{lopFT}/bao-cao-ph/xuat?kieu=pdf': 192,   // đo 142
  'QT /classes/{lopFT}/bao-cao-ph/xuat?kieu=pdf': 192,   // đo 142
  'ADMIN /classes/{lopFT}/bao-cao-ph/xuat?kieu=pdf': 192,   // đo 142
  'GVCN /classes/{lopFT}/bao-cao-ph/xuat?kieu=pdf': 51,   // đo 1
  'QL /classes/{lopFT}/progress': 55,   // đo 5
  'GVCN /classes/{lopFT}/progress': 55,   // đo 5
  'GVBM /classes/{lopFT}/progress': 55,   // đo 5
  'GVCN_THUONG /classes/{lopFT}/progress': 55,   // đo 5
  'QT /classes/{lopFT}/progress': 55,   // đo 5
  'QL /classes/{lopFT}/issue-board/o?category=listening&cot=case': 259,   // đo 199
  'GVCN /classes/{lopFT}/issue-board/o?category=listening&cot=case': 259,   // đo 199
  'GVBM /classes/{lopFT}/issue-board/o?category=listening&cot=case': 259,   // đo 199
  'GVCN_THUONG /classes/{lopFT}/issue-board/o?category=listening&cot=case': 259,   // đo 199
  'QT /classes/{lopFT}/issue-board/o?category=listening&cot=case': 259,   // đo 199
  'QL /classes/{lopFT}/can-ho-tro': 403,   // đo 310
  'GVCN /classes/{lopFT}/can-ho-tro': 403,   // đo 310
  'GVBM /classes/{lopFT}/can-ho-tro': 403,   // đo 310
  'GVCN_THUONG /classes/{lopFT}/can-ho-tro': 403,   // đo 310
  'QT /classes/{lopFT}/can-ho-tro': 377,   // đo 290
  'GVBM /classes/{lopFT}/ket-qua-dau-ra': 64,   // đo 14
  'GVCN_THUONG /classes/{lopFT}/ket-qua-dau-ra': 64,   // đo 14
  'QT /classes/{lopFT}/ket-qua-dau-ra': 64,   // đo 14
  'QL /classes/{lopFT}/gop-y': 57,   // đo 7
  'GVCN /classes/{lopFT}/gop-y': 57,   // đo 7
  'GVBM /classes/{lopFT}/gop-y': 57,   // đo 7
  'GVCN_THUONG /classes/{lopFT}/gop-y': 57,   // đo 7
  'QT /classes/{lopFT}/gop-y': 57,   // đo 7
  'QL /classes/{lopFT}/tien-do': 16,   // S12: đo 7–8 dòng (09/12)
  'GVCN /classes/{lopFT}/tien-do': 16,   // S12: đo 7–8 dòng (09/12)
  'GVBM /classes/{lopFT}/tien-do': 16,   // S12: đo 7–8 dòng (09/12)
  'GVCN_THUONG /classes/{lopFT}/tien-do': 16,   // S12: đo 7–8 dòng (09/12)
  'QT /classes/{lopFT}/tien-do': 16,   // S12: đo 7–8 dòng (09/12)
  'GVCN_THUONG /classes/{lopFT}/y-thuc': 450,   // PR-D đo 442
  'QT /classes/{lopFT}/y-thuc': 450,   // PR-D đo 438
  'QL /classes/{lopFT}/violations': 188,   // đo 138
  'GVCN /classes/{lopFT}/violations': 188,   // đo 138
  'GVBM /classes/{lopFT}/violations': 188,   // đo 138
  'GVCN_THUONG /classes/{lopFT}/violations': 188,   // đo 138
  'QT /classes/{lopFT}/violations': 188,   // đo 138
  'QL /classes/{lopFT}/cham': 1157,   // đo 890
  'GVCN /classes/{lopFT}/cham': 1157,   // đo 890
  'GVBM /classes/{lopFT}/cham': 1157,   // đo 890
  'GVCN_THUONG /classes/{lopFT}/cham': 1157,   // đo 890
  'QT /classes/{lopFT}/cham': 1157,   // đo 890
  'QL /classes/{lopFT}/diem-theo-luot': 1081,   // đo 831
  'QT /classes/{lopFT}/diem-theo-luot': 1081,   // đo 831
  'GVCN /classes/{lopFT}/diem-theo-luot': 1081,   // đo 831
  'GVBM /classes/{lopFT}/diem-theo-luot': 1081,   // đo 831
  'QL /classes/{lopFT}/diem-theo-luot/mt:2': 1349,   // đo 1037
  'QT /classes/{lopFT}/diem-theo-luot/mt:2': 1349,   // đo 1037
  'GVCN /classes/{lopFT}/diem-theo-luot/mt:2': 1349,   // đo 1037
  'GVBM /classes/{lopFT}/diem-theo-luot/mt:2': 1349,   // đo 1037
  'QL /classes/{lopPet}/diem-theo-luot': 78,   // đo 28
  'QT /classes/{lopPet}/diem-theo-luot': 78,   // đo 28
  'QL /classes/{lopPet}/diem-theo-luot/cp:1': 103,   // đo 53
  'QT /classes/{lopPet}/diem-theo-luot/cp:1': 101,   // đo 51
  'QL /ke-hoach-test/thuong/{lopPet}': 79,   // đo 29
  'QT /ke-hoach-test/thuong/{lopPet}': 79,   // đo 29
  'QL /classes/{lopFT}/hv-cu': 10,   // N359 ③
  'GVCN /classes/{lopFT}/hv-cu': 420,   // N359 ③
  'GVBM /classes/{lopFT}/hv-cu': 420,   // N359 ③
  'GVCN_THUONG /classes/{lopFT}/hv-cu': 420,   // N359 ③
  'QT /classes/{lopFT}/hv-cu': 10,   // N359 ③
  'QL /classes/{lopFT}/xoa-ket-thuc': 66,   // đo 16
  'GVCN /classes/{lopFT}/xoa-ket-thuc': 51,   // đo 1
  'GVBM /classes/{lopFT}/xoa-ket-thuc': 51,   // đo 1
  'GVCN_THUONG /classes/{lopFT}/xoa-ket-thuc': 51,   // đo 1
  'QT /classes/{lopFT}/xoa-ket-thuc': 66,   // đo 16
  'QL /cases?classId={lopFT}': 202,   // đo 152
  'GVCN /cases?classId={lopFT}': 202,   // đo 152
  'GVBM /cases?classId={lopFT}': 202,   // đo 152
  'GVCN_THUONG /cases?classId={lopFT}': 202,   // đo 152
  'QT /cases?classId={lopFT}': 182,   // đo 132
  'QL /classes/{lopFT}/sua-ca-lop': 174,   // đo 124
  'GVCN /classes/{lopFT}/sua-ca-lop': 174,   // đo 124
  'QL /classes/{lopThuong}/roster': 223,   // đo 171
  'QT /classes/{lopThuong}/roster': 219,   // đo 168
  'GVCN_THUONG /classes/{lopThuong}/roster': 223,   // đo 171
  'QL /classes/{lopThuong}/danh-gia-dau-ra': 52,   // đo 2
  'QT /classes/{lopThuong}/danh-gia-dau-ra': 52,   // đo 2
  'GVCN_THUONG /classes/{lopThuong}/danh-gia-dau-ra': 52,   // đo 2
  'QL /classes/{lopThuong}/phan-tich-lop': 140,   // đo 90
  'QT /classes/{lopThuong}/phan-tich-lop': 140,   // đo 90
  'GVCN_THUONG /classes/{lopThuong}/phan-tich-lop': 140,   // đo 90
  'QL /classes/{lopThuong}/can-ho-tro': 81,   // đo 31
  'QT /classes/{lopThuong}/can-ho-tro': 78,   // đo 28
  'GVCN_THUONG /classes/{lopThuong}/can-ho-tro': 81,   // đo 31
  'QL /classes/{lopThuong}/gop-y': 56,   // đo 6
  'QT /classes/{lopThuong}/gop-y': 56,   // đo 6
  'GVCN_THUONG /classes/{lopThuong}/gop-y': 56,   // đo 6
  'QL /classes/{lopThuong}/tien-do': 16,   // S12: đo 7–8 dòng (09/12)
  'QT /classes/{lopThuong}/tien-do': 16,   // S12: đo 7–8 dòng (09/12)
  'GVCN_THUONG /classes/{lopThuong}/tien-do': 16,   // S12: đo 7–8 dòng (09/12)
  'QL /classes/{lopThuong}/y-thuc': 87,   // đo 37
  'QT /classes/{lopThuong}/y-thuc': 87,   // đo 37
  'GVCN_THUONG /classes/{lopThuong}/y-thuc': 87,   // đo 37
  'QL /classes/{lopThuong}/cham': 172,   // đo 122
  'QT /classes/{lopThuong}/cham': 170,   // đo 120
  'GVCN_THUONG /classes/{lopThuong}/cham': 170,   // đo 120
  'QL /classes/{lopThuong}/transition': 288,   // Đợt 83a (N601): đo 288, thêm quyết định cũ và việc báo PH của HV · Đợt 70 (N569): +1 dòng, câu Admin sẽ nhận việc · Đợt 13 (N367): đo 272, thêm GV bộ môn và người nhận việc của lớp · trước: 264, đo 203
  'QT /classes/{lopThuong}/transition': 288,   // Đợt 83a như QL · Đợt 70 như QL · Đợt 13 như QL
  'GVCN_THUONG /classes/{lopThuong}/transition': 189,   // đo 139
  'QL /classes/{lopThuong}/transition/lop-khac': 79,   // đo 29
  'QT /classes/{lopThuong}/transition/lop-khac': 79,   // đo 29
  'GVCN_THUONG /classes/{lopThuong}/transition/lop-khac': 52,   // đo 2
  'QL /classes/{lopBe}/ky-vong': 56,   // đo 6
  'QT /classes/{lopBe}/ky-vong': 56,   // đo 6
  'GVCN_THUONG /classes/{lopBe}/ky-vong': 51,   // đo 1
  'QL /lenh-chuyen/ban-giao?lop={lopThuong}': 57,   // đo 7
  'QT /lenh-chuyen/ban-giao?lop={lopThuong}': 57,   // đo 7
  'GVCN_THUONG /lenh-chuyen/ban-giao?lop={lopThuong}': 60,   // đo 10
  'QL /cases?classId={lopThuong}': 64,   // đo 14
  'QT /cases?classId={lopThuong}': 61,   // đo 11
  'GVCN_THUONG /cases?classId={lopThuong}': 64,   // đo 14
  'QL /students/{hv}': 188,   // đo 138
  'QT /students/{hv}': 188,   // đo 138
  'GVCN /students/{hv}': 201,   // đo 151
  'GVBM /students/{hv}': 193,   // đo 143
  'QL /students/{hv}/skill-board': 96,   // đo 46
  'QT /students/{hv}/skill-board': 94,   // đo 44
  'GVCN /students/{hv}/skill-board': 96,   // đo 46
  'GVBM /students/{hv}/skill-board': 96,   // đo 46
  'QL /students/{hv}/bai-tren-lop': 72,   // đo 22
  'QT /students/{hv}/bai-tren-lop': 70,   // đo 20
  'GVCN /students/{hv}/bai-tren-lop': 75,   // đo 25
  'GVBM /students/{hv}/bai-tren-lop': 75,   // đo 25
  'QL /lich-su?loai=bai-lop&id={hv}': 53,   // đo 3
  'QT /lich-su?loai=bai-lop&id={hv}': 51,   // đo 1
  'GVCN /lich-su?loai=bai-lop&id={hv}': 56,   // đo 6
  'GVBM /lich-su?loai=bai-lop&id={hv}': 56,   // đo 6
  'QL /ref/nguoi?nhom=giao_vien&studentId={hv}': 70,   // đo 20
  'QT /ref/nguoi?nhom=giao_vien&studentId={hv}': 74,   // đo 24
  'GVCN /ref/nguoi?nhom=giao_vien&studentId={hv}': 73,   // đo 23
  'GVBM /ref/nguoi?nhom=giao_vien&studentId={hv}': 73,   // đo 23
  'GVBM /tutors/chon?paId={paTutor}': 60,   // đo 10
  'QL /cases/{case}': 80,   // đo 30
  'QT /cases/{case}': 78,   // đo 28
  'GVCN /cases/{case}': 80,   // đo 30
  'GVBM /cases/{case}': 80,   // đo 30
  'QL /yeu-cau?studentId={hv}': 80,   // đo 30
  'QT /yeu-cau?studentId={hv}': 80,   // đo 30
  'GVCN /yeu-cau?studentId={hv}': 51,   // đo 1
  'QL /students/{hv}/hanh-trinh': 129,   // đo 79
  'QT /students/{hv}/hanh-trinh': 127,   // đo 77
  'GVCN /students/{hv}/hanh-trinh': 132,   // đo 82
  'GVBM /students/{hv}/hanh-trinh': 132,   // đo 82
  'QL /students/{hv}/lo-trinh': 73,   // đo 23
  'QT /students/{hv}/lo-trinh': 71,   // đo 21
  'GVCN /students/{hv}/lo-trinh': 76,   // đo 26
  'GVBM /students/{hv}/lo-trinh': 76,   // đo 26
  'QL /students/{hv}/lich-su-sua': 54,   // đo 4
  'QT /students/{hv}/lich-su-sua': 52,   // đo 2
  'GVCN /students/{hv}/lich-su-sua': 58,   // đo 8
  'GVBM /students/{hv}/lich-su-sua': 58,   // đo 8
  'GVBM /lich-su?loai=hv&id={hv}': 58,   // đo 8
  'GVBM /lich-su?loai=thi-that&id={loTrinhHv}': 58,   // đo 8
  'QL /lo-trinh/{loTrinhDong}/tong-ket': 64,   // đo 14
  'QT /lo-trinh/{loTrinhDong}/tong-ket': 62,   // đo 12
  'GVCN /lo-trinh/{loTrinhDong}/tong-ket': 67,   // đo 17
  'GVBM /lo-trinh/{loTrinhDong}/tong-ket': 67,   // đo 17
  'QL /cycles/{loTrinhDong}/buoc-tiep': 55,   // đo 5
  'QT /cycles/{loTrinhDong}/buoc-tiep': 53,   // đo 3
  'GVCN /cycles/{loTrinhDong}/buoc-tiep': 58,   // đo 8
  'GVBM /cycles/{loTrinhDong}/buoc-tiep': 58,   // đo 8
  'QL /cycles/{loTrinhDong}': 54,   // đo 4
  'QT /cycles/{loTrinhDong}': 52,   // đo 2
  'GVCN /cycles/{loTrinhDong}': 57,   // đo 7
  'GVBM /cycles/{loTrinhDong}': 57,   // đo 7
  'QT /cycles/{loTrinhThi}/tuan-day': 59,   // đo 9
  'GVCN /cycles/{loTrinhThi}/tuan-day': 62,   // đo 12
  'GVBM /cycles/{loTrinhThi}/tuan-day': 62,   // đo 12
  'QL /classes/{lopKetThuc}/tong-ket': 62,   // đo 12
  'QT /classes/{lopKetThuc}/tong-ket': 62,   // đo 12
  'GVCN /classes/{lopKetThuc}/tong-ket': 62,   // đo 12
  'GVBM /classes/{lopKetThuc}/tong-ket': 62,   // đo 12
  'GVCN_THUONG /classes/{lopKetThuc}/tong-ket': 62,   // đo 12
  'QL /students/{hv}/hanh-trinh?giai-doan=thuong': 129,   // đo 79
  'QT /students/{hv}/hanh-trinh?giai-doan=thuong': 127,   // đo 77
  'GVCN /students/{hv}/hanh-trinh?giai-doan=thuong': 132,   // đo 82
  'GVBM /students/{hv}/hanh-trinh?giai-doan=thuong': 132,   // đo 82
  'QL /students/{hv}/su-kien': 89,   // đo 39
  'QT /students/{hv}/su-kien': 86,   // đo 36
  'GVCN /students/{hv}/su-kien': 92,   // đo 42
  'GVBM /students/{hv}/su-kien': 92,   // đo 42
  'TVV /students/{hv}/su-kien': 89,   // đo 39
  'BPXL /students/{hv}/su-kien': 62,   // đo 12
  'QT /students/{hv}/y-thuc': 101,   // đo 51
  'GVBM /students/{hv}/y-thuc': 103,   // đo 53
  'QL /students/{hv}/y-thuc?pham-vi=tat-ca': 103,   // đo 53
  'QT /students/{hv}/y-thuc?pham-vi=tat-ca': 101,   // đo 51
  'GVCN /students/{hv}/y-thuc?pham-vi=tat-ca': 103,   // đo 53
  'GVBM /students/{hv}/y-thuc?pham-vi=tat-ca': 103,   // đo 53
  'QT /students/{hv}/xoa': 53,   // đo 3
  'QL /students/{hv}/xoa': 55,   // đo 5
  'GVCN /students/{hv}/xoa': 52,   // đo 2
  'QL /students/{hv}/hoc-lai/lop-dich': 167,   // đo 117
  'QT /students/{hv}/hoc-lai/lop-dich': 165,   // đo 115
  'QL /cycles/{loTrinhHv}/buoc-tiep/viec?chon=hoc_tiep': 60, 'TVV /cycles/{loTrinhHv}/buoc-tiep/viec?chon=hoc_tiep': 60, 'GVCN /cycles/{loTrinhHv}/buoc-tiep/viec?chon=hoc_tiep': 56,   // Đợt 40c-2: đo 10 · 10 · 6
  'QL /cycles/{loTrinhHv}/buoc-tiep/viec?chon=ket_thuc': 61, 'TVV /cycles/{loTrinhHv}/buoc-tiep/viec?chon=ket_thuc': 61, 'GVCN /cycles/{loTrinhHv}/buoc-tiep/viec?chon=ket_thuc': 58,   // đo 11 · 11 · 8
  'GVCN /students/{hv}/hoc-lai/lop-dich': 152,   // N499 ②: GVCN chọn được bước tiếp (Lớp khác) — đo 102 (trước: 403)
  'GVBM /students/{hv}/hoc-lai/lop-dich': 51,   // đo 1
  'QL /students/{hv}/trang-thai/xem-truoc?ketThuc=1': 56,   // đo 6
  'QT /students/{hv}/trang-thai/xem-truoc?ketThuc=1': 54,   // đo 4
  'GVCN /students/{hv}/trang-thai/xem-truoc?ketThuc=1': 59,   // đo 9
  'GVBM /students/{hv}/trang-thai/xem-truoc?ketThuc=1': 59,   // đo 9
  'QL /chuyen-lop/lop-dich?studentId={hv}': 163,   // đo 113
  'QT /chuyen-lop/lop-dich?studentId={hv}': 163,   // đo 113
  'GVCN /chuyen-lop/lop-dich?studentId={hv}': 133,   // đo 83
  'GVBM /chuyen-lop/lop-dich?studentId={hv}': 52,   // đo 2
  'QL /students/{hv}/chuyen-lop': 55,   // đo 5
  'QT /students/{hv}/chuyen-lop': 55,   // đo 5
  'GVCN /students/{hv}/chuyen-lop': 52,   // đo 2
  'GVBM /students/{hv}/chuyen-lop': 52,   // đo 2
  'QL /students/{hv}/chuyen-lop?toClassId={lopThuong}': 65,   // đo 15
  'QT /students/{hv}/chuyen-lop?toClassId={lopThuong}': 65,   // đo 15
  'GVCN /students/{hv}/chuyen-lop?toClassId={lopThuong}': 52,   // đo 2
  'GVBM /students/{hv}/chuyen-lop?toClassId={lopThuong}': 52,   // đo 2
  'QL /cases': 387,   // đo 297
  'GVCN /cases': 316,   // đo 243
  'GVBM /cases': 335,   // đo 257
  'GVCN_THUONG /cases': 316,   // đo 243
  'QT /cases': 419,   // đo 322
  'QL /tasks': 154,   // S3 L30 / L31: + người theo dõi việc chính của lệnh seed (viec_theo_doi), đo 147 · VH-1 (seed + 24 việc Vận hành MB, 8 việc con, người theo dõi, nhóm — tocDo.run.ts): đo 93 (main 37) — người theo dõi đọc ở viec_theo_doi (gồm việc Vận hành) → max(đo + 50, ⌈đo × 1,3⌉)
  'GVCN /tasks': 51,   // đo 1
  'GVBM /tasks': 51,   // đo 1
  'GVCN_THUONG /tasks': 51,   // đo 1
  'QT /tasks': 167,   // S3 L30 / L31: đo 160 · VH-1: đo 106 (main 48)
  'QL /ke-hoach-test/lop?branchId={cn}': 312,   // đo 240
  'GVCN /ke-hoach-test/lop?branchId={cn}': 234,   // đo 180
  'GVBM /ke-hoach-test/lop?branchId={cn}': 284,   // đo 218
  'GVCN_THUONG /ke-hoach-test/lop?branchId={cn}': 234,   // đo 180
  'QT /ke-hoach-test/lop?branchId={cn}': 312,   // đo 240
  'QL /ke-hoach-test/ft/{lopFT}': 978,   // đo 752
  'QL /ke-hoach-test/ft?phan={lopFT}': 978,   // N201: lô một lớp = lượt lẻ (đo 726)
  'QT /ke-hoach-test/ft/{lopFT}': 978,   // đo 752
  'GVCN /ke-hoach-test/ft/{lopFT}': 978,   // đo 752
  'GVBM /ke-hoach-test/ft/{lopFT}': 978,   // đo 752
  'GVCN_THUONG /ke-hoach-test/ft/{lopFT}': 978,   // đo 752
  'TVV /ke-hoach-test/ft/{lopFT}': 51,   // đo 1
  'QL /ke-hoach-test/thuong/{lopThuong}': 144,   // đo 94
  'QT /ke-hoach-test/thuong/{lopThuong}': 144,   // đo 94
  'GVCN /ke-hoach-test/thuong/{lopThuong}': 144,   // đo 94
  'GVBM /ke-hoach-test/thuong/{lopThuong}': 144,   // đo 94
  'GVCN_THUONG /ke-hoach-test/thuong/{lopThuong}': 144,   // đo 94
  'TVV /ke-hoach-test/thuong/{lopThuong}': 51,   // đo 1
  'QL /ke-hoach-test/tim?q=minh&branchId={cn}': 92,   // đo 42
  'QT /ke-hoach-test/tim?q=minh&branchId={cn}': 92,   // đo 42
  'GVCN /ke-hoach-test/tim?q=minh&branchId={cn}': 92,   // đo 42
  'QL /ke-hoach-test/ghi-chu/lich-su?classId={lopFT}': 52,   // đo 2
  'QT /ke-hoach-test/ghi-chu/lich-su?classId={lopFT}': 52,   // đo 2
  'GVCN /ke-hoach-test/ghi-chu/lich-su?classId={lopFT}': 51,   // đo 1
  'QL /mgmt-tasks': 144,   // VH-1 (seed + 24 việc Vận hành MB, 8 việc con, người theo dõi, nhóm — tocDo.run.ts): đo 94 (main cùng dữ liệu 42: +48 dòng theo dõi — người tạo tự theo dõi + người theo dõi, +4 nhóm) → max(đo + 50, ⌈đo × 1,3⌉)
  'QT /mgmt-tasks': 172,   // VH-1 (seed + 24 việc Vận hành MB, 8 việc con, người theo dõi, nhóm — tocDo.run.ts): đo 122 (main 68)
  'CX /mgmt-tasks': 172,   // VH-1: CX xem bảng — đo 122
  'GVCN /mgmt-tasks': 51,   // đo 1
  'QL /mgmt-tasks?hang=qua-han': 144,   // VH-1: đo 94 (main 42)
  'QT /mgmt-tasks?hang=qua-han': 172,   // VH-1: đo 122 (main 68)
  'QL /mgmt-tasks/nhom': 55, 'QT /mgmt-tasks/nhom': 55, 'CX /mgmt-tasks/nhom': 55,   // VH-1: hộp Nhóm — đo 5 (1 câu nhóm)
  'QL /viec-lap': 60, 'TVV /viec-lap': 60, 'BPXL /viec-lap': 60, 'QL /viec-lap/{khungLap}': 65, 'BPXL /viec-lap/{khungLap}': 65,   // Đợt 98: một dòng mỗi việc lặp mình tạo
  'QT /mgmt-tasks/nhom?dem=1': 60, 'QL /mgmt-tasks/nhom?dem=1': 60,   // N427: nhóm + một dòng mỗi hạng mục có việc
  'QL /giao-viec/xu_ly/{emXl}': 78, 'QT /giao-viec/xu_ly/{emXl}': 78,   // BAOPH-0 (4.6): đo 28 → đo + 50
  'QL /giao-viec/bao_ph/{viecBaoPh}': 64, 'QT /giao-viec/bao_ph/{viecBaoPh}': 64, 'TVV /giao-viec/bao_ph/{viecBaoPh}': 64,   // Đợt 39d (N494 ①): khung hiện cả người theo dõi việc chính — đo 59
  'QL /attachments?ownerType=violation&ownerId={vp}': 55, 'QT /attachments?ownerType=violation&ownerId={vp}': 53, 'TVV /attachments?ownerType=violation&ownerId={vp}': 55,   // NHẸ HƠN PR-2b: đo 5 · 3 · 5
  'QL /meeting/board': 62,   // đo 12
  'QT /meeting/board': 75,   // đo 25
  'QL /xuat-mt/xem-truoc?tg=dot&dot=mt:1,mt:2,mt:3,mt:4,mt:5,mt:6,mt:7,mt:8': 1313,   // đo 1010
  'QT /xuat-mt/xem-truoc?tg=dot&dot=mt:1,mt:2,mt:3,mt:4,mt:5,mt:6,mt:7,mt:8': 2132,   // đo 1640
  'GVCN /xuat-mt/xem-truoc?tg=dot&dot=mt:1,mt:2,mt:3,mt:4,mt:5,mt:6,mt:7,mt:8': 952,   // đo 732
  'GVCN_THUONG /xuat-mt/xem-truoc?khung=thuong&tg=dot&dot=giua,cuoi': 415,   // đo 319
  'QL /giao-vien/{gv}': 922,   // đo 709
  'GVCN /giao-vien/{gv}': 913,   // đo 702
  'GVBM /giao-vien/{gv}': 53,   // đo 3
  'GVCN_THUONG /giao-vien/{gv}': 913,   // đo 702
  'QT /giao-vien/{gv}': 896,   // đo 689
  'GVCN /giao-vien/{gv}/viec': 827,   // đo 636
  'GVBM /giao-vien/{gv}/viec': 53,   // đo 3
  'GVCN_THUONG /giao-vien/{gv}/viec': 827,   // đo 636
  'QL /giao-vien/{gv}/o?cot=chua-nhap': 654,   // đo 503
  'GVCN /giao-vien/{gv}/o?cot=chua-nhap': 652,   // đo 501
  'GVBM /giao-vien/{gv}/o?cot=chua-nhap': 53,   // đo 3
  'GVCN_THUONG /giao-vien/{gv}/o?cot=chua-nhap': 652,   // đo 501
  'QT /giao-vien/{gv}/o?cot=chua-nhap': 653,   // đo 502
  'QL /giao-vien/{gv}/o?cot=case-mo': 579,   // đo 445
  'GVCN /giao-vien/{gv}/o?cot=case-mo': 576,   // đo 443
  'GVBM /giao-vien/{gv}/o?cot=case-mo': 53,   // đo 3
  'GVCN_THUONG /giao-vien/{gv}/o?cot=case-mo': 576,   // đo 443
  'QT /giao-vien/{gv}/o?cot=case-mo': 544,   // đo 418
  'QL /giao-vien/{gv}/o?cot=viec&nhom=case-hoc-thuat&qh=1': 839,   // đo 645
  'GVCN /giao-vien/{gv}/o?cot=viec&nhom=case-hoc-thuat&qh=1': 827,   // đo 636
  'GVBM /giao-vien/{gv}/o?cot=viec&nhom=case-hoc-thuat&qh=1': 53,   // đo 3
  'GVCN_THUONG /giao-vien/{gv}/o?cot=viec&nhom=case-hoc-thuat&qh=1': 827,   // đo 636
  'QT /giao-vien/{gv}/o?cot=viec&nhom=case-hoc-thuat&qh=1': 838,   // đo 644
  'QL /giao-vien?cn={cn}&ct=ft': 1211,   // đo 931
  'QT /giao-vien?cn={cn}&ct=ft': 1143,   // đo 879
  'GVCN /giao-vien?cn={cn}&ct=ft': 51,   // đo 1
  'QL /giao-vien?cn={cn}&ct=thuong': 1139,   // đo 876
  'QT /giao-vien?cn={cn}&ct=thuong': 1072,   // đo 824
  'GVCN /giao-vien?cn={cn}&ct=thuong': 51,   // đo 1
  'QL /phan-tich/hieu-qua-pa?gv={gv}&tu=2026-08-31&den=2026-09-14': 166,   // đo 116
  'QT /phan-tich/hieu-qua-pa?gv={gv}&tu=2026-08-31&den=2026-09-14': 215,   // đo 165
  'QL /phan-tich/tong-hop?ct=ft': 819,   // đo 630
  'QT /phan-tich/tong-hop?ct=ft': 1296,   // N426: 1012 + 284 dòng thêm (đo 771 → 1055, một câu đọc MT liền trước)
  'QL /phan-tich/tong-hop?ct=thuong&theo=dot': 658,   // đo 506
  'QT /phan-tich/tong-hop?ct=thuong&theo=dot': 879,   // đo 676
  'GVCN /phan-tich/giao-vien?cn={cn}&ct=ft': 51,   // đo 1
  'QT /phan-tich/giao-vien?cn={cn}&ct=ft&v2=1': 916,   // đo 704
  'QL /phan-tich/giao-vien?cn={cn}&ct=thuong&v2=1': 1048,   // đo 806
  'QT /phan-tich/giao-vien/o?ct=ft&gv=0&cot=cham-diem': 357,   // đo 274
  'QL /phan-tich/giao-vien/danh-sach?cn={cn}&ct=ft': 444,   // đo 341
  'QT /phan-tich/giao-vien/danh-sach?cn={cn}&ct=ft': 444,   // đo 341
  'GVBM /phan-tich/giao-vien/danh-sach?cn={cn}&ct=ft': 51,   // đo 1
  'QT /phan-tich/giao-vien/danh-sach?ct=ft': 504,   // đo 387
  'GVCN /tong-quan/v5?ct=ft&baoCao=chi-nhanh&kieu=tuan&tu=2026-08-31&den=2026-09-27': 51,   // đo 1
  'QT /tong-quan/v5?ct=thuong&baoCao=chi-nhanh&kieu=tuan&tu=2026-08-31&den=2026-09-27': 1289,   // đo 991
  'QT /tong-quan/v5?ct=ft&baoCao=chi-nhanh&branchId={cn}&kieu=tuan&tu=2026-08-31&den=2026-09-27': 1596,   // đo 1227
  'QL /tong-quan/chi-nhanh-v2/o?ct=ft&o=vao&kieu=tuan&tu=2026-08-31&den=2026-09-27': 72,   // đo 22
  'QT /tong-quan/chi-nhanh-v2/o?ct=ft&o=vao&kieu=tuan&tu=2026-08-31&den=2026-09-27': 75,   // đo 25
  'QL /tong-quan/chi-nhanh-v2/o?ct=ft&o=chua-co-kq': 51,   // đo 1
  'QT /tong-quan/chi-nhanh-v2/o?ct=ft&o=chua-co-kq': 67,   // đo 17
  'QL /tong-quan/chi-nhanh-v2/o?ct=thuong&o=ck-dat&khoa=tong&kieu=tuan&tu=2026-08-31&den=2026-09-27': 661,   // đo 508
  'QT /tong-quan/chi-nhanh-v2/o?ct=thuong&o=ck-dat&khoa=tong&kieu=tuan&tu=2026-08-31&den=2026-09-27': 805,   // đo 619
  'QL /phan-tich/bao-cao/o?ct=ft&o=tien-bo:tat-ca&kieu=tuan&tu=2026-08-31&den=2026-09-27': 1511,   // đo 1162
  'QT /phan-tich/bao-cao/o?ct=ft&o=tien-bo:tat-ca&kieu=tuan&tu=2026-08-31&den=2026-09-27': 1961,   // đo 1508
  'QL /phan-tich/thi-that/o?o=tong:co-target&kieu=tuan&tu=2026-07-06&den=2026-09-20': 62,   // đo 12
  'QT /phan-tich/thi-that/o?o=tong:co-target&kieu=tuan&tu=2026-07-06&den=2026-09-20': 62,   // đo 12
  'QL /phan-tich/tong-hop/o?ct=thuong&theo=lop&khoa=tong&cot=dat-test&kieu=tuan&tu=2026-08-31&den=2026-09-27': 644,   // đo 495
  'QT /phan-tich/tong-hop/o?ct=thuong&theo=lop&khoa=tong&cot=dat-test&kieu=tuan&tu=2026-08-31&den=2026-09-27': 814,   // đo 626
  'QL /phan-tich/ket-qua-thi?loai=mock&xep=sos&kieu=tuan&tu=2026-07-06&den=2026-09-20': 1394,   // đo 1072
  'QT /phan-tich/ket-qua-thi?loai=mock&xep=sos&kieu=tuan&tu=2026-07-06&den=2026-09-20': 1716,   // đo 1320
  'GVCN /phan-tich/ket-qua-thi?loai=mock&xep=sos&kieu=tuan&tu=2026-07-06&den=2026-09-20': 51,   // đo 1
  'QL /phan-tich/ket-qua-thi?loai=thi-that&kieu=tuan&tu=2026-07-06&den=2026-09-20': 62,   // đo 12
  'QT /phan-tich/ket-qua-thi?loai=thi-that&kieu=tuan&tu=2026-07-06&den=2026-09-20': 62,   // đo 12
  'GVCN /phan-tich/thi-that?kieu=tuan&tu=2026-07-06&den=2026-09-20': 51,   // đo 1
  'QL /phan-tich/thi-that/o?o=kn:w:fail&kieu=tuan&tu=2026-07-06&den=2026-09-20': 62,   // đo 12
  'QT /phan-tich/thi-that/o?o=kn:w:fail&kieu=tuan&tu=2026-07-06&den=2026-09-20': 62,   // đo 12
  'QL /phan-tich/thi-that/o?o=sap-thi&kieu=tuan&tu=2026-07-06&den=2026-09-20': 51,   // đo 1
  'QT /phan-tich/thi-that/o?o=sap-thi&kieu=tuan&tu=2026-07-06&den=2026-09-20': 51,   // đo 1
  'TVV /phan-tich/thi-that/o?o=sap-thi&kieu=tuan&tu=2026-07-06&den=2026-09-20': 51,   // đo 1
  'CX /phan-tich/thi-that/o?o=sap-thi&kieu=tuan&tu=2026-07-06&den=2026-09-20': 51,   // đo 1
  'TVV /phan-tich/thi-that/o?o=gv:{gv}:w1:hv&kieu=tuan&tu=2026-07-06&den=2026-09-20': 51,   // đo 1
  'QL /phan-tich/giao-vien/o?cn={cn}&ct=ft&gv={gv}&cot=ghi-pa': 458,   // đo 352
  'QT /phan-tich/giao-vien/o?cn={cn}&ct=ft&gv={gv}&cot=ghi-pa': 390,   // đo 300
  'GVBM /giao-vien/{gv}/chi-so/o?cot=tien-bo&tu=2026-06-22&den=2026-09-14': 53,   // đo 3
  'QL /phan-tich/ket-qua-thi/o?loai=mock&o=dat&kieu=tuan&tu=2026-07-06&den=2026-09-20': 766,   // đo 589
  'QT /phan-tich/ket-qua-thi/o?loai=mock&o=dat&kieu=tuan&tu=2026-07-06&den=2026-09-20': 1099,   // đo 845
  'QL /phan-tich/ket-qua-thi/o?loai=thi-that&o=luot&kieu=tuan&tu=2026-07-06&den=2026-09-20': 62,   // đo 12
  'QT /phan-tich/ket-qua-thi/o?loai=thi-that&o=luot&kieu=tuan&tu=2026-07-06&den=2026-09-20': 62,   // đo 12
  'QL /phan-tich/hieu-qua-pa/o?dong=tong&cot=pa': 210,   // đo 160
  'QT /phan-tich/hieu-qua-pa/o?dong=tong&cot=pa': 307,   // đo 236
  'QL /phan-tich/y-thuc/o?dong=tong&cot=lop': 605,   // đo 465
  'QT /phan-tich/y-thuc/o?dong=tong&cot=lop': 903,   // đo 694
  'GVBM /giao-vien/{gv}/chi-so': 53,   // đo 3
  'GVBM /giao-vien/{gv}/chi-so?tu=2026-03-02&den=2026-09-14': 53,   // đo 3
  'QL /giao-vien/{gv}/chi-so/o?cot=cham-diem': 388,   // đo 298
  'GVCN /giao-vien/{gv}/chi-so/o?cot=cham-diem': 400,   // đo 307
  'GVBM /giao-vien/{gv}/chi-so/o?cot=cham-diem': 53,   // đo 3
  'GVCN_THUONG /giao-vien/{gv}/chi-so/o?cot=cham-diem': 400,   // đo 307
  'QT /giao-vien/{gv}/chi-so/o?cot=cham-diem': 401,   // đo 308
  'QL /giao-vien/{gv}/chi-so/o?cot=ket-qua&tu=2026-03-02&den=2026-09-14': 1469,   // đo 1130
  'GVCN /giao-vien/{gv}/chi-so/o?cot=ket-qua&tu=2026-03-02&den=2026-09-14': 1467,   // đo 1128
  'GVBM /giao-vien/{gv}/chi-so/o?cot=ket-qua&tu=2026-03-02&den=2026-09-14': 53,   // đo 3
  'GVCN_THUONG /giao-vien/{gv}/chi-so/o?cot=ket-qua&tu=2026-03-02&den=2026-09-14': 1467,   // đo 1128
  'QT /giao-vien/{gv}/chi-so/o?cot=ket-qua&tu=2026-03-02&den=2026-09-14': 1468,   // đo 1129
  'GVCN /phan-tich/bao-cao/o?ct=ft&o=dat-mt': 51,   // đo 1
  'GVCN /phan-tich/bao-cao/o?ct=ft&o=thi-thang-nay': 51,   // đo 1
  'QL /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=kq-mt:mt2:dat': 907,   // đo 697
  'QT /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=kq-mt:mt2:dat': 1641,   // đo 1262
  'GVCN /phan-tich/bao-cao/o?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20&o=kq-mt:mt2:dat': 51,   // đo 1
  'GVCN /phan-tich/bao-cao/ket-qua-mt?ct=ft&kieu=tuan&tu=2026-03-02&den=2026-09-20': 51,   // đo 1
  'QT /admin/nhat-ky': 53,   // đo 3
  'QL /admin/nhat-ky': 51,   // đo 1
  'QT /admin/nhat-ky?muc=chi-nhanh': 51,   // đo 1
  'QL /admin/nhat-ky?muc=chi-nhanh': 51,   // đo 1
  'QT /admin/don-vi': 57,   // đo 7
  'QL /admin/don-vi': 57,   // đo 7
  'QT /admin/nhat-ky?muc=chi-nhanh&gioi-han=8': 51,   // đo 1
  'QL /admin/nhat-ky?muc=chi-nhanh&gioi-han=8': 51,   // đo 1
  'QT /admin/cau-hinh/han': 51,   // đo 1
  'QL /admin/cau-hinh/han': 51,   // đo 1
  'QT /admin/nhat-ky?muc=han&gioi-han=8': 51,   // đo 1
  'QL /admin/nhat-ky?muc=han&gioi-han=8': 51,   // đo 1
  'QT /admin/nhat-ky?muc=hang-muc&gioi-han=8': 51, 'QL /admin/nhat-ky?muc=hang-muc&gioi-han=8': 51,   // N427: đo 1
  'QT /admin/cau-hinh/ky-vong-ft': 51,   // đo 1
  'QL /admin/cau-hinh/ky-vong-ft': 51,   // đo 1
  'QT /admin/cau-hinh/nguong-thuong': 51,   // đo 1
  'QL /admin/cau-hinh/nguong-thuong': 51,   // đo 1
  'QT /admin/nhat-ky?muc=band&gioi-han=8': 51,   // đo 1
  'QL /admin/nhat-ky?muc=band&gioi-han=8': 51,   // đo 1
  'QL /ref/period-window': 63,   // đo 13
  'QT /ref/period-window': 63,   // đo 13
  'GVCN /ref/period-window': 63,   // đo 13
  'QL /ref/users': 66,   // đo 16
  'QT /ref/users': 84,   // đo 34
  'QL /ref/teachers': 62,   // đo 12
  'QT /ref/teachers': 72,   // đo 22
  'QL /ref/teachers?branchId={cn}': 62,   // đo 12
  'QT /ref/teachers?branchId={cn}': 62,   // đo 12
  'QL /ref/programmes': 51,   // đo 1
  'QT /ref/programmes': 51,   // đo 1
  'GVCN /ref/programmes': 51,   // đo 1
  'QL /ref/routes': 54,   // đo 4
  'QT /ref/routes': 54,   // đo 4
  'QL /ref/bang-quy-doi': 51,   // đo 1
  'QT /ref/bang-quy-doi': 51,   // đo 1
  'GVCN /ref/bang-quy-doi': 51,   // đo 1
  'QL /tim/giao-vien?q=ng': 61,   // đo 11
  'QT /tim/giao-vien?q=ng': 67,   // đo 17
  'GVCN /tim/giao-vien?q=ng': 51,   // đo 1
  'QL /auth/branches': 56,   // đo 6
  'QT /auth/branches': 56,   // đo 6
  'GVCN /auth/branches': 56,   // đo 6
  'QL /me/profile': 52,   // đo 2
  'GVCN /me/profile': 54,   // đo 4
  'QL /attempts?studentId={hv}': 137,   // đo 87
  'QT /attempts?studentId={hv}': 137,   // đo 87
  'GVCN /attempts?studentId={hv}': 137,   // đo 87
  'GVBM /attempts?studentId={hv}': 137,   // đo 87
  'QL /attempts/{luotHv}': 89,   // đo 39
  'QT /attempts/{luotHv}': 84,   // đo 34
  'GVCN /attempts/{luotHv}': 89,   // đo 39
  'GVBM /attempts/{luotHv}': 89,   // đo 39
  'QL /attempts/{luotHv}/tuan-thi/listening': 63,   // đo 13
  'QT /attempts/{luotHv}/tuan-thi/listening': 60,   // đo 10
  'GVCN /attempts/{luotHv}/tuan-thi/listening': 63,   // đo 13
  'QL /students/{hv}/violations': 91,   // đo 41
  'QT /students/{hv}/violations': 89,   // đo 39
  'GVCN /students/{hv}/violations': 91,   // đo 41
  'GVBM /students/{hv}/violations': 91,   // đo 41
  'QL /violations/similar?studentId={hv}&category=homework': 56,   // đo 6
  'QT /violations/similar?studentId={hv}&category=homework': 54,   // đo 4
  'GVCN /violations/similar?studentId={hv}&category=homework': 56,   // đo 6
  'GVBM /violations/similar?studentId={hv}&category=homework': 56,   // đo 6
  'QL /students/{hv}/cycles': 56,   // đo 6
  'QT /students/{hv}/cycles': 54,   // đo 4
  'GVCN /students/{hv}/cycles': 59,   // đo 9
  'QL /cycles/{loTrinhHv}/han-sau-thi': 55,   // đo 5
  'QT /cycles/{loTrinhHv}/han-sau-thi': 53,   // đo 3
  'GVCN /cycles/{loTrinhHv}/han-sau-thi': 58,   // đo 8
  'GVBM /cycles/{loTrinhHv}/han-sau-thi': 58,   // đo 8
  'QL /students/{hv}/case-topics': 66,   // đo 16
  'QT /students/{hv}/case-topics': 64,   // đo 14
  'GVCN /students/{hv}/case-topics': 66,   // đo 16
  'GVBM /students/{hv}/case-topics': 66,   // đo 16
  'QL /classes/{lopFT}/issue-board/needs-evaluation?category=academic': 99,   // đo 49
  'QT /classes/{lopFT}/issue-board/needs-evaluation?category=academic': 99,   // đo 49
  'QT /classes/{lopChuaGhi}/phan-tich-lop/needs-evaluation': 99,   // 39c
  'GVCN /classes/{lopFT}/issue-board/needs-evaluation?category=academic': 99,   // đo 49
  'QL /regular/classes/{lopThuong}/sheet': 171,   // đo 121
  'QT /regular/classes/{lopThuong}/sheet': 169,   // đo 119
  'GVCN_THUONG /regular/classes/{lopThuong}/sheet': 169,   // đo 119
  'QT /admin/permissions/matrix': 240,   // đo 160 · VAI-0: đo 228 (+2 vai GĐCN · Lead TVV = +47 dòng quyền vai)
  'QT /admin/routes': 67,   // đo 17
  'QT /admin/programmes': 100,   // đo 50
  'QT /admin/programmes/xem-truoc-nguong?code=FOU&nguongDat=95&apCho=chay': 756,   // đo 706
  'QT /admin/chi-nhanh': 56,   // đo 6
  'QT /admin/bang-quy-doi': 51,   // đo 1
  /* TD-QUET (17/11, đề xuất 2): hồ sơ lớp một GET — max(đo + 50, ⌈đo × 1,3⌉). */
  /* TD-QUET (17/11): `kem=sos-dem` — max(đo + 50, ⌈đo × 1,3⌉). */
  'QL /hoc-vien-lop?kem=sos-dem': 3771,   // đo 2906
  'GVCN /hoc-vien-lop?kem=sos-dem': 2774,   // đo 2139
  'GVBM /hoc-vien-lop?kem=sos-dem': 3202,   // đo 2468
  'GVCN_THUONG /hoc-vien-lop?kem=sos-dem': 2774,   // đo 2139
  'QT /hoc-vien-lop?kem=sos-dem': 3718,   // đo 2865
  'TVV /hoc-vien-lop?kem=sos-dem': 3117,   // đo 274 · B2-14: TVV MB 49 em đo 2403 (trần cũ 357, TVV Cẩm Phả 4 em)
  'CX /hoc-vien-lop?kem=sos-dem': 5138,   // đo 3957
  'ADMIN /hoc-vien-lop?kem=sos-dem': 3399,   // đo 2620
  'BPXL /hoc-vien-lop?kem=sos-dem': 3399,   // N539 ⑮: như Admin
};

/** AU-2111 P1-01: TVV mở MỘT việc Vận hành được giao (`GET /mgmt-tasks/:id`, cổng khu Công việc + chi tiết) — đo trên seed có dữ liệu (tocDo.run.ts). */
/** PR-49 ②: link việc của NGƯỜI KHÁC không có trong Đã hoàn thành / việc giao (`/my-work/mo` nhánh cuối) — dòng gộp `gop:` dựng lại Công việc cả phạm vi người xem; việc đã xong dựng Đã hoàn thành của người làm. Chỉ khi mở link. */
export const TRAN_MO_NGUOI_KHAC = { gop: 134, xong: 60 };   // đo 17/12 (seed): Head mở dòng gộp đang mở có người giữ 126 câu (~35 tra sẵn có + tra Đã hoàn thành của người giữ ~26 + Công việc cả phạm vi ~65, như mở "Tất cả") · QT mở việc đã xong của người khác 52 → đo + 8
export const TRAN_VH_DUOC_GIAO = { cau: 21, dong: 59 };
/**
 * TUYEN-1 (PTA rà #2261): người GIỮ việc Trao đổi với PH (TVV — vai không có khu Công việc) tạo VIỆC CON (`POST /mgmt-tasks` có `chaLoai`, cổng + `docViec` việc cha) và mở
 * việc con (`GET /mgmt-tasks/:id`, quyền qua `giuViecCha` nhớ theo request). Đo ở tocDo.run.ts — câu đo + 6, dòng max(đo + 50, ⌈đo × 1,3⌉).
 */
/** TUYEN-2 (PTA chốt): GET /y-thuc/bao-ph-lo — bảng Trao đổi với PH nhiều em (chuỗi chấm + Máy điền sẵn theo lô, gọi khi mở panel). Đo ở tocDo.run.ts. */
export const TRAN_BAO_PH_LO = { cau: 26, dong: 190 };   // N219 A5: đo 23 câu · 170 dòng (6 việc = 5 Phối hợp SOS + 1 Kết quả Final — Q7: Progress chờ Báo cáo PH nên mẫu bớt việc Progress); main cùng phép đo 20 câu · 145 dòng (4 SOS + 2 Progress) — câu thêm theo LOẠI nguồn, không theo số HV → câu đo + 3, dòng ≈ đo × 1,1 · N223: 24 câu 176 dòng (+1 câu cố định: nội dung các em theo lô)
/** C2: cùng đường, lô MỌI nguồn (vi phạm · tình hình · Phối hợp · Chuyển lớp): câu không theo số em (tocDo.run.ts đo cả N+1). */
export const TRAN_BAO_PH_LO_MOI_NGUON = { cau: 31, dong: 180 };   // Đợt 2 (PR-87 / PR-90), N298: 30 → 31 — nội dung đang chờ GV sửa của mọi em trong lô, một câu cố định; đo 31 câu · 150 dòng · PR-79 (N284): +1 câu cố định cả lô — việc con giao tay của tuyến (`themViecCon`) · đo 27 câu · 145 dòng (6 em trộn vi phạm / Phối hợp / Chuyển lớp)
/** LPB-2b: cùng đường, việc nguồn Chuyển lớp (trần tạm — đo xong ghi lại bên dưới). */
export const TRAN_BAO_PH_LO_CL = { cau: 30, dong: 200 };
/** Rà #2273 P2-2: Head / Quản trị — lọc theo danh sách Trao đổi với PH "Tất cả" trong phạm vi (dòng theo số việc mở của chi nhánh). Đo 27/11: QL 6 em 19 câu · 205 dòng. */
export const TRAN_BAO_PH_LO_QL = { cau: 25, dong: 400 };   // đo 27/11: 1 em 15 câu · 30 dòng · 6 em 17 câu · 115 dòng → câu đo + 6, dòng max(đo + 50, ⌈đo × 1,3⌉)
/** KHAN (N84): bật / tắt Khẩn cấp việc giao tay (`POST /giao-viec/:loai/:id/khan`, đường mới — kiểm quyền, ghi, lịch sử, tin, trả chi tiết). Đo 30/11: bật 24 · tắt 23 câu → câu đo + 6. */
/** N125 (PR-A tuyến quá hạn): GVCN Thu hồi áp ngay (`POST /discipline-measures/:id/thu-hoi`) · Hoàn tác 60 giây (`…/thu-hoi/hoan-tac`) — đo → trần ở prTuyenQuaHan TQH-7. */
export const TRAN_THU_HOI = { thuHoi: 61, hoanTac: 53 };   // Đợt 49a (N503): đo 59 · 51 (đo + 2) — TVV nhận tin khi lần xử lý bị thu hồi (+4 câu cố định), Hoàn tác gỡ tin (+1). Gộp PR-E + PR-90 (21/12): đo 56 · 50 (đo + 2) — câu cố định, không theo số HV: PR-E (N300) trả lần có danh sách nhắc nhở thêm được (`themDuoc`, +1 câu hoàn tác); PR-90 (N301) đồng bộ nhắc nhở → việc TVV + gỡ tin "vi phạm cho TVV" (+4 thu hồi, +3 hoàn tác) · đo 02/12: thu hồi 47 câu (cùng đường Head thu hồi thẳng sẵn có) · Hoàn tác 38 → đo + 6 · PR-79 (N295 ㉑): lần lưu đổi trạng thái việc con SOS +2 câu đọc theo chỉ mục (mốc + lượt vừa tự xong, `xetTuXongSos`) → 46
/** N159: GVCN Sửa cả lần xử lý (`PUT /discipline-measures/:id/lan`, + Báo PH bổ sung) · Hoàn tác (`…/lan/hoan-tac`) · TVV ghi Trao đổi với PH (`POST /y-thuc/bao-ph/ghi`, kiểm mốc `xuLyLuc`) — đo ở prN159 N159-7. */
export const TRAN_SUA_LAN = { sua: 78 /* Đợt 55c (N524): +1 đọc "hôm nay" cho câu Mô tả trong tin, nhớ theo request */, hoanTac: 67 /* Đợt 49a (N503): +4 câu cố định, vi phạm người khác ghi về chờ thì GVCN có tin lại */, ghiBaoPh: 37 /* Đợt 39d: 33 → 37, người theo dõi mặc định + của việc chính nhận "Có kết quả" · N326: + giờ của hạn, một câu đọc cả bảng nhỏ */, doiBac: 51, duyetDoiBac: 86 };   // Đợt 13 (N367): đo 77 · 63 — +3 câu cố định, lần trả về kèm người nhận việc "Báo lại PH" cho hộp Thu hồi (`seGiaoBaoLai`, chỉ khi PH đã báo), không theo số HV · Gộp PR-90 vào PR-E (21/12): đo 74 · 59 · 32 · 45 · 84 — +câu cố định của PR-90, không theo số HV / số vi phạm: đồng bộ nhắc nhở → việc TVV (N301, đọc nhắc nhở của em + chi nhánh + demo_config), gỡ tin "vi phạm cho TVV" (1 DELETE), TVV ghi đọc nhãn việc + tin của em (+2); Head duyệt đọc lại trạng thái em sau đồng bộ (+3) → hoanTac đo + 2, ghiBaoPh = đo, duyetDoiBac đo + 2 · PR-79 (N295 ㉑): TVV ghi 28 → 30, đổi trạng thái việc con +2 câu đọc theo khoá (mốc trước ghi + lượt SOS vừa tự xong, `xetTuXongSos`) · PR-78 (N282): Head duyệt đổi bậc sang Meeting sinh phần Meeting (Xếp lịch họp + Kết quả meeting + theo dõi CX) — đo 76 → 82 (đường ghi, ít gặp) · PR-75 (N279 ①): duyệt đổi bậc sinh việc báo PH MỚI → một tin chuông TVV (+1 câu ghi) 68 → 69 · PR-70 (N278 ②): Head duyệt đổi bậc = xong ngay, tin "Để biết" qua `baoSauDuyetDeXuat` (+1 câu đọc lần xử lý) 67 → 68 · N278 ③ TVV ghi trả chi tiết có Mô tả GVCN (`moTaBaoPh`, +1 câu theo khoá chính) 27 → 28 · đo 08/12 (sau x4): sửa lần 68 câu (Báo PH bổ sung + ảnh chụp Hoàn tác ~19 + trả chi tiết lần ~15 + rút đề xuất đổi bậc ~6) · Hoàn tác 49 · TVV ghi 21 (mốc đọc trong câu sẵn có) · đổi bậc gửi Head 45 · Head duyệt đổi bậc 61 → đo + 6
/** N153 ③: Xoá việc Bàn giao (`DELETE /giao-viec/ban_giao/:lop`) · khôi phục (`POST /thung-rac/:id/khoi-phuc`) — đo trong prChuyenLopSuaSai CLSS-N153 ③. */
export const TRAN_XOA_BAN_GIAO = { xoa: 11, khoiPhuc: 17, xoaMon: 30 };   // đo 08/12: xoá 5 · khôi phục 11 câu → đo + 6 · N189 (10/12) xoá Bàn giao môn một em một môn: 24 câu (tính lại việc `viecBanGiao` ~8 + chụp + bỏ môn) → đo + 6
export const TRAN_KHAN = { bat: { cau: 30 }, tat: { cau: 29 } };
/** PR-11 (ghi đồng thời, so-và-đổi): lưu một ô Báo cáo PH có `suaLuc` · Sửa cả lớp một em có `cu` · xem trước có ô xung đột (+1 câu tên người sửa) · Khai bậc lô một em có `luc` — đo ở prRaPr11 PR11-4. */
export const TRAN_GHI_DONG_THOI = { baoCaoPh: { cau: 17, dong: 131 }, suaCaLop: { cau: 17, dong: 95 }, xemTruocXungDot: { cau: 12, dong: 93 }, capBacLo: { cau: 16, dong: 111 } };   // đo 15/12: 11·81 · 11·45 · 6·43 · 10·61 (bằng đường không mốc — so trên bản đã đọc) → câu đo + 6, dòng max(đo + 50, ⌈đo × 1,3⌉)
/** KC-1b (N127): bật / tắt Khẩn việc THEO LUẬT (`POST /viec-khan`, khoá dòng) — kiểm việc bằng hàm danh sách thu hẹp theo nhóm (`nhom`). Trần = đo + 6 (ghi số đo ở tocDo.run KC1B). */
export const TRAN_KHAN_DONG = { bat: { cau: 39 }, tat: { cau: 37 } };   // đo 02/12 (QT, việc chấm): bật 33 · tắt 31 câu → đo + 6 (không `nhom` = 1306 câu → nay 400)
/** Đợt 23 (N397): trang đang mở báo việc còn không quá 1 giờ (`POST /notifications/sap-gio`) — số câu không theo số việc. Đo ở tocDo.run SG1. */
export const TRAN_SAP_GIO = { cau: 25 };   // đo 24/12 (GVCN, Vận hành): lượt đầu 19 (bộ nhớ nguội) · 20 việc 12 · báo lại 11 câu → đo + 6
/**
 * CV-M2a: GET khối panel việc giao (+ Hoàn thành, Kết quả — cùng câu mô tả) · khối việc con SOS (+ Mô tả việc chính, `chaCuaLuot` khi mở) · PUT …/chu Kết quả (trả phần
 * vừa đổi, không đọc lại khối) · POST …/hoan-thanh (đọc việc + chữ Kết quả, gọi đường của luồng, trả khối). Đo trong prCvM2 CVM2-7 (Admin, Trao đổi với PH MB):
 * 18 · 16 · 21 · 46 · 43 câu. CV-M2b (PTA rà #2427): nút trạng thái trả PHẦN ĐỔI + luồng không dựng lại màn (`traVe: false`) → Hoàn thành 46 → 22 · mở lại 43 → 18.
 * Trần max(đo + 10, ⌈đo × 1,3⌉).
 */
/** XM-2 N142 (rà PTA 5): đường đổi người + chốt (b) `chotTruocDoiNguoi` (đo trong prV34DaXong). */
export const TRAN_DOI_NGUOI = { chot: 23, doiChuCase: 33, giaoChuCase: 34, doiTvv: 39 };   // Đợt 71k: đổi TVV 38 → 39, thêm 1 câu gỡ tin "cần gán TVV" không còn đúng (`goTinVeBaoPh`) · 62i (N543): đổi TVV 37 → 38, thêm 1 câu tra hẹn chưa tới tuần của HV (`xetLaiHen`), việc và tin sang TVV mới · Đợt 23 (N397): đổi TVV 36 → 37, thêm 1 câu ghi tin "HV mới về bạn" cho TVV mới · đo 08/12: chốt (b) 17 câu (`viecXongCn` một chi nhánh + tìm chi nhánh + ghi) · đổi chủ Case 27 (trước 10) · nhận Case 28 (trước 11) · đổi TVV 30 (trước 13) → đo + 6
export const TRAN_HOAN_THANH = { xem: 28, xemSos: 26, chu: 31, xong: 38, moLai: 46, chuRieng: 22 };   // Đợt 79a: mở lại 34 → 46, đọc trước và sau các dòng lần mở lại đổi rồi lưu bản chụp (6 bảng, theo khoá, gửi chung lượt: số lượt không tăng) để Hoàn tác trả đúng ngày, người, kết quả · Đợt 39d: xong 32 → 38, đọc người theo dõi mặc định + của việc chính để báo "Có kết quả" · Đợt 2 (PR-87 N279 ④): mở lại 30 → 34, rút việc khỏi tin "TVV đã báo PH vi phạm" chưa đọc (`rutTinVp`: 1 câu đọc tin + mỗi tin 3 câu — nhãn, tên HV, sửa / xoá; số tin = số người nhận của HV, không theo số việc) · PR-79 (N295 ㉑): mở lại 29 → 30, +1 câu gỡ tin Xong của việc chính SOS (`goTinTuXongSos`) · PR-25 N179 ①: Mở lại Trao đổi với PH nguồn Phối hợp SOS +1 câu đọc thẻ đề nghị bỏ (trả hạn tạm — `traHanKhiMoLai`, theo khoá) → đo 29   // S8 PR 2: + 1 câu đọc chữ chuông gộp đang có (`baoSuaXong` giữ đủ việc đã làm) → 28   // chủ SP 09/12: bỏ hoàn thành đo 27 câu (main 23: + chuông người theo dõi — 3 câu đọc người nhận + 1 câu ghi lô; hạn trả lại chỉ khi vừa dời) → trần = đo   // CV-M2b chuRieng: Kết quả việc chính SOS · việc tay (`PUT /giao-viec/sos|van_hanh/:id/chu`) đo 12 · 5 câu → đo + 10
/**
 * CHA-CON (chủ SP 30/11): TVV phụ trách chia việc cháu (`POST /mgmt-tasks` parentTaskId, qua cổng) · mở việc cháu (quyền theo cây con một câu, hạng mục theo
 * việc gốc cùng câu đọc việc cha) · hoàn thành cha còn con mở (không hỏi, không ghi gì ở con). Đo 30/11: 32 · 20 câu 11 dòng · 27 → câu đo + 6, dòng max(đo + 50, ⌈đo × 1,3⌉).
 */
export const TRAN_CHA_CON = { tao: { cau: 38 }, mo: { cau: 26, dong: 61 }, xong: { cau: 33 } };
/**
 * N226 (L-VT1 · tạo gộp): TVV giao việc tay gốc + 3 việc con trong MỘT lần gửi (`POST /mgmt-tasks` có `viecCon`, qua cổng) · đọc Loại việc (`GET /mgmt-tasks/nhom`,
 * một câu theo vai). Đo 14/12: tạo gộp 59 câu (trước: 4 request ≈ 4 × 32 câu của CHA-CON) · Loại việc 3 câu 5 dòng → câu đo + 6, dòng max(đo + 50, ⌈đo × 1,3⌉).
 * Rà #2947 C6 (đo lại 14/12): 45 câu — việc con dùng lại dòng việc chính, người nhận cả lô một câu, mã kế không câu MAX; còn mỗi việc con 5 câu (mã · ghi · nhật ký ·
 * theo dõi 2) + 14 câu trả chi tiết việc vừa tạo + phiên đăng nhập. Trần 45 + 5.
 */
export const TRAN_N226 = { tao: { cau: 50 }, nhom: { cau: 9, dong: 55 } };
/** N639 (Đợt 97): mở nháp Nhân bản (`GET /mgmt-tasks/:id/nhan-ban`) — số câu không theo số việc con — và giao lại nháp 3 việc con, mỗi việc một tệp.
 * Đo 02/01: mở nháp 11 câu (1 và 20 việc con bằng nhau; 13 · 70 dòng) · giao 67 câu → câu đo + 6, dòng max(đo + 50, ⌈đo × 1,3⌉). */
export const TRAN_NHAN_BAN = { mo: { cau: 17, dong: 120 }, giao: { cau: 73 } };
export const TRAN_VIEC_CON = { tao: { cau: 45 }, mo: { cau: 30, dong: 67 } };   // Đợt 39d (N494 ①): tạo 43 câu, mở 28 câu, + người theo dõi của việc chính (khung trả về, chuông mở việc chính) · đo 26/11: tạo 35 câu (đường tạo việc Vận hành sẵn có + một `docViec` việc cha) · mở 21 câu · 17 dòng (việc Vận hành được giao 15 · 9: + `giuViecCha` đọc việc cha một lần / request)   // đo 15 câu · 9 dòng (QT cùng việc 13 · 7: cổng +2 câu, +2 dòng) → câu đo + 6, dòng max(đo + 50, ⌈đo × 1,3⌉)

/**
 * NHẸ HƠN PR-6: GET /students/:id/phoi-hop-sos có MỘT Meeting CX đã xác nhận (GVCN, em mới MB FT 101) — thêm câu lô `meeting_phan` (+1) và người giữ vai
 * (`nguoiGiuVai`, một câu mỗi request, chung với /my-work). Đo 23/11: 25 câu · 69 dòng → trần max(đo + 10, ⌈đo × 1,3⌉) câu, max(đo + 50, ⌈đo × 1,3⌉) dòng.
 */
/**
 * TUYEN-0 (N72): dựng tuyến theo LÔ — `mot`: GET /tuyen/:loai/:khoa (vi phạm · Phối hợp có Meeting); `panel`: trường `tuyen` thêm vào một đường panel
 * (tìm khoá + dựng, đo ngoài request — đường thật dùng lại bộ nhớ phạm vi); `theoDoi`: phần tuyến của GET /my-work/theo-doi. Số câu không theo số tuyến
 * (prTuyen0 TUYEN0-11 kiểm). Đo 26/11: vi_pham 4 câu · 37 dòng · phoi_hop 5 · 47 · panel Trao đổi với PH +3 · 36 (khoá tuyến đọc từ panel — PTA rà #2231 P2-9; trước +6) · theo dõi 9 câu · 130 dòng → câu đo + 3, dòng max(đo + 50, ⌈đo × 1,3⌉) · sau gộp BAOPH-0 (Head + CX theo dõi mọi Trao đổi với PH): theo dõi 9 câu · 206 dòng → dòng 270.
 */
/* N91 (chủ SP 30/11): MỘT tuyến Phối hợp SOS kèm việc chính "SOS · {HV}" (`kemCha`: một câu việc chính + tên người + lô điểm mô tả lập sẵn khi GVCN chưa sửa — lượt + 3 câu điểm) — chỉ đường mở panel / GET /tuyen, không danh sách: đo 14 → 15. */
/* S11 (mockup v35 c1, L14): bước "Máy báo SOS n" (Điểm · Thiếu) + Lịch họp (lần dời) trên Tuyến SOS — lô điểm nhớ request dùng chung mô tả lập sẵn (`ketQuaLuotSos`), lần dời đọc trong câu dựng tuyến: 0 câu thêm. Đo TUYEN0-11 phoi_hop 17 → 17 câu · 255 → 255 dòng · N91-14 có Case 20 → 20 · TB-8 chỉ xem qua tuyến phoi_hop 28 → 27 → giữ trần (prN91 N91-S11 kiểm với `phoiHopCase`). Lượt N134 (không còn việc chính, không mô tả lập sẵn) đọc lô điểm riêng — `docLuotTheoId` + `loadBundle`, số câu cố định. */
/* XM #2660 (e1b, XM-5): `phoiHopCase` = GET /tuyen/phoi_hop của lượt CÓ Case (khối Case & phương án + MT trước trong cùng câu, việc tiếp mỗi Case qua lô `listCases` + `chiTietCaseMo` — số câu cố định, không theo số Case). Đo prN91 N91-14 (2 Case): 11 → 17 câu → trần đo + 3. */
/* N170: POST /phoi-hop-sos/:id/de-nghi-bo (việc + quyền + thẻ Chờ duyệt + nhật ký + trả view) đo prN170 N170-7: 16 câu → đo + 4 · đồng bộ lúc SOS chốt sinh đủ việc ngay
   (trước N160 29 câu · N160 9) đo 30 (+1 câu đọc ngày thi — N165, chỉ khi sắp THÊM Meeting CX) → đo + 3. */
/** N194: bình luận việc — đọc = cổng đọc việc + MỘT câu danh sách; viết = cổng + ghi + chuông (lô) + đọc lại dòng. */
export const TRAN_BINH_LUAN = { doc: 16, viet: 20, nguoi: 10, he: { doc: 48, viet: 50, nguoi: 88 } };   // Đợt 33c (N470): hệ SOS +5 (đo 47 · 48 · 84) — người theo dõi SOS thêm GVBM, TVV nên đọc bảng phân công (nhớ theo tiến trình) và tập vai (nhớ theo request); đo NGOÀI request nên đọc lại, số câu không theo số người · N258 (PR-40, 16/12): "@" nhờ hệ SOS 52 → 77 câu (GV lớp không còn theo dõi mặc định việc chính → ra ngoài hệ, mỗi người một lần `xemDuoc`; chỉ người chỉ-bình-luận, tải một lần khi gõ "@") → đo + 6 · N244 (16/12): đọc 10 → 11 (+1 câu ảnh của mọi bình luận — `tepCuaNhieu`), viết 13 không đổi · SOS nhờ hệ đọc 40 — trong trần · N220 `he`: chỉ người được mở NHỜ HỆ VIỆC (cổng cũ trượt rồi mới dựng hệ) — đo 14/12: đọc 37 · viết 39 · "@" 49 câu → đo + 6; người vốn xem được việc KHÔNG thêm câu (đọc 10 · viết 13 · "@" 7)   // đo 10/12: đọc 10 · viết 14 câu (việc Trao đổi PH, có chuông) → đo + 6 · N197 danh sách "@" 7 câu (cổng đọc việc + 1 câu) → đo + 3
/** N434: xem bước · mở tuyến tích hết · mở tuyến có bước chờ duyệt (câu / một lần gọi; cố định, mỗi SOS một lần). Đo 24/12: 24 · 64 · 69 (4 câu tìm tên người của bước bị bỏ) — kế hoạch lấy số N160 (11 · 36), từ đó việc con
 *  sinh cùng lúc đã nặng thêm (`TRAN_DE_NGHI_BO.sync` 38), xem bước còn tính sẵn người làm từng bước, mở tuyến còn gửi tin họp + chụp để Hoàn tác. */
export const TRAN_CHON_BUOC = { xem: 26, mo: 66, moCoBo: 74 };   // N508: có bỏ 67 → 72, tin cho Head
/** Đợt 42a: Đổi bước — bỏ 1 bước · 4 mục (bỏ 1, lấy lại họp + 2 kỹ năng) · Hoàn tác. Đo 27/12: 98 · 214 · 29. Cố định ~65 câu chụp để Hoàn tác (20 bảng, trước + sau); lấy lại một kỹ năng ~40 câu
 *  (`moLaiKyNang` mở Case, chọn PA, báo người giữ); nhiều nhất 5 kỹ năng, mỗi lần một người bấm. */
export const TRAN_DOI_BUOC = { mot: 102, bon: 218, hoanTac: 33 };
export const TRAN_DE_NGHI_BO = { cau: 21, sync: 38 };   // N508: cau 20 → 21 — tin cho Head khi có thẻ chờ duyệt, 5 câu cố định (đo 21) · PR-90 (N279 ③ thắng N258): sync 34 → 38 — Trao đổi với PH của SOS có người theo dõi: 4 câu CỐ ĐỊNH cả lô (GVCN · bỏ / thêm Head, GĐCN, CX · CX họp), đo 38 · PR-75 (N279 ①): sync 33 → 34 — ghi tin "Việc mới · Trao đổi với PH" (đo 34; main 33)
/* PR-79 (N283, N284): mọi đường dựng tuyến +1 câu CỐ ĐỊNH cả lô (`themViecCon`: việc con giao tay là bước của tuyến, mọi panel cùng hàng cùng số; đi theo chỉ mục `idx_task_cha`, không theo số tuyến) — phoiHop 17 → 18, panel 5 → 6; trong TRAN: 18 dòng y-thuc / giao-viec/xu_ly / phoi-hop-sos / theo-doi và QL /my-work?nguoi=tat-ca. */
export const TRAN_TUYEN = { mot: { cau: 8 }, phoiHop: { cau: 20 }, phoiHopCase: { cau: 24 } /* Đợt 60a: 23 → 24, +1 câu cố định đọc người đã bỏ theo dõi cả tuyến (`nguoiBoSos`) · Đợt 48 (N502): +1 câu bảng lớp (`lopDayDu`), chỉ lần đọc đầu của tiến trình — danh sách Case không nối `classes` hai lần mỗi Case · Đợt 33c (N470): +1 câu bảng phân công GV, chỉ lần đọc đầu của tiến trình (`nhoThamChieu`) — người theo dõi SOS thêm GVBM · Đợt 10 (N326): +1 câu bảng giờ hạn, chỉ lần đọc đầu của tiến trình (`nhoThamChieu`) */, panel: { cau: 6 }, theoDoi: { cau: 32, dong: 730 } /* Đợt 42a-2 (N479, A9): 23 → 32 câu, 560 → 730 dòng — người theo dõi mặc định của Xử lý vi phạm có dòng: ứng viên một câu, trạng thái Ý thức ba câu, tuyến chờ xử lý một câu, Case của tuyến SOS hết bước một câu; CỐ ĐỊNH cả lô (42a2-8c: 1 và 20 HV cùng số câu), đo 29 câu / 701 dòng */ /* Đợt 33c (N470): dòng 540 → 560, câu giữ — đo 22 câu · 549 dòng (tập vai thêm BPXL, TVV) · PR-90 (N279 ③ thắng N258): dòng 490 → 540 — Trao đổi với PH của SOS có người theo dõi nên thêm dòng đọc, câu giữ; đo 21 câu / 530 dòng */ /* PR-63: +1 câu cố định — hạn phần Meeting đọc bản Case & SOS đang dùng (nhớ request), đo 23 */ /* PR-57 (N273 c4): dòng 460 → 490 — lượt SOS dựng có việc con thật (hai phần Meeting + việc TVV) thay bước ○, đo 481 · câu giữ 22. */ /* PR-54 (N273 c14): +3 câu cố định — hạn bước Đã thực hiện cùng Công việc (`trangThaiYThuc` gom một lần cho mọi em có lần chờ thực hiện, không theo số tuyến) — đo 22 câu / 457 dòng */ /* N258 (PR-25): +4 câu cố định (lượt SOS theo dõi mặc định + chaCuaLuot boMoTa) — đo 19 câu / 449 dòng */, xemViec: { /* Đợt 72 (N571): 32 → 33, tệp của việc chính */ cau: 33 } };   // Đợt 33c (N470): 31 → 32, cùng câu bảng phân công GV · N152: GET /tuyen/:loai/:khoa/viec/:vloai/:vid (panel chỉ đọc qua tuyến = dựng một tuyến + khối việc, nhớ request dùng chung; N167 tên ghi đè panel 4 → 5, phoiHop 16 → 17: `tenGhiDeMap` (nhớ theo bảng — nguội trong phép kiểm sau xoaNho; request thật 0 câu khi không ai đổi tên việc)) — đo prTuyenBam TB-8: bao_ph 23 · phoi_hop 22 · meeting 23 · ban_giao 13 câu (GET /tuyen 15 · mở thẳng 17–20) → đo + 3 · PTA soi #2719: + tuyến đi kèm (`xuat` + việc chính, thay GET /tuyen thứ hai 15 câu): 27 · 26 · 27 · 13 → đo + 3   // N91: bộ demo có việc con (TVV, phần Meeting) ngay khi lên SOS → tuyến Phối hợp của GVCN thêm dòng (dữ liệu, không theo số tuyến): đo 351 → +10 %   // RA-2711 (LOI-2, PTA rà #2290): theo dõi +1 câu (vai TVV còn hiệu lực — `tvvConVai`, nhớ request, không theo số tuyến) + vế người ghi Trao đổi với PH / xác nhận Đã thực hiện: đo 14 câu · 297 dòng → câu đo + 1, dòng đo + ~10 %   // LPB-0: theo dõi +1 câu (dựng tuyến Chuyển lớp / Đổi GV — MỘT câu mỗi loại có mặt, phụ trách chính đọc trong cùng câu; không theo số tuyến) · đo 13 câu 277 dòng (prTuyen0 TUYEN0-11; người theo dõi cả hai loại — prLpb0 LPB-19 — cũng 13) → đo + 1   // PR ① N167 (theo dõi mặc định việc chính SOS, `chaCuaLuot` → `gvCuaLop`): phoi_hop 15 → 16 câu · 80 → 255 dòng = MỘT câu nạp phân công `phanCongDangHoatDong` (nhớ theo tiến trình — nguội ở TUYEN0-11 vì phép kiểm vừa tạo người dùng; request thật 0 câu khi không ai đổi phân công)
/** S3 L32 / L34 (`tuyenLe.ts`): `tao` = số câu THÊM khi tích "Tạo việc" (thêm 1 HV, so với bỏ tích) · `nhap1` = thêm 1 HV bỏ tích. Đo ở prTuyenLe TLE-6. */
/** Đợt 42e: đọc việc vừa sinh sau một lần lưu (`viecSinhCua`), không theo số HV. */
export const TRAN_VIEC_SINH = 19;   // đo 15 (1 HV và 8 HV)
/** Đợt 43c: đọc việc chính vừa giao sau một lần lưu (`viecChinhVuaSinh`): một câu cả lô (Head: cổng xem không thêm câu); lần lưu không giao việc thì 0 câu. */
/** Đợt 93: một lần bấm Dịch (`POST /dich`, chưa có trong bộ nhớ) theo loại chữ, và một lần mở các lần sửa của bình luận (`prDot93.tests.ts`). */
export const TRAN_DICH = { viec: 40, giaoTay: 32, tuyen: 36, binhLuan: 21, lanSua: 9 };   // đo 35 · 27 · 31 · 17 · 7, không tăng khi thêm 6 HV
export const TRAN_VIEC_CHINH_SINH = { mot: 2, bon: 2 };   // đo 1 · 1
export const TRAN_TUYEN_LE = { tao: 28, nhap1: 66 };   // đo 08/12: tích +18 câu (74 so với 56) · bỏ tích 56 — trần đo + 10
export const TRAN_PHOI_HOP_MEETING = { cau: 35, dong: 119 };
/** N282 (PR-78): GET /y-thuc/xu-ly/:id/meeting — panel Meeting vi phạm (hai phần) + tuyến Vi phạm của lần (prN282 N282-8). */
export const TRAN_MEETING_XU_LY = { cau: 38 };   // đo 19/12: 33 câu (xemMeeting 2 phần + tuyến Vi phạm, nhớ request) → đo + 5
/** TEP-XU-LY (N116 ③): `doc` = tệp riêng + tệp gộp của lần xử lý (GET /y-thuc/xu-ly/:id?kemTep=1 — thay `listAttachments` 2 câu) · `viPham` = tệp các vi phạm đã chọn khi mở panel tạo (quyền xem em + một câu). Đo ở prTepXuLy TEPXL-8. */
/** L61 (N158): khối việc Ý thức mang vi phạm (`GET /giao-viec/:loai/:id`, prTuyen0 TUYEN0-L60, 3 vi phạm) — +1 câu vi phạm · +1 yêu cầu trả lại mở · phía TVV / Head +1 Trao đổi với PH. */
export const TRAN_L61 = { baoPh: 26 };   // Đợt 72 (N571): +1 câu tệp của việc chính, đo 26 · Đợt 10 (N326): +1 câu bảng giờ hạn   // đo 09/12: Trao đổi với PH (TVV) 18 câu → đo + 6 (PR-70 bỏ Đã thực hiện)
export const TRAN_TEP_XU_LY = { doc: 1, viPham: 6 };

/** N71 (rà sâu #2111 ④): chip tab Báo cáo PH (đầu hồ sơ lớp) — mọi đợt ứng viên đọc chung (ghi danh + số bản đủ), không một cặp câu mỗi đợt. Đo ở prN71. */
export const TRAN_DOI_LUOT_SAU = { luu: 121, kiemThem: 1 };   // Đợt 7 · Việc 2: + câu đọc ghi đè Nhập điểm (`ghiDeHieuLuc`, nhớ theo request): 120 → 121 · N239 (PR-29): câu đọc tuần các MT khác (`docMtTuanXong`) mỗi lần một MT đổi tuần — lưu MT2 + kéo MT3 MT4 đo 115 → 118 (+3) · S5 L43 (08/12): +2 câu chuông "để biết" dời MT (một câu đọc em + Head + CVXL / BPXL, một INSERT lô) → đo 112 · GÓP Ý GV F (đo 03/12): lưu MT2 + kéo MT3 MT4 (`luuDot` doiSau, ghi theo lô `ghiDoiTheoLo`) 110 câu (trước: 515 qua `setSkillWeek` từng kỹ năng; dời một lượt đường cũ 179) → đo + 6 · xem trước +1 (một câu lịch MT của HV)
/** N224 rà ⑩-6: chỉ GET Quay lại học nạp danh sách lớp; lưu hẹn / sửa hẹn / quay lại ngay chỉ kiểm lớp đến. Đo trước → sau (seed):
 *  GET 74 → 74 · lưu hẹn 80 → 12 · Hoàn tác hẹn 78 → 9 · quay lại ngay sang lớp khác 236 → 168.
 *  N276 (PR-53): quay lại ngay khôi phục Case lần Tạm dừng bỏ vào Thùng rác (`khoiPhucMuc` sẵn có, như Hoàn tác Tạm dừng) — đo 172 → 207 (+35: 1 câu nhật ký + phần khôi phục Case / PA của HV seed). */
export const TRAN_QUAY_LAI = { get: 94, hen: 45, sua: 33, ngay: 386 };   // Đợt 62i (N543): lưu hẹn giao việc, báo người ngay (đo 12 → 42), Hoàn tác hẹn đảo lại việc, tin (đo 9 → 30), không theo số HV; tới tuần không giao lần nữa · 43b: đo trong một request như lúc chạy thật, 380 — đổi lớp là Case đổi chủ ngay (chốt người vừa xong 23 câu + ghi lô 14 câu, trước đây chạy lúc GV mới bấm nhận), không theo số Case · Đợt 39b-3: 373 → 377, bốn câu cố định (mốc PA theo lịch MT vừa dời, hạn Thêm PA, kỳ PA khi đổi lớp, quyết định Bảo lưu / Dừng học), không theo số Case, số PA (prDot39b3 39b3-11) · Đợt 49a (N503): ngay 372 → 373 — gỡ tin vi phạm hỏi Head một lần khi lớp đích chưa có GVCN (cố định) · Đợt 37a (N489): quay lại ngay sang lớp khác chụp mọi bảng của HV để Hoàn tác — số câu đọc thêm cố định, đi vài lượt mạng nhờ `ghiGop` (đo N224-31: 223 → 369 câu; lượt mạng đo ở prDot37a 37a-13: 347 → 134) · Đợt 13 (N367): GET thêm việc sẽ giao của mọi lớp chọn được cho hộp báo — đọc theo lô, BPXL tra theo chi nhánh, không theo số lớp: đo 92 (trước 80) · Đợt 9 (N329): tin "chuyển vào lớp" gửi cả GV bộ môn + Head — câu đọc người nhận gộp một, thêm đúng một câu cố định, không theo số người: ngay 225 → 226 · Đợt 7 · Việc 2: + câu đọc ghi đè Nhập điểm (`ghiDeHieuLuc`, nhớ theo request), đọc lại sau mỗi lần ghi viec_khoa: ngay 222 → 225 · PR-90 (N301): ngay 215 → 222 — `chotHanXuLy` đối chiếu nhắc nhở và gỡ tin, 3 câu cố định mỗi lần chốt (đường này chốt hai lần), đo 221
export const TRAN_CHIP_BC = 10;   // đo 9 (gồm đọc lớp, quyền, tiến độ, tuỳ chỉnh đợt) — không đổi theo số đợt
/** Đợt 75b (N577): POST /classes/:id/ban-giao/xac-nhan · Hoàn tác · POST /ban-giao-gv/:id/xac-nhan-hv: không theo số HV (10 HV = 20 HV). Đo trong prDot75b 75b-11. */
export const TRAN_XAC_NHAN_NHIEU = { chuyenLop: 38, hoanTac: 29, doiGv: 26 };   // đo 28 (xác nhận một HV 27) · 19 · 16 → max(đo + 10, ⌈đo × 1,3⌉)
/** N71: `/my-work` của GV lớp đã kết thúc còn việc (Báo cáo PH, bàn giao, Ghi kết quả PA GV cũ) — đo ở prN71 (myWork trong request). */
export const TRAN_DOI_NGUOI_CHAM = { post: 40, myWork: 66 };   // Đợt 7 · Việc 2: +2 — Nợ điểm đọc ghi đè Nhập điểm (`giaoCham` → `ghiDeHieuLuc`, một câu, đọc lại sau ghi) → đo 40 · N225 (PR-32): đo seed 15/12 POST 32 câu (cổng + `noDiemKemTuan` một lớp + chốt việc vừa xong + ghi + nhật ký + chuông) · /my-work người nhận có nhóm đã chuyển 60 → đo + 6. Bản chép thật (lớp 15 L, 23/11 → nay): POST 29 · /my-work 55 (main 52)
export const TRAN_MY_WORK_GV_LOP_CU = 64;   // N167 tên ghi đè +1: `tenGhiDeMap` (nhớ theo bảng — nguội trong phép kiểm sau xoaNho; request thật 0 câu khi không ai đổi tên việc) · N154 PR2 +1: `ghiDeHieuLuc` (một câu mỗi request) → đo 63 · đo 54 (GV demo dạy ~15 lớp) · N140: +1 câu đọc Case giữ (`caseDangGiu`, nhớ theo bảng — một lần mỗi request) → đo 61 · N140 PR-A2: +1 câu dòng "Nhận Case" (chỉ khi có Case chờ nhận người xem thấy) → đo 62
export const TRAN_GHI_LO = {
  /**
   * TD-GHI (chủ SP 18/11): lưu điểm — trần = đo + 10 câu (chặt hơn max(đo + 10, ⌈đo × 1,3⌉): giữ phần vừa giảm), dòng ⌈đo × 1,3⌉. Đo bộ demo (QL, lượt FT
   * chưa có điểm MB FT 101 + lượt lớp thường), trước → sau: R 96 → 91 · L 94 → 88 · W1 73 → 68 · S 104 → 96 (222 dòng) · W2 chốt lượt 230 → 186 (331 → 231 dòng) ·
   * thường L 61 → 54 · R 61 → 54 · W 84 → 69 · S 96 → 79 (183 → 113 dòng). Bản chép 12/11 (GV thật): R 80 → 76 · L 63 → 57 · W2 183 → 150 · thường 57–65 → 50–56.
   */
  /* TOC-PUT (chủ SP 30/11, giảm compute): request ghi dùng lại bảng tham chiếu / điểm / lịch kỹ năng đã nhớ (`chuaGhiBang`, `nhoTheoBang`, `nhoTheoId` theo bảng) —
     đo seed KÈM hàng lưới (`?hang=`, web khỏi tải lại lưới), trước → sau: R 91 → 76 · L 88 → 74 · W1 68 → 56 · S 96 → 81 (106 dòng) · W2 chốt lượt (N91, sinh việc con) 206 → 189 (177 dòng) · W2 lưu lại 103 → 84 (131 dòng) ·
     thường L 54 → 48 · R 54 → 48 · W 69 → 67 · S 79 → 76 (96 dòng). Trần đo + 10, dòng ⌈đo × 1,3⌉. */
  /* N182 (09/12): + 1 câu `loTrinhDaDong` (trạng thái lộ trình của lượt, theo khoá chính) khi lượt có điểm dưới kỳ vọng — chỉ đường sinh Case FT / Giữa khoá; trần giữ (trong phần + 10). */
  /* PR-21b: lộ trình một câu nhớ (`chuKyHoc`), ô điểm `RETURNING *` + xoá dấu vắng cùng câu ghi, ô lấy từ ảnh chụp Hoàn tác, Case tạm / nguyên nhân gộp câu:
     FT R 72 · L 70 · W1 51 · S 79 câu (bản chép thật GV21 PUT listening 55 → 46, lưu lại 50 → 41). Trần đo cao nhất + 6. */
  luuDiemFt: 85, luuDiemFtDong: 138,
  /* N91 (PTA 30/11): chốt lượt LÊN SOS thật sinh ngay việc con — việc TVV Trao đổi gia đình (~7 câu, trước chạy lúc GVCN xác nhận) + hai phần Meeting
     (người nhận + theo dõi theo lô, `sinhPhanMeetingMoi`): đo 189 → 206 câu (trước gộp lô 226), trần đo + 2. Sự kiện hiếm (một lần mỗi lượt lên SOS). */
  luuDiemFtChotLuot: 205, luuDiemFtChotLuotDong: 231,   // Đợt 11 (N331): 199 → 205, chỉ lần chốt lượt: việc MT cũ "Thay bởi MTn" (`dongViecLuotCu`) + xét hỏi lại PA cho Case tạm vừa chốt (`hoiLaiPa`); đo 205 câu / 187 dòng · Đợt 7 · Việc 2: + câu đọc ghi đè Nhập điểm (`ghiDeHieuLuc`, nhớ theo request): 197 → 199 · Đợt 2 (PR-87 / PR-90), N279 ③: 193 → 197 — Trao đổi với PH của SOS có người theo dõi (GVCN · bỏ / thêm Head, GĐCN, CX · tìm phần họp), 4 câu CỐ ĐỊNH mỗi lượt chốt; đo 197 câu / 179 dòng · PR-21b: đo 182 · VAI-0 (N76b) +1: chốt lượt sinh việc TVV → một câu đọc chốt Lead TVV (`chotLeadBaoPh`; bộ đo có Lead TVV MB) · PR-75 (N279 ①): đo 190 → 191, ghi tin chuông việc mới (đọc chung câu chốt Lead TVV) · PR-79 (N295 ㉑): đo 193, lần lưu đổi trạng thái việc con SOS +2 câu đọc theo chỉ mục
  /* N91 (PTA 30/11): lưu LẠI môn cuối khi lượt đã chốt, SOS không đổi → KHÔNG đồng bộ lại việc con: đúng số main (103 câu · 223 dòng). */
  luuDiemFtLuuLai: 86, luuDiemFtLuuLaiDong: 171,   // TOC-PUT: đo 84 câu · 131 dòng (kèm hàng lưới) · PR-21b: 80 câu · 132 dòng
  luuDiemThuong: 86, luuDiemThuongDong: 125,
  /** TD-HEAD-CX: ghi một vi phạm + POST /students/:id/y-thuc/xu-ly (sinh việc Trao đổi với PH + người theo dõi mặc định MỘT câu, gồm Head / CX); đo trong prGiaoViec TD-HEAD-CX. */
  /** TD-HEAD-CX (rà PTA (3)): sửa cả lớp bỏ TVV mọi em MB FT 101 (đồng bộ Head / CX một lần cuối lô) · lưu vai một tài khoản; đo trong prGiaoViec. */
  suaTvvCaLop: 160, luuVai: 27, luuVaiGo: 128,   // Đợt 71k: việc Trao đổi với PH của HV bị gỡ TVV sang Lead TVV, một lần cho cả lô: 149 → 159 câu, không tăng theo số HV; `luuVaiGo` (Đợt 79c: 104 → 126 câu, thêm một lần đọc hộp chuyển để mỗi người nhận một tin, không tăng theo số HV, lớp) = gỡ vai ở một chi nhánh, đọc Công việc của người đó để hỏi trước: đo 80 câu × 1,3 · đo 21/11 (seed): bỏ TVV 10 em 115 câu (main 113 — không đồng bộ; nếu đồng bộ từng em: 133) → max(115 + 10, ⌈115 × 1,3⌉); lưu vai 14 câu (không Head / CX — bỏ qua đồng bộ) · 17 câu (có CX) → 17 + 10
  xacNhanXuLy: 123, xacNhanXuLyDong: 103,   // đo 21/11 (seed, ngoài request): 94 câu, 79 dòng — TRƯỚC = SAU (Head / CX nằm trong câu INSERT sẵn có) → max(94 + 10, ⌈94 × 1,3⌉), ⌈79 × 1,3⌉
  /** N70: PUT /students/:id/y-thuc/khai-bac của GVCN (gửi Head duyệt: trạng thái Ý thức em + thẻ + chuông Head / Quản trị + nhật ký) · POST /classes/:id/y-thuc/lo/cap-bac
   *  với 4 em đã khai (web chia lô 4 khi có em gửi duyệt); đo trong prN70 N70-9. */
  /** Rà Hoàn tác 25/11: POST /yeu-cau/:id/rut/hoan-tac (đo trong prOv7a OV7a-5a) · POST /giao-viec/:loai/:id/theo-doi tự thêm lại chính mình (prGiaoViec GV1-HT) ·
   *  POST /classes/:id/y-thuc/lo/cap-bac/hoan-tac Head 2 em (1 về bậc trước đọc nhật ký máy chủ, 1 xoá dòng vừa khai; prOv13d KHAI-BAC-LO). */
  /** Đợt 62b (N539 ②): POST /yeu-cau/:id/phan và …/phan/hoan-tac, một phần là bước SOS; đo trong prDot62b D62b-2d. */
  quyetPhan: 54, hoanTacPhan: 46,   // đo 29/12 (seed): đồng ý 18, từ chối 41 (đưa bước về chạy) · hoàn tác 17, 35 → max(đo + 10, ⌈đo × 1,3⌉)
  boRutYeuCau: 18, tuThemLaiTheoDoi: 45,   /* N244 17/12: +1 câu tệp (ảnh Mô tả / Kết quả) đi cùng chi tiết khối → đo 45 */ loHoanTacCapBac2Em: 33,   // đo 25/11 (seed, ngoài request, sau rà PTA #2166 lần 2): 8 · 28 · 23 câu → max(đo + 10, ⌈đo × 1,3⌉); tự thêm lại đo lại 09/12: 40 câu (N167 khung quyền ≤ 38 + tên ghi đè `viec_ten` đọc 2 lần ngoài request — trong request nhớ theo bảng, +1) → 42 (chặt như PR ①); N187 10/12: 44 câu (dòng Bậc kèm quyết định — `quyetBac` đọc trạng thái ý thức của em, ngoài request không nhớ; GET /giao-viec/bao_ph trong request không đổi) → 44
  /** RA-2511 (N66): POST /students/:id/y-thuc/khai-bac/hoan-tac — GVCN hoàn tác khai mới một em (cùng lõi lô + một câu tìm lớp em); đo trong prSuaQuyen SQ-5. */
  hoanTacCapBacEm: 22,   // đo 25/11 (seed, ngoài request): 12 câu → max(đo + 10, ⌈đo × 1,3⌉)
  /** PTA rà #2166 → rà 25/11 (việc 4): POST …/theo-doi Head thêm 20 người một lần — kiểm người nhận, thêm, lịch sử mỗi thứ MỘT câu cho cả lô (`json_each`).
   *  Đo 25/11 (seed, ngoài request): thêm mới 97 → 20 câu · thêm lại 20 người vừa bỏ 99 → 22 câu → max(22 + 10, ⌈22 × 1,3⌉).
   *  PR ① (N167, 08/12): đọc lại panel tính người theo dõi MẶC ĐỊNH của việc lẻ (vi phạm: Head · GĐCN · GVCN · GVBM lớp em) — ngoài request tập vai (`giuVai`) +
   *  phân công (`pc-active`) đọc lại mỗi lần gọi: 30 / 32 → 33 / 35 câu; TRONG request hai tập đó đã nhớ → +1 câu (`giuVai`, đo tocDo panel /giao-viec 19 → 20).
   *  N167 tên ghi đè (09/12): `viec_ten` đọc ở `docViec` đầu hàm + panel trả về — ngoài request +2 (34 / 36 câu); TRONG request nhớ theo bảng → +1.
   *  N187 (10/12): dòng Bậc kèm quyết định (`quyetBac` đọc trạng thái ý thức của em, ngoài request không nhớ) — 38 / 40 câu; GET panel trong request không đổi. */
  themTheoDoi20: 41,   // N244 17/12: panel trả về đọc thêm 1 câu tệp (ảnh Mô tả / Kết quả) → 39 / 41 câu
  guiSuaKhai: 30, loGuiSuaKhai4Em: 71,   // đo 24/11 (seed, ngoài request): 20 câu · 61 câu / 4 em (15,3 / em) → đo + 10
  /** LG-12: POST /violations/:id/khong-xu-ly — đọc vi phạm + trạng thái Ý thức em (trước + sau, trong giao dịch) + ghi cột, phản hồi, hạn, lịch sử, nhật ký, tin; đo trong prYt4 LG-12 (3). */
  khongXuLy: 37,   // đo 15/11 (seed, ngoài request — không bộ nhớ request): 27 câu → max(27 + 10, ⌈27 × 1,3⌉)
  /** LG-12: POST /violations/:id/khong-xu-ly/hoan-tac — như trên, gỡ tin chưa đọc; đo trong prYt4 LG-12 (5). */
  hoanTacKhongXuLy: 36,
  /** N158: POST /violations/:id/khoi-phuc · …/khoi-phuc/hoan-tac — đọc vi phạm + trạng thái Ý thức em + ghi cột, hạn, lịch sử, nhật ký; đo trong prYt4 YT4 (4) N158. */
  /** N246 (2): POST /students/:id/y-thuc/ghi-nhan "Chỉ ghi nhận" · …/ghi-nhan/hoan-tac (cả HTTP: phiên, quyền, trạng thái em trước + sau, ghi cột, lịch sử, nhật ký); đo trong prYt4 N246 (2). */
  chiGhiNhan: 29, hoanTacChiGhiNhan: 27,   // đo 15/12 (seed, cả HTTP): 19 · 17 câu → đo + 10
  khoiPhucRut: 53, hoanTacKhoiPhucRut: 44,   // Đợt 40b, cùng đường, vi phạm máy đã rút: đo 26/12 (seed, ngoài request) 43 · 34 câu → đo + 10
  khoiPhuc: 33, hoanTacKhoiPhuc: 30,   // đo 09/12 (seed, ngoài request): 23 · 20 câu → đo + 10   // đo 15/11: 26 câu → max(26 + 10, ⌈26 × 1,3⌉)
  /** Đợt 42d-1: POST /classes/:id/tien-do/ghi (một HV hay cả lớp cùng số câu) · POST …/hoan-tac; đo trong prDot42d1 42d1-4. */
  ghiTienDoLop: 16, hoanTacTienDoLop: 16,   // đo 27/12 (seed, ngoài HTTP): 13 câu với 1, 34 và 36 HV · Hoàn tác 13 → đo + 3. Trước đó mỗi HV một request
  /** Đợt 32b (N459): người viết Báo cáo PH — GET /classes/:id/bao-cao-ph/nguoi (chỉ khi mở hộp chọn) · POST cùng đường (đổi / Hoàn tác, gồm tin chuông); đo trong prDot32b D32b-14. */
  chonNguoiVietBc: 10, doiNguoiVietBc: 60,   // đo 25/12 (seed, trong request): 8 câu · 43 / 56 / 50 câu (cả cột / riêng một HV / Hoàn tác, gồm ~15 câu chốt người của việc đã xong dùng chung với ghi đè) → đo + ít
  /** BC-GOP-HANG: PUT /classes/:id/bao-cao-ph — một HÀNG (HV × phần: mọi tiêu chí + chữ + điểm) một lần; đo trong prBaoCaoPh BC-25. */
  luuBaoCaoPhHang: 16,   // đo 01/12 (seed, request nguội, tính cả 3 câu demo_config của bản demo): 14 → 12 câu sau khi bỏ câu đếm em đang học → đo + 2 (chặn hồi quy; bản chính ít hơn 3 câu) · N172 +2 (đọc bản cũ + dòng lịch sử cuối MỘT câu · ghi lịch sử)
  /** N172: GET /classes/:id/bao-cao-ph/lich-su — lịch sử một ô, đọc khi mở mục Lịch sử; lớp (nhớ) + đợt + MỘT câu lịch sử; đo trong prBaoCaoPh BC-28. */
  lichSuBaoCaoPh: 16,   // đo 08/12 (seed, request nguội, tính cả câu demo_config của bản demo): 11 câu → đo + 5
  /** N281: POST /bao-cao-ph/dot { viec: 'han' } — sửa hạn một đợt ở một lớp; đo trong prN281. */
  suaHanDotBaoCaoPh: 15,   // đo 20/12 (seed, request nguội, tính cả câu demo_config của bản demo): 12 câu → đo + 3
  /** PR-89: POST /bao-cao-ph/dot { viec: 'han-dong' } — sửa hạn mọi lớp trong một dòng theo dõi (không tăng theo số lớp), kèm panel mới; đo trong prN298Han H8. */
  suaHanDongBaoCaoPh: 36,   // Đợt 56 (N529) +1: quãng học của HV đổi lớp trong tháng, một câu cho mọi lớp
  /** NHAP-DIEM-a/b: POST /attempts/:id/skills/:skill/huy-diem { huy } (Huỷ điểm / Khôi phục một kỹ năng — Mock / MT0 / lớp thường). Trần = trần Huỷ môn cũ (LG-9: đo 46 câu → 60). */
  huyDiem: 64,   // logic-cham-case PR2 (PTA rà #2377): Khôi phục trả lịch → điền mốc PA quy chế ngay trước COMMIT (`henDienMoc`: tối đa 3 câu cố định — em của lượt, PA quy chế, PA Bổ trợ) → đo 61
  /** #8 (bản rà 11/11): POST /students/:id/transfer tuần = hôm nay (FT → FT) — ra lệnh + thi hành ngay + ghi_dao 21 bảng của MỘT em (thao tác hiếm). */
  chuyenNgay: 270,   // Đợt 70 (N570 ③): 269 → 270, đo 270 — xét người hết liên quan ở Theo dõi, một câu mỗi lần lưu · 43b: đo trong một request 263 — Case đổi chủ ngay lúc chuyển (xem `TRAN_QUAY_LAI.ngay`), không theo số Case · Đợt 32e (N465): đo 249 → 251 (như `chotCaLopNgay`) · Đợt 13 (N367): đo 248 — "Ngay hôm nay" cũng báo chuông Bàn giao cho GVCN + GV bộ môn (đọc việc bàn giao một lần cho cả lượt + ghi tin); cố định, không theo số HV · đo 154 câu, 471 dòng (không chụp: xem CLSS-6) → max(154 + 10, ⌈154 × 1,3⌉) · S3 D1: đo 201 (hook việc chính + chụp việc chính để Hoàn tác) → 201 + 10 · N254 (PR-41): +3 (chụp `viec_sos_cha` — Hoàn tác trả hạn việc chính Phối hợp SOS mà Học tiếp dời) → đo 214 + 10 · PR-39 N255 +1: ra lệnh tính lại khung lệnh cũ cùng HV + lớp nguồn (một câu tìm lệnh cũ) · PR-84: đo 227 (Hoàn tác trả cả người theo dõi + phụ trách họp vi phạm: chụp dòng theo dõi đã gỡ, lịch sử giao) → 227 + 5 · PR-90 N301: đo 234 (+3 câu mỗi lần chốt hạn: nhắc nhở của HV, người nhận tin, gỡ tin) → 234 + 5
  /** PR-84 (N291): POST /students/:id/transfer tuần sau MỘT HV — ra mới · người khác ghi đè · Hoàn tác. */
  chuyenTuanSauHaiLop: 106,   // Đợt 71l: HV đi hai lớp mà PH chưa nghe lần đầu, đường đo mới: 99 → 106, tính lại việc chính của lần chuyển trước (trước đó treo mở)
  chuyenTuanSau: 85,   // Đợt 71l: đo ở HV chưa có quyết định nào (mã trước, sau cùng 85; HV cũ của phép đo đi hai lớp)
  chuyenTuanSauDe: 75, hoanTacTuanSau: 67,   // Đợt 71h2: ghi đè 74 → 75, Hoàn tác 66 → 67 — người giữ việc Trao đổi với PH đã đọc tin chưa (tin "Cập nhật"), một câu mỗi lô · Đợt 70 (N569, N570): 72 → 84, 65 → 74, 56 → 66, đo đúng số đó (đã gộp từ 91 · 78 · 75) — Admin: đọc người liên quan, chọn người ít việc, sinh việc, gửi tin, mở đường tin về việc chính; không theo số HV (70-6d: 1 và 30 HV bằng nhau) · Đợt 13: ra mới 69 → 72, đo 71 (chuông cho GV bộ môn) · đo 62 · 59 · 47 (trước PR-84: 52 · 42 · chưa có Hoàn tác tuần sau), trần + 6–9; cố định, không theo số HV
  /** Đợt 22b (K5): POST /classes/:id/transition cả lô 20 / 40 HV tuần sau (có chụp) · Hoàn tác cả lượt. Đo trong prDot22b D22b-7. */
  chotTuanSauLo: 165, hoanTacTuanSauLo: 94,   // Đợt 70 (N569, N570): 137 → 165, đo 161 · 80 → 94, đo 91 — việc, tin của Admin và đường mở tin cho cả lô, 20 và 40 HV vẫn bằng nhau · đo chốt 127 · Hoàn tác 40 (chốt mới), 72 (sửa) — trần quanh + 10; 20 và 40 HV bằng nhau
  /** Đợt 62f (N540 ③): PUT /lenh-chuyen/:id/han-ban-giao · DELETE /giao-viec/ban_giao_lenh/:id — một HV; đo trong prDot62f 62f-7a, 7c. */
  suaHanBanGiaoHv: 20, boBanGiaoHv: 12,   // đo 29/12: 15 · 7 câu → đo + 5
  /** DUONG-LUI-2 (P1-09): POST /classes/:id/transition "Ngay hôm nay" một em (web gửi một em một lời gọi) — ra lệnh Cuối khoá + thi hành + ghi_dao 22 bảng; đo trong prCuoiKhoa CK-7. */
  chotCaLopNgay: 298,   // Đợt 70 (N569): 283 → 298, đo 289 (HV đầu), 296 (HV sau của lượt: sửa tin sẵn có) — Admin: đọc việc, tin sẵn có, người ở chi nhánh, chụp tin để Hoàn tác, ghi một tin gộp; 0 câu theo số HV · Đợt 67b (N563): BPXL có tin khi chuyển ngay, một câu đọc · Đợt 65d (N559): 282 → 283 — hỏi HV có việc GVCN lớp mới của Lộ trình mới đang chờ không, một câu mỗi lần chuyển, không theo số HV · Đợt 62f: 281 → 282 — tìm bài chưa tới của khoá cũ để huỷ (`huyBaiChuaToi`), một câu mỗi lần chuyển, không theo số HV · Đợt 50b-2: 279 → 281 — tên riêng bài cuối của lớp (`cuoiKhoaTheoHocVien` lúc ra lệnh và lúc chuyển), không theo số HV · Đợt 39b-3: 278 → 279 — đọc PA đang chạy để tính lại kỳ Kết quả PA (`kyMoiKhiDoiLop`), một câu cho cả lô · Đợt 32e (N465): đo 276 → 278 — chụp dòng giữ Case + chuông "Nhận Case" để Hoàn tác trả lại (hai câu đọc cố định, không theo số Case) · Đợt 13 (N367): đo 272 — như `chuyenNgay`: chuông Bàn giao khi "Ngay hôm nay" · N335: đo 261 — chụp thêm `mini_test` (Hoàn tác trả Mini Test đã đóng / gỡ bộ mới sinh; câu cố định, không theo số HV) · Đợt 9 (N329): đo 257 — tin "chuyển vào lớp" gửi cả GV bộ môn + Head (câu đọc người nhận, cố định, không theo số người) · đo 196 câu, 217 dòng (không chụp 115 câu, 140 dòng — thao tác hiếm) → max(196 + 10, ⌈196 × 1,3⌉)
  /** #8: POST /students/:id/hoan-tac-chuyen-ngay — daoLai một bản ghi + nhật ký (cùng trần cho POST /classes/:id/hoan-tac-chuyen-ngay, CK-7). */
  hoanTacChuyenNgay: 45,   // Đợt 70 (N569): 43 → 45, đo 45 — trả, gỡ tin của Admin, hai câu cho mọi lô, không theo số HV · Đợt 61: 42 → 43: chốt cả lớp cũng gỡ dòng trong tin lượt (`boDongLuot`), một câu đọc cho mọi lô, không theo số HV · Đợt 13 (N367): đo 40 — gỡ thêm tin Bàn giao · đo 27 câu, 19 dòng → max(27 + 10, ⌈27 × 1,3⌉); BAOPH-0 +1 (người theo dõi nguồn gvcn về GVCN lớp cũ — `theoGvcnHienTai` sau khi đảo) · N215 (rà PTA #2897) +1 CHỈ khi lớp nguồn tự kết thúc lúc chuyển được đảo mở lại (`hoiBaoPhRoiLop`: một câu đọc nguồn Trao đổi với PH rút vì lớp kết thúc; CK-7 đo 38 → 39; Hoàn tác không mở lại lớp: +0)
  /** LO-TRINH-THEO-HV: POST /cycles/:id/lo-trinh (LT1 → RF, 3 MT: 1 có điểm giữ, 1 dời, 1 huỷ) — quyền, ghi_dao các bảng của MỘT lộ trình, lõi lịch MT, mốc Case, Hành trình, nhật ký. */
  doiLoTrinh: 93,   // đo 71 câu, 148 dòng (thao tác ghi hiếm: ghi_dao 6 bảng + lõi lịch MT từng lượt) → max(71 + 10, ⌈71 × 1,3⌉)
  /** [XM-C1] TVV-TUAN-BD: PATCH /cycles/:id { startWeek } của TVV chi nhánh em — cùng đường QL (kiểm tuần, ghi, lõi lịch MT, Hành trình, nhật ký) + kiểm quyền `duocDoiMon`; đo trong prOv8b OV8b-TUAN. */
  doiTuanBatDau: 36,   // đo 25 câu, 31 dòng (QL cùng đường 23 câu, 29 dòng) → max(25 + 10, ⌈25 × 1,3⌉) · N221: +1 câu đọc lộ trình trước (chỉ khi đổi tuần) — đo 26 → 36
  /** [XM-C1]: POST /classes/:id/sua-ca-lop { rows: [1 em, startWeek] } của TVV — kiểm lô + `updateCycle` + nhật ký lô; đo trong prOv13i OV13i-4. */
  doiTuanCaLop1Em: 58,   // đo 44 câu, 57 dòng (QL cùng lô 40 câu, 53 dòng) → max(44 + 10, ⌈44 × 1,3⌉) · N221: +1 câu (lộ trình trước ở `updateCycle`; xem trước dùng lộ trình đã nạp) — đo 42, trần giữ
  /** Đợt 77d: POST /classes/:id/sua-ca-lop/dan — đọc vùng dán, không ghi; đo trong prDot77d 77d-18. */
  danCaLop: 18,   // đo 8 câu, không tăng theo số HV → 8 + 10
  /** LO-TRINH-THEO-HV: POST /cycles/:id/lo-trinh/hoan-tac — daoLai một bản ghi + nhật ký. */
  /** PR-12 B5-07: PATCH /cycles/:id { startWeek } có Hoàn tác (Sửa thông tin) — đường `doiTuanBatDau` + chụp `ghi_dao` 6 bảng của MỘT lộ trình; đo trong prDoiMoc DM-7. */
  doiTuanBatDauHoanTac: 156,   // đo PR-12: 120 câu, 326 dòng (lớp mới, dời cả 3 MT; cùng ca không chụp 98 câu → chụp + 22) → max(120 + 10, ⌈120 × 1,3⌉)
  /** PR-12 B5-07: POST /cycles/:id/tuan-bat-dau/hoan-tac — quyền + daoLai một bản ghi + nhật ký; đo trong prDoiMoc DM-7. */
  hoanTacTuanBatDau: 41,   // Đợt 53c: 36 → 41 (đo 41), tính lại hạn chấm (`ghiSoTheoDao`) một lần cho mọi MT vừa về tuần cũ
  /** Đợt 52: POST /cycles/:id/target-revision · /mon-dang-ky (HV nhiều Case mở nhất) có Hoàn tác, và hai đường …/hoan-tac; đo trong prDot52 D52-2. */
  doiTargetHoanTac: 45, hoanTacTarget: 24, doiMonHoanTac: 414, hoanTacMon: 77,   // đo 34 · 14 · 318 · 59 câu → max(đo + 10, ⌈đo × 1,3⌉)
  /** N351: GET /cycles/:id/mt-se-doi · GET /classes/:id/progress/mt-se-doi (cả lớp, câu không theo số HV); đo trong prDot10b Dot10-10g. */
  xemMtSeDoi: 18, xemMtKhaiGiang: 15,   // đo 15 · 12 (lớp 6 HV) → + 3
  /** PR-12 K5-13: POST /ke-hoach-test/dot từ hộp kỹ năng luôn `hoanTac` — dời một kỹ năng MT1 + chụp `ghi_dao`; đo PR-12: 115 câu (không chụp 83) → ⌈115 × 1,3⌉. */
  dotCoHoanTac: 150,   // đo PR-12: 26 câu, 20 dòng → max(26 + 10, ⌈26 × 1,3⌉)
  hoanTacDoiLoTrinh: 36,   // Đợt 53c: 31 → 36 (đo 36), tính lại hạn chấm một lần cho mọi MT như `hoanTacTuanBatDau` · đo 21 câu, 14 dòng → max(21 + 10, ⌈21 × 1,3⌉)
  /** PC-GV-A: POST /phan-cong/luu 8 lớp (trần một lần lưu) mỗi lớp một ô + 1 Case + 1 PA chuyển, hôm nay — lõi chung (kiểm + ghi_dao + áp + chuyển + nhật ký); đo trong prPhanCongGv. */
  luuPhanCong8Lop: 236,   // Đợt 70 (N569, N570): 210 → 236, đo 204 → 230 — việc, tin của Admin và đường mở tin cho cả lần lưu: đọc việc, tin, vai một lần, ghi việc + tin một lượt; 0 câu theo số lớp · 43b: đo trong một request 204 — Case đổi chủ ngay trong lần lưu, một lần cho cả lô (chốt người vừa xong + ghi lô), không theo số lớp hay số Case · Đợt 36b: +1 câu CỐ ĐỊNH (bỏ dòng phân công không đổi khỏi bản ghi Hoàn tác), đo 178 → 179 · Đợt 32d (N464): +2 câu CỐ ĐỊNH cho cả lần lưu (tin GV cũ thôi dạy, `dongBoTinThoi`), đo 176 → 178, một lượt mạng · Đợt 13 (N367): đo 172 — một tin mỗi người nhận việc cho cả lần lưu (đọc theo lô + ghi tin), không theo số lớp · LUU-PC-LO: đo 127 câu (trước gom theo lô: 241, ~30 / lớp; nay ~16 / lớp, phần còn lại chủ yếu là câu GHI mỗi lớp) → max(127 + 10, ⌈127 × 1,3⌉)
  /** PC-GV-A: POST /phan-cong/hoan-tac cả lô 8 lớp trên (daoLai đọc / xoá theo lô, bỏ dòng không đổi). */
  hoanTacPhanCong8Lop: 97,   // Đợt 70 (N569): 82 → 97, đo 82 → 93 — dừng việc, gỡ tin của Admin cho cả lô, 0 câu theo số lớp · 43b: đo 78 — bản chụp có thêm mốc đổi chủ, lịch sử Case (cố định) · Đợt 52: +1 câu CỐ ĐỊNH cho cả lô (lớp nào đã kết thúc → hỏi Mở lại lớp), đo 75 → 76 · Đợt 37a: +1 câu CỐ ĐỊNH cho cả lô (`coNguoiGhi`: việc vừa sinh đã có người ghi), đo 74 → 75 · Đợt 36b: +10 câu CỐ ĐỊNH cho cả lô, không theo số lớp (8 ghi lại sổ nghĩa vụ + 2 kiểm luật sau khi đảo), đo 64 → 74 · GV-1 (N58, rà PTA E): +2 câu CỐ ĐỊNH — người theo dõi `gvcn` tính lại theo GVCN sau khi đảo (UPDATE + DELETE cho cả lô, không theo lớp) · đo 47 câu (trước 68) → max(47 + 10, ⌈47 × 1,3⌉)
  /** OV-15f: PUT /hoc-vien-lop/lich-thi/:cycleId (kết luận + ghi chú: quyền, đọc / ghi 5 cột lich_thi_*, nhật ký) */
  luuLichThi: 24,   // đo 14 câu, 11 dòng → max(14 + 10, ⌈14 × 1,3⌉)
  /** OV-15f: POST /hoc-vien-lop/xuat mẫu "Theo dõi SOS" cả lớp MB FT 101 (quyền theo lớp, dangSos, Case của các em trong tệp). */
  xuatDanhSachSos: 140,   // đo 107 câu, 4 653 dòng (99 em: quyền theo lớp, dangSos, Case của các em trong tệp) → max(107 + 10, ⌈107 × 1,3⌉)
  /** PR-VN4: Huỷ cả lượt (`huyLuot`) lượt nặng nhất trên dữ liệu cuối run.ts — trước 223–341 câu (bản chính 329): Huỷ điểm từng ô qua `saveScore`. */
  huyCaLuot: 120,
  /** PR-OV4a: Khôi phục lượt (`reopenAttempt` đưa bản cất về: lượt, lịch, điểm, Case / PA / Phối hợp / tín hiệu) — lượt nặng nhất trên dữ liệu cuối run.ts. */
  khoiPhucLuot: 186,   // N239: lượt nặng nhất (161, tuần cũ đảo thứ tự MT) về "Chưa xếp lịch" + tính lại kết quả như N130 — đo 176 → 176 + 10; trước: OV-13l: đo 118 câu (273 lượt; lượt nặng nhất đưa về 12 Case — em chuyển FT → FT giữ lộ trình) → max(118 + 10, ⌈118 × 1,3⌉); trước 81 → 106
  /** OV-7b: POST /followups/:id/sua — sửa lần ghi Kết quả PA gần nhất: đảo hệ quả cũ + chạy lại `updateResult` (Kết thúc → Tiếp tục) trong một giao dịch, trả Case. */
  suaKetQua: 130,   // Đợt 39b (A10): chụp trước, sau của 14 bảng để hoàn tác lần sửa, đo 120 câu / 20 đến 30 lượt mạng; trước: 97. N219 A5: rà A2 thêm `chuNghi` / `caseDangGiu` + `giuMatVai` ở `suaDuocCase` — main 92 / 71 → nhánh 96 / 75 câu (sửa đảo / sửa chữ, OV7b-11); đường ghi ít dùng. Trước: 95 — đo 73 câu (~40 là `caseDetail` trả về) → max(73 + 10, ⌈73 × 1,3⌉)
  /** OV-7b: cùng đường, chỉ sửa chữ (giữ lựa chọn) — cập nhật dòng, không đảo. */
  suaKetQuaChu: 107,   // Đợt 39b: như trên, đo 97 câu; trước: 76. đo 58 câu (gồm kiểm quyền PA) → max(58 + 10, ⌈58 × 1,3⌉)
  /** OV-7b: GET /followups/:id/sua — điền sẵn form Sửa kết quả (PA như trước lần ghi, giá trị cũ, câu chặn). */
  moSuaKetQua: 18,   // đo 8 câu → max(8 + 10, ⌈8 × 1,3⌉)
  /** OV-13b: POST /interventions/:id/de-xuat-doi-pa — PA mới chờ duyệt + thẻ "Đề xuất PA" + PA gốc trỏ PA mới, trả Case. */
  /** SOS-TAM-PA: POST /interventions/:id/giu-pa-gv — kiểm (trước + trong giao dịch) + thẻ `giu_pa_gv` + PA quy chế trỏ PA GV + nhật ký, trả Case. */
  giuPaGv: 145,   // đo 111 câu (~40 là `caseDetail` trả về) → max(111 + 10, ⌈111 × 1,3⌉)
  deXuatDoiPa: 123,   // đo 94 câu (~40 là `caseDetail` trả về) → max(94 + 10, ⌈94 × 1,3⌉)
  /** OV-13b: POST /followups/:id/hoan-tac — đảo lần ghi kết quả vừa lưu (như Sửa đảo) + rút đề xuất cùng lần, trả Case. */
  /** OV-13k: PUT /attempts/:id/scores/speaking/phu-trach — nhận xét GV phụ trách + nhóm ô S, nhật ký, đồng bộ nguyên nhân Case MT. */
  nhanXetPhuTrach: 22,   // đo 12 câu → max(12 + 10, ⌈12 × 1,3⌉)
  hoanTacKetQua: 108,   /* PR-79 (N284) +1: việc con giao tay của tuyến (`themViecCon`) */ /* PR-64 (K5) +1: chữ kết quả vừa đảo thành nháp PA (một UPDATE) */   /* PR-39 N244 ④ +1: caseDetail đọc tệp mọi PA một câu (`tepCuaNhieu`) */ /* PR-20b K2-08 +2: caseDetail trả về đếm bước tuyến SOS (demBuocSos, chỉ khi HV đang SOS, không nạp lại phạm vi) */   // N219 A5: như suaKetQua — main 97 → nhánh 101 câu (OV13b-8). Trước: 99 — đo 76 câu → max(76 + 10, ⌈76 × 1,3⌉)
  /** VIEC-SAU-LOGIC: DELETE /followups/:id — xoá MỘT kết quả PA (gần nhất: PA về trước lần ghi) vào Thùng rác + nhật ký; không trả Case. */
  xoaKetQuaPa: 45,   // đo 34 câu (kiểm quyền + thẻ chờ trong giao dịch) → max(34 + 10, ⌈34 × 1,3⌉)
  /** SV-BAI-LOP-2: POST /interventions/:id/hoan-tac-them — gỡ PA vừa thêm (như Xoá PA) + nhật ký, trả Case. */
  hoanTacThemPa: 106,   // đo 81 câu (~40 là `caseDetail` trả về) → max(81 + 10, ⌈81 × 1,3⌉)
  /** HOAN-TAC-XN: POST /interventions/:id/hoan-tac-xac-nhan · /cases/:id/hoan-tac-xac-nhan · /cases/:id/hoan-tac-xac-nhan-s — trả nguyên trạng trước xác nhận + nhật ký, trả Case. */
  hoanTacXacNhanPa: 110,   // đo 84 câu (~40 là `caseDetail` trả về) → max(84 + 10, ⌈84 × 1,3⌉)
  hoanTacXacNhanCase: 114,   // đo 87 câu (~40 là `caseDetail` trả về) → max(87 + 10, ⌈87 × 1,3⌉)
  hoanTacXacNhanCaseS: 103,   // đo 79 câu (~40 là `caseDetail` trả về) → max(79 + 10, ⌈79 × 1,3⌉)
  /** RKC-2b ③: POST /interventions/:id/result lần đầu trên PA quy chế chờ = Xác nhận PA + ghi KQ (một giao dịch) · PATCH /cases/:id trên Case chưa xác nhận = Xác nhận Case. */
  ghiKqXacNhanNgam: 153,   // đo 117 câu (riêng hai bước 194) → max(117 + 10, ⌈117 × 1,3⌉)
  suaCaseXacNhan: 132,   // đo 101 câu → max(101 + 10, ⌈101 × 1,3⌉)
  /** BO-QUA-XEP-MT: POST /my-work/bo-qua — đọc lại MỘT PA (câu `moc:` + id), kiểm quyền, ghi 3 cột + nhật ký trong một giao dịch. */
  boQuaViec: 20,   // trần đặt trước khi đo — sửa theo số đo
  /** NHAP-KQ-PA: PUT /interventions/:id/nhap — đọc PA + Case (quyền), một UPDATE, một nhật ký; không trả Case. */
  luuNhapKetQua: 18,   // đo 8 câu → max(8 + 10, ⌈8 × 1,3⌉) · TU2-1: nháp có phần Tutor (a, b, dòng Tutor) — cùng số câu
  /** TU2-1: POST /interventions/:id/result PA Tutor, dòng chọn GV chưa có dòng danh bạ (kiểm GV + tạo dòng tutors trong giao dịch), trả Case. */
  ghiKetQuaTutor: 106,   // đo 81 câu (~40 là `caseDetail` trả về; GV mới: + kiểm GV + tìm / tạo dòng tutors = +4 câu so với tutor danh bạ) → max(81 + 10, ⌈81 × 1,3⌉)
  /** HAN-BAO-PH (UI-1): POST /y-thuc/bao-ph/:id/han — đọc việc + quyền + Tạm dừng, so-và-đổi `han_chon`, lịch sử, nhật ký, trả `xemViecBaoPh`. */
  suaHanBaoPh: 36,   // Đợt 96 (N637): +2 — đọc việc + tin chưa đọc của đúng ô để báo người phụ trách, người theo dõi · Đợt 33c (N470): +1 — tập vai (TVV còn vai mới theo dõi), nhớ theo request · Đợt 10 (N326): 28 → 33 — bảng giờ hạn; đo NGOÀI request nên không nhớ, request thật +1 (Dot10-2m) · N287 +1: quyền xem HV khi lọc nội dung cho người ngoài phạm vi (`branchesOfStudent`, request thật nhớ theo bảng) · PR-39 +2: panel trả `nhanTraLai` (người nhận theo luật `nguoiNhanTraLai` + tên) cho hộp Trả lại cả lần · đo 12 câu → max(12 + 10, ⌈12 × 1,3⌉) · PR ① (N167, PTA rà: gộp trước): đo 20 → 25 — chuông người theo dõi mặc định (`nhanMacDinhBaoPh`): 1 câu (lớp + GVCN + việc chính + lịch sử bỏ, từ dòng đã đọc, không đọc lại việc) + 4 câu nạp vai / phân công CHỈ khi gọi ngoài request (không mốc → không nhớ; request thật dùng nhớ tiến trình) → đo + 1
  /** HAN-BAO-PH (UI-1): POST /phoi-hop-sos/:id/han — meeting CX, như trên (trả một việc phối hợp). */
  suaHanPhoiHop: 23,   // Đợt 96 (N637): +1 — tin chưa đọc của đúng ô hạn · đo 12 câu → max(12 + 10, ⌈12 × 1,3⌉)
  /** POST /notifications/doc-het — một câu UPDATE (S6F-a 10e) + phiên/quyền. PR-Dọn (9d): trần đặt sau khi đo. */
  docHet: 19,   // đo 9 câu → max(9 + 10, ⌈9 × 1,3⌉)
  /** N235: POST /notifications/xem-chuong (mở chuông → số "(n)" về 0) · POST /notifications/:id/danh-dau — một câu UPDATE + phiên / quyền, như docHet. */
  xemChuong: 14, danhDau: 14,   // đo 4 câu mỗi đường → max(4 + 10, ⌈4 × 1,3⌉)
  /** DON-LUONG K42a (rà sâu #742): GET /notifications/trang của người ~500 thông báo, lúc mở và lúc Xem thêm (N638) — câu + dòng trả về. */
  chuong500: 19, chuong500Dong: 262,   // Đợt 23: trang 50 → 200 dòng (web gộp), đo 201 → ⌈đo × 1,3⌉ · đo 30/10: 9 câu, 53 dòng trả về (lượt 2 quét ~18 dòng thay vì cả 500) → max(đo + 10, ⌈đo × 1,3⌉) câu, max(đo + 50, ⌈đo × 1,3⌉) dòng
  /** POST /intake/commit — 35 em lớp FT (lịch MT mặc định, có em "Đã thi tới MT", ngày thi, tuần riêng). Trước PR-TOC 1949, sau 44 (49 sau gộp PR-MON + rà #121: đọc chương trình lớp, đọc lại khoá trong giao dịch). */
  themHocVien35FT: 87,   // S3 L32 (HV mới BẬT mặc định): + việc chính "HV mới" + việc con GVCN / BPXL Nhận thông tin — tạo, theo dõi, chuông theo LÔ, CỐ ĐỊNH (không theo số em) — đo 84, trần đo + 3 · SỔ NGHĨA VỤ (09/11): +≤ 12 câu — ghi sổ MỘT lô trước COMMIT (không theo số em); đo 61
  /** POST /classes/:id/transition — cả lớp thường (≥ 20 em) sang FT, mỗi em có lịch MT mặc định. Trước PR-TOC 1505, sau 124 → 128 sau rà #121 (32 em, gồm đóng Case mở của em có sẵn — S17). */
  /** POST /classes/:id/transition RA LỆNH cho cả lớp thường (≥ 20 em) — PR-CT (Q30-1) chỉ ghi lệnh theo lô, không chuyển. Trần đặt sau khi đo (Task 3). */
  /** OV-3b: PUT /classes/:id/lo-trinh-nhap — nháp cả lớp thường theo lô (em · lệnh · lớp đích · một câu ghi + nhật ký), không theo số em. */
  luuNhapCaLop: 40,
  raLenhCaLop: 133,   // Đợt 70 (N569, N570): 119 → 133, đo 133 (đã gộp từ 140) — việc, tin của Admin và đường mở tin, một lần cho cả lớp (70-6d: 1 và 30 HV bằng nhau) · Đợt 22b: 111 → 119 — chụp để Hoàn tác cả lượt, 8 câu cố định mỗi lô (20 và 40 HV cùng 127) · Đợt 13: 109 → 111 — GV bộ môn nhận chuông Bàn giao, đọc một lần cả lô · Đợt 7 · Việc 2: + câu đọc ghi đè Nhập điểm (`ghiDeHieuLuc`, nhớ theo request): 108 → 109 · Đợt 2 (PR-87 / PR-90), N305 ②: 105 → 108 — tin Bàn giao / Nhận thông tin cho người giữ việc: đọc lệnh · GVCN lớp nguồn · người được giao (một lần cả lô), ghi một tin mỗi NGƯỜI NHẬN, không theo số HV; đo 108 · PR-84 (N291): đóng đề xuất GVCN đang chờ ngay trong lượt lưu (một câu đọc mỗi lô), sau gộp PR-75 đo 102, trần đo + 3 · N204 H1 + H3 (11/12): khung một lần chuyển — tạo khung cần biết tuyến lô còn bước mở, gồm bước Bàn giao môn (`viecBanGiao` lớp nguồn ~6 câu, một lần mỗi lô) — đo main 94 → 98, trần đo + 3 · S3 L30: + việc chính "Chuyển lớp" theo LÔ (đọc việc chính · mã · ghi việc · học viên · theo dõi · audit — cố định, không theo số em) — đo 94, trần đo + 3 · LPB-0 (N73): + việc TVV Trao đổi với PH · Chuyển lớp + việc BPXL Nhận thông tin theo LÔ (cố định, không theo số em: 1 em → 8 em +3 câu, prLpb0 LPB-13) — đo 86, trần đo + 3 · SỔ NGHĨA VỤ (09/11): +12 — một lô ghi sổ trước COMMIT, đo 68. OV-3b: + tiến độ lớp nguồn (tuần Final → hạn bàn giao `hanBanGiaoLenh`) + xoá nháp cùng tx — đo 61, CỐ ĐỊNH (không theo số em), trần đo + 3. PR-CT2 (§8): + 1 câu đọc bài Final ĐỦ điểm / có Mini Test của lô (dongBoCheTaiFinal — không em nào thì dừng sau câu đó) — đo 52, trần đo + 3. Trước đó: đo 20 câu (41 em) → max(20+10, ⌈20×1.3⌉) = 30; PR-LCa: + đồng bộ Lộ trình tiếp theo (đọc LTT + khoá, ghi LTT/Hành trình/nhật ký, tạo MT0 Lên FT theo lô) — đo 27 → 49, +22 câu CỐ ĐỊNH (LC-i: không theo số em); PR-LCa (T3): chỉ đọc khoá khi có Lên FT chưa ghi Target → đo 48, trần đo + 3
  /** LPB-0 (N73): GET /giao-viec/nhan_tin/:id (khối giao việc + bảng em + chuỗi chấm từng em, 9 em) · POST /giao-viec/nhan_tin/:id/xac-nhan — đo trong prLpb0 LPB-13. */
  xemNhanTin: 24, xacNhanNhanTin: 33,   // N204 H1 + H3 (11/12): Xác nhận đồng bộ khung một lần chuyển — tuyến lô + bước Bàn giao môn (`viecBanGiao` 6 câu · lô 1 · tên GVBM 1, chỉ đường ghi chuyển lớp) — đo 30 (main 22), trần đo + 3 · panel +1 `khungChinh` (đo 19, main 18) · đo 14 (1 em = 9 em) · 15 → max(đo + 10, ⌈đo × 1,3⌉)
  /** PR-CT2 (§8): ra lệnh Lên cả lớp thường 10 em đã đủ điểm Final → sinh bổ trợ sớm theo lô (Case · PA · Mini Test · chuông · Hành trình). */
  raLenhSinhBoTro: 122,   // Đợt 70: 108 → 122, đo 122 (đã gộp từ 130) — như `raLenhCaLop` · Đợt 22b: 100 → 108 — như `raLenhCaLop` · Đợt 13: 97 → 100 — như `raLenhCaLop` · Đợt 10 (N333): 96 → 97 — hạn việc Nhận thông tin theo tuần vào lớp, MỘT câu mỗi lô (10 và 20 HV cùng +1) · Đợt 2 (PR-87 / PR-90), N305 ②: 93 → 96 — tin Bàn giao / Nhận thông tin như `raLenhCaLop`; đo 96 · PR-84 (N291): đóng đề xuất GVCN đang chờ (một câu đọc mỗi lô), sau gộp PR-75 đo 90, trần đo + 3 · S3 L30: + việc chính "Chuyển lớp" theo LÔ (cố định) — đo 86, trần đo + 3 · LPB-0: + việc liên phòng ban theo lô (cố định) — đo 73, trần đo + 3 · OV-3b: + 9 câu cố định (tiến độ lớp nguồn + xoá nháp) → đo 61, trần đo + 3. Trước: đo 51 (10 em có Case Giữa khoá nhận PA — `dongBoTrangThaiCaseLo` theo lô; từng Case: 59), trần đo + 3
  /** PR-CT2 (§8): đổi lệnh 10 em Lên → Học lại → huỷ bổ trợ chưa ai đụng THEO LÔ (đóng Case, huỷ PA, xoá Mini Test / chuông / Hành trình). */
  doiLenhHuyBoTro: 109,   // Đợt 71h2: 108 → 109 — như `chuyenTuanSauDe`, 3 và 12 HV cùng +1 · Đợt 70 (N569, N570): 98 → 108, đo 108 (đã gộp từ 113) — đọc việc, tin sẵn có rồi sửa việc, tin của Admin một lần cho cả lô · Đợt 67b: 96 → 98 — tin Trao đổi với PH chưa đọc của TVV đổi theo lớp, tuần mới: một câu đọc, một câu ghi mỗi lô, đo 98 · Đợt 22b: 88 → 96 — như `raLenhCaLop` · Đợt 10 (N333): 87 → 88 — như dòng trên · Đợt 2 (PR-87 / PR-90), N305 ②: 82 → 87 — gỡ tin của lớp đến cũ + tin cho người giữ việc mới, cố định mỗi lô; đo 87 · PR-84 (N291) + 4 câu cố định mỗi lô: tin người ra quyết định cũ, đếm lại tin "Sắp nhận" của lớp đến cũ (đọc + sửa), mô tả việc chính — đo 79, trần đo + 3 · PR-39 N255 +1: huỷ lệnh tính lại khung lệnh cũ cùng HV + lớp nguồn (một câu tìm lệnh cũ) · LPB-0: + việc liên phòng ban theo lô (em rời bảng lớp đích cũ, việc lớp đích mới — cố định) — đo 71, trần đo + 3 · OV-3b: + 13 câu cố định (tiến độ lớp nguồn + xoá nháp + phiếu làm lại khi đổi hướng) → đo 65, trần đo + 3. Trước: đo 52 (10 em có Case Giữa khoá giữ, chỉ huỷ PA + mốc — đồng bộ trạng thái theo lô; từng Case: 70), trần đo + 3
  chuyenCaLopSangFT: 335,   // Đợt 62f (N540): 332 → 335 — bài chưa tới của khoá cũ: tìm, huỷ, ghi nhật ký lịch, ba câu cho cả lô, không theo số HV · Đợt 50b-2: 331 → 332 — tên riêng bài cuối của lớp, một câu cho cả lô · Đợt 39b-4: 330 → 331 — `kyMoiKhiDoiLop` so hạn với hôm nay, đọc ngày của bản mẫu (`demo_config`); bản chính 0 câu · Đợt 39b-3: 329 → 330 — `kyMoiKhiDoiLop`, một câu cho cả lô · Đợt 49a (N503): 328 → 329 — tìm người nhận tin theo phân công hôm nay, đọc ngày của bản mẫu (`demo_config`); bản chính 0 câu · N335: 318 → 328 — tuần Final của lớp + MT0 của HV, đọc một lần cho cả lô; thi hành chạy ngoài request nên không có bộ nhớ dùng chung. CỐ ĐỊNH, không theo số HV · Đợt 7 · Việc 2: + câu đọc ghi đè Nhập điểm (`ghiDeHieuLuc`, nhớ theo request): 317 → 318 · Đợt 2 (PR-87 / PR-90), N302: 314 → 317 — đối chiếu nhắc nhở và gỡ tin vi phạm của TVV khi HV đổi lộ trình: 3 câu CỐ ĐỊNH cả lô; đo 317 · N219 A1 (N215): +2 câu CỐ ĐỊNH cho cả lô — `rutBaoPhRoiLop` sau chuyển cả lớp + khi lớp kết thúc (`dongLopNeuHet`), mỗi lần một SELECT, không có nguồn thì không ghi → đo 314.  N182 mở rộng (S8): +1 câu CỐ ĐỊNH cho cả lô — `ghiBanChup` đọc MT chưa điểm của các lộ trình vừa đóng (`huyMtLoTrinhDong`, theo lô) → đo 312.  Rà #2683: thả Case theo lô + `kyCuoiXong` 4 → 2 câu → đo 331 → 311.  N140 (A1): HV có Case có chủ của chương trình cũ — đọc kỳ cuối GV cũ (`kyCuoiXong`, 4 câu) + ghi dòng giữ (`henChuyenCase`) mỗi HV đó (đo 20 HV: +22) → đo 331; ponytail: gom cả lô nếu lớp đông.  N83 (PTA 01/12): +2 câu CỐ ĐỊNH cho cả lô — đọc bước tuyến Case quá hạn trước ngày chuyển (`caseCoBuocQuaHan`, một lượt mỗi ngày chuyển, không theo số em) → đo 309.  logic-cham-case PR2 (PTA rà #2377): +3 câu CỐ ĐỊNH cho cả lô — điền mốc PA quy chế theo lịch MT mặc định mới ngay trước COMMIT (`henDienMoc`: em của lượt + PA quy chế + PA Bổ trợ, một lần) → đo 307.  TD-HEAD-CX (21/11): +2 câu CỐ ĐỊNH cho cả lô — đồng bộ người theo dõi Head / CX của Trao đổi với PH về vi phạm theo chi nhánh mới (`theoDoiVaiBaoPh`: DELETE + INSERT … SELECT) → đo 302. GV-1 (N58): +4 câu CỐ ĐỊNH cho cả lô — phần Meeting còn mở theo chi nhánh mới (UPDATE) + người được giao hết vai (SELECT UNION ALL; ghi chỉ khi có) + người theo dõi `gvcn` theo GVCN lớp mới (UPDATE + DELETE) → đo 299. SỔ NGHĨA VỤ (chủ SP 10/11): +8 câu CỐ ĐỊNH — đặt lại hạn việc tuyến Case của Case đổi chủ theo lớp mới (một lần cho lô: đọc Case + PA + 3 câu việc mở + UPDATE theo cột + INSERT nhật ký) → đo 293. DON-LUONG K8: +18 câu GHI (không đọc thêm — kiểm "còn dạy" nằm trong câu `ganChuCaseThieu`) — 6 Case có chủ ở lớp thường mà lớp FT đích không có GV đó → đổi chủ theo lớp mới (UPDATE + lịch sử + chuông mỗi Case) → đo 283; P8 MON-DANG-KY: +1 câu CỐ ĐỊNH — lượt MT mặc định vừa tạo theo môn đăng ký (`apMonChoLuotMoi`, một UPDATE cho cả lô) → đo 265; CV-LOI: +1 câu CỐ ĐỊNH — gán chủ Case chưa có người phụ trách của cả lô theo lớp mới (`ganChuCaseThieu`, một SELECT; 0 Case thì không ghi) → đo 264; PR-TK: +21 câu CỐ ĐỊNH (không theo số em) cho `ghiBanChup` — bản chụp lộ trình đóng, ghi theo lô một lần mỗi lý do → đo 253 → 263; PR-LUI-b: +1 câu mỗi em có Case đóng (chụp PA để Hoàn tác Kết thúc học mở lại đúng) → đo 225 → 232; PR-LT2b (4, 5): đọc Final Test cả lớp + Case/PA bổ trợ theo lô sau chuyển (đo 214; gốc 200, +7 %) → 224; PR-HVL (10): bộ demo H2 thêm 2 em vào MB FOU 12 (một em có 2 Case đóng theo S17, một em có bài Final Test 4 điểm) → đo 191; trần theo dữ liệu, không phải chậm đi của đường
  /** POST /ke-hoach-test/hang-loat `xemTruoc` — cả lớp MB FT 101 (63 em trong bộ đo), MT3, 4 kỹ năng tuần tới (PR-XLMT, rà #126). Đo 78 câu. */
  xemTruocXepLichMt: 114,   // PR-LT2b (10): bộ demo D13 thêm 2 em vào MB FT 101 (+3 câu/em) → đo 111; PR-HVL (10): bộ demo H1 thêm 1 em vào MB FT 101 (+3 câu/em) → đo 105
  /** GET /my-work?nguoi=tat-ca (QL) khi 30 PA "đến lúc thi" chưa có ngày thi (PR-S3F, rà cuối đợt 3). Trước 63 → 147 câu; ngày thi + tuần MT kế tiếp nay lấy trong câu chính. Đo 70 câu (68 khi không có PA) → trần max(sau+10, ⌈sau×1.3⌉) = 91. */
  congViec30PaChuaNgayThi: 94,   // PR-Pb2-b: bộ demo D18 (+12 em, Case Progress Test FOU 14) sau ×3: đo 90 câu không PA → 93 câu với 30 PA (vẫn chỉ +3, không tăng theo PA)
  /** POST /xuat-mt — Quản lý xuất cả chi nhánh MB, MT1–MT8, cột đầy đủ, SAU khi nhân dữ liệu ×3 (PR-XUAT). Phải KHÔNG tăng theo số lượt (một câu lượt + các câu lô của loadBundle). Đo 16 câu / 550 lượt → trần max(sau+10, ⌈sau×1.3⌉) = 26. */
  xuatMtChiNhanh: 26,
  /**
   * GET /my-work (GVCN) và /my-work?nguoi=tat-ca (QL) khi toàn hệ thống có thêm 30 nhóm PA bổ trợ đang chạy + 30 nhóm chờ nộp kế hoạch
   * (PR-S5F-b). Trần là số câu TĂNG THÊM so với trước khi chèn 60 nhóm. Trước sửa: GVCN +88, QL +119 (`quyenBoTro` đọc lại Case từng nhóm).
   * Sau: lọc rẻ trước, quyền từ cột đã JOIN → đo +0 / −1 → trần +10.
   */
  congViec60NhomBoTro: 10,
  /** POST /intake/commit — 30 em lớp THƯỜNG (MB FOU 12), mỗi em tự có bài Giữa/Cuối khoá còn hiệu lực (PR-LT2a M1b). Ghi theo lô: số câu không tăng theo số em. */
  themHocVien30Thuong: 81,   // S3 L32: + việc chính "HV mới" theo LÔ (cố định) — đo 78, trần đo + 3 · đo 55 câu → trần max(sau+10, ⌈sau×1,3⌉) = 72
  /** PR-SL: Sửa cả lớp — 30 em MB FT 101 đổi họ tên. Xem trước đọc theo lô (không tăng theo số em); lưu gọi `updateStudent` từng em trong một giao dịch. */
  xemTruocSuaCaLop30: 97,   // đo 74 câu (quyền theo em đọc DB) → max(74+10, ⌈74×1,3⌉) = 97
  /** PHEP-DO-LO: huỷ `LO_HANG_LOAT_EM` (8) quyết định chuyển lớp một lần (`huyNhieuLenh`, lô web gửi), cuộn lại sau đo. */
  huyNhieuLenh8: 178,   // Đợt 90b (N623): 177 → 178, đo 178 — Mô tả việc chính kể tên HV nên huỷ HV thì phải ghi lại chữ (trước: cả nhóm cùng lớp mới thì chữ không đổi) · Đợt 70 (N569, N570): 176 → 177, đo 177 — dừng việc, gỡ tin của Admin MỘT lần sau mọi lệnh; phần theo số lệnh vẫn là câu cũ · S3 L30: + Dừng hẳn việc chính mỗi lệnh (đọc việc chính · sửa · lịch sử = 3 câu / lệnh, mỗi lệnh một giao dịch như trước) — đo 166, trần đo + 10 · LPB-0 (rà PTA #2266): việc liên phòng ban đồng bộ CÙNG giao dịch huỷ mỗi lệnh (+~5 câu / lệnh: đọc lệnh + việc TVV + việc BPXL + ghi) — đo 142 → đo + 10 · đo 97 câu, 58 dòng (1 lệnh 14 câu — ~12 / lệnh, mỗi lệnh một giao dịch) → max(97 + 10, ⌈97 × 1,3⌉)
  /** PHEP-DO-LO: `ganChuCaseThieu` cho mọi em có Case mở (tối đa 500) nhiều lớp, mọi Case mở chưa chủ (`suggestCaseOwner`), cuộn lại sau đo. */
  ganChuCase500Em: 786,   // ×3: 174 em có Case mở (≤ 500), 19 lớp, 291 Case → đo 604 câu, 399 dòng (trước gom phân công theo lớp: 874 câu, 1 864 dòng; còn lại 2 câu GHI / Case) → max(604 + 10, ⌈604 × 1,3⌉)
  luuSuaCaLopMotLo: 119,   // một lô 8 em đổi họ tên: đo 91 câu → ⌈91×1,3⌉ = 119 (30 em một lần cũ: 289 câu, 7–14 s trên Turso). ponytail: lô cố định 8 em theo số em, không theo số câu — em đổi nhiều ô (tuần bắt đầu dời MT, Target) nặng hơn ~3 lần; lưới chặn cuối: dừng trước 10 s mỗi dòng (503, lô đó cuộn lại); chia lô theo ước lượng câu nếu hay gặp 503
};

/**
 * PR-S6F-b (D14): TẢI TRANG ĐẦU — các GET trang Tổng quan gọi khi mở (ghi từ log mạng trình duyệt 01/10, màn đầu 1440, ngày demo 14/09; StrictMode
 * ở dev gọi đôi `/demo/session` — không tính; CHUONG-V2: `/notifications` chỉ tải khi mở chuông, không còn trong lượt mở trang). MỖI đường một lần (`useApi` gộp GET đang bay): trước PR GV gọi `/my-work` ×2 + `/my-work/dem`
 * (= ba lần `myWork`), QL gọi `/tong-quan/quan-ly` ×2. Trần = TỔNG câu SQL của cả lượt tải.
 */
/* ponytail: danh sách viết tay, phép quét (prDonA 9e) bắt route mới; chuyển sang hằng dùng chung với web khi Tổng quan ổn định. */
export const TAI_TRANG: Record<string, { vai: Vai; urls: string[]; tran: number }> = {
  /* GD-1 (Overhaul V6): trang đầu GV = Công việc — "Lớp của tôi" dựng từ phiên + `/my-work` đã nạp (0 GET thêm); bỏ `/hai-khoi` + ô Case của Tổng quan GV
     (hai GET đó nay chỉ ở Hồ sơ GV của chính mình). LG-7: bỏ mục 'GV trang Tổng quan' (đo 109 câu / 5 GET) — người không có Công việc mở trang đầu = khung 'Lớp của tôi' rỗng, chỉ /demo/session (0 GET thêm). */
  'GV trang đầu Công việc': {
    vai: 'GVCN', tran: 63,   /* Đợt 32b +1 (lý do ở 'GVCN /my-work') · N369 +3 (`/anh-nguoi`: 1 GET mỗi lần mở app, 1 câu + 2 câu đăng nhập) · */ /* PR-20b K2-08 +3 (/my-work demBuocSos) */   // GD-1: đo 43 câu / 3 GET (Tổng quan GV cũ đo 109 câu / 5 GET) → max(43 + 10, ⌈43 × 1,3⌉)
    urls: ['/demo/session', '/anh-nguoi', '/my-work', '/yeu-cau/dem?cuaToi=1'],
  },
  /* GD-8a: trang đầu TVV = Công việc + HV của tôi — `/tong-quan/tvv/em` (em + chỉ số) thay `/tong-quan/tvv` + `/tong-quan/hoc-vien`; việc từng em từ `/my-work` đã nạp. */
  'TVV trang đầu Công việc': {
    vai: 'TVV', tran: 39,   // N369 +3 (`/anh-nguoi`) · GD-8a: đo 26 câu / 3 GET (Tổng quan TVV đo 33 câu / 4 GET) → max(26 + 10, ⌈26 × 1,3⌉)
    urls: ['/demo/session', '/anh-nguoi', '/tong-quan/tvv/em', '/my-work'],
  },
  /* OV-10c: Tổng quan TVV ("Học viên của tôi"), CX ("Số liệu"), Admin ("Mock Test") — đo bằng chính vai đó. */
  'QL trang Tổng quan': {
    vai: 'QL', tran: 147,   // TQ-QT-NHE A2: v5 kèm "Của tôi" thay GET badge `/my-work` (không nằm trong danh sách) — đo 113; trang + badge 127 → 113 · TQ-QT-NHE: đo 95 (trước 96) · NHẸ HƠN PR-3 (PTA rà #2002): `/tong-quan/v5?gon=1&kemViec=1` (bảng chỉ SOS + việc Công việc "Tất cả" cùng request) thay `/tong-quan/v5` + `/phan-tich/giao-vien` — đo 96 (trước 82) → max(96 + 10, ⌈96 × 1,3⌉) · TURSO-1211: thẻ Giáo viên `v2=1` — đo 82 (trước 108) → max(82 + 10, ⌈82 × 1,3⌉) · CHUONG-V2: bỏ /notifications khỏi lượt mở trang — đo 108 → max(108 + 10, ⌈108 × 1,3⌉) ·   // PR-Dọn (9e): đủ 15 GET lúc mở trang → đo 346 câu (trước chỉ 6 GET, đo 126) — max(346 + 10, ⌈346 × 1,3⌉)
    /* PR-Dọn (9e): đủ MỌI GET lúc mở trang (phép quét `prDonA.tests.ts` 9e bắt route mới). OV-15d (Tổng quan QL A): bỏ sáu ô số + Điểm đáng chú ý;
       thêm bảng GV (Trễ chấm). Thẻ "Chờ duyệt" (`/yeu-cau?hop=cho-duyet`) chỉ tải khi có thẻ. */
    /* OV-15h1: GET dữ liệu 4 → 2 — Lớp cần chú ý + Tuần này + Trễ chấm thành một `/tong-quan/ql`; Cần bạn quyết giữ `/tong-quan/quan-ly` (gộp khung). */
    /* UI-TONG-QUAN: Tổng quan V5 — một `/tong-quan/v5` (chỉ số + Lớp cần chú ý + Trễ chấm) · Chờ bạn duyệt dòng gọn · GV cần chú ý (bảng Phân tích GV). */
    /* NHẸ HƠN PR-3: khối Giáo viên + Lớp cần chú ý đọc Công việc "Tất cả" (`/my-work?branchId&nguoi=tat-ca`, chính URL trang Công việc) THAY `/phan-tich/giao-vien`. */
    urls: ['/demo/session', '/anh-nguoi', '/ref/branches', '/yeu-cau/dem?cuaToi=1', '/tong-quan/v5?ct=ft&gon=1&kemViec=1&cuaToi=0', '/yeu-cau?hop=cho-duyet&cuaToi=1'],   // PR-05 (B1-01): ô Chờ duyệt = phạm vi chuông
  },
  'QT trang Tổng quan (Toàn hệ thống)': {
    vai: 'QT', tran: 151,   // TQ-QT-NHE A2: như QL — đo 116; trang + badge 132 → 116 · TQ-QT-NHE: đo 100 (trước 101) → max(100 + 10, ⌈100 × 1,3⌉) · NHẸ HƠN PR-3 (PTA #1994, rà #2002): Tổng quan Quản trị Toàn hệ thống — đo 101 → max(101 + 10, ⌈101 × 1,3⌉)
    urls: ['/demo/session', '/anh-nguoi', '/ref/branches', '/yeu-cau/dem?cuaToi=1', '/tong-quan/v5?ct=ft&gon=1&kemViec=1&cuaToi=0', '/yeu-cau?hop=cho-duyet'],
  },
  'CX trang Tổng quan': {
    vai: 'CX', tran: 136,   // Đợt 77e: bảng HV cần chú ý ghi thêm đang thiếu gì, ai phải làm — đo 104 → ⌈104 × 1,3⌉ · NHẸ HƠN PR-3: `gon=1` + "Em cần chú ý" (sos23) — đo 61 (không đổi) ·   // CHUONG-V2: bỏ /notifications khỏi lượt mở trang — đo 61 → max(61 + 10, ⌈61 × 1,3⌉) ·   // RA-DOC-0611: đo 109 (trước 111) → max(109 + 10, ⌈109 × 1,3⌉)
    urls: ['/demo/session', '/anh-nguoi', '/ref/branches', '/tong-quan/hoc-vien?hop=1', '/tong-quan/v5?ct=ft&gon=1', '/my-work', '/tong-quan/hv-can-chu-y?ct=ft'],   // Đợt 77e: `hv-can-chu-y` thay `sos23` · UI-TONG-QUAN: một GET · N52: + badge `/my-work` · NHẸ HƠN PR-3: + "Em cần chú ý" (panel SOS 2–3)
  },
  /* K7-06 (PR-17): tab Ý thức / SOS của Phân tích — ô Lớp + tên lớp đang chọn dùng CHUNG một `/ref/classes` của trang (trước: tab con gọi lại, 3 lần / tab). */
  'QL Phân tích · Ý thức': {
    vai: 'QL', tran: 29,   // K7-06: đo 19 câu / 4 GET (trước: + một `/ref/classes` của tab con — 5 GET) → max(19 + 10, ⌈19 × 1,3⌉)
    urls: ['/demo/session', '/anh-nguoi', '/ref/branches', '/ref/classes?kieu=2-tuan', '/phan-tich/y-thuc?kieu=2-tuan'],
  },
  'QL Phân tích · SOS': {
    vai: 'QL', tran: 28,   // K7-06: đo 18 câu / 4 GET (trước: 5 GET) → max(18 + 10, ⌈18 × 1,3⌉)
    urls: ['/demo/session', '/anh-nguoi', '/ref/branches', '/ref/classes?kieu=2-tuan&muc=test-sos', '/phan-tich/tong-hop?ct=ft&kieu=2-tuan&theo=cn'],
  },
  'Admin trang Tổng quan': {
    vai: 'ADMIN', tran: 57,   // TOC-DO-2511c: −3 câu lặp   // TQ-QT-NHE A2: như QL — đo 45; trang + badge 50 → 45 · NHẸ HƠN PR-3: `/tong-quan/v5?gon=1&kemViec=1` thay Mock Test + Lịch sắp tới — đo 41 (trước 46) ·   // CHUONG-V2: bỏ /notifications khỏi lượt mở trang — đo 46 → max(46 + 10, ⌈46 × 1,3⌉) ·
    urls: ['/demo/session', '/anh-nguoi', '/ref/branches', '/tong-quan/v5?ct=ft&gon=1&kemViec=1&cuaToi=0'],   // NHẸ HƠN PR-3 ([XM-P3-3]): bỏ khối Mock Test + Lịch sắp tới
  },
};

/** CV-M2b (PTA 02/12): `GET /my-work/vua-xong` — chỉ khi mở mục "Vừa xong 7 ngày" (`viecXongCn` + chi nhánh). */
export const TRAN_VUA_XONG = 30;   // đo hàm 10–13 câu mỗi vai (đường + phiên 13–14 — TRAN) · VX-DU: 14–20 (+ Kết quả PA, chấm, việc tay) — max(đo + 10, ⌈đo × 1,3⌉)

/**
 * Đợt 21 Việc 5 (N399): trần LƯỢT MẠNG một lần ghi qua Turso (giao dịch gộp `ghiGop`), đo ở prDot21a trên Turso giả. Ô điểm: mục tiêu ≤ 25 (đo 10–25; trước 88–168).
 * Lưu phân công một lớp (đo 50–60) và chuyển lớp một HV (đo 89–129) không có mục tiêu cứng: trần = số đo cao nhất + khoảng 15 %.
 */
/* Đợt 41b: +1 lượt khi điểm sinh SOS, hỏi GVCN đã chọn chưa sau khi vừa ghi bước phối hợp (oDiem 25 → 26). */
/** Đợt 81a: PUT /regular/classes/:classId/tong-cau (đọc đúng lưới của bài để hỏi quyền, một câu ghi, nhật ký) · GET /regular/attempts/:id?tong=1 so với không hỏi tổng; đo ở prDot81a: lưu 24 câu (riêng mở lưới 23), thêm 3 câu. */
export const TRAN_TONG_CAU = { luu: 28, them30: 3 };
export const TRAN_LUOT_GHI = { oDiem: 26, phanCong: /* 43b: Case, PA đổi chủ ngay trong lần lưu (trước: lúc GV mới bấm nhận), hai câu đổi chủ phải có kết quả mới tính hạn tiếp; đo 73 đến 75 (trước ≤ 72). Đợt 61 ý 28: + 1 câu tìm phiếu cũ còn góp ý của GV cũ để không mất chữ; đo 77. Đợt 70 (N569, N570): việc và tin của Admin, sáu lượt nối nhau (đọc cặp đổi · đọc việc, tin, vai · sinh việc · tin · người của việc chính · đường mở tin), không theo số lớp (70-4c); đo 82 đến 84 */ 84, chuyenLop: 150,
  /* Đợt 28a Việc 2 (N437), đo ở prDot28a. */
  baoCaoPh: 5,
  /* Lưu lịch Test: mỗi kỹ năng ghi xong phải đọc lại hai lần (thứ tự MT, cờ còn ô chờ) nên không xuống dưới số này nếu không đổi thứ tự ghi. */
  lich: { 'một kỹ năng': 16, 'cả đợt': 24, 'có Hoàn tác': 30, 'kèm ghi chú': 27, 'bỏ một kỹ năng': 17, 'bỏ có Hoàn tác': 24, 'đưa lại': 17, 'kéo lượt sau': 20, 'xếp MT mới': 18, 'áp đề xuất': 27, 'xếp bài lớp thường': 54 },
  /* Bước tiếp: trần = số đo cao nhất. Mỗi Case đưa vào / trả khỏi Thùng rác tốn 3–8 lượt (cần id mới, cần biết dòng còn không); đổi lớp ngay là cả lần chuyển lớp + chụp Hoàn tác. */
  /* Đợt 39d (N499 ⑩): báo người theo dõi việc chính đọc thêm hai câu nối nhau: người của việc chính, ai còn làm (buocTiep Hoàn tác 79 → 81, viecTay cập nhật 19 → 20). */
  /* Đợt 62i (N543): hẹn giao việc, báo người ngay lúc lưu; huỷ hẹn dừng việc, gỡ tin, chụp để khôi phục (hẹn 9 → 15, Huỷ hẹn 12 → 17). */
  /* Đợt 70 (N569, N570): việc, tin của Admin và đường mở tin (đổi 52 → 53, đổi lớp ngay 95 → 100, Kết thúc 53 → 61, chuyển lớp tuần sau 59 → 66, ngay 94 → 100); đọc gộp một lượt, không theo số HV. */
  buocTiep: { 'chọn': 75, 'Hoàn tác': 81, 'đổi': 53, 'hẹn': 15, 'Huỷ hẹn': 17, 'đổi lớp ngay': 100, 'Hoàn tác đổi lớp': 32, 'sửa ô': 24, 'gửi lại': 8 },
  /* Xác nhận PA: trần = số đo cao nhất. Câu trả lời là cả Case, đọc trong giao dịch (7–9 lượt đọc nối nhau); Thay / Giữ đọc lại PA và lịch sử vừa ghi. */
  /* Đợt 41b: +1 lượt đọc trước COMMIT, xét tin "GV đã chọn xong PA" cho TVV (33 → 34). */
  xacNhanPa: { 'xác nhận': 25, 'mở lại Case': 34 },
  /* Sửa Case: trần = số đo cao nhất, phần lớn là đọc lại cả Case để trả lời. Đổi kỹ năng còn chốt người lúc xong của cả chi nhánh (`chotTruocDoiNguoi`). */
  suaCase: { 'sửa': 20, 'không đổi': 16, 'đổi kỹ năng': 33, 'xác nhận Case': 24 },
  /* Kết quả PA: Thay còn thêm PA mới (`recordIntervention`, trả lời cả Case một lần nữa); lần cuối còn ghi Mini Test và khép Case. */
  ketQuaPa: { 'giữ nguyên': 21, 'Tutor': 17, 'Thay': 29, 'Kết thúc': 16, 'lần cuối': 23 },
  /* Việc 2g: trần = số đo cao nhất. Trạng thái HV gồm đóng / trả Case, chốt hạn Ý thức, việc Tạo kèm; chuyển lớp gộp từ Đợt 21. Vi phạm nhiều HV: `viPhamNhieu`. */
  conLai: { trangThai: { 'Tạm dừng': /* 43c: 36 → 37, kèm Tạo việc thì đọc lại việc chính vừa giao sau khi lưu xong, một lượt */ 37, 'không đổi': 3, 'Quay lại': 40, 'Kết thúc': 61 }, banGiaoMon: { 'ghi': 9 }, viecTay: { 'cập nhật': 20 }, chuyenLop: { 'tuần sau': 67, 'ngay': 102 } },
  /* Đợt 28d Việc 1, đo ở prDot28d: không tăng theo số HV; `vào lần xử lý` tăng theo số HV có lần còn dở. */
  viPhamNhieu: { 'ghi': 22, 'gửi lại': 11, 'bị từ chối': 7, 'vào lần xử lý': 29 },   // Đợt 42e: đọc việc vừa sinh sau khi lưu (`viecSinhCua`, gửi trước cả lô), +4 đến +6 lượt: 16 / 7 / 25 → 22 / 11 / 29
  /* Đợt 28d Việc 2: đổi lựa chọn = đảo lần cũ + cả `updateResult` trong một giao dịch, nên cao hơn `ketQuaPa`; 10 lượt cuối là đọc lại cả Case để trả lời. */
  /* Đợt 39b (A10): +3 đến 4 lượt chụp để hoàn tác lần sửa: đọc trước (đi cùng `BEGIN`), đọc sau, ghi `ghi_dao`. Trước: 17, 27, 39, 31. */
  suaKetQua: { 'sửa chữ': 21, 'đảo': 30, 'đổi sang Thay': 42, 'Mini Test': 35 },
  /* Đợt 45 ý 13: Hoàn tác lần ghi kết quả PA, đo ở prDot45: 18–24 (trước 55–83). */
  hoanTacKetQua: 24,
  /* Tạo việc giao tay: trần = số đo cao nhất (kèm 5 việc con). Mỗi việc con 2 lượt: id của nó phải có trước khi ghi người theo dõi, nhật ký, tin. Việc con của việc SOS, Ý thức đọc việc chính trước, trong và sau lần lưu. */
  /* Đợt 39d (N494 ①): khung việc con trả về cả người theo dõi việc chính (việc con 27 → 31, duyệt hạn 25 → 26). */
  /* Đợt 96 (N637): đổi lớp, HV, chi nhánh nay báo người theo dõi: +1 lượt (câu ghi tin). */
  taoViec: { 'một việc': 15, 'kèm việc con': 24, 'gửi lại': 9, 'việc con': 31 }, suaViec: { 'chữ, hạn': 13, 'đổi người': 18, 'Hoàn tác đổi người': 17, 'theo dõi, lặp': 14, 'duyệt hạn': 26, 'đổi chi nhánh': 15 } };

/**
 * Đợt 24d lỗi 6: trần LƯỢT MẠNG lần mở đầu trang Học viên & Lớp (`GET /hoc-vien-lop`) qua Turso giả, vai cao nhất, dùng ở prDot20c DC-3.
 * `mac`: trang + Đang SOS + lọc TVV (đo 13; trước 14) · `kemSos`: kèm số Đang SOS (đo 11; trước 18) · `tim`: đang tìm + Bộ lọc thêm (đo 11; trước 24).
 */
export const TRAN_LUOT_HV_LOP = { mac: 13, kemSos: 12, tim: 12 };
/** Đợt 50a: trần câu SQL của lớp không có Test (`tocDo.run` '50a ·', cao nhất trong QL / GVCN), kèm luật không hơn lớp PET cùng cỡ. */
/** Đợt 50b-2: PUT /admin/programmes "Cả lớp đang chạy" (dời, thêm, bỏ bài, Đạt từ) · POST /admin/programmes/hoan-tac: số câu không theo số lớp hay HV. */
export const TRAN_SUA_CT = { chay: 175, hoanTac: 65, luotChay: 55, luotHoanTac: 25 };   // câu: đo 128 · 48 (ba bài, một cặp tuần mỗi bài, 6 lớp × 9 HV) · lượt mạng Turso: đo 49 · 22
export const TRAN_KHONG_TEST: Record<string, number> = {
  '/classes/{lopKhongTest}/overview': 34, '/classes/{lopKhongTest}/roster': 30, '/ke-hoach-test/thuong/{lopKhongTest}': 18,   // đo 29 · 25 · 14
  '/classes/{lopKhongTest}/diem-theo-luot': 16, '/classes/{lopKhongTest}/diem-theo-luot/{bai}': 21,   // đo 12 · 17
};
