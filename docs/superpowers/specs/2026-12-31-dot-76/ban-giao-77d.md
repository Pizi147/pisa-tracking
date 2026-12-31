# Bàn giao 77d: dán bảng từ Excel vào Thêm HV và Sửa cả lớp

Lượt đầu: `claude/dot-77d-luoi-dan-5163b4`; sửa 11 lỗi rà mã: `claude/dot-77d-sua`; sáu chỗ thử bằng Excel thật: `claude/dot-77d-excel`, nền `claude/dot-76-gop` (`65c7565d3`). Luật: N585 ý 3, N586, N587 ý 1, câu 9 N581. Mẫu: `thiet-ke/v80/luoi-hv.html`.
## Đã làm
- **Dán → chọn cột → Dán.** Mỗi cột có một ô chọn ở đầu, web gợi ý sẵn, chữ dán ngay dưới. Không chắc thì ô vàng. Đổi được sang cột khác hoặc "Bỏ qua".
- Dòng không khớp gom một chỗ, mặc định "Không dán", chọn HV bằng tay được. Một Hoàn tác cho cả lần dán; "Chọn lại cột" mở lại đúng vùng đó.
- Ô sai vẫn vào lưới, màu đỏ, giữ nguyên chữ. HV có ô sai chưa lưu được, HV khác vẫn lưu.
- Sửa cả lớp chia ba nhóm cột Hồ sơ · Học tập · Đầu vào, mở sẵn Học tập. "Lý do đổi Target" hết bắt buộc.
- Máy chủ đọc lại vùng dán theo bản đồ cột web gửi, tự kiểm quyền từng cột và tự ghép lại dòng với HV. Đường mới `POST /classes/:id/sua-ca-lop/dan` chỉ đọc, không ghi.
- **Lượt Excel thật (31/12), mỗi chỗ một commit:** ① ngày kiểu tháng/ngày đọc theo định dạng Excel gửi kèm; ② Thêm HV đủ L R W S thì Overall tự tính; ③ Sửa cả lớp lưu được điểm đầu vào còn thiếu kỹ năng, Overall trống tới khi đủ; ④ đọc "May 14, 2010", "14-May-10"; ⑤ Thêm HV hiện Dự kiến thi dd/mm/yy, đủ cột vẫn vừa 1440; ⑥ Hoàn tác gỡ cả dòng mới không còn Họ tên. Kèm: nút Dán đếm đúng số cột sẽ ghi.
## Tệp
Mới: `shared/domain/danBang.ts`, `web/src/modules/students/{BangDan.tsx,luoiHv.css}`, `shared/i18n/en/dot77d.ts`, `server/src/tests/prDot77d.tests.ts`.
Sửa: `IntakePanel.tsx`, `SuaCaLopPanel.tsx`, `server/src/classes/{intake,suaCaLop}.ts`, `shared/domain/nhapHocVien.ts`, `routes/index.ts`, từ điển Anh, `scripts/man-gv.json` (tự sinh), `server/src/students/students.ts` (`docDauVao`, chỗ ③), `tests/domGia.ts` (ô chọn giả có `value`), phép kiểm cũ giữ hành vi đã đổi. Lượt sửa thêm `web/src/ui/ONgay.tsx` (ô ngày dùng chung, ngoài danh sách tệp được giao): hai prop tuỳ chọn `chuSai`, `onSai` để lưới giữ chữ gõ sai; nơi không truyền thì chạy như cũ.
Xoá: `prDot71n.tests.ts`, `en/dot71n.ts` (cách đọc theo vị trí cột, 77d thay). `LuoiTaoLop.tsx` không đụng.
## Tình huống dán (Thêm = Thêm HV, Sửa = Sửa cả lớp)
| Tình huống | Kết quả | Phép kiểm |
|---|---|---|
| Đủ cột có tiêu đề, đảo thứ tự, thừa cột | đúng cột, cột lạ "Bỏ qua" | 77d-3, 12, 14 |
| Thiếu tiêu đề | tên, email, ngày sinh nhận theo kiểu chữ; điểm, 32/40, mã năm chữ số luôn vàng; HV đầu không bị nuốt | 77d-2, 4, 28 |
| Tiêu đề hai dòng, ô gộp (Đầu vào, Writing) | ghép hai dòng làm tên cột; không có dòng phụ thì vàng cả cột đầu nhóm | 77d-25 |
| Hai cột cùng trường, hai bộ L R W S, hai cột tên | giữ cột đầu, vàng cả hai | 77d-3, 28 |
| Họ, Tên hai cột; tên bảng, dòng trống trên tiêu đề | ghép thành Họ và tên (đứng ngược thì vàng); bỏ dòng trên, dòng có dữ liệu không bao giờ bị bỏ | 77d-29, 30 |
| Dòng đầu là KCK, N/A | là HV đầu tiên, điểm không lệch | 77d-26 |
| Một cột, dán vào ô đang đứng | vào đúng cột đó, theo thứ tự từ HV đó, đổi được HV bắt đầu | 77d-5, 11, 24 |
| Tên khác thứ tự, gõ không dấu | tên trùng hẳn thắng; ghép kiểu bỏ dấu mà ngày sinh khác thì vào "Không khớp" | 77d-9, 27 |
| Trùng tên, dòng lặp, HV lớp khác | vào "Không khớp", không tự chọn | 77d-10, 14 |
| Dòng trống ở giữa, thừa dòng | giữ chỗ, không lệch; dòng thừa để riêng | 77d-1, 11 |
| 6,5 · ngày Excel · SĐT mất số 0 · tháng tiếng Anh | đọc đúng | 77d-6, 40 |
| Ngày tháng trước (5/14/2010, 3/5/2010) | theo định dạng ô Excel, không có thì theo cả cột: đọc đúng, cột vàng; không dấu hiệu thì ngày trước; lẫn hai kiểu thì ô lệch đỏ | 77d-7, 37 đến 39, 41 |
| Điểm đầu vào thiếu kỹ năng | lưu phần có, Overall trống; đủ thì tự tính (Fast Track) | 77d-42, 43, 44 |
| Ô trống | giữ giá trị đang có, không xoá | 77d-14, 20, 22 |
| Ô sai (mọi loại cột), TVV sai tên | đỏ, HV đó chưa lưu được | 77d-13, 16, 16b, 21, 23 |
| Dán lần hai, Hoàn tác, gõ thêm sau khi dán | thêm ô mới; Hoàn tác gỡ ô còn như lúc dán; dòng mới không còn Họ tên thì đi cả dòng, dòng tự gõ tên thì ở lại | 77d-19, 20, 22, 34, 46 |
| Ngày, tuần gõ sai rồi đổi nhóm cột hoặc Thôi dán | chữ sai ở lại, đỏ, chặn HV đó; ngày sinh cũ không bị xoá | 77d-32, 33 |
| Dự kiến thi đã qua | Sửa nhận lùi 3 năm như máy chủ; Thêm không nhận | 77d-31 |
| Xoá W1, W2 rồi dán W | W vào lưới; còn W1, W2 thì bảng dán báo "W tự tính" | 77d-35, 36 |
| Web gửi bản đồ sai, cột không có quyền, lớp vừa đổi HV | từ chối, không dán gì | 77d-8, 15 |

## Thao tác TRƯỚC → SAU
| Trước | Sau |
|---|---|
| Thêm HV: dán, bấm "Đọc nội dung đã dán", web đọc theo mẫu 12 cột cố định | dán là mở bảng chọn cột, bấm Dán |
| "Dòng đầu là học viên?", "Đúng thứ tự cột", "Theo mẫu chung" | ô tích "Dòng đầu là tiêu đề" và ô chọn cột |
| Sửa cả lớp: không dán bảng được; 18 cột một lưới, kéo ngang | nút "Dán từ Excel" hoặc dán thẳng vào ô; ba nhóm cột |
| Lý do đổi Target bắt buộc | không bắt buộc |
| Áp chung, ↺ từng ô, bỏ dòng, + Thêm dòng, Hoàn tác | GIỮ; "Áp cho" hiện theo nhóm, nhóm Đầu vào không có |

## Kiểm
- Lượt Excel thật: kiểm kiểu web và máy chủ đạt, chín `kiem-*` đạt, 88 tệp phép kiểm liên quan xanh trừ bốn phép (PR-T ba phép, PR-Rc2 R11(a)). Bốn phép đó đỏ y hệt khi chạy với mã máy chủ của `claude/dot-76-gop`; chưa tìm nguyên nhân (có thể chỉ vì chạy lẻ).
- 43 bảng Excel thật của người rà: đọc lại hết bằng mã mới. Mở web thật: dán s4, s4b, s4e ở 1440; t1, t14 ở 1440 và 1280, lưới không ô nào cắt chữ.
- Chỗ ③, đã rà mọi nơi đọc điểm đầu vào khi Overall trống (kỳ vọng, SOS, hồ sơ HV, danh sách lớp, lộ trình mới, bản chụp, tổng kết, xuất Excel, MT0): không nơi nào lỗi, kỳ vọng và SOS không đổi số nào, MT0 có điểm vẫn thắng (77d-44).
- 20.000 vùng dán ngẫu nhiên: không vùng nào mất dòng HV. Ghép 200 HV: 239 ms còn 3 ms. Dán 1 HV 8 câu, cả lớp 33 HV 8 câu, trần 18 (`TRAN_GHI_LO.danCaLop`).
- Máy kiểm (`--tu 1280 --bo 63,19`): 1 "phải sửa" là báo nhầm (viền khi gõ đã có vòng sáng ở `index.css` `.field:focus`), 5 "nên xem" (con trỏ tự vào ô dán vừa mở: cố ý; bốn cái là kiểu nút khai ở `index.css`).
- Chưa chạy: `npm run check` đầy đủ; `kiem-tran-chu`, `kiem-o-soan`, `kiem-chong-cat` (máy không có gói playwright).
- `ponytail:` IntakePanel ước bề rộng cột tên, email bằng 8,2 px một chữ; lệch thì đo bằng canvas.

## Khác mẫu, vì sao
- Không ô tích cạnh ô chọn cột, không nút gợi ý (lời chủ SP ở N587). Không có "Dán lại": bấm Thôi dán rồi dán.
- Cột Trạng thái của Thêm HV giữ "n lỗi · n lưu ý" bấm mở, mẫu vẽ "Chưa có TVV". Có dòng vàng "4 dòng · 32 HV" khi dán theo thứ tự mà lệch số.
- Câu lỗi Target trong lưới dài bốn dòng: câu nằm ở `fasttrack/cycles.ts` (cấm sửa).

- Ngày Excel kiểu Short Date của máy, không có số 0 ở trước (3/5/2010): vẫn đọc ngày trước nhưng cột vàng, vì máy đặt kiểu Mỹ cũng ra chữ y như vậy.
- Thêm HV có ghi sẵn Overall thì giữ số đó dù đủ bốn kỹ năng.
- Ở 1280 lưới Thêm HV đủ cột vẫn cuộn ngang, TVV và Trạng thái đứng yên như mẫu nên che cột bên dưới tới khi cuộn.

## Để PTA lo
- Sửa thông tin MỘT HV vẫn tự chặn "Nhập đủ L R W S hoặc nhập Overall" ở web (`StudentManagePanel.tsx:289`, tệp cấm sửa), dù máy chủ đã cho lưu thiếu.
- `shared/i18n/en/dot53e.ts:31`: câu chặn cũ không còn ai dùng, gỡ được.
- Hướng dẫn trong web còn chữ cũ: `shared/huongDan/admin.ts:265,372` · `cx.ts:56,57` · `gv.ts:298,739` · `ql.ts:158,705` · `tvv.ts:174,175,538`.

## Để bấm thử cuối
Dữ liệu mẫu, không đụng dữ liệu thật. PowerShell, đứng ở thư mục có mã này, cổng 4377 và 5377 phải trống:
```powershell
npm run seed -- --force
$env:PORT=4377; $env:WEB_PORT=5377; npm run dev
```
Mở `http://ql77d.localhost:5377`, Vào nhanh bằng **Head chi nhánh MB** (Nguyễn Khánh Vy, tài khoản demo), lớp **MB FT 101** › ⋯ › "+ Học viên" và "Sửa thông tin học viên". Lần tải đầu khoảng 15 giây. Trong worktree dùng chung `node_modules` thì phông có thể không tải, chỉ khác kiểu chữ.
1. Chép từ **Excel thật** và Google Sheets (Excel: người rà đã thử 43 bảng; Google Sheets chưa thử): đủ cột; chỉ cột Target; cột ngày định dạng tiếng Anh; tiêu đề hai dòng có ô gộp; Họ và Tên hai cột; dòng "DANH SÁCH LỚP" ở trên.
2. Mẫu: `Họ tên | Ngày sinh | Target` với một tên thật trong lớp, "Người Lạ Thử", một dòng Target 65.
3. Lưu thật ở cả hai lưới, rồi mở lịch sử HV. Thử thêm vai TVV, CX và một lớp thường.
