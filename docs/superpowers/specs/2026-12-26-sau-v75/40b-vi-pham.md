# 40b · Vi phạm: bốn tầng, chọn nhiều nhóm, đề xuất nâng bậc, Khôi phục vi phạm máy tự rút

> Phiên code: dùng `superpowers:subagent-driven-development` hoặc `superpowers:executing-plans`, làm từng việc, đánh dấu ô `- [ ]`. Đọc kèm: `ke-hoach.md` mục 3 và 40b · N492 ①, N494, N495 ⑥, N499 ④, N503, N504, N506 ④ ở `plan.md` · `../2026-12-26-dot-49/ke-hoach.md` và bàn giao 49a · `../2026-12-26-gop-y-v75/lan-2.md` mục D · `../2026-12-25-gop-y-buoi-hop/luat-moi.md` mục 4.

## 1. Đích

Mở Hồ sơ Lớp hoặc Hồ sơ HV là thấy ngay vi phạm nào đang cần mình làm; vi phạm máy tự rút thì lấy lại được, và lỡ tay thì Hoàn tác được.

**Cách làm:** giữ bảng và luật đang có, chỉ thêm một cột cho ô đề xuất. Khôi phục đi vào đúng hai đường `khoi-phuc` sẵn có, Hoàn tác dùng `ghi_dao`. Bốn tầng là xếp lại dữ liệu `board.ts` đã gửi, không có đường API mới.

- **Nhánh:** `claude/dot-40b-vi-pham`. **Model:** Opus 5.6 · high. **Phương án B:** Sonnet 5.6 · xhigh.
- **Migrate:** có, một cột `violations.de_xuat_nang_bac`. **Đổi quyền:** có (ai Khôi phục được, ai thấy ô đề xuất).
- **Phải vào main trước:** 35b (#3527), 37b (#3533), đều đã vào; **49a** (sửa `xuLy.ts`, `violations.ts`, `nhacNho.ts`, `traLai.ts`, `trangThai.ts`; số dòng dưới đây lệch, tìm theo tên hàm). **Không chạy cùng lúc:** 41b, 41c, 42c, 42e và phiếu nào đụng `xuLy.ts`, `violations.ts`, `ClassYThucCard.tsx`, `StudentYThucSection.tsx`, `migrate.ts`.
- **Khung:** màn 7, `thiet-ke/v75/y/b-2-vi-pham.js` (`veTang`, `moCu`, `panelXl`, `formGhi`). Khung "việc vừa sinh" (`vuaGiao`) là của 42e, không làm ở đây.

**Đề bài hỏi, xem trên mã**

| Hỏi | Trả lời |
|---|---|
| `violations` lưu một nhóm hay nhiều | **Đã lưu nhiều từ N82.** `category` = nhóm đầu, `nhom_ds` = mọi nhóm cách nhau dấu phẩy khi có từ hai, NULL khi một. Đọc qua `nhomViPham`, ghi qua `cotViPham` (`shared/domain/yThuc.ts:84`). Không đụng dữ liệu, không thêm bảng |
| Chọn nhiều nhóm một lần ghi là mấy vi phạm | Một dòng, một vi phạm, đếm 1 vào "3 / 2" (`soLanCuaViPham`). Form web đã cho chọn nhiều. Còn thiếu: câu hay dùng chia theo từng nhóm |
| Chỗ nào đọc nhóm | Đã đủ mọi nhóm: bộ lọc và cảnh báo trùng (`CO_NHOM`), `board.ts:254`, Phân tích Ý thức (`yThucPhanTich.ts` 55–106, 270) và tệp xuất của nó, `thongKe.ts:190`, `metrics.ts:429`, Đã xoá, tin TVV. Báo cáo PH chỉ đọc tên và mô tả (`chuDaGhi.ts:97`, `ghiNhan.ts:32`). Luật "3 / 2" không đọc nhóm. `hvCuaToi.ts:120`, `baoPhTvv.ts:697`, `xuLy.ts:1073` chỉ lấy nhóm đầu, nhưng là chữ thay thế khi thiếu tên; vi phạm nhiều nhóm luôn có tên nên không lộ ra, để nguyên |
| Tin cho TVV | **Đã có** (`tinViPhamTvv`, N301), không thành việc. Còn thiếu: tên vi phạm trong tin, bấm tin mở đúng vi phạm đó |
| "Xử lý lại" | Web không còn chữ này; nút Xử lý chỉ hiện cho "Đã ghi nhận" (`conXuLyDuoc`, `ChiTietViPham.tsx:34`), nhưng phải mở hộp mới thấy |
| Khôi phục máy tự rút | Hai đường `khoi-phuc` nay từ chối vi phạm đã rút. `PATCH chiNhac:false` làm được (`violations.ts:564`) nhưng không Hoàn tác được, vì chiều ngược bị `BO_CHI_NHAC` chặn |

## 2. Bảng tệp

| Tệp | Làm gì |
|---|---|
| **Thêm** `server/src/migrate/prDot40b.ts`; `server/src/migrate.ts`, `server/src/schema.sql` | Cột `de_xuat_nang_bac` |
| **Thêm** `server/src/yThuc/khoiPhucRut.ts` | Khôi phục và Hoàn tác vi phạm máy tự rút, ai được bấm |
| `server/src/yThuc/xuLy.ts` | `khoiPhucViPham`, `hoanTacKhoiPhuc` rẽ sang tệp trên |
| `server/src/yThuc/tuyenQuaHan.ts` | `mayRutViPham` ghi lịch sử |
| `server/src/yThuc/violations.ts` | Ghi, sửa, trả `deXuatNangBac` |
| `server/src/yThuc/{board,nhacNho}.ts`, `server/src/routes/index.ts` | Cờ theo dòng, tin TVV, nhận `deXuatNangBac` |
| `shared/domain/{yThuc,yThucGon,duongHoSo}.ts` | Câu hay dùng theo nhóm, nhãn lịch sử, tham số `vp` |
| **Thêm** `web/src/modules/yThuc/TangViPham.tsx` | Vỏ bốn tầng dùng chung, dòng Lịch sử, nút Khôi phục / Xử lý tại dòng |
| `web/src/modules/yThuc/{ClassYThucCard,StudentYThucSection,XacNhanXuLyPanel,ChiTietViPham,RecordViolationPanel,khoiPhucLan,kieu}.tsx/.ts` | Xếp bốn tầng, form, nút |
| **Thêm** `server/src/tests/prDot40b.tests.ts` (đăng ký cuối `run.ts`), `shared/i18n/en/dot40b.ts` | Phép kiểm, bản Anh |
| `server/src/tests/{yThuc,prPb2b,prYt4}.tests.ts` | Danh sách cột cũ (Việc 1) |

## 3. Các việc

Lệnh chung, gọi là **KIỂM**: `npm run build:server && PISA_CHI_TEP=prDot40b node dist-server/server/src/tests/run.js`. Đỏ trước là thấy đúng tên phép trong "KHÔNG ĐẠT"; xanh là "0 KHÔNG ĐẠT", mã thoát 0. Dựng HV có lần xử lý, trả lại, quá mốc theo `moiEm`, `xuLy`, `tra`, `quaMoc` ở `prTuyenQuaHan.tests.ts`; mỗi phép bọc `thu(...)`. Đổi tệp web thì thêm `npx tsc -p tsconfig.web.json --noEmit`.

**Chia hai PR:** PR 1 = Việc 1 đến 5 (không đổi bố cục). PR 2 = Việc 6 đến 8 (bốn tầng), nhánh xếp chồng.

### Việc 1 · Cột "Đề xuất nâng bậc"
- [ ] **Hàm** `migratePrDot40b(conn: any, applied: string[]): void`, theo mẫu `migrate/prN158.ts`: thiếu cột thì `ALTER TABLE violations ADD COLUMN de_xuat_nang_bac INTEGER NOT NULL DEFAULT 0`, có rồi thì thôi. Gọi ở cuối chuỗi `buoc(...)` trong `migrate.ts`. `schema.sql`: cột cuối bảng, sau `khoi_phuc_luc`.
- [ ] **Phép đỏ** `40b-1a`: DB dựng từ `schema.sql` và DB cũ sau migrate có cùng danh sách, cùng thứ tự cột; gọi hàm lần hai thì `applied.length === 0`; dòng cũ đọc `de_xuat_nang_bac === 0`.
- [ ] **Sửa phép cũ:** thêm `'de_xuat_nang_bac'` cuối `want` ở `yThuc.tests.ts:239`. Biểu thức cắt cột ở `prPb2b.tests.ts:39` và `prYt4.tests.ts:220` kết bằng `(?:ky_nang_ds|rut_luc|khoi_phuc_luc) TEXT` đòi cột cuối kiểu TEXT: cho nhận thêm `de_xuat_nang_bac INTEGER NOT NULL DEFAULT 0`. Chạy `PISA_CHI_TEP=yThuc,prPb2b,prYt4`.
- [ ] KIỂM xanh. Commit `40b: cột đề xuất nâng bậc`.

### Việc 2 · GV đề xuất nâng bậc
- [ ] **Máy chủ:** thân `POST /violations`, `POST /violations/nhieu`, `PATCH /violations/:id` nhận `deXuatNangBac?: boolean`. Ghi: chỉ nhận khi người ghi **không** `canManageDiscipline(p, studentId)`, ngược lại lưu 0 và không báo lỗi. Ghi nhiều HV: một ô cho cả lượt, xét riêng từng HV. Sửa: chỉ đổi khi `row.reported_by === p.userId`, người khác gửi thì bỏ qua; ghi lịch sử `field = 'de_xuat_nang_bac'`, giá trị `'0'` / `'1'`.
- [ ] **Trả ra:** `ViolationView.deXuatNangBac?: true`, dòng `vi-pham` của `board.ts` và `DongEm.viPhamCho[]` thêm `deXuatNangBac?: true`; chỉ gửi khi bật và trạng thái là `moi`, `can_xu_ly`, `qua_han`, `cho_duyet` hoặc `da_ghi_nhan` (đã xử lý thì không gửi).
- [ ] **Không sinh gì:** không việc, không chuông, không đụng "3 / 2", bậc, hạn. `nhanLichSuViPham`: "Đề xuất nâng bậc" / "Bỏ đề xuất nâng bậc", không hiện 0 / 1.
- [ ] **Phép đỏ** `40b-2a`: GV bộ môn ghi `deXuatNangBac: true`: cột 1, dòng `board` và `ViolationView` có cờ; số dòng `notifications` và `trangThaiYThuc` (`bac`, `soBatBuoc`, `han`) bằng hệt lần ghi không cờ. GVCN, Head, Admin gửi cờ: cột 0, không 400. Không gửi: cột 0.
- [ ] **Phép đỏ** `40b-2b`: người ghi tắt cờ thì cột 0 và có dòng lịch sử; GVCN sửa tên vi phạm của GV đó thì cờ còn nguyên; lần xử lý xong thì dòng không còn cờ. BPXL gọi `/students/:id/y-thuc` vẫn 403.
- [ ] **Web:** `RecordViolationPanel`: ô "Đề xuất nâng bậc", dòng phụ "GVCN quyết định", cuối form, mặc định tắt; hiện khi `GET /violations/similar` trả `deXuatDuoc: boolean` (thêm mới, = không `canManageDiscipline`) là true, hoặc đang sửa vi phạm do chính mình ghi và đang có cờ này; ghi nhiều HV thì theo HV đầu, như `laGvcn`. Nhãn nhỏ "Đề xuất nâng bậc" ở `DongViPham` trong khung Xử lý, dòng Cần xử lý, hộp `ChiTietViPham`. Nháp của form giữ ô này.
- [ ] KIỂM xanh, tsc sạch. Commit `40b: GV đề xuất nâng bậc, GVCN thấy ở khung Xử lý`.

### Việc 3 · Câu hay dùng theo từng nhóm
- [ ] **Hàm** (`shared/domain/yThuc.ts`): `batTatCau(ten: string, cau: string): string`: câu chưa có thì nối bằng `" · "`, có rồi thì gỡ ra, dọn dấu thừa; so không phân biệt hoa thường, chỉ so nguyên đoạn giữa hai dấu `" · "`.
- [ ] **Phép đỏ** `40b-3a`: `batTatCau('', 'Đi muộn') === 'Đi muộn'` · `batTatCau('Đi muộn', 'Không nộp BTVN') === 'Đi muộn · Không nộp BTVN'` · `batTatCau('Đi muộn · Không nộp BTVN', 'Đi muộn') === 'Không nộp BTVN'` · `batTatCau('Đi muộn 20 phút', 'Đi muộn') === 'Đi muộn 20 phút · Đi muộn'`.
- [ ] **Phép khoá** `40b-3b` (xanh ngay, giữ điều đã đúng): ghi `categories: ['homework', 'attendance']`: một dòng `violations`, `category === 'homework'`, `nhom_ds === 'homework,attendance'`; HV đã có 1 vi phạm thì sau lần này `soBatBuoc === 0` (đếm 2, không phải 3). Lọc `attendance` ở danh sách và Phân tích Ý thức đều ra dòng này. Sửa về một nhóm thì `nhom_ds === null`.
- [ ] **Web:** `RecordViolationPanel`: thay hàng `goiY` gộp phẳng bằng mỗi nhóm một hàng có nhãn nhóm, thứ tự theo `VIOLATION_CATEGORIES`; chip dùng `NutChon`, bấm gọi `batTatCau`. Chip nào làm tên vượt trần (`VI_PHAM_TEN_TOI_DA`) thì tắt, `title` "Tối đa 60 ký tự". Bỏ chọn nhóm: chữ đã gõ giữ nguyên.
- [ ] KIỂM xanh, tsc sạch. Commit `40b: câu hay dùng theo từng nhóm`.

### Việc 4 · Khôi phục vi phạm máy tự rút, có Hoàn tác
- [ ] **Hàm** (`khoiPhucRut.ts`):
  `khoiPhucRutDuoc(p: Principal, v: { id: number; student_id: number; reported_by: number; cycle_id: number | null; rut_luc: string | null }): boolean` = đã rút, không lộ trình cũ (`laLanLoTrinhCu`), và (`canManageDiscipline(p, v.student_id)` hoặc là người ghi còn `VIOLATION_RECORD` ở `studentCtx`). Không mở cho người được giao việc hay GVCN lớp cũ.
  `khoiPhucRut(p: Principal, id: number): { ok: true; violation: ViolationView }` · `hoanTacKhoiPhucRut(p: Principal, id: number): { ok: true; violation: ViolationView }`.
- [ ] **Rẽ nhánh:** `khoiPhucViPham` gặp `rut_luc` khác NULL thì gọi `khoiPhucRut` trước khi kiểm quyền cũ; `hoanTacKhoiPhuc` tìm `timGhiDao(conn, 'khoi_phuc_rut', 'violations', id)` còn hạn thì gọi `hoanTacKhoiPhucRut`, không thì đường N158 như cũ. Web giữ hai đường URL sẵn có.
- [ ] **Khôi phục, một giao dịch** bọc `chayCoChup` (`violations` sửa; `violation_history` thêm; `notifications` thêm theo `dedup_key = 'yt-bat-buoc:{HV}:{hôm nay}'`), lưu `luuGhiDao` loại `khoi_phuc_rut`: `chi_nhac = 0`, `rut_luc = NULL`, `khoi_phuc_luc = updated_at = nowIso()`; `xoaNho`, `chotHanXuLy([HV])`; lịch sử `khoi_phuc` (cũ → mới); nhật ký `violation.khoi_phuc_rut`. Vừa chạm "3 / 2" mà người bấm không phải GVCN thì GVCN nhận tin qua `baoKhiGhiViPham` như lúc ghi.
  **Không làm:** không dựng lại lần xử lý đã bị `huy`, không tự nhét vào lần đang dở, không đổi `phan_hoi_ngay`, không gửi tin TVV lần hai.
  **Hạn tính lại từ ngày Khôi phục (N499 ④):** hạn việc Vi phạm của GVCN và hạn từng vi phạm vừa về đếm từ `khoi_phuc_luc`, không từ ngày ghi; Hoàn tác trả hạn cũ.
  **Tin "máy rút" gửi người ghi (49a mục 2d):** Khôi phục thì gỡ tin nếu chưa đọc, Hoàn tác thì tin về lại; không gửi tin mới cho người ghi.
- [ ] **Nhắc nhở cũ bị rút** (trước khi rút đã `chi_nhac = 1`): chỉ `rut_luc = NULL`, giữ `chi_nhac = 1`. Nhận biết: từ nay `mayRutViPham` ghi lịch sử `field = 'rut'`, `old_value` = `chi_nhac` cũ, `new_value` = lúc rút; dòng rút trước bản này thì tra `viec_bao_ph.nhac_nho_id` hoặc nhật ký `violation.record` có `chiNhac: true`. Nhãn lịch sử: "Máy rút · GV không phản hồi".
- [ ] **Hoàn tác:** trong `HOAN_TAC_PHUT` (15 phút), cùng quyền với Khôi phục. Chặn 409 trước khi đảo nếu vi phạm đang nằm trong một lần `done` / `cho_duyet` / `da_duyet` hoặc `ghi_nhan_luc` khác lúc khôi phục; rồi `daoLai`, `xoaNho`, `chotHanXuLy`, `dongDotXuLyCu([trạng thái HV])`; lịch sử `khoi_phuc` với giá trị mới rỗng, lý do "Hoàn tác".
- [ ] **Phép đỏ** `40b-4a`: HV có 2 vi phạm chờ trong hai tuần và 1 vi phạm máy rút cùng cửa sổ. Trước: `soBatBuoc === 0`. Khôi phục: `soBatBuoc === 3`, trạng thái không còn "Đã rút", GVCN có đúng 1 tin. Hoàn tác: `SELECT *` của dòng `violations` giống từng cột với trước khi bấm (cả `rut_luc`, `han_xu_ly`, `updated_at`), `soBatBuoc === 0`, tin chưa đọc đã gỡ, `viec_xu_ly` của HV không còn `mo`.
- [ ] **Phép đỏ** `40b-4b`: người ghi còn dạy, GVCN, Head chi nhánh, Admin: được. Người ghi đã thôi dạy lớp, GV khác cùng lớp, TVV, BPXL, GVCN lớp khác, Head chi nhánh khác: 403, dòng không đổi. Vi phạm lộ trình cũ: không có cờ, gọi thẳng thì 403.
- [ ] **Phép đỏ** `40b-4c`: bấm Khôi phục hai lần: lần hai 409. Khôi phục rồi xác nhận xử lý, rồi Hoàn tác: 409, lần xử lý còn đủ vi phạm. Quá 15 phút: 409. Có người sửa tên giữa chừng: 409, chữ sửa còn. Hoàn tác xong Khôi phục lại được.
- [ ] **Phép đỏ** `40b-4d`: máy rút hết vi phạm làm lần bị `huy`, HV về bậc trước; Khôi phục: bậc không đổi, lần vẫn `huy`, vi phạm ở "Chờ xử lý". Nhắc nhở cũ bị rút: Khôi phục xong `chi_nhac === 1`, `soBatBuoc` không đổi.
- [ ] **Cờ:** dòng `vi-pham` của `board.ts` và `ViolationView` trong `yThucHocVien` thêm `coTheKhoiPhuc?: true`, chỉ hỏi cho dòng có `rutLuc`. Web chỉ hiện nút theo cờ.
- [ ] **Web:** `khoiPhucLan.ts` thêm `useKhoiPhucRut(xong: () => void): (x: { id: number; ten: string }) => Promise<void>` (toast "Đã khôi phục" có Hoàn tác, lỗi nói bằng câu máy chủ). Nút "Khôi phục" ở dòng "Đã rút · GV không phản hồi" tại `StudentYThucSection:250`, `ClassYThucCard:325`, nhóm Lịch sử của `XacNhanXuLyPanel` (dòng đã rút nay không có trong `d.viPham`: lấy từ `d.dongThoiGian`), và chân hộp `ChiTietViPham`. Đang gõ dở ở khung Xử lý thì chữ và ô tích giữ nguyên sau khi danh sách tải lại, vi phạm vừa về được tích sẵn.
- [ ] KIỂM xanh, chạy lại `PISA_CHI_TEP=prTuyenQuaHan,prYt4,prTraLai,nhacNho`, tsc sạch. Commit `40b: khôi phục vi phạm máy tự rút, có Hoàn tác`.

### Việc 5 · Tin cho TVV nói rõ vi phạm nào
- [ ] **Hàm:** `ThamSoHoSo` (`duongHoSo.ts`) thêm `vp?: number` → `&vp={id}`. `tinViPhamTvv`: một vi phạm thì `body` = tên vi phạm và `duong` có `vp`; nhiều vi phạm một HV thì `body` = các tên nối `" · "`, `vp` = id mới nhất; nhiều HV giữ như nay. Tiêu đề, khoá gộp, cách gỡ không đổi.
- [ ] **Phép đỏ** `40b-5`: GV ghi "Không nộp BTVN Reading": TVV có đúng 1 tin, `body === 'Không nộp BTVN Reading'`, `duong` kết bằng `vp={id}`, số việc của TVV không đổi. HV chưa có TVV: Lead nhận. Xoá vi phạm: tin chưa đọc mất. TVV tự ghi: không tự nhận.
- [ ] **Web:** `StudentYThucSection` đọc `vp` một lần khi có dữ liệu: cuộn tới dòng, mở hộp `ChiTietViPham`, bỏ `vp` khỏi địa chỉ (`replace`); id không còn thì chỉ mở tab, không báo lỗi.
- [ ] KIỂM xanh. Commit `40b: tin vi phạm mới cho TVV mở đúng vi phạm`. Mở PR 1.

### Việc 6 · Vỏ bốn tầng và dòng Lịch sử dùng chung
- [ ] **Component** (`TangViPham.tsx`): `TangVp({ ten, so, mo, onMo, dau, children }: { ten: string; so?: number; mo?: boolean; onMo?: () => void; dau?: ReactNode; children: ReactNode })` (có `onMo` thì gập được, `aria-expanded`) · `LichSuVp({ dong, tenHv, nhomVp, onNhom, nut }: { dong: DongThoiGianYt[]; tenHv?: (sid: number) => string; nhomVp: string; onNhom: (x: string) => void; nut: (x: DongThoiGianYt) => ReactNode })`: 10 dòng rồi "Xem thêm n", lọc theo mọi nhóm của dòng (`categories`), bộ lọc không có kết quả thì "Không có vi phạm thuộc nhóm này", bộ lọc vẫn còn đó.
- [ ] **Nút ở dòng Lịch sử, một hàm** `nutLichSu`: `coTheKhoiPhuc` → Khôi phục · `conXuLyDuoc`, không có `khongXuLy`, và `canManage` → Xử lý (mở khung Xử lý, tích sẵn vi phạm đó) · đã xử lý, không xử lý, Dừng, lộ trình cũ → không nút, bấm dòng mở như nay (hộp của vi phạm "Không xử lý" vẫn có Xử lý như đang chạy).
- [ ] **Phép đỏ** `40b-6` (chuyển `conXuLyDuoc` sang `shared/domain/yThuc.ts`, giữ chữ ký, để kiểm được; thêm `nutLichSu(x: { coTheKhoiPhuc?: true; khongXuLy?: unknown }, conXuLy: boolean, canManage: boolean): 'khoi-phuc' | 'xu-ly' | null`): `da_ghi_nhan` → `'xu-ly'`; `da_xu_ly`, `cho_duyet`, `rutLuc` không cờ, `chiNhac`, `dung`, `khongXuLy`, `trongChuoi: false` → `null`; `coTheKhoiPhuc` → `'khoi-phuc'`; `canManage` false → không bao giờ `'xu-ly'`. Quét web không có chuỗi "Xử lý lại".
- [ ] KIỂM xanh, tsc sạch. Commit `40b: vỏ bốn tầng, nút tại dòng Lịch sử`.

### Việc 7 · Hồ sơ Lớp, tab Vi phạm bốn tầng
- [ ] **Xếp lại từ dữ liệu sẵn có** của `ClassYThucCard`:
  1. **Cần xử lý** = `choQuyet`, hạn gần nhất trước: HV, bậc nay → bậc kế, từng vi phạm, câu luật "3 vi phạm trong 2 tuần, phải xử lý", hạn. `canManage` và là GVCN: "Chỉ ghi nhận" (ẩn khi bắt buộc), "Xử lý". Head: không nút ở dòng, bấm dòng mở khung và làm được như nay. Người khác: chỉ xem.
  2. **Đang chờ** = dòng có `dangCho` (chờ Head, chờ thực hiện, TVV báo PH, họp): cách xử lý, số vi phạm, đang ở bước nào, ai, hạn. Head còn Từ chối / Duyệt ngay dòng (`khayDuyet`). Vi phạm đã ghi nhận chưa quá 15 ngày nằm cuối tầng, chữ mờ, có nút Xử lý (câu ① mục 7).
     Vi phạm đang bị trả lại (49a, "Chờ GV sửa", không hạn) nằm ở tầng này, ghi người đã trả và lý do; GV gửi lại thì về tầng 1. `tangCuaDong` có ca này, phép `40b-7` kiểm.
  3. **Bậc của HV**, gập sẵn: bậc nay, bậc kế, lần gần nhất, PH; bậc cao trước; cuối là "n HV chưa có bậc" gập. Bấm HV mở thang và lịch sử từng HV (`ThangEm`, `khungLs`, `LsTai` giữ nguyên). Đầu tầng có "Chọn nhiều" cho người `canManage`.
  4. **Lịch sử** cả lớp = `LichSuVp`. `catLs` (quá 150 dòng): cuối danh sách "Xem đủ theo từng HV", bấm thì mở tầng Bậc.
- [ ] **Thanh trên:** Tất cả / Việc của tôi (GV: "Tôi ghi") · Tìm HV (bỏ dấu, có ở cả bốn tầng, đang tìm thì tầng Bậc mở sẵn) · "Khai cấp bậc" (mở `KhaiBacLoPanel` như mục ⋯ cũ) · "+ Vi phạm" theo `canRecord` (TVV, BPXL không có). `board.ts` dòng `vi-pham` thêm `nguoiGhiId` để lọc "Tôi ghi".
- [ ] **Phép đỏ** `40b-7`: `bangYThucLop` cho lớp có đủ 4 loại: mỗi vi phạm thuộc đúng một tầng (không lặp, không rơi), tính bằng hàm shared `tangCuaDong(x: { loai: string; dangCho?: boolean; trangThai?: string; status?: string }): 'can' | 'cho' | 'ls'`; `nguoiGhiId` đúng người. Số trên tab bằng số HV ở tầng 1 và 2.
- [ ] Tầng rỗng thì ẩn cả tầng; lớp chưa có gì thì một câu "Lớp chưa có vi phạm nào."; lọc không khớp thì "Xem tất cả n HV" như nay. Tab Tình hình học tập không đụng.
- [ ] tsc sạch, `kiem.mjs --tu 1280 --bo 63,19` sạch trên tệp vừa sửa, ảnh 1440 và 1280, sáng và tối, bốn vai. Commit `40b: Hồ sơ Lớp, vi phạm bốn tầng`.

### Việc 8 · Hồ sơ HV bốn tầng, chốt phiếu
- [ ] `StudentYThucSection`: Bậc (thang đang có, Khai / Sửa) · Cần xử lý · Đang chờ · Lịch sử, cùng `TangVp`, `LichSuVp`. Vi phạm đã xoá (N406) vẫn đúng chỗ theo ngày, có Khôi phục. Bộ lọc Tất cả / Vi phạm / Nhắc nhở: chỉ hiện khi HV có nhắc nhở cũ. Lộ trình cũ (`chiXem`) không có nút nào mới.
- [ ] Khung Xử lý, form Ghi, Khai cấp bậc: đều qua `KhungPanel` 720 px (N495 ⑥; đã đúng trên mã), chỉ soi ảnh xem có chỗ nào chật hay tràn. Lần đã xong: không nút xử lý, còn Thu hồi, Hoàn tác, Lịch sử (`XuLyDaXong`).
- [ ] **Bản chép thật:** chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad. Ghi `trangThaiYThuc` mọi HV (`bac`, `soBatBuoc`, `theoLuat`, trạng thái và hạn từng vi phạm), chạy migrate hai lần (lần hai không áp gì), ghi lại: **0 khác**. Đếm vi phạm có `rut_luc`, trong đó bao nhiêu là nhắc nhở cũ. Khôi phục rồi Hoàn tác từng cái: `SELECT *` khác 0 cột. Số cái vừa Khôi phục đã "Quá hạn" ngay phải bằng 0 (N499 ④).
- [ ] Phép cũ quanh đây: `PISA_CHI_TEP=yThuc,nhacNho,prYt4,prE,prF,prTinhHinh,prTuyenQuaHan,prTraLai,prDonB,prDot24b,prDot25a,prDot35Vp,panelUx3,prRa20b`. Rồi gộp main, `npm run check` một lần (K20), `/security-review`, `/code-review high`, `/ponytail-review`.
- [ ] `khop-khac.md` (bảng thao tác, bảng khung → thành phần → ảnh), `ban-giao-40b.md` có "Để bấm thử cuối"; ghi "[N494 SỬA]" ở `luat-moi.md` mục 4 dòng "bấm vi phạm nào cũng có Xử lý"; mô tả PR có bảng K19. Commit `40b: Hồ sơ HV bốn tầng`. Mở PR 2.

## 4. Thao tác cũ → mới

| Thao tác cũ | Mới | Theo |
|---|---|---|
| Các khối "Chờ xử lý", "Vi phạm đang chờ", "Các HV khác" | Bốn tầng | N494 |
| Chọn một hay nhiều nhóm | Giữ; thêm câu hay dùng theo từng nhóm, bấm là thêm / bỏ | N494 |
| Bấm câu hay dùng thì thay cả chữ đang gõ | Nối thêm, không mất chữ | K5 |
| Xử lý vi phạm đã ghi nhận: mở hộp rồi bấm | Nút ngay ở dòng Lịch sử; trong hộp vẫn còn | N494, N451 |
| "Đã rút · GV không phản hồi" chỉ để đọc | Khôi phục, Hoàn tác 15 phút | N492 ① |
| ⋯ Xác nhận / sửa cấp bậc, Chọn nhiều | Nút "Khai cấp bậc" trên thanh; Chọn nhiều ở đầu tầng Bậc | K4 |
| Chỉ ghi nhận, Trả lại (TVV, CX, Head; GVCN từng vi phạm, N504), Không xử lý, Đề xuất Head, Thu hồi, Khôi phục lần thu hồi | Giữ nguyên | K11 |
| Head Từ chối / Duyệt tại dòng, tuyến bung trong dòng, tệp, Dịch, Tìm HV | Giữ nguyên | K11 |
| Khôi phục vi phạm đã xoá (Hồ sơ HV, Đã xoá) | Giữ nguyên | N406 |
| Lọc Nhắc nhở ở Hồ sơ HV | Chỉ hiện khi HV có nhắc nhở cũ | N479 |

## 5. Năm chỗ dễ sai

1. Vi phạm từng nằm trong lần đã xử lý có sẵn `phan_hoi_ngay`, nên đưa vào lần mới có thể không đổi dòng `violations`: `daoLai` không thấy gì và Hoàn tác rút mất vi phạm khỏi lần vừa xử lý. → chặn riêng, `40b-4c`.
2. Quên `khoi_phuc_luc`: vi phạm từng bị bỏ ra khỏi một lần (`boRaTu`) khôi phục xong rơi thẳng vào "Đã ghi nhận", người bấm tưởng nút hỏng. → `40b-4a`, `40b-4d`.
3. Nhắc nhở cũ bị rút, khôi phục thành vi phạm thật và tính "3 / 2". → `40b-4d`.
4. Cờ `coTheKhoiPhuc` hỏi quyền cho mọi dòng làm bảng lớp nặng, hoặc web tự đoán quyền nên bấm ra 403. → chỉ hỏi dòng `rutLuc`, `40b-4b`, mục 6.
5. Một vi phạm hiện ở hai tầng (vừa Cần xử lý vừa Lịch sử), hoặc rơi mất khi `catLs` cắt 150 dòng. → `40b-7`.

## 6. Tốc độ + compute

- Ghi số câu trước và sau: `/classes/:id/y-thuc` (trần 31 đến 34 tuỳ vai), `/students/:id/y-thuc` (28 đến 33), `/violations`, `/violations/similar`, `/my-work`. Mong đợi không đổi khi lớp không có vi phạm đã rút; có thì thêm tối đa 2 câu cho cả lớp, không theo từng dòng.
- `POST /violations/:id/khoi-phuc` và `…/hoan-tac`: đo cả nhánh đã rút, đặt trần cạnh N158 (`tocDoDuong.ts:2538`).
- Ghi vi phạm: không thêm câu nào (`canManageDiscipline` đọc phạm vi đã nạp). Bốn tầng: không thêm request; Lịch sử từng HV vẫn chỉ tải khi mở.
- Sau Khôi phục chỉ làm mới phần Ý thức của lớp / HV đó (`lamMoiYThucTheo`).

## 7. Câu cần PTA quyết

| # | Câu | Khuyến nghị; khi chưa có trả lời |
|---|---|---|
| ① | Khung đưa vi phạm "Chỉ ghi nhận" xuống Lịch sử ngay. Luật đang chạy (N302, N451): ở phần đang chờ, chữ mờ, quá 15 ngày mới xuống. Theo bên nào? | Giữ N451, chủ SP đã nói rõ hai lần. Kế hoạch viết theo hướng này, dòng mờ có sẵn nút Xử lý. Sửa khung cho khớp |
| ② | Ghép câu của nhiều nhóm dễ quá 60 ký tự; khung cho 120. Nâng trần? | Giữ 60: tên dài làm vỡ dòng ở nhiều bảng, phần thêm có ô Mô tả. Chip nào vượt thì tắt |
| ③ | Khôi phục vi phạm cũ làm HV đủ "3 / 2" thì hạn tính từ ngày ghi, nên có thể "Quá hạn" ngay lúc vừa bấm. Hạn tính lại từ ngày Khôi phục không? | Nên tính lại từ ngày Khôi phục, vì GVCN chưa có ngày nào để làm. Là đổi luật hạn: chưa trả lời thì giữ như N158 và ghi số đếm được trên bản chép |
| ④ | Khung cho Lịch sử cả lớp hiện cả vi phạm đã xoá. Nay chỉ Hồ sơ HV và Đã xoá có. Thêm ở lớp? | Không thêm: tốn thêm câu đọc và xét quyền từng mục, hai chỗ kia đủ dùng |
| ⑤ | Người ghi đã sang lớp khác có Khôi phục được vi phạm mình ghi không? N492 chỉ nói "người ghi". | Không, như quyền sửa vi phạm hiện nay (còn dạy lớp HV). Kế hoạch viết theo hướng này |

**PTA 26/12:** ① giữ N451, khung sửa theo. ② giữ 60. ③ **chủ SP chốt (N499 ④): tính lại từ ngày Khôi phục.** ④, ⑤ theo khuyến nghị. PR 1 = Việc 1–5, PR 2 = Việc 6–8.
**Khung không vẽ nhưng phải giữ (N451, K11):** nhãn "Quá cũ" ở form Xử lý và việc của TVV; phần gập các vi phạm quá cũ trong form Xử lý. 15 ngày đếm từ ngày GHI; dữ liệu mẫu của khung đếm từ ngày vi phạm, đừng chép theo. Tên vi phạm dài ở Lịch sử, 1280, mở cột Công việc: xuống dòng, không cắt.
