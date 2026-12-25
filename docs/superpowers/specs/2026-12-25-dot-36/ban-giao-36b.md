# Bàn giao · Đợt 36, phần 36b: chọn là lưu, Hoàn tác đổi lớp, ô dời lượt sau (N487 ③, A7, chờ quyết 3)

Nhánh `claude/dot-36b-chon-la-luu`. Không migrate, không đổi bố cục, không đường API mới.

## Đã làm
- **Việc 3, phân công GV:** ở góc Phân công GV và phần Phân công của panel lớp, ô trống chọn GV là lưu ngay. Dưới ô hiện "✓ Đã lưu · Hoàn tác"; lỗi thì hiện câu lỗi và Thử lại, ô giữ người vừa chọn. Đang lưu thì các ô của lớp đó khoá lại.
- Vẫn đi đường cũ (Nháp, nút Lưu, hộp hỏi ngày): đổi người đang dạy, bỏ trống, ô có lịch chờ đổi, chọn sai luật, lớp còn ô khác đang đổi dở, lớp có ô cũ nhiều người.
- **Việc 4, Bước tiếp:** đổi lớp rồi đóng, mở lại panel trong 15 phút vẫn có nút Hoàn tác, bấm là HV về lớp cũ. Quá hạn, hoặc HV đã đổi tiếp, thì không có nút. Hết hạn khi panel đang mở thì hiện lý do.
- **Việc 5, dời MT:** ô "Dời các lượt sau cùng số tuần" để trống sẵn. Tích thì hiện tuần cũ → tuần mới của từng lượt. Bị chặn vì tuần đã có MT sau thì ô vẫn còn để tích.
- **Sửa sau khi rà (26/12):**
  - Hoàn tác hai ô cùng lớp theo thứ tự nào cũng được. Nếu lần lưu sau đã đổi tiếp cùng một Case thì báo "Hoàn tác ô lưu sau trước", không đổi gì.
  - Hoàn tác mà làm phân công sai luật (ví dụ GVCN không còn dạy môn nào) thì báo lý do và không đổi gì. Chỉ kiểm khi lớp có lần đổi sau thao tác đó: lớp sai luật từ trước vẫn Hoàn tác về như cũ được.
  - Hoàn tác thì sổ nghĩa vụ ghi lại theo GV vừa trả về, không còn ghi GV vừa gỡ.
  - Panel lớp bỏ bản danh sách GV đang tải dở khi vừa lưu xong, để bản cũ không đè ô vừa lưu.
  - Hồ sơ HV (khung Tổng kết) và panel Sau thi cũng có nút Hoàn tác đổi lớp khi mở lại trong 15 phút.
- **Phép kiểm:** `prDot36b.tests.ts` (D36B-1 đến 12), `prDoiLuotSau.tests.ts` (DLS-8 đến 10). Chạy lẻ: `npm run build:server`, rồi `PISA_CHI_TEP=prDot36b,prDoiLuotSau node dist-server/server/src/tests/run.js`.

## [XM]
1. Đã làm 26/12: Hoàn tác hai ô cùng lớp theo thứ tự nào cũng được.
2. Đã làm 26/12: nút Hoàn tác đổi lớp ở hồ sơ HV và panel Sau thi.
3. Nút Hoàn tác khi mở lại có cả cho "Lộ trình mới" sang lớp khác ngay, vì cùng một đường đảo.
4. Panel lớp: khi không còn gì chờ lưu, hai nút Huỷ thay đổi và Lưu phân công nhường chỗ cho một nút "Xong". Kế hoạch chỉ nói không hiện nút Lưu.
5. Kế hoạch ghi đọc Bước tiếp "thêm 1 câu". Thực tế: không đổi lớp thêm 0, quá hạn thêm 1, còn trong 15 phút thêm 7 (phải so từng bảng mới biết đã ai đổi tiếp chưa).

## Biết, để nguyên
- Trong panel lớp, sau Hoàn tác, ô trống hiện "—" thay ô gõ tên tới khi bấm vào; có từ trước.
- Điền GVCN vào ô trống rồi Hoàn tác: GV đó còn là người theo dõi các việc đang mở của lớp tới khi lớp có GVCN khác. Đây là luật sẵn có (lớp chưa có GVCN thì giữ người theo dõi cũ), không phải do 36b.
- Panel lớp: mỗi lần lưu một ô tải lại hồ sơ lớp (5 lượt đọc), như lần lưu cũ. Lưu bốn ô thì bốn lần thay vì một.

## Câu trợ giúp nay thành sai (chưa sửa, PTA viết)
- `shared/huongDan/ql.ts` `ql-hvl-phan-cong` và `admin.ts` `ad-hvl-phan-cong`: "Lưu cuối dòng" chỉ còn đúng khi đổi người.
- `docs/cam-nang/noi-dung/head.mjs` "Phân công GV": "dòng lớp ghi Nháp. Bấm Lưu ở cuối dòng", như trên.
- `docs/cam-nang/noi-dung/bpxl.mjs` "Dời, xoá lịch MT": "MT sau tự dời theo nếu cần" sai; nay phải tích ô.

## Để bấm thử cuối
1. Head, góc Phân công GV: chọn liền ba ô trống của một lớp, tải lại trang vẫn còn; Hoàn tác ô chọn trước rồi ô chọn sau, cả hai đều được.
2. Bật "Thiếu GV", chọn GV cho ô thiếu cuối: dòng chưa biến mất, còn bấm được Hoàn tác.
3. Đổi người đang dạy: vẫn Nháp, Lưu, hộp hỏi ngày. Hai người cùng sửa một lớp: người sau thấy câu báo, lựa chọn còn nguyên.
4. Panel lớp FOU: chọn ô gộp L · R · G+V rồi ô P; dải GV đầu trang đổi theo.
5. TVV và Head: Học tiếp kèm đổi lớp, đóng, mở lại từ hồ sơ lớp › ⋯ › Kết quả thi thật, bấm Hoàn tác. Thử lại sau 15 phút: không còn nút.
6. BPXL: dời MT1 không tích, MT2 và MT3 đứng yên; dời tới tuần đã có MT2 thì bị chặn, tích ô thì lưu được, Hoàn tác trả đủ các lượt.
7. Mất mạng đúng lúc lưu một ô (máy chủ đã ghi, trang chưa nhận trả lời), bấm Thử lại: trang báo phân công vừa đổi, tải lại, ô đúng người vừa chọn, câu lỗi tự hết. Ô đó không có nút Hoàn tác, muốn bỏ thì chọn Bỏ trống rồi Lưu. Chưa sửa: muốn trả lại nút thì máy chủ phải nhận ra lần gửi trùng.
8. Lớp trống: chọn GV cho một môn, chọn chính GV đó làm GVCN, Hoàn tác ô môn: báo lý do và "Hoàn tác ô lưu sau trước". Hoàn tác GVCN rồi ô môn thì được.
9. TVV và Head: Học tiếp kèm đổi lớp, mở lại từ hồ sơ HV › Thi thật › Tổng kết và từ Công việc, bấm Hoàn tác. Để quá 15 phút khi khung đang mở rồi bấm: hiện lý do, nút biến mất.
