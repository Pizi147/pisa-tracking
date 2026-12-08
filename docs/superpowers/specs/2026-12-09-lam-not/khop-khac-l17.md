# L17 · Tiêu đề panel việc chính SOS — khớp / khác

Luật: chủ SP 07/12 (L17) — tiêu đề panel SOS = badge cấp SOS + "MT# – Tên HV".
Mockup: `thiet-ke/v35/cong-viec.html#mk=c1` (`v35-cong-viec.js` nhánh `sos-cha`), ghi chú `thiet-ke/v35/cong-viec-ghi-chu.md` dòng 27, 57.
Code: `web/src/modules/congViec/PanelViec.tsx` (`PanelViecChinhSos`, `dau.tieu` sẵn có của `KhungPanel`) · `server/src/yThuc/sosCha.ts` (`chaCuaLuot` trả thêm số MT · cấp SOS · tuần thi, cùng câu) · `web/src/modules/yThuc/kieu.ts`.

## Bảng truy vết khung → thành phần → ảnh

| Khung | Ý | Thành phần web | Ảnh | Kết luận |
|---|---|---|---|---|
| c1 | Chip "SOS 3" đầu tiêu đề | `ChipSos` sẵn có (bấm = hộp "Vì sao SOS n", như mọi chip SOS) | sos-1440 · sos-375 | KHỚP |
| c1 | "MT2 – Nguyễn Minh An", tên là link hồ sơ | `dau.tieu`: `MTn – ` + `Link` hồ sơ HV | sos-1440 · sos-375 | KHỚP |
| c1 | Dòng phụ "MB FT 101 · W4 NOV" (MT không lặp, tên không lặp) | `dauViec({ em: null, lop, ngCanh: tuần })` | sos-1440 · sos-375 | KHỚP |
| (mở ngoài Công việc) | Đang theo dõi · Case ở hồ sơ · việc con mở việc chính: dòng dựng tay không có số MT / SOS / tuần | lấy từ `cha` (`GET /tuyen/phoi_hop/{lượt}`) | — | KHỚP (kiểm mã) |
| (thêm, PTA 09/12) | Mở dòng / Đang theo dõi / link việc con khi lượt KHÔNG còn việc chính (N134: điểm hoặc mức SOS đổi → hệ thống bỏ mọi việc con, lượt về SOS tạm) — trước: panel chỉ còn Tuyến, không lý do | hộp chữ "Lượt này không còn việc chính: … Tuyến bên dưới giữ lịch sử." + làm mới Công việc (dòng cũ biến mất) | hetcha-1440-thu (giả lập `cha: null`, chỉ để soi) | Sửa — không hiện mô tả SOS / phụ trách: N134 lượt này không có việc chính nên không có người phụ trách; điểm · mức SOS vẫn ở tiêu đề + bước "Máy báo SOS" của Tuyến. Dữ liệu cũ (SOS trước 01/12) không vào đường này: N166 xoá cả tuyến + theo dõi + chuông |
| c1 | ⓘ cạnh ✕ | — | sos-* (còn ⓘ vì nhánh tách từ main) | BỎ ở PR L15 #2800 |
| c1 | Tuyến gọn, bước chỉ ghi điều mới | — | — | PR L18 / L14 sau |

## Thao tác TRƯỚC → SAU

| Trước | Sau | Lý do |
|---|---|---|
| Tiêu đề "SOS · {HV}", dòng phụ {HV} (link) · lớp | Chip SOS n · "MTn – {HV}" (link) · dòng phụ lớp · tuần thi | L17 |
| — | Bấm chip SOS ở tiêu đề mở hộp "Vì sao SOS n" | Dùng lại `ChipSos` (cùng hành vi mọi nơi) |
| Lượt không còn việc chính: panel chỉ có Tuyến, không lý do | Hộp chữ nêu lý do + Công việc tự làm mới | bị chặn thì nói lý do (PTA 09/12) |

Không mất thao tác: link hồ sơ HV chuyển từ dòng phụ lên tiêu đề.

## Ảnh

Dữ liệu THẬT, không route giả (PTA 09/12): seed hiện tại đã có lượt SOS có việc chính (bộ `sosV3Seed`, lớp MB FT 101) — lượt 152 Ngô Bảo Châu · SOS 3 · MT2 W3 AUG, GVCN Trần Ngọc Hà (uid 7), 4 việc con cùng lúc,
Mô tả việc chính, Case & phương án, Kết quả / ghi chú, + Việc con. DB demo cũ của worktree mất các lượt này vì seed trước N166 rồi dev server chạy migrate N166 (seed mới đặt sẵn khoá N166 = '' nên giữ) → chỉ cần `npm run seed`, không sửa seed.
Ảnh `that-{1440,375}-{truoc,sau}.png` (+ `that-375-*-day.png` cả trang), mockup `mk-c1-{1440,375}.png` (scratchpad `l17\`, không commit). ⓘ cạnh ✕ bỏ ở #2800; Tuyến gọn ở #2804.

## Tốc độ + compute

`chaCuaLuot` (chỉ đường panel một lượt, không ở danh sách): thêm 3 cột vào câu sẵn có (`a.attempt_no`, MAX cấp SOS, tuần thi) — 0 câu thêm, 0 request thêm.
