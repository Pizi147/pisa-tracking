# N244 · Việc tay phần B — ảnh trong ô chữ — khớp / khác

Mockup đã duyệt: `thiet-ke/v43/` (chủ SP 17/12). Đề: `02-thiet-ke-b-anh.md`. Ghi chú + bảng truy vết khung: `thiet-ke/v43/ghi-chu.md`.
Ảnh cặp mockup | web ở scratchpad, không commit (luật 08/12): `cap-*.png` (1440 + 375). Bấm thử: `bam-n244.mjs`, `bam-n244b.mjs` trên bản chép `mig.sqlite`.

## Khung → thành phần → kết quả

| Khung | Thành phần web | Khớp | Ảnh |
|---|---|---|---|
| Chung | `HangAnh` + `useAnhO` (`web/src/ui/HangAnh.tsx`), gắn vào `OSoan` / `OChu` — một thành phần cho mọi ô | KHỚP | `g3-*`, `t1-*` |
| A1 dán + đang tải / lỗi | Ô ảnh 96×72, số góc trái, vòng "Đang tải", ô đỏ "⚠ Tải lỗi" + Thử lại (bấm cả ô), dòng báo lỗi dưới khung ô | KHỚP | `e1-loi-1440` |
| A2 gỡ + Hoàn tác | ✕ theo quyền → thùng rác, toast "Đã gỡ ảnh n · ô · Hoàn tác", focus sang ảnh kế bên | KHỚP | `l2-*` |
| A2 tệp không phải ảnh | PDF / Word vẫn là chip 📎 như cũ (`laTepDong`) | GIỮ | — |
| A3 / A6 / M3 xem to | Phủ trang (portal), ← → / vuốt, Esc, Tải về, Gỡ ảnh (nếu quyền), dải ảnh nhỏ (cuộn ngang khi nhiều) | KHỚP | `g4-*`, `m1-375` |
| A4 người theo dõi | Mọi hàng ảnh chỉ xem, không ✕ | KHỚP | `t1-theo-doi-1440` |
| A4 bình luận | Hàng ảnh dưới chữ bình luận; ô bình luận có 📎 chọn ảnh | KHỚP | `l3-*` |
| A5 nháp | Ảnh "Chờ lưu", tải sau khi Giao việc / Lưu vi phạm tạo bản ghi | KHỚP | `n1-nhap-1440`, `x-vp-1` |
| A2 / A4 định dạng | Danh sách đánh số; link `www…` bấm được; dán Zalo / Word giữ xuống dòng | KHỚP | — |

## Ô đã có hàng ảnh ([XM] 3)

| Ô | Chủ tệp · khoi | Bấm thử |
|---|---|---|
| Vận hành: Mô tả, Kết quả, form tạo / sửa | `task` · mo_ta / ket_qua | G1–G4c, L1–L2, N1 |
| Việc giao (mọi loại `KhoiGiaoViec`): Mô tả, Kết quả | `gv_<loai>` · mo_ta / ket_qua | Báo PH 66, SOS 25 (dán → tải lại còn) |
| Mô tả việc chính SOS | `gv_sos` · mo_ta | (chỉ người sửa được; GV chỉ xem) |
| Bình luận | `task_comment` · noi_dung | L3, T1 |
| Meeting (Kết quả), Báo PH TVV (Nội dung) | `gv_meeting` / `gv_bao_ph` · ket_qua / noi_dung | tsc + phép kiểm N244-3 |
| Ghi vi phạm, sửa vi phạm (Mô tả) | `violation` · mo_ta | VP nháp (GV 25) |
| Xác nhận xử lý, Ghi chú GVCN ở Trả lại | `discipline_measure` · noi_dung | tsc |

Ngoài phạm vi: Case / PA (ô là `textarea`, không phải `OSoan`) → để sau.

## Bảng thao tác TRƯỚC → SAU

Như `thiet-ke/v43/ghi-chu.md` mục "Bảng thao tác". Không mất thao tác nào. Thêm: "Thử lại" bấm cả ô ảnh lỗi (mockup A1).

## [XM] / để sau

1. PanelViecNhap: việc con nháp (dòng nhanh) chưa dán ảnh được — dán sau khi việc con đã tạo.
2. Báo PH TVV: ảnh gắn vào việc Báo PH, không gắn vào từng lần báo.
3. Panel Trả lại đóng khi chưa gửi: ảnh đã tải vẫn nằm trên bản ghi (bản ghi đã có từ trước).
4. Hoàn tác sau khi Lưu chữ: chữ về bản cũ, ảnh mới dán không tự gỡ (gỡ bằng ✕ + Hoàn tác).
5. Ảnh lỗi sau khi lưu ở form Ý thức chỉ báo bằng toast (form đóng sau khi lưu).
6. Thêm 1 GET `/attachments` khi mở sửa vi phạm và `KhoiSuaVp` (các nơi chưa đọc tệp cùng chi tiết).
7. Xác nhận xử lý: ảnh chờ không giữ khi đóng lúc ngoài chế độ xử lý.
8. Bình luận vẫn cần có chữ mới gửi được (giữ luật cũ).

## Tốc độ + compute

| Đường | Trước | Sau | Ghi chú |
|---|---|---|---|
| `GET /giao-viec/bao_ph/:id` (QL / QT / TVV) | 21 câu | 22 câu | +1 câu đọc tệp của khối (thay cho 1 request riêng mỗi khi mở) |
| Danh sách bình luận | 10 câu đọc | 11 câu đọc | +1 câu (`json_each`) cho ảnh của mọi bình luận, không N+1 |
| Tệp của việc giao | — | 0 request thêm | đi cùng lượt đọc khối (`tep`) |
| Ảnh | — | nén ở trình duyệt ≤ 1600 px, WebP / JPEG 0,85 | ảnh nhỏ `loading="lazy"` |
