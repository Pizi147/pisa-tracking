# v43 · Dán ảnh vào ô chữ — hàng ảnh dưới ô (N244, phần B việc tay) — ghi chú mockup

Mockup: `thiet-ke/v43/v43.html` (mục lục) · `khung.html?k=<mã>` (một khung). Tệp: `khuon.js` (thân trang web thật, tên giả) · `web-nen.css` (CSS web lọc theo khuôn) · `v43.css` + `v43.js` (phần mới).
Đề bài: `docs/superpowers/specs/2026-12-15-overhaul-viec-tay/02-thiet-ke-b-anh.md` — chủ SP chọn "hàng ảnh dưới ô" 15/12, duyệt 17/12 (N244).
Nền: panel việc tay web hiện tại (main b261929a6), chụp trên bản chép `mig.sqlite` ở scratchpad. Ảnh duyệt KHÔNG commit (luật 08/12).

## Nhìn từ từng vai

| Vai | Mở panel để | Cần thấy | Trên mockup |
|---|---|---|---|
| Người giao (Lê Thu Vy) | Giải thích việc bằng ảnh chụp màn hình thay vì gõ dài | Ảnh đã lên chưa, ảnh nào lỗi, chữ còn nguyên | A1: dán 3 ảnh → xong / đang tải / tải lỗi + "Thử lại"; dòng lỗi dưới ô nói rõ ảnh nào + "chữ đang gõ vẫn còn". A6: xem to có "Gỡ ảnh". A5: panel nháp, ảnh chờ tới lúc Giao việc |
| Người làm (Đỗ Minh Trang) | Hiểu việc nhanh, báo kết quả kèm bằng chứng | Ảnh người giao xem được ngay trên trang (không phải tải về); ảnh của mình gỡ được | A2: ảnh Mô tả chỉ xem (không ✕); Kết quả có hàng ảnh riêng, ✕ trên ảnh mình dán, gỡ xong có "Hoàn tác". A3: xem to, không có Gỡ |
| Người theo dõi (Hoàng Đức Tâm) | Nắm tình hình, hỏi lại khi cần | Ảnh ở Mô tả, Kết quả, bình luận; hỏi kèm ảnh | A4: mọi hàng ảnh chỉ xem; bình luận đã gửi có ảnh (không ✕ vì không phải người viết); ô bình luận đang soạn kèm ảnh của mình |

## Bảng truy vết khung → thành phần → lý do

| Khung | Thành phần | Lý do / nguồn |
|---|---|---|
| Chung | Hàng ảnh nằm TRONG khung ô chữ, giữa chữ và thanh định dạng; khi chỉ xem nằm dưới phần chữ, cùng chỗ | 02 "Thiết kế · Xem"; một chỗ cho cả sửa lẫn xem → không phải tìm |
| Chung | Ô ảnh 96×72 (375: 76×56), cách nhau 14 px (375: 18 px để vùng bấm ✕ không lấn ảnh bên). Số 1, 2, 3 góc trái theo lúc dán, đánh riêng từng ô (Mô tả, Kết quả, mỗi bình luận). **Số cố định:** gỡ ảnh không đánh số lại, Hoàn tác trả đúng số, ảnh mới lấy số kế tiếp | 02 "Thứ tự"; chữ nhắc "xem ảnh 3" phải luôn trỏ đúng ảnh |
| Chung | ✕ góc phải chỉ khi có quyền gỡ (người dán + người sửa được bản ghi; bình luận: người viết). 375 vùng bấm ✕ 44 px | 02 "Gỡ ảnh"; quyền theo `removeAttachment` (thùng rác + Hoàn tác có sẵn) |
| A1 | Đang tải: ảnh mờ + vòng + "Đang tải". Lỗi: viền đỏ + "⚠ Tải lỗi" + "Thử lại" (cả ô ảnh là vùng bấm Thử lại, ✕ vẫn riêng; ảnh lỗi gần như ẩn để chữ đủ tương phản) + dòng lỗi đỏ dưới ô (role=alert). Một vùng thông báo chung cho cả hàng (không đọc "Đang tải" lặp từng ô) | 02 "Dán"; phản mục tiêu "mất chữ khi ảnh lỗi" → câu nói rõ chữ vẫn còn; trạng thái có chữ + hình, không chỉ màu |
| A1 | Lưu / Huỷ giữ như web. Bản ghi đã có → ảnh tải lên ngay khi dán (Lưu không phải chờ, ảnh không mất khi rớt mạng). **Huỷ = bỏ cả chữ sửa lẫn ảnh mới dán trong lượt sửa này** (ảnh vào thùng rác như gỡ thường, toast "Đã bỏ 2 ảnh mới dán · Hoàn tác"); ảnh có từ trước giữ nguyên. Gợi ý trong ô trống thêm "· dán ảnh được" | "Huỷ" phải trả về đúng như trước khi sửa (critique P1); không thêm bước. Ảnh dán xong người khác có thể thấy trước khi bấm Lưu vài giây — chấp nhận, không thêm trạng thái "chờ" ở máy chủ |
| A2 | Toast "Đã gỡ ảnh 3 · Kết quả · Hoàn tác" (nêu ô vì số đánh riêng từng ô). Gỡ xong focus sang ảnh kế bên (hết ảnh thì về ô chữ) | Luật không khoá cứng (Hoàn tác ngắn) |
| A2 | Tệp không phải ảnh (PDF) vẫn là chip 📎 như nay; 📎 trên thanh định dạng vẫn chọn tệp | 02 "Xem", "Dán" — giữ thao tác cũ |
| A2 | Nút "Danh sách số" thêm cạnh "Danh sách" trên thanh định dạng | 02 "Định dạng thêm" |
| A3 / A6 / M3 | Xem to phủ trang: đầu nền đặc "Ảnh {số} · ô · người dán · lúc dán" + Tải về + (Gỡ ảnh nếu có quyền) + ✕; ← → tròn hai bên; dải ảnh nhỏ dưới (vị trí); Esc đóng; giữ focus trong hộp, đóng thì về ảnh vừa bấm. Ảnh đang tải / lỗi không vào hộp. 375: ← vị trí / tổng → dưới, vuốt ngang chuyển ảnh, chụm hai ngón / chạm đúp để phóng (ảnh chụp màn hình chữ nhỏ), Tải về chỉ biểu tượng có nhãn đọc. Alt: "Ảnh 2 · Mô tả · người dán" (không dùng tên tệp kiểu image.png) | 02 "Xem"; không panel lồng panel; ← → chỉ đi trong ảnh của cùng ô |
| A4 | Link `www…` trong Mô tả tự thành link bấm được | 02 "Định dạng thêm" |
| A4 | Bình luận kèm ảnh: hàng ảnh dưới chữ bình luận; ô bình luận đang mở cũng có hàng ảnh; thanh định dạng bình luận THÊM 📎 (điện thoại chọn ảnh từ thư viện, khó dán) | 02 "Nơi có" (bình luận N194 / N220) |
| A5 | Nháp: ảnh giữ ở hàng chờ (như `TepCho`), tải sau khi Giao việc tạo bản ghi; ảnh nào tải lỗi lúc đó thì panel việc vừa tạo hiện ô lỗi + Thử lại như A1 (việc đã tạo không mất; đóng panel khi còn ảnh lỗi thì hỏi như hộp "chưa lưu"). GIF quá 4 MB báo ngay trên ô ảnh "Quá 4 MB" + dòng lỗi "…nên không gửi kèm" — KHÔNG chặn Giao việc | 02 "Nháp", "Nén trước khi tải" (ảnh tĩnh thu về ≤ 1600 px nên hầu như không chạm trần; GIF giữ nguyên); luật 08/10 không thêm điều kiện chặn |
| M1–M3 | Bản 375 cùng cấu trúc; thanh định dạng xuống dòng như web hiện tại. Trên điện thoại 📎 (chọn từ thư viện) là đường chính, giữ – Dán khi đã chép ảnh | Giữ form web |

**BỎ / GIỮ:** giữ nguyên mọi phần panel khác (đầu panel, Phụ trách / Theo dõi / Hạn, Tuyến, Việc con, chân). Không bỏ thành phần nào.
**Kéo thả ảnh:** có (02), không vẽ khung riêng — cùng kết quả như dán.
**Đóng panel khi còn ảnh đang tải:** hỏi như hộp "chưa lưu" hiện có (không vẽ khung riêng).

## Bảng thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Đính ảnh | 📎 → chọn tệp → chip tên tệp (bình luận: chưa đính được) | Như cũ, THÊM: Ctrl+V / giữ – Dán / kéo thả ảnh vào ô → hàng ảnh |
| Xem ảnh | Bấm chip → tải về máy rồi mở | Bấm ảnh nhỏ → xem to tại chỗ (← → Esc); "Tải về" trong hộp xem to |
| Gỡ ảnh | ✕ trên chip (người sửa được việc) | ✕ trên ảnh nhỏ hoặc "Gỡ ảnh" trong xem to (cùng quyền) + Hoàn tác |
| Huỷ khi đang sửa | Bỏ chữ sửa | Bỏ chữ sửa + ảnh mới dán trong lượt sửa (Hoàn tác được) |
| Ảnh tải lỗi | Báo lỗi tệp | Ô ảnh đỏ + "Thử lại"; chữ đang gõ giữ nguyên |
| Ảnh cũ đã đính bằng 📎 | Chip | Vẫn chip như cũ (cột `khoi` NULL = dòng tệp — [XM] 1 PTA 17/12); chỉ ảnh dán / chọn trong ô mới hiện ở hàng ảnh |
| Danh sách | Chỉ gạch đầu dòng | Thêm danh sách đánh số |
| Link trong chữ | Chữ thường | Bấm được |
| Dán từ Zalo / Word | Mất xuống dòng / gạch đầu dòng | Giữ xuống dòng + gạch đầu dòng, bỏ màu / phông lạ |

Không mất thao tác nào.

## [XM] — PTA Plan đã trả lời (15/12, chờ chủ SP duyệt mockup)

1. **ĐỒNG Ý — cột nhãn khối cho `attachments`** (vd `khoi`: mo_ta / ket_qua / …), cho phép NULL. Tệp cũ để NULL → vẫn hiện ở dòng tệp như hiện nay (không coi là Mô tả). Migrate chỉ thêm cột, không sửa dữ liệu cũ. Danh sách tệp đi chung lượt đọc chi tiết panel, không thêm request.
2. **ĐỒNG Ý — loại chủ tệp `task_comment`.** Xem ảnh theo quyền xem việc; gỡ ảnh chỉ người viết bình luận. Có phép kiểm quyền cho cả xem lẫn gỡ.
3. **ĐỒNG Ý — các ô `OSoan` khác** (Báo PH TVV, Meeting, Vi phạm, Case / PA…) tự có hàng ảnh theo cùng cách, dùng chung một thành phần, không vẽ thêm mockup. Bấm thử mỗi loại ô ít nhất một lần, đủ các vai.
