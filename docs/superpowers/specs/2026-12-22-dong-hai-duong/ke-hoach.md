# Kế hoạch · Đóng chi nhánh Hải Dương (N330)

> **Cho session code:** làm theo skill `superpowers:executing-plans`, đánh dấu ô `- [ ]`. Một nhánh, một check, một PR. Không giao diện, không cần mockup.

**Mục tiêu:** một lệnh chạy trên bản chép dữ liệu lúc deploy: cất toàn bộ dữ liệu Hải Dương ra tệp lưu trữ, kiểm tệp đọc được, rồi xoá sạch khỏi bản sẽ lên web.

**Lời chủ SP 22/12 (nguyên văn):** "đóng hết lại tất cả mọi thứ về hải dương nhé, không còn chi nhánh này nữa, xóa hết mọi thứ đi để vào lưu trữ ở một chỗ nào đấy, nhưng đừng để trên web"

**Cách làm:** cách deploy hiện nay (`DEPLOY_2026-10.md` 15 dòng đầu) đã đi qua một tệp chép `mig.sqlite` rồi mới nạp lên database mới. Lệnh chạy ở đúng bước đó, sau `npm run migrate`. Database đang chạy không bị đụng, bản sao lưu nguyên vẹn vẫn còn: đường lùi có sẵn.

**Model:** Opus 5.5 · high. Phương án B: Sonnet 5.5 · high. Skill: `karpathy-guidelines`, `ponytail` full, `/code-review high` (xoá dữ liệu).

**Nguồn:** `plan.md` N330 · `server/src/ops/saoLuu.ts`, `themChiNhanh.ts` (mẫu lệnh) · `server/src/students/xoaHocVien.ts` · `server/src/platform/xoaTaiKhoan.ts`.

## Ràng buộc
- Lệnh **từ chối** database từ xa (`laDbTuXa`) và từ chối khi có biến `TURSO_DATABASE_URL`. Chỉ chạy trên tệp `PISA_DB`.
- Không gõ `--lam` thì chỉ xem trước, không ghi gì.
- Lưu trữ phải ghi xong và mở lại kiểm đủ số dòng thì mới được xoá. Xoá nằm trong MỘT giao dịch: sai một câu thì trả lại hết.
- Không in tên HV ra màn hình lệnh, trừ danh sách HV còn đang học ở phần xem trước (chủ SP cần xem). Không đưa tên thật vào kho, vào phép kiểm, vào mô tả PR.
- Thử trên bản chép ở scratchpad của session (K22); bản gốc `D:\Github\pisa-mig\mig.sqlite` chỉ đọc. Không chạm Turso.

## Số đo trên bản chép 18/12 (dùng để đối chiếu)
| Thứ | Số |
|---|---|
| Lớp | 3 |
| HV (đều đang học, không ai có lớp ở chi nhánh khác) | 9 |
| Lượt Test | 36 (14 xong, 22 chưa thi) |
| Case | 16 (9 còn mở) |
| Dòng sổ nghĩa vụ (Phân tích) `nghia_vu.chi_nhanh` | 217 |
| Dòng vai ở Hải Dương | 45 (11 đang dùng) của 17 người |
| Người đang có vai ở Hải Dương mà còn vai nơi khác | 7 |
| Người chỉ còn vai ở Hải Dương | 2 |
| `reporting_units` | 1 |
Dữ liệu lúc deploy sẽ khác: lệnh tự đếm lại, không ghi cứng số.

## Việc 1 · Lệnh xem trước
- Tệp mới `server/src/ops/dongChiNhanh.ts` (lõi, xuất `xemDongChiNhanh(conn, ma)` và `dongChiNhanh(conn, ma, thuMuc)`), `server/src/ops/runDongChiNhanh.ts` (dòng lệnh, theo mẫu `themChiNhanh.ts`), `package.json` thêm `dong-chi-nhanh`.
- [ ] Phép kiểm trước `server/src/tests/prDongChiNhanh.tests.ts`: dựng hai chi nhánh giả có lớp, HV, Test, Case, vi phạm, việc, chuông, nhật ký, một GV dạy cả hai, một GV chỉ dạy chi nhánh bị đóng.
- [ ] `npm run dong-chi-nhanh -- HD` in: số lớp, HV theo trạng thái, Test, Case mở, việc mở, số người giữ tài khoản, số người sẽ khoá, tổng dòng từng bảng sẽ đi. Kèm danh sách HV sẽ xoá (mã, tên, lớp), in ra màn hình để đối chiếu; không HV nào chuyển chi nhánh (chủ SP 22/12).
- [ ] HV Hải Dương có ghi danh ở lớp chi nhánh khác, hoặc HV chi nhánh khác từng học lớp Hải Dương: in rõ và **dừng ở `--lam`**. Không đoán hộ. **Commit.**

## Việc 2 · Lưu trữ
- [ ] `--lam` cần biến `LUU_TRU_DIR`. Tạo thư mục `hai-duong-<năm-tháng-ngày>` trong đó; đã có thì từ chối, không ghi đè.
- [ ] `pisa-truoc-khi-dong-HD.sqlite`: bản đầy đủ trước khi xoá, dùng `saoLuuRaFile`. Đây là bản khôi phục được.
- [ ] `HD-du-lieu.xlsx` (thư viện `xlsx` đã có): mỗi bảng có dòng bị xoá là một trang, đủ cột, để người mở đọc không cần kỹ thuật. Trang đầu "Tóm tắt": HV, lớp, lộ trình, Target, điểm từng lượt.
- [ ] Bảng đính kèm: ghi danh sách đường dẫn tệp của HV Hải Dương vào trang "Tệp"; tệp trong kho do `sao-luu` tải về, không xoá kho tệp trong lệnh này.
- [ ] Mở lại hai tệp, so số dòng từng bảng với số vừa đếm; lệch thì dừng, chưa xoá gì. **Commit.**

## Việc 3 · Xoá khỏi bản sẽ lên web
Một giao dịch, thứ tự con trước cha:
- [ ] HV: chạy `CAU_XOA_HOC_VIEN` cho từng HV, không qua thùng rác (thùng rác hiện trên web 30 ngày, trái ý chủ SP). Trước đó đóng việc tay chỉ gắn HV này bằng cách xoá hẳn việc.
- [ ] Lớp: mọi bảng trỏ tới lớp, kể cả bảng không có khoá ngoại (`lop_xep_lich`, `case_followup_buoi.lop_id`, `bao_cao_ph_*`, khung việc của lớp như trong `xoaLop`). Dựng danh sách từ PRAGMA + quét cột tên `class_id`, `lop_id`, `lop`, `lop_nguon_id`, `lop_dich_id`.
- [ ] Theo chi nhánh: `nghia_vu`, `tasks`, `task_groups`, `viec_khoa`, `viec_nhan_tin`, `thung_rac`, `yeu_cau_duyet`, `user_permissions`, `user_roles`, `reporting_units` và hai bảng con của nó. `tutors.noi_day_branch_id` đặt trống.
- [ ] Chuông và nhật ký có `entity_type` + `entity_id` trỏ tới HV, lớp, Case, Test, việc vừa xoá, và tới chính chi nhánh.
- [ ] Người: còn vai đang dùng ở chi nhánh khác thì chỉ mất vai Hải Dương. Không còn vai nào thì khoá như Xoá mềm của `xoaTaiKhoan.ts` (khôi phục ở Tài khoản › Đã xoá), gọi lại đúng phần lõi, không chép câu SQL. Hồ sơ GV (`user_skills`…) giữ. Tài khoản Quản trị hệ thống không bao giờ bị khoá.
- [ ] Cột JSON còn chứa mã `HD` hoặc id chi nhánh (`users.requested_branches`, cấu hình): gỡ.
- [ ] Cuối cùng xoá dòng `branches`.
- [ ] Trước khi chốt giao dịch: `PRAGMA foreign_key_check` rỗng; số dòng của mọi chi nhánh khác ở HV, lớp, Test, Case, việc, nghĩa vụ **bằng đúng** trước khi xoá; không bảng nào còn cột chi nhánh = id vừa xoá. Sai một điều thì trả lại hết. **Commit.**

## Việc 4 · Thử trên bản chép thật (K22)
- [ ] Chép `mig.sqlite` ra scratchpad, chạy `migrate`, rồi xem trước, rồi `--lam` với `LUU_TRU_DIR` ở scratchpad. Ghi số trước | sau vào mô tả PR (chỉ số, không tên).
- [ ] Chạy máy chủ trên bản đã xoá, mở một lần bằng Quản trị: Tổng quan, Công việc, HV & Lớp, Test, Phân tích (mọi tab), Quản trị › Chi nhánh, Tài khoản, Nhật ký, Đã xoá. Không còn chữ "Hải Dương" hay "HD FT", không trang nào lỗi.
- [ ] Mở bằng một GV từng dạy cả Hải Dương lẫn chi nhánh khác: vào được, chỉ còn lớp chi nhánh kia.
- [ ] Chạy `--lam` lần hai: báo "không có chi nhánh HD", không lỗi.
- [ ] Xoá bản thử trong scratchpad khi xong (có tên thật).

## Việc 5 · Tài liệu
- [ ] `TRIEN_KHAI.md`: bỏ Hải Dương khỏi danh sách chi nhánh, thêm mục "Đóng một chi nhánh". `DEPLOY_2026-10.md`: thêm bước chạy lệnh sau `migrate` lần hai, trước `khoi-phuc`.
- [ ] `initBanChinh` không ghi cứng Hải Dương: không đổi.
- **Không làm:** đổi tên Hải Dương trong dữ liệu giả của phép kiểm (`server/src/seed`, `server/src/tests`, `DEMO.md`). Không lên web thật, đổi thì hàng trăm phép kiểm phải sửa theo.

## Tốc độ + compute (K18)
Không đường API nào đổi. Lệnh chạy một lần trên tệp ở máy.

## Câu hỏi logic (K19)
| Câu | Mong đợi | Kiểm |
|---|---|---|
| Lỡ chạy khi đang trỏ database thật | từ chối ngay, chưa đọc gì | prDongChiNhanh |
| Ổ lưu trữ đầy, tệp Excel ghi dở | dừng, chưa xoá dòng nào | prDongChiNhanh |
| GV dạy hai chi nhánh | giữ tài khoản, giữ lớp kia, mất vai Hải Dương | prDongChiNhanh |
| GV chỉ dạy Hải Dương | bị khoá, khôi phục được | prDongChiNhanh |
| Việc gắn HV Hải Dương và HV chi nhánh khác | việc còn, chỉ gỡ HV Hải Dương | prDongChiNhanh |
| Phân tích của chi nhánh khác | số không đổi | prDongChiNhanh + Việc 4 |

## Khi deploy (PTA làm cùng chủ SP, không phải session)
1. Không chuyển HV nào: chủ SP 22/12 đã quyết "9 HV HD xóa hết đi nhé không giữ lại gì cả không chuyển đi đâu cả". Nêu lại số lớp, số HV, số tài khoản sẽ khoá để chủ SP xác nhận một lần rồi mới xoá thật.
2. Sao lưu → chép → migrate hai lần → `dong-chi-nhanh -- HD` (xem trước), gửi số cho chủ SP.
3. Chủ SP đồng ý → `--lam`, `LUU_TRU_DIR = H:\My Drive\PISA TRACKING\luu-tru`.
4. Nạp lên database mới như thường. Database cũ giữ khoảng một tuần rồi mới xoá.

## Xong khi
- [ ] `/code-review high`, `/ponytail-review`. Gộp origin/main, `npm run check` đầy đủ: EXIT 0 và qua mọi bước kiem-*.
- [ ] Mở PR, báo PTA. Không merge, không deploy.
