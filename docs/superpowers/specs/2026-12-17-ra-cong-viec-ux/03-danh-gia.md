# Rà Công việc theo UX — đánh giá (Intent evaluate + impeccable critique, 17/12)

## Cách chạy
- **impeccable critique** chạy theo hai hướng độc lập:
  - (A) rà thiết kế từ 11 ảnh thật, đọc thêm `KhungPanel.tsx` và `KhoiTuyen.tsx`;
  - (B) máy dò `impeccable detect` trên 6 tệp panel.
- Lớp phủ trình duyệt bị bỏ qua: dev server đang dùng cho kịch bản chụp, và đăng nhập demo cần gọi API riêng.
- **Intent evaluate** chấm theo khung H1–H10 và đi từng bước 3 việc nặng nhất. Cả hai cách dùng chung bộ ảnh ở thư mục `scratchpad\anh` và `scratchpad\anh2` (xem `01-loi.md`).

## Điểm sức khoẻ UX: 19 / 40 (≈ 48 / 100)

| # | Heuristic | Điểm | Vấn đề chính (mã lỗi) |
|---|---|---|---|
| H1 | Hiện trạng thái | 2 | Có "Xong 2/10" và dấu ✓, nhưng bước của mình nằm ở đáy panel, bị chân che. Bước nào đang mở cũng ghi "Đang ở bước này" (RC06). |
| H2 | Khớp đời thật | 3 | Dùng đúng từ nghề. Khó hiểu: "R – · W2 –", "· 1 HV khác", "Cùng lúc · 7 bước". |
| H3 | Kiểm soát / lối thoát | 1 | Về việc chính có 3 kiểu; bấm bước TVV thì panel đóng (RC02); dòng em không có đường về lô (RC03, RC07). |
| H4 | Nhất quán | 1 | Chân panel có 5 kiểu, ngày có 2 định dạng (RC21). Tên nhóm khác tiêu đề panel, WL1 khác Report 1 (RC08). |
| H5 | Phòng lỗi | 3 | Nút bị tắt có kèm lý do ("Còn 6 HV thiếu góp ý ↑"). Riêng "Bỏ việc…" nằm sát link Tuyến. |
| H6 | Nhận ra thay vì nhớ | 2 | Đầu panel không nói đây là bước mấy của tuyến nào. |
| H7 | Linh hoạt | 2 | Có "Việc tiếp", "HV tiếp", ghi tại chỗ trong lô. |
| H8 | Tối giản | 1 | Lặp số liệu: "0/5 đã báo" + "Còn 5 HV chưa báo"; "Chưa có" ×6; bước BPXL lặp đôi (RC13). |
| H9 | Sửa lỗi | 2 | Tự lưu khi rời ô; ảnh không cho thấy có hoàn tác. |
| H10 | Trợ giúp | 2 | Có nút "?" ở đầu trang; vẫn còn câu tĩnh và ⓘ (RC17, RC18). |

**Mẫu xấu (dark pattern):** không có. Lỗi nằm ở độ rõ ràng và tính nhất quán, không phải thao túng người dùng.

**Máy dò:** chạy xong, mã thoát 0. Có 4 báo cáo nhắc cỡ chữ ngoài thang ở `KhungPanel.tsx:460, 491` và `HoTroHocVienTab.tsx:1045, 1256`. Cả 4 đều là **báo nhầm**: các cỡ 16 / 20 đúng thang 12 · 13 · 14 · 16 · 20 · 26, nhưng khối `typography:` ở đầu `DESIGN.md` còn ghi thang cũ. Việc này để session planning cập nhật `DESIGN.md`.

**Độ đặc thù:** dữ liệu thì đặc thù (GVCN, RP1, W2 OCT…), nhưng khung panel thì chung chung. Việc nào cũng mở ra cùng một khung: tên → khối Phụ trách / Hạn / Theo dõi / Khẩn cấp → Mô tả → Kết quả → Tuyến ở đáy. Panel trả lời "ai, hạn bao giờ" trước câu "tôi phải làm gì, đang ở bước nào". Đây chính là điều chủ SP chê: "việc nào cũng cùng một kiểu".

## Đi từng bước 3 việc nặng nhất

Mỗi bước được hỏi bốn câu: Q1 người dùng có định làm đúng việc không · Q2 có thấy thao tác không · Q3 có hiểu thao tác dẫn tới đâu không · Q4 làm xong có thấy kết quả không.

### 1. BPXL nắm thông tin chuyển lớp (048)

| Bước | Q1 | Q2 | Q3 | Q4 | Kết quả |
|---|---|---|---|---|---|
| Mở việc "Nhận thông tin · 13 HV" | ✓ | ✓ | ✓ | ✓ | Đạt |
| Biết phần việc của mình | ✗ (7 bước "Đang ở bước này", bước của mình nằm thứ 9–10, lặp đôi) | ✗ (dưới đáy, bị chân che) | – | – | **Hỏng** |
| Đọc danh sách em | ✓ | ✓ | ✗ (cột "Lớp mới" hiện 2 lớp, cột lịch lặp 13 lần, số HV 13 / 14 / 10) | – | Ngập ngừng |
| Báo đã nắm | ✗ (không có nút "Đã nắm") | ✗ (công tắc "Đang làm" trông như nhãn) | ✗ (nút đậm là "Việc tiếp ›") | ✗ | **Hỏng** |

### 2. GVCN mở một em trong lô Xử lý vi phạm (seed 005 — ca N242)

| Bước | Q1 | Q2 | Q3 | Q4 | Kết quả |
|---|---|---|---|---|---|
| Bấm tên em trong lô | ✓ | ✓ | ✓ | ✓ | Đạt |
| Xử lý vi phạm của em | ✓ ("Chờ xử lý 3", tuyến ghi "Bạn") | ✗ (không có ô hay nút xử lý) | – | – | **Hỏng** |
| Quay về lô | ✓ | ✗ (không có nút ‹) | – | – | **Hỏng** — phải đóng rồi mở lại |

### 3. GVCN xem bước TVV báo PH trong tuyến (Bàn giao seed 014; Xử lý đã xong 019)

| Bước | Q1 | Q2 | Q3 | Q4 | Kết quả |
|---|---|---|---|---|---|
| Bấm "TVV trao đổi với PH" (Bàn giao) | ✓ | ✓ | ✗ (panel đóng, rơi về danh sách Chấm bài) | ✗ | **Hỏng** (RC02) |
| Bấm bước TVV (Xử lý đã xong) | ✓ | ✓ | ✓ (mở đúng việc) | ✗ (không đánh dấu đang xem; chỉ có chữ "Việc chính: …", không có nút về) | Ngập ngừng (RC07 — đã nằm trong PR-20b) |

**Ước tính:** với 3 việc trên, người mới làm xong không cần hỏi ai khoảng ≤ 1/3. Đây là ước tính từ ảnh, chưa đo trên người dùng thật.

## Điểm mạnh (giữ)
1. Khối Tuyến dùng cùng một bộ ký hiệu ở mọi nơi, có chữ "Bạn" và "Xong a/b". SOS và Xếp lịch họp đã đạt B2 đầy đủ.
2. Lô cho ghi từng em tại chỗ (Ngày gọi + một nút Xong).
3. Nút bị tắt luôn kèm lý do và mũi tên chỉ tới chỗ còn thiếu.

## Cờ đỏ theo vai
- **GVCN:** lạc ở dòng em (RC03) và khi bấm bước TVV (RC02). Bị phân sai việc khi HV chuyển lớp (RC05).
- **TVV:** thẻ em có hai lối vào Tuyến; "Bỏ việc…" sát link; câu "Còn 5 HV chưa báo" thành chữ thừa (RC08).
- **BPXL:** bước của mình lặp đôi và nằm cuối; không có nút "Đã nắm" (RC01, RC09).
- **Head:** tiêu đề Bàn giao hai vế, đọc như giao cho GV; chân panel có hai nút xác nhận; ngày hai định dạng (RC15, RC16, RC21).

## Hướng sửa theo skill Intent
- `/journey`: lối về và dòng vị trí ở đầu panel (RC02, RC03, RC07; mục 3.3 trong `02-ke-hoach.md`).
- `/fortify`: khối rỗng, việc đã xong (RC04, RC13).
- `/articulate`: chữ thừa, tên không thống nhất (RC08, RC15, RC17).
- `/blueprint`: chủ việc khi HV chuyển lớp (RC05, RC11).
- `/include`: trạng thái không chỉ phân biệt bằng màu (RC06).

## Câu hỏi để chủ SP nghĩ
1. BPXL chỉ "nắm thông tin" thì có cần một việc có panel đầy đủ không, hay chỉ cần một dòng kèm nút "Đã nắm"?
2. Nếu Tuyến là xương sống của việc, sao nó lại nằm cuối panel như phần phụ lục?
