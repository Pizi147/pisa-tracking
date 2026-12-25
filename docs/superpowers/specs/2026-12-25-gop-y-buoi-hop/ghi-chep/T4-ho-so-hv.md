# T4 · Hồ sơ HV (mục 6 lời mới, câu cũ 18 và 20)

> Ghi chép đọc mã và đếm, 25/12 tối. Trái `../luat-moi.md` thì `luat-moi.md` thắng. Đã bị thay: tuyến đang chạy có mốc ngay ở Hành trình; tên hai tab đúng chữ là "Ý thức - Vi phạm", "Tình hình học tập - SOS".

Chỉ đọc mã ở main và bản chép dữ liệu 24/12. Không chạy phép kiểm, không mở web. Chỗ nào chưa kiểm có ghi "chưa kiểm".

**Lưu ý trạng thái web:** web đang chạy là bản #3460. Ba thứ đã ở main nhưng CHƯA lên web: bỏ tab Hành trình (#3476), GV thấy việc Trao đổi với PH của TVV và đổi tên trang danh sách (#3511), PA ghi kết quả 4 tuần (#3510). Vậy chủ SP đang nhìn thấy tab Hành trình CŨ khi viết 6g.

## 1. Đang chạy thế nào

| Mục | Nay | Bằng chứng | Lên web |
|---|---|---|---|
| 6a khung số | Có Overall, Kỳ vọng, Thiếu nhiều nhất, đường tới Target. Không có ô SOS, không có ô PA | `StudentDetailPage.tsx:531`; mockup `thiet-ke/v74/y/4-ho-so.js:67` | mockup duyệt, chưa code |
| 6a Ý thức | Là một chữ bấm được ở dòng thông tin (bậc, WL đỏ, "Dự kiến", không có gì thì "Tốt"), không nằm trong khung số | `DauHoSo.tsx:86-91`; dữ liệu nạp sẵn `StudentDetailPage.tsx:349-350` | đang trên web |
| 6a số PA | `activeInterventions` cộng cả PA đã xong, không dùng được | `profile.ts:1134` | đang trên web |
| 6b hàng người | Chỉ GVCN rồi TVV. Không có GV từng kỹ năng, máy chủ chưa trả | `DauHoSo.tsx:84-85`; `profile.ts:629-633` chỉ đọc GVCN | đang trên web |
| 6c việc | Khối "Cần chú ý" vẽ cả việc của mình lẫn "người khác" cho mọi vai, thêm Case mở của người khác. 4 dòng rồi "n việc nữa" | `viecHocVien.ts:120, 145-250`; `CanChuY.tsx:36-83` | đang trên web |
| 6c GV thấy việc PH của TVV | GV đang dạy lớp đọc đủ, chỉ xem | `viecHocVien.ts:93-94`; `baoPhTvv.ts:1271-1281` | ở main, chưa lên web |
| 6d Quay lại | Về NGUỒN ĐẦU (Công việc, chuông, danh sách…). Mở link thẳng thì về Danh sách học sinh | `ThanhTruocSau.tsx:30-36`; `quayLai.ts:83-84`; `StudentDetailPage.tsx:396` | đang trên web |
| 6e tab | Hai tab: Học thuật; Ý thức & Phối hợp. Tab sau có sẵn hai tab con "Vi phạm / Nhắc nhở" và "Tình hình học tập" (Phối hợp SOS nằm trong đó) | `hoSoHocVien.ts:24-32`; `StudentYThucSection.tsx:141, 321-323` | đang trên web (còn tab Hành trình cũ) |
| 6e HS Lớp | Một tab "Ý thức", cùng kiểu hai tab con | `hocVienLop.ts:756-759`; `ClassYThucCard.tsx:66` | đang trên web |
| 6f đổi lớp cùng lộ trình | Dải "Sắp chuyển / Đã chuyển" lúc đang chuyển; sau đó chỉ còn trong khối gập "Lớp đã học" cuối tab Học thuật, có nút "Đọc bàn giao" mở panel ngay ở Hồ sơ HV | `StudentDetailPage.tsx:494, 613, 661`; `ChuongLop.tsx:176-182`; `banGiao.ts:284` | khối gập ở main, chưa lên web |
| 6g hành trình | Tab đã bỏ. Đường máy chủ còn nguyên: lộ trình, lượt test + điểm, Case, PA, lớp + GVCN, lệnh chuyển, tạm dừng. Chưa có xử lý vi phạm, trao đổi PH, đổi Target | `hanhTrinh.ts:27-41`; `routes/index.ts:3658` | web còn bản cũ |
| Hàng lộ trình | Mỗi lộ trình một tab trên cùng, bấm là đổi cả trang | `hoSo/HangLoTrinh.tsx:33` | đang trên web |

## 2. Luật vướng

| Mã | Ý | Trái thế nào | Lời mới đủ thay? |
|---|---|---|---|
| N454 (25/12 sáng) | Bỏ hẳn trang con Hành trình | 6g bảo làm lại, gọn hơn | Đủ về việc CÓ làm; chưa nói đặt ở đâu → câu T4-1 |
| N473 (25/12 trưa) | GV thấy việc Trao đổi với PH của TVV ở Hồ sơ HV | 6c: khối Công việc chỉ hiện việc người đó phụ trách | Đủ cho riêng khối này. Vẫn thấy ở tuyến, panel việc, tab Tình hình học tập – SOS, nên ý buổi trưa không mất |
| N354, N373 ⑤ | Khối Cần chú ý hiện việc của mình rồi việc người khác | 6c bỏ phần người khác với GVBM, TVV | Đủ |
| K4, B9 | Quay lại về đúng nguồn | 6d: ở Hồ sơ HV luôn về Hồ sơ Lớp | Đủ, là ngoại lệ RIÊNG cho Hồ sơ HV. Trang khác giữ K4 |
| N115, N116, N280, N289 | Giữ khung tab Ý thức & Phối hợp, hai tab con | 6e tách hẳn hai tab | Đủ cho cách chia tab. Nội dung bên trong giữ |
| N379 | Đầu hồ sơ theo sát mockup v57 | 6a, 6b đổi khung số và hàng người | Đủ |
| N57, N63 ⑤ | BPXL không thấy Case, PA, Ý thức | Khung số, timeline, tab mới phải chừa | Không đổi, phải giữ |
| N412 | Ghi chú chỉ TVV thấy | Timeline và hàng người không được để lộ | Không đổi, phải giữ |
| N226 ④ | Việc tự giao cho mình: người khác không thấy | GVCN, lãnh đạo "thấy hết" | Không đổi: "hết" không gồm việc riêng của người khác |
| N48, N71, N261 | GV lớp cũ còn đọc; bàn giao đúng lớp | 6f mở panel cho cả GV lớp mới | Không trái |
| N46 | Lộ trình có kết quả thi thật thì hết việc | Khối Công việc rỗng, ẩn khối | Không trái |

## 3. Phương án (tả đủ để vẽ)

**3.1 Khung số (6a).** Một thẻ, ba khối ngang ngăn bằng vạch dọc mờ 1 px, cao khoảng 60 % thẻ, không nền riêng:
- Khối 1, rộng nhất: Overall (số to, tên lượt nhỏ ở dưới, bấm mở Phiếu MT) · Kỳ vọng · Còn tới Target · Thiếu nhiều nhất (tên kỹ năng + số thiếu). Đường tới Target nằm dưới khối này.
- Khối 2: ô **SOS** ("SOS 2", dưới ghi "MT1", bấm mở tuyến SOS) và ô **PA** ("3 đang chạy", dưới ghi "1 chờ chọn", bấm mở hộp nhỏ ngay dưới nút, mỗi PA một dòng: kỹ năng, tên PA, người giữ, hạn). Số đếm từ PA đang chạy của Case đang mở.
- Khối 3: **Ý thức** ("WL 2" đỏ / "REPORT 1" / "Tốt"), dòng dưới "2 vi phạm chờ xử lý" hoặc "Dự kiến REPORT 2" khi đang chờ Head. Bấm sang tab Ý thức – Vi phạm.
- Khối 2 rỗng thì bỏ cả khối và vạch của nó, khối 1 giãn ra. Dòng thông tin phía trên bỏ chữ Ý thức.
- Lộ trình cũ: chỉ khối Điểm và kết quả, không SOS, PA, Ý thức (ba thứ đó nói về hôm nay).

**3.2 Hàng người (6b).** Một hàng: `TVV [tên]` | vạch mờ | `L [GV 1] · R [GV 1] · W1 [GV 2] · W2 [GV 3] · S [GV 4]`.
- Một GV dạy nhiều kỹ năng thì gộp: "L R [GV 1]". W1 và W2 cùng người thì ghi "W". GVCN có chữ "GVCN" nhỏ sau tên và đứng đầu nhóm GV.
- Kỹ năng chưa có GV: "S chưa có GV", màu cảnh báo. HV chưa có TVV: "TVV chưa có".
- Lớp thường: theo đúng môn của lớp. GVCN không dạy môn nào thì vẫn hiện "[GV] GVCN" (nay không lớp nào như vậy).
- Hàng dưới, chữ nhỏ hơn: Lớp › · Môn học · Dự kiến thi · Liên hệ. Lộ trình cũ: bỏ hàng GV kỹ năng, giữ lớp và GVCN lúc đó.

**3.3 Khối Công việc (6c).** Tên "Công việc", chỗ của "Cần chú ý".
- GVBM, TVV, Admin, BPXL: chỉ việc mình phụ trách, một danh sách, không nhóm, không có việc thì ẩn cả khối.
- GVCN: nhóm "Của bạn" trên cùng (gồm cả phần GVCN dạy môn), rồi "GVBM" (mỗi dòng ghi tên GV), rồi "TVV". Nhóm 2, 3 chữ nhạt hơn, nút "Xem". Nhóm trống không hiện. "Của bạn" luôn mở đủ, hai nhóm sau hiện 3 dòng rồi "n việc nữa".
- Head, GĐCN, Quản trị, CX: "Của bạn" (nếu có), rồi GVCN, GVBM, TVV. Lead TVV: như vậy với HV của nhóm mình.
- Lọc ở máy chủ, không chỉ ẩn ở màn. Case mở của người khác không còn thành dòng ở đây, vẫn xem đủ trong khối Case & PA.

**3.4 Quay lại (6d).** Nút đầu trang luôn là "‹ [mã lớp]", về Hồ sơ Lớp, đúng tab con và chỗ cuộn đã xem nếu vừa từ đó sang.

| Trường hợp | Về đâu |
|---|---|
| Đang học, vào từ Công việc / chuông / tìm kiếm / link | Hồ sơ Lớp đang học |
| Đang xem lộ trình cũ | Vẫn lớp đang học |
| Tạm dừng | Lớp đang giữ chỗ (mã đã có: `StudentDetailPage.tsx:260-261`) |
| Đã kết thúc học | Lớp cuối cùng |
| Người xem không mở được lớp đó (quyền lớp cũ, lớp sắp vào) | Lớp mà người đó có quyền; không có thì Danh sách Học viên |
| Không còn lớp nào | Danh sách Học viên |

Nút lùi của trình duyệt giữ như nay, về đúng Công việc và chỗ cũ. Bỏ menu "Các bước (n)" ở Hồ sơ HV. Trang Hồ sơ Lớp không được nhận Hồ sơ HV làm "nguồn" (xem lỗ hổng 1).

**3.5 Tab (6e).** Học thuật · Ý thức – Vi phạm · Tình hình học tập – SOS · Hành trình. 
- Ý thức – Vi phạm: Cấp bậc, Đang chờ, Lịch sử (đúng tab con thứ nhất nay).
- Tình hình học tập – SOS: Tình hình GV và TVV hỏi / báo, Phối hợp SOS từng lượt + Tuyến (đúng tab con thứ hai nay).
- Bỏ hàng tab con. Số việc chờ của mỗi tab con chuyển lên tab.
- Hồ sơ Lớp tách y như vậy để hai trang khớp tên.
- Link cũ `?tab=y-thuc&sub=phoi-hop|tinh-hinh` mở tab mới thứ ba; `?tab=y-thuc` mở tab thứ hai. BPXL chỉ có Học thuật, Tình hình học tập – SOS (phần Phối hợp) và Hành trình.

**3.6 Đổi lớp cùng lộ trình (6f).** Ngay sau mã lớp ở đầu trang: "FT 24 › từ FT 21". "từ FT 21" chữ nhạt, bấm mở panel bàn giao đủ (từng môn, nhận xét chung, người xác nhận) tại chỗ. Đổi hai lần trở lên: "từ FT 21, FT 18", mỗi mã một phiếu. Là một mốc trên timeline, bấm ra cùng panel. Người không được đọc phiếu, hoặc lệnh không có phiếu: chữ thường, không bấm được. Lên khoá, sang FT là lộ trình khác nên không vào đây.

**3.7 Timeline (6g).** Mỗi lộ trình một timeline, đi theo tab lộ trình đang chọn. Dọc, mới nhất ở trên.
- Cột trái: tuần (`W2 OCT`). Giữa: vạch và chấm. Phải: tên sự kiện + một dòng phụ (≤ 1 dòng).
- Chia giai đoạn bằng test: đầu mỗi giai đoạn là dòng lớn "MT2 · 5.0 · còn 1.5" (lớp thường: "Giữa khoá · 62 %"); các việc xảy ra từ test đó tới test sau nằm dưới. Trên cùng "Sắp tới": test kế và ngày dự kiến thi. Dưới cùng "Bắt đầu lộ trình" (MT0, Target, lớp).
- Bốn loại, bốn chấm: Test · SOS và Case · Ý thức và PH · Lớp và lộ trình.
- Có: test có điểm · SOS + các Case của cùng lượt gộp MỘT dòng ("SOS 2, mở 3 Case: L, W1, S") · Case xong (cùng ngày gộp) · xử lý vi phạm (từ REPORT / WL) · trao đổi PH đã xong · đổi lớp · tạm dừng, quay lại · đổi Target · thi thật và kết quả.
- Không: từng kỳ kết quả PA, nhắc nhở, xếp / dời lịch, sửa thông tin, việc đang mở (đã có khối Công việc). **[ĐÃ THAY: T9: tuyến đang chạy có mốc ngay]**
- Bấm: test mở Phiếu MT, SOS / PH mở panel việc + Tuyến, Case mở Case, xử lý mở panel xử lý, đổi lớp mở bàn giao. Tất cả tại chỗ, đóng lại đúng chỗ cuộn.
- Không cần bộ lọc: trung bình 3 dòng một lộ trình, nhiều nhất 20.
- Thay khối gập "Lớp đã học".

## 4. Từng vai thấy gì

| Vai | Khung số | Công việc | Tab | Timeline |
|---|---|---|---|---|
| GVBM | Đủ ba khối | Chỉ của mình | Đủ | Đủ |
| GVCN | Đủ | Của bạn → GVBM → TVV | Đủ | Đủ |
| TVV | Đủ, thêm Ghi chú riêng | Chỉ của mình | Đủ | Đủ |
| Lead TVV, Head, GĐCN, CX, Quản trị | Đủ | Tất cả, theo người | Đủ | Đủ |
| Admin | Đủ | Chỉ của mình | Đủ | Đủ |
| BPXL | Điểm và SOS, không PA, không Ý thức | Chỉ của mình | Không có Ý thức – Vi phạm | Test, SOS (không tên Case), lớp, tạm dừng, thi thật |
| GV lớp cũ (30 ngày) | Đủ, chỉ đọc | Việc còn nợ của mình | Đủ, chỉ đọc | Đủ |

## 5. Lỗ hổng logic và cách bịt

1. **Quay lại vòng tròn.** Mở link Hồ sơ HV → "‹ lớp" → ở Hồ sơ Lớp nút lại chỉ về Hồ sơ HV vừa rời, bấm mãi không thoát. Bịt: đi bằng nút này dùng kiểu "về trang cha" đã có (`lib/quayLai.ts` `useVe`, cờ `veCha`), không ghi HV làm nguồn.
2. **403 khi về lớp.** GV lớp cũ hoặc người theo dõi không mở được lớp HV đang học. Bịt: máy chủ trả sẵn "lớp để về" theo quyền (đã có `moLop`, `profile.ts:922`).
3. **Đang làm dở ở Công việc mất chỗ.** Phần lớn việc mở bằng panel tại chỗ nên ít gặp; nút lùi trình duyệt vẫn về đúng dòng.
4. **GVCN thôi thấy ai đang giữ phần của mình?** Lớp chưa có GVCN (2 lớp) thì Head giữ: "Của bạn" của Head phải có các việc đó.
5. **GVBM mất tầm nhìn chung.** Bịt: số PA, SOS trong khung số và khối Case & PA vẫn cho xem hết; chỉ khối Công việc thu lại.
6. **SOS mới khi SOS cũ chưa xong.** Ô SOS ghi lượt đang theo dõi mới nhất, không cộng hai lượt. Theo mảng SOS / Case.
7. **Bàn giao cho BPXL.** Phiếu có Case, PA, Ý thức nên BPXL bị chặn (`banGiao.ts:102`): hiện chữ, không bấm.
8. **Đổi lớp chưa tới ngày.** Lệnh còn "chờ" (33 lệnh) không lên "từ FT 21"; vẫn ở dải "Sắp chuyển".
9. **Đổi lớp bị Hoàn tác.** Đọc từ lệnh đang có hiệu lực, không đọc nhật ký, nên tự mất khỏi đầu trang và timeline.
10. **Nhật ký có nhiều dòng rác và thiếu lộ trình** (ví dụ 2.280 dòng xếp lịch). Bịt: timeline đọc từ bảng gốc như đường hành trình nay, không đọc nhật ký.
11. **Trao đổi PH và lệnh chuyển không ghi thuộc lộ trình nào.** Xếp theo ngày bắt đầu lộ trình.
12. **Chuông và việc cũ trỏ tab cũ.** Giữ link cũ đổi sang tab mới (`duongHoSo.ts:124, 287, 292`).

## 6. Câu phải hỏi (1 câu)

**T4-1.** Timeline hành trình đặt ở đâu trong Hồ sơ HV? (a) Tab riêng "Hành trình", đứng cuối. (b) Khối cuối tab Học thuật, chỗ "Lớp đã học" nay. Khuyên (a): Học thuật đã có 6 khối, thêm nữa phải cuộn rất sâu; tab riêng bấm một lần là thấy. Phải hỏi vì sáng 25/12 bạn bảo bỏ hẳn trang con này.

**Câu cũ 18 (tên khối việc, ai thấy):** đã trả lời. Mockup v74 đặt tên "Công việc" và được duyệt; 6c nói rõ ai thấy gì.
**Câu cũ 20 (người theo dõi việc HV):** đã trả lời ở ý 9 buổi trưa: GVBM, GVCN, TVV, kèm Head và GĐCN. PTA thực hiện: tự điền, bỏ ra được, trừ việc tự giao cho mình.

## 7. PTA tự quyết
Ghi ở mục 3; các điểm chủ SP có thể không ngờ: GVBM thôi thấy việc Trao đổi PH của TVV trong khối Công việc (vẫn đọc ở tab thứ ba) · TVV thôi thấy việc GV · bỏ menu "Các bước" ở Hồ sơ HV · Hồ sơ Lớp cũng tách hai tab · khối "Lớp đã học" nhập vào timeline · BPXL không thấy Ý thức và PA.

## 8. Số đếm (bản chép 24/12, `q.py`)

| Số | Cách đếm |
|---|---|
| 734 HV đang học, mỗi HV đúng 1 lớp; 0 HV hai lớp; 0 HV đang học mà không lớp | `students.status='active'`, `enrollments.status='active'` |
| 86 HV tạm dừng, 134 đã kết thúc | `students.status` |
| 156 lần đổi lớp cùng lộ trình của 136 HV, trên 139 lộ trình (123 một lần, 15 hai lần, 1 ba lần) | `lenh_chuyen_lop` hướng chuyển lớp, đã chuyển; lộ trình theo ngày thi hành |
| 109 HV đang học có đổi lớp trong lộ trình hiện tại | như trên, lộ trình và HV active |
| 156 lần: 150 phiếu đã xác nhận, 137 có ghi từng môn, 1 không có gì | `xac_nhan_luc`, `ban_giao_mon` |
| Sự kiện timeline: trung bình 3,0, trung vị 2, 90 % dưới 7, nhiều nhất 20 mỗi lộ trình (1.220 lộ trình) | cộng 9 loại ở 3.7, gộp Case theo test; chưa tính thi thật |
| Nếu dùng nhật ký thô: trung bình 7,1, nhiều nhất 51 | `journey_events` có lộ trình |
| 705 HV một lộ trình, 232 hai, 17 ba | `learning_cycles` |
| 80 lớp: 76 đủ GV, 4 lớp FT thiếu (mỗi lớp 1 HV), 2 lớp không GVCN; 0 lớp GVCN không dạy môn | `teacher_assignments` active |
| 97 lượt GV dạy từ 2 môn trong một lớp (164 dạy một môn); 17 lớp W1 và W2 khác người; nhiều nhất 5 GV một lớp | như trên |
| 10 HV đang học chưa có TVV | `consultant_user_id` rỗng |

Chưa đếm: số HV đang có SOS ở lượt mới nhất (mức tính trong mã). Chưa kiểm: TVV đọc phiếu bàn giao có bị chặn ở trường hợp nào không.
