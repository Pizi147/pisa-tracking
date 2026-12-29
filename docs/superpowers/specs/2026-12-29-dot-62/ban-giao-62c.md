# Bàn giao 62c · Điểm

Nhánh `claude/dot-62c-diem`, gốc main `f26e15a94`. Đủ 4 ý. Không migrate, không mở PR, chưa chạy `npm run check` đầy đủ.
Phép kiểm: `server/src/tests/prDot62c.tests.ts` (14 phép, đăng ký ở `run.ts`). Đã chạy 222 tệp kiểm liên quan, bộ tốc độ (99 đạt), `tsc` máy chủ và web: không còn đỏ.

| Ý | Gốc | Sửa ở đâu | Phép kiểm |
|---|---|---|---|
| 1 · ㉓ MT0 nhập như MT | `HopNhapDiemHop.tsx` có nhánh `theoBand = !!ctx.mt0`: MT0 chỉ có một ô Band | Bỏ nhánh riêng ở `HopNhapDiemHop.tsx`, `ODiemLon.tsx`, `LuoiFT.tsx`. MT0 cũ chỉ có band vẫn hiện band, sửa được | D62c-1a, 1b |
| 2 · ㉓ cột Đầu vào | Mỗi màn tự chọn nguồn (bảng dưới) | `dauVaoCua` (`loTrinh/dauVao.ts`), mọi màn đọc hàm này | D62c-2a đến 2d |
| 3 · ㉔ MT thiếu kỹ năng | Mỗi màn ghi một kiểu, phần lớn "Chưa đủ điểm" | Một hàm số tạm ở `shared/domain/tongKetLoTrinh.ts`; chỉ đổi chỗ hiện | D62c-3a, 3b, 3c |
| 4 · ⑦ Hoàn tác lưu điểm MT | Hoàn tác cũ chỉ có khi lần lưu ra SOS, và không trả hết tin, việc | Mở rộng `fasttrack/hoanTacDiem.ts`, vẫn dùng sổ `ghi_dao` và `daoLai` của app. Lớp thường giữ đường cũ | D62c-4a đến 4e; 4a–4d đỏ trên mã cũ |

## Ý 2: trước khi sửa, nơi nào lấy số nào

| Nơi | Trước | Nay |
|---|---|---|
| Hồ sơ lớp | Web tự tìm MT0 trong danh sách lượt; MT0 chưa có điểm thì ô trống dù có số nhập tay | MT0 có điểm, không thì số nhập tay |
| Danh sách HV, Hồ sơ HV | MT0 chỉ khi đã nối vào lộ trình, không thì số nhập tay | như trên |
| Đang SOS mở rộng | Có MT0 có điểm thì hiện dòng MT0, không thì dòng Đầu vào | không đổi (đã đúng) |
| Sửa cả lớp, form Sửa thông tin | Ô để sửa | vẫn là số nhập tay; chưa có số nhập tay mà MT0 đã nối thì hiện số MT0 |
| Xuất Excel | Hàm riêng, cũng theo MT0 đã nối | như trên |
| Tổng kết, bản chụp lộ trình | Số nhập tay trước, MT0 sau | như trên |
| Phân tích | Không dùng số đầu vào | không đổi |

**Luật PTA chốt 29/12:** MT0 đủ Overall thì lấy MT0. Chưa đủ (kể cả vì kỹ năng đã huỷ) mà có số nhập tay thì giữ nguyên bộ số nhập tay, không trộn kỹ năng. Không có số nhập tay thì hiện phần MT0 đang có. Đối chiếu mọi lộ trình có MT0 trên bản chép: 116 lấy MT0, 26 giữ số nhập tay, 22 hiện phần MT0, sai 0.

Số lộ trình đổi số hiện, bản chép 734 HV (633 FT). Không HV lớp thường nào đổi, không ô nào mất số:

| Màn | Đổi | Trống thành có số | Số khác trước |
|---|---|---|---|
| Hồ sơ lớp | 49 | 49 | 0 |
| Danh sách HV | 37 / 458 HV đang học | 12 | 25 |
| Hồ sơ HV | 45 | 20 | 25 |
| Xuất Excel | 25 / 633 dòng | – | – |
| Tổng kết (bản chụp) | 0 bản đã chụp; 25 lộ trình đang mở sẽ chụp số khác khi đóng | – | – |

HV có số lệch nhau giữa ba màn: 54, nay 0.

## Tốc độ, số câu SQL

| Đường | Trước | Sau |
|---|---|---|
| Hồ sơ lớp, mọi lớp của bản chép | 152.002 | 152.005 |
| Danh sách HV | 13.661 | 13.582 |
| `GET /students/:id`, 734 hồ sơ, đo trong khung một lần gọi | 44.021 | 44.021, không hồ sơ nào tăng |
| Xuất | 1.650 | 1.582 |
| Lưu một ô điểm FT (trung bình trên bản chép) | 87,1 | 86,5 |
| Hoàn tác | 29,0 | khoảng 28,6 |

Trần `tocDoDuong.ts` không đổi. Lượt mạng khi lưu điểm vẫn ≤ 26. `/my-work` chỉ tải lại khi lần lưu có đổi việc.

## K19

| Mã | Trả lời | Phép kiểm / ảnh |
|---|---|---|
| A4 | Lưu, hoàn tác, lưu lại không sinh bản trùng | D62c-4a |
| D3 | Hoàn tác khi hộp còn mở: hộp giữ mở, chữ đang gõ còn nguyên, dấu "✓ Đã lưu" mất | D62c-4e (đọc mã web); cần bấm thử |
| E1 | Có, ở thông báo "Đã lưu R · tên · Hoàn tác" | ảnh 6, 7 |
| E5, G3 | Trả đủ điểm, nhận xét, Case, PA, SOS, việc, tin. So mọi bảng trên bản chép (trừ nhật ký và sổ hoàn tác): 1.693 / 1.693 lần y như trước ở bản cuối | D62c-4a, 4d |
| F1 | Case đã có người viết hoặc thêm PA: vẫn hoàn tác điểm, giữ Case và nêu tên. Ô đã bị sửa tiếp: 409 | D62c-4b, 4c |
| F3 | Chỉ người vừa lưu hoàn tác được, máy chủ trả 403 cho người khác | D62c-4c |
| G2 | MT0 vẫn không kỳ vọng, không Case | D62c-1b |
| H1 | Mọi màn chung một hàm Đầu vào, một hàm số tạm | D62c-2a đến 2d, 3c |
| B, C, I | – không đổi tuyến, gộp, migrate | |

## PTA cần biết
- **Phép tính dùng số đầu vào của bản chụp: có một chỗ.** Ngăn Tổng kết hiện "+0.5 / −0.5" cạnh điểm thi thật, bằng thi thật trừ đầu vào (`Chenh`, `NganTongKet.tsx`). 25 lộ trình trên, khi đóng, sẽ tính theo MT0. Kỳ vọng, SOS, pass rate, kết luận và báo cáo không đọc cột đầu vào.
- `GET /students/:id` có trả `trajectory[].gain` (band hiện tại trừ đầu vào), nay tính theo MT0. Web không đọc trường này.
- Xuất Excel: MT0 thiếu kỹ năng và không có số nhập tay thì có điểm từng kỹ năng, ô OVR để trống (tệp không có chỗ ghi "3/4").
- Đã sửa đoạn Đầu vào trong `students/profile.ts` (khoảng dòng 804, PTA đồng ý), cùng thư mục với 62a: để ý khi gộp.
- Danh sách HV › Đang SOS và Lịch thi vẫn ghi "Chưa đủ điểm": kế hoạch không nêu hai chỗ này.
- Lộ trình đã đóng giữ số đầu vào chụp lúc đóng (không migrate). Lớp thường không lấy MT0 làm đầu vào.
- Hoàn tác: nút hiện 10 giây ở thông báo, máy chủ nhận trong 15 phút. Nhập liền nhiều ô thì chỉ ô cuối còn nút. Xoá trắng điểm vẫn dùng "Khôi phục điểm" như cũ.
- Case giữ lại thì tín hiệu của lượt đó được gỡ khỏi Case.
- Sổ `ghi_dao` nhiều dòng hơn vì mọi lần lưu MT đều ghi; vẫn tự dọn sau 30 ngày.
- Phép kiểm cũ đổi theo luật mới: prOv4c BT-8 (bỏ "MT0 vẫn một ô Band"), keHoachTest, prDot9 5b, prDot20b D20B-5 và D20B-8, prOv3a, prDauVao.
- D62c-1a, 1b chưa chạy trên mã cũ để thấy đỏ.

## Để bấm thử cuối
- GV: nhập MT0 cả bốn kỹ năng ở Lịch Test và ở phiếu HV, xem Overall và cột Đầu vào.
- GV: nhập môn cuối cho HV ra SOS, bấm Hoàn tác, rồi xem Công việc, chuông và hồ sơ HV.
- GV lưu ra SOS, người khác viết mô tả Case, GV bấm Hoàn tác: thông báo phải nêu tên Case giữ lại.
- Hoàn tác khi hộp nhập còn mở và đang gõ môn khác.

## Chú thích `ponytail:`
Không thêm chú thích nào.
