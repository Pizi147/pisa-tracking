# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc. Không chép lại luật (plan.md 1.6) — chỉ con trỏ + việc đang dở.

Cập nhật: 21/12 chiều, lúc chuyển sang session planning mới (account khác). Main có đợt 1 (#3226), đợt 2 (#3227 `088022347`), N312 (#3228 `64b5bc1bc`) và PR tài liệu này (plan.md, mockup v46, kế hoạch N313). Web chạy bản deploy 18/12 02:29 (DB `pisatracking-261218`). Uỷ quyền merge đêm N311 đã HẾT: merge chỉ khi chủ SP duyệt. Luật tới **N314**. **Không session code nào đang chạy, hàng check trống.** **VIỆC KẾ TIẾP: code N313 + N314** theo `docs/superpowers/specs/2026-12-19-tuyen-vi-pham/ke-hoach-n313.md` (một đợt, một PR, Opus 5.5 high); mở session khi chủ SP bảo. Bàn giao: `ban-giao-planning-21-12.md` cùng thư mục.

## Việc đang dở — đợt "Tuyến gọn + Vi phạm" (N279–N286)
- Kế hoạch: `docs/superpowers/specs/2026-12-19-tuyen-vi-pham/ke-hoach.md` (mục 3 chia PR, mục 4 ba [XM] đã chốt — ghi ở N280). Luật: `grep -n "^| N279 \|^| N28[0-6] " plan.md`; sửa kèm ở N223 ①, N243 ②, N246.
- **Tiến độ từng PR lúc dừng** (đề bài cùng thư mục kế hoạch; worktree `.claude/worktrees/<tên>`; code CHƯA commit — session mới mở `cwd` = đúng worktree đó, `use_worktree: false`, đọc `git status` + `git diff` làm tiếp; không WIP-commit hộ):

| PR | Luật | Đề bài | Worktree / nhánh | Lúc dừng |
|---|---|---|---|---|
| PR-75 | N279 ①, N280 (gộp cùng loại, Tuyến một chỗ, chuông TVV, bỏ "Đã báo PH") | `prompt-pr75-a.md` | – | **ĐÃ MERGE** 20/12 (#3220 → `a6e28dea7`) theo N290, PTA rà + soi ảnh; chủ SP CHƯA xem ảnh; có migrate trigger; nhánh đã xoá, đã archive |
| PR-76 | N279 ②–⑦ | `prompt-pr76-b.md` | – | **ĐÃ MERGE** 20/12 (#3224 → `46dd55729`), chủ SP duyệt "oke PR D và 76"; check EXIT 0 sau khi gộp PR-D (7800 phép); nhánh xa đã xoá; session `local_a11b92b3-8e47-4e2a-b68e-3c5553b00bfc` xong |
| PR-77 | N281 hạn Báo cáo PH | `prompt-pr77-han-bao-cao.md` | – | **ĐÃ MERGE** 20/12 (#3218), chủ SP duyệt; đã archive |
| PR-78 | N282 vi phạm có Meeting sinh Xếp lịch + Kết quả meeting | `prompt-cloud-pr78-pr80.md` | – | **ĐÃ MERGE** 20/12 (#3215 → `bc4eafca3`) theo N290; nhánh đã xoá, đã archive. Chưa bấm tay: HV chuyển lớp / tạm dừng khi họp mở, QT làm thay, huỷ họp SOS, chi nhánh thiếu BPXL / GĐCN, hai người lưu cùng lúc |
| PR-79 | N283 + N284 (+ N291 ⑥) | `prompt-pr79-viec-con-moi-cho.md` | – | **ĐÃ MERGE** 20/12 (#3225 → `48b991d2a`), chủ SP "duyệt 79"; check EXIT 0 (7932 phép, theo báo cáo session; sqld không chạy được); nhánh xa đã xoá; session `local_023746bb-f511-46ae-b582-d281a48dbdc4` xong |
| PR-80 | N285 không hộp nổi nào bị cắt | `prompt-cloud-pr78-pr80.md` | – | **ĐÃ MERGE** 20/12 (#3214 → `9515af045`), chủ SP duyệt ảnh; nhánh đã xoá |
| PR-81 | N286 TVV được chuyển lớp | `prompt-pr81-tvv-chuyen-lop.md` | – | **ĐÃ MERGE** 20/12 (#3219 → `0d157c27c`); đã archive |
| PR-82 | N287 ① bộ lọc Đã giao, thêm bất kì ai, người làm việc con theo dõi việc chính | `plan-pr82-viec-da-giao-them-bat-ki-ai.md` | – | **ĐÃ MERGE** 20/12 (#3222 → `a8b5d7004`) theo N290: check EXIT 0, 7752 phép; nhánh đã xoá, đã archive. Chủ SP CHƯA xem ảnh; chưa bấm lại trên màn sau khi gộp PR-84 |
| PR-83 | N287 phần việc tính lúc đọc (Case, Nhập điểm, Báo cáo PH…) | viết khi PR-82 xong | – | chưa |
| PR-84 | N291: ô Bàn giao panel nhiều HV, câu ②–⑤, lỗi cũ chuyển lớp | `prompt-pr84-chuyen-lop-bo-sung.md` | – | **ĐÃ MERGE** 20/12 (#3221 → `4f1d288e8`) theo N290; nhánh đã xoá, đã archive; chủ SP chưa xem ảnh |
| mockup v44 | C–F + N282/N283 (đã nhắn) | `prompt-mockup-v44.md` | `mockup-v44-tuyen-vi-pham-43f40e` `322ab0869` | **ĐÃ MERGE** 20/12 (#3217 → `55a3106a6`), chủ SP duyệt 29 khung; nhánh đã xoá |
| PR-D | N289 khung D1–D6 | `prompt-cdef-chung.md` + `prompt-pr-d…` | – | **ĐÃ MERGE** 20/12 (#3223 → `743fe5046`), chủ SP duyệt "oke PR D và 76"; nhánh đã xoá; session `local_fc2e6dfa-6c67-4c97-9318-1d5c8f56ca99` xong |
| **Đợt 1** = C + F + 88 | N280 ③ ④, N289, N293–N298, N302 | `prompt-pr-c / pr-f / pr88…` | C `pr82-viec-da-giao-775bdf` | **ĐÃ MERGE** 20/12 đêm (#3226 → `8e4026cb7`), chủ SP duyệt "ổn … còn lại ok rồi"; nhánh xa đã xoá. Theo báo cáo C: check EXIT 0, 7883 phép, 0 đỏ (sqld bỏ qua vì máy không có); bấm thử 15 ca, không ca nào chặn. PTA đã soi 14 ảnh + đọc diff phần máy chủ (không chạy lại): không lỗi chặn; không migrate |
| **Đợt 2** = E + 85 + 87 + 89 + 90 | N292, N295, N298, N300–N310 | `prompt-dot-2-chung.md` + `prompt-pr-e / 85 / 87 / 89 / 90` | – | **ĐÃ MERGE** 21/12 ~06:20 (#3227 → `088022347`) theo N311; khớp / khác ở `khop-khac-dot-2.md` |
| N312 ①②③ | Bỏ Huỷ họp, tin Kết quả họp, "Vào lớp" khi khác tuần | – | – | **ĐÃ MERGE** 21/12 (#3228 → `64b5bc1bc`). Chưa thử: CX giữ Kết quả họp; khổ 1280 |
| **N313 + N314** | mô tả một dòng, "Đã thu hồi", lớp cũ, kỹ năng bị huỷ | `ke-hoach-n313.md` | chưa mở | **KẾ HOẠCH XONG, CHƯA CODE.** Mockup v46 khung 1–4 đã duyệt; không migrate |
| **Đợt 3** = 83 + 86 | N287, N294 ③, N295 ⑮ ⑯ | chưa viết | – | có migrate; viết một đề bài chung |

- 88: chủ SP chốt người dạy cả lớp cũ lẫn lớp đến giữ HAI tin. Còn lại: GVCN lớp đến vẫn bình luận được ở việc / Case của HV (như GV lớp cũ); trần câu SQL xoá HV 104 → 105.
- **21/12 chiều:** mockup v46 chủ SP DUYỆT → N313 (khung 5 không làm); hai lời kèm ảnh về kỹ năng bị huỷ → N314. Session `bo-huy-hop` (`local_0c6232f5-00ca-41e0-ada3-b853e45c79e6`), `mockup-v46` (`local_2b9b1791-5bd7-4bf4-9770-dadf7263826a`) xong, chưa archive (chủ SP chưa bảo).
- PR-80 thêm dòng N285, PR-78 thêm dòng N282 bản riêng vào `plan.md`: khi gộp nhánh tài liệu bỏ bớt bản trùng (giữ bản nhánh tài liệu).
- Mức bấm thử: N299 (K13 mới), thay bảng ở plan-tiep mục 3b.
- **Rà H** (`local_4d2f0774…`, chủ SP mở, worktree `ra-h`; đề bài `docs/superpowers/specs/2026-12-19-ra-h/prompt.md`): dừng giữa chừng, chưa báo cáo. Báo cáo về → lỗi trùng gom vào PR tương ứng, còn lại vào Việc để sau.
- **20/12 đã archive** session PR-75…79 + Rà H (worktree PR-75, PR-77 có code dở được GIỮ ~30 ngày; worktree sạch PR-76/78/79 còn nhưng app có thể dọn bất cứ lúc nào → nên mở worktree mới). Mockup v44 cũng đã archive. Session account cũ: PR-75 `local_caf53cd8…` · PR-76 `local_de4bf0b4…` · PR-77 `local_0ebcafc3…` · PR-78 `local_f8ebc53f…` · PR-79 `local_66206f77…` · mockup `local_af964bdb…`. Không archive nhóm Pisa-LMS (`local_99d4a6fb…`).
- Luật 1.6 theo PR-70: N1, N61 đã ghi "N278 18/12 sửa"; kiểm thêm N204 ⑤, N105, N92 khi rà.
- PTA tự làm: sinh lại PDF sổ tay (`node docs/cam-nang/sinh.mjs <gốc> docs/cam-nang` rồi in Chrome). Sổ tay MANUALS bản sửa hạn: `D:\Download\Claude stuff\Pisa tracking web\MANUALS\ban-sua-han\`.

## Việc kế tiếp khác
- Giữ DB 261211 ~1 tuần làm đường lùi rồi xoá; DB `-demo` chưa migrate.
- QL đặt điểm đầu vào 1 lộ trình FT (migrate PR-LC nhắc).

## Việc để sau (chưa giao)
- **PR-86 (N294 ③, chủ SP duyệt hướng 20/12, làm ngay sau PR-C, có migrate):** dòng máy nhắc (kỳ vọng, theo dõi BC, khai bậc, chưa có người, mốc thi, lô vi phạm, thiếu thông tin HV) đủ khuôn panel: Theo dõi, Khẩn cấp, Mô tả, việc con. Chưa có đề bài; xét gộp với PR-83 (việc tính lúc đọc).
- **PR riêng sau PR-C (lỗi có sẵn, PTA quyết 20/12):** đợt vi phạm mới mở ra đã có sẵn Mô tả của đợt trước khi chữ được gõ lúc việc Xử lý còn mở (`viec_mo_ta`, một dòng mỗi HV). Hướng sửa: chuyển chữ sang lần xử lý rồi mới dọn; có ghi ở kế hoạch PR-C.
- **Từ đợt 1 (20/12):** nhãn "Chờ GV sửa" lặp 4 chỗ (→ PR-85) · Tuyến dài che bước xếp lịch · form Xử lý 5 nút chân · panel gộp "Meeting CX/GĐCN · 2 HV" rỗng khi gõ tay địa chỉ · "Đã hoàn thành" thiếu lần xử lý tự nguyện (hai ý cuối có sẵn ở main) · cảnh báo key trùng ở bảng Tiến độ trên lớp. PTA tự kiểm: cây việc tay ba tầng; GVCN hạ bậc RP2 → RP1 không qua Head duyệt có đúng N1 không.
- **Đợt 2 nhận thêm từ #3226 (ý có dấu → đã vào đề bài 20/12 đêm, cả "Sắp nhận", "Thôi", tên bậc BPXL, "đã xử lý hoặc tự đóng").** Cần thiết: "Sắp nhận 1 HV" ở hồ sơ lớp không ghi tên, không mở được hồ sơ · TVV nhận mỗi HV một tin khi chuyển nhiều HV (đề xuất gộp → 87) · người phải bàn giao (GVCN lớp nguồn, BPXL) không có chuông (→ 87) · màn "Chờ Head duyệt" của lần xử lý khác khuôn chung (→ E) · dòng Công việc của Xếp lịch họp vi phạm vẫn gửi tên bậc cho BPXL (`contextLabel`, `dongViecGiao`), trái N293; chưa kiểm có hiện trên màn không · Công việc ghi "Trao đổi với PH · Meeting CX/GĐCN", panel và Đã hoàn thành chỉ ghi "Trao đổi với PH" (→ 85). Nâng cấp: form Xử lý có "Thôi" và "Đóng" gần nghĩa · "Yêu cầu này đã xử lý hoặc tự đóng" → "Đã duyệt" · việc xử lý vi phạm nhiều tên · nút "Khôi phục" khó hiểu · việc giao tay: dòng thiếu tên HV, tên HV không bấm được, việc 3 ngày ghi "Dài hạn" · Head không có tin khi TVV mở lại việc · panel xem lần cũ còn kiểu cũ. Ngoài luồng: GVCN lớp đến bấm tên lớp cũ ra "Không có quyền" · Tuyến ghi 1–2 vi phạm mà nút lưu ghi 3 (đếm cả nhắc nhở, ghi nhận) · form chuyển lớp không nói ai quyết định. Chưa bấm tay: tab Vận hành của GVCN lớp nguồn, dải "Head từ chối" bố cục mới, huỷ / khôi phục lệnh chuyển lớp, dòng mặc định khi huỷ họp, số vi phạm ở thẻ Chờ duyệt.
- Test › Quá hạn chấm "0 bài" (`KhoiNo.tsx`) — chủ SP: chưa vội.
- Tốc độ: d1 1242 câu `/my-work` (cần log máy thật) · `/my-work` GV 30 N+1.
- PR-62 "Cần thiết" còn lại, PTA chưa đề xuất: ô Theo dõi panel nhóm chỉ gắn Case HV đang chọn (`CaseLo.tsx`) · số đếm lệch đầu trang / Công việc / Nhắc việc.
- Không tái hiện (cần ảnh / tài khoản): chip tên xuống dòng · PA đang chạy lệch người · Đang theo dõi › Vận hành TVV việc tay xong vẫn ở nhóm đang làm.
- PR chữ sổ tay / nút "?" lệch web: `grep -n "soát sổ tay MANUALS" plan.md`.
- **Đề xuất unslop 20/12 (6 khung):** `docs/anh/unslop-20-12/de-xuat.html` (+ `.png`). **CHỦ SP DUYỆT CẢ 6 khung 20/12** (N292, bản đã vẽ lại) → PR-85 (`prompt-pr85-nhan-trang-thai-bo-con-ngay.md`; session `local_8dc60959-8d62-493c-b7f9-243f6d176bea` đang viết kế hoạch), code sau 75 + 78 + 82 + 84. Lỗi SOS lan sang Vi phạm khi đổi người phụ trách (trigger N223): sửa trong PR-75, có migrate.
- Nút Khôi phục ở Lịch sử vi phạm: **CHỐT 20/12 (N300)** → PR-E (đợt 2). Tài liệu N300 chưa commit.
- **27 câu: CHỐT 20/12 (N295, có bảng chia PR).** Ý nhỏ chưa trình chủ SP vẫn nằm ở mục "Cần thiết / Ngoài luồng" trong mô tả #3220 · #3221 · #3222 · #3223 · #3224 · #3225. Lỗi ngoài phạm vi PTA chưa kiểm: GVCN nhận tin trùng khi TVV báo gộp hai lần (trái N279 ④) · link cũ tới việc đã ghi nhận báo "Không tìm thấy việc." · form Xử lý chọn RP2 mà Tuyến ghi RP1 · Tổng quan Head bấm tên TVV ra "Không tìm thấy giáo viên này".
- **PR-C: cả ba câu 28–30 ĐÃ CHỐT 20/12 (N294)**; bắt đầu code khi PR-79 merge, không còn câu nào chờ chủ SP.
- **Cần kiểm:** Chờ duyệt › Đã xử lý ở 1280 bảng chạm sát mép phải (có vẻ có sẵn) · bấm dòng Meeting ở Lưu trữ ra hồ sơ HV, không ra panel.
- **PTA đã trả lời PR-85 (20/12):** giữ "Quá hạn n ngày" · "Còn n ngày để sửa" → "Sửa được tới {ngày}" · giữ chữ "chưa báo PH" trong câu ở bảng Ý thức (nêu cho chủ SP) · giữ "Xong / Đang làm" ở bước tuyến.
- **PTA chốt thêm cho PR-82 (20/12):** người từng làm bước rồi rời chi nhánh không đọc / bình luận tuyến nữa; dòng theo dõi máy thêm cũ để nguyên.
- **Nâng cấp từ PR-81 (mô tả #3219):** một ô lớp đến cho tất cả HV · dấu "→ lớp mới · tuần" ở bảng lớp cũ · Lịch sử HV ghi lần ra / sửa / huỷ · gộp tin báo PH nhiều HV · "Sắp nhận" ghi tên. Ngoài luồng: tab Cuối khoá của TVV có ô tick không có nút · "Quay lại việc chính" sang tab Vận hành rỗng · Admin mở link việc chính không ra panel · hướng dẫn Admin sai, CX / Lead TVV thiếu mục Chuyển lớp.
- **Nâng cấp từ PR-77 (mô tả #3218):** sửa hạn nhiều lớp một lần · đợt thêm tay bấm ngày để sửa · nhắc ngày quá xa · sửa hạn trong panel Admin · chữ "Hạn" trước ngày. Ngoài luồng: xoá hết chữ một phần vẫn "Xong phần của bạn" · `huongDan/admin.ts` còn "Báo cáo PH đủ" · đợt Tháng 11 tab đỏ mà không ai có việc · đầu panel viết báo cáo hạn quá không đỏ · cột "Chung" chưa có tiếng Anh.
- Danh sách cũ: `grep -n "Việc để sau (1[78]/12" plan.md`.

## Tra nhanh
| Cần | Lệnh |
|---|---|
| Prompt CRM | `grep -n "^| N278 \|prompt CRM, N278" plan.md` · `docs/superpowers/specs/2026-12-18-crm-ra-soat/ke-hoach.md` |
| Nhật ký deploy | `grep -n "ĐÃ DEPLOY 18/12" plan.md` |
| Cách deploy | `DEPLOY_2026-10.md` 15 dòng đầu + memory `deploy` |
| Đợt N273 + dọn | `docs/superpowers/specs/2026-12-18-n273/` (`ke-hoach.md`, `ke-hoach-don.md`, `khop-khac-pr5x/60/61/62/63/64.md`) |
| Luật mới | `grep -n "^| N27[2-9] \|^| N28[0-6] " plan.md` |
| Hướng dẫn | đề bài `docs/superpowers/specs/2026-12-17-huong-dan-cong-viec/de-bai.md` · nút "?" `shared/huongDan/*.ts` · sổ tay `docs/cam-nang/` (sinh lại `sinh.mjs`) |
| Rà toàn web 16/12 | `docs/superpowers/specs/2026-12-16-ra-toan-web/` |
| PR / CI | `gh pr list` |
