# 43b · Chuyển lớp, bàn giao: kế hoạch chi tiết

Viết 26/12 theo mã ở worktree `gop-39-l1`. Tên hàm đã tra lại; số dòng sẽ lệch, tìm theo tên. Chưa có phép kiểm nào chạy.
Nguồn: phiếu 43b trong `ke-hoach.md` · `../2026-12-25-gop-y-buoi-hop/luat-moi.md` dòng "Chuyển lớp, đổi GV" và nhóm "Chuyển lớp" ở mục 10 · N140, N219, N261, N325, N465, N495 ⑥, N496 ③, N498 ⑤ · mục 32e, 32f của `../2026-12-25-dot-32/ke-hoach.md`, bàn giao 33d, 36b · khung màn 11: `thiet-ke/v75/y/a-6-chuyen.js`, `a-3-case.js`; Chốt lộ trình: `c-4-viec.js` (`chotLoTrinh`).

## 1. Đích

- HV sang lớp mới hoặc lớp đổi GV: **Case, PA về GV mới đúng ngày đó**, không chờ GV cũ ghi kỳ cuối, không phải bấm Tiếp tục / Dừng hẳn. Ô "Tạo bàn giao" chỉ quyết có việc Bàn giao hay không.
- GV mới có **một tin** "Nhận Case · 3 HV"; mở Case thấy "Nhận từ [GV cũ] · W4 NOV". Kỳ đang dở ghi "Chuyển lớp", không tính thiếu cho ai; lần đã quá hạn vẫn là trễ của GV cũ và thôi đòi.
- Lớp mới chưa có ai nhận: Case ở GV cũ, dòng "Chờ phân công GV"; xếp GV xong thì sang ngay.
- Panel Bàn giao 720 px, "chưa ghi" không vàng. Chốt lộ trình: tích HV thì ba ô áp chung nằm ngay hàng "Chọn tất cả", thẳng cột.

## 2. Cách làm

**Một chỗ.** Bốn đường đều qua `giuVaTha` rồi `banGiaoCaseCho` (`cases/hanChuyenLop.ts`): chuyển từng HV, cả lớp cuối khoá, xếp lại lớp, đổi GV. Thêm một cờ cho dòng giữ, tới bước thả thì đổi chủ luôn thay vì mời nhận. Đường "GV nghỉ, mất vai" không truyền cờ nên **giữ y luật N140, N219** (Head làm thay, mời nhận).

**Không migrate.** Cờ dùng cột có sẵn `viec_han_lan.mac_dinh`: dòng `cho_chuyen` mang `1` là "sang thẳng". Trên bản chép 25/12 mọi dòng `cho_*` đang là `0`, nên Case đang treo không bị đụng (N325).

**Tính thiếu, tính trễ đã có sẵn.** `datLaiHanKhiChuyenLop` với `caQuaHan = true` ghi dòng `chuyen_lop:*`; sổ nghĩa vụ (`soNghiaVu.ts`, `chuyenLopCn`) đã hiểu: hạn cũ trước ngày chuyển là "Chưa làm" của GV cũ, chưa tới hạn là `chuyen-lop` không tính. Không sửa sổ.

| | PR 43b-1 máy chủ | PR 43b-2 giao diện |
|---|---|---|
| Nhánh | `claude/dot-43b-1-sang-thang` | `claude/dot-43b-2-ban-giao` |
| Việc | 1 đến 6 | 7 đến 10 |
| Cần trên main | 39b-3, 36b, 42a | 43b-1, 42b-2, 39g, 41c |
| Model | Opus 5.6 · xhigh (B: Sonnet 5.6 · xhigh) | Opus 5.6 · high (B: Sonnet 5.6 · xhigh) |
| PTA khi nhận | `/security-review`, `/code-review high`, thử trên bản chép (K22) | so ảnh với khung |

- **Quyền:** không thêm vai hay quyền nào. Đổi người giữ Case nên người sửa được Case đổi theo, sớm hơn trước.
- **Không chạy cùng:** 39b, 41b, 41c, 42a, 42b, 42c, 42e, 43a, 43c (chung `cases.ts`, `CasePanel.tsx`, `BanGiaoPanel.tsx`, `CuoiKhoaLop.tsx`).
- **Không làm:** hạn 4 tuần sau đổi lớp (39b-3) · dải Sắp chuyển, nhãn Mới vào (42b) · thẻ bàn giao (41c) · Phiếu chuyển lớp, Hành trình (43a) · khung việc vừa sinh (42e, 43c) · Case đóng vì lên FT hoặc về lớp thường (giữ N273).

## 3. Tệp

| Tệp | Đổi |
|---|---|
| `server/src/cases/hanChuyenLop.ts` | `giaoCaseLo`, cờ sang thẳng, tin gộp |
| `server/src/cases/owner.ts` | Bốn chỗ gọi, đếm cho tin nhận lớp, lời mời khi GV cũ được khôi phục |
| `server/src/cases/cases.ts` | `docBanGiao`: Nhận từ, kỳ chuyển, chờ phân công |
| `server/src/classes/{luatLoTrinh,phanCongGv,lienPhongBan,xoaKetThucLop}.ts`, `normal/cuoiKhoa.ts` | Truyền cờ, xem trước, hạn BPXL, hộp Kết thúc lớp |
| `server/src/phanTich/viecDaXong.ts` | Đăng ký `chotTruocDoiNguoi` |
| `shared/domain/{chuyenLop,phanCongGv,tinChuong}.ts`, `shared/huongDan/gv.ts`, `shared/i18n/en/dot43b.ts` | Chữ, kiểu |
| `web/src/modules/cases/{BanGiaoCase,CasePanel}.tsx` | Nhận từ, kỳ chuyển, chờ phân công |
| `web/src/modules/classes/{BanGiaoPanel,BanGiaoGvPanel,banGiaoChung,HopLuuPhanCong,CuoiKhoaLop}.tsx`, `students/ChuyenLopPanel.tsx`, `index.css` | Hình |
| `server/src/tests/prDot43b.tests.ts` (mới) + các tệp ở Việc 2 | Phép kiểm |

## 4. PR 43b-1

Bộ dựng của phép kiểm chép từ `prDot32e.tests.ts` (`hv`, `chuyen`, `lui`, `chup`, `giongTruoc`): T1 = 23/11/26, T2 = 25/11/26, hạn kỳ của A là 01/12/26. **Mỗi ca chạy hai lần: có và không tạo bàn giao**, kết quả Case phải như nhau.

### Việc 1 · Hàm đổi chủ theo lô (chưa đổi hành vi)
- [ ] `hanChuyenLop.ts`:
```ts
export type CaseSang = { caseId: number; cu: number; moi: number };
/** Đổi chủ cả lô: Case, PA đi theo (trừ PA_KHONG_THEO_CHU), lịch sử, hạn tính lại, mốc. Trả Case đổi được. */
export function giaoCaseLo(ds: readonly CaseSang[], boi: number | null, luc: string, ngayDoi?: string): number[];
let chotTruoc: ((o: { caseIds: readonly number[] }) => void) | null = null;
export function datChotTruoc(f: typeof chotTruoc): void;
```
- `giaoChuCase` giữ chữ ký, gọi `giaoCaseLo` với một Case. Mỗi loại ghi một câu cho cả lô (`json_each`), `UPDATE … RETURNING`; Case mà chủ vừa đổi tay thì bỏ qua.
- `viecDaXong.ts` đăng ký `chotTruocDoiNguoi` như `systemClose.ts` đăng ký `datDongKhep`; không import thẳng (vòng nạp).
- [ ] **Đỏ `43b-1a`:** 3 Case của A, PA Tutor + PA Bổ trợ → `giaoCaseLo` về B: PA Tutor về B, PA Bổ trợ ở A, mỗi Case một dòng `owner_user_id` và một `chuyen_lop:moc`; số câu của 1 Case và 4 Case bằng nhau; một Case đã đổi sang C trước đó → C còn, hàm trả 2 id. `prN140`, `prV34DaXong` vẫn xanh. Commit `43b: đổi chủ Case theo lô`.

### Việc 2 · Sang thẳng đúng ngày
- [ ] `henChuyenCase` nhận thêm `thang?: boolean` mỗi mục, ghi `mac_dinh = 1`; không truyền thì giữ cờ của dòng cũ.
- [ ] `banGiaoCaseCho`, dòng có cờ: bỏ điều kiện "xong kỳ cuối" (và không gọi `kyCuoiXong` cho nó); vẫn chờ tới mốc; chưa ai nhận thì giữ như 32f; có người thì gọi `chotTruoc` một lần, `giaoCaseLo`, xoá dòng giữ, `dungLaiKhoaLo`. Không ghi `cho_nhan`, không chuông `case_nhan`.
- [ ] Truyền cờ ở: `doiChuTheoLopMoi`, `chuyenViecKhiDoi` (`owner.ts`) · `apDungMotDong`, nhánh `d.nguoiNhan` (`luatLoTrinh.ts`) · `sauChuyenCuoiKhoa` (`cuoiKhoa.ts`). `giuCaLo` đi theo. **Không** truyền ở `chuyenViecNguoiNghi`, `systemClose.ts`.
- Dòng cũ `cho_nhan`, `cho_chuyen` cờ 0 mà HV chuyển tiếp hoặc ô đổi tiếp: theo luật mới từ lúc đó, chuông cũ gỡ như 32e.
- [ ] **Đỏ `43b-2`:**
  - **a** A → B ngày 23/11, kỳ của A hạn 01/12 chưa ghi: chủ và PA là B ngay; `action_due` = `hanTuNgay('2026-11-23', …)` (số ngày theo 39b-3); dòng `chuyen_lop:action_due` có `han_cu` 01/12/26; 0 dòng `cho_*`; `/my-work` của A không còn Case, của B có; sổ nghĩa vụ không có "Chưa làm" cho ai.
  - **b** Chuyển ngày 02/12: sổ có đúng một "Chưa làm" của A hạn 01/12; A không còn việc; B không bị đòi kỳ đó.
  - **c** A → B (23/11) → A (25/11): Case, PA ở A, khoá chống trùng đúng, hạn tính từ 25/11. Hoàn tác lần hai rồi lần một: cả DB như trước từng lần (`giongTruoc`).
  - **d** B chưa có GV: ở A, một dòng cờ 1; A vẫn ghi được, vẫn có việc; xếp B rồi quét một lượt → sang B, không cần kỳ cuối. B có GVCN mà thiếu GV Writing → GVCN nhận (32f-6).
  - **e** Hẹn thứ Hai 30/11: trước đó ở A; `quetLenhDenHan` ngày 30/11 → B.
  - **g** (N261) lớp nguồn có 2 HV đi 2 lớp: mỗi Case về đúng GV lớp mình.
  - **h** Cuối khoá cả lớp (`chotCaLop`) và Học tiếp sang lớp khác: như a, khoá theo lộ trình mới.
  - **i** A nghỉ việc: y như trước (`prN219A2`, T07 của `prN140` không sửa một dòng).
  - **k** Dòng cờ 0 dựng tay: vẫn chờ kỳ cuối rồi mời nhận.
- [ ] **Phép cũ phải viết lại theo luật mới** (mỗi chỗ ghi "43b thay N140"), không xoá ca nào: `prN140` (T06, T08, T08b, T24, T25c), `prDot32e` (1 đến 4, 7, 8, 10 đến 14), `prDot32f` (1, 2, 4, 7 đến 9, 12, 18), `prDot34`, `prN83ViecCu`, `prPhanCongGv`, `donLuong`, `prDot24d`. Ca nói về mời nhận mà luật cũ còn chạy thì dựng bằng `henChuyenCase` không cờ. Commit `43b: Case sang GV mới đúng ngày`.

### Việc 3 · Đổi GV: số trong tin và hộp Lưu
- [ ] `chonViecChuyen`: mục `giu` kèm `soPa` (PA sẽ đi theo). `chuyenViecKhiDoi` cộng vào `nhan` những Case sang thẳng, nên tin sẵn có "Bạn nhận [lớp] · n Case · n PA" (`baoNhanLop`) đúng số, kể cả lưu nhiều lớp. **Không gửi tin thứ hai.**
- [ ] `sanLo` và xem trước bỏ lượt `kyCuoiXong`. `casePaLuuPc`: loại `nhan` cho người mới, `giu` / `cho` bỏ; hộp Lưu ghi "Nhận ngay" hoặc "Từ {tuần}". Bỏ `soGiu`, `soTha`, `nguoiGiu` nếu không còn ai đọc.
- [ ] **Đỏ `43b-3`:** A dạy Writing có 2 Case, 3 PA (1 Bổ trợ) → lưu B "hôm nay": B có 1 tin "… · 2 Case · 2 PA", 0 tin `case_nhan`; hộp xem trước cùng số; Hoàn tác lượt lưu → cả DB như trước; đổi A → B → A trong ngày → Case ở A. Hẹn tuần sau: trước ngày đó ở A. Commit `43b: đổi GV nhận Case ngay`.

### Việc 4 · Một tin "Nhận Case · n HV"
- [ ] Trong nhánh sang thẳng của `banGiaoCaseCho` (tham số `o.khongTin` cho đường đổi GV): mỗi (GV mới, lớp HV đang học) một tin, `nhom: 'viec'`, `kind: 'case_giao'`, `entityType: 'class'`, `dedupKey: nhan_case:{lớp}:{GV}:{ngày}`, tên "Nhận Case · n HV", dòng dưới "[lớp] · từ [GV cũ]". `n` đếm lại từ DB: HV của lớp có `chuyen_lop:moc` hôm nay và Case đang do người đó giữ, một câu. Bấm mở Hồ sơ Lớp. Người bấm chuyển lớp là chính mình thì không gửi.
- Tin "Nhận Case" là tin, không phải việc cần Hoàn thành. `tinChuong.ts` thêm khoá `nhan_case:` cạnh `case_nhan:`. Tin gắn lớp nên bản chụp của `hoanTacChuyenNgay.ts` (`lopTin`) đã có.
- [ ] **Đỏ `43b-4`:** 3 HV (4 Case của B) chuyển lần lượt cùng ngày → B có đúng 1 tin "Nhận Case · 3 HV"; Hoàn tác HV cuối → "2 HV"; Hoàn tác hết → 0 tin. HV không Case → 0 tin. Lớp xếp GV sau → tin lúc Case sang. Commit `43b: một tin nhận Case`.

### Việc 5 · Case nói "Nhận từ", kỳ "Chuyển lớp", "Chờ phân công GV"
- [ ] Mở rộng câu `docBanGiao` trong `caseDetail` (vẫn một câu) lấy thêm `chuyen_lop:moc` mới nhất và mọi `chuyen_lop:action_due` của PA trong Case:
```ts
nhanTu: { ten: string; ngay: string; vi: 'chuyen-lop' | 'doi-gv' } | null;
kyChuyen: { paId: number; han: string; ngay: string; ten: string; no: boolean; vi: 'chuyen-lop' | 'doi-gv' }[];   // no = đã quá hạn lúc chuyển
```
- `vi` = `doi-gv` khi người cũ từng dạy chính lớp HV đang học (`teacher_assignments`), còn lại `chuyen-lop`. `nhanTu` null khi chủ hiện tại không phải người nhận của mốc đó.
- `banGiao.trangThai` thêm `'cho_gv'` (dòng cờ 1, chưa có người): `{ lop, mon }`; quyền sửa của GV cũ giữ. Lớp có GVCN giữ thay thì `choGvMon: true` (dùng `COT_THIEU_GV_MON`).
- [ ] **Đỏ `43b-5`:** ca 2a → `nhanTu.ten` là A, ngày 23/11/26, `chuyen-lop`; `kyChuyen` 1 dòng hạn 01/12, `no: false`; ca 2b `no: true`; đổi GV cùng lớp → `doi-gv`; về lại A → `nhanTu.ten` là B; ca 2d → `cho_gv`. `GET /cases/:id` không thêm câu. Commit `43b: Case ghi nhận từ ai`.

### Việc 6 · Ba lỗi nhỏ
- [ ] **Kết thúc lớp** (`ketThucLop`): trước mọi `canXacNhan`, đọc các quyết định đến lớp đang chờ; có cái mà `quyenLenh(p, l)` sai thì báo ngay "{n} HV hẹn chuyển từ {lớp} sang lớp này. Nhờ {tên} huỷ trước." {tên}: quyết định Head chốt thì `nguoi_ra_lenh` còn làm, không thì `headCua(chi nhánh lớp nguồn)`. Quyền không đổi, chỉ báo sớm và đúng người.
- [ ] **Lời mời mất** (`chuyenViecNguoiNghi`, `traLaiViecNguoiNghi`): trước `giuVaTha`, đọc dòng `cho_nhan` cũ của các Case đó, cất vào mục `g` (`cho`, như mục `n`). Khôi phục: có `cho` thì **trả dòng về y cũ** (loại, người mời, hạn, `luc`) và `baoNhanCase`, thay vì xoá.
- [ ] **Hạn BPXL** (`traHanNhanTin`): hạn trả về lần theo các bản `ghi_dao` cùng việc **đã hoàn tác** (`dao_luc` khác NULL), tới hạn gốc; chạy cả khi `truoc.han === sau.han`. Chỉ đọc bản ghi của việc đang trả.
- [ ] **Đỏ `43b-6`:** Admin chi nhánh kết thúc lớp có 1 HV hẹn tới từ chi nhánh khác → 400 ngay lần gọi đầu, có tên Head chi nhánh nguồn, không có hộp hỏi, DB không đổi; Head có quyền cả hai → hộp như nay. Case chờ B nhận, A nghỉ, khôi phục sau 5 phút → vẫn chờ B, đúng hạn cũ, một chuông. Hạn 03/12, lượt 1 → 06/12, lượt 2 → 13/12: hoàn tác 1 rồi 2 → 03/12; 2 rồi 1 → 03/12; chỉ hoàn tác 1 → 13/12; hai lượt cùng 06/12 → 03/12. Commit `43b: ba lỗi quanh chuyển lớp`.
- [ ] **Thử trên bản chép `mig.sqlite` (K22):** chép ra scratchpad; 10 HV có Case, mỗi HV đi, về, Hoàn tác từng bước, so cả DB; đếm dòng `cho_*` cũ trước và sau (15 · 11 · 1 ở bản 25/12) phải y nguyên. Cloud không có bản chép thì ghi rõ phần nợ để PTA chạy.

## 5. PR 43b-2

### Việc 7 · Case, xem trước chuyển lớp
- [ ] `ThanCase`: dòng "**Nhận từ {tên}** · W4 NOV · Chuyển lớp"; `cho_gv`: "**Chờ phân công GV** · {tên} giữ Case tới khi {lớp} có GV {môn}"; `choGvMon`: "**Chờ phân công GV** {môn}". `buildLichSu` thêm dòng kỳ: "Kỳ đến 01/12/26 · Chuyển lớp", hoặc "Chưa làm · {GV cũ}" khi `no`. `KhoiBanGiao` giữ cho Case cũ và GV nghỉ.
- [ ] `xemChuyenLop` trả `caseDoiGv: { mon, cu, moi: string | null }[]` từ `openCases`, `goiY` đã đọc (0 câu thêm). `ChuyenLopPanel` (một và nhiều HV) vẽ khối **Case đổi GV**: kỹ năng · GV cũ → GV mới; chưa có người thì "{GV cũ} giữ · Chờ phân công GV". `dongKhiChuyen` bỏ câu "làm nốt kỳ cuối rồi bàn giao" ở nhánh chuyển thường.
- [ ] `huongDan/gv.ts`: bốn chỗ nói "kỳ cuối" sửa theo luật mới. Bản Anh `dot43b.ts`.
- [ ] **Đỏ `43b-7`:** `dongKhiChuyen({ soCase: 2, dongCase: null, … })` không chứa "kỳ cuối"; nhánh `ft`, `normal` giữ nguyên chữ; quét `huongDan` không còn "kỳ cuối" ở mục chuyển lớp, đổi GV. Commit `43b: hiện Case đổi GV`.

### Việc 8 · Panel Bàn giao 720 px, theo khung `A.VE.bg`
- [ ] `BanGiaoGvPanel` (hai chỗ `rong="toan"`) và `BangGvbm` bỏ `rong` riêng, theo 720 của 39a-2.
- [ ] Hai panel dùng chung `HangHvBanGiao` (`banGiaoChung.tsx`) thay cột danh sách trái: mỗi HV một mục, nút mở của 39g, tên, trạng thái bên phải ("✓ Xong 26/12/26", "Còn thiếu Reading"). Mở sẵn HV đầu còn thiếu; một HV thì không có nút mở. Ruột từng HV giữ nguyên thành phần đang có. Hai ô môn cạnh nhau xếp dọc.
- [ ] Chữ "chưa ghi", "Thiếu …", "–" dùng màu chữ mờ, không `text-soon`. Vàng chỉ còn "Cần làm lại"; quá hạn vẫn đỏ. Việc bàn giao quá hạn mà HV đã sang lớp: thêm "Case đã sang {GV mới} từ {tuần}".
- [ ] **Đỏ `43b-8`** (đọc mã): không `rong="toan"` ở hai tệp; không `text-soon` ở trạng thái thiếu. Chụp 720 px: không cuộn ngang, chữ không đè cột. Commit `43b: panel Bàn giao 720`.

### Việc 9 · Chốt lộ trình: ba ô áp chung ở hàng đầu bảng
- [ ] `CuoiKhoaLop`: "Chọn tất cả" từ `thanhCt` vào hàng đầu của `.ck-lg`, dùng subgrid nên thẳng cột; hàng luôn có để tích không làm bảng nhảy. Tích từ 1 HV: "{n} đã chọn · {k} sẵn sàng chốt · Bỏ chọn" + `apHuong`, `apLop`, `apTuan` đúng ba cột Bước tiếp, Lớp mới, Tuần; `apNgayNut` trong ô Tuần như dòng HV; `apKv`, `apVang` ở dòng ngay dưới, cùng dải. Ba chip Lọc đứng yên trên bảng.
- [ ] Lớp mới, Tuần khoá khi chưa chọn Bước tiếp hoặc các HV khác Bước tiếp (`lan-6.md` mục 4). Nay `huongAp` lấy của HV đầu: đổi thành bước chung của mọi HV đã tích, khác nhau thì rỗng. Vai GVCN: `nxChungO` vào ô Nhận xét của hàng này. Dưới 768 px giữ `apSheet`.
- [ ] **Đỏ `43b-9`** (hàm thuần `huongChung(ds: readonly (string | null)[]): string`): `['len_lop','len_lop']` → `len_lop`; `['len_lop','dung']` → `''`; `[]` → `''`. Đo trên màn 1440 và 1280, hai bản (trang, panel): mép trái ba ô lệch cột tương ứng ≤ 1 px. Commit `43b: áp chung ở hàng Chọn tất cả`.

### Việc 10 · Khép
- [ ] Kiểm "hiện ở cả hai lớp" với dữ liệu 42b: HV sắp đi có ở lớp cũ (`chieu: 'di'`) và lớp mới (`'den'`); đã sang mà bàn giao còn nợ thì lớp cũ vẫn còn dải. Thiếu thì sửa ở `daiLop`, không vẽ màn mới.
- [ ] Gộp main, `npm run check`, `/ponytail-review`, `khop-khac.md`, `ban-giao-43b-2.md`. Commit `43b: khép`.

## 6. Thao tác cũ → mới

| Cũ | Mới |
|---|---|
| GV mới bấm Tiếp tục / Dừng hẳn mới có Case | Có Case ngay; muốn dừng thì dừng như Case thường. Nút cũ còn cho Case đang treo, GV nghỉ |
| GV cũ ghi nốt kỳ cuối; Head "Bàn giao ngay" | Không cần nữa ở chuyển lớp, đổi GV; còn ở Case đang treo, GV nghỉ |
| Mỗi Case một chuông "Nhận Case …" | Một tin "Nhận Case · n HV"; đổi GV: số nằm trong tin nhận lớp |
| Ô Tạo bàn giao, ngay hôm nay, nhiều HV, Hoàn tác | Giữ |
| Ghi câu từng môn, bỏ / khôi phục môn, Dùng cho n HV, Giữ và lưu, Mở lại, Xác nhận · việc tiếp, Chi tiết | Giữ, đổi chỗ đứng |
| Danh sách HV bên trái panel Bàn giao | Từng HV gập mở |
| Thanh "Áp cho n HV" riêng | Hàng đầu bảng; kỳ vọng FT, Mở lớp mới, Ngay hôm nay, Bỏ chọn giữ |

## 7. Năm chỗ dễ sai

1. Cờ lọt vào đường GV nghỉ: Case bỏ qua Head làm thay. → `43b-2i`.
2. Lớp chưa có GV mà vẫn đổi chủ hoặc xoá dòng giữ: Case mất người. → `43b-2d`.
3. Kỳ dở thành "Chưa làm" của một trong hai người, hoặc kỳ quá hạn biến mất khỏi GV cũ. → `43b-2a`, `43b-2b`.
4. Hoàn tác để sót: PA, hạn, khoá chống trùng, tin, dòng giữ cũ bị ghi đè. → `43b-2c`, `43b-3`, `43b-4`, bản chép thật.
5. Case đang treo trên bản thật tự sang khi lên bản. → `43b-2k`, đếm `cho_*` ở Việc 6.

## 8. Tốc độ + compute

- **Chuyển một HV ngay:** trần 125 câu / HV (`prOv13l`), 150 lượt mạng (`TRAN_LUOT_GHI.chuyenLop`). Bớt `kyCuoiXong` (2 câu), thêm `chotTruoc` (17 câu đo 08/12, một lần mỗi chi nhánh mỗi request, chỉ khi có Case sang). Ghi số trước, sau; vượt thì nâng trần đúng số đo và nêu trong PR.
- **Lưu phân công 8 lớp:** `TRAN_GHI_LO.luuPhanCong8Lop`; đổi chủ một lần cho cả lô (`giuCaLo`), không theo lớp. **Quét khi đọc:** không có dòng tới mốc thì vẫn một câu như nay.
- **`GET /cases/:id`, xem trước chuyển lớp:** 0 câu thêm. Đo dòng đọc `/my-work` của GV, Head trước và sau: không tăng.

## 9. Câu cần PTA quyết

| # | Câu | Khuyến nghị; chưa có trả lời thì làm theo |
|---|---|---|
| ① | Phiếu chỉ ghi "khi KHÔNG tích". Có tích thì Case cũng sang đúng ngày? | Có. `luat-moi.md` mục 10 đã ghi "Có tích mà GV cũ quá hạn: Case vẫn sang đúng ngày", khung cũng vẽ vậy. Bản chép có 155 / 156 lần chuyển để tích: chỉ làm nhánh không tích thì gần như không ai thấy đổi |
| ② | 26 Case đang treo (15 chờ kỳ cuối, 11 chờ nhận) | Để chạy nốt luật cũ (N325). Thả hết một lượt là đổi dữ liệu thật: phải hỏi chủ SP |
| ③ | Khung có việc "Nhận Case" phải Hoàn thành; luật chỉ có tin | Theo luật: chỉ tin, không thêm việc |
| ④ | Khung có "Không cần bàn giao" cho cả HV; web bỏ từng môn | Không thêm: bỏ từng môn đã đủ, bỏ cả phiếu là đổi luật bắt buộc nhận xét |
| ⑤ | Ô GV để trống rồi mới xếp người khác: nay Case ở lại GV cũ mãi (bản chép có 4 Case mà chủ không dạy lớp HV đang học, không dòng chờ) | Làm kèm Việc 2: ô để trống thì ghi dòng cờ 1 không người nhận, xếp GV là sang. Đúng N465, không đụng 4 Case cũ |

**PTA 26/12:** mọi câu theo khuyến nghị. Câu ②: 26 Case đang treo chạy nốt luật cũ; muốn thả hết một lượt là đổi dữ liệu thật, chờ chủ SP.

## 10. Lời giao

Hai phiên, chạy lần lượt. Phiên 43b-2 dán cùng đoạn dưới, đổi: `43b-1` → `43b-2` · xhigh → high · nhánh `claude/dot-43b-2-ban-giao` · danh sách PR cần có → "43b-1, 42b-2, 39g, 41c" · "Việc 1 đến 6" → "Việc 7 đến 10".

```text
Bạn làm phần 43b-1 của Đợt 43 trong repo PISA Tracking. Model Opus 5.6, effort xhigh (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt. Chủ SP đang đi vắng: đừng hỏi, chỗ chưa rõ ghi [XM] rồi làm tiếp.
1. `git fetch`, tạo nhánh `claude/dot-43b-1-sang-thang` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/43b-chuyen-lop.md` và các PR 39b-3, 36b, 42a. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `ke-hoach.md` cùng thư mục, mục 3 và phiếu 43b; rồi `43b-chuyen-lop.md`: các mục đầu, dòng "PTA" ở cuối mục 9 nếu có (thắng khuyến nghị), và đúng phần của bạn: Việc 1 đến 6. Đọc `../2026-12-25-dot-32/ke-hoach.md` mục 32e, 32f, `../2026-12-25-gop-y-buoi-hop/ban-giao-dot-33d.md`, `../2026-12-25-dot-36/ban-giao-36b.md` và N140, N219, N261, N325, N465 trong `plan.md` (tìm bằng grep). Số dòng có thể đã lệch: tìm theo tên hàm.
3. Phần này đổi người giữ Case trên dữ liệu thật. Phép kiểm cũ chỉ sửa ở ca luật đã đổi, ghi rõ "43b thay N140"; ca khác đỏ là lỗi của mình. Không đổi quyền. Không migrate; thấy phải migrate thì dừng và báo.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên, dựng khung bằng `node thiet-ke/v75/dung.mjs <tệp ra>`, chọn màn 11; mọi thao tác web đang có phải còn (K11); chụp 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `ban-giao-43b-1.md` cùng thư mục (có mục "Để bấm thử cuối", phần thử bản chép thật còn nợ); push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19 (nhóm A, G, E theo `docs/pta/cau-hoi-logic.md`), dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.
Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Kho công khai: không ghi tên thật HV, GV. Commit và PR không có dòng ghi công.
```
