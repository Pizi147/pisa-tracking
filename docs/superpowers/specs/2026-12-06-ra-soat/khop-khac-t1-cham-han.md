# T1 cham-han · L45 · L41 · L42 · L12 · L46 — khớp / khác

Nguồn: `docs/chuyen-giao-lms/luat-cong-viec.md` L12 L41 L42 L45 L46 (chủ SP 07/12). Không đổi bố cục, không mockup mới.
Ảnh cặp (Edge headless qua CDP, seed demo, ngày demo 14/09/2026): scratchpad PTA `anh-t1/<màn>-<1440|375>-<toi|sang>-<truoc|sau>.png` — không commit.

## Truy vết

| Yêu cầu | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| L45 ô Chi nhánh có mọi CN khác + số việc; CN không bài → "Không có bài S chờ chấm" | `baiChamSpeaking` trả `dsCn` · `ChamSpeakingMuc` | speaking-cn-khac (GV id 9) | KHỚP — trước: không có ô (chỉ 1 CN có bài); sau: `Cẩm Phả (0) · Hải Dương (2) · Uông Bí (0)` |
| L42 ẩn PH ở bảng hồ sơ lớp (TVV) | `BangHoSoLop` cột `ph` | hoso-lop-tvv (TVV id 27, MB FT 101) | KHỚP — cột Phụ huynh bỏ, các cột dàn đều hết bề ngang |
| L42 ẩn PH ở panel Trao đổi với PH | `PanelBaoPhTvv` | trao-doi-ph (`bao-ph:14`) | KHỚP — bỏ dòng "Phụ huynh 0910 …" |
| L42 ẩn PH ở hồ sơ HV / danh sách CX | `DauHoSo` · `DanhSachHvLop` | hoso-hv-tvv · ds-hv-cx | KHỚP |
| L12 chữ hạn sáng đậm hơn | token `--late-rgb` / `--soon-rgb`, `.cvA-hn` | han-sang (GV id 7, sáng) | KHỚP — đo trên nền trắng: quá hạn 6,43 → 7,57:1 · sắp hạn 5,87 → 6,43:1 |
| L41 xếp tên kiểu Việt | máy chủ (6 tệp) | — | phép kiểm máy chủ |
| L46 seed không chốt SOS sai | seed + `prN134` | — | phép kiểm máy chủ |
| Giao diện tối | không đổi | các ảnh `toi` | GIỮ |

## [XM] để sau (không do PR)
- Danh sách Học viên & Lớp 1440: ô "Chi nhánh · Mọi chi nhánh" xuống hai dòng (có từ trước).

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau | Lý do |
|---|---|---|---|
| Chọn chi nhánh ở Speaking CN khác | chỉ CN đang có bài (ô ẩn khi chỉ 1 CN) | mọi CN khác + số việc | L45 |
| Xem tên / SĐT PH | có | ẩn | L42 (tạm, cờ `HIEN_PH`) |
| Nhập PH (Sửa thông tin HV, Sửa cả lớp) | có ô | không ô | L42 |
| Gọi PH (Case, panel một em, thẻ CX) | có | ẩn | L42 |
| Mọi thao tác khác | — | giữ nguyên | |
