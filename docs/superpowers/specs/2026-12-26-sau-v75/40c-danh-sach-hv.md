# 40c · Danh sách Học Viên, trang đầu của GV

> Phiên code: dùng `superpowers:subagent-driven-development` hoặc `superpowers:executing-plans`, làm từng việc, đánh dấu ô `- [ ]`. Đọc kèm: `ke-hoach.md` mục 3 và 40c · N493 mục 1, N494 mục 9 ②, N495 ①②③, N496 ⑬, N497 ①, N499 ②, N502, N506 ①②③, N200 ở `plan.md` · `../2026-12-26-gop-y-v75/`: `lan-1.md` A, `lan-2.md` A, `lan-3.md` A, `lan-4.md` "Ghi cho phiếu 40c", `lan-5.md` mục 1 · `DESIGN.md` T1 đến T7 · `../2026-12-26-giam-doc-turso/ke-hoach.md` mục 5.

## 1. Đích

GV mở app thấy ngay danh sách lớp của mình, mọi lớp đang gập; mở một lớp là thấy HV nào có việc của mình, bấm là làm tại chỗ. HV thi xong thì nhập điểm và chọn bước tiếp trong một khung, lưu một lần.

**Cách làm:** nâng cấp trang đang có, không dựng trang mới. Lọc, đếm, chia trang là hàm thuần ở `shared/` để kiểm được; web chỉ vẽ. Khung Nhập KQ nâng từ `PanelSauThi`, dùng lại `useThiThat` và `useLoTrinhMoi`, không có khung thứ ba. Giao việc dùng lại `tuyenLe`.

| | 40c-1 | 40c-2 |
|---|---|---|
| Nhánh | `claude/dot-40c-1-danh-sach` | `claude/dot-40c-2-lich-thi`, cắt từ main sau 40c-1 |
| Việc | 1 đến 6: bảng, cột ô tích, Đang SOS, trang đầu GV | 7 đến 11: Lịch thi theo tháng, Nhập KQ, GVCN chọn bước tiếp, Giao việc |
| Quyền | không đổi | **có** (N499 ②): `/security-review` |

- **Model:** Opus 5.6 · high. **Phương án B:** Sonnet 5.6 · xhigh. **Migrate:** không (`tasks.tuyen_loai` là chữ tự do, thêm loại không cần sửa bảng).
- **Phải vào main trước:** 39a-2 (khung 720, `demChamTestCua`, đổi mũi mở ở `DanhSachHvLop.tsx`), 39a-3 (tên việc), 39g (T6, T7).
- **Không chạy cùng lúc:** 39c, 40a (`.o-cn` ở `index.css`); 41b, 41c, 42a, 42c, 42e và phiếu nào đụng `StudentsPage`, `PanelSauThi`, `buocTiep.ts`, `tuyenLe.ts`, `phoiHop.ts`.
- **Khung:** màn 1, `thiet-ke/v75/y/c-1-ds.js`, `c-1-sos.js`, `c-1-lich.js` (`A.VE.thi` = Nhập KQ, `phuLich` = dòng mở), `c-1-ds.css`. **Không chép hai chỗ:** đoạn cuối `c-1-ds.js` tự mở lớp đầu (trái N506 ③); ô Bảng điểm đính kèm (câu ②). Khung "việc vừa sinh" (`viecVuaGiao`) là của 42e.

## 2. Bảng tệp

| Tệp | Làm gì |
|---|---|
| **Thêm** `shared/domain/locDanhSach.ts` (xuất ở `index.ts`) | Ô tích, đọc link cũ, khoá tháng |
| `shared/domain/{hocVienLop,lichThiOv15f,phanTrang,dieuHuong}.ts` | Trường dòng HV, xếp theo tháng, cỡ trang 20 / 50, cờ trang đầu |
| `server/src/classes/{hocVienLop,dongHocVien,hocVienSos}.ts`, `server/src/yThuc/phoiHop.ts` | Ngày sinh, đầu vào, Ý thức đang xử lý, Phối hợp n/m |
| `server/src/platform/nav.ts` | `trangDauDs` |
| `server/src/loTrinh/{buocTiep,thiThat}.ts`, `server/src/worklist/{tuyenLe,tuyenChinh}.ts`, `server/src/students/students.ts`, `server/src/routes/index.ts` | GVCN chọn bước tiếp, Giao việc ba hướng, dữ liệu form khi chưa có KQ |
| `web/src/modules/students/{StudentsPage,DanhSachHvLop,GocLichThi,HangLichThi,MoRongSos,PanelLoTrinhMoi}.tsx`, `hoSo/useThiThat.ts`, `hoSo/KhungThiThat.tsx` | Vẽ |
| **Thêm** `web/src/modules/students/CotLoc.tsx` | Cột ô tích, dùng cho ba trang con |
| `web/src/modules/{congViec/PanelSauThi,worklist/OverviewPage}.tsx`, `web/src/ui/PhanTrang.tsx`, `web/src/index.css` | Khung Nhập KQ, trang đầu, chia trang, cột |
| **Thêm** `server/src/tests/{prDot40c1,prDot40c2}.tests.ts` (đăng ký cuối `run.ts`), `shared/i18n/en/dot40c.ts`; `scripts/do-thang-cot.mjs` | Phép kiểm, bản Anh, đo mở hẹp rồi kéo rộng |

## 3. Các việc

Lệnh chung, gọi là **KIỂM**: `npm run build:server && PISA_CHI_TEP=prDot40c1 node dist-server/server/src/tests/run.js` (40c-2: `prDot40c2`). Đỏ trước là thấy đúng tên phép trong "KHÔNG ĐẠT"; xanh là "0 KHÔNG ĐẠT", mã thoát 0. Đổi web thì thêm `tsc` của web.

### PR 40c-1

#### Việc 1 · Máy chủ: dữ liệu của dòng
- [ ] **Trường** ở dòng `hocVien` của `danhSachHocVienLop` (không đặt trong `HangHv`, vì `HangHv` chỉ có cho HV Fast Track): `ngaySinh: string | null` · `dauVao: number | null` · `target?: { so: number | null; kck: boolean }` · `yThuc?: { bac: string; dang: boolean; hop: … }`. Chuyển `yThuc`, `yThucHop` từ `HangHv` ra đây, HV lớp thường cũng có.
- [ ] **Đầu vào** = `dauVaoCua(h, mt)?.overall`, thêm các cột `baseline_*` còn thiếu vào câu của `docHocVien`. Có `baseline_attempt_id` thì gộp mã bài đó vào lần gọi `diemCuaLuot` sẵn có trong `hangHvFt`, 0 câu thêm.
- [ ] **Ý thức** (`dongHocVien.ts`, `docBaoPhHv`): còn việc xử lý (`canLam`) thì `bac` = bậc sắp lên (`nhanLoaiXuLy(em.keTiep.kind)`), `dang = true`, kể cả HV chưa có bậc. Xử lý xong mà Trao đổi với PH hoặc họp (`meeting_phan.xu_ly_id`, `trang_thai = 'mo'`) còn mở thì bậc mới, `dang` vẫn `true` (`lan-1.md`: nét đứt tới hết tuyến). Phần họp ghép vào câu của `docBaoPhHv`.
- [ ] **Phối hợp:** hàm mới ở `phoiHop.ts` `tienPhoiHop(attemptIds: readonly number[]): Map<number, { xong: number; tong: number }>`, một câu theo `idx_sca_attempt`, đếm bằng `tomTatLuot` (`done` / `active`). `dangSos` gắn `phoiHop` vào `DongSos`; `demSos` không gọi. BPXL không nhận `cases`, `kyNang`, `phoiHop` (khung: BPXL chỉ thấy tên, lớp, mức); `yThuc` đã ẩn sẵn qua `emXemYThuc`.
- [ ] **Phép đỏ** `40c1-1a`: HV có `dob = '2010-05-04'`, `baseline_score = 5.5` → `ngaySinh === '2010-05-04'`, `dauVao === 5.5`; gắn MT0 Overall 6.0 → `dauVao === 6`; chưa có gì → `null`. HV lớp thường có vi phạm vẫn có `yThuc`. Số câu của `danhSachHocVienLop` bằng trước khi sửa.
- [ ] **Phép đỏ** `40c1-1b`: HV đang WL1, đủ 3 vi phạm trong 2 tuần → `bac` là WL2, `dang === true`; xử lý xong, việc báo PH mở → WL2, `true`; báo PH xong, không họp → WL2, `false`. BPXL: không `yThuc`.
- [ ] **Phép đỏ** `40c1-1c`: lượt có 3 bước, xong 1, bỏ 1 → `{ xong: 1, tong: 2 }`; 20 lượt vẫn một câu. BPXL gọi `goc=sos`: chuỗi trả về không có `kyNang`, `cases`, `phoiHop`.
- [ ] KIỂM xanh. Commit `40c: dữ liệu dòng HV, Phối hợp n/m`.

#### Việc 2 · Lọc, chia trang (hàm thuần)
- [ ] `locDanhSach.ts`: `type NhomTich<H> = { k: string; nhan: string; muc: readonly { k: string; nhan: string; co: (h: H) => boolean }[] }` · `khopTich<H>(h: H, nhom: readonly NhomTich<H>[], tich: ReadonlySet<string>): boolean` (cùng nhóm là hoặc, khác nhóm là và, nhóm không tích gì thì bỏ qua) · `demTich<H>(ds: readonly H[], nhom, tich): Map<string, number>` (đếm trên các HV khớp mọi nhóm KHÁC, để số cho biết bấm vào còn bao nhiêu) · `docTich(goc: GocHocVien, get: (k: string) => string | null): Set<string>`.
- [ ] **URL** `tich=a,b` (`-` = bỏ hết). Link cũ đổi nghĩa, không gãy: `qh=1`, `view=qua-han`, `view=can-lam` → `qua-han` · `thi=1` → `thi-thang-nay` · `loc=da-thi`, `view=da-thi` → `cho-kq` · `muc=3|2|1` → mức đó · `muc=23` → `sos3,sos2` · `muc=pa` → `pa-qua` · `locThi=` → ô cùng tên · chip vai (`tam-dung`, `sap-thi`, `thieu_tt`, `cho-buoc-tiep`, `can-chu-y`) → ô cùng tên. Đang SOS, không có tham số: `sos3,sos2,sos1`.
- [ ] **Bộ ô:** Tất cả: Cần chú ý (SOS 3, SOS 2, SOS 1, Ý thức) · Việc của bạn (Có việc, Quá hạn) · Thi thật (Thi tháng này, Thi xong chờ KQ, Chưa có lịch) · Xếp HV (Theo tên, Cần chú ý trước; chọn một, giữ `sx=chu-y`). TVV, CX thêm nhóm "Hồ sơ" gồm các chip vai đang có. Đang SOS: Mức · Phương án (Chưa có PA, PA quá hạn) · Việc của bạn. Lịch thi: Đã chốt · Chưa chốt ngày · Chưa có lịch · Chờ KQ · Có KQ.
- [ ] `usePhanTrang` thêm tham số cuối `tuy?: { co: readonly CoTrang[]; macDinh: CoTrang; khoa: string }`; Đang SOS, Lịch thi dùng `{ co: [20, 50], macDinh: 20, khoa: 'hvl' }`. Chỗ gọi cũ không đổi. Lớp bị cắt dùng `nhomTrenTrang` sẵn có (`tiep`, `tatCa`).
- [ ] **Phép đỏ** `40c1-2a`: tích SOS 3 + SOS 2 + Quá hạn → chỉ HV (SOS 3 hoặc 2) và có việc quá hạn; không tích gì → mọi HV. `40c1-2b`: mỗi link cũ ở trên ra đúng tập ô; `docTich('sos', trống)` có 3 ô; `muc=23` có 2 ô; `tich=-` rỗng. `40c1-2c`: 3 lớp 12, 15, 5 HV, cỡ 20 → trang 1 = 12 + 8, trang 2 = 7 (`tiep`, `tatCa.length === 15`) + 5.
- [ ] KIỂM xanh. Commit `40c: ô tích và chia trang`.

#### Việc 3 · Đầu trang, hàng lọc, cột ô tích
- [ ] **Hàng 1:** tên trang · ô chi nhánh (`oXem`, chỉ khi có từ hai lựa chọn) · bên phải Lưu trữ n › (nút khung nhạt) · Xuất Excel · + Lớp · **+ Thêm học viên** (nút chính, ngoài cùng). TVV: ô này là "HV của tôi ▾" / "Mọi HV {chi nhánh}", ghi vào `tvv=toi` / `tvv=tat-ca`; mặc định như nay.
- [ ] **Tab** (`HangTab`): Tất cả · Đang SOS · Lịch thi · Phân công GV (cờ `coGocPc` như nay): chữ 15 px, nổi bằng độ đậm, gạch chân, nền; số cạnh tên nhỏ, nhạt.
- [ ] **Hàng lọc:** ô tìm · Tất cả / Fast Track / Lớp thường (**mặc định Tất cả:** `khungMuon ?? 'tat-ca'`, chỉ số lớp, `khung=tat-ca` trên URL; link cũ `khung=ft` giữ) · Mọi lớp · Mọi TVV (ẩn khi "HV của tôi") · bên phải Mở tất cả. Bỏ dải chip và khối "Bộ lọc thêm". Link cũ có `lc`, `lk`, `lq`, `ltu` vẫn lọc, hiện một chip "Đang lọc: … ✕" để bỏ.
- [ ] **`CotLoc`** `({ nhom, tich, dem, onTich, thu, onThu })`: ô tích thật (`<input type="checkbox">`), dòng 0 HV ẩn trừ khi đang tích, nút thu thành dải hẹp, nhớ thu / mở theo người ở `localStorage`. Đang tích thì có "Bỏ lọc".
- [ ] **Phép đỏ** `40c1-3` (đọc mã, mẫu `prUiHvLop`): `StudentsPage` không còn `khungMuon ?? 'ft'`; nút chính duy nhất của đầu trang là "+ Thêm học viên"; không còn chuỗi "Bộ lọc thêm"; không có "Chuyển đến", "Chuyển đi".
- [ ] KIỂM xanh, tsc sạch. Commit `40c: đầu trang, hàng lọc, cột ô tích`.

#### Việc 4 · Đầu lớp và bảng Tất cả
- [ ] **`DauLop`:** mã · n HV · GVCN · SOS (`OSosLop`, bấm sang Đang SOS của lớp) · "Chờ duyệt n ›" (chỉ người duyệt) · ⋯. Bỏ số việc, quá hạn, Chấm Test. Chip báo thiếu của lớp (Thiếu GVCN, Thiếu tuần đầu, Xếp lớp) giữ: là thông tin lớp, có link làm việc (K11). ⋯ lớp giữ nguyên mục.
- [ ] **`COT_HV`:** Học viên (ngày sinh cạnh tên; bảng dưới 1000 px thì ẩn) · Đầu vào · Target · Dự kiến thi (`OLich`) · TVV (ẩn khi "HV của tôi") · Ý thức · SOS · Việc của bạn · ⋯. Dòng khoảng 44 px. BPXL không có cột Ý thức. CX không có Công việc: giữ cách ẩn cột Việc như nay (`cotHv`).
- [ ] **`OYThuc`:** màu theo thang ý thức (dùng màu của `ChipBac` ở `yThuc/BangLan.tsx`), `dang` thì viền nét đứt; bấm vẫn mở hộp nhỏ có "Xác nhận xử lý". **`OViecCan`:** chip mở khung tại chỗ (`moViec`), chip thứ hai trở đi gộp "+n", bấm "+n" mở menu các việc.
- [ ] **Mũi mở dòng** (`MuiTenMo`) cạnh tên giữ `DaiEm`: điểm từng môn của MT gần nhất, lộ trình "MT n/m", Case · PA, Trao đổi với PH, mọi việc. Khung không vẽ, giữ theo K11 (câu ③).
- [ ] **Cột không đè chữ:** mỗi cột khai `toiThieu` (px); bề ngang tối thiểu của bảng = tổng, khung bọc `overflow-x: auto`; cột Học viên và Việc của bạn giãn. Chỉ CSS (`minmax`, `min-width`), không đo bằng JS.
- [ ] **Phép đỏ** `40c1-4a` (đọc mã): `COT_HV` đúng thứ tự khoá `ten,vao,target,thi,tvv,y,sos,viec,nut`; BPXL không có `y`. `40c1-4b`: `do-thang-cot.mjs` thêm `HEP=1` (mở ở 360 rồi kéo rộng, mẫu `thiet-ke/v75/de-cot.mjs`); chạy ở 1280, 1440, 1617, 1920, sáng và tối, cho cả ba trang con: 0 ô chồng chữ, 0 cột rộng dưới 8 px. Dán kết quả vào mô tả PR.
- [ ] KIỂM xanh, tsc sạch. Commit `40c: đầu lớp gọn, bảng Tất cả`.

#### Việc 5 · Đang SOS theo lớp
- [ ] Đầu mục là lớp (gập được, mở sẵn), trong lớp mức cao trước rồi tên: giữ cách xếp của `sosRows`. 20 HV một trang, chọn 50, ‹ 1 2 … ›; lớp bị cắt thì đầu mục lặp, ghi "tiếp", số HV vẫn là của cả lớp.
- [ ] **`COT_SOS`:** Học viên · SOS · Kỹ năng yếu · Từ tuần · Overall / kỳ vọng → kỳ vọng MT kế · Case · PA (`trangThaiCase`) · Phối hợp n/m · Việc của bạn. BPXL: Học viên, SOS, Việc của bạn.
- [ ] **Dòng mở** (`MoRongSos`): bảng Case có đầu cột (Kỹ năng · Điểm · Phương án · GV · Bước · Hạn), dưới có **Hồ sơ HV** (nút chính) · Tuyến SOS · + Case (theo `coTheBaoCase`). Bấm dòng Case mở Case như nay. Điểm từng kỹ năng, Kết quả PA đang có vẫn còn.
- [ ] **Phép đỏ** `40c1-5` (đọc mã): thứ tự khoá `COT_SOS`; `MoRongSos` có đúng một `btn-primary` là Hồ sơ HV.
- [ ] KIỂM xanh, tsc sạch. Commit `40c: Đang SOS theo lớp`.

#### Việc 6 · Trang đầu của GV
- [ ] **`navOf`:** thêm `trangDauDs: boolean` = không `overview`, không `hvCuaToi`, không `trangDauTest`, có vai `teacher` và đang có lớp (`p.assignments.some((a) => activeAt(a, demoToday()))`). `OverviewPage`: `if (nav?.trangDauDs) return <Navigate to="/hoc-vien" replace />` (giữ tham số), đặt trước dòng về Công việc. `khuVucHienThi`: có cờ thì thứ tự là Danh sách · Công việc · Test.
- [ ] **Lớp gập hết:** `moSet` nay đã đúng (chỉ mở khi có `mo` hoặc đang tìm); không thêm đường tự mở, kể cả chỉ có một lớp.
- [ ] **Không thêm request:** việc lấy từ `/my-work` badge đã nạp (`useDuongViecCuaToi`); trang chỉ đọc lớp của chính GV (`phamVi=toi`), "Lớp khác" chỉ đọc khi tìm. Tải trước mảnh `StudentsPage` khi `trangDauDs`.
- [ ] **Phép đỏ** `40c1-6a`: `navOf` của GVCN, GV bộ môn, GV Speaking có lớp → `true`, `khuVucHienThi` = `hoc-vien,cong-viec,test`; GV chưa có lớp → `false`, thứ tự `cong-viec,hoc-vien` như cũ; TVV, GV kiêm TVV, BPXL, Head, Admin, CX, QT → `false`, thứ tự không đổi. `40c1-6b` (khoá, đọc mã): `moSet` không có nhánh nào mở khi chỉ có một lớp.
- [ ] **Sửa phép cũ:** `khung.tests.ts` ("GV: 4 khu"), `prOv15d` ("GV: Công việc là trang đầu"), đích `data-hd` của GV ở `prHd` nếu Hướng dẫn nói trang đầu; sửa luôn chữ Hướng dẫn GV.
- [ ] Phép cũ quanh đây: `PISA_CHI_TEP=hocVienLop,prHvl,prHvLopViec,prUiHvLop,prHvLocTvv,prOv12f,prOv13q,prDot25a,prDot10b,prDot18c,prDot20c,prS4f,prKhung,khung,prHk2,prEn,prHd,prOv15d,prGvChuaLop,prBpxl,prCpHvLop,tongQuan`. Đo mục 6. Gộp main, `npm run check` một lần, `/code-review high`, `/ponytail-review`.
- [ ] `khop-khac.md`, `ban-giao-40c-1.md` ("Để bấm thử cuối": GV một lớp, GV nhiều lớp, GV chưa có lớp, TVV hai phạm vi, Head, BPXL). Commit `40c: trang đầu GV là Danh sách`. Mở PR nháp.

### PR 40c-2

#### Việc 7 · Lịch thi theo tháng
- [ ] **Hàm** (`lichThiOv15f.ts`): `thangCuaHang(r): string | null` (tháng của ngày thi, không có thì tháng dự kiến, không có nữa thì `null`) · `nhomTheoThang<T>(rows: readonly T[]): { thang: string | null; ds: T[] }[]` (tháng tăng dần, `null` cuối; trong tháng: có ngày trước, ngày sớm trước, rồi tên). `locThiCua` trả thêm `'chua-lich'` cho `buoc === 'chua-co'`. `xepLichThiTheoLop` hết chỗ gọi thì xoá.
- [ ] **`GocLichThi`:** đầu mục "Tháng 09/2026 · 12 HV", mở sẵn tháng này, tháng khác và "Chưa có lịch" gập; tháng này không có HV thì mở tháng gần nhất có HV. Chia trang chỉ đếm HV của mục đang mở. Giữ khoảng tháng từ → đến, KCK, dòng mở, Không thi, Hoàn tác, HV vừa sửa không biến khỏi ô tích đang chọn (`daHien`).
- [ ] **Cột:** Học viên (lớp ở dòng dưới) · Target · MT gần nhất · SOS · Nơi thi · Lịch thi · KQ · Ghi chú (giãn). Nơi thi, Lịch thi, Ghi chú sửa ngay tại ô; Lịch thi dùng `ONgay kieu="ngay-hoac-thang"` thay hộp dưới dòng. Vẫn gửi `PUT /hoc-vien-lop/lich-thi/:cycleId`: ngày → `ketLuan: 'chot-ngay'`, tháng → `'chuyen-thang'`, xoá trắng → `boLich` (đúng tên ở `KET_LUAN_LICH_THI`). Không gạch chấm chấm.
- [ ] **Đổi tháng:** HV sang mục mới, mục đó mở, trang đổi theo, cuộn tới dòng, dòng có "✓ Đã lưu · Hoàn tác"; Hoàn tác đưa về mục cũ. Tháng mới ngoài khoảng đang xem thì vẫn thấy mục đó tới khi tải lại.
- [ ] **KQ:** đã có KQ → Overall; đã thi chưa KQ → nút **Nhập KQ** (viền màu chính, chữ đậm) nếu nhập được; chưa thi → trống. **`DaiMo`:** các khối có đầu cột riêng, không khối rỗng.
- [ ] **Phép đỏ** `40c2-7`: 5 HV (12/09, 05/09, tháng 9 chưa ngày, tháng 10, chưa lịch) → 3 mục `2026-09`, `2026-10`, `null`, mục đầu theo thứ tự 05/09, 12/09, chưa ngày; `locThiCua` của HV chưa lịch === `'chua-lich'`, tổng năm ô bằng "Tất cả". Sửa `prN108`, `prUiHvLop` UHL (xếp theo lớp) theo N493.
- [ ] KIỂM xanh, tsc sạch. Commit `40c: Lịch thi theo tháng, sửa tại ô`.

#### Việc 8 · GVCN chọn được bước tiếp
- [ ] **Quyền:** xuất `laGvcnLopCuoi(p, cycleId)` ở `thiThat.ts` (không bật `gvLtCu`: GV bộ môn không được). `chonDuoc` = điều kiện cũ **hoặc** `laGvcnLopCuoi(p, c.id)` **hoặc** chính người vừa chọn trong `HOAN_TAC_PHUT` (`buoc_tiep_boi === p.userId` và `ghi.lucChon`, thêm mới), để GVCN chuyển HV sang lớp khác vẫn Hoàn tác được. `nguoiLam`: GVCN nhận quyền tạm như người được giao, phạm vi chi nhánh của HV. Sửa câu `CHI_QL` thêm "GVCN".
- [ ] **KHÔNG nới `coQuyenBuocTiep`, `nhomXuLy`, `quyenTrangThai`:** Lưu trữ, trả lại, gia hạn, chuông dùng chung. `sauThiCuaEm.coTheChon` giữ: việc Chọn bước tiếp vẫn về TVV khi để trống.
- [ ] **Hai đường đọc cho form:** `GET /cycles/:id/lo-trinh-moi/xem-truoc` và `GET /students/:id/hoc-lai/lop-dich` nhận thêm GVCN theo `coTheChonBuocTiep` của lộ trình mới nhất (`moXemCaCn` cho lớp cùng chi nhánh). `lopChoHocLai` gọi từ chỗ khác vẫn kiểm như cũ.
- [ ] **Phép đỏ** `40c2-8a`: GVCN lớp cuối `coTheChonBuocTiep === true`, POST ba hướng 200, DELETE 200, Lớp khác cùng chi nhánh 200, Lớp khác chi nhánh 403. GV bộ môn, GVCN lớp khác, GVCN cũ, BPXL, Admin (HV đang học): 403. `40c2-8b`: GVCN nhập KQ, để trống bước tiếp → TVV có việc Chọn bước tiếp, GVCN không có. `40c2-8c`: GVCN vẫn 403 ở Quay lại học hàng loạt, Học lại từ Lưu trữ, Gia hạn. `40c2-8d`: GVCN chọn Lớp khác ngay, 14 phút sau Hoàn tác được, 16 phút thì 403 hoặc 409.
- [ ] **Sửa phép cũ:** `prN224` (N224-2 và phép có `ten !== 'GVCN'`), `prPr06SauThi` B2-08, `prDot3` Dot3-5.
- [ ] KIỂM xanh. Commit `40c: GVCN chọn được bước tiếp`.

#### Việc 9 · Giao việc cho cả ba hướng
- [ ] **Loại mới** `'hoc_tiep'` ở `LoaiTuyenLe`, `TAO_VIEC_MAC_DINH` (`false`), `TEN` ("Học tiếp"), `NHOM_KHONG_VIEC` (`'bo'`: đã có tin riêng N257), `HANG_MUC` (`'lo-trinh'`). Việc con như Lộ trình mới: Nhận thông tin cho GVCN, BPXL. Khoá = lộ trình.
- [ ] **`chonBuocTiep`** nhận `taoViec` cho cả bốn lựa chọn; chỉ `true` mới giao, thiếu là không (N200).
  - Học tiếp giữ lớp: giao trong `apHocTiep`, nên hẹn tuần sau thì `batDauHenDenHan` mới giao. Lớp khác: đi đường bàn giao như nay.
  - Kết thúc: `tuyenLe('dung_hoc')` = Trao đổi với PH (TVV, không có thì Lead, rồi Head) + Gỡ lịch MT (BPXL). Lớp lấy từ `c.lop_id` TRƯỚC `setStudentStatus` (kết thúc xong là hết ghi danh). Bọc `gomKetThucHoc` + `boChuongKetThuc` để người nhận việc không có hai tin.
  - Có thể quay lại học: `tuyenLeHv('tam_dung')` = Nhận thông tin cho GVCN, BPXL.
  - HV đã ở Lưu trữ, không còn lớp: không giao, ô không hiện.
- [ ] **Hoàn tác:** `hoanTacKetThuc`, `hoanTacTamDung` đã tự dừng tuyến; nhánh `hoc_tiep` của `hoanTac` thêm `dungTuyenLe('hoc_tiep', c.id, 'Hoàn tác Học tiếp', g.viecLuc, p.userId)`.
- [ ] **Sửa một ô của lựa chọn đã lưu** (`sua: true`, cùng hướng, đang có việc): giữ nguyên việc cũ, không dừng rồi giao lại. `hoanTacKetThuc`, `hoanTacTamDung` nhận `o.giuViecLe?: boolean`.
- [ ] **Xem trước:** `GET /cycles/:id/buoc-tiep/viec?chon=hoc_tiep|ket_thuc|tam_dung` → `{ viec: ViecSeGiao[] }` từ `seGiaoTuyenLe`, cùng quyền `chonDuoc`; web chỉ gọi khi tích ô.
- [ ] **Phép đỏ** `40c2-9a`: TVV chọn Học tiếp, `taoViec: true` → 1 việc chính, 2 việc con (GVCN, BPXL), xem trước cùng danh sách; không gửi hoặc `false` → 0 việc. GVCN tự chọn: chỉ còn việc của BPXL. Kết thúc: "Trao đổi với PH" của TVV, "Gỡ lịch MT" của BPXL, mỗi người đúng một tin. `40c2-9b`: hẹn tuần sau → hôm nay 0 việc, `batDauHenDenHan(tuần đó)` → 2 việc, chạy lần hai vẫn 2. `40c2-9c`: Hoàn tác từng hướng → mọi việc con `stopped`, tin chưa đọc đã gỡ. `40c2-9d`: sửa Lý do → số việc, số tin không đổi.
- [ ] KIỂM xanh. Commit `40c: Giao việc ở ba hướng sau thi`.

#### Việc 10 · Form đủ dữ liệu khi chưa có KQ
- [ ] `GET /cycles/:id/buoc-tiep?quyen=1` khi chưa có KQ nay chỉ trả `coTheChon`, nên form không có Target, lớp. Hàm mới `formBuocTiep(p: Principal, cycleId: number)` trả thêm `cycleId, studentId, target, lopNay, route, routeTen, soMt, monDangKy, hocTiepDuoc, nguoiChon` từ một lần `docLoTrinh`; vẫn không có `chon`.
- [ ] `xemTruocLoTrinhMoi` đọc được khi chưa có KQ nếu `chonDuoc`; người khác vẫn 404 như nay. `chonBuocTiep` vẫn đòi có KQ.
- [ ] Hàm chung `targetGoiYSauThi(target: number | null, dat: boolean): number | null` ở `shared` (đạt thì +1.0, trần 9), `targetGoiYSauDat` và web cùng gọi.
- [ ] **Phép đỏ** `40c2-10`: lộ trình LT1, Target 6.5, chưa KQ: GVCN nhận `target` 6.5, `lopNay.id` đúng, `chon` không có; xem trước 200, `routeGoiY === 'LT2'`; GV bộ môn xem trước 404; POST `buoc-tiep` 400. `targetGoiYSauThi(6.5, true) === 7.5`, `(8.5, true) === 9`, `(6.5, false) === 6.5`.
- [ ] KIỂM xanh. Commit `40c: form bước tiếp mở được khi chưa có KQ`.

#### Việc 11 · Khung Nhập KQ: một khung, lưu một lần
- [ ] **`PanelSauThi`**, khung 720 của 39a-2, hai phần liền nhau: **Kết quả thi thật** (Ngày thi, L R W S, Overall tự tính, Không thi; giữ Lấy điểm lần trước, Tuần dạy, KET / PET, Lịch sử) và **Bước tiếp** (Học tiếp · Lộ trình mới · Kết thúc; bấm lại nút đang chọn là bỏ chọn; có Gợi ý).
- [ ] Lộ trình mới vẽ ngay trong khung bằng `useLoTrinhMoi` (mẫu: `KhungThiThat.tsx`), không đổi sang `PanelLoTrinhMoi`. **Môn học · Số MT · Thi tiếp luôn hiện** ở Học tiếp và Lộ trình mới (Số MT ẩn khi "Khác", N329). Kết thúc: Từ ngày · Lý do · Có thể quay lại học.
- [ ] **Ô "Giao việc"** ở cả ba hướng, tắt sẵn, một chữ chung (thay "Tạo việc · …"), dưới là việc và người nhận; Lớp khác hiện việc bàn giao như nay. Tích thì nút ghi "Lưu, giao n việc" và qua hộp chờ sẵn có (`useHopGiaoViec`, N499 ⑦).
- [ ] **Lưu một lần:** `luuCaHai` chạy cho cả ba hướng (`gopChot` thêm `lo_trinh_moi`): PUT điểm rồi POST bước tiếp. Kiểm hết ô TRƯỚC khi gửi điểm; bước tiếp lỗi thì nói rõ "Đã lưu KQ, chưa lưu bước tiếp", chữ giữ nguyên, bấm lại chỉ gửi bước tiếp. Thiếu kỹ năng vẫn lưu được KQ; đã chọn bước tiếp thì cần đủ bốn hoặc Không thi.
- [ ] **Hoàn tác một lần:** gỡ bước tiếp trước, rồi trả điểm (`khoiPhuc(khoiPhucId, true)`); một toast. Bước đầu 409 thì dừng, nói câu của máy chủ.
- [ ] Người không chọn được: phần Bước tiếp chỉ có "Chờ {tên} chọn". `KhungThiThat` ở Hồ sơ HV có cùng ô Giao việc vì chung hook; bố cục giữ.
- [ ] **Phép đỏ** `40c2-11a` (đọc mã): `PanelSauThi` không nhập `PanelLoTrinhMoi`; ba nhãn Môn học, Số MT, Thi tiếp không nằm sau nút mở nào; `gopChot` có `lo_trinh_moi`. `40c2-11b` (qua API): PUT KQ, POST Lộ trình mới, DELETE, khôi phục → dòng `learning_cycles`, `students`, `enrollments` giống từng cột với trước (trừ mốc giờ), 0 việc mở. Sửa `prPr06SauThi` B2-03, `prDot36b` (chữ quét mã).
- [ ] Thử trên bản chép `mig.sqlite` (K22): Lộ trình mới, Kết thúc, Học tiếp, mỗi hướng lưu rồi Hoàn tác. Phép cũ: `PISA_CHI_TEP=prN224,prPr06SauThi,prDot3,prDot36b,prLpb1,prN108,prUiHvLop,prMyWork,prTuyenLe,prLuiB,prDot13`. Gộp main, `npm run check`, `/security-review`, `/code-review high`, `/ponytail-review`.
- [ ] `khop-khac.md`, `ban-giao-40c-2.md`; mô tả PR có bảng K19. Commit `40c: khung Nhập KQ`. Mở PR nháp.

## 4. Thao tác cũ → mới

| Thao tác cũ | Mới | Theo |
|---|---|---|
| GV mở app vào Công việc | Vào Danh sách; chưa có lớp thì Công việc | N506 ③ |
| Chip Thi tháng này, Có việc quá hạn, Thi xong chờ KQ; chip vai TVV, CX | Ô tích ở cột trái, link cũ vẫn đúng | N493, K11 |
| Bộ lọc thêm (Case, kỹ năng, kết quả, thời gian) | Bỏ trên màn; link cũ vẫn lọc, có ✕ | N493 |
| Mặc định Fast Track | Mặc định Tất cả | N493 |
| Cột Lộ trình, MT gần nhất, Hỗ trợ | Vào dòng mở của HV | N493, K11 |
| Lịch thi xếp theo lớp; sửa bằng hộp dưới dòng | Theo tháng; sửa tại ô; tìm và lọc lớp còn | N493 |
| Nhập KQ rồi mới mở Bước tiếp, Lộ trình mới là khung khác | Một khung, một lần lưu | N495 ①, N496 ⑬ |
| Bước tiếp chỉ TVV, Head… chọn | Thêm GVCN của lớp HV | N499 ② |
| ⋯ của HV, ⋯ lớp, Xuất, Lưu trữ, Lớp cũ, Lớp khác khi tìm, Phân công GV, Không thi, Lịch sử, thẻ ở màn nhỏ | Giữ nguyên | K11 |

## 5. Năm chỗ dễ sai

1. Nới nhầm `coQuyenBuocTiep`: GVCN bỗng quay lại học, gia hạn, trả lại được ở chỗ khác. → `40c2-8a`, `40c2-8c`.
2. Kết thúc xong mới tìm lớp: không còn ghi danh, việc không sinh mà không báo gì. → `40c2-9a`.
3. Sửa một ô sau khi lưu làm dừng việc cũ, giao lại, người nhận bị hai tin. → `40c2-9d`.
4. Điểm lưu được, bước tiếp lỗi mà khung báo xong; hoặc Hoàn tác chỉ gỡ một nửa. → `40c2-11b`, bấm thử ca lỗi.
5. Link từ Tổng quan, chuông (`muc=23`, `qh=1`, `loc=da-thi`) mở ra sai số HV; cột co về 0 khi mở hẹp rồi kéo rộng. → `40c1-2b`, `40c1-4b`.

## 6. Tốc độ + compute

- **Dòng đọc** (`scripts/do-doc/`, trước và sau, `so.py`): `/hoc-vien-lop` sau Đợt 48 là GVCN 37.269 · GV Speaking 11.671 · Head 115.294 · TVV 36.745. Không vai nào tăng quá 3 %. `so.py` báo "KHÁC" ở đường này là đúng vì thêm trường.
- **Lượt mạng:** `TRAN_LUOT_HV_LOP` (13 / 12 / 12) giữ. `goc=sos`: thêm 1 câu, trần ở `tocDoDuong.ts` (31 đến 37) giữ. `/my-work`: không đổi.
- **Mở app vai GV:** ghi số request, tổng ms, dòng đọc trước (Công việc) và sau (Danh sách). Chỉ được thêm đúng `/hoc-vien-lop`, `/ref/branches`; bản lưu 5 phút của trang giữ.
- `/cycles/:id/buoc-tiep`: trần 16 đến 21 giữ. Đường mới `…/buoc-tiep/viec`: trần = số đo + 4, thêm vào `tocDoDuong.ts` cho QL, TVV, GVCN. POST `buoc-tiep`: ghi số câu ba hướng, có và không giao việc.
- Tích ô, đổi tab, sang trang, gập mở: 0 request (trừ lần đầu vào Đang SOS, Lịch thi như nay). Sửa một ô Lịch thi không tải lại danh sách.

## 7. Câu cần PTA quyết

| # | Câu | Khuyến nghị; khi chưa có trả lời thì làm theo |
|---|---|---|
| ① | Chia hai PR? | Chia: PR 1 không đổi quyền, đưa GV dùng trước; PR 2 đổi quyền và sinh việc, cần `/security-review` |
| ② | Khung có đính kèm bảng điểm; web chưa có chỗ lưu | Bỏ khỏi 40c, để Việc để sau: cần kho tệp, bảng mới, quyền xem |
| ③ | Khung bỏ điểm từng môn, MT gần nhất, Lộ trình ở Tất cả | Giữ trong dòng mở của HV: web đang có, không tốn thêm request |
| ④ | Chip vai TVV, CX khung không vẽ (Tạm dừng, Sắp thi, Thiếu thông tin, Chờ chọn bước tiếp) | Giữ thành nhóm ô "Hồ sơ", chỉ hiện dòng có HV; Tổng quan đang có link tới |
| ⑤ | Chip báo thiếu ở đầu lớp (Thiếu GVCN, Thiếu tuần đầu) | Giữ, là thông tin căn bản của lớp; chỉ bỏ số việc, quá hạn, Chấm Test |
| ⑥ | GVCN chọn "Lớp khác": được tới đâu? | Lớp cùng chi nhánh, đúng quyền tạm của TVV; bàn giao vẫn chạy như nay |

**PTA 26/12:** ① đến ⑥ theo khuyến nghị. Đính kèm bảng điểm vào Việc để sau, nói với chủ SP.

## 8. Lời giao

Hai phiên, chạy lần lượt. Phiên 40c-2 dán cùng đoạn dưới, đổi các chữ: `40c-1` → `40c-2` · nhánh `claude/dot-40c-2-lich-thi` · "39a-2, 39a-3, 39g" → "40c-1" · "Việc 1 đến 6" → "Việc 7 đến 11".

```text
Bạn làm phần 40c-1 của Đợt 40 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt. Chủ SP đang đi vắng: đừng hỏi, chỗ chưa rõ ghi [XM] rồi làm tiếp.
1. `git fetch`, tạo nhánh `claude/dot-40c-1-danh-sach` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/40c-danh-sach-hv.md` và các PR 39a-2, 39a-3, 39g. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `ke-hoach.md` cùng thư mục, mục 3 và phiếu 40c; rồi `40c-danh-sach-hv.md`: các mục đầu, dòng "PTA" ở cuối mục 7 nếu có (thắng khuyến nghị), và đúng phần của bạn: Việc 1 đến 6. Không làm phần khác. Số dòng có thể đã lệch: tìm theo tên hàm.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn màn 1. Khung quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `ban-giao-40c-1.md` cùng thư mục (có mục "Để bấm thử cuối") và `khop-khac.md`; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, kết quả đo cột, dòng cuối của check. Rồi dừng, không tự gộp.
Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```
