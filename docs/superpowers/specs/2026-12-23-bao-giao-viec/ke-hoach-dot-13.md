# Kế hoạch Đợt 13 · Trả lời 19 mục nhỏ + hộp báo giao việc

> **Cho session code:** `karpathy-guidelines`, `ponytail` (full cho máy chủ, lite cho giao diện), `superpowers:systematic-debugging` khi tìm gốc lỗi. Việc giao diện gọi `thiet-ke` đầu tiên (loại A cho Nhóm 1, loại B cho Nhóm 2). Đọc luật N362–N367 trong `plan.md` (`grep -n "^| N36[2-7]" plan.md`) trước khi viết dòng code nào.

**Mục tiêu:** làm đủ các câu chủ SP trả lời chiều 23/12: ai sửa được lộ trình cũ, phải có Mô tả Case mới làm PA, Lưu trữ xếp theo lớp, và mỗi lần thao tác có giao việc thì người bấm biết trước việc gì, cho ai, hạn nào.

**Nền:** nhánh Đợt 12 `claude/dot-12-loi-nho-5634c3` (`63f1548ef`, PR 3269 chưa gộp, sửa chung `CasePanel`, `IntakePanel`, `DanhSachViec`, `TabTheoDoi`, `giaoViec.ts`). Khi PR 3269 vào main thì `git rebase --onto origin/main 63f1548ef` trước lúc chạy check đầy đủ. Opus 5.6 · high. Phương án B: Sonnet 5.6 · high. Một nhánh, một check, một PR.

**Hai nhóm:** Nhóm 1 làm ngay. Nhóm 2 làm nối ngay sau Nhóm 1: chủ SP đã duyệt v58 chiều 23/12, trả lời "Cả 11", nên làm đủ Việc 7, 8, 9.

## Luật làm việc

1. Không thêm luật (K1). Gặp chỗ hai cách hiểu: ghi "Cần chủ SP quyết" trong bàn giao kèm khuyến nghị, làm tiếp mục khác.
2. Việc sửa logic: viết phép kiểm đỏ trước. Việc hiển thị: chụp màn trước khi sửa.
3. Sửa ở hàm chung. Tìm mọi nơi gọi trước khi đổi.
4. Quyền: máy chủ là nơi chặn thật; web chỉ ẩn / hiện theo cờ máy chủ gửi. Không mở thêm quyền XEM cho ai trong đợt này.
5. Dữ liệu cũ: không migrate, không viết lại dữ liệu cũ. Thử trên bản chép của `D:\Github\pisa-mig\mig.sqlite` (K22).

## Nhóm 1 · Làm ngay

### Việc 1 · Lộ trình cũ: ai sửa được gì (N363; sửa N198, N304)

| Nội dung của lộ trình đã kết thúc | Sửa được | Chỉ xem |
|---|---|---|
| Điểm MT / Test | GV và GVCN của lớp ghi trên lượt đó, Head, Quản trị | người khác |
| Vi phạm, nhắc nhở: thêm, sửa, xoá | GVCN và các cấp cao hơn (đúng nhóm vai đang sửa được vi phạm của lộ trình đang học, bỏ GV bộ môn và người chỉ có quyền vì là người ghi) | GV bộ môn |
| Lần xử lý vi phạm | không ai (giữ N304) | mọi vai |
| Case, nhận xét, bài lớp, tổng kết | GV, GVCN của lớp đó, Head, Quản trị | người khác |
| Thi thật | mọi vai đang sửa được như nay (TVV, CX, Lead TVV, GVCN lớp cuối, Head, Admin, Quản trị: `coTheNhapThiThat`), thêm GV của lớp đó; không bớt ai | người khác |

**Điểm.** Cửa chặn chung là `khoaLtDong` (`server/src/fasttrack/loTrinhDong.ts`): thêm điều kiện "là GV hoặc GVCN đang phân công ở `class_id` của lượt". Mọi nơi gọi (`attempts.ts` 488, 1251, 1464 · `schedule.ts` 430 · `keHoachTest.ts` 861, 939 · `routes/index.ts` 255) đi theo, trừ hai điều:
- Chỉ mở **ghi / sửa / xoá điểm và khôi phục điểm**. Dời tuần, tạo lượt mới, đổi Số lượng MT của lộ trình cũ vẫn chỉ Head và Quản trị: chủ SP chỉ nói điểm.
- Giữ lý do gốc của N198 (gõ nhầm điểm RF vào MT của lộ trình cũ): lưới Nhập điểm của lớp, Kế hoạch Test, Xếp hàng loạt **không** hiện thêm MT cũ. Chỉ sửa được khi mở đúng lộ trình cũ ở Hồ sơ HV.
- Sửa điểm cũ không sinh Case, SOS, việc hay chuông mới, không đổi tuần MT của lộ trình đang học. Kiểm đường tự sinh sau khi lưu điểm (`sosAuto`, `sos.ts`): lượt thuộc lộ trình đã đóng thì chỉ ghi điểm + lịch sử. Lượt "còn chờ điểm lúc kết thúc" (N199, `choDiemLtDong`) giữ như nay.
- Câu báo chặn đổi thành: "Lộ trình {lt} đã kết thúc: GV lớp đó, GVCN, Head hoặc Quản trị sửa được."

**Vi phạm** (`server/src/yThuc/violations.ts`). Thêm một đường ghi vào lộ trình cũ: `recordViolation` nhận thêm `cycleId`; `cycleId` là lộ trình ngoài chuỗi đang học thì ghi thẳng dòng vi phạm + nhật ký, **bỏ qua** `dongDotXuLyCu`, `baoKhiGhiViPham`, `chotHanXuLy`, `tinViPhamTvv`. Sửa và xoá vi phạm cũ cũng không đi qua các bước đó. `cycleId` không phải của HV thì 400. Xoá vẫn có Thùng rác + Hoàn tác như nay.

**Case (chủ SP 23/12 tối: "Cho sửa").** `suaDuocCase` (`server/src/cases/cases.ts`) thêm một nhánh cuối, sau `giuNguoiKhac`: Case thuộc lộ trình đã kết thúc thì hỏi lại `SOS_EDIT` theo `lopCuoiCuaLoTrinh(cycleId)` và kỹ năng của Case, bằng phân công thật (`khongQuyenTam`).

- Mọi nơi gọi `suaDuocCase` phải đưa được lộ trình của Case; thiếu thì coi như lộ trình đang học. Cờ `canEdit` của web và đường ghi cùng một hàm, không có nút hiện mà lưu 403.
- Không đổi: người phụ trách, người nhận việc, chuông, dòng Công việc, `CASE_CLOSE` (Hoàn thành Case), Case đang giữ / chờ nhận (N140), quyền XEM (hết hạn xem lớp cũ thì theo luật xem hiện có).
- Tốc độ: chỉ hỏi khi các nhánh trước đều không cho và lộ trình đã kết thúc; lớp cuối đọc theo tập hoặc nhớ trong request, không thêm câu theo từng Case ở danh sách Case, Hồ sơ HV, `/my-work`.
- Phép kiểm: GV đúng môn lớp cũ sửa Mô tả, nhóm nguyên nhân, PA được khi HV đã sang lớp khác; GVCN lớp cũ sửa được Case môn mình dạy và Case Tổng hợp, Case môn khác 403; GV lớp cũ sai môn, GV đã thôi dạy lớp cũ, GVCN lớp khác 403; Case của lộ trình đang học: GV lớp cũ 403; Case đang giữ ở người khác 403; `/my-work` và chuông của GV lớp cũ, GV lớp mới trước / sau bằng nhau.

**Web.** Chỉ mở các nút sửa đang bị khoá ở màn xem lộ trình cũ hiện có, theo cờ máy chủ. Không vẽ lại: Hồ sơ HV bản C (N354) sẽ thay màn này.

**Phép kiểm bắt buộc**
- Mỗi hàng trong bảng trên: một vai được, một vai bị 403, gọi thẳng API.
- GV lớp A không sửa được điểm cũ của lớp B; GV đã thôi dạy lớp đó không sửa được.
- Thêm / sửa / xoá vi phạm lộ trình cũ: số việc, số chuông, mức đang tính, hạn xử lý của HV trước và sau bằng nhau; có đúng một dòng nhật ký.
- Sửa điểm MT cũ từ đạt xuống trượt nặng: không Case mới, không SOS mới, không việc mới.
- Lưới Nhập điểm lớp đang học vẫn không có MT cũ.

### Việc 2 · Phải có Mô tả Case mới làm PA (N364; nối N8)

- Case chưa có Mô tả: chưa chọn, chưa thêm, chưa đề xuất được PA. Áp cho cả ba đường: một HV (`CasePanel.tsx` khối Phương án, "+ Thêm PA"), "Chọn PA" nhiều HV (`server/src/cases/chonPa.ts`), và API gọi thẳng (400, câu "Viết Mô tả Case trước rồi mới chọn PA.").
- Trên màn: khối Phương án vẫn hiện, nút chọn khoá, một nút "Viết Mô tả" đưa con trỏ vào ô Mô tả ngay trong khung đó. Lưu Mô tả xong thì khối PA mở luôn, không tải lại trang.
- "Chọn PA" nhiều HV: HV thiếu Mô tả vẫn có trong danh sách, dòng ghi "Thiếu Mô tả" + ô viết tại chỗ; các HV khác lưu được, không bị chặn chung.
- **Cái cũ thì thôi:** PA đã chọn trước đó chạy tiếp, không đòi viết bù, sửa nội dung / kết quả như nay. Nhận biết bằng "PA đã được chọn", không cần mốc ngày hay cột mới.
- **Không chặn** đường máy tự làm: PA quy chế máy tự chạy khi hết hạn chọn (N334), PA bổ trợ miễn phí sau Final (N355), bổ trợ chuyển lên FT. Chặn những đường này sẽ làm Case đứng im.
- Phép kiểm: ba đường bị chặn · mô tả đi theo nhận xét MT cũng tính là có mô tả · PA cũ không mô tả vẫn lưu được kết quả · đường máy tự làm vẫn chạy.

### Việc 3 · Email ở Thêm HV (N365 ⓐ)

Bỏ dấu * ở cột Email (`IntakePanel.tsx`) và ở màn sửa HV nếu có. Bỏ trống vẫn thêm được. HV thiếu email vẫn nằm trong Thiếu thông tin và vẫn có việc "Thiếu email" (`tachThieuEmail`). Ô trống của dòng đã gõ giữ chữ mờ "Thiếu". Phép kiểm: thêm HV không email → lưu được + có trong danh sách thiếu.

### Việc 4 · Đổi Tuần khai giảng lớp FT (N365 ⓑ, mục 17)

- `lopKhaiGiangCu` (`server/src/classes/schedule.ts`): chỉ bỏ qua HV đã có điểm MT1 trở lên. Điểm đầu vào và MT0 không tính là đã học. Đo trên bản chép: trước 62 / 85 HV bị bỏ lại; ghi số sau khi sửa.
- `xemMtKhaiGiang` dùng cùng hàm nên hộp "Dời MT theo" tự đúng.
- Hộp "Dời MT theo" (`web/src/ui/HopDoiMt.tsx`): thêm một dòng cuối "MT2, MT3 xếp tay, giữ nguyên" khi có MT giữ. Mọi MT đều xếp tay thì không mở hộp như nay, câu "Đã lưu" kèm "MT2, MT3 giữ nguyên". Khung `thiet-ke/v56/doi-mt-theo.html` không đổi gì khác.

### Việc 5 · Lưu trữ › Công việc xếp theo lớp (N366, khung `thiet-ke/v58/bao-giao-viec.html` mục cuối)

- Hạng mục giữ như nay (Mock Test, Speaking, Case, Ý thức…). Trong hạng mục: xếp theo mã lớp, mã lớp chỉ ghi ở dòng đầu của lớp đó. Bỏ dòng phụ `.lt-nhom` (MT4 · MT3 · tên HV · tháng).
- Trong một lớp: chấm bài = MT mới trước, rồi ngày hoàn thành mới trước · Case = HV rồi kỹ năng · Ý thức = HV rồi MT mới trước · Hồ sơ = HV · Vận hành = ngày hoàn thành mới trước. Việc không thuộc lớp nào đứng cuối.
- Sửa `khoaGopLuuTru` / `gopLuuTru` (`shared/domain/luuTru.ts`), `DanhSachLuuTru` (`DanhSachViec.tsx`), css cũ của `.lt-nhom` xoá theo. Danh sách tải từng trang: "Xem thêm" chèn dòng vào đúng lớp, không nhảy chỗ đang đọc.
- Phép kiểm cũ `prCvTab.tests.ts` 140–146 sửa theo luật mới. Bỏ lọc theo HV thì vẫn thấy tên HV ở cột HV.

### Việc 6 · Các mục nhỏ (N362)

| Mục | Đúng là | Chỗ bắt đầu |
|---|---|---|
| 4 | Nhắc việc của Head có thêm thẻ Chờ duyệt còn hạn, vào Hôm nay / Sắp tới theo hạn trả lời. Số ở nút tròn đếm theo | `NhacViec.tsx`, `shared/domain/chuong.ts` |
| 5 | Head huỷ thẻ web đã tự duyệt → người gửi có tin "Head đã huỷ, đang chờ duyệt lại" | `duyet/yeuCau.ts` (`HEAD_DA_HUY`) |
| 6 | GVCN gửi đề xuất chuyển lớp mà chưa chọn lớp: dòng "Gửi Head duyệt" ghi thêm "chưa chọn lớp thì web không tự duyệt" | `ChuyenLopPanel.tsx` ~424 |
| 7 | Gửi Đề nghị bỏ: cạnh hạn đã lùi ghi "chờ duyệt Đề nghị bỏ" | `yThuc/deNghiBo.ts`, panel Phối hợp |
| 9 | Head từ chối "Giữ PA khác quy chế": PA quy chế chạy như nay, dòng PA ghi "Head từ chối · viết lại nội dung", bấm vào sửa ngay | `duyet/loaiYeuCau.ts` (`apDungGiuPaGv`), `CasePanel.tsx` |
| 10 | GV gửi "Giữ PA khác quy chế" → Head có chuông như các yêu cầu khác | nơi tạo thẻ Giữ |
| 11 | Chọn nhiều "Đề xuất PA khác": duyệt chung như nay; nút Từ chối chung chỉ bật khi các thẻ cùng kỹ năng và cùng lớp | `ChoDuyet`, `duyet/yeuCau.ts` (máy chủ cũng kiểm) |
| 13 | "Lượt mới nhất" ở đầu trang lớp bỏ qua MT0; chỉ có MT0 thì không hiện ô đó | `DauTrangLop.tsx` (`useTomTatLop`) |
| 14 | "Tuần này HV có 6 buổi bổ trợ." → "Tuần này đã đủ 6 buổi." Dòng đã lưu trong dữ liệu để nguyên | `normal/cuoiKhoa.ts` ~469 |
| 15 | Nhập điểm rồi xoá hết thì HV về "chưa thi", trừ khi có người bấm xác nhận đã thi | `fasttrack/attempts.ts`, `absence.ts`; tìm chỗ đặt trạng thái đã thi khi lưu điểm |
| Đang theo dõi | "Chuyển lớp · {tên HV}", "Lộ trình mới · {tên HV}": tên HV về cột HV, tên việc về cột Việc, có mã lớp | `classes/lienPhongBan.ts` 171, `TabTheoDoi.tsx` |

Mục 18, 19 giữ như đang chạy: không làm gì. Mục 1, 3 thuộc phiên Hồ sơ HV.

## Nhóm 2 · Hộp báo giao việc (v58 đã duyệt 23/12)

Khung: `thiet-ke/v58/bao-giao-viec.html`. Luật N367, cùng nhịp với N351.

### Việc 7 · Một hộp dùng chung

- Tệp mới `web/src/ui/HopGiaoViec.tsx`, dựng từ `Modal` + phần đếm 5 giây tách từ `HopDoiMt.tsx` thành `useKhoaGiay(giay)` để hai hộp dùng chung. Không chép lại đếm giờ.
- Dữ liệu: `ViecSeGiao = { viec: string; nguoi: string[]; han: string }` (khai ở `shared/domain`). Một dòng một việc. Cùng việc, cùng hạn, nhiều người thì gộp một dòng, tên cách nhau dấu phẩy.
- Nút: chính "… và giao việc (5)", khoá đủ 5 giây rồi mở; phụ "Chỉ …" bấm được ngay, lưu mà không giao việc; ✕ / Esc / bấm nền = quay lại, chưa lưu gì, form còn nguyên. Con trỏ ban đầu ở ✕ để Enter liền tay không lưu nhầm.
- Đang tick thì hiện hộp; bỏ tick thì lưu luôn, không hộp. Nhiều HV: một hộp cho cả lượt.
- Lưu hỏng: giữ hộp, một dòng lỗi, nút chính thành "Thử lại" (không đếm lại). Bấm hai lần không tạo hai lượt.
- Lưu xong: câu báo nói đã làm gì và giao mấy việc, có Hoàn tác như các thao tác hiện có.

### Việc 8 · Gắn vào sáu thao tác đang có ô tick

| Thao tác | Tệp | Cách |
|---|---|---|
| Chuyển lớp một HV | `ChuyenLopPanel.tsx` | hộp mới; dữ liệu có sẵn từ `seGiaoChuyenLop` |
| Chuyển lớp nhiều HV | `ChuyenLopPanel.tsx` ~489, 666 | một hộp |
| Kết thúc học giữa chừng | `HopTamDungKetThuc.tsx` | hộp mới; Tạm dừng không sinh việc nên không hộp |
| Lộ trình mới, giữ lớp | `PanelLoTrinhMoi.tsx` | hộp mới |
| Đổi GV / GVCN | `HopLuuPhanCong.tsx` | đã là hộp: chỉ khoá nút chính 5 giây khi còn ô tick bật; chữ nút "Lưu và giao việc" |
| Thu hồi xử lý vi phạm khi PH đã được báo | `XuLyDaXong.tsx`, `duyet/TheYeuCau.tsx` | như trên, "Thu hồi và giao việc" |

Ô tick giữ nguyên chỗ và giá trị ban đầu như nay. Đang tick rồi bỏ tick trong hộp có sẵn thì nút mở ngay; tick lại thì đếm lại từ đầu.

**Nguồn xem trước:** gắn `viec: ViecSeGiao[]` vào đường xem trước đang có (`/students/:id/trang-thai/xem-truoc`, `/cycles/:id/lo-trinh-moi/xem-truoc`, đường xem của chuyển lớp, đường xem phân công). Người nhận và hạn phải lấy từ đúng hàm mà lúc sinh việc dùng (`hanBanGiaoLenh`, `hanTruocTuanVao`, `boChonNhanTin`…), không tính lại ở web.

**Phép kiểm chính, cho từng thao tác:** danh sách trong hộp = danh sách việc thật sinh ra sau khi lưu (tên việc, người nhận, hạn). Bấm "Chỉ …": không việc, không chuông giao việc nào.

### Việc 9 · Năm thao tác tự giao việc mà chưa có ô tick (chủ SP duyệt 23/12: làm đủ)

Thêm HV (`IntakePanel.tsx` → `intake.ts`) · Cuối khoá, bấm Chốt (`CuoiKhoaLop.tsx`) · Quay lại học, lộ trình mới (`QuayLaiHoc.tsx`) · Học tiếp sau thi, đổi lớp (`PanelBuocTiep.tsx`, `PanelSauThi.tsx`) · Lộ trình mới ở lớp khác (`PanelLoTrinhMoi.tsx`). Cùng hộp ở Việc 7; nút phụ "Chỉ …" gửi cờ không giao việc, không thêm ô tick mới trên form.

### Việc 10 · Hộp Lưu phân công gọn lại (N382; chủ SP duyệt khung 23/12 tối, giao phiên làm trước lượt check lại)

Khung: `thiet-ke/v61/hop-luu-phan-cong.html`. Tệp: `HopLuuPhanCong.tsx` (cả `HopChoDoi`), khối `pc-hop-*` trong `index.css`. Chỉ đổi cách hiện; đường lưu, dữ liệu gửi và máy chủ giữ nguyên.

- **Phần trên:** mỗi ô đổi một dòng: môn · GV cũ → **GV mới** · ô tick "Giao việc" (thay "Tạo việc bàn giao · báo BPXL"; `aria-label` vẫn nêu môn và GV). Dòng cuối "Hiệu lực": Hôm nay / Từ tuần + ô tuần, một hàng. Bấm hoặc gõ vào ô tuần thì tự chọn "Từ tuần".
- **Phần dưới, việc sẽ giao:** Bàn giao · người viết · hạn; Nhận thông tin · BPXL · hạn. Cùng việc cùng hạn thì gộp một dòng, tên cách nhau dấu phẩy; khác hạn thì mỗi hạn một dòng, hạn sớm trên. Không còn ô nào tick thì bỏ cả phần này, nút thành "Lưu", không đếm giây.
- **GV cũ đã nghỉ:** "(đã nghỉ)" cạnh tên; dòng Bàn giao ghi thẳng GVCN hoặc Head viết thay. Bỏ câu giải thích.
- **Case, PA (chỉ khi có):** "2 Case · {GV cũ} giữ tới hết kỳ cuối"; "1 Case, 1 PA · {GV mới} nhận ngay". Số lấy đúng `soGiu`, `soTha`, `soPa` như nay.
- **Việc bàn giao cũ còn mở (`cotMo`):** không ô tick; dòng Bàn giao · người đang giữ việc · "Huỷ" hoặc "Đổi người nhận".
- **Nhiều lớp:** tên lớp trên nhóm dòng của nó; Hiệu lực tách riêng dưới danh sách; việc sẽ giao gộp chung một phần. Danh sách dài thì phần giữa cuộn, đầu và chân đứng yên.
- **Bỏ:** "1 ô đổi · 4 HV", câu dưới Hiệu lực, dòng tổng góp ý, hạn lặp, dòng mắt. Câu "Lớp cần mốc khác: bấm Lưu ở cuối dòng lớp đó" và "GV cũ còn xem lớp ít nhất 30 ngày, điểm đã chấm giữ tên GV cũ" chuyển vào trợ giúp Phân công GV của Head (`shared/huongDan/ql.ts`, mục `ql-hvl-phan-cong`); kiểm số ngày bằng hàm `xemDen` trước khi viết.
- **Hộp Chờ đổi:** cùng kiểu dòng, bỏ dòng mắt; nút Huỷ lịch đổi, Đổi mốc như cũ.
- **Giữ nguyên:** giá trị tick ban đầu (kể cả `suaNham` tự bỏ tick), chờ 5 giây, Quay lại sửa, ✕ / Esc, vị trí neo, nhớ lựa chọn Hiệu lực lần trước.

**Kiểm:** các phép kiểm phân công GV đang có vẫn đạt; danh sách trong hộp = việc thật sinh ra (đã có ở Việc 8). Ảnh: đổi một ô, bỏ tick, nhiều ô từ tuần sau, có Case và PA, GV cũ đã nghỉ, nhiều lớp, việc cũ còn mở, Chờ đổi, nền tối; mở ở cả hai nơi (Phân công GV và panel lớp).

**Không thêm hộp** ở việc làm hằng ngày hoặc giao việc chính là nút đó: lưu xử lý vi phạm, trả lại vi phạm, Tình hình học tập, kết luận FT, nhập điểm ra SOS, phối hợp SOS, gửi yêu cầu duyệt, huỷ / sửa quyết định chuyển lớp, "+ Giao việc", đổi người phụ trách, việc từ họp.

## Tốc độ + compute (K18)

- Không câu SQL theo từng HV: chuyển lớp nhiều HV lấy người nhận và hạn theo lô.
- Xem trước giao việc nằm trong request đã có, không thêm request khi mở panel; mở hộp không gọi máy chủ.
- `/my-work`, chuông, Nhắc việc (mục 4), trang lớp (mục 13): ghi số câu trước / sau; không tăng quá 1 câu mỗi đường. Đường mới hoặc đổi có trần ở `server/src/tests/tocDoDuong.ts`.
- `lopKhaiGiangCu`: vẫn một câu.
- Kiểm quyền điểm cũ: đọc phân công theo lô khi trả cờ sửa cho cả danh sách lượt, không hỏi từng lượt.

## Thứ tự và cách kiểm

1. Việc 1 → 2 → 4 → 5 → 3 → 6. Mỗi việc một commit, phép kiểm của việc đó xanh.
2. Việc 7 → 8 → 9, nối ngay sau Nhóm 1.
3. Cuối đợt, trước check: skill `nguoi-dung-bam-thu` MỘT lượt, 12–15 tình huống, ≤ 30 phút, vai GV, GVCN, Head, TVV, Admin. Bắt buộc có: GV sửa điểm MT của lộ trình cũ · GVCN thêm vi phạm vào lộ trình cũ rồi TVV và BPXL xem Công việc (không có gì mới) · GV mở Case chưa có Mô tả · Chọn PA nhiều HV có một HV thiếu Mô tả · chuyển lớp có tick, bỏ tick, "Chỉ chuyển lớp", đóng hộp giữa chừng · mất mạng lúc lưu.
4. `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa. Ảnh cả màn 1440 và nền tối cho hộp và Lưu trữ; thêm 1280 cho Lưu trữ, Đang theo dõi.
5. `npm run check` đầy đủ sau khi gộp main, chờ PTA xếp lượt. Đạt = EXIT 0 và đủ các bước kiem-*.
6. Đụng quyền: PTA chạy `/security-review` và `/code-review high` trước khi xin gộp.

**Bàn giao:** `docs/superpowers/specs/2026-12-23-bao-giao-viec/ban-giao-dot-13.md` (việc xong, "Cần chủ SP quyết", số đo) + `khop-khac.md` có bảng thao tác TRƯỚC → SAU và bảng `mã câu | trả lời | phép kiểm` (K19). Không commit ảnh.
