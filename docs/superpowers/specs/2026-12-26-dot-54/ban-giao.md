# Bàn giao Đợt 54 (N517)

Nhánh `phong/dot-54-luat-moi`, gốc `f266b3c1a`. Bốn việc đã xong, chưa chạy `npm run check` đầy đủ.

| Việc | Commit |
|---|---|
| 4 · Xong sau giờ hạn là trễ | `51d2d3084` |
| 3 · Rút yêu cầu trả lại cũng cho 3 ngày | `5b50667af`, `db033546a` |
| 1 · Head dời MT thì mốc và hạn PA đi theo | `b3ea45191` |
| 2 · Kết thúc Case khi còn PA đang chạy thì Head duyệt | `9f2a859e0` |

## Việc 4
- Đỏ trước ở ba ca. Sửa ở `phanTich/viecDaXong.ts`: Chốt lộ trình, lần thi trước của Học tiếp.
- Tên hàm thật là `datGioHan`, kế hoạch ghi `luuGioHan`. `demNghiaVu`, `vanHanh`, `dongQuaHan30`, `tongQuanV5` đã đúng, không sửa.
- Bổ sung hồ sơ và Xếp lịch MT không có mục ở Đã xong nên không đếm đúng hạn, trễ.

## Việc 3
- `rutTraLai` gọi `hoanHanXuLy`; `gui_lai` ở `trangThai.ts` tính cả yêu cầu do người rút. Máy tự rút thì không.
- Hạn đặt tay chỉ dời khi vi phạm đó chưa xử lý. Đây là chặn mới, áp cả khi GV gửi lại.
- Phép cũ `D49b-a` giữ luật N504 (rút thì không cộng ngày). Đã đổi theo N517 ⑥.

## Việc 1
- Lõi ở `cases/sosAuto.ts`: `mtDoiTuan` ghi nhớ lượt vừa đổi tuần, `xaMoc()` ghi mốc và hạn PA trong cùng vùng chụp để Hoàn tác trả đủ. Hàm đêm, migrate, đường đọc không đổi PA cũ.
- **Khác kế hoạch:** không dựa vào `choMoc.luot`, vì `logSchedule` chạy cả khi tuần không đổi. Người dời: kéo cả PA có mốc lệch từ trước. Máy dời (vắng, nghỉ, lưu điểm): chỉ kéo PA đang khớp tuần cũ. MT huỷ thì giữ mốc, xếp sang tuần khác thì theo.
- "Dời MT theo": trước đây PA "đến lúc thi" chờ đêm mới theo, nay theo ngay.
- PA vừa bị dời mà có người sửa tiếp thì Hoàn tác lịch báo 409.
- `ops/suaLichMt.ts` (lệnh chạy tay) không kéo PA.

## Việc 2
Người không có quyền duyệt bấm Hoàn thành Case lúc còn PA đang chạy: hỏi "Còn {n} PA đang chạy, cần Head duyệt", gửi một thẻ `ket_thuc_case`. Case và PA chạy tiếp tới khi Head duyệt.

- Cổng đặt trong `closeCaseOutcome`, nên gọi thẳng API, kết quả cuối có Kết thúc Case, sửa kết quả đều qua đó.
- PA "chờ duyệt", "planned" không tính là đang chạy.
- Mỗi Case một thẻ chờ. Gửi lại đúng nội dung thì vẫn một thẻ. Nội dung khác hoặc người khác gửi thì báo đang chờ Head, chữ trên form còn nguyên.
- Khép Case bằng đường khác thì thẻ đóng ngay; Mở lại Case, Huỷ quyết định thì thẻ về chờ, hạn đã qua thì có hạn mới.
- Hoàn tác kết quả cuối thì thẻ nó gửi cũng mất. Sửa chữ kết quả thì kết luận trên thẻ theo. Head muốn xoá kết quả đó thì phải quyết thẻ trước, như thẻ Kết thúc PA.
- Duyệt "Không cần theo dõi" lúc thẻ này đang chờ thì thẻ đóng cùng lượt, Huỷ quyết định trả lại.

**Khác kế hoạch**
- Form kết quả cuối không mời "Kết thúc Case" khi còn PA khác (luật 39b giữ nguyên). Vì vậy nút "Lưu, xin kết thúc Case" chỉ gặp khi sửa lần ghi hoặc khi có người thêm PA lúc form đang mở. Máy chủ xử đủ mọi trường hợp.
- `hoanTacHuy.ts` chụp thêm bản khép Case. Thiếu nó thì duyệt, huỷ, hoàn tác huỷ rồi Mở lại Case không trả PA (phép 54-2d từng đỏ vì chỗ này).
- `moLaiCase` xoá thêm tin "Tự đóng" của thẻ vừa về chờ, vì tin đó đã sai.

### Mọi nơi đưa Case sang Hoàn thành
| Nơi | Ai gọi | Qua Head? | Vì sao |
|---|---|---|---|
| Route `POST /cases/:id/outcome` → `closeCaseOutcome` | GV, GVCN, Head | GV, GVCN: có, khi còn PA đang chạy | Cổng trong hàm |
| `updateResult`, kết quả cuối `cuoi.ket` → `closeCaseOutcome` | Người ghi kết quả | Có, khi còn PA khác đang chạy | Cùng cổng |
| `updateResult`, GV cũ ghi nốt (`gvCu`) → `closeCaseOutcome` | GV lớp cũ | Có, khi còn PA khác đang chạy | Cùng cổng; đường này chỉ gọi khi không còn PA nào khác |
| Nhập bù Case đã xong → `closeCaseOutcome` | Người nhập bù | Không | PA vừa nhập đều đã khép |
| Duyệt thẻ → `apDungKetThucCase` → `closeCaseOutcome` | Head, hoặc máy khi thẻ quá hạn (N334) | Chính là bước duyệt | |
| `sosAuto.ts` Không cần theo dõi | Head duyệt thẻ | Có sẵn | Thẻ `khong_theo_doi` |
| `nhanCase.ts` "Dừng hẳn" | GV nhận bàn giao | **Không** | Luật riêng N140, xem [XM] |
| `signals.ts` sửa điểm thành đạt | Máy | Không | Kế hoạch: máy tự khép thì không chặn |
| `systemClose.ts` (đóng và mở lại do hệ thống) | Máy | Không | Như trên |
| `normal/cuoiKhoa.ts` Mini Test đạt | Máy | Không | Mọi PA đã khép |

## [XM]
1. **"Dừng hẳn" khi nhận bàn giao Case** (`cases/nhanCase.ts`): GV nhận bàn giao dừng được Case còn PA đang chạy mà không qua Head. N140 cho phép, N517 ② không nhắc tới. Cần chủ SP quyết có đưa qua Head không.
2. **Có từ trước:** Hoàn tác "Tuần bắt đầu, Dời MT theo" để hạn chấm trong `nghia_vu` ở tuần mới (8 trong 32 HV thử). Suy từ mã, chưa đối chiếu bản gốc, không sửa.

## Bảng câu K19
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A1 | Thẻ sinh khi GV, GVCN xin kết thúc Case còn PA chạy, gắn theo Case | 54-2a |
| A2 | Head duyệt; người gửi rút được; không trùng thẻ Kết thúc PA | 54-2a, ảnh 05 đến 08 |
| A3 | Xong khi Head quyết; Case đóng đường khác thì thẻ tự đóng | 54-2f, 54-2g, bản chép 15, 26 |
| A4 | Bấm lại, chạy lại vẫn một thẻ | 54-2a, bản chép 19 |
| A5 | Sinh ngay khi bấm Xin kết thúc Case | 54-2a |
| D1, D6 | Panel việc không đổi; thẻ mở cùng panel Chờ duyệt | Ảnh 08b |
| D2 đến D5 | Khối Kết luận thay nút bằng dòng chờ; Case xong vẫn xem, Mở lại được. Chưa xem ở 1280 | Ảnh 05, 10 |
| E1 | Có: "Đã gửi Head duyệt · Hoàn tác"; Head có Hoàn tác sau khi duyệt | Ảnh 05, 09 |
| E2 | Người gửi rút; Head huỷ quyết định; Lịch sử ghi người xin | 54-2b, 54-2c, 54-2d |
| E3 | Mở lại Case trả PA và thẻ | 54-2d, bản chép 12, 27 |
| E4 | Không đổi cách tính Đã xong; Việc 4 sửa đúng hạn, trễ | 54-4 |
| E5 | So mọi bảng trước và sau | 54-1, 54-2, bản chép |
| F1 | Chặn là luật N517 ② | |
| F2 | Hộp hỏi nêu số PA và nút Xin kết thúc Case | Ảnh 04 |
| F3 | Gọi thẳng API vẫn ra thẻ; GV tự duyệt bị 403 | 54-2a, bản chép 01, 14 |
| F4 | Thẻ theo khung chung: quá hạn làm theo người gửi | 54-2e, bản chép 17 |
| G1 đến G4 | Dời MT thì PA theo MT đó, PA MT khác giữ nguyên; Hoàn tác trả đủ; HV rời lớp không đổi luật | 54-1, bản chép Việc 1 |

## Tốc độ + compute
Đo trên cùng bản chép dữ liệu thật, bản gốc `f266b3c1a` so với nhánh.

| Đường | Trước | Sau |
|---|---|---|
| `/my-work` GV nhiều Case nhất (lần đầu · lần sau) | 118 · 49 câu | 118 · 49 câu |
| `/my-work` Head (lần đầu · lần sau) | 72 · 65 câu | 72 · 65 câu |
| Mở một Case | 40 câu | 40 câu |
| Dời MT cả lớp, 7 HV, 21 PA | 784 câu, 127 ms | 808 câu, 129 ms |
| Hoàn tác lần dời đó | 81 câu, 34 ms | 103 câu, 51 ms |
| Dời một MT ở hộp MT | 142 câu | 149 câu |

Kế hoạch muốn dời lịch không tăng câu. Thực tế tăng 24 câu cho 21 PA, vì mốc và hạn từng PA phải được ghi và chụp lại để Hoàn tác. `/my-work` không tăng.

### Lượt mạng khi dời MT (sửa sau check chung, trên nhánh ghép với 39a-3)
Check chung đỏ GB-4, GB-26: câu đọc PA khai trước khác chữ với câu lúc điền, nên lượt khai trước không dùng được. Nay hai chỗ dùng một câu, hai câu đọc PA đi chung một lượt, áp lịch đề xuất khỏi hỏi lại HV. Không nâng trần nào. Số cao nhất ở `prDot28a`, bản gốc `874047741`:

| Kịch bản | Trần | Gốc | Trước khi sửa | Sau |
|---|---|---|---|---|
| FT một kỹ năng | 16 | 16 | 17 | 16 |
| FT cả đợt | 24 | 19 | 20 | 19 |
| FT có Hoàn tác | 30 | 26 | 27 | 26 |
| FT kèm ghi chú | 27 | 23 | 24 | 23 |
| FT kéo lượt sau | 20 | 20 | 21 | 20 |
| Áp lịch đề xuất | 27 | 26 | 29 | 27 |

Áp lịch đề xuất còn hơn gốc một lượt: trước Đợt 54 đường này không điền mốc PA, nay phải đọc PA của HV sau khi MT đã đổi tuần.

## Thử trên bản chép dữ liệu thật
Mọi lượt gọi qua HTTP, so mọi bảng trước và sau (trừ nhật ký, bản ghi đảo).

- **Việc 1:** migrate, hàm đêm hai lần, mở Công việc của Head: 0 PA đổi. Dời 5 lớp (24 HV, 83 PA), mỗi lớp ba lần: mốc sai 0, PA ngoài nhóm đổi 0, Hoàn tác về đủ. Từng HV: hộp MT, kéo lượt sau, Tuần bắt đầu, Đổi lộ trình, mỗi kiểu 32 HV. Đổi lộ trình trên bản này không làm MT đổi tuần, nên chỗ đó chỉ có phép máy.
- **Việc 2:** 837 Case còn PA chạy. 25 kịch bản xin, rút, duyệt, từ chối, huỷ, hoàn tác huỷ, mở lại, quá hạn, Thùng rác trên 28 đến 33 Case; 9 kịch bản kết quả cuối trên 65 Case. Không Case nào bị khép vòng, không lỗi máy.
  - Khác biệt còn lại đều theo thiết kế: thẻ đã từ chối và tin của nó còn trong lịch sử; nháp kết quả giữ lại sau Hoàn tác (39b); Head phải quyết thẻ trước khi xoá kết quả.
  - 3 lượt không chạy được vì Case thử thiếu nhóm nguyên nhân (Case do chuyển cấp sinh).
  - Muốn có "kết quả cuối" phải đổi hạn PA, và thêm một PA thứ hai cho Case chỉ có một, trong bản chép.
  - "Người khác xin lúc thẻ chờ" chỉ gặp ở 1 Case.

## Đã kiểm
- Phép máy sau bản cuối: nhóm PA, SOS, kết quả 1184 đạt; nhóm thẻ, quyền, Thùng rác, Công việc 1347 đạt; nhóm lịch thi, lớp 1313 và 1201 đạt (các nhóm có phần chạy chung nên không cộng dồn); `tocDo.run` 98 đạt.
- `tsc` máy chủ và web sạch. Chín bước `kiem-*` trong check đạt.
- `kiem.mjs` của `thiet-ke`: 20 chỗ "phải sửa", đều ở dòng cũ (dấu ⚠, viền focus), không ở dòng mới.
- Chưa chạy: `npm run check` đầy đủ, sqld, `/security-review`.

## Để bấm thử cuối
1. GV: Case có hai PA đang chạy, bấm Hoàn thành Case, Xin kết thúc Case, rồi Rút lại.
2. Head: duyệt ngay trong Case và ở Chờ duyệt; Hoàn tác; Từ chối kèm lý do, GV thấy lý do trong chuông.
3. GV sửa lần ghi cuối đang có thẻ chờ: nút "Lưu, xin kết thúc Case" (chưa chụp ảnh nút này).
4. Head dời MT cả lớp: hạn PA "đến MT kế" đổi theo; Hoàn tác thì về cũ.
5. GVCN rút yêu cầu trả lại vi phạm đã quá hạn: hạn thành hôm nay + 2.
6. Bản Anh: hộp hỏi, dòng chờ, thẻ và chuông của Kết thúc Case.
