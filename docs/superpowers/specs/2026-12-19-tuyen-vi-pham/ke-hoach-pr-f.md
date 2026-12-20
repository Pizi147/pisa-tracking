# PR-F · GVCN Lưu và xử lý (N280 ④.3, N289, N295 ① ②): kế hoạch

Viết 20/12/26 từ `origin/main` `48b991d2a`. **Chưa sửa code.** Mockup `thiet-ke/v44/` F1–F5. Không migrate, không thêm đường API.
Thuộc **đợt 1 = C + F + 88 (N299)**: F chỉ code trên nhánh mình, session PR-C gộp nhánh, bấm thử, check, mở PR chung.

## 1. Khung → thành phần → tệp (`web/src/modules/yThuc/`)
| | Thành phần | Tệp | |
|---|---|---|---|
| F1 | Chân: Đóng · Lưu và xử lý · **Lưu vi phạm**, chỉ khi 1 HV + loại Vi phạm + người ghi là GVCN; đổi HV / loại thì nút mất ngay. F2 F3 F4 chân như nay | `RecordViolationPanel.tsx` | MỚI |
| F5 | Lưu xong, cùng panel đổi sang "Xử lý · {HV}", chip "Vừa ghi"; cả hai nơi mở thẳng form (`thaoTacDongHocVien.tsx`, `NutTask.tsx`) | `panelYThuc.tsx`, `XacNhanXuLyPanel.tsx` | MỚI |
| F5 | Chờ quyết, dưới là "Đã ghi nhận, nhắc nhở · n" (còn ở Vi phạm đang chờ), tất cả tích sẵn, bỏ tích được | `XacNhanXuLyPanel.tsx` | SỬA |
| F5 | Ô Ngày, ô Người thực hiện: máy chủ lấy ngày lưu, người lưu | như trên | BỎ |
| F5 | "Ghi chú xử lý" → "Mô tả cho TVV" + chữ Anh | như trên, `viPhamB.ts` | SỬA |
| F1 | Nhóm, Môn cùng kiểu, cao 32, bo 8; thẻ HV, "+ Học viên" bo 8 | `RecordViolationPanel.tsx`, `ChonHocVien` | SỬA |
| N295 ① | Nút Xử lý ở dòng "Đã ghi nhận", tích sẵn vi phạm đó; đã vào lần xử lý thì không có | `StudentYThucSection.tsx`, `ClassYThucCard.tsx` | MỚI |
| – | Lịch sử gập (quá 30 ngày, không tích sẵn), Chèn, Tệp, ba lối bậc, Không xử lý, "Chỉ ghi nhận · n" chỉ đếm chờ quyết | `XacNhanXuLyPanel.tsx` | GIỮ |

## 2. Các ca phải đúng
- Lưu hỏng: ở lại form, giữ chữ. Bấm hai lần: một vi phạm (`idempotencyKey` sẵn có).
- Vi phạm đã lưu, tệp hỏng: vẫn sang Xử lý, báo tệp hỏng + Thử lại ở đó, không ghi lại vi phạm.
- Hoàn tác khi form Xử lý đang mở: vi phạm rời form; hết vi phạm thì đóng panel.
- Đóng khi chưa xử lý: vi phạm vẫn lưu. HV có lần đang đi (N184): mở lần đó, vi phạm mới tích sẵn ở khối Gộp.

## 3. Máy chủ, tốc độ + compute
- Bậc tính theo số lần xử lý, không theo số vi phạm tích → tích sẵn thêm **không đổi bậc**.
- Đã ghi nhận: dùng cờ `dangCho` sẵn có, 0 câu. Nhắc nhở (câu 1): `/y-thuc` trả thêm các dòng còn chờ; `viPhamChon` nhận nhắc nhở đúng HV, chưa rút, chưa vào lần nào; đã vào lần thì hết cờ `dangCho`.
- Cờ "là GVCN" đi kèm `GET /violations/similar` mà form đã gọi: khoảng 1 câu, 0 request. Ghi số đo trước / sau (`tocDoDuong.ts`).

## 4. Hai lỗi báo từ PR-D: cả hai đúng
1. Chọn RP2 mà Tuyến ghi RP1: `quaHeadDuyet` (web) giữ tên bậc kế của máy chủ → ghi bậc đang chọn, gồm cả khi Head / QT áp thẳng.
2. Link cũ "Không tìm thấy việc.": đã dựng lại trên bản chép, khoá `yt-xong:{HV}:{ngày}` chỉ người làm mở được → `worklist/moViec.ts` tìm theo HV + ngày, qua đúng cổng quyền xem HV.

## 5. Phép kiểm máy (`prF.tests.ts`) và ảnh
Quyền (cờ GVCN, GV khác, `yt-xong:` ngoài phạm vi bị chặn) · thiếu ngày / người → hôm nay, người lưu · gửi lại cùng khoá không tạo hai · Hoàn tác vi phạm và lần xử lý trả đúng chỗ · nhắc nhở không đổi luật 3 / 2 tuần, bậc, chỉ hiện một nơi · Tuyến đúng bậc. Sửa phép kiểm cũ theo ô, nhãn đã đổi; chỉ chạy nhóm liên quan.
Mở mỗi màn vừa sửa một lần, 4 ảnh 1440: form ghi F1 · form Xử lý F5 · hồ sơ HV · hồ sơ lớp. Kèm `khop-khac-pr-f.md`, bảng K19.

## 6. Năm tình huống cho lượt bấm cuối đợt
1. GVCN ghi vi phạm cho HV đang có ghi nhận + nhắc nhở → Lưu và xử lý → Lưu xử lý → TVV mở việc, đọc đúng "Mô tả cho TVV".
2. Lưu và xử lý → bấm Hoàn tác khi form Xử lý đang mở; làm lại rồi đóng giữa chừng.
3. GVCN ghi cho HV có lần đang đi → vào khối Gộp, không có lần mới.
4. GVCN bấm Xử lý ở dòng "Đã ghi nhận" (hồ sơ HV, hồ sơ lớp), chọn RP2 → Tuyến ghi RP2, Head duyệt.
5. GV bộ môn và QT mở form ghi: chân như nay; QT mở link cũ của việc đã xong.

## 7. Trùng tệp với PR-C và câu hỏi
Chủ SP duyệt 20/12: cả hai câu theo đề xuất.
- `XacNhanXuLyPanel.tsx`: F chỉ sửa tích sẵn, hai ô bỏ, nhãn, dòng gửi máy chủ, `quaHeadDuyet`; trùng chắc chắn ở điều kiện nút chân form và `tuyenVe`. `xuLy.ts`: hai chỗ nhỏ + một trường. F ghi rõ các chỗ này khi bàn giao để PR-C gộp.
- **Câu 1.** Nhắc nhở vào lần xử lý (nay máy chủ chặn)? Đề xuất: cho vào, vẫn là nhắc nhở, không tính 3 / 2 tuần, không đổi bậc; mỗi lần vẫn cần ≥ 1 vi phạm thật như nay.
- **Câu 2.** Form nhiều dòng vi phạm cho 1 HV có "Lưu và xử lý"? Đề xuất: có, tích sẵn mọi dòng vừa ghi.
