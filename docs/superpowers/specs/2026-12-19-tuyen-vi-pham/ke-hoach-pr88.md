# PR-88 · Chuyển lớp: báo trước khi lưu đè, một tin mỗi người, GVCN lớp mới xem hồ sơ (N295 ㉔–㉗, N298 ⑥)

Đợt 1 = PR-C + PR-F + PR-88 (N299). Session code Opus 5.5 · high (phương án B Sonnet 5.5 · high), nhánh `claude/pr88-chuyen-lop-9b9dd1`, nền `48b991d2a`. Không migrate. **Đã code theo bốn đề xuất PTA duyệt 20/12; khác kế hoạch ở mục 5.**
Xong: phép kiểm máy, `/security-review` phần quyền, mở màn một lần, 3–4 ảnh 1440, commit, nhắn PTA. Không bấm thử riêng, không check đầy đủ, không mở PR: session PR-C gộp.
Trùng tệp với nhánh PR-C (đã so commit): chỉ `server/src/tests/run.ts` (thêm một dòng) và thư mục từ điển `shared/i18n/en` → chữ mới để tệp riêng `n295.ts`. PR-F chưa sửa tệp nào để so. Không sửa `BanGiaoPanel`, `CuoiKhoaLop`, `KhungPanel`, `giaoViec.ts`.

## 1. Đổi gì
**㉔ Lưu đè**
- `lenhChuyen.ts`: `moc` = các ô của quyết định (lớp đến, hướng, tuần, Target, KCK, ngày thi, lý do, bậc, có / không Bàn giao) ghép thành một chuỗi. `GET /students/:id/chuyen-lop` và roster trả thêm `moc`; `POST /transfer` và `/yeu-cau/:id/duyet` nhận lại `moc` + `lopNguonId`, so trong cùng giao dịch trước khi ghi. Không gửi → như nay.
- Khác → 409 kèm mốc mới: "{ai} vừa lưu: {HV} → {lớp} · {tuần}" · "{ai} vừa huỷ quyết định của {HV}" · "{HV} đã sang lớp {lớp}" (không có Lưu đè). Lưu đè gửi lại với mốc mới, nên người thứ ba vừa sửa vẫn bị báo.
- `ChuyenLopPanel.tsx`: một HV = dải báo, giữ chữ đang nhập, "Tải lại" · "Lưu đè"; nhiều HV = báo ở dòng HV trùng, HV khác vẫn lưu. Chỉ gửi `banGiao` khi người dùng đã bấm ô đó.

**㉕ Một lượt, mỗi người một tin**
- Panel nhiều HV gửi kèm mã `luot`. Tệp mới `tinLuotChuyen.ts`, gọi cuối `raLenh` trong giao dịch: gom `lenh_doi`, `cl-khong-bg`, `transfer_in` của HV vào tin `cl-luot:<người chuyển>:<luot>` của mỗi người nhận; tiêu đề "{HV | n HV}", thân mỗi HV một dòng; đẩy điện thoại một lần. "Sắp nhận n HV", việc từng HV và chuyển một HV giữ như nay.
- Hoàn tác một HV / Huỷ quyết định: bỏ đúng dòng, đếm lại, hết dòng thì gỡ tin. `ghiDao.ts` thêm mục "dòng tin", không tính vào phần so "còn y như sau" → Hoàn tác HV ở giữa lượt không bị 409.

**㉖ GVCN lớp đến chỉ đọc hồ sơ**
- `permissions.ts`: `lopDenTamCo` theo khuôn `lopCuTamCo`: chỉ `STUDENT_VIEW` + `ATTEMPT_VIEW`, có `studentId`, vai `teacher`, đang là GVCN lớp đến của quyết định `cho` của đúng HV. Đọc thẳng bảng quyết định nên huỷ / đổi lớp đến là mất ngay. `khongQuyenTam` / `boLopCu` tắt luôn → danh sách, số đếm, đính kèm, báo Case không mở thêm.
- `mgmttasks.ts:1181` (gắn HV vào việc giao), `hvCuaToi.ts` dùng `khongQuyenTam`. Hồ sơ dùng lại dải chỉ xem, nhãn "Sắp vào {lớp} · chỉ xem".

**㉗** `banGiao.ts`: tin của GVCN lớp đến thêm "Chưa bàn giao: Writing, Speaking"; GVBM như nay; Hoàn tác Mở lại gửi lại cũng kèm. Không chặn xác nhận.
**N298 ⑥** Ô `ChonLop` sẵn có, đặt trên danh sách: điền mọi HV đang tick, trừ HV đã đổi riêng; lớp không hợp → lỗi ở dòng HV. Một HV không có ô này.

## 2. Đường đọc hồ sơ phải kiểm (㉖)
`profile.ts` 534, 743, 1130 · `routes/index.ts` 2354, 2384, 2460, 2470, 2680, 3501, 3771 · `hanhTrinh.ts` 48, 133 · `baiTrenLop.ts` 32 · `lichSuSua.ts` 146 · `lichSu.ts` 149, 167 · `cases.ts` 575, 965, 2540, 3543, 5454 · `caseLop.ts` 140 · `hocVienSos.ts` 212 · `yThuc/access.ts` 65–73 · `tongKet.ts` 87, 167 · `tuanDay.ts` 108 · `regular.ts` 1471 · `timNguoi.ts` 109.

## 3. Phép kiểm máy (`prN295.tests.ts`, hỏng trước, đạt sau)
- ㉔ B lưu trước → A nhận 409 nêu tên B, dữ liệu B còn nguyên; Lưu đè được; C xen giữa → lại 409; B huỷ; HV đã sang lớp; chỉ xác nhận bàn giao → không báo; không gửi mốc → như cũ; B tắt Bàn giao → vẫn tắt.
- ㉕ 3 HV → mỗi người 1 tin đúng số, đúng tên (tuần sau + Ngay hôm nay); Hoàn tác HV giữa → còn 2; Hoàn tác cả lượt → so cả DB trước / sau; Huỷ một quyết định → đếm lại.
- ㉖ Mọi đường mục 2 × (chờ · huỷ · đổi lớp đến · đã chuyển) cho GVCN lớp đến; GVBM lớp đến và GVCN lớp khác luôn 403; đường ghi (hồ sơ, điểm, Case, trạng thái, gia hạn sau thi, chuyển lớp, gắn HV vào việc) 403; roster lớp nguồn không thêm HV.
- ㉗ Thiếu 2 môn → nêu đúng 2 môn; đủ → chữ cũ; Hoàn tác Mở lại. ⑥ HV đổi riêng / bỏ tick giữ nguyên.
- Sửa `prN291.tests.ts:80`; chạy lại `prN286`, `prCl`, `prS4f`, `prRa50`, `prYt4`, `lenLop`. Hoàn tác thử trên bản chép `mig.sqlite`.

## 4. Tình huống cho lượt bấm cuối đợt
1. Hai Head mở cùng một HV, người sau lưu: báo ai đổi gì → Tải lại, rồi Lưu đè. 2. Nhiều HV: chọn lớp chung, đổi riêng một HV, một HV bị trùng. 3. Hoàn tác một HV, rồi cả lượt: chuông người nhận đúng số.
4. GVCN lớp đến mở hồ sơ từ chuông, chỉ đọc; Head huỷ → mất quyền. 5. GVCN lớp nguồn xác nhận bàn giao khi thiếu môn: tin GVCN lớp đến nêu môn thiếu.

**Tốc độ + compute:** `/transfer` so mốc 0 câu thêm, gom tin ước 2–4 câu / HV chỉ khi có `luot` (trần nay 69 / 65 / 56, đo trước / sau); hồ sơ ≤ 1 câu khi quyền thật không cho; roster, `/my-work` 0 câu; chọn lớp chung xem trước theo nhóm nhỏ (≤ 50 HV).
**Cần PTA chốt** (đề xuất đều là "có"): ① so nội dung quyết định thay `sua_luc` (cột này còn đổi khi xác nhận bàn giao) · ② Duyệt đề xuất cũng báo trùng · ③ "Sắp nhận" vẫn là tin riêng · ④ GVCN lớp đến thấy liên hệ PH như GVCN lớp cũ đang thấy.

## 5. Làm khác kế hoạch, lỗi gặp khi làm
- ㉕ Dòng từng HV nằm ngay trong thân tin (JSON, như tin vắng), không thêm mục vào `ghiDao.ts`; kết quả như kế hoạch.
- Sửa lỗi có từ trước PR-88: Hoàn tác "Ngay hôm nay" của HV chưa có quyết định xoá luôn việc chính Chuyển lớp của HV khác cùng lớp nguồn (`hoanTacChuyenNgay.ts`). Kèm theo: duyệt đề xuất "Ngay hôm nay" rồi việc chính của HV khác đổi thì vẫn Huỷ quyết định được (`yeuCau.ts`).
- "Ngay hôm nay" nhiều HV: Hoàn tác phải từ HV lưu sau cùng (các HV chung một việc chính); panel đã làm đúng thứ tự.
- Gắn HV / Case vào việc giao: tắt cả quyền xem tạm của GVCN lớp đến lẫn GV lớp cũ. Bình luận ở việc / Case của HV: GVCN lớp đến viết được như GV lớp cũ.
- Để lại PR-87: Hoàn tác "từ tuần sau" còn chuông Trao đổi với PH của TVV (như trước PR-88).
- Trần câu SQL xoá HV 104 → 105 (gỡ tên HV khỏi tin lượt); các trần khác giữ nguyên.
