# Góp ý GV 03/12 — c2d · Kết quả cuối PA Bổ trợ miễn phí gọn · khớp / khác

Mockup: `thiet-ke/v33/gop-y-gv.html#mk=c2d` + `thiet-ke/v33/gop-y-gv-ghi-chu.md` (luồng B, dòng c2d, dòng "KQ cuối Bổ trợ miễn phí") — chủ SP duyệt 03/12 ("Duyệt cả 3").
Nền: PR #2650 (C — form PA gọn). Luật: N116 (tick hoàn thành Case ở Kết quả cuối) · N126 ㉓ (Mini Test đúng / tổng) · N131 ③ (phần riêng theo loại ở lần ghi cuối, cùng form).
Phần đầu panel (Case gập một dòng, Phụ trách / Hạn) KHÔNG thuộc PR này — giữ như #2650.

## Khung → thành phần → kết quả

| Khung mockup c2d | Thành phần | Kết quả |
|---|---|---|
| Tiến triển · Nhận xét (lần cuối, không Quyết định) | sẵn có `GhiKetQuaPanel` (`lanCuoi` → `quyetDinhChoPa` = []) | GIỮ |
| Số buổi kỳ này điền sẵn | sẵn có (`tuan` mặc định 1) + vạch "Đã dạy a/b → sau khi lưu" | KHỚP — [XM-c2d-1] |
| Mini Test đúng / tổng → % tự tính tại chỗ | `tyLeMiniTest` · `chuPtMiniTest` (sẵn có, #2542) · ô % luôn có chỗ: "– %" khi chưa đủ số (MỚI) | KHỚP (web thêm chữ "câu" + "· dưới 70 %" — trạng thái không chỉ bằng màu) |
| Tổng câu điền sẵn (20) | — | KHÁC — [XM-c2d-2] |
| Ngày làm = hôm nay, ô `ONgay` | sẵn có (`mtNgay` = hôm nay) · nhãn "Ngày làm Mini Test" → "Ngày làm" như mockup | KHỚP |
| Mini Test + Ngày làm một hàng (1440) | `Hang2` sẵn có; 375 mỗi ô một hàng | KHỚP |
| Tick "Lưu xong thì hoàn thành Case" tự bật ≥ 70 %, tắt dưới, GV tắt được | `hoanThanhCaseBatSan` (GD-20d, sẵn có) · `htTay ?? batSan` | KHỚP (bấm thử: 14/20, 70/100 bật · 69/100, 13/20, tổng trống tắt) |
| "Thêm chi tiết · Người dạy · {tên}" gập dưới tick | `ThemChiTiet` (tách từ khối "Thêm chi tiết" của `FormPa` #2650, dùng chung) — mở sẵn khi ô Người dạy có lỗi | KHỚP (kiểu › + viền như #2650 thay ▾ của mockup — một kiểu chung) |
| Nút chân Lưu nháp · Lưu | sẵn có ("Lưu kết quả cuối") | GIỮ |
| Ghi ngày dd/mm · Đổi | web có, mockup không vẽ | GIỮ (thao tác cũ) |

Cổng: 9 / 10 dòng KHỚP hoặc GIỮ (90 %). KHÁC: tổng câu điền sẵn.

## Thao tác TRƯỚC → SAU (lần cuối Bổ trợ miễn phí, trường hợp thường)

| | Trước | Sau |
|---|---|---|
| Ô trên màn | Tiến triển · Nhận xét · Số buổi · Người dạy · Mini Test đúng / tổng · Ngày làm · tick (7) | Tiến triển · Nhận xét · Số buổi (điền) · Mini Test đúng / tổng · Ngày làm (hôm nay) (5) + tick tự bật + "Thêm chi tiết" gập |
| Bấm / gõ | Tiến triển · Nhận xét · (Người dạy lướt qua) · đúng · tổng · Ngày làm · tick · Lưu ≈ 8 | Tiến triển · Nhận xét · đúng · tổng · Lưu ≈ 5 |
| Đổi Người dạy | ô luôn hiện | "Thêm chi tiết" (1 bấm mở) — giữ đủ |

Không mất thao tác. Dữ liệu luật đòi vẫn lưu đủ (đã thử lưu thật trên seed: Tiến triển, Nhận xét, Số buổi 4, Người dạy, Mini Test 14/20 = 0,7, Ngày làm; Case + PA đóng).

## [XM] / để sau
- [XM-c2d-1] Số buổi điền sẵn = 1 (như cũ), mockup vẽ 2. Điền "số buổi còn lại" sẽ biến MỌI lần ghi thành lần cuối (lần cuối Bổ trợ miễn phí = đã dạy + kỳ này ≥ tổng, N131) — không làm khi chưa có dữ liệu "buổi mỗi kỳ".
- [XM-c2d-2] Tổng câu điền sẵn: hiện chưa có nguồn (mini_test.so_cau_tong chỉ có SAU khi ghi). Đề xuất PR máy chủ: trả tổng câu Mini Test gần nhất của cùng nhóm bổ trợ trong CÙNG câu `miniTestHan` (0 câu thêm). Chép vào Việc để sau.
- Ảnh mockup 375: khung c2d cố định, không cuộn được khi chụp — phần form 375 so với mockup 1440.
