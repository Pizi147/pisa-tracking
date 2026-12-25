# T5 · Vi phạm (7a–7d, câu cũ 14–16)

> Ghi chép đọc mã và đếm, 25/12 tối. Trái `../luat-moi.md` thì `luat-moi.md` thắng. Đã bị thay: Không nâng bậc VP vẫn cần lý do và Head duyệt (câu 15); (N480 bỏ hẳn việc này) chỉ ghi nhận xong 3 ngày chưa xử lý thì TVV có việc nhắc nhở (câu 16).

Đọc mã trên main ngày 25/12. "Web" = bản đang chạy #3460. Số đếm lấy từ bản chép 25/12 01:47. Phần chưa mở màn thật ghi "chưa kiểm".

## 1. Đang chạy thế nào

**HS Lớp › Ý thức** (`web/src/modules/yThuc/ClassYThucCard.tsx`, `NhomYThucLop.tsx`)
- Hai tab con: "Vi phạm / Nhắc nhở" và "Tình hình học tập" (:485). Thanh: Tất cả / Việc của tôi (:489), tìm HV, "+ Vi phạm / Nhắc nhở" (:468), ⋯ Xác nhận / sửa cấp bậc, Chọn nhiều (:506–509).
- Thứ tự nhóm: "Chờ bạn (trao đổi với PH)" (:386) → "Chờ xử lý" (:537) → "Vi phạm đang chờ" (:545) → "Các HV khác" (:547).
- "Chờ xử lý": Học viên (tên, chip bậc, "Lịch sử · n") · Vi phạm (ngày, tên, môn, câu 3 vi phạm / 2 tuần) · Hạn · Chỉ ghi nhận / Xử lý. Không ghi ai ghi. Không ghi bậc kế.
- "Vi phạm đang chờ" trộn bốn thứ: đang chờ Head, TVV đang gọi PH, đã ghi nhận, nhắc nhở.
- Không có chỗ nào xem "ai đang mang bậc nào": bậc chỉ là chip cạnh tên. Lịch sử giấu sau từng tên HV (:322), không có lịch sử chung của lớp.

**HS HV › Ý thức** (`StudentYThucSection.tsx`): thẻ Cấp bậc, Vi phạm đang chờ (:358), Lịch sử vi phạm có lọc Vi phạm / Nhắc nhở (:371). Hộp vi phạm ở :407.

**Hộp vi phạm** (`ChiTietViPham.tsx`): mô tả, bằng chứng, lần xử lý, "Đã sửa n lần". Hàng nút :131–137.
- Nút "Xử lý" chỉ hiện khi vi phạm ĐÃ GHI NHẬN, không phải nhắc nhở, chưa rút, không Dừng, đúng lộ trình (`conXuLyDuoc` :35–36) và người xem được xử lý (`ClassYThucCard.tsx:578`, `StudentYThucSection.tsx:407`).
- Sửa, Xoá: người ghi, GVCN, Head (`server/src/yThuc/access.ts:138`). Trả lại: TVV, CX, Head (`traLai.ts:54`).

**Form ghi** (`RecordViolationPanel.tsx`): công tắc "Vi phạm / Chỉ nhắc nhở" (:342), Nhóm, Tên, Môn, Ngày, Mô tả. GVCN ghi cho một HV có thêm "Lưu và xử lý" (:304, :323). GVCN tự ghi thì tự thành "Đã ghi nhận" (`violations.ts:287`).

**Form Xử lý** (`XacNhanXuLyPanel.tsx:596–638`): Nâng 1 bậc · Không nâng · Vượt bậc · Ngoài thang. Ba cách sau bắt lý do và gửi Head duyệt (`xuLy.ts:1213`, `:1249–1254`). HV chưa có bậc thì "Không nâng" mờ (:598).

**Nhắc nhở nằm ngoài mọi luật:** máy chủ chỉ nạp `chi_nhac = 0` để tính bậc và mốc 3 / 2 tuần (`trangThai.ts:161`); lần xử lý phải có ít nhất một vi phạm thật (`xuLy.ts:94`, `:121`). Nhắc nhở ghi từ 20/12, sau 3 ngày tự thành việc TVV (`nhacNho.ts:20`).

**Tin cho TVV: đã có, đã trên web.** `nhacNho.ts:130` `tinViPhamTvv`: một lượt ghi = một tin cho mỗi TVV / lớp / người ghi. Tiêu đề "Vi phạm mới · [HV 1] · BTVN · [GV 1] ghi", nhiều HV thì "n HV". Bấm mở hồ sơ HV tab Ý thức, nhiều HV thì hồ sơ lớp tab Ý thức. Chưa có TVV thì tới Lead TVV rồi Head.

**Đã lên web chưa**

| Phần | Ở đâu |
|---|---|
| Tin vi phạm mới cho TVV, nhắc nhở thành việc TVV | đang trên web |
| Nút Xử lý cho vi phạm đã ghi nhận ở Lịch sử (N450) | ở main, chưa lên web |
| Quá 15 ngày vào Lịch sử, nhãn "Quá cũ" (N451) | ở main, chưa lên web |
| GVBM, GVCN, TVV theo dõi việc Xử lý vi phạm (N470, `theoDoiMacDinh.ts:21`) | ở main, chưa lên web |
| Một loại, đề xuất nâng bậc, "Không nâng bậc VP", nút Xử lý ở mọi vi phạm, bố cục mới | chưa có |

**Khung v74 ⑤ đã duyệt có gì:** một loại, form mở tại chỗ, nhãn "Chưa báo PH". Còn thiếu so với lời mới: ô đề xuất nâng bậc, tầng bậc, nút Xử lý ở mọi hộp; chữ vẫn là "Không nâng" (`thiet-ke/v74/y/5-vi-pham.js:26`, `:27`, `:141`, `:143`, `:145`, `:146`).

## 2. Luật vướng

| Mã | Ý ngắn | Vướng ở đâu | Lời mới đủ thay? |
|---|---|---|---|
| N301, N325, N384 | Nhắc nhở sau 3 ngày thành việc TVV | 7b bỏ loại; 7c "nhận thông báo… xử lý thành hẳn công việc nó sẽ khác" | Đủ **[ĐÃ THAY: câu 16]** |
| N450 | Nút Xử lý trừ nhắc nhở, chỉ khi đã ghi nhận | 7b: vi phạm nào cũng có | Đủ |
| N5, N278 | Không nâng: lý do + Head duyệt | 7c "kệ hắn"; buổi trưa "GVBM tự bàn với GVCN là không nâng" | Gần đủ, còn hỏi **[ĐÃ THAY: câu 15, GIỮ]** |
| N126 ⑲ | HV chưa có bậc thì Không nâng mờ | Khung v74 cho chọn | Đủ (đã duyệt v74) |
| N230 | Bỏ "Yêu cầu GVCN xử lý", muốn thì nói ngoài đời | Ô đề xuất nghe gần giống | Đủ, nếu ô chỉ là gợi ý, không sinh việc, không ép |
| N246 | 3 vi phạm / 2 tuần thì GVCN phải xử lý, ẩn "Chỉ ghi nhận" | 7c "xử lý hay không thì kệ hắn" | Chưa nói tới; giữ |
| N146 | Nâng lên WL phải có Thư WL | Không trái | Giữ |
| N302, N451 | Ghi nhận ở lại "đang chờ" tới 15 ngày | Bố cục mới phải có chỗ cho nó | Giữ |
| N61, N187 | TVV / CX / Head trả lại; ghi rõ "(Không nâng bậc)" | 7d cùng ý, đổi chữ | Đủ |
| N304, N203 | Lộ trình cũ chỉ xem | "Vi phạm nào cũng có nút Xử lý" | Giữ: ngoại lệ duy nhất cùng vi phạm đã xoá |

## 3. Phương án đủ để vẽ

### 3a. HS Lớp: bốn tầng (7a)
Đầu trang: Tất cả / Việc của tôi · Tìm HV · "+ Vi phạm" · ⋯ như cũ. Mỗi tầng có tên và số HV; tầng rỗng thì không hiện. Nền và cỡ chữ giảm dần từ tầng 1 xuống 4.

1. **Cần xử lý** (nổi nhất). Mỗi HV một dòng: Học viên · Vi phạm (tên, môn, ngày; dòng phụ "[GV 1] ghi") · dấu "Đề xuất nâng bậc" nếu có · Bậc ("WL1 → RP 2.1") · Hạn · nút Chỉ ghi nhận, Xử lý. Đủ 3 / 2 tuần: câu "3 vi phạm trong 2 tuần", chỉ còn nút Xử lý. Xếp: quá hạn, đủ 3, có đề xuất, rồi hạn gần.
2. **Đang chờ.** Học viên · Vi phạm · Cách xử lý (bậc, hoặc "Không nâng bậc VP") · Đang ở ai ("Head duyệt", "TVV gọi PH", "Họp") · Hạn. Vi phạm đã ghi nhận trong 15 ngày xếp cuối tầng, ghi "Đã ghi nhận · Chưa báo PH", không hạn. Dòng tới lượt người xem thì lên đầu, có nút của bước đó.
3. **Bậc của HV.** Học viên · Bậc nay · Bậc kế · Lần gần nhất (ngày, vi phạm) · PH (ngày đã báo / chưa). Bậc cao lên trước. Cuối tầng một dòng "n HV chưa có bậc", bấm mở ra.
4. **Lịch sử.** Cả lớp, mới lên trước: Ngày · Học viên · Vi phạm · Người ghi · Kết quả · PH. 10 dòng + "Xem thêm"; lọc theo Nhóm. Mỗi vi phạm một dòng để bấm đúng vi phạm; cùng một lần xử lý thì kết quả ghi giống nhau. Tìm HV ở đầu trang lọc cả bốn tầng.

Một HV có thể ở tầng 1 và tầng 3 (việc và bậc là hai điều khác nhau), nhưng một vi phạm chỉ ở đúng một trong ba tầng 1, 2, 4.

### 3b. Hộp vi phạm: mọi trạng thái (7b)
Thứ tự trong hộp: tên + trạng thái · ngày, môn, người ghi · đề xuất nâng bậc · mô tả · bằng chứng · lần xử lý (bậc, ai, ngày, PH đã báo chưa) · hàng nút.

| Trạng thái | Nay | Mới: nút chính (GVCN, Head, người được giao) |
|---|---|---|
| Chờ, quá hạn, phải xử lý | không nút | **Xử lý** → form tại chỗ, tích sẵn; phụ: Chỉ ghi nhận |
| Đã ghi nhận trong 15 ngày | Xử lý | **Xử lý** |
| Quá cũ (hơn 15 ngày) | Xử lý | **Xử lý**, chỉ tích đúng vi phạm này (N451) |
| Nhắc nhở cũ | không nút | **Xử lý**; lưu xử lý thì thành vi phạm thường |
| Không xử lý (cũ) | không nút | **Xử lý** |
| Chờ Head duyệt | link lần xử lý | **Xử lý** → mở đề xuất đang chờ (sửa, rút) |
| Đã xử lý | link lần xử lý | **Xử lý** → mở đúng lần cũ để sửa |
| Bị trả lại | dải trả lại | **Xử lý** như trạng thái gốc, giữ dải trả lại |
| Lần xử lý đã thu hồi | về hàng chờ / ghi nhận | **Xử lý** → lần mới; lần cũ vẫn Khôi phục được |
| Đã rút, Dừng (Lưu trữ) | không nút | **Xử lý** nếu HV đang học (máy chủ nay chặn nhắc nhở đã rút, `xuLy.ts:101`) |
| Đã xoá | Khôi phục | Khôi phục |
| Lộ trình cũ | chỉ xem | Không nút, chữ "Lộ trình cũ" |

**Vì sao "đã xử lý" mở lại lần cũ:** máy chủ chặn đưa vi phạm đã xử lý vào lần thứ hai (`xuLy.ts:117`). Tạo lần mới từ cùng vi phạm làm HV lên hai bậc cho một lỗi. Lần cũ nay đã sửa được vi phạm vào / ra, đổi bậc, thu hồi, khôi phục (`XuLyDaXong.tsx:113–140`, `xuLy.ts:1502`, `:1613`). Muốn xử lý tiếp thì ghi vi phạm mới.

GVBM: không nút Xử lý, thấy trạng thái, bậc, kết quả; Sửa, Xoá vi phạm mình ghi. TVV, CX: không nút Xử lý, có Trả lại.

### 3c. Ghi vi phạm và đề xuất (7b, 7c)
- Bỏ công tắc "Vi phạm / Chỉ nhắc nhở". Nút "+ Vi phạm", "Lưu vi phạm".
- Cuối form, một ô tích **"Đề xuất nâng bậc"**, mặc định tắt, không bắt buộc, không ô lý do riêng (Mô tả đã có). Ghi một HV thì hiện kèm "WL1 → RP 2.1". Ghi nhiều HV thì áp cho mọi HV trong lượt. Sửa vi phạm thì sửa được ô này khi chưa xử lý.
- GVCN tự ghi: không có ô, đã có "Lưu và xử lý".
- GVCN thấy đề xuất ở: dòng tầng 1, panel việc, đầu form Xử lý, hộp vi phạm. Không sinh việc riêng, không đổi hạn 3 ngày, không khoá "Chỉ ghi nhận", không hỏi lý do khi GVCN làm khác. **[ĐÃ THAY: câu 15]**
- GVBM biết kết quả ở hộp vi phạm: "Đề xuất nâng bậc · Không nâng bậc VP, [GVCN], 26/12" hoặc "· Đã ghi nhận". Không thêm tin chuông.
- Đi cùng mốc 3 / 2 tuần: mốc là máy tính, bắt buộc; đề xuất là lời GV, tuỳ chọn. Có cả hai thì hiện cả hai.

### 3d. GVCN có hai lối, không phải ba
| | Chỉ ghi nhận | Xử lý › Không nâng bậc VP |
|---|---|---|
| Bậc | giữ | giữ |
| Lần xử lý trong lịch sử | không | có |
| TVV | đã có tin lúc ghi, không có việc | có việc gọi PH, hạn 3 ngày |
| PH | chưa báo, ghi "Chưa báo PH" | TVV báo |
| Tính vào 3 / 2 tuần sau đó | có | không (đã đóng) |

"Chỉ nhắc nhở" chủ SP nói ở 7c chính là cột trái. Giữ tên "Chỉ ghi nhận", vì chữ "nhắc nhở" làm loại cũ sống lại. Hai lối này không gộp được: một bên TVV gọi PH, một bên không.

### 3e. TVV
Tin "Vi phạm mới" giữ như nay, bỏ biến thể "Nhắc nhở". Một lượt ghi một tin, không gộp theo ngày (thường 3–9 lượt / tuần). Có đề xuất thì thêm "· đề xuất nâng bậc". Việc chỉ sinh khi GVCN Xử lý.

### 3f. Chữ (7d)
"Không nâng" → **"Không nâng bậc VP"** ở: `XacNhanXuLyPanel.tsx:598`; `duyet/loaiYeuCau.ts:172`; `trangThai.ts:497` ("Không nâng bậc"); `xuLy.ts:1220`; `shared/huongDan/ql.ts:748`; bản Anh `tinhHinhUi.ts:65`, `tinhHinh.ts:5`, `hd3Gv.ts:204`, `hdb.ts:120`, `cv6.ts:16`; khung v74 ⑤. Nhãn "Giữ bậc" (`XacNhanXuLyPanel.tsx:638`) bỏ hẳn, `PanelTraLai.tsx:209` đổi theo. "Giữ bậc vi phạm" ở chuyển lớp / quay lại học là nghĩa khác, để nguyên.

### 3g. Dữ liệu
- Thêm một cột đề xuất nâng bậc ở vi phạm (nay chưa có cột nào; `yeu_cau_xu_ly` cũ mang nghĩa ép xử lý, không dùng lại).
- "Không nâng bậc VP" lưu thành kiểu riêng, không mang bậc cũ: nay HV ở RP 2.1 + M chọn Không nâng bị sinh lại Meeting (`baoPhTvv.ts:233`), đã 4 lần.
- 53 nhắc nhở cũ không đổi thành vi phạm: hiện trong Lịch sử như vi phạm đã ghi nhận, nhãn mờ "Nhắc nhở cũ", không tính ngược vào 3 / 2 tuần.
- Ngừng sinh việc TVV từ nhắc nhở; việc đã sinh thì chạy nốt.

## 4. Từng vai thấy gì

| Vai | Thấy gì, làm gì |
|---|---|
| GV L R W | Ghi, tích đề xuất; bốn tầng chỉ đọc; Sửa / Xoá của mình; kết quả ở hộp vi phạm |
| GV Speaking | Như trên ở lớp mình dạy; không xử lý |
| GVCN | Tầng 1 là việc của mình; hai nút trên dòng; form mở tại chỗ; Xử lý ở mọi hộp |
| TVV | Tin mỗi lượt ghi; việc khi GVCN xử lý; Trả lại; không nút Xử lý |
| Head | Như GVCN trong chi nhánh; duyệt Vượt bậc, Ngoài thang |
| GĐCN | Theo dõi việc (`theoDoiMacDinh.ts:21`); quyền xử lý riêng: chưa kiểm |
| Admin | Không theo dõi vi phạm (`:21` admin false) |
| BPXL | Không xem Ý thức (`access.ts:74`), chỉ có việc Xếp lịch họp |
| CX | Xem, Trả lại, nhận Meeting |
| Quản trị | Như Head, mọi chi nhánh |

## 5. Lỗ hổng và cách bịt

1. Lỗi nhẹ GVBM trước ghi "nhắc nhở" nay thành việc 3 ngày của GVCN: tuần nhiều nhất thêm 18 mục. Bịt: "Chỉ ghi nhận" một bấm ngay trên dòng.
2. Chỉ ghi nhận thì PH không biết (250 vi phạm, 32 %). Bịt: nhãn "Chưa báo PH" cho GVCN, TVV; TVV đã có tin.
3. Trang web cũ chưa tải lại vẫn gửi "nhắc nhở". Bịt: máy chủ bỏ qua cờ khi ghi mới.
4. Sửa lần cũ khi HV đã có lần sau: 190 / 491 vi phạm đã xử lý nằm ở lần đã có lần sau. Đổi bậc lần giữa làm lệch chuỗi. Bịt: hộp nêu tên lần sau, vẫn cho sửa vi phạm, mô tả; đổi bậc hỏi lại một câu.
5. Nhắc nhở cũ bấm Xử lý sẽ bị máy chủ từ chối (`xuLy.ts:121`). Bịt: bỏ điều kiện "phải có vi phạm thật".
6. Đề xuất bị hiểu là lệnh. Bịt: không việc, không hạn riêng, không đỏ.
7. Lịch sử cả lớp bị cắt ở 150 dòng (`board.ts:122`, `:405`). Bịt: "Xem thêm" tải tiếp, không tải hết từ đầu.
8. Head hết việc duyệt Không nâng nên khó thấy GVCN lạm dụng. Bịt: đếm số lần ở Phân tích, không thêm bước. **[ĐÃ THAY: câu 15, Head vẫn duyệt]**
9. 24 nhắc nhở ghi từ 20/12 đang chờ đêm sinh việc TVV. Bịt: lúc đưa bản mới lên, việc đã sinh giữ, không sinh thêm.

## 6. Câu phải hỏi (1 câu)

**T5-1 (câu cũ 15).** Khi GVCN chọn "Không nâng bậc VP", có cần ghi lý do và chờ Head duyệt nữa không? **[ĐÃ THAY: câu 15: C]**
- A. Không cần, GVCN quyết là xong (khuyên)
- B. Phải ghi lý do, không chờ Head
- C. Giữ như nay: lý do và Head duyệt

Ví dụ: [HV 1] đang WL1, quên BTVN một lần. GVCN chọn Không nâng bậc VP: theo A, TVV có việc gọi PH ngay; theo C, chờ Head tối đa 3 ngày rồi TVV mới có việc.
Vì sao: bạn nói GVCN quyết thế nào thì kệ họ. 23 lần đã gửi thì Head duyệt 21, hai lần quá hạn tự qua, chưa lần nào bị từ chối. Vượt bậc và Ngoài thang vẫn qua Head.
Trả lời khác: B thêm ô lý do bắt buộc; C giữ thẻ duyệt của Head và trạng thái "Chờ Head duyệt" ở tầng 2.

**Câu cũ đã có lời:** 14 (gộp một loại): 7b, có. 16 (lỗi nhẹ tự thành việc sau 3 ngày): 7c, không; TVV chỉ nhận tin, có việc khi GVCN xử lý. **[ĐÃ THAY: câu 16: có việc]**

## 7. PTA tự quyết

- Tên nút: "Chỉ ghi nhận", "Xử lý". Đề xuất là ô tích, mặc định tắt, không lý do.
- Vi phạm đã xử lý: nút Xử lý mở lại lần cũ. Lộ trình cũ và đã xoá không có nút.
- Mốc 3 / 2 tuần giữ: vẫn phải Xử lý, nhưng được chọn Không nâng bậc VP.
- 53 nhắc nhở cũ giữ nguyên, không tính ngược.
- Tin TVV một lượt một tin. GVBM không có tin khi đề xuất bị bỏ qua.
- Tab đổi tên theo 6e: "Ý thức · Vi phạm" và "Tình hình học tập · SOS".
- Lọc "Vi phạm / Nhắc nhở" ở hồ sơ HV bỏ.

## 8. Số đếm

| Gì | Số | Cách đếm |
|---|---|---|
| Vi phạm / nhắc nhở | 776 / 53 | `violations` theo `chi_nhac` |
| Trạng thái vi phạm | đã xử lý 491 · ghi nhận 250 · không xử lý 20 · chờ 15 · rút 0 | có lần `done`, rồi `khong_xu_ly_luc`, `ghi_nhan_luc` |
| Đã ghi nhận quá 15 ngày | 210 / 250; còn trong hạn 40 của 38 HV | theo ngày ghi |
| Lần xử lý | 293 xong, 10 thu hồi | `discipline_measures.status` |
| HV đang học có lần xử lý | 171 / 734; mỗi lớp trung bình 2,1, nhiều nhất 13; 42 / 80 lớp không có ai | ghi danh `active`, chưa gồm bậc khai tay |
| Vi phạm + nhắc nhở mỗi TVV mỗi tuần (4 tuần 30/11–25/12) | trung bình 5–12, nhiều nhất 38; số lượt ghi trung bình 3–9, nhiều nhất 26 | theo TVV của HV; lượt = người ghi + lớp + phút, ước lượng |
| Tin vi phạm TVV đã gửi | 0 trong bản chép | bản chép 01:47, tính năng lên web 02:22; tải thật chưa kiểm |
| GVBM ghi nhắc nhở mỗi tuần | 2 · 6 · 18 · 1 | 4 tuần gần nhất |
| HV đổi trạng thái nếu lỗi nhẹ cũng đếm 3 / 2 tuần | từ 30/11: 4 HV đổi: 3 chạm mốc sớm hơn, 1 chạm mới (tổng 31 → 32 HV); từ 14/12 tới nay: thêm 0 | tính lại từng ngày ghi, cửa sổ từ thứ Hai tuần trước; không trừ lần đã xử lý |
| Ghi nhận không báo PH mỗi tuần | 12–25 vi phạm của 12–24 HV | chưa vào lần `done` |
| Nhắc nhở ghi từ 20/12 | 24 | theo ngày ghi; chưa cái nào thành việc TVV trong bản chép |
| Không nâng đã gửi Head | 23: duyệt 21, tự chốt 2, từ chối 0 | lấy từ `ghi-chep/D-vi-pham.md`, bản chép 24/12, chưa đếm lại |
