# PR-89 · Sửa hạn Báo cáo PH cho nhiều lớp một lần (N298 ⑧)

**Model:** Opus 5.5 · high (B: Sonnet 5.5 · high). **Mở khi:** PR-C và PR-85 đã merge (cùng `PanelTheoDoiBc.tsx`). Worktree mới từ `origin/main`. **Bấm thử:** ① ĐỦ (đụng hạn việc ở Công việc + quyền). **Migrate:** không (bảng `bao_cao_ph_han` đã có từ PR-77).
**Luật:** N298 ⑧, N281, N234 (`plan.md` ở gốc). K3, K4, K5, K7, K13, K17–K20, K22.
**Đọc:** mô tả #3218 (PR-77) · `server/src/classes/{theoDoiBcPh,baoCaoPh,dotBaoCaoPh}.ts` · `web/src/modules/congViec/PanelTheoDoiBc.tsx` · ô sửa hạn ở `web/src/modules/classes/TabBaoCaoPh.tsx`.

## Làm
1. Panel theo dõi của đợt: hạn (nay chỉ đọc) bấm được → hộp nhỏ `ONgay` ngay dưới, dùng lại thành phần của PR-77. Lưu ngay, "✓ Đã lưu · Hoàn tác".
2. Hạn mới áp cho mọi lớp trong dòng đó, cả lớp đã đủ, để dòng không tách đôi. Lớp có hạn riêng ở dòng khác không đổi.
3. Chỉ đợt tuần / tháng lớp FT. Progress, Final, Checkpoint: hạn chỉ đọc như nay.
4. Quyền ở máy chủ: Head, GĐCN, Admin, QT của chi nhánh đó; người khác 403.
5. Một lệnh, một giao dịch: lưu hết hoặc không lưu lớp nào. Hoàn tác trả từng lớp về đúng hạn trước đó (hạn tính hoặc hạn đã sửa). Lớp vừa bị người khác đổi hạn: báo tên lớp, không ghi đè im lặng.
6. Khoá dòng `bc-dot:{cn}:{hạn}:{tên}` có chứa hạn: sau khi lưu panel phải ở nguyên với khoá mới, không đóng, không báo "không còn trong danh sách".
7. Nhật ký từng lớp: ai sửa, hạn cũ → mới.

## Không làm
Ô tích chọn lớp, màn mới, sửa hạn hàng loạt ở nơi khác.

## Xong khi
Kế hoạch `ke-hoach-pr89.md` (≤ 60 dòng) PTA duyệt trước khi code · phép kiểm từng ý · số câu SQL của lệnh lưu không tăng theo số lớp, trần ở `tocDoDuong.ts` · bấm thử Head, GĐCN, Admin, QT, GV, TVV + ảnh cả màn · check EXIT 0 · PR mở, gửi PTA ảnh. Không merge, không deploy.

## Thêm 20/12 đêm
- Làm TRƯỚC PR-85, cùng session, trên nhánh của đợt 2 (`prompt-dot-2-chung.md`); dòng "Mở khi" ở đầu tệp hết hiệu lực. Không mở PR riêng, không check đầy đủ riêng.
- PTA duyệt kế hoạch 20/12 đêm: kéo hạn sớm cả dòng → mỗi GV MỘT tin (nhiều lớp thì ghi "n lớp", mở Công việc; một lớp thì như nay) · Hoàn tác khi một lớp đã bị người khác đổi: trả các lớp còn lại, nêu tên lớp giữ nguyên · hạn lùi quá 30 ngày: không chặn, có Hoàn tác.
