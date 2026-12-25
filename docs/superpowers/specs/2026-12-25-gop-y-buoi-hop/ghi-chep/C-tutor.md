# N467 ý ⑦: bỏ tutor. Bảng kê, số đếm, phương án (25/12; chỉ đọc mã và bản chép, chưa mở web, chưa chạy phép kiểm)

## 0. Số trên bản chép `pisa-mig/mig.sqlite` (dữ liệu tới 24/12)
- PA mọi loại 1 852: Tutor 1 395 (75 %) · Bổ trợ 206 (bản chép không có PA kind `bo_tro_mien_phi`) · Tự học 201 · Bài tập 29 · Đề xuất khác 12 · Cách dạy 7 · Hỗ trợ học thuật 2.
- PA đang sống 989: Tutor **825 (83 %)** = 738 đang chạy + 87 chờ xác nhận. Tự học 92, Bổ trợ 43, còn lại 29.
- PA Tutor đã xong 301 (10: 11 · 11: 112 · 12: 178). Đã huỷ 269. Tạo theo tháng: 10: 314 · 11: 457 · 12: 624.
- 1 237 / 1 395 là máy gán (`preset=1`). Đang sống: chỉ 2 PA lớp kèm cặp; 825 PA do 45 GV giữ (nhiều nhất 52, giữa 13), một phần không có người.
- Case đang mở 1 198; có PA Tutor sống 791; **chỉ có PA Tutor sống: 771 Case, 258 HV** (tính cả PA đã xong cũng chỉ Tutor: 734). 33 Case có ≥ 2 PA Tutor sống.
- 458 PA Tutor đang chạy chưa có lần ghi kết quả nào. 4 PA có nháp kết quả.
- Người giữ vai Head tutor: **0**. Danh bạ `tutors` 33 dòng, cả 33 là tài khoản GV, không tutor ngoài. `tutor_nhan_xet`: **0**.
- Kết quả PA Tutor 971 lần. Dòng buổi `case_followup_buoi` 713 (≈ 1 dòng / lần ghi), tổng 1 094 buổi; 324 dòng có đánh giá, 15 dòng "xấu". 5 dòng có chữ không nằm trong ghi chú lần ghi.
- Mô tả PA Tutor sống (825): 232 chữ GV không nhắc tutor · 230 chữ GV có chữ "tutor" · 201 câu mẫu v33 (N321 bảo để yên) · 108 nhãn máy "Tutor · đến…" · 54 "Tutor n buổi/kỹ năng".
- Nhóm việc "Tutor" (`task_groups` id 4): 0 việc. Đơn vị báo cáo TUTOR: 0 báo cáo, và họp đơn vị đang tắt (`HOP_DON_VI_BAT=false`).

## 1. Đang chạy thế nào (bảng kê)

### A. Phần QUẢN LÝ tutor (không phải loại PA)
| Mục | Tệp chính | Người dùng thấy | Bỏ thì thay |
|---|---|---|---|
| Menu + trang `/tutor` (Head, GĐCN, Lead TVV, CX, QT, Head tutor) | `web/src/modules/tutor/*` (TutorPage, PanelTutor, HopTutor, TaiDanhSach, kieu); `shared/domain/dieuHuong.ts:43-88`; `App.tsx:75,101,235,469` | bảng Người dạy, tỉ lệ, "Cần chú ý", panel, thêm / gộp / tải Excel, xuất số buổi | không thay; `/tutor` chuyển về trang đầu (dòng 470 đã có) |
| API `/tutors*` (14 đường) | `server/src/tutors/{trang,taiLen,chon}.ts`; `routes/index.ts:642-667` | | xoá |
| Dòng buổi trong Ghi kết quả: ô Tutor, a/b buổi, 3 nút Có/Không, hình thức, đánh giá 1–5, nhận xét tutor | `cases/BuoiTutorO.tsx`; `CapNhatTuan.tsx:203-240`; `shared/domain/paDongBo.ts:93-200`; `cases/cases.ts:4441-4660` | form ghi kết quả PA Tutor | một ô kết quả như PA khác (đúng ý ②) |
| Lưới Kết quả PA, nháp Tutor, "Mở đầy đủ" | `paDongBo.ts:101,184`; `mywork.ts:946,1561`; `cases.ts:4793-4875`; `PaDangChay.tsx` | tick ghi nhanh PA Tutor | đi chung đường PA thường |
| Lịch sử kết quả + tên tutor trên thẻ PA | `CasePanel.tsx:1049-1190, 1571`; `loTrinh/ghiNhan.ts:50-52` (Ghi nhận ở hồ sơ) | "3/10 buổi · tên tutor" | nội dung + người ghi |
| Ô "Tìm GV, tutor…" | `ui/PeoplePicker.tsx:86-195` | nhóm Tutor | bỏ nhánh tutor |
| Vai Head tutor + quyền `tutor.view/manage` | `people.ts:18-249`; `nhomQuyen.ts:71`; `seed/data.ts:61-116`; `platform/nav.ts:36-76`; `accounts.ts:148-352`; `SuaVaiChiNhanh.tsx:12`; `AccountsAdmin.tsx:511`; `OverviewPage.tsx:57`; `permissions.ts:991` | chọn vai, ma trận quyền | bỏ vai khỏi ô chọn (0 người giữ) |
| Thùng rác `tutor`, `nhan_xet_tutor`; xoá tài khoản; đóng chi nhánh; Nhật ký `tutor.*` | `thungRac.ts:18`; `khoiPhucRac.ts:16-36`; `DaXoaAdmin.tsx:28`; `xoaTaiKhoan.ts:131-134`; `dongChiNhanh.ts:47`; `nhatKy.ts:130` | | 0 mục trong thùng; giữ nhãn nhật ký cũ |
| Hướng dẫn "?" | `shared/huongDan/headTutor.ts` (cả tệp); `ql.ts:7,366-367,444-445,483`; `cx.ts:9,68-95`; `gv.ts:159,773-776`; `admin.ts:220`; `index.ts` | | xoá mục |
| Họp "Tutor part-time" (đang tắt) | `worklist.ts:14-42`; `meeting.ts:29-36,776-815`; `MeetingPage.tsx:49,159`; `baoCaoDonVi.ts`; `initBanChinh.ts:29-111` | không thấy | gỡ sau cùng |
| Nhóm việc "Tutor"; hạng mục N427 (duyệt, chưa code) có "Tutor" | `task_groups`; `worklist.ts:36` | ô chọn Hạng mục | ẩn nhóm; bỏ khỏi N427 trước khi code |
| Câu tiếng Anh | `shared/i18n/en/{tu,tub,tutor2,tutor2Pdc,tutor2Trang,tutor2Web}.ts` + rải rác | | xoá khoá thừa |
| Phép kiểm | `prTu, prTu22, prTub, prTutor2, prTutor5, prTutorLo, prSuaTutorP1` (~1 650 dòng); một phần `prPa, prDot11Case, prKv, prOv12h, run.ts`; `tocDoDuong.ts:343-351` | | xoá theo PR tương ứng |

### B. LOẠI PA `tutor` ("Học Tutor")
| Mục | Tệp chính | Người dùng thấy |
|---|---|---|
| Danh mục loại PA + chip chọn | `cases.ts:632-717`; `cauHinhCaseSos.ts:71`; `FormPa.tsx:72-101`; `KhoiChonPa.tsx:73`; Cấu hình `BangDanhSach.tsx:236` | GV chọn "Học Tutor" |
| Quy chế SOS → PA máy gán (SOS3 ở MT1/MT2: đến MT kế; MT3+, RF mọi mức: đến lúc thi) | `sos.ts:53-95`; `sosAuto.ts:68-135`; cấu hình `moc_sos` (bản đang dùng đúng như vậy) | PA chờ xác nhận, việc "Chọn / Xác nhận PA" |
| Sửa điểm Tự học → Tutor hỏi lại | `chonPa.ts:32-33`; `sosAuto.ts:207` | |
| Không đạt kỳ vọng sau lên FT → Case + PA Tutor (N107, N163) | `normal/kyVong.ts:184-511`; `cuoiKhoa.ts:372-1002`; `PanelXetKyVong.tsx:39-134`; `KetLuanKhoa.tsx:185`; `BangKqdrLopFt.tsx:221-255`; `CuoiKhoaLop.tsx:611,798,843,1102`; `quyCheVanHanh.ts:102`; `BangMoc.tsx:187`; cột `lo_trinh_tiep_theo.ky_vong_tutor` | ô số buổi Tutor, câu "Case + Tutor n buổi" |
| Chip "Tutor" ở hộp Chờ duyệt | `duyet/loaiYeuCau.ts:232` | |
| Chữ quy chế cũ | `server/src/cases/sos.ts:72-84`; `sos.ts:86-87` (nhãn "Tutor · đến…") | |
| Chữ đã lưu trong DB | mô tả PA, `journey_events` 1 619 dòng, `audit_logs` 1 912, chuông 33, mốc Case 70, ghi chú kết quả 76, Báo cáo PH 27 | chữ cũ có "Tutor" |

### C. KHÔNG thuộc tutor (đừng xoá nhầm)
- **Không có loại PA "Mini Test".** Mini Test là kết quả cuối của Bổ trợ miễn phí (bảng `mini_test`). Không dính tutor, giữ.
- Bổ trợ / Bổ trợ miễn phí (có Người dạy, số buổi): giữ.
- Khối "PA đang chạy", lưu nháp kết quả, ô Số buổi: làm cùng đợt Tutor (N54) nhưng dùng cho MỌI PA, giữ.
- Phân tích, Tổng quan, hàm đêm, chuông: không có phần riêng cho tutor (chỉ hiện tên loại PA; hàm đêm chỉ quét thẻ Duyệt PA chung).

### Theo vai (hiện nay)
GV bộ môn: chọn / xác nhận PA, ghi kết quả có dòng buổi. GVCN: xem. Head / GĐCN: trang Tutor, Xét kỳ vọng nhập số buổi. CX, Lead TVV: xem trang Tutor. QT: thêm quyền + cấu hình. Head tutor: không ai. TVV, BPXL, Admin: không đụng.

## 2. Luật liên quan
- N17: Không đạt kỳ vọng do Trung tâm → Case + Tutor 10 buổi/kỹ năng; Học viên → ghi phương án, không Case. Còn, N163 sửa vế sau.
- N43: Head tutor xem như GV. Hết nếu bỏ vai.
- N54: phần Tutor chỉ để làm rõ kết quả + đánh giá tutor. Hết; riêng "PA đang chạy" + lưu nháp giữ.
- N56 ⑥ ⑦: cảnh báo trang Tutor, trang đầu Head tutor. Hết. ① – ⑤ giữ.
- N107: Xét kỳ vọng, Trung tâm → Case + PA Tutor. Phải viết lại nếu bỏ loại.
- N131: PA nhiều buổi ghi 2 tuần (ý ② đổi 1 tháng). N151: xác nhận rồi mới ghi. Còn.
- N163: Học viên chọn số buổi (mặc định 5; 0 = không Case). Mất chỗ dựa nếu bỏ loại.
- N321: nội dung PA GV tự ghi; câu mẫu cũ "để yên". Còn.
- N339: số buổi / người dạy ghi ở Kết quả, không bắt buộc. Phần Tutor hết, Bổ trợ còn.
- K5 / K22: không xoá cứng; PR đụng trạng thái / migrate thử trên bản chép.

## 3. Ý mới đụng gì, chỗ dễ hỏng
- Hai cách hiểu: **(1)** bỏ QUẢN LÝ tutor (mục A), vẫn còn loại PA "học thêm 1–1". **(2)** bỏ cả A và B.
- Theo chữ, (2) hợp hơn: "bỏ sạch sành sanh những gì liên quan đến tutor". Câu trước đó nói "đánh giá tutor bỏ hết", rồi "mình **cũng** sẽ bỏ tutor" = rộng hơn đánh giá. Nhưng buổi họp cùng ngày vẫn nói "chưa kịp xếp tutor", "HV không cần tutor thì ghi lý do", và PA nay chủ yếu là học tutor. Lời không nói trung tâm thôi dạy kèm hay web thôi nhắc. **Phải hỏi; không tự đổi 83 % PA.**
- Đổi tên "Học Tutor" thành "Học kèm 1–1" chỉ đúng khi chủ SP chọn (1). Chủ SP chọn (2) mà làm vậy là giữ tutor dưới tên khác.
- Mất dữ liệu:
  - 4 nháp kết quả có dòng buổi: bỏ dòng trên form thì phải dồn chữ vào ô ghi chú, không thì mất chữ đang gõ.
  - Ghi chú PA Tutor được miễn trần 200 ký tự (`cases.ts:4506, 5369`): sửa lần ghi cũ dài phải giữ được (luật "chữ cũ").
  - 5 dòng buổi có chữ ngoài ghi chú: lịch sử vẫn phải đọc `nhan_xet`, chỉ bỏ tên tutor.
  - PA đã tạo dùng tên theo bản cấu hình cũ (`tenLoaiPa(kind, pb)`): đổi tên ở Cấu hình KHÔNG đổi PA cũ, phải sửa trong mã.
- Cấu hình không tự tắt được: Cấu hình không cho ẩn PA còn nằm trong ô Mốc SOS; lượt SOS đang chạy giữ bản mốc cũ. Cần chặn trong mã (`academicSupportFor` và cả bản gốc `cauHinhGoc`).
- Nếu huỷ hết PA đang chạy: 771 Case / 258 HV cùng sinh việc "Thêm PA" (GV nặng nhất ~50 việc), trái lời than ở ý ③ "GV không theo kịp".
- "Màn không còn chữ tutor" chỉ đạt cho chữ MÁY viết. Chữ GV đã gõ (230 mô tả đang chạy, ghi chú, Báo cáo PH) và nhật ký giữ nguyên.
- Thẻ Duyệt đề xuất PA / giữ PA đang chờ (1 thẻ) có thể là loại Tutor: phải duyệt được bình thường.

## 4. Phương án

### P1: chỉ bỏ quản lý (cách hiểu 1). Cỡ vừa
- Thấy: mất menu Tutor, mất dòng buổi / đánh giá; PA còn lại đổi tên "Học kèm 1–1"; quy chế SOS và kỳ vọng chạy y như cũ.
- Bấm: ghi kết quả còn 1 ô + Lưu, ít hơn nay. Được: không đụng luật, không đụng 825 PA. Mất: trái chữ "bỏ sạch" nếu chủ SP muốn hết cả việc học kèm.

### P2: bỏ cả loại, PA đang chạy chạy nốt (cách hiểu 2). Cỡ lớn. **Khuyến nghị nếu chủ SP xác nhận (2)**
- Không tạo PA tutor mới ở bất cứ đâu (chip, quy chế, kỳ vọng).
- 738 PA đang chạy: chạy nốt, ghi kết quả bằng form chung; tên loại hiện "Học thêm (cũ)"; đến mốc thì tự kết thúc như nay. Không đẻ việc mới.
- 87 PA chờ xác nhận: huỷ có nhật ký, khôi phục được; việc "Chọn PA" đổi thành "Thêm PA" (87 đổi 87).
- **SOS bắt buộc gì:** vẫn phải có ít nhất 1 PA, hạn như nay (SOS3 3 ngày, còn lại 5; Case nhẹ không bắt). Ô mốc nào đang là Tutor thì để TRỐNG: GV tự chọn. Việc phối hợp SOS không đổi.
- GV chọn: Xếp tự học · Điều chỉnh cách dạy · Tăng cường bài tập · đề xuất "Hỗ trợ học thuật" / "Khác" (Head duyệt).
- Không khuyên tự gán "Tự học" thay: SOS3 bị máy hạ mức hỗ trợ mà GV không hề chọn.
- Kỳ vọng Không đạt · Trung tâm: vẫn mở Case theo kỹ năng, không kèm PA (việc "Thêm PA"). Học viên: chỉ ghi phương án, không Case (về đúng N17); bỏ ô số buổi.
- Bấm: thêm PA = chọn loại + Nội dung + Lưu (như nay khi không có PA máy).

### P3: bỏ loại, đổi hết sang "Tự học". Cỡ vừa, migrate nặng. Không khuyên
- Thấy gọn ngay. Mất: lịch sử nói sai (HV đã học kèm thành "tự học"), khó lùi, số hiệu quả PA ở Phân tích lẫn hai loại.

### Loại thêm: kết thúc hết PA tutor đang chạy
Không khuyên: 771 việc "Thêm PA" đổ một lúc.

### Thứ tự PR (mỗi PR tự chạy được)
1. **PR-T1, gỡ trang + vai** (đúng cho cả hai cách hiểu, làm được ngay): menu, `/tutor`, API `/tutors*`, `server/src/tutors`, `web/modules/tutor`, hướng dẫn, quyền `tutor.*`, vai Head tutor khỏi ô chọn, thùng rác loại tutor, nhóm việc ẩn. Ô chọn tutor trong form Kết quả còn dùng `/tutors/chon` nên làm CÙNG T2, hoặc để riêng đường đó đến T2. Không migrate dữ liệu.
2. **PR-T2, bỏ dòng buổi**: form Kết quả PA Tutor = một ô như PA khác; lưới + nháp đi đường chung; dồn chữ 4 nháp; lịch sử đọc nội dung cũ không tên tutor; Ghi nhận ở hồ sơ lấy người ghi. Ghép được với đợt mẫu kết quả (ý ②), tránh sửa `CapNhatTuan.tsx` hai lần.
3. **PR-T3, ngừng tạo mới** (chỉ sau khi chủ SP chọn): ẩn loại, chặn trong `academicSupportFor` + Thêm / Thay / Đề xuất PA ở máy chủ, đổi nhãn loại cũ, nhãn "Tutor · đến…" và chữ quy chế. (P1: T3 chỉ là đổi tên.)
4. **PR-T4, kỳ vọng FT**: bỏ số buổi, không tạo PA; sửa câu ở 6 màn + Cấu hình; N17 / N107 / N163 ghi lại.
5. **PR-T5, migrate một lần**: 87 PA chờ → huỷ + dòng `sos_case_history` để trả lại (khuôn `prSosTamPa`), khoá `demo_config`. Chỉ P2. Chạy thử trên bản chép, có số trước / sau.
6. **PR-T6, dọn**: đơn vị họp Tutor, khoá tiếng Anh, seed, CODE_MAP, Rulebook dòng "đã thay".
- T1, T2 nhỏ / vừa; T3, T4, T5 vừa; T6 nhỏ.

### Giữ dữ liệu cũ và cách lùi
- KHÔNG drop bảng / cột: `tutors`, `tutor_nhan_xet`, `case_followup_buoi`, `ky_vong_tutor`, kind `'tutor'` giữ nguyên. Không sửa chữ người dùng đã gõ, không sửa nhật ký.
- Màn cũ: PA `tutor` hiện một nhãn mới duy nhất (một chỗ: `tenLoaiPa`); dòng buổi chỉ còn nội dung.
- Lùi: T1–T4 = revert PR (dữ liệu nguyên). T5 = hàm khôi phục đọc nhật ký + Turso bản sao trước deploy. Vai: dòng `roles` giữ, chỉ thôi mời chọn.

## 5. Câu phải hỏi chủ SP
1. **Trung tâm còn cho HV học kèm 1–1 không, hay chỉ bỏ quản lý tutor trên web?** Còn dạy → P1 (đổi tên "Học kèm 1–1"). Thôi dạy → P2. Khuyến nghị: nếu còn dạy thì P1, vì web vẫn phải ghi được việc đang làm thật; theo chữ lời anh/chị thì nghiêng P2.
2. (P2) SOS3 và MT3+ từ nay bắt buộc gì? Khuyến nghị: GV tự chọn PA, hạn như cũ, máy không gán thay.
3. (P2) 738 PA đang chạy: chạy nốt hay kết thúc hết? Khuyến nghị: chạy nốt.
4. (P2) Không đạt kỳ vọng do Trung tâm: còn mở Case không? Khuyến nghị: mở, GV thêm PA. Do HV: thôi Case.
5. Chữ "tutor" GV đã tự gõ và câu mẫu cũ (N321) để yên? Khuyến nghị: để yên.

## Chưa kiểm / đoán
- Chưa mở web, chưa chạy phép kiểm; hành vi ô mốc trống → việc "Thêm PA" suy từ mã (`createPresetPlan` trả null, `hanThemPa`).
- 27 Báo cáo PH có chữ tutor: đoán là chữ GV gõ.
- Danh sách dòng mã là điểm chính, không phải mọi dòng có chữ "tutor" (~290 tệp kể cả phép kiểm và chữ dịch).
