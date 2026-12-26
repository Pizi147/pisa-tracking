# Đợt 52 · Lỗi nhỏ gom lại (rà 26/12)

Một phiên, một PR: nhánh `claude/dot-52-loi-nho`, cắt từ `origin/main`. Opus 5.6 · high (B: Sonnet 5.6 · xhigh). Không migrate, không đổi luật, không màn mới. Mỗi việc một commit, phép kiểm đỏ trước. Số dòng là của main `53094ac9e`, tìm theo tên hàm.

| # | Người dùng thấy | Chỗ | Sửa |
|---|---|---|---|
| 1 | Admin gõ "6.5 KCK" lúc thêm HV thì HV có dấu KCK, dù Admin không được đặt KCK | `classes/intake.ts:345-358, 729`; đường sửa đã chặn bằng `duocDoiKck` (`fasttrack/cycles.ts:656`) | Thêm HV cũng hỏi `duocDoiKck`. Người không có quyền gõ KCK: ô báo "Head hoặc TVV đặt KCK", không thêm dòng đó; các dòng khác vẫn thêm. Kiểm cả Dán Excel, + Học viên, Lộ trình mới |
| 2 | Đổi Target hoặc Môn của một HV chỉ báo "Đã lưu", không Hoàn tác (K5); hướng dẫn của Head lại ghi có | `students/StudentManagePanel.tsx:355-388`, `shared/huongDan/ql.ts:672` | Có Hoàn tác như khi sửa cả lớp, dùng đường sẵn có. Hoàn tác Target trả đúng kỳ vọng, KCK, lịch sử; đã có người sửa sau đó thì 409. Đề xuất Target gửi Head: Hoàn tác là rút đề xuất |
| 3 | Hoàn tác phân công GV, đổi mốc, huỷ lịch đổi GV ở lớp đã kết thúc: không hỏi "Mở lại lớp" như lúc lưu | `classes/phanCongGv.ts` `doiMocCho`, `huyCho`, `hoanTacLuu` (khoảng 650 đến 800); lúc lưu hỏi ở dòng 182-184 | Cùng câu hỏi, cùng cách mở lại |
| 4 | Bản tiếng Anh còn câu tiếng Việt: vài câu lỗi Ý thức; "Chốt lộ trình" có hai tên Anh | `yThuc/access.ts:155`, `yThuc/xuLy.ts:1379`, `i18n/en/b.ts:1028, 1051` | Thêm bản Anh, một tên |
| 5 | Hướng dẫn Phân công GV cho Head, Admin chỉ nói "Lưu cuối dòng" | `huongDan/ql.ts:476`, `admin.ts:257`; web ở `GocPhanCongGv.tsx:428` | Thêm "ô trống chọn là lưu", bản Anh |
| 6 | (không thấy) Mã không ai gọi | `ptMtCu` (`permissions.ts:1129, 1147, 1199`); `POST /ke-hoach-test/thi-lai` (`routes/index.ts:1273`); thân component `PhoiHopSosSection.tsx` và `POST /attempts/:id/phoi-hop-sos` (`routes/index.ts:3053`) | Kiểm lại bằng grep rồi xoá. `PhoiHopSosSection.tsx` chỉ còn các kiểu đang được nhập: chuyển kiểu sang tệp kiểu cạnh đó. Đợt 51 đang sửa chữ ở tệp này: Đợt 51 chưa vào main thì để việc 6 phần `PhoiHopSosSection` lại, ghi vào bàn giao |
| 7 | Đổi khai giảng lớp FT kéo Tuần bắt đầu của từng HV, nhật ký chỉ ghi ở lớp | `classes/schedule.ts:925-951` | Đọc hết đoạn trước. Đúng là thiếu thì ghi thêm một dòng lịch sử cho mỗi HV bị kéo, ghi theo lô, không N+1 |

**Phép kiểm chung:** `server/src/tests/prDot52.tests.ts`. Việc 1 đi qua từng vai (Admin, Head, TVV, CX, GĐCN, QT) × từng đường thêm HV. Việc 2, 3 so mọi bảng trước và sau Hoàn tác.
**Tốc độ:** đường thêm HV và sửa HV không thêm câu theo số HV.

**Không làm ở đây, đã có chỗ:** nút "Gán TVV" (40b, 41b) · tên TVV ở Tổng quan, câu cảnh báo vắng (40a) · "33 HV" ở đầu lớp (42b) · Kết thúc lớp có HV hẹn chuyển, lời mời nhận Case, hạn BPXL (43b) · lớp của dòng "Xếp lịch MTn" (39a-3: `worklist/mocQuyChe.ts:17` ưu tiên lớp HV đang học) · cẩm nang in: làm lại một lần sau Đợt 44.

## Lời giao

```text
Bạn làm Đợt 52 trong repo PISA Tracking: bảy lỗi nhỏ gom lại. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-52-loi-nho` từ `origin/main`. Kiểm có `docs/superpowers/specs/2026-12-26-dot-52/ke-hoach.md`; thiếu thì dừng và báo.
2. Đọc `CLAUDE.md` và tệp đó. Luật cần thì tìm bằng grep trong `plan.md` (KCK: N52, N143; Hoàn tác: K5).
3. Làm lần lượt Việc 1 đến 7. Mỗi việc: dựng lại lỗi bằng phép kiểm đỏ, sửa, chạy phép liên quan và tsc, commit riêng. Dựng không ra lỗi thì ghi vào bàn giao, không sửa. Có chữ hoặc nút trên màn thì gọi skill `thiet-ke` nếu phiên có, loại sửa nhỏ.
4. Xong: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` xong.
5. Ghi `docs/superpowers/specs/2026-12-26-dot-52/ban-giao.md` (từng việc: đã sửa gì, [XM], "Để bấm thử cuối", kết quả check), đẩy nhánh, mở PR NHÁP; mô tả có bảng câu K19 và dòng "Tốc độ + compute". Rồi dừng, không tự gộp.
6. Không migrate, không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Kho công khai: không ghi tên thật của HV. Commit và PR không có dòng ghi công.
```
