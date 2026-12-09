# khop-khac — N177 web: ô "Tạo việc" khi Kết thúc học giữa chừng

Chủ SP 08/12 (ý 17.4 #1): Kết thúc học bình thường không tạo việc, chỉ chuông; dừng GIỮA CHỪNG (chưa thi thật) thì có lựa chọn tạo việc hay không. Máy chủ xong ở #2802 (`giuaChung` trong xem trước, `taoViec` khi lưu). PR này chỉ thêm ô tích vào hộp sẵn có, theo mẫu ô "Có thể quay lại học", nên không cần mockup (plan.md 1.3b; PTA giao 09/12).

Ảnh trước (main) | sau (PR), không commit, gửi PTA. Dữ liệu demo thật, đặt Kết thúc học trong hộp (bỏ tích "Có thể quay lại học"), không bấm Lưu:
- `{truoc,sau}-giua-chung-{1440,375}.png`: QL Nguyễn Khánh Vy, em Trần Thu Hà (MB FT 101, chưa thi thật). Sau: có ô "Tạo việc · TVV báo PH, BPXL gỡ lịch MT", tắt sẵn.
- `sau-giua-chung-{1440,375}-tich.png`: cùng hộp, đã tích ô.
- `{truoc,sau}-da-thi-{1440,375}.png`: Head Lê Ngọc Mai, em Đinh Ngọc Quyên (CP FT 110, đã thi thật). Không có ô, trước và sau giống nhau.

## Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau | Lý do |
|---|---|---|---|
| Kết thúc học, em chưa thi thật, lớp chưa kết thúc (một em) | lưu → chỉ chuông GVCN · TVV · BPXL | thêm ô "Tạo việc" (tắt sẵn). Không tích → như cũ. Tích → việc chính "Kết thúc học · tên em" + việc con TVV báo PH, BPXL gỡ lịch MT còn lại | N177 |
| Kết thúc học, em đã thi thật hoặc lớp đã kết thúc | chỉ chuông | giữ nguyên, không có ô | N177 |
| Tạm dừng (bật "Có thể quay lại học") | không ô | giữ nguyên | N177 chỉ áp cho Kết thúc học |
| Kết thúc học nhiều em (thanh chọn ở Học viên lớp) | chỉ chuông | giữ nguyên, không có ô | hàng loạt không gửi `taoViec`; máy chủ mặc định tắt |
| Hoàn tác (10 s) | trả em về như cũ | giữ nguyên; việc đã tạo bị dừng "Hoàn tác Kết thúc học" | đã có ở #2802 |
| Ngày, Lý do, Khi lưu, chặn quyết định chuyển lớp, lỗi + Thử lại | có | giữ nguyên | — |

## Bấm thử (DB demo cục bộ, QL Nguyễn Khánh Vy)
- Em Trần Thu Hà, tích ô rồi bấm Kết thúc học → toast "Đã vào Lưu trữ · Kết thúc học". Sinh CV "Kết thúc học · Trần Thu Hà" (người giao QL), con "TVV báo PH" (Phan Mai) và "BPXL gỡ lịch MT còn lại".
- Hoàn tác (cùng đường `hoan-tac-ket-thuc` của nút Hoàn tác) → ba việc dừng, em về đang học.

## Tốc độ + compute
- 0 request, 0 câu thêm: `giuaChung` đi trong lượt xem trước sẵn có (#2802); ô chỉ thêm `taoViec` vào POST `/students/:id/status`.

## [XM] / để sau
- Không có.
