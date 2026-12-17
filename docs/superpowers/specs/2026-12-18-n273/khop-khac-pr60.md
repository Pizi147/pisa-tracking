# PR-60 · N273 c12, c18 + 2 lỗi PR-55 — khớp / khác

Nguồn: `plan.md` N273 (c12, c18) · N275 · kế hoạch `ke-hoach.md` mục PR-60 (Q2, Q5). Không mockup (bớt nút, chuyển nút theo mẫu sẵn có, K10).
Bấm thử mức ② GỌN (PTA 17/12 tối: deploy sớm — tự bấm màn đổi với GV, Head; không agent). Thử trên bản chép `mig.sqlite` đã migrate (scratchpad). Ảnh KHÔNG commit (K14): scratchpad `anh-pr60/`.

## Sửa

| Mục | Sửa | Kiểm |
|---|---|---|
| c18 (Q5) | MỘT chỗ kết thúc PA sớm: "Kết thúc sớm…" ở thẻ PA theo quy chế đang chạy, cho GV phụ trách PA · GVCN · Head · QT (`laGvPhuTrachPa` = người giữ việc PA hoặc quyền PA theo vai trò). "Mở lại PA" cùng quyền. Cờ `ketThucSom` từng PA trong `caseDetail` | prSos "N273 c18 · GV phụ trách…", prOv13a OV13a-8 (GV khác 403), prPa PA18 |
| c18 | Bỏ "Kết thúc PA" ở dòng "HV vắng" của form Kết quả (giữ "Xếp bù tuần sau"); máy chủ chặn `ketThucVang` với PA khác Bổ trợ miễn phí | pr6cPanelAp 6c-2 ③, prLt2b N131 PR-2 |
| c18 | Bỏ "Kết thúc PA" khỏi Quyết định của PA quy chế (cả Head, L13): `decision: 'end'` trên PA quy chế → 400 "Kết thúc PA sớm ở thẻ PA — bấm "Kết thúc sớm…"." | prSos SOS (6), prLt2b N131 PR-2 |
| c18 · Bổ trợ miễn phí | "Kết thúc sớm…" ở thẻ PA mở form Kết quả lần cuối (Mini Test / "Không làm Mini Test") — người ghi được Kết quả | prPa PA18 |
| c12 (Q2) | Bàn giao đổi GV: bỏ HV đã có lệnh Cuối khoá có phiếu ở lớp (`EM_GV_CU_DA_DAY_SQL` + Công việc); không còn HV → việc không hiện (không quá hạn) | prBanGiaoGv "N273 c12" |
| c12 (Q2) | HV rời lớp B ngay trong tuần vào B → lệnh không phiếu (`han_gvcn` rỗng) dù tích "Tạo Bàn giao" | prBanGiaoDot "N273 c12 (Q2)" |
| Lỗi PR-55 ① | Thêm PA trong panel Case → báo Case đổi kèm PA (`onChanged(paId)`), nhóm Kết quả PA không tụt "còn n/N" | pr6cPanelAp (soi mã) |
| Lỗi PR-55 ② | Hai ô cùng id `o-tien-trien`: `useLoiForm(tienTo)` → id `o-pa{id}-…` mỗi form Kết quả | pr6cPanelAp (soi mã) · bấm thử: 0 id trùng trên panel Case |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Kết thúc PA quy chế sớm (GV phụ trách, không là GVCN) | Không có nút | "Kết thúc sớm…" ở thẻ PA → ô Lý do → Kết thúc PA · "✓ Đã kết thúc PA · Hoàn tác" |
| Kết thúc PA quy chế sớm (GVCN / Head / QT) | "Kết thúc PA" ở thẻ PA + ở dòng HV vắng + ở Quyết định (Head) | Chỉ "Kết thúc sớm…" ở thẻ PA |
| Mở lại PA đã kết thúc sớm | GVCN / Head / QT | Thêm GV phụ trách PA |
| HV vắng, không bù (PA khác Bổ trợ miễn phí) | "Xếp bù tuần sau" · "Kết thúc PA" | "Xếp bù tuần sau" (kết thúc thì dùng "Kết thúc sớm…") |
| HV vắng, Bổ trợ miễn phí | "Kết thúc PA" ở dòng vắng | "Kết thúc sớm…" ở thẻ PA → form Kết quả lần cuối (Mini Test / Không làm) |
| Quyết định PA quy chế | Giữ nguyên · Điều chỉnh · Kết thúc (Head) | Giữ nguyên · Điều chỉnh |
| Ô Lý do kết thúc | Có nút Huỷ | Bỏ Huỷ (bỏ chọn thì đóng ô) |
| Bàn giao đổi GV khi cả lớp đã có lệnh Cuối khoá | Việc vẫn hiện, quá hạn | Không có việc |
| HV vào lớp B rồi rời B cùng tuần | Lệnh có phiếu Bàn giao | Không phiếu |

Không bỏ thao tác nào ngoài các nút trùng nghĩa ở trên (luật c18 "một chỗ").

## Bấm thử mức ② (bản chép mig.sqlite, Case 22 · PA Tutor quy chế)

| Vai | Thấy | Kết quả |
|---|---|---|
| GV Reading (phụ trách PA, không là GVCN) | "Xoá PA · Kết thúc sớm… · Ghi kết quả" | Kết thúc → thẻ "Xong", nội dung còn đủ, "Mở lại PA"; Mở lại → về 2/3 đang chạy ✓ |
| GV Reading — form Kết quả | Quyết định: Giữ nguyên · Điều chỉnh | Không "Kết thúc"; 0 id trùng ✓ |
| Head / QT | "Kết thúc sớm…" | ✓ |
| GV Speaking (không phụ trách PA) | API: `ketThucSom` false mọi PA | Không nút ✓ |

Ảnh: `1-gv-the-pa-ket-thuc-som-1440` · `2-gv-hop-ly-do-1440` · `3-gv-da-ket-thuc-mo-lai-1440` · `4-gv-mo-lai-xong-1440` · `5-gv-form-ket-qua-quyet-dinh-1440` · `6-head-qt-the-pa-1440`.

## [XM] — cần PTA / chủ SP xác nhận

1. Bổ trợ miễn phí: "Kết thúc sớm…" mở form Kết quả lần cuối; quyền theo người ghi Kết quả (không thêm GVCN).
2. HV vào B rồi chuyển B → C trong tuần: cả A → B (N269 ⑫) và B → C đều không phiếu → lớp C không có bàn giao.
3. Máy chủ tự bỏ phiếu khi rời cùng tuần dù người dùng tích "Tạo Bàn giao" (form chưa báo trước).
4. c12 chỉ tính lệnh `boi_canh = 'cuoi-khoa'` (đúng đặc tả); lệnh giữa khoá không tính.
5. "Bàn giao lớp quá hạn sau khi cả lớp lên FT" (PR-55 báo): đã xử lý nếu là `ban_giao_gv`; phiếu chuyển lớp không đụng.

## Việc để sau

- `PanelViec.tsx` `onChanged → onDaLam` khi Thêm PA có thể cùng loại lỗi ① — không sửa ở PR này.
