# S11 · Trường riêng theo bước Tuyến SOS (web) — khớp / khác

Luật: chủ SP 07/12 — L14 (dòng tuyến chỉ hiện điều mới) · L18 (bấm ˅ thấy trường ngắn nhãn | giá trị). PTA 09/12: bước đầu tên "Máy báo SOS n" theo mockup c1; bước máy không tính vào "Xong a/b"; BỎ "Nguồn" (bước máy) và "Mô tả" (bước TVV).
Mockup: `thiet-ke/v35/cong-viec.html#mk=c1` (`v35-cong-viec.js` `tuyenSos9`, `gonCt`) · trường mở bước họp theo `thiet-ke/v30/v30-panel.js` `ndBuoc` (bước ghi kết quả họp chỉ giờ họp).
Code: máy chủ PR #2807 (`server/src/yThuc/tuyen.ts` trả `them` = Điểm · Thiếu · Lịch họp; bước máy) · web PR này (`web/src/modules/yThuc/KhoiTuyen.tsx` `truongThem`, `kieu.ts`). Nhánh web đã gộp #2804 (L14 · L18 · Tuyến gọn).

## Bảng truy vết khung → thành phần → ảnh

| Khung | Ý | Thành phần web | Ảnh | Kết luận |
|---|---|---|---|---|
| c1 | Bước đầu "Máy báo SOS 3", người "Máy", ngày máy báo | `KhoiTuyen` dòng bước máy: tên từ máy chủ, cột người "Máy" (375: dòng phụ "Máy · Overall 5.5") | sau-1440 · sau-375 | KHỚP |
| c1 | Cột giữa bước máy "Overall 4.5" | `chiTiet` = "Overall x" chỉ khi người xem được điểm (`kemCase`); BPXL không thấy | sau-1440 | KHỚP |
| c1 | ˅ bước máy: Điểm (Overall · kỳ vọng MT · Target) · Thiếu (kỹ năng −x) | `truongThem` → `.nd-than` | sau-1440 · sau-375 | KHỚP |
| c1 | ˅ bước máy: Nguồn "2 MT liền dưới kỳ vọng" | — | — | BỎ — PTA 09/12 đồng ý (máy chủ chưa giữ lý do lên SOS theo lượt; Điểm + Thiếu đã đủ) |
| c1 | ˅ bước TVV: Mô tả + Lịch họp | chỉ Lịch họp | sau-1440 | BỎ "Mô tả" — PTA 09/12 đồng ý (mô tả chung đã ở "Mô tả việc chính") |
| c1 | ˅ bước BPXL xếp lịch: Lịch họp "giờ · đổi {lúc} từ {giờ cũ}" | `lichHop` + lần dời gần nhất | sau-1440 · sau-375 | KHỚP |
| c1 | ˅ bước GĐCN ghi kết quả họp: chỉ giờ họp | bỏ "đổi …" ở bước `:ket_qua` | sau-1440 · sau-375 | KHỚP |
| c1 | Bước GVCN không có ˅ (không có gì mới) | sẵn có (#2804) | sau-1440 | KHỚP |
| c1 | Nội dung bước BPXL không lặp dòng "Họp …" | máy chủ bỏ dòng "**Họp …**" khi trùng ngày giờ Lịch họp | truoc-1440 ("Họp 2026-09-18 18:00") → sau-1440 | KHỚP |
| c1 | Đầu khối phải "3 bước đang làm" | GIỮ "Xong 1/4" (bước máy không tính) | sau-1440 | GIỮ — chủ SP 27/11 chốt "Xong a/b"; PTA 09/12 |
| c1 | Bước song song vẽ phẳng | GIỮ nhãn "Cùng lúc · 4 bước" | sau-1440 | GIỮ — có từ trước (truoc-1440), ngoài phạm vi |
| c1 | Không ⓘ cạnh "Xong a/b" (L15) | còn ⓘ | sau-1440 | [XM] để sau — có từ trước, PR L15 #2800 lo |
| c1 | Nhãn "Khẩn" ở bước TVV | — | — | Dữ liệu: lượt 152 không khẩn |

Ngày "đổi 09/12/2026" là giờ thật lúc dời lịch trên DB demo (ngày demo 14/09/2026): đặc điểm DB demo, không phải lỗi.

## Thao tác TRƯỚC → SAU

| Trước | Sau | Lý do |
|---|---|---|
| Tuyến SOS bắt đầu từ các bước người | Có bước đầu "Máy báo SOS n" (xong, không tính vào Xong a/b), ˅ ra Điểm · Thiếu | mockup c1, PTA 09/12 |
| ˅ bước BPXL: "Họp 2026-09-18 18:00" (ngày thô) | "Lịch họp · 18/09/2026 18:00 · đổi … từ …" | L14 + L18, xấu thì sửa |
| ˅ bước TVV / GĐCN: "Đang ở bước này · người · hạn" (lặp dòng) | "Lịch họp · giờ họp" | L14 (#2804) + trường riêng |

Không mất thao tác: ˅, bấm tên bước mở việc, "Xem n bước đã xong", + Việc con, Nhật ký giữ nguyên.

## Ảnh

Lượt SOS thật 152 (Ngô Bảo Châu · SOS 3 · MT2), GVCN Trần Ngọc Hà, lịch họp BPXL xếp 17/09 17:30 rồi dời 18/09 18:00 qua API trên DB demo cục bộ; mở mọi ˅; ảnh cặp mockup c1 | web toàn màn:
`sau-1440.png` (tối) · `sau-375.png` (sáng) · `truoc-1440.png` · `truoc-375.png` (scratchpad `anh-s11\`, không commit).

## Tốc độ + compute

Web: 0 request thêm (trường đi kèm `GET /tuyen` sẵn có). Máy chủ (#2807): TUYEN0-11 17 → 17 câu · N91-14 20 → 20 · TB-8 28 → 27.
