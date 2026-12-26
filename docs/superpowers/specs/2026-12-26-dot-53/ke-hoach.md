# Đợt 53 · Việc treo chưa có phiếu (rà 26/12 tối)

**Đích:** mọi ý treo còn đúng trên main `d187604e8` có phiếu, đã hết thì gạch, cần đổi luật thì thành câu hỏi. Chủ SP (N512): "còn gì chưa làm lên plan làm đi".

**Cách rà:** đọc `../2026-12-26-dot-37/de-sau.md`, mục Để sau ở `trang-thai.md`, `ban-giao-pta.md`, mục 2 của `../2026-12-26-sau-v75/ke-hoach.md`, [XM] của các bàn giao từ 24/12 (cả nhánh Đợt 52), rồi mở mã. Chỉ đọc mã, chưa mở màn. Ý từ trước 24/12 đã lọc một lần ở `de-sau.md`, lần này chỉ soát lại một phần.

Không migrate, không màn mới, không đổi luật. Số dòng là của main `d187604e8`, tìm theo tên hàm. "Lượt" là bảng "Các lượt chạy" ở `../2026-12-26-sau-v75/ke-hoach.md`.

## 1 · Việc làm: 14 việc, bốn nhóm PR

| Nhóm | Việc | Chờ | Nhánh |
|---|---|---|---|
| **53a** | 1, 2 | **không, làm ngay** | `claude/dot-53a-tieng-anh` |
| **53b** | 3 đến 9 | hết lượt 2: 39a-2, 39b-2, 39b-3, 50a-1, 51, 52 | `claude/dot-53b-loi-treo` |
| **53c** | 10, 11, 12 | 40b-2, 39a-3, 39c. Không chạy cùng lúc với 39d, 42e (chung `baoPhTvv.ts`) | `claude/dot-53c-tra-lai` |
| **53d** | 13, 14 | 44 (cuối cùng) | `claude/dot-53d-don-cam-nang` |

| # | Người dùng thấy | Chỗ |
|---|---|---|
| 1 | GV dùng tiếng Anh vẫn gặp câu lỗi tiếng Việt khi gửi đề xuất, chọn bước tiếp, mở hồ sơ GV | `server/src/{duyet,loTrinh,giaoVien}` |
| 2 | Phân tích › Bảng vận hành ở màn 1280: nút Xuất Excel tràn mép phải | `phanTich/BangVanHanh.tsx`, `dungChung.tsx` |
| 3 | Admin không được đặt KCK, nhưng gõ "6.5 KCK" lúc chuyển HV lên FT thì HV vẫn có dấu KCK | `classes/lenhChuyen.ts` `raLenh` |
| 4 | Xếp hàng loạt có "Thi lại" rồi bấm Hoàn tác: điểm về, Case đã đóng không về | `keHoach/keHoachTest.ts`, `hoanTacSos.ts` |
| 5 | HV đã sang chi nhánh khác: mở MT ở lớp cũ, nút Xoá kỹ năng vẫn sáng, bấm thì báo không có quyền | `fasttrack/attempts.ts:1448` |
| 6 | Hướng dẫn Admin chưa nói xoá, khôi phục được từng kỹ năng của MT | `shared/huongDan/admin.ts:380` |
| 7 | (không thấy) Mã phối hợp SOS không ai gọi, Đợt 52 chừa lại | `yThuc/PhoiHopSosSection.tsx`, `routes/index.ts` |
| 8 | Thêm PA: ô Nội dung không có B / I / U, mà sửa ở thẻ PA thì có | `cases/FormPa.tsx:96` |
| 9 | "1 / 4 buổi" có lúc gãy thành hai dòng | `cases/CasePanel.tsx:1311` `abBuoi` |
| 10 | Việc Trao đổi với PH của lộ trình cũ còn nút Trả lại, bấm thì báo "chỉ xem" | `yThuc/baoPhTvv.ts:806, 987` |
| 11 | GVCN trả lại nhầm vi phạm: sau 60 giây không rút được, dù máy chủ cho rút | `yThuc/ChiTietViPham.tsx:126` |
| 12 | Phân tích: tắt nhóm cột "Kết quả" ở Fast Track, sang Lớp thường thì bảng mất hết cột và không có chỗ bật lại | `phanTich/TongHopTestSos.tsx:132` |
| 13 | (không thấy) Đường và mã thừa sau khi trang Test, phiếu MT đổi | mục 2, việc 13 |
| 14 | Cẩm nang in còn tên việc cũ, "Chỉ nhắc nhở", hai việc đã bỏ | `docs/cam-nang/` |

## 2 · Chi tiết

**Việc 1.** Tiếng Anh chỉ cần cho màn GV dùng (D11, đặc tả 26/10). Phép `EN-LOI-GV` (`prEn.tests.ts:646`, `THU_MUC_LOI_GV`) chưa quét ba thư mục trên. 40c-2 sắp cho GVCN chọn bước tiếp nên `loTrinh` cần trước.
- Đỏ: thêm `duyet`, `loTrinh`, `giaoVien` vào `THU_MUC_LOI_GV`; hiện khoảng 38 câu trơn chưa dịch, chưa kể câu có biến.
- Sửa: khoá Anh ở `shared/i18n/en/dot53.ts`; câu có biến đi qua `loi()`. Chữ Việt giữ nguyên. Không thêm thư mục khác: `platform`, `phanTich`, `keHoach` là màn quản lý.

**Việc 2.** Có người thấy ở phiên 39a-1, chưa dựng lại bằng mã. Mở màn ở 1280, vai Head có nhiều chi nhánh, trước. Không tràn nữa thì ghi "đã hết". Tràn thì cho hàng lọc co ô Tìm người trước, không bỏ nút, không xuống hai dòng. Đo: mép phải của nút không vượt mép phải của bảng ở 1280, 1440, 1920.

**Việc 3.** Luật: đặt KCK là của Head, Quản trị, TVV, CX (N52, `duocDoiKck`). Đợt 52 chặn các đường thêm HV, Học tiếp, Quay lại học bằng `chanThemKck` (`fasttrack/cycles.ts`), chừa đường này. `datKck` lúc thi hành không hỏi lại quyền, nên phải chặn lúc ra lệnh.
- Trong `raLenh`, trước đoạn tự điền Target: dòng nào người dùng GỬI có KCK, mà HV và quyết định đang chờ đều chưa có KCK, thì hỏi `duocDoiKck`. Không được thì dòng đó vào `failed` với câu `CHI_DAT_KCK`, các dòng khác vẫn chạy. KCK máy tự mang theo từ khoá cũ thì không chặn. `suaLenh` đi qua `raLenh` nên không sửa riêng; Admin sửa tuần của quyết định Head đã đặt KCK vẫn được. Lệnh máy ra khi thẻ quá hạn tự duyệt thì không chặn.
- Đỏ: Admin ra lệnh "6.5 KCK" thì HV không có KCK, HV khác cùng lô vẫn chuyển · Head, TVV, CX được · Admin đổi tuần quyết định có sẵn KCK được.
- Tốc độ: chỉ khi có dòng gửi KCK mới thêm một câu đọc cho cả lô.

**Việc 4.** `xepCoHoanTac` ở `luuLo` (`keHoachTest.ts:1687`) chỉ chụp lịch và điểm. Đường Xoá kỹ năng một HV đã chụp thêm phần SOS bằng `chupSosKem`. Theo K5 và N492 ②: Case chưa ai làm gì từ lúc lưu thì trả y như trước, đã có người làm thì giữ.
- Sửa: với các HV có dòng "thi lại" của lô, bọc lần xếp bằng `chupSosKem` của từng HV. `daoSosKem` đang đọc một bản ghi (`.get`), đổi thành đọc mọi bản ghi của lần lưu đó.
- Đỏ: hai HV cùng lô, mỗi HV một Case mở, Thi lại đúng kỹ năng đó thì Case đóng; Hoàn tác thì mọi bảng như trước lúc lưu · có bình luận mới vào một Case sau lúc lưu thì Case đó giữ, HV kia vẫn về · lô không có Thi lại thì số câu SQL không đổi.
- Thử trên bản chép thật (K22).

**Việc 5.** `canSkipSkill` hỏi quyền chỉ với lớp, còn lúc xoá (`attempts.ts:1702`) hỏi cả lớp và HV. Truyền thêm `studentId: a.student_id`. Đỏ: Admin và Head chi nhánh cũ mở lượt của HV đã sang chi nhánh khác thì cờ tắt, còn HV đang ở chi nhánh mình thì bật. Không đổi quyền, chỉ thôi mời bấm.

**Việc 6.** Thêm "xoá, khôi phục từng kỹ năng" vào câu "Làm", kèm bản Anh.

**Việc 7.** Làm phần Đợt 52 chừa lại (việc 6 của phiếu đó): chuyển kiểu `CoordTurn`, `CoordAction` sang tệp kiểu cạnh đó, xoá thân component và `POST /attempts/:id/phoi-hop-sos`. Sửa phép kiểm và `scripts/man-gv.json` đang đọc tệp này. Phép giữ quyền của đường bị xoá thì chuyển sang kiểm "đường không còn".

**Việc 8.** Khung v75 vẽ ô có B / I / U. Trong `FormPa`, thay `OMau` bằng `OSoan` có `viDu`, như `OGoTuLuu` đang làm ở `TaiCho.tsx`; giữ nhãn mẫu và cách đếm chữ `chuThat`. Chưa cần dán ảnh lúc thêm. Phép kiểm: PA thêm có chữ đậm thì thẻ PA hiện đậm; chỉ có nhãn thì không lưu được. Soi mọi chỗ mở `FormPa` (thêm, Thay PA, Tiếp tục theo dõi).

**Việc 9.** Dùng khoảng trắng không ngắt trong chuỗi hiện của `abBuoi`. Phép kiểm đọc chuỗi, cả bản Anh.

**Việc 10.** `traLai` chặn lần của lộ trình cũ (`chanLanLoTrinhCu`), nhưng `traLaiDuocKhong` không hỏi. Thêm cột `lt_khac` (`LT_KHAC_SQL`, `access.ts`) vào câu nạp việc đã nối bảng lần xử lý, rồi hỏi `laLanLoTrinhCu` ở `traLaiDuocKhong`; dòng 987 dùng lại đúng hàm đó. Đỏ: TVV mở việc của lộ trình cũ thì `coTheTraLai` là false; lộ trình đang học thì không đổi. Không thêm câu SQL.

**Việc 11.** Quyền có sẵn (N504, `rutDuoc`), nút có sẵn (`DaiChoGvSua`), chỉ đang truyền `onRut={null}`. Khi yêu cầu có `coTheRut` thì truyền `rutTraLai` và nút Hoàn tác, chép cách ở `PanelBaoPhTvv.tsx:250`. Câu xem vi phạm trả thêm cờ `coTheRut` nếu chưa có. Đỏ: GVCN rút được yêu cầu của mình, không thấy nút ở yêu cầu TVV gửi; GV bộ môn không thấy nút.

**Việc 12.** Lớp thường chỉ có một nhóm cột nên không có mục "Cột hiện"; bảng vẫn lọc theo lựa chọn của Fast Track. Dùng một biến `hien`: còn một nhóm thì hiện hết, còn lại theo `cotHien`; dùng cho cả bảng và `bangXuatTongHop`. Đỏ: lựa chọn đã lưu không có "Kết quả", mở Lớp thường, bảng và Excel vẫn đủ cột; Fast Track giữ lựa chọn cũ.

**Việc 13.** Chỉ xoá khi grep xác nhận không còn ai gọi: `GET /cham/lich-test/qua-han` (web thôi gọi sau 40a) cùng trần ở `tocDoDuong.ts` · nhánh `bo-ky-nang` trong `HopThaoTacMt.tsx` (hộp Kế hoạch Test vẫn dùng khoá này, đừng xoá khoá) · `KhoiEm` ở `BangLan.tsx`. Chữ "Nhắc nhở" ở lịch sử thì GIỮ vì còn dữ liệu cũ.

**Việc 14.** Nguồn: `ban-giao-39a-1.md` ý 9 (khoảng 25 chỗ tên cũ), `ban-giao-47a.md` ý 7, `ban-giao-49a.md` ý 9, `ban-giao-35b.md`, `ban-giao-36b.md` (câu "MT sau tự dời" ở cuốn BPXL). Sửa `docs/cam-nang/noi-dung/`, chụp lại ảnh, sinh lại bằng `sinh.mjs`. PDF để ngoài kho.

## 3 · Đã hết, hoặc đã có chỗ

| Ý | Vì sao bỏ |
|---|---|
| Lượt Final chỉ có kỹ năng tổng hợp báo lỗi 500 | Đã báo câu rõ, `attempts.ts:2640` |
| "Không có việc nào khớp bộ lọc" hiện khi vừa xong việc | Đợt 36c, `CumXong` |
| Hai luật SĐT; tạo tài khoản không kiểm SĐT | Cùng hàm `docSdt` |
| Quyền xem 7 ngày lệch giờ UTC | `access.ts:96` đã theo giờ VN |
| Dòng Chuyển lớp ghi "vào , W4 SEP"; tên việc Xếp lịch MT lặp; việc nằm ở Head chi nhánh cũ | Đợt 46 |
| Đóng hộp chuông khi bấm Hoàn tác "Đã xem hết" | `useBamNgoai.ts` đã chừa thông báo |
| Thông báo nổi che nút Chốt; chữ "Tạm dừng / Kết thúc học" bị cắt | Đợt 25b, chữ ngắn ở `CuoiKhoaLop.tsx:645` |
| Tự thêm mình để giữ quyền đọc việc | cờ `nhoGiao` nay có ở cả dòng nhắc |
| Bảng trong panel Theo dõi Báo cáo PH bị cắt cột | cột nay 160 + 90 mỗi phần, vừa panel |
| `OBaoPh`, `BaoPhDu`, `BangPhoiHopHoSo`, `KhoiLuot`, đường `luoi-ket-qua` | đã xoá |
| Dải "Chỉ xem" ghi sai người nhận khi GV thôi hai môn | `DaiChuyenLop.tsx` ghi từng môn, từng người |
| Xuất Excel thêm điểm đầu vào | có `COT_DAU_VAO_XUAT` |
| In hướng dẫn còn mũi mở | `MucHuongDan.tsx` có `print:hidden` |
| Trợ giúp Xếp lịch MT (Head), gán TVV (TVV) | đã sửa |
| Ô Mock Test chưa có điểm in "–", dễ nhầm dấu vắng "-" | N410 đã chốt, #3426 để trống ô |
| Phép `prDot21a` đỏ oan | đã bỏ giờ dạng `dd/mm/yy hh:mm` |
| Tin "Có kết quả", ô Theo dõi lệch tab, bỏ theo dõi không Hoàn tác | 39d |
| "33 HV", "12/20 HV" tiếng Anh; nút "Gán TVV"; tên TVV ở Tổng quan; hạn BPXL | 42b; 40b, 41b; 40a; 43b |

**Còn đúng nhưng không làm:** link cũ `?nhom=kq-meeting` (web không còn tạo link này, vẫn mở ra Công việc) · F5 khi lớp hết việc thì ô lọc ghi "Một lớp" (hiếm) · việc con giao tay của việc đã bỏ mất nút về việc chính (vẫn làm xong được) · nút Hoàn tác cố định cho Quay lại học (toast đủ) · câu lỗi tiếng Anh ở màn quản lý (D11).

**Chưa kết luận được bằng đọc mã, để bấm thử cuối (K13):** HV là người duy nhất của việc Nhận thông tin, đổi lớp rồi Hoàn tác thì hạn có đổi không · GVCN nhận tin trùng khi TVV báo gộp hai lần · form Xử lý chọn RP2 mà Tuyến ghi RP1 · quá 200 tin chưa đọc thì số ở chuông lớn hơn số dòng.

**Lúc deploy, không phải việc code:** lệnh `tra-bai-ve-lop-cu` (đã ghi ở `TRIEN_KHAI.md`).

## 4 · Phải hỏi chủ SP: ĐÃ TRẢ LỜI 26/12 đêm (N517)

1 có · 2 có · 3 không làm · 4 có, ở Hành trình · 5 không làm · 6 tính trễ. Phiếu: `../2026-12-26-dot-54/ke-hoach.md`.

1. **Dời MT thì hạn phương án có dời theo không?** Phương án "làm đến MT2" đang giữ ngày MT2 lúc đầu. Head dời MT2 muộn hơn thì hạn phương án vẫn ở ngày cũ, nên GV bị đòi Kết quả cuối trước khi HV thi MT2. Phương án "đến lúc thi" thì đã tự dời. Đếm gần đúng trên dữ liệu 25/12: 53 phương án đang chạy có MT2 muộn hơn hạn, 19 cái hạn chưa tới. **Khuyên: có, dời theo**, chỉ áp cho lần dời lịch từ ngày lên bản.
2. **Rút yêu cầu trả lại vi phạm thì có cộng 3 ngày không?** GV gửi lại thì GVCN được thêm 3 ngày. Nhưng nếu TVV hoặc GVCN tự rút yêu cầu sau khi hạn đã qua, việc của GVCN đỏ ngay. **Khuyên: cũng cộng 3 ngày**, cho giống nhau.
3. **Nhập kết quả thi thật có cần đính kèm ảnh hoặc tệp bảng điểm không?** Khung v75 có vẽ ô này, web chưa có. **Khuyên: có, làm sau cùng**; ai xem được kết quả thi thì xem được tệp. Tốn thêm một ít chỗ lưu.
4. **Dòng "bài, dạng bài và kết quả" GV ghi trong Kết quả PA có hiện ở chỗ khác không?** Nay chỉ thấy trong Case. **Khuyên: hiện thêm ở Hành trình của HV; không tự đưa vào Báo cáo PH**, vì PH sẽ đọc quá nhiều chi tiết.
5. **Có cần ô ghi chú cho lớp và cho lộ trình không?** Web chưa có chỗ gõ hai ghi chú này, trong dữ liệu cũng chưa có dòng nào. **Khuyên: không làm**; đã có ghi chú của từng HV.
6. **Việc có hạn 14:00 mà làm lúc 16:00 cùng ngày: Phân tích tính đúng hạn hay trễ?** Nay tính đúng hạn vì chỉ so ngày, trong khi Công việc đã báo đỏ từ 14:00. **Khuyên: giữ như nay**, trễ vài giờ không đáng trừ.

## 5 · Lời giao

Model chung: Opus 5.6 · high (B: Sonnet 5.6 · xhigh). PTA: 53b chạy `/security-review` cho việc 3, `/code-review high` cho việc 4.

### 53a (dán được ngay)

```text
Bạn làm phần 53a của Đợt 53 trong repo PISA Tracking: câu lỗi tiếng Anh cho GV và nút Xuất Excel ở màn 1280. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-53a-tieng-anh` từ `origin/main`. Kiểm có `docs/superpowers/specs/2026-12-26-dot-53/ke-hoach.md`; thiếu thì dừng và báo.
2. Đọc `CLAUDE.md` và tệp đó. Chỉ làm Việc 1 và 2.
3. Mỗi việc: dựng lại lỗi trước (phép kiểm đỏ; Việc 2 là ảnh và số đo ở 1280), sửa, chạy phép liên quan và tsc, commit riêng. Dựng không ra thì ghi vào bàn giao, không sửa. Việc 2 gọi skill `thiet-ke` nếu phiên có, loại sửa nhỏ.
4. Xong: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` xong.
5. Ghi `docs/superpowers/specs/2026-12-26-dot-53/ban-giao-53a.md` (đã sửa gì, [XM], "Để bấm thử cuối", kết quả check), đẩy nhánh, mở PR NHÁP; mô tả có dòng "Tốc độ + compute". Rồi dừng, không tự gộp.
6. Không migrate, không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Kho công khai: không ghi tên thật của HV. Commit và PR không có dòng ghi công.
```

### 53b (sau khi hết lượt 2)

```text
Bạn làm phần 53b của Đợt 53 trong repo PISA Tracking: bảy lỗi treo. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-53b-loi-treo` từ `origin/main`. Trên main phải có 39a-2, 39b-2, 39b-3, 50a-1, Đợt 51 và Đợt 52 (kiểm: hàm `chanThemKck` ở `server/src/fasttrack/cycles.ts`, tệp `prDot52.tests.ts`). Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`, `docs/superpowers/specs/2026-12-26-dot-53/ke-hoach.md`, bàn giao Đợt 52. Luật tìm bằng grep trong `plan.md`: N52, N143, N492, N504. Chỉ làm Việc 3 đến 9.
3. Mỗi việc: phép kiểm đỏ trong `server/src/tests/prDot53b.tests.ts`, sửa, chạy phép liên quan và tsc, commit riêng. Mã đã đổi so với kế hoạch thì theo mã, ghi vào bàn giao. Không đổi quyền ai. Việc 4 thử trên bản chép dữ liệu thật nếu máy có; cloud không có thì ghi rõ để PTA thử. Việc 8, 9 gọi skill `thiet-ke` nếu phiên có, loại sửa nhỏ.
4. Xong: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` xong.
5. Ghi `docs/superpowers/specs/2026-12-26-dot-53/ban-giao-53b.md` (từng việc, [XM], "Để bấm thử cuối", kết quả check), đẩy nhánh, mở PR NHÁP; mô tả có bảng câu K19 và dòng "Tốc độ + compute" kèm số đo. Rồi dừng, không tự gộp.
6. Không migrate, không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Kho công khai: không ghi tên thật của HV. Commit và PR không có dòng ghi công.
```

### 53c (sau 40b-2, 39a-3, 39c; không cùng lúc với 39d, 42e)

**PTA thêm 26/12 đêm cho 53c** (cùng PR, mỗi việc một phép đỏ trước):
- Khôi phục kết quả cuối có Kết thúc Case: đóng lại Case khi từ lúc xoá chưa ai đổi gì ở Case; đã có người đổi thì giữ Case mở và nói rõ trong hộp ([XM] 9 của `ban-giao-39b-2.md`).
- GVCN bấm "Kết thúc sớm…" sau khi GV đã xin: GV Hoàn tác thì chỉ rút phần của GV, phần GVCN xin còn nguyên ([XM] 10, mới đọc mã, thử lại trước).
- Lớp của chương trình không có Test (50a) ở Phân tích SOS, bảng "Kỹ năng và phương án": không đếm vào bảng, vì không có MT để đo ([XM] 3 của `ban-giao-39c.md`).
- KCK: Admin gọi thẳng API gửi Target thường cho HV đang có KCK thì bỏ được KCK; hồ sơ HV vốn cấm cả hai chiều với người không đặt được KCK. Chặn ở `raLenh`, `suaMucTieuLenh` cho cùng luật ([XM] 7 của `ban-giao-53b.md`).
- `QuayLaiHoc.tsx`: ẩn ô KCK với người không đặt được, dùng cờ `datKck` như panel Chuyển lớp ([XM] 8). Vài dòng "Khi chuyển, web sẽ" chưa có bản Anh ([XM] 9).
- Xếp hàng loạt: phần lịch (`xepCoHoanTac`) chụp cuối lô, người khác sửa điểm hoặc lịch của HV trước đúng lúc máy còn lưu HV sau thì Hoàn tác ghi đè. Chụp theo từng HV như phần SOS ([XM] 6).
- Nhật ký quản trị bản Anh còn "Không có Test", "10 tuần" ([XM] 3 của `ban-giao-50a-2.md`).
- **Hoàn tác "Tuần bắt đầu, Dời MT theo" trả cả hạn chấm** (rà Đợt 54, có từ trước): hạn chấm trong `nghia_vu` còn ở tuần mới sau Hoàn tác, 8 trong 32 HV thử. Dựng lại trên bản gốc trước khi sửa; `dongDaoLoTrinhNhieu` chưa chụp `nghia_vu` như `dongLich` ở `keHoach/hoanTacLich.ts`.
- **N518:** Báo cáo tháng của lớp không có Test chỉ đòi môn HV đang học. `classes/baoCaoPh.ts`: hai nơi gọi `phanKhongCan(bo, lopFt(c), monCuaDot(…), …)` nay chỉ lọc cho FT; thêm lớp `khongCoTest(c)`, lấy môn đăng ký ở lộ trình đang học ở lớp đó, không thêm câu SQL cho từng HV. Phép đỏ: HV chỉ học Toán thì số còn thiếu, việc, chuông, người viết, Xuất đều chỉ tính Chung và Toán; đổi môn giữa tháng thì tính lại, chữ đã viết của môn cũ còn; HV học đủ môn và lớp BE, PET, KET, FT không đổi.

```text
Bạn làm phần 53c của Đợt 53 trong repo PISA Tracking: nút Trả lại, nút Rút, cột bảng Lớp thường. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-53c-tra-lai` từ `origin/main`. Trên main phải có 40b-2, 39a-3, 39c. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`, `docs/superpowers/specs/2026-12-26-dot-53/ke-hoach.md`, luật N61, N304, N504 trong `plan.md` (grep). Chỉ làm Việc 10, 11, 12 và các ý "PTA thêm" ở đầu mục 53c.
3. Mỗi việc: phép kiểm đỏ trong `server/src/tests/prDot53c.tests.ts`, sửa, chạy phép liên quan và tsc, commit riêng. Không đổi quyền ở máy chủ. Mã đã khác kế hoạch thì theo mã, ghi vào bàn giao. Việc 11, 12 gọi skill `thiet-ke` nếu phiên có, loại sửa nhỏ, chụp màn 1440 và 1280.
4. Xong: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` xong.
5. Ghi `docs/superpowers/specs/2026-12-26-dot-53/ban-giao-53c.md` (từng việc, [XM], "Để bấm thử cuối", kết quả check), đẩy nhánh, mở PR NHÁP; mô tả có bảng câu K19 và dòng "Tốc độ + compute". Rồi dừng, không tự gộp.
6. Không migrate, không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Kho công khai: không ghi tên thật của HV. Commit và PR không có dòng ghi công.
```

### 53d (sau Đợt 44)

```text
Bạn làm phần 53d của Đợt 53 trong repo PISA Tracking: dọn mã thừa và cập nhật cẩm nang. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-53d-don-cam-nang` từ `origin/main`. Trên main phải có Đợt 44. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md` và `docs/superpowers/specs/2026-12-26-dot-53/ke-hoach.md`. Chỉ làm Việc 13 và 14.
3. Việc 13: grep từng tên trước khi xoá, còn nơi gọi thì để lại và ghi vào bàn giao. Việc 14: đối chiếu từng cuốn với web trên main và `shared/huongDan/`, sửa chữ, chụp lại ảnh bằng dữ liệu mẫu, sinh lại bằng `docs/cam-nang/sinh.mjs`. PDF để ngoài kho.
4. Xong: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` xong.
5. Ghi `docs/superpowers/specs/2026-12-26-dot-53/ban-giao-53d.md` (đã xoá gì, đã sửa trang nào, chỗ để PDF, kết quả check), đẩy nhánh, mở PR NHÁP. Rồi dừng, không tự gộp.
6. Không migrate, không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh duyệt PR. Kho công khai: ảnh và chữ không có tên thật của HV. Commit và PR không có dòng ghi công.
```
