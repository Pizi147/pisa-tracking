# Panel Xử lý · khối "Tệp đính kèm" (mockup v31 a3c / a14b; N116 ③, máy chủ #2451)

Ảnh cặp (không commit): scratchpad `db1v31/` — `cap-a3c-1440.png`, `cap-a14b-375.png`.

| Khung | Thành phần | Làm |
|---|---|---|
| Nhãn "Tệp đính kèm ⓘ" (thay "Bằng chứng") | `Truong luat` | SỬA |
| "Từ vi phạm · n": tệp các vi phạm đang tick tự gộp, chip tên (mở tệp) + ✕ bỏ; đã bỏ → mờ, gạch, ↺ lấy lại | `TepTuViPham` (mới, `XacNhanXuLyPanel.tsx`) — `GET /students/:id/y-thuc/tep-vi-pham?ids=` | MỚI |
| "Thêm" + tệp riêng (tải sau khi lưu) | `TepCho` sẵn có | GIỮ |
| Lưu: `tepBo` = id tệp đã bỏ | `POST /students/:id/y-thuc/xu-ly` | SỬA |

## Thao tác TRƯỚC → SAU
| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | "Bằng chứng": + Tệp · + Liên kết | "Tệp đính kèm": Từ vi phạm (tự gộp, bỏ / lấy lại) + Thêm (+ Tệp · + Liên kết) | Không |
| 2 | Đề xuất Head duyệt (ngoài thang): bằng chứng bắt buộc | Giữ (khối "Thêm"; lô / đề xuất chưa nhận `tepBo` — máy chủ gộp đủ) | Không |

## Tốc độ + compute
+1 request nhẹ khi panel mở / đổi tick (danh sách tệp các vi phạm đang tick). Không thêm câu ở đường lưu ngoài phần máy chủ #2451.

## Bấm thử (dev, GVCN Hà · HV 4)
Bỏ một tệp (✕) → Lưu xử lý → `GET /y-thuc/xu-ly/:id?kemTep=1`: `tepBo: [5]`, tệp đó `bo: true`, tệp còn lại giữ.

## Kèm: XM-5 (PTA chốt)
Hồ sơ HV · khối Phối hợp SOS: BỎ link "Học thuật ›" (mockup không có — tab Học thuật ngay trên). Bỏ luôn prop `onGoAcademic` không còn dùng ở `StudentYThucSection` / `PhoiHopHocVien`.
