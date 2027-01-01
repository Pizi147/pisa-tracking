# Bàn giao 81c · Báo cáo, trang GV, thêm HV, chuyển lớp, tên gọi (N598)

Nhánh `claude/dot-81c-bao-cao`, nền `a17e1fc73`. Chưa push, chưa mở PR. **Không có migrate.** Phép kiểm: `server/src/tests/prDot81c.tests.ts` (D81c-1…8; trên code cũ bảy phép đỏ, D81c-3 xanh vì chỉ khoá cách đếm). Chữ Anh: `shared/i18n/en/dot81c.ts`. Ảnh 1440 tối: `docs/anh/dot-81c/truoc`, `sau` (không commit).

## Tám mục

| Mục | Gốc | Cách sửa | Phép kiểm |
|---|---|---|---|
| 1 Trang GV | Sổ đếm cả vi phạm, họp, bàn giao, phối hợp SOS, báo cáo PH; chữ "PA" chỉ đúng một phần | Trang GV "Quá hạn · việc". Bảng vận hành (thẻ, cột, panel, Excel) "việc, bài" thay "PA, bài" | D81c-1, 2; sửa kỳ vọng D80b-10, 10b, 75d-5, 75d-7 |
| 2 Bảng vận hành | Ba cột cùng nằm dưới "Trong khung" dù hai cột gồm việc cũ | "Chưa xong", "Quá hạn" dưới "Tổng · gồm việc cũ"; "% quá hạn" dưới "Trong khung". Excel chia cùng cách (ba cột sau: %, Làm muộn + quá hạn, Tới hạn). Cách đếm không đổi | D81c-2 |
| 3 Số lệch | **Đúng luật, không sửa.** Xem mục dưới | Thêm phép kiểm khoá cách đếm | D81c-3 |
| 4 Thêm HV | Email không bắt buộc từ N365 nhưng ô trống vẫn ghi "Thiếu" đỏ; cột SĐT 118 px | Ô Email trống để trơn, HV vẫn vào "Thiếu thông tin". Cột SĐT 128 px: "0912 345 679" đủ chữ, sau khi dán lưới vừa khung 1440 | D81c-4 |
| 5 Chuyển lớp | Khung tự ghép ba hàng cố định, hộp lấy danh sách máy chủ (có Admin, N569) | Khung vẽ từ đúng danh sách của hộp, cho một HV, nhiều HV, panel duyệt. Tắt Bàn giao và "Ngay hôm nay" giữ cách hiện cũ | D81c-5; sửa 24B-④; bỏ D25b-12 cùng hàm `chiaTheoHan` không còn ai dùng |
| 6 "5 bài W" | Ký hiệu kỹ năng gộp W1, W2 thành W cho mọi việc | Việc Nhập điểm ghi W1, W2 riêng (`kyHieuCham`); việc Case giữ như cũ | D81c-6 |
| 7 Foundation | Ba bảng chữ riêng: ô kỹ năng, phần Báo cáo PH, tệp xuất danh sách | Cùng lấy tên môn của chương trình: G+V, P. Tệp PDF, Excel gửi PH giữ chữ của mẫu (N234) | D81c-7; sửa CVM1-4, BC-3 |
| 8 Nhật ký | Dòng Sửa ghi cả ô không đổi; dòng Hoàn tác không ghi gì, tên việc là "Thao tác hệ thống" | Trước và sau đọc bằng một hàm, chỉ giữ ô khác nhau. Hoàn tác ghi "Hoàn tác sửa chương trình · FOU · Đạt từ 75 % → 70 % · Áp cho cả 12 lớp đang chạy" | D81c-8 |

Nhật ký đã ghi trước bản này giữ nguyên: dòng Hoàn tác cũ có tên việc mới nhưng không có chi tiết, vì lúc đó không lưu.

## Mục 3: vì sao số lệch mà vẫn đúng

- **8 bài MT1:** quá hạn hơn 30 ngày. Công việc thôi hiện (N81 ①), Phân tích vẫn đếm (N81 ③). Trang GV mặc định bốn tuần nên không thấy; chọn kỳ từ cuối tháng 6 thì ra đủ, bằng Bảng vận hành.
- **16 bài S "chưa có người giữ":** chấm chéo chưa ai nhận. 12 bài trong 30 ngày đang có ở dòng Chấm Speaking của mọi GV Speaking; 4 bài quá 30 ngày đã ẩn theo N81.
- **Đề xuất, chưa làm:** dòng phụ "chưa phân công — Head giao người" sai với bài S chấm chéo, vì GV Speaking nào cũng nhận được (N7).

## Cần PTA làm hoặc quyết

1. **Một chỗ của mục 7 nằm ở tệp của 81b.** Trang Công việc lấy ô kỹ năng của dòng chấm ở `DanhSachViec.tsx` (`dongDiem`), nên lớp Foundation ở đó vẫn ghi W, S. Bản vá để sẵn ở thư mục ghi chú chung: `81c-DanhSachViec.patch`. Áp **sau khi** ghép 81c. Đã thử: trang Công việc ghi G+V, P; 16 tệp phép kiểm liên quan xanh.
2. **Ghi chú ở `plan.md` 1.6:** N109 ① (G, S cho Foundation) và N332 (dòng chấm giữ W) nay khác, theo N598. N596 ⑩ "PA, bài" thành "việc, bài".
3. **`tocDo.run.ts`:** chụp lại 5 băm Công việc. Trả công thức ký hiệu cũ trong bản dựng thì cả 11 băm trùng ảnh cũ, nên chỉ `kyNang` khác. 81b cũng đổi Công việc thì ghép xong phải chụp lại.
4. Nơi gộp nhiều chương trình (bảng Giáo viên ở Phân tích) và `PanelNhanTin.tsx` (tệp của 81b) vẫn ghi tên môn chung.

## Câu M (K19)

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Không việc, chuông nào sinh thêm hay mất; chỉ chữ ở ô kỹ năng đổi | `tocDo` TD4-a |
| C3 | Số dòng ở khung chuyển lớp bằng số việc ở hộp | D81c-5 |
| E5 | Hoàn tác chương trình trả dữ liệu như cũ, chỉ thêm phần ghi nhật ký | D81c-8, `prDot50b` |
| F3 | Không đổi quyền nào | `prQtv2Quyen` |
| H1 | Bảng vận hành và trang GV cùng số bài khi kỳ đủ rộng | D81c-3 |

## Tốc độ

- Không thêm đường API, không thêm request. `/my-work`, Bảng vận hành, trang GV: không thêm câu SQL. `tocDo` EXIT 0.
- Lưu hoặc hoàn tác chương trình thêm vài câu đọc nhỏ (chỉ Quản trị, hiếm khi dùng).

## Đã kiểm

Typecheck 0; build 0; mười `kiem-*` nhanh đạt; `tocDo` EXIT 0; 62 tệp phép kiểm liên quan: một phép đỏ (BC-3, kỳ vọng tên cũ), sửa xong chạy lại xanh. Chưa chạy `npm run check` đầy đủ.

KHÔNG KIỂM ĐƯỢC: `kiem-chong-cat`, `kiem-o-soan`, `kiem-t8-cong-viec`, `kiem-tran-chu` (máy không có gói `playwright`). Máy kiểm giao diện trên bốn tệp: 4 "phải sửa", đều ở dòng có sẵn từ trước.

## Để bấm thử cuối

- Head: chuyển một HV, rồi nhiều HV; so khung "việc tự giao" với hộp xác nhận. Thử tắt Bàn giao, thử "Ngay hôm nay".
- Head: Bảng vận hành, xuất Excel, xem hai nhóm cột có khớp màn không.
- Head: dán bảng có HV thiếu Email và có SĐT, ở lớp Fast Track và lớp thường.
- GVCN Foundation: tab Báo cáo và cột Công việc của lớp cùng ghi G+V, P; tải PDF, chữ trong tệp như trước.
- Quản trị: đổi Đạt từ rồi Hoàn tác, đọc nhật ký.
