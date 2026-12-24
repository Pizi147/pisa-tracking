# Bàn giao PR 28b, nửa đầu · Quét nền, Hoàn thành, bốn đường Công việc (N437)

Nhánh `claude/dot-28b-1-quet-nen-d805f5`, cắt từ 28a `fcc17a708`, chưa gộp main. Không có màn mới, không migrate, không đổi luật.
Số đo dưới đây lấy trên Turso giả với dữ liệu mẫu. **Chưa đo trên bản chép thật, chưa đo trên máy chủ, chưa chạy `npm run check` đầy đủ.**

| Việc | Commit | Đã làm |
|---|---|---|
| 3 | `d3ca7770b` | Mọi lượt quét nền của một trang đi chung một câu nhận mốc và một lô câu đọc |
| 4 | `686badda3` | Hoàn thành, Mở lại, ba khối chữ của panel việc gửi gộp |
| 5a | `57d7d2c7d` | Công việc, Đã hoàn thành, Học viên theo vai, việc của một lớp gửi câu đọc theo lô |

## Chờ PTA

1. **Đích 6 lượt của Việc 5a chưa đạt.** Đo lúc bộ nhớ máy chủ trống (vừa khởi động lại): `/my-work` còn 2–23 lượt (nhiều nhất ở Head, QT "Tất cả" bỏ Của tôi), `da-xong` 6–15, `theo-vai` 10–12, `viec-theo-em` 5–16. Phần còn lại là chuỗi câu chờ nhau (việc → Case → lượt thi → người dạy), muốn xuống nữa phải viết lại câu SQL. Khi bộ nhớ đã có, `/my-work` vẫn 2–5 lượt như trước đợt này. Đề xuất: chấp nhận số đã đo, như Việc 2 của 28a.
2. **Đích của Việc 3 là thêm 2 lượt, nay thêm 2–6 lượt** (CX "Tất cả" thêm 9; trước 6–24). Lô câu đọc đi trên ba kết nối nên tính là nhiều lượt dù chạy song song. Đề xuất: chấp nhận.
3. **Con số "7 → 2" và "7 → 3" của Việc 4** trong kế hoạch đếm theo cách khác. Số đo ở đây đếm cả câu đọc trước khi ghi và câu đọc lại để trả lời.
4. **Sửa một dòng ở khuôn 28a** (`platform/giaoDichGop.ts`): câu đọc kết thúc bằng `/* mot */` không bị đọc lại sau câu ghi. Chỉ `mocTuXongSos` (`yThuc/sosCha.ts`) dùng dấu này. Nhờ vậy bớt 360 câu đọc thừa trong chuỗi đo.
5. **Sửa một điều kiện trong phép kiểm KC-1 của 28a** (`prDot28a.tests.ts`). Phép này đòi khuôn của hai người trước phải bớt lượt ở mọi trang. `/my-work` nay tự gửi theo lô nên khuôn không bớt thêm: 12 → 13 lượt, thời gian chờ như nhau (bảng dưới). Riêng `/my-work` cho phép dư tối đa 2 lượt; sáu trang còn lại giữ nguyên điều kiện.

## Gộp với `dot-28b-2`

Thử gộp với `056cb04f3` (chưa có phần 5e) thì ba tệp xung đột:

| Tệp | Cách gộp |
|---|---|
| `tests/run.ts` | Giữ cả hai dòng gọi phép kiểm |
| `worklist/giaoViec.ts` | Hai phiên cùng tách câu đọc của panel việc. Các hàm `dongViec*`, `docTheoDoiViec`, `docMoTaViec`, `docLanGiao`, `docViecCon` chép y nguyên từ phiên kia; hợp nhất `docGiaoViec` (phiên kia) với `docKhoiViec` (phiên này) |
| `yThuc/baoPhTvv.ts` | Giữ cả hai phần |

Phiên kia đang sửa thêm `worklist/hvCuaToi.ts` cho 5e (chưa commit lúc thử), phiên này cũng sửa tệp đó. `routes/index.ts`, `yThuc/{phoiHop,sosCha,tuyen,xuLy}.ts` tự gộp được. Sau khi gộp nên chạy lại `prDot28b1`, `prDot28b2` rồi mới check.

## Lượt mạng trước → sau

**Việc 3 · Lượt mở trang gánh quét nền, không có gì tới hạn** (lượt / câu, cả trang)

| Vai | Của tôi | Tất cả | Tất cả, bỏ Của tôi | Lượt đầu ngày mới |
|---|---|---|---|---|
| Head | 27/123 → 9/50 | 27/207 → 9/78 | 28/250 → 10/93 | 38/134 → 15/60 |
| QT | 27/117 → 9/48 | 27/207 → 9/78 | 28/244 → 10/91 | 38/128 → 15/58 |
| GV, GVCN | 27/171 → 9/66 | – | – | 37/181 → 15/76 |
| CX | 8/12 → 5/12 | 27/192 → 13/140 | 27/192 → 12/144 | 17/21 → 10/20 |
| Admin | 17/29 → 5/22 | 19/39 → 7/27 | 21/45 → 7/30 | 26/38 → 11/30 |
| Head Tutor | 8/11 → 4/11 | – | – | – |
| BPXL | 8/12 → 4/12 | – | – | – |

Việc của một lớp: Head, QT 21/197 → 10/134; GV 21/155 → 10/106.
TVV khoảng 1310 lượt, không đổi: dữ liệu mẫu có lệnh chuyển lớp tới hạn thật ở lượt đó, nên máy phải chạy đoạn ghi.

**Việc 4 · Lưu trong panel việc** (`GHI_GOP=0` → nay)

| Thao tác | Trao đổi với PH | Phối hợp | Meeting | Tình hình | Nhắn tin |
|---|---|---|---|---|---|
| Ghi Kết quả | 20–35 → 9–12 | 23–25 → 10 | 21–25 → 10–12 | 23 → 17 | 17 → 9 |
| Hoàn thành | 26–61 → 15–34 | 28–41 → 16–28 | 28–39 → 15–25 | 28 → 20 | 19 → 14 |
| Bấm đôi Hoàn thành | 9–12 → 6–9 | 10–12 → 8–10 | – | – | – |
| Hoàn thành nhanh | 31–46 → 20–35 | 32–45 → 21–33 | – | – | – |
| Sửa Kết quả khi đã xong | 27–35 → 17–20 | 29–30 → 16 | 33–40 → 23–26 | – | – |
| Mở lại | 33–39 → 16–21 | 33–37 → 15–19 | 33–43 → 16–22 | 33 → 21 | 23 → 14 |
| Mô tả · mô tả việc chính | 25–31 → 14–16 · 53–55 → 23–24 | 27–28 → 15 · 47–50 → 23–24 | 22–29 → 13–17 · – | – | 19 → 12 · – |
| Xoá Kết quả | 34–42 → 12–18 | 32–34 → 12 | 30–42 → 15–19 | 34 → 20 | 28 → 14 |

Số câu của cả chuỗi: 8165 → 8641 (+5,8 %).

**Việc 5a · Mở trang lúc bộ nhớ máy chủ trống** (`/my-work`, `da-xong`, `theo-vai`: so với bản sau Việc 3; `viec-theo-em`: so với bản cũ)

| Đường | Trước → sau |
|---|---|
| `/my-work` | GV, GVCN 29 → 14 · Head 14 → 10 · QT 12 → 9 · TVV 14 → 5 · Admin 9 → 3 · CX, BPXL 6 → 4 · Head Tutor 5 → 2 |
| `/my-work?nguoi=tat-ca` | Head, QT 28 → 15 · CX 64 → 15 · Admin 14 → 9 |
| `/my-work?nguoi=tat-ca&cuaToi=0` | Head 40 → 23 · QT 38 → 22 · CX 66 → 17 · Admin 17 → 10 |
| `/my-work/da-xong` | TVV, Admin 20 → 6 · vai khác 22–23 → 8 |
| `/my-work/da-xong` Tất cả · của GV · Lưu trữ | 25–26 → 11 · 26–27 → 12 · 23–28 → 8–12 |
| `/hoc-vien-lop/theo-vai` | TVV 20 → 10–11 · CX 20 → 11–12 |
| `/classes/:id/viec-theo-em` | Head, QT 26–29 → 16 · GV, GVCN 25–28 → 13–15 · CX, BPXL 7 → 5 |

Số câu mỗi đường đổi nhiều nhất 1 câu. Lượt mở khi bộ nhớ đã có: không đổi (2–5).

**Thời gian chờ thật của Việc 5a** (GVCN thứ ba, mỗi lượt mạng trễ giả 25 ms)

| Đường | Bộ nhớ trống | Đã có khuôn của hai người trước |
|---|---|---|
| `/my-work` | 613 → 357 ms | 537 → 352 ms |
| `/my-work/da-xong` | 644 → 202 ms | 123 → 124 ms |

## Chỗ bỏ qua

- Lượt mở khi bộ nhớ đã có: cả bốn đường đã ≤ 7 lượt từ trước, không sửa thêm.
- `tests/tocDoDuong.ts` không sửa: tệp này đặt trần số câu, mà số câu không tăng. Trần lượt mạng của ba việc nằm ở `prDot28b1`.
- `kemTuyen` (khối Tuyến ghép vào câu trả lời, `routes/index.ts`) nằm ngoài giao dịch gộp của Việc 4, giữ nguyên.

## Chỗ nên soi khi rà

- **Thứ tự ở `/my-work`:** quét nền chạy trước khi đọc việc giao. Ở lượt có việc tới hạn, danh sách có thể mới hơn bản cũ một lần mở trang.
- **Mốc quét:** mỗi mốc vẫn riêng. Một lượt quét lỗi chỉ trả mốc của chính nó về trống; 15 giây và 60 giây không đổi.
- **`chipHocVien` và `myWork`** cũng được Tổng quan dùng (đường của `dot-28b-2`).
- **`motLanTinh`:** kết quả chạy thử chỉ dùng được một lần, nên mỗi hàm bọc chỉ gọi thật một lần rồi giữ vào biến. Gọi lần hai thì đọc lại từ đầu.

## Phép kiểm

`server/src/tests/prDot28b1.tests.ts`, 15 phép:

- **QN-1 đến QN-6 (Việc 3):** hai người mở cùng lúc, một lượt quét lỗi, không có gì tới hạn, từng loại việc tới hạn, nhiều loại cùng lúc, sang ngày mới. So mọi bảng với cách gọi từng lượt quét rời.
- **HT-1 đến HT-5 (Việc 4):** so câu trả lời và mọi bảng với `GHI_GOP=0`; người khác lưu chen vào; mất kết nối ở từng câu ghi; câu nhật ký hỏng; "Cùng báo" nhiều việc một HV.
- **5a-1 đến 5a-4 (Việc 5a):** 43 cặp vai và đường, câu trả lời giống hệt cách đọc từng câu, kèm trần lượt mạng.

Kết quả trên bản `57d7d2c7d`:

- `prDot28b1`: 15 phép đạt, EXIT 0.
- 31 tệp liên quan (Công việc, Đã hoàn thành, Hoàn thành, Phối hợp, đọc trước, 28a…): EXIT 0.
- Tốc độ (`tocDo.run`): 98 phép đạt, EXIT 0.
- **Chưa chạy:** `npm run check` đầy đủ và `sqld` (PTA chạy sau khi ghép hai nhánh).

## Để bấm thử cuối

- GV: mở Công việc, chuyển Của tôi / Tất cả, mở Đã hoàn thành; số việc như trước.
- Head: mở một việc Trao đổi với PH, ghi Kết quả, Hoàn thành, Mở lại, sửa Mô tả.
- TVV, CX: mở Học viên & Lớp, lọc chi nhánh.
- Head: đặt lệnh chuyển lớp tới ngày, mở Công việc sau một phút, HV đã sang lớp mới.
