# Đợt 33 (25/12/2026): phần đã chốt sau buổi họp

Luật: `grep -n "^| N46[789]\|^| N47[0-3]" plan.md`. Lời chủ SP: `loi-chu-sp.md`. Thiết kế chín ý: `thiet-ke.md`. Khảo sát mã: `ghi-chep/`.
Đợt này chỉ gồm điều chủ SP đã chốt và không đổi bố cục màn nào, nên không cần khung duyệt (K10). Phần đổi bố cục là P6 trở đi, chờ duyệt `thiet-ke/v74/`.
**Không tự làm sớm phần đang chờ:** không gộp dòng ở Công việc, không đổi form Kết quả PA, không đổi SOS / Case, không đụng loại PA Tutor, không đổi kỳ của PA đang chạy.

| Phần | Việc | Chạy ở | Model · effort | B |
|---|---|---|---|---|
| 33a | N468 ① dòng điểm lặp · N473 GV thấy Trao đổi với PH · N471 Test mở đúng tuần · N472 gỡ quản lý Tutor · N473 tên trang "Danh sách học sinh" | cloud | Opus 5.6 · medium | Sonnet 5.6 · high |
| 33b | N469 Kết quả PA 4 tuần một lần, chỉ PA mới | cloud | Opus 5.6 · high | Opus 5.6 · medium |
| 33c | N470 người theo dõi | cloud | Opus 5.6 · high | Sonnet 5.6 · high |

Mỗi phần một phiên, một nhánh, một PR nháp, chạy cùng lúc được. Trùng tệp nhẹ: 33a đổi tên trang ở nhiều tệp nên **việc đổi tên là commit cuối, làm bằng script, ghép `origin/main` rồi chạy lại script**; 33b và 33c cùng có thể chạm `shared/huongDan/gv.ts` (khác đoạn). PR 32b vào main lúc nào thì phần còn lại ghép main lúc đó.

---

## 33a · Sáu việc nhỏ và gỡ quản lý Tutor

### a1. Bỏ dòng điểm lặp ở Hồ sơ HV (N468 ①)
`web/src/modules/students/hoSo/DiemKyNang.tsx`, `docMoc`: bỏ cả hàng `hs-doc-dau` (tuần, ô điểm, tên đợt, `soSanh`, `x.phu`).
- **Giữ:** nhận xét của điểm; Overall giữ `LoiLanDo` và `ketQuaMt(a)`; nút "Mở phiếu Test" và "Bài lớp mới nhất" (dời lên cùng hàng với nhận xét). Bài trên lớp (`phanDoc`) và S Ex giữ nguyên hàng đầu: ngày của chúng không có ở chỗ khác.
- Điểm chưa có mà không có nhận xét: hiện `m.cho ?? "Chưa có điểm"` như nay, không để khối rỗng.
- Phần bấm "MT 1 / MT 2" mở phiếu là P8, chưa làm.

### a2. GV thấy việc Trao đổi với PH ở Cần chú ý (N473, sửa N354 và N373 ⑤)
Máy chủ đã trả đủ ở `nguoiKhac`, chỉ web giấu: `CanChuY.tsx:14–15` `VIEC_PH`, `:37`; `StudentDetailPage.tsx:187, 540` `phiaTvv`. Bỏ lọc và biến thừa.
- Kiểm: GV bấm dòng đó **mở được panel** (không 403), chỉ đọc. Ghi chú riêng của TVV (N412) không có trong dữ liệu trả về cho GV, kiểm ở máy chủ chứ không chỉ ở màn.

### a3. Trang Test mở đúng tuần (N471)

| Vai | Mở Test thấy gì |
|---|---|
| GV chỉ dạy L R W | **Tuần trước**, lớp mình dạy |
| GV Speaking (`laGvSpeaking`) | **Tuần này**, mọi lớp được chấm |
| Head, GĐCN, Admin, TVV, BPXL, Head kiêm GV | như nay |
| Mọi vai | cả Fast Track lẫn lớp thường trong một khung |

1. Máy chủ quyết, web không tự tính: `GET /cham/lich-test` (`routes/index.ts:1436`) không có `periodId`, không có `classId` thì tuần mặc định theo vai. Có `classId` (link từ chuông, việc) thì như nay.
2. `canCham.ts` `lichTest`: `phamVi` không gửi thì GV Speaking là `tat-ca`, người có phân công khác vẫn `cua-toi`.
3. `LichTestTab.tsx`: `khungLichTestMacDinh` trả "cả hai" khi không có tham số; bộ chọn tuần luôn gửi mã tuần thật, kể cả khi chọn tuần này (nay gửi rỗng thì GV L R W sẽ bị đưa về tuần trước).
4. Nút "Lớp tôi dạy / Mọi lớp", chọn khung, "Còn trống" giữ nguyên. Dòng "Còn: tuần trước · tuần này · quá hạn" và cách bày mới **chờ duyệt khung**, không làm.
5. Khối Quá hạn chấm vẫn hiện ở tuần trước, không phụ thuộc tuần xem.

### a4. Gỡ quản lý Tutor (N472)
Bảng kê từng dòng: `ghi-chep/C-tutor.md` mục 1A. Gỡ: mục menu Tutor, trang `web/src/modules/tutor/*`, vai Head tutor, quyền `tutor.*`, API trang Tutor, hướng dẫn Head tutor, phép kiểm và câu tiếng Anh chỉ phục vụ chúng.
- **KHÔNG gỡ:** `/tutors/chon` (ô Người dạy trong form Kết quả PA còn gọi: `CapNhatTuan.tsx:231`, `PeoplePicker.tsx:85–111`), dòng buổi trong form Kết quả, loại PA Tutor, bảng `tutors`, các dòng buổi đã ghi, nhãn nhật ký `nhatKy.ts:130–132`.
- Thùng rác có mục tutor cũ: vẫn đọc và khôi phục được, không màn nào lỗi vì thiếu nhãn.
- **Migrate** (mẫu `server/src/migrate.ts` khối xoá quyền ~1230): xoá quyền `tutor.*` khỏi mọi vai và khỏi quyền riêng, xoá vai `head_tutor`. Trong migrate, tài khoản nào đang giữ vai này thì **dừng và báo**, không tự đổi vai của ai (bản chép hiện có 0).
- Link `/tutor…` cũ về trang đầu của vai, không trắng trang.
- Bản `node_modules` hay seed cũ không được làm trang Vai trò hiện nhóm "Chưa xếp nhóm".

### a5. Trang "Học viên & Lớp" thành "Danh sách học sinh" (N473)
Khoảng 405 dòng chữ. Gốc: `shared/domain/dieuHuong.ts:62` (`labelNgan` thành "Học sinh"), `quayLai.ts:84, 128`, `nhomQuyen.ts:16`, `metrics.ts:273`, `shared/huongDan/*`, khoá `shared/i18n/en/a.ts:41` ("Student list"), `docs/cam-nang/sinh.mjs` (sinh lại). Chỉ đổi **tên trang**: "HV", "Học viên" ở mọi chỗ khác giữ. Chú thích trong mã không cần đổi. Đường dẫn `/hoc-vien` giữ.

### a6. Nút đang chọn ở form Xử lý đọc được (lỗi thấy khi soi mockup 25/12)
Form Xử lý, chọn "Vượt bậc" hoặc "Ngoài thang": nút đang chọn chữ trắng trên nền gần trắng. `web/src/index.css:4071` (`.xl-the button[aria-pressed='true']`) đè màu chữ lên `NutChon` (`web/src/ui.tsx:516`), dùng ở `XacNhanXuLyPanel.tsx:641`. Sửa ở luật CSS đó cho chừa `NutChon` ra (không thêm `!important`), rồi soi mọi nút khác trong `.xl-the`: thang bậc, Không nâng, ô tích.

**Phép kiểm 33a (K19):** điểm và nhận xét còn đủ sau khi bỏ hàng · GV đọc được panel Trao đổi với PH, không thấy ghi chú TVV · tuần mặc định và phạm vi đúng cho từng vai ở bảng a3, link có `classId` / `periodId` giữ nguyên, chọn "tuần này" khi là GV L R W thì ở lại tuần này · số ở nhãn menu Test bằng số ở trang (OV11e) · migrate chạy hai lần không đổi thêm · 6 vai mất `tutor.view` không mất quyền nào khác (so bộ quyền trước / sau) · `/tutors/chon` vẫn trả danh sách · form Kết quả PA lưu được với người dạy là tutor.
**Tốc độ + compute 33a:** a1, a2, a5 không thêm request, không thêm câu SQL. a3: 0 câu thêm (`laGvSpeaking` đọc từ dữ liệu đã nhớ); GV Speaking mặc định mọi lớp nên đo `/cham/lich-test` trước / sau cho vai này. PTA rà `/security-review` (gỡ quyền) và thử migrate trên bản chép.

---

## 33b · Kết quả PA 4 tuần một lần, chỉ PA mới (N469)

**Luật:** PA bắt đầu **từ ngày áp dụng** ghi kết quả 4 tuần một lần, hạn thứ Năm (N325). PA đang chạy giữ kỳ 2 tuần tới hết, đổi hay không là câu đang chờ chủ SP. PA một buổi vẫn 1 tuần (N131). Vắng thì xếp bù +1 tuần như nay. Quá hạn 30 ngày thì sang kỳ kế như nay (N90).

**Gộp kỳ cuối (PTA đặt, vì không gộp thì PA một tháng bị đòi hai lần, lần cuối trễ 2–3 tuần):** hạn kỳ kế mà còn dưới nửa kỳ (14 ngày) là tới mốc của PA thì chỉ ghi **một lần** ở mốc, là Kết quả cuối, hạn **thứ Năm của tuần sau tuần chứa mốc**.

Ví dụ, PA bắt đầu trong tuần có thứ Hai là ngày 0:

| Mốc của PA (Chủ nhật) | Các hạn ghi | Số lần |
|---|---|---|
| ngày 13 (MT kế sau 2 tuần) | 17 | 1 |
| ngày 34 (1 tháng) | 38 | 1 |
| ngày 41 (1 tháng, hoặc MT kế sau 6 tuần) | 45 | 1 |
| ngày 48 (7 tuần) | 31, 52 | 2 |
| chưa có mốc | 31, 59, 87… | theo lưới |

### Từng vai

| Vai | Thấy gì |
|---|---|
| GV giữ PA mới | Một việc Kết quả PA mỗi tháng, chữ kỳ là khoảng 4 tuần ("W1–W4 JAN"). Kỳ chưa tới thì "mở từ {ngày}" như nay |
| GV giữ PA cũ | Không đổi gì |
| Head, GĐCN | Tỉ lệ đúng hạn đã qua không đổi một số nào |
| Quản trị | Hạn mặc định có thêm một bản trong lịch sử, Khôi phục được |

### Việc

1. **Bản hạn mới:** migrate một lần theo mẫu `server/src/migrate/prDot10Han.ts` (khoá riêng trong `demo_config`, hiệu lực hôm sau), chỉ đổi `ghi_kq_pa.kyTuan` 2 → 4 khi ô đang đúng số 2. DB mới: áp từ ngày khởi tạo như `themHanDot10`.
2. **Một hàm tính hạn** cạnh `hanKyGhiKetQua` (`shared/domain/week.ts`), nhận thêm **mốc** của PA:
   - kỳ của PA (theo bản hạn ngày bắt đầu) là 1 hoặc 2 tuần, hoặc PA chưa có mốc: trả đúng như nay;
   - `h` = hạn lưới đầu tiên sau `sau`; `C` = thứ Hai của tuần chứa mốc + 10 ngày;
   - `sau` ≥ `C`: trả `C` + 28n đầu tiên lớn hơn `sau` (**bắt buộc luôn trả ngày lớn hơn `sau`**, nếu không vòng lặp N90 ở `congViec.ts:48` chạy vô tận);
   - mốc − `h` < 14 ngày: trả `C`; còn lại trả `h`.
   `hanKe` dùng cùng hàm. `laLanGhiCuoi` (`sosV4.ts:65`) **không phải sửa**: `C` luôn sau mốc nên lần ghi ở `C` tự là lần cuối.
3. **Mọi nơi tính hạn truyền mốc:** `congViec.ts:48` · `cases.ts:1260, 1388, 4372, 5673–5674` · `sosAuto.ts:236, 333, 724, 839` · `hanChuyenLop.ts:71, 319, 329` · `boTro.ts:102` · `cuoiKhoa.ts:558` · `kyVong.ts:319` · `loaiYeuCau.ts:303`. Tìm lại bằng `grep` trước khi sửa, danh sách này chụp lúc `edb78cc61`.
4. **Mốc đổi thì hạn đổi theo:** nơi nào ghi `followup_due` của PA kỳ 4 tuần (`sosAuto.ts:174, 661, 675, 746` · `chonPa.ts:85, 105` · `planRevisions.ts:125` · `cases.ts:5292`) gọi chung một hàm tính lại `action_due`. Kỳ **đã tới hạn hoặc quá hạn thì giữ nguyên**, không để việc đang nợ biến mất. Hoàn tác phải trả lại cả hai cột. Xếp bù (`cases.ts:2036`) vẫn cộng 7 ngày cho cả hai.
5. **MT kế chốt điểm:** PA "đến MT kế" thì mở ghi Kết quả cuối **ngay**, không chờ hạn − 2 ngày. Hạn = muộn hơn giữa hạn đang có và ngày chốt + 2 (`paSangKetQuaCuoi`, `sosAuto.ts:~735`). Ngày mở của PA kỳ 4 tuần = sớm hơn giữa (hạn − 2) và (mốc + 1): `toiKyGhi`, `moGhiKqTu` (`paDongBo.ts:113–118`) nhận thêm mốc; máy chủ `cases.ts:4534`, web `CapNhatTuan.tsx:448–450`, `CasePanel.tsx:268, 1043, 1226, 1249`, việc ở `mywork.ts` dùng cùng một hàm.
6. **Bỏ chỗ viết cứng 14 ngày:** `week.ts:33 tuanKetQuaCuaHan`, `display.ts:389–404` (`kyGhiKetQua`, `nhanTuanGhiKetQua`), `metrics.ts:585–591 tuanGhiBu`, `phanTich/hieuQuaPa.ts:353`. Chữ kỳ = từ tuần sau hạn trước (hoặc tuần bắt đầu PA, dùng `cycle_started_on`) tới tuần trước tuần hạn. Nơi gọi: `display.ts:428`, `hocVienLop.ts:571`, `paDongBo.ts:372`, `tongQuan.ts:473`, `viecHocVien.ts:195`, `CasePanel.tsx:1570`, `PaDangChay.tsx:105`, `CapNhatTuan.tsx:445`. Đếm "ghi bù n kỳ" lặp bằng hàm ở bước 2, không nhân số ngày.
7. **Sổ nghĩa vụ** (`metrics.ts obligations`, `phanTich/soNghiaVu.ts:505–513`): mã nghĩa vụ và số đúng hạn của PA cũ **không được đổi một dòng nào**.
8. **Chữ "hai tuần":** `loaiYeuCau.ts:303`, `quyChe.ts:19–21`, `mywork.ts:435`, `HanMacDinhAdmin.tsx:27`, `huongDan/gv.ts:153–155, 405, 650, 752`, câu tiếng Anh. Nơi nói về một PA cụ thể thì lấy kỳ của PA đó.
9. HV chuyển lớp: GV cũ vẫn giữ tới kỳ cuối (N140). Kỳ dài hơn nên có thể giữ tới 4 tuần; "GV cũ ghi bàn giao ngay" là câu đang chờ, không tự làm.

**Phép kiểm (K19, K22):** cả bảng ví dụ trên, thêm PA bắt đầu Chủ nhật, mốc là ngày thi giữa tuần, mốc trước kỳ đầu · PA bắt đầu trước ngày áp giữ nguyên từng hạn (so mọi PA đang chạy trên bản chép trước / sau migrate: 0 dòng khác) · vòng N90 với kỳ cuối quá hạn 30, 60, 90 ngày không treo và luôn tiến · mốc đổi sớm, đổi muộn, thành trống, từ trống có mốc, khi kỳ chưa tới và khi đang quá hạn · Hoàn tác từng ca trên · MT kế chốt sớm hơn, đúng, muộn hơn mốc · Đạt kỳ vọng giữa kỳ · PA đổi 1 buổi ↔ nhiều buổi · HV nghỉ rồi quay lại · chuyển lớp · sổ nghĩa vụ của PA cũ bằng nhau từng dòng trước / sau · số việc ở Công việc, chuông, Tổng quan, Hồ sơ HV cùng một hạn cho một PA. Phép kiểm cũ viết theo 2 tuần: đặt ngày bắt đầu trước ngày áp, không sửa số cho qua.
**Tốc độ + compute 33b:** hàm thuần, mốc lấy từ dòng PA đã đọc, 0 câu SQL thêm ở `/my-work`, Tổng quan, chuông. Đo `/my-work` GV trước / sau. PTA rà `/code-review high` và chạy trên bản chép.

---

## 33c · Người theo dõi (N470)

**Luật:** việc của HV có GVBM, GVCN, TVV, Head, GĐCN theo dõi; việc vận hành lớp có Admin; việc về lịch có BPXL.

| Loại việc | Thêm so với nay |
|---|---|
| SOS, dòng chính | GVBM của lớp HV **đang học**, TVV của HV (sửa N258) |
| Vi phạm, bước xử lý | TVV |
| Trao đổi với PH khác, Tình hình học tập, bước tiếp sau thi, bổ sung hồ sơ, thi thật | TVV |
| Bàn giao, chuyển lớp, HV mới, đổi GV | TVV khi việc gắn HV. **Không** thêm BPXL (N57: họ không đọc phiếu bàn giao) |
| Xếp lịch MT | BPXL của chi nhánh |
| Case, PA, Kết quả PA, chấm Test, Báo cáo PH, việc giao tay | không đổi |

Chốt lộ trình là việc của lớp: không đổi. CX không đổi. Tin "Có kết quả" vẫn gửi mọi người theo dõi (N295 ⑪, N209).

### Từng vai

| Vai | Đang theo dõi có thêm | Không có |
|---|---|---|
| GVBM | Dòng SOS của HV lớp mình đang dạy | Dòng Case của GV khác, dòng SOS của lớp cũ (N256 ②), dòng SOS mà mình đang giữ một bước |
| TVV | Dòng SOS và việc của HV mình phụ trách | Việc của HV TVV khác |
| BPXL | Xếp lịch MT chi nhánh mình | Phiếu bàn giao, điểm, Case |
| Head, GĐCN, Admin, GVCN | Không đổi | |

### Việc
1. `worklist/theoDoiMacDinh.ts` bảng `LUAT`: `sos.gvbm` thành true; thêm cột `tvv` và `bpxl` để luật nằm một chỗ (nay hễ nơi gọi truyền TVV là vào). Cập nhật chú thích nhóm.
2. Nơi gọi phải truyền lớp đang học và TVV: `yThuc/sosCha.ts:237, 253` (câu `dongChaCuaLuot` lấy thêm `s.consultant_user_id` và lớp đang học, không thêm câu) · `giaoViec.ts:170, 207, 228, 3069` · `tuyenChinh.ts:140` · `heViec.ts:76`.
3. **Tab Đang theo dõi đọc đường riêng, phải sửa cùng lúc**, không thì panel ghi có mà tab không hiện: `LE_CTE` (`giaoViec.ts` ~3034) thêm vế TVV, BPXL (trần 20 vế UNION) · `yThuc/tuyen.ts:1478 sosMacDinh`: bỏ lọc `isCore`, thêm HV theo `consultant_user_id`, sửa chỗ thoát sớm `!cn.length && !lop.length` (TVV không có lớp).
4. Người đang giữ một bước của tuyến thì không có thêm dòng theo dõi tuyến đó (`tru`).
5. Người tự bỏ theo dõi (T1) vẫn được tôn trọng với vai mới thêm.
6. **Quyền đọc:** mở dòng theo dõi không được 403 và không được lộ hơn nay. Cổng `giaoViec.ts:695–720` (`docNguon`, `requireDoc`), `tuyen.ts:1214`, `sosCha.ts:191`. BPXL mở việc Xếp lịch MT chỉ thấy phần lịch. TVV, GVBM mở SOS: chỉ đọc, ghi chú riêng TVV (N412) chỉ TVV của HV thấy.
7. Bảng "Ai theo dõi" trong hướng dẫn và câu tiếng Anh theo bảng trên.

**Phép kiểm (K19):** với từng ô của bảng loại việc × vai: **panel và tab cho cùng kết quả** · GVBM lớp cũ không thấy SOS mới · HV đổi lớp, đổi TVV thì người theo dõi đổi theo ngay · GVBM giữ Case của SOS không có hai dòng cho một HV × lượt · TVV đang giữ bước Trao đổi với PH không có thêm dòng theo dõi · tự bỏ rồi không tự hiện lại · BPXL mở Bàn giao vẫn bị chặn, dữ liệu trả về không có điểm, Case · người ngoài chi nhánh không thấy · tin "Có kết quả" mỗi người một tin.
**Tốc độ + compute 33c:** 0 câu thêm ở `/my-work`; đo `/my-work` và Đang theo dõi của GV, TVV, Head trước / sau, ghi số dòng thêm mỗi người (dự tính khoảng 8). Trần ở `tocDoDuong.ts`. PTA rà `/security-review`.

---

## Phần chờ (không giao trong đợt này)

| PR | Việc | Chờ |
|---|---|---|
| P6, P7 | Test đủ chỗ làm; Công việc còn một dòng Chấm Test | khung ① |
| P8 | Phiếu MT, danh sách từng đợt, N468 ② | khung ①④ |
| P9 | Form Kết quả một ô có mẫu, bỏ dòng buổi tutor, rồi gỡ `/tutors/chon` | khung ②, chữ mẫu; sau 33a, 33b |
| P10 | PA đang chạy sang 4 tuần | câu ②; sau 33b |
| P11, P12 | GVCN chọn kỹ năng; Case trong tuyến SOS | khung ③; câu ⑦ trước; sau 33c |
| P13, P14 | Đầu Hồ sơ HV; khối Công việc ở hai hồ sơ | khung ④⑧ |
| P15 | Một loại vi phạm | khung ⑤, các câu ⑤ |
| P16 | Loại PA Tutor | câu ⑦ |
| P17 | MT 4.1 | câu ⑥, xếp cuối |

Trùng tệp và rủi ro của từng PR: `ghi-chep/R3-luat-ma.md` mục C. Luật phải giữ khi dời màn: mục A3.
