# Hạn việc của BPXL và hạn 23:59 (N430)

Mục tiêu: mọi việc máy tạo cho BPXL có hạn Chủ nhật của tuần giao việc, ít nhất 3 ngày; ô giờ để trống hiện sẵn 23:59.

Trạng thái: chủ SP đã chốt luật 24/12. Không màn mới, không cần mockup (K10). Giao được ngay từ main.

- Đọc trước: `grep -nE "^\| (N430|N333|N326|N325|N91|N77|N73) " plan.md`.
- Phiên: cloud, Opus 5.6 · effort high. Phương án B: Sonnet 5.6 · high. Nhánh `claude/han-bpxl` từ main.
- Skill: `karpathy-guidelines`, `ponytail`; Việc 4 thêm `thiet-ke` loại A. Không gọi agent bấm thử (K13).

## Luật

| Giao vào | Hạn |
|---|---|
| T2, T3, T4, T5 | Chủ nhật tuần đó |
| T6 | T2 tuần sau |
| T7 | T3 tuần sau |
| CN | T4 tuần sau |

Đúng hàm `hanChuNhat` đang có, ngày giờ VN. KHÔNG viết hàm thứ hai.

- Người dùng tự chọn hạn (`han_chon`) thì theo người dùng.
- Việc tạo TRƯỚC ngày lên bản giữ hạn cũ. Không sửa hàng nào trong dữ liệu.
- Việc đang mở mà nhận thêm HV hoặc thêm cặp đổi GV: hạn = `hanChuNhat(ngày thêm)`, kể cả việc cũ. HV rời, hoặc HV chỉ đổi tuần vào: giữ hạn.
- KHÔNG đổi hạn của vai khác: Trao đổi với PH (TVV), Bàn giao (GV, GVCN, Head), Chờ duyệt (Head), Kết quả họp (CX, GĐCN) giữ N333, N325, N91.
- Đã đúng luật, không đụng: Nhận thông tin HV mới và lớp mới (`server/src/worklist/tuyenLe.ts:94, 108`), Đổi GV ngay hôm nay, Báo lại huỷ chuyển lớp (`lienPhongBan.ts:297`).

## Tốc độ + compute (K18)

Bớt một truy vấn con ở câu xem trước chuyển lớp và một câu UPDATE lúc ra lệnh. `hanPhanMeeting` đọc thêm một khoá cấu hình qua `getConfig` (đã nhớ trong tiến trình), 0 câu mỗi dòng việc. `/my-work` của GVCN đang chạm trần 51 câu: không được thêm câu nào.

## Dễ vấp nhất

1. Dòng `lienPhongBan.ts:264` là Trao đổi với PH, không phải BPXL: giữ nguyên (Việc 1).
2. Hộp "việc sẽ giao" ở web phải ra ĐÚNG hạn máy chủ lưu, cả chuyển lẻ, nhiều HV, Cuối khoá (Việc 1).
3. Việc Xếp lịch họp tính hạn LÚC ĐỌC: thiếu mốc lên bản thì mọi việc đang mở đổi hạn (Việc 3).
4. Phần Xếp lịch họp giao cho TVV hoặc Head vì chi nhánh không có BPXL: cùng hạn, không tách theo người (Việc 3).
5. `sos.ts` gọi `hanChuNhat` ở `baoPhTvv.ts` là vòng import (tệp kia đang import `addDaysIso` từ `sos.ts`) (Việc 3).

## Việc 1 · Nhận thông tin · Chuyển lớp

Tệp: `server/src/classes/lienPhongBan.ts`, `shared/domain/viecSeGiao.ts`, `web/src/modules/students/ChuyenLopPanel.tsx`.

- `dongBoNhanTinLenh`: việc mới sinh với `hanChuNhat(homNay)` (dòng 657). Câu UPDATE dòng 680 đổi thành: việc VỪA NHẬN HV (có trong `them`, hoặc HV về lại bảng) và còn mở thì `han = hanChuNhat(homNay)`. `doiHan` chỉ còn chứa các việc đó: bỏ `doiHan.add` ở nhánh HV rời và nhánh chỉ đổi tuần.
- Xoá `HAN_HV_SOM` (587) khi hết chỗ dùng.
- Xem trước chuyển lẻ (443, ~497): hạn BPXL = `mo.han_chon ?? hanChuNhat(o.homNay)`; câu SQL thôi đọc hạn theo HV. Hạn Trao đổi với PH cùng khối (`han`, 484) GIỮ `hanTruocTuanVao`.
- `nhanTinCacLop` (513) và `NhanTinLop`: bỏ trường `han`, giữ `hanChon`. `viecChotLop` (`viecSeGiao.ts:82–97`): hạn BPXL = `nt.hanChon ?? hanChuNhat(homNay)`; dòng 81 (Trao đổi với PH) GIỮ.
- `SeGiao` (`ChuyenLopPanel.tsx:72, 477, 762`): `hanVao` đang dùng chung cho hai việc. Tách: Trao đổi với PH giữ `hanVao`; Nhận thông tin dùng `hanChuNhat(homNay)`.

Phép kiểm (tệp mới `server/src/tests/hanBpxl.tests.ts`, đăng ký ở `run.ts`; đặt ngày bằng cách các phép `prDot10` đang làm):

- `HB-1`: ra lệnh "Từ tuần" cách 3 tuần, lần lượt vào T2, T5, T6, T7, CN → hạn việc BPXL là CN, CN, T2, T3, T4; hạn Trao đổi với PH vẫn là Chủ nhật trước tuần vào.
- `HB-2`: việc mở từ T3 (hạn CN), T6 thêm HV thứ hai cùng lớp đích → hạn T2. HV thứ hai rời → hạn vẫn T2. HV đầu dời tuần vào → hạn vẫn T2.
- `HB-3`: việc có `han_chon` thì thêm HV không đổi hạn đang hiện.
- `HB-4`: hạn ở xem trước (chuyển lẻ `viecGiao[tuần]`, Cuối khoá `viecChotLop`) bằng hạn máy chủ vừa lưu, ở ngày T4 và T7.

## Việc 2 · Nhận thông tin · Đổi GV

Tệp: `shared/domain/phanCongGv.ts:86–87, 140`, `server/src/classes/lienPhongBan.ts:715–735`.

- Bỏ `hanNhanTinDoiGv`; hai nơi gọi dùng thẳng `hanChuNhat(homNay)`.
- Lớp còn việc Đổi GV đang mở: UPDATE đặt `han = hanChuNhat(homNay)`, bỏ `MIN` / `MAX`.
- `hanViecBanGiaoGv` (GV cũ) giữ nguyên.

Phép kiểm `HB-5`: đổi GV "Từ tuần" cách 3 tuần vào T4 → hạn BPXL Chủ nhật tuần này, hạn Bàn giao vẫn Chủ nhật trước tuần dạy; T7 thêm cặp thứ hai cùng lớp → hạn T3 tuần sau; hộp Lưu phân công (`viecLuuPc`) ra cùng hạn.

## Việc 3 · Xếp lịch họp (SOS và vi phạm)

Tệp: `shared/domain/sos.ts:178–197`, `server/src/migrate.ts` (cạnh dòng 722), `server/src/platform/cauHinh.ts:159`, `server/src/seed/duLieuNen.ts:156`, `web/src/modules/platform/HanMacDinhAdmin.tsx:32`.

- Chuyển `hanChuNhat` sang tệp không tạo vòng (cạnh `ngayTheoGioVN` ở `display.ts` hoặc `week.ts`), `baoPhTvv.ts` xuất lại để nơi khác không phải sửa.
- Khoá mới `KHOA_HAN_BPXL = 'n430_han_bpxl_da_chay'`, giá trị = ngày lên bản, theo đúng mẫu `KHOA_HAN_MEETING`: hàm `datMocHanBpxl`, một bước migrate chỉ đặt khoá, nguồn ở `cauHinh.ts`, `''` ở dữ liệu nền.
- Đầu `hanPhanMeeting`: `phan === 'xep_lich'` và ngày tạo ≥ mốc → `hanChuNhat(ngày tạo)`, cho cả SOS và vi phạm. Còn lại giữ nguyên từng dòng.
- Quản trị › Hạn mặc định: bỏ dòng "Xếp lịch họp vi phạm" (hạn không còn sửa bằng số ngày). Giữ khoá `xep_lich_vi_pham` ở `hanMacDinh.ts` cho việc cũ và bản đã lưu; lưu các dòng khác không được làm mất khoá này. Đọc dòng Meeting CX ở Quản trị › Case & SOS: nếu chữ nói hạn đó gồm cả Xếp lịch họp thì sửa lại chỉ còn Kết quả họp.

Phép kiểm:

- `HB-6`: mốc rỗng, ngày tạo từ T2 tới CN → bảy hạn như bảng Luật, SOS và vi phạm bằng nhau; Kết quả họp không đổi.
- `HB-7`: mốc 2026-12-28, tạo 27/12 → hạn cũ (SOS theo Case & SOS, vi phạm theo `xep_lich_vi_pham`); tạo 28/12 → hạn mới.
- `HB-8`: migrate hai lần chỉ một khoá, giá trị lần đầu giữ nguyên; không bảng nào khác đổi.
- `HB-9`: cùng một phần Xếp lịch họp, hạn ở `/my-work`, panel, tab Đang theo dõi và tuyến bằng nhau.

Phép kiểm cũ trái luật mới thì giữ mã, sửa ca, ghi lý do N430: `prDot10.tests.ts` (`Dot10-1d`, các ca `Dot10-5…` phần BPXL), `prDot13.tests.ts` (`N382`), `prLpb0.tests.ts`, `prOv3b.tests.ts`, `prN170.tests.ts` (`K10-08`), `prDon63.tests.ts` (`PR-63 ý 1`: phần Xếp lịch họp đổi, phần Kết quả họp giữ).

## Việc 4 · Ô giờ để trống là 23:59

Máy đã coi hạn không giờ là hết ngày (`daQuaHan`), không đổi dữ liệu lưu.

Tệp: `web/src/ui/ONgay.tsx:66–87`, `web/src/ui/LichNho.tsx:34–35, 319–345`.

- `ONgay`: đã có ngày mà `gio` null thì ô giờ hiện "23:59", chữ thường như giờ đã chọn. Chưa có ngày: ô trống, gợi ý "23:59".
- Gõ 23:59 hoặc xoá trống ô giờ = hết ngày: gửi `null`, ô về "23:59". Giờ sai vẫn báo như cũ.
- `CotGio`: mục "Hết ngày" đổi thành "23:59" và đứng CUỐI cột; hạn không giờ thì mục này đang chọn; hạn lưu sẵn `23:59` cũng coi là mục này. Giờ lẻ (14:30) vẫn xen đúng chỗ.
- `docGio` giữ nguyên (máy chủ và phép kiểm đang dùng); đổi 23:59 → null ngay ở `ONgay`.
- Danh sách và bảng KHÔNG in "23:59": giờ chỉ hiện khi người dùng chọn giờ khác (`GioHan` giữ nguyên).
- Nơi có ô giờ, mở xem từng chỗ một lần: hạn ở panel việc (`DongHan`), Giao việc (`KhoiGiaoViec.tsx:885`), việc con (`MucViecCon.tsx:218`), xin thêm hạn (`HopGiaHan.tsx:57`), việc mới Vận hành (`PanelViecNhap.tsx:235, 280`).

Phép kiểm `HB-10` ở hàm thuần nếu tách được (`gioHienO(ngày, gio)` và `gioLuu(chữ)`); thêm ảnh: ô giờ đóng, lịch mở với "23:59" đang chọn, sau khi chọn 14:00 rồi quay lại 23:59 (hạn lưu lại là không giờ, có Hoàn tác).

## Xong là gì

- Mọi phép `HB-…` đạt; `npm run check` đầy đủ sau khi gộp main, EXIT 0 và mọi kiem-*.
- Mô tả PR: bảng trước → sau của từng loại việc · bảng `mã câu | trả lời | phép kiểm` theo `docs/pta/cau-hoi-logic.md` (K19) · mục "Để bấm thử cuối" · chú thích `ponytail:`.
- `ban-giao-han-bpxl.md` cùng thư mục, ngắn. Mở PR nháp, không tự gộp; ảnh không commit (K14).
