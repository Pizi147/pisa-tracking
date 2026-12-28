# Bàn giao phần 43a-2: tab Hành trình của Hồ sơ HV

Nhánh `claude/dot-43a-2-hanh-trinh`, nền `38317f694`, đã gộp main tới `315cba4ed` (43c). Phiếu `43a-ho-so-hv.md` Việc 5 đến 8. Khung `thiet-ke/v75` màn 6, tab Hành trình. Khung → web và bảng thao tác: `khop-khac-43a-2.md`.

## Đã làm
- **Máy chủ (Việc 5):** `GET /students/:id/su-kien?lo-trinh=` (`students/suKien.ts`) trả mốc và "Sự kiện khác" của một lộ trình: SOS (bước và Case xổ dưới mốc), Case lẻ, xử lý vi phạm, vi phạm chờ, chuyển lớp, đổi GV, tình hình, tạm dừng, đổi Target, việc tay. Quyền lọc ở máy chủ; BPXL chỉ nhận tên và ngày SOS.
- **Tab (Việc 6):** `hoSo/HanhTrinhHv.tsx`. Mới ở trên, mỗi giai đoạn mở đầu bằng một MT, trên cùng là Sắp tới, dưới cùng là Bắt đầu lộ trình. Chia giai đoạn bằng `chiaGiaiDoan` (`shared/domain/suKien.ts`). Mọi vai có tab. Link cũ `?tab=hanh-trinh` mở đúng tab này.
- **Bàn giao (Việc 7):** dòng "Bàn giao · Còn chờ {tên}" hoặc "✓ Đã đủ" dưới mốc chuyển lớp, đổi GV, không có hạn ngày; bấm mở phiếu sẵn có. Khung xem có nút **Sửa** cho người được ghi, "‹ Bàn giao" để về. Chuyển lớp không bàn giao: "Phiếu chuyển lớp" chỉ xem, mở từ mốc và từ "từ FT 21" ở đầu hồ sơ.
- **Chốt (Việc 8):** bảng điểm HV chuyển lớp giống HV thường (`43a2-8`), hướng dẫn, bản Anh, trần tốc độ. "Lớp đã học" xuống cuối tab Hành trình.

## Khác phiếu
| Phiếu | Làm | Lý do |
|---|---|---|
| Lớp `.hs-moc` cho mốc | `.hs-mh` | `.hs-moc` đã là đường tới Target, trùng tên làm vỡ thẻ đầu |
| Tình hình luôn mở khung tình hình | GV báo TVV thì mở việc Trao đổi với PH | khung tình hình báo không thấy với chiều này |
| Ngày bắt đầu lộ trình dd/mm/yy | Mã tuần, như khung | khung ghi `W1 JUN` |

## [XM] cho PTA
1. Lộ trình tính từ ngày bắt đầu tới ngày lộ trình kế bắt đầu; lộ trình đầu nhận cả sự kiện trước ngày bắt đầu, để không mất mốc nào.
2. Lần xử lý vi phạm đã thu hồi, còn nháp, huỷ, bị thay hoặc rút thì không hiện; "Head từ chối" vẫn hiện.
3. Case đã đi tiếp sang MT sau chỉ đứng ở MT sau, không để dòng "Tiếp ở MT…" ở mốc cũ.
4. Đổi GV gộp một dòng theo lớp, ngày và phiếu; có cả lần đầu gán GV ("Chưa có GV → …"). Không có phiếu thì nằm ở Sự kiện khác.
5. HV tạm dừng còn thiếu bàn giao mà không chờ ai: ghi "Chưa đủ".
6. Lớp thường: Case đứng dòng riêng; việc phối hợp của Progress, Final là một mốc theo tên tuyến. BPXL chỉ thấy mốc của MT.
7. "n sự kiện" đếm theo cái người đó được xem, nên hai người có thể thấy hai số.
8. SOS ở mốc lấy mức của tuyến; ô SOS đầu hồ sơ tính thẳng từ điểm. Trên 19 lượt SOS mẫu, 17 khớp; 2 lượt lệch là lượt chưa có tuyến, không có mốc SOS.
9. Bản Anh: tên người ở dòng đổi GV giữ nguyên; "GVCN" ở dòng đó chưa dịch.
10. Lý do tạm dừng chỉ hiện ở lần đang dừng, như đầu hồ sơ; lần đã qua chỉ có ngày.
11. **Chờ chủ SP.** GV vào hồ sơ chỉ nhờ cùng chi nhánh, không dạy lớp đó: có nên thấy tên người ở mốc bàn giao không? PTA 29/12: mặc định giữ như hồ sơ trước đây, nên dòng Bàn giao ghi "Chưa đủ", mốc Đổi GV chỉ ghi môn; máy chủ không gửi tên (`43a2-5e`). GVCN, GV bộ môn của lớp, Head, TVV, CX, GĐCN vẫn thấy tên.
12. Nút Sửa hiện cả khi phiếu chưa xác nhận, cho người ghi được phiếu.

## Để bấm thử cuối
- GVCN lớp cũ, GV bộ môn lớp cũ, GV lớp mới mở cùng một phiếu từ Hành trình: ai có Sửa, sửa được môn nào, sửa xong "‹ Bàn giao" thấy chữ mới, dòng "Còn chờ" đổi theo.
- Bấm từng loại mốc: SOS, bước trong SOS, Case, vi phạm, vi phạm chờ (sang tab Ý thức), tình hình hai chiều, việc tay.
- Mở việc từ mốc, làm xong, đóng: mốc cập nhật mà không phải tải lại trang.
- Đổi lộ trình ở hàng đầu trang khi đang ở tab Hành trình; HV có hai lộ trình trở lên.
- TVV, BPXL, GV khác lớp cùng chi nhánh: không có việc tay, BPXL chỉ có SOS và MT.
- Tiếng Anh: tab Hành trình và Phiếu chuyển lớp.

## Tốc độ + compute
Đường mới, chỉ gọi khi mở tab. `tocDo.run` (HV mẫu 1): QL 19 câu, QT 18, GVCN 20, GVBM 20, TVV 19, BPXL 6; trần là số đo lần đầu + 4 (lọc tên của [XM 11] thêm một câu cố định). Số câu không theo số mốc (`43a2-5c`: 25 và 25 với QL, 26 và 26 với GV).

Bản chép dữ liệu thật, `scripts/do-it.py`, đo trước khi thêm câu của [XM 11]:

| Người xem, HV | Câu | Dòng trả | Bước máy, bản đầu → sau khi sửa |
|---|---|---|---|
| CX, HV 11 mốc | 17 | 74 | 22.731 → 7.666 |
| CX, HV 1 mốc | 16 | 22 | 19.144 → 3.823 |
| GV, HV 9 mốc | 21 | 36 | 15.669 → 5.443 |
| GV, HV 1 mốc | 20 | 15 | 19.540 → 3.645 |

Bản đầu đọc theo khoảng ngày của cả trung tâm; nay đi từ HV. Xổ bước, Sự kiện khác, Phiếu chuyển lớp: 0 request. `GET /students/:id` không thêm câu nào.

## Đã kiểm
- `prDot43a2.tests.ts`: 10 phép. Bỏ thử từng chốt (lọc BPXL, lọc việc tay, đếm Case của SOS) thì đúng phép đó đỏ.
- 45 tệp kiểm liên quan chạy lẻ: xanh. `prVaiB` chạy lẻ đỏ đúng 14 phép như main (cần dữ liệu của tệp chạy trước).
- Đọc thử cả 954 hồ sơ trên bản chép dữ liệu thật (CX, một TVV, một GV): 0 lỗi, không mốc nào hỏng ngày.
- Bấm app mẫu (Head, GVCN, GVCN lớp cũ, TVV, BPXL), 1440 tối và 1280 sáng: không tràn ngang, không lỗi mạng sau khi sửa.
- Rà bảo mật (một agent đọc lập): không có lỗi phải sửa; hai chỗ đáng xem là [XM 10] và [XM 11], đều đã siết.
- `tocDo.run`: 99 phép đạt với trần mới.
- Máy kiểm: 26a báo nhầm (viền focus chung ở `index.css`).
- `npm run check` đầy đủ: ĐẠT trên `9364ae992`, EXIT 0, 10741 phép; chi tiết ở mô tả PR.
