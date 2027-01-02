# Đợt 98 · Việc lặp lại: có khung riêng, chọn được ngày giờ, sửa khung, tạm dừng, tiếp tục (N640)

Model: Opus bản mới nhất · xhigh (phương án B: Sonnet bản mới nhất · high, chỉ cho phần web sau khi máy chủ xong). Loại: **lớn** (màn mới, CÓ migrate). Chặng 1 vẽ bản mẫu, **chủ SP duyệt mới code**.
Luật: N640, N59, N119, N226 (`docs/superpowers/specs/2026-12-15-overhaul-viec-tay/01-thiet-ke.md` mục 6.4), N233, N273, N287, N326, N637, N639; CLAUDE.md K4, K5, K6, K10, K18, K19, K22.

## Hiện trạng (đọc mã và bản chép 02/01)
- Lặp chọn được: hằng ngày, hằng tuần (một hay nhiều thứ), hằng tháng (một ngày). **Không chọn được ngày bắt đầu, giờ xuất hiện.** Việc mới sinh trong hàm đêm 02:20 (`taoViecLap`, `worklist/mgmttasks.ts`).
- **Chưa có khung riêng.** "Khung" là chính việc đầu tiên của chuỗi (`lap_kieu` ở việc đó; bản sau trỏ `lap_goc_id`). Muốn đổi khung phải tìm về việc đầu, thường đã xong từ lâu; sửa việc đầu vì lý do riêng lại làm đổi mọi bản sau.
- Hạn bản mới = ngày lặp + khoảng cách ngày của việc đầu. Không đặt được theo giờ. Việc con chép từ việc con của việc đầu.
- Có Dừng lặp, Lặp lại tiếp, nhưng chỉ bấm được trong một bản của chuỗi và chỉ với việc chính.
- Bản chép: 66 chuỗi (2 đã dừng; 51 chuỗi có việc đầu đã xong; 19 chuỗi là việc con), 20 việc con mẫu, hạn cách ngày lặp từ 0 tới 11 ngày, chưa chuỗi nào lặp quá một lần mỗi tuần.

## Muốn có
Một **khung lặp** tách khỏi từng việc. Khung giữ lịch và nội dung mẫu; tới giờ thì sinh một việc y như khung. Sửa một việc chỉ đổi việc đó; sửa khung thì đổi từ lần tới.

| Trong khung | Chi tiết |
|---|---|
| Lịch | Hằng ngày · hằng tuần, chọn thứ · hằng tháng, chọn ngày |
| **Bắt đầu** | ngày bắt đầu (`ONgay`) và **giờ xuất hiện** mỗi lần, mặc định 07:00, bước 15 phút |
| Việc chính | tên, mô tả, ảnh và tệp, người phụ trách, người theo dõi, Hạng mục, Loại việc, Liên quan, Khẩn |
| **Hạn** | sau khi việc bắt đầu **N giờ**, hoặc **N ngày** (kèm giờ trong ngày nếu muốn, như hạn thường N326) |
| **Từng việc con** | tên, mô tả, tệp, giao cho ai, ai theo dõi, Khẩn, Liên quan, hạn **N giờ / N ngày sau khi việc chính bắt đầu** |
| Trạng thái | Đang lặp · Tạm dừng |

### Trên màn
1. **Lúc tạo** (`PanelViecNhap`): chọn Lặp lại khác "Không lặp" thì hiện thêm Bắt đầu và giờ ngay dưới, các ô Hạn của việc chính và việc con đổi thành "N giờ / N ngày sau khi bắt đầu", cạnh đó là ngày giờ thật của lần đầu. Một dòng cho biết ba lần đầu, ví dụ "T2 04/01/27 08:00 · T5 07/01 · T2 11/01". Chọn lại "Không lặp" thì ô Hạn về ngày cụ thể, không mất phần đã gõ.
2. **Bấm Giao việc:** lần đầu đã tới giờ thì sinh việc ngay và mở việc đó; chưa tới thì mở khung, người nhận chưa có tin. Có Hoàn tác.
3. **Trong từng việc sinh ra:** dòng Lặp lại ghi lịch và lần tới. Bấm vào dòng đó mở khung ngay trong cùng panel, có "‹ Quay lại việc" (không panel lồng panel). Cạnh dòng là Tạm dừng hoặc Tiếp tục.
4. **Màn khung:** cùng bố cục với khung nháp, mọi ô bấm là sửa, rời ô là lưu, "✓ Đã lưu · Hoàn tác", có lịch sử. Đầu màn ghi rõ áp từ lần nào, ví dụ "Từ lần tới · T5 07/01/27 08:00". Thêm, bỏ, sửa việc con ngay tại đó.
5. **Tạm dừng:** không sinh việc mới, việc đang mở giữ nguyên. **Tiếp tục:** tính từ lần kế tiếp, không sinh bù. Cả hai bấm là ăn, có Hoàn tác.
6. **Nơi xem mọi khung:** một danh sách "Việc lặp" trong trang Công việc: tên, lịch, lần tới, người phụ trách, trạng thái; bấm dòng mở khung. Cần có vì khung tạm dừng hoặc chưa tới lần đầu thì không còn việc nào để bấm vào. Vị trí lối vào: vẽ một cách khuyên dùng trong bản mẫu.
7. **Bỏ hẳn khung:** "Xoá khung" ở cuối màn khung, có Hoàn tác; các việc đã sinh vẫn còn.

### Quyền
- Sửa khung, tạm dừng, tiếp tục, xoá: người giao và lãnh đạo chi nhánh của việc (như Dừng lặp nay, và N637). Người phụ trách, người theo dõi xem được lịch và lần tới, không sửa khung. Khung của việc tự giao theo đúng luật N226 ④ và N637 về ai xem được.
- Quyền giao cho ai, gắn lớp và HV nào: dùng đúng phép kiểm của `createMgmtTask`, cả lúc lưu khung.

### Chủ SP chỉnh sau khi xem bản mẫu (02/01/2027 tối, thắng các mục trên khi khác nhau)
Nguyên văn: "ok nhưng mấy việc lặp này vẫn sẽ hiện ở mấy chỗ hạng mục mà nó có liên quan đấy nhé không chỉ ở mỗi trong phần việc lặp đâu nha, trong phần việc lặp thì chỉ có hiển thị những việc mà NGƯỜI TẠO ra thôi, để thực hiện chỉnh sửa là chủ yếu và không lặp lại trong này, một việc lặp 1 thanh thôi. Còn việc mà hiện để làm thực tế nó phải là ở đúng chỗ hạng mục của nó được designated. Và khi được tạo ra thì việc sửa như là một công việc bình thường vậy, phần đang lặp có thể bấm vào nhưng nó sẽ hiện ra phép sửa lặp của việc gốc nền, chứ không phải là một việc hẳn hoi. Hiểu đơn giản là trong phần mục việc lặp đấy sẽ là cái foundation, cái form chính, khi mà bạn chốt sẽ lặp nó sẽ sinh ra các việc nhân bản y hệt như vậy hàng tuần, hiểu ý tôi chứ?"
- **Mục "Việc lặp" là form gốc.** Chỉ hiện việc lặp do chính người đang xem tạo (THAY mục 6: "nơi xem mọi khung"); mỗi việc lặp đúng một dòng; không liệt kê các lần đã hiện ra.
- **Việc hiện ra nằm ở đúng hạng mục** đặt trong form (Ý thức & PH, Hồ sơ & lộ trình, Vận hành…), như mọi việc giao tay. Sửa nó như việc thường, không đụng form gốc.
- **Bấm phần lặp trong một việc** mở form "Sửa việc lặp" của việc gốc, không phải một màn việc (không ô Hoàn thành, Tuyến, Bình luận, không dẫn sang các lần đã hiện ra).
- Quyền sửa giữ như mục Quyền: người giao và lãnh đạo chi nhánh. Lãnh đạo sửa việc lặp của người khác bằng cách bấm phần lặp trong việc đã hiện ra.
- Chủ SP "ok" ba khuyến nghị gửi kèm bản mẫu: lịch đặt cạnh Hạn; người nhận bấm vào thì xem được nội dung, không sửa; thêm "Tạm dừng tất cả" (cho các việc lặp mình tạo).

## Chặng 1 · Bản mẫu (làm trước, rồi DỪNG chờ duyệt)
`thiet-ke/v83/viec-lap.html`, một tệp tự chạy, bấm được, 1440, sáng và tối, dựng từ kiểu chữ, màu, khung nháp thật của web (`index.css`: `.kgv`, `.vt-*`, `.o-bam`). Gọi skill `thiet-ke`. Dữ liệu bịa, không tên thật.
Đủ cảnh: tạo việc lặp có 3 việc con · tạo mà lần đầu chưa tới · việc sinh ra, có dòng lặp · màn khung đang lặp · đang tạm dừng · mở rộng một việc con trong khung · danh sách Việc lặp (có, trống) · người chỉ xem · người trong khung đã nghỉ · lỗi lưu.
Ba vai GV, TVV, Lead soi bằng một agent không phải người vẽ, mở và bấm thật. Gửi chủ SP tệp bấm được kèm bảng "vai nào vướng gì, đã sửa gì, còn gì cần quyết". **Chưa có chữ "duyệt" thì không viết mã.** Chủ SP góp ý thì sửa đúng ý rồi gửi lại.

## Chặng 2 · Máy chủ
1. **Bảng khung** (việc chính mẫu, lịch, giờ, ngày bắt đầu, hạn theo số và đơn vị, trạng thái, lần tới) và **bảng việc con của khung**. Người theo dõi, tệp, lịch sử đi đường chung sẵn có, thêm loại đối tượng mới. Việc sinh ra trỏ về khung và lần của nó. Tên bảng, cột do phiên chọn; không nhét nội dung khung vào một ô chữ nếu như vậy làm mất kiểm tra người, lớp, HV.
2. **Sinh đúng giờ:** hàm định kỳ mới trên Netlify, 15 phút một lượt (`netlify.toml`, theo mẫu `thu-nhac`). Khung lưu sẵn mốc lần tới, có chỉ mục; **không có gì tới giờ thì đúng một câu đọc**. Hàm đêm gọi cùng đường, làm lưới đỡ khi một lượt bị lỡ.
3. **Không sinh trùng, không sinh sót:** khoá duy nhất khung × lần; sinh việc và dời mốc lần tới trong một giao dịch; hai lượt chạy chồng nhau vẫn ra một việc. Lỡ nhiều lần thì chỉ sinh lần gần nhất. Một khung lỗi không chặn khung khác. Giờ tính theo Việt Nam.
4. **Giữ luật N226:** lặp từ hai lần mỗi tuần trở lên thì chỉ một bản mở, hạn cắt trước lần kế (nay tính tới giờ); lặp thưa thì mỗi lần một bản. Người nhận đã nghỉ thì về người giao kèm tin; cả hai nghỉ thì tự tạm dừng và ghi lịch sử. Mỗi lần sinh, mỗi người nhận một tin.
5. **Việc con tự lặp dưới một việc không lặp** (19 chuỗi đang có): cũng dùng khung, ngừng khi việc chính xong hoặc quá hạn, như nay.
6. **Hai người sửa một khung:** so phiên bản, lệch thì 409 và giữ chữ đang gõ.
7. Nhân bản (Đợt 97) một việc có lặp: nháp mở ra với lịch và hạn của khung.

## Chặng 3 · Migrate
Mỗi chuỗi đang có thành một khung: nội dung, người, người theo dõi, tệp, việc con lấy từ việc đầu chuỗi như hàm đêm đang chép; hạn = đúng số ngày (và giờ nếu có); giờ xuất hiện 07:00; chuỗi đã dừng thành Tạm dừng; lần tới tính như hàm đêm sẽ tính. Việc cũ giữ nguyên, trỏ về khung. Chạy lại không đổi. Thử trên dữ liệu mẫu ở phiên cloud; **PTA chạy lại trên bản chép dữ liệu thật trước khi gộp**, so 66 chuỗi: lần tới và nội dung trước, sau phải như nhau.

## Chặng 4 · Web
Đúng bản mẫu đã duyệt. Dùng lại `PanelViecNhap`, `KhungPanel`, `ONgay`, `ChonNguoi`, `OSoan`; không viết bộ ô thứ hai cho khung. Bỏ ô lặp cũ trong "Sửa nội dung". Hướng dẫn "?" và Manual sửa chỗ nói về việc lặp.

**Không làm:** ngày kết thúc chuỗi · số lần lặp tối đa · lặp mỗi N tuần · lặp theo giờ trong ngày · lặp cho việc máy sinh · đổi luật một bản mở.

**Tệp chung:** Đợt 96 (`MgmtTasksPage.tsx`, `mgmttasks.ts`) và Đợt 97 (`PanelViecNhap.tsx`) đang làm song song. Chặng 2 đặt mã khung ở tệp mới. Chặng 4 chỉ bắt đầu khi cả hai đã vào main; chưa thì dừng, báo chủ SP.

## Kiểm
- Giờ: lần đầu đã qua, đúng lúc, chưa tới; 23:45, 00:00; ngày 31 ở tháng ngắn; qua năm; máy chủ chạy trễ, lỡ hai lượt, hai lượt chồng nhau.
- Hạn: 2 giờ, 30 giờ, 0 ngày, 3 ngày, 3 ngày lúc 17:00; việc con dài hơn việc chính; chuỗi dày bị cắt.
- Sửa khung khi đang có việc mở: việc đó không đổi một chữ. Sửa việc đó: khung không đổi. Sửa khung ngay sát giờ sinh.
- Tạm dừng qua ba lần rồi Tiếp tục: không sinh bù. Hoàn tác từng thao tác. Xoá khung rồi Hoàn tác. Xoá, khôi phục một việc đã sinh: không sinh lại.
- Người: nghỉ ở vai người nhận, người theo dõi, người giao; đổi chi nhánh; lớp đã đóng; HV đã nghỉ. Quyền từng vai ở đọc, sửa, tạm dừng khung (kể cả gọi thẳng đường API).
- Tốc độ + compute: lượt không có gì tới giờ 1 câu đọc; sinh 30 khung cùng lúc số câu không tăng theo số việc con; đường mới có trần ở `tocDoDuong.ts`.
- Bảng K19 trong mô tả PR (sinh việc, chuông, quyền, migrate). `npm run check` đầy đủ một lượt.

## PTA tự quyết, báo chủ SP
- Giờ xuất hiện theo bước 15 phút, mặc định 07:00. 66 chuỗi đang có cũng thành 07:00 (nay hiện trong đêm).
- Sửa khung áp từ lần tới, không đụng việc đang mở.
- Hàm chạy 15 phút một lượt, khoảng 2.900 lượt mỗi tháng. Chưa kiểm hạn mức gói Netlify đang dùng; kiểm trước khi đưa lên web.
