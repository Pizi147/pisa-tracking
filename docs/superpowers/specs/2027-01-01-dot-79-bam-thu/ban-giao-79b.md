# Bàn giao đợt 79b · lỗi bấm thử nhóm Điểm, Hồ sơ, Báo cáo

Nhánh `claude/dot-79b-sua-ho-so`, cắt từ `80e472b89`. Chưa push, chưa mở PR, chưa chạy `npm run check` đầy đủ.

## Đã sửa

| Mục | Gốc | Sửa |
|---|---|---|
| 1 Báo cáo PH quá hạn không tính | dòng theo dõi đợt báo cáo luôn `urgency = normal` | qua hạn là `overdue` (`mywork.ts`, `tongQuan.ts mucHanDong`) |
| 2 Mất chữ ở Sửa thông tin | sang "Đề xuất sửa…" không hỏi | hỏi bỏ chữ bằng hộp sẵn có |
| 3 Bậc RP trắng ở Hồ sơ | không dùng `BacVp` | dùng `BacVp` |
| 4 Ngày đè tên vi phạm | cột ngày hẹp | nới cột (`index.css`) |
| 5 Ô Lý do đè "Target" | ô đặt cao | hạ ô; đang sửa thì ẩn dòng chênh lệch dưới "Target" (`index.css`) |
| 6 Hành trình thiếu "2/4" | không ghi số kỹ năng đầu vào | thêm "· n kỹ năng" |
| 7 Sai vai người giữ việc ở Hồ sơ HV | suy vai theo tầng | ghi vai thật (`vaiThat`) |
| 8 Chữ cắt (Mock Test, Phân tích SOS) | một dòng dài | hai dòng, không ngắt giữa một mốc |
| 9 Quy ước N589, N590 | còn số trơn, "Xem hết", "SOS n" | viên số, "Xem tất cả ›", "S1 S2 S3" |
| 10a Kỳ Báo cáo PH 12, 09, 11, 10 | kỳ "Không báo cáo" dồn nhóm riêng ở đáy | một danh sách mới nhất trước, kỳ bỏ ghi "· Không báo cáo" |
| 10b Nhóm meeting "5 HV" mở ra 6 dòng | một HV hai lượt | đầu nhóm "5 HV · 6 việc", dòng lặp ghi lượt và hạn |
| 10c Câu tham khảo thiếu dấu chấm | | Chèn tự thêm |
| 10d Tổng quan "Phối hợp SOS" mở ra "Kết quả meeting với HV" | gom theo mục | họp SOS đứng tên riêng như dòng ở Công việc |

Mục 1 đảo một lựa chọn cũ: "Báo cáo PH không tính quá hạn" do PTA tự chọn hồi N234 (`2026-12-16-n234-bao-cao-ph-chuong/01-thiet-ke.md`), không phải lời chủ SP. Vẫn giữ: không vàng khi gần hạn, thư nhắc việc vẫn bỏ dòng này.

## Mục 11 · vì sao 28, 32, 57 (chỉ tìm gốc, chưa sửa)

Đo trên bản chép DB bấm thử, cùng một GV. Khớp đến từng việc.

| Loại quá hạn | Tổng quan 28 | Trang GV 32 | Bảng vận hành 57 |
|---|---|---|---|
| Kết quả PA | 12 | 24 | 24 |
| Phối hợp SOS | 7 | 4 | 4 |
| Báo cáo tháng | 4 | 4 | 4 |
| Chấm | 5 | không gộp (ô riêng: 25 bài) | 25 |

- **32** là ô "Việc · Quá hạn" ở dải "Đúng hạn trong kỳ" đầu trang GV. Tab "Việc & Case" cùng trang ghi 28, bằng Tổng quan. Một trang hiện cả hai số.
- **Kết quả PA 12 và 24:** Công việc gộp PA cùng lớp, cùng kỹ năng thành một dòng và đếm là 1 (N269 ⑤): 7 dòng gộp chứa 19 PA, cộng 5 dòng lẻ. Sổ nghĩa vụ đếm từng PA.
- **SOS 7 và 4:** Công việc đếm từng bước; sổ gộp theo lớp + hạn.
- **Chấm 5 và 25:** Công việc đếm một lớp một lượt là 1; sổ đếm từng bài từng kỹ năng.
- **57 = 32 + 25 bài chấm.**

Cần PTA / chủ SP quyết: để hai đơn vị đếm và ghi rõ đơn vị ("việc" và "PA / bài"), hay đổi một bên.

## Còn lại, cần PTA quyết

- "SOS n" còn ở: chữ đọc màn hình của nhãn, câu văn, tiêu đề cột, tên panel, tệp Excel, nhật ký đã lưu, dòng trạng thái "MT2 SOS 2" ở Hồ sơ HV, lưới chấm (được dặn không đụng), và `congViec/*` (nhãn ở `CaseLo.tsx`), `worklist/giaoViec.ts` (phiên 79a đang giữ).
- `kiem-quy-uoc` chỉ thêm mẫu "Xem hết". Mẫu "SOS n" cần khoảng 20 ngoại lệ nên chưa thêm.

## Đã kiểm

- Phép kiểm máy chủ liên quan (khoảng 300 tệp, 6.044 phép), `tocDo` 99/99, typecheck, mọi `kiem-*` mà check chạy: đạt. Chưa chạy `npm run check` đầy đủ.
- Ảnh trước / sau 1440 và 1280, mục 3–9: `docs/anh/dot-79b/` (không commit). Tệp `*-truoc.png` / `*-sau.png`; tệp không có đuôi đó là ảnh ghép. Dữ liệu demo; để hiện mục 6 và 7, hai bản chép được sửa giống nhau (bỏ Overall đầu vào của một HV, thêm một việc do Admin giữ).
- Mục 1, 2 và 10 chỉ có phép kiểm máy, không chụp ảnh.

## Để bấm thử cuối

- Công việc của Admin / Head: dòng theo dõi Báo cáo PH quá hạn đỏ, vào số quá hạn; Tổng quan khớp.
- Hồ sơ HV: gõ dở ở Sửa thông tin rồi bấm "Đề xuất sửa…"; tab Ý thức; tab Hành trình.
- Hồ sơ lớp: cột Công việc nhóm meeting; danh sách kỳ ở Báo cáo tháng/tuần; Chèn câu tham khảo.
- Tổng quan: "Người quá hạn" của GV có họp SOS.
