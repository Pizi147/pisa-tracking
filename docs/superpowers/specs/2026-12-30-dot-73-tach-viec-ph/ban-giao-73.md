# Bàn giao Đợt 73 · Trao đổi với PH, mỗi lần một việc riêng (N572)

Nhánh `claude/dot-72-viec-con-69554e`, nối sau Đợt 72. Không mở PR. Chưa chạy `npm run check` đầy đủ (PTA chạy khi ghép).

## Trước và sau, theo cái thấy trên màn

| Chỗ | Trước | Sau |
|---|---|---|
| Danh sách Công việc | một HV có hai lần xử lý: một dòng "2 nội dung · mới" | hai dòng, mỗi dòng bậc và hạn của mình |
| Khung việc | hai thẻ có ô tích, "tích = báo trong lần gọi này", "1/2 nội dung" | khung một việc: Mô tả, tệp, vi phạm, Kết quả, Hoàn thành của đúng việc đó |
| Hoàn thành, Hoàn tác, Bỏ, Khôi phục, Trả lại | cả nhóm hoặc phần đang tích | đúng một việc |
| Đổi người phụ trách | kéo theo mọi việc cùng loại của HV | chỉ việc đó |
| Chuông | việc thứ hai báo "Nội dung mới" | "Việc mới", mỗi việc một tin |
| Dòng "n HV" (N409) | HV có hai việc vẫn một dòng con | hai dòng con, nhãn "2 HV · 3 việc". Chỉ một HV thì không gộp |
| Đang theo dõi, Đã hoàn thành, Phân tích, hồ sơ HV | nhắc nhở cũ của một HV gộp một dòng | mỗi việc một dòng |
| Lần đã báo chung từ trước | mở ra đủ các thẻ | mỗi việc chỉ hiện việc đó, Kết quả cũ vẫn đọc được. Dữ liệu giữ nguyên |

Khung Chuyển lớp nhiều HV không đổi cách làm. "Nội dung mới" còn dùng ở một chỗ: GVCN thêm vi phạm vào lần xử lý TVV chưa báo (N303), vì đó là cùng một việc.

## PTA cần biết
1. **Lệch luật 3 của kế hoạch, có chủ ý.** Trigger (b) nay chỉ chạy khi việc đổi loại, không chạy khi mở lại. Để như cũ thì Hoàn tác một việc đã giao riêng sẽ mất người phụ trách, trái "Hoàn tác đúng một việc".
2. **Nhắc nhở cũ mở lại giữ hạn của chính nó** (`nhacNho.ts`), trước đây lấy hạn của việc đang mở. Chỗ này không có trong bảng kế hoạch.
3. **Tin "Có kết quả":** TVV báo hai việc của một HV, GVCN vẫn một tin chưa đọc ghi đủ hai việc (cách gộp tin sẵn có). Người chỉ theo dõi nhận mỗi việc một tin, trước đây báo chung thì một.
4. Khối Tuyến đang ăn nhờ viền của lớp `.nd` (thẻ nội dung). Đã chuyển viền đó sang luật riêng của Tuyến để hình không đổi.

## Migrate
`migratePrN223`: bỏ hai trigger, tạo một, giữ một; không đổi hàng nào. Thử trên bản chép: 721 hàng `viec_bao_ph` trùng từng byte, chạy lần hai không ghi gì. `schema.sql` khớp.

## Câu hỏi logic (K19)

| Câu | Trả lời | Phép kiểm |
|---|---|---|
| Hoàn tác xử lý vi phạm | rút đúng việc của lần đó; HV còn việc khác thì tin "Việc mới" của việc đã rút vẫn ẩn | D73-4, `prN280` F5 |
| Trả lại một lần khi HV còn việc khác | việc của lần đó "Chờ GVCN sửa", việc kia giữ hạn, vẫn báo được | D73-7, `prN298` N298 ② |
| Vi phạm bổ sung (N159) | sinh việc riêng như trước, một tin "Việc mới"; thêm nữa thì vào chính việc bổ sung đó | `prN298` N303, `prDot18b` 18b-7 |
| Chuyển lớp nhập Kết quả Final | không vỡ: cuộc gọi đó vốn là một hàng mang cả hai nguồn | `prN280` E5, `prLpb0` |
| E4, F1: hai người cùng bấm, bấm đôi | báo "đã xong từ trước", không ghi lần hai | `prN223` E4 |
| F4: người ngoài phạm vi theo dõi một việc | việc khác của HV: 403 | `prN287` N287-20 |
| I1: migrate chạy lại | không ghi | D73-8, `prN223`, `prN280` |

## Tốc độ
Bỏ một lượt gom, không thêm request hay câu SQL. `tocDo.run` đạt; chụp lại 4 ảnh số liệu Công việc. Đã so mã trước và sau trên bản chép, 82 tài khoản, Của tôi và Tất cả: chỉ thêm đúng các việc từng nằm trong dòng gộp. TVV trong ảnh chủ SP: 77 lên 81 việc, trong đó Trao đổi với PH 57 lên 61.

## Đã kiểm
- `prDot73` 9 ca đạt. Lượt đỏ trước khi sửa: ca 1, 2, 4, 6, 9 đỏ đúng chỗ gom; ca 3, 7, 8 lúc đó hỏng do cách dựng ca nên chưa thấy đỏ đúng lý do; ca 5 vốn đã đạt. 38 tệp phép kiểm liên quan: 828 ca đạt. `tsc` máy chủ và web, `tocDo.run` đạt.
- `sosV3` đỏ ba ca khi chạy riêng nhóm, y như Đợt 72, có sẵn ở mã gốc.
- `kiem.mjs`: 8 mục "phải sửa" ở dòng có sẵn (dấu ⚠, viền focus viết ở CSS chung), không mục nào ở phần mới.
- **Chưa mở màn sau khi sửa, không có ảnh sau:** chủ SP bảo không cần (30/12). Ảnh trước ở scratchpad.
- `kiem-chong-cat`, `kiem-tran-chu`, `kiem-t8-cong-viec` không chạy được ở worktree (thiếu gói `playwright`): check đầy đủ sẽ chạy.

## Phép kiểm cũ đã sửa theo N572
Đổi mong đợi: `prN223`, `prN279`, `prN280`, `prN287`, `prN298`, `prN219A5`, `prRa16`, `prRa20b`, `prC`, `prDot23a`, `prDot27`, `prDot36c`, `prDot39a3`, `prDot53c`, `prDot72`, `nhacNho`, `prDot37d`, `tocDo.run`, `catBaoPh0`.
Bỏ hẳn vì phần được kiểm không còn: tích sẵn nội dung (`prN298` N295 ⑨), dòng "2 nội dung" (`prDot39a3`), chặn báo chung khác loại (`prN280`, thay bằng ca gửi hai việc một lần thì 400).

## Để bấm thử cuối
- TVV mở HV có hai việc Vi phạm: hai dòng, mở từng dòng ra đúng bậc, đúng vi phạm.
- Hoàn thành một việc, bấm Hoàn tác: việc kia không đổi.
- Dòng "n HV" mở ra HV có hai dòng con.
- Đổi người phụ trách một việc: việc kia giữ người cũ.
- ⋯ › Bỏ việc rồi Hoàn tác; ⋯ › Trả lại cả lần xử lý khi HV còn việc khác.
- Khung Chuyển lớp nhiều HV: ghi Kết quả chung, Hoàn thành n HV, Hoàn tác.

## Sửa sau lượt rà của PTA (30/12)
| Ý | Kết luận | Đã sửa |
|---|---|---|
| P2 · tệp câu trả lời tình hình | đúng, thấy đỏ bằng ảnh dán qua `addFile` | TVV hỏi, GVCN trả lời: việc báo PH hiện ảnh của câu trả lời, không hiện ảnh của câu hỏi. D72-8 |
| P3-1 · thấy tên tệp mà bấm 403 | đúng | Người ngoài chỉ theo dõi: chữ giữ, không có tệp. Quyền mở tệp không đổi. D72-9 |
| P3-2 · nhiều việc của một HV sinh cùng lúc | đúng, việc sau rơi về Head | Một Lead TVV giữ hết; mỗi việc một tin, bỏ việc nào ẩn tin việc đó. Lô nhiều HV vẫn chung một tin. D73-10 |
| P3-3 · phép kiểm để lọt 0 tin | đúng | `prN279` ④d: đúng 2 tin cho 2 việc, không ai nhận hai tin cho một việc |
| P3-4 · dọn | đúng | `ghiKetQuaBaoPh` hết vòng lặp và Map; bỏ luôn tham số `gop` của `baoTheoDoiLo` vì không còn nơi dùng; ba chú thích cũ |

- Chiều GVCN gửi (`gv_tvv`) không nhận tệp ở bản ghi tình hình: máy chủ trả 404. Ca D72-5 trước đây chèn tệp bằng SQL nên thử một tình huống không có thật; nay chỉ kiểm chữ.
- `prDot55c` Đ55c-7d còn viết theo thẻ nội dung cũ, lượt Đợt 73 trước đó bỏ sót: đã sửa theo N572.
- Chạy thêm 190 tệp phép kiểm có nhắc tới Trao đổi với PH, so với mã gốc: năm ca còn viết theo luật gộp cũ, đã sửa theo N572 (`prDot25d` 1e và 3c, `prDot28b1` HT-5, `prN283` N295 ㉑, `prSvYtTvv` K10). Các ca đỏ khác (PR-T, YT4, OV12c, OV13a, CK-7…) đỏ y hệt ở mã gốc khi chạy lẻ nhóm, không phải do đợt này.
- `nhacNho` N301: ba nhắc nhở cũ là ba việc nên ba tin "Việc mới", trước là một.

## Bổ sung N573: Mô tả việc chính ở việc con giao tay (30/12)

Việc con tạo bằng "+ Việc con" có thêm một dòng "Mô tả việc chính", gập sẵn, đứng trước Mô tả việc con, dùng thanh gập của Case & phương án. Lúc gập ghi số tệp ("2 tệp"). Bấm mở: chữ và tệp của việc chính, chỉ xem. Có dòng này thì ô bên dưới tên là "Mô tả việc con".

| Việc chính | Chữ | Tệp |
|---|---|---|
| Việc giao tay | Mô tả người giao gõ | tệp ở ô Mô tả, và tệp người giao đính lúc giao (📎). Tệp người làm đính là của Kết quả, không đưa sang |
| SOS, Trao đổi với PH, họp, bàn giao, việc khung… | chữ gõ ở ô Mô tả | ảnh ở ô Mô tả |
| Xử lý vi phạm | còn mở: chữ gõ ở việc; đã xong: chữ của lần xử lý | ảnh ở ô Mô tả |
| Đã thực hiện | chữ gõ ở việc, hoặc ghi chú GVCN gõ ở lần xử lý | ảnh ở ô Mô tả |
| Tình hình học tập | câu hỏi | ảnh câu hỏi |
| Dòng nhắc (Khai bậc, Kỳ vọng…) | chữ gõ ở ô Mô tả | dòng nhắc không có tệp |

- Không chữ, không tệp: không vẽ dòng. Câu máy điền không tính. Lồng nhiều tầng: lấy việc ngay trên nó. Việc con máy sinh không đổi.
- Ai thấy: người đang giữ việc con, và người đọc được chính việc chính. Người chỉ theo dõi việc con mà không đọc được việc chính: không có dòng, không mở được tệp. Thôi giữ thì hết mở.

**PTA cần biết**
1. **Nới một luật kín cũ.** `prN283` (rà #3225) từng chặn người chỉ nhận việc con của SOS đọc Mô tả người gõ ở SOS. N573 cho người giữ đọc chữ đó ngay ở việc con của mình; tuyến, Kết quả, lịch sử, Overall của việc chính vẫn kín. Đã sửa ca theo vậy.
2. **Việc chính máy sinh (Chuyển lớp, Đổi GV…):** Mô tả nằm chung ô với câu máy và không có dấu ai sửa, nên chữ người sửa thêm ở đó cũng không hiện. Tệp vẫn hiện.
3. Danh sách: hai việc cùng loại, cùng hạn của một HV ra hai dòng con giống hệt nhau (ảnh `ds-hai-viec`), chỉ phân biệt khi mở. Đúng N572, chưa thêm gì.

| Mã (K19) | Trả lời | Phép kiểm |
|---|---|---|
| B2, U5 | Không có gì để đọc thì không vẽ dòng; Quay lại việc chính, khối Tuyến giữ nguyên | D73-11, D73-14 |
| D5 | Xử lý vi phạm đã xong: chữ của lần xử lý, câu máy tự ghi không tính | D73-12 |
| F1, F3, F4 | Gọi thẳng đường tải: đúng tệp Mô tả của việc chính đó; tệp Kết quả, việc khác, người thôi giữ, người chỉ theo dõi: không | D73-13 |

**Tốc độ:** chữ và tệp là một câu cho mọi loại (đo ở D73-12). Người xem không giữ việc con thì thêm câu kiểm quyền ở việc chính. Trần "thêm việc con dưới SOS" 51 lên 52. `tocDo.run` đạt.

**Đã kiểm:** D73-11, 12 đỏ trước, đạt sau. D73-13 viết xong mới thấy đỏ: tắt riêng cửa mở tệp thì đỏ (403), bật lại thì đạt. 43 tệp phép kiểm liên quan: 743 ca đạt, hai ca đỏ là mục 1 và trần 51, đã sửa và chạy lại đạt. `tsc` máy chủ và web đạt. `kiem.mjs`: 7 mục "phải sửa" đều ở dòng có sẵn. Mở màn 1440 một lần, gập và mở, không lỗi console.

**Để bấm thử cuối**
- Head giao việc có Mô tả và tệp, thêm việc con cho người khác: người nhận mở việc con, bấm mở dòng, bấm được tệp.
- Việc con dưới SOS giao cho người chi nhánh khác: đọc được chữ, mở được ảnh; đổi sang người khác thì hết mở.
- Bàn phím: Tab tới dòng gập, Enter mở và đóng.
