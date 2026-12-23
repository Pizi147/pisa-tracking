# Bàn giao Đợt 14 · Báo cáo PH, lớp cũ, HV cũ, tìm HV cùng chi nhánh, cảm xúc, ảnh đại diện

Nhánh `claude/musing-cray-782d04`. Đã ghép main `de51452b0` (Đợt 13, 17, 19 đã vào main) ở `a3a5eff53`, mã app giống hệt `61d5ff01d`. Chủ SP đã duyệt ảnh 24/12. Check đầy đủ: mục "Gộp Đợt 13 và check". Kế hoạch: `ke-hoach-dot-14.md`; khớp khung: `khop-khac-dot-14.md`.

## Việc xong

| Việc | Commit | Kết quả |
|---|---|---|
| 1 · N359 ① | `055ced873` | Báo cáo PH đợt tháng: người giữ nhiều tuần nhất viết, bằng nhau thì GV mới |
| 2 · N359 ② | `c6f0c5586` | Admin chi nhánh đổi được người viết Báo cáo PH |
| 3 · N368 ①② | `6ebe0dfb0`, `be1993a90` | "Lớp cũ" và "HV cũ" cuối danh sách, xem trong hạn 30 ngày |
| 5 · N360 | `9821f7217` | Năm cảm xúc cho bình luận |
| 6 · N369 | `fcdec738f`, `3314b2828` | Ảnh đại diện: đổi, cắt, bỏ, Hoàn tác |
| 4 · N368 ④ | `e52cfca47` | GV tìm và xem hồ sơ HV lớp khác cùng chi nhánh, chỉ xem |
| 2b · N388 ① | `64b04ea2f` | Đầu cột Báo cáo PH ghi người đang được giao |
| 5b · chủ SP 24/12 | `e5a4bd4a4` | Chuông cho người viết khi có người thả cảm xúc |

## Chủ SP đã quyết (N388, 23/12 tối: "duyệt hết nhé")

- **Đầu cột tab Báo cáo PH:** ghi người đang được giao. Đã làm, `64b04ea2f`. Cột hai người mà đổi một thì "A, B" thành "C, B"; giao cho người đã có trong cột thì ghi một lần; "Bạn" chỉ khi cột có đúng một người và là người xem. Tab Báo cáo và Theo dõi Báo cáo PH dùng chung một hàm (`nguoiDangGiu`), quyền viết không đổi.
- **GV cùng chi nhánh xem HV lớp khác:** giữ như đã làm. Đọc được Phối hợp SOS, tuyến việc, lộ trình, email, ngày sinh; không thấy số điện thoại, không sửa được gì. Bốn phép kiểm cũ (`sosV3`, `prLpb1`, `prN295`, `prS4f`) đổi kỳ vọng ĐỌC, phần ghi vẫn chặn.
- **HV rời lớp trước ngày GV vào:** cho bấm mở hồ sơ nếu HV còn cùng chi nhánh. KHÔNG làm ở đợt này, để đợt sau.

## Chuông cảm xúc (N393, chủ SP 24/12)

Nguyên văn: "cảm xúc có thông báo chứ nhỉ?", rồi "Thêm chuông" khi được hỏi. Thay ý "không chuông" ở N368 và ở Việc 5 của kế hoạch.

- Chỉ người viết bình luận nhận. Tự thả thì không báo. Người viết không còn xem được việc hoặc đã nghỉ thì không có tin.
- Mỗi bình luận một tin: "A và 2 người khác đã thả cảm xúc · tên việc", tên là người thả gần nhất. Bấm mở đúng bình luận.
- Người chưa từng thả bình luận này mà thả thì tin về chưa đọc. Người đã từng thả (thêm loại khác, bỏ rồi thả lại) chỉ sửa tên và số, tin đã đọc không sáng lại. Tin đã gỡ mà có người thả lại thì có tin lại.
- Xoá bình luận thì tin ẩn khỏi chuông và số chưa đọc; Hoàn tác thì hiện lại, giữ nguyên đã đọc hay chưa. Lọc ngay trong câu đọc chuông có sẵn.
- Bỏ cảm xúc thì sửa lại tên và số. Không còn ai mà tin chưa đọc thì gỡ; đã đọc thì giữ.
- Chỉ ở chuông, không đẩy ra điện thoại. Người viết đang theo dõi việc (không phụ trách) thấy tin ở cả tab "Đang theo dõi", như tin trả lời.
- Bảng `viec_binh_luan_cam_xuc` thêm cột `bo_luc`: bỏ cảm xúc là ghi giờ bỏ, giữ dòng. Migrate `prDot14`, thử trên hai bản chép (bản gốc mới và bản đã có bảng cũ), mỗi bản hai lần: lần hai 0 bước, số HV, tin, bình luận, cảm xúc không đổi, 0 lỗi khoá ngoại.
- Không vào Công việc; thư thứ Hai (`thuNhacViec.ts`) không đọc bảng tin nên không có.
- Số câu của đường thả, đo trên dữ liệu phép kiểm: thả thêm loại 9 → 11, bỏ 9 → 11, người mới 10 → 20 (gồm nạp quyền của người viết để biết còn xem được việc không), tự thả 12 → 12. Câu đọc chuông và câu tin chưa đọc: số câu không đổi.
- Mã: `baoCamXuc` (`binhLuan.ts`), khoá `bl:cx:*` ở `audit.ts`, `TIN_CX_BL_XOA` (`thongBao.ts`), nhãn "Thả cảm xúc" ở `shared/domain/chuong.ts`. Phép kiểm `D14-5a`, `D14-5e` đến `D14-5h` (đều đã thấy đỏ trước khi sửa, trừ `D14-5a`).

## Chip bậc vi phạm ở Công việc (chủ SP 24/12)

- Bậc nếu xử lý: "RP 1.1" viền đứt, không mũi tên; trình đọc màn hình đọc thêm "Bậc nếu xử lý". Bậc đang có vẫn viền liền.
- Dòng gộp ("3 HV") trước đây luôn viền liền dù việc con là "Ghi nhận / Xử lý". Nay viền đứt khi mọi việc con đều vậy.
- Chip bị cắt vì luật không co chỉ nằm trong khối danh sách hẹp (≤ 640 px); màn 1440 rộng hơn nên chip bị ép còn 53 px khi cần 59. Đưa lên luật nền của `.cvA-ai`, trừ dãy mã lớp mờ. Áp cho S1–S3, vòng nháp, tab Đang theo dõi.
- "→" trong `LoYThucPanel` và `XacNhanXuLyPanel` giữ nguyên.
- Đã chạy 42 tệp phép kiểm có đọc `DanhSachViec.tsx` / `index.css` / `cv-nhan` (1062 ca, 0 đỏ), tsc web, chín bước kiem-*: EXIT 0. Không phép kiểm nào dò chữ "→ RP". Máy kiểm giao diện báo hai dòng `<div onClick>` có từ trước: tên HV trong dòng là nút thật, bàn phím dùng được.

## Đường GET mở cho GV cùng chi nhánh (Việc 4)

Mặc định đóng; mỗi đường bật cờ `moXemCaCn` riêng. `D14-4d` so danh sách này với mã, thêm một đường mà không khai là đỏ.

- `/attempts/:id`
- `/attachments`
- `/attachments/:id/download`
- `/students/:id/violations`
- `/students/:id/y-thuc`
- `/violations/:id`
- `/y-thuc/xu-ly/:id`
- `/y-thuc/tra-lai/:id`
- `/y-thuc/bao-ph/:id`
- `/regular/attempts/:id`
- `/students/:id/lo-trinh`
- `/lo-trinh/:cycleId/tong-ket`
- `/cycles/:id`
- `/cycles/:id/tuan-day`
- `/cycles/:id/buoc-tiep`
- `/lenh-chuyen/:id/ban-giao`
- `/cases/:id`
- `/students/:id/phoi-hop-sos`
- `/phoi-hop-sos/:id/meeting`
- `/y-thuc/xu-ly/:id/meeting`
- `/giao-viec/:loai/:id`
- `/binh-luan/:loai/:id`
- `/tuyen/:loai/:khoa`
- `/tuyen/:loai/:khoa/viec/:vloai/:vid`
- `/theo-doi-viec/:loai`
- `/students/:id/skill-board`
- `/students/:id/s-expert`
- `/students/:id/bai-tren-lop`
- `/students/:id/case-topics`
- `/students/:id/hanh-trinh`
- `/students/:id`

Thêm đúng một đường POST: `/dich` (chỉ đọc chữ để dịch, không ghi).

Không mở: `/students/:id/cycles`, `/handover`, `/suggested-mocks`, "Lịch sử sửa thông tin", `/lich-su`. HV ở Lưu trữ không hiện ở nhóm "Lớp khác".

## PTA cần biết

- **Việc 1 không đổi người ở việc nào đang mở** trên bản chép: 248 việc đợt tháng, danh sách trước và sau giống hệt nhau (so bằng cách chạy cả hai luật trên cùng dữ liệu). Khoá việc mang mã GV, nên về sau người đổi thì khoá đổi, ghi đè cũ trên khoá cũ không theo sang.
- Việc 2: Admin không có dòng việc của GV ở Công việc, nên chỗ đổi người là ô Phụ trách của panel viết: mở từ tab Báo cáo của lớp hoặc từ bảng lớp ở Theo dõi. Phần có hai GV thì hai ô. Đổi một GV là đổi mọi phần GV đó giữ ở đợt. Khối người theo dõi không mở cho Admin.
- **Quyền, cần PTA rà:** `napChung` (`baoCaoPh.ts`) nay xét việc được giao cả khi GV cũ còn phần của mình ở lớp. Mở thêm đúng đợt và phần của việc đó, như N287 ③; phần khác vẫn 403 (`N83-6`).
- Không đụng `suaDuocCase` (Đợt 13 giữ). Phép kiểm "GV mở HV lớp khác thì sửa Case 403" dùng GV chưa từng dạy HV đó.
- Việc 3: nhóm "Lớp cũ" ẩn khi đang tìm hoặc lọc, chỉ ở trang cuối danh sách. Nhóm "HV cũ" chỉ hiện ở chip "Tất cả". Lớp đã kết thúc không có nhóm này. Bản điện thoại chưa có.
- Việc 5: cảm xúc xoá theo bình luận bằng `ON DELETE CASCADE`, không sửa từng nơi xoá. Phép kiểm viết trước mã nhưng tôi không chạy riêng một lượt đỏ.
- Việc 6: ảnh người khác vừa đổi chỉ hiện sau khi mở lại app. Chưa có ảnh ở: ô Phụ trách của Case (`CasePanel.tsx` do Đợt 13 giữ), cột Phụ trách trong danh sách Công việc, nơi không rõ tài khoản ("GV Speaking", nhiều người gộp), `MgmtTasksPage.tsx`. Sao lưu và chép kho tệp liệt kê cả kho nên ảnh tự đi theo.
- **Chưa thử được:** gửi ảnh qua Netlify thật (máy dev không có lớp đó).
- **Có từ trước, không sửa:** bảng lớp trong panel Theo dõi Báo cáo PH (`PanelTheoDoiBc.tsx`) rộng tối thiểu 910 px (tên 190, sáu phần × 120) trong khung khoảng 760 px, nên cột W2 bị cắt và cột S phải cuộn ngang mới thấy. Bề ngang này có từ #2972 (15/12), Đợt 14 không đổi. Lớp ít phần hơn thì vừa.
- Tệp dùng chung chỉ thêm khối mới: `schema.sql`, `migrate.ts`, `routes/index.ts`, `en.ts`.

## Số đo (K18)

| Đường | Trước | Sau | Trần |
|---|---|---|---|
| `GET /binh-luan/…` | – | +1 câu, 1 hay 30 bình luận như nhau (`D14-5d`) | – |
| `/classes/:id/hv-cu` | – | GV 26 câu, 386 dòng; Head, QT 4 câu | 28 câu, 420 dòng; 4 |
| Bó Hồ sơ lớp FT có `hvCu` | GVCN 56, Head 55 (số ghi ở trần) | GVCN 71, Head 51 | 73 · 72, không đổi |
| `/anh-nguoi` | – | 1 request mỗi lần mở app, 1 câu + 2 câu đăng nhập | – |
| Trang đầu GV | 59 (trần) | 62 | 62 (+3) |
| Trang đầu TVV | 36 (trần) | 37 | 39 (+3) |
| Xoá HV | 108 (trần) | 109 | 109 (+1) |

Trang đầu Head 127, QT 126, CX 66, Admin 47 câu: không đổi trần.

## Đã kiểm

- `prDot14`, `prN83Bc`, `prBaoCaoPh` chạy lại sau khi sửa sáu lỗi bấm thử (`0bb77efdb`): đạt. `prDot14` lần đầu đỏ ca D14-4a vì phép kiểm gọi sai đường `/classes/:id` (đúng là `/classes/:id/overview`); sửa phép kiểm, code không đổi.
- **Bộ đo tốc độ (`tocDo`) chạy riêng sau khi sửa: 98 / 98 đạt, không nâng trần.** Số câu SQL / trần: `/classes/3/bao-cao-ph` Head 8 / 14, Quản trị và Admin 8 / 15, GVCN và GV bộ môn 7 / 15; lớp 6 Head 8 / 16, Quản trị 8 / 17; `/bao-cao-ph/phan` cao nhất 10 / 15; Theo dõi một lớp (Admin) 8 / 17. Bộ đo không có vai GV cũ được giao thêm phần, nên đường đó chưa có số.
- **Sau N388 ①:** `prDot14` (ca mới D14-2f, đã thấy đỏ trước khi sửa), `prN234`, `prN83Bc`, `prBaoCaoPh` đạt; bộ đo tốc độ chạy lại 98 / 98, không nâng trần. Tab Báo cáo PH: GVCN, GV bộ môn 7 → 8 câu (trần 15), TVV 7 → 8 (trần 12), Head, Quản trị, Admin vẫn 8. Danh sách lớp ở Theo dõi: 3 → 4 (trần 13). Thêm một câu chung, không tăng theo cột hay HV.
- Mỗi việc chạy thêm các tệp liên quan; lần cuối của Việc 4 gồm 39 tệp cộng bộ đo tốc độ: đỏ 3 ca vì kỳ vọng cũ, sửa rồi chạy lại đạt. `tsc` web 0 lỗi.
- Nâng cấp cấu trúc trên bản chép: mã 0, giữ đủ dữ liệu.
- GV lớp khác bấm 318 nút ở hồ sơ ba HV trên bản chép: không đường nào lỗi, không lộ số điện thoại, không nút ghi.
- `kiem.mjs --tu 1280 --bo 63,19` trên 28 tệp web, so với trước đợt: thêm một chỗ F7 (nhiều ô dùng chung một kiểu hộp), từ khối cảm xúc `.cx`; ô và hộp nổi đó theo đúng khung và kiểu hộp sẵn có của app nên để yên. Các chỗ còn lại có từ trước. Đếm phụ tăng nhẹ: cỡ chữ và bo góc của ảnh, dải cảm xúc.
- Tương phản chữ mờ: thấp nhất 4,97 : 1.

## Gộp Đợt 13 và check

**Check đầy đủ trên `5abfd0ca8` (đã gộp `4021ab4cb`, có chuông cảm xúc): nhóm 1 EXIT 1, còn lại EXIT 0.** Nhóm 1 đỏ 2 trên 3290 ca; nhóm 2 (2908 ca), nhóm 3 (2387 ca), tốc độ, `tsc` web, build máy chủ và chín bước kiem-* EXIT 0. sqld bỏ qua như dưới. Hai ca đỏ không do Đợt 14:

| Ca | Nguyên nhân | Ai sửa |
|---|---|---|
| MC-4 (`prMatChu`) | Đợt 13 thêm `!hop.hop` vào `daSua` của hộp Tạm dừng / Kết thúc; phép kiểm còn soi chuỗi cũ. Hộp vẫn truyền `daSua` | Đợt 13 sửa ở `013a1b1a7`, đã gộp; chạy lại tệp này: đạt |
| N46 "Case không gắn lộ trình" (`prAuViec`) | Phép kiểm cắt ngày theo giờ UTC, app tính theo giờ VN: đỏ khi chạy 0–7 giờ sáng. Có sẵn trên main. Chạy riêng tệp với đồng hồ +8 giờ: 8 ca, 0 đỏ | Đợt 13 sửa ở `d40f58838`, đã gộp: đạt |

**Chạy lại cả nhóm 1 trên `8ef42c5d3`** (đã gộp hai bản sửa phép kiểm của Đợt 13, giờ thật 00:45): EXIT 0, 3292 ca, 0 đỏ. Từ `5abfd0ca8` tới đó mã app không đổi.

**Lượt trước trên `e44944526`: đạt.** Nhóm 1, 2, 3 EXIT 0 (3090, 2635, 2828 ca, 0 đỏ), tốc độ 98 / 98, `tsc` web và chín bước kiem-* EXIT 0. Bộ sqld bỏ qua vì máy không có sqld: ca Hrana chưa chạy. `origin/main` chưa gộp trực tiếp vào nhánh.

Gộp ở `dc23a037c`. Xung đột phải gỡ: `migrate.ts`, `tests/run.ts`, `i18n/en.ts` (hai đợt thêm dòng cạnh nhau, giữ cả hai). Nâng cấp cấu trúc bản đã gộp trên bản chép chạy hai lần: lần hai không còn gì để làm. Quyền xem cùng chi nhánh không nới thành quyền ghi điểm lộ trình cũ của Đợt 13.

Lượt check đầu trên `dc23a037c` đỏ 9 ca ở ba nhóm, sửa ở `1ab3b7d00`:

| Ca | Sửa |
|---|---|
| SANG S4, S5 · NEN K-CHU-1 | Màu và cỡ chữ của ảnh đại diện, hộp cắt ảnh về biến màu và thang chữ sẵn có |
| S3 (3) · EN-LOI-GV | "Không lưu được cảm xúc."; câu chặn đổi người Báo cáo PH có bản tiếng Anh |
| EN-GV | Sinh lại `scripts/man-gv.json` (thêm hai tệp) |
| S4F (2) | Kỳ vọng cũ: GV cùng chi nhánh nay đọc được Case và tệp của Case (N368 ④). Thêm kiểm chỉ xem và sửa Case vẫn 403 |
| Đợt 12 mục 2 (F3) · GD-11c | Phép kiểm soi chữ trong mã, code đã chặn đúng; cập nhật câu soi |

Cột có hai người (dựng trên bản chép, dữ liệu thật hiện không có): "A, B" → giao phần A cho C → "C, B"; tab Báo cáo và Theo dõi cùng tên; giao cho B thì còn "B"; Hoàn tác về "C, B". Ảnh chụp lộ tên bị cắt ở hai đầu cột, cả tên dài một người ở Theo dõi; nay mỗi người một dòng, tên dài tự xuống dòng.

## Sửa sau khi PTA xem đầu cột

- **Cột được giao viết được ở tab lớp** (PTA bắt: cột ghi "Bạn" mà ô khoá). Trang trả thêm cờ `duocGiao` mỗi cột, lấy từ `quaViecBc` (chỉ vai phụ trách), cùng chỗ máy chủ xét khi viết và lưu; không mở thêm quyền. Ô có khung, form viết được, "bạn còn n / m", Đặt nhanh, "phần tiếp" tính cả các cột đó; bảng lớp ở Theo dõi theo cùng luật. `cuaToi` giữ nghĩa cũ để panel việc của mình không lẫn phần được giao thêm. GV gốc giữ quyền như cũ. Phép kiểm `D14-2g` (đã thấy đỏ trước khi sửa).
- Số câu SQL của `trangBaoCaoPh`: người đang được giao việc Báo cáo PH 10 → 12 (hai câu hỏi khoá việc, không theo cột hay HV, `D14-2g` chặn mức này); người khác không đổi.
- Bấm trên bản chép: người được giao gõ và lưu ở cột R, lưu được. Người được giao mà không dạy lớp vẫn không có tab Báo cáo ở trang lớp (như trước), làm từ Công việc.
- **Mang từ Đợt 19** (`6b64394e0`): `theoDoiViec.ts` dòng 405, đúng từng chữ. Dòng nhắc MT đã xong thừa tham số làm tab "Đang theo dõi" báo lỗi. Phép kiểm `D14-7` (đã thấy đỏ). Ghi một dòng trong mô tả PR.

## Sửa sau khi PTA rà mã

| Lỗi | Nay | Phép kiểm |
|---|---|---|
| GV giữ Case hoặc PA của HV lớp khác cùng chi nhánh mất ô viết bình luận | Máy chủ trả `{ chiDoc, ds }` ở `GET /binh-luan/:loai/:id`, tính theo từng việc bằng quyền thật (không cờ N368). Không thêm request. Người chỉ xem vẫn không có ô viết, POST 403 | `D14-4f`, `Dot8-2c` |
| Nút Dịch báo 403 ở hồ sơ "Chỉ xem" | `POST /dich` mở theo N368 ④ (chỉ đọc chữ). Dòng "Cả lớp" của Tiến độ trên lớp gửi kèm HV; máy chủ tự kiểm HV đó có ghi danh ở đúng lớp của dòng, không mở quyền xem lớp | `D14-4g`, `D14-4d` |

Người từng giữ việc rồi giao đi (Đợt 8) trước đây vẫn thấy ô viết nhưng bấm gửi thì 403; nay cờ báo chỉ đọc nên không còn ô viết.

Hai ca mới đỏ trước khi sửa, đạt sau khi sửa. Đã chạy các tệp phép kiểm liên quan, đo tốc độ, tsc web, build máy chủ và chín bước kiem-*: EXIT 0. Check đầy đủ chạy lại sau đó, trên `5abfd0ca8`.

## Để bấm thử cuối

Bấm một lượt sau khi chủ SP duyệt đợt (N392).

- Nút Dịch ở hồ sơ "Chỉ xem", cả dòng "Cả lớp" của Tiến độ trên lớp: mới có phép kiểm, chưa bấm trên màn.
- Hai người cùng thả một bình luận: người viết thấy một tin, bấm mở đúng bình luận; bỏ hết thì tin chưa đọc mất. Thử ở việc Trao đổi với PH, Case, việc Vận hành, SOS.
- Người giữ Case của HV lớp khác viết được bình luận; người chỉ xem không có ô viết.
- Các ca ở dòng "Chưa thử" cuối mục dưới.

## Người dùng bấm thử

Một lượt cuối đợt: 15 tình huống, 8 vai (GV bộ môn, GVCN, GV vừa thôi lớp, Admin, Head / Quản trị, GĐCN, Lead TVV, TVV). Bắt được năm lỗi; khi tự bấm lại tôi gặp thêm lỗi thứ sáu. Cả sáu đã sửa và bấm lại đạt.

| Lỗi | Nay |
|---|---|
| Admin có quyền đổi người viết Báo cáo PH nhưng không có chỗ bấm | Bấm tên ở ô Phụ trách của panel viết; có Hoàn tác, chữ đang gõ còn nguyên |
| Người nhận việc mở ra bị khoá hoặc mở nhầm phần của mình | Mở đúng phần được giao, lưu được |
| GV có hai việc cùng lớp, cùng đợt thì hai dòng giống hệt nhau | Dòng ghi phần: "L", "Chung R" |
| Tên lớp ở hồ sơ HV và bài Test dẫn tới "Không có quyền" | Người không mở được lớp thì tên lớp là chữ thường |
| Lớp thường không còn HV thì mất nhóm "HV cũ" | Nhóm vẫn hiện |
| GV cũ còn phần của mình ở lớp, được giao thêm phần khác thì bị chặn | Mở và lưu được phần được giao |

Ca bấm lại chạy với ba kiểu người nhận: đang dạy lớp, từng dạy lớp, chưa dạy lớp. Ca lớp hết HV: tôi chuyển tạm 14 HV của một lớp trên bản chép rồi trả lại.

**Nâng cấp (chủ SP chọn):**
- Tin "Việc chuyển sang người theo luật" khó hiểu; nên là "Việc đã chuyển lại cho [tên GV]".
- Đổi người rồi Hoàn tác ngay vẫn để lại hai tin ở chuông; nên gỡ tin "được giao".
- Trang Học viên khi tìm: khung trống "Không có trong lớp của bạn" to, nằm trên kết quả "Lớp khác"; nên thu còn một dòng.

**Ngoài luồng (PTA ghi Việc để sau):**
- Dải "Chỉ xem" ở lớp cũ ghi người nhận chưa đúng khi GV thôi hai môn, mỗi môn giao một người (`DaiChuyenLop.tsx:118`, chưa tìm gốc).
- Người nhận không dạy lớp mở việc Báo cáo PH thì `/theo-doi-viec/bc_ph` trả 403, ô Theo dõi biến mất.

**Chưa thử:** ca chia tuần giữa tháng đối chiếu tay; HV cũ ở lớp FT không còn HV; chi tiết từng vi phạm trong hồ sơ chỉ xem; Head không kiêm Quản trị đổi người; ảnh ở ô Theo dõi; bản sáng và 1280 trong lượt bấm của agent; lưu thật ảnh 13 MB; việc Báo cáo PH quá hạn giao cho người không xem được lớp.
