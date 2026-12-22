# Kế hoạch đợt Final + MT0 · Final xong, tuần sau mới MT0 và bổ trợ (N335)

> **Cho session code:** làm theo skill `superpowers:executing-plans`, đánh dấu ô `- [ ]`. **Làm trước Đợt 10, song song với đợt Công việc mới** (PTA xếp lại 22/12 vì hạn 04/01/2027; hai đợt không chung tệp chức năng). Nền: main `65763326b` trở lên. Không sửa `web/src/modules/congViec/`, `web/src/index.css`, `tongQuan.ts`, `giaoViec.ts`, `theoDoiViec.ts`, `tuyen.ts`: đợt Công việc mới đang giữ. Tệp chung (`shared/huongDan`, `shared/i18n/en`, `tocDoDuong.ts`, `tests/run.ts`): chỉ thêm / sửa đúng dòng của mình; ai merge sau thì gộp main rồi chạy lại check.

**Mục tiêu:** lớp BE, ELE, FOU có Final từ tuần 04/01/2027 mà HV lên FT: thi Final xong, tuần sau mới thi MT0 và học bổ trợ kỹ năng trượt; tuần kế tiếp vào FT (điền sẵn, N350). Head chọn tuần khác được, MT0 xếp theo tuần đó (N347). Một nhánh, một check, một PR.

**Model:** Opus 5.5 · high. Phương án B: Sonnet 5.5 · high. Skill: `karpathy-guidelines`, `ponytail` full, `superpowers:test-driven-development`.

**Nguồn:** `plan.md` N335, N345, N347, **N350** (sửa N20, N25, T5, T5b, PR-CT2), N273 c10, N182, N199, N163. Thiết kế đã duyệt: `thiet-ke.md` cùng thư mục. Số dòng theo `f0afb15b1`; Đợt 9 đã gộp nên có thể lệch, tìm theo tên hàm.

**Cần xong trước:** thứ Hai 04/01/2027. Lớp BE đầu tiên (Final tuần 11/01) chốt lộ trình trong tuần đó, và chốt là web tạo MT0.

## Ràng buộc
- Lớp có tuần Final trước 04/01/2027: **mọi thứ như cũ**. Pre FOU và HV không lên FT: như cũ.
- MT0 đã dời tay hoặc đã có điểm: không đụng.
- Không thêm điều kiện chặn, không thêm bước cho Head hay GV (K1, K3).
- Việc 1–5 chỉ đổi chữ và số trên màn sẵn có, không cần mockup. **Việc 6 đổi lưới Kế hoạch Test: theo mockup v55, chủ SP đã duyệt 22/12 (K10)**; gọi skill `thiet-ke` đầu tiên (K15).

## Hai câu hỏi chị Vi: đã trả lời cả hai (N345, N350)
Mỗi câu nằm ở **một** hằng số để đổi trong một dòng:

| Câu | Làm theo | Hằng ở `shared/domain/mt0.ts` |
|---|---|---|
| HV vào FT từ tuần nào (**chị Vi trả lời, chủ SP chốt 22/12, N350**) | điền sẵn Final + 2 tuần (BE, ELE: tuần 12), Head chọn tuần khác được | `TUAN_VAO_FT_SAU_FINAL = 2` |
| Trượt cả 4 kỹ năng, mức 50–59 % (**đã xác nhận**) | tối đa 6 buổi, chia 2, 2, 1, 1. Mức 60–69 %: mỗi kỹ năng 1 buổi, trượt cả 4 là 4 buổi (chủ SP chốt 22/12: trần chung 6 buổi, không trần 3 riêng) | `TRAN_BUOI_BO_TRO_LEN_FT = 6` |

## Tuần vào FT và tuần MT0 theo N350 + N347 (chủ SP 22/12 tối)
Điền sẵn tuần 12 như Việc 5 đã commit (`cc743107b`): giữ. Phần thêm ở đây là Head chọn tuần khác thì MT0 đi theo. Việc 1–4 đã commit thì sửa bằng commit mới.

| Final lớp 11/01, Head chọn vào FT | MT0 |
|---|---|
| 25/01 (điền sẵn) | 18/01 |
| 18/01, ngay tuần sau Final | 18/01, cùng tuần vào |
| 01/02 | 25/01 |
| 04/01, lên sớm | 28/12; đã qua thì tuần này |
| "Ngay hôm nay" ở tuần 11/01 | tuần này (11/01) |
| 18/01 hoặc 25/01, HV thi bù Speaking tuần 18/01 | 25/01 |

- [ ] `TUAN_VAO_FT_SAU_FINAL = 2`: giữ hằng và `tuanVaoLopMacDinh` ở Việc 5; chỉ dòng Lên FT theo luật mới điền sẵn Final + 2 tuần, hướng khác vẫn tuần sau Final.
- [ ] `tuanMt0({ tuanFinalLop, tuanFinalCuoi, tuanVao })`, `tuanVao` đưa về thứ Hai:
  - luật cũ (Final lớp trước 04/01/2027): như cũ;
  - chưa có tuần vào (chưa có quyết định; cột MT0 "đề xuất"): coi như tuần điền sẵn, tức MT0 ở tuần sau Final;
  - `tuanVao` = tuần sau Final của lớp → chính tuần đó; khác → `tuanVao` − 7;
  - `tuanVao` sau tuần Final của lớp → không sớm hơn `tuanFinalCuoi` + 7. Lên sớm thì không áp.
- [ ] Tuần vào đọc từ quyết định `cho` Lên FT của HV (`lenh_chuyen_lop.tuan_bat_dau`), một câu cho cả lô. HV đã sang FT: tuần bắt đầu lộ trình.
- [ ] **Head đổi tuần vào → MT0 dời theo**, cùng giao dịch: mọi cách sửa đều qua `raLenh` → `dongBoMt0`, nay hàm này chưa đụng MT0 đang chờ. Chỉ dời MT0 chưa điểm, `plan_source = 'auto'`, tuần thi chưa qua. Lịch sử MT0 ghi "Theo tuần vào Fast Track".
- [ ] **Lớp dời Final:** quyết định giữ tuần vào Head đã chọn (như nay), MT0 tính lại theo bảng. Quyết định vốn vào SAU Final mà Final dời tới đúng hoặc qua tuần vào: MT0 về tuần sau Final mới, không lùi ra trước Final.
- [ ] **HV lên FT sớm từ giữa khoá:** quyết định `giua-khoa` của HV FOU, BE, ELE sang FT, lớp theo luật mới, trước cửa sổ Chốt lộ trình → cũng tạo MT0. Huỷ quyết định hoặc Hoàn tác thì MT0 chưa điểm huỷ theo như `cuoi-khoa`. Trong cửa sổ mà bỏ chọn "Theo luồng chuyển tiếp lộ trình": không MT0, như nay. Xem trước Chuyển lớp hiện "MT0 làm đầu vào, tự xếp {tuần}" theo đúng tuần đang chọn.
- [ ] HV lên sớm **không** làm hạn chấm Final của cả lớp rút về T2 (Việc 4): chỉ tính HV có MT0 sau tuần Final.
- [ ] `tuanMuonNhatMt0`: có quyết định thì tuần vào + 7; chưa có thì Final + 14 như luật cũ. `kiemTuanMt0`: "sớm nhất tuần sau Final" không áp cho HV lên sớm.
- [ ] **Điểm Final về sau khi HV đã sang FT.** Ca phụ, làm sau các ô khác: chỉ xảy ra khi Head chọn vào 18/01 hoặc chuyển ngay (máy chuyển HV sáng T2 18/01, GV chấm Final tới hết ngày đó). Vẫn phải đúng, vì sai là mất bổ trợ. Bộ bổ trợ vẫn phải sinh qua `capNhatCuoiKhoaSauChuyen`, và giống hệt bộ sinh trước lúc chuyển: đủ PA, đúng số buổi, người dạy và người phụ trách là **GV cũ**, GV cũ mở và ghi được đến hết T4 27/01, GVCN lớp FT không nhận việc bổ trợ. Hiện đường này gắn Case vào lộ trình FT và lấy chủ Case theo lớp FT.
- [ ] Việc 3: mốc khép "thứ Năm của tuần muộn hơn giữa tuần vào FT và tuần chứa hạn Mini Test" đúng cho cả vào 25/01 và 18/01 (khép T5 28/01). Chỉ thêm phép kiểm cho ca 18/01.
- [ ] Mô tả PA bỏ chữ "và MT0": câu này lưu sẵn, Head đổi tuần vào là sai. Còn "Tuần này HV có 6 buổi bổ trợ."
- [ ] Phép kiểm `FinalMt0-7`: sáu dòng ở bảng trên · đổi 18/01 → 01/02 → 18/01 thì MT0 18/01 → 25/01 → 18/01 · dời tay rồi đổi tuần vào thì MT0 giữ · lớp dời Final 11/01 → 18/01 với quyết định vào 18/01 → MT0 25/01 · giữa khoá lên FT có MT0, huỷ quyết định thì MT0 huỷ · HV lên sớm, lớp không còn ai lên FT → hạn chấm Final T4 · điểm Final nhập chiều 18/01 sau khi HV đã sang FT → bộ bổ trợ của GV cũ, ghi được T4 27/01, T5 28/01 khép. Các ca 1h, 3a, 5a, 5b giữ kỳ vọng tuần 12. **Commit.**

## Việc 1 · Mốc áp dụng và tuần MT0
- [ ] `shared/domain/mt0.ts`:
  - `MOC_FINAL_ROI_MT0 = '2027-01-04'` (kiểu như `MOC_BC_THANG_LIEN_TUC`).
  - `finalRoiMt0(tuanFinalLop: string | null): boolean` = tuần Final của **lớp** ≥ mốc. Mọi chỗ trong đợt này hỏi đúng hàm này.
  - `tuanMt0(o: { tuanFinalLop: string | null; tuanFinalCuoi: string | null }): string | null`: luật mới → **theo mục N347 ở trên**; luật cũ → `tuanFinalLop`. `tuanFinalCuoi` = tuần muộn nhất trong các kỹ năng Final bắt buộc, chưa huỷ, của HV.
  - `tuanMuonNhatMt0`: theo mục N347 ở trên. Có tuần bắt đầu FT thì như cũ.
  - `kiemTuanMt0`: `tuanSomNhat` luật mới là tuần sau Final (nơi truyền: `skillSchedule.ts` ~982). Câu báo giữ nguyên.
  - Sửa chú thích đầu tệp ("ở tuần Cuối khoá").
- [ ] Ba nơi đặt tuần gọi chung `tuanMt0`, và gọi `ensurePeriods` cho tuần mới:
  - `dongBoMt0` (`server/src/fasttrack/mt0.ts:87`): tạo mới và đổi lớp. Nay lấy theo lớp; luật mới lấy theo **từng HV** vì có HV thi bù muộn. Đọc tuần Final của cả lô bằng một câu.
  - `mt0TheoFinal` (`skillSchedule.ts` ~735): nay lấy tuần ĐẦU; luật mới lấy tuần CUỐI + 1. Hàm này chạy khi Final của một HV đổi tuần, kể cả dời do vắng.
  - `doiBaiTheoMoc` (`classes/schedule.ts` ~768): câu SQL `dich()` lấy tuần đầu. Lớp dời Final qua mốc 04/01 (cả hai chiều) thì theo luật của tuần mới.
- [ ] Vắng một kỹ năng Final, thi bù tuần 11 → MT0 tự sang tuần 12, kể cả khi HV vào FT tuần 11. HV vào FT vẫn theo quyết định của Head, web không tự dời.
- [ ] Migrate `prFinalMt0`: MT0 `planned`, chưa điểm, mọi kỹ năng `plan_source = 'auto'`, lớp có Final ≥ mốc, đang ở tuần Final → dời sang tuần mới, ghi lịch sử "Theo tuần Final Test". Chạy lại lần hai không đổi gì. Bản chép hiện 0 dòng.
- [ ] Phép kiểm `FinalMt0-1`: Final 11/01 → MT0 18/01; Final 28/12 → MT0 28/12; Final kéo 11/01 và 18/01 → MT0 25/01; lớp dời Final 11/01 → 18/01 thì MT0 25/01; dời tay rồi thì giữ; bỏ Lên FT thì MT0 huỷ, chọn lại thì mở lại ở tuần đúng. **Commit.**

## Việc 2 · Bổ trợ Final trong tuần sau Final
- [ ] **Có bổ trợ:** `coBoTroFinal(ct, toFt, tuanFinalLop)`: luật mới thì BE, ELE lên FT cũng có. `goiYCuoiKhoa` đang bỏ bổ trợ của ELE (`bo = null`): thêm tham số để ELE có khi lên FT theo luật mới. Nơi gọi: `classes.ts:743`, `cuoiKhoa.ts:333`, `shared/domain/cuoiKhoa.ts:125, 151, 272`.
- [ ] **Số buổi khi lên FT, luật mới:** luôn 1 tuần. 60–69 %: 1 buổi mỗi kỹ năng. 50–59 %: 2 buổi mỗi kỹ năng, tổng không quá `TRAN_BUOI_BO_TRO_LEN_FT`. Vượt trần thì kỹ năng **điểm thấp hơn** giữ 2 buổi, còn lại 1 buổi; bằng điểm thì theo thứ tự môn của lớp. Hàm thuần `buoiBoTroLenFt(mon: { ma; tyLe }[], dai)` trả số buổi từng môn, đặt cạnh `boTro`.
- [ ] **PA ghi số buổi của chính môn đó**, không ghi tổng của cả nhóm (N332: mỗi kỹ năng một kế hoạch riêng). **Ghi kết quả vẫn một lần cho cả nhóm ở đợt này, Đợt 11 Việc 7 mới tách (PTA 22/12);** bản chép sang kỹ năng khác phải giữ số buổi và người dạy của chính PA đó (`chepKetQuaNhom`), có phép kiểm. Mô tả: "Bổ trợ miễn phí · 2 buổi · trong tuần W3 JAN. Tuần này HV có 6 buổi bổ trợ." Chỉ câu này cho GV biết HV đang kín lịch, không thêm ô nào.
- [ ] **Sinh sớm cho cả hướng FT:** `dongBoCheTaiFinal` đang loại lớp đích là FT (`!l.is_fast_track`) → luật mới cho qua, `toFt: true`. Case ở lộ trình lớp thường, chủ Case theo lớp cũ. FOU lên FT cũng đi đường này, không còn chờ tới lúc thi hành.
- [ ] **Ngày bắt đầu** (`taoBoTroFinal`): luật mới lên FT = thứ Hai tuần sau Final của HV, đã qua thì hôm nay. Không lấy tuần khai giảng lớp FT hay `tuanBatDau` (Head chọn vào muộn thì hai số này đẩy bổ trợ đi theo). Mini Test Chủ nhật tuần đó, hạn + 2 ngày như nay.
- [ ] **Tin báo:** GV cũ dạy môn nhận "Bạn dạy PA Bổ trợ miễn phí" như nay. GVCN lớp FT không nhận "Mang theo PA": bổ trợ là việc của GV cũ, kể cả khi HV đã sang FT tuần đó.
- [ ] Đổi quyết định trước khi thi hành (FT ↔ học lại, ↔ lớp kế): `huyBoTroFinal` như nay, rồi sinh lại đúng loại. Từ FT sang ELE thì về 2 tuần theo luật cũ.
- [ ] Final dưới 50 % mà Head cho lên FT: không bổ trợ, vẫn có việc báo PH.
- [ ] Phép kiểm `FinalMt0-2`: BE 65 % trượt 4 môn → 4 PA, mỗi PA 1 buổi, bắt đầu 18/01, Mini Test 24/01, hạn 26/01; ELE 55 % trượt 4 → 2, 2, 1, 1 đúng môn thấp điểm; trượt 3 → 2, 2, 2; FOU → FT sinh ngay khi đủ điểm; BE → ELE như cũ; lớp Final 28/12 như cũ; điểm về muộn ngày 20/01 → bắt đầu 20/01; gọi hai lần không sinh trùng. **Commit.**

## Việc 3 · HV sang FT khi bổ trợ chưa ghi xong
**Luật:** GV cũ còn ghi được kết quả và Mini Test đến hết **thứ Tư của tuần sau tuần bổ trợ** (Final 11/01 → T4 27/01), hoặc thứ Tư tuần đầu FT nếu HV vào muộn hơn. Sau đó máy khép phần chưa làm, mở lại được.

- [ ] `closeCasesOnProgrammeSwitch(…, 'ft', on)`: Case có PA thuộc bộ `mt:{bài Final}` còn chạy và theo luật mới → giữ bằng `henChuyenCase` với `moc` = thứ Năm ngay sau ngày đó, `khep: 'moved_to_ft'`. Đường giữ rồi tự khép đã có sẵn (`banGiaoCaseCho`, `khepFt`). Case khác khép ngay như N273 c10.
- [ ] `dongMiniTestSangFt`: luật mới không xoá Mini Test lúc sang FT. Khi `banGiaoCaseCho` khép Case thì **trong cùng giao dịch** đóng Mini Test chưa ghi, dùng lại câu lịch sử sẵn có.
- [ ] `sauChuyenCuoiKhoa`: bộ đã sinh sớm thì `taoBoTroFinal` không sinh lần hai (đang chặn bằng `daCoMt`); thêm phép kiểm cho đường lên FT.
- [ ] GV cũ sau khi HV đã sang FT: Công việc, panel PA, ô Mini Test vẫn mở và lưu được đến hết T4. Kiểm bằng tài khoản GV cũ, không chỉ bằng Head.
- [ ] Bổ trợ Final chạy song song với Case SOS mới theo MT0: hai Case khác lộ trình, không gộp, không chép PA qua lại.
- [ ] Phép kiểm `FinalMt0-3`: HV vào FT T2 18/01 hoặc 25/01 → T4 27/01 còn ghi được, T5 28/01 máy khép; ghi đủ trước đó thì Case Hoàn thành; Hoàn tác chuyển lớp thì Case và Mini Test như trước; Case thường không thuộc bộ Final khép ngay. **Commit.**

## Việc 4 · Hạn chấm Final và việc chấm MT0
- [ ] Khoá mới `cham_final_len_ft: { tuanLech: 1, thu: 2 }` ở `HAN_MAC_DINH_GOC`, tên "Chấm Final lớp có HV lên FT", hiện ở Quản trị › Hạn mặc định.
- [ ] Áp khi: bài Final, luật mới, và **lớp** có ít nhất một HV đang giữ quyết định Lên FT. Một hạn cho cả lớp để GV không phải nhớ hai hạn. Hạn đặt tay cho bài hoặc cho môn vẫn thắng.
- [ ] Nơi tính: `canCham.ts:815, 857`, `regular.ts:321`, `week.ts:302`. Truyền cờ `lenFt` vào `skillScoreDeadline`; cờ của mọi lớp đọc bằng **một** câu, không theo từng bài. MT0 vẫn T4 tuần sau tuần thi (`hanChamMt0`).
- [ ] Head chốt Lên FT sau khi thi Final: hạn rút từ T4 về T2. Nếu T2 đã qua thì giữ T4, không để việc thành Muộn ngay khi Head bấm.
- [ ] **Lớp kết thúc trong tuần MT0:** `LOP_CON_VIEC_SQL` (`tamDung.ts:91`) đang so `o_cho_tu < ngày kết thúc`, nên lớp kết thúc đúng thứ Hai hoặc trước tuần MT0 thì việc chấm MT0 biến mất. Thêm `a.kind = 'mt0'` vào điều kiện còn việc. Kiểm bốn nơi dùng: `attempts.ts:843, 3033`, `scoreDebt.ts:238`, `soNghiaVu.ts:71`. MT0 đã huỷ không quay lại.
- [ ] Phép kiểm `FinalMt0-4`: Final 11/01 lớp có một HV lên FT → hạn T2 18/01; lớp không có ai → T4 20/01; chốt Lên FT ngày 19/01 → vẫn 20/01; kết thúc lớp ngày 15/01 và 18/01 → việc chấm MT0 còn ở GV. **Commit.**

## Việc 5 · Tuần vào FT và chữ trên màn
- [ ] `CuoiKhoaLop.tsx:193`: tuần điền sẵn của **dòng Lên FT** = Final + `TUAN_VAO_FT_SAU_FINAL` tuần theo luật mới; hướng khác vẫn tuần sau Final. Head sửa được như nay. Lớp không có tuần đó trong danh sách thì lấy tuần gần nhất sau đó. (Đã làm ở `cc743107b`.)
- [ ] Panel Chuyển lớp một HV tuần 9–10: chọn "Theo luồng chuyển tiếp lộ trình" thì điền sẵn cùng cách; đổi tuần thì dòng xem trước đổi tuần MT0 theo.
- [ ] Hạn bàn giao, báo PH, Nhận thông tin: Đợt 10 Việc 5 tính theo tuần vào lớp, để điền sẵn thì ra Chủ nhật tuần 11. Phép kiểm đã có ở Việc 5: giữ.
- [ ] `tacDongChot` (dòng tóm tắt chân trang Cuối khoá) và bản xem trước: đếm cả PA bổ trợ của BE, ELE lên FT.
- [ ] Chữ: `luatLoTrinh.ts:639` (`tuXep` = tuần MT0 mới), `ChuyenLopPanel.tsx:384` "Lên FT có MT0" (bỏ chữ chỉ tuần, dùng cho cả lớp luật cũ), `shared/huongDan` (điền sẵn tuần thứ hai sau Final; Head chọn tuần khác thì MT0 ở tuần trước đó, vào ngay tuần sau Final thì MT0 cùng tuần), `shared/i18n/en` (`hdV2c.ts:119`, `r1En.ts:387`). Lớp luật cũ vẫn hiện chữ cũ.
- [ ] HV vào FT sớm: cho phép. MT0 ở tuần trước tuần vào, đã qua thì tuần này; GV cũ chấm, đứng trước MT1.
- [ ] Phép kiểm `FinalMt0-5`: lớp BE Final 11/01 điền sẵn 25/01 cho dòng FT và 18/01 cho dòng ELE; Final 28/12 điền sẵn 04/01 cho cả hai; bàn giao của HV lên FT hạn 24/01; xem trước Chuyển lớp hiện đúng tuần MT0 theo tuần chọn (18/01, 25/01, 01/02). **Commit.**

## Việc 6 · MT0 là một MT bình thường ở Kế hoạch Test (N340)
**Mockup `thiet-ke/v55/ke-hoach-test-mt0.html` CHỦ SP ĐÃ DUYỆT 22/12** (năm khung; hình ảnh theo sát, thao tác theo bảng dưới).

| Chỗ | Hôm nay | Sau |
|---|---|---|
| Lưới lớp FT | ô nhỏ chồng trên ô MT1, bấm thì sang hồ sơ Mock | cột MT0 trước MT1, rộng 186 như cột MT; chỉ có khi lớp có ít nhất một HV có MT0 (tính cả MT0 đã xoá) |
| Lưới lớp BE, ELE, FOU | ô nhỏ dưới ô Final | cột MT0 sau Final, rộng 220, luôn có; dòng phụ "đề xuất {tuần}" = `tuanMt0` của lớp |
| Bấm ô MT0 | đổi trang | mở `HopKyNang` tại chỗ: dời cả lượt, dời / vắng / xoá từng môn, lịch sử, ghi chú; tên lượt vẫn dẫn sang hồ sơ |
| Ô trống | không có gì | nút lặng "+ MT0" (viền đứt, chữ mờ; không phải nút "Xếp MTn" đậm) |
| "+ MT" cuối hàng FT | MT kế tiếp · S Ex | thêm "MT0 · đầu vào" khi lớp chưa có cột MT0 và HV chưa có MT0 |
| "Xếp nhiều MT", khối Đợt | MT mới · MT1… | thêm MT0 sau "MT mới"; "MT mới" không bao giờ tự chọn MT0 |

- [ ] Web `web/src/modules/test/keHoach/`: `LuoiKeHoach.tsx` lấy cột từ `data.cot`, bỏ hai chỗ vẽ `OMt` MT0 (dưới `ci === 0` và sau `final`), dùng lại `ODotGon`, `ODaXoa`. MT0 có điểm: Overall, **không ✓ ✗** (không có kỳ vọng). Hàng S Ex vẫn thẳng cột MT1: ô dưới MT0 để trống, không đánh số S Ex theo chỉ số cột. `chiMt0` (GV Speaking): vẫn chỉ thấy MT0. Trang lượt của MT0 dùng kind `mt0`. Cột MT0 không tính vào "đợt đang tới" lúc tự cuộn khi HV đã có MT1.
- [ ] Máy chủ `server/src/keHoach/keHoachTest.ts`: `HangFT.mt0`, `HangThuong.mt0` thành một đợt như mọi đợt (kỹ năng, tuần, Overall, ghi chú, đã xoá, đã huỷ). Không thêm câu SQL theo từng HV. `POST /ke-hoach-test/hang-loat` nhận đợt 0: đã có điểm → "MT0 đã có điểm" (không xếp được); đã có lịch → dời; chưa có → tạo.
- [ ] Tạo tay: `createAttempt` (`server/src/fasttrack/attempts.ts`) đang ghi cứng `'mock'` và `kiemSoMtMoi` chặn số nhỏ hơn 1 → số 0 thành `kind = 'mt0'`. Một lộ trình một MT0 (UNIQUE `cycle_id, attempt_no`): đã có dòng huỷ thì hồi sinh bằng `hoiSinhLuot`, không tạo dòng hai. Lượt và `attempt_skills` đều `plan_source = 'manual'`.
- [ ] Máy không đụng MT0 xếp tay: `dongBoMt0` nhánh huỷ (bỏ hướng Lên FT) và `noiMt0VaoFt` nhánh Không lên FT (`server/src/fasttrack/mt0.ts`) bỏ qua dòng `manual`; `mt0TheoFinal` đã bỏ qua sẵn. HV sau đó chọn Lên FT mà đã có MT0 xếp tay: dùng luôn MT0 đó, không tạo thêm. Kết thúc lộ trình vẫn huỷ lượt chưa thi như mọi MT (N182).
- [ ] MT0 xếp tay là đầu vào (N264): HV đang FT chưa có đầu vào (`baseline_attempt_id`, `baseline_score` trống) thì điểm MT0 thành đầu vào, cùng cách `noiMt0VaoFt`. Đã có đầu vào thì **không ghi đè**.
- [ ] Tuần điền sẵn khi bấm "+ MT0": lớp thường = `tuanMt0`; FT chưa thi MT1 = tuần trước MT1, đã qua thì tuần này; còn lại = tuần này. Sai thứ tự với MT1 chỉ hỏi "Vẫn xếp vào tuần này" (`kiemTuanMt0Cho`), không chặn.
- [ ] Quyền: ai xếp được MT thì xếp được MT0 (`requireSuaLichTest`), không thêm quyền mới. GV chỉ xem: ô là liên kết như mọi MT, ô trống là "—".
- [ ] **Không đổi:** chip SOS của MT0 chỉ để nhìn, như nay; MT0 không sinh Case hay việc Phối hợp; không tính vào "Chưa đủ lịch MT", số MT, "Lệch thứ tự MT". Người chấm MT0 như nay. Pre FOU, KET, PET: không có cột MT0.
- [ ] Phép kiểm `FinalMt0-6`: xếp tay cho HV ELE chưa chọn Lên FT → có MT0, hướng của HV không đổi; chốt lên lớp thường rồi đổi hướng → MT0 còn nguyên · HV FT vào thẳng → tạo, có điểm thì thành đầu vào; HV đã có đầu vào → đầu vào giữ nguyên · xoá rồi xếp lại → vẫn một dòng · hai người cùng bấm → một MT0 · xếp nhiều với đợt 0: ba kết quả tạo, dời, đã có điểm · điểm MT0 dưới kỳ vọng → 0 Case, 0 việc Phối hợp · người không có quyền → 403. **Commit.**

## Việc 7 · Ba điểm sau bấm thử (N355, chủ SP 23/12)

1. **Tuần MT0 hiện sau khi chốt.** Hộp MT0 của HV Lên FT ở Cuối khoá (`CuoiKhoaLop.tsx`, `oMt0` đang ra "—"), "Khi chuyển, web sẽ" ở panel Chuyển lớp (`ChuyenLopPanel.tsx`), dải "Sắp chuyển" ở hồ sơ HV (`DaiChuyenLop.tsx`) ghi tuần MT0 dạng `W2 JAN`. Lấy tuần của lượt MT0 thật, không tính lại; chưa có lượt thì giữ như nay. Một câu đọc cho cả danh sách, không đọc theo từng HV.
2. **Case bổ trợ Final mở lại sau ngày khép** (`systemClose.ts`, `mocKhepBoFinal`). GV giữ Case và Head ghi bù Mini Test được; việc hiện lại ở Công việc của GV giữ Case. Hàm đêm không khép lại Case vừa mở; Case hiện tới khi ghi xong hoặc Head đóng. Hoàn tác, lịch sử như cũ.
3. **Bổ trợ sau Final gắn vào Case Progress cũ chưa xác nhận.** PA đang chạy hiện trạng thái của chính nó ("Ghi kết quả" khi tới kỳ), không ghi "Chờ xác nhận Case" và không mang hạn cũ ở mọi chỗ hiện PA đó: panel (`CasePanel.tsx`), hành trình (`hanhTrinh.ts`), Công việc. Chỉ áp cho bổ trợ sau Final. GV vẫn mở Case xác nhận được như cũ.

Phép kiểm: mỗi điểm ít nhất một ca đúng và một ca giữ như cũ (Case Progress chưa xác nhận mà không có bổ trợ Final thì vẫn ghi "Chờ xác nhận Case" và vẫn có hạn). Điểm 2 thử trên bản chép (K22): mở lại → chạy hàm đêm → vẫn mở → ghi bù → Hoàn tác.

## Tốc độ + compute (K18)
- Kế hoạch Test: 0 request mới, 0 câu SQL theo từng HV; ghi số câu và thời gian trước, sau của `/ke-hoach-test` với lớp đông nhất trên bản chép.
- `/my-work` và Cần chấm: thêm tối đa 1 câu cho cả danh sách (lớp nào có HV lên FT). Đọc cùng câu lấy lớp nếu gộp được.
- Tạo MT0 cả lớp: thêm 1 câu đọc tuần Final của từng HV.
- Trang Cuối khoá: 0 request mới.
- Ghi số câu và thời gian trước, sau của `/my-work`, Cần chấm, Cuối khoá.

## Câu hỏi logic (K19)

| Tình huống | Phải ra | Phép kiểm |
|---|---|---|
| Lớp BE Final 11/01, HV lên FT, Head để tuần điền sẵn | Final 11/01, MT0 18/01, vào FT 25/01 | 1, 5 |
| Head chọn vào FT ngay tuần sau Final | MT0 và vào FT cùng 18/01 | 7 |
| Head đổi tuần vào FT sang 01/02 | MT0 sang 25/01, bổ trợ vẫn tuần 18/01 | 7 |
| HV lên FT sớm, trước Final | MT0 tuần trước tuần vào; không bổ trợ Final; hạn chấm Final của lớp không đổi | 7 |
| GV nhập điểm Final chiều T2, HV đã sang FT sáng đó | bổ trợ vẫn sinh, việc của GV cũ | 7 + bấm thử |
| Lớp BE Final 28/12, HV lên FT | y như hôm nay | 1, 2, 5 |
| Vắng Speaking Final, bù tuần 18/01 | MT0 sang 25/01 | 1 |
| Trượt 4 kỹ năng, 55 % | 6 buổi, môn thấp điểm được 2 | 2 |
| GV chưa ghi Mini Test, HV đã sang FT | ghi được đến hết T4 | 3 + bấm thử |
| Head đổi Lên FT thành học lại | MT0 huỷ, bổ trợ chưa đụng huỷ | 1, 2 |
| Head kết thúc lớp ở tuần 11 | việc chấm MT0 còn | 4 |
| Chốt lộ trình muộn, sau khi thi Final | MT0 vẫn vào tuần sau Final; tuần đó đã qua thì tuần này | 1 |
| Lớp hết khoá ở tuần 11 nhưng HV chưa sang FT | HV vẫn trong lớp cũ, việc của GV cũ còn đủ | 3, 4 |
| Xếp tay MT0 cho HV chưa chọn Lên FT, sau đó HV lên lớp thường | MT0 còn, không ai huỷ hộ | 6 |
| HV FT đã thi MT1, xếp MT0 | hỏi lại, vẫn xếp được; không đổi MT1 | 6 + bấm thử |
| HV có MT0 xếp tay rồi mới chọn Lên FT | dùng MT0 đó, không có cái thứ hai | 6 |
| "Chuyển ngay hôm nay" ở tuần 10 | MT0 tuần này, bổ trợ tuần 11 vẫn do GV cũ dạy | 2, 7 |

**Phép kiểm cũ phải sửa theo luật mới:** `prMt0`, `prLc`, `prCuoiKhoa`, `prLtGon`, `prMt0Em`, `prCt2`. Ngày thử trước 04/01/2027 thì giữ kỳ vọng cũ, thêm bản sau mốc. Mỗi chỗ sửa ghi một dòng lý do trong mô tả PR. Chạy lại: `prLt2b`, `prKv`, `prKyVongMt0`, `prOv3b`, `prN71`, `prQtv2Han`.

## Bấm thử cuối đợt (K13)
Một lượt, tối đa 30 phút, trước check, trên bản chép, đẩy ngày. Vai: Head, GV cũ, GVCN lớp FT, TVV.
1. Head mở Cuối khoá lớp BE Final 11/01 ở tuần 04/01: chốt bốn HV Lên FT (để 25/01; đổi 18/01; đổi 01/02; vào 11/01), một HV lên ELE; tuần điền sẵn 25/01 cho dòng FT, 18/01 cho dòng ELE; tóm tắt chân đúng số.
2. Kế hoạch Test: MT0 của bốn HV ở 18/01, 18/01, 25/01, 04/01. Đổi tuần vào của một HV: MT0 dời theo.
3. GV nhập đủ điểm Final 55 %, trượt 4 kỹ năng: Công việc một dòng cho cả nhóm, mở ra bốn PA riêng, mỗi PA đúng nội dung, số buổi (2, 2, 1, 1) và người dạy của kỹ năng đó. Lớp có hai GV: GV thứ hai nhận tin và mở được PA của mình.
4. Head đổi HV đó sang học lại rồi đổi về Lên FT: không trùng PA, không trùng MT0.
5. Một HV vắng Speaking Final, bù tuần sau: MT0 dời theo.
6. Head kết thúc lớp ngày 18/01: GV vẫn thấy việc chấm MT0.
7. HV sang FT 25/01: GV cũ ghi Mini Test ngày 26/01 được; ngày 28/01 việc đã khép, Case mở lại được. HV Head cho vào 18/01, GV cũ nhập điểm Final chiều 18/01: bổ trợ vẫn sinh ra ở Công việc của GV cũ.
8. GVCN lớp FT: thấy MT0 làm đầu vào, không thấy bổ trợ lớp thường còn nợ.
9. Head ở Kế hoạch Test: bấm "+ MT0" cho một HV FT và một HV ELE, dời Speaking, báo vắng, xoá, khôi phục; xếp MT0 cho 3 HV bằng "Xếp nhiều MT"; GV chỉ xem không thấy nút.
10. Lớp có Final 28/12: đi lại bước 1 đến 3, mọi thứ như trước.

Ảnh: Cuối khoá, Kế hoạch Test, panel PA bổ trợ, panel Chuyển lớp một HV; 1440.

## Xong khi
- [ ] `/ponytail-review`; `/code-review high` cho cả đợt (đổi lịch, migrate, đóng Case).
- [ ] Gộp origin/main, `npm run check` đầy đủ: EXIT 0 và qua mọi bước kiem-*.
- [ ] Mở PR, gửi ảnh cho PTA. Không commit ảnh, không merge, không deploy.

## Không làm
- Không đổi hạn chốt lộ trình (T5 tuần trước Final), Báo cáo PH, Kỳ vọng, 10 buổi Tutor theo MT0.
- Không thêm lịch buổi bổ trợ theo ngày giờ, không chặn khi HV kín lịch.
- Không đổi luật bổ trợ của HV lên lớp thường kế tiếp.
