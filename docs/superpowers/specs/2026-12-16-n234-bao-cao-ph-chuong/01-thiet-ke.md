# Thiết kế N234 (Báo cáo PH — đổi cách tiếp cận #2959) + N235 (Chuông)

Lời chủ SP 16/12: `plan.md` dòng N234, N235 (nguyên văn). Chủ SP chốt ở PTA Plan 16/12: Admin theo dõi **gom một việc cho cả đợt**,
"gom thì cũng có thể được bấm vào từng lớp để mở panel ra tại chỗ (không direct sang trang khác) để xem chi tiết hơn"; các đề xuất PTA khác ("tiếp tục làm") nhận.
Trạng thái: **chờ mockup v40 chủ SP duyệt** (mục 7) rồi mới code. #2959 (N231) giữ, sửa theo đây sau khi duyệt.

## 1. Vì sao
- Admin là người gửi báo cáo cho PH → đầu ra là **mọi lớp đủ báo cáo đúng hạn**. Hiện Admin không có chỗ nào thấy cả đợt còn thiếu gì, chỉ nhận tin rời "lớp X đủ".
- #2959 thêm nhóm cột riêng "Báo cáo PH" vào Phân tích GV → bảng rộng, khác cách chủ SP nghĩ: báo cáo là **một việc** của GV như mọi việc khác.
- Bảng vận hành hiện đo "đúng hạn / trễ" theo người; chủ SP muốn thấy **việc đang tồn + quá hạn theo 5 hạng mục**.
- Chuông: số trên tab trình duyệt phải là của chuông (Công việc đã có nút Nhắc việc góc trái); mở chuông là xong số; tin cần lọc nhanh.

## 2. Mục tiêu · không làm · thất bại nếu
- Mục tiêu: một nguồn, một hàm cho "việc báo cáo của GV" (sổ nghĩa vụ N231 ①) dùng ở Công việc GV, việc Admin, Phân tích GV, Bảng vận hành.
- Không làm: không đổi khung PDF / tên tệp xuất; không thêm bước "Đã gửi PH" cho Admin; không đổi luật hạn đợt của GV; không đổi việc Head "Báo cáo PH quá hạn > 7 ngày" (N49 / N74).
- Thất bại nếu: việc đã xong mà nơi nào còn báo thiếu; Admin phải chuyển trang mới biết lớp thiếu gì; chuông báo mỗi ngày nhiều tin rời cho một đợt.

## 3. Phần 1 — Tên báo cáo theo loại lớp (không cần mockup)
| Loại lớp | Đợt hiện có (`dotCuaLop`) | Tên mới (tab HS lớp · tên việc GV / Admin) |
|---|---|---|
| FT | đợt tháng (+ đợt tuần QL thêm cho vài lớp đặc biệt) | **Báo cáo tháng/tuần** — đợt tháng: "Báo cáo tháng · Tháng 12"; đợt QL thêm ở lớp FT, không gõ tên: "Báo cáo tuần · W3 DEC" |
| Lớp thường | Progress / Final | **Báo cáo Progress** · **Báo cáo Final** |
| KET / PET (lớp liên tục, đợt tháng) | đợt tháng | **Báo cáo Checkpoint** (vd "Báo cáo Checkpoint · Tháng 12") |
| Mọi loại — đợt QL thêm (`them`) | tên QL đặt | giữ tên QL đặt |
- Tab trong HS lớp đổi tên theo loại lớp (lớp FT: "Báo cáo tháng/tuần"; lớp thường: "Báo cáo" + chip đợt Progress / Final; KET / PET: "Báo cáo Checkpoint").
- Hạng mục ở Công việc **giữ "Báo cáo PH"** (tên chung gom ba loại); tab "Báo cáo PH" của Admin giữ.
- Chủ SP 16/12: "Báo cáo FT là báo cáo Tháng/ tuần nhé, vì sẽ có trường hợp tạo báo cáo theo tuần cho 1 vài lớp đặc biệt" → đợt tuần = QL tạo bằng "+ Đợt báo cáo" sẵn có (chọn lớp, mở + hạn), tên mặc định "Báo cáo tuần · {mã tuần}"; không sinh đợt tuần tự động. Chữ tiếng Anh (`shared/i18n/en`) đổi theo.

## 4. Phần 2 — Phân tích › Giáo viên (không cần mockup: về bảng đã duyệt trước #2959)
- Bỏ nhóm cột "Báo cáo PH · đợt" và chữ "· n đợt" ở thẻ Chưa làm (#2959).
- Mỗi phần báo cáo của GV (lớp × đợt × người, sổ nghĩa vụ `loai = 'bcph'`) **tính là một việc** trong nhóm cột **Việc** (Đúng hạn · Làm muộn · Chưa làm · % đúng hạn) và thẻ "Việc đúng hạn" / "Chưa làm … việc".
- Bấm ô số Việc → panel có cả dòng báo cáo (tên mới mục 3 · lớp · hạn · ngày xong / muộn n ngày).

## 5. Phần 3 — Bảng vận hành (mockup v40-a)
- Mỗi người một dòng (giữ ▸ tách vai, lọc vai, tìm người, chi nhánh, khoảng thời gian, Xuất, hàng chân "Chưa có người giữ").
- Cột: **Chấm bài · Case & phương án · Ý thức & phối hợp · Hồ sơ & lộ trình · Vận hành** (5 nhóm `NHOM_VIEC`) — mỗi ô = số việc **chưa làm**, số **quá hạn** đỏ trong ngoặc; rồi **Chưa làm · Quá hạn · % quá hạn**.
- **Mọi số theo khung thời gian đang lọc** (chủ SP 16/12 sau ảnh v40): chưa làm = việc hạn trong khung chưa xong + việc quá hạn từ trước khung còn mở (cùng điều kiện `DK_SQL` của web nay — nợ cũ không biến mất). Tiêu đề: "Chưa làm (quá hạn)" trên 5 nhóm; "Trong khung" trên Chưa làm · Quá hạn · % quá hạn; bỏ chữ "việc" nhỏ dưới tiêu đề. Không dùng chữ "Hôm nay"; không dùng "đợt" (đã là đợt báo cáo).
- **% quá hạn** = (việc làm muộn + việc đang quá hạn) ÷ việc tới hạn trong khoảng thời gian đang lọc (PTA chọn: người có 1 việc đang trễ không thành 100 %). Không có việc tới hạn → "—".
- Dải số đầu: Chưa làm · Quá hạn · % quá hạn (cả phạm vi). Bấm ô số → panel danh sách việc (giữ panel hiện có, lọc theo nhóm của ô).
- Báo cáo GV (mục 4) vào nhóm Vận hành (mục `bc-ph`).
- Tốc độ + compute: cùng MỘT GET `/phan-tich/van-hanh` như nay; chia nhóm bằng `mucCuaViec` trên dữ liệu đã đọc, không câu thêm; ghi số câu trước / sau trong PR.

## 6. Phần 4 — Admin theo dõi báo cáo (mockup v40-b)
- **Một việc cho mỗi đợt của một chi nhánh**: các lớp có **cùng hạn đợt** gom chung — FT + KET / PET (đợt tháng, hạn cuối tháng) thành "Báo cáo tháng 12 · 18 lớp"; lớp thường gom theo **tuần hạn** ("Báo cáo Progress / Final · W3 DEC · 4 lớp"); đợt QL thêm gom theo hạn.
  Dòng ở Công việc: tên đợt · số lớp · "n lớp thiếu" + tối đa 3 mã lớp, còn lại "+k lớp" ở cuối · hạn. Hạng mục Báo cáo PH (tab "Báo cáo PH" của Admin).
- Người nhận: việc chung của các Admin trong chi nhánh (ai mở cũng thấy cùng tiến độ); QT / Head xem được như việc khác trong phạm vi.
- **Việc theo dõi, không tick** (chủ SP 16/12 sau ảnh v40): không nút Hoàn thành, **không hạn riêng** — hạn = **hạn chung của đợt** (hạn GV; bỏ +2 ngày, bỏ dời hạn). Mỗi dòng = một đợt + một hạn: lớp có hạn sửa riêng (đợt QL thêm sửa hạn cho lớp đó) → **dòng riêng**; lớp thường gom theo tuần hạn (hạn dòng = ngày muộn nhất trong nhóm). Qua hạn còn lớp thiếu: hạn đỏ, nhưng **không tính** vào số quá hạn của Admin / Bảng vận hành (PTA: Admin không làm được thay GV); mỗi sáng một tin chuông cho mỗi dòng: "Báo cáo tháng · Tháng 12: 3 lớp thiếu — FT 101, FT 105, PET 3" (một tin một dòng một ngày, gộp, không đẩy push).
- **Tự xong** khi mọi lớp đủ (em huỷ / chuyển đi / đợt bị "Không cần báo cáo đợt này" không tính) — cùng hàm "đủ" của tab Báo cáo (`lopDuBaoCaoPh`). Lớp đủ lại thiếu (thêm em) → việc mở lại.
- **Panel việc** (góc nhìn như panel Báo cáo PH của GV, nhưng đủ mọi lớp): danh sách lớp (thiếu trước) — mỗi lớp: mã lớp · GVCN · thanh "đủ n / m phần" · phần thiếu (Nhận xét chung, từng kỹ năng) kèm người giữ + "thiếu k em" + quá hạn n ngày.
  **Bấm một lớp → đổi nội dung CÙNG panel** sang chi tiết lớp (từng phần × từng em: đủ / thiếu, người giữ, hạn), nút "‹ {tên đợt}" quay lại đúng vị trí cuộn. Không chuyển trang, không panel lồng panel.
  Từ chi tiết lớp có link "Mở tab Báo cáo ›" (đổi trang, khi Admin cần viết / xuất).
- Thay N231 ③ (Admin thấy việc Head quá hạn). Tin rời `bc_ph_du` ("lớp X đủ") **bỏ** — tiến độ nằm trong việc; khi việc tự xong gửi MỘT tin "Báo cáo tháng 12: đủ 18 / 18 lớp" (PTA chọn, giảm tin).
- Tốc độ + compute: việc Admin tính từ sổ nghĩa vụ (dòng `bcph` N231) + `lopDuBaoCaoPh` theo lô lớp, không đọc từng lớp; panel chi tiết lớp nạp khi bấm. Tin sáng chạy trong lượt đêm sẵn có (không hàm hẹn giờ mới).

## 7. Phần 5 — Chuông (mockup v40-c)
- **Số "(n)" trên tab trình duyệt và chấm số trên chuông = tin mới từ lần mở chuông trước.** Mở chuông → số về 0 (lưu `chuong_xem_luc` của người dùng; một câu ghi). Việc không ảnh hưởng số tab (Nhắc việc góc trái giữ số của nó).
- Tin chưa bấm vẫn **nền sáng + chấm** tới khi bấm vào tin hoặc "Đã xem hết" (`read_at` như nay).
- **3 tab** (PTA chọn, thay 4 tab chủ SP gợi ý — "Thông tin chung" = Tất cả trừ Đang theo dõi, không cần tab riêng):
  **Tất cả** · **Đang theo dõi** (việc mình theo dõi / đã giao có thay đổi, bình luận, xong) · **Đã đánh dấu**.
- Mỗi tin có nút **đánh dấu** (icon bookmark, `aria-label` + tooltip "Đánh dấu"; bấm lại bỏ). Tin đã đánh dấu không bị dọn tin cũ.
- Hộp rộng hơn: ~480 px (1440); 375 toàn màn. "Xem tất cả" có cùng 3 tab.
- Tốc độ + compute: số chuông lấy trong `/my-work` đã gọi (không request thêm); đánh dấu = một cột trên `notifications`.

## 8. Mockup v40 cần chủ SP duyệt (`thiet-ke/v40/`, nền đúng form web hiện tại, 1440 + 375, tối)
- **a** Bảng vận hành: bảng 5 nhóm + Chưa làm / Quá hạn / % ; dải số; panel khi bấm ô; rỗng.
- **b** Công việc Admin: tab Báo cáo PH có dòng đợt; panel đợt (danh sách lớp) → bấm lớp đổi sang chi tiết lớp → "‹ quay lại"; trạng thái: đang mở · quá hạn đã dời (ghi "dời từ 02/01") · đủ hết (tự xong); tin chuông sáng.
- **c** Chuông: 3 tab, tin chưa đọc / đã đọc, nút đánh dấu, tab Đã đánh dấu rỗng; số tab trình duyệt trước / sau khi mở.
- Không vẽ: Phân tích GV (về bảng cũ), đổi tên (chỉ chữ).

## 9. Để builder / mockup quyết (ghi lý do)
- Lớp thường nhiều tuần hạn sát nhau: gom theo tuần hạn (mặc định) hay theo tháng — chọn cách ít dòng mà vẫn đúng hạn.
- Tin "Đang theo dõi": xếp theo từng chỗ gửi (như TB3 mục 4.4), chỗ không chắc → [XM] cho PTA.
