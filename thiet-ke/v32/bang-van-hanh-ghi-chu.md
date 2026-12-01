# v32 · Bảng vận hành (Phân tích) — ghi chú mockup

Tệp: `thiet-ke/v32/bang-van-hanh.html` (mở bằng máy chủ tĩnh, `?k=a1&mau=toi|sang`). Ảnh: `thiet-ke/v32/anh/<khung>-<toi|sang>.png`.
Nguồn yêu cầu: chủ SP 02/12 — việc quá hạn VẪN của người giữ, trễ tính cho người đó; Head / Lead chỉ được báo; cần "cơ chế hoặc con số để biết rõ ai quá hạn và không chịu làm việc nhiều"; "gọi bảng đó là bảng vận hành, trong phân tích, vẫn có khung thời gian được chọn".
**Chủ SP duyệt 02/12 kèm sửa — luật N122 + N123 (`plan.md`, #2493).** Mockup đã sửa theo.

## Màn
- Tab **Bảng vận hành** cuối hàng tab Phân tích (Chi nhánh · Thi thật · SOS · Giáo viên · Ý thức · Bảng vận hành). Ai xem: như tab Giáo viên (Head, GĐCN, Quản trị).
- Khung, hàng lọc, dải 4 số, thẻ bảng, số trơn căn giữa, panel số 720 = chép mockup Phân tích v24 (đã duyệt 24/11). Không màu / phông / cỡ chữ mới.
- Hàng lọc: [Chương trình — mờ, không áp dụng] · **Toàn bộ | Chọn khoảng tuần** + hai ô tuần `ONgay` (GIỐNG các tab Phân tích khác — N122; mặc định = các tuần của tháng hiện tại) · [Mọi lớp — mờ] · **Mọi vai ▾** (Mọi vai · GV · GVCN · TVV · BPXL · CX · GĐCN · Head) · Tìm người · Xuất Excel. Chi nhánh ở đầu trang.
- Dải số: Đúng hạn % (trong khung) · Trễ lần (trong khung; n người · TB n ngày / lần) · **Đang quá hạn** việc (hôm nay, đỏ, bấm → panel cả chi nhánh theo người) · Đã xong (trong khung).
- Bảng mỗi người một dòng, hai nhóm cột **Hôm nay** (Đang quá hạn) | **Trong khung** (Trễ · Ngày trễ TB · % đúng hạn · Đã xong). Hàng chân **Chưa có người giữ**.
- **Xếp (N123):** mặc định A–Z kiểu Việt — tên (từ cuối) → tên đệm → họ. Tiêu đề cột là nút xếp: bấm → xếp theo cột (số: nhiều trước ▼), bấm lại đảo chiều (▲); cùng giá trị → A–Z. Cột đang xếp: chữ đậm + dấu, `aria-sort`. 375: hàng nhãn trên danh sách là các nút xếp. (Chủ SP thay luật "cấm điều khiển trong tiêu đề bảng" cho bảng này.)
- **Ngày trễ TB** = tổng ngày trễ ÷ số lần trễ (một số lẻ, dấu phẩy; dòng nhỏ "n ngày / n lần"); không trễ → "—".
- Một người nhiều vai: cột Vai "GV · GVCN", ▸ tách mỗi vai một dòng phụ. Lọc một vai → chỉ số của vai đó.
- Số bấm được → panel việc của người: tên (link hồ sơ GV) · vai · khung; tab **Đang quá hạn · Trễ · Đã xong**, mở sẵn tab của ô; nhóm theo vai; cột Việc › (đổi trang tới việc) · Học viên · lớp · Hạn · Xong (chưa xong đỏ) · Trễ.
- ⓘ ở đầu bảng → hộp Cách tính (6 dòng). Không đoạn ghi chú tĩnh trên trang.

## Cách tính (đề xuất máy chủ — đọc từ sổ nghĩa vụ `nghia_vu`, không đường tính mới)
| Số | Định nghĩa |
|---|---|
| Người | `nguoi` của dòng sổ (người giữ lúc hạn — `nguoiChiuViec` / phân công lúc thi). Ai bấm xong cũng tính người giữ (N88: không chữ "làm thay"). `nguoi` null → hàng Chưa có người giữ. |
| Vai | vai của NGƯỜI GIỮ việc lúc hạn (N83 / N92), không gán cứng theo loại việc |
| Đến hạn trong khung | dòng có `han` trong khung, `khong_tinh` null |
| Đúng hạn | `xong_luc` ≤ `han` |
| Trễ | đến hạn trong khung, `xong_luc` > `han` hoặc null (hạn đã qua) |
| Ngày trễ TB | Σ (`xong_luc` hoặc hôm nay − `han`) ÷ số lần trễ |
| Đang quá hạn | hôm nay: `xong_luc` null, `han` < hôm nay, `khong_tinh` null — không theo khung (kể cả > 30 ngày, N81 (3)) |
| Đã xong | đến hạn trong khung và đã xong |

## Khung trong mockup (hôm nay thứ Bảy 28/11/2026 · W4 NOV)
| Khung | Trạng thái |
|---|---|
| A1 | Mặc định · W1 NOV → W4 NOV · A–Z · Mọi vai (1440) |
| A1b | Đang xếp theo Trễ ▼ |
| A2 | Một người nhiều vai — ▸ tách theo vai |
| A3 / A4 | Panel người · tab Trễ / Đã xong |
| A5 | Panel Đang quá hạn (từ dải số) |
| A6 / A7 | Ô Mọi vai mở · lọc GVCN |
| A8 | Đổi khoảng tuần (W3 OCT → W4 NOV) |
| A9 | ⓘ Cách tính |
| A10 – A13 | Đang tải · khung không có dữ liệu · rỗng · lỗi |
| B1 – B3 | 375: danh sách thẻ · panel người · khung không có dữ liệu |
Mỗi khung có tối + sáng.

## Đã chốt (02/12)
- **XM-1 → N122** bộ chọn khung giống các tab Phân tích khác; bỏ 4 nút.
- **XM-2 → N123** mặc định A–Z kiểu Việt; bấm tiêu đề cột để xếp; bỏ "trễ nhiều nhất trước". Ngày trễ tổng → Ngày trễ TB.
- **XM-3 (PTA)** vai = vai người giữ việc lúc hạn. Ví dụ: Xếp lịch họp → BPXL (TVV / Head chỉ khi lùi); Xử lý vi phạm, Thực hiện xử lý, Hỏi tình hình → GVCN (lớp không có GVCN → Head); Kết quả meeting → GĐCN / CX; Xác nhận PA → Head.
- **XM-4** mở N92: Bảng vận hành hiện cả phần TVV / BPXL / CX / GĐCN / Head.
- **N88** không chữ "làm thay"; người bấm xong chỉ ở Nhật ký panel việc.

## Critique (impeccable, dual-agent) — 29/40, không P0
- P1 trộn hai mốc thời gian trong một dòng → ĐÃ SỬA: đầu bảng hai nhóm "Hôm nay" | "Trong khung" + vạch dọc; ⓘ nói việc chưa xong nằm ở cả hai.
- P1 xếp theo số lần thiên vị người nhiều việc → chủ SP chốt N123 (A–Z mặc định, xếp theo cột khi cần; Ngày trễ TB thay tổng).
- P2 chữ đơn vị đầu cột 10 px → 12 px; 375 một hàng nhãn trên danh sách; nút 375 cao 44; tiêu đề thẻ h2.
- Máy dò: các cảnh báo màu / phông / bo góc nằm ở cột ghi chú mockup hoặc phông đã khoá (dương tính giả).

## Tốc độ + compute (cho kế hoạch PR)
Một GET mới `/phan-tich/van-hanh?cn&tu&den&vai`: đọc `nghia_vu` một câu gộp theo người (GROUP BY nguoi, vai) + một câu đếm Đang quá hạn; gọi `lamMoiViec` như tab Giáo viên (0 câu khi sổ mới). Xếp theo cột làm ở trình duyệt (không gọi lại). Panel người = một GET khi mở (chỉ dòng của người đó). Thêm trần câu ở `tocDoDuong.ts`.
