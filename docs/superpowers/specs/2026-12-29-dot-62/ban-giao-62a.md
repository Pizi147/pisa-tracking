# Bàn giao Đợt 62a · Tạm dừng, Quay lại học

Nhánh `claude/dot-62a-tam-dung`. Luật: N539 ① ⑨ ⑩ ⑪ ⑳, N273 c1, N276 (bị ① sửa), N128 ①, N198 ⑧.

## Bảng loại việc còn mở của HV lúc Tạm dừng

"Đóng" = đổi dữ liệu, id giữ ở nhật ký để Hoàn tác trả. "Mốc" = việc tính khi đọc, không có dòng để đóng: lọc theo lần quay lại, Hoàn tác Quay lại gỡ mốc thì hết lọc.

| Loại việc | Nơi giữ | Trước Đợt 62 | Sau Đợt 62 |
|---|---|---|---|
| Case, PA, Mini Test, Nhận Case, hẹn chuyển Case | `sos_cases`, `case_interventions`, `mini_test` | Vào Thùng rác, Quay lại học tự về | Đóng Case lý do `luu_tru`, hồ sơ vẫn đọc được |
| Tín hiệu chờ xác minh | `case_signals` | Đóng | Đóng |
| Chọn bước SOS, Phối hợp SOS, việc chính SOS | `sos_coordination_actions`, `viec_sos_cha` | Đóng, Quay lại học mở lại việc chọn | Đóng, không mở lại |
| Meeting (SOS, xử lý vi phạm) | `meeting_phan` | Đóng | Đóng |
| Trao đổi với PH | `viec_bao_ph` | Đóng | Đóng |
| Tình hình học tập, Trả lại vi phạm | `tinh_hinh_hoc_tap`, `vi_pham_tra_lai` | Đóng | Đóng |
| Lần xử lý chờ duyệt, đã duyệt chưa làm; việc giao Xử lý vi phạm | `discipline_measures`, `viec_xu_ly` | Đóng | Đóng |
| Vi phạm chưa xử lý | tính khi đọc | Mốc, hụt khi quay lại cùng ngày hoặc bằng Lộ trình mới | Mốc, đủ cả hai trường hợp |
| Bàn giao GVCN, Bàn giao môn theo quyết định chuyển lớp | tính khi đọc từ `lenh_chuyen_lop` | Ẩn, quay lại thì hiện | Mốc: quyết định ra trước lần quay lại không còn phiếu |
| Bàn giao đổi GV | `ban_giao_gv` (theo lớp) | HV ẩn, quay lại thì vào lại phiếu cũ | Mốc: phiếu tạo trước lần quay lại không tính HV này |
| Nhận thông tin Chuyển lớp (BPXL) | `viec_nhan_tin_dong` | Ẩn dòng của HV, quay lại thì hiện | Đóng dòng của HV, hết HV thì đóng việc |
| Việc chính các tuyến (HV mới, Lộ trình mới, Quay lại, Chuyển lớp, Kết luận FT) và việc con | `tasks`, `task_students` | Còn nguyên | Đóng khi không còn HV nào đang học; còn HV khác thì chỉ bỏ HV này |
| Việc giao tay và việc con | `tasks`, `task_students` | Việc gốc một HV: đóng; việc con, việc nhiều HV: còn nguyên | Như dòng trên |
| Thẻ chờ duyệt, xin ý kiến, đề nghị hạn | `yeu_cau_duyet` | Chỉ thẻ Ý thức đóng, thẻ của Case đi theo Thùng rác | Mọi thẻ đang chờ của HV đóng |
| Chốt ngày thi, Bước tiếp, Bổ sung hồ sơ, Xếp lịch MT đã giao người | `viec_chot_ngay_thi`, `viec_buoc_tiep`, `viec_bo_sung_ho_so`, `viec_xep_lich_mt` | Đóng | Đóng |
| Ô chấm Test | tính khi đọc | Mốc theo tuần quay lại | Như cũ |
| Ghi kết quả thi thật | `viec_thi_that` | Giữ (lời chủ SP) | Như cũ |
| MT chưa thi | `assessment_attempts` | Dời theo số tuần nghỉ (N198 ⑧) | Như cũ |
| Quyết định chuyển lớp đã chốt | `lenh_chuyen_lop` | Giữ, chạy lúc quay lại (N273 c1) | Như cũ, không sinh Bàn giao |
| Việc của chính lần Tạm dừng (tích "Tạo việc") | `tasks` tuyến `tam_dung` | Giữ | Như cũ |
| Khai bậc, hồ sơ thiếu, MT chưa xếp, kỳ vọng đầu ra | tính từ hồ sơ hiện tại | Hiện khi HV đang học và còn thiếu | Như cũ, xem "PTA cần biết" |


## Chín ý

| Ý | Gốc | Sửa ở đâu | Phép kiểm |
|---|---|---|---|
| 1 · Quay lại không mở lại gì | `setStudentStatus` khôi phục Case ở Thùng rác, mở lại việc chọn SOS, đặt lại hạn. Vi phạm cũ hụt khi quay lại cùng ngày hoặc bằng Lộ trình mới | `students.ts`, `luatLoTrinh.ts`, `sosAuto.ts`, `sosCha.ts`; mốc chung `LAN_QUAY_LAI_SQL` (`shared/domain/chuyenLop.ts`); `trangThai.ts` | 62a-1, LT-1, LT-7, N539 ① ở prN273a |
| 2 · Tạm dừng đóng hết | Nhiều loại việc chỉ ẩn (bảng trên) | `dongLuuTru.ts` | 62a-2 (hai ca), 62a-2b, N203 (C), N434-3h |
| 3 · Hoàn tác trả đủ | Lần Hoàn tác Quay lại che mất nhật ký của lần Tạm dừng | `tamDung.ts` `veLanTamDung`, `students.ts` `ghiVeTamDung`, `trangThaiHv.ts` `chupDoiLop`, hạn vi phạm `docHanChot` / `traHanChot` | 62a-2, 62a-2b, 37a-1, 37a-3, 39b3-4 |
| 4 · Còn lịch sử | Case ở Thùng rác không còn ở hồ sơ | Đóng Case lý do `luu_tru` (`closeCasesBySystem`) thay vì Thùng rác. Dữ liệu cũ không đụng | 62a-4 |
| 5 · Không tự sinh lại | Lưu lại lượt cũ thì điểm cũ sinh Case, SOS | `tamDung.ts` `oDiemTruocQuayLai`, dùng ở `cases/sos.ts`, `normal/regular.ts` | 62a-5 |
| 6 · Bàn giao | Phiếu tính khi đọc, HV học lại là hiện | `chuyenLop.ts` `CON_PHIEU_SQL`, `banGiao.ts`, `banGiaoGv.ts`, `daiChuyenLop.ts`, `lienPhongBan.ts`, `phanCongGv.ts`, `suKien.ts`, `yThuc/tuyen.ts` | 62a-6 |
| 7 · Bài thi trước tuần vào | So với hôm nay, không so với tuần HV vào | `regular.ts` `taoBaiThuongMacDinh` | 62a-7 |
| 8 · Nhắc MT thêm | Chưa có ở hộp; mô tả việc nhắc từ một tuần | `QuayLaiHoc.tsx`, `trangThaiHv.ts` `nghiTu`, `lichMt.ts` `TUAN_NHAC_MT` = 2, `tuyenLe.ts` | 62a-8, 44-6 |
| 9 · Một tin mỗi người | TVV, GVBM, Head, GĐCN không có tin hoặc có hai | `tuyenLe.ts` (`BAO_DU`, `baoLo`, `trongLuot`), `buocTiep.ts`, `dongLuuTru.ts`, web `quayLaiLo.ts` | 62a-9, 62a-9b, 62a-9c, PR09-6 |

Hai lỗi do chính đợt này gây ra, phép kiểm cũ bắt được, đã sửa: Lộ trình mới cho HV **đang học** bị coi là quay lại học (LT-7); bước SOS còn ghi "Chờ duyệt bỏ" sau khi thẻ đã đóng (N434-3h).

## Đã kiểm

- Bản chép `mig.sqlite` (chép ra thư mục tạm, đã migrate), 5 HV nhiều việc nhất, 20 đến 29 dòng việc mỗi HV: 9 ca (5 ca hồ sơ, 2 ca hẹn quay lại, 2 ca hàng loạt). Tạm dừng còn 0 việc, quay lại sau ba tuần còn 0 việc, Hoàn tác Quay lại và Hoàn tác Tạm dừng lệch 0 dòng. Không tính bảng lịch sử, giờ sửa và việc tính từ hồ sơ hiện tại.
- Mười một tệp phép kiểm cũ đổi theo luật N539 (Case về khi quay lại, hạn tính lại khi quay lại): prLuuTruDong, prDot34, prDot37a, prDot39b3, prDot41b, prN203, prN273a, prN273f, prSos, prPb2b, prDot54; bốn tệp sửa nhỏ: prDot28a, prRaPr09, prSvLoTrinh, luatMayChu.
- Hộp Quay lại học: mở một lần trên dữ liệu giả, tối, 1440. Máy kiểm báo 2 "phải sửa" có sẵn từ trước, không do dòng mới (viền focus nằm ở lớp chung, dấu ⚠ cũ).
- Phép kiểm lẻ, chạy từng nhóm: khoảng 330 tệp có đụng Tạm dừng, Quay lại, Bàn giao, điểm, chuông. Mọi tệp đạt ở lần chạy cuối của nó. `tocDo` 99/99, giữ trần câu SQL của `tocDoDuong.ts`. `tsc` máy chủ và web sạch. `kiem-chu-em`, `kiem-ten-hv`, `kiem-hook` đạt.
- **Chưa chạy:** `npm run check` đầy đủ; `kiem-tran-chu` (cần Playwright, worktree này không có).

## Số câu SQL

| Đường | Trước | Sau |
|---|---|---|
| Hộp Quay lại học (GET) | trần 94 | 93 |
| Quay lại ngay, sang lớp khác | trần 386 | 297 |
| Quay lại sang lớp khác, HV nhiều Case nhất | 456 | 307 |
| Lưu điểm có ô dưới kỳ vọng | | thêm 1 câu |
| Công việc, chuông, Tổng quan | | không thêm câu, chỉ thêm điều kiện trong câu sẵn có |

"Trước" lấy từ số ghi sẵn ở trần và chú thích phép kiểm, không đo lại trên main.

## Bảng mã câu (K19)

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Lưu lại điểm cũ, chạy lại lượt quét không sinh trùng | 62a-5 |
| C4 | Hàng loạt gom một tin cho mỗi người | 62a-9b, PR09-6 |
| D6 | Việc đã thôi vẫn mở được, đúng tuyến của lần đó | 62a-4, 62a-6 |
| E5, G3 | Hoàn tác trả đủ từng dòng, kể cả qua Hoàn tác Quay lại | 62a-2, 62a-2b, bản chép |
| F3 | Mốc nghỉ chỉ gửi cho người xếp được MT; mở lại Bàn giao cũ bị chặn ở máy chủ | 62a-8, 62a-6 |
| G2 | Lần học mới không lấy điểm cũ | 62a-5 |
| G4 | Không việc mồ côi sau Tạm dừng, Quay lại | 62a-2, bản chép |
| H1 | Việc đã thôi không còn ở Công việc, Đang theo dõi của vai nào | 62a-2, bản chép |

## PTA cần biết

**Luật nói chưa tới, đã chọn cách ít đổi nhất**
- Quyết định chuyển lớp đã chốt chạy lúc quay lại thì không có Bàn giao, kể cả khi sửa lại quyết định đó. Muốn có thì huỷ rồi ra quyết định mới.
- Bàn giao chưa xác nhận của HV đã nghỉ thôi luôn, nên GV cũ thôi xem HV theo phiếu đó.
- "Điểm cũ" tính theo ngày có điểm lần đầu: bài thi trước khi nghỉ mà chấm sau khi quay lại vẫn sinh Case.
- Khai bậc, hồ sơ thiếu, MT chưa xếp vẫn hiện khi HV học lại, vì tính từ hồ sơ hiện tại.
- Việc của tuyến Tạm dừng (tích "Tạo việc") giữ nguyên.
- Kết thúc học rồi Quay lại **cùng ngày** không phân biệt được với Lộ trình mới, nên không coi là quay lại.

**Dữ liệu cũ**
- HV Tạm dừng trước Đợt 62: Case còn ở Thùng rác, quay lại không tự về; Hoàn tác Tạm dừng vẫn trả (GB-22).

**Tin**
- HV sang lớp khác: GV, Head lớp mới chỉ nhận tin "chuyển vào lớp".
- Quay lại nhiều HV gom tin theo một lần bấm, trong một giờ. Hoàn tác một phần thì tin gộp còn kể cả HV đã hoàn tác.
- Kết thúc học đổi thẳng sang Tạm dừng ở Bước tiếp thì không báo thêm. Sửa ô ở Bước tiếp › Tạm dừng khi tin đã đọc thì báo lại.
- Tin "Nhận Case" đã gửi trước khi HV nghỉ thì để, bấm vào thấy Case đã đóng.

**Mã**
- Nhánh "quay lại" của `datLaiHanCase` (`sosAuto.ts`) không còn đường nào của app gọi. Để lại vì bảy tệp phép kiểm gọi thẳng.
- Chú thích `ponytail:` mới, một chỗ: `tuyenLe.ts` `baoLo` đọc người nhận một câu mỗi lớp trong lô; gộp một câu nếu lô có nhiều lớp.

## Để bấm thử cuối

1. Head, HV có Case và SOS: Tạm dừng rồi Quay lại. Công việc của GVCN, TVV, Head không còn việc cũ; hồ sơ vẫn đọc được Case cũ.
2. Hoàn tác Quay lại, rồi Hoàn tác Tạm dừng ở hồ sơ: việc về đủ.
3. HV Fast Track nghỉ từ hai tuần, hộp Quay lại học: thấy dòng nhắc MT thêm; chọn Lộ trình mới thì dòng mất; GV không thấy.
4. Chọn hai HV rồi Quay lại học: mỗi người nhận một tin "2 HV".
5. HV có Bàn giao chưa xác nhận, nghỉ rồi quay lại: không ai có việc Bàn giao.
6. Thêm HV vào lớp thường từ tuần sau: không có bài thi của tuần này.

## Sửa sau rà (rà bản gộp, 29/12)

Cả năm lỗi đều có thật, mỗi lỗi có phép kiểm đỏ trước (`prDot62a`, mã 62a-R1 tới R5) và một commit.

| # | Trước | Sau |
|---|---|---|
| 1 | Bước tiếp Tạm dừng → Lộ trình mới → Hoàn tác: ghi một lần Tạm dừng mới, việc cũ không nút nào trả | Gỡ đúng lần quay lại mà lựa chọn đó ghi (mốc, lịch MT, hạn vi phạm, quyết định nghỉ), dùng chung hàm với Hoàn tác Quay lại học. Hoàn tác tiếp Tạm dừng thì việc về đủ, cả khi hẹn tuần sau |
| 2 | HV quay lại trước Đợt 62: lưu lại điểm cũ thì bước SOS bị rút, Case tạm bị xoá | Ô đang có Case mở tính như thường; lượt đang có bước SOS chờ thì bước giữ |
| 3 | Việc con giao tay dưới việc SOS, Phối hợp, Trao đổi với PH, Tình hình… vẫn mở khi HV Tạm dừng | Dừng cùng HV, kèm con cháu; Hoàn tác trả đủ. Việc con của dòng nhắc cả lớp giữ |
| 4 | Việc chung dừng vì cả hai HV nghỉ; Hoàn tác một HV thì việc vẫn dừng | Việc và việc con chạy lại, đúng tiến độ và ngày hẹn cũ. Người dừng tay thì giữ dừng |
| 5 | Hàng loạt Học lại mở lộ trình mới hoặc sang lớp khác: TVV, GĐCN không có tin | Một tin "Quay lại học · n HV". HV về lớp cũ, lộ trình cũ chạy tiếp thì trước đó đã báo đúng |

PTA cần biết:
- **Lỗi 2, chặn theo từng ô, không theo cả lượt.** PTA ghi "lượt đang có Case mở thì tính theo `failing` đầy đủ". Làm theo cả lượt thì HV quay lại sau Đợt 62, có một điểm mới sinh Case, sẽ làm các ô điểm cũ của lượt đó sinh Case theo, trái N539 ①. Nên ô cũ chưa có Case vẫn bị chặn sinh mới; mọi thứ đang mở thì giữ.
- **Lỗi 2 trên bản chép:** 17 HV đang học từng quay lại, 0 HV còn bước SOS hay Case mở ở lượt cũ. Bản chép ngày 25/12, bản chính có thể khác.
- **Lỗi 3 trên bản chép:** 3 việc con giao tay đang mở, đều dưới Trao đổi với PH.
- **Sửa thêm một chỗ cùng gốc lỗi 4:** việc Nhận thông tin Chuyển lớp chung của hai HV cũng kẹt "đã bỏ" (62a-R4b).
- **Lỗi 4, còn lại:** HV kia vẫn Tạm dừng thì tên vẫn nằm trong việc chung vừa chạy lại, vì Hoàn tác của HV đó cần dòng này.
- **Lỗi 5, còn lại:** GVCN, GV, Head của lớp nhận vẫn có tin "chuyển vào lớp" và việc theo từng HV như trước; ai đã có tin hay việc riêng thì không thêm tin gộp.
- **Lỗi 1, giữ nguyên:** HV đã tự quay lại học trước khi chọn Lộ trình mới thì Hoàn tác vẫn chạy đường cũ (Tạm dừng mới).

- **Phép kiểm cũ của 62g còn sót:** `prOv1c` OV1c-5 đỏ sẵn trên bản gộp vì chỉ đếm Case thật, còn N541 đưa Case về tạm. Đã sửa phép kiểm ở một commit riêng, không đổi code 62g.

Đã kiểm sau khi sửa:
- 156 tệp phép kiểm liên quan, gồm 62a, 62c, 62f, 62g: đạt hết ở lần chạy cuối. `tocDo` 99/99. `tsc` máy chủ và web sạch.
- Bản chép: 5 HV nhiều việc nhất và 2 HV có việc con giao tay, Tạm dừng → Quay lại → Hoàn tác → Hoàn tác: lệch 0 dòng, không việc cũ nào sống lại. Một HV có việc Ghi KQ thi thật sau khi quay lại: việc mới, do ngày thi rơi vào ba tuần nghỉ giả lập.
- Chưa chạy: `npm run check` đầy đủ, bấm thử theo vai.

Để bấm thử cuối, thêm:
7. Bước tiếp của HV có kết quả thi: Tạm dừng, đổi sang Lộ trình mới, Hoàn tác, Hoàn tác tiếp. HV đang học, Case và SOS về đủ.
8. Chọn hai HV đã Kết thúc học, Học lại sang lớp khác: TVV và GĐCN mỗi người một tin "2 HV".
