# E (mockup v33 `thiet-ke/v33/gop-y-gv.html` e1 · e1b · e2) — Case & phương án trong việc chính SOS

Luồng C (gop-y-gv-ghi-chu.md): GVCN mở việc chính SOS cần thấy Case / PA từng kỹ năng; Case của HV đang SOS dẫn về việc chính.

## Bảng truy vết khung → thành phần → ảnh
| Khung | Thành phần web | Ảnh | KHỚP / KHÁC |
|---|---|---|---|
| e1 (gập — chủ SP 03/12) | `KhoiCasePa` dòng tiêu đề | cap-e1-gap-1440 · cap-e1-gap-375 | KHÁC có lý do (chủ SP xem #2660: "danh sách case cần được collapse sẵn, có thể mở ra"): GẬP SẴN một dòng "Case & phương án · n kỹ năng · MTn · SOS n" + tóm tắt trạng thái ("2 chờ mô tả Case · 1 đang chạy") + chevron; nhớ mở / gập theo trình duyệt (như N60) |
| e1 | `KhoiCasePa` (congViec/KhoiCasePa.tsx) sau Mô tả, trước Kết quả trong `PanelViecChinhSos` | cap-e1-1440 · cap-e1-375 | KHỚP: tiêu đề "Case & phương án · n kỹ năng · lượt", 4 cột Kỹ năng (−thiếu đỏ) · Nguyên nhân · Phương án · Trạng thái (vòng nét đứt / chấm / ✓ + chữ N131), chevron |
| e1b | dòng bung tại chỗ | cap-e1b-1440 · cap-e1b-375 | KHỚP: Điểm / kỳ vọng · Mô tả · Phương án + "Mở Case {kỹ năng} ›" (Case trong panel, ‹ về SOS). KHÁC nhỏ: chưa có "MT trước" + dòng "Việc tiếp · người · hạn" → [XM] |
| e2 | `NganCase` dòng `sos-dong` dưới khối Phụ trách · Hạn (`dauKhoi.sau`) | cap-e2-1440 · cap-e2-375 | KHỚP: "SOS n · MTn W… · Phối hợp · Xong a/b ›"; mở từ việc chính → bấm = ‹ về SOS. KHÁC: hàng chip kỹ năng "Listening · Reading · Writing" đổi Case trong panel → [XM] |
| 375 hẹp | `.cpa` container < 560 px | cap-e1-375 | KHỚP: ba tầng (kỹ năng ｜ trạng thái / nguyên nhân / PA) |

Dữ liệu demo có Case Writing Task 1 / Task 2 riêng (mockup gộp "Writing") — theo dữ liệu thật của Case, không gộp.

## Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau |
|---|---|---|
| Xem Case của SOS từ việc chính | phải sang hồ sơ HV / Công việc › Case | bung tại chỗ + "Mở Case ›" trong panel, ‹ về việc chính |
| Từ Case sang việc chính SOS | không có | dòng "SOS · Phối hợp · Xong a/b ›" (nơi khác: Công việc `?viec=sos_cha:…`, Back về Case) |
| Mọi thao tác cũ của việc chính / Case | — | giữ nguyên |

## [XM] / để sau
- e1b: thêm "MT trước" + "Việc tiếp · người · hạn" vào phần bung (cần thêm cột con lượt trước / việc kế của Case).
- e2: hàng chip kỹ năng đổi Case trong panel.
- e2 ngoài việc chính: mockup "đổi panel, ‹ về" — web đổi panel qua URL Công việc (Back về Case), người không có việc chính trong danh sách (vd GV Writing) thì panel không mở → cân nhắc mở panel việc chính tại chỗ.

## Tốc độ + compute
- E1: Case theo kỹ năng là cột con JSON trong CÙNG câu `chaCuaLuot` (`kemCase`, chỉ khi người xem được Case) — 0 câu thêm.
- E2: `tomChaSosCuaHv` một câu / lần mở Case. `tocDo.run` 93 / 93 (không chạm trần `/cases/:id`).

## Kiểm
- N91-14: việc chính mang Case của lượt (trạng thái một bộ chữ); BPXL không thấy; dòng SOS ở Case cùng số "Xong" với Tuyến.
- `npm run check`: 3 phép kiểm quét mã đỏ lần đầu (mẫu `paViec`, `man-gv.json`, thứ tự prop NganCase) → sửa, chạy lại nhóm 428 / 428; tsc web + esbuild + kiem-* đạt (kiem-css bắt lớp `cho` / `hn` → đổi tên `tt-cho` / `cp-so`).
- Ảnh cặp: 0 lỗi console, phông Be Vietnam Pro.
