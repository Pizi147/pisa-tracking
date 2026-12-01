# CV-3a · Thân Case một mạch — khớp / khác mockup v30

Mockup: `thiet-ke/v30/cong-viec.html` (d4 · d4a–d4d · d5 · d5a–d5c · d6). Kế hoạch: `docs/superpowers/plans/2026-12-01-cong-viec-v30.md` mục 6.
Luật: N106 (Case một mạch) · N8 · N35 · N37 · N54 · N90. CV-3 tách hai PR: **3a** thân Case (dùng chung panel Case + cột Case hồ sơ HV) · **3b** khung lô (HV trái + thân Case phải, tab kỹ năng, Ghi nhanh).
Ảnh cặp (không commit): scratchpad session `cv3/a/`.

## 1. Truy vết khung → thành phần

| Khung mockup | Thành phần web | Làm | KHỚP |
|---|---|---|---|
| Khối đầu Phụ trách · Theo dõi / Hạn (d4, d5) | `ThanCase` prop `dauKhoi` (dùng lại `.kgv` của khối giao việc N113) · `NganCase` truyền hạn | THÊM: Phụ trách + Hạn lên khối đầu; hạn bỏ khỏi đầu panel (không lặp) | ✓ (Theo dõi — XM-1) |
| Thanh chặng ① Case → ② Phương án · n → ③ Kết luận, vòng số / ✓ / nét đứt, đường nối dọc | `.cs-mach` + `.muc.buoc[data-tt]` (CSS counter) | THÊM | ✓ |
| Đầu chặng Case: "Case · {người} · {ngày}" / "chờ mô tả" | `muc-phu` | THÊM | ✓ |
| Dải Điểm · Kỳ vọng · Thiếu · MT trước | `diemCase()` (milestones sẵn có, 0 request) + `.cs-diem`, link lượt giữ | SỬA (thay dòng "Điểm" chữ) | ✓ |
| Ô Nguyên nhân (một hàng, khung) | `.cs-hop` + `NguyenNhan` (sửa tại chỗ giữ) | SỬA | ✓ |
| Nhóm nguyên nhân * (chip) + Mô tả * 0/500 khi chờ mô tả | `NguyenNhan` / `MoTaCase` / `XacNhanCasePanel` sẵn có, trong khung chặng | GIỮ (chỉ khung) | ✓ |
| Mô tả: nhãn trên, chữ trong khung | `.cs-nhan` + `.cs-mo-ta` (ô gõ / ô trống không lồng khung) | SỬA | ✓ |
| Thẻ PA: tên + dòng phụ một hàng, trạng thái chữ mờ bên phải | `.cs-mach .pa-bam` · `.tt-pa` | SỬA (CSS) | ✓ |
| Tiến triển * — MỘT hộp chọn 5 mức | `GhiKetQuaPanel` → `.hop-chon` / `.hop-chon-o` (aria-pressed) | SỬA: bỏ chip tròn + ký hiệu ✓ ↗ – ↓ ? | ✓ |
| Kỳ đã ghi (Kỳ 1 · ngày · mức · nhận xét) trên form kỳ tới | `KetQuaDaGhi` / lịch sử thẻ sẵn có | GIỮ | ~ (dáng bảng ba cột của mockup chưa làm — để 3b cùng thẻ PA lô) |
| Kết luận | khối Kết luận sẵn có, vòng ③ | SỬA (khung chặng) | ✓ |
| Lô HV trái · tab kỹ năng · chân "còn n / n HV" · Xác nhận cả n HV · Ghi nhanh | — | **CV-3b** | — |

## 2. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | Phụ trách: dòng đầu chặng Case (bấm đổi người) | Khối đầu thân panel (bấm đổi người — cùng `PhuTrach`); cột hồ sơ HV vẫn dòng trong chặng | Không |
| 2 | Hạn: chip ở đầu panel | Khối đầu thân (cùng chip / nhãn Tạm dừng) | Không |
| 3 | Điểm: một dòng chữ "MT2 · R ✗ 5.5 · kỳ vọng 6.5" + link lượt | Dải Điểm · Kỳ vọng · Thiếu · MT trước + link lượt | Không |
| 4 | Tiến triển: 5 chip tròn có ký hiệu | Một hộp chọn 5 mức (chữ, mức chọn viền nhấn + chữ đậm + `aria-pressed`) | Bỏ ký hiệu ✓ ↗ – ↓ ? (mockup v30 không có; chữ đủ nghĩa) |
| 5 | Sửa nguyên nhân · mô tả · PA · kết quả · Hoàn thành / Mở lại / Xoá Case · Bằng chứng · Lịch sử | Giữ nguyên (cùng thành phần) | Không |

## 3. [XM] — hỏi PTA Plan

- **XM-1** "Theo dõi" ở khối đầu Case (mockup d4 / d5): máy chủ chưa có người theo dõi cho Case (`viec_theo_doi` không có loai Case) → chưa vẽ. Cần PR máy chủ nhỏ (như SOS chính #2432) nếu giữ.

## 4. Tốc độ + compute

Không thêm request: dải điểm đọc `milestones` đã có trong `GET /cases/:id`; khối đầu dùng dữ liệu Case sẵn có. CSS thuần cho thanh chặng.

---

# CV-3b · Khung lô Case — khớp / khác mockup v30 (d4 · d4b · d5c · f10)

## 1. Truy vết khung → thành phần

| Khung mockup | Thành phần web | Làm | KHỚP |
|---|---|---|---|
| Tiêu đề theo tên VIỆC "Mô tả Case · {HV}" / "Kết quả PA · n HV", tên Case xuống dòng phụ (PTA rà #2439) | `NganCase` (`viec` → tên việc) · `CaseLo` | SỬA | ✓ |
| Đường nối ①②③ rõ | `.cs-buoc::after` `--line-strong` | SỬA | ✓ |
| Khối đầu Phụ trách · Hạn của việc | `CaseLo` (`.kgv`) | THÊM | ✓ (Theo dõi: PR máy chủ chung của PTA) |
| Danh sách "HV · n" trái, HV đang chọn vạch nhấn trái, ✓ HV đã lưu | `CaseLo` `.cs-lo-ds` (dính đầu khi cuộn) | THÊM | ✓ |
| Tab kỹ năng "Reading · Mô tả Case" khi một HV có ≥ 2 Case trong nhóm | `.cs-lo-tab` (tên kỹ năng đủ + loại việc của từng Case) | THÊM | ✓ |
| Thân Case của HV đang chọn | `NganCase` nhúng (`KhungTrongCot`, `anPhuTrach`) — mỗi HV mở đúng phần theo loại việc của chính nó (Mô tả · Thêm PA · Xác nhận / Chọn PA · Kết quả · Mini Test) | DÙNG LẠI | ✓ |
| Chân "còn n / N HV" · "HV tiếp ›" | `CaseLo` | THÊM | ✓ |
| "Xác nhận cả · n HV" (d4b) | mở form lô sẵn có `XacNhanPaLo` ngay trong thân (chung + riêng từng HV, lỗi từng HV + Thử lại, Hoàn tác) — bỏ HV "Chọn PA" (làm ở thân từng HV) | DÙNG LẠI | ✓ |
| Tick HV → "Ghi nhanh HV đã chọn" (d5c) | `GhiNhanh`: một Tiến triển (hộp chọn) + một nhận xét chung 8–200 → lưu lần lượt `POST /interventions/:id/result` (Giữ nguyên) | THÊM (thay `LuoiKetQuaPa`) | ✓ |
| Lô lỗi một phần (f10) | `XacNhanPaLo` (sẵn có) · `GhiNhanh` (HV lỗi viền đỏ + lý do, nút "Thử lại · n HV", HV đã lưu ✓ bên trái) | ✓ | ✓ |
| Nút "Lưu mô tả · HV tiếp ›" trong chặng Case (d4) | Mô tả tự lưu (OGoTuLuu — giữ luật lưu cũ) + "HV tiếp ›" ở chân | KHÁC (vị trí nút) | ~ |

## 2. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | Mô tả Case nhiều HV: dòng "n HV ˅" bung, mở từng HV một panel | Bấm dòng → khung lô, chọn HV bên trái | Không |
| 2 | Phương án nhiều HV: chỉ mở được khi mọi HV cùng "Xác nhận PA" (không Chọn PA) | Khung lô mở cả dòng (Thêm PA · Xác nhận PA · Chọn PA cùng mục N106); "Xác nhận cả n HV" cho HV Xác nhận PA | Không (thêm lối) |
| 3 | Kết quả PA nhiều HV: lưới mỗi dòng một PA (Tiến triển + nhận xét riêng từng dòng, Lưu nháp lưới, PA Tutor a / b ngay trong lưới) | Khung lô: từng HV ghi đầy đủ ở thân Case; nhanh = tick HV → một Tiến triển + một nhận xét chung | **Bỏ nhập riêng từng dòng trong lưới + Tutor trong lưới** (N106 PTA chốt: lưới thay bằng danh sách HV + thân Case, giữ đường nhanh "áp cùng Tiến triển"); PA Tutor / Mini Test ghi ở thân Case |
| 4 | Xác nhận PA lô: chung + riêng + Hoàn tác | Giữ nguyên (cùng thành phần, trong khung lô) | Không |

## 3. Tốc độ + compute

Mở khung lô: 1 `GET /cases/:id` cho HV đang chọn (như mở panel một HV) — không đọc trước mọi HV. Ghi nhanh: 1 `GET /interventions/luoi-ket-qua?ids=` (một câu, như lưới cũ) + mỗi PA một `POST …/result` (như lưới cũ). Không đường máy chủ mới.
