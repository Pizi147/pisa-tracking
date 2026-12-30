# Bàn giao Đợt 72 · Việc con tự đủ thông tin của việc chính (N571)

Nhánh `claude/dot-72-viec-con-69554e`, nền là Đợt 67. Không migrate. Không mở PR. Chưa chạy `npm run check` đầy đủ (PTA chạy khi ghép).

## Việc con trước và sau

| Việc con | Chữ việc chính | Tệp, link của việc chính: trước | Sau |
|---|---|---|---|
| Trao đổi với PH về vi phạm, một nội dung | có sẵn | không hiện, không có dấu vết | ngay dưới Mô tả việc chính: ảnh nhỏ bấm xem to, tệp và link là chip |
| Tệp của từng vi phạm (việc trên) | lời GV có sẵn | chỉ khi mở dòng, dạng chữ link; vi phạm không có lời GV thì dòng đóng | ở đúng dòng vi phạm, cùng kiểu; dòng có tệp tự mở |
| Trao đổi với PH nhiều nội dung | "Ghi chú GVCN" có sẵn | không | mỗi thẻ có tệp của mình |
| Trao đổi với PH đã xong, bổ sung, lần xử lý đã thu hồi | có sẵn | không | có; việc đã xong giữ dòng vi phạm gập, bấm là mở |
| Kết quả họp vi phạm | có sẵn | không | có |
| Việc con của SOS (GVCN, họp, TVV) | có sẵn | ảnh có, tải riêng một lượt | ảnh đi cùng khối, bớt một lượt tải |
| Trao đổi với PH về tình hình học tập, TVV hỏi | câu trả lời của GVCN có sẵn | không | ảnh của câu trả lời (chiều GVCN gửi: bản ghi không nhận tệp) |
| Nhắc nhở cũ (không còn sinh mới) | không có lần xử lý | không có danh sách vi phạm | có vi phạm và tệp; bản chép không còn việc nào nên chỉ có phép kiểm |
| Xếp lịch họp (BPXL) | không | không | giữ nguyên, chờ chủ SP |
| Việc con giao tay | **không hiện**, chỉ có "Quay lại việc chính" | không | N573: dòng gập sẵn, chữ và tệp (xem `ban-giao-73.md`) |

## Người xem
- Người được giao tay ngoài phạm vi HV: khung việc trước đây **không có** Mô tả việc chính và vi phạm. Nay có, và mở được đúng các tệp đang hiện ở việc đó.
- Tệp đã bỏ, tệp của lần khác hay HV khác, người ngoài: vẫn 403. Thôi giữ việc thì hết mở được.
- Người ngoài chỉ theo dõi: giữ như trước.
- Cửa mở tệp hỏi lại chính khối của việc (`docTepQuaViecCon`, `worklist/giaoViec.ts`): tệp không hiện ở đó thì không mở.

**Đọc thêm so với trước, PTA cần biết:** việc Trao đổi với PH thì máy chủ vốn đã gửi chữ và vi phạm này qua đường khác. Riêng **Kết quả họp vi phạm** giao tay cho người ngoài phạm vi HV là đọc thêm thật (luật 5 của kế hoạch).

## Câu hỏi logic (K19)

| Mã | Trả lời | Phép kiểm / ảnh |
|---|---|---|
| B2, B3 | Không đổi "Quay lại việc chính" và khối Tuyến. Chỉ xem qua tuyến mà không được đọc nội dung thì không có tệp | D72-6 |
| D2, D4 | Đủ phần chung, không cuộn ngang ở 1440 và 1280 | ảnh `sau/` |
| D5, D6 | Việc đã xong, lần xử lý thu hồi: tệp còn như chữ | D72-4 |
| E1, E5 | Không thêm thao tác ghi. GVCN thêm hoặc lấy lại tệp thì việc con thấy khi mở lại | D72-1 |
| F1, F3 | Gọi thẳng đường tải vẫn đúng quyền | D72-3, D72-5 |
| F4 | Đổi người phụ trách: người cũ 403, người mới mở được | D72-3 |
| G, H, I | Không đụng sự kiện HV, số đếm, chuông, migrate | – |
| U1, U11 | TVV đủ thông tin gọi PH, không phải quay lại việc chính | ảnh `sau/` |
| U5 | Không có tệp thì không vẽ gì | ảnh `sau/` |

## Tốc độ
Khung việc thêm một câu (`/giao-viec/bao_ph`: 22 lên 23; L61: 25 lên 26; xem qua tuyến: 32 lên 33), không theo số thẻ. Đổi lại web thôi gọi `/attachments` cho từng vi phạm. Danh sách Công việc không đổi.

## Đã kiểm
- `prDot72` 7 ca đỏ trước, đạt sau.
- `tocDo.run`: chỉ trần ở trên bị vượt, đã nâng.
- Khi chạy riêng nhóm, `sosV3` đỏ ba ca (hai ca "Viết Mô tả Case trước", một ca Phối hợp SOS 403). Trả mã về gốc chạy lại vẫn đúng ba ca đó: không do đợt này.
- Tương tự `prDot9` Dot9-7b: đỏ sẵn ở mã gốc.
- Khoảng 50 tệp phép kiểm liên quan: 967 ca đạt, ngoài Dot9-7b. `tsc` máy chủ và web đạt.
- `kiem.mjs`: 11 mục "phải sửa" đều ở dòng có sẵn (dấu ⚠, viền focus viết ở CSS chung), không mục nào ở phần mới.

## [XM]
1. **Chủ SP chê việc còn gộp (30/12, nhắn ở phiên này):** "tôi đã bảo là những việc này đừng có gộp lại rồi mà?", kèm ảnh một HV có hai lần xử lý trong một việc Trao đổi với PH. Trái N374, N480 ②. Không làm ở đợt này vì đổi dòng, số đếm và Hoàn thành; đã nhắn PTA. Tệp đặt theo từng lần xử lý nên tách ra vẫn dùng được.
2. Việc con giao tay không hiện Mô tả việc chính: chủ SP đã chốt N573, đã làm (`ban-giao-73.md`).

## Để bấm thử cuối
- GVCN đính ảnh ở lần xử lý, TVV mở việc: thấy ảnh, bấm xem to, Esc về lại khung.
- GVCN thêm tệp sau khi giao: TVV mở lại thì thấy.
- Giao tay việc Trao đổi với PH cho người chi nhánh khác: đọc được chữ, mở được tệp.
- Việc con SOS: dán, gỡ ảnh ở Mô tả việc chính bằng tài khoản được sửa (nay ảnh đi theo khối).
