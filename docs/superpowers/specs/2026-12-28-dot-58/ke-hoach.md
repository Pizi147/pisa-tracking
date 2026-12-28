# Đợt 58 · Lỗi nhỏ còn lại (kiểm trên mã 28/12, main `060c58721`)

Trạng thái: **giao 28/12 đêm**, chủ SP dán sang account khác. Một nhánh, một PR. Opus 5.6 · medium (phương án B: Sonnet 5.6 · high). Không migrate, không đổi luật, không đổi bố cục.

1. **Đầu cột bảng Tiến độ trên lớp không dính khi cuộn** lúc bảng rộng hơn khung (từ năm bài một kỹ năng ở 1440). `web/src/modules/classes/LuoiTienDo.tsx` khoảng 412 bỏ lớp `vua`; `.btd-cuon` khi đó là `overflow-x: auto` nên đầu cột không dính (`web/src/index.css` khoảng 1961). Phải dính cả khi cuộn ngang, cột tên vẫn đứng yên, hai bảng cùng trang không lệch.
2. **Bản tiếng Anh còn chữ "HV" viết thẳng:** `StudentsPage.tsx` ("3/7 HV"), `GocLichThi.tsx`, `KyNangPhuongAn.tsx`, `TongQuanVai.tsx`, đầu cột `KetQuaThi.tsx`; tìm theo chữ. Kiểm thêm tiêu đề máy chủ ghép "n HV" ở `phanTich/baoCao.ts`, `chiNhanh.ts` có được dịch lúc hiện không, chưa thì sửa. `CuoiKhoaLop.tsx` để 57a.
3. **"1/4 buổi" ngắt dòng** giữa số và chữ ở PA có tổng số buổi: `CasePanel.tsx` khoảng 1119, `CotCaseHv.tsx` khoảng 55. Dùng cách của `abBuoi` (`paDongBo.ts`).

Mỗi ý: tái hiện trước, phép kiểm đỏ nếu tách được logic (ý 1 đo trên trình duyệt), rồi mới sửa. Không tái hiện được thì ghi lại, không sửa.

**Cấm đụng:** `yThuc/*` cả hai bên, `PanelViec.tsx`, `giaoViec.ts` (42e) · `CuoiKhoaLop.tsx`, `DaiChuyenLop.tsx`, `banGiao.ts` (Đợt 57) · `StudentDetailPage.tsx`, `ThanhTruocSau.tsx`, `profile.ts` (43a-1) · `classes/baoCaoPh.ts` (Đợt 56). `run.ts`, `en.ts` chỉ thêm một dòng đăng ký ở cuối.

## Để sau, không làm ở đây
- Tuyến và Lịch sử của lần xử lý Head duyệt "không nâng bậc" vẫn ghi bậc cũ (`tuyen.ts` 302 đến 312, `board.ts` 309, `xuLy.ts` 660), đổi thành "Không nâng bậc VP": sau 42e, cùng ô "Chọn TVV" ở dòng lớp.
- Phân tích SOS chưa tách "Tái diễn SOS" khỏi "Mới SOS" (`shared/domain/bangLuot.ts`, `phanTich/tongHop.ts`): chờ chủ SP.
