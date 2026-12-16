# PR-38b · N251 từng panel — khớp / khác

Không đổi bố cục (K10 không cần mockup mới): chỉ bỏ màn rỗng, thêm khối còn thiếu, đổi ngày. Chủ SP duyệt 16/12 phần Bước tiếp ("Duyệt cả hai").

## Thao tác TRƯỚC → SAU

| Panel | TRƯỚC | SAU | Giữ |
|---|---|---|---|
| Bước tiếp (`PanelBuocTiep`) | Đã chọn: hộp "Đã chọn: … · Đổi · Hoàn tác", ba lựa chọn giấu sau "Đổi" | Ba lựa chọn Kết thúc · Học tiếp · Lộ trình mới luôn hiện, cái đã chọn sáng; dòng "dd/mm/yy · người chọn"; chân "✓ … giờ · Hoàn tác" | Huỷ hẹn, Hoàn tác, Quay lại học, Lịch sử, Gia hạn, dòng lần thi sau |
| Bước tiếp đã chọn — chi tiết (chủ SP 16/12, ảnh #3071) | Dưới lựa chọn chỉ có dòng ngày · người; muốn đổi Target / lớp / ngày phải chọn lại cả lựa chọn | Dưới lựa chọn sáng hiện đủ ô đã lưu, sửa tại chỗ, lưu ngay + "✓ Đã lưu · Hoàn tác" dưới ô: Lộ trình mới (Lộ trình · Môn học · Target · Số lượng MT · Bắt đầu · Lớp), Học tiếp (Target · Lớp · Thi tiếp · Kỹ năng học — cùng ô `KhoiHocTiep`), Kết thúc / Tạm dừng (Từ ngày · Lý do · Có thể quay lại học — cùng ô `KhoiDung`). Sửa = gửi lại lựa chọn + ô mới (`sua: true`, máy chủ gỡ cũ + áp mới một giao dịch); Hoàn tác = về đúng lựa chọn trước. Không sửa được → cùng các ô dạng chỉ đọc | Đổi lựa chọn, Huỷ hẹn, Hoàn tác, Quay lại học, Sửa KQ, Lịch sử |
| Phối hợp SOS theo lớp (`BangPhoiHop`) | Hết HV cần làm → chỉ "Xong việc này ở {lớp}" | Cùng bảng, mọi dòng của việc (Sửa / Hoàn tác ở dòng) + một dòng "✓ Xong việc này ở {lớp}" | Xác nhận n em, Xác nhận / Sửa từng em |
| Phối hợp việc lẻ, Đã thực hiện, Hỏi tình hình | Không Bình luận / Nhật ký | Có `BinhLuanViec` + Nhật ký (`BlNhatKy`) | mọi nút cũ |
| Chấm Speaking hết bài | Màn "Không có bài Speaking chờ chấm" | Mở lớp đầu, dòng "✓ Đã chấm hết" | bảng chấm, Sửa điểm |
| Viết Báo cáo PH, không còn phần của mình | Màn "Không còn phần nào của bạn ở đợt này." | Cùng form, chỉ đọc + lý do chỉ đọc | — |
| SOS việc chính hết lượt (`hetCha`) | "Không còn việc chính · SOS đã đổi", chỉ còn Tuyến | Một dòng "Đã dừng · SOS đã đổi" + nội dung còn lại | Tuyến |
| Khai bậc (`KhaiBacPanel`) lưu xong | Thân thay bằng hộp "Đã lưu" | Ở lại cùng form + dòng "✓ …", sửa tiếp được; chân Việc tiếp / Đóng | Hoàn tác |
| Trả lại (`PanelTraLai`) xong | Không Hoàn tác; chân lặp trạng thái | Nút Hoàn tác (đường `hoanTacTraLai` có sẵn) khi máy chủ cho; chân không lặp | — |
| Xử lý đã xong (`XuLyDaXong`) | `mo={false}` thừa | bỏ | — |
| Báo PH nhiều HV, Báo PH TVV biến thể meeting | Không Việc con | Có `MucViecCon` | Tuyến việc chính (khung) |
| Mọi panel nổi (`KhungPanel`) | Nút "?" nổi bên trái panel (`nutHd`, PR-34 mới tắt ở Vi phạm) | Bỏ ở mọi panel; trợ giúp = nút "?" đầu trang (K6) | ? 375 trong panel có Quy chế (`hoi375`) giữ |
| Theo dõi BC xong | ngày `dd/mm/yyyy` | `dd/mm/yy` | — |
| Ngày trong panel (Bàn giao GVCN / GVBM, Báo PH TVV, Meeting, Sau thi, Trả lại, Việc chính SOS, lịch sử giao việc, Đã bỏ qua) | `shortDate` / `ngay` = `dd/mm/yyyy` | `useNgayHan()` → `dd/mm/yy` trong panel / Công việc, trang khác giữ nguyên | ô `ONgay` không đổi |

## BỎ / GIỮ

- BỎ: nút "Đổi" và màn `KhoiDaLuu` ở Bước tiếp; màn "Đã lưu" Khai bậc; bốn màn chữ (mục 2/4/5/6); ba khoá i18n không còn dùng.
- GIỮ: "Không còn HV nào cần làm" ở `BangPhoiHop` chỉ khi việc không có dòng nào (danh sách rỗng thật, không phải việc xong). "Lớp không còn HV nào đang học." (Bàn giao GV) và "Không có HV nào cần bàn giao." cùng loại danh sách rỗng.

## [XM] / sang PR-38c

- Bước tiếp: bấm lựa chọn khác mở phần nhập ngay dưới + Lưu (Kết thúc / Tạm dừng, Lộ trình mới cần dữ liệu); chưa "đổi ngay không Lưu".
- Bàn giao GV (`ban-giao-gv`) không có đường Mở lại / Hoàn tác ở máy chủ.
- `ban_giao_mon` mở theo khoá cần máy chủ.
- Dòng lớp Phối hợp SOS thiếu khối giao việc; N220 `MgmtTasksPage` chỉ Bình luận.
- Case / NganCase, Meeting nhánh dự phòng, Báo PH TVV meeting chưa có Tuyến (cần dữ liệu tuyến từ máy chủ).
- Bước tiếp chi tiết chỉ đọc (sửa ở hồ sơ): Lộ trình mới đã bắt đầu từ tuần trước, đã có dữ liệu (Test xong, PA…), hoặc lựa chọn cũ không Hoàn tác được — Target cần duyệt Head (target-revision), lớp = Chuyển lớp. Gửi sửa lúc đó → 409, không đổi gì.
- Lộ trình "Khác" (tên tự đặt) chưa đổi tên tại chỗ; chip "Khác" chỉ giữ khi đang là Khác.
- Học tiếp: "Thi tiếp" đã điền không xoá được tại chỗ (chỉ đổi ngày).
- Có sẵn từ PR-38a, đã sửa ở đây: `/my-work/mo` trả `reason: null` → lưu trong panel mở bằng link làm sập trang (`bacNgan(null)`); nay trả chuỗi rỗng.
- Khối Phụ trách / Hạn cho panel mục 9 (`PanelXetKyVong` khối giả…).
