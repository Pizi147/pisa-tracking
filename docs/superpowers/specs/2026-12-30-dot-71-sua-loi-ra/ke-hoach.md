# Đợt 71 · Sửa lỗi của lượt rà toàn web (Đợt 68)

Nguồn: rà Đợt 68 (N567), 176 lỗi của mười khu, kiểm lại độc lập trong mã còn 173. Bỏ 5 lỗi chờ chủ SP, 2 lỗi Đợt 69 giữ, còn 163 lỗi, 18 nhóm. Chi tiết từng lỗi (thấy gì, lặp lại thế nào, gốc, cách sửa) ở thư mục ghi chú chung của phiên PTA, `ra-68/K*/loi.json` và `ra-68/GOM/kiem-lai.json`; không đưa vào kho vì có thể dính dữ liệu thật.

**Phạm vi:** chỉ sửa chỗ sai rõ ràng hoặc trái luật đã chốt. Đổi luật, đổi quyền, đổi bố cục thì không làm ở đây: nằm trong bảng đề xuất gửi chủ SP. Lỗi của khu K10, L1, L2, U1 thêm vào sau, theo cùng cách chia nhóm.

## Chia phiên

| Phần | Nhóm | Khi nào | Model · effort |
|---|---|---|---|
| 71a | 1, 5 | làm ngay | Opus · high (B: Sonnet · high) |
| 71b | 6, rồi 10 | làm ngay | Opus · high (B: Sonnet · high) |
| 71c | 14, phần web của 15 và 16 | sau 71a, 71b | Opus · medium (B: Sonnet · high) |
| 71d | 7 | sau 71a, 71b (`intake.ts` chờ Đợt 70) | Opus · medium (B: Sonnet · high) |
| 71e | 2, 8 | khi Đợt 67 vào main | Opus · high (B: Sonnet · high) |
| 71f | 4 | khi Đợt 67, 70 vào main | Opus · high (B: Sonnet · high) |
| 71g | 3, 13 | khi Đợt 67, 70 vào main và nhóm 1 xong | Opus · high (B: Sonnet · high) |
| 71h | 9, 11, 12 | khi Đợt 67, 69 vào main | Opus · high (B: Sonnet · high) |
| 71i | 17, 18 | cuối cùng | Sonnet · medium |

Các phần gom thành hai lần vào main: 71a đến 71d một lần, phần còn lại một lần. Mỗi lần một nhánh gộp, một check đầy đủ, một PR.

## Thêm từ lượt rà mã Đợt 67 (đều P3)
- **71e:** `normal/regular.ts` 691 (`ganLuotLop`): bài đã có điểm tự về lớp mới mà HV đã giữ lượt gần nhất thì lấy đúng lượt đó, bài chưa thi dời lượt sau; nay thành lượt riêng một HV, lớp Tự xếp nhảy từ Checkpoint 1 sang 3 (ca 67a-14 lớp `khac` phải đổi theo). · 852: lớp Tự xếp chỉ có bài HV mang sang thì vẫn là chưa có lượt nào, chờ Head xếp lượt đầu.
- **71h:** `classes/lienPhongBan.ts` 121, 130, 569: bỏ qua dòng `mau='x'` khi việc Nhận thông tin không còn mở, để BPXL có tin khi HV đổi về lại lớp cũ "Ngay". · `classes/tinLuotChuyen.ts` 28 đến 36, 104: tin gộp có cả `cl-ngay` và `cl-nt` thì bấm mở việc Nhận thông tin. · `yThuc/baoPhTvv.ts` `suaTinBaoPh`: TVV đã đọc tin rồi Head đổi tuần thì có tin "Cập nhật" (N543 ③).
- Giữ nguyên: GVCN giữ việc Nhận thông tin đã dừng vẫn đọc được tiến trình của lần chuyển đó.

## Luật chung cho người sửa
- Phép kiểm đỏ trước, sửa ở gốc dùng chung, không sửa từng nơi gọi. Lần lại mã trước khi sửa: lỗi không đúng thì ghi vì sao và bỏ qua.
- Giữ mọi thao tác cũ. Chữ mới theo K6, có bản tiếng Anh ở tệp dịch riêng của phần.
- Trang cũ còn mở (không gửi giá trị cũ) vẫn lưu được như nay.
- Mỗi phần một tệp phép kiểm `server/src/tests/prDot71x.tests.ts` và một bàn giao `ban-giao-71x.md` cạnh tệp này: đã sửa gì, lỗi nào bác, màn nào cần mở, "Để bấm thử cuối".
- Không ghi tên HV vào kho.

## Tốc độ + compute
Không thêm request khi mở màn. So giá trị cũ dùng dòng vừa đọc trong giao dịch, không thêm câu SQL ở đường nhập điểm. Nhóm 4 đụng `/my-work`: ghi số câu và thời gian trước, sau; giữ trần ở `tocDoDuong.ts`.

## Bảng câu hỏi logic (K19)
Mỗi phần tự điền theo `docs/pta/cau-hoi-logic.md`. Tối thiểu: hai người cùng sửa (nhóm 1, 2, 3) · lưu lỗi giữa chừng (nhóm 1, 2, 5) · ai thấy thêm hoặc bớt việc (nhóm 4) · Hoàn tác trả đủ (nhóm 1, 5, 7) · trang cũ chưa tải lại (nhóm 1, 2).

## Hai gốc lặp lại nhiều nhất

**Hai người cùng sửa, người sau đè** (nhóm 1, 2, 3). Web đã có ba bản khối "Giữ của tôi · Dùng bản mới": Tiến độ trên lớp (`LuoiTienDo.tsx`), Case (`XungDotCase` ở `TaiCho.tsx`), Kết quả PA (`CapNhatTuan.tsx`). Nhóm 1 rút thành một, nhóm 2 và 3 dùng lại; hai bản của Case để yên.

| Nơi | Máy chủ | Web |
|---|---|---|
| Ô Mô tả, Kết quả mọi việc (K3-L04) | đã trả 409 | thêm khối chọn, rời ô không tự gửi lại |
| Báo cáo PH (K5-L02) | đã trả 409 | thêm khối chọn, Tải lại không xoá form |
| Câu hỏi Tình hình học tập (K9-L07) | có sẵn phép so, đường API chưa chuyển | gửi chữ đang thấy |
| Lịch thi: ngày, Ghi chú, Nơi thi (K4-L01) | **phải nhận thêm giá trị cũ** | gửi kèm, cả lúc Hoàn tác |
| Nhận xét lớp thường, nhận xét MT (K8-L01) | **phải nhận thêm chữ cũ**, thêm hàm so chữ | gửi kèm |
| Nút Vắng lớp thường (K8-L02), S Ex (K8-L05) | **phải nhận thêm điểm cũ**, dùng lại `kiemChamTrung` | gửi `diemLucMo` |

**Đóng khung mất chữ, không hỏi** (nhóm 6, 10, 16). Gốc: khung lồng trong khung không báo lên khung ngoài. Sửa một chỗ ở `KhungPanel.tsx`, các form còn lại chỉ khai đúng "đã sửa".

## Bảng nhóm

| # | Nhóm | Lỗi | Mức | Cỡ | Chờ đợt |
|---|---|---|---|---|---|
| 1 | Lịch thi: người sau đè người trước, và khối "Giữ của tôi · Dùng bản mới" dùng chung | 3 | 1 P1 · 1 P2 · 1 P3 | vừa | Không chờ |
| 2 | Điểm, nhận xét, câu hỏi: người sau đè người trước (máy chủ nhận thêm giá trị cũ) | 11 | 5 P1 · 2 P2 · 4 P3 | lớn | 67a, 67b |
| 3 | Mô tả, Kết quả, Báo cáo PH: hiện cả hai bản khi có người vừa sửa | 6 | 2 P1 · 1 P2 · 3 P3 | vừa | 70, sau nhóm 1 |
| 4 | Công việc: việc bị giấu, số không khớp | 9 | 4 P1 · 4 P2 · 1 P3 | lớn | 67a, 70 |
| 5 | Xét kỳ vọng và Xếp lịch MT: báo xong khi chưa làm | 4 | 2 P1 · 2 P2 | vừa | Không chờ |
| 6 | Đóng khung mất chữ, không hỏi | 8 | 1 P1 · 5 P2 · 2 P3 | vừa | Không chờ |
| 7 | Danh sách học sinh, Phân công GV, Lưu trữ | 9 | 2 P1 · 4 P2 · 3 P3 | vừa | Không chờ; riêng `intake.ts` chờ 70 |
| 8 | Trang Test: máy chạy nặng, Admin không thấy bài thiếu | 6 | 2 P1 · 1 P2 · 3 P3 | vừa | 67a |
| 9 | Hồ sơ HV: tuần lộ trình, lịch thi, khối Công việc | 14 | 1 P1 · 6 P2 · 7 P3 | lớn | 67b, 69, sau nhóm 1 |
| 10 | Panel Case: chữ, bước, hai PA giống nhau | 13 | 8 P2 · 5 P3 | vừa | Không chờ (sau nhóm 6 thì tốt hơn) |
| 11 | Ý thức và Trao đổi với PH | 8 | 4 P2 · 4 P3 | vừa | 67b, 69 |
| 12 | Trang lớp | 13 | 6 P2 · 7 P3 | vừa | 67a, 67b, 69 |
| 13 | Việc đã xong giữ nguyên khung | 11 | 5 P2 · 6 P3 | lớn | 67a, 67b, 70 |
| 14 | Trang Công việc | 8 | 6 P2 · 2 P3 | vừa | Không chờ |
| 15 | Duyệt và Yêu cầu của tôi | 10 | 3 P2 · 7 P3 | vừa | Không chờ; riêng `loaiYeuCau.ts` chờ 69 |
| 16 | Tổng quan, đầu trang, chuông, Hồ sơ cá nhân | 18 | 5 P2 · 13 P3 | vừa | Không chờ; riêng `cauTin.ts` chờ 67b, `gvTre.ts` chờ 67a |
| 17 | Cột, chữ cụt, nút tròn che nút (chỉ hình) | 8 | 3 P2 · 5 P3 | vừa | 70 |
| 18 | Bản tiếng Anh | 4 | 1 P2 · 3 P3 | nhỏ | Làm sau cùng |

**Làm được ngay, không vướng đợt nào:** 1, 5, 6, 10, 14; phần lớn của 7, 15, 16. Bắt đầu bằng 1 và 5 (nặng nhất, tệp trống). Nhóm 18 làm cuối.

Mỗi nhóm một tệp phép kiểm và một tệp dịch riêng (`prDot7x….tests.ts`, `shared/i18n/en/dot7x….ts`); dòng khai trong `server/src/tests/run.ts` và `shared/i18n/en.ts` là chỗ chung duy nhất, người gộp nối.

**Đợt 69 giữ:** K9-L01 (P0), K9-L02 (P1, kèm thẻ duyệt của Head). Nhánh Đợt 69 lúc 18:42 ngày 30/12 (`d796880ad`) **chưa có** phần sửa: `KhaiBacPanel.tsx` vẫn chọn sẵn và gửi `d.khai.bac`. Cần nhắc trước khi gộp.

## 1. Lịch thi: người sau đè người trước, và khối "Giữ của tôi · Dùng bản mới" dùng chung

**1 P1 · 1 P2 · 1 P3** · cỡ vừa · chờ đợt: không

- K4-L01 (P1) Danh sách học sinh › Lịch thi (ô Ghi chú, ô Nơi thi)
- K4-L03 (P2) Danh sách học sinh › Lịch thi, khi lưu lỗi
- K4-L21 (P3) Danh sách học sinh › Lịch thi, dấu đã lưu

**Tệp:** `server/src/classes/lichThi.ts` · `web/src/modules/students/GocLichThi.tsx` · `web/src/modules/students/HangLichThi.tsx` · `web/src/modules/classes/LuoiTienDo.tsx` · `web/src/ui/HaiBan.tsx` (mới)

**Cách sửa:** Rút khối chọn hai bản của `LuoiTienDo.tsx` (`OHoc`) ra `HaiBan.tsx`, chỉ vẽ: chữ người kia, tên, hai nút. `luuLichThi` nhận thêm `cu` (tuỳ chọn, để nơi gọi khác không gãy), so ngày thi, Ghi chú, Nơi thi; lệch thì trả 409 kèm giá trị mới. Hoàn tác gửi `cu` là giá trị vừa lưu. Lưu lỗi thì ô mở lại bằng chữ đang chờ.

**Phép kiểm đỏ:** A và B cùng đọc, A lưu "A", B lưu "B" kèm `cu` cũ: phải ra 409 và dữ liệu còn "A". Hoàn tác của A sau khi B đã lưu: 409. Lặp cho ngày thi.

**Rủi ro:** Người vừa sửa chính ô của mình hai lần liền không được bị hỏi. Hộp sửa lịch ở Hồ sơ HV gọi cùng đường, không gửi `cu` thì vẫn lưu như nay.

## 2. Điểm, nhận xét, câu hỏi: người sau đè người trước (máy chủ nhận thêm giá trị cũ)

**5 P1 · 2 P2 · 4 P3** · cỡ lớn · chờ đợt: 67a, 67b

- K8-L01 (P1) Nhập điểm › Nhận xét (lớp thường, MT)
- K8-L02 (P1) Lịch Test tuần, lưới lớp thường › nút Vắng
- K8-L03 (P1) Lịch Test tuần, lưới lớp thường, khi lưu lỗi
- K8-L05 (P1) Hộp S Ex (Kế hoạch Test, lưới Lịch Test)
- K9-L07 (P1) Tình hình học tập, sửa câu hỏi
- K8-L08 (P2) Hộp S Ex › Ngày
- K8-L10 (P2) Lịch Test tuần, bật Còn trống
- K8-L11 (P3) Hộp nhập W, S: câu hỏi chấm trùng
- K8-L12 (P3) Lưới lớp thường › Hoàn tác tại ô
- K8-L14 (P3) Lịch Test tuần, sau khi ghi vắng
- K8-L19 (P3) Hộp nhập điểm, chữ

**Tệp:** `server/src/normal/regular.ts` · `server/src/fasttrack/attempts.ts` · `server/src/cham/sExpert.ts` · `server/src/routes/index.ts` · `web/src/modules/cham/LuoiThuong.tsx` · `web/src/modules/cham/LuoiFT.tsx` · `web/src/modules/test/keHoach/HopSEx.tsx` · `web/src/modules/fasttrack/HopNhapDiemHop.tsx` · `web/src/modules/yThuc/TinhHinh.tsx`

**Cách sửa:** Điểm: dùng lại `kiemChamTrung` cho nút Vắng và S Ex (gửi `diemLucMo`). Nhận xét lớp thường và MT: thêm một hàm so chữ cạnh `kiemChamTrung`, gọi trước nhánh "chỉ nhận xét", trả cùng kiểu hỏi. Tình hình học tập: đường API chuyển `noiDungCu`, web gửi chữ đang thấy (phép so đã có). Lưới: lưu nhận xét xong chỉ xoá lỗi của nhận xét. Lọc Còn trống giữ hàng vừa lưu tới khi đổi lọc.

**Phép kiểm đỏ:** Mỗi đường một ca hai người: nhận xét lớp thường, nhận xét MT, Vắng khi ô vừa có điểm, S Ex, câu hỏi. Thêm một ca web: điểm lưu lỗi rồi lưu nhận xét được, dấu "chưa lưu" phải còn.

**Rủi ro:** Nhập điểm là đường nóng: không thêm câu SQL. Bản web cũ còn mở không gửi giá trị cũ thì phải lưu như nay. Đo lại trần ở `tocDoDuong.ts`.

## 3. Mô tả, Kết quả, Báo cáo PH: hiện cả hai bản khi có người vừa sửa

**2 P1 · 1 P2 · 3 P3** · cỡ vừa · chờ đợt: 70, sau nhóm 1

- K3-L04 (P1) Ô Mô tả, Kết quả ở mọi panel việc
- K5-L02 (P1) Báo cáo tháng / tuần · hai người cùng viết
- K9-L14 (P2) Báo cáo PH, lưu hỏng lúc chuyển HV
- K3-L13 (P3) Panel việc bị dừng
- K3-L16 (P3) Ô Hạn sau khi Mở lại
- K3-L17 (P3) Số đếm ở chân panel

**Tệp:** `web/src/modules/congViec/KhoiGiaoViec.tsx` · `web/src/modules/classes/VietBc.tsx` · `web/src/modules/classes/TabBaoCaoPh.tsx` · `web/src/modules/worklist/MgmtTasksPage.tsx` · `web/src/modules/congViec/PanelChamSpeaking.tsx`

**Cách sửa:** Chỉ sửa web, máy chủ đã trả 409. Dùng `HaiBan.tsx` của nhóm 1. Ô Mô tả: đang có xung đột thì rời ô không lưu, phải chọn. Báo cáo PH: "Tải lại" không xoá form nữa mà hiện hai bản. Dòng HV lưu lỗi ghi "Chưa lưu" đỏ, có Thử lại.

**Phép kiểm đỏ:** Ca giao diện: sau 409, rời ô không được gửi lần nữa. Báo cáo: sau 409, chữ đang gõ còn nguyên trong form. Phần logic tách thành hàm thuần để kiểm bằng máy.

**Rủi ro:** `KhoiGiaoViec.tsx` dùng ở mọi loại việc; Đợt 70 đang sửa lớn tệp này.

## 4. Công việc: việc bị giấu, số không khớp

**4 P1 · 4 P2 · 1 P3** · cỡ lớn · chờ đợt: 67a, 70

- K2-L01 (P1) Công việc
- K2-L02 (P1) Công việc › Tất cả
- K2-L03 (P1) Công việc › Chọn người
- K2-L12 (P1) Công việc
- K2-L09 (P2) Công việc › số đếm
- K4-L12 (P2) Hồ sơ giáo viên › Việc quá hạn
- K5-L06 (P2) Đầu trang lớp và cột Công việc
- K5-L07 (P2) Cột Công việc của lớp
- K4-L17 (P3) Hồ sơ giáo viên › panel Việc quá hạn

**Tệp:** `server/src/worklist/mywork.ts` · `server/src/worklist/giaoViec.ts` · `shared/domain/tongQuan.ts` · `shared/domain/tenViecDu.ts` · `server/src/giaoVien/hoSo.ts` · `server/src/classes/viecTheoEm.ts` · `web/src/modules/classes/CotViecLop.tsx`

**Cách sửa:** Người kiêm Admin: bù vai TVV đúng như đang bù vai GV. "Tất cả": lấy thêm việc con mà việc chính đã xong, đã dừng hoặc tự giao. Xét kỳ vọng mang người giữ. `locCaseMo`: thêm vế `sc.owner_user_id = người xem`. Số ở ô và ở khung cùng đi qua `donViDem`. Dòng Kết quả PA thêm vài chữ mô tả khi trùng loại.

**Phép kiểm đỏ:** Bốn ca: TVV kiêm Admin thấy đủ việc TVV; việc con của việc chính đã xong có ở "Tất cả"; GV đã thôi dạy lớp vẫn thấy Mô tả Case, Xác nhận PA, Thêm PA của Case mình giữ; số ở hộp Chọn người bằng số mở ra, chạy cho mọi người của dữ liệu mẫu.

**Rủi ro:** Đường gọi nhiều nhất của web: ghi số câu trước và sau, giữ trần. Thêm việc vào "Tất cả" thì thư nhắc và số trên menu cũng đổi, soi cả hai.

## 5. Xét kỳ vọng và Xếp lịch MT: báo xong khi chưa làm

**2 P1 · 2 P2** · cỡ vừa · chờ đợt: không

- K3-L01 (P1) Panel Xét kỳ vọng sau lên FT
- K3-L02 (P1) Panel Xếp lịch MT (việc "Xếp lịch MT1 · HV")
- K3-L03 (P2) Panel Xét kỳ vọng · nút Lưu
- K3-L11 (P2) Panel MT sau ngày thi

**Tệp:** `web/src/modules/congViec/PanelXetKyVong.tsx` · `server/src/normal/kyVong.ts` · `server/src/classes/schedule.ts` · `web/src/modules/students/StudentPlanPanel.tsx`

**Cách sửa:** Xét kỳ vọng: đọc mọi lớp trong `lopNguon`, chia nhóm theo lớp cũ, lưu lần lượt từng lớp bằng đường đang có. Đọc thêm kỹ năng đang có Case để nút ghi đúng số. Áp lịch: tách "bỏ vì tuần thi" khỏi "đã có lịch", đánh dấu ngay ở bảng đề xuất để nút không đếm. Đã qua ngày thi: nút chính là Xoá MT, có Hoàn tác.

**Phép kiểm đỏ:** Việc gom hai lớp cũ phải trả đủ HV và xong hẳn sau khi lưu. HV thi 24/01 có đề xuất rơi vào tuần thi: kết quả phải là "0 tạo, 2 bỏ vì ngày thi".

**Rủi ro:** Lưu hai lớp là hai lần ghi, lớp sau lỗi phải nói rõ lớp nào chưa lưu. `apLichMacDinhLo` có ba nơi gọi khác, chỉ thêm trường trả về.

## 6. Đóng khung mất chữ, không hỏi

**1 P1 · 5 P2 · 2 P3** · cỡ vừa · chờ đợt: không

- K7-L01 (P1) Panel Case · Thêm PA
- K7-L03 (P2) Hồ sơ HV · Đề xuất sửa thông tin
- K8-L07 (P2) Kế hoạch Test › + Ghi chú lớp
- K8-L09 (P2) Kế hoạch Test › Xếp lịch Test… (lớp thường)
- K4-L09 (P2) + Lớp › Nhiều lớp
- K4-L10 (P2) + Thêm học viên, dán lần hai
- K4-L20 (P3) + Thêm học viên, dòng sẵn sàng
- K8-L15 (P3) Panel Xếp lịch Test (lớp thường)

**Tệp:** `web/src/ui/KhungPanel.tsx` · `web/src/modules/duyet/DeXuatSuaPanel.tsx` · `web/src/modules/test/keHoach/GhiChuLichThi.tsx` · `web/src/modules/test/keHoach/NganXepHangLoat.tsx` · `web/src/modules/classes/ClassCreatePanel.tsx` · `web/src/modules/students/IntakePanel.tsx`

**Cách sửa:** Sửa gốc ở `KhungPanel`: khung lồng tự gọi `useBaoDangSua(daSua)` để khung ngoài biết, chữa K7-L01 và mọi form lồng khác. Các chỗ còn lại chỉ khai "đã sửa" cho đúng. Ghi chú lớp: lưu khi rời ô như ô khác. Dán HV lần hai: nối thêm xuống dưới. Hai lỗi cùng kiểu nhưng khác tệp nằm ở nhóm 10 (K7-L02, K7-L04), một ở nhóm 16 (K1-L13), dùng đúng hàm này.

**Phép kiểm đỏ:** Phép kiểm máy cho hàm tính "còn chữ" khi khung lồng khung. Phần hỏi: mở từng form, gõ một chữ, bấm ✕ một lần.

**Rủi ro:** Khung ngoài và khung trong cùng hỏi hai lần: soi `boChuRoi`, `tuHoi`, form đã tự báo (`CapNhatTuan`). `KhungPanel` là khung của mọi panel, chụp ảnh ba loại panel trước khi gộp.

## 7. Danh sách học sinh, Phân công GV, Lưu trữ

**2 P1 · 4 P2 · 3 P3** · cỡ vừa · chờ đợt: không; riêng `intake.ts` chờ 70

- K4-L07 (P1) Phân công GV › Chờ đổi, hai lịch khác tuần
- K4-L02 (P1) Danh sách học sinh › Xuất Excel, lựa chọn "Cả chi nhánh"
- K4-L04 (P2) Danh sách học sinh, ô Tìm
- K4-L05 (P2) Danh sách học sinh, tìm lớp chưa có HV
- K4-L06 (P2) Thêm học viên › việc "HV mới" giao cho GVCN
- K4-L08 (P2) Lưu trữ › Học viên › Quay lại học nhiều HV
- K4-L13 (P3) Danh sách học sinh, hàng Tất cả · Fast Track · Lớp thường
- K4-L16 (P3) Hồ sơ giáo viên, chọn tuần ngược
- K4-L18 (P3) Lưu trữ › Đã xoá

**Tệp:** `web/src/modules/students/StudentsPage.tsx` · `web/src/modules/students/NganXuatDs.tsx` · `web/src/modules/students/LuuTruPage.tsx` · `web/src/modules/students/GocPhanCongGv.tsx` · `web/src/modules/classes/HopLuuPhanCong.tsx` · `server/src/classes/intake.ts` · `web/src/modules/platform/DaXoaAdmin.tsx` · `web/src/modules/giaoVien/HoSoGiaoVienPage.tsx`

**Cách sửa:** Chờ đổi: nhóm lịch theo tuần, mỗi tuần một dòng, Đổi ngày và Huỷ chỉ gửi mã của tuần đó. Xuất "Cả chi nhánh": đọc lại danh sách không kèm ô tìm và TVV lúc bấm. Ô tìm: chép `qDaGui` của `LuuTruPage`. Chọn nhiều: giữ tên cùng lúc với tích.

**Phép kiểm đỏ:** Hai lịch đổi GV khác tuần, đổi ngày một lịch: lịch kia phải đứng yên. Nhập HV với tháng thi 12/2027: mô tả việc phải có "12/2027".

**Rủi ro:** Lời đọc lại danh sách cả chi nhánh nặng hơn nay, chỉ chạy khi mở hộp Xuất. Riêng `intake.ts` (một dòng) chờ Đợt 70, phần còn lại làm được ngay.

## 8. Trang Test: máy chạy nặng, Admin không thấy bài thiếu

**2 P1 · 1 P2 · 3 P3** · cỡ vừa · chờ đợt: 67a

- K8-L04 (P1) Lịch Test tuần, vào từ menu rồi nhập điểm
- K8-L06 (P1) Lịch Test tuần, Admin kiêm TVV
- K8-L17 (P2) Dời hạn chấm (một môn, cả đợt) · Xếp cả lớp theo đề xuất
- K8-L13 (P3) Kế hoạch Test và panel Xếp lịch Test
- K8-L16 (P3) Kế hoạch Test, màn 1280
- K8-L18 (P3) Chọn GV chấm ở đầu cột

**Tệp:** `web/src/modules/test/LichTestTab.tsx` · `web/src/modules/fasttrack/ScoreEntry.tsx` · `server/src/cham/canCham.ts` · `web/src/modules/fasttrack/HopThaoTacMt.tsx` · `web/src/modules/test/keHoach/LopKeHoach.tsx` · `web/src/modules/test/keHoach/LuoiKeHoach.tsx` · `web/src/modules/cham/GvCham.tsx`

**Cách sửa:** Đổi địa chỉ chỉ chạy khi tuần thật sự đổi, và đổi tuần trong cùng trang không bị tính là rời trang. Admin vào nhóm không tự lọc theo TVV. Dời hạn chấm: Hoàn tác gửi lại hạn cũ. Xếp cả lớp loại thường cần máy chủ trả mã hoàn tác ở `regular.ts` (nhóm 2), làm sau nhóm 2.

**Phép kiểm đỏ:** Admin kiêm TVV đọc Lịch Test không kèm tham số: số bài bằng Admin thường. Phần chạy lặp: đếm số lần đổi địa chỉ khi đang gõ, phải là 0.

**Rủi ro:** Rời trang khi còn chữ vẫn phải hỏi. TVV thường vẫn mặc định HV của mình.

## 9. Hồ sơ HV: tuần lộ trình, lịch thi, khối Công việc

**1 P1 · 6 P2 · 7 P3** · cỡ lớn · chờ đợt: 67b, 69, sau nhóm 1

- K6-L02 (P1) Hồ sơ HV, thẻ đầu, khoảng tuần của lộ trình
- K6-L01 (P2) Hồ sơ HV, thẻ đầu, chip SOS
- K6-L03 (P2) Hồ sơ HV, Đường tới Target, tuần có ngày thi
- K6-L04 (P2) Hồ sơ HV, biểu đồ điểm, HV mới vào Fast Track
- K6-L05 (P2) Hồ sơ HV, khối Công việc
- K6-L06 (P2) Hồ sơ HV, hộp sửa lịch thi tại chỗ
- K6-L07 (P2) Hồ sơ HV lớp thường và khi đổi lộ trình
- K6-L09 (P3) Hồ sơ HV, lộ trình lớp thường cũ
- K6-L10 (P3) Hồ sơ HV, thẻ đầu và khung Tổng kết
- K6-L11 (P3) Khung Thi thật
- K6-L12 (P3) Hồ sơ HV, khối Công việc khi vừa chuyển lớp
- K6-L13 (P3) Hồ sơ HV, tab Hành trình
- K6-L14 (P3) Hồ sơ HV, khối Case
- K5-L16 (P3) Hồ sơ HV của lớp cũ

**Tệp:** `web/src/modules/students/StudentDetailPage.tsx` · `web/src/modules/students/hoSo/BaNhom.tsx` · `web/src/modules/students/hoSo/duLieuKn.ts` · `web/src/modules/students/hoSo/DuongToiTarget.tsx` · `web/src/modules/students/hoSo/HanhTrinhHv.tsx` · `web/src/modules/students/hoSo/KhungThiThat.tsx` · `web/src/modules/students/hoSo/DiemKyNang.tsx` · `web/src/modules/students/hoSo/CanChuY.tsx` · `web/src/modules/students/CotCaseHv.tsx` · `server/src/loTrinh/tongKet.ts` · `server/src/fasttrack/cycles.ts` · `server/src/students/profile.ts` · `server/src/students/suKien.ts` · `server/src/students/baiTrenLop.ts`

**Cách sửa:** Một hàm chung "tuần đầu của lộ trình" (Tuần bắt đầu LT, không có mới lấy ngày mở) cho mọi chỗ ghi khoảng tuần. Máy chủ gửi thêm ngày thi đã chốt để so theo ngày. Chip SOS không có tuyến thì mở Case của lượt. Giữ trang cũ trong lúc tải khi cùng HV. Sửa lịch thi tại chỗ có "Đã lưu · Hoàn tác", dùng `cu` của nhóm 1.

**Phép kiểm đỏ:** Đổi Tuần bắt đầu LT rồi đọc hồ sơ, Tổng kết, Hành trình: ba chỗ cùng tuần. Hôm nay thứ Tư, thi thứ Bảy: còn là lịch sắp tới.

**Rủi ro:** Chỉ đổi chữ hiện, không đổi cách cắt dữ liệu theo lộ trình. K6-L11 đổi chỗ nút: xem lại khung đã duyệt trước khi đổi.

## 10. Panel Case: chữ, bước, hai PA giống nhau

**8 P2 · 5 P3** · cỡ vừa · chờ đợt: không (sau nhóm 6 thì tốt hơn)

- K7-L02 (P2) Panel Case · Đề xuất lại (đổi PA bị từ chối)
- K7-L04 (P2) Panel Case · Sửa tên Case
- K7-L05 (P2) Panel Case · Nguyên nhân
- K7-L06 (P2) Panel Case · Mô tả Case, Nội dung PA (mạng chậm)
- K7-L10 (P2) Kết quả PA · Xếp bù tuần sau
- K7-L11 (P2) Panel Case · Phương án và Kết quả
- K7-L12 (P2) Công việc · Kết quả PA của "2 HV", "3 HV"
- K7-L13 (P2) Panel Case · bước Phương án đã xong
- K7-L15 (P3) Panel Case · Nguyên nhân Khác
- K7-L17 (P3) Kết quả PA
- K7-L18 (P3) Chốt Case
- K7-L22 (P3) Panel Case · sau khi xoá
- K7-L25 (P3) Công việc · Kết quả PA của một HV có hai PA tới hạn

**Tệp:** `web/src/modules/cases/CasePanel.tsx` · `web/src/modules/cases/TaiCho.tsx` · `web/src/modules/cases/CapNhatTuan.tsx` · `web/src/modules/cases/ThaoTacCase.tsx` · `web/src/modules/students/NganCase.tsx` · `web/src/modules/congViec/CaseLo.tsx`

**Cách sửa:** Hai form thiếu: gọi `useBaoDangSua`. Nguyên nhân "Khác": đủ chữ Ghi rõ thì lưu ngay. Tự lưu: lưu xong mà chữ đã khác thì gửi tiếp. Dòng PA trùng loại thêm vài chữ đầu của nội dung, dùng lại cách của Lịch sử Case (N421 a). Bước Phương án đã ✓ thu một dòng theo bản vẽ `thiet-ke/v77/case-mot-tuyen.html`.

**Phép kiểm đỏ:** Tự lưu: gõ thêm lúc lần trước chưa về, chữ cuối phải tới máy chủ mà không cần rời ô. Case hai PA cùng loại: hai dòng khác chữ.

**Rủi ro:** Thu bước Phương án thì PA chờ xác nhận và xin Head vẫn phải thấy. Việc mở thẳng tới một PA phải tự bung.

## 11. Ý thức và Trao đổi với PH

**4 P2 · 4 P3** · cỡ vừa · chờ đợt: 67b, 69

- K9-L05 (P2) Trao đổi với PH, phần Tình hình học tập
- K9-L09 (P2) Hồ sơ HV › Ý thức, khôi phục lần xử lý đã thu hồi
- K9-L10 (P2) Tuyến SOS, dòng Chọn bước SOS
- K9-L15 (P2) Panel Xử lý › Ngoài thang
- K9-L11 (P3) Panel Xử lý, ô Mô tả cho TVV
- K9-L17 (P3) Panel + Vi phạm, danh sách HV
- K9-L18 (P3) Panel ngay sau khi Lưu xử lý
- K9-L19 (P3) Rút đề xuất, Rút sửa bậc, Khôi phục vi phạm đã xoá

**Tệp:** `server/src/yThuc/baoPhTvv.ts` · `server/src/yThuc/xuLy.ts` · `server/src/yThuc/tuyen.ts` · `web/src/modules/yThuc/XacNhanXuLyPanel.tsx` · `web/src/modules/yThuc/XuLyDaXong.tsx` · `web/src/modules/yThuc/GopViPham.tsx` · `web/src/modules/yThuc/RecordViolationPanel.tsx` · `web/src/modules/yThuc/KhaiBacPanel.tsx` · `web/src/modules/yThuc/StudentYThucSection.tsx`

**Cách sửa:** Khôi phục việc báo PH: xem tin gốc đã rút chưa, rút rồi thì từ chối và nói rõ. Khôi phục lần xử lý: kiểm vi phạm đã nằm ở lần mới trước khi hỏi. Số bước SOS đếm theo phần đang có. Ngoài thang để trống Loại; nút ghi "Gửi Head duyệt · việc tiếp" như nút chính đã ghi.

**Phép kiểm đỏ:** Chuỗi TVV bỏ việc, GV rút tin, TVV khôi phục: phải bị từ chối. Head từ chối bỏ hai phần: số ra 7/7.

**Rủi ro:** Đợt 69 đang đổi bậc ở đúng các tệp này, chờ vào main rồi mới bắt đầu.

## 12. Trang lớp

**6 P2 · 7 P3** · cỡ vừa · chờ đợt: 67a, 67b, 69

- K9-L03 (P2) Hồ sơ lớp, thẻ đầu trang, ô Ý thức
- K9-L08 (P2) Hồ sơ lớp › Ý thức - Vi phạm
- K5-L03 (P2) Bàn giao GVCN · sau khi Xác nhận
- K5-L04 (P2) Đầu trang lớp · nút ‹ ›
- K5-L05 (P2) Tab Tình hình học tập - SOS
- K5-L09 (P2) Lớp đã kết thúc · tab Học viên
- K5-L10 (P3) Tổng kết lớp
- K5-L11 (P3) Sửa thông tin học viên
- K5-L12 (P3) Cuối khoá
- K5-L13 (P3) Kết thúc lớp · Hoàn tác
- K5-L14 (P3) Bàn giao GVCN · Hoàn tác
- K5-L17 (P3) Lớp quá khoá, không còn HV
- K3-L20 (P3) Panel Bàn giao đổi GV

**Tệp:** `server/src/classes/classes.ts` · `server/src/classes/dongHocVien.ts` · `web/src/modules/classes/DauTrangLop.tsx` · `web/src/modules/yThuc/BangSosLop.tsx` · `web/src/modules/classes/banGiaoChung.tsx` · `web/src/modules/classes/BanGiaoPanel.tsx` · `web/src/modules/classes/BanGiaoGvPanel.tsx` · `web/src/modules/classes/TabTongKetLop.tsx` · `web/src/modules/students/SuaCaLopPanel.tsx` · `web/src/modules/classes/XoaKetThucLopPanel.tsx` · `web/src/modules/classes/CuoiKhoaLop.tsx`

**Cách sửa:** Hai số Ý thức ở đầu trang lấy từ cùng tập với mục Cần xử lý, và chỉ đếm HV có bậc lớn hơn 0. Lớp đã kết thúc: nối lộ trình theo lần học ở lớp này, dùng lại cách của Tổng kết lớp. Nút ‹ › mang đủ cách xem. Bàn giao: cuộn tới HV kế sau khi danh sách đã tải lại. Kèm chữ "Case Case" của K3-L22.

**Phép kiểm đỏ:** Lớp có HV chỉ có vi phạm chờ: "HV có bậc" không đếm HV đó. Lớp đã kết thúc có HV sang lộ trình mới: Target ở hai tab bằng nhau.

**Rủi ro:** `classes.ts` là câu đọc nặng của trang lớp, không thêm câu.

## 13. Việc đã xong giữ nguyên khung

**5 P2 · 6 P3** · cỡ lớn · chờ đợt: 67a, 67b, 70

- K3-L05 (P2) Panel Bàn giao đã xong (GVCN, GVBM)
- K3-L06 (P2) Panel Nhập điểm của GV chấm chéo
- K3-L07 (P2) Panel SOS đã xong khi HV tạm dừng
- K3-L09 (P2) Đầu panel việc con SOS đã xong
- K3-L10 (P2) Panel Xếp lịch MT (thiếu MT)
- K3-L12 (P3) Panel Trao đổi với PH nhiều HV
- K3-L14 (P3) Đầu panel việc đã xong
- K3-L15 (P3) Khối Bình luận
- K3-L18 (P3) Tên gọi quanh Trả lại vi phạm
- K3-L19 (P3) Panel theo dõi Báo cáo đợt
- K3-L21 (P3) Panel Nhận thông tin đã xong

**Tệp:** `server/src/phanTich/viecDaXong.ts` · `server/src/yThuc/sosCha.ts` · `server/src/classes/lienPhongBan.ts` · `server/src/worklist/theoDoiViec.ts` · `server/src/worklist/ghiDe.ts` · `server/src/worklist/viecKhoa.ts` · `web/src/modules/congViec/PanelViec.tsx` · `web/src/modules/congViec/theoDoiViec.tsx` · `web/src/modules/test/lichTest/LuoiNhung.tsx` · `web/src/modules/congViec/PanelNhapDiemTuan.tsx` · `web/src/modules/congViec/KhungViecChung.tsx` · `web/src/modules/congViec/BinhLuanViec.tsx` · `web/src/modules/congViec/PanelBaoPhNhieu.tsx` · `web/src/modules/congViec/PanelTraLai.tsx` · `web/src/modules/congViec/PanelTheoDoiBc.tsx`

**Cách sửa:** Việc đã xong: đọc người, HV, tuyến tại lúc xong, không tính lại theo hôm nay (sosCha, viecDaXong, Nhận thông tin). Không có dòng khung thì vẫn vẽ khối đầu chỉ đọc. Chấm chéo: không gộp thêm HV của tuần. "Thiếu MT" thêm vào khuôn dòng nhắc như `mt_thi`.

**Phép kiểm đỏ:** SOS đã xong, HV tạm dừng: Phụ trách vẫn là GVCN. Nhận thông tin đã xong, HV rời lớp: danh sách còn đủ. Việc phối hợp đã xong có mã HV. Bàn giao đã xong, có lần chuyển sau: Tuyến không hiện hạn của lần sau.

**Rủi ro:** Sổ nghĩa vụ (Phân tích GV) đọc cùng dòng, thêm mã HV bằng trường riêng để số không đổi. Trùng cả ba đợt đang chạy, nên làm muộn. Tên nút "Lịch sử" ở đầu panel (K3-L18) nằm trong `KhungPanel.tsx`, giao nhóm 6 đổi hộ.

## 14. Trang Công việc

**6 P2 · 2 P3** · cỡ vừa · chờ đợt: không

- K2-L04 (P2) Công việc › ô tìm
- K2-L05 (P2) Công việc › Của GV, Tất cả
- K2-L06 (P2) Công việc › HV của tôi
- K2-L07 (P2) Công việc › HV của tôi
- K2-L10 (P2) Công việc › Đang theo dõi
- K2-L11 (P2) Công việc › đổi Phụ trách ở dòng
- K2-L13 (P3) Công việc › Chấm Test
- K2-L14 (P3) Công việc › Đang theo dõi

**Tệp:** `web/src/modules/congViec/HoTroHocVienTab.tsx` · `web/src/modules/congViec/HvCuaToi.tsx` · `web/src/modules/congViec/OPtGhiDe.tsx` · `web/src/modules/congViec/DanhSachViec.tsx` · `web/src/modules/congViec/TabTheoDoi.tsx`

**Cách sửa:** Ô tìm ghi vào địa chỉ mới nhất (cách `paramsMoi` của `LuuTruPage`). Đang nạp lần đầu thì vẽ khung chờ. HV của tôi: ngày thi trong 21 ngày tới, tìm bỏ dấu và theo mã lớp. 409 khi đổi người thì tải lại danh sách.

**Phép kiểm đỏ:** Hàm thuần cho "sắp thi": ngày 30/12 với HV thi 02/01 phải hiện. Tìm "nguyen" ra cùng số với "Nguyễn".

**Rủi ro:** Đường `/my-work` không được gọi thêm khi gõ tìm. Phần ngày thi cạnh chip SOS chờ chủ SP.

## 15. Duyệt và Yêu cầu của tôi

**3 P2 · 7 P3** · cỡ vừa · chờ đợt: không; riêng `loaiYeuCau.ts` chờ 69

- K7-L07 (P2) Duyệt · hai Head cùng quyết
- K7-L08 (P2) Duyệt · Từ chối
- K7-L09 (P2) Duyệt · Từ chối
- K7-L14 (P3) Duyệt · Hoàn tác câu trả lời Xin ý kiến
- K7-L16 (P3) Duyệt · Từ chối
- K7-L19 (P3) Duyệt · Đã xử lý
- K7-L20 (P3) Duyệt · chọn nhiều
- K7-L21 (P3) Công việc · Yêu cầu của tôi
- K7-L23 (P3) Duyệt, Yêu cầu của tôi
- K7-L26 (P3) Yêu cầu của tôi · Đổi PA đang chờ

**Tệp:** `web/src/modules/duyet/TheYeuCau.tsx` · `web/src/modules/duyet/HopChoDuyet.tsx` · `web/src/modules/duyet/BangDaXuLy.tsx` · `web/src/modules/duyet/YeuCauCuaToi.tsx` · `server/src/duyet/loaiYeuCau.ts`

**Cách sửa:** Báo đang sửa theo có chữ. Esc giữ chữ. Người khác đã quyết thì đóng ô lý do. Kiểm 8 ký tự trước khi gửi. Còn lại đổi chữ và chỗ đặt.

**Phép kiểm đỏ:** Từ chối 5 ký tự: không có lần gọi máy chủ. GV mở dòng ở Yêu cầu của tôi rồi Head Hoàn tác: bị từ chối.

**Rủi ro:** Chỉ `loaiYeuCau.ts` (K7-L14, K7-L23) chờ Đợt 69; phần web làm được ngay.

## 16. Tổng quan, đầu trang, chuông, Hồ sơ cá nhân

**5 P2 · 13 P3** · cỡ vừa · chờ đợt: không; riêng `cauTin.ts` chờ 67b, `gvTre.ts` chờ 67a

- K1-L02 (P2) Tổng quan · panel danh sách việc
- K1-L03 (P2) Tổng quan Head · bảng Người quá hạn
- K1-L06 (P2) Chuông
- K1-L08 (P2) Tổng quan Admin · panel Điểm chưa đủ
- K1-L09 (P2) Tổng quan · panel Người quá hạn
- K1-L07 (P3) Menu tài khoản · Hồ sơ cá nhân
- K1-L10 (P3) Tìm kiếm
- K1-L11 (P3) Tìm kiếm
- K1-L12 (P3) Hồ sơ cá nhân
- K1-L13 (P3) Hồ sơ cá nhân
- K1-L16 (P3) Chuông
- K1-L17 (P3) Chuông
- K1-L18 (P3) Tổng quan Head
- K1-L19 (P3) Tổng quan CX
- K1-L20 (P3) Tổng quan Head
- K1-L21 (P3) Đăng xuất
- K1-L22 (P3) Mã thừa
- K1-L23 (P3) Tổng quan

**Tệp:** `web/src/modules/worklist/TongQuanVai.tsx` · `web/src/modules/worklist/OverviewPage.tsx` · `web/src/modules/worklist/TongQuanV5.tsx` · `web/src/modules/worklist/PanelGvTre.tsx` · `web/src/ui/OSo.tsx` · `web/src/ui/Toast.tsx` · `web/src/modules/platform/Header.tsx` · `web/src/modules/platform/ProfilePage.tsx` · `shared/domain/tongQuanVai.ts` · `shared/domain/cauTin.ts` · `server/src/worklist/gvTre.ts`

**Cách sửa:** Khung Người quá hạn: đọc lại việc đã làm qua `danhDauVuaLam` như Công việc, nhớ chỗ cuộn. Tên loại dùng `nhanMucCv`. Chuông: thêm "thi thật" vào danh sách bỏ lặp. Ô mật khẩu vào phép hỏi rời trang.

**Phép kiểm đỏ:** Mọi khoá mục của Công việc phải có tên tiếng Việt (quét cả danh sách). Tin sửa kết quả thi thật: tên HV ở dòng một, không lặp câu.

**Rủi ro:** Dọn mã thừa K1-L22 làm cuối vì `gvTre.ts` đang ở Đợt 67a.

## 17. Cột, chữ cụt, nút tròn che nút (chỉ hình)

**3 P2 · 5 P3** · cỡ vừa · chờ đợt: 70

- K5-L01 (P2) Cuối khoá · đã chốt hết HV
- K4-L11 (P2) Danh sách học sinh, hàng lớp thiếu GV
- K5-L08 (P2) Phân tích lớp ở màn 1280
- K1-L14 (P3) Nhắc việc
- K1-L15 (P3) Nhắc việc
- K4-L14 (P3) Danh sách học sinh › Tất cả, cột SOS
- K4-L15 (P3) Danh sách học sinh › Đang SOS, vùng mở của một HV
- K6-L08 (P3) Hồ sơ HV, thẻ Điểm từng kỹ năng

**Tệp:** `web/src/index.css` · `web/src/modules/classes/PhanTichLopTab.tsx` · `web/src/modules/students/BangHocVienLop.tsx` · `web/src/modules/students/MoRongSos.tsx`

**Cách sửa:** Cuối khoá: mẫu cột riêng cho Head khi không còn ô tích, đủ ba bề rộng. Hàng lớp: chừa chỗ cho nút chữ. Chừa lề đáy trang bằng cỡ nút tròn, không đổi nút (N560 ⑯ đã duyệt).

**Phép kiểm đỏ:** Chụp cả màn ở 1440 và 1280 trước và sau; `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa.

**Rủi ro:** Chỉ nhóm này được sửa `index.css`; nhóm khác cần lớp mới thì báo sang đây.

## 18. Bản tiếng Anh

**1 P2 · 3 P3** · cỡ nhỏ · chờ đợt: Làm sau cùng

- K9-L12 (P2) Panel việc của GV nước ngoài
- K5-L15 (P3) Bàn giao môn · giao diện tiếng Anh
- K7-L24 (P3) Panel Case, bản tiếng Anh
- K9-L16 (P3) Panel + Vi phạm, bản tiếng Anh

**Tệp:** `shared/i18n/en/*.ts`

**Cách sửa:** Thêm mẫu câu có biến cho câu máy viết; mỗi vai một tên; "PA" thành "action" ở mọi câu tiếng Anh.

**Phép kiểm đỏ:** Quét mọi câu máy viết ở Mô tả, Tuyến khi giao diện tiếng Anh: không câu nào còn dấu tiếng Việt.

**Rủi ro:** Làm sau cùng: các nhóm trên còn thêm chữ mới. Mỗi nhóm một tệp dịch riêng, dòng nối trong `en.ts` do người gộp thêm.

## Không sửa

- K3-L08: Mã hiện nay đã viết lại Mô tả mỗi khi lô đổi (PR-84, N291, vào main 20/12). Việc trong ảnh tạo 23/12 trên bản web cũ chưa deploy phần đó: dữ liệu cũ.
- K4-L19: Số ở tab đếm HV cộng việc tay đã xoá (`loai=hoc_vien,viec`); bảng việc nằm ngay dưới bảng HV. 15 = 14 HV + phần việc, theo mã.
- K9-L04: Cố ý theo N234, làm rõ 24/12 (Đợt 25 c7): dòng theo dõi quá hạn nằm ở mục Quá hạn nhưng không cộng vào "n quá hạn" đầu trang; chủ SP: "Giữ hai số như vậy".

## Đã gộp

- K3-L22 vào K3-L05
- K4-L22 vào K1-L14
- K9-L06 vào K5-L02

## Đổi mức

- K1-L01: P1 → P2. Ba số theo ba luật đã chốt (N148, N209, N327), không số nào sai luật. Hạ P2, muốn một số thì chủ SP chốt.
- K1-L07: P2 → P3. Đọc chức danh gõ tay. Hạ P3: chữ dưới tên, không ảnh hưởng việc.
- K2-L12: P2 → P1. Nâng P1: GV đã thôi dạy lớp chỉ được đọc Case của lớp đang dạy. Bộ lọc này dùng chung nên cả Mô tả Case, Xác nhận Case, Thêm PA cũng biến mất, không riêng Xác nhận PA; trái N140.
- K3-L04: P2 → P1. Nâng P1: sau câu báo, bản mới đã về làm mốc so và ô vẫn mở, nên chỉ cần bấm vào ô rồi rời ra là đè chữ người kia, không cần bấm Thử lại.
- K4-L07: P2 → P1. Nâng P1: hộp chỉ hiện tuần của lịch đầu tiên nhưng "Đổi ngày" và "Huỷ" gửi mã của mọi lịch, nên đổi luôn lịch của môn khác mà người bấm không biết.
- K5-L01: P1 → P2. Chốt hết thì không vẽ ô tích nhưng mẫu cột của Head luôn chừa 18 px, mọi cột lệch một ô. Hạ P2: hỏng hình, dữ liệu và nút vẫn đúng.
- K6-L01: P1 → P2. Chip luôn mở việc chính SOS dù lượt không có tuyến. Hạ P2: ngõ cụt, còn đường khác, không sai dữ liệu.
- K6-L03: P1 → P2. So theo tuần nên cả tuần có ngày thi bị coi như đã thi. Hạ P2: vẫn sửa được ở ⋯ và trang Lịch thi. Máy chủ chưa gửi ngày thi cho chỗ này, phải thêm.
- K8-L18: P2 → P3. Lưu lỗi thì trả về người cũ, không có câu báo. Hạ P3: ô không nói sai, chỉ thiếu lời.
- K9-L03: P1 → P2. Đếm số chip Ý thức, mà HV chỉ có vi phạm chờ cũng có chip. Hạ P2: chỉ là một số ở đầu trang lớp, không ai làm nhầm việc vì nó.
- K9-L05: P1 → P2. Khôi phục không xem tin đã rút chưa; rút tin chỉ đụng việc đang mở nên việc TVV đã bỏ thoát kiểm. Hạ P2: phải đủ chuỗi TVV bỏ việc, GV rút, TVV khôi phục.
- K9-L11: P2 → P3. N56 ③ cho để trống, N50 ⑥ chỉ đặt 8 ký tự cho ô bắt buộc; ô này không bắt buộc mà vẫn chặn. Hạ P3: gõ thêm hai chữ là qua.
