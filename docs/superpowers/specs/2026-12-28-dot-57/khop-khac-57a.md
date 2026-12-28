# Khớp / khác · 57a Kết quả đầu ra lớp thường

Khung: `thiet-ke/v75/y/b-3-dau-ra.js`, hàm `B.veCuoiKhoa` (màn 8, MB FOU 14). So ở 1440 và 1280, tối và sáng, dữ liệu mẫu.

## Truy vết khung

| Khung | Web | Kết quả |
|---|---|---|
| Hàng đầu "Final W1 SEP · 5 HV · 0/5 đã chốt" | `dauTrang` | KHỚP; web thêm hạn chốt, Lọc, Lưu nháp, Hoàn tác lượt chốt (GIỮ) |
| ☐ + chọn tất cả ở tiêu đề | `coTick` | KHỚP |
| Học viên | `oTenEm` | KHỚP; thêm "Chờ bàn giao", "đã sửa", bổ trợ (GIỮ) |
| Final %, bấm ra điểm từng môn | `nutDiem` | KHỚP |
| Kết quả: ✓ Đạt / Không đạt / Chờ Final | `.kqt-kq` | KHỚP; ở thẻ hẹp nằm dưới Final |
| Nhận xét GVCN | `ONhanXetKhoa` | KHỚP với GVCN; Head đọc chữ ([XM] 1) |
| Bước tiếp "Lên BE · gợi ý", Lớp mới, Tuần | `oHuong`, `oLop`, `oTuanDong` | KHỚP |
| Nút Chốt cuối dòng | `chotDong` → `chot` | KHỚP |
| "✓ ngày" + Bỏ chốt, hộp lý do cạnh nút | `HopNeo` | KHỚP; lý do không bắt buộc ([XM] 3) |
| Tích nhiều HV: thanh áp chung + "Chốt n HV" | `dauTrang` | KHỚP; thêm Ngay hôm nay, Lưu nháp (GIỮ) |
| Người không chốt: cột Quyết định, "Head chưa chốt", "gợi ý" dưới bước tiếp | `data-k='xem'` | KHỚP |
| Dải nhóm của web cũ | – | BỎ, thay bằng nút "Chọn" ở hàng đầu ([XM] 4) |

## Thao tác TRƯỚC → SAU (Hồ sơ Lớp từ 1280)

| Thao tác | Trước | Sau |
|---|---|---|
| Chốt một HV | Tích → xuống thanh cuối → Chốt | Bấm Chốt ở dòng |
| Chốt nhiều HV | Tích → thanh cuối | Tích → hàng đầu → Chốt n HV |
| Áp chung bước tiếp, lớp, tuần, Ngay hôm nay | Thanh Áp | Hàng đầu khi có tích |
| Hộp giao việc | Sau khi bấm Chốt | Như cũ |
| Hoàn tác lượt chốt | Hàng đầu | Hàng đầu, thêm ở thông báo cho riêng HV vừa chốt |
| Sửa quyết định, Bỏ sửa | Ở dòng | Như cũ |
| Bỏ chốt | "Huỷ quyết định" trong phần sửa | Ở cuối dòng, hộp nhỏ cạnh nút, có Hoàn tác |
| Lưu nháp | Thanh cuối | Hàng đầu |
| Nhận xét một HV (GVCN) | Gõ → Lưu nhận xét | Rời ô là lưu, Hoàn tác tại ô |
| Nhận xét chung nhiều HV | Áp vào ô → Lưu nhận xét | Ghi cho n HV, lưu ngay |
| Hai người cùng sửa nhận xét | Báo lỗi | Báo tại ô: Lưu đè / Lấy bản mới |
| Lý do khác gợi ý, Tạm dừng (quay lại, xem lại), Target, Kỳ vọng FT / MT0 | Dưới dòng | Như cũ |
| Reset bậc vi phạm | Khi chốt | Từng HV, trong phần dưới dòng |
| + Mở lớp mới, Bàn giao, Lọc, bổ trợ | Có | Như cũ |
