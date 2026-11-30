# Kiểm kê — panel việc vẽ lại NGOÀI trang Công việc (đồng bộ theo v30)

Nguồn: chủ SP 02/12 đêm ("phần panel lặp ở trang khác phải đồng bộ — chỗ chỉ DÙNG LẠI thành phần đã duyệt thì code luôn, chỗ đổi cấu trúc trang thì chỉ đề xuất chờ sáng").
Kế hoạch gốc: `2026-12-01-cong-viec-v30.md` (mục 0 luật chung). Mockup: `thiet-ke/v30/cong-viec.html` (e1 · e2 = cùng khối Tuyến từ Công việc và hồ sơ HV).
Kiểm bằng: đọc import của từng panel trong `web/src/modules` (main `a85191e7f`, 02/12).

## 1. Kết luận ngắn
- Phần lớn panel ngoài Công việc **đã là cùng component** với panel Công việc → khi CV-2 / CV-3 / CV-4 / CV-6 sửa component đó, hồ sơ tự đổi theo. Việc của PR "đồng bộ (a)" là **soi + sửa chỗ vỡ** ở lối vào ngoài Công việc (ảnh cặp), không viết lại.
- Chỗ thật sự vẽ lại cùng nội dung bằng component khác: **Phối hợp SOS ở hồ sơ** (`BangPhoiHopHoSo`), **Tình hình học tập ở hồ sơ** (`HopTinhHinh` hộp nhỏ ↔ `PanelHoiTinhHinh`), **Phân công ở hồ sơ lớp** (`ThongTinLopPanel` ↔ `PanelPhanCongMon`), **đầu panel** khi panel mở từ hồ sơ (không có `DauViecCongViec` → thiếu khối Trạng thái · Phụ trách · Hạn · Khẩn · Theo dõi).

## 2. Bảng kiểm kê

Cột "PR v30" = PR Công việc sửa component đó. (a) = chỉ dùng lại thành phần v30 — code luôn sau PR v30 tương ứng. (b) = đổi cấu trúc trang — đề xuất, chờ chủ SP.

| # | Trang · chỗ | Component đang dùng | Cùng component với Công việc? | PR v30 | Loại | Việc cần làm |
|---|---|---|---|---|---|---|
| 1 | Hồ sơ lớp · thanh Việc cần làm (`ThanhViecLop`) · hồ sơ HV thanh việc (`StudentDetailPage` → `PanelViec`) · Học viên & Lớp (`PanelMotEm`, `StudentsPage`) · Hỗ trợ HV | `PanelViec` (qua `PanelViecLuoi`) | Có — đúng một hàm | CV-2…CV-6 | (a) | Không code riêng; chụp ảnh cặp từ lối vào hồ sơ sau mỗi PR v30 (panel 60 % trong trang hồ sơ có vừa không). |
| 2 | Case: hồ sơ HV cột Case (`CotCaseHv`), hồ sơ lớp tab Học viên chế độ Case (`BangHoSoLop`), Bảng điểm lớp thường (`BangDiemLopThuong`), hồ sơ GV, Mock / Lượt thường (`CaseLuotKn`), `/hoc-thuat/case/:id`, Chờ duyệt (`HopChoDuyet` Thêm PA) | `NganCase` / `ThanCase` (`CasePanel`), `NganCaseLuoi` | Có | CV-3 | (a) | Thân Case một mạch ① → ② → ③ tự có. PR đồng bộ: soi 7 lối vào, sửa chỗ `KhungPanel` mở trong cột (`KhungTrongCot`, `anDau`) nếu khoảng cách / đầu lệch mockup. |
| 3 | Lưới điểm: hồ sơ lớp (`DauTrangLop`, `ClassOverviewPage`), Test › Lịch Test (`LichTestTab`, `LuoiNhung`), Điểm theo lớp (`DiemTheoLop`), GV chấm quá hạn (`PanelGvTre`), ⋯ dòng HV "Nhập điểm lớp" (`thaoTacDongHocVien` → `PanelNhapDiemLop`) | `LuoiChamLop`, `PanelNhapDiemLop` | Có | CV-4 | (a) | Ghi đè / Giữ, HV thiếu lên trước, gập "Đã có điểm · n HV" tự có. Soi Lịch Test (lưới nhúng hẹp) + ⋯ dòng HV. Giữ hộp nhập điểm (XM-15). |
| 4 | Ý thức: hồ sơ lớp tab Ý thức (`ClassYThucCard`), hồ sơ HV tab Ý thức (`StudentYThucSection`) — Xử lý, Khai bậc, Thực hiện xử lý, Xem xử lý, Ghi / Sửa vi phạm, lô lớp | `usePanelYThuc` → `XacNhanXuLyPanel`, `KhaiBacPanel`, `DaThucHienPanel`, `XemXuLyPanel`, `RecordViolationPanel`; lô `LoYThucPanel`, `KhaiBacLoPanel` | Có (trừ Ghi / Sửa vi phạm, Xem xử lý: chỉ ở hồ sơ) | CV-6 | (a) | Panel Xử lý / Thực hiện / Khai bậc tự đổi. Thêm: Ghi / Sửa vi phạm + Xem xử lý dùng cùng đầu panel + chân lưu v30 (không đổi trường). |
| 5 | Vi phạm bị trả lại ở hồ sơ (`ChiTietViPham` → `KhoiTraLai`) | `TraLai.tsx` (khối) | Một phần — Công việc dùng `PanelTraLai` bọc cùng khối | CV-6 | (a) | Đổi nhãn / nút theo v30 trong `TraLai.tsx` một chỗ. |
| 6 | Khối Tuyến: `BanGiaoPanel` (hồ sơ lớp), Chờ duyệt `TheYeuCau`, hồ sơ HV dòng tuyến (`DongTuyenHs`), `BangPhoiHop`, `TinhHinh`, `DaThucHienPanel`, `XacNhanXuLyPanel` | `KhoiTuyen` (+ `KhoiViecChinh`, `MucViecCon`) | Có | CV-2 | (a) | N95 bấm bước bung tại chỗ, bấm tên mở việc có "‹" — một hàm; soi thẻ Chờ duyệt + `DongTuyenHs` sau CV-2. |
| 7 | Báo cáo PH: hồ sơ lớp tab Báo cáo PH (`TabBaoCaoPh` → `PanelVietBc`, `PanelDocBc`, `HopDatNhanh`) | `PanelVietBc` | Có — Công việc gọi `PanelVietBcViec` bọc `PanelVietBc` | CV-6 | (a) | 5 mức (N99), Đặt nhanh · Lưu · HV tiếp ›; `PanelDocBc` (chỉ đọc) theo cùng đầu panel. Bảng tab (danh sách HV × phần) giữ. |
| 8 | Bàn giao: hồ sơ lớp (`?viec=ban-giao`, `?ban-giao=` đọc lệnh, `BanGiaoGvPanel`) | `BanGiaoPanel`, `BanGiaoGvPanel` | Có | CV-5 | (a) | HV thiếu lên trước, lý do cạnh ô + "Tới ô" tự có; soi bản đọc lệnh (`docLenh`). |
| 9 | Lịch MT · Bước tiếp: hồ sơ HV (`StudentPlanPanel`, `PanelBuocTiep`), Các lộ trình, Tổng kết, Không thi, Quay lại học, Lộ trình mới | `StudentPlanPanel`, `PanelBuocTiep` | Có (Công việc: `PanelSauThi` bọc `PanelBuocTiep`) | CV-5 | (a) | Lịch MT giữ đúng panel đang có (N108 ⑧). KQ thi thật chỉ ở `PanelSauThi` — hồ sơ HV mở Thi thật qua `PanelViec` khi có việc. |
| 10 | Việc tay: Đang theo dõi (`TabTheoDoi`), Việc quản lý (`MgmtTasksPage`) | `NganViecVanHanh` | Có | CV-2 | (a) | Ba khối chữ + Hoàn thành bật / tắt tự có. |
| 11 | **Đầu panel khi mở từ hồ sơ** (mục 4, 7, 8, 9 mở thẳng, không qua `PanelViec`) | `KhungPanel` không có `DauViecCongViec` | Không — thiếu khối Trạng thái · Phụ trách · Hạn · Khẩn · Theo dõi | CV-2 | (b) | Đề xuất: panel mở từ hồ sơ mà ĐANG có việc mở → gọi `PanelViec` với việc đó (như thanh việc đã làm) để có đầu panel N113; không có việc → giữ đầu gọn (tên + ✕). Cần đường tìm việc theo (loại, id) — hỏi CV-M2. |
| 12 | **Phối hợp SOS ở hồ sơ HV** (`StudentYThucSection` → `BangPhoiHopHoSo`: khối lượt, dòng việc, form Xác nhận / TVV trong dòng) | `BangPhoiHopHoSo` (khác `BangPhoiHop` / `PanelViecChinhSos` của Công việc) | Không | CV-2 | (b)* | Mockup e2 (đã duyệt): mục "Phối hợp SOS" = MỘT dòng "SOS · {HV}" (chấm bước, "n bước đang làm · người", hạn) + khay `KhoiTuyen`; bấm dòng / bước mở CÙNG panel việc chính như Công việc. *Có mockup → code được sau CV-2, nhưng bỏ form trong dòng là đổi cấu trúc mục → hỏi PTA trước. |
| 13 | **Phối hợp ở hồ sơ lớp** (`ClassYThucCard` → `BangPhoiHopHoSo cot1="hocVien"`, lô Xác nhận) | `BangPhoiHopHoSo` + `LoXacNhan` | Không | CV-2 | (b) | Không có mockup. N91 bỏ lô Phối hợp SOS của lớp → đề xuất: mỗi HV một dòng "SOS · {HV}" như #12, bỏ lô. Chờ chủ SP. |
| 14 | **Tình hình học tập ở hồ sơ** (lớp + HV: `HopTinhHinh`, `TheTinhHinh`, `BuocTinhHinh`; ⋯ dòng HV; `NutTask`) | `HopTinhHinh` (hộp nhỏ neo) | Không — Công việc dùng `PanelHoiTinhHinh` | CV-2 | (b) | Hộp HỎI (TVV tạo) giữ hộp nhỏ (việc ngắn → hộp nhỏ). Ghi kết quả từ hồ sơ → mở `PanelHoiTinhHinh` (ba khối chữ + Hoàn thành) thay hộp. Đổi lối mở → chờ chủ SP. |
| 15 | **Phân công ở hồ sơ lớp** (`ThongTinLopPanel phan="phan-cong"`, `TeacherAssignPanel`) | khác `PanelPhanCongMon` / `PanelChonPhuTrach` | Không | CV-5 | GIỮ | N108 ⑧ + mục 13 ghi chú mockup: Phân công giữ đúng panel đang có. Không đồng bộ. |
| 16 | Admin chấm điểm (`HoTroHocVienTab` → `PanelLopAdmin`) | `PanelLopAdmin` | Không | CV-4 | (a) | XM-9: bỏ `PanelLopAdmin`, mở thẳng lưới (#3) — làm trong CV-4. |

## 3. Thứ tự PR "đồng bộ (a)" (mỗi PR một màn, sau PR v30 tương ứng merge)
1. **ĐB-1 Hồ sơ HV** — #1, #2 (cột Case), #4, #5, #9 (lối hồ sơ HV) sau CV-3 + CV-6.
2. **ĐB-2 Hồ sơ lớp** — #1, #2 (tab Học viên Case), #3, #4 (lớp + lô), #7, #8 sau CV-4 + CV-5 + CV-6.
3. **ĐB-3 Test › Lịch Test + Chờ duyệt** — #3 (`LuoiNhung`), #6 (`TheYeuCau`) sau CV-4.
Mỗi PR: ảnh cặp mockup v30 (thành phần) | web ở lối vào ngoài Công việc, 1440 / 1280 / 375 cả màn; bảng thao tác TRƯỚC → SAU; không đổi cấu trúc trang.

## 4. Đề xuất chờ chủ SP (b)
- #11 đầu panel N113 khi mở từ hồ sơ · #12 + #13 Phối hợp SOS ở hồ sơ thành dòng "SOS · {HV}" + Tuyến · #14 ghi kết quả Tình hình mở panel thay hộp.
- Mỗi mục: số bước người dùng không tăng (vẫn mở tại chỗ trên trang hồ sơ), không mất thao tác (Xác nhận / Bỏ / Mở lại chuyển vào panel việc chính + ⋯).
