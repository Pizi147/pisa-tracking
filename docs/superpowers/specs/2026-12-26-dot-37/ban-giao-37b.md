# Bàn giao Đợt 37b

Nhánh `claude/dot-37b-tieng-anh-vi-pham`. Kế hoạch: `ke-hoach.md` cùng thư mục, mục 37b (Việc 2).

## Đã làm
- `shared/i18n/en/dot37b.ts` (96 khoá), thêm một dòng nạp ở `shared/i18n/en.ts`. Không sửa `server/src/yThuc`.
- `server/src/tests/prDot37b.tests.ts` (phép `EN-LOI-YT`), đăng ký ở cuối `run.ts`. Đỏ trước: 114 câu còn chữ Việt; sau: xanh.
- Gói từ điển Anh: 1.201,90 → 1.213,23 kB (gzip 403,63 → 406,81). Chỉ tải khi trang tiếng Anh. Máy chủ không đổi.
- Mở app tiếng Anh, GVCN Trần Ngọc Hà, hộp Xử lý (HV id 3): ba câu lỗi hiện tiếng Anh (chọn vi phạm không thuộc HV, mô tả quá ngắn, loại "Khác" quá ngắn).
  Cách gây lỗi: Playwright sửa thân yêu cầu trước khi gửi; câu lỗi do máy chủ thật trả, hộp thật hiện.
  Hộp Ghi vi phạm không chụp: câu lỗi của hộp đó ở `violations.ts`, ngoài năm tệp của phần này.

## Check
`npm run check` sau khi gộp `origin/main` (`ed98e388a`, có 37c và cách chạy check mới): EXIT 0, `CHECK ĐẠT` (458 s), `TẤT CẢ 9498 KIỂM TRA ĐỀU ĐẠT`, 655 tệp trên 655, commit `8d1b53fda`, có `EN-LOI-YT`.
Bước `sqld` bỏ qua vì máy cloud không có `sqld` (các ca Hrana chưa chạy).
Xung đột `run.ts` với 37c: giữ cả hai khối.

## [XM] cho PTA
1. Kế hoạch ghi 123 câu, phép kiểm đếm 114 (cùng cách quét, `{biến}` → 7). Chưa rõ chênh ở đâu.
2. Câu ở `yThuc` đi qua hằng số hoặc phép chọn `a ? b : c` vẫn tiếng Việt: cách quét của kế hoạch không đếm, chọn không làm. Đã thử bằng `dichMau('en', …)`:
   - `CHU_QUA_NHIEU`, `KEY_TAKEN_MESSAGE`, `MANAGE_MESSAGE`, `DA_HUY`, `DA_THAY`, `CAN_MOT_VI_PHAM`, `VUA_SUA`, `DANG_CHO` (hai câu), `DA_DOI`.
   - "Lần xử lý đã thu hồi — chỉ xem.", hai câu ở `xuLy.ts` chỗ `m.status === 'cho_duyet' ?`, "Không tìm thấy vi phạm." và "Không tìm thấy lần xử lý." (có dấu chấm).
   - `traLai.ts`: "… — việc Trao đổi với PH chỉ xem." (ghép từ `LY_DO_HE_THONG`), "Việc Trao đổi với PH của lần xử lý này đã xong hoặc đã bỏ…", "TVV đã rút yêu cầu — mở lại để xem."
   Muốn làm: thêm khoá vào `dot37b.ts` và một danh sách câu mẫu vào `prDot37b` (kiểu 37d Việc 8).

## Biết mà không sửa
- Trang tiếng Anh, Mô tả lập sẵn của việc vẫn "(bậc kế) · 3 vi phạm": nội dung máy lập, giữ có chủ đích (`CHO_PHEP_D`, `prEn.tests.ts`).

## Câu trợ giúp thành sai
Không.

## Để bấm thử cuối
- GVCN, trang tiếng Anh: hai người cùng mở một HV, một người xử lý trước, người kia bấm Lưu → câu lỗi tiếng Anh, chữ đã gõ còn nguyên.
- GVCN, tiếng Anh: Không xử lý, Thu hồi, Hoàn tác quá giờ; GV trả lời yêu cầu TVV trả lại; Tình hình học tập.
