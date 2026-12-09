# L14 · Phần mở ˅ của bước Tuyến theo loại bước — khớp / khác

Việc: plan.md "Việc để sau (09/12, PTA)" [XM] #2804 L14 — phần mở ˅ trường riêng theo loại bước (Điểm · Thiếu · Lịch họp…) như mockup c1.
Mockup: `thiet-ke/v35/cong-viec.html#mk=c1` (dữ liệu `thiet-ke/v30/v30-du-lieu.js` TUYEN `sos1` / `sos2` / `vp1`–`vp3`, phần thứ 8 của bước = trường mở).
Code: `server/src/yThuc/tuyen.ts` (trường `nhanNd` mỗi bước) · `web/src/modules/yThuc/KhoiTuyen.tsx` (`NHAN_ND`) · `web/src/modules/yThuc/kieu.ts`.

**Hiện trạng đã kiểm trước PR:** Điểm · Thiếu (bước "Máy báo SOS") và Lịch họp (+ lần dời) đã có từ #2807 + #2809 (S11 đợt 09/12 sáng). Phần còn thiếu so với c1:
mọi nội dung khác trong ˅ đều mang nhãn chung "Nội dung", trong khi mockup ghi nhãn theo loại bước ("Kết quả", "Ghi chú", "Quyết định"…). PR này làm phần đó.

## Bảng truy vết khung → thành phần → ảnh

| Khung | Ý | Thành phần web | Ảnh | Kết luận |
|---|---|---|---|---|
| c1 | Máy báo SOS: Điểm · Thiếu | `truongThem` (#2809) | — | KHỚP (sẵn có) |
| c1 | Xếp lịch họp / ghi kết quả họp / TVV trao đổi PH: Lịch họp | `truongThem` (#2809) | — | KHỚP (sẵn có) |
| c1 (sos2) | Kết quả meeting → "Kết quả" | máy chủ `nhanNd: 'ket_qua'` bước `:ket_qua` | — (DB demo không có lượt SOS mock; phép kiểm TUYEN0-6) | KHỚP |
| c1 (sos2) | Trao đổi ngắn với HV → "Ghi chú" | `nhanNd: 'ghi_chu'` bước phối hợp đã xong | — (TUYEN0-5) | KHỚP |
| v31 | Trao đổi với PH đã báo → "Kết quả" | `nhanNd: 'ket_qua'`; lần "Chưa liên hệ được" → "Ghi chú" | — (TUYEN0-1 / 0-3) | KHỚP |
| c1 (vp2) | Xử lý vi phạm → "Mô tả" | `nhanNd: 'ghi_chu'` → "Ghi chú" | web-vp22-1440/1280-sau | KHÁC — panel Trao đổi với PH gọi cùng chữ là "Ghi chú GVCN" (`PanelBaoPhTvv`); một khái niệm một tên |
| c1 (vp2) | Head duyệt → "Quyết định: Duyệt WL 2" | dòng đã ghi "Đã duyệt" / "Tự chốt" ở cột giữa → không ˅ | — | BỎ — L14: không lặp điều dòng đã ghi |
| (thêm) | Từ chối / thu hồi / sửa cấp bậc → lý do | `nhanNd: 'ly_do'` → "Lý do" | — (TUYEN0-3) | Thêm theo cùng luật |
| (thêm) | Tình hình học tập, GVCN trả lời | `nhanNd: 'tra_loi'` → "Trả lời" | — (TUYEN0 tình hình) | Thêm theo cùng luật |
| c1 | GV ghi n vi phạm → "Vi phạm" | trước: web đoán theo khoá `ghi`; nay máy chủ gửi `vi_pham` | web-vp22 | KHỚP (cùng chữ) |
| c1 (sos1) | Máy báo SOS → "Nguồn: 2 MT liền dưới kỳ vọng" | — | — | KHÁC — mockup v35 bản mới (`tuyenSos9`, N160) đã bỏ Nguồn, chỉ Điểm · Thiếu; máy chủ không lưu lý do lên mức. Không làm |
| c1 | Lưới nhãn \| giá trị `.nd-than` | giữ nguyên (không CSS mới) | mk-c1-1440 · web-vp22-1440-sau | KHỚP |

Bước không có nhãn riêng (Trả lại: chữ đã có "**TVV trả lại:** … **Trả lời:** …"; GV gửi tình hình) giữ "Nội dung".

## Thao tác TRƯỚC → SAU

| Trước | Sau | Lý do |
|---|---|---|
| Bấm ˅ → "Nội dung · {chữ}" ở mọi bước | Bấm ˅ → "Kết quả / Ghi chú / Lý do / Trả lời / Vi phạm · {chữ}" theo loại bước | L14 + mockup c1 |

Không mất thao tác: ˅, bấm tên bước mở việc, "Xem n bước đã xong", nội dung riêng (Trả lại) giữ nguyên.

## Quyền

`nhanNd` chỉ gửi cùng `noiDung` (người không đọc được nội dung → không nhãn, kiểm ở TUYEN0-6 BPXL). Bấm thử API theo vai trên DB demo bản chép (vi_pham/22, 23, phoi_hop/353): GVCN · Head · GV ngoài tuyến · TVV · Quản trị — nhãn đúng, không nhãn nào thiếu nội dung.
Lead TVV: Tracking không có vai này (chỉ ở LMS) → không thử.

## Ảnh (scratchpad, không commit)

`C:\Users\Admin\AppData\Local\Temp\claude\s\364200547457\scratchpad\l14\`: `mk-c1-{1440,1280}.png` · `web-vp22-{1440,1280}-{truoc,sau}.png` (panel Trao đổi với PH của TVV, tuyến Vi phạm Lý Tuấn Bình, mở mọi ˅; "trước" = bỏ `nhanNd` khỏi phản hồi).
Không làm 375 (PTA 09/12).

## Rà impeccable (critique + audit, ngắn)

Nhãn 1–2 từ, cùng lưới `.nd-than`, nhãn đọc trước giá trị, không đổi màu / cỡ / khoảng cách: không P0 / P1. P3: bản EN "Trả lời" dùng khoá chung `'Trả lời': 'Answered'` (panelMc) — để PR-EN.

## Tốc độ + compute

Nhãn đặt lúc dựng bước từ dữ liệu đã tải: 0 request, 0 câu SQL thêm; trần `tocDoDuong.ts` không đổi. Phản hồi tuyến thêm ≤ 1 trường ngắn mỗi bước có nội dung.
