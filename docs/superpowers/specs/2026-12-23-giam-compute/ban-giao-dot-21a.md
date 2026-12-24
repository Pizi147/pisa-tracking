# Bàn giao Đợt 21a · Việc 5: thao tác lưu gửi gộp câu (N399)

Nhánh `cloud/dot-21a`, gốc `main` 899ef9e, đã gộp nhánh Đợt 20 (`2ea7628`) rồi `main` tại `b4f172c1f` (có Đợt 18, 22a, 24a). Không mở PR, không đẩy lên `main`. Chưa thử trên bản chép dữ liệu thật vì cloud không có bản chép.

| Phần | Commit | Kết quả |
|---|---|---|
| Lưu một ô điểm | `f4dc0eb` | 10–25 lượt mạng, đạt mục tiêu ≤ 25 |
| Hoàn tác phân công báo lỗi 500 trên Turso (lỗi có từ trước) | `b038895` | Đã sửa một câu SQL, xem mục "Lỗi có sẵn" |
| Lưu phân công | `925e63b` | 50–61 lượt mạng (trước 97–177) |
| Chuyển lớp một HV, chốt cả lớp, chuyển từ tuần sau | `a95e67b` | 64–79 lượt mạng (trước 198–420); ca nặng trong phép kiểm tới 129 |

Gộp `main`: `7197892`. `e055bc0` chỉ sửa máy soi của bộ kiểm.

Tắt khẩn cấp: đặt `GHI_GOP=0` thì mọi thao tác lưu về cách cũ, từng câu một. Biến đọc lúc chạy.

## Số đo

Đo lại sau khi gộp `main`, trên cùng một bản mã: "Trước" là `GHI_GOP=0`, "Sau" là mặc định. Turso giả, dữ liệu mẫu, kết nối ấm, cùng sáu ca. Dữ liệu thật có thể khác: con số 80 · 103 · 218 của kế hoạch đo trên bản chép thật, chưa đo lại được ở đây.

| Lượt mạng | Trước | Sau |
|---|---|---|
| Lưu một ô điểm | 128 · 127 · 120 · 86 · 51 · 49 | 19 · 18 · 25 · 16 · 11 · 11 |
| Lưu phân công một lớp | 177 · 98 · 97 · 131 · 98 · 115 | 51 · 51 · 50 · 60 · 51 · 61 |
| Chuyển lớp "Ngay hôm nay" | 420 · 210 · 229 · 212 · 198 · 199 | 79 · 67 · 76 · 69 · 64 · 64 |

| Câu / dòng đọc | Trước | Sau |
|---|---|---|
| Lưu một ô điểm | 44–90 câu / 45–467 dòng | 98–186 câu / 80–530 dòng |
| Lưu phân công một lớp | 91–111 câu / 186–353 dòng | 103–133 câu / 209–438 dòng |
| Chuyển lớp "Ngay hôm nay" | 187–216 câu / 164–488 dòng | 195–240 câu / 185–581 dòng |

- **Cái giá:** ô điểm chạy khoảng gấp đôi số câu, vì khai trước cả những câu có thể không cần. Số dòng đọc của từng ca tăng 63–191 dòng. Hai đường sau tăng khoảng 3–20 % số câu.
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

## Gộp `main` (Đợt 18, 22a, 24a)

Bốn tệp xung đột, giữ cả hai bên:
- `ghiDao.ts`: vừa giữ điều kiện dòng của ghi gộp, vừa giữ bước 24a nhận lại dòng được cấp đúng id vừa xoá. Phép mới GG-15 chạy A → B → C rồi Hoàn tác từng bước trên cả hai cách ghi; bỏ bước 24a thì GG-15 đỏ (409). `prDot24a` 5e đạt.
- `attempts.ts`, `cases.ts`: phần chọn tuần theo từng kỹ năng của Đợt 18 (`tuanKnSql`) giữ nguyên; xung đột chỉ ở dòng khai hàm dùng chung.
- `run.ts`: chỉ thêm dòng.

Đã rà trigger và đường ghi mới của ba đợt: không có trigger mới, `BANG_TRIGGER_GHI` đủ (GG-8). Câu `UPDATE … RETURNING` trong `dongBoNhanTinDoi` được coi là câu ghi, nên kho câu đọc hết hạn đúng. `defer_foreign_keys` ở `hoanTacLuu` nằm ngoài phần ghi gộp.

**Một lần lỗi lạ chưa rõ nguyên nhân:** ở lần so ô điểm đầu tiên trên `sqld` thật, chạy hai máy chủ `sqld` cùng lúc, cách CŨ gặp lỗi 500 một lần. `sqld` trả `SQLITE_INTERRUPT` ở một câu đọc. Chạy lại sáu lượt (ba cũ, ba mới), từng lượt một: không gặp lại, sáu kết quả giống hệt. Chưa thấy ở cách gộp. Nếu log bản thật có `SQLITE_INTERRUPT` thì cần xem tiếp.

## Phép kiểm

- `prDot21a.tests.ts`, GG-1 đến GG-15: hai bản dữ liệu giống nhau, một bản đi cách mới, một bản đi cách cũ, cùng một chuỗi thao tác qua API; so câu trả lời và MỌI bảng. Có hai người lưu cùng ô, phiên bản phân công đã cũ, luồng mất ở từng câu ghi, khoá ghi đang bận, Hoàn tác của cả ba đường. GG-1, 10, 11 cũng kiểm rằng cách cũ vượt trần, tức phép kiểm đỏ khi tắt phần gộp.
- So ngoài bộ kiểm: 40 lần ô điểm, 34 lần phân công, 40 lần chuyển lớp; 140 bảng, không bảng nào khác.
- Chạy cùng kiểu so đó trên **`sqld` thật** (máy chủ của Turso, không phải Turso giả), có thêm Hoàn tác phân công, phân công từ tuần sau và Hoàn tác chuyển lớp: câu trả lời giống hệt, 140 bảng không bảng nào khác, ở cả ba đường.
- `PISA_KIEM_GOP=1` bật sẵn trong `run.ts`: mọi giao dịch của cả bộ kiểm chạy kèm kho câu đọc, kho giữ kết quả cũ là đỏ.

## Kết quả check

`npm run check` đầy đủ trên đúng nội dung mã của bản gộp `7197892`: **EXIT 0**.
- 8.752 phép máy chủ và 98 phép tốc độ đều đạt; `sqld` thật 5/5, lần này chạy ngay trong check.
- tsc web, esbuild và tám bước kiem-* còn lại (hook, band, ten-hv, chu-em, trao-doi-ph, css, hop-neo, khuon-panel) đều đạt.
- So hai cách ghi trên `sqld` thật: điểm 40 lượt test, phân công 25 lớp, chuyển lớp 30 HV. Câu trả lời giống (bỏ mã lỗi ngẫu nhiên của lỗi có sẵn ở lượt 118), 140 bảng không bảng nào khác. Ô điểm lấy theo sáu lượt chạy lại ở mục trên.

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

---

# Mô tả PR (PTA dùng khi mở PR)

**Đợt 21a: lưu điểm, lưu phân công, chuyển lớp nhanh hơn (N399)**

**Người dùng thấy gì khác**
- Bấm lưu một ô điểm, Lưu phân công hay chuyển lớp thì chờ ít hơn. Màn hình, chữ, câu báo lỗi không đổi.
- Hoàn tác phân công, đổi mốc và huỷ lịch đổi hết báo lỗi 500 trên bản web chạy Turso.

**Luật:** không đổi luật nghiệp vụ nào. Áp dụng K17, K18, K19, K21. K21: không gọi `prepare` của libsql bằng đường vòng.

**Tốc độ + compute** (dữ liệu mẫu, sáu ca mỗi đường, cùng một bản mã)

| Đường | Lượt mạng trước | Lượt mạng sau | Số câu trước → sau | Trần |
|---|---|---|---|---|
| Lưu một ô điểm | 49–128 | 11–25 | 44–90 → 98–186 | 25 |
| Lưu phân công một lớp | 97–177 | 50–61 | 91–111 → 103–133 | 72 |
| Chuyển lớp "Ngay hôm nay" | 198–420 | 64–79 | 187–216 → 195–240 | 150 |

Đánh đổi: ít lượt mạng hơn nhưng nhiều câu hơn, ô điểm khoảng gấp đôi số câu. Chưa đo trên bản chép dữ liệu thật.

**Bảng câu K19**

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| A1–A3, A5 | – Không thêm hay đổi nguồn sinh việc | – |
| A4 | Lưu lại, sửa lại cùng ô không sinh bản trùng khác bản cũ | GG-2, GG-3 (so mọi bảng) |
| E1–E4 | – Không đổi nút, trạng thái hay nơi hiện việc | – |
| E5 | Hoàn tác điểm, phân công, chuyển lớp trả mọi bảng giống bản cũ; A → B → C trả đúng dòng giữ Case và chủ Case | GG-2, GG-10, GG-11, GG-15, D24a-5e |
| F1 | Không thêm điều kiện chặn nào | GG-2, GG-10, GG-11 (cùng mã, cùng câu báo) |
| F2, F4 | – Không đổi | – |
| F3 | Không bớt bước kiểm quyền; các ca bị từ chối trả cùng mã và câu như cũ | So trên `sqld` thật (có vai GV bị 403) |
| G1 | Việc cũ theo đúng luật cũ | GG-11 |
| G2, G4 | Không lấy nhầm lần cũ, không thêm việc mồ côi: mọi bảng giống bản cũ | GG-11 |
| G3 | Hoàn tác chuyển lớp trả việc như bản cũ | GG-11 |
| H1 | Không đổi hàm đếm; bảng việc và chuông giống bản cũ | GG-2, GG-10, GG-11 |
| H2, H3 | – Không đổi giao diện | – |

**An toàn dữ liệu**
- Đọc sau khi đã giữ khoá ghi, nên người khác vừa lưu vẫn được thấy: GG-3, GG-4, GG-12.
- Mất kết nối giữa chừng thì không ghi lẻ dòng nào: GG-5, GG-13.

**Check:** `npm run check` EXIT 0 trên bản gộp `main` `b4f172c1f`; 8.752 phép máy chủ, 98 tốc độ, `sqld` 5/5, mọi bước kiem-* đạt.

**`ponytail:`** không có chú thích mới.

**Tắt gấp:** đặt biến môi trường `GHI_GOP=0`, mọi thao tác lưu về cách cũ, từng câu một. Phần sửa lỗi Hoàn tác phân công vẫn còn.

**Còn lại:** đo và thử trên bản chép dữ liệu thật, theo mục "Để bấm thử cuối" của bàn giao.
