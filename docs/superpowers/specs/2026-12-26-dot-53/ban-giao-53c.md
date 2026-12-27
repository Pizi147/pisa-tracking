# Bàn giao 53c · Trả lại / Rút, cột Lớp thường, các ý PTA thêm

Nhánh `phong/dot-53c-tra-lai`, từ main `abc5036a9`. Loại việc: lỗi (sửa so với luật đã có), không đổi bố cục, không migrate. Mỗi việc có phép đỏ trên mã cũ rồi mới sửa.

| Việc | Commit | Đã sửa | Phép kiểm |
|---|---|---|---|
| 12. Tắt nhóm cột ở Fast Track làm mất cột Lớp thường | `c3cc3cd68` | Chương trình chỉ có một nhóm cột thì luôn hiện đủ (`nhomCotHien`), màn và Excel cùng một bộ cột | 53c-12 |
| 10. Trả lại ở lộ trình cũ | `ffa06ecf5` | Máy chủ hỏi cùng luật N304 với lúc bấm: lộ trình cũ hết nút Trả lại; yêu cầu đã gửi vẫn có Rút, theo cờ `coTheRut` riêng; sau khi rút không mời Hoàn tác | 53c-10 |
| 11. Rút ở chi tiết vi phạm theo quyền | không cần sửa | Đã có từ Đợt 49b (`ChiTietViPham.tsx`, `coTheRut`) | ảnh |
| Khôi phục kết quả cuối | `7dc67d357` | Từ lúc xoá chưa ai đổi gì ở Case thì Case đóng lại; đã có người đổi thì Case giữ mở và hộp nói rõ | 53c-a |
| GV hoàn tác khi GVCN đã xin | `ead8cac5c` | Chỉ rút phần của GV; phần GVCN xin còn trên thẻ, đứng tên GVCN | 53c-b |
| Xếp hàng loạt | `047106fbb`, `c8046b990` | Chụp lịch từng HV trong giao dịch của HV đó. HV có MT đã huỷ (máy dùng lại số MT) thì Hoàn tác được, xem "Lỗi tìm thêm" | 53c-6 (3 phép) |
| Hạn chấm sau Hoàn tác dời tuần | `4d940790f`, `e617c6216` | Tuần bắt đầu, Lộ trình, khai giảng, Huỷ quyết định đổi lộ trình: tính lại hạn chấm ngay sau Hoàn tác | 53c-8 |
| KCK hai chiều, ô KCK ở Quay lại học | `d4417bd3c` | `raLenh` chặn cả bỏ KCK; hộp Quay lại học ẩn ô KCK theo cờ `datKck` | 53c-4, 53c-5 (ở `prDot53b.tests.ts`) |
| Bản Anh | `31458be92` | Khối "Khi chuyển, web sẽ" và giá trị máy viết ở Nhật ký quản trị | 53c-7 |
| Kỹ năng và phương án | `0d75f8bd3` | Lớp của chương trình không có Test không vào bảng, mở số cũng không | 53c-3 (ở `pr39cPhanTich.tests.ts`) |
| N518 | `db284bc32` | Báo cáo tháng của lớp không có Test chỉ đòi Chung và môn HV đăng ký; môn khác ghi "Không học" | 53c-9 (ở `prDot50a.tests.ts`) |

**Lỗi tìm thêm trên bản chép thật (có từ trước, đã sửa).** Xếp hàng loạt cho lớp có HV mà MT đã huỷ thì Hoàn tác luôn bị từ chối "đã có thay đổi sau thao tác này", dù không ai sửa: 5 trong 12 lớp FT đông nhất. Lý do: máy xoá rồi dựng lại dòng kỹ năng của MT đã huỷ, bản chụp coi là dòng bị mất. Nay 12 trong 12 lớp Hoàn tác được.

**Thao tác web trước và sau (K11):** chỉ ẩn nút mà bấm vào chắc chắn bị từ chối (Trả lại, Hoàn tác sau Rút ở lộ trình cũ; ô KCK với người không đặt được). Không bỏ thao tác nào khác.

## Bản chép thật (K22)
So mọi bảng trước lần lưu và sau Hoàn tác, từng ca cuộn lại; bản chép đã xoá.

| Ý | Số thử | Trước | Sau |
|---|---|---|---|
| Khôi phục kết quả cuối (6 Case còn PA khác) | 30 HV | 30 ca còn lệch | 0 |
| GV hoàn tác, phần GVCN xin | 30 PA | 30 ca mất phần GVCN | 0 |
| Xếp hàng loạt rồi Hoàn tác | trước 6 lớp, 164 HV; sau 6 lớp, 105 HV | 6 lớp lệch (491 dòng hạn chấm, 14 PA) | 0 |
| Người khác ghi giữa lô | trước 7 lớp; sau 10 lớp, 157 HV | 7 lớp mất phần của họ | 0 |
| Lớp Hoàn tác được ngay sau khi xếp | 12 lớp | 7 | 12 |
| Hạn chấm sau Hoàn tác dời tuần | trước 32 HV; sau 40 HV | 32 HV lệch, 190 dòng | 0 |
| N518, lớp BE, PET, KET, FT, FOU, ELE | 90 lớp | | tab, Xuất, chip, sổ, theo dõi giống hệt |
| N518, HV thật đặt vào lớp không có Test, nửa số chỉ học Listening | 11 lớp, 79 HV | cần 237 ô | cần 197 ô, 40 HV hết ô Reading |

Bản chép chưa có lớp nào không có Test, nên dòng cuối là lớp thật được đổi chương trình trong giao dịch rồi cuộn lại.

## Câu K19

| Câu | Trả lời | Phép kiểm |
|---|---|---|
| C4 | Một HV lỗi giữa lô: HV đó cuộn lại, không vào bản chụp; HV khác vẫn lưu và Hoàn tác được | D53b-4, 53c-6 |
| E1, E5 | Hoàn tác trả đủ lịch, điểm, hạn chấm, Case, PA | 53c-a, b, 6, 8 và bảng trên |
| E2 | Khôi phục từ Thùng rác không ghi đè người đã đổi Case sau đó | 53c-a |
| F2, F3 | Web ẩn theo cờ máy chủ; gọi API thẳng vẫn bị chặn (Trả lại lộ trình cũ, bỏ KCK) | 53c-10, 53c-4, 53c-5 |
| H1 | Số còn thiếu, việc, sổ, chuông theo dõi, Xuất đi cùng hàm `khongCuaEm` | 53c-9 |

## Tốc độ + compute
- Không thêm request ở web. `tocDo.run`: 98 phép đạt.
- Xếp hàng loạt FT không Thi lại, 1 / 2 HV: 91 / 181 câu; trần ở `prDot53b.tests.ts` nâng 65 → 95 và 155 → 185, vì nay chụp từng HV. Lưu 2 HV Thi lại: 101 → 103 lượt mạng (Turso giả).
- N518, Kỹ năng và phương án: không thêm câu SQL (lộ trình đọc trong cùng câu ghi danh; lớp lấy từ bộ nhớ của request).
- Hoàn tác dời tuần, đổi lộ trình: tính lại hạn một lần cho mọi MT vừa về. Trần ở `tocDoDuong.ts`: `hoanTacTuanBatDau` 36 → 41 (đo 41), `hoanTacDoiLoTrinh` 31 → 36 (đo 36). Hoàn tác chỉ đổi Target: không thêm câu nào.

## Khác kế hoạch
- Hạn chấm: không chụp `nghia_vu` mà tính lại sau Hoàn tác. Chụp thì hàm đêm ghi lại sổ sẽ làm Hoàn tác bị từ chối oan.
- `suaMucTieuLenh` không có trong mã: sửa quyết định đi qua `suaLenh` rồi `raLenh`, nên chặn một chỗ.
- Việc 11 đã có sẵn.

## [XM]
1. Rút ở lộ trình cũ: vẫn cho rút, không mời Hoàn tác. Khung nhiều nội dung và chi tiết vi phạm đã sửa theo khi PTA rà (mục cuối).
2. GV bấm Rút cả thẻ Kết thúc PA vẫn rút luôn phần GVCN nối vào.
3. Khôi phục kết quả cuối: Case mở lại do GVCN bỏ kỹ năng hoặc do máy đóng thì giữ mở và báo. Kết quả xoá trước bản này không có dấu nên chạy như cũ.
4. Câu chặn bỏ KCK dùng "Chỉ Head, Quản trị và Tư vấn viên tích / bỏ KCK.". Head đã bỏ KCK trong quyết định thì Admin vẫn đổi được tuần.
5. Xếp hàng loạt, có người sửa giữa lô: cả lần Hoàn tác bị từ chối và nói tên HV, không đảo riêng các HV khác.
6. "PA chưa ghi kết quả" ở Phân tích vẫn đếm PA của lớp không có Test.
7. Bản Anh, panel Chuyển lớp: còn "TVV", "BPXL", "3 HV" ở khối việc sinh ra và ô chọn lớp, ngoài phạm vi 53c.

## Kiểm
- Phép kiểm máy chủ chạy theo nhóm: mọi tệp phép có gọi các hàm vừa sửa, cộng tám tệp đếm lượt mạng. Hai lần đỏ chỉ do trần số câu ở trên, nâng trần rồi chạy lại tệp đó đạt; các nhóm khác EXIT 0.
- Chưa chạy `npm run check` đầy đủ, chưa mở PR: PTA ghép rồi chạy.
- `tsc` web đạt; chín bước `kiem-*` của `check.mjs` EXIT 0. Bốn bước cần app (`chong-cat`, `o-soan`, `t8-cong-viec`, `tran-chu`) chưa chạy: thiếu gói playwright.
- `kiem.mjs` trên bảy tệp web: 5 "phải sửa", 9 "nên xem", đều là chỗ có từ trước (viền focus đặt chung ở `index.css`; dấu ⚠ ở `QuayLaiHoc.tsx`).
- Mở app dữ liệu mẫu, tối, 1440 (bảng Lớp thường và Báo cáo tháng thêm 1280): không tràn ngang, không lỗi console.
- Chưa thấy trên màn: Khôi phục kết quả cuối ở Thùng rác, dòng Nhật ký "Không có Test" bản Anh (dữ liệu mẫu không có dòng nào); hai chỗ này chỉ có phép kiểm.

## Để bấm thử cuối
- TVV, việc Trao đổi với PH của HV đã sang lộ trình mới: không có Trả lại ở menu ⋯; nếu đã gửi yêu cầu thì bấm Rút, dải xanh không có Hoàn tác.
- Phân tích, Test, Fast Track: tắt nhóm Kết quả; sang Lớp thường: đủ cột, Excel đủ cột.
- GV ghi kết quả cuối có Kết thúc Case, xoá kết quả, Khôi phục từ Thùng rác: Case đóng lại. Làm lại, lần này thêm một bình luận ở Case trước khi Khôi phục: Case giữ mở và có câu báo.
- GV xin Kết thúc PA, GVCN bấm Kết thúc sớm, GV Hoàn tác: thẻ của Head còn lời GVCN.
- Xếp hàng loạt cho lớp có HV đã huỷ MT, rồi Hoàn tác.
- Đổi Tuần bắt đầu có Dời MT theo, Hoàn tác: hạn chấm về tuần cũ.
- Admin, Quay lại học, HV lớp thường chọn lớp FT: chỉ có ô Target. Head: có thêm KCK.
- Lớp không có Test, HV chỉ học Toán: Báo cáo tháng ghi "Không học" ở môn khác, GV môn đó không có việc của HV này.

## Sau khi PTA rà (27/12)

Phiên rà riêng, không phải phiên viết. Mỗi lỗi có phép đỏ trước khi sửa.

| Lỗi | Ảnh hưởng | Đã sửa | Commit | Phép |
|---|---|---|---|---|
| Xếp hàng loạt có Thi lại, Case đang có PA chạy, bấm Hoàn tác | PA chạy lại nhưng Case vẫn đóng. Có từ trước 53c | PA của HV thi lại chỉ chụp một lần, ở phần SOS (`chupLichLo.motEm`, `coSos`) | `b8139567c` | D53b-4 "PA của Case đang chạy" |
| Khôi phục kết quả cuối đúng lúc người khác sửa Case | Phần người đó vừa sửa bị ghi đè | Hỏi "chưa ai đổi Case" trong cùng giao dịch với lúc đóng lại (`khoiPhucRac`) | `95d313d75` | 53c-a "đúng lúc máy đang khôi phục" |
| [XM] 1: khung nhiều nội dung, chi tiết vi phạm mời Hoàn tác sau khi Rút ở lộ trình cũ | Bấm thì báo "chỉ xem" | Máy chủ trả cờ `guiLai` theo cùng luật với Trả lại; không gửi lại được thì chỉ báo "Đã rút" | `14027de64` | 53c-10 |

Thêm phép, không có lỗi: hạn chấm Head đặt tay còn nguyên sau Hoàn tác dời tuần, đổi lộ trình, khai giảng (`80d493506`, 53c-8).

**Bản chép thật (đã xoá), so mọi bảng:** Thi lại hàng loạt 14 lô, 78 HV: 14 lô khớp. Dời tuần và đổi lộ trình có hạn đặt tay: 40 ca khớp; có hàm đêm chạy trước và sau lần đổi: 8 ca khớp. Xếp MT mới cả lớp 4 lớp: Hoàn tác khớp, kể cả sau hàm đêm và sau hai lần xếp; có HV nghỉ ở giữa thì cả lần Hoàn tác bị từ chối, không đổi gì. Hoàn tác lần hai: 62 trên 62 ca bị từ chối. Khôi phục kết quả cuối 19 ca khớp, 19 ca có người sửa xen vào giữ chữ của họ.

**[XM] thêm**

8. Head đã bỏ KCK trong quyết định chuyển lớp, lộ trình đang học còn KCK: Admin đặt lại KCK vào quyết định đó được (ô KCK cũng hiện). Đọc mã thấy, chưa thử; có từ Đợt 53b, chưa đổi vì là luật quyền.
9. GVCN nối vào thẻ xin Kết thúc PA đúng y câu của GV trong cùng ngày: GV Hoàn tác thì thẻ còn đứng tên GV. Đọc mã thấy, chưa thử.

**Kiểm:** `build:server`, `tsc` web đạt; sáu nhóm phép, 100 tệp gọi các hàm vừa sửa, EXIT 0; `tocDo.run` 98 phép đạt, không nâng thêm trần nào. Chưa mở app xem hai chỗ web vừa sửa. Chưa chạy `npm run check` đầy đủ.

**Khi ghép với main `dfb934fec`:** ba tệp xung đột, có từ trước lượt rà: dòng `import` ở `baoPhTvv.ts` (giữ cả hai bên: `tenTin` và `LT_KHAC`, `laLanLoTrinhCu`, `trangThaiYThuc`), danh sách tệp ở `tests/run.ts`, `i18n/en.ts`.
