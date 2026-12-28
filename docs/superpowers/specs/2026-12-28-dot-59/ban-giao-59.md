# Bàn giao Đợt 59 · Hộp Lọc, panel không cuộn ngang thừa, báo cáo PH (N534 đến N536)

Nhánh `claude/dot-59-panel-khong-cuon-ngang-dfece9`. Không migrate, không đổi quyền. API: bỏ một đường (`POST /classes/:id/bao-cao-ph/dat-nhanh`), không thêm. Chưa chạy `npm run check`: chờ PTA xếp lượt, sau khi gộp `origin/main` có Đợt 58.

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

## Báo cáo PH (Việc 4, 5)
- **Bỏ chọn mức (N535):** bấm lại mức đang chọn, ở từng tiêu chí hoặc ở "Cả n tiêu chí", hay bấm phím số trùng mức. Có mức kỳ trước thì về mức đó (viền đứt), không thì trống, có chấm vàng. Dùng chung cho tuần, tháng, đợt, ở tab của lớp và panel Công việc. Hàm thuần `bamMuc`, `bamCa`, `phimDai` ở `web/src/lib/nhapBc.ts`.
- **Lưu:** đường lưu cũ ghi nguyên cả hàng nên không phải sửa máy chủ. HV đã có bản ghi mở lại thì không nạp lại mức kỳ trước. Bỏ một mức không đổi "Đủ", vì đủ tính theo nhận xét.
- **Mũi tên ở đầu, cuối dải** nay không làm gì. Trước đây nó gọi lại đúng mức đang chọn, nên cũng nhận luôn mức viền đứt; muốn nhận thì bấm phím cách hoặc phím số.
- **Đặt nhanh (N536):** bỏ nút, hộp, đường máy chủ, `tieuChiTrong`, câu hướng dẫn, chữ Anh riêng của nó. Giữ nhãn nhật ký và lịch sử ô để đọc dòng cũ.
- **Còn lại để PTA biết:** `taiLaiHet` và `nhanBanMoiBc` (nhận bản mới khi cả phần đổi) chỉ có Đặt nhanh gọi. Kế hoạch bảo giữ phần kiểm này nên đã giữ, nhưng nay app không còn chỗ nào gọi.

## Chưa đo được
- Loại việc không có dòng nào trong bản chép: `yt_thuc_hien`, `yt_hoi_tinh_hinh`, `yt_tra_lai`, `xem_viec`, `no_owner`, `chot_len_ft` chỉ một việc, `missing_data` chỉ hai việc.
- "Phần mở bên trong" bấm tối đa 7 nút mỗi việc, 4 nút mỗi panel ở trang khác; không bấm nút lưu.
- Panel Báo cáo PH, khung vi phạm: đo trên main lúc này, chưa có phần của Đợt 56 và 42e.

## Phép kiểm
`prBaoCaoPh`: BC-23 (bấm, lưu, đọc lại qua đúng hàm web; gồm 409) và BC-29 (Đặt nhanh đã hết, thứ cần giữ còn). `prDot59` thêm ba câu N535, đỏ trên hành vi cũ.

`server/src/tests/prDot59.tests.ts`: ba câu cho N534, đỏ trên mã cũ ở hai câu đầu. Câu ba bắt panel mới tự thêm khung cuộn ngang phải ghi lý do vào `CUON_DUOC`.

## Để bấm thử cuối
- Công việc, mở một việc rồi bấm Lọc: đổi Trạng thái trong hộp, ô ngoài hộp đổi theo; "Bỏ lọc" giữ trạng thái (Head, GV).
- Lịch MT: Nhập điểm ở một MT, lưu một điểm, mở ⋯ (Head).
- Kết quả PA nhiều HV, Case chưa mô tả: "Viết Mô tả" ở hàng dưới tiêu đề Phương án vẫn bấm được (GV).
- Mô tả Case: thêm ảnh trong ô soạn vẫn chọn được tệp (GV).
- Xếp nhiều MT với HV đã có 5 đợt trở lên: bấm một ô MT để xếp riêng (Head, BPXL).
- Báo cáo PH ở tab của lớp và ở panel Công việc: bấm lại mức đang chọn, đóng, mở lại HV (GV). Làm cả với HV có mức tháng trước và HV chưa có.
- "Cả n tiêu chí" bấm hai lần; "Như tháng 11" vẫn nhận mức cũ (GV).
- Mở Lịch sử của một ô từng Đặt nhanh: dòng cũ vẫn hiện (Head).
