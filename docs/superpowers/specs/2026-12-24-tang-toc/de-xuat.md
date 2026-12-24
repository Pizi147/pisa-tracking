# Làm nhanh hơn, bớt việc cho chủ SP (N439)

Bản đề xuất, 24/12/2026 tối. **Chủ SP chọn theo khuyến nghị 24/12 (N441):** luật đã đổi trong `CLAUDE.md` và sổ tay (E1, E2, F18, F22); việc code ở `ke-hoach.md` cùng thư mục.

## Số đo

| Việc | Số | Đo ở đâu |
|---|---|---|
| Một lượt check trên cloud | 592 đến 646 giây, khoảng 9.000 phép | báo cáo cloud-check 24/12 |
| Phần phép kiểm máy chủ | 1.663 giây công việc, chia 3 nhóm | `lan-cuoi.json` ngày 23/12, máy chủ SP |
| Bảng giờ dùng để chia nhóm | thiếu 324 trên 624 tệp, nhiều số cũ (`banChinh` ghi 36 giây, thật 88) | `server/src/tests/run.ts` |
| Chín bước `kiem-*` và `tsc` web | chạy cùng lúc: 13 giây và 90 giây | máy chủ SP, 24/12 21:36 |
| Commit đầu tới lúc mở PR | 7 đến 69 phút ở phần lớn PR ngày 24/12 | `gh pr list` |
| Mở PR tới lúc gộp | trung vị 12 phút, lâu nhất 46 phút | `gh pr list`, 11 PR ngày 24/12 |
| PR tài liệu của PTA | 98 lần trong khoảng 25 giờ | `git log` |

`npm run check` đang chạy nối đuôi: dựng máy chủ, phép kiểm, sqld, `tsc` web, rồi từng `kiem-*`.

## A. Check nhanh hơn

| Cách | Được gì | Mất gì |
|---|---|---|
| **① Chia một lượt check cho hai máy cloud, bước nào không chờ nhau thì chạy cùng lúc (khuyến nghị)** | tính ra nhóm lâu nhất còn khoảng 283 giây, thay vì 609; cả lượt ước 5 đến 6 phút. Đủ mọi phép kiểm | một PR nhỏ sửa script; cần hai phiên cloud-check |
| ② Để GitHub tự chạy check ở mỗi PR | không cần phiên canh | kho để riêng nên tính phút; một lượt tốn khoảng 30 phút máy, mỗi ngày nhiều lượt thì hết phần miễn phí rất nhanh |
| ③ Bớt phép kiểm | nhanh ngay | dễ lọt lỗi, không nên |

Số 283 giây là tính từ giờ từng tệp, chưa chạy thật. Một máy cloud chạy sáu nhóm có nhanh không thì còn chờ số đo của cloud-check.

Việc code của ①, một phiên cloud, không đổi web:
1. Bảng giờ lấy từ một tệp `server/src/tests/thoi-gian.json` do lượt check ghi ra, thay bảng gõ tay. Tệp chưa có giờ tính 1 giây như nay.
2. `chayNhom` nhận `PISA_CHI_NHOM=1,2,3` để mỗi máy chạy một nửa; mỗi nửa in số tệp đã chạy, PTA cộng hai nửa phải bằng tổng số tệp.
3. `npm run check` chạy `tsc` web và `kiem-*` cùng lúc với phép kiểm máy chủ; bước nào đỏ thì cả lượt đỏ.
4. Ba tệp lâu nhất (`banChinh`, `tongQuan`, `prYt4`, cộng 199 giây) xem có tách đôi được không, giữ nguyên số phép.

**Khi main nhích trong lúc chờ gộp:** nay phải check đầy đủ lại. Đề xuất: main chỉ thêm tài liệu thì gộp luôn. Main thêm code nhưng không trùng tệp thì chạy dựng + `tsc` + `kiem-*` + phép kiểm tốc độ, gộp, rồi check đầy đủ main ngay sau đó; đỏ thì sửa trước khi gộp PR kế. Trùng tệp, hoặc đụng quyền, xoá, Hoàn tác, chuyển dữ liệu thì vẫn check đầy đủ trước.

## B. Việc PTA làm hộ chủ SP

Căn cứ: code vào main chưa lên web. Chỉ khi chủ SP cho deploy, nhân viên mới thấy. Nên chủ SP xem một lượt trước deploy là đủ, không cần duyệt từng PR.

| Việc | Nay | Đề xuất |
|---|---|---|
| PR không đổi hình (sửa lỗi có luật sẵn, tốc độ, phép kiểm) | chờ "Duyệt, gộp" | PTA rà, thử trên bản chép, tự gộp, báo một dòng |
| PR giao diện đúng khung chủ SP đã duyệt | gửi ảnh, chờ duyệt | PTA so ảnh với khung, khớp thì gộp rồi gửi ảnh; chủ SP chê chỗ nào thì sửa ở PR kế |
| Câu hỏi nhỏ trong lúc code | đưa về chat chờ trả lời | PTA chọn theo khuyến nghị, ghi vào danh sách "PTA đã quyết", chủ SP xem một lượt trước deploy |
| Cất phiên xong, dọn nhánh, chọn cloud hay máy | có lúc còn hỏi | tự làm |

**Vẫn chờ chủ SP:** luật nghiệp vụ mới hoặc đổi luật · ai được xem, sửa gì · xoá hoặc chuyển dữ liệu thật · khung của màn mới, đổi bố cục · deploy · việc tốn tiền.

Đổi luật K12, K13 và sổ tay E1, E2, F18 nếu chủ SP đồng ý.

## C. Bước cắt được

1. PR tài liệu: gom một lần ở cuối lượt làm, hoặc khi phiên khác cần đọc. Không mở theo từng ý. Main bớt nhích, nhánh code bớt phải ghép lại.
2. Bảng khớp / khác (`khop-khac.md`) chỉ viết cho PR đổi bố cục. PR sửa nhỏ ghi ba dòng trong mô tả.
3. Ảnh duyệt: mỗi màn một ảnh trước / sau. Ảnh 1280 và nền tối PTA tự soi, chỉ gửi khi có chỗ lệch.

Không cắt: phép kiểm quyền, mất dữ liệu, Hoàn tác, chuyển dữ liệu; thử trên bản chép; bấm thử theo vai một lượt cuối (N399).
