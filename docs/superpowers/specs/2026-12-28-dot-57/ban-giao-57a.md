# Bàn giao Đợt 57a (nhánh `claude/dot-57a-ket-qua-dau-ra`)

## Trạng thái
Xong 7 việc của kế hoạch 57a, PR nháp, chưa gộp. Không migrate, không đổi mã máy chủ, không đụng tệp của 57b, 42e, 43a-1.

| Việc | Làm gì | Tệp chính |
|---|---|---|
| Bảng theo khung | Hồ sơ Lớp từ 1280 trở lên: mỗi HV một dòng, Chốt ở cuối dòng; chốt rồi thì "✓ ngày · Bỏ chốt" | `CuoiKhoaLop.tsx` (`bangMoi`), `index.css` `.kqt-*` |
| Thiếu gì nói đúng ô đó | Bấm Chốt khi thiếu: chữ nhắc ngay dưới ô, con trỏ vào ô | `dongKetQua.ts` (`thieuDeChot`) |
| Nhận xét lưu ngay | GVCN rời ô là lưu, "✓ Đã lưu · Hoàn tác" tại ô; mất mạng, có người sửa trước: chữ còn nguyên | `ONhanXetKhoa.tsx` |
| Hướng dẫn | Năm câu ở `ql.ts`, `gv.ts` theo nút mới | `shared/huongDan/` |

Panel Chốt lộ trình ở Công việc và Hồ sơ Lớp dưới 1280 giữ bố cục cũ. So từng điểm ảnh với main: panel giống hệt; dưới 1280 chỉ đổi chữ Đạt từ xanh lá sang xanh dương.

Ngoài danh sách tệp của kế hoạch: `scripts/man-gv.json` (+2 dòng, máy sinh, phép kiểm EN đòi), `shared/i18n/en.ts` và `server/src/tests/run.ts` (dòng đăng ký).

## [XM]
1. Head đọc nhận xét dạng chữ. Khung vẽ ô sửa cho cả Head; kế hoạch ghi "quyền như nay", mà web nay chỉ GVCN có ô. Máy chủ vốn cho Head ghi. Đề xuất giữ.
2. GVCN vẫn có ô tích (khung không có) để giữ "Nhận xét chung" cho nhiều HV. Bấm ghi là lưu ngay, có Hoàn tác. Đề xuất giữ.
3. Lý do bỏ chốt không bắt buộc, theo luật đang chạy; khung bắt buộc. Đề xuất giữ.
4. Dải nhóm (Lên BE, Học lại…) thành nút "Chọn · Lên BE 3" ở hàng đầu cùng thanh áp chung. Đề xuất giữ.
5. Ngày sinh chỉ hiện khi hai HV trùng tên, vì khung không có. Đề xuất giữ.
6. HV đã chốt đứng nguyên chỗ, không dồn lên đầu. Đề xuất giữ.
7. Máy chủ gộp các lần chốt liền nhau của cùng một người thành một lượt: Hoàn tác ở hàng đầu có thể gồm nhiều HV, Hoàn tác ở thông báo góc màn chỉ HV vừa chốt. Đề xuất giữ.
8. Kế hoạch nhắc ô "Tạo bàn giao" và "cảnh báo lớp đích trùng lịch": không tìm thấy trong mã trước khi sửa, nên không có gì để giữ. "Lưới điểm cuối trang" vốn ẩn ở cách xem này, không đụng.
9. Skill `thiet-ke` và `kiem.mjs` không có ở máy cloud: đi `impeccable` → `unslop`; máy kiểm ghi KHÔNG KIỂM ĐƯỢC, thay bằng đo tràn bằng Playwright. PTA chạy lại `kiem.mjs` trên máy có skill.

## Để bấm thử cuối
- Head, lớp thường đã có điểm Final: chốt một HV khi HV khác đang chọn dở → dòng kia giữ nguyên chữ. Chốt thiếu lớp / tuần / lý do → nhắc đúng ô.
- Head: chốt → hộp giao việc → "Chốt và giao việc": việc Bàn giao, Trao đổi với PH, Chuyển lớp sinh đúng như chốt ở thanh cuối trước đây.
- Head: Bỏ chốt rồi Hoàn tác; HV đã chuyển ngay; Lên FT chưa có Target; Không đạt MT0; Reset bậc của riêng một HV; + Mở lớp mới từ ô Lớp ở dòng.
- GVCN: gõ nhận xét, bấm sang tab khác ngay khi chưa rời ô; hai GVCN cùng sửa một HV.
- TVV, GV bộ môn: chỉ chữ, không nút.
- Lớp 20 HV trở lên ở 1280, giao diện tiếng Anh.
