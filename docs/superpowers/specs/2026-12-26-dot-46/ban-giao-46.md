# Bàn giao · Đợt 46: lỗi có sẵn còn lại quanh Công việc, dọn mã chết

Nhánh `claude/dot-46-loi-con-lai`. Không migrate, không đổi bố cục, quyền, luật, không đường API mới. Phép kiểm: `prDot46` (D46-1 đến 11).

## Đã làm
- **1** Việc "Xếp lịch MTn" theo Head của lớp HV đang học khi HV đổi chi nhánh. Cùng chi nhánh hoặc không còn lớp: như cũ. Trước khi sửa, việc này không ai thấy.
- **2** Tên việc "Xếp lịch MT3 · Tên HV".
- **3** Bản Việt đã đúng từ Đợt 25c ("W3 SEP, W4 SEP"). Bản Anh còn "from , W4 SEP", dòng Đổi GV còn chữ "từ" cụt: đã sửa.
- **4** Đã đúng: ô đang chọn ghi "Tạm dừng" (64 px, chỗ 90 px) ở 1440 và 1280, danh sách thả xuống đủ chữ "Tạm dừng / Kết thúc học".
- **5** Đã đúng từ Đợt 12: sang Lưu trữ giữ lớp và chữ tìm, Quay lại còn nguyên. Có ảnh và phép kiểm.
- **6** Gõ "MT0" ra cả L R W. **7** Lớp hết việc vẫn giữ tên ở ô lọc.
- **8** Nhóm Chuyển lớp: xong một HV thì số HV giảm (3 → 2), hoàn tác thì tăng lại, ✓ chỉ khi mọi HV xong.
- **9** HV chưa có TVV: Tuyến ghi "TVV trao đổi với PH", người "Chưa có TVV" hoặc "TVV đã nghỉ". **10** Nhóm Chuyển lớp cũng ghi "TVV đã nghỉ".
- **Mã chết:** xoá `BangPhoiHopHoSo`, `KhoiLuot`, `DongViecHoSo`, `DongTuyenHs`, `chuTomTuyen`, `HanTomTuyen`, ba chữ Anh. Không tệp nào import chúng. Giữ `TuyenTaiHs` (hồ sơ HV, lớp còn dùng). Phép kiểm D36C-12 soi `chuTomTuyen` nên bỏ theo.
- Bản chép dữ liệu thật: 166 góc xem, 12.768 việc, trước và sau trùng hoàn toàn, 0 việc đổi Head (39 cùng lớp, 3 khác lớp cùng chi nhánh). TD4-a không đổi băm.

## [XM]
1. Ý 3: tuần đứng đầu dòng, không có chữ "vào" như kế hoạch ghi, vì N126 ⑪ đã bỏ chữ này.
2. Ý 8: mỗi lần lưu một HV trong nhóm tải lại danh sách một lần (1 GET, như Đợt 36c lúc gán TVV). Hoàn thành chung n HV vẫn 1 GET.
3. Không màn nào còn nút thêm bước phối hợp vào lượt SOS, `POST /attempts/:id/phoi-hop-sos` không ai gọi. Giữ, vì phép kiểm quyền đang dùng.

## Biết, để nguyên
- `PhoiHopSosSection.tsx`: các thành phần giao diện trong tệp cũng không ai gọi, chỉ còn dùng kiểu. Ngoài danh sách đợt này.
- Tải lại trang (F5) khi lớp đang lọc không còn việc nào, cả việc đã xong 30 ngày: ô lọc ghi "Một lớp".
- HV đổi lớp cùng chi nhánh: dòng "Xếp lịch MTn" vẫn ghi lớp của MT cũ.
- Tab Ý thức của lớp, Head xem: HV chưa có TVV chuyển từ "Chờ bạn trao đổi với PH" sang nhóm đang chờ. Việc "Gán TVV" vẫn ở Công việc.
- Khi GVCN chọn bước SOS vẫn ghi tên Head (`chonBuocSos.ts:63`). Hồ sơ HV vẫn hiện nút "Ghi kết quả" cho Head (`DongYtHv.tsx`).

## Câu trợ giúp nay sai
- Không có. `shared/huongDan/tvv.ts:373` thiếu cách gán TVV ngay ở việc, đã ghi từ 36c.

## Để bấm thử cuối
1. HV đổi chi nhánh khi PA chờ MT kế: Head mới thấy việc, Head cũ hết.
2. TVV, nhóm Chuyển lớp 3 HV: xong từng HV, Hoàn tác, Hoàn thành chung. Xong lần lượt thì dòng về một HV rồi mới ✓.
3. Head, HV chưa có TVV: Tuyến ghi "Chưa có TVV", vẫn mở và gán được.
