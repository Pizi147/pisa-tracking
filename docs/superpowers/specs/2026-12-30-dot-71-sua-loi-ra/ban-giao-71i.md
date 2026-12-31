# Bàn giao Đợt 71i · nhóm 23 "Chữ, màu, con trỏ còn sót"

Nhánh `claude/dot-71i-chu-mau` (từ `origin/claude/dot-71-lan-2`). Không đổi bố cục, không thêm thành phần (chỉ đưa khối GVCN ra `ui/`).

## Đã sửa

| Mã | Gốc | Sửa | Phép kiểm |
|---|---|---|---|
| U1-L01 | Tên lớp CSS viết ghép (`vh vh-${…}`, `tt-${…}`): Tailwind không thấy nên bỏ kiểu trong `@layer` | Bảng tra viết nguyên tên; xoá 24 lớp chết; `kiem-css` báo lớp trong `@layer` không tệp nào viết nguyên chữ (đỏ 29 lỗi trên mã cũ) | `scripts/kiem-css.mjs` |
| U1-L02 | Panel Case tô kết quả cả Case bằng bảng màu của PA (khoá khác nghĩa) | Bảng `CASE_OUTCOME_TONE`: Tiến bộ rõ xanh, Tiến bộ một phần / Không đổi vàng, Tệ hơn đỏ | 71i-1 |
| U1-L06 | Tên loại PA "Tutor" viết cứng | Đọc `tenLoaiPa('tutor')` ("Kèm 1-1 với GV"): Xét kỳ vọng, Kết luận khoá, Kết quả đầu ra FT, Cuối khoá, Mốc quy chế, mô tả PA sinh tự động, câu báo lỗi số buổi, Hướng dẫn | 71i-2 |
| U1-L10 | Kế hoạch Test tự viết khối GVCN riêng | `ui/GvcnLop.tsx` dùng chung; Kế hoạch Test nay ghi tên gọn như Danh sách (rê chuột thấy tên đầy đủ) | 71i-3 |
| U1-L12 | "MT 1", "Mock Test 1" | "MT1": cột Case hồ sơ HV, đầu hồ sơ HV (biểu đồ, bảng), tên mốc SOS | 71i-4 |
| K10-L13 | Hướng dẫn chỉ nói Chi nhánh mặc định một tháng; còn tên khối "Điểm Mock Test của lớp" | Thêm Thi thật, Bảng vận hành (Quản lý); khối điểm: "Điểm Test của lớp" (lớp thường), lớp FT xem tab Mock Test | 71i-5 |
| L1-L08 | Ô soạn bỏ qua `autoFocus` | Xác nhận PA đặt con trỏ ở ô Nội dung, không cuộn panel; ô còn trống mà rời đi thì chưa báo lỗi | 71i-6 |
| L2-L11 | Lịch mở ở tháng của hạn cũ | Ô Hạn đã qua: lịch mở ở tháng này. Ô ngày sinh, vi phạm, ngày thi giữ nguyên | 71i-6 |

## Nhìn khác đi ngoài chữ
- U1-L01 làm sống lại kiểu đã viết sẵn mà trước đây bị bỏ: ngày quá hạn ở "Việc của bạn" (mở dòng HV) nay chữ đỏ, không chấm (V22); trước là chấm xanh, chữ trắng.

## Cần phiên khác sửa (tệp bị cấm ở đợt này)
- `web/src/modules/yThuc/StudentYThucSection.tsx:85`: còn `Mock Test ${r.attemptNo}` → `MT${r.attemptNo}` (U1-L12).

## Giữ nguyên có chủ ý
- Chữ "Tutor" chỉ NGƯỜI dạy: Tutor part-time, ô chọn Tutor của dòng kết quả, "Số lượng Tutor", hạng mục Vận hành "Tutor", loại mục đã xoá "Tutor".
- Câu báo lỗi "dòng Tutor" (`shared/domain/paDongBo.ts`, `server/src/cases/cases.ts`): "dòng Tutor" là dòng người dạy trong bảng kết quả.
- PA cũ trong DB vẫn mang tên / mô tả đã lưu ("Tutor · đến MT2", "Tutor · tính vào buổi Free, có lương GV"): không sửa dữ liệu. PA mới theo quy chế đã tên "Kèm 1-1 · đến MT…" từ trước.

## Bảng thao tác TRƯỚC → SAU
Không bỏ, không thêm thao tác. Khác duy nhất: mở form Xác nhận PA thì con trỏ đã nằm sẵn ở ô Nội dung.

## Để bấm thử cuối
- GV mở Case có PA chờ xác nhận: gõ được ngay; panel không tự cuộn.
- Người giao việc mở lịch Hạn của việc quá hạn: thấy tháng này.
- Head: hộp Xét kỳ vọng, Cuối khoá: câu chữ "Kèm 1-1 với GV" không tràn.

## Đã mở trên trình duyệt (bản chép DB)
- Trước / sau 1440 tối: U1-L01, L02, L10 (và L12 thấy cùng ảnh L02).
- L1-L08: con trỏ nằm ở ô Nội dung, rời đi không báo lỗi. L2-L11: hạn 06/12/26, hôm nay đặt 15/02/27 → lịch mở Tháng 2/2027.

## Máy kiểm
`kiem-*` sạch. `kiem.mjs --tu 1280 --bo 63,19` chỉ còn các chỗ có sẵn ngoài dòng sửa (side-tab, ký tự ⚠, disabled bằng opacity…).

---

# Đợt 71i3 · nhóm 18 "Bản tiếng Anh"

Nhánh `claude/dot-71i3-tieng-anh` (từ nhánh trên + `claude/dot-71j-trang-cong-viec`). Phép kiểm `server/src/tests/prDot71i3.tests.ts`.

## Đã sửa
| Mã | Gốc | Sửa | Phép kiểm |
|---|---|---|---|
| K9-L12 | Câu máy viết ở Mô tả thiếu bản Anh; mẫu một dòng nuốt cả đoạn nhiều dòng; web bỏ cả câu khi còn tên người tiếng Việt | `en/dot71i3.ts`; bộ dịch: mẫu một dòng không khớp chuỗi nhiều dòng, đoạn nhiều dòng dịch từng dòng; ô Mô tả và câu đầu Trao đổi với PH dùng `dich` | 71i3-1, 2, 3 |
| K9-L12 | Một vai hai tên | GVCN = "Core teacher" (hết "homeroom"), TVV = "Consultant" (hết "Counsellor" / "Counselor"), lớp chủ nhiệm = "core class" | 71i3-4 |
| K5-L15 | Tên bước và mô tả Bàn giao môn chưa có bản Anh | Thêm mẫu câu | 71i3-1, 3 |
| K7-L24 | "PA" lẫn "action" | Mọi câu tiếng Anh dùng "action" | 71i3-4 |
| K9-L16 | Câu báo ô trống trùng tên nút "Ghi vi phạm" | "Nhập vi phạm" (EN "Enter the incident"); **chữ tiếng Việt cũng đổi** | 71i3-5 |

## Nhìn khác đi
Chỉ đổi chữ ở bản tiếng Anh (và câu báo "Nhập vi phạm" ở cả hai tiếng). Bảng "GV lớp mới" của việc Nhận thông tin: nhãn "GVCN" nay dịch thành "Core teacher". Không bỏ, không thêm thao tác.

## Đã mở trên trình duyệt (bản chép DB, 1440, tối, tiếng Anh)
Panel việc Vi phạm (GVCN) và Nhận thông tin chuyển lớp (BPXL): Mô tả ra tiếng Anh trọn câu.

## Còn lại (không sửa)
- `web/src/modules/yThuc/KhoiViecChinh.tsx:66-73` (thư mục cấm): Mô tả việc chính in thẳng `cha.moTa`, chưa qua `dich` → bản EN còn tiếng Việt khi là câu máy (`cha.moTaTuDong`).
- Dòng danh sách Công việc bản EN in "1 incidents" (số ít), ngoài nhóm 18.
- Chữ người gõ giữ nguyên tiếng Việt: "Ghi chú GVCN" trong mô tả vi phạm (nhãn đã dịch), tên việc Vận hành.
