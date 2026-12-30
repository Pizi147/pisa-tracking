# Đợt 65: 17 điều chủ SP trả lời 30/12 (N557 đến N560)

Nền: `origin/main`. Nhánh gộp `claude/dot-65` do PTA lập. Năm phần, mỗi phần một phiên, một worktree, một nhánh `claude/dot-65a` … `65e`. Câu 16 (nút tròn) chờ chủ SP duyệt `thiet-ke/v79/nut-nhac-viec.html`, PTA làm sau.

**Luật chung cho cả năm phiên**
- Đọc: `CLAUDE.md`, `plan.md` dòng N557 đến N560 và mọi luật ghi ở phần của mình, `docs/superpowers/specs/2026-12-30-dot-63/ke-hoach.md` mục "Chờ chủ SP" (số câu).
- Lỗi và luật: phép kiểm đỏ trước, sửa ở hàm chung, không vá từng nơi gọi. `ponytail` full cho máy chủ, lite cho giao diện.
- Chỉ kiểm phần mình: phép kiểm liên quan + `tsc`. KHÔNG chạy `npm run check`, KHÔNG mở PR, KHÔNG deploy, KHÔNG đọc `.env`, không chạm dữ liệu thật. Cần dữ liệu thật thì chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad, bản gốc chỉ đọc.
- Thêm ô, nút theo mẫu sẵn có, không đổi bố cục. Thấy cần đổi bố cục thì dừng phần đó, ghi vào bàn giao.
- Chữ tiếng Việt ngắn (K6), "HV", "hệ thống". Bản Anh kèm theo ở `shared/i18n/en/`.
- Tốc độ (K18): không thêm lượt mạng ở `/my-work`, chuông, Tổng quan; trần ở `tocDoDuong.ts` giữ nguyên.
- Không tên HV thật trong kho. Commit không có dòng ghi công. Đẩy nhánh, viết `ban-giao-65x.md` cạnh tệp này (bảng TRƯỚC → SAU, tệp đã sửa, phép kiểm, câu K19, "Để bấm thử cuối", "Để sau"), rồi báo PTA.

## Chia việc
| Phần | Làm gì | Tệp chính | Model |
|---|---|---|---|
| 65a | Case, tin, Công việc: câu 3, 5, 6, 7, 8, 9, 17 | `cases/`, `worklist/doiNguoiCham`, `CapNhatTuan`, `DongXinYKien`, `TeacherAssignPanel`, `PanelQuaHan30` | Opus 5.6 · high (B: Sonnet 5.6 · high) |
| 65b | Chuyển lớp, tài khoản, Báo cáo PH: câu 10, 12, 13, 15 | `dungTuyen`, `accounts`, `xoaTaiKhoan`, `baoCaoPh`, `TabBaoCaoPh` | Opus 5.6 · medium (B: Sonnet 5.6 · high) |
| 65c | Checkpoint: câu 14 (N557) | `normal/regular`, `keHoach/`, `test/keHoach/`, `prTatCp`, `tongQuan` | Opus 5.6 · high (B: Sonnet 5.6 · high) |
| 65d | Lộ trình mới giao việc như Chuyển lớp, quay lại học, kết thúc học: câu 2, 4, 11 (N559) | `worklist/tuyenLe`, `classes/lienPhongBan`, `students/trangThaiHv`, `LuuTruPage`, `quayLaiLo` | Opus 5.6 · high (B: Sonnet 5.6 · high) |
| 65e | Hoàn tác quyết định Lộ trình mới đã chạy: câu 1 (N558) | `loTrinh/buocTiep` (phần hoàn tác), `classes/hoanTacChuyenNgay`, `classes/luatLoTrinh`, `PanelBuocTiep`, `PanelSauThi`, `KhungThiThat` | Opus 5.6 · high (B: Sonnet 5.6 · high) |

`plan.md`, `trang-thai.md`, `run.ts` chỉ thêm dòng đăng ký phép kiểm của mình ở cuối; PTA gỡ xung đột khi gộp. `cases/owner.ts`: 65a chỉ đụng câu 6, 65b chỉ đụng phần xoá tài khoản. `loTrinh/buocTiep.ts`: 65d chỉ đụng chỗ sinh việc, tin; 65e chỉ đụng phần hoàn tác, đổi hướng.

## 65a
- **3.** GVCN / BPXL xong "Nhận thông tin": tin "đã xong" chỉ tới người giao. Người giao là chính người làm thì không tin nào. Người theo dõi tự bấm Theo dõi vẫn nhận như luật N538.
- **5.** "Của BPXL" của Lead BPXL gồm việc giao tay của đội; số trên nút = số dòng thấy = tổng khi chọn từng người, trừ việc chung (N141, N554, 63b-4). Không thêm lượt mạng.
- **6.** Đổi GV thành "Chưa có": hộp hỏi thêm dòng "n Case vẫn ở [tên GV]" (n = 0 thì không có dòng). Chỉ nói, không đổi ai giữ Case.
- **7.** Một tên "Xin ý kiến" ở nút, thẻ, chuông, câu lỗi, lịch sử, Hướng dẫn, bản Anh. Khoá dữ liệu không đổi.
- **8.** Head từ chối xin chốt Case: form chốt của GV mở lại có sẵn điểm, tiêu chí, kết luận đã gửi, trên đầu là lý do từ chối và tên người từ chối. Sửa rồi gửi lại được. Dữ liệu lấy từ thẻ (`yeu_cau_duyet.du_lieu`), không lưu bản thứ hai. Case đã đổi (điểm mới, người khác chốt) thì không tự điền đè.
- **9.** Một Case mở cả form Kết quả và form PA mới: nút Lưu ở chân khung là của form đang gõ, nhãn nói rõ lưu gì; form kia giữ nguyên chữ (K5). Đóng khung khi còn chữ thì hỏi như nay.
- **17.** Khối "Bài quá 30 ngày": tên GV ở cột Thiếu bấm được thành ô đổi người, dùng `ODoiCham` và đường `worklist/doiNguoiCham.ts` (63b-2), đúng người có quyền; người khác thấy chữ. Có Hoàn tác.

## 65b
- **10.** Head Dừng việc chính Chuyển lớp (`classes/dungTuyen.ts`): hộp hỏi thêm lựa chọn "Huỷ luôn việc chuyển n HV", mặc định KHÔNG chọn (N167: lệnh còn). Chọn thì lệnh chưa tới tuần huỷ bằng đúng đường Huỷ quyết định đang có (tin huỷ, việc dừng); lệnh đã chạy thì không có lựa chọn này. Hoàn tác trả cả hai. Không thêm hộp thứ hai.
- **12.** Hộp xoá tài khoản GV ghi đủ số việc theo loại (Case, PA, việc giao tay, việc chấm…), bằng đúng số việc GV đang có ở Công việc; việc nào sang ai, việc nào thành chưa có người. Head chi nhánh nhận MỘT tin nêu số việc chưa có người, bấm mở đúng danh sách. Hoàn tác, Khôi phục thì gỡ tin chưa đọc.
- **13.** Báo cáo PH: cách tính "đủ" giữ nguyên. Chỗ xem của người viết và của Head ghi thêm HV nào còn trống ô nào (tên HV, tên ô), một dòng một HV, không đổi trạng thái việc.
- **15.** Head thêm đợt Báo cáo PH: mỗi GV phải viết nhận một tin (lớp, đợt, hạn), bấm mở đúng phần mình. Bỏ đợt, Hoàn tác thì gỡ tin chưa đọc. Head tự viết thì không tin.

## 65c · Checkpoint (N557)
Hiện trạng: tự sinh đã tắt toàn hệ thống từ 06/11 bằng hằng `CONG_TAC_CP.tuSinh` (`shared/domain/normal.ts:85`); hàm sinh `sinhCheckpointKeTiep` (`normal/regular.ts:706`); `prTatCp` (`migrate.ts:631`) huỷ lượt tự sinh mỗi lần migrate. Bài tự đặt của chương trình có số tuần lưu loại `checkpoint` số trên 500: KHÔNG phải Checkpoint, không đụng.

1. **Công tắc theo lớp**, mặc định tắt: cột `classes.cp_tu_dong` (migrate chỉ thêm). Bật, tắt ở hàng lớp của Kế hoạch Test, chỉ lớp liên tục có Test (`moc_lap > 0`); quyền `requireSuaLichTest`; có nhật ký, Hoàn tác. Nhãn "Tự xếp Checkpoint".
2. **Bật:** lượt kế = tuần Checkpoint gần nhất CỦA LỚP + `moc_lap` tuần (nay đều là 6). Lớp chưa có Checkpoint nào thì chờ Head xếp lượt đầu. Tuần tính ra đã qua thì lấy tuần này. Chỉ xếp trước một lượt; lượt đang chờ thi hoặc đang trống tuần thì chưa xếp lượt kế.
3. **Tắt:** không sinh gì. Lượt đã xếp giữ nguyên. Head luôn xếp tay được, kể cả khi bật (bỏ hai câu chặn `keHoachTest.ts:1364`, `:1443`).
4. **Đề xuất tuần trên màn** cùng một hàm với mục 2, thay lưới cố định từ khai giảng (`keHoachTest.ts:1257`). Số Checkpoint đếm theo thứ tự thật 1, 2, 3. Lớp chưa có lượt nào thì đề xuất tuần học thứ `moc_lap`; không có tuần khai giảng thì đề xuất tuần này.
5. **"Xếp cả lớp theo đề xuất"** của lớp liên tục đang hỏng (400 "chưa có tuần khai giảng"): cho chạy đúng cho Checkpoint bằng đường `xepHangLoat` sẵn có.
6. **HV vào lớp sau:** lớp đã có lượt Checkpoint từ tuần này trở đi thì HV mới có luôn lượt đó, cả khi công tắc tắt.
7. Bỏ hằng `CONG_TAC_CP` và lời gọi `prTatCp` cùng lúc: để lại thì lần lên bản kế huỷ lượt công tắc sinh ra; đổi thành bật thì lượt đã ẩn từ 06/11 hiện lại. Thử migrate hai lần trên bản chép.
8. "Test sắp tới" ở Lớp của tôi có Checkpoint (`tongQuan.ts:350`); lớp liên tục không bị tính "thiếu mốc tiếp theo" (`classes.ts:770`). Lịch Test: lớp chưa xếp ghi "Chưa xếp Checkpoint", Head bấm là tới chỗ xếp, không ghi "Tuần này không có Test" khi lớp chưa từng xếp.
9. Chữ: `LuoiThuong.tsx:412`, `ClassCreatePanel.tsx:131`, `CatalogAdmin.tsx:56`, `nhatKyQuanTri.ts:95` không nói như đang tự chạy.
10. Phép kiểm đang khoá luật cũ: `prTatCp`, `prOv6b2`, `prKetPet`, `prDot50a`: sửa theo luật mới, không xoá ca còn đúng.

## 65d · Lộ trình mới giao việc như Chuyển lớp (N559, N543)
Hiện trạng: HV đang học chọn Lộ trình mới sang lớp khác đi cùng đường `raLenh` với Chuyển lớp (`loTrinh/buocTiep.ts:983`). GVCN, GVBM lớp cũ đã có việc Bàn giao; BPXL, TVV đã có việc. Thiếu:
1. **GVCN lớp mới có VIỆC** "Nhận thông tin HV" (nay chỉ có tin). Sinh ngay lúc quyết định, hạn theo N543 (`hanNhanTin`), nằm trong cùng tuyến việc chính. Đổi lớp, đổi tuần, Huỷ, Hoàn tác, tới tuần: việc đi theo đúng một lần, không sinh lại. Chỉ Lộ trình mới; Chuyển lớp thường giữ như nay.
2. **Thông tin đủ** ở việc và ở tin "Sắp nhận": tên HV, lộ trình mới và lộ trình trước, Target, kết quả thi gần nhất, tuần vào, lớp cũ (N227). GVBM lớp mới nhận tin có cùng thông tin.
3. **GV lớp cũ có tin** HV sang lộ trình nào, lớp nào, từ tuần nào; cả khi HV đang Tạm dừng, Lưu trữ lúc chọn (đường `hocLai`, `viecHen`: nay lớp cũ không nhận gì).
4. **Làm ngay hôm nay:** TVV có tin (nay không có gì), GVCN lớp mới có việc như mục 1, hạn trong ngày.
5. Nút "Chỉ lưu" giữ nguyên nghĩa: không giao việc. Kết thúc học giữ như N553, không thêm việc. Lộ trình mới giữ nguyên lớp: giữ ô tích như nay (N200, N329).
6. **Câu 4.** Quay lại học nhiều HV (Lưu trữ, chọn nhiều): mở cùng hộp như một HV (cách, lớp, tuần, Target), áp cho cả nhóm, từng HV đổi riêng được; HV không làm được thì ghi lý do tại dòng. Một lượt lưu, một Hoàn tác.
7. **Câu 11.** Kết thúc học (tay, cả lớp, tự động) đóng việc "Nhận thông tin HV mới" còn mở của HV đó ở GVCN, BPXL như Tạm dừng đang làm; Hoàn tác thì trả lại đúng việc. Việc chung nhiều HV thì chỉ bớt HV đó.

## 65e · Hoàn tác quyết định Lộ trình mới đã chạy (N558)
Hiện trạng: ① chưa tới tuần thì đổi thẳng, kể cả Kết thúc học: đã đúng (N555), chỉ kiểm lại ở mọi màn chọn Bước tiếp. ② đã chạy:
| Trường hợp | Nay |
|---|---|
| Lớp khác, bấm ngay | hoàn tác được trong 15 phút (`ghi_dao` loại `buoc_tiep.doi_lop`) |
| Lớp khác, hẹn đã tới tuần | không có đường nào |
| Giữ lớp | hoàn tác được khi lộ trình mới còn trắng |
| Lộ trình mới đã có điểm, Case | chỉ đổi lựa chọn, HV vẫn ở lộ trình mới |

Làm:
1. **Nút "Về lộ trình cũ"** ở chỗ đang có Hoàn tác, Đổi của Bước tiếp (Sau thi, Bước tiếp, khung Thi thật ở hồ sơ), không hạn thời gian, cho người có quyền chọn Bước tiếp. Bấm thì hộp nhỏ ngay đó nêu: về lớp nào, lộ trình nào, điều gì giữ lại; nút chính. Xong thì Bước tiếp về "Chờ chọn", chọn Kết thúc học, Học tiếp hay hướng khác được ngay. Bản thân lần này cũng có Hoàn tác.
2. **Lộ trình mới còn trắng:** gỡ hẳn như đường hoàn tác đang có, trả HV, Case, PA, Phối hợp, MT về đúng như trước; chụp cả khi hẹn tới tuần mới chạy.
3. **Lộ trình mới đã có điểm, Case, vi phạm:** KHÔNG xoá gì. Lộ trình đó đóng lại, vẫn xem được ở hồ sơ như một lộ trình đã đóng, ghi rõ "Đã về lộ trình cũ"; lộ trình cũ mở lại, ghi danh lớp cũ mở lại; Case, PA, Phối hợp SOS, MT từng đóng vì "Kết thúc lộ trình" mở lại đúng những cái đã đóng ở lần đó. Case nào không mở lại được thì nói tên.
4. **Lớp cũ** đã kết thúc: bắt chọn lớp trước khi làm. Lớp cũ đã đổi GV: theo GV hiện nay.
5. **Việc, tin:** việc còn mở do quyết định cũ sinh ra thì dừng; GVCN, GVBM hai lớp, TVV, BPXL nhận một tin "HV về lại lớp cũ". Không sinh Bàn giao mới.
6. Lưu danh sách Case, Phối hợp đã đóng ngay lúc chuyển (`luatLoTrinh.ts:520`). Quyết định chạy trước bản này không có danh sách: dò theo lý do và ngày đóng.
7. **Bẫy phải có phép kiểm:** không bao giờ hai lộ trình cùng đang học; mọi nơi đọc "lộ trình hiện tại" bằng số thứ tự lớn nhất (`SQL_CHO_BUOC_TIEP`, `buocTiep.ts:938` và chỗ khác) vẫn ra lộ trình cũ sau khi quay về; đi về rồi lại sang lộ trình mới lần hai; `ghi_dao` đã bị dọn sau 30 ngày. So mọi bảng trước / sau trên bản chép dữ liệu thật (K22), ghi số vào bàn giao.
8. `prSvLoTrinh` HT-3c đang khẳng định "hẹn thì không chụp": sửa theo luật mới.

## PTA rà và gộp (30/12)
Ghép xong rà hai lượt, sửa mười lỗi, mỗi lỗi có phép kiểm (`prDot65b` 10d, 10e, 12b, 15b; `prDot65d` D65-g1 đến g4):
1. Về lộ trình cũ xoá mất kết quả thi thật đã nhập ở lộ trình mới: nay lộ trình đó được giữ.
2. Về lộ trình cũ báo lỗi máy chủ khi đã xếp tay một MT ở lộ trình mới.
3. GV lớp mới đã ghi bài trên lớp, Báo cáo PH thì ghi danh lớp đó còn, không bị gỡ.
4. Về rồi Kết thúc học: "lớp gần nhất" là lớp HV học cuối.
5. Về lộ trình cũ dừng luôn việc "Nhận thông tin" của GVCN lớp mới; Hoàn tác thì trả lại.
6. Tin "Sắp nhận" nhiều HV Lộ trình mới: ghi rõ ba HV quyết sau cùng, còn lại đếm số; số câu không theo số HV.
7. Hộp Quay lại học nhiều HV: mở một HV có Bước tiếp thì hộp chỉ ẩn, không mất lựa chọn.
8. Dừng Chuyển lớp kèm huỷ chạy được với lớp trên 8 HV; Hoàn tác trả cả việc GVCN lớp mới.
9. CX mở lại việc Head đã dừng kèm huỷ: còn HV đã sang lớp thì mở phần của họ, không còn ai thì báo nhờ Head.
10. Xoá một lớp của đợt Báo cáo PH rồi Hoàn tác thì tin đủ lớp; xoá lại tài khoản thì Head có tin mới.

**Để sau:** gỡ hết vai mà không xoá tài khoản thì Head chưa có tin (65b) · việc theo luật khác của BPXL chưa vào "Của BPXL" (65a) · hộp nhiều HV, Lộ trình mới hoặc hẹn tuần sau vẫn mỗi HV một tin (65d) · Hoàn tác 15 phút khi Học tiếp đổi lớp: việc chính SOS tự khép giữa chừng, chưa kiểm (65e) · HV từng thi Checkpoint số n ở lớp khác bị bỏ qua ở số đó mà không báo (65c).

## Đợt 66: lỗi bấm thử theo vai của Đợt 65 (30/12)
Bấm thử (N399) hai lượt, 24 tình huống, 9 vai. Sửa trên nhánh `claude/dot-66`, phép kiểm `prDot66a`, `prDot66b`, `prDot65e` 65E-16, 65E-17.

**Chuông và việc chính Chuyển lớp**
1. Hẹn, huỷ, hẹn lại hoặc đổi sang "Ngay bây giờ": tin "đã dừng" không còn nằm lại khi HV vẫn chuyển.
2. Tin "đã dừng" chỉ tới người của quyết định đang có, không tới lớp đã huỷ từ trước.
3. Về lộ trình cũ: tin của quyết định cũ không sống lại, việc chính Dừng hẳn, không thành Xong.
4. Đổi tuần chuyển: hạn việc chính và tin chưa đọc của BPXL theo tuần mới.
5. Mở lại việc đã dừng: tin "đã dừng" chưa đọc được gỡ, ai đã đọc thì có tin "đã mở lại".
6. BPXL bấm tin "đã dừng" thì mở được việc đó để đọc (không sửa được), chỉ người từng giữ việc Nhận thông tin của lần chuyển ấy.

**Về lộ trình cũ**
7. Lộ trình đã rời không hỏi Bước tiếp, dù có kết quả thi thật.
8. Hồ sơ sau Kết thúc học: nút quay lại mở lớp đã về.
9. GV lớp mới đã ghi bài trên lớp, Báo cáo PH thì hộp nói giữ lộ trình mới.
10. Chuông "HV về lại lớp cũ / lộ trình cũ": tên HV đứng đầu, đủ bản tiếng Anh. Hộp Quay lại học nhiều HV ghi "{lớp} đã kết thúc" ở dòng HV.

**Checkpoint, tài khoản, BPXL, phân công**
11. Xoá tài khoản rồi Hoàn tác, Khôi phục: chuông của GV còn đủ. Hộp Xoá tài khoản có khối "Case và PA".
12. "Của BPXL" của Lead BPXL bằng tổng từng người (N561).
13. Một bài một tên: mọi nơi ghi "Checkpoint n" theo số đang lưu; cách đánh số giữ nguyên.
14. Xếp Checkpoint cho HV còn lượt chưa thi ở lớp cũ: dời chính lượt đó sang lớp này (N562); đã thi thì giữ, báo tên HV và lý do. "Xếp cả lớp" ghi tên từng HV lỗi.
15. Hộp Chuyển lớp KET, PET ghi "Checkpoint chưa thi theo lịch lớp mới".
16. Ô GV của lớp: ✕ là "Chưa có", một chữ "Chưa có" ở mọi ô.
17. Việc "Nhận thông tin" của HV đã xoá hồ sơ vẫn ghi tên HV.

**Để sau:** GVCN lớp mới mở việc thì phần tuyến không đọc được (đổi quyền xem, chờ chủ SP) · đầu khung việc "GVCN nhận thông tin" ghi lớp cũ tới tuần chuyển · tin "Trao đổi với PH" chưa đọc của TVV vẫn ghi tuần cũ · Về lộ trình cũ rồi HV khác cùng lớp đổi quyết định: Hoàn tác có thể báo "đã có thay đổi" (chưa thử) · GV lớp cũ nhận hai tin (Lộ trình mới, Bàn giao) khi từ hai HV chuyển cùng ngày · nút Về lộ trình cũ ở lộ trình đang học · chữ "Đã về lộ trình cũ" luôn hiện ở tab · lý do Case không mở lại · Target ở dòng HV hộp nhiều HV · vào thẳng Bước tiếp · cột dồn trái khi Chọn nhiều học viên · Tổng kết gọi một lần 404 ngay sau khi về · "Xin ý kiến" khó tìm, trả lời của Head chỉ thấy khi mở PA · tin của Head còn "chờ duyệt" sau khi duyệt · tin "việc chưa có người" chưa ghi tên GV đã nghỉ · nút Nhắc việc ở 1280 chưa cuộn đè "Sửa lịch lớp" · góc Phân công GV: cột GVCN trống khoảng 140 px · bản Anh "12 stude…" bị cắt ở 1440 · khôi phục tài khoản không trả đăng ký thông báo đẩy, người đó bật lại · dời tuần Checkpoint theo cách thường vẫn giữ hạn chấm riêng cũ.

**Chưa bấm được:** "Test sắp tới" của GV (chưa thấy lối vào) · đổi người ở "Bài quá 30 ngày" · nhập đủ điểm lượt Checkpoint gần nhất để lượt kế tự hiện · dời ngày tới hạn, quá hạn.
