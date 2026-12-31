# Đợt 78: bộ quy ước chung (N589, N590)

**Mục tiêu:** mỗi thứ một kiểu trên cả web, theo `thiet-ke/v80/quy-uoc.html` và `DESIGN.md` mục "Quy ước chung (N589)".
**Mở khi:** Đợt 77 (77a đến 77e) đã vào main, vì đợt này chạm khoảng 170 tệp web. Làm trước 76d (chữ "meeting"), hai việc cùng chạm chữ.
**Không đổi:** dữ liệu, máy chủ (trừ chữ máy chủ gửi ra), quyền, thao tác. Không migrate.

| Phần | Làm gì | Tệp | Mở khi | Model · effort |
|---|---|---|---|---|
| **78a** Nền dùng chung | thành phần và lớp CSS cho: mục đang chọn, Xem thêm, số cạnh tiêu đề, chip bậc, nhãn S1 S2 S3, "Đang mở", chữ trạng thái việc; hàm hiện phần trăm, tỉ số, ô trống, ngày, tháng. Có sẵn thì mở rộng, không viết thêm bản mới | `web/src/ui/*`, `shared/` | đầu tiên, một mình | Opus · high |
| **78b** Số và thời gian | "—" thành "–" (khoảng 108 tệp), phần trăm và tỉ số (khoảng 48), ngày thiếu năm, tháng | rải khắp, thay bằng lệnh rồi soi từng chỗ | sau 78a | Sonnet · high |
| **78c** Danh sách, Hồ sơ, trang lớp | các dòng còn lại | `web/src/modules/{students,classes}/*` | sau 78b | Sonnet · high |
| **78d** Công việc, Nhắc việc, Test, Phân tích, Tổng quan, Quản trị | các dòng còn lại; "Muộn" thành "Quá hạn" | các thư mục còn lại | sau 78b, cùng lúc 78c | Sonnet · high |

**Màu theo mức (N590, đã duyệt):** thành phần chung nhận mức `ok | soon | late | không` từ nơi gọi; một hàm chung tính mức điểm lớp thường từ ngưỡng của đúng lớp và đúng bản cấu hình (`nguongThuongTai`, "Đạt từ" của lớp), so trên tỉ lệ CHƯA làm tròn. Cách đã cân nhắc và bỏ: tô mọi phần trăm theo một ngưỡng chung (màu không có nghĩa, dễ thành xếp hạng GV).

**Dễ sai:** 69,6 % hiện "70 %" nhưng chưa đạt thì KHÔNG xanh · "—" là dấu câu trong câu chữ hoặc trong dữ liệu người dùng gõ thì KHÔNG đổi · dấu "-" ghi vắng (N410) giữ nguyên · "Đang theo dõi" ở nghĩa người theo dõi việc giữ nguyên, chỉ đổi khi nói Case · Case "Đang chờ" hay trạng thái khác không gộp vào "Đang mở" · tệp Excel xuất ra: phần trăm vẫn là số · bản tiếng Anh và phép kiểm so nguyên chuỗi.

**Xong khi:** một lệnh `kiem-quy-uoc` chặn kiểu cũ quay lại; mỗi màn một cặp ảnh trước, sau ở 1440 và 1280 nền tối; `npm run check` đạt.

## Chạy tiếp 01/01/2027 (N592, N593)

Nền: `claude/dot-78b-so-thoi-gian`. Hai phần chạy cùng lúc, không chung tệp; PTA ghép, kiểm đầy đủ một lần, một PR; sau đó mới mở 76d.

| Phần | Làm gì | Tệp được sửa | Model · effort |
|---|---|---|---|
| **78c + Overall tạm** | 51 chỗ của 78c, rồi N593 | `web/src/modules/{students,classes}/*`; riêng N593 thêm `server/src/loTrinh/dauVao.ts` và nơi gọi `dauVaoCua` cho Hồ sơ lớp, Hồ sơ HV | Opus · high |
| **78d** | 68 chỗ của 78d; bỏ `--phan` ở `scripts/check.mjs` để PTA làm lúc ghép | các thư mục khác của `web/src/modules`, `shared/domain/trangThai.ts` | Sonnet · high |

**N593, cách làm:** `overallTam` đã có, nay chỉ dùng khi `dv.mt0`. Mở rộng cho điểm nhập tay ở MỘT chỗ dùng chung, trả kèm cờ tạm và số kỹ năng có điểm; không thêm câu SQL, không migrate. Cách đã bỏ: ghi số tạm vào `baseline_score` (MT0 sẽ không còn nối vào lộ trình vì cột đã có số, và không phân biệt được số tạm với số thật).
**Phép kiểm N593:** chỉ L, R · một kỹ năng · đủ bốn · thiếu nhưng có Overall nhập tay (giữ số nhập tay) · có MT0 (MT0 thắng) · lớp thường không đổi · kỳ vọng, SOS không đổi · Hồ sơ lớp và Hồ sơ HV cùng số.
