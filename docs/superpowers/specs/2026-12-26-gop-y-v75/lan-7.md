# Khung v75, sửa lượt 7 (N501)

Lời chủ SP nguyên văn: `plan.md` N501. Khung: `thiet-ke/v75/`. Phần này thắng `lan-6.md` ở chỗ trái nhau.

## 1 · Hồ sơ HV, Điểm từng kỹ năng
- Web giữ nguyên khung đang chạy (`DiemKyNang.tsx`, `BieuDoHaiDuong.tsx`) cho MỌI HV: Biểu đồ | Bảng, mặc định Biểu đồ. Bảng kỹ năng × MT trong bản vẽ trước là bảng tạm của bản vẽ, đã bỏ: **không code bảng đó**.
- Bản vẽ dựng lại khung web ở `y/b-1-diem.js` để mọi HV mẫu đều bấm được. Chỉ thêm so với web: nút "+ MT", chấm mờ của MT thêm (đã duyệt ở các lượt trước).
- Ô chưa có điểm ở kiểu Bảng theo mục 5.

## 2 · Trỏ chuột vào chữ (thay `lan-6.md` mục 3 "Trỏ chuột, cả app")
- Không gạch chân, không nền.
- **Có khung:** chỉ tên HV, tên lớp, tên người viết ở Báo cáo, và con số điểm sửa được. Khung là viền mảnh 1 px, trong suốt, cách chữ 3 px (số điểm: sát chữ).
- **Chữ bấm được khác** (link, MT, mốc, Case…): chỉ sáng lên, không khung.
- Dòng bảng, mục menu, tab, nút thật: giữ như nay. Luật ở cuối `thiet-ke/v75/khung.css`.
- Vùng bấm của số điểm vẫn rộng hơn chữ 8 px trên dưới, 14 px hai bên.

## 3 · Tiến độ trên lớp, ô chấm
Hai lỗi của bản vẽ, web không được mắc: (a) bấm vào ô rồi gõ nhanh thì chữ số đầu bị thay mất, vì lệnh chọn cả ô chạy trễ; (b) cả lớp đã có điểm thì số vừa gõ biến mất, nút Ghi đè nằm xa ở cột Nhận xét.
- Ô Cả lớp có "/10" đứng sẵn bên phải, chỉ gõ số. Gõ "8", "8/10", "8,5" đều nhận.
- Enter hoặc bấm ra ngoài là ghi. Số ở lại trong ô. Ngay dưới ô: "✓ 21 HV · Hoàn tác", còn HV đã có điểm khác thì thêm nút "Ghi đè 10 HV". Mọi HV đã có: "33 HV đã có" và nút Ghi đè. HV đã có đúng số đó thì không tính.
- Enter ở ô Cả lớp đứng yên tại ô; Enter ở ô HV xuống HV kế.
- Sai thang: viền đỏ, "0 đến 10" ngay dưới số, không ghi gì.
- Ô nhận xét chung cùng cách. Sửa một HV sau khi ghi chung thì nút Hoàn tác chung mất, để không xoá nhầm phần vừa sửa.

## 4 · SOS ở Hồ sơ Lớp
- **Không SOS** (N506 ④, tên cũ "Đã hết SOS") là khối riêng dưới khối SOS, nền lùi một tầng, đầu khối "✓ Không SOS n". Cột riêng: Học viên · Từng SOS (mức, MT) · Kỹ năng · Overall lúc SOS → nay · Không SOS từ (ngày). Mức SOS cũ viền xám, không vàng / đỏ.
- Mỗi đợt một dòng, mới nhất trên; HV nhiều đợt thì tên ở dòng đầu. Bấm dòng xem lại đợt đó.
- Khối SOS chỉ còn HV đang SOS; lịch sử dưới từng HV giữ như `lan-6.md` mục 1.

## 5 · Ô chờ chấm: không màu vàng
- Còn hạn chấm: "chờ Hà", chữ mờ 13 px, một dòng. Môn của người đang xem: "Chấm ›" như cũ. Bài Writing: "W1 chờ Khoa  W2 chờ Linh".
- Quá 30 ngày: "chưa chấm", chữ mờ 13 px, đúng chỗ một ô điểm, bấm vào chấm hoặc sửa (N480 ⑥ vẫn đứng; N501 chỉ chê màu vàng). Khung vẽ "–" thì theo dòng này.
- Cùng luật, chữ thường không vàng: "Chờ …" ở dải Sắp chuyển, "Còn chờ …" ở Bàn giao, "Chưa có TVV".
- Vàng chỉ còn cho: hạn sắp tới, mức SOS 1, việc cần xử lý, "Không tiến bộ", trạng thái Case như web nay.
