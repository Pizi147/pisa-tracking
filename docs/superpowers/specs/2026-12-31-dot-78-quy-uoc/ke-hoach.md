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

## 78e · Lưới chấm lớp thường gọn lại (N594 ②, N595). CHỦ SP CHỌN B 01/01/2027 (N597)

**XONG, vào main 01/01/2027 cùng Đợt 80 (#3741).** Đối chiếu mẫu: `khop-khac-78e.md`.

Mẫu: `thiet-ke/v80/luoi-cham.html`. Năm phương án trên cùng khung cũ (cặp ô "25 / 40" giữa cột, viên Kết quả, ngày sinh dưới tên); PTA khuyên **B**.

| | Ô điểm | Khác bản đang chạy |
|---|---|---|
| A | hai khung "25 / 40" | chỉ bớt chữ |
| **B** | khung ở số câu đúng, "/ 40" chữ mờ, bấm vào vẫn sửa | bớt một khung mỗi ô |
| C | hai số chung một khung | như trên |
| D | như B, điểm đã có thì bỏ khung, rê vào mới hiện | còn khung là còn phải chấm |
| E | chỉ số câu đúng, tổng ở đầu cột | xa bản cũ nhất, giống lưới Fast Track |

**Ô tổng của B (N597), mẫu có hàng sáu trạng thái ở cuối trang**

| Lúc | Hiện | Làm |
|---|---|---|
| Thường, chưa chấm | "/ 40" chữ mờ, không khung, số nằm giữa chỗ 38 px giữ sẵn (đủ "100") | |
| Rê vào ô | gạch chấm dưới 40; rê đúng số thì hiện khung | |
| Bấm vào, hoặc gõ "/" trong ô điểm | khung đủ, chọn sẵn cả số; hàng không xê dịch | gõ số, Enter lưu rồi xuống HV kế |
| Xoá trống | về tổng của lớp (`tongCot`), không báo "Nhập cả tổng số câu"; lớp chưa có tổng thì báo như cũ | |
| Khác tổng của lớp (`vienVang`) | khung và số vàng, luôn hiện; `title` "Cả lớp 40 câu" | |
| Sửa tổng nhỏ hơn số câu đúng | đỏ ở ô tổng, câu "Ít nhất 30" đứng sau ô tổng, không che tổng; con trỏ đứng lại ở ô tổng | sai do số câu đúng thì vẫn "Từ 0 đến 40" ở ô điểm |
| Vừa lưu | tổng giữ nguyên chỗ, "✓ Hoàn tác" đứng sau | |

Ô tổng `tabIndex=-1` ở lưới; vào bằng phím qua "/". Bản điện thoại (`lon`) và ô chỉ đọc giữ như nay. Luật lưu, chấm trùng, Hoàn tác, chặn rời trang giữ nguyên: chỉ thêm "/" và "xoá trống về tổng lớp".

**Chung**
- Bỏ dưới ô: "vắng W3 DEC", "Quá hạn …" (hạn đã đỏ ở hàng lớp), tuần đã thi. Cả ba vào `title` của ô.
- Kết quả: viên "2/3 môn đạt", bỏ nhãn Case và dòng "còn … chưa chấm · quá hạn"; Final giữ %. Chưa chấm đủ môn thì màu thường; đủ môn thì xanh khi đạt hết, đỏ khi không môn nào đạt và có môn dưới "Học lại dưới", còn lại màu thường (hai lượt soi ba vai cùng báo tô màu sớm làm TVV báo nhầm PH).
- Đầu cột: "/40" chỉ còn ở phương án E.
- Giữ: Vắng và "Đã lưu · Hoàn tác" đứng ở chỗ ô tổng khi con trỏ trong ô, ⋯, Nhận xét, Tổng số câu, gõ "-", Enter, mũi tên, chấm trùng, ô "W1 JAN" thi tuần khác, "Vắng", "Đã huỷ".
- HV đã vắng một lần: nút ghi "Vắng → huỷ" (nay "Vắng → huỷ bài"), vì chữ "vắng W3 DEC" không còn trên mặt màn. Trong ô có chữ mờ "vắng", mất khi con trỏ vào (đề xuất, có công tắc trong mẫu); N410 bỏ dấu "-" vì GV không biết gõ tiếp thế nào, nên phải là chữ mờ, gõ đè được.
- Tab đi thẳng ô điểm kế (B tới E); lưu xong con trỏ vẫn ở ô kế; bấm Hoàn tác ô trước thì chữ đang gõ ở ô khác phải được lưu trước; sai số thì Tab và Enter cùng đứng lại. Có phép kiểm cho cả ba. "✓ Hoàn tác" đứng sau tổng, không che. Người chỉ xem: số trơn như nay.

**Tệp:** `web/src/modules/cham/LuoiThuong.tsx` (hàng, `KetQua`), `web/src/modules/fasttrack/ScoreEntry.tsx` (`ODiemThuong`), `index.css` (`.o-canh`, `.che-tong`). Lưới trong panel việc (`motDong`) và màn một kỹ năng dùng chung `ODiemThuong`, phải soi lại cả hai. Không đổi máy chủ, không thêm câu SQL. Làm sau khi 78d vào main vì chung tệp.

