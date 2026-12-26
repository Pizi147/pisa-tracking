# Bàn giao Đợt 50b-2 · Sửa chương trình đang có lớp, Hoàn tác, màn nhập bài, tên bài còn sót (Việc 4 đến 7)

Nhánh `phong/dot-50b-2-ap-cho`, xếp trên `phong/dot-50b-1-ghep`. Không push, không mở PR, chưa chạy `npm run check` đầy đủ: PTA ghép và chạy. Không migrate thêm (hai cột trống đã có ở 50b-1).

## 1. Đã làm

| Việc | Nội dung | Phép kiểm (`prDot50b`) | Commit |
|---|---|---|---|
| 4, 5 máy chủ | `saveProgramme` nhận `apCho: 'sau' / 'chay'`; `platform/apChuongTrinh.ts` đổi bản chụp của lớp, dời / thêm / bỏ bài chưa điểm; `POST /admin/programmes/hoan-tac` | 50b-4, 50b-5 | `d54001813` |
| 4, 5 tốc độ | Gộp lượt mạng Turso khi lưu và khi Hoàn tác | 50b-4 "giao dịch gộp" | `07b9838d0` |
| 6 | Quản trị › Chương trình: danh sách bài (tên, tuần, + Bài, ✕), "Áp cho: Lớp mở sau / Cả n lớp đang chạy", Hoàn tác ở toast | 50b-4, prEn | `09e0308e8` |
| 7 | Công việc, Tổng quan, Kế hoạch Test, hồ sơ, tổng kết đọc tên riêng của bài; đổi chương trình lớp giữ tên bài cũ | 50b-8, 50b-R | `6f80a09ee` |
| 7 | Case và Duyệt đọc tên riêng của bài | 50b-8 | `3a0082140` |
| Sau khi mở app | Chip lớp ghi đúng bài tuần này; hộp Mốc Test không khuất nút Lưu; đỏ đúng ô sai | 50b-8 | `8451451bf` |
| Sau khi soi ảnh | Tên bài, tên môn dài không đè nhau; mã tuần giữ nguyên; hộp neo hết sập trang | `kiem-hop-neo` | `1f613b05c` |

**Lỗi có sẵn gặp trên đường, đã sửa:** `ui/HopNeo.tsx` (khung hộp nổi dùng chung) lặp vô tận khi chỗ trống hụt đúng 1–2 px, cả trang thành màn lỗi. Gặp thật ở Quản trị › Mốc Test của BE khi màn cao 899 đến 902 px; mọi hộp neo khác cũng có thể gặp. Đo cao khi đang kẹp nay cộng cả viền.

## 2. Câu K19

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Lưu lại cùng giá trị: 0 dòng đổi. "Cả lớp đang chạy" không tạo hai lượt cùng số bài | 50b-0, 50b-4 |
| C4 | Một giao dịch cho mọi lớp: hỏng giữa chừng thì không bảng nào đổi | 50b-4 "mất kết nối giữa chừng" |
| E1, E5 | Toast có Hoàn tác 15 phút, trả đủ chương trình, lớp, lượt, lịch, Báo cáo PH | 50b-4, 50b-5, bản chép thật |
| F1 | Chặn chỉ khi mất dữ liệu hoặc sai bài cuối: bỏ / đảo bài cuối, đảo thứ tự bài cũ, đổi kiểu Mốc Test kèm "đang chạy" | 50b-4 |
| F2 | Gõ sai: chỉ ô sai đỏ, câu lỗi ngay dưới danh sách | ảnh `w5-sai-1280` |
| F3 | Chỉ Quản trị lưu và Hoàn tác được, gọi thẳng máy chủ cũng chặn | 50b-5 |
| G1, G2 | Bài có điểm, đã thi, đã qua tuần, Head xếp tay: giữ nguyên. Đổi chương trình lớp: bài cũ giữ tên, môn, điểm | 50b-4, 50b-8, 50b-R |
| G3 | Đã nhập điểm bài vừa dời, hoặc HV mới có bài sau lần lưu: Hoàn tác bị chặn 409, điểm còn | 50b-5 |
| G4 | Case, phương án, phối hợp, việc không đổi khi áp cho lớp đang chạy | 50b-4, bản chép thật |
| H1 | Mọi nơi đọc tên bài qua một hàm; bài kế tiếp ở "Lớp của tôi" và chip lớp cùng tuần | 50b-8 |
| I1, I2 | Không migrate mới. Số trên bản chép thật: mục 3 | 50b-7 |
| D4, U | 1440 và 1280 không cuộn ngang trang, không ô nào đè nhau ở Hồ sơ Lớp, Hồ sơ HV, Kế hoạch Test, Nhập điểm, Công việc | mục 7, `khop-khac-50b-2.md` |

## 3. Số trên bản chép dữ liệu thật (chép ra thư mục tạm, đã xoá)

BE: 20 lớp, 8 đang chạy.

| Thao tác | Kết quả |
|---|---|
| "Lớp mở sau" | 24 câu; chỉ `programmes`, `programme_checkpoints` đổi; 460 đường đọc của lớp cũ (452 mã 200, 8 mã 404 có từ trước) lệch 0; Hoàn tác 0 dòng lệch |
| "Cả lớp đang chạy" | 219 câu, 191 ms. Lượt có điểm 82, đã thi hoặc qua tuần 30, Head xếp tay 6, lớp đã kết thúc 332: 0 đổi. 59 lượt còn lại: 48 đổi. 51 lượt mới |
| Không đổi | sos_cases 1890 · sos_coordination_actions 589 · case_interventions 1852 · tasks 228 · bao_cao_ph 2050 |
| Bỏ một bài | 90 câu, huỷ 43 lượt chưa điểm; Hoàn tác lệch 0 |
| Hoàn tác lần lưu lớn | Đúng mọi bảng, trừ 4 dòng `nghia_vu` cờ `khong-con-viec` (việc đêm tự đặt lại) |
| Nhập điểm rồi Hoàn tác | 409, điểm còn |
| Mã 50b-1 và mã này | 1.912 đường đọc đủ vai (1.716 mã 200), lệch 0 |

## 4. Khác kế hoạch

1. Bài gốc (`progress`, `final`) của FOU, BE, ELE giữ loại cũ, chỉ thêm tên; bài thêm là `checkpoint`. Đợt Báo cáo PH đi theo Progress như trước.
2. Mỗi hộp chỉ áp ô của nó: sửa Đạt từ không kéo theo tuần Test.
3. Đổi kiểu Mốc Test (cố định, lặp, không có) khi đã có lớp: chỉ áp cho lớp mở sau.
4. Bảng HV ở Hồ sơ Lớp: từ ba bài, hoặc môn tự đặt, thì cột rộng theo chữ, nhiều quá thì cuộn ngang, cột tên đứng yên. Lớp hai bài môn chuẩn giữ đúng độ rộng cũ.
5. Trần `chuyenCaLopSangFT` 331 → 332: một câu đọc tên bài cho cả lô.
6. Phép cũ sửa: `prDot50a` (chặn 400 nay là "Áp cho"), `pr6cPanelAp` (soi tên hàm mới ở `gvTre.ts`).

## 5. [XM] chờ chủ SP hoặc PTA

**Luật đang chọn cách ít đổi nhất**
1. Đảo thứ tự hai bài cũ: chặn. Bỏ bài cuối khi đã có lớp: chặn. Progress / Final của chương trình gốc bắt buộc, chương trình gốc không đổi kiểu mốc.
2. Lớp đã qua tuần của bài thì giữ tuần cũ, muốn dời thì Head sửa tay; lớp đã qua tuần của bài mới thêm thì không nhận bài đó.
3. Đổi tên bài không đổi ở lớp đã có điểm bài đó.
4. Đổi "lặp n tuần" không dời Checkpoint Head đã xếp. Bài Head xếp tay: bỏ bài thì vẫn huỷ, đổi tuần thì giữ.
5. Chương trình mới tạo: bài giữa không tự mở Case, vì luật nay chỉ có FOU, BE, ELE.
6. Đổi chương trình lớp: bài cũ chưa điểm không huỷ, còn cột riêng ở Kế hoạch Test để Head tự xoá. Hai chương trình đều có bài tự đặt và trùng số bài thì bài cũ đọc theo tên chương trình mới.
7. Báo cáo PH vẫn gọi "Báo cáo Progress / Final" vì Admin gom nhiều lớp theo tên này. Lớp đặt "Kiểm tra giữa kỳ" vì vậy vẫn thấy "Báo cáo PH Progress" ở Công việc.

**Hiển thị**
8. Bảng điểm lớp và Phân tích lớp không vẽ cột của bài đã bỏ. Gợi ý chung của nhóm việc còn chữ "Progress Test"; PA "đến Cuối khoá" giữ chữ quy chế.
9. Nhập điểm: bốn môn tên 20 ký tự cùng chưa đạt thì chip SOS ở cột Kết quả bị cắt. Chưa sửa vì Đợt 40a-1 đang sửa `web/src/modules/cham/**`.
10. Hộp sửa ở Quản trị ghi câu lỗi hai lần (dưới ô và trên nút Lưu), có từ trước.
11. Cảnh báo "Whitespace text nodes colgroup" ở bản dev: không do phần này (diff chỉ đổi một `colgroup`, không có khoảng trắng); chưa tìm thành phần gây ra.
12. Bản đảo để Hoàn tác lớn dần theo số HV: BE thật 0,6 MB, giả 20 lớp × 15 HV 4,3 MB.

**PTA đã quyết:** bài cuối chưa điểm của lớp cũ khi HV chuyển giữa khoá để nguyên như FOU; Báo cáo PH của lớp có bài tự đặt chỉ có đợt cuối khoá.

## 6. Tốc độ + compute

- Lưu "Cả lớp đang chạy": 128 câu ở cả 3 và 6 lớp, 49 lượt mạng Turso. Hoàn tác 48 / 45 câu, 22 lượt mạng. Có trần ở `tocDoDuong.ts` (175 và 65 câu; 55 và 25 lượt mạng).
- 20 lớp × 15 HV (960 lượt): lưu 331 câu, 0,55 s, 71 lượt mạng; Hoàn tác 60 câu, 0,8 s, 28 lượt mạng.
- `tocDo.run`: 99 phép đạt, EXIT 0, gồm trần các đường gọi nhiều. Chuyển lớp cả lớp thường sang FT 331 → 332 câu.
- Sửa giao diện không thêm request.

## 7. Phép đã chạy

- `npm run build:server`, tsc web: sạch.
- Sau commit mã cuối `1f613b05c`: 14 tệp phép (có `prDot50b`) **738 đạt**; 22 tệp soi mã giao diện **886 đạt**; `tocDo.run` **99 đạt**.
- Trước đó, trong lúc làm Việc 4 đến 7: các tệp Hoàn tác, Case, Duyệt, vai (879, 1161, 1342 đạt). Mốc 50b-0 (221 đường) lệch 0 byte.
- `kiem-*` đạt: band, chu-em, css, esbuild, hook, hop-neo, khuon-panel, ten-hv, trao-doi-ph.
- **Chưa chạy được:** `kiem-chong-cat`, `kiem-o-soan`, `kiem-t8-cong-viec`, `kiem-tran-chu` cần gói Playwright, máy này không có và không được cài thêm.
- `kiem.mjs` trên 22 tệp web: 23 "phải sửa". 13 chỗ của `CuoiKhoaLop`, `KetLuanKhoa`, `NganXepHangLoat`, `DanhSachViec`, `PaDangChay` đã tra git: dòng có từ trước nhánh. Các chỗ còn lại là luật cả tệp (viền bàn phím nằm ở `index.css`, `motion-reduce`) hoặc máy không in dòng.
- **Chưa chạy:** `npm run check` đầy đủ, `/code-review high` (kế hoạch 50b ghi cho phần này).

## 8. Để bấm thử cuối

1. Quản trị sửa BE khi có lớp: đổi tên, tuần, thêm "Unit 7", chọn "Cả n lớp đang chạy", Lưu, xem lớp, bấm Hoàn tác.
2. Như trên nhưng GV nhập một điểm trước khi bấm Hoàn tác: phải báo không hoàn tác được, điểm còn.
3. Tạo chương trình có môn và bài tự đặt; Head mở lớp, thêm HV; GV nhập điểm; xem Công việc, Tổng quan, Kế hoạch Test, Hồ sơ Lớp, Hồ sơ HV, Case, Duyệt đều đúng tên bài.
4. Head đổi chương trình của lớp có bài tự đặt sang FOU rồi đổi lại.
5. Mở hộp ở vài dòng Tài khoản, Chi nhánh, Chương trình với cửa sổ cao thấp khác nhau: hộp nằm trong màn, nút Lưu luôn thấy.

## 9. Sau khi PTA rà

Sáu phép `50b-PTA` ở `prDot50b`, đỏ trước khi sửa rồi mới sửa.

| Lỗi | Sửa |
|---|---|
| Hai người (hai tab) cùng mở bảng Chương trình: màn cũ gửi lại cả danh sách bài, lưu sau thì huỷ bài người kia vừa thêm ở mọi lớp đang chạy | Bảng Chương trình trả dấu bản `dau`, web gửi kèm khi lưu; lệch thì 409 "Chương trình vừa được người khác sửa, tải lại rồi sửa tiếp.", không ghi gì. Kiểm lại lần nữa trong giao dịch |
| Lớp chưa có bản chụp, chỉ sửa Đạt từ và chọn "đang chạy": số tuần của lớp thành 0 | Chụp bản cũ trước; chỉ hộp Độ dài và Mốc Test đổi số tuần của lớp. Fast Track gọi thẳng máy chủ thì 400 |
| Bài phải giữ tuần cũ (đã qua, hoặc Head đặt riêng), bài sau vẫn dời: một lớp có hai bài cùng tuần, hoặc đảo thứ tự | Bài vướng giữ tuần cũ; bài mới thêm mà vướng thì lớp đó không nhận |
| Hoàn tác lần thêm bài để lại dòng `nghia_vu` của bài đã xoá. Số bài được dùng lại nên bài tạo sau nhận nhầm hạn gốc của HV khác | Xoá dòng sổ cùng bài |
| Khối Thiếu điểm (trang Test, Hồ sơ Lớp) ghi "Test" thay "Unit 1" | Đọc `tenBaiLop` |
| Bổ trợ miễn phí sau bài cuối: hai chuông, tên Case, Hành trình ghi "Final Test" ở lớp đặt tên "Cuối kỳ" | Đọc `tenBaiLop`, có tiếng Anh |

**Chọn bước SOS:** chỉ có ở Mock Test (`LA_CASE_MT`). Lớp thường trượt bài giữa hay bài cuối không sinh dòng `chon_buoc_sos`, nên không có gì để kẹt.

**Bản chép dữ liệu thật** (đã xoá), dời Progress, thêm "Unit mới", thêm một tuần, Đạt từ 72:

| | Lớp | Lượt đổi | Lượt mới | Lượt giữ | Lưu | Hoàn tác | Hoàn tác lệch |
|---|---|---|---|---|---|---|---|
| BE | 8 | 51 | 43 | 126 | 195 ms | 200 ms | 4 dòng `nghia_vu` |
| FOU | 3 | 15 | 9 | 20 | 95 ms | 47 ms | 0 |
| ELE | 3 | 32 | 5 | 35 | 88 ms | 59 ms | 0 |

Điểm, Case, PA, phối hợp, việc, Báo cáo PH: 0 dòng đổi. 0 lượt có điểm bị đổi. Hỏng ở lớp cuối cùng có bài: 409, 0 dòng đổi. "Lớp mở sau": chỉ hai bảng chương trình đổi, Hoàn tác lệch 0. Bốn dòng `nghia_vu` của BE đã lệch sẵn trước lần lưu: tính lại sổ trên bản chưa sửa gì cũng ra đúng bốn dòng đó.

**Trần câu:** `chotCaLopNgay` 279 → 281. Phần 50b-2 trước lúc rà đã thêm hai câu đọc tên bài cuối (cố định, không theo số HV), `prCuoiKhoa` CK-7 đỏ vì vậy.

**[XM] thêm**
13. HV đang Tạm dừng lúc "thêm bài" thì không có bài đó khi Quay lại học. Ô trống ở Kế hoạch Test, Head xếp tay (như khi Head đổi mốc lớp nay).
14. Việc TVV còn ghi "Trao đổi với PH · Kết quả Progress / Final" ở lớp đặt tên bài riêng. Chữ này là tên loại việc, máy còn đọc lại để phân loại: chưa đổi, đi cùng mục 7.
