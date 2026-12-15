# Kế hoạch sửa sau đợt rà toàn web 16/12

> Mọi session code: `karpathy-guidelines` + `ponytail` (PR có giao diện: `/ponytail lite` đầu phiên; Intent trước khi sửa luồng / bố cục, impeccable `clarify` / `harden` / `adapt` / `polish` trong phạm vi, `critique` + `audit` trước PR). Làm từng Task, mỗi Task một commit. Bước dạng `- [ ]`.
> Đây là KẾ HOẠCH ĐỀ XUẤT của PTA — chủ SP duyệt thứ tự / phạm vi trước khi giao. Mã lỗi tra ở `01-loi.md` (cột gốc lỗi có tệp:dòng).

**Mục tiêu:** sửa 1 P0 + 13 P1 trước (quyền, số lệch, luồng kẹt), rồi gom P2 / P3 theo màn. Sửa trên nền có sẵn, không làm lại màn.

**Căn cứ:** CLAUDE.md (luật giao diện, workflow + UX, tốc độ) · `plan.md` 1.6 · `DESIGN.md` "Luật V5" · `docs/pta/cau-hoi-logic.md`.

## Ràng buộc chung
- Thử trên bản chép (`mig.sqlite` hoặc bản chép mới), không bản chính. PR luồng trạng thái thử trên bản chép thật (cột viết hoa).
- Lỗi nào là "từ code" / `chua-xac-minh` trong `01-loi.md`: Task đầu là test tái hiện; không đỏ → ghi "không tái hiện" trong mô tả PR, bỏ phần sửa đó.
- Mỗi PR: test vào `server/src/tests/*.tests.ts` (đăng ký `run.ts`); `npm run check` EXIT 0, đọc đến hết các bước `kiem-*`.
- Đường API đổi: trần câu + dòng ở `server/src/tests/tocDoDuong.ts`; mô tả PR có số câu / request trước → sau.
- Không thêm nút / trạng thái / bước mới ngoài chỗ ghi rõ. Chữ mới có bản tiếng Anh (`shared/i18n/en/*`).
- Không cần mockup: mọi PR dưới đây là sửa logic / chữ / thêm nút theo mẫu sẵn có (plan.md 1.3b), TRỪ chỗ ghi "Cần mockup".
- PR giao diện: ảnh trước / sau 1440 + 375 (tối) để scratchpad, KHÔNG commit `.png`; PR có đổi hình ảnh rõ → chủ SP duyệt ảnh trước merge.
- PR đụng Công việc / tuyến / sinh việc / chuông / quyền / migrate: mô tả PR có bảng `mã câu | trả lời | phép kiểm` theo nhóm ghi ở PR; mọi PR thêm F1, H1.
- Bấm thử theo vai bằng Playwright tự viết (N126), ghi vai đã thử.

## Chủ SP chốt 17/12 (plan.md N237) — THẮNG mọi chữ "nếu chủ SP duyệt / chờ chủ SP" bên dưới
Chủ SP duyệt kế hoạch: "Còn lại ok, sửa đi và nâng cấp đi".
- **Làm:** K1-02 → PR-15 (đổi tên "Người quá hạn" + nhãn vai) · K10-10 → PR-06 · K5-05 → PR-12 (đặt lại) · K6-04 + B5-04 → PR-25 · K3-08 → PR-20b (GĐCN KHÔNG tự vào theo dõi) · K3-11 → PR-03 (có "Dừng việc") · B1-19 → PR-16 (huỷ lần) · K4-04 → PR-18 (giữ bề rộng 08/12, rê hiện đủ chữ).
- **B1-03: CX KHÔNG duyệt "sửa khai bậc"** → PR-05: `duyetDuocThe` (yeuCau.ts:315) bỏ CX với `sua_khai_bac`; API duyệt / từ chối trả 403; test `cxKhongDuyetSuaKhaiBac`.
- **Không làm:** K8-06 (tự nối tên tutor gõ tay) — bỏ khỏi PR-23 · nâng cấp A6 · nâng cấp A2 (Netlify đã nén br cả JS lẫn API, PTA đo 17/12).
- **K7-03: KHÔNG làm** — chủ SP 17/12 giữ "Toàn bộ" đến Chủ nhật tuần này, không thêm chữ ghi chú (plan.md N237 ⑧). PR-17 bỏ K7-03.

### Nâng cấp đã duyệt (`03-nang-cap.md` mục A) → PR
| Nâng cấp | PR |
|---|---|
| A4 miễn ẩn Bước tiếp / thi thật | PR-06 (chính là K10-10) |
| A7 đổi khai giảng FT mới: lịch MT HV chưa điểm dời theo + toast Hoàn tác | PR-12 (thêm Task) |
| A10 Hoàn tác sau Chốt Cuối khoá tuần thường | PR-07 (thêm Task) |
| A5 "Xem hết" Lớp cần chú ý mở đủ N lớp | PR-15 |
| A15 nhắc vi phạm trùng dưới ô · A18 Khôi phục Thùng rác chạy phép kiểm gốc | PR-16 |
| A9 "Áp lớp này cho n HV" + Hoàn tác (Chuyển lớp) | PR-18 |
| ~~A13 số S chung quá hạn ở tab Chấm bài~~ — **BỎ** (chủ SP 17/12: "Không cần ghi cái S chung quá hạn đâu vừa rồi vừa xấu") | — |
| A11 Head / GĐCN "Chọn người" mọi vai | PR-20a |
| A12 bảng dùng lại bản đã tải `useApi.ts` · A16 đếm request trùng không StrictMode (kèm bấm thử bản build ở máy) | PR-21 |
| A14 câu chặn khi vừa mất phân công | PR-24 |
| A1 lọc liên hệ PH ở máy chủ · A8 phép kiểm ma trận quyền tự động | **PR-27** (mới, sau PR-01; Opus 5.5 high; `/security-review`) |
| A3 hạn bước sau tự dời khi bước trước trễ · A17 bước Bàn giao môn cho tuyến chuyển lớp từng em · N240 BPXL các lớp đích cùng người → MỘT việc nhận tin (sinh việc + Hoàn thành gộp; PR-20b đã gộp phần hiển thị tuyến) | **PR-28** (mới, đợt 2; Opus 5.5 high; câu hỏi logic B, C, H1) |
| A19 một số "việc của tôi" · A20 phát hiện + gộp hồ sơ HV trùng | Cần mockup → PTA giao session mockup trước, code sau khi chủ SP duyệt |
| Thấp: Head xoá tutor 0 buổi · góc nhìn mọi tài khoản ≥ 2 vai | Chưa làm (chờ chủ SP) |

## Thứ tự chạy

| Đợt | PR | Chạy song song? |
|---|---|---|
| 1 (P0 / P1 logic) | PR-01 · PR-03 · PR-06 · PR-08 · PR-09 · PR-12 · PR-13 | Song song (tệp khác nhau). Tối đa 3 check cùng lúc trên máy. |
| 1b | PR-04 → PR-05 (cùng `HoTroHocVienTab.tsx`, `chiNhanhMacDinh.ts`) · PR-07 | PR-04 sau PR-03 merge (cùng luồng việc tay); PR-07 song song |
| 2 (logic P2) | PR-02 (sau PR-01, cùng `intake.ts`) · PR-10 (sau PR-03, PR-05) · PR-11 (sau PR-09, cùng `suaCaLop.ts`) · PR-14 | PR-14 song song mọi PR |
| 3 (theo màn) | PR-15 (sau PR-05) · PR-16 · PR-17 · PR-18 (sau PR-02) · PR-19 (sau PR-12) · PR-20a → PR-20b (sau PR-03, PR-04) | Khác màn thì song song |
| 4 (chung) | PR-21 tốc độ (sau đợt 3, đo trên bản build) · PR-22 375 · PR-23 Quản trị · PR-24 chữ / câu chặn · PR-25 SOS / Meeting (sau chủ SP quyết) | PR-22, PR-24 sửa nhiều tệp nhỏ → chạy SAU cùng, nối tiếp nhau |
| PTA | PR-26 bảng luật plan.md 1.6 | PTA tự làm bằng Edit (giữ LF), bất kỳ lúc nào |

---

## PR-01 · Quyền máy chủ: soát trùng không lộ HV ngoài phạm vi (P0) + chặn ghi sai phạm vi
Session mới · Opus 5.5 · high (B: Sonnet 5.5 high). Câu hỏi logic: F (F1–F3), H1. Cần mockup: không.
Lỗi: K4-01 (P0), K4-10 (P1), K11-02, K11-04, K11-06.
Tốc độ + compute: soát trùng thêm điều kiện phạm vi vào câu sẵn có, không thêm câu; `/intake/preview` giữ số câu.

### Task 1: Soát trùng tên / email theo phạm vi (K4-01)
**Tệp:** `server/src/classes/intake.ts` (~275-285, câu báo ~418-424, ~610), `server/src/students/emailHocVien.ts`, nơi gọi khác: `server/src/classes/suaCaLop.ts:261`, `server/src/students/students.ts:1148`
- [ ] Test `soatTrungKhongLoNgoaiPhamVi`: TVV chi nhánh UB dán tên + email của HV MB → kết quả không có tên / email / mã lớp HV MB; email trùng vẫn bị chặn với câu chung "Email đã có trong hệ thống".
- [ ] Test `soatTrungTrongPhamViGiuNguyen`: HV cùng chi nhánh → vẫn "Có thể trùng <tên> (<email>)".
- [ ] Sửa ở hàm chung (một chỗ cho cả 4 nơi gọi). Xanh.

### Task 2: Không cho thêm HV vào lớp đã kết thúc (K4-10)
**Tệp:** `server/src/classes/intake.ts` (`previewIntake` ~227-241, `commitIntake` ~556)
- [ ] Test `themHvLopKetThuc409`: lớp `finished` → preview + commit trả 409 "Lớp đã kết thúc — Mở lại lớp trước"; web giữ hộp "Mở lại lớp?" sẵn có.

### Task 3: Kiểm phạm vi ở các đường còn hở (K11-02, K11-04, K11-06)
**Tệp:** `server/src/students/trangThaiHv.ts:~145`, `server/src/yThuc/tuyen.ts:~1264`, đường "Vào nhanh" (grep `vao-nhanh`)
- [ ] Test `doiTrangThaiNgoaiPhamVi403`: Head chi nhánh khác đổi trạng thái HV → 403, không lộ việc / quyết định lộ trình.
- [ ] Test `theoDoiTuyenKhongXem403`: theo dõi lại tuyến người gọi không xem được → 403.
- [ ] Test `vaoNhanhChiKhiCoCo`: không có biến môi trường demo → "Vào nhanh" 404 và không trả mật khẩu mặc định (cờ riêng, không dựa "không phải bản chính").

**Xong PR-01:** check EXIT 0; bảng câu hỏi F1–F3, H1; `/security-review` (rà sâu, PTA chạy).

---

## PR-02 · Vòng đời lớp: Hoàn tác + trạng thái lớp đã kết thúc (sau PR-01)
Session mới · Sonnet 5.5 · medium (B: Opus 5.5 medium). Câu hỏi logic: E1, E5, G4. Cần mockup: không.
Lỗi: K4-14, K4-15, B2-10, K10-07.
Tốc độ + compute: không đường mới.
- [ ] Kết thúc lớp → toast có Hoàn tác (mẫu toast sẵn có) (`web/src/modules/classes/XoaKetThucLopPanel.tsx:94-101`). Test web / Playwright: bấm Hoàn tác → lớp về `active`.
- [ ] Lớp đã kết thúc: dòng "khai giảng" dùng mã tuần, ẩn Nhập điểm (K4-15).
- [ ] Lớp mở tại chỗ rồi huỷ hết quyết định → xoá được (`server/src/classes/xoaKetThucLop.ts:59`); test `xoaLopSauHuyHetQuyetDinh`.
- [ ] Tự đóng lớp N229 so cùng kiểu ngày (K10-07, `permissions.ts` / hàm tự đóng); test `tuDongLopDungNgay` với hạn = hôm nay.

---

## PR-03 · Việc tay: đề nghị hạn trọn vòng (P1)
Session mới · Opus 5.5 · high (B: Sonnet 5.5 high). `/ponytail lite` (có chút giao diện). Câu hỏi logic: D1, D3, E1, E5, F2, F3, H1. Cần mockup: không (thêm nút Duyệt / Từ chối theo mẫu thẻ Chờ duyệt).
Lỗi: K3-01, K3-02, K3-04, K3-05, K3-06, K3-09, K3-10, K3-20, K3-21, K3-22 (+ K3-11 nếu chủ SP quyết, xem 00-tom-tat).
Tốc độ + compute: dùng lại `/mgmt-tasks` đã tải; duyệt xong chỉ cập nhật việc đó, không tải lại danh sách.

### Task 1: Người giao duyệt / từ chối đề nghị hạn (K3-01, K3-04)
**Tệp:** `web/src/modules/worklist/MgmtTasksPage.tsx:83` (nối `canDuyetHan`), `web/src/modules/congViec/KhoiGiaoViec.tsx:~221-233, 348-352`
- [ ] Test `nguoiGiaoDuyetHan`: TVV giao việc → người nhận đề nghị hạn → người giao thấy Duyệt / Từ chối (API `/yeu-cau/:id/duyet|tu-choi`), Head không phải người giao không thấy.
- [ ] Chữ "chờ Head duyệt" → "chờ <tên người giao> duyệt".

### Task 2: Sửa hạn tay thì đóng đề nghị đang mở (K3-02)
**Tệp:** `server/src/worklist/mgmttasks.ts:1627-1641`, `server/src/duyet/loaiYeuCau.ts:1077`
- [ ] Test `suaHanDongDeNghi`: có đề nghị `doi_han` mở → PATCH hạn → yêu cầu đóng, chuông / Chờ duyệt không còn.

### Task 3: Panel người làm cập nhật ngay + dòng Duyệt hạn rõ (K3-05, K3-06)
**Tệp:** `web/src/modules/worklist/MgmtTasksPage.tsx:249`, `server/src/worklist/giaoViec.ts:2217-2226`, `web/src/modules/congViec/DanhSachViec.tsx:410-413`
- [ ] Gửi đề nghị xong panel hiện "chờ … duyệt · Rút" ngay (cập nhật tại chỗ).
- [ ] Dòng Duyệt hạn có tên việc + người đề nghị; không tính vào "đang làm" (test đếm).

### Task 4: Giao việc: "Tôi", Đã xoá, Hoàn tác, URL (K3-09, K3-10, K3-20, K3-21, K3-22)
**Tệp:** `web/src/ui/PeoplePicker.tsx:240`, `web/src/modules/students/LuuTruPage.tsx:412`, `PanelViecNhap.tsx`, máy chủ 403 việc đã xoá
- [ ] Ô Phụ trách có "Tôi" khi máy chủ cho tự giao (mọi vai).
- [ ] Người giao thấy việc tay mình đã xoá ở Đã xoá và khôi phục được (quyền theo người giao, không chỉ QT / Head).
- [ ] Toast "Đã giao việc" có Hoàn tác; giao xong URL có `viec=mgmt:<id>`.
- [ ] Việc đã xoá trả 404 "Việc đã xoá — xem ở Đã xoá", không 403 sai lý do.

**Xong PR-03:** check EXIT 0; bấm thử Head, TVV, Admin; bảng câu hỏi.

---

## PR-04 · Link `?viec=` không bao giờ báo nhầm "đã xong" (P1, sau PR-03)
Session mới · Sonnet 5.5 · high (B: Opus 5.5 medium). Câu hỏi logic: D1, F3, H2. Cần mockup: không.
Lỗi: K3-03 + B5-03.
Tốc độ + compute: chỉ khi khoá không có trong danh sách mới gọi `GET /mgmt-tasks/:id` (hoặc đường chi tiết việc) — 1 request, không tải lại danh sách.
**Tệp:** `web/src/modules/congViec/HoTroHocVienTab.tsx:403-407, 468-475, 795`, `shared/domain/chiNhanhMacDinh.ts:21`
- [ ] Test Playwright `linkViecNgoaiDanhSach`: người giao (không phụ trách) mở `/cong-viec?viec=mgmt:<id>` → panel mở; GĐCN mở việc chi nhánh khác bộ lọc mặc định → panel mở, bộ lọc chuyển đúng chi nhánh.
- [ ] Việc thật sự đã xong / xoá → câu "đã xong" kèm link xem; không có quyền → nói lý do.

---

## PR-05 · Chờ duyệt: một nguồn đếm (P1, sau PR-04)
Session mới · Opus 5.5 · high (B: Sonnet 5.5 high). `/ponytail lite`. Câu hỏi logic: H1–H3, D1, E2, F2. Cần mockup: không.
Lỗi: B1-01, B1-02 + K1-07, B1-04, B1-05, B1-06, B1-07, B1-08, B1-09, B1-11, B1-14, B1-16, B1-17.
Tốc độ + compute: chuông, Tổng quan, tab dùng một hàm đếm máy chủ (`dem` trong `server/src/duyet/yeuCau.ts`) — bỏ lượt đếm trùng; đo số request trang đầu Head trước / sau.

### Task 1: Một hàm đếm "Chờ bạn duyệt" (B1-01, B1-02, K1-07)
**Tệp:** `server/src/duyet/yeuCau.ts` (`hopChoDuyet` ~339-367, `dem`), `web/src/modules/platform/NhacViec.tsx:28`, `web/src/modules/congViec/HoTroHocVienTab.tsx:129, 342`, `web/src/modules/duyet/HopChoDuyet.tsx:104, 146-153`, `web/src/modules/worklist/TongQuanVai.tsx:347-365`, `web/src/ui/chiNhanhMacDinh.ts:34-42`
- [ ] Test `demChoDuyetMotNguon`: Head 2 chi nhánh có 3 thẻ MB + 2 thẻ BC → chuông = Tổng quan = tab = 5; mặc định trang Chờ duyệt lọc "các chi nhánh tôi làm Head".
- [ ] Test `qtThuanChoDuyet`: QT thuần → số tab = số thẻ liệt kê (không "–" khi có thẻ).

### Task 2: Đã xử lý + Yêu cầu của tôi + lý do (B1-05, B1-06, B1-09, B1-08, B1-11)
**Tệp:** `web/src/modules/duyet/DsDuyet.tsx:101`, `shared/domain/yeuCauDuyet.ts:200-208`, `web/src/modules/congViec/HoTroHocVienTab.tsx:1104`, `server/src/duyet/yeuCau.ts:491-496, 574-575`, `web/src/modules/duyet/TheYeuCau.tsx:260`
- [ ] Đã xử lý hiện "Đã duyệt / Từ chối · ai · ngày" thay "Cần làm / Xong".
- [ ] "Yêu cầu của tôi" có số trên tiêu đề, mở sẵn khi có thẻ Bị từ chối.
- [ ] Lý do từ chối tối thiểu theo luật sẵn có (cùng ngưỡng ô lý do khác); test máy chủ.
- [ ] Chữ thông báo trỏ đúng tab "Đã xử lý · 30 ngày"; "Xem thêm" không giấu trọn nhóm; chip cùng tên nhóm.

### Task 3: Chuông + tuyến đúng người (B1-07, B1-14, B1-16, B1-17, B1-04)
- [ ] Huỷ quyết định rồi duyệt lại → GVCN nhận chuông (khoá dedup đổi theo lần quyết); test `duyetLaiCoChuong`.
- [ ] Chuông ghi đúng vai người duyệt (QT duyệt → "QT đã duyệt"); tuyến ghi "Head chi nhánh (bạn)" thay tên một Head cố định.
- [ ] Người chậm chân: "Đã được <tên> duyệt lúc …".
- [ ] Đếm "Còn n ô cần sửa" = số ô hiện lỗi.

---

## PR-06 · Sau thi thật: một nguồn hạn + Bước tiếp (P1)
Session mới · Opus 5.5 · high (B: Sonnet 5.5 high). Câu hỏi logic: A3, D1, E5, G1–G3, H1. Cần mockup: không.
Lỗi: B2-01, B2-03, B2-05, B2-06, B2-07, B2-08, B2-09 (+ K10-10 nếu chủ SP duyệt miễn N81).
Tốc độ + compute: hạn đọc chung trường có sẵn, không câu thêm.
**Tệp:** `server/src/loTrinh/buocTiep.ts:173, 808, 843`, `server/src/loTrinh/thiThat.ts:386`, `web/src/modules/students/PanelBuocTiep.tsx:142, 222`, `web/src/modules/congViec/PanelSauThi.tsx:231`, `web/src/modules/students/PanelLoTrinhMoi.tsx:135`, `server/src/worklist/mywork.ts:~960` (K10-10)
- [ ] Test `hanSauThiMotNguon`: Sửa hạn ở Công việc → hồ sơ HV, HV của tôi, Công việc cùng hạn.
- [ ] Test `loTrinhMoiGiuTarget`: mở Lộ trình mới ngay sau nhập điểm → giữ Target, không gọi `cycles/undefined`.
- [ ] Học tiếp ở hồ sơ có ô Kỹ năng học như panel Công việc (dùng lại component).
- [ ] Đầu panel không ghi "Đã xong" khi chưa chọn bước; câu 403 nêu đúng vai được chọn bước tiếp.
- [ ] Hồ sơ chặn ngày thi trước ngày bắt đầu lộ trình như panel KQ (một hàm kiểm).
- [ ] Sửa lỗi React `validateDOMNesting` (HopGiaHan trong `<p>`).
- [ ] (Nếu duyệt) Bước tiếp / KQ thi thật không ẩn sau 30 ngày quá hạn; test `buocTiepKhongAn30Ngay`.

---

## PR-07 · Cuối khoá: Huỷ quyết định không kẹt (P1)
Session mới · Sonnet 5.5 · medium (B: Opus 5.5 low). Câu hỏi logic: E2, F2. Cần mockup: không.
Lỗi: B2-02, B2-11, B2-13.
Tốc độ + compute: không đổi.
**Tệp:** `web/src/modules/classes/CuoiKhoaLop.tsx:392` (bỏ chặn lý do rỗng; `server/src/classes/lenhChuyen.ts:414` đã nhận null)
- [ ] Playwright: Huỷ quyết định với lý do trống → quyết định huỷ, có Hoàn tác.
- [ ] Chốt đủ cả lớp → ẩn chân "Khi chốt: 0 HV sẵn sàng".
- [ ] Ô ngày + ô lý do có `aria-label`.

---

## PR-08 · Đổi GV: Case theo N140, sửa nhầm trong ngày (P1)
Session mới · Opus 5.5 · high (B: Sonnet 5.5 high). Câu hỏi logic: A2, A4, F4, G1, G3, G4, H1. Cần mockup: không.
Lỗi: B3-01, B3-02, B3-04, B3-05, B3-06, B3-11, B3-12.
Tốc độ + compute: xem trước dùng lại `chonViecChuyen` đã chạy, không câu riêng mỗi Case.

### Task 1: Đổi lại về GV cũ trong ngày (B3-01, B3-06)
**Tệp:** `server/src/classes/phanCongGv.ts:~280-294` (`apDoiLop`), `server/src/cases/owner.ts:395-415`, `server/src/cases/hanChuyenLop.ts:279, 325`, `server/src/cases/nhanCase.ts:37`
- [ ] Test `doiGvRoiDoiLai`: A → B → A cùng ngày → không còn việc Nhận Case / dòng chờ chuyển Case trỏ tới B; không tạo Bàn giao cho B; BPXL không bị báo lần hai.

### Task 2: Hộp Lưu phân công nói đúng N140 (B3-02, B3-04, B3-05)
**Tệp:** `web/src/modules/classes/HopLuuPhanCong.tsx:169, 217-221, 248`, `shared/domain/phanCongGv.ts:83-90`, `server/src/classes/phanCongGv.ts:618`, `server/src/classes/banGiaoGv.ts:28`, `server/src/classes/banGiao.ts:246`
- [ ] `/phan-cong/xem-truoc` trả danh sách Case giữ / thả; hộp dựng câu từ đó; gỡ `hanGhiCuoiDoiGv` nếu không còn ai gọi.
- [ ] Hạn bàn giao trong hộp = hạn việc thật (một hàm).
- [ ] Phiếu bàn giao không gợi ý người nhận là chính GV cũ.

### Task 3: Làm mới sau Hoàn tác / mở lại lệnh (B3-11, B3-12)
- [ ] Hoàn tác Đổi mốc / Huỷ lịch đổi → Công việc + hồ sơ lớp cập nhật (gọi lại phần vừa đổi).
- [ ] Mở lại lệnh chuyển lớp: BPXL là người đang giữ việc; Bàn giao giữ phần đã làm.

---

## PR-09 · Thao tác lô: một mẫu chung, Hoàn tác đúng đối tượng (P1)
Session mới · Opus 5.5 · high (B: Sonnet 5.5 high). `/ponytail lite`. Câu hỏi logic: C3, C4, E1, E5, G3, H1. Cần mockup: không (dùng mẫu XemTruocHangLoatPanel sẵn có).
Lỗi: B4-02, B4-03, B4-04, B4-06, B4-07, B4-08, B4-12, B4-10 + B1-18, B4-13, B4-01, B4-09 + B2-04.
Tốc độ + compute: lô Tạm dừng gom chuông một tin mỗi người nhận; Sửa cả lớp không tải lại `GET /students/:id` từng em (dùng kết quả trả về).

### Task 1: Hoàn tác chỉ đảo đúng lần của mình (B4-02, B4-03, B4-04)
**Tệp:** `server/src/students/students.ts:308`, `web/src/modules/students/HopTamDungKetThuc.tsx:61, 98-99, 111-113`
- [ ] Test `hoanTacLoKhongDaoNguoiKhac`: em đã Tạm dừng bởi người khác → máy chủ trả `khongDoi`; Hoàn tác lô không huỷ Tạm dừng đó.
- [ ] Hoàn tác khi một em đã bị đổi: báo đúng em, phần còn lại vẫn hoàn tác.
- [ ] Chuỗi Kết thúc → Hoàn tác → Kết thúc → Hoàn tác vẫn chạy.

### Task 2: Lỗi một phần báo theo em (B4-06, B4-07, B4-08, B4-12, B4-10, B1-18)
**Tệp:** `server/src/classes/suaCaLop.ts:176`, `web/src/modules/classes/SuaCaLopPanel.tsx:150-151`, `web/src/modules/students/ChuyenLopPanel.tsx:408-477`, `web/src/modules/students/XemTruocHangLoatPanel.tsx:91-94`, `server/src/students/hangLoat.ts:191-194`, `ghiDao` (grep)
- [ ] Test `loLoiMotPhan`: 1 em lỗi → các em khác lưu, Hoàn tác phần đã lưu còn; em lỗi ở lại panel với lý do bằng tên / mã HV, không id thô.
- [ ] Câu lỗi 409 / ghiDao không lộ tên bảng (một chỗ dịch lỗi).
- [ ] Em đã bị người khác xoá → không mời "Thử lại".

### Task 3: Chuông lô + Hoàn tác thu hồi chuông (B4-01, B4-09, B2-04)
**Tệp:** `server/src/students/hangLoat.ts:206-209`, `server/src/worklist/tuyenLe.ts:73-77, 146-170`, `server/src/students/students.ts:662`
- [ ] Test `loTamDungMotChuong`: lô 5 em → mỗi người nhận 1 chuông gộp.
- [ ] Test `hoanTacThuChuong`: Hoàn tác Kết thúc / Tạm dừng / Kết thúc học → chuông đã gửi bị thu (đánh dấu bỏ, như mẫu thu chuông sẵn có).

---

## PR-10 · Hoàn tác = về nguyên trạng (sau PR-03, PR-05)
Session mới · Opus 5.5 · medium (B: Sonnet 5.5 high). Câu hỏi logic: E1, E5, H1. Cần mockup: không.
Lỗi: K2-02, B1-10.
Tốc độ + compute: không đường mới.
**Tệp:** `web/src/modules/congViec/KhoiGiaoViec.tsx:271-272`, `server/src/yThuc/sosCha.ts:257-262`, `server/src/worklist/hoanThanh.ts:81-83`, `server/src/worklist/mgmttasks.ts:1490-1498`, `server/src/duyet/loaiYeuCau.ts` (bỏ bước SOS)
- [ ] Test `hoanTacHoanThanhSos`: Hoàn thành rồi Hoàn tác ngay → hạn giữ nguyên, không chuông "bỏ hoàn thành" (Hoàn tác nhanh ≠ Bỏ hoàn thành).
- [ ] Duyệt "Bỏ bước" SOS có Hoàn tác ngắn (mẫu duyệt sẵn có).

---

## PR-11 · Ghi đồng thời: so-và-đổi (sau PR-09)
Session mới · Opus 5.5 · high (B: Sonnet 5.5 high). Câu hỏi logic: E5, F2, I1 (nếu thêm cột). Cần mockup: không.
Lỗi: K10-01, B4-05, B4-11.
Tốc độ + compute: so phiên bản trong cùng câu UPDATE (`WHERE sua_luc = ?`), không thêm vòng đọc.
**Tệp:** `server/src/classes/baoCaoPh.ts:566-586`, `web/src/modules/classes/TabBaoCaoPh.tsx:758`, `server/src/classes/suaCaLop.ts`, `server/src/students/students.ts:1118`, `server/src/yThuc/lo.ts:215-241`, `web/src/modules/yThuc/KhaiBacLoPanel.tsx:108-109`
- [ ] Test `baoCaoPhHaiNguoiLuu`: người sau lưu ô đã đổi → 409 "<tên> vừa sửa, tải lại?", không đè.
- [ ] Test `suaCaLopKhongDe` + Hoàn tác không xoá sửa của người khác.
- [ ] Test `khaiBacLoKhongDe`.
- [ ] Nếu cần cột mới: migrate idempotent, thử trên bản chép, ghi số dòng.

---

## PR-12 · Đổi mốc / lịch Test: dời đúng, đủ bài (P1)
Session mới · Opus 5.5 · high (B: Sonnet 5.5 high). Câu hỏi logic: A1, A4, E1, E5, G1, H1. Cần mockup: không.
Lỗi: K5-05, B5-01, B5-06, B5-07, B5-08, K5-12 + B5-17, K5-13 (+ B5-05 đã biết, cùng tệp — PTA quyết gộp).
Tốc độ + compute: `keHoachTest` chọn đợt trên dữ liệu đã đọc, không câu thêm.
**Tệp:** `server/src/classes/schedule.ts:684-705, 833`, `server/src/normal/regular.ts:1405`, `server/src/keHoach/keHoachTest.ts:188-223`, `shared/domain/keHoachTest.ts:236`, `server/src/keHoach/tinVang.ts`, `web/src/modules/test/keHoach/HopKyNang.tsx:249-258`
- [ ] Test `doiMocDatLaiVang`: đổi mốc Progress lớp thường → ô "-" của lượt chưa có điểm đặt lại (N38: dời = reset); ô "-" không tính quá hạn chấm; chuỗi "dời" chỉ khi tuần mới > tuần cũ.
- [ ] Test `doiMocSinhBaiThieu`: Progress từ tuần đã qua sang tuần tới → có bài Progress.
- [ ] Dời khai giảng về quá khứ: xem trước dưới ô báo "n bài sẽ về tuần đã qua" (chữ, không hộp mới).
- [ ] Lưu Tuần bắt đầu (dời 3 MT) + dời tuần MT trong hộp kỹ năng có toast Hoàn tác.
- [ ] Test `keHoachTestDotDangChay`: hàng lớp FT lấy đợt chứa tuần hiện tại (63/70 lớp hết kẹt "MT1 đang làm bài").
- [ ] Tin vắng cập nhật khi BPXL xếp lại.

---

## PR-13 · GV chưa có lớp vẫn có Công việc "Của tôi" (P1)
Session mới · Sonnet 5.5 · high (B: Opus 5.5 medium). Câu hỏi logic: F3, F4, H1. Cần mockup: không.
Lỗi: K9-01, K1-25.
Tốc độ + compute: `nav` thêm một vế quyền đã có trong bộ nhớ, không câu mới.
**Tệp:** `server/src/platform/nav.ts:39`, `web/src/App.tsx:94`
- [ ] Test `gvChuaCoLopCoCongViec`: GV không lớp được giao việc → `nav.work = true`, `/cong-viec` hiện "Của tôi"; có chuông + tìm kiếm như GV khác.
- [ ] Người không mở được Công việc không xuất hiện trong bộ chọn `nhom=giao_viec`.

---

## PR-14 · Ngày giờ theo giờ VN, một định dạng
Session mới · Sonnet 5.5 · medium (B: Opus 5.5 low). Câu hỏi logic: H1. Cần mockup: không.
Lỗi: K4-11 + K6-08 + K8-01 + K3-07, K2-09 + B1-13 + K1-18.
Tốc độ + compute: không đổi.
**Tệp:** `web/src/lib/format.ts:25-37`, `server/src/platform/khoiPhucRac.ts:126`, nơi tự định dạng ngày trong panel (grep `toLocaleDateString`, `dd/mm/yyyy`)
- [ ] Test `fmtDateGioVn`: `2026-12-14T18:30:00Z` → `15/12/26` và `01:30`.
- [ ] Ngày trong panel dd/mm/yy (mockup 12/12), không lặp hai dòng hạn.

---

## PR-15 · Tổng quan: số khớp nhau (sau PR-05)
Session mới · Opus 5.5 · medium (B: Sonnet 5.5 high). `/ponytail lite`. Câu hỏi logic: H1, H2. Cần mockup: không (đổi chữ; K1-02 đổi tên khối nếu chủ SP duyệt).
Lỗi: K1-01 (P1), K1-02, K1-03, K1-05, K1-06, K1-10, K1-13, K1-17, K1-20, K1-21, K4-22.
Tốc độ + compute: `/tong-quan/v5` trả `sos23Ids` của tổng (gồm `conLai`), không câu thêm; panel SOS gửi tham số lọc thay ~227 id trên URL.
**Tệp:** `server/src/worklist/tongQuanV5.ts:80-90, 116`, `server/src/worklist/bangChiNhanh.ts:154-161`, `web/src/modules/worklist/TongQuanVai.tsx:141-143, 374-377, 512-515`, `shared/domain/congViec.ts:371-373`, `shared/domain/tongQuanVai.ts:21-22`, `web/src/ui/SoLieu.tsx:376, 386`
- [ ] Test `oSosBangTinhHinh`: mọi phạm vi lớp thường + chế độ chi nhánh: ô HV SOS cần chú ý = SOS2 + SOS3 của Tình hình (cả ô CX).
- [ ] Test `gvQuaHanCungSoMoiHead`: hai Head cùng chi nhánh thấy cùng số.
- [ ] (Chờ chủ SP) "GV quá hạn" → "Người quá hạn" + nhãn vai, hoặc chỉ đếm GV.
- [ ] Số thập phân làm tròn (57,5); panel Thi tháng này có ngày thi; khối Giáo viên không lệch cột; ô số mở tại chỗ không có "›".
- [ ] "% đúng hạn" ghi rõ phạm vi.

---

## PR-16 · Ý thức / Case: tuyến, nhãn, Thùng rác
Session mới · Opus 5.5 · medium (B: Sonnet 5.5 high). `/ponytail lite`. Câu hỏi logic: B1–B4, D3, E2, H1. Cần mockup: không.
Lỗi: K6-01, K6-02, K6-05, K6-06, K6-07, K7-01 + K7-13, B1-15, K2-06, K6-09, K6-10, K6-11, K6-12 (+ B1-19 nếu chủ SP quyết).
Tốc độ + compute: không đường mới.
**Tệp:** `server/src/yThuc/tuyen.ts:376`, `server/src/worklist/giaoViec.ts:312`, `web/src/modules/yThuc/XacNhanXuLyPanel.tsx:280`, `server/src/platform/khoiPhucRac.ts:51-53`, `web/src/modules/congViec/MucViecCon.tsx:118-119`, `server/src/cases/cases.ts:3513`, `web/src/ui/BangLuotPanel.tsx:429`, `shared/domain/yThuc.ts:322-326`
- [ ] Tuyến vi phạm đếm cùng số "Chờ xử lý" trong panel.
- [ ] "Lưu xử lý" giữ panel mở (N150).
- [ ] Test `khoiPhucPaTranBa`: khôi phục PA khi Case đã có 3 PA chạy → báo, không vượt trần.
- [ ] Panel chưa có việc không hiện "Xong 2/2".
- [ ] BPXL thấy đúng Case của HV (hoặc câu "không có quyền xem Case"), không "Không có Case." khi có.
- [ ] Một hàm nhãn trạng thái vi phạm cho mọi panel (bỏ "Chờ Head duyệt" sai, bỏ "Đã xem" N158).
- [ ] Một HV hai việc vi phạm mở đúng panel từng việc, đếm đúng.
- [ ] BPXL không thấy điểm chi tiết ở "Mô tả việc chính" khi bước ẩn Overall; toast xoá vi phạm nói "vào Thùng rác".

### Task thêm (chủ SP 17/12): xem lại việc "Xử lý" đã xong phải thấy tuyến thật
Chủ SP: "việc xem lại công việc này vẫn rất là vô lý và khó chịu, tôi cần xem được lại tuyến công việc để theo dõi xem công việc được làm đến đâu như thế nào".
Hiện trạng (PTA đọc code 17/12): mở dòng "Xử lý · {GV} yêu cầu" đã ✓ → `XacNhanXuLyPanel` chỉ vẽ tuyến `vi_pham:em{sid}` (tuyến "đang chờ xử lý"). Hết vi phạm chờ thì tuyến đó rỗng → khối Tuyến lùi về tuyến chung "Tạo việc · Máy → Thực hiện · Bạn". Khối vi phạm thì ghi "Chờ xử lý 0 · Vi phạm GV ghi mới sẽ hiện ở đây". Vi phạm đã xử lý trong lần đó không hiện ở đâu trong panel (không phải `da_ghi_nhan` nên không vào "Lịch sử").
- [ ] Việc Xử lý đã xong → panel vẽ tuyến của LẦN XỬ LÝ việc đó tạo ra (`vi_pham:{measureId}`, dữ liệu có sẵn trong `chuoiTuyen` / `/tuyen/vi_pham/:id`): Ghi vi phạm (ai, ngày) → Xác nhận xử lý (bậc, ai, ngày) → Head duyệt → Đã thực hiện → Trao đổi với PH. Bước còn mở vẫn hiện người + hạn.
- [ ] Khối vi phạm của việc đã xong: thay câu rỗng bằng "Đã xử lý trong lần này": các vi phạm của lần đó (người ghi, ngày, nội dung), bậc + ghi chú + tệp. Dùng lại dòng vi phạm và `KhoiTuyen` sẵn có. Không thêm nút.
- [ ] **Chủ SP làm rõ 17/12:** "mỗi lần xử lý vi phạm là 1 công việc chính có tuyến việc riêng, sau khi xong hết thì là xong, nhưng xem lại thì vẫn là khung như thế chứ không thay đổi giao diện… chứ không phải liên tục liên tục". → Việc đã xong mở lại = ĐÚNG khung lúc đang làm (cùng bố cục, cùng khối), chỉ khác dấu ✓ xong. Khung đó gắn cố định với lần xử lý của nó: KHÔNG kéo vi phạm mới ghi sau vào, KHÔNG đổi sang khung khác. Vi phạm mới ghi sau = việc chính MỚI có tuyến riêng.
- [ ] Test: việc Xử lý đã xong → API panel trả tuyến `vi_pham:{measureId}` (không phải tuyến chung), danh sách vi phạm của lần đó. Bấm thử: GVCN, Head, BPXL mở lại việc đã xong; ảnh 1440 + 375 trước / sau gửi chủ SP.
- [ ] **N238 — đồng bộ MỌI loại việc** (chủ SP 17/12: "tôi có nhắc sửa lâu rồi… đồng bộ thôi"): Task đầu là bảng ma trận `loại việc × đã xong` trên bản chép thật. Loại việc gồm: Xử lý vi phạm, Thực hiện xử lý, Head duyệt, Trao đổi với PH (mọi nguồn), Phối hợp SOS việc chính + việc con, Tình hình học tập, Chuyển lớp (khung + Bàn giao + Bàn giao môn), Case, PA, Kết quả PA, Meeting, Khai bậc, việc tay có việc con. Mỗi ô ghi: panel mở ra tuyến gì · có lùi về "Tạo việc · Máy → Thực hiện" không · nội dung đã làm còn không · câu rỗng vô nghĩa không. Sửa mọi ô hỏng ở gốc chung (khoá tuyến theo lần / lượt của việc, không theo "đang chờ"). Phép kiểm D6 tự động cho từng loại. Ma trận đưa vào mô tả PR.

---

## PR-17 · Phân tích: khung thời gian + phạm vi
Session mới · Opus 5.5 · medium (B: Sonnet 5.5 high). `/ponytail lite`. Câu hỏi logic: H1, H2, F3. Cần mockup: không.
Lỗi: K7-02, K7-03 (chờ chủ SP), K7-04, K7-05, K7-06, K7-10, K7-11, K7-12, K7-14, K7-15, K7-16, K7-17, K7-18, K7-19, K7-20, K7-21, K7-22.
Tốc độ + compute: `/api/ref/classes` một lần mỗi tab; panel cả phạm vi tải theo nhóm (không 1 425 dòng một lần); sheet Danh sách gọn cột. Ghi request / KB trước → sau.
**Tệp:** `server/src/phanTich/vanHanh.ts:39`, `shared/domain/khoangThoiGian.ts:73`, `web/src/modules/phanTich/BangVanHanh.tsx:78`, `web/src/ui/BangLuotPanel.tsx:627-628`, `web/src/modules/phanTich/{YThucPhoiHop,TongHopTestSos,PhanTich}.tsx`
- [ ] Test `quaHanTheoKhung`: khung quá khứ không đếm việc có hạn sau khung.
- [ ] Ô và panel cùng số (không cộng 10 bài S chéo chung vào 1).
- [ ] Hàng tổng ghi đúng phạm vi ("3 chi nhánh của bạn", không "Toàn hệ thống").
- [ ] Bộ lọc vai / tìm người / xếp cột lên URL (Quay lại giữ); `mo-hang` không bám tab khác.
- [ ] Chặn chi nhánh ngoài phạm vi một kiểu, không lộ tên chi nhánh.
- [ ] Ô "Từ tuần" mở đúng tháng đang chọn; khoảng ngược báo một lần, không "Thử lại".

---

## PR-18 · Học viên & Lớp (sau PR-02)
Session mới · Opus 5.5 · medium (B: Sonnet 5.5 high). `/ponytail lite`. Câu hỏi logic: H1, H2, F2, F3. Cần mockup: không.
Lỗi: K4-02, K4-12, K4-13 + K5-15, K4-18, K4-03, K4-05, K4-07, K4-09, K4-17, K4-20, K4-21, K4-23, K9-04, B3-13, B5-14, B5-15 (+ K4-04 chờ chủ SP).
Tốc độ + compute: số tab và chip dùng một hàm trên danh sách đã tải.
**Tệp:** `server/src/classes/luuTru.ts:163`, `server/src/classes/hocVienLop.ts:223`, `web/src/modules/students/StudentsPage.tsx:125-136, 310, 499`, `web/src/modules/classes/DauTrangLop.tsx:156`, `server/src/classes/lichThi.ts:178`, `web/src/modules/classes/DaiChuyenLop.tsx:14`
- [ ] "Lưu trữ N ›" theo chi nhánh đang chọn, bằng trang đích.
- [ ] Chip "Thiếu thông tin" đếm đúng thứ nó mở (tách "Thiếu GVCN" lớp khỏi HV thiếu).
- [ ] Tab Lịch thi = chip Tất cả (một hàm).
- [ ] Hai HV trùng tên cùng lớp: hiện mã HV / ngày sinh để phân biệt (chữ phụ, không cảnh báo chặn).
- [ ] "+ Lớp" chọn sẵn chi nhánh đang xem; GV không phạm vi không thấy Xuất Excel tắt.
- [ ] Dải Bàn giao 375 không tràn; Tạo Case từ hồ sơ lớp gợi HV của lớp.
- [ ] Lớp nguồn chưa có GVCN → panel không ghi bàn giao GVCN; "Mock Test gần nhất" không chọn lượt tương lai.
- [ ] (Chủ SP 17/12) Tab Đang SOS xếp theo lớp (cùng thứ tự lớp của tab Tất cả) → trong lớp mức SOS cao trước → tên; hiện máy chủ xếp mức → tên, lẫn lớp.

---

## PR-19 · Test & điểm (sau PR-12)
Session mới · Opus 5.5 · medium (B: Sonnet 5.5 high). `/ponytail lite`. Câu hỏi logic: D3, E1, F3, H3. Cần mockup: không.
Lỗi: K5-01, K5-02, K5-03, K5-04, K5-06, K5-08, K5-09, K5-10, K5-11, K5-14, K2-01, B5-10.
Tốc độ + compute: dải số cập nhật tại chỗ sau lưu, không tải lại lưới.
**Tệp:** `web/src/modules/fasttrack/HopNhapDiemHop.tsx:188-224`, `web/src/modules/fasttrack/HopNhapDiem.tsx:142-147`, `web/src/modules/cham/LuoiThuong.tsx:396`, `web/src/modules/cham/LuoiFT.tsx:273`, `web/src/modules/test/LichTestTab.tsx:255`, `web/src/modules/test/TestPage.tsx:38`, `web/src/modules/congViec/lamTaiCho.ts:37`, máy chủ lưu điểm Mock L/R
- [ ] Lưu bán phần Writing → ô lưới có dấu nháp (viền vàng), không "Nhập".
- [ ] Ô điểm lớp thường: lỗi giữ khi Tab, rời trang có chặn (`chanRoiNhap` sẵn có).
- [ ] Test `rawTotalMockKhoa`: API từ chối rawTotal tuỳ ý cho L/R Mock; xoá điểm thì xoá raw_total.
- [ ] ⋯ ô L không tràn sang ô R; "Đã xong phần của bạn" chỉ khi hết bài cùng lớp / đợt.
- [ ] MT cũ mở từ Công việc: ✕ về Công việc.
- [ ] GV dạy S thấy "Chờ GV khác" thì ô S khoá; chip lớp ngoài phạm vi hiện mã lớp, không "#86"; QT ghi "Toàn hệ thống".

---

## PR-20a · Công việc: danh sách, tab, số (sau PR-03, PR-04)
Session mới · Opus 5.5 · medium (B: Sonnet 5.5 high). `/ponytail lite`. Câu hỏi logic: C1–C3, H1–H3. Cần mockup: không.
Lỗi: K2-04, K2-11, K2-14, K2-19, K3-23, K3-25, K3-26, B3-08, B3-10 (+ K3-08 chờ chủ SP).
Tốc độ + compute: badge giảm tại chỗ khi lưu (không gọi lại `/my-work`).
- [ ] Số tab / chip = số dòng mở ra (dòng gộp đếm theo quy ước C3); có chip Hồ sơ.
- [ ] Một số "việc của tôi" trên màn (badge, tab, đầu trang cùng hàm); giảm khi lưu dù panel còn mở.
- [ ] Ẩn tab Chờ duyệt số 0; không "Khớp:" ở phạm vi mặc định; tên dòng một dấu phân cách "·"; không lặp mã lớp / "· Quá hạn".
- [ ] Đã hoàn thành một nhãn "✓ Xong"; dòng bàn giao có tuần, HV, lớp đích; ba dòng giống hệt có phân biệt.

## PR-20b · Công việc: panel (sau PR-20a)
Session mới · Opus 5.5 · medium (B: Sonnet 5.5 high). `/ponytail lite`. Câu hỏi logic: B2, B4, D2, D3, D5. Cần mockup: không.
Lỗi: K2-05, K2-08 + B5-11, K2-10, K2-17, K2-18, K2-20, K2-21, B3-07, B3-09, B5-02.
Tốc độ + compute: không đường mới.
- [ ] Panel vừa mở không báo "nháp"; Lưu khi trống focus ô lỗi đầu.
- [ ] Khối Tuyến mẫu số theo tuyến đủ ("Xong 1/4"), không đổi theo bước.
- [ ] Bàn giao môn không lặp chữ, đúng số HV; Tuyến báo xong khi đã ghi đủ.
- [ ] Việc đã hoàn thành: không tô hạn quá hạn, không "Hạn: Chưa có hạn"; dòng SOS đổi khi xong việc chính.
- [ ] Khai bậc: tên dòng = tên panel, dùng khung panel chung; "Nhận Case" không nằm dưới "Mô tả Case".

---

## PR-21 · Tốc độ: request trùng + nén (đo trên bản build trước)
Session mới · Opus 5.5 · medium (B: Sonnet 5.5 high). Câu hỏi logic: H3. Cần mockup: không.
Lỗi: K3-18 + K1-04 + K1-15, K2-15 + K6-03 + K9-08, K9-02, K9-09, K9-15, K4-08, B5-13, K1-21 (+ K9-07 đã biết: nén API).
Tốc độ + compute: ĐÂY là PR tốc độ — bảng request / KB / ms từng trang trước → sau, đo trên bản build (không StrictMode). Lỗi không tái hiện trên build → bỏ.
**Tệp:** `web/src/lib/useApi.ts:44, 210-216`, `web/src/App.tsx:356-371`, panel gọi attachments / binh-luan / `ban_giao_mon/mo`
- [ ] Đo: `/`, `/cong-viec`, hồ sơ HV, hồ sơ lớp, panel Case với Head + QT + GV.
- [ ] POST `/mo` chỉ một lần (POST trùng là ghi trùng — ưu tiên).
- [ ] CX quay lại Học viên & Lớp dùng bản đã tải (không tải lại 1 MB).
- [ ] Hồ sơ lớp không quyền không gửi 3 request 403; `baoGvDoiLich` không truy vấn người nhận rồi bỏ.
- [ ] (Nếu PTA gộp K9-07) nén API ở máy chủ / kiểm Netlify đã nén.

### Log Netlify thật 24h (chủ SP 17/12 — `D:\Github\netlify-api-24h.txt`, bản chạy thật = main 92bb6a090, 14–15/12)
8 966 request · 1 185 s máy chủ (dòng `[t]`; Duration Netlify 1 527 s) · 188 cold start · 664 lệnh ghi. Gom bằng `scripts`-tạm của PTA (tên đường, id → `:id`).
| Đường | Lần | Tổng s | % | tb ms | tb câu | tb dòng | Ghi chú |
|---|---|---|---|---|---|---|---|
| GET `/my-work` | 577 | 284 | **24 %** | 492 | 52 | 2 413 | 151 lần (70 s) chạy trong 3 s sau một lệnh ghi |
| GET `/hoc-vien-lop/em/:id` (PanelMotEm) | 861 | 82 | 7 % | 95 | 19 | 46 | gọi nhiều nhất |
| GET `/hoc-vien-lop` | 151 | 79 | 7 % | 524 | 45 | 4 114 | danh sách nặng |
| GET `/classes/:id/ho-so` | 320 | 71 | 6 % | 221 | 32 | 928 | |
| GET `/students/:id` | 266 | 70 | 6 % | 262 | 56 | 267 | 56 câu / lần |
| GET `/cases/:id` | 296 | 53 | 4,5 % | 179 | 37 | 140 | 123 lần sau lệnh ghi |
| GET `/classes/:id/cham` + `/cham/lich-test` + `/qua-han` | 640 + 129 + 124 | 93 | 8 % | 68 / 205 / 190 | | 87 / 1 455 / 1 360 | lưu MỘT ô điểm → tải lại cả bó ~7 request (5 lớp + 2 lịch) — 415/640 lần sau lệnh ghi |
| PUT `/attempts/:id/scores/*` | ~165 | 50 | 4 % | 250–340 | 48–76 | | mỗi ô điểm 48–76 câu |
| GET `/tong-quan/v5` | 14 | 9 | | 627 | 37 | 4 627 | ít gọi, nặng |
- [ ] **Bước 0 (bắt buộc):** đo lại các đường trên ở main mới (bản build, bản chép thật, `scripts/do-ban-chep.mjs`) — main đã đi ~115 commit sau bản chạy thật; đường nào đã nhẹ thì bỏ.
- [ ] `/my-work`: giảm câu / dòng (52 câu, 2,4 k dòng) — chỉ nạp chi tiết khi mở; sau lệnh ghi chỉ cập nhật dòng vừa đổi, không tải lại cả danh sách.
- [ ] Lưu điểm (Lịch test / chấm): sau PUT chỉ cập nhật lớp + ô vừa lưu, không tải lại 5 lớp + 2 lịch; PUT điểm giảm câu (48–76 → mục tiêu ≤ 30).
- [ ] `/students/:id`, `/classes/:id/ho-so`, `/hoc-vien-lop`: soát câu lặp / N+1, dòng thừa; trần mới ở `tocDoDuong.ts`.
- [ ] Mô tả PR: bảng đường | lần/ngày (log) | tb ms trước → sau | câu trước → sau | ước tính s máy chủ/ngày tiết kiệm.

---

## PR-22 · Màn 375 + nút nổi
Session mới · Opus 5.5 · medium (B: Sonnet 5.5 high). `/ponytail lite`; impeccable `adapt`. Câu hỏi logic: D4. Cần mockup: không.
Lỗi: K9-03, K9-05, K9-06 + K2-16 + K7-23 + K8-16, K1-14 + K2-13 + K4-06, K1-23, B1-21, B5-16, K5-09.
Tốc độ + compute: chỉ CSS.
- [ ] Phép kiểm Playwright 375 "main không cuộn ngang" trên các trang chính, dữ liệu dài (email dài, tên dài).
- [ ] Ô bấm ≥ 44 px ở 375 (NH2).
- [ ] Nút nổi chừa chỗ cuối danh sách; ẩn khi panel mở.
- [ ] Đầu trang Công việc 375 không ngắt chữ xấu; ô tìm Kế hoạch Test không co còn 80 px; tự cuộn không bị header che, 375 không tự bật bàn phím.

---

## PR-23 · Quản trị + Tutor
Session mới · Opus 5.5 · medium (B: Sonnet 5.5 high). `/ponytail lite`. Câu hỏi logic: F2, F3. Cần mockup: không (bảng Tài khoản theo mockup v21 đã duyệt).
Lỗi: K8-02, K8-03, K8-04, K8-05, K8-06 (chờ chủ SP), K8-08, K8-09, K8-10, K8-11, K8-14, K8-15.
Tốc độ + compute: không đường mới.
**Tệp:** `web/src/modules/platform/AccountsAdmin.tsx:256, 264`, `web/src/modules/platform/NhatKyChung.tsx`, `web/src/ui/LichSuThayDoi.tsx`, `web/src/modules/tutor/{TutorPage,PanelTutor,HopTutor}.tsx`, `server/src/tutors/trang.ts:448`
- [ ] Bảng Tài khoản không tràn ở 1440 / 1280 (theo v21).
- [ ] Nhật ký hiện chữ đọc được, không JSON / khoá nội bộ.
- [ ] Thêm tutor xong thấy người mới; bảng Kết quả không cuộn ngang (Nội dung xuống dòng phụ).
- [ ] (Nếu duyệt) tên gõ tay trùng y hệt người có sẵn → tự nối.
- [ ] Panel Tạo vừa mở không báo "Huỷ thay đổi"; dòng lỗi báo mọi lỗi một lần; toast đổi vai ghi tên chi nhánh; mục hệ thống xoá ghi "Hệ thống" nhất quán; hộp Xoá tài khoản bỏ chữ kỹ thuật + lưu ý tĩnh.
- [ ] **Chủ SP 17/12: "phần xoá cũng có thêm lọc nhé"** → Quản trị › Đã xoá (hiện 95 mục, không lọc gì) có hàng lọc như các trang khác: ô tìm (tên mục, người xoá) + `BoLocDoan` Loại (Tất cả · Case · Vi phạm · Học viên · Việc … chỉ loại có mục, kèm số) + Chi nhánh khi người xem có > 1 chi nhánh. Lọc trên danh sách đã tải, không request mới. Rỗng sau lọc → câu "Không có mục khớp". Lưu trữ › Đã xoá đã lọc theo ô tìm + dải chi nhánh của trang — giữ. **Tách PR nhỏ riêng (PR-23a), làm trước PR-23.**

---

## PR-24 · Chữ: câu chặn đúng vai, ⓘ, trang lỗi, hồ sơ cá nhân
Session mới · Sonnet 5.5 · medium (B: Opus 5.5 low). `/ponytail lite`; impeccable `clarify`. Câu hỏi logic: F2, F3. Cần mockup: không.
Lỗi: K4-19 + K5-07 + K7-08 + K7-09 + K8-12 + K8-13 + B2-08 + B5-09 + K9-12 + K3-22 (câu đã sửa ở PR-03 thì bỏ), K1-19 + K2-12 + K8-07 + B1-12 + B2-12, K9-10, K9-11, K9-13, K9-14, K1-16, K1-24, K1-12, K1-22, K11-03, K11-05, K10-06, và các P3 chữ còn lại trong `01-loi.md` chưa thuộc PR nào.
Tốc độ + compute: trang 404 HV không gọi thêm API.
- [ ] Câu chặn lấy danh sách vai từ quyền thật (một hàm `vaiDuocPhep(quyen)`), không viết cứng; test so chuỗi với ma trận quyền.
- [ ] Bỏ mọi ⓘ trong khối / panel (L15); nội dung chuyển vào "?" đầu trang.
- [ ] Trang lỗi giữ đầu trang + Quay lại, có h1; id sai báo "Không tìm thấy", không "Thử lại".
- [ ] Hồ sơ cá nhân: chặn rời trang khi đang sửa; SĐT kiểm định dạng (máy chủ + web).
- [ ] Đường ghi kiểm quyền trước đầu vào (403 trước 400); đánh dấu đọc chuông id không tồn tại → 404.
- [ ] Câu bàn giao bỏ trần 500 ký tự (N138).
- [ ] "Ctrl K" nền sáng tương phản ≥ 4,5 : 1.

---

## PR-25 · SOS tuyến / Meeting (sau khi chủ SP quyết B5-04, K6-04)
Session mới · Opus 5.5 · high (B: Sonnet 5.5 high). Câu hỏi logic: A1–A5, B1–B5, E2, H1. Cần mockup: không.
Lỗi: B5-04, B5-12, K6-04 (nếu đổi), K10-08 (đã biết, cùng tệp `deNghiBo.ts`).
Tốc độ + compute: không đường mới.
**Tệp:** `server/src/yThuc/phoiHop.ts:626, 1142`, `server/src/yThuc/baoPhTvv.ts:782-806, 1041`, `server/src/yThuc/tuyen.ts:487-496`, `server/src/yThuc/deNghiBo.ts:50`
- [ ] Chữ việc TVV sau Meeting khớp lúc sinh (hoặc bật lại `talk_family` bằng cấu hình — theo quyết định).
- [ ] Xoá hết chữ Kết quả việc Meeting đã Hoàn thành được.
- [ ] (Nếu duyệt) TVV bỏ Trao đổi PH nguồn SOS → qua Đề nghị bỏ; Meeting CX tạm dừng hạn khi chờ đề nghị bỏ (N179 ①).

---

## PR-26 · Bảng luật plan.md 1.6 (PTA tự làm)
PTA Plan · bằng Edit (giữ LF), không session code. Lỗi: K10-02, K10-03, K10-04, K10-05.
- [ ] N29, N69 ghi "(thay bởi N140 phần Case)"; N170 ghi "(hạn tạm dừng theo N179 ①)"; sửa ngày N160; các luật cũ đã bị thay có dấu "(sửa bởi …)".
- [ ] Sửa câu chú thích `server/src/platform/xoaTaiKhoan.ts:233` đi kèm PR-24 (session code).
- [ ] Chép các [XM] / "để sau" mới phát sinh từ các PR trên vào Việc để sau.

## PR-29 · N239 thứ tự MT + Số lượng MT

Session mới · Opus 5.5 · high (B: Sonnet 5.5 high). Câu hỏi logic: B, C, H1. Cần mockup: không (thêm ô theo mẫu sẵn có). Thiết kế: `docs/superpowers/specs/2026-12-17-n239-so-mt-design.md` (chủ SP duyệt 17/12). Có migrate (cột `learning_cycles.so_mt`) → thử trên bản chép mig.sqlite.

## PR-33 · N246 vi phạm vào Công việc (máy chủ)

Session mới · Opus 5.5 · high (B: Sonnet 5.5 high). Skill: karpathy-guidelines, ponytail full. Câu hỏi logic: A, B, C, D, E, G, H, U. Cần mockup: không (nút "Chỉ ghi nhận" theo mẫu nút sẵn có trong panel việc Vi phạm; tab Ý thức để PR-34). Thiết kế: `docs/superpowers/specs/2026-12-17-vi-pham-ghi-nhan-design.md` mục 4, 6, 7.
- [ ] Luật mục 4 (1–8) trong `shared/domain/yThuc.ts` / `server/src/yThuc/trangThai.ts` / `xuLy.ts` / `worklist/mywork.ts`; API "Chỉ ghi nhận" + Hoàn tác (quyền `discipline.manage`, 403 cho vai khác).
- [ ] Bỏ tin "Vi phạm mới"; bỏ `vaoLichSu` tự 14 ngày; migrate dữ liệu cũ mục 4.8 (thử trên bản chép mig.sqlite).
- [ ] Phép kiểm mục 7 + bất biến một em một việc; trần `tocDoDuong.ts`; số đo /my-work, badge, Công việc nhóm Ý thức trước / sau.
- [ ] Nút "Chỉ ghi nhận" trong panel việc Vi phạm (XacNhanXuLy / panel việc) + bấm thử GVCN, GV, Head, CX, Admin, BPXL (Playwright, bản chép).

## PR-34 · N246 tab Ý thức hai tab con (giao diện)

Sau PR-33 merge + chủ SP duyệt mockup `thiet-ke/v42/`. Session mới · Opus 5.5 · high. `/ponytail lite`, impeccable layout / polish / critique / audit. Câu hỏi logic: D, E, U. Thiết kế mục 5. Ảnh cặp toàn trang mockup | web theo từng vai bảng mục 5, 1440 + 375.

## Rà UX Công việc 17/12 (#3032, `docs/superpowers/specs/2026-12-17-ra-cong-viec-ux/`) — PTA đánh số lại

Session rà đặt số tạm PR-33…36; PR-33 / PR-34 đã dùng cho N246, nên đổi: kế hoạch "PR-33" của rà → **PR-35**, "PR-34" → gộp PR-20b / PR-33, "PR-35" → **PR-36**, "PR-36" → **PR-37**. Nội dung từng PR: `02-ke-hoach.md` mục 2 của rà.
- PR-20b nhận thêm: RC07, RC08 ②, RC13 phần đã xong, RC16 phần lặp; soát RC03 (ca Huy N242) đã hết chưa — phần còn (dòng em làm được, cột lý do RC08 ①, bậc WL ↔ Report một hàm) chuyển PR-33.
- PR-28 + mockup v41 nhận: RC01, RC02 (bấm bước TVV panel đóng), RC06 ("việc này" cho cả việc chính + việc đã xong, mọi tuyến).
- **PR-35** tuyến việc đã xong + tuyến chung (RC04, RC19) — sau PR-20b + PR-28 (cùng `KhoiTuyen` / `tuyen.ts`).
- **PR-36** chủ việc khi chuyển lớp + xem bước người khác (RC05, RC11, RC12, RC15) · rà sâu `/code-review high` + `/security-review` — sau PR-20b.
- **PR-37** chân panel một mẫu + hạn (RC09 theo chủ SP, RC10, RC14, RC16, RC17, RC18, RC21) — sau PR-20b.
- RC20 kiểm lại sau PR-29. DESIGN.md dòng 36–81 còn thang chữ cũ → PTA sửa (impeccable báo nhầm).
- Sót sau PR-20b (#3038): RC03 (a) seed u7 giao người không quyền, (b) "· … yêu cầu", (c) ca mig 026 → PR-33 · RC08 phần còn (tên nhóm ↔ tiêu đề, bậc WL ↔ Report một hàm) → PR-33 · việc đang mở chưa có hạn (RC13), chân Bàn giao 2 nút (RC16 / GD-4d), câu tĩnh "Ghi kết quả rồi bấm Xong" → PR-37 · TVV mở "Thực hiện xử lý" của GVCN vẫn thấy nút Lưu (lỗi có từ trước) → PR-36.
- Sót sau PR-28 (#3044): khối "Việc cần làm" đầu panel (v41, câu máy điền + tiến độ x/n + Phụ trách · Hạn) cho MỌI việc → PR-37 · (Xếp lịch BPXL: BỎ hẳn theo N249.)
- **N251 panel một khung (chủ SP 16/12):** PR-38a khung chung tại gốc (mở việc đã xong theo id, `viecDaXong` mang `khungViec`, giữ khung ở màn con, bỏ `khongTuyen`) → PR-38b từng panel (bỏ mọi màn rỗng, Mở lại / Hoàn tác, đủ Bình luận / Nhật ký / Tuyến). Cả hai SAU PR-28 + PR-33. Chi tiết: `docs/superpowers/specs/2026-12-16-n251-panel-mot-khung/01-ra-va-ke-hoach.md`.
