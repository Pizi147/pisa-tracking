# Hồ sơ HV mới (bản C) · mô tả thiết kế

Luật và nguyên văn lời chủ SP: `plan.md` N354 (kèm N362 mục 1, N363). Mockup: `thiet-ke/v57/ho-so-hv.html` (mở bằng trình duyệt; dải trên cùng đổi HV và vai). Ảnh soi: `docs/anh/ho-so-hv-22-12/anh-abc/c-*.png` (không commit).
Người viết: phiên `local_9752be68` (Hồ sơ HV). Người lập kế hoạch code, giữ phần logic: PTA Plan.

**Trạng thái:** ĐÃ DUYỆT. Chủ SP duyệt 23/12 chiều với điều kiện agent rà thêm một lượt rồi coi như duyệt hẳn; lượt rà xong, các chỗ sửa ở mục 10 không đổi bố cục.

## 1. Vì sao, cho ai

| Vai | Mở hồ sơ để | Phải thấy trong 5 giây |
|---|---|---|
| GV bộ môn | biết HV đang ở đâu ở môn mình, ghi tiến độ | điểm Mock Test môn mình, bài lớp mới nhất, Case đang mở |
| GVCN | nắm cả HV, xử lý việc đang chờ | Overall so với kỳ vọng, kỹ năng thiếu nhiều nhất, Cần chú ý |
| TVV | trả lời phụ huynh, nhập điểm thi, chọn bước tiếp | còn cách Target bao xa, bao giờ thi, việc chờ mình |
| Head / GĐCN / CX | xem HV có đúng đường không, ai đang giữ việc | như GVCN, thêm tên người đang giữ |

Đạt khi: so được Mock Test với bài trên lớp ở từng kỹ năng mà không đổi trang; kể được cả một lộ trình từ một bảng; mở lộ trình cũ thấy và sửa được như lộ trình đang học.

**Không làm:** không gộp nhiều lộ trình vào một dải thời gian; không so Mock Test với lần trước; không ghi "nghỉ n tuần"; không đưa phụ huynh ra đầu trang; không nhắc HV xong FT mà chưa thi thật; không dùng bố cục kiểu Gantt.

## 2. Phương án đã cân nhắc

| Phương án | Được | Mất | Kết quả |
|---|---|---|---|
| A: mỗi kỹ năng một khối kể bằng câu | dễ hiểu nhất với người mới | dài, nhiều chữ | bỏ |
| B: mỗi đợt Mock Test một chặng | hợp lúc họp sau Mock Test | chậm khi ghi bài hằng ngày | bỏ |
| **C: đầu trang gọn, bảng kỹ năng bên trái, biểu đồ hai đường bên phải, Hành trình là tab riêng** | nhanh khi dùng hằng ngày, đủ khi cần xem kĩ | phải dựng biểu đồ mới | **chủ SP chọn** |

## 3. Khung trang

Thứ tự từ trên xuống. Mọi khối thuộc về MỘT lộ trình (lộ trình đang chọn ở hàng tab).

| # | Khối | Nội dung | Khi nào khác đi | Thay cho phần nào hiện nay |
|---|---|---|---|---|
| 1 | Đầu trang | Quay lại · tên HV · ‹ n/N › · `Ghi tiến độ` (vai có quyền ghi) · **`+ Task` = nút chính** · ⋯ | chip trạng thái cạnh tên giữ như nay (Tạm dừng, Kết thúc, Lớp cũ · chỉ xem, Sắp vào…) | `header` của `StudentDetailPage` |
| 2 | Hàng lộ trình | mỗi lộ trình một tab: tên, một dòng kết quả; lộ trình cũ còn Case thì ghi "n Case mở" | quá bề ngang thì cuộn trong hàng, tab đang chọn luôn trong tầm nhìn | chọn lộ trình + `CacLoTrinh` |
| 3 | Thông tin chung | Lớp · GVCN · TVV · Ý thức · thời gian · nút Liên hệ | không có dòng nào về phụ huynh; số điện thoại nằm trong Liên hệ | `DongThongTin`, `DongLienHe` |
| 4 | Overall | số to nhất trang, nguồn (Mock Test n, tuần), Kỳ vọng, Thiếu nhiều nhất | thiếu kỹ năng: số + "3/4 kỹ năng", không so (N13); chưa có điểm: Đầu vào | ô điểm to |
| 5 | Đường tới Target | Đầu vào → từng MT → Target; đã qua nét liền, chưa tới nét đứt; Dự kiến thi | xếp theo ngày; > 8 mốc thì thu gọn chữ; thi thật là thoi trắng; đã thi mà chưa có / chưa đủ điểm: thoi rỗng, "Chưa có điểm" / "Chưa đủ điểm" | – (mới) |
| 6 | Cần chú ý | việc của HV này đang chờ + mọi Case đang làm (kể cả ở lộ trình cũ), mỗi dòng: việc, người giữ, hạn, một nút; hạn hôm nay / mai vàng, quá hạn đỏ; người không làm được việc đó thì nút là "Xem" | không có việc: không vẽ khối rỗng | thanh Việc cần làm |
| 7 | Ba tab | Học thuật · Ý thức & Phối hợp · Hành trình | nhớ qua `?tab=` như nay | giữ |

### 3a. Tab Học thuật
- **Điểm từng kỹ năng**, công tắc Biểu đồ / Bảng.
  - Trái: mỗi kỹ năng một dòng, ba Mock Test gần nhất, chênh so với kỳ vọng, bài lớp mới nhất. Bấm dòng để đổi biểu đồ. Mở ra chọn sẵn: GV = môn mình dạy; vai khác = kỹ năng thiếu nhiều nhất.
  - Phải: hai đường, hồng = Mock Test, xanh = trên lớp (bài ghi band; bài L / R chấm trên 40 câu đặt theo bảng quy đổi, chữ vẫn ghi số câu, N379); vạch ngắn = kỳ vọng của đợt, nét đứt = Target; hai làn dưới: bài trên lớp và Case theo tuần. `3 tháng / Toàn bộ`.
  - Bảng: mỗi lần đo một hàng, cột Overall có nền, dòng nhỏ dưới điểm là bài trên lớp cùng đợt.
- Dưới biểu đồ: nhận xét của lần đo đang chọn, hiện sẵn, không phải bấm.
- **Case** của kỹ năng đang chọn: Tuần · Nguyên nhân · Phương án · Kết quả · Người làm · Mở (khung Case đang có, không vẽ lại). Case đang làm: Kết quả ghi "Chưa có", điểm lúc mở nằm dưới Nguyên nhân.
- **Tiến độ trên lớp**: tên bài, điểm, nhận xét rút gọn, bấm để mở; sửa và xoá tại chỗ như nay, chỉ hiện với người ghi được kỹ năng đó (N263, cờ `sua` từng dòng của máy chủ).

### 3b. Tab Ý thức & Phối hợp
Cấp bậc · Vi phạm đang chờ · Lịch sử vi phạm · Phối hợp. Xử lý và Ghi kết quả mở khung bên phải đang có. Không đổi luật.

### 3c. Tab Hành trình
Một bảng, mỗi Mock Test một hàng, mới ở trên, Đầu vào ở dưới cùng.

| Cột | Ghi gì |
|---|---|
| Mock Test | tên, tuần, mũi tên mở nhận xét của đợt |
| Overall | số to, dải nền suốt cột |
| Từng kỹ năng | số; dưới kỳ vọng thì ô nền đỏ; vắng, huỷ ghi chữ nhạt |
| Case | kỹ năng · phương án · trạng thái, xếp ở Mock Test làm mở Case; hàng mới nhất còn đỏ vì Case mở từ đợt trước thì thêm dòng nhỏ "Writing Task 2: đang làm từ W1 SEP" |
| Ý thức | mức và ngày · chuyện gì |

Hàng Thi thật nằm trên cùng, nền sáng hơn (chưa thi: "Dự kiến thi"). Vào lớp / chuyển lớp là một hàng mảnh. Nút Tổng kết ở đầu bảng.

### 3d. Khung thi thật (một khung bên phải, hiện dần)
1. **Nhập điểm:** Ngày thi, L R W S, Overall tự tính ngay khi gõ, ô Không thi; các Mock Test ngay dưới để đối chiếu. Thiếu điểm vẫn lưu được, ghi "Còn thiếu …", chưa mở bước 3. RF điền sẵn điểm lần trước cho kỹ năng không thi lại. "Điền điểm" mở thẳng ô còn thiếu, con trỏ nằm sẵn ở đó. Ô sai viền đỏ, chữ đã gõ còn nguyên. Chọn Không thi thì ẩn Ngày thi.
2. **Tổng kết:** Target → Thi thật → Đạt / Chưa đạt; mọi lần đo trong một bảng, tăng so với đầu vào; Lớp, GVCN, Case, Ý thức.
3. **Bước tiếp:** Lộ trình mới (LT1 / LT2 / RF / Khác) · Học tiếp lộ trình này · Kết thúc. Có nhãn Gợi ý, không chọn sẵn; chọn xong mới hiện ô cần điền; nút chân ghi đúng việc sẽ làm ("Mở Fast Track LT2"). RF chọn sẵn kỹ năng dưới Target, trừ khi cả bốn đều dưới. Thi tiếp nhận ngày hoặc tháng (N126 ⑫). Đóng khung rồi mở lại vẫn còn lựa chọn đang dở.

Mở được từ: Cần chú ý, hàng Thi thật, khối Thi thật, nút Tổng kết. Lưu xong có Hoàn tác, trả lại cả Case vừa tự đóng. Đổi bước tiếp sau khi đã chọn: nút Đổi trong cùng khung, có dòng "<lộ trình> đang học sẽ bỏ" và nút Thôi.

## 4. Lộ trình cũ
Bấm tab lộ trình cũ thì cả trang thành lộ trình đó, cùng khung, cùng thứ tự; tab ghi kết quả thay cho "Đang học". Ô nào vai này sửa được thì sửa tại chỗ. Ghi thêm vào lộ trình cũ luôn có dòng "Ghi vào <tên lộ trình>, lộ trình đã xong".

## 5. Trạng thái phải vẽ
Đang tải · lỗi tải (giữ đầu trang, thử lại) · HV mới vào chưa có điểm · một Mock Test · 10 Mock Test, 7 lộ trình · vắng / huỷ kỹ năng · khoá thường (thang %, không có Target band) · KET / PET · vừa thi chưa điểm · có điểm chờ bước tiếp · đã kết thúc · tạm dừng · hồ sơ chỉ xem · tên và mô tả rất dài.

## 6. Quyền (theo luật đang có, trang chỉ hiện đúng cờ máy chủ)
- Nhập điểm thi thật khi lộ trình chưa đóng: như nay (`coTheNhapThiThat`), gồm GVCN, TVV, Head. Chọn bước tiếp: QL và phía TVV; GVCN thấy "Chờ <tên TVV> chọn"; GV bộ môn không thấy khối này.
- Lộ trình cũ: theo N363. TVV, CX, Lead TVV vẫn sửa được điểm thi thật; mở thêm cho GV bộ môn lớp cũ. Dùng cờ của Đợt 13, trang không tự tính quyền.

## 7. Thao tác đang có, giữ đủ
| Trước | Sau |
|---|---|
| + Task | nút chính đầu trang |
| Ghi tiến độ trong thẻ Tiến độ | nút đầu trang và trong thẻ |
| ⋯: Sửa thông tin, Cuối khoá, Lịch MT, Bước tiếp, Chuyển lớp, Đề xuất chuyển lớp, Kết quả thi thật, Tạm dừng / Kết thúc, Quay lại học, Đề xuất sửa, Lịch sử, Xoá, Hoàn tác | giữ nguyên trong ⋯ |
| Quay lại học là nút chính ở hồ sơ lưu trữ | giữ |
| ‹ › sang HV trước / sau của lớp | giữ |
| Báo cáo PH, xuất, mở phiếu Test từ điểm | giữ, đặt ở nhận xét của lần đo |
| Các dải Chờ duyệt, Tạm dừng, Sắp chuyển lớp | giữ, nằm giữa đầu trang và hàng lộ trình |
| Địa chỉ `?tab= ?loTrinh= ?dot= ?kn= ?buoc-tiep=` | giữ, để chuông và Công việc mở đúng chỗ |

## 8. Hình ảnh
| Điểm chính | Tối | Sáng (đề xuất, mockup chỉ vẽ tối) |
|---|---|---|
| Mock Test | `#ee6aa2` | `#d6337c` (4,5 : 1 trên trắng; hồng tối chỉ 2,9 : 1) |
| Trên lớp | `#5aa5e0` | `#2f7fc0` (4,3 : 1; xanh tối chỉ 2,7 : 1) |

Mười điểm hình ảnh để đồng bộ màn khác: N354. Hồng làm màu dữ liệu trái `DESIGN.md` V2 dòng 180 ("hồng chỉ để nhận diện"), nên sửa dòng đó trước khi code; giai đoạn này chỉ áp ở Hồ sơ HV (N362 mục 1).
Phông Be Vietnam Pro + số Inter giữ nguyên. Khổ 1440, xem lại 1280.

## 9. Ranh giới UI và logic

> PTA đã trả lời mục 9 và 10 ở `ke-hoach.md` cạnh tệp này (N373). Trái nhau thì theo `ke-hoach.md`.
Phiên này chỉ làm giao diện. Những điều dưới đây PTA xác nhận dữ liệu có đủ hay phải thêm ở máy chủ:

| Cần | Hiện có | Hỏi PTA |
|---|---|---|
| Biểu đồ hai đường + hai làn | lượt MT của lộ trình trong `/students/:id`; bài lớp ở `/students/:id/bai-tren-lop` | có đủ kỳ vọng từng đợt, bài của lộ trình cũ không |
| Bảng Hành trình | `/students/:id/hanh-trinh?giai-doan=` trả theo GIAI ĐOẠN (lớp thường, FT), không theo từng lộ trình (đã đọc code) | cần dữ liệu cắt đúng MỘT lộ trình: Case, Ý thức, lớp theo đợt |
| Cần chú ý | `/my-work`, `sauThi`, `yThuc` | một nguồn cho cả việc của người khác (Head cần thấy ai giữ) |
| Overall tự tính khi gõ | web đã có `roundToHalf` (ô Điểm đầu vào) và `PanelSauThi` | dùng lại đúng hàm đó, không viết hàm thứ hai |
| Hoàn tác bước tiếp kèm Case | `/cycles/:id/lo-trinh/hoan-tac`, `/buoc-tiep/hoan-tac-doi-lop` | đã trả lại Case tự đóng chưa (chưa đọc hết code) |

Tốc độ: mở trang không thêm quá một request so với nay; tab Hành trình và bài lớp tải khi mở, bài lớp tải trước như nay.

## 10. Rà lần cuối bằng góc nhìn người dùng (23/12 chiều)
Hai lượt bấm thử (GVCN + GV bộ môn · TVV + Head), 1440 và 1280, đủ 6 HV mẫu. Không vai nào gặp lỗi chặn việc, không tràn chữ.

**Đã sửa vào v57:** những chỗ in ở mục 3 (mốc thi chưa đủ điểm, hạn quá đỏ, Case đang làm luôn có ở Cần chú ý, nút Xem, "Điền điểm", ô sai viền đỏ, giữ lựa chọn dở, Đổi / Thôi), thêm:
- Tab lộ trình ghi "Đã thi 12/09/26, thiếu Speaking"; cột Kiểu ghi "3/4 kỹ năng".
- Liên hệ PH: chọn "Đã báo PH" mà để trống thì báo "Còn thiếu Kết quả" (như web); không có lựa chọn "Chưa liên hệ được" (N100 đã bỏ, N373): chưa gọi được thì ghi vào Kết quả, việc vẫn mở.
- Xử lý vi phạm: "Mô tả cho TVV" và "Lý do" giữ chữ riêng, đổi qua lại không mất.
- Ô viết tay ở đầu trang lộ trình cũ tên "Nhận xét cuối", để không trùng nút Tổng kết.
- Nhận xét của Mock Test ghi rõ kỹ năng nào chưa có; Overall thiếu kỹ năng không tô đỏ.
- Bấm Tab không ra ngoài khung đang mở.

**Kiểm:** phép kiểm luồng 57/57 và 44/44; 12/12 ở 1440 và 1280; 859 chỗ mở Case; 0 dấu trên biểu đồ bị che; máy kiểm 0 phải sửa. Mockup dùng dữ liệu bịa, chưa thử dữ liệu thật.

**Không sửa, chuyển PTA** (luật hoặc luồng việc):
1. Đổi bước tiếp khi lộ trình mới đã học vài tuần: bỏ hẳn, lưu lại hay chặn. Mockup chỉ báo trước.
2. Target mới thấp hơn điểm đã đạt: có nhắc không. Mockup không nhắc.
3. "Chưa liên hệ được" có lưu từng lần gọi ở máy chủ không; hạn có dời không.
4. Việc "Trao đổi với PH" chỉ TVV thấy ở Cần chú ý; GVCN, Head có cần biết việc đang chờ TVV không. Mockup theo lời chủ SP "không cần về phụ huynh".
5. "Nhận xét cuối" gắn vào trường nào đang có; không có thì bỏ ô này.

## 11. Đề nghị chia phần (PTA quyết)
Mỗi phần mở lên xem được riêng; phần 1 trước, các phần sau đổi chỗ được.

| # | Phần | Khối | Chờ máy chủ |
|---|---|---|---|
| 1 | Màu và khung trang | `DESIGN.md` V2 dòng 180, token `--mt` / `--lop` hai chế độ; đầu trang, hàng lộ trình, thông tin chung, ba tab | không |
| 2 | Số đầu trang | Overall, Đường tới Target, Cần chú ý | nguồn Cần chú ý |
| 3 | Điểm từng kỹ năng | bảng kỹ năng + biểu đồ hai đường + kiểu Bảng + nhận xét lần đo | kỳ vọng từng đợt, bài lớp của lộ trình cũ |
| 4 | Case và Tiến độ trên lớp | hai khối dưới biểu đồ | không |
| 5 | Hành trình | bảng theo Mock Test | dữ liệu cắt đúng một lộ trình |
| 6 | Khung thi thật | nhập điểm, tổng kết, bước tiếp | Hoàn tác trả lại Case |
| 7 | Ý thức & Phối hợp, Liên hệ | xếp lại khối đang có | không |
| 8 | Lộ trình cũ và các trạng thái ở mục 5 | chạy lại phần 1–7 với lộ trình đã đóng | cờ quyền Đợt 13 |

## 12. Xong khi
Ảnh cặp mockup | web từng trạng thái ở mục 5, 1440 và 1280 · mọi thao tác mục 7 bấm được · máy kiểm 0 phải sửa · một lượt bấm thử theo vai ở cuối nhánh.
