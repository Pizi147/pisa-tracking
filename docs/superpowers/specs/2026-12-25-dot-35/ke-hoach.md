# Đợt 35 · Luật mới phần không đổi bố cục: kế hoạch

> **Cho phiên làm:** dùng `superpowers:executing-plans`, làm từng việc, phép kiểm đỏ trước rồi mới sửa. Bước có ô `- [ ]` để đánh dấu. Mỗi phiên chỉ làm phần của mình.

**Mục tiêu:** đưa vào mã các luật chủ SP đã chốt 25/12 mà không phải chờ khung v75: PA đang chạy ghi 4 tuần một lần, hạn mới, một loại vi phạm, tên mới, Admin xoá từng kỹ năng, chốt cuối khoá theo ô tích.

**Cách làm:** sửa hàm luật chung, không vá ở từng nơi gọi. Việc cũ giữ hạn cũ nhờ mốc ngày ghi trong `demo_config` (mẫu N430). Migrate chỉ thêm cột, thêm khoá, không sửa dòng việc.

**Nền:** TypeScript, Express, libsql / Turso, React 18, phép kiểm tự viết ở `server/src/tests`.

**Luật gốc:** `../2026-12-25-gop-y-buoi-hop/luat-moi.md` (thắng mọi ghi chép). **Sự thật trong mã:** `ghi-chep/r1-han.md`, `r2-vipham.md`, `r3-test.md`, đọc ở main `fc1c86176`. Số dòng có thể đã dời: tìm lại bằng `grep` trước khi sửa. "Đề xuất" trong ghi chép chỉ có hiệu lực khi được chép vào mục "PTA quyết" dưới đây.

## Ràng buộc chung

- Việc sinh trước ngày lên bản giữ nguyên hạn, giữ nguyên số đúng hạn, trễ hạn (N325).
- Không HV nào đổi bậc vì bản này. Không xoá, không chuyển dữ liệu cũ.
- Không ghi DB thật, không deploy, không đọc `.env`. Cloud không có bản chép dữ liệu thật: phần "chạy trên bản chép" do PTA làm.
- Chữ trên màn theo K6: "HV", "việc chính", nhãn 1–3 từ. Chữ mới có cả bản tiếng Anh ở `shared/i18n/en/`.
- Không đổi bố cục. Thấy chỗ phải đổi bố cục thì ghi [XM], đừng làm.
- Không bớt kiểm dữ liệu nhập, quyền, chống mất dữ liệu. Thêm cột phải có ở cả `server/src/schema.sql` lẫn migrate; migrate chạy hai lần không làm gì thêm.
- Commit, mô tả PR không có dòng ghi công. Không commit ảnh. Chỉ `git add` từng tệp.
- Lúc làm chỉ chạy phép kiểm liên quan và `npm run typecheck`. `npm run check` một lần ở cuối phần, sau khi gộp `origin/main`; đạt = EXIT 0 và mọi bước `kiem-*`.
- Cuối phần: ghi `ban-giao-35<x>.md` cạnh tệp này (đã làm gì, chỗ biết mà không sửa, "Để bấm thử cuối"), mở PR NHÁP, dừng.

## Chia việc

| Phần | Làm gì | Mở khi nào | Model · effort | B |
|---|---|---|---|---|
| **35a** | PA đang chạy sang 4 tuần | ngay | Opus 5.6 · high | Sonnet 5.6 · xhigh |
| **35b** | Một loại vi phạm, bỏ việc TVV nhắc nhở, "Không nâng bậc VP", "Kèm 1-1 với GV" | ngay | Opus 5.6 · medium | Sonnet 5.6 · high |
| **35c** | Hạn mới | khi 35a vào main (chung `hanChuyenLop.ts`, `caseLop.ts`, `mywork.ts`, `migrate.ts`) | Opus 5.6 · high | Sonnet 5.6 · xhigh |
| **35d** | Admin xoá từng kỹ năng, chốt cuối khoá theo tích | ngay | Sonnet 5.6 · high | Opus 5.6 · medium |
| **35e** | Bài test quá 30 ngày | khi chủ SP duyệt v75 | Opus 5.6 · high | Sonnet 5.6 · xhigh |

Mỗi phần một nhánh `claude/dot-35<x>-…`, một check, một PR. Tệp chung giữa các phần chạy cùng lúc:

| Tệp | Ai được sửa |
|---|---|
| `shared/huongDan/gv.ts` | 35a chỉ câu về kỳ PA (tìm "kỳ cũ") · 35b chỉ câu nhắc nhở · 35c câu về hạn |
| `shared/huongDan/ql.ts` | 35b, gồm cả câu chốt cuối khoá (Việc 5) · 35d không sửa |
| `server/src/migrate.ts`, `schema.sql` | 35a, rồi 35c. 35b, 35d không migrate |
| `shared/domain/cases.ts` | 35a phần kỳ PA · 35b chỉ `NHAN_LOAI_PA_GOC` |
| `server/src/normal/kyVong.ts`, `server/src/duyet/loaiYeuCau.ts` | 35a phần hạn PA · 35b chỉ chữ (tên PA, "Không nâng bậc VP") |
| `server/src/routes/index.ts` | chỉ 35b (ba đường vi phạm) |
| `server/src/fasttrack/attempts.ts`, `skillSchedule.ts`, `thaoTacMt.ts` | chỉ 35d |
| `docs/pta/*`, `plan.md`, `CLAUDE.md`, `DESIGN.md`, `thiet-ke/` | chỉ PTA |

PR #3515 (Đợt 34) đang mở, cũng sửa `shared/huongDan/*` và bản tiếng Anh: vào main trước thì gộp main rồi giữ chữ của nó.

## PTA quyết (chỗ luật chưa nói)

1. Kỳ sau của PA cũ hạn **thứ Năm** như PA mới, kể cả PA đang có hạn thứ Ba.
2. "Lần đang nợ" của PA đã quá hạn: mọi kỳ 2 tuần đã qua tính tới ngày lên bản vẫn là kỳ 2 tuần. Từ đó trở đi là 4 tuần.
3. HV nghỉ rồi quay lại, hoặc đổi lớp sau ngày lên bản: đếm 4 tuần.
4. Việc chính SOS "theo bước muộn nhất": tính cả hạn người dùng sửa tay và bước đã xong, không tính bước đã bỏ.
5. Mọi bước của GVCN trong tuyến theo cùng một hạn với "GVCN gặp HV".
6. Ô số ngày ở Quản trị cho các hạn đã thành ngày cố định thì ẩn, giữ khoá trong dữ liệu vì việc cũ vẫn đọc. Trên bản chép 24/12 chưa có ô nào Quản trị tự đổi.
7. Hạn Mô tả Case đổi cùng phần "GVCN chọn kỹ năng" (chờ v75), không ở đợt này. SOS chốt trước ngày lên bản thì giữ hạn đã ghi.
8. Ra lệnh chuyển lớp sát tuần vào: mức tối thiểu 3 ngày thắng, dù hạn rơi sau ngày vào lớp.
9. Việc nhắc nhở cũ đã rời thì không sinh lại, trừ khi bấm Hoàn tác.
10. "Không nâng bậc VP" ở HV đang RP 2.1 + M: vẫn sinh việc họp như mã đang chạy.
11. "Kèm 1-1 với GV" chỉ thay tên loại phương án và chip gọi tên loại đó. Chữ "Tutor" nghĩa là buổi học hay người dạy thì để phần chờ v75.
12. Nút "Xử lý" cho nhắc nhở cũ, ô đề xuất nâng bậc: chờ v75.

## Để ý khi rà (người dùng dễ vấp)

- PA tạo đúng trong ngày lên bản, sau lúc migrate: phải sang 4 tuần sau lần ghi đầu, không kẹt 2 tuần mãi (Việc 1).
- Trang ghi vi phạm mở sẵn từ trước khi lên bản, còn công tắc cũ: bấm Lưu phải báo lỗi và giữ chữ, không lặng lẽ thành vi phạm thật (Việc 3).
- HV Tạm dừng rồi quay lại, việc gọi PH có hạn Chủ nhật: hạn không sớm hơn hạn cũ, không trượt sai (Việc 7).
- Admin xoá kỹ năng trống cuối cùng của lượt: lượt đủ điểm nên máy chốt ngay, có thể mở SOS; hộp hỏi phải nói trước (Việc 9).
- Sửa hướng của một HV ở Cuối khoá mà quên tích: HV đó không được chốt và người dùng phải thấy điều đó (Việc 10).

---

# 35a · PA đang chạy sang 4 tuần

### Việc 1: cột mốc và hàm tính kỳ

**Tệp:** sửa `shared/domain/week.ts`, `kyPa.ts`, `congViec.ts`, `paDongBo.ts`, `display.ts` · `server/src/schema.sql` · `server/src/migrate.ts` · tạo `server/src/migrate/prDot35Pa4Tuan.ts`, `server/src/tests/prDot35Pa.tests.ts`

**Giao diện:**
- Cột `case_interventions.ky_4_tuan_tu TEXT` (NULL = PA không đổi kỳ giữa chừng), gọi tắt là M.
- `hanKyGhiKetQua(batDau, sau, soBuoi, moc, ky4Tu?: string | null)`; `kyDai`, `hanKe`, `dauKyKqPa`, `hanTuNgay`, `hanDaKhep` nhận `ky4Tu` ở cuối. `DongPaKy`, `PaKy` có thêm trường `ky4Tu`; `paKyCua` điền trường này.
- `KHOA_PR_DOT35_PA = 'pr_dot35_pa_4_tuan'`; `migratePrDot35Pa4Tuan(conn, applied: string[]): void`.

Thuật toán khi có M (PA kỳ 2 tuần, không phải PA 1 buổi):

```
cu = hạn lưới 2 tuần đầu tiên > sau (tính như nay)
sau < M  → min(cu, M)
sau ≥ M  → thứ Hai của tuần chứa M + 28·n + 3 ngày, n nhỏ nhất cho kết quả > sau,
           gộp kỳ cuối theo mốc PA như PA mới (N469)
```

- [ ] **Bước 1: phép kiểm đỏ** trong `prDot35Pa.tests.ts`

```ts
// PA bắt đầu T2 07/12/26, hạn cũ thứ Ba: 22/12, 05/01, 19/01. M = 05/01.
eq(hanKyGhiKetQua('2026-12-07', null, 5, null, '2027-01-05'), '2026-12-22');
eq(hanKyGhiKetQua('2026-12-07', '2026-12-22', 5, null, '2027-01-05'), '2027-01-05');
eq(hanKyGhiKetQua('2026-12-07', '2027-01-05', 5, null, '2027-01-05'), '2027-02-04');
eq(hanKyGhiKetQua('2026-12-07', '2027-02-04', 5, null, '2027-01-05'), '2027-03-04');
// Hạn đang có lệch lưới vì xếp bù: M thắng lưới cũ
eq(hanKyGhiKetQua('2026-12-07', '2026-12-29', 5, null, '2026-12-31'), '2026-12-31');
// Không M, và PA 1 buổi: y như trước
eq(hanKyGhiKetQua('2026-12-07', '2027-01-05', 5), '2027-01-19');
eq(hanKyGhiKetQua('2026-12-07', '2026-12-15', 1, null, '2027-01-05'), hanKyGhiKetQua('2026-12-07', '2026-12-15', 1));
// Luôn tiến: 60 lần liền, mỗi lần kết quả > lần trước, có và không có mốc PA
```

- [ ] **Bước 2:** chạy, thấy đỏ vì hàm chưa nhận tham số thứ năm.
- [ ] **Bước 3:** thêm cột, thêm tham số, làm theo thuật toán trên. Chữ kỳ ("W1–W4 JAN") của hạn ≤ M là 2 tuần, của hạn > M là 4 tuần.
- [ ] **Bước 4: migrate.** Chạy sau `migratePrDot33bKqPa`, một lần theo khoá. Điền M cho mọi PA có `action_due`, kỳ tại ngày bắt đầu là 14 ngày, `so_buoi` khác 1, không phải bổ trợ miễn phí, kể cả PA đã đóng (mở lại sau này vẫn đúng):
  `action_due` ≥ ngày lên bản → M = `action_due`; đã qua → M = hạn lưới 2 tuần cuối cùng ≤ ngày lên bản, không sớm hơn `action_due`.
- [ ] **Bước 5: PA tạo sau khi migrate** mà kỳ tại ngày bắt đầu còn là 14 ngày (tạo đúng ngày lên bản, hoặc lùi ngày bắt đầu): ghi luôn M = hạn đầu tiên. Đặt ở hàm chung tạo PA, không đặt ở từng nơi gọi.
- [ ] **Bước 6: phép kiểm migrate**

```ts
// Ngày lên bản 26/12/26
// PA 07/12, action_due 05/01/27 → M '2027-01-05', action_due không đổi
// PA 23/11, action_due 08/12 (đang nợ) → M '2026-12-22'; ghi bù ngày 26/12 → hạn kế '2027-01-21'
// PA so_buoi = 1 → M null. PA kỳ 4 tuần → M null. Chạy migrate lần hai: 0 dòng đổi
// PA tạo 26/12 sau migrate → M = hạn đầu; hạn thứ hai = thứ Năm, 28 ngày sau thứ Hai của tuần M
```

- [ ] **Bước 7:** chạy, thấy đạt. Commit "PA đang chạy: kỳ sau lần đang nợ là 4 tuần".

### Việc 2: mọi nơi đọc hạn PA nhận M

**Tệp:** `grep -rn "paKyCua\|hanKyGhiKetQua\|hanKe(" shared server/src web/src`. Đã biết: `hanChuyenLop.ts`, `caseLop.ts`, `sosAuto.ts`, `boTro.ts`, `cases.ts` (server/src/cases) · `metrics.ts`, `mywork.ts` (worklist) · `hieuQuaPa.ts`, `soNghiaVu.ts` (phanTich) · `cuoiKhoa.ts`, `kyVong.ts` (normal) · `loaiYeuCau.ts` · `CapNhatTuan.tsx` · chữ "giữ kỳ cũ" ở `shared/huongDan/gv.ts` và `shared/i18n/en/hd3Admin.ts`.

Câu SELECT nào cấp dòng cho `paKyCua` mà thiếu cột thì lặng lẽ tính 2 tuần. Vì vậy `paKyCua` phải **ném lỗi** khi dòng không có khoá `ky_4_tuan_tu` (`undefined`, khác `null`).

- [ ] **Bước 1: phép kiểm đỏ:** một PA có M đã qua, hạn 04/02/27. Công việc, hồ sơ HV, tab Case của lớp, panel, Tổng quan, sổ nghĩa vụ, hiệu quả PA cùng trả `2027-02-04`. Thêm: chuyển lớp, xếp bù, HV Tạm dừng rồi quay lại, Hoàn tác lần ghi.
- [ ] **Bước 2:** thêm cột vào từng câu SELECT, truyền M. Không thêm câu SQL.
- [ ] **Bước 3: số cũ không đổi:** sổ nghĩa vụ, đúng hạn, trễ của PA cũ với mọi hạn ≤ M giống hệt trước migrate (dựng ba PA: chưa tới hạn, quá 1 kỳ, quá trên 30 ngày).
- [ ] **Bước 4:** chạy cùng `prDot33b*`, `prDot10*`, `prKyKqPa*`, `prQuaHan*`: đạt. Phép kiểm nào khoá "PA cũ 2 tuần tới hết" thì đổi theo luật mới và ghi trong PR vì sao. Commit.

**Tốc độ + compute 35a:** 0 câu SQL thêm ở `/my-work`, Tổng quan, chuông. Ghi số câu `/my-work` của GV trước và sau.

---

# 35b · Vi phạm và tên mới

### Việc 3: một loại vi phạm, bỏ việc TVV nhắc nhở

**Tệp:** `server/src/yThuc/nhacNho.ts`, `violations.ts` · `server/src/ops/doiChieuSo.ts` · `server/src/routes/index.ts` · `shared/domain/yThuc.ts` · `web/src/modules/yThuc/RecordViolationPanel.tsx` · chữ và bản tiếng Anh theo `r2-vipham.md` mục 2 · phép kiểm mới `prDot35Vp.tests.ts`, sửa `nhacNho.tests.ts`, `prDot18b.tests.ts`

- [ ] **Bước 1: phép kiểm đỏ**

```ts
// POST một và POST nhiều với chiNhac: true → 400 'Đã bỏ "Chỉ nhắc nhở". Tải lại trang rồi ghi lại.', không dòng nào được ghi
// PATCH chiNhac 0 → 1: 400 cùng câu. PATCH 1 → 0: 200. PATCH chữ của nhắc nhở cũ kèm chiNhac: true: 200, bậc không đổi
// Hàm đêm chạy 5 ngày liền với nhắc nhở cũ không có việc: 0 dòng viec_bao_ph mới
// Việc nhắc nhở cũ đang mở: báo, trả lại, Hoàn tác được; HV có thêm vi phạm thì việc đó không nhận thêm mục
// viPhamDangCho({ trangThai: 'da_ghi_nhan', chiNhac: true, nhacPh: null, ngayGhi: '2026-12-24', … }, '2026-12-26') === false
// cùng dòng, nhacPh: { trangThai: 'mo' } → true
// Bậc và số "3 / 2" của mọi HV trong bộ dựng: bằng nhau trước và sau
```

- [ ] **Bước 2:** ở `nhacNho.ts` bỏ `nhacNhoDem`, khối sinh hàng mới (`const cho = …`) và hằng chỉ khối đó dùng; bỏ dòng gọi ở `doiChieuSo.ts`. GIỮ phần đóng hàng, phần mở lại khi Hoàn tác, `tinViPhamTvv`, `nguoiNhanTin`, `goTinViPhamTvv`, `CHO_MAI_TU_NGAY_GHI`.
- [ ] **Bước 3:** `viPhamDangCho`: nhắc nhở không có việc đang mở thì là lịch sử.
- [ ] **Bước 4:** chặn ở ba đường API như bước 1. GIỮ cột `chi_nhac` và mọi câu lọc `chi_nhac = 0`: máy đang dùng cột này để rút vi phạm.
- [ ] **Bước 5:** gỡ công tắc "Vi phạm / Chỉ nhắc nhở" ở `RecordViolationPanel.tsx` và chữ đi theo. Báo lỗi 400 thì chữ đang gõ còn nguyên. Chữ "Vi phạm / Nhắc nhở" ở menu, nút, hướng dẫn thành "Vi phạm". GIỮ nhãn "Nhắc nhở" trên dòng cũ và ô lọc ở Hồ sơ HV.
- [ ] **Bước 6:** chạy cả nhóm phép kiểm dùng `chiNhac` (danh sách ở `r2-vipham.md` mục 7): đạt. Chụp form ghi vi phạm 1440. Commit.

### Việc 4: "Không nâng bậc VP"

**Tệp:** sáu chỗ hiện chữ và khoá tiếng Anh ở `r2-vipham.md` mục 4 · `prLuat5.tests.ts`, `prN187.tests.ts`

- [ ] Sửa hai phép kiểm sang chữ mới, chạy thấy đỏ, đổi chữ, chạy lại đạt. Thẻ duyệt cũ đang chờ cũng hiện chữ mới (tính lúc đọc, không migrate). Chụp hàng nút xử lý ở 1440 và 1280, chữ không tràn, không xuống dòng. Commit.

### Việc 5: "Kèm 1-1 với GV"

**Tệp:** `shared/domain/cases.ts` (`NHAN_LOAI_PA_GOC.tutor`) · `shared/domain/sos.ts:86–87` · `server/src/cases/sos.ts:72, 75, 78` · `server/src/normal/kyVong.ts:511` · `server/src/duyet/loaiYeuCau.ts:232` · `shared/i18n/en/` · `shared/huongDan/ql.ts` · `server/src/ops/kiemSauInit.ts`

- [ ] **Bước 1: phép kiểm đỏ**

```ts
eq(INTERVENTION_KIND_LABEL.tutor, 'Kèm 1-1 với GV');
// 'Tutor · đến MT3' → 'Kèm 1-1 · đến MT3'; chip Head duyệt 'Tutor' → 'Kèm 1-1'
// PA cũ có câu người gõ 'Học Tutor …' giữ nguyên câu; laCauMauPaCu vẫn nhận câu mẫu cũ
// bản tiếng Anh: khoá cũ 'Học Tutor' còn, khoá mới có
```

- [ ] **Bước 2:** đổi theo tệp trên. Mã `tutor` trong dữ liệu không đổi.
- [ ] **Bước 3:** tên gốc bị bản cấu hình Quản trị đè nếu có dòng `cau_hinh_phien_ban.loai = 'phuong_an'` (bản chép: 0 dòng). `kiemSauInit` in một dòng cảnh báo khi có dòng loại này mà tên còn "Học Tutor".
- [ ] **Bước 4:** hộ 35d: `shared/huongDan/ql.ts`, hai câu về chốt cuối khoá thành ý "tích HV cần chốt rồi bấm Chốt; HV không tích thì vẫn Chưa chốt". Commit.

**Tốc độ + compute 35b:** bớt một lượt quét mỗi đêm. Không câu SQL mới ở đường gọi nhiều.

---

# 35c · Hạn mới

### Việc 6: hàm hạn và mốc lên bản

**Tệp:** `shared/domain/display.ts`, `sos.ts`, `baoPhTvv.ts`, `phanCongGv.ts`, `cases.ts` · `server/src/platform/cauHinh.ts` · `server/src/migrate.ts` · `server/src/seed/duLieuNen.ts` (tìm `KHOA_HAN_BPXL`) · `server/src/ops/kiemSauInit.ts` · tạo `server/src/tests/prDot35Han.tests.ts`

**Giao diện:**
- `hanChuNhat(sinh: string, toiThieu = 3): string` = Chủ nhật tuần đó, không sớm hơn ngày sinh + `toiThieu`.
- `hanChuNhatSau(sinh: string): string` = Chủ nhật của tuần kế.
- `KHOA_HAN_DOT35 = 'dot35_han_moi_da_chay'`, `datMocHanDot35(f)`, thêm vào câu gộp trong `mocHan` (vẫn MỘT câu). DB mới ghi `''`.
- `hanTruocTuanVao(tuanVao, homNay, toiThieu = 3)`; `yeuCauDuyet.ts` (Head duyệt) truyền `0`.

- [ ] **Bước 1: phép kiểm đỏ** (T2 = 04/01/27)

```ts
// hanChuNhat(d, 4): T2 04→10/01 · T3 05→10/01 · T4 06→10/01 · T5 07→11/01 · T6 08→12/01 · T7 09→13/01 · CN 10→14/01
// hanChuNhat(d) (3 ngày) bảy ngày y như trước
// hanChuNhatSau: T2 04 → 17/01, CN 10 → 17/01
// hanTruocTuanVao('2027-01-11','2027-01-05') = '2027-01-10'; ('2027-01-11','2027-01-08') = '2027-01-11'; (…, '2027-01-08', 0) = '2027-01-10'
// Mốc 2027-01-06: dòng tạo 05/01 giữ hạn cũ, dòng tạo 06/01 hạn mới, cho Kết quả họp · bước GVCN · việc chính · Thêm PA
```

- [ ] **Bước 2:** viết hàm, khoá, mốc. Ngày so với mốc là ngày giờ VN của cột gốc.
- [ ] **Bước 3:** áp hàm:

| Việc | Hàm | Hạn mới | Gốc |
|---|---|---|---|
| Kết quả họp SOS | `hanPhanMeeting` (không vi phạm, không `xep_lich`) | `hanChuNhatSau` | `meeting_phan.tao_luc` |
| GVCN gặp HV và bước GVCN khác | `hanPhoiHop` (trừ Chọn bước) | `hanChuNhat(…, 4)` | `created_at` |
| Thêm PA | `hanThemPa` | `hanChuNhat(…, 4)`; `han_them_pa` vẫn thắng | `created_at`, không phải `detected_at` |
| Trao đổi với PH, trừ vi phạm và nhắc nhở | `hanBaoPh` | `hanChuNhat(…, 4)` | ngày sinh, ghi sẵn |
| Trao đổi với PH sau họp | `yThuc/phoiHop.ts` (`hanTvv`) | gọi `hanBaoPh` | ngày sinh |
| Đổi GV ngay | `hanBanGiaoGv` | `hanChuNhat` | ngày đổi |

  Xếp lịch họp, Chọn bước, họp vi phạm, xử lý vi phạm, Head duyệt: không đụng. Hạn Case đã ghi ở `sos_cases.han_xac_nhan`: không đụng ở đợt này.
- [ ] **Bước 4:** `caseLop.ts` và mọi câu gọi `hanThemPa` lấy thêm `created_at`; cửa sổ SQL ở `viecDaXong.ts` lọc theo `created_at`. `classes/schedule.ts` có câu SQL chép công thức hạn bàn giao: sửa cùng, có phép kiểm so câu SQL với hàm trên bảy ngày.
- [ ] **Bước 5:** chạy, đạt. Đổi số ở các phép kiểm liệt kê ở `r1-han.md` mục 2; nhóm vi phạm trong mục đó phải xanh mà không sửa. Commit.

### Việc 7: việc chính theo bước muộn nhất; HV Tạm dừng

**Tệp:** `server/src/yThuc/sosCha.ts` · `shared/domain/sos.ts` · `shared/domain/baoPhTvv.ts` (`hanBaoPhHieuLuc`) · `prDot35Han.tests.ts`

**Giao diện:** `hanViecChinh(sosLuc: string, buoc: readonly { han: string | null; daBo: boolean }[]): string | null`. Tuyến mở trước mốc, hoặc không có bước nào có hạn → `hanSos(sosLuc)`.

- [ ] **Bước 1: phép kiểm đỏ**

```ts
// Tuyến sau mốc: GVCN 10/01, Kết quả họp 17/01, TVV 10/01 → '2027-01-17'
// Bỏ bước họp → '2027-01-10'. Sửa tay hạn TVV thành 20/01 → '2027-01-20'. Bước họp đã xong → vẫn '2027-01-17'
// Tuyến trước mốc → hanSos như cũ
// Quay lại học: việc hạn 10/01, HV dừng 06/01, quay lại 13/01 (T4) → '2027-01-17'; quay lại 07/01 → '2027-01-11'
// Dừng trước ngày sinh việc: hạn không đổi. Loại vi phạm: kết quả y như trước
```

- [ ] **Bước 2:** hạn từng bước lấy trong chính câu của `dongChaCuaLuot` (JSON con), không thêm câu.
- [ ] **Bước 3:** `hanBaoPhHieuLuc`, loại khác vi phạm và nhắc nhở, việc sinh từ mốc: với mỗi khoảng đã kết thúc và bắt đầu không sau hạn đang có, hạn = muộn hơn giữa hạn đang có và `hanChuNhat(ngày quay lại, 4)`. Việc sinh trước mốc đi công thức cũ. Không suy được ngày sinh từ hạn thì truyền `tao_luc` vào, không đoán.
- [ ] **Bước 4:** cùng một tuyến, việc chính ra cùng một hạn ở Công việc, Đang theo dõi, Tuyến, hồ sơ HV, sổ nghĩa vụ. Chạy, đạt. Commit.

### Việc 8: chữ và màn Hạn mặc định

**Tệp:** `shared/domain/hanMacDinh.ts` (`CHU_HANG`) · `shared/huongDan/gv.ts`, `tvv.ts` · `quyCheCase.ts`, `quyCheYThuc.ts` · `web/src/modules/platform/HanMacDinhAdmin.tsx`, `platform/cauHinh/BangDanhSach.tsx`, `platform/cauHinh/BangMoc.tsx`, `yThuc/TinhHinh.tsx` · `server/src/worklist/mywork.ts` (câu gợi ý nhóm) · bản tiếng Anh

- [ ] Thêm mã chữ cho "Chủ nhật, tối thiểu 4 ngày" và "Chủ nhật tuần sau", thay ở các dòng trong `r1-han.md` mục 3. Phép kiểm: không câu hướng dẫn nào còn ghi số ngày cũ cho các việc ở bảng Việc 6.
- [ ] Ẩn ô không còn tác dụng: `bao_ph_khac`, `sos_chinh`, `ban_giao_doi_gv.ngay`, và ô số ngày của bước GVCN, Meeting ở Case & SOS. GIỮ khoá trong dữ liệu. `xac_nhan_case` GIỮ hiện tới phần chọn kỹ năng. Lưu màn này không làm mất giá trị ô đã ẩn (có phép kiểm). Chụp 1440. Commit.

**Tốc độ + compute 35c:** mốc vào câu `IN (…)` có sẵn. 0 câu thêm ở `/my-work`, `/tong-quan/v5`, Tuyến, chuông; ghi số đo trước và sau. Trần ở `tests/tocDoDuong.ts` không nới.

---

# 35d · Admin xoá kỹ năng, chốt theo tích

### Việc 9: Admin xoá, khôi phục từng kỹ năng của lượt MT

**Tệp:** `server/src/fasttrack/skillSchedule.ts` (`setSkillScope`), `attempts.ts` (`setSkillSkip`, hai chỗ kiểm quyền khác) · `server/src/platform/moSuaLichTest.ts` (`coHopKyNang`) · `shared/domain/thaoTacMt.ts` (chữ "Chỉ Head") · tạo `server/src/tests/prDot35Admin.tests.ts` · sửa `prOv10a.tests.ts` (OV10a-3), `prQuyenL1L6.tests.ts`

**Giao diện:** `duocBoKyNang(p: Principal, ctx: Ctx): boolean` ở `moSuaLichTest.ts` = có `ATTEMPT_SKIP_SKILL`, hoặc là Admin có quyền sửa lịch Test ở đúng chi nhánh của lớp. Mọi chỗ hỏi `ATTEMPT_SKIP_SKILL` cho việc này đi qua hàm đó. Không cấp quyền mới cho vai, không migrate.

- [ ] **Bước 1: phép kiểm đỏ**

```ts
// Admin đúng chi nhánh: bỏ kỹ năng trống → 200; Admin chi nhánh khác → 403; GV, GVCN, TVV, CX → 403; BPXL giữ luật cũ
// Admin, kỹ năng có điểm: 409 lần đầu; gửi kèm xoaDiem → 200, W1 và W2 cùng mất, có nhật ký
// Case chỉ dựa trên điểm đó: rút. Case đã có việc thật: giữ, báo xem lại
// Khôi phục (skipped: false) → 200, kỹ năng về, ô trống
// Lớp thường: vẫn chặn, câu chặn như cũ
```

- [ ] **Bước 2:** viết hàm, thay các chỗ hỏi quyền. Mục "Xoá kỹ năng" ở hộp MT sáng với Admin (`coHopKyNang.huy`).
- [ ] **Bước 3:** hộp hỏi lại: khi xoá kỹ năng trống cuối cùng thì thêm một câu "Lượt đủ điểm, máy sẽ chốt kết quả." Không thêm nút. Có Hoàn tác như Head đang có.
- [ ] **Bước 4:** chạy, đạt. Chụp hộp MT vai Admin. Commit. PTA chạy `/security-review` cho PR này (K30).

### Việc 10: Chốt cuối khoá chỉ chốt HV được tích

**Tệp:** `web/src/modules/classes/CuoiKhoaLop.tsx` · phép kiểm `CK-15` (`server/src/tests/prCuoiKhoa.tests.ts`) · bản tiếng Anh nếu có chữ mới

- [ ] **Bước 1:** `seChot` = HV trong `guiDuoc` mà có trong `chon`. Đặt phần lọc thành hàm thuần `locSeChot(guiDuoc, chon)` ở `shared/domain/` để có phép kiểm.

```ts
// 5 HV sẵn sàng, tích 2 → gửi đúng 2, không tích ai → danh sách rỗng, nút mờ
// Tích HV chưa sẵn sàng → không nằm trong danh sách gửi
```

- [ ] **Bước 2:** dùng `seChot` cho nút Chốt, số trên nút, câu xác nhận, `soBac`, `chot()`. `xongHet` giữ `guiDuoc`. "Thử lại n HV" giữ như cũ.
- [ ] **Bước 3:** HV đã sửa hướng mà chưa tích: số trên nút là "Chốt n HV" theo ô tích, và chốt xong HV đó vẫn là "Chưa chốt", chữ đang sửa còn nguyên. Không tự tích hộ.
- [ ] **Bước 4:** phép kiểm máy chủ: chốt 2 / 5 thì việc "Chốt lộ trình" còn, đếm 3; Hoàn tác trả đúng 2 HV; chốt lần hai với 3 HV còn lại thì việc đóng. Chụp thanh chốt 1440. Commit.

**Tốc độ + compute 35d:** không câu SQL mới ở đường gọi nhiều; chốt gửi ít HV hơn.

---

# 35e · Bài test quá 30 ngày (CHƯA MỞ)

Chờ khung v75 (ô "GV chưa chấm", link "Quá 30 ngày · n bài ›", khối "Chưa chấm đủ" thêm GVCN). Chủ SP đã trả lời (N484): lượt còn ô "GV chưa chấm" thì KHÔNG chốt, không SOS, giữ như mã đang chạy (`shared/domain/fasttrack.ts`, `huy_vang === 3`); chấm bù khi HV đã có MT sau đã thi thì chỉ ghi điểm, không mở SOS, Case mới. Sự thật trong mã và cách chia: `ghi-chep/r3-test.md` mục 1, 2, 3, 6. Bước chi tiết viết khi mở.

PTA đã quyết: đếm 30 ngày từ Chủ nhật tuần thi · hạn Head dời xa hơn thì chờ hết hạn đó · giữ `huy_vang = 3` làm dấu · chỗ tìm lại ở trang Lưu trữ chung · hàm mốc mới riêng cho bài chấm, không sửa `quaHan30` · mốc, kết quả và quyền (A1, A2) phải cùng một PR với chỗ tìm lại, không vào main trước.

---

## Câu K19 mỗi PR phải trả lời

| Phần | Nhóm câu ở `docs/pta/cau-hoi-logic.md` | Phép kiểm bắt buộc |
|---|---|---|
| 35a | sinh việc, hạn, Hoàn tác, migrate, chuyển lớp | Việc 1 bước 6; Việc 2 bước 1, 3 |
| 35b | vi phạm, việc TVV, chuông | Việc 3 bước 1 |
| 35c | hạn, SOS, việc chính, HV Tạm dừng, migrate | Việc 6 bước 1; Việc 7 bước 1, 4 |
| 35d | quyền, xoá và khôi phục, SOS theo điểm, chuyển lớp | Việc 9 bước 1; Việc 10 bước 4 |

## PTA làm khi nhận PR

- 35a: chép `mig.sqlite` ra scratchpad, chạy migrate hai lần. So mọi PA có hạn (852 đang chạy) trước và sau: hạn đang có không đổi, sổ nghĩa vụ với hạn ≤ M không đổi dòng nào.
- 35b: so bậc và "3 / 2" của mọi HV trước, sau: 0 khác. Đếm lại việc nhắc nhở đang mở.
- 35c: so hạn mọi việc đang mở trước, sau: 0 khác.
- 35a, 35b, 35c: `/code-review high`. 35d: `/security-review`.
- Vào main thì gắn "[N479 SỬA]" vào dòng luật cũ ở `plan.md` 1.6 và ghi số PR ở `luat-moi.md`.
