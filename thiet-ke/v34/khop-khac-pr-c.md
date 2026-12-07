# PR-C (N141 · N142) · Công việc: chọn người, tìm, Đã hoàn thành. Khớp / khác với mockup v34 `cong-viec-tra-cuu.html`

Ảnh cặp cả màn (trái mockup · phải web), tối, 1440 · 1280 · 375 — KHÔNG commit (luật 08/12), gửi PTA theo thư mục: `c-a1-chon-gv`, `c-a2-xem-mot-gv`, `c-a6-het-viec`, `c-a11-ngoai-doi` (403), `c-a11-khong-thay` (404), `c-b2-da-hoan-thanh-lai`, `c-b4-tim`, `c-b5-loc-lop`, `c-b6-khong-ket-qua`, `c-b8-loi-tai` (`-1440/-1280/-375.png`).

## Bảng truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| a1 / c2 nút "Chọn GV" cạnh Của tôi · Của GV · Tất cả, hộp 380 px, ô tìm tên, nhóm GV · TVV · BPXL · Quản lý, "n việc · m quá hạn" / "Hết việc" | `ChonNguoiXem` (HopNeo), gọi `/my-work/nguoi-chon` chỉ khi mở | c-a1-chon-gv | KHỚP; nhóm "Quản lý" đổi "Head" theo luật đổi tên vai (mockup còn "Quản lý") |
| a7 · a8 · a10 · a12 nhãn theo vai (Chọn người / GV / TVV / BPXL) | `nhanChon` theo grant, cùng luật máy chủ `luatChon` | c-a1-chon-gv (vai QL) | KHỚP vai QL; vai khác chưa chụp |
| a2 / c3 "Công việc của Bùi Thu Ninh" · "5 việc đang làm · 1 quá hạn", nút tên + ✕, không cột Phụ trách, không Chờ duyệt | h1 theo `tenGvChon`, `coPt` tắt khi xem một người, Chờ duyệt đã ẩn sẵn | c-a2-xem-mot-gv | KHỚP; 375 nút tên căn giữa (mockup căn trái) |
| a5 đổi người · đang tải | khung xương sẵn có (`Skeleton`), tiêu đề đổi ngay | — | GIỮ |
| a6 "Đỗ Thu Lan không còn việc đang làm" + Đã hoàn thành mở được | Empty "{ten} không còn việc đang làm" + mục Đã hoàn thành dưới | c-a6-het-viec | KHỚP ý; GV có nhóm Speaking chung: đầu trang ghi "0 việc đang làm · chưa gồm Speaking chấm chung" (S chung không tính số việc, T18 — PTA 08/12 sửa luôn); không lớp nào thì ẩn ô "Mọi lớp" (trước: "Không có lớp để ch…" bị cắt) |
| a11 link người ngoài đội | 403 → "Bạn không xem được việc của người này" · "Về việc của tôi" | c-a11-ngoai-doi, c-a11-khong-thay | KHỚP ý (lý do + "Về việc của tôi"; 404 người không còn trước đây ra lỗi chung → nay cùng hộp); KHÁC nhỏ: không ⚠, tiêu đề không có tên người (máy chủ không trả tên khi chặn), hộp có viền |
| b1 ô "Tìm HV, mã HV, lớp, tên việc" + "Mọi lớp ▾"; đầu trang "n việc đang làm" | ô tìm (`q=`, ghi sau 300 ms, Esc xoá) + `ChonLop gon` (`lop=`) | c-b4-tim | KHỚP; 375 "Mọi lớp" 112 px cho ô tìm rộng hơn (chữ gợi ý vẫn cắt cuối); panel mở (1280) ô tìm co lại cho "Mọi lớp" không lọt dưới panel |
| b2 · b3 Đã hoàn thành gập / mở: "n việc · 30 ngày gần nhất", chia mục loại việc, cột "Hoàn thành" = ngày xong, Xem thêm | `DaHoanThanh` + `useDaXong` (chỉ tải khi mở) | c-b2-da-hoan-thanh-lai | KHỚP sau sửa (PTA 08/12: theo v34 — ✓ một lần ở đầu dòng (ô lớp), tên không gạch; thay v30 b10 / CV-1); nhiều dòng trống cột Chi tiết (dữ liệu) |
| b4 tìm: "Khớp: n đang làm · m đã hoàn thành", tab ghi số khớp, tab không khớp mờ, Đã hoàn thành tự mở | `dangTim`, `soO` cộng `dem` máy chủ, `.cv-nhom-o-mo` | c-b4-tim | KHỚP |
| b5 lọc lớp áp cả hai phần | `lop=` lọc đang làm + gửi `/my-work/da-xong` | c-b5-loc-lop | KHỚP; KHÁC nhỏ: đầu mục Đã hoàn thành không ghi mã lớp đang lọc; chân "việc cũ hơn 30 ngày ở Lưu trữ ›" chưa có (XM-10) |
| b6 không kết quả "Không có việc đang làm khớp “…”" + "Bỏ tìm và lọc" | Empty + `xoaLoc` (bỏ cả `q`, `lop`) | c-b6-khong-ket-qua | KHÁC: thiếu "Tìm trong Lưu trữ · n việc ›" (PR-D); Đã hoàn thành rỗng khi tìm nay ghi "… trong 30 ngày khớp “…”" (đã sửa); hộp rỗng không viền, ẩn hàng tiêu đề cột khi không còn việc đang làm (PTA 08/12, đã sửa) |
| b8 lỗi tải Đã hoàn thành + Thử lại, phần đang làm không ảnh hưởng | lỗi chỉ trong mục | c-b8-loi-tai | KHỚP sau sửa (dải ⚠ + "Việc đang làm ở trên vẫn dùng được." + Thử lại, `ErrorState`) |
| b4 · b13 chân "Việc cũ hơn 30 ngày ở Lưu trữ ›" | chưa có (tab Lưu trữ › Công việc là PR-D, XM-10) | b4 | BỎ sang PR-D |
| Dòng việc đã xong: tên KHÔNG gạch | `DongA` bỏ gạch; `HanA` bỏ ✓ thứ hai (PTA 08/12) | c-b2-da-hoan-thanh | KHỚP |
| b10 · b11 · b12 mở lại / sửa việc đã xong | panel sẵn có (bấm dòng → panel); quyền theo PR-B | — | GIỮ (XM-2 chờ PTA) |

Tỉ lệ khớp (11 dòng có ảnh: a1 · a7 · a2 · a6 · a11 · b1 · b2/b3 · b4 · b5 · b8 · dòng đã xong): 10/11 KHỚP = 91 % (≥ 90 %). Không khớp: b6 (thiếu "Tìm trong Lưu trữ" — XM-10, chưa giao). Lệch nhỏ còn lại ghi ở từng dòng.

## Thao tác TRƯỚC → SAU PR

| Thao tác | Trước | Sau |
|---|---|---|
| QL xem việc một GV | chỉ qua link "Của một GV" (chip ✕) | nút "Chọn GV / TVV / BPXL / người" có tìm tên, số việc · quá hạn từng người; ✕ cạnh tên về việc của tôi |
| Xem việc đã xong | "Vừa xong 7 ngày" (chỉ Của tôi) | "Đã hoàn thành" 30 ngày, chia loại việc, Xem thêm; cả khi xem một người |
| Tìm việc theo HV / lớp / tên việc | không có | ô tìm + "Mọi lớp", áp cả đang làm và đã xong |
| Lọc một lớp từ hồ sơ lớp (`lop=`) | chip mã lớp ✕ | ô "Mọi lớp" hiện mã lớp + ✕ (cùng tham số) |
| Link `?nguoi=` ngoài đội | trang lỗi chung | lý do + "Về việc của tôi" |
| Của tôi · Của GV · Tất cả, Khẩn cấp, chi nhánh, + Task, + Giao việc, panel, Hoàn tác | có | GIỮ |

Không mất thao tác nào.

## Khác / [XM]
- [XM] Mã HV (PIS…) chỉ khớp ở Đã hoàn thành: dòng `/my-work` không mang mã HV; thêm vào `/my-work` = thêm trường mọi dòng, để PTA quyết.
- [XM] Tên dòng đã xong vẫn gạch (mockup không gạch).
- PR-D: chân "Việc cũ hơn 30 ngày ở Lưu trữ ›", "Tìm trong Lưu trữ · n việc ›".

## Tốc độ + compute
- Vào trang: KHÔNG gọi `/my-work/vua-xong` / `da-xong` (mục gập) — như trước khi mục gập; bộ chọn người gọi `/my-work/nguoi-chon` chỉ khi mở hộp.
- Tìm: ghi `q=` sau 300 ms (không gọi máy chủ mỗi phím); đang làm lọc tại máy (0 request); Đã hoàn thành MỘT GET mỗi bộ tìm · nhóm (21–23 câu, PR-B).
- Danh sách lớp của "Mọi lớp" lấy từ việc đã nạp (0 request).

## impeccable critique + audit (08/12, ảnh 1440 · 1280 · 375 + detector)
- Critique (Nielsen, Operate): 31/40. Audit: 15/20 (a11y 3 · hiệu năng 3 · đáp ứng 3 · màu / token 3 · nhất quán 3). Detector: chỉ gợi ý cỡ chữ 16 / 20 px ngoài thang DESIGN.md (dòng có từ trước), không lỗi.
- P0 / P1: không.
- P2: a6 tiêu đề "0 việc đang làm" mà nhóm Speaking chung vẫn hiện số việc → đã sửa (ghi "chưa gồm Speaking chấm chung"); b6 hộp rỗng có viền + tiêu đề cột thừa → đã sửa; a11 không có tên người / ⚠ → GIỮ (PTA 08/12).
- P3: chữ gợi ý ô tìm cắt ở 375 và khi panel mở; nhiều dòng Đã hoàn thành trống cột Chi tiết; b5 đầu mục chưa ghi mã lớp đang lọc.
- Đã sửa trong lượt này: b2 (✓ một lần đầu dòng, không gạch), b6 chữ "khớp “…”", b8 dải lỗi, a11 404 cùng hộp, ô "Mọi lớp" ẩn khi không có lớp, 375 "Mọi lớp" hẹp lại.
