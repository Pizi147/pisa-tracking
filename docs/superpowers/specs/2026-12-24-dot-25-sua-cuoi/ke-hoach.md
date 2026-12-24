# Đợt 25 · Đợt sửa cuối

Mục tiêu: sửa hết lỗi của lượt bấm thử chung 24/12 cùng các mục dồn lại từ đêm 24/12, trong ba PR không chạm tệp của nhau.

Trạng thái: Q1–Q8 ĐÃ DUYỆT (N407, N408). 25c XONG, vào main (#3387). 25a, 25b đang chạy, làm đủ mọi việc trong bảng.

Nguồn: N405, N406, N407 (`grep -n "^| N40[567] " plan.md`) · mục 27–34 ở `../2026-12-24-loi-gom-dem/ke-hoach.md` · bốn báo cáo bấm thử (tóm tắt ở tệp này; ảnh có tên HV nên chỉ nằm trên máy Phong).

## Luật chung cho ba phiên

- Model: Opus 5.6 · effort high. Phương án B: Sonnet 5.6 · high.
- Skill: `karpathy-guidelines`, `ponytail` (lite khi sửa giao diện), `thiet-ke` loại A cho phần giao diện. Không gọi agent bấm thử.
- Mỗi việc: viết phép kiểm tái hiện lỗi, thấy đỏ, sửa ở gốc, thấy xanh, commit. Lỗi không tái hiện được thì ghi vào bàn giao, không sửa đoán.
- Chỉ sửa tệp trong cột "Tệp" của phần mình. Cần tệp của phần khác thì nhắn PTA.
- Tệp chung `server/src/tests/run.ts`: chỉ thêm dòng đăng ký phép kiểm. Chữ tiếng Anh mới: tệp `shared/i18n/en/dot25<a|b|c>.ts`, đăng ký một dòng ở `en.ts`.
- Đụng trạng thái, Hoàn tác thì thử trên bản chép `mig.sqlite` (K22). Phiên cloud không có bản chép: ghi ca cần thử vào bàn giao, PTA thử ở máy.
- Tốc độ (K18): không thêm request; đường gọi nhiều ghi số câu SQL trước và sau.
- Trước khi mở PR: kéo main, `npm run check` đầy đủ trên cloud. PR chờ chủ SP duyệt.
- Bàn giao: `ban-giao-dot-25<a|b|c>.md` ở thư mục này, có mục "Để bấm thử cuối".

## Chủ SP đã duyệt (N407, N408)

| # | Hiện nay | Khuyến nghị | Phần |
|---|---|---|---|
| Q1 | HV mới chuyển gộp vào phiếu bàn giao cũ của lớp, việc vừa giao đã quá hạn | HV mới có hạn riêng theo tuần chuyển, HV cũ giữ hạn cũ | 25b |
| Q2 | Đổi GV "Từ tuần" sau: GV mới không có tin, mở lớp bị chặn | Tin "Sắp nhận lớp … từ W…" lúc lưu, cho xem lớp trước (chỉ xem) | 25b |
| Q3 | Đổi GV về rồi đổi lại trong ngày: ô Giao việc tự bỏ tích, kể cả khi người rời ô đã dạy lâu | Chỉ tự bỏ tích khi người rời ô mới nhận lớp lần đầu trong hôm nay | 25b |
| Q4 | Chốt Cuối khoá cả lớp rồi rời trang thì mất nút Hoàn tác cả lượt | Giữ nút tới khi có HV được bàn giao; lượt có Kỳ vọng vẫn 15 phút | 25b |
| Q5 | Ghi chú HV đã lưu nhưng hồ sơ không hiện | Một dòng Ghi chú ở đầu hồ sơ khi có chữ | PTA Design, nhánh `giao-dien-dong-bo` |
| Q6 | HV thi MT trước, Target điền sau: chip ở hàng lớp tính là SOS, tab Đang SOS không tính (bản chép: 14 HV, 18 bài) | Hai nơi cùng tính theo Target của lộ trình; không tự tạo Case cho bài cũ | 25a |
| Q7 | Gửi Head duyệt xong, panel Case không ghi gì | Thêm dòng trạng thái "Chờ Head duyệt" | 25a |
| Q8 | Chuyển ba HV cùng lớp, bấm từng HV: GVCN và BPXL mỗi người ba tin, mở ra cùng một việc | Còn một tin "Bàn giao · 3 HV" khi tin trước chưa đọc | 25b |

## Phần 25a · Vi phạm, Case, điểm, số SOS

Nhánh `claude/dot-25a-vi-pham-case`, chạy trên cloud.

| Việc | Hiện nay sai | Cần đúng | Tệp |
|---|---|---|---|
| a1 | Hai người cùng sửa Mô tả Case: người lưu sau bấm mãi vẫn lỗi, vì web luôn gửi giờ lúc mở panel. Không xem được người kia viết gì. Giờ trong câu báo lệch 7 tiếng | Sau lỗi 409: hiện chữ người kia vừa lưu, giữ nguyên chữ đang gõ, cho chọn "Lưu đè" hoặc "Lấy bản mới"; lưu đè gửi giờ mới. Giờ theo GMT+7 | `web/src/modules/cases/CasePanel.tsx` (723, 798), `server/src/cases/cases.ts` (1550, 1615), hàm giờ ở `shared/domain/display.ts:84` |
| a2 | Hoàn tác Lưu kết quả PA Tutor: mất chữ ô Nội dung | Mọi ô về đúng chữ trước khi Hoàn tác | `cases.ts` `hoanTacKetQua` (nháp thiếu `buoi`), `CapNhatTuan.tsx` |
| a3 | Hộp "Tạo lần mới": vi phạm không tích thành "Đã ghi nhận" | Ở lại hàng chờ, GVCN lần sau vẫn thấy (N406 ①). Chỉ đường từ hộp này; đường khác giữ N246 | `XacNhanXuLyPanel.tsx` khoảng 557, `HopLanDangDo.tsx`, đường lưu ở `server/src/yThuc/xuLy.ts` |
| a4 | Hộp trên: nút ghi "Tạo lần mới (5)" rồi thành "· 5s" | Nút luôn giữ đủ chữ và số giây | `HopLanDangDo.tsx` (`nutMoi`) |
| a5 | Vi phạm đã xoá, quá giờ Hoàn tác: chỉ Quản trị lấy lại được | Nút "Khôi phục" ở Lịch sử vi phạm cho người xoá, GVCN, Head (N406 ②). Quyền kiểm ở máy chủ, đúng chi nhánh | lịch sử vi phạm của HV, đường khôi phục thùng rác đang có |
| a6 | Hai lần xử lý của một HV cùng chờ duyệt trông giống hệt nhau | Mỗi dòng có ngày gửi và vài chữ đầu của lý do (N406 ③) | `web/src/modules/duyet/`, `server/src/duyet/loaiYeuCau.ts` |
| a7 | Sửa điểm lên đạt: Case tạm có Mô tả biến mất | Giữ ở lịch sử, ghi "Đã rút (sửa điểm)" (N406 ④). Case tạm trống vẫn tự mất; sửa điểm xuống lại thì Case cũ mở lại, không sinh Case thứ hai | `server/src/cases/sos.ts` |
| a8 | Hàng lớp ghi "Vi phạm chờ 0" | Đếm đủ vi phạm mới, 0 thì không hiện | `server/src/classes/dongHocVien.ts:153` |
| a9 | Lưu trữ: tab ghi Đã xoá 31, mở ra 0 dòng | Số và danh sách cùng chi nhánh | `web/src/modules/students/LuuTruPage.tsx:110` |
| a10 | Q6. Gốc: `standing.ts` lấy Target của bài, trống thì lấy Target của lộ trình; `resultOf` (`fasttrack/attempts.ts:297`) chỉ lấy Target của bài | Đang SOS dùng cùng cách lấy Target với chip. Không sửa `resultOf` cho mọi nơi gọi: nó còn quyết định sinh Case. Phép kiểm: hai số bằng nhau từng lớp; số Case không đổi | `server/src/worklist/danhGia.ts` |
| a11 | Q7 | Dòng "Chờ Head duyệt" cùng chỗ với các dòng trạng thái khác của PA | `CasePanel.tsx` |
| a12 | `OBaoPh`, `BaoPhDu` không còn nơi dùng (mục 31) | Gỡ | `yThuc/BangLan.tsx` |

## Phần 25b · Lớp, chuyển lớp, phân công, Cuối khoá

Nhánh `claude/dot-25b-lop-chuyen-lop`, chạy ở máy Phong (cần bản chép thật).

| Việc | Hiện nay sai | Cần đúng | Tệp |
|---|---|---|---|
| b1 | Chuyển lớp "Ngay hôm nay": bài MT đã thi, đủ điểm trừ kỹ năng Đã huỷ, bị ghi sang lớp mới | Bài đã có điểm ở lại lớp cũ, kể cả khi không còn ô chờ. Hoàn tác chuyển lớp vẫn về đúng. Đếm trên bản chép có bao nhiêu bài đã bị ghi nhầm, báo PTA, không tự sửa dữ liệu | `server/src/classes/luatLoTrinh.ts` khoảng 484–488 |
| b2 | Đổi GV, đổi về, đổi lại trong ngày: hộp không ghi giao việc mà BPXL vẫn có "Việc mới", có lần hai việc giống nhau, có cả môn không đổi | Việc sinh ra đúng bằng việc trong hộp; mỗi lớp một việc còn mở | `server/src/classes/lienPhongBan.ts:810` (`capCanXet` lấy cả `het_doi`), `phanCongGv.ts:247` |
| b3 | Đổi tay về GV cũ trong ngày: người không còn dạy vẫn giữ tin "Bạn nhận lớp", người đang dạy nhận tin thừa | Gỡ tin chưa đọc của lượt bị đảo; người vẫn dạy không có tin | như b2 |
| b4 | Việc Đổi GV của BPXL ghi "n HV" bằng số ô đổi | Đếm HV của lớp | `server/src/worklist/giaoViec.ts:2595` |
| b5 | Dải Sắp nhận ghi một tuần cho mọi HV | Khác tuần thì chia theo tuần | `web/src/modules/classes/DaiChuyenLop.tsx:83`, `server/src/classes/daiChuyenLop.ts` |
| b6 | Chốt lộ trình xong: không có ở Đã hoàn thành, mở link ra "Không tìm thấy việc". Gốc: sổ việc xong không có loại này | Có ở Đã hoàn thành của người chốt, mở được từ link và chuông, xem lại đủ nội dung (N278 ①, K8). Hoàn tác chốt thì dòng xong mất | `server/src/phanTich/viecDaXong.ts`, `server/src/worklist/moViec.ts` |
| b7 | Sau khi chốt, thanh nút dưới Cuối khoá nằm giữa màn | Luôn sát chân trang | trang Cuối khoá |
| b8 | Thông báo "Đã hoàn tác" che nút Chốt (mục 33); ô Bước tiếp cắt chữ (mục 34) | Không che, đủ chữ | trang và panel Cuối khoá |
| b9 | Huỷ lịch đổi GV gửi "Dừng hẳn · Đổi GV" cho 10 người, 6 người không phải GV cũ hay mới | Tìm vì sao trước. Người theo dõi thì giữ; không liên quan thì bỏ | `lienPhongBan.ts` |
| b10 | Hộp Lưu phân công: đếm Case khác tin nhận lớp (mục 27); tên việc xuống hai dòng (mục 30); ghi "3 lớp" mà kê 2 | Cùng cách đếm với tin; một dòng; kê đủ | `HopLuuPhanCong.tsx`, `shared/domain/phanCongGv.ts` |
| b11 | Tìm tên HV ở Công việc không ra dòng Chuyển lớp của BPXL (mục 29) | Ra | `giaoViec.ts`, thêm `tenHv` |
| b12 | Panel chuyển lớp viết hai hạn liền nhau; đóng phân công hỏi "Bỏ chữ đang gõ?" | Tách hai hạn; hỏi "Bỏ thay đổi?" | panel chuyển lớp, trang Phân công |
| b13 | A3 (N405 ③): máy tự huỷ quyết định chuyển vì HV đã rời lớp cũ, GV lớp đến không biết | Báo như khi có người huỷ | `server/src/classes/lenhChuyen.ts` |
| b14 | Q1, Q2, Q3, Q4, Q8 (đã duyệt) | Theo bảng trên | `lenhChuyen.ts`, `phanCongGv.ts`, `HopLuuPhanCong.tsx:158`, trang Cuối khoá |
| b15 | Học tiếp đã đổi lớp, bấm Đổi rồi lưu mà không sửa tuần: tuần bắt đầu có thể nhảy sang tuần bấm Đổi (mới đọc mã, chưa tái hiện) | Tái hiện trước. Không gõ thì giữ tuần cũ | `server/src/loTrinh/buocTiep.ts` khoảng 779 |

## Phần 25c · Công việc, chuông, tài khoản

Nhánh `claude/dot-25c-cong-viec-chuong`, chạy trên cloud.

| Việc | Hiện nay sai | Cần đúng | Tệp |
|---|---|---|---|
| c1 | Hoàn tác giao việc chấm bài khi người nhận đã đọc: họ có tin "Việc chuyển sang người theo luật…" | Tin "Đã hoàn tác giao việc", nêu tên việc; chưa đọc thì gỡ tin như nay | `server/src/worklist/ghiDe.ts` khoảng 258, `shared/domain/cauTin.ts:133` |
| c2 | Việc giao tay, người nhận đã đọc rồi bị Hoàn tác: tin mất, không báo | Cùng câu với c1. Chưa đọc thì gỡ, không báo | `server/src/worklist/mgmttasks.ts:2007` |
| c3 | Tin xoá việc: câu ghép sai nghĩa, bấm vào không có trang | "(người) đã xoá việc · (tên việc)", không bấm được | `mgmttasks.ts:2143`, `cauTin.ts` |
| c4 | Tin giao việc có giờ chỉ ghi "hạn hôm nay" | Có giờ thì ghi giờ | `cauTin.ts`, nơi dựng tin |
| c5 | Tin giao bài chấm và Báo cáo PH lặp "Việc được giao cho bạn", thiếu MT, tuần, kỹ năng, hạn | Một câu, đủ các ý đó | `ghiDe.ts`, `cauTin.ts` |
| c6 | "Việc tiếp ›" ở dòng cuối đang hiện thì nhảy lên đầu | Đi tới dòng kế phía sau, kể cả dòng sau "Xem thêm"; hết nhóm mới vòng lên | `web/src/modules/congViec/HoTroHocVienTab.tsx` (`keTiep`) |
| c7 | Admin: nhóm "Hôm nay" có dòng hạn 15/12 | Quá hạn thì vào Quá hạn. Số đầu trang vẫn không cộng dòng theo dõi (N234), chủ SP 24/12: "Giữ hai số như vậy" | `server/src/classes/theoDoiBcPh.ts`, `server/src/worklist/mywork.ts` khoảng 2024 |
| c8 | Nhắc việc ghi 32, Công việc ghi 39 quá hạn (TVV) | Tìm cách đếm hai bên rồi dùng một cách | nút Nhắc việc |
| c9 | Tổng quan 291 quá hạn, Công việc 304 (Head) | Đếm lại 13 việc lệch. Đúng là việc quản lý và chấm chéo thì giữ (luật 17/12, `tongQuanVai.ts:23`); khác thì báo PTA | chỉ đọc |
| c10 | Dòng Chuyển lớp hai tuần ghi "W3 SEP · vào , W4 SEP" (mục 28); dòng Báo cáo PH trống dòng tên (mục 32); việc tay không gắn HV bị cắt tên | Chữ liền, không dòng trống, tên đủ | `DanhSachViec.tsx` |
| c11 | A1 (N405 ①): Hoàn tác Kết thúc học kèm "Tạo việc" để lại ba tin | Thu tin chưa đọc, không gửi "Dừng hẳn"; ai đã đọc nhận một tin của việc mình giữ | `server/src/worklist/tuyenLe.ts` |
| c12 | A2 (N405 ②): SĐT tài khoản hai luật; tạo tài khoản sai SĐT thì ô không đỏ | Một luật 8–15 chữ số, kể cả đường tạo; lỗi nằm ngay ở ô. SĐT không phải của tài khoản thì giữ | `platform/accounts.ts:698`, `ProfilePage.tsx:151`, `AccountsAdmin.tsx` |
| c13 | `prDot22c.tests.ts:12` đỏ trên Windows | Nhận cả hai kiểu xuống dòng | tệp đó |

## Không làm trong đợt này

- Ba chỗ báo quá hạn lệch nhau khoảng một phút lúc vừa tới giờ hạn: tự khớp.
- TVV tìm HV của TVV khác ra "Không có học viên nào khớp": đúng quyền.
- Bài Case ghi W3 DEC, bảng điểm W4 DEC; Đang SOS ghi "Từ W1 FEB 2027": mới thấy một lần mỗi cái, 25a soi, có gốc thì sửa.

## Thứ tự

25a và 25c chạy cùng lúc trên cloud, 25b ở máy. Ba phần không chung tệp mã. Nhánh `giao-dien-dong-bo` có chạm nhẹ `CasePanel.tsx`: ai vào main trước thì bên kia kéo main.

25d (dòng "n HV" ở Công việc, N409) chạy sau khi 25c vào main: `ke-hoach-25d.md`.

Sau khi các PR vào main: PTA bấm lại đúng các ca trên, thêm phần lượt đầu chưa thử (tin góc màn, thư nhắc, đổi người cột W2, lượt trộn ba loại, vai CX, sang ngày thật).
