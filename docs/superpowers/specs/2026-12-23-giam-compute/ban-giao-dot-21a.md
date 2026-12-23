# Bàn giao Đợt 21a · Việc 5: thao tác lưu gửi gộp câu (N399)

Nhánh `cloud/dot-21a`, gốc `main` 899ef9e, đã gộp nhánh Đợt 20 (`2ea7628`). Không mở PR, không đẩy lên `main`. Chưa thử trên bản chép dữ liệu thật vì cloud không có bản chép.

| Phần | Commit | Kết quả |
|---|---|---|
| Lưu một ô điểm | `f4dc0eb` | 10–25 lượt mạng, đạt mục tiêu ≤ 25 |
| Hoàn tác phân công báo lỗi 500 trên Turso (lỗi có từ trước) | `b038895` | Đã sửa một câu SQL, xem mục "Lỗi có sẵn" |
| Lưu phân công | `925e63b` | 49–60 lượt mạng (trước 96–175) |
| Chuyển lớp một HV, chốt cả lớp, chuyển từ tuần sau | `a95e67b` | 64–79 lượt mạng (trước 198–420); ca nặng trong phép kiểm tới 129 |

`e055bc0` chỉ sửa máy soi của bộ kiểm.

Tắt khẩn cấp: đặt `GHI_GOP=0` thì mọi thao tác lưu về cách cũ, từng câu một. Biến đọc lúc chạy.

## Số đo

Lượt mạng qua Turso giả, dữ liệu mẫu, kết nối ấm, cùng các ca ở hai cột. Dữ liệu thật có thể khác: con số 80 · 103 · 218 của kế hoạch đo trên bản chép thật, chưa đo lại được ở đây.

| Đường | Trước | Sau | Câu, trước → sau |
|---|---|---|---|
| Lưu một ô điểm (12 lượt test × điểm thấp, điểm cao) | 88–168 | 10–25 | chưa so cùng ca; bản mới 99–187 |
| Lưu phân công một lớp (6 ca) | 175 · 97 · 96 · 130 · 97 · 114 | 50 · 50 · 49 · 59 · 50 · 60 | 91–111 → 102–132 |
| Chuyển lớp "Ngay hôm nay" (6 ca) | 420 · 210 · 229 · 212 · 198 · 199 | 79 · 67 · 76 · 69 · 64 · 64 | 187–217 → 196–241 |

- Hai đường sau: số câu tăng khoảng 5–20 % vì khai trước cả những câu có thể không cần. Đây là cái giá để bớt lượt mạng.
- Ô điểm: máy chủ vừa bật mà chưa ai mở lưới thì thêm khoảng 3–4 lượt, lần lưu đầu có thể vượt 25.
- Trần nằm ở `TRAN_LUOT_GHI` (`tocDoDuong.ts`): ô điểm 25, phân công 72, chuyển lớp 150. Hai trần sau bằng số đo cao nhất cộng khoảng 15 %.

## Cách làm

1. `ghiGop(viec)` ở `db.ts`: trong lúc `viec` chạy, cả giao dịch đi trên MỘT luồng Turso, mỗi lượt gửi được nhiều câu. Phần gửi nằm ở `platform/giaoDichGop.ts` (tệp mới).
2. `docKhiMo([...])`: câu đọc đi cùng lượt với `BEGIN`, chạy ngay sau khi đã giữ khoá ghi. Người khác lưu chen vào thì vẫn thấy dữ liệu mới (GG-4, GG-12). Câu gửi trước lấy từ chính hàm đọc, không chép chữ SQL.
3. `docTruocGhi([...])`: gom các câu đọc giữa giao dịch thành một lượt. Gọi trước `BEGIN` thì chỉ gom những câu vốn đã đứng trước `BEGIN` từ bản cũ.
4. Kho câu đọc của giao dịch hết hạn ngay khi chính giao dịch ghi vào bảng nguồn, kể cả bảng do trigger ghi và dòng con bị xoá theo. `moc_he_thong` không bao giờ được giữ.
5. Câu ghi, nhật ký và SAVEPOINT chờ đi cùng lượt kế. Mất luồng giữa chừng thì báo lỗi và không ghi lẻ dòng nào (GG-5, GG-13).
6. Phần phụ vốn được phép hỏng (sổ nghĩa vụ, điền mốc phương án) bọc bằng `ghiNhe`: hỏng thì ghi log, thao tác chính vẫn lưu, phần phụ khác vẫn ghi.

`db.ts` và `moiTruong.ts` chỉ thêm. Ngoài ba đường được giao còn sửa nhỏ các hàm phía sau chúng: `platform/{docTurso,audit,thungRac,ghiDao}.ts`, `cases/*`, `phanTich/soNghiaVu.ts`, `worklist/giaoViec.ts`, `fasttrack/{hoanTat,skillSchedule,conOCho}.ts`. Không đụng `web/`, `yThuc/`, `worklist/mywork.ts`. Không có chú thích `ponytail:` hay `shortcut:` mới.

**Điểm PTA nên soi khi rà**
- Lỗi ràng buộc của câu ghi hiện muộn hơn, ở lượt gửi kế hoặc lúc COMMIT. Chỗ nào bắt lỗi ghi rồi đi tiếp thì nay cả lần lưu báo lỗi, không lưu dở.
- `GhiDao` (bản chụp để Hoàn tác) bỏ câu ghi khi không dòng nào khớp, áp cho cả các đường chưa gộp. Nội dung bảng không đổi.
- Bản đồ khoá ngoại xoá lan chỉ đọc một lần mỗi kết nối. Bảng tạo lúc máy chủ đang chạy thì kết nối cũ chưa biết.

## Sửa sau lần rà đầu của PTA

1. **Mất dữ liệu im lặng, đã sửa.** `tx` lồng dùng lại tên điểm lưu `sp_1`. Khi lần lồng thứ hai hỏng, bản trước cuộn về điểm lưu `sp_1` ĐẦU TIÊN còn chờ, nên bỏ luôn phần đã lưu xong trước đó mà vẫn COMMIT. Nay cuộn về điểm lưu mới nhất cùng tên (`LuongGop.diem`). Năm ca trong GG-9, hai ca đỏ trước khi sửa.
2. **Điền mốc phương án hỏng làm hỏng cả lần lưu điểm, đã sửa.** `xaMoc` (`sosAuto.ts`) bọc bằng `ghiNhe`. Trước khi sửa, GG-14 cho thấy bản mới trả 409 còn bản cũ trả 200. Mốc của từng phương án độc lập nhau, đêm điền lại phần thiếu.
3. **Phát hiện thêm khi bọc, đã sửa.** Một phần phụ hỏng làm phần phụ KHÁC trong cùng lượt gửi cũng không ghi, không có log. Nay chỉ chặn câu sau của chính phần đó (GG-9).

Đã rà mọi `catch` rồi đi tiếp trong ba đường lưu, không còn chỗ nào như mục 2:
- Các vòng nhiều dòng của phân công và chuyển lớp chỉ giữ lại lỗi luật (`HttpError`), lỗi SQL ném tiếp.
- `hangLuoiFt`, `hangLuoiThuong`, đọc cấu hình: chỉ bắt lỗi đọc. Câu ghi đang chờ mà hỏng ở đó thì COMMIT vẫn bị từ chối.
- `thiHanhGiuaKhoa` bắt cả lỗi SQL, nhưng chuyển "Ngay hôm nay" có một HV lỗi thì vốn cuộn cả lần lưu. Khác duy nhất: lỗi SQL lạ hiện muộn thì báo câu lỗi chung thay vì "Chưa chuyển được {tên}".
- `thungRac.ts` (khôi phục mục đã xoá, bắt lỗi trùng khoá rồi chèn lại) và lượt quét đêm không chạy trong giao dịch gộp. Sau này đưa Khôi phục vào `ghiGop` thì phải sửa chỗ này trước.

## Phép kiểm

- `prDot21a.tests.ts`, GG-1 đến GG-14: hai bản dữ liệu giống nhau, một bản đi cách mới, một bản đi cách cũ, cùng một chuỗi thao tác qua API; so câu trả lời và MỌI bảng. Có hai người lưu cùng ô, phiên bản phân công đã cũ, luồng mất ở từng câu ghi, khoá ghi đang bận, Hoàn tác của cả ba đường. GG-1, 10, 11 cũng kiểm rằng cách cũ vượt trần, tức phép kiểm đỏ khi tắt phần gộp.
- So ngoài bộ kiểm: 40 lần ô điểm, 34 lần phân công, 40 lần chuyển lớp; 140 bảng, không bảng nào khác.
- Chạy cùng kiểu so đó trên **`sqld` thật** (máy chủ của Turso, không phải Turso giả), có thêm Hoàn tác phân công, phân công từ tuần sau và Hoàn tác chuyển lớp: câu trả lời giống hệt, 140 bảng không bảng nào khác, ở cả ba đường.
- `PISA_KIEM_GOP=1` bật sẵn trong `run.ts`: mọi giao dịch của cả bộ kiểm chạy kèm kho câu đọc, kho giữ kết quả cũ là đỏ.

## Kết quả check

`npm run check` đầy đủ trên `e055bc0` (24/12, 8 phút 57 giây): **EXIT 0**. 8.625 phép máy chủ và 98 phép tốc độ đều đạt; tsc web, esbuild và tám bước kiem-* còn lại (hook, band, ten-hv, chu-em, trao-doi-ph, css, hop-neo, khuon-panel) đều đạt.

Bước SQLD trong lần đó bị bỏ qua vì máy chưa có `sqld`. Đã tải `sqld` 0.24.32 ngoài repo và chạy riêng: 5/5 đạt.

Lần check trước đó đỏ 16 phép, do máy soi của bộ kiểm (`PISA_KIEM_GOP`) không in được số nguyên lớn. Lỗi của đợt này, đã sửa ở `e055bc0`, không chạm đường chạy thật.

Sau lần sửa theo rà của PTA **chưa chạy lại check đầy đủ** (PTA bảo đợi gộp `main`). Đã chạy: 178 tệp kiểm liên quan, 4.104 phép đều đạt; sqld 5/5; so hai bản trên `sqld` thật ở cả ba đường, câu trả lời giống, 140 bảng không bảng nào khác.

## Để bấm thử cuối

Bấm trên bản chép dữ liệu thật, vai Head trừ khi ghi khác:
1. Nhập điểm môn cuối của một lượt có SOS, sinh nhiều Case và phương án. Xem Case, việc con và chuông.
2. Sửa điểm từ dưới kỳ vọng lên đạt: Case đóng, Case tạm vào Thùng rác. Khôi phục, rồi Hoàn tác điểm.
3. Lưu điểm trước tuần thi (tự dời tuần).
4. Hai người (GV và Head) mở cùng một ô, lần lượt lưu: người sau thấy đúng câu báo như trước.
5. Lưu phân công nhiều lớp một lần rồi bấm Hoàn tác. Trên bản Turso bước này trước đây báo lỗi 500.
6. Phân công "Từ tuần", đổi mốc, rồi huỷ lịch đổi.
7. Chuyển lớp "Ngay hôm nay" rồi Hoàn tác; chuyển từ tuần sau rồi Hoàn tác; chốt cả lớp rồi Hoàn tác.

PTA đo thêm trên bản chép: số lượt mạng của ba đường, so với 80 · 103 · 218.

## Lỗi có sẵn

- **Đã sửa (`b038895`):** Hoàn tác phân công trả 500 trên Turso, và đổi mốc hay huỷ lịch đổi dùng chung hàm này. Câu SQL ở `dongBoNhanTinDoi` có `HAVING` mà thiếu `GROUP BY`; bộ đọc câu của kết nối Turso từ chối, còn SQLite trên máy vẫn nhận nên check cũ không thấy. Thêm `GROUP BY d.viec_id`, kết quả câu không đổi. Phép kiểm: GG-10.
- **Chưa sửa, đưa vào Việc để sau:** PUT điểm cho lượt `final` chỉ có kỹ năng `tong_hop` (lượt 118 của dữ liệu mẫu) trả 500 `Cannot read properties of undefined (reading 'required')`. Bản cũ cũng vậy.

## Chưa làm

- Việc 4 và Việc 6, theo lời giao.
- Các thao tác Hoàn tác vẫn đi cách cũ, từng câu một.
- Chuyển lớp còn nhiều lượt lẻ, mỗi câu nằm ở một hàm khác nhau (`raLenh`, `thiHanhMotNhom`, `apDungMotDong`, `dongBoLienPhongLenh`…). Khuyến nghị dừng ở đây vì bớt thêm phải sửa nhiều hàm mà lợi ít.
- Không có mục "Cần chủ SP quyết".
