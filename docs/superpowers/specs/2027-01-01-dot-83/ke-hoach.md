# Đợt 83 · Làm nốt mọi việc còn nợ (N601), 01/01/2027

Chủ SP: "làm đi" (đổi cách đếm môn đạt) và "rà xem còn gì chưa làm lên plan làm luôn đi". PTA rà mọi ghi chú "để sau" từ tháng 12 tới nay (khoảng 570 ý, bốn lượt đọc), đối chiếu mã main `bee50b201`; dưới đây là phần còn nợ thật. Danh sách "để sau" cũ hơn trong `plan.md`, `trang-thai.md`, `ban-giao-pta.md` coi như đã khép.

Mỗi phần một worktree, KHÔNG push, không mở PR, không `npm run check` đầy đủ. PTA rà, ghép, kiểm đầy đủ một lần, một PR.

| Phần | Việc | Nhánh | Model |
|---|---|---|---|
| 83 (PTA) | Đếm môn đạt trên đủ số môn ở mọi nơi; hồ sơ HV: tên môn Foundation ở khối Công việc, "Chưa đủ điểm" | `claude/dot-83-dem-du-mon` | PTA |
| 83a | Điểm, Test, Cuối khoá, hồ sơ lớp | `claude/dot-83a-diem-test` | Opus bản mới nhất · high (phương án B: Sonnet · high) |
| 83b | Công việc, vi phạm, duyệt, chuông | `claude/dot-83b-cong-viec` | như trên |
| 83c | Chữ, tên môn, nhãn SOS, tutor, hướng dẫn, rồi các ca Hoàn tác cần dựng lại | `claude/dot-83c-chu-hoan-tac` | như trên |
| 83d | Phiếu tại chỗ cho mọi loại Test (N603); Huỷ hẹn kết thúc lớp (N602 ③) | `claude/dot-83d-phieu-test` | như trên |

**Luật chung:** mỗi lỗi một phép kiểm, đỏ trước khi sửa. Dựng ca không ra thì KHÔNG sửa, ghi "không tái hiện" kèm cách đã thử. Việc nào làm ra phải đổi luật, đổi quyền, đổi cách đếm, bỏ thao tác: dừng ý đó, ghi vào "Cần PTA quyết". Hoàn tác không được xoá thứ người khác vừa ghi (K5). Chữ ngắn (K6), hộp và nút theo mẫu đang có (K4).

**Tốc độ + compute:** không thêm request khi mở màn; đụng `/my-work`, chuông, Tổng quan thì ghi số câu, thời gian trước và sau trên bản chép `mig.sqlite` (chép ra scratchpad, bản gốc chỉ đọc).

## 83a · Điểm, Test, Cuối khoá, hồ sơ lớp
1. **Lớn.** Lớp thường, GV sửa điểm kéo theo việc khác (đổi đạt / chưa đạt, bỏ vắng, bỏ huỷ, dời tuần) thì chỉ có "✓ Đã lưu", không Hoàn tác; MT Fast Track có. `normal/regular.ts` khoảng 1114, 1176, `fasttrack/hoanTacDiem.ts`, mẫu `chupTruocLuu` (`fasttrack/attempts.ts` khoảng 2808), web `LuoiThuong.tsx` 375 đến 388. Trả lại đủ: điểm, tổng, dấu vắng / huỷ, tuần, Case, PA, việc báo PH, tin chưa đọc. Người khác đã làm tiếp trên đó thì báo rõ, không đè.
2. Cuối khoá, trước khi Chốt: câu báo đếm "n việc Trao đổi với PH" cả cho HV quyết lại y như PH đã nghe. `CuoiKhoaLop.tsx` 858 đến 873, `shared/domain/cuoiKhoa.ts` 168 đến 193. Số báo = đúng số việc sẽ sinh.
3. Kế hoạch Test: báo vắng ở ô đang hiện điểm mà người khác vừa sửa điểm đó thì không hỏi, điểm mới bị cất. `test/keHoach/HopKyNang.tsx` 37 đến 40. (Một lượt rà nói đã so bản lúc mở: kiểm trước.)
4. Gõ "-" ở W1 khi người khác vừa chấm cả W1 và W2: chỉ hỏi một câu. `fasttrack/attempts.ts` 2833, 2906. Hộp hỏi kể đủ hai điểm.
5. Test › Quá hạn chấm: phần của mình hết, GV khác còn bài thì cột Hạn vẫn như mình đang nợ. `test/lichTest/KhoiNo.tsx` 82.
6. Lớp vừa tạo, chưa có HV: bảng trống có nút "+ Học viên" mở đúng hộp thêm HV đang có. `classes/BangHoSoLop.tsx` 311, chỉ người có quyền thêm.
7. Lưới Tiến độ trên lớp phải kéo ngang thì hàng tên cột không đứng yên khi cuộn xuống. `index.css` khoảng 2077.
8. Lớp Foundation: `ChuyenLopPanel.tsx` 128 ghi tên môn theo chương trình.
9. **N602 ②.** Trang Test: lớp đang có lưới ở "Quá hạn chấm" thì hàng ở khối tuần không mở lưới thứ hai; bấm thì mở và nhảy lên lưới ở "Quá hạn chấm", con trỏ vào ô đầu cần nhập. `LichTestTab.tsx` 224, 234 đến 236, `KhoiNo.tsx`. Lớp có bài của tuần này chưa nằm trong "Quá hạn chấm" (bài khác, môn khác) thì vẫn phải chấm được: không giấu bài nào.

## 83b · Công việc, vi phạm, duyệt, chuông
1. HV có đợt vi phạm mới: khung Xử lý vi phạm hiện sẵn Mô tả GVCN gõ ở đợt trước. `worklist/giaoViec.ts` 2368 đến 2370 (không xét `chuaCo`, dòng 2301), dọn ở 443 đến 447. Chữ cũ vẫn xem được ở đợt cũ.
2. Công việc › Tất cả: việc con còn mở của Xử lý vi phạm, SOS, việc khung mà việc chính đã xong thì không hiện, hộp Chọn người vẫn đếm. `worklist/hieuLuc.ts` 41 đến 46, `giaoViec.ts` 2974. Đo lại `/my-work`.
3. Bảng cấp bậc cả lớp: hai người cùng đổi tháng một HV, người sau đè, không báo. `yThuc/lo.ts` 145 đến 150 (một lượt rà nói đã báo 409: kiểm trước, riêng ca chỉ đổi tháng).
4. Sửa đề xuất đã gửi Head: có "Đã lưu · Hoàn tác". `duyet/DeXuatSuaPanel.tsx` 68.
5. Rút thẻ "Giữ PA của tôi": có Hoàn tác. `duyet/loaiYeuCau.ts` 1226. Rút đề xuất vi phạm rồi Hoàn tác không bị từ chối khi có lần xử lý mới nhận trùng số (803).
6. Tin gom "Bạn nhận việc của…", tin nhận lớp: lớp, HV đã sang người khác thì tin chưa đọc bỏ dòng đó. `platform/tinNghi.ts` 4.
7. Bấm tin Báo cáo PH của đợt đã bỏ: nói đợt đã bỏ, không "Không tìm thấy việc.". `worklist/moViec.ts` 287.
8. Báo cáo PH mở từ Đang theo dõi ghi "Chưa có người", mở từ Công việc thì có tên. `worklist/theoDoiViec.ts` 344.
9. GV sửa vi phạm bị trả lại: ô Môn đúng bộ môn của lớp (kể cả môn tự đặt). `congViec/PanelTraLai.tsx` 340, như `RecordViolationPanel.tsx` 412.
10. Nhắc việc: "a/b HV" của Báo cáo PH tô màu tiến độ như trang Công việc (`mucTienDo`). "+n bước" còn lại ở `yThuc/DongYt31.tsx` 64 thành "+n việc" như hồ sơ HV (Đợt 81b), nếu cùng cách đếm.
11. Đầu khung SOS ghi một mức, Mô tả và Tuyến ghi mức khác (ca ghi ngày 21/12): dò trên bản chép toàn bộ khung SOS đang mở, lệch thì tìm gốc.
12. **N602 ①.** Dòng "Mô tả Case" chỉ gộp HV cùng hạn (như Kết quả PA, `shared/domain/gopViec.ts` 151 đến 157). Cộng các nhóm bằng số đầu trang ở Công việc, hồ sơ lớp, Nhắc việc. Dòng SOS để nguyên. Kiểm trên bản chép: mọi người có việc, tổng nhóm = đầu trang.

## 83c · Chữ, tên môn, SOS, tutor, hướng dẫn, Hoàn tác
1. Tên môn lớp Foundation (G+V, P) ở: khung tin Đổi GV (`PanelNhanTin.tsx` 151), `KhoiCasePa.tsx` 60, `ThanhCanLam.tsx` 34, `PanelViec.tsx` 507, bảng Giáo viên ở Phân tích (`phanTich/giaoVien.ts` 835, 1170, 1188: GV chỉ dạy FOU thì G+V, P; dạy nhiều chương trình thì giữ).
2. Nhãn rời "SOS 2", "SOS 3" còn sót thành S2, S3 (N589): `CaseLo.tsx` 192, `hoSoHocVien.ts` 293, `SapThiSos.tsx` 46, `TongQuanVai.tsx` 364, `LopToiDay.tsx` 63, tệp Excel của Phân tích. Giữ chữ trong câu văn, chữ đọc màn hình, nhật ký đã lưu, tên khung "Phối hợp SOS".
3. Danh sách học sinh › Đang SOS: HV chỉ có Case tạm (MT chưa chấm đủ) hoặc Case ẩn sau thi thật không bị ghi đỏ "Chưa mở Case", "Chưa có PA"; lọc "Chưa có PA" khớp số ở Tổng quan CX. `classes/hocVienSos.ts` 230, `DanhSachHvLop.tsx` 452 đến 510, mẫu `worklist/hvCanChuY.ts` 24. Đo cùng lúc nhãn SOS tạm đủ bốn kỹ năng ở vai BPXL có thiếu chỗ không (294).
4. Bỏ khối "Đánh giá tutor" ở Kết quả PA "Kèm 1-1 với GV" (N467 ②⑦, N472, N478 câu 1). `cases/BuoiTutorO.tsx` khoảng 88 đến 152, `CapNhatTuan.tsx`, `paDongBo.ts` 139. Giữ loại PA, ô người dạy, dòng buổi, dữ liệu đã ghi (lần ghi cũ có đánh giá thì vẫn đọc được ở lịch sử). Lưu lại kết quả cũ không làm mất đánh giá đã ghi. Trang Họp đơn vị: bỏ dòng Số lượng, Chất lượng Tutor và đơn vị "Tutor part-time" khỏi danh sách chọn; số đã ghi giữ.
5. Một tên: ô chọn môn ở Lộ trình mới, Học tiếp, Quay lại học ghi như ô ở Hồ sơ, Thêm HV. `DauHoSo.tsx` 100, `IntakePanel.tsx` 417, `PanelLoTrinhMoi.tsx` 174.
6. Hoàn tác hồ sơ cá nhân, tài khoản, thông tin HV khi người khác vừa sửa: câu báo đúng nghĩa (`cauHoanTacTrung`, Đợt 63d). `ProfilePage.tsx` 127, `AccountsAdmin.tsx` 831, `StudentManagePanel.tsx` 317.
7. Hướng dẫn GV bỏ "đổi Target cần ghi lý do" (N586), `shared/huongDan/gv.ts` 721, 727. Sổ tay in `docs/cam-nang/noi-dung/gv.mjs` 17, 34, 88, 104: sửa chữ cũ ("Nhập điểm MT cũ", "Speaking chấm chung", ai trả lại vi phạm); không in PDF.
8. Bản tiếng Anh "1 incidents" (`ov12e.ts` 28, `uiConLai.ts` 51); bỏ câu dịch không ai dùng (`dot53e.ts` 31).
9. Chặn tên môn tự đặt có "/" hoặc "%" nếu làm hỏng đường dẫn. `platform/sysconfig.ts` 334. ("Văn/Sử & Địa" là tên có thật trong phép kiểm Đợt 50a: đường đó đang chạy được thì để nguyên.)
10. Gỡ đường máy chủ web không còn gọi: `/cham/lich-test/qua-han`, `/tinh-hinh/:id/tra-loi`, `/hoan-tac`, `GET /admin/accounts/:id/xoa`, `addCoordination`. Grep web, chuông, thư trước khi gỡ; phép kiểm cũ chuyển sang đường đang dùng, không xoá suông.
11. **Dựng ca trước, ra lỗi mới sửa:**
   a. Chốt ngày thi rồi Hoàn tác: việc "Nhập dự kiến thi" không quay lại (`cases/sosAuto.ts` 626 đến 650, đọc luật mốc trước).
   b. Học tiếp kèm đổi lớp, Hoàn tác trong 15 phút: việc chính SOS tự khép (`loTrinh/buocTiep.ts` 1123, `goKhepGiuaChung`).
   c. Duyệt chuyển lớp "Ngay hôm nay", Admin làm xong việc, Head Huỷ quyết định: báo "đã có thay đổi" (`duyet/yeuCau.ts` 1237 đến 1260; 76a đã sửa nhánh TVV).
   d. Hoàn tác Quay lại học: người giữ Case nhận tin "vào Thùng rác".
   e. Đổi chương trình bỏ môn rồi Hoàn tác: phân công GV môn đó không về.
   f. Hẹn đổi qua lại giữ lớp và sang lớp khác rồi Hoàn tác: thừa tin "Dừng hẳn".
   g. Khung Thi thật: Hoàn tác điểm rồi Esc đóng cả khung.
   h. Phân tích › SOS: chấm bù xong, ô phía sau vẫn "chưa chấm".
   i. Đang gõ dở, bấm "Công việc" trên menu: mất chữ không hỏi.
## 83d · Phiếu tại chỗ cho mọi loại Test (N603), Huỷ hẹn kết thúc lớp
**Nay:** hồ sơ lớp, hồ sơ HV mở phiếu MT (`PanelPhieuMt`, `fasttrack/PhieuMt.tsx`); trang Test, lưới chấm, Kế hoạch Test, bảng khác vẫn `Link` sang trang `/mock-test/:id`. Bài lớp thường (Progress, Final, Checkpoint, bài tên riêng) chỉ có trang `/luot-test/:id` (`LuotThuongPage.tsx`).
1. Thân `LuotThuongPage` dùng được trong phiếu, cùng `KhungPanel` và cách xếp dọc như phiếu MT: đầu phiếu tên HV · tên bài, lớp lúc Test, lịch, Đạt từ; "‹ 2/7 ›" chuyển HV; đổi bài của HV ngay trong phiếu (kể cả từ bài lớp thường sang MT và ngược lại); tóm tắt; từng môn: điểm / tổng sửa tại chỗ, lịch, trạng thái, nhận xét, Case; lịch sử. Hộp con (Case, dời lịch, lịch sử môn) thay ruột phiếu, có "‹" về phiếu, không chồng panel. Giữ MỌI thao tác của trang (bảng thao tác TRƯỚC → SAU).
2. Bấm tên MT, tên bài Test ở bất kỳ đâu trong web (hồ sơ lớp mọi tab, trang Test: lịch, lưới chấm, Quá hạn chấm, Kế hoạch Test; hồ sơ HV, bảng Case, Phân tích, tin ở chuông) mở phiếu trên trang đang đứng. Khuyên làm một chỗ: bấm link `/mock-test/…`, `/luot-test/…` trong app giữ trang nền, đường dẫn đổi theo (nút lùi của trình duyệt đóng phiếu, chép link gửi người khác vẫn mở được), không sửa từng nơi. Mở trong một panel đang có thì thay ruột, có đường về (B11, K4). Danh sách HV cho "‹ ›" lấy từ nơi bấm khi có.
3. Mở thẳng bằng link (tab mới, thư, dấu trang): vẫn xem được đủ.
4. Chữ đang gõ dở ở lưới hay form bên dưới không mất khi mở, đóng phiếu; chữ gõ dở trong phiếu thì hỏi trước khi đóng, chuyển HV (K5). Đóng phiếu: trang dưới giữ chỗ cuộn, ô vừa sửa hiện số mới.
5. Quyền xem, quyền sửa y như trang cũ; BPXL, TVV không thấy thêm gì.
6. **N602 ③.** Lớp đã hẹn kết thúc: chỗ đang ghi lớp hẹn kết thúc có nút "Huỷ hẹn". Cùng quyền với Kết thúc lớp, gỡ lịch hẹn và tin chưa đọc của Admin, ghi nhật ký, có Hoàn tác; lượt quét đêm không đóng lớp nữa. `classes/xoaKetThucLop.ts` (`class.finish_scheduled`, `hen` ở `dongLopTrong`).

**Kiểm:** `prDot83d.tests.ts`. Tốc độ: mở phiếu không thêm request so với mở trang cũ; trang nền không tải lại toàn bộ. Ảnh cả màn 1440, sáng và tối: phiếu Progress, Final, Checkpoint cạnh phiếu MT; mở từ hồ sơ lớp và từ trang Test; 1280 một ảnh. PTA gửi chủ SP xem trước khi gộp.

## Kiểm K19
Bảng `mã câu | trả lời | phép kiểm` theo `docs/pta/cau-hoi-logic.md` cho phần đụng Công việc, chuông, quyền, Hoàn tác.

## Ra
`ban-giao-83a.md`, `83b.md`, `83c.md` cùng thư mục: từng mục một dòng (sửa gì, gốc, phép kiểm đỏ rồi xanh, hoặc không tái hiện), số đo, "Cần PTA quyết", "Để bấm thử cuối", ảnh cả màn 1440 trước và sau ở scratchpad.

## Không làm trong đợt này
- **PTA quyết giữ:** ô tìm đầu trang vẫn ra HV đã rời chi nhánh (Head, TVV cũ cần tìm lại) · GV cũ chấm bù xong thì hết quyền sửa · nhãn dải 60 đến 69 % ở Phân tích (đếm HV, không phải điểm) · Bảng vận hành lệch kẻ 1 px, Tổng quan CX 1280: đo lúc bấm thử.
- **Để riêng:** Bình luận ở việc Nhập điểm (tính năng mới) · đo lại compute toàn bộ sau Đợt 62 đến 83 (N502, làm trước lần deploy kế, xem `2026-12-26-giam-doc-turso/ke-hoach.md` mục 6) · Hoàn tác thẻ "Giữ PA của tôi" và gỡ vai TVV tốn nhiều lượt mạng: đo cùng lượt đó.

## PTA quyết khi ghép (01/01/2027)
- **83b:** lượt SOS chấm trước khi đổi cách làm tròn Writing giữ nguyên mức đã ghi (N169) · "+n bước" ở bảng lớp giữ cách đếm.
- **83b, chờ chủ SP:** dòng "Trao đổi với PH" của Chuyển lớp gộp HV khác hạn nên tổng các nhóm ít hơn đầu trang. Khuyến nghị: chỉ gộp HV cùng hạn, như Mô tả Case (N602 ①).
- **83c:** bỏ ngày thi mà chưa có MT cuối thì mốc PA về trống, theo luật OV-13a đang có · một tên "Môn học" ở mọi màn (thay "Kỹ năng học" của Đợt 63a), vì hồ sơ HV, Dán Excel, hướng dẫn đã dùng tên này.
- **83d:** Huỷ hẹn không trả lại HV đã được kết thúc học lúc hẹn (họ có Học lại riêng).
- **Sửa thêm khi ghép:** phiếu Test chưa thi ghi "Chưa thi" thay vì lặp mã tuần ba lần; "✓ Hoàn tác" của môn cuối ở lưới chấm không còn bị cột Kết quả che; Hoàn tác sửa điểm trong phiếu đã thử, chạy.
- **Việc để sau:** đang mở panel mà bấm chuông hoặc ô tìm thì hộp của chúng nằm dưới panel (mọi panel, có từ trước) · tên MT ở vài bảng Phân tích là chữ thường nên chưa mở được phiếu · "Progress Test · 3 HV" ở hàng lớp trang Test mở HV đầu, chưa có "n/N".
