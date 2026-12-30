# Kế hoạch đêm 31/12/2026 (N576)

**Mục tiêu:** xong Đợt 74 và phần còn lại của Đợt 71 (ưu tiên lỗi nặng), vẽ và soi đủ mười trang mẫu của gói đề xuất. Còn giờ thì làm Đợt 75. Không deploy, không chạm dữ liệu thật.

## Bốn phiên, mỗi phiên một mạch, không chung tệp

| Phiên | Lần lượt làm | Model · effort | Vì sao |
|---|---|---|---|
| dot-74 | Đợt 74 → 71f (nhóm 4) → 71g (nhóm 3, 13) | Opus · high | cùng tệp Tuyến, khung việc, `mywork.ts`; quyền và mất chữ |
| dot-71k | 71k (nhóm 19) → 71l (nhóm 20) → 71h (nhóm 9, 11, 12) | Opus · high | việc báo PH dễ mất; 71h chờ Đợt 74 xong mới sửa `tuyen.ts` |
| dot-71e | 71e (nhóm 2, 8) → 71c (nhóm 15, 16, rồi 14) | Opus · medium | điểm bị đè (năm lỗi nặng); nhóm 14 chờ dot-74 xong tệp `congViec/` |
| dot-71d | 71d (nhóm 7) → 71m (nhóm 21, 22) → 71i (nhóm 23, 17, 18) | Sonnet · high | sửa web là chính, cách sửa đã ghi đủ |

Hết một phần thì phiên đẩy nhánh và báo; PTA đọc phần sửa rồi mới nhắn phần kế. Phần có quyền, điểm, việc báo PH: một trợ lý rà mã riêng. Phần chỉ hình: PTA xem ảnh.

## Vào main
1. **Lần 1:** 74 + 71k + 71l + 71d + 71e. Một nhánh ghép, một lượt `npm run check` chạy nền, một PR.
2. **Lần 2:** 71c, 71f, 71g, 71h, 71m, 71i. Cũng một nhánh, một lượt, một PR.
Đang chạy kiểm đầy đủ thì các phiên khác chỉ viết mã, không chạy bộ phép kiểm lớn. Bộ nhớ trống dưới 3 GB thì không mở thêm việc.

## Gói đề xuất (12 việc)
Vẽ mười trang ở `thiet-ke/v80/` → một người không vẽ soi theo vai (GV, TVV, Lead, thêm CX, Admin) → sửa → sáng mai gửi chủ SP một lần kèm bảng và câu hỏi. **Không code phần có bố cục mới trước khi chủ SP duyệt hình.**

## Đợt 75
**Làm trước, chủ SP đã duyệt 31/12:** N577 (nút xác nhận cả phiếu bàn giao, hai loại phiếu) · N578 (Báo cáo PH nhiều lớp một dòng) · N579 (TVV cũ xem hồ sơ HV tới khi xong việc, có `/security-review`) · N580 (khai bậc thấp hơn thì qua Head). Giao cho phiên đang giữ đúng tệp: N578 → dot-74 sau 71f · N577, N579, N580 → dot-71k cùng 71h.

**Rồi nếu còn giờ,** theo khuyến nghị, không đổi bố cục, không đổi quyền: câu 1, 2, 3, 5, 8, 9, 10, 11, 12, 13 và 15 việc nhỏ (T01 đến T16). Mỗi câu một commit riêng, để gỡ được riêng.

## Làm chung hay làm riêng (N577)
Hỏi hai câu: nội dung có giống nhau cho mọi HV không · có phải ghi câu trả lời khác nhau cho từng HV không. Giống nhau và không phải ghi riêng thì làm chung; còn lại làm riêng.

| Việc | Nay | Theo N577 |
|---|---|---|
| Báo PH chuyển lớp | làm chung | giữ |
| Bổ sung hồ sơ, Nhận thông tin, Xét kỳ vọng, cấp bậc HV cũ, Chờ duyệt | làm chung | giữ |
| Xác nhận bàn giao | từng HV | **làm chung** |
| Báo PH vi phạm, SOS, kết quả Test, họp, tình hình học tập | từng HV | giữ riêng |
| Case, phương án | từng HV | giữ riêng |
| Duyệt Kết thúc PA | từng cái | giữ riêng (chủ SP chốt 31/12) |

Cách đã cân nhắc: (A) mỗi loại việc một kiểu cố định theo bảng trên, chọn cách này; (B) mọi việc đều có ô chọn nhiều HV, dễ gõ một câu cho nhiều PH khác nhau, trái N572; (C) người dùng tự bật tắt, thêm một thứ phải học.

**Để chủ SP quyết, đêm nay không làm:** câu 7 (hộp chuyển việc khi có người nghỉ, bố cục mới) · câu 15 (bộ quy ước chung) · người theo dõi việc tình hình học tập có mở được tệp không · mọi việc có hình.

## Sáng mai báo chủ SP
Trên màn đổi gì · PTA tự quyết gì, khuyến nghị giữ hay đổi · câu còn chờ · ảnh trước / sau · mười trang mẫu kèm bảng theo vai.
