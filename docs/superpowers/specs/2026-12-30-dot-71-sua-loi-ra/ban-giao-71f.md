# Bàn giao 71f · Công việc: việc bị giấu, số không khớp

Nhánh `claude/dot-71f-cong-viec`, đứng trên nhánh Đợt 74 (`c76808a57`). Không mở PR. Chưa chạy `npm run check` đầy đủ.

## Đã sửa, theo cái thấy trên màn

| Lỗi | Trước | Sau |
|---|---|---|
| K2-L01 · TVV kiêm Admin | mất việc TVV (Trao đổi với PH, thi thật…) ở Công việc và ở số trên menu | thấy đủ như khi chỉ là TVV |
| K2-L02 · Công việc › Tất cả | việc con biến mất khi việc chính đã xong, đã dừng, là việc tự giao, hoặc là việc máy đã xong | vẫn hiện; việc chính còn trong danh sách thì không thêm dòng |
| K2-L03 · hộp Chọn người | số ở hộp khác số khi mở người đó | bằng nhau, mọi người xem |
| K2-L12 · Case của GV đã thôi dạy lớp | Mô tả Case, Xác nhận Case, Xác nhận PA, Thêm PA không hiện cho người đang giữ Case | hiện (N140) |
| K2-L09 · số ở tab | cộng cả dòng "Duyệt hạn" | không cộng, bằng số ở menu |
| K4-L12, K4-L17 · Hồ sơ GV › Việc quá hạn | số ở ô khác số dòng khi bấm; nhiều dòng giống hệt nhau | bằng nhau; dòng ghi thêm môn, lượt, loại PA |
| K5-L06 · trang lớp | chip "Quá hạn của lớp" khác số quá hạn ở cột Công việc | cùng một hàm đếm |
| K5-L07 · cột Công việc của lớp | hai việc PA của một HV giống hệt nhau | kèm vài chữ mô tả của PA |
| L2-L06 · việc con giao từ việc của một HV | dòng, đầu khung, tin không có tên HV | có tên HV; việc chính nhiều HV thì ghi đủ. Việc con cũ không ghi lại |
| L2-L10 · Hoàn tác giao việc | "Chỉ người đã đổi…" | "{A} đã giao tiếp cho {B}, không hoàn tác được." |
| Nhờ sửa hộ · gợi ý nhóm Xác nhận Case | hạn ghi sai luật | hạn đúng N480 ① (hết Chủ nhật của tuần mở tuyến, tối thiểu 4 ngày) |

Kèm theo: việc Xét kỳ vọng ở "Tất cả" nay ghi tên Head chi nhánh đang giữ (trước để trống).

## Bác

- **U1-L15 (đưa HV lên trước ở cột Công việc của lớp):** khung v75 đã duyệt chốt "việc + hạn, rồi HV + người phụ trách" (`thiet-ke/v75/y/b-3-lop.js:69`). Giữ nguyên.

## PTA cần biết

1. **Số ở "Tất cả" sẽ tăng.** Trên bản chép, Head, GĐCN, Quản trị thấy thêm 1 tới 23 việc con. Đều là việc đang có người làm, trước đây chỉ chính người đó thấy.
2. **Mở việc của một người (Chọn người) theo đúng phạm vi như "Tất cả":** lớp ở chi nhánh mà người xem chỉ dạy thì ẩn (N549); người có vai CX không thấy việc học thuật ngoài chi nhánh mình làm Head, GĐCN (N522 ⑪). Trước đây hai chỗ dùng hai luật nên số lệch. Mở một Head thì có thêm bài của môn chưa phân công GV mà Head đang giữ.
3. **Chip "Quá hạn của lớp" của GVCN có thể tăng** vì nay gồm việc của cả lớp như cột, trước chỉ việc của chính GVCN.
4. Bốn phép kiểm cũ đổi theo luật mới: `prLop1Lop` và `prRaLuong` (cách đếm chip), `xoaDuLieu` (trần xoá tài khoản 54 → 56 câu, thao tác hiếm), TD4-a (chụp lại 7 băm; so JSON 11 góc nhìn, chỉ câu gợi ý ở trên khác).

## Câu hỏi logic (K19)

| Câu | Trả lời | Phép kiểm |
|---|---|---|
| A2 · ai làm, có trùng việc không | "Tất cả" chỉ thêm việc con khi việc chính không còn trong danh sách | D71f-2 |
| B4 · việc chính xong, việc con còn | việc con vẫn hiện cho người quản lý | D71f-2 |
| C1, C3 · số trên dòng, số khi mở | bằng nhau ở hộp Chọn người, Hồ sơ GV, trang lớp | D71f-4, 7, 8 |
| E5 · Hoàn tác giao việc | quyền không đổi, chỉ câu báo nói đúng ai giao cho ai | D71f-11 |
| F3, F4 · quyền; người thôi dạy | chỉ thêm Case mà chính người xem đang giữ; người không có quyền sửa Case không đọc thêm | D71f-3 |
| H1 · mọi nơi một hàm tính | `donViDem`; trang lớp qua `quaHanKhoi`; Chọn người qua `soViecNguoiChon` | D71f-4, 6, 7, 8 |
| I2 · thử trên bản chép thật | mọi người × Của tôi, Tất cả: không mất dòng nào, chỉ thêm đúng nhóm nêu trên. Hộp Chọn người: 9 người xem, trước lệch 1 tới 17 cặp mỗi người, sau 0 | so khoá từng dòng |

## Tốc độ (bản chép, đo từng cái một, lần giữa của 9 lần)

| Người xem | Của tôi, trước → sau | Tất cả, trước → sau |
|---|---|---|
| GV | 64 → 64 câu · 51 → 59 ms | |
| TVV kiêm Admin | 29 → 36 câu · 20 → 26 ms (có thêm việc TVV) | 37 → 44 câu · 68 → 87 ms |
| Head | 83 → 83 câu · 137 → 151 ms | 102 → 102 câu · 315 → 342 ms |
| Head hai chi nhánh | 88 → 88 câu · 110 → 121 ms | 105 → 105 câu · 360 → 375 ms |
| Quản trị | 89 → 89 câu · 134 → 134 ms | 102 → 102 câu · 489 → 484 ms |

Hộp Chọn người: một lần dựng "Tất cả" rồi chia cho từng người, 105 câu, không thêm câu theo số người. `tocDo.run`: 99 mục đạt, không nâng trần nào.

## Đã kiểm

- `prDot71f` 12 ca, trước khi sửa đỏ cả 12. 218 tệp phép kiểm liên quan, chạy ở cả `c76808a57` và nhánh này: không lỗi mới. Các ca đỏ khi chạy lẻ từng nhóm (`sosV3`, `keHoachTest`, `prSos`, `prYt4`, `prOv12c`, `prOv13a`, `prDeploy`) đỏ y như vậy ở mã cũ.
- `tsc` máy chủ và web đạt. Máy kiểm trên `CotViecLop.tsx`: 1 "phải sửa" là báo nhầm (viền khi dùng bàn phím khai ở `index.css`). `index.css` chỉ thêm một dòng `.lcv-pb`.
- Mở màn một lần, tối, 1440 và 1280: hộp Chọn người, trang lớp, Hồ sơ GV › Việc quá hạn. Không tràn ngang.

## Chú thích `ponytail:`

- `hieuLuc.ts` `CHA_XONG_SQL`: năm loại việc có trạng thái một cột. Xử lý vi phạm, SOS và việc khung tính lúc đọc nên việc con của chúng, khi việc chính đã xong, chưa vào "Tất cả".

## Để bấm thử cuối

- Head: Công việc › Chọn người, mở ba người bất kỳ, số ở hộp bằng số khi mở.
- Người vừa TVV vừa Admin: Công việc có đủ Trao đổi với PH.
- GVCN: trang lớp, chip "Quá hạn của lớp" bằng số đỏ ở cột Công việc.
- Giao việc con từ việc của một HV: người nhận thấy tên HV ở dòng và ở tin.

## Sửa sau rà mã (31/12)
| Lỗi | Sau khi sửa | Phép kiểm |
|---|---|---|
| P2-1 · Head tự giao việc rồi giao việc con | "Tất cả" của Head chỉ có việc chính, việc con không thêm dòng; người khác xem thì vẫn thấy việc con | D71f-2 |
| P2-2 · Quản trị kiêm CX mở việc của một GV | đủ việc học thuật, số ở hộp và Hồ sơ GV khớp (N141); trang "Tất cả" giữ như trước 71f | D71f-13 |
| P3 · Head tự mở hồ sơ mình | có bài của môn chưa phân công GV, như người khác mở | D71f-14 |
| Thêm · TVV bỏ việc, GV rút tin | câu đọc của khung mang `th_rut`. Nhãn "Đã rút" và nút Hoàn thành chỉ đổi khi ghép với `daRutBaoPh` của 71k; đã chạy thử với đúng hàm đó: nút tắt, có nhãn | D71f-15 |
| Thêm · chữ hạn ở `mywork.ts` | câu gợi ý Xác nhận Case đã theo N480 ① từ 71f; lượt này sửa nốt chú thích cũ. Mô tả Case, Xác nhận PA không ghi hạn ở câu gợi ý | D71f-12 |

Đã kiểm: như phần "Sửa sau rà mã" ở `ban-giao-74.md` (một lượt chung).
