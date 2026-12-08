# L15 · Không ⓘ trong panel — khớp / khác

Luật: chủ SP 07/12 (L15) — bỏ hết ⓘ trong panel; trợ giúp = "?" đầu trang; "?" trong panel chỉ khi panel che trang / popup.
Mockup: `thiet-ke/v35/cong-viec.html#mk=a5` (nút "?" đầu trang + hộp đọc danh sách), ghi chú `thiet-ke/v35/cong-viec-ghi-chu.md` dòng 13, 55.
Code: `web/src/ui/NutLuat.tsx` (trong panel trả null, trừ "?") · `web/src/ui/KhungPanel.tsx` (bỏ ⓘ quy chế đầu panel, `DongQuyChe` bỏ ⓘ khi trong panel, "?" 375 tại chỗ) ·
`web/src/ui/khungPanelChung.ts` (context `TrongKhung`) · `web/src/modules/congViec/HoTroHocVienTab.tsx` + `ChamSpeakingMuc.tsx` (ⓘ nhóm → hộp "?" đầu trang).

## Bảng truy vết khung → thành phần → ảnh

| Khung / nơi | Ý | Thành phần web | Ảnh | Kết luận |
|---|---|---|---|---|
| a5 | "?" đầu trang mở hộp đọc danh sách | `NutLuat` kiểu `hoi` ở đầu Công việc | trang-bao-ph-1440 · -375 | KHỚP (giữ) |
| a5 | Hộp "?" đọc danh sách | **chủ SP 09/12: hộp ? chỉ 3 nhãn** — "Khẩn việc khẩn cấp" · "✓ nền xanh: đã xong" · "vòng vàng nét đứt: có nháp"; bỏ mọi dòng luật bên dưới ở mọi tab (Xong hơn 1 tuần, Của GV, Trao đổi với PH, Thi thật, Speaking CN khác, Đã bỏ qua, Đang xem danh sách của …) + gỡ khoá dịch thừa | trang-bao-ph-1440 · -375 (sau: hộp mở, 3 dòng) | KHỚP |
| panel việc (tuyến) | "Xong n/m" không ⓘ | `NutLuat` trong `KhungPanel` → null | panel-bao-ph-1440 (trước: "Xong 2/4 ⓘ", sau: "Xong 2/4") | KHỚP |
| đầu panel có quy chế | Không ⓘ cạnh ✕ | `KhungPanel` bỏ `NutQuyChe`; câu quy chế vẫn ghi cho thẻ việc của "?" Hướng dẫn | panel-qc-1440 (trước: ⓘ cạnh ✕, sau: chỉ ✕) | KHỚP |
| panel tại chỗ 375 có quy chế | Panel phủ kín màn, che "?" thanh trên → "?" trong đầu panel | `hoi375` (`sm:hidden`, chỉ khi `quyChe && taiCho`) | panel-qc-375 (trước: ⓘ, sau: "?") | KHỚP (luật cho phép "?" khi panel che trang) |
| dòng quy chế trong thân panel | Không ⓘ cuối dòng | `DongQuyChe` ẩn `NutHdQuyChe` khi trong panel | — (không có trên DB demo) | KHỚP |
| popup Tuần dạy GV (`TuanDayGv`) | ⓘ trong popup | — | — | GIỮ — popup, không phải panel (luật cho phép trong popup) |
| trang Phân tích, trang khác | ⓘ trên trang | — | — | GIỮ — không phải panel; ngoài phạm vi L15 |

## Thao tác TRƯỚC → SAU

| Trước | Sau | Lý do |
|---|---|---|
| Rê / bấm ⓘ cạnh "Xong n/m" để đọc luật tuyến | Đọc ở thẻ việc của "?" Hướng dẫn | L15 |
| Bấm ⓘ cạnh ✕ đầu panel mở Hướng dẫn đúng thẻ việc | 1440: "?" thanh trên / "?" nổi (thẻ việc đã ghi câu quy chế) · 375 tại chỗ: "?" cạnh ✕ | L15; không mất đường tới câu quy chế |
| ⓘ đầu mục "Đã bỏ qua", "Speaking CN khác" | Bỏ (không còn câu luật) | L15 + chủ SP 09/12: hộp ? chỉ 3 nhãn |
| (main) ⓘ luật nhóm Trao đổi với PH / Sau thi | Bỏ | Trên main ⓘ này đã không hiện (tab TVV đổi sang `y-thuc` / `ho-so`, điều kiện `tab === 'bao-ph'` chết); chủ SP 09/12 bỏ hẳn |
| Hộp "?" 5–8 dòng (nhãn + luật) | 3 dòng nhãn | chủ SP 09/12 chê dài dòng |

Không mất thao tác nào. Câu luật bỏ theo lời chủ SP 09/12; hạn vẫn hiện ở từng dòng việc.

## Quyết định riêng của session

- Thêm "?" ở đầu panel tại chỗ 375 khi việc có quy chế: panel phủ kín màn nên "?" thanh trên bị che; luật L15 cho phép "?" trong panel khi panel che trang.
- Bỏ khoá dịch thừa `'Hạn Trao đổi với PH'` (nhãn ⓘ cũ).
