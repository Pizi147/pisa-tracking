# v38 · Bình luận trong việc (N194) — ghi chú mockup

Lời chủ SP (10/12): "Tôi cần có phần bình luận trong task nhé, cho tất cả mọi người luôn, và có cả phần reply cho bình luận nữa nhé".
Đề bài: `docs/superpowers/specs/2026-12-10-sau-deploy/de-bai-n194.md` · luật `plan.md` N194. Model: Opus 5.5.
**Chờ chủ SP duyệt** — duyệt rồi mới code (bước 2 của đề bài).

Mở: `python -m http.server 5480 --directory thiet-ke` → `http://localhost:5480/v38/binh-luan.html#mk=a2`.
Dựng TRÊN khung v30 + v34 + v35 (danh sách, panel, toast, Nhật ký, panel lô). `v38-binh-luan.js` chỉ chèn khối vào `khungPanel`; CSS `v38.css`, chỉ token sẵn có.

## 1. Luồng (Intent `journey`)

- **Đầu ra:** người làm, người giao, người theo dõi (và QL / Head / QT trong phạm vi) trao đổi ngay TRONG việc, không nhắn ngoài; ai vào việc sau cũng đọc lại được.
- **Phát sinh từ đâu:** cần hỏi / nhắc / báo thêm về một việc đang mở (vd Head nhắc giờ PH rảnh, BPXL báo phòng, GV Speaking xin dự).
- **Ai làm:** ai mở được việc thì đọc + viết (quyền = quyền đọc việc, máy chủ kiểm). Người chỉ xem việc (footer "Chỉ xem…") VẪN bình luận được — bình luận không đổi việc.
- **Ai cần biết:** chuông (mục Cập nhật, tin một chiều, KHÔNG vào số việc) báo phụ trách · người giao · người theo dõi, trừ người viết; trả lời báo thêm người viết bình luận gốc. Bấm tin → mở panel, cuộn tới bình luận, viền nhấn rồi tắt dần (a9).
- **Các bước:** cuộn tới khối → gõ ô "Viết bình luận…" → Gửi / Ctrl + Enter → dòng mới xuất hiện cuối, tô nhẹ 2 giây. Trả lời: bấm "Trả lời" ở bất kỳ dòng nào của luồng → ô trả lời mở ngay dưới luồng ("Trả lời <tên>") → Gửi.
- **Sửa sai:** ⋯ (chỉ bình luận của mình; QT / Admin thêm Xoá mọi bình luận) → Sửa: nội dung thành ô, rời ô là lưu + "đã sửa" + toast Hoàn tác, Esc bỏ thay đổi (không nút Huỷ — luật không Huỷ sửa) · Xoá: xoá mềm + toast Hoàn tác; luồng có trả lời giữ chỗ mờ "Bình luận đã xoá".
- **Không mất chữ:** ô viết / trả lời giữ nháp khi đóng panel (useNhap); đóng ô trả lời bằng ✕ giữ nháp, dấu nháp (vòng vàng nét đứt) ở chữ "Trả lời" của luồng đó. Gửi lỗi: viền đỏ, chữ còn nguyên, lý do + Gửi lại.
- **Bỏ (không thêm):** bộ lọc, sắp xếp, đếm "chưa đọc" trong panel, @nhắc tên, thả cảm xúc, đính tệp (đề bài không có; tệp đã có ở Kết quả).

## 2. Chỗ đặt + hình

- Khung chung: khối **Bình luận n** ngay TRÊN Nhật ký (sau Tuyến / Việc con). Panel lô: dưới danh sách HV, trên Nhật ký — bình luận của CẢ lô; bình luận riêng một HV ở việc lẻ ("Tuyến · Nhật ký ›").
- Đầu khối dùng đầu mục panel sẵn có (13 / 600 nhạt, như Mô tả / Kết quả / Việc con) + chip đếm vuông (V21). Rỗng: không số, chỉ ô.
- Dòng: vòng chữ đầu 28 px (V18) · **tên** 14 / 600 · vai ngắn 13 nhạt · giờ 13 mờ (hôm nay "Hôm nay 09:20", cũ hơn dd/mm/yyyy hh:mm như Nhật ký) · "· đã sửa" · ⋯ sát phải · nội dung 14 · "Trả lời" (+ "Dịch" khi chữ khác ngôn ngữ giao diện — ChuDich).
- Cũ trên, mới dưới (đọc như hội thoại), ô viết ở cuối khối. Trả lời thụt MỘT tầng, nét dọc mảnh nối luồng; trả lời của trả lời vào cùng luồng.
- Ô viết = OSoan (thanh B · I · U · • · 🔗) — gọn một hàng khi trống; bấm vào / có chữ thì mở thanh + **Gửi** (nút chính, tắt khi trống).
- 375: vòng 24 px, thụt 28 px, ⋯ / ✕ vùng bấm 44 px, Gửi cao 40.

## 3. Bảng ý → trạng thái

| Ý (đề bài) | mk |
|---|---|
| Rỗng (một ô) | a1 · k4 |
| 3 bình luận, một có 2 trả lời | a2 · k1 · k2 · k5 |
| Đang viết trả lời | a3 · k3 |
| Đang viết bình luận mới | a4 |
| Đã sửa ("đã sửa") | a2 (Phan Mai) · a7 (đang sửa) |
| Đã xoá + Hoàn tác | a8 |
| Gửi lỗi, chữ giữ, Gửi lại | a5 |
| Menu ⋯ Sửa / Xoá chỉ của mình | a6 |
| Mở từ chuông | a9 |
| Dịch | a10 |
| Mọi loại việc (Case) | b1 |
| Panel lô (PanelBaoPhNhieu) | b2 |

## 4. Thao tác TRƯỚC → SAU

| Trước | Sau |
|---|---|
| Trao đổi về việc: nhắn ngoài (Zalo…) | Bình luận + Trả lời trong việc |
| — | Sửa / Xoá bình luận của mình (Hoàn tác) |
| Mô tả · Kết quả · Tuyến · Việc con · Nhật ký | Giữ nguyên, không đổi chỗ |

## 5. Câu hỏi cho chủ SP / [XM]

- Không có: đề bài đã chốt quyền, một tầng trả lời, chuông. Đề xuất nhỏ: thứ tự **cũ trên, mới dưới** + ô viết cuối khối (như hội thoại).

## 6. impeccable critique (10/12, hai agent: A thiết kế · B detector) — 29/40

Đã sửa theo critique: bỏ dòng chữ tĩnh khi sửa ("Bấm ra ngoài để lưu…") · câu lỗi gửi không đoán nguyên nhân ("Chưa gửi được — chữ còn nguyên." + Gửi lại) · trả lời một trả lời ghi "↳ tên người được trả lời" ở đầu dòng · chữ vòng 375 lên 11 px · cuộn để chân panel không che ô viết.
Giữ, có lý do: thanh định dạng OSoan (component chung của mọi ô soạn, N188) · vạch trái 3 px khi tô bình luận mở từ chuông (= dáng "đang chọn" G14; detector `side-tab` báo, cố ý) · không chip "↓ Viết bình luận" (thêm nút; luồng một việc thường ngắn).
Detector khác: font / màu / gradient / tràn khung = khung mockup và lề ghi chú vàng, ngoài giao diện.
Rủi ro ghi lại: không @nhắc tên (đề bài loại) — người giao không biết ai đã đọc; bàn phím ảo 375 che ô viết cuối khối → thử trên máy thật ở bước code.
