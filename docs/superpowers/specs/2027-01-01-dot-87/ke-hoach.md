# Đợt 87 · Việc nhỏ còn lại sau bấm thử Đợt 85 (N611), 01/01/2027

Chủ SP: "xong thì gộp Đợt 86 luôn đi nhé, còn cái gì chưa làm nữa không? rà soát lại đi". PTA rà lại `ban-giao-85.md` và hai báo cáo bấm thử. Sửa nhỏ theo mẫu sẵn có, không đổi bố cục, không đổi luật, không migrate. Mã luật: K3, K5, K6, K13, K16, K17, K19.

## A · Chữ và hiển thị, sửa luôn
| # | Việc |
|---|---|
| A1 | Hẹn kết thúc lớp mà không có HV nào kết thúc học: thông báo mở đầu "Đã Kết thúc học 0 HV" → "Đã hẹn kết thúc lớp …" (`XoaKetThucLopPanel.tsx`) |
| A2 | Khối Sắp chuyển ghi "✓ Đã bàn giao" trong khi mọi HV là "Không cần" (`DaiChuyenLop.tsx`) → không ghi đã bàn giao |
| A3 | Người dùng thấy chỗ "CVXL", chỗ "BPXL": một tên trên màn. Tra luật N77, N237 đang dùng tên nào, đổi chỗ lệch |
| A4 | Mục Bước tiếp của HV đã hẹn sang lớp khác: ghi tên lớp đến |
| A5 | Tin, mô tả việc Chuyển lớp của Admin, CVXL, GVCN lưu chữ "Ngay hôm nay": hôm sau đọc sai → ghi mã tuần như lệnh khác, hoặc ngày dd/mm/yy |
| A6 | Khôi phục môn đã huỷ: thông báo thiếu Hoàn tác (K5) |
| A7 | Hoàn tác điểm làm Case hết hiệu lực: gỡ luôn tin Case CHƯA đọc |
| A8 | Khung bàn giao lặp chữ "Tuyến" · hai tên cho "Khai cấp bậc" · "vi phạm của con" → "của HV" (K6), nếu còn |
| A9 | Chấm Speaking: nút "Lớp tiếp" chưa đặt con trỏ vào ô đầu · Xếp lịch meeting SOS thiếu nhãn S ở đầu khung |
| A10 | Cuộn lưới chấm lớp thường đông HV: hàng tên cột L R W S đứng yên |

## B · Kiểm xem có phải lỗi
| # | Việc |
|---|---|
| B1 | Hồ sơ HV lớp thường mở bằng TVV không có mức SOS, GVCN có |
| B2 | Ô "Đạt Progress Test" 4/4 thành 3/3 khi mới chấm một môn của Final |
| B3 | Dời Speaking của MT3 thì Writing cùng lượt từ "quá hạn" thành "Nhập bù, không tính hạn" |
| B4 | Chuyển lớp "Ngay hôm nay": TVV không có tin |
| B5 | Mới chọn lớp, chưa gõ chữ, đã hỏi "Bỏ chữ đang gõ?" |
| B6 | Progress đủ 70 % nhưng trượt một môn: ✗ đỏ cạnh số % xanh |

Trái luật đã có thì sửa (phép kiểm đỏ trước). Luật không nói, hoặc sửa là đổi quyền xem, cách đếm, luật: KHÔNG sửa, ghi vào "Chờ chủ SP" kèm một khuyến nghị.

## C · Bấm lại
Bốn lỗi của 85e trên bản chép: huỷ rồi ra lại quyết định y cũ (TVV) · huỷ khi Admin đã xong · Kết quả thi thật lưu y cũ · nút Bỏ chốt ở Cuối khoá. Kèm mở đúng màn của từng mục A, B đã sửa.

## Không làm
Bình luận ở việc Nhập điểm (chờ chủ SP yêu cầu) · in lại sổ tay PDF (sau khi lên web) · tên phần G+V trong PDF Foundation (N234) · hộp Kết thúc lớp báo bài chưa chấm (N610) · xoá phần vẽ trang phiếu cũ: làm nếu gọn, không thì để sau.

## Ai làm
Một trợ lý, worktree `dot-87`, Opus bản mới nhất · high (phương án B: Sonnet · high). PTA rà, ghép sau khi Đợt 86 vào main.
