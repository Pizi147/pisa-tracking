# HV & Lớp A "Một danh sách, ba cách xếp" · B "Lớp trước, HV sau"

## Từng vai cần gì
**GVCN.** Hôm nay đụng em nào: SOS chưa có PA, chưa chọn bước, TVV đang hỏi, ô điểm trống. Thường 1–2 lớp. Không cần cột TVV.
**GV bộ môn.** Như GVCN, chỉ kỹ năng mình dạy.
**TVV.** PH nào chờ, em nào sắp thi, ai lâu chưa gọi; số điện thoại, câu để nói, ghi "Đã trao đổi" rồi sang em kế. Không thấy ghi chú Case của GV.
**Leader** (Head, GĐCN, Lead TVV). Lớp nào có chuyện, việc nào chậm, ai giữ, lớp thiếu GV. Nhắc đúng người tại dòng.
**CX.** Lịch nào phải xếp, ai chuyển đi / đến, lớp thiếu GV. Không cần điểm, Case.

## Phác thảo đã cân nhắc (agent đóng TVV và Head góp)
| Bản | Được | Chưa được | Quyết |
|---|---|---|---|
| **A1** một danh sách, nhóm Gấp · Tuần này · Theo dõi | mở ra là biết làm gì | không tra được theo lớp, ngày thi | **A, sửa:** thêm cách xếp Lớp · Ngày thi |
| A2 một bảng nhiều cột, đổi cách xem | SOS, Lịch thi cùng chỗ | nhiều cột, không có lý do | lấy phần "SOS, Lịch thi là cách xem" |
| **B1** lớp trái, HV phải | thấy lớp nào có chuyện | ít chỗ cho từng em | **B, sửa:** mở dòng tại chỗ; người nhiều lớp bắt đầu ở "Tất cả lớp" |
| B2 ba cột lớp · HV · hồ sơ | làm ngay, không mở gì | ba cột chật ở 1280, lý do bị cụt | bỏ |

## Hai bản khác nhau ở cách làm việc
| | A | B |
|---|---|---|
| Bắt đầu từ | việc (nhóm Gấp) | lớp (GV, Leader, CX); TVV từ mọi HV |
| Xem một em | ô bên phải, ‹ Trước · Sau › | mở dưới dòng |
| Kết quả trao đổi PH | phải chọn, không điền sẵn | như A |
| Đi tiếp | hết nhóm | "Lớp kế" |
| Hợp với | TVV, Head toàn chi nhánh | GVCN, GV bộ môn |

Khuyên: **A**. Một chỗ cho mọi vai, TVV và Leader không phải chọn lớp; cái hay của B (tín hiệu từng lớp) A đã có ở cách xếp Lớp.

## Ý trong yêu cầu → chỗ trong mockup
| Ý | A | B |
|---|---|---|
| 27 dòng lớp gập, nửa phải trống | mở là HV cần làm | cột lớp có "n gấp", SOS, thiếu GV; phải là HV |
| SOS, Lịch thi là trang riêng | thẻ SOS, Lịch thi trong trang | như A |
| 8 chip + "Bộ lọc thêm" | chip theo vai, có số | như A, số theo lớp đang chọn |
| TVV không thấy bước tiếp | cột Lý do + nút Bước tiếp | như A |
| Quay lại mất chỗ | Hồ sơ Lớp → Quay lại đúng bộ lọc, cách xếp | như A, đúng lớp đang chọn |

## Số lần bấm (máy chạy thử; hiện trạng ở `nhap-vai-hien-trang.md`)
| Luồng | Nay | A | B |
|---|---|---|---|
| Thi ≤ 14 ngày còn dưới Target | đọc 82 dòng | 2 | 2 |
| Ai lâu chưa liên hệ | không có | 1 | 1 |
| Lớp nào có chuyện | 2 + đọc 27 dòng | 1 | 0 |
| Gán GV lớp thiếu | ~6 | 3 | 3 |
| TVV ghi đã trao đổi | ~3 | 3 | 3 |
| Chuyển ba em + Hoàn tác | 10 | 6–8 | 6–8 |
| Mở lớp rồi quay lại | 2 | 2 | 2 |
## Đối chiếu độ phủ (mục 4, HV & Lớp)
| Đang có | Trong mockup |
|---|---|
| chi nhánh, FT / lớp thường, tìm, lọc lớp, TVV | giữ (thêm Của tôi / Mọi HV); B chọn lớp ở cột trái |
| Đang SOS · Lịch thi · Phân công GV | cách xem SOS, Lịch thi; "Phân công GV ›" |
| Thi tháng này, Sắp thi, Chờ KQ, Tạm dừng, quá hạn, Thiếu thông tin | chip theo vai; khoảng tháng ở Lịch thi |
| Bộ lọc thêm: Kỹ năng | ở cách xem SOS |
| Bộ lọc thêm: Kết quả gần nhất, Case / PA, thời gian | gộp: chip Dưới Target, Quá hạn, Chưa chọn bước |
| mở / thu tất cả, dải lớp + ⋯ | "Mở hết · Gập hết", dải lớp ở xếp Lớp; B: cột lớp, đầu lớp |
| cột MT gần nhất · Hỗ trợ · Ý thức · Lịch thi · Việc cần làm | Điểm / Target · một cột gộp · Thi · Lý do + Bước tiếp (xếp Lớp) |
| cột Lộ trình | **bỏ khỏi danh sách** (xem ở Hồ sơ HV) |
| Lưu trữ, Xuất Excel, + Thêm HV, + Lớp, panel một em, chọn nhiều | giữ |
## Đổi luật
**DL1** — nút "Nhắc" của Leader gửi chuông cho người phải làm, ghi lịch sử HV. Nay muốn nhắc phải mở từng việc rồi gõ @ trong Bình luận.
## Điểm tự chấm
impeccable critique: lần 1 A 24/40, B 22/40; lần 2 A 26/40, B 24/40 (8 P1); lần 3 A 31/40, B 29/40 (4 P1); lần 4 A 26/40, B 23/40 (B: 1 P0; 4 P1). **Chưa đạt cổng 35**, điểm không tăng đều giữa các lần chấm.
Sau lần 4 đã sửa: B hết tự nhảy lớp (P0); Leader thấy tên người trên từng việc, không mở sẵn việc người khác; "Sau" đi hết danh sách; B mở dòng thì dòng lên đầu màn. Còn một P1: Lịch thi chưa lọc (đã nhờ phiên C). Chưa chấm lại sau khi sửa.
## Đi thử bốn vai (`nhap-vai-ds-1-1.md`)
Đã sửa: xếp lớp theo số gấp và ghi "n gấp"; Lead TVV có chip "Lâu chưa gọi", "PH gần nhất" (A: cột; B: dưới tên); số SOS đếm đúng số HV đang hiện; chip số 0 ẩn; "Ổn" → "Không việc"; "T2/27" → "Tháng 2"; B bỏ dãy tên GV. SOS 3 đứng trước SOS 1: đã báo phiên nền.
## Skill giúp gì
thiet-ke: tuyến các bước · intent:organize: nhóm, tên, lọc ra 0 và tìm không ra · astryx (mẫu bảng lọc): thanh chọn thay thanh lọc, ô chi tiết bên · 21st find (#25159, #39966, #2681): dòng hai tầng, thanh công cụ bảng.
## Để chủ SP quyết
1. A hay B (khuyên A).
2. Bỏ cột "Lộ trình" khỏi danh sách.
3. DL1: Leader nhắc bằng chuông.
4. Bản ghép (đi thử đề xuất): khung B, TVV và Lead TVV mở sẵn "Tất cả lớp".
5. SOS 3 chưa có PA có tính là "gấp" không (nay là "tuần này").

## Còn thiếu, góp ý chưa làm
- Đi thử: chia "Tuần này" theo số ngày; nút HV trước / sau đứng yên (B); cột TVV, Điểm / Target trên bảng B; "gấp" tính theo gì (cần nút "?").
- Lịch thi là phần chung của phiên C, chưa lọc theo chi nhánh, lớp, TVV: cách xem Lịch thi ẩn các bộ lọc đó.
- Chấm lần 4: cùng một lý do lặp ở ba chỗ; chip "Thiếu GV", "Chưa xếp lịch" đếm lớp, các chip khác đếm HV; xem nhanh chưa có Nhập điểm tự do, Tình hình, Chuyển lớp.
- Giữ cả xếp "Ngày thi" lẫn cách xem "Lịch thi" (đầu bài yêu cầu); hai ô tìm (ô đầu web của nền); chữ chip 12px, phụ 13px do `nen/khung.css`; lưu xong báo bằng toast, chưa "✓ Đã lưu" tại ô.
- B: thẻ SOS mở ô bên, thẻ Lớp mở dưới dòng (bảng SOS dùng chung với A).
