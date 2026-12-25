# Bàn giao 37d · Tiếng Anh cho GV, phần còn lại; log check

Nhánh `claude/dot-37d-tieng-anh-con-lai`. Luật: K5, K6, K13, K20; D11.

## Đã làm
- **Việc 7:** hộp Dời lịch (`HopThaoTacMt`) dò câu hỏi lại bằng chính câu của trang, nên ở tiếng Anh cũng hiện "Move into this week anyway". Đã bấm thử dữ liệu mẫu hai tiếng: lần một hỏi lại, lần hai lưu.
- **Việc 8:** `shared/i18n/en/dot37d.ts`, câu lỗi còn lại của màn GV có bản Anh. Máy chủ không đổi.
- **Việc 9:** không còn thay đổi riêng. Main đã sửa đúng lỗi này (`xaLog` ở `chayNhom.ts`, #3530) trong lúc làm; khi gộp giữ bản của main.

## Số đo
- Máy chủ không đổi. Gói từ điển Anh (web, chỉ tải khi chọn EN): 1.201,90 → 1.206,82 kB (gzip 403,63 → 405,48 kB).
- `npm run check` sau khi gộp main: EXIT 0, 9499 phép, 655/655 tệp, `CHECK ĐẠT`. sqld bị bỏ qua (cloud không có sqld).

## Biết mà không sửa
- Hộp Dời lịch ở tiếng Anh: phần đầu câu ("Chỉ cách MT3 đúng một tuần.") vẫn tiếng Việt, vì biến không dịch theo mẫu (`giaTri`, `shared/i18n/index.ts`).
- Cùng kiểu `process.exit` ngay sau khi in: `run.ts`, `sqld.run.ts`, `tocDo.run.ts` (kế hoạch bảo không sửa; #3530 có thể đã lo một phần, chưa soát).

## [XM]
- Dịch cả các câu trong danh sách kế hoạch, không bỏ câu nào theo D11: chưa soát từng câu xem GV có gặp không.
- "Bạn chỉ xem được việc của mình." đã có bản Anh ở `b.ts`, không thêm lại.
- Phép 37d-7 chỉ soi nguồn web và câu từ điển; cách hộp chạy thật là do bấm thử.

## Để bấm thử cuối
- GV tiếng Anh, ở lưới điểm Test → ô → Reschedule: dời một kỹ năng MT sang tuần cách lượt khác đúng một tuần; bấm Reschedule, rồi "Move into this week anyway". (Lúc thử cloud mở hộp từ hồ sơ Mock bằng cách giả lượt không gắn lớp, chưa đi đường lưới điểm.)
