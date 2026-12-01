# Khớp / khác · PR vh3-thi-that — N126 ⑫ Thi thật (+ N128 PTA chốt: Bước tiếp lưu thời gian thi tiếp + môn đăng ký)

Session `ra-van-hanh-3` (Opus 5.5 · high), 02/12/2026. Mockup `thiet-ke/v30` d20. Bảng lệch `van-hanh.md` #35 #37 #41 #42 #43 #44, L10. Xếp trên #2548.

## 1. Truy vết khung → thành phần → ảnh

| Khung | Thành phần | Kết quả |
|---|---|---|
| d20 dòng trái: "28/11/2026" (chờ KQ) · "22/11/2026 · Overall 6.5" (chờ bước tiếp) | `DanhSachViec.chiTiet` (thi_that / buoc_tiep): bỏ tên việc lặp ("Cập nhật kết quả thi thật", "Chọn bước tiếp"), bỏ "Đã thi · chờ KQ" (`chuTvv`), "OVR" → "Overall" | KHỚP ("05/09/2026" giữ chữ "thi" như dòng phụ panel) |
| d20 Bước tiếp: một hàng ba đoạn, không gì chen | `PanelSauThi`: bỏ chip "hạn …" cạnh hàng (hạn ở khối đầu, sửa hạn theo N119) | KHỚP |
| d20 điểm gõ thẳng | ô điểm đã lưu bấm là sửa (N97) — bỏ nút "Sửa điểm" | KHỚP |
| d20 chân "Không thi · Lưu" | bỏ "Bước tiếp chưa chốt" + "Đóng"; chân: Lưu (+ "Lưu · việc tiếp ›" khi còn việc) / Không thi khi chưa có điểm | KHỚP |
| d20 dải căn cứ Target · Ngày thi | bỏ "lưu {ngày}" | KHỚP |
| ⑫ MỌI hướng chọn thời gian thi tiếp + kỹ năng học (chưa có mockup — thêm ô theo mẫu sẵn có, plan 1.3b) | Học tiếp: ô "Thi tiếp" (`ONgay` ngày-hoặc-tháng, N121) + "Kỹ năng học" (`NutMon`); Lộ trình mới: bước 5 "Thi tiếp" (bước Môn học có sẵn) | MỚI |
| Hộp "Khi lưu, web sẽ" trong Học tiếp | vào ⓘ ("Bỏ chú thích") | KHỚP |
| Kết thúc / Tạm dừng | không hỏi thi tiếp (L10) | KHỚP |

## 2. Thao tác trước → sau

| Thao tác | Trước | Sau |
|---|---|---|
| Sửa điểm đã lưu | nút "Sửa điểm" | bấm vào ô điểm |
| Gia hạn Bước tiếp | bấm chip "hạn" cạnh hàng | sửa Hạn ở khối đầu (N119, khung chung) |
| Đặt lần thi sau khi Học tiếp / Lộ trình mới | sang Lịch thi sau đó | ngay trong panel (ô Thi tiếp) |
| Đổi môn khi Học tiếp | Sửa thông tin ở hồ sơ | ngay trong panel (Kỹ năng học) |
| Hoàn tác Học tiếp | trả KQ, Target | trả cả lịch thi + môn do lần chọn đặt |

## 3. Máy chủ → PTA `/code-review high`

`server/src/loTrinh/buocTiep.ts`:
- `thiTiep` (`docThiTiep`: `YYYY-MM-DD` ≥ hôm nay HOẶC `YYYY-MM` ≥ tháng này; sai → 400) — kiểm TRƯỚC giao dịch, vào `thamSo` (bấm đúp không làm lại).
- Học tiếp: `updateCycle(examDate)` cùng đường Lịch thi (ngày → exam_date + tháng; tháng → exam_month); chụp nhóm lịch thi vào `ghi.lichThiDat` → Hoàn tác KHÔNG coi lịch này là "dữ liệu lần thi sau" (`nhomLanSau(c, lichDat)`), trả nguyên lịch cũ. Kỹ năng học: `apMonDangKy` (cùng hàm Sửa thông tin), `ghi.monCu` → Hoàn tác trả.
- Lộ trình mới: ngay → lộ trình mới nhất của HV nhận lịch; lớp khác (lệnh) → `ngayThi` của lệnh; hẹn → `ghi.thiTiep`, `batDauHenDenHan` đặt khi bắt đầu.
- `trangThaiBuocTiep` thêm `monDangKy` (đã có trong dòng đọc — 0 câu).
Test: `prSvLoTrinh` VH3-⑫ (tháng / ngày / 400 / Hoàn tác trả lịch + môn).

**Tốc độ + compute:** không thêm request. Học tiếp có Thi tiếp: +1 `updateCycle` + 1 câu chụp lịch (chỉ khi người dùng điền); kỹ năng học chỉ khi đổi.

## 4. Kiểm (N126)
① Intent: TVV chốt lần thi sau ngay lúc chọn Học tiếp / Lộ trình mới (không sang Lịch thi); một ô nhận cả ngày lẫn tháng. impeccable layout / polish theo d20.
② critique ≈ 31/40, không P0 — đã sửa P1 (chấm radio ẩn lộ ra khi hàng Bước tiếp khoá; ô Thi tiếp cắt chữ gợi ý → 300 px), P2 (dòng trái ngày trần như d20; ô điểm vào chế độ sửa bằng bấm / Enter, không khi Tab qua; bỏ lớp CSS thừa). Còn: khối Học tiếp 4 ô dọc hơi cao; "Khi lưu, web sẽ" của Lộ trình mới vẫn là hộp (nội dung máy chủ xem trước) — ghi [XM]. `impeccable detect`: sạch.
③ Playwright tự viết (`bam-thithat.mjs`, scratchpad) — 13/13 ĐẠT: TVV (dòng trái, chân gọn, Học tiếp có Thi tiếp + Kỹ năng học, ⓘ, lưu ghi lịch 03/2027 + bỏ S, Hoàn tác trả nguyên) · Quản trị (dòng chờ KQ "05/09/2026", ô Ngày thi điền sẵn, chân Không thi · Lưu; Lộ trình mới có bước Thi tiếp) · Head Monbay (không thấy việc Thi thật chi nhánh khác — seed không có Thi thật ở Monbay).
④ Ảnh: `docs/anh/vh3-thi-that/`.
