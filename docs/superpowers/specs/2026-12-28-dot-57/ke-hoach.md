# Đợt 57 · Kết quả đầu ra lớp thường, đọc trước bàn giao (N532)

Trạng thái: **giao 28/12 đêm**, chủ SP dán sang account khác. Hai phần, hai nhánh, hai PR, không chung tệp với nhau, với 42e, 43a-1, Đợt 56, 58. Cả hai: Opus 5.6 · high (phương án B: Sonnet 5.6 · xhigh). Không migrate.

Phần thứ ba của N532, ô "Chọn TVV" ngay trong dòng lớp, đụng `ClassYThucCard.tsx` mà 42e đang sửa: **chờ 42e vào main**, chưa giao.

## 57a · Kết quả đầu ra lớp thường: nhận xét, quyết định, Chốt ngay từng dòng

**Đích.** Head mở Hồ sơ Lớp của lớp thường › Học viên › Kết quả đầu ra: mỗi HV một dòng, đọc nhận xét của GVCN, chọn bước tiếp, lớp mới, tuần rồi bấm Chốt ngay ở dòng đó. GVCN ghi nhận xét ngay trên dòng.

**Khung:** `thiet-ke/v75/y/b-3-dau-ra.js`, hàm `B.veCuoiKhoa` (màn 8, lớp MB FOU 14). Cột: ☐ (người chốt được) · Học viên · Final (bấm ra điểm từng môn) · Kết quả · Nhận xét GVCN · Bước tiếp · Lớp mới · Tuần · Chốt, hoặc "✓ ngày · Bỏ chốt". Tích nhiều HV thì hàng trên cùng thành thanh áp chung và "Chốt n HV".

**Web nay** (`web/src/modules/classes/CuoiKhoaLop.tsx`, dùng ở Hồ sơ Lớp và ở panel Công việc 720): nhận xét ở cột của GVCN và lưu bằng nút, chốt ở thanh cuối.

**Việc**
1. Phép kiểm đỏ trước cho phần logic tách được (điều kiện một dòng chốt được, thiếu gì thì nói đúng thứ đó).
2. Bảng ở Hồ sơ Lớp theo khung. Panel Chốt lộ trình ở Công việc giữ bố cục đang có.
3. Nút Chốt từng dòng gọi đúng đường chốt đang có với một HV, kể cả hộp giao việc (`useHopGiaoViec`), Hoàn tác, Bỏ chốt, kiểm xung đột. Không viết đường API hay luật thứ hai.
4. Nhận xét lưu ngay khi rời ô bằng đường `PUT /classes/:id/danh-gia-dau-ra/:id` đang có: "✓ Đã lưu · Hoàn tác" tại ô, ô vẫn sửa được, không mất chữ đang gõ, giữ kiểm `luc` khi hai người cùng sửa.
5. GIỮ mọi thứ khung không vẽ (K11): "+ Mở lớp mới", MT0, mục tiêu, bổ trợ, Reset bậc, ô "Tạo bàn giao", Lưu nháp, Lý do khi khác gợi ý, Tạm dừng kèm ngày xem lại, chốt nhiều HV, lưới điểm cuối trang, cảnh báo lớp đích trùng lịch. Thứ gì hiếm thì đặt trong dòng mở rộng của HV, không bỏ.
6. Quyền như nay: người không chốt được thấy quyết định dạng chữ; GVCN chỉ sửa nhận xét.
7. Bảng nhiều cột: cân ở 1440 và 1280, không tràn (K9).

**Tệp được sửa:** `CuoiKhoaLop.tsx` (tách tệp con cạnh nó nếu cần), `ClassOverviewPage.tsx` hoặc `TabHocVienLop.tsx` chỉ chỗ gọi, `web/src/index.css` (chỉ thêm lớp `.kqt-*`), phép kiểm mới `dot57a.tests.ts`, `shared/i18n/en/dot57a.ts`, `shared/huongDan/ql.ts` và `gv.ts` chỉ câu nói về Kết quả đầu ra. `server/src/classes/transition.ts` chỉ khi thiếu dữ liệu để vẽ.

## 57b · GV lớp mới đọc trước bàn giao

**Đích.** HV sắp chuyển lớp, GV cũ chưa bàn giao xong. GV lớp mới mở Hồ sơ Lớp › dải Sắp chuyển, bấm "Đọc bàn giao" đọc được phần đã viết; phần chưa viết ghi "Chờ {tên}". Chỉ xem.

**Lời chủ SP (28/12):** "Ok dược xem trước" (N532 ở `plan.md`).

**Mã nay:** hai chỗ cùng một điều kiện "đã xác nhận hoặc đã chuyển" cho phía lớp mới: `phieuBanGiaoGoc` (`server/src/classes/banGiao.ts`, dòng `thay = rows.filter(...)`) và hàm `doc` ở `server/src/classes/daiChuyenLop.ts`. Đưa về một hàm dùng chung rồi mới nới.

**Việc**
1. Phép kiểm đỏ trước: phiếu mới viết một môn → GVCN và GV bộ môn lớp đến đọc 200, thấy đúng môn đã viết, môn kia "Chờ {tên}" · mọi đường ghi vẫn 403 với họ · GV lớp thứ ba 403 · BPXL như nay · hai HV cùng lớp nguồn đi hai lớp: không lộ HV kia (N261) · quyết định bị huỷ thì hết đọc · HV đổi lớp đích thì GV lớp đích cũ hết đọc.
2. Nới điều kiện đọc. Chữ nháp GVCN chưa xác nhận (`luuNhapNhanXet`) không hiện, ghi "Chờ {tên}".
3. Dải Sắp chuyển: có phiếu thì có nút "Đọc bàn giao" ngay, cột Bàn giao vẫn ghi "Chờ …". Chưa ai viết gì: bấm vẫn mở, ghi rõ đang chờ ai, không khung rỗng.
4. Panel đọc ở bản chỉ xem: không nút ghi, không ô nhập. Việc, hạn, chuông, "đủ" hay "chưa đủ" không đổi.
5. `/security-review` bắt buộc.

**Tệp được sửa:** `banGiao.ts`, `daiChuyenLop.ts`, `web/src/modules/classes/DaiChuyenLop.tsx`, phần chỉ xem của `BanGiaoPanel.tsx`, phép kiểm mới `dot57b.tests.ts`, `shared/i18n/en/dot57b.ts`, câu hướng dẫn liên quan. Không đụng `server/src/routes/index.ts`, `students/`.

43a-2 Việc 7 vì vậy KHÔNG làm phần đọc trước nữa.

## Chung
- Cấm đụng: `server/src/yThuc/*`, `web/src/modules/yThuc/*`, `PanelViec.tsx`, `worklist/giaoViec.ts` (42e) · `students/profile.ts`, `StudentDetailPage.tsx`, `ThanhTruocSau.tsx` (43a-1) · `classes/baoCaoPh.ts`, `nguoiVietBc.ts` (Đợt 56).
- `server/src/tests/run.ts`, `shared/i18n/en.ts`: chỉ thêm một dòng đăng ký ở cuối; vướng khi gộp thì giữ cả hai bên.
- Tốc độ: 57a không thêm request khi mở, mỗi lần chốt không nhiều câu hơn chốt một HV nay. 57b không thêm câu nào ở `/classes/:id`.
