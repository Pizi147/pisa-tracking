# Đợt 73 · Trao đổi với PH: mỗi lần một việc riêng (N572)

**Mục tiêu:** một HV có hai lần cần báo PH thì TVV thấy hai việc, làm và xong từng việc. Phiên Đợt 72 làm tiếp sau khi commit Đợt 72, commit riêng. Model Opus · high (phương án B: Sonnet · high).

## Hiện trạng (PTA đọc mã 30/12)
Dữ liệu đã tách sẵn: mỗi nội dung là một hàng `viec_bao_ph`. Hệ thống chỉ gom lúc đọc, theo khoá (HV, loại). Trên bản chép: 16 HV có từ hai việc đang mở, 34 hàng tính mọi loại; riêng vi phạm có 2 HV, 4 hàng.

| Chỗ gom | Tệp |
|---|---|
| Dòng ở Công việc, Đang theo dõi | `worklist/mywork.ts` `gomBaoPhTheoEm` (gọi ở ~1098, ~2560) |
| Hồ sơ HV | `students/viecHocVien.ts` ~263 |
| Khung việc, thẻ nội dung | `yThuc/baoPhTvv.ts` `noiDungCacEm`, `noiDungDaBao`, `khoaNd`; `web/.../PanelBaoPhTvv.tsx` |
| Khung nhiều HV | `routes/index.ts` ~2091 đến ~2173 (gồm Bỏ, Hoàn tác theo `ids`) |
| Hoàn thành | `worklist/hoanThanh.ts` ~73 (`ketQuaTu` nội dung đầu) |
| Đếm việc khi chuyển, bàn giao | `worklist/giaoViec.ts` ~1566 |
| Người giữ lan sang hàng khác | trigger trong `migrate/prN223.ts` và `schema.sql` |
| Tin "Việc mới" | `yThuc/baoPhTvv.ts` ~122 đến ~145 |

## Luật
1. Một hàng = một việc ở mọi nơi: danh sách, số đếm, chuông, khung, hồ sơ HV, lịch sử, Phân tích.
2. Khung luôn là khung một nội dung đang có. Không thẻ, không ô tích nội dung, không bố cục mới.
3. Bỏ trigger lan người giữ (c). Giữ (a), (b): việc mới của HV vẫn về người đang gọi PH của HV đó, vì đó là ai làm chứ không phải gộp.
4. Người giữ được một tin cho mỗi việc mới. Nhiều việc sinh trong cùng một thao tác thì theo cách gộp tin đang có.
5. Dòng "n HV" giữ theo N409. Một HV có hai việc trong dòng đó thì mở ra hai dòng con; nhãn đếm đúng số HV và số việc.
6. Lần ghi cũ đã chung nhiều nội dung: giữ nguyên dữ liệu, mở việc nào chỉ hiện việc đó, Kết quả cũ vẫn đọc được ở từng việc.
7. Khung chuyển lớp nhiều HV và các thao tác cả lớp không đổi.

## Các bước
- [ ] Phép kiểm đỏ `server/src/tests/prDot73.tests.ts`: hai lần xử lý ra hai dòng, đếm 2 · Hoàn thành một việc, việc kia còn mở và giữ hạn riêng · Hoàn tác đúng một việc · chuyển phụ trách một việc, việc kia không đổi · việc mới có tin · lần ghi chung cũ đọc được ở từng việc · dòng "n HV" có HV hai việc.
- [ ] Bỏ gom ở từng chỗ trong bảng; xoá mã chỉ phục vụ gom. Phép kiểm cũ viết theo N223 / N280 thì sửa theo N572, ghi danh sách trong bàn giao, không xoá để cho qua.
- [ ] Migrate trigger: chạy lặp không ghi gì thêm, `schema.sql` khớp, thử trên bản chép `mig.sqlite`. Không đổi hàng dữ liệu nào.
- [ ] Web: `PanelBaoPhTvv.tsx` bỏ nhánh nhiều nội dung sau khi chắc không nơi nào còn mở.
- [ ] Ảnh trước / sau: danh sách Công việc của TVV và khung của đúng HV trong ảnh chủ SP, tối, 1440 và 1280.

## Tốc độ + compute
Bỏ một lượt gom, không thêm request, không thêm câu SQL. Đo `/my-work` của TVV trước và sau.

## Câu hỏi logic phải trả lời trong bàn giao (K19)
Hoàn tác xử lý vi phạm · TVV trả lại một lần xử lý khi HV còn việc khác · việc bổ sung vi phạm (N159) · chuyển lớp nhập Kết quả Final vào việc báo PH (`lenh_chuyen_id`): nếu bỏ gom làm một cuộc gọi chuyển lớp vỡ thành nhiều việc ngoài ý N572 thì dừng và hỏi PTA.
