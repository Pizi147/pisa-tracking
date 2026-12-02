# SOS-DS-TRAI — danh sách Công việc (SOS) + panel việc con SOS (chủ SP 03/12)

Lỗi chủ SP báo (bản chính, Admin): "Màn bên trái rất xấu? không hiểu để làm cái gì?" · khối HV trong panel việc con SOS "vô cùng xấu, lệch hết rồi".

## Intent — ai xem, cần quyết gì, mỗi dòng nói gì
- GVCN / TVV (người làm): "HV nào, việc gì của tôi, hạn bao giờ" → dòng việc chính = HV + mức SOS + lượt / tuần + tiến độ; ngay dưới là việc con của mình (một dòng: tên việc + hạn).
- Head / QT / GĐCN (đôn đốc): thêm Phụ trách. Cần nhìn nhanh: HV nào đang SOS, ai đang giữ, xong mấy bước.
- Tiến độ dùng MỘT tên với panel (Tuyến "Xong 0/2"): dòng ghi "Xong 0/2" thay "· 0/2 việc con" (chủ SP: khó hiểu).

## Bảng truy vết khung → thành phần → ảnh
| Khung mockup v30 | Thành phần web | Ảnh | KHỚP / KHÁC |
|---|---|---|---|
| b4 (1440, danh sách rộng) | `DongA` / `DongCon` (DanhSachViec.tsx) | cap-b4-1440.png | KHỚP; chữ "Xong 1/4" thay "1/4 việc con" (KHÁC có lý do: chủ SP chê khó hiểu, cùng chữ panel) |
| d10 (panel mở, danh sách hai tầng) — dòng việc con | `.cvA-con .cvA-v.cvA-1t` (index.css) | cap-d10-1440.png · sau-gvcn-panel-1280.png · sau-gvcn-375.png | KHỚP: MỘT dòng "– tên việc ｜ hạn", thụt dưới tên HV (trước: hàng cao, ô chi tiết trống chiếm một tầng — truoc-panel-1440.png) |
| v30.css cuối `.lg5 .v.co-pt` (có Phụ trách) | `.cvA-v:has(.cvA-pt)` | sau-qt-panel-1440.png · sau-vai-gdcn.png | KHỚP: HAI tầng "Lớp · HV ｜ Phụ trách / chi tiết ｜ hạn" (trước: ba tầng) |
| d10 — panel việc con | PanelPhoiHop (`phoi_hop_viec:`) | cap-d10-1440.png · sau-gvcn-panel-1440 / 375 · sau-qt-panel-1440 | KHỚP (PTA chốt [XM] + N97): BỎ khối HV (tên · SOS · Trượt đã ở Mô tả việc chính); "Mô tả việc con" điền sẵn phần việc của vai (bấm là sửa); "Bỏ việc…" vào ⋯ đầu panel |
| — | "Kết quả họp · họp 26/11" | — | Sửa: bỏ chữ "họp" lặp → "Kết quả họp · 26/11" |
| d10 hai tầng không Phụ trách: hạn ở tầng một | `.cvA-v` 'lop ai ai' / 'ct ct hn' | — | KHÁC, GIỮ: luật N126 ⑪ (mockup 375 `.lg5 .v`) đặt hạn tầng hai; đổi chung mọi dòng ngoài phạm vi PR |

## Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau |
|---|---|---|
| Bấm dòng việc chính SOS | mở panel việc chính | như cũ |
| Bấm dòng việc con | mở panel việc con | như cũ |
| Bỏ việc… (panel việc con) | nút trong khối HV | ⋯ đầu panel › Bỏ việc… → hộp lý do tại chỗ (sau-bo-viec-1440.png), Hoàn tác như cũ |
| Đưa lại Cần xử lý (việc con đã xong) | ⋯ trong khối HV | ⋯ đầu panel › Đưa lại Cần xử lý |
| Xác nhận / Sửa việc con | Hoàn thành ở nút trạng thái đầu panel (N113) | như cũ |
| Hoàn thành / Phụ trách / Hạn / Khẩn | đầu panel | như cũ |
Không mất thao tác nào.

## [XM] / để sau
- [XM] khối HV → PTA chốt bỏ (mockup d10 + N97), đã làm.
- [XM] Admin "Tất cả": việc chính "Xong 0/2" nhưng chỉ lồng một việc con (GVCN); việc TVV nằm ở nhóm khác — có nên lồng cả hai? — hỏi PTA.

## Bấm thử theo vai (Playwright tự viết, dữ liệu demo, 1440 tối)
GVCN (7) · TVV (28) · Head (2) · QT (1) · Admin VP (26) · GĐCN (34): mở Công việc › (Tất cả) › Ý thức & phối hợp › bấm việc con / việc chính — không lỗi console. Phông Be Vietnam Pro: `document.fonts.check` = true.

## impeccable critique + audit (tóm tắt)
- Critique: dòng việc con hết hàng trống, cấp con đọc được nhờ thụt + "–" + nền nhạt (không chỉ màu); tiến độ cùng chữ với panel ("Xong n/m"); dòng có Phụ trách thấp đi ~⅓ (ba → hai tầng), danh sách dài đọc nhanh hơn. Không P0/P1.
- P2: Admin / Head: dòng việc con lặp tên Phụ trách khi trùng việc chính — giữ (việc con có thể khác người).
- Audit: không thêm điều khiển mới; ô chi tiết trống `aria-hidden`; vùng bấm tên giữ `::after` mở rộng (≥ 44 px ở 375); không đổi màu / phông / token.
