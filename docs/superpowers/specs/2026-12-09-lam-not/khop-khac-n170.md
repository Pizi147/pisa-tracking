# khop-khac — PR giao diện N164 / N165 / N168 ① / N170 (nhánh `claude/sos-giao-dien-n170`)

Máy chủ ở #2779 (N164–N166 + N170). PR này: web + bản dịch; riêng N179 ① (tạm dừng khi chờ duyệt bỏ) sửa máy chủ `deNghiBo.ts` · `loaiYeuCau.ts` · `yeuCau.ts` · `tuyen.ts`, kiểm N179-1. Không mockup mới: thêm nút / thẻ theo mẫu sẵn có (plan.md 1.3b) —
thẻ chờ dùng `.cho-xoa` (thẻ "Chờ Head duyệt xoá Case"), hộp lý do dùng `FormBo` sẵn có, Rút lại như "Đề nghị đổi hạn" N119.
Khối "Chọn phối hợp" của nhánh `claude/sos-giao-dien-n160` KHÔNG chép (N170 gỡ bước chọn).
Ảnh trước | sau cả màn 1440 + 375 (không commit, gửi PTA). **Chủ SP duyệt 08/12** (kèm sửa: Case & phương án trong panel việc tuyến SOS gập sẵn).

## Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau | Lý do |
|---|---|---|---|
| GVCN · việc Phối hợp SOS hệ thống sinh · ⋯ | "Bỏ việc…" (máy chủ #2779 trả 403) | "Đề nghị bỏ…" → cùng hộp lý do, nút "Gửi đề nghị bỏ", dòng "Việc tạm dừng tối đa 3 ngày chờ Head duyệt"; toast Hoàn tác = Rút | N170 · N179 ① |
| Việc đang có đề nghị bỏ | — | thẻ vàng trên dòng "Tạm dừng · chờ Head duyệt bỏ · hết dd/mm · lý do" + "Rút lại" (chỉ người gửi; toast Hoàn tác rút) ; ⋯ không còn "Đề nghị bỏ…" | N170 |
| Tuyến (hồ sơ HV, panel việc) · bước có đề nghị bỏ chờ | cột giữa trống | cột giữa "Chờ Head duyệt bỏ" (máy chủ: cột con trong câu đọc Tuyến sẵn có, 0 câu thêm); khối Tuyến đang mở tự làm mới sau Gửi / Rút / Hoàn tác / Khôi phục / Bỏ trong panel; bước vẽ ‖ (tạm dừng), không hạn | N170 · N179 ① |
| Hạn việc khi đang chờ Head duyệt bỏ | việc vẫn chạy, có thể quá hạn lúc chờ | TẠM DỪNG (chủ SP chốt cách (a)): lúc gửi hạn dời qua hạn duyệt (không quá hạn khi chờ, cùng hạn ở danh sách + panel); Head duyệt → bỏ với hạn gốc · từ chối / rút / quá hạn duyệt → chạy lại, hạn = hạn gốc + số ngày đã dừng (0 ngày → hạn cũ y nguyên); Hoàn tác rút → dừng lại; người tự đổi hạn lúc dừng → giữ | N179 ① |
| Việc hệ thống sinh ĐÃ XONG (GVCN) · ⋯ | Đưa lại · Bỏ việc… | Đưa lại (bỏ việc đã xong: Head / QT) | Head duyệt chỉ bỏ việc còn mở (#2779 P3-2) |
| Head / QT · việc hệ thống sinh | Bỏ việc… | giữ (bỏ thẳng) | — |
| Việc GVCN tự thêm | Bỏ việc… | giữ (bỏ thẳng, thêm nhầm) | N170 |
| Việc TVV (Trao đổi với PH) · Bỏ việc… | có | giữ | không thuộc N170 (#2779 P3-3) |
| Meeting CX/GĐCN sinh sẵn "Đã bỏ · Thi thật trong 21 ngày" | — | hồ sơ HV / lớp: dòng gạch + lý do, ⋯ "Khôi phục"; Tuyến: bước ✕ "Đã bỏ · Thi thật trong 21 ngày" — bấm tên bước mở panel việc, ⋯ "Khôi phục" (toast "Đã khôi phục") | N165 |
| Panel Meeting · Huỷ họp | hộp ghi lý do rồi Huỷ | huỷ ngay + toast Hoàn tác (bỏ ô lý do) | N168 ① |
| Kết quả họp · đổi người | chọn mọi nhân viên (máy chủ chặn khi lưu) | ô chọn chỉ GĐCN / CX (`/ref/nguoi?quyen=kq_hop`) | N164 ③ |
| Xem Case / PA đang chạy của lượt SOS | chỉ panel việc chính SOS, khối "Case & phương án" GẬP sẵn một dòng (chủ SP 03/12) | hồ sơ HV + Theo dõi: khối MỞ sẵn (gập một lần thì nhớ theo trình duyệt); panel việc tuyến SOS (việc chính, việc con, khay HV): GẬP sẵn, bấm mở, không nhớ (chủ SP duyệt 08/12); có ở panel việc chính + hồ sơ HV (Phối hợp › Xem tuyến) + panel việc con SOS (Meeting, Trao đổi với PH…) + Theo dõi; cột mới "Hạn" (hạn việc tiếp, thường là Ghi kết quả PA) | N179 ② — lời mới hơn thắng gập 03/12 |
| Hồ sơ HV · Mở Case từ khối Case & phương án | không có nút (hồ sơ chưa có khối) | "Mở Case {kỹ năng} ›" mở panel Case tại chỗ (`NganCase`), đóng về hồ sơ | N179 ② |

## Không đổi
- Bố cục bảng Phối hợp, panel việc, Tuyến; chỉ thêm một hàng thẻ khi có đề nghị chờ.
- Hộp Chờ duyệt (Head): thẻ `bo_phoi_hop` dùng `TheYeuCau` chung (máy chủ #2779 đã có nhãn).

## Tốc độ + compute
- 0 request thêm khi đọc: `deNghiBo`, `boThang` đi cùng GET Phối hợp sẵn có (#2779 đã đo +1 câu theo lô).
- Gửi / Rút: 1 POST, sau đó chỉ làm mới danh sách đang mở + `/yeu-cau`, `/my-work`, `/tuyen` (chỉ khối Tuyến đang mở tải lại: +1 GET khi đang mở, 0 khi đóng).
- N179 ②: khối Case & phương án dùng `cha.cases` đã đi cùng GET `/tuyen` + panel (`kemCha`, có sẵn từ E1) — 0 request, 0 câu thêm.
- N179 ①: gửi đề nghị +1 câu UPDATE `han_chon`; thẻ đóng không duyệt +2 câu (đọc thẻ, UPDATE) trong cùng tx; đọc 0 câu thêm. Trần `TRAN_DE_NGHI_BO` giữ (N170-7 đạt).
- Câu đọc Tuyến Phối hợp: + một cột con `dn_bo` (tra `yeu_cau_duyet` theo chỉ mục `idx_ycd_loai_doi_tuong_cho`), không thêm câu.

## ponytail
- `deNghiBo.ts` (N179 ①): phần Meeting (`meeting_phan`) KHÔNG dừng theo khi đề nghị bỏ việc Meeting — Meeting thường do CX/GĐCN sinh, Head bỏ thẳng; thêm khi có ca thật.
