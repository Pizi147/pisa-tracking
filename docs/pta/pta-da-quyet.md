# Việc PTA tự quyết, chủ SP xem một lượt trước deploy (N439)

Mỗi dòng: ngày · phần · đã chọn gì. Chủ SP không ưng chỗ nào thì sửa ở PR kế. Xem xong thì xoá dòng.

## 24/12

Chọn bước SOS (N434), chi tiết ở mục "Chờ PTA" của `docs/superpowers/specs/2026-12-24-chon-buoc-sos/ban-giao-chon-buoc-sos.md` (vào kho cùng PR N434):

- Nhận 13 chỗ phiên code đã chọn: 1 đến 8 và 10 đến 14.
- Mục 9: chữ tiếng Anh của nút "Mở tuyến" đổi thành "Open flow" nếu không màn nào khác dùng chung.
- GVCN hết việc riêng (chỉ còn chờ Head, TVV, CX) thì việc chính sang "Đang theo dõi", đúng luật cũ N206.

Đợt 29, check nhanh (N439), không đụng màn hình:

- Nhận kết quả dù chạy một máy không nhanh hơn; lợi thật là chia hai máy, chờ 6 phút thay vì 10. Không tách thêm tệp kiểm nào.

Ảnh đại diện (N438), chỗ khung v71 không vẽ:

- Panel hộp 720 có ô trạng thái: cột Hạn 220 px thay vì 256, để tên ba chữ đứng một dòng. Ở cửa sổ 1280, lề ô trạng thái 8 px thay vì 16, cùng lý do.
- Khẩn cấp đang bật vẫn giữ nền và viền đỏ.
- Vai dài ở hộp chọn người tự xuống dưới tên, không cắt chữ.
- Ô Phụ trách của Case, chip người ở ô chọn nhiều và dòng Theo dõi của Meeting để như cũ, ngoài kế hoạch.

## 25/12

Sửa SOS tự khép (#3452), không đổi hình:

- Đổi bước SOS theo mức hay số MT mà bước mới còn việc mở thì việc chính ở lại, không tự sang "xong". Trên bản chép có một lượt từng bị.

Đợt 28a, lưu gửi gộp (N437):

- Head dời MT2 vượt MT3 bị chặn, đúng luật N239. Web hiện nay có lúc cho qua vì đọc sai tên một cột khi chạy Turso.
- Nhận số lượt mạng đã đo dù vài thao tác chưa tới đích kế hoạch. Ghi vi phạm nhiều HV, sửa kết quả PA, tạo và sửa việc giao tay chưa gộp.

Đợt 28c, mở app (N437):

- Đến lượt quét yêu cầu thì số chờ duyệt vẫn hỏi riêng, để màn đầu không phải chờ.
- Không gom tiếp câu đọc lúc hàm vừa dậy: phần lợi còn lại nhỏ, phải sửa chỗ nhận phiên đăng nhập.

Đợt 35 (luật mới, phần không đổi bố cục): 12 chỗ luật chưa nói, PTA quyết ở mục "PTA quyết" của `docs/superpowers/specs/2026-12-25-dot-35/ke-hoach.md`. Đáng để ý:

- PA đang chạy: mọi kỳ hai tuần đã qua tới ngày lên bản vẫn là kỳ hai tuần; kỳ sau đó hạn thứ Năm, bốn tuần.
- Ra lệnh chuyển lớp sát ngày: đủ 3 ngày để bàn giao, dù hạn rơi sau ngày HV vào lớp mới.
- Ẩn ở Quản trị các ô số ngày đã thành hạn cố định (Chủ nhật). Chưa ai tự đổi các ô này.
- Bài test quá 30 ngày đếm từ Chủ nhật của tuần thi; Head đã dời hạn xa hơn thì chờ hết hạn đó.

Đợt 36 (việc còn sót): 10 chỗ luật chưa nói, PTA quyết ở mục "PTA quyết" của `docs/superpowers/specs/2026-12-25-dot-36/ke-hoach.md`. Đáng để ý:

- HV thiếu MT: Head thấy việc "Xếp lịch MT", không hạn, không có nút Bỏ qua. Hết khi xếp đủ hoặc khi Head giảm Số lượng MT. Đếm 25/12: chưa HV nào đang thiếu.
- Từ Fast Track về lớp thường thì Số lượng MT để trống, không mang số cũ theo.
- Hoàn tác đổi lớp ở "Học tiếp" vẫn chỉ trong 15 phút, nay mở lại trang vẫn còn nút.
- Head giao tay việc báo PH cho ai thì người đó báo PH; còn lại Head chỉ gán TVV.

## 27/12, Đợt 39a-3 và 54

- GV nhận bàn giao Case vẫn "Dừng hẳn" được không qua Head (N140), dù N517 ② bắt qua Head khi còn PA đang chạy. Đã báo chủ SP, chưa thấy đổi.
- Thẻ xin kết thúc Case quá hạn thì làm theo người gửi, như Kết thúc PA.
- Admin mở Đã xong của một GV chỉ thấy việc chấm; Head chỉ thấy việc ở chi nhánh mình; BPXL không mở được vi phạm GVCN trả lại.
- HV cùng lớp mới, khác tuần vào, chung một dòng Chuyển lớp; tuần ghi ở từng HV trong khung.

## 27/12, Đợt 50b-1, 39d, 41b

- HV chuyển lớp giữa khoá: bài cuối chưa điểm của lớp cũ để nguyên, như FOU trước nay.
- Báo cáo PH của lớp có bài tự đặt: chỉ đợt cuối khoá. **[Đã trả lời 27/12, N522] Hỏi chủ SP** có cần đợt cho bài giữa không.
- Ô Theo dõi trống ở Chấm, Báo cáo PH: ẩn với mọi vai như N495 ⑮. **[Đã trả lời 27/12, N522] Hỏi chủ SP**: Head có cần chỗ thêm người theo dõi đầu tiên không.
- GVCN đã tự bỏ theo dõi thì không nhận tin Họp vi phạm nữa.
- CX, Lead TVV vẫn chọn bước SOS thay GVCN được (quyền có từ trước).
- Điểm MT cũ vào muộn: giữ cách nay khi kỹ năng đó chưa từng có điểm ở MT cũ.
- Trang Test, Thiếu điểm theo GV: xếp theo số bài, khung xếp theo hạn.
- Nâng trần lượt mạng 8 thao tác (1 đến 4 lượt) vì báo thêm cho người theo dõi việc chính.
- 41c: việc của HV đã chuyển khỏi lớp chỉ ở trang Công việc, không vào cột lớp cũ.
- 41c: ở 1280, mở cột Công việc thì bảng HV cuộn ngang; 42b làm lại bảng theo khung.

## 27/12, Đợt 41c, 50b-2, 40a-2

- **[Đã trả lời 27/12, N522] Hỏi chủ SP:** chương trình mới tạo ở Quản trị, bài giữa trượt có tự mở Case không (nay chỉ FOU, BE, ELE).
- **[Đã trả lời 27/12, N522] Hỏi chủ SP:** lớp đặt tên bài riêng vẫn thấy "Báo cáo PH Progress / Final", vì Admin gom nhiều lớp theo tên này. Có đổi theo tên bài của lớp không.
- **[Đã trả lời 27/12, N522] Hỏi chủ SP:** người kiêm Head và CX: cột việc ở Hồ sơ Lớp hiện việc học thuật của GV, trang Công việc › Tất cả vẫn ẩn (luật CX 03/12). Có cho hiện cả ở Công việc không.
- Sửa bài khi lớp đang chạy: lớp đã qua tuần của bài thì giữ tuần cũ, không nhận bài mới; đang chặn đảo thứ tự bài cũ và bỏ bài cuối; lớp đã có điểm bài đó thì giữ tên cũ.
- Hai người cùng sửa một chương trình: người lưu sau phải tải lại, không đè.
- HV đang Tạm dừng lúc thêm bài thì khi học lại không có bài đó, Head xếp tay, như đổi mốc lớp nay.
- Xoá kỹ năng ở hộp chấm có Hoàn tác 10 giây; "Xoá Writing" xoá cả Task 1 và Task 2.
- Nút Vắng ở lưới chỉ ghi "Vắng"; tuần dời tới hiện khi rê chuột và ở dòng báo sau khi bấm.

## 27/12, Đợt 53c, 39f, 42a-1

- **[Đã trả lời 27/12, N522] Hỏi chủ SP:** Head đã bỏ KCK trong quyết định chuyển lớp, Admin có được đặt lại không (nay được). Khuyên chặn, vì Head quyết sau.
- Xếp lịch hàng loạt mà có người sửa một HV ở giữa: từ chối cả lần Hoàn tác, nói tên HV đó.
- GV bấm Rút thẻ Kết thúc PA thì phần GVCN nối vào thẻ cũng rút.
- Tin "Vi phạm bị trả lại" giữ tên sự kiện, danh sách ghi "Sửa vi phạm".
- Đổi bước SOS: không bỏ kỹ năng ở đây, chỉ bước phối hợp; Trao đổi với PH của TVV không bỏ được.
- 42a-1: BPXL chỉ thấy "Đã bỏ", không thấy lý do.
- 42a-1: tuyến mở lại mà đã hết bước thì ai sửa được việc chính cũng đóng lại được, không chỉ người vừa mở.
- **[Đã trả lời 27/12, N522] Hỏi chủ SP:** BPXL mở danh sách phối hợp của HV vẫn thấy tên kỹ năng dưới kỳ vọng và Overall khi gọi thẳng (có từ trước, web không vẽ). Khuyên ẩn.
- 42a-1, để sau: PA đang chờ Head duyệt Kết thúc mà GV bấm "Xác nhận, chạy tiếp" thì thẻ còn nguyên, Head duyệt sau vẫn dừng PA. Hướng: rút thẻ khi xác nhận, làm ở 42a-2.
- 42a-1, để sau: tuyến cũ đã thay bằng MT mới mà còn Case mở thì Case đó không hiện ở tuyến mới (2 tuyến trên bản chép).
- 41a (#3613): giữ GV Speaking xem lượt MT0 chi nhánh khác khi còn ô mình chấm; giữ theo phiếu với lộ trình FT đã kết thúc; giữ Case tạm.
- **[Đã trả lời 27/12, N522] Hỏi chủ SP:** chấm bù Final khi HV đã học tiếp có vẫn sinh Case, bổ trợ, gọi PH không. Nay vẫn sinh theo luật cũ (24 lượt trên bản chép). Khuyên: HV đã có điểm bài sau thì chỉ ghi điểm.
- 42a-3 (N520, N521): "Hoàn thành Case", "Kết thúc Case", "Kết luận" gom một tên "Chốt Case" (K6), cả hướng dẫn; chữ đã lưu trong nhật ký cũ giữ nguyên. Bước Kết quả bỏ nút "Ghi kết quả" mờ lúc chưa tới kỳ, còn "Nháp kỳ này" và "mở từ".
- **[Đã trả lời 27/12, N522] Hỏi chủ SP:** "Dừng hẳn" khi nhận bàn giao Case có cần qua Head không. Khuyên giữ N140.
- 40c-1: tên trang giữ "Danh sách học sinh" (N473, lời chủ SP) dù khung vẽ "Danh sách Học Viên"; BPXL, Admin giữ quyền cũ (không mở Đang SOS); GV chưa có lớp vào Công việc và Công việc đứng đầu thanh; ô Mọi lớp, TVV giữ kiểu gõ tìm.
- 42a-2: tuyến SOS cũ từng bấm Hoàn thành khi còn bước chưa làm (54 tuyến trên bản chép) vẫn hiện hạn, vì bước đó chưa ai làm thật. Dòng vi phạm ở Đang theo dõi ghi bước đang ở, số đầu mục không tô màu hạn: theo khung v75, thay N358 và N349 ở riêng tab này.
- 42a-2: Head duyệt xong lần xử lý mới có dòng cho TVV, GV bộ môn (như trước). Thẻ Kết thúc PA chỉ tự rút khi quy chế cùng loại với PA đang chạy.
- 42b-1: giữ nút Chấm Test ở đầu lớp (web đang có, khung không vẽ); chip Thiếu điểm cùng luật với dòng đầu lớp; phiếu MT tại chỗ bỏ nút "Sửa điểm" từng dòng vì bấm ô điểm là sửa; "SOS n tạm" giữ mức.
- 40c-2: Lịch thi giữ nút Fast Track / Lớp thường và khoảng hai tháng; lưu xong khung Nhập KQ ở lại với "✓ Đã lưu · Hoàn tác" (K5); GVCN chỉ chọn bước tiếp cho HV đang học lớp mình, tự Hoàn tác trong 15 phút.
- 40c-2, lỗi có từ trước đã sửa: Hoàn tác Kết thúc học không dời hạn PA nữa; hạn đã trễ từ trước lúc Kết thúc thì sau Hoàn tác vẫn trễ.
- Việc để sau: BPXL gọi thẳng API Lịch thi vẫn nhận MT, điểm, Case (có từ trước, màn không vẽ): gộp vào câu hỏi BPXL đọc Overall ở trên.
- **[Đã trả lời 27/12, N522] Hỏi chủ SP** (vì có dọn dữ liệu thật): Hoàn tác Lộ trình mới xoá MT nhưng sổ nghĩa vụ (nguồn đếm đúng hạn, trễ ở Phân tích) còn dòng của MT đã xoá: 315 dòng, 32 HV trên bản chép 25/12. Khuyên sửa mã và dọn các dòng thừa ở lần lên web kế, kèm so trước sau trên bản chép.
- 42b-2: dải Sắp chuyển hiện cả ở lớp thường; số cạnh tab là việc của người xem; Fast Track lọc "Việc của tôi" thay hai nhóm cũ.
- Phép kiểm async gọi qua `check` nay báo hỏng ngay (sửa kèm 42b-2); N312 ③ hết hiệu lực vì đầu panel Trao đổi với PH không còn ghi tuần chung, dòng "Vào lớp" luôn hiện.
- Việc để sau: Kết quả đầu ra lớp thường có nút Chốt, Nhận xét ngay từng dòng như khung · ô "Chọn TVV" trong dòng lớp · cách xem "Điểm test" ở lớp thường · GV lớp mới đọc bàn giao khi phiếu chưa xác nhận đủ (đổi quyền, hỏi chủ SP).
- 42b-2 rà độc lập: MT còn thiếu điểm thì cột So với đợt trước ghi "Thiếu điểm", không ghi "Tiến bộ" (chấm thêm chỉ làm nặng lên); HV tạm dừng còn quyết định chuyển lớp thì dải ghi "Tạm dừng", không ai bị báo nợ.
- **[Đã trả lời 27/12, N522] Hỏi chủ SP:** HV đã hết SOS rồi SOS lại thì cột So với đợt trước đang so với đợt SOS trước đó, nên có thể ra "Tiến bộ" (bản chép 25/12: 10 HV có MT không SOS xen giữa, 5 HV ra Tiến bộ hoặc Không tiến bộ). Khuyên ghi "SOS lại".
- [XM] 42b-2: đổi GV bộ môn sau khi ra quyết định chuyển lớp thì dải gọi tên GV mới, còn việc Bàn giao vẫn ở GV cũ. Xem khi làm tiếp 43b.

## 28/12, đêm (N525)

- Vi phạm đã "Báo PH, không nâng bậc": chủ SP 28/12 chốt là đã xử lý, không đếm vào "3 trong 2 tuần" (N526).
- **Hỏi chủ SP:** không nâng bậc ở HV đang RP 2.1 thì có họp với PH không. Đang làm: không họp.
- 55c: nhãn "(Không nâng bậc VP)" gán sai 39 lần xử lý cũ, nay đọc theo quyết định đã ghi; dữ liệu không đổi.
- 43b-1: ô GV để trống thì Case chờ GV đúng môn, GVCN không nhận thay; web thêm dòng "Chờ phân công GV"; A sang B sang C cùng ngày thì tin đã gửi B để nguyên.
- 55b: 315 dòng thừa ở sổ nghĩa vụ đều do Xoá HV, không phải Hoàn tác Lộ trình mới như N522 ① ghi; nay sửa ở mọi đường xoá MT. HV xoá trước bản này rồi khôi phục thì mất hạn gốc ở ô từng dời hạn (chỉ là chữ hiện): chấp nhận.
- 55a: MT0 và Progress thi bù cùng khoá không tính là "đã học tiếp" · "Đủ điểm" gồm cả ô chờ quá 30 ngày · "Tái diễn SOS" màu đỏ · người kiêm Head và CX, ở chi nhánh mình chỉ là GV thì vẫn theo luật CX.
- GĐCN kiêm CX: chủ SP 28/12 chốt cho thấy việc học thuật như GĐCN thường (N527).
- 57b: HV đã chuyển mà GVCN lớp cũ chưa xác nhận thì GV lớp mới vẫn thấy chữ nháp như trước; đọc trước bàn giao chưa có nút Dịch và chưa có phần máy tự điền.
- Đợt 56: Head đổi người ở một dòng việc chỉ đổi ô của người giữ dòng đó, đổi ở đầu cột thì cả cột; tuần Tạm dừng, Kết thúc học không tính; miễn khi cộng mọi lớp có báo cáo tháng chỉ được 1 tuần; tên GV đổi tay không in.
- 28/12 tối, chủ SP báo hộp "Bỏ chữ đang gõ?" hiện khi đã làm xong: chốt Case lúc form Kết quả PA còn mở thì phần đang ghi tự lưu nháp rồi form đóng; Hoàn tác thì ghi tiếp từ nháp. Lưu nháp hỏng thì form để lại.

## 30/12 (Đợt 64, 65)

- N556 áp cả Ghi Mini Test; mọi Case bổ trợ đã đóng thì hết việc Ghi Mini Test.
- Checkpoint (N557): công tắc theo từng lớp, Head bật; "gần nhất" tính theo lớp; bật mà lớp chưa có lượt nào thì chờ Head xếp lượt đầu; tắt lại thì giữ lượt đã xếp; HV vào sau nhận luôn lượt lớp đã xếp từ tuần này trở đi.
- Lộ trình mới (N559): việc "Nhận thông tin HV" cho GVCN lớp mới, GVBM nhận tin; Chuyển lớp thường giữ như nay.
- Về lộ trình cũ (N558): không hạn thời gian; điểm, Case ở lộ trình mới giữ thành lộ trình đã đóng, không gộp, không xoá; lớp cũ đã kết thúc thì phải chọn lớp; hai lớp nhận tin, không sinh Bàn giao.
- 65c: HV chuyển sang lớp liên tục khác khi còn Checkpoint chưa thi thì theo tuần của lớp mới, lớp mới không có lượt sắp tới thì huỷ lượt đó, như Progress / Final (N315); Hoàn tác trả lại đúng lượt.
- 65a: đổi GV thành "Chưa có" mà GV cũ còn Case thì mở hộp nói số Case; không còn thì lưu thẳng. Việc theo luật khác của BPXL (như Trao đổi với PH) chưa vào "Của BPXL", đếm trên bản chép rồi mới quyết.
- Về lộ trình cũ: HV đang Tạm dừng, Kết thúc học thì phải hoàn tác lần nghỉ trước · Case mở ở lộ trình mới đóng theo lộ trình đó · đã nhập kết quả thi thật ở lộ trình mới thì giữ lộ trình đó · GV lớp mới đã ghi bài, Báo cáo PH thì giữ dòng HV từng học lớp đó · người chọn được Bước tiếp thì về được, không xét thêm lớp.
- CX mở lại việc Chuyển lớp mà Head đã dừng kèm huỷ: còn HV đã sang lớp thì mở phần của họ; không còn ai thì báo nhờ Head.
- Tin "Sắp nhận" có nhiều HV Lộ trình mới: ghi rõ ba HV quyết sau cùng, còn lại đếm số.
- Đợt Báo cáo PH chưa tới ngày mở vẫn gửi tin ngay lúc Head thêm đợt.
- Trần câu đọc của Lộ trình mới làm ngay lên 330 mỗi lần bấm, cố định, không theo số HV.
- Quay lại học nhiều HV, chọn Lộ trình mới hoặc từ tuần sau: mỗi HV một tin riêng, để sau.
- Gỡ hết vai của một tài khoản mà không xoá: Head chưa có tin, để sau.
- GV lớp mới đã ghi bài trên lớp, Báo cáo PH thì coi lộ trình mới là có dữ liệu: giữ lại khi Về lộ trình cũ.
- Hộp Quay lại học nhiều HV ghi "{lớp} đã kết thúc" ở dòng HV.
- Danh sách "Của BPXL" đủ việc cả đội tốn 121 câu đọc (trước 9), chỉ Lead BPXL mở mới tốn: nhận.
- Mở lại việc chính đã dừng: gỡ tin "đã dừng" chưa đọc; ai đã đọc thì nhận tin "đã mở lại". Việc giao tay giữ như cũ.
- BPXL từng giữ việc Nhận thông tin của một lần chuyển thì đọc được việc chính đã dừng của lần đó, vì vừa nhận tin về nó; không sửa được.
