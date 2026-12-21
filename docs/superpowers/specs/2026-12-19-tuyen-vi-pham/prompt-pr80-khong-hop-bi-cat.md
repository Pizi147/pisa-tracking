# Prompt PR-80: không hộp nổi nào bị cắt (N285)

**Model:** Opus 5.5 · effort high. **Phương án B:** Sonnet 5.5 · high. Máy Phong, worktree riêng. Báo về session "PTA Plan".

---

Bạn làm **PR-80** của PISA Tracking. Trả lời tiếng Việt đơn giản. Skill: `karpathy-guidelines`, `ponytail` (`/ponytail lite`), impeccable `harden` + `adapt`, `critique` + `audit` trước khi mở PR (K15, K17). Không tự mở session con.

## Đọc trước
1. `CLAUDE.md` (K1–K30) — nhất là K9, K13, K16.
2. Ở THƯ MỤC CHÍNH `D:\Github\Pisa-tracking` (bản chưa commit): `plan.md` `grep -n "^| N285 " plan.md`.

## Chủ SP 19/12 (nguyên văn)
"Đừng có để bộ lọc hay BẤT KÌ BOX THÔNG TIN NÀO BỊ CLIPPED RA NGOÀI NHÉ" — ảnh: trang Công việc (vai Head xem việc của một GV, panel việc mở bên phải), bấm "Lọc · 1" → hộp lọc bung sang trái, bị cắt mất phần trái ngoài mép màn, chỉ còn thấy nút "Bỏ lọc".

## Cần làm
1. Tìm gốc: hộp nổi canh theo mép phải nút / bị cha `overflow` cắt? Sửa ở CHỖ CHUNG (thành phần hộp nổi / menu dùng chung, nếu có) để mọi hộp tự lật hướng / dời vào trong khi sát mép và không bị cha cắt — không vá từng chỗ.
2. Rà toàn bộ hộp nổi: Lọc (mọi trang), menu ⋯, chọn người, lịch `ONgay`, gợi ý tìm kiếm (Ctrl K), chuông, hộp xác nhận / Hoàn tác, "?" trợ giúp, hộp nhỏ dưới nút (K4), chip có danh sách bung. Lập bảng `hộp | trang | trước (cắt / không) | sau` trong `khop-khac.md` (commit).
3. Thêm một phép kiểm hình (Playwright có sẵn trong repo, nếu có) mở các hộp chính ở mép trái / phải / dưới tại 1440 và 1280, kiểm khung hộp nằm trọn trong màn.
4. Không đổi bố cục, màu, phông (K16).

## Song song
PR-75…79 đang sửa panel việc / tuyến. Chỉ sửa thành phần hộp nổi + chỗ gọi nếu buộc phải; trước check `git fetch` + gộp origin/main.

## Kiểm
- **K13 mức ② GỌN** (chỉ đổi hiển thị): tự bấm từng hộp ở các trang có hộp, vai Head / GVCN / TVV / QT; ảnh CẢ MÀN 1440 + 1280 trước / sau ở scratchpad (K14). Không cần agent.
- **K18:** không thêm request.
- `npm run check` đầy đủ sau khi gộp origin/main; đạt = EXIT 0 + mọi bước kiem-* (K20). Timeout mỗi bước ≤ 5 phút, quá 10 phút dừng + báo. Ban ngày một check một lúc — chờ lượt.

## PR
Worktree `.claude/worktrees/<tên>` (K23), chỉ `git add <tệp>`, soi `--numstat`. Tiêu đề "PR-80 · không hộp nổi nào bị cắt (N285)". Mô tả: model thật · bảng rà hộp rút gọn · ảnh cặp trước | sau (đường dẫn) · EXIT check · `ponytail:` + `/ponytail-review` · critique / audit. KHÔNG merge, không deploy, không chạm DB thật, không đọc .env, không ghi tên thật HV. Tệp tạm ở scratchpad.

Xong: nhắn session "PTA Plan" một dòng: link PR + đường thư mục ảnh.
