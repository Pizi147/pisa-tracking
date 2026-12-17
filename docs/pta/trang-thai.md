# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc. Không chép lại luật (plan.md 1.6) — chỉ con trỏ + việc đang dở.

Cập nhật: 18/12 sáng — **ĐÃ DEPLOY 18/12 02:29** DB `pisatracking-261218` (main 9e8321d93, tới #3202). Đợt N273 (PR-52→60) + đợt dọn (PR-61→64) + chuông màu A + nút "?" HD5 + 5 sổ tay PDF đều đã lên web. Không còn session / PR đang chạy.

## Việc kế tiếp
- Chủ SP sáng 18/12 thuyết trình + hướng dẫn công ty dùng web (nhất là TVV, BPXL, Admin). Nguồn: 5 sổ tay `docs/cam-nang/` + nút "?" `shared/huongDan/`.
- Giữ DB 261211 ~1 tuần làm đường lùi rồi xoá; DB `-demo` chưa migrate.
- QL đặt điểm đầu vào 1 lộ trình FT (migrate PR-LC nhắc).

## Việc để sau (chưa giao)
- Test › Quá hạn chấm "0 bài" (`KhoiNo.tsx`) — chủ SP: chưa vội.
- Tốc độ: d1 1242 câu `/my-work` (cần log máy thật) · `/my-work` GV 30 N+1.
- PR-62 "Cần thiết" còn lại, PTA chưa đề xuất: ô Theo dõi panel nhóm chỉ gắn Case HV đang chọn (`CaseLo.tsx`) · số đếm lệch đầu trang / Công việc / Nhắc việc.
- Không tái hiện (cần ảnh / tài khoản): chip tên xuống dòng · PA đang chạy lệch người · Đang theo dõi › Vận hành TVV việc tay xong vẫn ở nhóm đang làm.
- Danh sách cũ: `grep -n "Việc để sau (1[78]/12" plan.md`.

## Tra nhanh
| Cần | Lệnh |
|---|---|
| Nhật ký deploy | `grep -n "ĐÃ DEPLOY 18/12" plan.md` |
| Cách deploy | `DEPLOY_2026-10.md` 15 dòng đầu + memory `deploy` |
| Đợt N273 + dọn | `docs/superpowers/specs/2026-12-18-n273/` (`ke-hoach.md`, `ke-hoach-don.md`, `khop-khac-pr5x/60/61/62/63/64.md`) |
| Luật mới | `grep -n "^| N27[2-7] " plan.md` |
| Hướng dẫn | đề bài `docs/superpowers/specs/2026-12-17-huong-dan-cong-viec/de-bai.md` · nút "?" `shared/huongDan/*.ts` · sổ tay `docs/cam-nang/` (sinh lại `sinh.mjs`) |
| Rà toàn web 16/12 | `docs/superpowers/specs/2026-12-16-ra-toan-web/` |
| PR / CI | `gh pr list` |
