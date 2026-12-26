# 41a · Bài test quá 30 ngày

> Phiên code: dùng `superpowers:executing-plans`, làm từng việc, đánh dấu ô `- [ ]`. Đọc kèm: `ke-hoach.md` mục 3 và 41a · N480 ⑥, N484, N494 ⑥, N501 ở `plan.md` · `../2026-12-26-gop-y-v75/lan-7.md` mục 5 · `../2026-12-25-dot-35/ke-hoach.md` mục 35e. Số dòng đọc ở `4a5aaa8aa` (nhánh gộp Đợt 39), lệch thì tìm theo tên hàm.

## 1. Đích

- Bài nào quá 30 ngày chưa có điểm thì tự ra khỏi Công việc và Test, ở mọi kỹ năng, mọi loại lớp, kể cả lớp đã kết thúc.
- Ô đó ghi **"chưa chấm"**, chữ mờ, đúng chỗ một ô điểm. Bấm vào là chấm được, không hỏi thêm gì.
- Lượt còn ô "chưa chấm" thì chưa chốt: không SOS, không Case.
- Ai cần tìm lại thì bấm "Quá 30 ngày · n bài ›" ở Test, hoặc dòng cùng tên ở Lưu trữ › Công việc.

## 2. Cách làm và vì sao

Mã đã có gần đủ: hàm đêm `huyQuaHan30` ghi `sit_status = 'cancelled'`, `huy_vang = 3`, mọi nơi đếm nợ đọc dấu đó. Phiếu này **chỉ sửa bốn chỗ còn sai** rồi thêm chỗ tìm lại, không dựng trạng thái mới:

1. Mốc đang đếm từ hạn chấm, chỉ lớp đang chạy → đếm từ Chủ nhật tuần thi, mọi lớp.
2. Lớp thường và MT0 đang coi dấu 3 là "đã huỷ thật", tính trên môn còn lại → coi là còn thiếu.
3. Chấm bù khi đã có MT sau vẫn mở SOS, Case → chỉ ghi điểm.
4. GV cũ, GV Speaking của lớp đã kết thúc mất quyền chấm đúng lúc bài bị đánh dấu → giữ cho tới khi chấm xong.

- **Một PR**, nhánh `claude/dot-41a-qua-30-ngay`. Mốc, kết quả, quyền, chỗ tìm lại phải vào cùng lúc (PTA quyết ở 35e).
- **Model:** Opus 5.6 · high. **Phương án B:** Sonnet 5.6 · xhigh. **Migrate:** không.
- **Đổi quyền: có**, chỉ ở ô mang dấu 3 chưa có điểm (Việc 4). PTA chạy `/security-review` và `/code-review high`.
- **Phải vào main trước:** 40a-1 và 40a-2 (khối "Thiếu điểm", lưới, hộp chấm), 39a-2 (`mywork.ts`, `canCham.ts`), 35d (đã vào).
- **Phần chờ 40a:** Việc 5 ở lưới và hộp chấm, toàn bộ Việc 7. **Không chờ:** Việc 1 đến 4, 6. Nếu 40a chậm thì làm trước các việc này trên nhánh, chưa mở PR.
- **Không chạy cùng:** 40a, 40c, 41b, 41c, 42b, và phiếu nào sửa `attempts.ts`, `canCham.ts`, `permissions.ts`, `regular.ts`.

**Mốc, bằng ngày thật.** Thi tuần thứ Hai 16/11/26, Chủ nhật 22/11/26: ngày 22/12/26 còn trong việc, 23/12/26 rời. Head dời hạn chấm tới 30/12/26: còn hết 30/12/26, rời 31/12/26.

**Số trên bản chép 25/12:** 189 ô của 106 lượt trong sổ nghĩa vụ sẽ được đánh dấu lần đầu (174 ô, 96 lượt thuộc lớp thường đã kết thúc, chỗ mã cũ không đụng tới) · 87 ô bắt buộc đã mang dấu 3 (85 MT, 2 Progress) · 54 ô MT mang dấu 3 đã có MT sau có điểm · 14 ô Speaking MT0 ở lớp đã kết thúc quá mốc.

## 3. Bảng tệp

| Tệp | Sửa gì | Việc |
|---|---|---|
| `shared/domain/congViec.ts` | Hàm mốc `baiQuaHan30` cạnh `quaHan30` | 1 |
| `server/src/fasttrack/absence.ts` · `ops/doiChieuSo.ts` | `huyQuaHan30`: mốc mới, mọi lớp, chạy cả 5 lượt đêm | 1 |
| `server/src/worklist/mywork.ts` · `fasttrack/attempts.ts` | Bộ lọc ở `gomBaiChuaCham`, `baiChamSpeaking` theo mốc mới | 1 |
| `shared/domain/fasttrack.ts` | `daHuyThat`, `DA_HUY_THAT_SQL` | 2 |
| `normal/regular.ts` · `shared/domain/mt0.ts` · `fasttrack/hoanTat.ts` · `skillSchedule.ts` · `loTrinh/banChup.ts` · `loTrinh/tongKet.ts` · `normal/cuoiKhoa.ts` · `normal/kyVong.ts` · `fasttrack/mt0.ts` · `phanTich/xuatMt.ts` · `students/profile.ts` · `yThuc/phoiHop.ts` | Dùng hàm chung thay `=== 'cancelled'` | 2 |
| `server/src/fasttrack/attempts.ts` | `luotChiGhiDiem`, `saveScore` | 3 |
| `server/src/permissions.ts` · `worklist/scoreDebt.ts` | `giuBaiQuaHan` | 4 |
| `shared/domain/vang.ts` · `oMt.ts` · `diemDong.ts` · `thaoTacMt.ts` · `shared/i18n/en/uiChamTest.ts` | Chữ, mục ⋯ | 5 |
| `web/src/ui/Nhan.tsx` và nơi dùng (Việc 5) | `OChuaCham` | 5 |
| `server/src/cham/canCham.ts` · `routes/index.ts` · `web/src/modules/cham/PanelQuaHan30.tsx` (mới) · `students/LuuTruPage.tsx` | API, panel, dòng ở Lưu trữ | 6 |
| `web/src/modules/test/lichTest/KhoiThieuDiem.tsx` · `server/src/cham/thieuDiem.ts` (40a-1 tạo) | Link cuối khối, bỏ bài quá mốc | 7 |
| `server/src/tests/prDot41a.tests.ts` (mới) · `prQuaHan30` · `prChamTrung` · `tocDoDuong.ts` | Phép kiểm | mọi việc |

## 4. Các việc (mỗi việc một commit, phép kiểm đỏ trước)

### - [ ] Việc 1 · Mốc 30 ngày
```ts
/** N480 ⑥: bài chưa chấm rời việc khi quá 30 ngày từ Chủ nhật tuần thi VÀ đã hết hạn chấm hiệu lực (Head dời xa hơn thì chờ). */
export const baiQuaHan30 = (o: { tuan: string | null | undefined; han?: string | null }, homNay: string): boolean
```
- Không sửa `quaHan30`: Kết quả PA, chỉ số Tổng quan, tự đóng việc vẫn đếm theo hạn.
- `huyQuaHan30`: bỏ `AND c.status = 'active'`; dòng lọc `quaHan30(d.han, homNay)` đổi thành `baiQuaHan30(d, homNay)` (sổ có sẵn `tuan`, `han`; 66 ô của lớp thường có `han` rỗng nên mã cũ không bao giờ thấy). Mốc SQL `homNay − 36` đã đúng. Viết lại chú thích đầu hàm.
- `doiChieuSo`: đưa lời gọi `huyQuaHan30` ra ngoài `if (coLap)`, vẫn đứng trước ghi sổ. Trần 50 lượt một lần giữ nguyên; năm lượt chạy một đêm nên 106 lượt xong ngay đêm đầu.
- `gomBaiChuaCham` (`mywork.ts` ~1291): lọc bằng `baiQuaHan30({ tuan: d.weekStart, han: d.deadline }, today)`, bỏ điều kiện trạng thái lớp, giữ nhánh `kemQuaHan30`. `baiChamSpeaking` (~3287): cùng hàm, bỏ `cnKhac &&`. Nhờ vậy Công việc đúng ngay từ 0 giờ, không đợi hàm đêm.
- Kiểm `D41a-1`: tuần 2026-11-16 → 22/12 `false`, 23/12 `true` · thêm `han` 2026-12-30 → 30/12 `false`, 31/12 `true` · `tuan` rỗng `false`. `D41a-2`: lớp thường đã kết thúc, Final thiếu Writing, tuần cách 37 ngày → ô có `huy_vang = 3`; cách 36 ngày → `0`. `D41a-3`: 60 lượt quá mốc, gọi `doiChieuSo` lượt 1 rồi lượt 2 (`coLap = false`) → 50 rồi 60 lượt có dấu.
- Sửa phép cũ: `prQuaHan30` QH-1, QH-3 (dựng tuần theo mốc mới), **QH-6 đảo lại** (lớp kết thúc cũng đánh dấu); `prChamTrung` QS-2, QS-3 (nay đòi "không huỷ ô lớp kết thúc"). QH-5 (số của Phân tích không đổi) và QH-7 (không chốt SOS) phải xanh **không sửa**.

### - [ ] Việc 2 · Còn ô "chưa chấm" thì chưa có kết quả
```ts
/** Kỹ năng ĐÃ HUỶ THẬT. `huy_vang = 3` (quá 30 ngày chưa chấm) là còn thiếu, không phải huỷ (N484). */
export const daHuyThat = (k: { sit_status?: string | null; huy_vang?: number | null }): boolean
export const DA_HUY_THAT_SQL = (k: string): string   // `(k.sit_status = 'cancelled' AND COALESCE(k.huy_vang, 0) != 3)`
```
- Lớp thường: `evaluateRegular` (`daHuy`, `huyChuaDiem`), kiểu của `lich` thêm `huy_vang?`. Nơi nạp `lich` phải có cột đó: `lichGopCua` (`skillSchedule.ts:214`), `banChup.ts:144` và `:293`. `cuoiKhoa.ts:89`, `tongKet.ts:108` chỉ cần đổi `sit_status = 'cancelled'` trong `IIF` và `OR` thành câu chung.
- MT0: `kyNangHuy` (`shared/domain/mt0.ts:123`); hai câu `GROUP_CONCAT` ở `kyVong.ts:87`, `fasttrack/mt0.ts:489`.
- `hoanTat.ts:67`: `huy: daHuyThat(r)`, để lượt còn thiếu không thành "đã hoàn tất".
- Chữ kèm kết quả: `xuatMt.ts:123, 156`, `profile.ts:724` (`huyPhan`), `phoiHop.ts:532` (`huyCuaLuot`: tin gửi PH không ghi "bị huỷ").
- `kyNangXongThieu` (`fasttrack.ts:186`) đã đúng: thay hai dòng bằng `daHuyThat`.
- Soát cuối: `grep -rn "=== 'cancelled'\|= 'cancelled'" server/src shared` rồi ghi vào bàn giao từng chỗ hỏi kỹ năng: đổi hay giữ, vì sao.
- Kiểm `D41a-4`: Progress 4 môn, ba môn đạt, Writing `huy_vang = 3` → `complete = false`, `sosLevel = null`, `daHuy = []`; đổi thành `huy_vang = 2` → `complete = true`, `daHuy = ['writing']`. `D41a-5`: cùng dữ liệu đó, sáu nơi nạp lịch (hồ sơ HV, bản chụp, Tổng kết, Cuối khoá, Kỳ vọng, Phân tích lớp) đều nói "chưa đủ". `D41a-6`: MT0 thiếu Writing dấu 3 → không xét SOS trên ba kỹ năng còn lại.
- Trên bản chép thật (K22): so kết quả mọi lượt trước và sau. Chỉ được khác ở lượt có dấu 3; ghi danh sách mã lượt, không ghi tên HV.

### - [ ] Việc 3 · Chấm bù khi HV đã thi MT sau
```ts
/** N484: chấm bù bài quá 30 ngày mà HV đã có MT sau có điểm → chỉ ghi điểm. Hỏi TRƯỚC khi ghi. */
const chamBuMtCu = (a: any, o: readonly string[]): boolean
```
- Đúng khi: lượt `mock`, một ô trong `o` đã quá mốc (`baiQuaHan30`) và **chưa có điểm, hoặc điểm nhập lần đầu (`nhap_dau_ngay`) sau mốc**, và `laMtMoiNhatCuaEm([a.id])` không có lượt này. Xét theo mốc, không theo dấu 3, vì lưu điểm là dấu mất mà Hoàn tác vẫn phải ra cùng câu trả lời.
- Nối vào `luotChiGhiDiem` (~2341) để đường xoá, khôi phục, Hoàn tác (`hoanTacDiem.ts:80`) cùng theo. `saveScore` tính một lần ở đầu hàm, thêm vào tham số cuối của `refreshOutcome` (~3049). Không đụng `ltCu`: biến đó còn khoá dời tuần và chuông.
- Sửa một điểm đã có từ trước mốc thì giữ như nay.
- Lưu điểm vào ô dấu 3 giữ nguyên tuần thi cũ, không dời về tuần này.
- Kiểm `D41a-7`: MT2 thiếu Listening quá mốc, MT3 đã có điểm; nhập L 4.0 (dưới kỳ vọng) → điểm lưu, `sos_cases` và tín hiệu thêm 0 dòng, tuần thi không đổi; Hoàn tác → ô trống, vẫn 0 dòng. `D41a-8`: chưa có MT3 → mở Case như thường. `D41a-9`: MT2 L có điểm trong hạn, nay sửa → như trước phiếu này.

### - [ ] Việc 4 · Giữ quyền chấm cho người đang giữ bài
```ts
/** Ô quá 30 ngày CHƯA có điểm mà `p` vốn là người chấm: GV cũ giữ ô lúc thi, hoặc GV Speaking với MT0 lớp thường đã kết thúc. */
export function giuBaiQuaHan(p: Principal, o: { classId: number; attemptId: number; skill: string; kind?: string | null }, today: string): boolean
```
- Đặt ở `scoreDebt.ts` cạnh `giuOGhi`. Thứ tự hỏi: `p.lopPcHet` có lớp này, hoặc (`speaking`, `mt0`, `laGvSpeaking(p)`, đúng phạm vi lớp của `laGvSpeakingSua`) → hết 0 câu; rồi mới một câu đọc đúng ô: `huy_vang = 3` và chưa có điểm; GV cũ hỏi thêm `laNguoiGiuO`.
- **Không** nới `PHAN_CONG_CU_SQL`: câu đó chạy mọi request của mọi người. **Không** nới `lopConViec`: hàng Chấm Speaking vẫn rời như nay.
- Nối ở: `scoreEditPath` (trả `'assigned'`, sau dòng GV Speaking) · `cuaLuot` (mở xem đúng lượt đó) · cờ sửa từng ô ở `skillCells` (~566) và lưới lớp thường (`regular.ts:1522`). Hai chỗ sau đã có dòng lịch và điểm, chỉ gọi khi ô mang dấu 3.
- Ai đang được chấm thì giữ nguyên. Lộ trình Fast Track đã kết thúc vẫn theo N198.
- Kiểm `D41a-10`, gọi thẳng API: GV cũ Reading giữ ô lúc thi lưu Reading dấu 3 → 200; Listening cùng lượt → 403; Reading lượt thi sau ngày đổi GV → 403; ô đã có điểm → 403; xem lượt khác của lớp → 403. `D41a-11`: GV Speaking, MT0 lớp thường kết thúc 60 ngày, S dấu 3 → 200, Writing → 403, S đã có điểm → 403. `D41a-12`: GV đã nghỉ, TVV, CX → 403.

### - [ ] Việc 5 · Ô ghi "chưa chấm"
- `Nhan.tsx`: `OChuaCham({ onMo }: { onMo?: () => void })`, chữ `text-[13px] text-dim`, không khung, không nền, không vàng. Có `onMo` thì là nút (`DESIGN.md` T6: sửa tại chỗ). `OKhongDiem` gặp mã 3 trả `OChuaCham`, nên nơi đang dùng nó tự đổi.
- Thay `ChipDaHuy` khi dấu 3 ở: `HopNhapDiem.tsx` (`hienO`, `lyDoHuyO`) · `HopNhapDiemHop.tsx` · `LuoiThuong.tsx` (~623, `OHuyGo`) · `cham/MotKyNang.tsx` · `BangLuotPanel.tsx:232` · `MoRongSos.tsx` · `BangHoSoLop.tsx` · `hoSo/oDiem.tsx:66`. Ba bảng sau bọc `NutDiemMt` để bấm là mở hộp chấm. `skillCells` trả thêm `huyQuaHan` (nay chỉ lớp thường có).
- `HopNhapDiemHop.tsx:76`: `daHuy` trừ dấu 3, nên không hiện và không đòi ô "Thi tuần".
- W1 có điểm, W2 thiếu: W1 giữ điểm, chỉ W2 "chưa chấm".
- `vang.ts` (`lyDoHuy`, `lyDoHuyTuMa`) trả "chưa chấm" cho mã 3; `diemDong.ts` (`chuBiHuy`, `dongBiHuy`) và `oMt.ts` (`loaiKn`, `dongKn`) không xếp mã 3 vào "Bị huỷ".
- `trangThaiTT` thêm `huyQuaHan?`: trả `dang-thi`, nên nút chính là Nhập điểm, không có "Khôi phục". Truyền cờ ở năm nơi gọi.
- Bản Anh: "not graded".
- Kiểm `D41a-13`: `lyDoHuyTuMa(3) === 'chưa chấm'`; `chuBiHuy` không nhận mã 3; `trangThaiTT({ sit: 'cancelled', huyQuaHan: true, … }) === 'dang-thi'`. Sửa QH-0, `prN314:22`. Ảnh 1440 và 1280, sáng và tối: lưới FT, lưới lớp thường, hộp chấm, Hồ sơ HV, Hồ sơ Lớp, panel lượt.

### - [ ] Việc 6 · Tìm lại ở Lưu trữ
- Máy chủ, `canCham.ts`: `dsBaiQuaHan30(p, { branchId, classId }, coDong)` trả `{ n, rows? }`; dòng: `attemptId, skill, studentId, ten, classId, lop, luot, tuan, gv, sua`. Đọc `huy_vang = 3`, chưa có điểm, lượt chưa huỷ, không lịch sử. Phạm vi `scopeXemLuotCham`; GVCN thấy cả lớp chủ nhiệm, GV bộ môn chỉ ô mình giữ, GV cũ và GV Speaking theo `giuBaiQuaHan`. Đường `GET /cham/qua-30-ngay?rows=1`.
- Web, `PanelQuaHan30.tsx` theo khung `C.moCu` (`thiet-ke/v75/y/c-0-chung.js`): tiêu đề "Bài quá 30 ngày", dòng phụ "Lưu trữ · n bài"; cột Học viên · Lớp · Đợt · Thiếu · Điểm. Ô Điểm là `NutDiemMt` bọc `OChuaCham`; chấm xong ô hiện điểm, dòng chỉ mất khi mở lại panel (còn chỗ Hoàn tác). Lớp thường mở ô nhập của lớp thường.
- `LuuTruPage.tsx`, tab Công việc: một dòng trên đầu danh sách "Bài quá 30 ngày · n bài ›"; `n = 0` thì không vẽ. Không thêm tab.
- Kiểm `D41a-14`: Head chi nhánh A không thấy bài chi nhánh B; GVCN thấy mọi kỹ năng lớp mình, không thấy lớp khác; GV Reading chỉ thấy Reading của mình; `n` = số dòng; chấm xong `n` bớt 1, Hoàn tác `n` về như cũ.

### - [ ] Việc 7 · Nối vào Test (sau 40a)
- `KhoiThieuDiem.tsx`: 40a-1 đã chừa một dòng cuối khối. Gắn link "Quá 30 ngày · n bài ›" mở cùng panel, có cả khi khối ghi "✓ Đã chấm đủ". GVCN theo lớp chủ nhiệm. Đổi chi nhánh thì `n` đổi theo. GV bộ môn không có khối này (40a) nên tìm ở Lưu trữ.
- `thieuDiem` bỏ thêm ô đã `baiQuaHan30`, để từ 0 giờ tới lúc hàm đêm chạy khối vẫn đúng.
- Xem lại lưới và hộp chấm mới của 40a đã dùng `OChuaCham` chưa.
- Kiểm `D41a-15`: bài dấu 3 không nằm trong số bài của khối, chỉ ở link.

## 5. Thao tác cũ → mới (K11)

| Nay | Sau |
|---|---|
| Chip "Đã huỷ · quá hạn chấm", bấm để nhập điểm | Chữ "chưa chấm", bấm để nhập điểm |
| Hộp chấm hỏi "Thi tuần" ở ô quá hạn | Không hỏi, giữ tuần thi cũ. Ô huỷ thật vẫn hỏi |
| Vắng, Huỷ điểm, Nhận xét, Hoàn tác, lịch sử ô | Giữ nguyên |
| Bấm Khôi phục ở ô quá hạn bị báo "Nhập điểm để mở lại ô." | Không còn mục Khôi phục; máy chủ vẫn chặn (QH-9) |
| Ô "Quá hạn chấm" ở Test (hạn chưa quá 30 ngày) | Giữ, theo 40a |
| Lưu trữ: 4 tab, lọc ngày, lọc lớp | Giữ, thêm một dòng ở tab Công việc |

## 6. Năm chỗ dễ sai

1. Một nơi nạp `lich` quên cột `huy_vang`: giá trị thiếu thành "huỷ thật", lớp thường chốt sai mà không báo lỗi. → `D41a-5`.
2. Lưu điểm xoá dấu 3 trước khi hỏi "chỉ ghi điểm": SOS bật ở lần lưu, hoặc ở Hoàn tác. → `D41a-7`.
3. Quyền mở theo lớp thay vì theo ô: GV cũ xem hoặc sửa được cả lớp. → `D41a-10`, `D41a-12`.
4. Sổ nghĩa vụ rơi ô của lớp đã kết thúc, số "bài quá hạn" ở Phân tích đổi. → QH-5, và so số trước, sau hàm đêm trên bản chép thật.
5. Sửa nhầm `quaHan30` dùng chung: Kết quả PA, tự đóng việc đổi mốc. → QH-3, QH-4 và `D41a-1`.

## 7. Tốc độ + compute

- `/my-work`, `/cham/lich-test`, hồ sơ HV, bảng lớp: **0 câu thêm**. Ghi số câu trước và sau. Việc 4 thêm nhiều nhất hai câu, chỉ khi các đường quyền thường đã từ chối; lưới không hỏi theo từng ô (gom theo lượt).
- `GET /cham/qua-30-ngay`: tối đa 6 câu khi có `rows=1`, không theo số dòng. Đặt trần ở `tocDoDuong.ts` cạnh `/cham/lich-test/qua-han` cho QL, GVCN, GV.
- Chưa có chỉ mục cho `huy_vang` (15.158 dòng lịch): đi từ lượt của lớp trong phạm vi. Ở Test chỉ gọi khi khối đang mở hoặc đang ghi "Đã chấm đủ". Đo dòng đọc bằng `scripts/do-doc/`, ghi vào PR.
- Hàm đêm: đo thời gian một lượt đánh dấu đủ 50 lượt trên bản chép, phải dưới 10 giây.

## 8. Câu cần PTA quyết

| # | Câu | Khuyến nghị; khi chưa có trả lời |
|---|---|---|
| ① | N480 và khung ghi "GV chưa chấm", `lan-7.md` ghi "chưa chấm". | Theo `lan-7.md`, lời muộn hơn. Kế hoạch viết theo hướng này |
| ② | Progress của lớp thường chấm bù khi HV đã có điểm Final: có mở Case không? N484 chỉ nói MT. | Nên chỉ ghi điểm, cùng ý với MT. Chưa trả lời thì giữ như nay |
| ③ | GV cũ chấm xong là hết quyền ở ô đó; sai thì có 15 phút Hoàn tác, sau đó GVCN hoặc Head sửa. | Giữ, giống luật bài trong hạn hiện nay |
| ④ | GV bộ môn không thấy khối "Thiếu điểm" (40a), vậy tìm bài cũ của mình ở đâu? | Ở Lưu trữ › Công việc, như Việc 6. Không thêm lối vào khác |
| ⑤ | Hai Progress đang mang dấu 3 có thể đã chốt theo ba môn. | Kết quả tự tính lại khi đọc. Case nếu đã mở thì không tự xoá, ghi mã lượt vào bàn giao |

**PTA 26/12:** ①, ③, ④, ⑤ theo khuyến nghị. ② **chủ SP chốt 26/12 đêm (N517 ⑤): chỉ ghi điểm, không mở Case, giống MT.**

**Phiếu gốc khác mã:** mã nay đếm 30 ngày từ hạn chấm, không từ tuần thi · `r3-test.md` chỉ nêu Cuối khoá và Kỳ vọng, thật ra mọi kết quả lớp thường và MT0 đều coi dấu 3 là huỷ · chấm bù ở lộ trình đang chạy hiện vẫn mở SOS dù đã có MT sau.

## 9. Lời giao

```text
Bạn làm phần 41a của Đợt 41 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt. Chủ SP đang đi vắng: đừng hỏi, chỗ chưa rõ ghi [XM] rồi làm tiếp.

1. `git fetch`, tạo nhánh `claude/dot-41a-qua-30-ngay` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/41a-bai-qua-30-ngay.md`, và 40a-1, 40a-2, 39a-2 đã vào main (có `KhoiThieuDiem.tsx`, có hàm `vaoChamTest`). Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3 và phiếu 41a; rồi đọc hết `41a-bai-qua-30-ngay.md`. Có dòng "PTA" ở mục 8 thì dòng đó thắng khuyến nghị. Không làm phần khác.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở trang Test, khối "Thiếu điểm", bấm "Quá 30 ngày". Khung quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Khung ghi "–" hay "GV chưa chấm" thì vẫn viết "chưa chấm".
4. Làm Việc 1 đến 7 theo thứ tự: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Kiểm nhanh: `npm run build:server && PISA_CHI_TEP=prDot41a node dist-server/server/src/tests/run.js`. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi. Không có bản chép dữ liệu thật thì ghi "chờ PTA thử" ở Việc 2 và mục 6 số 4, không tự báo đạt.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-41a.md` (có mục "Để bấm thử cuối"); push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19 (sinh việc, quyền, Hoàn tác, SOS), dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```
