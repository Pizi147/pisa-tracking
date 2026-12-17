# PR-54 · khớp / khác (N273 c14 · 23 · 24)

Không có mockup mới (không đổi bố cục, K10): thêm một nhãn "Lớp cũ" theo mẫu "Đã kết thúc" sẵn có và một nút Hoàn tác ở toast sẵn có.

## Thao tác TRƯỚC → SAU

| Chỗ | TRƯỚC | SAU | Luật |
|---|---|---|---|
| Công việc · việc "Xử lý vi phạm" của HV vừa chuyển lớp | Ở lại GVCN lớp cũ (N219 A3), hạn cũ | Về GVCN lớp mới, hạn tính lại từ ngày vào lớp mới | N273 c14 |
| Công việc · việc "Đã thực hiện" (Head đã duyệt) của HV vừa chuyển lớp | Ở lại GVCN lớp cũ, hạn từ ngày duyệt | Về GVCN lớp mới, hạn từ max(ngày duyệt, ngày vào lớp mới) | N273 c14 |
| Việc "Đã thực hiện" chờ làm, HV đã chuyển · GVCN cũ mở | Vẫn có ô tick, "Lưu" (làm được) | Chỉ xem; GVCN mới làm | N273 c14 |
| Khối Tuyến · bước "Đã thực hiện" | Hạn từ ngày duyệt (lệch hạn đầu panel) | Cùng hạn Công việc (tính lại từ ngày vào lớp) | N273 c14 |
| Việc "Đã thực hiện" đã xong sau khi chuyển lớp | Hạn từ ngày duyệt | Hạn lúc làm (từ ngày vào lớp); chuyển sau khi xong → hạn cũ | N273 c14, K8 |
| Chuyển lớp cuối khoá | Giữ hạn cũ nếu còn tới ngày vào lớp (N269 ⑩) | Như mọi chuyển lớp: tính lại từ ngày vào lớp | N273 c14 |
| HV không còn lớp nào (lớp kết thúc) | GVCN lớp gốc | GIỮ: GVCN lớp gốc | N71 |
| HV còn ở lớp gốc, đổi GVCN | Người lúc hạn (N83) | GIỮ | N83 |
| Việc Ý thức đã xong | Giữ người + hạn cũ | GIỮ | PR-48 ③ |
| Việc giao tay cho người cụ thể | Người được giao | GIỮ | N273 c14 |
| Panel việc + khối Tuyến của việc trên | Phụ trách = GVCN cũ | Phụ trách = GVCN mới (cùng hàm người giữ) | N273 c14 |
| Panel lần xử lý · "Khôi phục" (lần đã thu hồi) | Lưu, toast "Đã khôi phục", không Hoàn tác, không ai được báo | Toast "✓ · Hoàn tác" (60 giây, người vừa bấm); GVCN nhận chuông "… đã khôi phục …" (trừ khi chính GVCN bấm) | N273 23, K5 |
| Thu hồi lại sau khi khôi phục | — | Tin "đã khôi phục" cũ gỡ | N273 23 |
| Hoàn tác Khôi phục | — | Lần xử lý về Đã thu hồi, thẻ thu hồi + chuông thu hồi trả lại, chuông khôi phục gỡ | N273 23 |
| Báo cáo PH tháng của lớp đã kết thúc | Đợt mở sau ngày kết thúc vẫn sinh việc / chip / nhắc | Bỏ đợt mở sau ngày kết thúc; đợt mở trước vẫn làm tới khi xong | N273 24, N71 |
| Công việc · "Lớp của tôi" | Chỉ lớp đang phân công (+ lớp kết thúc còn việc) | Thêm lớp không còn phân công mà còn việc của tôi: dòng mờ "Lớp cũ", sau lớp đang chạy | N273 24 |

Mọi thao tác cũ giữ nguyên (Thu hồi, Hoàn tác thu hồi, Khôi phục, Sửa lần xử lý, mở việc từ "Lớp của tôi").
