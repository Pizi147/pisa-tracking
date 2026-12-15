# PISA Tracking — luật mặc định cho mọi session Claude

Tệp này tự nạp vào mọi session của repo (planning, code, worktree), nên giữ ngắn. Chi tiết nằm ở
`plan.md` (kế hoạch duy nhất: việc còn lại, thứ tự, model, prompt), `CODE_MAP.md` và đặc tả trong `docs/superpowers/specs/`.

**Sau compact / session mới:** đọc `docs/pta/trang-thai.md` (planning) hoặc `ban-giao-<tên>.md` của đợt (code) TRƯỚC khi làm — cách giữ context: `plan.md` 1.3c (chủ SP 07/12).

## Khi các nguồn mâu thuẫn (chủ SP 20–21/10 — overhaul `02` mục 1, 2.3)
1. Luật nghiệp vụ đã chốt (`plan.md` 1.6) + quyết định chủ SP (lời mới hơn thắng lời cũ về cùng điều) + phần nghiệp vụ, quyền, chống mất dữ liệu của
   `thiet-ke/PISA-Rulebook-2026-09-19.md`.
2. **Khung mockup đã duyệt** trong `thiet-ke/` thắng kế hoạch, đặc tả, `DESIGN.md` và luật giao diện cũ hơn ngày duyệt (trừ mục 1); quyết định mới trái khung → sửa mockup.
3. Kế hoạch PR, đặc tả, `DESIGN.md`.
4. Skill (impeccable = hình ảnh, Intent = thiết kế UX + chiến lược, ponytail, superpowers, karpathy-guidelines). Skill gợi ý trái với mục 1–3 thì không tự làm: ghi vào báo cáo để
   chủ sản phẩm quyết.

## Overhaul 21/10 (chủ SP duyệt #486) — nguồn `docs/superpowers/specs/2026-10-20-ke-hoach-overhaul/` (02 quyết định · 04 hệ thiết kế · 05 workflow · 06 mockup · 07 PR)
- Luật nghiệp vụ: 5 luật (luật 4 bản sửa 21/10) + việc TVV + S chéo theo kỹ năng hồ sơ GV — mỗi luật một dòng ở `plan.md` 1.6; không đổi luật nào khác.
- PR đổi bố cục: **một màn một PR** · bảng truy vết khung → thành phần → ảnh (có dòng BỎ / GIỮ) · ảnh cặp toàn trang mockup | web · cổng **≥ 90 % KHỚP** ·
  **chủ SP duyệt ảnh cặp trước merge, không merge qua đêm** (`plan.md` 1.6, 06 mục 5.4).
- Luật giao diện (chi tiết `DESIGN.md` mục "Luật V5" — mới nhất, thắng khi khác — rồi "Luật 21/10"): Thi = thi thật, Test = MT / Progress / Final… · việc của tôi ở trang đầu vai · một danh sách một kiểu mở ·
  thang làm tại chỗ 0–5 · ô số = mở tại chỗ, chữ "›" = đổi trang, trợ giúp = nút "?" đầu trang, không ⓘ trong panel (L15, chủ SP 07/12) · báo cáo thuần · cấm điều khiển trong tiêu đề bảng · "Toàn bộ" chỉ ở Phân tích.

## PR giao diện V5 = NÂNG CẤP, không chép mockup (chủ SP 22/10 — `docs/superpowers/specs/2026-10-22-overhaul-v5/10-pta-ap-phan-hoi-cuoi.md` mục 8)
- Mockup là tham chiếu. GIỮ mọi tính năng / thao tác đã có (V4 đã duyệt: Nhập điểm, + Case, ⋯, Xuất, Dán Excel thêm HV…; Dán Excel điểm đã bỏ — chủ SP 13/11) và sửa đồng bộ CẢ phần mockup không vẽ
  (panel Công việc, hộp thông tin, popover, chân lưu, rỗng / lỗi) theo luật đã chốt; xung đột mockup / luật / tính năng cũ → ghi [XM], hỏi PTA Plan, không tự bỏ.
- khop-khac.md của PR có bảng thao tác TRƯỚC → SAU PR (mất thao tác nào phải có lý do). Chỉnh nhỏ cho hợp lý / đẹp hơn được.
- **Hài hoà hai phía (chủ SP 28/10, mới nhất):** HÌNH ẢNH (màu, nền, viền, độ đậm, cỡ chữ, khoảng cách, cân đối, phân cấp) theo mockup SÁT;
  TÍNH NĂNG (thao tác, vị trí nút, quyền, luồng, dữ liệu) theo luật đã chốt + plan, giữ thao tác cũ. Lệch hình ảnh không có lý do = lỗi, không ghi "KHÁC" cho tiện.

## Luật cứng của chủ sản phẩm (08/10)
- Nghĩ tới **đầu ra** trước (em có lịch, có điểm…). Việc không ảnh hưởng đầu ra thì KHÔNG thêm bước, câu hỏi, trạng thái hay điều kiện chặn.
- Workflow đơn giản, ít thao tác, không để người dùng kẹt; sửa trên nền có sẵn, không làm lại.
- Mặc định làm điều hiển nhiên (vd đổi mốc lớp thì bài dời theo) — không hỏi lại.

## Nguyên tắc workflow + UX (chủ SP 11/10, gốc: prompt Overhaul mục A)
- **UX HÀNG ĐẦU (chủ SP 17/12):** mọi thiết kế, prompt, code, rà PR nhìn từ TỪNG VAI: họ là ai, mở màn này để làm gì, thấy gì, cần thấy gì, chỗ nào thừa / thiếu / chưa hợp lý — trả lời trước khi bàn cách làm; rà bằng nhóm câu U (`docs/pta/cau-hoi-logic.md`).
- Trước mỗi quyết định ảnh hưởng workflow, trả lời: việc phát sinh từ đâu · ai làm / ai chốt / ai cần biết · cần thông tin gì để làm ngay ·
  đầu ra và thế nào là xong · bước nào bắt buộc, bước nào gộp/bỏ được · làm sai thì sửa / huỷ / khôi phục đường nào. Không thêm bước cho "đủ quy trình".
- Xử lý tại chỗ: thao tác mở panel / hộp ngay trang đang làm; tách nút **làm việc** với link **xem hồ sơ**; chỉ chuyển trang khi cần không gian lớn;
  Quay lại về đúng nguồn (bộ lọc, tab, vị trí cuộn); không panel lồng panel.
- Thông tin vừa đủ, đúng vai: cái quan trọng trước, chi tiết mở khi cần; cùng một số liệu ở nhiều nơi phải cùng nguồn, cùng hàm tính
  (việc đã xong không được nơi nào còn báo chờ / quá hạn). Giao diện theo vai đi cùng quyền máy chủ.
- Nhất quán: một khái niệm một tên; cùng loại thao tác cùng vị trí, thứ tự, phản hồi; dùng lại component sẵn có; việc ngắn → hộp nhỏ, việc nhiều thông tin → panel.
  Đọc bảng, gõ phím và màn 375 đều phải tốt; trạng thái không chỉ phân biệt bằng màu.
- Trạng thái rõ + đường sửa sai: phân biệt đang lưu / đã lưu / lỗi / nháp / đã chốt; không báo xong khi chưa lưu; không mất chữ đang gõ;
  xác nhận chỉ khi hậu quả lớn (nêu đúng đối tượng bị ảnh hưởng); bị chặn thì nói lý do + bước tiếp theo.
- Đánh giá phương án bằng tình huống thật (số bước, số lần chuyển trang, nhập lại, sửa sai; thiếu dữ liệu, nhiều vai, đổi lịch, lô lỗi một phần);
  đưa một khuyến nghị kèm lý do, không bày nhiều lựa chọn.
- Với chủ SP: phân biệt hiện trạng đã kiểm / lỗi chủ SP báo / yêu cầu đã chốt / đề xuất / câu hỏi. "Đề xuất", "cân nhắc" ≠ đã duyệt. Luật nghiệp vụ không tự đổi.

## Bộ câu hỏi logic (chủ SP 14/12, N222)
- PR đụng Công việc / tuyến / sinh việc / chuông / sự kiện HV / quyền / migrate: prompt ghi nhóm câu, mô tả PR có bảng `mã câu | trả lời | phép kiểm` theo `docs/pta/cau-hoi-logic.md`; câu [M] phải có phép kiểm, [B] có ảnh / log bấm thử.

## Skill `karpathy-guidelines` (chủ SP cài 11/10)
- Dùng ở MỌI session có viết / sửa / rà code hoặc viết kế hoạch PR (prompt PR phải ghi tên skill): nghĩ trước khi làm, nêu giả định, chọn cách đơn giản nhất, sửa đúng chỗ cần sửa,
  có tiêu chí kiểm được. Đi cùng `ponytail` (không thay); mâu thuẫn thì theo thứ tự mục "Khi các nguồn mâu thuẫn" ở trên.
- Câu hỏi đơn giản, đọc log, trả lời chủ SP: không cần gọi.

## Giao diện và UX: dùng `impeccable`
- PISA là công cụ làm việc cho giáo viên (chế độ Operate): dễ hiểu, dễ dùng, nhất quán trước; trang trí sau.
- Không dùng taste-skill (đã tắt; không dành cho dashboard, bảng dữ liệu).
- Tinh chỉnh, không làm lại: phông Be Vietnam Pro (PR-SANG; chữ số lấy từ Inter), bảng màu, bố cục đã khoá — giữ, trừ khi kế hoạch PR ghi rõ là đổi hoặc màn có mockup mới đã duyệt (06 Q7).
- Màn / luồng MỚI hoặc đổi bố cục: phải có mockup HTML trong `thiet-ke/` chủ sản phẩm đã duyệt trước khi code (1440 + 375, tối, đủ trạng thái khác nhau); chưa có thì dừng, soạn mockup. Đổi chữ, thêm nút/ô theo mẫu sẵn có: không cần mockup (plan.md 1.3b). Chuẩn giao diện: `DESIGN.md`.
- Tiết kiệm token: làm theo plan.md 1.2 + 1.3b (Task trong session, check + bấm thử một lần ở session code, planning rà diff + ảnh).
- Thời gian trên màn: ưu tiên **mã tuần** `W2 OCT`; ngày chỉ cho hạn cụ thể, ngày thi, ngày sinh, nhật ký (chủ sản phẩm 30/09).
- Ô nhập ngày ở MỌI nơi: ô gõ được + nút lịch (`ONgay`), KHÔNG làm hàng nút "Hôm nay · Hôm qua · 2 ngày trước" (chủ sản phẩm 06/10).
- **UI: impeccable cho HÌNH ẢNH + Intent (designwithintent.ai, chủ SP cài 02/12 khuya) cho THIẾT KẾ UX + chiến lược** (luồng, thứ tự việc, ai làm gì, trạng thái, ít thao tác) — Intent dùng TRƯỚC khi vẽ / sửa bố cục, impeccable lúc dựng + rà (chủ SP 02/12 khuya: "Đừng dùng skills mặc định của claude nữa… impeccable luôn sẽ ok hơn") — không
  `frontend-ui-engineering`, `web-design-guidelines`, `webapp-testing`, `ui-ux-pro-max`, `claude-frontforge`, `frontend-design*`.
  Session planning: `critique` để tìm vấn đề · session code: `layout` / `polish` / `clarify` / `harden` / `adapt` trong phạm vi PR,
  `critique` + `audit` trước khi mở PR (dán tóm tắt vào mô tả PR). Bấm thử theo từng vai bằng kịch bản Playwright tự viết (cổng kiểm plan.md N126).
- Session code không chạy `init`, `document`, `hooks on`, `npx impeccable install|update`. PRODUCT.md / DESIGN.md
  chỉ do session planning tạo, khớp Rulebook, sau khi chủ sản phẩm đồng ý.
- `.impeccable/` đã gitignore; không commit gì trong đó.
- **Ảnh duyệt PR KHÔNG commit (chủ SP 08/12):** ảnh cặp để scratchpad / `docs/anh/` (đã gitignore ảnh), gửi PTA đường dẫn; PTA gom vào trang ảnh (artifact) cho chủ SP. `khop-khac.md` vẫn commit, ghi tên ảnh không cần link.

## Model
- **Fable 5.2 được dùng** (chủ SP 13/11, bỏ luật cấm 06/10). PTA gợi ý: Fable 5.2 cho session planning lớn (lọc / gộp đề xuất, brainstorm, lên plan overhaul); session code vẫn Opus 5.5 / Sonnet 5.5 (phương án B lẫn nhau). Mỗi prompt vẫn ghi model + effort.

## Code: `ponytail` luôn bật
- Code logic giữ mức mặc định `full`. PR có sửa giao diện: gõ `/ponytail lite` đầu phiên để không đè impeccable.
- Việc kế hoạch PR đã ghi là yêu cầu rõ ràng: làm đủ, không cắt theo YAGNI. Muốn bớt thì hỏi, không tự bớt.
- Không bao giờ bớt: kiểm tra dữ liệu nhập, xử lý lỗi chống mất dữ liệu, phân quyền, bảo mật.
- Chú thích `ponytail:` được phép, nhưng liệt kê chúng trong mô tả PR. Trước khi mở PR: `/ponytail-review`.

## Rà sâu PR (chủ SP 23/10: gỡ ECC vì trùng)
- Chỉ khi **rà sâu** (plan.md 1.3), planning chạy lệnh có sẵn theo phạm vi PR:
  quyền, đăng nhập → `/security-review` · mất dữ liệu, migrate, API, logic máy chủ / React lớn → `/code-review high`.
  PR thường: không chạy (planning đọc diff là đủ).
- Plugin superpowers, ponytail khai báo trong `.claude/settings.json` để session cloud cũng có.

## Session planning soạn prompt cho session code
- Có việc giao diện: ghi rõ lệnh impeccable cần chạy và `/ponytail lite`.
- Không cài thêm plugin/skill (toàn máy hoặc vào repo) khi chưa hỏi chủ sản phẩm: mục tiêu là giảm token, và mỗi plugin
  luôn bật đều tốn token ở mọi phiên.

## Tốc độ + compute (chủ SP 23/11 — THAY luật dòng đọc Turso 30/10 · 06/11; 30/11: giảm mạnh compute)
- **Chủ SP 30/11:** mọi thay đổi xét tác động tốc độ + compute NGAY khi lập kế hoạch (kế hoạch PR / prompt có dòng "Tốc độ + compute"); đường gọi nhiều hoặc chạy lâu (badge `/my-work`, Công việc, chuông, Tổng quan, Đang theo dõi, hàm đêm `chot-vang` / `doi-chieu-so`) → ghi số đo trước / sau (số request, số câu, thời gian máy chủ) trong PR. Ưu tiên theo TỔNG compute thực tế (số lần gọi × thời gian): dùng lại danh sách đã tải, chỉ nạp chi tiết khi mở, cập nhật ô vừa lưu, gộp lượt đọc trùng, không gọi API cho từng tooltip / HV. Đường cơ sở: `docs/superpowers/specs/2026-11-30-overhaul-cong-viec/do-compute.md`.
- Chủ SP 23/11: "không cần sợ dòng đọc turso nhiều nữa, thấy hợp lí thì làm, để ý đến compute và tốc độ web thôi là ok". Dòng đọc Turso KHÔNG còn là lý do chặn / bớt tính năng; không cần cảnh báo chủ SP về dòng / ngày.
- Vẫn LUÔN tối ưu **tốc độ trang + compute Netlify** (mọi PR): ít request, ít câu (mỗi câu là một vòng mạng tới Turso), không câu lặp / N+1, không quét cả bảng khi không cần, không tính lại cái đã có; sau khi lưu chỉ tải lại phần vừa đổi.
- Đường API mới / đổi: vẫn có trần câu + dòng ở `server/src/tests/tocDoDuong.ts` (chặn hồi quy tốc độ); đo trước → sau trong mô tả PR. Đường vượt ~30 câu hoặc thời gian phản hồi tăng rõ → tìm cách gọn hơn trước khi làm.

## Bộ nhớ khi chạy kiểm
- `prepare()` của libsql 0.5.29 rò ~4,9 KB mỗi lần gọi (`gc()` không trả). `server/src/db.ts` (PR-BN) nhớ câu lệnh theo
  (kết nối, câu SQL) để tránh việc đó: KHÔNG gỡ, KHÔNG gọi `prepare` của libsql bằng đường vòng; `get()` của câu dùng lại đi qua `all()[0]`.
- `npm run check` đỉnh ~1,3 GB RAM (sau PR-BN): chạy song song TỐI ĐA 3 lần trên máy là được (chủ sản phẩm 07/10 — ưu tiên nhanh); OOM / exit 127 thì chạy lại từng bước.

## Worktree
- Worktree chỉ tạo trong `.claude/worktrees/<tên-nhánh>`, không tạo thư mục ngang hàng `Pisa-tracking-*`.
