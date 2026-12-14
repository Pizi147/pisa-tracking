# Kế hoạch PR N234 + N235 — Báo cáo PH (tên, Phân tích GV, Bảng vận hành, Admin theo dõi) + Chuông

> Session code: dùng `karpathy-guidelines` + `ponytail` (PR có giao diện: `/ponytail lite` đầu phiên). Làm từng Task, mỗi Task một commit. Bước dạng `- [ ]`.

**Mục tiêu:** báo cáo PH là MỘT việc của GV (một nguồn: sổ nghĩa vụ `loai='bcph'`), Admin theo dõi cả đợt ở Công việc, Bảng vận hành theo 5 nhóm việc, chuông có số tab + 3 tab + đánh dấu.

**Kiến trúc:** giữ #2959 (N231 ① sổ nghĩa vụ `bcph` + migrate đã thử trên bản chép) làm nền; bỏ phần ② ③ của nó. Việc Admin là việc **tính khi đọc** (không bảng mới) trong `/my-work`, nhóm mới `bc_ph_dot`. Chuông thêm hai cột (`users.chuong_xem_luc`, `notifications.danh_dau`).

**Công nghệ:** Node + TypeScript + libsql (Turso), React; kiểm bằng `server/src/tests/*.tests.ts` (đăng ký ở `run.ts`) + `npm run check`; bấm thử Playwright tự viết theo vai.

**Đặc tả:** `01-thiet-ke.md` (cùng thư mục) · mockup đã duyệt `thiet-ke/v40/` (chủ SP 16/12: "Ok rồi đấy") + `v40-ghi-chu.md` (bảng truy vết, "PTA chốt 16/12"). Luật: `plan.md` dòng N231, N234, N235.

## Ràng buộc chung
- Tên báo cáo: FT "Báo cáo tháng · Tháng 12" / đợt QL thêm ở FT không gõ tên "Báo cáo tuần · W3 DEC"; lớp thường "Báo cáo Progress · W2 JAN" / "Báo cáo Final · …"; KET / PET "Báo cáo Checkpoint · Tháng 12"; đợt QL thêm có tên → tên QL đặt. Tab HS lớp: "Báo cáo tháng/tuần" · "Báo cáo" · "Báo cáo Checkpoint". Hạng mục Công việc giữ "Báo cáo PH". PDF / tên tệp xuất KHÔNG đổi.
- Chữ số lớp thiếu ở MỌI nơi: "n lớp thiếu" + tối đa 3 mã lớp + "+k lớp" (không chữ "còn", không "chưa đủ").
- Việc Admin: không nút, không hạn riêng — hạn = hạn chung đợt; qua hạn chữ hạn đỏ, KHÔNG tính vào "n quá hạn" của Admin, không vào sổ nghĩa vụ / Bảng vận hành.
- Bảng vận hành: mọi số theo khung lọc (điều kiện `DK_SQL` hiện có); tiêu đề "Chưa làm (quá hạn)" · "Trong khung"; không chữ "Hôm nay".
- Chữ mới có bản tiếng Anh (`shared/i18n/en/*`) như mọi chữ.
- Tốc độ + compute: không request mới cho trang đã có; ghi số câu trước / sau mỗi đường đổi (`server/src/tests/tocDoDuong.ts` có trần).
- PR đổi bố cục (B, C, D): một màn một PR, ảnh cặp mockup | web 1440 + 375 (tối) để scratchpad, KHÔNG commit `.png`; `khop-khac.md` có bảng thao tác TRƯỚC → SAU; ≥ 90 % KHỚP; chủ SP duyệt ảnh trước merge.
- Mô tả PR có bảng câu hỏi logic `mã câu | trả lời | phép kiểm` (`docs/pta/cau-hoi-logic.md`) — nhóm ghi ở từng PR.

## Trọng tâm rà (dễ hỏng mà test của Task chưa chạm — mỗi dòng đã có test ở Task chủ)
1. Lớp có em huỷ / chuyển đi hết, hoặc đợt "Không cần báo cáo đợt này" → không tính lớp thiếu (Task C1 `dongAdminBoLopKhongCan`).
2. Lớp đủ rồi thêm em mới → dòng Admin mở lại; tin "đủ" không gửi lặp khi đủ lại (Task C1 `dongAdminMoLaiKhiThemEm`, C3 `tinXongMotLan`).
3. Đợt QL thêm sửa hạn cho một lớp → lớp đó ở dòng riêng, không xuất hiện ở hai dòng (Task C1 `hanRiengTachDong`).
4. Admin chi nhánh khác / GV gọi đường chi tiết lớp của đợt → 403, không lộ tên HV (Task C2 `chiTietLopChanNgoaiPhamVi`).
5. Tin đã đánh dấu không bị dọn tin cũ; "Đã xem hết" không bỏ đánh dấu (Task D1 `danhDauKhongBiDon`).

---

## PR-A · Máy chủ báo cáo + đổi tên + Phân tích GV (tiếp #2959, không đổi bố cục)
Session: **code-n231** (đã có ngữ cảnh #2959) · Opus 5.5 · high (B: Sonnet 5.5 high). Nhánh `claude/n231-bcph-muon-ad7fb4`, rebase lên main trước.
Câu hỏi logic: nhóm Công việc · sinh việc · chuông · migrate.

### Task A1: Bỏ ② ③ của #2959, báo cáo tính vào cột Việc
**Tệp:** `server/src/phanTich/giaoVien.ts`, `shared/domain/phanTichGv.ts`, `web/src/modules/phanTich/PhanTichGiaoVien.tsx`, `web/src/modules/phanTich/PanelChuaLam.tsx`, `server/src/worklist/mywork.ts`, `server/src/classes/xuatBaoCaoPh.ts`, `server/src/tests/prN231.tests.ts`
- [ ] Test `bcphTinhVaoViec`: GV có 1 phần bcph xong muộn 2 ngày + 1 phần chưa làm quá hạn → hàng GV ở Phân tích GV có `viec.muon` +1, `viec.chua` +1; không còn khoá `bcph` riêng trong JSON trả.
- [ ] Test `panelViecCoDongBaoCao`: GET panel ô Việc của GV đó có dòng `loai='bcph'`, nhãn "Báo cáo tháng · Tháng 12", `treNgay = 2`.
- [ ] Test `adminKhongThayViecHeadQuaHan`: Admin (`office_admin`) gọi `/my-work` → không có dòng `bc-ph-qh:*` (N231 ③ bỏ); Head vẫn có (N49 / N74 giữ).
- [ ] Chạy test → đỏ; sửa: bỏ nhóm cột "Báo cáo PH · đợt" + chữ "· n đợt"; cộng dòng sổ `loai='bcph'` vào nhóm Việc cùng câu đọc hiện có (không câu thêm); gỡ phần Admin của `viecBcPhQuaHanQl`.
- [ ] Chạy lại → xanh; `tocDoDuong` Phân tích GV không tăng câu. Commit.

### Task A2: Tên báo cáo theo loại lớp
**Tệp:** `shared/domain/baoCaoPh.ts`, `shared/i18n/en/baoCaoPh.ts`, nơi gọi `nhanDotBc` (grep), tab HS lớp (grep `bao-cao-ph` trong `web/src/modules/classes/`), `server/src/tests/prN231.tests.ts`
**Sinh ra:** `tenBaoCaoPh(d: Pick<DotBc,'loai'|'mo'> & { ten?: string | null }, kieu: 'ft' | 'thuong' | 'checkpoint', homNay: string): string` và `tenTabBaoCaoPh(kieu): string`; `kieuLopBc(c: Pick<Lop,'programme_code'|'is_fast_track'|'kind'>): 'ft'|'thuong'|'checkpoint'` (FT → 'ft'; `laLienTuc` → 'checkpoint'; còn lại 'thuong').
- [ ] Test `tenBaoCaoTheoLoaiLop` (hôm nay 2026-12-16): ft + thang mo 2026-12-20 → "Báo cáo tháng · Tháng 12"; ft + them không tên mo 2026-12-14 → "Báo cáo tuần · W3 DEC"; them tên "Thi thử" → "Thi thử"; checkpoint + thang → "Báo cáo Checkpoint · Tháng 12"; thuong + progress → "Báo cáo Progress · W…"; tab: "Báo cáo tháng/tuần" · "Báo cáo" · "Báo cáo Checkpoint".
- [ ] Đỏ → viết hàm (dùng lại `nhanDotBc` cho phần sau dấu "·") → thay ở tên việc GV (`viecBaoCaoPhGv` → `tieuDe`), tab HS lớp, panel Phân tích. `nhanDotBc` giữ cho PDF. Xanh. Commit.

### Task A3: Bỏ tin rời `bc_ph_du`
**Tệp:** `server/src/classes/baoCaoPh.ts` (`baoAdminLopDu`), `shared/domain/chuong.ts`, migrate nhỏ đánh dấu đã đọc tin `bc_ph_du` chưa đọc (mẫu `server/src/migrate/prChuongTinBo.ts`), test
- [ ] Test `luuDuKhongGuiTinAdmin`: lưu làm lớp × đợt đủ → không có dòng `notifications.kind='bc_ph_du'` mới.
- [ ] Đỏ → gỡ `baoAdminLopDu` + nhãn; migrate idempotent (chạy hai lần không đổi). Xanh. Thử migrate trên bản chép `mig.sqlite` (bản chép, không bản chính) — ghi số dòng trước / sau. Commit.

**Xong PR-A:** `npm run check` EXIT 0 đọc đến hết; mô tả PR: bảng câu hỏi logic, số câu trước / sau, chú thích `ponytail:`.

---

## PR-B · Bảng vận hành 5 nhóm (mockup v40-a) — sau khi PR-A merge
Session mới · Opus 5.5 · medium (B: Sonnet 5.5 high). `/ponytail lite`; impeccable `layout` / `polish` / `harden` trong phạm vi, `critique` + `audit` trước PR. Câu hỏi logic: nhóm quyền (bảng theo vai).

### Task B1: Máy chủ trả số theo nhóm
**Tệp:** `server/src/phanTich/vanHanh.ts`, `shared/domain/tongQuan.ts` (đọc `NHOM_VIEC` / `MUC_CV`, không đổi), test `server/src/tests/phanTich.tests.ts`, `tocDoDuong.ts`
**Sinh ra:** mỗi `SoVh` thêm `nhom: Record<NhomViec, { chua: number; quaHan: number }>`; `chua` (mới) = việc chưa xong trong `DK_SQL` (cả 'toi' và 'chua'), `quaHan` = 'chua'; `% quá hạn` = (muon + quaHan) ÷ (dung + muon + chua-trong-khung), không có → `null`.
- [ ] Test `vanHanhTheoNhom`: một người có 2 việc chấm bài (1 quá hạn), 1 việc bcph chưa tới hạn trong khung, 1 việc ý thức quá hạn từ trước khung → `nhom['cham-bai'] = {chua:2, quaHan:1}`, `nhom['van-hanh'].chua = 1`, `nhom['y-thuc'].quaHan = 1`; việc hạn sau khung không đếm.
- [ ] Test `phanTramQuaHanKhongCoViec`: người chỉ có việc chưa tới hạn → `phanTram = null`.
- [ ] Đỏ → chia nhóm bằng `mucCuaViec` trên dòng đã đọc (không câu thêm; GROUP BY thêm cột nếu cần). Xanh; `tocDoDuong` `/phan-tich/van-hanh` ≤ số câu hiện nay. Commit.

### Task B2: Giao diện theo v40-a
**Tệp:** `web/src/modules/phanTich/BangVanHanh.tsx` (+ panel ô số hiện có), `shared/i18n/en/phanTichV2.ts`
- [ ] Dựng theo khung a1–a11, ma1–ma3: thead 2 tầng ("Chưa làm (quá hạn)" trên 5 nhóm; "Trong khung" trên Chưa làm · Quá hạn · % quá hạn), dải 3 số "· trong khung", bấm ô nhóm → panel việc hiện có với ô Nhóm chọn sẵn, ⓘ cách tính (nội dung mới). Giữ ▸ tách vai, lọc vai, tìm, chi nhánh, khoảng tuần, Xuất (cột Excel đổi theo), hàng "Chưa có người giữ", xếp cột.
- [ ] Playwright: QL + Head + GĐCN mở bảng, bấm ô nhóm, đổi khung → số đổi; 375. Ảnh cặp + `khop-khac.md`. Commit.

---

## PR-C · Admin theo dõi Báo cáo PH (mockup v40-b) — sau khi PR-A merge
Session mới · Opus 5.5 · high (B: Sonnet 5.5 high). `/ponytail lite`; impeccable như PR-B. Câu hỏi logic: nhóm Công việc · sinh việc · chuông · quyền.

### Task C1: Dòng việc Admin (tính khi đọc)
**Tệp:** tạo `server/src/classes/theoDoiBcPh.ts`; sửa `server/src/worklist/mywork.ts`, `shared/domain/tongQuan.ts` (`bc_ph_dot: 'bc-ph'`), test tạo `server/src/tests/prN234.tests.ts` (+ `run.ts`)
**Sinh ra:** `dongTheoDoiBcPh(cns: readonly number[], homNay: string): DongBcPh[]` với `DongBcPh = { key: string; chiNhanh: number; ten: string; han: string; hanRieng: boolean; lop: { id: number; ma: string; du: boolean }[]; thieu: number }`. Gom = (chi nhánh, đợt, hạn); lớp thường gom theo tuần hạn, `han` = ngày muộn nhất trong nhóm; đợt `them` có hạn khác hạn chung → `hanRieng: true`, dòng riêng. "Đủ" = CÙNG hàm `lopDuBaoCaoPh` (theo lô lớp). Chỉ đợt có hạn ≥ mốc bật (`KHOA_MOC_BC_PH_VIEC_GV`). Dòng hết thiếu → ở "Đã hoàn thành" tới 7 ngày sau hạn (PTA chọn: đủ thấy dòng vừa xong, không giữ mãi).
- [ ] Test `dongAdminGomDot`: 3 lớp FT đợt tháng 12 (1 thiếu) + 1 lớp KET cùng tháng → HAI dòng ("Báo cáo tháng · Tháng 12" 3 lớp `thieu = 1`; "Báo cáo Checkpoint · Tháng 12" 1 lớp) — tên khác thì dòng khác.
- [ ] Test `hanRiengTachDong`: đợt QL thêm 2 lớp, sửa hạn lớp B → hai dòng, lớp B chỉ ở dòng `hanRieng`.
- [ ] Test `dongAdminBoLopKhongCan`: lớp có đợt "Không cần báo cáo đợt này" / em huỷ hết → không trong `lop`.
- [ ] Test `dongAdminMoLaiKhiThemEm`: lớp đủ → thêm em → dòng lại `thieu = 1`.
- [ ] Test `adminKhongTinhQuaHan`: `/my-work` của Admin, dòng qua hạn → item `group='bc_ph_dot'`, không cộng vào số quá hạn đầu trang (`soQuaHan`), không có dòng `nghia_vu`.
- [ ] Đỏ → viết; item ở `/my-work` cho `office_admin` chi nhánh (QT / Head xem ở "Tất cả"), `statusLabel` "n lớp thiếu", `contextLabel` ≤ 3 mã + "+k lớp", không `actionLabel` / Hoàn thành. Xanh; `tocDoDuong` `/my-work` Admin: ghi số câu trước / sau (mục tiêu ≤ +2 câu). Commit.

### Task C2: Panel đợt + chi tiết lớp tại chỗ
**Tệp:** route mới `GET /bao-cao-ph/theo-doi/:key/lop/:classId` (chi tiết phần × HV, nạp khi bấm) trong `server/src/routes/index.ts`; web: panel mới trong `web/src/modules/congViec/` (đặt cạnh panel việc hiện có, dùng lại khung panel)
- [ ] Test `chiTietLopChanNgoaiPhamVi`: Admin chi nhánh khác / GV → 403; Admin đúng chi nhánh → 200, có phần × HV (Xong / Nháp / Chưa viết / Không cần).
- [ ] Đỏ → route (một lần đọc theo lớp × đợt, dùng hàm đọc tab Báo cáo hiện có) → xanh.
- [ ] Web theo b1–b7, mb1–mb3: panel đợt (lớp thiếu trước, "đủ n / m phần", phần thiếu + người giữ + "thiếu k HV" + "quá n ngày", nhóm Đủ gập sẵn); bấm lớp → CÙNG panel đổi nội dung, "‹ {tên đợt}" về đúng vị trí cuộn; "Mở tab Báo cáo ›"; chân "Tự xong khi đủ n lớp"; cột 2 tiêu đề "Việc" chỉ ở tab Báo cáo PH. Hàng tab một dòng khi mở panel. Commit.

### Task C3: Tin chuông sáng + tin xong
**Tệp:** `server/src/ops/` (lượt của `doi-chieu-so`, chạy mỗi sáng), `shared/domain/chuong.ts` (kind `bc_ph_dot`), test
- [ ] Test `tinSangMotDongMotNgay`: dòng qua hạn còn thiếu → mỗi Admin một tin/ngày, dedup `bc_ph_dot:{key}:{ngày}`, chữ "Báo cáo tháng · Tháng 12: 5 lớp thiếu" + thân ≤ 3 mã "+k lớp"; chạy lượt hai lần cùng ngày → không thêm tin.
- [ ] Test `tinXongMotLan`: dòng hết thiếu → MỘT tin "Báo cáo tháng · Tháng 12: đủ 18 / 18 lớp" (dedup theo key); thiếu lại rồi đủ lại → không tin thứ hai.
- [ ] Đỏ → viết trong lượt sẵn có (không hàm hẹn giờ mới) → xanh. Playwright: Admin (+ QT, Head "Tất cả") mở tab Báo cáo PH, bấm đợt, bấm lớp, quay lại; 375. Ảnh cặp + `khop-khac.md`. Commit.

---

## PR-D · Chuông: số tab, 3 tab, đánh dấu (mockup v40-c) — chạy song song PR-A
Session mới · Opus 5.5 · medium (B: Sonnet 5.5 high). `/ponytail lite`; impeccable như PR-B. Câu hỏi logic: nhóm chuông · migrate.

### Task D1: Máy chủ
**Tệp:** `server/src/schema.sql` + migrate mới (`users.chuong_xem_luc TEXT`, `notifications.danh_dau INTEGER`), `server/src/platform/thongBao.ts`, `server/src/routes/index.ts`, chỗ dọn tin cũ (grep `DELETE FROM notifications` / lượt dọn), test tạo `server/src/tests/prN235.tests.ts`
**Sinh ra:** `tinChuaDoc` trả thêm `moi: number` (= tin có `created_at > chuong_xem_luc`); `POST /notifications/xem-chuong` (ghi `chuong_xem_luc = bây giờ`, một câu); `POST /notifications/:id/danh-dau { co: boolean }` (chỉ tin của chính người gọi); `thongBaoCua(userId, tab: 'tat-ca'|'theo-doi'|'danh-dau')`.
- [ ] Test `soMoiVe0SauKhiMo`: 3 tin mới → `moi = 3`; gọi xem-chuong → `moi = 0`, `n` (chưa đọc) vẫn 3.
- [ ] Test `danhDauChiTinCuaMinh`: đánh dấu tin người khác → không đổi dòng nào.
- [ ] Test `danhDauKhongBiDon`: tin đã đánh dấu cũ hơn mốc dọn → còn; "Đã xem hết" không đổi `danh_dau`.
- [ ] Test `tabTheoDoi`: tin bình luận / xong / đổi hạn / đề nghị hạn / được duyệt của việc mình đã giao hoặc đang theo dõi → tab theo-doi; tin giao việc cho mình, nhắc tên, tin sáng Báo cáo PH → chỉ tat-ca (bảng chốt C1 trong `v40-ghi-chu.md`).
- [ ] Đỏ → migrate (thử trên bản chép) + hàm → xanh; `/my-work` không thêm câu (số `moi` trong câu `tinChuaDoc` sẵn có). Commit.

### Task D2: Giao diện
**Tệp:** `web/src/modules/platform/HopChuong.tsx`, `web/src/modules/platform/Header.tsx`, `web/src/lib/quayLai.ts` (`datSoTab` nhận số `moi`)
- [ ] Theo c1–c7, mc1–mc3: "(n)" tab + chấm chuông = `moi`; mở chuông → gọi xem-chuong, số về 0; tin chưa đọc vẫn nền sáng + chấm; 3 tab (chỉ "Đang theo dõi" mang số); nút đánh dấu (bookmark, `aria-label` + title "Đánh dấu", bấm lại bỏ); hộp ~480 px (1440), toàn màn (375); "Xem tất cả" cùng 3 tab; Đã đánh dấu rỗng. Nhắc việc góc trái giữ số của nó.
- [ ] Playwright: GV + Admin; mở chuông ở tab trình duyệt A → tab B về 0 ở lần `/my-work` kế. Ảnh cặp + `khop-khac.md`. Commit.

---

## Thứ tự + song song
- Ngay: **PR-A** (session code-n231) ∥ **PR-D** (session mới) — không chung tệp.
- Sau khi PR-A merge: **PR-B** ∥ **PR-C** (B: `vanHanh.ts` + `BangVanHanh.tsx`; C: `mywork.ts` + tệp mới; chung `shared/domain/tongQuan.ts` chỉ PR-C sửa).
- Mỗi lúc cả máy MỘT `npm run check` (PTA xếp lượt).
