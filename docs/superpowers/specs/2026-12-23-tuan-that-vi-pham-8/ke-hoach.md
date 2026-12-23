# Kế hoạch Đợt 18 · Tuần thi thật của MT (N383), vi phạm khi lần xử lý còn dở (N384, N386)

> **Cho session code:** `karpathy-guidelines`, `ponytail` (full cho máy chủ, lite cho giao diện). Đọc phần Luật và đúng phần việc của mình (18a, 18b hoặc 18c), không đọc cả ba. Luật gốc trong `plan.md`: N383, N384, N386, N204, N159, N184, N280, N301, N303, N304, N325.

**Mục tiêu:** (A) chấm bài và mọi việc liên quan ghi đúng tuần HV thi thật kỹ năng đó; (B) vi phạm ghi khi lần xử lý chưa xong thì tự vào lần đó, trừ lúc chờ Head; bấm xử lý thì được hỏi đưa vào lần đang có hay tạo lần mới; mỗi lần tối đa 8 mục.

**Nền:** `origin/main` SAU KHI Đợt 13 và Đợt 14 đã gộp (hai đợt đó sửa cùng tệp). Số dòng trong kế hoạch là của `f72ea333c` hoặc nhánh Đợt 13 `e80f47fd7`, sẽ lệch: tìm theo tên hàm.

## Chia việc

| Phần | Làm gì | Được sửa | Cấm sửa | Nền | Mở khi |
|---|---|---|---|---|---|
| **18a** | Tuần thi thật (Việc 1, 2) | `attempts/`, `cases/`, `classes/`, `worklist/`, `students/profile.ts`, `MockDetailPage.tsx`, `OMt.tsx`, phép kiểm mới `prDot18a.tests.ts` | `server/src/yThuc/`, `web/src/modules/yThuc/`, `StudentDetailPage.tsx`, `web/src/modules/students/` | main | Đợt 13, 14 vào main |
| **18b** | Máy chủ vi phạm (Việc 3, 4, 5) | `server/src/yThuc/`, `shared/domain/yThuc.ts`, phép kiểm mới `prDot18b.tests.ts` và các phép kiểm cũ nêu ở Việc 5 | mọi tệp trong `web/`, mọi tệp của 18a | main | cùng lúc với 18a |
| **18c** | Hộp hỏi và web vi phạm (Việc 6, 7), rồi gộp cả đợt, nộp | `web/src/modules/yThuc/`, `web/src/ui/`, nơi mở panel vi phạm | `server/src/`, tệp của 18a | nhánh 18b | 18b xong, PTA đã rà (`thiet-ke/v62/` đã duyệt, N388) |

- Mỗi phần: Opus 5.6 · high; phương án B: Sonnet 5.6 · high. Tên phiên `dot-18a`, `dot-18b`, `dot-18c`.
- Tệp chung chỉ thêm dòng, không sửa dòng của phần khác: `server/src/tests/run.ts`, `shared/i18n/en.ts`. Chữ tiếng Anh mới để ở tệp riêng `shared/i18n/en/dot18a.ts`, `dot18c.ts`.
- 18a và 18b xong thì viết `ban-giao-dot-18a.md` / `-18b.md`, nhắn "PTA Plan" sha. Không bấm thử, không check đầy đủ, không push, không PR.
- 18c là phiên khép đợt: gộp nhánh 18a vào nhánh của mình, chờ PTA xếp lượt check, mở MỘT PR cho cả đợt.

## Luật

**A · Tuần thi (N383)**

1. Thứ gắn với MỘT kỹ năng (bài chấm, Case, PA, nhận xét, dòng điểm, chuông, SOS) ghi tuần thi thật của kỹ năng đó: `attempt_skills.planned_period_id`; không có dòng kỹ năng thì lấy tuần của lượt.
2. Thứ gắn với CẢ lượt MT ghi tuần của lượt như nay (`assessment_attempts.planned_period_id`, tuần muộn nhất). Không kèm tuần gốc.
3. Tuần gốc (`tuan_goc_id`) chỉ còn hiện ở nơi xếp lịch: Kế hoạch Test (`NganXepLichMt.tsx`) và bảng Lịch MT của HV (`HangLichMt.tsx`).
4. Chỉ đổi tuần in ra và ô lọc / sắp theo đúng tuần đang in. Không đổi điểm, kỳ vọng, hạn, việc sinh ra, số liệu Phân tích, quyền, `tuan_goc_id`, lệnh sửa lịch MT (N348).

**B · Vi phạm khi lần xử lý còn dở (N384, N386)**

5. "Lần còn dở" = đúng điều kiện của `viPhamDangCho` cho lần xử lý: chờ Head, Head đã duyệt, hoặc đã chốt mà việc Trao đổi với PH hay phần họp còn mở. KHÔNG tính lần đã thu hồi. HV có nhiều lần như vậy: lấy lần mới nhất chưa đủ 8; lần nào cũng đủ 8 thì lấy lần mới nhất.
6. **Ghi mới khi lần còn dở KHÔNG chờ Head:** mục mới (vi phạm hay nhắc nhở, ai ghi cũng vậy) tự vào lần đó tới khi đủ 8. Bậc, hạn, trạng thái của lần giữ nguyên.
7. **Ghi mới khi lần còn dở đang chờ Head** (gửi duyệt lần đầu hoặc đổi bậc): mọi mục mới ở "Vi phạm đang chờ". Head duyệt hay từ chối thì các mục đó vẫn ở hàng chờ, máy không tự đưa vào. Việc Xử lý vi phạm của GVCN hiện lại sau khi Head trả lời.
8. Mục của lộ trình đã kết thúc (`lechLoTrinh`) không vào lần của lộ trình đang học, cũng KHÔNG nằm ở "Vi phạm đang chờ" và lịch sử đang xem: chỉ thấy khi mở lộ trình cũ (N304, web đã làm, giữ nguyên).
9. Việc ghi vi phạm không bao giờ bị chặn hay báo lỗi vì luật 6, 7, 8.
10. **Bấm xử lý khi HV có lần còn dở:** hộp hỏi hiện mục vừa bấm cùng các mục đang chờ. Nút chính "Đưa vào lần đang có" bấm được ngay; nút phụ "Tạo lần mới" chờ 5 giây.
11. **Lần đang có đã đủ 8:** hộp báo cần tạo lần mới, lần kia chưa xong. Nút chính "Tạo lần mới" chờ 5 giây. Đóng hộp: mọi thứ giữ nguyên.
12. Lần mới tạo theo bậc máy chủ tính như nay (`keTiep`). Hai lần chạy song song, mỗi lần có việc Head, TVV riêng.
13. Tối đa 8 mục một lần, đếm cả vi phạm lẫn nhắc nhở, áp cho mọi lối thêm: tự vào, hộp hỏi, "Thêm" ở lần xử lý, Sửa vi phạm, Sửa cả lần, tạo lần, gửi đề xuất, xử lý theo lớp, việc nhắc nhở của TVV.
14. Lần cũ đang quá 8: giữ nguyên, bỏ bớt và sửa ô khác được, chỉ không thêm được. Hoàn tác, Khôi phục luôn trả đủ, dù lên quá 8.
15. Có chỗ trống thì máy không tự kéo mục chờ vào.
16. "Chỉ ghi nhận" và "Không xử lý" không hỏi. Xử lý theo lớp bỏ qua HV có lần còn dở, ghi lý do; GVCN mở từng HV để chọn. Đợt 16 (N374) gỡ hẳn xử lý theo lớp, nên đợt này chỉ chặn ở máy chủ, không làm gì thêm trên màn.

# Phần 18a · Tuần thi thật

## Việc 1 · Bỏ tuần gốc ở phiếu điểm và hồ sơ HV

- `MockDetailPage.tsx`: dòng Lịch, ô chọn đợt (`tuanGocLich`), dòng `goc.goc` in đậm → chỉ tuần thi. Nếu các kỹ năng thi khác tuần thì từng kỹ năng ghi tuần của nó như bảng đang có, không thêm dòng chú thích.
- `StudentDetailPage.tsx`: KHÔNG đụng, nhánh `giao-dien-dong-bo` đã bỏ tuần gốc ở hồ sơ HV mới.
- `students/profile.ts`: gửi thêm tuần thi của từng kỹ năng trong dòng lượt MT (`tuanKyNang: Record<Skill, string>`, chỉ kỹ năng thi khác tuần của lượt), để hồ sơ HV mới in đúng.
- `OMt.tsx`, `shared/domain/oMt.ts`: chỗ nào nhận tuần gốc mà không phải nơi xếp lịch thì bỏ.
- `TuanGoc`, `tuanGocBu` giữ cho hai nơi xếp lịch. Cột máy chủ trả về mà không còn ai đọc thì bỏ khỏi câu SQL.
- Kiểm `attempts.ts` chỗ `tuTuan` lấy từ `no_show_week_start`: in ra màn thì áp luật 1.

Phép kiểm (viết trước, phải đỏ): lượt có tuần gốc khác tuần thi → phiếu điểm không chứa tuần gốc, `profile.ts` trả đúng tuần từng kỹ năng; Kế hoạch Test, bảng Lịch MT vẫn có.

## Việc 2 · Case, PA, nhận xét, Báo cáo PH ghi tuần của đúng kỹ năng

- MỘT mảnh SQL dùng chung, viết theo `TUAN_S_SQL` (`attempts.ts`) nhưng nhận kỹ năng làm tham số, đặt cạnh `TUAN_LUOT_SQL` (`mt0.ts`) hoặc nơi hợp hơn; `TUAN_S_SQL` gọi lại nó. Task 1 / Task 2 quy về `writing` như `assessedSkillOf`. Kỹ năng của Case lấy từ `sos_cases.topic`.
- Đã xác nhận sai, phải sửa: `worklist/mywork.ts` `NOI_CASE` / `COT_CASE` (`tuan_thi`) và câu PA cùng cột; `cases/cases.ts` `NAP_CASE.dot`, `LUOT_CASE_SQL`; `classes/chuDaGhi.ts` `nx-mt`; `classes/baoCaoPh.ts` khối điểm theo lượt.
- Phải mở xem từng chỗ, chỉ đổi khi nó IN tuần của một kỹ năng (lọc / tính theo kỳ giữ nguyên): `mywork.ts` hai câu còn lại nối `report_periods`, `highlights.ts`, `danhGia.ts`, `metrics.ts`, `cases/boTro.ts`, `cases/sosAuto.ts`, `cham/canCham.ts`, `cham/diemTheoLuot.ts`, `classes/classes.ts`, `hocVienLop.ts`, `lichThi.ts`, `phanTichLop.ts`, `schedule.ts`, `transition.ts`, `duyet/loaiYeuCau.ts`, `doiLoTrinh.ts`, `mt0.ts`, `overallLuot.ts`, `loTrinh/banChup.ts`, `normal/regular.ts`, `phanTich/giaoVien.ts`, `soNghiaVu.ts`, `tongHop.ts`, `students/hanhTrinh.ts`, `profile.ts`, `standing.ts`, `students.ts`; chuông và Nhắc việc có mã tuần trong tiêu đề. Ghi vào `khop-khac.md`: chỗ, đổi / giữ, vì sao.
- Đã đúng, không đụng: `cases/sos.ts`, `yThuc/phoiHop.ts`, `worklist/gvTre.ts`, `phanTich/xuatMt.ts`, `worklist/scoreDebt.ts`, `LuoiFT.tsx`, `HopNhapDiemHop.tsx`, `PanelNhapDiemTuan.tsx`, `chamSpeakingChung.ts`.
- Chuông đã gửi không viết lại chữ. Khoá chống trùng của chuông / việc có chứa tuần thì GIỮ công thức cũ, để không sinh tin hay việc lần hai.

Phép kiểm: lượt MT có Writing thi W2, Speaking thi bù W4 → Case Writing ghi W2 ở Công việc, panel Case, Báo cáo PH, "Từ đã ghi"; Case Speaking ghi W4 · Case không gắn lượt, lượt không có dòng kỹ năng: như cũ, không lỗi · số việc, khoá việc của `/my-work` trên bản chép trước và sau bằng nhau, chỉ chữ tuần khác.

# Phần 18b · Máy chủ vi phạm

**18c dùng (giữ đúng tên):**
- `EmYThuc.lanDo` và cùng tên ở API trạng thái HV: `{ id: number; nhan: string; status: 'cho_duyet' | 'da_duyet' | 'done'; choHead: boolean; tuan: string; soMuc: number } | null` theo luật 5. `choHead` đúng cả khi chờ đổi bậc.
- Ba cửa tạo lần (`luuXuLy`, `deXuat`, gửi nháp) nhận thêm `taoMoi?: true` trong body.
- Kết quả ghi vi phạm trả thêm `vaoLan?: { id: number; nhan: string }` cho từng HV.
- `VI_PHAM_TOI_DA_LAN = 8` xuất từ `shared/domain/yThuc.ts`.

## Việc 3 · Mục mới tự vào lần xử lý

- Hàm mới ở `yThuc/xuLy.ts`: `tuVaoLan(p: Principal, moi: ReadonlyMap<number, readonly number[]>): Map<number, { lanId: number; nhan: string; ids: number[] }>` (khoá = HV; `moi` = id mục vừa ghi, theo thứ tự ghi). Đọc lần còn dở + số mục đang có của mọi HV bằng MỘT câu; HV không có lần như vậy thì không thêm câu nào. Lần chờ Head (kể cả chờ đổi bậc) thì bỏ qua, luật 7. Đọc lại số mục trong giao dịch, để hai người ghi cùng lúc không quá 8.
- Lõi ghi dùng lại `doiViPhamLan`; nơi gọi tự làm như `suaViPhamXuLy`: `updated_at`, một dòng nhật ký `discipline.edit` có dấu "tự vào", `boSungBaoPh`. KHÔNG qua `requireSuaXuLy`: máy thêm, người ghi có thể là GV bộ môn.
- Gọi trong `recordViolation` và `recordViolations`, SAU khi ghi vi phạm, TRƯỚC `baoKhiGhiViPham`, `chotHanXuLy`, `tinViPhamTvv`. Ghi 10 dòng một lần: vào tới khi đủ 8, theo thứ tự ghi, phần còn lại chờ. Gửi lại cùng khoá: không thêm lần hai.
- Lần đã báo PH xong nhưng phần họp còn mở: `boSungBaoPh` sinh việc báo bổ sung như N159, không viết đường riêng.
- Tin (mỗi người một tin cho một lần ghi, người ghi không nhận): mục đã vào lần → TVV giữ việc Trao đổi với PH nhận "Nội dung mới" (`tinNoiDungThem`), không kèm tin vi phạm mới; GVCN nhận "Vi phạm mới · {HV} · đã vào {nhãn lần}", bấm mở lần đó. Mục ở hàng chờ → tin như nay.
- Hoàn tác / xoá vi phạm vừa ghi (`deleteViolation`): gỡ tin "Nội dung mới" chưa đọc, rời việc bổ sung còn mở; Khôi phục trả lại đúng chỗ. Hôm nay hàm này chưa làm hai việc đó.
- GVCN bỏ mục tự vào ra khỏi lần: dùng thao tác sẵn có; mục về "Vi phạm đang chờ" và không tự vào lại.

Phép kiểm: lần Head đã duyệt, đã chốt còn chờ TVV, đã chốt còn họp: ghi một vi phạm và một nhắc nhở → cả hai trong lần, bậc và hạn không đổi, không có việc Xử lý vi phạm mới, không có việc nhắc nhở riêng của TVV · lần chờ Head, chờ đổi bậc: cả hai ở hàng chờ; Head duyệt → vẫn ở hàng chờ, lần không đổi số mục, GVCN có lại việc Xử lý vi phạm; Head từ chối → như vậy · lần đã xong hẳn, đã thu hồi: ở hàng chờ · lộ trình cũ: không ở hàng chờ, có ở lộ trình cũ · GV bộ môn ghi được, không có quyền sửa lần xử lý qua API · ghi cho 8 HV cùng lúc, 4 HV có lần còn dở: đúng từng HV, số câu SQL không tăng theo số HV không có lần · TVV, GVCN mỗi người đúng một tin · Hoàn tác rồi Khôi phục trả đủ.

## Việc 4 · Tối đa 8 mục

- Hằng số `VI_PHAM_TOI_DA_LAN`, tách khỏi `LO_GHI_VI_PHAM` (số HV một lượt gửi) và `VI_PHAM_TOI_DA_DONG` (số dòng một lần ghi).
- Chặn tại hai cửa: `viPhamChon` (tạo lần, gửi đề xuất) và `doiViPhamLan` (chỉ khi có thêm, tổng sau khi sửa > 8, không phải Hoàn tác). Câu lỗi: "Mỗi lần xử lý tối đa 8 vi phạm."
- Chọn sẵn: `macDinhTick` trả nhiều nhất 8 mục cũ nhất theo ngày xảy ra; dùng chung cho panel và xử lý theo lớp (`lo.ts`).
- `nhacNho.ts` `doiChieu`: thêm vào việc nhắc nhở đang mở tới khi đủ 8; mục dư ở lại chờ, vào việc kế tiếp theo mốc 3 ngày sẵn có (N325). Mục trả về do Hoàn tác không tính giới hạn.

Phép kiểm: 8 mục lưu được, 9 mục báo lỗi ở mọi lối của luật 13, gọi API thẳng cũng vậy · 10 mục chờ → chọn sẵn đúng 8 mục cũ nhất · lần cũ 9 mục: bỏ một, sửa ghi chú được; thêm thì báo lỗi · lần 8 mục, bỏ một, người khác ghi mục mới vào, rồi Hoàn tác bỏ → 9 mục, không lỗi · TVV có 8 nhắc nhở, mục thứ 9 không vào, xong việc thì vào việc sau.

## Việc 5 · Được tạo lần mới khi lần kia còn dở

- `chanLanMoi(em, tru?, taoMoi?)`: có `taoMoi` thì cho qua; không có thì 409 kèm `details.lanDangDi` như nay (trang mở từ trước không tạo nhầm lần thứ hai). Bốn chỗ gọi: `luuXuLy`, `deXuat`, hai nhánh gửi nháp.
- `lanDangDi` (`trangThai.ts`) lấy lần MỚI nhất thay lần cũ nhất. Rà mọi nơi đọc nó cho trường hợp hai lần cùng chờ: `deXuat`, `coChoDuyet`, `conViecXuLy`, thẻ Chờ duyệt của Head, `lo.ts`, tuyến, hạn. Hai thẻ Head duyệt / từ chối riêng, không kéo nhau.
- `lanDo` theo luật 5, tính trong lượt đọc trạng thái sẵn có, không thêm câu cho HV không có lần.
- `lo.ts` `lyDoXuLy` (chỉ đổi điều kiện ở hàm này, Đợt 16 sẽ xoá): HV có `lanDo` thì bỏ qua, lý do "có lần {nhãn} chưa xong, mở riêng HV để chọn".
- Sửa phép kiểm cũ theo luật mới, ghi mã luật cạnh chỗ sửa: `prN184.tests.ts` (N184-1), `nhacNho.tests.ts`, `prRa16.tests.ts`, `prRa20b.tests.ts`. Không xoá phép kiểm nào.

Phép kiểm: lần RP 2.0 chờ Head, tạo lần mới có `taoMoi` → 200, bậc = `keTiep`, hai thẻ Head; không có `taoMoi` → 409 kèm id · duyệt thẻ mới trước, thẻ cũ sau và ngược lại: bậc HV cuối cùng đúng bậc cao nhất đã duyệt, không lỗi · từ chối một thẻ: mục của thẻ đó về hàng chờ, thẻ kia không đổi · lần đã chốt còn chờ TVV + lần mới: TVV có hai việc Trao đổi với PH, xong việc nào đóng việc đó · Hoàn tác lần mới: mục về hàng chờ, lần cũ không đổi.

# Phần 18c · Hộp hỏi và web vi phạm

Gọi skill `thiet-ke` đầu tiên. Hộp hỏi dựng đúng `thiet-ke/v62/hop-lan-dang-do.html` (chủ SP duyệt 23/12, N388).

## Việc 6 · Hộp hỏi

- Tệp mới `web/src/modules/yThuc/HopLanDangDo.tsx`, dựng từ `Modal` (`max-w-[520px]`) và `useKhoaGiay`, mẫu là `ui/HopDoiMt.tsx`. Props: `{ lan: LanDo; muc: MucCho[]; tick: number[]; onVao(ids): Promise<void>; onTaoMoi(ids): void; onMoLan(): void; onDong(): void }`.
- Tích sẵn: mục vừa bấm trước, rồi mục chờ cũ nhất, tới khi đủ chỗ (8 − `soMuc`; lần đã đủ 8 thì 8). Hết chỗ thì ô chưa tích mờ đi. Một mục thì không ô tích (N236).
- Số bên phải: "Thêm 3, thành 6/8"; lần đã đủ 8: "Chọn 3/8". Dòng lần đang có bấm được, mở lần đó.
- Focus: hộp ① vào nút chính; hộp ② vào khung, Enter liền tay không tạo nhầm. Esc, ✕, nền = đóng.
- `XacNhanXuLyPanel.tsx`: bỏ nhánh tự mở `XuLyDaXong` khi có `lanDangDi`. HV có `lanDo`: panel mở ở danh sách như mọi HV; hộp hiện khi bấm "Xử lý vi phạm · n" (`moXl`, `xuLyLai`) và khi mở thẳng form (`tickThem`, "Lưu và xử lý"). Đóng hộp → về danh sách, "Chỉ ghi nhận" và "Không xử lý" vẫn bấm được.
- "Đưa vào lần đang có" = `PATCH /discipline-measures/:id/vi-pham` `{ them }`; xong thì mở lần đó (`XuLyDaXong`) và tin "Đã thêm {n} mục vào {nhãn} · Hoàn tác" như `GopViPham`. Lỗi máy chủ hiện ngay trên hàng nút, nút thành "Thử lại".
- "Tạo lần mới" = vào form như nay với các mục đã tích, gửi kèm `taoMoi: true` ở cả lưu, tạo nháp và gửi nháp. Gửi xong thì mở đúng lần vừa tạo (`vua.lan`), không theo `lanDangDi`.
- 409 kèm `lanDangDi` (người khác vừa tạo): tải lại rồi hiện hộp, giữ chữ đang gõ.
- "Lưu và xử lý" mà máy chủ trả `vaoLan` cho HV đó: mở thẳng lần, không hộp.
- Năm nơi mở panel: `thaoTacDongHocVien.tsx`, `NutTask.tsx`, `PanelViec.tsx`, `DanhSachHvLop.tsx`, `panelYThuc.tsx`. Cả năm chạy cùng một đường, không viết riêng. `LoYThucPanel.tsx` không sửa (Đợt 16 xoá), chỉ mở một lần xem còn chạy.

## Việc 7 · Web còn lại

- Tin sau khi ghi: có `vaoLan` thì "Đã ghi · vào {nhãn}".
- Panel Xử lý vi phạm, `GopViPham.tsx`, chọn vi phạm ở Sửa cả lần: đủ 8 thì ô chưa tích mờ đi, cạnh tiêu đề ghi "8/8". Chưa đủ thì giữ số như nay. Lần đã đủ 8: khối "Vi phạm mới" vẫn hiện danh sách, nút Thêm mờ.

## Khép đợt (18c)

1. Gộp nhánh 18a, chạy phép kiểm của cả ba phần; thử trên bản chép của `D:\Github\pisa-mig\mig.sqlite` (chép ra scratchpad trước, bản gốc chỉ đọc). Không có migrate: cần cột mới thì dừng, hỏi PTA.
2. Không bấm thử trước khi chủ SP duyệt (N392). Chép các tình huống sau vào tệp bàn giao, mục "Để bấm thử cuối", và viết phép kiểm máy cho phần máy chủ của chúng: vai GVCN, GV bộ môn, TVV, Head: ghi lúc chờ Head rồi Head duyệt / từ chối; ghi lúc chờ TVV; hộp hỏi đưa vào / tạo mới / đóng; lần đủ 8; hai lần cùng chờ Head; Hoàn tác; Case và phiếu điểm của HV thi bù một kỹ năng.
3. Bảng `mã câu · trả lời · phép kiểm` (K19): A1, A2, A4, D1, D5, E1, E5, F1, F3, G3 và U5, U12, U17, U22 của `docs/pta/cau-hoi-logic.md`.
4. Máy kiểm giao diện của `thiet-ke` trên tệp web vừa sửa. Ảnh cả màn 1440: hộp hỏi (cặp với v62, sáng và tối), phiếu điểm, Công việc có Case, panel Xử lý vi phạm 8/8, lần xử lý có mục vừa tự vào.
5. Nhắn "PTA Plan" sha và đường dẫn ảnh. PTA chạy `/code-review high`, xếp lượt check, gửi ảnh chủ SP duyệt.

**Tốc độ + compute:** 18a: 0 câu SQL thêm, chỉ câu con có khoá theo `attempt_id` trong câu đang chạy; đo `/my-work` (GVCN, Head, QT) trước và sau trên bản chép. 18b: ghi vi phạm thêm đúng 1 câu đọc cho cả lần gửi; `lanDo` không thêm câu ở `/my-work` và trang lớp. 18c: hộp hỏi dùng dữ liệu panel đã tải, không thêm request. Trần ở `server/src/tests/tocDoDuong.ts` giữ nguyên.
