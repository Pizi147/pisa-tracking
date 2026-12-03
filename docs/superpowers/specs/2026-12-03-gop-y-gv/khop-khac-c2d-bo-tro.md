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
| Tổng câu điền sẵn (20) | c2d-xm: `miniTestTong` (máy chủ, cùng câu `miniTestHan`) → `mtTong` điền sẵn, sửa được | KHỚP (có dữ liệu cùng lớp + lượt + kỹ năng; không có → trống) |
| Ngày làm = hôm nay, ô `ONgay` | sẵn có (`mtNgay` = hôm nay) · nhãn "Ngày làm Mini Test" → "Ngày làm" như mockup | KHỚP |
| Mini Test + Ngày làm một hàng (1440) | `Hang2` sẵn có; 375 mỗi ô một hàng | KHỚP |
| Tick "Lưu xong thì hoàn thành Case" tự bật ≥ 70 %, tắt dưới, GV tắt được | `hoanThanhCaseBatSan` (GD-20d, sẵn có) · `htTay ?? batSan` | KHỚP (bấm thử: 14/20, 70/100 bật · 69/100, 13/20, tổng trống tắt) |
| "Thêm chi tiết · Người dạy · {tên}" gập dưới tick | `ThemChiTiet` (tách từ khối "Thêm chi tiết" của `FormPa` #2650, dùng chung) — mở sẵn khi ô Người dạy có lỗi | KHỚP (kiểu › + viền như #2650 thay ▾ của mockup — một kiểu chung) |
| Nút chân Lưu nháp · Lưu | sẵn có ("Lưu kết quả cuối") | GIỮ |
| Ghi ngày dd/mm · Đổi | c2d-xm: bỏ dòng riêng (dễ lẫn ô Ngày làm) → ô "Ngày ghi" trong "Thêm chi tiết" cạnh Người dạy (tóm tắt thêm "Ghi ngày dd/mm" khi khác hôm nay) | KHỚP (mockup không vẽ dòng này; ghi muộn vẫn làm được) |
| ⓘ "Từ 70 %…" cạnh nhãn Mini Test | c2d-xm: `Truong nutI` — ⓘ quy chế (`DongQuyChe kieu="i"`, giữ ngữ cảnh "?") cạnh nhãn, không đứng trơ đầu hàng nút | KHỚP |

Cổng: 9 / 10 dòng KHỚP hoặc GIỮ (90 %). KHÁC: tổng câu điền sẵn.
Sau c2d-xm: 11 / 11 dòng KHỚP hoặc GIỮ (100 %).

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

## c2d-xm (nốt phần lệch, 03/12 tối)

Quyết định PTA Plan 03/12 (XM-c2d-2): tổng câu điền sẵn = tổng câu lần ghi Mini Test **gần nhất** của HV có bài Final gốc **cùng lớp + cùng lượt Final**
(kind · tuần · lượt số) **+ cùng kỹ năng** (nhóm bổ trợ của bạn đó có Case cùng kỹ năng). Không lấy lớp khác / kỹ năng khác; không có → để trống; ô vẫn sửa được.
Lý do không dùng "cùng nhóm bổ trợ": `nhom_bo_tro` = `mt:{bài Final của CHÍNH HV}` — mỗi nhóm chỉ có một dòng Mini Test, ghi xong là hết chờ → gần như không bao giờ điền được.
Một câu con trong câu `miniTestHan`: GET /cases/:id **1 câu / PA Bổ trợ miễn phí trước → 1 câu sau**, 0 lời gọi thêm. Phép kiểm FPG-6.

ⓘ quy chế ở form Kết quả PA (mọi loại, cùng `GhiKetQuaPanel`) — một luật: cạnh nhãn nó giải thích.

| Form | Trước | Sau |
|---|---|---|
| Kết quả cuối Bổ trợ miễn phí (c2d) | ⓘ đầu hàng nút, dưới "Ghi ngày" (375: một mình một dòng) | ⓘ cạnh "Mini Test *" (như mockup) |
| Kết quả kỳ (có Quyết định) | như trên | ⓘ cạnh "Quyết định *" |
| Kết quả cuối khác (không Quyết định, không Mini Test) | như trên | ⓘ cuối dòng "Ghi ngày dd/mm · Đổi" (mở Đổi: cạnh nhãn "Ngày ghi") |
| Lần cuối Bổ trợ miễn phí không ô Mini Test (HV vắng · Không làm Mini Test; GV cũ ghi nốt) — hiếm | đầu hàng nút | giữ đầu hàng nút |
| Sửa lần ghi | không ⓘ | không ⓘ (hàng chỉ còn nút → ẩn ở 375, nút ở chân) |

## Thao tác TRƯỚC → SAU (c2d-xm)

| | Trước | Sau |
|---|---|---|
| Ngày ghi (ghi muộn) | dòng "Ghi ngày dd/mm · Đổi" luôn hiện → bấm Đổi → ô ngày | "Thêm chi tiết" (1 bấm mở) → ô Ngày ghi — giữ đủ |
| Tổng câu Mini Test | gõ tay mọi lần | điền sẵn khi bạn cùng lớp + lượt + kỹ năng đã ghi; gõ đúng → ≈ 4 bấm / gõ |
| ⓘ quy chế | 1 bấm (đầu hàng nút) | 1 bấm (cạnh nhãn) |

Không mất thao tác. Số buổi điền sẵn giữ 1 (XM-c2d-1, không đổi).
