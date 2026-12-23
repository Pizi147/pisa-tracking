# Bàn giao Đợt 20 · Việc 3 (N387): gửi trước câu đọc cho bốn trang nặng

Nhánh `claude/dot-20c-bon-trang-nang-1af63b`, đã gộp main `678fcff12` (có Đợt 20a, 20b, 16c, 22c). Người dùng không thấy gì khác, chỉ mở trang lần đầu nhanh hơn.

| Phần | Commit | Đã làm |
|---|---|---|
| Trang Case | `389801361` | Câu không chờ nhau đi chung một lượt mạng (`docTruoc` của Đợt 19) |
| Hồ sơ HV | `d3affcb6a` | Như trên, gồm bảng kỹ năng và việc của HV |
| HV theo lớp | `bf981b18b` | Như trên, gồm tập SOS và Case |
| Hồ sơ lớp | `ea844dc65` | Gửi trước mọi phần được mở, sau khi đã kiểm quyền; "Việc của tôi" theo một lớp cũng gửi trước |
| Gói dòng | `c0ff27f85` | Điểm, phụ liệu Case, phân công lớp về một ô JSON |

Câu gửi trước là chính hàm mà trang dùng để đọc, không chép lại chữ SQL. Ai sửa câu đọc thì phần gửi trước tự theo.

## Số lượt mạng, lần mở đầu tiên

Bản chép thật, `docTruoc` trên Turso giả, một lần mở mỗi trang cho từng vai. "Lượt" là số lần phải chờ mạng. Chỉ lấy số lượt làm chính; chưa đo ms lúc máy rảnh.

| Trang | Trước | Sau | Đích | |
|---|---|---|---|---|
| Case (3 Case) | 34–38 | 9–13 | 15 | Đạt |
| HV theo lớp | 41–61 | 12–15 | 15 | Đạt |
| Hồ sơ HV, 2 HV | 51–67 | 11–20 | 20 | Đạt |
| Hồ sơ HV, HV lớp thường có 5 Case | 65–78 | 19–24 | 20 | Vượt: GVCN 24, GV khác và GĐCN 22 |
| Hồ sơ lớp, Head / TVV / CX / Admin | 50–66 | 8–16 | 25 | Đạt |
| Hồ sơ lớp, GVCN / GVBM / GĐCN | 86–112 | 23–27 | 25 | GVBM 26–27, GVCN lớp thường tới 26 |
| Hồ sơ lớp, QT | 106–118 | 28–31 | 25 | Vượt |

- Nội dung 85 lần mở (11 địa chỉ × các vai) trùng từng ký tự với bản đo trước khi sửa.
- Tổng số câu 4865 → 4934 (thêm 1,4 %), chỉ ở hồ sơ lớp: mỗi lần mở thêm 2–4 câu vì hai phần cùng hỏi một bảng với tập HV khác nhau.
- **Vì sao hồ sơ lớp còn trên 25:** riêng "Việc của tôi" đọc nối đuôi 20–24 lượt, câu sau cần kết quả câu trước. Muốn giảm nữa phải chẻ hàm `myWork`; PTA cho dừng ở mức đạt được.
- **Vì sao một HV lớp thường còn 24:** chuỗi câu phụ thuộc nhau của 5 Case, cùng lý do.
- Mở lại trang đã mở thì phần nhớ câu của Đợt 20a lo, còn khoảng 4 lượt.

## Phép kiểm

`server/src/tests/prDot20c.tests.ts`, mỗi trang chạy với mọi vai:

- DC-1 đến DC-4: nội dung trùng đường cũ, không câu nào gửi thừa, không quá trần lượt mạng. Câu gửi trước lệch với câu thật thì phép kiểm đỏ.
- DC-5: một lượt mạng hỏng thì báo lỗi hoặc ra đúng, không lặng lẽ sai.
- DC-6: danh sách cột của bảng điểm (gói dòng cần tên cột) khớp bảng thật. Thêm cột vào `assessment_scores` thì thêm vào `COT_DIEM`.

Trần lượt mạng nằm ở `TRAN_LUOT` đầu tệp này, không ở `tocDoDuong.ts`: phép đo đó chạy trên tệp cục bộ, không có lượt mạng.

**Đã chạy ở máy, trên bản đã gộp main, build bằng `npm run build:server`:**

| Phần | Kết quả |
|---|---|
| `prDot20c`, `prDot20b`, `prTdHvl2`, `prTd3` | EXIT 0 |
| `prDot20`, `prDot19` | EXIT 0 |
| `prS3CauCon` cùng cả phần chuỗi | EXIT 0 |
| `prS5JsonEach`, `prBaoCaoPh`, `prBaoCaoLichSu`, `prCl`, `congViec`, `prN161Vang`, `prDot13`, `prDot9`, `prOv13l`, `prNghiHocLuuTru`, `prTlHvl` | EXIT 0 |
| Tốc độ (`tocDo.run`, chạy trên bản build nhanh) | EXIT 0, 98 đạt, không đổi trần |

Check đầy đủ CHƯA chạy ở máy; PTA chạy trên cloud.

## Để bấm thử cuối

Phải bấm trên máy chủ nối Turso giả, như Đợt 20a. App chạy trên tệp cục bộ không đi qua phần này.

| Vai | Bấm | Phải thấy |
|---|---|---|
| GVCN lớp FT | Mở hồ sơ lớp, đủ các tab | Tổng quan, bảng HV, điểm, HV cũ, Việc của tôi, Case như trước |
| GVCN lớp thường | Mở hồ sơ một HV có nhiều Case | Đủ Case, điểm, việc |
| Head | Học viên & Lớp, bật lọc SOS, tìm tên | Số SOS và danh sách đúng |
| TVV | Mở một Case, rồi hồ sơ HV từ Case đó | Không thấy phần không có quyền |
| GVBM | Nhập điểm rồi mở lại hồ sơ lớp | Điểm mới có ngay |

## Để sau

- Học viên & Lớp mở kèm số SOS (web luôn mở kiểu này) còn 16–18 lượt, tìm kiếm 19–24. Phần số SOS chạy trong `trangHocVienLop` (`routes/index.ts`), ngoài phạm vi được sửa. Cho phép sửa hàm đó thì gộp được.
- Đo ms lúc máy rảnh bằng `scripts/do-turso-gia.mjs`. Chưa đo trên Turso thật.
