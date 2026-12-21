# Đợt 5 (N318, N319) · Báo cáo PH in khổ dọc A4 — khớp / khác

Mockup: `thiet-ke/v47/bao-cao-ph-doc.html` (nút mẫu `thuong` · `ft` · `dai`), logo `thiet-ke/v47/logo-pisa-hong.png`.
PDF: dựng bằng chính `dungPdfBaoCao` với dữ liệu ba mẫu của mockup; bấm thử thêm trên web (bản chép DB, tài khoản thử): lớp MB FT 564 và MB BE 116.
Ảnh cặp (KHÔNG commit, K14): `cap-thuong-{1,2}`, `cap-ft-{1,2}`, `cap-dai-{1,2,3}` — mockup trái, PDF phải.

## Bảng truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần (`shared/domain/pdfBaoCaoPh.ts`) | Ảnh | Kết quả |
|---|---|---|---|
| Trang A4 dọc 210 × 297 mm, lề 9 mm | `A4`, `LE`; mọi trang 595 × 842 pt | mọi cặp | KHỚP |
| Đầu trang nền xanh: tên công ty + địa chỉ + điện thoại · tiêu đề hai dòng + HV + Lớp · logo hồng bên phải; chỉ trang 1 | `veDau` (`cot1`, `cot2`, ảnh logo); logo nhúng một lần, chỉ vẽ ở trang 1 | cap-*-1 | KHỚP |
| Nhãn "Lớp / Class:" | đổi từ nhãn cũ | cap-*-1 | KHỚP |
| Khối Nhận xét: thanh hồng · Nhận xét chung · nhóm I (đầu xanh 5 mức) · nhóm II gộp một ô 5 cột · tiêu chí | `NHOM_CHUNG` có "II. THÁI ĐỘ HỌC TẬP"; hàng nhóm II một ô gộp | cap-*-1 | KHỚP |
| Khối kỹ năng: thanh hồng (tên + GV) · Điểm · Đề xuất · đầu "Cấp độ đạt được" 5 mức · tiêu chí + ô tick | `veHang`, `veO` | mọi cặp | KHỚP |
| Cột 40 % / 5 × 12 %, chữ 7,4 pt, dòng 1,3 | `COT`, `CO`, `LH` | mọi cặp | KHỚP |
| Khoảng 3,5 mm giữa khối | `CACH` (thay hai hàng trống cũ) | mọi cặp | KHỚP |
| Khối không vừa phần còn lại → sang trang sau nguyên khối | `xepTrang` (hàm thuần, phép kiểm N318-1) | cap-thuong-1 (Đọc sang trang 2), cap-dai-1/2 | KHỚP |
| Mẫu "FT nhận xét dài" 3 trang | thường 2 · ft 2 · dai 3 trang (phép kiểm N318-2) | cap-dai-{1,2,3} | KHỚP |
| Ô "Đọc không đủ chỗ → sang trang 2" (khung gạch) | — | — | BỎ: chú thích của mockup, không in |
| Nhãn dòng mẫu, "Trang 1 / 2" dưới trang | — | — | BỎ: khung trình bày của mockup |
| Khối cao hơn một trang (không có trong mockup) | cắt giữa hàng, phần sau có "(tiếp)" + lặp đầu "Mức / Level"; nhận xét rất dài chia mảnh 8 dòng | mẫu thử `cat` / `rat` (scratchpad) | THÊM: chống mất chữ |
| Ô Điểm FT in đỏ, canh giữa (bản cũ) | ô Điểm chữ đậm, đen, canh trái, nằm trên như mockup | cap-ft-1 | BỎ màu đỏ theo mockup — PTA quyết |
| Chữ "Giáo viên (Teacher) :" (dấu cách trước dấu hai chấm) | giữ như bản đang chạy | mọi cặp | GIỮ (luật giữ nội dung) |
| Câu tiêu chí, nhận xét, tên GV | lấy nguyên từ máy chủ như bản cũ | — | GIỮ |

Khác nhỏ còn lại (không sửa): chữ tiêu chí lấy từ dữ liệu thật nên vài câu khác mockup ("Grasps specific…"); chữ trắng mảnh trên nền xanh trông nhạt hơn trong trình xem PDF do khử răng cưa, màu vẫn là trắng.
Tỉ lệ khớp: 7/7 trang cặp KHỚP bố cục, cột, màu, cỡ chữ, chỗ ngắt.

## Thao tác TRƯỚC → SAU

| Chỗ | Trước | Sau |
|---|---|---|
| Xuất PDF một HV | "Xuất PDF · {HV}" → tệp "{Lớp} - {HV} - {Đợt}.pdf", lớp thường ngang | GIỮ nút + tên tệp; khổ dọc A4 cho cả hai chương trình |
| Xuất PDF lớp | "Xuất PDF lớp" → mỗi HV một PDF, gói "{Lớp} - Báo cáo PH - {Đợt}.zip" | GIỮ |
| Chỉ tiếng Anh (N232) | ô tick, `&goc=1` | GIỮ |
| Ghi điểm (ẩn điểm) | ô tick, bỏ tick → `&diem=0`, ô Điểm trống | GIỮ |
| Xuất Excel | không đổi | GIỮ (không đụng) |

## Bấm thử trên web (bản chép DB)

| Ca | Kết quả |
|---|---|
| FT · Xuất PDF một HV | 1 tệp, 2 trang 595 × 842, tên tệp như cũ, Viết 1 · Viết 2 · Nói nguyên khối ở trang 2 |
| FT · Xuất PDF lớp | .zip 12 tệp, mỗi tệp 2 trang dọc |
| Lớp thường · Xuất PDF lớp | .zip 12 tệp, mỗi tệp 2 trang dọc |
| Lớp thường · Chỉ tiếng Anh + bỏ Ghi điểm · một HV | 2 trang, ô Điểm trống (bản thường của cùng HV có "38/40…") |
