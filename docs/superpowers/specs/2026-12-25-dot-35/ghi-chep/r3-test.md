# R3 · Test: sự thật trong mã cho kế hoạch Đợt 35 (main fc1c86176, 25/12; chỉ đọc, chưa chạy phép kiểm nào)
Đường dẫn tính từ `server/src/` trừ khi ghi `shared/`, `web/`. [ĐỀ XUẤT] = ý của tôi, chưa ai duyệt. Dấu ~ = dòng gần đúng.

## 1. Bài chưa chấm
**N81 đang chạy một luật gần giống, nhưng đếm từ HẠN CHẤM.** `quaHan30` (`shared/domain/congViec.ts:29`): quá hạn hơn 30 ngày. Hạn = thứ Hai tuần thi + 9, nên bài rời việc khoảng ngày 40 kể từ thứ Hai tuần thi.
- Hàm đêm `huyQuaHan30` (`fasttrack/absence.ts:257–296`, gọi ở `ops/doiChieuSo.ts:51`): chỉ lớp ĐANG CHẠY; đặt `sit_status='cancelled'`, `huy_vang=3`; tối đa 50 lượt / đêm; không tính lại kết quả (không SOS, Case, chuông).
- Lớp đã kết thúc: không huỷ. Công việc lọc lúc đọc (`worklist/mywork.ts:1297`). S chi nhánh khác lọc ở `fasttrack/attempts.ts:3269`.
- Test, Tổng quan không lọc lớp đã kết thúc: bài quá 30 ngày của lớp đó vẫn đỏ (đọc mã, chưa bấm).

**Quyết định theo TỪNG Ô kỹ năng.** Lõi: `conPhaiNhap` `shared/domain/fasttrack.ts:238`; trạng thái ô `viewSkill` `fasttrack/skillSchedule.ts` ~475–553.
- FT L R W S và MT0: `skillCells` `attempts.ts` ~480–675. Lớp thường: `regularSkillViews` ~681. S chấm chéo: `baiChamSpeaking` ~3267.
- Lọc lượt: `CON_O_SQL` `attempts.ts:789`; `LUOT_HIEN_TAI_SQL`, `LOP_CON_VIEC_SQL` (N476) `students/tamDung.ts:74, 98`.

**Nơi dùng**
| Nơi | Chỗ gọi |
|---|---|
| Công việc | `worklist/mywork.ts:936, 1198, 1297, 1310, 1336, 1391` |
| Thư nhắc việc | `ops/thuNhacViec.ts:74` gọi `myWork`, tự theo |
| Hồ sơ Lớp, việc theo HV | `classes/viecTheoEm.ts:54–58` gọi `myWork`, tự theo; `students/viecHocVien.ts:282` cùng hàm |
| Test | `cham/canCham.ts` `noQuaHan` 349, `oQuaHanCham` ~500, `hangLopTuan` ~685, `lichTest` ~925; API `routes/index.ts:1418, 1428` |
| Tổng quan | `worklist/metrics.ts:862, 976, 981`; `worklist/tongQuanMt.ts:71` |
| Phân tích | `phanTich/soNghiaVu.ts:161–165`, `phanTich/baoCao.ts:75–87` |
| Hồ sơ GV | `giaoVien/hoSo.ts:114, 422` |
Chưa lần hết: chuông (`platform/dayTin.ts`), danh sách HV của GV (`worklist/hvCuaToi.ts`). Hai tệp này không gọi thẳng hàm nợ chấm.

**Chèn MỘT chỗ được không: được, ở hàm đêm, kèm ba chỗ vá.** [ĐỀ XUẤT] giữ `huy_vang=3` làm dấu "GV chưa chấm"; dữ liệu cũ tự đúng, chấm bù và Phân tích đã chạy sẵn.
1. `absence.ts:271`: đổi `quaHan30(d.han)` sang mốc tuần thi (`d.tuan` có sẵn, `soNghiaVu.ts:169`); bỏ điều kiện lớp đang chạy.
2. Kết quả coi ô này là "đã huỷ" và tính trên môn còn lại: `normal/cuoiKhoa.ts:89`, `normal/kyVong.ts:87`. Phải trừ `huy_vang=3`, nếu không HV thiếu môn được tính như đủ. Lớp đang chạy hiện đã vậy.
3. GV cũ (đã đổi khỏi lớp) còn quyền nhờ `o_cho_tu` khác rỗng (`permissions.ts:122`). Huỷ xong cờ rỗng, GV cũ mất quyền chấm bù. Cần thêm nhánh `huy_vang=3`.
- Giữ lọc lúc đọc ở `mywork.ts:1297`, đổi cùng mốc: đêm đầu dồn nhiều bài, trần 50 lượt / đêm.
- KHÔNG thêm điều kiện 30 ngày ở `soNghiaVu.ts:165`: bài sẽ biến khỏi Phân tích (trái N81 (3)).
- Cách khác: tính lúc đọc, không ghi gì. Sạch dữ liệu hơn nhưng phải sửa mọi dòng ở bảng trên.

**Ngày nào của tuần thi.** Tuần thi = `attempt_skills.planned_period_id` của chính kỹ năng; dời tuần thì đếm lại. Luật chỉ ghi "kể từ tuần thi". [ĐỀ XUẤT] Chủ nhật + 30 (= thứ Hai + 36): mốc thô −36 ở `absence.ts:259` khi đó đúng luôn. Tính từ thứ Hai thì phải đổi thành −30.
**Bài có vài kỹ năng rồi:** ô có điểm giữ nguyên, chỉ kỹ năng trống rời. Writing có W1, thiếu W2: cả Writing thành "huỷ", điểm W1 giữ (QH-8). Theo luật mới chỉ W2 nên ghi "GV chưa chấm"; phải xét từng ô lúc vẽ.
**MT0 Speaking lớp đã kết thúc (N71) đang đếm từ NGÀY LỚP KẾT THÚC:** `lopConViec` `permissions.ts:261`, dùng ở 479, 515, 526 (cả quyền SỬA ô S). Sau 30 ngày GV Speaking không chấm bù được. L4 mục 9 cần bỏ mốc này ở đường chấm. PR #3515 chưa đụng.
**Lớp tự đóng:** `classes/xoaKetThucLop.ts` ~274 chờ hết ô chờ điểm; huỷ ô sớm hơn 9 ngày thì lớp thường tự vào Lưu trữ sớm hơn.

## 2. Lưu trữ
- Trang Test KHÔNG có Lưu trữ. Web có một trang chung `/hoc-vien/luu-tru` (`web/src/modules/students/LuuTruPage.tsx`), bốn tab: Lớp đã kết thúc và HV đã lưu trữ (`GET /hoc-vien-lop/luu-tru`, `routes/index.ts:2252`) · Công việc (`GET /my-work/da-xong?cu=1`, :780, chỉ việc ĐÃ XONG) · Đã xoá (`/thung-rac`, :3641).
- Bài quá 30 ngày chưa chấm nay không có danh sách nào; chỉ còn ô ở lưới và hồ sơ.
- [ĐỀ XUẤT] thêm phần "Chưa chấm" trong tab Công việc của Lưu trữ; link "Quá 30 ngày · n bài ›" ở màn 3 trỏ tới. API mới đọc `huy_vang=3`, cùng phạm vi quyền với `/cham/lich-test/qua-han` (`canCham.ts:500, 547`). `rowsFor('bai', …)` có thể dùng lại để vẽ dòng (chưa thử).
- API mới cần trần ở `tests/tocDoDuong.ts` (K18).

## 3. Ô "GV chưa chấm"
**Không có một hàm hiện điểm chung.** Chữ lý do chung ở `shared/domain/vang.ts:113–124` ("quá hạn chấm"), còn chip "Đã huỷ" vẽ ở nhiều nơi:
| Nơi | Chỗ vẽ |
|---|---|
| Lưới, hộp FT | `web/src/modules/fasttrack/HopNhapDiem.tsx:119, 132, 243`; `HopNhapDiemHop.tsx:294` |
| Lưới lớp thường, một kỹ năng | `web/src/modules/cham/LuoiThuong.tsx:623`; `MotKyNang.tsx:368` |
| Panel, bảng lượt | `web/src/ui/BangLuotPanel.tsx:232`; `web/src/ui/Nhan.tsx:110` |
| SOS, chi tiết lượt | `web/src/modules/students/MoRongSos.tsx:89`; `fasttrack/MockDetailPage.tsx:890` |
| Chữ Kế hoạch Test, dòng điểm | `shared/domain/oMt.ts:45, 58, 164–194`; `shared/domain/diemDong.ts:116` |
| Dữ liệu ô | `keHoach/keHoachTest.ts:371`; `normal/regular.ts:1544`; `classes/classes.ts:586`; `classes/hocVienSos.ts:319`; `students/profile.ts:725`; `yThuc/phoiHop.ts:525`; `phanTich/tongHop.ts:524` |
- Lưới FT chưa biết lý do: `lyDoHuyO` không đọc cờ quá hạn, `skillCells` không trả cờ `huyQuaHan` → chỉ ghi "Đã huỷ". Phải thêm trường này.
- Trạng thái thao tác `trangThaiTT` (`shared/domain/thaoTacMt.ts:34`) coi là `da-huy`: hiện "Kỹ năng đã huỷ" và nút xếp lại. Cần nhánh riêng, thao tác chính là Nhập điểm.
**Ai sửa được:** `canEdit` = GV đúng kỹ năng, GV Speaking, người được giao, Head, Admin (`score.override`). Lộ trình FT đã kết thúc: chỉ Head / Quản trị. "Khôi phục" ô chưa có điểm bị chặn (`absence.ts:1008`), nhập điểm là mở lại.
**Chấm bù có mở SOS / Case không: CÓ, như bài thường** (`luuDiem` → `refreshOutcome` `attempts.ts` ~2333). Ô về "đã làm bài", `huy_vang=0`. Ba ngoại lệ đã có: lớp đã kết thúc, lộ trình FT đã kết thúc (N363), HV đã Kết thúc học.
**Chốt lượt khi còn ô chưa chấm: KHÔNG.** Không có nút chốt; máy chốt khi đủ điểm hoặc phần thiếu là huỷ / không dự thi. `huy_vang=3` bị loại riêng (`shared/domain/fasttrack.ts:186`), lượt giữ SOS "tạm" mãi, chỉ có Case tạm (`cases/sos.ts:440`). GVCN chọn kỹ năng cần Case (luật mới) mà đợi chốt thì không bao giờ có việc.

## 4. Admin xoá từng kỹ năng của lượt MT
**Xoá cả lượt:** `POST /attempts/:id/xoa` (`routes/index.ts:1204`) → `xoaLuot` `attempts.ts:1783`. Quyền sửa lịch Test (Admin có). Có điểm thì hỏi, xoá điểm, bỏ từng kỹ năng, tính lại một lần. Hoàn tác `/dua-lai-ca-luot`; điểm về bằng "Khôi phục điểm".
**Xoá một kỹ năng ĐÃ CÓ:** `POST /attempts/:id/skills/:skill/skip` (:1197) → `setSkillSkip` `attempts.ts:1697` → `setSkillScope` `skillSchedule.ts` ~1407. Có điểm → 409, gửi lại kèm `xoaDiem`. Quyền `attempt.skip_skill`: Head, Quản trị; Admin không có. Lớp thường bị chặn (luôn đủ môn); MT0 thì được.
**Kéo theo, đã chạy cùng giao dịch:** xoá điểm (cả W1, W2) → rút tín hiệu / Case chỉ dựa trên điểm đó; Case đã có việc thật thì giữ và báo xem lại; rút đề nghị dời; tính lại tuần hoàn tất, kết quả; MT0 cập nhật đầu vào; nhật ký.
- Bẫy: xoá kỹ năng TRỐNG cuối cùng làm lượt đủ điểm → máy chốt, có thể mở SOS thật ngay. Hộp hỏi lại nên nói điều này.
- Hoàn tác = gọi lại `skipped:false`: kỹ năng về, điểm không tự về. Điều này thấy ở xoá cả lượt; đường một kỹ năng dùng chung hàm xoá điểm, chưa thử riêng.
**PR #3515 (đang mở, chưa vào main):** không có mã cho việc này, chỉ ghi XM-2. Chủ SP đã đồng ý ở L4 câu 3.
**Quyền phải đổi cùng lúc, nên một hàm chung** (`skip_skill` hoặc Admin của chi nhánh): `skillSchedule.ts:1415–1417`, `attempts.ts:1448, 1703, 1846`, `platform/moSuaLichTest.ts:92`; chữ "Chỉ Head" `shared/domain/thaoTacMt.ts:124`. Hàm chung thì không cần migrate. Cấp thẳng quyền cho vai thì phải migrate `role_permissions`.
**Phép kiểm cũ sẽ đỏ:** `tests/prOv10a.tests.ts:69–71` (OV10a-3), `tests/prQuyenL1L6.tests.ts:53`. OV10a-4 thuần, giữ được.

## 5. Chốt cuối khoá theo tích (`web/src/modules/classes/CuoiKhoaLop.tsx`)
- Nay: `guiDuoc` :263 = mọi HV sẵn sàng; `chot()` :346 gửi hết, không xét ô tích. Chú thích "Nâng cấp (c)" :1126.
- API `POST /classes/:id/transition` → `chotCaLop` `classes/hoanTacChuyenNgay.ts:169`: nhận `dongs` (mỗi HV: hướng, lớp, tuần, mục tiêu, lý do…), chỉ xử lý HV được gửi. Kỳ vọng đi `PUT /classes/:id/ky-vong` từng HV. **Chỉ sửa web.**
- HV không tích: không có quyết định, vẫn "Chưa chốt", chữ đang sửa và nháp còn nguyên. Chốt lần hai, ba được; mỗi lần một lượt Hoàn tác (hai lần cách dưới 30 giây tính chung, :188).
- Việc "Chốt lộ trình" chỉ đóng khi MỌI HV đang học có quyết định (`classes/lenhChuyen.ts:1171–1205`); còn HV không tích thì việc ở lại, đếm đúng số HV còn thiếu.
- Sửa: tập `seChot` = `guiDuoc` có trong `chon`; dùng cho nút :877, chữ :776–835, `soBac` :839, `chot()`. `xongHet` :885 giữ `guiDuoc`. "Thử lại n HV" giữ `chiEm`.
- Bẫy: `chon` ban đầu rỗng nên nút mờ. Sửa hướng một HV mà quên tích thì không được chốt. Ô tích cũng là ô "áp chung": đổi Lớp / Tuần trên thanh áp cho mọi HV đang tích.

## 6. Chia việc [ĐỀ XUẤT]
| Việc | Làm gì | Tệp chính | Phép kiểm |
|---|---|---|---|
| A1 Mốc 30 ngày | hàm mốc tuần thi, hàm đêm cả lớp đã kết thúc, lọc lúc đọc, S chi nhánh khác | `shared/domain/congViec.ts`, `absence.ts`, `mywork.ts:1297`, `attempts.ts:3269` | ngày 30 còn, 31 rời: L R W, S, MT0, lớp thường, lớp kết thúc; dời tuần đếm lại; Phân tích không đổi số |
| A2 Kết quả và quyền | trừ `huy_vang=3` ở Cuối khoá, Kỳ vọng; GV cũ; bỏ N71 ở đường chấm | `cuoiKhoa.ts:89`, `kyVong.ts:87`, `permissions.ts:122, 261, 479, 515, 526` | thiếu môn không thành đủ; GV cũ, GV Speaking chấm bù được; vai khác 403 |
| A3 Chữ "GV chưa chấm" | trả cờ ở `skillCells`; một ô vẽ chung; nhánh thao tác | các tệp bảng câu 3 | mỗi nơi đúng chữ; W1 có, W2 thiếu; bấm mở hộp chấm |
| B Danh sách quá 30 ngày | API + phần trong Lưu trữ + link | `canCham.ts`, `routes/index.ts`, `LuuTruPage.tsx`, `LichTestTab.tsx` | số link = số dòng; phạm vi theo vai; trần tốc độ |
| C Admin xoá kỹ năng | hàm quyền chung, ⋯ đầu hộp, hỏi lại | câu 4 | Admin 200 đúng chi nhánh, 403 chi nhánh khác; GV, CX 403; có điểm 409; Case rút theo |
| D Chốt theo tích | chỉ web | `CuoiKhoaLop.tsx`, `shared/huongDan/ql.ts:231, 505`, i18n | CK-15 (c) sửa; tích 2 / 5 chỉ gửi 2; việc còn 3 HV |
Thứ tự: A1 + A2 cùng một PR (tách ra thì có lúc kết quả sai) → A3 → B. C và D độc lập.
**Phép kiểm cũ phải sửa:** `tests/prQuaHan30.tests.ts` QH-0 đến QH-9 (QH-6 "lớp kết thúc không huỷ" đảo ngược), `prChamTrung.tests.ts:140–154`, `prMt0.tests.ts:445`. A1, A2 thử trên bản chép `mig.sqlite` (K22).
**Đụng tệp với mảng khác**
- Hạn mới: `mywork.ts`, `shared/domain/congViec.ts`. `quaHan30` còn dùng cho mọi loại việc khác: thêm hàm mới cho bài chấm, đừng sửa hàm này.
- Vi phạm: không trùng tệp lõi; chỉ chung `mywork.ts`, `routes/index.ts`, `shared/huongDan/*`, i18n. Phiếu phối hợp `yThuc/phoiHop.ts:525` đọc mã huỷ (A3).
- PR #3515 đang mở cũng sửa `shared/huongDan/*`, i18n: gộp nó trước.

## 7. Luật còn mơ hồ
1. 30 ngày đếm từ thứ Hai hay Chủ nhật tuần thi. Khuyên Chủ nhật.
2. Head dời riêng hạn chấm ra xa hơn 30 ngày: vẫn rời hay chờ hết hạn đó. Khuyên chờ, vì Head đã quyết.
3. Lượt còn ô "GV chưa chấm": giữ SOS tạm mãi (như nay) hay sau 30 ngày chốt trên kỹ năng đã có. Ảnh hưởng thẳng tới việc GVCN chọn kỹ năng cần Case.
4. Chấm bù bài quá cũ có mở SOS / Case mới không (nay có), nhất là khi HV đã thi MT sau.
5. "Lưu trữ" là trang Lưu trữ chung hay phần riêng trong Test.
6. Admin có được KHÔI PHỤC kỹ năng đã xoá không. Khuyên có, để có Hoàn tác (K5).
