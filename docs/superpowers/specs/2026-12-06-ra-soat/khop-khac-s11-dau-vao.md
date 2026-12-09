# S11 — Đầu vào hồ sơ HV + danh sách lớp + N156 để sau (PTA giao 09/12)

PR sửa lỗi, không đổi bố cục; chỉ kiểm 1440 / 1280 (không làm 375 — chủ SP 09/12; thẻ điện thoại có hàng "Đầu vào" cùng dữ liệu, chưa chụp).

## Thao tác TRƯỚC → SAU
| Chỗ | Trước | Sau |
|---|---|---|
| Hồ sơ HV · tab Học thuật · bảng Mock Test | không có điểm đầu vào (HV mới vào lớp: bảng trống) | hàng đầu bảng **Đầu vào** (L · R · W1 · W2 · S · OVR · Grammar), cùng mẫu hàng điểm MT; chỉ hiện khi lộ trình có đầu vào |
| Danh sách lớp · hàng Đầu vào | MT liên kết (`baseline_attempt_id`) bị bỏ qua khi cột `baseline_*` đã có chữ (vd chỉ Grammar) | MT liên kết thắng cột (như hồ sơ HV); Grammar luôn từ cột |
| `BangPhoiHop` ghi chú lượt `a.note` | chữ thô (lộ `**`) | `ChuNhe` |
| Ghi chú mốc Case (`CasePanel` dòng mốc) | chữ thô | `ChuNhe` |
Không mất thao tác nào.

## Một hàm, hai nơi
`server/src/loTrinh/dauVao.ts · dauVaoCua` — danh sách lớp (`classes.ts`) và hồ sơ HV (`profile.ts` → `baseline.dauVao`) cùng gọi; web hồ sơ chỉ đọc `cy.baseline.dauVao`.
Chưa gộp: `xuatDanhSach.ts` (Excel DS) còn hàm riêng (dùng `resultOf`; cột W1 / W2 / S theo nhãn riêng) — cùng nguồn MT, kết quả khớp trong test DV-8; để sau nếu muốn một hàm.

## N156 để sau
- `a.note` BangPhoiHop · ghi chú mốc Case: làm.
- **`lyDoHop` lặp nhãn "Nội dung gửi" (PanelMeeting): không còn tái hiện.** Bước "GVCN xác nhận Meeting" (nơi có "Nội dung gửi") đã bỏ khỏi tuyến từ N164 ① (test `prTuyen0` khẳng định), nên `lyDoHop` không lấy được nhãn đó; giữ nguyên mã. [XM] Nếu chủ SP vẫn thấy lặp ở đâu, gửi ảnh.
- **Excel `hieuQuaPa` / `yThucPhanTich` `chuTron`: không làm.** Hai bảng đó chỉ chứa nhãn hệ thống + số (tên, lớp, bậc, đếm), không ô nào nhận chữ tự sinh có dấu; mô tả N156 cũng ghi "chỉ cần khi sau này có". Thêm `chuTron` khi có cột mô tả.

## Tốc độ + compute
Không thêm câu: danh sách lớp vẫn MỘT câu điểm MT (chỉ bỏ điều kiện "cột trống" nên có thể nhiều em hơn trong cùng câu); hồ sơ HV dùng `scoresOf` đã nạp cho nhánh MT liên kết (nhớ theo request), nhánh không MT không câu thêm. Số đo trước / sau: xem mô tả PR.

## Ảnh
Scratchpad, không commit.

## Test
`prDauVao` DV-6 (hồ sơ `baseline.dauVao` = danh sách lớp, MT thắng cột) · DV-10 (hàm `dauVaoCua` thuần).

## N183 (chủ SP, plan.md #2836) — Grammar không hiện ở FT
Bỏ Grammar khỏi hàng Đầu vào FT: Tổng kết lộ trình (`NganTongKet.tsx`, bảng 1440 cột Kết quả + dòng hẹp) và hàng Đầu vào mới của bảng Mock Test hồ sơ HV (1440 + thẻ hẹp). Lớp thường giữ Grammar ở chỗ W (N144); ô nhập Grammar không đổi; Excel danh sách giữ cột Grammar (không phải so sánh / tổng kết). Tổng kết lớp FT / hồ sơ lớp không có chỗ hiện Grammar.
