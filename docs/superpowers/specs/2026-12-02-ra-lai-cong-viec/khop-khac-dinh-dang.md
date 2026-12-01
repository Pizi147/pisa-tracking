# Định dạng (N126 ②, PR #2543) · Mô tả / Kết quả có định dạng ở mọi chỗ — khớp / khác với mockup v30 (`vb()` · d9 · d13 · d22)

Luật: N126 ② (B · I · U · link, hiện đúng định dạng, KHÔNG lộ `**`), N97 (bấm-là-sửa, rời ô = lưu), N100 (ba khối chữ). Thay PTA XM-2 (02/12 "ký hiệu nhẹ hiện cả khi sửa").
Ảnh cặp CẢ MÀN (trái mockup v30 #d22 ô Mô tả đang sửa · phải web Head, việc tay "Đổi phần mềm chấm Speaking"), ảnh ở scratchpad (không vào repo):
`C:\Users\Admin\AppData\Local\Temp\claude\31af3f8fd8a04594\e0b5cba5-c09e-4c59-b8e3-856d71a3f98d\scratchpad\anh\kc2-cap-mk-web-1440.png` ·
web `…\anh\kc2-web-{1440,1280,375}-{xem,sua}.png`.

## Cách làm

- **Lưu** vẫn là chuỗi ký hiệu nhẹ (dữ liệu cũ đọc được, không migrate): `**đậm**` · `*nghiêng*` · `__gạch chân__` · dòng `- ` · `[chữ](https://…)` — `shared/domain/chuDinhDang.ts`.
- **Soạn** trực quan (`OSoan`, `web/src/ui/ChuDinhDang.tsx`): ô contenteditable, thanh B · I · U · • · 🔗 DƯỚI ô như mockup, Ctrl + B / I / U, dán = chữ trơn; người dùng không thấy ký hiệu.
- **Hiện** (`ChuNhe`): phần tử React (không innerHTML) — đậm / nghiêng / gạch chân / danh sách / link thật. Link chỉ http / https / mailto (`javascript:` … giữ là chữ), mở tab mới `rel="noopener noreferrer"`.
- **Chữ trơn** cho chuông: `notify()` bỏ ký hiệu (`chuTron`). Dịch (`ChuDich`) hiện bản gốc / bản dịch cùng `ChuNhe`.

## Chỗ đổi (một thành phần, mọi panel)

| Chỗ | Trước | Sau |
|---|---|---|
| Khối chữ chung `OChu` (Mô tả việc chính · Mô tả việc con · Kết quả / ghi chú — mọi panel dùng `KhoiGiaoViec`, việc tay, việc chính SOS trong panel việc con) | textarea + nút B · U · • chèn `**` `__` `- ` (thấy ký hiệu khi sửa); không I, không link | `OSoan` — soạn trực quan, B · I · U · • · link, Huỷ · Lưu ở thanh (rời khối vẫn lưu như cũ) |
| Mô tả Xử lý vi phạm (`XacNhanXuLyPanel`) | textarea | `OSoan` (giữ "Chèn", lỗi ô, rời ô) |
| Kết quả họp (`PanelMeeting`) | textarea | `OSoan` |
| Trao đổi với PH — Nội dung (`PanelBaoPhTvv`) | textarea | `OSoan` (giữ lỗi ô) |
| Mô tả việc chính SOS (`KhoiViecChinh`) | textarea | `OSoan` |
| Tạo việc Vận hành / việc con — Mô tả việc (`MgmtTasksPage`, 3 form) | textarea | `OSoan` |
| Hiện: Tuyến (nội dung bước), việc chính, Kết quả họp, nội dung GV gửi TVV, Mô tả Xử lý (`XemXuLyPanel`), mọi chỗ `ChuDich` (Case, PA, nhận xét, bàn giao…) | chữ thô (`**` lộ) | `ChuNhe` — một dòng giữ trong dòng, nhiều dòng / danh sách như cũ |
| Chuông (máy chủ `notify`) | thân tin giữ ký hiệu | chữ trơn |

## Bảng thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Bấm khối chữ để sửa | được (khối là `<button>`) | được (khối `div` tabindex — link trong chữ bấm được, Enter / Space mở sửa) |
| Rời ô = lưu · Ctrl + Enter = lưu · Esc = thôi | có | có (rời CẢ khối; bấm thanh / ô link không tính là rời) |
| Đậm · Gạch chân · Danh sách | nút chèn ký hiệu | nút + phím tắt, hiện thật |
| Nghiêng · Link | không có | có |
| Huỷ · Lưu bằng nút | không có (chỉ Esc / rời ô) | có ở thanh (mockup) |
| Trần ký tự | `maxLength` textarea (chặn gõ) | báo "Quá n ký tự — bớt chữ để lưu" dưới ô; máy chủ vẫn chặn |
| Dán chữ có định dạng từ nơi khác | dán chữ | dán chữ trơn (không mang màu / cỡ lạ vào) |

Không mất thao tác nào.

## Bảng truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| d22 `.vb.sua`: ô viền nhấn + vòng mờ, góc dưới vuông | `.vb.sua .vb-soan-o` | kc2-cap-mk-web-1440 | KHỚP |
| d22 thanh dưới ô: B · I · U · danh sách · link, nút 32 px không viền, nền surface-2 | `.vb-thanh` | kc2-cap-mk-web-1440 · 375 (nút 44 px) | KHỚP |
| d22 Huỷ · Lưu bên phải thanh | `.vb-thanh-phai` (nút `btn btn-sm` của web) | kc2-cap-mk-web-1440 | KHÁC nhỏ — nút web có viền (cùng họ nút cả trang) |
| d9 / d13 chữ đã lưu: đậm + danh sách hiện thật, không ký hiệu | `ChuNhe` trong `.vb-nd` | kc2-web-1440-xem · Playwright 6 vai | KHỚP |
| Trạng thái Nháp / Đang lưu / ✓ Đã lưu cạnh nhãn | giữ (`vb-tt`) | kc2-web-1440-sua | GIỮ |
| Ô link (mockup chỉ vẽ nút) | hàng nhỏ dưới thanh: ô URL + Gắn link · Thôi, lỗi tại chỗ | — | GIỮ (mockup không vẽ) |

Tỉ lệ khớp: 5 KHỚP / GIỮ · 1 KHÁC nhỏ → 5,5 / 6 ≈ **92 %**.

## [XM] / để sau

- Ô "Cập nhật" tiến độ ở trang Bảng giao việc (`MgmtTasksPage` ~764) giữ textarea — trang bỏ ở PR N128 ④.
- Ô ghi chú khác (Lý do, nhận xét chấm, Case Mô tả tự lưu `OGoTuLuu`) KHÔNG đổi ở PR này: không phải Mô tả / Kết quả việc; Case đang làm lại ở vùng VH (㉑ ㉔) — hiện đã đúng định dạng qua `ChuDich`.
