# PR-D (gói T3: L20 · L16 · L11 · L14) · Công việc — khớp / khác

Luật nguồn: `docs/chuyen-giao-lms/luat-cong-viec.md`. Không có khung mockup (đổi nhỏ theo mẫu sẵn có, plan.md 1.3b) → ảnh chỉ phía web, tối, 1440 · 1280 · 375.
KHÔNG commit ảnh (luật 08/12), gửi PTA theo thư mục: `d-l11-dong-con`, `d-l16-viec-con`, `d-l20-vua-xong` (`-1440/-1280/-375.png`; L20 có 1440, 375).

## Bảng truy vết luật → thành phần → ảnh

| Luật | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| L20 dòng vừa xong ở lại cuối mục, nền xanh nhạt, không gạch, không bị giấu sau "Xem thêm" | `oLai` (HoTroHocVienTab), `.cvA-o-lai`; `DanhSachViec` tách `items` / `oLaiCuoi`, "Xem thêm" chỉ đếm việc chưa xong | d-l20-vua-xong | KHỚP luật |
| L16 việc con mở → "‹ Quay lại việc chính" (không theo lịch sử) | `duongCha` của `KhungPanel`; 375 nút một dòng riêng, tiêu đề không vỡ chữ | d-l16-viec-con | KHỚP luật |
| L11 dòng việc con nền 85 % + thụt | `.cvA-con` 16 px (375: 32 px) | d-l11-dong-con | KHỚP luật |
| L14 tuyến không lặp tên tuyến ở cột giữa; bỏ chi tiết "xong khi có Kết quả meeting" | `KhoiTuyen`, máy chủ `chiTiet` | d-l16-viec-con | KHỚP luật |
| Bổ sung hồ sơ: lưu HV cuối không đóng panel | panel giữ mở | — | GIỮ (chưa chụp) |

Tỉ lệ khớp luật: 4/4 khung đã chụp.

## Thao tác TRƯỚC → SAU PR

| Thao tác | Trước | Sau |
|---|---|---|
| Bật Hoàn thành một việc | dòng biến mất / dải "Đã lưu" | dòng ở lại cuối mục (nền xanh) tới khi đổi lọc; Hoàn tác giữ nguyên |
| Từ việc con về việc chính | "‹ việc trước" theo lịch sử | "‹ Quay lại việc chính" luôn về đúng việc chính |
| Đọc việc con trong danh sách | cùng nền dòng chính | nền nhạt + thụt |
| Mọi thao tác khác (panel, + Việc con, Việc tiếp, Hoàn tác, lọc, tìm) | có | GIỮ |

Không mất thao tác nào.

## Khác / [XM]
- [XM] Hồ sơ HV / lớp vẫn "‹ việc trước" theo lịch sử (không có danh sách để chọn việc khác).
- [XM] XM-10 Lưu trữ › Công việc ("Việc cũ hơn 30 ngày ở Lưu trữ ›", "Tìm trong Lưu trữ") chưa giao lại cho ai — không trong PR này.

## Tốc độ + compute
- Không thêm request: dòng ở lại dùng dữ liệu đã nạp; Quay lại việc chính dùng khoá việc chính sẵn trong dòng (0 request thêm). Máy chủ chỉ bớt một chuỗi chi tiết.
