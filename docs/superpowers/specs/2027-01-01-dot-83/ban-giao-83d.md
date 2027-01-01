# Bàn giao 83d · phiếu Test tại chỗ (N603), Huỷ hẹn kết thúc lớp (N602 ③)

Nhánh `claude/dot-83d-phieu-test-39e989`, gốc `5c6b2cfb2`. Luật áp dụng: N478, N602, N603, K4, K5, K6, K11, K18, K19, B11. Khung: v75 màn 8 (phiếu MT đã duyệt), không vẽ mockup mới.

## Đã làm
| Ý | Kết quả |
|---|---|
| 1 Thân bài lớp thường trong phiếu | `LuotThuong` (tách từ `LuotThuongPage.tsx`) vẽ cả trang lẫn phiếu. Khung chung `KhungPhieu.tsx` cho MT và lớp thường, các môn xếp dọc như phiếu MT. |
| 2 Bấm tên bài ở đâu cũng mở phiếu | Một chỗ chung: `shared/domain/phieuTest.ts` + `web/src/lib/phieuTest.tsx`. Mọi link `/mock-test/…`, `/luot-test/…` trong app mở phiếu trên trang đang đứng, đường dẫn đổi theo. `PanelPhieuMt` cũ (ba bảng, hồ sơ HV) đã gỡ. |
| 3 Mở thẳng bằng link | Vẫn cả trang như cũ. |
| 4 Chữ gõ dở, chỗ cuộn | Trang dưới không dựng lại, giữ cuộn. Chữ trong phiếu thì hỏi khi đóng, đổi HV. |
| 5 Quyền | Không đổi máy chủ; phiếu gọi đúng API của trang. |
| 6 Huỷ hẹn | Dải "Hẹn kết thúc lớp · còn n HV chờ chuyển đi" ở đầu trang lớp, nút Huỷ hẹn, Hoàn tác. |

## Thao tác TRƯỚC → SAU (bài lớp thường)
| Trang cũ | Trong phiếu |
|---|---|
| Tên HV (link hồ sơ), lớp lúc Test, lịch | Đầu phiếu, dòng 2 |
| Chọn bài khác của HV | Giữ; từ bài lớp thường sang MT và ngược lại ngay trong phiếu, "‹ n/N ›" giữ chỗ |
| (không có) | Thêm "‹ n/N ›" theo danh sách nơi bấm |
| Nhập điểm lớp › | Giữ |
| % tổng, Đạt từ, kết quả, "trên n môn" | Một hàng, không thẻ |
| Sửa điểm / tổng, "-" vắng, huỷ / khôi phục điểm, dời lịch, lịch sử môn | Giữ, cùng ô và cùng ⋯ |
| Nhận xét "Có · tên" | Hiện luôn chữ nhận xét; chưa có thì bỏ trống, mở môn để ghi |
| Lịch, "Đã có điểm" của từng môn | Ẩn khi đã có điểm và cả bài cùng tuần (như phiếu MT) |
| Case / PA, thêm PA, ghi kết quả | Giữ, mở ngay trong môn; hộp con (dời lịch, lịch sử môn, Ngăn Case) thay ruột phiếu, có "‹" về |
| Khôi phục lượt đã huỷ, lịch sử lượt | Giữ |
| Khối "Còn lại" | BỎ trong phiếu như phiếu MT; việc nằm ở từng môn (ô điểm, "Chờ điểm", trạng thái Case) |
| ⓘ Thông tin lượt | Chương trình lên dòng 2; chi nhánh không ghi (K6: không ⓘ trong panel) |

Nơi mở mới có link: bảng mở rộng của hồ sơ lớp thường (tên bài ở "Điểm theo lượt"), Hành trình và Đường tới mức đạt của HV lớp thường (trước chỉ nhảy tab).

## Phép kiểm
- `prDot83d.tests.ts`: 83d-1 đến 83d-3 (Huỷ hẹn: gỡ hẹn và tin, lượt quét không đóng; Hoàn tác; 403, 400, 409), 83d-4 (link thành phiếu, đổi HV, đổi bài, mở thẳng), 83d-5 (chữ gõ dở), 83d-6 (React thật: nền không dựng lại, panel nền ẩn mà giữ chữ, đóng về đúng chỗ).
- Không có lượt đỏ ghi lại trước khi sửa: 83d-1 đến 83d-5 viết cùng lúc với code. 83d-6 đỏ một lần vì cách dựng trong phép kiểm.
- Sửa phép kiểm cũ: `prDot42b1` (42b1-8 bắt `<PanelPhieuMt`, nay bắt link phiếu), `suaLoiNong` (N1 (7): `KhungPhieu` không có chân form), `scripts/man-gv.json` chạy lại.
- Đã chạy: chuỗi phép kiểm dùng chung và khoảng 180 tệp có đọc tới các tệp vừa sửa, chia nhiều lượt, không còn câu đỏ. `tsc` web và máy chủ đạt. CHƯA chạy `npm run check` đầy đủ (PTA chạy sau khi gộp).
- Chạy lẻ tệp thuộc `GIU_CHUOI` phải để `PISA_NHOM=1/n`; nhóm khác đỏ giả ở prSos, prYt4.
- Máy kiểm giao diện: 15 "phải sửa", đều ở mẫu có sẵn (dòng bảng bấm được có nút mở riêng cho bàn phím, chữ logo, ký tự ⚠), không sửa.

## Tốc độ + compute
| Mở phiếu | Lời gọi | So trang cũ |
|---|---|---|
| Progress có Case | 3: `/regular/attempts/:id`, `/students/:id/skill-board`, `/attempts?studentId=` | bằng |
| Checkpoint, Final không Case | 2 | bằng |
| MT | 2: `/attempts/:id`, `/attempts?studentId=` | bằng |

Mở rồi đóng không sửa gì: trang dưới 0 lời gọi. Có sửa: chỉ phần của lớp / HV đó tải lại. Không thêm SQL khi mở màn; dải Huỷ hẹn dùng phần `xoaKetThuc` hồ sơ lớp đã đọc sẵn.

## Kiểm K19
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| D3 | Lưu xong phiếu vẫn mở, số ở phiếu và trang dưới đều mới | bấm thử: sửa điểm trong phiếu, đóng, bảng lớp hiện số mới |
| D4 | 1280 không cuộn ngang | ảnh `phieu-1280.png` |
| E1, E5 | Huỷ hẹn có Hoàn tác 10 giây ở thông báo (máy chủ nhận trong 15 phút), trả cả hẹn lẫn tin; lớp đã đổi thì báo 409, không đè | 83d-2, 83d-3 |
| F3 | Nút Huỷ hẹn cùng quyền Kết thúc lớp; gọi thẳng API: 403. Phiếu: BPXL 0 ô sửa | 83d-3, bấm thử |
| G4 | Huỷ hẹn rồi thì lượt quét đêm không đóng lớp theo hẹn | 83d-1 |
| H1 | Tin "sắp kết thúc" chưa đọc được gỡ khi huỷ | 83d-1 |
| U19 | Xem bài của HV kế: 1 bấm, trước phải lùi trang rồi mở lại | bấm thử |

## Ảnh (cả màn 1440, bản chép dữ liệu thật, không commit)
Thư mục `C:/Users/Admin/AppData/Local/Temp/claude/s/135155586440/scratchpad/anh/`
- Sáng: `phieu-progress.png`, `phieu-checkpoint.png` (mở từ hồ sơ lớp) · `phieu-final.png` (hồ sơ HV) · `phieu-mt.png` (trang Test)
- Tối: cùng tên thêm `-toi`
- 1280: `phieu-1280.png` · trang cũ để so: `trang-progress.png`
- Mở từ panel Phân tích, có "‹ Đạt MT": `phieu-tren-panel.png` · hộp con: `lich-su-mon.png`, `mo-writing.png` · hỏi khi còn chữ: `nhap-do.png`
- Huỷ hẹn: `hen-truoc.png`, `hen-sau.png`

## Cần PTA quyết
1. Sửa điểm bài lớp thường trong phiếu chỉ hiện "✓", chưa có Hoàn tác: cùng gốc với 83a ý 1 (`useLuuThuong`). Gộp 83a xong kiểm lại ở phiếu.
2. Huỷ hẹn không trả lại các HV đã được kết thúc học lúc hẹn; Admin đã đọc tin "sắp kết thúc" thì không có tin mới báo huỷ.
3. Link "Progress Test · 3 HV" ở hàng lớp trang Test mở HV đầu, không có "‹ n/N ›": máy chủ chỉ trả một bài mỗi nhóm.
4. Lỗi có sẵn, mọi panel: đang mở panel mà bấm chuông hay ô tìm thì hộp của chúng nằm dưới panel. Chưa sửa vì đụng lớp xếp chồng của cả app.
5. Vài bảng ở Phân tích ghi tên MT là chữ thường, không phải link (vd "MT gần nhất" ở danh sách Kết thúc học): chưa mở được phiếu.
6. 83b cũng sửa `yThuc/*`: nhánh này đổi nhỏ ở `BangSosLop.tsx` (bấm đợt SOS mở phiếu qua link chung), gộp có thể đụng.

## Để bấm thử cuối
- GV: hồ sơ lớp thường › mở HV › bấm tên bài › sửa điểm › "›" › đóng; lưới Nhập điểm còn chữ dở rồi bấm tên bài.
- GV: trang Test › bấm "MT5 ›", đổi bài sang Progress cũ của HV, nút lùi của trình duyệt.
- Head: trong phiếu Chỉnh lịch, dời lịch một môn, khôi phục lượt đã huỷ, thêm PA.
- TVV, CX: hồ sơ HV › Hành trình › bấm tên bài; chép link gửi người khác mở ở tab mới.
- Mọi vai: bấm tin ở chuông có link Test (chưa bấm thử được, bản chép không có tin loại này ở tài khoản đã mở).
- Head, Admin: hẹn kết thúc lớp còn HV chờ chuyển › Huỷ hẹn › Hoàn tác.

Chú thích `ponytail:` mới trong code: không có.
