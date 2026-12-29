# Đợt 62 · 26 câu chủ SP chốt sau bấm thử (N539, 29/12)

Luật gốc: `grep -n "^| N539" plan.md` (nguyên văn + từng ý ① đến ㉖). Hiện tượng gốc và cách tái hiện: `../2026-12-29-dot-61/ke-hoach.md` và các `ban-giao-61*.md`; báo cáo bấm thử ở `C:/Users/Admin/AppData/Local/Temp/claude/s/476944631065/scratchpad/bam-thu/m1…m12/bao-cao.md` (chỉ đọc).

Bảy phần (62f thêm theo N540, 62g theo N541), mỗi phần một phiên, một worktree, một nhánh. **Không phiên nào mở PR hay chạy `npm run check` đầy đủ**: đẩy nhánh, viết `ban-giao-62<x>.md` ở thư mục này, báo PTA. PTA gộp bảy nhánh vào `claude/dot-62`, một lượt check, một PR (K13, K20).

| Phần | Ý của N539 | Tệp chính | Model · effort | Phương án B |
|---|---|---|---|---|
| 62a | ① ⑨ ⑩ ⑪ ⑳ | `students/`, `worklist/tuyenLe.ts`, `classes/banGiao*.ts`, hộp Quay lại học | Opus · high | Sonnet · high |
| 62b | ② ③ ④ ⑤ ⑥ ⑧ | `cases/`, `duyet/`, `web/…/cases/`, `web/…/duyet/` | Opus · high | Sonnet · high |
| 62c | ⑦ ㉓ ㉔ | `fasttrack/attempts.ts`, `web/…/fasttrack/`, `web/…/cham/`, cột Đầu vào | Opus · high | Sonnet · high |
| 62d | ⑮ ⑯ ⑰ ⑱ ⑭ | `classes/hocVienSos.ts`, `phanTich/viecDaXong.ts`, `students/hanhTrinh.ts`, `yThuc/baoPhTvv.ts` (`ganDuocTvv`), `duyet/yeuCau.ts` | Opus · high | Sonnet · high |
| 62e | ⑫ ⑬ ⑲ ㉑ ㉒ ㉕ ㉖ | `classes/schedule.ts`, `classes/xoaKetThucLop.ts`, `loTrinh/buocTiep.ts`, `yThuc/xuLy.ts`, chuông, Phân tích | Opus · medium | Sonnet · high |
| 62f | N540 ① ② ③ | `shared/domain/chuyenLop.ts`, `classes/luatLoTrinh.ts`, `classes/lenhChuyen.ts`, `classes/banGiao.ts`, `web/…/classes/BanGiaoPanel.tsx` | Opus · high | Sonnet · high |
| 62g | N541 | `cases/sos.ts`, `cases/chonKyNang.ts`, `yThuc/phoiHop.ts`, `yThuc/chonBuocSos.ts`, `migrate/prN134.ts`, `fasttrack/skillSchedule.ts` | Opus · high | Sonnet · high |

Thứ tự (29/12, máy ít RAM): 62a, 62c, 62f trước; rồi 62g, 62b; 62d, 62e sau. 62b không sửa tệp của 62g; thẻ "Bỏ n phần" (62b ý 1) cắt từ nhánh 62g. 62a chỉ đụng `banGiao*.ts` ở phần Tạm dừng / Quay lại. 62b và 62d cùng chạm `duyet/yeuCau.ts`: 62d chạy sau 62b, cắt từ nhánh 62b.

## Luật chung cho mọi phần
- Đọc CLAUDE.md, sổ tay nhóm A, B, D; skill `karpathy-guidelines`, `superpowers:systematic-debugging` cho ý là lỗi; `ponytail` full (lite khi đụng giao diện). Có đổi giao diện thì gọi `thiet-ke` trước, loại A (sửa nhỏ theo mẫu sẵn có, không mockup).
- Mỗi ý: tái hiện, phép kiểm đỏ trước, sửa ở gốc, một commit. Không migrate (trừ 62f ý 2, 4 và 62g ý 6), không ghi DB thật, không đọc `.env`. Thử trên bản chép của `D:/Github/pisa-mig/mig.sqlite` (chép ra thư mục tạm của mình, K22).
- Chỉ làm đúng ý được giao. Gặp chỗ luật không nói tới: chọn cách ít đổi nhất, ghi vào mục "PTA cần biết" của bàn giao; đụng quyền hay xoá dữ liệu ngoài N539 thì dừng ý đó, báo PTA.
- **Tốc độ + compute (K18):** không thêm câu SQL trên đường `/my-work`, Công việc, chuông, Tổng quan nếu ghép được vào câu sẵn có; ghi số câu trước và sau cho đường có đổi; giữ trần `tests/tocDoDuong.ts`.
- Kiểm lẻ: `npm run build:server` rồi `PISA_CHI_TEP=a,b node dist-server/server/src/tests/run.js`; `tsc` web khi đụng web. Mở đúng màn vừa sửa một lần, giao diện tối, 1440, chụp ảnh vào scratchpad. Không ma trận, không `nguoi-dung-bam-thu`.
- Commit và mô tả không có dòng ghi công. Chỉ `git add <tệp>`. Tên HV thật không vào kho.
- Chữ mới có bản Anh trong `shared/i18n/en/`.

## 62a · Tạm dừng, Quay lại học
1. **① Quay lại học không mở lại gì.** `students.ts` `setStudentStatus` (đoạn N276): bỏ `khoiPhucCaseRac`, `moLaiChonSauNghi`, `chinhKyNangCho`, `datLaiHanCase`, `dienMocSauNghi` khỏi đường Quay lại; `chotHanXuLy` phải ra "dừng hẳn" cho MỌI vi phạm chưa xử lý trước lần quay lại, kể cả loại "còn bắt buộc". Giữ `dichLichSauNghi` (MT chưa thi dời theo số tuần nghỉ, N198 ⑧) và lệnh chuyển lớp đã chốt (N273 c1). Bỏ hàm nào không còn ai gọi.
2. **① Lúc Tạm dừng, đóng hết.** `dongLuuTru.ts`: lập bảng mọi loại việc còn mở của HV (Case, PA, SOS và việc con, Meeting, Trao đổi với PH, Tình hình, Trả lại, vi phạm, Bàn giao GVCN / môn, phiếu nhận thông tin, tuyến Chuyển lớp đang mở, việc giao tay, thẻ chờ duyệt, xin ý kiến) và ghi loại nào đã đóng, loại nào chỉ "ẩn vì HV không học". Loại chỉ ẩn thì phải đóng thật, nếu không quay lại nó hiện ra. Việc tay gắn nhiều HV mà còn HV đang học: giữ việc, chỉ bỏ HV này (như nay).
3. **Hoàn tác Tạm dừng trả ĐỦ** mọi thứ ở bước 2 (K5). Hoàn tác Quay lại học không làm hỏng danh sách đó: Tạm dừng → Quay lại → Hoàn tác Quay lại → Hoàn tác Tạm dừng vẫn trả đủ. Áp cho cả bốn đường: hồ sơ, hàng loạt, Bước tiếp, hẹn quay lại (`chayHenQuayLai`).
4. **Chỉ còn lịch sử.** Sau Quay lại, hồ sơ HV vẫn đọc được Case, PA, SOS cũ đã thôi vì Tạm dừng. Case hiện nằm Thùng rác: kiểm Thùng rác có tự xoá sau n ngày không và hồ sơ có còn dấu vết không; mất dấu thì đổi sang đóng Case (`closeCasesBySystem`, lý do `luu_tru`) thay vì bỏ vào Thùng rác, Hoàn tác vẫn mở lại được. Dữ liệu cũ không đụng.
5. **Không tự sinh lại.** Điểm và SOS CŨ (trước ngày quay lại) không làm máy tạo lại Case / việc SOS sau khi quay lại; điểm MỚI thì sinh bình thường.
6. **⑨** Quay lại học về lớp cũ, hoặc lớp khác: không việc Bàn giao cũ nào sống lại, không sinh Bàn giao mới. Lệnh chuyển lớp đã chốt chạy lúc quay lại cũng không sinh Bàn giao (N128 ①).
7. **⑩** HV vào lớp từ tuần sau (Thêm HV, Chuyển lớp, Quay lại): không xếp bài thi ở tuần trước tuần HV vào; so với tuần HV bắt đầu, không so với hôm nay. Ý 94 của Đợt 61.
8. **⑪** Hộp Quay lại học, cách Học tiếp, HV Fast Track nghỉ từ hai tuần: một dòng "Nghỉ n tuần, xem có cần MT thêm", chỉ người xếp được MT thấy, không chặn, không sinh việc. Ngưỡng ở `tuyenLe.ts` hiện là một tuần: đổi thành hai.
9. **⑳** Tạm dừng và Quay lại học: mỗi lần đúng MỘT tin cho TVV của HV, GVCN, GVBM của lớp, Head và GĐCN của chi nhánh; người vừa bấm không nhận. Ai đang có tin riêng của sự kiện này (BPXL, GVCN) không nhận hai tin. Hàng loạt thì gom một tin "n HV". Hoàn tác gỡ tin chưa đọc.

**Phép kiểm [M]:** HV có đủ mọi loại việc mở → Tạm dừng: Công việc của mọi vai không còn việc nào của HV; Quay lại: vẫn không; Hoàn tác Tạm dừng: đúng như trước từng dòng. Chuỗi bước 3. Chạy trên bản chép với 5 HV thật nhiều việc nhất.

## 62b · Case, phương án
1. **②** Thẻ "Bỏ n phần" của SOS: mỗi phần có Đồng ý / Từ chối riêng, thêm "Đồng ý cả n". Duyệt phần nào thì phần đó có hiệu lực ngay, phần còn lại vẫn chờ; hết phần thì thẻ đóng. Tin cho người gửi gom theo thẻ. Hoàn tác từng phần. Phần quá hạn theo N334 như nay.
2. **③** Case mở mà không còn PA nào (đã từng có PA), HV đang học, chưa có hướng xử lý, không có thẻ chờ Head: GV giữ Case có việc "Thêm PA". Tính từ dữ liệu, không sinh dòng mới, nên 71 Case trên bản chép tự có việc. Hạn: xem ý 3; Case cũ không có mốc thì hạn tính từ ngày bản này chạy lần đầu cho Case đó, không hiện "quá hạn 60 ngày" hàng loạt. Đo và ghi số việc tăng theo từng chi nhánh.
3. **④** Hạn Thêm PA tính từ lúc Case hết PA (ngày xoá PA, ngày Head duyệt kết thúc PA, ngày mở lại Case), không từ ngày mở Case.
4. **⑤** Form Kết quả cuối khi HV vắng MT: không chọn sẵn "Chốt Case"; không chọn thì chưa lưu được phần đó, báo ngay tại ô.
5. **⑥** GV xoá kết quả PA rồi quá 10 giây: ngay ở Case có dòng "Đã xoá kết quả · Khôi phục" (người xoá, GV giữ Case, Head). Dùng Thùng rác sẵn có, không bảng mới.
6. **⑧** Đổi GV rồi đổi về người cũ trong cùng ngày: hạn Kết quả PA về đúng hạn cũ (kể cả hạn chọn tay).

**[M]** cho cả sáu; **[B]** ảnh thẻ "Bỏ n phần" và dòng Khôi phục.

## 62c · Điểm
1. **㉓ MT0 nhập như MT khác (lỗi chủ SP báo).** Gốc đã rõ: `HopNhapDiemHop.tsx` `theoBand = !!ctx.mt0`, nên từ 11/2026 không bài MT0 nào có số câu. Bỏ nhánh riêng: L / R nhập số câu, máy tính band theo bảng quy đổi (gõ band vẫn được như MT); W1, W2, S bốn tiêu chí hoặc Band. Soát mọi đường nhập MT0: Lịch Test, phiếu HV, Hồ sơ lớp, Cuối khoá, Dán Excel nếu còn. Máy chủ `saveScore` đã nhận. MT0 vẫn không kỳ vọng, không Case, không đòi nhận xét (T5). Điểm MT0 cũ chỉ có band: mở ra vẫn hiện band, sửa được.
2. **㉓ Cột Đầu vào.** Một hàm chung cho máy chủ: MT0 có điểm thì lấy MT0, không thì số nhập tay. Dùng ở Danh sách HV, Hồ sơ HV, Hồ sơ lớp, Xuất, Phân tích. Lập bảng nơi nào đang lấy gì trước khi sửa. Ô nhập tay vẫn sửa được; khi có MT0 thì hiện số MT0 kèm nhãn "MT0" (N264).
3. **㉔** MT thiếu kỹ năng: Hồ sơ HV, phiếu MT, Lớp đã học, Hồ sơ lớp ghi "3.0 · 3/4 kỹ năng". Chỉ đổi chỗ HIỆN; mọi phép tính, xếp SOS, báo cáo giữ nguyên. Chưa có kỹ năng nào thì "—".
4. **⑦ Hoàn tác lưu điểm MT** ở Lịch Test và phiếu HV: "✓ Đã lưu · Hoàn tác" (K5), trả điểm cũ, nhận xét cũ, cả Case và PA, SOS, tin mà lần lưu đó sinh ra. Xem lớp thường và chấm bù đang làm thế nào, dùng lại đường đó. Có người khác đã làm tiếp trên Case vừa sinh (viết mô tả, thêm PA) thì không trả âm thầm: nói rõ Case nào giữ lại. Luật so hai người cùng sửa: `platform/oVuaDoi.ts`.

**[M]** nhập MT0 bằng số câu ra đúng band của bảng đang dùng; Hoàn tác điểm: so toàn bộ dòng trước và sau trên bản chép. **[B]** ảnh hộp nhập MT0, ảnh cột Đầu vào ở ba màn.

## 62d · Quyền xem, Hoàn tác trả lời
1. **⑮** BPXL ở Danh sách và số trên tab đếm đủ HV đang SOS (thêm lớp thường), chỉ thấy MỨC SOS như Admin: không điểm, không nội dung Case, PA. Kiểm cả đường API trả thẳng dữ liệu, không chỉ màn hình.
2. **⑯** Admin bấm "Đã xong" ở Công việc: thấy như Head trong chi nhánh của mình, không ra chi nhánh khác. Nội dung nào Admin vốn không được xem (Case) thì vẫn không.
3. **⑰** GV cùng chi nhánh mở Hành trình của HV: thấy dòng đổi GV cũ, GV mới, ai còn nợ bàn giao. Chỉ ba điều đó, không nội dung bàn giao.
4. **⑱** Lead TVV dùng được ô "Chọn TVV" ngay trong dòng việc, danh sách là TVV của chi nhánh mình; Head giữ như nay.
5. **⑭** Head trả lời xin ý kiến: Hoàn tác được khi GV chưa đọc; GV đã đọc thì chỉ còn Sửa trả lời như nay. "Đã đọc" lấy từ tin chuông hoặc việc đã mở, không thêm cột nếu suy ra được.
6. **N549** Đã xong, mục Tất cả: hiện cả việc của HV không còn lớp, tính theo chi nhánh của HV; cùng tập và cùng số với chọn từng GV. Không lộ HV chi nhánh khác.
7. **N550** Danh sách HV của GV, GVCN: mục "Lớp từng dạy" ở cuối, mờ. Lớp ở mục này khi còn việc cũ của người đó hoặc còn hạn xem N68; dùng chung một hàm với quyền xem và khung "Lớp của tôi". Không tính vào số HV, số tab của lớp đang dạy. Khung "Lớp của tôi" ở Công việc: dòng mờ sẵn có nằm dưới cùng tên mục. **[M]** đổi GV · HV chuyển lớp · lớp kết thúc · còn việc quá 30 ngày · hết việc và hết hạn thì rời · GV lạ không thấy · GV dạy lại lớp đó thì chỉ một dòng ở phần đang dạy · quyền ghi không rộng hơn. **[B]** ảnh tối 1440, 1280.

**[M]** mỗi quyền hai chiều: người được thì thấy đúng phần, người không được thì máy chủ từ chối; thử người chi nhánh khác. PTA chạy `/security-review` sau khi xong (K30).

## 62e · Tin báo, hộp, Phân tích
1. **⑫** Hộp "Dời MT theo?" ghi thêm một dòng kể MT giữ nguyên ("MT1 giữ nguyên"); hộp Mở lại lớp ghi "HV không tự học lại". Mỗi hộp một dòng, không hơn.
2. **⑬** Lưu kết quả thi kèm Lộ trình mới, và Học tiếp giữ lớp: đóng panel vẫn còn nút Hoàn tác, như Học tiếp kèm đổi lớp đang có.
3. **⑲** Head thu hồi lần xử lý đã giao việc họp: BPXL và CX đang giữ việc họp cũng nhận tin huỷ, như TVV.
4. **㉑** Ghi xong một HV chuyển lớp: chỉ báo người ra quyết định, GVCN và GV lớp mới, GVCN lớp cũ. Huỷ lịch đổi GV: chỉ báo người đã nhận tin về lần đổi đó.
5. **㉒** Đã bỏ theo dõi tuyến SOS: không nhận tin nào của tuyến và việc con của tuyến đó, trừ khi chính người đó đang giữ việc.
6. **㉕** Phân tích › Thi thật mở mặc định theo tháng, cùng kỳ với tab Chi nhánh. Đổi kỳ tay vẫn được nhớ như nay.
7. **㉖** Chương trình tự đặt: không sinh việc Báo PH, không việc "Trượt test" cho TVV, không tin nào về PH, ở mọi bài. Việc đang mở thuộc loại này thì ẩn khỏi Công việc, giữ lịch sử. Sửa 50b-1 và câu báo ở ý 70 Đợt 61. Chương trình có sẵn (BE, FOU…) không đổi.

**[M]** đếm đúng người nhận cho ⑲ ㉑ ㉒ ㉖; **[B]** ảnh hai hộp ở ⑫.

**N551 (thêm 29/12 tối):** dòng Theo dõi Báo cáo PH ở Công việc của Admin: "Thiếu 8 / 12 lớp" · "Báo cáo tháng 12" · hạn; không mã lớp, không chữ cụt. Rà mọi dòng Công việc theo vai ở 1280, 1440, 1787: ô nào cụt chữ thì sửa.

**N552 (thêm 29/12 tối):** nút kỹ năng trong khung Case (`NganCase`, `doi`) vẫn báo xong cho việc gốc, dòng của Case vừa làm không đổi. Kỹ năng có dòng trong danh sách → mở đúng việc đó; không có → làm tại chỗ, tải lại danh sách một lần. Không ghi xong hộ dòng gốc.
**[M]** hai kỹ năng cùng HV: xong R, bấm W2, xong W2 → cả hai ✓ · mở R, bấm W2, chỉ xong W2 → R còn, W2 ✓ · Hoàn tác W2 → W2 về chưa xong, R giữ ✓ · đang gõ dở ở R rồi bấm W2, quay lại → chữ còn · mở từ Tuyến, từ việc chính SOS, từ khung nhiều HV · "Việc tiếp" bỏ qua dòng đã ✓.

## 62f · Rời lớp thường giữa chừng, bàn giao (N540)
Ca trong ảnh có trên bản chép: lệnh 394 (lớp 102 sang 121, ra lệnh 22/12, vào 28/12, hạn lưu 14/02/2027).

1. **② Hạn.** Gốc: `shared/domain/chuyenLop.ts` `hanBanGiaoLenh` lấy muộn hơn của Chủ nhật và Chủ nhật tuần Final khi lớp thường ở bối cảnh `cuoi-khoa`; lệnh 394 ra dưới bản cũ nên giữ hạn đó. Bỏ hẳn nhánh Final (và tham số `boiCanh`, `tuanFinal`, `nguonFt` nếu hết dùng), sửa mọi nơi gọi (`lenhChuyen.ts`, `lienPhongBan.ts`, web panel Chuyển lớp, `mocLoTrinh.hanBanGiao` nếu còn ai đọc). Xét `schedule.ts` `doiViecTheoMoc`: đổi tuần Final không được đẩy hạn bàn giao đi đâu nữa.
2. **② Dữ liệu cũ.** Lệnh chưa xác nhận, hạn còn ở phía trước mà từ tuần vào trở đi: tính lại theo luật mới. Trên bản chép đúng một lệnh (394). Migrate nhỏ, chạy lại không đổi gì thêm, có nhật ký; hạn người chọn tay thì giữ. Cùng 62g ý 6 là hai migrate của Đợt 62.
3. **① Bài còn lại.** Gốc: `luatLoTrinh.ts` nhánh `khoa = 'dong-mo'` để mọi lượt `planned` ở lại lớp cũ (Q12); chỉ bài tự đặt (Đợt 50a, 50b) được huỷ. Mở rộng `huyLuotChuaDiem` cho Progress, Final, Checkpoint của khoá lớp thường: tuần test >= ngày chuyển, chưa ô nào có điểm → huỷ, lý do "Chuyển lớp". Chuyển giữa tuần thì bài của chính tuần đó ở lại (có thể đã làm). MT0 giữ luật `noiMt0VaoFt`. Hoàn tác chuyển lớp (ngắn và cả ngày, `hoanTacChuyenNgay.ts`) trả lại đủ. Cả đường Cuối khoá, chuyển hàng loạt, lệnh "Từ tuần" chạy sau, Học lại.
4. **① Hệ quả phải soát:** GV lớp cũ không có việc chấm, không Báo cáo PH của đợt sau ngày rời; Cuối khoá và Kết quả đầu ra không tính HV này là trượt hay thiếu Final; lớp cũ không vì bài đã huỷ mà kẹt không vào Lưu trữ. Bài sót trên bản chép (lượt chưa điểm, tuần từ ngày đóng khoá trở đi, khoảng 14 lượt): cho vào migrate ở ý 2.
5. **"7 bài chưa làm" sai.** Sau khi chuyển, con số lấy bài của lộ trình FT mới (`banGiao.ts` `viecConDo`, `baiChuaLam`). Phải đếm bài của lộ trình ở LỚP NGUỒN, chỉ bài đã tới tuần mà còn chờ điểm; không có thì không hiện dòng "Việc dở".
6. **③ Quyền theo cửa mở.** Gốc: `BanGiaoPanel.tsx` dòng 68 đặt `chiDoc = !!dich` nên mở từ dải "Đã nhận" của lớp đích là chỉ đọc với mọi người, cả Quản trị; nút Sửa chỉ có ở đường `docLenh`. Đổi: quyền theo người (`nguoiXem`), không theo cửa. Người chỉ thuộc lớp đích vẫn chỉ đọc. Người vừa là GV lớp đích vừa có quyền ở lớp nguồn (Quản trị, Head, GĐCN, GVCN cũ) thì viết được ngay. Soát cả bốn cửa: lớp đích, lớp nguồn, hồ sơ HV, Công việc.
7. **③ Bỏ phiếu, sửa hạn.** Ngay trong panel, Quản trị, Head, GĐCN (người ra được lệnh ở lớp nguồn, `coTheRaLenh`): bấm hạn là sửa; "Bỏ bàn giao" cho HV này (Hoàn tác, khôi phục, lịch sử, K5): việc GVCN và GVBM của HV thôi luôn, dải "bàn giao n/m" đếm lại. Dùng đường bỏ việc hay hạn rỗng sẵn có (N153 ②), không bảng mới. Theo mẫu nút và hộp sẵn có, K4: không thêm nút nếu ✕ hoặc ⋯ sẵn có làm được.

**[M]** hạn đủ sáu ca (từ tuần, hôm nay × Final trước, cùng tuần, sau); bài huỷ và bài ở lại quanh ngày chuyển, Hoàn tác trả đủ; quyền từng vai × bốn cửa, máy chủ cũng chặn đúng; chạy trên bản chép với lệnh 394. **[B]** ảnh panel mở từ lớp đích bằng tài khoản Quản trị.

## 62g · SOS về tạm thì rút việc (N541)
**Gốc.** `server/src/cases/sos.ts` `raiseSignalsForResult`: nhánh `if (!result.chot) { dongBoCaseTam(…); return null; }` thoát trước `syncSosCoordination`, chú thích ghi "Hết chốt không gỡ gì đã sinh". Mọi đường làm lượt hết chốt đều qua `refreshOutcome` (`setSkillWeek` với `coXepLai`, `absence.ts`, `ketQuaHuy.ts`, `hoanTacLich.ts`, `hoanTacDiem.ts`), nên sửa MỘT chỗ này. Việc rút đã viết sẵn cho migrate N134: `migrate/prN134.ts` `veTamN134` (bỏ việc chưa ai ghi, việc TVV, phần Meeting, chuông chưa đọc, Case chưa ai đụng về tạm). Đưa phần đó thành hàm dùng chung, gọi lúc chạy; không viết bản thứ hai.

1. Lượt hết chốt: rút theo N541 ①, giữ theo ②. Dòng `chon_buoc_sos` đang chờ cũng rút (N434 ra sau N134, kiểm hàm cũ có bắt được không), Case `chon_sos = 'cho'` về tạm đúng nghĩa, thẻ `bo_buoc_sos` chờ Head đóng kèm. Việc chính SOS không hiện thành "Hoàn thành": nó biến khỏi Công việc, Tuyến ghi một dòng "SOS về tạm, chờ đủ điểm".
2. Tuyến đã mở và đã có người ghi: phần đã ghi giữ, phần chưa ghi rút, việc chính còn mở khi còn việc con.
3. Chốt lại: sinh lại đúng một lần, không trùng Case, hạn và "Máy báo SOS" theo lần chốt mới (`SOS_LUC` hiện lấy ngày tạo nhỏ nhất, phải sửa hoặc đặt lại ngày). Bước GVCN đã bỏ có Head duyệt thì vẫn bỏ.
4. Đường nào đổi lịch, huỷ, khôi phục mà KHÔNG gọi `refreshOutcome` (`coXepLai` sai, `traDu` ở `hoanTacLich.ts`, dời cả lớp, đổi Tuần bắt đầu, sửa lịch hàng loạt): tìm và nối vào. Hoàn tác lần dời lịch thì việc SOS trở lại đủ như trước.
5. Panel đang mở mà việc vừa rút: báo "SOS về tạm, chờ đủ điểm", không báo lỗi (theo mẫu việc đã đóng, K8).
6. Lượt đang kẹt sẵn: trên bản chép khoảng năm lượt Mock còn thiếu điểm, chưa huỷ, mà có việc SOS mở. Migrate một lần bằng đúng hàm trên, chạy lại không đổi gì; liệt kê từng lượt ở bàn giao, soi tay từng lượt trước khi cho vào (việc tuyến cũ từ trước N134 có thể phải giữ).

**[M]** ca của chủ SP: Speaking dưới kỳ vọng, huỷ L R W → có việc Chọn bước; xếp lại L R W sang tuần khác → không vai nào còn việc, tin chưa đọc hết, chuông và số đếm khớp; Hoàn tác xếp lịch → việc về đủ; nhập đủ điểm vẫn trượt → một việc mới, hạn mới. Lặp với tuyến đã mở, một bước đã ghi. Chạy trên bản chép với ca có thật (MT4 của một HV lớp CP FT 137). **[B]** ảnh Công việc của GVCN trước và sau.

## 62h · Lịch sử ghi đúng ai làm và gọi là "hệ thống" (N542)
**Chủ SP hỏi:** Lịch sử của một HV lớp UB FT 16 có ba khối lúc 00:05 28/12 mang tên một Quản trị, người đó nói không sửa gì.

**Đã tra (đọc mã và bản chép tới 25/12 01:46):** 00:05 thứ Hai là lượt quét đêm `batDauHenDenHan`, thi hành Bước tiếp › Lộ trình mới hẹn W5 DEC. TVV hẹn 24/12 16:16 sang UB FT 27. Bản chạy lại giữ UB FT 16 dưới tên khác, nên từ 25/12 tới 27/12 có một lần lưu lại Bước tiếp bằng tài khoản đó (`buoc_tiep_boi` chỉ đổi ở `chonBuocTiep`). Khớp nhất: một lần bấm nút "Giữ {lớp}" ở `PanelLoTrinhMoi.tsx:434`, lưu ngay. Chủ SP đã tra trên dữ liệu thật: tài khoản đó lưu tám lần liền trong 19 giây (25/12 16:52:28 tới 16:52:47), lần đầu đổi UB FT 27 thành giữ lớp; bảy lần sau đổi Môn học từ R W1 W2 S còn L. Không lần nào hiện ở Lịch sử.

1. Máy thi hành lịch hẹn (Lộ trình mới, Học tiếp, chuyển lớp, quay lại học) thì Lịch sử ghi "Hệ thống · theo hẹn của …", không ghi như người đó vừa bấm.
2. Sửa ô của Bước tiếp đang hẹn (Lớp, Target, Môn, Thi tiếp) phải có dòng ở Lịch sử: nay `lichSuSua.ts` chỉ so `buocTiep` và `buocTiepHen`, hai ô không đổi thì cả dòng bị ẩn.
3. "Bước tiếp: trống → true" là cờ nội bộ của `setStudentStatus` lọt ra Lịch sử: bỏ. Ba khối của một lần thi hành gộp thành một.
4. Môn học bấm nhanh liên tiếp: lần sau dựng từ danh sách cũ (dữ liệu thật: đang còn W2, bấm L thì ghi ra L W2 S, môn S vừa bỏ quay lại). Gốc nghi ở `PanelLoTrinhMoi.tsx` `NutMon` gửi cả danh sách theo `ct.mon` chưa tải lại. Phải tính từ lựa chọn mới nhất; cuối cùng đúng như người bấm thấy. Soát các ô lưu ngay cùng kiểu.
5. Đổi "máy" thành "hệ thống" ở mọi chữ người dùng đọc (N542): `web/src`, `server/src` (tên nhật ký, tin, lý do), `shared/domain`, `shared/huongDan`, khoá `shared/i18n/en`. Khoảng 120 câu. Chú ý: chuỗi đang LƯU trong DB và được so bằng chữ (`Máy rút · GV không phản hồi`, `Máy thu hồi · …`, `Máy chốt · HV đã vào lớp`): dòng cũ vẫn phải nhận ra và hiện ra "Hệ thống", đọc được cả hai, không migrate nếu chỉ cần đổi lúc hiện. Thêm phép kiểm quét chữ, chặn "máy" nghĩa hệ thống quay lại.

**Làm SAU KHI gộp đủ bảy phần** (đụng gần như mọi tệp chữ, làm sớm thì xung đột với sáu phiên đang chạy), cắt từ `claude/dot-62`.

## 62i · Việc sinh ngay lúc quyết, nhận thông tin trước tuần xảy ra (N543)
Làm tiếp trên nhánh 62h (cùng đụng `batDauHenDenHan`), sau khi gộp nhánh 62a mới nhất (`tuyenLe.ts`, `trangThaiHv.ts`).

**PTA đã rà (đọc mã 29/12):**

| Quyết định | Việc sinh lúc nào | Hạn | Phải sửa |
|---|---|---|---|
| Lộ trình mới hẹn tuần (giữ lớp; lớp khác khi HV ở Lưu trữ) | tới tuần hẹn (`batDauHenDenHan` → `hocLai` → `tuyenLeHv`) | Chủ nhật CUỐI tuần đã vào học | cả hai |
| Học tiếp hẹn tuần | tới tuần hẹn (`apHocTiep` → `tuyenLeHv`) | như trên | cả hai |
| Quay lại học hẹn tuần | tới tuần hẹn (`chayHenQuayLai` → `lamQuayLai`) | như trên | cả hai |
| Chuyển lớp, Lên lớp, Lên FT (quyết định có tuần) | ngay ✓ | TVV, Bàn giao: Chủ nhật trước ✓ · BPXL: `hanChuNhat(homNay)`, quyết T6, T7, CN thì rơi SAU ngày vào lớp | hạn BPXL (`lienPhongBan.ts` 472, 666, 690) |
| Đổi GV từ tuần sau | ngay ✓ | Bàn giao: Chủ nhật trước ✓ · BPXL `sinhNhanTinDoiGv`: như dòng trên | hạn BPXL |
| HV mới vào lớp chưa khai giảng, Lớp mới | ngay ✓ | `hanChuNhat(hôm nay)`, thêm sát ngày khai giảng thì rơi sau | hạn GVCN, BPXL |
| Bảo lưu, Dừng học theo quyết định có tuần | phiên tự kiểm: GVCN, GV, TVV, BPXL biết lúc nào | | báo PTA trước khi thêm việc mới |
| Kết thúc học, Tạm dừng ở hồ sơ | làm ngay trong ngày, không có hẹn | giữ | không |

1. **Một hàm hạn** ở `shared/domain`: Nhận thông tin có tuần xảy ra = không sau Chủ nhật trước tuần đó, không trước hôm nay. GVCN: đúng Chủ nhật đó. BPXL: Chủ nhật tuần giao việc (N430) hoặc Chủ nhật đó, lấy cái SỚM hơn. Hạn người dùng tự chọn vẫn thắng; việc đang mở giữ hạn cũ (N325).
2. **Ba loại hẹn:** lúc lưu hẹn sinh việc chính, việc con, tin (cùng luật ô "Tạo việc": không tích thì chỉ tin, cũng gửi lúc này). Mô tả ghi đủ lớp, môn, Target, tuần bắt đầu, thi tiếp. Hộp báo trước (N367) hiện đúng người và hạn này.
3. **Tới tuần:** hệ thống thi hành, không sinh việc hay tin lần hai (tin "chuyển vào lớp" của GV lớp mới cũng gửi lúc quyết). Hẹn đặt trước bản này chưa có việc thì sinh lúc thi hành như nay. Thi hành không thành thì việc đã sinh có dòng nói rõ, người hẹn có tin như nay.
4. **Đổi hẹn:** lớp, tuần, môn, Target đổi thì mô tả và hạn đổi theo; đổi lớp thì người nhận cũ thôi, người mới nhận; người đã bấm xong có tin "Cập nhật" (theo mẫu việc Nhận thông tin của chuyển lớp). Bấm nhiều ô liền nhau chỉ ra MỘT tin gộp. Người ĐẶT hẹn ban đầu có tin khi người khác đổi hẹn của mình (ca thật 25/12: TVV không biết lớp và môn đã bị đổi).
5. **Huỷ hẹn, Hoàn tác:** việc và tin chưa đọc gỡ; Hoàn tác trả đủ; phần đã có người ghi thì giữ. HV Kết thúc học, Tạm dừng trước tuần hẹn: theo N539 ①.

**[M]** bảng quyết định trên × quyết T2, T6, T7, CN × tuần kề, ba tuần sau: việc có ngay, hạn không sau Chủ nhật trước; tới tuần không sinh, không báo lần hai; đổi lớp hai lần, đổi môn bốn lần liền → một tin gộp, người nhận đúng; huỷ, Hoàn tác so cả DB; hẹn cũ chưa có việc. Số câu lúc lưu hẹn và lượt quét đêm. **[B]** ảnh panel "BPXL nhận thông tin" và "GVCN nhận thông tin" của một hẹn chưa tới tuần; hộp báo trước.

## 62j · Việc hẹn gặp lúc hệ thống bận (N546) · XONG, PTA làm
`laLoiTam` (`server/src/db.ts`): lỗi tạm thì dừng lượt quét, để nguyên lịch. Dùng ở `apDoiDenHan`, `thiHanhLenhDenHan`, `batDauHenDenHan`. Quét khi đọc: chuyển lớp dừng sau 3 giây, lượt sau làm tiếp. Hàm sáng Thứ Hai có hạn 28 giây, đổi GV làm trước các việc dọn dẹp. Phép kiểm `prDot62j` (3 phép, đỏ trước khi sửa). Bản chép thật: lịch của CP FT 139 đổi ngay ở lượt quét sau, cùng ngày. Không migrate. Người gộp nhánh 62h: giữ dòng `laLoiTam` ở `lenhChuyen.ts`, `buocTiep.ts`.

## 62k · Số buổi và Đánh giá band điểm (N547)
Cắt từ `claude/dot-62`. Tệp chính: `web/src/modules/cases/FormPa.tsx`, `CapNhatTuan.tsx`, `BuoiTutorO.tsx`, `ThaoTacCase.tsx` (`HoanThanhCasePanel`), `ChiTietKyNang.tsx`, `CasePanel.tsx` (`MetricPills`, tên PA), `QuickReport.tsx`; `shared/domain/paDongBo.ts`, `cases.ts`; `server/src/cases/cases.ts` (`normalizeMetrics`, `closeCaseOutcome`, `updateResult`).

1. **Phương án:** không ô Số buổi ở mọi form (kể cả PA cũ đang có số); tên và mô tả PA không ghi "n buổi". Số cũ giữ trong dữ liệu. Tra mọi chỗ đang đọc `so_buoi` của PA để quyết lần cuối hoặc hạn (`laLanGhiCuoi`, `hanKe`, Bổ trợ miễn phí theo quy chế): KHÔNG đổi luật kết thúc; chỗ nào bỏ ô mà luật mất số thì báo PTA trước khi sửa.
2. **Kết quả PA:** loại có buổi học (`coSoBuoiKy`): một ô "Số buổi", tuỳ chọn. Bỏ "dự kiến" và dòng đếm. "+ Tutor khác" giữ như nay. Lần ghi cũ có "dự kiến" vẫn đọc được ở Lịch sử, sửa lần cũ không làm mất.
3. **Đánh giá band điểm** (mockup trước, PTA gửi chủ SP duyệt rồi mới code): hiện sẵn, không nút mở. Hai cách nhập, đổi qua lại không mất chữ: Band (0 đến 9, bước 0,5) · Số câu /40 (L, R) hoặc bốn tiêu chí (W1, W2, S). Band tự tính bằng đúng hàm của chấm MT, không viết bảng đổi mới. Lớp thường: không có khối này (chủ SP 29/12 tối), xét theo chương trình của Case. Dữ liệu ghi vào `metrics` sẵn có (dòng không `component`: band, hoặc 32 / 40), không migrate; điểm Section, Passage cũ vẫn đọc được. Có ở `HoanThanhCasePanel` và ở form Kết quả khi chọn Chốt Case, cùng một thành phần. Đọc lại ở Lịch sử, nhật ký, thẻ chờ Head (`xinKetThucCase` mang theo). Không đổi điểm Test, SOS.

**[M]** mọi loại PA × thêm, sửa, thay, điều chỉnh: không ô, không chữ số buổi · Kết quả: trống, 0, 3, 61 · PA cũ có tổng: sửa nội dung không làm mất số · điểm: trống, band 6,5, band 6,3 (lỗi tại ô), 32 / 40, 41 / 40 (lỗi), thiếu một tiêu chí, năm kỹ năng, lớp thường · Hoàn tác chốt Case trả đủ · qua thẻ Head duyệt vẫn còn điểm · sửa kết quả cuối giữ điểm. **[B]** ảnh tối 1440: form phương án, Kết quả Tutor, Chốt Case Listening và Writing, trước và sau.

## Sau khi bảy phần xong (PTA)
Gộp vào `claude/dot-62` → rà diff, `/code-review high` cho 62a, 62b, 62c, `/security-review` cho 62d → so trên bản chép: số việc theo từng vai trước và sau, lệch phải giải thích được bằng ① ③ ㉖ → check đầy đủ một lượt → PR → gộp theo N439 → "Bấm bù" gom chung với mục Bấm bù của Đợt 61.

## Để sau (thấy khi làm, chưa sửa)
- Khung thi thật ở Hồ sơ HV: Hoàn tác điểm xong bấm Esc thì đóng cả hộp điểm lẫn khung. Không mất điểm (62c).
- Panel lượt ở Phân tích › SOS: chấm bù xong, ô phía sau còn ghi "chưa chấm" tới khi mở lại (62c).
- Panel Báo cáo PH mở từ Đang theo dõi ghi "Phụ trách: Chưa có người", trong khi Công việc của Admin có tên.
- GV cũ chấm xong bài cuối ở lớp cũ thì không sửa lại được ô đó (có từ trước, 62d).
- Học tiếp giữ lớp đặt trước bản này rồi dời tuần: tin TVV chưa đọc còn ghi tuần cũ (62i; bản chép không có hẹn nào loại này).
- **Chờ chủ SP (hỏi 30/12):** HV Kết thúc học mà còn hẹn Bước tiếp: huỷ hẹn luôn (PTA khuyên) hay giữ như nay, tới tuần hẹn tự về đang học. Tạm dừng: khuyên giữ như nay.
- Dọn máy: scratchpad của phiên 62h có `that/cu` chứa lối tắt `node_modules` trỏ về kho chính. Gỡ lối tắt trước, không xoá đệ quy thẳng.
