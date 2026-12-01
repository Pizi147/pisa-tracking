# YT-3 — Phối hợp SOS một mô hình (N91) · khớp / khác

PR YT-3 (session ra-y-thuc-3, PTA chọn phương án (1) 02/12: làm máy chủ + web + nhận "khung việc con SOS"). Mockup tham chiếu: `thiet-ke/v30/cong-viec.html` b4 (GVCN), a5 (xem chung), d9 (panel việc chính), d10 (panel việc con một HV).

## Khung → thành phần → kết quả

| Khung mockup | Thành phần | Kết quả |
|---|---|---|
| b4: MỘT dòng "SOS · HV" mỗi lần lên SOS | `mywork.ts` khối Phối hợp: `dongChaCongViec(…, true)` → dòng `sos_cha:{lượt}` | KHỚP — mỗi HV một dòng việc chính, cả khi GVCN còn việc con |
| b4: việc con của GVCN lồng ngay dưới | `con` = việc con `phoi_hop_viec:{id}` (`dongViecGiao`, cùng dòng việc đã giao) · web `DongA` lồng sẵn (không bung / gập), `dongTab` không làm phẳng `sos_cha:` | KHỚP |
| b4: bỏ dòng lô "n HV · GVCN meeting với HV" | bỏ vòng "PHOI-HOP-V2 một dòng mỗi lớp × việc" | KHỚP |
| b4: "MT2 W4 NOV · 1/4 việc con", nhãn S3 | ô chi tiết "MT2 · SOS"; số việc con ở `title` của dòng | KHÁC (giữ) — nhãn S3 cần tính mức SOS từ điểm từng lượt (thêm câu / lô điểm vào `/my-work` — trái luật compute 30/11); số "n/m việc con" cần đếm tổng việc con mọi bộ phận (thêm câu). [XM] để PTA quyết |
| d10: panel việc con MỘT HV, khung chung (Trạng thái · Phụ trách · Hạn · Theo dõi · Mô tả việc chính · Kết quả) | `PanelPhoiHop` chế độ một việc (`phoi_hop_viec:`) — khung chung `KhoiGiaoViec` + thẻ HV | KHỚP |
| d10: một nút trạng thái | bỏ nút "Xác nhận" ở thẻ HV khi panel một việc (`anHan`) — Hoàn thành ở nút trạng thái (cùng `confirmCoordination`) | KHỚP |
| d9: panel việc chính (Tuyến + Việc con) | sẵn có (`sos_cha:`) | KHỚP |
| hồ sơ HV › Việc cần làm (#29) | `viecHocVien.ts`: mỗi việc con một dòng, khoá `phoi_hop_viec:{id}`, nút "Mở" → panel việc con | KHỚP |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Xác nhận nhiều HV một lần ("Xác nhận n HV ▾" ở panel lô) | Có | **BỎ** — N91 bỏ lô (chủ SP 30/11; PTA 02/12 chốt mất thao tác này). Mỗi việc con Hoàn thành riêng ở panel việc con |
| Xác nhận một HV | Nút "Xác nhận" ở bảng lô | Nút trạng thái "Đang làm → Hoàn thành" ở panel việc con (cùng đường máy chủ) |
| Bỏ việc… một HV | Có (bảng lô) | Giữ (thẻ HV trong panel việc con) |
| Mở việc chính SOS · HV | Chỉ khi GVCN hết việc con | Luôn có (bấm tên dòng) |
| Phụ trách / Hạn / Theo dõi / Khẩn / Kết quả việc con | Chỉ việc đã giao | Mọi việc con (khung chung) |
| Việc con quá hạn của GVCN cũ (N83) | Dòng lô tách theo người | Việc con đứng riêng ở người cũ (không lồng) |
| Việc chính đã Hoàn thành tay mà còn việc con (N86) | — | Việc con đứng riêng |

## Còn lại / [XM]
- Panel việc con chưa có khối Tuyến (mockup d10): `TuyenTaiHs` sẵn có kèm khối "Việc chính" có nút Hoàn thành việc chính (lỗi #24 bảng lệch) — cần biến thể Tuyến không khối việc chính (khung chung). Thẻ HV trong panel việc con sát lề + cột "Cần làm" trống; đường dẫn "SOS ›" chưa có tên HV.
- Nhãn S3 + "n/m việc con" trên dòng việc chính (compute — PTA quyết).
- `PanelPhoiHop` chế độ lô (`phoi_hop_sos:{lớp}:{việc}`) + `BangPhoiHop` lô: không còn dòng nào mở tới ở Công việc / hồ sơ HV; giữ mã (TVV `phoi_hop_tvv` vẫn dùng panel lớp) — dọn ở PR sau nếu PTA muốn.
