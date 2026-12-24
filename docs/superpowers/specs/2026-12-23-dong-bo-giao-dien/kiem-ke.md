# Kiểm kê giao diện toàn web (bước 1, N372)

Đo 23/12/2026 trên main `cad9cf450`, bản chép dữ liệu, 1440 tối, mười vai (GV, GVCN, Head, GĐCN, TVV, Lead TVV, CX, BPXL, Admin, QT). 24.064 chỗ bấm được, 323 kiểu. Rê chuột và viền bàn phím đo bằng trạng thái ép của trình duyệt.
Chỉ ghi hình ảnh. **Chủ SP chốt v60 (23/12 chiều):** "mọi thứ tiếp tục làm như bạn đang dự định, chỉ trừ phần panel công việc, giữ giao diện như hiện nay nhưng thêm đề xuất 2 và 3 nhé". Nghĩa là: các màn theo phương án ②; **panel công việc giữ nguyên cả bố cục và hình ảnh**, chỉ thêm đề xuất 2 (điểm thành năm ô) và 3 (nhận xét hai cột), không làm đề xuất 1. Bước 4.1 đổi thành phần chung thì panel công việc giữ giá trị cũ. Cột "Sửa ở": **chung** = một chỗ, cả web đổi theo; **màn** = phải mở từng tệp.

**Chủ SP về Hồ sơ HV mới (23/12 chiều):** khối điểm bản đầu: "xấu quá sửa lại đi nhá"; bản vẽ lại: "sao làm khác Mockup thế? Giống Mockup càng giống càng tốt chứ, nhất là về mặt hình ảnh? Line chart có phần shadow bên dưới khá ok, nhưng vẫn cần line ở trên lớp nữa chứ". Nghĩa là: hình ảnh theo sát `thiet-ke/v57/ho-so-hv.html`, muốn khác thì hỏi trước; giữ bóng mờ dưới đường Mock Test; đường Trên lớp vẽ chung biểu đồ. Bài chấm số câu trên 40 quy ra band chỉ để đặt chỗ trên biểu đồ: chữ vẫn ghi số câu, không lưu, không tính vào đâu.

## A. Thành phần chung

| # | Màn / hộp | Lệch gì | Số đo | Luật | Sửa ở | Nhóm |
|---|---|---|---|---|---|---|
| A1 | Mọi nút | 11 chiều cao | 29,5 · 36 · 28,2 · 28,8 · 32 · 20,9 · 37,4 · 28 · 30 · 26,3 · 21,8. `btn-sm` một lớp mà ra 7 chiều cao, vì cao theo chữ và đệm | chưa có, hỏi ở v60 | chung | 4.1 |
| A2 | Mọi nút | 5 bo góc cho cùng một loại | 6,4 px 5.634 chỗ · 8 px 621 · 4 px 148 · tròn 107 · 6 px 87 | `DESIGN.md` Shapes: nút 8, `btn-sm` 6,4 | chung | 4.1 |
| A3 | Hộp, thẻ, ô | Bo góc ghi 14 cỡ trong `index.css`; lẻ 3, 5, 7, 9, 11, 15 | 8 px 55 · 6 px 46 · 10 px 37 · 4 px 28 · 12 px 8 | Shapes: thẻ 12, ô 8, chip vuông 4 | chung | 4.1 |
| A4 | Nút khi rê chuột | 5 cách đổi | nền và viền 5.163 · chỉ nền 666 · không đổi gì 533 (phần lớn là nút Tài khoản ở thanh trên) · chữ và gạch 131 · nền và chữ 87 | chưa có, hỏi ở v60 | chung | 4.1 |
| A5 | Chữ bấm khi rê | 5 cách đổi | chữ và gạch 3.036 · chỉ gạch 2.713 · chỉ chữ 2.522 · nền 2.103 · không đổi 2.084 (gồm chữ nằm trong dòng tự đổi nền: đạt) | chưa có, hỏi ở v60 | chung + màn | 4.1 |
| A6 | Nút lọc tròn (`.nut-loc`) | Ba dáng riêng cho cùng một việc (`.loc-hv`, `.loc-hvl`, mặc định); rê chuột có đổi nền, đạt | cao 32, bo tròn, 107 chỗ | Shapes: chip lọc cao 32 tròn | chung | 4.1 |
| A7 | Hộp cạnh nút | Bo góc 0, 8, 10, 12; bóng hai kiểu; nền hai màu; viền hai màu | 8 px 39 hộp · 12 px 15 · 10 px 3 · 0 px 2. Lịch, chọn tuần, "Đọc danh sách", hộp giải thích dùng nền sáng hơn | Shapes: 12 | chung (`NoiTren`, `HopNeo`) | 4.1 |
| A8 | Menu | Bo 10, một chỗ 8; rộng 220, 236, 240, 248, 294, 300, 302, 386 | 21 menu | chưa có bậc rộng | chung (`MenuDong`) | 4.1 |
| A9 | Hộp cạnh nút, bề rộng | 300, 320, 340, 352, 380, 400, 404, 412, 420, 440, 460, 480, 520, 540, 560, 653, 689 | 17 cỡ; 352 gặp nhiều nhất (hộp giải thích, 35 lần) | chưa có, hỏi ở v60 | chung + màn | 4.1 |
| A10 | Panel bên phải, bề rộng | 720 và 800; mục giao việc 864, 503 | 47 panel 720, 14 panel 800, 4 panel 864, 1 panel 503 | `DESIGN.md` G5 | chung | 4.1 |
| A11 | Dấu ✕ | Panel 36×36 cách phải 8; hộp cạnh nút cách 9 hoặc 17; Thông báo 32×32; Hướng dẫn 32×32 cách 20; hộp giữa màn là nút chữ nhỏ | 5 kiểu | K9: lệch không quá 1 px | chung (`NUT_DONG`) | 4.1 |
| A12 | Hàng nút cuối hộp | Cao 30, 32, 36, 37, 40; "Đóng" bên trái ở panel, bên phải ở hộp cạnh nút và hộp giữa màn | 9 panel trái, hộp nhỏ phải | mẫu mới nhất: v58, hai nút dồn phải, nút chính ngoài cùng | chung | 4.1 |
| A13 | Đầu hộp | Panel 14 px thường rồi tên 16 đậm bên trong; hộp giữa màn 16 đậm; hộp cạnh nút không có đầu hoặc 14, 16 đậm | 3 kiểu | thang chữ NH2: tên hộp 16 đậm | chung | 4.1 |
| A14 | Viền khi dùng bàn phím | Chỗ nào cũng có viền, nhưng ba kiểu: viền ngoài 2 px cách 1 hoặc 2; viền trong; vòng sáng quanh khung ô. Ô tìm, tên việc, đầu nhóm Công việc vẽ viền ở khung bọc ngoài: đạt | 17 luật riêng trong `index.css` | máy kiểm | chung | 4.1 |
| A15 | Ô chọn chi nhánh | Công việc và Test là menu; HV & Lớp là ô gõ tìm; Tutor là ô chọn mặc định của trình duyệt | 3 kiểu cho một việc | K6: một khái niệm một kiểu | màn | 4.3, 4.6 |
| A16 | Chọn một trong vài (Fast Track / Lớp thường, Tổng hợp / Tiến độ, Một lớp / Nhiều lớp) | Bốn dáng: đoạn liền nền nhạt, nút rời có ✓, nút viền, gạch chân | cao 34, 32, 28 | chưa có, hỏi ở v60 | chung | 4.1 |
| A17 | Chữ hiện khi rê (`title`) | 706 chỗ: 287 trên chữ và khối, 202 trên thành phần, 173 trên nút, 26 trên link, 18 trên ô nhập | 67 nút có cả tên đọc màn hình | K6 ít chữ; hỏi ở v60 | màn | 4.2 tới 4.6 |

## Số đo theo đường dẫn

Mỗi đường mở ở cả mười vai; vai không có quyền được app đưa sang trang khác hoặc báo không mở được. Số chỗ bấm là ít nhất và nhiều nhất giữa các vai và các tab. Hồ sơ HV không đo trang cũ (theo kế hoạch). Trang đăng nhập không mở được ở bản demo: lấy theo khung D6.

| Đường dẫn | Tab đã mở | Số chỗ bấm | Chiều cao nút hay gặp | Bo góc hay gặp |
|---|---|---|---|---|
| `/` | – | 36–131 | 29,5 · 36 · 28,2 · 30 | 0 · 4 · 6,4 · 8 |
| `/hoc-vien` | Lịch thi, Phân công GV, Tất cả, Đang SOS | 22–101 | 36 · 28,2 · 29,5 · 30 · 37,4 | 0 · 4 · 8 · 6,4 |
| `/hoc-vien/luu-tru` | Công việc, Học viên đã lưu trữ, Lớp đã kết thúc, Đã xoá | 16–1112 | 29,5 · 28,2 · 36 · 28,8 | 6,4 · 0 · 8 · 6 |
| `/cong-viec` | – | 30–113 | 36 · 28,2 · 29,5 · 30 | 0 · 8 · 6,4 · 6 |
| `/test` | Kế hoạch Test, Lịch Test tuần | 21–247 | 36 · 29,5 · 28,2 · 28,8 | 0 · 6,4 · 8 · 4 |
| `/phan-tich` | Bảng vận hành, Chi nhánh, Giáo viên, SOS, Thi thật, Ý thức | 11–490 | 36 · 28,2 · 29,5 | 6 · 0 · 4 · 6,4 |
| `/tutor` | – | 27–130 | 29,5 · 36 · 28,2 · 37,4 · 28,8 | 0 · 6,4 · 8 · 4 |
| `/quan-tri` | Band & ngưỡng, Case & SOS, Chi nhánh, Chương trình, Hạn mặc định, Quyền & nhật ký, Tài khoản, Đã xoá | 11–388 | 29,5 · 28,8 · 28,2 · 36 · 26,3 | 6,4 · 6 · 0 · 8 |
| `/ho-so-ca-nhan` | – | 19–27 | 28,2 · 36 · 29,5 · 26,3 · 37,4 | 6,4 · 8 |
| `/huong-dan` | – | 26–79 | 32 · 28,2 · 36 · 29,5 | 6,4 · 8 |
| `/giao-vien/:id` | Học thuật, Lớp, Việc & Case | 11–70 | 29,5 · 28,2 · 36 · 37,4 · 28,8 | 4 · 6,4 · 0 · 8 |
| `/hoc-vien/lop/:id` | Báo cáo tháng/tuần, Học viên, Phân tích lớp, Tổng kết, Ý thức | 11–154 | 36 · 28,2 · 29,5 · 28,8 · 30 | 6 · 0 · 8 · 6,4 |
| `/mock-test/:id` | – | 22–40 | 29,5 · 30 · 28,2 · 36 · 37,4 | 6,4 · 0 · 8 |
| `/luot-test/:id` | – | 13–40 | 29,5 · 28,2 · 36 · 30 · 28,8 | 6,4 · 0 · 8 |

Danh sách thao tác từng màn theo vai (mốc "trước" cho bước 5) có tên trong dữ liệu nên không đưa vào kho; đo lại được từ `cad9cf450`.

## B. Hộp giữa màn (16 chỗ, G5: chỉ để xác nhận hậu quả lớn)

| # | Hộp | Đề nghị | Vì sao | Nhóm |
|---|---|---|---|---|
| B1 | Gia hạn | đổi thành hộp cạnh nút | hai ô nhập, bấm từ một dòng, không có hậu quả lớn | 4.3 |
| B2 | S Ex | đổi thành hộp cạnh nút | nhập điểm và nhận xét như các ô điểm khác | 4.5 |
| B3 | Thêm tutor, Sửa tutor | đổi thành hộp cạnh nút | form ngắn; hiện hai bề rộng 330 và 560 | 4.6 |
| B4 | Xuất số buổi | đổi thành hộp cạnh nút | hai ô tháng | 4.6 |
| B5 | Gộp tên gõ tay | đổi thành panel 720 | danh sách dài, có ô chọn từng dòng | 4.6 |
| B6 | Tạm dừng / Kết thúc học, Quay lại học, Huỷ quyết định, Khôi phục kết quả, Dời MT theo, Hoàn thành việc chính, Bỏ chữ đang gõ | giữ, đưa về khung v58 | hậu quả lớn hoặc dễ mất chữ | 4.1 |
| B7 | Hộp hỏi chung (`ConfirmDialog`, 15 nơi) | giữ, đưa về khung v58 | đúng việc của hộp giữa màn | 4.1 |
| B8 | Hết phiên đăng nhập | giữ, đưa về khung v58 | chặn toàn màn là đúng | 4.1 |
| B9 | Chọn tài khoản demo, Công cụ demo | không đụng | chỉ có ở bản demo | không |

## C. Từng màn

| # | Màn | Lệch gì | Số đo | Luật | Sửa ở | Nhóm |
|---|---|---|---|---|---|---|
| C1 | Công việc, danh sách | Dòng đang mở có vạch trái 3 px; Hồ sơ HV mới dùng nền xanh và viền | `.cvA-v.dang-chon` | E ⑨ | màn | 4.2 |
| C2 | Panel công việc | Nút cuối 30, 32, 36; hộp Đổi người phụ trách ✕ cách 17 | xem A11, A12 | giữ bố cục | chung | 4.1 |
| C3 | Panel GV chấm Speaking | Mở đè lên panel việc 800, rộng 720; nút "Xong" bên trái | 1 hộp | K4: không panel lồng panel | Chuyển PTA | PTA 1 |
| C4 | HV & Lớp | Trang sau và số trang bo 6, chữ 12 | cao 30 | A2 | màn | 4.3 |
| C5 | Hồ sơ lớp | Chip GV của lớp cao 28 bo 6; thanh số liệu và dải bàn giao là hai dải nền khác nhau sát nhau | 38 chỗ | A2 | màn | 4.3 |
| C6 | Hồ sơ lớp, Ý thức | Nút tự đặt chiều cao 36, 32, 30, 28 trong mã | `StudentYThucSection`, `BangPhoiHop`, `ClassYThucCard` | A1 | màn | 4.4 |
| C7 | Thêm học viên, Tạo nhiều lớp, Xếp nhiều MT | Phủ kín cả màn, không thấy trang phía sau; Tạo một lớp lại là panel | 3 hộp cao cả màn | G5 | hỏi ở v60 | 4.3, 4.5 |
| C8 | Chi tiết Mock Test, lượt Test | Ô điểm cao 34 viền bàn phím riêng; chọn đợt là ô chọn mặc định của trình duyệt | 26 ô | N136 giữ ô điểm riêng | màn | 4.5 |
| C15 | Test, lịch tuần | Ba vạch trái 3 px: đầu nhóm Quá hạn chấm, lớp đang mở, bảng điểm của lớp đó | 3 chỗ | E ⑨: dòng đang mở là nền và viền | màn | 4.5 |
| C16 | Test, lịch tuần | Ô chưa có điểm để trống; hồ sơ lớp ghi "–" | cả bảng | một nghĩa một cách ghi; đề nghị "–" (**chủ SP 24/12 đổi: ô lưới điểm để trống**, N410) | màn | 4.5 |
| C9 | Test, lịch tuần | Hộp chọn tuần có hàng nút "Tuần này, Tuần trước, 2 tuần trước" | 1 thành phần, dùng cả ở Tutor | K7 chỉ cấm hàng nút cho ô ngày; tuần thì chưa nói | hỏi ở v60 | 4.1 |
| C10 | Kế hoạch Test | Ký hiệu kỹ năng nhỏ 21 px bo 4, đổi khi rê không rõ | 125 chỗ | A4 | màn | 4.5 |
| C11 | Hồ sơ cá nhân | Chọn kỹ năng cao 26,3, không đổi khi rê | 7 chỗ | A1, A4 | màn | 4.6 |
| C12 | Hướng dẫn | ✕ 32 cách 20; ba tab riêng một dáng | 30 chỗ | A11, A16 | màn | 4.6 |
| C13 | Quản trị | Quyền theo vai: dòng quyền không đổi khi rê | cao 36, 30 chỗ | A5 | màn | 4.6 |
| C17 | Quản trị, chi tiết từng mục | Sửa ngay trong ô có cặp Đóng / Lưu; hộp "Khôi phục phiên bản" 448 giữa màn | 1 hộp | giữ, đưa về khung v58 như B6 | chung | 4.1 |
| C18 | Phân tích, Tổng quan, hồ sơ GV | Hộp giải thích 352 dùng nền sáng hơn các hộp khác | gặp ở 35 lần mở | A7 | chung | 4.1 |
| C14 | Tutor | Ô chọn mặc định của trình duyệt trong hộp Lọc; hai hàng nút trên cùng một dòng cao khác nhau | 1 màn | A15, A1 | màn | 4.6 |

## D. Khung sắp vào main

| # | Khung | Lệch với bậc chung | Sửa ở | Nhóm |
|---|---|---|---|---|
| D1 | Đợt 13 Nhóm 1 (`v58` mục cuối): panel Case, ghi vi phạm, Thêm HV, Lưu trữ | nút 36 bo 8, hộp 12: đã đúng bậc đề nghị | theo A1, A7 | 4.4, 4.3 |
| D2 | Đợt 13 Nhóm 2 (`v58/bao-giao-viec.html`): hộp báo giao việc | là mẫu cho A11, A12, A13: ✕ 36 bo 8, đầu 16 đậm, hai nút dồn phải | giữ làm mẫu | 4.1 |
| D3 | Đợt 14 `cu`: Lớp cũ, tìm HV cùng chi nhánh, "Chỉ xem" | nút 36, 32, 28 bo 8: đúng | theo A1 | 4.3 |
| D4 | Đợt 14 `cx`: cảm xúc ở bình luận | viên cao 28 bo 14: xếp vào loại tròn | theo A6 | 4.2 |
| D5 | Đợt 14 `anh`: ảnh đại diện | tròn, đúng | thêm bậc ảnh 24 / 32 / 96 vào `DESIGN.md` | 4.1 |
| D6 | Đợt 15 `dk`, `qmk`, `thu`: đăng ký, quên mật khẩu, thư | nút 36 bo 8; chữ 24 và 32 ở đầu trang: hợp lệ | theo A1 | 4.6 |
| D7 | Hồ sơ HV mới (`v57`) | nút bo 9, ô bo 5, 7, 9, 10, 14; chữ 15, 18, 21, 22, 52 | kéo về bậc chung khi dựng; Overall 52 xin giữ, ghi vào `DESIGN.md` | bước 3 |

## E. Mười điểm hình ảnh của Hồ sơ HV mới, chỗ nào ngoài trang đó dùng được

| Điểm | Đề nghị | Nơi |
|---|---|---|
| ① hồng = Mock Test, xanh = trên lớp | hỏi ở v60 (N362 mục 1) | hồ sơ lớp, Phân tích |
| ② điểm chung to nhất, nguồn và tuần ngay cạnh | dùng | chi tiết Mock Test, lượt Test |
| ③ dưới kỳ vọng = ô nền đỏ, đạt để trơn | khuyên không dùng, có nút xem thử ở v60: lớp nhiều SOS thành một mảng đỏ | bảng điểm hồ sơ lớp |
| ④ thiếu kỹ năng ghi "3/4 kỹ năng" | dùng | bảng điểm hồ sơ lớp, Kế hoạch Test |
| ⑤ bảng: đầu có nền, vạch giữa cụm cột | dùng | mọi bảng |
| ⑥ ô hai dòng: tên đậm, phụ nhạt | đã có ở phần lớn bảng | giữ |
| ⑦ hàng tab liền khung | không dùng ngoài Hồ sơ HV | tab gạch chân đang tốt |
| ⑧ đường tới Target | chỉ Hồ sơ HV | không |
| ⑨ dòng đang chọn = nền xanh và viền | dùng | danh sách Công việc, HV & Lớp, Tutor |
| ⑩ nút chính ghi đúng việc | dùng | hộp hỏi |

## Chuyển PTA (việc không thuần hình ảnh)

1. Panel GV chấm Speaking mở đè lên panel việc (C3): đổi cách mở là đổi luồng.
2. B1 tới B5: đổi từ hộp giữa màn sang hộp cạnh nút hoặc panel, thao tác giữ nguyên; PTA xem có phép kiểm nào bám vào hộp giữa màn không.
3. Thêm học viên, Tạo nhiều lớp, Xếp nhiều MT phủ cả màn (C7): nếu chủ SP chọn đổi thành panel thì PTA lên kế hoạch riêng.
4. Phép kiểm cỡ chữ K-CHU-1 đã nới cho lớp `.hs-` (15 · 18 · 21 · 52) theo mockup v57; `DESIGN.md` phần cỡ chữ cần ghi thêm ngoại lệ này ở bước 4.0.
5. Case: `attemptId` luôn bị dời sang lượt mới nhất (`server/src/cases/sos.ts`), nên web phải suy lượt mở Case từ `attempts` + `openedOn` (`luotMoCase` trong `shared/domain/catLoTrinh.ts`; đối chiếu bản chép: đúng 1515, sai 44). Muốn đúng hết thì máy chủ gửi thẳng lượt lúc mở.
6. Tab "Lộ trình & lớp" đổi tên thành "Hành trình" chỉ ở trang Hồ sơ HV; `HO_SO_TAB_LABEL` và hướng dẫn trong app (`shared/huongDan/`) còn tên cũ và khối "Các lộ trình", sửa chung khi viết lại hướng dẫn.
7. Khung thi thật: cờ `viewer.coTheNhapThiThat` (`server/src/students/profile.ts`) hẹp hơn quyền ghi thật với HV đang học, nên có người lưu được qua Công việc mà ở hồ sơ không thấy nút. Web theo cờ; muốn khớp thì sửa ở máy chủ.
8. Khung thi thật: Hoàn tác của "Học tiếp" có đổi lớp dùng bản chụp `dao` máy chủ trả về lúc lưu; mở lại trang thì chỉ còn đường sửa lựa chọn. Muốn Hoàn tác được sau khi mở lại thì máy chủ phải giữ bản chụp.
9. Tuần thi thật của từng kỹ năng (N383): hồ sơ HV đã bỏ tuần gốc, nhưng dòng của MỘT kỹ năng vẫn ghi tuần của cả lượt. Câu đọc `attempt_skills` ở `server/src/students/profile.ts` không lấy `planned_period_id`, nên web không biết kỹ năng thi bù tuần nào. Máy chủ gửi thêm tuần theo kỹ năng (Đợt 18) thì web ghi ở khung đọc, chấm trên biểu đồ và chữ khi rê chuột (`DiemKyNang.tsx`, `BieuDoHaiDuong.tsx`).

**PTA trả lời 23/12:** ý 4 đã vào `DESIGN.md` dòng NH2 trên main, không sửa lại ở nhánh; ý 5, 7, 8 vào Việc để sau của `plan.md`, web giữ như đang làm; ý 6 làm ở nhánh này (dòng đầu mục dưới); ý 9 thuộc Đợt 18a.

## Để làm ở Bước 4 (thấy khi dựng Hồ sơ HV)

- Sau khi kéo Đợt 13, 14 về (ý 6): đổi tên tab thành "Hành trình" ở `HO_SO_TAB_LABEL` và `shared/huongDan/`, bỏ chỗ nói tới khối "Các lộ trình", cả bản tiếng Anh. Trang khác dùng `HO_SO_TAB_LABEL` thì ghi vào `khop-khac.md`.
- 4.1 (N375): chụp mỗi loại panel việc trước và sau, để thấy panel công việc không đổi ngoài hai đề xuất đã duyệt.
- 4.2 (N374): không sửa hình `XacNhanPaLo.tsx`, phần xử lý vi phạm chung của `LoYThucPanel.tsx`, `LoXacNhan` trong `BangPhoiHop.tsx`, `PanelBaoPhNhieu.tsx`, `KhoiEmBaoPh.tsx`: Đợt 16 gỡ. Vẫn đồng bộ `KhaiBacLoPanel.tsx`, `BanGiaoPanel.tsx`, `PanelXetKyVong.tsx`, `HopChoDuyet.tsx`.
- Biểu tượng theo loại việc: ĐÃ CHỐT dùng bộ của Công việc (`IconNhom`, `DUONG_IC`) ở mọi trang, không đổi `DUONG_IC`. Chủ SP 23/12 về "Cần chú ý": "mấy cái icon ở chỗ cần chú ý có ý nghĩa gì nhỉ? dùng cái gì nó chuẩn chỉnh hơn được không? và hợp lý hơn? theo icon của công việc?". Phao, tam giác, cờ của mockup v57 đã bỏ; mockup lệch chỗ này là cố ý (ghi vào `khop-khac.md`).
- Nút ‹ n/N › của Hồ sơ HV đã sang phải, cạnh "Ghi tiến độ"; Hồ sơ lớp và các trang chi tiết khác còn cạnh tên. Dời chung ở `ThanhTruocSau.tsx` rồi bỏ `.hs-dau-trang [role=group]`.
- Dòng kết quả khoá cũ ở lớp thường (`KetLuanKhoa`) còn nền tối hơn thẻ khác: làm ở phần 8.
