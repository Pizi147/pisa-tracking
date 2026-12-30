# Đợt 72 · Việc con tự đủ thông tin của việc chính (N571)

**Mục tiêu:** TVV mở việc Trao đổi với PH là gọi được PH ngay, không phải quay lại việc chính. Model Opus · high (phương án B: Sonnet · high). Nền: nhánh ghép Đợt 67.

## Hiện trạng (PTA đọc mã 30/12, chưa mở màn)
| Thứ GVCN, GV gửi | Việc TVV một nội dung | Việc TVV nhiều nội dung (thẻ) |
|---|---|---|
| Chữ GVCN ghi ở lần xử lý | có, "Mô tả việc chính" | có, dòng "Ghi chú GVCN" |
| Tệp, link đính ở lần xử lý | **không**: `KhoiGiaoViec.tsx` `OMoTaChinh` truyền `tep: []` khi việc chính không phải SOS | **không** |
| Lời GV ở từng vi phạm | có, mở sẵn | có, mở sẵn |
| Tệp của vi phạm | chỉ khi dòng mở; vi phạm không có lời GV thì dòng đóng (`TraLai.tsx` `dangMo`) nên không biết có tệp | như bên trái |

Mở màn 30/12: đúng như bảng. Thêm một ca bảng chưa có: người được giao tay ngoài phạm vi HV không thấy cả Mô tả việc chính lẫn vi phạm.

Trên bản chép: 19 việc TVV có tệp ở lần xử lý, 17 việc có tệp ở vi phạm.

## Luật
1. Tệp của lần xử lý hiện ngay dưới Mô tả việc chính, đúng kiểu hàng ảnh, tệp đang dùng ở các ô Mô tả: ảnh thu nhỏ bấm xem to, tệp và link là chip có tên. Tệp GVCN đã bỏ khỏi lần đó (`tep_bo`) không hiện.
2. Tệp của vi phạm hiện ở đúng dòng vi phạm đó, dòng có tệp thì mở sẵn khi việc đang mở. Một tệp chỉ hiện một chỗ.
3. Thẻ nội dung (nhiều nội dung): cùng cách, mỗi thẻ tệp của mình.
4. Áp cho mọi việc con đang hiện Mô tả việc chính: kết quả họp, việc con giao tay của Xử lý vi phạm và SOS, vi phạm chỉ nhắc nhở, tình hình học tập. Soát hết danh sách loại việc con, ghi bảng "việc con · thông tin của việc chính · trước · sau".
5. Người xem: ai đang đọc được chữ của việc chính ở việc con thì mở được tệp đó, kể cả người được giao tay ngoài phạm vi HV. Không ai khác đọc thêm được gì. Phần Xếp lịch họp của BPXL giữ như nay (không có chữ GVCN), chờ chủ SP trả lời câu riêng.
6. Chỉ xem ở việc con: không gỡ, không thêm tệp của việc chính từ đây. GVCN thêm tệp sau khi giao thì việc con thấy khi mở lại.
7. Việc đã xong, đã bỏ, lần xử lý đã thu hồi: vẫn xem được tệp như xem được chữ.

## Các bước
- [x] Mở màn trước bằng tài khoản TVV trên bản chép: một việc có tệp ở lần xử lý, một việc có tệp ở vi phạm, một việc nhiều nội dung. Chụp ảnh "trước". Thấy khác bảng Hiện trạng thì sửa bảng.
- [x] Phép kiểm đỏ `server/src/tests/prDot72.tests.ts`: ba nguồn tệp ở việc một nội dung và nhiều nội dung · tệp đã bỏ không hiện · không trùng · người được giao tay mở được đúng tệp đó, không mở được tệp của HV hay lần khác · người ngoài vẫn 403 · việc xong, thu hồi.
- [x] Máy chủ: `tepViecChinh`, cạnh `tepLanXuLy` (`platform/attachments.ts`) trong lần đọc khối; nhiều thẻ đọc một câu cho cả lô, không một câu mỗi thẻ.
- [x] Web: `OMoTaChinh` nhận tệp từ khối; thẻ nội dung ở `PanelBaoPhTvv.tsx`; dòng vi phạm có tệp mở sẵn.
- [x] Ảnh "sau" cùng ba việc, tối, 1440 và 1280. `kiem.mjs --tu 1280 --bo 63,19`.

## Tốc độ + compute
Tệp đi cùng lần đọc khối đang có, thêm tối đa một câu mỗi lần mở khung, không thêm request. Danh sách Công việc không đổi.

## Bảng câu hỏi logic (K19)
Phiên điền theo `docs/pta/cau-hoi-logic.md`: ai thấy thêm gì · việc xong và thu hồi · đổi người phụ trách giữa chừng · Hoàn tác xử lý.
