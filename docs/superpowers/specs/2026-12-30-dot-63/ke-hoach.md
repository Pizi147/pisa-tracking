# Đợt 63: sửa lỗi thấy khi bấm thử Đợt 61, 62 (30/12)

Bốn nhóm bấm thử trên main `6671bbbc4`, dữ liệu bản chép 25/12. Không luật mới, không đổi bố cục. Nhánh gộp `claude/dot-63`. Tốc độ + compute: không thêm lượt mạng ở `/my-work`, chuông; trần giữ nguyên.

## 63a · Tin và ngày khi HV đổi trạng thái (Opus 5.6 · high; phương án B Sonnet 5.6 · high)
1. **Kết thúc học một HV: chuông không hiện tin** (N553). `platform/thongBao.ts` lọc mọi tin của HV đã kết thúc. Chỉ miễn cho chính tin Kết thúc học (và tin "Đã huỷ hẹn" sinh cùng lúc, N555); mọi tin khác của HV đó vẫn ẩn. Kết thúc lớp có HV SOS: 15 tin "Xong · SOS" không được hiện ra. Số trên chuông, `tinChuaDoc`, danh sách cùng một câu.
2. **Ngày sai vẫn lưu thành hôm nay** (K5). Hộp Tạm dừng / Kết thúc học: gõ ngày sau hôm nay, ô báo lỗi mà nút vẫn lưu với ngày cũ. Sửa ở gốc cho mọi ô ngày cùng kiểu (`HopTamDungKetThuc`, `PanelSauThi`, `KhungThiThat`, `PanelLoTrinhMoi`, tìm thêm chỗ dùng `ONgay` có `toiDa` / `tuToi`): ô đang lỗi thì không lưu, đưa con trỏ về ô. Máy chủ cũng từ chối ngày sau hôm nay.
3. **Tin của hẹn không ghi tuần** (N543): Quay lại học, Lộ trình mới, Học tiếp hẹn tuần sau: câu trên chuông nói "từ W2 JAN". Làm ngay thì như cũ. Bản Anh kèm theo.
4. **Tới tuần chuyển lớp báo lần hai** (N543 ①): ai đã có tin "Sắp nhận" hoặc tin của hẹn thì tới tuần không nhận "chuyển vào lớp" nữa; người chưa có thì vẫn nhận. Cả Chuyển lớp và Học tiếp sang lớp khác.
5. **Tin Tạm dừng, Quay lại một HV của GVCN, BPXL** (N539 ⑳): ghi lớp, bấm mở hồ sơ HV như tin của GV khác, TVV.
6. **Huỷ hẹn rồi Hoàn tác:** TVV còn tin "đã bỏ chọn bước tiếp", mỗi lần thêm một tin. Hoàn tác thì gỡ tin đó (`loTrinh/thiThat.ts` đã làm ở một đường).
7. **Đổi hẹn từ lớp A sang lớp B:** GVCN lớp A còn tin "Học tiếp, lớp A". Chưa đọc thì gỡ, đã đọc thì có tin huỷ.
8. **Hoàn tác lần đổi hẹn sau làm mất tin Cập nhật của lần đổi trước:** trả lại đúng tin đó.
9. **Đổi tuần khi GVCN chưa đọc tin:** việc đổi hạn 17/01 mà tin còn ghi hạn 10/01. Tin chưa đọc theo hạn của việc.
10. **Chữ:** Lộ trình mới ghi "Môn học", Học tiếp ghi "Kỹ năng học". Dùng một tên: "Kỹ năng học" (K6).

## 63b · Quyền xem, Công việc, trang lớp cũ (Opus 5.6 · high; phương án B Sonnet 5.6 · high)
1. **Lớp cũ kẹt mãi vì bài quá 30 ngày** (N550, N484). GV cũ còn bài chưa chấm quá 30 ngày: Công việc không còn việc chấm mà "Lớp từng dạy" vẫn giữ lớp, trang ghi "còn xem tới khi xong việc cũ". `conBaiCham` phải hỏi cùng luật với việc chấm ở Công việc: bài quá 30 ngày không còn là việc của GV cũ, lớp rời mục. Bài vẫn ở khối "Chưa chấm đủ" của Head, Admin, GVCN.
2. **Head chuyển bài quá 30 ngày cho GV đang dạy** (N225): nay báo "Nhóm bài này đã chấm xong" dù chưa có điểm. Cho chuyển được; câu báo chỉ hiện khi thật sự đã đủ điểm.
3. **Admin mở việc Xác nhận cấp bậc đã xong của người khác** (N539 ⑯): thấy đủ nút, ghi chú, Lưu, bấm mới bị từ chối. Mở dạng chỉ đọc. Máy chủ trả cờ, web không tự suy vai. Rà luôn các panel khác mở từ Đã xong của Admin có cùng lỗi (Bước tiếp, Thi thật, Vi phạm, Báo PH, Chấm bài).
4. **Số ở hộp "Chọn BPXL" của Lead BPXL** (N141): bằng đúng số việc thấy khi chọn người đó, gồm việc giao tay.
5. **Lớp đã kết thúc** (N71, N550): đầu trang "SOS 2 HV" mà tab Tình hình học tập, Ý thức ghi "Lớp chưa có học viên". Hai tab hiện HV từng học tới lúc lớp kết thúc, chỉ xem. Người chỉ xem không thấy "Báo tình hình", "+ Vi phạm", "Khai cấp bậc".
6. **BPXL bấm số SOS ở dòng lớp:** lọc xong thì lớp đó mở sẵn.
7. **Lead TVV chọn TVV tại dòng:** dòng giữ chỗ tới khi tải lại trang.
8. **Đổi người chấm W1, W2:** chọn xong một bài, hộp không đóng khi còn bài khác trong nhóm.
9. **Số ở Đã xong** (Admin): nút "Của GV", "Tất cả" và đầu trang đếm việc đã xong theo mục đang chọn, không đếm việc chưa xong.
10. **Chữ:** tin huỷ lịch đổi GV mở đầu "Đã huỷ", không "Dừng hẳn". Link việc ngoài phạm vi: một câu "Việc này ngoài phạm vi của bạn." ở mọi loại việc, mã 403, 404 giữ nguyên.

## 63c · Điểm, Case, Tuyến (Opus 5.6 · high; phương án B Sonnet 5.6 · high)
1. **Xoá trắng điểm của HV đã ra SOS** (N539 ⑦, N541, K5). SOS về tạm và rút việc là đúng luật, nhưng web không nói gì và không có Hoàn tác. Xoá điểm cũng có Hoàn tác như lưu điểm (trả điểm, SOS, việc, tin, Case, PA) và câu báo "SOS về tạm" khi lần xoá đó làm SOS hết chốt. Cả Lịch Test, phiếu HV, khung Chấm bài.
2. **GV Hoàn tác điểm khi Head đã viết mô tả Case** (N539 ⑦): Case bị rút vào lịch sử, GV chỉ thấy "Đã hoàn tác". Case đã có người khác viết thì giữ mở và câu báo nêu tên Case, như Case có PA.
3. **Bấm kỹ năng khác ở khối Tuyến** (N552): dòng của kỹ năng đó trong danh sách sáng lên, như khi bấm nút kỹ năng đầu khung. Cả khung nhiều HV.
4. **Kết quả PA lỡ xoá** (N539 ⑥): mở lại từ Công việc vẫn thấy dòng Khôi phục, dù form đang mở.
5. **Dời lịch một kỹ năng ở Lịch Test** (K5): có Hoàn tác, trả đúng tuần, trạng thái, việc và tin. Dùng lại đường Hoàn tác dời MT đang có.
6. **Kỹ năng "Đã huỷ" dời vào đúng tuần đó** (N38 "kể cả cùng tuần"): cho dời. Kỹ năng còn đang xếp thì vẫn báo chọn tuần khác.
7. **Chữ:** điểm sau Case một tên "Đánh giá band điểm" (N547) ở mọi nơi · hộp Speaking một tên "GV chấm" · gợi ý nhận xét Task 1 không nhắc "Task 2" · thẻ chờ Head không hiện chữ thô "[MT3] … [SOS 2]".
8. **Hình:** "GVCN meeting với HV" ở Tuyến không xuống dòng ở 1440, 1280 khi tên GV dài (tên GV rút gọn trước) · SOS đang tạm thì đầu khung vẽ kiểu tạm như Lịch Test · nút nổi góc phải không che "Còn n bài", "Bỏ nhận" ở dòng cuối.
9. **Số buổi gõ 2.5** (K5): báo tại ô "Nhập số nguyên", không lặng lẽ lưu 2.

## 63d · Chuyển lớp, Báo cáo PH, tài khoản, bảng lớp (Opus 5.6 · high; phương án B Sonnet 5.6 · high)
1. **Head "Dừng việc" ở việc chính Chuyển lớp / Đổi GV** (N167: "Bỏ = Dừng hẳn cả tuyến + Mở lại, lệnh còn"). Nay chỉ việc chính "Đã bỏ", Bàn giao, Trao đổi với PH, Nhận thông tin vẫn mở. Dừng thì mọi việc con chưa xong dừng theo, câu hỏi nêu số; Hoàn tác, Mở lại trả đủ. Quyết định chuyển lớp vẫn chạy như luật. Chuyển thêm HV cùng ngày, cùng lớp sau khi đã dừng tay: việc mới có việc chính đang mở, không chui vào việc chính đã dừng.
2. **GV viết xong Báo cáo PH thì việc biến mất** (K8, N251, N278 ①): Đã xong có dòng đó, mở ra đủ nội dung, đường dẫn cũ mở được.
3. **Lưu HV cuối của phần cuối** (`TabBaoCaoPh.tsx:675`, `:798`): đóng khung bằng "Xong phần của bạn", không quay về HV đầu, không mời "Phần tiếp" đã đủ; dòng ở danh sách thành ✓ ngay, không chờ tải lại.
4. **Xoá tài khoản GV rồi Hoàn tác / Khôi phục** (N69 ②): việc giao tay trả về GV như Case, PA; ai đã nhận hoặc sửa tiếp thì giữ nguyên.
5. **Bảng Học viên ở Hồ sơ lớp thường, 1440 và 1280** (K9): điểm Progress không tràn ô, nút ⋯ không ra ngoài khung; lớp FT ở 1280 "6.5 · KCK" không chạm cột Kết quả.
6. **Chữ, hình nhỏ:** Hoàn tác số lớp khi người khác vừa sửa: "[Người] vừa đổi thành 127, không hoàn tác được", màn hiện số mới · "Đã xoá đợt Đợt W5 DEC" lặp chữ · Kết thúc lớp chỉ hỏi một lần · hộp xoá tài khoản ghi đúng chỗ khôi phục "Tài khoản › Đã xoá" · email dài ở Quản trị › Tài khoản không gãy giữa chữ · "Xếp lịch" ở Hồ sơ lớp không rớt dòng, bỏ vạch lẻ · Đổi người cả việc Báo cáo PH: nhóm "Đang dạy lớp" như hộp từng HV.

## Chờ chủ SP
1. Hộp Kết thúc học thêm một dòng "Bỏ hẹn Lộ trình mới, W2 JAN 2027" khi HV đang có hẹn. Khuyên: thêm.
2. TVV nhận tin khi HV của mình được hẹn Lộ trình mới, như Học tiếp. Khuyên: gửi.
3. GVCN xong "Nhận thông tin" thì 8 người nhận tin "đã xong". Khuyên: chỉ báo người giao.
4. Quay lại học nhiều HV một lượt: về lớp cũ ngay, không chọn được lớp, tuần. Khuyên: mở cùng hộp như một HV.
5. "Của BPXL" của Lead BPXL thêm việc giao tay của đội. Nay chỉ thấy khi chọn từng người. Khuyên: thêm, vì Lead đã được làm thay (N554).
6. Đổi GV thành "Chưa có": hộp thêm một dòng "6 Case vẫn ở [tên GV]". Khuyên: thêm.
7. Một việc ba tên: GV bấm "Xin hỗ trợ Head", Head thấy "Xin ý kiến", chuông ghi "Duyệt xin ý kiến". Khuyên: dùng "Xin ý kiến" ở mọi nơi.
8. Xin chốt Case bị Head từ chối: GV phải gõ lại hết điểm, tiêu chí. Khuyên: Case giữ nội dung đã gửi và ghi lý do từ chối, GV sửa rồi gửi lại.
9. Một Case mở hai form (Kết quả và PA mới): nút Lưu ở chân khung là của Kết quả. Khuyên: chân khung đi theo form đang gõ.
10. Dừng việc chính Chuyển lớp: HV vẫn chuyển lớp khi tới tuần (luật N167). Khuyên: hộp Dừng hỏi thêm "Huỷ luôn việc chuyển 2 HV?".
11. Kết thúc học thì việc "Nhận thông tin HV mới" vẫn đỏ ở GVCN, BPXL (Tạm dừng thì đã đóng). Khuyên: đóng luôn, Hoàn tác thì trả lại.
12. Xoá tài khoản GV: hộp nói 5 việc trong khi GV có 9; Head không biết việc nào thành chưa có người. Khuyên: hộp ghi đủ, Head nhận một tin.
13. Báo cáo PH chỉ có một chữ nhận xét, chưa chấm tiêu chí nào, vẫn tính là đủ. Khuyên: giữ cách tính, chỉ ghi rõ HV nào, ô nào thiếu.
14. Chương trình lặp 6 tuần: lớp đang ở tuần 6 mà trang Test ghi "Tuần này không có Test"; lớp KET cũng không có lượt nào. Hỏi: Checkpoint do GV tự mở, hay hệ thống tự xếp?
15. Head thêm đợt Báo cáo PH: GV không có tin. Khuyên: gửi một tin.
16. Nút tròn ở góc phải dưới che "Còn n bài", "Bỏ nhận" của dòng nằm dưới nó khi cuộn giữa trang. Muốn hết phải đổi chỗ nút. Khuyên: thu nhỏ nút khi đang cuộn, làm mockup trước.
17. Khối "Bài quá 30 ngày": Head chuyển được bài cho GV khác ở dòng việc, chưa có ô ngay trong khối. Khuyên: thêm ô đổi người.

## Để bấm thử cuối
Gom ở mục cùng tên của `ban-giao-63a.md`, `63b`, `63c`, `63d`.

## Để sau (thấy khi làm, chưa sửa)
- Hoàn tác hồ sơ cá nhân, tài khoản, thông tin HV, Lịch Test khi người khác vừa sửa còn báo "chữ của bạn chưa lưu": đổi sang `cauHoanTacTrung(e)`, mỗi chỗ một dòng.
- Hồ sơ, Sửa cả lớp, Thêm HV, Lịch sử còn ghi "Môn học", Lộ trình mới và Học tiếp ghi "Kỹ năng học".
- Khung Báo cáo PH đã xong có hai nút "Đóng".
- Hẹn đổi qua lại giữa giữ lớp và sang lớp khác rồi Hoàn tác: người nhận còn thêm tin "Dừng hẳn · Chuyển lớp".
- Tài khoản › Đã xoá: nút Khôi phục sát mép phải khung.
- Nâng cấp người thử gợi ý, chưa làm: lớp vừa tạo có nút thêm HV ngay ở chỗ trống · nút Học tiếp hẹn tuần sau ghi rõ tuần · tin "Đã duyệt một phần" ghi phần bị từ chối · hộp MT của BPXL nói lý do ở "Không xếp được".
