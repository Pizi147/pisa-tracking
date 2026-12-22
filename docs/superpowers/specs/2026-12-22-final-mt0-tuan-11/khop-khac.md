# Khớp · khác — Final + MT0

Khung: `thiet-ke/v55/ke-hoach-test-mt0.html` (chủ SP duyệt). Ảnh cặp không commit (K14).

## Kế hoạch Test: thao tác trước → sau
| Thao tác | Trước | Sau |
|---|---|---|
| Xem MT0, lớp FT | ô nhỏ chen trong cột MT1, chỉ xem | cột MT0 riêng, đứng trước MT1; chỉ hiện khi lớp có HV có MT0 |
| Xem MT0, lớp BE / ELE / FOU | ô nhỏ chen trong cột Final | cột MT0 riêng, đứng sau Final; đầu cột có tuần đề xuất |
| Bấm ô MT0 | mở trang hồ sơ MT0 | hộp tại chỗ như ô MT: dời, báo vắng, từng kỹ năng, ghi chú; hộp có đường sang hồ sơ |
| Xếp MT0 một HV | không có | ô trống "+ MT0"; lớp FT chưa có cột thì ở nút "+ MT" cuối dòng |
| Xếp MT0 nhiều HV | không có | "Xếp nhiều MT" có thêm MT0 |
| Xoá, khôi phục MT0 | không có | như MT: Xoá, "đã huỷ" bấm mở Khôi phục, Hoàn tác |
| Hồ sơ MT0 | dời, nhập điểm | thêm Xoá, dải "Đã xoá", ghi chú lịch |
| S Ex dưới MT, xếp MT, dời, vắng, thi lại, xem lịch, lọc | có | giữ nguyên |
| GV chỉ xem | xem ô MT0 | xem cột MT0, không có nút xếp |

Không bỏ thao tác nào.

## Cuối khoá, Chuyển lớp
| Chỗ | Trước | Sau (lớp có Final từ 04/01/2027) |
|---|---|---|
| Tuần điền sẵn dòng Lên FT | tuần ngay sau Final | hai tuần sau Final; hướng khác giữ tuần ngay sau Final |
| Đổi hướng khi chưa chọn tuần | tuần đứng yên | tuần theo hướng mới; đã chọn tay thì giữ |
| "+ bổ trợ n buổi" | chỉ dòng lên lớp kế | thêm dòng Lên FT |
| Chuyển lớp một HV | tuần điền sẵn: tuần sau | từ Cuối khoá vào lớp FT thì như trang Cuối khoá; dòng "MT0 xếp tuần …" đổi theo tuần đang chọn |

## N355 (23/12): ba chỗ sửa thêm
| Chỗ | Trước | Sau |
|---|---|---|
| Tuần MT0 sau khi chốt lên FT (Cuối khoá, Chuyển lớp, dải Sắp chuyển) | "—" hoặc không có | tuần của lượt MT0 thật, ví dụ W4 JAN |
| Case bổ trợ Final Head mở lại sau ngày khép | không ghi bù được | việc hiện lại ở GV giữ Case, ghi bù Mini Test được |
| Bổ trợ sau Final trong Case chưa xác nhận | "Chờ xác nhận Case", hạn cũ, không ghi được | "Đang làm", hạn của PA, ghi được; form Xác nhận Case giữ nguyên |

## Khung vẽ → web
| Khung | Web | Kết quả |
|---|---|---|
| Cột MT0 trước MT1 (FT), sau Final (lớp thường) | `LuoiKeHoach.tsx` | khớp |
| "+ MT0" lặng, viền đứt nhạt | `ChipKyNang.tsx` `NutXepO lang` | khớp |
| Hộp xếp MT0 bốn kỹ năng, bỏ được kỹ năng | `HopKyNang.tsx` | khớp |
| Hỏi lại khi MT0 không trước MT1 | hộp hỏi "Vẫn xếp vào tuần này" | khớp |
| MT0 không dùng: mờ | ô mờ "MT0, không dùng" | khớp |
| Xếp nhiều có MT0; dời thì ghi tuần cũ → tuần mới | `NganXepHangLoat.tsx`, `NganXepLichMt.tsx` | khớp (soi ảnh cặp 22/12) |
