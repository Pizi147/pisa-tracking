# Bàn giao · Đợt 33c: người theo dõi (N470)

Nhánh `claude/dot-33c-nguoi-theo-doi`. Máy chủ, một nhãn vai, chữ hướng dẫn. Không migrate, không đổi bố cục.

## Đã làm
- Bảng luật ở một chỗ (`theoDoiMacDinh.ts`): thêm cột TVV, BPXL; SOS thêm GVBM lớp HV đang học. Vẫn tính khi đọc, không ghi dòng theo dõi.
- Panel và tab Đang theo dõi đọc hai đường, cả hai đã sửa: panel (`giaoViec.ts`, `sosCha.ts`, `tuyenChinh.ts`), tab (`LE_CTE`, khối việc khung, `sosMacDinh`, `viPhamMacDinh`).
- GVBM, TVV đang giữ một bước của SOS hoặc vi phạm: không có thêm dòng theo dõi tuyến đó.
- Tự bỏ theo dõi: không tự hiện lại, ở vai mới cũng vậy.
- BPXL đọc được việc Xếp lịch MT của chi nhánh khi việc đã giao người khác; chỉ đọc. Bàn giao vẫn 403.
- Panel ghi nhãn "BPXL" ở ô Theo dõi. Hướng dẫn: TVV, GV, BPXL thêm câu; quản lý thêm mục "Ai theo dõi việc"; tiếng Anh ở `hdChu2111.ts`.
- Phép kiểm: `prDot33c.tests.ts`, 33c-1 đến 33c-6. Hai phép kiểm ghi luật cũ đã đổi theo N470: SOSC-6 (người theo dõi SOS), TUYEN0-1 (TVV xong bước cuối của vi phạm thì tuyến ở Vừa xong, như GVCN).
- Trần `tocDoDuong.ts`: nâng đúng chỗ đo tăng, mỗi trần có số trước → sau.

## Số đo trên seed (trước → sau, lượt gọi thứ hai)
`/my-work`: thêm 0 câu, thêm 8 dòng đọc, số việc không đổi với mọi người. Lần đọc đầu của một tiến trình thêm một câu (bảng phân công GV, sau đó nhớ).

"Dòng trên màn" đếm như tab hiện: việc con đã nằm trong một dòng tuyến thì không đếm lại.

| Đang theo dõi | Câu | Dòng trên màn |
|---|---|---|
| Head · GĐCN · GVCN | 20 → 20 · 21 → 21 · 21 → 21 | không đổi |
| GVBM (9 người có đổi số câu) | 6–20 → 7–20 | 2 người +1, còn lại không đổi (dòng Trao đổi với PH rời nay nằm trong dòng SOS) |
| TVV (6 người) | 5–14 → 8–26 | 5 → 10 · 5 → 11 · 0 → 1 · 0 → 1 · hai người vẫn 0 |
| Admin · BPXL | 11 → 11 · 14 → 15 | không đổi (seed không có Xếp lịch MT đã giao) |

## [XM]
1. Tin "Có kết quả" của Trao đổi với PH, Tình hình học tập, Meeting chỉ tới người phụ trách và người có dòng theo dõi lưu sẵn. Người theo dõi mặc định (Head, GĐCN, GVBM, nay cả TVV) không nhận, có từ trước. Kế hoạch ghi "vẫn gửi" nên giữ nguyên.
2. Tin đổi hạn, đổi người và việc chính xong / dừng có gửi người mặc định, nên TVV, BPXL mới vào sẽ nhận thêm các tin này.
3. Người giữ việc con của Chuyển lớp, Đổi GV vẫn là người theo dõi việc chính (L04a). "Đang giữ bước thì không theo dõi" chỉ áp cho SOS và vi phạm.
4. Xử lý vi phạm, Đã thực hiện: panel ghi Head, GVBM, GVCN theo dõi mà tab của họ không hiện. Lệch có từ trước; 33c chỉ thêm dòng tab cho TVV.
5. Head, GVCN giữ một bước SOS: ô Theo dõi của panel vẫn có tên, tab thì không có dòng. Lệch có từ trước.
6. GVBM lớp đích ở Trao đổi với PH của Chuyển lớp: panel có, tab không. Lệch có từ trước.
7. Bỏ theo dõi cả tuyến từ tab không ghi vào từng việc, nên panel có thể vẫn ghi tên người đó. Có từ trước.
8. Trao đổi với PH trong SOS vẫn là dòng rời ở tab khi người đó không theo dõi SOS (đang giữ bước khác, hoặc đã bỏ).
9. Đổi GV: việc không gắn HV nào nên không có TVV. Chuyển lớp nhiều HV có thể có nhiều TVV; mỗi TVV thấy tên mọi HV trong lượt (vốn xem được HV cả chi nhánh).
10. Việc "Lần xử lý bị trả lại" thuộc nhóm vi phạm nên TVV cũng theo dõi.
11. Người theo dõi mới đọc được bình luận trong hệ việc (N220).
12. Công cụ, không thuộc 33c: trên Linux `npm run check` in thiếu phần cuối của log `chayNhom` (mất dòng tổng số phép); số thật xem ở `dist-server/data/lan-cuoi.json`.

## PTA sửa khi rà
TVV đang giữ Trao đổi với PH và đã giao Xếp lịch họp của cùng lần xử lý cho người khác: việc đã giao biến khỏi Đang theo dõi (trái N287). Nay chỉ ẩn việc theo dõi mặc định; phép 33c-3b, bỏ phần sửa thì đỏ.

## PTA thử trên bản chép
`mig.sqlite` không có ở máy cloud; số đo trên là seed. Đo lại `/my-work/theo-doi` của một TVV nhiều HV và một GVBM nhiều lớp.

## Để bấm thử cuối
1. TVV: tab Đang theo dõi có SOS của HV mình khi TVV không giữ bước nào; mở ra chỉ xem.
2. TVV làm xong Trao đổi với PH của SOS: dòng SOS chuyển từ "Của tôi" sang Đang theo dõi.
3. GVBM: có SOS của HV lớp đang dạy; nhận mô tả Case của SOS đó thì dòng theo dõi biến mất.
4. Head đổi TVV của HV: người cũ hết dòng, người mới có dòng ngay.
5. Head giao Xếp lịch MT cho GV. BPXL chi nhánh thấy ở Đang theo dõi, mở được, không có điểm hay Case. BPXL chi nhánh khác không thấy.
6. TVV bấm Bỏ theo dõi rồi tải lại trang: dòng không hiện lại.
