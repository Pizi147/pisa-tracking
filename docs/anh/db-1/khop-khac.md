# ĐB-1 · Đồng bộ ngoài Công việc — hồ sơ HV

Kiểm kê: `docs/superpowers/plans/2026-12-02-dong-bo-ngoai-cong-viec.md` (#1 thanh việc, #2 cột Case, #4 tab Ý thức, #5 Trả lại, #9 lối hồ sơ HV).
N115: GIỮ khung trang hồ sơ HV; chỉ đổi phần LÀM việc — "bấm bước → panel 60 %" (N101), cùng cách ĐB-2 (#2440).
**Chủ SP 02/12 (qua PTA):** "những chỗ ở hồ sơ HV thì cũng cần giữ như cũ ở trang học thuật và k bị thiên về công việc quá mức" → panel 60 % CHỈ cho việc mở từ
"Việc cần làm" và tab Ý thức; tab Học thuật giữ khung cũ (Case mở ngay dưới dòng, thân Case dùng chung); không đổi phần hiện vi phạm / tệp (chờ mockup v31).
Ảnh (không commit): scratchpad session `cv4/` — `db1-hshv-{case,xuly,vipham}-{1440,1280,375}.png`.

## 1. Soi từng lối làm việc ở hồ sơ HV

| Lối | Thành phần | Thân panel | Làm |
|---|---|---|---|
| Thanh "Việc cần làm" (Xác nhận xử lý, Thêm PA, Nhập điểm…) | `ThanhViec` → `PanelViec` | đúng v30 (CV-2…CV-6) | **SỬA** bề rộng → 60vw (≥ 1024) |
| Case mở từ Hành trình / Chờ duyệt (Thêm PA) / `?case=` | `NganCase` | thân Case một mạch ① → ② → ③ (CV-3b) | GIỮ bề rộng cũ (chủ SP 02/12) |
| Cột Case & phương án (Case mở trong cột, `KhungTrongCot`) | `CotCaseHv` → `ThanCase` | thân Case dùng chung (CV-3b) — đã khớp | GIỮ (trong cột, không panel) |
| Tab Ý thức & Phối hợp → Xử lý · Khai bậc · Thực hiện · Xem xử lý · Ghi / Sửa vi phạm · Báo tình hình | `StudentYThucSection` / `PhoiHopHocVien` → `usePanelYThuc` | đúng v30 (CV-6); Ghi vi phạm: đầu "Vi phạm / Nhắc nhở · HV" + chân Đóng · Lưu vi phạm như panel Xử lý (mockup không vẽ — nút, không là việc) | **SỬA** 60vw; khung tab GIỮ (N115) |
| Trả lại vi phạm (`ChiTietViPham`) | `KhoiTraLai` | CÙNG khối với Công việc (`PanelBaoPhTvv`) | GIỮ (đã một hàm) |
| Bàn giao (đọc phiếu `?ban-giao=`) · Bước tiếp (`?buoc-tiep=`) | `BanGiaoPanel` · `PanelBuocTiep` | CV-5 | GIỮ bề rộng cũ (chủ SP 02/12) |
| Lịch MT (`?mo=lo-trinh`) | `StudentPlanPanel` | — | GIỮ (N108 ⑧: giữ đúng panel đang có) |
| Báo Case nhanh · Gia hạn · Tổng kết | hộp / panel riêng (không phải việc) | — | GIỮ |

Cách làm: `PanelViec60` (context của ĐB-2, `ui/KhungPanel.tsx`) — `StudentDetailPage` bọc đúng vùng mở panel việc; < 1024 như cũ (640–1023 720 px, < 640 trọn màn).
Sửa kèm: chú thích "SO-720: không nền mờ…" ĐB-2 gắn nhầm sang dòng `rong60` → trả về dòng `la720` (panel 60 % vẫn là panel nổi có nền mờ, như ĐB-2 đã duyệt).

## 2. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | Panel việc mở từ "Việc cần làm" / tab Ý thức ở hồ sơ HV 720 px | 60 % bề ngang (≥ 1024) như Công việc và hồ sơ lớp | Không |
| 1b | Case từ tab Học thuật (trong cột) / Hành trình / `?case=`, Bàn giao, Bước tiếp, Lịch MT | Giữ nguyên | Không |
| 2 | Mọi thao tác hồ sơ HV (tab, cột Case, Tiến độ, ⋯, + Task) | Giữ (khung trang N115) | Không |

## 3. Bấm thử (GVCN Trần Ngọc Hà · HV Phạm Bảo Ngọc)
- Việc cần làm → Thêm PA → panel Case 864 px (1440) · 768 px (1280) · trọn màn (375).
- Xác nhận xử lý → panel Xử lý 864 · 768 · 375.
- Tab Ý thức → "+ Vi phạm / Nhắc nhở" → 864 · 768 · 375.
- Cột Case & phương án: thân Case một mạch trong cột — như CV-3b.

## 4. Tốc độ + compute
0 request mới (chỉ context). `/my-work` không đổi.
