# v33 · Góp ý GV 03/12 — C (form PA gọn) + E (Case/PA trong việc chính SOS) — ghi chú mockup

Đề bài: `docs/superpowers/specs/2026-12-03-gop-y-gv-design.md` mục C + E (chủ SP duyệt 03/12). Model: Opus 5.5 · high.
Skill: Intent `journey` (luồng dưới) → impeccable (dựng + `critique`). **Mockup là đề xuất chờ chủ SP duyệt, chưa là luật.**

Mở: `python -m http.server 5480 --directory thiet-ke` → `http://localhost:5480/v33/gop-y-gv.html` (liên kết sâu `#mk=c1`).
Dựng TRÊN khung v30 (`../v30/` — danh sách, khung panel, lịch sử, ⋯, toast): `v33.js` chỉ thay thân Case (`thanCase`), panel SOS cha và thêm vài thao tác; `v33.css` chỉ dùng token sẵn có, không màu mới.
Panel SOS cha vẽ theo hướng đang sửa ở `sos-chua-du-diem` (Mô tả mẫu `MO_TA_SOS` v30, không khối lặp).

## 1. Luồng (Intent journey)

**Góp ý GV (vấn đề thật):** ① "Phương án: nhiều mục + nhiều chữ quá" · ② "ban đầu chưa biết tìm phần xác nhận phương án" · ③ "ngoài PA còn SOS — 2 luồng thông tin khó theo dõi".

**Luồng A — GV xác nhận PA (việc phát sinh khi Case có mô tả; GV chủ Case làm; Head / GVCN cần biết).**
Công việc › Case & phương án › mục Phương án → dòng **"Xác nhận PA · MT2 W4 NOV · R"** → panel: Case một dòng (bấm bung khi cần nhớ lại) → Nội dung đã có câu mẫu theo loại PA → Bắt đầu = hôm nay → **Xác nhận PA**.
Đầu ra: PA "Đang chạy · từ dd/mm", việc Kết quả kỳ 1 sinh với hạn. Sai thì **Hoàn tác** ở thông báo (10 giây) hoặc sửa PA trong thẻ.
Bước bắt buộc: Nội dung (luật: PA không chỉ tick) + Bắt đầu. Gộp / bỏ được: đọc lại cả Case (gập), Người dạy / Số buổi (ít dùng → Thêm chi tiết), ba lối phụ (→ ⋯).
Tình huống: mẫu đúng → **1 bấm**; lô 4 HV → "Xác nhận cả 4 HV" 1 bấm; nội dung trống → lỗi tại ô, con trỏ về ô, không mất chữ.

**Luồng B — GV ghi Kết quả PA Tutor (mỗi 2 tuần, N131).**
Công việc › Case & phương án › Kết quả PA → Tiến triển (1 bấm) → Buổi đã học (gõ a) → Nội dung (gõ) → Lưu. Tutor điền từ kỳ trước; Quyết định chọn sẵn Giữ nguyên (đổi 1 bấm); "Đánh giá tutor" (3 câu Có / Không + sao + nhận xét) gập, tuỳ chọn như luật hiện nay.
Lần cuối: không Quyết định, tick "Lưu xong thì hoàn thành Case" bật sẵn (N116). Bổ trợ miễn phí lần cuối: Mini Test đúng / tổng → % tự tính, tick bật khi ≥ 70 %; Ngày làm = hôm nay.

**Luồng C — GVCN mở việc chính SOS (N91, N103) cần thấy Case/PA từng kỹ năng.**
Panel "SOS · {HV}": Mô tả việc chính → **khối Case & phương án** (mỗi kỹ năng một dòng: điểm thiếu · nguyên nhân · PA · trạng thái) → Kết quả / ghi chú → Tuyến (phối hợp).
Bấm dòng = bung tại chỗ (N95: điểm, mô tả, PA, việc tiếp + người + hạn); bấm TÊN kỹ năng / "Mở Case" = mở panel Case, **‹ về SOS**.
Ngược lại, panel Case của HV đang SOS có dòng đầu **"SOS 3 · MT2 W4 NOV · Phối hợp · Xong 1/4 ›"** → sang việc chính SOS, ‹ về Case.
Không gộp nhóm việc (người làm khác nhau — chủ SP chốt ở thiết kế E). Người không phải chủ Case (GVCN xem Case Writing của GV Writing, TVV xem SOS) → chỉ xem, chân ghi ai làm được (giữ v30).

**Trạng thái Case/PA một bộ chữ (N131 ④):** Chờ mô tả Case · Chờ xác nhận PA · Đang chạy (· KQ kỳ n) · Xong. Dấu nhìn kèm chữ: vòng nét đứt vàng = chờ · chấm đặc = đang chạy · ✓ = xong.

## 2. Mục lục → thành phần → luật

| Mã | Khung | Thành phần | Luật / nguồn |
|---|---|---|---|
| c1 | Xác nhận PA Tutor quy chế | Case gập (`caseGon`) · thẻ PA · Nội dung (mẫu) · Bắt đầu · nút chân | thiết kế C · N97 · N106 |
| c1b | Case bung | can-cu · Nguyên nhân · Mô tả (bấm sửa) · Nhận xét GV | N97 |
| c1c | Lỗi | lỗi dưới ô, con trỏ về ô | CLAUDE.md "trạng thái rõ" |
| c1d | Đã xác nhận | thẻ PA viền xanh "Đang chạy · từ", KQ kỳ 1 + hạn · toast Hoàn tác · Việc tiếp › | V12 · Không khoá cứng |
| c1e | ⋯ | Ghi kết quả… · Đề xuất PA khác… · Không cần theo dõi… · Đề nghị Head xoá Case… | N97 |
| c1f | Lô 4 HV | danh sách HV + "Xác nhận cả 4 HV" + "Xác nhận PA · HV tiếp ›" | N106 |
| c1g | Thêm PA (GV tự tạo) | Loại PA (chip; Hỗ trợ học thuật / Khác ghi "Head duyệt") · mẫu đổi theo loại · Thêm chi tiết mở | thiết kế C |
| c2, c2b | KQ PA Tutor kỳ 2 | Tiến triển · Buổi đã học a / b (b là chữ, bấm sửa) · Tutor + "+ Tutor khác" · Nội dung · Quyết định · Đánh giá tutor gập | N131 · TU2–TU5 |
| c2c | KQ cuối Tutor | không Quyết định · tick hoàn thành Case | N116 |
| c2d | KQ cuối Bổ trợ miễn phí | Mini Test đúng / tổng · Ngày làm · tick tự bật ≥ 70 % · Người dạy vào Thêm chi tiết | N126 ㉓ · N131 ③ |
| c3, g4 | Danh sách | mục Phương án: dòng mở đầu bằng "Xác nhận PA" / "Thêm PA" (đậm) · tab kỹ năng trong panel cũng ghi "Xác nhận PA" | thiết kế C3 |
| e1, e1b, e3 | SOS cha | khối Case & phương án (bảng 4 cột, bung tại chỗ) giữa Mô tả và Kết quả | thiết kế E · N91 · N95 · N103 |
| e2 | Case từ SOS | dòng SOS đầu panel Case · ‹ về SOS · chỉ xem | thiết kế E |
| g1–g4 | 375 | trọn màn, nút chân; dòng kỹ năng hai tầng | N111 |
| h1 | Bảng TRƯỚC → SAU | ngoài giao diện | prompt |

## 3. Thao tác TRƯỚC → SAU (C1, C2)

"Ô" = ô người dùng phải nhìn / điền trên màn đầu. Đếm trường hợp thường (không lỗi).

| Màn | Trước (web 03/12) | Sau (v33) | Ô trước → sau | Bấm trước → sau |
|---|---|---|---|---|
| Xác nhận PA Tutor (1 HV) | Case 5 trường chỉ đọc · Nội dung * trống · Bắt đầu * · 3 lối phụ cạnh nút · nút | Case 1 dòng · Nội dung * mẫu · Bắt đầu = hôm nay · ⋯ · nút | 2 ô + 4 nút → 1 ô (đã điền) + 1 nút | gõ + chọn ngày + bấm (3) → 1 bấm |
| Xác nhận PA có Người dạy / Số buổi | 4 ô cùng lúc | Nội dung + Bắt đầu + "Thêm chi tiết" gập | 4 → 1 + dòng gập | 4 → 1 |
| Lô 4 HV | mỗi HV gõ + ngày + nút | nút mỗi HV hoặc "Xác nhận cả 4 HV" | 2 / HV → 1 đã điền / HV | 12 → 1 |
| Thêm PA (GV tự tạo) | Loại · Nội dung trống · Số buổi · Người · Bắt đầu | Loại · Nội dung mẫu theo loại · Bắt đầu · Thêm chi tiết | 4 + chip → 1 + chip | 4 → 2 |
| KQ PA Tutor kỳ thường | Tiến triển · Quyết định (chưa chọn) · a · b · Tutor · Nội dung · 3 câu Có / Không luôn mở · Đánh giá thêm · + Tutor khác | Tiến triển · a (b chữ) · Tutor (kỳ trước) · Nội dung · Quyết định (Giữ nguyên sẵn) · Đánh giá tutor gập | 7 + 3 hàng → 5 | ≈ 7 → 4 |
| KQ cuối Tutor | như trên, không Quyết định, + tick | như trên; tick bật sẵn | 6 + 3 hàng → 4 + tick | ≈ 6 → 4 |
| KQ cuối Bổ trợ miễn phí | Tiến triển · Nhận xét · Số buổi · Người dạy · Mini Test đúng / tổng · Ngày làm · tick | Số buổi + tổng câu điền sẵn · Ngày làm = hôm nay · Người dạy gập · tick tự bật | 7 → 5 (+1 gập) | ≈ 8 → 5 |

**Thao tác giữ (không mất):** Ghi kết quả… · Đề xuất PA khác… · Không cần theo dõi… · Đề nghị Head xoá Case… (vào ⋯) · Bằng chứng + Tệp / + Liên kết (trong Case bung) · đổi Bắt đầu · Người dạy / Số buổi (Thêm chi tiết) · + Tutor khác · Đánh giá tutor · Lưu nháp · Xếp bù / Kết thúc PA khi HV vắng (giữ web) · Ghi nhanh HV đã chọn (lô) · Xác nhận cả n HV · Hoàn tác.
**Không mất dữ liệu luật đòi:** Nội dung, Bắt đầu, Tiến triển, Quyết định, Số buổi a / b, Tutor, Mini Test vẫn lưu đủ; chỉ đổi mặc định + gập.

## 4. Khác hiện trạng / cần chủ SP quyết

- [XM-1] **Câu mẫu Nội dung lưu thẳng nếu GV không sửa.** Luật cũ đòi GV tự viết (≥ 8 ký tự). Mẫu theo loại + kỹ năng + mốc ("Học Tutor Reading 1–1, 2 buổi / tuần, đến MT3.") đủ nghĩa; đề xuất cho lưu. Không duyệt → giữ mẫu làm gợi ý mờ (placeholder), GV phải gõ.
- [XM-2] **Quyết định chọn sẵn Giữ nguyên** (C2). Trước: bắt chọn. Hiển nhiên đa số kỳ là Giữ nguyên (đầu ra không đổi), đổi được 1 bấm.
- [XM-3] PA Tutor quy chế **không có "Thêm chi tiết"**: web hiện không hỏi Người dạy / Số buổi khi xác nhận PA Tutor quy chế (TU1, TU11) — giữ.
- [XM-4] Dòng "Xem Case" và "Phối hợp · Xong a/b" dùng mũi tên: "Xem Case" bung tại chỗ (chevron xoay), "Phối hợp ›" đổi panel (có ‹ về) — không đổi trang. Ghi rõ để code đúng G6.
- [XM-5] Khối Case & phương án ở SOS cần máy chủ trả Case + PA + việc tiếp theo HV + lượt trong MỘT lần gọi cùng panel SOS (không gọi riêng từng dòng) — "Tốc độ + compute" của PR code.
- Kết luận ③ ở Xác nhận PA chỉ còn tiêu đề + "sau kết quả PA": nút Hoàn thành Case bị khoá + câu lý do bỏ (chưa bấm được thì không vẽ); Không cần theo dõi + Đề nghị Head xoá Case vào ⋯; Bằng chứng (+ Tệp · + Liên kết) vào phần Case bung.

## 5. Critique (impeccable, dual-agent) + ảnh

- Điểm Nielsen **28/40** (A), máy dò: **0 phát hiện** thuộc giao diện v33 (B; 15 phát hiện còn lại ở khung mục lục / nền v23–v30). Không P0.
- P1 đã sửa: câu mẫu cụt ("Điều chỉnh cách dạy", "Hỗ trợ học thuật", "Khác") → không điền sẵn, chỉ gợi ý mờ, GV phải gõ · 375: khối Phụ trách · Hạn · Theo dõi gọn một-hai dòng để ô Nội dung lên màn đầu (đề xuất áp cho cả khung v30).
- P2 đã sửa: một dòng một kiểu mở ở khối Case & phương án (bỏ link ở tên kỹ năng, chỉ nút "Mở Case ›" trong phần bung; hết nút lồng nút) · Case chỉ xem là chữ trơn · "Xác nhận cả 4 HV" · vùng bấm "/ 2 dự kiến" 44 px ở 375.
- Còn (P3, để chủ SP xem): chip SOS lặp ở dòng SOS + dòng Case (theo đúng chữ đề bài "SOS 3 · W −1.0 · Xem Case") · tiêu đề KQ PA ghi lượt tạo Case (MT1) cạnh dòng SOS lượt hiện tại (MT2) — đúng dữ liệu, có thể gây hỏi.
- `anh/cap-*.png` — ảnh cặp **mockup (trái) | web hiện tại (phải)**, seed demo, vai 7 (GVCN Trần Ngọc Hà), `scripts/anh-cap.mjs`:
  c1 / c1f (Xác nhận PA Tutor lô 4 HV) · c1g (Thêm PA) · c2 (KQ PA — seed demo của GV này không có PA Tutor đang tới kỳ, web bên phải là Xếp tự học, cùng khung form) · c3 (danh sách) · e1 (việc chính SOS) · g1 (375).
