# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 09/12 khuya — chủ SP đi vắng, bảo "tự chủ động". Cả máy một check một lúc. Không deploy.
Merge 09/12 chiều–khuya: #2829–#2838, #2840, #2844, #2846 (+ ghi chép PTA #2839, #2841–#2843).

## Tra nhanh (grep / đoạn — đừng đọc cả tệp)
| Cần | Lệnh |
|---|---|
| Luật một mã | `grep -n "^| N18[0-3] \|^| N130 \|^| N157 " plan.md` |
| Việc để sau | `grep -n "Việc để sau (09/12" plan.md` |
| Tiến độ trên lớp (yêu cầu chủ SP) | `grep -n "Tiến độ trên lớp ở CẢ" plan.md` · mockup `thiet-ke/v37/` |
| Khối đợt | `docs/superpowers/specs/2026-12-09-lam-not/` |
| PR mở | `gh pr list` |

## PR chờ chủ SP (đổi giao diện — duyệt ảnh cặp, không merge qua đêm)
| PR | Việc | Ảnh |
|---|---|---|
| #2845 S12 | Tiến độ trên lớp hồ sơ Lớp + HV, ghi cả lớp (migrate bảng `tien_do_lop`) | `C:\Users\Admin\AppData\Local\Temp\claude\s\954479116229\scratchpad\anh-s12\cap-*.png` (đã gửi) |
| #2847 S9 PR 3 | N157 "n / 3 PA đang chạy" | `...\s\462359190211\scratchpad\anh\*-n157-*` (đã gửi) |
Auto mode chặn PTA merge PR session con khi chủ SP chưa nói "Merge #…" / chưa duyệt ảnh.

## Session con
| Session | Trạng thái |
|---|---|
| S9 `local_2ea3db69-ad40-4bb0-84aa-95bf75b4e7d6` | #2847 chờ duyệt; xong thì archive |
| S12 `local_b0e98bd9-a363-4d78-9bcd-3493d256e75a` | #2845 chờ duyệt; xong thì archive |
| S8 `local_1d92d336-…` | xong, auto mode không cho archive — chủ SP tự archive |

## Deploy (chỉ khi chủ SP bảo)
migrate `viec_ten` (#2797) · Web Push (`push_dang_ky` + khoá VAPID Netlify) · migrate `prL05c7` (#2827) · `prN182` (#2835) · `prN182b` (#2844) · `prTienDoLop` (#2845, sau merge).

## Ghi chép PTA
Sửa plan.md: script Python ghi tệp UTF-8; TRƯỚC merge luôn `git diff --numstat origin/main...HEAD` (09/12 #2842 lỡ đổi cả tệp CRLF, bù #2843).
