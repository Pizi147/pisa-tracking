# Prompt PR-E: một panel cho lần xử lý vi phạm, bỏ Đã / Chưa thực hiện (N280 ④.4, N289)

**Opus 5.5 · high** (B: Sonnet 5.5 · high). **Mở khi:** PR-D và PR-76 đã merge. Song song được với PR-F.
Đọc `prompt-cdef-chung.md` trước.

**Luật:** N280 · N289 · N105 · N125 · N159 · N184 · N238 · N251 · N269 · N283.
**Khung:** E1, E2, E3, E5. E4 KHÔNG làm (chủ SP đã chốt, N291 ①).

## Mục tiêu
GVCN, Head bấm một lần xử lý ở bất kì đâu (Lịch sử, Vi phạm đang chờ, hồ sơ lớp, Công việc, chuông) đều ra CÙNG panel "Xử lý · {HV}" như lúc làm, sửa được ngay tại đó.

## Cần làm
1. **Một khung:** mọi nơi đang mở `XemXuLyPanel` chuyển sang khung `XuLyDaXong` (khối việc · Mô tả · khối vi phạm · Tệp · Tuyến · "+ Việc con" · Bình luận · Nhật ký). Không còn nơi gọi thì xoá `XemXuLyPanel`.
2. **Chuyển đủ thao tác, cùng quyền máy chủ:**
   | Thao tác | Chỗ mới |
   |---|---|
   | Sửa vi phạm | "Sửa" trên từng dòng vi phạm |
   | Sửa mô tả | bấm thẳng ô Mô tả (K4), lưu ngay, "✓ Đã lưu · Hoàn tác" |
   | + Tệp / + Liên kết | khối Tệp |
   | Thu hồi… | lý do ≥ 8 ký tự + "Nhờ TVV báo lại PH"; áp NGAY (N125), Hoàn tác 60 giây |
   | Khôi phục | panel của lần đã thu hồi (N269 ⑧) |
   | Rút đề xuất | lần đang chờ Head duyệt (E2) |
   | Gộp vi phạm chưa xử lý (N184, `GopViPham`) | lần đang đi |
   Hiện nay `XuLyDaXong` mở lại `XemXuLyPanel` khi bấm Thu hồi…: làm ngay tại panel, không panel lồng panel.
3. **BỎ (chủ SP bảo):** khối "Đã thực hiện · Sửa · Ngày thực hiện · Người thực hiện" và "Chưa thực hiện", ở mọi màn. Dữ liệu cũ hiện thành dòng Nhật ký "Đã thực hiện · dd/mm/yy · người". Không xoá cột, không xoá dữ liệu, không migrate. Loại việc cũ `da_thuc_hien` / `yt_thuc_hien` vẫn đọc được. Không lần nào bị kẹt vì bỏ nút: từ N278, Head duyệt là lần xử lý xong luôn (`XONG_KHI_DUYET`); nút "Chưa thực hiện" ở main chỉ còn chữ dịch và chú thích, dọn nếu hết nơi dùng.
4. **Trạng thái:** "✓ Hoàn thành" chỉ là CHỮ, không bấm được (N105); muốn làm lại thì Thu hồi…. Lần chưa xong không có dòng này (E2).
5. **Tuyến:** bước TVV đã xong có nút xổ ra đọc Kết quả (E1). Có Meeting thì đủ 5 bước (E3, N282).
6. **E5, người chỉ xem** (GV bộ môn…): đọc đủ, không nút sửa, không "+ Việc con".
7. Link cũ `mo=da-thuc-hien` và chuông cũ vẫn mở đúng lần xử lý.

## Con trỏ code
- Web `modules/yThuc/`: `XemXuLyPanel.tsx` · `XuLyDaXong.tsx` · `panelYThuc.tsx` (`loai: 'xem'`) · `XacNhanXuLyPanel.tsx` (nhánh `lanDangDi`, `vua`) · `StudentYThucSection.tsx`.
- Đường API dùng lại, không thêm: PATCH `/discipline-measures/:id` · PATCH `…/vi-pham` · POST `…/thu-hoi`, `…/thu-hoi/hoan-tac`, `…/khoi-phuc`, `…/khoi-phuc/hoan-tac` · `/yeu-cau/:id` (rút đề xuất).
- Trước khi xoá: `grep -rn "XemXuLyPanel\|Đã thực hiện\|Chưa thực hiện\|da_thuc_hien\|yt_thuc_hien" web server shared`; lập bảng từng chỗ → xử lý thế nào, đưa vào `khop-khac-pr-e.md`.

## Bấm thử ①
- Vai (GVCN, GVCN mới sau bàn giao, GV bộ môn, Head, TVV, QT) × lần xử lý (chờ Head, chờ TVV, chờ họp, xong, đã thu hồi, lần cũ có dữ liệu "Đã thực hiện") × nơi mở (hồ sơ HV, hồ sơ lớp, Công việc, chuông).
- Từng thao tác ở bảng mục 2, cả Hoàn tác và lưu hỏng. Thu hồi rồi Khôi phục: bậc về đúng như cũ.
- Quay lại về đúng nơi đã mở.

**Song song:** PR-F cùng sửa `XacNhanXuLyPanel.tsx`, `panelYThuc.tsx`. E chỉ sửa nhánh `lanDangDi` / `vua` và loại `'xem'`; F sửa form xử lý mới. Ai merge sau gộp main và bấm lại cả hai.
**Tên PR:** `PR-E · Một panel cho lần xử lý vi phạm (N280, N289)`.

## Thêm 20/12 (N295 ④, chủ SP chốt)
- **Mở sau PR-C** (cùng sửa `XuLyDaXong`, `XemXuLyPanel`), không còn song song với PR-F.
- Lên bậc mặc định không cần duyệt (code đã đúng, giữ). Lần đang chờ Head: mọi nơi hiện bậc dùng badge "Dự kiến RP2", kiểu khác badge bậc đã chốt (viền đứt, chữ phụ); Head duyệt → badge thường; từ chối / rút → mất badge. Nơi đã có chữ "Đề xuất … · chờ Head" thì thay, không ghi hai lần.

## Thêm 20/12 (N298 ⑤, chủ SP chốt)
- Kết quả họp hiện ở Lịch sử vi phạm trong hồ sơ HV, ngay ở lần xử lý có họp: chỉ đọc, đúng quyền xem như Tuyến; chưa họp thì không có dòng trống.
- Dòng việc họp ở Công việc của GĐCN / CX có nhãn bậc (RP4+M). BPXL không thấy bậc (N63 ⑤), máy chủ không gửi xuống.

## Thêm 20/12 (N300, chủ SP chốt)
- Dòng lần xử lý "Đã thu hồi" trong Lịch sử vi phạm có nút **Khôi phục** ngay tại dòng: hồ sơ HV (`StudentYThucSection.tsx`, dòng `x${id}`) và hồ sơ lớp (`ClassYThucCard.tsx`, hàm `dongLs`). Ở hồ sơ lớp, chữ "Đã thu hồi" cũng bấm được để mở lần xử lý, như các dòng khác.
- Dùng lại `POST /discipline-measures/:id/khoi-phuc` và `…/khoi-phuc/hoan-tac`, cùng toast Hoàn tác như `khoiPhuc` ở `XemXuLyPanel.tsx`; tách một hàm dùng chung, không chép. Nút Khôi phục trong panel (mục 2) vẫn giữ.
- Quyền: máy chủ gửi `coTheKhoiPhuc` cho từng dòng, cùng luật `quyenSuaXuLyGoc`, không thêm câu SQL cho mỗi dòng. Người chỉ xem không thấy nút.
- Phép kiểm: khôi phục từ dòng → bậc, việc TVV, phần họp về như cũ; Hoàn tác đảo lại; GV bộ môn và TVV không có nút, gọi thẳng đường API bị chặn 403.

## Thêm 20/12 đêm (N303, chủ SP chốt)
- Lần xử lý CHƯA hoàn tất (TVV chưa có kết quả trao đổi với PH): GVCN mở từ bước Xử lý ở Tuyến (và mọi lối khác) thấy danh sách vi phạm / nhắc nhở mới của HV ngay dưới khối Vi phạm, tích rồi thêm vào lần này. Áp cho mọi trạng thái chưa hoàn tất: chờ Head, đã lưu chờ TVV, chờ họp.
- Danh sách gồm vi phạm chưa quyết, vi phạm đã ghi nhận, nhắc nhở. Dùng lại `GopViPham` + PATCH `…/vi-pham`: mở điều kiện trạng thái (nay chỉ `cho_duyet` / `da_duyet`) và tập `CHO`; không viết khối thứ hai. Cùng kiểu dòng N302. Không có gì để thêm thì không hiện khối.
- Không đổi bậc, không gửi Head duyệt lại. TVV chưa báo PH: mục mới hiện ngay trong việc đang mở, hạn giữ, một tin. Có họp: GĐCN / CX thấy danh sách mới; BPXL không thấy.
- Lần đã hoàn tất: giữ đường N159 (việc báo PH bổ sung). Nhắc nhở đang ở việc riêng của TVV (PR-90) thì rời việc đó, việc rỗng tự đóng, Hoàn tác mở lại.
- Phép kiểm: thêm nhắc nhở vào lần đã lưu chờ TVV → việc TVV có mục mới, hạn không đổi, đúng một tin; Hoàn tác trả lại hết; GV bộ môn, TVV gọi đường API bị 403; hai người cùng thêm không mất mục của nhau.

## Thêm 20/12 đêm (N305 ④ và đợt 1 để lại)
- Form Xử lý: bỏ nút "Thôi", chỉ giữ "Đóng". Chữ đang gõ không mất khi đóng (K5).
- Màn "Chờ Head duyệt" của lần xử lý theo đúng khuôn panel chung (N293), không còn kiểu riêng.
- N303: tin cho TVV khi thêm mục mới do PR-87 gửi ở đường máy chủ `…/vi-pham`; E không tự gửi, tránh hai tin.

## PTA duyệt kế hoạch 20/12 đêm (bốn câu của E)
- E sửa nhánh họp vi phạm cuối `giaoViec.ts`: "Xếp lịch họp" không gửi tên bậc, "ghi kết quả họp" giữ nhãn bậc.
- Đã báo PH nhưng chưa họp = chưa hoàn tất: vẫn thêm được, TVV nhận việc bổ sung (N159).
- PATCH `…/vi-pham` nhận `them` / `bo`; mọi lối thêm / bớt qua một chỗ trong `suaViPhamXuLy`; Hoàn tác đóng việc bổ sung vừa sinh.
- Nhật ký "Đã thực hiện" chỉ hiện khi ngày hoặc người khác lúc lưu / duyệt.
