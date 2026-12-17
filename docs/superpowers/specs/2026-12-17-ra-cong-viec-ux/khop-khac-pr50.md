# PR-50 · N269 ①–⑬ — khớp / khác

Nguồn: `plan.md` N269 (chủ SP 18/12, đồng ý 13 đề xuất) · kế hoạch `pr50-ke-hoach.md`. Không mockup (không đổi bố cục — thêm dòng / nút theo mẫu sẵn có, K10). Bấm thử mức ① ĐỦ (Công việc, tuyến, chuông, quyền, panel việc, sự kiện HV).
Ảnh (KHÔNG commit, K14) ở scratchpad session: `pr50-agent/`.

## Sửa

| Mục | Sửa | Kiểm |
|---|---|---|
| ① | Việc chính SOS Hoàn thành tay khi còn việc con: việc con GVCN còn mở CỦA CHÍNH người bấm (giao riêng cho họ, hoặc họ phụ trách việc chính và việc chưa giao riêng) KHÉP TRONG DỮ LIỆU (lý do hệ thống "Theo việc chính") → Tuyến ✓ "theo việc chính", hết nhắc hạn / chuông, rời Công việc. Việc người khác giữ (TVV, Meeting, việc giao riêng, việc chờ Head duyệt bỏ) giữ nguyên (N86). Hoàn tác việc chính mở lại đúng các việc đó, hạn giữ (PTA chốt 18/12) | R50-1, N91-4 |
| ② | Việc tay đã xong: panel có "Hoàn thành · ngày · người" (không trùng khi khung đã vẽ); Tuyến bước Thực hiện có ngày + người; chuông "A đã xong" | R50-2 |
| ③ | Việc Ý thức (Xử lý · Đã thực hiện · Trả lại) — MỌI đường mở (Tuyến, ô Đang ở ở hồ sơ HV / lớp, chuông, mở thẳng): người chỉ xem HV (TVV, GV bộ môn) → panel chỉ đọc; GVCN / Head / người giữ bước → panel thường. Tuyến: cờ `xem` (N152); panel Đã thực hiện: không quyền sửa → chỉ "Đóng", không ô Kết quả (Trả lại / Xử lý vốn theo cờ máy chủ `coTheLam` / `canManage`) (PTA chốt 18/12) | R50-3 |
| ④ | Lưu kỳ PA trùng (409 daChot): "Kỳ này đã có người lưu" + "Tải lại" (tải lại Case, theo dõi, Công việc, hồ sơ HV) thay nút Lưu thử lại; bấm "Tải lại" → form mở lại theo kỳ mới, chữ đang gõ giữ ở nháp kỳ cũ. "Sửa kết quả" kỳ đó hiện TRỌN bản đã lưu (không trộn nháp) + dòng "Chữ bạn gõ dở · Dùng" dưới ô Nhận xét; Dùng đưa chữ vào ô, tự bấm Lưu. Kỳ chưa ai lưu: form Ghi nạp nháp thẳng (PTA chốt 18/12; bấm thật, ảnh scratchpad `pr50-agent/anh/r4-*`) | R50-4 |
| ⑤ | Dòng gộp chỉ gồm việc Phương án / Kết quả PA = MỘT trong số đầu nhóm (= số dòng đang hiện) | R50-5 |
| ⑥ | Giữ: việc con dưới SOS / Ý thức không bắt Người nhận + Hạn | R50-6 |
| ⑦ | Người khác thu hồi lần xử lý → chuông "biết" cho người lập (GVCN cũ); Hoàn tác xoá chuông | R50-7 |
| ⑧ | "Khôi phục" ở panel lần đã thu hồi (sau Hoàn tác 60 giây): người sửa được lần xử lý; thẻ thu hồi đóng (giữ lịch sử), chuông rút; POST `/discipline-measures/:id/khoi-phuc` | R50-8 |
| ⑨ | Giữ: chuyển lớp không báo Head việc Ý thức ở lại | R50-9 |
| ⑩ | Vào lớp bằng chuyển lớp cuối khoá: hạn vi phạm còn tới ngày vào lớp → giữ hạn cũ; đã quá trước đó → tính lại từ ngày vào lớp | R50-10 |
| ⑪ | Bàn giao: mở theo một lệnh → đầu panel đếm HV cùng đợt × cùng lớp đích; bước môn Tuyến lọc theo lệnh (không theo HV qua lệnh khác) | R50-11 (N261) |
| ⑫ | HV vào A→B rồi rời B: lệnh A→B bị thay (`LENH_BI_THAY_SQL` + lệnh sau từ lớp đích) → việc bàn giao đóng; dải Đã nhận của B bỏ HV. Huỷ lệnh sau → về như cũ; chữ đã ghi giữ | R50-12 |
| ⑬ | Câu chặn trang: ≤ 3 vai kể tên; nhiều hơn "Trang này dành cho quản lý và bộ phận vận hành." | R50-13 |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Hoàn thành việc chính SOS còn việc con | Bước của người bấm treo "đang"; việc con vẫn nhắc hạn ở Công việc của họ | Việc con của người bấm khép (✓ "theo việc chính"), hết nhắc; Hoàn tác mở lại |
| Mở việc tay đã xong | Không có dòng Hoàn thành; Tuyến Thực hiện không ngày | "Hoàn thành · ngày · người"; Tuyến có ngày + người |
| Chuông việc tay xong | "Xong · việc" | "A đã xong · việc" (nhãn Xong + người) |
| TVV / GV bộ môn mở việc Ý thức (Tuyến, hồ sơ HV, mở thẳng) | Panel có nút làm (bấm thì 403) | Panel chỉ đọc |
| Lưu Kết quả PA khi người khác vừa lưu | Câu lỗi + Lưu (bấm lại vẫn lỗi) | "Kỳ này đã có người lưu" + "Tải lại" → form kỳ mới; "Sửa kết quả" kỳ cũ hiện bản đã lưu + "Chữ bạn gõ dở · Dùng" |
| Số đầu nhóm Phương án | Đếm theo việc (lệch số dòng) | = số dòng |
| Head thu hồi lần xử lý GVCN cũ lập | GVCN cũ không biết | Chuông cho người lập |
| Lần đã thu hồi, quá 60 giây | Chỉ Head "Huỷ quyết định" ở Chờ duyệt | Nút "Khôi phục" ngay trong panel |
| Chuyển lớp cuối khoá | Hạn vi phạm đặt lại theo ngày vào lớp | Hạn cũ giữ (nếu chưa quá lúc rời) |
| Mở Bàn giao đã xong (lớp nguồn có HV đi lớp khác) | "1/2 HV đã xác nhận" | "1/1" theo lớp đích của việc |
| HV vào rồi rời lớp B | Bàn giao A→B treo; B "Đã nhận" còn HV | Bàn giao A→B đóng; B bỏ HV |
| Giữ nguyên | Hoàn tác thu hồi 60 giây, Huỷ quyết định của Head, mọi thao tác panel việc, Sửa Kết quả, xác nhận bàn giao tại chỗ | Giữ |

## Chưa làm / [XM]

Không còn — ① ③ PTA chốt 18/12, đã làm (trên).
