# N207 + N208 — người được giao việc phải làm được việc (12/12)

> **N219 A2 (14/12): ① "chủ tạm" (tự đổi chủ khi ghi phân công) và migrate `prN207` ĐÃ BỎ — trái N217 (không tự đổi chủ). Các dòng về ① / prN207 / N207-1, 2, 5 dưới đây chỉ là lịch sử. Còn giữ: ① b (Case tái phát), ② và N208.**

Nguồn: plan.md N207 (2 lỗi chủ SP báo kèm ảnh, 11/12) · N208 (rà lại luật, logic, workflow).
Luật đối chiếu: plan.md 1.6 (mục 2.3 chủ Case · N69 · N71 · N83 · N140 · N154) và `docs/chuyen-giao-lms/luat-cong-viec.md` mục H.
Kiểm trên bản chép `mig.sqlite` (chỉ đọc, chép ra máy).

Câu hỏi đặt cho từng loại việc: **người nhận việc ở Công việc** = **người máy chủ cho làm** = **người phụ trách hiện ở panel**?

## 1. Đã sửa trong PR này

| # | Lỗi | Gốc | Sửa | Dữ liệu |
|---|---|---|---|---|
| ① a | GVCN Việt Linh không dạy Writing mà nhận việc Case Writing (CP FT 138) | Case tạo 06/10 lúc lớp chưa có GV Writing → về GVCN (luật mục 2.3). Phân công Writing ghi 09/10 (hiệu lực lùi về 20/07), nhưng `ganChuCaseThieu` chỉ gán Case CHƯA có chủ → Case ở GVCN "tạm" không bao giờ chuyển | "Chủ tạm" (chủ là GVCN lớp em đang học, không dạy kỹ năng của Case, em còn ở lớp của Case, Case không đang giữ N140) → ghi phân công / migrate chuyển sang GV đúng kỹ năng, có lịch sử. Lớp vẫn chưa có GV kỹ năng thì giữ nguyên | 5 Case (31, 34, 36, 102, 1795) — migrate `prN207` (một lần), chi tiết `khop-khac-n207.md` |
| ① b | Case tái phát về GVCN không dạy kỹ năng (Case 1795) | `sos.ts`: Case tái phát thừa kế chủ Case cũ nếu người đó còn dạy lớp ở BẤT KỲ môn nào | Chỉ thừa kế khi chủ cũ dạy đúng kỹ năng; không thì chọn theo luật mục 2.3 | (trong 5 Case trên) |
| ② | Kết quả PA ở Công việc của GV cũ Vũ Hương Liên, panel Case lại báo "Chỉ Lưu Nhã Uyên (phụ trách) hoặc Head…" | Máy chủ (`kiemQuyenPa`) vốn cho Liên ghi (N83: kỳ quá hạn thuộc người LÚC HẠN). Chi tiết Case (`kiemXemCase`) và panel số liệu (`ghiDuocPaMany`) tính người giữ từ dòng PA THIẾU cột hạn → ra người hôm nay → `ghiDuoc: false` | Hai chỗ tính bằng dòng đủ cột hạn (cùng Công việc + máy chủ). Panel không hiện khung "Chỉ … làm được" khi người xem ghi được một PA | Không cần ghi dữ liệu |
| N208-1 | Case W1 / W2 ở lớp chỉ phân công ô Writing chung → về GVCN | `chonChuCase` so đúng chuỗi kỹ năng; `nguoiGiuKetQua` + `nguoiLucHan` thì đã coi ô `writing` dạy cả W1 / W2 | Một hàm `oCuaHangMuc` cho chọn chủ, chủ tạm, Case tái phát | Bản chép: 0 Case đang lệch (lỗi tiềm ẩn) |

Phép kiểm: `server/src/tests/prN207.tests.ts` — N207-1, 3, 4 đỏ trên main, xanh sau sửa; N207-2 (Case giữ N140 không đụng) xanh cả hai.

## 2. Cần PTA / chủ SP quyết

| # | Điểm | Hiện trạng | Khuyến nghị |
|---|---|---|---|
| Q1 | Case chưa có chủ của em ĐÃ chuyển lớp: `ganChuCaseThieu` chọn theo lớp của LƯỢT, còn Case mới (`lopChuCase`, N83) chọn theo lớp ĐANG học | Bản chép: 0 Case rơi vào trường hợp này (migrate thử chỉ đổi 5 Case chủ tạm) | Theo lớp đang học, như N83. Riêng Case đang giữ (N140) không đụng. Chưa sửa vì cần chốt cùng N140 (Case cũ thuộc GV cũ tới hết kỳ cuối) **PTA 12/12: để sau** — [XM] trong `khop-khac-n207.md` |
| Q2 | "Đã hoàn thành" (`viecDaXong.ts`): kỳ Kết quả PA đã ghi do GVBM khác chủ Case giữ → tính theo GVBM HÔM NAY, không theo GVBM lúc hạn kỳ | **PTA 12/12 đồng ý — ĐÃ SỬA trong PR này**: `nguoiLucHan` theo hạn kỳ (`cycle_due`); Bổ trợ miễn phí `mt:` (Người dạy) giữ như cũ. Một câu thêm, chỉ khi có dòng như vậy. Phép kiểm `N208 Q2` (đỏ trước sửa) |
| Q3 | 6 Case lệch kỹ năng nhưng đang GIỮ ở GV cũ (N140): 366, 453, 699, 1103, 1513, 1517 | Không đụng. Khi GV cũ xong kỳ cuối, máy thả; lần phân công / chuyển kế gán lại | Giữ như luật N140 **PTA 12/12: giữ N140** |

## 3. Đã rà, không thấy lệch

- Công việc "Kết quả PA" (`mywork.ts`), Tổng quan (`tongQuan.ts`), số liệu (`metrics.ts`), lưới kết quả (`luoiKetQua.ts`), Mini Test (`cuoiKhoa.ts`), bảng kỹ năng Case (`cases.ts`): đều tính người giữ bằng dòng đủ cột hạn, cùng `nguoiGiuKetQua`.
- Xoá PA (`quyenXoaPa`) và quyền ghi (`kiemQuyenPa`) dùng dòng PA đầy đủ.
- Việc Xác nhận Case / Mô tả Case / Xác nhận PA (`dongCase`) và Thêm PA (`support:`) chỉ hiện cho người `suaDuocCase` / `coTheThemPa` cho làm — cùng hàm máy chủ.

## 4. CHƯA RÀ — để đợt sau (PTA 12/12)

Tuyến Vi phạm, Báo PH, Bàn giao, việc TVV / BPXL (N73, N74, N76) — N202 / N203 đã rà tuyến vi phạm và việc TVV ngày 10/12 (`2026-12-10-sau-deploy/ra-soat-task-vi-pham.md`). Đợt này tập trung vào Case / PA, nơi có hai lỗi chủ SP báo.
