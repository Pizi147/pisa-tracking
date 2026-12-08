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
| (mở ngoài Công việc) | Đang theo dõi · Case ở hồ sơ · việc con mở việc chính: dòng dựng tay không có số MT / SOS / tuần | lấy từ `cha` (`GET /tuyen/phoi_hop/{lượt}`) | — | KHỚP (kiểm mã; demo DB không có lượt nào đang có việc chính SOS để chụp) |
| c1 | ⓘ cạnh ✕ | — | sos-* (còn ⓘ vì nhánh tách từ main) | BỎ ở PR L15 #2800 |
| c1 | Tuyến gọn, bước chỉ ghi điều mới | — | — | PR L18 / L14 sau |

## Thao tác TRƯỚC → SAU

| Trước | Sau | Lý do |
|---|---|---|
| Tiêu đề "SOS · {HV}", dòng phụ {HV} (link) · lớp | Chip SOS n · "MTn – {HV}" (link) · dòng phụ lớp · tuần thi | L17 |
| — | Bấm chip SOS ở tiêu đề mở hộp "Vì sao SOS n" | Dùng lại `ChipSos` (cùng hành vi mọi nơi) |

Không mất thao tác: link hồ sơ HV chuyển từ dòng phụ lên tiêu đề.

## Ảnh

Demo DB không có dòng `sos_cha` (việc chính SOS) cho người nào → ảnh chụp bằng một dòng việc chính chèn vào `/api/my-work` qua route Playwright cho lượt SOS thật (lượt 197, HV Lê Hoàng Anh, GV 8); panel tải Tuyến thật. Ảnh `sos-{1440,375}-{truoc,sau}.png`, mockup `mk-c1-{1440,375}.png` (scratchpad `l17\`, không commit).

## Tốc độ + compute

`chaCuaLuot` (chỉ đường panel một lượt, không ở danh sách): thêm 3 cột vào câu sẵn có (`a.attempt_no`, MAX cấp SOS, tuần thi) — 0 câu thêm, 0 request thêm.
