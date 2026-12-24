# Bàn giao Đợt 28c · Việc 6 và 7 (N437)

Nhánh `claude/dot-28c-mo-app-67bd17`, đã gộp main `32e470b1a`. Check đầy đủ EXIT 0 (9252 phép kiểm) trên bản gộp main `82e4fb787`; sau đó main thêm hai PR giao diện và tài liệu không trùng tệp, chạy lại dựng, `tsc`, chín `kiem-*`, phép kiểm lẻ và tốc độ theo E2. PR nháp, chưa gộp, chưa deploy. Lúc làm 28a chưa vào main; không sửa tệp nào 28a đang giữ.

| Phần | Commit | Đã làm |
|---|---|---|
| Việc 6 | `a9fcf7a40`, `090a2106c`, `dd99d5e8c` | Mở app, đổi tài khoản, đổi góc nhìn, đăng xuất: `/demo/session?kem=1` trả kèm chi nhánh và số chờ duyệt. `/cases/:id` trả kèm bằng chứng. Web nạp vào bản nhớ, không gọi riêng. |
| Việc 7.1 | bỏ | Gói nạp khi cần chỉ nhanh hơn 15 ms. |
| Việc 7.2 | `8632475a9` | Lần gọi phiên đầu tiên của hàm vừa dậy: các câu đọc cấu hình, chương trình, lớp đi chung một lượt. |
| Việc 7.3 | `ce0c2e96e` | So tên lớp: mỗi tên chỉ tách một lần. |

## Số đo

Bản chép thật, Turso giả trễ 4 ms mỗi lượt, 24/12. "Mới" = kết nối mới, "ấm" = kết nối đang mở. Số lượt mạng tin được hơn ms.

**Mở app** (cộng các lời gọi phiên, chi nhánh, số chờ duyệt)

| Vai | Lời gọi | Lượt mạng, mới | Lượt mạng, ấm | Câu |
|---|---|---|---|---|
| QT, Head | 3 → 1 | 6 → 4 | 6 → 2 | 10 → 8 |
| GVCN (không có số chờ duyệt) | 2 → 1 | 6 → 5 | 4 → 2 | 7 → 6 |

- Số lời gọi ở bảng này là tính từ mã và từ phép kiểm KEM-4, KEM-7, **chưa đếm bằng trình duyệt** (xem "Chờ PTA" 1). Ảnh người và danh sách chờ duyệt vẫn gọi riêng.
- Đến lượt quét yêu cầu (quá 60 giây từ lần quét trước, hoặc vừa có người ghi) thì phiên không kèm số chờ duyệt, web gọi riêng như cũ: QT, Head còn 3 → 2. Lý do: bản đầu để phiên quét luôn, có lần mất 962 ms và chặn màn đầu.
- Mở Case: 2 → 1 lời gọi. Tệp của Case và của PA đọc chung một câu: Case có PA không thêm câu nào, Case chưa có PA thêm 1 câu, bù lại bớt hẳn lời gọi tệp (4 câu). QT `/cases/1` 38 câu, đúng bằng trần 38; không nâng trần.

**Phiên đầu tiên của hàm vừa dậy** (tiến trình mới, kết nối mới, một lần đo mỗi vai)

| Vai | Lượt mạng, không kèm | ms | Lượt mạng, có kèm |
|---|---|---|---|
| QT | 14 → 6 | 149 → 95 | 18 → 9 |
| Head | 14 → 7 | 165 → 101 | 18 → 10 |
| GVCN | 14 → 7 | 155 → 103 | 16 → 8 |

Kết nối ấm: số lượt không đổi. ms này chưa gồm thời gian nạp mã của hàm (khoảng 0,2 giây trên máy này, không đổi).

**Phần tính** (hồ sơ CPU, trung bình 8 lần; riêng phần so tên lớp)

| Đường | Trước | Sau |
|---|---|---|
| QT · Tổng quan | 47 ms | dưới 12 ms (ra khỏi 14 hàm nặng nhất) |
| QT · "Tất cả" | 40 ms | 6 ms |
| Head · Tổng quan | 25 ms | ra khỏi 14 hàm nặng nhất |
| Head · "Tất cả" | 18 ms | ra khỏi 14 hàm nặng nhất |

Head "Tất cả" dưới 20 ms nhưng cùng một chỗ sửa nên không tách.

**Giữ nguyên kết quả:** bốn đường Tổng quan / "Tất cả" của QT và Head trùng từng ký tự trước và sau. Trang Case: 12 Case × 3 vai (27 lượt mở được, 9 lượt bị 403) trùng bản `9bee321d8` khi bỏ phần `kem`; phần `kem` trùng GET lẻ. Bật từng công tắc `NHO_CAU=0`, `DOC_THANG=0`, `DOC_KET_NOI=1`, `GHI_GOP=0`: trang Case 288 lần so, không khác; các đường mở app và đường tệp cũng không khác (đo trước lần sửa `090a2106c`). Bản chép không có Case nào có tệp, nên phần có tệp dựa vào KEM-3 (một tệp Case và một tệp PA, mọi vai).

## Đã đo và bỏ

- **7.1:** nạp gói hàm 211 → 196 ms (trung vị 61 lần) khi `nodemailer` và `web-push` nạp khi cần. Dưới ngưỡng 20 ms. `xlsx` vốn không nằm trong gói hàm.
- **7.3 `studentsInScope`:** chỉ chạy một câu mỗi lượt gọi Tổng quan, không chạy ở "Tất cả", và không hiện trong hồ sơ CPU. Không sửa.

## Khác kế hoạch

- **Phiên bản danh sách tuần** không kèm: `/ref/periods` đã nhớ suốt lần mở trang và không phải trang nào cũng gọi.
- Đụng thêm `cases/cases.ts` và `platform/attachments.ts` (đọc tệp của Case cùng câu với tệp của PA), và `platform/mocHeThong.ts` (tách hàm hỏi "mốc quét còn hạn").
- Tải lại phiên về sau (quay lại tab, có mạng lại) dùng `/demo/session` thường, không kèm.
- Người xem được Case mà không xem được tệp: không kèm, web gọi riêng và nhận lỗi như cũ.
- Mở lại một Case sau hơn 10 giây: bằng chứng vẫn có thể gọi riêng một lần, như trước.

## Chờ PTA

1. **Đếm lời gọi bằng trình duyệt** (kế hoạch yêu cầu): chưa làm được, khung trình duyệt cần bấm cho phép trên máy mà lúc chạy không ai bấm.
2. **Câu đọc lúc hàm vừa dậy còn lại:** `PRAGMA`, câu kiểm phiên và câu hỏi bảng vẫn đi lẻ. Gom tiếp phải sửa `auth.ts` (28a giữ). Đề nghị để 28b hoặc bỏ.
3. **`/ref/branches`:** `chiNhanhXem` trong `routes/index.ts` lặp lại thân của đường này vì đợt này chỉ được sửa hai đường. KEM-1 so hai bên theo từng vai. Đề nghị cho `/ref/branches` gọi chung hàm này ở PR sau.

## Để bấm thử cuối

- Head: mở app, số trên chuông và ô chi nhánh đúng ngay. Duyệt một yêu cầu, số giảm ngay.
- Đổi tài khoản, đổi góc nhìn, đăng xuất rồi vào người khác: không thấy số hay chi nhánh của người trước.
- Mở một Case có bằng chứng: ảnh hiện cùng Case. Thêm một tệp, tệp hiện ngay.
- Công việc "Tất cả" và hồ sơ lớp: thứ tự lớp như cũ (FT 9 trước FT 10).
