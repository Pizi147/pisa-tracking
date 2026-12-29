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

## Chờ chủ SP
1. Hộp Kết thúc học thêm một dòng "Bỏ hẹn Lộ trình mới, W2 JAN 2027" khi HV đang có hẹn. Khuyên: thêm.
2. TVV nhận tin khi HV của mình được hẹn Lộ trình mới, như Học tiếp. Khuyên: gửi.
3. GVCN xong "Nhận thông tin" thì 8 người nhận tin "đã xong". Khuyên: chỉ báo người giao.
4. Quay lại học nhiều HV một lượt: về lớp cũ ngay, không chọn được lớp, tuần. Khuyên: mở cùng hộp như một HV.
5. "Của BPXL" của Lead BPXL thêm việc giao tay của đội. Nay chỉ thấy khi chọn từng người. Khuyên: thêm, vì Lead đã được làm thay (N554).
6. Đổi GV thành "Chưa có": hộp thêm một dòng "6 Case vẫn ở [tên GV]". Khuyên: thêm.
7. Một việc ba tên: GV bấm "Xin hỗ trợ Head", Head thấy "Xin ý kiến", chuông ghi "Duyệt xin ý kiến". Khuyên: dùng "Xin ý kiến" ở mọi nơi.
