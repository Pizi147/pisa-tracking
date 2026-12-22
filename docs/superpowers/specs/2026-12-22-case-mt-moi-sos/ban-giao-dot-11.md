# Bàn giao Đợt 11 (phiên code)

Nhánh `claude/dot-11-case-mt-moi-sos-0739e5`, một PR, không tự gộp. Thứ tự: Việc 1 → 2 → 3 → 4 → 5 → 7 → 6 → 8 → 9 → 10.
Chạy lẻ phép kiểm: `npx tsc -p tsconfig.build.json`, rồi `PISA_CHI_TEP=prDot11Case node dist-server/server/src/tests/run.js`.

## Đang ở đâu
- Việc 1 xong: `shared/domain/chonPa.ts`, D11-1, D11-2.
- Việc 2 xong: máy hỏi mỗi MT mới còn SOS (một PA chờ, `moc_tu_luot`), D11-3 … D11-9. 50 tệp phép kiểm liên quan: 2 074 đạt, 0 lỗi. Migrate trên bản chép: chạy lại không đổi gì.
- Việc 3 xong: chọn PA ở máy chủ (`cases/chonPa.ts`, `xacNhanPaQuyChe` nhận `chon` + `thayIds` + `lyDo`), D11-10 … D11-20. Web mới gửi tối thiểu (`batDau`, `chon: 'them'`); màn thật ở Việc 8.

## Điều đã quyết
- Việc 2: PA chờ do sửa điểm nặng lên (E) chỉ hỏi khi MỨC SOS đổi; lưu lại điểm MT cũ không hỏi hồi tố. Đã rút vì sửa thành đạt mà trượt lại thì hỏi lại một lần.
- Việc 2: `resyncUnconfirmedPresets` chỉ áp Case đang theo lượt đó: sửa điểm MT2 sau MT3 không kéo PA chờ về hàng MT2.
- Việc 2: sửa điểm thành đạt khi chưa chọn thì PA chờ huỷ `score_fixed`; PA cũ vẫn chạy, chỉ sang "Kết quả cuối" theo luật sẵn có.
- Việc 2: `keHoachMocQuyChe` bỏ PA có `closed_reason` để PA "Được thay" giữ mốc. `taoPaChoChon` không nhận `actor` (không dùng tới).
- Việc 3: PA đang chờ Kết quả cuối vì MT trước đạt (`dat_ky_vong`) coi là đã tới mốc.
- Việc 3: nhật ký ghi `paDoi`, không dùng lại khoá `paGvThay`: `moLaiPaN157` quét khoá cũ và sẽ mở lại PA đã "Thay". Hoàn tác vẫn đọc nhật ký cũ (4 cột), cột mới giữ nguyên.
- Việc 3: thẻ Head cũ chỉ tự rút khi GV gửi lựa chọn cho MT mới; Hoàn tác lựa chọn không mở lại thẻ. `giu` khi chính PA chờ đó đang chờ Head: vẫn chặn "Đang chờ Head duyệt".
- Việc 3: ghi kết quả lần đầu cho PA quy chế chưa xác nhận (đường ngầm) coi là Chạy thêm.
- Việc 3: PA của GV được kéo mốc vẫn đếm "x / tổng" buổi. PA ở Case kia mà người bấm không sửa được thì không vào danh sách (gửi mã đó → 400).
- Việc 3, lỗi có sẵn đã sửa: web gửi ngày Bắt đầu sai tên (`startedDate`, máy chủ đọc `batDau`) nên ngày lùi bị bỏ qua lúc Xác nhận PA.
- Việc 3: "còn PA đang chạy" tính theo HV + kỹ năng, kể cả PA ở Case khác; phép kiểm cũ dựng nhiều PA cho một HV nay gửi `chon: 'them'`.
