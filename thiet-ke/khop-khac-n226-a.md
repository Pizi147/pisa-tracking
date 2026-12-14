# N226 PR-A · "+ Giao việc" mọi vai → panel việc NHÁP · khớp / khác (session code)

Mockup: `thiet-ke/v39/viec-tay.html` (khung a0–a5, e0–e3, e9) · thiết kế: `docs/superpowers/specs/2026-12-15-overhaul-viec-tay/01-thiet-ke.md`.
Ảnh cặp (không commit): scratchpad `cap/cap-<khung>-<1440|1280|375>.png` (mockup trái | web phải) · bấm thử 6 vai: scratchpad `bam-vt/`.

## Khung → thành phần → ảnh

| Khung | Thành phần web | Ảnh | Khớp |
|---|---|---|---|
| a0 trang Công việc | nút "+ Giao việc" đầu trang cho MỌI vai (GV, GVCN, TVV, Head, CX, QT); GV còn "+ Task" cạnh bên | bam-vt `*-1-trong` | KHỚP |
| a1 / e1 nháp trống | `PanelViecNhap`: ô tên to · "Việc mới · chưa giao" · khối `.kgv` Phụ trách* · Theo dõi / Hạn* · Khẩn cấp · chip Hạng mục · Loại việc · Mô tả · Liên quan \| Lặp lại · Việc con · chân "Còn thiếu: …" + Giao việc | cap-a1-* | KHỚP |
| a2 / e2 điền đủ | ô người = nút `.o-bam` ("Chọn người ▾" viền đứt khi trống), hộp chọn nổi tại chỗ; Theo dõi có "Bạn" cố định; Liên quan \| Lặp lại hai cột có vạch ngăn; việc con dòng nhanh: tên · người · hạn · icon Mở rộng · ✕ (N233); chân "Nháp · kèm n việc con" | cap-a2-* | KHỚP (xem KHÁC 2) |
| a3 / e3 Mở rộng việc con | cùng panel, "‹ Quay lại việc chính", nhãn "Người thực hiện", chân "Nháp · lưu cùng việc chính" | cap-a3-* | KHỚP (xem KHÁC 1, 2) |
| a4 thiếu Hạn | ô Hạn viền đỏ + "Chọn hạn để giao việc.", chân một hàng "Còn thiếu: Hạn", không gửi | cap-a4-* | KHỚP |
| a5 / e9 mất mạng | nháp giữ nguyên, báo lỗi ở chân, bấm lại được | cap-a5-* | KHỚP |
| 375 | khối đầu lưới 2 × 2 nhãn trên ô (Phụ trách · Theo dõi / Hạn · Khẩn cấp), ô chọn người mở màn chọn toàn trang (khuôn `ChonNguoi`), không cuộn ngang (đo ở bấm thử); chân MỘT hàng — chữ trái (dài thì xuống dòng), Giao việc phải (đè riêng panel này, khuôn chung `KhungPanel` không đổi) | cap-*-375 | KHỚP |

## KHÁC (có lý do)
1. "Người thực hiện" thay "Người làm" (mockup) — từ điển `thiet-ke/TU_DIEN_VA_CHU.md` + phép kiểm PR-H cấm "Người làm".
2. Dòng việc con theo N233 (chủ SP 16/12, thay mockup a2 + thiết kế 6.3): chỉ Tên · Phụ trách · Hạn · icon Mở rộng (⤢ `IconMoRong`, `aria-label` + tooltip "Mở rộng") · ✕ — bỏ ô Theo dõi khỏi dòng (đặt trong view Mở rộng; nhãn nút đọc kèm tên người theo dõi đã chọn), nút chữ "Mở rộng" → icon cùng khuôn ✕ (32 px; 375: 44 px). Không cần mockup mới (bớt ô, chữ → icon).
3. Cỡ chữ theo thang K-CHU-1 (12·13·14·16·20·26, phép kiểm `prNenTypoMau`): ô Tên việc 20 px (mockup 18), mũi tên chip 12 px (mockup 10), ✕ việc con chữ 12 px (nét 8 × 9 px, mockup 8 × 8 — lệch 1 px).

Đã sửa theo PTA rà ảnh (14/12): ô Tên việc rộng hết panel · 📎 cả ở Mô tả việc con (tệp giữ theo việc con, tải lên sau khi giao — máy chủ trả id việc con trong `subtasks`) · Lặp lại dùng ô chọn chung `OChonThuong` (`.o-chon`), nút thứ bo tròn như `.nut-chon` · ✕ việc con gần mockup (KHÁC 3) · 375 chân một hàng như mockup.

## Thao tác TRƯỚC → SAU

| TRƯỚC (origin/main) | SAU (PR này) | Lý do |
|---|---|---|
| "+ Giao việc" chỉ Head / QT / CX (`nav.vanHanh`) → hộp form giữa màn | MỌI vai → panel việc nháp tại chỗ (cột phải) | L-VT1; xử lý tại chỗ |
| Form: Tên · Hạng mục · Người · Hạn · Theo dõi · Lớp / HV · Mô tả · Lặp · Việc con | Đủ các ô đó trong panel nháp + Khẩn cấp + tệp đính kèm (việc chính và từng việc con) | giữ thao tác |
| Ô Chi nhánh | BỎ — máy chủ lấy chi nhánh chung người giao + Phụ trách (`cnChung`); ô người tự lọc theo đó | L-VT1 (#2947) |
| Trong kỳ / Dài hạn | BỎ khỏi nháp (đổi sau ở việc đã giao) | 01-thiet-ke 6 |
| Loại "Giao GV theo lớp + kỹ năng" (`/tasks` teacher_task) | BỎ hẳn lối vào trên web | `01-thiet-ke.md` dòng 42 (bản chép dữ liệu thật 11/12: 0 việc loại này, không cần chuyển dữ liệu) + dòng 147 (bảng bỏ: "Bỏ hẳn lối vào") |
| Head tạo việc CHƯA giao (thiếu người / hạn) | qua API bắt người nhận + hạn (`cuaApi`) | L-VT4 |
| "+ Việc con" ở panel việc đã giao (hộp form `CreateTask`) | **TẠM (ponytail:)** giữ form cũ — PR-B thay bằng dòng nhanh trong thân panel rồi gỡ form | tách 3 PR A → B → C (PTA 14/12) |
| Mở việc khác khi đang soạn | hỏi "Bỏ chữ?" một lần rồi nhường chỗ | chống mất chữ |

## Để sau
- PR-B: panel việc đã giao theo mockup b1–b3 (việc con dòng nhanh, Nhân bản, Dừng) → gỡ hộp `CreateTask` việc con. Dòng việc con đã giao theo N233 ② (Tên · Phụ trách · Hạn · icon Mở rộng · ✕, cùng khuôn `.vt-con` của nháp).
- PR-B (N233 ①): chip **Hạng mục · Loại việc** ở đầu MỌI panel việc (việc tay, Case, SOS, Báo cáo PH, Chốt lộ trình, tuyến…), cùng chỗ cùng kiểu: việc tay → quản lý + người giao bấm đổi; việc máy sinh → chỉ đọc, không mũi tên. Không làm ở PR-A (PTA 16/12).
- PR-C: dòng nhanh việc con ở panel khác (`chaLoai`).
