# khop-khac — L13 Mô tả việc chính nổi ở việc con

Khung đã duyệt: `thiet-ke/v35/cong-viec.html` c2 · c3 (+ e2, e5, g3, h2 cùng khối), `v35-cong-viec.js` `noiCha`, `v35.css` `.vp-noi` / `.ten-cha`; ghi chú `cong-viec-ghi-chu.md` mục C.
Chỉ một khối của panel: KHÔNG làm L16 (+ Việc con ở việc con), L14 / L18 (tuyến), L15 (ⓘ tuyến), L17, L05 — PR panel sau.

Ảnh (không commit, gửi PTA): `scratchpad/l13/` — `mk-c2.png`, `mk-c3.png` | `web-1440.png`, `web-375.png` (TVV Lê Thu, Trao đổi với PH · Phối hợp SOS · MT2 · Đoàn Minh Khang), `bam-sau-luu.png` (QT sửa).

## Truy vết khung → thành phần → ảnh
| Khung (mockup) | Web | Ảnh | Khớp |
|---|---|---|---|
| `.vp-noi.noi-cha`: nền `--surface-2`, viền accent 1px, bo 10, đệm 12/14/10, cách 10 | `.vb-noi` cùng giá trị (`--accent-line`) | web-1440 / mk-c2 | KHỚP |
| Vị trí: sau hàng Trạng thái · Phụ trách · Hạn, trước "Mô tả việc con" | `NoiViecChinh` ngay sau `.kgv` | web-1440 / mk-c2 | KHỚP |
| Đầu khối: "Mô tả việc chính" chữ mờ 13/600 + tên việc chính đậm 13/600, cắt "…" | `.vb-noi-dau h4` + `.ten-cha` (title = tên đủ) | web-1440, web-375 | KHỚP |
| Nội dung trong ô viền riêng (`.vb-nd`) | `OChu` giữ ô `.vb-nd` (bấm chữ là sửa) | web-1440 | KHỚP |
| Mở sẵn, không nút gập | bỏ `vb-gap` + state `moChinh` | — | KHỚP |
| 375: khối cả bề ngang, chữ xuống dòng, không tràn | đo: rộng 343, không tràn ngang | web-375 | KHỚP |
| BỎ: nút gập "Mô tả việc chính · SOS · … ›" (v34) | — | — | BỎ (L13) |
| GIỮ: sửa tại chỗ cho GVCN / Head / QT, người khác chỉ đọc | `suaDuoc={vc.coTheSua}` như cũ | bam-sau-luu | GIỮ |

## Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau | Lý do |
|---|---|---|---|
| Đọc mô tả việc chính ở việc con | bấm dòng gập "Mô tả việc chính ›" mới thấy | thấy ngay, khối nổi dưới hàng giao | L13 |
| Sửa mô tả việc chính (GVCN / Head / QT) | mở gập → bấm chữ → soạn → Lưu | bấm chữ → soạn → Lưu (bớt 1 bấm) | L13 |
| Người không quyền | mở gập → đọc | đọc ngay, không ô sửa | giữ quyền |
| Mô tả việc chính rỗng, không quyền sửa | không vẽ | không vẽ | giữ N97 |
| Việc gọn (Meeting trong SOS) / chỉ hạn / Vận hành | không có khối | không có khối | như cũ |

## Bấm thử (QT Đỗ Vũ Tuấn Phong, việc bao-ph:27 chèn từ danh sách TVV)
6/6 ĐẠT: khối hiện, không còn gập · khối sau hàng giao · bấm chữ mở ô soạn · lưu xong hiện chữ mới · tải lại vẫn còn · không lỗi trang. DB demo đã trả về bản sạch (`viec_mo_ta`, `viec_giao_lan`, `audit_logs`).

## Tốc độ + compute
0 request, 0 câu thêm: dữ liệu `viecChinh` đã có trong `GET /giao-viec/:loai/:id`; lưu vẫn là `PUT …/chu` khối `mo_ta_chinh` như trước.

## Kiểm
- `tsc -p tsconfig.web.json` đạt · `kiem-css` sạch.
- impeccable detect: `KhoiGiaoViec.tsx` sạch; `index.css` 15 lỗi side-tab đều có từ trước (không dòng nào của L13); bo 10px của `.vb-noi` theo mockup.

## Để sau (ngoài phạm vi L13)
- Việc con vẫn hiện "+ Việc con" với QT (ghi chú mục C: việc con không có "+ Việc con") — thuộc L16 / PR panel.
- Tuyến còn tên tuyến lặp + ⓘ (L14 / L18 / L15) — PR panel.
- Ô soạn: Ctrl+A trên chữ đậm rồi gõ thì chữ mới vẫn đậm (hành vi `OSoan` có từ trước, không thuộc L13).
