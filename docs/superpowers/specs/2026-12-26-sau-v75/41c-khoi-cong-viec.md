# 41c · Khối Công việc ở Hồ sơ HV và Hồ sơ Lớp

> Phiên code: dùng `superpowers:executing-plans`, làm từng việc, đánh dấu ô `- [ ]`. Đọc kèm: `ke-hoach.md` mục 3 và 41c · N226 ④, N409, N495 ④ ⑤ ⑭, N496 ② ⑧, N502 ở `plan.md` · `../2026-12-25-gop-y-buoi-hop/luat-moi.md` dòng 64–90 · `39a-cong-viec.md` (tên việc, gộp dòng) · `../2026-12-26-giam-doc-turso/ke-hoach.md` mục 5.

## 1. Đích

Mở một lớp hoặc một HV là thấy ngay còn việc gì, ai làm, hạn nào, và làm luôn tại đó. GVCN không phải hỏi từng người.

**Cách làm:** không viết luật sinh việc nào mới. Hồ sơ Lớp vẫn đi `viecTheoEmCuaLop`, chỉ thôi vứt bỏ việc của người khác. Hồ sơ HV vẫn đi `viecCuaHocVien`, chỉ sửa ai thấy gì. Hai nơi hỏi chung một hàm "người này thấy việc của ai".

- **Nhánh:** `claude/dot-41c-khoi-cong-viec`, hai PR xếp chồng: PR 1 = Việc 1 đến 4 (máy chủ, quyền), PR 2 = Việc 5 đến 8 (giao diện). **Model:** Opus 5.6 · high. **Phương án B:** Sonnet 5.6 · xhigh.
- **Migrate:** không. **Đổi quyền:** có, chỉ quyền XEM danh sách (mục 2). Không ai được làm thêm việc gì. PTA chạy `/security-review` cho PR 1.
- **Phải vào main trước:** 39a-2 (`gopDeHien`, `moSangTest`), 39a-3 (`tenViecDu`), 40b (`ClassYThucCard.tsx`). **Không chạy cùng:** 39c, 40b, 41b, 42a, 42b, 42c, 42d, 42e, 43a, 43b.
- **Khung:** màn 8 `thiet-ke/v75/y/b-3-lop.js` (`veCv`), `b-3-lop.css` dòng 1–24 · màn 6 `b-1-ho-so.js` (`khoiCl`, `tang`) · `b-0-chung.js` (`viecKhac`) · bảng tra màn 12 `c-12-bang.js`.

**Đã thử trên bản chép thật** (87 lớp đang học có GVCN, 26/12; số dòng dưới đây tính ở `gop-39-l1`, tìm theo tên hàm)

| Hỏi | Kết quả |
|---|---|
| Có cách nào cho GVCN thấy cả lớp mà không viết luật mới | Có: dựng danh sách bằng **góc nhìn GĐCN của đúng chi nhánh lớp** (Việc 1), rồi lọc đúng lớp. So với góc nhìn Head: 1.042 việc giống hệt, không thiếu, không thừa, cùng người làm. Việc của chính GVCN: 276 = 276 |
| Việc tự giao của Head có lộ không | Không. Nếu nạp thẳng tài khoản Head thì **có lộ**, nên cấm cách đó |
| Góc nhìn này có làm GVCN "làm thay" được không | Cờ `lamThay` bị bật sai ở Case, PA, Báo cáo PH, việc tay. Phải tính lại bằng tài khoản thật: chỉ còn Nhập điểm, đúng quyền đang có |
| GVCN bấm việc người khác có bị chặn không | Không. Thử mọi việc có khối Phụ trách, Hạn của các lớp do GV thuần chủ nhiệm: 280 lần mở, 0 lần bị từ chối |

## 2. Ai thấy việc của ai

| Vai | Hồ sơ Lớp | Hồ sơ HV | Nay |
|---|---|---|---|
| GVCN của lớp | Cả lớp, "Của bạn" trước | Mọi việc của HV, chia Của bạn · GV bộ môn · TVV · Head · Xếp lịch · GĐCN | Lớp chỉ việc mình; HV thiếu họp, tình hình, việc tay, ô điểm của người khác |
| GV bộ môn | Việc mình | Việc mình | HV đang thấy cả người khác, kể cả việc PH của TVV (N473): **bỏ** |
| TVV, BPXL | Việc mình | Việc mình. BPXL không Case, PA, Ý thức, bậc | Gần như vậy |
| Head, GĐCN, Quản trị | Cả lớp, một loạt theo hạn | Mọi việc | Máy chủ đã tính việc cả lớp rồi bỏ đi |
| CX | Việc mình + SOS, vi phạm, tình hình, PH | Như bên trái, không bốn mục Case | Lớp trống; HV thấy cả Case |
| Lead TVV | Việc mình + TVV trong nhóm | Như bên trái | Lớp trống |
| Admin | Như nay | Như nay | [câu ⑤] |

Việc tự giao của người khác không ra ở đâu, cả số đếm, số quá hạn, số trong ô lọc, dải thu gọn.

## 3. Bảng tệp

| Tệp | Làm gì |
|---|---|
| **Thêm** `server/src/worklist/thayViec.ts` | Ai thấy việc của ai, góc nhìn GVCN |
| `server/src/worklist/xemViec.ts` | Tách câu đọc quyền Quản lý của `nhinNhuQl` để dùng chung |
| `server/src/classes/viecTheoEm.ts` | Trả thêm `cot`; thêm `viecXongCuaLop` |
| `server/src/students/viecHocVien.ts`, `worklist/mywork.ts` (`viecNhapDiemCuaEm`) | Việc của người khác cho GVCN, lãnh đạo; bỏ với GV bộ môn |
| `server/src/classes/daiChuyenLop.ts`, `shared/domain/chuyenLop.ts` | Từng kỹ năng đã bàn giao hay chưa |
| `server/src/routes/index.ts` | Đường `GET /classes/:id/viec-da-xong` |
| **Thêm** `shared/domain/khoiCongViec.ts` | Chia nhóm, lọc, đếm, cắt "Xem thêm" (hàm thuần) |
| **Thêm** `web/src/modules/classes/CotViecLop.tsx`; xoá `ThanhViecLop` (giữ `useViecLop`) | Cột trái |
| `web/src/modules/classes/{ClassOverviewPage,DauTrangLop}.tsx` | Đặt cột, bỏ dải chip |
| `web/src/modules/students/hoSo/CanChuY.tsx`, `StudentDetailPage.tsx`, `DauHoSo.tsx`, `classes/DaiChuyenLop.tsx` | Khối "Công việc", thẻ chuyển lớp |
| **Thêm** `web/src/modules/congViec/ViecKhacHv.tsx`; `KhungViecChung.tsx` (`BocThan`), `PanelViec.tsx`, `CongViecPage` | "Việc khác với HV này · n" |
| `web/src/index.css`, `shared/huongDan/*.ts`, **thêm** `shared/i18n/en/dot41c.ts` | Dáng, hướng dẫn, bản Anh |
| **Thêm** `server/src/tests/prDot41c.tests.ts` (đăng ký cuối `run.ts`), sửa trần ở `tocDoDuong.ts` | Phép kiểm |

## 4. Các việc

**KIỂM** = `npm run build:server && PISA_CHI_TEP=prDot41c node dist-server/server/src/tests/run.js`: đỏ trước đúng tên phép, xanh là "0 KHÔNG ĐẠT", mã thoát 0. Đổi web thì thêm `npx tsc -p tsconfig.web.json --noEmit`.

### Việc 1 · Một hàm "thấy việc của ai"
- [ ] **Hàm** (`thayViec.ts`):
  `type MucThay = 'het' | 'cx' | 'doi' | 'toi'`
  `mucThayViec(p: Principal, lop: { id: number; branchId: number | null } | null): MucThay`: Lead TVV (`laLeadTvv`) → `'doi'`; CX (`coVaiCx`) → `'cx'`; `phamViXemViec(p) === 'het'` → `'het'`; GVCN hiệu lực của đúng lớp (`isCoreTeacherOf(p, lop.id, homNay)`) → `'het'`; còn lại `'toi'`. Tài khoản nhiều vai lấy mức rộng nhất theo thứ tự het, cx, doi, toi.
  `nhinCaLop(p: Principal, branchId: number): Principal`: giữ `userId`, thêm vai `manager` và một grant `{ roleKey: 'manager', vaiThat: 'branch_director', branchId, permissions: quyền Quản lý }`. Chú thích đầu hàm: **chỉ để đọc danh sách việc của một lớp, một HV; không đưa vào đường ghi, không tính `lamThay`, không trả ra ngoài mà chưa lọc.**
  `NHOM_VIEC_CX: ReadonlySet<WorkGroupKey>` = `phoi_hop_sos`, `meeting_xep_lich`, `meeting_ket_qua`, `yt_xu_ly`, `yt_tra_lai`, `khai_bac`, `yt_hoi_tinh_hinh`, `bao_ph_yt`, `phoi_hop_tvv`, `phoi_hop`.
- [ ] **Vì sao `branch_director`, không phải `manager`:** `giuViecQl` hỏi `laVaiThat(g, 'manager')`. Để `manager` thì việc của Head thành "của bạn" với GVCN.
- [ ] **Phép đỏ** `41c-1a`: GVCN lớp A: lớp A `'het'`, lớp B cùng chi nhánh `'toi'`; GVCN hết hiệu lực hôm qua `'toi'`; GV bộ môn, TVV, BPXL `'toi'`; Head, GĐCN, Quản trị `'het'`; CX `'cx'`; Lead TVV `'doi'`; GV được cấp riêng `score.override` vẫn `'toi'`.
- [ ] KIỂM xanh. Commit `41c: một hàm ai thấy việc của ai`.

### Việc 2 · Hồ sơ Lớp trả đủ việc cả lớp
- [ ] `viecTheoEmCuaLop` thêm trường `cot?: ViecEmLop[]` (có khi mức khác `'toi'`), các trường cũ giữ nguyên nghĩa và giá trị. Một lần `myWork` cho mỗi người xem, không lần thứ hai:
  - `'het'` là lãnh đạo: dùng luôn lần `nguoi: 'tat-ca'` đang chạy.
  - `'het'` nhờ là GVCN: `myWork(nhinCaLop(p, branchId), { ...f, nguoi: 'tat-ca' })`; `cuaToi`, `dongToi` = dòng `mine`.
  - `'cx'`: `{ ...f, nguoi: 'tat-ca', chiNhom: NHOM_VIEC_CX }`; việc của mình ở vai khác vẫn giữ. `'doi'`: `chiNhom: NHOM_VIEC_TVV`, chỉ giữ dòng `mine` hoặc `ownerId` thuộc `nguoiPhamViViec(p, 'gv')`.
- [ ] **Dòng vào `cot`:** việc của HV đang học lớp, gắn lớp này hoặc không gắn lớp; **và** mọi việc cấp lớp `classId === classId`, cả của người khác, cả "Chốt lộ trình". Bỏ chấm Speaking chéo (`laViecChamCheo`). `myWork` với `chiLop` vẫn trả việc giao và họp của lớp khác trong chi nhánh, nên **bắt buộc lọc lại lớp**.
- [ ] Bàn giao, Nhận thông tin hiện ở cả lớp cũ và lớp mới (màn 12): dòng của lớp kia nhận bằng `lenhId` / lớp đích đã có trên dòng. Không có sẵn thì chỉ hiện ở lớp của dòng và ghi [XM], không thêm câu.
- [ ] `lamThay` trong `cot` gán lại: `it.lamThay = !it.mine && lamThayCua(p, cot)(it)` với `p` thật. `cot` giữ `emIds` (khung Bổ sung hồ sơ cần; `gon()` nay cắt mất, nên TVV bấm chip Hồ sơ có thể ra khung không HV nào: đọc mã thấy vậy, chưa bấm thử).
- [ ] **Phép đỏ** `41c-2a` **việc tự giao:** lớp có ba việc tay: Head tự giao, GVCN giao cho Head, GVCN tự giao. `cot` của GVCN có đúng hai việc sau; GV bộ môn không `cot`; đổi người xem sang Head thì thấy việc tự giao của Head, không thấy của GVCN. `JSON.stringify` cả gói trả cho GVCN không chứa tên việc của Head.
- [ ] **Phép đỏ** `41c-2b`: mọi lớp demo, GVCN: khoá các dòng `mine` trong `cot` (trừ chấm chéo) = khoá `mine` của `myWork(p, f)`; khoá `cot` bỏ việc tự giao = khoá `cot` của GĐCN chi nhánh đó.
- [ ] **Phép đỏ** `41c-2c`: GVCN, dòng Case, PA, Báo cáo PH, việc tay của người khác `lamThay !== true`; gọi thẳng đường ghi của một dòng như vậy vẫn 403. GVCN lớp A gọi lớp B mình chỉ dạy một môn: không có `cot`. Lớp không dạy: 403 như cũ.
- [ ] **Phép đỏ** `41c-2d`: CX không có dòng nào của nhóm Case; Lead TVV có việc của TVV cùng nhóm, không có của TVV chi nhánh khác; TVV, BPXL không có `cot`, gói BPXL không chứa `caseId`, `level`, chữ bậc.
- [ ] KIỂM xanh, chạy lại `PISA_CHI_TEP=prLop1Lop,prViecDungVai,prSoLieu2511,prHvLopViec,prAuSoQl`. Phép nào khoá luật cũ "GVCN chỉ việc mình" thì sửa kèm ghi chú 41c. Commit `41c: Hồ sơ Lớp trả việc cả lớp theo vai`.

### Việc 3 · Hồ sơ HV theo cùng luật
- [ ] `viecCuaHocVien`: gọi `mucThayViec` với lớp HV đang học. `'toi'` → `nguoiKhac = []`. `'cx'` → `nguoiKhac` bỏ `nguyen-nhan`, `de-ra-pa`, `xac-nhan-pa`, `ghi-ket-qua`, `mini-test`, `cho-duyet`, `nhap-diem`. `'doi'` → chỉ người trong nhóm. Lọc ở máy chủ, trước khi trả.
- [ ] `nguonViec`: `gvXem` chỉ còn khi là GVCN của HV (GV bộ môn đỡ một câu). Mức `'het'`: `giao` và `tinhHinh` đọc bằng `nhinCaLop` với `tatCa: true` (Head, GĐCN, Quản trị dùng chính mình); `viecNhapDiemCuaEm` thêm tham số `tatCa?: boolean` đọc `pendingDetail`, người chấm theo `giu(...)` như khối "Của GV" của `myWork`.
- [ ] **Bẫy:** vòng `for (const v of … nguon.giao())` đang gán cứng `nguoiId: p.userId`. Phải thành `v.mine ? p.userId : v.ownerId`, không thì mọi buổi họp thành "của bạn".
- [ ] `ViecHocVien` thêm `tang: 'ban' | 'gv' | 'tvv' | 'head' | 'xep-lich' | 'gdcn'`, tính từ `cuaBan`, `loai` và khoá việc: `meeting_xep_lich` → xep-lich · `meeting_ket_qua` → gdcn · bao-ph-yt, phoi-hop-tvv, bo-sung, buoc-tiep, thi-that → tvv · cho-duyet → head · còn lại → gv.
- [ ] **Phép đỏ** `41c-3a`: một HV có Case của GV bộ môn, việc PH của TVV, buổi họp chờ xếp lịch, việc tay Head tự giao gắn HV. GV bộ môn khác: `cuaBan` như trước, `nguoiKhac.length === 0`. GVCN: đủ ba việc đầu, `tang` lần lượt gv, tvv, xep-lich, không có việc tự giao. TVV: chỉ việc PH. CX: không có dòng Case.
- [ ] **Phép đỏ** `41c-3b` hai hồ sơ khớp nhau: với mọi HV của lớp demo, GVCN và Head, khoá việc của HV ở `cot` = khoá ở `viec` Hồ sơ HV (trừ việc cấp lớp, `cho-duyet`, dòng gộp Bổ sung hồ sơ so theo HV).
- [ ] KIỂM xanh, chạy lại `PISA_CHI_TEP=hoSoHocVien,prViecCuaToi,prN91,prVaiMoi,prHangMuc,prN282,prYtBaoPh,prCxBpxl`. Commit `41c: Hồ sơ HV, ai thấy việc của ai`.

### Việc 4 · Việc đã xong của lớp, 4 tuần
- [ ] **Hàm** `viecXongCuaLop(p: Principal, classId: number): { ds: ViecXong[] }`: `require_` như `viecTheoEmCuaLop`; `viecXongCua(x, { tu: hôm nay − 28, den: hôm nay }, ai)`, giữ dòng đúng lớp, bỏ `tuGiao` của người khác. `'het'` / `'cx'`: `ai` = mình + `nguoiPhamViViec(x, 'tat-ca')` với `x` là `nhinCaLop` khi là GVCN; `'doi'`: + `nguoiPhamViViec(p, 'gv')`; `'toi'`: chỉ mình. CX lọc `NHOM_VIEC_CX`.
- [ ] Đường `GET /classes/:id/viec-da-xong`, chỉ gọi khi tắt "Chưa làm".
- [ ] **Phép đỏ** `41c-4`: việc xong 27 ngày trước có, 29 ngày không; việc Head tự giao đã xong không có ở GVCN; GV bộ môn chỉ việc mình; lớp ngoài phạm vi 403.
- [ ] KIỂM xanh. Commit `41c: việc đã xong của lớp trong 4 tuần`. Đo mục 7, mở PR 1.

### Việc 5 · Luật bày của khối (hàm thuần)
- [ ] **Hàm** (`khoiCongViec.ts`):
  `chiaKhoi<T>(ds: readonly T[], o: { haiNhom: boolean; het: boolean; xong?: readonly T[] }): { nhom: { ten: '' | 'Của bạn' | 'Người khác' | 'Đã xong'; so: number; hien: T[] }[]; conLai: number }`: hiện 5 · 3 · 2, một nhóm thì 8; nhóm thiếu thì phần dư nhường nhóm sau tới tổng 8.
  `locKhoi<T>(ds: readonly T[], o: { hangMuc: NhomViec | ''; nguoi: number | null }): T[]` · `oLocKhoi(ds, o)`: số của ô này tính theo ô kia đang chọn; "Bạn" đứng đầu, mục 0 việc thì ẩn trừ mục đang chọn.
  Hạng mục = `tabCuaViec` của 39a-1. Số = `donViDem` (HV × việc, N409). Dòng = `gopDeHien` của 39a-2 sau `longViecConSos`. Thứ tự = `soSanhHanLop`.
- [ ] **Phép đỏ** `41c-5`: 12 việc của bạn, 9 người khác: hiện 5 và 3, `conLai === 13`. 2 của bạn, 9 người khác: 2 và 6. 11 việc một nhóm: 8, `conLai === 3`. Việc "3 HV" đếm 3 ở đầu cột, ở ô lọc, ở nhóm. Lọc một người thì thôi chia "Của bạn / Người khác".
- [ ] KIỂM xanh. Commit `41c: luật bày khối Công việc`.

### Việc 6 · Cột trái ở Hồ sơ Lớp
- [ ] `CotViecLop({ lop, onDoi })` đặt trước vùng tab, dưới hàng tab, có ở **mọi tab**. Lưới 304 px, thu còn 48 px, khoảng cách 16; cột dính khi cuộn. Bảng bên phải tự cuộn ngang, trang không cuộn ngang ở 1280.
- [ ] **Nguồn:** GV không chủ nhiệm lớp này giữ `useViecLop` (0 lời gọi). GVCN và vai khác đọc `cot` từ phần `viecCuaToi` của `/classes/:id/ho-so`: ở chỗ gộp sau `/overview` (`ClassOverviewPage` ~200) thêm GVCN của lớp, nên không thêm lời gọi. `useViecLop`, số trên tab, bảng Ý thức giữ như cũ.
- [ ] **Đầu cột** "Công việc · n · n quá hạn", bấm để thu. **Hàng lọc:** Hạng mục, Người phụ trách (ẩn với GV bộ môn, TVV, BPXL), dưới là công tắc "Chưa làm" bật sẵn, nhãn trái, công tắc phải (N495 ⑤). Dùng `OChonThuong`. Tắt "Chưa làm": thêm nhóm "Đã xong", mỗi dòng "✓ ngày".
- [ ] **Mỗi việc hai dòng:** tên việc (`tenViecDu`) + hạn (`ChipHan`); HV hoặc "n HV" có mũi tên + ô kỹ năng + người làm chữ nhạt (việc của mình không ghi). "n HV" bấm mở ra từng HV. Chấm Test mỗi tuần một dòng "n bài". Việc chờ duyệt ghi "Chờ Head duyệt".
- [ ] **Bấm:** mở `PanelViec` tại chỗ, có "i / n", "Việc tiếp ›" như dải cũ, `PanelViec60` giữ. Riêng Chấm Test của mình đi `moSangTest` sang trang Test đúng lớp, tuần. Lưu xong tải lại phần việc, không tải lại cả trang.
- [ ] **Nhớ thu / mở:** `localStorage` `pisa.lop.cv.u{id}`, giá trị `'thu'`; không có hoặc bị chặn thì mở. Chỉ đổi khi người dùng bấm: đổi tab, mở việc, đổi lớp, tải lại không tự thu. Không dùng `useThuCot` (tự thu khi mở việc). Ô lọc giữ khi đổi tab, về mặc định khi sang lớp khác.
- [ ] Không việc nào (kể cả đã xong đang xem): bỏ cột, vùng tab hết bề ngang. Lỗi tải: một dòng + "Thử lại". Đang tải: khung giữ chỗ đúng 304 px, trang không giật.
- [ ] Bỏ `ThanhViecLop` khỏi `DauTrangLop`; `chipViecLop` của Công việc giữ. `DaiLopChuyen` để nguyên, 42b làm.
- [ ] **Phép đỏ** `41c-6` (đọc nguồn): `ClassOverviewPage` không còn `ThanhViecLop`; `CotViecLop` không gọi `/my-work`; khoá nhớ chỉ ghi trong hàm bấm. tsc sạch, `kiem.mjs --tu 1280 --bo 63,19` sạch, ảnh 1440, 1280, 1920, sáng tối: GVCN, GV bộ môn, Head; cột mở và thu, ở tab Học viên và Phân tích. Commit `41c: cột Công việc ở Hồ sơ Lớp`.

### Việc 7 · Khối "Công việc" ở Hồ sơ HV
- [ ] `CanChuY` đổi tên hiện thành "Công việc n", hiện 5, "Xem thêm n". GVCN: chia theo `tang`, vạch giữa các tầng, tên nhóm ở dòng phụ. Vai khác: một loạt theo hạn. Tên việc `tenViecDu`, có hạn, người làm.
- [ ] **Thẻ chuyển lớp đứng đầu**, nền `--accent-soft`: "Bàn giao chuyển lớp" + hạn, lớp cũ → lớp mới, tuần, từng kỹ năng đã có / chờ; bấm mở khung Bàn giao đúng vai (`ban-giao`, `ban-giao-mon`, `doc-ban-giao`); xong thì "✓ Đã bàn giao". Dữ liệu: `DaiHocVien.banGiao` thêm `mon: { ngan: string; xong: boolean }[]` từ `mons`, `daGhi` đã có (0 câu). Việc bàn giao trong danh sách không lặp lại thẻ.
- [ ] Dải `DaiHocVienChuyen` giữ hướng chuyển, Đổi ngày, Huỷ quyết định, Hoàn tác, câu lỗi; bỏ phần bàn giao và hai nút bàn giao đã sang thẻ.
- [ ] Giữ: dòng Bước tiếp (chọn, xem lại, "Chờ … chọn"), nút Không thi, Nhận xét cuối (`thay`) khi khối trống, "i / n", "Việc tiếp ›". Dòng "Case còn mở" không có việc: bỏ khỏi khối [câu ④].
- [ ] **Phép đỏ** `41c-7`: `daiHocVien` của HV có phiếu 4 kỹ năng, 2 đã ghi: `mon.filter(x => x.xong).length === 2`, bằng `daGhi`; số câu SQL không đổi. tsc sạch, ảnh như Việc 6, thêm HV đang chuyển lớp, HV không có việc. Commit `41c: khối Công việc ở Hồ sơ HV`.

### Việc 8 · "Việc khác với HV này · n", chốt phiếu
- [ ] `ViecCungHv = createContext<{ ds: readonly WorkItem[]; mo: (it: WorkItem) => void } | null>(null)`; `ViecKhacHv({ it })` vẽ khối gập ở cuối khung, qua `BocThan` thêm `cuoi?: ReactNode` (một chỗ, mọi khung việc đều có). Dòng: việc · người ("Bạn") · hạn.
- [ ] **Hàm** (`khoiCongViec.ts`) `viecKhacCua<T>(ds: readonly T[], dang: T): T[]`: cùng `studentId`, bỏ chính việc đang mở; ở khung tuyến SOS bỏ việc đã là bước của tuyến; việc nhiều HV hoặc không HV → `[]`. Rỗng thì không vẽ.
- [ ] **Nguồn:** danh sách trang đã nạp (cột lớp, khối HV, danh sách Công việc). Không gọi thêm [câu ②]. Bấm: đổi khung tại chỗ, có "Quay lại" (`QuayLaiPanel`); chữ đang gõ dở giữ theo `NhapViec`. Đóng một việc không đóng việc khác.
- [ ] **Phép đỏ** `41c-8`: HV có 4 việc, mở việc 1 → 3 dòng, không có khoá việc 1; dòng "3 HV" → `[]`; việc của HV khác không lọt; GV bộ môn chỉ thấy việc mình.
- [ ] Hướng dẫn `gv.ts`, `ql.ts`, `tvv.ts`, `cx.ts`: "Việc cần làm" (lớp), "Cần chú ý" (HV) → "Công việc"; bản Anh. Bản chép thật (K22): chạy lại hai phép so ở mục 1, ghi số.
- [ ] Gộp main, `npm run check` một lần, `/code-review high`, `/ponytail-review`. `khop-khac.md`, `ban-giao-41c.md` có "Để bấm thử cuối". Commit `41c: việc khác với HV này`. Mở PR 2.

## 5. Thao tác cũ → mới

| Thao tác cũ | Mới |
|---|---|
| Lớp: chip Học thuật, Ý thức, Hồ sơ, Vận hành mở việc đầu | Ô lọc Hạng mục, bấm thẳng việc muốn làm |
| Lớp: "i / n", "Việc tiếp ›" | Giữ, đi theo danh sách đang lọc |
| Lớp: số việc quá hạn đầu trang, số trên tab, tô thẻ kỹ năng quá hạn | Giữ |
| HV: bấm dòng hoặc nút mở khung việc; nút "Xem" ở việc người khác | Giữ với vai còn thấy việc đó |
| HV: GV bộ môn xem việc PH của TVV ở khối này (N473) | Xem ở tuyến và tab SOS, như nay vẫn có |
| HV: "Mở Case" ở dòng Case còn mở | Cột Case của bảng kỹ năng, tab Học thuật |
| HV: Bàn giao, Bàn giao môn, Đọc bàn giao ở dải | Bấm thẻ đầu khối |
| HV: Đổi ngày, Huỷ quyết định, Hoàn tác chuyển lớp; Không thi; Chọn bước tiếp; Nhận xét cuối | Giữ |

## 6. Năm chỗ dễ sai

1. Dựng danh sách bằng tài khoản Head cho nhanh → lộ việc Head tự giao. → `41c-2a`, `41c-4`.
2. Góc nhìn cả lớp bật nhầm `lamThay`, GVCN thấy form của người khác rồi lưu bị 403. → `41c-2c`.
3. Giấu ở web mà gói trả về vẫn có việc người khác, hoặc số đếm lộ ra. → `41c-2a`, `41c-2d`, `41c-3a` soi thẳng gói trả về.
4. Quên lọc lại lớp: họp và việc giao của lớp khác trong chi nhánh lọt vào cột. → `41c-2b`; mỗi dòng `classId === classId` hoặc HV thuộc lớp.
5. Cột tự thu khi mở việc hoặc đổi tab, hay số ở đầu cột khác tổng các nhóm. → `41c-5`, `41c-6`, bấm một lượt đủ mọi tab khi chụp ảnh.

## 7. Tốc độ + compute

Đo trên bản chép thật, một lần mở lớp (câu SQL giữa / cao nhất · dòng trả về):

| Người xem | Nay | Sau |
|---|---|---|
| Head | 91 / 95 · 4.500 | Không đổi, 0 câu thêm |
| GVCN | 0 ở máy chủ (web dựng từ `/my-work` đã nạp) | 88 / 96 · khoảng 3.700 |
| GV bộ môn, TVV | như nay | Không đổi |
| CX | không dựng việc | 36 / 42 · 750 (không lọc nhóm thì 92 / 101, vượt trần 100) |
| Lead TVV | không dựng việc | 29 / 29 · 620 (không lọc nhóm thì 88 / 91) |
| Hồ sơ HV, GVCN | 62 / 82 | thêm 3 đến 4 câu, cộng phần ô điểm người khác |

- Lọc nhóm ở CX, Lead TVV đã so với bản đủ rồi lọc: 211 việc, không thiếu, không thừa.
- **GVCN là phần tốn thêm thật** của phiếu này: mỗi lần mở lớp mình chủ nhiệm. Giữ bản đã nạp 5 phút như các đường khác; đổi tab, thu / mở cột không gọi lại.
- Không thêm lời gọi mạng khi mở trang. "Đã xong" gọi riêng khi tắt công tắc: 31 đến 33 câu, 7.000 đến 13.000 dòng, không đưa vào lượt tải đầu.
- `tocDoDuong.ts`: `GVCN` ở `/classes/{lopFT}/ho-so?phan=viecCuaToi,…` (58) và `viec-theo-em?chi=toi` (49), `CX` (21): đo trên demo rồi đặt đo + 10, trần dòng đo × 1,3, mỗi số một câu lý do; không số nào quá 100. Thêm trần cho `/classes/{lopFT}/viec-da-xong`. `/students/{hv}` giữ trần.
- Đo dòng đọc Turso trước / sau bằng `scripts/do-doc/` (N502), dán vào mô tả PR 1.

## 8. Câu cần PTA quyết

| # | Câu | Khuyến nghị; khi chưa có trả lời thì làm theo |
|---|---|---|
| ① | Phiếu ghi "một API cho cả hai hồ sơ". Trên mã, việc của HV đã nằm sẵn trong gói Hồ sơ HV, dựng từ dữ liệu trang đã đọc. Gộp một API? | Không. Hai nguồn, một luật thấy việc, có phép `41c-3b` khoá cho khớp. Gộp thì mỗi lần mở HV tốn thêm khoảng 90 câu |
| ② | "Việc khác với HV này" khi mở từ trang Công việc: GVCN chỉ có sẵn việc của mình. Gọi thêm để thấy cả việc người khác? | Không gọi thêm: ở Công việc hiện việc đã nạp, ở hai hồ sơ hiện đủ. Gọi thêm là gần 90 câu mỗi lần GVCN mở một việc |
| ③ | Việc tay có gắn HV: màn 12 ghi người làm, người giao, người theo dõi. GVCN, lãnh đạo có thấy không? | Có, trừ việc tự giao, vì luật nói GVCN và lãnh đạo thấy hết. Người giao, người theo dõi vai khác xem ở Đang theo dõi |
| ④ | Dòng "Case còn mở" chưa tới kỳ làm: khung bỏ khỏi khối. Bỏ? | Bỏ: khối này là việc phải làm, Case đã ở bảng kỹ năng ngay dưới |
| ⑤ | Admin: khung không nói rõ. Mở việc cả lớp cho Admin? | Giữ như nay ở cả hai hồ sơ, không nới quyền |

**PTA 26/12:** mọi câu theo khuyến nghị. Hai PR: PR 1 đổi quyền xem, chạy `/security-review`.

## 9. Lời giao

```text
Bạn làm phiếu 41c của Đợt 41 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt. Chủ SP đang đi vắng: đừng hỏi, chỗ chưa rõ ghi [XM] rồi làm tiếp.

1. `git fetch`, tạo nhánh `claude/dot-41c-khoi-cong-viec` từ `origin/main`. Kiểm trên `origin/main` đã có 39a-2, 39a-3 (`shared/domain/tenViecDu.ts`, `moSangTest`) và 40b (`TangViPham.tsx`). Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3 và phiếu 41c; rồi `docs/superpowers/specs/2026-12-26-sau-v75/41c-khoi-cong-viec.md`, dòng "PTA" ở cuối mục 8 nếu có thì thắng khuyến nghị. Không làm phần khác.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, màn 6, 8, 12. Khung quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Hết Việc 4 mở PR 1 NHÁP (máy chủ, quyền), làm tiếp Việc 5 đến 8 trên nhánh xếp chồng `claude/dot-41c-giao-dien`. Mỗi PR: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `ban-giao-41c.md` (có mục "Để bấm thử cuối") và `khop-khac.md` cùng thư mục; push, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh, không ghi tên thật HV, GV. Commit và PR không có dòng ghi công.
```
