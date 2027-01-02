# Đợt 90 · Mô tả nói đủ (N621) và thứ tự kỹ năng (N622)

02/01/2027. Một nhánh, một lượt kiểm đầy đủ, một PR. Không migrate. Không đổi bố cục nên không cần trang mẫu. Session code: Opus bản mới nhất · high (phương án B: Sonnet bản mới nhất · high).

**Trạng thái:** phần A chủ SP đã bảo sửa. Phần B chờ chủ SP duyệt bảng `ra-mo-ta.md`; câu nào không duyệt thì bỏ câu đó.

## A. Thứ tự cột kỹ năng (N622)

1. `web/src/modules/classes/BangMockTest.tsx`: `cotCua` bỏ `.sort(...)` và tham số `cuaToi`; nơi gọi bỏ phần tính môn người xem dạy, bỏ biến không còn ai dùng. Sửa chú thích "môn người xem dạy đứng trước". Không đụng `cuaToi` của `chuCho` (nghĩa khác: bài chờ mình chấm).
2. Phép kiểm đỏ trước: thứ tự cột của bảng là L, R, W, S và không phụ thuộc người xem. Bấm xếp theo cột vẫn như cũ.
3. Ảnh: cùng một lớp, mở bằng người dạy Speaking và người dạy Writing.

Đã rà nơi khác có cột kỹ năng:

| Chỗ | Thứ tự | Việc |
|---|---|---|
| Tổng hợp, Tiến độ trên lớp, trang Test, Hồ sơ HV, Hồ sơ lớp thường, Phân tích, Excel, danh sách Công việc | mã đều L, R, W (W1, W2), S | giữ |
| Dải điểm trong Mô tả SOS | kỹ năng thiếu nhiều đứng trước (mẫu v30 chủ SP duyệt 03/12) | giữ |
| Lớp KET, PET | L, S, R, W, chủ SP đặt 29/11 (KET-PET-4KN) | giữ |

Trên màn đã đọc được thứ tự ở trang Test, Hồ sơ HV, lớp KET, PET; các chỗ còn lại mới đối chiếu qua mã, session code mở lại một lần khi chụp ảnh.

## B. Mô tả mọi loại việc (N621)

Mười câu và ghi chú để làm: `ra-mo-ta.md` cùng thư mục. Tệp chính: `shared/domain/baoPhTvv.ts`, `server/src/worklist/dongMacDinh.ts`, `giaoViec.ts`, `web/src/modules/congViec/PanelBaoPhNhieu.tsx`, panel các dòng nhắc (Xác nhận cấp bậc, Xét kỳ vọng, Xếp lịch MT, MT sau ngày thi, Theo dõi Báo cáo PH), `shared/i18n/en/`.

- Câu 5 (lớp đích sai khi HV tạm dừng) là lỗi: phép kiểm đỏ trước.
- Câu 4 (dòng Lịch) chỉ làm khi chủ SP duyệt, vì khác N296 ①.
- Chữ người gõ luôn thắng câu tự điền. CVXL vẫn không thấy mức SOS, bậc, số vi phạm.

## Tốc độ + compute

A: không đổi request. B: dữ kiện đọc trong câu SQL sẵn có, không thêm câu ở `/my-work`; panel thêm tối đa một câu cho tên người họp và chữ lịch. Ghi số đo trước, sau.

## Kiểm

Tệp vừa sửa và `tsc` lúc làm; `npm run check` đầy đủ một lần sau khi gộp main. Đọc lại Mô tả mọi loại việc trên bản sao dữ liệu, một HV và nhiều HV, tiếng Việt và tiếng Anh.
