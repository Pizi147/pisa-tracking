# Bàn giao Đợt 85 · dừng giữa chừng 01/01/2027, trả về phiên `local_fa4e08dd-e390-4696-915b-94e000673833`

Chưa đẩy lên kho, chưa có PR, **chưa chạy `npm run check` đầy đủ**. Nền `3accfa037`, lúc bàn giao `origin/main` chưa có gì mới hơn. Không còn trợ lý, máy chủ thử hay lượt kiểm nào của phiên này đang chạy.

## Nhánh, chỗ làm, commit
| Nhánh | Chỗ làm | Commit |
|---|---|---|
| `claude/dot-85` | `.claude/worktrees/dot-85` | `289db7510` gỡ `/meeting/tutor-rollup` · `41325c042` N605 · `d3a06aded` lỗi lượt 1 · `4ccc92cbd` Case tự đóng ghi "n PA đã dừng" · `ee3659fb5` 85d, N606 · `355d57cdc` 85d, bớt một câu đọc · commit của tệp này |
| `claude/dot-85b-toc-do` | `.claude/worktrees/dot-85b-toc-do` | `28a2e40fb` "DỞ: Đợt 85b…", cắt từ `3accfa037`, CHƯA ghép vào `claude/dot-85`. Tệp trùng duy nhất: `server/src/tests/run.ts` (mỗi bên thêm dòng đăng ký phép kiểm) |
| không nhánh (`41325c042`) | `.claude/worktrees/dot-85-thu` | chỗ bấm thử lượt 2, không có gì cần giữ |

`node_modules` ở `dot-85-thu`, `dot-85b-toc-do`, `scratchpad/nen`, `scratchpad/main` là lối tắt tới kho chính: gỡ bằng PowerShell `[IO.Directory]::Delete(<đường>, $false)` trước khi xoá thư mục.

## Từng phần
| Phần | Xong | Còn |
|---|---|---|
| 85a | Lượt 1 (GV, GVCN, TVV) xong 15 tình huống. Lượt 2 (Head, CX, Admin, TVV) xong 10 nhóm | Lượt 2 dừng giữa chừng: xem "Chưa bấm" |
| 85b | Mã đã sửa, mọi đường lớn còn dưới +10 % so với 29/12, nội dung trả về giống hệt main; mục 10 ở `2026-12-26-giam-doc-turso/ke-hoach.md` đã viết (trên nhánh 85b) | 24 tệp phép kiểm chưa xác nhận; PTA chưa rà mã; ghép nhánh |
| 85c | Bảy lỗi chắc chắn của lượt 1, năm phép kiểm đỏ trước rồi đạt (CV1011-4, 85-1, 85-2, 85-3, 81a-10); không có ghi chép đã bấm lại trên màn sau khi sửa | Sáu lỗi của lượt 2, chưa sửa, chưa tìm gốc |
| 85d | N606 ĐÃ ghi ở `plan.md`, `ke-hoach.md`, `ban-giao-pta.md`; mã hai ý đã xong | Chưa mở màn chụp ảnh: chuông của GV, khung Xếp lịch meeting của CVXL |

85d làm gì:
- Kết thúc lớp (và hẹn kết thúc), đổi tuần khai giảng: Admin, GVCN, GV bộ môn đang dạy mỗi người một tin. Người bấm, CVXL không có; lớp trống tự đóng không tin; mở lại, huỷ hẹn, đổi lại như cũ thì gỡ tin chưa đọc. Kết thúc lớp còn HV: GV chỉ có tin của lớp, không thêm tin "Kết thúc học" (như Admin). Đây là cách PTA hiểu chữ "MỘT tin".
- Việc Xếp lịch meeting vi phạm: Mô tả việc chính là chữ GVCN ghi, chỉ đọc; không vi phạm, tệp, bậc; chưa ghi thì không có mục. Meeting SOS giữ như cũ.
- Câu "Ghi ngày giờ meeting" bỏ ở Trợ giúp, bản tiếng Anh, sổ tay CVXL (`.mjs` và `.html`; PDF chưa in lại).

## Lỗi bấm thử
**Lượt 1, đã sửa:** Esc đóng khung làm mất nút Hoàn tác · Tab trong lưới nhảy sang tên HV · thẻ Bàn giao chuyển lớp không đổi sau khi GVCN viết hộ · GV W1, W2 ghi vắng: hỏi rồi mới từ chối · chữ Việt trong phiếu Test tiếng Anh · "W1 OCT" ngắt hai dòng · Case tự đóng ghi "1 PA đã xong".
**Lượt 1, giữ nguyên:** nút "Vắng" ở chỗ số tổng (mẫu v80, N495 ⑬) · tiêu đề "PREP - WRITING TASK" trong PDF Foundation (N234).

**Lượt 2, CHƯA sửa (bấm thật, chưa đọc mã tìm gốc):**
1. Công việc › Tất cả: tổng các nhóm khác số đầu trang (Head Monbay 382 / 381; GĐCN 954 / 946, quá hạn 342 / 344). Trái N602 ①, N604 ①. Ảnh `b/43-tatca`, kịch bản `b/s44.mjs`.
2. Head huỷ chuyển lớp khi Admin đã xong việc: Admin không có tin, việc vẫn "Hoàn thành". 2/2 lần. Ảnh `b/13-admin-sauhuy`. Chưa thấy luật nói rõ: câu hỏi 3 dưới đây.
3. Tuyến Chuyển lớp lẫn HV khác khi cùng ngày, cùng lớp đi chuyển hai lần sang hai lớp: ghi "4 HV", hiện cả bước Admin của lệnh đã huỷ. Ảnh `b/14-admin`, `b/11-xong`. Có thể do cách gộp lô có sẵn: đọc luật gộp lô trước khi sửa.
4. Kết quả thi thật › Đổi › lưu nguyên › Hoàn tác: mất hẹn cũ, lệnh chuyển lớp bị huỷ. 2/2 lần. Ảnh `b/29-hoantac`, `b/33-mat`. Nặng nhất vì mất dữ liệu, nên sửa trước.
5. TVV thấy việc báo PH đã xong ghi "đã huỷ" trong khi HV vẫn chuyển (bỏ chốt rồi chốt lại y cũ). Thử 1 lần. Ảnh `b/21-tvvlai`.
6. Đường dẫn trang lớp của đợt Báo cáo PH đã bỏ: im lặng mở Tháng 12. Ảnh `b/50-link`.

**Lượt 2, chưa xác minh:** lưu lại điểm thi thật không đổi gì mà TVV vẫn có tin "đã sửa" · mới chọn lớp đã hỏi "Bỏ chữ đang gõ?" · dời Speaking của MT3 làm Writing cùng lượt thành "không tính hạn" · chuyển "Ngay hôm nay" không thấy tin cho TVV.

**Ý nâng cấp chưa làm:**
- Lượt 1: cuộn lưới giữ hàng L R W S · ✗ đỏ cạnh 73 % xanh · gỡ tin Case chưa đọc khi Hoàn tác điểm · ô "Đạt Progress Test" 4/4 thành 3/3 khi mới chấm một môn Final · chữ "Tuyến" lặp · hai tên "Khai cấp bậc" · TVV không thấy mức SOS ở hồ sơ HV lớp thường (chưa lần mã).
- Lượt 2: tin "Đã Kết thúc học 0 HV" khi hẹn kết thúc lớp · chỗ "CVXL", chỗ "BPXL" · "Đã bàn giao" khi HV là "Không cần" · Bước tiếp không ghi lớp đến · tin "Ngay hôm nay" hôm sau đọc sai ngày · khôi phục môn đã huỷ không có Hoàn tác trong tin.

## Chờ chủ SP
1. Khung chấm bốn ô Writing, Speaking: còn ô trống thì Enter sang ô kế, đủ bốn ô mới lưu và sang bài tiếp. Khuyên làm (`web/src/modules/fasttrack/HopNhapDiemHop.tsx`, hàm `phim`).
2. Công việc GVCN: thêm chữ mờ "2 việc" ở dòng "Phối hợp SOS", giữ cách đếm N583. Khuyên làm.
3. Admin đã xong việc mà chuyển lớp bị huỷ: báo Admin một tin "Dừng hẳn" như GV, TVV. Khuyên làm.
4. Đổi lớp thường sang Fast Track làm trống GV Writing: hộp xác nhận thêm dòng "W1, W2 chưa có GV". Khuyên làm.
5. Thêm chỉ mục `notifications(entity_type, entity_id)`, PR riêng có migrate. Trên bản chép, các câu tìm thông báo lúc Huỷ quyết định từ 1,16 triệu còn 0,11 triệu bước. Khuyên làm.

Để biết: lớp MB FOU 30 có ba HV có hai hồ sơ, trung tâm cần xem. Câu 1 và 2: chủ SP ĐÃ CHỌN theo khuyên (01/01/2027), phiên chủ ghi N607 và làm, chưa có dòng mã nào. Câu 3 đến 5 chưa hỏi.

## Chưa bấm
- **Lượt 2:** Phân tích (tên MT ở mọi danh sách, Lịch thi, dải điểm, Bảng vận hành, Xuất Excel) · Quản trị ("Đạt từ", số HV sẽ đổi, nhật ký) · trang Test của Head (tuần trước, Quá hạn chấm, "Lớp tiếp", S Ex) · thêm PA trong phiếu · việc con còn mở của lần xử lý đã xong · khung Meeting · hộp Nhắc việc của GĐCN, Admin, BPXL · Hoàn tác "Ngay hôm nay" · qua mốc 28/12 · lỗi lưu. GĐCN, BPXL, Quản trị mới mở trang và so số.
- **Lượt 1:** mục 7 của `a/bao-cao.md` (thẻ "Giữ PA của tôi", nút "Lớp tiếp", S Ex, phiếu Checkpoint và MT thêm…).

## Số đo tốc độ (bước máy / số câu)
| Đường | 29/12 `28fa30f` | main `3accfa037` | sau sửa | so 29/12 |
|---|---|---|---|---|
| Đã hoàn thành, Tất cả, QT | 1.902.486 / 27 | 2.449.109 / 39 | 2.085.283 / 39 | +9,6 % |
| Đã hoàn thành, GV, QT | 1.895.349 / 28 | 2.439.130 / 39 | 2.078.843 / 39 | +9,7 % |
| Đã hoàn thành, Tất cả, Head | 1.605.122 / 26 | 1.986.257 / 40 | 1.709.216 / 40 | +6,5 % |
| Học viên & Lớp, kèm SOS, CX | 3.575.985 / 74 | 4.030.970 / 75 | 3.839.719 / 75 | +7,4 % |
| Học viên & Lớp, kèm đếm SOS, Admin | 790.877 / 43 | 906.782 / 48 | 865.255 / 48 | +9,4 % |
| Phân tích ý thức, QT | 332.984 / 11 | 423.155 / 11 | 352.426 / 11 | +5,8 % |
| Vi phạm theo nhóm, QT | 189.835 / 5 | 243.252 / 5 | 206.816 / 5 | +8,9 % |
| HV cần chú ý, CX (đường mới) | chưa có | 2.195.287 / 39 | 1.928.629 / 36 | |
| **Tổng 1.168 lời gọi, 11 vai** | 239,25 triệu / 16.932 | 232,26 triệu / 17.407 | **225,35 triệu / 17.404** | **−5,8 %** |

- Số đo chỉ của nhánh 85b, chưa đo sau khi ghép với 85c, 85d.
- Còn 148 đường nhỏ trên +10 %, cộng lại 0,2 triệu bước.
- Ghi: gỡ vai TVV có 121 HV 26 câu thành 61 câu (266.000 thành 618.000 bước), chưa đo riêng trên main, chưa sửa. Hoàn tác rút thẻ "Giữ PA của tôi" 12 câu, 1.700 bước. Head huỷ quyết định thẻ đó 1,43 triệu bước, nặng từ trước 29/12.
- Nội dung trả về main so với sau sửa: 0 chỗ khác ở 1.168 lời gọi và 4.158 lời gọi (theo báo cáo của trợ lý, PTA chưa chạy lại).

## Phép kiểm
- **`claude/dot-85`, đạt:** 85c: prDot85, prDot81a, prCvSua1011, prDot71e, prDot83a, prDot71b. 85d: prDot70, prDot83d (trước commit `355d57cdc`, commit đó không đụng phần tin); prDot72, prC, prN282 (mã cuối); web và máy chủ sạch lỗi kiểu (web kiểm trước `355d57cdc`, commit đó không đụng web). Lượt 17 tệp (họp, tuyến, lớp trống, khai giảng, chuông, tiếng Anh) chỉ đỏ N282-6, N282-8 (thừa một câu đọc): đã sửa ở `355d57cdc`, prN282 đạt; 16 tệp kia chưa chạy lại sau đó.
- **Đỏ trước:** 70-5a, 70-5b, 70-5c, 70-8l đỏ trên mã cũ đúng dự kiến. D72-5 bản mới chưa xem được đỏ trên mã cũ (lượt đó hỏng vì hai lượt tranh một database).
- **`claude/dot-85b-toc-do`:** prDot85b 11/11, typecheck, `tocDo.run` 99 phép, 140 tệp liên quan đạt. Chưa xác nhận 24 tệp: prDot21a, 24a, 25a, 25b, 28a, 28b1, 32b, 32c, 35Han, 35Vp, 39a3, 39b, 39e, 40b, 40c1, 40c2, 41c, 42a1, 44, 45, 47a, 48b, 49a, 50a.
- Chạy lẻ: `npm run -s build:server` rồi `le.sh <tệp,tệp> <tên log>`; không chạy hai lượt cùng lúc trong một worktree (`SQLITE_BUSY`).

## Việc kế, theo thứ tự
1. Sửa lỗi lượt 2 số 4, 1, 3, 5, 6 (phép kiểm đỏ trước); số 2 chờ câu hỏi 3.
2. Rà `28a2e40fb`, ghép vào `claude/dot-85`, chạy 24 tệp còn thiếu.
3. Chụp ảnh hai màn của 85d, bấm nốt phần "Chưa bấm".
4. Một lượt `npm run check`, `/ponytail-review`, quét tên HV, PR, gộp, cập nhật `plan.md`, `trang-thai.md`.

Quét tên HV lúc bàn giao: nhánh 85b sạch; `claude/dot-85` báo một cụm hai chữ ở `MANUAL - BPXL.html`, là chữ thường trong câu hướng dẫn, trùng với một ô tên trong dữ liệu, đã có nhiều chỗ trên main; không phải tên HV mới lộ ra.

## Tệp ngoài kho
Chép sẵn ở thư mục ghi chú chung `C:/Users/Admin/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_fa4e08dd-e390-4696-915b-94e000673833/dot-85/`: `a/` (lượt 1: `bao-cao.md`, ảnh, kịch bản), `b/` (lượt 2, như trên), `do85/` (kịch bản và số đo), `quet.py`, `le.sh` (trỏ vào worktree và scratchpad cũ: sửa đường trước khi dùng), `pr84.md` (mẫu PR). Báo cáo và ảnh có tên HV: không đưa vào kho.

Còn ở `C:/Users/Admin/AppData/Local/Temp/claude/s/751020035638/scratchpad/` (có thể bị dọn khi cất phiên), chứa dữ liệu thật, không rời máy, xong việc thì xoá:
- `bt85/goc.sqlite`: bản chép sạch đã migrate. `bt85/a/thu.sqlite`, `bt85/b/thu.sqlite`: đã lẫn dữ liệu thử, đừng dùng cho lượt mới.
- `do85/*.sqlite`, `do85/ra-*.json`: dữ liệu và nội dung trả về của lượt đo. `nen/` (29/12), `main/`: bản build để so.
