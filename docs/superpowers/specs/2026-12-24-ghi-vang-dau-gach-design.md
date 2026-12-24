# Ghi vắng bằng dấu "-": một cách cho mọi lớp (N410, Đợt 26)

Mockup: `thiet-ke/v65/ghi-vang.html` (nền tối: thêm `#toi` vào địa chỉ). Trạng thái: **chủ SP đã duyệt mockup 24/12**. Kế hoạch: `2026-12-24-ghi-vang-dau-gach/ke-hoach.md`.

## Vì sao
GV gõ "-" thì bài dời sang tuần sau, nhưng ô ở tuần sau đã hiện sẵn "-". GV không biết đó là dấu của tuần trước, xoá đi thì mất lần vắng và bài chạy về tuần cũ. Nút Vắng của lớp thường nằm trong ⋯ nên ít người thấy. Admin bấm Vắng ở Kế hoạch Test không biết lần này dời hay huỷ.

Đích: nhìn ô là biết phải làm gì (trống = chưa có điểm), biết trước kết quả khi ghi vắng, và không ai mất dấu vắng vì xoá nhầm.

## Các cách đã cân nhắc
1. **Ô tuần mới để trống, dưới ô ghi "vắng W2 SEP" (CHỌN, "làm cả gói nhé").** Mock Test đang làm đúng như vậy, lớp thường theo cho giống.
2. Giữ "-" ở ô mới, thêm chữ giải thích. Rẻ hơn, nhưng ô vẫn trông như đã xong và vẫn xoá nhầm được.
3. Bỏ dấu "-", chỉ còn nút Vắng. GV đang quen gõ "-" khi nhập cả cột, bỏ đi thì chậm hơn.

## Cách làm
| # | Màn | Đổi thành |
|---|---|---|
| 1 | Ô điểm lớp thường, tuần mới sau khi vắng | Ô trống, tổng số câu có sẵn, dưới ô "vắng W2 SEP" (`chuDoiVang`, như Mock Test). Gõ điểm là lưu. Gõ "-" là vắng tiếp. Xoá trống ô không gỡ vắng nữa |
| 2 | Mọi ô trống người xem được nhập (lớp thường và Mock Test) | Bấm vào ô thì hiện nút ngay dưới ô: "Vắng → W4 SEP", hoặc "Vắng → huỷ bài" khi lần này sẽ huỷ. Nút nổi, không đẩy hàng; thay chỗ dòng "vắng …" khi có. Không vào thứ tự phím Tab, vì bàn phím đã có "-" |
| 3 | Sau khi ghi vắng | Câu báo sẵn có, kèm Hoàn tác: "Đã ghi vắng …, dời W4 SEP" |
| 4 | ⋯ của ô | Thêm "Bỏ vắng, về W2 SEP" (chỉ người gỡ được, `goDau`), có Hoàn tác. "Vắng" ghi luôn tuần đích |
| 5 | Xem lại tuần cũ | Giữ như nay: ô "-", dưới ô "→ W3 SEP", xoá "-" ở đây vẫn là bỏ vắng |
| 6 | Cột Kết quả | Bỏ dòng "L dời sang W3 SEP" khi đang đứng ở chính W3 SEP; thay bằng dòng môn còn thiếu như các HV khác |
| 7 | Mọi chỗ đếm | Ô trống ở tuần mới là chưa có điểm: màn chấm một kỹ năng (`MotKyNang`) thôi tính là đã nhập; Lịch Test "Còn trống", "Chỉ ô còn trống" và số bài chờ chấm ra cùng một số |
| 8 | Bảng Nhập điểm nửa màn | Đủ mọi cột, cột Kết quả không đè cột bên cạnh, ở 1440 và 1280 (cột tên co giãn; bảng nay rộng 844 trong chỗ 678) |
| 9 | Admin: hộp kỹ năng ở Kế hoạch Test | Dưới tuần của kỹ năng ghi "vắng W2 SEP". Bấm Vắng mở hộp nhỏ ngay dưới nút (thay tấm nửa màn), dòng đầu nói kết quả của đúng lần này: "Dời L sang W4 SEP" hoặc "Vắng lần 2: huỷ bài L" |
| 10 | Admin: Kế hoạch Test, lớp thường | Có ô số "Vắng · n HV" như Fast Track, bấm là lọc |

## Không đổi
- Luật dời và huỷ (N38, N342): Mock Test vắng lần hai thì huỷ; lớp thường dời mãi, không tự huỷ; tuần thi đã qua từ 2 tuần thì "Đã huỷ".
- Không thêm chuông cho Admin. Quyền ghi và gỡ vắng giữ nguyên.
- Dữ liệu đang có không phải sửa: chỉ đổi cách hiện và cách nhận lệnh. 34 ô đang hiện sẵn "-" sẽ thành ô trống kèm dòng "vắng …".

## Để người viết kế hoạch lo
Tên hàm, chỗ đặt phép kiểm, trần tốc độ của danh sách lớp khi đếm thêm lớp thường (gộp một câu, không N+1), thứ tự với 25a và nhánh giao diện vì cùng đụng `ScoreEntry.tsx`, `LuoiThuong.tsx`, `HopKyNang.tsx`.
