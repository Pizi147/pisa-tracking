# E — Ý ⑥ "MT 4.1" (HV nghỉ lâu quay lại thi MT lại)

Lời: chủ SP (loi-chu-sp.md A6) "thể hiện vừa phải, có trong tiến độ HV nhưng không quá rõ hay ảnh hưởng hành trình".
Trong họp (bản chép máy 50:03–50:52, có thể sai chữ): nghỉ dài quay lại "phải mock test lại để đánh giá lại";
"đang đến mock test 4 thì sẽ ghi là mock test 4.1"; "không đánh giá vào điểm mock test kia".

## 1. Đang chạy thế nào

Lưu số MT
- `assessment_attempts.attempt_no INTEGER NOT NULL` + `kind` (mock · mt0 · progress · final · checkpoint), `UNIQUE (cycle_id, attempt_no)` (`server/src/schema.sql:553-611`). Số đếm trong MỘT lộ trình.
- Một chốt đánh số: `createAttempt` (`server/src/fasttrack/attempts.ts:1511-1565`) → `soMtKeTiep` = max + 1, không nhảy cóc (`shared/domain/lichMt.ts:60-92`). Số huỷ không điểm được dùng lại.
- MT0: `kind='mt0'`, số 0, không tính vào đếm / KPI / "kết quả gần nhất" (`shared/domain/mt0.ts`, N340). Đây là tiền lệ gần nhất của "MT không tính".
- Nhãn "MT{n}": KHÔNG có một hàm chung. ~300 dòng tự ghép (grep `MT${`), có vài hàm lẻ: `standing.ts:149 labelOf`, `diemDong.ts:11 nhanLuot`, `canCham.ts:186`.
- Kỳ vọng: `expectationDelta(n)` (`shared/domain/fasttrack.ts:17-22`): MT1 / MT2 / MT3+ trừ theo cấu hình, RF một mức. n ≤ 0 thì trừ 0, tức kỳ vọng = Target.
- Tạm dừng rồi Quay lại học / Học lại: MT chưa thi từ tuần dừng dời sau đúng số tuần nghỉ, giữ số (`fasttrack/dichLichNghi.ts`, gọi ở `students.ts:422,571`). Lộ trình mới thì MT đánh lại từ 1.
- Luồng Quay lại học (`web/src/modules/students/QuayLaiHoc.tsx`) KHÔNG có chỗ xếp MT đánh giá lại; chỉ nói "đẩy tiếp MT".
- "Thi lại" đã có (`keHoachTest.ts:973-1008`) là việc khác: XOÁ điểm cũ của chính lượt đó. Không dùng cho 4.1.
- Vì vậy nay muốn test lại phải "+ MT" → thành MT5, MT6. Số đó vào: kỳ vọng, SOS/Case, "kết quả gần nhất", Phân tích, Excel, Báo cáo PH, mốc PA "đến MT kế", "MT cuối lộ trình".

Theo vai
- Người xếp (Head / QL / BPXL; `requireSuaLichTest`): Kế hoạch Test, ô "Xếp MT{n}" hoặc "+ MT" cuối hàng (`web/.../test/keHoach/LuoiKeHoach.tsx:158-237`).
- GV: thấy bài ở Test / Chấm bài như mọi MT. GVCN: nhận SOS/Case nếu điểm thấp, kể cả lượt chỉ để đánh giá lại.
- Hồ sơ HV: điểm từng kỹ năng, 3 lần đo gần nhất + biểu đồ (`hoSo/DiemKyNang.tsx:58-190`, `DuongToiTarget.tsx mocDuong`). Lượt giả MT5 đẩy MT thật ra khỏi 3 cột và nối vào đường.
- Đã có sẵn kiểu "chấm mờ không tính": S Ex và Bài trên lớp nằm mảng `lop` của biểu đồ, không nối đường; dòng đọc "S Ex · Không tính vào MT" (`DiemKyNang.tsx:82-86,136`; `BieuDoHaiDuong.tsx:14`).

## 2. Luật liên quan
- N340: MT0 xếp tay như MT thường ở Kế hoạch Test. Còn hiệu lực.
- N198 ⑧: quay lại học thì MT chưa thi tự dời. Còn hiệu lực. N198 phần lộ trình đóng chỉ xem (N363 thêm GV, GVCN sửa điểm).
- N199: MT chờ điểm ở lại lộ trình cũ. Còn hiệu lực.
- N14: không trần số MT. N239: MT phải đúng thứ tự tuần (`giuThuTuMt`). Còn hiệu lực; 4.1 nằm ngoài chốt này.
- K3, K6: không thêm bước, một khái niệm một tên.

## 3. Ý mới đụng gì ("MT phụ" = 4.1)

| Chỗ | 4.1 | Quên thì hỏng |
|---|---|---|
| Đánh số `soMtKeTiep`, `MAX(attempt_no)` (`keHoachTest.ts:1294,1353`, `regular.ts:446`), `soCotMt` | bỏ qua | MT kế bị nhảy số |
| Kế hoạch MT lớp, lịch mặc định, `mtMacDinh` | bỏ qua | lớp mọc cột / tự sinh lượt |
| Lưới Kế hoạch Test | hiện dòng nhỏ trong ô MT n, KHÔNG cột mới | cột "MT-41", tóm tắt "chưa xếp k HV" sai |
| Lịch Test tuần, Chấm bài, hộp nhập điểm, panel lượt, chuông chấm, việc chấm | HIỆN, nhãn MT 4.1, chấm y như MT | GV không biết ai cần test, bài sót |
| Quyền (`permissions.ts:512`, `skillSchedule.ts:55`) | cho như mock | GV 403 khi chấm, không có nhật ký lịch |
| Link (`duongHoSo.ts:103`, `canCham.ts:789`, `MockDetailPage.tsx:216`, `mywork.ts:832,907`, `chonNgay.ts:77`, `tuyen.ts:513`) | đi đường MT | `kind!=='mock'` đang hiểu là lớp thường → mở sai màn |
| SOS / Case / PA / Phối hợp (`sos.ts:381 raiseSignalsForResult`) | bỏ qua | kỳ vọng = Target (vì số ≤ 0) → SOS hàng loạt giả |
| Kỳ vọng, chênh, KCK | không có | chữ "−1.0" đỏ, đường kỳ vọng gãy |
| `standing.ts:238`, `students.ts:174`, `hocVienLop.ts:153-158`, `classes.ts:1316`, `profile.ts:605`, `hocVienSos.ts` (chỗ đang `kind != 'mt0'`) | bỏ qua | đổi "điểm hiện tại", bộ đếm MT, SOS "qua từng đợt". Đây là nhóm lọt IM LẶNG |
| "MT kế tiếp", mốc PA "đến MT kế", `mtCuoiCuaLoTrinh` (`sosAuto.ts:565-632`, `mocQuyChe.ts`) | bỏ qua | PA tính hạn sai. Riêng câu "Sắp tới" ở hồ sơ được hiện "MT 4.1 · W2" |
| Phân tích, Chuyên môn (điểm), Excel (`xuatMt.ts:195`), Báo cáo PH (`baoCaoPh.ts:523`) | bỏ qua | lệch KPI, PH thấy MT lạ. Nay lọc `kind='mock'` nên tự bỏ nếu dùng kind mới |
| Hồ sơ Lớp (bảng HV, "Đạt MT") | bỏ qua | cột điểm mới nhất nhảy theo 4.1 |
| Quay lại học lần sau (`dichLichNghi.ts` lọc `kind='mock'`) | dời cả 4.1 chưa thi | 4.1 kẹt ở tuần nghỉ |
| Đóng lộ trình / bản chụp (`banChup.ts`, `tongKet.ts`) | giữ dòng, không vào tổng kết | kết luận khoá lấy 4.1 làm MT cuối |
| Chuyển lớp | lượt chưa thi đi theo HV (như MT) | — |

Đã kiểm bằng mã: các lọc nêu trên đọc qua grep / đoạn mã. CHƯA đọc hết 113 tệp (558 chỗ) dùng `assessment_attempts`; 61 tệp nhắc 'mt0', 47 tệp so `kind` với 'mock': phiên code phải quét đủ hai danh sách này.

## 4. Phương án

A. Không thêm gì: ghi bằng "Bài trên lớp" tên "MT 4.1".
- Thấy: chấm mờ trên biểu đồ, cột "Bài trên lớp". Được: 0 code, không đụng hành trình. Mất: mỗi kỹ năng ghi một lần, không Overall, không có trong Lịch Test / việc chấm, GV phải tự biết. Cỡ: nhỏ (chỉ hướng dẫn).
- Không đạt đúng nhu cầu "phải thi MT lại".

B. (CHỌN) Loại lượt mới `kind='mtp'`, số lưu ÂM: MT n.k = `-(n*10+k)` (4.1 → -41).
- Không migrate cấu trúc (cột `kind` là chữ tự do, số âm hợp lệ, UNIQUE giữ). `soMtKeTiep` tự bỏ số âm (max với 0).
- Được: chỗ nào lọc `kind='mock'` tự bỏ qua (Phân tích, Excel, Báo cáo PH). Chỗ quên cho phép thì lỗi LỘ ra (không thấy bài, 403), không sai số ngầm.
- Mất: phải thêm vào đường chấm / lịch / link; rà các `kind != 'mt0'`. Cần một hàm nhãn `tenLuot(kind, no)`; chỗ sót sẽ hiện "MT-41". Cỡ: vừa đến lớn (một đợt, K19 + K22).

C. Vẫn `kind='mock'`, số âm (hoặc thêm cột `khong_tinh`).
- Được: chấm, quyền, link chạy sẵn. Mất: phải loại ở khoảng 120 câu lọc 'mock'; sót một câu là KPI / SOS / Báo cáo PH sai mà không ai thấy. Không chọn.
- Loại hẳn: số thập phân 4.1 trong `attempt_no` (soMtKeTiep ra 5.1, `kiemSoMtMoi` từ chối).

Chi tiết B
- Đặt tên: n = số MT chính thức gần nhất ĐÃ THI của lộ trình đang chạy; k = số lần phụ sau MT đó (4.1, 4.2). Lưu lúc tạo, không tính lại.
- Chưa có MT nào: "MT 0.1". Không dùng MT0 (MT0 là mốc sau Final, một lộ trình một cái, đã nằm cột riêng).
- Lộ trình mới khi quay lại: không cần phụ, MT1 là đánh giá đầu.
- Chỉ lớp FT. Lớp thường (Progress, Final): không làm.
- Chỗ tạo: MỘT chỗ, ở "+ MT" cuối hàng HV trong Kế hoạch Test, thêm mục "MT 4.1" cạnh mục S Ex (xếp tuần như mọi MT). Không thêm ô vào hộp Quay lại học (người cho quay lại không hẳn có quyền xếp Test; K3). Mục chỉ hiện với HV đã từng Tạm dừng / Học lại là tuỳ chọn; khuyến nghị: luôn có, đỡ thêm luật.
- Chấm + hạn: có chấm, hạn như MT cùng tuần; hiện trong việc chấm. Không sinh SOS / Case / PA, không kỳ vọng.
- Xoá / dời / vắng / Hoàn tác: như MT thường.
- Hồ sơ HV (vừa phải):
  - Biểu đồ: đi cùng mảng `lop` như S Ex: chấm mờ rỗng, KHÔNG nối vào đường Mock, không đường kỳ vọng; chú giải "MT phụ" chỉ khi có.
  - Bấm chấm: một dòng "W2 NOV · 5.5 · MT 4.1 · Không tính vào MT · Mở phiếu Test"; Overall ở dòng Overall, từng kỹ năng ở dòng kỹ năng.
  - 3 cột gần nhất và số Overall / còn cách Target: KHÔNG tính.
  - Kiểu Bảng: một dòng chữ mờ đứng đúng theo tuần, giữa MT4 và MT5, không chip đỏ.
  - Đầu hồ sơ: chỉ câu "Sắp tới" nếu 4.1 là lượt kế.
- Cần mockup trước khi code? Chỉ thêm theo mẫu sẵn (S Ex, mục "+ MT"): K10 không bắt buộc; gửi một ảnh cặp.
- Tốc độ + compute: không thêm request; lượt phụ đi cùng câu đọc lượt đang có.

## Đếm trên bản chép (mig.sqlite, chỉ đọc)
- Nhật ký chỉ có từ khi hệ thống chạy (quay lại học sớm nhất 20/10): 50 quãng nghỉ rồi quay lại, 42 HV.
  Dài: <2 tuần 42 · 2–4 tuần 5 · 4–12 tuần 3 · ≥12 tuần 0. Đa số quãng ngắn (đoán: sửa / thử).
- 3 quãng ≥4 tuần: 1 có MT có điểm trước khi nghỉ; 2 có MT xếp trong 6 tuần sau khi quay lại; 0 lượt đã có điểm.
- Lượt MT (chưa huỷ) tạo sau ngày quay lại: số 1: 26 · 2: 26 · 3: 11 · 4: 6 · 5: 2 · 6: 1. Không lượt nào số ≥3 đã xong.
- Lượt vượt lịch chuẩn (LT 3 MT, RF 2 MT) có nhiều: LT số 4–8: 374 lượt (đã xong 75); RF số 3–5: 15. KHÔNG phải dấu hiệu MT giả.
- `note` của lượt trống hết. Không bài trên lớp nào tên có "MT". S Ex: 3.
- Kết luận: KHÔNG nhận ra được "MT5, MT6 giả" bằng máy. Không đổi tên tự động.
  Nếu cần sửa vài ca: Head nêu tên, đổi tay (kind + số) khi đó là lượt CUỐI và chưa sinh Case; còn lại để nguyên. Chưa làm nút "đổi thành MT phụ".

## 5. Câu hỏi chủ SP (kèm khuyến nghị)
1. MT 4.1 điểm thấp có sinh SOS / Case không? → Không. Chỉ để GVCN, GV nhìn mà xếp lộ trình.
2. "4.1" là test lại SAU khi đã thi MT4 (đứng giữa MT4 và MT5)? → Đúng. Chưa thi MT nào thì gọi "MT 0.1".
3. MT5 đang chờ (đã dời theo tuần nghỉ) giữ nguyên, 4.1 là bài thêm, không thay MT5? → Giữ nguyên.
4. Phụ huynh có thấy MT 4.1 trong Báo cáo PH không? → Không.
(Chi nhỏ: viết "MT4.1" liền cho cùng kiểu "MT4".)

## Cách D: dùng lại `kind='mt0'`, số âm (4.1 = -41)

Ý chính: `mt0` KHÔNG chỉ là "loại bị bỏ qua". Ở phần lớn chỗ nó được XỬ LÝ như "bài đầu vào duy nhất, thuộc khung lớp thường".

Ràng buộc DB: không có gì chặn hai `mt0` một lộ trình. Chỉ `UNIQUE (cycle_id, attempt_no)`; `idx_attempt_mt0` là chỉ mục thường (`schema.sql:626`); `kiemMt0Moi` chỉ xét số 0 (`lichMt.ts:96`).

Được sẵn: không Case / PA (`sos.ts:396`), không kỳ vọng (`profile.ts:90`, `keHoachTest.ts:614`), không vào "điểm gần nhất" / bộ đếm MT (`standing.ts:211,238`, `students.ts:174`, `hocVienLop.ts:153-158`), không vào tổng kết (`tongKet.ts:101`), hạn chấm bằng MT thường (cùng `cham_test`, `week.ts:97-102`).

Chỗ coi mt0 là duy nhất / là đầu vào (số dòng sửa là ước):
| Chỗ | Lượt thứ hai thì sai gì | Dòng | Lỗi |
|---|---|---|---|
| `fasttrack/mt0.ts:376-388 dauVaoTuMt0` (gọi `skillSchedule.ts:1465`) | lộ trình chưa có đầu vào: 4.1 thành "điểm đầu vào" | 3 | NGẦM, ghi vào dữ liệu |
| `mt0.ts:481-510 mt0TheoHocVien` (hành trình, hồ sơ, `keHoachTest.ts:1198`) | lấy một lượt/HV theo id mới nhất: 4.1 đè MT0 thật | 3 | NGẦM |
| `keHoachTest.ts:450-501, 1154-1201` lưới MT0 | Map theo HV: chỉ một lượt hiện, 4.1 bị che; lớp mọc cột "MT0" | 15 | NGẦM |
| `keHoachTest.ts:706, 1539`, `skillSchedule.ts:950-955` luật tuần MT0 | chặn dời: "MT0 phải trước MT1" | 6 | lộ |
| `attempts.ts:1534` tạo lượt (`attemptNo === 0` mới là mt0) | số âm thành 'mock' | 3 | lộ |
| `attempts.ts:3083-3084` lưới nhập | lưới FT theo tuần không có 4.1; lưới MT0 trộn hai loại | 5 | lộ |
| `diemTheoLuot.ts:70,160` + shared `docMaLuot` | 4.1 gộp vào cột `mt:0` "MT0" | 8 | NGẦM |
| `canCham.ts:108,117,410,476,756,889,937`, `permissions.ts:493` | 4.1 của lớp FT đi khung / link / quyền lớp thường (GV S chéo khác lớp thấy) | 12 | lẫn |
| `mt0.ts:110 ngayChotLenFt`, `:406 keHoachVeThuong` (về lớp thường), `:326 noiMt0VaoFt` | 4.1 bị coi là MT0 khi tính hạn Final / chuyển lớp | 6 | NGẦM |
| `phanTich/baoCao.ts:214`, `ketQuaThi.ts:44`, `baoCaoPhanTich.ts:48` (`luotKqMt` < 1 = 'mt0') | 4.1 VÀO Phân tích, ở nhóm MT0 | 4 | NGẦM |
| `overallLuot.ts:17` (mock, mt0, final) | 4.1 vào chuỗi Overall | 2 | NGẦM |
| Nhãn: `lichThi.ts:268`, `diemDong.ts:12`, `duLieuKn.ts:75`, `DuongToiTarget.tsx:53`, `DanhSachViec.tsx:684`, `BangHoSoLop.tsx`, `HopNhapDiem.tsx:73`, `PanelViec.tsx:446`, `LuoiKeHoach.tsx:75`, `NganTongKet.tsx:121,272`, `hanhTrinh.ts:211`, `banChup.ts:254` | hiện "MT0" / "đầu vào" / "MT-41" | 30–40 | lộ |

So cỡ (ước theo grep, chưa làm thử):
- D: khoảng 30 tệp, ~100 dòng. Cỡ VỪA, sát B. Rủi ro sai ngầm CAO: sai đầu vào, Phân tích, che MT0 thật; một loại mang hai nghĩa, sau này ai sửa MT0 cũng phải nhớ.
- B: khoảng 30–35 tệp. Cỡ VỪA đến LỚN. Rủi ro ngầm THẤP đến VỪA (chỉ các câu `kind != 'mt0'` và `raiseSignalsForResult`).
- Không code: 0 tệp. Không sai ngầm; thiếu Overall và lịch Test.

Khuyến nghị cuối: KHÔNG làm D (không rẻ hơn đáng kể mà hỏng ngầm hơn). Chọn B, xếp CUỐI hàng việc (ít ca: 3 quãng ≥4 tuần).
Tới lúc đó dùng "Bài trên lớp" tên "MT 4.1" để khỏi sinh thêm MT5, MT6.
