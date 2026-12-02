# Dọn bảng Phối hợp SOS nhiều HV (việc 1 sau đêm 03/12 — N91 đã bỏ lô)

Luật: N91 (mỗi lần lên SOS một việc chính "SOS · HV", việc con hiện ngay) · N113 (Hoàn thành ở nút trạng thái đầu panel) · N126 ① (tuyến bấm được mọi nơi).

## Lối vào đã soát

| Lối vào | Trước PR | Sau PR |
|---|---|---|
| Công việc — dòng "SOS · HV" / việc con | việc chính → panel Tuyến; việc con `phoi_hop_viec:` → `PanelPhoiHop` chế độ một việc | như cũ (chế độ một việc giữ nguyên; chế độ lớp × việc bỏ) |
| Công việc — dòng gộp "n HV" của việc con (N83 GVCN cũ / việc giao) | bung từng HV (không `moCaDong`) → mỗi HV panel một việc | như cũ |
| Công việc — TVV Meeting CX/GĐCN | một việc → `PanelBaoPhTvv`; nhánh "không viecId / có con" → bảng lớp TVV (không còn sinh) | luôn `PanelBaoPhTvv`; bảng lớp TVV bỏ |
| Hồ sơ HV — "Việc cần làm": việc con / SOS · HV / TVV | mở đúng panel | như cũ |
| **Hồ sơ HV — "Việc cần làm": Xếp lịch họp / Kết quả meeting** | **rơi vào `PanelPhoiHop` lớp × việc với khoá rỗng → "Xong việc này" (hỏng)** | panel Meeting như Công việc (máy chủ gửi `phoiHopId`) |
| Bước Tuyến (mọi nơi) | `phoi_hop_viec:{id}` → panel một việc | như cũ |
| Đang theo dõi · chuông · Phân tích (`phoi_hop_sos:{lớp}:{việc}` sổ nghĩa vụ) | link `href` tới hồ sơ lớp tab Phối hợp | như cũ (không mở panel lô) |
| Hồ sơ lớp / hồ sơ HV tab Phối hợp | `DongYt31` / `ClassYThucCard` (không dùng bảng lô) | như cũ |

## Bảng thao tác trước → sau

| Thao tác | Trước | Sau |
|---|---|---|
| "Xác nhận n HV ▾" (lô, một nội dung chung) | chỉ ở bảng lớp × việc — không còn lối vào từ N91 (#2565) | bỏ (N91: mỗi HV một việc; Hoàn thành từng việc ở đầu panel) |
| Cột Tuyến + khay HV trong bảng lớp | như trên | bỏ — Tuyến ở khối Tuyến của panel một việc |
| Bảng lớp TVV "GVCN gửi · Trao đổi với PH" | như trên | bỏ — `PanelBaoPhTvv` một HV (đã là đường chính) |
| Hoàn thành việc con | nút trạng thái đầu panel | như cũ |
| Sửa nội dung đã xác nhận · Bỏ việc… · Đưa lại · Khôi phục · Ghi kết quả TVV (Meeting) | ở dòng việc trong panel | như cũ (`ViecPhoiHop`) |
| Sửa hạn việc con | khối Hạn (khung chung, `/giao-viec/phoi_hop/:id/han`); bảng lớp có thêm ô ngày bấm sửa (`/phoi-hop-sos/:id/han`) | khối Hạn như cũ; đường riêng `POST /phoi-hop-sos/:id/han` gỡ (không còn nơi gọi) |
| "+ Thêm việc" phối hợp tay (`AddCoordinationForm`) | chỉ ở `BangPhoiHopHoSo` / `PhoiHopSosSection` — đã không còn được vẽ từ #2541 / #2544 | gỡ cùng `POST /attempts/:id/phoi-hop-sos`; thay bằng "+ Thêm việc con" ở việc chính SOS · HV (N87) |
| Xem "Nội dung đã báo TVV" (`noiDung`) | chỉ ở `PhoiHopSosSection` (không còn được vẽ) | gỡ thành phần; dữ liệu máy chủ giữ |

Không mất thao tác đang dùng được. Một lỗi sửa kèm: hồ sơ HV bấm Xếp lịch họp / Kết quả meeting mở đúng panel Meeting.

## Mã gỡ
- `web/src/modules/yThuc/PhoiHopSosSection.tsx` (447 dòng: `PhoiHopSosSection`, `TheSos`, `ActionRow`, form xác nhận / bỏ / thêm) — kiểu `CoordAction` / `CoordTurn` chuyển sang `yThuc/kieu.ts`.
- `BangPhoiHop.tsx` 666 → 331 dòng: còn `ViecPhoiHop` (một việc); bỏ `LoXacNhan`, `BangPhoiHopHoSo`, `KhoiLuot`, `DongViecHoSo`, `KhayEm`, cột Tuyến, chế độ TVV.
- `PanelPhoiHop` (PanelViec.tsx): chỉ một việc con; bỏ GET `/classes/:id/phoi-hop-sos?includeDone=1` từ panel Công việc.
- `quyChePhoiHopTvv` (shared), trường `phoiHop` của dòng việc (`/my-work`), 2 đường máy chủ nêu trên.
- `lamTaiCho`: Phối hợp SOS tại chỗ chỉ khi là việc chính / việc con có HV; TVV Meeting khi có việc + HV.

## Kiểm
- `npm run check` EXIT 0 (phép quét nguồn đổi sang tệp còn sống; TD4-a chụp lại 7 băm — CHỈ bỏ trường `phoiHop`).
- Playwright theo vai (kịch bản tự viết, timeout từng bước): QT · GVCN (1440 + 375) · Head mở việc con / việc chính; hồ sơ HV phần Meeting có `phoiHopId`, bấm mở panel Meeting (kiểm tay ở trình duyệt). Seed không có việc TVV Meeting đang mở → TVV không bấm thử được (đường đã là `PanelBaoPhTvv` sẵn có). GVCN cũ: phép kiểm máy chủ (PR N83 #2597).

Tốc độ + compute: panel việc con không đổi request; `/my-work` nhẹ hơn (bỏ `phoiHop` mỗi việc con). Không đổi giao diện panel việc con (ảnh trước = sau).
