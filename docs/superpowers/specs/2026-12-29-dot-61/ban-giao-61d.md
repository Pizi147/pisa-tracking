# Bàn giao 61d · lô 6 và lô 7 (ý 46 đến 59)

Nhánh `claude/dot-61d-loi-bam-thu`, dựng trên 61b, sẽ gộp vào PR 3683. Không migrate, không đổi quyền, không đổi ai nhận tin. Phép kiểm: `server/src/tests/prDot61d.tests.ts`.

| Ý | Nguyên nhân | Sửa ở đâu | Đã kiểm |
|---|---|---|---|
| 46 | Hộp điểm mở từ phiếu MT coi cả phiếu là "trong hộp", nên › ✕ và nền của phiếu đóng luôn | `trongHopKhac` (`ui/useBamNgoai.ts`), `HopNhapDiemHop.tsx`; `HopKyNang.tsx` báo đang sửa cho phiếu. `HopSEx` vốn đã hỏi | App 1440, 1280: ›, ✕, Esc, nền, có và không gõ dở |
| 47 | `saveScore` trả như đã ghi khi ô đã dời mà tuần mới chưa tới; Hoàn tác vì thế gỡ mất lần vắng trước | Máy chủ từ chối ở `attempts.ts`, `absence.ts`, `regular.ts` (`CAU_DA_DOI_VANG`); nút Vắng mờ. Gửi lặp trong 15 giây vẫn vô hại nhưng không mời Hoàn tác | D61d-47a, b, c; app: nút mờ, gõ "-" báo tại chỗ |
| 48 | Đầu mục đếm phần của người xem (luật TE-7, B2-09, có phép kiểm `prAuSoQl`), bảng hiện cả lớp người khác | Giữ cách đếm, thêm chữ "Bạn · 1 lớp · còn 1 bài" (`KhoiNo.tsx`) | App |
| 49 | Sai chữ | "Đã xoá {mon}" (`HopThaoTacMt.tsx`) | App |
| 50 | Câu hỏi nằm ở chân hộp, hộp đã cuộn khỏi màn | `KhungHop`: ngoài màn thì đưa ô về giữa rồi hỏi | App: "Gõ tiếp" từ y 1711 về 776 |
| 51 | Câu báo không nói ai nhập, ở đâu | `regular.ts` | D61d-51, app (BPXL) |
| 52 | Tab đi theo thứ tự nút | `LuoiTienDo.tsx`: Tab xuống ô nhận xét kế, Shift + Tab qua mọi nút như cũ | App |
| 53 | Excel lấy tên GV của HV đầu tiên | `xuatBaoCaoPh.ts`: khác GV thì tên theo từng cột HV. PDF, xuất riêng HV vốn đúng | D61d-53 |
| 54 | `quenBanXem` bỏ lời gọi đang bay, không ai gọi lại | `useApi.ts`: khối chưa có dữ liệu thì tự gọi lại (chữa mọi nơi dùng) | D61d-54, app |
| 55 | Mở phần đầu của người mới, phần đó GV cũ chưa từng giữ; đổi tiếp thì link trỏ người ở giữa | `baoCaoPh.ts` (`quaViecBc`, `khongXem`), `nguoiVietBc.ts` (dòng "từng giữ" đi theo ô, sửa tên trong tin cũ tại chỗ), `moViec.ts`, `TabBaoCaoPh.tsx` | D61d-55a, b, c (kể cả người ngoài và phần khác vẫn bị chặn), app |
| 56 | Có bản ghi là tính "Nháp" | `trongBc` (web) và `CO_NHAP_SQL` (máy chủ, cả số nháp ở việc GV) | D61d-56, app |
| 57 | Báo cáo ghi ngày vi phạm, khung Ý thức ghi ngày xử lý, không nói rõ | Hàng vi phạm ngoài kỳ thêm "xử lý 09/12"; dòng xử lý ở Lịch sử ghi "Xử lý" dưới ngày và "Vi phạm 19/10/26" | App; không có phép kiểm riêng |
| 58 | Nút tròn và khung báo đè chân form | `index.css`: chừa 64 px bên phải chân form; khung báo sang góc trái dưới như Công việc. Nút tròn không dời | App, đo ba điểm của nút Lưu |
| 59 | Không nghe `online` | `VietBc.tsx`: có mạng lại thì gửi các bài chưa lưu | App: trước 3 giây chưa lưu, nay đã lưu |

## Phép kiểm cũ đã sửa
- `prBaoCaoPh` BC-20: dữ liệu dựng là bản ghi trống, nay có một mức mới là "nháp" (ý 56). BC-26: đổi tên biến trong câu soi mã.
- `prEn`: cho phép khoá mẫu `CAU_DA_DOI_VANG` (chỗ hiện đi qua `loi()` / `t()`).

## [XM]
- Ý 48: kế hoạch ghi "đếm cùng phạm vi với bảng", nhưng cách đếm là luật đã chốt. Đã chọn nói rõ chữ, không đổi số.
- Ý 55: tin đã đọc cũng được sửa tên người viết tại chỗ (vẫn là đã đọc, không báo lại).
- Ý 56: bản ghi chỉ còn mức đặt sẵn từ đợt trước cũng tính là chưa viết.
- Ý 58: khung báo ở góc trái dưới che một phần cột Công việc và danh sách HV trong 10 giây.

## Để bấm thử cuối
- Ý 46: hộp kỹ năng (`HopKyNang`) mở từ phiếu MT, sửa dở rồi bấm › ✕.
- Ý 57: vi phạm gộp nhiều ngày trong một lần xử lý.
