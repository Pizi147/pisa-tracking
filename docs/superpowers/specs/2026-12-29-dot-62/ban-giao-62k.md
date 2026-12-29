# Bàn giao 62k · Số buổi và Đánh giá band điểm (N547)

Nhánh `claude/dot-62k-band-diem`, cắt từ `01c041696`. Không migrate, không đổi quyền, không mở PR.

| Ý | Trạng thái |
|---|---|
| ① Phương án không có Số buổi | Code xong |
| ② Kết quả PA: một ô "Số buổi" | Code xong |
| ③ Đánh giá band điểm | Mockup xong, **chưa code**, chờ chủ SP duyệt |

## Đã làm: ① và ②
- **Form phương án** (thêm, sửa, thay, điều chỉnh): không còn ô Số buổi. Đổi loại PA thì số cũ đang ẩn không đi theo.
- **Thẻ PA, cột Case ở hồ sơ, bảng điểm lớp thường, danh sách PA đang chạy, nháp:** không còn "n buổi", không còn "x / tổng". Số cũ vẫn nằm trong dữ liệu.
- **Kết quả PA:** một ô "Số buổi", để trống được. Bỏ "dự kiến" và dòng đếm.
- Lần ghi cũ có "dự kiến" vẫn đọc được ở Lịch sử. Sửa lần đó thì máy chủ giữ nguyên số cũ (`suaKetQua`).
- **Luật kết thúc PA không đổi.** PA một buổi và Bổ trợ miễn phí vẫn đọc số trong dữ liệu để biết lần cuối, bỏ ô không làm luật nào mất số.

## Kiểm
- `prDot62k` 7 phép; D62k-1, 3, 4 đỏ trước khi sửa. 27 tệp liên quan: 981 đạt, 2 đỏ (`prDot28a` GB-8: 35 lượt trên trần 34; GB-13: 17 trên trần 16). Hai phép này đỏ y hệt ở `01c041696`, thuộc phần 62b.
- `tsc` web và `build:server` sạch. Chưa chạy `npm run check` đầy đủ.

## Còn chữ "buổi" ở đâu
- **Cần quyết:** mô tả PA do hệ thống tạo vẫn ghi "n buổi" (`normal/kyVong.ts`, `normal/cuoiKhoa.ts`, `shared/domain/lopThuong.ts`). Chưa bỏ vì `cases/boTro.ts` đang đọc số buổi từ chính câu này; muốn bỏ phải cho nó đọc từ cột dữ liệu trước.
- Giữ nguyên: cột "buổi n/m" của lớp Bổ trợ ở hồ sơ GV, nhật ký cũ của PA, chữ "đếm số buổi" ở Quản trị.
- Dọn sau: `coTongBuoi`, `quyCheSos` máy chủ còn trả về mà web không dùng.

## Mockup ③
`thiet-ke/v78/danh-gia-band-diem.html`: Chốt Case Listening, Writing 2, lớp thường, form Kết quả PA, thẻ chờ Head, Case đã chốt; mỗi form có Trống, Đúng, Sai và nút so với web đang có.

Ba vai soi bằng một agent không phải người vẽ, bấm thật ở 1440: không có lỗi chặn việc, 33/40 theo mười tiêu chí Nielsen (chấm trước khi sửa, không soi lại).

| Vai | Vướng gì | Đã sửa |
|---|---|---|
| TVV | Dòng đọc lại "Điểm" dễ nhầm thành điểm MT1 | Đổi thành "Điểm lúc chốt" |
| Lead | Thẻ chờ không có điểm cũ, phải tự tìm | Chưa sửa, cần quyết |
| GV | Gõ dở tiêu chí, sang Band để trống rồi chốt: số đã gõ mất mà không báo | Mở lại Từng tiêu chí, báo "Còn thiếu LR" |
| GV | Sai điểm và thiếu ô bắt buộc phải bấm Chốt hai lần mới thấy hết | Báo cùng một lần |
| GV | "/40" lặp hai lần; "72 %" khác "62%" ở bảng điểm | Nút còn "Số câu"; "72%" |
| GV | Chốt hoặc Hoàn tác xong mất vị trí con trỏ; "Lưu nháp" còn sau khi chốt | Đã sửa |

**Chủ SP cần quyết**
1. Thẻ chờ Head có ghi điểm cũ → mới ("MT1 5.5 → 6.0") không? Khuyên có, Lead cần cặp số này để duyệt.
2. Lớp thường gọi "Đánh giá điểm", không gọi "band", ghi số câu đúng / tổng ra %. Khuyên giữ (Writing, Speaking ghi "điểm" thay "câu").
3. Dòng "Điểm lúc chốt" ở Case đã chốt là chỗ mới, hôm nay web chỉ hiện điểm trong Lịch sử. Khuyên giữ, nếu không thì ghi xong không ai thấy.

Chưa vẽ: Reading (giống Listening), Writing 1, Speaking (giống Writing 2, khác tên tiêu chí). Case không gắn kỹ năng thì không hiện khối, như web hôm nay. Máy kiểm chỉ báo chỗ của nền web có sẵn, không báo gì ở khối mới.

## Khi được duyệt thì code
- Một thành phần dùng chung cho `HoanThanhCasePanel` và form Kết quả (`CapNhatTuan.tsx`), thay `ComponentsField` ở Chốt Case.
- Band tự tính bằng `bandTuSoCau`, `bandTieuChi`; kiểm bằng `kiemBand`, `kiemTieuChi`. Bảng đổi lấy từ `/ref/bang-quy-doi`, chỉ gọi khi chọn Số câu.
- Lưu đúng cách đang hiện. Cách đang hiện trống mà bên kia có số gõ dở thì mở lại bên đó và báo; Band đã gõ tay thì dùng Band; Band bị xoá có chủ ý thì để trống. Mỗi trường hợp một phép kiểm.
- Ghi vào `metrics` sẵn có, không migrate. Điểm Section, Passage cũ vẫn đọc được.

## Để bấm thử cuối
- Thêm, sửa, thay, điều chỉnh PA: không thấy ô Số buổi. PA cũ có 10 buổi: sửa nội dung, luật lần cuối vẫn đúng.
- Kết quả PA Tutor: để trống, 0, 3, 61. Sửa một lần ghi cũ có "dự kiến".
- Bổ trợ miễn phí: đủ tổng buổi thì vẫn ra lần cuối có Mini Test.
