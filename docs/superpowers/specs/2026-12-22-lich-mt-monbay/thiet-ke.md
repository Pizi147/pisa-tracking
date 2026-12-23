# Sửa lịch MT Monbay theo DSHS (N348) — thiết kế

Trạng thái: **chủ SP duyệt 22/12, trừ một điểm đã sửa vào luật 0**. Lời nguyên văn: `plan.md` N348. "Mình thuận theo file DSHS hơn nhé, file đấy làm chuẩn" · "MT đã dời tay thì để yên đó nhé, còn lại những cái auto hay gì đó thì đổi" (lời sau thắng lời trước ở MT dời tay) · "Cứ điền tạm điểm LR vào cho tôi những cái thiếu nhé, làm đi" · "nhớ là có những trường hợp dời tuần bắt đầu về nên bị lỗi, thì vẫn tính là máy tự dời đấy nhé".
**Bản 5 (22/12 khuya)** thay bản 4 ở luật 0: MT sắp tới (từ tuần sau) theo hết DSHS, kể cả đã dời tay. Lời chủ SP: "không, nếu mà trong tương lai thì là theo hết file DSHS nhé". Lời này thắng "MT đã dời tay thì để yên" ở MT sắp tới. Kèm một sửa về ghép: MT dời tay nhận tuần DSHS trước MT máy xếp / đã xoá.
**Bản 4 (22/12 khuya)** thay bản 3 ở một điểm, luật 0: MT dời tay muộn hơn DSHS đúng 1 tuần thì tuần gốc về DSHS (78 MT). Lời chủ SP: "đã xóa không dựng lại / nếu là dời tay rồi thì đổi tuần gốc đúng theo luật, còn nếu chỉ cách nhau 1 tuần về sau thôi thì để tuần gốc là tuần gốc như trong DSHS".
**Bản 3 (22/12 đêm)** thay bản 2: thêm luật 14, 15; luật 0, 4, 13 viết lại. Bản 2 sai ba chỗ: ghép HV không dùng ngày sinh, đọc nhầm MT người đã xoá thành MT máy xếp / dời tay, và ghép lượt thi thật chỉ theo tên nên có thể lẫn người trùng tên.
HV ghi bằng số dòng trong DSHS (tab tháng 12/2026); tên nằm ở bảng Excel gửi riêng, không đưa vào repo.

## Để làm gì
Tuần gốc của mỗi MT trên web đang lệch với lịch đã hẹn trong DSHS, nên các chỗ xem "đúng tuần / muộn mấy tuần" sai. Sửa xong, với mỗi HV Monbay đang học FT:
mọi MT máy xếp có tuần gốc = tuần của lộ trình này trong DSHS. MT sắp tới (từ tuần sau) đều theo DSHS. MT người đã dời / xếp tay từ tuần này trở về trước giữ tuần thi; tuần gốc theo luật 0. Tuần thi thật và điểm không mất.

Kèm theo: ô điểm Listening / Reading còn trống được điền từ pisa_students (luật 15).

Không làm: lộ trình cũ; chi nhánh khác; sửa hay xoá điểm đã có; Writing / Speaking; gộp hồ sơ trùng; đổi màn hình nào.

## Hai tệp dùng thế nào
- **DSHS**: tuần gốc, số MT, tuần bắt đầu FT. Chuẩn khi hai bên khác nhau.
- **pisa_students**: tuần thi thật, và điểm L / R để biết lượt nào là MT nào. Giờ Việt Nam. Chỉ lấy lượt của lớp FT / REFIRE, bỏ bài Placement. Ngày sinh trong tệp này trống hết, nên ghép bằng tên không dấu; tên có đuôi dd/mm thì đuôi phải khớp ngày sinh; tên có từ hai HV trên toàn web trùng thì lớp cũng phải khớp.
- **Ghép HV:** tên không dấu + ngày sinh. DSHS ghi tháng/ngày/năm, vài dòng đảo ngày / tháng: nhận cả hai. Lệch ngày sinh mà cùng tên, cùng lớp, chỉ một hồ sơ thì vẫn nhận (dòng 30 web gõ sai năm sinh).

## Luật sửa (mỗi HV, lộ trình đang chạy)
**MT dời tay** = lần chọn tuần gần nhất do người làm: dời, "Xếp lại từ đầu", tự tạo MT (kể cả loạt "Khớp lịch theo DSHS T11"). **Không phải dời tay:** "Lịch MT mặc định"; máy kéo theo khi MT trước bị dời ("Dời theo MT…", "Lùi theo MT…"); máy dời vì vắng / nghỉ; máy dời lúc nhập điểm; "Theo tuần Final Test". Đọc từ `attempt_schedule_history`, KHÔNG đọc `plan_source` (cột này thành `manual` cả khi máy kéo theo).
**Có người chọn chưa đủ, tuần đang ghi phải ĐÚNG là tuần người đó chọn** (chủ SP: đổi tuần bắt đầu làm lịch lùi về thì vẫn là máy, lỗi N221). So tuần người chọn gần nhất với web đang ghi:
- tuần gốc và tuần thi đều khác tuần người chọn → máy đã dời → về DSHS;
- tuần gốc khác, tuần thi đúng tuần người chọn → chỉ sửa tuần gốc (4 MT: dòng 60, 61, 154, 189);
- tuần gốc đúng, tuần thi khác do vắng → dời tay, để yên.

| | Trường hợp | Làm |
|---|---|---|
| 0a | MT dời tay, tuần DSHS **từ tuần sau trở đi** (DSHS không ghi thì xét tuần web) | **Theo hết DSHS như MT máy xếp**: luật 1–3, 8–10. Có điểm rồi thì chỉ đổi tuần gốc; DSHS không ghi và chưa có điểm → "Đã huỷ" |
| 0b | MT dời tay, tuần DSHS là **tuần này hoặc đã qua** | **Không đổi tuần thi, không huỷ**, kể cả khi web đang hẹn tuần sau. Tuần gốc theo N204 = tuần người đã dời tới; web đang đúng sẵn nên không ghi gì. **Tuần người dời muộn hơn DSHS đúng 1 tuần → tuần gốc = tuần DSHS.** Sớm hơn, hoặc muộn từ 2 tuần: giữ |
| 0c | Ghép MT với tuần DSHS: MT dời tay chưa điểm bị thừa ra, mà có tuần DSHS sớm hơn nó 0–4 tuần đang ghép với MT đã xoá hoặc MT máy xếp chưa điểm | MT dời tay nhận tuần gần nhất đó; MT kia thành "DSHS không ghi" (dòng 29 MT1, 41 MT4) |
| 1 | Tuần gốc khác DSHS | Đổi theo DSHS, kể cả MT đã có điểm |
| 2 | MT đã có điểm | Giữ điểm, giữ tuần thi; chỉ đổi tuần gốc |
| 3 | Chưa có điểm, tuần DSHS từ tuần này trở đi | Tuần thi = tuần DSHS, kể cả MT máy dời vì vắng / kéo theo. MT đổi tuần thi sang tuần này trở đi = xếp lại từ đầu: kỹ năng chưa điểm về chờ thi, bỏ huỷ vì vắng, bỏ "đã làm bài", bỏ dấu vắng cũ. **Trừ (chủ SP 22/12 "Giữ tuần bù"):** kỹ năng HV đã báo vắng đúng tuần DSHS và đang xếp bù tuần khác thì giữ tuần bù cùng dấu vắng; các kỹ năng kia theo DSHS (dòng 12, 38: Reading MT5) |
| 4 | Chưa có điểm, tuần DSHS đã qua, **đã ghi vắng** và web đang xếp bù từ tuần này (trong 8 tuần) | Giữ tuần bù. Không có dấu vắng thì không phải bù: theo luật 5, 6 |
| 5 | Chưa có điểm, tuần DSHS đã qua, pisa_students có lượt thi trong 3 tuần sau đó | Tuần thi = tuần của lượt thi thật |
| 6 | Còn lại (đã qua, chưa thi) | Tuần thi = tuần DSHS |
| 7 | DSHS có, web thiếu | Thêm MT; thiếu ở đầu thì MT sau dồn số (chỉ đổi số, kể cả MT dời tay). Số trên Case đổi theo; kỳ vọng tăng theo số mới thì xét lại Case như luật 15 (chỉ MT thi trong 4 tuần gần đây). **Tuần đó đang có MT dời tay chưa điểm (chủ SP 22/12 khuya "đơn giản là đưa MT2 về đúng tuần gốc theo dshs và thêm như bình thường"):** đưa MT dời tay đó về tuần DSHS của chính nó như MT máy xếp (tuần gốc theo luật 1, tuần thi theo luật 3, 5, 6; **không áp luật 4 "giữ tuần bù"**, vì giữ thì hai MT trùng tuần, trái N130; MT đó **đang bù vắng** thì lấy thẳng tuần DSHS, không xét luật 5), rồi thêm MT thiếu; các MT thiếu sau nó cũng thêm. Vế này thắng luật 0b, chỉ ở MT đang chiếm tuần của một MT thiếu. Bản xem trước 22/12: 1 HV (dòng 42: MT4 đang ở W4 DEC, DSHS ghi W2 DEC; MT thiếu là W4 DEC). MT chiếm tuần **đã có điểm** (0 HV): MT thiếu đó chưa thêm, các MT thiếu sau nó cũng chờ, tất cả vào trang "Cần bạn xem" (chủ SP 23/12, nguyên văn: "đồng ý cách 1, giữ nguyên code"). Vì sao: thêm MT sau trước thì sai số MT, kéo theo sai kỳ vọng điểm |
| 8 | Web có, DSHS không ghi, chưa có điểm | "Đã huỷ" (khôi phục được), không đánh lại số; có điểm hoặc chưa xếp tuần thì giữ |
| 9 | DSHS ghi hết / không có số lần test, học KCK | Chưa có điểm → "Đã huỷ"; có điểm thì giữ |
| 10 | DSHS ghi một kỹ năng, vd "(W)" | MT đó chỉ xếp đúng kỹ năng ấy |
| 11 | Tuần bắt đầu web = đầu đoạn Normal | Đổi thành tuần FT trong cột lộ trình; nếu DSHS có MT trước tuần đó thì giữ |
| 12 | DSHS chưa ghi MT nào cho lộ trình này | Để yên, đưa danh sách |
| 13 | Còn hai hồ sơ cùng tên cùng ngày sinh, không thấy hồ sơ, HV đã nghỉ, không còn lộ trình FT | Để yên, đưa danh sách |
| 14 | MT đã bị người bấm "Xoá MT" trên web (mọi kỹ năng `required = 0`, lịch sử có lý do "Xoá MT"; trạng thái vẫn `planned`) | **Để yên, không dựng lại**, tuần DSHS gần nó nhất coi như đã dùng (không thêm MT mới thay). Đưa danh sách |
| 15 | Ô Listening / Reading trống, có lượt thi thật của đúng MT đó, **kể cả MT của tuần này** | Điền band. Lượt thi ghép với MT trùng khít tuần trước, rồi mới tới MT đã qua gần nhất. Kỹ năng đang xếp ở tuần sau mà HV đã thi tuần này (dòng 223, 226: L, R ở W5 DEC, thi 21/12) thì dời đúng kỹ năng đó về tuần này rồi mới điền, như web làm khi GV nhập điểm sớm (`doiVeTuanNayNeuChua`). MT đã có điểm Writing / Speaking mà L / R trống vẫn được điền; MT có hai tuần thi thì lấy tuần có L / R; lượt có L / R từ tuần bắt đầu trở đi không vào MT nào thì ghi ở trang "Không điền điểm" (PTA 23/12: bản 7 sót 38 ô của 18 HV vì thiếu ba ý này). Xem mục dưới |

### Luật 15: điền điểm L / R còn thiếu
Chỉ ô **trống**; điểm đã có không đổi. Điền sau khi sửa lịch, trong cùng lần chạy; ô GV đã nhập trước lúc chạy thì bỏ qua.
Không điền, đưa danh sách: kỹ năng HV không học (`required = 0`) · phần thi đã huỷ trên web · GV ghi vắng đúng tuần thi thật hoặc sau đó (vắng trước rồi thi bù thì điền) · điểm 0 · một lượt thi khớp hai MT mà MT kia đã nhận · tuần thi thật cách tuần MT (sau khi sửa) hơn 3 tuần.
- **Thi trong 4 tuần gần đây:** như GV nhập: Case, việc Phối hợp, chuông chạy theo luật sẵn có. MT chưa đủ điểm các kỹ năng thì chỉ mở Case tạm "Chờ chốt SOS", chưa có chuông.
- **Cũ hơn 4 tuần:** chỉ điền điểm, không sinh Case, việc, chuông (cùng ngưỡng 4 tuần của MT lịch sử, `luotSinhViec`). Không có vế này thì sinh 20 Case tạm cho bài từ tháng 7 đến tháng 11.
- Ghi chú ô "Điền từ pisa_students" + nhật ký, người nhập trống, để sau này lọc ra được phần điền tạm.

Luật 4 ngưỡng 8 tuần: tránh coi lịch gõ nhầm năm là lịch bù.
Đụng tuần (N130): tuần DSHS đã có MT dời tay của HV đó → MT máy xếp giữ nguyên, đưa danh sách.

## Bản 8 (lệnh 625e93da3, PTA thử lại 23/12): số mới nhất
206 HV: đổi 279 MT, thêm 48, huỷ 14, tuần bắt đầu 100 HV, điền 230 ô (132 MT, 84 HV), không điền 44 ô (23 HV), để yên 255 MT, cần xem 33 dòng. Ghi đủ 206, chạy lần hai 0 HV; quick_check, khoá ngoại sạch. Chạy `--lam` với trang DSHS khác bản duyệt: dừng, không ghi gì.
Khác bản 7: lịch như cũ, trừ tuần thi MT2 dòng 47 (W2 → W3 SEP 2026). Điền thêm 34 ô / 18 MT: dòng 24, 47 (MT2, MT3), 61, 63 (MT1, MT2), 66, 80, 81, 82, 85, 100, 119, 122, 161, 208, 213, 245. Trang "Không điền điểm" thêm 28 dòng: lượt thi từ tuần bắt đầu trở đi không vào MT nào nay được báo.
Cả lệnh: Case +32 (1709 → 1741; 27 tạm, 5 thật), 11 Case tạm có sẵn thành Case thật (dòng 40, 44, 110, 245), theo dõi +25, báo PH +5, chuông +12. So với bản 7: Case +6, theo dõi +10, báo PH +2, chuông +4. Dòng 119 (MT3) và 245 (MT1) đủ điểm thi 15–17/12 nên thành SOS thật: gọi gia đình, họp GVCN, họp CX (119 với gia đình, 245 với HV).
Dòng 89 dồn số MT2 → MT3 nên SOS nặng hơn: họp CX với HV (đã xếp lịch 14/12) bị bỏ, thay bằng họp với gia đình, đúng luật Phối hợp sẵn có.
Không còn ô L / R nào sót mà không báo. Dòng 21, 43: MT2 trống vì điểm của lượt thi MT2 đang nằm ở MT3 trên web; lệnh không chuyển điểm.
**Bỏ, không sửa tay nữa** (chủ SP 23/12 tối: "tôi muốn tự động hết, những chỗ nhập điểm lại thì không cần đâu nhé"). Trước đó: sửa tay trên web, chủ SP 23/12 "Đồng ý sửa": dòng 21, 22, 43 (sửa luôn), 66 (hỏi GV trước); số câu ở `plan.md` N348. Dòng 153 không sửa: số câu đúng, band theo bảng IDP lúc nhập. Bảng cho GV: `sua-tay-monbay-23-12.xlsx` (gửi chủ SP, không commit). Thử trên bản chép với `625e93da3`: sửa tay trước → 206 HV, điền 231 ô, không điền 35, cần xem 32, lịch không đổi; sửa tay sau → chạy lại chỉ còn điền 1 ô (dòng 82 MT1 Reading).
Dòng 29: lệnh không đổi số MT được, web cũng không có chỗ đổi; MT đầu của HV vẫn mang số MT2.
Bảng: `sua-lich-mt-monbay-8.xlsx` (gửi chủ SP, không commit). Các số bên dưới là của bản 5.

## Uông Bí (chủ SP 23/12 tối: "làm y hệt như vậy với những luật tôi đã chốt")
Áp nguyên luật 0–15. PTA thử trên bản chép web 18/12: 96 HV, đổi 104 MT, thêm 51, huỷ 28, tuần bắt đầu 0, điền 0, để yên 131, đã xoá 1, chưa ghi lịch 10, cần xem 45 dòng. Ghi đủ 96, chạy lần hai 0 HV; quick_check, khoá ngoại sạch; không mất, không đổi điểm; Case, chuông không đổi; không đụng chi nhánh khác.
**Bốn chỗ sửa lệnh** (session `sua-lich-mt`, PR mới):
1. `docDshs` nhận cột theo tiêu đề: tệp Uông Bí để tên, ngày sinh, lớp, lộ trình ở cột khác Monbay.
2. Giá ghép MT đã có điểm tính theo kỹ năng gần tuần DSHS nhất (dòng 78, 82, 130, 152).
3. HV không có lượt thi nào trong pisa_students: MT đã thi xong trước tuần DSHS hơn 2 tuần thì cộng giá 4, để thêm được MT còn thiếu (dòng 22, 28, 43, 83–85, 107, 108, 113–115, 117, 119, 120). Số MT hai bên đủ thì vẫn ghép dù sớm 3 tuần (dòng 110, 116, 118), không thêm thừa MT.
4. Bỏ lượt thi có mã chi nhánh khác ở cột School: HV Uông Bí trùng tên HV Monbay (dòng 109).
**Monbay với bốn chỗ này:** 205 HV, đổi 278, các số khác như bản 8. Chỉ dòng 62 khác: MT3 có điểm Speaking được để yên, không dời tuần gốc sang W2 DEC (đang hỏi GV điểm đó của MT nào).
**Không điền điểm:** pisa_students 22/12 không có lượt thi của lớp Uông Bí; web còn trống 171 ô Listening / Reading ở tuần đã qua (74 HV). Có tệp thì phải xem trước lại, vì ghép sẽ theo lượt thi.
**Bốn ca lệnh tự làm thêm** (chủ SP 23/12 tối: "tôi muốn tự động hết, những chỗ nhập điểm lại thì không cần đâu nhé"; cùng PR #3292):
5. `ghepHv`: không HV nào khớp mà đúng một HV cùng tên, web thiếu ngày sinh → nhận HV đó (dòng 58: tuần gốc MT1 về W3 OCT, huỷ MT DSHS không ghi).
6. MT chưa điểm, tuần gốc web muộn hơn DSHS 51–53 tuần → gõ nhầm năm, theo DSHS dù dời tay (Monbay 214 MT1: W3 APR 2027 → W3 APR 2026).
7. MT máy xếp, chưa điểm, đang ở tuần sắp tới mà DSHS không ghi (và không có ô lạ), lại bị ghép với tuần DSHS đã qua mà một MT có điểm đang đứng → huỷ, ghép lại không có nó (dòng 122: huỷ MT W3 JAN 2027, thêm MT2 W3 OCT, MT W1 NOV thành MT3).
8. Không thêm MT thiếu khi MT liền trước đã có điểm và thi ở tuần đó hoặc muộn hơn; ghi vào "Cần bạn xem" (dòng 113: hết thêm thừa MT4).
Thử trên bản chép mới: Uông Bí 97 HV, đổi 107, thêm 51, huỷ 30, để yên 132, cần xem 43; Monbay 205 HV, đổi 279, thêm 48, huỷ 14, tuần bắt đầu 100, điền 230, cần xem 31. So với bản trước chỉ 58, 113, 122 và Monbay 214 khác. Ghi đủ, lần hai 0 HV, không mất / đổi điểm, không đụng chi nhánh khác.
**Không ai phải làm tay:** các mục từ đây tới "Sau khi chạy" chỉ để tra. Dòng 152 để yên. GV không bị đòi điểm các MT cũ (`lich_su`); chỉ MT của tuần trước vào việc nhập điểm như thường.
**Từng định sửa trước khi chạy:** 152 MT1 dời L / R / W về W2 JUL 2026; 58 điền ngày sinh; 122 xoá MT3 nếu hết lịch; 113 MT2 về W4 OCT, MT3 về W2 NOV (thử: hết thêm thừa MT, hết mục cần xem). Hỏi GV trước: FT 28 Writing MT1 = MT2 ở 111, 112, 114–119, Listening cùng số câu ở 111, 112, 116, 119, Reading MT2 = MT3 ở 111, 112, 113, 116; 28 và 41 MT2 Listening trùng MT1 (DSHS không ghi MT tuần đó); 86 MT3 Speaking.
**Không chặn:** FT 23 MT2 trùng số câu với MT1 hoặc MT3 ở 73–80, 82; 13 MT1 / MT2 trùng ba kỹ năng; điểm 0 ở 47, 89, 92, 110, 132 (Monbay 119, 144).
**Hồ sơ:** 21 HV DSHS ghi tốt nghiệp / nghỉ / bảo lưu mà web vẫn học (Monbay 11, trong đó 12, 15, 16, 221 web còn lịch mới: có thể DSHS chưa cập nhật); 29, 162, 166 ngược lại; 72 chưa có hồ sơ (Monbay 216). Đang học trên web mà DSHS không có: Uông Bí 7 HV, Monbay 5.
**Sau khi chạy:** MT nằm ở tuần đã qua mà chưa có điểm, cần nhập hoặc ghi vắng: Uông Bí 34, Monbay 7 (do lệnh thêm hoặc dời từ tháng 1/2027 về theo DSHS).
Tuần bắt đầu: web Uông Bí đặt chung theo lớp, giữ nguyên; MT DSHS trước tuần đó tính là lộ trình cũ.
Bảng: `sua-lich-mt-uong-bi.xlsx`, `viec-can-lam-2-chi-nhanh-23-12.xlsx` (gửi chủ SP, không commit).

## Kết quả thử trên bản chép web 18/12 (bản 5)
246 HV ghép được hồ sơ. Đổi lịch / tuần bắt đầu ở **183 HV**: tuần gốc 263 MT, tuần thi 179 MT (gộp lại 274 MT, 146 HV), thêm 47 MT (40 HV), huỷ 14 MT (8 HV), tuần bắt đầu 100 HV (bảng tay bản 5 ghi 98).
**MT dời tay chỉ sửa tuần gốc:** 65 MT muộn hơn DSHS đúng 1 tuần (61 HV; 55 đã qua, 10 của tuần này), tuần thi giữ nguyên.
**MT dời tay sắp tới về DSHS:** 48 MT (28 HV): 43 MT đổi tuần thi, 3 MT có điểm chỉ sửa tuần gốc (48 MT1, 196 MT3, 199 MT3), 2 MT chỉ lệch tuần của một kỹ năng. Nhiều nhất là lớp FT 571 (MT2, MT3 của 13 HV, dời tay cả lớp ngày 17/12).
Hai MT dời tay / máy xếp thành "Đã huỷ" so với bản 4: 202 MT3, 41 MT1. Không trùng tuần thi, không trùng hay đảo tuần gốc trong HV nào.
**Để yên 256 MT dời tay**; 76 MT trong đó (69 HV) khác DSHS: 74 MT đã qua, 2 MT DSHS không ghi.
**MT đã xoá trên web:** 28 MT (16 HV), DSHS vẫn ghi tuần cho 17 MT: dòng 12, 26, 27, 72, 146, 147, 162, 204, 209.
**Điền điểm:** 182 ô, 107 MT, 69 HV (53 ô thi trong 4 tuần, 129 ô cũ hơn; 6 ô nằm ở MT vừa thêm). Không điền 16 ô (11 HV).
Đo bằng code đang có trên bản chép: 53 ô gần đây nhập như GV → 18 Case (16 tạm, 2 thật), 15 việc theo dõi, 3 việc báo PH, 6 chuông. 123 ô cũ nếu nhập như GV → 20 Case tạm, 0 chuông; vì vậy có vế "cũ hơn 4 tuần".
Kiểm lại: 0 MT dời tay từ tuần này trở về trước bị đổi tuần thi (65 + 4 MT chỉ sửa tuần gốc), 0 MT có điểm bị huỷ, không số MT nào trùng.
Bảng cũ → mới: `sua-lich-mt-monbay-5.xlsx` (gửi chủ SP, không commit).

Ca riêng:
- Điểm có vẻ nhập nhầm MT (không chuyển điểm): dòng 19, 47, 62, 82, 196, 199.
- MT dời tay có vẻ gõ nhầm năm: dòng 214 (web W3 APR 27, DSHS W3 APR 26). Để yên, báo chủ SP.
- Thứ tự tuần thi đảo sẵn trên web, đều là MT dời tay: dòng 29, 82, 148, 214 (dòng 39 hết đảo vì MT3, MT4 về DSHS). Để vậy; web có sẵn chip "Lệch thứ tự MT".
- MT trong DSHS sớm hơn tuần bắt đầu 1 tuần nhưng điểm khớp lượt thi của lộ trình này: tính vào lộ trình này (dòng 91).
- Giữ tuần bắt đầu vì DSHS có MT trước tuần FT: dòng 56. (Dòng 76, 79 bảng tay đọc sót "FT12 từ W2 June"; lệnh đổi thành W2 JUN 26 là đúng.)
- Đổi số MT: chỉ dòng 22, 33, 89 (thêm ở đầu). Dòng 41 huỷ MT1, MT2, MT4 giữ số 4 (luật 8, 0c).
- DSHS có thêm một MT mà tuần đó đã có MT khác: dòng 42, nay thêm được MT5 theo luật 7 (Speaking MT4 nằm lại W2 DEC, chưa có điểm).
- Hồ sơ: 243, 246 chủ SP đã bỏ một hồ sơ trùng (bản 18/12 còn hai): lệnh tự nhận hồ sơ còn lại · 262 đã vào FT 576, DSHS chưa ghi MT nào nên không có gì để sửa · 269 không có hồ sơ, chủ SP bảo bỏ qua · 216 chưa có hồ sơ ở bản 18/12, dò lại lúc chạy · 324 mới cọc · 13, 17, 53, 54, 94, 95, 96, 132 đã kết thúc.

## Cách làm (đã cân nhắc)
1. **Lệnh xem trước rồi mới ghi, chạy trên bản chép lúc cập nhật web** — chọn. Cùng kiểu `dong-chi-nhanh`: sửa cả loạt một lần, xem được trước, hỏng thì bỏ bản chép.
2. Sửa tay trên web: hơn 200 HV, dễ sót; dời trên web luôn kéo tuần gốc theo nên không giữ được tuần gốc cho MT đã thi muộn.
3. Ghi thẳng vào dữ liệu web đang chạy: không xem trước được, trái K22 / K25.

Chủ SP không phản đối cách 1 khi duyệt 22/12.

## Lệnh `npm run sua-lich-mt`
- Vào: DSHS, pisa_students, `PISA_DB` = bản chép. Có `TURSO_DATABASE_URL` thì từ chối.
- Không có `--lam`: chỉ xem, xuất Excel cũ → mới và tệp duyệt.
- `--lam <tệp duyệt>`: tính lại trên bản chép mới nhất rồi ghi, tất cả trong một giao dịch; kiểm cuối sai thì trả lại hết.
- **Web đã đổi sau khi duyệt:** HV chỉ có thêm điểm → vẫn sửa, theo luật 2. MT vừa bị người dời tay → theo luật 0. HV có thêm / huỷ MT, đổi lớp hoặc lộ trình sau bản duyệt → bỏ qua cả HV, in ra danh sách.
- Chạy lần hai: không đổi gì thêm.
- Mỗi MT có một dòng lịch sử "Sửa theo DSHS". Sửa lịch không gửi chuông, không tạo việc mới. Chỉ phần điền điểm của bài thi trong 4 tuần gần đây mới sinh Case / việc / chuông, theo luật sẵn có.
- MT đã sửa đánh dấu xếp tay để máy không tự xếp lại; máy không tự thêm lại MT vừa huỷ.
- Thêm MT ở đầu lộ trình: dồn số từ MT cuối về, vì mỗi số trong một lộ trình là duy nhất. Điểm, Case, việc gắn theo MT giữ nguyên.

## Phép kiểm phải có
- Mỗi luật 0–15 một ca dữ liệu giả; mọi ô đã có điểm: trước = sau.
- Chạy trên bản chép thật: tuần gốc = DSHS cho mọi MT máy xếp được sửa; mọi cột của MT dời tay thuộc luật 0b y nguyên trừ tuần gốc ở 65 MT và số MT ở HV bị dồn số; số Case, số việc mở, số chuông trước / sau: chỉ khác vì điểm thi trong 4 tuần gần đây.
- Chạy hai lần; chạy với bản chép có HV vừa bị dời / vừa có điểm; `TURSO_DATABASE_URL` có mặt → từ chối.
- Mở Kế hoạch Test và hồ sơ năm HV trên bản chép đã sửa.

## Chủ SP đã trả lời (22/12 khuya)
"đã xóa không dựng lại / nếu là dời tay rồi thì đổi tuần gốc đúng theo luật, còn nếu chỉ cách nhau 1 tuần về sau thôi thì để tuần gốc là tuần gốc như trong DSHS"
- MT đã xoá trên web: không dựng lại (luật 14 giữ nguyên).
- MT dời tay đã qua: luật 0b.
- "không, nếu mà trong tương lai thì là theo hết file DSHS nhé" → MT sắp tới: luật 0a. **PTA hiểu kèm (chủ SP sửa được):** "tương lai" = từ tuần sau; MT dời tay mà DSHS ghi tuần này thì giữ lịch đang hẹn, để không đổi ngày thi giữa tuần (10 HV lớp FT 571 đang hẹn W5 DEC). Mốc tính theo ngày chạy lệnh.

## Việc tiếp
Kế hoạch code `ke-hoach.md` → code + kiểm → lần cập nhật web tới: chủ SP đưa hai tệp mới nhất, xem bảng, duyệt, rồi chạy `--lam`.
