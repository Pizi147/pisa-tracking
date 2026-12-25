# Đợt 34 · Sửa nút "?" cho đúng màn, gom lỗi nhỏ thấy khi làm manual và rà Đợt 32

Nguồn: phiên manual (#3498), "Thấy thêm, không sửa" của 32f (#3497), [XM] của 32b (#3496). Gom 25/12 tối.
**Chờ chủ SP bấm thẻ cloud (25/12 tối)**; cả Đợt 33 đã vào main (Đợt 33 đã đổi chữ ở `shared/huongDan/*.ts`). Trước khi sửa: đọc lại từng dòng dưới đây trên main mới, dòng nào hết đúng thì bỏ và ghi vào tệp bàn giao.
Model: Opus 5.6 · medium, phương án B Sonnet 5.6 · high. Không migrate. Không đổi bố cục, không cần mockup.

## Phần 1 · Nút "?" (chỉ sửa chữ ở `shared/huongDan/*.ts`, cả VI và EN)

**Chung (`chung.ts`)**
- Việc được giao: ghi "Bấm Hoàn thành", "Bấm Mở lại". Màn là dấu tròn **Chưa hoàn thành**, bấm lại để mở; không có nút Mở lại.
- Lọc việc: ghi "Tab Đang theo dõi". Màn là cột trái. `ql.ts`, `admin.ts`, `bpxl.ts` cũng tả tab cũ.

**GV (`gv.ts`)**
- Đổi người phụ trách Case ghi GVCN đổi được. Chỉ Head đổi được.
- Hạn ghi 5 ngày ở xử lý vi phạm, thêm PA, đề xuất chuyển lớp, chờ Head duyệt. Thật là 3 ngày.
- Mô tả Case, chuyển lớp, đổi GV ghi Case, PA sang GV mới ngay. Thật là GV cũ ghi xong kỳ cuối (N140).
- Ý thức HV còn "trong 30 ngày".
- Tên nút sai: [Vắng] (màn **Vắng → …**), [Xác nhận] ở khai bậc (**Lưu · n HV**), [Tuần bắt đầu] (**Từ tuần**), Bàn giao (**Xác nhận · 1 HV**), Xác nhận xử lý (**Xử lý vi phạm**, **Lưu xử lý**). Phối hợp SOS, tình hình ghi nút, màn là dấu tròn.
- Xoá Case: GV chỉ có **Đề nghị Head xoá Case**.
- Vi phạm: chưa nói nhắc nhở khác vi phạm thế nào.
- Chấm chéo ghi **Giữ mô tả đang có**; Báo cáo PH ghi sai tên tab ở lớp FT.

**TVV, CX (`tvv.ts`, `cx.ts`)**
- Báo PH về vi phạm ghi 5 ngày. Thật là 3 ngày. Còn tả khối gọi [Phụ huynh] không có trên màn.
- Báo PH về Meeting tả [Ghi KQ], [Ghi kết quả], ô [Nội dung], [Hoàn thành]; đổi hạn tả [Sửa hạn], [Thao tác phụ]. Màn: bấm ô **Hạn**, **⋯ › Bỏ việc…**.
- HV chưa có TVV ghi Head giữ. Thật là Lead TVV trước.
- Tạm dừng ghi chỉ Head mở lại. TVV mở được.
- Thi thật, bước tiếp, bổ sung hồ sơ: nút thật là **Lưu**; bước tiếp có ba lựa chọn **Kết thúc · Học tiếp · Lộ trình mới**.
- Chốt ngày thi không còn là việc (N108); Xem việc còn nhóm cũ; Thi tháng tả dải số không còn.
- Sửa HV là **⋯ › Sửa thông tin**; thêm lớp là **+ Lớp**; Báo cáo PH của lớp là tab **Báo cáo**, lớp FT là **Báo cáo tháng/tuần**.
- CX: hai chỗ nói ngược nhau về ai đổi lộ trình; Lọc HV tả cột Phụ huynh để gọi số, màn không có.

**Head, Quản trị (`ql.ts`, `qt.ts`)**
- Tổng quan tả bảng Giáo viên, cột Bài quá hạn. Màn là **Người quá hạn**.
- Thêm HV ghi [+ Lớp mới] trong [Thao tác trang]. Màn là **+ Lớp**.
- Báo PH ghi nút Hoàn thành; màn là dấu tròn.
- Báo cáo họp đơn vị: có trong nút "?", trên web đã tắt; đường dẫn cũ quay về Công việc.
- Thi lại: ghi bấm ô MT rồi bấm **Thi lại**. Ô MT không có nút này; MT đã đủ điểm thì web báo "đã xong", không xếp lại. Muốn thi thêm thì bấm **+ MT**.
- Xoá HV ghi phải gõ XOÁ. Màn chỉ có nút **Xoá**.

**BPXL, Admin (`bpxl.ts`, `admin.ts`)**
- Nhận thông tin ghi **Xác nhận đã nhận**, **Mở lại**. Màn là dấu tròn. Chưa nói **Nhận lớp**.
- Xếp lịch họp ghi nút Hoàn thành; màn là dấu tròn.
- Admin ghi tab Chấm bài; màn là **Điểm** và **Báo cáo PH**. Khối "GV chấm quá hạn" nay là **Điểm chưa đủ**, **Lớp cần chú ý**.
- Lưu trữ ghi tạm dừng là việc của Head. Admin bấm được.

Phép kiểm: chữ in đậm trong hướng dẫn phải có thật trong mã web; tìm từng tên nút cũ ở trên, không còn chỗ nào.

## Phần 2 · Lỗi trên web

- Xử lý mức WL thiếu tệp: chân chỉ ghi "Còn 1 ô cần sửa ↑", không nói thiếu tệp.
- Hoàn thành Case ở hồ sơ HV: chân nút che ô chữ.
- Quản trị › Chương trình: chữ trong ô Môn, Độ dài tràn ra ngoài.
- Nút tròn Nhắc việc che nút Nhận lớp ở hàng dưới cùng.
- Admin ở hộp MT: Xoá từng kỹ năng bị mờ nhưng Xoá cả lượt bấm được.
- Hạn Kết quả họp (18/09) sớm hơn hạn Xếp lịch họp (20/09) trong cùng một tuyến.
- Màn thấp, đổi người viết Báo cáo PH, bấm "Người khác…": hộp nằm cạnh trái tên, không ngay dưới (32b).
- Công việc của GV Speaking, đang gõ tìm: đầu trang ghi "Khớp: 0 việc đang làm" dù mục Speaking còn dòng khớp (33d, có từ trước). Số việc không đếm mục Speaking là đúng luật cũ, giữ; chỉ khi số là 0 mà mục Speaking còn hiện thì không vẽ dòng "Khớp" (`HoTroHocVienTab.tsx`, `elDem`).
- Bản tiếng Anh: tab "Báo cáo tháng/tuần" và cột "Chung" chưa dịch (32b, có từ trước).

(Chữ trắng trên nền trắng ở form Xử lý đã nằm trong 33a mục a6.)

## Phần 3 · Bàn giao Case, do đọc mã, chưa thử (32f)

Mỗi ý phải dựng lại được lỗi trước khi sửa; không dựng được thì ghi "không có" và bỏ.
- Gợi ý người nhận lúc chuyển lớp (`nguoiNhanGoiY`) không xét người đã mất vai; Case Writing Task 1 / 2 không nhận GV ô Writing chung.
- HV Học lại vào lớp có GV khi lời hẹn cũ còn trỏ GV lớp khác: lời hẹn cũ vẫn giữ (N69).
- Người nhận nghỉ hẳn lúc Case đang chờ người đó: không đi qua `traVeGiu`.
- `doiMonCt.ts` và `thongTinLop.ts` ghi phân công không qua `apDoiLop`, nên không trả Case về giữ khi ô bị trống.
- Điểm về muộn sau khi đã chuyển (`capNhatCuoiKhoaSauChuyen`) không gọi `ganChuCaseThieu`.
- Case giữ lâu hơn thì khoá chống trùng trống lâu hơn: điểm mới cùng kỹ năng mở Case riêng, như N140. Chỉ ghi nhận, không sửa.

## Phần 4 · Chờ chủ SP, không tự làm

- Bài Speaking MT0 của lớp cũ dời xa hơn 30 ngày sau ngày lớp kết thúc vẫn mất khỏi Công việc (`NGAY_LOP_XONG_CON_VIEC`, `server/src/permissions.ts:249`, N71). 33e không đụng. Khuyến nghị: bài còn lịch thì còn là việc, không giới hạn ngày.
- HV lên khoá lớp thường mới: bài của khoá cũ dời sang sau ngày khoá mới bắt đầu vẫn rời Công việc (`LUOT_LO_TRINH_CUOI_SQL`, phép kiểm LOP-CU-B2; [XM] của #3505). 33e không đụng. **Chủ SP trả lời 25/12 tối: "Giữ như N476"** → làm riêng ở 33e-2 (`2026-12-25-gop-y-buoi-hop/ke-hoach.md`), không giao lại ở Đợt 34.

Hai chỗ phiên manual báo "web khác luật", PTA tra lại là web đúng: đổi người phụ trách Case cho chọn bất kỳ ai (N287 ③ sửa N154) · Admin, BPXL xoá được cả lượt MT vì công tắc "Mở sửa lịch Test" đang bật (chủ SP 06/11).
