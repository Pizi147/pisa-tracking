# Báo cáo sắp xếp luật + bộ nhớ (nháp, 16/12)

**Đã làm:**
- Chỉ ghi trong thư mục `sap-xep\`, không sửa tệp thật nào. Không đổi luật nào.
- `so-tay.md`: 150 luật, chia nhóm A–H.
- `memory-moi\`: 36 tệp bộ nhớ + `MEMORY.md` mới, gom từ 82 tệp cũ.
- `luu-tru.md`: chép nguyên văn 14 tệp cũ. Trong đó 3 tệp bỏ hẳn, 11 tệp có phần đã cũ hoặc đã bị thay.

**Khi áp dụng (việc của PTA):**
- Chép `so-tay.md` sang `docs/pta/so-tay.md` (đúng như trang-thai ghi).
- Thay thư mục bộ nhớ bằng `memory-moi\`.
- Đặt `luu-tru.md` vào thư mục bộ nhớ hoặc `docs/pta/`.
- Sửa các câu trong CLAUDE.md / plan.md / DESIGN.md được nêu ở mục 2 sau khi chủ SP quyết.

## 1. Tệp cũ → tệp mới / lưu trữ (đủ 83 tệp)

| # | Tệp cũ | Đi đâu | Ghi chú |
|---|---|---|---|
| 1 | MEMORY.md | `MEMORY.md` (viết lại) | chia 7 nhóm, 36 dòng |
| 2 | anh-truoc-commit-truoc | `git-an-toan` mục 4 |  |
| 3 | archive-khi-xong | `don-dep` mục 1 |  |
| 4 | bam-mockup-danh-gia-khach-quan | `nang-cap-khong-bat-chuoc` mục 3 | + lưu trữ (bối cảnh 20/10 đã xong) |
| 5 | bo-chu-thich | `it-chu-it-ky-hieu` mục 2, 4 | + lưu trữ (phần ⓘ bị L15 thay) |
| 6 | bo-mui-ten-cheo | `it-chu-it-ky-hieu` mục 5 |  |
| 7 | cach-deploy | `deploy` mục 2 | + lưu trữ (nhật ký deploy cũ) |
| 8 | case-mot-tuyen | `case-mot-tuyen` mục 1 | giữ tên, gộp thêm |
| 9 | case-pa-bam-thang | `case-mot-tuyen` mục 2 | ý "bấm thẳng" cũng ở `don-gian-it-thao-tac` |
| 10 | chay-qua-dem-mo-session | `giao-viec-session` mục 2 |  |
| 11 | check-it-khi-merge | `check-day-du` mục 1, 4, 5 | + lưu trữ (28/10, ô check-3) |
| 12 | chi-muc-doi-thu-tu | `toc-do-compute` mục 2 |  |
| 13 | chu-dong-giao-tiep | `giao-viec-session` mục 1 |  |
| 14 | chuyen-giao-lms | `lms-chuyen-giao` mục 1, 2 |  |
| 15 | cong-chat-luong-mockup | `mockup-quy-trinh` mục 4 | + lưu trữ (dòng 27/10) |
| 16 | cot-can-doi-het-be-ngang | `soi-anh-chi-tiet` mục 1 |  |
| 17 | dau-nhin-thay-chu-trang-thai | `dau-nhin-thay-chu-trang-thai` | giữ tên |
| 18 | deploy-khi-bao | `deploy` mục 1 |  |
| 19 | doc-ket-qua-check-du | `check-day-du` mục 2 |  |
| 20 | don-worktree-sau-giao-viec | `don-dep` mục 2 |  |
| 21 | dua-anh-va-nut-duyet-ngay | `dua-anh-va-nut-duyet-ngay` | giữ tên |
| 22 | feedback-don-gian-hoa | `don-gian-it-thao-tac` mục 1 |  |
| 23 | feedback-khong-khoa-cung | `khong-khoa-cung` mục 1, 2 | + lưu trữ (toast 8–10 s, web-design-guidelines) |
| 24 | feedback-loc-tien-trinh-theo-worktree | `don-dep` mục 3 |  |
| 25 | feedback-ngan-gon | `chu-sp` (phần chat) + `it-chu-it-ky-hieu` mục 1 | bỏ link chết `test-mt-review-0510` |
| 26 | feedback-planning-tu-merge | `merge-pr` mục 1, 2 | + lưu trữ (uỷ quyền từng đêm 28/10–07/11) |
| 27 | feedback-prompt-sau-merge | `giao-viec-session` mục 4 |  |
| 28 | ghi-model-effort | `ghi-model-effort` | giữ tên |
| 29 | ghi-ngay-yeu-cau | `ghi-ngay-yeu-cau` mục 1 | giữ tên, gộp thêm |
| 30 | gioi-han-thoi-gian-buoc | `gioi-han-thoi-gian-buoc` | giữ tên |
| 31 | goi-lms-thu-muc | `lms-cach-lam` mục 4 |  |
| 32 | gop-commit-rebase-truoc | `git-an-toan` mục 1 |  |
| 33 | gui-loi-ra-den-session | `gui-loi-ra-den-session` | giữ tên |
| 34 | it-bo-loc-bam-la-sua | `don-gian-it-thao-tac` mục 3 |  |
| 35 | khong-commit-anh | `duyet-pr-giao-dien` mục 3 |  |
| 36 | khong-nut-huy-sua | `khong-khoa-cung` mục 3 |  |
| 37 | khong-wip-commit-worktree-con | `worktree-session-con` mục 2 |  |
| 38 | khung-viec-mot-kieu | `panel-viec` mục 2 |  |
| 39 | kiem-tren-ban-chep-that | `kiem-tren-ban-chep-that` | giữ tên, type → reference |
| 40 | lms-giao-dien-ket-hop | `lms-quyet-dinh` mục 1 |  |
| 41 | lms-hop-0712-quyet-dinh | `lms-quyet-dinh` mục 2 |  |
| 42 | lms-plan-giao-session-con | `lms-cach-lam` mục 1 |  |
| 43 | lms-session-rieng | `lms-cach-lam` mục 2 | ngoại lệ cũng ghi ở `don-dep` |
| 44 | lms-tai-khoan-demo | `lms-cach-lam` mục 3 |  |
| 45 | lms-tvv-giu-thong-tin-ph | `lms-quyet-dinh` mục 3 |  |
| 46 | luat-nhan-xet-mo-ta-case | `luat-nghiep-vu-hay-quen` mục 2 |  |
| 47 | luong-qua-dem | `chay-qua-dem` + `don-dep` + `check-day-du` | + lưu trữ (ô pisa-slot, check-3) |
| 48 | ma-tran-panel-viec | `panel-viec` mục 3, 4 |  |
| 49 | merge-khong-delete-branch | `merge-pr` mục 3 |  |
| 50 | mockup-moi-theo-luat-moi | `mockup-quy-trinh` mục 2 |  |
| 51 | mockup-nen-dung-web | `mockup-quy-trinh` mục 1 | ý "dd/mm/yy, trường tách rõ" ở `it-chu-it-ky-hieu` mục 7 |
| 52 | mot-worktree-mot-session | `worktree-session-con` mục 1 |  |
| 53 | nang-cap-khong-bat-chuoc | `nang-cap-khong-bat-chuoc` mục 1, 2 | giữ tên + lưu trữ (dòng 27/10) |
| 54 | noi-tieng-viet | `chu-sp` |  |
| 55 | panel-viec-mot-khung | `panel-viec` mục 1 |  |
| 56 | phong-worktree-anh-cap | `phong-worktree-anh-cap` | giữ tên, type → reference |
| 57 | plan-md-giu-lf | `git-an-toan` mục 3 |  |
| 58 | pr-tren-cloud | LƯU TRỮ (bỏ cả tệp) | cloud 22/10 đã thôi; trang-thai "Không đẩy sang cloud" |
| 59 | pr-xep-chong-doi-base | `merge-pr` mục 4 |  |
| 60 | pr-xoa-nham-tep-cu | `git-an-toan` mục 2 |  |
| 61 | prmulter-node-modules-cu | `prmulter-node-modules-cu` | giữ tên, type → reference |
| 62 | progress-sang-lms | `lms-chuyen-giao` mục 3 |  |
| 63 | prompt-session-moi | `giao-viec-session` mục 3 | + lưu trữ (chủ SP dán prompt) |
| 64 | pta-overhaul-tu-giao-mockup | LƯU TRỮ (bỏ cả tệp) | ý còn dùng → `ten-va-vai-session`, `giao-viec-session` |
| 65 | pta-ra-mockup-theo-yeu-cau | `mockup-quy-trinh` mục 3 | + lưu trữ (ui-ux-pro-max) |
| 66 | quan-ly-vs-quan-tri | `luat-nghiep-vu-hay-quen` mục 5 | ý "ít nút" ở `don-gian-it-thao-tac` mục 2 |
| 67 | quy-che-lop-thuong | `quy-che-lop-thuong` | giữ tên |
| 68 | ra-panel-ca-man | `panel-viec` mục 5 |  |
| 69 | ram-mot-check | `check-day-du` mục 3 |  |
| 70 | skill-ui-uu-tien | `skill-ui-uu-tien` | giữ tên |
| 71 | soi-nut-x-ba-cham | `soi-anh-chi-tiet` mục 2 |  |
| 72 | ten-session-planning | `ten-va-vai-session` |  |
| 73 | thi-that-la-ket-thuc | `luat-nghiep-vu-hay-quen` mục 1 |  |
| 74 | tu-don-tep-tam | `don-dep` mục 4 |  |
| 75 | tu-duyet-dem-hong | `duyet-pr-giao-dien` mục 1 |  |
| 76 | turso-doc-it | `toc-do-compute` mục 1 |  |
| 77 | tutor-hoan-tuan-sau | LƯU TRỮ (bỏ cả tệp) | vai PTA Tutor 19/11; luật Tutor ở plan.md N54 |
| 78 | tuyen-chua-sinh-viec | `luat-nghiep-vu-hay-quen` mục 3 |  |
| 79 | ux-hang-dau | `ux-hang-dau` | giữ tên |
| 80 | vang-khong-xep-lai | `luat-nghiep-vu-hay-quen` mục 4 |  |
| 81 | viec-chinh-khong-viec-cha | `it-chu-it-ky-hieu` mục 6 |  |
| 82 | xau-thi-sua-luon | `soi-anh-chi-tiet` mục 3 |  |
| 83 | xm-pr-rieng-vao-backlog | `ghi-ngay-yeu-cau` mục 2 |  |

**Phân loại lại:** `chu-sp` = user · `deploy`, `lms-*` = project · `kiem-tren-ban-chep-that`, `phong-worktree-anh-cap`, `prmulter-node-modules-cu`, `luat-nghiep-vu-hay-quen`, `quy-che-lop-thuong` = reference · các tệp còn lại = feedback. Các link `[[…]]` đều trỏ tới tệp có trong `memory-moi\` (đã kiểm). Link cũ hỏng `[[test-mt-review-0510]]`, `[[planning-tu-merge]]` đã bỏ.

## 2. Mâu thuẫn — cần chủ SP / PTA quyết (luật mới hơn về cùng điều thì thắng)

Mã [MT n] dùng trong `so-tay.md`.

1. **Số check chạy song song.**
   - Bên A: CLAUDE.md "chạy song song TỐI ĐA 3 lần" (07/10).
   - Bên B: `ram-mot-check` (03/12: ban ngày cả máy 1 check; 17/12: 2 check khi RAM trống ≥ 2 GB) và trang-thai "≤ 2 song song khi RAM ≥ 2 GB".
   - Đề xuất: theo 17/12; 3 check chỉ khi máy rảnh / qua đêm. Sửa câu trong CLAUDE.md mục "Bộ nhớ khi chạy kiểm".
2. **Cách ghi hạn.**
   - Bên A: CLAUDE.md 30/09 ("ngày chỉ cho hạn cụ thể"), DESIGN V8 (`hạn 28/10`), NH4 22–24/11 ("ngày luôn dd/mm/yyyy").
   - Bên B: `mockup-nen-dung-web` 12/12 ("hạn luôn dd/mm/yy").
   - Đề xuất: lấy 12/12; sửa NH4 thành dd/mm/yy.
3. **Bề rộng panel việc.**
   - Bên A: DESIGN NH10 ("Panel việc: MỘT khung 720 px").
   - Bên B: N101 / N111 01/12 ("60 % bề ngang", thay XM-4).
   - Đề xuất: 60 %; sửa NH10.
4. **ⓘ.**
   - Bên A: DESIGN V6 ("→ dấu ? hoặc ⓘ"), NH5 ("luật vào ⓘ"), N30 ("ⓘ khi cần"), N126 ⑲ 02/12 ("nút mờ + ⓘ"), `bo-chu-thich` 07/11.
   - Bên B: L15 07/12 (không ⓘ trong panel; trợ giúp = "?" đầu trang — G6 và CLAUDE.md đã sửa).
   - Đề xuất: L15; gạch V6 / NH5 phần ⓘ.
5. **Trang đầu của vai.**
   - Bên A: CLAUDE.md "việc của tôi ở trang đầu vai" (= G3, đã gạch trong DESIGN), V10 (trang đầu = Tổng quan).
   - Bên B: N44 13–14/11 (GV / TVV vào thẳng Công việc).
   - Đề xuất: N44; sửa câu trong CLAUDE.md "Overhaul 21/10" và V10.
6. **Ai bấm merge.**
   - Bên A:
     - plan 1.1: "Không tự merge… Chủ sản phẩm chỉ merge khi planning nói merge được";
     - plan 1.5 bẫy 8: chủ SP merge;
     - `feedback-planning-tu-merge` 08/10: PTA tự merge PR nhỏ.
   - Bên B: 06/11 khuya (chủ SP ở máy thì hỏi), N126 02/12 (bỏ tự duyệt PR giao diện), trang-thai 16/12 (PR session con cần chủ SP "Merge #…"; đêm được uỷ quyền thì tự merge).
   - Đề xuất: theo trang-thai; sửa plan 1.1 và 1.5 bẫy 8.
   - **Hỏi chủ SP:** PR tài liệu / PR nhỏ không đổi hành vi có được PTA tự merge ban ngày không? (06/11 khuya cho phép, trang-thai chưa nói.) → **Chủ SP 16/12: theo đề xuất.**
7. **Bấm thử và ảnh.**
   - Bên A: plan 1.2 bước 4 (bấm thử MỘT lần, thường QL + một GV; ảnh 1440 tối + 375 sáng); plan 1.3 (planning chỉ đọc diff + ảnh, không bấm thử).
   - Bên B: N126 02/12 + `tu-duyet-dem-hong` + `ma-tran-panel-viec` 17/12 (bấm thử Playwright từng loại việc theo từng vai kể cả QT; ảnh cả màn 1440 / 1280 / 375; ma trận cho panel); CLAUDE.md "1440 + 375, tối".
   - Đề xuất: N126 cho PR giao diện; sửa plan 1.2 bước 4 và 1.3.
8. **Skill rà giao diện.**
   - Bên A: plan 1.2 bước 5 ("`/impeccable audit` + `/web-design-guidelines`"), `feedback-khong-khoa-cung` 06/11 (web-design-guidelines), `pta-ra-mockup-theo-yeu-cau` 03/11 (ui-ux-pro-max).
   - Bên B: `skill-ui-uu-tien` 02/12 + CLAUDE.md (cấm cả hai; Intent + impeccable).
   - Đề xuất: 02/12; sửa plan 1.2 bước 5.
9. **`polish`.**
   - Bên A: plan 1.3b ("KHÔNG `polish`", trừ PR làm lại màn).
   - Bên B: CLAUDE.md + `skill-ui-uu-tien` ("`layout` / `polish` lúc dựng" cho mọi PR giao diện).
   - **Hỏi chủ SP:** PR sửa nhỏ có chạy `polish` không? Đề xuất: chỉ PR làm lại màn (giữ 1.3b, tiết kiệm token). → **Chủ SP 16/12: theo đề xuất.**
10. **Dòng đọc Turso.**
    - Bên A: bảng plan 1.4 dòng "Dòng đọc Turso (30/10)" (giữ < 450 triệu / tháng, cảnh báo chủ SP).
    - Bên B: `turso-doc-it` 23/11 + CLAUDE.md "Tốc độ + compute" (không lo dòng đọc).
    - Đề xuất: 23/11; gạch dòng đó ở plan 1.4.
11. **Sau khi lưu.**
    - Bên A: `feedback-khong-khoa-cung` 21/10 (Hoàn tác 8–10 s), V12 ("Lưu · bài tiếp ›", "Lưu · đóng"), V20 ("✓ Đã thêm PA · Hoàn tác" 10 giây), G5 bậc 1 ("Hoàn tác 10 s").
    - Bên B: 13/11 ("bấm lưu là lưu") và `khong-nut-huy-sua` 07/12 ("✓ Đã lưu · Hoàn tác" tại chỗ, không toast, không Huỷ sửa, không đóng ô).
    - Đề xuất: 07/12 cho ô lưu ngay; Hoàn tác giữ cho xoá / bỏ / đổi trạng thái. Hỏi PTA: chân lưu "Lưu · bài tiếp ›" ở hộp chấm điểm (V12) còn giữ không.
12. **Cổng ≥ 90 % KHỚP.**
    - Bên A: CLAUDE.md, plan 1.3 (≥ 90 % là cổng merge).
    - Bên B: `nang-cap-khong-bat-chuoc` 27/10 ("% chỉ tham khảo"), bị 28/10 thay một phần; `pta-ra-mockup-theo-yeu-cau` ("điểm cao ≠ đúng ý"); N126 (tự duyệt bằng ≥ 90 % đã gây hỏng).
    - Đề xuất: giữ 90 % làm mức sàn, nhưng luôn kèm rà theo vai + bấm thử. Không phải đổi luật, chỉ ghi rõ.
13. **Mở session mới.**
    - Bên A: `prompt-session-moi` 30/10 (PTA viết prompt để chủ SP dán).
    - Bên B: `ghi-model-effort` 01/12 và `chu-dong-giao-tiep` 16/12 (PTA tự `start_session`).
    - Đề xuất: PTA tự mở; chỉ đưa prompt để dán khi không mở được.
14. **Prompt phụ thuộc PR khác.**
    - Bên A: `feedback-prompt-sau-merge` 15/10 (giữ prompt tới khi PR nền merge).
    - Bên B: `chay-qua-dem-mo-session` 27/10 và `luong-qua-dem` (qua đêm mở trước, dặn chờ).
    - Đề xuất: ban ngày theo 15/10, qua đêm mở trước. Không thật sự trái nhau, chỉ ghi rõ.
15. **Check lúc merge.**
    - Bên A: `check-it-khi-merge` 31/10 (PTA chạy check-3 khi merge đợt).
    - Bên B: 16/11 (merge thẳng rồi MỘT check trên main); trang-thai ("session đưa lên origin/main trước check = check chung").
    - Đề xuất: theo trang-thai; còn hỏi có cần một check trên main sau loạt merge không.
16. **Cách sửa plan.md.**
    - Bên A: `plan-md-giu-lf` ("sửa bằng Edit tool, không ghi thô Python").
    - Bên B: trang-thai "Ghi chép PTA" ("script Python UTF-8 `newline=''`").
    - Đề xuất: Edit tool. Nếu buộc dùng script thì ghi LF thuần; luôn chạy `--numstat`. Sửa dòng trong trang-thai.
17. **Chữ "Quá hạn n ngày".**
    - Bên A: V22 14/11 ("chữ 'Quá hạn 1 ngày'… vẫn nói nghĩa nên không chỉ dựa vào màu").
    - Bên B: NH4 24/11 ("không chữ 'quá hạn n ngày'", chỉ tô màu chữ).
    - Thêm vào đó: CLAUDE.md có luật "trạng thái không chỉ phân biệt bằng màu".
    - **Hỏi chủ SP.** Đề xuất: theo NH4 (mới hơn), còn số "m quá hạn" ở đầu nhóm là chữ đi kèm màu. → **Chủ SP 16/12: theo đề xuất** (quá hạn thêm ⚠).
18. **Ô giữ chỗ `pisa-slot`.**
    - Bên A: `luong-qua-dem` 21–28/10 (mkdir check-1..3, CACH-DUNG.txt).
    - Bên B: trang-thai ("xin lượt check qua PTA").
    - **Hỏi:** còn dùng ô không? Nếu không thì bỏ hẳn (bản cũ đã ở lưu trữ). → **Chủ SP 16/12: theo đề xuất.**
19. **Gộp main vào nhánh.**
    - Bên A: `gop-commit-rebase-truoc` (rebase + reset --soft, cần force-push).
    - Bên B: trang-thai ("Session con bị máy chặn force-push → gộp main bằng merge (không rebase)").
    - Đề xuất: session con gộp bằng merge; rebase + gộp commit chỉ khi được force-push.
20. **Gửi lỗi rà.**
    - Bên A: plan 1.3 ("planning soạn tin nhắn sửa để chủ sản phẩm dán vào session code").
    - Bên B: `gui-loi-ra-den-session` 02/12 (PTA tự gửi session chủ tệp).
    - Đề xuất: 02/12; sửa plan 1.3.
21. **Thang chữ.**
    - Bên A: DESIGN G13 (12 · 13 · 14 · 15 · 17 · 22 · 28), V16 (tiêu đề trang 22 / 700).
    - Bên B: NH2 22/11 (12 · 13 · 14 · 16 · 20 · 26; tiêu đề trang 20).
    - Đề xuất: NH2 (DESIGN đã ghi NH thắng); gạch G13 / V16 cho khỏi nhầm.
22. **Cách chạy check.**
    - Bên A: plan 1.2 bước 4 ("một lần một lúc, foreground").
    - Bên B: `gioi-han-thoi-gian-buoc` 02/12 ("check chạy nền chờ thông báo", timeout từng bước).
    - Đề xuất: chạy nền + timeout; sửa plan 1.2.

**Ghi chú — trông giống mâu thuẫn nhưng không phải:**
- Commit WIP do chính session code làm (plan 1.3c) khác với việc PTA commit hộ session con (cấm, 13/12).
- L42 ẩn SĐT phụ huynh chỉ áp ở Tracking, không áp LMS.
- G13 ↔ NH2 và V18 ↔ NH10: luật NH mới hơn đã ghi "thắng".
- N113 chỉ chỉnh cách hiện nút của N100.
- plan 1.5 bẫy 3 ("luôn mở PR thẳng vào main") khớp với cách xếp nhánh chồng (`mot-worktree-mot-session`): PR vẫn mở vào main, chỉ nhánh là chồng lên nhau.
- 07/12 "Tracking chỉ sửa lỗi, còn lại ghi luật LMS" đã bị chính chủ SP thay ngày 09/12 ("làm nốt ở Tracking"), tệp mới ghi cả hai.

## 3. Top 15 luật hay bị vi phạm (theo dấu vết trong bộ nhớ)

| # | Luật (mã sổ tay) | Dấu hiệu bị nhắc lại |
|---|---|---|
| 1 | Cột cân hết bề ngang (B31, C14) | 24/11 "nói rất nhiều rồi"; 08/12 PTA lại để lọt dù đã xem ảnh |
| 2 | Panel việc một khung, xong / đóng vẫn nguyên, không màn rỗng (B37) | N251 16/12 "nói bao nhiêu lần"; N238, N185 |
| 3 | Việc con có "Quay lại việc chính" + khối Tuyến; rà bằng ma trận (B39, C12) | N212 12/12; N242 17/12 "đã bảo làm kĩ" |
| 4 | UX nhìn từ từng vai (B1) | 17/12 chủ SP viết hoa cả câu |
| 5 | Bấm thử theo vai, không tự duyệt bằng ảnh tĩnh; ảnh cả màn (C11, C13) | 02/12 "deploy thì hỏng hết à?"; 24/11 "sao duyệt được" |
| 6 | Ghi ngay yêu cầu; [XM] vào Việc để sau (F4) | 30/10 "liên tục sót"; 28/10 tab Ý thức bị sót |
| 7 | Ít chữ, không chú thích, không dòng lặp (B17–B19) | 05/10; 27/10 "QUÁ THỪA THÃI"; 07/11; 12/12 |
| 8 | Bấm thẳng là sửa, không thêm nút, không ⋯ một mục (B7) | 06/11 "SỬA LẠI HẾT CHO TÔI"; N97 30/11 |
| 9 | Hình ảnh theo sát mockup, giữ tính năng cũ (C8, C9) | 20/10; 22/10; 28/10 "nửa mùa" |
| 10 | Soi ✕ / ⋯ / chip tràn / chữ xuống dòng; xấu thì sửa luôn (C14, C15) | 14/11; 15/11; 20/11 "sao nhìn kì thế mà không sửa" |
| 11 | Tra bảng luật, không viết theo trí nhớ, không tự thêm luật (A1, A3) | N8 "bạn quên hả?"; thi thật bị gắt 2 lần; vắng "nói bao nhiêu lần"; N207; mockup v34 |
| 12 | Đọc check đến hết, chỉ báo đạt khi EXIT 0 (D10) | 05/11 merge khi EXIT 1; 26/11 báo sai |
| 13 | Merge không `--delete-branch`, nối `&&` + kiểm MERGED (E5) | 06/12; lặp 2 lần ngày 08/12 |
| 14 | Soi `--stat` / `--numstat`, plan.md giữ LF, rebase trước khi gộp commit (D7, D8, D23) | 15/11; 19/11; 3 lần ngày 02–03/12; 09/12 |
| 15 | RAM: một check khi chủ SP ở máy; timeout mỗi bước (D11, D14) | 03/12 RAM còn 0,2 GB; 02/12 treo 35 phút |

Dự phòng (cũng bị nhắc): đưa ảnh + nút duyệt ngay (F5, 21/11) · tiếng Việt (F1, 05/10) · dấu nhìn thay chữ (B23, 30/11) · xoá nhầm worktree (F12, 29/10, 07/11, 06/12).
