# Bàn giao Đợt 61 · lỗi bấm thử theo vai

Nhánh `claude/dot-61-loi-bam-thu`. Xong lô 1 (ý 1 đến 12) và ý 23. Đã gộp main (#3679) và Đợt 48 lượt 2 (`b1626bbfb`). Chưa chạy `npm run check` đầy đủ.
Phép kiểm: `server/src/tests/prDot61.tests.ts` (đăng ký cuối `run.ts`). Chữ mới có bản Anh ở `shared/i18n/en/dot61.ts`.

## Lô 1

| Ý | Nguyên nhân | Sửa ở đâu | Đã kiểm |
|---|---|---|---|
| 1 | Bước Trao đổi với PH bị bỏ thì không tính là "đã có", nên Meeting sinh việc TVV thay | `yThuc/phoiHop.ts` `dongBoViecTvv` | D61-1a, 1b, 1c đỏ rồi xanh; thử 6 lượt trên bản chép dữ liệu thật, mọi đường và Hoàn tác ra 0 hoặc 1 việc |
| 2 | Bước `len_sos` lấy lúc mở tuyến | `yThuc/tuyen.ts`: lấy ngày dòng Chọn bước. Không đổi `SOS_LUC` | D61-2 |
| 3 | Web ghi cứng "Mô tả Case" cho mọi kỹ năng | `tenViecCase` (`shared/domain/sos.ts`), dùng ở `KhungViecChung.tsx` | D61-3 |
| 4 | `tomPa` đếm cả PA chờ | `shared/domain/hoSoHocVien.ts` trả thêm chữ, `BaNhom.tsx` | D61-4 |
| 5 | Gom theo trạng thái chứ không theo chữ hiện ra | `KhoiCasePa.tsx` đếm theo chữ | Ảnh trên bản chép: "2 chờ mô tả Case · 3 chờ xác nhận PA"; không có phép kiểm máy |
| 6 | Không phải lỗi, xem [XM] | Không sửa | Chạy `myWork` của mọi tài khoản quản lý trên bản chép: chênh đúng bằng số dòng theo dõi Báo cáo PH |
| 7 | Thẻ kỹ năng không đọc kỹ năng đã bỏ; mô tả tuyến kể TVV theo Meeting; hai nhãn thiếu bản dịch | `NganCase.tsx` đọc `kyNangBo`; `moTaSosTuDong` dùng cùng luật với ý 1 | D61-7. Nhãn tiếng Anh: xem [XM] |
| 8 | Nhiều nơi gọi thẳng `nhanLoaiXuLy` với bậc đang giữ | `TEN_LAN_SQL` (`shared/domain/baoPhTvv.ts`), `tenLan`, `laLanKhongNang` (`yThuc/baoPhTvv.ts`), dùng ở 12 tệp | D61-8a, 8b, 8c |
| 9 | Hoàn tác của Rút là gửi yêu cầu mới, không đụng tin của lần rút | `yThuc/traLai.ts` `thuTinDaRut` | D61-9 đỏ khi gỡ sửa |
| 10 | Một câu cho cả HV chưa có bậc | `chuDuBa` (`shared/domain/yThuc.ts`), hai chỗ ở `yThuc/xuLy.ts` | D61-10 |
| 11 | "Chưa hoàn thành · 1/2 nội dung" là một dòng không xuống được, ăn hết bề ngang | `KhoiGiaoViec.tsx`: "1/2 nội dung" xuống dưới nút | Ảnh 1440, 1280 |
| 12 | Máy chủ không trả tên vi phạm đã xoá | `platform/khoiPhucRac.ts`, `TangViPham.tsx` | D61-12, ảnh |
| 23 | Tin gán lớp gửi sau khi đã chụp bản Hoàn tác | `classes/xepLichLop.ts`: chụp cả tin rồi mới lưu | D61-23 đỏ khi gỡ sửa |

## [XM]
- **Ý 1.** Dữ liệu cũ có một việc TVV thừa, đã đóng: để yên. Bỏ bước ở "Đổi bước" thì tin cũ của việc từng có thật vẫn còn, như trước.
- **Ý 3.** S chấm chéo: Công việc ghi "Xác nhận Case", tuyến và hàng "Đã giao" ghi "Mô tả Case". Không gộp tên.
- **Ý 6.** Mục Quá hạn đếm cả dòng theo dõi Báo cáo PH, đầu trang thì không. Chủ SP đã chốt 24/12 (Đợt 25 c7, N234): "Giữ hai số như vậy".
- **Ý 7.** "Tiến bộ", "Vấn đề tồn đọng" là nhãn LƯU cùng nội dung trong ô (N479), không qua bản dịch. Dịch thì chữ đã lưu lẫn hai thứ tiếng và phép đếm "chỉ có nhãn" sai. Để nguyên.
- **Ý 7, thẻ kỹ năng.** Tuyến ghi "Chờ Head duyệt bỏ", thẻ ghi "Chờ duyệt bỏ": chữ đủ làm cả hàng thẻ cao lên ba dòng.
- **Ý 8.** Nhãn nhật ký và chữ lưu ở việc cũ đã xong giữ nguyên. 40 lần cũ không ghi cách xử lý được đọc là không nâng theo luật sẵn có.
- **Ý 9.** Hoàn tác vẫn tạo yêu cầu mới, hạn tính từ hôm nay (đường cũ, bấm thử đã ghi là ổn). Muốn giữ hạn cũ thì cần đường "bỏ rút" riêng.
- **Ý 23.** Hoàn tác gỡ cả tin đã đọc, như mọi Hoàn tác dùng `GhiDao`.

## Còn lại
Thứ tự: ý 22 (nặng nhất), lô 2 (13 đến 21), rồi 24 đến 29. Ý 17 xem lại `tomPa` của ý 4 trước khi sửa. Mục "Chờ chủ SP" không làm.

## Để bấm thử cuối
- GVCN rút yêu cầu trả lại rồi Hoàn tác, mở chuông GV.
- Bỏ một kỹ năng ở Chọn bước, mở panel Case của kỹ năng khác: thẻ ghi "Chờ duyệt bỏ".
- HV chưa có bậc, đang chọn không nâng thì vi phạm thứ ba vào: đọc câu báo.
