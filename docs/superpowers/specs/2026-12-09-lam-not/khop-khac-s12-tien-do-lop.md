# S12 · Tiến độ trên lớp ở hồ sơ Lớp + hồ sơ HV — khớp / khác

Nguồn: mockup `thiet-ke/v37/tien-do-lop.html` (K1–K7, chủ SP "Duyệt" 09/12) + `thiet-ke/v37/tien-do-lop-ghi-chu.md` · plan.md "Chủ SP 09/12 đêm — Tiến độ trên lớp".
Việc KHÔNG bắt buộc (chủ SP 09/12): không việc / nhắc / chuông, không đếm "chưa ghi", ô trống "–".

## Truy vết khung → thành phần → ảnh

| Khung | Thành phần mockup | Web | Ảnh cặp | KHỚP / KHÁC |
|---|---|---|---|---|
| K1 | Cách xem thứ tư "Tiến độ trên lớp" (sau Kết quả đầu ra, trước Thông tin lớp) | `TabHocVienLop` `CHE_DO_NHAN` + `TienDoLop.tsx`; URL `?che-do=tien-do&tuan=` | k1-1440 | KHỚP |
| K1 | ‹ tuần › + ô tuần có lịch | `ONgay kieu="tuan"`; › tắt ở tuần này | k1-1440 | KHỚP |
| K1 | Hàng "Cả lớp" (nền surface-2, chữ + người ghi) | `OLopTaiCho` (bảng `tien_do_lop`) | k1-1440 | KHỚP |
| K1 | Ô em: chip bài · điểm + nhận xét, trống "–" | `KetQuaBai` + `ChuDich` (dùng chung với hồ sơ HV) | k1-1440 | KHỚP |
| K1 | Tên em → hồ sơ HV | `duongHoSoHocVien` + `state.ds` (Trước / Sau) | — | KHỚP |
| K2 | Hộp "Ghi bài cả lớp": Kỹ năng · Tiếp bài đã có · Tên bài · Kết quả + thang · "Bắt đầu ghi điểm" | `HopChonBai` trong `HopNeo` | k2-1440 | KHỚP |
| K3 | Dải ghi: bài · thang · tuần · Sửa bài · "n HV đã ghi" · ✓ Đã lưu · Hoàn tác · Xong | `DaiGhi` | k3-1440 | KHÁC chữ: "em" → "HV" (luật N89, phép kiểm `kiem-chu-em`) |
| K3 | Ô điểm /thang + nhận xét, Enter xuống em sau, rời ô = lưu | `ONhap` (POST / PUT / DELETE `bai-tren-lop` từng ô) | k3-1440 | KHỚP |
| K3 | Xong khi còn ô lỗi: "1 ô chưa lưu (tên) · Thử lại / Bỏ ô đó" | `DaiGhi` | — | KHỚP |
| K4 | Ô lớp sửa tại chỗ: Đang lưu / ✓ Đã lưu · Hoàn tác / lỗi giữ chữ + Thử lại | `OLopTaiCho` (`PUT /classes/:id/tien-do`) | k4-1440 | KHỚP |
| K4 | Hộp nhỏ ô em (ẩn Kỹ năng + Tuần), Xoá · Đóng · Lưu | `FormTienDo` thêm `gon` | k4-1440 | KHỚP |
| K5 | Tuần rỗng: ô "–", link "Xem W2 DEC" (tuần gần nhất có ghi) | `ganNhat` | k5-1280 | KHỚP |
| K5 ② | Lớp chưa có HV | `Bang` `rong` "Lớp chưa có học viên" | — | KHỚP |
| K6 | Chỉ đọc (GV khác cột, TVV, CX) | `cot[].ghiDuoc` / `bai.sua` từ máy chủ `cotCua` | k6-1440 | KHỚP |
| K7 | Hồ sơ HV: dòng "Cả lớp ›" (chỉ đọc) xen theo tuần + link "Cả lớp ›" đầu khối | `TienDoTrenLop` + `lopGhi[]` của `GET /students/:id/bai-tren-lop` | k7-1440 | KHỚP |
| BỎ | — | không bỏ thao tác nào | — | — |
| GIỮ | Góp ý tuần cũ chỉ đọc ở hồ sơ HV; không hiện ở hồ sơ lớp (ghi chú v37 mục 2.6) | không đổi | — | KHỚP |

Khác nhỏ (có lý do):
- Bỏ câu gợi ý tĩnh dưới ô lớp đang sửa (luật bỏ chú thích 07/11) — trạng thái Đang lưu / Đã lưu / lỗi vẫn hiện.
- 375: mockup không vẽ (chủ SP 09/12 không cần) — `Bang` tự ra thẻ như mọi bảng.
- Link "Cả lớp ›" đầu khối ở hồ sơ HV mở lớp hiện tại, tuần này (hồ sơ lớp không có tham số kỹ năng); dòng "Cả lớp ›" mở đúng lớp + tuần của dòng.

## Thao tác TRƯỚC → SAU

| Trước | Sau |
|---|---|
| Hồ sơ lớp › Học viên: Tổng hợp · Kết quả đầu ra · Thông tin lớp | + Tiến độ trên lớp (đọc: ai xem được lớp; Admin không) |
| Ghi bài trên lớp: từng HV ở hồ sơ HV | Giữ · + ghi cả lớp một lượt ở hồ sơ lớp · + bấm ô một HV ở hồ sơ lớp |
| — | Ô "Cả lớp" theo tuần × kỹ năng (ghi / sửa / xoá bằng xoá hết chữ · Hoàn tác) |
| Hồ sơ HV khối Tiến độ: bài + góp ý cũ | Giữ · + dòng "Cả lớp ›" chỉ đọc khi chọn một kỹ năng · + link "Cả lớp ›" |

Không mất thao tác.

## [XM] (làm theo mockup, chủ SP đã duyệt)
- [XM-1] Ghi cả lớp lưu từng ô (18 HV = 18 request) — không mất điểm khi lỗi giữa chừng; gom lô nếu cần ở PR sau.
- [XM-2] Dòng "Cả lớp" ở hồ sơ HV chỉ đọc, sửa ở hồ sơ lớp.

## ponytail:
- `TienDoLop.tsx`: HV có 2 bài cùng kỹ năng × tuần → ô liệt kê cả hai, bấm mở bài đầu (bài kia sửa ở hồ sơ HV).
- `TienDoLop.tsx`: lưu ở hộp ô HV → tải lại tuần (1 GET); ghi cả lớp + ô lớp vá tại chỗ, không tải lại.

## Tốc độ + compute
- Mở cách xem: 1 GET `/classes/:id/tien-do` (số câu đo: xem mô tả PR) + `/roster` đã có sẵn khi mở hồ sơ lớp (không gọi thêm).
- Ghi một ô lớp: 1 PUT, vá tại chỗ. Ghi cả lớp: 1 request / ô, vá tại chỗ, không tải lại bảng.
- Hồ sơ HV: `GET /students/:id/bai-tren-lop` +1 câu (`lopGhi`). Trần ở `tocDoDuong.ts`.

## Phép kiểm
`server/src/tests/prTienDoLop.tests.ts` (quyền theo cột, ghi / sửa / xoá, tuần tới bị chặn, audit, `lopGhi`, xoá lớp / tài khoản) · trần `tocDoDuong.ts` · bấm thử Playwright theo vai (GVCN, GV kỹ năng, QL, TVV chỉ đọc).
