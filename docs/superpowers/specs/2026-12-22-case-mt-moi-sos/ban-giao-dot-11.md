# Bàn giao Đợt 11 (phiên code)

Nhánh `claude/dot-11-case-mt-moi-sos-0739e5`, một PR, không tự gộp. Thứ tự: Việc 1 → 2 → 3 → 4 → 5 → 7 → 6 → 8 → 9 → 10.
Chạy lẻ phép kiểm: `npx tsc -p tsconfig.build.json`, rồi `PISA_CHI_TEP=prDot11Case node dist-server/server/src/tests/run.js`.

## Đang ở đâu
- Việc 1 xong: `shared/domain/chonPa.ts`, D11-1, D11-2.
- Việc 2 xong: máy hỏi mỗi MT mới còn SOS (một PA chờ, `moc_tu_luot`), D11-3 … D11-9. 50 tệp phép kiểm liên quan: 2 074 đạt, 0 lỗi. Migrate trên bản chép: chạy lại không đổi gì.
- Việc 3 xong: chọn PA ở máy chủ (`cases/chonPa.ts`, `xacNhanPaQuyChe` nhận `chon` + `thayIds` + `lyDo`), D11-10 … D11-20. Web mới gửi tối thiểu (`batDau`, `chon: 'them'`); màn thật ở Việc 8.
- Việc 4 xong: `dongViecLuotCu` (`yThuc/phoiHop.ts`), gọi lúc MT mới sinh việc lần đầu hoặc đủ điểm mà không SOS; D11-21 … D11-25. Migrate `migratePrDot11Case` trên bản chép: đóng 9 việc ở 6 HV, chạy lại không đổi gì.
- Việc 5 xong: chọn PA không hỏi Người dạy, Số buổi; ghi Kết quả để trống hai ô vẫn lưu được (N339); D11-26 … D11-31. Bản chép: 535 dòng buổi, tổng 793 trước = sau. Chưa mở hai màn Tutor trên web (làm ở Việc 8 / bấm thử).
- Việc 7 xong: bỏ "Dùng chung cho {kỹ năng}"; mỗi PA bổ trợ một dòng Kết quả của chính nó; ghi / sửa / hoàn tác một môn không đụng môn khác; Mini Test một dòng; D11-32 … D11-37, MTC-1 … 3. Không cần Việc nào khác, tách ra trước 18/01/2027 được. Bản chép: 0 nhóm `mt:`, migrate không đổi dòng nào. Kế: Việc 6 → 8 → 9 → 10.
- Việc 6 xong: việc Case chỉ gộp khi giống hết loại việc, kỹ năng, lớp, MT, loại PA; D11-38 … D11-40.
- Việc 8 xong: màn Chọn PA một HV (ba ô Chạy thêm · Thay · Giữ, Hoàn tác, gửi Head), D11-41 … D11-44. Đã bấm trên bản chép: khác loại, 2 PA, Thay → đổi sang Giữ → gửi Head → Hoàn tác, 1440 và 1280. Chưa bấm: Giữ cùng loại, PA ở Case khác, dòng "Chọn PA" ở bảng Số liệu (để lượt bấm thử).
- Việc 9 xong: bảng Chọn PA nhiều HV (`XacNhanPaLo.tsx`), khối Case hiện mọi PA đang chạy + "Chờ chọn PA"; D11-45 … D11-47. Bấm trên bản chép lô 4 HV: xác nhận 3, gửi Head 1, Hoàn tác cả lô (dòng PA trước = sau, chỉ khác giờ cập nhật). Kế: Việc 10, tự rà, bấm thử.
- Việc 10 xong: hướng dẫn GV / QL, chữ tiếng Anh, `DESIGN.md` (Ba ô chọn). Đo tốc độ `tocDo.run`: 98 đạt, 0 lỗi; sửa điểm đọc PA quy chế một câu cho mọi Case; chốt lượt FT 199 → 205 câu. Kế: bấm thử, xin lượt check.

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
- Việc 4: 6 HV chứ không phải 15 như kế hoạch: 7 HV còn lại MT mới mới có một phần điểm nên chưa đóng (đóng khi MT chốt); 3 họp đã xếp lịch giữ.
- Việc 4: mỗi MT mới chỉ đóng việc MT cũ MỘT lần (nhật ký `sos_coordination.thay_mt` trên lượt mới), để việc người dùng Khôi phục không bị đóng lại khi lưu lại điểm. HV KCK đủ điểm cũng coi là không SOS. MT vắng một kỹ năng (chưa đủ điểm) mà không SOS thì chưa đóng.
- Việc 4: `khepLuotCu` chỉ khép lượt TRƯỚC (lộ trình cũ hơn, hoặc cùng lộ trình số MT nhỏ hơn); trước đây khép cả lượt của lộ trình mới hơn.
- Việc 4: việc báo PH của TVV do TVV Khôi phục ở việc của mình (GVCN không khôi phục hộ, như luật cũ). Việc MT cũ "Thay bởi MTn" vẫn là bước ✕ ở Tuyến và mở được.
- Việc 4, chưa làm: điểm MT1 nhập muộn, SAU khi MT2 đã chốt, vẫn sinh việc cho MT1 như trước (kế hoạch không nói).
- Việc 5: ô Số buổi / Người dạy trong form PA chỉ hiện khi PA đang có giá trị đó (sửa được); Thêm, Thay, Đề xuất không hiện. Web chỉ gửi hai trường khi có giá trị hoặc khi đổi.
- Việc 5: lần ghi để trống số buổi lưu dòng buổi với số 1 (cột không cho trống); "trống" đọc từ `case_followups.so_buoi` (`SO_BUOI_DONG`), nên không cộng vào tổng. Trang Tutor hiện "—" khi có lần ghi mà 0 buổi.
- Việc 5: số buổi dự kiến cũng không bắt buộc; PA không có số buổi thì ô ở Kết quả để trống, không điền sẵn 1; Tự học không có ô số buổi khi PA không có số.
- Sửa kèm cho Việc 4: DB dựng mới ghi sẵn dấu `n331_dong_viec_mt_cu_da_chay` (`duLieuNen.ts`, `kiemSauInit.ts`).
- Việc 7: PA giữ Mini Test = PA đang chạy có người dạy, id nhỏ nhất. Kết quả cuối của PA đó kèm Mini Test; GV môn khác không còn dòng Mini Test "làm thay", chỉ có dòng Kết quả của mình.
- Việc 7: Case tự Hoàn thành khi Mini Test ≥ 70 % VÀ PA của Case đó đã khép; trước đây ghi Mini Test khép cả bộ.
- Việc 7: PA Bổ trợ giữa khoá nhiều môn (`gk:`) theo người giữ như PA thường (chủ Case, kỳ quá hạn thì GVBM lúc hạn); GVBM môn đó, GVCN, Quản lý ghi được. Lịch dạy vẫn chung.
- Việc 7: cột mới `case_followups.mini_test_id` cho biết lần ghi nào kèm Mini Test. Nhóm `gk:` hai PA hạn khác nhau: chỉ số "PA cần cập nhật" chỉ đếm PA đã tới hạn, Công việc hiện thêm PA hạn ngày mai (như PA thường).
- Phép kiểm P1-04 (`prAuViec`): bản nền cũng đỏ với HV 58 vì phép kiểm gộp cả dòng họp của Head; đã lọc đúng việc phối hợp.
- Việc 6: lượt trong khoá gộp là loại + số lượt (`mock2`, `progress1`), nên Progress 1 khác MT1. Case không có lượt / không có kỹ năng: phần đó rỗng, vẫn gộp với nhau.
- Việc 6: "Kết quả cuối" và "Ghi kết quả PA" vẫn chung một loại việc; Mini Test là dòng riêng. Khoá `gop:` cũ trong link chuông mở dòng đầu khớp.
- Việc 6: số đếm (`khoaDemCu`, `donViDem`) giữ code; số dòng tăng theo cách gộp mới. Bản chép, QT xem Tất cả: 1.956 việc trước = sau (cùng khoá), 1.247 → 1.428 dòng, Kết quả PA 155 → 306 dòng.
- Việc 6: Xác nhận PA cùng lúc nhiều HV khác kỹ năng / lớp / MT / loại PA → 400, chưa ghi PA nào. Hoàn tác cả lô không siết. Khối "PA đang chạy" ở web gom cùng luật.
- Việc 6: hộp Chờ duyệt của Head giữ nguyên (PTA chốt 23/12), xem "Chờ chủ SP".
- Việc 8: khối chọn ở `web/src/modules/yThuc/KhoiChonPa.tsx`; dữ liệu `iv.chonPa` (`duLieuChonPa`). Ba dòng SOS · Điểm · Quy chế nằm ở chặng Case của `CasePanel` (form trong thẻ PA không lặp lại).
- Việc 8: còn Hoàn tác (10 giây) thì ba ô vẫn hiện; bấm ô khác = hoàn tác rồi mở lại form ở ô đó. Case chưa có Mô tả thì thẻ Chọn PA vẫn khoá như trước (L50).
- Việc 8: "Chọn PA" ở Phân tích (`SoLieu.tsx`) mở panel, không xác nhận thẳng một nút.
- Việc 8, có từ trước: React cảnh báo thứ tự hook ở `KhungPanel.tsx:106` (`useContext` sau `&&`); không phải của đợt này, chưa sửa.
- Việc 9: nhóm "Chọn PA" từ 2 HV mở thẳng bảng; "‹ Từng HV" về thân Case từng HV. Ba lựa chọn tải một lần `GET /interventions/chon-pa?ids=`. HV Giữ không cần Nội dung.
- Việc 9: bỏ ô Người dạy chung ở Xác nhận PA nhiều HV (N339); PA đã có người thì sửa ở "Sửa riêng".
- Việc 9: `SkillBoard`, `BangSos`, `MoRongSos`, `ChiTietKyNang` đã liệt kê đủ mọi PA, không sửa.

## Chờ chủ SP
- Head duyệt / từ chối nhiều thẻ Đề xuất PA cùng lúc khi khác kỹ năng, khác lớp: có siết theo N332 không? Web đang cho làm; mỗi thẻ vẫn giữ PA, nội dung, lịch sử riêng. Khi Từ chối nhiều thẻ, lý do gõ một lần được chép nguyên văn vào mọi thẻ đã chọn (`tuChoiNhieu`, `server/src/duyet/yeuCau.ts`).

## Gộp (PTA 23/12)
- Thứ tự vào main: 10b → 10a → 11 → 12, không gộp main khi chủ SP chưa duyệt. Bấm thử xong: `git merge claude/dot-10a-han-nhac-viec-2ff861` (không rebase), kiểm phần đụng nhau, mở lại một lần Công việc, Báo PH của TVV, chi tiết Mock Test, bảng Phối hợp / SOS; nhắn PTA sha; chờ lượt mới chạy check. PR đặt base là nhánh 10a.
