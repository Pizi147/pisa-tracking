# Bàn giao: hạn việc của BPXL và hạn 23:59 (N430)

Nhánh `claude/han-bpxl`. Phép kiểm mới ở `server/src/tests/hanBpxl.tests.ts` (HB-1 đến HB-10, thêm HB-2b), mỗi phép đều thấy đỏ trước rồi xanh. Mỗi việc một commit. Migrate chỉ đặt một khoá, không sửa dữ liệu. Không chạm DB thật.

## Trước và sau

| Việc của BPXL | Hạn trước | Hạn sau | Phép kiểm |
|---|---|---|---|
| Nhận thông tin · Chuyển lớp | Chủ nhật trước tuần HV vào sớm nhất | `hanChuNhat(ngày ra lệnh)` | HB-1, HB-4 |
| … đang mở, nhận thêm HV hoặc HV về lại | tính lại theo tuần vào | `hanChuNhat(ngày thêm)`, kể cả việc cũ | HB-2, HB-2b |
| … HV rời, HV đổi tuần vào | tính lại theo tuần vào | giữ hạn | HB-2 |
| Nhận thông tin · Đổi GV | Chủ nhật trước tuần GV mới dạy | `hanChuNhat(ngày lưu)` | HB-5 |
| … đang mở, thêm cặp | hạn sớm hơn trong hai hạn | `hanChuNhat(ngày thêm)` | HB-5 |
| Xếp lịch họp (SOS, vi phạm) | theo Case & SOS / Hạn mặc định | `hanChuNhat(ngày tạo)` nếu tạo từ ngày lên bản; tạo trước thì giữ | HB-6 đến HB-9 |
| Ô giờ của hạn không giờ | trống, "Hết ngày" | "23:59", vẫn lưu không giờ | HB-10 |

BPXL tự chọn hạn thì theo hạn đã chọn (HB-3). Không đổi: Trao đổi với PH, Bàn giao, Chờ duyệt, Kết quả họp.

## Quyết định khi làm (kế hoạch chưa nói rõ)

1. **Đổi mốc hiệu lực của lịch đổi GV thì giữ hạn BPXL.** Bỏ câu cập nhật hạn theo mốc ở `dongBoNhanTinDoi`, vì hạn không còn theo tuần dạy.
2. **Panel Chuyển lớp nhận hạn BPXL từ máy chủ** (trường mới `hanNhanTin`), không tự tính ở web như kế hoạch ghi. Lý do: HV đã có trong việc đang mở thì việc đó giữ hạn cũ, web tính theo hôm nay sẽ hiện sai.
3. **`NhanTinLop` bỏ thêm trường `mo`**, không còn ai dùng.
4. **`hanChuNhat` nằm ở `display.ts`**, các nơi dùng nhập thẳng; `baoPhTvv.ts` không xuất lại.
5. **Hai mốc Meeting (PR-63 và N430) đọc chung một câu** (`cauHinh.ts`). Đọc riêng thì `/my-work` vượt trần câu và trần lượt mạng; đọc chung thì bằng main, không nâng trần nào.
6. **Chụp lại 3 mã băm TD4-a** (`tocDo.run.ts`): tắt riêng dòng luật mới thì cả 11 mã trùng ảnh cũ, nên chênh lệch chỉ do hạn Xếp lịch họp.
7. **Bấm vào ô giờ thì chọn sẵn chữ**, vì ô nay có "23:59"; gõ là thay luôn, không phải xoá.

8. **Hạn đã lưu đúng 23:59 cũng coi là hết ngày**, giống hạn không giờ.

Phép kiểm cũ khoá luật cũ, giữ mã, sửa ca theo N430: `prDot10` (phần BPXL), `prDot13` (hộp Lưu phân công), `prDot25b` (`D25b-2d`), `prDon63` (`PR-63 ý 1`), `prGiaoViec` (`GV2-3`).

## Tệp phiên khác đang sửa

Không đụng tệp nào của Đợt 26 hay Hạng mục.

## Báo PTA

`kiem.mjs` trên cloud báo "KHÔNG KIỂM ĐƯỢC impeccable": tệp chạy `impeccable` trong plugin có dấu xuống dòng kiểu Windows (CRLF). Lần này chạy trên bản chép đã bỏ CR ở scratchpad nên kiểm đủ cả ba bộ; plugin gốc cần sửa để phiên cloud sau không vấp.

## PTA thử trên bản chép

1. Trước và sau migrate, đếm việc Nhận thông tin và phần Xếp lịch họp đang mở theo hạn: hai bảng phải giống hệt nhau.
2. Chạy migrate hai lần: `demo_config` có đúng một khoá `n430_han_bpxl_da_chay`, giá trị là ngày chạy lần đầu.
3. Một việc Nhận thông tin đang mở từ trước: chuyển thêm một HV vào cùng lớp. Hạn thành `hanChuNhat(hôm nay)`. Hạn này có thể muộn hơn hạn cũ.
4. Một phần Xếp lịch họp tạo mới: cùng hạn ở Công việc, panel, Đang theo dõi và tuyến.
5. Quản trị › Hạn mặc định: sửa một dòng khác rồi lưu; bản lưu vẫn còn `xep_lich_vi_pham` cho việc cũ.

## Để bấm thử cuối

1. **GVCN / Head, Chuyển lớp:** chọn tuần vào cách 3 tuần. Dòng BPXL ghi hạn tuần này, dòng Trao đổi với PH ghi Chủ nhật trước tuần vào. Lưu xong, hạn ở Công việc của BPXL đúng như hộp vừa báo. Thử cả nhiều HV và Cuối khoá.
2. **Head, Phân công GV:** đổi GV "Từ tuần" cách 3 tuần. Hộp Lưu ghi hạn BPXL tuần này, hạn Bàn giao vẫn Chủ nhật trước tuần dạy.
3. **Admin, Hạn mặc định:** không còn dòng "Xếp lịch họp vi phạm".
4. **Ô giờ, mọi vai:** sáu chỗ đã mở xem ở 1440 và đều hiện 23:59: hạn ở panel việc, Giao việc, từng việc con trong Giao việc, + Việc con, Đề nghị hạn mới, Gia hạn. Bấm lại bằng tay: gõ đè giờ, xoá trống, chọn 14:00 rồi về 23:59, Hoàn tác.
