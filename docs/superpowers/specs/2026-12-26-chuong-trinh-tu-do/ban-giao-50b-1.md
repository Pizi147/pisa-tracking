# Bàn giao Đợt 50b-1 · Chương trình có Test đặt được môn và bài tên tuỳ ý (Việc 0 đến 3, migrate)

Nhánh `claude/dot-50b-1-bai-tu-dat`, cắt từ `7b764bd`, đã gộp main `52452a91` (39a-3, 54). Phần máy chủ và chữ trên màn; Việc 4 đến 7 ("Áp cho", Hoàn tác, màn Quản trị) thuộc 50b-2.
**Chưa có ô nhập bài ở màn Quản trị**, nên gộp phần này vào main người dùng chưa thấy gì khác, trừ hai chỗ sửa lỗi ở mục 3.

## 1. Đã làm

| Việc | Nội dung | Phép kiểm (`prDot50b.tests.ts`, 14 phép) |
|---|---|---|
| 0 | Mốc 221 đường đọc của lớp FT, FOU, BE, ELE, KET, PET, Pre FOU và lớp không có Test; gửi lại nguyên dòng chương trình → 0 dòng đổi | 50b-0 (khác 0 byte) |
| Migrate | Hai cột trống `programmes.bai_test`, `classes.bai_test` (cả `schema.sql`) | 50b-7 |
| 1 | `docBaiTest`, `tenBaiTheo`, `tenBaiLop`, `soThuTuLuot`; mọi đường đọc trong phạm vi hiện tên riêng của bài | 50b-1 |
| 2 | `kiemBai`, lớp chụp bài lúc tạo, HV vào lớp có đủ bài, cột Kế hoạch Test, dời khai giảng, chuyển lớp, thứ tự "bài mới nhất" (`xepLuot`) | 50b-2 |
| 3 | Môn riêng ở lớp có Test: nhập, sửa, vắng, xuất, SOS, Case, Phối hợp, Phân tích GV, hồ sơ GV, báo trùng tuần, chip Vi phạm | 50b-3 |

Gửi máy chủ: `bai: [{ ten, tuan }]` (có số tuần) hoặc `tenLap: 'Unit Test'` (kiểu lặp). Bài muộn nhất là bài cuối (`final`), các bài trước là `checkpoint` số 1010, 1020…

Phép cũ sửa: `prMonCt1311` và `prDot50a` (chương trình có Test nay nhận môn tự đặt, N505), `prHk2` (chuỗi soi mã `row.kindLabel`).

## 2. Câu K19

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Lưu lại cùng giá trị: 0 dòng đổi. HV không có hai lượt cùng số bài | 50b-0, 50b-2 |
| E1, E5 | Không thêm thao tác ghi mới; Hoàn tác của Kế hoạch Test và nhập điểm dùng lại đường cũ. Hoàn tác "Áp cho" ở 50b-2 | phép cũ keHoachTest, prR2HoanTac |
| F1, F3 | Quyền không đổi. Đổi bài khi chương trình đã có lớp: 400, chờ 50b-2 | 50b-2 |
| G1, G2 | Chuyển lớp, dời khai giảng: bài có điểm giữ tuần, môn, tên; bài chưa điểm theo lớp mới hoặc huỷ | 50b-2 |
| G4 | Bài huỷ thì việc Chấm Test hết theo, việc tính khi đọc | 50b-2 |
| H1 | Mọi đường ngoài Công việc, Case, Duyệt đọc tên qua `tenBaiLop` (0 câu thêm). Ba chỗ còn lại: mục 4 | 50b-1 |
| I1, I2 | Chỉ thêm hai cột trống, chạy hai lần đều an toàn | 50b-7 (dữ liệu mẫu) |
| U | Màn chưa đổi bố cục; ảnh ở 50b-2 | – |

## 3. Khác kế hoạch

1. Chương trình đặt bài thì không có `progress`: mọi bài giữa là `checkpoint`, chỉ bài muộn nhất là `final`. Số 510, 520… (đứng trước Progress) đã đọc được, để 50b-2 dùng khi thêm bài vào chương trình gốc.
2. Đổi `bai` hoặc `tenLap` khi chương trình đã có lớp, hoặc của chương trình gốc: chặn 400 tới khi 50b-2 có "Áp cho".
3. Đổi khai giảng của lớp dời luôn bài tự đặt chưa điểm (làm sớm một phần 50b-2, nếu không lịch HV lệch với lớp).
4. Tên bài và tên môn riêng không dịch sang bản Anh. Phân tích "theo đợt" gộp nhiều lớp nên giữ nhãn chung.
5. Chuyển tiếp cuối khoá: bài tự đặt chưa điểm ở lộ trình cũ để nguyên, như Progress.
6. Hai sửa lỗi chạm cả lớp cũ, không đổi đường đọc nào trong mốc: chip Vi phạm hiện tên môn riêng thay cho chữ "M"; cột "Người nhập" khi xuất hết trống với môn riêng.

## 4. [XM]

1. **Công việc** (`worklist/{diemDong,metrics,mywork,tongQuan,gvTre}`, web `congViec/**`) còn ghi "Test" / "Progress Test" / "Final Test" thay tên riêng. Lúc làm thì 39a-3 đang sửa ở đó nên để lại; nay 39a-3 đã vào main, phần sau làm được bằng `tenBaiLop`.
2. **Case và Duyệt** (`cases/**`, `duyet/{loaiYeuCau,yeuCau}`) như trên, Đợt 54 cũng đã vào main.
3. Bài giữa tự đặt theo luật Checkpoint: có SOS, không tự mở Case, không sinh việc Trao đổi với PH. Chủ SP muốn khác thì là luật mới.
4. Nhãn môn của GV và biểu đồ điểm hồ sơ HV xếp môn riêng trước môn chuẩn, có từ 50a. Đổi thì lớp không có Test đổi theo nên để nguyên.
5. Tên sheet khi xuất vẫn là "TOAN2 · Progress–Final Test".

## 5. Cho 50b-2

- `CatalogAdmin.tsx`: còn chặn môn tự đặt ở chương trình có Test (`CAU_MON_CHUAN`), chưa có danh sách bài. Bảng Chương trình đã trả `bai`, `tenLap`.
- Chữ cứng "Progress" / "Final" còn ở `ClassCreatePanel`, `ClassProgressPanel`, `CuoiKhoaLop`, `TabTongKetLop`, `KetLuanKhoa`, `NganTongKet`, `StudentDetailPage`; `LuoiThuong.tsx` (`soMoc`) đếm mốc theo hai bài.
- Bỏ chặn ở `saveProgramme` (câu "Chưa đổi được bài Test của chương trình này.") khi có `apCho`.
- `doiBaiTheoMoc` nay nhận `{ k, so }` của một lớp; 50b-2 mở rộng thành nhiều lớp.

## 6. Danh sách môn cố định (`grep -rnE "'listening', ?'reading'"`)

| Quyết định | Chỗ |
|---|---|
| Đã sửa | `giaoVien.ts` cột kết quả GV · `xuatMt.ts` người nhập · `xuatDanhSach.ts` · `skillSchedule.ts` báo trùng tuần · web `BangLan`, `TangViPham` |
| Đúng sẵn (môn lạ vẫn hiện, xếp cuối) | `canCham` · `lienPhongBan` · `normal.ts` tên môn · web `HangLop`, `ChuongLop`, `format.ts` |
| Chỉ FT / IELTS | `baoCao` · `chiNhanh` · `mt0` · `bangQuyDoi` · `suaLichMt` · `keHoachOv15c` · `ketQuaThi` · `hanhTrinh` phần band · `monDangKy` · `paDongBo` · web `BangKqdrLopFt`, `CuoiKhoaLop` MT0, `MockDetailPage`, `LuoiFT`, `BangLuotPanel` |

## 7. Tốc độ + compute

- Bộ đo `tocDo.run` trên mã gốc và nhánh, 1127 cặp (vai × đường đọc): **số câu và số dòng đọc bằng nhau ở cả 1127**. 98 phép trần đều đạt ở hai bên.
- `/my-work` (câu, trước → sau): Head 37 → 37 · GVCN 51 → 51 · GV bộ môn 43 → 43 · TVV 16 → 16. `/hoc-vien-lop`: Head 44 → 44 · GVCN 52 → 52. Hồ sơ lớp thường: Head 36 → 36, bảng HV 29 → 29.
- Tên bài lấy từ cột trong bảng lớp đã nhớ sẵn của request. Ghi (vào lớp, chuyển lớp, chốt cuối khoá): lấy từ câu lớp đang có, không thêm câu. Check lượt đầu bắt được một chỗ sót (sửa điểm ở Báo cáo PH, 7 lượt mạng, trần 6), đã sửa.

## 8. Migrate

`migratePrDot50b`: thử trên **dữ liệu mẫu** (máy cloud không có bản chép thật): thêm hai cột trống, 0 dòng đổi, lần hai không làm gì. **PTA cần thử trên bản chép `mig.sqlite`**: số lớp, lượt, điểm trước và sau bằng nhau.

## 9. Để bấm thử cuối (sau 50b-2, khi có màn nhập bài)

1. Quản trị tạo chương trình 12 tuần, môn Toán và Lý, bài "Unit 1" tuần 4, "Unit 2" tuần 8, "Cuối kỳ" tuần 12.
2. Head tạo lớp, thêm HV đầu khoá và HV vào tuần 6; xem ba cột ở Kế hoạch Test; dời một bài; đổi khai giảng; Hoàn tác.
3. GV Toán nhập điểm "Unit 1" và "Cuối kỳ"; bảng điểm lớp, hồ sơ HV, hành trình ghi đúng tên bài, "Cuối kỳ" đứng cuối.
4. HV trượt Toán: chip SOS, Vi phạm, Phối hợp, Phân tích GV đều ghi "Toán".
5. Chuyển HV giữa hai lớp cùng chương trình và sang FOU khi còn bài chưa điểm.
6. Chương trình lặp 6 tuần đặt tên "Unit Test": hiện "Unit Test 1", "Unit Test 2".

## 10. Phép đã chạy

- Mốc 50b-0 (221 đường) và 50a-0 (30 đường) so với `7b764bd`: khác 0 byte, chạy trước khi gộp main `52452a91`.
- `npm run check` lượt 1 (trước khi gộp main `52452a91`): đỏ một phép `GB-1`, đã sửa. Lượt 2 trên bản đã gộp: **EXIT 0**, 685 tệp, 10173 phép, mọi bước `kiem-*` và tsc web đạt.
- Bước sqld **bỏ qua** vì máy cloud không có sqld: các ca Hrana chưa chạy, PTA chạy trên máy có sqld.

## 11. Sau khi PTA rà

### Lỗi đã sửa (phép `50b-R` trong `prDot50b.tests.ts`, đỏ trước khi sửa)

| Lỗi | Sửa |
|---|---|
| Đổi chương trình của **lớp** giữa FOU (BE, ELE…) và chương trình có môn tự đặt: bài đã có điểm đọc theo môn mới, mất kết quả và SOS | `thongTinLop.ts`: chụp môn cũ vào bài (`bo_mon`) khi một trong hai bên có môn tự đặt |
| Lịch sử lớp ghi "Bài Progress Test chưa làm" cho mọi bài tự đặt khi dời khai giảng | `lichSu.ts`: tên riêng của bài; thêm bản Anh |
| Phiếu Bàn giao, cột Kết quả ghi "Final Test" thay tên bài cuối | `cuoiKhoa.ts` `chuCuoiKhoaLo` |
| `bai_test` có phần tử hỏng (null) làm sập nơi đọc tên | `docBaiTest` bỏ phần tử không phải đối tượng |

### Bản chép dữ liệu thật

- Migrate lần một thêm hai cột trống, lần hai không làm gì. So bản main với bản nhánh: 141 bảng, chỉ khác một số đếm phiên bản theo giờ ở `moc_he_thong`; hàm đêm (`chotVangDinhKy`, `doiChieuSo`) ra cùng kết quả.
- Tạo chương trình ba bài tên riêng, thêm HV đầu khoá và giữa khoá, xếp tay, dời bài, nhập điểm, chuyển lớp cùng và khác chương trình (gồm FT), dời khai giảng, Cuối khoá: thao tác có Hoàn tác thì mọi bảng về như cũ (không so nhật ký).

### Chỗ còn sót cho 50b-2 (ghi "Test" / "Final Test" thay tên riêng)

1. **Công việc:** `/my-work` và `/my-work/da-xong`, `/my-work/vua-xong`, `/classes/:id/viec-theo-em` (`luotNhan`, `contextLabel`: `mywork.ts`, `luotViec` ở `tenViecDu.ts`); dòng việc ở đầu hồ sơ HV (`dauHoSo.viec`); `giaoViec.ts` dòng Meeting.
2. **Tổng quan:** `tongQuan.ts` `mocThuong` (Lớp của tôi, Lớp tôi dạy) chỉ biết Progress và Final nên lớp có "Unit 1" tuần tới vẫn báo "Final Test"; ô bài quá hạn; `/tong-quan/mock-test`, `/tong-quan/gv-tre`.
3. **Hồ sơ GV:** ô Chưa nhập điểm, ô Việc (`metrics.ts`).
4. **Case, Duyệt** (đọc mã, bản thử không dựng đủ ca): `cases.ts` `dot`, `sosAuto.ts` tin Case mới, `loaiYeuCau.ts` `nhanDotNgan`, `metrics.ts` `luot`.
5. Phân tích tổng hợp "theo đợt" giữ nhãn chung vì gộp nhiều lớp (mục 3.4); dòng bung của ô ("Bài Final Test · HV") là từng bài của một lớp nên đổi được.
6. Đổi chương trình của lớp: bản chụp tên bị thay, bài tự đặt cũ đọc ra "Test". Có thể giữ dòng cũ với `bo: 1`. Bài tự đặt chưa điểm còn treo, không có cột ở Kế hoạch Test.
7. `soBaiTheoMoc` (câu báo "n bài sẽ về tuần đã qua") chỉ đếm Progress và Final, chưa đếm bài tự đặt.
