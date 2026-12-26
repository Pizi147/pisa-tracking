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
| Xếp hàng loạt có Thi lại, 1 / 2 HV | 149 / 247 câu | 196 / 341 câu |
| Xếp 3 HV Thi lại, đo trên `sqld` | 442 lượt mạng, 4.936 dòng đọc | **170 lượt mạng**, 16.371 dòng đọc |
| Hoàn tác lô đó | 39 lượt, 2.318 dòng (không trả Case) | 61 lượt, 5.663 dòng (trả đủ) |

Việc 5, 6, 7 không thêm request, không thêm câu SQL.

## Khác kế hoạch
- **Việc 5:** kế hoạch viết "Admin và Head chi nhánh cũ". Người chỉ có vai ở chi nhánh cũ vốn không mở được MT đó (403). Chỉ người kiêm GV lớp mới, hoặc đang giữ việc MT của HV, mới gặp nút sáng sai. Phép kiểm dựng đúng hai người này.
- **Việc 7:** `PhoiHopSosSection.tsx` còn một dòng chuyển kiểu, vì ba tệp `congViec/` nhập kiểu từ đó mà phiên này không được sửa thư mục ấy.

## [XM]
1. Việc 3: Admin duyệt thẻ Đề xuất chuyển lớp mà gõ KCK cũng bị chặn như lúc tự chuyển.
2. Việc 3: ô Target ở panel Chuyển lớp vẫn có ô tích KCK và chữ "hoặc tích KCK" với Admin, bấm lưu mới báo. Có nên ẩn với người không đặt được KCK?
3. Việc 5: nút **Xoá MT2** ở cùng hộp vẫn sáng trong trường hợp này. Cờ `canCancel` (`attempts.ts:1446`, `regular.ts:1624`) chỉ hỏi lớp, còn lúc xoá hỏi cả HV. Cùng kiểu lỗi, ngoài năm việc nên chưa sửa.
4. Việc 7: đổi `PanelViec.tsx`, `PanelBaoPhTvv.tsx`, `KhoiEmBaoPh.tsx` sang `../yThuc/kieuPhoiHop.ts` rồi xoá `PhoiHopSosSection.tsx`, chạy `node scripts/man-gv.mjs`.
5. Việc 7: hàm `addCoordination` ở máy chủ nay chỉ còn phép kiểm gọi (bảy tệp dựng dữ liệu bằng nó), nên giữ.

## Chưa làm được ở máy cloud
- **Việc 4 chưa thử trên bản chép thật (K22).** PTA thử: chép `mig.sqlite`, Xếp hàng loạt Thi lại 2 đến 3 HV có Case mở, Hoàn tác, so điểm, Case, PA, việc SOS với lúc trước.
- Theo K30, PTA nên chạy `/code-review high` cho việc 4 (hoàn tác) và `/security-review` cho việc 3 (quyền).

## Kiểm
- `npm run check` một lượt trên bản đã có `origin/main` `e657056`: EXIT 0, 765 giây. 10.018 phép kiểm máy chủ, 5 phép sqld (chạy thật trên máy chủ `sqld`), `tsc` web, chín bước `kiem-*` đều đạt.
- Mở app dữ liệu mẫu ở 1440 và 1280, nền tối rồi sáng: hộp chuyển lớp báo KCK, hộp lịch MT của HV đã sang chi nhánh khác, thẻ hướng dẫn Admin, tab Ý thức ở hồ sơ HV và hồ sơ lớp. Không tràn ngang, mép phải thẳng, chữ không đè.
- Phiên cloud không có skill `thiet-ke`; đợt này không đổi bố cục nên không vẽ mockup. Chưa mở màn cho việc 4, chỉ có phép kiểm và số đo `sqld`.

## Để bấm thử cuối
- Admin, lớp FOU, Chuyển lớp lên FT cho HV chưa có Target, tích KCK: hộp báo "Head hoặc TVV đặt KCK", HV ở lại lớp. Bỏ tích, gõ 6.5: chuyển được.
- Admin, Chọn nhiều, Chuyển lớp: một HV có KCK, một HV không. HV không KCK vẫn chuyển, dòng kia báo lỗi.
- Head, Kế hoạch Test, Xếp hàng loạt, Thi lại cho hai HV đang có Case; Hoàn tác. Case, PA, việc SOS của cả hai về như cũ, trên máy chủ thật không chờ lâu.
- Admin giữ việc MT của HV đã sang chi nhánh khác: mở MT ở lớp cũ, hộp lịch, nút Xoá từng môn tắt.
- Admin, Hướng dẫn › Luật và hạn › Admin làm / không làm: câu đầu có "từng kỹ năng của MT"; đổi tiếng Anh xem lại.
