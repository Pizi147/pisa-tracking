# Prompt PR-F: GVCN ghi vi phạm rồi "Lưu và xử lý" (N280 ④.3, N289)

**Opus 5.5 · high** (B: Sonnet 5.5 · high). **Mở khi:** PR-D đã merge. Song song được với PR-E.
Đọc `prompt-cdef-chung.md` trước.

**Luật:** N280 · N289 · N159 · N184 · N246.
**Khung:** F1–F5.

## Mục tiêu
GVCN ghi vi phạm cho một HV xong là xử lý luôn trong cùng panel, không phải đóng rồi tìm lại HV.

## Cần làm
1. **Chân form ghi vi phạm:**
   | Trường hợp | Chân |
   |---|---|
   | Người ghi là GVCN của HV, đúng 1 HV, loại Vi phạm (F1) | Đóng · Lưu và xử lý · **Lưu vi phạm** (nút chính) |
   | Nhiều HV (F2) · GV khác (F3) · Chỉ nhắc nhở (F4) | như nay |
   Đổi HV / loại trong form thì nút hiện / mất ngay. Quyền xử lý do máy chủ quyết như nay.
2. **Lưu và xử lý (F5):** lưu vi phạm (cả tệp) thành công → toast "Đã lưu vi phạm · Hoàn tác" → CÙNG panel đổi sang "Xử lý · {HV}". Không lồng panel, không đổi trang. Vi phạm vừa ghi tích sẵn, có chip "Vừa ghi".
   - Lưu hỏng: ở lại form, chữ còn nguyên, không đổi panel. Bấm hai lần không tạo hai vi phạm.
   - Vi phạm đã lưu mà một tệp tải lên hỏng: vẫn sang Xử lý, báo tệp hỏng và cho tải lại, không ghi lại vi phạm.
   - Bấm Hoàn tác khi form Xử lý đang mở: vi phạm vừa ghi rời form; không còn vi phạm nào thì đóng panel.
   - Đóng panel khi chưa xử lý: vi phạm vẫn được lưu, nằm ở "Chờ bạn quyết".
   - HV đang có một lần đang đi (N184): mở lần đó với vi phạm mới chọn sẵn để Gộp, không tạo lần mới.
3. **Form Xử lý** (mọi lối vào, không chỉ từ đây):
   - BỎ ô "Ngày" và "Người thực hiện": máy chủ lấy ngày lưu, người lưu (câu 2).
   - Tích sẵn vi phạm chờ quyết VÀ đã ghi nhận / nhắc nhở còn ở "Vi phạm đang chờ" (luật PR-D), bỏ tích được (câu 4). "Chỉ ghi nhận" vẫn chỉ tính vi phạm chờ quyết.
   - "Ghi chú xử lý" → **"Mô tả cho TVV"** (câu 6).
   - Tích sẵn thêm không được tự đổi bậc đề xuất: cách tính bậc giữ như nay. Thấy số vi phạm tích làm đổi bậc → dừng, hỏi PTA.
4. **Dùng chung trong form:** Nhóm và Môn cùng kiểu ô chọn, cao 32, bo 8; thẻ HV đã chọn và "+ Học viên" bo 8.

## Con trỏ code
- Web `modules/yThuc/`: `RecordViolationPanel.tsx` (`submit`, `taiTep`, `xongHan`, `chan.chinh`, `onDone({ ids, chiNhac })`) · `XacNhanXuLyPanel.tsx` (`tickThem`, `setChon` nay chỉ tích `laCho`, `ngayTh`, `nguoi`, `moLuc`) · `panelYThuc.tsx` (`mo({ loai: 'xu-ly', studentId, tick })` thay panel đang mở).
- Không thêm đường API: lưu bằng đường ghi vi phạm sẵn có, rồi mở form Xử lý.
- `moLuc` (N159, chặn ghi đè khi có vi phạm mới) phải lấy SAU khi vi phạm vừa ghi đã lưu, không thì form tự chặn chính nó.

## Bấm thử ①
- Vai: GVCN, GV bộ môn, GVCN kiêm GV lớp khác, Head, QT × lối vào (hồ sơ HV, hồ sơ lớp, "+ Task", Công việc).
- HV: chưa có gì · đã có ghi nhận + nhắc nhở · đang có lần đang đi · bậc kế cần Head duyệt · RP4+M có Meeting.
- Từng trường hợp ở mục 2; phiên khác ghi thêm vi phạm lúc form đang mở.
- TVV mở việc báo PH: thấy đúng "Mô tả cho TVV".

**Song song:** PR-E cùng sửa `XacNhanXuLyPanel.tsx`, `panelYThuc.tsx`. F sửa form xử lý mới; không đụng nhánh `lanDangDi` / `vua`, loại `'xem'`, trừ chỗ mở lần đang đi với vi phạm mới. Ai merge sau gộp main và bấm lại cả hai.
**Tên PR:** `PR-F · GVCN Lưu và xử lý (N280, N289)`.

## Thêm 20/12 (N295 ① ②, chủ SP chốt)
- **①** Dòng "Đã ghi nhận" ở Vi phạm đang chờ có nút Xử lý cho người có quyền xử lý, mở form Xử lý với vi phạm đó tích sẵn; vi phạm đã vào một lần xử lý thì không có nút.
- **②** GVCN tự ghi vi phạm cho HV đang "Phải xử lý": "Lưu và xử lý" dùng được ngay, gồm cả vi phạm cũ đang chờ.
- Lỗi báo từ PR-D, kiểm rồi sửa nếu đúng: form chọn RP2 mà Tuyến ghi RP1 · link cũ tới việc đã ghi nhận báo "Không tìm thấy việc."

## Chạy cùng lúc PR-C (PTA, 20/12 chiều)
- PR-C đang sửa `XacNhanXuLyPanel.tsx`, `XuLyDaXong.tsx`, `KhoiTuyen.tsx`, `KhungPanel.tsx`, `server/src/yThuc/xuLy.ts`, `tuyen.ts`, `baoPhTvv.ts`. Xem trước ở `D:/Github/Pisa-tracking/.claude/worktrees/pr82-viec-da-giao-775bdf` (CHỈ ĐỌC). F sửa ít nhất ở các tệp này, ưu tiên `RecordViolationPanel.tsx`, `panelYThuc.tsx` và chỗ dòng "Đã ghi nhận".
- PR-C merge trước: F gộp main sau đó, bấm thử lại rồi mới check và chụp ảnh gửi PTA. PR-E mở sau PR-C, không song song với F nữa nếu F chưa xong.
- "Mô tả cho TVV" (câu 6) phải khớp hai phần Mô tả của N293 ⑤ (Mô tả việc chính / Mô tả việc con); lệch thì N293 thắng, ghi ở kế hoạch.
