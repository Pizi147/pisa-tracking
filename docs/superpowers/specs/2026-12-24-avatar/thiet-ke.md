# Ảnh đại diện và khối đầu việc (N438)

Khung: `thiet-ke/v71/avatar.html`. **Chờ chủ SP duyệt.** Duyệt xong mới viết kế hoạch code và giao; code đụng `KhoiGiaoViec.tsx` nên làm sau khi N434 vào main.

## Vì sao trông lôm côm

- Ba viền lồng nhau: viền thẻ, viền ô, viền vòng tròn. Thanh đầu trang cũng hai lớp.
- Ô sửa được có khung, ô chỉ xem không khung: cùng ô Phụ trách mà tên lệch nhau 11 px giữa hai việc.
- Ô có ảnh cao 32, ô ngày và Khẩn cấp cao 30.
- Cột Hạn đứng ở 387, 446 hoặc 502 px tuỳ việc.
- Người theo dõi: khoảng cách ảnh với tên (8) gần bằng khoảng cách tới người kế (12).
- Hộp Theo dõi: chip dài ngắn khác nhau, vai và nút ✕ không thẳng hàng.

## Đổi gì

**Một quy tắc:** đang điền thì có khung, đang xem thì không. Rê chuột vào ô sửa được thì hiện nền nhạt.

| Chỗ | Đổi | Tệp |
|---|---|---|
| Mọi ảnh đại diện (24, 28, 40, 72) | bỏ viền; nền `--accent-soft`, chữ `--accent`. Trên thanh đầu: nền trắng, chữ xanh. Trên dòng đang chọn: nền `--surface` | `web/src/index.css` `.anh-nguoi`, `AnhNguoi.tsx` |
| Khối đầu việc | bỏ khung ô Phụ trách, Theo dõi, Hạn, Khẩn cấp; mọi ô cao 32; giữ ▾. Khẩn cấp đang bật vẫn nền đỏ. Cột Hạn cố định 256 px, nhãn 28 px; giá trị thẳng một cột dù sửa được hay chỉ xem; người theo dõi cách nhau 14 | `.kgv`, `.o-bam`, `.nut-khan`, `KhoiGiaoViec.tsx` |
| Hộp Theo dõi | chip thành hàng: ảnh 28, tên, vai, ✕ thẳng cột phải; "+ Thêm người" bên trái, "Đóng" bên phải | `KhoiGiaoViec.tsx` khoảng dòng 1002 |
| Danh sách chọn người | thêm ảnh 28, vai cùng hàng sát phải | hộp chọn người dùng chung |
| Thanh đầu | nút tài khoản bỏ khung, giống nút ? và chuông | `Header.tsx` |
| Chuông, bình luận, hồ sơ, menu tài khoản | chỉ bỏ viền ảnh | dùng chung `.anh-nguoi` |

Giữ nguyên: panel Giao việc mới còn khung ô vì đang điền; mọi thao tác bấm, bàn phím, Hoàn tác; bố cục hẹp dưới 640 px; việc nháp `.vt-kgv`.

Đã thử kiểu này trên web chạy dữ liệu mẫu: bảy loại việc, 1440 và 1280, nền sáng và tối. Lưu ý lúc code: cụm Hạn phải `nowrap`, cột dưới 256 px thì "Khẩn cấp" rớt dòng; lề âm đặt ở ô chứa, không đặt ở nút, không thì tên ba chữ bị xuống dòng.

Phương án khác đã cân nhắc: giữ khung từng ô, bỏ thẻ ngoài. Không chọn vì mỗi việc vẫn có bốn khung nhỏ dài ngắn khác nhau.

Phép kiểm: `prNenTypoMau` (thang cỡ chữ), `kiem-css`, `kiem-khuon-panel`. Tốc độ + compute: không thêm lượt gọi máy chủ.
