# Bàn giao N219 A2 (session n219-a2, nhánh `claude/n219-a2-92363b`)

Cập nhật 14/12. Ghi đè ở mỗi mốc.

## Đã làm (code xong, phép kiểm xanh, chưa chạy check đầy đủ)
- #2882 áp chọn lọc: bỏ ① chủ tạm + migrate prN207 (trái N217); giữ ② (kỳ quá hạn → người lúc hạn) + N208 (Đã hoàn thành theo người lúc hạn kỳ).
- Đường 1 · `lopChuCase` → `phanCongCuaLuot` (`cases/owner.ts`): Case / PA sinh từ lượt lớp em đã rời → người giữ phần đó ở lớp CŨ lúc em rời
  (phân công hiệu lực ngày `ended_at - 1`, còn vai). Lớp cũ không ai còn làm → lớp đang học. Dùng ở `suggestCaseOwner`, thừa kế chủ (`sos.ts`), bổ trợ (`boTro.ts`).
- Đường 2 · migrate `prChuCaseLopMoi`: khoá đã có trên bản chép thật (02/12) và DB mới ghi sẵn → không chạy lại. Dọn dữ liệu cũ để A5.
- Đường 3 · bỏ `banGiaoPaQuyChe` (`sosAuto.ts`, `luatLoTrinh.ts`): chuyển lớp FT → FT không đổi người làm PA quy chế.
- Đường 4 · `nguoiGiuKetQua` (`giuKetQua.ts`): kỳ chưa tới hạn → chủ Case, không GVBM lớp hiện tại (Bổ trợ / Mini Test giữ luật cũ). `viecDaXong.ts` khớp Công việc cho kỳ ghi sau hạn.
- Đường 5 · N140 `kyCuoiXong` đã đúng ở main; thêm phép kiểm hồi quy kiểu Case 237.
- Quyền đi cùng việc (`permissions.ts` `giuViec`, `Ctx.nguoiGiu`): chủ Case sửa Case + ghi Kết quả PA khi em đã rời lớp; Hoàn thành chỉ khi người đó đã dạy đúng kỹ năng
  cho em (GVCN nếu Case không kỹ năng) ở một lớp em từng học — giữ C02 / RB-6. Luật cũ xét trước, câu SQL chỉ khi cần.
- Phép kiểm: `tests/prN219A2.tests.ts` (7) + sửa prN83ViecCu, prSos (6), prPa (PA8, PA12) theo luật mới. Chạy lọc 31 tệp liên quan: đạt hết.

## Số đo `/my-work` (bản chép thật đã migrate, trước = main 5a03c8c97 → sau)
GV21 59 → 59 câu · da-xong 23 → 23 câu (3510 → 3457 dòng) · GV49 40 → 40 · da-xong 22 → 22 · Head35 58 → 58 · tất cả 70 → 70 câu. Thời gian trong độ dao động.

## [XM] / giới hạn
- [XM] Kỳ đã quá hạn của Case có chủ khác GVBM lúc hạn → về GVBM lúc hạn (② của #2882), không về chủ Case.
- Em chuyển sang chi nhánh khác: người lớp cũ vẫn giữ nếu còn vai ở chi nhánh lớp cũ.
- Khuôn 1.3 "GV cũ mất vai: Head làm thay" khác mã hiện tại (T07: thả thành chờ GV lớp mới nhận). Đã hỏi PTA 14/12, chưa trả lời — chưa đổi.

## Còn lại
Chờ lượt `npm run check` → rebase origin/main → `/ponytail-review` → PR (thay #2882), không merge.
