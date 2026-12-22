# Head không duyệt thì làm theo người gửi (N334)

Trạng thái: **luật đã chốt** (chủ SP 22/12); cách áp từng loại dưới đây **chủ SP DUYỆT 22/12 khuya** ("Duyệt cả bốn"). Kế hoạch code: Đợt 10, Việc 6. Chưa code. Rà bằng đọc code + đếm thẻ trên bản chép, chưa bấm thử.

## Luật
Quá hạn mà Head chưa trả lời: web làm đúng điều người gửi xin, như khi Head bấm Duyệt. Hạn trả lời: 3 ngày cho mọi loại (N325, Đợt 10), đếm cả ngày gửi; "Giữ PA" giữ gửi + 3 ngày như nay.

## Từng loại

| Yêu cầu | Hôm nay, khi Head im lặng | Sau khi sửa |
|---|---|---|
| Giữ PA của GV | theo GV | giữ |
| Xử lý vi phạm (đổi bậc) | theo GVCN | giữ |
| Sửa khai bậc | theo GVCN | giữ |
| Thêm PA, Đổi PA | **chờ mãi** | PA chạy từ ngày web chốt; Đổi PA thì PA cũ kết thúc |
| Không theo dõi Case | **chờ mãi**, Case nằm im | đóng Case |
| Xin xoá Case, PA, kết quả PA | **chờ mãi** | xoá, vào Thùng rác 30 ngày |
| Sửa thông tin (mục tiêu, lộ trình) | **chờ mãi** | sửa |
| Đề xuất chuyển lớp | **chờ mãi** | lập quyết định chuyển theo lớp, tuần GVCN đã chọn |
| Đổi hạn | **chờ mãi** | đổi hạn |
| Đề nghị bỏ việc | **ngược**: việc phải làm tiếp | bỏ việc (sửa N170, N179 ①) |
| Dời Test lần 2 (luồng cũ) | **ngược**: huỷ phần thi | không còn chỗ gửi mới; thẻ cũ giữ như nay |
| Xin ý kiến | chờ | giữ: là câu hỏi, không có gì để làm theo |
| Đăng ký tài khoản | chờ Quản trị | giữ: không phải Head duyệt, tự mở tài khoản là mất an toàn |

## Khi web không làm theo được
Thẻ ở lại Chờ duyệt, ghi lý do và báo cả Head lẫn người gửi. Không nuốt lỗi, không đóng thẻ.
- Đề xuất chuyển lớp chưa chọn lớp đến, lớp đến đã đóng, tuần đã qua.
- Sửa thông tin loại "khác" (viết bằng chữ, không có ô để sửa).
- Đổi hạn sang ngày đã qua.
- Thêm PA khi Case đã đủ 3 PA (N157).
- WL chưa có thư cảnh cáo riêng của HV (N146): im lặng không thay được bằng chứng.

## Chung cho mọi loại
1. Người gửi nhận chuông "Đã làm theo yêu cầu, Head chưa trả lời trong hạn". Head nhận cùng tin (hôm nay Head không nhận gì).
2. Nhật ký ghi "Tự duyệt vì quá hạn" (hôm nay chỉ Sửa khai bậc có ghi).
3. Head Huỷ quyết định được như thẻ mình đã duyệt (hôm nay thẻ tự chốt không huỷ được).
4. Thẻ đang chờ nói trước: "Head chưa trả lời đến hết {ngày} thì làm theo yêu cầu này".
5. Nhãn "Tự đóng" chỉ dùng khi không làm gì; đã làm theo thì ghi "Tự duyệt".
6. Chỉ áp cho yêu cầu gửi từ ngày lên bản, cùng cách với hạn mới (N325). Bản chép: 7 thẻ đang chờ, 1 thẻ đã quá hạn (xin xoá).

## Chữ sai phải sửa cùng
Sai ngay hôm nay:
- `shared/huongDan/gv.ts:474`, `qt.ts:85`: nói Head, Quản trị nhận tin quá hạn; chuông này đã bỏ.
- `ql.ts:393`, `ql.ts:741`: "Mọi thẻ 5 ngày", "loại khác vẫn chờ"; Đề nghị bỏ là 3 ngày và tự đóng.
- `shared/domain/yeuCauDuyet.ts:37`: "Quá 5 ngày" viết cứng, trong khi Quản trị sửa được hạn (đã có trong kế hoạch Đợt 10).
- `DemNguocYThuc.tsx:20`: luôn hứa giữ quyết định GVCN, kể cả WL thiếu bằng chứng.
- `PanelBaoPhTvv.tsx:341`: còn nói chờ Head duyệt thu hồi (đã bỏ từ N125).

Phải đổi khi áp: `shared/domain/quyCheVanHanh.ts:129` ("quá hạn vẫn chờ"), chú thích ở `server/src/cases/cases.ts:1277`.

## Chỗ code
Khung có sẵn: `server/src/duyet/yeuCau.ts:208` (`quetThat`), khoá `hetHan` / `quet` / `khiDuyet` của từng loại ở `server/src/duyet/loaiYeuCau.ts`. Mẫu làm theo người gửi: `quetGiuPaGv` (`sosAuto.ts:269`). Cần kiểm lúc viết kế hoạch code: hàm duyệt của từng loại đang kiểm quyền người duyệt, web tự chốt thì chạy bằng vai nào.

## Bước kế
Làm ở Đợt 10, Việc 6 (`2026-12-22-nhac-viec-han/ke-hoach-dot-10.md`).
