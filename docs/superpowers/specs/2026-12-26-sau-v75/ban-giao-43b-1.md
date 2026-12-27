# Bàn giao 43b-1 · Case sang thẳng GV mới

Nhánh `phong/dot-43b-1-sang-thang`, chưa push, chưa có PR. Kế hoạch: `43b-chuyen-lop.md`, Việc 1 đến 6.

## Đang ở đâu
- Xong, đã commit: Việc 1 (đổi chủ theo lô), 2 (chuyển lớp), 3 (đổi GV), 4 (một tin nhận Case), 5 (Case ghi nhận từ ai).
- Chưa làm: Việc 6 (`43b-6`, ba lỗi nhỏ) · thử bản chép `mig.sqlite` · `/ponytail-review` · gộp main và `npm run check` · push, PR nháp.
- Lượt phép kiểm rộng quanh chuyển lớp chạy sau Việc 4: xanh, trừ GG-10 (đã nới trần, chạy lại xanh). Nhóm 4 hết 280 giây ở `prDot32f`: các tệp xếp sau nó chưa chắc đã chạy. Sau Việc 5 chỉ chạy `prDot43b`, `prDot21a`, `prN140`. Check đầy đủ chưa chạy lần nào.

## Việc 6: chỗ cần sửa
- `ketThucLop` (`classes/xoaKetThucLop.ts`): kiểm `quyenLenh` của các quyết định đến lớp trước mọi `canXacNhan`.
- `chuyenViecNguoiNghi`, `traLaiViecNguoiNghi` (`cases/owner.ts`): mục `g` cất dòng `cho_nhan` cũ vào `cho` trước `giuVaTha`; khôi phục trả dòng về y cũ và `baoNhanCase`.
- `traHanNhanTin` (`classes/lienPhongBan.ts`): lần theo bản `ghi_dao` đã hoàn tác tới hạn gốc, chạy cả khi hạn trước bằng hạn sau; gỡ chú thích `shortcut:`. Gọi từ `phanCongGv.ts` và `hoanTacLenh.ts`.

## Đã chọn trong mã
- Cờ ở `mac_dinh` của dòng `cho_chuyen`: 1 = sang thẳng · 2 = sang thẳng nhưng chỉ chờ GV đúng môn · 0 = luật cũ (Case đang treo, GV nghỉ).
- Sang ngay trong lần chuyển thì đổi người từ mốc; chờ lớp có GV thì từ hôm Case thật sự sang. Hạn của GV mới luôn đếm từ hôm nay.
- Tin `nhan_case:{lớp}:{GV}:{ngày}` không vào bản ghi Hoàn tác, đảo xong thì đếm lại. Đổi GV của lớp không gửi tin này vì tin nhận lớp đã ghi số Case.
- `vi` (Việc 5) xét lớp HV học ngày đổi người, không phải lớp đang học như kế hoạch: HV về lại lớp cũ thì kỳ cũ vẫn là "Chuyển lớp".
- Web chỉ thêm một dòng "Chờ phân công GV · {lớp}" cho `cho_gv`, vì không có thì hiện nhầm nút Tiếp tục / Dừng hẳn. Màn đầy đủ là Việc 7.

## [XM]
- Ô GV để trống: Case chờ GV đúng môn, GVCN không nhận thay (cờ 2). Đề xuất: giữ.
- Case có cờ giữ khoá chống trùng (kế hoạch: xoá), để SOS / Case mới gộp đúng Case. Đề xuất: giữ.
- Tin của người giữ giữa chừng (A → B → C cùng ngày) để nguyên. Đề xuất: giữ.
- Đổi GV bộ môn sau quyết định chuyển lớp: dải gọi tên GV mới, việc Bàn giao vẫn ở GV cũ (`pta-da-quyet.md`). Chưa kiểm, sơ bộ không nằm trong đường Case này.

## Tốc độ (trần đã nới, lý do ở `tocDoDuong.ts`)
Case đổi chủ ngay trong lần lưu, trước đây lúc GV mới bấm nhận. Câu SQL: quay lại ngay 377 → 386 (đo 380) · `chuyenNgay` 252 → 269 (đo 263) · `luuPhanCong8Lop` 179 → 210 (đo 204) · `hoanTacPhanCong8Lop` 76 → 82 (đo 78) · 37a-11 456 → 465 (đo 459). Lượt mạng: lưu phân công 72 → 80 (đo 74 đến 76) · 37a-13 140 → 156 và 130 → 144 (đo 150, 138). Số câu không theo số Case (1 Case 234 = 4 Case 234, đo trước Việc 4).

## Để bấm thử cuối
- Chuyển một HV có Case sang lớp khác: Case ở GV mới ngay, GV mới có một tin "Nhận Case · n HV"; Hoàn tác thì Case về và tin bớt HV.
- Chuyển sang lớp chưa có GV: Case ghi "Chờ phân công GV", GV cũ vẫn sửa được; xếp GV xong thì Case sang.
- Đổi GV của lớp đang có Case: hộp Lưu ghi "Nhận ngay", GV mới chỉ nhận tin nhận lớp.
