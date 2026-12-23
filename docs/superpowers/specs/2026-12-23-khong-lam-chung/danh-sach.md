# Chỗ làm chung nhiều HV trong Công việc (N374)

Rà bằng đọc code main `cad9cf450`, 23/12. Chưa mở web bấm từng chỗ. Chờ chủ SP chọn chỗ giữ; mặc định bỏ nhóm A.

## A. Đang làm chung

| # | Việc | Thao tác làm chung | Tệp (`web/src/modules/`) | Đề xuất |
|---|---|---|---|---|
| 1 | Case · Phương án (Chọn PA, Xác nhận PA) | "Chọn cả · n HV", "Xác nhận cả · n HV": một nội dung, một nút | `congViec/CaseLo.tsx`, `XacNhanPaLo.tsx` | Bỏ |
| 2 | Trao đổi với PH, nhiều HV cùng lớp | Ô Kết quả chung, tick HV, "Hoàn thành n HV"; đổi Phụ trách, Hạn, Theo dõi một lần cho mọi HV | `congViec/PanelBaoPhNhieu.tsx`, `KhoiEmBaoPh.tsx` | Bỏ |
| 3 | Xử lý vi phạm, nhiều HV cùng lớp | Ngày, Người, Mô tả chung cho các HV đã tick | `yThuc/LoYThucPanel.tsx` | Bỏ |
| 4 | Phối hợp SOS | "Xác nhận n HV": một ngày, một nội dung | `yThuc/BangPhoiHop.tsx` (`LoXacNhan`) | Bỏ |
| 5 | Cấp bậc vi phạm HV cũ | "Áp bậc cho n HV", một nút Lưu cả bảng | `yThuc/KhaiBacLoPanel.tsx` | Bỏ |
| 6 | Bàn giao khi chuyển lớp | "Dùng cho n HV chưa ghi": chép một nhận xét sang HV khác | `classes/BanGiaoPanel.tsx` | Bỏ |
| 7 | Xét kỳ vọng sau khi lên FT | Kết luận riêng từng HV, một nút "Lưu · n HV" | `congViec/PanelXetKyVong.tsx` | Bỏ |
| 8 | Chờ duyệt | Tick nhiều yêu cầu: "Duyệt n", "Từ chối n" (chỉ Đề xuất PA và Dời lịch Test lần 2) | `duyet/HopChoDuyet.tsx` | Bỏ |

## B. Chung một dòng, đã làm riêng từng HV: giữ

Mô tả Case, Ghi nhận xét S, Nhận Case, Thêm PA, Kết quả PA, Mini Test, Bổ sung hồ sơ, Xác nhận bàn giao.

## C. Một việc của cả lớp: giữ

Nhập điểm, Chấm Speaking, viết Báo cáo PH (gồm Đặt nhanh), chốt lộ trình lên FT ở Cuối khoá, BPXL nhận thông tin chuyển lớp, nhận xét lớp khi đổi GV.

## D. Nút "+ Task" chọn nhiều HV lúc tạo: giữ

Ghi vi phạm, Báo tình hình học tập (tối đa 8 HV). Đây là lúc tạo, mỗi HV ra bản ghi riêng.

## Câu cần chốt

1. Số nào ở A vẫn làm chung?
2. Việc ngoài Case có nhiều HV (2, 3, 4, 5, 7): một dòng, mở ra có danh sách HV ở cạnh như Case (PTA đề xuất, danh sách Công việc không dài ra); hay mỗi HV một dòng.
