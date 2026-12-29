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

## Chờ chủ SP
1. Hộp Kết thúc học thêm một dòng "Bỏ hẹn Lộ trình mới, W2 JAN 2027" khi HV đang có hẹn. Khuyên: thêm.
2. TVV nhận tin khi HV của mình được hẹn Lộ trình mới, như Học tiếp. Khuyên: gửi.
3. GVCN xong "Nhận thông tin" thì 8 người nhận tin "đã xong". Khuyên: chỉ báo người giao.
4. Quay lại học nhiều HV một lượt: về lớp cũ ngay, không chọn được lớp, tuần. Khuyên: mở cùng hộp như một HV.
