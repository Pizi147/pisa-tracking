# Bàn giao phần 42c: trang Duyệt

Nhánh `phong/dot-42c-trang-duyet`, đã gộp main `79595a02b`. Phiếu `42c-trang-duyet.md`, khung `thiet-ke/v75` màn 5. Khung → web và bảng thao tác: `khop-khac-42c.md`.

**Chưa chạy `npm run check` đầy đủ**, chờ PTA báo lượt.

## Đã làm
- Máy chủ: mỗi thẻ trả thêm `truong` (Hiện tại, Đề nghị, Lý do, Căn cứ, Duyệt thì, Từ chối thì, Không trả lời). Câu "Không trả lời" khớp đúng việc lượt quét làm khi hết hạn.
- Web: `KhungYeuCau` là một khung cho mọi loại thẻ, dùng ở trang Duyệt, Yêu cầu của tôi, panel Tổng quan, tab Ý thức của lớp, Hồ sơ HV, Case, Test.
- Trang Duyệt hai cột; quyết xong mở thẻ kế; ô tìm, Mọi loại, Mọi lớp; Đã xử lý là một bảng.
- Bản Anh cho mọi chữ của khung; hướng dẫn "?" của Head sửa theo trang mới.
- Không migrate, không đổi quyền. Không có chú thích `ponytail:`.

## Đã kiểm
- 57 phép trong `prDot42c` đạt (17 nhóm phép, phần lớn chạy cho từng loại thẻ); các tệp phép có liên quan đạt; `tsc` web, build máy chủ và chín bước `kiem-*` sạch.
- Tốc độ: 1.148 số đo, không số nào đổi.
- Bản chép dữ liệu thật (đã nâng cấu trúc trên một bản tạm): 27 người có quyền duyệt, 3.223 lượt thẻ, thêm 226 thẻ ở Yêu cầu của tôi, 0 lỗi, không thẻ nào thiếu ô.
- Bấm máy trên dữ liệu mẫu: bấm Duyệt bốn lần liền chỉ một thẻ được duyệt; đang gõ lý do mà tìm, hoặc kéo hẹp cửa sổ thì chữ còn; bấm thẻ khác thì hỏi; Hoàn tác mở lại đúng thẻ; duyệt nhiều gồm thẻ đang mở thì sang thẻ kế; Huỷ quyết định ở bảng thì dòng rời bảng.
- `prSos` chạy lẻ một tệp thì đỏ 5 phép ("Viết Mô tả Case trước…", "sauHoanTat"). Bản nền `aa000d012` chạy lẻ cũng đỏ đúng 5 phép đó, nên không do phần này.

## Quyết định khi phiếu chưa nói
- Loại thứ 23 `ket_thuc_case` phiếu chưa kê: làm luôn, cùng khung.
- "Vẫn chờ Head trả lời" cho loại web không tự làm: Xin ý kiến, Sửa thông tin Khác, đề xuất WL chưa có thư, chuyển lớp chưa chọn lớp hoặc tuần đã qua, Case đã đủ 3 PA, hạn mới không sau hạn duyệt.
- Loại mà Hiện tại, Đề nghị đã nói đủ thì tên thẻ không lặp. Lời người duyệt đã hiện ở dòng thì khung không lặp (K6).
- Đang soạn Từ chối vẫn thấy Duyệt thì, Từ chối thì (N495 thay luật ẩn cũ).
- Thanh chọn nhiều trước đây không dính khi cuộn, dù mã có ý đó; đã sửa.

## Chủ SP nhắc 28/12
- Panel nổi trên trang chính thì trang phía sau phải mờ tối. Panel duyệt ở tab Ý thức của lớp thiếu lớp mờ từ trước phần này; đã sửa theo N241: trang sau mờ tối, bấm ra ngoài thì đóng, đang gõ lý do thì hỏi trước. Phép `prDuyetQl` D1 giữ luật này.
- PTA ghi `plan.md`: luật N241 áp cho mọi panel nổi, không chỉ Phân tích.

## N528 (chủ SP 28/12)
- Khối Tuyến ở mọi nơi hiện đủ bước đã xong theo thứ tự, bỏ dòng "Xem n bước đã xong". Phép `N528` trong `prDot42c`.
- `prYt4`, `sosV3`, `keHoachTest`, `prSos` chạy lẻ đỏ 14 phép; bản trước khi sửa (`84778d8f5`) chạy lẻ cũng đỏ đúng 14 phép đó.

## PTA rà 243c37161, đã sửa
- Danh sách tải lại nền không đổi thẻ bên phải khi thẻ còn trong danh sách (`theDangXem`); buộc phải đổi thì khoá nút nửa giây. Đang mở Xem phiếu, Sửa… thì giữ thẻ, kể cả khi thẻ rời danh sách hay kéo cửa sổ qua 1100.
- Mở thẻ từ chuông thì xoá chữ tìm. Hoàn tác chỉ mở lại thẻ ở lần tải đầu; chữ tìm đang che thẻ đó thì xoá.
- Thẻ đã xử lý mở từ chuông có nút "Xem ở Đã xử lý". Hướng dẫn theo chữ trên thẻ mới, cả mục Duyệt đang mở, Tổng quan, PA khác quy chế.
- Cột chi tiết của Tuyến co theo chữ, tối đa 18%, từ khung 640 px; tuyến SOS, Case tối đa 22%. Đo 45 tuyến mẫu ở 570, 679, 1100: không tên bước nào gãy, chi tiết tối đa hai dòng ở panel 1440.
- Thẻ Đề xuất PA: đề xuất còn chờ duyệt không ghi như PA đang chạy ở ô Hiện tại, nhưng vẫn tính vào trần 3 PA. PA gốc đang chờ Head đổi vẫn ghi là đang chạy.
- Hai phép quét chung có thêm một dòng cho màn này, theo lệ của các màn v75 trước: `prNenTypoMau` K-CHU-1 (cỡ 15, 17, 18 đúng khung màn 5), `prBang0` BANG-3 (bảng Đã xử lý cột cố định, thẻ mở ngay dưới dòng).
- PTA trả lời [XM]: viền bốn cạnh giữ; Yêu cầu của tôi để đợt danh sách Công việc; Căn cứ giữ dòng điểm bốn kỹ năng.

- Chạy lẻ còn có `prOv12c`, `prOv13a` đỏ 4 phép: main `79595a02b` chạy lẻ cũng đỏ y hệt (518 đạt, 18 lỗi cả hai bên).

## Khác khung, [XM]
- [XM] Dòng đang chọn: viền bốn cạnh theo luật chung của web, khung vẽ vạch trái. Đề xuất: giữ.
- [XM] Yêu cầu của tôi: chỉ đổi phần mở theo phiếu; khung còn đổi tiêu đề trang và bỏ cột Lớp của tôi. Đề xuất: để đợt sửa danh sách Công việc.
- [XM] Căn cứ giữ dòng điểm bốn kỹ năng, khung ghi một câu. Đề xuất: giữ, Head thấy đủ điểm.

## Để bấm thử cuối
- Head: mở trang Duyệt, sang trang khác hơn 10 giây rồi quay lại lúc có yêu cầu mới; thẻ đang xem không đổi.
- Mở panel một việc có tuyến hơn 5 bước (vi phạm, chuyển lớp, SOS): bước đã xong hiện đủ, bấm › xem nội dung vẫn được.
- Head: duyệt liền năm thẻ bằng chuột rồi bằng bàn phím; Hoàn tác thẻ vừa duyệt; đang gõ lý do thì bấm thẻ khác, đổi lọc, tìm, kéo hẹp cửa sổ.
- Head: tích ba Đề xuất PA cùng lớp, cùng kỹ năng, rồi Duyệt và Từ chối; tích xong gõ tìm cho khuất một dòng.
- Head: Xin ý kiến › Trả lời, + Thêm PA; Đề xuất chuyển lớp › Xem phiếu › chốt; Sửa thông tin Khác › ghi đã làm gì.
- Head: Đã xử lý › Huỷ quyết định, Sửa trả lời; mở từ chuông một thẻ người khác vừa xử lý.
- GĐCN, QT: mở trang, đổi chi nhánh, "n yêu cầu ở chi nhánh khác · Xem ›".
- CX: duyệt, từ chối thẻ Ý thức ở tab của lớp; không thấy trang Duyệt.
- GV, GVCN: Yêu cầu của tôi, bấm dòng, Sửa, Rút, gửi lại thẻ bị từ chối.
- Mất mạng giữa lúc Duyệt: thẻ ở lại, chữ còn.
- Bản Anh: mở vài loại thẻ, chỉ chữ người gõ còn tiếng Việt.
