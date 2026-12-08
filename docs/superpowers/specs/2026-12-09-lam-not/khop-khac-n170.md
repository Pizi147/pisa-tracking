# khop-khac — PR giao diện N164 / N165 / N168 ① / N170 (nhánh `claude/sos-giao-dien-n170`)

Máy chủ ở #2779 (N164–N166 + N170). PR này chỉ web + bản dịch. Không mockup mới: thêm nút / thẻ theo mẫu sẵn có (plan.md 1.3b) —
thẻ chờ dùng `.cho-xoa` (thẻ "Chờ Head duyệt xoá Case"), hộp lý do dùng `FormBo` sẵn có, Rút lại như "Đề nghị đổi hạn" N119.
Khối "Chọn phối hợp" của nhánh `claude/sos-giao-dien-n160` KHÔNG chép (N170 gỡ bước chọn).
Ảnh trước | sau cả màn 1440 + 375 (không commit, gửi PTA).

## Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau | Lý do |
|---|---|---|---|
| GVCN · việc Phối hợp SOS hệ thống sinh · ⋯ | "Bỏ việc…" (máy chủ #2779 trả 403) | "Đề nghị bỏ…" → cùng hộp lý do, nút "Gửi đề nghị bỏ", dòng "Head duyệt · việc vẫn phải làm tới khi duyệt"; toast Hoàn tác = Rút | N170 |
| Việc đang có đề nghị bỏ | — | thẻ vàng trên dòng "Chờ Head duyệt bỏ · hết dd/mm · lý do · việc vẫn phải làm" + "Rút lại" (chỉ người gửi; toast Hoàn tác rút) ; ⋯ không còn "Đề nghị bỏ…" | N170 |
| Tuyến (hồ sơ HV, panel việc) · bước có đề nghị bỏ chờ | cột giữa trống | cột giữa "Chờ Head duyệt bỏ" (máy chủ: cột con trong câu đọc Tuyến sẵn có, 0 câu thêm); khối Tuyến đang mở tự làm mới sau Gửi / Rút / Hoàn tác / Khôi phục / Bỏ trong panel | N170 |
| Việc hệ thống sinh ĐÃ XONG (GVCN) · ⋯ | Đưa lại · Bỏ việc… | Đưa lại (bỏ việc đã xong: Head / QT) | Head duyệt chỉ bỏ việc còn mở (#2779 P3-2) |
| Head / QT · việc hệ thống sinh | Bỏ việc… | giữ (bỏ thẳng) | — |
| Việc GVCN tự thêm | Bỏ việc… | giữ (bỏ thẳng, thêm nhầm) | N170 |
| Việc TVV (Trao đổi với PH) · Bỏ việc… | có | giữ | không thuộc N170 (#2779 P3-3) |
| Meeting CX/GĐCN sinh sẵn "Đã bỏ · Thi thật trong 21 ngày" | — | hồ sơ HV / lớp: dòng gạch + lý do, ⋯ "Khôi phục"; Tuyến: bước ✕ "Đã bỏ · Thi thật trong 21 ngày" — bấm tên bước mở panel việc, ⋯ "Khôi phục" (toast "Đã khôi phục") | N165 |
| Panel Meeting · Huỷ họp | hộp ghi lý do rồi Huỷ | huỷ ngay + toast Hoàn tác (bỏ ô lý do) | N168 ① |
| Kết quả họp · đổi người | chọn mọi nhân viên (máy chủ chặn khi lưu) | ô chọn chỉ GĐCN / CX (`/ref/nguoi?quyen=kq_hop`) | N164 ③ |
| Xem Case / PA đang chạy của lượt SOS | chỉ panel việc chính SOS, khối "Case & phương án" GẬP sẵn một dòng (chủ SP 03/12) | khối MỞ sẵn (gập một lần thì nhớ theo trình duyệt) ở panel việc chính + hồ sơ HV (Phối hợp › Xem tuyến) + panel việc con SOS (Meeting, Trao đổi với PH…) + Theo dõi; cột mới "Hạn" (hạn việc tiếp, thường là Ghi kết quả PA) | N179 ② — lời mới hơn thắng gập 03/12 |
| Hồ sơ HV · Mở Case từ khối Case & phương án | không có nút (hồ sơ chưa có khối) | "Mở Case {kỹ năng} ›" mở panel Case tại chỗ (`NganCase`), đóng về hồ sơ | N179 ② |

## Không đổi
- Bố cục bảng Phối hợp, panel việc, Tuyến; chỉ thêm một hàng thẻ khi có đề nghị chờ.
- Hộp Chờ duyệt (Head): thẻ `bo_phoi_hop` dùng `TheYeuCau` chung (máy chủ #2779 đã có nhãn).

## Tốc độ + compute
- 0 request thêm khi đọc: `deNghiBo`, `boThang` đi cùng GET Phối hợp sẵn có (#2779 đã đo +1 câu theo lô).
- Gửi / Rút: 1 POST, sau đó chỉ làm mới danh sách đang mở + `/yeu-cau`, `/my-work`, `/tuyen` (chỉ khối Tuyến đang mở tải lại: +1 GET khi đang mở, 0 khi đóng).
- N179 ②: khối Case & phương án dùng `cha.cases` đã đi cùng GET `/tuyen` + panel (`kemCha`, có sẵn từ E1) — 0 request, 0 câu thêm.
- Câu đọc Tuyến Phối hợp: + một cột con `dn_bo` (tra `yeu_cau_duyet` theo chỉ mục `idx_ycd_loai_doi_tuong_cho`), không thêm câu.
