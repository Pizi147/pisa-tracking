# Kế hoạch code sau khung v75 (Đợt 39 đến 44)

> **KHUNG v75 ĐÃ DUYỆT 26/12 (N506).** Đợt 39 đang giao; đợt sau PTA viết bước chi tiết rồi mới giao. **Rà lại 26/12 chiều:** đối chiếu từng lời N477 đến N510 với phiếu, thêm phần sót, sửa chỗ trái lời muộn hơn; dòng nào có chữ "(rà 26/12)" là mới thêm. Phiên code đọc: tệp này · `../2026-12-25-gop-y-buoi-hop/luat-moi.md` (luật thắng) · khung `thiet-ke/v75/` · `ban-do-code.md` cùng thư mục (tệp, hàm, phép kiểm của từng phần).

**Đích:** web chạy đúng 12 màn của khung v75, giữ mọi thao tác đang có.

**Cách chia:** một phiếu = một PR = một màn hoặc một luồng (K12, K13). Hai phiếu cùng lúc thì không chung tệp. Phiếu lớn chia việc nhỏ, mỗi việc có phép kiểm riêng, xong việc nào commit việc đó.

## 1. Phải vào main trước

35a, 35b, 35d, 35c, 36b, 36a, 36c, 37a, 37d, 38: **đã vào main hết (26/12).** Lý do hồi đó: `cases.ts`, `CapNhatTuan.tsx`, `mywork.ts`, `loaiYeuCau.ts`, `StudentDetailPage.tsx`, `DauTrangLop.tsx`, `attempts.ts` đang nằm trong các nhánh đó.

## 2. Thứ tự

| Đợt | Phiếu | Phần cũ | Màn v75 | Chờ | Migrate | Quyền | Model · effort (B: Sonnet 5.6 · xhigh) |
|---|---|---|---|---|---|---|---|
| 39 | **39a** Công việc: cây hạng mục, một hàm "Chấm Test n" (chi tiết `39a-cong-viec.md`, ba PR: 39a-1, 39a-2, 39a-3) | P2 | 2 | 35c, 36c | không | có (góc nhìn Admin) | Opus 5.6 · high |
| 39 | **39b** Mô tả Case, Kết quả PA (chi tiết `39b-case-pa.md`, hai PR) | P9 | 4 | 35a | không | **có** (GV kết thúc PA phải qua Head) | Opus 5.6 · high |
| 39 | **39c** Phân tích SOS, Phân tích lớp (chi tiết `39c-phan-tich.md`) | P21, P20 | 9, 8 | 39b | không | có (BPXL không thấy) | Opus 5.6 · high |
| 39 | **39d** Người theo dõi hiện đủ ở mọi khung việc (N494) | `theo-doi.md` T1 | 5 | **41c** xong mã, đang rà quyền (`phong/dot-41c-khoi-cong-viec`, nền `aeec91a68`) · 40a-2 đang làm (`phong/dot-40a-2-o-cham`) · 40c-1 (39a-3, 39g, 40a-1) · 42a-1 (39a-3, 39d, 41b, 51) sau 41c |
| 40 | **40a** Trang Test, hộp chấm, khối "Chưa chấm đủ", Tổng quan | P6, P7, P22 | 3, 10 | 39a, 35d, 37d | không | có (GVCN) | Opus 5.6 · high |
| 39 | **39e** Admin sửa lớp, HV, tạo lớp (N496 ⑪): **XONG** #3556, #3561 | `../2026-12-26-gop-y-v75/admin-lop-hv.md` | không cần khung | không | không | có | Opus 5.6 · high |
| 39 | **39f** Hộp chuông, tin góc màn gọn (N496 ⑮). Không dọn tin cũ: chủ SP chỉ chê chữ to | N496 ⑮ | chuông | 39a-3 | không | không | Opus 5.6 · high |
| 39 | **39g** Khung hay gạch chân, nút mở rộng nổi (chi tiết `39g-khung-gach-nut-mo.md`) | N506 ①② | mọi màn | không | không | không | Opus 5.6 · high |
| 40 | **40b** Vi phạm, nút Khôi phục | P19 | 7 | 35b, 37b | **có** | có (ô đề xuất, Khôi phục) | Opus 5.6 · high |
| 40 | **40c** Danh sách Học Viên, trang đầu của GV (chi tiết `40c-danh-sach-hv.md`, hai PR) | P1 | 1 | 39a | không | **có** ở 40c-2 (GVCN chọn bước tiếp) | Opus 5.6 · high |
| 41 | **41a** Bài test quá 30 ngày | 35e | 3 | 40a | không | có | Opus 5.6 · high |
| 41 | **41b** GVCN chọn kỹ năng, bước SOS | P11 | 5 | 39b, 40b | **có** | có | Opus 5.6 · xhigh |
| 41 | **41c** Khối Công việc ở hai hồ sơ | P14 | 6, 8 | 39a, 40b | không | có | Opus 5.6 · high |
| 42 | **42a** Case trong tuyến SOS, Đang theo dõi | P12 | 5 | 41b | không | có | Opus 5.6 · xhigh |
| 42 | **42b** Hồ sơ Lớp, Mock Test theo từng HV | P8 | 8 | 41c, 40a | không | không | Opus 5.6 · high |
| 42 | **42c** Trang Duyệt | P18 | 5 | 41b, 40b | không | không đổi | Opus 5.6 · high |
| 42 | **42d** Tiến độ trên lớp, Báo cáo tháng / tuần (N494) | mẫu v72 | 8 | 42b | **có** (42d-1) | không đổi | Opus 5.6 · high |
| 42 | **42e** Khung việc vừa sinh: nền, SOS, Vi phạm, Tình hình học tập (N494) | `theo-doi.md` T2 việc 1–3 | 2, 5, 7 | 40b, 41b | không | có (chỉ trả việc được xem) | Opus 5.6 · high |
| 43 | **43a** Đầu Hồ sơ HV, Hành trình | P13 | 6 | 42a, 42b | không | có (ai thấy mốc nào) | Opus 5.6 · high |
| 43 | **43b** Chuyển lớp, bàn giao | P23 | 11 | 42a, 36b | không | có (ai giữ Case) | Opus 5.6 · xhigh |
| 43 | **43c** Khung việc vừa sinh: chuyển lớp, đổi GV, duyệt… (N494) | `theo-doi.md` T2 việc 4–5 | 11, 5 | 42e, 43b | không | như 42e | Opus 5.6 · high |
| 44 | **44** MT 4.1 | P17 | 3, 8 | 43a | có thể | không | Opus 5.6 · high |

Xong Đợt 44 mới bấm thử theo vai một lượt (K13). Màn 12 là bảng tra: dùng làm bảng đối chiếu cho 39a, 41c, 42a.

**Đợt 39 đã viết chi tiết:** `39a-cong-viec.md`, `39b-case-pa.md`, `39c-phan-tich.md`, 39d ở `../2026-12-26-gop-y-v75/theo-doi.md` T1; lời giao dán được ở `loi-giao-39.md` (bốn lượt: 39a-1 + 39b-1, rồi 39a-2 + 39b-2, rồi 39a-3 + 39c, rồi 39d). **39b-3** (quay lại học, đổi lớp: hạn tính lại) ở cuối `39b-case-pa.md`, chạy lúc nào cũng được. Việc nhỏ chưa có chỗ gom ở **Đợt 52** `../2026-12-26-dot-52/ke-hoach.md`. Đợt 40 trở đi: đề bài cho người viết ở cuối tệp này.

Mỗi lúc tối đa ba phiếu, vì cả máy một lượt check (K20). Chạy cloud thì phiên cloud tự check.

### Các lượt chạy (PTA 26/12 tối, theo dòng "Phải vào main trước" của từng tệp chi tiết)

Phiếu cùng một lượt chạy cùng lúc được; lượt sau chờ các phiếu ghi trong ngoặc vào main.

| Lượt | Phiếu |
|---|---|
| 1 | 39a-1 · 39b-1 · 39g · 49a: **XONG** #3578 |
| 2 | 39a-2 · 39b-3 · 39b-4 · 40b-1 · 40b-2 · 49b · 51 · 52 · 53a · 53e: **XONG** #3586 (26/12 tối). 50a-1: **XONG** #3590. 39b-2: **XONG** #3592 |
| 3 | 39c, 39b-5: **XONG** #3595. 50a-2, 53b: **XONG** #3598. 39a-3: **XONG** #3601 |
| 3b | **54: XONG** #3601 · **50b-1: XONG** #3604 · **50b-2: XONG** #3606 · **53c: XONG** #3610 (27/12) |
| 4 | 39d, 41b, 40a-1: **XONG** #3604 (27/12) · 39f: **XONG** #3609 (27/12) |
| 5 | **41c: XONG** #3606 (27/12) · 40a-2: **XONG** #3609 (27/12) · **42a-1: XONG** #3612 (27/12) · **40c-1: XONG** #3616 (27/12) |
| 6 | 41a: **XONG** #3613 (27/12) · **42a-3** panel Case bốn bước (N520, N521): **XONG** #3615 (27/12) · **42a-2: XONG** #3616 (27/12) · **40c-2: XONG** #3619 (27/12) |
| 7 | **42b-1: XONG** #3618 (27/12) · **42b-2: XONG** #3620 (27/12) · 43b-1 (39b-3, 42a) không cùng lúc với 42b |
| 8 | 42c (39b-2, 40b, 41b, 49b) · 42d-1 rồi 42d-2 (42b) · 42e (40b, 41b), lần lượt nếu đụng `PanelViec.tsx` |
| 9 | 43b-2 (43b-1, 42b-2) · 43a-1 rồi 43a-2 (42a-2, 42b-2, 42d) · 43c (42e, 43b, 39d, 40c-2) |
| 10 | 44 (43a) |

**CHẠY TIẾP 28/12 tối (N530): Đợt 56 (N529, N531) và 42e cùng lúc, rồi 43a-1, 43a-2, 43c, 44. Đợt 57 (N532, `../2026-12-28-dot-57/ke-hoach.md`): 57a, 57b chạy song song ngay; ô Chọn TVV ở dòng lớp chờ 42e. 43a-1 làm trước Việc 1 đến 3, Việc 4 chờ 42e.** Trước đó: **LÀM TIẾP từ 27/12 chiều (N523).** Mở trước: 43b-1 và 42d-1 (không chung tệp). Rồi 55a (N522, `../2026-12-27-dot-55/ke-hoach.md`), 42d-2, 55b; 42c và 42e sau khi 43b-1 vào main, lần lượt.

**PTA quyết sau khi rà 40b-2:** Head, GĐCN, CX, Lead TVV, Admin vẫn giữ nút Xử lý ở dòng Đã ghi nhận (K11) · tầng Bậc của lớp gập sẵn · số cạnh tab Vi phạm chỉ đếm Cần xử lý như khung: làm cùng 41c (Hồ sơ HV) và 42b (Hồ sơ Lớp) · ô "Chọn TVV" ngay trong dòng lớp: 42b · Khôi phục vi phạm người xoá chưa có Hoàn tác (K5), nút "Khai cấp bậc" mở khung tên "Xác nhận / sửa cấp bậc": 53c.

**Cỡ chữ các màn v75:** theo khung (15, 18, 22 px), mỗi màn một ngoại lệ hẹp ở `prNenTypoMau` như `.vp4-`; khung đã duyệt thắng dòng "làm 16 / 22" cũ ở `trang-thai.md`.

**Lỗi, chỗ hở PTA ghi 26/12 tối, cho 53b hoặc 53c:** câu lỗi trả theo từng dòng (`failed[].message`) chưa có bản Anh · khối "Khi lưu, web sẽ" ở Lộ trình dịch cùng 40c-2 · hướng dẫn QL còn câu "TVV chỉ báo PH khi có Meeting CX / GĐCN" · HV Tạm dừng xếp thẳng lớp khác chưa có nút Hoàn tác trên web · cẩm nang (`docs/cam-nang`) còn chữ họp cũ, in lại sau Đợt 44 · web ghép tên môn thẳng vào đường API (50a-2, mục 7 của `ban-giao-50a-1.md`).

**Để sau, chưa có phiếu:** (đính kèm bảng điểm ở Nhập KQ: KHÔNG làm, N517 ④) · đường `/cham/lich-test/qua-han` web thôi gọi · in lại cẩm nang sau Đợt 44 · nút Xuất Excel tràn mép ở 1280 · Nội dung PA lúc thêm chưa có B / I / U · dòng bài đã làm chưa có ở Hành trình, Báo cáo · link cũ `?nhom=kq-meeting` không gồm họp vi phạm · mũi mở vẫn hiện khi in hướng dẫn (chưa thử) · nút trả lại cả lần xử lý ở lộ trình cũ bấm ra 403 (`baoPhTvv.ts`). · câu trong hộp Xoá kỹ năng "Khôi phục được ngay ở dòng …" chỉ đúng ở hồ sơ Mock (40a-2) · `DESIGN.md` ghi số đo mới: hộp chuông 400, tin góc 340, cột phải Công việc 320 / 300 (39f)

## 3. Luật chung cho mọi phiếu

- Khung đã duyệt quyết định HÌNH; luật quyết định TÍNH NĂNG; giữ mọi thao tác cũ (K11). `khop-khac.md` có bảng thao tác trước → sau, bảng khung → thành phần → ảnh (K12).
- Vào main thì gắn "[N479 SỬA]" vào dòng luật cũ ở `plan.md` 1.6 và ghi số PR ở `luat-moi.md`.
- Hạn mới chỉ áp việc sinh từ ngày lên bản (N325). Phiếu có migrate, hoàn tác, đổi trạng thái: thử trên bản chép thật (K22), chạy migrate hai lần, so trước và sau.
- Nhiều phép kiểm đọc thẳng chữ trong mã web. Bố cục đổi thì sửa phép kiểm theo luật mới, ghi rõ phép nào đổi và vì sao; không xoá phép giữ quyền, mất dữ liệu, hoàn tác.
- Phiếu đụng quyền: PTA chạy `/security-review`. Phiếu có migrate, sinh việc, đổi người giữ: `/code-review high` (K30).
- Bảng câu K19 trong mô tả PR; dòng "Tốc độ + compute" có số đo trước và sau (K18); đường API mới có trần ở `tests/tocDoDuong.ts`.
- Không tên thật HV. Không commit ảnh.
- **(N497 ①, rà 26/12) Chữ không đè cột:** mọi phiếu có bảng làm theo `../2026-12-26-gop-y-v75/lan-5.md` mục 1; phép kiểm đo ở 1280, 1440, 1920, và mở lúc hẹp rồi kéo rộng.
- **(N501 ⑤, rà 26/12) Ô chờ chấm, chữ "chờ …" không màu vàng:** `lan-7.md` mục 5, mọi phiếu có bảng điểm, dải Sắp chuyển, Bàn giao.

- **(N495 ⑥) Mọi panel việc MỘT bề rộng 720 px**, kể cả khi đè lên Hồ sơ, Danh sách, Test, form Ghi vi phạm. Đặt ở một chỗ (khung panel chung), không để từng màn tự đặt. Phiếu nào đụng panel trước thì làm; 39a-2 làm khung chung.

- **(N496 ⑨ ⑭) Phân tầng, áp mọi phiếu có giao diện:** ba nền (trang, `--tang-cha`, `--tang-con`), không pha màu chữ vào nền, không dải rộng `surface-2` / `surface-3`; chỗ mở ra có nhãn cột, chính đậm phụ nhạt, hai loại thông tin là hai khối. Chi tiết: `../2026-12-26-gop-y-v75/lan-4.md` mục "Dùng chung"; mẫu: Phân tích › Kỹ năng và phương án. Phiếu soát cả chỗ khung không vẽ trong màn mình đụng, giao diện tối trước. 39a-2 (khung chung) khai hai biến ở `index.css`.
- **(N496 ④)** Ô Theo dõi chỉ ghi tên, không chữ "việc chính".
- **(N506, N511, rà 26/12) Chữ bấm được và nút mở:** `DESIGN.md` T6, T7. Sang trang khác thì thêm lớp `di-trang`, mở hoặc sửa tại chỗ thì `tai-cho`; mũi mở nội dung bên dưới luôn là `MuiTenMo` / `MuiChev noi` (`ui/HangNhom.tsx`), không tự vẽ.
- **(N502) Compute và dòng đọc Turso:** đọc bảng ở `../2026-12-26-giam-doc-turso/ke-hoach.md` mục 5 trước khi code (nặng nhất: 40c, 41c). Đường mới hoặc đổi: đo dòng đọc trước / sau bằng `scripts/do-doc/`. Mọi đợt sẽ lên web cùng lần đó vào main rồi thì làm lượt 2 (mục 6 của tệp đó).

## 4. Từng phiếu

### 39a · Công việc
**Xong là:** mọi vai mở Công việc thấy cây mới; số "Chấm Test n" bằng nhau ở Danh sách, Hồ sơ Lớp, Công việc, Test.
1. `shared/domain/tongQuan.ts`: đổi `MUC_CV`, `NHOM_VIEC_LABEL`. **(N495 ⑫) Không còn hạng mục Chấm bài: Chấm Test, Chấm Speaking nằm đầu mục Học thuật.** Học thuật = Chấm Test · Nhận Case · Mô tả Case · Phương án · Kết quả PA · Phối hợp SOS · Tình hình học tập · Xét kỳ vọng sau lên FT · Khác. Ý thức & PH = Vi phạm · Trao đổi với PH · Khác. Khoá cũ của việc tay đã lưu đọc được qua `HANG_MUC_CU` (không migrate). Phép kiểm: mỗi loại việc máy sinh nằm đúng một mục; việc tay cũ `phoi-hop`, `tinh-hinh`, `ky-vong` về đúng nhóm mới; link cũ `?nhom=` vẫn mở.
2. Một hàm đếm "Chấm Test n" ở máy chủ (quá hạn + tuần trước; Speaking thêm tuần này), thay các chỗ đếm riêng ở `canCham.ts`, `mywork.ts`, `hocVienLop.ts`. Phép kiểm: bốn nơi ra cùng số với GV L R W, GV Speaking, GVCN, Head cũng dạy.
3. Dòng Chấm Test gộp theo tuần: 1 hoặc 2 lớp ghi mã, từ 3 lớp ghi số lớp; hạn sớm nhất; bấm sang trang Test, mở tuần cũ nhất còn bài. Speaking chung là dòng riêng.
4. Cột "Lớp của tôi": bốn chip Học thuật (đã cộng việc chấm) · Ý thức & PH · Hồ sơ · Vận hành (N495 ⑫).
5. Admin có ba góc nhìn: của tôi · của GV · tất cả (N487).
6. (N493) Dòng "n HV": mũi tên sau chữ, tên HV thẳng lề với dòng khác. Cột hạng mục không có mục con. Panel giữ cách chia đôi của web, rộng 720 px ở 1280 và 1440; số ở cột thu lại không đè chữ.
7. (N493) Tên việc rõ đầu việc chính, bỏ "vào W4 SEP": theo bảng `../2026-12-26-gop-y-v75/ten-viec.md`, một chỗ dựng chữ dùng cho dòng, đầu panel, chuông, Nhắc việc, Đang theo dõi.
8. Đo `/my-work` trước và sau; câu trợ giúp nút "?", hướng dẫn, bản Anh.

### 39b · Mô tả Case, Kết quả PA

**(N499 ⑤ và câu nhỏ 1, 5)** HV đổi lớp hoặc quay lại học: kỳ Kết quả PA kế đủ 4 tuần, hạn Thêm PA tính lại, bỏ quyết định Bảo lưu / Dừng học đã tới tuần. PR riêng **39b-3**, Việc 11 đến 13 cuối `39b-case-pa.md`.
**Xong là:** GV gõ vào mẫu có sẵn, chỉ có nhãn thì không lưu được, kỳ thường phải tự chọn quyết định.
1. Nhãn mẫu: Mô tả = Phần cần cải thiện · Nguyên nhân · Ví dụ. Kết quả = Tiến bộ · Vấn đề tồn đọng. Hàm chung bỏ nhãn rồi đếm chữ, dưới 8 ký tự thì chưa lưu. Dùng cho cả web và máy chủ.
2. Dòng "Bài / dạng bài + kết quả" nhiều dòng, gõ tự do, gợi ý chữ đã gõ cùng kỹ năng. Lưu vào cột `metrics` đang có, không thêm cột. Lần ghi cũ đọc như trước.
3. Quyết định kỳ thường không chọn sẵn: Giữ nguyên (ô Hướng cải thiện) hoặc Điều chỉnh (chọn thêm, lý do). Bỏ ô "Lưu xong thì hoàn thành Case". **(N494)** Hai lựa chọn: **Tiếp tục** (ô Hướng cải thiện theo khung Tập trung / Lưu ý, lưu xong thành nội dung PA của đợt tới, đợt cũ giữ nguyên) · **Điều chỉnh** = Thay PA · Xin hỗ trợ Head · Kết thúc PA (lý do bắt buộc, Head duyệt). Nội dung PA có nhãn sẵn Tập trung · Lưu ý như Mô tả Case. PA "Khác": bắt buộc Tên phương án, tối đa 40 ký tự, mọi chỗ hiện tên đó.
4. Kết quả cuối chọn sẵn "Kết thúc Case"; lối kia "Tiếp tục theo dõi": sửa Mô tả và chọn PA mới trong MỘT lần lưu. Case còn PA khác đang chạy thì chưa hỏi kết thúc.
5. Sửa PA (Điều chỉnh, Thay PA, Mini Test) có Hoàn tác (A10). Thử trên bản chép thật: đảo xong mọi bảng như trước.
6. Nhãn ở ô nhận xét MT chỉ chèn khi bấm vào ô trống và điểm dưới kỳ vọng.

**39a-3 thêm (rà 26/12):** HV đổi lớp cùng chi nhánh thì dòng "Xếp lịch MTn" ghi lớp HV đang học, không phải lớp của MT cũ (`worklist/mocQuyChe.ts:17`). **PTA quyết sau khi rà 39a-2 (26/12):** ① Admin "Của GV" gộp dòng như "Tất cả" (trước đó 22 và 16 dòng, dễ gây hỏi). ② Admin có ô "Chọn người" như khung. ③ Việc chấm bài lớp thường ở màn Head / Admin và dòng Mô tả Case ghi "Chấm Test" trước tên bài, như FT. ④ Mục Chấm Test: dòng gộp nhiều GV xếp kỹ năng L R W S G, cột Phụ trách 2 tới 3 GV không cắt. Nút "‹ Công việc" ở trang Test mở từ Công việc: để 40a-1.

### 39c · Phân tích SOS, Phân tích lớp
**Xong là:** Head trả lời được "kỹ năng nào yếu, vấn đề gì, phương án nào có tác dụng" mà không mở từng HV.
1. Một hàm đo "HV tăng điểm / đạt kỳ vọng ở MT sau" theo kỹ năng × loại PA, dùng chung cho hai màn. Định nghĩa viết vào `thiet-ke/HOP_DONG_SO_LIEU.md` trước khi code. Mẫu dưới 5 HV: không ghi %.
2. Màn 9: bảng kỹ năng × phương án theo bộ lọc, mỗi số bấm ra đúng danh sách HV. Lọc chi nhánh, toàn hệ thống. BPXL không gọi được đường này.
3. Màn 8, tab Phân tích lớp: ba câu trả lời, một bảng yếu nhất lên đầu, mở dòng ra HV và vấn đề. **(N494)** Bỏ cột Thiếu TB; Nhóm nguyên nhân; Phương án = bốn loại mặc định + tên PA "Khác" do GV đặt. Màn 9: bảng con số đứng trên, Kỹ năng và Phương án xuống dưới; số không gạch chân; nút chi nhánh giữ như web nay, nổi hơn.
4. Phép kiểm: tổng số ở bảng = số HV mở ra; HV không có MT sau thì không vào mẫu.

### 39d · Người theo dõi (N494 mục 8 ①)

**(N499; N478 câu 20, 21, rà 26/12)** Thêm bốn việc ở `theo-doi.md` mục 4: chuông việc con tới người theo dõi việc chính · tự bỏ theo dõi ở mọi loại việc · việc tay gắn HV tự điền người theo dõi · người theo dõi mặc định cũng nhận tin "Có kết quả".
**Xong là:** mở khung việc nào, chính hay con, cũng thấy ai đang theo dõi; việc đang có trên web tự đủ tên, không cần sửa dữ liệu.
Làm đúng bảng T1 ở `../2026-12-26-gop-y-v75/theo-doi.md` mục 3 (5 việc có tệp và phép kiểm). Không thêm dòng ở Đang theo dõi, không migrate. Trả lời của chủ SP cho 6 câu [HỎI] ở mục 4 của tệp đó thắng khuyến nghị.

### 39f · Hộp chuông, tin góc màn gọn (N496 ⑮)
**Xong là:** hộp chuông và tin góc màn chữ nhỏ lại, mỗi tin tối đa hai dòng, không mất thao tác nào. Chỉ đổi dáng: không đổi máy chủ, nhịp hỏi chuông, số tin, và không xoá tin cũ.
1. Hộp chuông `platform/HopChuong.tsx`: rộng khoảng 360 px, chữ 13 đến 14 px; dòng một là việc và HV, dòng hai là người gửi và giờ; chưa đọc = chấm nhỏ và chữ đậm; tiêu đề dài thì cắt ở cuối dòng hai, trỏ vào thấy đủ.
2. Tin góc màn `ui/Toast.tsx` và khung Nhắc việc góc phải (N327): cùng cỡ chữ, hẹp lại; nút Hoàn tác, Xem việc giữ vùng bấm như nay.
3. Khung "việc vừa giao" là của 42e, KHÔNG làm ở đây (N499 ⑧).
4. Giữ (K11): tin gộp bấm ra từng HV ngay trong hộp · dòng gợi ý bật thông báo đẩy · "đã lưu n bài" ở hộp "Đã xong phần của bạn" · tin chỉ để đọc của 47a · đánh dấu tin · mũi cuối tin không đóng khung.
5. Phép kiểm: danh sách tin và số gọi máy chủ không đổi; ảnh cặp trước / sau, 1440 và 1280, tối trước; tin tên dài nhất, tin gộp 20 HV, hộp rỗng; dùng bàn phím đi hết hộp.
6. **(rà 39a-3, 27/12)** Tin MỚI gọi việc cùng tên với danh sách (`shared/domain/tenViecDu.ts`): nay chuông còn "Trao đổi với PH · Phối hợp SOS · MT2", danh sách là "Trao đổi với PH SOS MT2". Tin cũ giữ nguyên chữ. Đây là chỗ duy nhất được sửa ở máy chủ; khoá gộp tin, người nhận, số tin không đổi.
7. **(rà 39a-3, 27/12)** Cột "Lớp của tôi" ở Công việc rộng 320 px như khung v75 (nay 480), chip xếp dọc bên phải mỗi lớp, để tên việc ở danh sách không bị cắt ("từ MB FT …" ở TVV). Chỉ đổi dáng, bấm chip vẫn lọc như nay.

### 40a · Trang Test, hộp chấm, "Chưa chấm đủ", Tổng quan
> Chi tiết: `40a-trang-test.md`, hai PR (40a-1 trang và khối Thiếu điểm, có đổi quyền GVCN · 40a-2 ô chấm).
**Xong là:** GV mở Test thấy ngay bài của mình; Head, GĐCN, Admin, GVCN (lớp chủ nhiệm) thấy ai còn thiếu bài nào.
Chia hai PR nếu quá 25 tệp: ① trang + khối, ② hộp chấm + lưới.
1. API "Chưa chấm đủ": Tên · Lớp · Còn · Chưa chấm · Chấm thiếu · Hạn gần nhất, mở dòng ra từng bài. GVCN chỉ thấy lớp mình chủ nhiệm (quyền kiểm ở máy chủ). Không nút Nhắc.
2. **(N494)** Tên "Thiếu điểm", gập sẵn, CHỈ ở đầu Test và một dòng ở Hồ sơ Lớp cho GVCN; Tổng quan không có. Góc Theo lớp (mặc định) và Theo GV; bấm cả thanh là tới đúng lớp, đúng tuần; cột "Hạn gần nhất"; đủ điểm thì chỉ "✓ Đã chấm đủ".
3. **(N494)** Trang Test: mọi đường vào ra một trang; bỏ dải Của bạn, Lịch thi thật, Còn trống. **(N496 ⑫) Ô chọn tuần giữ y như web đang có**; GV L R W mở tuần trước (chấm hết thì mở tuần này, N478 câu 4), GV Speaking tuần này; Head đang dạy có lọc "Lớp tôi dạy", mặc định vẫn thấy tất cả. Hàng lớp và danh sách HV hai tầng rõ mà nhẹ (N495 ⑬), cả giao diện tối. Lưới lớp thường: bỏ thanh dưới, rời ô là lưu, nút Vắng ngay tại ô. Nút chi nhánh có icon như web nay, chỉ chi nhánh mình dạy; lưới giữ kỹ năng khác chỉ đọc. Giữ N475: HV đã sang lớp mới thì bài lớp cũ hiện tên HV, "MT0", lớp đang học; tìm và lọc bằng lớp nào cũng ra.
   Khung không vẽ nhưng web đang có thì GIỮ: "Mở tất cả lớp", lọc theo TVV ("Tất cả HV") của Head.
4. Hộp chấm Fast Track: Vắng (vàng) cạnh Lưu; Huỷ điểm đỏ ở ⋯. Lưới lớp thường: xem N495 ⑬ ở ý 3, hết nút nổi.
5. Phép kiểm: GVCN gọi lớp khác bị chặn; hai Speaking chung không đếm hai lần; đổi chi nhánh thì khối và số trên cùng đổi theo.
6. (rà 26/12) Tổng quan, bảng "Người quá hạn": bấm tên TVV, CX đang ra "Không tìm thấy giáo viên này" (`TongQuanVai.tsx:190`): người không phải GV thì mở Công việc của người đó nếu được xem, không thì chữ thường. Câu cảnh báo ghi vắng chưa có bản Anh (`shared/domain/vang.ts:44`).

### 40b · Vi phạm
**Xong là:** bấm vi phạm nào cũng xử lý được, vi phạm máy tự rút thì lấy lại được.
1. Bốn tầng: Cần xử lý · Đang chờ · Bậc của HV · Lịch sử. Mọi vi phạm mở khung có nút "Xử lý" (trừ đã xoá, lộ trình cũ).
   **(N494)** Đã xử lý xong thì không có Xử lý lại, chỉ lần "Chỉ ghi nhận" trong lịch sử có nút Xử lý. Form ghi vi phạm chọn được nhiều nhóm: xem `violations` đang lưu một hay nhiều nhóm trước khi quyết cách lưu.
2. Ô "Đề xuất nâng bậc" của GV: cột mới ở `violations`, mặc định tắt, không sinh việc, GVCN thấy ở khung Xử lý.
3. TVV nhận tin khi có vi phạm mới, không thành việc. GVCN (chưa có GVCN thì Head) cũng nhận: 49a đã làm (N503).
4. **Khôi phục (N492 ①):** dòng "Đã rút · GV không phản hồi" có nút Khôi phục cho GVCN, Head, Admin, người ghi. Bấm thì tính lại vào "3 / 2"; Hoàn tác trả đúng về Đã rút. Thử trên bản chép thật.
5. Phép kiểm: bậc và "3 / 2" của mọi HV trước, sau migrate: 0 khác.
6. (N487 ⑥, rà 26/12) HV chưa có TVV: nút của Head ở phần đồng ý của Hồ sơ HV là "Gán TVV", không phải "Ghi kết quả" (`DongYtHv.tsx:50`); chi nhánh không có TVV nào thì Head vẫn ghi được. Bỏ prop `vua` không ai dùng (`DongYtHv.tsx:71`).

### 40c · Danh sách Học Viên
> Chi tiết: `40c-danh-sach-hv.md`, hai PR (40c-1 không đổi quyền · 40c-2 đổi quyền N499 ②, chạy `/security-review`).

**(N499 ②)** Khung Nhập KQ: GVCN của lớp HV cũng chọn được bước tiếp, lưu một lần. Để trống thì việc về TVV như nay. Máy chủ kiểm quyền; chạy `/security-review`.
**Xong là:** GV mở app thấy ngay lớp nào còn bài, HV nào có việc của mình.
1. Máy chủ: `HangHv` thêm ngày sinh, đầu vào, trong câu đọc sẵn có, không thêm câu cho từng HV.
2. Bảng mới; đầu lớp chỉ thông tin căn bản và số SOS, không Chấm Test, không số việc (N494 mục 9 ②); chip việc ở dòng HV mở khung tại chỗ; dòng khoảng 44 px. Cột co giãn theo `lan-5.md` mục 1: đây là màn chủ SP từng chụp chữ đè nhau.
3. (N493) Cột ô tích bên trái, mỗi trang con một bộ, không Kỹ năng yếu / MT gần nhất / Case; loại lớp mặc định "Tất cả", không ghi quá hạn. Hai cột Ý thức (màu thang ý thức, viền nét đứt khi đang xử lý nâng bậc) và SOS. Đang SOS chia mục theo lớp; Lịch thi chia mục theo tháng, chỉ mở tháng này, sửa ngày thi và ghi chú tại dòng. TVV xem được cả chi nhánh. Giữ ô chi nhánh. Bản vẽ: đề bài `../2026-12-26-gop-y-v75/lan-1.md` phần A.
   **(N494)** Đầu lớp chỉ còn thông tin căn bản và số SOS; Đang SOS xếp theo lớp, ba mức tích sẵn, 20 HV một trang, chọn tới 50, có sang trang; **(N495)** KHÔNG có dòng Chuyển lớp ở Danh sách; tên trang con cỡ chữ thường; Lịch thi: đã thi thì nút Nhập KQ rõ, bấm ra một panel gồm kết quả và bước tiếp, Môn học, Số MT, Thi tiếp luôn hiện, cả ba lựa chọn có ô tích Giao việc (N496 ⑬; máy chủ phải sinh việc gì cho nhánh nào: `lan-4.md` mục "Ghi cho phiếu 40c"); cột lọc có nút thu; Hồ sơ HV là nút chính.
4. Trang đầu của GV là Danh sách; GV chưa có lớp vào Công việc; vai khác giữ như cũ. **(N506 ③) Vào Danh sách thì mọi lớp đều gập, kể cả khi chỉ có một lớp;** chỉ mở lớp khi tham số `mo` có sẵn (Quay lại từ hồ sơ) hoặc đang tìm. Tab Đang SOS, Lịch thi, Lưu trữ, Xuất, + Thêm học viên giữ đủ.

### 41a · Bài test quá 30 ngày
> Chi tiết: `41a-bai-qua-30-ngay.md`, một PR sau 40a-2.
Theo mục "35e" ở `../2026-12-25-dot-35/ke-hoach.md` và `ghi-chep/r3-test.md`. Mốc, kết quả, quyền và chỗ tìm lại phải cùng một PR. Lượt còn ô "GV chưa chấm" không chốt, không SOS (N484); chấm bù khi HV đã thi MT sau thì chỉ ghi điểm.

### 41b · GVCN chọn kỹ năng, bước SOS
**Xong là:** HV lên SOS thì GVCN chọn một lần: kỹ năng nào làm Case, bước nào làm; sau đó GV bộ môn mới có việc.
1. Chỗ lưu "chờ GVCN chọn" và "đã bỏ + lý do" (migrate). Tuyến đang chạy giữ nguyên, không sinh thêm, không mất Case.
2. `chonBuocSos.ts`: nhận cả kỹ năng. Thiếu 0.5 vẫn tích sẵn; bỏ thì ghi lý do. Bỏ kỹ năng và bỏ bước chung MỘT thẻ duyệt, không giữ việc còn lại.
3. Hết ngày hôm sau chưa chọn thì máy mở theo ô tích sẵn, không sinh hai lần.
4. Head từ chối: việc sinh hôm đó, hạn tính từ hôm đó. TVV thấy "GV đang chọn · hạn", "chờ Head duyệt bỏ".
5. Trao đổi với PH hiện ngay khi mở tuyến; GV chọn xong PA mọi kỹ năng thì TVV một tin (N479).
6. (N494) Ô tích ở Chọn bước không đè đường tuyến.
7. (N487 ⑥, rà 26/12) HV chưa có TVV thì bước Trao đổi với PH ở hộp chọn bước ghi "Chưa có TVV · Head gán", không ghi tên Head như người làm (`chonBuocSos.ts:63`); chi nhánh không có TVV nào thì Head vẫn làm được (N499).
8. Phép kiểm: hai người bấm cùng lúc; Hoàn tác mở tuyến; GVCN đổi giữa chừng; HV Tạm dừng rồi quay lại; MT mới khi Case cũ còn mở thì nối, không đẻ thêm.

### 41c · Khối Công việc ở hai hồ sơ
> Chi tiết: `41c-khoi-cong-viec.md`, hai PR (thắng dòng 1 dưới đây: hai nguồn, một luật ai thấy việc của ai, không gộp một API vì tốn thêm khoảng 90 câu).
1. Một API cho cả hai hồ sơ, trả theo cây 39a, có người làm, hạn. GVCN thấy cả lớp, việc của mình trước; GV bộ môn, TVV chỉ việc mình; lãnh đạo thấy hết. Việc tự giao không lộ, kể cả ở số đếm (N226 ④).
2. Hồ sơ Lớp: khung **cột trái (chủ SP chọn, N495 ⑭)**, chữ nhỏ, có nút thu; **(N496 ⑧) mở sẵn ở mọi tab, không bao giờ tự thu, nhớ lựa chọn thu / mở khi sang tab khác**; lọc Hạng mục, Người phụ trách, công tắc "Chưa làm" bật sẵn. Việc chuyển lớp, bàn giao ở Hồ sơ HV đứng đầu, nền nhạt. Bấm việc mở khung ngay tại đó.
3. "Việc khác với HV này · n" trong khung việc, mỗi việc vẫn đóng riêng.
4. Phép kiểm quyền cho từng vai trong bảng màn 12.

### 42a · Case trong tuyến, Đang theo dõi
> Chi tiết: `42a-case-trong-tuyen.md`, hai PR nối nhau (42a-1 tuyến, Đổi bước, PA cùng loại · 42a-2 Đang theo dõi).
1. Tuyến có khối Case của từng kỹ năng; việc chính bỏ nút Hoàn thành, đóng khi hết bước và hết Case. Chỉ còn Case thì không hạn, không đỏ.
2. Đang theo dõi: "Đang phối hợp" mở, "Chỉ còn Case · n" gập, Head gộp theo lớp, số trên tab không đếm phần gập. Người theo dõi Xử lý vi phạm có dòng (A9). (N493) Bỏ nút "Đã giao": việc mình giao là mục "Bạn giao · n" đứng đầu danh sách.
3. PA quy chế cùng loại: chỉ bấm Xác nhận, cạnh đó "Đổi phương án".
4. Thử trên bản chép thật: tuyến đã hoàn thành trước ngày lên bản không tự mở lại.

### 42b · Hồ sơ Lớp
> Chi tiết: `42b-ho-so-lop.md`, hai PR nối nhau (42b-1 bốn cách xem, Mock Test · 42b-2 Sắp chuyển, tách tab, SOS).
Thẻ đầu hai cột có TVV ở hàng người; bốn cách xem theo thứ tự Tổng hợp · Tiến độ trên lớp · Test · Kết quả đầu ra LT Normal; Test là một bảng theo tên HV, ghi MT gần nhất, mở dòng ra MT cũ (N487 ④); bấm "MT 3" mở phiếu tại chỗ, bấm điểm môn mình thì sửa. Phiếu phải giữ Chỉnh lịch, Khôi phục, Dịch của trang Hồ sơ MT.
**(N494)** **(N495 ②, N496 ①)** Dải "Sắp chuyển" nổi rõ trên bảng Học viên, nền xanh lớp học riêng (N497 ②, `lan-5.md` mục 2: ngoại lệ có chủ ý của luật ba nền, đừng bỏ), mở ra có nút Viết / Đọc bàn giao mở panel, thay thanh công việc chuyển lớp; tuần vào lớp bắt đầu thì HV rời dòng đó, dòng HV có "Mới vào" và "Đọc bàn giao" (N496 ③: tới 2 tuần sau khi đủ bàn giao, chưa đủ thì hết 1 tháng tự mất; sau đó xem, sửa ở Hành trình). **(N498 ①, N501 ④, N506 ④; thay N496 ⑦)** Bấm dòng SOS mở thẳng tuyến; mũi tên đầu dòng mở lịch sử NGAY DƯỚI HV, mỗi MT từng SOS một thanh, có cột "So với đợt trước" (`lan-6.md` mục 1); HV từng SOS nay hết thì ở khối riêng "✓ Không SOS n" (`lan-7.md` mục 4). Chữ luôn là "Không SOS", không ghi "Hết SOS". **(N496 ⑥)** Bề rộng cột mọi trang con chỉnh theo khung. Kết quả đầu ra làm tại chỗ; cột W có W1, W2 chữ nhỏ; menu ⋯ chia tầng, chung với Hồ sơ HV; Tình hình học tập bấm vào mở khung tuyến. Hai tab "Ý thức - Vi phạm" và "Tình hình học tập - SOS" tách riêng như khung (N477 mục 6e). Đầu lớp ở bản tiếng Anh còn "33 HV" (`DauTrangLop.tsx:214, 303`): sửa luôn. Tiến độ trên lớp và Báo cáo tháng / tuần tách ra phiếu 42d.

### 42c · Trang Duyệt
> Chi tiết: `42c-trang-duyet.md`, một PR, sau 39a-2, 39b-2, 39g, 40b, 41b, 49b.
1. Kê đủ loại thẻ: mã có 21 khoá (`shared/domain/yeuCauDuyet.ts`), ghi loại nào còn sinh mới, loại nào chỉ còn thẻ cũ. Thẻ cũ vẫn mở được.
2. Máy chủ trả theo trường: Hiện tại · Đề nghị · Lý do · Căn cứ · Duyệt thì · Từ chối thì · Quá hạn. Dòng "Quá hạn" đọc từ N334, loại nào không tự xử thì ghi "vẫn chờ".
3. (N493) Hai cột; khối đầu thẻ như panel việc, Duyệt / Từ chối ở ô bên trái; hàng lọc: tìm · Mọi loại · Mọi lớp · Chờ duyệt / Đã xử lý; chọn nhiều chỉ ở loại đang cho duyệt nhiều; giữ Trả lời, Đã xử lý, Huỷ quyết định.
   (N494, N495 ⑪) Một khung kẻ liền: Hiện tại | Đề nghị cạnh nhau, Lý do, Căn cứ, Duyệt thì | Từ chối thì cạnh nhau. Giá trị đậm, nhãn nhạt.
4. Quyền không đổi: Head, GĐCN, QT; CX chỉ thẻ Ý thức; Admin không.

### 42d · Tiến độ trên lớp, Báo cáo tháng / tuần (N494 mục 6 ⑤ ⑥)
> Chi tiết: `42d-tien-do-bao-cao.md`, hai PR nối nhau sau 42b: 42d-1 Tiến độ (CÓ migrate, chỉ thêm) · 42d-2 Báo cáo.

**(N497)** Tiến độ: làm theo `../2026-12-26-gop-y-v75/lan-5.md` mục 3 (gõ điểm, chọn tuần, tab kỹ năng). Mọi phiếu có bảng: mục 1 (chữ không đè cột ở mọi bề ngang).
**(N501, thắng N498)** Làm theo `../2026-12-26-gop-y-v75/lan-7.md`: mục 3 (ô chấm) cho phiếu này; mục 2 (trỏ chuột) đã được 39g thay (N506); mục 4 cho 42b, **chữ ghi "Không SOS", không ghi "Đã hết SOS" / "Hết SOS" (N506 ④)**: đầu khối "✓ Không SOS n", cột ngày "Không SOS từ", kết quả từng đợt "✓ Không SOS"; mục 5 (ô chờ chấm không vàng) cho phiếu có bảng Mock Test, Bàn giao; mục 1: giữ khung điểm Hồ sơ HV của web, không code bảng tạm. **(N498)** Làm theo `../2026-12-26-gop-y-v75/lan-6.md`: mục 3 và 5 (Báo cáo, cột Tiến độ) cho phiếu này; mục 1 (SOS) cho 42b; mục 2 (Phân tích lớp) cho 39c; mục 4 (Chốt lộ trình) cho 43b. Luật trỏ chuột: 39g.
Hình theo khung v75 màn 8; tính năng giữ đủ như web nay: **(N496 ⑤) mỗi HV × kỹ năng × tuần có MỘT nhận xét và 0, 1 hoặc nhiều bài; bài chung cả lớp, chung nhóm đã tích, hoặc riêng một HV**; hàng "Cả lớp" điền cho HV còn trống; mọi ô được bỏ trống; thang /10, band, không điểm. Dữ liệu tiến độ nay lưu thế nào, có cần migrate không: xem trước khi viết kế hoạch chi tiết, lưu khi rời ô, Hoàn tác, quyền theo cột; Báo cáo: mức theo tiêu chí, Đặt nhanh, Không báo cáo, Ghi điểm, Chỉ tiếng Anh, Excel, PDF, đợt tháng và đợt Progress / Final, **đổi người phụ trách cho cả một kỹ năng hoặc từng HV, lớp thường và FT (32b, N495 ⑨: không được mất).** Hai màn thì hai PR.

### 42e, 43c · Khung việc vừa sinh (N494 mục 8 ②)
> Chi tiết: `42e-khung-viec-vua-sinh.md` (42e: Việc 1 đến 7 · 43c: Việc 8 đến 13, sau 39d, 40c-2, 43b).
**Xong là:** bấm lưu một thao tác có giao việc thì khung việc đó hiện ngay tại màn đang đứng; đóng thì đứng lại đúng chỗ cũ.
Làm theo mục 2 và bảng T2 của `theo-doi.md`. Mẫu có sẵn: + Giao việc (`worklist/PanelViecNhap.tsx`). Hộp chờ 5 giây trước khi giao (N367) giữ nguyên.
**42e thêm (N494 mục 6 ⑩, rà 26/12): TVV hỏi tình hình là tuyến BA bước.** TVV hỏi → GVCN tổng hợp trả lời → **TVV báo PH**. Nay GVCN trả lời xong là hết (`tinhHinh.ts` `traLoiTinhHinh`, `tuyen.ts` khoảng 640 đến 660).
- GVCN lưu trả lời thì sinh việc Trao đổi với PH cho TVV của HV, dùng cột `bp_id` và hàm đang có của chiều GV → TVV; hạn Chủ nhật tuần đó, tối thiểu 4 ngày (N480 ①). Tin "GVCN đã trả lời" gộp vào tin việc mới, không gửi hai tin.
- Hoàn tác trong 2 phút hoặc GVCN mở lại câu trả lời: việc chưa làm thì gỡ, đã có nội dung TVV ghi thì giữ và nói rõ. TVV không cần báo thì bỏ việc như việc Trao đổi với PH khác. HV chưa có TVV: việc Gán TVV của Head.
- Câu đã trả lời trước ngày lên bản không sinh việc (N325). Không migrate; nếu đọc mã thấy phải migrate thì dừng và báo.
- `PhoiHopSosSection.tsx:420` "Thêm bước" ở bảng T2 là mã không ai gọi: bỏ dòng đó.

### 43a · Đầu Hồ sơ HV, Hành trình
> Chi tiết: `43a-ho-so-hv.md`, hai PR nối nhau (43a-1 đầu hồ sơ, tách tab · 43a-2 Hành trình, đổi quyền xem), sau 39a-2, 39g, 40b, 41c, 42a, 42b, 42d.
Đầu hồ sơ ba nhóm (Điểm · SOS và PA · Ý thức), TVV đứng trước, khối Công việc của 41c. **(N494)** ‹ › đứng cạnh tên HV (và tên lớp). Bảng điểm của HV mới chuyển lớp dùng đúng một kiểu với HV khác. Tab Hành trình đứng cuối, gọi "Sự kiện": một tuyến một mốc, bấm mốc ra khung việc hoặc phiếu. **(N496 ③, rà 26/12)** Mốc chuyển lớp, đổi GV có dòng "Bàn giao": bấm ra khung xem, người ghi có nút Sửa; đây là chỗ duy nhất sau khi nhãn "Mới vào" đã mất. **(N477 mục 6e, 6f)** Hai tab "Ý thức - Vi phạm" và "Tình hình học tập - SOS" (nay một tab, `StudentDetailPage.tsx:554`); chuyển lớp cùng lộ trình hiện ở đầu hồ sơ, bấm ra phiếu bàn giao, không có bàn giao thì ra phiếu chuyển lớp. **(N501 ①)** Giữ khung điểm web đang chạy, không code bảng tạm của bản vẽ. BPXL chỉ thấy "SOS n"; việc tay chỉ người liên quan và quản lý thấy. Quay lại luôn về Hồ sơ Lớp, GV lớp cũ về lớp mình dạy.

### 43b · Chuyển lớp, bàn giao
> Chi tiết: `43b-chuyen-lop.md`, hai PR nối nhau (43b-1 máy chủ, sau 39b-3, 36b, 42a · 43b-2 giao diện, sau 43b-1, 42b-2, 39g, 41c).
Ô "Tạo bàn giao" đã có. Đổi luật khi KHÔNG tích: Case, PA sang GV mới đúng ngày vào lớp; một tin "Nhận Case · n HV"; dòng "Nhận từ [GV cũ]"; kỳ dở ghi "Chuyển lớp", không tính thiếu cho ai. Lớp mới chưa có GV môn: giữ ở GV cũ (N465). Chuyển lớp hiện ở cả hai lớp. Thử trên bản chép thật như 32e, 32f: đường chuyển, chuyển rồi về lớp cũ, Hoàn tác.
**Thêm (rà 26/12):**
- **Chốt lộ trình (N498 ⑤):** tích từ 1 HV thì "n đã chọn" và ba ô Bước tiếp, Lớp mới, Tuần hiện cùng hàng "Chọn tất cả", thẳng cột (`lan-6.md` mục 4). Web đã có thanh này (`CuoiKhoaLop.tsx` `apBar`): giữ luật của nó, chỉ đổi chỗ đứng.
- Bàn giao đổi GV đang toàn màn đưa về 720 px (N495 ⑥; 39a-2 cố ý chừa lại cho phiếu này). "Còn chờ …" ở Bàn giao không màu vàng.
- Kết thúc lớp mà có HV hẹn chuyển từ chi nhánh khác tới: hộp hỏi "Huỷ và kết thúc lớp" rồi lại báo lỗi (`xoaKetThucLop.ts:213-215`). Kiểm quyền trước khi hỏi, câu báo ghi tên người phải nhờ; KHÔNG đổi quyền.
- Case đang mời GV mới nhận mà GV cũ nghỉ rồi được khôi phục thì lời mời mất (`cases/owner.ts:750-755`). Hai lượt thêm vào một việc BPXL, hoàn tác lượt trước rồi lượt sau thì hạn dừng ở lượt trước (`lienPhongBan.ts`, trên `traHanNhanTin`).

### 44 · MT 4.1
> Chi tiết: `44-mt-4-1.md`, một PR, không migrate, sau 40a, 41a, 42b, 42d, 43a. Khung chỉ vẽ ở Hồ sơ HV; nơi xếp thứ hai là menu "+ MT" ở Kế hoạch Test.
Đọc `../2026-12-25-gop-y-buoi-hop/ghi-chep/E-mt41.md`. Không vào Overall, SOS, Case, Phân tích, Báo cáo PH. Chi tiết viết khi tới lượt.

## 5. PTA làm trước khi giao mỗi đợt

1. Đối chiếu lời chủ SP lúc duyệt v75, sửa phiếu.
2. Viết bước chi tiết (tên hàm, phép kiểm, giá trị) của phiếu sắp mở; xem lại `ban-do-code.md` vì số dòng sẽ lệch sau khi gộp nhóm 35 đến 38.
3. Kiểm phiếu nào chung tệp với phiên đang chạy.
4. Chọn chỗ chạy: máy trống thì chạy local, còn không thì đưa lời giao cho account kia.

## 6. Đề bài cho người viết kế hoạch chi tiết

Mỗi phiếu một agent (Opus), chỉ đọc mã, ghi một tệp `<mã>-<tên>.md` ở thư mục này, tối đa 220 dòng. Đọc: tệp này · `ban-do-code.md` · `luat-moi.md` · **N493 đến N511** ở `plan.md` (N lớn hơn thắng; N506 thắng N498, N501 về khung và gạch chân) · `lan-1.md` đến **`lan-7.md`**, `theo-doi.md`, `ten-viec.md` · `DESIGN.md` T1 đến T7 · bàn giao các phiếu Đợt 39 đã xong · khung `thiet-ke/v75/y/` của màn đó · mã thật và phép kiểm quanh chỗ sửa. Tệp có: đích và cách làm; bảng tệp; các việc (tệp, chữ ký hàm, phép kiểm đỏ với giá trị thật, lệnh chạy), mỗi việc một commit; bảng thao tác cũ → mới; năm chỗ dễ sai gắn với phép kiểm; số đo tốc độ; câu cần PTA quyết kèm khuyến nghị. Mẫu: `39b-case-pa.md`.
