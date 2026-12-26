# Khớp, khác: 39c, Phân tích SOS và Phân tích lớp

Khung duyệt: `thiet-ke/v75` màn 9 (`y/c-9-pt.*`) và màn 8, tab Phân tích lớp (`y/b-3-phan-tich.js`, `b-3-lop.css`; cột theo `lan-6.md` mục 2). Ảnh ở scratchpad của phiên, không commit. Ảnh chụp lại sau lần gộp main cuối: `m8-*`, `n8-*` (màn 8), `n9-*` (màn 9).

## 1. Khung → thành phần → ảnh

| Khung | Thành phần web | Ảnh web | Kết quả |
|---|---|---|---|
| Màn 9 · thẻ "Kỹ năng và phương án", 7 cột, 5 dòng kỹ năng | `KyNangPhuongAn` (`Bang`) | `v3-{1440,1280}-{dark,light}` | KHỚP |
| Màn 9 · mở dòng: hai bảng con, nền lõm | `bangCon` | `v3-k-{1440,1280}-{dark,light}` | KHỚP, "Tăng điểm" ghi "4 / 6 · 67 %" và số bấm được (khung "4 · 67 %") |
| Màn 9 · nhóm nguyên nhân | `nhomDung` | `v3-*` | KHÁC: chỉ đếm HV có phương án (Hợp đồng); khung đếm cả Case chưa có phương án |
| Màn 9 · lớp thường | cùng khối, bớt hai cột chữ | `v3t-*` | KHỚP, thêm: mở dòng được, ẩn hạng mục toàn 0 |
| Màn 9 · nút chi nhánh nổi | `.o-cn:has(> .o-cn-ic)` | `c5pt-*`, `c5hv-*`, `c5cv-*`, `c5te-*` | KHỚP dáng; CHỖ giữ ở đầu trang (câu 7.7) |
| Màn 8 · ba ô tóm tắt | `BaOTraLoi` | `l8-{1440,1280}-{dark,light}` | KHỚP; phương án đếm HV, không đếm "lần" (Hợp đồng) |
| Màn 8 · bảng 6 cột 17,3 · 11,3 · 24,2 · 21,7 · 12,5 · 13 % | `BangKyNangLop` | `l8-*`, `v8-3-*` | KHỚP; kế hoạch viết 5 cột, theo khung |
| Màn 8 · dòng HV | `oHv` | `v8-3-*` | KHỚP; xếp A-Z (N506 ⑤, khung xếp theo điểm); ghi "Chờ MT" không kèm số; "Không đổi" thay "Giữ điểm" (từ này đã có nghĩa khác ở Chấm trùng) |
| Màn 8 · dòng Case | dòng đầu phần mở | `v8-3-*` | THÊM theo PTA 26/12, khung không vẽ |
| Màn 8 · khung có cột Công việc bên trái, đầu hồ sơ mới | chưa làm | | BỎ ở PR này: 41c, 42b |
| Màn 9 · bấm số HV | `oKyNangPa` | `web-9-bam-hv` | Sau khi ghép: ghi thêm lớp của HV, đầu khung "3 học viên" (trước "3 mục") |
| Màn 8, 9 · HV người xem không mở được hồ sơ | `hvXemDuoc`, `xemHoSo` | (chỉ có phép PL-9, KP-8) | Tên chữ thường, giấu điểm thi ở lớp khác (PTA 26/12) |
| Không có trong khung | phần gập "Qua các MT" (`QuaCacMt`) | `v8-3-*`, `v8-6-*` | GIỮ (câu 7.2) |

## 2. Thao tác TRƯỚC → SAU

| Màn | Trước | Sau | |
|---|---|---|---|
| 9 | Bảng con số, bấm số ra HV; viên "GV: … ✕"; link từ hồ sơ GV; link cũ `goc=hieu-qua-pa` | Như cũ | GIỮ |
| 9 | "PA nào hiệu quả": theo vấn đề và mức SOS, mức GV chấm | "Kỹ năng và phương án": theo kỹ năng, đo bằng điểm MT sau | ĐỔI |
| 9 | "Nên dùng", "Ít dữ liệu", "PA chạy cùng PA khác", "PA chưa rõ nơi học" | Không còn | BỎ (`luat-moi.md` mục 7, câu 7.3) |
| 9 | "n PA chưa có kết quả" mở khung, ghi kết quả ngay | Như cũ, bỏ ⓘ "Không tính vào bảng hiệu quả" vì không còn đúng | GIỮ |
| 9 | Xuất Excel | Hai sheet phương án thành một | GIỮ |
| 9 | Tab SOS mở sẵn 2 tuần | 3 tháng gần nhất | ĐỔI (N495) |
| 8 | Bảng kỹ năng × MT, ô Overall bấm ra HV | Trong phần gập "Qua các MT" (lớp thường "Qua các bài") | GIỮ |
| 8 | Mở dòng: "Vấn đề ở …", "Hiệu quả PA ở …" | HV, điểm, nguyên nhân, phương án, tăng hay giảm | THAY |
| 8 | Số Case đang theo dõi · đã có PA · đã xong, bấm ra danh sách | Dòng đầu phần mở ra, vẫn bấm được | GIỮ |
| 8 | Số "HV gặp vấn đề", tổng Case, Case thành công; PA đang chạy, đã thực hiện, thành công | Không còn ở tab này | BỎ (câu 7.2) |
| 8 | (không có) | Bấm điểm HV mở khung nhập điểm tại chỗ; bấm tên mở hồ sơ | THÊM |
| 8 | "n PA chưa có kết quả" theo từng kỹ năng | Một dòng cho cả lớp | GIỮ |
| 8 | `?ky-nang=` từ Phân tích GV mở sẵn dòng | Như cũ; không có thì mở sẵn kỹ năng yếu nhất | GIỮ |
| 8 | Chuyên viên Xếp lịch thấy tab | Ẩn tab; link cũ về Học viên | BỎ (khung v75, N57) |
