# Đo số liệu đợt 12 (mục 24, 25) — chỉ đo, không sửa

Nguồn: bản chép `mig.sqlite` ngày 18/12, đã chạy migrate trên bản chép. Đo ngày 23/12 qua đúng đường máy chủ và đúng hàm đếm của web.

## 24 · Vì sao ba nơi ra ba số quá hạn

Bản chép không ra đúng 180 / 188 / 179 (dữ liệu khác ngày), nhưng cả 5 Head đều lệch theo cùng một kiểu.

### Kết luận

`Công việc › Tất cả` ≥ `Tổng quan` ≥ `Của GV`. Lệch do **phạm vi người**, không có dòng nào bị đếm hai lần hay bị sót.

| Số | Đếm việc quá hạn của ai |
|---|---|
| Công việc › Tất cả | Mọi người, mọi việc |
| Tổng quan (Người quá hạn) | Bỏ **việc quản lý** của người giữ vai Head / GĐCN / Quản trị |
| Công việc › Của GV | Như Tổng quan, bỏ thêm **việc của chính mình** |

- **Tất cả − Tổng quan** = việc quản lý quá hạn của Head / GĐCN / QT: Ghi kết quả meeting, Báo cáo PH quá hạn, Bàn giao, Việc quản lý, Hỏi tình hình, Chốt lên FT, Khai bậc. Với số 188 − 180: 8 việc loại này.
- **Tổng quan − Của GV** = việc học thuật quá hạn của chính Head đang xem (Head kiêm dạy): chấm bài, nhận xét, kết quả / xác nhận PA. Với số 180 − 179: 1 việc.

### Số từng Head trên bản chép

| Head | Chi nhánh đang xem | Tổng quan | Tất cả | Của GV |
|---|---|---|---|---|
| A | một | 8 | 8 | 4 |
| B | một | 126 | 145 | 124 |
| C | tất cả | 349 | 380 | 345 |
| D | một | 142 | 149 | 135 |
| E | tất cả | 371 | 391 | 360 |

### Từng loại việc (Head B)

| Loại | Tổng quan | Tất cả | Của GV | Lệch vì |
|---|---|---|---|---|
| Trao đổi với PH | 35 | 36 | 35 | 1 Hỏi tình hình của người giữ vai quản lý |
| Phối hợp | 16 | 28 | 16 | 12 Ghi kết quả meeting của người giữ vai quản lý |
| Chuyển lớp | 21 | 23 | 21 | 2 Bàn giao của người giữ vai quản lý |
| Kết quả PA | 14 | 14 | 13 | 1 việc của chính Head |
| Vi phạm | 11 | 11 | 11 | |
| Chấm | 7 | 7 | 7 | |
| Báo cáo PH | 4 | 7 | 4 | 3 Báo cáo PH quá hạn của người giữ vai quản lý |
| Mô tả Case | 6 | 6 | 5 | 1 việc của chính Head (nhận xét) |
| Phương án | 4 | 4 | 4 | |
| Phân công | 3 | 4 | 3 | 1 Việc quản lý của người giữ vai quản lý |
| Thi thật | 3 | 3 | 3 | |
| Nhận Case | 1 | 1 | 1 | |
| Lộ trình | 1 | 1 | 1 | |
| **Tổng** | **126** | **145** | **124** | Tất cả − Tổng quan = 19 · Tổng quan − Của GV = 2 |

### Nơi nào đúng

Cả ba đúng theo định nghĩa của nó:

- Tổng quan: `plan.md` 1.6 N237 ① (chủ SP 17/12) chốt ô này đếm mọi vai, vì thế đổi tên thành **Người quá hạn** và ghi nhãn vai.
- Của GV: quy ước trong mã (OV-15d) là việc của **người khác**.

Điểm dễ hiểu lầm: tên **Người quá hạn** và **Của GV** nghe như một nhóm, nhưng một bên có việc của chính mình, một bên không.

Cần chủ SP quyết (khuyến nghị: giữ nguyên): có muốn Tổng quan cũng bỏ việc của chính mình để khớp `Của GV` không. Nếu bỏ, việc chấm bài quá hạn của Head không còn hiện ở "Người quá hạn".

## 25 · "Đã làm bài" mà không có điểm, ở tuần chưa tới

### Kết luận

Có người **nhập điểm rồi xoá điểm**. Lúc nhập, máy tự ghi "đã làm bài"; lúc xoá, máy **không trả lại**; sau đó tuần thi được dời ra sau. **Hiện vẫn ghi ra được.**

### Hai lượt được hỏi (theo nhật ký trên bản chép)

| Lượt | Kỹ năng | Diễn biến |
|---|---|---|
| 1342 | Writing | 26/10 nhập Task 1, gần một phút sau xoá · 27/10 dời W4 OCT → W2 FEB 2027 · 14/12 dời → W3 FEB 2027 |
| 2786 | Writing, Speaking | 06/12 nhập điểm · 07/12 điểm bị xoá, xoá MT rồi khôi phục (vẫn giữ "đã làm bài"), xếp → W1 JAN 2027 |

### Còn ghi được không

Còn (đọc mã + nhật ký, chưa bấm lại trên màn):

- Ghi "đã làm bài" khi có điểm là một chiều (`server/src/fasttrack/attempts.ts`, cuối `saveScore`). Xoá điểm không đổi trạng thái.
- Dời tuần giữ nguyên trạng thái, kể cả "đã làm bài" (dời cả đợt là chủ ý, PR-MTGON luật 1).
- Xoá MT rồi khôi phục cũng giữ.
- Chỉ đường **Thi lại** ở Kế hoạch Test (`server/src/keHoach/keHoachTest.ts`) xoá điểm và trả về "theo lịch".

### Cỡ trên toàn bản chép

- 38 kỹ năng của lượt đang mở ghi "đã làm bài" mà không có điểm. Phần lớn ở tuần này hoặc đã qua, có thể đúng là đã thi và đang chờ chấm; không phân biệt được chỉ bằng dữ liệu.
- **4 kỹ năng ở tuần chưa tới** (chắc chắn sai), thuộc 3 lượt: 1342 (Writing), 2786 (Writing, Speaking) ở BC; 555 (Reading) ở MB.

### Đề xuất (chưa làm, cần quyết)

Khi xoá ô điểm cuối cùng của một kỹ năng mà "đã làm bài" là do máy suy từ điểm: trả về "theo lịch". Không đụng "đã làm bài" do người xác nhận tay. 4 kỹ năng đang sai là dữ liệu thật, đợt này không sửa.
