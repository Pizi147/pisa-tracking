# PR-89 · Sửa hạn Báo cáo PH cho mọi lớp trong dòng, ở panel theo dõi (N298 ⑧)

Nền: `8e4026cb7` (đợt 1). Opus 5.5 · high (B: Sonnet 5.5 · high). Không migrate. PR-87 / PR-90 / PR-E không đụng các tệp ở đây.
Luật: N298 ⑧, N281, N291 ② (tin hạn sớm), N234 PR-C · K3, K4, K5, K7, K8, K17, K18, K19, K20, K22 · bấm thử gom cuối đợt (N299).

## 1. Người dùng thấy gì
- Head, GĐCN, Admin, QT mở "Báo cáo tháng · Tháng 12 · 12 lớp" ở Công việc. Ô **Hạn** ở khối đầu panel (đã có, nay chỉ xem) thành ngày bấm được; ô ngày mở ngay dưới, chọn là lưu, "✓ Đã lưu · Hoàn tác". Dùng lại `DongHan`, đúng kiểu tab Báo cáo PH: không bố cục mới, không mockup (K10).
- Hạn mới áp cho mọi lớp trong dòng, cả lớp đã đủ. Dòng khác của cùng đợt không đổi. Panel ở nguyên; tên dòng, hạn từng lớp, danh sách bên trái theo hạn mới.
- Dòng đã đủ hết (Đã hoàn thành) cũng sửa được. Checkpoint, Progress, Final, lớp thường: hạn chỉ xem như nay.
- Hạn mới trùng hạn một dòng khác cùng đợt: hai dòng thành một, panel hiện dòng đã gộp. Hoàn tác chỉ trả những lớp vừa đổi.
- "Về mặc định {ngày}" chỉ hiện khi cả dòng đang ở hạn đã sửa và có cùng hạn tính.

## 2. Máy chủ
- `classes/dotBaoCaoPh.ts`: `POST /bao-cao-ph/dot { viec: 'han-dong', key, han, lop: [{ classId, ma }] }`, thêm hàm `suaHanDong`; trong MỘT giao dịch:
  1. Quyền `lopQuyen` (Head, GĐCN, Admin, QT của chi nhánh; khác → 403). Chỉ lớp FT, mã tháng hoặc `them:`; khác → 400.
  2. Danh sách lớp gửi lên phải đúng bằng dòng `key` hiện tại. Lệch (ai đó vừa đổi hạn một lớp) → 409 nêu mã lớp, không ghi gì.
  3. Hạn < ngày mở muộn nhất trong các lớp → 400 "Hạn phải từ {ngày}".
  4. Ghi hai nơi, mỗi nơi một câu cho cả lô (`json_each`): đợt tháng → `bao_cao_ph_han` (bằng hạn tính thì xoá dòng); đợt tuần của FT là đợt thêm (`them:{id}`) → `bao_cao_ph_dot.han`.
  5. Nhật ký từng lớp bằng `writeAuditLo` (tháng `dot_han`, đợt thêm `dot_sua`, như lệnh một lớp).
  6. Tin hạn sớm: `tinHanSom` nhận nhiều lớp, MỘT lượt `viecBaoCaoPhGv` + MỘT `notifyLo`. Lệnh một lớp gọi cùng hàm, kết quả không đổi.
- Trả về `{ truoc: [{ classId, ma, han }], han, panel }`; `panel` = `panelDotBc` của dòng chứa các lớp vừa đổi (khoá mới) để web không gọi thêm.
- Hoàn tác: `{ viec: 'han-dong', hoanTac: true, han: <hạn vừa đặt>, lop: [{ classId, ma, han: <hạn trước> }] }`, cùng quyền và kiểm ngày. Lớp nay khác hạn vừa đặt thì bỏ qua và trả mã lớp trong `boQua` (câu hỏi 2). Gỡ tin, không gửi tin mới.
- `classes/theoDoiBcPh.ts`: dòng mang thêm `hanGoc` từng lớp; `panelDotBc` trả `suaHan: { toiThieu, hanGoc } | null` (null = không quyền hoặc loại không sửa ở đây).

## 3. Web
- `PanelTheoDoiBc.tsx`: giữ khoá + bản panel trong state, đưa `DongHan` (`gon noi`) vào ô Hạn; nhớ `truoc` để Hoàn tác; 409 → Tải lại, ngày đang chọn còn trong ô. Hoàn tác có `boQua` → toast "{mã lớp}: hạn đã đổi, giữ nguyên".
- `KhungViecChung.tsx` + `KhoiPtHan.tsx`: một khe để panel thay ô Hạn chỉ xem, cùng cách khe cuối `KheCuoi`. Panel khác không truyền thì như cũ.
- `HoTroHocVienTab.tsx`: panel báo khoá mới → `?viec=` thay tại chỗ, React key giữ theo khoá đầu. Không làm thế thì panel dựng lại, mất "Hoàn tác", và trang báo "không còn trong danh sách". Danh sách tải lại một lần.
- Trợ giúp "?" `shared/huongDan/admin.ts` mục Theo dõi Báo cáo PH: "Bấm ngày hạn: đổi cho mọi lớp trong dòng; một lớp cần hạn khác thì sửa ở tab Báo cáo của lớp."
- Chữ mới vào `shared/i18n`.

## 4. Phép kiểm: `server/src/tests/prN298Han.tests.ts` (viết trước, thấy hỏng, rồi code)
| Mã | Ca |
|---|---|
| H1 | Sửa hạn dòng tháng: mọi lớp đổi (cả lớp đủ), lớp ở dòng hạn riêng giữ; khoá mới; nhật ký từng lớp |
| H2 | Dòng đợt thêm FT (mỗi lớp một `them:{id}`): hạn đổi ở `bao_cao_ph_dot`; hạn trước ngày mở muộn nhất → 400, không lớp nào đổi |
| H3 | Quyền: Head, GĐCN, Admin, QT được; GV, TVV, CX, BPXL, Head chi nhánh khác 403. Checkpoint, Progress, Final 400 |
| H4 | Một lớp vừa bị đổi hạn → 409 nêu mã lớp, cả lô không ghi |
| H5 | Hoàn tác: từng lớp về đúng hạn trước (có lớp vốn ở hạn tính, có lớp hạn sửa); lớp người khác đổi sau đó giữ nguyên, nằm trong `boQua` |
| H6 | Trùng hạn dòng khác → một dòng; Hoàn tác tách lại đúng hai dòng |
| H7 | Kéo sớm: GV còn việc có tin, GV đã đủ không; kéo dài hoặc Hoàn tác → gỡ tin |
| H8 | Số câu SQL với 2 lớp = với mọi lớp FT của chi nhánh; dưới trần |
Chạy lại `prN281`, `prN234`, typecheck. Rồi mở đúng panel này MỘT lần trên bản chép `mig.sqlite` ở scratchpad (`VAO_NHANH=1`): sửa, Hoàn tác, F5, dòng đã đủ. Không check đầy đủ, không agent (session E làm cho cả đợt).

## 5. Tốc độ + compute
Mỗi lần lưu: 1 POST + 1 lượt tải lại `/my-work`, không GET panel thứ hai. Số câu không tăng theo số lớp. Trần mới `TRAN_GHI_LO.suaHanDongBaoCaoPh` ở `tocDoDuong.ts` (đo xong ghi: đo + 3; một lớp nay đo 12, trần 15). GET panel và `/my-work` không thêm câu nào. Chi nhánh nhiều lớp FT nhất trên bản chép có 32 lớp, dưới giới hạn 50 mỗi lô.

## 6. Câu hỏi cho PTA (làm theo khuyến nghị nếu duyệt)
1. **Tin kéo hạn sớm:** GV còn việc ở 3 lớp nhận 3 tin hay 1? Khuyến nghị **mỗi lớp một tin**, như N291 ② đang chạy: tin mở đúng lớp và tự gỡ khi riêng lớp đó đổi hạn. Một tin gộp thì ít chuông hơn nhưng phải đổi cách gỡ tin.
2. **Hoàn tác khi một lớp đã bị người khác đổi hạn:** khuyến nghị trả các lớp còn lại, nêu tên lớp giữ nguyên. Cách kia là từ chối cả lượt.
3. **Hạn lùi quá 30 ngày trước hôm nay:** dòng rời danh sách theo dõi theo luật sẵn có (N203). Khuyến nghị không chặn; panel đóng, toast "Đã lưu · Hoàn tác".
