# Bàn giao 76a · Quyền xem (N581 câu 14, 15, 16 · N582 · N585)

Nhánh `claude/dot-76a-quyen-xem-c69201`, nền main `03537e5c2`. Năm commit code (hai commit cuối sửa theo lượt rà của PTA) + commit tệp này. Chưa push, chưa PR, chưa chạy `npm run check` đầy đủ.

## Đã làm
1. **TVV cũ xem được hồ sơ mọi HV đã từng phụ trách** (còn việc hay không, HV ở chi nhánh nào). Chỉ đọc, nhãn "Chỉ xem", SĐT PH như N579; hết vai TVV thì hết xem. Bảng `hv_tvv_da_giu`, ba trigger trên `students` ghi ở mọi đường gán / đổi / gỡ, nên không phải sửa từng chỗ ghi.
2. **GV mới đọc phiếu bàn giao còn dở**: chỉ HV đã xác nhận đủ môn; HV khác và nhận xét chung không lộ (chờ tới khi xong). GV khác trong lớp vẫn 403. Không sửa được gì.
3. **Rút đề xuất xử lý vi phạm có Hoàn tác** (cả đề xuất đổi bậc): lần xử lý, vi phạm, hạn, tệp, thẻ Head về y như trước. Tệp giữ trong kho 30 ngày rồi dọn cùng bản ghi hoàn tác. Số tệp bị người khác dùng lại thì tệp về với số mới, thẻ trỏ theo. Web đã đọc sẵn cờ, không sửa web.
4. **Huỷ quyết định chuyển lớp sau khi TVV đã báo PH** (Ngay hôm nay lẫn Từ tuần sau): hết 409. Quyết định giữ ở trạng thái đã huỷ như Huỷ ở lớp, lần báo còn gắn vào nó, TVV có đúng một việc "Báo lại · Huỷ chuyển lớp". Chưa ai báo PH thì quyết định gỡ hẳn như trước. Duyệt lại không sinh việc trùng.

## Tệp đã sửa
`permissions.ts` · `classes/banGiaoGv.ts` · `duyet/{loaiYeuCau,yeuCau}.ts` · `migrate/prDot76a.ts` (mới) · `migrate.ts` · `schema.sql` · `shared/i18n/en/hoanTac2511.ts` · phép kiểm `prDot76a` (mới), `prDot75c`, `run`.
Ngoài danh sách được sửa, không bị cấm, buộc phải đụng: `students/xoaHocVien.ts` (xoá HV dọn bảng mới) · `platform/giaoDichGop.ts` (khai trigger, thiếu thì kho câu đọc giữ kết quả cũ) · `platform/ghiDao.ts` (dọn tệp; tệp chèn lại với số mới; `chupKhac` coi người theo dõi dùng lại số là gỡ + thêm, như N555 với tin) · phép kiểm `xoaDuLieu`, `tocDo.run` (khai trigger mới), `prOv7a` (câu "rút Ý thức không có Hoàn tác" nay ngược lại).

## Migrate trên bản chép (dữ liệu tới 24/12)
Lần 1: **874 cặp** trong 125 ms = 866 TVV đang phụ trách + 8 nhật ký HV + 0 nhật ký xoá tài khoản + 0 việc Trao đổi với PH. Lần 2: không đổi. 8 cặp là TVV cũ thật. Khoá ngoại sạch. Lùi bản: `LUI_DOT76A` (thử trong 76a-3).

## K19
| mã | trả lời | phép kiểm |
|---|---|---|
| E1, E5, G3 | Rút, Huỷ quyết định đều Hoàn tác được, so nguyên dòng trước / sau | 76a-7, 76a-10, 76a-11, 76a-12, 76a-14 |
| E2 | Hoàn tác bị chặn khi vi phạm đã xử lý cách khác, đã xoá, đã gửi đề xuất mới, hoặc người rút đã rời lớp; không ghi gì | 76a-9, 76a-10 |
| A4 | Huỷ rồi duyệt lại không sinh việc báo PH trùng: PH đang tin đúng thì 0 việc, đã nghe huỷ thì 1 việc | 76a-13 |
| F1 | Không thêm luật chặn; câu 409 chỉ để không có hai lần xử lý cho một vi phạm | 76a-9 |
| F3 | Gọi API thẳng: TVV cũ mọi đường ghi, danh sách, tìm, xuất như người ngoài; GV mới năm đường ghi 403 | 75c-6 đến 9, 75c-16, 76a-4, 76a-5 |
| G4 | Xoá HV: dòng mất theo; số HV dùng lại không dính TVV cũ; khôi phục đủ | 76a-2, xoaDuLieu |
| H1 | Không đổi số đếm, chuông | prOv7a, nhacNho |
| I1, I2 | Chạy hai lần không đổi; đã thử bản chép | 76a-3 |
| I3 | Không đè dữ liệu người dùng, chỉ thêm bảng | 76a-3 |

## Số đo trước / sau
Quyền TVV cũ: 1 câu mỗi request, sau vẫn 1, theo chỉ mục phủ (75c-9). Phiếu bàn giao, mốc Đổi GV ở Hành trình: +0 câu (đọc kèm câu có sẵn); GV mới đọc phiếu 17 câu, 2 HV = 9 HV. Xoá HV: 110 → 111 câu (trần đã nâng). Rút đề xuất vi phạm: chụp rộng như Huỷ quyết định, thao tác hiếm. Huỷ quyết định chuyển lớp: +1 câu; Hoàn tác Rút có tệp: +2 câu (+1 khi số tệp đổi).

## Kiểm
`typecheck` đạt. Bộ tốc độ `tocDo.run`: 99 kiểm đạt. Chạy lẻ, đều đạt sau khi sửa: prDot76a, 75b, 75c, 71l, 69, 65e, 61c, 43a2, 39b, 32e, 22a, 21a, 10b · prBanGiaoGv, prSuaQuyen, xoaDuLieu, prThungRac, nhacNho, prCt, prYt4, yThuc, prP1YThuc, prQrl2c (Duyệt, PA, Ý thức), prOv7a, prRa2511Sua, prN279, prLuiA2, prSuaNoRa, prChuyenLopSuaSai, prR2HoanTac, prTepXuLy, prSvYtTvv, prDongChiNhanh, prDich, prEn.
Sau hai sửa cuối, chạy lại và đạt: prDot76a, 71l, 43a2, 75b, 75c, 21a, 22a, 10, 16a, 32e, 37a, 39b, 53c · prBanGiaoGv, prChuyenLopSuaSai, prR2HoanTac, prN279, prN434, prLuiA2, prSuaNoRa, prQrl2c (Duyệt, PA, Ý thức), prOv7a, prTepXuLy, prThungRac, xoaDuLieu, nhacNho, prLpb0, prLpb1; `tocDo.run`; typecheck. Các tệp khác ở trên chưa chạy lại.
Chưa làm: `npm run check` đầy đủ, mở web bấm tay.

## Security-review
Không có lỗi mức cao hay vừa. Đã dò: mọi đường bật `moXemCaCn`, số HV dùng lại, khôi phục Thùng rác, DTO phiếu, quyền sau khi Hoàn tác, tải tệp trong 30 ngày, SQL ghép chuỗi.

## `ponytail:`
`loaiYeuCau.ts` (`hoanTacRut` của `y_thuc`): số LẦN XỬ LÝ có thể bị lần khác nhận ngay sau khi rút, khi đó Hoàn tác trả 409. Muốn hết hẳn: rút giữ dòng ở `rut`, nhưng phải sửa trước các chỗ đọc chỉ bỏ `nhap` (`giaoViec.ts` khoảng 723, `tuyen.ts` khoảng 1125).

## Để bấm thử cuối
- TVV cũ mở link hồ sơ HV đã chuyển TVV: đọc đủ, có "Chỉ xem"; tìm tên HV không ra.
- GV mới mở mốc Đổi GV ở Hành trình khi phiếu còn dở: thấy HV đã xác nhận, không thấy nhận xét chung.
- Head duyệt chuyển lớp, TVV ghi đã báo PH, Head Huỷ quyết định: TVV có đúng một việc "Báo lại · Huỷ chuyển lớp"; duyệt lại thì việc đó hết.
- GVCN rút đề xuất vi phạm có tệp → bấm Hoàn tác → tệp mở được, Head duyệt tiếp được.

## PTA đã quyết
① TVV bị gán nhầm vẫn được nhớ: giữ · ② dải bàn giao cho GV mới: 77c · ③ `xoaTaiKhoan.ts`: giao 76b.
