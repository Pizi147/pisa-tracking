# Bàn giao Đợt 12 · Dọn lỗi nhỏ

Nhánh `claude/dot-12-loi-nho-5634c3`. Kế hoạch: `ke-hoach-dot-12.md` cùng thư mục.

| # | Kết quả | Gốc và cách sửa | Tệp · phép kiểm |
|---|---|---|---|
| 1 | Đã sửa | Còn bàn giao mở thì quyền xem là "tới khi xong" (ngày giả 31/12/9999), màn in thẳng ngày đó. Hồ sơ trả `den: null`, dải bỏ phần "bạn xem tới …". | `profile.ts`, `StudentDetailPage.tsx`, `en/b.ts` · `prAuViecLopCu` N68 |
| 2 | Đã sửa | Thanh Trước · Sau gọi `/classes/:id/roster` của lớp ĐANG học dù người xem chỉ còn quyền lớp cũ (hoặc lớp sắp vào) → 403. Vào xem kiểu đó thì không dựng danh sách dự phòng; màn như cũ (trước đây lỗi nên cũng không hiện). Đo trên bản chép: trước 403, sau không còn lời gọi nào ≥ 400 ở cả ba tab. | `StudentDetailPage.tsx` · bấm thử |
| 3 | Đã sửa | Link `?classId=` chỉ mở lớp, không có lệnh cuộn (lớp thường cũng vậy, cùng sửa). Lưới tải xong thì đưa hàng lớp ngay dưới thanh trên; gập / mở bằng tay thì thôi; link kèm em vẫn cuộn tới hàng em. | `KeHoachTestTab.tsx`, `LopKeHoach.tsx` · ảnh `03-truoc.png` (hàng lớp ở y=1475) → `03-sau.png` (y=97) |
| 5 | Đã sửa | Xoá MT đặt mọi kỹ năng ra khỏi đợt, hồ sơ HV vẫn nạp lượt đó (0 kỹ năng → "không hợp lệ"). Câu nạp lượt của hồ sơ bỏ MT đã xoá (`LUOT_DA_XOA_SQL` có sẵn); Kế hoạch Test và hồ sơ MT giữ nguyên "Đã xoá" + Khôi phục | `students/profile.ts` · `xoaMt.tests.ts` XM-1 (đỏ → xanh) |
| 6 | Đã sửa | Cột lưới Thêm HV đặt bề rộng cứng: Grammar 60 cắt thành "Gramma"; cùng lưới cụt "W4 DE", "6.5 KC", "12/202". Chia lại bề rộng, tổng giữ 1396 px, không cuộn ngang | `students/IntakePanel.tsx` · đo 1440, ảnh `06-truoc` / `06-sau` |
| 8 | Đã sửa | Ở ≥ 1280, có hộp mở thì toast dời sang góc trái dưới; panel Thêm HV rộng hết màn nên góc đó là nút Đóng. Panel `toan` gắn `data-toan`, toast đứng trên chân panel | `KhungPanel.tsx` · `index.css` · đo 1440: trước đè nút Đóng, sau không (ảnh 08-truoc / 08-sau) |
| 9 | Đã sửa | Hộp nhập điểm coi cả đổi tuần / GV / nhóm là "đã gõ" nhưng luôn hỏi "Bỏ điểm…?". Giờ chỉ hỏi "Bỏ điểm" khi điểm đổi thật, còn lại "Bỏ thay đổi?" | `HopNhapDiemHop.tsx` · `prHk2` (ghim câu mới, 422 đạt) · tsc sạch |
| 10 | Đã sửa | Khoá chống trùng của tin gắn giờ tới mili giây, nên mỗi lời gọi (web tách nhiều lời, hoặc Head đổi lại) ra một tin. Giờ khoá theo lớp + ngày; tên / số HV gộp theo nhật ký trong ngày; tin cũ đã đọc thì về chưa đọc | `lenhChuyen.ts` · `audit.ts` · `prOv3b` OV3b-6 đỏ → xanh, `prEn` `prTb2` đạt (403) |
- **11** ĐÃ SỬA: tin "Khẩn cấp" của việc theo luật (khoá `khan-dong:{dòng}:{người}`, gắn vào HV) không bị câu xoá Case / PA quét tới → bấm ra "Không tìm thấy việc". `CAU_XOA_CASE` / `CAU_XOA_PA` gỡ theo (nằm trong bộ chụp: Khôi phục trả lại). Phép kiểm XCP-1 đỏ → xanh.
- 12 · Đã sửa · Hoàn tác "Lộ trình mới" gửi lại tin "Kết thúc học" (người đã đọc thấy chưa đọc) và nút "Hoàn tác Kết thúc học" ở hồ sơ mất. Gốc: Đổi thu tin, Hoàn tác tạo tin mới; việc cuối "Hoàn tác Học lại" không được coi là còn đảo được. Nay trả đúng tin cũ, nút còn. Phép kiểm M13-17 (prOv13m) đỏ → xanh; prOv13m, prN224, prSvLoTrinh, prOv3b, prN273a, prSuaLuuTruC 491 đạt.
- 13 · Đã sửa · `useKheChan` luôn gọi đủ hook (`web/src/ui/KhungPanel.tsx`); không đổi gì trên màn. tsc web sạch.
- 14 · Đã sửa · Xoá `ChonPhuTrach.tsx` (không nơi nào nhập), 3 câu dịch chỉ tệp đó dùng, sửa danh sách trong `prEn` / `thanhPhanChung` và CODE_MAP. tsc web sạch; thanhPhanChung, prEn 446 đạt.
- 4 · Đã sửa (hiển thị chưa rõ, không phải lệch số) · Hồ sơ HV ghi "Mini Test 24/01/27 · hạn ghi 26/01/27" (trước: "Mini Test — 26/01/27"): ngày đầu là buổi cuối, ngày sau là hạn ghi kết quả. PTA chốt chữ "hạn ghi" (ngoại lệ tại ô này so với luật hạn 24/11 chỉ ghi ngày). `students/KetLuanKhoa.tsx`, `en/b.ts` · ảnh `04-truoc` / `04-sau` (bản chép, Mini Test thêm tay) · tsc web sạch, `prEn` 394 đạt.
- 7 · Đã sửa (PTA chọn A, giữ khung 720) · Lưới FT đủ cột trong panel (`LuoiFT` + `.luoi-du` ở `index.css`): 908 → 676 px, không cuộn ngang ở 1440 và 1280; đo lớp 24 HV, tên tới 35 chữ, VI và EN; ô gõ 48 px. LỆCH số PTA đưa (điểm 48 · Kỳ vọng / Overall 72 · Kết quả 100): cột 48 làm dòng "vắng W1 DEC" tràn ô 8 px → ô gõ 54 · W 42 · Kỳ vọng / Overall 64 · Kết quả 92 · HV ≥ 144. Các ô điểm cách nhau 6 px (ghi chú cũ 25/11: ≥ 12). Bỏ vệt mờ mép phải của riêng lưới này. "Không học" / "Không đủ bộ môn" xuống dòng. Lưới mở từ một việc có ghi kỹ năng (`chiCot`) giữ chia cột cũ; lưới trong panel không giới hạn kỹ năng đổi theo (chưa mở riêng màn đó).
- 24 · Đóng, giữ nguyên (PTA: N237 đã chốt cách đếm này). Số đo trong `do-so-lieu.md`.
- 25 · Chưa sửa (chuyện nghiệp vụ; PTA hỏi chủ SP sáng 23/12 theo đề xuất). Nhập điểm rồi xoá thì "đã làm bài" không trả về, dời tuần vẫn giữ; 4 kỹ năng ở tuần chưa tới (3 lượt). Chi tiết trong `do-so-lieu.md`.

- 3 (thêm) · Chỉ cuộn tới lớp MỘT lần rồi quên (`cuonLop`); lọc / bỏ lọc sau đó không nhảy lại.
- 11 (thêm) · Danh sách khoá việc đối chiếu lại với nguồn sinh dòng của Case: thêm `owner`, `nhan_case`, `moc`, `xem_nx_s` + phép dò XCP-1b (đỏ trước, xanh sau). Cố ý giữ `minitest:` và `sos_cha:`.
- 16 · Đã sửa · Đang theo dõi ghi mức SOS bằng chip S1–S3 như Mọi việc (`NhanSos`). Đổi kèm: chip ở đó là chip tĩnh, bấm không còn hộp giải thích. Đầu panel vẫn ghi "SOS 3" (ngoài mục này).
- 17 · Đã sửa · Chỉ form có "Lưu nháp" (Cập nhật tuần, Họp) nói "chữ chưa lưu sẽ mất, nháp đã lưu vẫn còn" khi đã có nháp; nơi mất thật giữ câu cũ (`KhungPanel` `nhapGiu` / `useBaoNhapGiu`).
- 18 · Đã sửa · Nút "Của GV n" có tên đọc màn "Của GV, n quá hạn" (`BoLocDoan` thêm `doc`).
- 19 · Đã sửa · Đang tải người khác thì vùng danh sách `inert`, dòng cũ không bấm được. PTA rà: tải hỏng thì `cu` còn bật nên bị khoá luôn; giờ `inert` chỉ khi `cu && refreshing` (chặn GET trả 500 trên màn: trước khoá, sau bấm được; dòng vẫn mờ và có hộp "Chưa tải lại được · Thử lại").
- 22 · Đã sửa · Lọc lớp không còn tự thêm mục cột trái chỉ có việc đã xong (GV lọc CP FT 138 từng thấy "Hồ sơ & lộ trình" trống). Gõ chữ tìm hay xem Đã hoàn thành thì như cũ.
- 23 · Đã sửa · Sang Lưu trữ giữ lọc lớp (`?lopViec=`, `maLop` chỉ để ghi chữ; lúc đầu đặt `?lop=` thì hai tab Lớp / HV mất chi nhánh mặc định — thấy khi chụp ảnh cặp); Lưu trữ › Công việc có nút "CP FT 138 ✕" để bỏ lọc.
- PTA-26 · Đã sửa (PTA nhắn thêm, không phải mục 26 của kế hoạch) · "Thi thậtchưa có TVV" và "chưa có TVVHân Đinh" dính nhau: dấu " · " bám theo chuỗi `chu` rỗng. Giờ CSS chèn dấu theo phần đã vẽ (`.cv-kt-them`, một luật cho chữ phụ + người phụ trách). Mục Thi thật không có dấu thừa ở đầu.
- PTA-27 · Đã sửa (PTA nhắn thêm, không phải mục 27 của kế hoạch) · Thẻ kỹ năng ở hồ sơ HV ghi "Đã huỷ" (trước: "chưa có điểm") khi kỹ năng chưa có điểm nào và có lượt bị huỷ. Lượt sau chưa nhập điểm vẫn ghi "Đã huỷ" (theo đúng điều kiện PTA). Ảnh `docs/anh/dot-12/m27-truoc-1440.png`, `m27-sau-1440.png`.
- PTA-28 · Đã sửa (PTA nhắn thêm, không phải mục 28 của kế hoạch) · Yêu cầu của tôi bỏ tên loại khi tiêu đề đã nói đủ; chỉ Xử lý vi phạm không có ngữ cảnh mới còn ghi. Cột tên vừa đúng tên, Thông tin lấy phần còn lại, dài quá thì xuống dòng (`.cvA-yc`). Đo GV 14 dòng: 1440 cắt 14 → 0, 1280 cắt 0. Ảnh `m28-truoc-*.png`, `m28-sau-*.png` (1440, 1280).

- 15 · Đã sửa · Dòng chỉ theo dõi Báo cáo PH quá ngày / gần ngày không tô đỏ / vàng ở ô Hạn (`mucHanDong`, `shared/domain/tongQuan.ts`, cùng luật đếm). Tab Đang theo dõi vẫn đỏ như mọi dòng ở đó; chữ tooltip ngày giữ nguyên. Chưa chụp màn.
- 20 · Đóng, không sửa (PTA: đúng N148) · Số ở menu = việc quá hạn + gần hạn CỦA MÌNH (N148, nợ #528). Admin trên bản chép chỉ có 5 việc của mình, chưa việc nào tới hạn nên không có số; "63 việc · 21 quá hạn" ở đầu trang là cả việc của GV. Đếm chung vào số của Admin là đổi luật, kéo theo chuông, Nhắc việc, Tổng quan.
- 21 · Không còn · Đã có đệm đáy 88 px khi có nút Nhắc việc. Cuộn tới cuối, không chữ nào nằm dưới nút: Công việc (QT, GV, TVV, Admin, Head; 1440, 1280, 1100), HV & Lớp, "HV của tôi". Lúc CHƯA cuộn hết, nút nổi vẫn đè một dòng ở góc; muốn hết hẳn phải chừa một cột bên phải (đổi bố cục), không làm.
- 26 · Đã sửa · Nhật ký việc giao tay và các chỗ cùng kiểu ở web / `shared` (xử lý vi phạm, báo PH, tình hình, sau thi, lịch sử đơn vị, việc "Vừa hoàn thành") tính ngày theo giờ Việt Nam; thêm nhãn "Xong dd/mm" ở tuyến (`server/src/yThuc/tuyen.ts`). Phép kiểm `prUiCongViec` (đỏ trước) + quét không còn chỗ cắt ở `web/src`, `shared/domain`. MÁY CHỦ còn khoảng 40 chỗ cắt giờ quốc tế, nhiều chỗ tính hạn: ngoài mục này, chưa sửa, cần xét riêng.
- 26 (bổ sung, `dbd556cbf`) · Đã sửa · Dòng "Chọn PA" của Đợt 11 ở panel Case dùng ngày Việt Nam (`CasePanel.tsx`).
- 27 · Đã sửa (`449ede9ed`) · Từ N273 việc TVV sinh khi Meeting còn chờ nên lưới Phối hợp cả lớp thiếu HV của dòng. Dòng nhiều HV mở `PanelBaoPhNhieu` (`PanelViec.tsx`). prUiCongViec 381/381; ảnh m27-sau.
- 28 · Đã sửa (`0e6aec5f6`) · Dải Điểm và Ngăn Case đọc số chụp ở mốc, sửa điểm không đổi; giờ đọc điểm đang có (`DIEM_DANG_CO`, cases.ts). Bản chép: 77 mốc từng lệch. 433/433.
- 29 · Đã sửa (`bf6a729cf`) · Nút "?" in khoá thô "tat-ca" trong tên màn (`NutHuongDan.tsx`). Ảnh m29.
- 30 · Đã sửa (`842264ec2`, `397449074`) · Dòng Kết quả họp / Xếp lịch họp ghi lượt Test; dòng họp vi phạm không có lượt nên không ghi. Gõ sai ngày chỉ còn một dòng lỗi (`ONgay.tsx`, `KhungPanel.tsx`). Ảnh m30.
- 31 · Đã sửa (`399d7cf05`) · Khối Tuyến và Việc chính đủ chữ tiếng Anh. Cảnh báo hook KhungPanel: không còn. Tin 403 của GV cũ: đã hết từ mục 2 (mở 8 GV cũ × 3 tab, không lời gọi lỗi).
- 32 · Đã sửa (`52918484c`, PTA gật giữ 37) · 37 PA đổi nhãn (36 "đến MT2" → MT3, 1 MT3 → MT4), Công việc › Tất cả 1426 → 1426, chạy lần hai không đổi. 4 trong 41 PA giữ nguyên: mốc lặp là MT cũ hơn, điền thì nhãn lùi. `migratePaCuMocLuot`; D12-32.
- 33 · Đã sửa (`20e4fdbac`) · Máy chủ cắt 10 ký tự đầu của giờ quốc tế, việc ghi trước 7 giờ sáng Việt Nam bị lùi một ngày (bản chép: Case 178, PA 68, lần ghi kết quả 46, Meeting 40 dòng lệch). Giờ đổi ra ngày Việt Nam; không sửa dữ liệu, không thêm câu SQL. Cột ngày trơn (enrollments, learning_cycles, finished_at, archived_at) không đụng. D12-33a–d đỏ trước, xanh sau; 720 đạt; Công việc của 9 tài khoản giống hệt trước / sau. Giữ nguyên `yThuc/access.ts:191` (cố ý nới một ngày để Hoàn tác).

Phép kiểm sau mục 15, 26: `build:server`, `tsc` web đạt; `yThuc`, `prYt4`, `prCuoiKhoa`, `prBangVanHanh`, `prRa20b`, `prDot10b`, `prDonA`, `prN219A3`, `prUxfA`, `prCt2`, `prUiCongViec` 1081 đạt, 0 đỏ. Chưa chạy check đầy đủ.

Phép kiểm sau mục PTA-27, PTA-28: `prEn`, `prDuyet`, `prDuyetQl` 435 đạt; `build:server`, `tsc` web, 9 `kiem-*.mjs` trong check đạt.

Phép kiểm sau mục 1–23 (nhóm tệp liên quan, 108 tên + `prXoaCasePa`): 2521 đạt, 5 đỏ. 1 của đợt này (6c ① `KhungPanel`, mục 17) đã sửa, xanh. 4 còn lại có từ bản 10b đã gộp (`ba24696ff`): PR-HVL (7), BANG-2, BANG-3 (`HopDoiMt.tsx`), PR-27 A8 2 (`mt-se-doi`). Nhánh 10b có commit `b388017a3` sau đó để sửa, CHƯA gộp (chờ PTA báo sha). `tsc` web + 9 `kiem-*.mjs`: đạt. Chưa chạy check đầy đủ.

Sau đó gộp 10b tới `0451fb330`, rồi tới `a88aa36d4` (PTA chốt, không xung đột), kèm mục 19 (sửa thêm) và 26: nhóm tệp liên quan **2775 đạt, 0 đỏ** (4 đỏ trước đó đã xanh); `tsc` web + `kiem-*.mjs` đạt. Chưa chạy check đầy đủ.

Sau khi gộp `5446e436d`: prCvM1 và prEn xanh. Các tệp phép kiểm đọc tệp đã sửa của đợt **3878 đạt, 0 đỏ** (sửa hai phép đọc mã nguồn: đổi thứ tự dòng tiêu đề `PanelBaoPhNhieu` cho mục 27, cập nhật mẫu so của `thanhPhanChung` L14 cho mục 31 — `1e27be23d`); tsc web đạt; 9 `kiem-*` trong check đạt. Chưa chạy `npm run check` đầy đủ.

Bấm thử cuối đợt (bản chép đã migrate, 1440): Công việc GV / Head / Admin mở được, không lời gọi lỗi · "Của GV, 4 quá hạn" · lọc lớp không còn mục trống (22) · Lưu trữ giữ lọc, có "CP FT 138 ✕" (23) · nút "?" không in "tat-ca" (29) · PA cũ ghi "đến MT3" (32) · panel Case hiện dải Điểm (28) · TVV bấm dòng 2 HV → panel "· 2 HV" (27) · 3 GV cũ còn việc mở hồ sơ, không 403 (2) · link `?classId=124` mở và cuộn tới lớp (3) · ngày sai ra một lỗi (30) · đóng panel Nhập điểm chưa gõ không hỏi (9) · Đang theo dõi có chip S (16) · bản tiếng Anh, 79 panel: chữ Việt còn lại trong Tuyến chỉ là tên người (31) · Mini Test "hạn ghi" (4) · lưới FT không cuộn ngang (7).

Check đầy đủ lượt 1 (6267381b2): 8405 đạt, đỏ `tocDo.run.js` hai chỗ của đợt này — PR-CT2 huỷ 89 câu > trần 88 (mục 10 đọc thêm nhật ký → gộp vào câu đọc GV trong `lenhChuyen.ts`) và TD4-a lệch 4 băm (mục 30 thêm `phu` = lượt Test ở dòng họp; so JSON với nền chỉ lệch trường đó → chụp lại).

Máy kiểm giao diện (`kiem.mjs --tu 1280 --bo 63,19`, 7 tệp web đã sửa, sau mục 1–14): có cảnh báo, không cảnh báo nào do dòng mới của đợt này (không dòng thêm nào chứa mẫu bị bắt). Chạy lại sau Nhóm 2 trước khi mở PR.

Check đầy đủ sau gộp main (f0d52fee4): EXIT 0, 8406 phép đạt, đủ mọi kiem-*; SQLD bỏ qua (không có sqld). Chờ PTA xem ae969ea1b + f0d52fee4 rồi mới push, mở PR. Ảnh cặp đủ ở docs/anh/dot-12/. Để sau: dòng gộp chuyển lớp ở Đang theo dõi còn tiếng Việt khi xem tiếng Anh.

N358 (chủ SP 23/12, "chỉ tên cv chính thôi") · Đã sửa: Đang theo dõi, cột Việc chỉ còn tên việc chính; người, hạn, ✓, "Đã bỏ", dòng gộp giữ nguyên; máy chủ không đổi. Phép kiểm trong prUiCongViec đỏ → xanh; liên quan 495 đạt, tsc web 0. Ảnh 1440 / 1280 QT + GVCN: docs/anh/dot-12/n358-*.png.
