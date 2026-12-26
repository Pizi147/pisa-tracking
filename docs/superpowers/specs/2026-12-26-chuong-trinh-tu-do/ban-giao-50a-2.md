# Bàn giao Đợt 50a-2 · Chương trình không có Test, phần màn (Việc 8 đến 10)

Nhánh `claude/dot-50a-2-man`, cắt từ `2c05aa5`, đã gộp `origin/main` `e657056`. PR nháp, chưa gộp. Không migrate, không đổi quyền. Đặc tả `50a.md`, bản vẽ `thiet-ke/v76/` (chủ SP duyệt 26/12, N507).

## 1. Đã làm

| Việc | Trên web | Phép kiểm (`prDot50a.tests.ts`) |
|---|---|---|
| 8 | Quản trị › Chương trình: bảng 7 cột, sửa Môn / Mốc Test / Báo cáo PH tại ô; panel Chương trình mới (Tên trước, Mã gợi ý, môn gõ tên bất kỳ, xếp thứ tự); Tạo lớp cho chương trình không có Test | 50a-9 |
| 9 | Hồ sơ Lớp, Hồ sơ HV, nhập điểm, Kế hoạch Test, Vi phạm, Báo cáo tháng của lớp không có Test; mọi mã môn vào đường API qua `encodeURIComponent` | 50a-10 |
| 10 | Nhật ký quản trị ghi "Mốc Test", "Không chia môn", bỏ dòng trống → trống; cột Còn dùng không tràn; bản Anh giữ tên bài "Test" (trước thành "Tests") | 50a-9, 50a-10 |

Phép cũ sửa theo mã mới, hành vi giữ nguyên: `thanhPhanChung` GD-17b, `prEn` `CHO_PHEP`, `prMon` (lưới Pre FOU), `prDl` DL-6, `prS6fB` (5).

## 2. Khung → thành phần → ảnh

Ảnh không commit (K14), nằm ở scratchpad của phiên cloud nên mất khi phiên đóng. Dựng lại: chạy app dữ liệu mẫu, tạo chương trình ON10 (Toán, Văn, Anh, không có Test) và hai lớp, một lớp có ba bài. Đã chụp và soi 1440 và 1280, tối và sáng cho năm khung.

| Khung v76 | Thành phần | Ảnh đã soi | Khác bản vẽ |
|---|---|---|---|
| 1 · Chương trình | `platform/CatalogAdmin.tsx` | bốn cỡ, thêm hộp Môn, hộp Mốc Test, chương trình 0 môn | Bề rộng cột 19,2 · 13,8 · 8 · 9,3 · 29,8 · 9,1 · 10,8 %, vì chữ mốc Fast Track và "Không" tràn ở số của bản vẽ. Chương trình đã có lớp: Độ dài là chữ thường, hai nút Mốc Test còn lại mờ |
| 2 · Thêm chương trình | như trên | bốn cỡ | Không có dòng Cách chấm; nút trái là "Huỷ thay đổi" khi đã gõ |
| 3 · Tạo lớp | `classes/ClassCreatePanel.tsx` | bốn cỡ | GIỮ dòng "Lớp này sẽ có: Liên tục · Không có Test" (`50a.md` yêu cầu, bản vẽ ẩn) |
| 4 · Hồ sơ Lớp | `DauTrangLop`, `ClassOverviewPage`, `BangDiemLopThuong` | chưa có bài và có ba bài, bốn cỡ | GIỮ nút mở rộng hàng, xếp cột, Chọn nhiều, Lớp trước / sau, Xếp lịch. Có bài thì Môn, TVV, Vào lớp hẹp lại, tên TVV dài xuống hai dòng |
| 5 · Hồ sơ HV | `StudentDetailPage`, `DauHoSo` | chưa có bài và có ba bài, bốn cỡ | BỎ khối Overall và Đường tới kể cả khi có bài. GIỮ Cần chú ý, chạy hết hàng |
| Ngoài bản vẽ | lưới nhập điểm, trang lượt, Kế hoạch Test, Xếp lịch Test, form Vi phạm, tab Báo cáo tháng, Công việc | 1440 tối; lưới điểm thêm 1280 sáng | theo mẫu sẵn có |

## 3. Thao tác trước → sau

| Thao tác | Trước | Sau |
|---|---|---|
| Tạo chương trình có Test (tuần cố định, lặp n tuần) | Panel, môn chọn trong 6 | Như cũ; mặc định đổi sang Liên tục, Không có Test |
| Sửa Tên, Môn, Đạt từ, tuần tại ô; bật tắt Còn dùng | Có | Giữ, kể cả hộp hỏi khi đổi môn đang có lớp học |
| Thêm môn, xếp thứ tự, bỏ môn | Ô tick | Gõ tên + Enter, mũi tên đổi chỗ, ✕; chữ L, R, L+S ra môn chuẩn |
| Xếp, dời, huỷ, xếp hàng loạt, Hoàn tác, ghi chú ở Kế hoạch Test | Lớp có mốc | Lớp không có Test dùng đúng các nút đó |
| Nhập điểm, Vắng, sửa điểm, xuất điểm | Luôn có nút | Lớp không có Test: hiện khi có bài. Lớp khác không đổi |
| + Task, Thêm HV, Chuyển lớp, Sửa thông tin, Phân công, Xuất Excel, Lịch sử | Có | Giữ cho mọi lớp |
| Kết thúc lớp | Tự kết thúc hoặc bấm tay | Lớp không có Test: chỉ bấm tay, Mở lại như cũ |
| Chip lọc ở bảng HV | Tất cả · Chưa đạt · Có Case | Lớp không có Test: Tất cả · Có vi phạm · Có Case |
| Tab Phân tích lớp | Có | Lớp không có Test: ẩn; link cũ về tab Học viên |

## 4. Câu K19

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A1, A2 | Việc Chấm Test sinh từ bài Head xếp, GV của môn làm; phần màn không thêm việc | 50a-4, 50a-5 |
| A3, G4 | Đủ điểm hoặc huỷ bài thì hết việc, vì việc tính khi đọc | 50a-5 |
| C1, C3 | Lớp + bài một dòng, số trên dòng = số HV mở ra | 50a-5 |
| E1, E5 | Không thêm đường ghi. Hoàn tác lần tắt Báo cáo PH gửi lại đúng ngày bật cũ | 50a-9 |
| F1, F3 | Quyền không đổi. BPXL không nhận số vi phạm ở bảng HV | 50a-10 |
| H1, H2 | Tên bài đi qua `tenLoaiBai`, `nhanLuotTuan`; tên môn qua `tenMon`, `kyHieuKyNang` | 50a-10, ảnh |
| I1, I2 | Không migrate trong phần này | 50a-7 (của 50a-1) |
| U5, U17, U22 | Lớp chưa có bài không có nút Nhập điểm, dải Lượt mới nhất hay khối điểm rỗng | 50a-10, ảnh |

## 5. Tốc độ + compute

- `tocDo.run`, cùng bộ dữ liệu mẫu, `origin/main` `e657056` so với nhánh: 1.118 đường đọc theo vai, **0 đường thêm câu SQL**.
- `/my-work` (câu, trước → sau): Head 37 → 37 · GVCN 51 → 51 · GVBM 43 → 43 · TVV 16 → 16 · Quản trị 34 → 34 · Tất cả (Head) 63 → 63.
- `/hoc-vien-lop`: Head 44 → 44 · GVCN 52 → 52 · GVBM 52 → 52 · Quản trị 44 → 44.
- Lớp không có Test không tốn hơn lớp PET (phép "50a ·", trần `TRAN_KHONG_TEST` giữ nguyên). "Vi phạm" là một cột đếm trong câu có sẵn.
- 50a-0: lớp cũ (BE, PET, FOU, FT) đọc ra khác 0 byte so với trước Đợt 50a. Đo lại sau khi gộp, so với `origin/main` `e657056`: vẫn khác 0 byte.

## 6. [XM] cho PTA

1. `congViec/**` nằm ngoài phạm vi được sửa, còn bốn chỗ: `LopCuaToi.tsx:21, 69` và `DanhSachViec.tsx:547, 699` ghi "Checkpoint" cho bài "Test" (đề xuất dùng `tenLoaiBai(kind, attemptNo)`); `PanelViec.tsx:435` vẽ Đạt từ 0 %; `PanelTheoDoiBc.tsx:206` cần `b.lop.bo ?? boPhanBc`; `PanelTraLai.tsx:340` cần `monViPham(ct, boMon)`. **Nên sửa trước khi lớp thật dùng.**
2. Lưới nhập điểm vẫn mở ô của môn HV không đăng ký (mọi lớp thường đang vậy). Kết quả chỉ tính môn HV học.
3. "Vi phạm" ở bảng đếm mọi vi phạm ghi ở chính lớp này, không gồm lớp cũ.
4. Cột Môn ghi tên môn cả khi HV học đủ, không ghi "Đủ môn" như một dòng ở mục 3 của `50a.md`; bản vẽ ghi tên.
5. "Overall" vẫn là một hàng trong Điểm từng kỹ năng khi có bài.
6. Mở Tạo lớp từ thông báo "Đã thêm …" thì không có nút Nhiều lớp.
7. Có sẵn, không sửa: cảnh báo `validateDOMNesting` (`colgroup`) ở `LuoiKeHoach`; bản Anh còn "8 HV", "W4 AUG – nay".

## 7. KHÔNG KIỂM ĐƯỢC

- Skill `thiet-ke` và `kiem.mjs` không có trong phiên và repo. Thay bằng `impeccable detect` trên các tệp web đã sửa: 125 mục ở main, 125 ở nhánh, không mục mới. Soát unslop chỉ bằng mắt trên ảnh.
- Máy cloud không có `mig.sqlite`: chưa mở màn trên bản chép dữ liệu thật.

## 8. Để bấm thử cuối

1. Quản trị: tạo chương trình không có Test với môn tự đặt có dấu và dấu `/`; đổi thứ tự, bỏ môn, bật Báo cáo PH, tắt rồi Hoàn tác; bấm Tạo lớp từ thông báo.
2. Quản trị: chương trình đang có lớp, mở hộp Môn và Mốc Test; thử chương trình 0 môn.
3. Head: tạo lớp, xếp Test cho cả lớp bằng Xếp lịch Test, bỏ một môn, dời tuần, huỷ, Hoàn tác; xem lớp trước và sau khi có bài.
4. GV của môn tự đặt: mở việc Chấm Test, nhập điểm, Vắng, sửa điểm; HV không học môn đó.
5. GVCN: ghi vi phạm và Case theo môn tự đặt, mở Báo cáo tháng, viết nhận xét, chuyển người viết.
6. TVV, BPXL: mở Hồ sơ Lớp, Hồ sơ HV; BPXL không thấy cột Vi phạm.
7. Mở link cũ `?tab=phan-tich` của lớp không có Test: về tab Học viên.


## 9. Check

`npm run check` đầy đủ trên `3d0c30b6a` (đã gộp `origin/main` `e657056`; sau đó chỉ thêm tệp bàn giao này): EXIT 0, `CHECK ĐẠT`, `TẤT CẢ 10020 KIỂM TRA ĐỀU ĐẠT`, `TỐC ĐỘ: 98 KIỂM TRA ĐỀU ĐẠT`, chín bước `kiem-*` và `tsc` web đạt. `sqld` không có trên máy cloud nên các ca Hrana chưa chạy.

## 10. Sau khi PTA rà (26/12)

Rà mã, rồi mở app dữ liệu mẫu bằng Admin, Head, GVCN, GV môn, TVV, BPXL, CX. Ba chương trình thử: Ôn vào 10 (Toán, Văn, Anh), một chương trình có môn tên "Văn/Sử & Địa", "50% Lý #1?", và một chương trình 0 môn.

### Lỗi đã sửa (nặng trước)

| Lỗi | Sửa ở | Phép kiểm |
|---|---|---|
| Cột Vi phạm và lọc "Có vi phạm" đếm cả nhắc nhở và vi phạm đã rút | `classes.ts` | 50a-10, đỏ trước |
| Lịch Test, khối Quá hạn chấm: hai bài "Test" của một lớp bị cộng chung ("Test · 9 HV" ở lớp 8 HV). Nay ghi kèm tuần, mỗi bài một số | `khungLichTest.ts` | 50a-10, đỏ trước |
| Công việc: chip ghi mã thô "m:Văn"; bài "Test" ghi "Checkpoint"; tên môn nhiều chữ vỡ thành nhiều chip; "Đạt từ 0 %"; panel Theo dõi báo cáo không mở được ô môn tự đặt | `congViec/**`, commit riêng | 50a-10 |
| Hồ sơ HV có bài: còn hàng Overall (khung không có); Case và Tiến độ bị lọc theo một môn, HV có Case môn khác thì không thấy | `StudentDetailPage.tsx`, `oDiem.tsx`, `KhungThiThat.tsx` | 50a-10, đỏ trước |
| Hàng GV đầu lớp xếp môn theo chữ cái ("Anh, Văn"), không theo thứ tự Quản trị xếp | `classes.ts` | 50a-10, đỏ trước |
| Cột Kết quả ở lưới nhúng cắt chữ "còn Anh chưa chấm · quá hạn" | `LuoiThuong.tsx` | ảnh |
| Nhật ký ghi năm bốn số "14/09/2026" (K7) | `nhatKyQuanTri.ts` | 50a-10 |
| Lệch khung: giãn dòng panel Chương trình mới; Tạo lớp thừa chữ "Không có Test"; nút ⋯ không sát mép phải | `CatalogAdmin`, `ClassCreatePanel`, `BangDiemLopThuong` | 50a-10, ảnh |

`PanelTraLai.tsx:340` không cần sửa: web đã nhận bộ môn từ phiên đăng nhập (`datNguonBoMon`), `monViPham(ct)` trả đúng môn tự đặt.

### Lớp cũ

So với bản trước nhánh, cùng dữ liệu: API của lớp FT, FOU, BE, PET, hồ sơ HV, Kế hoạch Test, Lịch Test khác 0. 15 trong 18 ảnh trùng từng điểm ảnh; 2 ảnh lệch vài điểm ở viền, mắt không thấy; ảnh còn lại là bảng Chương trình (đổi chủ ý).

### Còn khác khung, giữ

Hàng bảng HV thấp hơn khung vài px, nút › mở hàng, mũi tên xếp cột, Chọn nhiều, Lớp trước / sau, Xếp lịch: thành phần chung hoặc thao tác cũ. Độ dài và Môn của Pre FOU là chữ thường khi không sửa được. Chương trình xếp theo mã. Khung chỉ vẽ lúc chưa có bài; lúc có bài không có khung để so.

### [XM]

1. HV chỉ học một môn vẫn phải có báo cáo tháng đủ mọi môn: chỉ FT lọc theo môn đăng ký, mọi lớp thường đang vậy. Chương trình môn tự đặt gặp nhiều hơn. Đề xuất: lọc theo môn đăng ký ở lớp không có Test.
2. Tên môn có "/" hoặc "%": máy dev chạy đủ (nhập điểm, huỷ, khôi phục, vắng). Trên Netlify chưa kiểm được, đường dẫn API có thể bị giải mã trước. Đề xuất: không cho hai dấu này trong tên môn.
3. Bản Anh: giá trị trong Nhật ký quản trị còn tiếng Việt ("Không có Test", "10 tuần"), có sẵn từ trước với "Có".

### Đã chạy

`tsc` máy chủ và web; 147 tệp phép có nhắc tới tệp vừa sửa (gồm `prDot50a`, `prEn`), chia bốn lượt, đều đạt; chín `kiem-*` không cần app đạt. `kiem-chong-cat`, `kiem-o-soan`, `kiem-t8-cong-viec`, `kiem-tran-chu` thiếu gói `playwright` nên chưa chạy. `kiem.mjs`: các mục "phải sửa" đều ở dòng có sẵn. Chưa chạy `npm run check` đầy đủ. Panel Theo dõi báo cáo với môn tự đặt chưa mở được trên màn (dữ liệu mẫu không có đợt tháng ở Admin).

Ảnh: scratchpad của phiên PTA, `50a2-ra/anh/` (cặp web | khung `cap-1` đến `cap-5`, mỗi màn 1440 tối, 1440 sáng, 1280 tối). Không commit.
