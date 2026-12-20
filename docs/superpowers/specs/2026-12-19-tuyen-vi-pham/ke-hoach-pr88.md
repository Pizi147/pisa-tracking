# PR-88 · Chuyển lớp: báo trước khi lưu đè, một tin mỗi người, GVCN lớp mới xem hồ sơ (N295 ㉔–㉗, N298 ⑥)

Session code Opus 5.5 · high (phương án B Sonnet 5.5 · high). Nhánh `claude/pr88-chuyen-lop-9b9dd1`, nền `48b991d2a`. Luật: K1–K5, K13 ①, K18, K19, K22. Không migrate. **Chờ PTA duyệt, chưa code.**
Dòng có [đoán] là cách làm tôi chọn, chưa ai chốt.

## 1. Đổi gì ở từng tệp

**㉔ Báo trước khi lưu đè**
- `classes/lenhChuyen.ts`: `MOC_SQL` = các ô của quyết định (lớp đến, hướng, tuần, Target, KCK, ngày thi, lý do, bậc, có / không Bàn giao) ghép thành một chuỗi. [đoán] Không so thẳng `sua_luc`: cột này còn đổi khi GVCN xác nhận / mở lại bàn giao, sẽ báo trùng dù quyết định không đổi.
- `GET /students/:id/chuyen-lop` và roster (`classes.ts:290`) trả thêm `moc`. Panel gửi lại `moc` + `lopNguonId`. `POST /transfer` và `POST /yeu-cau/:id/duyet` so trong cùng giao dịch, trước khi ghi. Không gửi mốc → như nay (phép kiểm và đường khác không vỡ).
- Khác → 409 kèm mốc mới. Ba câu: "{ai} vừa lưu: {HV} → {lớp} · {tuần}" · "{ai} vừa huỷ quyết định của {HV}" · "{HV} đã sang lớp {lớp}" (câu này không có Lưu đè). "Lưu đè" gửi lại với mốc mới, nên người thứ ba vừa sửa thì vẫn báo.
- `ChuyenLopPanel.tsx`, một HV: dải báo trong panel, giữ chữ đang nhập, "Tải lại" · "Lưu đè". Nhiều HV: câu báo + "Lưu đè" ở dòng HV bị trùng; HV khác vẫn lưu.
- Bàn giao: web chỉ gửi `banGiao` khi người dùng đã bấm ô đó; không gửi thì máy chủ giữ như quyết định đang có (luật sẵn có ở `raLenh`).

**㉕ Một lượt, mỗi người một tin**
- Panel nhiều HV tạo một mã `luot`, gửi kèm từng `POST /transfer` (máy chủ kiểm dạng và độ dài). Một HV: không gửi, tin như nay.
- Tệp mới `classes/tinLuotChuyen.ts`, gọi cuối `raLenh` trong giao dịch: gom tin vừa sinh của HV đó (`lenh_doi`, `cl-khong-bg`, `transfer_in`) vào một tin khoá `cl-luot:<người chuyển>:<luot>` cho mỗi người nhận. Tiêu đề "Chuyển lớp · {HV | n HV} · {lớp nguồn}", thân mỗi HV một dòng (giữ "đang có n vi phạm cần xử lý"). Đẩy điện thoại một lần ở HV đầu.
- "Sắp nhận n HV" đã gộp sẵn theo lớp đến, giữ nguyên. Việc của từng HV giữ nguyên.
- Hoàn tác một HV / Huỷ quyết định: bỏ đúng dòng của HV, đếm lại; hết dòng thì gỡ tin. `platform/ghiDao.ts` thêm một loại mục "dòng tin" để nhớ dòng của HV; tin lượt nằm ngoài phần so "còn y như sau" nên Hoàn tác HV ở giữa lượt không bị 409.

**㉖ GVCN lớp đến xem hồ sơ khi quyết định còn chờ**
- `permissions.ts`: `lopDenTamCo`, cùng khuôn `lopCuTamCo`: chỉ `STUDENT_VIEW` + `ATTEMPT_VIEW`, bắt buộc có `studentId`, vai `teacher`, đang là GVCN của lớp đến trong quyết định `cho` của đúng HV đó. Hỏi sau khi quyền thật không cho, nhớ theo request. Huỷ / đổi lớp đến → mất ngay vì đọc thẳng bảng quyết định.
- `khongQuyenTam` / `boLopCu` tắt luôn ngoại lệ này → danh sách, số đếm, đính kèm, báo Case không mở thêm.
- Hồ sơ: dùng lại dải chỉ xem của lớp cũ, nhãn "Sắp vào {lớp} · chỉ xem".
- Chặn chỗ xem mở ra ghi: `mgmttasks.ts:1181` (gắn HV vào việc giao) và `hvCuaToi.ts` dùng `khongQuyenTam`. `dich.ts` 39, 72 (dịch chữ) coi là đọc.

**㉗ Bàn giao thiếu môn**: `banGiao.ts`, `baoGvDich` nhận `chuaBanGiao` đã tính sẵn; tin của GVCN lớp đến thêm "Chưa bàn giao: Writing, Speaking". GVBM như nay. Không chặn xác nhận. Hoàn tác Mở lại gửi lại tin cũng kèm môn thiếu.

**N298 ⑥ Một lớp đến cho cả lượt**: ô `ChonLop` sẵn có đặt trên danh sách (không trong tiêu đề bảng). Chọn → điền mọi HV đang tick; HV đã đổi riêng giữ nguyên. Lớp không hợp → lỗi ở dòng HV đó (nay nằm ở khối "Khi chuyển, web sẽ"). Một HV: không có ô này.

Chữ mới thêm vào từ điển Việt / Anh. Không sửa `BanGiaoPanel`, `CuoiKhoaLop`, `KhungPanel`, `giaoViec.ts` (PR-C đang sửa).

## 2. Đường API đọc hồ sơ phải kiểm (㉖)
GVCN lớp đến: đọc 200 khi quyết định còn chờ, 403 sau khi huỷ / đổi lớp đến. Người đối chứng (GVBM lớp đến, GVCN lớp khác): luôn 403.
- Hồ sơ và lượt làm bài: `students/profile.ts` 534, 743, 1130 · `routes/index.ts` 2354, 2384, 2460, 2470, 2680, 3501, 3771.
- Hành trình, bài trên lớp, lịch sử: `hanhTrinh.ts` 48, 133 · `baiTrenLop.ts` 32 · `lichSuSua.ts` 146 · `platform/lichSu.ts` 149, 167.
- Case, SOS, vi phạm: `cases.ts` 575, 965, 2540, 3543, 5454 · `caseLop.ts` 140 · `hocVienSos.ts` 212 · `yThuc/access.ts` 65–73.
- Khác: `tongKet.ts` 87, 167 · `tuanDay.ts` 108 · `regular.ts` 1471 · `timNguoi.ts` 109.
- Ghi phải 403: sửa hồ sơ, điểm, Case, trạng thái HV, gia hạn sau thi (`thiThat.ts` 355), chuyển lớp, gắn HV vào việc. Roster và số đếm lớp nguồn: không thêm HV nào.

## 3. Phép kiểm (`server/src/tests/prN295.tests.ts`, hỏng trước, đạt sau)
| Ý | Phép kiểm |
|---|---|
| ㉔ | A mở, B lưu, A lưu → 409 nêu tên B, dữ liệu của B còn nguyên · Lưu đè được · C sửa xen giữa → lại 409 · B huỷ → 409 · HV đã sang lớp → 409 không Lưu đè · chỉ xác nhận bàn giao → không báo · không gửi mốc → như cũ · B tắt Bàn giao, A lưu đè không đụng ô → vẫn tắt |
| ㉕ | 3 HV, mỗi người nhận 1 tin, đúng số và tên (tuần sau + Ngay hôm nay) · Hoàn tác HV ở giữa → còn 2 · Hoàn tác cả lượt → 0 tin, so cả DB trước / sau · Huỷ một quyết định → đếm lại · một HV → tin như cũ |
| ㉖ | Mọi đường ở mục 2 theo 4 trạng thái: chờ · huỷ · đổi lớp đến · đã chuyển; các đường ghi → 403 |
| ㉗ | Thiếu 2 môn → tin GVCN nêu đúng 2 môn, GVBM không · đủ môn → chữ cũ · Hoàn tác Mở lại → vẫn nêu |
| ⑥ | Hàm điền chung: HV đã đổi riêng giữ nguyên, HV bỏ tick không điền; lớp không hợp → lỗi đúng dòng |
Sửa theo: `prN291.tests.ts:80` (đang soi chữ `banGiao: taoBanGiao`). Chạy lại `prN286`, `prCl`, `prS4f`, `prRa50`, `prYt4`, `lenLop`. Thử Hoàn tác trên bản chép `mig.sqlite`. `/security-review` cho ㉖. Bảng K19 ghi ở mô tả PR.

## 4. Bấm thử mức ① (bản chép, tài khoản thử; 1440 + 1280, nền tối), rồi agent `nguoi-dung-bam-thu`
| Vai | Bấm gì |
|---|---|
| Head + Admin chi nhánh (hai cửa sổ) | Cùng sửa một HV: Tải lại, Lưu đè; một bên huỷ; một bên "Ngay hôm nay" |
| Head | Nhiều HV: chọn lớp chung, đổi riêng 1 HV, lớp không hợp, 1 HV bị trùng; Hoàn tác một HV và cả lượt |
| GVCN lớp đến | Chuông → hồ sơ HV chỉ đọc; Head huỷ → mất quyền; không thấy HV khác của lớp nguồn |
| GVCN lớp nguồn | Xác nhận bàn giao khi thiếu môn; nhận một tin cả lượt |
| GVBM lớp đến, TVV, BPXL, QT | Chuông đúng số; hồ sơ như cũ; panel một HV như cũ |

## 5. Tốc độ + compute
- `POST /transfer`: so mốc 0 câu thêm (dòng quyết định đã đọc sẵn), chỉ đọc thêm khi trùng; gom tin khoảng 2–4 câu mỗi HV, chỉ khi có `luot`. Trần hiện tại 69 / 65 / 56 câu; đo trước / sau, đổi trần thì ghi lý do ở `tocDoDuong.ts`.
- Hồ sơ HV: tối đa 1 câu, chỉ khi quyền thật không cho và người xem có vai GV. Roster: 0 câu thêm. `/my-work`, Công việc: không đổi.
- Chọn lớp chung: mỗi HV một lời gọi xem trước như nay (≤ 50), gửi lần lượt theo nhóm nhỏ để không bắn 50 lời gọi cùng lúc.

## 6. Cần PTA chốt
1. So nội dung quyết định thay cho `sua_luc` (lý do ở ㉔). Đề xuất: đồng ý.
2. Đường Duyệt đề xuất dùng cùng panel, cũng báo trùng. Đề xuất: làm luôn.
3. Một người vừa là GVCN lớp nguồn vừa nhận loại tin khác trong lượt → vẫn một tin, mỗi HV một dòng. Tin "Sắp nhận" của lớp đến vẫn là tin riêng. Đề xuất: giữ vậy.
4. GVCN lớp đến thấy cả thông tin liên hệ PH như GVCN lớp cũ đang thấy. Đề xuất: giữ như lớp cũ.
