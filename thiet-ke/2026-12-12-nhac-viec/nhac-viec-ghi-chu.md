# Nhắc việc + Thông báo — ghi chú mockup 12/12, sửa 13/12 (N209 · N211)

Nguồn: `docs/superpowers/specs/2026-12-11-thong-bao-nhac-viec-design.md` mục 4.1–4.3 (chủ SP duyệt 11/12, cách A). Mở `nhac-viec.html` (nền `../v23/v23.css`).

**Phạm vi:** chỉ thêm nút + hộp + pop-up + đổi chuông; **phần trang Công việc KHÔNG đổi** (nền mockup vẽ lại đúng web main 12/12 chỉ để đặt các thành phần mới — builder không sửa gì trên trang Công việc).

## Chốt trong mockup (builder PR-TB3 làm theo)

| Thứ | Chốt | Vì sao |
|---|---|---|
| Nút | tròn, chỉ biểu tượng + số (góc trên phải) ở MỌI cỡ: 1440 52 px cách mép 20 · 375 56 px cách mép 12, trên thanh điều hướng dưới; aria-label "Nhắc việc, 16 việc, 7 muộn" + tooltip "Nhắc việc" khi rê | chủ SP 12/12 |
| Số trên nút | số việc KHÁC NHAU trong 3 tab; nền đỏ khi có việc Muộn; 0 → không số | đặc tả 4.1 |
| Hộp | neo trên nút, rộng 440, mở ở tab đầu tiên có việc; 375 = tấm đáy ≤ 86 %, nút ẩn khi tấm mở | thang làm tại chỗ bậc 2 |
| Dòng | tên việc (đậm) · hạn dd/mm/yy bên phải / HV · lớp · chip kỹ năng · nhãn nhỏ Khẩn (nền SOS 3) hoặc Bị trả lại (nền SOS 2); không câu lý do (ở panel); tên không là link | gọt chữ, trường tách rõ (chủ SP 12/12) |
| Gom HV | "3 HV: Thiên, Hà Linh, Minh"; > 3 → "+n" | đủ tên trong panel |
| Bấm dòng | panel Công việc (58 %) mở bên phải, hộp ở trái vẫn mở, dòng đang làm có vạch; lưu xong dòng "✓ Đã xong" rồi rời hộp | làm liền nhiều việc, không đổi trang |
| Pop-up | trên nút 12 px, rộng 380 (375: hai mép 12), 6 s + vạch đếm, rê / focus giữ, ✕ tắt (tin vẫn chưa đọc), không âm thanh; ≥ 2 tin cùng lượt → một ô "n tin mới" | đặc tả 4.2; mục 7 để builder chọn 5–8 s → 6 s |
| Chuông | bỏ khối Việc cần làm; tin nhóm theo ngày; 3 hàng trường: nhãn loại · ai · giờ HH:mm / việc + chip / HV · lớp · hạn dd/mm/yy (không câu văn); ✓ từng tin, Đã xem hết + Hoàn tác giữ; hộp gọn 6 tin | đặc tả 4.2, chủ SP 12/12 |
| Số chuông | = tin chưa đọc = "(n)" trên tab; kiểu badge giữ như web | không đổi chỗ không cần |
| Xem tất cả | cùng hộp, rộng 480, cao hết màn, một cột, đầu nhóm ngày dính; lưới chấm 8 · thân 1fr · ✓ 32, giờ nowrap trong hàng loại | sửa N211 |
| Đệm đáy | vùng cuộn trang `padding-bottom` = mép nút + cao nút + 16 (1440: 20+52+16 · 375: 12+56+16 → 88 px, tính từ mép thanh điều hướng dưới). Khung ① 1440 và "Nút nghỉ" 375 vẽ ở vị trí cuộn tới cuối. Giữa chừng cuộn nút nổi vẫn đi qua dòng (như mọi nút nổi); pop-up che tạm ≤ 6 s, có ✕ | dòng cuối không bị nút che (PTA 12/12) |
| 375 + thanh dưới | nút + pop-up đứng trên thanh điều hướng dưới (và trên chân lưu ở trang có chân lưu); panel toàn màn → nút ẩn | không che thanh |

## Đã chốt (chủ SP 12/12)

- ~~XM-1~~ Số đỏ menu "Công việc" → **giữ** như web.
- ~~XM-2~~ Nút → **tròn, chỉ biểu tượng** ở mọi cỡ màn.
- Hạn dd/mm/yy; gọt chữ tối đa, trường tách rõ (hộp, chuông, pop-up); bỏ chú thích vàng thừa.

## Rà (impeccable critique, 12/12)

- **13/12 (sau sửa):** bộ dò 22 cảnh báo, đều thuộc chú thích mockup (màu giấy, phông Inter = chữ số) hoặc mẫu sẵn có của web Công việc (vạch chọn dòng `.chon`, viền trái nhóm) — không lỗi ở nút / hộp / pop-up / chuông. Soi ảnh 1440 + 375 cả màn: nền khớp ảnh web main 12/12; sửa khối bị co trong vùng cuộn 375, tiêu đề "Tất cả thông báo" một dòng, tóm tắt "5 tin mới" không dấu "·" đầu dòng.

- Intent skill: **không có trong môi trường** session này → bỏ bước Intent, ghi lại để PTA biết.
- Đánh giá thiết kế (agent riêng, xem ảnh): Nielsen **28/40**; không P0. Hai điểm thấp do luật đã chốt: trợ giúp (không ⓘ trong hộp — L15) và "xong nhanh ngay trong hộp" (bấm dòng = panel, không thêm nút — luật ít nút). Không sửa, chủ SP quyết nếu muốn.
- P1 đã xử lý / không phải lỗi: nút che dòng cuối → vùng cuộn có đệm đáy 88 px, khung ① và "Nút nghỉ" 375 vẽ ở cuối danh sách để thấy rõ · ba số 24 / 16 / 3 → ba khái niệm có nhãn riêng (trang "24 việc", hộp "16 việc", chuông = tin), XM-1 bỏ số thứ tư.
- P2 đã sửa trong vòng này: chân hộp bỏ chữ "Xếp theo hạn" thừa; "hạn + ngày" không tách dòng; pop-up khung trạng thái cắt đúng cỡ; 375 Xem tất cả bỏ số chưa đọc ở đầu (đã có ở chuông) để tiêu đề một dòng; chuông lỗi / đang tải không còn số chưa đọc.
- Bộ dò tự động: chỉ cảnh báo phần chú thích mockup (màu nền giấy, gạch ngang dài, font Inter = chữ số khoá) và vạch chọn dòng `.chon` (mẫu sẵn có ở Công việc) — không lỗi thành phần mới.

## Không vẽ (giữ như nay)

Gom "Vi phạm mới" cùng lớp trong chuông (⌄), Góc nhìn khác vai (chỉ tin mở được), gợi ý bật thông báo đẩy (vẽ lại đúng chỗ cũ).
