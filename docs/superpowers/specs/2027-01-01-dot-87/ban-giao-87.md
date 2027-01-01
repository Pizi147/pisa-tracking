# Bàn giao Đợt 87 · việc nhỏ còn lại sau bấm thử Đợt 85 (N611), 02/01/2027

Nhánh `claude/dot-87`, chưa đẩy lên kho, chưa có PR, chưa gộp `origin/main` (Đợt 86 ghép sau). **Không migrate, không đổi cấu trúc dữ liệu, không đổi quyền.** Chưa chạy `npm run check` đầy đủ. Đã bấm thử trên bản chép, ngày 25/12/26 (mục "Đã bấm").

## A · Chữ và hiển thị
"Máy" = có phép kiểm đỏ trên mã cũ, xanh trên mã mới. "Màn" = đã mở trình duyệt xem sau khi sửa.

| Mục | Kết quả | Sửa gì, tệp | Phép kiểm | Màn |
|---|---|---|---|---|
| A1 | Đã sửa | Chỉ hẹn được thì ghi "Đã hẹn kết thúc lớp …, tự vào Lưu trữ khi n HV chuyển đi" · `XoaKetThucLopPanel.tsx` | 87-A1 | đạt |
| A2 | Đã sửa | "✓ Đã bàn giao" chỉ khi có ít nhất một phiếu · `DaiChuyenLop.tsx` | 87-A2 | chưa: cả tám lớp đang có dải Sắp chuyển đều còn phiếu chờ |
| A3 | Đã sửa | Luật đang dùng: người là CVXL, bộ phận là BPXL (N584, N592). Việc cũ đã lưu "BPXL nhận thông tin" đọc ra "CVXL …" ở khung việc, Tuyến, Đang theo dõi; dữ liệu giữ nguyên · `tuyen.ts`, `tuyenChinh.ts`, `mgmttasks.ts`, `giaoViec.ts` | 87-A3 | trước khi sửa thôi |
| A4 | Đã sửa | Đã hẹn Học tiếp sang lớp khác thì ghi lớp đến · `KhungThiThat.tsx` | 87-A4 | đạt |
| A5 | Đã sửa | Tin của CVXL, GVCN, GV lớp cũ ghi ngày dd/mm/yy thay "Ngay hôm nay"; Admin vốn đã ghi mã tuần. Tin đã gửi trước đây giữ chữ cũ · `lienPhongBan.ts`, `viecGvcnMoi.ts` | 87-A5, 67b-1, 67b-4, N367 (prDot13) | không cần |
| A6 | Đã sửa | Khôi phục môn đã huỷ có Hoàn tác, trả lại lý do cũ · `PhieuMt.tsx` | 87-A6 (chỉ đọc mã nguồn) | đạt |
| A7 | Đã sửa | Điểm đổi làm Case hết hiệu lực: gỡ tin CHƯA đọc của Case đó; tin đã đọc giữ. Case mở lại: tin đã gỡ thì báo lại, còn tin cũ thì không · `signals.ts`, `sos.ts`, `sosAuto.ts` | 87-A7a, A7b, A7c | không cần |
| A8 | Đã sửa | Bỏ chữ "Tuyến" lặp ở Bàn giao và thẻ duyệt · khung cấp bậc mang tên nút đã bấm (Khai / Sửa cấp bậc), mở từ việc thì giữ tên việc · "của con" thành "của HV" trong câu báo PH | 87-A8, 16b, 51, 55c, N174, N187, N278z | đạt phần khung cấp bậc; chữ "Tuyến" và câu báo PH chỉ có phép kiểm |
| A9a | Đã sửa | Chấm Speaking: "Lớp tiếp" đặt con trỏ vào ô trống đầu · `PanelChamSpeaking.tsx`, `LuoiChamLop.tsx` | 87-A9 (chỉ đọc mã nguồn) | đạt |
| A9b | Chủ SP chốt giữ (N613) | Nhãn S ở Xếp lịch meeting SOS: CVXL không thấy mức SOS, như hiện nay | không sửa | không cần |
| A10 | Đã sửa | Trang Test: hàng L R W S đứng yên dưới hàng "Lớp · Đợt · Hạn chấm" · `index.css` | đo trên trình duyệt | lớp thường 1440 và 1280, Fast Track 1440: đạt. **Fast Track 1280: vẫn chưa đứng yên** (bảng này chỉ dính từ 1440) |

Ảnh A10: `C:/Users/Admin/AppData/Local/Temp/claude/s/616219689794/scratchpad/d87/anh/a10-thuong.png`, `a10-thuong-1280.png`, `a10-ft.png`, `a10-ft-1280.png` (có tên HV thật, không commit).

## B · Có phải lỗi không
| Mục | Kết quả |
|---|---|
| B1 | Không phải lỗi. TVV và GVCN mở cùng hồ sơ thấy như nhau; hồ sơ lớp thường không có ô SOS ở đầu với mọi vai, mức SOS nằm ở bảng Điểm từng kỹ năng |
| B2 | Đã sửa (N613): Final mới chấm một phần thì ô "Đạt Progress Test" vẫn đếm theo Progress Test, đủ điểm Final mới đổi. Tính một chỗ ở `standing.ts` (`progressTruoc`), ô đọc ở `DauTrangLop.tsx`. Cột Kết quả của bảng vẫn nói Final như cũ. Phép kiểm 87-B2a, 87-B2b |
| B3 | Không phải lỗi: đúng luật T1, tuần thi muộn nhất cách từ hai tuần thì cả lượt thành nhập bù. Hệ quả: Writing cùng lượt hết "quá hạn" |
| B4 | Đã sửa (N613): Chuyển lớp "Ngay hôm nay", TVV của HV có một tin để biết, không sinh việc, khuôn `cl-ngay:` · `lienPhongBan.ts`, `viecGvcnMoi.ts`. Nhiều HV cùng lớp đến: một tin gộp. Người tự bấm không nhận. TVV đã có tin khác của cùng quyết định (Lộ trình mới, Học tiếp, việc Báo lại PH) thì không có tin thứ hai. Hoàn tác thì gỡ tin chưa đọc. Phép kiểm 87-B4a, 87-B4b (ở `prDot67b`) |
| B5 | Đã sửa: mới chọn lớp, tuần, ô tích thì hỏi "Bỏ thay đổi?"; đã gõ chữ thì vẫn "Bỏ chữ đang gõ?" · `ChuyenLopPanel.tsx`, `PanelBuocTiep.tsx`, `PanelSauThi.tsx`, `PanelLoTrinhMoi.tsx`. Phép kiểm 87-B5 thử hàm của Bước tiếp; Chuyển lớp đã bấm. Bấm thử ra thêm một lỗi cũ, sửa luôn: khung Tổng kết đóng rồi mở lại thì lựa chọn còn mà chữ Ghi chú mất · `KhungThiThat.tsx`, phép kiểm 87-B5b |
| B6 | Đã sửa (N613): đủ 70 % mà trượt một môn thì không còn ✗ cạnh số %, chip "3/4 môn đạt" giữ; dưới 70 % như cũ · `LuotThuongPage.tsx`. Phép kiểm 87-B6 |

## Đã bấm (máy chủ thử, bản chép sạch, 1440)
| Chỗ | Kết quả |
|---|---|
| A6 | Khôi phục môn đã huỷ rồi Hoàn tác: về "Đã xoá", lý do cũ còn |
| A9a | GV có bài ở nhiều lớp: bấm "Lớp tiếp" ba lần, con trỏ luôn vào ô trống đầu |
| B5 · một HV | Chỉ chọn lớp: "Bỏ thay đổi?"; gõ Lý do: "Bỏ chữ đang gõ?", chữ còn; xoá chữ đi: lại "Bỏ thay đổi?" |
| B5 · nhiều HV | Như trên |
| C · huỷ rồi ra lại y cũ | TVV chưa báo PH: việc dừng, ra lại thì có việc mới. TVV đã báo PH: huỷ sinh "Báo lại", ra lại y cũ thì "Báo lại" tự bỏ, không việc mới, không tin thừa |
| C · huỷ khi Admin đã xong | Việc Admin vẫn Hoàn thành, mô tả ghi "Quyết định: Đã huỷ"; Admin có một tin Dừng hẳn |
| C · Kết quả thi thật lưu y cũ | Không thêm dòng lịch sử, không tin |
| C · Bỏ chốt ở Cuối khoá | Có hộp lý do, bỏ được, Hoàn tác trả lại |
| B2 | Lớp 4/4, nhập một môn Final cho một HV: vẫn 4/4, danh sách ghi điểm Progress (điểm nhập qua máy chủ, không gõ trên ô) |
| B4 | Một HV: TVV một tin, hiện đúng trên chuông. Hai HV khác TVV: mỗi TVV một tin. Hoàn tác: tin gỡ hết |
| Ghi chú ở Tổng kết | Gõ, đóng, mở lại: chữ còn |
| B6 | 74 %, 3/4 môn: số xanh không ✗, chip còn |
| A1 | "Đã hẹn kết thúc lớp …, tự vào Lưu trữ khi 4 HV chuyển đi", Hoàn tác được |
| A4 | "Học tiếp Fast Track LT1 · Bắt đầu W5 DEC · UB FT 20" |
| A8 | Nút và khung cùng tên "Sửa cấp bậc" |

**Chưa bấm:** ô Target ở Chuyển lớp (không tìm được HV để ô này hiện); A2; phần "Tuyến" và "của HV" của A8.

**Để ý, chưa đổi:** hộp "Sau khi lưu" lúc Chuyển lớp ngay ghi "Chỉ báo tin: CVXL …", không kể TVV (và Admin vốn cũng không kể).

## Phép kiểm
- Ba mục N613 và 87-B5b: đỏ trên mã trước khi sửa, xanh sau khi sửa. Chạy rộng trên mã cuối: 163 tệp nhắc tới chỗ vừa sửa, cộng `prDot20c`, `prDot67b`, `prDot87` (16 ca), xanh hết. Trần đường `/hoc-vien-lop` từng vượt (15 lượt, trần 13) vì B2 đọc thêm Progress; đã cho chỉ bảng HV của lớp đọc thêm, nay dưới trần. Máy kiểm giao diện ba tệp web vừa sửa: số báo bằng bản trước.
- Lượt trước N613: `prDot87` 11 ca. Trên mã cũ 9 ca đỏ; 87-A7b xanh cả hai bên (giữ hành vi cũ); 87-A5 thêm sau, chưa chạy trên mã cũ (A5 được chứng minh bằng hai ca N367 đổi kết quả).
- Chạy rộng mọi tệp phép kiểm nhắc tới chỗ đã sửa: 221 tệp, chia lượt nhỏ, xanh hết. Lượt đầu đỏ hai ca N367 ở `prDot13` (chờ chữ "Ngay hôm nay" cũ), đã sửa câu chờ rồi chạy lại xanh. 80 tệp đầu chạy trước khi đổi một dòng chữ ở `viecGvcnMoi.ts`; `npm run check` đầy đủ sẽ phủ lại.
- `npm run typecheck`: sạch. Máy kiểm giao diện (`kiem.mjs --tu 1280 --bo 63,19`) so trước và sau: không có báo động mới; còn 45 "phải sửa" có từ trước, phần lớn ở `index.css`.

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| H1 (việc hết còn bị báo?) | Case đã đóng thì tin chưa đọc gỡ; HV khác trong tin gộp giữ | 87-A7a, 87-A7c |
| E5, G3 (Hoàn tác trả đủ?) | Nhập lại điểm trượt: đúng Case cũ mở lại, tin cũ về nguyên chữ; người đã đọc không bị báo lần nữa. Hoàn tác sửa điểm trả mọi bảng như trước | 87-A7a, 87-A7b, 83a |
| E1 (có Hoàn tác ngay?) | Khôi phục môn đã huỷ: có | 87-A6, đã bấm |
| (chưa có mã) Ai cần biết mà chưa có tin, có ai bị hai tin? | TVV có một tin khi chuyển lớp ngay; đã có tin khác của cùng quyết định thì thôi | 87-B4a, 87-B4b |
| D1 (một việc một panel?) | Không đổi đường mở; chỉ đổi tên lúc đọc | 87-A3 |
| I1 đến I3 (migrate) | Không có | không áp dụng |

## Bỏ lại
- Phần vẽ trang phiếu cũ (N608): không gọn (hai tệp lớn, 30 tệp phép kiểm đọc nguồn), để sau.

## Người rà nên soi
- `signals.ts` `retireCaseForCorrectedScore` và nhánh Case mở lại ở `sos.ts`: nơi duy nhất đợt này xoá dữ liệu, chỉ tin chưa đọc.
- `docTuyenCha` đổi tên lúc đọc cho mọi loại tuyến.
- Tin cũ đã lưu chữ "của con" sẽ không có bản tiếng Anh.
