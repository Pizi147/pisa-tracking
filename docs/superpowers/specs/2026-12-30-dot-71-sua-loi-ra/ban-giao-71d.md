# Bàn giao Đợt 71d · nhóm 7 (Danh sách học sinh, Phân công GV, Lưu trữ) và L2-L09

Nhánh `claude/dot-71d-danh-sach-ab27d5`, gốc `9701df834`. Chưa mở PR, chưa `npm run check` đầy đủ.

## Đã sửa
Ca kiểm ở `server/src/tests/prDot71d.tests.ts`: chạy component thật trên DOM giả (`domGia.ts`), dữ liệu tên giả.

| Lỗi | Sửa | Ca |
|---|---|---|
| K4-L07 Chờ đổi hai lịch khác tuần | Mỗi tuần một nhóm có nút riêng; Huỷ, Đổi ngày chỉ gửi mã của tuần đó. Một tuần: hộp như cũ. Nhãn dòng lớp ghi đủ các tuần, mỗi tuần một dòng (soi màn thật thấy một dòng thì tràn sang cột L) | 71d-L07, L07b |
| K4-L02 Xuất "Cả chi nhánh" | Đang tìm / lọc TVV thì mở hộp Xuất mới đọc lại danh sách không kèm hai ô đó; đọc lỗi thì có Thử lại. Phạm vi giữ nguyên | 71d-L02 |
| K4-L04 ô Tìm | Bấm menu, Back thì ô tìm theo; chữ cũ không tự đẩy lên lại (cách của Lưu trữ) | 71d-L04 |
| K4-L05 tìm lớp chưa có HV | Lớp 0 HV khớp mã vẫn hiện, xếp sau lớp có HV khớp (khi không tích lọc, không lọc TVV) | 71d-L05 |
| K4-L06 việc "HV mới" | Tháng thi ghi `mm/yyyy`, ngày đủ ghi `dd/mm/yy` | 71d-L06 |
| K4-L08 Quay lại học nhiều HV | Tích rồi gõ tìm người khác, hộp vẫn ghi tên | 71d-L08 |
| K4-L13 Tất cả · Fast Track · Lớp thường | Số đếm theo danh sách đang hiện (Tất cả, Đang SOS). Lịch thi, Phân công GV: **bỏ số** (xem câu cho PTA) | 71d-L13 |
| K4-L16 tuần đầu sau tuần cuối | Không khung chờ, không "…" | 71d-L16 |
| K4-L18 Lưu trữ › Đã xoá | Cột Học viên còn tên và mã (đã có cột Lớp); tìm theo lớp vẫn ra; Quản trị giữ nguyên | 71d-L18 |
| L2-L09 tìm trong "HV của tôi" | "Không có trong HV của tôi" + nút "Tìm ở mọi HV {chi nhánh}", giữ chữ đã gõ; người không xem rộng hơn thì không có nút | 71d-L2-09 |

Không lỗi nào bị bác: cả 10 lỗi đều thấy trong mã.

## Câu cần PTA quyết
- **K4-L13:** ở tab Lịch thi và Phân công GV, danh sách nằm trong trang con nên khung ngoài không biết đang hiện bao nhiêu lớp. Đang làm: không ghi số ở hai tab đó. Đề xuất giữ vậy; muốn có số thì trang con báo số lên (thêm một đợt nhỏ).

## Câu K19
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| E2, E5 [M] | Chờ đổi: Huỷ, Đổi ngày và Hoàn tác theo đúng các lịch của một tuần, không đụng tuần khác | 71d-L07 |
| F3 [M] | Không đổi quyền, không đổi API; nút "Tìm ở mọi HV" chỉ hiện khi người đó đổi được phạm vi, máy chủ vẫn là nơi chặn | 71d-L2-09 |
| H1 [M] | Số ở Tất cả · Fast Track · Lớp thường đếm từ cùng danh sách và bộ lọc với bảng | 71d-L13 |
| U21 [B] | Không đổi cách lưu | – |

Không sinh việc, không đổi tuyến, chuông, sự kiện HV, migrate. Phần "lưu lỗi giữa chừng" và "trang cũ chưa tải lại": không đổi đường ghi.

**Tốc độ + compute:** không thêm request khi mở màn, không thêm câu SQL. Mở hộp Xuất lúc đang tìm / lọc TVV: thêm 1 request `/hoc-vien-lop` (TVV, CX: 2).

**Chú thích `ponytail:`:** không có.

## Để bấm thử cuối
1. **Lead, Phân công GV:** một lớp có hai lịch đổi GV khác tuần: bấm "Chờ đổi", thấy hai nhóm; Đổi ngày một nhóm, nhóm kia đứng yên; Hoàn tác.
2. **TVV, Danh sách học sinh:** tìm tên HV không thuộc mình, bấm "Tìm ở mọi HV", thấy HV, chữ còn. Đang lọc như vậy mở Xuất Excel, chọn "Tất cả" (người xem cả chi nhánh: "Cả chi nhánh"): đủ HV, không theo chữ đang tìm.
3. **Admin, Danh sách học sinh:** tìm mã lớp chưa có HV thấy hàng 0 HV; tích một ô lọc, số ở Fast Track / Lớp thường đổi theo.
4. **Admin, Lưu trữ:** tích hai HV, gõ tìm người khác, "Quay lại học": hộp vẫn ghi tên hai HV.

## Kết quả chạy
- Phép kiểm mới: 11 ca `71d-*`, đỏ cả 11 trên mã trước khi sửa, sau khi sửa đạt cả.
- 67 tệp phép kiểm liên quan, hai lượt: 1115 đạt, 0 đỏ; 1191 đạt, 1 đỏ. Ca đỏ là `prSuaLoiA` SLA-1 so nguyên văn danh sách phụ thuộc của bước đếm trong hộp Xuất; đã thêm `dangDocCa` vào chuỗi (ý ca giữ nguyên), chạy lại tệp đạt. Sau lần sửa nhãn cuối: chạy lại `prChanRoiNhap`, `prDot65a`, `prDot71d`, đạt cả (402).
- `tsc` web và máy chủ: EXIT 0. Chín `scripts/kiem-*` đạt (chạy trước lần sửa nhãn cuối; `kiem-css` chạy lại sau, đạt).
- `kiem.mjs --tu 1280 --bo 63,19` trên 7 tệp `.tsx`: 7 "phải sửa", 8 "nên xem", giống hệt mã trước khi sửa (chạy trước lần sửa nhãn Chờ đổi).
- Màn thật trên bản chép dữ liệu (đã migrate; thêm hai lịch đổi GV và xoá hai HV đã lưu trữ để có chỗ soi, bản chép đã xoá sau khi chụp), tối, 1440 và 1280: 18 cặp ảnh trước / sau ở scratchpad `anh/`, không commit (có tên HV thật).
- Ảnh nhãn Chờ đổi (`05b`) chụp khi xuống dòng bằng `index.css`; sau đó chuyển sang lớp `whitespace-pre-line` trong `GocPhanCongGv.tsx` để không sửa tệp ngoài danh sách. Đã kiểm thứ tự CSS (lớp đè được quy tắc cũ), `tsc`, ba tệp phép kiểm (402); không chụp lại.
- Chưa `npm run check` đầy đủ.

## Thấy thêm, chưa sửa
- Danh sách học sinh, tìm không ra ở một chi nhánh: nút ghi "Tìm ở Mọi chi nhánh" (chữ M hoa giữa câu), có từ trước.
