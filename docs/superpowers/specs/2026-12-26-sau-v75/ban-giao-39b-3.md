# Bàn giao phần 39b-3: đổi lớp, quay lại học thì hạn tính lại (PR 3 = Việc 11, 12, 13)

Nhánh `claude/dot-39b-3-quay-lai-hoc`. Đặc tả: `39b-case-pa.md` mục 8; luật: `plan.md` N499 ⑤ và hai câu nhỏ, N469, N478, N219, N465, N503.
Không đổi màn, không đổi quyền, không migrate, không thêm cột.

## Đã làm
| Việc | HV gặp gì | Trong mã |
|---|---|---|
| 11. Kỳ Kết quả PA | Đổi lớp mà GV giữ nguyên, hoặc quay lại học: hạn kế và **mọi kỳ sau** đủ 4 tuần tính từ tuần đó (hạn thứ Năm). Trước: hạn kế dời, nhưng kỳ sau nữa rơi về lưới cũ nên ngắn. | Mốc `ky_4_tuan_tu` sẵn có nhận thêm nghĩa: rơi vào **thứ Hai** = tuần tính lại lưới. `kyMoiTuNgay` (`shared/domain/kyPa.ts`), `kyMoiKhiDoiLop` (`cases/hanChuyenLop.ts`), `datLaiHanCase` (`cases/sosAuto.ts`). |
| 12. Hạn Thêm PA | Case chưa có PA: quay lại học thì hạn Thêm PA tính từ ngày quay lại, cùng công thức với lúc đổi lớp. | `hanThemPaTuNgay`; điều kiện chung `CHO_THEM_PA_SQL`. |
| 13. Quyết định Bảo lưu / Dừng học | Đã tới tuần mà HV quay lại học: quyết định bị bỏ, HV đang học, máy không đưa đi nữa. Chưa tới tuần thì giữ. Quyết định chuyển lớp giữ cách 37a. Người ra quyết định có tin (N503), trừ khi chính họ cho HV quay lại. | `boQuyetDinhNghi`, `traQuyetDinhNghi` (`classes/lenhChuyen.ts`), gọi trong `setStudentStatus` và `hocLai` nên phủ mọi cách: bấm tay, Lộ trình mới, sang lớp khác, hẹn do máy chạy, đổi trạng thái ở hồ sơ, Bước tiếp. |

**Giữ như cũ:** kỳ đang nợ lúc đổi lớp vẫn hạn cũ · Case ở lại GV cũ tới kỳ cuối không đụng · PA 1 buổi, PA quy chế, Bổ trợ miễn phí · số kỳ của các hạn đã qua ở sổ nghĩa vụ.

**Hoàn tác:** hạn, mốc, hạn Mini Test về đúng giá trị trước; ô nào người khác đã đổi sau thì giữ giá trị của họ. Quyết định bị bỏ thì lại chờ đúng tuần cũ, tin đã gửi gỡ. Trong 15 phút dùng bản chụp 37a (mọi bảng như trước); quá 15 phút, máy chạy hẹn, hoặc dữ liệu đã đổi thì đi đường Hoàn tác thường, vẫn trả quyết định.

## [XM] cho PTA
1. **Case GV cũ giữ rồi GV mới nhận:** 4 tuần đếm từ tuần NHẬN, không từ ngày vào lớp (GV mới có đủ một kỳ).
2. **Đổi GV mà không đổi lớp:** lúc GV mới nhận Case thì lưới cũng đếm lại, vì đi chung một hàm.
3. **PA quy chế** giữ lưới của nó, nên quay lại học thì kỳ sau hạn kế có thể ngắn hơn 4 tuần (đặc tả ghi giữ theo mốc quy chế).
4. **Hoàn tác Kết thúc học** chỉ dời hạn, chưa đếm lại lưới, chưa tính lại hạn Thêm PA: đó là gỡ một lần bấm, không phải quay lại học. ("Học tiếp" sau thi cho HV đang ở Lưu trữ là quay lại học thật nên có tính lại đủ.)
5. **Bước tiếp › Lộ trình mới** cho HV đang học cũng bỏ quyết định Bảo lưu / Dừng học đã tới tuần mà chưa thi hành được (hiếm).
6. **Dữ liệu thật cần đếm trước khi lên web:** mốc 35a rơi đúng thứ Hai sẽ bị hiểu là "tính lại lưới". Mốc 35a là một hạn (thứ Ba hoặc thứ Năm) nên mong là 0. Câu đếm: `SELECT COUNT(*) FROM case_interventions WHERE strftime('%w', ky_4_tuan_tu) = '1';`
7. **Chưa thử trên bản chép thật (K22):** máy cloud không có `mig.sqlite`. PTA thử khi rà, như đặc tả đã ghi.
8. Hộp Quay lại học không báo trước là quyết định Bảo lưu sẽ bị bỏ (phiếu này không đổi màn). Có cần một dòng ở hộp đó không?

## Tốc độ + compute
Dữ liệu mẫu, `main` → nhánh, câu SQL: quay lại học sang lớp khác 373 → 376 (HV thường), 452 → 455 (HV nhiều Case nhất); Hoàn tác 87 → 87. Chuyển lớp thêm 1 câu đọc, 1 câu ghi (trần M13-6 281 → 283). Đều là câu cố định: `datLaiHanCase` trước ghi từng Case, từng PA, nay theo lô; 3 Case hay 11 Case cùng số câu (39b3-11). `/my-work`, chuông, Tổng quan không đổi. Không có đường API mới.

## Phép kiểm
Mới: `prDot39b3.tests.ts` (21 ca), đỏ trước rồi xanh; ca "không đổi" xanh sẵn. Sửa mong đợi theo luật mới: `prDot35Pa` 35a-29 (kỳ sau khi nhận Case), `prDot45` 45-3 (trước: quyết định thi hành ngay lúc quay lại; nay bị bỏ). Nâng trần số câu: `prOv13m` M13-6, `prDot37a` 37a-11, `TRAN_QUAY_LAI.ngay`, `chotCaLopNgay` 278 → 279, `chuyenCaLopSangFT` 329 → 330 (mỗi chỗ một câu cho cả lô).

## Check
`npm run check` đầy đủ trên `3790fec` (đã gộp main `d187604`): EXIT 0, `CHECK ĐẠT` (404 s), `TẤT CẢ 9847 KIỂM TRA ĐỀU ĐẠT`, 674 tệp trên 674, `TỐC ĐỘ: 97 KIỂM TRA ĐỀU ĐẠT`, mọi bước `kiem-*` và `tsc web` đạt. Bước `sqld` bỏ qua vì máy cloud không có `sqld`: các ca Hrana chưa chạy. Lượt check trước đó đỏ ba ca vì vượt trần đúng một câu / một lượt mạng, đã sửa.

## Để bấm thử cuối
- Head: HV có PA đang chạy, Chuyển lớp ngay sang lớp mà GV đó cũng dạy. Hạn Kết quả PA = thứ Năm sau đủ 4 tuần; Hoàn tác thì về hạn cũ.
- Head: HV Tạm dừng vài tuần có Case đã có PA và Case chưa có PA, bấm Quay lại học. Xem hạn Kết quả PA, hạn Thêm PA ở Công việc của GV; Hoàn tác.
- Head: ra quyết định Bảo lưu từ tuần này, Tạm dừng HV, rồi Quay lại học lớp cũ. HV vẫn đang học, hôm sau vẫn đang học, Chuyển lớp không còn quyết định chờ. Hoàn tác thì quyết định trở lại.
- Người ra quyết định (người khác bấm Quay lại): chuông "Đã huỷ quyết định chuyển lớp · HV", dòng dưới "HV đã quay lại học".
- Hẹn quay lại tuần sau cho HV có quyết định Bảo lưu: tới tuần HV đang học.
