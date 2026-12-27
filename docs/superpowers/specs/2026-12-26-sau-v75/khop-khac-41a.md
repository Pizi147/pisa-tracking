# Khớp, khác: 41a, bài quá 30 ngày

Khung duyệt: `thiet-ke/v75` màn 3, khối Thiếu điểm (`c-3-thieu.js`) và panel "Bài quá 30 ngày" (`C.moCu`, `c-0-chung.js`). Ảnh 1440 và 1280, nền tối, ở scratchpad của phiên, không commit.

## 1. Khung → thành phần → ảnh
| Khung | Thành phần web | Ảnh cặp (trái web, phải khung) | Kết quả |
|---|---|---|---|
| Cuối khối: "Quá 30 ngày · n bài ›" | `KhoiThieuDiem` | `cap-thieu-head`, `-gvcn`, `-admin` | KHỚP |
| GV bộ môn: không có dòng này | `KhoiThieuDiem` | `cap-thieu-gvbm` | KHỚP |
| Panel nửa màn, tên và "Lưu trữ · n bài" | `PanelQuaHan30` | `cap-panel-head`, `-gvcn`, `-admin` | KHỚP |
| Năm cột: Học viên, Lớp, Đợt, Thiếu, Điểm; HV, lớp, đợt ghi một lần | `PanelQuaHan30` | như trên | KHỚP |
| Ô chấm được có viền, ô chỉ xem là chữ trơn | `.qh30 .phai > button` | `cap-panel-gvcn` | KHỚP |
| Chữ "GV chưa chấm" | `OChuaCham` | như trên | KHÁC: web ghi "chưa chấm" (`lan-7.md`, PTA ①) |
| Chữ thân bảng 15 px | `.qh30` | như trên | KHÁC: 14 px, vì 15 không có trong thang chữ của app (K-CHU-1) |
| Bài S chưa ai chấm | `PanelQuaHan30` | như trên | Web ghi "Chưa ai nhận", cùng chữ với khối Thiếu điểm |
| Lưu trữ › Công việc | `LuuTruPage` | `vien-toi`, `vien-sang` | Khung không vẽ; một dòng như ở khối, mở cùng panel |

Khác khung có từ trước, không thuộc phần này: nút gập có viền, thanh "Dữ liệu demo", chữ "Danh sách học sinh".

## 2. Thao tác TRƯỚC → SAU
| Trước | Sau | |
|---|---|---|
| Chip "Đã huỷ · quá hạn chấm", bấm để nhập | Chữ "chưa chấm", bấm để nhập | ĐỔI CHỮ |
| Nhập điểm ô quá hạn phải chọn "Thi tuần" | Không hỏi, giữ tuần thi cũ. Ô huỷ thật vẫn hỏi | BỎ bước thừa |
| Toast "bỏ huỷ" khi nhập ô quá hạn | "Đã lưu … — chấm bù · Hoàn tác" | ĐỔI CHỮ, thêm Hoàn tác |
| Khôi phục ở ô quá hạn, bấm thì báo lỗi | Chỉ hiện khi có điểm cất | BỎ nút không dùng được |
| Vắng, Huỷ điểm, Dời hạn chấm ở ô quá hạn: máy chủ từ chối | Không hiện | BỎ nút không dùng được, [XM] 1 |
| Dời lịch ở ô quá hạn (Head, MT) | Như cũ | GIỮ |
| Nhận xét, lịch sử ô | Như cũ | GIỮ |
| Mọi thao tác ở ô trong hạn, ô có điểm, ô huỷ thật | Như cũ | GIỮ |
| Lưu trữ: bốn tab, lọc ngày, lọc lớp | Như cũ, thêm một dòng ở Công việc | GIỮ, THÊM |
| Khối Thiếu điểm: gập, Theo lớp, Theo GV, bấm dòng sang đúng tuần | Như cũ, thêm dòng cuối | GIỮ, THÊM |
| Hoàn tác điểm ở Hồ sơ HV: phải tải lại trang mới thấy | Màn đổi lại ngay | SỬA LỖI |

## 3. Bấm thử (dữ liệu mẫu, 14/09/26)
| Chỗ | Vai | Kết quả |
|---|---|---|
| Panel, ô MT | GVCN | "chưa chấm" → 7.0, số bài 19 → 18; Hoàn tác về 19 |
| Panel, ô lớp thường | GV bộ môn | Gõ 22, Tab, 40, Enter → 22/40, số bài 6 → 5; Hoàn tác khi ô đang mở lại vẫn về "chưa chấm" |
| Hồ sơ HV, bảng điểm | GVCN | Chấm, Hoàn tác đều đổi tại chỗ |
| Lưới Test, lớp thường | GV bộ môn | Chấm, "✓ Đã lưu · Hoàn tác" tại ô, về như cũ |
| Lối vào | GVCN, GV bộ môn, Head, Admin, Quản trị | Số ở dòng bằng số ở panel |
