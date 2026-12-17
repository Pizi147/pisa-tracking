# Khớp / khác · PR-62 — panel việc + Case / PA

Nguồn: `ke-hoach-don.md` mục PR-62 (ý 1–5). Luật: K1, K4, K5, K6, K8, K9, K17. Bấm thử mức ① (GV 7, QT 1 + agent `nguoi-dung-bam-thu` mọi vai).

## Thao tác TRƯỚC → SAU

| Chỗ | TRƯỚC | SAU | Phép kiểm / ảnh |
|---|---|---|---|
| ① Ô Hạn đầu panel, việc đã xong | Lấy hạn "việc tiếp" của Case → "⚠ 15/12" đỏ dù việc đã xong; có khi hạn của PA khác hoặc "—" | Việc xong: hạn của CHÍNH dòng việc, chữ thường, không ⚠. Hạn trên thẻ PA vẫn đỏ (trạng thái sống của Case) | ảnh 1, 3, 7 |
| ① Dòng "Kết quả PA · kỳ n · Xong" ở Đã hoàn thành (link `?tt=da&viec=action:{PA}`) | Cùng khoá với kỳ đang mở của PA đó → panel ra form kỳ đang làm, hạn đỏ, "chưa chốt" | Ở Đã hoàn thành, dòng đã xong đi trước; panel ra dòng "Hoàn thành dd/mm · người", Hạn của kỳ đã xong, khối gọn (như XM-2) | ảnh 7 |
| ② "còn n / N HV" ở panel nhóm khi Thêm PA | Thêm PA = coi như đã làm HV đó → "còn" tụt | Chỉ tính đã làm khi lưu đúng PA của dòng việc; Thêm PA không đổi số | ảnh 2 |
| ③ Esc ở ô chọn người trong hộp tự bắt Esc (thanh lọc "Chọn người", Một GV, hộp nhỏ…) | Hộp đưa focus về nút → ô rời → tự chọn người duy nhất đang khớp | Esc = bỏ chữ gõ, không chọn ai. Esc trong ô: lần 1 đóng danh sách, lần 2 xoá chữ (giữ nguyên) | ảnh 4 |
| ③ Ô Theo dõi đầu panel: bấm "Thêm người" rồi Esc | Con trỏ còn ở nút ngoài hộp → Esc đóng CẢ panel | Hộp nhỏ nhận con trỏ khi mở → Esc chỉ đóng hộp, con trỏ về nút (mọi `HopNho`) | ảnh 8 |
| ⑤a "✓ Đã thêm PA · Hoàn tác" | Có thể nằm ngoài tầm nhìn (thân dài) | Tự cuộn tới gần nhất | ảnh 2 |
| ⑤b Khối "PA đang chạy" | Gộp mọi PA cùng lớp, hạn dòng = hạn sớm nhất → lệch hạn từng HV trong panel | Gộp cùng lớp CÙNG hạn (như c17 Kết quả PA); khoá dòng `pdc-lop:{lớp}|{hạn}` | ảnh 5, 6 |
| ⑤c Nút lưu khi quyết định Thay PA / Kết thúc PA | "Thay PA" / "Kết thúc PA" (trùng tên lựa chọn) | "Lưu thay PA" / "Lưu kết thúc" (+ bản Anh); `panelUx3` vẫn đòi 5 nhãn khác nhau | `panelUx3.tests.ts` |
| K9 chữ xuống dòng | "Phương án · 3" tách "· 3"; "KQ W2 DEC" tách giữa | Nhãn mục một dòng; "KQ W…" và mã tuần không ngắt (nbsp) | ảnh 8 (1280) |
| Mọi thao tác cũ | — | GIỮ: Thêm PA, Hoàn tác, Lưu nháp, Lưu kết quả, đổi người, Theo dõi, Giao việc, Mở lại | bấm thử |

## Không làm / không tái hiện

- **④ Chip tên người xuống dòng:** không tái hiện. Đã soi ở 1440 và 1280: hộp Thêm người theo dõi, ô Theo dõi đầu panel (4 người tên dài), Phụ trách và Theo dõi trong form Giao việc. Chip đều một dòng. Không sửa (PTA 17/12).
- **⑤b "lệch người":** không tái hiện với dữ liệu GV 7. Không đoán sửa (PTA 17/12).
- Khoá trùng `action:{PA}` giữa dòng đã xong và kỳ đang mở là ở máy chủ (`server/src/phanTich/viecDaXong.ts`); PR này chỉ sửa phía web (ưu tiên dòng đã xong khi đang ở Đã hoàn thành). Đổi khoá máy chủ: PR riêng nếu PTA muốn.

## Người dùng bấm thử (agent Opus 5.5, skill `nguoi-dung-bam-thu`)

9 tình huống × 5 vai (GV, GVCN, Head, TVV, QT). 5 mục tiêu chạy đúng. Ảnh: `C:\Users\Admin\AppData\Local\Temp\claude\s\704054184537\scratchpad\bam-thu\anh\` (không commit).

- **Đã tự sửa (Hiển nhiên):** dòng đã xong mở ra kỳ đang làm; ô Hạn việc xong; Esc sau "Thêm người" đóng cả panel; nút "Kết thúc PA" trùng tên; "Phương án · 3" và mã tuần vỡ dòng.
- **Cần thiết (chủ SP quyết):**
  - Theo dõi trong panel nhóm Kết quả PA chỉ gắn Case của HV đang chọn (`CaseLo.tsx`, L53) — đề xuất dời ô xuống thân Case từng HV.
  - Số đếm lệch giữa đầu trang, Công việc và Nhắc việc (Nhắc việc tách từng PA, Công việc gộp).
  - Hoàn tác kết quả PA làm mất chữ vừa ghi — đề xuất mở lại form với chữ đã lưu.
  - Hoàn thành Case không có "✓ Đã lưu · Hoàn tác" (chỉ "Sửa" / "Mở lại").
- **Nâng cấp:** PA đang chạy ghi tên HV thay "1 HV"; một kiểu chi tiết dòng cho cùng một PA; chip Phụ trách "Đổi" thay ✕; ô Theo dõi vào thẳng ô gõ, bỏ "0 / 20", họ tên đủ; Thay PA không chọn sẵn đúng loại đang thay; danh sách trái cập nhật ngay khi panel nhóm đổi; nút Nhắc việc nổi đè cột Hạn; "Đang ở Case W1" dễ nhầm tuần.
- **Ngoài luồng:** cảnh báo React "thứ tự hook đổi" ở console (có từ trước); `ChonPhuTrach.tsx` không còn nơi dùng.

## Bảng K19

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| D1 [M] | Link `?tt=da&viec=` tới việc đã xong ra đúng việc đã xong (không ra kỳ đang mở cùng khoá); việc còn mở vẫn mở như cũ | bấm thử ảnh 7; `npm run check` |
| D5 [B] | Việc đã xong mở xem được, có Hạn đúng, Theo dõi thêm được | ảnh 7, 8 |
| E1 [B] | "✓ Đã thêm PA · Hoàn tác" luôn trong tầm nhìn | ảnh 2 |
| U5 [M] | Ô Hạn việc xong không "—" khi việc có hạn | ảnh 7 |
| U7 [Đ] | "PA đang chạy" chỉ gộp cùng lớp cùng hạn; khác hạn thì tách | ảnh 5, 6 |
| C (gộp lô) | "còn n / N" chỉ tụt khi lưu đúng PA của dòng | ảnh 2 |

Ảnh (không commit, K14): `C:\Users\Admin\AppData\Local\Temp\claude\s\704054184537\scratchpad\anh\`.
