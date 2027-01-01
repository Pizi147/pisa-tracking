# Bàn giao 80b · Hồ sơ, báo cáo, phân tích, dán Excel (N596)

Nhánh `claude/dot-80b-ho-so`, nền `c8850c121`. Chưa push, chưa mở PR. Phép kiểm: `server/src/tests/prDot80b.tests.ts` (nhóm D80b), chữ Anh: `shared/i18n/en/dot80b.ts`.

## Sáu câu

| Câu | Gốc | Cách sửa | Phép kiểm |
|---|---|---|---|
| 5 | `thieuBc` ghi "Thiếu mức" dù `phanDu` đã tính đủ | Bỏ nhánh "Thiếu mức"; "Thiếu nhận xét" và khối "Đã viết, còn trống" giữ nguyên | D80b-5; sửa kỳ vọng `prDot71g` |
| 9 | Đổi "Đạt từ" chấm lại bài của lớp đang chạy mà không báo; lớp không ghi mức | `GET /admin/programmes/xem-truoc-nguong` (chỉ Quản trị, không ghi gì): lấy đúng lượt mới nhất của `hvSosHienTai`, chấm lại bằng cùng `evaluateAttemptRow`. Hộp sửa ghi "Sẽ thêm / Sẽ bớt n HV SOS" hoặc "Số HV SOS không đổi". Thông tin lớp có dòng chỉ đọc "Đạt từ 70 %", theo mức của lớp | D80b-9 (so tập HV SOS trước và sau khi lưu thật, 4 mức × 2 cách áp), 9b quyền và dữ liệu sai, 9c, 9d, 9e |
| 10 | Hai cách đếm quá hạn cùng ghi "việc" | Bảng vận hành (màn và Excel): "PA, bài". Trang GV: dải "Quá hạn · PA", "Quá hạn · bài"; bảng Việc đang tồn "Quá hạn · việc". Cách đếm không đổi | D80b-10, 10b; sửa kỳ vọng `prDot71m`, `prDot75d` |
| 11 | GVCN bấm số Target bị mở panel | Ô số và Lý do ngay tại chỗ, nút Gửi, đi đúng đường đề xuất cũ. Đang chờ: dưới số ghi "chờ duyệt 7.0 · Rút"; rút xong có Hoàn tác | D80b-11, 11b (màn), 11c (máy chủ, quyền giữ nguyên) |
| 12 | Phân tích SOS bỏ cột Đạt từ V2 | Fast Track có lại ô và cột Đạt, cùng mẫu số với S1, S2, S3; lớp thường giữ nguyên. Bảng đo vừa khít: 1238 px ở khung 1280, 1398 px ở khung 1440 | D80b-12, 12b |
| 15 | Bảng dán "+ Học viên" không nhận SĐT HV | Thêm cột SĐT HV sau Email, chỉ cho người nhập được liên hệ ở Sửa cả lớp. Máy chủ tự kiểm quyền (403) và định dạng; ghi nhật ký như Sửa thông tin | D80b-15, 15b, 15c (gửi thẳng qua API), 15d |

Phép kiểm khác đổi theo: `prRaLuong` RA-LUONG-13 nới mẫu tìm (vẫn đòi gửi đúng `gui`); `domGia.ts` thêm `document.hasFocus`.

## Câu M (K19)

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Thêm HV có SĐT không sinh thêm việc hay chuông; xem trước Đạt từ không ghi dòng nào | D80b-15, D80b-9 (`total_changes` không đổi) |
| C3 | Số "sẽ thêm / sẽ bớt" bằng đúng chênh lệch tập Đang SOS sau khi lưu; Đạt cùng mẫu số với S1, S2, S3 | D80b-9, D80b-12 |
| F3 | Cột SĐT và xem trước Đạt từ: máy chủ tự chặn. Đề xuất Target dùng quyền cũ | D80b-15c, 9b, 11c |
| H1 | Đếm SOS dùng lại hàm của màn Đang SOS; mức của lớp đọc từ chính dòng lớp | D80b-9, 9c |

## Tốc độ

- Đường mới `xem-truoc-nguong`: 8 câu, 706 dòng ở dữ liệu đo; trần 18 câu, 756 dòng ở `tocDoDuong.ts`. Chỉ gọi khi Quản trị gõ mức, chờ 0,3 giây sau phím cuối.
- `/my-work`, hồ sơ HV, Phân tích: không thêm câu hay request. Hồ sơ lớp thêm một trường từ dòng lớp đã đọc.

## Chỗ đã tự chọn, PTA xem lại

1. **SĐT ở lớp Fast Track:** lưới đã kín 1440, nên cột nằm ở hàng "Cột trống", bấm "+ SĐT HV" thì hiện. Lớp thường hiện sẵn.
2. **Đề xuất Target:** rời ô thì không gửi, phải bấm Gửi hoặc Enter (Target của Head thì rời ô là lưu). Nút ghi "Rút" như chữ đang có trong app.
3. **Dải trang GV:** tách "PA" và "bài" vì mỗi số chỉ đếm một loại.
4. **Panel mở ra từ số quá hạn** của Bảng vận hành vẫn ghi "việc" (`phanTich/giaoVien.ts`, `donVi`): chưa đổi.
5. `KyVongNguongAdmin.tsx` chỉ có đường dẫn sang màn Chương trình nên không sửa.
6. "Lớp mở sau" chỉ ra số khác 0 khi HV có bài không thuộc lớp nào (bài đó đọc thẳng mức của chương trình). Khi đó hộp vẫn báo, vì số SOS đổi thật.

Không sửa `DauHoSo.tsx` hay tệp nào của 80a.

## Máy kiểm giao diện

`kiem.mjs --tu 1280 --bo 63,19` trên 7 tệp: 8 "phải sửa", đều là chỗ có sẵn từ trước (viền bàn phím nằm ở `index.css`, công tắc Còn dùng, dấu ⚠ ở trang GV, một thẻ bọc ở Bảng vận hành). Bốn script `kiem-chong-cat`, `kiem-o-soan`, `kiem-t8-cong-viec`, `kiem-tran-chu` KHÔNG KIỂM ĐƯỢC: cần gói `playwright`, máy không có.

## Để bấm thử cuối

- Quản trị: đổi Đạt từ của FOU cho lớp đang chạy, nhớ số "sẽ thêm", lưu, so với Đang SOS, rồi Hoàn tác.
- GVCN: bấm số Target, gửi đề xuất; Head duyệt; GVCN mở lại thấy số mới và hết "chờ duyệt".
- GVCN: gửi rồi Rút rồi Hoàn tác, Head vẫn thấy thẻ chờ duyệt.
- Head: dán bảng Excel có cột SĐT HV vào lớp thường và lớp Fast Track; mở hồ sơ HV vừa thêm xem số.
- Head: Phân tích SOS Fast Track ở 1280, bấm số ở cột Đạt.
