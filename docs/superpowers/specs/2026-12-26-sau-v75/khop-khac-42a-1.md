# Khớp khác 42a-1: tuyến SOS có Case, Đổi bước, SOS mới với khung v75 màn 5

Ảnh ở `C:/Users/Admin/AppData/Local/Temp/claude/s/686234071038/scratchpad/42a1/anh/` (không commit). Bản tối 1440 và 1280; năm màn web có thêm bản sáng `-1440-sang` và bản Anh `-1440-en`.

## Lượt sửa theo PTA (sau khi xem ảnh, 27/12)
| PTA bảo | Đã làm |
|---|---|
| 1. PA cùng loại ghi "Xác nhận PA" | thẻ kỹ năng, dòng Tuyến, nhãn và nút PA, tiêu đề panel, khối gập "Case & phương án". Trạng thái, bộ lọc, số đếm giữ nguyên |
| 2. Khung "SOS mới" đứng riêng trên mục Case | như khung; PA chờ đó không lặp ở danh sách; dải "✓ Đã xác nhận · Hoàn tác" hiện ngay ở khung; Hoàn tác mở lại khung, chữ còn |
| 3. Tuyến ngay sau Kết luận, trước Bình luận | như khung |
| 4. "Việc này" chỉ cho trình đọc màn hình | dòng đang mở chỉ còn nền |
| 5. "Meeting CX / GĐCN" một dòng | cả Chọn bước và Đổi bước |
| 6. Nhận xét kỳ này | dùng lại ô soạn của Kết quả PA (39b), cùng chỗ lưu cũ, không đổi máy chủ |

## Khung → web
| Khung | Web | Kết quả | Khung · web |
|---|---|---|---|
| Tuyến hai nhóm "Phối hợp", "Kỹ năng cần PA"; mỗi Case một dòng: tên, GV, trạng thái, hạn | `NhomKyNang`, `DongCase` | KHỚP | `khung-tuyen-1440` · `web-tuyen-gvcn-1440` |
| Số "Phối hợp x/n" chỉ đếm bước | như khung | KHỚP | như trên |
| Chân: Đóng, "Tiếp · Listening ›", không Hoàn thành | như khung, thêm "Việc tiếp ›" có sẵn | KHỚP, GIỮ nút cũ | như trên |
| Chữ trạng thái "Xác nhận PA" khi quy chế cùng loại PA đang chạy | như khung | KHỚP | `khung-noi-1440` · `web-noi-1440` |
| Chữ trạng thái "Mô tả Case" | "Chờ mô tả Case" | KHÁC, giữ bộ chữ web | như trên |
| Tên bước "GVCN gặp HV", "Xếp lịch họp" | "GVCN meeting với HV", "Xếp lịch họp với HV" | KHÁC, tên bước do Quản trị đặt, như 41b | như trên |
| Hạn "đến MT3" ở Case đang chạy PA | ngày hạn của việc tiếp | KHÁC, giữ hạn cụ thể | như trên |
| Đổi bước: tiêu đề, "Chọn n/m", ô tích, ô "Lý do bỏ", "Không đổi", "Gửi Head duyệt", chữ thiếu lý do | `KhoiDoiBuoc` | KHỚP | `khung-doibuoc-1440` · `web-doibuoc-thieu-1440` |
| Đổi bước: Trao đổi với PH của TVV có ô tích với GVCN | không ô tích | KHÁC theo phiếu: không nới quyền | như trên |
| Đổi bước: kỹ năng chưa có PA có ô tích | không ô tích | KHÁC theo PTA chốt ④ | như trên |
| Khung "SOS mới": điểm, PA đang chạy, nội dung, quy chế, nhận xét, "Đổi phương án", nút "Xác nhận, chạy tiếp tới MTn" | `SosMoi` | KHỚP phần nội dung | `khung-noi-1440` · `web-noi-1440` |
| Khung "SOS mới" đứng riêng trên mục Case, PA chờ không lặp ở Phương án | như khung | KHỚP | như trên |
| Tuyến ngay sau Kết luận, dòng đang mở chỉ tô nền | như khung | KHỚP | như trên |
| Ô nhận xét có nhãn mẫu và thanh định dạng | ô soạn 39b, đủ trừ nút tệp | KHỚP trừ nút tệp, [XM] 4 | như trên |
| Tiêu đề "Xác nhận PA · {HV}" khi mở Case từ Tuyến | "Case Listening · MT2"; mở từ dòng việc thì "Xác nhận PA · {HV}" | KHÁC, tiêu đề sẵn có của web | như trên |
| Quay lại "‹ Quay lại việc chính" | "‹ SOS" ở panel Case; "‹ Quay lại việc chính" ở việc con | KHÁC, nút sẵn có của web | như trên |
| Chọn bước SOS | như 41b, tên bước họp gọn lại | KHỚP | `khung-chon-1440` · `web-chon-gvcn-1440` |
| Việc của TVV: Tuyến có Case | có; khối "Case & phương án" vẫn gập như cũ | KHỚP Tuyến, khối theo phiếu | `khung-tvv-1440` · `web-tvv-viec-1440` |

1280: `khung-tuyen-1280` · `web-tuyen-gvcn-1280`; `khung-doibuoc-1280` · `web-doibuoc-thieu-1280`; `khung-noi-1280` · `web-noi-1280`; `khung-chon-1280` · `web-chon-gvcn-1280`; TVV `web-tvv-viec-1280` (khung không có bản 1280). Không cuộn ngang ở bốn bộ ảnh.

## Thao tác trước → sau
| Trước | Sau |
|---|---|
| Nút Hoàn thành việc chính SOS | BỎ, tuyến tự đóng khi hết bước và hết Case |
| Mở lại, "Để mở", Hoàn tác | GIỮ; hộp "Để mở" chỉ hiện khi tuyến đóng thật |
| Khối gập "Case & phương án" ở việc chính, Hồ sơ HV | ĐỔI thành dòng trong Tuyến, bấm tên mở Case. Nguyên nhân, PA, điểm xem trong Case |
| Khối đó ở việc của TVV, họp | GIỮ |
| Đề nghị bỏ, Rút, Khôi phục từng dòng | GIỮ, thêm "Đổi bước" |
| "Rút lại" ở dải Chờ Head duyệt bỏ | GIỮ khi chỉ có thẻ lúc mở tuyến; có bước xin bỏ sau đó thì là "Sửa" |
| Mở Case từ nơi khác không có tuyến | THÊM thanh Phối hợp và Tuyến |
| SOS mới cùng loại PA: ba ô | Một nút xác nhận; "Đổi phương án" ra ba ô như cũ |
| Không cần theo dõi…, Đề xuất PA khác…, + Thêm PA, + Việc con, Bình luận, Lịch sử, Việc tiếp › | GIỮ |

## Vai đã xem (1440 tối)
GVCN `web-tuyen-gvcn`, `web-choduyet`, `web-choduyet-sua`, `web-trontuyen-*` · GV bộ môn `web-tuyen-gvbm` · TVV `web-tuyen-tvv27`, `web-tvv-viec` · Head `web-tuyen-head`, `web-doibuoc-head`, `web-doibuoc-head-luu` · GĐCN `web-tuyen-gdcn` · BPXL `web-tuyen-bpxl` (chỉ bước phối hợp, không Mô tả, không điểm).

## Đã bấm
- Trọn một tuyến SOS 3 tới lúc tự đóng: mở tuyến, GVCN xong một bước, Head bỏ hai bước ở "Đổi bước" ("Chỉ còn Case"), rồi khép lần lượt năm Case. Còn một Case thì tuyến chưa đóng, Case cuối đóng thì "Hoàn thành".
- Đổi bước: GVCN gửi Head rồi Hoàn tác; gửi lại rồi "Sửa"; Head lưu thẳng rồi Hoàn tác.
- SOS mới cùng loại: gõ nhận xét, "Đổi phương án", "Không đổi nữa", Xác nhận, Hoàn tác (chữ còn). Bấm lại sau lượt sửa hình, mở từ Tuyến, từ dòng "Chọn PA" ở Công việc, từ Hồ sơ HV.
- "Đổi phương án" › Thay › Xác nhận; đổi sang ô khác ngay sau khi lưu; Hoàn tác: chữ ở cả hai ô còn.
- Mở theo PA đang chạy (việc Kết quả PA): PA chờ nằm ở danh sách với nút "Xác nhận PA", bấm thì khung mở ra.
- Panel nhiều HV (2 HV cùng lớp): xác nhận từng HV, Hoàn tác, ⋯ còn "Đề xuất PA khác…", "Không cần theo dõi…".
- Mở Case từ Tuyến rồi "‹" về việc chính.
