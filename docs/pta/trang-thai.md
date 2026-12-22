# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc. Không chép lại luật (plan.md 1.6) — chỉ con trỏ + việc đang dở.

Cập nhật: 22/12 khuya. Main = `f0afb15b1` (Đợt 1–8 đã merge). Web chạy bản deploy 18/12 02:29 (DB `pisatracking-261218`). Lần deploy tới: migrate prN315, prN317, prDot3ViecKhoa, thêm prDot10Han + bảng giờ (Đợt 10), và lệnh `dong-chi-nhanh -- HD` (N330: 9 HV xoá hết, không chuyển ai; chỉ hỏi lại chủ SP ngay trước khi xoá thật). Merge chỉ khi chủ SP duyệt. Luật tới **N339**. **Tuyến giao diện mới (N336, 22/12 khuya):** mọi việc giao diện gọi skill `thiet-ke` đầu tiên; máy + cloud đều có (plugin `thiet-ke` 1.0.2); 21st chờ chủ SP đăng nhập; **mockup Công việc phương án 2 (N337) `thiet-ke/v54/cong-viec-vuot-khung.html`, ảnh `docs/anh/cong-viec-thu-gon-22-12/`: chủ SP ƯNG phần Giáo viên, xin thêm cột mục thu gọn / mở rộng (N338), PTA đã vẽ xong và giữ tệp này, CHỜ DUYỆT bản có cột thu gọn**, duyệt thì làm đợt riêng sau Đợt 9. Tài liệu 22/12 khuya + mockup v51, v52: PR tài liệu #3239, chờ chủ SP bảo gộp.

**ĐANG CHẠY (giao 22/12 khuya, hai session, worktree riêng, Opus 5.5 high):** **Đợt 9** (`2026-12-19-tuyen-vi-pham/ke-hoach-dot-9.md`: N322, N323, N328, N329, N6, ô Thi tuần; session `dot-9` = `local_1c229739-db1e-4140-be4e-3ab3946e2b9a`) · **Đóng Hải Dương** (`2026-12-22-dong-hai-duong/ke-hoach.md`, N330: một lệnh, không giao diện; session `dong-hai-duong` = `local_e9a5941c-91e4-4645-b82d-e22e8e088c0f`; **đã mở PR 3240**, đụng xoá dữ liệu nên PTA phải rà kỹ (K30) trước khi xin gộp, CHƯA rà). **CHỜ Đợt 9 merge:** **Đợt 10** (`2026-12-22-nhac-viec-han/ke-hoach-dot-10.md`, N324–N327; chủ SP duyệt 22/12 khuya, Nhắc việc Cách 2, **hạn mới chỉ áp việc mới**). **Đợt 8 ĐÃ MERGE** (#3238 → `f0afb15b1`), session `dot-3` xong, chưa archive.

Uỷ quyền đêm N320 HẾT. Việc PTA quyết thay: `docs/pta/tong-hop-23-12.md` (chủ SP đã xem ảnh, coi như ưng, trừ ý ở N323). Việc để sau Đợt 7: `grep -n "bấm thử Đợt 7" plan.md`. **CHỦ SP DUYỆT CẢ BỐN đề xuất 22/12 khuya** (N331 + N332, N333, N334, N335). **Thứ tự làm sau Đợt 9:** ① **Đợt 10** sáu việc (`2026-12-22-nhac-viec-han/ke-hoach-dot-10.md`; Việc 5 = N333 hạn chuyển lớp, Việc 6 = N334 Head im lặng) → ② **Đợt Final + MT0** (tuần sau Final mới MT0; `2026-12-22-final-mt0-tuan-11/ke-hoach.md`; phải lên bản trước 04/01, lớp đầu tiên chốt lộ trình tuần đó) → ③ **Đợt 11 · Case khi MT mới còn SOS + gộp việc Case** (N331, N332, `2026-12-22-case-mt-moi-sos/thiet-ke.md`). **CÒN CHỜ:** chủ SP duyệt mockup Chọn PA `thiet-ke/v53/chon-pa.html` (đã bỏ Người dạy, Số buổi khỏi form, đưa sang Kết quả và không bắt buộc, N339) (trước Đợt 11; khuyên cách 1; ảnh `docs/anh/chon-pa-22-12/`) · chị Vi 2 câu (HV vào FT từ tuần 12? trượt cả 4 kỹ năng 50–59 % thì 6 hay 8 buổi?) · gộp PR 3239. 9 HV Hải Dương: xoá hết (N330), đã nhắn session.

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
| PR-84 | N291: ô Bàn giao panel nhiều HV, câu ②–⑤, lỗi cũ chuyển lớp | `prompt-pr84-chuyen-lop-bo-sung.md` | – | **ĐÃ MERGE** 20/12 (#3221 → `4f1d288e8`) theo N290; nhánh đã xoá, đã archive; chủ SP chưa xem ảnh |
| mockup v44 | C–F + N282/N283 (đã nhắn) | `prompt-mockup-v44.md` | `mockup-v44-tuyen-vi-pham-43f40e` `322ab0869` | **ĐÃ MERGE** 20/12 (#3217 → `55a3106a6`), chủ SP duyệt 29 khung; nhánh đã xoá |
| PR-D | N289 khung D1–D6 | `prompt-cdef-chung.md` + `prompt-pr-d…` | – | **ĐÃ MERGE** 20/12 (#3223 → `743fe5046`), chủ SP duyệt "oke PR D và 76"; nhánh đã xoá; session `local_fc2e6dfa-6c67-4c97-9318-1d5c8f56ca99` xong |
| **Đợt 1** = C + F + 88 | N280 ③ ④, N289, N293–N298, N302 | `prompt-pr-c / pr-f / pr88…` | C `pr82-viec-da-giao-775bdf` | **ĐÃ MERGE** 20/12 đêm (#3226 → `8e4026cb7`), chủ SP duyệt "ổn … còn lại ok rồi"; nhánh xa đã xoá. Theo báo cáo C: check EXIT 0, 7883 phép, 0 đỏ (sqld bỏ qua vì máy không có); bấm thử 15 ca, không ca nào chặn. PTA đã soi 14 ảnh + đọc diff phần máy chủ (không chạy lại): không lỗi chặn; không migrate |
| **Đợt 2** = E + 85 + 87 + 89 + 90 | N292, N295, N298, N300–N310 | `prompt-dot-2-chung.md` + `prompt-pr-e / 85 / 87 / 89 / 90` | – | **ĐÃ MERGE** 21/12 ~06:20 (#3227 → `088022347`) theo N311; khớp / khác ở `khop-khac-dot-2.md` |
| N312 ①②③ | Bỏ Huỷ họp, tin Kết quả họp, "Vào lớp" khi khác tuần | – | – | **ĐÃ MERGE** 21/12 (#3228 → `64b5bc1bc`). Chưa thử: CX giữ Kết quả họp; khổ 1280 |
| **N313 + N314** | mô tả một dòng, "Đã thu hồi", lớp cũ, kỹ năng bị huỷ (+ N313 ⑦ giữ nút Dịch) | `ke-hoach-n313.md` | – | **ĐÃ MERGE** 22/12 (#3230 → `37d2801ae`); nhánh xa đã xoá; đã archive |
| **Đợt 5** · Báo cáo PH khổ dọc | N318, N319 | `2026-12-21-phan-hoi-tvv/ke-hoach-dot-5.md` | – | **ĐÃ MERGE** 22/12 (#3231 → `c7e5bb610`); nhánh xa đã xoá; đã archive. Bản mockup cũ chưa commit cất ở scratchpad `v47-cu/` |
| **Đợt 3** = 83 + 86 | N287, N294 ③, N295 ⑮ ⑯, N316, N319 ② | `ke-hoach-dot-3.md` + `prompt-dot-3.md` | session `dot-3` (`local_6675f885-214c-4de8-bc73-999724b6ac32`), worktree riêng | **ĐÃ MERGE** 22/12 (#3235 → `b221931c2`); có migrate `prDot3ViecKhoa`; session làm tiếp Đợt 7 (#3236), Đợt 8 (#3238), đều ĐÃ MERGE |
| **Đợt 4** = PR-91 + N317 ④ ⑥ + "?" | N315, N317, N319 | `2026-12-21-phan-hoi-tvv/ke-hoach-dot-4.md` | – | **ĐÃ MERGE** 22/12 (#3232 → `0eabbe2bc`) sau rebase lên #3230 + check EXIT 0 (8023 phép); nhánh xa đã xoá; 2 migrate prN315, prN317 cho lần deploy tới; đã archive |
| **Đợt 6** = N317 ① ② + lỗi 21/12 | N317, N313 ① | `2026-12-21-phan-hoi-tvv/ke-hoach-dot-6.md` + `prompt-dot-6.md` | – | **ĐÃ MERGE** 22/12 (#3233 `e81803942`, 6b #3234 `26a2d3d0d`), PTA duyệt thay, chủ SP CHƯA xem; đã archive |

- **21/12 khuya:** chủ SP "lên plan rồi bắt đầu làm việc" → N319 (mockup v47 duyệt, câu 4 vào Đợt 3, không chạy cloud N313). Viết kế hoạch Đợt 4 + Đợt 5, mở session `dot-4`, `dot-5`. Chạy cùng lúc: `n313-n314`, `dot-4`, `dot-5` (check xếp theo RAM).
- **21/12 tối:** mở session máy `n313-n314` (`local_48512752-4712-47bb-aa13-d82c2d68af55`, worktree nhánh `claude/n313-n314-ky-nang-huy-2fcb7d`) và `bam-thu-3228` (`local_1da45abe-52c6-453f-b7ec-c1e8d9ea9d69`): CẢ HAI dừng ngay vì hết lượt tuần (mở lại sau 20h). Sau 20h: `bam-thu-3228` xong, ĐÃ ARCHIVE (N312 đạt; lỗi K9 khổ 1280 + 2 chỗ chữ → `ke-hoach-dot-3.md` Việc 12). PTA đã giải thích SAI câu 4 Đợt 3 (hai ý đúng: bỏ "Thêm việc con" trong ⋯ panel; một tên cho việc họp) → phải nói lại chủ SP. N317 (6 ý TVV + Admin) đã kiểm code, đề xuất thứ tự chưa duyệt.

- 88: chủ SP chốt người dạy cả lớp cũ lẫn lớp đến giữ HAI tin. Còn lại: GVCN lớp đến vẫn bình luận được ở việc / Case của HV (như GV lớp cũ); trần câu SQL xoá HV 104 → 105.
- **21/12 chiều:** mockup v46 chủ SP DUYỆT → N313 (khung 5 không làm); hai lời kèm ảnh về kỹ năng bị huỷ → N314. Session `bo-huy-hop` (`local_0c6232f5-00ca-41e0-ada3-b853e45c79e6`), `mockup-v46` (`local_2b9b1791-5bd7-4bf4-9770-dadf7263826a`) xong, ĐÃ ARCHIVE 21/12 (chủ SP bảo).
- **Rà H** (`local_4d2f0774…`, chủ SP mở, worktree `ra-h`; đề bài `docs/superpowers/specs/2026-12-19-ra-h/prompt.md`): dừng giữa chừng, chưa báo cáo. Báo cáo về → lỗi trùng gom vào PR tương ứng, còn lại vào Việc để sau.
- Luật 1.6 theo PR-70: N1, N61 đã ghi "N278 18/12 sửa"; kiểm thêm N204 ⑤, N105, N92 khi rà.
- PTA tự làm: sinh lại PDF sổ tay (`node docs/cam-nang/sinh.mjs <gốc> docs/cam-nang` rồi in Chrome). Sổ tay MANUALS bản sửa hạn: `D:\Download\Claude stuff\Pisa tracking web\MANUALS\ban-sua-han\`.

## Việc kế tiếp khác
- Giữ DB 261211 ~1 tuần làm đường lùi rồi xoá; DB `-demo` chưa migrate.
- QL đặt điểm đầu vào 1 lộ trình FT (migrate PR-LC nhắc).

## Việc để sau (chưa giao)
- **PR riêng sau PR-C (lỗi có sẵn, PTA quyết 20/12):** đợt vi phạm mới mở ra đã có sẵn Mô tả của đợt trước khi chữ được gõ lúc việc Xử lý còn mở (`viec_mo_ta`, một dòng mỗi HV). Hướng sửa: chuyển chữ sang lần xử lý rồi mới dọn; có ghi ở kế hoạch PR-C.
- **Từ đợt 1 (20/12):** nhãn "Chờ GV sửa" lặp 4 chỗ (→ PR-85) · Tuyến dài che bước xếp lịch · form Xử lý 5 nút chân · panel gộp "Meeting CX/GĐCN · 2 HV" rỗng khi gõ tay địa chỉ · "Đã hoàn thành" thiếu lần xử lý tự nguyện (hai ý cuối có sẵn ở main) · cảnh báo key trùng ở bảng Tiến độ trên lớp. PTA tự kiểm: cây việc tay ba tầng; GVCN hạ bậc RP2 → RP1 không qua Head duyệt có đúng N1 không.
- **Đợt 2 nhận thêm từ #3226 (ý có dấu → đã vào đề bài 20/12 đêm, cả "Sắp nhận", "Thôi", tên bậc BPXL, "đã xử lý hoặc tự đóng").** Cần thiết: "Sắp nhận 1 HV" ở hồ sơ lớp không ghi tên, không mở được hồ sơ · TVV nhận mỗi HV một tin khi chuyển nhiều HV (đề xuất gộp → 87) · người phải bàn giao (GVCN lớp nguồn, BPXL) không có chuông (→ 87) · màn "Chờ Head duyệt" của lần xử lý khác khuôn chung (→ E) · dòng Công việc của Xếp lịch họp vi phạm vẫn gửi tên bậc cho BPXL (`contextLabel`, `dongViecGiao`), trái N293; chưa kiểm có hiện trên màn không · Công việc ghi "Trao đổi với PH · Meeting CX/GĐCN", panel và Đã hoàn thành chỉ ghi "Trao đổi với PH" (→ 85). Nâng cấp: form Xử lý có "Thôi" và "Đóng" gần nghĩa · "Yêu cầu này đã xử lý hoặc tự đóng" → "Đã duyệt" · việc xử lý vi phạm nhiều tên · nút "Khôi phục" khó hiểu · việc giao tay: dòng thiếu tên HV, tên HV không bấm được, việc 3 ngày ghi "Dài hạn" · Head không có tin khi TVV mở lại việc · panel xem lần cũ còn kiểu cũ. Ngoài luồng: GVCN lớp đến bấm tên lớp cũ ra "Không có quyền" · Tuyến ghi 1–2 vi phạm mà nút lưu ghi 3 (đếm cả nhắc nhở, ghi nhận) · form chuyển lớp không nói ai quyết định. Chưa bấm tay: tab Vận hành của GVCN lớp nguồn, dải "Head từ chối" bố cục mới, huỷ / khôi phục lệnh chuyển lớp, dòng mặc định khi huỷ họp, số vi phạm ở thẻ Chờ duyệt.
- Test › Quá hạn chấm "0 bài" (`KhoiNo.tsx`) — chủ SP: chưa vội.
- Tốc độ: d1 1242 câu `/my-work` (cần log máy thật) · `/my-work` GV 30 N+1.
- PR-62 "Cần thiết" còn lại, PTA chưa đề xuất: ô Theo dõi panel nhóm chỉ gắn Case HV đang chọn (`CaseLo.tsx`) · số đếm lệch đầu trang / Công việc / Nhắc việc.
- Không tái hiện (cần ảnh / tài khoản): chip tên xuống dòng · PA đang chạy lệch người · Đang theo dõi › Vận hành TVV việc tay xong vẫn ở nhóm đang làm.
- PR chữ sổ tay / nút "?" lệch web: `grep -n "soát sổ tay MANUALS" plan.md`.
- **Đề xuất unslop 20/12 (6 khung):** `docs/anh/unslop-20-12/de-xuat.html` (+ `.png`). **CHỦ SP DUYỆT CẢ 6 khung 20/12** (N292, bản đã vẽ lại) → PR-85 (`prompt-pr85-nhan-trang-thai-bo-con-ngay.md`; session `local_8dc60959-8d62-493c-b7f9-243f6d176bea` đang viết kế hoạch), code sau 75 + 78 + 82 + 84. Lỗi SOS lan sang Vi phạm khi đổi người phụ trách (trigger N223): sửa trong PR-75, có migrate.
- **27 câu: CHỐT 20/12 (N295, có bảng chia PR).** Ý nhỏ chưa trình chủ SP vẫn nằm ở mục "Cần thiết / Ngoài luồng" trong mô tả #3220 · #3221 · #3222 · #3223 · #3224 · #3225. Lỗi ngoài phạm vi PTA chưa kiểm: GVCN nhận tin trùng khi TVV báo gộp hai lần (trái N279 ④) · link cũ tới việc đã ghi nhận báo "Không tìm thấy việc." · form Xử lý chọn RP2 mà Tuyến ghi RP1 · Tổng quan Head bấm tên TVV ra "Không tìm thấy giáo viên này".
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
