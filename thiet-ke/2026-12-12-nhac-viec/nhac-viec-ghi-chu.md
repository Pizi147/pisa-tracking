# Nhắc việc + Thông báo — ghi chú mockup 12/12 (N209 · N211)

Nguồn: `docs/superpowers/specs/2026-12-11-thong-bao-nhac-viec-design.md` mục 4.1–4.3 (chủ SP duyệt 11/12, cách A). Mở `nhac-viec.html` (nền `../v23/v23.css`).

## Chốt trong mockup (builder PR-TB3 làm theo)

| Thứ | Chốt | Vì sao |
|---|---|---|
| Nút | 1440: viên thuốc 48 px "Nhắc việc" + số, góc dưới trái 20 px · 375: tròn 56 px, cách mép 12, chữ chỉ ở tên đọc màn | GV chưa quen biểu tượng → có chữ ở máy tính; điện thoại tiết kiệm chỗ |
| Số trên nút | số việc KHÁC NHAU trong 3 tab; nền đỏ khi có việc Muộn; 0 → không số | đặc tả 4.1 |
| Hộp | neo trên nút, rộng 440, mở ở tab đầu tiên có việc; 375 = tấm đáy ≤ 86 %, nút ẩn khi tấm mở | thang làm tại chỗ bậc 2 |
| Dòng | hành động (đậm) + hạn phải / em · lớp · mã tuần + ≤ 1 chip kỹ năng / cờ "Khẩn" hoặc "Bị trả lại · ai: lý do"; tên không là link | một việc một dòng; cả dòng là nút |
| Gom HV | "3 HV: Thiên, Hà Linh, Minh"; > 3 → "+n" | đủ tên trong panel |
| Bấm dòng | panel Công việc (58 %) mở bên phải, hộp ở trái vẫn mở, dòng đang làm có vạch; lưu xong dòng "✓ Đã xong" rồi rời hộp | làm liền nhiều việc, không đổi trang |
| Pop-up | trên nút 12 px, rộng 380 (375: hai mép 12), 6 s + vạch đếm, rê / focus giữ, ✕ tắt (tin vẫn chưa đọc), không âm thanh; ≥ 2 tin cùng lượt → một ô "n tin mới" | đặc tả 4.2; mục 7 để builder chọn 5–8 s → 6 s |
| Chuông | bỏ khối Việc cần làm; tin nhóm theo ngày; loại (biểu tượng + chữ) · giờ / câu đủ ý không cắt; ✓ từng tin, Đã xem hết + Hoàn tác giữ; hộp gọn 6 tin | đặc tả 4.2 |
| Số chuông | = tin chưa đọc = "(n)" trên tab; nền trắng (đỏ dành cho việc muộn) | một số một nghĩa |
| Xem tất cả | cùng hộp, rộng 480, cao hết màn, một cột, đầu nhóm ngày dính; lưới chấm 8 · thân 1fr · ✓ 32, giờ nowrap trong hàng loại | sửa N211 |
| Đệm đáy | vùng cuộn trang `padding-bottom` = mép nút + cao nút + 16 (1440: 20+48+16 · 375: 12+56+16 → 88 px); trang có thanh dưới tính từ mép thanh. Khung ① 1440 và "Nút nghỉ" 375 vẽ ở vị trí cuộn tới cuối. Giữa chừng cuộn nút nổi vẫn đi qua dòng (như mọi nút nổi); pop-up che tạm ≤ 6 s, có ✕ | dòng cuối không bị nút che (PTA 12/12) |
| 375 + thanh dưới | trang có chân lưu cố định → nút + pop-up đứng trên thanh; panel toàn màn → nút ẩn | không che chân lưu |

## [XM] chờ PTA / chủ SP

- **XM-1** Số đỏ trên menu "Công việc" (badge cũ = quá hạn + hôm nay) — đề xuất **bỏ**, màn chỉ còn một số việc (nút Nhắc việc). Giữ thì hai số khác nghĩa nằm cùng màn (16 vs 13) — trái "số khớp nhau" đặc tả mục 2.

- **XM-2** Đặc tả 4.1 ghi "nút tròn"; mockup 1440 vẽ viên thuốc có chữ "Nhắc việc" + số (375 vẫn tròn 56 px). Lý do: chức năng mới, GV chưa quen biểu tượng; chữ chỉ thêm ~90 px ở góc trống. Muốn tròn ở cả 1440 → bỏ chữ, giữ tên đọc màn.

## Rà (impeccable critique, 12/12)

- Intent skill: **không có trong môi trường** session này → bỏ bước Intent, ghi lại để PTA biết.
- Đánh giá thiết kế (agent riêng, xem ảnh): Nielsen **28/40**; không P0. Hai điểm thấp do luật đã chốt: trợ giúp (không ⓘ trong hộp — L15) và "xong nhanh ngay trong hộp" (bấm dòng = panel, không thêm nút — luật ít nút). Không sửa, chủ SP quyết nếu muốn.
- P1 đã xử lý / không phải lỗi: nút che dòng cuối → vùng cuộn có đệm đáy 88 px, khung ① và "Nút nghỉ" 375 vẽ ở cuối danh sách để thấy rõ · ba số 24 / 16 / 3 → ba khái niệm có nhãn riêng (trang "24 việc", hộp "16 việc", chuông = tin), XM-1 bỏ số thứ tư.
- P2 đã sửa trong vòng này: chân hộp bỏ chữ "Xếp theo hạn" thừa; "hạn + ngày" không tách dòng; pop-up khung trạng thái cắt đúng cỡ; 375 Xem tất cả bỏ số chưa đọc ở đầu (đã có ở chuông) để tiêu đề một dòng; chuông lỗi / đang tải không còn số chưa đọc.
- Bộ dò tự động: chỉ cảnh báo phần chú thích mockup (màu nền giấy, gạch ngang dài, font Inter = chữ số khoá) và vạch chọn dòng `.chon` (mẫu sẵn có ở Công việc) — không lỗi thành phần mới.

## Không vẽ (giữ như nay)

Gom "Vi phạm mới" cùng lớp trong chuông (⌄), Góc nhìn khác vai (chỉ tin mở được), gợi ý bật thông báo đẩy (vẽ lại đúng chỗ cũ).
