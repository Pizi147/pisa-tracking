# Bàn giao Đợt 44: MT thêm (MT4.1)

Nhánh `claude/dot-44-mt-them-3d5961`, đã gộp main tới `cea562c7a` (43a-2, 43c, Đợt 60). Phiếu `44-mt-4-1.md`, cả sáu việc. Khung `thiet-ke/v75` màn 6. Không migrate.

## Đã làm
- **Xếp:** HV Fast Track có thêm MT xen giữa: đã thi MT4 thì ra MT4.1, rồi MT4.2; chưa thi MT nào thì MT0.1. MT kế giữ số và tuần. Quyền, luật không trùng tuần, dời, vắng, bỏ, Hoàn tác như MT thường.
- **Hai chỗ xếp:** nút "+ MT" ở thẻ Điểm từng kỹ năng của Hồ sơ HV (mới), và mục "MT4.1 · MT thêm" trong menu "+ MT" của Kế hoạch Test.
- **Hiện:** chấm mờ trên biểu đồ, dòng mờ trong bảng ở Hồ sơ HV; hàng nhỏ dưới HV ở Kế hoạch Test. Bấm ra hộp nhỏ có điểm, "Bỏ MT4.1", "Mở phiếu Test".
- **Tab Hành trình (43a-2):** MT thêm không mở giai đoạn mới. Chưa thi thì ở Sắp tới; đã qua thì là một dòng trong "Sự kiện khác" của MT chính trước nó, bấm mở phiếu. Đường tới Target không vẽ MT thêm. Lấy từ `mtThem` của hồ sơ đã nạp, 0 câu, 0 request thêm.
- **Chấm:** Công việc, Lịch Test, Nhập điểm, phiếu Test đều nhận; nhãn "MT4.1".
- **Không vào điểm chính:** Overall, MT gần nhất, kỳ vọng, SOS, Case, Tổng quan, Phân tích, xuất điểm, Báo cáo PH.
- **Quay lại học:** việc có thêm dòng "Nghỉ 5 tuần, xem có cần MT4.1", chỉ HV Fast Track, từ một tuần tròn.

Lưu: dòng `assessment_attempts` có `kind = 'mtp'`, `attempt_no = 4.1`. Hàm chung: `laMtThem`, `khongKyVong`, `BO_MT_THEM_SQL` (`shared/domain/mt0.ts`), `soMtThem` (`lichMt.ts`). Câu đọc lượt mới phải tự hỏi có loại `mtp` không.

## Khung → web
| Khung v75 màn 6 | Web | Kết quả |
|---|---|---|
| Chấm mờ, nhãn "MT2.1 · 6.0" dưới chấm | `BieuDoHaiDuong`, `DiemKyNang` | KHỚP; chưa có điểm thì chấm rỗng ở chân biểu đồ, chỉ ghi "MT2.1" |
| Hộp điểm của chấm | `HopMtThem` | KHỚP; thêm link "Mở phiếu Test" |
| Dòng mờ trong bảng | `DiemKyNang` | KHỚP; web hiện đủ điểm từng kỹ năng, khung chỉ có Overall |
| "+ MT": Loại, Tuần, Đóng, Lưu | `HopThemMt` | KHỚP; thêm dòng báo "Cách MT3 một tuần" như Kế hoạch Test |
| Tab Hành trình | dòng ở Sắp tới, Sự kiện khác | Khung không vẽ MT thêm ở đây, theo lời PTA 29/12 |
| Kế hoạch Test | mục trong menu, hàng nhỏ như S Ex | Khung không vẽ, theo phiếu |

## Thao tác trước → sau
| Thao tác | Trước | Sau | |
|---|---|---|---|
| Menu "+ MT" ở Kế hoạch Test | MT0, MT kế, S Ex | Còn đủ, thêm MT thêm | THÊM |
| Xếp MT từ Hồ sơ HV | Phải sang Kế hoạch Test | "+ MT" ngay thẻ Điểm; đường cũ còn | THÊM |
| Cột MT, Áp lịch, Xếp hàng loạt | | Như cũ, không tính MT thêm | GIỮ |
| Chấm, dời, vắng, bỏ, Hoàn tác MT | | Như cũ, dùng được cho MT thêm | GIỮ |

## [XM] cho PTA
Đã chọn cách ít đổi nhất ở mọi ý dưới đây.

**Xếp và chấm**
1. MT thêm đã bỏ thì số được dùng lại, không nhảy sang 4.2.
2. Cách MT khác đúng một tuần thì chỉ báo, không chặn. Trùng tuần vẫn chặn.
3. Mục "MT thêm" vẫn hiện khi không còn tuần trống.
4. GV không bắt buộc ghi nhận xét, nhóm nguyên nhân ở MT thêm.
5. GV chấm S chéo ghi nhận xét ở MT thêm thì GV phụ trách vẫn nhận chuông "Nhận xét Speaking", như MT0.
6. MT thêm tính vào đúng hạn chấm bài của GV.
7. Kết thúc lộ trình thì MT thêm chưa thi bị huỷ cùng MT chính; mở lại thì về như trước.

**Chỗ hiện**

8. Công việc của GV: MT thêm là dòng riêng, không gộp với MT chính cùng tuần.
9. Có ở lưới Nhập điểm; không có ở Hồ sơ Lớp, panel Lộ trình, "Xếp nhiều MT…".
10. Phiếu MT thêm đủ điểm hiện "MT2.1 ✓", không có kỳ vọng hay SOS.
11. Viết liền "MT4.1"; phiếu ghi "MT 4.1".
12. Không tính ở: "bài chưa làm" của phiếu bàn giao, "Test sắp tới" của Lịch thi, nhận xét ở Tổng kết lộ trình, "chữ đã ghi" của Báo cáo PH.
13. Tab Hành trình: MT thêm đã thi nằm trong "Sự kiện khác" đang gập, không đứng thành mốc riêng. Viết "MT 4.1" có dấu cách, như "MT 4" bên cạnh.

**Dòng nhắc**

14. "Chưa có tuần MT tiếp theo" vẫn báo dù đã có MT thêm.
15. "MT cũ chưa nhập" và "Thi lại" chỉ cho MT chính.
16. Vắng MT thêm vào tin gộp của BPXL; số "vắng chưa dời" của lớp chỉ tính MT chính.
17. Dòng "Nghỉ n tuần" chỉ tính khoảng Tạm dừng, không tính HV nghỉ mà không ghi Tạm dừng.

## Để bấm thử cuối
- Head, QL, BPXL: "+ MT" ở Hồ sơ HV và ở Kế hoạch Test, chọn MT kế rồi MT thêm; Hoàn tác ngay; bỏ MT thêm rồi Hoàn tác.
- GV Listening, Reading, Writing: nhập điểm MT thêm từ Công việc và từ Lịch Test.
- GV Speaking không dạy lớp đó nhưng cùng chi nhánh: Công việc có bài S của MT thêm. GV Speaking chi nhánh khác: mở lớp nhập S được.
- Head nhập hộ ở lưới Nhập điểm: chọn GV chấm ở đầu cột S của MT4.1, tải lại trang vẫn còn.
- GVCN, TVV: thấy chấm mờ, không có nút "+ MT", không có "Bỏ".
- Sau khi MT thêm có điểm thấp: Overall, SOS, Case ở Hồ sơ HV không đổi; HV không vào Đang SOS.
- HV Tạm dừng rồi Quay lại: đọc dòng nhắc trong việc. Chuyển lớp: lớp mới thấy MT thêm.
- Tab Hành trình: MT thêm sắp thi, vừa thi, thi trước MT đầu tiên; bấm mở phiếu, nhập điểm, đóng phiếu thì chữ điểm đổi theo.
- Bản tiếng Anh của hộp "+ MT", hộp điểm.

## Tốc độ + compute
Bản chép dữ liệu thật, trước (main) → sau, số câu / số dòng:

| Đường | QT, Head | GVCN | GV Speaking |
|---|---|---|---|
| `/my-work` | 69 / 3.422, không đổi | 50 / 2.729, không đổi | 37 / 2.690, không đổi |
| `/tong-quan/v5` | 44 / 29.350, không đổi | không có quyền | không có quyền |
| `/hoc-vien-lop` | 1 / 1, không đổi | 1 / 1, không đổi | 1 / 1, không đổi |
| `/ke-hoach-test/ft/:lop` | 11 / 563, không đổi | như QT | như QT |
| `/cham/lich-test` | 30 / 4.803, không đổi | 20 / 2.685, không đổi | 19 / 3.632, không đổi |
| `/students/:id` | 60 / 381, không đổi | 63 → 64 / 412 | 56 → 57 / 337 |

- `/students/:id`: MT thêm lấy ngay trong câu đọc lượt sẵn có, không thêm câu. GV thêm một câu hỏi quyền xếp, đi chung lượt mạng. Lượt mạng của HV mẫu ở `CT-9`: lần đầu 16, sau hai HV cùng khuôn 12.
- Đường mới `GET /ke-hoach-test/them-mt/:hv`, chỉ gọi khi bấm "+ MT": QL 9 câu, QT 8, BPXL 9, GV bộ môn 403 (4 câu). Có trần ở `tocDoDuong.ts`.

## Đã kiểm
- `prDot44` 16/16; các phép đỏ trước khi sửa. 32 tệp phép liên quan chạy lẻ đều xanh. `tocDo.run` 99/99. `tsc` máy chủ, web đạt.
- `keHoachTest` chạy lẻ đỏ bốn phép (chuỗi PR-T ×3, PR-Rc2 R11(a)); bản dựng trước Đợt 44 cũng đỏ đúng bốn phép đó.
- Bản chép dữ liệu thật, ba HV: xếp, Hoàn tác, dời, báo vắng, bỏ, chấm, Tạm dừng, Quay lại, chuyển lớp. SOS, Case, điểm MT, bảng kỹ năng y hệt.
- Chèn MT thêm vào bản chép rồi so 3.395 lần đọc theo vai: 201 lần khác, đều ở đường chấm, Kế hoạch Test, phần MT thêm của hồ sơ, số đếm khi xoá.
- Rà bảo mật: không có lỗi. Rà code: năm lỗi, đã sửa (đóng lộ trình, GV Speaking chấm chung, GV chấm đầu cột, chữ "MT4.1" bị cắt ở chuông, lớp lúc thi ở Phân tích). `/ponytail-review`: không có gì phải bớt.
- Máy kiểm giao diện: "PHẢI SỬA" chỉ có 26a, báo nhầm vì viền focus chung ở `index.css`.
- Chữ tràn: `kiem-tran-chu` trên bốn màn vừa sửa ở 1440, 1280: không chỗ nào. Hộp điểm, hộp "+ MT" (hai nơi) không bị cắt ở 1440×900, 1280×800, 1280×520.
- `npm run check` đầy đủ ĐẠT trên `22e83f177` (29/12): EXIT 0, 10769 phép, 718/718 tệp. Lượt đầu đỏ bốn phép, đã sửa: `CT-9` (lượt mạng hồ sơ HV), `EN-GV`, `PR-27 A8 1`, `K-CHU-1`.
