# F09 / N144 · PR2 giao diện điểm đầu vào W1 / W2 / Grammar · khớp / khác

Không mockup mới: "thêm ô / dòng theo mẫu sẵn có" (plan.md 1.3b; PTA 07/12 XM-1, XM-2). Ảnh cặp = web TRƯỚC (main) | SAU (PR2), 1440 tối + 375 sáng.
Luật: N144 · XM-1 (lớp thường đầu vào L · R · Grammar · S) · XM-2 (form W1 · W2; W gộp cũ hiện "(gộp)"; Excel giữ W + thêm W1 / W2 / Grammar).

## Màn → thành phần → kết quả

| Màn | Thành phần | Kết quả |
|---|---|---|
| Thêm HV · lưới FT | `IntakePanel` + `cotLuoiNhap(false)`: Overall · L · R · W1 · W2 · W · S · Grammar (ô band 44 → 40, Grammar 60) | ĐỔI theo XM-2 |
| Thêm HV · lưới lớp thường | `cotLuoiNhap(true)`: + L · R · Grammar · S | ĐỔI theo XM-1 |
| Thêm HV · Dán Excel không tiêu đề | thứ tự 12 cột cũ giữ; W1 · W2 · Grammar nối sau Tuần bắt đầu; file cũ không báo thiếu | GIỮ (file cũ) |
| Sửa thông tin · FT | `ThongTinPanel`: L R W1 W2 S (+ Overall khi thiếu) + Grammar; "W x (gộp)" khi chỉ có W cũ | ĐỔI theo XM-2 |
| Sửa thông tin · lớp thường | L R Grammar S (trước: không có khối Điểm đầu vào) | MỚI theo XM-1 |
| Hồ sơ lớp FT · dòng Đầu vào | `BangHoSoLop` `MoRongEm`: W1 / W2 tách khi có; W gộp giữ ô gộp (colSpan 2) | ĐỔI |
| Bảng lớp thường · dòng Đầu vào | `BangDiemLopThuong` `MoRongThuong`: dòng cuối bảng "Điểm theo lượt", Grammar ở cột W (FOU: G+V) | MỚI theo XM-1 |
| Ngăn Tổng kết · FT | `BangLuot`: W1 / W2 tách khi có + "Grammar x" ô cuối dòng Đầu vào | ĐỔI |
| Ngăn Tổng kết · lớp thường | dòng đầu "Đầu vào L · R · Grammar · S" (trước: Overall) | ĐỔI theo XM-1 |
| Xuất Excel danh sách HV | `NganXuatDs` + `xuatDanhSach` + `bangXuatDanhSach`: cột chọn "Điểm đầu vào" = 8 cột Đầu vào OVR · L · R · W1 · W2 · W · S · Grammar (thứ tự lưới Thêm HV); có sẵn trong mẫu Kết quả Test; MT0 liên kết → điểm lượt | MỚI (chủ SP 07/12 "có đủ hết") |
| Hồ sơ HV | trang không hiện điểm đầu vào (trước và sau; đường đi kỹ năng máy chủ có điểm đầu vào nhưng web không vẽ) | GIỮ — [XM-3] |

## Thao tác TRƯỚC → SAU

| Việc | Trước | Sau |
|---|---|---|
| Ghi đầu vào FT có phiếu W1 / W2 | gõ W gộp tự tính tay | gõ W1 · W2, W + Overall tự tính (cùng `writingBand` MT) |
| Ghi đầu vào FT có phiếu IELTS (W gộp) | ô W | Thêm HV / Excel: cột W giữ. Sửa thông tin: W gộp cũ hiện "(gộp)", sửa L R S giữ W; muốn ghi W gộp mới → Thêm HV / Excel hoặc nhập Overall |
| Ghi Grammar | không có | ô Grammar (chữ ≤ 20, vd 35/50) — không vào Overall / SOS |
| Ghi đầu vào lớp thường | không làm được | L · R · Grammar · S ở Thêm HV, Dán Excel, Sửa thông tin |
| Dán Excel file cũ 12 cột | đọc đúng | đọc đúng, không báo thiếu W1 · W2 · Grammar |
| Xuất đầu vào ra Excel | không có | tick "Đầu vào …" (mẫu Kết quả Test có sẵn) |
| Xoá đầu vào (Sửa thông tin) | xoá hết ô | xoá hết ô (kể cả W gộp cũ) |

Không mất thao tác. [XM-W gộp] Sửa thông tin không còn ô sửa W gộp: theo XM-2 (form chỉ W1 · W2).

## [XM] / để sau
- Xuất Excel đầu vào: ĐÃ LÀM (chủ SP 07/12 "xuất excel sẽ có đủ hết") — Xuất Excel MT (`/xuat-mt`) là bảng điểm theo đợt MT, không thêm.
- [XM-3] Hồ sơ HV không hiện điểm đầu vào ở đâu (main cũng vậy) → không thêm trong PR này (cần chỗ trên mockup hồ sơ HV).
- Sửa cả lớp: lớp thường vẫn ẩn cột Điểm đầu vào (cột chỉ Overall, lớp thường không có Overall) — như bàn giao PR1.

## Ảnh cặp

`docs/anh/diem-dau-vao/` — trái TRƯỚC (gốc nhánh 77c6948 ≈ main về phần này) | phải SAU (#2699), mỗi màn `-1440` (tối) + `-375` (sáng); `-duoi` = cùng panel cuộn tới cuối.
Dữ liệu thử (seed demo): HV #6 Chu Minh Hiếu (MB FT 102) L 6 · R 6 · W1 5 · W2 6 · S 6 · Grammar 35/50 (trước: W 5.5); HV #8 Đỗ Gia Bảo (MB FOU 12) L 4.5 · R 5 · Grammar 35/50 · S 5 (trước: không nhập được);
bản chụp tổng kết lộ trình 40 (FT) / 45 (lớp thường) điền tay cùng số.

| Ảnh | Màn | Khác thấy được |
|---|---|---|
| `lop4-them-hv` | Thêm HV · lưới FT | + W1 · W2 · Grammar; **vừa 1440, không cuộn ngang** (đo: bảng 1399 / vùng 1399) |
| `lop6-them-hv` | Thêm HV · lưới lớp thường | + L · R · Grammar · S |
| `lop4-sua-hv` (+ `-duoi`) | Sửa thông tin · FT | Điểm đầu vào L R W1 W2 S + Grammar, Overall tính |
| `lop6-sua-hv` (+ `-duoi`) | Sửa thông tin · lớp thường | MỚI khối L R Grammar S |
| `lop4-sua`, `lop6-sua` | Sửa thông tin cả lớp | không đổi (đối chứng) |
| `lop4-dong` | Hồ sơ lớp FT · dòng mở | dòng Đầu vào tách W1 5.0 / W2 6.0 (trước: W 5.5 gộp hai ô) |
| `lop6-dong` | Bảng lớp thường · dòng mở | MỚI dòng Đầu vào 4.5 · 5.0 · 35/50 · 5.0 (Grammar ở cột G+V) |
| `lop6-bang` | Bảng lớp thường · đóng | không đổi (đối chứng) |
| `hv6` | Hồ sơ HV | không đổi (XM-3) |
| `tong-ket-ft` | Ngăn Tổng kết FT | Đầu vào W1 / W2 tách + "Grammar 35/50" |
| `tong-ket-thuong` | Ngăn Tổng kết lớp thường | "Đầu vào L 4.5 · R 5.0 · Grammar 35/50 · S 5.0" (trước: 5.0) |
| `hv-xuat-ds` (+ `-duoi` 375) | Ngăn Xuất danh sách HV | + ô cột "Đầu vào OVR · L · R · W1 · W2 · S · Grammar" (một dòng; cột W gộp vẫn xuất) |

Sửa khi chụp: lưới FT ở 1440 cuộn ngang 121 px và "Grammar" bị cắt → tiêu đề đệm 6 px như ô nhập, ô band 32 (đệm 2 px, ô nhập vẫn 28), Họ tên 108 · Email 92 · Overall 60 · Dự kiến thi 80 · Đã thi tới MT 96 · Trạng thái 80 (16cc53f0b).
Nhãn cột Xuất danh sách xuống hai dòng → bỏ "W" khỏi nhãn (d38aa2c2a).

## Rà impeccable (critique + audit, gọn)

- Không P0 / P1.
- P2 (có sẵn từ trước, ngoài phạm vi): ô Lộ trình lưới Thêm HV hiện "LT:" bị cắt ở 1440.
- P2: Sửa thông tin lớp thường 375 — ô S xuống dòng sau Grammar (vẫn đúng thứ tự L R Grammar S, đọc được).
- P2: Tổng kết lớp thường 1440 — dòng thông tin dài hơn nên "Thời gian" xuống dòng thứ hai (đọc được).
- a11y: ô mới có `aria-label` "<cột> dòng n"; Grammar `maxLength` 20; ô số `inputMode=decimal`; trạng thái không chỉ bằng màu (không đổi).

## Chủ SP chê ảnh #2699 (08/12 — plan.md N153 ⑤)

| Điểm chủ SP | Hiện trạng đã kiểm | Sửa |
|---|---|---|
| ① FT và lớp thường như bị tráo ô đầu vào | KHÔNG tráo: lop4 = MB FT 102 (FT) có Overall · L · R · W1 · W2 · W · S · Grammar; lop6 = MB FOU 12 (lớp thường) có L · R · Grammar · S (Grammar ở chỗ W, N144). Ảnh "trước" lop4-them-hv là trang lớp (gốc cũ chưa bấm được "+ Học viên") nên dễ hiểu nhầm. | Nhãn ảnh ghép ghi rõ "FT" / "lớp thường". |
| ② Sửa thông tin cả lớp ở lớp thường không điền được đầu vào | Đúng: panel chỉ có một ô Overall (FT). | Lớp thường: 4 cột "Đầu vào L / R / Grammar / S" (`suaCaLop.ts` ô dvL · dvR · dvGrammar · dvS, kiểm bằng `docDauVao` / `docGrammar`; lộ trình FT gửi các ô này → lỗi). Ô không gửi giữ giá trị cũ. Phép kiểm SL-1 (9b). |
| ② (phần môn học) | Môn chỉ FT (N22 ④ / N13). | N155 (chủ SP chốt 08/12) — xem mục dưới. |
| ③ Dòng Thi thật hồ sơ HV chỉ có Target | Chưa có KQ thì vẽ một ô gộp trống. | Từng ô L · R · W · S · OVR, chưa có = "–"; nhập dở hiện ô đã có (`IeltsAttempts`). Phép kiểm DV-9. |

## N155 — môn đăng ký lớp thường (chủ SP 08/12, nhánh `claude/n155-mon-lop-thuong`)

Môn = môn của chương trình (cùng danh sách, thứ tự với Progress / Final Test; FOU: L · R · G+V · P). Mặc định đủ môn; HV cũ chưa có môn = đủ môn.

| Thao tác | Trước | Sau |
|---|---|---|
| Sửa 1 HV lớp thường | không có Môn học | ô Môn học (NutMon theo môn chương trình), dưới Target |
| Sửa thông tin cả lớp thường | không có cột Môn | cột Môn học + "Áp cho n HV" trên thanh chọn; cột rộng theo số môn |
| Hồ sơ HV lớp thường | — | đầu hồ sơ hiện "Môn học" khi bỏ bớt môn |
| Thêm HV (FT + lớp thường) | không có ô Môn, mặc định đủ môn | ô "Môn học" của CẢ LÔ ở đầu panel cạnh Tuần bắt đầu (FT L · R · W1 · W2 · S; lớp thường môn chương trình), mặc định đủ; đổi riêng từng em ở Sửa thông tin. Không làm cột từng dòng: lưới FT 1440 đang vừa khít, thêm cột ~220 px sẽ cuộn ngang |
| Bỏ môn | — | như FT: bài chưa thi rời đợt; bài ĐÃ CHẤM giữ điểm nhưng ra khỏi kết quả + SOS (FT D7); bật lại trả về; bàn giao chuyển lớp lọc môn (`monBanGiao` chung, lộ trình lúc ra lệnh) |

Ảnh cặp (#2699 | #2738, `docs/anh/diem-dau-vao/n155/`): `lop4-them-hv`, `lop6-them-hv`, `lop6-sua`, `lop6-sua-hv` (+ `-duoi`), `hv8`; 1440 + 375. Phép kiểm MDK-N155, MDK-N155b; MDK-3d đổi (lớp thường gửi khoá FT → "không hợp lệ").

- Hai giới hạn cũ (bàn giao, SOS bài đã chấm) đã làm theo FT (PTA 08/12).

## Chủ SP duyệt #2699 + #2738 trừ 2 điểm (08/12)

| Điểm chủ SP | Hiện trạng đã kiểm | Sửa |
|---|---|---|
| ① "Tổng kết: điểm cuối để so phải là điểm thi, sao lấy MT cuối?" | Ngăn Tổng kết HV (FT) có hàng cuối "Tổng kết · MT4 so đầu vào" lấy `luotDaiDien` (MT cuối, luật 12/11). | Hàng cuối = **Thi thật** (L · R · W · S · OVR của kết quả thi thật) so đầu vào từng kỹ năng; chưa có điểm → "chưa có điểm", không thi → "Không thi"; không lấy MT thay. W đầu vào = W gộp từ W1 + W2 (`wDauVao`). Lớp thường giữ nguyên: Final Test đã là hàng cuối của bảng. Tab Tổng kết LỚP: **đã bỏ** nhóm "MT cuối" (PTA 08/12 — luật chủ SP mới hơn mockup bản 2); nhóm Thi thật đủ L · R · W · S · OVR + Kết quả. Xuất Excel không dùng `luotDaiDien`. |
| ② "Hàng cột cần cân đối" | Bảng MT trong ngăn Tổng kết: cột chữ rộng, ô điểm chen chúc. Thêm HV FT: Lộ trình cắt "LT:", ô band hẹp. Sửa cả lớp lớp thường: cột Môn thừa chỗ. | Bảng MT: ô điểm cùng bề rộng (44 · OVR 52 · Kỳ vọng 68), Kết quả nhận phần thừa. Thêm HV: Lộ trình 84, Email 86, Trạng thái 78; xem dòng ④ bên dưới. Sửa cả lớp: cột Môn 32 + 44 × số môn. |
| ③ PTA rà ảnh can-doi (08/12) | Thẻ Thi thật Tổng kết FT chật (Sửa xuống dòng). Lớp thường: Kết quả chạm mép phải. Ô band cắt "6.5". Case xong ghi "reading". | Thẻ đầu: cột Thi thật nhận phần thừa, L · R · W · S · Sửa một hàng. Bảng lớp thường: lề ô 8 px, mép 12 px, chip điểm một dòng, "Không đạt: …" không ngắt. Ô band như trên. Tên Case qua `tenKyNang` → "Reading". |
| ④ PTA rà can-doi lần 2 (08/12): Họ tên + Email hẹp nhất (~5 / ~2 ký tự vừa ô) | Đệm trong ô nhập 9,6 px, cột Email 70. | PTA chọn A (không cuộn ngang ở 1440; Dán Excel là đường nhập chính, ô đang gõ vẫn cuộn chữ). Đệm ô nhập 6 px. **Lớp FT 1440** (px): # 32 · Họ tên 98 · Ngày sinh 164 (chữ gợi ý "dd/mm/yyyy" không sát mép) · Email 114 · Overall 54 · L R W1 W2 W S 40 · Grammar 68 · Target 80 (giữ cho "6.5 KCK") · Dự kiến thi 82 ("12/2026") · Đã thi tới MT 60 (tiêu đề 2 dòng, giá trị một chữ số) · Tuần bắt đầu 128 · Lộ trình 76 (LT1 / LT2 / RF) · TVV 122 (đệm ô 2 px — "Chọn" không cắt) · Trạng thái 78 ("✓ Sẵn sàng" / "1 lỗi · 1 lưu ý") = 1396. Đo gõ đến khi tràn: Họ tên 9, Email 11 ký tự; mọi ô khác hiện trọn giá trị mẫu (scrollWidth = clientWidth); không cuộn ngang. 20 ký tự mỗi ô cần thêm ~230 px — không có ở 19 cột. **Lớp thường 1440:** phần dư tới 1396 dồn cho Họ tên (45 %) + Email (55 %): Họ tên 25, Email 26 ký tự. **375:** không cộng phần dư, lưới cuộn ngang như cũ (11 / 13 ký tự). |
| ④b PTA hỏi khối "Môn học" FT biến mất ở ảnh SAU | — | Không bỏ: ô Môn học (N155) hiện khi xem trước trả về (`coTheDoiMon`); ảnh lần trước chụp trước lúc đó (server mới bật, ~4–6 s). Kịch bản chụp chờ ô Môn học; ảnh mới có ✓L ✓R ✓W1 ✓W2 ✓S. |
