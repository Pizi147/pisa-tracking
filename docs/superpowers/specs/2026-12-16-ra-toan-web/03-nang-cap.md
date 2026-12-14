# Đề xuất nâng cấp sau đợt rà 16/12

> ĐỀ XUẤT chờ chủ SP duyệt, CHƯA duyệt. Đã lọc theo luật cứng chủ SP: nghĩ tới đầu ra trước, ít bước, không thêm trạng thái / nút / câu hỏi thừa, sửa trên nền có sẵn.
> 93 đề xuất gốc của 16 khu → 20 mục nên làm + 2 mục chờ chủ SP (mục A) · phần lớn còn lại đã nằm trong kế hoạch sửa (mục B, `02-ke-hoach-sua.md`) · 8 đề xuất bỏ / đổi (mục C).
> Công sức: S ≤ nửa ngày session · M 1–2 ngày · L > 2 ngày. Mockup theo plan.md 1.3b.

## A. Nên làm (xếp theo giá trị ÷ công sức)

| # | Đề xuất | Vấn đề thật (tình huống) | Làm gì | Ai lợi | Công sức | Mockup |
|---|---|---|---|---|---|---|
| 1 | Lọc liên hệ PH ở máy chủ | L42 chỉ ẩn PH ở web; 7 đường API vẫn trả tên + SĐT PH cho mọi vai xem được HV (GV, BPXL…). Ai mở công cụ trình duyệt là thấy. | Một hàm chung trong `lienHe.ts` lọc theo `HIEN_PH` + vai (TVV / QL); mọi chỗ trả `lienHe` gọi hàm đó. | HV / PH (dữ liệu riêng), chủ SP (rủi ro) | S | Không |
| 2 | Kiểm nén API trên Netlify | Trang đầu QT / CX tải 1–1,3 MB JSON mỗi lần; dev không nén. Nếu Netlify cũng không nén thì mỗi lần mở trang tốn ~1 MB mạng. | PTA đo `content-encoding` trên bản deploy; chưa nén thì bật gzip / br cho hàm; ghi số vào `do-compute.md`. | Mọi người dùng mạng yếu, compute | S | Không |
| 3 | Hạn bước sau tự dời khi bước trước trễ | GVCN xác nhận SOS trễ 4 ngày → việc TVV bước 2 sinh ra đã quá hạn ngay, chuông đỏ dù TVV chưa kịp làm gì. | Hạn bước sau = max(hạn gốc, hôm nay + n ngày của bước). Không thêm trạng thái. Cần đối chiếu luật hạn tuyến hiện có trước. | TVV, BPXL, GV bước sau; số quá hạn đúng hơn | S | Không |
| 4 | Không để em kẹt sau thi (miễn N81 cho Bước tiếp / KQ thi thật) | Cycle 501 (TVV 66), 529 (TVV 78): Chọn bước tiếp quá hạn > 30 ngày biến khỏi mọi nơi, hồ sơ vẫn "chờ bước tiếp"; không ai được nhắc, em không có lớp tiếp. | Thêm `buoc_tiep`, `thi_that` vào nhóm miễn ẩn 30 ngày (`mywork.ts:960`) như N90. | HV (đầu ra), TVV, Head | S | Không |
| 5 | "Xem hết" Lớp cần chú ý mở đủ N lớp | Tổng quan chỉ hiện 5 / N lớp, "Xem hết" lại dẫn sang danh sách việc — Head không thấy lớp thứ 6 trở đi. | Panel đủ hàng đã tải (0 request), hoặc Học viên & Lớp lọc sẵn lớp có vấn đề (mockup v23). | Head, QT, GĐCN | S | Không |
| 6 | Gộp tên gõ tay Tutor một chạm | 65 tên gõ tay, nhiều tên trùng y hệt người đã có; Head tutor phải tìm + chọn tay từng tên. | Tên trùng khoá tên với đúng MỘT người → chọn sẵn, nút "Gộp n tên trùng khớp" + Hoàn tác (chủ SP quyết có tự nối luôn lúc ghi buổi không — xem 00-tom-tat). | Head tutor, số buổi tutor đúng | S | Không |
| 7 | Đổi tuần khai giảng lớp FT mới: lịch MT HV dời theo | Lớp vừa mở, đổi khai giảng → HV chưa có điểm vẫn giữ lịch MT cũ; trái ví dụ luật cứng 08/10 "đổi mốc lớp thì bài dời theo". | HV có tuần bắt đầu = khai giảng cũ và chưa có điểm tự dời; toast "n HV dời lịch MT · Hoàn tác". | Head, Admin, BPXL | M | Không |
| 8 | Phép kiểm ma trận quyền tự động | ~520 đường API, quyền chỉ rà tay từng đợt; đợt này vẫn lọt K4-01 (P0), K11-02, K11-04. | Test: mỗi vai thấp (GV, TVV, BPXL, Admin) × đường có `:id` × đối tượng ngoài phạm vi trong seed → 403 / 404; danh sách đường lấy tự động từ routes, đường miễn trừ ghi lý do. Kèm quy ước "kiểm phạm vi trước, đầu vào sau". | Chủ SP (an toàn lâu dài), mọi PR sau | M | Không |
| 9 | Chuyển lớp nhiều em: "Áp lớp này cho n HV" + Hoàn tác | 4 em cùng sang một lớp = 12 thao tác chọn lớp; tạo lệnh xong không có Hoàn tác. | Một nút "Áp lớp này cho n HV" ở hàng đầu (mẫu Sửa cả lớp sẵn có); toast Hoàn tác huỷ các lệnh vừa tạo. | Head, CX, Admin | S | Không |
| 10 | Hoàn tác sau Chốt Cuối khoá tuần thường | Chốt nhầm cả lớp → chỉ còn Sửa → Huỷ quyết định từng em. | Toast "Đã chốt n HV · Hoàn tác" như chốt "Ngay hôm nay". | Head, QL | S | Không |
| 11 | Head / GĐCN "Chọn người" thay "Chọn GV" ở Công việc | Head thấy việc Vận hành của TVV / Admin / BPXL ở "Tất cả" nhưng không lọc được theo người đó. | Bộ chọn lấy mọi vai trong chi nhánh (`nhom=giao_viec`) như QT. Không thêm bộ lọc mới — đổi nguồn bộ chọn sẵn có. | Head, GĐCN | S | Không |
| 12 | Một bảng "dùng lại bản đã tải" trong `useApi.ts` | Nhiều regex riêng; đường nặng mới dễ rơi về giữ 10 s (CX quay lại Học viên & Lớp tải lại 1 MB — K9-02). | Bảng `{ tiền tố → thời gian giữ }` + phép kiểm: đường > 100 KB phải có trong bảng. | Compute, tốc độ | S | Không |
| 13 | Số chấm Speaking chung quá hạn hiện ở tab Chấm bài | GV 24: 40 việc Speaking chung (26 quá hạn từ 14/10) mà tab Chấm bài chỉ ghi 9, không đỏ. | Thêm vế "· 26 S chung quá hạn" vào số tab sẵn có (đã đổi từ "chip riêng" → không thêm bộ lọc). | GV chấm S, Head | S | Không |
| 14 | Câu chặn khi vừa mất phân công nói đúng lý do | GV đang nhập điểm thì bị đổi GV; bấm Lưu gặp câu chung, không biết vì sao. | 403 kèm "Lớp vừa đổi GV {kỹ năng} sang {tên} từ {ngày}"; chữ đang gõ vẫn giữ (đã có). | GV | S | Không |
| 15 | Nhắc vi phạm trùng ngay dưới ô (không hỏi) | Ghi cùng HV + ngày + tên vi phạm hai lần → đếm "3 vi phạm / 2 tuần" tăng sai, bậc sai. | Dòng chữ vàng "Đã có vi phạm giống hệt hôm nay" dưới ô, vẫn lưu được (đã đổi từ hộp hỏi → không thêm câu hỏi). | GV, TVV, HV (bậc đúng) | S | Không |
| 16 | Đếm request trùng trên bản KHÔNG StrictMode | Dev có StrictMode báo 36 mẫu trùng; tắt đi còn 2 mẫu thật. Đợt rà nào cũng dễ báo nhầm, lỗi thật lẫn trong nhiễu. | Kịch bản Playwright tắt StrictMode, mở 10–15 trang chính theo vai, đếm GET trùng (mong 0), đặt trần như `tocDoDuong.ts`. | PTA, mọi PR tốc độ | M | Không |
| 17 | Tuyến chuyển lớp từng em có bước Bàn giao môn | Hồ sơ HV / Đang theo dõi hiện "Xong 2/5" mà không biết GVBM nào chưa ghi (tuyến lô thì có). | Thêm bước Bàn giao môn (lọc theo em) vào `dungChuyenLop`, dùng lại dữ liệu đã đọc cho lô — không câu mới mỗi em. | Head, BPXL, GVCN | M | Không |
| 18 | Khôi phục từ Thùng rác chạy phép kiểm của thao tác gốc | Khôi phục PA làm Case có 4 PA chạy (K6-05); có thể khôi phục vào Case đã xong. | Trước khi khôi phục chạy cùng phép kiểm; bị chặn thì nói lý do + bước tiếp. (PR-16 sửa riêng trần 3 PA; đây là làm chung cho mọi loại.) | GV, Head | M | Không |
| 19 | Một số "việc của tôi" trên màn | Head 60: badge 16, "Việc của tôi · 34", Nhắc việc 10 — ba số cho một ý. | Ghi nghĩa ngay tại số ("34 việc · 16 cần làm ngay") hoặc bỏ một số trùng. Đổi chữ đầu trang → cần mockup. | Mọi vai | M | Cần |
| 20 | Phát hiện + gộp hồ sơ HV trùng | HV thêm tay rồi HV thật chuyển vào → 2 hồ sơ cùng tên trong lớp BE 117; điểm / Case chia đôi. | Soát trùng khi Chuyển lớp / Thêm HV; Head / QT có "Gộp hồ sơ" (giữ điểm, lịch sử, Case; Hoàn tác được). Nút mới → cần mockup. | Head, QT, số liệu HV | L | Cần |

Thấp, chờ chủ SP: Head xoá tutor 0 buổi do mình thêm nhầm (vào Thùng rác) — đổi quyền nên không tự làm. Góc nhìn cho mọi tài khoản ≥ 2 vai (vd TVV + Admin không thấy trang đầu Admin) — M, cần PTA chốt danh sách tổ hợp vai.

## B. Đã nằm trong kế hoạch sửa (không làm riêng)

| Đề xuất gốc | PR |
|---|---|
| Soát trùng trong phạm vi · chặn lớp đã kết thúc · cờ môi trường demo | PR-01 |
| Toast Hoàn tác Kết thúc lớp | PR-02 |
| Khối Đề nghị hạn trọn vẹn · Đã xoá cho việc tay · "Tôi" ở ô Phụ trách | PR-03 |
| Mở link việc tay bằng chi tiết · link việc tự chọn đúng chi nhánh | PR-04 |
| Một nguồn đếm Chờ bạn duyệt · Yêu cầu của tôi mở sẵn · Đã xử lý ghi kết quả · dedup chuông sau Huỷ quyết định · Hoàn tác Bỏ bước SOS · thông báo chậm chân · tuyến "Head chi nhánh (bạn)" | PR-05, PR-10 |
| Một nguồn hạn sau thi | PR-06 |
| Hộp Lưu phân công liệt kê Case · nhận ra sửa nhầm trong ngày · phiếu bàn giao nói rõ Case giữ / thả | PR-08 |
| Một mẫu chung thao tác lô · gom chuông lô + Hoàn tác thu chuông · Hoàn tác Xếp nhiều MT theo từng em | PR-09 |
| Tách Hoàn tác nhanh khỏi Bỏ hoàn thành | PR-10 |
| Phiên bản (so-và-đổi) cho sửa HV, khai bậc, Báo cáo PH | PR-11 |
| Đổi mốc tự tạo bài thiếu · xem trước hậu quả dưới ô · đổi mốc đặt lại "-" · hàng lớp theo đợt tuần này · Hoàn tác mọi lần lưu lịch MT | PR-12 |
| Một hàm giờ VN (2 khu đề xuất) | PR-14 |
| Một nguồn số SOS · "Người quá hạn" có nhãn vai · panel SOS gửi tham số lọc | PR-15 |
| Một hàm nhãn trạng thái vi phạm | PR-16 |
| Quá hạn theo khung · bộ lọc trên URL · panel tải theo nhóm · chú thích cột Thi thật | PR-17 |
| Số Lưu trữ theo chi nhánh · chip Thiếu GVCN tách riêng · "+ Lớp" mặc định chi nhánh | PR-18 |
| Ô nháp bán phần · giữ lỗi + chặn rời trang lưới lớp thường · báo hết phiên theo cả tuần · khoá rawTotal | PR-19 |
| Badge giảm tại chỗ · một hàm đếm việc · khối Tuyến SOS mẫu số cố định | PR-20a, PR-20b |
| Gộp lượt my-work / tong-quan · gộp request Công việc · gộp lượt Chờ duyệt | PR-21 |
| Phép kiểm 375 dữ liệu dài · nút nổi không che danh sách | PR-22 |
| Nhật ký đọc được · bảng Tài khoản theo v21 · panel Tutor Nội dung xuống dòng · thấy ngay tutor mới | PR-23 |
| Khung lỗi chung · hồ sơ cá nhân giữ nháp + kiểm SĐT · đếm ký tự lý do Trả lại · dọn API chết `/api/tutors/dem` | PR-24 |
| Dọn bảng luật 1.6 | PR-26 (PTA) |

## C. Đã bỏ / đổi — vì sao

| Đề xuất gốc | Quyết định | Lý do |
|---|---|---|
| Hộp báo "Vắng cả Writing (W1, W2) · dời W4 DEC" khi gõ "-" một tiêu chí | Bỏ | Thêm hộp cho thao tác đúng thiết kế (N38); đã có Hoàn tác. Trái "không thêm hộp / câu hỏi thừa". |
| Hỏi "Đã có vi phạm giống hệt, vẫn ghi?" | Đổi → dòng nhắc (mục A15) | Câu hỏi chặn trái luật cứng; dòng chữ đủ báo mà không thêm bước. |
| Chip riêng "Speaking chung · n quá hạn" | Đổi → vế trong số tab (mục A13) | Luật 30/11 "ít bộ lọc, không thêm nút". |
| Head xem Báo cáo PH theo đợt ⇄ lớp | Bỏ khỏi danh sách | Đã làm ở #2972 (N234 PR-C, merge 16/12) sau lúc rà; PTA kiểm lại trên main mới. |
| "Toàn bộ" ở Bảng vận hành: chọn (a) lọc nợ cũ / (b) nhãn "· hiện tại" | Chuyển chủ SP quyết | Đụng luật P9 chung về khung; không tự chọn. |
| Lưới Thêm HV chia cột theo nội dung | Chuyển chủ SP quyết | Bề rộng cột do chủ SP chốt 08/12 (`IntakePanel.tsx:48`); khuyến nghị chỉ thêm title khi rê. |
| Quy ước "kiểm phạm vi trước, đầu vào sau" (sửa dần) | Gộp vào A8 | Không thành PR riêng; phép kiểm ma trận quyền giữ quy ước. |
| Bước tiếp: thêm chỉ số "HV chưa có bước tiếp" ở Tổng quan | Bỏ, giữ A4 | Thêm một số / ô mới; miễn ẩn N81 cho việc sẵn có là đủ, ít thứ hơn. |
