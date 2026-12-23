# Khớp · khác — dot-10a

Ảnh cặp không commit (K14).

## Việc 1: hạn mặc định, thao tác trước → sau
| Thao tác | Trước | Sau |
|---|---|---|
| Quản trị › Hạn mặc định: sửa, Về gốc, Hoàn tác | có | giữ nguyên; loại hạn tách theo kế hoạch có dòng riêng |
| Sửa hạn một việc | có | giữ nguyên |

Không bỏ thao tác nào.

## Việc 2: hạn có giờ, thao tác trước → sau
Khung duyệt: `thiet-ke/v51/nhac-viec-han.html?k=4`.

| Khung mockup | Thành phần | Kết quả |
|---|---|---|
| Lịch + cột giờ + ô ngày, giờ | `LichNho`, `ONgay`, `DongHan` | KHỚP |
| Giờ chữ mờ dưới ngày | `GioHan` trong `ChipHan`, `NgayHan`, dòng Tuyến | KHỚP |
| Ngày gạch chân chấm | ô viền `.o-bam` | KHÁC: giữ kiểu ô bấm được của app |

| Thao tác | Trước | Sau |
|---|---|---|
| Bấm ngày hạn trong panel | hiện ô ngày, bấm nút lịch mới có lịch | lịch mở ngay dưới ngày |
| Chọn ngày | lưu, đóng | lưu, lịch còn mở để chọn giờ |
| Chọn giờ | không có | lưu, đóng; "Đã lưu · Hoàn tác" trả cả ngày và giờ |
| Gõ ngày | có | giữ, thêm ô gõ giờ (mọi phút) |
| Về mặc định / Bỏ hạn | có | giữ, bỏ luôn giờ |
| Hàng "Gần đây" ở lịch của hạn | có | BỎ ở panel việc; form Giao việc còn giữ |
| Hạn việc SOS ở khối Tuyến | ô ngày luôn mở | ngày bấm được như mọi hạn |
| Việc chưa có hạn | điền sẵn hôm nay | ô ngày trống |
| Đổi ngày | chỉ đổi ngày | giữ giờ đang chọn |
| Hạn việc con mới | lấy ngày của việc chính | lấy cả ngày và giờ |
| Gia hạn Chọn bước tiếp | chỉ ngày | thêm giờ |
| Việc giao tay: Bỏ hạn | không có nút | có |
| Giờ của hạn ở tab Ý thức, việc chính SOS | không có | hiện dưới ngày |
| Lưu hỏng, phiên hết | giữ ngày, Thử lại | giữ ngày và giờ, Thử lại |
| Hạn Báo cáo PH, hạn theo khoá, mốc đợt | chỉ ngày | giữ, không có giờ |

## Việc 3: khung Nhắc việc, thao tác trước → sau
Khung duyệt: `thiet-ke/v51/nhac-viec-han.html?k=2`, `?k=3`.

| Khung mockup | Thành phần | Kết quả |
|---|---|---|
| Ba mục Hôm nay · Muộn · Sắp tới, đầu mục dính | `.nv-muc` trong `NhacViec` | KHỚP |
| Gom theo loại việc, mỗi lớp một dòng: lớp · HV · kỹ năng · hạn | `gomNhacViec`, `dongNhac`, `DongViec` | KHỚP |
| Hôm nay ghi ngày một lần, dòng chỉ có giờ | đầu mục + cột hạn | KHỚP |
| Cột lớp | 96 px | KHÁC: rộng hơn mockup vì mã "MB Pre FOU 03" |

| Thao tác | Trước | Sau |
|---|---|---|
| Mở khung | tab đầu tiên có việc | luôn vào Quan trọng |
| Tab Quan trọng | chỉ Khẩn, bị trả lại | mọi việc hôm nay, muộn và 7 ngày tới |
| Tab Hôm nay, Muộn | có | giữ; việc qua giờ sang Muộn |
| Một dòng | tên việc + phụ đề hai dòng | một dòng bốn cột, tên việc ở đầu nhóm |
| Bấm dòng | panel tại chỗ, khung vẫn mở | giữ |
| Việc không làm tại chỗ | sang trang của việc | giữ |
| "✓ Xong" sau khi làm | giữ chỗ | giữ |
| Khẩn, Bị trả lại | nhãn | giữ |
| Chờ bạn duyệt | dòng riêng | giữ, đứng đầu mục Hôm nay / Muộn |
| Pop-up tin mới, Esc, "Mở Công việc" | có | giữ |
| Số tổng cạnh tiêu đề | có | BỎ, số đã có ở từng tab và trên nút |

## Việc 5: hạn chuyển lớp, thao tác trước → sau
| Thao tác | Trước | Sau |
|---|---|---|
| Panel Chuyển lớp: chọn tuần | hạn không theo tuần | dòng hạn đổi theo tuần đang chọn |
| Lưu phân công GV: "Từ tuần" | hạn = hiệu lực + 4 ngày | Chủ nhật trước tuần đó |
| Panel Bàn giao đổi GV | ghi cứng "5 ngày" | hạn thật của việc |
| Quản trị › Hạn mặc định | dòng chuyển lớp gộp | thêm dòng "Đổi GV" |

Không bỏ thao tác nào.

## Việc 6: Head không duyệt, thao tác trước → sau
| Thao tác | Trước | Sau |
|---|---|---|
| Head Duyệt, Từ chối, Duyệt hàng loạt | có | giữ |
| Thẻ quá hạn | nằm chờ mãi | tự làm theo người gửi, thẻ ghi "Tự duyệt · quá hạn" |
| Đề nghị bỏ bước quá hạn | bước chạy lại | bỏ bước theo người gửi |
| Đề xuất WL quá hạn, chưa có thư | chờ, không nói lý do | chờ, thẻ ghi "Chưa có thư cảnh cáo." |
| Thẻ không tự làm được | không có | thẻ ở lại, ghi lý do, một tin cho Head và người gửi |
| Trước hạn, trên thẻ | chỉ có hạn | nói trước việc gì xảy ra khi quá hạn |
| Người gửi rút, sửa thẻ | có | giữ |
| Chờ duyệt, dòng có chữ dài | nút Duyệt bị đẩy ra ngoài màn | chữ xuống dòng, nút luôn trên màn |
| Đếm ngược của thẻ Ý thức | luôn 5 vạch | mỗi ngày của hạn một vạch |
| Thẻ Head đã huỷ quyết định | chờ như thẻ thường | ghi "Head đã huỷ, chờ Head trả lời lại", không tự duyệt |
| Dải chuyển lớp, Tuyến của lệnh tự duyệt | không có | "Tự duyệt · quá hạn" thay tên người quyết định |
| Nhật ký đổi hạn việc giao tay | chỉ ngày | ngày kèm giờ |

Thẻ gửi trước ngày áp dụng: như cũ. Không bỏ thao tác nào.
