# Bàn giao 53b · năm lỗi treo (việc 3 đến 7)

Nhánh `claude/dot-53b-loi-treo`, từ main `e657056`. Loại việc: lỗi và dọn mã. Không đổi luật, không đổi bố cục, không migrate. Phép kiểm: `server/src/tests/prDot53b.tests.ts`. Việc 8, 9 ở phiên khác.

| Việc | Đã sửa | Phép kiểm |
|---|---|---|
| 3. Admin gõ KCK lúc chuyển HV lên FT | `raLenh` hỏi `duocDoiKck` với dòng người dùng gửi KCK mà HV và quyết định đang chờ đều chưa có. Không được thì dòng đó báo "Head hoặc TVV đặt KCK", các dòng khác vẫn chuyển | D53b-3 (3) |
| 4. Hoàn tác Xếp hàng loạt có Thi lại | Chụp kèm Case, PA, việc SOS của từng HV thi lại. Hoàn tác trả đủ; Case đã có người làm từ lúc lưu thì giữ. Lần lưu và lần Hoàn tác gộp lượt mạng | D53b-4 (4) |
| 5. Nút Xoá kỹ năng ở MT lớp cũ | Cờ `canSkipSkill` hỏi cả lớp và HV như lúc xoá. HV đã sang chi nhánh khác thì nút tắt | D53b-5, qua HTTP |
| 6. Hướng dẫn Admin | "xoá / khôi phục MT và từng kỹ năng của MT", có bản Anh | D53b-6 |
| 7. Mã Phối hợp SOS không ai gọi | Xoá thân `PhoiHopSosSection.tsx`, `ui/TheKetQuaSos.tsx` (chỉ component này dùng), `POST /attempts/:id/phoi-hop-sos`, 15 câu Anh mồ côi. Kiểu chuyển sang `yThuc/kieuPhoiHop.ts` | D53b-7, `sosV3` (đường cũ 404) |

Mỗi việc có phép đỏ trên mã cũ rồi mới sửa.

**Thao tác web trước và sau (K11):** không bỏ thao tác nào. Component bị xoá không màn nào mở. Phối hợp SOS ở hồ sơ HV, hồ sơ lớp và panel việc vẫn chạy bằng `BangPhoiHop.tsx`.

## Tốc độ + compute

| Đường | Trước | Sau |
|---|---|---|
| Chuyển lớp, 3 HV, Admin gửi KCK | 73 câu | 74 câu (một câu cho cả lô) |
| Chuyển lớp, 3 HV, Head, hoặc không gửi KCK | 73 câu | 73 câu |
| Xếp hàng loạt không có Thi lại, 1 / 2 HV | 107 / 167 câu | 107 / 167 câu |
| Xếp hàng loạt có Thi lại, 1 / 2 HV | 149 / 247 câu | 197 / 342 câu |
| Xếp 3 HV Thi lại, đo trên `sqld` | 442 lượt mạng, 4.936 dòng đọc | **170 lượt mạng**, 16.371 dòng đọc |
| Hoàn tác lô đó | 39 lượt, 2.318 dòng (không trả Case) | 61 lượt, 5.663 dòng (trả đủ) |

Việc 5, 6, 7 không thêm request, không thêm câu SQL.

## Khác kế hoạch
- **Việc 5:** kế hoạch viết "Admin và Head chi nhánh cũ". Người chỉ có vai ở chi nhánh cũ vốn không mở được MT đó (403). Chỉ người kiêm GV lớp mới, hoặc đang giữ việc MT của HV, mới gặp nút sáng sai. Phép kiểm dựng đúng hai người này.
- **Việc 7:** `PhoiHopSosSection.tsx` còn một dòng chuyển kiểu, vì ba tệp `congViec/` nhập kiểu từ đó mà phiên này không được sửa thư mục ấy.

## [XM]
1. Việc 3: Admin duyệt thẻ Đề xuất chuyển lớp mà gõ KCK cũng bị chặn như lúc tự chuyển.
2. Việc 3: ô Target ở panel Chuyển lớp vẫn có ô tích KCK và chữ "hoặc tích KCK" với Admin, bấm lưu mới báo. **Đã sửa, xem "Sau khi PTA rà".**
3. Việc 5: nút **Xoá MT2** ở cùng hộp vẫn sáng trong trường hợp này. **Đã sửa, xem "Sau khi PTA rà".** Nút Xoá MT do cờ `canPlanWeek` quyết, không phải `canCancel` như bản trước ghi; `canCancel` là nút Khôi phục kết quả.
4. Việc 7: đổi `PanelViec.tsx`, `PanelBaoPhTvv.tsx`, `KhoiEmBaoPh.tsx` sang `../yThuc/kieuPhoiHop.ts` rồi xoá `PhoiHopSosSection.tsx`, chạy `node scripts/man-gv.mjs`.
5. Việc 7: hàm `addCoordination` ở máy chủ nay chỉ còn phép kiểm gọi (bảy tệp dựng dữ liệu bằng nó), nên giữ.

## Chưa làm được ở máy cloud
- Việc 4 trên bản chép thật (K22): đã thử, xem "Sau khi PTA rà".
- Theo K30, PTA nên chạy `/code-review high` cho việc 4 (hoàn tác) và `/security-review` cho việc 3 (quyền).

## Kiểm
- `npm run check` một lượt trên bản đã có `origin/main` `e657056`: EXIT 0, 765 giây. 10.018 phép kiểm máy chủ, 5 phép sqld (chạy thật trên máy chủ `sqld`), `tsc` web, chín bước `kiem-*` đều đạt.
- Mở app dữ liệu mẫu ở 1440 và 1280, nền tối rồi sáng: hộp chuyển lớp báo KCK, hộp lịch MT của HV đã sang chi nhánh khác, thẻ hướng dẫn Admin, tab Ý thức ở hồ sơ HV và hồ sơ lớp. Không tràn ngang, mép phải thẳng, chữ không đè.
- Phiên cloud không có skill `thiet-ke`; đợt này không đổi bố cục nên không vẽ mockup. Chưa mở màn cho việc 4, chỉ có phép kiểm và số đo `sqld`.

## Để bấm thử cuối
- Admin, lớp FOU, Chuyển lớp lên FT cho HV chưa có Target: không có ô KCK; gõ 6.5 thì chuyển được. TVV, Head mở cùng HV thì có ô KCK.
- Admin, Chọn nhiều, Chuyển lớp: HV chưa có Target: dòng nào cũng chỉ có ô Target, không ô KCK.
- Head, Kế hoạch Test, Xếp hàng loạt, Thi lại cho hai HV đang có Case; Hoàn tác. Case, PA, việc SOS của cả hai về như cũ, trên máy chủ thật không chờ lâu.
- Admin giữ việc MT của HV đã sang chi nhánh khác: mở MT ở lớp cũ, hộp lịch, nút Xoá từng môn tắt.
- Admin, Hướng dẫn › Luật và hạn › Admin làm / không làm: câu đầu có "từng kỹ năng của MT"; đổi tiếng Anh xem lại.

## Sau khi PTA rà (26/12)

| Lỗi | Đã sửa | Phép kiểm |
|---|---|---|
| **Nặng, việc 4.** Thứ Sáu đến Chủ nhật, Xếp hàng loạt có HV vướng khoá cuối tuần: máy hỏi giữa lô, HV trước đã mất điểm mà không có bản ghi Hoàn tác. Bấm Đóng thì điểm vẫn mất. Có từ RKC-1b, không phải do đợt này | `xepHangLoat` hỏi một lần cho cả lô trước khi ghi HV nào | D53b-4 thứ Sáu |
| **Việc 4.** Bản chụp SOS lấy ở cuối cả lô: ai sửa Case của HV trước lúc máy còn lưu HV sau thì Hoàn tác xoá mất chữ của họ | Chụp từng HV trong chính giao dịch của HV đó (`chupSosMotEm`), xong lô mới nối vào bản ghi lịch (`noiSosLo`) | D53b-4 máy đang lưu HV sau |
| **[XM] 3.** Xoá MT, Khôi phục kết quả sáng sai khi HV đã sang chi nhánh khác | `canPlanWeek`, `canCancel` ở trang chi tiết (FT và lớp thường) hỏi cả lớp và HV như lúc bấm. Hai danh sách lượt để nguyên: web không dùng cờ đó, thêm vào là N+1 | D53b-5 |
| **[XM] 2.** Ô KCK hiện với Admin | `GET /students/:id/chuyen-lop` trả thêm `datKck`, cùng hàm `datKckKhiChuyen` với `raLenh`. False thì ẩn ô KCK, chữ phụ và chữ lỗi không nhắc KCK, có bản Anh. HV đã có KCK thì vẫn thấy | D53b-3 panel |

Phép kiểm thêm, đạt ngay (không lộ lỗi): một HV lỗi giữa lô, HV không có Case, hai lần lưu Hoàn tác một lượt, cùng HV Thi lại hai lần, lưu gộp so với lưu từng câu, mất kết nối giữa lúc Hoàn tác, KCK qua chốt cả lớp / duyệt thẻ / sửa quyết định.

**Bản chép thật (K22), gọi qua HTTP bằng Head, so mọi bảng trước và sau (đã xoá bản chép):**
- Lưu rồi Hoàn tác: 80 lô, khớp 80 (24 lô có Case đổi).
- Có người bình luận, sửa hoặc mở lại một Case ở giữa: 23 lô, Case đó giữ, phần còn lại khớp cả 23.
- Hai lần lưu rồi Hoàn tác: 20 lô, khớp 20.
- Không lô nào đổi việc Phối hợp SOS, nên phần đó chỉ có phép kiểm trên dữ liệu mẫu.
- KCK: 704 lần gọi, 8 lớp, 8 vai, 11 đường. Không ai thiếu quyền đặt được, không ai bị chặn nhầm. Admin kiêm TVV cùng chi nhánh đặt được, đúng N52.

**Tốc độ:** lưu 2 HV Thi lại 110 → 103 lượt mạng (Turso giả); số câu 196 / 341 → 197 / 342. Không thêm request.

**[XM] còn lại:**
6. Người khác sửa điểm hoặc lịch của HV trước đúng lúc máy còn lưu HV sau: phần lịch (`xepCoHoanTac`) vẫn chụp cuối lô, có từ trước đợt này.
7. Admin gọi thẳng API gửi "6.5" cho HV đang có KCK thì bỏ được KCK; hồ sơ HV cấm cả hai chiều. Trên web không có ô này. Cấm luôn?
8. Quay lại học (`QuayLaiHoc.tsx`) cũng hiện ô KCK với người không đặt được, chưa sửa.
9. Bản Anh của panel Chuyển lớp: vài dòng ở "Khi chuyển, web sẽ" còn tiếng Việt, có từ trước.
