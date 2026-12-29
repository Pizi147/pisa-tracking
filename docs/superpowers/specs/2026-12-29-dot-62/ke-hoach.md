# Đợt 62 · 26 câu chủ SP chốt sau bấm thử (N539, 29/12)

Luật gốc: `grep -n "^| N539" plan.md` (nguyên văn + từng ý ① đến ㉖). Hiện tượng gốc và cách tái hiện: `../2026-12-29-dot-61/ke-hoach.md` và các `ban-giao-61*.md`; báo cáo bấm thử ở `C:/Users/Admin/AppData/Local/Temp/claude/s/476944631065/scratchpad/bam-thu/m1…m12/bao-cao.md` (chỉ đọc).

Năm phần, mỗi phần một phiên, một worktree, một nhánh. **Không phiên nào mở PR hay chạy `npm run check` đầy đủ**: đẩy nhánh, viết `ban-giao-62<x>.md` ở thư mục này, báo PTA. PTA gộp năm nhánh vào `claude/dot-62`, một lượt check, một PR (K13, K20).

| Phần | Ý của N539 | Tệp chính | Model · effort | Phương án B |
|---|---|---|---|---|
| 62a | ① ⑨ ⑩ ⑪ ⑳ | `students/`, `worklist/tuyenLe.ts`, `classes/banGiao*.ts`, hộp Quay lại học | Opus · high | Sonnet · high |
| 62b | ② ③ ④ ⑤ ⑥ ⑧ | `cases/`, `duyet/`, `web/…/cases/`, `web/…/duyet/` | Opus · high | Sonnet · high |
| 62c | ⑦ ㉓ ㉔ | `fasttrack/attempts.ts`, `web/…/fasttrack/`, `web/…/cham/`, cột Đầu vào | Opus · high | Sonnet · high |
| 62d | ⑮ ⑯ ⑰ ⑱ ⑭ | `classes/hocVienSos.ts`, `phanTich/viecDaXong.ts`, `students/hanhTrinh.ts`, `yThuc/baoPhTvv.ts` (`ganDuocTvv`), `duyet/yeuCau.ts` | Opus · high | Sonnet · high |
| 62e | ⑫ ⑬ ⑲ ㉑ ㉒ ㉕ ㉖ | `classes/schedule.ts`, `classes/xoaKetThucLop.ts`, `loTrinh/buocTiep.ts`, `yThuc/xuLy.ts`, chuông, Phân tích | Opus · medium | Sonnet · high |

Thứ tự: 62a, 62b, 62c chạy trước cùng lúc; 62d, 62e mở khi có phiên xong (RAM). 62b và 62d cùng chạm `duyet/yeuCau.ts`: 62d chạy sau 62b, cắt từ nhánh 62b.

## Luật chung cho mọi phần
- Đọc CLAUDE.md, sổ tay nhóm A, B, D; skill `karpathy-guidelines`, `superpowers:systematic-debugging` cho ý là lỗi; `ponytail` full (lite khi đụng giao diện). Có đổi giao diện thì gọi `thiet-ke` trước, loại A (sửa nhỏ theo mẫu sẵn có, không mockup).
- Mỗi ý: tái hiện, phép kiểm đỏ trước, sửa ở gốc, một commit. Không migrate, không ghi DB thật, không đọc `.env`. Thử trên bản chép của `D:/Github/pisa-mig/mig.sqlite` (chép ra thư mục tạm của mình, K22).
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

## Sau khi năm phần xong (PTA)
Gộp vào `claude/dot-62` → rà diff, `/code-review high` cho 62a, 62b, 62c, `/security-review` cho 62d → so trên bản chép: số việc theo từng vai trước và sau, lệch phải giải thích được bằng ① ③ ㉖ → check đầy đủ một lượt → PR → gộp theo N439 → "Bấm bù" gom chung với mục Bấm bù của Đợt 61.
