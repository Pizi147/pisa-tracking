# Kế hoạch code sau khung v75 (Đợt 39 đến 43)

> **CHƯA GIAO.** Chủ SP chưa duyệt khung v75 (K10). Duyệt xong thì PTA sửa phần bị đổi, viết bước chi tiết của đợt sắp mở rồi mới giao. Phiên code đọc: tệp này · `../2026-12-25-gop-y-buoi-hop/luat-moi.md` (luật thắng) · khung `thiet-ke/v75/` · `ban-do-code.md` cùng thư mục (tệp, hàm, phép kiểm của từng phần).

**Đích:** web chạy đúng 12 màn của khung v75, giữ mọi thao tác đang có.

**Cách chia:** một phiếu = một PR = một màn hoặc một luồng (K12, K13). Hai phiếu cùng lúc thì không chung tệp. Phiếu lớn chia việc nhỏ, mỗi việc có phép kiểm riêng, xong việc nào commit việc đó.

## 1. Phải vào main trước

35a, 35b, 35d, 35c, 36b, 36a, 36c, 37a, 37d, 38. Lý do: `cases.ts`, `CapNhatTuan.tsx`, `mywork.ts`, `loaiYeuCau.ts`, `StudentDetailPage.tsx`, `DauTrangLop.tsx`, `attempts.ts` đang nằm trong các nhánh đó.

## 2. Thứ tự

| Đợt | Phiếu | Phần cũ | Màn v75 | Chờ | Migrate | Quyền | Model · effort (B: Sonnet 5.6 · xhigh) |
|---|---|---|---|---|---|---|---|
| 39 | **39a** Công việc: cây hạng mục, một hàm "Chấm Test n" | P2 | 2 | 35c, 36c | không | có (góc nhìn Admin) | Opus 5.6 · high |
| 39 | **39b** Mô tả Case, Kết quả PA | P9 | 4 | 35a | không | không | Opus 5.6 · high |
| 39 | **39c** Phân tích SOS, Phân tích lớp | P21, P20 | 9, 8 | 35a | không | có (BPXL không thấy) | Opus 5.6 · high |
| 40 | **40a** Trang Test, hộp chấm, khối "Chưa chấm đủ", Tổng quan | P6, P7, P22 | 3, 10 | 39a, 35d, 37d | không | có (GVCN) | Opus 5.6 · high |
| 40 | **40b** Vi phạm, nút Khôi phục | P19 | 7 | 35b, 37b | **có** | có (ô đề xuất, Khôi phục) | Opus 5.6 · high |
| 40 | **40c** Danh sách Học Viên, trang đầu của GV | P1 | 1 | 39a | không | không | Opus 5.6 · high |
| 41 | **41a** Bài test quá 30 ngày | 35e | 3 | 40a | không | có | Opus 5.6 · high |
| 41 | **41b** GVCN chọn kỹ năng, bước SOS | P11 | 5 | 39b, 40b | **có** | có | Opus 5.6 · xhigh |
| 41 | **41c** Khối Công việc ở hai hồ sơ | P14 | 6, 8 | 39a, 40b | không | có | Opus 5.6 · high |
| 42 | **42a** Case trong tuyến SOS, Đang theo dõi | P12 | 5 | 41b | không | có | Opus 5.6 · xhigh |
| 42 | **42b** Hồ sơ Lớp, Mock Test theo từng HV | P8 | 8 | 41c, 40a | không | không | Opus 5.6 · high |
| 42 | **42c** Trang Duyệt | P18 | 5 | 41b, 40b | không | không đổi | Opus 5.6 · high |
| 43 | **43a** Đầu Hồ sơ HV, Hành trình | P13 | 6 | 42a, 42b | không | có (ai thấy mốc nào) | Opus 5.6 · high |
| 43 | **43b** Chuyển lớp, bàn giao | P23 | 11 | 42a, 36b | không | có (ai giữ Case) | Opus 5.6 · xhigh |
| 44 | **44** MT 4.1 | P17 | 3, 8 | 43a | có thể | không | Opus 5.6 · high |

Xong Đợt 44 mới bấm thử theo vai một lượt (K13). Màn 12 là bảng tra: dùng làm bảng đối chiếu cho 39a, 41c, 42a.

Mỗi lúc tối đa ba phiếu, vì cả máy một lượt check (K20). Chạy cloud thì phiên cloud tự check.

## 3. Luật chung cho mọi phiếu

- Khung đã duyệt quyết định HÌNH; luật quyết định TÍNH NĂNG; giữ mọi thao tác cũ (K11). `khop-khac.md` có bảng thao tác trước → sau, bảng khung → thành phần → ảnh (K12).
- Vào main thì gắn "[N479 SỬA]" vào dòng luật cũ ở `plan.md` 1.6 và ghi số PR ở `luat-moi.md`.
- Hạn mới chỉ áp việc sinh từ ngày lên bản (N325). Phiếu có migrate, hoàn tác, đổi trạng thái: thử trên bản chép thật (K22), chạy migrate hai lần, so trước và sau.
- Nhiều phép kiểm đọc thẳng chữ trong mã web. Bố cục đổi thì sửa phép kiểm theo luật mới, ghi rõ phép nào đổi và vì sao; không xoá phép giữ quyền, mất dữ liệu, hoàn tác.
- Phiếu đụng quyền: PTA chạy `/security-review`. Phiếu có migrate, sinh việc, đổi người giữ: `/code-review high` (K30).
- Bảng câu K19 trong mô tả PR; dòng "Tốc độ + compute" có số đo trước và sau (K18); đường API mới có trần ở `tests/tocDoDuong.ts`.
- Không tên thật HV. Không commit ảnh.

## 4. Từng phiếu

### 39a · Công việc
**Xong là:** mọi vai mở Công việc thấy cây mới; số "Chấm Test n" bằng nhau ở Danh sách, Hồ sơ Lớp, Công việc, Test.
1. `shared/domain/tongQuan.ts`: đổi `MUC_CV`, `NHOM_VIEC_LABEL`. Học thuật = Nhận Case · Mô tả Case · Phương án · Kết quả PA · Phối hợp SOS · Tình hình học tập · Xét kỳ vọng sau lên FT · Khác. Ý thức & PH = Vi phạm · Trao đổi với PH · Khác. Khoá cũ của việc tay đã lưu đọc được qua `HANG_MUC_CU` (không migrate). Phép kiểm: mỗi loại việc máy sinh nằm đúng một mục; việc tay cũ `phoi-hop`, `tinh-hinh`, `ky-vong` về đúng nhóm mới; link cũ `?nhom=` vẫn mở.
2. Một hàm đếm "Chấm Test n" ở máy chủ (quá hạn + tuần trước; Speaking thêm tuần này), thay các chỗ đếm riêng ở `canCham.ts`, `mywork.ts`, `hocVienLop.ts`. Phép kiểm: bốn nơi ra cùng số với GV L R W, GV Speaking, GVCN, Head cũng dạy.
3. Dòng Chấm Test gộp theo tuần: 1 hoặc 2 lớp ghi mã, từ 3 lớp ghi số lớp; hạn sớm nhất; bấm sang trang Test, mở tuần cũ nhất còn bài. Speaking chung là dòng riêng.
4. Cột "Lớp của tôi": chip Chấm Test · Học thuật · Ý thức & PH · Hồ sơ · Vận hành.
5. Admin có ba góc nhìn: của tôi · của GV · tất cả (N487).
6. (N493) Dòng "n HV": mũi tên sau chữ, tên HV thẳng lề với dòng khác. Cột hạng mục không có mục con. Panel giữ cách chia đôi của web, rộng 720 px ở 1280 và 1440; số ở cột thu lại không đè chữ.
7. (N493) Tên việc rõ đầu việc chính, bỏ "vào W4 SEP": theo bảng `../2026-12-26-gop-y-v75/ten-viec.md`, một chỗ dựng chữ dùng cho dòng, đầu panel, chuông, Nhắc việc, Đang theo dõi.
8. Đo `/my-work` trước và sau; câu trợ giúp nút "?", hướng dẫn, bản Anh.

### 39b · Mô tả Case, Kết quả PA
**Xong là:** GV gõ vào mẫu có sẵn, chỉ có nhãn thì không lưu được, kỳ thường phải tự chọn quyết định.
1. Nhãn mẫu: Mô tả = Phần cần cải thiện · Nguyên nhân · Ví dụ. Kết quả = Tiến bộ · Vấn đề tồn đọng. Hàm chung bỏ nhãn rồi đếm chữ, dưới 8 ký tự thì chưa lưu. Dùng cho cả web và máy chủ.
2. Dòng "Bài / dạng bài + kết quả" nhiều dòng, gõ tự do, gợi ý chữ đã gõ cùng kỹ năng. Lưu vào cột `metrics` đang có, không thêm cột. Lần ghi cũ đọc như trước.
3. Quyết định kỳ thường không chọn sẵn: Giữ nguyên (ô Hướng cải thiện) hoặc Điều chỉnh (chọn thêm, lý do). Bỏ ô "Lưu xong thì hoàn thành Case".
4. Kết quả cuối chọn sẵn "Kết thúc Case"; lối kia "Tiếp tục theo dõi": sửa Mô tả và chọn PA mới trong MỘT lần lưu. Case còn PA khác đang chạy thì chưa hỏi kết thúc.
5. Sửa PA (Điều chỉnh, Thay PA, Mini Test) có Hoàn tác (A10). Thử trên bản chép thật: đảo xong mọi bảng như trước.
6. Nhãn ở ô nhận xét MT chỉ chèn khi bấm vào ô trống và điểm dưới kỳ vọng.

### 39c · Phân tích SOS, Phân tích lớp
**Xong là:** Head trả lời được "kỹ năng nào yếu, vấn đề gì, phương án nào có tác dụng" mà không mở từng HV.
1. Một hàm đo "HV tăng điểm / đạt kỳ vọng ở MT sau" theo kỹ năng × loại PA, dùng chung cho hai màn. Định nghĩa viết vào Hợp đồng số liệu ở `plan.md` trước khi code. Mẫu dưới 5 HV: không ghi %.
2. Màn 9: bảng kỹ năng × phương án theo bộ lọc, mỗi số bấm ra đúng danh sách HV. Lọc chi nhánh, toàn hệ thống. BPXL không gọi được đường này.
3. Màn 8, tab Phân tích lớp: ba câu trả lời, một bảng yếu nhất lên đầu, mở dòng ra HV và vấn đề.
4. Phép kiểm: tổng số ở bảng = số HV mở ra; HV không có MT sau thì không vào mẫu.

### 40a · Trang Test, hộp chấm, "Chưa chấm đủ", Tổng quan
**Xong là:** GV mở Test thấy ngay bài của mình; Head, GĐCN, Admin, GVCN (lớp chủ nhiệm) thấy ai còn thiếu bài nào.
Chia hai PR nếu quá 25 tệp: ① trang + khối, ② hộp chấm + lưới.
1. API "Chưa chấm đủ": Tên · Lớp · Còn · Chưa chấm · Chấm thiếu · Hạn sớm nhất, mở dòng ra từng bài. GVCN chỉ thấy lớp mình chủ nhiệm (quyền kiểm ở máy chủ). Không nút Nhắc.
2. Khối ở đầu Test, Tổng quan; một dòng ở Hồ sơ Lớp cho GVCN. Ở Tổng quan không lặp vào "Người quá hạn".
3. Trang Test: mở tuần trước, chấm hết thì tuần này; ô đổi chi nhánh ghi số còn; lưới giữ kỹ năng khác chỉ đọc. Giữ N475: HV đã sang lớp mới thì bài lớp cũ hiện tên HV, "MT0", lớp đang học; tìm và lọc bằng lớp nào cũng ra.
4. Hộp chấm Fast Track: Vắng (vàng) cạnh Lưu; Huỷ điểm đỏ ở ⋯. Lưới lớp thường: dải chân cho ô đang chọn, hết nút nổi.
5. Phép kiểm: GVCN gọi lớp khác bị chặn; hai Speaking chung không đếm hai lần; đổi chi nhánh thì khối và số trên cùng đổi theo.

### 40b · Vi phạm
**Xong là:** bấm vi phạm nào cũng xử lý được, vi phạm máy tự rút thì lấy lại được.
1. Bốn tầng: Cần xử lý · Đang chờ · Bậc của HV · Lịch sử. Mọi vi phạm mở khung có nút "Xử lý" (trừ đã xoá, lộ trình cũ).
2. Ô "Đề xuất nâng bậc" của GV: cột mới ở `violations`, mặc định tắt, không sinh việc, GVCN thấy ở khung Xử lý.
3. TVV nhận tin khi có vi phạm mới, không thành việc.
4. **Khôi phục (N492 ①):** dòng "Đã rút · GV không phản hồi" có nút Khôi phục cho GVCN, Head, Admin, người ghi. Bấm thì tính lại vào "3 / 2"; Hoàn tác trả đúng về Đã rút. Thử trên bản chép thật.
5. Phép kiểm: bậc và "3 / 2" của mọi HV trước, sau migrate: 0 khác.

### 40c · Danh sách Học Viên
**Xong là:** GV mở app thấy ngay lớp nào còn bài, HV nào có việc của mình.
1. Máy chủ: `HangHv` thêm ngày sinh, đầu vào, trong câu đọc sẵn có, không thêm câu cho từng HV.
2. Bảng mới, đầu lớp có "Chấm Test n ›"; chip việc mở khung tại chỗ; dòng khoảng 44 px.
3. (N493) Cột ô tích bên trái, mỗi trang con một bộ, không Kỹ năng yếu / MT gần nhất / Case; loại lớp mặc định "Tất cả", không ghi quá hạn. Hai cột Ý thức (màu thang ý thức, viền nét đứt khi đang xử lý nâng bậc) và SOS. Đang SOS chia mục theo mức; Lịch thi chia mục theo tháng, chỉ mở tháng này, sửa ngày thi và ghi chú tại dòng. TVV xem được cả chi nhánh. Giữ ô chi nhánh. Bản vẽ: đề bài `../2026-12-26-gop-y-v75/lan-1.md` phần A.
4. Trang đầu của GV là Danh sách; GV chưa có lớp vào Công việc; vai khác giữ như cũ. Tab Đang SOS, Lịch thi, Lưu trữ, Xuất, + Thêm học viên giữ đủ.

### 41a · Bài test quá 30 ngày
Theo mục "35e" ở `../2026-12-25-dot-35/ke-hoach.md` và `ghi-chep/r3-test.md`. Mốc, kết quả, quyền và chỗ tìm lại phải cùng một PR. Lượt còn ô "GV chưa chấm" không chốt, không SOS (N484); chấm bù khi HV đã thi MT sau thì chỉ ghi điểm.

### 41b · GVCN chọn kỹ năng, bước SOS
**Xong là:** HV lên SOS thì GVCN chọn một lần: kỹ năng nào làm Case, bước nào làm; sau đó GV bộ môn mới có việc.
1. Chỗ lưu "chờ GVCN chọn" và "đã bỏ + lý do" (migrate). Tuyến đang chạy giữ nguyên, không sinh thêm, không mất Case.
2. `chonBuocSos.ts`: nhận cả kỹ năng. Thiếu 0.5 vẫn tích sẵn; bỏ thì ghi lý do. Bỏ kỹ năng và bỏ bước chung MỘT thẻ duyệt, không giữ việc còn lại.
3. Hết ngày hôm sau chưa chọn thì máy mở theo ô tích sẵn, không sinh hai lần.
4. Head từ chối: việc sinh hôm đó, hạn tính từ hôm đó. TVV thấy "GV đang chọn · hạn", "chờ Head duyệt bỏ".
5. Trao đổi với PH hiện ngay khi mở tuyến; GV chọn xong PA mọi kỹ năng thì TVV một tin (N479).
6. Phép kiểm: hai người bấm cùng lúc; Hoàn tác mở tuyến; GVCN đổi giữa chừng; HV Tạm dừng rồi quay lại; MT mới khi Case cũ còn mở thì nối, không đẻ thêm.

### 41c · Khối Công việc ở hai hồ sơ
1. Một API cho cả hai hồ sơ, trả theo cây 39a, có người làm, hạn. GVCN thấy cả lớp, việc của mình trước; GV bộ môn, TVV chỉ việc mình; lãnh đạo thấy hết. Việc tự giao không lộ, kể cả ở số đếm (N226 ④).
2. Hồ sơ Lớp: khung gập sẵn, có 3 việc gấp nhất khi gập (hoặc cột phải nếu chủ SP chọn ②). Bấm việc mở khung ngay tại đó.
3. "Việc khác với HV này · n" trong khung việc, mỗi việc vẫn đóng riêng.
4. Phép kiểm quyền cho từng vai trong bảng màn 12.

### 42a · Case trong tuyến, Đang theo dõi
1. Tuyến có khối Case của từng kỹ năng; việc chính bỏ nút Hoàn thành, đóng khi hết bước và hết Case. Chỉ còn Case thì không hạn, không đỏ.
2. Đang theo dõi: "Đang phối hợp" mở, "Chỉ còn Case · n" gập, Head gộp theo lớp, số trên tab không đếm phần gập. Người theo dõi Xử lý vi phạm có dòng (A9). (N493) Bỏ nút "Đã giao": việc mình giao là mục "Bạn giao · n" đứng đầu danh sách.
3. PA quy chế cùng loại: chỉ bấm Xác nhận, cạnh đó "Đổi phương án".
4. Thử trên bản chép thật: tuyến đã hoàn thành trước ngày lên bản không tự mở lại.

### 42b · Hồ sơ Lớp
Thẻ đầu hai cột có TVV ở hàng người; bốn cách xem theo thứ tự Tổng hợp · Tiến độ trên lớp · Test · Kết quả đầu ra LT Normal; Test là một bảng theo tên HV, ghi MT gần nhất, mở dòng ra MT cũ (N487 ④); bấm "MT 3" mở phiếu tại chỗ, bấm điểm môn mình thì sửa. Phiếu phải giữ Chỉnh lịch, Khôi phục, Dịch của trang Hồ sơ MT.

### 42c · Trang Duyệt
1. Kê đủ loại thẻ: mã có 21 khoá (`shared/domain/yeuCauDuyet.ts`), ghi loại nào còn sinh mới, loại nào chỉ còn thẻ cũ. Thẻ cũ vẫn mở được.
2. Máy chủ trả theo trường: Hiện tại · Đề nghị · Lý do · Căn cứ · Duyệt thì · Từ chối thì · Quá hạn. Dòng "Quá hạn" đọc từ N334, loại nào không tự xử thì ghi "vẫn chờ".
3. (N493) Hai cột; khối đầu thẻ như panel việc, Duyệt / Từ chối ở ô bên trái; hàng lọc: tìm · Mọi loại · Mọi lớp · Chờ duyệt / Đã xử lý; chọn nhiều chỉ ở loại đang cho duyệt nhiều; giữ Trả lời, Đã xử lý, Huỷ quyết định.
4. Quyền không đổi: Head, GĐCN, QT; CX chỉ thẻ Ý thức; Admin không.

### 43a · Đầu Hồ sơ HV, Hành trình
Đầu hồ sơ ba nhóm (Điểm · SOS và PA · Ý thức), TVV đứng trước, khối Công việc của 41c. Tab Hành trình đứng cuối: một tuyến một mốc, bấm mốc ra khung việc hoặc phiếu. BPXL chỉ thấy "SOS n"; việc tay chỉ người liên quan và quản lý thấy. Quay lại luôn về Hồ sơ Lớp, GV lớp cũ về lớp mình dạy.

### 43b · Chuyển lớp, bàn giao
Ô "Tạo bàn giao" đã có. Đổi luật khi KHÔNG tích: Case, PA sang GV mới đúng ngày vào lớp; một tin "Nhận Case · n HV"; dòng "Nhận từ [GV cũ]"; kỳ dở ghi "Chuyển lớp", không tính thiếu cho ai. Lớp mới chưa có GV môn: giữ ở GV cũ (N465). Chuyển lớp hiện ở cả hai lớp. Thử trên bản chép thật như 32e, 32f: đường chuyển, chuyển rồi về lớp cũ, Hoàn tác.

### 44 · MT 4.1
Đọc `../2026-12-25-gop-y-buoi-hop/ghi-chep/E-mt41.md`. Không vào Overall, SOS, Case, Phân tích, Báo cáo PH. Chi tiết viết khi tới lượt.

## 5. PTA làm trước khi giao mỗi đợt

1. Đối chiếu lời chủ SP lúc duyệt v75, sửa phiếu.
2. Viết bước chi tiết (tên hàm, phép kiểm, giá trị) của phiếu sắp mở; xem lại `ban-do-code.md` vì số dòng sẽ lệch sau khi gộp nhóm 35 đến 38.
3. Kiểm phiếu nào chung tệp với phiên đang chạy.
4. Chọn chỗ chạy: máy trống thì chạy local, còn không thì đưa lời giao cho account kia.
