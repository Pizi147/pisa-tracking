# Bàn giao Đợt 71l · Chuyển lớp: quyết lại, Hoàn tác, tin (nhóm 20, K3-L21)

Nhánh `claude/dot-71l-chuyen-lop`, xếp trên `claude/dot-71k-nguoi-nghi-c10c65`. Bốn lỗi được giao đều đúng, không bác lỗi nào. Không migrate, không đường API mới, không đổi giao diện. Chưa mở PR.

## Đã sửa

| Mã | Trước | Sau | Phép kiểm |
|---|---|---|---|
| L1-L01 | TVV đã báo PH, huỷ rồi quyết lại đúng lớp, đúng tuần: TVV còn hai việc, "Báo lại · Huỷ" và "Chuyển lớp" | Máy nhớ PH nghe gì lần cuối, qua mọi quyết định đã huỷ của HV ở lớp đi đó. Quyết lại như cũ: hết việc. Khác lớp hoặc tuần: một việc "Báo lại". Lại huỷ hoặc Hoàn tác: "Báo lại · Huỷ" cũ mở lại, không thêm dòng. Hộp trước khi lưu cũng nói đúng như vậy | 71l-1 đến 71l-6g |
| L1-L03 (gồm L1-L11) | Hoàn tác Lộ trình mới gửi tin "Dừng hẳn" cho mọi người | Tin chưa đọc thu lại. Ai đã đọc nhận đúng một tin. HV lại có quyết định thì tin huỷ chưa đọc tự gỡ. Bấm Huỷ quyết định thật giữ như cũ | 71l-7, 7b, 7c |
| L1-L07 | Đổi GV lần hai, hạn việc chính vẫn là hạn lần đầu | Theo bước muộn nhất còn mở. Người đã sửa hạn tay thì giữ. Hoàn tác, dời hoặc huỷ lịch đổi thì hạn tính lại | 71l-8 |
| K3-L21 | Việc Nhận thông tin đã xong mất HV khi HV vào Lưu trữ | Còn đủ HV của lúc xong | 71l-9 |

**Sửa kèm, cùng gốc L1-L01:** đã báo PH lớp A, sửa quyết định sang lớp B, chưa kịp báo lại thì huỷ. Trước đây không có việc nào, PH vẫn tưởng HV sang lớp A. Nay có "Báo lại · Huỷ" (71l-6b).

## Cần PTA biết

- **"Huỷ hẹn" và "Hoàn tác" ở Bước tiếp là một đường máy chủ**, nên L1-L03 áp cho cả hai. Huỷ hẹn sau nhiều ngày thì người chưa đọc tin đầu cũng không có tin nào. Trước đây (Đợt 66a) ai cũng nhận "Dừng hẳn". Tôi đã sửa hai ca 66a-1, 66a-3 theo luật mới.
- **Người đã đọc tin "Sắp nhận"** nhận tin "HV không chuyển tới lớp B nữa" có sẵn (N397), không phải "Đã huỷ quyết định chuyển lớp". Vẫn là một tin mỗi người.
- **TVV còn một tin khác**: "đã bỏ chọn bước tiếp" (Đợt 61, 63a), vì việc Chọn bước tiếp mở lại cho TVV. Tôi giữ tin này, nên TVV đã đọc có hai tin về hai chuyện. Phép kiểm ⑦ không tính tin này.
- **Hai tệp ngoài danh sách**, không tệp nào bị cấm: `worklist/tuyenChinh.ts` (hai hàm đọc hạn nhận thêm loại Đổi GV), `worklist/viecHen.ts` (đổi từ sang lớp khác về giữ lớp: tin huỷ gộp vào tin "Cập nhật", như Đợt 70).
- **Nhánh 71k có thêm một commit**: câu "GV đã rút tình hình này, không cần báo PH nữa." thiếu bản tiếng Anh, làm đỏ ca D52-4 của `prDot52`.

## Chưa làm

- **Trang Cuối khoá, hộp báo trước khi chốt cả lớp** vẫn ghi "Trao đổi với PH" cho HV quyết lại y như PH đã nghe. Việc sinh ra thì đúng. Muốn sửa phải đổi cả `shared` và web.
- **Việc thừa đã có trong dữ liệu** (HV đang có cả "Báo lại · Huỷ" và "Chuyển lớp") không tự dọn. Lần đổi quyết định kế của HV đó thì máy tính lại.
- Huỷ nhiều quyết định và Hoàn tác lượt lưu "Từ tuần" giữ cách gửi tin cũ, ngoài phạm vi L1-L03.

## Bảng câu hỏi logic (K19)

| Câu | Trả lời | Phép kiểm |
|---|---|---|
| E1, E5 Hoàn tác có trả đủ | Việc báo PH về đúng điều PH đã nghe. Hạn việc chính về hạn cũ | 71l-5, 71l-8 |
| Mất việc báo PH | PH đang tin là HV chuyển mà quyết định bỏ thì luôn có đúng một "Báo lại · Huỷ" | 71l-5, 6, 6b, 6c, 6d, bản chép thật |
| Người dùng đã tự bỏ việc | Máy không dựng lại việc đó. Lần huỷ sau là chuyện mới, có việc mới | 71l-6f |
| HV đã chuyển thật rồi về lớp cũ | Chuyện cũ hết hiệu lực, lần sau tính từ đầu | 71l-6e |
| H Tin, số đếm | Mỗi người nhiều nhất một tin cho một lần Hoàn tác quyết định | 71l-7, 7b |
| Quyền | Không đổi | phép kiểm quyền cũ |
| Migrate | Không có. Mã quyết định của việc cũ giữ nguyên | 71l-1 |

## Tốc độ + compute

| Đường | Trước | Sau |
|---|---|---|
| Quyết lại sau huỷ, 2 HV (máy thử) | 112 câu | 101 câu |
| Quyết lại sau huỷ, 8 HV (máy thử) | 148 câu | 125 câu |
| Quyết lại sau huỷ, 10 HV (bản chép thật) | 145 câu, 51 ms | 133 câu, 38 ms |
| Ra quyết định lần đầu, 10 HV (bản chép thật) | 146 câu | 146 câu |

- Không nâng trần nào, `tocDo.run` 99/99.
- Đổi GV lần hai thêm một câu và một lần dựng tuyến cho cả lô. Hoàn tác Bước tiếp thêm một câu tìm người đã đọc, một câu tìm người vừa có tin.
- `/my-work`, chuông, Tổng quan, hàm đêm: không đổi.

Chú thích `ponytail:` mới: không có.

## Kết quả chạy

- `prDot71l`: 19 ca, đủ bảy phép kiểm của kế hoạch. 15 ca đỏ trước khi sửa. Bốn ca là luật cũ phải giữ: 71l-3, 4, 6e, 7c. Nay đạt đủ 19.
- Hơn 100 tệp phép kiểm liên quan: 0 đỏ sau khi sửa. `tocDo.run` 99/99. `tsc` máy chủ, web sạch. Chín `kiem-*` của `check` sạch.
- **Bản chép dữ liệu thật** (`mig.sqlite`, chép ra ngoài rồi xoá), mười HV:

| Bước | Mã cũ | Mã mới |
|---|---|---|
| Quyết lần đầu | 10 "Chuyển lớp" | 10 "Chuyển lớp" |
| TVV báo PH xong, rồi huỷ | 10 "Huỷ" | 10 "Huỷ" |
| Quyết lại như cũ | 10 "Huỷ" + 10 "Chuyển lớp" | 0 |
| Huỷ lần nữa | 10 "Huỷ" | 10 "Huỷ" |
| Quyết lại khác tuần | 10 "Huỷ" + 10 "Chuyển lớp" | 10 "Báo lại" |
| Huỷ lần cuối | 10 "Huỷ" | 10 "Huỷ" |

  Việc báo PH của HV khác và loại khác không đổi.
- **Chưa chạy:** `npm run check` (theo đề bài). Chưa mở màn, vì không đổi giao diện.

## Để bấm thử cuối

1. Head chuyển một HV sang lớp khác từ tuần sau, TVV ghi đã báo PH, Head huỷ rồi quyết lại đúng lớp đó: Công việc của TVV không còn việc nào về HV này. Huỷ lần nữa thì "Báo lại · Huỷ" trở lại.
2. Như trên nhưng quyết lại sang tuần khác: TVV có một việc "Báo lại · Chuyển lớp".
3. Bước tiếp › Lộ trình mới sang lớp khác, rồi Hoàn tác: chuông của GV hai lớp, BPXL, Admin không có gì về HV đó. Làm lại, cho một GV đọc tin trước khi Hoàn tác: chỉ GV đó có một tin.
4. Đổi GV Listening từ tuần sau, rồi đổi GV Reading từ bốn tuần sau: hạn việc chính "Đổi GV" theo lần sau. Hoàn tác lần sau thì hạn về cũ.
5. BPXL mở lại việc Nhận thông tin đã xong có HV đã vào Lưu trữ: danh sách còn đủ.
