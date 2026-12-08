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
Bỏ tích → dòng mờ + gạch + chữ nhỏ "→ Lịch sử dd/mm" sau dòng meta; nút đổi số. Bỏ hết → nút tắt + lý do tại chỗ.
Lưu → khối đổi thành "Lần xử lý WL2 · 30/11/2026"; vi phạm bỏ ra ở lại "Chờ xử lý" tới mốc; Tuyến mở **cùng lúc** GVCN thực hiện + TVV trao đổi với PH. "✓ Đã lưu · Hoàn tác".
Sai: Hoàn tác (về chế độ xử lý, lựa chọn còn nguyên). Lỗi: "Chưa lưu được. Lựa chọn còn nguyên. Thử lại".
Vi phạm bỏ ra ở một lần xử lý → 14 ngày sau **ngày lưu lần xử lý đó** tự vào Lịch sử (lưu 30/11 → "→ Lịch sử 14/12"). Chưa có lần xử lý nào → ở lại Chờ xử lý, không mốc.
Vi phạm **bắt buộc** = chỉ khi có người yêu cầu xử lý (PTA 09/12; cụm theo luật 3 vi phạm / 2 tuần không tính — chờ chủ SP): chữ nhỏ "· bắt buộc · Phan Mai yêu cầu" nối sau dòng meta + chấm vàng (có chữ, không chỉ màu; không hộp nhãn — chủ SP 08/12); bỏ ra thì ở lại Chờ xử lý, không vào Lịch sử.
Trong form Xử lý: nhóm gập **Lịch sử** (chủ SP 08/12: không "Đã vào Lịch sử"), mặc định không tích; tích lại = đưa thẳng vào lần xử lý này.
Lịch sử (gập cuối khối): vi phạm đã bỏ ra (ghi lần nào + ngày vào, nút **Khôi phục**) + các lần xử lý cũ. Khôi phục → về Chờ xử lý, không mốc tới khi lại bị bỏ ra ở lần sau. Dòng cũ trước N158 vẫn ghi "Đã xem · ai".
Đầu trang Công việc: không ⓘ; trợ giúp ở nút **?** cạnh tiêu đề (L15, tệp chung `v35-dau-trang.js` với bộ A).

**Luồng B — khác bậc kế tiếp → Head duyệt (L60).** Chọn Nâng bậc / Không nâng → nút thành **Gửi Head duyệt · n vi phạm** (giữ luật cũ v27/v30).
Head có việc **Duyệt xử lý · {HV}** (cũng ở Chờ duyệt): khối vi phạm + đề xuất (bậc đề xuất, bậc kế tiếp, GVCN, lý do) → **Duyệt WL3** / **Không duyệt** (lý do bắt buộc, mở tại chỗ → Gửi lại GVCN).
Duyệt → mở NGAY GVCN thực hiện + TVV trao đổi với PH. Không duyệt → bước "GVCN xử lý lại".

**Luồng C — TVV trả lại vi phạm (L61).** TVV mở **Trao đổi với PH**: khối nổi có đủ vi phạm của lần xử lý, mỗi dòng nút **Trả lại** (không phải mở việc con).
Bấm → hộp lý do mở ngay dưới dòng → **Trả lại Khoa** → dòng thêm chữ nhỏ "· đã trả lại · chờ Khoa sửa" + chấm đỏ (không nền, không hộp), nút **Rút**; Tuyến thêm "GV sửa vi phạm"; hạn Trao đổi với PH dừng.
GV ghi mở **Sửa vi phạm** (chủ SP 08/12 hỏi luồng này): ngay trong khối "Lần xử lý", dòng mình có chữ "· bị trả lại" + lý do Phan Mai ngay dưới dòng + 3 nút trên dòng: **Sửa lại** · **Giữ nguyên** · **Xoá** (N159).
Bấm một nút → form mở THAY CHỖ dòng đó (dòng khác mờ), nút lưu ở chân form: Sửa lại = đủ trường như lúc ghi + Tài liệu (bỏ ✕ / Thêm tệp) → **Lưu · gửi lại Phan Mai**; Giữ nguyên = lý do * → **Giữ nguyên · báo Phan Mai**; Xoá = nói hậu quả ("lần còn 2 vi phạm") → **Xoá vi phạm**. Thôi = đóng form.
Xong → dòng về bình thường, chân panel "✓ Đã sửa · gửi lại Phan Mai · Hoàn tác"; Tuyến: GV sửa vi phạm ✓, TVV trao đổi với PH có lại hạn.

**Luồng D — trả lại cả lần · sửa lần · báo PH bổ sung (N159).**
- TVV bấm **Trả lại cả lần** ở đầu lần xử lý → lý do bắt buộc tại chỗ → GVCN nhận việc **Sửa lần xử lý**; hạn Trao đổi với PH dừng; TVV **Thu hồi** được.
- GVCN (việc Sửa lần xử lý) chọn **Sửa lại** hoặc **Giữ nguyên** (lý do bắt buộc). Sửa lại = form tại chỗ: tích vi phạm vào / ra (lần này + vi phạm mới đang chờ + nhóm gập Lịch sử), bậc, ngày, người, ghi chú, tài liệu. Đổi bậc → nút **Gửi Head duyệt**; không đổi → **Lưu · gửi lại Phan Mai** (TVV có lại hạn).
- Lần đã xử lý có nút **Sửa** (cùng form) ở việc chính / Thực hiện — thêm được vi phạm mới.
- GV ghi vi phạm khi lần đang đi → GVCN thấy "Chờ xử lý · 1 · mới, chưa vào lần xử lý nào"; KHÔNG tự vào lần đang đi.
- Thêm vi phạm vào lần sau khi đã báo PH → TVV nhận việc **Báo PH bổ sung**: chỉ vi phạm thêm; phần đã báo gập "Đã báo PH 27/11/2026".
- Lưu trúng lúc lần vừa bị sửa → "Lần xử lý vừa được sửa — mở lại", chữ đang gõ còn nguyên; Mở lại thấy dòng "GVCN thêm 30/11/2026".

**Việc con** (Thực hiện, Trao đổi với PH, Duyệt, Sửa vi phạm): nút **Quay lại việc chính** ở đầu panel (L16) + "Mở việc chính" trong khối; khối nổi giống việc chính (L13, L61).
**Tuyến**: không ⓘ (L15); mỗi bước một dòng tóm tắt chỉ điều mới ("đề xuất WL3", "WL2 · 2 vi phạm", "hạn dừng · chờ GV sửa") — L14; bấm ˅ mở trường chi tiết + thao tác (Hoàn tác, Nhắc Head, Mở việc) — L18.

## 2. Mục lục → thành phần → luật

| Mã | Khung | Thành phần | Luật |
|---|---|---|---|
| v1 | Việc chính, chờ xử lý | dòng danh sách "GV ghi 3 vi phạm" · khối nổi mô tả + Chờ xử lý · nút Xử lý vi phạm · 3 · Tuyến không ⓘ | N158 · L61 · L62 · L13 · L14 · L15 |
| v2–v4 | Chế độ xử lý | ô tích trên dòng (tích sẵn) · Đưa vào xử lý n/3 · chữ nhỏ "→ Lịch sử dd/mm" · bỏ hết → nút tắt + lý do | N158 |
| v5 | Khác bậc | Nâng bậc → WL3 / RP1 / RP2 · "Gửi Head duyệt" | luật cũ v30 · L60 |
| v6–v8 | Lưu | Đang lưu… · lỗi + Thử lại · đã lưu + Hoàn tác, Thực hiện + TVV cùng mở | L60 · N113 Hoàn tác |
| v3b | Bỏ tích vi phạm bắt buộc | chữ nhỏ "bắt buộc · Phan Mai yêu cầu" + chấm · ở lại Chờ xử lý | N158 ③ · PTA 09/12 |
| v3c | Nhóm Lịch sử | nhóm gập trong form · tích lại = đưa vào | N158 ② |
| v9, v9b, r1 | Lịch sử / khôi phục / rỗng | Lịch sử gập · Khôi phục → Chờ xử lý không mốc · dòng "Đã xem · ai" cũ · rỗng nói lý do | N158 ②④ |
| w1 | Việc con Thực hiện | Quay lại việc chính · khối nổi "Mô tả việc chính" | L16 · L13 · L61 |
| w2–w4 | Head duyệt | đề xuất · Duyệt / Không duyệt + lý do · chuyển ngay | L60 |
| w5–w7 | TVV | Trả lại trên dòng · lý do tại chỗ · Rút · hạn dừng | L61 |
| w8a | GV mở Sửa vi phạm | dòng "bị trả lại" + lý do TVV dưới dòng · Sửa lại / Giữ nguyên / Xoá trên dòng | N159 · chủ SP 08/12 |
| w8, w8b, w8d | GV sửa / giữ / xoá | form thay chỗ dòng, dòng khác mờ · nút lưu ở chân form | N159 · chủ SP 08/12 |
| w8c | GV đã gửi lại | "✓ Đã sửa · gửi lại Phan Mai · Hoàn tác" · TVV có lại hạn | N159 |
| x1, x2 | TVV trả lại cả lần | nút đầu lần · lý do tại chỗ · Thu hồi · hạn dừng | N159 |
| x3–x5, x10 | GVCN bị trả lại cả lần | Sửa lại (tích vào / ra, bậc, ngày, người, ghi chú, tài liệu) · đổi bậc → Gửi Head duyệt · Giữ nguyên + lý do | N159 |
| x6, x7 | Lần đã đi · vi phạm mới | Chờ xử lý · 1 mới (không tự vào lần) · Sửa lần thêm vi phạm | N159 |
| x8 | TVV Báo PH bổ sung | chỉ vi phạm thêm · phần đã báo gập | N159 |
| x9 | Xung đột lưu | "Lần xử lý vừa được sửa — mở lại" · chữ còn nguyên | N159 |
| w9 | Chỉ đọc | không nút Xử lý · người ghi Sửa / Xoá dòng mình | quyền |
| r2, r3 | Lỗi / tải | lỗi chỉ trong khối + Thử lại · khung xương | — |
| k1–k6 | 1280 · 375 · sáng | không cuộn ngang · nút ≥ 44 · ô tích 40 × 44 | DESIGN |

## 3. Thao tác TRƯỚC → SAU

| Thao tác | Trước (web / v30) | Sau (v35) |
|---|---|---|
| Biết có vi phạm mới | nút **Đã xem** ở thẻ Ý thức lớp | chuông sẵn có; mở việc = đã xem (bỏ nút — N158) |
| Xử lý | việc "Xử lý vi phạm" theo từng HV, danh sách vi phạm cố định | nút **Xử lý vi phạm · n** cho cả cụm chưa xử lý, bỏ tích được |
| Vi phạm không xử lý | còn mãi trong cụm | 14 ngày sau ngày lưu lần xử lý bỏ nó ra thì vào Lịch sử, khôi phục được; bắt buộc thì ở lại |
| Giải thích ⓘ đầu trang Công việc | có | nút ? cạnh tiêu đề (L15) |
| Bậc khác kế tiếp | Head duyệt | giữ |
| Sau duyệt | Đã thực hiện, rồi mới Trao đổi với PH | GVCN thực hiện + TVV trao đổi với PH mở cùng lúc ngay khi duyệt / lưu |
| Trả lại | phải mở việc Trao đổi với PH, chọn vi phạm | nút **Trả lại** trên từng dòng ở mọi việc của cụm (người có quyền) + Rút |
| Trả lại cả lần xử lý | không có | **Trả lại cả lần** + lý do · Thu hồi; GVCN Sửa lại / Giữ nguyên (N159) |
| Sửa lần đã xử lý | không có (xoá làm lại) | nút **Sửa** ở lần xử lý, cùng form; thêm vi phạm mới → TVV Báo PH bổ sung (N159) |
| GV sửa vi phạm bị trả lại | mở hộp ghi vi phạm | sửa tại chỗ + tài liệu; Giữ nguyên cần lý do (N159) |
| Sửa vi phạm bị trả lại | Sửa rồi gửi lại · Giữ nguyên · Xoá | giữ |
| Về việc chính | dòng chữ đường dẫn | nút **Quay lại việc chính** |
| Giải thích ⓘ trong panel | có | bỏ (L15) |

Không mất thao tác nào.

## 4. [XM] — chờ PTA hỏi chủ SP

- ~~XM-B1~~ PTA chốt 09/12: mốc = ngày lưu lần xử lý + 14; khôi phục → Chờ xử lý, không mốc tới lần bị bỏ ra sau. Đã vẽ (v3, v8, v9b).
- ~~XM-B2~~ PTA chốt 09/12: không xảy ra — vi phạm chỉ vào Lịch sử sau khi đã có một lần xử lý, việc chính đi theo tuyến như cũ, vi phạm sót lại không giữ việc mở. r1 đổi thành "không còn vi phạm chờ" (vd người ghi đã xoá).
- **XM-B3** Hạn việc chính khi mới có 1–2 vi phạm (chưa đủ ngưỡng): mockup chỉ vẽ cụm đủ ngưỡng. Đề xuất: việc chính chỉ sinh khi đủ ngưỡng; dưới ngưỡng chỉ báo chuông.

## 5. Sửa theo chủ SP 08/12 (qua PTA)

- "Không cần đã vào lịch sử, Lịch sử là được rồi" → nhóm gập "Lịch sử"; nhãn dòng "→ Lịch sử 14/12"; dòng đã trong Lịch sử bỏ phần "vào Lịch sử ngày".
- "Nhãn bắt buộc các thứ intrusive quá" → mọi nhãn trên dòng vi phạm (mới · bắt buộc · bị trả lại · đã trả lại) thành chữ nhỏ màu phụ nối sau dòng meta + chấm 6 px (xanh / vàng / đỏ); bỏ hộp màu, bỏ nền dòng.
- "Luồng C GV sửa lại vi phạm riêng lẻ thế nào?" → vẽ đủ w8a → w8 / w8b / w8d → w8c (mục Luồng C).
- PTA 09/12: bắt buộc chỉ nguồn (b) có người yêu cầu (v3b).
- x8: chữ dưới dòng danh sách hết lặp ("1 vi phạm"); tab nhóm một dòng khi đủ chỗ, chữ không đè số (thiếu chỗ thì ô xuống hàng).
