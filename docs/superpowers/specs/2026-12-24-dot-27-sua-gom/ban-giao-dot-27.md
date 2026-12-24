# Bàn giao Đợt 27: gom sửa lỗi (N422, N432, N433, N434 lý do)

Nhánh `claude/dot-27-sua-gom`. Làm đủ Việc 1 đến Việc 10 và ba phép kiểm bù. Phép kiểm ở `server/src/tests/prDot27.tests.ts` (34 phép). Không có migrate, không chạm dữ liệu thật. Số liệu check ở mô tả PR.

## Trước và sau

| Việc | Trước | Sau | Phép kiểm |
|---|---|---|---|
| 1 · N434 Lý do bỏ bước | bốn nút chọn, "Khác" mới được gõ | một ô "Lý do *" tự gõ, con trỏ nằm sẵn; mọi nơi hiện đúng chữ đã gõ | D27-1a, 1b, 1c |
| 2 · N433 Lịch sử Case | "Trượt lại MT3", ngày máy ghi | "Chưa đạt tiếp ở MT3 · W3 AUG (gốc W2 AUG)" | D27-2a đến 2d |
| 3 · N422 Trao đổi với PH đã xong | mở việc này thấy cả nội dung việc loại khác | việc nào ra việc nấy, cùng loại vẫn gộp | D27-3a, 3b |
| 4 · Hộp Lưu phân công | lạc ở góc trái màn | sát mép trái panel | ảnh 1440, 1280 |
| 5 · Sửa kết quả PA | không có Hoàn tác | "Đã sửa kết quả · Hoàn tác", về đúng bản trước | D27-5a, 5b, 5c |
| 6 · N432 Trả bài về lớp cũ | chưa có lệnh | `npm run tra-bai-ve-lop-cu` | D27-6a đến 6g |
| 7 · Lớp thiếu GVCN; hai MT cùng tuần | ghi tên chi nhánh; thứ tự lộn | "Chưa có GVCN"; MT số nhỏ trước | D27-7 |
| 8 · Bản Anh, bảng Case | "Expand" bẻ hai dòng | một dòng; bản Việt không đổi | ảnh 1440, 1280 |
| 9 · Sửa Học tiếp | lịch thi người khác vừa đổi bị lùi về ngày cũ | giữ lịch đang có | D27-9a đến 9g |
| 10 · Hoàn tác Chuyển lớp, Đổi GV | hạn việc Nhận thông tin giữ hạn mới | hạn về đúng như trước khi thêm | D27-10a, 10b |

Tắt phần sửa thì phép kiểm đỏ đúng chỗ: đã thử với Việc 3, 9, 10. Chưa thử riêng từng phép của các việc còn lại.

## Quyết định khi làm

1. **Việc 10 trả đúng hạn đã chụp lúc lưu**, không "tính lại từ ngày giao của các cặp còn lại" như câu kế hoạch cho Đổi GV. Lý do: việc có trước N430 mà tính lại thì ra ngày đã qua, đỏ oan. Huỷ lịch đổi GV và Đổi mốc vẫn giữ hạn như N430.
2. **Đổi kỳ vọng cuối của HB-5** (`hanBpxl.tests.ts`): Hoàn tác cặp thứ hai thì hạn về `2027-01-03`, trước đây giữ `2027-01-05`. Đây là chính điều Việc 10 sửa.
3. **Việc 1: mở hộp trong panel thì cuộn đủ để thấy cả nút gửi** (`scroll-mb-24` ở ô Lý do). Trước đó nút nằm khuất sau chân panel.
4. **Việc 2: mốc gắn lượt thi không còn chú thích ngày máy ghi khi rê chuột**, vì dòng đã ghi tuần thi thật. Mốc mở Case có dữ liệu tuần nhưng Lịch sử vốn không hiện mốc này.
5. **Việc 6 chỉ trả bài có tuần thi trước hẳn tuần HV vào lớp mới** (theo `lopLucThi`). Bài thi đúng tuần chuyển thì giữ ở lớp mới.
6. **Việc 8 chạm ba dòng CSS**, kế hoạch dự tính một: khung thường, khung ≤ 1340 px và luật bản Anh.
7. **Việc 9: 9f và 9g xanh ngay**, đúng như kế hoạch đoán đã sửa ở Đợt 25b.
8. **Việc 10 có sửa `phanCongGv.ts`**, tệp nằm trong danh sách giữ cho N430. N430 đã vào main nên không còn phiên nào giữ.
9. **Check lần đầu đỏ, đã sửa trong đợt:** Việc 10 thêm một câu đọc nên vượt trần tốc độ một câu (hai phép, nay lấy hạn cũ từ câu đọc có sẵn, trần giữ nguyên); Việc 5 đổi dòng code mà PR-64 và GN-9 đang dò chữ (viết lại dòng đó, hai phép kiểm giữ nguyên); `man-gv.json` thiếu tệp mới `nguoiHien.ts`.

## Chưa làm, còn hở

- **Việc 5, ca không có nút Hoàn tác:** bản cũ hoặc bản mới kèm Điều chỉnh, Thay PA, Xin hỗ trợ, Mini Test, đề xuất PA; hoặc lần sửa làm Case đổi trạng thái. Lần ghi rất cũ có ghi chú dưới 8 ký tự mà đã sửa chữ thì máy chủ từ chối lúc Hoàn tác, web hiện câu lỗi.
- **Việc 10, hai lượt cùng thêm vào một việc:** hoàn tác lượt trước rồi mới lượt sau thì hạn dừng ở hạn lượt trước đã đặt (có chú thích `shortcut:` ở `traHanNhanTin`).
- **Việc 10, HV của lượt sau quay lại dòng cũ của việc:** không được tính là "lượt sau". Hiếm.
- **Việc 10, bản ghi Hoàn tác lưu trước bản này:** không có hạn cũ, nên giữ hạn như N430.
- **Việc 10, chưa có phép kiểm riêng:** "Ngay hôm nay", duyệt đề xuất và Học tiếp có đổi lớp. Đọc code thì ba đường này đã chụp sẵn việc Nhận thông tin, nên không sửa.
- **Việc 10, chưa kiểm:** HV là người duy nhất của việc cũ, đổi sang lớp khác rồi Hoàn tác thì có vẻ máy sinh việc mới với hạn mới.
- **Việc 4:** ở 1280 hộp rộng 556 px lấn 4 px vào mép trống của panel, không che chữ. Muốn hết phải sửa `NoiNeo` hoặc bề rộng hộp. Mới chụp lối mở từ hồ sơ lớp, chưa chụp lối mở từ Quản trị.
- **Việc 7:** hai MT cùng tuần chỉ có phép kiểm, chưa có ảnh.
- **`kiem.mjs`:** chưa chạy, phiên này không có skill `thiet-ke`.

## Cách chạy lệnh Việc 6 (PTA, trên bản chép)

Chép `mig.sqlite` ra scratchpad trước, đặt `PISA_DB` là bản chép đó, và không có biến `TURSO_DATABASE_URL`. Thiếu một trong hai thì lệnh từ chối trước khi mở kho.

Chạy thử, không ghi gì:

```bash
npm run tra-bai-ve-lop-cu
```

Ghi:

```bash
npm run tra-bai-ve-lop-cu -- --lam
```

Trả lại như trước:

```bash
npm run tra-bai-ve-lop-cu -- --hoan-tac
```

Cần xem trên bản chép:

1. Số bài chạy thử báo có khớp 4 bài thường và 18 bài lịch sử không; ba bài "chưa rõ" phải nằm ở phần chỉ báo.
2. Chạy `--lam` lần hai: 0 bài.
3. Sau `--hoan-tac`: chạy thử lại ra đúng số ban đầu.

Trên DB demo đã thử đủ vòng: thấy 1 bài, `--lam` trả 1, chạy lại 0, `--hoan-tac` trả lại 1, lần hai 0.

## Chờ PTA

1. Tiêu đề "Bỏ {n} nội dung · chọn lý do" (bỏ nhiều nội dung Trao đổi với PH cùng lúc) giữ nguyên theo kế hoạch, dù hộp không còn nút chọn. Đề xuất đổi thành "Bỏ {n} nội dung".
2. Có cần thêm lệnh Việc 6 vào `TRIEN_KHAI.md` không. Phiên này chưa thêm.
3. Việc 4: có muốn bỏ nốt 4 px lấn mép ở 1280 không.

## Để bấm thử cuối

1. **GVCN, bỏ việc phối hợp SOS:** mở việc "Trao đổi ngắn với HV", ⋯ › Đề nghị bỏ. Gõ lý do, Enter gửi; Head thấy đúng chữ đó ở thẻ duyệt. Gõ dở rồi Esc: hỏi một lần.
2. **TVV, bỏ việc Trao đổi với PH:** ⋯ › Bỏ việc, gõ lý do, rồi Hoàn tác.
3. **Head, sửa kết quả PA:** sửa "Đạt" thành "Chưa đạt", bấm Hoàn tác. Kết quả, hạn kỳ kế và buổi Tutor về như cũ.
4. **Head, Phân công GV:** mở từ hồ sơ lớp và từ Quản trị, đổi GV, bấm Lưu. Hộp nằm sát panel.
5. **GVCN hoặc Head, Chuyển lớp:** thêm một HV vào lớp đang có việc Nhận thông tin, rồi Hoàn tác. Hạn việc của BPXL về như trước. Làm tương tự với Đổi GV.
6. **GVCN, Học tiếp:** đặt Học tiếp kèm lịch thi, đổi lịch thi ở hồ sơ HV, rồi sửa Target của Học tiếp. Lịch thi vẫn là lịch vừa đổi.
