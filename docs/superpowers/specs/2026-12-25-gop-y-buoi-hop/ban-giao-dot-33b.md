# Bàn giao · Đợt 33b: PA mới ghi kết quả 4 tuần một lần (N469)

Nhánh `claude/dot-33b-kq-pa-4-tuan`. Có migrate (thêm một bản Hạn mặc định và một chỉ mục), không sửa dòng PA nào. Form Kết quả PA không đổi.

## Đã làm
- **Bản hạn mới:** `migrate/prDot33bKqPa.ts`, chạy một lần (khoá `pr_dot33b_ngay_ap_dung`). Đổi "Ghi kết quả PA" từ 2 thành 4 tuần, áp cho PA bắt đầu từ hôm sau ngày lên bản. Quản trị đã tự đặt số khác 2 thì giữ số đó. Có trong lịch sử Hạn mặc định, Khôi phục được.
- **Một hàm tính hạn:** `hanKyGhiKetQua` (`shared/domain/week.ts`) nhận thêm mốc PA. PA kỳ 1–2 tuần hoặc chưa có mốc thì ra đúng hạn như cũ.
- **Mốc đổi thì hạn đổi theo:** mọi nơi ghi `followup_due` gọi `hanKhiDoiMoc` (`shared/domain/kyPa.ts`). Kỳ đã tới hạn hoặc quá hạn thì giữ. Hoàn tác trả cả hạn và mốc.
- **MT kế chốt điểm:** Kết quả cuối mở ngay. Hạn là ngày muộn hơn giữa hạn đang có và ngày chốt + 2.
- **Chữ kỳ, "ghi bù n kỳ", ngày mở:** tính theo kỳ của từng PA. Máy chủ và web dùng chung hàm.
- **Sổ nghĩa vụ:** PA cũ bằng nhau từng dòng trước và sau (33b-22).
- **Phép kiểm:** `prDot33b.tests.ts`, từ 33b-1 đến 33b-36.

## PTA so PA đang chạy trên bản chép `mig.sqlite`
Script `so-pa-dang-chay.mjs` (cùng thư mục này) không ghi vào tệp đưa vào và chỉ in id. Cần hai thư mục mã đã `npm run build:server`: `<gốc>` là main trước khi gộp, `<mới>` là nhánh này. Đừng để biến `TURSO_*` trong cửa sổ lệnh.

1. Chép `mig.sqlite` ra scratchpad thành `truoc.sqlite` và `sau.sqlite`. Bản gốc chỉ đọc.
2. Migrate mỗi bản bằng mã của nó. Chạy lần hai trên `sau.sqlite` phải báo không có gì để nâng cấp.

```bash
PISA_DB=<scratchpad>/truoc.sqlite node <gốc>/dist-server/server/src/migrate/run.js
```
```bash
PISA_DB=<scratchpad>/sau.sqlite node <mới>/dist-server/server/src/migrate/run.js
```

3. Chụp hai bản rồi so.

```bash
node so-pa-dang-chay.mjs chup <gốc> <scratchpad>/truoc.sqlite <scratchpad>/truoc.json
```
```bash
node so-pa-dang-chay.mjs chup <mới> <scratchpad>/sau.sqlite <scratchpad>/sau.json
```
```bash
node so-pa-dang-chay.mjs so <scratchpad>/truoc.json <scratchpad>/sau.json
```

`EXIT 0`: PA bắt đầu trước ngày áp dụng có 0 dòng khác. `EXIT 1`: có khác, in id. `EXIT 2`: không so được. PA bắt đầu từ ngày áp dụng in thành nhóm riêng, không tính vào EXIT (xem [XM] 1).

## Số đo
Dữ liệu demo, ngày 05/10/2026; máy cloud không có `mig.sqlite`. Đo trước khi ghép 33d.

| Đo | Trước | Sau |
|---|---|---|
| `/my-work`, 22 GV và quản lý: câu SQL | 851 | 851 |
| `/my-work`: dòng đọc | 6.053 | 6.053 |
| `/my-work`: cỡ trả về | 288.323 byte | 289.155 byte (kỳ của 9 dòng PA 4 tuần) |
| Câu đọc việc Kết quả PA (`EXPLAIN`) | 29 dòng, một chỉ mục | 33 dòng, hai chỉ mục |
| 31 PA cũ, so ở 4 ngày từ 14/09 đến 28/12/2026 | | 0 dòng khác |

## [XM]
**Đã chốt 25/12**
1. **PA đã xác nhận trước ngày lên bản nhưng ngày bắt đầu ở sau đó: "Giữ kỳ 4 tuần".** Tính là PA mới: hạn đang có giữ nguyên, các kỳ sau là 4 tuần (phép kiểm 33b-36). Nếu GV bỏ quên thì số kỳ nợ khác cách tính cũ. Script in riêng nhóm này để PTA đếm trên dữ liệu thật.

**Cần chủ SP hoặc PTA quyết**

2. **Kỳ 3 tuần do Quản trị tự đặt** cũng gộp kỳ cuối, ngưỡng là nửa kỳ. Kế hoạch chỉ nói kỳ 4 tuần.
3. **PA của GV chỉ bị kéo mốc theo PA khác** không gộp kỳ cuối, vì tới mốc PA đó không khép.
4. **HV nghỉ rồi quay lại khi mốc PA đã qua:** hạn là đủ một kỳ từ ngày quay lại, nhưng mở ghi ngay.

**Cách đã chọn ở chỗ kế hoạch không nói**

5. "Ngày chốt" là ngày làm việc lúc lưu điểm MT, không phải ngày thi.
6. MT kế chốt khi một kỳ giữa đang nợ: hạn kỳ đó giữ. Hạn cuối đã quá mà MT chốt trễ: dời theo ngày chốt + 2.
7. Kỳ đã mở ghi (hạn − 2) nhưng chưa tới hạn vẫn đổi hạn khi mốc đổi. Mốc lùi về quá khứ thì giữ hạn.
8. Chữ kỳ bắt đầu từ tuần chứa hạn trước. Chỉ cách này ra đúng "W1–W4 JAN" như kế hoạch.
9. PA một buổi giữ chữ kỳ và nhãn "2 tuần" như nay. Ô "Tiến triển (n tuần)" đổi số theo kỳ của PA 4 tuần.
10. Phân tích, bảng hiệu quả PA: hạn của kỳ ghi bù ở PA một buổi nay theo đúng kỳ 1 tuần (trước nhân 14 ngày). Số đúng hạn không đổi.
11. PA mới bị bỏ quên trên một kỳ: sổ nghĩa vụ tính theo mốc hiện tại, không theo mốc lúc đó.
12. Xếp bù trên kỳ cuối đã gộp cộng 7 ngày cho cả hạn và mốc nên chữ kỳ có thể lệch một tuần.
13. DB mới có hai bản hạn cùng ngày khởi tạo. Bộ demo giữ 2 tuần cho PA cũ.
14. Hướng dẫn GV bỏ chữ "(2 tuần)", nhịp ghi thành "Theo kỳ PA".

**Có sẵn từ trước, không sửa**

15. Mốc "đến MT kế" đã có ngày thì không tự dời ở mọi đường đổi lịch MT.
16. HV quay lại học làm hạn rời lưới, nên GV cũ sau chuyển lớp có thể được thả Case sớm hơn kỳ cuối.

## Đã mở trên web demo, chưa kiểm phần còn lại
- **Đã mở (1440 và 1280, nền tối, hôm nay là 21/10/26):** bốn PA bắt đầu 21/09/26 được đặt mốc và hạn thẳng trong bản chép demo. Vai GV Phạm Thu Trang.

| Mốc | Hạn | Màn hiện |
|---|---|---|
| 25/10/26 | 29/10/26 | nút Ghi kết quả tắt, "mở từ 26/10/26"; nằm ở khối "PA đang chạy" |
| 15/11/26 | 22/10/26 | mở ghi; form "Kết quả PA · W4 SEP – W3 OCT", "Tiến triển (4 tuần)" |
| không có | 22/10/26 | mở ghi, kỳ W4 SEP – W3 OCT |
| 11/10/26 | 15/10/26 | "Kết quả cuối", quá hạn, kỳ W4 SEP – W2 OCT |

  Hạn giống nhau ở Công việc, Cần chú ý của hồ sơ HV và panel Case. Không tràn ngang, không lỗi trong trình duyệt.
- **Máy kiểm giao diện** (`kiem.mjs --tu 1280 --bo 63,19`) trên 20 tệp web đã sửa: 33 phải sửa, 25 nên xem, y hệt main. Bộ impeccable phải chạy riêng vì tệp chạy của plugin lỗi xuống dòng trên Linux: 1 lỗi, cũng có ở main.
- **Chưa kiểm:** bản chép dữ liệu thật; lưu một kết quả hay Hoàn tác bằng tay trên web (mới có phép kiểm máy chủ); màn Tổng quan, bảng điểm lớp và trang MT trên web.

## Để bấm thử cuối
Dùng PA bắt đầu từ ngày áp dụng, trừ bước 5.
1. **GV, Công việc:** PA mới chỉ có một việc Kết quả PA mỗi tháng. Chữ kỳ khoảng 4 tuần ("W1–W4 JAN"), trước ngày mở thì hiện "mở từ {ngày}".
2. **GV, form Kết quả PA:** ghi kỳ 1. Việc rời danh sách, kỳ kế cách 4 tuần hoặc gộp về thứ Năm tuần sau mốc.
3. **Hạn khớp nhau:** một PA phải cùng hạn ở Công việc, panel Case, Hồ sơ HV, Tổng quan và "PA đang chạy".
4. **Head đổi lịch MT của HV:** kỳ chưa tới thì hạn dời theo, kỳ đang nợ thì giữ. Đổi lịch về chỗ cũ: hạn và mốc về như trước.
5. **GV giữ PA cũ:** chữ kỳ vẫn 2 tuần, hạn không đổi.
6. **MT kế đạt, chốt điểm:** Kết quả cuối mở ngay, không phải chờ.
7. **Quản trị, Hạn mặc định:** dòng "Ghi kết quả PA" là 4 tuần, lịch sử có bản mới, Khôi phục được.
8. **Màn 1440 và 1280:** chữ kỳ dài hơn không tràn ở bảng PA đang chạy và panel Case.
