# PISA Tracking — luật mặc định cho mọi session Claude

Tệp này tự nạp vào mọi session của repo (planning, code, worktree). Nó chỉ giữ **luật cứng**. Luật đầy đủ nằm ở **`docs/pta/so-tay.md`**
(A nghiệp vụ · B UX · C mockup / PR giao diện · D code / check / RAM · E merge / deploy · F làm việc với chủ SP · G bẫy kỹ thuật · H LMS; mỗi luật có mã).
Đọc nhóm liên quan trong sổ tay trước khi làm; prompt và mô tả PR ghi mã luật áp dụng. Kế hoạch: `plan.md` (luật nghiệp vụ ở bảng 1.6) · `CODE_MAP.md` · đặc tả `docs/superpowers/specs/`.

**Sau compact / session mới:** đọc `docs/pta/trang-thai.md` (planning) hoặc `ban-giao-<tên>.md` của đợt (code) TRƯỚC khi làm (`plan.md` 1.3c).

## Khi các nguồn mâu thuẫn (chủ SP 20–21/10)
1. Luật nghiệp vụ đã chốt (`plan.md` 1.6) + quyết định chủ SP (**lời mới hơn thắng** lời cũ về cùng điều) + phần nghiệp vụ, quyền, chống mất dữ liệu của `thiet-ke/PISA-Rulebook-2026-09-19.md`.
2. Khung mockup đã duyệt trong `thiet-ke/` thắng kế hoạch, đặc tả, `DESIGN.md` và luật giao diện cũ hơn ngày duyệt (trừ mục 1); quyết định mới trái khung → sửa mockup.
3. Kế hoạch PR, đặc tả, `DESIGN.md` (mục "Luật V5" mới nhất, rồi "Luật 21/10"), sổ tay.
4. Skill. Skill gợi ý trái mục 1–3 thì không tự làm: ghi vào báo cáo để chủ SP quyết.

## Một việc đi thế nào (chủ SP duyệt 25/12, N482 · bảng skill từng bước: sổ tay F24)
Nói một câu việc thuộc loại nào rồi mới làm.
- **Nhỏ** (không đổi bố cục, không đụng mục "Phải hỏi"): tự duyệt → làm → kiểm tệp vừa sửa → báo một dòng.
- **Lỗi** (chạy sai so với luật đã có): `superpowers:systematic-debugging` tìm nguyên nhân gốc → phép kiểm đỏ trước → sửa → kiểm.
- **Lớn** (màn / luồng mới, đổi bố cục, luật mới, nhiều phần): `superpowers:brainstorming` → nghĩ UX theo vai, xem mẫu thật → mockup → máy kiểm + critique + unslop → **ba vai soi (C23)** → chủ SP duyệt → `superpowers:writing-plans`, chia việc → session con làm → rà từng phần → xong mọi đợt mới bấm thử (K13) → gộp → dọn phiên, ghi bài học.
- **Phải hỏi chủ SP, dù nhỏ:** đổi luật · đổi ai được xem hoặc sửa gì · xoá / chuyển dữ liệu thật · màn mới, đổi bố cục · deploy · tốn tiền.

## Luật cứng (K) — mọi session, không ngoại lệ
**Nghiệp vụ và UX**
- **K1** Tra bảng `plan.md` 1.6 (`grep -n "^| N" plan.md`) trước khi viết luật vào plan / prompt / mockup / code; không viết theo trí nhớ, không tự thêm luật hay điều kiện chặn, không tự đổi luật. Overhaul 21/10: 5 luật (luật 4 bản sửa 21/10) + việc TVV + S chéo theo kỹ năng hồ sơ GV, mỗi luật một dòng ở 1.6 (A1–A4).
- **K2** UX hàng đầu: mọi thiết kế, prompt, code, rà PR nhìn từ TỪNG VAI — ai mở, để làm gì, thấy gì, cần thấy gì, chỗ nào thừa / thiếu / chưa hợp lý; rà bằng nhóm câu U (`docs/pta/cau-hoi-logic.md`) (B1).
- **K3** Nghĩ tới đầu ra trước; việc không ảnh hưởng đầu ra thì không thêm bước, câu hỏi, trạng thái, điều kiện chặn. Mặc định làm điều hiển nhiên. Sửa trên nền có sẵn, không làm lại (B2–B5).
- **K4** Bấm vào đâu sửa ngay ở đó; không thêm nút khi thao tác sẵn có làm được; không ⋯ một mục; làm tại chỗ (panel / hộp ngay trang đang làm, hộp nhỏ ngay dưới nút vừa bấm); không panel lồng panel; Quay lại về đúng nguồn; thang làm tại chỗ 0–5 (`DESIGN.md` G5); một danh sách một kiểu mở: ô số = mở tại chỗ, chữ + "›" = đổi trang; không điều khiển trong tiêu đề bảng; báo cáo thuần, "Toàn bộ" chỉ ở Phân tích (B6–B12, B32–B35).
- **K5** Không khoá cứng: xoá / bỏ / đổi trạng thái có Hoàn tác + khôi phục + lịch sử; ô lưu ngay thì không Huỷ sửa, "✓ Đã lưu · Hoàn tác" tại ô, ô vẫn sửa lại được. Không báo xong khi chưa lưu, không mất chữ đang gõ (B13–B16).
- **K6** Ít chữ: nhãn 1–3 từ, không chú thích tĩnh, không dòng lặp, không ↗, trợ giúp = nút "?" đầu trang (không ⓘ trong panel). Một khái niệm một tên: "HV" (không "em"), "việc chính" (không "việc cha"), "nhóm" (không "lô"), Thi = thi thật, Test = MT / Progress / Final (B17–B22).
- **K7** Thời gian: mã tuần `W2 OCT` một dòng; ngày dd/mm/yy chỉ cho hạn cụ thể, ngày thi, ngày sinh, nhật ký. Ô ngày = `ONgay` (gõ được + nút lịch), không hàng nút "Hôm nay · Hôm qua" (B26–B28).
- **K8** Panel việc MỘT khung cho mọi loại việc; việc xong / đóng / dừng vẫn đủ nội dung + một dòng trạng thái, vẫn sửa và Hoàn tác được; cấm màn rỗng "Việc đã đóng"; việc con có "Quay lại việc chính" + khối Tuyến, không khối rỗng (B37–B39).
- **K9** Cột bảng cân hết bề ngang (cột tên co giãn, cột số bằng nhau, cột cuối sát mép phải); ✕ / ⋯ lệch ≤ 1 px; chip không tràn; chữ xuống dòng lạ thì sửa luôn, không treo [XM] (B31, C14, C15).

**Mockup và PR giao diện**
- **K10** Màn / luồng MỚI hoặc đổi bố cục: phải có mockup HTML trong `thiet-ke/` chủ SP đã duyệt trước khi code (1440, tối, đủ trạng thái; mọi vai dùng máy tính, không cần 375 — chủ SP 16/12). **Trước khi gửi chủ SP, ba vai GV · TVV · Lead soi mockup** (một agent không phải người vẽ, mở và bấm thật); gửi kèm bảng "vai nào vướng gì, đã sửa gì, còn gì cần quyết" (N482, C23). Ba vai chỉ soi LẦN ĐẦU: chủ SP góp ý thì sửa đúng ý rồi gửi luôn, không soi lại; chỉ đổi chỗ được bảo (N494). Đổi chữ, thêm nút / ô theo mẫu sẵn có: không cần mockup (C1, C2).
- **K11** PR giao diện = NÂNG CẤP, không chép mockup: HÌNH ẢNH theo mockup SÁT; TÍNH NĂNG theo luật + plan, GIỮ mọi thao tác cũ (V4 đã duyệt: Nhập điểm, + Case, ⋯, Xuất, Dán Excel thêm HV…; Dán Excel điểm đã bỏ 13/11); sửa đồng bộ cả phần mockup không vẽ; `khop-khac.md` có bảng thao tác TRƯỚC → SAU; xung đột → [XM] hỏi PTA, không tự bỏ (C8, C9).
- **K12** PR đổi bố cục: một màn một PR · bảng truy vết khung → thành phần → ảnh (có dòng BỎ / GIỮ) · ảnh cặp toàn trang mockup | web · ≥ 90 % KHỚP chỉ là mức sàn · PR đúng khung chủ SP đã duyệt: PTA so ảnh với khung, khớp thì gộp rồi gửi ảnh, chê chỗ nào sửa ở PR kế (N439, N441). Khác khung, hoặc chưa có khung duyệt: chờ chủ SP (C10, E1).
- **K13** Làm theo ĐỢT (chủ SP 20/12, N299): việc liên quan gom một đợt = một nhánh gộp, một check, một bộ ảnh, một PR. `khop-khac.md` chỉ viết cho PR đổi bố cục, PR sửa nhỏ ghi ba dòng trong mô tả; ảnh gửi chủ SP mỗi màn một cặp trước / sau (N439). **Bấm thử theo vai: xong HẾT mọi đợt trong hàng mới bấm, một lượt chung; lượt Đợt 13 và 14 là lượt cuối trước đó (chủ SP 24/12, N399).** Lúc code: phép kiểm máy + mở đúng màn vừa sửa một lần để chụp ảnh và soi, không ma trận, không agent `nguoi-dung-bam-thu`. Chỗ cần bấm tay ghi vào tệp bàn giao, mục "Để bấm thử cuối"; PTA gom lại, bấm trên main theo vai bị ảnh hưởng, lỗi gom một PR. Không bớt phép kiểm quyền / mất dữ liệu / hoàn tác / migrate. Ảnh CẢ MÀN 1440, thêm 1280 khi bảng nhiều cột (C11–C13, C21).
- **K14** Không commit ảnh duyệt PR: ảnh ở scratchpad / `docs/anh/` (gitignore), gửi PTA đường dẫn; `khop-khac.md` vẫn commit. `.impeccable/` không commit (C16).
- **K15** Giao diện đi MỘT tuyến: skill `thiet-ke` (chủ SP 22/12, N336) gọi đầu tiên ở mọi việc có giao diện; nó phân loại việc rồi giao mỗi bước cho một skill: Intent (người và việc: `journey`, `organize`, `wireframe`; `fortify` cho màn rỗng / lỗi / rất nhiều dòng) → 21st / Astryx (tham chiếu, 2–3 mẫu thật) → `DESIGN.md` hoặc Hallmark (hướng) → mockup, ba vai soi (K10), chủ SP duyệt → impeccable (dựng) → `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa (máy kiểm) → unslop (mắt soát). Kết quả máy kiểm dán vào mô tả PR; "KHÔNG KIỂM ĐƯỢC" = chưa đạt. Phiên không có `thiet-ke` thì làm Intent → impeccable → unslop. KHÔNG dùng ui-ux-pro-max, claude-frontforge, frontend-design*, frontend-ui-engineering, web-design-guidelines, webapp-testing, ui-canvas, taste-skill. Session code không chạy impeccable `init` / `document` / `hooks on` / `install|update`, không cài Astryx vào repo (React 18); PRODUCT.md / DESIGN.md chỉ session planning sửa (C17, C18).
- **K16** Diện mạo hiện có (phông Be Vietnam Pro, chữ số Inter, bảng màu, bố cục) là MẶC ĐỊNH, không còn là lệnh cấm (N336 thay luật khoá cũ): màn mới hoặc đổi bố cục vẽ hai phương án, ① đúng hệ, ② vượt khung khi giúp làm việc nhanh / rõ hơn, kèm khuyến nghị. Chủ SP chọn ② thì sửa `DESIGN.md` trước rồi đổi cả app thành một đợt; chưa duyệt thì không đưa vào code. PR sửa nhỏ giữ nguyên hệ (C19).

**Code, check, merge**
- **K17** Skill code: `karpathy-guidelines` ở mọi session viết / sửa / rà code hoặc viết kế hoạch PR; `ponytail` luôn bật (`full` cho logic, `/ponytail lite` khi PR có giao diện; liệt kê chú thích `ponytail:` trong mô tả PR, `/ponytail-review` trước khi mở PR). Việc kế hoạch đã ghi: làm đủ, không cắt theo YAGNI. KHÔNG BAO GIỜ bớt: kiểm tra dữ liệu nhập, chống mất dữ liệu, phân quyền, bảo mật (D4, D5).
- **K18** Tốc độ + compute: mọi kế hoạch PR có dòng "Tốc độ + compute"; ít request, ít câu SQL, không N+1, không quét cả bảng, sau lưu chỉ tải lại phần vừa đổi. Đường gọi nhiều (`/my-work`, Công việc, chuông, Tổng quan, hàm đêm) ghi số đo trước / sau; đường API mới / đổi có trần ở `server/src/tests/tocDoDuong.ts`. Dòng đọc Turso không còn là lý do chặn (D16, D17).
- **K19** PR đụng Công việc / tuyến / sinh việc / chuông / sự kiện HV / quyền / migrate: mô tả PR có bảng `mã câu | trả lời | phép kiểm` theo `docs/pta/cau-hoi-logic.md`; câu [M] có phép kiểm, [B] có ảnh / log bấm thử (D21).
- **K20** Check: lúc code chỉ kiểm tệp vừa sửa (phép kiểm liên quan, `tsc`); mỗi vòng soi (critique, ba vai, code-review) một lượt, sau đó chỉ soi lại chỗ đã sửa (N482). `npm run check` đầy đủ một lần cho cả đợt, sau khi gộp origin/main, trước khi mở PR; main nhích trong lúc chờ gộp thì theo sổ tay E2 (N439); chỉ báo "đạt" khi thấy EXIT 0 VÀ mọi bước kiem-* sau phần máy chủ. Cả máy chỉ 1 check mỗi lúc, ngày cũng như đêm (một lượt tự dùng tới 6 tiến trình theo RAM trống, khoảng 8 phút); PTA xếp lượt. Mỗi bước dài timeout ≤ 5 phút, quá 10 phút thì dừng + báo (D9–D14).
- **K21** Bộ nhớ libsql: `server/src/db.ts` (PR-BN) nhớ câu lệnh theo (kết nối, câu SQL) vì `prepare()` libsql 0.5.29 rò ~4,9 KB / lần — KHÔNG gỡ, KHÔNG gọi `prepare` của libsql bằng đường vòng; `get()` của câu dùng lại đi qua `all()[0]` (D18).
- **K22** PR đụng trạng thái / hoàn tác / lịch sử / migrate: thử trên bản chép `D:\Github\pisa-mig\mig.sqlite` (chép ra scratchpad trước, bản gốc chỉ đọc). Không ghi DB thật (D15).
- **K23** Git: worktree chỉ trong `.claude/worktrees/<tên-nhánh>`, mỗi session chỉ ghi worktree của mình; chỉ `git add <tệp>`, soi `--stat` / `--numstat` tìm tệp ngoài phạm vi trước khi commit / merge; plan.md giữ LF (sửa bằng Edit); gộp commit: rebase origin/main → is-ancestor → reset --soft (D2, D7, D8, D23).
- **K24** Merge: không `--delete-branch`; `gh pr merge N --squash --match-head-commit <sha>` sau khi GitHub báo CLEAN, nối `&&`, kiểm MERGED rồi mới `git push origin --delete <nhánh>`. PR xếp chồng đổi base sang main trước khi merge (E5, E6).
- **K25** Không deploy, không nhắc deploy: chủ SP bảo mới đưa hướng dẫn. Không bao giờ chạy `deploy --prod` hay chạm DB `pisatracking` (E8, E9).
- **K26** Tệp tạm (log, PR nháp, ảnh thô) chỉ ở scratchpad; lỡ ra D:\Github hay repo thì tự xoá. Chỉ tắt tiến trình mình tạo, theo đường worktree / cổng của mình (D22, F12).

**Làm việc với chủ SP**
- **K27** Trả lời chủ SP bằng tiếng Việt đơn giản, ngắn, theo cái thấy trên màn; phân biệt hiện trạng đã kiểm / lỗi chủ SP báo / yêu cầu đã chốt / đề xuất / câu hỏi; "đề xuất" ≠ đã duyệt; đưa một khuyến nghị kèm lý do (F1–F3).
- **K28** Chủ SP nhắc / bảo gì → ghi `plan.md` + kế hoạch PR NGAY trong lượt; mọi [XM] / "PR riêng" vào Việc để sau (F4).
- **K29** Mọi prompt / session ghi model + effort (+ phương án B Sonnet). **Luôn bản mới nhất của dòng model** (chủ SP 25/12, N482): luật ghi tên dòng, `start_session` truyền mã đầy đủ. Session code dùng Opus / Sonnet, planning lớn dùng được Fable, không Haiku. Không cài plugin / skill khi chưa hỏi chủ SP (F8, F15).
- **K30** Session planning chỉ rà sâu khi `plan.md` 1.3 bảo: quyền / đăng nhập → `/security-review`; mất dữ liệu, migrate, API, logic máy chủ / React lớn → `/code-review high`. PR thường: đọc diff là đủ.
- **K31** Phiên planning nén đủ 20 lần (muộn nhất 25) thì tự bàn giao sang phiên mới, kể cả chủ SP đang nhắn ở đó; giữ phiên nhẹ theo F23 (N481, F21).
