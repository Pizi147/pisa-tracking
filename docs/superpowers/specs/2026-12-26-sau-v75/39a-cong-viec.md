# 39a · Trang Công việc: cây hạng mục, một hàm đếm Chấm Test, tên việc rõ, Admin ba góc nhìn

> **Khung v75 đã duyệt 26/12 (N506).** Chỗ bấm và nút mở theo `DESIGN.md` T6, T7 (phiếu 39g làm). Làm bằng `superpowers:subagent-driven-development` hoặc `superpowers:executing-plans`, từng việc một; skill `karpathy-guidelines`, `ponytail` (lite ở phần giao diện). Số dòng ghi theo main `38167cc47`, lệch thì tìm theo tên hàm.

## 1. Đích và cách làm

**Đích:** mọi vai mở Công việc thấy cây bốn hạng mục (việc chấm nằm trong Học thuật, N495 ⑫), một con số "Chấm Test n" giống nhau ở mọi màn, và đọc tên việc là biết việc đó về chuyện gì.

**Cách làm:** đổi bảng hạng mục ở `shared/domain/tongQuan.ts` rồi sửa mọi nơi đang suy ra "học thuật" từ nhóm; đặt luật đếm Chấm Test vào một hàm thuần, mọi nơi lọc bằng hàm đó. Dòng Chấm Test chỉ gộp để nhìn ở web, khoá việc ở máy chủ giữ nguyên để chuông, giao người, link cũ không đổi. Tên việc do một hàm trả ba phần (việc, đầu việc chính, mẩu nhạt), mọi màn cùng gọi.

**Ba PR nối nhau** (trước là hai; bỏ hạng mục Chấm bài thêm 9 tệp nên cây tách riêng một PR):

| PR | Nhánh | Gồm | Vào main thì mở được |
|---|---|---|---|
| **39a-1** | `claude/dot-39a-1-cay` | Việc 1–2: cây hạng mục, link cũ, hướng dẫn | 39a-2 |
| **39a-2** | `claude/dot-39a-2-cham-test`, cắt từ main sau 39a-1 | Việc 3–8: hàm đếm, dòng Chấm Test, chip, Admin, khung panel 720 | 40a, 40c, 41c |
| **39a-3** | `claude/dot-39a-3-ten-viec`, cắt từ main sau 39a-2 | Việc 9–12: tên việc ở mọi màn | 39d, 42a, 43b |

- Model: Opus 5.6 · high. Phương án B: Sonnet 5.6 · xhigh. Migrate: **không**.
- Đổi quyền: **có**. 39a-1 đổi bộ lọc việc Admin thấy ở hồ sơ GV (kết quả phải như cũ), 39a-2 cho Admin xem theo người (vẫn đúng loại việc đang được xem) → PTA chạy `/security-review` cả hai.
- Phải vào main trước: 35c, 36c (đã vào).
- Không chạy cùng lúc: 39d (chung `giaoViec.ts`, `TabTheoDoi.tsx`) với 39a-3; 40a (`canCham.ts`), 41b, 41c, 42a, 42c, 43b với cả ba PR.
- `ke-hoach.md` ghi khung panel 720 ở 39a-1; nay nằm ở 39a-2 (Việc 7).
- Không thuộc phiếu: đầu mục "Bạn giao" ở Đang theo dõi (42a) · khối "Chưa chấm đủ", hộp chấm (40a) · nút Chấm Test ở Danh sách (40c) · khung việc vừa sinh (42e) · việc Chốt cuối khoá (web không có).

**Nguồn phải đọc:** `ke-hoach.md` mục 3 và phiếu 39a · `../2026-12-26-gop-y-v75/ten-viec.md` (cả tệp) · `lan-1.md` mục B, khối cuối · `lan-2.md` B1, B2 · `lan-3.md` mục B · `plan.md` N495 ⑥ ⑫ · `../2026-12-25-gop-y-buoi-hop/luat-moi.md` dòng 15–25, 143–162 · khung `thiet-ke/v75/y/c-2-cv.js`, `c-0-chung.js` (hàm `C.conCham`, `chamViec`), màn 12 `c-12-bang.js`.

## 2. Bảng tệp

**39a-1**

| Tệp | Chịu trách nhiệm |
|---|---|
| `shared/domain/tongQuan.ts` | bốn hạng mục, mục con, khoá cũ, `laViecCham`, `laViecHocThuat` |
| `shared/domain/luuTru.ts`, `tongQuanVai.ts`, `vanHanh.ts` | nơi suy từ nhóm / mã mục |
| `shared/domain/dieuHuong.ts`, `server/src/worklist/tongQuan.ts`, `web/src/modules/worklist/TongQuanVai.tsx` | link "chỉ việc chấm" |
| `server/src/worklist/mywork.ts`, `moViec.ts` | tập ẩn của CX, `viecQuanLy`, khoá dòng gộp cũ |
| `server/src/giaoVien/hoSo.ts` | Admin ở hồ sơ GV chỉ thấy việc chấm |
| `web/src/modules/congViec/LopCuaToi.tsx`, `CotMuc.tsx`, `DanhSachViec.tsx`, `worklist/NhomViec.tsx` | chip, hình mục, hộp chọn hạng mục |
| `web/src/modules/classes/ClassOverviewPage.tsx`, `ThanhViecLop.tsx`, `yThuc/ClassYThucCard.tsx`, `students/DanhSachHvLop.tsx` | khối Ý thức của lớp không mất SOS; chip Học thuật của lớp có cả việc chấm |
| `shared/huongDan/gv.ts`, `ql.ts`, `admin.ts`, `index.ts`, `shared/i18n/en/cvM1.ts` | hướng dẫn, bản Anh |

**39a-2**

| Tệp | Chịu trách nhiệm |
|---|---|
| `shared/domain/chamDiem.ts`, `server/src/cham/demChamTest.ts` (mới) | `vaoChamTest`: bài nào được đếm; `demChamTest`: tổng, theo lớp, theo tuần, phần chung |
| `server/src/worklist/mywork.ts`, `cham/canCham.ts`, `classes/dongHocVien.ts` | lọc bài chấm, trả `chamTest`, cùng một luật |
| `shared/domain/gopViec.ts`, `web/src/modules/congViec/vuaXong.ts` | gộp dòng Chấm Test để nhìn |
| `web/src/modules/congViec/DanhSachViec.tsx`, `lamTaiCho.ts`, `HoTroHocVienTab.tsx`, `LopCuaToi.tsx`, `CaseLo.tsx` | dòng, bấm mở, Admin, chip, hàng kỹ năng |
| `web/src/ui/KhungPanel.tsx`, `index.css`, `ClassOverviewPage.tsx`, `StudentDetailPage.tsx` | một bề rộng 720, nhãn / giá trị, hàng kỹ năng |
| `shared/huongDan/gv.ts`, `shared/i18n/en/cvM1.ts` | hướng dẫn, bản Anh |

**39a-3:** `shared/domain/tenViecDu.ts` (mới), `index.ts`, `tongQuan.ts`, `gopViec.ts`, `congViec.ts`, `baoPhTvv.ts`, `chuong.ts`, `viecSeGiao.ts` · `server/src/worklist/{mywork,giaoViec,moViec,tuyenChinh,theoDoiViec}.ts`, `yThuc/{tuyen,baoPhTvv}.ts`, `ops/thuNhacViec.ts`, `classes/{tinLuotChuyen,lienPhongBan,phanCongGv}.ts` · `web/src/modules/congViec/{DanhSachViec,TabTheoDoi,PanelBaoPhTvv,PanelBaoPhNhieu,PanelNhanTin}.tsx` · `shared/i18n/en/cvM1.ts`.

**Phép kiểm mới:** `server/src/tests/prDot39a1.tests.ts` (`runPrDot39a1Tests`), `prDot39a2.tests.ts`, `prDot39a3.tests.ts` (tên hàm cùng cách), khuôn như `prDot46.tests.ts` (mỗi ca trong giao dịch cuộn lại), thêm dòng `bocTep` ở `run.ts`.

**Lệnh chạy một tệp** (dùng ở mọi việc, thay tên tệp):
```
node node_modules/typescript/bin/tsc -p tsconfig.build.json && PISA_CHI_TEP=prDot39a1 node dist-server/server/src/tests/run.js
node node_modules/typescript/bin/tsc -p tsconfig.web.json --noEmit
```
Đỏ trước = tệp in "✗" đúng tên phép kiểm; xong = mọi dòng "✓", mã thoát 0. `npm run check` đầy đủ chỉ một lần mỗi PR, sau khi gộp main (K20).

## 3. Các việc

### PR 39a-1

**Việc 1 · Cây hạng mục.** Tệp: mọi tệp mã của bảng 39a-1.
- `NHOM_VIEC` còn **bốn** nhóm, bỏ `cham-diem`: `case-hoc-thuat` "Học thuật" · `y-thuc` "Ý thức & PH" · `ho-so` · `van-hanh`. Số của Học thuật = số Chấm bài cũ + số nhóm cũ, theo đơn vị đếm đang có (`donViDem`).
- `MUC_CV` mới, đúng thứ tự:
  - Học thuật: `cham-test` "Chấm Test" (thay `mock`, `pf`, `cp`) · `cham-cheo` "Speaking chung" · `nhan-case` · `mo-ta` · `pa` · `kq-pa` · `phoi-hop` "Phối hợp SOS" · `tinh-hinh` "Tình hình học tập" · `ky-vong` "Xét kỳ vọng sau lên FT" · `khac-case`. Bỏ `khac-cham`: một nhóm chỉ một "Khác" (`khacCua` lấy mục `khac-` đầu tiên của nhóm, để hai thì việc mới rơi nhầm).
  - Ý thức & PH: `vi-pham` · `bao-ph` · `khac-yt`. Hồ sơ, Vận hành như nay, bớt `ky-vong`.
- `MUC_CUA_LOAI`: `score` → `cham-test`; `yt_hoi_tinh_hinh` → `tinh-hinh`. Họp của lần xử lý vi phạm (`xuLyId`) vẫn ở `vi-pham`.
- Khoá việc tay đã lưu, `HANG_MUC_CU`: thêm `mock`, `pf`, `cp` → `cham-test`, `khac-cham` → `khac-case`; **bỏ** dòng `'tinh-hinh': 'bao-ph'`. Mục tự thêm đang gắn `khac-cham` tự về Học thuật qua `lonCuaHangMuc`. `NhomViec.tsx` 19 bỏ `cham-diem`.
- Link cũ `?nhom=` (web không có tham số `muc` cho việc này), `TAB_CU`: `cham-diem`, `cham-cheo`, `mock`, `pf`, `cp`, `xep-lich`, `kq-meeting`, `phoi-hop`, `tinh-hinh`, `ky-vong` → `case-hoc-thuat`.
- Link nay dùng `nhom=cham-diem` để mở **riêng** việc chấm đổi sang `loai=score` (bộ lọc loại đang có, `HoTroHocVienTab.tsx` 184): `DUONG_CHAM_CU`, `duongChamCu` (`dieuHuong.ts` 127–133), "Bài quá hạn nhập điểm" ở Tổng quan (`worklist/tongQuan.ts` 139). Không đổi thì bấm "3 bài quá hạn" ra cả Case. `TongQuanVai.tsx` 512, 515 là panel của Admin → `nhom=diem`.
- `export const laViecCham = (it: ViecCoMuc): boolean`: mục `cham-test`, `cham-cheo`. `export const laViecHocThuat = (it: ViecCoMuc): boolean`: `laViecCham` hoặc `nhan-case`, `mo-ta`, `pa`, `kq-pa`, `khac-case` (đúng nghĩa "Chấm bài hoặc Case" trước phiếu này). `laViecHocThuat` thay phép so nhóm ở `mywork.ts`: `viecQuanLy` 2661, CX "Tất cả" 2571, quyền sửa Case 2799, 2843.
- Admin ở hồ sơ GV (`hoSo.ts` 38–39, 331–333): lọc bằng `laViecCham` trên từng dòng **trước khi** đếm, thay `nhom === 'cham-diem'`; đổi thành `nhom === 'case-hoc-thuat'` là lộ Case, SOS. Tham số `nhom` cũ đi qua `tabTuThamSo`, không trả 400.
- Phân tích › Vận hành: `nhomVh('bai')` → `case-hoc-thuat`; bảng và Excel còn bốn cột nhóm, tổng "Chưa làm" không đổi. Cột "Chấm Test đúng hạn" ở Phân tích GV là chỉ số riêng, khoá `cham-diem` của nó giữ nguyên. Quyền `phamViXemViec() === 'cham-diem'` cũng giữ. **Không thay chuỗi hàng loạt.**
- Chip theo đúng bốn hạng mục, không chip Chấm Test: Học thuật (đã cộng việc chấm) · Ý thức & PH · Hồ sơ · Vận hành. `LOAI_CHIP`, `chipViecLop` bỏ nhánh `cham-diem` đếm bài, mọi chip đếm việc (`donViDem`), Speaking chung vẫn không đếm. `ThanhViecLop.tsx` 53, 59 bỏ phép lọc việc chấm, cùng số với "Lớp của tôi" (khung v75 lượt 3 thay lời 29/11 ở khối này). Cột HV `DanhSachHvLop.tsx` 154 vẫn không kể việc chấm, lọc bằng `laViecCham` **trước khi** gọi `chipViecEm`.
- Chuông (`gomViecTheoTab`) và Lưu trữ tự theo `TAB_CV` / `NHOM_VIEC`, không sửa. Nhắc việc chia theo hạn, không theo nhóm. Cột của Admin (Điểm · Báo cáo PH…) giữ, `score` vẫn ở Điểm.
- `bangLuot.ts` `tabViecHanCua` không sửa mã: chấm có tab riêng từ sổ, việc SOS và họp SOS tự sang "Case – PA – Kết quả", tổng không đổi. `loaiTq`: `cham-test`, `cham-cheo` → `'cham'`. `luuTru.ts`: dòng `laViecCham` xếp MT mới trước, còn lại của Học thuật theo tên HV, kỹ năng, rồi MT mới. Khối PA đang chạy (432, 1270, 1282) giữ ở `case-hoc-thuat`.
- Khối Ý thức của lớp (`ClassOverviewPage.tsx` 215, `ClassYThucCard.tsx` 169): lọc theo mục `vi-pham`, `bao-ph`, `khac-yt`, `phoi-hop`, `tinh-hinh` (tập như nay), không theo tab. Số tab Ý thức của lớp bằng số dòng khối đó, không lấy từ chip.
- `moViec.ts` `timDongTheoKhoa`: khoá `gop:{mock|pf|cp}:score:…` đọc thành `gop:cham-test:score:…`, `gop:bao-ph:yt_hoi_tinh_hinh:…` thành `gop:tinh-hinh:yt_hoi_tinh_hinh:…` trước khi so.
- Phép kiểm `D39a1-1 cây`: mỗi khoá của `MUC_CUA_LOAI` ra đúng một mục có trong `MUC_CV`; bốn nhóm; Học thuật đúng 10 mục (việc "MT cũ" đã bỏ ở 47a, N500), Chấm Test đứng đầu, mỗi nhóm một "Khác"; `/my-work` của GVCN, Head: tổng `donViDem` các nhóm bằng tổng Mọi việc, không dòng nào không có nhóm. `D39a1-2 khoá cũ`: việc tay `hangMuc` `phoi-hop`, `tinh-hinh`, `ky-vong` → nhóm `case-hoc-thuat`; `pf` → `cham-test`, `khac-cham` → `khac-case`; việc tay lưu hai khoá này vẫn sửa, vẫn lưu được (`laHangMucCv`), số ở Quản trị › Hạng mục (`demTheoMuc`) đếm đủ; mục tự thêm gắn `khac-cham` hiện dưới Học thuật; việc mới chọn Học thuật › Khác lưu `khac-case`. `D39a1-3 nơi suy từ nhóm`: CX "Tất cả" vẫn thấy dòng `phoi_hop_sos`, `yt_hoi_tinh_hinh`, không thấy `score`, `no_plan` của người khác; `viecQuanLy` với `phoi_hop_sos`, `ky_vong_dau_ra` của Head = `true`; ô "Việc đúng hạn" của một GV: tổng các tab bằng trước; khối Ý thức của lớp có dòng SOS như trước; người có quyền sửa Case ở dòng SOS không đổi; Vận hành: bài chấm cộng vào Học thuật, tổng "Chưa làm" bằng trước. `D39a1-4 link cũ`: hai khoá `gop:` cũ ở trên tìm ra đúng việc; `tabTuThamSo('cham-diem') === 'case-hoc-thuat'`; link Tổng quan "Bài quá hạn nhập điểm" mang `loai=score`, tổng `soBai` các dòng mở ra bằng số ở ô. `D39a1-5 Admin ở hồ sơ GV`: GV có 2 việc chấm, 1 Case, 1 SOS → Admin thấy đúng 2 ở số và ở panel, kể cả khi gửi `nhom=case-hoc-thuat`; Head thấy 4. `D39a1-6 chip`: lớp có 2 việc chấm, 1 Case → một chip "Học thuật 3" ở cả "Lớp của tôi" và khối lớp; cột HV của HV đó chỉ đếm Case.
- Phép cũ phải sửa vì cây đổi (ghi lý do trong mô tả PR): `tongQuan` 84–100, `prVaiA` 266, 397, `prCvM1` CVM1-1, `prCvTab` CVT-1, `prCvM2b` 208, `prHangMuc` 68, 130, `hangMuc2` 14–18, `prCongViecMoi`, `donHinh` 24, `khung` 139–144, `prGv` 24, 33, `prBangVanHanh` 132–142, `prChuongV2` 171–177, `prSoLieu2511` 46, `thanhPhanChung` 426. Bốn phép so nhóm để nói "học thuật" đổi sang `laViecHocThuat` / `laViecCham`, giữ nguyên điều đòi: `prRaSoatViec` Q3, `prLoiBpxlTq` 38, `prRa15TongQuan` 41, `prOv11c` 42. Commit: `39a-1: cây hạng mục mới, khoá cũ vẫn đọc được`.

**Việc 2 · Hướng dẫn, bản Anh, băm của cây.** Câu "Chấm bài" / "tab Chấm bài" / "Chấm bài › Speaking" (`gv.ts` 21, 47, `ql.ts` 72, 582) thành "Học thuật › Chấm Test", "Học thuật › Speaking chung". Đổi `tab` của thẻ: `nhap-diem`, `cham-s`, `tinh-hinh` (`gv.ts`), `ky-vong` (`ql.ts` 239), `nhap-ho` (`admin.ts` 25), `TAB_CU.diem` (`index.ts` 162) sang `case-hoc-thuat`; câu Phối hợp SOS chỉ sang Học thuật. Bản Anh: Học thuật "Academics" · Ý thức & PH "Conduct & parents" · Chấm Test "Test marking" · Speaking chung "Shared Speaking"; bỏ khoá hết dùng. Chụp lại băm `TD4-a` ở `tocDo.run.ts`, ghi lý do "đổi nhóm / mục". `prEn`, `tocDo` xanh; số đo mục 6. Commit: `39a-1: hướng dẫn, bản Anh, băm`.

### PR 39a-2

**Việc 3 · Một hàm đếm Chấm Test.** Tệp: `chamDiem.ts`, `demChamTest.ts`, `mywork.ts`, `canCham.ts`, `dongHocVien.ts`.
```ts
// shared/domain/chamDiem.ts, cạnh khoiCham. tuanNay, weekStart = thứ Hai (ISO)
export function vaoChamTest(o: { skill: string; weekStart: string | null; overdue: boolean }, tuanNay: string): boolean
// đúng khi: overdue, hoặc weekStart null, hoặc weekStart < tuanNay, hoặc (skill === 'speaking' và weekStart === tuanNay)

// server/src/cham/demChamTest.ts
export type DemChamTest = { tong: number;
  theoLop: { classId: number; code: string; bai: number; tuan: { weekStart: string | null; periodId: number | null; bai: number }[] }[];   // tuần cũ nhất đứng đầu
  chung: { bai: number; lop: number } };
export function demChamTest(luot: readonly any[], o: { tuanNay: string; laChung: (a: any, c: any) => boolean }): DemChamTest   // luot = dòng listAttempts
export function demChamTestCua(p: Principal, o: { classIds?: number[]; homNay: string }): DemChamTest   // đọc listAttempts một lần, dùng cho 40a, 40c, 41c
```
- Đơn vị = **bài** (kỹ năng × HV). `tong`, `theoLop` lấy từ `myPendingDetail` (bài của mình); Speaking của MT / MT0 không có GV mặc định (`laChamCheo`) vào `chung`, không cộng vào `tong`.
- `mywork.ts`: đặt `vaoChamTest` trong `gomBaiChuaCham` (~1298) và `viecNhapDiemCuaEm` (~933), nên áp cả `khacDongs`: số Head thấy của một GV bằng số GV đó thấy. Bài chung (`ccDongs`) đi qua `canChamCheo` như nay. `/my-work` trả thêm `chamTest`, gập từ `attempts` đã đọc sẵn, không thêm câu SQL.
- `canCham.ts` `lichTest`: trả thêm `chamTest` (không đổi con số đang vẽ; 40a thay dải "Của bạn:" bằng số này). `dongHocVien.ts` `nhapDiemTheoEm`: lọc bằng `vaoChamTest`.
- Phân tích không đổi: sổ nghĩa vụ không đọc dòng `score` (`VIEC_CO_HAN`), chấm Test đúng hạn đọc nguồn riêng.
- **Không lọc** ở `theoDoiViec.ts` ~467: ở đó thiếu dòng nghĩa là "đã xong", lọc thì việc chấm tuần này hiện nhầm là xong. Không lọc `myPending` ở `classes.ts` 561 (ô trống trên bảng điểm, không phải số đếm).
- Phép kiểm `D39a2-1 vaoChamTest`, `tuanNay = 2026-12-21`: L tuần 14/12 đúng · L tuần 21/12 sai · speaking tuần 21/12 đúng · speaking tuần 28/12 sai · R tuần 28/12 có `overdue` đúng · `weekStart` null đúng. `D39a2-2 bốn nơi cùng số`, dựng lớp FT 3 HV thiếu điểm hai tuần, lần lượt GV L R W, GV Speaking, GVCN có dạy, Head cũng dạy: `myWork().chamTest.tong` = tổng `soBai` các dòng `score` của mình (trừ `|cc`) = `lichTest().chamTest.tong`; với từng lớp `theoLop.bai` = `demChamTestCua(p,{classIds:[lớp]}).tong`. `D39a2-3 phần chung`: S của MT tuần này không vào `tong`, có trong `chung`; S của Progress tuần này vào `tong` của GV được phân. `D39a2-4 HV đã chuyển lớp` (N475): bài MT0 ở lớp cũ tính cho lớp cũ, có ở cả bốn nơi. `D39a2-5 Đang theo dõi`: việc chấm tuần này đang được theo dõi vẫn "Chưa nhập điểm".
- Phép cũ phải sửa: phép nào dựng bài L R W **tuần này** rồi đòi có dòng ở `/my-work` (dò `prOv14c`, `prOv15d`, `prDot13`, `prBadgeCuaToi` 51, `prCvM2b`, `congViec`): dời bài về tuần trước, không nới luật. Commit: `39a-2: một hàm đếm Chấm Test cho mọi màn`.

**Việc 4 · Dòng Chấm Test.** Tệp: `gopViec.ts`, `vuaXong.ts`, `lamTaiCho.ts`, `DanhSachViec.tsx`, `HoTroHocVienTab.tsx`.
- `gopDeHien(items, nhan, homNay, xong?, gopCham = false)`, `xepDeHien` thêm cùng tham số. `gopCham` bật khi danh sách **không** có cột Phụ trách (`!coPt`, tức danh sách của chính người chấm). Khoá: tuần thi × người giữ × khoảng hạn × Khẩn. Bỏ qua dòng `|cc` và dòng không có `tuanThi`. Khoá việc máy chủ `score:…`, `gop:score:t…:c…:u…` giữ nguyên.
- Dòng gộp: Lớp = 1 hoặc 2 mã (hai hàng), từ 3 lớp "n lớp" (đủ mã ở `title`) · HV = "n bài" · Việc = "Chấm Test" + mã tuần nhạt · Hạn = hạn sớm nhất. Dòng một lớp cũng ghi như vậy, giữ ô kỹ năng.
- `export const moSangTest = (it: WorkItem, coPt: boolean): string | null` ở `lamTaiCho.ts`: dòng Chấm Test ở danh sách không có cột Phụ trách → `duongLichTest({ periodId, classId })`, từ 2 lớp thì chỉ `periodId` (lọc một lớp sẽ giấu lớp kia); còn lại `null`. `mo()` đổi trang khi khác `null`; dòng có dấu "›"; `thuTu` (Việc tiếp) bỏ các dòng này. `lamTaiCho('score')` **giữ `true`**: link chuông `?viec=score:…`, Nhắc việc, Đang theo dõi, Đã xong vẫn mở `PanelNhapDiemTuan`.
- Của GV / Tất cả (có cột Phụ trách): mỗi lớp × tuần một dòng, bấm mở panel như nay, còn đổi người, hạn, người theo dõi.
- Người chấm tự đổi người chấm (N225, `ODoiCham`) nay nằm ở đầu panel: đưa vào sau phần Việc của dòng (`DongA`), `nhomDoiCham` đã nhận cả dòng có `con`. Bấm ô này không đổi trang.
- "Speaking chung" là dòng riêng, mục riêng trong Học thuật ngay sau Chấm Test, giữ `ChamSpeakingMuc` (ô tìm, Chi nhánh khác, một lớp một dòng); chỉ đổi chữ "Speaking chấm chung" / "Speaking" thành "Speaking chung".
- Phép kiểm `D39a2-6 gộp`: 5 việc của một GV ở 3 lớp, hai tuần → hai dòng; dòng tuần cũ có 3 lớp ghi "3 lớp", tổng "n bài" bằng tổng `soBai`; 2 lớp ghi hai mã; `gopCham = false` thì không gộp. `D39a2-7 bấm`: `moSangTest` một lớp ra `periodId` + `classId`, hai lớp chỉ `periodId`, `coPt` ra `null`; Việc tiếp không dừng ở dòng Chấm Test. `D39a2-8 giữ khoá`: khoá việc sau gộp có trong `con`, link `?viec=score:…` tìm ra việc đó. `D39a2-9 tìm`: gõ mã lớp, "MT0", tên lớp HV đang học vẫn ra dòng gộp (N475). Commit: `39a-2: dòng Chấm Test gộp theo tuần, bấm sang trang Test`.

**Việc 5 · Bấm chip "Lớp của tôi" là lọc.** Tệp: `LopCuaToi.tsx`, `HoTroHocVienTab.tsx` (bộ chip và số đã đổi ở Việc 1).
- `LopCuaToi` nhận `onLoc: (tab: string, classId: number) => void` thay `onMo`: bấm chip đặt `nhom` + `lop` trên địa chỉ, bấm lại chip đang chọn thì bỏ cả hai (`aria-pressed`). Trước đây bấm chip mở việc đầu. Vào trang Test bằng dòng Chấm Test (Việc 4). Khối lớp ở Hồ sơ Lớp không có danh sách để lọc nên bấm chip vẫn mở việc đầu tại chỗ, tới 41c.
- `nhanChip`: chip chỉ có Xếp lịch họp vẫn ghi "Xếp lịch họp", nay ở cả tab `case-hoc-thuat` và `y-thuc` (BPXL, N63 ⑤).
- Phép kiểm `D39a2-10`: lớp có 2 việc chấm, 1 việc SOS → "Học thuật 3", không chip Ý thức & PH, không chip Chấm Test; bấm ra `nhom=case-hoc-thuat&lop=…`, danh sách còn đúng 3 việc của lớp đó, Chấm Test đứng đầu; bấm lại thì về đủ; BPXL thấy "Xếp lịch họp". Commit: `39a-2: bấm chip lớp là lọc danh sách`.

**Việc 6 · Admin ba góc nhìn (N487).** Tệp: `HoTroHocVienTab.tsx`; máy chủ đã nhận `nguoi`, chỉ thêm phép kiểm.
- `coPhamVi = laQuanLy` (bỏ `&& !chiChamDiem`, dòng 972); `nguoi` (170) của Admin mặc định `tat-ca`, nhớ như vai khác; `coPt` (1274) bật cho Admin khi `nguoi !== 'toi'`. Ô chọn: Của tôi · Của GV · Tất cả, không có Của TVV / BPXL.
- Loại việc Admin xem không đổi: chấm điểm và theo dõi Báo cáo PH. `gopDiemAdmin` (gộp nhiều GV một dòng) chỉ chạy ở Tất cả; ở Của GV để từng GV một dòng. Đã xong của Admin giữ như nay (`qsDx` 540–541 không gửi `nguoi`).
- Phép kiểm `D39a2-11 quyền Admin`: `/my-work` của Admin với `toi`, `gv`, `tat-ca`: mọi dòng thuộc `score`, `bc_ph_dot`, hoặc việc giao cho chính Admin (đúng bộ lọc `xemViec === 'cham-diem'`, `mywork.ts` 1129–1132); không dòng Case, vi phạm, SOS nào; chi nhánh khác 403 như cũ. `D39a2-12`: Của tôi chỉ có dòng `mine`; Của GV không có dòng `bc_ph_dot`. Commit: `39a-2: Admin có ba góc nhìn`.

**Việc 7 · Bố cục.** Tệp: `KhungPanel.tsx`, `index.css`, `HoTroHocVienTab.tsx`, `CaseLo.tsx`, `DanhSachViec.tsx`.
- Panel 720 px: `--pn-w: min(60vw, 720px)` ở `.cv-trang` và `720px` ở khối `min-width: 1440px` (nay 768 / 800). Không sửa `DESIGN.md`.
- Mọi panel việc một bề rộng, kể cả khi đè lên Hồ sơ, Danh sách, Test (N495 ⑥), đặt ở `KhungPanel.tsx` ~712: bỏ nhánh 60vw (`rong60`, `PanelViec60` và chỗ bọc nó ở `ClassOverviewPage.tsx`, `StudentDetailPage.tsx`) và 960 (`viet`), đều về 720; `index.css` 743 khung thi thật 680 → 720. Chỉ `rong="toan"` giữ toàn màn (lưới nhiều HV: Tạo nhiều lớp, Chuyển lớp, Thêm HV, Xếp nhiều MT, Bàn giao đổi GV).
- Dòng đang mở không rơi khỏi màn: sau khi panel mở hoặc đổi việc (`viec` đổi), `useLayoutEffect` tìm `[data-khoa="…"]` trong `#noi-dung` và `scrollIntoView({ block: 'nearest' })`; dòng nằm trong nhóm "n HV" thì chờ nhóm xổ rồi mới cuộn. Chỉ khi `viec` đổi, không cuộn khi dữ liệu tự tải lại.
- B1: giá trị ở panel đậm màu chính, nhãn nhạt, cặp nhãn / giá trị kẻ bảng hai cột có đường kẻ: `.kgv-nhan`, `.kgv-gt`, `.khuon`. Chữ giá trị `var(--text)`, 600; nhãn `var(--text-dim)`.
- B2: `.cs-lo-tab` đủ L · R · W1 · W2 · S một hàng trong 720 px (lưới năm cột bằng nhau, bỏ `flex-wrap`), trạng thái đọc được, không cắt chữ.
- "n HV", tên HV đơn, tên HV khi mở ra: cùng lề trái; mũi tên sau chữ (web đã vậy, chỉ giữ). Số ở cột thu 76 px không đè biểu tượng khi có ba chữ số.
- Phép kiểm: `D39a2-13 Việc tiếp` (hàm thuần `viecTiepTheo`): danh sách A · nhóm 3 HV · B đi A → HV1 → HV2 → HV3 → B, HV2 xong giữa chừng vẫn tới HV3. Đo trên trang thật ở 1280 và 1440 bằng `scripts/do-khung.mjs`: panel 720 ± 1 ở Công việc, Hồ sơ HV, Hồ sơ Lớp, Test, viết Báo cáo PH, khung thi thật, không thanh cuộn ngang; lề trái ba loại tên lệch ≤ 1 px; năm ô kỹ năng cùng `top`; mở việc thứ 25 của danh sách thì dòng đó nằm trong vùng nhìn thấy. Chạy thêm `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa, dán kết quả vào PR. Commit: `39a-2: panel 720, dòng đang mở luôn thấy, trường kẻ bảng`.

**Việc 8 · Hướng dẫn, bản Anh, số đo.** Câu hướng dẫn chấm bài: bấm dòng Chấm Test là sang trang Test. Bản Anh cho chữ mới. Chụp lại băm `TD4-a`, ghi lý do: bài tuần này rời danh sách, thêm `chamTest`. Số đo mục 6. Commit: `39a-2: hướng dẫn, bản Anh, số đo`.

### PR 39a-3

**Việc 9 · Một hàm dựng tên việc.** Tệp: `tenViecDu.ts`, `tongQuan.ts`, `gopViec.ts`, `mywork.ts`, `giaoViec.ts`, `tuyenChinh.ts`, hai tệp `baoPhTvv.ts`, `congViec.ts`, `moViec.ts`.
```ts
export type TenViecDu = { viec: string; dau: string | null; nhat: string | null };
export function tenViecDu(it: ViecCoTen, o?: { dauMuc?: string | null }): TenViecDu   // dauMuc: tên đầu mục đang đứng; phần nào trùng đúng chữ thì để trống phần đó
export const chuTenViec = (x: TenViecDu): string   // "Nhận thông tin · Chuyển lớp" (không mẩu nhạt): chuông, thư, hộp báo
export function tenViecNhom(ds: readonly TenViecDu[]): TenViecDu   // dòng "n HV": phần nào mọi HV giống hệt mới giữ
```
- Chữ của từng loại việc: chép đúng cột "Đề xuất (một HV)" và "Đề xuất (n HV)" ở `ten-viec.md` mục 2; mục 3 của tệp đó giữ nguyên tên. Việc giao tay có tên người gõ: tên đó luôn thắng (N167).
- Sửa bốn lỗi gốc (mục 4 của `ten-viec.md`): bỏ luật cắt mẩu trùng tên mục khi đầu mục là khoảng hạn (`DanhSachViec.tsx` 713) · `chiGiao` (`mywork.ts` ~1092) gắn tên ngắn như đường đầy đủ · Progress / Final / Checkpoint / Case tự tạo luôn có tên việc (710) · lý do lấy từ tên việc chính, không từ tên mục (`tuyenChinh.ts` 47).
- Dữ liệu thêm vào **câu đọc đang có**, không thêm câu: lớp cũ của Nhận thông tin (`giaoViec.ts` 2686), MT của lượt SOS cho việc con đứng riêng (2916–2923).
- `khoaGopCua` của báo PH Chuyển lớp bỏ đuôi `|t{tuần}`; `timDongTheoKhoa` bỏ đuôi `|tYYYY-MM-DD` của khoá cũ trước khi so. "Vào W4 SEP" không còn ở dòng nào; tuần vào của từng HV vẫn có trong panel nhiều HV.
- **N509 (Đợt 51):** tên việc họp có "với HV" (SOS) hoặc "với PH" (vi phạm); Đợt 51 vào main trước thì dùng hàm tên của đợt đó, chưa vào thì `viec` ghi đủ như `ten-viec.md`.
- Xếp lịch họp **không bao giờ** nhận bậc: hàm chỉ đọc trường máy chủ đã trả, máy chủ không trả bậc cho phần `xep_lich` (đã có), phép kiểm giữ điều đó.
- Phép kiểm `D39a3-1 bảng tên`: một ca cho **mỗi dòng** của bảng mục 2, gồm ít nhất: báo PH Chuyển lớp → `{viec:'Trao đổi với PH', dau:'Chuyển lớp', nhat:'từ MB FT 103'}`; học lại → `nhat:'học lại từ MB FT 103'`; Nhận thông tin Đổi GV → `dau:'Đổi GV'`; Quay lại học → `dau:'Quay lại học'` (không "Chuyển lớp"); Mô tả Case của Progress → `{viec:'Mô tả Case', dau:'Progress', nhat:'W2 SEP'}`; hai việc thi thật khác tên. `D39a3-2 theo mục`: `dauMuc:'Trao đổi với PH'` → còn "Vi phạm WL3"; `dauMuc:'Chuyển lớp'` → còn "Trao đổi với PH từ …". `D39a3-3 nhóm`: hai HV khác lớp cũ → `nhat:null`; cùng lớp cũ → giữ. `D39a3-4 cùng tên giữa các vai`: một việc Nhận thông tin đọc bằng BPXL, CX, GĐCN ra cùng ba phần. `D39a3-5 gộp`: hai HV cùng lớp mới, khác tuần vào → một dòng; link có `|t2026-12-21` vẫn mở. Commit: `39a-3: một hàm dựng tên việc`.

**Việc 10 · Danh sách.** Tệp: `DanhSachViec.tsx`. `OChiTiet`, `chiTiet`, `DongCon` vẽ từ `tenViecDu`: việc thường · đầu việc **đậm** · một mẩu nhạt · ô kỹ năng. Danh sách hẹp (`co-pn`) ẩn mẩu nhạt, không ẩn chữ đậm. Bỏ nhãn "Meeting CX/GĐCN" cạnh tên HV. Xoá `DONG_TU_DAU`, `tenLoaiNgan`, `TU_DE_MUC` nếu không còn nơi gọi.
- Phép kiểm `D39a3-6 vẽ`: dựng dòng bằng `renderToStaticMarkup` như `prDot25d`: `<b>` chứa "Chuyển lớp", không có "vào W"; dòng Nhập điểm Progress và Mô tả Case Progress cùng lớp ra chữ khác nhau; chữ không lặp nhãn SOS, bậc, kỹ năng đã có ô. Commit: `39a-3: cột Việc ghi rõ đầu việc chính`.

**Việc 11 · Đầu panel, chuông, Nhắc việc, thư, Đang theo dõi.** Tệp: phần còn lại của bảng 39a-3.
- Đầu panel: `PanelBaoPhTvv.tsx` 217, `PanelBaoPhNhieu.tsx` 98–99, `PanelNhanTin.tsx` 44–62 bỏ "vào {tuần}", dùng `tenViecDu`. "Lịch MT" → "Xếp lịch", "Vi phạm bị trả lại" → "Sửa vi phạm".
- Chuông `chuong.ts` 17, 120–124, hộp giao việc `viecSeGiao.ts` 13, `tinLuotChuyen.ts`, `lienPhongBan.ts` 578, `phanCongGv.ts` 422, thư `thuNhacViec.ts` 47: dùng `chuTenViec`. Nhắc việc tách nhóm Nhận thông tin, Xếp lịch họp, Kết quả họp, Bàn giao theo đầu việc. Tên bước của tuyến (`tenBuoc.ts`) giữ.
- Đang theo dõi (`TabTheoDoi.tsx` 55, 154–160; `tuyen.ts` 294, 521, 777, 820): dòng tuyến thêm một mẩu (Vi phạm WL3 · Phối hợp SOS MT2 · Chuyển lớp → MB BE 09); một lần chuyển lớp chỉ còn dòng tuyến. Bỏ dòng trùng ở **máy chủ, sau khi** kiểm người xem mở được tuyến đó; không mở được thì giữ dòng việc chính.
- Người xem không được đọc nội dung vi phạm (BPXL, Lead BPXL): dòng "Vi phạm" không kèm bậc, ở Đang theo dõi, đầu panel, "Quay lại việc chính", chuông, thư.
- Phép kiểm `D39a3-7 BPXL kín bậc` (N298 ⑤, N218): dựng vi phạm WL3 có Xếp lịch họp; JSON của `/my-work`, `/my-work/theo-doi`, `/my-work/mo`, tuyến, chuông, thư nhắc đọc bằng BPXL và Lead BPXL không khớp `/\b(WL|RP)\s?\d|\d+ vi phạm|vi phạm \d/i`; GVCN cùng việc vẫn thấy "WL3". `D39a3-8 cùng chữ`: một việc Nhận thông tin Chuyển lớp: danh sách, chuông, Nhắc việc, thư, hộp giao việc có cùng "Nhận thông tin" và "Chuyển lớp". `D39a3-9 không mất dòng`: người chỉ theo dõi việc chính, không xem được tuyến, vẫn còn dòng Chuyển lớp. Commit: `39a-3: cùng một tên việc ở panel, chuông, thư, Đang theo dõi`.

**Việc 12 · Dọn, bản Anh, số đo.** Bản Anh cho mọi chữ mới; câu hướng dẫn nào trích tên việc thì đổi theo. Sửa phép cũ khoá chữ cũ: `prCvM1` CVM1-4, `prDot16c`, `prDot13` (N367, N390), `prDot24a`, `prDot24c` 8a, 8b, `prN282`, `hanBpxl` HB-9, `prDot33a`, `prCvTab`. Chụp lại băm `TD4-a`, số đo mục 6. Commit: `39a-3: bản Anh, phép kiểm cũ, số đo`.

## 4. Thao tác cũ → mới

| Nay | Sau | Theo |
|---|---|---|
| Chọn nhóm ở cột hạng mục, thu gọn cột, chia theo hạn / theo loại, tìm, lọc lớp | Giữ | K11 |
| Hạng mục Chấm bài ở cột trái | Bỏ; việc chấm là nhóm đầu của Học thuật, số cộng vào Học thuật | N495 ⑫ |
| Mock Test, Progress / Final, Checkpoint là ba mục | Một mục Chấm Test | 39a ý 1, 3 |
| Bấm số bài quá hạn ở Tổng quan → danh sách chỉ việc chấm | Giữ, lọc bằng loại việc | K11 |
| Phân tích › Vận hành có cột Chấm bài | Cộng vào cột Học thuật | N495 ⑫ |
| Chip "Lớp của tôi" có Chấm bài riêng, bấm mở việc đầu | Một chip Học thuật đã cộng việc chấm, bấm là lọc hạng mục + lớp | khung v75 lượt 3 |
| Panel rộng 680, 720, 60vw, 960 tuỳ màn | Một cỡ 720; lưới nhiều HV giữ toàn màn | N495 ⑥ |
| Người chấm bấm dòng Nhập điểm → panel một lớp | Sang trang Test đúng tuần (một lớp thì lọc sẵn lớp đó) | 39a ý 3 |
| Head bấm dòng Nhập điểm ở Của GV / Tất cả → panel | Giữ: đổi người từng lớp, hạn, người theo dõi | N225, K11 |
| Người chấm đổi người chấm ở đầu panel | Ngay trên dòng Chấm Test | N225, K4 |
| Link chuông, Nhắc việc, Đã xong mở panel Nhập điểm | Giữ | K8 |
| Mục Chấm Speaking: ô tìm, Chi nhánh khác, một lớp một dòng | Giữ, tên "Speaking chung" | 39a ý 3 |
| Phối hợp SOS, Tình hình học tập ở Ý thức; Xét kỳ vọng ở Hồ sơ | Sang Học thuật; khối Ý thức ở trang lớp vẫn có SOS | 39a ý 1 |
| Admin chỉ có Tất cả | Của tôi · Của GV · Tất cả | N487 |
| "vào W4 SEP" trên dòng, đầu panel | Bỏ; ghi lớp cũ | N493 |
| Đang theo dõi: hai dòng cho một lần chuyển lớp | Một dòng tuyến | `ten-viec.md` 6 |

## 5. Năm chỗ dễ sai

1. **CX, Head mất việc SOS; Admin thấy thêm Case.** Nhóm Học thuật nay gồm cả chấm, Case, SOS: chỗ nào so nhóm để suy quyền hoặc để ẩn đều sai. → `D39a1-3`, `D39a1-5`.
2. **Bài tuần này bị coi là đã xong.** Lọc nhầm ở `theoDoiViec.ts` thì việc đang theo dõi báo xong khi chưa chấm. → `D39a2-5`.
3. **Link đã gửi chết.** Mã mục và tuần nằm trong khoá dòng gộp; chuông, thư cũ mang khoá cũ. → `D39a1-4`, `D39a2-8`, `D39a3-5`.
4. **GV dạy từ hai lớp chỉ thấy một lớp ở trang Test** vì `classId` lọc hẳn trang. → `D39a2-7`.
5. **Tên việc mới làm lộ bậc vi phạm cho BPXL** ở đường ít để ý: Đang theo dõi, chuông, thư, "Quay lại việc chính". → `D39a3-7`.

## 6. Tốc độ + compute

- Đo trước và sau từng PR (số câu, ms, byte) trên bản chép `mig.sqlite`: `/my-work` của GVCN, GVBM, QL, ADMIN, TVV, BPXL, CX · `/my-work?nguoi=tat-ca` của QL, ADMIN · `/my-work/theo-doi` của QL, BPXL · `/cham/lich-test` của GVCN, QL.
- Mục tiêu: **số câu không tăng ở đường nào**, ở cả ba PR; không nâng trần ở `tocDoDuong.ts` (GVCN trang 63, QL 147). `chamTest` gập từ dòng đã đọc, ≤ 1 KB / 30 lớp. Đổi góc nhìn Admin: một lần gọi, lọc Của GV ở web như Head.
- Web: đo lần vẽ lại khi mở panel ở danh sách 200 dòng (hiệu ứng cuộn chỉ chạy khi `viec` đổi).

## 7. Câu PTA quyết

1. Việc Chấm Test cộng vào số Học thuật theo **lớp × tuần** như nay hay một cho mỗi dòng gộp như khung? Khuyên giữ lớp × tuần: cùng cách với "n HV" (N409), không đổi số ở chuông.
2. Của GV / Tất cả giữ mỗi lớp × tuần một dòng, bấm mở panel. Khuyên giữ: gộp thì Head mất chỗ đổi người, đổi hạn từng lớp.
3. Bài L R W thi **tuần này** rời Công việc, sang tuần sau mới là việc (đúng luật đếm của phiếu, khác web nay). Khuyên làm; nói với chủ SP lúc gửi ảnh.
4. "Speaking chung" giữ thành mục riêng trong Học thuật, ngay sau Chấm Test (khung vẽ chung một mục). Khuyên giữ tới 40a, vì mục này có ô tìm và Chi nhánh khác.
5. Admin mở mặc định Tất cả, nhớ lần chọn trước; Đã xong của Admin không theo góc nhìn. Khuyên vậy, không nới quyền xem.
6. Khung vẽ Phân công GV ở Vận hành, không vẽ Thi thật, MT sau ngày thi. Khuyên giữ cả ba ở Hồ sơ như web.
7. `DESIGN.md` dòng 146 (panel 800 / 768) cần PTA sửa thành 720 khi 39a-2 vào main (K15).
8. (đã chốt theo khung v75 lượt 3) "Lớp của tôi" và khối lớp chỉ có một chip Học thuật, đã cộng việc chấm. Cột của Admin vẫn là "Điểm": Admin không xem Case, SOS nên không có Học thuật.
9. (mới, sau N495) Bàn giao đổi GV đang toàn màn vì là lưới nhiều HV. Khuyên giữ tới 43b rồi đưa về 720.

**PTA 26/12:** ① đến ⑨ theo khuyến nghị. ③ đúng luật Chấm Test đã chốt (quá hạn + tuần trước, Speaking thêm tuần này); PTA đã nói với chủ SP là người dùng sẽ thấy khác.
