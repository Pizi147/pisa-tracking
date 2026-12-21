# Prompt PR-79: "+ Việc con" ở mọi việc, mọi trạng thái + việc con / việc chính độc lập + cập nhật ngay (N283, N284)

**Model:** Opus 5.5 · effort high. **Phương án B:** Sonnet 5.5 · high. Máy Phong, worktree riêng. Báo về session "PTA Plan".

---

Bạn làm **PR-79** của PISA Tracking. Trả lời tiếng Việt đơn giản. Skill: `karpathy-guidelines`, `ponytail` (full; `/ponytail lite` phần giao diện), impeccable `polish` / `harden`, `critique` + `audit` trước khi mở PR (K15, K17). Không tự mở session con.

## Đọc trước
1. `CLAUDE.md` (K1–K30) — nhất là K4, K5, K8, K11, K13, K19.
2. Ở THƯ MỤC CHÍNH `D:\Github\Pisa-tracking` (bản chưa commit): `plan.md` `grep -n "^| N283 \|^| N284 \|^| N91 \|^| N105 \|^| N251 \|^| N59 \|^| N62 \|^| N137 \|^| N267 \|^| N212 " plan.md`.
3. Code: `web/src/modules/congViec/MucViecCon.tsx` (`taoDuoc = !!g.quanViecCon && g.mo`), mọi chỗ gọi `<MucViecCon` (`grep -rn "<MucViecCon" web/src`), máy chủ `server/src/worklist/giaoViec.ts:1708` (`quanViecCon: v.mo && …`), `server/src/yThuc/sosCha.ts:240`, `server/src/worklist/mgmttasks.ts:138, 1252` ("Việc chính đã kết thúc — mở lại việc chính trước khi thêm việc con."). Panel việc tay (việc Vận hành / giao tay) làm MẪU.

## Chủ SP 19/12 (nguyên văn)
"Việc theo tuyến thì nó là nhiều việc con nhưng cái việc được tạo thêm việc con ở mọi bước của tuyến hoặc thêm việc con trong phần việc chính vẫn được cơ mà, như giao việc tay ấy? đồng bộ lên trời ơi, rà soát lại xem có chỗ nào bị ngu như thế này nữa không" — ảnh: panel "Trao đổi với PH · Vi phạm · RP4+M" (bước TVV, đã xong) và panel "Xử lý · {HV}" (đã xong, Tuyến Xong 3/3): không có "+ Việc con".

## Chủ SP bổ sung 19/12 tối (N284, nguyên văn)
"Kể cả tôi bỏ hoàn thành đi cũng không được thêm việc con, phải refresh mới được, web cần phải cập nhật ngay lập tức chứ. Với lại tôi cũng nói là việc con - việc chính nó k cần thiết phải quá liên quan đến nhau, hoàn thành xong có thể tạo thêm việc con, việc con chưa xong việc chính cũng có thể bấm hoàn thành, nhưng nếu việc con xong hết mà việc chính chưa hoàn thành thì cho nó thành hoàn thành luôn nhé"

## Cần làm
0. **Cập nhật ngay (N284 ①):** bấm / bỏ Hoàn thành và mọi đổi trạng thái → panel, danh sách bên trái, tuyến, "Xong n/N", nút "+ Việc con" đổi NGAY, không tải lại trang. Tìm gốc (khối GV `gv.g` / `quanViecCon` / `g.mo` không đọc lại sau khi lưu?) và sửa ở chỗ chung, không vá từng panel; chỉ tải lại phần vừa đổi (K18).
0b. **Độc lập (N284 ②–④, mở rộng N91 từ SOS ra mọi việc):** việc con còn mở vẫn bấm Hoàn thành việc chính được; mọi việc con xong / bỏ mà việc chính còn mở → việc chính TỰ hoàn thành, nhật ký "tự xong vì mọi việc con xong", Hoàn tác được; chỉ xét lúc một việc con vừa xong; mở lại việc con KHÔNG mở lại việc chính; việc chính có luồng riêng (N105) chỉ tự xong khi luồng của nó đã xong. Dùng lại cơ chế SOS tự xong sẵn có, đưa về chỗ chung.
1. **"+ Việc con" mọi chỗ, mọi trạng thái:** mọi panel việc — mọi loại (vi phạm, báo PH, Meeting, SOS chính + con, Trả lại, Tình hình, Nhắn tin, Bàn giao, Chuyển lớp, Test / học thuật, Thi thật, việc tay…) × việc chính / bước tuyến × mở / xong / đóng / dừng — có "+ Việc con" cho người có quyền (người phụ trách + người quản lý — giữ quyền máy chủ sẵn có, chỉ BỎ điều kiện "đang mở" ở web + máy chủ). Thêm vào việc đã xong: KHÔNG tự mở lại việc chính; tuyến đếm thêm bước (vd Xong 3/4). Việc con đã xong vẫn Hoàn tác / mở lại được (K5). Việc bị xoá (Thùng rác) thì không thêm.
   - Thêm 20/12 (N289 (c), khung C5 mockup v44 đã duyệt): người giữ VIỆC CHÍNH của tuyến (vd GVCN) đang xem bước của người khác (vd việc của TVV) cũng có "+ Việc con" — mở quyền ở `quanViecCon` máy chủ, phép kiểm: người giữ việc chính 200, người chỉ theo dõi 403.
2. **Rà đồng bộ với việc tay:** lập bảng `loại việc | vị trí (chính / bước) | trạng thái | có + Việc con? | lệch khác so với việc tay (khối Phụ trách · Hạn · Theo dõi, Mô tả, Bình luận, Nhật ký, Hoàn tác…)` — đưa vào `khop-khac.md` của PR (commit). Chỗ lệch hiển nhiên trái luật (N251, K8) → sửa luôn trong PR này; chỗ cần chủ SP quyết → [XM] trong mô tả PR, không tự đổi luật.
3. Không đổi bố cục panel (mockup v44 đang vẽ lại panel việc con — chỉ đặt "+ Việc con" đúng chỗ đang có: dưới Tuyến, trước Nhật ký, + mục ⋯).

## Song song
PR-75 đụng `PanelBaoPhTvv.tsx`, `KhoiEmBaoPh.tsx`, `baoPhTvv.ts`; PR-76 đụng chuông / người theo dõi; PR-78 đụng Meeting vi phạm + tuyến. Chỉ đổi điều kiện ở chỗ gọi `MucViecCon` nếu buộc phải; trước check `git fetch` + gộp origin/main, ai merge trước thì gỡ xung đột theo bản đã merge.

## Kiểm
- **K22:** chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad, chạy trên bản chép, `VAO_NHANH=1`; bản gốc chỉ đọc; không DB thật.
- Phép kiểm (fail trước / pass sau): bỏ Hoàn thành → "+ Việc con" hiện không tải lại (kiểm hình / bấm); con xong hết → chính tự xong + Hoàn tác; con còn mở → chính vẫn bấm xong; mở lại con → chính giữ xong; tạo việc con vào việc chính đã xong / bước tuyến đã xong / việc tay đã xong → 200; người không quyền → 403; việc chính không tự mở lại; tuyến đếm thêm bước; việc trong Thùng rác → từ chối.
- **K13 mức ① ĐỦ:** tự bấm ma trận loại × vị trí × trạng thái × vai (GVCN, GV, TVV, BPXL, Head, GĐCN, CX, QT, người chỉ xem); rồi skill `nguoi-dung-bam-thu` (agent Opus) TRƯỚC check. Ảnh CẢ MÀN 1440 + 1280 ở scratchpad (K14).
- **K18 Tốc độ + compute:** không thêm request khi mở panel; quyền tính trong câu sẵn có.
- `npm run check` đầy đủ sau khi gộp origin/main; đạt = EXIT 0 + mọi bước kiem-* (K20). Timeout mỗi bước ≤ 5 phút, quá 10 phút dừng + báo. Ban ngày một check một lúc — chờ lượt.

## PR
Worktree `.claude/worktrees/<tên>` (K23), chỉ `git add <tệp>`, soi `--numstat`. Tiêu đề "PR-79 · + Việc con mọi việc / mọi trạng thái + việc con–chính độc lập + cập nhật ngay (N283, N284)". Mô tả: model thật · bảng K19 · bảng rà đồng bộ rút gọn (đủ ở `khop-khac.md`) · bảng thao tác TRƯỚC → SAU · "Tốc độ + compute" · EXIT check · `ponytail:` + `/ponytail-review` · critique / audit · [XM] · Cần thiết / Nâng cấp / Ngoài luồng từ agent. KHÔNG merge, không deploy, không chạm DB thật, không đọc .env, không ghi tên thật HV. Tệp tạm ở scratchpad.

Xong: nhắn session "PTA Plan" một dòng: link PR + đường thư mục ảnh.
