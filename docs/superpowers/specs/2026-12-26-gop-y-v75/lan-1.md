# Góp ý khung v75, lượt 1 · đề bài sửa mockup (N493, 26/12)

Lời chủ SP gom ở `plan.md` N493. Sửa ngay trong `thiet-ke/v75/`, chưa code. Ảnh web nay (nền phải giữ): `<S>/v75/gop1/web-*.png`; ảnh bản vẽ trước: `<S>/v75/gop1/ds-*.png`, `mk-*.png`. `<S>` = `C:/Users/Admin/AppData/Local/Temp/claude/s/344720032761/scratchpad`. Web demo để bấm xem: http://localhost:5731 (đăng nhập `POST /api/demo/session {userId}`: GVCN 7, Head 2, TVV 26, BPXL 32, GĐCN 33, CX 24, Admin 1; mẫu `<S>/v75/gop1/web.mjs`).

## A · Danh sách Học Viên (màn 1)

**Bố cục đầu trang**
- Hàng 1: tên trang · ô chọn chi nhánh như web nay (chỉ hiện khi người đó có từ hai lựa chọn) · bên phải: **Lưu trữ 4 ›** (nút có khung nhạt) · Xuất Excel · + Lớp · **+ Thêm học viên** (nút chính, ngoài cùng bên phải).
- Hàng 2: ba trang con **Tất cả · Đang SOS · Lịch thi** (Head thêm Phân công GV) là thứ nổi nhất sau tên trang: chữ 18 px, cao khoảng 48 px, trang đang mở nền nhạt màu chính, gạch dưới 3 px, số cạnh tên. Các nút xung quanh phải nhẹ hơn nó.
- Hàng 3: ô tìm · Tất cả / Fast Track / Lớp thường (mọi vai mặc định Tất cả, chỉ số lớp, **không** "quá hạn") · Mọi lớp · Mọi TVV · bên phải Mở tất cả.

**Cột ô tích bên trái** (chỉ còn cách này, bỏ màn hộp Lọc ①): hẹp hơn, dòng sát hơn, ẩn dòng 0 HV. Mỗi trang con một bộ:
- Tất cả: Cần chú ý (SOS 3, 2, 1, Ý thức) · Việc của bạn (Có việc, Quá hạn) · Thi thật · Xếp HV.
- Đang SOS: Mức SOS · Phương án (Chưa có PA, PA quá hạn) · Việc của bạn.
- Lịch thi: Chưa chốt ngày · Đã chốt · Thi xong, chờ KQ · Có KQ.
Không có Kỹ năng yếu, MT gần nhất, Case.

**Tất cả:** Học viên · Đầu vào · Target · Dự kiến thi · TVV · **Ý thức** · **SOS** · Việc của bạn · ⋯. Nhãn Ý thức đúng màu thang ý thức của web (tìm thành phần nhãn bậc trong `web/src`, chép đúng màu từng bậc). HV đang có việc xử lý nâng bậc: hiện bậc sắp lên, **viền nét đứt**, cùng màu bậc đó.

**Đang SOS** (nền = bảng SOS web nay, `web-sos-gvcn.png`): đầu mục là mức SOS 3 / 2 / 1 kèm số HV, gập được như đầu mục lớp. Cột: Học viên (lớp ở dòng dưới) · Kỹ năng yếu · Từ tuần · Overall / kỳ vọng → kỳ vọng MT kế · Case và phương án (n Case · n PA + tình trạng: Đang làm, Quá hạn, Chưa có PA) · Phối hợp n/m · Việc của bạn. BPXL chỉ thấy tên, lớp, mức.

**Lịch thi** (nền = web nay, `web-thi-head.png`): đầu mục là **tháng** ("Tháng 09/2026 · 12 HV"), cùng dáng với đầu mục lớp, gập được. Mở sẵn tháng này, các tháng khác gập; cuối cùng là "Chưa có lịch · n HV" cũng gập. Trong tháng xếp theo ngày thi. Cột: Học viên · Lớp · Target · MT gần nhất (điểm + MT · tuần) · SOS · **Lịch thi** · **Ghi chú** (hai cột cuối đứng cạnh nhau, Ghi chú giãn).
- Bấm ô Lịch thi là sửa tại chỗ: một ô gõ được + nút lịch, nhận dd/mm/yyyy hoặc mm/yyyy (N121). Lưu thì "✓ Đã lưu · Hoàn tác"; đổi tháng thì HV sang mục tháng mới, vẫn nhìn thấy dòng vừa sửa.
- Bấm ô Ghi chú là gõ. Ô trống hiện khung nhạt "Thêm ghi chú" khi rê chuột. **Không gạch chân chấm chấm** ở bất kì đâu.
- Giữ: khoảng tháng (từ → đến), dòng mở ra lịch sử thi, nhập KQ sau thi, KCK.
- Phải có màn hoặc dữ liệu cho tháng đông HV (≥ 25).

**TVV:** ô phạm vi "HV của tôi ▾" (mặc định), chọn được cả chi nhánh; cả chi nhánh thì xem được mọi HV, cột Việc của bạn vẫn là việc của người xem.

## B · Công việc (màn 2, và phần Đang theo dõi, Duyệt, Xếp lịch họp của màn 5)

1. **Dòng "n HV":** mũi tên đứng SAU chữ "n HV". "n HV", tên HV đơn, tên từng HV khi mở ra: cùng một lề trái.
2. **Panel không đè:** mở việc từ Công việc luôn chia đôi như web nay (`web-cv-bpxl-hop.png`): cột hạng mục mở sẵn; bấm một việc thì cột hạng mục thu về dải biểu tượng + số, danh sách co lại, panel đứng bên phải, không lớp mờ. **Panel rộng 720 px ở cả 1280 và 1440.** Đóng panel thì cột mở lại. Đúng cho mọi loại việc, kể cả Mô tả Case, Phương án, Kết quả PA. Mở từ trang khác (Hồ sơ HV, Danh sách) giữ như bản vẽ trước.
3. **Bỏ mục con** ở cột hạng mục. Bấm Học thuật thì danh sách chia đầu mục Mô tả Case · Phương án · Kết quả PA… như nay.
4. **Duyệt:** chỉ còn hai cột (bỏ màn ①). Khối đầu của thẻ cùng dáng khối đầu panel việc: ô bên trái là **Duyệt · Từ chối**, bên phải là Người gửi, Hạn. Từ chối mở ô lý do ngay dưới nút. Hàng lọc như Công việc: ô tìm · Mọi loại ▾ · Mọi lớp ▾ · bên phải đoạn Chờ duyệt | Đã xử lý. Không dãy nút tròn.
5. **Xếp lịch họp:** bỏ ô Ngày họp, Giờ, nút "Lưu giờ họp". Còn Mô tả và một ô **Kết quả / ghi chú** (chữ mờ "Họp ngày nào, mấy giờ, phòng nào"), Hoàn thành như mọi việc. Soát mọi chỗ khác của bản vẽ có ô ngày giờ họp (Kết quả họp, tuyến, chuông, chi tiết việc) và bỏ theo.
6. **Đang theo dõi:** bỏ nút "Đã giao". Việc mình giao cho người khác thành **đầu mục đứng đầu danh sách: "Bạn giao · n"**, cùng dáng các đầu mục khác, xếp theo hạn, thấy ngay người làm và hạn; không có thì không hiện. Vẽ vai Head có 3–4 việc đã giao (một việc quá hạn), GVCN 1 việc, TVV không có.
7. **Tên việc rõ đầu việc chính:** cột Việc = tên việc + **đầu việc chính in đậm** + tối đa một mẩu nhạt. Ví dụ: "Trao đổi với PH **Chuyển lớp** từ MB FOU 23" · "Trao đổi với PH **Vi phạm** WL3" · "Trao đổi với PH **SOS** MT2" · "Trao đổi với PH **Kết quả Final**" · "Nhận thông tin **Chuyển lớp** từ MB FOU 23" · "Xếp lịch họp **Vi phạm**" · "Xếp lịch họp **SOS** MT2". Không có "vào W4 SEP". Bảng đủ mọi loại việc: `ten-viec.md` cùng thư mục (phiên rà viết).

## Luật chung cho người vẽ
K4–K9 ở CLAUDE.md, `DESIGN.md` "Luật V5" và "Luật đồng bộ", đề bài cũ `<S>/v75/de-bai-ve.md` (cách ghi, tự kiểm). Giữ mọi thao tác web nay. Tên HV bịa.

## Ba vai soi bản vẽ lần 2 (26/12) · điều phải nhớ lúc code
- PTA chọn: nhãn Ý thức nét đứt tới khi HẾT tuyến của lần xử lý (xử lý, báo PH, xếp lịch, họp), không chỉ tới lúc GVCN xử lý xong. Chủ SP xem lại khi duyệt.
- BPXL không thấy bậc và nội dung vi phạm qua bất kì đường nào, kể cả "Quay lại việc chính" và Tuyến (N298 ⑤, N218).
- ⋯ cạnh HV giữ đủ mục của web theo vai. Các khung Chốt lộ trình, Phân công GV, Xếp lịch MT, Bổ sung hồ sơ, Xét kỳ vọng, Báo cáo PH, Chốt cuối khoá giữ nguyên bảng và ô nhập của web.
- Web nay cũng bị: mở việc ở nửa dưới danh sách thì dòng đang mở rơi khỏi màn. Sửa khi làm 39a.
- "Việc tiếp" đi đúng thứ tự danh sách, không bỏ sót HV trong nhóm.
