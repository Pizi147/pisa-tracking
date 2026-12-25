# R2 · Vi phạm (Đợt 35): sự thật trong mã, main 9bc4a94e6
Chỉ đọc mã + đếm trên bản chép mig.sqlite (dữ liệu tới 24/12). Chưa chạy phép kiểm nào. `S/` = server/src, `W/` = web/src/modules, `D/` = shared/domain. "Đề xuất" = ý của người đọc mã, chủ SP chưa chốt.

## 1. Bỏ việc TVV nhắc nhở sau 3 ngày
- Nơi DUY NHẤT sinh việc mới: hàm đêm `S/ops/doiChieuSo.ts:77` gọi `nhacNhoDem` (import :17), chạy trước `ghiSoViecChiNhanh`.
- Hàm chính `S/yThuc/nhacNho.ts` `doiChieu` có 3 phần:
  (a) đóng hàng `mo` khi nhắc nhở vào lần xử lý / rời lộ trình; (b) mở lại hàng cũ khi Hoàn tác (`ve`) hoặc lộ trình về; (c) khối `const cho = …`: thêm hàng mới. (c) chạy ở hai lối: đêm, và khi HV đang có việc nhắc nhở mở (mọi lần ghi).
- Cách gỡ gọn nhất: bỏ dòng gọi đêm + `nhacNhoDem` + khối (c) + `NGAY_CHO`, `MOC`, `dem`. GIỮ (a), (b): việc cũ vẫn chạy nốt. Chỉ bỏ dòng gọi đêm thì CHƯA đủ, việc đang mở vẫn nhận thêm mục.
- Không cần hàm đêm để đóng việc: các đường đối chiếu khác vẫn gọi: `S/yThuc/trangThai.ts:365–367` (`chotHanXuLy`, `nhacNhoTheoLoTrinh`), `xuLy.ts:1287, 1307, 1423`, `S/duyet/loaiYeuCau.ts:666`, `S/classes/luatLoTrinh.ts:920`, `S/fasttrack/cycles.ts:202`, `S/normal/regular.ts:467`, `S/students/students.ts:682, 759`.
- GIỮ trong cùng tệp: `tinViPhamTvv`, `nguoiNhanTin`, `goTinViPhamTvv` (tin TVV, câu 3).
- GIỮ để việc cũ báo / trả lại / đếm được: cột `viec_bao_ph.nhac_nho_id` + trigger (`S/schema.sql` khoảng 2467–2506), `D/baoPhTvv.ts:16, 42–48`, `D/chuong.ts:121`, `S/worklist/giaoViec.ts` (1814, 2886, 2898, 3096–3103, 3276), `moViec.ts:105–110`, `dongMacDinh.ts:46`, `S/yThuc/baoPhTvv.ts:79, 601, 761, 1392`, `traLai.ts`, `tuyen.ts:1421`, `S/yThuc/board.ts:224, 268`.
- Số đếm dính: Đã xong `S/phanTich/viecDaXong.ts:177–187`, sổ `nghia_vu` (`doiChieuSo`), `S/classes/hocVienLop.ts:474`. Tự hết khi việc cũ hết, không phải sửa.
- Chuông: việc mới của TVV đọc từ `/my-work`, hết việc là hết chuông. Tin "Nội dung mới" chỉ khi thêm mục, hết theo (c).
- **BẪY 1 (lớn):** `D/yThuc.ts:583` `viPhamDangCho`: nhắc nhở ghi từ 20/12 (`CHO_MAI_TU_NGAY_GHI`, :563) không có việc thì nằm "Vi phạm đang chờ" MÃI. Bỏ việc mà không sửa vế này thì chúng kẹt vĩnh viễn. Đề xuất: `chiNhac` không có việc mở → vào thẳng Lịch sử (khớp luat-moi "giữ nguyên trong Lịch sử").
- **BẪY 2:** đừng xoá hằng `CHO_MAI_TU_NGAY_GHI`, `nhacNho.ts:133` dùng làm mốc tin TVV.
- Số trên bản chép: 53 nhắc nhở của 49 HV, 24 cái (23 HV) ghi từ 20/12, 0 hàng việc nhắc nhở, 0 nhắc nhở nằm trong lần xử lý. Bản web đã lên 25/12 thì mỗi đêm trước ngày gỡ có thể sinh thêm; số việc cũ lúc lên bản phải đếm lại.

## 2. Một loại vi phạm
- Lưu: `violations.chi_nhac` 0/1 (`S/schema.sql:1996`, migrate `prTinhHinh.ts:27`).
- API: `S/routes/index.ts:1754` (POST một), `:1763` (POST nhiều), `:1803` (PATCH đổi loại). Ghi: `S/yThuc/violations.ts:283–295, 355, 442`. Sửa: `:538–563`.
- Form duy nhất: `W/yThuc/RecordViolationPanel.tsx:341–344` (công tắc "Vi phạm / Chỉ nhắc nhở"), chữ theo công tắc :140, 141, 289, 303, 314, 358, 423.
- Chỗ LỌC `chi_nhac = 0`: bậc và 3 vi phạm / 2 tuần `S/yThuc/trangThai.ts:161`; việc vi phạm `:450`; `xuLy.ts:94, 121, 1177`; huỷ lần hết vi phạm `tuyenQuaHan.ts:74`; `tuyen.ts:1486`; HV của tôi `S/worklist/hvCuaToi.ts:85`; Phân tích `S/phanTich/yThucPhanTich.ts:57`; báo cáo `S/yThuc/thongKe.ts:111, 118, 130, 138, 192`.
- Chỗ chỉ nhận nhắc nhở (kèm vào lần): `xuLy.ts:101, 678, 1385`.
- Chỗ KHÔNG lọc: `S/loTrinh/ghiNhan.ts:32`, `chuDaGhi.ts:97`, `yThucPhanTich.ts:271`, `viecDaXong.ts:260`, `mywork.ts:330`, `S/classes/intake.ts:548` (có vi phạm thì không gỡ HV).
- Xuất Excel: chỉ tab Ý thức ở Phân tích (`W/phanTich/YThucPhoiHop.tsx:70–82`), lấy số máy chủ đã lọc. Không thấy đường xuất vi phạm sang CRM hay danh sách HV.
- **BẪY 3:** máy tự rút vi phạm bằng `chi_nhac = 1` + `rut_luc` (`tuyenQuaHan.ts:44`); đặt lại 1→0 thì tính lại (`violations.ts:563`). KHÔNG bỏ cột, KHÔNG bỏ bộ lọc, KHÔNG đổi dữ liệu cũ. Không đụng thì bậc 49 HV không đổi.
- Máy chủ làm trước được (không đổi bố cục):
  · hai POST: `chiNhac: true` → lỗi 400 "đã bỏ Chỉ nhắc nhở, tải lại trang". Đề xuất CHẶN, không lặng lẽ bỏ qua: trang cũ còn mở mà bỏ qua thì lời nhắc thành vi phạm thật, tính 3 / 2.
  · PATCH: cấm 0→1; vẫn cho 1→0 ở máy chủ (HV đó tính lại 3 / 2), nhưng gỡ công tắc thì web hết lối bấm. Sửa chữ của nhắc nhở cũ vẫn được, vì web gửi kèm `chiNhac: true` khi bản ghi đang là 1.
- **BẪY 4:** công tắc web phải gỡ CÙNG PR với chặn ở máy chủ. Đây là gỡ một điều khiển (:341–344) + chữ "Vi phạm / Nhắc nhở".
- Chữ "Vi phạm / Nhắc nhở" (menu, nút, tab, hướng dẫn): `D/hocVienLop.ts:451, 463`, `W/congViec/mucTask.ts:5`, `W/classes/thaoTacDongHocVien.tsx:25`, `W/yThuc/ClassYThucCard.tsx:485, 532`, `StudentYThucSection.tsx:321, 382`, `shared/huongDan/gv.ts:190, 192, 521, 574, 604, 606`, `ql.ts:185–187, 506`, bản Anh (`c, d, gd1, gd7, hd, hdV2, hdV3a, hdV3b, tinhHinhUi, tlV5, n246`).
- GIỮ nhãn "Nhắc nhở" trên dòng cũ: `S/yThuc/violations.ts:107`, `W/yThuc/DongViPham.tsx:25`, `ClassYThucCard.tsx:290, 326, 363`. Lọc "Nhắc nhở" ở Hồ sơ HV (`StudentYThucSection.tsx:382`): chờ khung.
- Nhánh chết sau khi chặn: tin "Nhắc nhở" cho GVCN `xuLy.ts:1001–1011`, `D/quyChe.ts:35`, `D/cauTin.ts:236`. Hai cái sau vẫn cần để đọc tin cũ.

## 3. TVV nhận tin, chỉ thành việc khi GVCN đã xử lý
- TIN đã có: `tinViPhamTvv` (`nhacNho.ts` khoảng 130), gọi ở `violations.ts:361, 473` và khi Hoàn tác. Chỉ để biết, mở tab Ý thức. Chưa có TVV → Lead TVV → Head. Người ghi không tự nhận. Vi phạm lộ trình cũ không báo.
- VIỆC đã có: `sinhViecBaoPh` (`S/yThuc/baoPhTvv.ts:204`), hạn 3 ngày. Gọi ở `xuLy.ts:279` (GVCN nâng 1 bậc: ngay), `:2114` (Không nâng / Vượt / Ngoài thang: khi Head duyệt hoặc quá hạn tự chốt), `:1676` (đổi bậc).
- "Chỉ ghi nhận" không sinh việc. Đúng luật.
- THIẾU: gần như không. Chỉ bỏ nguồn thứ hai (câu 1). Khi có cột ở câu 5 thì thêm "· đề xuất nâng bậc" vào tin (chưa chốt).
- Lỗi liền kề: `baoPhTvv.ts:233` sinh Xếp lịch họp + Kết quả meeting theo `kind`. "Không nâng" lưu bằng `kind` của bậc cũ, nên HV đang ở RP 2.1 + M bị sinh lại meeting (T5 §3g ghi 4 lần). Xem câu hỏi M2.

## 4. "Không nâng" → "Không nâng bậc VP" (6 chỗ hiện chữ)
- Web: `W/yThuc/XacNhanXuLyPanel.tsx:598` (nút; nhãn dài hơn, xem lại nút đoạn ở 1440 và 1280).
- Thẻ Head duyệt: `S/duyet/loaiYeuCau.ts:172` `CACH_NHAN`. Tiêu đề tính LÚC ĐỌC (:703) từ mã `cach`, nên thẻ cũ tự đổi chữ, không migrate.
- Mô tả việc: `S/yThuc/trangThai.ts:497` "Không nâng bậc". Tính lúc đọc.
- Câu lỗi: `S/yThuc/xuLy.ts:1220`. Hướng dẫn: `shared/huongDan/ql.ts:748`.
- Bản Anh (khoá là nguyên văn tiếng Việt, đổi cùng lúc): `shared/i18n/en/tinhHinhUi.ts:65`, `tinhHinh.ts:5`, `hdb.ts:120`, `hd3Gv.ts:204`, `cv6.ts:16`. Hai khoá cuối không còn nơi gọi trong web / máy chủ / hướng dẫn: xoá được.
- Phép kiểm: `prLuat5.tests.ts:154`, `prN187.tests.ts:60`. Chữ trong chú thích / tên phép kiểm: không bắt buộc.
- Sổ tay `docs/pta/so-tay.md`: không có chữ này. `plan.md` 1.6 N1, N126, N187, N295 có; PTA ghi luật mới thắng.
- Chuông đã lưu trong bản chép: 0 dòng có chữ này. "Giữ bậc" ở chuyển lớp / quay lại học là nghĩa khác, để nguyên.

## 5. GV đề xuất nâng bậc (phần dữ liệu)
- Chưa có cột. KHÔNG dùng lại `yeu_cau_xu_ly` (nghĩa cũ là ép GVCN xử lý, N230 đã bỏ).
- Thêm `violations.de_xuat_nang INTEGER NOT NULL DEFAULT 0`: `S/schema.sql` (bảng violations) + tệp migrate mới theo mẫu `S/migrate/prN301.ts`, gọi ở đầu `S/migrate.ts` cạnh :314. Chỉ thêm, chạy lặp không làm gì.
- Ghi: `violations.ts` `DongDaKiem` :274, `ghiViPham` :283–295 (số cột và số `?` đi theo mảng), input :324, :382; sửa :515–563 (+ lịch sử); `banMoiVp` :507; hiện `shapeViolation` :105–123; `S/yThuc/board.ts:257`; routes 1754, 1763, 1803; sửa sau trả lại `S/yThuc/traLai.ts:465`.
- Mặc định 0. Không sinh việc, không đổi hạn, không vào `trangThai.ts`. Thùng rác chép theo tên cột (`S/platform/thungRac.ts:177, 253`) nên tự mang theo.

## 6. "Học Tutor" → "Kèm 1-1 với GV"
- DB lưu mã `case_interventions.kind = 'tutor'`. Tên nằm TRONG MÃ: `D/cases.ts:641` (`NHAN_LOAI_PA_GOC`); khoảng 60 chỗ đọc qua `INTERVENTION_KIND_LABEL` tự đổi theo. Không chỗ nào so chuỗi tên để quyết luật.
- Quản trị đổi tên được: bảng `cau_hinh_phien_ban`, loại `phuong_an`, bản lưu đè tên gốc. Bản chép: 0 dòng `phuong_an` → không cần migrate. **BẪY 5:** nếu DB thật đã có bản `phuong_an` thì đổi mã không ăn; phải kiểm một câu trước khi lên bản, có thì thêm phiên bản mới theo mẫu `S/migrate/prB504.ts`.
- Chuỗi cứng phải sửa: `S/cases/sos.ts:72, 75, 78`; `S/normal/kyVong.ts:511`; `S/duyet/loaiYeuCau.ts:232` (chip "Tutor"); `D/sos.ts:86–87` ("Tutor · đến MT{x}", "Tutor · đến lúc thi"); bản Anh `b.ts:1793`, `d.ts:597–598`.
- Bản Anh: THÊM khoá mới, GIỮ khoá "Học Tutor" (lịch sử cũ còn câu này, `prEn.tests.ts:123–124`).
- Còn chữ "Tutor" theo nghĩa buổi học / người dạy: `BuoiTutorO.tsx`, `CapNhatTuan.tsx:497`, `BangKqdrLopFt.tsx:107, 254`, `CuoiKhoaLop.tsx:611, 798, 1102`, `PanelXetKyVong.tsx:65–134`, `BangMoc.tsx:187`, `KetLuanKhoa.tsx:185`, `D/quyCheVanHanh.ts:103`, `D/worklist.ts:16, 42`, `huongDan/gv.ts:774, 777`, `ql.ts:248`. Thuộc phần "bỏ quản lý tutor", xem M4.
- Lịch sử cũ: nhãn loại hiện TÊN MỚI cả ở PA cũ. Nhưng tên PA ưu tiên câu người gõ (`cases.ts:2140`): bản chép có 319 PA bắt đầu bằng "Học Tutor" (308 đang mở / dự kiến), những câu này giữ nguyên. Dòng lịch sử `chon_pa` đã lưu chữ (`S/cases/chonPa.ts:118–121`) và 19 chuông cũ cũng giữ.
- KHÔNG đổi `D/paDongBo.ts:271` `laCauMauPaCu`: nó nhận câu mẫu cũ "Học Tutor … 1–1".
- Phép kiểm dính: `sosV3.tests.ts:57–60`, `prDot11Case.tests.ts:375, 391`, `prDot6.tests.ts:108`, `cauHinhCaseSos.tests.ts:231`, `prPa.tests.ts:622, 626`. Chuỗi "Học Tutor" chèn làm mô tả ở phép kiểm khác: để yên.

## 7. Chia việc (đề xuất, theo thứ tự)
| Việc | Tệp chính | Phép kiểm viết mới |
|---|---|---|
| B1 Gỡ việc nhắc nhở | nhacNho.ts, doiChieuSo.ts, D/yThuc.ts:583 | Chạy đêm 5 ngày: 0 việc mới. Việc cũ mở: báo, trả lại, Hoàn tác được, không nhận thêm mục. Nhắc nhở không việc → Lịch sử |
| B2 Một loại | routes, violations.ts, RecordViolationPanel, chữ + bản Anh | POST `chiNhac:true` → 400. PATCH 0→1 bị chặn, 1→0 được. Nhắc nhở cũ sửa chữ được |
| B3 Chữ "Không nâng bậc VP" | 6 chỗ ở câu 4 | Sửa 2 phép kiểm cũ; thẻ cũ hiện chữ mới |
| B4 Cột đề xuất | schema, migrate, violations.ts, board.ts, routes, traLai.ts | Migrate 2 lần. Bật cờ: không việc, không đổi hạn, không đổi bậc. Trả lại + sửa giữ cờ |
| B5 Tên PA | cases.ts:641, sos.ts (hai tệp), kyVong.ts, loaiYeuCau.ts, bản Anh | Nhãn mới ở PA cũ; lịch sử cũ giữ chữ; câu mẫu cũ vẫn nhận |
- Trên bản chép mig.sqlite: chụp bậc + "3 / 2" của mọi HV trước và sau B1, B2 → không HV nào khác.
- B1 và B2 cùng một PR: B1 trước mà vẫn ghi được nhắc nhở thì GV nhắc mà không ai báo PH. B2, B4 cùng sửa `violations.ts`: làm nối tiếp. B3, B5 cùng sửa `loaiYeuCau.ts`, khác dòng.
- `nhacNho.tests.ts` gọi hàm đêm ở khoảng 22 chỗ, `prDot18b.tests.ts:90, 288, 297` cũng gọi: phải dựng hàng việc cũ bằng tay. Phép kiểm dùng `chiNhac`: prDot13, 18b, 23a, 24b, 28d, prE, prF, prP1YThuc, prTinhHinh, prYt4.

## Chỗ luật còn mơ hồ
- **M1** Việc nhắc nhở cũ đã rời (thu hồi lần xử lý, HV Lưu trữ rồi quay lại học): nay sinh lại với hạn mới. Đề xuất: không sinh lại; riêng Hoàn tác thì vẫn về việc cũ.
- **M2** "Không nâng bậc VP" ở HV đang RP 2.1 + M: có họp lại không? Mã đang sinh meeting. Đề xuất: không.
- **M3** Nhắc nhở cũ có nút "Xử lý" không? luat-moi mục 4 ghi "bấm vi phạm nào cũng Xử lý", trừ hai loại, không trừ nhắc nhở. Mã chặn xử lý riêng (`xuLy.ts:121`), chỉ cho đi kèm vi phạm. Xử lý được thì có thể đổi bậc HV, trái "không HV nào đổi bậc" nếu hiểu chặt.
- **M4** "Tutor" ở nghĩa buổi học / Case Tutor / số buổi: đổi luôn hay chỉ đổi tên loại PA? Chip Head duyệt viết ngắn thế nào?
- **M5** GVCN tự ghi vi phạm có ô đề xuất không? Đề xuất: ẩn, máy chủ bỏ qua cờ. TVV có thấy cờ trong tin không?
