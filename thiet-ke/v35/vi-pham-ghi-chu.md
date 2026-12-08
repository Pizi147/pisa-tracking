# v35 · Panel vi phạm — xử lý cả cụm (N158 · L60 · L61 · L62) — ghi chú mockup

Đề bài: `docs/superpowers/specs/2026-12-09-lam-not/00-ke-hoach.md` S2 · `plan.md` N158 · `docs/chuyen-giao-lms/luat-cong-viec.md` L60–L62 (+ L13 · L14 · L15 · L16 · L18).
Model: Opus 5.5 · high. **Mockup là đề xuất chờ chủ SP duyệt, chưa là luật.** Duyệt rồi mới code phần giao diện S2 (session `vi-pham`).

Mở: `python -m http.server 5480 --directory thiet-ke` → `http://localhost:5480/v35/vi-pham.html` (liên kết sâu `#mk=v2`).
Dựng TRÊN khung v30 + v34 (danh sách, khung panel, Tuyến, toast). `v35-vi-pham.js` chỉ thêm thân panel vi phạm + dữ liệu 3 HV; `v35.css` chỉ dùng token sẵn có.
Vai thêm ở thanh điều khiển: **GVBM · ghi VP** (Lê Minh Khoa), **GV Speaking** (Hoàng Thị Hà — theo dõi, chỉ đọc).

## 1. Luồng (Intent `journey`)

**Luồng A — GVCN xử lý cụm vi phạm (N158).**
Phát sinh: GV bộ môn ghi vi phạm (hộp ghi sẵn có) → GVCN nhận ở chuông sẵn có. Không nút "Đã xem" (mở việc là đã xem).
Việc chính **Vi phạm · {HV}** (phụ trách GVCN, người giao = GV ghi đầu tiên — L01), chữ dưới dòng: "GV ghi 3 vi phạm" (L62).
Mở → khối nổi ngay dưới tiêu đề: mô tả (bậc hiện tại + đủ ngưỡng → bậc kế tiếp) + **Chờ xử lý · 3** + nút **Xử lý vi phạm · 3**.
Bấm → ô tích hiện ngay trên từng dòng, **tích sẵn hết**; Bậc (WL2 · kế tiếp / Nâng bậc / Không nâng) + Mô tả ngay dưới khối; chân panel **Thôi · Lưu xử lý · n vi phạm**.
Bỏ tích → dòng mờ + gạch + nhãn "không xử lý · vào Lịch sử dd/mm/yyyy"; nút đổi số. Bỏ hết → nút tắt + lý do tại chỗ.
Lưu → khối đổi thành "Lần xử lý WL2 · 30/11/2026"; vi phạm bỏ ra ở lại "Chờ xử lý" tới mốc; Tuyến mở **cùng lúc** GVCN thực hiện + TVV trao đổi với PH. "✓ Đã lưu · Hoàn tác".
Sai: Hoàn tác (về chế độ xử lý, lựa chọn còn nguyên). Lỗi: "Chưa lưu được. Lựa chọn còn nguyên. Thử lại".
Lịch sử (gập cuối khối): vi phạm tự vào Lịch sử (nút **Khôi phục**) + các lần xử lý cũ.

**Luồng B — khác bậc kế tiếp → Head duyệt (L60).** Chọn Nâng bậc / Không nâng → nút thành **Gửi Head duyệt · n vi phạm** (giữ luật cũ v27/v30).
Head có việc **Duyệt xử lý · {HV}** (cũng ở Chờ duyệt): khối vi phạm + đề xuất (bậc đề xuất, bậc kế tiếp, GVCN, lý do) → **Duyệt WL3** / **Không duyệt** (lý do bắt buộc, mở tại chỗ → Gửi lại GVCN).
Duyệt → mở NGAY GVCN thực hiện + TVV trao đổi với PH. Không duyệt → bước "GVCN xử lý lại".

**Luồng C — TVV trả lại vi phạm (L61).** TVV mở **Trao đổi với PH**: khối nổi có đủ vi phạm của lần xử lý, mỗi dòng nút **Trả lại** (không phải mở việc con).
Bấm → hộp lý do mở ngay dưới dòng → **Trả lại Khoa** → dòng có nhãn "Đã trả lại · chờ Khoa sửa" + nền nhạt, nút **Rút**; Tuyến thêm "GV sửa vi phạm"; hạn Trao đổi với PH dừng.
GV ghi mở **Sửa vi phạm**: dòng mình "Bị trả lại · bạn sửa" + lý do TVV + 3 cách cũ: Sửa rồi gửi lại · Giữ nguyên · Xoá vi phạm.

**Việc con** (Thực hiện, Trao đổi với PH, Duyệt, Sửa vi phạm): nút **Quay lại việc chính** ở đầu panel (L16) + "Mở việc chính" trong khối; khối nổi giống việc chính (L13, L61).
**Tuyến**: không ⓘ (L15); mỗi bước một dòng tóm tắt chỉ điều mới ("đề xuất WL3", "WL2 · 2 vi phạm", "hạn dừng · chờ GV sửa") — L14; bấm ˅ mở trường chi tiết + thao tác (Hoàn tác, Nhắc Head, Mở việc) — L18.

## 2. Mục lục → thành phần → luật

| Mã | Khung | Thành phần | Luật |
|---|---|---|---|
| v1 | Việc chính, chờ xử lý | dòng danh sách "GV ghi 3 vi phạm" · khối nổi mô tả + Chờ xử lý · nút Xử lý vi phạm · 3 · Tuyến không ⓘ | N158 · L61 · L62 · L13 · L14 · L15 |
| v2–v4 | Chế độ xử lý | ô tích trên dòng (tích sẵn) · Đưa vào xử lý n/3 · nhãn vào Lịch sử · bỏ hết → nút tắt + lý do | N158 |
| v5 | Khác bậc | Nâng bậc → WL3 / RP1 / RP2 · "Gửi Head duyệt" | luật cũ v30 · L60 |
| v6–v8 | Lưu | Đang lưu… · lỗi + Thử lại · đã lưu + Hoàn tác, Thực hiện + TVV cùng mở | L60 · N113 Hoàn tác |
| v9, r1 | Lịch sử / rỗng | Lịch sử gập · Khôi phục · rỗng nói lý do | N158 |
| w1 | Việc con Thực hiện | Quay lại việc chính · khối nổi "Mô tả việc chính" | L16 · L13 · L61 |
| w2–w4 | Head duyệt | đề xuất · Duyệt / Không duyệt + lý do · chuyển ngay | L60 |
| w5–w7 | TVV | Trả lại trên dòng · lý do tại chỗ · Rút · hạn dừng | L61 |
| w8 | GV sửa | Bị trả lại · 3 cách xử lý | luật cũ v30 |
| w9 | Chỉ đọc | không nút Xử lý · người ghi Sửa / Xoá dòng mình | quyền |
| r2, r3 | Lỗi / tải | lỗi chỉ trong khối + Thử lại · khung xương | — |
| k1–k6 | 1280 · 375 · sáng | không cuộn ngang · nút ≥ 44 · ô tích 40 × 44 | DESIGN |

## 3. Thao tác TRƯỚC → SAU

| Thao tác | Trước (web / v30) | Sau (v35) |
|---|---|---|
| Biết có vi phạm mới | nút **Đã xem** ở thẻ Ý thức lớp | chuông sẵn có; mở việc = đã xem (bỏ nút — N158) |
| Xử lý | việc "Xử lý vi phạm" theo từng HV, danh sách vi phạm cố định | nút **Xử lý vi phạm · n** cho cả cụm chưa xử lý, bỏ tích được |
| Vi phạm không xử lý | còn mãi trong cụm | 2 tuần sau tự vào Lịch sử, khôi phục được |
| Bậc khác kế tiếp | Head duyệt | giữ |
| Sau duyệt | Đã thực hiện, rồi mới Trao đổi với PH | GVCN thực hiện + TVV trao đổi với PH mở cùng lúc ngay khi duyệt / lưu |
| Trả lại | phải mở việc Trao đổi với PH, chọn vi phạm | nút **Trả lại** trên từng dòng ở mọi việc của cụm (người có quyền) + Rút |
| Sửa vi phạm bị trả lại | Sửa rồi gửi lại · Giữ nguyên · Xoá | giữ |
| Về việc chính | dòng chữ đường dẫn | nút **Quay lại việc chính** |
| Giải thích ⓘ trong panel | có | bỏ (L15) |

Không mất thao tác nào.

## 4. [XM] — chờ PTA hỏi chủ SP

- **XM-B1** Mốc "2 tuần → Lịch sử": mockup tính từ **ngày vi phạm** (khớp cửa sổ 3 vi phạm / 2 tuần). Hay từ ngày lưu lần xử lý bỏ nó ra? Khôi phục thì mốc mới = 2 tuần từ ngày khôi phục?
- **XM-B2** Cả cụm đã vào Lịch sử (r1): việc chính **Vi phạm · HV** tự Hoàn thành, hay để GVCN bấm? Mockup: để GVCN bấm (không tự đóng).
- **XM-B3** Hạn việc chính khi mới có 1–2 vi phạm (chưa đủ ngưỡng): mockup chỉ vẽ cụm đủ ngưỡng. Đề xuất: việc chính chỉ sinh khi đủ ngưỡng; dưới ngưỡng chỉ báo chuông.
