# 39c · Phân tích SOS theo kỹ năng × phương án, tab Phân tích lớp

> **Khung đã duyệt (N506), PTA đã trả lời ở cuối mục 7.** Giao khi 39b-2 vào main. Đọc thêm: `ke-hoach.md` mục 3 · `../2026-12-25-gop-y-buoi-hop/ghi-chep/T7-phan-tich.md` (số đếm, lỗ hổng) · khung màn 9 (`thiet-ke/v75/y/c-9-pt.*`), tab Phân tích lớp ở màn 8 (`b-3-phan-tich.js`; cột theo `lan-6.md` mục 2). Số dòng mã là của main 38167cc47.

## 1. Đích và cách làm
**Đích:** Head và GVCN trả lời được "kỹ năng nào yếu, vì sao, phương án nào có tác dụng" bằng điểm MT, không phải mở từng HV.

**Cách làm:** Một hàm máy chủ `capDiemPa` ghép mỗi PA với điểm ngay trước và điểm MT đầu tiên thi sau đó. Màn 9 cộng theo chi nhánh, màn 8 cộng theo lớp, cùng từ tập cặp đó. Cách đo cũ (mức GV chấm) giữ nguyên ở nơi khác: cột "PA hiệu quả" của Phân tích GV, chỉ số `ty-le-co-cai-thien`.

| | |
|---|---|
| Nhánh | `claude/dot-39c-phan-tich`, một PR; quá 25 tệp thì tách việc 1–5 (màn 9) và 6–8 (màn 8) |
| Model · effort | Opus 5.6 · high. B: Sonnet 5.6 · xhigh |
| Migrate · quyền | Không migrate. Quyền chỉ siết: BPXL không thấy số Case / PA ở màn 8, không gọi được đường mới ở màn 9. PTA chạy `/security-review` |
| Vào main trước | 35a (đã vào). Nên sau **39b** vì dùng `tenKhac` (tên PA "Khác"); chạy trước cũng được, xem việc 1 bước 0 |
| Không chạy cùng lúc | 41c, 42b, 42d (`ClassOverviewPage.tsx`) · 40a, 40c (nút chi nhánh `.o-cn` ở `index.css`) |

**Đã quyết, không bàn lại:** đo bằng điểm MT sau (`luat-moi.md` mục 7) · năm nhóm nguyên nhân đang có (`luat-moi.md` dòng 142) · dưới 5 HV chỉ ghi "2 / 3", không ghi %.

### Đoạn cho Hợp đồng số liệu (chép nguyên văn ở việc 8, thêm cuối mục 7 của `thiet-ke/HOP_DONG_SO_LIEU.md`)
```markdown
### Hiệu quả PA theo điểm MT sau (39c) — "Kỹ năng và phương án" (Phân tích › SOS), tab Phân tích lớp
Đơn vị: HỌC VIÊN. Hàm duy nhất: `capDiemPa` (`server/src/phanTich/capDiemPa.ts`).
| Số | Định nghĩa |
|---|---|
| Điểm trước | Lần thi gần nhất có điểm kỹ năng đó, tuần thi của kỹ năng ≤ ngày bắt đầu PA, cùng lộ trình |
| Điểm sau | Lần thi ĐẦU TIÊN có điểm kỹ năng đó, tuần thi của kỹ năng ≥ ngày bắt đầu PA + 7 ngày, cùng lộ trình. Vắng ở MT kế thì lấy MT sau nữa |
| Có MT sau (mẫu số) | HV có cả hai điểm. Thiếu một điểm là "Chưa có MT sau": ngoài mẫu, không tính là không tiến bộ |
| HV tăng điểm ở MT sau | Điểm sau > điểm trước |
| HV đạt kỳ vọng ở MT sau | `danhGiaMon` của lần thi sau: Overall đạt kỳ vọng, hoặc band kỹ năng ≥ kỳ vọng của lượt. Thiếu Overall: không tính đạt, vẫn xét tăng điểm |
Fast Track chỉ MT (`kind = 'mock'`), không MT0, không MT thêm. Lớp thường: Progress, Final, Checkpoint, so % của môn, đạt theo ngưỡng của lớp.
Ngày bắt đầu PA = `started_date`, trống thì `planned_date`. PA thuộc khoảng thời gian, lớp, chi nhánh theo ngày này (F03).
Được tính: PA đang chạy, đã xong, đã bị thay. Ngoài phép đo: PA huỷ, chờ duyệt, quy chế chưa xác nhận; Case tạm, nhập bù; HV KCK.
Một HV có nhiều PA trong ô đang đếm: lấy PA bắt đầu muộn nhất đã có MT sau, chưa có thì PA bắt đầu muộn nhất. Cộng các loại PA vì vậy có thể lớn hơn dòng kỹ năng.
"Không có PA" = Case thật không có PA nào được tính, mốc là ngày mở Case; chỉ để so, không vào số của dòng kỹ năng.
Mẫu dưới 5 HV: ghi "2 / 3", không ghi %, không được đứng "tốt nhất". KHÔNG thay `ty-le-co-cai-thien`.
```

## 2. Bảng tệp
| Tệp | Việc | Chịu trách nhiệm |
|---|---|---|
| `server/src/phanTich/capDiemPa.ts` (mới) | 1 | Ghép cặp điểm, gọn mỗi HV một cặp, đếm. Không kiểm quyền |
| `server/src/cases/effectiveness.ts` | 1 | Chỉ thêm `export` cho `unitResolver`, `historicStudentsOf`, `inAttribution` |
| `shared/domain/phanTich.ts` | 1, 2, 3, 6 | Kiểu dữ liệu; hàm thuần `tiLeCap`, `paTotNhat`, `bangXuatKyNangPa`, `gopKnLop` |
| `server/src/phanTich/kyNangPa.ts` (mới) · `routes/index.ts` | 2 | Bảng màn 9, danh sách sau mỗi số, hai đường API |
| `server/src/phanTich/tongHop.ts` · `hieuQuaPa.ts` | 2 | Trả thêm `kyNang` · `export docLoc`, `napPa` hiện tên PA "Khác" (39b để lại cho phiếu này) |
| `web/src/modules/phanTich/KyNangPhuongAn.tsx` (mới, thay `HieuQuaPa.tsx`) · `TongHopTestSos.tsx` · `ui/BangLuotPanel.tsx` | 3 | Khối màn 9, Excel, nhãn khung danh sách |
| `shared/domain/khoangThoiGian.ts` · `PhanTich.tsx` · `web/src/index.css` | 4, 5 | Khoảng mặc định 3 tháng · nút chi nhánh |
| `server/src/classes/kyNangLop.ts` (mới) · `classes/phanTichLop.ts` | 6 | Bảng màn 8; tách phần nạp bài để không đọc hai lần |
| `web/src/modules/classes/PhanTichLopTab.tsx` · `shared/domain/hocVienLop.ts` | 7 | Tab mới, ẩn với BPXL; xoá `ClassIssueBoard.tsx` |
| `server/src/tests/pr39cPhanTich.tests.ts` (mới) · `run.ts` · `tocDoDuong.ts` | 1–7 | Khoá `pr39cPhanTich`, hàm `runPr39cPhanTichTests`; trần câu và dòng |

## 3. Các việc
Chạy phép kiểm: `npm run build:server`, rồi `PISA_CHI_TEP=pr39cPhanTich PISA_SO_NHOM=1 node dist-server/server/src/tests/run.js`. Mỗi việc viết phép kiểm trước, chạy thấy đỏ (thiếu hàm hoặc sai số), làm, chạy lại: EXIT 0, mọi dòng của việc đó đạt. Dựng dữ liệu theo mẫu `soTruoc.tests.ts:11-52` (giao dịch rồi ROLLBACK): `T2` = thứ Hai tuần này, lộ trình RF, Target 6 (kỳ vọng 6 ở mọi MT), kỹ năng không nhắc tới thì 5.0.

### Việc 1 · Ghép cặp điểm `capDiemPa` (commit `39c: ghép cặp điểm trước và sau phương án`)
**Bước 0.** Tên PA "Khác" nằm đầu `description`: "{tên} — {mô tả}". Dùng `tenKhac(pa: { kind: string; description?: string | null }): string | null` của 39b (`shared/domain/khac.ts`). Main chưa có thì thêm đúng chữ ký đó, thân gọi `tachKhac`, chỉ nhận `other_proposal`; báo phiên 39b.
**Shared:**
```ts
export type DiemCap = { luot: number; lan: string; tuan: string; v: number; kv: number | null };   // lan 'MT2' · 'Progress' · 'Final'; v band hoặc % (0–100)
export type SoCap = { hv: number; sau: number; tang: number; dat: number };   // HV có PA · có MT sau · tăng điểm · đạt kỳ vọng
export type DongCap = SoCap & { ma: string; nhan: string };
export const tiLeCap: (x: SoCap) => number | null;                             // sau < NGUONG_IT_DU_LIEU (5) → null; còn lại % làm tròn
export function paTotNhat(ds: readonly DongCap[]): DongCap | null;             // sau ≥ 5; % cao nhất; hoà → sau lớn hơn → nhãn
```
**Máy chủ:**
```ts
export type CapDiem = { ivId: number | null; caseId: number; hv: number; loTrinh: number; kn: string;   // ivId null = Case không có PA
  loai: string; tenRieng: string | null; nhomMa: string | null; nhomNhan: string | null; batDau: string;
  classId: number; branchId: number; thuong: boolean; truoc: DiemCap | null; sau: DiemCap | null; dat: boolean | null };
export function capDiemPa(q: { hv: readonly number[]; tu?: string | null; den?: string | null; gv?: number | null }): CapDiem[];
export function moiHvMotCap(ds: readonly CapDiem[], khoa: (c: CapDiem) => string): Map<string, CapDiem[]>;
export function demCap(ds: readonly CapDiem[]): SoCap;                          // nhận tập đã gọn mỗi HV một cặp
```
Điều mã không tự nói ra:
- `kn` = `sos_cases.category`, trống thì `categoryOf(topic)`. Fast Track đúng năm khoá `FT_CASE_CATEGORIES`; Case cũ ghi chung `writing` ở Fast Track không có điểm để so thì bỏ. Lớp thường: `categoryOf(môn) ?? môn`.
- `loai` = `kind`; `other` đọc thành `other_proposal`; Case không PA là `'khong-pa'`. `nhomMa` = `case_issues` vai `primary`, id nhỏ nhất, nhãn bằng `issueLabel(mã, taxonomy_version)`.
- Tuần thi lấy của KỸ NĂNG (`loadBundle().skillRows[].week_start`; Writing 1 / 2 theo dòng `writing`), trống mới lấy tuần của lượt.
- PA được tính: `status != 'cancelled'`, `COALESCE(approval_state, '') != 'pending'`, `NOT_UNCONFIRMED_PRESET('iv')`. Case: `CASE_THAT('sc')`, `origin_kind != 'backfill'`. Lượt trước hoặc sau có `luotKck`: không trả cặp.
- Lớp, chi nhánh, `thuong` lấy từ `unitResolver(hv)(hv, batDau)`; `null` thì bỏ cặp.
- Mỗi loại dữ liệu một câu theo `DS_JSON`: Case nối PA và nguyên nhân · ghi danh · lượt của các lộ trình (`luotTrongKhoang`) · `loadBundle(ids, { boCase: true })`. Lọc `tu`, `den`, `gv` ngay ở câu đầu.

| Phép kiểm | Dựng | Khẳng định |
|---|---|---|
| CD-1 | MT2 L 5.0 (T2−42), PA tutor bắt đầu T2−35, MT3 L 5.5 (T2−14) | `truoc.v 5`, `sau.v 5.5`, `dat false`; `demCap` = `{hv:1,sau:1,tang:1,dat:0}` |
| CD-2 | như trên, MT3 mọi kỹ năng 6.0 | `dat true`; `{hv:1,sau:1,tang:1,dat:1}` |
| CD-3 | PA bắt đầu thứ Sáu T2−17, chỉ có MT3 tuần T2−14 | `sau null`; `{hv:1,sau:0,tang:0,dat:0}` |
| CD-4 | MT3 vắng L, MT4 có L 6.0 · HV khác có L dời sang tuần sau tuần của lượt | `sau.lan 'MT4'` · tính theo tuần của L |
| CD-5 | hai PA tutor: PA1 5.0 → 4.5, PA2 4.5 → 5.0 · HV khác: PA2 chưa có MT sau | HV 1 lấy PA2, `{1,1,1,0}` · HV 2 lấy PA1 |
| CD-6 | MT0 8.0 xen giữa; MT của lộ trình khác | không làm điểm trước hay sau |
| CD-7 | Case chỉ có PA huỷ, hoặc chờ duyệt, hoặc quy chế chưa xác nhận · PA đã bị thay · PA đang chạy, kể cả đang xin Kết thúc (39b) · Case tạm, nhập bù | ba kiểu đầu ra cặp `khong-pa` · hai kiểu sau có cặp · hai kiểu cuối không cặp |
| CD-8 | "Đọc truyện tranh — mô tả A", " đọc  truyện tranh  — mô tả B" (hai GV) | cùng `normalizeName(tenRieng)`, hai HV |
| CD-9 | HV KCK | trả `[]` |
| CD-10 | lớp thường: Reading Progress 60 %, bổ trợ, Final 75 % | `truoc.v 60`, `sau.v 75`, `dat true` |
| CD-11 | PA bắt đầu ở lớp A, chuyển lớp B, MT sau thi ở B | `classId` = A |
| CD-12 | 1 HV rồi 40 HV | số câu bằng nhau, ≤ 9 |
| CD-13 | `paTotNhat` với 4/4, 3/6, 5/10 | chọn 5/10 |

### Việc 2 · Đường màn 9 (commit `39c: đường kỹ năng × phương án`)
**Kiểu:** `DongKnPa = SoCap & { kn: string; nhom: DongCap[]; pa: DongCap[]; khongPa: SoCap | null; totNhat: DongCap | null }` · `KyNangPaKq = { hang: DongKnPa[]; chuaGhi: number; loc: HieuQuaPaKetQua['loc']; scopeEmpty: boolean }` · `TongHopKetQua` thêm `kyNang: Record<string, { duoi: number; co: number }>`.
```ts
export function kyNangPa(p: Principal, f: FilterHieuQuaPa): KyNangPaKq;
export function oKyNangPa(p: Principal, f: FilterHieuQuaPa & { kn: string; dong: string; cot: string }): { n: number; tieuDe: string; rows: MetricRow[]; bangLuot?: true; kieu?: 'tang-giam' };
```
- Phạm vi bằng `docLoc` (đã có 403, lọc `gv`, khoảng tuần); HV ứng viên = `historicStudentsOf`, giữ cặp có `inAttribution`. Fast Track luôn đủ năm hàng dù 0; lớp thường theo môn có dữ liệu. `pa` gộp mọi "Khác" một dòng; thứ tự `SELF_SERVE_KINDS`, `other_proposal`, còn lại theo số HV; loại không có HV thì không trả.
- `dong`: `''` (dòng kỹ năng) · `pa:<loại>` · `nhom:<mã>` (`nhom:chua` = chưa chọn nhóm) · `khong-pa`. `cot`: `hv · sau · tang · dat · duoi`. `duoi` đọc `tinhTongHop(...).tongTap`, Fast Track giao cho `oTongHop` để giữ khung có điểm. Khoá lạ: 400 "Không tìm thấy dòng này trong bảng — có thể bộ lọc vừa đổi."
- Fast Track, `cot` là `sau · tang · dat`: gắn `ganTangGiam` + `kieuBang` (`giaoVien.ts:445,461`) để dùng khung Trước · Sau · Chênh có sẵn. `cot=hv` và lớp thường: danh sách thường, dòng phụ "Kèm 1-1 với GV · MT2 5.0 → MT3 5.5" hoặc "… · Chưa có MT sau"; "Khác" ghi tên riêng.
- `chuaGhi` = `plansNeedingEvaluation` cùng phạm vi, khoảng; bấm vẫn mở `/phan-tich/hieu-qua-pa/o?dong=chua-ghi-ket-qua` (giữ nút Ghi kết quả). `napPa` trong tệp đó: `loaiPa` = `tenKhac(r) ?? <như nay>`.
- `tongHop.ts`: `phanLoaiCacLuot` trả thêm `kyNangCo: string[]` (kỹ năng có điểm), `tinh` thêm tập `co:<kn>` cạnh `kn:<kn>`. Lớp thường nay không có cột `kn:*` (`cotKyNangFor`), nên số lấy qua `kyNang`, không qua `tong`.
- `GET /phan-tich/ky-nang-pa` và `/phan-tich/ky-nang-pa/o` đặt cạnh `routes/index.ts:1064`, dùng `principalOf(req)`. KHÔNG dùng `xemTestSos`, KHÔNG sửa `KHU_TEST_SOS`.
- **Phép kiểm** KP-1: bộ demo, `P.admin`, Fast Track và lớp thường, mọi kỹ năng × dòng × cột: số ở bảng = `n` = `rows.length`, id không trùng.
- KP-2: loại có 4 HV đủ MT sau thì `totNhat` null; thêm HV thứ 5 thì có tên. KP-4: thêm Case không PA có điểm sau: `khongPa.sau` +1, `sau` của dòng kỹ năng không đổi.
- KP-3 (HTTP, mẫu `prBpxl.tests.ts:185`): BPXL, GVCN, TVV gọi hai đường đều 403; Head MB hỏi CP là 403; Head MB không chọn chi nhánh chỉ ra HV có PA làm ở MB.
- KP-5: PA bắt đầu đúng thứ Hai `tu`, đúng Chủ nhật tuần `den` nằm trong; lệch thêm một ngày thì ngoài. KP-6: `gv` ngoài chi nhánh người xem: mọi số 0.
- KP-7: `kyNang.listening.duoi` = `tong['kn:listening']` = `n` của `cot=duoi`; `co ≥ duoi`; số câu của `/phan-tich/tong-hop` không đổi.
- Thêm hai đường vào `DUONG_DO`, `TRAN`, `TRAN_DONG`; `prDonA.tests.ts:742` (`GOI_KHI_BAM`); `prBpxl.tests.ts:201` (danh sách 403).

### Việc 3 · Khối "Kỹ năng và phương án" (màn 9) (commit `39c: bảng Kỹ năng và phương án thay PA nào hiệu quả`)
`KyNangPhuongAn(props: PhamViPhanTich & { kyNang: TongHopKetQua['kyNang'] | null; onData?: (d: KyNangPaKq | null) => void })`, thay `HieuQuaPa` ở `TongHopTestSos.tsx:498`; bảng con số đã đứng trên chỗ này sẵn. Giữ `!anPhanRieng`, `id="khoi-pa"`, `cuon=pa`, viên lọc "GV: … ✕" (`nut-loc`).
- Tiêu đề "Kỹ năng và phương án" (lớp thường "Môn và bổ trợ"), "?" bằng `DauThe cachTinh`, chữ cố định: "So điểm MT gần nhất trước khi bắt đầu phương án với MT đầu tiên thi sau đó ít nhất một tuần. HV chưa có MT sau thì không tính."
- Cột: Kỹ năng · Dưới kỳ vọng (`312 / 406`) · Nhóm nguyên nhân (nhãn · số HV) · Phương án tốt nhất (nhãn · %, hoặc "Chưa đủ 5 HV") · Có MT sau · Tăng điểm (số; % khi `tiLeCap` khác null) · Đạt kỳ vọng. Lớp thường bỏ hai cột chữ.
- Nhóm đứng ở dòng là nhóm nhiều HV nhất; "Khác" (`laKhac(mã)`) chỉ đứng khi không có nhóm nào khác, "Chưa chọn nhóm" không bao giờ đứng.
- Mở dòng: hai bảng con cạnh nhau, Nhóm nguyên nhân và Phương án, cột HV · Tăng điểm (`x / y`); "Không có PA" đứng cuối, chữ nhạt. Dưới bảng: "n PA chưa có kết quả" khi `chuaGhi > 0`.
- Dùng `Bang` với `hangRieng` (mẫu `platform/cauHinh/BangMoc.tsx:118`), không `<table>` mới (BANG-3). Số bấm được bằng `SoO`, không đặt trong `.text-xs`, `.dai-cs`: web nay đã bỏ gạch chân ở mọi chỗ khác (`index.css:2159`), nên N494 7② không cần sửa CSS.
- Excel: hai sheet PA cũ thành một sheet "Kỹ năng và phương án" bằng `bangXuatKyNangPa(d: KyNangPaKq): (string | number)[][]`: Kỹ năng · Phương án · HV · Có MT sau · Tăng điểm · % · Đạt kỳ vọng. `loaiBangLuot`: `/phan-tich/ky-nang-pa` → "Số · Kỹ năng và phương án".

**Phép kiểm:** KP-W1: `bangXuatKyNangPa`, dòng 2 / 3 thì ô % là `''`, 3 / 6 thì 50. KP-W2 (đọc mã): `TongHopTestSos.tsx` hết `HieuQuaPa`, có `<KyNangPhuongAn` trong `!anPhanRieng`; tệp mới có `id="khoi-pa"`, không `<table`, không "Nên dùng".
**Phép cũ sửa, ghi lý do:** `prBang0.tests.ts:31,61`, `prEn.tests.ts:564`, `prHk2.tests.ts:88`, `prPanelRieng.tests.ts:23` (tên tệp) · `prOv15e.tests.ts:263` (bỏ khỏi danh sách phân trang: bảng cố định 5 dòng). Phép máy chủ của `hieuQuaPa` giữ.

### Việc 4 · Góc SOS mặc định 3 tháng (câu 7.5) (commit `39c: góc SOS mở 3 tháng gần nhất`)
`khoangSosMacDinh(homNay: string): KhoangNgay`: `kieu '2-tuan'` (nghĩa là "mặc định của góc", như `khoangChiNhanhMacDinh`), từ thứ Hai tuần này − 84 ngày tới hết tuần này. `PhanTich.tsx:60` dùng khi `goc === 'tong-hop'`.
**Phép kiểm** KP-T1: `khoangSosMacDinh('2026-10-14')` = `{ kieu: '2-tuan', tu: '2026-07-20', den: '2026-10-18' }`; `thamSoKhoang` với mặc định này trả `{}`; `prOv15e.tests.ts:48` (góc khác vẫn 2 tuần) không đổi.

### Việc 5 · Nút chi nhánh nổi hơn, một dáng mọi trang (commit `39c: nút chi nhánh nổi hơn`)
Chỉ CSS ở `index.css:3215-3222`, theo `thiet-ke/v75/y/c-1-ds.css:7-9`: `.o-cn:has(> .o-cn-ic)` nền `--accent-soft`, viền 1,5 px `--accent`, chữ `--accent-strong` 15 px / 700, cao 38 px (điện thoại 44 giữ). Đang chọn một chi nhánh vẫn có vòng `inset` như nay. Ô "TVV", "Đợt test", "Nơi dạy" không có ghim: không đổi.
**Phép kiểm** KP-C1 (đọc mã): luật trên có trong `index.css`; `kiem.mjs --tu 1280 --bo 63,19`; ảnh sáng, tối ở Phân tích, Công việc, Test, hàng lọc không xuống dòng ở 1280.

### Việc 6 · Số của tab Phân tích lớp (commit `39c: số của tab Phân tích lớp`)
Mọi số cộng từ `hv` bằng một hàm thuần, nên số ở dòng luôn bằng số HV mở ra:
```ts
export type HvKnLop = { id: number; ten: string; roi: boolean;                       // roi: đã rời lớp, chỉ có vì PA làm ở lớp này
  mt: { luot: number; lan: string; v: number; kv: number; dat: boolean } | null;     // lần thi mới nhất có điểm kỹ năng này
  lanTruoc: { lan: string; v: number } | null; coCase: boolean; nhom: { ma: string; nhan: string } | null;
  pa: { ma: string; nhan: string; truoc: DiemCap | null; sau: DiemCap | null; dat: boolean | null }[] };
export type DongKnLop = { kn: string; hv: HvKnLop[]; duoi: number; co: number; nhom: { ma: string; nhan: string; hv: number }[]; pa: DongCap[]; tang: number; giam: number };
export function gopKnLop(kn: string, hv: readonly HvKnLop[]): DongKnLop;
export type KyNangLop = { hang: DongKnLop[]; yeuNhat: string | null; nguyenNhan: { kn: string; nhan: string; hv: number } | null; paTot: DongCap | null; chuaGhi: number };
// Rà 26/12: DongKnLop thêm soCase: { dang: number; coPa: number; xong: number } (Case đang theo dõi, đã có PA, đã xong ở kỹ năng đó), đếm từ tập Case đã đọc, 0 câu thêm.
```
**Máy chủ:** `kyNangLop(classId: number, bai: BaiLop): KyNangLop`; `tabPhanTichLop(p: Principal, classId: number): PhanTichLop & { kyNang: KyNangLop | null }`, route `phan-tich-lop` gọi hàm này. Tách `napBaiLop(classIds: readonly number[], diemDot?: DiemDot): BaiLop` từ `phanTichNhieuLop` để hai bên dùng một lần đọc; `phanTichLop` giữ đúng 9 câu (`overallFtLop.tests.ts:106`).
- `duoi / co`: HV đang học (lớp đã kết thúc: HV từng học), lần thi mới nhất có điểm kỹ năng đó mà `danhGiaMon` khác null, trừ `luotKck`. `tang / giam`: so với lần liền trước có điểm; HV mới có một lần thi không vào.
- Nhóm nguyên nhân: HV đang học có Case thật ở kỹ năng đó trong lộ trình đang học, mọi trạng thái; chưa chọn là "Chưa chọn nhóm".
- `pa`: cặp có `classId` = lớp này (F03); mỗi tên PA "Khác" một dòng (`khac:<tên chuẩn hoá>`), thứ tự như việc 2. `paTot` = `paTotNhat` trên cả lớp, gộp theo loại, mỗi HV một cặp.
- Xếp dòng: tỉ lệ dưới kỳ vọng giảm dần, bằng nhau thì nhiều HV dưới hơn, rồi thứ tự kỹ năng. `yeuNhat` null khi không HV nào dưới. `nguyenNhan`: ô nhiều HV nhất, luật "Khác" như việc 3.
- `kyNang = null` khi `can(boVaiBpxl(p), ATTEMPT_VIEW, { classId })` sai. `needs-evaluation`: `category` trống = mọi kỹ năng.
- **Phép kiểm** PL-1: 8 HV, kỹ năng khác 6.0; Listening mới nhất 5 HV 4.0 (Overall 5.5), 3 HV 6.0: `duoi 5`, `co 8`, đứng đầu; HV vắng L ở MT3 thì lấy MT2.
- PL-2: mọi dòng: `duoi` = số `hv` có `mt.dat === false`; mỗi loại PA `hv` = số `hv` có `pa.ma` đó, `tang` = số `sau.v > truoc.v`; `tang + giam ≤ co`.
- PL-3: HV chuyển đi sau khi làm PA: có trong `pa`, `roi true`, không vào `co`. HV chuyển đến: vào `co`, PA của lớp cũ không vào `pa`.
- PL-4: "Khác" 6 HV, "Từ vựng / ngữ pháp" 4 HV: `nguyenNhan` là nhóm sau. Hai PA "Khác" tên khác nhau: hai dòng. PL-5: loại nhiều nhất chỉ 4 HV đủ MT sau: `paTot` null.
- PL-6 (HTTP): BPXL chi nhánh lớp: 200, `kyNang` null, `o` còn; GVCN, GVBM, TVV, Head: có `kyNang`; GV không dạy lớp: 403.
- PL-7: lớp thường `lan` là Progress / Final; Pre FOU (chỉ Final): mọi `pa.sau` 0, không lỗi; lớp chưa thi: mọi `co` 0.

### Việc 7 · Tab Phân tích lớp (commit `39c: tab Phân tích lớp mới`)
`PhanTichLopTab({ classId })` viết lại, hai phần con cùng tệp: `BaOTraLoi({ d }: { d: KyNangLop })`, `BangKyNangLop({ d, moSan }: { d: KyNangLop; moSan: string | null })`.
- Ba ô chữ lớn: **Kỹ năng yếu nhất** (tên · "11 / 14 HV dưới kỳ vọng"; null thì "Không HV nào dưới kỳ vọng") · **Nguyên nhân nhiều nhất** (nhóm · "Listening · 6 HV") · **Phương án hiệu quả nhất** (loại · "4 / 6 HV tăng điểm"; null thì "Chưa đủ 5 HV").
- Bảng: Kỹ năng · Dưới kỳ vọng (n / tổng + thanh) · Nhóm nguyên nhân (hai nhóm nhiều nhất + số HV) · Phương án (ba loại nhiều HV nhất: "Kèm 1-1 với GV · 5 HV · 3 / 4 tăng", `sau` 0 thì "Chưa có MT sau"; còn lại "+n loại") · So với MT trước ("3 tăng · 2 giảm"). KHÔNG có Thiếu TB.
- Mở dòng ra từng HV, **xếp A-Z theo tên (N506 ⑤, `soTenViet`)**, không đưa HV dưới kỳ vọng lên trên (điểm dưới kỳ vọng nhận ra bằng màu): tên (link hồ sơ) · điểm / kỳ vọng · MT (`NutDiemMt`) · nhóm nguyên nhân hoặc "Chưa có Case" · PA "MT2 5.0 → MT3 5.5" · lần trước. `roi`: "Đã rời lớp". Đầu phần mở ra có một dòng "Case: n đang theo dõi · n có PA · n đã xong" (PTA 26/12: số này không được mất khi bỏ hai bảng nhỏ; phép PL-2 kiểm khớp số cũ). Mở sẵn dòng yếu nhất; `?ky-nang=` thắng.
- Dưới bảng: phần gập "Qua các MT" = bảng MT1…MT5 cũ nguyên vẹn (ô Overall vẫn bấm được), không còn mở ra hai bảng nhỏ; rồi `<NeedsEvaluation>` cho cả lớp.
- Chưa có điểm: một dòng "Chưa có điểm MT" (lớp thường "Chưa có điểm"), không vẽ ba ô và bảng rỗng. `tabHienCuaLop`, `tabMacDinhLop`: `coYThuc` false (BPXL) thì bỏ luôn `phan-tich`.

**Phép kiểm:** PL-W1: `tabHienCuaLop(false, false, false)` = `['hoc-vien']`, `tabMacDinhLop('phan-tich', false, false, false)` = `'hoc-vien'`, vai khác không đổi (`prTk.tests.ts:482`). PL-W2 (đọc mã): tab không có "Thiếu TB", có `NeedsEvaluation`, `ky-nang`, `category=overall`.
**Phép cũ sửa:** `prHvl.tests.ts:598-603`, `prS4f.tests.ts:328` (hai bảng nhỏ, câu 7.2) · `prBang0.tests.ts:26,57`, `prEn.tests.ts:560` (bớt `ClassIssueBoard`). Đường `issue-board` ở máy chủ và phép kiểm quyền của nó giữ.

### Việc 8 · Đóng gói
1. Chép đoạn mục 1 vào `HOP_DONG_SO_LIEU.md`; `CODE_MAP.md:189,297`; bản Anh (`shared/i18n/en/phanTichV2.ts`); hướng dẫn `shared/huongDan/{ql,cx,admin,gv}.ts` (chỗ nói tab SOS mặc định 2 tuần, tab Phân tích lớp).
2. Đo mục 6, trần = số đo × 1,3, ghi trước / sau vào mô tả PR. `khop-khac.md` = mục 4 + bảng khung → thành phần → ảnh. Bảng câu K19 về quyền.
3. Ảnh 1440 và 1280, sáng và tối: màn 9 (Fast Track, lớp thường, khoảng không có PA), màn 8 (nhiều MT, mới MT1, chưa thi, lớp thường, đã kết thúc). Gộp main, `npm run check` một lần, ghi "Để bấm thử cuối".

## 4. Thao tác cũ → mới
| Màn | Nay | Sau | Theo |
|---|---|---|---|
| 9 | Bảng con số trên, bấm số ra HV · viên "GV: … ✕" · link từ hồ sơ GV, link cũ `goc=hieu-qua-pa` | GIỮ | N494 7①, K11 |
| 9 | PA do GV thêm theo vấn đề; PA quy chế theo SOS 1 · 2 · 3 | ĐỔI: kỹ năng → nhóm nguyên nhân và loại PA, không tách mức SOS | góp ý 9, T7 3c |
| 9 | Có cải thiện theo mức GV chấm; "Nên dùng", "Ít dữ liệu", "PA chạy cùng PA khác" | BỎ ở khối này: đo bằng điểm MT | `luat-moi.md` mục 7 |
| 9, 8 | "n PA chưa có kết quả" → Ghi kết quả ngay trong khung | GIỮ (màn 8: một dòng cho cả lớp) | K11 |
| 9 | "Case chưa chọn nhóm nguyên nhân" bấm ra Case · "PA chưa rõ nơi học" | dòng "Chưa chọn nhóm" bấm ra HV · BỎ (câu 7.3) | |
| 9 | Xuất Excel | GIỮ, hai sheet PA thành một | |
| 8 | Bảng kỹ năng × MT1…MT5, ô Overall bấm được | GIỮ trong phần gập (câu 7.2) | |
| 8 | "Vấn đề ở …", "Hiệu quả PA ở …" khi mở dòng | THAY bằng HV, nguyên nhân, PA theo điểm MT (câu 7.2) | góp ý 8e |
| 8 | `?ky-nang=` từ Phân tích GV | GIỮ | |
| 8 | BPXL thấy tab (số Case, PA đang 403) | BỎ tab | khung v75, N57 |

## 5. Năm chỗ dễ sai
1. **Kỹ năng dời tuần hoặc vắng:** dùng tuần của lượt thì điểm "sau" có thể là bài thi trước PA. → CD-3, CD-4.
2. **Một HV hai PA, hai loại:** cộng dòng con lớn hơn dòng kỹ năng là đúng luật, nhưng số trên ô và số dòng khi bấm không được lệch. → CD-5, KP-1, PL-2.
3. **HV chuyển lớp:** PA thuộc lớp lúc làm, điểm dưới kỳ vọng thuộc lớp đang học. Trộn thì lớp mới gánh kết quả lớp cũ. → CD-11, PL-3.
4. **PA "Khác":** tên và mô tả chung một ô chữ. Gộp theo cả ô thì mỗi PA thành một dòng. → CD-8, PL-4.
5. **BPXL lọt cửa Phân tích:** `KHU_TEST_SOS` mở `/phan-tich/tong-hop` cho BPXL mọi chi nhánh. `kyNang` ở đường đó chỉ được là số về điểm, không Case, không PA. → KP-3, PL-6.

## 6. Tốc độ + compute
| Đường | Nay | Mục tiêu |
|---|---|---|
| `/phan-tich/tong-hop` | đo trước khi sửa, ở 2 tuần và 13 tuần | cùng số câu; ghi số dòng ở 13 tuần (việc 4) |
| `/phan-tich/ky-nang-pa` | thay `/phan-tich/hieu-qua-pa`: trần 21 câu, đo 150 (QL), 223 (QT) dòng | ≤ 18 câu; mở trang vẫn hai request |
| `/phan-tich/ky-nang-pa/o` | `/hieu-qua-pa/o`: đo 15 câu | ≤ 18 câu, chỉ khi bấm |
| `/classes/:id/phan-tich-lop` | GVCN đo 7, trần 17 câu; Head trần 23; đo 736 dòng, trần 957 | thêm tối đa 8 câu; bớt một request `issue-board` (trần 18 câu) mỗi lần mở dòng |

Không câu nào chạy theo từng HV hay từng Case (CD-12). Đo ở bộ demo và bản chép thật (`mig.sqlite` chép ra scratchpad, chỉ đọc); không quét cả `case_interventions`, `assessment_scores`.

## 7. Câu PTA quyết (không trả lời thì làm theo khuyến nghị)
1. **Ghi định nghĩa ở đâu?** Phiếu nói `plan.md`, hợp đồng thật là `thiet-ke/HOP_DONG_SO_LIEU.md`. Khuyến nghị: ghi ở đó, `plan.md` 1.6 một dòng trỏ tới.
2. **Bảng MT1…MT5 và hai bảng nhỏ ở tab lớp?** Khuyến nghị: giữ bảng MT trong phần gập, bỏ hai bảng nhỏ, vì "Hiệu quả PA" theo mức GV chấm sẽ cãi với cột Phương án ngay cạnh. Mất: số Case đang theo dõi, đã có PA, đã xong theo kỹ năng của lớp.
3. **"PA chưa rõ nơi học"** bỏ khỏi màn 9? Khuyến nghị: bỏ, không ai xử lý được từ đây.
4. **TVV có thấy tab Phân tích lớp không?** Web nay có, khung v75 ẩn, N494 không nhắc, T7 ghi TVV cần để trả lời PH. Khuyến nghị: giữ, chỉ xem (việc 6, 7 đang viết theo hướng này).
5. **Góc SOS mặc định 3 tháng** đổi luôn khoảng của bảng con số phía trên. Chủ SP chốt 2 tuần ngày 06/11, `ba-vai.md` ghi 3 tháng. Khuyến nghị: hỏi chủ SP cùng lúc duyệt khung; đồng ý mới làm việc 4 (để 2 tuần thì hầu hết PA chưa có MT sau).
6. **PA "Khác" ở màn 9** gộp một dòng hay từng tên? Khuyến nghị: gộp, tên GV đặt hiện khi mở danh sách; tab lớp hiện từng tên theo N494.
7. **Chỗ đứng của nút chi nhánh ở Phân tích:** khung vừa sửa kéo nút xuống đầu hàng lọc, chủ SP nói "đừng đổi". Khuyến nghị: giữ ở đầu trang, chỉ nổi hơn.
8. **Cột "PA hiệu quả" ở Phân tích GV** vẫn theo mức GV chấm, bấm sang khối này thấy số khác. Khuyến nghị: để nguyên, ghi Việc để sau cùng việc dọn đường `/phan-tich/hieu-qua-pa`, `/issue-board` khi web hết gọi.

**PTA 26/12:** 1, 3, 4, 6, 7, 8 theo khuyến nghị. 2 theo khuyến nghị, nhưng số Case theo kỹ năng của lớp KHÔNG mất: hiện ở phần mở ra của dòng kỹ năng. 5: chủ SP đồng ý (N495), LÀM việc 4.
**N495 ⑧:** tab Phân tích lớp phân tầng rõ, màu có nghĩa, không lặp số; hình theo khung màn 8 bản mới nhất (`thiet-ke/v75/y/b-3-phan-tich.js`).
**N506 (26/12, thắng mọi chỗ trái ở trên):** mọi danh sách HV trong tab Phân tích lớp xếp A-Z theo tên; dòng kỹ năng vẫn yếu nhất lên đầu. Chỗ bấm theo `DESIGN.md` T6, nút mở theo T7.
**Rà 26/12:** `NHOM_SO_TRUOC.het` (`shared/domain/bangLuot.ts`) còn chữ "Hết SOS": đổi thành "Không SOS" cùng bản Anh (N506 ④).
