# Bàn giao · đợt Final + MT0 (nhánh `claude/final-mt0-d3e61a`, nền `cdab8b36e`)

Session code do PTA Plan mở. Nguồn: `ke-hoach.md`, `thiet-ke.md` cùng thư mục. Phép kiểm: `server/src/tests/prFinalMt0.tests.ts` (nhóm FinalMt0-1 … 6).

## Tiến độ
- [x] Việc 1 · mốc + tuần MT0 + migrate `prFinalMt0`
- [x] Việc 2 · bổ trợ trong tuần sau Final (`boTroKhiLen` là chỗ chọn duy nhất; cột mới `mini_test.len_ft`)
- [x] Việc 3 · sang FT khi bổ trợ chưa ghi xong (hạn bộ bổ trợ đọc ngay trong câu lấy Case, `dongMiniTest` ở `systemClose.ts`)
- [x] Việc 4 · hạn chấm Final (`hanChamFinalLenFt`, khoá `cham_final_len_ft` ở Hạn mặc định), việc chấm MT0 còn khi lớp đã kết thúc
- [x] Việc 5 · tuần vào FT điền sẵn (`tuanVaoLopMacDinh`), xem trước Chuyển lớp, chữ hướng dẫn
- [x] Việc 6 · MT0 ở Kế hoạch Test (cột MT0, + MT0, xếp nhiều, xoá / khôi phục / Hoàn tác, hồ sơ MT0)
- [ ] Cuối đợt (rà, bấm thử, gộp main, check, PR)
- N350 + N347 (MT0 theo tuần vào FT), điểm Final về sau khi HV đã sang FT, chép kết quả đúng số buổi từng PA, tin cho GV thứ hai: xong, phép 1h, 2h–2k, 3e, 6l, 7a–7f.
- Còn lại: bấm thử cuối đợt, check đầy đủ, PR.

## Ruling (chỗ quyết khác / thêm so với kế hoạch)
- Ruling: `mt0TheoFinal` (một HV) và phần MT0 của `doiBaiTheoMoc` (cả lớp) gộp thành MỘT hàm theo lô ở `fasttrack/mt0.ts`, migrate dùng chung. Lý do: ba nơi cùng một luật. Sai thì: chỉ một chỗ phải sửa. Kèm theo: lớp dời Final giờ cũng ghi dòng lịch sử MT0 "Theo tuần Final Test" (trước không ghi).
- Ruling: lớp luật mới không kéo MT0 về tuần đã qua khi Final đổi; chốt muộn thì MT0 vào tuần này (bảng câu hỏi logic của kế hoạch). Sai thì: MT0 đứng ở tuần đang có, Head dời tay.
- Ruling: HV thi bù muộn thì "muộn nhất" của MT0 tính từ tuần Final cuối của HV, để không ra câu hỏi "sớm nhất" sau "muộn nhất". Chỉ là câu hỏi lại, không chặn.
- Ruling: migrate không dùng khoá `demo_config`, vì xếp xong MT0 không còn ở tuần Final nên chạy lại không đổi gì (có phép kiểm).
- Ruling: luật mới hay cũ xét theo tuần Final của LỚP (`classProgressMany`). BE, ELE có đúng 10 tuần nên lớp dời Final muộn hơn bằng cách dời khai giảng. Sai thì: lớp quanh mốc 04/01/2027 rơi sang luật kia.
- Ruling: mở lại MT0 cùng lớp chỉ xếp lại tuần khi chưa điểm và chưa dời tay. Sai thì: Head dời tay.
- Ruling: gợi ý Cuối khoá tự mang cả hai bộ bổ trợ (`boTroNeuLen` lên lớp kế, `boTroLenFt` lên FT); số buổi mỗi kỹ năng theo Mốc SOS › Lớp thường (gốc 1 và 2), trần 6 buổi ở `shared/domain/mt0.ts`. Sai thì: đổi cấu hình là đổi luôn bộ lên FT.
- Ruling: bộ lên FT đánh dấu bằng `mini_test.len_ft`, để đổi FT ↔ lớp kế thì huỷ rồi sinh đúng loại, và để Việc 3 nhận ra bộ cần giữ. Bộ đã có Kết quả hoặc đã sửa PA thì giữ như nay.
- Ruling [XM, đã hỏi PTA Plan]: ghi kết quả, chép kết quả cả nhóm, một dòng Công việc cho cả bộ giữ như nay; tách theo từng kỹ năng để Đợt 11 làm. Sai thì: GV ghi kỹ năng này sẽ chép sang kỹ năng kia như bộ bổ trợ hiện tại.
- Số đo: `cuoiKhoaTheoHocVien` thêm 3 câu cố định (tuần Final của lớp) khi lớp có HV dưới ngưỡng, không tăng theo số HV, 0 câu khi trang đã đọc tiến độ lớp.
- Ruling: mốc khép = thứ Năm của tuần muộn hơn giữa tuần vào FT và tuần chứa hạn Mini Test. Sang FT sớm (tuần 10, 11) thì không cắt ngang tuần bổ trợ. Sai thì: GV cũ giữ Case thêm một tuần.
- Ruling: kế hoạch ghi "Case SOS mới theo MT0", nhưng MT0 không sinh Case (dòng "Không đổi" ở Việc 6). Phép 3d đo: MT0 thấp → 0 Case; GVCN lớp FT mở Case cùng kỹ năng → Case riêng ở lộ trình FT.
- Ruling: "Chuyển ngay" chụp thêm `mini_test` để Hoàn tác trả đúng. Trần `chotCaLopNgay` 260 → 263 (đo 261), câu cố định.
- Ruling: "lớp đang giữ Lên FT + ngày chốt" = MT0 chưa huỷ của lớp + dòng lịch sử `created` / `reopened` mới nhất; một câu cho mọi lớp, nhớ theo request; bài khác Final hoặc Final trước mốc: 0 câu. Head chốt sau thứ Hai tuần sau Final thì giữ hạn thứ Tư. Sai thì: hạn chấm Final của lớp đó lệch 2 ngày.
- Ruling: `LOP_CON_VIEC_SQL` nhận MT0 có `o_cho_tu` sau 04/01/2027; lớp luật cũ có MT0 dời tay sang từ 11/01 cũng theo. Sai thì: GV thấy thêm việc chấm.
- Ruling: sổ nghĩa vụ không ghi ngay lúc chốt Lên FT, đối chiếu đêm tự sửa hạn. Sai thì: hạn trong sổ đúng muộn một đêm.
- Ruling: kế hoạch cho rằng hạn bàn giao Chủ nhật tuần 11 đã có từ Đợt 10, code thật chưa có (`hanBanGiaoLenh` ra Chủ nhật tuần Final). Để Đợt 10 (N333) làm, không viết phép kiểm 24/01. Sai thì: hạn bàn giao của HV lên FT sớm một tuần tới khi Đợt 10 vào.
- Ruling: panel Chuyển lớp nhiều HV không đổi; panel một HV chỉ đổi tuần khi tuần đang là tuần điền sẵn. Sai thì: Head tự chọn tuần.
- Ruling (thay bản cũ, PTA rà PR 3247): nhãn gợi ý ở lưới, Excel, hồ sơ, cột Kết quả xét mốc theo tuần Final của LỚP như bảng Cuối khoá, không theo tuần HV thi bù. Đọc một lần cho cả danh sách (`tuanFinalCacLop`), chỉ khi có Final (cột Kết quả: chỉ khi có môn trượt). Phép 8a.
- Ruling: khôi phục một kỹ năng của MT vào tuần đã có MT khác thì kỹ năng về Chưa xếp (N130). Trước đó: MT sau trọn một tuần thì báo lỗi thứ tự, MT sau kéo sang tuần kế thì hai MT cùng tuần. Phép 8b.
- Hạn mặc định đã lưu trước đây tự ghép khoá mới từ bản gốc (`cauHinh.ts` `ghep`).
- Ruling (Việc 6): MT0 xếp tay ở lộ trình FT chỉ cần trước MT1, không tính "muộn nhất" theo tuần vào FT. Chỉ là câu hỏi lại, không chặn. Sai thì: Head xếp MT0 muộn mà không bị hỏi.
- Ruling: MT0 máy đã huỷ mà người khôi phục thì thành MT0 của người, máy không huỷ lại khi đổi hướng. Sai thì: Head xoá tay.
- Ruling: chuyển sang lớp cùng chương trình thì MT0 xếp tay đi theo HV; MT0 máy tạo vẫn huỷ "Chuyển lớp" như cũ. Sai thì: Head dời tay.
- Ruling: hồ sơ MT0 có Xoá, dải "Đã xoá", ghi chú lịch như MT. Hoàn tác xếp MT0 trả đầu vào về trống (chụp thêm `learning_cycles`).
- Ruling: ô MT0 của HV đã chọn đường khác thì mờ "không dùng"; HV chưa chọn hướng thì là MT0 thường. Sai thì: chỉ khác độ đậm của ô.
- Ruling: phép kiểm cũ `MT0-4b/c` đổi theo N340 (lưới nay có MT0).
- Sửa sau rà: ① MT0 xếp tay của HV chưa chọn Lên FT không rút hạn chấm Final của lớp; ngày chốt = lúc chọn hướng (4d). ② Xoá MT0 của HV FT thì đầu vào về trống, khôi phục thì nối lại; MT0 đã xoá không thành đầu vào khi lên FT (6k). ③ Xếp nhiều và xếp một HV hỏi tuần sớm nhất / muộn nhất cùng một hàm `khungTuanMt0` (6l).
- Ruling: ngày chốt của MT0 xếp tay lấy `lo_trinh_tiep_theo.updated_at`. Sai thì: Head sửa ghi chú hay Kỳ vọng sau thứ Hai làm hạn chấm lùi về thứ Tư (chỉ dễ hơn cho GV).
- Số câu: tuần Final của lớp chỉ đọc khi có HV lên FT (Cuối khoá), nên trần sinh / huỷ bổ trợ giữ 96 / 87 như cũ.
- Số câu: tuần Final của lớp hỏi nhiều lần trong một lượt chuyển cả lớp, nay nhớ trong request (`tuanFinalCacLop`); mốc khép bổ trợ đọc ngay trong câu lấy Case.
- Ruling (N350): cửa sổ Chốt lộ trình tính từ thứ Hai tuần trước Final. Bỏ "Theo luồng" thì không tạo MT0, MT0 đang có vẫn dời theo tuần vào. Huỷ quyết định Giữa khoá thì MT0 theo hướng ở Lộ trình tiếp theo, không có thì huỷ; Khôi phục mở lại. Sai thì: Head dời MT0 bằng tay.
- Ruling: Head chỉ sửa Target thì MT0 không nhảy. Lớp dời Final qua tuần vào thì MT0 về tuần sau Final mới; HV lên sớm thì giữ.
- Ruling: hoàn tác giữa hai quyết định Lên FT khác bối cảnh trong cùng cửa sổ có thể để lại MT0; rất hiếm, bỏ qua. Sai thì: Head xoá MT0.
- Ruling: đề xuất ở cột MT0 và tuần điền sẵn của xếp nhiều vẫn tính theo tuần Final, không đọc tuần vào từng HV. Sai thì: ô gợi ý lệch một tuần, lúc xếp vẫn kiểm đúng.
- Ruling: xem trước Chuyển lớp tính sẵn MT0 cho mọi tuần chọn được, đổi tuần không gọi lại máy chủ.
- Ruling: điểm Final về sau khi HV đã sang FT thì bộ sinh ở lộ trình lớp cũ, chủ Case theo lớp cũ, giữ ở GV cũ tới thứ Năm như bộ sinh sớm. Không có chủ Case thì giữ ở người dạy PA.
- Ruling (N345): bộ lên FT ghi một lần cho cả nhóm, bản chép lấy số buổi còn lại và người dạy của chính PA đó; ghi giữa tuần thì không vượt số buổi vừa ghi. Sửa PA và Điều chỉnh ở bộ này chỉ đổi đúng PA đang sửa. Bộ cũ và nhóm `gk:` như trước. **Tách hẳn kết quả từng kỹ năng: Đợt 11 Việc 7.**
- Ruling: tin "Bạn dạy PA Bổ trợ miễn phí" của bộ lên FT ghi kỹ năng người đó dạy và mở thẳng Case của họ. Quyền không đổi: GV thứ hai mở được Case và hồ sơ trước và sau khi HV sang FT (phép 2i).

## Migrate trên bản chép `mig.sqlite`
- Việc 1: chạy hai lần, EXIT 0, ~2,3 giây; lần 2 không có gì để nâng cấp; dấu đếm hai lần giống nhau; dời 0 MT0.
- Sau Việc 5 (có cột `mini_test.len_ft`): chép bản mới, chạy hai lần, EXIT 0, lần 2 "Không có gì để nâng cấp", dấu đếm hai lần giống nhau, dời 0 MT0.
- Sau rà và bấm thử: lần 3 trên bản chép mới, hai lần EXIT 0, lần 2 "Không có gì để nâng cấp", dấu đếm giống nhau, ~1,5 giây, tuần MT0 giữ nguyên.

## Gộp main
- Đã gộp #3244 (Công việc mới) và #3246 (tài liệu). Xung đột duy nhất: `tests/run.ts`, giữ cả hai khối.

## Số đo (trước → sau)
- `/my-work`: GVCN 51 → 51, GVBM 43 → 43, GVCN lớp thường 51 → 51 câu; số dòng đọc không đổi.
- Sinh / huỷ bổ trợ 96 / 87 (đúng trần cũ) · chuyển cả lớp sang FT trần 318 → 328 · `chotCaLopNgay` 260 → 263 (đo 261).
- `/ke-hoach-test`: câu và dòng như trước.

## Bấm thử cuối đợt (một lượt, 10 tình huống, 11 tài khoản, 22/12)
Luồng chính 10 tình huống đều đúng luật. Đã sửa và bấm lại đúng ca:
- Xoá MT0 nằm sau MT1 rồi Hoàn tác: giữ tuần cả 4 kỹ năng (6m).
- Hồ sơ HV đã vào FT ghi "Head đã quyết: Lên FT", trước đó ghi tên lớp kế (5e).
- Bộ bổ trợ nhiều GV: việc và "PA đang chạy" đứng tên đúng người dạy từng PA (2l). Chỉ đổi tên và "Của tôi", quyền ghi không đổi; bộ bổ trợ khác giữ một người cho cả nhóm.
- Hộp Kết thúc lớp thường ghi rõ giữ HV đã chốt (4e).
- Công việc: dòng chấm MT0 của lớp thường ghi "MT0", trước đó chỉ "Mock Test".
- Xếp nhiều MT: dời MT0 ghi cả tuần cũ như mockup (6e); MT1 trở đi giữ một tuần (PR-MTb).

Chưa sửa, chờ chủ SP hoặc đợt sau: hồ sơ vẫn "Head cân nhắc" khi đã chốt mà chưa chuyển, hoặc chuyển trước khi có điểm Final (có từ trước).
Chưa thử: kết quả của HV điểm Final muộn đến hết 27/01 · TVV sau khi HV vào FT · Khôi phục ngay trên ô "Đã xoá" · lớp FOU · ca lưu lỗi.

## Sửa sau rà PTA và N355 (23/12)
- Xếp mới MT0 vào tuần đã có MT khác: chặn, kể cả "Vẫn xếp" và khi xếp nhiều HV; dời khi xếp nhiều báo chặn ngay ở xem trước (N130; FinalMt0-8c, 8d).
- Điểm 1: Cuối khoá, "Khi chuyển, web sẽ", dải Sắp chuyển hiện tuần của lượt MT0 thật (FinalMt0-9a).
- Điểm 2: Head mở lại Case bổ trợ sau ngày khép thì PA và Mini Test về như trước, hàm đêm không khép lại (FinalMt0-9b, 9c). Đã thử trên bản chép thật: mở lại → hàm đêm → ghi bù → Hoàn tác.
- Điểm 3: bổ trợ sau Final gắn vào Case Progress chưa xác nhận mang trạng thái và hạn của chính nó ở panel, hồ sơ, hành trình, Công việc (FinalMt0-9d, 9e).
- Ruling: khép Case lúc lên FT thì cất nguyên dòng Mini Test (JSON) vào `sos_case_history.old_value` của dòng `dong_mini_test`, mở lại thì chèn đúng dòng đó. Không cần cột mới; Case đã khép trước bản này thì không có dòng để chèn.
- Ruling: L50 (Case chưa đủ mô tả thì không ghi kết quả PA) bỏ qua riêng `bo_tro_mien_phi`, theo N355. PA khác vẫn bị chặn.
- Ruling: danh sách của Head (Tổng quan, HV & Lớp, SOS, hồ sơ GV) vẫn ghi "Xác nhận Case", vì đó là việc của Case và phải khớp số đếm.
