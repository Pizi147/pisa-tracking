# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 08/12 khuya (sau khi máy khởi động lại) — đợt LÀM NỐT (`docs/superpowers/specs/2026-12-09-lam-not/00-ke-hoach.md`). Merge tối nay: #2777–#2782, #2773, #2779, #2785, #2786–#2791 (pta), #2790.

## Tra nhanh (grep / đoạn — đừng đọc cả tệp)
| Cần | Lệnh |
|---|---|
| Luật nghiệp vụ một mã N… | `grep -n "^| N140 " plan.md` (đổi số) |
| Mọi luật đợt này | `grep -n "^| N15[0-9] " plan.md` |
| Khối đợt đang chạy (mục 4) | `grep -n "ĐỢT LÀM NỐT 09/12" plan.md` + `docs/superpowers/specs/2026-12-09-lam-not/00-ke-hoach.md` |
| Việc để sau / backlog | `grep -n "Việc để sau\|\[XM\]" plan.md` |
| Đề bài + spec đợt | `ls docs/superpowers/specs/2026-12-06-ra-soat/` |
| Bàn giao session code | `docs/superpowers/specs/2026-12-06-ra-soat/ban-giao-<tên>.md` |
| Khối cũ 27/10 → 08/11 | `grep -n "<từ khoá>" docs/pta/luu-tru-plan-muc4-den-0811.md` |
| PR mở / CI | `gh pr list` · `gh pr checks <số>` |
| Session con | `list_sessions {"linked": true}` |

## Quyết định PTA chưa vào plan.md
- Ý 17.4 #3–#7 chỉ là chuông (S5) · S3 N167: bước máy sinh phụ trách sửa hạn thẳng, việc con tạo tay giữ N119 ② · tên ghi đè tách PR riêng có số đo · dòng qua_han việc trả lại giữ.
- #2788 lô Trao đổi với PH: BỎ ⋯ (không gì để sửa), thêm khối Nhật ký gập · dòng 2 đầu lô làm theo mockup.

## Session con (local_…)
| Session | PR | Đang ở / bước tiếp |
|---|---|---|
| S2 vi-pham `local_ca9abdc3-7243-4b6e-a15c-b1a14d353844` | #2783 N159 → #2784 N174 → ui-b (chồng) | chủ SP DUYỆT ảnh #2784 + bộ B. Gộp main vào n159 → n174 → ui-b, MỘT check ở đỉnh ui-b → PTA merge theo thứ tự, đổi base sang main từng cái |
| S3 tuyen-viec `local_2a5ee447-0a55-4172-8cc4-22a5e248b6d0` | #2790 ✓ · #2792 nháp N167 quyền | sửa P2 (requireDoc trước ghi ở 5 hàm giaoViec) + 2 P3 mgmttasks → check → merge. Rồi PR tên ghi đè, N177 phần ô "Tạo việc" khi dừng giữa chừng |
| S4 cong-viec-ui `local_fe0873ac-678a-47d1-97c7-cd620f1b4f57` | #2788 N171 · #2794 L13 | chủ SP DUYỆT cả hai; MỘT check chung → merge. Tiếp: L15 bỏ ⓘ → L17, L18, L14, L05 + XM-2, L24, tab 375 |
| S5 thong-bao `local_8a5ac1f1-e0d9-4e90-adb6-059ba696d4fa` | #2793 chuông L43/L44 + N177 chuông | xung đột main → gộp, check → merge. PR 2 Web Push: mockup `thiet-ke/2026-12-08-thong-bao-day/` chủ SP DUYỆT |
| S10 ket-luan-ft `local_bd765b91-af9e-47b0-af6a-8baf220c6dc6` | (chưa mở) N178 | check đầy đủ → PR → merge |
| S9, S1, S6, S7, mockup-v35 | — | XONG, archive |
| S8 bấm thử cuối | — | CHƯA mở: sau khi mọi PR trên merge |

Lượt `npm run check`: tối đa 3 cả máy, session XIN PTA trước. Đang chạy: S2, S10, S4 · hàng chờ: S5 → S3.
N179 ① chủ SP chốt (a): không danh sách tích, Đề nghị bỏ qua ⋯ (#2789); Case/PA panel SOS gập sẵn (#2791).
**DEPLOY: xong HẾT rồi mới deploy** (chủ SP 08/12) — kèm migrate N163, N166, N169, N170, N172, A3, S3, N159.
