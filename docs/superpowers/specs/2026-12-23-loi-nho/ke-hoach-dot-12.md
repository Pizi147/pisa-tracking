# Kế hoạch Đợt 12 · Dọn lỗi nhỏ còn tồn

> **Cho session code:** `superpowers:systematic-debugging` (tìm gốc trước khi sửa), `karpathy-guidelines`, `ponytail` full. Không vẽ mockup, không đổi bố cục: mọi việc ở đây là sửa nhỏ theo mẫu sẵn có (K10, tuyến `thiet-ke` loại A).

**Mục tiêu:** người dùng thôi gặp các lỗi nhỏ mà những lượt bấm thử đợt 8, 9, Công việc mới, Final + MT0 đã thấy nhưng để lại (`plan.md`, các dòng "Việc để sau").

**Nền:** `origin/main` = `91ba7cfb9` trở lên. Model Sonnet 5.6 · high. Phương án B: Opus 5.6 · medium. Một nhánh, một check, một PR. Không migrate. Không sửa dữ liệu.

## Luật làm việc

1. **Mỗi lỗi đo trước, sửa sau.** Tìm lại chỗ gây lỗi, viết phép kiểm đỏ (lỗi máy chủ) hoặc chụp màn lỗi trên bản chép (lỗi hiển thị), rồi mới sửa. Không lặp lại được sau 15 phút thì ghi "không còn / không lặp lại được" và đi tiếp.
2. **Không thêm luật** (K1). Cột "Đúng là" dưới đây là kết quả phải đạt. Gặp chỗ có hai cách hiểu thì không tự chọn: ghi vào mục "Cần chủ SP quyết" của bàn giao, kèm khuyến nghị.
3. Sửa ở hàm chung, không vá từng nơi gọi. Tìm mọi nơi gọi trước khi sửa.
4. Không đổi chữ, bố cục, thứ tự ngoài đúng lỗi đang sửa.

## Nhóm 1 · Làm ngay (không đụng tệp ba phiên kia đang sửa)

| # | Người dùng thấy | Đúng là | Chỗ bắt đầu tìm |
|---|---|---|---|
| 1 | Hồ sơ HV đã rời lớp ghi "bạn xem tới 31/12/99" | Không có ngày hết hạn thì bỏ hẳn phần "bạn xem tới …" | `StudentDetailPage.tsx:402`, nơi tính `lopCu.den` |
| 2 | GV cũ mở HV đã chuyển lớp: trang gọi hai đường bị 403 ngầm | Không gọi đường mình không có quyền; màn vẫn đủ như nay | `StudentDetailPage.tsx`, xem Network |
| 3 | Mở Kế hoạch Test của lớp FT bằng link: không cuộn tới lớp đó | Tới đúng lớp, như lớp thường | trang Kế hoạch Test |
| 4 | Mini Test: hồ sơ HV ghi một ngày, panel việc ghi ngày khác (26/01 và 24/01) | Hai nơi một ngày. Tìm nơi nào đúng theo luật; không rõ thì hỏi PTA | `boTro.ts`, hồ sơ HV |
| 5 | MT đã xoá trên web, hồ sơ HV vẫn hiện "Số liệu tiến độ không hợp lệ" | MT đã xoá không hiện ở hồ sơ | `shared/domain/display.ts:206`, nơi nạp danh sách MT |
| 6 | Lưới Thêm HV ở 1440: đầu cột "Grammar" cụt chữ | Đủ chữ, cột cân (K9) | lưới Thêm HV |
| 7 | Panel Nhập điểm ở 1440: Kỳ vọng, Overall, Kết quả mờ ở mép phải | Đọc rõ cả ba cột, không phải cuộn ngang | panel Nhập điểm |
| 8 | "Đã thêm 1 học viên" đè lên nút Đóng | Câu báo không che nút nào | Thêm HV |
| 9 | Panel Nhập điểm: mới đổi tuần, chưa gõ điểm, bấm Esc thì hỏi "Bỏ điểm…?" | Hỏi đúng thứ sẽ mất: "Bỏ thay đổi?" | panel Nhập điểm |
| 10 | Chuông "Cần làm lại bàn giao" tới hai lần cho một lần bàn giao | Một tin | nơi tạo tin bàn giao |
| 11 | Chuông còn tin Khẩn của Case đã xoá, bấm ra "Không tìm thấy việc" | Xoá Case thì tin về Case đó thôi hiện là việc phải làm; làm theo cách app đang làm với đối tượng khác đã xoá | xoá Case + tin chuông |
| 12 | Hoàn tác "Lộ trình mới" có lần gửi lại tin "Kết thúc học", sau đó nút "Hoàn tác Kết thúc học" mất | Hoàn tác không gửi lại tin cũ, nút Hoàn tác còn. Chỉ thấy một lần: tìm gốc bằng phép kiểm | Hoàn tác lộ trình |
| 13 | `useKheChan` gọi hook có điều kiện (`web/src/ui/KhungPanel.tsx:106`) | Gọi luôn, xét điều kiện sau | tệp đó |
| 14 | `web/src/modules/congViec/ChonPhuTrach.tsx` không còn nơi nào gọi | Xoá tệp, sau khi chắc không nơi nào nhập | tệp đó |

## Nhóm 2 · Làm sau khi PTA báo tên nhánh phải gộp vào

Màn Công việc và Nhắc việc đang được hai phiên Đợt 10 sửa. Khi PTA báo, gộp các nhánh đó vào nhánh này rồi mới làm.

| # | Người dùng thấy | Đúng là | Chỗ bắt đầu tìm |
|---|---|---|---|
| 15 | "Theo dõi Báo cáo PH" quá ngày nằm ở khoảng Hôm nay nhưng ngày màu đỏ | Dòng này là theo dõi, không phải việc của người xem: ngày không đỏ | `theoDoiBcPh.ts:36` (`urgency: 'normal'`) + ô Hạn của danh sách |
| 16 | Nhãn SOS: Đang theo dõi ghi "SOS 3", Mọi việc ghi "S3" | Một kiểu ở mọi danh sách, dùng chung thành phần của Mọi việc | `TabTheoDoi.tsx`, `DanhSachViec.tsx` |
| 17 | Hộp "Bỏ chữ đang gõ?" nói chữ sẽ mất, trong khi nháp vẫn còn | Nơi có giữ nháp: nói đúng là nháp vẫn giữ. Nơi mất thật: giữ câu cũ | `web/src/ui/Drawer.tsx:72` |
| 18 | "Của GV n": không biết n đếm gì | Chữ khi rê chuột và tên cho trình đọc màn nói rõ "quá hạn"; không thêm chữ trên màn | `HoTroHocVienTab.tsx:282` |
| 19 | Đổi người xem: khoảng 0,2 giây vẫn bấm được dòng của người cũ | Trong lúc tải, dòng cũ không bấm được | `HoTroHocVienTab.tsx` |
| 20 | Admin không thấy số ở menu Công việc | **KHÔNG SỬA (PTA 23/12):** không phải lỗi. Số ở menu là việc quá hạn + gần hạn của chính người đó (N148); Admin thử trên bản chép có 5 việc của mình, chưa việc nào tới hạn. "Quá hạn" ở đầu trang gồm cả việc của GV mà Admin được xem. Đếm cả trang là đổi luật, kéo theo chuông, Nhắc việc, Tổng quan | không đụng |
| 21 | Nút nổi Nhắc việc che cột Hạn của dòng cuối, và bảng HV của tôi / Lớp của tôi | Cuộn tới cuối thì dòng cuối nằm trên nút | `index.css:3470` (`main[data-nv]`) |
| 22 | Lọc theo lớp thì hiện thêm mục trống "Hồ sơ & lộ trình" | Mục trống không tự hiện | `shared/domain/tongQuan.ts:36`, `HoTroHocVienTab.tsx` |
| 23 | Từ Công việc sang Lưu trữ thì mất lọc lớp | Giữ lọc lớp như giữ nhóm, chữ tìm, người | `HoTroHocVienTab.tsx:514`, `LuuTruPage.tsx` |
| 26 | Việc làm trước 7 giờ sáng ghi ngày hôm trước ở Nhật ký việc giao tay (sửa hạn 23/12, ghi 22/12): cắt 10 ký tự đầu của giờ quốc tế | Ngày Việt Nam ở mọi nơi, dùng `ngayTheoGioVN`. Chỉ đổi chuỗi có giờ quốc tế (đuôi Z); chuỗi đã là ngày thì giữ. Phép kiểm: 23:30 ngày 22 giờ quốc tế ra 23/12 | `MgmtTasksPage.tsx:243, 245` (sau khi gộp 10a); cùng kiểu: `TabBaoCaoPh.tsx:270`, `PanelBaoPhTvv.tsx:352`, `BangLan.tsx:249`, `ClassYThucCard.tsx:328`, `StudentYThucSection.tsx:243`, `XuLyDaXong.tsx:151` |

## Nhóm 4 · Từ lượt bấm thử Đợt 11 (làm sau khi gộp nhánh Đợt 11)

Đều có từ trước Đợt 11. Mục 27 làm đầu tiên: người dùng mở nhầm HV.

| # | Người dùng thấy | Đúng là | Chỗ bắt đầu tìm |
|---|---|---|---|
| 27 | TVV bấm dòng gộp "Trao đổi với PH · Meeting CX/GĐCN" (2 HV) thì mở ra bảng việc SOS của lớp, có HV khác | Mở đúng các HV của dòng vừa bấm, đúng số HV ghi trên dòng | `PanelViec.tsx`, `PanelPhoiHop` với `phoi_hop_tvv`; bản chép: lớp MB FT 555, việc 709 và 718 |
| 28 | Dải Điểm đầu panel Case giữ điểm lúc mở Case; sửa điểm sau đó thì dải không đổi, bảng Mock Test thì đúng | Hai nơi một số, theo điểm đang có | `CasePanel.tsx` |
| 29 | Nút "?" ở Công việc của GV hiện "Công việc · tat-ca" | Tên mục đọc được như nút menu | chỗ gọi trợ giúp của Công việc |
| 30 | Hai dòng "Kết quả họp" của GĐCN cùng một HV nhìn giống nhau; nhập ngày bắt đầu sai hiện hai dòng lỗi | Dòng ghi MT nào; một dòng lỗi | `DanhSachViec.tsx`, ô ngày của PA |
| 31 | Tuyến ở bản tiếng Anh còn chữ Việt; (cảnh báo thứ tự hook ở `KhungPanel.tsx` đã sửa trong Đợt 11, chỉ xem lại); GV cũ mở HV đã chuyển lớp thì web gọi ngầm danh sách lớp mới, bị 403 | Đủ chữ Anh; không cảnh báo; không gọi thứ không được xem | `shared/i18n/en`, `KhungPanel.tsx`, hồ sơ HV |
| 32 | 41 PA quy chế cũ trên bản chép lấy nhầm mốc: nhãn ghi "đến MT2" trong khi đúng là "đến MT3" (PA được tạo vài chục mili giây trước mốc trượt lại) | Nhãn và hạn theo đúng MT kế. Migrate một lần: PA quy chế có `moc_tu_luot` trống mà mốc `repeat` của cùng Case tạo sau PA dưới 5 giây thì điền lượt của mốc đó. KHÔNG đổi hạn đã lưu. Chạy lần hai không đổi gì. Thử trên bản chép (K22) và báo PTA trước khi commit: bao nhiêu PA đổi nhãn, có dòng việc nào mới hiện / mất ở Công việc không. **PTA chốt 23/12: điền 37 PA (36 PA MT2 → MT3, 1 PA MT3 → MT4), Công việc 1.426 dòng trước = sau; 4 PA còn lại mốc là MT CŨ nhập điểm muộn, điền thì nhãn lùi nên để nguyên** | `migrate/prDot11Case.ts` (mẫu), `mtKeTheoPa` ở `cases.ts`, `caseLop.ts:90` |
| 33 | Phần máy chủ của mục 26: việc ghi từ 0 giờ tới 7 giờ sáng bị tính là ngày hôm trước (Case, PA, lần ghi kết quả, Meeting, quyết định vi phạm) | Ngày Việt Nam. CHỈ sửa chỗ cắt cột lưu giờ quốc tế: `sos_cases.created_at`, `case_interventions.created_at`, `case_followups.created_at`, `meeting_phan.tao_luc / quyet_luc / confirmed_at`, giờ quyết vi phạm, `nowIso().slice(0, 10)`. JS dùng `ngayTheoGioVN`; SQL dùng `date(x, '+7 hours')`. KHÔNG đụng `enrollments`, `learning_cycles`, `classes.finished_at`, `students.archived_at`: PTA đếm trên bản chép 23/12, các cột này lưu ngày trơn, 0 dòng lệch. Mỗi chỗ tính hạn có một phép kiểm lúc 6 giờ sáng Việt Nam | `grep -rnE "slice\(0, ?10\)"` và `substr(` ở `server/src`, bỏ `tests`, `migrate` |

## Nhóm 3 · Chỉ đo, không sửa

| # | Cần biết | Trả về |
|---|---|---|
| 24 | Một Head thấy Tổng quan 180 quá hạn, Công việc › Tất cả 188, Của GV 179 | Bảng: từng loại việc, số ở ba nơi, lệch vì đâu, nơi nào đúng theo luật |
| 25 | Chi nhánh BC trên bản chép: kỹ năng ghi "đã làm bài" mà không có điểm, ở tuần chưa tới (lượt 1342 Writing, 2786 Writing + Speaking) | Đường nào ghi ra trạng thái này; còn ghi được nữa không |

Hai mục này ghi vào `docs/superpowers/specs/2026-12-23-loi-nho/do-so-lieu.md`. Không có tên HV trong tệp.

## Để chủ SP quyết sáng 23/12 (không làm trong đợt)

- Thêm HV: ô Email có dấu * và chữ "Thiếu" đỏ nhưng vẫn thêm được. Khuyến nghị: bỏ dấu *, vì nhiều HV chưa có email lúc nhập.
- Thẻ lớp ghi "Lượt mới nhất MT0" khi mới một HV có MT0. Khuyến nghị: thẻ lớp bỏ qua MT0, vì MT0 là bài riêng của từng HV.
- "Tuần này HV có 6 buổi" đọc dễ hiểu nhầm. Khuyến nghị: "Tuần này đã đủ 6 buổi".

## Tốc độ + compute (K18)

Không thêm request, không thêm câu SQL. Mục 2 bớt hai request. Mục 20 dùng số đã có, không tải thêm `/my-work`.

## Xong khi

- Mỗi mục có một trong ba kết quả: đã sửa (có phép kiểm hoặc ảnh trước / sau) · không còn lỗi (nói vì sao) · cần quyết (kèm khuyến nghị).
- Nhóm 2 bấm lại bằng tay một lượt trên màn Công việc với GV, Head, Admin; không gọi agent (K13: đợt chỉ đổi hiển thị và tin).
- `npm run check` EXIT 0 và qua mọi kiem-*, sau khi PTA cho lượt.
- Bàn giao `ban-giao-dot-12.md` cùng thư mục: bảng 33 mục, kết quả, tệp đã sửa.
