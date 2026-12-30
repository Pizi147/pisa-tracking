# Đợt 70: Admin nhận tin và việc con "Nhận thông tin" (N569)

> Phiên làm: đọc `superpowers:executing-plans`, làm lần lượt từng phần, mỗi phần phép kiểm đỏ trước.

**Mục tiêu.** Mỗi khi lớp học thay đổi, Admin chi nhánh biết trước khi chuyện xảy ra: MỘT Admin có việc con, các Admin khác có một tin.

**Cách làm.** Việc của Admin là việc giao tay con (`tasks`, `parent_task_id` = việc chính của tuyến), tên "Admin nhận thông tin · …", cùng cách với "GVCN nhận thông tin". Không thêm bảng, không thêm cột, không migrate, không sinh bù cho lần chuyển cũ. Không dùng `viec_nhan_tin` (bảng đó là việc của BPXL, mỗi lớp một dòng mở, khoá tuyến Đổi GV là chính dòng đó).

**Đã cân nhắc.** ① Dòng thứ hai trong `viec_nhan_tin` cho Admin: phải thêm cột vai và sửa mọi chỗ tìm "việc đang mở của lớp", tuyến Đổi GV tách làm đôi. Bỏ. ② Việc giao tay con: khung việc, nút Hoàn thành, Tuyến, Hoàn tác có sẵn. **Chọn.** ③ Chỉ thêm tin, không việc: trái lời chủ SP. Bỏ.

**Người làm.** Opus bản mới nhất, high · phương án B Sonnet, high. Nhánh cắt từ nhánh Đợt 67b (`claude/dot-67b-1b5b90`) sau khi 67b đẩy, vì cùng sửa `lienPhongBan.ts`, `tuyen.ts`.

## Luật (chủ SP 30/12)
Nguyên văn: "admin cũng sẽ được có trong danh sách nhận tin thông báo và task con 'nhận thông tin' dành cho các trường hợp liên quan đến vận hành lớp học kiểu chuyển lớp, mới vào lớp, đổi GV" · chọn "Một Admin".

| Sự kiện | Một Admin | Các Admin khác của chi nhánh |
|---|---|---|
| HV mới vào lớp · Lộ trình mới (có "Tạo việc") | Việc | Tin |
| Chuyển lớp hẹn tuần (lẻ, nhiều HV, Cuối khoá) · Học tiếp hoặc Lộ trình mới sang lớp khác | Việc | Tin |
| Đổi GV, GVCN có "Tạo việc bàn giao" | Việc | Tin |
| Lớp mới · Tạm dừng · Quay lại học · Học tiếp giữ lớp | "Tạo việc" có tích: việc. Không tích: tin | Tin |
| Chuyển lớp "Ngay hôm nay" · Đổi GV không tích · Kết thúc học · kết thúc lớp · đổi ngày khai giảng | Tin | Tin |
| Đổi hẹn, huỷ hẹn, sửa hoặc huỷ quyết định | Việc đổi theo hoặc dừng. Đã xong thì tin "Cập nhật" | Đã đọc thì tin "Cập nhật", chưa đọc thì sửa chữ tin cũ |

Không báo Admin: SOS, Case, PA, vi phạm, chấm điểm, Báo cáo PH, Trao đổi với PH (N173).

**Chọn người** (chi nhánh của lớp HV vào, hoặc lớp có chuyện). Bỏ người bấm và người đã có việc cùng tuyến (GVCN, BPXL). Theo thứ tự: không kiêm vai nào dưới đây → kiêm Head hoặc GĐCN → kiêm BPXL (chi nhánh nào cũng tính) → kiêm Quản trị. Cùng bậc: ít việc mở nhất, bằng nhau thì gán vai sớm hơn (N74). Một lần bấm, một chi nhánh: một người cho mọi lớp. Đang giữ việc thì giữ khi sửa hẹn. Chi nhánh không có Admin khác: không sinh việc, không lùi về Head.

**Một lần bấm** = mỗi chi nhánh một việc, dù bao nhiêu HV, bao nhiêu lớp đến. Mỗi người đúng một tin, kể cả người giữ hai vai. Người bấm không có tin.

**Chuyển phụ trách** (chủ SP 30/12: "người nhận việc có thể chuyển phụ trách sang phần khác"): Admin giữ việc chuyển được cho bất kì tài khoản đang làm việc nào, kể cả BPXL, TVV, GV, chi nhánh khác, bằng ô Phụ trách đang có (N119 ①, N287). Người chuyển tự vào theo dõi, có Hoàn tác; người mới có việc và một tin "Việc mới". Sau đó quyết định đổi tuần, thêm HV: việc giữ người mới. Lớp đến đổi sang chi nhánh khác thì chọn lại Admin của chi nhánh đó, người đang giữ có tin.

**Các Admin khác luôn có tin** (chủ SP nhắc lại 30/12), ở mọi dòng của bảng trên, kể cả khi việc đã chuyển cho người ngoài nhóm Admin.

**Hạn:** `hanNhanTin('Admin', tuần, hôm nay)`, tức chậm nhất Chủ nhật của tuần trước (N543); làm ngay thì như cũ.

**Hai chi nhánh:** lớp cũ khác chi nhánh lớp mới thì việc của Admin chi nhánh lớp mới; Admin chi nhánh lớp cũ có tin. Admin giữ việc mà không thuộc chi nhánh lớp cũ xem được tiến trình như N566, chỉ đọc, không mở được hồ sơ HV chi nhánh khác ngoài phần việc.

**Giữ nguyên (N206 câu 5, 11/12):** GV và BPXL vẫn không có tin kết thúc lớp, đổi ngày khai giảng. Chỉ Admin có. PTA đang hỏi chủ SP có bật cho GV, BPXL không; chưa có lời thì không làm.

## Ràng buộc chung
- Chữ: "Admin nhận thông tin", vai "Admin". Không "máy", không "lô". Chữ mới có bản tiếng Anh ở `shared/i18n/en/dot70.ts`.
- Không đổi bố cục: hộp báo giao việc thêm một dòng theo mẫu đang có, không cần mockup (K10).
- Tốc độ + compute: chọn người đọc `giuVai` đã nhớ (0 câu) và tối đa một câu đếm việc cho cả lần bấm; tin chèn chung câu `notifyLo`. Không câu nào theo số HV. Ghi số câu trước, sau của thêm 30 HV và chuyển 30 HV.
- Chạy lẻ: `npm run build:server` rồi `PISA_CHI_TEP=prDot70 node dist-server/server/src/tests/run.js`; máy ít bộ nhớ, mỗi lúc một lượt.
- Không sửa `plan.md`, tài liệu PTA. Không chạy `npm run check`. Không tên HV thật trong kho.

## Dễ hỏng nhất (mỗi dòng có phép kiểm ở phần ghi trong ngoặc)
1. Admin kiêm BPXL vừa có việc BPXL vừa có việc Admin, hoặc hai tin cho một chuyện (1, 3).
2. Cuối khoá 25 HV sang 4 lớp sinh 4 việc hoặc 25 tin cho một Admin (3).
3. Hoàn tác chuyển lớp để lại việc Admin mồ côi, hoặc việc chính đứng "đang mở" mãi vì việc Admin không dừng theo (3, 4).
4. Hẹn tới tuần, hệ thống thi hành: sinh việc hoặc báo lần hai (2, 3).
5. Admin duy nhất của chi nhánh chính là người bấm: thao tác lỗi thay vì chỉ thôi sinh việc (1).

## Phần 1 · Chọn một Admin
**Tệp:** `server/src/worklist/nguoiNhan.ts` · phép kiểm `server/src/tests/prDot70.tests.ts` (thêm vào `run.ts`).
**Cho phần sau:** `adminNhan(cn: number | null | undefined, o?: { tru?: readonly (number | null | undefined)[]; giu?: readonly number[] }): number | null`
- [ ] Phép kiểm đỏ: Admin và Admin kiêm TVV cùng bậc, ít việc hơn thắng, bằng nhau thì gán sớm hơn · Admin kiêm Head sau Admin kiêm TVV · Admin kiêm BPXL ở chi nhánh khác vẫn xếp sau Head · Quản trị sau cùng · `tru` bỏ người bấm · `giu` thắng mọi bậc khi còn vai · chi nhánh trống, `cn` null, chỉ còn người bấm: `null` · tài khoản khoá, đã xoá, vai toàn hệ thống: không chọn.
- [ ] Viết `adminNhan` trên `nhomVaiCn('office_admin', cn)`, `coVai`, `itViecNhat`. Kiểm xanh, commit.

## Phần 2 · Các sự kiện của `tuyenLe`
**Tệp:** `server/src/worklist/tuyenLe.ts` (`viecConLe`, `nguoiBaoLop`, `baoGvLop`, `tuyenLe`, `nguoiNhanLo`), `viecHen.ts` (`nguoiCua`: `giu` nhận cả Admin đang giữ), `giaoViec.ts` (`LE_NHAN_TIN` và chỗ đọc tên việc con).
**Cho phần sau:** `export const DAU_ADMIN = 'Admin nhận thông tin'`.
- [ ] Phép kiểm đỏ, mỗi sự kiện một ca đếm đúng số việc và số tin của từng người: HV mới (1 HV, 30 HV) · Lộ trình mới giữ lớp · Học tiếp giữ lớp · Tạm dừng, Quay lại học có và không tích · Lớp mới có và không tích (không tích: chỉ Admin có tin, GVCN và BPXL giữ như nay) · Kết thúc học: đúng một tin, không việc.
- [ ] Hẹn tuần: sinh ngay, hạn Chủ nhật trước; đổi tuần thì việc đổi hạn, đổi mô tả, giữ người; huỷ thì dừng, tin chưa đọc gỡ; Hoàn tác trả đủ; tới tuần không sinh, không báo thêm.
- [ ] Thêm dòng Admin vào `viecConLe` (trừ `dung_hoc`), thêm `adminO` vào người có tin. Hộp báo tự có dòng Admin vì dùng chung `viecConLe`. Kiểm xanh, commit.

## Phần 3 · Chuyển lớp
**Tệp:** mới `server/src/worklist/viecAdmin.ts`; gọi từ `lienPhongBan.ts` ở đúng chỗ việc chính được tạo, sửa, dừng (`viecChinhLenh`); `seGiaoChuyenLop`, `nguonChotLop` + `shared/domain/viecSeGiao.ts` (hộp báo); `luatLoTrinh.ts` `thongBaoChuyenVao` (chuyển ngay).
**Cho phần sau:** `dongBoAdmin(ds: readonly { chinh: DongChinh; cn: number | null; lop: number; tuan: string | null; moTa: string; ai: string; hv: readonly number[] }[], boi: number | null, hoanTac?: boolean): void`: đưa việc Admin của mỗi việc chính × chi nhánh lớp đến về đúng quyết định hiện tại, đúng một việc còn mở, đổi tại chỗ. Theo mẫu `dongBoViec` ở `viecGvcnMoi.ts` (giữ người đã giao tay, hạn đã sửa tay).
- [ ] Phép kiểm đỏ: một HV; 25 HV sang 3 lớp cùng chi nhánh = 1 việc, mỗi Admin khác 1 tin; sang 2 chi nhánh = 2 việc; lớp cũ khác chi nhánh; thêm HV cùng ngày vào việc đang mở; HV cuối đổi lớp, huỷ: việc dừng cùng việc chính; đã xong rồi đổi tuần: một tin "Cập nhật", không việc mới; "Ngay hôm nay": chỉ tin; bỏ "Cần bàn giao": chỉ tin; Lộ trình mới sang lớp khác (N559): GVCN và Admin mỗi người một việc, không trùng tin; Hoàn tác từng ca trên về đúng như chưa làm; tới tuần không thêm gì.
- [ ] Hộp báo ghi đúng tên người, đúng hạn sẽ sinh, ở lẻ, nhiều HV, Cuối khoá. Ca so "hộp nói" với "việc thật sinh".
- [ ] Mô tả việc: lớp cũ → lớp mới, tuần, HV, GV lớp mới, cùng nội dung BPXL thấy (N249), không thêm khối mới. Kiểm xanh, commit.

## Phần 4 · Đổi GV
**Tệp:** `lienPhongBan.ts` (`sinhNhanTinDoiGv`, `dongBoNhanTinDoi`), `phanCongGv.ts` (hộp xem trước), dùng lại `dongBoAdmin`.
- [ ] Phép kiểm đỏ: đổi 1 môn; đổi 3 môn cùng lần lưu = 1 việc; lưu thêm khi việc còn mở: vào việc đó; nhiều lớp cùng chi nhánh trong một lần lưu: mỗi việc chính một việc, cùng một Admin; không tích: chỉ tin; Hoàn tác; đổi rồi đổi lại trong ngày. Kiểm xanh, commit.

## Phần 5 · Chỉ tin: kết thúc lớp, đổi ngày khai giảng
**Tệp:** `xoaKetThucLop.ts` (`baoKetThucLop`), `schedule.ts` (`setClassProgress`).
- [ ] Phép kiểm đỏ: mỗi Admin chi nhánh một tin nhóm `biet`; GV, BPXL không có thêm tin nào so với nay; Hoàn tác hoặc đổi lại trong ngày: gỡ tin chưa đọc; hệ thống tự đóng lớp trống: không tin. Chữ: "Lớp {mã} đã kết thúc", "{mã} · khai giảng {tuần cũ} → {tuần mới}". Bấm mở trang lớp. Kiểm xanh, commit.

## Phần 6 · Quyền, người nghỉ, chỗ hiện
**Tệp:** `yThuc/tuyen.ts` (cổng N566 thêm `DAU_ADMIN`), `platform/viecKhiXoa.ts`, danh sách Công việc và khung việc nơi đang đọc theo `DAU_GVCN` hoặc chữ "BPXL nhận thông tin", `shared/huongDan` phần của Admin.
- [ ] Phép kiểm chuyển phụ trách: Admin chuyển cho Admin khác, BPXL, TVV, người chi nhánh khác; người đã có tin để biết nay nhận việc thì có đúng một tin "Việc mới"; Hoàn tác trả người cũ; đổi tuần sau khi chuyển giữ người mới; người mới xong thì việc chính xong theo; người mới đọc được tiến trình như Admin giữ việc.
- [ ] Phép kiểm quyền: Admin giữ việc đọc tiến trình, không ghi được bước người khác; Admin chi nhánh khác không giữ việc: chặn; Admin hết vai hoặc nghỉ: việc theo đúng cách việc "BPXL nhận thông tin" đang theo.
- [ ] Mở đúng khung việc Admin, hộp báo Chuyển lớp, Công việc của Admin một lần, giao diện tối, 1440, chụp ảnh. Commit.

## Phần 7 · Bấm tin mở panel công việc (N570 ②, ③)
Nay các tin "HV mới", "Lộ trình mới", "Quay lại học", "Tạm dừng", "Sắp nhận", "Sắp nhận lớp", "chuyển vào lớp" mở trang lớp hoặc hồ sơ HV (`duongLe`, `viecHen.ts` 76 và 138, `lenhChuyen.ts` 405 và 496, `phanCongGv.ts` 333, `viecGvcnMoi.ts` 126 và 131, `tuyenLe.ts` 194).
**Luật.** Lần bấm có việc chính: mọi tin của lần đó mở `duongTinViec('van_hanh', <việc chính>, false)`; người giữ việc con mở việc của mình (đang đúng). Người có tin mà chưa là người theo dõi mặc định (GV mới chưa tới tuần dạy, Admin hoặc Head chi nhánh kia) thì thêm vào theo dõi, tự bỏ được. Không có việc chính: giữ đường cũ.
- [ ] Phép kiểm đỏ: mỗi sự kiện, lấy từng tin của từng người rồi gọi đúng cổng đọc panel bằng tài khoản đó: 200, không 403, 404 · việc đã xong, đã dừng, HV đã sang lớp mới vẫn mở được · người đã tự bỏ theo dõi vẫn mở được tin cũ · Hoàn tác xoá việc chính thì tin chưa đọc gỡ, tin đã đọc không dẫn tới trang lỗi.
- [ ] Phép kiểm "ngay lúc đặt": mỗi sự kiện hẹn tuần, số tin của từng người lúc lưu = số tin sau khi tới tuần.
- [ ] Tin cũ trong chuông giữ đường cũ, không sửa dữ liệu.

## Phần 8 · Người theo dõi chỉ hiện ảnh (N570 ④)
**Tệp:** `web/src/modules/congViec/KhoiGiaoViec.tsx` `DongTheoDoi` (cả dạng `gon` lẫn dạng chip), `web/src/index.css`.
- [ ] Hàng ngoài: chỉ `AnhNguoi` 24, cách đều, hết bề ngang thì "+n"; tối đa 10 ảnh ở 1440, panel hẹp ít hơn theo cách ẩn sẵn có. `title` = tên và vai. Bấm vào hàng mở hộp đang có (ảnh, đủ tên, vai, ✕, + Thêm người), không đổi hộp. Nhãn cho trình đọc màn hình giữ đủ tên. Dạng chip (Meeting, nơi khác) dùng cùng hàng ảnh.
- [ ] Phụ trách giữ ảnh kèm tên: chủ SP chỉ nói phần theo dõi.
- [ ] Ảnh cặp trước, sau của một panel, tối, 1440 và 1280; `kiem.mjs` trên tệp vừa sửa.

## PTA trả lời phiên làm (30/12)
a. Lộ trình mới làm ngay sang lớp khác, có "Tạo việc": Admin có việc, như GVCN. · b. Một lần bấm nhiều việc chính: mỗi việc chính một việc, cùng một Admin (dùng khoá `luot` sẵn có), tin để biết gộp một. · c. Kiêm Head, GĐCN tính mọi chi nhánh. · d. Hẹn cũ được sửa sau khi lên bản thì lúc đó Admin có việc; không tự sinh khi lên bản. · e. Kết thúc lớp kèm HV kết thúc học: Admin chỉ có tin "Lớp … đã kết thúc". · Chuyển lớp ngay nhiều HV: tin Admin đi cùng `tinChuyenNgay`, một lần bấm một tin. · Quay lại học ở chi nhánh khác: Admin chi nhánh cũ có một tin. · Tin chuyển tay giữ chữ "… giao bạn". · Lớp sang chi nhánh khác mà người giữ chưa đọc tin: gỡ tin, không thay.

## Bảng câu hỏi logic (K19)
Bản bàn giao có bảng `mã câu | trả lời | phép kiểm` theo `docs/pta/cau-hoi-logic.md`.

## Xong là
Mọi ca trong bảng Luật có phép kiểm đếm theo người, xanh; các tệp phép kiểm cũ của Chuyển lớp, Đổi GV, hẹn tuần, chuông chạy lẻ xanh (ca cũ đếm số việc hoặc số tin đổi vì thêm Admin: sửa số, ghi lý do từng ca); `tsc` sạch; `ban-giao-70.md` ở thư mục này có mục "Để bấm thử cuối"; đẩy nhánh, không mở PR, không dòng ghi công.
