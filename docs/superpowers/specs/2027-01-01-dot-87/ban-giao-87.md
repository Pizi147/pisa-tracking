# Bàn giao Đợt 87 · việc nhỏ còn lại sau bấm thử Đợt 85 (N611), 02/01/2027

Nhánh `claude/dot-87`, chưa đẩy lên kho, chưa có PR, chưa gộp `origin/main` (Đợt 86 ghép sau). **Không migrate, không đổi cấu trúc dữ liệu, không đổi quyền.** Chưa chạy `npm run check` đầy đủ. Mục C chưa bấm (dừng để báo sớm).

## A · Chữ và hiển thị
"Máy" = có phép kiểm đỏ trên mã cũ, xanh trên mã mới. "Màn" = đã mở trình duyệt xem sau khi sửa.

| Mục | Kết quả | Sửa gì, tệp | Phép kiểm | Màn |
|---|---|---|---|---|
| A1 | Đã sửa | Chỉ hẹn được thì ghi "Đã hẹn kết thúc lớp …, tự vào Lưu trữ khi n HV chuyển đi" · `XoaKetThucLopPanel.tsx` | 87-A1 | chưa |
| A2 | Đã sửa | "✓ Đã bàn giao" chỉ khi có ít nhất một phiếu · `DaiChuyenLop.tsx` | 87-A2 | chưa |
| A3 | Đã sửa | Luật đang dùng: người là CVXL, bộ phận là BPXL (N584, N592). Việc cũ đã lưu "BPXL nhận thông tin" đọc ra "CVXL …" ở khung việc, Tuyến, Đang theo dõi; dữ liệu giữ nguyên · `tuyen.ts`, `tuyenChinh.ts`, `mgmttasks.ts`, `giaoViec.ts` | 87-A3 | trước khi sửa thôi |
| A4 | Đã sửa | Đã hẹn Học tiếp sang lớp khác thì ghi lớp đến · `KhungThiThat.tsx` | 87-A4 | chưa |
| A5 | Đã sửa | Tin của CVXL, GVCN, GV lớp cũ ghi ngày dd/mm/yy thay "Ngay hôm nay"; Admin vốn đã ghi mã tuần. Tin đã gửi trước đây giữ chữ cũ · `lienPhongBan.ts`, `viecGvcnMoi.ts` | 87-A5, 67b-1, 67b-4, N367 (prDot13) | không cần |
| A6 | Đã sửa | Khôi phục môn đã huỷ có Hoàn tác, trả lại lý do cũ · `PhieuMt.tsx` | 87-A6 (chỉ đọc mã nguồn) | **chưa, cần bấm** |
| A7 | Đã sửa | Điểm đổi làm Case hết hiệu lực: gỡ tin CHƯA đọc của Case đó; tin đã đọc giữ. Case mở lại: tin đã gỡ thì báo lại, còn tin cũ thì không · `signals.ts`, `sos.ts`, `sosAuto.ts` | 87-A7a, A7b, A7c | không cần |
| A8 | Đã sửa | Bỏ chữ "Tuyến" lặp ở Bàn giao và thẻ duyệt · khung cấp bậc mang tên nút đã bấm (Khai / Sửa cấp bậc), mở từ việc thì giữ tên việc · "của con" thành "của HV" trong câu báo PH | 87-A8, 16b, 51, 55c, N174, N187, N278z | chưa |
| A9a | Đã sửa | Chấm Speaking: "Lớp tiếp" đặt con trỏ vào ô trống đầu · `PanelChamSpeaking.tsx`, `LuoiChamLop.tsx` | 87-A9 (chỉ đọc mã nguồn) | **chưa, cần bấm** |
| A9b | Chờ chủ SP | Nhãn S ở Xếp lịch meeting SOS: máy chủ cố ý không trả mức SOS cho CVXL (`giaoViec.ts` dòng `viecChinh: laPhanXepLich(v)`), nên thêm nhãn là đổi người được xem | không sửa | chưa |
| A10 | Đã sửa | Trang Test: hàng L R W S đứng yên dưới hàng "Lớp · Đợt · Hạn chấm" · `index.css` | đo trên trình duyệt | lớp thường 1440 và 1280, Fast Track 1440: đạt. **Fast Track 1280: vẫn chưa đứng yên** (bảng này chỉ dính từ 1440) |

Ảnh A10: `C:/Users/Admin/AppData/Local/Temp/claude/s/616219689794/scratchpad/d87/anh/a10-thuong.png`, `a10-thuong-1280.png`, `a10-ft.png`, `a10-ft-1280.png` (có tên HV thật, không commit).

## B · Có phải lỗi không
| Mục | Kết quả |
|---|---|
| B1 | Không phải lỗi. TVV và GVCN mở cùng hồ sơ thấy như nhau; hồ sơ lớp thường không có ô SOS ở đầu với mọi vai, mức SOS nằm ở bảng Điểm từng kỹ năng |
| B2 | Chờ chủ SP (cách đếm), không sửa |
| B3 | Không phải lỗi: đúng luật T1, tuần thi muộn nhất cách từ hai tuần thì cả lượt thành nhập bù. Hệ quả: Writing cùng lượt hết "quá hạn" |
| B4 | Chờ chủ SP (luật không nói), không sửa |
| B5 | Đã sửa: mới chọn lớp, tuần, ô tích thì hỏi "Bỏ thay đổi?"; đã gõ chữ thì vẫn "Bỏ chữ đang gõ?" · `ChuyenLopPanel.tsx`, `PanelBuocTiep.tsx`, `PanelSauThi.tsx`, `PanelLoTrinhMoi.tsx`. Phép kiểm 87-B5 chỉ thử hàm của Bước tiếp; ô Chuyển lớp **chưa có phép kiểm riêng, chưa bấm** |
| B6 | Chờ chủ SP (✗ trước % là chủ ý cũ A2-09), không sửa |

## Chờ chủ SP
1. **B2** · HV mới chấm một môn Final thì ô "Đạt Progress Test" từ 4/4 thành 3/3. Khuyên: vẫn đếm theo Progress tới khi đủ điểm Final → ô giữ 4/4.
2. **B4** · Chuyển lớp "Ngay hôm nay", TVV không có tin. Khuyên: một tin để biết, không sinh việc → TVV thấy "HV chuyển lớp · lớp cũ → lớp mới".
3. **B6** · Đủ 70 % mà trượt một môn: ✗ đỏ cạnh số % xanh. Khuyên: bỏ ✗, chip đỏ "3/4 môn đạt" đã nói → chỉ còn số % xanh và chip.
4. **A9b** · CVXL có được thấy mức SOS ở khung Xếp lịch meeting không. Khuyên: giữ như hiện nay, xếp lịch không cần mức SOS → màn không đổi.

Không câu nào chặn việc lên bản.

## Phép kiểm
- `prDot87`: 11 ca. Trên mã cũ 9 ca đỏ; 87-A7b xanh cả hai bên (giữ hành vi cũ); 87-A5 thêm sau, chưa chạy trên mã cũ (A5 được chứng minh bằng hai ca N367 đổi kết quả).
- Chạy rộng mọi tệp phép kiểm nhắc tới chỗ đã sửa: 221 tệp, chia lượt nhỏ, xanh hết. Lượt đầu đỏ hai ca N367 ở `prDot13` (chờ chữ "Ngay hôm nay" cũ), đã sửa câu chờ rồi chạy lại xanh. 80 tệp đầu chạy trước khi đổi một dòng chữ ở `viecGvcnMoi.ts`; `npm run check` đầy đủ sẽ phủ lại.
- `npm run typecheck`: sạch. Máy kiểm giao diện (`kiem.mjs --tu 1280 --bo 63,19`) so trước và sau: không có báo động mới; còn 45 "phải sửa" có từ trước, phần lớn ở `index.css`.

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| H1 (việc hết còn bị báo?) | Case đã đóng thì tin chưa đọc gỡ; HV khác trong tin gộp giữ | 87-A7a, 87-A7c |
| E5, G3 (Hoàn tác trả đủ?) | Nhập lại điểm trượt: đúng Case cũ mở lại, tin cũ về nguyên chữ; người đã đọc không bị báo lần nữa. Hoàn tác sửa điểm trả mọi bảng như trước | 87-A7a, 87-A7b, 83a |
| E1 (có Hoàn tác ngay?) | Khôi phục môn đã huỷ: có | 87-A6, cần bấm |
| D1 (một việc một panel?) | Không đổi đường mở; chỉ đổi tên lúc đọc | 87-A3 |
| I1 đến I3 (migrate) | Không có | không áp dụng |

## Bỏ lại
- **Mục C chưa bấm:** huỷ rồi ra lại quyết định y cũ (TVV) · huỷ khi Admin đã xong · Kết quả thi thật lưu y cũ · nút Bỏ chốt ở Cuối khoá. Phép kiểm máy của bốn lỗi này (`prDot85e`) xanh.
- **Để bấm thử cuối:** A6, A9a, B5 ở Chuyển lớp trước; rồi A1, A2, A4, A8.
- Phần vẽ trang phiếu cũ (N608): không gọn (hai tệp lớn, 30 tệp phép kiểm đọc nguồn), để sau.

## Người rà nên soi
- `signals.ts` `retireCaseForCorrectedScore` và nhánh Case mở lại ở `sos.ts`: nơi duy nhất đợt này xoá dữ liệu, chỉ tin chưa đọc.
- `docTuyenCha` đổi tên lúc đọc cho mọi loại tuyến.
- Tin cũ đã lưu chữ "của con" sẽ không có bản tiếng Anh.
