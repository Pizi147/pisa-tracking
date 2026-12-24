# Bàn giao Đợt 24c: chuông và quyền (N401 ① ⑧ ⑩ ⑪)

Nhánh `claude/peaceful-sagan-5y2zuf` (PTA đặt tên `cloud/dot-24c`, phiên cloud chỉ được đẩy nhánh này). Tách từ main `1458b084f`, đã gộp main `4d4d5c4cd` (Đợt 16b, 22d) và Đợt 24d (nội dung main `421024cd5`). Không mở PR, không migrate, không đổi bố cục.

| Mục | Commit |
|---|---|
| ① GVCN lớp thường cũ chỉ xem | `b7e3c0721` |
| ⑧ Một tên cho một việc | `e9707e3b1` |
| ⑩ Tin cảm xúc kèm chữ bình luận | `2620caf49` |
| ⑪ Hoàn tác đổi người gỡ tin | `098c04f07` |
| Gộp main | `1acb14a3c` |
| PTA ghép Đợt 24d | `ea9b0b6be` |
| ⑧ Chụp lại ba ảnh Công việc | `ae9ca10a7` |

Lúc gộp chỉ vướng `tests/run.ts`: hai bên cùng thêm một tệp phép kiểm, giữ cả hai.

## ① GVCN lớp thường cũ, HV đã lên FT

- **Gốc:** luật N219 cho người giữ đợt sửa lần xử lý đã đóng, không xét HV đã lên FT.
- **Sửa:** tách quyền xem (`giuLanXuLy`) khỏi quyền ghi (`lamXuLyDuocGiao`) ở `yThuc/access.ts`. GVCN lớp thường cũ vẫn mở được lần xử lý, nhưng Bỏ, Thêm vi phạm, Sửa, Tệp, Thu hồi, Khôi phục đều ẩn và máy chủ trả 403. GVCN mới và Head sửa như trước.
- **Vẫn làm được:** việc đang mở mà họ được giao tay, và Hoàn tác thao tác vừa rồi của chính mình.
- **Không đổi:** HV đi từ FT sang FT, từ lớp thường sang lớp thường, hoặc đã quay lại lớp thường.
- **Cần biết:**
  - HV hết lớp thì người giữ việc còn mở vẫn là GVCN lớp gốc.
  - GVCN cũ vẫn đổi được người Phụ trách của một việc đã xong. Đó là ô của việc, không phải của lần xử lý.
  - Việc giao tay cho GVCN cũ, làm xong rồi thì họ lại chỉ xem.
- **Phép kiểm:** D24c-1a đến 1e.

## ⑧ Một tên cho một việc

- **Sửa:** tên của việc BPXL nhận thông tin lấy từ một chỗ, `TEN_VIEC_NHAN_TIN` (`shared/domain/viecSeGiao.ts`). Hộp báo giao việc, chuông và Công việc đều ghi "Chuyển lớp" hoặc "Chuyển lớp · Đổi GV".
- **Tin cũ:** không viết lại, vẫn mở được. Một tin đổi GV cũ chỉ đổi tên khi chính lượt đổi đó được tính lại (Hoàn tác).
- **Giữ nguyên, ngoài lời giao:** tiêu đề panel "Nhận thông tin", tên bước ở Tuyến, nhãn ở Tổng quan và Việc đã xong, nhật ký, cẩm nang, việc "nhận thông tin" của tuyến Kết thúc học.
- **Phép kiểm:** D24c-8a đến 8d. Sửa theo tên mới: `prBanGiaoGv`, `prDot13`, `prDot24a`, `prN295`.

## ⑩ Tin cảm xúc kèm chữ bình luận

- **Sửa:** tin hiện khoảng 40 chữ cái đầu của bình luận, một dòng, bỏ ký hiệu định dạng. Chữ lấy lúc mở chuông, trong câu đọc chuông sẵn có, nên bình luận sửa thì tin theo chữ mới, xoá thì mất tin.
- **Đúng cả với tin gửi trước bản này.** Bình luận chỉ có tệp thì câu như cũ.
- **Phép kiểm:** D24c-10a đến 10c.

## ⑪ Đổi người rồi Hoàn tác

**Luật chung:** người chưa đọc tin của lượt vừa hoàn tác thì tin đó được gỡ và họ không nhận thêm tin nào. Tin đã đọc giữ nguyên. Tin cũ hơn về cùng việc giữ nguyên.

| Đường | Trước | Sau |
|---|---|---|
| Việc có khối giao, `giaoViec.ts` (gồm việc khung, `khungViec.ts` đi qua đây) | tin "được giao" còn; thêm "Việc về lại bạn", "Đã hoàn tác giao việc" | gỡ tin chưa đọc của lượt; chỉ báo người đã đọc, hoặc người chưa từng có tin của lượt đó |
| Việc đã xong đổi người | tin gộp "đã đổi phụ trách" còn | rút mục đó khỏi tin gộp chưa đọc, mục khác giữ |
| Việc tính lúc đọc, `ghiDe.ts` | Hoàn tác là đổi thêm lần nữa, cả hai người có thêm tin | web gửi `hoanTac: true`, máy chủ gỡ như trên |
| Người chấm, `doiNguoiCham.ts` | mọi lượt chung một khoá, lượt sau đè tin cũ | mỗi lượt một khoá, gỡ đúng lượt cuối |
| Việc chính SOS, `sosCha.ts` | tin còn, người cũ nhận thêm "giao bạn phụ trách" | gỡ tin chưa đọc, người cũ không có tin |

- **Việc tính lúc đọc:** nếu có người khác đổi xen giữa thì máy chủ coi là một lần đổi thường, không gỡ nhầm tin.
- **Về mặc định bằng tay** (không phải Hoàn tác) vẫn báo như trước.
- **Chuông sẽ nhiều hơn một chút:** chuyển người chấm, hoặc đổi người việc chính SOS, qua lại nhiều lần mà không Hoàn tác thì mỗi lần một tin. Trước đây chúng đè lên nhau.
- **Chưa đổi:** việc giao tay ở Vận hành (`mgmttasks.ts`, ngoài danh sách của PTA). Hoàn tác trong 60 giây đã gỡ tin sẵn, nhưng gỡ cả tin đã đọc.
- **Phép kiểm:** D24c-11a đến 11f, 11g (`prN225`), 11h (`prN273e`).

## Cần chủ SP quyết

1. **Đã đọc tin rồi mới bị hoàn tác:** đang làm theo cách vẫn báo thêm một tin ("Đã hoàn tác giao việc", "Việc về lại bạn"), vì người đó đã biết lượt đổi và cần biết nó không còn. Khuyến nghị: giữ.
2. **Tên "Chuyển lớp" cho việc của BPXL:** ở chuông dễ đọc lẫn với tin báo HV chuyển lớp. Khuyến nghị: giữ, vì khớp tên ở Công việc.

## Việc để sau

- [XM] Công việc, dòng Chuyển lớp có hai tuần vào hiện "W3 SEP · vào , W4 SEP" (`DanhSachViec.tsx`, tệp cấm đụng của đợt này).
- Vận hành: Hoàn tác đổi người giữ lại tin đã đọc, cho giống các việc khác.

## Để bấm thử cuối

1. GVCN lớp thường cũ mở hồ sơ một HV đã lên FT, vào lần xử lý vi phạm: đọc được, không còn nút Bỏ, Thêm vi phạm, Thu hồi. GVCN mới và Head vẫn thấy.
2. Đổi GV rồi lưu; chuyển một HV: tên việc của BPXL ở hộp báo, ở chuông và ở Công việc giống nhau.
3. Thả cảm xúc một bình luận dài, xem chuông của người viết; sửa bình luận rồi mở lại chuông.
4. Head đổi người một việc rồi bấm Hoàn tác trên thông báo góc màn: người nhận không còn tin, người cũ không có tin mới. Thử ở ba chỗ: panel việc, cột Phụ trách ở Công việc, ô người chấm.
5. Như mục 4, nhưng người nhận mở chuông đọc trước khi Head Hoàn tác: tin cũ còn, thêm tin "Đã hoàn tác giao việc".

Phần giao diện của ⑪ chỉ là gửi thêm một cờ khi bấm Hoàn tác (`OPtGhiDe.tsx`, `theoDoiViec.tsx`), chưa bấm trên màn.

## Kết quả check

`npm run check` đầy đủ ở `ae9ca10a7`: **EXIT 0**, 646 giây. Sau đó chỉ sửa tệp này.

- Phép kiểm máy chủ: 8940 đạt, 0 đỏ. Tốc độ: 98 đạt.
- sqld: 5 đạt, không bỏ qua.
- Kiểm kiểu web và 9 bước `kiem-*` (esbuild, hook, band, tên HV, chữ "em", trao đổi PH, css, hộp neo, khuôn panel): đạt.

Lượt trước ở `1acb14a3c` ra EXIT 1: 8930 đạt, 1 đỏ (TD4-a, ảnh chụp danh sách Công việc). Nguyên nhân là ⑧ đổi tên việc mà chưa chụp lại. Đã so 11 góc nhìn của bản ghép với main `421024cd5`: chỉ ba góc "Tất cả" (QL, QT, QT cn) khác, và chỉ khác "Nhận thông tin · Chuyển lớp" thành "Chuyển lớp". Đã cập nhật ba mã, không đổi mã chạy.

Khi mở PR, GitHub sẽ báo xung đột ở `server/src/tests/run.ts`, vì main có Đợt 24d dạng một commit gộp. Giữ bản của nhánh này: đã đủ phép kiểm của hai đợt.

## Mô tả PR (nháp)

**Đợt 24c: chuông và quyền (N401 ① ⑧ ⑩ ⑪).** GVCN lớp thường cũ chỉ xem lần xử lý khi HV đã lên FT; việc BPXL nhận thông tin mang một tên ở mọi nơi báo; tin cảm xúc kèm chữ đầu của bình luận; đổi người rồi Hoàn tác thì tin chưa đọc của lượt đó được gỡ.

Mã luật: K1, K5, K6, K18, K19, K20.

**Check:** `npm run check` đầy đủ ở `ae9ca10a7` EXIT 0, 646 giây: 8940 phép đạt, 0 đỏ; tốc độ 98 đạt; sqld 5 đạt; kiểm kiểu web và 9 bước `kiem-*` đạt. Ba ảnh chụp Công việc (TD4-a) chụp lại vì ⑧ đổi tên việc của BPXL, không việc nào thêm, mất hay đổi thứ tự.

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| E1 | Hoàn tác đổi người như cũ ở cả năm đường, nay gỡ thêm tin của lượt | D24c-11a, 11f, 11g, 11h; bấm thử cuối mục 4 |
| E2 | Không thêm bỏ / xoá nào. GVCN lớp thường cũ mất quyền thu hồi lần đã đóng; GVCN mới, Head giữ | D24c-1a |
| E3 | Không đổi. Khôi phục lần đã thu hồi: GVCN mới, Head làm được; GVCN lớp cũ thì không | D24c-1b |
| E4 | Không đổi người làm xong. Việc đã xong đổi người rồi Hoàn tác về đúng người trước | D24c-11e |
| E5 | Người phụ trách, người theo dõi như cũ; tin về đúng trạng thái trước lượt, hoàn tác hai lần liên tiếp cũng đúng | D24c-11b |
| F1 | Chặn mới duy nhất là ①, chủ SP chốt ở N401 | D24c-1a, 1c |
| F2 | Nút ẩn hẳn, trang đã ghi "Lớp cũ · chỉ xem" | bấm thử cuối mục 1 |
| F3 | Khớp: máy chủ trả 403 và không ghi gì khi gọi thẳng từng lệnh. Cờ `hoanTac` không mở thêm quyền | D24c-1a, 11f |
| F4 | Không đổi (N140); việc đang mở giao tay cho GVCN cũ vẫn làm được | D24c-1d |
| H1 | Không đổi hàm đếm. Tin đã gỡ không còn trong số chưa đọc | D24c-11a |
| H2 | Đường mở của tin không đổi, tin cũ vẫn mở được | D24c-8c |
| H3 | Không đổi | không có phép mới |

**Tốc độ + compute:** `/my-work`, `/notifications` không thêm câu nào (chữ bình luận nằm trong câu đọc chuông sẵn có). Mở một lần xử lý: chỉ người giữ lần (không phải người quản lý HV) thêm một, hai câu kiểm quyền. Hoàn tác đổi người: thêm hai câu theo chỉ mục, bớt tới hai câu gửi tin; việc đã xong thêm vài câu để rút mục khỏi tin gộp. Không migrate, không chỉ mục mới.

**`ponytail:` / `shortcut:` mới:** không có.
