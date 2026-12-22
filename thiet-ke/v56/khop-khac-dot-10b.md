# Đợt 10 phiên B · Tên mức vi phạm, "Đã huỷ", Chuyển lớp, Admin nhập hộ, dời MT, Yêu cầu của tôi — khớp / khác

Mockup đã duyệt: `v56/doi-mt-theo.html` (Việc 10), `v26/yeu-cau-cua-toi.html` và `v54/cong-viec-vuot-khung.html` (Việc 11). Việc 4, 7, 8, 9 đổi chữ, dáng ô và chỗ mở panel theo mẫu sẵn có: không cần mockup (K10).
Web: nhánh `claude/dot-10b-diem-vi-pham-lich-mt-56fea9`, bản chép DB. Ảnh 1440 và 1280 không commit (K14).

## Bảng truy vết khung → thành phần

| Khung mockup | Thành phần | Kết quả |
|---|---|---|
| Hộp "Dời MT theo?" 420 px: bảng MT · đang xếp → dời sang | `web/src/ui/HopDoiMt.tsx` | KHỚP |
| Nút: "Dời MT theo (5)" khoá, đếm lùi, chữ đếm vẫn đọc được; "Không dời" là nút chính, nhận focus | `HopDoiMt.tsx`, `.hop-doi-mt-nut` ở `index.css` | KHỚP |
| Cả lớp: thêm cột "n HV", gộp dòng trùng tuần, trên 8 dòng thì cuộn | `HopDoiMt.tsx` (`gopMt`) | KHỚP |
| Không xem trước được: báo lỗi, chưa lưu gì, panel còn nguyên | ba panel gọi `useHoiDoiMt` | KHỚP |
| Nhãn "Tuần bắt đầu LT", bỏ câu cảnh báo dưới ô | `StudentManagePanel.tsx`, `SuaCaLopPanel.tsx`, `ClassProgressPanel.tsx` | KHỚP |
| Yêu cầu của tôi: Bị từ chối · Đang chờ · Đã xử lý, Sửa / Rút tại dòng | `YeuCauCuaToi.tsx` ở cột mục Công việc | KHỚP với v26 |
| MT sau ngày thi: cột Hạn | `DanhSachViec.tsx` | KHÁC v54 có chủ ý: để trống, ngày thi ở Chi tiết (N353 mới hơn khung) |

## Thao tác TRƯỚC → SAU

| Chỗ | Trước | Sau |
|---|---|---|
| Đổi Tuần bắt đầu (một HV, cả lớp, khai giảng lớp FT) | lưu là MT tự dời | MT đứng yên; có MT sẽ dời thì hỏi trước khi lưu |
| Đóng hộp hỏi (✕, Esc, nền) | | chưa lưu gì, chữ đang gõ còn nguyên |
| Đổi Tuần bắt đầu và tăng Số lượng MT cùng lúc | MT mới xếp theo tuần cũ rồi mới dời | MT mới theo tuần mới; Hoàn tác trả cả hai, câu báo nói rõ |
| Hoàn tác đổi tuần | một HV: có; cả lớp, khai giảng: tính lại theo công thức | cả ba đường trả MT về đúng chỗ trước lần lưu; MT người khác vừa sửa thì giữ (sửa cả lớp) |
| HV chưa có Tuần bắt đầu LT, điền lần đầu | máy xếp MT | GIỮ, không hỏi |
| Gõ "-" cho bài đã qua 2 tuần | "Vắng · không dự thi", "Vắng" | "Đã huỷ", rê chuột "không thi"; gỡ gọi là "Khôi phục". Bài trong 2 tuần vẫn là Vắng, dời tuần sau |
| Mức vi phạm | Report 1, RP1, WL 1, Report 4 + Meeting… | một tên ở mọi chỗ: RP 1.1, RP 1.2, WL1, RP 2.1 + M, RP 2.2, WL2, RP 3.1…; lần xử lý, tin, việc cũ cũng hiện tên mới; chữ người gõ giữ nguyên |
| Học viên & Lớp › ⋯ › Chuyển lớp, Thôi học | HV rời danh sách là panel biến mất, mất câu báo và Hoàn tác | panel do trang giữ, đi hết các bước, câu báo và Hoàn tác còn |
| ⋯ ở Học viên & Lớp: các mục, quyền từng HV | | KHÔNG ĐỔI |
| Báo cáo PH › Theo dõi (Head, Admin) | bấm ô chỉ xem; Admin không viết hộ được | bấm ô viết ngay, "‹ lớp" về đúng ô; Admin viết hộ được, không nhận việc |
| Mini Test ở hồ sơ HV | Admin chỉ xem | Admin nhập, sửa tại chỗ, có Hoàn tác; GV, Head như cũ |
| Yêu cầu của tôi ở cột mục Công việc | bản rút gọn, sửa / rút phải sang trang | đủ ba nhóm, sửa / rút tại dòng; số ở cột = Đang chờ + Bị từ chối còn việc |
| Đang gõ ở ô Sửa mà bấm mục khác, dòng khác, rời trang | mất chữ | hỏi "Bỏ chữ đang gõ?" |
| Trang `/cong-viec/yeu-cau` | có | GIỮ |
| MT có kỹ năng xếp tay khi đổi Tuần bắt đầu, đổi LT ↔ RF | kỹ năng máy xếp dời, kỹ năng xếp tay ở lại | cả MT đứng yên, không có trong hộp |
| Bảng Mock Test (hồ sơ HV, hồ sơ lớp, SOS, Phân tích): ô "-" ở MT cũ | "—" | "Đã huỷ", rê chuột "không thi" |
| Bảng khai bậc cả lớp | bốn cột, chip cuối bị cắt với tên mới | 1440: bốn cột, đủ bảy chip; 1280: chip xuống hàng hai của dòng |
| Ô lọc lớp khi danh sách rỗng | "—" | mã lớp đang lọc |
