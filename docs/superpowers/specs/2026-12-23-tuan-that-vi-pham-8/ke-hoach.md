# Kế hoạch Đợt 18 · Tuần thi thật của MT (N383), vi phạm mới tự vào lần xử lý, tối đa 8 (N384)

> **Cho session code:** `karpathy-guidelines`, `ponytail` (full cho máy chủ, lite cho giao diện). Việc giao diện gọi `thiet-ke` đầu tiên, loại A (đổi chữ, thêm dòng theo mẫu sẵn có): không vẽ mockup (K10). Đọc N383, N384, N204, N159, N184, N280, N301, N303, N325 trong `plan.md` trước.

**Mục tiêu:** (A) chấm bài và mọi việc liên quan ghi đúng tuần HV thi thật kỹ năng đó; (B) vi phạm, nhắc nhở ghi thêm khi lần xử lý chưa hoàn thành tự nằm trong danh sách của lần đó, mỗi lần tối đa 8 mục.

**Nền:** `origin/main` SAU KHI Đợt 13 và Đợt 14 đã gộp: hai đợt đó đang sửa `cases.ts`, `violations.ts`, `xuLy.ts`, `baoPhTvv.ts`, `baoCaoPh.ts`, `MockDetailPage.tsx`, `StudentDetailPage.tsx`, `XuLyDaXong.tsx`. Số dòng trong kế hoạch là của `f72ea333c`, sẽ lệch: tìm theo tên hàm. Opus 5.6 · high; phương án B: Sonnet 5.6 · high. Một nhánh, một PR, hai phần commit riêng.

## Luật

**A · Tuần thi (N383)**

1. Thứ gắn với MỘT kỹ năng (bài chấm, Case, PA, nhận xét, dòng điểm, chuông, SOS) ghi tuần thi thật của kỹ năng đó: `attempt_skills.planned_period_id`; không có dòng kỹ năng thì lấy tuần của lượt.
2. Thứ gắn với CẢ lượt MT ghi tuần của lượt như nay (`assessment_attempts.planned_period_id`, tuần muộn nhất). Không kèm tuần gốc.
3. Tuần gốc (`tuan_goc_id`) chỉ còn hiện ở nơi xếp lịch: Kế hoạch Test (`NganXepLichMt.tsx`) và bảng Lịch MT của HV (`HangLichMt.tsx`).
4. Chỉ đổi tuần in ra và ô lọc / sắp theo đúng tuần đang in. Không đổi điểm, kỳ vọng, hạn, việc sinh ra, số liệu Phân tích, quyền, `tuan_goc_id`, lệnh sửa lịch MT (N348).

**B · Vi phạm vào thẳng lần xử lý (N384)**

5. "Chưa hoàn thành" = đúng điều kiện của `viPhamDangCho` cho lần xử lý: chờ Head, Head đã duyệt, hoặc đã chốt mà việc Trao đổi với PH hay phần họp còn mở. KHÔNG tính lần đã thu hồi. HV có nhiều lần như vậy thì lấy lần mới nhất còn nhận được.
6. Áp cho mục GHI MỚI (vi phạm và nhắc nhở, ai ghi cũng vậy, ghi một hay nhiều HV). Mục đang chờ từ trước không tự vào.
7. Bậc, hạn, trạng thái của lần giữ nguyên; không gửi Head duyệt lại.
8. Không tự vào khi: lần đã đủ 8 · mục thuộc lộ trình đã kết thúc (`lechLoTrinh`, hoặc người ghi chọn lộ trình cũ ở Đợt 13) · lần đang có đề xuất đổi bậc chờ Head (`chanKhiChoDoiBac`). Mục đó ở "Vi phạm đang chờ" như nay. **Việc ghi vi phạm không bao giờ bị chặn hay báo lỗi vì lý do này.**
9. Tối đa 8 mục một lần, đếm cả vi phạm lẫn nhắc nhở, áp cho mọi lối thêm: tự vào, "Thêm" ở lần xử lý, Sửa vi phạm, Sửa cả lần, tạo lần mới, gửi đề xuất, xử lý theo lớp, việc nhắc nhở của TVV.
10. Lần cũ đang quá 8: giữ nguyên, bỏ bớt và sửa ô khác được, chỉ không thêm được. Hoàn tác, Khôi phục luôn trả đủ, dù lên quá 8.
11. Có chỗ trống thì máy không tự kéo mục chờ vào.
12. Lần đủ 8 mà đang chờ Head / chưa thực hiện: mục thứ 9 đợi lần đó xong (N184). GVCN đã làm xong: sinh việc Xử lý vi phạm mới như cơ chế có sẵn.

## Việc 1 · Bỏ tuần gốc ở phiếu điểm và hồ sơ HV

- `MockDetailPage.tsx`: dòng Lịch, ô chọn đợt (`tuanGocLich`), dòng `goc.goc` in đậm → chỉ tuần thi. Nếu các kỹ năng thi khác tuần thì từng kỹ năng ghi tuần của nó như bảng đang có, không thêm dòng chú thích.
- `StudentDetailPage.tsx` (bốn chỗ `<TuanGoc …>`): bỏ tuần gốc.
- `OMt.tsx`, `shared/domain/oMt.ts`: chỗ nào nhận tuần gốc mà không phải nơi xếp lịch thì bỏ.
- `TuanGoc`, `tuanGocBu` giữ cho hai nơi xếp lịch. Cột máy chủ trả về mà không còn ai đọc thì bỏ khỏi câu SQL.
- Kiểm `attempts.ts` chỗ `tuTuan` lấy từ `no_show_week_start`: in ra màn thì áp luật 1.

Phép kiểm (viết trước, phải đỏ): lượt có tuần gốc khác tuần thi → phiếu điểm, hồ sơ HV không chứa tuần gốc; Kế hoạch Test, bảng Lịch MT vẫn có.

## Việc 2 · Case, PA, nhận xét, Báo cáo PH ghi tuần của đúng kỹ năng

- MỘT mảnh SQL dùng chung, viết theo `TUAN_S_SQL` (`attempts.ts`) nhưng nhận kỹ năng làm tham số, đặt cạnh `TUAN_LUOT_SQL` (`mt0.ts`) hoặc nơi hợp hơn; `TUAN_S_SQL` gọi lại nó. Task 1 / Task 2 quy về `writing` như `assessedSkillOf`. Kỹ năng của Case lấy từ `sos_cases.topic`.
- Đã xác nhận sai, phải sửa: `worklist/mywork.ts` `NOI_CASE` / `COT_CASE` (`tuan_thi`) và câu PA cùng cột; `cases/cases.ts` `NAP_CASE.dot`, `LUOT_CASE_SQL`; `classes/chuDaGhi.ts` `nx-mt`; `classes/baoCaoPh.ts` khối điểm theo lượt.
- Phải mở xem từng chỗ, chỉ đổi khi nó IN tuần của một kỹ năng (lọc / tính theo kỳ giữ nguyên): `mywork.ts` hai câu còn lại nối `report_periods`, `highlights.ts`, `danhGia.ts`, `metrics.ts`, `cases/boTro.ts`, `cases/sosAuto.ts`, `cham/canCham.ts`, `cham/diemTheoLuot.ts`, `classes/classes.ts`, `hocVienLop.ts`, `lichThi.ts`, `phanTichLop.ts`, `schedule.ts`, `transition.ts`, `duyet/loaiYeuCau.ts`, `doiLoTrinh.ts`, `mt0.ts`, `overallLuot.ts`, `loTrinh/banChup.ts`, `normal/regular.ts`, `phanTich/giaoVien.ts`, `soNghiaVu.ts`, `tongHop.ts`, `students/hanhTrinh.ts`, `profile.ts`, `standing.ts`, `students.ts`; chuông và Nhắc việc có mã tuần trong tiêu đề. Ghi vào `khop-khac.md`: chỗ, đổi / giữ, vì sao.
- Đã đúng, không đụng: `cases/sos.ts`, `yThuc/phoiHop.ts`, `worklist/gvTre.ts`, `phanTich/xuatMt.ts`, `worklist/scoreDebt.ts`, `LuoiFT.tsx`, `HopNhapDiemHop.tsx`, `PanelNhapDiemTuan.tsx`, `chamSpeakingChung.ts`.
- Chuông đã gửi không viết lại chữ. Khoá chống trùng của chuông / việc có chứa tuần thì GIỮ công thức cũ, để không sinh tin hay việc lần hai.

Phép kiểm: lượt MT có Writing thi W2, Speaking thi bù W4 → Case Writing ghi W2 ở Công việc, panel Case, Báo cáo PH, "Từ đã ghi"; Case Speaking ghi W4 · Case không gắn lượt, lượt không có dòng kỹ năng: như cũ, không lỗi · số việc, khoá việc của `/my-work` trên bản chép trước và sau bằng nhau, chỉ chữ tuần khác.

## Việc 3 · Mục mới tự vào lần xử lý

- Hàm mới ở `yThuc/xuLy.ts`: `tuVaoLan(p: Principal, moi: ReadonlyMap<number, readonly number[]>): Map<number, { lanId: number; nhan: string; ids: number[] }>` (khoá = HV; `moi` = id mục vừa ghi, theo thứ tự ghi). Đọc lần chưa hoàn thành + số mục đang có của mọi HV bằng MỘT câu; HV không có lần như vậy thì không thêm câu nào. Đọc lại số mục trong giao dịch, để hai người ghi cùng lúc không quá 8.
- Lõi ghi dùng lại `doiViPhamLan`; nơi gọi tự làm như `suaViPhamXuLy`: `updated_at`, một dòng nhật ký `discipline.edit` có dấu "tự vào", `boSungBaoPh`. KHÔNG qua `requireSuaXuLy`: máy thêm, người ghi có thể là GV bộ môn.
- Gọi trong `recordViolation` và `recordViolations`, SAU khi ghi vi phạm, TRƯỚC `baoKhiGhiViPham`, `chotHanXuLy`, `tinViPhamTvv`. Ghi 10 dòng một lần: vào tới khi đủ 8, theo thứ tự ghi, phần còn lại chờ. Gửi lại cùng khoá: không thêm lần hai.
- Lần đã báo PH xong nhưng phần họp còn mở: `boSungBaoPh` sinh việc báo bổ sung như N159, không viết đường riêng.
- Tin (mỗi người một tin cho một lần ghi, người ghi không nhận): TVV giữ việc Trao đổi với PH → "Nội dung mới" (`tinNoiDungThem`), không kèm tin vi phạm mới; việc chưa sinh (chờ Head) → tin vi phạm mới như nay. GVCN → "Vi phạm mới · {HV} · đã vào {nhãn lần}", bấm mở lần đó, thay tin nhắc nhở cũ. Lần được sửa sau khi Head mở thẻ duyệt: thẻ đọc danh sách lúc bấm, không báo lỗi bản cũ.
- Kết quả ghi trả thêm `vaoLan: { id, nhan }` cho từng HV; web chỉ thêm vào tin báo sau lưu: "Đã ghi · vào {nhãn}". Không hộp hỏi, không nút mới.
- Hoàn tác / xoá vi phạm vừa ghi (`deleteViolation`): gỡ tin "Nội dung mới" chưa đọc, rời việc bổ sung còn mở; Khôi phục trả lại đúng chỗ. Hôm nay hàm này chưa làm hai việc đó.
- GVCN bỏ mục tự vào ra khỏi lần: dùng thao tác sẵn có; mục về "Vi phạm đang chờ" và không tự vào lại.

Phép kiểm: lần chờ Head, Head đã duyệt, đã chốt còn chờ TVV, đã chốt còn họp: ghi một vi phạm và một nhắc nhở → cả hai trong lần, bậc và hạn không đổi, không có việc Xử lý vi phạm mới, không có việc nhắc nhở riêng của TVV · lần đã xong hẳn, đã thu hồi, lộ trình cũ, đang chờ đổi bậc: mục ở "Vi phạm đang chờ", ghi vẫn thành công · GV bộ môn ghi được, không có quyền sửa lần xử lý qua API · ghi cho 8 HV cùng lúc, 4 HV có lần mở: đúng từng HV, đếm câu SQL không tăng theo số HV không có lần mở · TVV, GVCN mỗi người đúng một tin · Hoàn tác rồi Khôi phục trả đủ.

## Việc 4 · Tối đa 8 mục

- Hằng số `VI_PHAM_TOI_DA_LAN = 8` ở `shared/domain/yThuc.ts`, tách khỏi `LO_GHI_VI_PHAM` (số HV một lượt gửi) và `VI_PHAM_TOI_DA_DONG` (số dòng một lần ghi).
- Chặn ở máy chủ tại hai cửa: `viPhamChon` (tạo lần, gửi đề xuất) và `doiViPhamLan` (chỉ khi có thêm, tổng sau khi sửa > 8, không phải Hoàn tác). Câu lỗi: "Mỗi lần xử lý tối đa 8 vi phạm."
- Chọn sẵn: `macDinhTick` trả nhiều nhất 8 mục cũ nhất theo ngày xảy ra; dùng chung cho panel Xử lý vi phạm và xử lý theo lớp (`lo.ts`), nên việc theo lớp không bao giờ gửi quá 8.
- Web: panel Xử lý vi phạm, `GopViPham.tsx`, chọn vi phạm ở Sửa cả lần: đủ 8 thì ô chưa tích mờ đi, cạnh tiêu đề ghi "8/8". Chưa đủ thì giữ số như nay. Lần đã đủ 8: khối "Vi phạm mới" vẫn hiện danh sách, nút Thêm mờ.
- `nhacNho.ts` `doiChieu`: thêm vào việc nhắc nhở đang mở tới khi đủ 8; mục dư ở lại chờ, vào việc kế tiếp theo mốc 3 ngày sẵn có (N325). Mục trả về do Hoàn tác không tính giới hạn.

Phép kiểm: 8 mục lưu được, 9 mục báo lỗi ở mọi lối của luật 9, gọi API thẳng cũng vậy · 10 mục chờ → chọn sẵn đúng 8 mục cũ nhất · lần cũ 9 mục: bỏ một, sửa ghi chú được; thêm thì báo lỗi · lần 8 mục, bỏ một, người khác ghi mục mới vào, rồi Hoàn tác bỏ → 9 mục, không lỗi · TVV có 8 nhắc nhở, mục thứ 9 không vào, xong việc thì vào việc sau.

## Kiểm và nộp

1. Phép kiểm máy của bốn việc; thử trên bản chép của `D:\Github\pisa-mig\mig.sqlite` (chép ra scratchpad trước, bản gốc chỉ đọc). Không có migrate: cần cột mới thì dừng, hỏi PTA.
2. Bấm thử một lượt cuối đợt (`nguoi-dung-bam-thu`), 12 tới 15 tình huống, vai GVCN, GV bộ môn, TVV, Head: ghi vi phạm lúc lần còn mở, mục thứ 9, bỏ ra, Hoàn tác, xử lý theo lớp, Case và phiếu điểm của HV thi bù một kỹ năng.
3. Bảng `mã câu · trả lời · phép kiểm` (K19): A1, A2, A4, D1, D5, E1, E5, F1, F3, G3 và U5, U12, U17, U22 của `docs/pta/cau-hoi-logic.md`.
4. Máy kiểm giao diện của `thiet-ke` trên tệp web vừa sửa. Ảnh cả màn 1440: phiếu điểm, hồ sơ HV phần MT, Công việc có Case, panel Xử lý vi phạm 8/8, lần xử lý có mục vừa tự vào.
5. Commit theo việc, viết `ban-giao-dot-18.md` và `khop-khac.md` trong thư mục này, nhắn "PTA Plan" sha và đường dẫn ảnh. KHÔNG tự chạy check đầy đủ, không push, không mở PR: chờ PTA xếp lượt. PTA chạy `/code-review high` trước khi xin gộp (đụng logic ghi vi phạm).

**Tốc độ + compute:** Phần A: 0 câu SQL thêm, chỉ câu con có khoá theo `attempt_id` trong câu đang chạy; đo `/my-work` (GVCN, Head, QT) trước và sau trên bản chép, ghi vào mô tả PR. Phần B: ghi vi phạm thêm đúng 1 câu đọc cho cả lần gửi; câu ghi chỉ phát sinh ở HV có lần chưa hoàn thành. Web không thêm request. Trần ở `server/src/tests/tocDoDuong.ts` giữ nguyên.
