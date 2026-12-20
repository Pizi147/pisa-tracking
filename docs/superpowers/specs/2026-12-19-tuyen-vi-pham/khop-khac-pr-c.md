# PR-C · Một khuôn panel cho mọi loại việc (N293, N294, N295 ⑱ ⑲, N296, N297): khớp / khác

Mockup đã duyệt: `thiet-ke/v44/panel-chung.html` (1440, tối). Kế hoạch: `ke-hoach-pr-c.md`. Bấm thử theo N299: mở từng màn vừa sửa một lần; agent bấm một lượt cuối đợt 1 (C + F + 88). Không migrate.

## 1. Truy vết khung → thành phần

Ảnh cặp mockup | web: `cap-<khung>.png` ở scratchpad (K14, không commit).

| Khung | Phần | Tệp | Kết quả |
|---|---|---|---|
| mọi khung | Thứ tự khối: khối đầu, Mô tả việc chính, Case, Mô tả việc con, Kết quả, Tuyến, + Việc con, Bình luận, Nhật ký | `KhuonThan.tsx`, `KhungViecChung.tsx` | KHỚP |
| mọi khung | Chân: Đóng trái, "Việc tiếp ›" phải, cao 36 | `chanViec`, `KhungPanel.tsx` | KHỚP |
| `tay` | Việc tạo tay: HV và lớp ở dòng 2, "Việc này" ở bước Thực hiện | `MgmtTasksPage.tsx` | KHỚP |
| `tvv` | Việc con SOS của TVV, tên "Trao đổi với PH" | `PanelBaoPhTvv.tsx` | KHỚP |
| `cx` | Họp SOS của GĐCN / CX, có Mô tả việc chính + Case | `PanelMeeting.tsx` | KHỚP |
| `cxvp` | Họp vi phạm, danh sách vi phạm dưới Mô tả việc chính | `PanelMeeting.tsx`, `TraLai.tsx` | KHỚP |
| `vp` | TVV, vi phạm: "Trả lại" trên từng dòng | `PanelBaoPhTvv.tsx`, `TraLai.tsx` | KHỚP |
| `bpxl` | Xếp lịch họp: chỉ Mô tả + Kết quả, không Case, không Mô tả việc chính, không ô ngày giờ | `PanelMeeting.tsx` | KHỚP |
| mọi khung | "Đang theo dõi" là nút, cùng cỡ "+ Giao việc" | `BangNhom.tsx`, `index.css` | KHỚP |
| mọi khung | Tuyến: mọi bước đóng khi mở panel (N296 ②) | `KhoiTuyen.tsx` | KHỚP |

## 2. Khác khung, có lý do

| Chỗ | Khung | Web | Lý do |
|---|---|---|---|
| Case & phương án | "5 kỹ năng · MT4 · SOS 3" | "5 kỹ năng" | MT và mức SOS đã ở dòng 2 và Mô tả việc chính (K6) |
| Mô tả việc chính SOS | câu đầu + 2 dòng | thêm 3 dòng GVCN / TVV / CX | chữ máy sẵn có của việc SOS, không đổi |
| Khẩn cấp, sửa Mô tả ở việc tay | người nhận thấy | chỉ người giao, Head, GĐCN, QT | quyền sẵn có, không đổi |
| Khối Vi phạm trong Tuyến | bước đầu có mũi tên | không có mũi tên khi danh sách đã hiện ở Mô tả việc chính | không đọc hai lần cùng một nội dung (N296 ③, K6) |
| Nút "Quay lại việc chính" ở việc xếp lịch họp vi phạm | có | chỉ có ở họp SOS | BPXL không được mở việc xử lý vi phạm (N293); họp SOS thì mở được |
| Danh sách trái | chữ "SOS 3 · MT4" | chip S3 | danh sách sẵn có, ngoài phạm vi |

## 3. Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Hoàn thành / mở lại | khối đầu, chân hoặc thẻ trong thân | một chỗ: khối đầu |
| Chọn ngày giờ họp | ô riêng | **BỎ** (N293 ③), ghi ở Kết quả; lịch cũ đọc ở bước BPXL trong Tuyến |
| Hoàn thành phần họp của người khác ngay trong việc TVV | thẻ họp | **BỎ** khỏi việc TVV; người có quyền mở bước đó ở Tuyến |
| Khôi phục họp | thẻ họp | ⋯ |
| Trả lại vi phạm | trong bước Tuyến | dòng vi phạm ở Mô tả việc chính của việc báo PH; việc họp của GĐCN / CX chỉ đọc (PTA chốt 20/12) |
| Sửa Mô tả việc chính (SOS, vi phạm) | hộp nổi / mở việc chính | tại việc con, đúng quyền |
| Sửa Mô tả ở việc Xử lý đã xong, lúc chờ Head duyệt đổi bậc | được | **CHẶN** tạm, ô chỉ đọc "Chờ Head duyệt đổi bậc" |
| Hoàn thành việc chính SOS từ việc con tay | nút trong thân | "Quay lại việc chính" rồi bấm |
| Mở hồ sơ lớp | nút ở chân | tên lớp ở dòng 2 |
| Chọn Ngày gọi / Ngày ở việc báo PH | ô | **BỎ** (N294 ②), lấy ngày bấm Hoàn thành; ngày cũ vẫn hiện |
| Hoàn thành việc có vi phạm GV đã rút | bấm được | **BỎ** (N295 ⑱), chữ "Đã rút" mờ; GV khôi phục thì nút trở lại |
| Mở lại việc | hộp hỏi | mở ngay, có Hoàn tác (N295 ⑲) |
| Gõ Kết quả rồi bấm Việc tiếp / Đóng / ✕ | lưu rồi đi | lưu, hỏi "Hoàn thành luôn?" (N294 ①) |
| Dải "Lịch họp đổi" trong việc TVV | trong thân | **BỎ** (N296 ④), đọc ở chuông, Tuyến |
| Bỏ việc / Đề nghị bỏ ở việc TVV | nút trong thân | ⋯ |
| Nút sang việc kế | mỗi panel một chữ | "Việc tiếp ›"; Trả lại, chỉ xem, theo dõi BC, lịch MT nay cũng có |
| Nút trái ở chân | Đóng / Thôi / không có | luôn "Đóng" |
| Trả lại cả lần, Huỷ họp, Dịch, ảnh, Khẩn cấp, đổi người, hạn, theo dõi, + Việc con, bình luận | có | giữ |

## 4. Sửa lỗi có sẵn

| Lỗi | Trước | Sau | Phép kiểm |
|---|---|---|---|
| Mở lại việc quá hạn rồi Hoàn tác | Việc về xong nhưng giữ hạn mới | Trả đúng hạn cũ | PRC-12 |
| Hoàn thành lại phần xếp lịch | Xoá ngày giờ họp đã lưu | Giữ | `prC` |
| Chữ đợt vi phạm sau lọt vào việc của lần trước | Có | Mỗi lần đọc chữ của mình | `prC` |
| Hoàn thành việc có vi phạm đã rút | Máy chủ nhận | Từ chối | `prC` |
| Mở lại, đổi hạn, rồi Hoàn tác | Hạn vừa đổi bị đè | Giữ hạn vừa đổi | PRC-19 |
| Hoàn tác "Hoàn thành" việc báo PH đang chờ GV sửa | Yêu cầu trả lại mất | Trở lại "Chờ GV sửa" | PRC-20 |
| Huỷ họp | Bước biến mất hoặc ghi "GVCN đưa Meeting về Cần xử lý" | Bước ghi "Huỷ họp", không tính vào số bước | PRC-21, SOSYT-4b |
| Số thứ tự trong Mô tả có gạch đầu dòng xen giữa | "1." lặp lại | 1, 2, 3 | `prDinhDang` |

## 5. Số đo (câu đọc dữ liệu mỗi lần mở, bản chép)

| Panel | main | PR-C |
|---|---|---|
| Trao đổi với PH, SOS | 34 | 33 |
| Trao đổi với PH, vi phạm | 23 | 23 |
| Khối đầu việc báo PH vi phạm | 25 | 24 |
| Khối đầu Ghi kết quả họp / Xếp lịch / GVCN meeting | 25 / 24 / 24 | 25 / 24 / 24 |

Việc TVV của Meeting bớt thêm một request (`useMeeting`). `/my-work`, chuông, hàm đêm không đổi.

## 6. Danh sách vi phạm và form Xử lý (N302 ①, mockup chủ SP duyệt 20/12: form Xử lý, việc TVV)

| Khung | Phần | Tệp | Kết quả |
|---|---|---|---|
| form | Hai khối "Vi phạm" (bên phải "Đưa vào xử lý n / m") và "Xử lý" | `XacNhanXuLyPanel.tsx` | KHỚP |
| form, TVV | Hàng tên cột Ngày · Vi phạm · Người ghi; ô tích 18, ngày 76, người ghi 116, hàng từ 60 | `DongViPham.tsx`, `index.css` (`.vp-*`) | KHỚP |
| form, TVV | Cột vi phạm hai hàng: kỹ năng, loại ở trên; nội dung in đậm ở dưới | `DongViPham.tsx` | KHỚP |
| form | Nhóm "Chờ quyết" nền vàng; "Đã ghi nhận, nhắc nhở" nền xám, dòng chữ mờ | `NhomViPham` | KHỚP |
| form | Khối Xử lý: nhãn trái 132, ô bên phải, kẻ mảnh giữa các trường; Chèn nằm ở thanh công cụ của ô | `.xl-the` | KHỚP |
| TVV | "Xử lý {bậc}" ở bên phải tiêu đề Vi phạm, "Trả lại" ở cột cuối | `KhoiGiaoViec.tsx`, `TraLai.tsx` | KHỚP |

Khác khung, có lý do:

| Chỗ | Web | Lý do |
|---|---|---|
| Cỡ chữ tên vi phạm | 16 (mockup 15) | thang chữ của web là 12, 13, 14, 16, 20, 26 (phép kiểm K-CHU-1) |
| Người ghi tên dài | xuống dòng trong cột | cột giữ 116 để mọi dòng thẳng nhau |
| Việc TVV nhiều HV | danh sách nằm trong thẻ của từng HV, không có tiêu đề "Vi phạm" riêng | thẻ đã ghi "Vi phạm · bậc" ở đầu (K6) |
| Xem lần xử lý cũ từ Lịch sử vi phạm | chỉ danh sách theo kiểu mới, phần còn lại của panel giữ nguyên | mockup không vẽ panel này |

Thao tác TRƯỚC → SAU:

| Thao tác | Trước | Sau |
|---|---|---|
| Chỉ ghi nhận, Xử lý vi phạm · n | đầu khung lớn | đầu khối Vi phạm |
| Chèn bậc và vi phạm vào mô tả | nút dưới ô | nút trong thanh công cụ của ô |
| Giải thích "Tệp các vi phạm tự gộp vào" ở nhãn Tệp | có | **BỎ**, dải "Từ vi phạm · n" đã nói điều đó (K6) |
| Sửa vi phạm ở việc bị trả lại cả lần | cạnh nhãn | cột cuối của dòng |
| Chọn bậc khi vượt / không nâng / ngoài thang, cảnh báo gửi Head, Xác nhận cấp bậc, Từ vi phạm · n, Lịch sử gập, Khôi phục, Thu hồi, lỗi tại ô, dải Head từ chối | có | giữ |
