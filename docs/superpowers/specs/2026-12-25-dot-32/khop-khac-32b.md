# Đợt 32b · Người viết Báo cáo PH · khớp / khác

Khung đã duyệt: `thiet-ke/v73/` (N459, N463 ③). Ảnh cặp ở trang riêng tư gửi PTA, không commit.

## Truy vết khung → thành phần → ảnh

| Khung | Thành phần | Ảnh | Kết quả |
|---|---|---|---|
| Tên trong đầu cột: gạch chấm, ▾, bấm được | `NguoiVietBc.tsx`, `ui/Bang.tsx` | bảng 1440, 1280 | KHỚP |
| GV thấy chữ thường, cột của mình ghi "Bạn" | `TabBaoCaoPh.tsx` | GV 1440 | KHỚP |
| Hộp dưới tên: "{phần} · cả lớp", Đang dạy lớp kèm cột, Từng dạy lớp kèm ngày thôi | `NguoiVietBc.tsx` | hộp 1440, 1280 | KHỚP |
| "Người khác…" mở ô tìm | `NguoiVietBc.tsx` + ô chọn người chung | ô tìm 1440 | KHÁC dáng (dưới) |
| "Về mặc định" kèm tên, chỉ khi đã đổi | `NguoiVietBc.tsx` | hộp 1280 | KHỚP |
| "✓ Đã lưu · Hoàn tác" ngay đầu cột | `NguoiVietBc.tsx` | đã lưu 1440 | KHỚP |
| Tên người viết riêng dưới dấu của HV | `TabBaoCaoPh.tsx` | riêng 1440 | KHỚP |
| Panel: "Phụ trách {cả cột}" ở đầu | `PanelVietBc` | panel 1440, 1280 | KHỚP |
| Panel: "Người viết cho {HV}" đổi riêng HV đó | `PanelVietBc` | panel + hộp 1440 | KHỚP |
| Panel: danh sách HV ghi "{tên} viết" | `PanelVietBc` | panel đã lưu 1440 | KHỚP |

## Khác khung

| Chỗ | Khung | Web | Vì sao |
|---|---|---|---|
| Ô tìm người khác | ô chữ và danh sách trơn | ô chọn người chung của app: ảnh chữ, vai, xếp theo chi nhánh | dùng lại ô sẵn có, phân biệt được người trùng tên |
| Hộp khi hiện kết quả tìm | luôn ngay dưới tên | màn thấp (900 px) thì đặt cạnh trái tên | cách đặt chung của mọi hộp; đặt dưới thì tràn khỏi màn |
| Đầu panel | "Writing 1 · Tháng 12" một dòng | giữ hai dòng cũ: "Báo cáo PH · lớp · phần", rồi đợt, hạn, Phụ trách | khung panel chung (K8) |
| Danh sách HV trong panel | có dấu ✓ ở HV đã viết | giữ dấu cũ của web | khung không yêu cầu đổi |

## Thao tác trước → sau

| Thao tác | Trước | Sau |
|---|---|---|
| Đổi người viết ở bảng | không có | bấm tên trong đầu cột: chỉ đổi cột đó |
| Đổi người ở panel viết | "Phụ trách": đổi MỌI cột người đó giữ | "Phụ trách": đổi cột đang mở |
| Đổi riêng một HV | không có | "Người viết cho {HV}" trong panel |
| Đổi người ở dòng Công việc | đổi mọi cột người đó giữ | như cũ, hộp ghi rõ các cột sẽ đổi |
| Về người mặc định | chọn lại đúng tên | có mục "Về mặc định" |
| Hoàn tác đổi người | ở thông báo | ngay tại tên vừa đổi |
| Viết ô, Đặt nhanh, "Cả n tiêu chí", Sửa điểm, Lưu · HV tiếp, Lịch sử | có | GIỮ |
| Đổi đợt, sửa hạn, + Đợt báo cáo, Không báo cáo đợt này, Khôi phục | có | GIỮ |
| Ghi điểm, Chỉ tiếng Anh, Xuất Excel / PDF lớp và từng HV, tích chọn HV | có | GIỮ |
| Ngày sinh dưới tên HV (32a) | có | GIỮ |
| Theo dõi Báo cáo PH: sửa hạn, mở lớp, viết hộ | có | GIỮ; tên người giữ theo từng cột, có người viết riêng thì ghi cả hai |
