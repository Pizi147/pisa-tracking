# Bàn giao Đợt 11 (phiên code)

Nhánh `claude/dot-11-case-mt-moi-sos-0739e5`, một PR, không tự gộp. Thứ tự: Việc 1 → 2 → 3 → 4 → 5 → 7 → 6 → 8 → 9 → 10.
Chạy lẻ phép kiểm: `npx tsc -p tsconfig.build.json`, rồi `PISA_CHI_TEP=prDot11Case node dist-server/server/src/tests/run.js`.

## Đang ở đâu
- Việc 1 xong: `shared/domain/chonPa.ts`, D11-1, D11-2.
- Việc 2 xong: máy hỏi mỗi MT mới còn SOS (một PA chờ, `moc_tu_luot`), D11-3 … D11-9. 50 tệp phép kiểm liên quan: 2 074 đạt, 0 lỗi. Migrate trên bản chép: chạy lại không đổi gì.

## Điều đã quyết
- Việc 2: PA chờ do sửa điểm nặng lên (E) chỉ hỏi khi MỨC SOS đổi; lưu lại điểm MT cũ không hỏi hồi tố. Đã rút vì sửa thành đạt mà trượt lại thì hỏi lại một lần.
- Việc 2: `resyncUnconfirmedPresets` chỉ áp Case đang theo lượt đó: sửa điểm MT2 sau MT3 không kéo PA chờ về hàng MT2.
- Việc 2: sửa điểm thành đạt khi chưa chọn thì PA chờ huỷ `score_fixed`; PA cũ vẫn chạy, chỉ sang "Kết quả cuối" theo luật sẵn có.
- Việc 2: `keHoachMocQuyChe` bỏ PA có `closed_reason` để PA "Được thay" giữ mốc. `taoPaChoChon` không nhận `actor` (không dùng tới).
