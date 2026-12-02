# VH3 · Rà workflow Vận hành — #5 Kỳ vọng đầu ra đổi → Case máy tạo tự huỷ + Hoàn tác (PTA chốt 02/12)

| Trước | Sau |
|---|---|
| Lưu "Không đạt · Trung tâm" khi HV đã sang FT tạo Case + PA Tutor ngay; đổi sang Đạt / Học viên / bớt kỹ năng → Case GIỮ (GV tự xử lý), không Hoàn tác | Case Kỳ vọng mà kết luận mới không còn cần: **chưa có ghi nhận** (chỉ PA Tutor máy gán đang chạy, chưa kết quả / sửa PA / tệp / nguyên nhân / mốc ngoài "mở" / việc nối) → huỷ (đóng hệ thống `ky_vong_doi`, PA "đã huỷ", không vào Hiệu quả PA); **đã có ghi nhận** → giữ, báo người sửa một câu |
| Hoàn tác ở hồ sơ HV / bảng KQĐR = gửi lại kết luận cũ (Case đã huỷ / đã tạo không trả đúng) | mọi lần lưu (panel Cuối khoá, bảng KQĐR lớp FT, hộp Kết luận khoá) trả bản ghi đảo `dao` — Hoàn tác (`POST /ky-vong/hoan-tac`, chỉ người lưu, trong `HOAN_TAC_PHUT` phút) trả ĐÚNG kết luận + Case như trước |

Một hàm `huyCaseKyVongKhongCon` cho `luuKyVong` (panel) và `ghiKetLuanFt` (hồ sơ / KQĐR, cả "bỏ kết luận"). Bản chụp nhỏ (`dongChupKyVong`: kết luận + Case Kỳ vọng của HV và bảng con) — không chụp cả HV.
Phép kiểm: `prKv` KV5b — huỷ Case chưa ghi nhận, giữ Case đã ghi nhận + báo, Hoàn tác trả CẢ DB y như trước, người khác 403. Bấm thử đường thật (Head / QT): 4/4.
Tốc độ + compute: lần lưu Kỳ vọng thêm một câu đọc Case Kỳ vọng của lô + bản chụp nhỏ (7 nhóm bảng, chỉ dòng của HV đó).
