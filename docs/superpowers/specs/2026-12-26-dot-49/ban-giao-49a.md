# Bàn giao 49a: thông báo vi phạm mới, các tin còn thiếu, GVCN trả lại vi phạm

Nhánh `claude/dot-49a-thong-bao`, đã gộp main tới 53094ac (có 47a #3569, 47b, Đợt 48). Luật: `plan.md` N503, N504. Đề bài: `ke-hoach.md` mục 1 đến 4. Không migrate, không thêm nút, không đổi bố cục.

## Sự kiện, ai nhận tin
| Sự kiện | Người nhận | Trước | Sau |
|---|---|---|---|
| GV khác ghi vi phạm | GVCN lớp HV đang học; lớp chưa có GVCN thì Head | Không tin | Một tin "Vi phạm mới", bấm mở panel Vi phạm |
| Ghi nhiều HV một lượt | như trên | Không tin | Một tin "Vi phạm mới · n HV · {lớp}", mở tab Ý thức của lớp |
| HV vừa đủ 3 vi phạm / 2 tuần, lớp chưa có GVCN | Head | Không tin | Một tin "Cần xử lý" (GVCN như cũ) |
| MT có SOS sinh Case | GV bộ môn giữ Case | Không tin | Một tin cho cả lớp + MT, HV sau cộng vào tin đó |
| Lần xử lý bị thu hồi, từ chối, rút; bỏ bớt vi phạm PH đã biết | TVV giữ việc Trao đổi với PH | Bị nuốt | Một tin để biết; có Báo lại PH thì chỉ tin của việc đó |
| Máy huỷ quyết định chuyển lớp | Người ra lệnh | Bị nuốt | Một tin để biết |
| Máy rút vi phạm vì GV không phản hồi | GV đã ghi | Không tin | Một tin để biết |
| Người khác xoá vi phạm | GV đã ghi | Không tin | Một tin để biết |
| GVCN trả lại vi phạm | GV đã ghi | GVCN không trả được | Việc "Vi phạm bị trả lại" + tin, như TVV trả |
| GV gửi lại, giữ nguyên, xoá | Người đã trả (nay có GVCN) | TVV, CX, Head | Thêm GVCN; tin mở chính yêu cầu, không mở việc của TVV |

Tin chưa đọc tự gỡ khi vi phạm đã xoá, ghi nhận, xử lý, hoặc bị bỏ ra khi xử lý; Hoàn tác, khôi phục thì tin về lại. Người bấm không tự nhận tin.

Hoàn tác xoá kỹ năng (lần xoá đã làm máy chốt lượt, mở Case SOS): HV ra khỏi tin Case SOS chung của lớp, tin hết HV thì gỡ. HV khác vào tin sau không chặn Hoàn tác.

**Bỏ, có lý do:** 2f (web không còn chỗ chọn người dạy khác khi Thêm PA) · 2g (nằm ở phiếu 41b, `2026-12-26-sau-v75/41b-chon-buoc-sos.md`).

## GVCN trả lại (N504)
- GVCN đang quản HV trả lại được MỘT vi phạm do người khác ghi, khi người ghi còn làm ở chi nhánh. Tự ghi, hoặc người ghi đã nghỉ: không nút, máy chủ 403 nói rõ lý do.
- Cả lần xử lý: vẫn chỉ TVV, CX, Head. GVCN chỉ rút yêu cầu do mình gửi, Hoàn tác 60 giây như cũ, không tự trả lời thay GV.
- `coTheTraLai` không đổi, nên quyền của TVV, CX, Head và các vai khác giữ nguyên.
- MỌI vi phạm chờ của HV đều đang bị trả lại (GVCN hay TVV trả): việc Vi phạm còn đó, nhãn "Chờ GV sửa", không hạn và không quá hạn, kể cả hạn đặt tay. GV gửi lại (sửa hoặc giữ nguyên) thì GVCN có 3 ngày tính cả ngày gửi, hoặc hạn đang có nếu muộn hơn; kể cả hạn đặt tay. Vi phạm chưa trả lại vẫn theo hạn của nó. Hoàn tác thì hạn về như trước. Phân tích đếm đúng hạn theo hạn mới.
- Chữ "TVV" cố định ở panel Vi phạm bị trả lại đổi thành tên người đã trả. Hướng dẫn GVCN và GV, bản Anh sửa theo.

## [XM] cho PTA
1. **Hạn khi GV gửi lại: ĐÃ CHỐT 26/12, cộng 3 ngày** (N504), đã làm. Còn một trường hợp chưa hỏi: yêu cầu bị RÚT (TVV hoặc GVCN rút) sau khi hạn gốc đã qua thì việc của GVCN vẫn theo hạn cũ, có thể đỏ ngay.
2. **GVCN không có nút Rút trên web.** Máy chủ cho rút; trên màn chỉ có Hoàn tác 60 giây. Chưa thêm vì đề bài dặn không thêm nút.
3. **PH đã được báo rồi GVCN mới trả lại:** việc Trao đổi với PH của TVV mở lại (luật N278 ② sẵn có), TVV không có tin riêng.
4. Một lượt ghi vừa có mục vào lần đang xử lý vừa có mục chờ: vẫn gửi "Vi phạm mới" cho mục chờ.
5. Việc Vi phạm đã giao tay cho người khác: tin vẫn về GVCN.
6. GVCN tự bấm Hoàn tác: tin về lại cũng hiện ở góc màn, đẩy ra máy như tin mới.
7. Lưu trên 8 HV: đẩy ra máy một lần (chữ "8 HV"), trong chuông thì đủ số.
8. Case SOS: Case KCK không gửi tin; GVCN kiêm GV bộ môn chỉ nhận tin SOS sẵn có; sửa điểm làm mất Case thì tin cũ còn; tin đã đọc rồi về chưa đọc vì có HV mới, Hoàn tác HV đó thì tin mất hẳn, không về bản đã đọc.
9. Cẩm nang `docs/cam-nang` (cuốn GV) còn ghi "TVV trả lại vi phạm bạn ghi": chưa sửa, cần in lại PDF.

Mã có hai giới hạn ghi tại chỗ ở `yThuc/nhacNho.ts`: `shortcut:` tin nhiều HV có thể còn tới khi đọc nếu vi phạm bị bỏ ra ở lượt của HV khác; `ponytail:` có từ trước (Lead nhận tin có thể khác Lead được chia việc).

## Tốc độ (câu SQL, bộ mẫu)
| Thao tác | Trước | Sau |
|---|---|---|
| Ghi vi phạm một HV | 37 | 31 |
| Ghi vi phạm 20 HV (ba lô 8, 8, 4) | 160 | 161 |
| Mở panel Vi phạm (3 vi phạm): GVCN | 21 | 23 |
| Mở panel Vi phạm: TVV · Head | 21 · 22 | 21 · 22 |
| Lưu điểm làm MT chốt SOS (5 Case) | 197 | 200 |
| Thu hồi · Hoàn tác thu hồi | 55 · 50 | 59 · 51 |
| Sửa cả lần · Hoàn tác | 77 · 63 | 77 · 67 |
| GV giữ nguyên, gửi lại (hạn chưa qua) | 50 | 52 |

Không thêm lượt hỏi máy chủ định kỳ. Phần tăng là câu cố định, không theo số HV; bốn trần nâng ở `tocDoDuong.ts` kèm lý do: `TRAN_THU_HOI`, `TRAN_SUA_LAN`; `TRAN_QUAY_LAI.ngay` 372 → 373 (hỏi Head một lần khi lớp đích chưa có GVCN); `chuyenCaLopSangFT` 328 → 329 (đọc ngày của bản mẫu, bản chính không tốn câu này).

## Để bấm thử cuối
- GV bộ môn ghi vi phạm cho HV lớp FT: GVCN thấy tin ở chuông, bấm mở đúng panel Vi phạm của HV. Lớp chưa có GVCN: Head thấy.
- Ghi một lượt cho cả lớp: GVCN đúng một tin.
- GVCN, panel Vi phạm: vi phạm GV khác ghi có nút Trả lại; bấm, gõ lý do, thấy "đã trả lại · chờ {tên} sửa"; Hoàn tác được.
- GV đã ghi: việc "Vi phạm bị trả lại" có tên GVCN; Giữ nguyên kèm trả lời; GVCN nhận tin, bấm mở được yêu cầu.
- Vi phạm GVCN tự ghi: không có nút Trả lại.
- Head thu hồi lần xử lý khi TVV đang giữ việc Trao đổi với PH: TVV có tin để biết.
- Nhập điểm MT có nhiều HV SOS: GV bộ môn một tin, bấm mở đúng nhóm Case của lớp.

## Check
`npm run check` trên commit `ba18d7f` (đã gộp main tới 53094ac, có phần cộng 3 ngày): EXIT 0, `CHECK ĐẠT` (421 s), `TẤT CẢ 9783 KIỂM TRA ĐỀU ĐẠT`, 670 tệp trên 670, tốc độ 97 trên 97, mọi bước `kiem-*` và `tsc web` đạt.
Trước đó có ba lượt, trước phần cộng 3 ngày; lượt ba đạt. Lượt một đỏ 12 ca, đều do nhánh này: Hoàn tác xoá kỹ năng để sót HV trong tin Case SOS, hỏi Head lặp theo từng HV, thẻ hướng dẫn dài quá, một chú thích đặt sai chỗ, ba trần câu. Lượt hai còn một trần. Đã sửa; hai trần trong số đó nâng thêm 1, ghi ở mục Tốc độ.
Bước `sqld` bỏ qua vì máy cloud không có `sqld` (các ca Hrana chưa chạy). Chưa mở app bấm tay: xem mục "Để bấm thử cuối".
