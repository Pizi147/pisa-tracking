# Đợt 27 · Gom các lỗi và chỉnh nhỏ (N422, N432, N433, N434 phần lý do, và lỗi tìm ra ở Đợt 25)

**Mục tiêu:** sửa một lượt các chỗ đã rõ cách làm, một nhánh, một check, một PR.

**Trạng thái:** kế hoạch xong 24/12 tối. Chủ SP tự gửi lời giao sang phiên cloud ở account khác (N436).

## Đọc trước

1. `CLAUDE.md` (luật cứng K1–K30), sổ tay `docs/pta/so-tay.md` nhóm B, D, E.
2. `plan.md`: `grep -nE "^\| N(71|204|238|280|333|391|411|413|422|430|432|433|434|436) " plan.md`.
3. Tệp này. Số dòng lấy ở main `a94c6e0c3`; main đã đi tiếp, nên **tìm theo tên hàm và theo chữ**, đừng tin số dòng.

## Phiên

- Nhánh `claude/dot-27-sua-gom` từ `origin/main` mới nhất. Opus 5.6, effort high. Phương án B: Sonnet 5.6, effort high.
- Mỗi việc dưới đây một commit. Làm theo thứ tự 1 → 10.
- Phiên này không nhắn được cho PTA Plan. Chỗ nào không rõ thì chọn cách ít đổi nhất, ghi vào `ban-giao-dot-27.md` (cùng thư mục này) mục "Chờ PTA", rồi làm tiếp việc khác.
- Skill: `karpathy-guidelines`; `ponytail` full cho máy chủ, lite cho giao diện; `thiet-ke` loại A (sửa nhỏ, không cần mockup).

## Tệp không được sửa

Ba phiên khác đang giữ, sửa vào là xung đột:

- N430: `server/src/classes/lienPhongBan.ts` (trừ Việc 10), `web/src/ui/ONgay.tsx`, `web/src/ui/LichNho.tsx`, `ChuyenLopPanel.tsx`, `HanMacDinhAdmin.tsx`, `viecSeGiao.ts`, `shared/domain/sos.ts`, `phanCongGv.ts`, `tuyenLe.ts`, `cauHinh.ts`, `server/src/migrate.ts`.
- N427: `PanelViecNhap.tsx`, `HangMucAdmin.tsx`, `DanhSachViec.tsx`, `tongQuan.ts`.
- N426: `TongHopTestSos.tsx`, `tongHop.ts`, `BangLuotPanel.tsx`, `phanTich/dungChung.tsx`, `phanTich.ts`, `bangLuot.ts`, `tocDoDuong.ts`.

`web/src/index.css` được sửa đúng một dòng ở Việc 8. Tệp dùng chung (`shared/i18n/en.ts`, `server/src/tests/run.ts`) chỉ thêm dòng đăng ký.

Không làm trong đợt này: câu "Không có việc nào khớp bộ lọc" hiện ngay khi vừa xong việc (thuộc tệp của N427); phép kiểm GG-3 (đã có PR 3428); phần GVCN chọn bước phối hợp của N434 (chưa duyệt cách làm).

## Tốc độ + compute

- Không thêm request nào khi mở màn. Không thêm câu SQL trong vòng lặp.
- Việc 2 thêm hai cột vào đúng câu đang có của `milestonesOf`, không thêm câu.
- Việc 3 lọc trên kết quả đã đọc.
- Việc 9 đọc lịch hiện có một lần trong giao dịch đang mở.
- `/my-work` không đổi số câu. Trần ở `server/src/tests/tocDoDuong.ts` giữ nguyên.

## Dễ vấp nhất

1. Việc 1: lịch sử cũ có bốn mã lý do. Bỏ nút chọn nhưng không được làm mất chữ của lý do cũ.
2. Việc 5: hoàn tác một lần SỬA phải trả về bản trước, không được xoá lần ghi.
3. Việc 6: Hoàn tác không được trả bài mà sau đó đã có người chuyển đi chỗ khác.
4. Việc 9: `hoanTac` chạy trước khi ghi lại, nên lịch hiện có phải đọc TRƯỚC `hoanTac`.

---

## Việc 1 · Lý do bỏ bước phối hợp SOS: tự gõ (N434)

Chủ SP: "trong phần lý do bỏ bước phối hợp SOS, để tự nhập, không chọn".

**Tệp web:** `web/src/modules/yThuc/BangPhoiHop.tsx` (`FormBo`), `web/src/modules/congViec/KhoiEmBaoPh.tsx` (`BoViec`), `web/src/modules/yThuc/PhoiHopSosSection.tsx` (`RemoveCoordinationForm`).

- Bỏ hàng bốn nút. Còn một ô chữ nhãn "Lý do", bắt buộc, con trỏ nằm sẵn trong ô.
- Tiêu đề hộp `BoViec`: "Đề nghị bỏ" / "Bỏ việc" (bỏ đuôi "· chọn lý do"); nơi truyền `tieuDe` riêng giữ nguyên.
- Nút gửi mờ khi ô trống hoặc `kiemGhiRoKhac(chu)` báo lỗi; câu lỗi hiện dưới ô khi đã gõ.
- Enter gửi, Esc đóng, đóng khi đang có chữ thì hỏi như nay (`daSua`).
- Gửi lên: `reasonCode: 'other'` + `reasonText`; đường `/y-thuc/bao-ph/:id/bo` là `lyDo: 'other'` + `lyDoKhac`.

**Tệp máy chủ:** `kiemLyDoBo` (`server/src/yThuc/phoiHop.ts`), `boViecBaoPh` (`server/src/yThuc/baoPhTvv.ts`).

- Vẫn nhận bốn mã cũ. Câu lỗi 'Lý do "Khác": …' đổi thành 'Lý do: …'.
- Chỗ HIỆN: mã `other` có chữ thì hiện đúng chữ đã gõ, không có chữ "Khác" đứng trước; mã cũ hiện nhãn cũ. Viết một hàm dùng chung ở `shared/domain` rồi thay ở: `deNghiBo.ts`, `phoiHop.ts` (`removeReasonLabel` và chỗ báo gần cuối tệp), `baoPhTvv.ts` (`baoTheoDoi`), `tuyen.ts` (hai chỗ), `BangPhoiHop.tsx` (hai chỗ), `PhoiHopSosSection.tsx`.

**Không đụng:** `CaseSosControls`, `TheYeuCau`.

**Phép kiểm** (`server/src/tests/prDot27.tests.ts`):
- `D27-1a` bỏ với lý do gõ tay: lưu đúng chữ; thẻ duyệt của Head, tuyến, bảng Phối hợp đều hiện đúng chữ đó, không có "Khác".
- `D27-1b` dòng cũ mang mã khác `other` vẫn hiện nhãn cũ.
- `D27-1c` lý do trống hoặc chỉ khoảng trắng → 400, dữ liệu không đổi.
- `sosV3.tests.ts` phần kiểm bốn mã giữ nguyên, vẫn đạt.

## Việc 2 · Lịch sử Case ghi tuần HV thi, bỏ chữ "trượt lại" (N433)

Chủ SP: "Ghi kèm cả tuần gốc nếu có thể, gọn gàng thôi, và đừng dùng từ 'trượt lại'".

- `milestonesOf` (`server/src/cases/cases.ts`): thêm hai trường `tuanThi` và `tuanGoc` cho mốc `opened` và `repeat`. `tuanThi` lấy bằng `tuanKnSql(...)` (`server/src/fasttrack/mt0.ts`) theo đúng kỹ năng của Case (`COALESCE(category, topic)`); `tuanGoc` lấy từ `assessment_attempts.tuan_goc_id`, chỉ trả khi khác `tuanThi`. `occurredOn` và thứ tự dòng giữ nguyên.
- `CasePanel.tsx`: dòng mốc ghi **"Chưa đạt tiếp ở MT3 · W2 NOV (gốc W1 NOV)"**. Không có tuần gốc khác thì "Chưa đạt tiếp ở MT3 · W2 NOV". Mốc không gắn lượt thi thì ghi ngày như cũ. Mốc `opened` dùng cùng cách ghi tuần. Tuần đổi ra mã bằng hàm sẵn có (`tuanLich`).
- Chữ "trượt lại" người dùng thấy, đổi hết:

| Chỗ | Chữ mới |
|---|---|
| `shared/domain/cases.ts` `MILESTONE_KIND_LABEL.repeat` | Chưa đạt tiếp |
| `CasePanel.tsx` `MILESTONE_TITLE.repeat` | Chưa đạt tiếp |
| `cases/ThaoTacCase.tsx` câu trợ giúp | … MT sau vẫn chưa đạt thì có Case mới nối Case này. |
| `phanTich/HieuQuaPa.tsx` câu trợ giúp | … Case chưa đạt tiếp thì PA cũ hiện ở hàng mức mới. |

- Bản Anh đi theo (`shared/i18n/en/d.ts`, `en/sotPhanTich.ts`): "Still below target".
- Chú thích trong code và tên phép kiểm có chữ này: để nguyên. Chữ "Trượt" đứng riêng (môn trượt, chip) giữ.

**Phép kiểm:** `D27-2a` HV thi bù kỹ năng Speaking ở tuần khác tuần gốc → mốc trả đúng hai tuần. `D27-2b` W1 / W2 lấy tuần của Writing. `D27-2c` không dời thì `tuanGoc` là null. `D27-2d` không còn chuỗi "rượt lại" trong `t('…')` ở `web/src` và `shared`.

## Việc 3 · Việc Trao đổi với PH đã xong: việc nào ra việc nấy (N422)

`noiDungDaBao` (`server/src/yThuc/baoPhTvv.ts`): sau `.filter(thayNoiDung)`, chỉ giữ dòng có `loaiHang(r)` bằng `loaiHang` của dòng `id`. Còn dưới hai dòng thì trả `[]` như nay. Không đổi dữ liệu.

**Phép kiểm:** `D27-3a` hai việc khác loại ghi chung một lần (vi phạm + Meeting SOS) → mở từng việc chỉ thấy nội dung của việc đó. `D27-3b` hai việc cùng loại vẫn gộp (N238).

## Việc 4 · Hộp Lưu phân công nằm lạc ở góc trái màn

`web/src/modules/classes/TeacherAssignPanel.tsx`, chỗ `closest('[role="dialog"]')`: đó là lớp phủ kín màn của `KhungPanel`, mép trái bằng 0. Neo vào khung panel bên trong: `closest('[data-pn]')`; không có thì về cách cũ. Không sửa `KhungPanel` và `NoiNeo`.

**Kiểm:** ảnh 1440 và 1280: hộp nằm sát mép trái panel, không che panel, không ở góc màn. Mở từ trang hồ sơ lớp và từ Quản trị.

## Việc 5 · Sửa kết quả PA có Hoàn tác (K5)

`web/src/modules/cases/CapNhatTuan.tsx`: lần ghi mới đã có Hoàn tác, lần SỬA thì chưa.

- Trước khi gửi bản sửa, giữ lại thân dữ liệu của bản đang lưu (kết quả, quyết định, ngày, nhận xét, số buổi, dòng Tutor) đúng dạng `POST /followups/:id/sua` nhận.
- Sửa xong: hiện "Đã sửa kết quả · Hoàn tác". Bấm thì gửi lại thân cũ vào `/followups/<id lần ghi mới nhất của PA>/sua`. **Không** gọi `/hoan-tac` (đường đó xoá hẳn lần ghi).
- Chỉ đưa nút khi trả lại được trọn vẹn: cả bản cũ và bản mới đều không kèm Điều chỉnh, PA thay, Mini Test, Xin hỗ trợ, và lần sửa không làm Case đổi trạng thái. Các ca còn lại giữ như nay, ghi vào bàn giao.
- Máy chủ báo lỗi lúc hoàn tác thì hiện câu lỗi, không báo xong.

**Phép kiểm:** `D27-5a` sửa chữ rồi gửi lại thân cũ → dòng về y như trước (bỏ qua người và giờ sửa). `D27-5b` đổi "Đạt" thành "Chưa đạt" rồi gửi lại thân cũ → kết quả, hạn kỳ kế, dòng Tutor về như trước, PA không có thêm lần ghi nào. `D27-5c` có Mini Test → web không đưa nút (hàm thuần quyết định có nút).

## Việc 6 · Trả bài nhập nhầm về lớp cũ, điểm vẫn hiện ở hai hồ sơ (N432)

Chủ SP: "Trả về lớp cũ thì đúng nhưng vì cùng lộ trình nên vẫn cần hiển thị điểm số trong HS HV và HS lớp nhé".

Phiên này chỉ viết lệnh và phép kiểm trên dữ liệu demo. PTA chạy thử trên bản chép ở máy chủ SP.

**Tệp mới:** `server/src/ops/traBaiVeLopCu.ts` (logic), `runTraBaiVeLopCu.ts` (dòng lệnh); thêm script `tra-bai-ve-lop-cu` ở `package.json` theo mẫu `sua-lich-mt`.

- **Tìm bài:** lượt `kind = 'mock'`, chưa huỷ, đã có điểm và không còn kỹ năng nào chờ thi; gồm cả bài lịch sử nhập bù (`lich_su = 1`). Lớp lúc thi tính bằng `lopLucThi` (`server/src/phanTich/luatBai.ts`), khác `class_id` hiện tại.
- **Chỉ trả khi đủ:** lớp cũ còn trong kho; hai lớp cùng chương trình và cùng lộ trình; sau khi trả, bài vẫn hiện ở lớp mới qua `MT_THEO_EM_SQL`. Thiếu điều nào thì chỉ báo kèm lý do, không sửa.
- **Mặc định là chạy thử:** in số bài thường, số bài lịch sử, số bài chỉ báo theo từng lý do. Màn hình in mã bài và mã lớp, không in tên HV.
- `--lam` mới ghi: một giao dịch, đổi `class_id`, mỗi bài một dòng `audit_logs` với action riêng `attempt.tra_lop_cu` giữ lớp cũ và lớp mới, rồi `capNhatConOCho(ids)`.
- `--hoan-tac`: trả lại theo nhật ký đó, chỉ với bài mà lớp hiện tại vẫn đúng lớp lệnh đã đặt; bài khác thì báo và bỏ qua.
- Chạy lại lần hai không đổi gì. Có biến `TURSO_DATABASE_URL` hoặc thiếu `PISA_DB` thì từ chối trước khi mở kho, như `runSuaLichMt.ts`.
- Đọc `server/src/migrate/prVeLopLucThi.ts` làm mẫu, không sửa nó, không dùng chung tên action.

**Phép kiểm:** `D27-6a` bài thường và bài lịch sử đều về lớp cũ. `D27-6b` sau khi trả, điểm có ở hồ sơ HV, bảng điểm lớp cũ, và bảng điểm lớp mới (chỉ xem). `D27-6c` khác lộ trình, hoặc bài còn kỹ năng chờ thi → không đổi, có báo. `D27-6d` hoàn tác trả đúng; bài đã bị chuyển tiếp thì bỏ qua. `D27-6e` chạy hai lần, lần hai đổi 0. `D27-6f` số việc ở Công việc của GV hai lớp trước và sau không đổi.

## Việc 7 · Hai chỗ chữ và thứ tự

- `web/src/modules/test/keHoach/LopKeHoach.tsx`: lớp thiếu GVCN đang ghi tên chi nhánh ở chỗ GVCN. Đổi thành "Chưa có GVCN", cùng cột, chữ nhạt.
- `web/src/modules/students/hoSo/DuongToiTarget.tsx`: hai MT cùng tuần thì MT số nhỏ đứng trước. Thêm số MT vào kiểu `Moc`, so khi `iso` bằng nhau.

**Kiểm:** `D27-7` hàm sắp xếp (tách thuần) với MT4, MT3 cùng tuần; ảnh Kế hoạch Test có một lớp thiếu GVCN.

## Việc 8 · Bản Anh: chữ "Expand" bị bẻ hai dòng

`web/src/index.css`: cột cuối của `.hs-ca`, `.hs-ca-dau` đang cố định 34 px ở cả hai khung (thường và ≤ 1340 px). Đổi thành `var(--ca-mo, 34px)`, đặt `--ca-mo` đủ rộng ở luật `:root[lang=en] .hs-ca-bang` đang có. Bản Việt không đổi một pixel nào.

**Kiểm:** ảnh hồ sơ HV, bản Anh và bản Việt, 1440 và 1280.

## Việc 9 · Sửa Học tiếp làm lùi lịch thi thật

**Lỗi:** đặt Học tiếp kèm lịch thi, sau đó có người đổi lịch thi ở chỗ khác. Sửa Học tiếp (chỉ đổi Target hay tuần) thì lịch thi quay về ngày cũ.

**Chỗ sai:** `server/src/loTrinh/buocTiep.ts`, `apHocTiep` ghi lại `o.thiTiep` do web gửi nguyên từ lần trước.

**Sửa ở máy chủ, một chỗ:** trong `chonBuocTiep`, TRƯỚC khi gọi `hoanTac`, so lịch hiện có với lịch lần chọn trước đã đặt. Nếu `thiTiep` gửi lên bằng `thiTiep` của lần trước VÀ lịch hiện có đã bị đổi thì giữ lịch hiện có, không ghi lại. Người dùng gõ lịch khác lần trước thì ghi lịch mới. Lịch chưa ai đổi thì vẫn ghi lại như nay, vì `hoanTac` vừa trả về lịch trước đó.

**Phép kiểm:** `D27-9a` ca trên với lịch theo ngày. `D27-9b` với lịch theo tháng. `D27-9c` lịch chưa ai đổi → sửa Target xong lịch còn nguyên. `D27-9d` gõ lịch khác → ghi lịch mới. `D27-9e` sau 9a bấm Hoàn tác → lịch thi vẫn là lịch người kia đặt.

**Hai lỗi kèm, có vẻ đã sửa ở Đợt 25b.** Viết phép kiểm trước, đỏ mới sửa: `D27-9f` sửa Học tiếp không gửi tuần → tuần Bắt đầu giữ nguyên, kể cả khi có đổi lớp; `D27-9g` nút "Đổi" giữ Target, kỹ năng đăng ký và Số Mock Test (`giuHocTiep` ở `shared/domain/ketQuaThi.ts`).

## Việc 10 · Hạn việc Đổi GV sau Hoàn tác (chỉ khi N430 đã vào main)

Trước khi làm: `git fetch && git log origin/main --oneline | grep N430`. **Chưa có thì bỏ việc này**, ghi vào bàn giao, không chờ.

Lỗi: thêm một cặp đổi GV có hạn sớm hơn vào việc đang có, rồi Hoàn tác cặp đó; việc vẫn giữ hạn sớm. Sửa ở `dongBoNhanTinDoi` (`server/src/classes/lienPhongBan.ts`): bỏ cặp thì tính lại hạn từ ngày giao của các cặp còn lại theo đúng hàm hạn mới của N430. Hạn người dùng đặt tay thì giữ.

**Thêm 24/12 tối (PTA thử N430 trên bản chép):** việc Nhận thông tin · Chuyển lớp cũng vậy. Việc hạn 07/12 nhận thêm một HV thì hạn thành 27/12; Hoàn tác quyết định của HV đó thì hạn vẫn 27/12, việc quá hạn hết đỏ oan. Sửa: Hoàn tác thì trả hạn đúng như trước khi thêm HV (`raLenhCoHoanTac` / `hoanTacLenhTuanSau` ở `server/src/classes/hoanTacLenh.ts`). HV rời việc vì lý do khác thì vẫn giữ hạn như N430.

**Phép kiểm:** `D27-10a` thêm rồi hoàn tác → hạn về như trước, cả Đổi GV và Chuyển lớp. `D27-10b` hạn đặt tay không đổi.

## Phép kiểm còn thiếu của việc đã làm

Tính năng đã có trên main, chỉ thêm phép kiểm; tách hàm thuần nếu cần, không đổi giao diện:

- `D27-N391` nút "Đổi ngày" ở dải Sắp chuyển: có khi quyết định có lớp chuyển đến và còn huỷ được; Tạm dừng / Kết thúc thì không.
- `D27-N411` ô Overall SOS ghi phần thiếu và kỳ vọng của đúng lượt; điểm đã sửa sau đó thì không ghi phần thiếu.
- `D27-N413` ô Theo dõi hiện bốn người rồi "+n".

## Xong là gì

1. Mọi phép `D27-…` đạt; đăng ký ở `server/src/tests/run.ts`.
2. Gộp `origin/main` mới nhất, rồi check đầy đủ **trên chính máy cloud**:
   `npm ci` → `npm i --no-save --ignore-scripts @sqld/linux-x64` → `npm run check`, ghi log ra tệp. Đạt = EXIT 0, mọi bước kiem-* xanh, không có dòng "SQLD: BỎ QUA".
3. `kiem.mjs --tu 1280 --bo 63,19` trên tệp giao diện vừa sửa; dán kết quả vào mô tả PR. Phiên không có skill `thiet-ke` thì ghi "chưa chạy".
4. PR nháp vào `main`, tên "Đợt 27: gom sửa lỗi (N422, N432, N433, N434 lý do)". Mô tả có: bảng trước → sau từng việc · bảng `mã câu | trả lời | phép kiểm` theo `docs/pta/cau-hoi-logic.md` (K19) · số phép, số giây, EXIT · chú thích `ponytail:` · mục "Để bấm thử cuối".
5. `ban-giao-dot-27.md` cùng thư mục: làm gì, chưa làm gì, "Chờ PTA", cách chạy lệnh Việc 6.
6. Ảnh cả màn 1440 của Việc 1, 2, 4, 7, 8 lấy từ dữ liệu demo; không commit ảnh (K14), nêu đường dẫn và gửi chủ SP xem trong phiên.

**Không:** gộp PR, deploy, chạm dữ liệu thật, đổi `CLAUDE.md` / `DESIGN.md` / `plan.md`.
