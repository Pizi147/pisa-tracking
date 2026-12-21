# Prompt PR-81: TVV được chuyển lớp (N286)

**Model:** Opus 5.5 · effort high. **Phương án B:** Sonnet 5.5 · high. Máy Phong, worktree riêng. Báo về session "PTA Plan".

---

Bạn làm **PR-81** của PISA Tracking. Trả lời tiếng Việt đơn giản. Đầu phiên nói rõ model đang chạy. Skill: `karpathy-guidelines`, `ponytail` (full; `/ponytail lite` phần giao diện) (K17). Không tự mở session con.

## Đọc trước
1. `CLAUDE.md` (K1–K30), nhất là K5, K11, K13, K18, K19, K22, K23.
2. Ở THƯ MỤC CHÍNH `D:\Github\Pisa-tracking` (main chưa có các luật này): `grep -n "^| N286 \|^| N143 \|^| N73 \|^| N75 \|^| N63 \|^| N224 \|^| N261 " plan.md`.
3. Code: `server/src/classes/quyenChuyenLop.ts` (cả tệp, 30 dòng) · `server/src/permissions.ts` `laAdminCua` (868), `grantCovers` (597), `laTvvCuaEm` (1107), `VAI_PHIA_TVV` (1173) · `server/src/classes/lenhChuyen.ts` 52, 91, 374–376, 384, 426, 465, 518 · `server/src/students/hangLoat.ts` 46–75 · `web/src/modules/classes/TabHocVienLop.tsx` 75–137.
4. Phép kiểm mẫu: `server/src/tests/prAdminChuyenLop.tests.ts` (ADCL-1…11, PR N143 làm y hệt cho Admin).

## Chủ SP 19/12 (nguyên văn)
"TVV cũng được chuyển lớp nhée"

## Hiện trạng (PTA đọc code main f052b17ef)
- Mọi đường ra / sửa / huỷ / xem trước / Hoàn tác "Ngay hôm nay" đi qua MỘT hàm `duocChuyenLop` = `class.edit` ở lớp nguồn hoặc Admin chi nhánh. TVV thường: 403, không có nút.
- **Chỗ KHÔNG đi qua hàm đó:** hàng loạt `huy-lenh` / `khoi-phuc-lenh` (`hangLoat.ts:55`, đòi `cycle.edit` hoặc Admin). Hai việc này dùng cho cả Hoàn tác sau khi chuyển MỘT HV (`ChuyenLopPanel.tsx` 110, 260; `CuoiKhoaLop.tsx` 397, 402). Chỉ sửa `duocChuyenLop` thì TVV chuyển được nhưng bấm Hoàn tác báo "Ngoài phạm vi của bạn".
- **Nghi, chưa kiểm:** CX / Lead TVV chuyển lớp được (N52) mà không có `cycle.edit` thì Hoàn tác có thể đang hỏng sẵn. Viết phép kiểm trước, đúng là lỗi thì sửa chung một chỗ.

## Cần làm
1. **Quyền, sửa ở gốc:** thêm TVV (vai `consultant` đang hiệu lực, chi nhánh được gán phủ chi nhánh LỚP NGUỒN) vào `duocChuyenLop`. Viết hàm hẹp cạnh `laAdminCua`. KHÔNG nhét TVV vào `laAdminCua` (hàm đó còn mở Kết quả thi thật, Bước tiếp, môn đăng ký, cờ lớp…). KHÔNG cấp `class.edit` / `cycle.edit`, không migrate bảng quyền.
2. **Huỷ / khôi phục quyết định:** `huy-lenh`, `khoi-phuc-lenh` ở `hangLoat.ts` dùng cùng luật chuyển lớp, kiểm ở lớp nguồn của quyết định. Các việc hàng loạt khác không đổi. Không thêm câu SQL mỗi HV (lệnh đã đọc theo lô ở `docEm`).
3. **Câu chặn:** `chanChuyenLop` kể thêm TVV trong danh sách vai (tham số `them` của `vaiDuocPhep`). Phép kiểm `prTraLai.tests.ts:584` so nguyên câu → sửa theo.
4. **Nút trên web** (theo cờ máy chủ `coTheChuyenLop`, không suy từ vai ở web):
   - Hồ sơ HV ⋯ và ⋯ ở dòng HV (hồ sơ lớp, Học viên & Lớp): có "Chuyển lớp…"; không hiện cùng "Đề xuất chuyển lớp…".
   - Lớp FT: "Chọn nhiều" có "Chuyển lớp…". "Huỷ chuyển lớp" theo cờ chuyển lớp, không theo cờ Tạm dừng.
   - Cờ Tạm dừng của lớp (`coTheTamDung`) không đổi: TVV vẫn làm Tạm dừng / Kết thúc ở hồ sơ như nay.
5. **Hướng dẫn "?"** `shared/huongDan/tvv.ts`: dòng 275 "Chuyển lớp, duyệt yêu cầu — việc của Head" và dòng ~416 "chuyển lớp là việc của Head" nay sai → sửa; thêm mục ngắn cách chuyển lớp theo mẫu mục có sẵn. Soát câu tương tự ở `cx.ts`, `gv.ts`, bản tiếng Anh. PR-75 cũng sửa `tvv.ts` ở dòng khác → gộp main trước check.
6. **Phép kiểm cũ đang khẳng định TVV 403** → đổi theo luật mới, không xoá phần vai khác: `prOv13p.tests.ts` OV13p-4, `prOv8b.tests.ts` OV8b-10 (dòng 'Chuyển lớp'). `grep` thêm nếu còn.

## Giữ nguyên (TVV KHÔNG được)
Chốt lộ trình Cuối khoá / Xét lại / Chuyển tiếp cả lớp (`coTheChotLoTrinh`, `POST /classes/:id/transition`) · sửa lớp · quyền Head ở bàn giao (`coTheRaLenh`) · huỷ / sửa quyết định Cuối khoá do Head chốt (`khoaLenhNguoiKhac`) · HV ở lớp chi nhánh khác · Xoá HV · Lưu trữ. Việc sinh kèm (Báo PH · Chuyển lớp, Nhận thông tin BPXL, bàn giao — N73) không đổi: TVV tự ra quyết định thì việc Báo PH vẫn sinh, TVV không nhận chuông về việc chính mình làm.

## Phạm vi (PTA tự chốt, ghi ở N286)
Mọi HV đang học lớp thuộc chi nhánh TVV được gán, không chỉ HV TVV phụ trách; lớp đích chi nhánh khác được. Chủ SP muốn hẹp hơn thì PTA báo; đừng tự thu hẹp hay mở thêm.

## Kiểm
- **K22:** chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad, chạy trên bản chép, `VAO_NHANH=1`; bản gốc chỉ đọc; không DB thật.
- Phép kiểm mới `prN286.tests.ts` (fail trước / pass sau):
  - TVV chi nhánh lớp nguồn: xem trước, ra, sửa, huỷ, khôi phục một HV; nhiều HV lớp FT; lớp đích chi nhánh khác; "Ngay hôm nay" → Hoàn tác.
  - TVV chi nhánh khác: 403 ở từng đường trên (gọi thật qua HTTP). TVV hết hiệu lực vai: 403.
  - TVV với quyết định Cuối khoá Head chốt: không sửa / huỷ / khôi phục. `POST /classes/:id/transition`, Chốt lộ trình, Xét lại: 403.
  - Không lan quyền: cờ Kết quả thi thật, Bước tiếp, Tạm dừng của lớp, Xoá, Lưu trữ của TVV trước = sau.
  - CX / Lead TVV: huỷ và Hoàn tác quyết định mình ra được. GV, BPXL: vẫn 403.
  - Việc Báo PH + Nhận thông tin sinh đúng một lần; huỷ thì đóng theo N73.
  - `prAdminChuyenLop`, `prRa27Quyen` còn xanh.
- **K13 mức ① ĐỦ:** tự bấm TVV, Lead TVV, CX, Admin, Head, GVCN, GV bộ môn, BPXL, QT ở hồ sơ HV, ⋯ dòng, Chọn nhiều lớp FT, panel Chuyển lớp, việc Báo PH sinh ra; rồi skill `nguoi-dung-bam-thu` (agent Opus) TRƯỚC check. Ảnh CẢ MÀN 1440 + 1280 ở scratchpad (K14).
- **`/security-review`** trên diff trước khi mở PR; dán kết quả vào mô tả.
- **K18 Tốc độ + compute:** quyền tính từ vai đã nạp sẵn, 0 câu thêm mỗi HV / mỗi lớp. Ghi số câu `/hoc-vien-lop` và danh sách lớp của TVV trước / sau.
- `npm run check` đầy đủ sau khi gộp origin/main; đạt = EXIT 0 + mọi bước kiem-* (K20). Timeout mỗi bước ≤ 5 phút, quá 10 phút dừng + báo. Ban ngày một check một lúc: xin lượt PTA Plan trước khi chạy.

## Song song
PR-75 đụng `shared/huongDan/tvv.ts`, `routes/index.ts` (đoạn báo PH); PR-77 đụng `tests/run.ts`, `tocDoDuong.ts`. Phần còn lại không trùng. PR này không cần sửa `routes/index.ts`.

## PR
Worktree `.claude/worktrees/<tên>` (K23), chỉ `git add <tệp>`, soi `--numstat`. Tiêu đề "PR-81 · TVV được chuyển lớp (N286)". Mô tả: model thật · bảng K19 `mã câu | trả lời | phép kiểm` (`docs/pta/cau-hoi-logic.md` nhóm F, G) · bảng vai × thao tác TRƯỚC → SAU · "Tốc độ + compute" · không migrate · EXIT check · `/security-review` · `ponytail:` + `/ponytail-review` · [XM] nếu có · Cần thiết / Nâng cấp / Ngoài luồng từ agent. KHÔNG merge, không deploy, không chạm DB thật, không đọc .env, không ghi tên thật HV. Tệp tạm ở scratchpad.

Xong: nhắn session "PTA Plan" một dòng: link PR + đường thư mục ảnh.
