# Bàn giao Đợt 98 · Việc lặp có khung riêng (N640)

Nhánh `claude/dot-98-viec-lap`. Cập nhật 03/01/27.

## Đang ở đâu
- **Chặng 1 (bản mẫu): xong, chủ SP duyệt 02/01/27 ("ok được đó").**
- **Chặng 2, 3 (máy chủ, migrate): xong**, đã thử trên bản chép dữ liệu thật. Chưa chạy `npm run check` đầy đủ (chạy một lần sau khi có web).
- **Chặng 4 (web): chưa bắt đầu, chờ Đợt 96 vào main** (Đợt 97 đã vào). Chủ SP nhắn "tiếp" thì: fetch, gộp origin/main, đọc `ban-giao-96.md`, làm mục "Việc còn lại" dưới đây.

## Máy chủ đã có gì
| Chỗ | Việc |
|---|---|
| `shared/domain/khungLap.ts` | phép tính thuần: các lần của một lịch, lần gần nhất, hạn của một lần, hạn bị cắt |
| `server/src/worklist/khungLap.ts` | tạo, đọc, sửa, tạm dừng, tiếp tục, xoá khung; sinh việc (`sinhViecLap`) |
| `server/src/migrate/prDot98.ts` | bốn bảng `khung_lap`, `khung_lap_viec`, `khung_lap_nguoi`, `khung_lap_hv`, cột `tasks.khung_id`; chuỗi cũ thành khung |
| `netlify/functions/viec-lap.ts` + `netlify.toml` | hàm định kỳ 15 phút một lượt; hàm đêm `doi-chieu-so` gọi cùng đường làm lưới đỡ |
| `worklist/mgmttasks.ts` | Giao việc có `lap` thì tạo khung; danh sách, chi tiết, Nhân bản đọc lịch ở khung; bỏ hàm đêm cũ `taoViecLap` và các hàm kèm |
| `platform/thungRac.ts`, `khoiPhucRac.ts`, `attachments.ts`, `xoaTaiKhoan.ts`, `students/xoaHocVien.ts`, `giaoViec.ts` | loại rác `khung_lap`, tệp `khung_viec`, các bảng mới khi xoá HV, tài khoản, việc chính |

### Đường API
- `POST /mgmt-tasks`: `lap: { kieu, ngay, batDau, gio }`, `han: { so, dv: 'gio' | 'ngay', gio }` ở việc chính và từng `viecCon`. Trả chi tiết việc + `khungMoi`; chưa tới giờ thì `{ id: null, khungMoi, khung }`. `choTep: true`: chưa cho việc hiện ra, để web gửi tệp vào khung (`ownerType: 'khung_viec'`, id việc của khung) rồi gọi `POST /viec-lap/:id/hien`.
- `GET /viec-lap` (việc lặp mình tạo) · `GET /viec-lap/:id?viec=<việc đang mở>` · `PATCH /viec-lap/:id` với `ban` (lệch thì 409) và `lich`, `hangMuc`, `groupId`, `viec: [{ id, … }]`, `themCon`, `boCon`, `traCon` · `POST /viec-lap/:id/dung` `{ dung, hoanTac }` · `POST /viec-lap/dung` `{ dung, luot, hoanTac }` · `DELETE /viec-lap/:id` (trả `thungRacId`).
- Chi tiết việc: `lap` = lịch + `khungId`, `lanToi`, `dung`, `ky`, `canSua`. Nháp Nhân bản: `lap`, `hanLap`.

## Khác kế hoạch, hoặc kế hoạch chưa nói (đã chọn cách ít đổi nhất)
1. Người theo dõi của khung ở bảng riêng, không dùng bảng theo dõi chung: bảng chung được nhiều câu đọc quét, khung lọt vào đó sẽ thành "việc đang theo dõi" giả.
2. Lịch sử của khung đọc từ nhật ký (`audit_logs`), không thêm bảng.
3. Việc con trong một việc lặp đi theo lịch của việc chính. Gửi lịch khác thì báo lỗi. Việc con tự lặp vẫn có, dưới một việc không lặp.
4. Việc lặp không gắn Case, không gắn họp đơn vị (trước đây cũng không chép sang bản mới).
5. Người giữ việc chính không thêm quyền sửa khung của việc con tự lặp dưới việc đó.
6. Lần đầu hiện ngay lúc bấm Giao việc thì chuông như giao việc thường ("Việc mới · …"). Các lần sau "Việc lặp lại · …" như cũ.
7. Người theo dõi do máy tự thêm lúc quá hạn không chép sang khung (trên bản chép: 4 dòng, làm 10 việc trong 35 ngày tới bớt một người theo dõi). Trước đây hàm đêm có chép.
8. Dấu Khẩn của chuỗi cũ không chuyển sang khung, vì hàm đêm cũ không chép Khẩn. Trên bản chép có 9 chuỗi như vậy.
9. 66 chuỗi cũ thành **47 khung**, không phải 66: 19 chuỗi là việc con nằm dưới một việc chính cũng lặp, lịch trùng nhau, nên thành việc con trong khung của việc chính. Nếu để riêng thì mỗi tuần việc con hiện hai lần.
10. Lịch không sửa được ở từng việc nữa. Muốn một việc thường thành việc lặp thì Nhân bản rồi chọn Lặp lại.
11. Việc đầu chuỗi nay xoá được (trước đây bị chặn khi đã có bản sau).

## Chạy migrate
`npm run migrate` như thường lệ. Bước "Đợt 98" chạy một lần, có bảng rồi thì thôi. Cột lặp cũ ở `tasks` giữ nguyên, không đọc nữa. Chạy bước này **cùng lúc** với mã mới: mã cũ không biết khung, mã mới không đọc chuỗi cũ. Việc lặp cũ khôi phục từ Đã xoá thì lịch của nó tự thành khung.

Đã thử 03/01 trên bản chép: migrate chạy lại không đổi gì; khoá ngoại 0 lỗi; mọi bảng cũ y nguyên (trừ cột mới). Cho mã cũ và khung mới cùng chạy 35 ngày tới: **cả hai ra 293 việc, khớp từng ô** (ngày, tên, người, hạn, giờ, hạng mục, lớp, HV, mô tả, tệp, việc con, tin), chỉ khác điểm 7.

## Số đo (bản chép dữ liệu thật, số câu · ms giữa)
| Đường | Trước | Sau |
|---|---|---|
| `/my-work` người giao nhiều việc lặp | 146 · 18,1 | 146 · 16,6 |
| `/my-work` người nhận | 72 · 9,3 | 72 · 8,1 |
| Chi tiết một việc lặp | 22 · 0,9 | 23 · 0,9 (câu thêm đi chung lượt) |
| Giao việc thường + 5 việc con | 95 · 5,4 | 89 · 4,7 |
| Giao việc lặp | 38 · 2,5 | 49 · 3,4 (khung + việc đầu) |
| Lượt không có gì tới giờ | 16 · 1,7 (mỗi đêm) | 1 · 0,01 (mỗi 15 phút) |
| Sinh 5 việc lặp của một ngày | 75 · 47 | 45 · 6,2 |
| `GET /viec-lap`, `/viec-lap/:id` | mới | 1 · 0,7 và 9 · 0,2 |

Mười hai việc con không tốn thêm câu nào so với hai việc con (phép kiểm D98-12).

## Kiểm đã chạy (03/01)
- 15 phép mới ở `prDot98.tests.ts`; các phép cũ về lặp sửa theo khung: `prVanHanh`, `prN226`, `prChaCon`, `prHangMuc`, `prDot97`, `prBaoPh0`, `prDot28d`.
- 222 tệp có đụng việc giao tay, xoá, khôi phục, migrate + phần chuỗi: hơn 5.500 phép đạt. Bốn phép phải khai thêm (lược đồ, chữ câu SQL, quyền đường mới) đã khai và đạt.
- `DEPLOY-3b` đỏ trong worktree này vì thư viện nằm ở thư mục chính; đóng gói và nạp tay cả năm hàm Netlify thì đạt, hàm `viec-lap` chạy thật trên bản chép sinh đúng việc đang tới giờ. Chạy `npm ci` trong worktree trước khi check đầy đủ.
- `tocDo.run`: 100 phép đạt, có trần cho hai đường mới. 14 bộ `kiem-*` đạt. Chưa chạy `npm run check` đầy đủ.

## Chỗ còn nghi
- Việc lặp chỉ gắn một HV mà HV đó nghỉ hẳn hoặc bị xoá: khung vẫn lặp, việc mới không kèm HV. Trước đây cũng vậy khi việc đầu chuỗi đã xong.
- Hàm 15 phút chạy khoảng 2.900 lượt mỗi tháng. Chưa kiểm hạn mức gói Netlify, phải kiểm trước khi đưa lên web.

## Việc còn lại (chặng web)
1. Gộp origin/main có Đợt 96. Đợt 96 đổi `coQuyenViec(p, t, td?)`: `suaDuocKhung` truyền `td` = có tên trong `khung_lap_nguoi` nếu luật mới cho người theo dõi sửa.
2. Web đúng bản mẫu; bỏ đường cũ `POST /mgmt-tasks/:id/lap` và `dungLap` khi web thôi gọi.
3. Mục Đã xoá: thêm chữ cho loại `khung_lap`; từ điển Anh cho câu báo mới của máy chủ nếu bộ kiểm đòi.
4. Hướng dẫn "?" và Manual chỗ nói về việc lặp.
5. Ảnh 1440 và 1280, check đầy đủ, PR nháp với bảng K19.

## Bản mẫu
`thiet-ke/v83/viec-lap.html`, một tệp, 15 cảnh, mở thẳng một cảnh bằng `#tên`: tao, tao-sau, viec, khung, dung, con, ds, ds-nhieu, ds-trong, xem, tvv, nghi, loi-giao, loi-luu, loi-hai.
Tệp gộp từ CSS thật của web + phần mới (lớp `kl-*`, sau dòng "phần mới của Đợt 98") + một đoạn script. Sửa tiếp thì sửa ngay trong tệp.

### Đã chốt khi vẽ (kế hoạch chưa nói, chọn cách ít đổi nhất)
- Lặp lại và Bắt đầu nằm trong khối đầu, ngay dưới Hạn (khuyên dùng). Cách kia giữ chỗ cũ cạnh Liên quan, bật bằng nút trên thanh đen.
- Trên màn chỉ dùng một tên: "việc lặp". Chữ "khung" chỉ dùng trong mã và tài liệu. Form gốc có tiêu đề "Sửa việc lặp" (người chỉ xem: "Việc lặp"), tên việc là một ô trong form; không ô Hoàn thành, Tuyến, Bình luận.
- Dòng Lặp lại trong việc: bấm vào mở form gốc, ghi "Sửa lặp ›" (người chỉ xem: "Xem ›").
- Việc hiện ra nằm ở hạng mục chọn trong form; đổi hạng mục ở form gốc thì áp dụng từ lần tới.
- "Tạm dừng tất cả" cạnh ô tìm của mục Việc lặp, chỉ đụng việc lặp mình tạo; "Tiếp tục n việc" chỉ mở lại những việc dừng cùng lượt đó, việc dừng riêng từ trước vẫn dừng. Có Hoàn tác.
- Ô Hạn `[số │ giờ/ngày │ giờ trong ngày]`. Dưới ô: "sau khi bắt đầu · hạn lần đầu / lần tới / nếu tiếp tục dd/mm/yy giờ".
- Hạn bị cắt: "phải xong trước lần kế". Xét đủ một vòng lịch: lần gần nhất không bị cắt mà lần khác bị thì ghi "lần T2 phải xong trước T5 08:00". Bảng việc con cũng ghi.
- Hạn phải sau giờ bắt đầu: 0 giờ, hoặc 0 ngày với giờ sớm hơn giờ bắt đầu thì báo và chưa lưu. Đổi giờ bắt đầu làm hạn thành sớm hơn cũng vậy. Máy chủ kiểm lại.
- Hằng tháng nhận 1 đến 31; gõ "cuối" thành 31; tháng ngắn lấy ngày cuối tháng.
- Một ngày chỉ hiện một lần: đổi giờ trong ngày đã hiện thì không hiện lại hôm đó (máy chủ: khoá khung × ngày).
- Sửa một ô chưa hợp lệ hoặc chưa lưu được: dải "Lần tới", "Ba lần tới" và danh sách vẫn theo bản đã lưu; ô giữ chữ vừa gõ; Đóng thì hỏi "Bỏ chữ đang gõ?" (HopBoChu). Lưu ô khác không làm mất lỗi của ô này.
- Hai người cùng sửa: ghi thẳng giá trị, "Dùng 07:30 · Giữ 09:00".
- Đổi người phụ trách mà còn việc con của người cũ: "2 việc con còn của … · Đổi luôn sang …".
- Người đã nghỉ: báo ngay dưới ô Phụ trách và dưới tên ở việc con.
- Xoá: Hoàn tác trên thông báo, sau đó nằm ở "Đã xoá" 30 ngày như việc giao tay khác (N28).
- Khối Tuyến của việc hiện ra: bước đầu "Giao việc lặp" ghi tên người giao (không ghi "Hệ thống"); bước có giờ hạn thì ghi giờ (mẫu `GioHan` sẵn có).
- Sửa việc lặp không gửi tin cho ai; người nhận chỉ có tin lúc việc hiện ra (đúng kế hoạch: mỗi lần, mỗi người một tin).
- "Việc lặp" là một mục ở cột trái Công việc, sau Chờ duyệt, trước Lưu trữ. Cột: Lớp · Việc · Lịch · Phụ trách · Lần tới. Hai nhóm Đang lặp, Tạm dừng. Tìm không dấu. **Chỉ hiện việc lặp do chính người đang xem tạo**, mỗi việc lặp một dòng, không dẫn sang các lần đã hiện ra.
- "Tạo việc lặp" ở màn trống chọn sẵn Hằng tuần, con trỏ ở ô tên.

### Soi
- Ba vai (Lead, GV, TVV), một agent không phải người vẽ: 25 điểm. Mọi điểm CHẶN VIỆC và VƯỚNG đã sửa, trừ hai điểm đưa chủ SP quyết (dưới).
- Chấm thiết kế: 26/40, sửa, 30/40, không còn P0, P1. Bảy điểm của vòng hai (A đến G) đã sửa và bấm thử lại, không chấm vòng ba. Mốc 35 của dự án chưa đạt theo lần chấm gần nhất.
- Máy kiểm: chỗ báo đều nằm trong CSS sẵn có của web và thẻ link giả của thanh trên, không có ở phần `kl-*`.
- Bấm thử bằng máy: 83 phép đạt, không lỗi chạy; 1440 và 1280, tối và sáng, không tràn.

## Chờ chủ SP
Người tạo nghỉ việc thì mục Việc lặp không còn ai thấy việc lặp của họ. Đang để cách ít đổi nhất: vẫn chạy, lãnh đạo chi nhánh sửa bằng cách bấm phần lặp trong việc đã hiện ra. Việc lặp đang tạm dừng của người đã nghỉ thì không còn lối mở. (Trên bản chép 02/01: 0 chuỗi có người tạo đã nghỉ.)

## Nhớ khi viết mã
- Việc đã hiện ra là bản chép riêng: sửa khung không đổi một chữ ở việc đang mở, xoá khung không mất việc.
- Ô ngày, giờ, số: bấm vào là bôi đen, gõ là thay; gõ sai thì báo tại ô và giữ chữ, không tự về giá trị cũ.
- Ô chọn người: Enter chọn dòng đầu; tìm không dấu (kiểm `ChonNguoi` hiện có).
- Bấm thử của chặng web: dùng lại 83 phép theo các cảnh ở trên.

## Để bấm thử cuối
(ghi khi làm web)
