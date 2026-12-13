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
- Đảo rà #2683 (1) (PTA 14/12, khuôn 1.3 — trái N140 "kể cả khi GV cũ hết vai — người quản lý xử lý thay"): GV cũ mất vai / nghỉ khi Case
  còn giữ → KHÔNG thả ngay (`banGiaoCaseCho` bỏ `cu_con_lam`). Head chi nhánh em (`headCua`) có việc Kết quả PA kỳ cuối ở "Của tôi" kèm "· làm thay {tên}"
  (`giuMatVai`, trường `thayCho`); người giữ + sổ nghĩa vụ vẫn GV cũ, người thực hiện = Head. Xong kỳ cuối → chờ GV lớp mới nhận như thường; Head vẫn có
  "Bàn giao ngay" (K2); cấp lại vai → `veLaiNguoiCu`. Sửa T07, T07b, Rà #2683 (1), Rà #2689 (1), (2)(5); thêm T07d.
- Phép kiểm: `tests/prN219A2.tests.ts` (7) + sửa prN83ViecCu, prSos (6), prPa (PA8, PA12) theo luật mới. Chạy lọc 31 tệp liên quan: đạt hết.

## Số đo `/my-work` (bản chép thật đã migrate, trước = main 5a03c8c97 → sau)
GV21 59 → 59 câu · da-xong 23 → 23 câu (3510 → 3457 dòng) · GV49 40 → 40 · da-xong 22 → 22 · Head35 58 → 58 · tất cả 70 → 70 câu. Thời gian trong độ dao động.
Đảo rà #2683 (1), cùng bản chép, trước (f50f826) → sau: GV21 48 → 48 · da-xong 23 → 23 · GV49 40 → 40 · 22 → 22 · Head35 58 → 59 · tất cả 70 → 71
(+1 câu `giuMatVai` chỉ với vai Head / Quản trị và chỉ khi có Case đang giữ). `tocDo.run` 93/93 đạt.

## [XM] / giới hạn
- [XM] Kỳ đã quá hạn của Case có chủ khác GVBM lúc hạn → về GVBM lúc hạn (② của #2882), không về chủ Case.
- Em chuyển sang chi nhánh khác: người lớp cũ vẫn giữ nếu còn vai ở chi nhánh lớp cũ.
- (PTA chấp nhận, ghi vào mô tả PR) Head làm thay chỉ dòng Kết quả PA (kỳ cuối); Head vẫn sửa được từ panel Case (`coVaiPhu` không chặn) nên không ai kẹt. Thêm PA / Mô tả / Xác nhận Case của Case đang giữ mà chủ mất vai không chuyển sang Head (Case giữ thường có PA chạy).
- PTA 14/12: KHÔNG chờ A4 (#2896). Tới lượt check → `/ponytail-review` → PR trên main hiện tại. A4 merge thì PTA nhắn rebase (`hanTheoLuat` + `ghiHanMoi`) + chạy lại tệp kiểm liên quan.

## Check 14/12 lần 1: đỏ 3 (đã sửa, lọc 15 tệp 592 đạt)
- prR1 L1: Case dựng có kỳ chưa xong → nay GIỮ (N140); phép kiểm: còn `cho_chuyen` thì Head "Bàn giao ngay" rồi mới chờ nhận; không giữ → luồng thả cũ. Mô tả PR: "đổi E-4 theo N140".
- CVM2b-7b (lỗi mã, viecDaXong): chủ lúc hạn theo lần chuyển = người ghi kỳ (`observer_user_id` lần ghi đầu) → kỳ của họ; còn lại như cũ (7c vẫn về GVBM lúc hạn).
- VN3-2 (lỗi mã, mywork `coTheThemPa`): chủ Case nhận "Thêm PA" chỉ khi đang giữ hoặc đã dạy đúng kỹ năng cho em (C02 `giuViec`). "Làm thay" chỉ Kết quả PA nên không lọt.
- PTA 14/12 (thay cách sửa 7b): kỳ đã ghi thuộc người ghi lần đầu nếu lúc ghi họ là chủ Case (chủ nay hoặc người cũ của lần chuyển từ ngày ghi) — gộp 7b + 7e (mới);
  ghi sau hạn chỉ khi Case đã sang chủ khác sau hạn. Head làm thay (chủ lúc ghi mất vai ở chi nhánh em, Head = `headCua`) → Việc đã xong của Head, chữ "làm thay {tên}"
  (T07d assert); sổ / Phụ trách vẫn GV cũ. Câu thêm chỉ với Head / QT khi có kỳ chính họ ghi trên Case người khác.
  (PTA chấp nhận, ghi mô tả PR) Giới hạn: "làm thay" suy từ vai HIỆN TẠI của GV cũ — GV cũ được cấp lại vai thì dòng về GV cũ.
- ponytail-review: -2 dòng có thể gộp ở mywork (`thayToi`/`laThay`, điều kiện `thay` lặp) — chưa sửa, ghi PR.

## Còn lại
Rebase 14/12 lên 3f019cb07 (A1 #2897 + A4 #2896): xung đột chỉ run.ts (dòng nạp tệp). Lọc 17 tệp 617 đạt, tsc sạch. Mô tả PR nháp ở scratchpad `pr-n219-a2.md` (bảng E, G, H1, F1, F4).
Chờ PTA nhắn "tới lượt" → `npm run check` → push → PR (thay #2882), không merge.
