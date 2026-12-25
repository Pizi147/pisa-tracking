# Đợt 46 · Lỗi có sẵn còn lại quanh Công việc, dọn mã chết (26/12)

Nguồn: `ban-giao-36a.md`, `ban-giao-36c.md` mục "Biết, để nguyên" và `../2026-12-26-dot-37/de-sau.md` "Chờ Đợt 36". Làm ở máy, Opus 5.6 · high (phương án B Sonnet 5.6 · high). Một nhánh `claude/dot-46-loi-con-lai`, một PR nháp.
Không migrate, không đổi bố cục, không đổi quyền, không đổi luật. Mỗi ý: dựng ca cho đỏ trước, tìm nguyên nhân gốc, rồi mới sửa. Dựng không ra thì ghi "đã đúng" kèm phép kiểm, không sửa mò.

| # | Người dùng thấy gì | Phải thành | Chỗ xem |
|---|---|---|---|
| 1 | HV đổi chi nhánh khi PA đang chờ MT kế: việc "Xếp lịch MTn" vẫn nằm ở Head chi nhánh cũ | Việc ở Head của lớp HV đang học; không còn lớp đang học thì theo lớp của MT cũ như nay. HV cùng chi nhánh: không đổi gì | `worklist/mocQuyChe.ts` `SQL_MOC` (`COALESCE(ac…, cc…)`), mọi nơi đọc `class_id`, `branch_id` của nó (`dienMocQuyChe`, `mywork.ts`, `giaoViec.ts`, chuông). Đếm trên bản chép: bao nhiêu việc đổi Head |
| 2 | Dòng "Xếp lịch MTn cho Tên" lặp hai lần cùng một câu | Cùng khuôn việc `thieu-mt:` của Đợt 36a: "Xếp lịch MT3 · Tên HV" | `mocQuyChe.ts:59` |
| 3 | Dòng Chuyển lớp có hai tuần vào ghi "W3 SEP · vào , W4 SEP" | "vào W3 SEP, W4 SEP" | `web/src/modules/congViec/DanhSachViec.tsx` quanh 656 |
| 4 | Ô Bước tiếp ở panel Cuối khoá cắt chữ "Tạm dừng / Kết thúc học" ở 1440 và 1280 (25b không tái hiện được, 22b đo cần 157 px mà ô 106) | Đủ chữ. Soi ở cả hai cỡ; không ra nữa thì ghi "đã đúng" kèm ảnh | panel Cuối khoá |
| 5 | Công việc đang lọc một lớp, bấm Lưu trữ thì mất lọc lớp | Lưu trữ mở ra đúng lớp đang lọc và chữ đang tìm; Quay lại còn nguyên lọc | `HoTroHocVienTab.tsx` `duongLuuTru` (quanh 550) |
| 6 | Gõ "MT0" ở ô tìm của Công việc không ra bài L R W của MT0 | Ra cả L R W và Speaking | hàm tìm của Công việc, `loai: MT0` |
| 7 | Lọc theo lớp, làm xong việc cuối: ô lọc lớp hiện "—" | Vẫn tên lớp | bộ chọn lớp của Công việc (ảnh `docs/anh/dot-36c/v7-loc-xong-het-1440.png` ở thư mục chính) |
| 8 | Nhóm Chuyển lớp: lưu Kết quả một HV thì cả dòng nhóm bị đánh ✓ dù HV khác còn mở | Dòng chỉ ✓ khi mọi HV xong; còn HV mở thì số HV giảm | `PanelBaoPhNhieu.tsx` `onDaLam` |
| 9 | HV chưa có TVV, việc do Head giữ: Tuyến ghi bước "Head trao đổi với PH". Trái N487 ⑥ (Head không báo PH) | Bước ghi "TVV trao đổi với PH", người "Chưa có TVV". Head tự nhận hoặc giao tay, Lead TVV giữ: như nay | tên bước ở `yThuc/tuyen.ts` (và chỗ cùng nguồn), dấu `headGanTvv` ở `baoPhTvv.ts` |
| 10 | Nhóm Chuyển lớp: HV có TVV đã nghỉ cũng ghi "Chưa có TVV" | "TVV đã nghỉ" | `PanelBaoPhNhieu.tsx` `DongEm` |

**Dọn mã chết (làm sau cùng, commit riêng):** `BangPhoiHopHoSo`, `KhoiLuot`, `DongViecHoSo`, `DongTuyenHs` và phần chỉ chúng dùng (chữ tiếng Anh, kiểu, đường API nếu không còn ai gọi). Trước khi xoá phải chứng minh không màn nào dẫn tới, kể cả `DongYtHv.tsx`, `NhomYThucLop.tsx`. Còn màn gọi thì giữ, ghi vào bàn giao.

## Kiểm
- `prDot46.tests.ts` cho ý 1, 2, 5, 6, 8, 9; băm TD4-a đổi thì so JSON trước ↔ sau, chỉ được lệch đúng ý 1, 2, 9.
- Bản chép `D:/Github/pisa-mig/mig.sqlite` (chép ra scratchpad trước): tổng số việc không đổi; liệt kê số việc đổi người giữ vì ý 1.
- Mở đúng màn ở 1440 một lần, thêm 1280 cho ý 4; ảnh vào `docs/anh/dot-46/` ở thư mục chính, không commit.
- Không chạy check đầy đủ (PTA xếp lượt). Bàn giao: `ban-giao-46.md` ở thư mục này, tối đa 40 dòng, có mục "Để bấm thử cuối" và "Câu trợ giúp nay sai".

**Tốc độ + compute:** không thêm request; ý 5 chỉ đổi địa chỉ; ý 1 đổi thứ tự `COALESCE`, 0 câu thêm.
