# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 09/12 ~03:10 — CHẠY QUA ĐÊM (PR giao diện KHÔNG merge đêm; PR máy chủ check đạt thì merge). Đợt LÀM NỐT (`docs/superpowers/specs/2026-12-09-lam-not/00-ke-hoach.md`).
Merge 08–09/12: #2783–#2799, #2792, #2797 (tên ghi đè), #2801 (L17), #2802 (N177 máy chủ), #2805 (ghi chép PTA).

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
| S3 tuyen-viec `local_2a5ee447-0a55-4172-8cc4-22a5e248b6d0` | #2808 N177 web | check ĐẠT, chờ duyệt ảnh (artifact MFXis5fXwmAAFeGiN9ktXo) |
| S4 cong-viec-ui `local_fe0873ac-678a-47d1-97c7-cd620f1b4f57` | #2800 L15 · #2804 L14/L18 · #2810 L05 | cả 3 check ĐẠT, chờ duyệt (AyqB96MTuPd6YMbcVknpde · 9Wyty7mK1mWBa2mXSjhenZ · GkXiC6kNDQGjCN152Ejpnf) · đang: tab Công việc 375 (nhánh claude/tab-cv-375, check) → PR ② XM-2 mở lại 5 loại việc |
| S5 thong-bao `local_8a5ac1f1-e0d9-4e90-adb6-059ba696d4fa` | #2803 Web Push · #2806 L24 | check ĐẠT, chờ duyệt (EAjEtS2JRBc7pB86G6iDrs · 6kqx6FG8HDZehq4Pq5V39z) |
| S11 truong-buoc `local_d8d19f2b-5837-476a-9256-c989c458c478` | #2807 máy chủ · #2809 web (xếp chồng) | check ĐẠT, chờ duyệt #2809 (LVPx8c4uB48XK4zjUurxAS) |
| S8 bấm thử cuối | — | CHƯA mở: sau khi mọi PR merge |

**Thứ tự merge khi chủ SP duyệt:** #2804 → #2807 → #2809 (đổi base sang main từng cái). #2800 · #2804 · #2810 cùng sửa `thanhPhanChung.tests.ts` → gộp main trước mỗi merge. Chờ chủ SP chốt: L05 Bàn giao ✕ từng môn (plan.md "Việc để sau (09/12 đêm").
Lượt `npm run check`: tối đa 3 cả máy, session XIN PTA trước.
Ảnh duyệt: chụp bằng DỮ LIỆU THẬT trong DB demo cục bộ (chủ SP 09/12 chê panel trống do dòng giả qua route). DB worktree cũ → `npm run seed` (seed có lượt SOS có việc chính).
**DEPLOY: xong HẾT rồi mới deploy** — kèm migrate N163, N166, N169, N170, N172, A3, S3, N159 + `viec_ten` (#2797) + Web Push (push_dang_ky, khoá VAPID trên Netlify).
