# Khớp, khác: 40a-2, ô nhập điểm và chân hộp chấm

Khung duyệt: `thiet-ke/v75` màn 3 (hộp chấm Writing, Listening, Speaking, Admin; Chấm lớp thường). Ảnh 1440 và 1280, nền tối, ở scratchpad của phiên, không commit.

## 1. Khung → thành phần → ảnh
| Khung | Thành phần web | Ảnh cặp (web, khung) | Kết quả |
|---|---|---|---|
| Lớp thường, đứng ở ô trống: nút Vắng ở chỗ tổng | `ODiemThuong` | `cap-thuong-gvcn-vang`, `cap-thuong-gv-vang` | KHỚP: "Vắng" một dòng, 28 px, chữ 13; tuần dời tới ở `title`, `aria-label` và toast sau khi bấm |
| Vừa lưu: "✓ Đã lưu", "Hoàn tác" ở chỗ tổng | `ODiemThuong` | `cap-thuong-gvcn-luu`, `cap-thuong-gv-luu` | KHỚP |
| Gõ sai: viền đỏ, "Từ 0 đến n" dưới ô | `ODiemThuong` | `cap-thuong-gvcn-sai`, `cap-thuong-gv-sai` | KHỚP |
| Hộp Listening: chân ba nút | `HopNhapDiemHop` | `cap-gvcn-L` | KHỚP; hai nút Lưu mờ khi hộp trống |
| Hộp Writing: chân ba nút | `HopNhapDiemHop` | `cap-gv-W` | KHỚP |
| Hộp Speaking: chân ba nút, Người chấm | `HopNhapDiemHop` | `cap-gvs-S` | KHỚP |
| ⋯ của Admin: Huỷ điểm, Xoá kỹ năng khỏi MT | `thaoTacO`, `HopThaoTacMt` | `cap-admin-menu`, `cap-head-menu` | KHỚP; ghi "Writing", không ghi "Writing Task 1" |
| Panel Chấm ở Công việc | `LuoiThuong` trong panel | `p-1mon`, `p-2mon`, `p-4mon-gvcn`, `p-4mon-head`, `p-4mon-pet` (đuôi `-vi`/`-en`, `-1440`/`-1280`, `-vang`/`-luu`/`-sai`) | Khung không vẽ; làm như ở lưới: Vắng, ⋯, "✓ Đã lưu · Hoàn tác" cạnh ô nhập, các cột môn bằng nhau |

Khác khung có từ trước, không thuộc phần này: ô Fast Track trống là khung nét đứt (khung vẽ nút "Chấm"), ô tổng sửa được ở từng hàng (khung chỉ có tổng chung).

## 2. Thao tác TRƯỚC → SAU
| Trước | Sau | |
|---|---|---|
| Panel: một khối "18 / 25" chung viền, ⋯ ở góc trên ô | Hai ô rời như ở lưới, ⋯ cạnh ô | ĐỔI HÌNH |
| Panel: ✓ cạnh tên HV sau khi lưu | ✓ chỉ ở ô vừa lưu ("n ô chưa lưu" cạnh tên vẫn còn) | BỎ chỗ lặp |
| Hộp Fast Track trống: bấm Lưu thì nhắc "Ô còn trống" | Nút Lưu mờ; Enter vẫn nhắc | ĐỔI |
| Bài đã có điểm: "Lưu · bài tiếp" sang bài sau | Như cũ, không mờ | GIỮ |
| Nút Vắng nổi dưới ô, đè hàng dưới | Nút Vắng ở chỗ ô tổng | ĐỔI CHỖ |
| Toast "Đã lưu · Hoàn tác" khi sửa điểm ở lưới | Hoàn tác ngay tại ô, cả lần nhập đầu | ĐỔI, thêm |
| Toast khi ghi vắng, xoá trống ô, huỷ điểm | Như cũ | GIỮ |
| "Số câu đúng (77) không thể lớn hơn tổng" | "Từ 0 đến 25" | ĐỔI CHỮ |
| Tab điểm → tổng → ⋯; Enter, mũi tên, "-", Esc, dán | Như cũ | GIỮ |
| Sửa tổng riêng một HV, tổng chung cả cột | Như cũ | GIỮ |
| Hộp Fast Track: nút Vắng trong thân | Ở chân hộp; đang gõ điểm thì ẩn, giữ chỗ | ĐỔI CHỖ |
| Chân hộp: Lưu · bài tiếp rồi Lưu · đóng | Lưu · đóng rồi Lưu · bài tiếp, nút chính bên phải | ĐỔI THỨ TỰ |
| Enter trong hộp = Lưu · bài tiếp | Như cũ | GIỮ |
| ⋯: Vắng, Bỏ vắng, Khôi phục, Dời lịch, Huỷ điểm | Như cũ | GIỮ |
| Xoá kỹ năng khỏi MT: chỉ ở hồ sơ Mock, Kế hoạch Test | Thêm ở ⋯ hộp chấm (Head, Admin) | THÊM |
| Xoá kỹ năng: toast không có Hoàn tác | Có Hoàn tác, điểm về theo | THÊM |
