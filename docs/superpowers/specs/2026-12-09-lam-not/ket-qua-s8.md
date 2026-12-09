# S8 — bấm thử cuối (09/12)

Phạm vi: mọi vai × 1440 / 1280 / 375 ở `/cong-viec` (danh sách, tab, panel, tuyến, Quay lại) trên DB demo của worktree; luồng việc đã xong, chuông sửa việc xong, bàn giao ✕ môn,
N180 xếp cột hồ sơ lớp, N181 khung tab; L40 / L46 trên bản chép DB thật đã migrate. Có thêm impeccable `critique` (2 đánh giá tách riêng) + `audit`.
Ảnh: `C:\Users\Admin\AppData\Local\Temp\claude\s\834627824664\scratchpad\s8\anh\` (không commit).

## Đã đạt
- 10 vai ở 1440 và 1280: không lỗi console, không 403, không cuộn ngang. Riêng GV (1280) và Lead TVV (1440, 1280) có lỗi, xem LỖI 3 và LỖI 5.
- Ở 375 đã quét Head: đạt. Quét GVCN / GV 375 có timeout khi bấm tab, nhưng bấm tay lại thì tab vẫn hiện lại sau Esc, nên lỗi nằm ở kịch bản.
- Việc đã xong:
  - Hoàn thành ↔ Đang làm chuyển qua lại được.
  - Sửa Kết quả khi việc đã xong: được.
  - Bỏ hoàn thành một việc đã quá hạn: hạn tự dời sang 17/09/26 (hôm nay + 3).
  - Chuông "… đã sửa kết quả" tới người theo dõi, gộp thành một chuông trong 30 phút.
- Bàn giao ✕ môn (1440): hàng mờ có Khôi phục, Hoàn tác và Khôi phục đều chạy, không cuộn ngang.
- L46 (bản chép DB thật): còn 15 lượt chốt sai theo N134, nhưng cả 15 đều đã có người ghi, nên không còn vé tạm nào. Đúng thiết kế.
- N180:
  - Lớp FT (4, 5): bấm Học viên · L · R · W · S · Overall · Kết quả thì xếp, bấm lại thì đảo chiều, `aria-sort` đúng.
  - Lớp thường (6, 7): các cột môn / % cũng vậy.
  - 1440 / 1280 / 375 không cuộn ngang; ở 375 bấm chữ môn trong thẻ cũng xếp được.
- N181:
  - 1440 / 1280: tab nhóm nằm một hàng, Đang theo dõi sát mép phải.
  - 375: tab nhóm chia 3 + 2 hàng, Đang theo dõi nằm trên dòng đếm việc, không trượt ngang.

## Lỗi
1. **[đã sửa, PR `claude/s8-sua-loi`] Chuông việc tay mở sai ô với người không phụ trách.**
   - Hiện tượng: chuông của việc Vận hành gửi mọi người link `?viec=mgmt:<id>`. Người theo dõi hoặc người giao bấm vào thì thấy "Việc này đã xong hoặc không còn".
   - Sửa (`giaoViec.ts` `baoTheoDoiLo`): người phụ trách vẫn nhận `?viec=mgmt:`, người khác nhận `?theo-doi=van_hanh:`. Có test `S8 · chuông việc tay` (prCvM2b).
2. **[PTA quyết — L40] Case của lộ trình cũ vẫn sinh việc.**
   - Trên bản chép DB thật có 20 Case thuộc lộ trình cũ (cycle đã completed) mà Case còn open / in_progress, vẫn sinh việc ở `/my-work`.
   - Ví dụ: u39 có "Xác nhận Case" ở 591, 592, 1004, 1007, 1009–1015; u27 có "Ghi kết quả PA" ở Case 5, 41; u19 ở 791, 799; u13 ở 1008; u43 ở 5.
   - Dữ liệu: `scratchpad\s8\l40-ra.json`.
3. **[PTA quyết — quyền] GV cũ mở việc "Bàn giao đổi GV" bị 403.**
   - GV cũ (Trang) mở việc `ban_giao_gv:1` thì `GET /classes/4/chu-da-ghi?tu=&den=` trả 403.
   - Nguyên nhân: `chuDaGhi.ts:29-34` chỉ cho GV cũ đọc khi có `?dot=`; web (`BanGiaoGvPanel.tsx:88`) lại gọi theo khoảng ngày.
4. **[PTA quyết — L16] Panel Bàn giao không có đường quay lại.**
   - Từ việc chính "Đổi GV · MB FT 102", bấm bước "GV cũ bàn giao" thì panel Bàn giao mở ra mà không có nút ‹ Quay lại việc chính.
5. **[PTA quyết — quyền] Lead TVV thấy dòng nhưng mở ra 403.**
   - Lead TVV thấy dòng `ban_giao_gv:1` ở Hồ sơ & lộ trình › Tất cả, và thấy bước "GV cũ bàn giao" trong tuyến `nhan_tin:4`.
   - Bấm vào: `GET /ban-giao-gv/1` trả 403, panel báo "Không có quyền".
   - Theo luật một danh sách một kiểu mở, thì phải chọn: ẩn dòng / bước đó với Lead TVV, hoặc cho xem chỉ đọc.

## Chỗ xấu
- Việc chính HV mới có hạng mục "Chuyển lớp" (`tuyenChinh.ts:23-26`, [XM] đã chờ PTA).
- Tuyến và Nhật ký:
  - Ghi ngày dạng `09/12/2026` trong khi chỗ khác dùng dd/mm/yy (N176, `MucViecCon` / Tuyến).
  - Bản demo ghi ngày đồng hồ thật thay vì ngày demo, nên việc trông như được giao sau hạn.
- Chuông gộp 30 phút: sau "sửa kết quả" mà bỏ hoàn thành thì chữ chuông đổi hẳn thành "đã bỏ hoàn thành", không còn nhắc là đã sửa kết quả.
- Việc tay do Head tạo chỉ có Vy theo dõi, không có GĐCN. Cần xem L04 có áp cho việc tay không.
- Tạo việc tay qua API thì `description` không lưu. Có thể tôi gửi sai tên trường (`note`), chưa kiểm.
- 375 hồ sơ lớp: chữ L / R / W / S / Overall để xếp trong thẻ chỉ cao 16 px, dưới mức vùng bấm 44 px.
- Critique A:
  - Cột "Lớp của tôi" ghi "Nhập điểm 25" trong khi tab ghi "Chấm bài 12": hai tên, hai số cho cùng một việc. Mỗi dòng có 2–3 chip màu (trái NH1).
  - Đầu trang có dòng "· chưa gồm Speaking chấm chung", ở 375 thành một dòng riêng mở đầu bằng "·" (NH5).
  - Panel việc chung: tên em lặp 4 lần; ô Mô tả (chỉ đọc) có viền sáng hơn ô Kết quả (ô nhập thật); viên "Đang làm" trông như nhãn, không như nút; bước Tuyến gạch chân sẵn (G6); ở 375 tiêu đề bẻ dòng "Học Viên Sáu / Tám".
  - Panel Nhập điểm 375: ba điều khiển ba dáng khác nhau; cột Kết quả trống.
  - Head › Chuyển lớp: cột Chi tiết gần như trống, cột Lớp rộng thừa (NH9).
  - Chấm bài ghi "2 HV" không có ▾, Vi phạm ghi "2 HV ▾": lệch nhau.
- Audit B (15/20, Tốt):
  - Hạn sắp và quá hạn chỉ khác nhau ở màu vàng / đỏ (WCAG 1.4.1, luật 24/11). Cần chủ SP chọn.
  - Hộp Lọc khai báo `role=dialog` nhưng không chuyển focus vào hộp khi mở.
  - `impeccable detect`: 6 báo `text-[16px]` / `text-[20px]` đều là báo nhầm, vì frontmatter `DESIGN.md:91` còn thang chữ cũ, chưa theo NH2.

## Đề xuất sáng kiến (chưa duyệt)
- "Lớp của tôi" chỉ cần báo lớp nào có quá hạn (một chấm đỏ), bấm vào thì lọc danh sách. Không đếm lại số tab đã có.
- Ở 375, gộp "Việc | Lớp của tôi" và hàng tab thành một chip "Nhóm: Chấm bài 12 ▾", để dòng việc đầu tiên hiện trong nửa trên màn (hiện đầu trang chiếm ~480 / 812 px).
- Phối hợp SOS nhiều dòng cùng một lớp: gộp theo lớp (tên lớp hiện một lần).
- Đường đi tuyến chỉ hiện bước người xem mở được; bước khác chỉ là chữ (giải quyết LỖI 4, LỖI 5 cùng một chỗ).

## Đã sửa thêm trong PR `claude/s8-sua-loi` (lỗi nhỏ rõ ràng, audit B)
- Form "+ Việc con" (`MucViecCon.tsx`):
  - Còn chữ thì Đóng panel / Việc tiếp sẽ hỏi "Bỏ chữ?" (`useBaoDangSua`).
  - Esc không còn xoá chữ đang gõ.
- Link "Mở lưới đầy đủ ›" ở 375 tăng từ 40 lên 44 px (`LuoiNhung.tsx`).

## Không làm / không kiểm được
- Lộ trình mới (tuyến `lo_trinh_moi`): không tạo được qua API. Chỉ dựa vào test máy chủ.
- Quét 375: GV cùng kiểu timeout kịch bản như GVCN. Bàn giao ✕ môn ở 375: kịch bản không mở được panel ở dòng đầu, còn bấm tay thì có ✕.
- Quét 375 TVV (23) / Lead TVV (35): đã chạy, không lỗi (TVV 3 tab · 1 panel; Lead TVV 3 tab · 5 panel · 3 việc con).

## PR 2 `claude/s8-sua-loi-2` (PTA quyết 09/12)
- L3: GV cũ còn giữ việc bàn giao đọc "Bạn đã ghi" theo khoảng ngày (cắt tới ngày đổi GV, chỉ cột của việc) — N83 / N140.
- L5: vai quản lý HV (Lead TVV, TVV…) đọc phiếu bàn giao còn mở, chỉ đọc.
- L4: panel Bàn giao đổi GV có "‹ Quay lại việc chính" → "Đổi GV · {lớp}" (phiếu trả `viecChinh`, một câu đọc). Bấm thử: GV cũ (9) mở phiếu → Quay lại → panel Đổi GV · MB FT 102.
- Chỗ xấu:
  - Nút xếp L / R / W / S / % trong thẻ hồ sơ lớp ở 375: vùng bấm 44 px (đo: nút 16 + vùng 44).
  - "chưa gồm Speaking chấm chung" ở 375 xuống dòng riêng, không mở đầu bằng "·".
  - "Lớp của tôi" (và dải chip hồ sơ lớp): chip "Chấm bài n" cùng tên + cùng đơn vị với tab (đếm dòng); số bài chỉ ở title.
  - Hạn sắp = vòng rỗng, quá hạn = chấm đặc 6 px trước ngày (không chỉ màu).
  - Ngày ở Tuyến + Nhật ký trong Công việc: dd/mm/yy (N176 ②); trang khác giữ dd/mm/yyyy.
  - Chuông gộp 30 phút giữ đủ việc đã làm: "A đã sửa kết quả, sửa mô tả · việc" (trước: chữ mới đè chữ cũ).
- [XM] Chấm bài "2 HV" KHÔNG thêm ▾: dòng Chấm bài mở thẳng lưới điểm, không có khay HV để bung — ▾ sẽ là mũi tên giả. Muốn giống Vi phạm thì phải thêm khay HV cho dòng chấm (đổi thao tác) → PTA quyết.
- L2 (L40): chờ chủ SP, không làm.

## Để sau
- Phần còn lại của critique: panel việc chung lặp tên em 4 lần; viền ô Mô tả (chỉ đọc) sáng hơn ô Kết quả; viên "Đang làm" trông như nhãn; tiêu đề panel bẻ dòng ở 375; panel Nhập điểm 375 ba điều khiển ba dáng; cột thừa ở Head › Chuyển lớp.
- Hạng mục "Chuyển lớp" ở việc chính HV mới (`tuyenChinh.ts:23-26`).
- GĐCN theo dõi việc tay (L04 có áp cho việc tay không).
- `description` của việc tay qua API (kiểm tên trường).
- Hộp Lọc `role=dialog` chưa chuyển focus khi mở.
