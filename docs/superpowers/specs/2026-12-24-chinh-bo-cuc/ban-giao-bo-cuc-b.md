# Bàn giao · Chỉnh bố cục, phần B (N428, N429)

Viết 24/12/2026. Nhánh `claude/bo-cuc-b`, năm mục B1 → B3 → B4 → B2 → B5, mỗi mục một commit, đã gộp main có Đợt 27. Kế hoạch: `ke-hoach.md` cùng thư mục. Số PR, sha và kết quả check nằm ở mô tả PR. Ảnh cặp gửi thẳng cho chủ SP trong phiên, không commit. **Chờ chủ SP duyệt ảnh, chưa gộp.**

## Đã làm

| Mục | Kết quả |
|---|---|
| B1 | Tin góc màn và chuông: bóng rõ ở bản sáng, nền tách khỏi trang ở bản tối, SOS đỏ đậm, nhiều tin cùng hiện có mã lớp, câu dài ngắt ở dấu "—" |
| B3 | Hồ sơ lớp và Ý thức lớp: cột tên 200 đến 260 px theo khung, "Học viên" ở lớp thường thẳng cột (4 px → 0), bớt "mới vào" khi cả lớp đều mới, bớt "1 vi phạm chờ xử lý" khi chỉ có một |
| B4 | Case: dòng phụ của phương án nói mỗi tuần một lần, khối Tuyến rộng cột tên việc. Hồ sơ HV lớp thường: bảng Kết quả Test thẳng tiêu đề, thẻ Cuối khoá một hàng, câu đổi Target ngắn, Dự kiến thi chỉ còn một chỗ |
| B2 | Công việc: "Nhận thông tin" thay "BPXL nhận thông tin · tên HV"; lý do trao đổi với PH là chữ chính; Báo cáo PH ghi "W2 DEC · Viết · Final"; Lớp của tôi còn ba cột, chip bằng nhau 92 px |
| B5 | Lịch sử Case chỉ ghi "(gốc …)" khi tuần gốc sớm hơn tuần thi. Hộp bỏ nội dung: "Bỏ {n} nội dung" |

## Chỗ tự quyết, cần PTA hoặc chủ SP nhìn

- **"Nhận thông tin" đổi lúc hiện, không sửa `intake.ts`.** Tên việc máy chủ lưu giữ nguyên, nên việc cũ đang mở cũng đúng ngay và không phải sửa dữ liệu. Tên đầy đủ vẫn ở panel. GVCN có cùng loại việc thì cũng gọn như vậy.
- **"Báo cáo quá hạn" chỉ ghi khi mục có cả hai loại việc** (viết báo cáo và theo dõi báo cáo quá hạn), như luật ghi loại sẵn có. Ở "Mọi việc", dòng đã có tên mục "Báo cáo PH" và hạn đỏ nên không ghi thêm.
- **Báo cáo tháng** ghi "Tháng 8", bỏ "Báo cáo tháng" vì lặp.
- **"Huỷ chuyển lớp · máy điền sẵn"** cũng bỏ phần đuôi, cho cùng khuôn với "Chuyển lớp".
- **Cột HV ở Công việc** hẹp lại còn 280 px khi bảng rộng từ 900 px và không có cột Phụ trách. Màn 1920 có "Lớp của tôi" bên phải cũng theo mức này.

## Đo được, không phải sửa

- Cột Hạn: dòng có và không có "›" vốn đã thẳng nhau, lệch 0 px ở 700, 1280, 1440 và 1920.

## Còn lại

- **Khối Tuyến ở 1280**: dòng đang làm có chữ "Kết quả Progress" ở cột cuối xuống hai dòng (cao 36 → 43 px), không tràn. Đổi lại, dòng "TVV trao đổi với PH · Kết quả Progress" còn một dòng (50 → 36 px).
- **Tin có tên Case dài** (chuyển lớp quá hạn) vẫn ba dòng, đã ngắt đúng chỗ.
- **Nút vuông trong chuông, bản tối**: nền khi rê chuột trùng nền hộp nên không thấy đổi.
- **Dòng phụ phương án có mốc Mini Test** ghi "đến Mini Test · 13/09/26" dạng ngày, không trùng mã tuần nên vẫn giữ.
- **`LUOI_HV`, `KhoiEm` ở `BangLan.tsx`** không nơi nào dùng. Có từ trước, chưa xoá.
- **Bộ kiểm impeccable đi kèm `kiem.mjs`** không chạy được trên Linux: tệp lệnh lưu kiểu xuống dòng Windows. Đã chạy bản trong kho thay.

## Để bấm thử cuối

| Vai | Bấm | Phải thấy |
|---|---|---|
| GVCN | Để hai, ba tin cùng hiện ở góc màn; rê chuột vào chồng tin; bấm từng tin | Chồng tin xoè ra, mỗi tin có mã lớp, bấm mở đúng việc |
| GVCN | Chuông: mở hộp, đổi tab, đánh dấu đã đọc, bản sáng và tối | Hộp có bóng rõ, SOS đỏ đậm, dòng đã đọc mờ đi |
| GVCN | Công việc › Lớp của tôi: bấm từng chip ở 1440 và 1280 | Mở đúng việc gần hạn nhất của loại đó ở lớp đó |
| TVV | Công việc: mở một dòng "Trao đổi với PH" có lý do, bỏ một phần nội dung | Hộp ghi "Bỏ 2 nội dung", ô lý do gõ tay |
| BPXL | Công việc: mở dòng "Nhận thông tin" một HV và nhiều HV | Panel vẫn ghi đủ tên việc, HV và lớp; Hoàn thành như cũ |
| CX | Công việc › Vận hành: Báo cáo PH, bấm dòng có "›" và dòng không có | Dòng "Viết" mở tại chỗ, dòng "báo cáo quá hạn" đổi trang |
| GV | Hồ sơ lớp thường và Fasttrack ở 1280 | Tên HV không bị cắt, tiêu đề thẳng cột |
| GV | Case đã xong phương án; Case có lượt thi dời lên sớm: mở Lịch sử | Mỗi tuần nói một lần; không có "(gốc …)" khi tuần gốc muộn hơn |
| TVV | Hồ sơ HV lớp thường: đổi Target, đổi Dự kiến thi | Câu "Target đổi …" ngắn, Dự kiến thi chỉ ở một chỗ |
