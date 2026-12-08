# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 09/12 ~02:00 — chủ SP đi ngủ, CHẠY QUA ĐÊM (PR giao diện KHÔNG merge đêm; PR máy chủ check đạt thì merge). Đợt LÀM NỐT (`docs/superpowers/specs/2026-12-09-lam-not/00-ke-hoach.md`).
Merge 08–09/12: #2783–#2796, #2798, #2799, #2792 (N167 quyền), #2801 (L17).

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
| S3 tuyen-viec `local_2a5ee447-0a55-4172-8cc4-22a5e248b6d0` | #2797 tên ghi đè (máy chủ) · #2802 N177 máy chủ | #2797 chạy lại check → merge → báo S4 làm ô sửa tên · #2802 check → merge · rồi S3 tự làm web N177 (ô "Tạo việc" Kết thúc học, mẫu L34) |
| S4 cong-viec-ui `local_fe0873ac-678a-47d1-97c7-cd620f1b4f57` | #2800 L15 · #2804 L14/L18 | #2800: hộp "?" CHỈ 3 nhãn (chủ SP 09/12) → ảnh lại · #2804: ảnh lại trên lượt SOS thật 152 + check · rồi L05 + XM-2 → L24 → tab 375 → ô sửa tên (#2797) |
| S5 thong-bao `local_8a5ac1f1-e0d9-4e90-adb6-059ba696d4fa` | #2803 Web Push | check ĐẠT, chờ chủ SP duyệt ảnh (artifact EAjEtS2JRBc7pB86G6iDrs) |
| S8 bấm thử cuối | — | CHƯA mở: sau khi mọi PR merge |

Chờ chủ SP duyệt ảnh: #2800 (sau khi sửa hộp "?"), #2803, #2804. #2801 đã duyệt + merge.
Lượt `npm run check`: tối đa 3 cả máy, session XIN PTA trước.
Ảnh duyệt: chụp bằng DỮ LIỆU THẬT trong DB demo cục bộ (chủ SP 09/12 chê panel trống do dòng giả qua route). DB worktree cũ → `npm run seed` (seed có lượt SOS có việc chính).
**DEPLOY: xong HẾT rồi mới deploy** — kèm migrate N163, N166, N169, N170, N172, A3, S3, N159 + Web Push (push_dang_ky, khoá VAPID trên Netlify).
