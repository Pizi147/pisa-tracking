# Bàn giao phần 39e: Admin sửa lớp, HV, tạo lớp trong chi nhánh mình

Nhánh `claude/dot-39e-admin-lop`, tách từ `origin/main` d7b3679. Luật: `plan.md` N496 ⑪, N143, N461. Đặc tả: `../2026-12-26-gop-y-v75/admin-lop-hv.md`.

## Đã làm (5 dòng "mở" của đặc tả)
| Việc | Máy chủ | Trên web |
|---|---|---|
| Tạo lớp (một, nhiều, "+ Mở lớp mới…" trong Chuyển nhiều HV) | `duocTaoLop` ở `createClass`, `taoLopHangLoat`, `/ref/branches?muc=tao-lop` | nút "+ Lớp" hiện với Admin, ô Chi nhánh chỉ có chi nhánh của Admin |
| Sửa số lớp, chương trình, lịch MT mặc định | `duocSuaThongTinLop`, `duocDoiChuongTrinhLop` | Thông tin lớp › Lớp có nút Sửa |
| Sửa lịch lớp Fast Track | `duocSuaLichLop` | Thông tin lớp › Tuần khai giảng có nút Sửa |
| Thêm HV | `duocThemHv` ở xem trước, lưu, hoàn tác lô | "+ Thêm học viên", ⋯ › "+ Học viên" |
| Sửa thông tin cả lớp | `duocSuaCaLop`, kiểm lại từng HV | ⋯ › Sửa thông tin học viên; Target, môn, Tuần bắt đầu khoá |

- Quyền đều là "quyền cũ HOẶC `laAdminCua` chi nhánh đó". Vai `office_admin` không được cấp thêm khoá nào (N143). Không đổi bố cục, không migrate.
- Hướng dẫn Admin (`shared/huongDan/admin.ts`): thẻ Thêm lớp, thêm học viên; thẻ Sửa thông tin, lịch lớp; hai panel Thêm HV và Sửa cả lớp; dòng luật Admin làm / không làm. Bản Anh ở `shared/i18n/en/dot39e.ts`.
- Phép kiểm mới `prDot39e.tests.ts`, tám ca D39e-0 đến D39e-7, qua HTTP thật. Sửa mong đợi theo N496 ⑪ ở `prOv13p`, `prSuaLichLop`.

## Chưa làm, để PR kế
Chủ SP trả lời sau khi check xong (N499 ①, vào main ở #3555): **mở** Target, kỳ cuối khoá, môn học, tuần bắt đầu, ghi chú; kết thúc / mở lại lớp. PR này chưa có phần đó, vẫn chặn. PR kế sửa luôn: D39e-6 và D39e-7 (đang giữ chặn), dòng "Chỉ Head" trong hướng dẫn Admin, nút "+ Học viên" ở lớp đã kết thúc (`classes.ts` `canAddStudents`). Xoá lớp, xoá HV giữ chặn (N143, N499 ①).

## [XM] cho PTA
1. **Tuần bắt đầu còn một đường vòng.** Đổi khai giảng lớp FT kéo Tuần bắt đầu của HV vào đúng tuần đó và chưa có điểm MT1 trở lên (luật có sẵn A7, N351). Admin nay đổi được khai giảng nên đổi được Tuần bắt đầu gián tiếp. Gọi thẳng API ba lần (`PATCH /classes/:id/progress`, hai lần kèm `dao: null`) thì dời được riêng một nhóm HV rồi trả khai giảng về như cũ. Chỉ trong chi nhánh của Admin, nhật ký ghi ở lớp, không ghi từng HV. Thấy khi đọc mã, chưa chạy thử. Chưa chặn vì `dao: null` cũng là đường Hoàn tác của mọi vai. N499 ① đã mở "tuần bắt đầu" cho Admin nên không còn là vượt quyền; chỉ còn việc nhật ký ghi ở lớp.
2. Admin phân công GV ngay lúc tạo lớp: theo N461 (đổi GV được).
3. Form thêm HV có ô Target và Tuần bắt đầu lúc nhập: Admin điền được cho HV mới, PR kế mở cả sửa (N499 ①).
4. Admin hoàn tác được lô HV do chính mình vừa thêm (trong 15 phút, HV chưa có dữ liệu khác), dù không được xoá HV.
5. Lớp đã kết thúc: Admin sửa được số lớp, chương trình (như lịch lớp hiện nay), nhưng không có "+ Học viên" vì chưa mở lại được lớp.
6. Ghi chú lớp: sửa vẫn 403 tới PR kế (N499 ①); `POST /classes` có nhận `note` lúc tạo. Web không gửi ô này.

## Tốc độ
Dữ liệu mẫu, Admin MB, main → nhánh, câu SQL · dòng:
`/hoc-vien-lop?kem=sos-dem` 43 · 2476 → 43 · 2476; hồ sơ lớp FT 27 · 525 → 27 · 525; lớp thường 35 · 180 → 35 · 180; `/ref/branches?muc=tao-lop` 3 · 11 → 3 · 11. Head và Quản trị cũng không đổi. `/classes/:id/sua-ca-lop` với Admin: 403 → 6 · 111, bằng Head.

## Đã xem trên app
Dữ liệu mẫu, tài khoản Admin MB, 1440, sáng và tối, 15 màn mỗi nền: không lỗi console, không request lỗi. Đã bấm lưu thật một luồng: tạo lớp MB FT 771 / 772. Các luồng lưu khác chỉ mở tới form; phần lưu do phép kiểm HTTP giữ.
Ảnh nằm ở máy cloud của phiên, không commit. Không chụp cặp "trước".
Repo không có skill `thiet-ke`, và không có chỗ nào đổi bố cục, nên không chạy Intent, impeccable, unslop; chỉ chạy các bước `kiem-*` của check.

## Rà bảo mật
Một lượt `/security-review` chỉ đọc mã: không thấy đường sang chi nhánh khác, các vai khác không đổi quyền. Một mục mức vừa: [XM] 1.

## Check
`npm run check` một lượt trên commit `e235e3c` (gốc main d7b3679): EXIT 0, `CHECK ĐẠT` (577 s), `TẤT CẢ 9741 KIỂM TRA ĐỀU ĐẠT`, 667 tệp trên 667, mọi bước `kiem-*` và `tsc web` đạt.
Bước `sqld` bỏ qua vì máy cloud không có `sqld` (các ca Hrana chưa chạy).
Trong lúc check, main thêm #3553 (chỉ tài liệu và `thiet-ke/`): đã gộp vào nhánh, không check lại theo sổ tay E2.

## Để bấm thử cuối
- Admin MB: "+ Lớp" một lớp và nhiều lớp, có và không có GV; "+ Mở lớp mới…" từ Chuyển nhiều HV, rồi chuyển HV vào lớp vừa mở.
- Admin MB: Thông tin lớp FT, đổi khai giảng, chọn Dời MT theo / Không dời, bấm Hoàn tác.
- Admin MB: đổi số lớp và chương trình ở lớp đã có HV, đọc câu hỏi hệ quả, Hoàn tác.
- Admin MB: "+ Học viên" dán vùng Excel có dòng lỗi, lưu, Hoàn tác lô.
- Admin MB: Sửa thông tin học viên cả lớp, đổi email và TVV nhiều HV; ô Target, môn, Tuần bắt đầu phải khoá.
- Admin CP mở lớp MB: không có nút nào ở trên. BPXL và GVCN: như trước.
