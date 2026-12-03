# Góp ý GV 03/12 — C · Form Xác nhận PA / Kết quả PA gọn · khớp / khác

Mockup tham chiếu: `thiet-ke/v33/gop-y-gv.html` (#2626, chủ SP duyệt 03/12) + `thiet-ke/v33/gop-y-gv-ghi-chu.md`. Quyết định PTA: XM-1 (câu mẫu để nguyên vẫn lưu) · XM-2 (Quyết định chọn sẵn Giữ nguyên).
Phần **E** (khối Case & PA trong việc chính SOS, dòng "SOS n · Phối hợp" đầu panel Case, tab kỹ năng trong panel) KHÔNG thuộc PR này — mockup c1 / c2 vẽ kèm nên ảnh cặp sẽ lệch ở các khối đó.

## Khung → thành phần → kết quả

| Khung mockup | Thành phần | Kết quả |
|---|---|---|
| c1: Nội dung có câu mẫu theo loại PA, nhãn "mẫu · sửa được" | `mauNoiDungPa` (shared/domain/paDongBo.ts) · `XacNhanPaPanel` điền sẵn · `FormPa` `phuNoiDung` (chữ mờ cạnh nhãn) | KHỚP (Tutor / Tự học / Tăng cường; loại khác trống — như critique v33 P1) |
| c1: Bắt đầu = hôm nay, một hàng | sẵn có (`homNay`) · `FormPa` nhánh `gon` đặt Bắt đầu riêng một hàng | KHỚP |
| c1 / c1f / c1g: "Thêm chi tiết" gập Người dạy / Số buổi | `FormPa` `<details className="them-ct">` khi Xác nhận PA / Thêm PA — khung viền + › như "Đánh giá tutor" (sau ảnh cặp 03/12) | KHỚP (Tutor quy chế không có — XM-3) |
| c1: Case gập một dòng "kỹ năng −thiếu · nguyên nhân · Xem Case ▾", bung tại chỗ | `ThanCase` `viecXn` → `caseGon` (data-case-gap), nút Xem Case / Thu gọn | KHỚP — chip SOS trước tóm tắt: GIỮ chip SOS ở đầu panel (đã có), không lặp (P3 critique v33) |
| c1e: ⋯ = Ghi kết quả… · Đề xuất PA khác… · Không cần theo dõi… · Đề nghị Head xoá Case… | `MenuPaDau` context: form báo mục → `NganCase` gộp vào ⋯ đầu panel (cùng mục Xoá Case sẵn có); panel lô không ⋯ đầu → ⋯ dưới form | KHỚP |
| c1: Kết luận ③ chỉ tiêu đề + "sau kết quả PA" | `ThanCase` nhánh `formXacNhanMo && lyNgan` | KHỚP |
| c1f: lô — Nội dung chung điền mẫu, "Xác nhận cả n HV" | `XacNhanPaLo` mẫu khi cả lô cùng loại PA (nút lô sẵn có) | KHỚP |
| c1g: Thêm PA — chip Loại, mẫu đổi theo loại khi chưa sửa | `ThemPaPanel kyNang` → `useThemPa` mẫu ban đầu · `FormPa kyNangMau` đổi mẫu khi đổi Loại | KHỚP |
| c2 / c1g: Case gập ở Kết quả PA và Thêm PA | cùng `viecXn` (thêm `ghi-ket-qua`, `them-pa` — sau ảnh cặp 03/12) | KHỚP |
| c2 / c2b: "Đánh giá tutor · tuỳ chọn" gập (Cả 3 Có · 3 câu · sao · nhận xét) | `BuoiTutorO` `BaNut` → một `<details>` (mở sẵn khi đã có đánh giá) | KHỚP |
| c2: Quyết định chọn sẵn Giữ nguyên | sẵn có (`CapNhatTuan` `decision` mặc định `keep`) | KHỚP (XM-2) |
| c2: Buổi đã học "a / b dự kiến", Tutor từ kỳ trước, + Tutor khác | sẵn có (TU2–TU5) | GIỮ |
| c3: mục Phương án — dòng mở đầu "Xác nhận PA" / "Thêm PA" / "Chọn PA" (đậm) | `DanhSachViec` `OChiTiet` `.cv-viec` | KHỚP |
| c2d: Bổ trợ miễn phí lần cuối (Mini Test %, tick tự bật ≥ 70 %) | xem `khop-khac-c2d-bo-tro.md` | PR riêng (c2d) |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Xác nhận PA Tutor (1 HV) | gõ Nội dung + chọn ngày + bấm | 1 bấm (mẫu + hôm nay) |
| Xác nhận PA lô cùng loại | gõ Nội dung chung + bấm | 1 bấm |
| Ghi kết quả… · Đề xuất PA khác… · Không cần theo dõi… | link / nút dưới form | ⋯ đầu panel (panel lô: ⋯ dưới form) — giữ đủ |
| Người dạy / Số buổi khi Xác nhận / Thêm PA | luôn hiện | "Thêm chi tiết" (một bấm mở) — giữ đủ |
| Xem Case khi Xác nhận PA / Kết quả PA | Case bày đủ | gập một dòng, "Xem Case ▾" bung tại chỗ — giữ đủ (sửa Mô tả, Nguyên nhân trong phần bung) |
| Đánh giá tutor (3 câu, sao, nhận xét) | 3 câu luôn mở, sao gập | cả khối gập, một bấm mở — giữ đủ |
| Hoàn thành Case khi đang Xác nhận PA | nút mờ + lý do | không vẽ (chưa bấm được) — có lại sau Kết quả PA |
Không mất thao tác nào.

## [XM] / để sau
- c2d (Bổ trợ miễn phí lần cuối gọn): PR riêng — `khop-khac-c2d-bo-tro.md`.
- Ảnh cặp mockup v33 | web (dev server, GVCN, 03/12): c1 (lô 4 HV — web Xác nhận PA ở Công việc luôn là lô, nên c1 và c1f cùng một ảnh), c1g, c2, c3 1440 tối, g1 375 tối. Cổng: 18 / 19 dòng truy vết KHỚP (≈ 95 %). KHÁC còn lại: 375 lô — ⋯ thao tác phụ nằm dưới form (panel lô không có ⋯ đầu, đã ghi c1e). Sửa sau ảnh: Case gập cả Thêm PA, khung "Thêm chi tiết", nhãn "mẫu · sửa được" không ngắt dòng (375).
