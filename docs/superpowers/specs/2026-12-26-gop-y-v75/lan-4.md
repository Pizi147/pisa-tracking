# Góp ý khung v75, lượt 4 · đề bài sửa mockup (N496, 26/12)

Lời chủ SP và mô tả ảnh: `plan.md` N496. Sửa đúng ý, tự kiểm, gửi luôn; không soi lại theo vai. Phần nào không nhắc thì GIỮ NGUYÊN. Chủ SP xem ở giao diện TỐI: soi tối trước, sáng sau.

## Dùng chung · phân tầng màu và thông tin (N496 ⑦ ⑨ ⑩ ⑭)

Mẫu được khen: màn 9 Phân tích, "Kỹ năng và phương án" mở Listening. Mọi bảng có hàng cha mở ra hàng con làm đúng như vậy:

1. **Ba nền, không nền thứ tư:** nền trang `--bg` · tầng cha (thẻ, đầu mục, đầu cột, hàng cha dù đang mở) `--tang-cha` · tầng con `--tang-con` (tối hơn cha, như lõm xuống). Hai biến ở `thiet-ke/v75/khung.css`.
2. **Cấm nền xám:** không pha màu chữ (`color-mix(... var(--text) ...)`) vào nền; không dùng `--surface-2`, `--surface-3` cho dải rộng (thanh đầu lớp, đầu tháng, hàng cha, đầu bảng). Hàng cha khác hàng con bằng nền con lõm xuống, chữ đậm, đường kẻ. Rê chuột: `--accent-soft` nhạt.
3. **Trường thông tin nhìn là biết:** chỗ mở ra nào cũng có nhãn cột (nhỏ, nhạt) phía trên giá trị; hai nhóm thông tin khác loại thì thành hai khối cạnh nhau, mỗi khối có đầu cột riêng; chính (tên, số quyết định) đậm sáng, phụ (tuần, tổng, ghi chú) nhạt; số thẳng cột. Không xếp năm sáu thứ cùng cỡ cùng màu trên một dòng.
4. Màu chữ có nghĩa, tối đa ba màu nhấn trong một bảng.
5. Một vùng một việc: chữ thường không bấm được; chỗ bấm được là cả dòng hoặc một nút, không rải nhiều chữ cùng mở một nơi.

## A · Danh sách, Lịch thi (`c-1-*`)
1. Thanh đầu lớp (Danh sách) và đầu tháng (Lịch thi) đang sáng quá: về `--tang-cha`, tên đậm, bảng HV bên trong `--tang-con`.
2. Lịch thi, HV mở ra (ảnh 5): làm lại theo mẫu chung. Các khối có đầu cột riêng: KQ thi thật (Overall, L R W S) · Bước tiếp (từng trường một dòng: lộ trình, Target, lớp, tuần) · Lịch sử thi (ngày, ai, việc gì). Người phụ trách là thông tin phụ. HV mở ra ở Tất cả, Đang SOS cũng soát theo mẫu.
3. Khung Nhập KQ: Môn học, Số MT, Thi tiếp **luôn hiện sẵn**, bỏ hàng gập. **Lộ trình mới, Học tiếp, Kết thúc đều có ô tích "Giao việc …"** (tên việc và người nhận theo web: đọc `students/PanelBuocTiep.tsx` và máy chủ); chưa có trên web cho nhánh nào thì vẽ ô tích, ghi vào báo cáo.

## B · Công việc (`a-*` trừ `a-2-cham.js`, `c-0-chung.*`, `c-2-*`, `c-4-*`, `c-12-*`)
1. Ô Theo dõi của Case, PA thuộc SOS: chỉ tên người, bỏ chữ "việc chính".
2. **Thông báo gọn lại:** hộp chuông (mọi vai) chữ 13 đến 14 px, mỗi tin tối đa hai dòng: dòng một việc và HV, dòng hai người gửi, giờ; chưa đọc = chấm nhỏ và chữ đậm; giãn dòng hẹp hơn, hộp rộng khoảng 360 px. Khung "việc vừa giao" góc màn (`CHUNG.viecVuaGiao`) cũng nhỏ lại cùng cỡ chữ. Hộp chuông của GVCN, TVV do `b-2-vi-pham.js` (nhóm D1) vẽ: bạn viết kiểu chung ở `c-0-chung.css`, D1 dùng lại.
3. Soát mọi màn của mình theo mục Dùng chung: đầu nhóm (Chấm Test, Mô tả Case…), thẻ PA, tuyến SOS, Duyệt.

## C · Test, Phân tích SOS, Tổng quan (`c-3-*`, `a-2-cham.js`, `c-9-*`, `c-10-*`)
1. **Ô chọn tuần ở Test: trả lại đúng như web đang có** (đọc mã trang Test trên web, dựng y hệt chữ, dáng, vị trí, cách bấm, mặc định). Bỏ kiểu khung tự nghĩ.
2. Màn 9 là mẫu: GIỮ NGUYÊN, chỉ chuyển nền con sang `--tang-con`.
3. Soát Test, Thiếu điểm, Tổng quan theo mục Dùng chung.

## D1 · Hồ sơ HV, Vi phạm (`b-0-*`, `b-1-*`, `b-2-*`)
1. **"Mới vào · Đọc bàn giao":** hiện tới 2 tuần sau khi bàn giao đủ; bàn giao không đủ thì hết 1 tháng tự mất. Sau đó xem hoặc sửa bàn giao trong **Hành trình**: mốc chuyển lớp ở Hành trình có dòng "Bàn giao" bấm ra khung xem, người ghi có Sửa. Vẽ một HV đã hết nhãn để thấy đường này.
2. **SOS cũ:** bỏ "Đợt trước · n" kiểu dòng bấm khắp nơi. Chỉ MỘT thanh "SOS cũ · n" gập; bấm mới thấy các đợt SOS đã qua (chỉ đợt là SOS, MT đạt thì không kể): bảng có đầu cột MT · Mức · Kỹ năng · Kết thúc · Kết quả; bấm một dòng mới mở đợt đó, chỉ xem. Hàm chung `B.thanhSosCu({ds, toi})` cho D2 gọi (cả lớp thì thêm cột Học viên). Khung đợt cũ cũng có nhãn trường rõ.
3. Hộp chuông dùng kiểu chung của nhóm B. Soát mọi màn của mình theo mục Dùng chung.

## D2 · Hồ sơ Lớp (`b-3-*`)
1. **Khung Công việc:** luôn mở sẵn ở MỌI tab, không bao giờ tự thu. Người dùng bấm thu thì giữ thu khi sang tab khác, bấm mở thì giữ mở (một trạng thái chung, nhớ lại khi mở lại trang). Bảng các tab phải vừa ở 1280 và 1440 khi khung mở.
2. **Sắp chuyển:** nổi rõ: dải riêng có vạch trái màu chính, chữ đậm, số HV và "n chờ bàn giao" màu cảnh báo. Mở ra là bảng nhỏ có đầu cột: Học viên · Từ / Sang · Tuần · Bàn giao · nút **Viết bàn giao** (người còn nợ) hoặc **Đọc bàn giao** (người khác, hoặc đã xong). Bấm mở panel 720 px viết hoặc đọc bàn giao đang có ở màn 11.
3. **Tiến độ trên lớp, làm lại theo cách GV ghi thật.** Mỗi HV mỗi kỹ năng mỗi tuần có **một nhận xét** và **không, một hoặc nhiều bài**; bài có thể chung cả lớp hoặc riêng từng HV; mọi ô được bỏ trống, không báo thiếu.
   - Một lưới duy nhất: Học viên · [mỗi bài chung một cột điểm hẹp] · Bài riêng · **Nhận xét** (rộng nhất, luôn có). Chưa có bài chung thì không có cột bài, nhận xét nằm ngay sau tên.
   - Đầu cột bài chung: tên bài, thang (/10, Band, không điểm), bấm vào tên là sửa hoặc xoá tại chỗ. Cuối hàng đầu cột có "+ Bài": gõ tên, chọn thang, Enter là có cột.
   - Cột "Bài riêng": mỗi bài một viên nhỏ "tên · điểm", bấm sửa tại chỗ; dấu + ở cuối ô để thêm bài cho riêng HV đó. HV không làm một bài chung thì ô đó bỏ được (thành –).
   - **Một hàng "Cả lớp" ngay dưới đầu cột để ghi chung:** gõ điểm hoặc nhận xét ở đó rồi rời ô là điền cho mọi HV còn trống, không đè ô đã có chữ, "Đã điền 28 HV · Hoàn tác". Tích vài HV thì hàng này đổi thành "4 HV đã chọn", chỉ ghi cho nhóm đó, và "+ Bài" thêm cho riêng nhóm đó.
   - Rời ô là lưu; Enter xuống HV kế, Tab sang ô kế; dấu ✓ nhỏ tại ô, Hoàn tác tại dòng vừa lưu. Không nút Lưu. Nhận xét dài thì ô tự cao lên.
   - Tuần trước: chỉ hiện dưới ô nhận xét khi đang đứng ở dòng đó. "Học đến đâu" của cả lớp là một dòng nhỏ trên lưới.
   - Thẻ kỹ năng giữ, "Mọi kỹ năng" là bảng xem. Quyền ghi theo cột như nay.
   - Tự bấm thử bốn cách: cả lớp một bài · một HV hai bài riêng · không bài chỉ nhận xét · tích 4 HV thêm bài. Chạy đủ mới báo xong.
4. **Bề rộng cột ở mọi trang con** (Tổng hợp, Tiến độ, Mock Test, Kết quả đầu ra, Vi phạm, SOS, Phân tích, Báo cáo): đo từng cột ở 1280 và 1440. Cột tên vừa tên dài nhất, cột số hẹp và bằng nhau, cột chữ co giãn; không cột nào trống quá nửa trong khi cột khác phải xuống dòng.
5. **SOS:** bỏ phần mở ra tại chỗ (Đợt đang xử lý, Đợt trước). Bấm dòng HV là mở thẳng tuyến SOS trong panel; ô khác trong dòng không bấm riêng. Cuối bảng một thanh "SOS cũ · n" (gọi `B.thanhSosCu`), gộp luôn "Đã hết SOS".
6. **Phân tích lớp:** giữ bố cục, đổi nền theo mục Dùng chung (hàng kỹ năng `--tang-cha`, HV `--tang-con`, hết nền xám). Báo cáo, Vi phạm, Mock Test cũng soát.

## Không vẽ, để ý khi code
- **Admin** (Admin vận hành chi nhánh) được tạo lớp, sửa lớp, sửa HV. Bảng thao tác nào còn thiếu: xem `admin-lop-hv.md` cùng thư mục.
- **Mọi phiếu có giao diện:** soát toàn bộ màn mình đụng theo mục Dùng chung, cả chỗ khung không vẽ (N496 ⑭).

## Câu gửi chủ SP cùng bản vẽ lượt 4
1. Admin trong chi nhánh mình: sửa Target, môn, tuần bắt đầu; kết thúc, mở lại lớp? Khuyên mở. Xoá lớp, xoá HV: khuyên vẫn chỉ Quản trị và Head như nay.
2. Các câu của lượt 3 trong `lan-3.md` chưa trả lời (trừ "Mới vào": đã chốt ở N496 ③).

## Ghi cho phiếu 40c (khung Nhập KQ, N496 ⑬): máy chủ phải thêm
- Học tiếp, giữ lớp: Nhận thông tin cho GVCN, BPXL (như Lộ trình mới). Kết thúc: Trao đổi với PH (TVV), Gỡ lịch MT (BPXL); có thể quay lại học thì Nhận thông tin, như Tạm dừng. Ô tích tắt sẵn (N200). Hẹn tuần sau thì tới tuần đó mới giao.

## Khung không vẽ, code phải giữ (K11)
- 39f, hộp chuông: tin gộp bấm ra từng HV ngay trong hộp; dòng gợi ý bật thông báo đẩy; "đã lưu n bài" ở hộp "Đã xong phần của bạn".
- 39b, 42a: thanh "Phối hợp SOS n/n" trong khung Case trống bên trái, chỉnh khi code.
- 42d Tiến độ: từ 4 bài chung trở lên ở 1280, lưới kéo ngang trong khung, cột tên đứng yên. Bài "không điểm" là ô tích đã làm. HV không làm bài chung: gõ "-". Đổi thang thấp hơn điểm đã có thì không cho lưu, báo số HV vướng.
- 40a Test: các thứ web có mà khung từng bỏ nhầm đã vẽ lại (tuần, số lớp, Lớp tôi dạy, lọc TVV, Mở tất cả lớp, chi nhánh, link tên đợt, chờ duyệt dời, MT cũ, Lớp tiếp, S Ex).
