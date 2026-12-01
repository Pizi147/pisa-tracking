# v32 · Bảng vận hành (Phân tích) — ghi chú mockup

Tệp: `thiet-ke/v32/bang-van-hanh.html` (mở bằng máy chủ tĩnh, `?k=a1&mau=toi|sang`). Ảnh: `thiet-ke/v32/anh/<khung>-<tối|sáng>.png`.
Nguồn yêu cầu: chủ SP 02/12 — việc quá hạn VẪN của người giữ, trễ tính cho người đó; Head / Lead chỉ được báo; cần "cơ chế hoặc con số để biết rõ ai quá hạn và không chịu làm việc nhiều"; "gọi bảng đó là bảng vận hành, trong phân tích, vẫn có khung thời gian được chọn".

## Màn
- Tab mới **Bảng vận hành** cuối hàng tab Phân tích (Chi nhánh · Thi thật · SOS · Giáo viên · Ý thức · Bảng vận hành). Ai xem: như tab Giáo viên (Head, GĐCN, Quản trị).
- Khung, hàng lọc, dải 4 số, thẻ bảng, số trơn căn giữa, panel số 720 = chép mockup Phân tích v24 (đã duyệt 24/11). Không màu / phông / cỡ chữ mới.
- Hàng lọc: [Chương trình — mờ, không áp dụng] · **khung thời gian** Tuần này · Tháng này · Tháng trước · Tuỳ chọn (Tuỳ chọn → hai ô tuần `ONgay`) · mã tuần của khung · [Mọi lớp — mờ] · **Mọi vai ▾** (Mọi vai · GV · GVCN · TVV · BPXL · CX · GĐCN · Head) · Tìm người · Xuất Excel. Chi nhánh ở đầu trang như mọi tab.
- Dải số: Đúng hạn % (trong khung) · Trễ lần (trong khung; n người · n ngày trễ) · **Đang quá hạn** việc (hôm nay, đỏ, bấm → panel cả chi nhánh theo người) · Đã xong (trong khung).
- Bảng mỗi người một dòng: Người (link hồ sơ) · Vai · Đang quá hạn · Trễ · Ngày trễ · % đúng hạn (+ phân số) · Đã xong. Xếp: trễ nhiều nhất → ngày trễ nhiều nhất → tên. Hàng chân **Chưa có người giữ** (như tab Giáo viên).
- Một người nhiều vai: cột Vai "GV · GVCN", ▸ tách mỗi vai một dòng phụ. Lọc một vai → chỉ số của vai đó.
- Số bấm được → panel việc của người: tên (link hồ sơ GV) · vai · khung; tab **Đang quá hạn · Trễ · Đã xong**, mở sẵn tab của ô (Ngày trễ → Trễ); nhóm theo vai; cột Việc › (đổi trang tới việc) · Học viên · lớp · Hạn · Xong (chưa xong đỏ) · Trễ.
- ⓘ ở đầu bảng → hộp Cách tính (6 dòng). Không đoạn ghi chú tĩnh trên trang.

## Cách tính (đề xuất máy chủ — đọc từ sổ nghĩa vụ `nghia_vu`, không đường tính mới)
| Số | Định nghĩa |
|---|---|
| Người | `nguoi` của dòng sổ (người giữ lúc hạn — `nguoiChiuViec` / phân công lúc thi). Ai bấm xong cũng tính người giữ. `nguoi` null → hàng Chưa có người giữ. |
| Đến hạn trong khung | dòng có `han` trong khung, `khong_tinh` null |
| Đúng hạn | `xong_luc` ≤ `han` |
| Trễ | đến hạn trong khung, `xong_luc` > `han` hoặc null (hạn đã qua) |
| Ngày trễ | Σ (`xong_luc` hoặc hôm nay) − `han` |
| Đang quá hạn | hôm nay: `xong_luc` null, `han` < hôm nay, `khong_tinh` null — không theo khung (kể cả > 30 ngày, N81 (3)) |
| Đã xong | đến hạn trong khung và đã xong |

## Khung trong mockup
| Khung | Trạng thái |
|---|---|
| A1 | Mặc định · Tháng trước · Mọi vai (1440) |
| A2 | Một người nhiều vai — ▸ tách theo vai |
| A3 / A4 | Panel người · tab Trễ / Đã xong |
| A5 | Panel Đang quá hạn (từ dải số) |
| A6 / A7 | Ô Mọi vai mở · lọc GVCN |
| A8 | Tuỳ chọn từ – đến (hai ô tuần) |
| A9 | ⓘ Cách tính |
| A10 – A13 | Đang tải · khung không có dữ liệu · rỗng · lỗi |
| B1 – B3 | 375: danh sách thẻ · panel người · khung không có dữ liệu |
Mỗi khung có tối + sáng.

## Câu hỏi cho PTA / chủ SP
- **XM-1** Khung thời gian 4 nút (Tuần này · Tháng này · Tháng trước · Tuỳ chọn) khác cặp "Toàn bộ | Chọn khoảng tuần" của các tab Phân tích khác. Đề xuất: chỉ tab này dùng 4 nút; khoảng vẫn ghi `tu` / `den` nên đổi tab vẫn giữ. Hay đưa 4 nút vào mọi tab?
- **XM-2** Xếp theo số trễ trái luật C08 của tab Giáo viên ("xếp theo tên, không xếp hạng") — chủ SP muốn thấy ai trễ nhiều → làm theo chủ SP cho tab này. Critique lưu ý: xếp theo số lần thì người nhiều việc dễ đứng đầu (Lê Minh Khoa 49 việc, 73 % đứng trên Phan Mai Anh 18 việc, 61 %). Phương án khác: xếp theo Ngày trễ. Chủ SP chọn.

## Critique (impeccable, dual-agent) — 29/40, không P0
- P1 trộn hai mốc thời gian trong một dòng → ĐÃ SỬA: đầu bảng hai nhóm "Hôm nay" | "Trong khung · W1 NOV – W4 NOV" + vạch dọc; ⓘ nói việc chưa xong nằm ở cả hai.
- P1 xếp theo số lần thiên vị người nhiều việc → ghi XM-2 (luật nghiệp vụ, chủ SP quyết).
- P2 chữ đơn vị đầu cột 10 px → 12 px; P2 375 lặp nhãn 12 thẻ → một hàng nhãn trên danh sách; chữ phụ dải số xuống dòng gọn; nút khung 375 cao 44; tiêu đề thẻ h2 (không nhảy cấp).
- Giữ: ô Chương trình / Mọi lớp mờ (luật GD-12a); tiêu đề thẻ "Bảng vận hành" (cùng kiểu tab Giáo viên).
- Máy dò: các cảnh báo màu / phông / bo góc nằm ở cột ghi chú mockup hoặc phông đã khoá (dương tính giả).
- **XM-3 (PTA chốt 02/12)** Vai = vai của NGƯỜI GIỮ việc lúc hạn (N83 / N92), không gán cứng theo loại việc. Ví dụ: Xếp lịch họp → BPXL (TVV / Head chỉ khi lùi); Xử lý vi phạm, Thực hiện xử lý, Hỏi tình hình → GVCN (lớp không có GVCN → Head); Kết quả meeting → GĐCN / CX; Xác nhận PA → Head.
- **N88** Không ghi "làm thay" ở bảng / panel: việc tính cho người giữ; người bấm xong chỉ ở Nhật ký panel việc.
- **XM-4** N92 ghi "Phân tích vẫn CHỈ hiện phần GV — phần TVV / BPXL / CX chưa làm". Bảng vận hành là nơi đầu tiên hiện phần đó — chủ SP duyệt mockup này = mở N92.

## Tốc độ + compute (cho kế hoạch PR)
Một GET mới `/phan-tich/van-hanh?cn&tu&den&vai`: đọc `nghia_vu` một câu gộp theo người (GROUP BY nguoi, vai) + một câu đếm Đang quá hạn; gọi `lamMoiViec` như tab Giáo viên (0 câu khi sổ mới). Panel người = một GET khi mở (chỉ dòng của người đó). Thêm trần câu ở `tocDoDuong.ts`.
