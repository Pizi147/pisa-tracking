# 42d · Tiến độ trên lớp, Báo cáo tháng / tuần

> Phiên code: dùng `superpowers:subagent-driven-development` hoặc `superpowers:executing-plans`, làm từng việc, đánh dấu ô `- [ ]`. Đọc kèm: `ke-hoach.md` mục 3 và 42d · N494 mục 6 ⑤⑥, N495 ⑦⑨, N496 ⑤⑥, N497 ①③, N498 ③④⑥, N501 ②③⑤, N506 ①②, N265, N459, N463, N281, N324, N232, N204 ③ ở `plan.md` · `../2026-12-26-gop-y-v75/`: `lan-4.md` D2, `lan-5.md` mục 1 và 3, `lan-6.md` mục 3 và 5, `lan-7.md` mục 3 và 5 (lời muộn hơn thắng).

## 1. Đích

- **Tiến độ:** GV gõ điểm cả lớp như bảng tính. Mỗi HV × kỹ năng × tuần có một nhận xét và 0, 1 hoặc nhiều bài; bài là của cả lớp, của nhóm đã tích, hoặc riêng một HV.
- **Báo cáo:** mở tab là viết được ngay: chọn phần, chọn HV, viết, sang HV kế. Đủ dữ liệu ý thức và Case để tham khảo.

**Cách làm.** Tiến độ: giữ bảng `bai_tren_lop`, thêm một bảng nhỏ cho bài chung, một đường ghi theo lô, một đường Hoàn tác; Hồ sơ HV đọc như cũ. Báo cáo: không viết form mới; tách ruột của `PanelVietBc` ra dùng chung, tab vẽ thẳng tại chỗ, Công việc và Theo dõi vẫn mở khung 720.

| | 42d-1 Tiến độ | 42d-2 Báo cáo |
|---|---|---|
| Nhánh | `claude/dot-42d-1-tien-do` | `claude/dot-42d-2-bao-cao`, cắt từ main sau 42d-1 |
| Việc | 1 đến 6 | 7 đến 10 |
| Migrate | **có**, chỉ thêm (câu ①), thử trên bản chép `mig.sqlite` | không |
| Quyền | không đổi (`cotCua`) | không đổi; ý thức lọc chặt hơn đường đang có |

- **Model:** Opus 5.6 · high. **Phương án B:** Sonnet 5.6 · xhigh. Cả hai PR: `/code-review high`.
- **Phải vào main trước:** **42b** (chung `TabHocVienLop.tsx`, `ClassOverviewPage.tsx`, `DauTrangLop.tsx`, `index.css`), 39a-2 (khung 720), 39g (T6, T7), 40b (khung Vi phạm bốn tầng), 41c.
- **Không chạy cùng lúc:** 42b, 42e, 43a, và phiếu nào đụng `migrate.ts`, `TabBaoCaoPh.tsx`, `Filters.tsx`.
- **Khung:** màn 8, `thiet-ke/v75/y/b-3-tien-do.js|.css`, `b-3-bao-cao.js|.css`. Trỏ chuột theo 39g, không theo `lan-6.md`, `lan-7.md`.

## 2. Hiện trạng đã kiểm

- Nhận xét đang nằm trong từng bài, nên hai bài là hai nhận xét. Bài chung chỉ là các dòng trùng tên. Chưa lưu được "không làm bài"; bài chỉ có tên bị từ chối (`docThan`). Ghi cả lớp là n request.
- Bản chép 25/12: 148 dòng ở 11 lớp, 133 có nhận xét, 65 bài không điểm, 82 bài thang 40. 28 nhóm (118 dòng) trùng tên từ 2 HV trở lên. Chỉ 3 ô (HV × kỹ năng × tuần) có hơn một nhận xét.
- `GET /classes/:id/chu-da-ghi` đã đọc vi phạm, xử lý, Case của cả lớp bằng 4 câu; web không còn gọi từ N204 ③.

## 3. Bảng tệp

| Tệp | Làm gì |
|---|---|
| **Thêm** `server/src/migrate/prDot42d.ts`; `migrate.ts`, `schema.sql` | Bảng `bai_chung`, hai cột |
| `shared/domain/baiTrenLop.ts` | Đọc số vừa gõ, chọn HV được điền, gộp nhận xét |
| **Thêm** `server/src/classes/ghiTienDo.ts`; `tienDoLop.ts`, `students/baiTrenLop.ts`, `routes/index.ts` | Ghi lô, Hoàn tác, đọc |
| `students/xoaHocVien.ts` (chỉ kiểm), `classes/xoaKetThucLop.ts`, `platform/xoaTaiKhoan.ts` | Thêm `bai_chung` |
| `web/src/modules/classes/TienDoLop.tsx`, **thêm** `LuoiTienDo.tsx`; `ui/Filters.tsx`; `students/TienDoTrenLop.tsx`, `hoSo/DiemKyNang.tsx` | Lưới, thanh tuần, chữ "không làm" |
| `server/src/classes/chuDaGhi.ts`, `dongHocVien.ts`, `shared/domain/chuDaGhi.ts` | Tham khảo ý thức, Case |
| `web/src/modules/classes/TabBaoCaoPh.tsx`, **thêm** `VietBc.tsx`; `index.css` | Ruột dùng chung, tab mới |
| **Thêm** `server/src/tests/{prDot42d1,prDot42d2}.tests.ts` (cuối `run.ts`), `shared/i18n/en/dot42d.ts` | Phép kiểm, bản Anh |

## 4. Các việc

**KIỂM** = `npm run build:server && PISA_CHI_TEP=prDot42d1 node dist-server/server/src/tests/run.js` (42d-2: `prDot42d2`). Đỏ trước là thấy đúng tên phép trong "KHÔNG ĐẠT"; xanh là "0 KHÔNG ĐẠT", mã thoát 0. Đổi web thì thêm `tsc` của web.

### PR 42d-1

#### Việc 1 · Migrate
- [ ] `bai_chung`: `id, class_id, skill, tuan, ten, kieu ('diem'|'band'|'khong'), thang, ghi_boi, ghi_luc, sua_boi, sua_luc`, chỉ mục `(class_id, tuan)`. `bai_tren_lop` thêm `bai_chung_id REFERENCES bai_chung(id)`, `khong_lam INTEGER NOT NULL DEFAULT 0`; chỉ mục duy nhất `(bai_chung_id, student_id) WHERE bai_chung_id IS NOT NULL`. `ten_bai`, `thang` ở dòng HV vẫn ghi, để Hồ sơ HV không phải nối bảng.
- [ ] `migratePrDot42d(conn, applied)`, đặt SAU `migratePrTienDoLop`: nhóm cũ cùng lớp, kỹ năng, tuần, tên, kiểu, thang có từ 2 HV thì tạo một bài chung và gắn id. Một HV có hai dòng trùng: gắn dòng id nhỏ, dòng kia là bài riêng. Không đổi giá trị nào đang có.
- [ ] `xoaKetThucLop.ts`: xoá `bai_chung` của lớp, sau `bai_tren_lop`. `xoaTaiKhoan.ts`: thêm hai cột người ghi, người sửa; sửa số đếm ở `xoaDuLieu.tests.ts`.
- [ ] **Phép đỏ** `42d1-1`: 3 HV cùng "Test 5" /40 → 1 bài chung, 3 dòng có id; HV thứ tư tên khác → `bai_chung_id` null; chạy lần hai `applied` rỗng, số dòng không đổi. Trên bản chép `mig.sqlite`: 28 bài chung, 118 dòng gắn (lệch thì ghi số thật), tổng `diem`, `nhan_xet` trước = sau.
- [ ] KIỂM xanh. Commit `42d: bảng bài chung`.

#### Việc 2 · Hàm thuần
- [ ] `docDiemGo(s: string, kieu: 'diem' | 'band', thang: number | null): { gt: number | '-' | null; loi: string | null }`: "8", "8/10", "8,5", "7." đọc được; band "65" = 6.5; "-" = không làm; rỗng = null. Lỗi: "0 đến 10", "0 đến 9, bước 0.5". Dùng `kiemBand` sẵn có.
- [ ] `chonDien(o: { hv: number; gt: unknown }[], moi: unknown, tich: ReadonlySet<number>, de: boolean): { ghi: number[]; conLai: number[] }`: không tích thì chỉ ô trống; có tích thì đúng các HV đó, cả HV đã có; đã đúng số đó thì không vào danh sách nào; `de` thì ghi hết phần còn lại. Nhận xét gọi với `tich` chỉ để giới hạn HV, vẫn chỉ điền ô trống.
- [ ] `gopNhanXet(ds: readonly { nhanXet: string | null }[]): string`: nối các nhận xét khác rỗng bằng xuống dòng, bỏ dòng trùng.
- [ ] **Phép đỏ** `42d1-2a`: `7,5`→7.5 · `7/10`→7 · `7.`→7 · `07`→7 · `11` thang 10 → lỗi "0 đến 10" · `7/40` thang 10 → lỗi · band `65`→6.5, `6`→6, `6.3`→lỗi · `-`→'-'. `42d1-2b`: 5 HV (8, 7, trống, trống, 8), gõ 8 → `ghi` 2 HV trống, `conLai` 1 HV (điểm 7); tích HV điểm 7 → `ghi` đúng HV đó.
- [ ] KIỂM xanh. Commit `42d: đọc điểm gõ, chọn HV điền`.

#### Việc 3 · Ghi lô và Hoàn tác
- [ ] `POST /classes/:id/tien-do/ghi` → `ghiLoTienDo(p, classId, body)`, `body = { skill, tuan } &` một trong: `{ viec: 'bai', id?, ten, kieu, thang, hv? }` (thêm / sửa bài; có `hv` thì là bài riêng của các HV đó) · `{ viec: 'xoa-bai', id }` hoặc `{ viec: 'xoa-rieng', dong }` · `{ viec: 'diem', bai | dong, o: { hv, gt, moc }[] }` · `{ viec: 'nhan-xet', o: { hv, chu, moc }[] }`. Trả `{ luot, ghi: number[], bo: { hv, nguoi, luc }[], bai, baiChung }`.
- [ ] Kiểm: quyền `cotCua(...)`.`ghiDuoc`, HV của lớp (như `coLop`, một câu cho cả lô), tuần không ở tương lai, thang, band, độ dài. Tối đa một dòng một HV trong `o`.
- [ ] **Đụng độ:** `moc` = `suaLuc ?? ghiLuc`, null = ô trống. Một ô lệch mốc: 409 `{ xungDot, o, nguoi, luc }` như N265. Cả lô: ô lệch vào `bo`, ô khác vẫn ghi, web nói "n HV vừa được {tên} sửa".
- [ ] **Một nhận xét:** ghi vào dòng đang mang nhận xét; chưa có thì dòng không bài. Ô cũ có nhiều nhận xét: chữ gộp vào một dòng, dòng kia để trống. Xoá điểm hoặc xoá bài mà dòng còn nhận xét: chỉ bỏ phần bài, giữ dòng.
- [ ] Sửa tên bài chung: cập nhật dòng HV bằng một câu. Đổi thang thấp hơn điểm đã có: 400 "n HV có điểm trên {thang}", không lưu.
- [ ] **Nhật ký:** `writeAuditLo` với `bai_tren_lop.them|sua|xoa` cho từng HV (Lịch sử HV như cũ), cộng một dòng `tien_do_lop.luot` (entity class) giữ ảnh trước và sau. Cả lô một `tx`, dòng mới ghi bằng `chenNhieuDong`.
- [ ] `POST /classes/:id/tien-do/hoan-tac { luot }` → `hoanTacLuotTienDo`: chỉ người ghi lượt đó, còn quyền ghi cột; ảnh lấy từ nhật ký, không tin web. Có ô đã đổi sau lượt: 409, không trả ô nào. Trả đủ người ghi, giờ cũ.
- [ ] `docThan`: nhận bài chỉ có tên (= đã làm) và `khongLam`. Ba đường cũ của Hồ sơ HV giữ nguyên, trừ một điều: `suaBaiTrenLop` đổi tên, thang, kiểu, kỹ năng hoặc tuần của một dòng thuộc bài chung thì gỡ `bai_chung_id` (thành bài riêng).
- [ ] **Phép đỏ** `42d1-3a`: 21 HV trống, gõ 8 → một request, 21 dòng, 21 nhật ký, 1 lượt; Hoàn tác → 0 dòng. Ghi đè 10 HV rồi Hoàn tác → đúng 10 số cũ, `ghi_boi` cũ. `42d1-3b`: người khác sửa 1 HV giữa chừng → `ghi` 20, `bo` 1; Hoàn tác sau khi có người sửa → 409. `42d1-3c`: GV Reading ghi Writing 403; GV lớp khác 403; HV lớp khác 400; GV khác Hoàn tác lượt của mình 403. `42d1-3d`: ô cũ hai nhận xét, sửa → đọc lại một chữ, Hoàn tác về hai dòng. Xoá bài chung có 5 điểm, 2 nhận xét → còn 2 dòng chỉ có nhận xét. Sửa tên một dòng ở Hồ sơ HV → `bai_chung_id` null, bài chung và HV khác không đổi.
- [ ] KIỂM xanh. Commit `42d: ghi cả lớp một lần, Hoàn tác theo lượt`.

#### Việc 4 · Đường đọc
- [ ] `tienDoLop` trả thêm `baiChung: { id, skill, ten, kieu, thang, sua }[]`, mỗi bài có `baiChungId`, `khongLam`, và `truocBai`, `truocLop` của tuần trước (câu cũ đổi thành `tuan IN (?, ?)`). `ganNhat` như nay. `dsBaiTrenLop` trả `khongLam`.
- [ ] **Phép đỏ** `42d1-4`: bài chung chưa HV nào có điểm vẫn trả về; tuần trước có bài → `truocBai` đúng, không lẫn vào `bai`; số câu của đường tăng đúng 1.
- [ ] KIỂM xanh. Commit `42d: đọc bài chung và tuần trước`.

#### Việc 5 · Lưới Tiến độ
- [ ] **Thanh tuần:** tách phần vẽ `gon` của `WeekPicker` thành `ThanhTuan({ tuan, onTuan, toiThieu?, toiDa? })`, `WeekPicker` gọi lại nó. Tiến độ dùng `ThanhTuan` với `?tuan=`, chặn tuần tương lai. Không gọi `resolveWeek`: xem tuần không được tạo dòng `report_periods`.
- [ ] **Thẻ kỹ năng:** cả ô là nút, gồm dòng tên GV; mở sẵn kỹ năng của mình. "Mọi kỹ năng" là bảng xem. Hàng Học đến đâu: ô có viền, "+ Bài" cùng hàng (giữ `OLopTaiCho`, 409 của nó).
- [ ] **Cột** bằng CSS theo `lan-6.md` mục 5: ô tích 4 % · HV 20 · mỗi bài 14 · Bài riêng 24 (chưa có: 18) · Nhận xét 36. Mỗi cột có bề ngang tối thiểu; từ 4 bài thì kéo ngang, cột tên đứng yên.
- [ ] **Ô điểm:** chọn cả số ngay lúc `mousedown` / `focus`, không `setTimeout`. Rời ô là ghi. Enter, ↑ ↓ sang HV kế; ← → sang bài bên; Esc trả số cũ. Sai thang: viền đỏ, giữ số, không ghi, Enter không rời ô. Nút "–" chỉ hiện khi đang ở trong ô. Bài không điểm: ô tích.
- [ ] **Hàng Cả lớp / n HV:** "/10" đứng sẵn; Enter đứng yên; số ở lại trong ô. Ngay dưới ô: "✓ 21 HV · Hoàn tác" và "Ghi đè 10 HV"; mọi HV đã có: "33 HV đã có" + Ghi đè. Ô nhận xét chung cùng cách. Sửa một HV sau đó thì Hoàn tác chung mất.
- [ ] **Hộp bài** (`HopBai`, thay `HopChonBai`): tên · điểm / band / không điểm · thang; bấm tên bài là sửa, có Xoá (Hoàn tác). Đang tích HV thì "+ Bài" tạo bài riêng cho các HV đó. Bỏ `DaiGhi`, `ONhap`.
- [ ] Tuần trước: chữ nhạt ở dòng đang đứng. Vai chỉ đọc: không ô nhập, không ô tích.
- [ ] Gõ thêm lúc đang gửi không mất chữ: ô chữ dùng `taoOLuu`. Lỗi mạng: số còn trong ô, "Chưa lưu, thử lại". Rời trang khi còn chữ chưa lưu: `useChanRoiNhap`.
- [ ] **Phép đỏ** `42d1-5a` (đọc mã): `LuoiTienDo` không có `setTimeout` quanh `.select(`; `TienDoLop` không gọi `resolveWeek`, không còn vòng gọi `/bai-tren-lop` theo HV. `42d1-5b`: `do-thang-cot.mjs` với `HEP=1` (mở hẹp rồi kéo rộng; 40c thêm, chưa có thì thêm ở đây) ở 1280, 1440, 1920, sáng và tối, 1 bài và 4 bài: 0 ô chồng chữ. Dán kết quả vào PR.
- [ ] KIỂM xanh, tsc sạch. Commit `42d: lưới gõ điểm cả lớp`.

#### Việc 6 · Hồ sơ HV và chốt PR
- [ ] `KetQuaBai`: "–" khi không làm, "✓" khi bài không điểm. Khung điểm Hồ sơ HV (`DiemKyNang`, `BieuDoHaiDuong`) giữ nguyên (`lan-7.md` mục 1); biểu đồ bỏ qua dòng `khongLam`. `FormTienDo` giữ.
- [ ] Phép cũ: `prTienDoLop` (TDL-1 đến 7, sửa phần hình), `prSvBaiLop`, `prSvBaiLop2`, `prDot14`, `prDich`, `prRa27Quyen`, `xoaDuLieu`, `hoSoHocVien`, `prOv15g`. Đo mục 7. Gộp main, `npm run check` một lần, `/code-review high`, `/ponytail-review`.
- [ ] `khop-khac.md`, `ban-giao-42d-1.md`. Commit `42d: Hồ sơ HV đọc bài mới`. Mở PR nháp.

### PR 42d-2

#### Việc 7 · Dữ liệu tham khảo
- [ ] `chuDaGhiLop`: `ChuDaGhi` thêm `id`; `ChuDaGhiEm` thêm `bac`. Vi phạm lấy khi xảy ra HOẶC có lần xử lý `done` trong kỳ (nối `measure_violations`, cùng câu), kèm cách xử lý. Bậc đọc một lần `trangThaiYThuc` cho cả lớp.
- [ ] **Quyền:** `bac`, vi phạm, xử lý chỉ trả cho HV trong `emXemYThuc` (xuất từ `dongHocVien.ts`). BPXL, người ngoài lớp được giao viết hộ: không nhận. Case vẫn theo luật đang có của đường này.
- [ ] **Phép đỏ** `42d2-7a`: vi phạm 28/08 xử lý 03/09, đợt tháng 9 → có mặt, kèm "RP1"; vi phạm và xử lý đều trong tháng 8 → không. `42d2-7b`: người viết hộ ngoài lớp → không có `bac`, vi phạm; GVCN → có. 1 HV và 40 HV cùng số câu.
- [ ] KIỂM xanh. Commit `42d: tham khảo ý thức theo kỳ`.

#### Việc 8 · Tách ruột form
- [ ] Từ `PanelVietBc` tách sang `VietBc.tsx`: hook `useVietBc(...)` (form từng HV, gộp 1,5 s, `moc` 409, Tải lại, đẩy lưu khi đổi HV hoặc ẩn trang) và `<RuotVietBc>` (danh sách HV, `FormEm`, `LichSuO`). `PanelVietBc` còn khung 720 và chân. Chuyển mã, không viết lại.
- [ ] Sửa các phép đọc mã theo tên tệp: `prBaoCaoPh`, `prDich`, `prDot34`, `prS4LamThay`, `thanhPhanChung`.
- [ ] **Phép đỏ** `42d2-8` (đọc mã): `VietBc.tsx` có đúng một chỗ `api.put` tới `/bao-cao-ph`, `TabBaoCaoPh.tsx` không có; `PanelVietBcViec` và `PanelTheoDoiBc` vẫn qua `PanelVietBc`. Phép cũ xanh.
- [ ] KIỂM xanh, tsc sạch. Commit `42d: tách ruột form báo cáo`.

#### Việc 9 · Tab Báo cáo
- [ ] **Đầu:** chọn đợt · hạn (`DongHan`, người quyết đợt sửa được) · "Bạn còn n phần" · bên phải Đặt nhanh, Xuất, ⋯ (+ Đợt, Sửa, Bỏ / Khôi phục đợt).
- [ ] **Thẻ phần:** cả ô là nút đổi phần: tên, n/m. Tên người viết là nút riêng nằm trên (`ONguoiViet`, không viết lại), bấm tên không đổi phần. Đổi phần thì đẩy lưu trước.
- [ ] **Thân:** trái là danh sách HV có ô tìm, ✓ đủ, "Nháp", "Không báo cáo", tên người viết riêng; phải là form. Tên trong đầu form đổi người riêng HV đó. "Lưu, sang HV kế"; hết HV thiếu thì sang phần kế của mình. `?viet=1` mở đúng phần, HV đầu còn thiếu.
- [ ] **Tham khảo** trên các tiêu chí. Chung: Ý thức (bậc), Vi phạm trong kỳ (ngày · nội dung · cách xử lý), Xử lý (ngày · lời ghi); điểm MT như nay. Kỹ năng: Case của đúng kỹ năng, bấm mở `NganCase`. Không có gì thì không vẽ dòng, trừ "Không có bậc". Chỉ để đọc: không nút Chèn (N204 ③).
- [ ] Bấm một vi phạm mở khung Vi phạm của HV (khung của 40b, ruột `StudentYThucSection`). Ở Công việc, form đã nằm trong khung: thay ruột khung, có Quay lại, không khung chồng khung.
- [ ] **Người quyết đợt:** ô tích ở danh sách HV, thanh dưới đáy như nay (Không báo cáo cả HV / từng kỹ năng, Khôi phục, "Cần báo cáo dù không học").
- [ ] **Phép đỏ** `42d2-9a` (đọc mã): tab vẽ `RuotVietBc`, không `KhungPanel`; nút tên người viết không nằm trong nút đổi phần; `chu-da-ghi` gọi một chỗ, không theo HV. `42d2-9b`: hàm thuần `keTiepBc(phan, em, du): { phan, em } | null`: còn HV thiếu → HV kế; hết → phần kế của mình; hết cả → null; HV người khác viết riêng bị bỏ qua.
- [ ] KIỂM xanh, tsc sạch. Commit `42d: viết báo cáo ngay tại tab`.

#### Việc 10 · Chốt PR
- [ ] Phép cũ: `prBaoCaoPh,prDot32b,prLg13,prN83Bc,prN281,prN298Han,prDot18a,prBanGiaoGv,prDot14,prDot34,prDich,prS4LamThay,thanhPhanChung`. Đo cột như Việc 5 ở 1280, 1440, 1920. Gộp main, `npm run check` một lần, `/code-review high`, `/ponytail-review`.
- [ ] `khop-khac.md`, `ban-giao-42d-2.md` ("Để bấm thử cuối": GV bộ môn, GVCN, người viết hộ, Head, Admin, TVV, lớp thường Progress). Commit `42d: chốt`. Mở PR nháp.

## 5. Thao tác cũ → mới

| Thao tác cũ | Mới | Theo |
|---|---|---|
| Chọn bài rồi gõ lần lượt từng HV, mỗi HV một nhận xét theo bài | Lưới gõ thẳng, một nhận xét một HV | N496 ⑤ |
| Hai nhận xét cũ ở hai bài | Hiện nối dòng; sửa thì gộp, Hoàn tác được | N496 ⑤ |
| ‹ Tuần › riêng của Tiến độ, "Xem W2 DEC" | Thanh tuần của Test; link tuần gần nhất còn | N497 ③ |
| Học đến đâu, sửa / xoá bài, sửa tuần cũ, Lịch sử, Dịch, ghi ở Hồ sơ HV | Giữ nguyên | K11 |
| Bảng HV × phần, bấm ô mở khung viết | Thẻ phần + danh sách HV + form tại chỗ | N494 ⑥, câu ③ |
| Tích nhiều HV để Không báo cáo | Ở danh sách HV | K11 |
| Đặt nhanh, Cả n tiêu chí, Như đợt trước, sửa điểm, Ghi điểm, đổi người cả cột / từng HV, Excel, PDF, Chỉ tiếng Anh, Dịch, Lịch sử ô, form chỉ đọc, bản màn nhỏ | Giữ nguyên | N495 ⑨, K11 |

## 6. Năm chỗ dễ sai

1. Gõ nhanh sau khi bấm ô thì mất chữ số đầu. → `42d1-5a`, bấm thử gõ "85" liền tay.
2. Hoàn tác chung xoá mất số người khác, hoặc chính mình, vừa sửa. → `42d1-3b`.
3. Xoá bài làm mất nhận xét của HV. → `42d1-3d`.
4. Vi phạm lộ cho người viết hộ, BPXL. → `42d2-7b`.
5. Đổi phần hoặc đổi HV lúc đang gõ làm mất chữ báo cáo. → phép cũ `prBaoCaoPh`, `42d2-8`, bấm thử.

## 7. Tốc độ + compute

- `GET /tien-do`: trần 9 câu, đo lại; thêm đúng 1 câu (bài chung). Dòng đọc nay 7 đến 8, trần 16: tuần trước làm tăng, đặt trần = số đo + 8.
- `POST /tien-do/ghi`: 40 HV một request, số câu không theo số HV; trần = số đo + 3, thêm vào `tocDoDuong.ts`. Trước: 40 request. Sau lưu vẽ từ phần trả về, 0 GET.
- `GET /bao-cao-ph` (14 đến 17 câu), `/phan` (15 đến 17): không đổi. Mở tab: thêm một `/phan` và một `/chu-da-ghi`; đổi HV: 0 request; đổi phần: một `/phan`.
- `/chu-da-ghi?dot=`: trần 11 câu; bậc ý thức thêm vài câu cố định, đặt lại = số đo + 2. Đo dòng đọc bằng `scripts/do-doc/`. `/my-work`: không đổi.

## 8. Câu cần PTA quyết

| # | Câu | Khuyến nghị; khi chưa có trả lời thì làm theo |
|---|---|---|
| ① | Phiếu ghi chưa rõ có cần migrate. Thêm bảng `bai_chung` và hai cột? | Có, chỉ thêm. Thiếu thì cột bài mất khi chưa ai có điểm, không phân biệt bài chung với bài riêng, không lưu được "–" |
| ② | Ô cũ có nhiều nhận xét (3 ô) | Không tự gộp lúc migrate; hiện nối dòng, gộp khi GV sửa |
| ③ | Khung bỏ bảng tổng HV × phần của Báo cáo | Theo khung: thẻ n/m và dấu ở danh sách thay được; Theo dõi báo cáo vẫn có bảng |
| ④ | Khung không vẽ ô tích nhiều HV ở Báo cáo | Giữ, chỉ hiện với người quyết đợt |
| ⑤ | Tham khảo có hiện cả khi viết từ Công việc? | Có: một form chung, cùng quyền |

**PTA 26/12:** mọi câu theo khuyến nghị. Migrate chỉ thêm, PTA thử hai lần trên bản chép trước khi gộp.

## 9. Lời giao

Hai phiên, lần lượt. Phiên 42d-2 dán cùng đoạn dưới, đổi: `42d-1` → `42d-2` · nhánh `claude/dot-42d-2-bao-cao` · "42b, 39a-2, 39g, 40b, 41c" → "42d-1" · "Việc 1 đến 6" → "Việc 7 đến 10".

```text
Bạn làm phần 42d-1 của Đợt 42 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt. Chủ SP đang đi vắng: đừng hỏi, chỗ chưa rõ ghi [XM] rồi làm tiếp.
1. `git fetch`, tạo nhánh `claude/dot-42d-1-tien-do` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/42d-tien-do-bao-cao.md` và các PR 42b, 39a-2, 39g, 40b, 41c. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `ke-hoach.md` cùng thư mục, mục 3 và phiếu 42d; rồi `42d-tien-do-bao-cao.md`: các mục đầu, dòng "PTA" ở cuối mục 8 nếu có (thắng khuyến nghị), và đúng phần của bạn: Việc 1 đến 6. Không làm phần khác. Số dòng có thể đã lệch: tìm theo tên hàm.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn màn 8. Khung quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Có migrate thì thử trên bản chép của `D:\Github\pisa-mig\mig.sqlite` (chép ra scratchpad trước, bản gốc chỉ đọc). Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `ban-giao-42d-1.md` cùng thư mục (có mục "Để bấm thử cuối") và `khop-khac.md`; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, kết quả đo cột, dòng cuối của check. Rồi dừng, không tự gộp.
Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```
