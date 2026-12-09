# XM-2 · việc đã xong: hàng Hoàn thành + mở đúng panel — khớp / khác mockup v35 mục D (v34 `.ht-tin`)

Skill: karpathy-guidelines · ponytail lite · impeccable (polish, critique). Session S4 (Opus 5.5 · high).

## Truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần web | Ảnh | KHỚP / KHÁC |
|---|---|---|---|
| v34 `.ht-tin` "Hoàn thành dd/mm · người" trên thân panel | `HangHoanThanh` (KhungViecChung.tsx), cắm qua `BocThan dau` ở `PanelViec` khi dòng có `xong` | xm2-bg-gvbm-1440 / -375 · xm2-kq-pa-1440 / -375 · xm2-kq-pa-sua-1440 / -375 | KHỚP (chữ 12 / 14, cách 24 px, kẻ dưới) |
| "Phụ trách nay {người}" + ⓘ | cùng hàng, máy chủ `phuTrachNay` | (seed không có dòng đổi người; phép kiểm XM-2 phủ) | KHÁC: bỏ ⓘ (L15 — không ⓘ trong panel) |
| Nút "Mở lại" ở hàng Hoàn thành (5 khung) | GIỮ nút sẵn có trong panel (xem dưới) | — | KHÁC [XM-2a] |
| Đã hoàn thành › bấm dòng → panel đúng việc | `viecDaXong.ts`: `lenhId` (Bàn giao GVCN / GVBM) · `paId` (Xác nhận PA) · `caseId` + `paId` (Mini Test); `PanelViec` mở `BanGiaoGvPanel` cho `ban-giao-xong:gv:*`, đúng môn cho GVBM | xm2-bg-gvbm-* | KHỚP |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Bấm dòng Bàn giao Đổi GV đã xong | mở nhầm bảng Bàn giao GVCN của lớp | mở phiếu Đổi GV |
| Bấm dòng Bàn giao GVBM / GVCN đã xong | bảng cả lớp, lệnh đã xác nhận có thể không hiện | đúng phiếu (`lenhId`), GVBM đúng môn |
| Bấm dòng Xác nhận PA / Mini Test đã xong | nhảy sang hồ sơ HV (thiếu `paId` / `caseId`) | panel Case tại chỗ |
| Bấm dòng Kết quả PA / Mini Test đã xong | panel Case mở form ghi kỳ sau | panel Case mở sẵn form **Sửa kết quả** lần ghi cuối, điền sẵn (`/followups/:id/sua`); chưa có lần ghi → form ghi như cũ |
| Mở lại Bàn giao GVCN | nút "Mở lại" trong phiếu + Hoàn tác | giữ nguyên |
| Mở lại Bước tiếp | "Hoàn tác" trong panel Sau thi | giữ nguyên |
| Sửa Kết quả PA đã ghi | "Sửa kết quả" trong thông tin PA | giữ nguyên + mở sẵn khi vào từ Đã hoàn thành |

Không mất thao tác nào.

## [XM] chờ PTA / chủ SP

- **[XM-2a] Nút Mở lại ở hàng Hoàn thành.** Bàn giao GVCN và Bước tiếp đã có Mở lại / Hoàn tác trong panel — vẽ thêm ở hàng Hoàn thành thành hai nút cùng việc trong một panel. Giữ nút cũ (vị trí nút theo tính năng đã có).
- **[XM-2b] Kết quả PA / Mini Test (PTA chốt 09/12):** thay "Mở lại" bằng **Sửa kết quả** — mở sẵn form Sửa lần ghi cuối, điền sẵn; KHÔNG dùng `hoanTacKetQua` (xoá lần ghi, đảo hệ quả, không khôi phục đúng). Quyền + Nhật ký giữ như nay: người đã ghi hoặc Quản lý / Head (`nguCanhSuaKetQua`), `writeAudit case.result.edit`. Lần ghi không còn sửa được → form nói lý do (có sẵn).
- **[XM-2c] Người lúc xong mở lại khi nay người khác phụ trách (XM-A1).** Mở lại xong việc về người phụ trách hiện nay; người cũ không làm tiếp được. Chưa mở cổng cho người cũ: chờ chủ SP chốt việc về ai + hạn.
- **[XM-2d] 6 việc chỉ xem** (Mô tả / Xác nhận Case, Xác nhận PA, Thêm PA, Thi thật, Bàn giao GVBM, Đổi GV): chưa có định nghĩa "mở lại" (đổi dữ liệu nghiệp vụ). Hàng Hoàn thành hiện, không nút Mở lại.
- Kết quả PA còn kỳ sau: mở bằng địa chỉ `?viec=action:{pa}` (tải lại trang) ra việc kỳ đang chờ, không hàng Hoàn thành — khoá dòng xong trùng khoá việc đang làm (có từ trước).
- Panel Bàn giao vẫn tự đặt con trỏ vào ô đầu (như trước) nên 375 có thể cuộn qua hàng Hoàn thành.
- Kết quả PA: "Phụ trách nay" chưa hiện khi Case đổi chủ sau khi xong (dòng KQ PA tính người theo sự kiện chuyển, `ownerId` = người xem).

## Tốc độ + compute

`/my-work/da-xong`, `/my-work/vua-xong`: +1 câu tên người CHỈ khi có dòng nay người khác giữ (thường 0). Câu Case + Mini Test thêm một câu con mỗi dòng (cùng câu, không vòng mạng mới). Không đụng `/my-work`, badge, chuông.
