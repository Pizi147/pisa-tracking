# XM #2660 (mockup v33 `thiet-ke/v33/gop-y-gv.html` e1b · e2 · e3) — MT trước + Việc tiếp · chip kỹ năng · việc chính SOS tại chỗ

Luồng C (gop-y-gv-ghi-chu.md mục 1): GVCN mở việc chính SOS thấy Case / PA từng kỹ năng (N95: bung đủ thông tin); Case của HV đang SOS dẫn về việc chính, ‹ về Case (XM-4).

## Bảng truy vết khung → thành phần → ảnh
| Khung | Thành phần web | Ảnh | KHỚP / KHÁC |
|---|---|---|---|
| e1b | `KhoiCasePa` phần bung: dải `cs-diem` (Điểm · Kỳ vọng · **MT trước**) + Mô tả · Phương án · **Việc tiếp** (việc · người · hạn tô màu `ChipHan`) + "Mở Case ›" | cap-e1b-1440 · cap-e1b-375 | KHỚP. MT trước chỉ hiện khi lượt Mock liền trước có điểm kỹ năng đó (demo: MT1 chưa có điểm → không hiện; phép kiểm N91-14 ghi tạm điểm rồi so). Việc tiếp: bỏ phần mô tả PA sau ":" (đã có ở dòng Phương án) |
| e2 | `NganCase` dòng `sos-dong` + hàng chip `.kn-tabs` (role tab) dưới dòng SOS | cap-e2-1440 · cap-e2-375 | KHỚP bố cục / màu (`.kn-tabs` v30). KHÁC có lý do: chữ chip = trạng thái một bộ N131 ④ ("Chờ mô tả Case", "Đang chạy"…) cùng khối Case & phương án, mockup ghi tên việc ("Mô tả Case", "Kết quả PA"); 5 kỹ năng → chip xuống hàng; 375: lưới 2 cột (không trượt ngang) |
| e2 → SOS | dòng "SOS · Phối hợp ›" khi Case KHÔNG mở từ việc chính → panel việc chính THAY nội dung panel Case, "‹ {Case}" về Case | cap-e3-1440 · cap-e3-375 | KHỚP XM-4 ("đổi panel, ‹ về"). Trước: chuyển sang trang Công việc (người không có dòng việc chính, vd TVV / GV môn, không mở được) |
| e3 | TVV (Phan Mai, vai 27) xem việc chính: khối Case chỉ đọc · KHÔNG nút "Đang làm" (máy chủ `chaSua` 403) · chân "Chỉ xem · {GVCN} hoặc Head làm" | cap-e3-1440 · cap-e3-375 | KHỚP (rà PTA 03/12: trước còn nút tròn "Đang làm" bị tắt + chân chỉ "Đóng") |
| (sửa kèm, rà PTA) | Tuyến trong panel hẹp: tên bước + chi tiết xuống dòng (cột 6fr / 4fr), không cắt "Phối hợ…" / "xong kh…"; khung rộng vẫn một dòng | cap-e3-1440 | KHỚP: chữ đủ |
| (sửa kèm) | cột Kỹ năng khối Case & phương án 158 px, tên không xuống dòng | cap-e1b · cap-e3 | "Writing Task 1 −0.5" một dòng (trước: "Writing / Task 1" hai dòng) |

## Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau |
|---|---|---|
| Xem MT trước / việc kế của một kỹ năng từ việc chính | mở Case (đổi panel) | bung dòng tại chỗ |
| Đổi sang Case kỹ năng khác của HV đang SOS | đóng panel, tìm Case khác | bấm chip, đổi trong panel |
| Từ Case (hồ sơ HV / hồ sơ lớp / Theo dõi / chuông…) sang việc chính SOS | chuyển trang Công việc `?viec=sos_cha:` (TVV / GV môn không mở được) | panel việc chính tại chỗ, ‹ về đúng Case vừa xem |
| Từ Case mở bằng "Mở Case ›" trong việc chính | dòng SOS = ‹ về việc chính | giữ nguyên |
| Mọi thao tác cũ của Case / việc chính | — | giữ nguyên (không bỏ thao tác nào) |

## Bấm thử theo vai (Playwright tự viết, dev demo)
- GVCN (Trần Ngọc Hà): bung dòng → Việc tiếp + người + hạn · Mở Case › → 2 chip · chip đổi Case · dòng SOS về việc chính · hồ sơ HV 1440 + 375: 5 chip, chip Writing Task 1 đổi tại chỗ (URL không đổi), SOS tại chỗ, ‹ về đúng Case. 0 lỗi console.
- GV chủ Case (Lê Minh Khoa) · Head: chip + SOS tại chỗ, 0 lỗi console.
- TVV (Phan Mai): Case hồ sơ HV → SOS tại chỗ, chỉ xem, 0 lỗi console.

## Tốc độ + compute (XM-5)
- MT trước: cột con trong CÙNG câu JSON `CASE_LUOT_JSON` (0 câu thêm). Chip e2: cùng cột JSON trong câu `tomChaSosCuaHv` (0 câu thêm cho `/cases/:id`).
- Việc tiếp: CÙNG lần gọi `GET /tuyen/phoi_hop/:lượt` — lô `listCases` + `chiTietCaseMo` (số câu cố định, không theo số Case; cùng hàm `viecTiepNguoi` với HV & Lớp). Đo prN91 N91-14 (2 Case): **11 → 17 câu**; trần mới `TRAN_TUYEN.phoiHopCase` = 20. Lượt không có Case: không đổi (prTuyen0: phoi_hop 15 câu).
- SOS tại chỗ: một `GET /tuyen/phoi_hop/:lượt` khi bấm (như mở ở Công việc), không tải lại trang.

## [XM] / để sau
- Panel Case: dải "MT trước" vẫn lấy mốc Case liền trước (`diemCase`) — khối SOS lấy điểm lượt Mock liền trước (đề bài "điểm lượt trước"). Hai số trùng khi lượt trước có Case; panel Case không hiện khi lượt trước đạt. Đề xuất đổi panel Case cùng nguồn (PR nhỏ riêng).
- Chuông / thông báo việc chính SOS vẫn mở trang Công việc (đường thông báo, không phải panel).
- 375: nhãn "‹ Case Writing Task 1 · MT2" (≤ 40 % đầu panel, `KhungPanel` dùng chung) đẩy tên HV ở dòng phụ xuống hai dòng — sửa đầu panel chung ở PR riêng.
