# Khớp / khác · PR-82: việc đã giao, theo dõi thêm bất kì ai (N287)

Nguồn: `plan-pr82-viec-da-giao-them-bat-ki-ai.md`. Luật: N287, N58, N59, N223; K5, K8, K11, K17, K18, K19. Không có mockup (C2: thêm chip và nhóm theo mẫu sẵn có). Không migrate.

## Thao tác TRƯỚC → SAU

| Chỗ | TRƯỚC | SAU | Phép kiểm |
|---|---|---|---|
| Đang theo dõi | Không biết việc nào mình đã giao | Chip "Đã giao · n" lọc việc mình giao; số = số dòng đang mở; F5, Quay lại giữ chip, đổi nhóm thì bỏ | N287-12, 24, 25 |
| Người giao | Giao xong có khi không còn thấy việc | Luôn tự theo dõi; Hoàn tác đổi người thì gỡ | N287-8, 24 |
| Ô chọn người (Phụ trách, Theo dõi, "@") | Chỉ người cùng chi nhánh, đúng vai | Mọi tài khoản đang hoạt động; người liên quan, rồi cùng chi nhánh, rồi chi nhánh khác | N287-7, 11 |
| Giao việc cho người chi nhánh / vai khác | Báo lỗi | Được, mọi loại việc; người nhận thấy ở Công việc và mở được panel | N287-1, 5, 8, 16, 26, 28 |
| Giao việc con | Người nhận không thấy việc chính | Tự theo dõi việc chính (kể cả SOS); Hoàn tác thì gỡ | N287-9, 10, 21, 23 |
| Người được giao chuyển chi nhánh | Mất việc | Giữ việc; khoá, xoá, hết mọi vai mới về người theo luật | N287-3, 15 |
| Đổi chi nhánh việc tay | Gỡ người phụ trách | Giữ người phụ trách | N287-6 |
| Chốt lộ trình giao cho người không có quyền chốt | Không giao được | Nhận và mở được, không có nút chốt, panel nói ai chốt | N287-13 |
| Head tutor | Không có Công việc | Có mục Công việc (việc được giao, Đang theo dõi); trang đầu vẫn Tutor; không có khối Lớp của tôi | N287-14 |
| Bổ sung hồ sơ, Bàn giao môn giao cho người chi nhánh khác | "Không có quyền" / không ghi được | Mở đúng phần được giao và làm được | N287-36, 38 |
| Xếp lịch MT giao cho người không có quyền xếp | Không giao được | Nhận được; panel ghi "Chỉ Head / Quản trị / BPXL xếp lịch MT." | bấm thử |
| Làm xong việc được giao | Người làm không mở lại được | Vẫn mở xem, đủ người giao, người nhận, giờ xong | N287-33, 34, 37 |
| Họp của lần xử lý vi phạm (PR-78) giao cho người chi nhánh khác | Không giao được; mở lại họp thì gỡ người được giao | Giao, làm, mở lại được; chỉ gỡ khi người đó khoá / hết vai hoặc HV đổi chi nhánh | N287-17, 39 |
| Mở lại việc đã xong, sau khi đổi người | Chỉ người còn vai ở chi nhánh của việc | Thêm người từng được chọn tay, dù khác chi nhánh; người mặc định theo luật: như cũ | N287-40 |
| Việc Vi phạm được giao, đã xong | Không xem được, không Hoàn tác được | Xem lại được 7 ngày rồi hết quyền; Hoàn tác "Chỉ ghi nhận" được | N287-28, 34 |
| Nút "?" | — | Thêm dòng "Đã giao" | prHd |
| Mọi thao tác cũ | — | GIỮ: giao, đổi người, theo dõi, hạn, khẩn, bình luận, + Việc con, Hoàn tác, xong, mở lại | bấm thử |

## Người được giao thấy thêm gì
- Chỉ đúng việc được giao, không mở thêm hồ sơ HV, lớp hay việc khác của HV (N287-20, 28).
- Trao đổi với PH: tên, quan hệ, SĐT của PH. Thi thật: lộ trình đó. Vi phạm: vi phạm + bằng chứng của đợt đó. Vi phạm bị trả lại: sửa được bằng chứng của đúng vi phạm đó.
- Thôi giao hoặc Hoàn tác thì hết.

## Bảng K19

| Mã câu | Trả lời | Kiểm |
|---|---|---|
| A2 [Đ] | Phụ trách = người được chọn; người giao và người cũ theo dõi; người làm việc con theo dõi việc chính | N287-1, 9, 10 |
| A1, A3, A4, A5 | – Không sinh loại việc mới | – |
| B2 [M][B] | Việc con vẫn có panel riêng, Quay lại việc chính, một khối Tuyến | ma trận bấm thử |
| B3 [M] | Người giữ một bước, khác chi nhánh, xem được tuyến của bước đó | N287-8, 27 |
| B4 [Đ] | Không đổi: việc chính và việc con xong độc lập | – |
| D1 [M] | Mở từ Công việc, chuông, Đang theo dõi ra cùng panel | bấm thử |
| D2, D3, D5 [B] | Khung panel giữ nguyên | ma trận bấm thử |
| E1, E5 [B][M] | Hoàn tác đổi người gỡ cả dòng theo dõi việc chính và quyền mở | N287-9, 10, 24, 27 |
| E4 [M] | Không đổi nơi ghi người làm | `npm run check` |
| F1 [Đ] | Chặn chi nhánh / vai khi chọn người không phải luật nên bỏ | N287-1, 2, 5 |
| F2 [B] | Người không có quyền chốt thấy ngay ai chốt | ảnh Chốt lộ trình |
| F3 [M] | Người theo dõi không ghi được; người được giao không có quyền chốt, khai bậc, duyệt | N287-2, 13, 28 |
| F4 [Đ] | Còn vai ở bất kì chi nhánh nào thì giữ việc; khoá / xoá / hết vai thì về người theo luật. HV sang chi nhánh khác: về người theo luật như cũ. HV đổi lớp cùng chi nhánh: giữ | N287-3, 15, GV1-13 |
| H1, H2 [M][B] | Số trên chip = số dòng mở khi lọc | bấm thử |
| U1, U3, U8 [B] | Ma trận loại việc × vai, ảnh cả màn | bấm thử |
