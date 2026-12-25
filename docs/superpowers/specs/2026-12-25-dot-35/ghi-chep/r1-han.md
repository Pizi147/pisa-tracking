# R1 · Hạn mới (luat-moi.md mục 8, mục 3 câu 7): sự thật trong mã

Đọc ở main `9bc4a94e6` (nay `fc1c86176`, chỉ thêm tài liệu). Chỉ đọc và grep, chưa chạy phép kiểm nào. Chỗ ghi "đề xuất" là ý của tôi, chưa ai duyệt.

**Hai kiểu hạn mới**
- Kiểu A: Chủ nhật tuần đó, tối thiểu 4 ngày. T2, T3, T4 → CN · T5 → T2 · T6 → T3 · T7 → T4 · CN → T5. Hiểu "tối thiểu" như `hanChuNhat` đang làm: ngày sinh + 3, nay + 4.
- Kiểu B: Chủ nhật tuần SAU tuần mở tuyến.
- `hanChuNhat` (`shared/domain/display.ts:59`) đang là "Chủ nhật, tối thiểu 3 ngày". Đề xuất thêm tham số tối thiểu (mặc định 3), không viết hàm mới.

## 1. Từng việc: ghi hay tính lại, mốc ngày, ai gọi

### 1a. GHI vào DB lúc sinh: đổi công thức không đụng việc cũ
| Việc | Hàm | Cột | Mốc nay | Nơi gọi |
|---|---|---|---|---|
| Trao đổi với PH (SOS, Test, tình hình) | `hanBaoPh` `baoPhTvv.ts:59` | `viec_bao_ph.han` | ngày sinh | `yThuc/baoPhTvv.ts:472, 477` · `tinhHinh.ts:107` · `hanChuyenLop.ts:138` · `lienPhongBan.ts:313` |
| Trao đổi với PH về vi phạm, nhắc nhở (GIỮ 3 ngày) | cùng hàm, loại `vi_pham`, `nhac_nho` | như trên | ngày sinh | `yThuc/baoPhTvv.ts:206, 268, 364, 387` · `nhacNho.ts:82` |
| Trao đổi với PH sau họp | tính riêng `hanTvv` `yThuc/phoiHop.ts:758` | như trên | hôm nay + `buocTvv.hanNgay` − 1 | `:762, 767`. **Không qua `hanBaoPh`, dễ sót** |
| Mô tả Case, chọn / xác nhận PA | `hanXacNhan` `sosV4.ts:24` → `soNgayHanXacNhan` `cases.ts:867` | `sos_cases.han_xac_nhan` | **ngày CHỐT điểm** | `cases/sos.ts:669, 732, 951` · `sosAuto.ts:732, 1164` · `hanChuyenLop.ts:71, 394` |
| Bàn giao, TVV báo chuyển lớp "Từ tuần" | `hanTruocTuanVao` `baoPhTvv.ts:61` | `lenh_chuyen_lop.han_gvcn / han_gvbm`, `ban_giao_gv.han`, `viec_bao_ph.han` | tuần vào | `chuyenLop.ts:105` · `phanCongGv.ts:86` · `viecSeGiao.ts:82` · `lenhChuyen.ts:772` · `lienPhongBan.ts:265, 487` · web `ChuyenLopPanel.tsx:763` |
| như trên, khi dời tuần Final | **SQL chép công thức** `MAX(hôm nay, tuần − 1)` ở `server/src/classes/schedule.ts` (:853) | `lenh_chuyen_lop` | tuần vào | sửa hàm mà quên câu này là lệch |
| Bàn giao "Ngay hôm nay" | `hanBanGiao` `chuyenLop.ts:86` = `hanChuNhat` | `lenh_chuyen_lop` | ngày ra lệnh | đã đúng luật mới |
| Đổi GV ngay | `hanBanGiaoGv` `phanCongGv.ts:83`, 5 ngày | `ban_giao_gv.han` | ngày đổi | đổi sang `hanChuNhat`. `xemDen` :84 vẫn cần `ban_giao_doi_gv.xemNgay` |

- `hanTruocTuanVao` còn tính hạn **Head duyệt** chuyển lớp (`yeuCauDuyet.ts:119`). Luật giữ Head duyệt 3 ngày, nên thêm mức tối thiểu ở hàm chung thì phải tách chỗ này.
- **Bẫy HV Tạm dừng rồi quay lại:** `hanBaoPhHieuLuc` (`baoPhTvv.ts:95`) suy ngày sinh ngược từ hạn, coi khoảng cách là số cố định. Hạn Chủ nhật thì sai. Không dùng `tao_luc` được: việc mở lại (`baoPhTvv.ts:477`, `phoiHop.ts:767`) ghi hạn mới mà không ghi lại `tao_luc`.
  Đề xuất: loại khác vi phạm / nhắc nhở thì hạn = muộn hơn giữa hạn đang có và `hanBaoPh(ngày quay lại)`. Kiểu A không giảm theo ngày (đã thử 14 ngày liền) nên lần dừng trước khi việc sinh không làm trễ hạn. Không thêm cột, không sửa 11 nơi gọi.

### 1b. TÍNH LẠI mỗi lần đọc: phải có mốc lên bản
| Việc | Hàm | Ngày gốc (cột có sẵn) | Nơi gọi |
|---|---|---|---|
| Kết quả họp | `hanPhanMeeting` `sos.ts:205` | `meeting_phan.tao_luc` | `giaoViec.ts:1547, 1825, 2217, 2940, 3264` · `deNghiBo.ts:94` · `tuyen.ts:473` · `viecDaXong.ts:332` |
| GVCN gặp HV, bước GVCN khác, Chọn bước | `hanPhoiHop` `sos.ts:239` | `sos_coordination_actions.created_at` | `giaoViec.ts:1817, 2917, 3246` · `phoiHop.ts:78, 643, 644, 942, 1014, 1086, 1557` · `chonBuocSos.ts:159` · `deNghiBo.ts:86` · `tuyen.ts:532, 578` · `quaHan.ts:120` · `sosCha.ts:198` · `hanChuyenLop.ts:127` · `viecDaXong.ts:292` |
| Việc chính SOS | `hanSos` `sos.ts:216`, 7 ngày | `SOS_LUC` `sosState.ts:296` | `sosCha.ts:262, 274, 683` · `hanChuyenLop.ts:130, 135` |
| Thêm PA | `hanThemPa` `cases.ts:890` | nay `detected_at` | `caseLop.ts:111` · `cases.ts:3079, 4217` · `sosState.ts:269` · `mywork.ts:1771` · `hanChuyenLop.ts:313` · `viecDaXong.ts:156` |

- Các bước sinh lúc mở tuyến nên `created_at` / `tao_luc` = ngày mở tuyến (N434). Không cần cột mới cho ba dòng đầu.
- Thêm PA: luật mới tính từ ngày sinh việc nên gốc phải là `created_at`. `caseLop.ts:62, 111` chỉ truyền `detected_at`: phải thêm `created_at` vào câu, không thì hồ sơ HV lệch Công việc. Cửa sổ SQL `viecDaXong.ts:144` cũng lọc theo `detected_at`. Cột `sos_cases.han_them_pa` (hạn đặt lại) vẫn thắng.
- **Mốc:** làm theo N430 đã có. Khoá `demo_config` giá trị = ngày lên bản (`KHOA_HAN_BPXL` `sos.ts:193`, `migrate.ts:728`), DB mới ghi '' (`duLieuNen.ts:154`), đọc qua `mocHan` (`platform/cauHinh.ts:161`). Thêm MỘT khoá chung, vào cùng câu `IN (?, ?)`. Dòng tạo trước mốc đi công thức cũ. Migrate chỉ thêm khoá, không sửa dòng việc nào.
- Thêm khoá thì phải thêm ở `ops/kiemSauInit.ts:17`, `banChinh.tests.ts:554–556`, `prTlNen.tests.ts:172`.
- Việc chính "theo bước muộn nhất": cần hạn mọi bước (dòng phối hợp, phần họp, việc TVV, kèm hạn sửa tay). Lấy JSON con ngay trong câu của `dongChaCuaLuot`, không thêm câu. Việc chính của tuyến mở trước mốc giữ `hanSos`.

### 1c. Mô tả Case, xác nhận PA là chỗ nặng nhất
- Hạn ghi lúc CHỐT, trước khi GVCN mở tuyến. Luật mới đếm từ tuần MỞ tuyến, nên phải ghi lại `han_xac_nhan` lúc mở.
- Hai nơi mở: `moTuyen` và `moBuocQuaHan` (máy tự mở) trong `server/src/yThuc/chonBuocSos.ts`. Ở `moTuyen` phải chụp `sos_cases` vào `GhiDao`, không thì Hoàn tác mở tuyến không trả hạn cũ.
- Luật "GVCN chọn kỹ năng rồi GV mới có việc" (mục 2) sửa đúng chỗ này. **Đề xuất làm cùng một đợt.**
- Case lớp thường, Case GV tạo: kiểu A từ ngày sinh. Case KCK vẫn không hạn. Bỏ mức gấp (SOS 3 = 3 ngày).

## 2. Phép kiểm khoá hạn cũ (`server/src/tests`, tên tệp bỏ `.tests.ts`; trong `shared` không thấy)
Ghi cứng ngày hoặc số ngày, sẽ đỏ hoặc phải đổi số mong đợi:
- Mô tả Case, Thêm PA: `prSos:20` · `prHan:19–30` · `sosV3:274, 479–480` · `suaLoiNong:43` · `prOv12c:209` · `prQtv2Han:24`
- GVCN gặp HV, Kết quả họp, việc chính: `cauHinhCaseSos:61–63, 273` · `prSvYtTvv:300–303` · `prN91:64` · `prQuaHanChung:136–137` · `prDot10:66–67, 73–75` · `hanBpxl:179–180, 185–186` · `prDon63:~127–136`
- Trao đổi với PH, bàn giao: `prDot10:56, 406, 409, 504` · `prPhanCongGv:83`
- `prDot10:112–116` khoá `ngayCongBaoPhLonNhat` và cách trượt hạn khi Tạm dừng. Mã chạy thật không còn gọi hàm đó.
Gọi lại hàm nên tự theo, nhưng phải chạy: `prN434:168, 368–369, 823, 1001` (so với `hanSos`, sẽ đỏ khi việc chính theo bước) · `prOv3b:138, 167` · `prDot13:808` · `prLt2a:138` · `prOv13a:165` · `prN170:211, 548` · `prOv12h:187`.
Phải giữ XANH, không sửa số: phần vi phạm ở `prSvYtTvv:57–66`, `prQtv2Han:21, 54–88`, `prDot10:55`.
PA 4 tuần: `prDot33b` (cả tệp) · `prDot10:81–91` (PA cũ thứ Ba tới hết) · `prKyKqPa:54`.

## 3. Chữ hiện hạn
- Phần lớn dùng mã `{han:…}` / `{hang:…}` (`hanMacDinh.ts:112–138`), sửa một chỗ là đổi. Cần thêm mã chữ mới ở `CHU_HANG` :118 cho kiểu A, kiểu B, và "tối thiểu 3 ngày" cho `chu_nhat`, `cn_doi_gv`.
- Đang chỉ vào số ngày cũ, phải đổi mã: `huongDan/gv.ts:65, 78, 91, 104, 128, 141, 277, 752` · `tvv.ts:50, 597` · `quyCheCase.ts:14, 34, 72, 87–88` · `quyCheYThuc.ts:11, 52` · `web TinhHinh.tsx:248`. Bản tiếng Anh: `i18n/en/hd3Admin.ts:79–80`, `cauHinhCaseSos.ts:11`.
- PA: `gv.ts:753` và `hd3Admin.ts:48` ghi "PA cũ giữ kỳ cũ", sai sau khi đổi.
- Màn Hạn mặc định `HanMacDinhAdmin.tsx:30–40`: `xac_nhan_case`, `bao_ph_khac`, `sos_chinh`, `ban_giao_doi_gv.ngay` hết tác dụng. Đề xuất ẩn, GIỮ khoá (việc cũ vẫn đọc). Ô số ngày ở Case & SOS (`BangDanhSach.tsx:268–295`, `BangMoc.tsx:74`) cũng vậy.
- `so-tay.md`, `cau-hoi-logic.md`: grep N91, N333, N325, "5 ngày" không thấy dòng nào. `plan.md` 1.6: N91 (:249), N325 (:454), N333 (:462), N469 (:592).
- Câu gợi ý nhóm việc ở `server/src/worklist/mywork.ts:345` (Case), `:440` (PA), `:466` (Trao đổi với PH), `:483` (bàn giao).

## 4. PA đang chạy sang 4 tuần
- 33b **không đánh dấu PA**. `soNgayKyKqPa` (`week.ts:47`) tra bản Hạn mặc định theo ngày BẮT ĐẦU PA; bản 4 tuần do `migrate/prDot33bKqPa.ts` thêm, hiệu lực hôm sau ngày lên bản.
- Kỳ tính ở `week.ts:47–135` (`kyDai`, `hanKyGhiKetQua`, `hanKe`, `hanTuNgay`, `hanDaKhep`, `dauKyKqPa`, `hanGhiBu`), `kyPa.ts`, `congViec.ts:45–53` (N90 nhảy kỳ), `paDongBo.ts:120`, `display.ts:395–406`.
- **Phải ghi thêm dữ liệu:** ghi xong một kỳ thì `action_due` bị thay, và hạn thật có thể rời lưới (HV nghỉ, xếp bù), nên không suy lại được. Đề xuất một cột `case_interventions.ky_4_tuan_tu` = M, migrate điền một lần cho PA còn mở, có `action_due`, bắt đầu trước ngày áp, không phải PA 1 buổi, không phải bổ trợ miễn phí.
- **M không phải lúc nào cũng là `action_due`.** Hạn còn ở phía trước: M = `action_due`. Đã quá hạn: M = hạn lưới 2 tuần cuối cùng đã qua tính tới ngày lên bản. Lấy thẳng `action_due` thì các kỳ 2 tuần đã lỡ bị gộp thành 4 tuần, số "trễ" cũ đổi (`metrics.ts:634`, `tuanGhiBu`).
- Hạn ≤ M theo lưới cũ, y nguyên. Hạn > M = thứ Hai tuần M + 28 ngày × n, gộp kỳ cuối theo mốc như PA mới.
- `kyDai(batDau, soBuoi)` phải biết M. Đưa M vào `PaKy`, `DongPaKy`, `paKyCua`. `kemKy` chỉ gửi kỳ cho web khi PA kỳ dài, nên web tự có; sửa cả `CapNhatTuan.tsx:305`.
- Mọi SELECT cấp cột cho `paKyCua` phải thêm cột, thiếu là lặng lẽ tính 2 tuần: `hanChuyenLop.ts:59` · `caseLop.ts:65` · `sosAuto.ts:239` · `metrics.ts:304, 607–609, 625, 712` · `mywork.ts:956` (`cauPaGhiKetQua`, Tổng quan dùng chung) · `hieuQuaPa.ts:346`. `cases.ts` chưa xem hết từng câu; người làm grep `paKyCua` lại.
- 33b chưa lên web (theo T8), hai migrate sẽ chạy cùng lần: 33b trước, 35 sau.

## 5. Đường nhiều câu SQL
- `/my-work` (Công việc, số ở menu, nguồn chuông), `/my-work/da-xong`, `/tong-quan/v5`, `/tong-quan/tvv/em`, Tuyến. Đường và trần đã có ở `tocDoDuong.ts:44–190`.
- 33b đo `/my-work` 851 câu cho 22 người, trước và sau bằng nhau (`ban-giao-dot-33b.md:46`). Thiết kế dưới đây dự kiến 0 câu thêm: mốc vào câu có sẵn, PA thêm một cột, việc chính thêm JSON con. Chưa đo.
- `moTuyen` / `moBuocQuaHan`: thêm một UPDATE và một SELECT chụp mỗi lượt.

## 6. Thiết kế nhỏ nhất
1. `display.ts`: `hanChuNhat(ngày, tối thiểu = 3)`. `sos.ts`: khoá mốc mới + `datMoc…`. `cauHinh.ts`, `migrate.ts`, `duLieuNen.ts`, `kiemSauInit.ts`: khoá.
2. `sos.ts`: `hanPhanMeeting` (Kết quả họp, không phải vi phạm → kiểu B), `hanPhoiHop` (→ kiểu A). Trước mốc: như cũ. Chọn bước, Xếp lịch họp, họp vi phạm: không đụng.
3. `baoPhTvv.ts`: `hanBaoPh` theo mốc, trừ vi phạm / nhắc nhở; `hanBaoPhHieuLuc` như mục 1a. `phoiHop.ts:758` gọi chung.
4. `hanTruocTuanVao` thêm tối thiểu 3 ngày, câu SQL `schedule.ts` sửa cùng, tách `yeuCauDuyet.ts:119`. `hanBanGiaoGv` → `hanChuNhat`.
5. `cases.ts`: `hanXacNhan`, `hanThemPa` theo mốc, gốc `created_at`. `chonBuocSos.ts`: ghi hạn Case lúc mở, có Hoàn tác.
6. `sosCha.ts`: việc chính theo bước muộn nhất.
7. PA: cột M + migrate + `week.ts`, `kyPa.ts`. **Nên tách thành phần riêng**, không chung mã với 1–6.
8. Chữ: `hanMacDinh.ts`, `huongDan`, `quyChe*`, màn Hạn mặc định, bản tiếng Anh, `plan.md`.

**Phép kiểm cần viết**
- Bảng 7 ngày cho kiểu A, B và tối thiểu 3. Việc tạo hôm trước mốc giữ hạn cũ, tạo đúng mốc ra hạn mới, cho cả bốn việc ở 1b.
- Bản chép `mig.sqlite`: mọi việc đang mở và mọi số đúng hạn cũ, trước / sau migrate, 0 dòng khác. PA cũng vậy với mọi hạn ≤ M (sửa từ `so-pa-dang-chay.mjs`).
- Mở tuyến T6 → hạn Case T3; Hoàn tác trả hạn cũ; máy tự mở ra cùng hạn.
- HV nghỉ rồi quay lại: Trao đổi với PH sinh trước và sau mốc. Dời tuần Final: câu SQL khớp hàm.
- PA cũ: chưa tới hạn · quá 1 kỳ · quá trên 30 ngày · 1 buổi · có mốc MT gần. Công việc = hồ sơ HV = sổ nghĩa vụ.
- Cửa sổ `hanViecLonNhat` (`sos.ts:175`) đủ cho hạn dài nhất, kiểu B tới + 13.

**Bẫy khác:** ra lệnh chuyển lớp T7 / CN cho tuần kế thì "tối thiểu 3 ngày" đẩy hạn bàn giao sang T3 / T4, SAU khi HV đã vào lớp.

## 7. Luật còn mơ hồ (kèm đề xuất)
1. PA cũ hạn thứ Ba: kỳ sau thứ Ba hay thứ Năm? Đề xuất thứ Năm, như PA mới.
2. PA cũ quá hạn nhiều kỳ: "lần đang nợ" là kỳ nào? Đề xuất M như mục 4.
3. PA cũ mà HV nghỉ rồi quay lại hoặc đổi lớp sau ngày lên bản: đếm 2 hay 4 tuần? Đề xuất 4.
4. Việc chính theo bước muộn nhất: có tính hạn sửa tay, bước đã xong, đã bỏ không? Đề xuất: tính hạn sửa tay, không tính bước đã bỏ.
5. Bước GVCN khác ("Trao đổi ngắn với HV", "Khác") có theo kiểu A không? Bảng chỉ nêu GVCN gặp HV. Đề xuất có.
6. Số ngày Quản trị tự đặt có còn thắng không? Đề xuất không, ẩn ô.
7. SOS chốt trước ngày lên bản, mở tuyến sau: hạn Case giữ hay ghi lại theo ngày mở? Đề xuất ghi lại, vì các bước khác của tuyến sinh theo luật mới.
8. Trước khi mở tuyến, Case có hiện hạn không? Đề xuất để trống.
9. Ra lệnh chuyển lớp cuối tuần: chấp nhận hạn sau ngày vào lớp (bẫy ở mục 6)?
