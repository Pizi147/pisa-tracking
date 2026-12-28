# Bàn giao Đợt 59 · Hộp Lọc có trạng thái, panel không cuộn ngang thừa (N534)

Nhánh `claude/dot-59-panel-khong-cuon-ngang-dfece9`. Không migrate, không đổi luật, quyền, API. Chưa chạy `npm run check` (chờ PTA xếp lượt, gộp `origin/main` trước).

## Đã làm
1. **Hộp Lọc ở Công việc:** hàng đầu là Trạng thái (Chưa xong · Đã xong · Tất cả), cùng giá trị với ô trạng thái ngoài hộp. Hộp chỉ dùng khi hàng gọn, nên lúc màn rộng trạng thái không bị bày hai lần. "Bỏ lọc" không đổi trạng thái, trạng thái không tính vào số ở nút Lọc.
2. **Lịch MT:** bảng vốn đã tràn (726 trong 679) ngay cả khi chưa mở dải điểm. Dải điểm: ô co theo chữ, hẹp quá thì xuống hàng, không còn ảnh hưởng bề rộng cột. "tuần n" lên cạnh mã tuần, dòng dưới chỉ còn ngày. Chip dài xuống hàng trong ô. Tiêu đề "Thao tác" sát mép phải.
3. **Rà panel:** đo 93 việc ở Công việc và 451 lần mở panel hoặc hộp ở các trang khác (nhiều lần trùng panel), 1440 và 1280.

## Bảng panel (số = nội dung > khung, px)
| Panel | Vai đã đo | 1440 trước → sau | 1280 trước → sau | Kết luận |
|---|---|---|---|---|
| Lịch MT, đóng và mở "Nhập điểm" | Head | 726 > 679 → vừa | 726 > 679 → vừa | Sửa: `HangLichMt`, `StudentPlanPanel`, `ODiemLon` |
| Kết quả PA nhiều HV | GV | 762 > 719 → vừa | như 1440 | Sửa: nút "+ Thêm PA" bị đẩy ra ngoài, nay cụm nút xuống hàng (`CasePanel`) |
| Mô tả Case nhiều HV | GV | 770 > 719 → vừa | như 1440 | Sửa ở luật chung `.o-mo`: ô chọn tệp ẩn bị kéo rộng 100 % |
| Phân tích · Lượt MT | Head | 932 > 719 → vừa | như 1440 | Sửa ở luật chung bảng điểm trong panel số: tên HV được xuống dòng, ô điểm bằng nhau |
| Phân tích · Đạt MT | Head, Quản trị | 749 > 719 → vừa | như 1440 | Cùng lỗi trên, thêm lề âm của "Xem thêm" |
| Test · Xếp nhiều MT, theo tuần | Head | 1612 > 1397 → vừa | 1612 > 1237 → vừa | Sửa: ô MT xuống hàng, cột "Sẽ xếp" luôn thấy |
| Thêm học viên | Head, Quản trị, TVV, GV | vừa → vừa | 1396 > 1239 → giữ | Giữ: lưới 18 cột ô nhập, đã chốt bề rộng từng cột. Thêm: cột tên đứng yên |
| Sửa thông tin cả lớp | Head, Quản trị | 2852 > 1399 → giữ | 2852 > 1239 → giữ | Giữ: 18 cột theo HV, cột tên đã đứng yên |
| Xuất Excel · Lịch Test | Head, BPXL | 1965 > 677 → giữ | như 1440 | Giữ: xem trước đúng 13 cột của tệp Excel. Thêm: cột tên đứng yên |

Các panel còn lại đã đo đều vừa khung, gồm mọi nhóm việc có trong bản chép. Chỗ nghi trong kế hoạch mà đo thấy vừa: Tổng kết HV, Chuyển lớp (một và nhiều HV), Xếp lịch Test lớp thường, Xếp theo học viên. `StudentDetailPage` 835, `TabTongKetLop`, `YThucPhoiHop` 274 là bảng ở trang, không ở panel.

## Chưa làm
Việc 4 (N535, bấm lại mức thì bỏ chọn) và Việc 5 (N536, bỏ Đặt nhanh) được thêm vào kế hoạch trên main sau khi phiên này nhận việc. Nhánh này chưa có hai việc đó, chờ PTA giao.

## Chưa đo được
- Loại việc không có dòng nào trong bản chép: `yt_thuc_hien`, `yt_hoi_tinh_hinh`, `yt_tra_lai`, `xem_viec`, `no_owner`, `chot_len_ft` chỉ một việc, `missing_data` chỉ hai việc.
- "Phần mở bên trong" bấm tối đa 7 nút mỗi việc, 4 nút mỗi panel ở trang khác; không bấm nút lưu.
- Panel Báo cáo PH, khung vi phạm: đo trên main lúc này, chưa có phần của Đợt 56 và 42e.

## Phép kiểm
`server/src/tests/prDot59.tests.ts`: ba câu, đỏ trên mã cũ ở hai câu đầu. Câu ba bắt panel mới tự thêm khung cuộn ngang phải ghi lý do vào `CUON_DUOC`.

## Để bấm thử cuối
- Công việc, mở một việc rồi bấm Lọc: đổi Trạng thái trong hộp, ô ngoài hộp đổi theo; "Bỏ lọc" giữ trạng thái (Head, GV).
- Lịch MT: Nhập điểm ở một MT, lưu một điểm, mở ⋯ (Head).
- Kết quả PA nhiều HV, Case chưa mô tả: "Viết Mô tả" ở hàng dưới tiêu đề Phương án vẫn bấm được (GV).
- Mô tả Case: thêm ảnh trong ô soạn vẫn chọn được tệp (GV).
- Xếp nhiều MT với HV đã có 5 đợt trở lên: bấm một ô MT để xếp riêng (Head, BPXL).
