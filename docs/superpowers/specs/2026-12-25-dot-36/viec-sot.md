# Việc chủ SP đã bảo mà còn sót, việc chờ chủ SP (rà 25/12 23:35)

Chủ SP 25/12 23:20: "Rà lại nữa xem là có gì tôi bảo làm mà chưa làm không nhé, hay tôi chưa duyệt chưa quyết".
Đã rà: khoảng 700 tin chủ SP từ 14/12 tới 25/12 (gồm 100 tin gõ lúc phiên đang chạy), danh sách nợ PTA ghi từ 01/12. Cách kiểm: đọc mã ở main `dee480962`, chưa bấm web, không mở dữ liệu. Ý đang có trong Đợt 34, Đợt 35, khung v75 không liệt kê ở đây.

## A. Chủ SP đã bảo hoặc đã duyệt, chưa làm hoặc làm chưa đủ → Đợt 36

| # | Lời chủ SP | Web nay | Phải thành |
|---|---|---|---|
| A1 | 15/12, N239 ②: lớp thường cũng ghi Số lượng MT, lên FT thì MT mọc theo số đó | Lưới Thêm HV không có ô, dán Excel có số thì bỏ (`intake.ts:406`, `nhapHocVien.ts:210`), Sửa thông tin ẩn ô (`StudentManagePanel.tsx:195`), lên FT không lấy số cũ (`luatLoTrinh.ts:337`) | Lớp thường ghi được số (trống không tính là thiếu); mở lộ trình FT chưa có số thì lấy số của lộ trình lớp thường ngay trước |
| A2 | 15/12, N239 ④, chủ SP "Duyệt": HV thiếu MT so với số tối thiểu, hoặc MT rơi vào / sau ngày thi, thì báo Head | Chỉ HV đang có PA theo quy chế mới sinh việc "Xếp lịch MT" (`mocQuyChe.ts:10`) | HV FT nào thiếu cũng có việc, cùng lớp gom một dòng (N409); Head đã xoá MT thì không nhắc lại (XEP-MT-NHAC); không đếm hai lần với việc theo quy chế |
| A3 | 25/12, N480: phân công GV ở chỗ còn trống thì chọn là lưu, có Hoàn tác; đổi người đang dạy vẫn hỏi ngày và ô tích bàn giao | Vẫn Nháp → bấm Lưu (`GocPhanCongGv.tsx:51, 257`, `TeacherAssignPanel.tsx:177`) | Như lời chủ SP |
| A4 | BỎ (N487 ④): biểu đồ điểm Hồ sơ HV giữ ba tháng như nay | | Chủ SP nói tới trang Mock Test ở Hồ sơ Lớp: bảng theo tên HV, MT gần nhất, mở ra MT cũ → v75 phần 8 |
| A5 | 22/12: "đừng ghi 'khớp'" | Đang gõ ô tìm thì đầu trang Công việc hiện "Khớp: n…" (`HoTroHocVienTab.tsx:1032`), #3244 đưa trở lại | Bỏ chữ "Khớp:" |
| A6 | 25/12, N487 ⑥: "Phải gán TVV thôi, chứ head cũng chẳng làm việc với PH mà báo" | Việc báo PH của HV chưa có TVV rơi về Head, Head được mời báo PH; ở panel có lối "Gán TVV cho HV ›" nhưng sang trang khác (`PanelBaoPhTvv.tsx:153`); bảng Phối hợp ghi "Chưa có TVV — GVCN báo" (`BangPhoiHop.tsx:295`) | Head gán TVV ngay trong việc đó; gán xong thì việc báo PH sang TVV. Bảng ghi "Chưa có TVV". Không mời Head báo PH. Lead TVV (N76b) như nay |
| A7 | K5 (mọi đổi trạng thái có Hoàn tác) | Hoàn tác "Học tiếp" có đổi lớp mất khi mở lại trang (`buocTiep.ts:856`, `QuayLaiHoc.tsx:148`) | Mở lại vẫn Hoàn tác được |
| A8 | 24/12, N432: trả bài nhập nhầm về lớp cũ | Lệnh có trên main (#3439), mới chạy ở bản chép: trả 19 bài, 19 bài chỉ báo | Đã ghi bước vào `TRIEN_KHAI.md` 25/12, chạy cùng lần lên bản kế |
| A9 | 25/12, N470: gắn theo dõi đủ GVBM, GVCN, TVV | Xử lý vi phạm ghi tên họ ở ô Theo dõi mà tab Đang theo dõi không có dòng (`ban-giao-dot-33c.md` [XM] 1, 4 đến 7) | Panel và tab dùng một hàm; làm cùng phần Đang theo dõi của v75. ~~PTA quyết: không thêm chuông "Có kết quả"~~ Sai: chủ SP đã đồng ý CÓ tin này (N478 câu 21); làm ở 39d |
| A10 | 24/12, Đợt 27 | Sửa PA kèm Điều chỉnh / Thay PA / Mini Test không có Hoàn tác (theo bàn giao, chưa mở mã) | Làm cùng Kết quả PA của v75 |

Nhỏ, sửa cùng lúc: vừa xong hết việc mà đang lọc thì hiện "Không có việc nào khớp bộ lọc" (`HoTroHocVienTab.tsx:1258`, `DanhSachViec.tsx:330`) · nhập điểm lượt Final chỉ có điểm tổng hợp báo lỗi (`attempts.ts:514`), thử trên bản chép trước.

## B. Chủ SP đã trả lời 25/12 23:42 (N487)

- B1 Bảng Phối hợp SOS bỏ chữ "Đang ở … · tên người" (`BangPhoiHop.tsx:548`, `DongTuyenHs.tsx:14`) → Đợt 36.
- B2 Báo cáo PH in tên GV dạy: đúng như nay, không sửa.
- B3 Dời riêng một MT ở Kế hoạch Test: ô "Dời các lượt sau cùng số tuần" để trống sẵn (`HopKyNang.tsx:123`); tích thì hiện MT nào sang tuần nào → Đợt 36.
- B4 Admin có góc nhìn của tôi / của GV / tất cả ở Công việc → v75 phần 2.

## C. Chờ chủ SP xem hoặc tự làm

- Duyệt khung v75 (chưa gửi).
- `viec-sua-tay-25-12.xlsx`: 8 mục sửa ngay, 41 dòng hỏi trung tâm. Địa chỉ, SĐT ở Quản trị › Chi nhánh.
- Head đổi người Case 321, 1027. Mock Test 2 của một HV lớp UB FT 16: chọn lại tuần Writing (`plan.md` 11.x, ghi 18/12).
- `docs/pta/pta-da-quyet.md`: PTA tóm lại cho chủ SP xem.

## D. PTA tự lo, không hỏi

- 22 đề xuất giao diện của N270 (17/12) chưa trình: lọc lại trên v75, ý nào còn đúng thì đưa vào kế hoạch sau v75.
- Bảng việc sau v75 (`ke-hoach.md` của góp ý buổi họp) đã viết lại đủ 12 màn 25/12 23:55 (N488). Khung còn thiếu dòng "Việc khác với HV này" và mốc "MT 4.1": nhắc khi rà bản vẽ.
- Sổ Công việc: bảng "Từ hay gặp" thêm "nhóm", "vi phạm khác lần xử lý", đưa lên đầu (18/12).
- Khoảng 17 ý nhỏ PTA ghi mà chưa kiểm mã: `kq5.md` mục D, chép vào `docs/pta/ban-giao-pta.md` "Biết mà chưa làm".
