# L24 · Lưu trữ gộp + "Tìm trong Lưu trữ" (XM-10) — khớp / khác

Luật: L24 (`00-ke-hoach.md` S4) — Lưu trữ gộp theo cách người dùng nhớ việc + ô "Tìm trong Lưu trữ" (XM-10); > 30 ngày ở Lưu trữ (giữ v34 N142).
Mockup: `thiet-ke/v35/cong-viec.html` khung f0 – f4, g5 (`v35-cong-viec.js`, `GOP_LT`), ghi chú `thiet-ke/v35/cong-viec-ghi-chu.md` dòng 18 + mục F.
Code: `shared/domain/luuTru.ts` (`gopLuuTru`, mới) · `web/src/modules/students/LuuTruPage.tsx` (tab Công việc) · `web/src/modules/congViec/DanhSachViec.tsx` (`DanhSachLuuTru`, link cuối `CumXong`) ·
`web/src/modules/congViec/HoTroHocVienTab.tsx` (`duongLuuTru`, link "Tìm trong Lưu trữ ›") · `web/src/index.css` (`.lt-nhom`, `.cvA-xong` 375). Máy chủ không đổi (dùng `GET /my-work/da-xong?cu=1`).

## Bảng truy vết khung → thành phần → ảnh

| Khung | Ý | Thành phần web | Ảnh | Kết luận |
|---|---|---|---|---|
| f0 | Lưu trữ có tab "Công việc", thứ tự Lớp · HV · Công việc · Đã xoá, số = tổng việc | `TabBar` thêm `viec`, số = tổng `dem` | web-f0-1440-dark · light · 375 | KHỚP |
| f0 | Ô "Tìm trong Lưu trữ…" có kính lúp | ô tìm chung của trang (`<label>` + kính lúp, `pl-8`), placeholder theo tab, `type=search` | web-f0-* · web-f3-tim | KHỚP |
| f0 | Chip kỹ năng ở cột Chi tiết dòng chấm bài (`dongXong`) | `OChiTiet`: `kyNang` hoặc tách từ tên môn của điểm (0 câu thêm) — áp cả Công việc | web-f0-* · web-f0s | KHỚP |
| f1 | Đợt MT mới trước (MT3 → MT1) | `gopLuuTru` xếp theo số MT giảm | web-f0-* · web-f0s | KHỚP |
| f0 | Ngày hoàn thành Từ – Đến | `ONgay` gõ được + nút lịch (luật ô ngày), "Bỏ ngày" khi đã chọn | web-ngay-1440-dark | KHỚP |
| f0 | 5 nhóm việc có số, mở nhóm đầu có việc | `BangNhom` (cùng Công việc), `dem` từng nhóm từ máy chủ | web-f0-* | KHỚP |
| f1 | Chấm bài theo đợt MT (MT1 · Final Test…) | `gopLuuTru` khoá MT# / `ATTEMPT_KIND_SHORT` | web-f1-1440-dark | KHỚP (nhãn "Final Test" — XM 5) |
| f2 | Case / PA theo HV rồi kỹ năng · Vi phạm, Trao đổi PH theo HV · SOS theo HV rồi MT# | `gopLuuTru` + tên HV / MT# từ máy chủ (XM 9) | web-f2-1440-dark · web-sos-1440-dark · 375 | KHỚP |
| f2 | Hồ sơ theo lớp rồi ngày · Vận hành theo tháng | `gopLuuTru` ("Tháng m/y") | phép kiểm `prCvTab` "L24 · gopLuuTru" | KHỚP (kiểm mã, demo không có việc cũ nhóm này) |
| f3 | Tìm → chỉ nhóm / cụm khớp, số nhóm theo tìm | tìm ở máy chủ (`q`), `dem` theo tìm | web-f3-tim-1440-dark | KHỚP |
| f0 | "?" cạnh tiêu đề | nút "?" đầu trang có sẵn (Hướng dẫn màn này) + mục mới "Việc đã xong hơn 30 ngày" ở trang `luu-tru` (5 vai, VI + EN) | — | KHÁC nhỏ — XM 8 |
| f4 | Rỗng: câu nêu không có việc khớp | `EmptyState` trong `DanhSachLuuTru` | web-f4-rong-1440-dark | KHỚP |
| a4 | Tìm ở Chưa hoàn thành, 30 ngày không khớp → "Tìm trong Lưu trữ ›" | `goiXong` + `duongLuuTru` (mang `q`, nhóm, `nguoi`) | web-a4-1440-dark → web-a4-sang-lt-1440-dark | KHỚP |
| b2 | Cuối cụm "Hoàn thành hơn 1 tuần" → link Lưu trữ | `CumXong` hết lượt → "Việc cũ hơn 30 ngày ở Lưu trữ ›" | web-b2-1440-dark | KHỚP (không kèm số — XM 6) |
| g5 | 375: dòng việc xong "✓ MB FT 101" một dòng, cột ngày bên phải | `.cvA-v.cvA-xong` cột 104 px trong container 375 | web-f0-375-dark | KHỚP |
| (không vẽ) | Quay lại về Công việc đúng bộ lọc | nút "‹ Công việc" khi `nguon=cv` (lịch sử; mở thẳng link → `/cong-viec`) | web-a4-sang-lt | Thêm (luật Quay lại về đúng nguồn) |
| f0 | Ô "Mọi lớp" | — | — | BỎ — XM 1 |
| f0 | Ô "Phạm vi" | — | — | BỎ — XM 2 |

## [XM] — chọn khi code, PTA / chủ SP xem

1. **Bỏ ô "Mọi lớp"**: ô Tìm đã khớp mã lớp (máy chủ tìm cả lớp · HV · chi tiết) — thêm ô lớp là hai cách lọc cùng một thứ.
2. **Bỏ "Phạm vi"**: `/my-work/da-xong` trả việc của MỘT người (tôi, hoặc GV `nguoi` khi Head đi từ Công việc của GV đó). Ô chi nhánh cũng ẩn ở tab này.
3. **Bấm dòng → trang của việc** (`href`), không mở panel: panel việc chỉ có ở Công việc; Lưu trữ là chỗ tra lại.
4. **Đầu mục giữ nút gập** như cụm ở Công việc (một danh sách một kiểu) — mockup không vẽ nút gập.
5. **Nhãn "Final Test"** thay "Final" (dùng `ATTEMPT_KIND_SHORT` chung; Thi = thi thật, Test = MT / Progress / Final…).
6. **Link Lưu trữ không kèm số**: đếm việc > 30 ngày cần thêm một câu mỗi lần mở Công việc — không đáng (luật compute).
7. **Số tab Công việc chỉ hiện khi đã mở tab**: vào Lưu trữ không gọi thêm `/my-work/da-xong`.
8. **"?" dùng nút đầu trang có sẵn** (luật L15: trợ giúp = "?" đầu trang), không thêm nút thứ hai cạnh tiêu đề; nội dung là mục hướng dẫn mới.
9. **SOS đã xong có tên HV + MT#** (PTA duyệt sửa trong L24): câu sẵn có ở `viecDaXong.ts` mục 7 thêm `s.full_name`, `a.attempt_no` (0 câu thêm) → `studentName` + `contextLabel` "MT#"; `studentId` giữ null để sổ nghĩa vụ giữ đơn vị lớp. Ô HV của dòng SOS đã xong ghi tên (`DanhSachViec` `moiEm`). Phép kiểm `prN91` N91-9. Ảnh `web-sos-1440-dark` · `web-sos-375-dark`: demo không có Phối hợp SOS đã xong (chỉ "Báo PH TVV" thuộc Trao đổi PH) → thêm TẠM 3 dòng vào DB demo cục bộ, ngày demo 20/01/2027, chụp xong xoá.
10. **Vận hành trong demo = 0**: gộp theo tháng chỉ kiểm bằng phép kiểm mã.

## Thao tác TRƯỚC → SAU

| Trước | Sau | Lý do |
|---|---|---|
| Việc xong > 30 ngày: Công việc ghi "ở Lưu trữ" nhưng Lưu trữ chỉ có Lớp · HV · Đã xoá | Lưu trữ có tab Công việc: 5 nhóm, gộp theo đợt / HV / lớp / tháng, tìm + khoảng ngày | L24 |
| Tìm ở Công việc không ra việc cũ → hết đường | "Tìm trong Lưu trữ ›" mang sẵn chữ tìm + nhóm + người | XM-10 |
| Cuối cụm "Hoàn thành hơn 1 tuần" không có lối tiếp | "Việc cũ hơn 30 ngày ở Lưu trữ ›" | L22 / L24 |
| Lưu trữ "‹ Học viên & Lớp" | Đến từ Công việc: "‹ Công việc" về đúng bộ lọc; mở từ Học viên giữ như cũ | Quay lại về đúng nguồn |

Không mất thao tác: tab Lớp · HV · Đã xoá, Quay lại học, chọn nhiều, ô chi nhánh (ba tab cũ) giữ nguyên.

## Ảnh

Scratchpad `lt\anh\` (không commit): `web-*.png` (f0 1440 tối / sáng + 375, f1, f2, f3-tim, f4-rong, ngay, a4, a4-sang-lt, b2) cặp với `mock-*.png` (f0 – f4, a4, b2, g5).
DB demo, ngày 14/09/2026, tài khoản Trần Ngọc Hà (5 việc trong Lưu trữ). Kịch bản bấm thử `lt\chup.mjs`: ĐẠT hết.

Bộ ảnh có dữ liệu `lt\anh2\` (kịch bản `lt\chup2.mjs`, ĐẠT hết, kể cả Quay lại giữ URL / tab / nhóm / chữ tìm / ngày): DB demo cục bộ đã migrate, đặt **Ngày demo 20/10/2026**
(`PUT /api/demo/config`, không sửa bảng) để việc demo xong tháng 7 – 9 thành > 30 ngày; xong trả về 14/09. Hà: Chấm bài 9 · Case 12 · Ý thức 14 · Hồ sơ 4 · Vận hành 0.
Speaking chụp bằng GV Phạm Thu Trang (`web-f0s-1440-dark`).

## Tốc độ + compute

- Vào Lưu trữ: 0 request thêm (tab Công việc chỉ tải khi mở).
- Mở tab: 1 request `/my-work/da-xong?cu=1&nhom=…` (đường sẵn có, trả `dem` cả 5 nhóm + danh sách một nhóm); nhóm đầu rỗng → thêm 1 request sang nhóm đầu có việc.
- Đổi nhóm / tìm / đổi ngày: 1 request. Gộp làm ở máy khách (`gopLuuTru`, O(n) trên lượt đã tải). Máy chủ không đổi → trần `tocDoDuong.ts` giữ nguyên.
