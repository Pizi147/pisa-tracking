# Bàn giao Đợt 17 · Thêm LT3, lộ trình Khác chỉ hiện tên (N381)

Nhánh `claude/dot-17-lt3-ee5ee0`, nền `e6d68018e`. Chưa gộp origin/main, chưa check đầy đủ, chưa push, chưa có PR: chờ PTA xếp lượt (sau Đợt 13 và 14). Kế hoạch: `ke-hoach.md`; danh sách chỗ đổi và chỗ giữ: `khop-khac.md`.

## Việc xong

| Việc | Commit | Kết quả |
|---|---|---|
| 1 | `dd7551622` | Có LT3 ở mọi ô chọn lộ trình, chạy như LT2; học xong LT2 thì gợi ý LT3 |
| 2 | `2fe62aa4d` | HV học lộ trình Khác: chỗ ghi lộ trình chỉ hiện tên đã đặt |
| 3 | `664506eb7` | Tên lộ trình Khác tối đa 15 ký tự; tên cũ dài hơn vẫn giữ |

## Đã kiểm

- Phép kiểm máy: `prDot17` (15 câu, D17-1a tới D17-3c) và các tệp cũ liên quan đều EXIT 0. `tsc` phần web EXIT 0. Check đầy đủ CHƯA chạy.
- Phép kiểm cũ có sửa: `hocVienLop` một câu mong đợi (danh sách lộ trình có thêm LT3); `prN224`, `prSvLoTrinh`, `prHotfixMoKhoa` đổi tên lộ trình mẫu dài hơn 15 ký tự.
- Migrate trên bản chép: lần 1 thêm LT3 (thứ tự 3, lịch 6 · 12 · 16 như LT2), lần 2 không đổi gì. Số HV, lớp, ghi danh, lộ trình, lượt MT, điểm trước = sau; `integrity_check` ok, khoá ngoại 0 lỗi. Hai tên cũ dài 18 và 16 ký tự còn nguyên.
- Máy kiểm giao diện (`kiem.mjs --tu 1280 --bo 63,19`, 10 tệp web đã sửa): 12 phải sửa, 13 nên xem. Chạy cùng lệnh trên bản trước Đợt 17 cũng ra 12 và 13, nên đợt này không làm tăng; chưa sửa các mục có sẵn.

## Bấm thử (bản chép, 1440 nền tối)

| # | Vai | Tình huống | Kết quả |
|---|---|---|---|
| 1 | Admin, TVV | Dò hồ sơ HV, trang lớp, một lượt MT, Lưu trữ, Phân tích, Công việc | Không còn "Khác" / `KHAC` chỉ lộ trình của HV |
| 2 | Head | Tạo lớp LT3; Tạo nhiều lớp; Sửa lớp | Có LT3; lớp LT3 mang lịch 6 · 12 · 16 |
| 3 | Head | Thêm HV vào lớp LT3 | Mặc định LT3, 3 MT; dòng Khác gõ 21 ký tự chỉ nhận 15 |
| 4 | Head | Sửa thông tin: Khác → LT3 | Thêm 3 MT; Lịch sử ghi "Speaking 1-1 → LT3" |
| 5 | TVV | Bước tiếp › Lộ trình mới LT3, lưu | Mở LT3, 3 MT; bảng sửa sau khi lưu có LT3 |
| 6 | TVV | Quay lại học, chọn Khác và đặt tên | Hồ sơ ghi đúng tên |
| 7 | Admin | Sửa nhãn lộ trình cũ LT1 → LT3, Hoàn tác | Đổi được, trả lại được |
| 8 | GV bộ môn | Đề xuất sửa lộ trình của HV học Khác | Ghi "đang là" + tên; gửi được LT3 |
| 9 | GV kiêm quản lý | Thẻ đề xuất: duyệt, huỷ quyết định | Tên thẻ "tên → LT3"; huỷ thì tên cũ trở lại. Gọi API, chưa bấm nút trên màn |
| 10 | Quản trị | Danh mục; bản tiếng Anh ở hồ sơ HV | Có LT3; Pathway ghi đúng tên |

Chưa thử trên web: nút Hoàn tác sau khi đổi Khác → LT3 ở Sửa thông tin (D17-2f có kiểm Hoàn tác, từ Khác sang LT2) · tệp Excel xuất MT (D17-2b có kiểm) · khổ 1280 chỉ mở bảng Thêm HV.

Ảnh 1440 ở máy này, không commit: `C:\Users\Admin\AppData\Local\Temp\claude\s\491825558423\scratchpad\anh\`.

## PTA đã trả lời (23/12)

1. **Lượt MT có điểm, rồi HV đổi nhãn từ Khác sang LT:** tệp Excel ghi "Khác" cho riêng các lượt đó. Để nguyên.
2. **Huỷ quyết định muộn bị báo lỗi (có từ trước Đợt 17, đã thử thấy).** Head duyệt đề xuất đổi từ lộ trình Khác sang LT, sau đó có người đổi lộ trình lần nữa, Head bấm "Vẫn huỷ quyết định" thì báo 'Lộ trình "Khác" mở ở Bước tiếp › Lộ trình mới.' Không mất dữ liệu; huỷ ngay sau khi duyệt vẫn chạy đúng. Không làm trong đợt này, PTA ghi vào Việc để sau; chỗ sửa: `loaiYeuCau.ts` 421, trả lại cả mã và tên.
3. **Thẻ đề xuất gửi trước Đợt 17** còn hiện mã `KHAC`. Để nguyên.
4. **Quản trị › Chương trình** còn dòng "FT · KHAC". Để nguyên.
5. **Bảng Thêm HV, chữ "Khác" bị cắt:** đã sửa. Lộ trình 68 → 78, Email 88 → 80, TVV 122 → 120, tổng giữ nguyên. Không bớt hết ở TVV vì ở 108 thì "Chọn" cụt thành "Chọ".

## Cần PTA quyết

- **Bảng Thêm HV, cột Trạng thái (có từ trước Đợt 17):** dòng vừa có lỗi vừa có lưu ý ("2 lỗi · 1 lưu ý") dài hơn cột 10 px, nên ở 1440 mũi tên mở chi tiết bị khuất và bảng cuộn ngang 10 px. Dòng trống thì không cuộn. Đo trước và sau khi sửa ý 5 đều ra 1409 / 1399. Khuyến nghị: sửa ở đợt giao diện kế tiếp, cho chữ ở cột này xuống hai dòng.

## Khi gộp

- Đợt 13 sửa chung `intake.ts`, `buocTiep.ts`, `trangThaiHv.ts`, `IntakePanel.tsx`, `PanelLoTrinhMoi.tsx`, `QuayLaiHoc.tsx`, `StudentManagePanel.tsx`; hai đợt cùng thêm dòng vào `migrate.ts` và `tests/run.ts` thì giữ cả hai.
- Có migrate `prDot17`: bản chính cần chạy nâng cấp mới có LT3.
- Tốc độ: không thêm request, không thêm câu SQL, chỉ thêm cột vào câu đang chạy.

## Check đầy đủ (23/12, chạy từng nhóm)

- Sáu nhóm phép kiểm, tốc độ (98 câu), `tsc` web, chín bước `kiem-*`: đạt. `sqld` bỏ qua vì máy không có sqld.
- Nhóm 6/6 phải chạy tách `prDot10`: `prChamTrung.tests.ts` dòng 216 chạy xong không trả nguồn hạn mặc định về như cũ, nên `prDot10` đứng sau nó thì đỏ bảy câu. Chạy riêng hai tệp này cũng đỏ y hệt; cả hai tệp giống main. `prDot10` chạy riêng: đạt. Chưa sửa, cần một dòng trả về nguồn thật.
- Đợt 17 làm đỏ hai câu, đã sửa số trong phép kiểm: SL-6 (Email 88 → 80), LOP (10) (mã ví dụ `LT3` → `LT9`).
