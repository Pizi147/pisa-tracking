# Đợt 24: lỗi gom trong đêm 24/12

Theo lời uỷ quyền N398: "Khi đã xong hết thì tổng hợp lại lỗi đã tìm ra trong quá trình làm gộp vào một đợt cuối, viết plan và tiếp tục làm."

Trạng thái: ĐANG GOM. PTA ghi thêm ở đây mỗi khi một phiên báo; khi Đợt 18, 23, 20 vào main thì viết thành việc và giao.

## Làm được luôn (đã có luật)

| # | Lỗi | Nguồn | Chỗ sửa |
|---|---|---|---|
| 1 | Việc có giờ hạn 14:00, làm lúc 16:00 cùng ngày, danh sách đỏ nhưng Phân tích và sổ nghĩa vụ vẫn tính "đúng hạn" | N394, bàn giao [XM] 1 | `demNghiaVu.ts`, `vanHanh.ts`, `dongQuaHan30.ts`, `tongQuanV5.ts`: dùng `dungHan` có giờ (N326) |
| 2 | Quyền xem thêm 7 ngày sau khi rời lớp tính theo giờ UTC, lệch tới 7 giờ | N394, [XM] 4 | `yThuc/access.ts` |
| 3 | Phép kiểm "Gmail treo" đo bằng đồng hồ thật (đòi dưới 2 giây), máy bận thì báo đỏ nhầm (4,9 giây lúc 01:57) | N394, lượt check ba | `prDot15.tests.ts:115-118`: vẫn phải chứng minh hết giờ `hanMs` là trả 502, nhưng không phụ thuộc máy nhanh hay chậm |

## Giữ như nay (không làm)

- Khoá và quyền theo hạn vẫn theo ngày, không theo giờ (N394, [XM] 2).
- Mở lại việc đã quá giờ trong ngày thì quá hạn ngay (N394, [XM] 3).

## Hỏi chủ SP buổi sáng

- Ô hạn ở hồ sơ HV, tab Ý thức, Trao đổi với PH đỏ theo giờ nhưng chỉ ghi ngày (N394, [XM] 5). Khuyến nghị: ghi thêm giờ khi hạn có giờ, như ở Công việc.
