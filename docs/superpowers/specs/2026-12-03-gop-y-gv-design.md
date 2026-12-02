# Góp ý GV 03/12 — thiết kế A B C E F (chủ SP duyệt 03/12)

Nguồn: họp GV dùng app 03/12 (tệp ở máy chủ SP, KHÔNG chép tên vào repo), plan.md khối "ĐÃ DEPLOY 03/12" dòng "GÓP Ý GV".
Chủ SP: "Bỏ D, G, H, còn lại làm hết" → "tự chủ động bắt đầu session chọn effort đi" (= duyệt thiết kế dưới).

## Mục tiêu
GV bớt thao tác lặp khi viết mô tả Case, ghi Kết quả PA Tutor, xác nhận PA; thấy Case/PA và Phối hợp SOS cùng một chỗ;
người xếp lịch dời một lần thay vì sửa nhiều tuần. Không đổi luật nghiệp vụ nào khác.
Không làm: trao đổi / bình luận trong app (D), nhắc GV mở app (G), cẩm nang GV (H).

## A. Mô tả Case dùng chung
GV viết Mô tả Case của một HV; cùng HV + cùng lượt còn Case khác GV ĐÓ phụ trách CHƯA có mô tả (vd W1 / W2) → ô tick
"Dùng chung cho {kỹ năng}" (mặc định bật). Lưu một lần = các Case tick đều có mô tả; sau đó mỗi Case sửa riêng (tách hẳn, như N8 ②).
Không ghi đè Case đã có mô tả. Không mockup (thêm ô theo mẫu sẵn có).

## B. Kết quả PA Tutor theo lô
Mở ghi nhanh theo lô (`CaseLo`, `ghiNhanhLo`) cho PA Tutor: tick nhiều HV → chung Số buổi đã học, Nội dung (≥ 8 ký tự),
Tiến triển, Nhận xét; mỗi HV một dòng Tutor (tên tutor để trống được, như hiện nay). HV khác thì mở riêng sửa.
Ràng buộc sẵn có của Tutor (tổng số buổi các dòng = số đã học) giữ — lô tạo đúng một dòng. Không mockup.

## C. Form Xác nhận PA gọn (MOCKUP trước)
Phần Case chỉ đọc gập một dòng ("SOS 3 · W −1.0 · Xem Case ›"); Nội dung có câu mẫu theo loại PA quy chế (sửa được);
Bắt đầu mặc định hôm nay; Người dạy / Số buổi vào "Thêm chi tiết"; Ghi kết quả / Đề xuất PA khác / Không cần theo dõi vào ⋯.
Còn một ô + nút Xác nhận PA. Kết quả PA: xem lại ô ít dùng, cùng hướng. Mockup HTML `thiet-ke/` (1440 + 375, tối) → chủ SP duyệt → code.

## E. Case/PA + Phối hợp SOS một chỗ xem (MOCKUP cùng C)
Không gộp nhóm việc (người làm khác nhau). Panel việc chính SOS (N91) thêm khối "Case & PA lượt này": mỗi kỹ năng một dòng
(Case · PA · trạng thái), bấm → mở Case tại chỗ (N95). Panel Case đầu có dòng "SOS n · Phối hợp Xong a/b ›".
Code SAU khi đợt sửa panel SOS (`sos-chua-du-diem`) merge.

## F. Dời lượt MT kéo lượt sau
Hộp dời lượt (Kế hoạch Test / ô lượt) thêm tick "Dời các lượt sau cùng số tuần" (mặc định bật). Lượt sau đã có điểm đứng yên;
không để hai lượt cùng tuần (N130) — va chạm thì báo tại hộp, không lưu nửa vời. Một lần lưu = một Hoàn tác. Không mockup.

## Để builder
Chỗ gọi cụ thể, phép kiểm, tốc độ + compute (số câu trước / sau với đường lưu), ảnh theo vai.
