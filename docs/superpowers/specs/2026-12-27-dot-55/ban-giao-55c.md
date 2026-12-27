# Bàn giao Đợt 55c (nhánh `phong/dot-55c-mo-ta-tvv`)

## Trạng thái
Xong mã và phép kiểm liên quan: Việc 6 · 10 · 8 · 9 · 7 (mỗi việc một commit). Rà bảo mật Việc 8, 9: không lỗ hổng. Rà gọn mã: không cắt gì, không có chú thích `ponytail:`.

**CHƯA làm:** ảnh trước / sau (tối, 1440 và 1920) · máy kiểm `kiem.mjs` · gộp `origin/main` · `npm run check` · push, PR nháp.

## Số đo
- Bản chép, 82 tài khoản × Của tôi / Tất cả, 14.649 dòng việc: số việc, thứ tự, người giữ, hạn trùng hết; chỉ đổi `reason` (1.675) và thêm `chiNhac` (60). Câu SQL 11.976 → 11.947, không lần đọc nào thêm câu.
- Khung việc 151 việc báo PH đang mở: chỉ câu mô tả đổi.
- tocDo (bộ mẫu): 1.148 đường, CX `/my-work` 7 → 9 câu và CX `/classes/3/ho-so` 35 → 37 (họp vi phạm của bộ mẫu nay về CX toàn hệ thống). Trần dòng đọc hai đường hồ sơ lớp thường +2; 4 băm TD4-a chụp lại. Chưa chạy lại tocDo sau khi sửa trần và băm.
- Gộp prYt4 / rkcYThuc riêng lẻ thì đỏ 14 phép, bản gốc cũng đỏ y vậy; chờ check đầy đủ xác nhận.

## Câu mô tả TRƯỚC → SAU
| Việc | Trước | Sau |
|---|---|---|
| SOS | TVV trao đổi với PH về SOS 3 sau MT2. | TVV báo PH điểm MT2 của con và những gì trung tâm đang hỗ trợ. |
| Test lớp thường | … về kết quả MT1. | TVV báo PH kết quả Progress của con. |
| Nâng bậc | … về 1 vi phạm, xử lý RP 1.2. | TVV báo PH các vi phạm của con, xử lý lần này: RP 1.2. |
| Không nâng | … về 1 vi phạm, xử lý RP 1.2. | TVV báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.** |
| RP 2.1 có họp | … xử lý RP 2.1 + M. | …, xử lý lần này: RP 2.1, có họp với CX. BPXL xếp lịch họp. |
| Thu hồi | TVV báo lại PH: xử lý RP 1.1 đã thu hồi. | TVV báo lại PH: RP 1.1 đã thu hồi. |
| Chuyển lớp | … về chuyển sang lớp B. | TVV báo PH: con chuyển sang lớp B từ W2 JAN. |
| Tình hình | … về tình hình học tập. | TVV báo PH tình hình học tập GV đã gửi. |

## [XM]
1. Vi phạm đã "Báo PH, không nâng bậc" thôi đếm vào 3 vi phạm / 2 tuần (`batBuocTu` chỉ đếm vi phạm chưa xử lý): GVCN xử lý từng cái một thì không bao giờ tới Head. Đề xuất: các vi phạm đó vẫn đếm. Chưa đổi luật.
2. "Không nâng" ở bậc RP 2.1 vẫn sinh họp (luật mã hiện nay; 2 việc đang mở). Câu ghi cả "Chỉ nhắc nhở" lẫn "Có họp với CX". Đề xuất: không nâng thì không họp.
3. Chữ "(Không nâng bậc VP)" ở dòng Bậc cũ (`quyetBac`) suy ngược sai 39 lần, 2 việc đang mở. Đề xuất đọc quyết định đã ghi (`KHONG_NANG_SQL`).
4. Bảng câu kế hoạch khác mã: tình hình học tập là GV gửi, không phải GVCN trả lời; việc Test là Progress / Final, không phải MT. Đã theo mã.
5. "Họp với CX" ghi cố định, kể cả khi người họp là GĐCN / Head vì không có CX.
6. HV chưa có bậc cũng dùng được "Báo PH, không nâng bậc"; vi phạm từng bị Head từ chối vẫn qua Head.
7. `DESIGN.md` CV5 cần PTA sửa theo N524. 19/954 tên HV có hậu tố nên vẫn ghi đủ.

## Để bấm thử cuối
- TVV: rê chuột dòng báo PH, mở khung việc, Tuyến, chuông: cùng một câu. Dòng dưới ghi "Chỉ nhắc nhở" khi không nâng.
- GVCN: form Xử lý với 1 vi phạm (lưu ngay, Hoàn tác) và 3 vi phạm (gửi Head); vi phạm thứ ba ghi lúc form đang mở thì chữ còn nguyên.
- CX toàn hệ thống: ghi kết quả họp RP 2.1. BPXL: không thấy bậc, số vi phạm.
- Lô chuyển lớp nhiều HV: dòng "Lớp A → B"; HV báo lại vẫn hiện câu đầu.
