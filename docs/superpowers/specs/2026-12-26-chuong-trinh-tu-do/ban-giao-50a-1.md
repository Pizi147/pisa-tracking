# Bàn giao Đợt 50a-1 · Chương trình không có Test, phần máy chủ (Việc 0 đến 7)

Nhánh `phong/dot-50a-1-may-chu`, cắt từ `d187604e8`. Chưa push, chưa mở PR, chưa chạy `npm run check` đầy đủ (PTA xếp lượt). Việc 8 đến 10 (màn) thuộc 50a-2.

## 1. Đã làm

| Việc | Nội dung | Phép kiểm (`prDot50a.tests.ts`) |
|---|---|---|
| 0 | Mốc so 50a-0: bốn lớp cũ và `/my-work` của Head, Admin | 50a-0 |
| 1 | `khongCoTest`, "Đạt từ 0" = chỉ có điểm (`chi-diem`), môn tự đặt `m:<tên>`, `khongChiaMon` | 50a-1 |
| 2 | Số 0 không rơi về 70 %: không đạt / chưa đạt, SOS, Case, Phối hợp | 50a-2 |
| 3 | Quản trị lưu chương trình không có Test, lớp chụp lúc tạo | 50a-3 |
| 4 | Lớp không hết khoá, không tự kết thúc, không tự sinh bài, 0 môn chỉ GVCN | 50a-4 |
| 5 | Cột "Test mới" ở Kế hoạch Test, tên "Test" mọi nơi, huỷ bài chưa điểm khi rời lớp | 50a-5 |
| 6 | Môn tự đặt ở xếp lịch, nhập điểm, Vi phạm, Case, id ô điểm (Tổng quan, Phân tích GV, Báo cáo, Quá hạn chấm) | 50a-6 |
| 7 | Báo cáo PH mỗi tháng theo ngày bật, migrate | 50a-7 |

Phép cũ sửa: `prOv6b2.tests.ts` một dòng (`lapMoiTuan: 0` nay hợp lệ, đổi ca sai sang 53).

## 2. Câu K19

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A1, A2 | Việc Chấm Test sinh từ bài Head xếp, gắn HV · lớp · lượt; GV của môn làm, 0 môn thì GVCN | 50a-4, 50a-5 |
| A3, G4 | Xong = đủ ô điểm. Huỷ bài hoặc HV rời lớp thì hết việc, vì việc tính khi đọc | 50a-5 |
| A4 | Khoá (lộ trình, số bài) duy nhất; bài mới lấy số lớn hơn mọi bài của lớp và của HV | 50a-5 |
| C1, C3 | Gộp theo lớp + bài; số trên dòng = số HV | 50a-5 |
| E1, E5 | Hoàn tác của Kế hoạch Test và nhập điểm đang có, không thêm đường mới | phép cũ keHoachTest, prR2HoanTac |
| F1, F3 | Final, Lộ trình tiếp, Target chặn bằng `laLienTuc`; gọi thẳng → 400 | 50a-4 |
| G1, G2 | Chuyển lớp: bài chưa điểm huỷ, bài có điểm giữ ở lớp cũ. Bài test ở tuần trước tuần chuyển mà chưa chấm thì ở lại cho GV lớp cũ chấm (N71) | 50a-5, 50a-8 |
| H1, H2 | Công việc, Điểm theo lớp, hồ sơ, hành trình cùng chữ "Test" | 50a-5 (quét JSON); ảnh ở 50a-2 |
| I1, I2 | Migrate chỉ thêm một cột trống, chạy hai lần | 50a-7 và mục 5 |
| U | Ảnh bốn vai | 50a-2 |

## 3. Bảng mục 8 ý 1: số 0 ở từng chỗ

Đã đọc hết kết quả `grep -E "mocLap|moc_lap|lapMoiTuan|lap_moi_tuan|nguong_dat|nguongDat"` (trừ tests, migrate, seed). Chỗ chỉ khai kiểu, chép cột, đọc cột thì bỏ khỏi bảng.

| Chỗ | Quyết định |
|---|---|
| `regular.ts` `nguongDatLop`, `nguongDatKhacMacDinh`, `mocChupVaoLop` | `??`, giữ 0 |
| `ratioResult`, `evaluateRegular` (mọi nơi gọi: `classes`, `profile`, `standing`, `danhGia`, `phoiHop`, `attempts`, `xuatMt`, `banChup`, `cuoiKhoa`, `cases` bảng kỹ năng) | 0 → `chi-diem`, không trượt, không SOS |
| `phanTichLop.danhGiaMon`, `giaoVien.ts` (bảng bài lớp thường), `baoCaoPh.diemGoc`, `tongKet.ts`, `profile.soDat` | 0 → không xét đạt (null) |
| `cauHinh.ts` ngưỡng thấp nhất | bỏ chương trình `lap_moi_tuan = 0` |
| `regular.ts` `sinhCheckpointKeTiep`, `conCheckpointKeTiep`, vào lớp (`mocLap` truthy) | 0 → không sinh; câu lớp thêm `moc_lap > 0` |
| `keHoachTest.ts` `luoiThuong`, `danhSachLop`, `xepMoiThuong`, `xetMotEmThuong` | tách `lienTuc` (khác null) và `khongTest` (= 0) |
| `phanTichLop.ts` cột, `suaCaLop.ts` kỳ thi, `cycles.ts` | `!= null` |
| `schedule.ts` tiến độ, thiếu thông tin, đặt mốc | `khongCoTest` riêng: không mốc, `totalWeeks` trống |
| `xoaKetThucLop.ts` tự kết thúc | loại lớp không có Test |
| `loTrinhTiep`, `lenhChuyen`, `transition`, `profile` Final | `laLienTuc` (0 vẫn đúng) |
| `skillSchedule.boMonCuaLuot` (`!prog?.lapMoiTuan`) | 0 đi nhánh thường: bộ môn chương trình hoặc bản chụp của lượt, đúng ý |
| `intake.ts` câu "Chọn tuần khai giảng" | nhánh riêng khi = 0 |
| `sysconfig.ts`, `nhatKyQuanTri.ts` | nhánh `khongTest`; nhật ký ghi "Không có Test", ẩn "Đạt từ 0" |
| shared `kieuLopBc`, `hoSoHocVien.ts` | 0 → "Báo cáo tháng"; phần trăm hiện, không ghi đạt |
| **Web, để 50a-2:** `ClassCreatePanel.tsx:128`, `CatalogAdmin.tsx:42, 49, 121, 209, 210, 211, 240, 266, 397`, `CotCaseHv.tsx:35`, `duLieuKn.ts:82`, `DuongToiTarget.tsx:107`, `oDiem.tsx:53`, `PanelViec.tsx:435` | còn coi 0 là trống, hoặc vẽ vạch "Đạt từ 0 %" |

## 4. Tốc độ + compute

- So mọi đường đọc, mã gốc và mã mới, cùng một bản dữ liệu: bộ demo 2245 đường và bản chép dữ liệu thật 2341 đường, **khác 0 byte, 0 đường thêm câu SQL** (chạy hai bản sát giờ nhau; mốc chụp sớm hơn hai giờ có một dòng "xong gần đây" hết hạn hiện ở `/my-work/theo-doi`, chạy lại mã gốc cũng mất dòng đó).
- `/my-work` (bản chép thật, câu, trước → sau): Head 57 → 57 · Quản trị 65 → 65 · GVCN 67 → 67 · GV lớp thường 42 → 42 · TVV 10 → 10 · Tất cả 76 → 76.
- `/hoc-vien-lop`: Head 51 → 51 · GVCN 50 → 50 · Quản trị 52 → 52 · GV lớp thường 53 → 53.
- Lớp không có Test so với lớp PET cùng 3 HV, cùng một bài (`tocDo.run`, phép "50a ·", trần `TRAN_KHONG_TEST`): hồ sơ lớp Head 26 → 21, GVCN 32 → 29 · bảng HV 25 → 25 · Kế hoạch Test 14 → 14 · danh sách bài 12 → 12 · một bài 17 → 17 (GVCN 16 → 16). Cả bộ đo: 98 phép đều đạt.
- `luoiThuong` ban đầu thừa một câu cho số bài mới, đã gộp vào câu đọc HV.

## 5. Migrate

`migratePrDot50a`: cột `programmes.bao_cao_ph_tu` (cả `schema.sql`). Trên bản chép của `mig.sqlite`: chương trình 7 · lớp 123 · lượt 3791, trước, sau lần một và sau lần hai đều bằng nhau; lần hai "Không có gì để nâng cấp"; cột trống ở cả 7 chương trình. Bản gốc không đụng.

## 6. Khác kế hoạch, [XM]

1. **Tên "Test" đọc theo số bài trên 100** (`laBaiTest`) thay cho `tenBaiLop(classId, …)`: 0 câu, dùng được cả ở web và nơi chỉ có mã `cp:101`. Giới hạn: lớp Checkpoint mỗi 1 tuần chạy quá 100 tuần sẽ đọc thành "Test" (chú thích `ponytail:`).
2. Lớp không có Test: `totalWeeks` để trống, thêm `soTuan` chỉ để hiện.
3. **[XM]** Lớp không có Test trống HV 14 ngày cũng không tự kết thúc, chỉ bấm tay hoặc đã hẹn.
4. Trùng mã id môn kiểm với **mọi** chương trình, không chỉ trong một chương trình (`ponytail:` 9.000 mã). Câu lỗi: "Tên môn này không dùng được, đặt tên khác."
5. Vi phạm: `checkSkill` giữ nguyên, kiểm môn theo lớp ở `kiemMonLop` sau khi biết lớp. Sửa vi phạm cũ giữ được môn chương trình đã bỏ.
6. Đường dời lịch (`luuDot`) gặp môn không có trong lượt thì bỏ qua, không 400, đúng như môn chuẩn trước nay. Xếp mới, nhập điểm, Vi phạm, Case → 400.
7. **[XM]** Báo cáo PH: tắt rồi bật lại thì tính từ ngày bật lại; tháng cũ không hiện nữa, chữ vẫn còn trong bảng.
8. **[XM]** Môn chuẩn (Listening…) trong chương trình này cũng chỉ có ô nhận xét, chưa có tiêu chí.
9. Máy chủ chỉ gửi `lop.bo` (Báo cáo PH) và `boMon` (form vi phạm) cho lớp không có Test, để đường của lớp cũ không đổi byte nào.
10. Lớp thử tốc độ dựng ở cuối `tocDo.run.ts` (trần `TRAN_KHONG_TEST` ở `tocDoDuong.ts`) thay vì thêm vào `DUONG_DO`, để không lệch số đo của các đường khác.
11. Tạo nhiều Case một lần vẫn tối đa 4 kỹ năng như trước, kể cả khi chương trình có nhiều môn hơn.
12. Phép đỏ trước: Việc 2 lần chạy trước khi sửa dừng ở dữ liệu thử, chưa thấy đỏ đúng chỗ. Việc 7 viết phép trước nhưng chỉ thấy đỏ khi thử đổi mốc ngày bật, vì tệp migrate chưa có nên không dựng được.
13. Rà trước khi ghép (phép "50a-8"): 50a.md ghi "chưa điểm → huỷ" khi chuyển lớp, nay trừ bài đã test ở tuần trước, theo N71. Quên huỷ một bài cũ không ai làm thì nó còn là việc chấm của GV lớp cũ, như Progress.
14. Đổi chương trình của lớp đang chạy, giữa có Test và không có Test: bài cũ giữ môn cũ (chụp `bo_mon`), chấm tiếp được. **[XM]** Đạt / chưa đạt của bài cũ tính theo ngưỡng mới của lớp, như mọi lớp thường: bài "Test" điểm thấp của lớp vừa sang BE sẽ hiện SOS (chỉ hiện, không sinh Case: `taoCaseGiuaKhoa` chỉ nhận Progress).
15. Sau khi ghép 39a-2: môn tự đặt test tuần này chưa là việc Chấm Test, sang tuần sau mới là (`vaoChamTest`, như Listening).

`ponytail:` thêm trong đợt: `laBaiTest` (100 tuần), `maMonRieng` (9.000 mã).

## 7. Cho 50a-2 (web)

- `StudentDetailPage.tsx` `KetQuaThuongO` đọc `a.passThreshold` trong khi máy chủ gửi `nguongDat`; cần truyền `diem`, `tong`.
- Tên môn có thể chứa dấu cách, `&`, `#`, `%`, `/`: mọi chỗ web ghép mã môn vào đường API phải bọc `encodeURIComponent`. Đã thấy: `LuoiThuong.tsx:213`, `HopThaoTacMt.tsx`, `ScoreEntry.tsx`, `TabBaoCaoPh.tsx`, `NguoiVietBc.tsx`, `BanGiaoPanel.tsx:44`, `HoSoGiaoVienPage.tsx`, `StudentDetailPage.tsx`.
- `LuoiThuong`, `chamDiem.ketQuaThuong`, `NganTongKet.tsx`: thêm nhánh `chi-diem`.
- `ChipKyNang.tsx`, `NganXepHangLoat.tsx` còn đi theo `O_KE_HOACH`: đổi sang `oCuaLuot(kn)` / `boMon` máy chủ trả.
- `RecordViolationPanel.tsx`, `PanelTraLai.tsx`: `monViPham(ct, boMon)`.
- `TabBaoCaoPh.tsx`, `PanelTheoDoiBc.tsx`: `lop.bo ?? boPhanBc(ct)`.
- `CatalogAdmin.tsx`: đọc `baoCaoPhTu`, gửi `baoCaoPh: true | false`; ô lỗi `bao-cao-ph`.
- Các chỗ web dùng `ATTEMPT_KIND_SHORT`, `CHUONG_TRINH_KHONG_CHIA_MON`; đầu Hồ sơ Lớp đọc `soTuan`; ô kỹ năng ở dòng Công việc chưa có ký hiệu cho môn tự đặt.

## 8. Để bấm thử cuối (sau 50a-2)

1. Quản trị tạo chương trình không có Test, môn Toán và Listening, bật Báo cáo PH; mở lại, sửa tên, tắt, bật.
2. Head tạo lớp, phân công GV Toán, xếp Test cho cả lớp, dời tuần, huỷ, Hoàn tác, xếp bài thứ hai.
3. GV Toán: việc Chấm Test, nhập điểm Toán, sửa điểm, hết việc.
4. GVCN: ghi vi phạm môn Toán, tạo Case Toán, viết Báo cáo tháng, xuất Excel và PDF.
5. Chuyển HV giữa lớp không có Test và lớp FOU / PET khi còn bài chưa điểm.
6. Lớp 0 môn: chỉ GVCN, một ô Tổng hợp, Báo cáo tháng chỉ có Nhận xét chung.

## 9. Phép đã chạy

- `prDot50a` 387 đạt (gồm phần viết thẳng của `run.ts`), 50a-0 khác 0 byte. `tsc` web sạch, máy chủ dựng sạch.
- Phép cũ liên quan, chạy theo lô: Việc 5 (97 tệp; lượt chung bị cắt giờ khi đã 2416 đạt, 0 hỏng, phần còn lại chạy lại hai lượt: 498 · 846), Việc 6 (157 tệp, ba lượt: 1779 · 1415 · 1656), Việc 7 (53 tệp, hai lượt: 1093 · 1064): đều đạt, trừ một phép dưới đây.
- `prDot35Han` "D35c-3b" đỏ khi chạy chung danh sách của Việc 7. Mã gốc `d187604e8` chạy đúng danh sách đó cũng đỏ y hệt, chạy lẻ thì cả hai đều đạt: lỗi có sẵn do thứ tự chạy, không sửa ở đợt này.
- `tocDo.run`: 98 đạt.
- So trên bản chép dữ liệu thật chạy trước lần sửa cuối ở `luoiThuong` (gộp câu số bài mới, chỉ nhánh lớp không có Test); sau lần sửa đó chỉ chạy lại bản demo: 2245 đường, khác 0 byte. Lô phép cũ của Việc 5 và 6 cũng chạy trước lần sửa này, lô Việc 7 (có `keHoachTest`) và `tocDo.run` chạy sau.
- Sau khi rà và ghép `phong/gop-luot-2`: `prDot50a` 394 đạt; 102 tệp liên quan chạy sáu lượt (1005 · 780 · 810 · 737 · 686 · 1118) đều đạt; `tocDo.run` 98 đạt. Bản chép dữ liệu thật: migrate hai lần (lần hai không còn gì), 2341 đường đọc so với `phong/gop-luot-2` khác 0 byte, 0 đường thêm câu SQL.
