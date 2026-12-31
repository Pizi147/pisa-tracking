# Bàn giao Đợt 71h2 · Ý thức, Trao đổi với PH · N580 · N579

Nhánh `claude/dot-71h2-y-thuc`, xếp trên `claude/dot-71l-chuyen-lop` (`4a3eff74a`). Không migrate, không đường API mới, không màn mới. Chưa mở PR, chưa chạy `npm run check` đầy đủ, chưa mở màn thật trên trình duyệt.

| Việc | Commit |
|---|---|
| 1 · Nhóm 11 và hai ý 71h | `59950a52c` |
| 2 · N580 | `e3b0d9943` |
| 3 · N579 | `ed3d6ebac` |

## Việc 1 · Ý thức và Trao đổi với PH

| Mã | Sau khi sửa | Phép kiểm |
|---|---|---|
| K9-L09 | Khôi phục lần xử lý mà vi phạm đã ở lần khác: báo ngay lần nào, ngày nào, bước cần làm. Không hỏi "vẫn khôi phục?" trước | 71h2-1 |
| K9-L11 | Mô tả cho TVV ngắn mấy cũng lưu. Lý do gửi Head vẫn cần 8 ký tự | 71h2-2, 4 |
| K9-L15 | Ngoài thang không chọn sẵn loại. Hai nút chân đều ghi "Gửi Head duyệt" | 71h2-3 |
| K9-L17 | Hết số 0 cạnh nhóm "Lớp này" | 71h2-5 |
| K9-L18 | Lưu xong khung còn Phụ trách, Hạn. Vi phạm bỏ tích nằm ở khối Đã ghi nhận | 71h2-4 |
| K9-L19 | Rút sửa bậc, Khôi phục vi phạm đã xoá có Hoàn tác. Rút đề xuất: xem "Để lại" | 71h2-6 |
| 71h `lienPhongBan.ts` | HV về lại lớp cũ "Ngay" khi việc Nhận thông tin đã xong: BPXL có tin | 71h2-7 |
| 71h `suaTinBaoPh` | TVV đã đọc tin rồi mới đổi lớp hoặc tuần: đúng một tin "Cập nhật". Chưa đọc thì tin cũ tự sửa | 71h2-8, 9 |

## Việc 2 · N580

GVCN khai lần đầu thấp hơn bậc đang có: lý do bắt buộc, nút thành "Gửi Head duyệt", bậc giữ, có dấu đang chờ. Head, Quản trị khai thì có hiệu lực ngay. Khai cả lớp: HV thấp hơn chờ duyệt, HV khác lưu ngay, câu báo ghi hai số. Phép kiểm 75b-1 đến 75b-5.

- **Cách lưu:** thẻ Sửa cấp bậc cần một dòng khai để bám, nên máy ghi một dòng giữ chỗ (`sua_luc` = `MOC_GIU_CHO`). Dòng này chỉ tính khi thẻ còn chờ. Head từ chối, GVCN rút hoặc thẻ tự đóng thì HV lại là chưa khai.
- **Bản chép dữ liệu thật:** 57 HV có lần xử lý mà chưa khai. 55 HV chạy đúng cả gửi, duyệt, hoàn tác. Một HV không có bậc. Một HV do người có vai Quản trị khai nên có hiệu lực ngay. Nhiều nhất 20 câu SQL một lần gửi.

## Việc 3 · N579

TVV cũ còn giữ việc Trao đổi với PH đang mở thì xem được hồ sơ HV đó, nhãn "Chỉ xem". Quyền tính ở một chỗ, `baoPhCuCo` trong `permissions.ts`, chỉ các đường đọc của trang Hồ sơ HV dùng. Việc xong, bỏ hoặc giao người khác thì lần gọi sau là 403. Phép kiểm 75b-6 đến 75b-9: 15 đường đọc, hơn 50 đường ghi, danh sách, tìm, xuất Excel.

Bản chép dữ liệu thật ngày 25/12 không có việc Trao đổi với PH nào đang mở mà có người giữ riêng, nên lúc đó chưa ai được mở thêm quyền.

### Rà bảo mật

Một agent đọc mã độc lập, không chạy thử. Không thấy đường ghi, không thấy lộ HV khác, không thấy ai tự nhận được việc của HV mình chưa từng giữ. Hai điểm nêu ra:

1. **Đã sửa:** bản đầu mở hồ sơ cho mọi TVV được giao tay việc này. Nay chỉ mở cho TVV cũ máy để làm nốt, hoặc TVV đang đứng tên HV. TVV khác được giao tay vẫn làm việc, không mở được hồ sơ. Ngược lại, việc đã giao đi rồi Head giao tay về lại TVV cũ thì TVV đó cũng không mở được hồ sơ.
2. **Chưa sửa, cần quyết (mức vừa):** TVV cũ tự Mở lại hoặc Khôi phục việc mình đã xong, đã bỏ thì xem lại được hồ sơ, không giới hạn thời gian. Quyền mở lại này có từ trước, mỗi lần mở lại có ghi nhật ký. Chặn thì phải đổi luật ai được mở lại việc, nên tôi không tự làm.

## Tệp cấm cần đổi

| Tệp | Đổi | Vì sao |
|---|---|---|
| `server/src/students/profile.ts:1005` | `vaiVoiEm(p, studentId)` thành `vaiPhVoiEm(p, studentId)`, thêm vào dòng import | TVV cũ thấy số PH ở đầu hồ sơ. Chưa đổi thì hồ sơ chỉ có số HV, số PH vẫn có trong khung việc. Không đổi dòng 1202, 1210: hai dòng đó là quyền sửa |
| `server/src/phanTich/viecDaXong.ts:422` | `FROM y_thuc_khai_bac` thêm `WHERE sua_luc IS NOT '2000-01-01T00:00:00.000Z'` trước `GROUP BY` | Dòng giữ chỗ của N580 đang bị đếm là việc đã khai xong khi Head chưa duyệt hoặc đã từ chối |
| `server/src/duyet/loaiYeuCau.ts`, `tuChoiThi` của `sua_khai_bac` | "Giữ bậc đã khai." thành "Giữ bậc đang có." | HV chưa khai thì không có "bậc đã khai" |

## Để lại

- **K9-L10, PTA giao phiên dot-74** (số "6/7" ở dòng Chọn bước SOS): `yThuc/tuyen.ts` 555 đến 559, phải đếm theo các phần đang có thay vì theo `lan_chon`. Phiên dot-74 giữ tệp.
- **K9-L19, phần Rút đề xuất:** loại `y_thuc` ở `duyet/loaiYeuCau.ts` (khoảng dòng 700) chưa có `hoanTacRut`. Màn đã đọc cờ của máy chủ, thêm vào là nút Hoàn tác tự hiện. Tới lúc đó Rút đề xuất chưa có Hoàn tác thật.
- **71h, ý về `tinLuotChuyen.ts`** (tin gộp có cả HV vào ngay và HV vào sau thì bấm mở việc Nhận thông tin): ngoài hai ý được giao, chưa làm.

## Sửa sau rà mã (31/12)

| Lỗi rà | Nay | Phép kiểm |
|---|---|---|
| P2-1 · Hoàn tác đổi tuần sau khi TVV đã đọc tin gộp: không có tin, TVV báo PH tuần sai | Hoàn tác chừa tin "Cập nhật" để biết TVV đã đọc nó chưa: đã đọc thì có một tin ghi lại tuần cũ, chưa đọc thì gỡ. Hoàn tác "Ngay hôm nay" cũng vậy | 71h2-10 |
| P2-2 · Huỷ cả nhóm, đổi sang Ngay, bỏ Cần bàn giao: tin gộp chưa đọc còn | Gỡ; huỷ một HV thì chỉ bớt HV đó. Về lộ trình cũ (`veLoTrinhCu.ts`) sửa cùng cách, chưa có ca riêng | 71h2-11 |
| P2-3 · Đổi HV này sang đúng tuần của HV kia trong cùng tin gộp: không gửi | So đúng dòng của việc đó | 71h2-12 |
| P3 · Câu chặn khôi phục gọi lần không nâng bậc là "RP …" | "Không nâng bậc VP" | 71h2-13 |
| P3 · Hoàn tác khôi phục vi phạm tính lại 30 ngày, đổi người xoá, giờ xoá | Mục Đã xoá giữ người và giờ xoá cũ, chỉ khi chính người vừa khôi phục bấm. Người không sửa được vi phạm thì không có nút Hoàn tác | 71h2-6, 14 |

Đường API: `DELETE /violations/:id` nhận thêm `?rac=` (mã mục Đã xoá), quyền như cũ. Trả lời của `POST /thung-rac/:id/khoi-phuc` thêm `xoaLaiDuoc` cho vi phạm. Quản trị › Đã xoá sẽ thấy hai mục: mục cũ "đã khôi phục" và mục mới mang người, giờ xoá cũ.

## Phép kiểm cũ đổi theo luật mới

- **K9-L11:** thêm một ca sót ở `prS4Luat` (S4-LUAT ③): chữ ngắn vẫn lưu.

- **K9-L11:** một ca ở `prOv7a`, một ca ở `prYt4`, từ "ngắn thì chặn" thành "quá dài thì chặn".
- **N580:** hai ca N66 ở `prYt4` thêm bước Head duyệt. `prDot3` khai bằng bậc đang có. `prSuaQuyen` chọn HV chưa có lần xử lý.

## Tốc độ + compute

- Đổi lớp hoặc tuần: thêm một câu mỗi lần lưu, không theo số HV (3 và 12 HV cùng thêm một). Trần 74 → 75, 66 → 67, 108 → 109.
- **Sót của 71l:** `prDot28b1` HT-1 đỏ từ nhánh 71l mà bàn giao 71l không nêu. Xong hoặc mở lại việc Trao đổi với PH của quyết định chuyển lớp thêm một câu tìm quyết định đang chờ. Câu này cần để tính lại "Báo lại", nên trần 38 → 39.
- N579: một câu cho cả lượt tải hồ sơ, 1 HV và 13 HV như nhau, đi chỉ mục có sẵn.
- `/my-work`, chuông, Tổng quan, hàm đêm: không đổi.

## Bảng câu hỏi logic (K19)

| Câu | Trả lời | Phép kiểm |
|---|---|---|
| Quyền xem | Chỉ TVV cũ còn việc mở, chỉ HV đó, chỉ đường đọc | 75b-6, 7, 9 |
| Quyền ghi | Không đổi: trả lời y như TVV không giữ việc nào | 75b-8 |
| Hoàn tác khai bậc | Hoàn tác gửi Head thì HV về chưa khai, bậc như trước | 75b-2, 4, bản chép thật |
| Mất dữ liệu | Thiếu lý do thì không để lại dòng nào | 75b-1 |
| Tin | Mỗi việc nhiều nhất một tin "Cập nhật", ghi lần đổi mới nhất | 71h2-8, 9 |
| Migrate | Không có | |

## Để bấm thử cuối

- GVCN: Khai cấp bậc thấp hơn bậc đang có, xem nút đổi chữ, gửi, rút, Hoàn tác.
- GVCN: khai cả lớp có cả HV thấp hơn và HV cao hơn, đọc câu báo.
- Head: duyệt, từ chối, huỷ quyết định thẻ đó.
- TVV cũ: mở hồ sơ HV đã sang chi nhánh khác từ việc Trao đổi với PH, đi hết các tab, hoàn thành việc rồi tải lại trang.
- GVCN: Ngoài thang, Lưu rồi xem khung còn đủ Phụ trách, Hạn.

**Kết quả sửa sau rà:** `prDot71h2` 14/14 (sáu ca đỏ trước khi sửa), `prDot71l` 35/35, khoảng 300 tệp liên quan 0 đỏ, `tocDo.run` 99/99 không nâng trần, chín `kiem-*` và `tsc` web sạch. Chưa chạy `npm run check`, chưa mở màn thật, lần này không thử trên bản chép thật.

## N580, N579: sửa sau rà mã (31/12)

| Lỗi rà | Nay | Phép kiểm |
|---|---|---|
| P2 · Sửa cấp bậc: Rút xong chọn bậc nào cũng bị từ chối | Rút xong là khai lần đầu, lưu được ngay. Head từ chối lúc panel đang mở: lần bấm đầu báo và tự tải lại, chọn lại là lưu được (máy chủ trả 409 thay 400) | 75b-10, 11 |
| P3 · Thẻ đã lệch bậc, web chưa quét, HV vẫn bị coi là đã khai | Dòng giữ chỗ chỉ tính khi thẻ còn khớp bậc | 75b-13 |
| P3 · Đang chờ Head, GVCN chọn bậc bằng hoặc cao hơn | Đóng thẻ, lưu ngay, không cần lý do; nút là "Lưu". Khai cả lớp cũng vậy. Hoàn tác đưa thẻ về chờ y như cũ, cả thẻ do GVCN cũ gửi (người đó có tin thẻ đã đóng; Hoàn tác không gỡ tin này) | 75b-12, 14, 15 |
| P3 · Head khai cả lớp, để trống ghi chú, HV thấp hơn mất câu tự điền | Có "Xác nhận theo lớp …" | 75b-17 |
| P3 · Cờ N579 mở cả danh sách kỹ năng lớp cũ | Tách cờ (`xemBaoPh`); `hvXemDuoc` chỉ dùng cờ N368 ④ | 75b-16 |

**Cần PTA biết:** bảng HV cũ của lớp (`hvCuCuaLop`, `classes.ts` 355) cũng dùng `moXemCaCn`, chỉ để quyết tên HV có là link không, không lộ thêm điểm. Chưa đổi: TVV cũ bấm link đó thì mở được hồ sơ thật. Muốn bỏ link thì đổi sang `moXemCaCnRieng`.

**Phép kiểm cũ đổi:** `prDonA` (6f) dò nguyên văn dòng `laSua` của panel, sửa chữ dò theo mã mới.

**Kết quả:** `prDot75b` 17/17 (tám ca mới đều đỏ trước khi sửa), 71 tệp liên quan 0 đỏ, `tocDo.run` 99/99 không nâng trần, chín `kiem-*` và `tsc` sạch. Chưa chạy `npm run check`, chưa mở màn thật, chưa thử trên bản chép thật.

**Để bấm thử cuối:** GVCN gửi khai thấp hơn, mở lại Sửa cấp bậc: Rút rồi khai cao hơn; gửi lại rồi chọn bậc cao hơn, Lưu, Hoàn tác.
