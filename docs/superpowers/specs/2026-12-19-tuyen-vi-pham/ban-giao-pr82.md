# Bàn giao PR-82 · việc đã giao, theo dõi thêm bất kì ai (N287)

Nhánh `claude/pr82-viec-da-giao-775bdf`, gốc `8785347f1`. Kế hoạch: `plan-pr82-viec-da-giao-them-bat-ki-ai.md` (thư mục gốc, 7 Task).

## Tiến độ
- Task 1 → 6: xong, đã commit.
- Task 7: phép cũ trong danh sách, nút "?", rà bảo mật, rà code (2 lượt), ponytail-review, bấm thử (agent + tự bấm lại), gộp main (PR-75, 77, 78, 80, 81): xong. Chưa: check đầy đủ (chờ lượt PTA), mở PR.
- Bảng TRƯỚC → SAU và bảng câu hỏi logic: `khop-khac-pr82.md`.

## Lệch kế hoạch
- `giuChinh` (giaoViec.ts) vẫn xét chi nhánh qua `hoatDongO`: đây là người giữ việc CHÍNH, không phải người được giao của chính việc đó. Người ngoài chi nhánh giữ việc chính Chuyển lớp / Đổi GV mở việc con qua tuyến ở chế độ chỉ đọc.
- Panel Kết quả họp: web hỏi thêm khối giao của việc Trao đổi với PH, người ngoài phạm vi nhận 403 chạy nền; panel vẫn đủ, không báo lỗi. Để nguyên.
- Chốt lộ trình: danh sách ở Công việc chỉ liệt kê lớp mà người xem có quyền chốt, nên người được giao không có quyền chốt không thấy việc. `mywork.ts` thêm lớp được giao vào danh sách; quyền chốt ở đường ghi giữ nguyên.
- `da_thuc_hien`: N278 ② đã bỏ khỏi Công việc, phép kiểm N287-17 chỉ kiểm giao + mở panel.
- Head tutor có Công việc nên phải sửa thêm: `mywork.ts` (`viecCuaNguoi` dùng nhóm việc TVV cho mọi vai không có `work.view`; ai có vai mà chưa có việc thì thấy trang Công việc trống bình thường, không còn câu "Bạn chưa được cấp phạm vi nào", để mở được Đang theo dõi) và kỳ vọng ở `prTu`, `prChu`, `prGvChuaLop`, `prHd`. Lý do là menu Head tutor, không phải quyền chi nhánh.
- **PTA siết 20/12 (khác dòng ~463 của kế hoạch, nơi ghi bình luận không xét chi nhánh):** đọc tuyến (`coMat`, `doc`, `docRieng`) và bình luận (`trongHe`) chỉ bỏ xét chi nhánh cho người được CHỌN TAY: phụ trách bước (cả bước đã xong), phụ trách việc chính, người thêm tay, người được nhắc "@". Người từng làm bước, người tạo, người giao cũ, người theo dõi theo vai: phải còn vai ở chi nhánh của việc (hoặc BPXL). `BuocNoi.pt` (tuyen.ts) + `He.qua`, `He.cn` (heViec.ts). Không cột mới, không thêm câu SQL.
- `laNguoiLucXong` (`viecDaXong.ts`, việc đã xong của tôi) vẫn theo kế hoạch: chỉ cần còn vai. Không nằm trong phần PTA siết; nêu ở báo cáo.
- Danh sách "@": người liên quan (phụ trách, theo dõi, đã bình luận, TVV và GV của HV) xếp trước ngay trong một câu. Đo 7 câu như trước PR (bản đầu 11, quá trần 10).
- `chinhCuaVh` (tự theo dõi việc chính) chỉ nhận việc tay, việc có khối giao và SOS. Case không có danh sách theo dõi loại này.
- N287-9: người đang phụ trách việc chính thì không thêm dòng theo dõi. N287-7: mọi người liên quan đứng trước người ngoài việc.
- Người ra lệnh chuyển lớp không có vai ở chi nhánh lớp đích: vẫn không tự thêm theo dõi việc Nhận thông tin (LOI4-4).

## Lỗi của PR đã tìm ra và sửa
- Dòng theo dõi do MÁY thêm (Nhận thông tin, GĐCN mặc định của việc tay) trước ghi nguồn `tay`, nên lọt luật mới "thêm tay thì không xét chi nhánh": GVCN lớp nguồn đã thôi vẫn mở được việc. Nay máy thêm ghi `head`, người ra lệnh / lưu ghi `tay` (N287-18, LOI4-4).
- Việc khung (Bước tiếp, Thi thật, Bổ sung hồ sơ, Bàn giao, Chốt lộ trình, Xếp lịch MT) và việc chính SOS giao cho người không có nhóm việc đó: trước không hiện ở Công việc. Nay `themKhungGiao` (mywork.ts) dựng riêng nhóm đó; `sosGiaoCho` đi cùng câu `giaoKhung` nên không thêm câu (N287-26).
- Người được giao không mở được panel: việc chính SOS, Thi thật, Vi phạm, tệp của Vi phạm bị trả lại. Đã mở đúng việc đó, không mở HV (N287-16, 27, 28).
- Dòng Vi phạm được giao thiếu hạn khi chỉ có vi phạm chờ quyết: dùng `hanXl` như dòng theo luật (N287-28).
- Người giao lại việc tay do người khác tạo không có việc ở "Đã giao" (N287-25); đổi người việc chính SOS (N287-24).
- Theo dõi do máy thêm theo vai, người đó đã chuyển chi nhánh: hết đọc tuyến, bình luận, hết chuông quá hạn (N287-19, 22).
- Head tutor có khối "Lớp của tôi" trống: bỏ.
- Còn lại: dòng cũ trong DB vẫn là `tay` (không migrate), người cũ ở việc đang mở còn thấy tới khi việc đóng.

## Phép cũ đổi kỳ vọng
- Trong danh sách kế hoạch: P0-01, GV1-16, QD-4, TUYEN0-12 (hết mọi vai mới mất việc); LPB1-2 (BPXL nhận được việc TVV); LPB1-6 xoá.
- `prGvChuaLop`, `prLoiBpxlHv`, `prN170` (phần ô chọn người): tham số `quyen` đã bỏ theo kế hoạch.
- Trường không có vai `tutor` riêng (chỉ `head_tutor`); `branch_admin` là vai đã bỏ.

## Phép cũ ngoài danh sách kế hoạch, đổi kỳ vọng (PTA đồng ý 20/12)
Phần N58 ② ⑦ (HV sang chi nhánh khác thì việc về người theo luật) giữ nguyên. Giao việc không cấp quyền nào ngoài làm đúng việc đó.

| Phép kiểm | Kỳ vọng cũ | Kỳ vọng mới | Ý N287 |
|---|---|---|---|
| VH1-1 | Giao / cho theo dõi người chi nhánh khác: lỗi | Được; tài khoản khoá thì lỗi | ③ |
| VH1-7 | Hết vai ở chi nhánh: việc về Chưa giao | Chuyển chi nhánh: giữ; hết mọi vai, xoá tài khoản: Chưa giao | ③ |
| VH1-13 | Người của việc gốc hết vai ở chi nhánh: kỳ sau về người giao | Hết mọi vai mới về người giao | ③ |
| VH1-14 | Phụ trách rời chi nhánh: không mở, không làm được | Vẫn mở, làm, thêm tệp; hết mọi vai thì không | ③ |
| VH1-16 | Việc Giao GV của người hết vai ở chi nhánh: Chưa giao | Giữ; hết mọi vai mới Chưa giao | ③ |
| VH1-17 | Việc chuyển chi nhánh: gỡ phụ trách; người làm việc con rời chi nhánh: không xem việc chính | Giữ phụ trách; vẫn xem việc chính, hết mọi vai thì không | ③ ④ |
| AU-2111 P1-01 | Người theo dõi (thêm tay) rời chi nhánh: 403 | Vẫn mở được | ③ |
| VH1b-9 | Người giao rời chi nhánh: không sửa mô tả | Vẫn sửa; hết mọi vai thì không | ② ③ |
| CVT-4 | Việc ở chi nhánh không có vai: ẩn với người được giao | Người được giao luôn thấy việc của mình | ③ |
| N164-2 | Kết quả họp chỉ giao GĐCN / CX cùng chi nhánh | Giao được cho bất kì ai; ai được đổi người: như cũ | ③ |
| N197-1 | "@" chỉ hiện người cùng chi nhánh | Mọi tài khoản đang hoạt động | ③ |
| N197-4 | Nhắc người chi nhánh khác: lỗi | Được (N287-7); tài khoản khoá: lỗi | ③ |
| prQuyenKyNang 9 (N59) | Việc MB chọn QL CP: lỗi | Được, việc vẫn của MB; tài khoản khoá / xoá / hết vai: lỗi | ③ |

N197-1, N197-4 chưa có trong danh sách đã gửi PTA (tệp `prN194.tests.ts`); kế hoạch Task 2 ("@" chọn được cả trường, N287-7) đã ghi rõ ý này.

## PTA chốt 20/12
1. Đổi kỳ vọng phép cũ: đồng ý (bảng trên).
2. Người từng làm bước, đã rời chi nhánh: SIẾT, không đọc, không viết. Phép kiểm hai chiều: N287-29, 30, 31, 32.
3. Dòng theo dõi do máy thêm trước PR lưu nguồn `tay`: để nguyên, không migrate. Đếm trên bản chép `mig.sqlite` (18/12): 33 dòng do máy hoặc người khác thêm (Nhận thông tin 32, việc tay 1), **0 dòng** mà người đó không còn vai ở chi nhánh của việc.

## PTA rà diff 20/12 (tới 750d6acc4), đã làm
- Mở lại việc đã xong (`laNguoiLucXong`): SIẾT. Người được chọn tay (`viec_giao_lan`) giữ quyền; người mặc định theo luật phải còn vai ở chi nhánh của việc. Cùng một câu SQL (N287-40).
- Bổ sung hồ sơ, điền ô cuối rồi Hoàn tác: KHÔNG bị 403, không sửa code; đã thêm vào N287-36 (Email, Tuần bắt đầu).
- Vi phạm được giao, đã xong: xem thêm 7 ngày (số của "Vừa xong"), tính từ lần chính người đó lưu xử lý / Chỉ ghi nhận; quá hạn thì 403 cả panel lẫn bằng chứng (N287-28). `viec_xu_ly` không có giờ xong nên dựa vào hai mốc đó, không migrate.
- Lỗi tìm thêm khi thử: người được giao bấm "Chỉ ghi nhận" rồi Hoàn tác thì bị 403. Đã sửa, việc về lại đúng người đó (N287-28).
- Dòng "mở Lộ trình mới ở hồ sơ HV ›": người chỉ điền ô thiếu không thấy dòng này (máy chủ không gửi `lo-trinh` trong `chiO`), không sửa.

## Người dùng bấm thử
Agent Opus 5.5 khác bấm 44 mốc (Head, GĐCN, GV, TVV, Lead TVV, BPXL, CX, Admin, Head tutor): 21 ổn, 11 lỗi. Đã sửa cả 11 lỗi và bấm lại trên trang thật:

| Lỗi | Sau khi sửa | Phép kiểm |
|---|---|---|
| Bổ sung hồ sơ: người chi nhánh khác "Không có quyền" | Mở được, chỉ hiện ô còn thiếu, lưu và Hoàn tác được | N287-36 |
| Bàn giao môn: người được giao thấy bản của GVCN, không ghi được | Mở đúng bảng môn đó, ghi được; môn khác thì không | N287-38 |
| Tin chuông việc khung không mở việc | Mở đúng việc | N287-17 |
| Vi phạm không vào "Đã giao" | Có, chỉ với người giao | N287-34 |
| Xoá việc con vẫn còn theo dõi việc chính | Thôi theo dõi; Khôi phục trả lại | N287-35 |
| Làm xong thì người làm mất quyền xem; việc đóng mất người giao, người nhận, giờ xong | Vẫn mở xem được, đủ ba thông tin | N287-33 |
| Thi thật: chữ không khớp quyền chọn Bước tiếp | Chữ nói đúng ai chọn được | bấm thử |
| Hộp Mở lại việc hứa báo cho người theo dõi | Chỉ ghi người phụ trách | bấm thử |
| Meeting đã xong: khối lỗi, mất tên việc | Mở lại đủ tên việc, HV, lớp | N287-37 |
| Ghi kết quả họp mở bằng link ra trang trống | Mở được; khoá lạ thì báo "Không tìm thấy việc." | bấm thử |

Tự bấm thêm: Phối hợp SOS, Bàn giao, Bước tiếp, Trao đổi với PH, Thi thật, Meeting, Nhận thông tin, Vi phạm bị trả lại, Hỏi tình hình, Xếp lịch MT. Xếp lịch MT giao cho người không có quyền xếp: panel ghi "Chỉ Head / Quản trị / BPXL xếp lịch MT." thay hộp lỗi.

Để nguyên (có chủ ý):
- Hai yêu cầu chạy nền bị từ chối với người chi nhánh khác, màn không hiện lỗi: tuyến Chuyển lớp của Bàn giao môn, khối Meeting của Trao đổi với PH. Không mở thêm quyền xem.
- Bàn giao môn gộp hai môn (W1, W2): giao là giao môn đầu (luật LPB-1 có từ trước), môn kia vẫn của GV cũ.

## Tốc độ (gốc = `origin/main` a6e28dea7)
Không phép đỏ, không đổi trần. Số câu `/my-work`: GVCN 51 → 50, GVBM 42 → 41, QL 37 → 36, QT 35 → 34, GĐCN 35 → 34, CX 6 → 7, Admin 9 → 10, BPXL 8 → 9. `/my-work/theo-doi`: GVCN 20 → 19 câu; số dòng QL 291 → 318, CX 185 → 219, GVBM 103 → 106. Ô chọn người: 21 → 37 dòng; tìm theo tên (QT, CX) 3 → 4 câu. Đường khác lệch tối đa một câu.

## Gộp main
- 20/12: đã gộp `origin/main` a6e28dea7. `baoPhTvv.ts` `noiDungCacEm` lấy bản PR-75 (theo HV + loại), giữ bộ lọc `thayNoiDung` của PR-82.
- Thử gộp khô 20/12: `origin/main` (0d157c27c) không xung đột; PR-75 (#3220) xung đột `giaoViec.ts`, `baoPhTvv.ts`; PR-78 (#3215) thêm `tuyen.ts`, `prGiaoViec.tests.ts`.
- PTA 20/12 (mới nhất): CHỜ PR-78 (#3215) merge rồi gộp, thêm Meeting vi phạm vào N287-17, mới chạy check đầy đủ và mở PR. Nhánh đã đẩy lên GitHub để PTA rà từ 750d6acc4; từ đó chỉ thêm commit, không gộp commit. Thử gộp khô với 18da351cb: 18 tệp chung, xung đột 4 tệp dưới đây.
- Gộp PR-78, git báo: `giaoViec.ts` hai chỗ (HV đổi chi nhánh: lấy câu UPDATE của PR-78 + `if (doiCn.length)` của PR-82; `viecTheoDoi`: giữ cột `t.nguon` + thêm `mp.student_id`); `tuyen.ts` lấy `buocMeeting` của PR-78; `baoPhTvv.ts` dòng import giữ cả hai; `prGiaoViec.tests.ts` giữ tên phép mới + dòng import `migratePrN282`.
- Gộp PR-78, git KHÔNG báo: trong `buocMeeting` đổi `theoDoiTayCua(p).has('meeting:…')` thành `theoDoiCon(p, t.cn, 'meeting:…')` (hàm cũ không còn); `docRieng` của meeting dùng `giuBuoc` và bước Meeting phải gán `pt` (người được giao tay), thiếu thì người chi nhánh khác được giao không đọc được.
- Sau gộp PR-78: thêm Meeting của lần xử lý vi phạm (`xu_ly_id`, không có `phoi_hop_id`) vào N287-17, và kiểm giao → Hoàn tác, theo dõi việc chính, dòng ở Công việc. PR-82 không thêm câu SQL nào JOIN cứng `sos_coordination_actions`.

- **20/12 đã gộp PR-78** (`bc4eafca3`) theo đúng cách trên. Sửa thêm một chỗ của PR-78: họp vi phạm mở lại thì `sauMoLaiHopViPham` gỡ người được giao không có vai ở chi nhánh, và gỡ lây cả việc khác của HV đó. Nay chỉ gỡ ở đúng phần vừa mở, khi người đó đã khoá / hết mọi vai; HV đổi chi nhánh thì gỡ ngay lúc đổi, kể cả phần họp đang "Đã bỏ" (N287-39, N282-20 giữ nguyên kỳ vọng). Phần họp đã xong rồi HV mới đổi chi nhánh: mở lại vẫn về người cũ, như Meeting SOS.
- Đo lại với gốc `bc4eafca3`: 96 phép tốc độ đều đạt, số chênh y như lần trước. Bấm thử Meeting vi phạm: giao GV chi nhánh khác → thấy ở Công việc, mở panel, tuyến, làm xong, mở lại, Hoàn tác giao.

## Soát giao diện (20/12)
- impeccable critique (agent độc lập) 28/40, không P0; detect: 0 cảnh báo ở phần PR thêm (4 cảnh báo ở dòng có từ trước). ponytail-review: không có gì cắt.
- Đã sửa: câu Lịch MT khi không có quyền nói đủ ai xếp được; tiêu đề Chốt lộ trình khi không có quyền có mã lớp; chip "Đã giao" nằm ở địa chỉ (`loc=da-giao`).
- Chỉ đề xuất, chưa làm: ô chọn người có dòng phụ "không chốt được" / "không xếp được" cho người thiếu quyền ở Chốt lộ trình, Xếp lịch MT; Head tutor chưa có việc thì mở sẵn "Vận hành"; dòng theo dõi lặp tên việc ("In đề… / Đang ở In đề…"); ô Ngày sinh ở Bổ sung hồ sơ chưa có chữ "Thiếu"; chip đang bật nhạt hơn nút "Đang theo dõi".

## Check đầy đủ lần 1 (20/12, `9f9ac9519`): EXIT 1, 5 phép đỏ
- `fixDtlOmt` DTL1: lỗi của PR, câu UNION ở `tuyen.ts` thiếu `AS luc` (trên Turso cột không có tên). Đã sửa.
- `prSvYtTvv` HAN-6: 29 > 28 câu. Thêm đúng một câu quyền xem HV (`branchesOfStudent`), request thật nhớ theo bảng. Nâng trần `suaHanBaoPh` lên 29.
- `prBoSungHoSo` BS-1: phép so nguyên văn dòng `an` ở `StudentManagePanel.tsx`; nay đọc `chiO ?? thieuLucMo`. Không có `chiO` thì như cũ.
- `prTienDoLop` TDL-6: PR không đụng `tienDoLop.ts`; chạy riêng xanh ở cả bản gốc và nhánh. Có vẻ do hai lần ghi trùng mili giây (mốc giống nhau).
- `prQuyenKyNang` "9 · Việc quản lý chi nhánh MB": đòi 400 khi chọn người chi nhánh khác, ngược Task 2. PTA đồng ý đổi 20/12 (N287 ③ sửa N59). Nay là ba phép: chọn QL CP được, việc vẫn của MB; tài khoản khoá / xoá / hết vai → 400, không ghi; QL CP không tạo, không sửa việc MB, được giao thì chỉ mở và làm đúng việc đó. Phép "Ô chọn người (chiNhanh)" giữ nguyên.

## Kiểm thêm 20/12 (`5656243da`)
- Migrate hai lần trên bản chép `mig.sqlite`: lần 1 chạy các bước của main, lần 2 "Không có gì để nâng cấp"; schema, số dòng không đổi, foreign_key_check 0. PR không có bước migrate nào.
- Bấm Meeting vi phạm: BPXL bấm Hoàn thành ở bước xếp lịch (ô Ngày giờ họp "tuỳ chọn", để trống vẫn xong); GĐCN, CX, GV chi nhánh khác được giao bấm Hoàn thành ở bước ghi kết quả, có Hoàn tác. BPXL không được chia việc, GV không được giao: 403. Chưa gõ ngày giờ họp trên panel (mới lưu qua API).
- App không có nút Khoá tài khoản; chỉ có Xoá tài khoản và gỡ hết vai. Hai đường này kiểm bằng hàm thật ở phép 9, trạng thái khoá đặt thẳng trong DB.

## Check đầy đủ lần 2 (20/12, `03472f041`): EXIT 0
7715 phép đạt, 96 phép tốc độ đạt, đủ 8 bước kiem-*. `sqld` bỏ qua (máy không có). TDL-6 xanh, không sửa.

## Gộp PR-84 (20/12, `4f1d288e8`): chỗ sửa tay
- `luatLoTrinh.ts`, hai lời gọi `sauDoiChiNhanhEm`: truyền cả danh sách HV đổi chi nhánh thật (PR-82) và chi nhánh cũ `cnCu` (PR-84). Gỡ người không có vai ở chi nhánh mới trước, rồi TVV cũ nhận việc Trao đổi với PH để làm nốt.
- `giaoViec.ts` `docViecMay`, `baoTheoDoiLo` và `baoPhTvv.ts` `coTheGhi`: giữ điều kiện PR-82 (còn ít nhất một vai). Điều kiện này đã gồm TVV làm nốt, nên bỏ nhánh trùng của PR-84.
- `donGiaoHetHieuLuc`: xét theo HV thì giữ ngoại lệ `TVV_LAM_NOT`. Xét theo người thì người giao tay giữ việc tới khi hết mọi vai; TVV cũ do máy đặt (`giao_boi` trống) phải còn vai TVV.
- `theoTvvHienTai` (git KHÔNG báo xung đột): PR-84 gọi `donGiaoHetHieuLuc` khi HV đổi TVV, gỡ lây người chi nhánh khác được giao tay. Nay chỉ xét việc máy đặt (`mayDat`). Phép N287-43.
- `dongDaoChuyenNgay` (git KHÔNG báo): bản chụp chỉ có người phụ trách của Trao đổi với PH, Phối hợp SOS, họp. 8 loại việc theo HV còn lại mất người phụ trách sau Hoàn tác. Nay chụp mọi loại, gồm người theo dõi và lịch sử giao; dùng chung cho Hoàn tác "Ngay hôm nay", Huỷ quyết định (đề xuất đã duyệt), Học tiếp. Phép N287-41 (12 loại) và N287-42.
- Dòng theo dõi việc chính không bị gỡ khi HV đổi chi nhánh; N287-41 so nguyên bảng theo dõi trước và sau.
- TVV cũ làm nốt chỉ chạy ở đúng hai nơi PR-84 truyền chi nhánh cũ (chuyển một HV, cả lô). Học lại vào lớp mới và xếp lớp cho HV tạm dừng thì không. Phép N287-44, đã thử phá cả hai nơi đều đỏ; đổi lớp cùng chi nhánh giữ người được giao: N287-15.
- Không có phép nào của hai PR đòi ngược nhau; không đổi kỳ vọng phép cũ.
- Check lần 3 (`4f995251a`): EXIT 1, 7750 đạt, 2 đỏ (CLSS-6 234 câu > 232, M13-6 265 > 260) vì phần chụp đọc thêm 8 bảng ở mọi lần chuyển. Nay hỏi trước một câu loại nào đang giao, chỉ chụp loại đó: chuyển ngay 227 câu, không nâng trần.
- Check lần 4 (`157757610`, có PR-84): EXIT 0, 7752 phép, 97 phép tốc độ, đủ 8 bước kiem-*. `sqld` bỏ qua (máy không có). TDL-6 xanh.
