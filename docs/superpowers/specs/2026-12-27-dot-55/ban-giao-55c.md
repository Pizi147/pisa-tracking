# Bàn giao Đợt 55c (nhánh `phong/dot-55c-mo-ta-tvv`)

## Trạng thái
Xong Việc 6 · 10 · 8 · 9 · 7 và ba quyết định N525. Rà bảo mật Việc 8, 9 và phần N525: không lỗ hổng. Rà gọn mã: không cắt gì, không có chú thích `ponytail:`. Không migrate. `npm run check` đầy đủ: EXIT 0, CHECK ĐẠT.
Ảnh trước / sau (tối, 1440 và 1920, trái là trước): `docs/anh/dot-55c/` trong worktree của nhánh, không commit.

## N525 (PTA quyết đêm 28/12, chờ chủ SP xem)
- Vi phạm đã "Báo PH, không nâng bậc" vẫn đếm khi xét đủ 3 trong 2 tuần, chỉ để xét phải qua Head (cờ `duBa`). Hạn, chuông, "bắt buộc xử lý" giữ như trước. Vi phạm thứ ba không tự vào lần "không nâng" còn dở, thêm tay cũng bị chặn.
- Không nâng bậc thì không sinh họp, kể cả HV đang RP 2.1. Họp đang mở giữ nguyên.
- Nhãn "(Không nâng bậc VP)" đọc quyết định đã ghi (`CACH_LAN_SQL`). Dữ liệu không đổi.
- Câu báo PH chỉ nhắc họp khi lần đó có việc họp thật: 32 lần RP 2.1 cũ chưa từng có việc họp, 6 việc đang mở.
- Khung việc của lần không nâng do Head duyệt: đầu khung ghi "Không nâng bậc VP" thay cho "RP 1.2".

## Số đo
- Bản chép, 82 tài khoản × Của tôi / Tất cả, 15.853 dòng việc: số việc, thứ tự, người giữ, hạn trùng hết; chỉ đổi `reason` (1.675) và thêm `chiNhac` (60). Câu SQL 12.155 → 12.066, không lần đọc nào thêm câu.
- 151 khung việc báo PH đang mở: chỉ câu mô tả đổi.
- Nhãn bậc trên 303 lần xử lý: 28 lần "Không nâng bậc VP" và 6 lần "Vượt bậc" lưu thẳng nay đọc "Nâng bậc"; 1 lần có thẻ duyệt đọc "Vượt bậc". Còn lại giữ nguyên.
- tocDo (bộ mẫu): 99 phép đạt. CX `/my-work` 7 → 9 câu và CX `/classes/3/ho-so` 35 → 37 (họp vi phạm của bộ mẫu nay về CX toàn hệ thống). Sửa cả lần xử lý 77 → 78 (đọc "hôm nay", nhớ theo request).
- Số câu khi chuyển lớp cả lô: check đầy đủ bắt được hai chỗ đọc "hôm nay" lặp theo từng HV (báo tin, dựng Tuyến), đã đưa ra ngoài vòng lặp; 3 HV và 30 HV nay cùng số câu.
- Trần lượt mạng của CX: `/my-work?nguoi=tat-ca&cuaToi=0` 19 → 22, `/classes/3/viec-theo-em` 13 → 17 (đo 20 và 15), vì CX toàn hệ thống nay giữ việc họp của bộ mẫu. Giao việc đó lại cho Head thì vẫn trong trần cũ.
- Máy kiểm trên các tệp vừa sửa: 62 phải sửa · 21 nên xem, bản gốc cũng đúng từng ấy, không mã nào mới.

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
1. Ba điều N525 ở trên đã làm theo quyết định của PTA, chờ chủ SP xem.
2. Bảng câu kế hoạch khác mã: tình hình học tập là GV gửi, không phải GVCN trả lời; việc Test là Progress / Final, không phải MT. Đã theo mã.
3. "Họp với CX" ghi cố định, kể cả khi người họp là GĐCN / Head vì không có CX. Đề xuất giữ.
4. HV chưa có bậc cũng dùng được "Báo PH, không nâng bậc"; vi phạm từng bị Head từ chối vẫn qua Head. Đề xuất giữ.
5. Tuyến và Lịch sử của lần không nâng do Head duyệt vẫn ghi "RP 1.2" (tên bậc giữ). Đề xuất đổi thành "Không nâng bậc VP" ở đợt sau.
6. `DESIGN.md` CV5 cần PTA sửa theo N524. 19/954 tên HV có hậu tố nên vẫn ghi đủ.

## Để bấm thử cuối
- TVV: rê chuột dòng báo PH, mở khung việc, Tuyến, chuông: cùng một câu. Dòng dưới ghi "Chỉ nhắc nhở" khi không nâng.
- GVCN: form Xử lý với 1 vi phạm (lưu ngay, Hoàn tác) và 3 vi phạm (gửi Head); xử lý từng vi phạm một, tới cái thứ ba thì form đòi gửi Head; vi phạm thứ ba ghi lúc form đang mở thì chữ còn nguyên.
- CX toàn hệ thống: ghi kết quả họp RP 2.1. BPXL: không thấy bậc, số vi phạm.
- Lô chuyển lớp nhiều HV: dòng "Lớp A → B"; HV báo lại vẫn hiện câu đầu.
- Head: duyệt "không nâng" cho HV đang RP 2.1 → không có việc họp; duyệt nâng lên RP 2.1 → có hai việc họp.
