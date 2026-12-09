# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 09/12 ~08:40 — chủ SP ở máy (ban ngày cả máy 1 check). Chủ SP duyệt hết trừ #2810 (bỏ sửa tên việc). Đợt LÀM NỐT (`docs/superpowers/specs/2026-12-09-lam-not/00-ke-hoach.md`).
Merge 09/12 sáng: #2804, #2807, #2800, #2808, #2812, #2813 (+ #2811 ghi chép). Đêm: #2797, #2801, #2802, #2805.

## Tra nhanh (grep / đoạn — đừng đọc cả tệp)
| Cần | Lệnh |
|---|---|
| Luật nghiệp vụ một mã N… | `grep -n "^| N167 " plan.md` (đổi số) |
| Mọi luật đợt này | `grep -n "^| N1[67][0-9] " plan.md` |
| Khối đợt đang chạy | `docs/superpowers/specs/2026-12-09-lam-not/00-ke-hoach.md` · `ban-giao-<tên>.md` cùng thư mục |
| Việc để sau / backlog | `grep -n "Việc để sau\|\[XM\]" plan.md` |
| PR mở / CI | `gh pr list` · `gh pr checks <số>` |
| Session con | `list_sessions {"linked": true}` |

## Session con (local_…)
| Session | PR | Đang ở / bước tiếp |
|---|---|---|
| S11 truong-buoc `local_d8d19f2b-5837-476a-9256-c989c458c478` | #2809 (base main, đã duyệt) | gộp main giải xung đột → check (lượt 1) → PTA merge |
| S5 thong-bao `local_8a5ac1f1-e0d9-4e90-adb6-059ba696d4fa` | #2806 · #2803 (đã duyệt) | gộp main giải xung đột → check từng PR (lượt 2, 3) → PTA merge |
| S4 cong-viec-ui `local_fe0873ac-678a-47d1-97c7-cd620f1b4f57` | #2810 L05 | bỏ ô sửa Tên việc (chủ SP 09/12) → ảnh lại web-sua → chủ SP duyệt → gộp main + check → merge |
| S3 tuyen-viec `local_2a5ee447-0a55-4172-8cc4-22a5e248b6d0` | — | xong (#2808 merged) → archive được |
| S8 bấm thử cuối | — | CHƯA mở: sau khi mọi PR merge + một check trên main |

Chờ chủ SP quyết (plan.md "Chủ SP 09/12 sáng"): Bàn giao ✕ từng môn · XM-2d · XM-2c.
Lượt `npm run check`: tối đa 3 cả máy, session XIN PTA trước.
Ảnh duyệt: chụp bằng DỮ LIỆU THẬT trong DB demo cục bộ (chủ SP 09/12 chê panel trống do dòng giả qua route). DB worktree cũ → `npm run seed` (seed có lượt SOS có việc chính).
**DEPLOY: xong HẾT rồi mới deploy** — kèm migrate N163, N166, N169, N170, N172, A3, S3, N159 + `viec_ten` (#2797) + Web Push (push_dang_ky, khoá VAPID trên Netlify).
