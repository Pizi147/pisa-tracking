# Bàn giao Đợt 16b · không làm chung nhiều HV (N374)

Nhánh `claude/dot-16b-go-lam-chung`, chưa có PR. **Chỉ vào main sau 16a**: chưa có khoá gộp mới của 16a thì dòng gộp Xử lý vi phạm và Trao đổi với PH sau Meeting vẫn còn, mà panel nhiều HV của chúng đã gỡ.

## Đã xong
- Phương án: bỏ bảng ghi một lần cho nhiều HV, nút "Xác nhận cả" và "Chọn cả". Mỗi HV một Case, lưu riêng, "HV tiếp ›" như cũ.
- Xử lý vi phạm và việc của TVV sau Meeting ở Công việc: chỉ còn panel của từng HV.
- Máy chủ: gỡ `POST /interventions/xac-nhan-pa-lo`, hoàn tác của nó, và `GET /interventions/chon-pa` (kế hoạch không nêu tên, nhưng chỉ bảng cũ gọi).
- Công việc: cột Lớp rộng sẵn 99 px, đủ mã 11 ký tự; việc đã xong tải về không đẩy cột. Mã 13 ký tự (chỉ có ở dữ liệu mẫu) vẫn làm cột giãn.
- Hướng dẫn GV: "Việc có nhiều HV" ghi mỗi HV lưu riêng.
- Nháp: không thêm mã; ô Nhập điểm dùng `khoaGopCua` nên theo luật của 16a. Phép kiểm viết sau khi gộp 16a.

## TRƯỚC → SAU
| Thao tác | Trước | Sau |
|---|---|---|
| Xác nhận PA nhiều HV | "Xác nhận cả · n HV", một nội dung chung | mở từng HV, "Xác nhận PA", "HV tiếp ›" |
| Chọn PA nhiều HV | "Chọn cả · n HV" | mở từng HV, chọn PA của HV đó |
| HV thiếu Mô tả | viết ngay trong bảng (N364) | viết ở Case của HV đó; máy chủ vẫn chặn chọn PA khi thiếu |
| Hoàn tác xác nhận PA | cả nhóm một lần | từng HV |
| Trao đổi với PH, Kết quả PA, Nhập điểm nhiều HV | như cũ | không đổi |

## Phép kiểm cũ đã bỏ (canh thứ không còn)
N272 (a7) ô chung · Đợt 8 nhãn nội dung GV · D11-40, D11-45 chọn PA cả nhóm · OV13c-8 dừng khi sắp hết giờ (chỉ có ở lô) · hai phép đo tốc độ của lô. Các ca còn lại chuyển sang từng HV. Phép đo mới: xác nhận PA một HV ≤ 80 câu SQL trên dữ liệu ×3 (đo được 74).

## Kết quả kiểm (sau khi gộp main `678fcff12`)
- tsc web và máy chủ: 0 lỗi. 114 tệp phép kiểm liên quan đạt; 8 bước `kiem-*` tĩnh đạt. Phép đo tốc độ: 97 đạt.
- Chưa chạy check đầy đủ.
- Máy kiểm giao diện báo 1 chỗ thiếu viền bàn phím ở `CaseLo.tsx`: chưa thử bằng bàn phím.
- `prDot22c` đỏ trên máy Windows khi `ChuyenLopPanel.tsx` xuống dòng kiểu CRLF; đổi sang LF thì đạt. Lỗi của phép kiểm đó, không thuộc 16b.

## Còn lại
1. Gộp 16a: phép kiểm Nháp; Việc 5 ("Việc tiếp ›"); gọn `PanelBaoPhNhieu.tsx` còn Chuyển lớp; chữ thừa ở `DanhSachViec.tsx`.
2. 18c vào main: `web/src/modules/yThuc/`, `POST /classes/:id/y-thuc/lo/xu-ly`.

## Để bấm thử cuối
- GV có dòng "Xác nhận PA · n HV": xác nhận HV đầu, sang HV kế, Hoàn tác một HV; HV khác giữ nguyên.
- HV thiếu Mô tả: chọn PA bị chặn, viết Mô tả xong thì chọn được.
- Đi hết danh sách HV trong panel Phương án chỉ bằng bàn phím, thấy viền ở ô đang đứng.
