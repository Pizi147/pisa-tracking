# Đợt 6 (N317 ① ②) · Case & phương án, Mô tả Trao đổi với PH — khớp / khác

Mockup: `thiet-ke/v48/dot-6.html` (khung 1 · 2 · 3). PTA duyệt đêm 22/12 (N320, chủ SP uỷ quyền), chủ SP xem lại sáng 23/12.
Web: nhánh `claude/dot-6-phan-hoi-tvv`, bản chép DB, tên HV và người thay bằng tên giả bằng JS trước khi chụp.
Ảnh cặp 1440 (KHÔNG commit, K14): `cap-khung-1.png` · `cap-khung-2.png` · `cap-khung-3.png` — mockup trái (TRƯỚC trên, SAU dưới), web phải.

## Bảng truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần | Ảnh | Kết quả |
|---|---|---|---|
| 1 · Cột "Người giữ" giữa Phương án và Trạng thái | `KhoiCasePa.tsx` (`.cp-ng`), lưới `index.css`; tên từ `sosCha.ts` `CASE_LUOT_JSON` (`giu`) | cap-khung-1 | KHỚP |
| 1 · Nhãn "Chờ PA" (có nguyên nhân / mô tả, chưa PA) | `caseLuot` trạng thái `cho_pa`; bản Anh "Awaiting PA" | cap-khung-1 (dữ liệu: các Case đều đã có PA → "Chờ xác nhận PA"; ca "Chờ PA" có phép kiểm Dot6-1) | KHỚP |
| 1 · Dòng đếm "1 chờ mô tả Case · 4 chờ xác nhận PA" chỉ khi thu gọn | `cpa-tom` ẩn khi bung | cap-khung-1 | KHỚP |
| 1 · Người giữ chỉ với người xem được Case | `kemCase` (ATTEMPT_VIEW), không mở quyền | — | GIỮ |
| 2 · Overall x / kỳ vọng y · Target z | `phoiHop.ts` `moTaBaoPhLo` nhánh Mock | cap-khung-2 | KHỚP |
| 2 · "Thiếu": kỹ năng **band** −x (đỏ), thấp trước | `thieuLuot` (chung với "Máy báo SOS" `diemSosLuot`), web `KhoiEmBaoPh.tsx` lớp `.so-thieu` | cap-khung-2 | KHỚP |
| 2 · "Kỳ vọng tiếp theo": MTn+1 · tuần · **band** | `expectationFor` + tuần lượt kế (câu con trong câu tuần sẵn có) | cap-khung-2 | KHỚP |
| 2 · "Nhận xét GV" + nút Dịch | `NhanXetMoTa` + `DongNhanXet` / `NutDichGop` sẵn có; chỉ khi có nhận xét và `coTheXemLuotCham` | bấm thử: nhóm UB FT 27 MT2 hiện đủ chữ (ban đầu web cắt 2 dòng + "Xem thêm" — đã sửa theo mockup "đủ chữ", lớp thường giữ kiểu cũ); không có nhận xét thì không có dòng (Dot6-2) | KHỚP |
| 2 · "Case": kỹ năng · trạng thái · nguyên nhân · PA · người giữ | cột `CASE_LUOT_JSON` trong câu tuần sẵn có (0 câu thêm); chưa PA thì bỏ phần PA, không "—" (PTA ghi chú 1) | cap-khung-2 | KHỚP |
| 3 · "MT0: Overall x / kỳ vọng y" · "Thiếu" · "Phương án: Học Tutor · n buổi · kỹ năng" | `kyVong.ts` trong `viecPhKetLuanFt` (không đụng hàm khác — Đợt 3) | cap-khung-3 | KHỚP chữ |
| 3 · Số thiếu tô đỏ | Mô tả việc này là chữ lưu (`tasks.note`, người sửa được), không mang màu | cap-khung-3 | KHÁC: chữ thường, không đỏ |
| 3 · MT0 chưa có Overall | không dòng MT0 / Thiếu; giữ dòng "Kỹ năng" như cũ | — | GIỮ |
| Tên mẫu trong mockup ("4", "kỳ vọng 4") | dữ liệu thật quyết chữ: band hiện một số lẻ ("3.0") như mọi chỗ khác | mọi cặp | KHÁC nhỏ, theo PTA ghi chú 1 |
| Nhãn "TRƯỚC · web hiện tại" / "SAU", lời dẫn khung | — | — | BỎ: khung trình bày của mockup |

Tỉ lệ khớp: 11 / 13 thành phần KHỚP; 2 KHÁC nhỏ có lý do (màu trong chữ lưu, định dạng số theo dữ liệu thật).

## Thao tác TRƯỚC → SAU

| Chỗ | Trước | Sau |
|---|---|---|
| Khối Case & phương án (việc TVV / SOS) | bung / thu gọn, bấm dòng Case mở chi tiết | GIỮ; thêm cột Người giữ (chỉ đọc) |
| Dòng nhóm Trao đổi với PH (nhiều HV) | bung từng HV, Mô tả, Kết quả, Tuyến ›, Hoàn thành / Bỏ | GIỮ mọi thao tác; Mô tả thêm dòng |
| Nút Dịch nhận xét GV | có ở lớp thường | GIỮ, dùng lại cho lượt Mock |
| Việc "Trao đổi với PH · kết luận FT" | Mô tả sửa được, ô Kết quả, Tuyến | GIỮ; chỉ việc sinh sau bản này có dòng mới, việc cũ giữ Mô tả cũ |
| Chuông / Excel | một dòng | GIỮ (N313 ①) |

## Critique (impeccable) 32 / 40 — dưới mức 35, PTA chấp nhận

Không còn P0 / P1. Tám mục 3 / 4, chỗ bị trừ nằm ở phần đã khoá hoặc không đổi trong đợt (PTA ghi chú 4): biểu tượng "Chờ…" dùng chung của khối Case (mục 1), Hoàn tác / phòng lỗi / trợ giúp của panel việc chung không đổi (mục 3, 5, 9, 10), Mô tả từng HV dài (mục 8, mỗi dòng trả lời một câu PH hỏi).
P2 / P3 còn lại của mockup, xử lý ở web:
- P2 "dòng Case bỏ PA không đều": web một luật — có PA thì hiện PA, chưa có thì bỏ phần PA (không "—").
- P3 cỡ chữ cột Người giữ: web cùng cỡ chữ thân bảng với Phương án / Nguyên nhân (cap-khung-1).
- P3 khoảng cách "Writing Task 2 −1.0" với cột Nguyên nhân và chữ "mốc" còn sót trong lời dẫn mockup: chỉ ở mockup, web dùng "kỳ vọng".
