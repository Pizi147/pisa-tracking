# Bàn giao 67a: số Checkpoint của HV tách khỏi lượt của lớp (N564, bổ sung N557, N562)

Nhánh `claude/dot-67a-e2e140`, nền `90bc78807`. Phép kiểm: `server/src/tests/prDot67a.tests.ts` (18 ca; ca mới đều thấy đỏ trước khi sửa, trừ 67a-16 là ca giữ chỗ vốn đã đúng).

**Đầu ra.** HV đã thi Checkpoint 3 ở lớp cũ, vào lớp đang lượt 1: có Checkpoint 4 ở đúng tuần lượt 1 của lớp, dù chuyển lớp, Head xếp tay, xếp cả lớp hay lớp bật Tự xếp. Hết câu "Đã thi Checkpoint 1 ở lớp …". Lịch của lớp không nhảy số.

## Cách làm
- Cột mới `assessment_attempts.luot_lop`: Checkpoint thứ mấy của lớp. Trống = bằng `attempt_no` (số của HV). Migrate chỉ thêm cột (`migrate/prDot67a.ts`), không sửa dòng nào.
- Đã xét cách không thêm cột (suy lượt của lớp từ tuần): không đủ, vì tuần từng HV dời riêng được nên hai lượt có thể đổi chỗ cho nhau.
- Hai hàm đọc dùng chung ở `shared/domain/normal.ts`: `luotLop`, `LUOT_LOP_SQL`. Số của HV tính ở một hàm: `soCuaHv` (`normal/regular.ts`).

| Mục kế hoạch | Sửa ở đâu | Phép kiểm |
|---|---|---|
| 1. Tách hai ý | `schema.sql`, `migrate/prDot67a.ts`, `shared/domain/normal.ts` | 67a-4, 67a-10 |
| 2. Số lớn hơn giữa lượt lớp và số lớn nhất + 1; số đang huỷ thì mở lại | `soCuaHv`, `taoCheckpointTay` | 67a-1, 67a-2, 67a-3 |
| 3. Khớp theo lớp hay theo HV | bảng dưới | 67a-8, 67a-11 |
| 4. Chữ phụ "Checkpoint 4" trong ô | `LuoiKeHoach.tsx`, `LuoiThuong.tsx`, `MotKyNang.tsx`, `BangDiemLopThuong.tsx` | 67a-8, ảnh |
| 5. Chuyển lớp: dời chính lượt chưa thi, giữ số; Hoàn tác | `theoLopMoiKhiChuyen`, `xepLuotLop` | 67a-1, 67a-3, 67a-5 |
| 6. Tự xếp: không bỏ qua, không hai lượt cùng tuần | `sinhCheckpointKeTiep` | 67a-6, 67a-7 |

## Nơi đọc | theo lớp hay theo HV
| Nơi | Theo |
|---|---|
| Kế hoạch Test: cột, đề xuất, xếp một HV, xếp cả lớp (`keHoachTest.ts`, `luotCheckpointLop`) | lớp; ô HV khác số có chữ phụ, hộp của ô gọi tên theo số HV |
| Điểm theo lớp, Nhập điểm (`diemTheoLuot.ts`, `regularSheet`) | lớp; dòng HV khác số có chữ phụ |
| Lịch Test, Quá hạn chấm, Thiếu điểm (`canCham.ts`, `thieuDiem.ts`) | lớp |
| Bảng HV của lớp, Phân tích lớp (`classes.ts`, `phanTichLop.ts`, qua `cotCuaLop`) | lớp; HV có số lệch thì Checkpoint lớp cũ của HV đó không vào cột nào; HV vừa tới, chưa có lượt ở lớp thì bài cũ chỉ vào cột lớp đang có, không thêm cột |
| Công việc, Theo dõi việc: việc chấm nhiều HV (`mywork.ts`, `theoDoiViec.ts`) | lớp |
| Công việc: việc chấm của đúng một HV | tên theo HV, link mở lượt của lớp |
| Công việc, mục Đã xong (`viecDaXong.ts`) | như Công việc: nhiều HV theo lớp, đúng một HV tên theo HV, link theo lớp |
| GV chấm trễ, Test kế tiếp ở Tổng quan, bảng Tổng hợp theo đợt (`gvTre.ts`, `tongQuan.ts`, `tongHop.ts`) | lớp |
| Phân tích, danh sách bài (`metrics.ts`) | tên theo HV, link theo lớp |
| ⋯ Nhập điểm ở dòng HV (`thaoTacDongHocVien.tsx`, `dongHocVien.ts`, `hocVienLop.ts`) | tên theo HV, link theo lớp |
| Khôi phục lượt đã huỷ (`chanKhoiPhucThuong`) | lớp: chặn khi HV đã có bài khác ở cùng lượt của lớp đó |
| Trang một lượt (`regularAttemptDetail`), hồ sơ, Hành trình, kết quả gần nhất (`standing`), Case, SOS, chuông, Phối hợp, Báo cáo PH, xuất hồ sơ, Xuất Excel điểm (`xuatMt.ts`), bài quá 30 ngày (`baiQuaHan30.ts`) | HV, không sửa |
| Bài "Test" (số 101 đến 500), bài tự đặt (trên 500), MT, Progress, Final | không đổi |

## Cách hiểu đã chọn
- **Xếp bù lượt cũ cho HV chưa đổi lớp:** lượt sau của chính lớp đó không tính vào "số lớn nhất". HV đang có Checkpoint 3 mà Head xếp bù lượt 1 thì vẫn là Checkpoint 1 như trước.
- **Lượt đã có điểm một phần đi theo HV sang lớp mới:** không dời tuần, chỉ gắn vào lượt của lớp gần tuần nhất. Không gắn thì lớp mới có cột theo số của HV.
- **Lượt huỷ lúc chuyển lớp** (lớp mới chưa có lượt sắp tới): Head xếp hoặc lớp tự xếp thì mở lại chính lượt đó. Head tự tay bỏ một lượt thì hệ thống vẫn không xếp lại.
- **Mở lộ trình mới** (đổi chương trình): số đếm lại từ đầu, vì số là của một lộ trình.

## Sửa sau khi PTA rà
| Mục | Lỗi | Sửa | Phép kiểm |
|---|---|---|---|
| C (có từ 66b) | Bài đã thi ở lớp cũ, GV chưa chấm, bị kéo sang lớp mới khi Head xếp tay | `sotLopKhac` loại bài còn ô chờ từ trước tuần HV vào lớp (`o_lai`, cùng điều kiện `diTheo`). Ca 66b-6a giữ nguyên | 67a-12 |
| A | Mục Đã xong ghi "Checkpoint 1, Checkpoint 4", link sai lượt | `viecDaXong.ts` đọc thêm `luot_lop` | 67a-13 |
| B | Bài thi rải hai tuần tự về lớp mới mà giữ lượt của lớp cũ | `veLopDangHoc` gọi `ganLuotLop`: lượt gần tuần nhất mà HV chưa giữ, không đổi tuần | 67a-14 |
| D | Về lớp cũ xếp lại lượt đã huỷ thì số đi lùi | `soCuaHv` chỉ mở lại khi số đã huỷ lớn hơn số lớn nhất đang có | 67a-15 |
| E | Mở lại bài huỷ còn tuần gốc cũ | đặt cả `tuan_goc_id` | 67a-7 |
| G | Câu cảnh báo có thể nêu sai số | `soSapXep` tính đúng như lúc xếp | 67a-17 |
| F | HV vừa chuyển tới làm bảng lớp mọc cột của lớp cũ | `cotCuaLop` nhận lượt của cả lớp. Lớp chưa có lượt nào thì vẫn hiện bài cũ như trước | 67a-18 |

Dời tuần cả lớp có HV lệch số vốn đã đúng, thêm ca 67a-16 để giữ.

## Phép kiểm cũ phải đổi
| Ca | Đổi gì | Vì sao |
|---|---|---|
| 65c-6 (chuyển lớp) | số 2 → số 1, thêm kiểm lượt lớp = 2 | N564: dời chính lượt chưa thi, giữ số của HV |
| 66b-6a, 66b-6b | HV đã thi Checkpoint 1 nay được xếp Checkpoint 2 | N564 bỏ câu "Đã thi…" |
| 66b-6c | bỏ kiểm bản Anh của câu đó | câu không còn, đã gỡ khỏi `en/dot66.ts` |
| DEPLOY-2g | bước 95 → 96 | migrate thêm một bước thêm cột |

## Đã chạy
- Danh sách trong kế hoạch (nhóm 2/6 và 3/6): xanh hết. `tsc` máy chủ và web sạch.
- Thêm khoảng 100 tệp có gọi hàm đã sửa. 4 ca đỏ ở lượt nhóm 2, 21 ca đỏ ở lượt nhóm 3 (PR-T, PR-Rc2, SOS, Ý thức) đỏ y hệt trên mã gốc `90bc78807` khi chạy lẻ cùng danh sách, nên không do phần này. Lượt check đầy đủ của PTA sẽ cho biết chúng có xanh khi chạy cả bộ không.
- Sau khi sửa theo PTA: chạy lại danh sách trong kế hoạch và các tệp gọi hàm vừa sửa. Chỉ còn 4 ca đỏ ở lượt nhóm 2, giống hệt mã gốc. So lại trên bản chép: tên bài ở các màn vẫn giống hệt mã gốc.

## Kiểm trên bản chép (K22)
`mig.sqlite` chép ra thư mục tạm, chạy mã gốc và mã mới trên hai bản riêng: 4 lớp có Checkpoint, 24 HV, 42 lượt. Cột Kế hoạch Test, các lượt và bảng Điểm theo lớp, Bảng HV, Phân tích lớp, kết quả gần nhất, việc chấm của Admin: giống hệt nhau. Migrate lần hai không đổi gì.

## Tốc độ + compute
Không thêm câu đọc ở đường đọc nào: cột mới lấy trong câu đang có. Xếp tay hoặc xem trước cho HV còn bài chưa thi ở lớp cũ: thêm một câu đọc lịch lớp. Bài tự về lớp mới: thêm hai câu đọc, chỉ khi bài đổi lớp. Chuyển lớp thêm một câu ghi cho mỗi lượt lớp có số lệch. `tocDo.run.js`: 99 đạt, trần giữ nguyên.
`ponytail:` mở lại lượt huỷ tốn 3 câu mỗi lượt (có sẵn, nay gồm cả lượt huỷ lúc chuyển lớp).

## Câu K19
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 [M] | Quét lại không thêm lượt trùng | 67a-6 |
| E5 [M] | Hoàn tác xếp cả lớp, Hoàn tác chuyển lớp trả đúng từng dòng, cả `luot_lop` | 67a-1, 67a-2 |
| G2, G3 [M] | Đi rồi về lớp cũ: theo lịch lớp đang vào, số của HV không đổi | 67a-5 |
| H1 [M] | Các màn theo lớp cùng ra một lượt, không thêm cột, không thêm dòng | 67a-8 |
| I1, I2 [M] | Migrate hai lần, tên cũ giữ nguyên | 67a-10, bản chép |

## Để bấm thử cuối
1. Head: HV KET đã thi Checkpoint 3 ở lớp A, chuyển sang lớp B đang lượt 1. Kế hoạch Test lớp B: ô ở cột Checkpoint 1 có chữ "Checkpoint 4", bấm vào hộp ghi "Checkpoint 4 · tên HV". Bấm Hoàn tác chuyển lớp: mọi thứ về như cũ.
2. Head: bấm "Xếp cả lớp theo đề xuất" ở lớp có HV mới chuyển tới: không còn dòng báo "Đã thi…".
3. GV: mở việc "Nhập điểm" của lớp B, thấy đủ HV trong một lượt, HV chuyển tới có chữ "Checkpoint 4" dưới tên.
4. Hồ sơ HV: Checkpoint 1, 2, 3, 4 liền nhau.

## Để sau
- Về lộ trình cũ (`veLoTrinhCu.ts`) chỉ đổi lớp của lượt, không theo lịch lớp. Có từ trước.
