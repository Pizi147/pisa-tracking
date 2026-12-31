# Bàn giao Đợt 76d: một chữ "meeting", CVXL và BPXL (N584, N592 ⑦)

Nhánh `claude/dot-76d-meeting` (cắt từ `83928f5b4`). Chỉ đổi chữ. Không migrate, không thêm câu SQL, không đổi khoá, mã, đường API, tên cột.

## Chữ trước → sau

| Trước | Sau |
|---|---|
| Xếp lịch họp (với HV / PH) | Xếp lịch meeting (với HV / PH) |
| Kết quả họp (với HV / PH) | Kết quả meeting (với HV / PH) |
| Huỷ họp · Khôi phục họp · Đã huỷ họp | Huỷ meeting · Khôi phục meeting · Đã huỷ meeting |
| Họp dd/mm · Chờ họp · Đã họp · Lịch họp | Meeting dd/mm · Chờ meeting · Đã meeting · Lịch meeting |
| Buổi họp · cuộc họp · buổi gặp | meeting |
| gặp HV · gặp PH (chữ phần mềm viết) | meeting với HV · meeting với PH |
| Cột "Họp" ở Tổng quan | Meeting |
| Trao đổi với PH · Meeting CX/GĐCN | Trao đổi với PH · Meeting CX/GĐCN với HV |
| Meeting CX/GĐCN (sau Mock) · HV | Meeting CX/GĐCN với HV (sau Mock) |

## CVXL (người) và BPXL (bộ phận, quyền)

| Chỗ | Nay |
|---|---|
| Đầu Hồ sơ lớp, hộp đổi người xếp lịch, ô tìm người | CVXL |
| Nhãn vai cạnh tên người: bình luận, Giao việc, Tổng quan | CVXL |
| Cột Phụ trách khi việc chưa có tên người: "CVXL", "CVXL chi nhánh" | CVXL |
| Chuyển lớp, "Việc sẽ giao", hộp chuyển người | CVXL |
| Tuyến "CVXL nhận thông tin", nhật ký "Xác nhận đã nhận thông tin (CVXL)" | CVXL |
| Mô tả việc "ai làm gì", trợ giúp nói về người làm | CVXL |
| Câu chặn quyền ("Chỉ BPXL … xếp được", "lead BPXL", "vai BPXL") | giữ BPXL |
| Bộ lọc vai ở Phân tích › Vận hành và nhãn vai theo bộ lọc đó | giữ BPXL |
| Tab Trợ giúp "BPXL", mục "BPXL làm / không làm" | giữ BPXL |

Trong mã, `vai: 'BPXL'` vẫn là mã để so hạn và lọc; lúc vẽ đổi bằng `chuVaiNguoi` (`web/src/ui/HopGiaoViec.tsx`).

## Chữ đã lưu

Dữ liệu không sửa. `chuHeThong` (`shared/domain/chuHeThong.ts`) đổi lúc đọc, chỉ đúng nguyên một mẩu phần mềm từng ghi; câu người dùng gõ giữ nguyên. `tenTheoDoi` và `xepTin` đi qua bảng này nên tên cũ vẫn mở đúng panel.

## Chỗ giữ

- "Họp đơn vị", "kỳ họp", "họp tuần": họp quản lý.
- "gặp khó khăn", "gặp lỗi", "Kỹ năng gặp khó".
- Chữ mẫu "Ví dụ: Gặp phụ huynh tại trung tâm": câu người dùng tự gõ.
- Tên bậc, cách xử lý đã cấu hình ("Meeting CX/GĐCN", "+ MEETING CX/GĐCN"), tên hạn trong nhật ký cũ.
- Từ khoá tìm trợ giúp (`tuKhac`): vẫn tìm được bằng "họp".
- Dữ liệu mẫu (seed).

## Cần PTA quyết

1. Tiêu đề chung "Meeting CX/GĐCN" (panel khi đang tải, "Việc · Meeting CX/GĐCN", loại ở Đang theo dõi) chưa thêm "với HV", vì gồm cả meeting vi phạm với PH. Đề xuất: giữ.
2. Phân tích › Vận hành còn chữ "BPXL" dưới tên việc và ở bộ lọc vai. Đề xuất: giữ, vì đó là vai để lọc.

## Phép kiểm

- `scripts/kiem-quy-uoc.mjs`: thêm mục `meeting` (chặn chữ cũ; có một ngoại lệ ghi lý do).
- `server/src/tests/prDot76d.tests.ts`: chữ đã lưu, dòng theo dõi cũ, tin cũ trong DB.
- Câu mong đợi trong các phép kiểm cũ đổi theo chữ mới. `prEn`: bốn khoá "meeting" được phép trùng bản Anh.
- TD4-a (`tocDo`): chụp lại bốn mã. Đã so JSON nền ↔ nhánh: cùng khoá, cùng dòng, cùng thứ tự, chỉ khác chữ.

Đã chạy, đạt: typecheck · mọi `kiem-*` · `tocDo` 99/99 · các tệp phép kiểm có chữ liên quan hoặc đọc tệp nguồn đã đổi. Chưa chạy `npm run check` đầy đủ.

`kiem.mjs --tu 1280 --bo 63,19` trên tệp giao diện đã sửa: 15 phải sửa · 18 nên xem, **y hệt bản nền** (markup có sẵn, đợt này chỉ đổi chữ).

## Thấy khi chụp ảnh (1440 và 1280, nền tối, trước / sau)

Không màn nào tràn ngang. Một chỗ cắt chữ có từ trước: Tổng quan của CX ở 1280, cột "Đang thiếu" cắt "Trao đổi với PH · Meeting v…" (bản nền cắt "… · Họp với H…").

## Để bấm thử cuối

- Head / CVXL: một meeting SOS đã xếp lịch từ trước, mở từ Công việc và từ chuông cũ.
- TVV: dòng "Trao đổi với PH · Meeting CX/GĐCN với HV" ở cả ba chỗ (Công việc, Đã hoàn thành, hồ sơ HV).
- GVCN: khung Chọn bước SOS, tên bước vẫn gọn một cột.
- Head: Hồ sơ lớp đổi CVXL phụ trách; chuyển lớp xem "Việc sẽ giao".
