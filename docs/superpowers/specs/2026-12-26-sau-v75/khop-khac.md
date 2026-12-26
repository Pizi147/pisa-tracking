# Đợt 39b-2 · Kết quả PA · khớp / khác khung v75

Khung: `thiet-ke/v75/` màn 4 (Case, kết quả từng kỳ, kết quả cuối). Ảnh cặp nằm ở máy của phiên, không commit.

## Truy vết khung → thành phần → ảnh

| Khung | Thành phần | Ảnh | Kết quả |
|---|---|---|---|
| Thứ tự ô: Tiến triển, Nhận xét, Bài đã làm, Quyết định, Ngày ghi | `CapNhatTuan.tsx` | G1 | KHỚP |
| Nhận xét điền sẵn hai nhãn, xoá hết thì có "Lấy lại mẫu" | `OMau.tsx` | G1 | KHỚP |
| Quyết định hai nút, không chọn sẵn | `CapNhatTuan.tsx` | G1 | KHỚP |
| Tiếp tục mở "Hướng cải thiện" kèm mã kỳ tới | `CapNhatTuan.tsx` | G2 | KHỚP |
| Điều chỉnh mở ba cách, không chọn sẵn | `CapNhatTuan.tsx`, `FormPa.tsx` | G3 | KHỚP |
| Lần cuối: Kết thúc Case (chọn sẵn), Tiếp tục theo dõi | `CapNhatTuan.tsx` | G4 | KHỚP |
| Chân: "Còn thiếu: …", Lưu nháp, nút lưu đổi chữ theo lựa chọn | `CapNhatTuan.tsx` | G1 đến G4 | KHÁC nhỏ (dưới) |
| Kết luận ghi "Chọn ở kết quả cuối" khi form cuối đang mở | `CasePanel.tsx` | G4 | KHỚP |
| Kỳ đã ghi có Nội dung PA của kỳ đó | `CasePanel.tsx` | G2 | KHỚP |
| Thẻ PA đang chờ Head duyệt kết thúc | `CasePanel.tsx` | G3 | KHỚP |
| Tên PA "Khác" ở dòng việc | `mywork.ts`, `PaDangChay.tsx` | cv-t, cv-s | KHỚP |
| Không vẽ: số buổi, người dạy, dòng Tutor, Mini Test, HV vắng | `CapNhatTuan.tsx` | G1 | GIỮ |
| Ô "Lưu xong thì hoàn thành Case", ô Ngày kết thúc, "Sửa PA này" | – | – | BỎ (N494) |

## Khác khung

| Chỗ | Khung | Web | Vì sao |
|---|---|---|---|
| Nút lưu khi còn thiếu | mờ | bấm được, đưa tới ô thiếu đầu tiên | cách đang dùng ở mọi form, người bàn phím dễ tìm ô thiếu |
| "Còn thiếu: …" | cùng hàng nút | hàng riêng sát phải | danh sách dài không đẩy nút ở 1280 |
| Rút thẻ Kết thúc PA | GVCN rút được | chỉ người gửi | máy chủ đang giữ luật này cho mọi thẻ |
| PA mới | có dòng "Chạy tới …" | không hiện | PA mới không có mốc cố định trước khi lưu |
| Head ở PA quy chế | một nút Thay PA | thêm "Đề xuất PA khác…" | giữ thao tác đang có (K11) |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Giữ PA | Giữ nguyên, chọn sẵn | Tiếp tục, tự chọn, ghi Hướng cải thiện |
| Đổi nội dung PA khi ghi kết quả | Điều chỉnh › Sửa PA này, có lý do | gõ thẳng ở Hướng cải thiện, không hỏi lý do; kỳ cũ giữ nội dung cũ |
| Đổi số buổi, người dạy của PA | Điều chỉnh › Sửa PA này, hoặc thẻ PA | thẻ PA |
| Thay PA | trong Điều chỉnh | như cũ, không bày lại loại đang chạy |
| Xin hỗ trợ Head | trong Điều chỉnh | như cũ |
| Kết thúc PA | nút riêng, GV tự kết thúc, chọn ngày | trong Điều chỉnh, ghi lý do, Head duyệt; Head bấm thì kết thúc ngay |
| Kết thúc sớm… ở thẻ PA | GV, GVCN tự kết thúc | thành thẻ chờ Head; Head bấm thì kết thúc ngay |
| Kết thúc Case ở lần cuối | tích ô, web lưu hai lần | một nút, lưu một lần |
| Theo dõi tiếp sau lần cuối | thêm PA bằng tay sau khi lưu | chọn Tiếp tục theo dõi, sửa Mô tả, chọn PA, lưu một lần |
| Hoàn tác lần sửa | chỉ vài trường hợp | mọi lần sửa, trong 15 phút, người vừa sửa |
| Xoá kết quả đã Thay PA | bị chặn | xoá được, PA mới chưa có kết quả vào Thùng rác cùng |
| + Thêm PA ngay trong form PA quy chế | có | bỏ ở form; nút + PA của Case còn |
