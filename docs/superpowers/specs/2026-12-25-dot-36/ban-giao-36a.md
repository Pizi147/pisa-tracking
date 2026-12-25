# Bàn giao · Đợt 36, phần 36a: Số lượng MT ở lớp thường, việc "Xếp lịch MT"

Nhánh `claude/dot-36a-so-luong-mt`. Không migrate, không đổi bố cục, không đường API mới, không đổi quyền ghi.

## Đã làm
- **Việc 1, Số lượng MT ở lớp thường:** Thêm HV (gõ và dán Excel) và Sửa thông tin HV của lớp thường có ô "Số lượng MT", 1–20, không bắt buộc. Trống thì không tính là thiếu thông tin. Ghi số không làm lớp thường mọc MT.
- Lên FT (chuyển một HV, hoặc chốt cả lớp ở Cuối khoá) thì lộ trình mới lấy đúng số đó và máy xếp đủ từng ấy MT. Lớp thường sang lớp thường thì giữ số; FT về lớp thường thì bỏ; FT sang FT như trước. Hoàn tác trả đúng số cũ.
- **Việc 2, việc "Xếp lịch MT":** HV đang học lớp FT mà số MT ít hơn Số lượng MT thì Head chi nhánh có việc "Xếp lịch MTn", nhóm Lịch MT, không hạn. Bấm vào mở Lịch MT tại chỗ. Xếp đủ hoặc giảm Số lượng MT thì việc tự hết.
- Không có việc khi: đã có việc xếp lịch theo PA, hoặc việc MT sau ngày thi (kể cả khi Head đã Bỏ qua); HV Tạm dừng, Lưu trữ, đã có kết quả thi thật, ngày thi đã qua; Head đã xoá hoặc huỷ MT.
- Cùng cách đếm với "Chưa đủ MT" ở Kế hoạch Test. Bộ demo: 19 HV, khớp từng lớp.
- Câu gợi ý nhóm Trao đổi với PH · Meeting: "không có Lead TVV thì Head gán TVV".
- **Phép kiểm:** `prDot36a.tests.ts` (D36a-1 đến 14). Chạy lẻ: `npm run build:server`, rồi `PISA_CHI_TEP=prDot36a node dist-server/server/src/tests/run.js`.

## [XM]
Không có câu nào phải chờ chủ SP. Các chỗ kế hoạch không nói, đã chọn cách ít đổi nhất:
1. Ngày thi (dự kiến hoặc thật) đã qua thì không có việc, vì không còn gì để xếp.
2. MT kế = số MT lớn nhất còn hiệu lực + 1.
3. HV ghi danh hai lớp FT cùng lúc: một việc, theo lớp mới nhất. Có thêm lớp thường thì việc vẫn ở lớp FT.
4. Tên việc là "Xếp lịch MT3 · Tên HV", không phải "… cho Tên HV" như kế hoạch: viết "cho" thì dòng Công việc hiện lặp hai lần cùng một câu.

## Biết, để nguyên
- Việc xếp lịch theo PA (`moc:`) vẫn viết "Xếp lịch MTn cho Tên HV", nên theo mã thì dòng của nó còn lặp như trên. Có từ trước; bộ demo không có dòng nào để xem.
- HV đổi chi nhánh khi đang có PA chờ MT kế: việc xếp lịch theo PA vẫn ở Head chi nhánh cũ, vì việc đó tính chi nhánh theo lớp của MT cũ. HV vẫn có đúng một việc, nhưng Head chi nhánh mới không thấy. Có từ trước; việc mới không thêm dòng thứ hai để khỏi trùng. Muốn đúng thì sửa cách `moc:` tính chi nhánh (`mocQuyChe.ts`), nên làm PR riêng.
- Việc "Xếp lịch MT" này chưa giao được cho người khác, như PTA đã quyết.
- `GET /my-work` "Của tôi" không gắn `khanDuoc`, còn đường có `cuaToi=` thì có (`routes/index.ts`, tệp của 36c). Có từ trước.
- `POST /students/:id/cycles` không nhận Số lượng MT. Web không gọi đường này.

## Câu trợ giúp nay thành sai hoặc thiếu (chưa sửa, PTA viết)
- `shared/huongDan/ql.ts` `xep-lich-moc`: "Khi có" chỉ nói PA chờ MT; nay HV FT thiếu MT cũng có việc này, và việc đó không có Bỏ qua.
- `shared/huongDan/tvv.ts` dòng 66 và 558: "Lead TVV báo, không có thì Head" lệch với câu gợi ý mới "không có Lead TVV thì Head gán TVV".

## Để bấm thử cuối
1. Admin, lớp thường › Thêm HV: gõ một HV có Số lượng MT, dán Excel vài HV có và không có số. Mở Sửa thông tin HV: thấy đúng số, xoá trống lưu được.
2. Head: chuyển HV đó lên lớp FT, Lịch MT có đủ số lượt. Hoàn tác: HV về lớp cũ, số còn nguyên.
3. Head, Cuối khoá lớp FOU: chốt cả lớp lên FT với ba HV số khác nhau; mỗi HV đúng số MT của mình.
4. Head, Công việc › nhóm "Chưa có hạn": bấm dòng nhiều HV thì mở ra từng HV; bấm một HV thì mở Lịch MT tại chỗ, bấm "Áp lịch" thì việc rời danh sách và số đếm giảm một. Bấm Hoàn tác thì việc về lại.
5. Head giảm Số lượng MT của một HV đang thiếu xuống bằng số đã có: việc tự hết.
6. GVCN, GV bộ môn, TVV: không thấy việc này. CX và Lead TVV: thấy ở "Tất cả", chỉ xem.
7. Head bật "Chưa đủ MT" ở Kế hoạch Test, so với số HV ở Công việc: bằng nhau theo từng lớp.
