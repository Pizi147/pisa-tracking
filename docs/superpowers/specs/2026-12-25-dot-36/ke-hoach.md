# Đợt 36 · Việc chủ SP đã bảo mà còn sót: kế hoạch

> **Cho phiên làm:** dùng `superpowers:executing-plans`, làm từng việc, phép kiểm đỏ trước rồi mới sửa. Bước có ô `- [ ]` để đánh dấu. Mỗi phiên chỉ làm phần của mình, không hỏi được ai: chỗ nào kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao.

**Mục tiêu:** làm nốt chín ý chủ SP đã chốt (A1, A2, A3, A5, A6, A7, B1, B3 và một việc nhỏ), không đổi bố cục màn nào.

**Cách làm:** dùng lại hàm luật, ô chọn, đường Hoàn tác đang có. Không migrate, không bảng mới, không cột mới.

**Nền:** TypeScript, Express, libsql / Turso, React 18, phép kiểm tự viết ở `server/src/tests`.

**Luật gốc:** `viec-sot.md` cạnh tệp này, `plan.md` N487, N239, N480, N76b. Đọc mã ở main `1ac2a93ec`. Số dòng có thể đã dời: tìm lại bằng `grep` trước khi sửa.

## Ràng buộc chung

- Không ghi DB thật, không deploy, không đọc `.env`. Cloud không có bản chép dữ liệu thật: phần đếm trên bản chép do PTA làm.
- Không đổi quyền ghi trên máy chủ. Không bớt kiểm dữ liệu nhập, chống mất dữ liệu.
- Không đổi bố cục. Thấy chỗ phải đổi thì ghi [XM], đừng làm.
- Chữ theo K6: "HV", nhãn 1–3 từ, không chú thích tĩnh. Chữ mới có bản tiếng Anh ở tệp mới `shared/i18n/en/dot36<x>.ts` (thêm một dòng nạp ở `shared/i18n/en.ts`).
- Ô lưu ngay theo K5: "✓ Đã lưu · Hoàn tác" ngay tại ô, ô vẫn sửa lại được, lưu hỏng thì giữ lựa chọn và nói lý do, không báo xong khi chưa lưu.
- Không sửa `shared/huongDan/*`, `docs/pta/*`, `plan.md`, `CLAUDE.md`, `DESIGN.md`, `thiet-ke/`. Câu trợ giúp nào thành sai thì ghi vào bàn giao.
- Commit, mô tả PR không có dòng ghi công. Không commit ảnh. Chỉ `git add` từng tệp.
- Lúc làm chỉ chạy phép kiểm liên quan và `npm run typecheck`. `npm run check` một lần ở cuối phần, sau khi gộp `origin/main`; đạt = EXIT 0 và mọi bước `kiem-*`.
- Cuối phần: ghi `ban-giao-36<x>.md` cạnh tệp này (đã làm gì, biết mà không sửa, "Để bấm thử cuối"), mở PR NHÁP, dừng.

## Chia việc

A6 bản mới nặng hơn nên chia lại theo nhóm tệp: mỗi phần giữ trọn một nhóm, không chung tệp mã với phần khác.

| Phần | Làm gì | Mở khi nào | Model · effort | B |
|---|---|---|---|---|
| **36a** | A1 Số lượng MT ở lớp thường · A2 báo Head HV thiếu MT | khi 35a và 35c vào main (chung `mywork.ts`, `tocDoDuong.ts`, `classes/schedule.ts`) | Opus 5.6 · high | Sonnet 5.6 · xhigh |
| **36b** | A3 phân công ô trống chọn là lưu · A7 Hoàn tác đổi lớp còn sau khi mở lại · B3 ô "Dời các lượt sau" | ngay | Opus 5.6 · medium | Sonnet 5.6 · high |
| **36c** | A6 Head gán TVV tại chỗ · B1, A5 bỏ chữ thừa · một việc nhỏ | khi PR #3515 và 35c vào main (chung `HoTroHocVienTab.tsx`, `yThuc/phoiHop.ts`) | Opus 5.6 · high | Sonnet 5.6 · xhigh |

Mỗi phần một nhánh `claude/dot-36<x>-…`, một check, một PR. 36a và 36c chạy cùng lúc được.

| Tệp | Ai được sửa |
|---|---|
| `server/src/worklist/mywork.ts`, `tests/tocDoDuong.ts`, `web/…/congViec/PanelViec.tsx`, `lamTaiCho.ts` | chỉ 36a |
| `server/src/yThuc/baoPhTvv.ts`, `phoiHop.ts`, `routes/index.ts`, `shared/domain/tongQuan.ts`, `web/…/congViec/DanhSachViec.tsx`, `HoTroHocVienTab.tsx`, `PanelBaoPh*.tsx` | chỉ 36c |
| `server/src/keHoach/keHoachTest.ts`, `server/src/loTrinh/buocTiep.ts`, mọi tệp phân công GV | chỉ 36b |
| `server/src/tests/run.ts`, `shared/i18n/en.ts` | cả ba, mỗi phần chỉ thêm dòng ở cuối; trùng thì giữ cả hai |
| `server/src/tests/tocDo.run.ts` (mã băm `/my-work` ở phép TD4-a) | 36a và 36c, chỉ khi phép đó đỏ. PR vào sau gộp main rồi chụp lại băm, ghi băm cũ và lý do như các dòng đang có |

## Đề bài sai hoặc thiếu so với mã

1. **"Nhập điểm Final chỉ có điểm tổng hợp báo lỗi": đã sửa ở Đợt 24d** (`attempts.ts:2622–2625`, phép GG-16). Bỏ khỏi đợt này.
2. **A2 "MT sau ngày thi báo Head": đã có từ 26/11** (việc `mt-thi:`). Chỉ còn thiếu nửa "thiếu MT".
3. **A7 gộp hai chỗ.** Hoàn tác mất khi mở lại chỉ đúng ở "Học tiếp có đổi lớp" (`server/src/loTrinh/buocTiep.ts`). `QuayLaiHoc.tsx` thì chưa từng có Hoàn tác cho lượt vào lớp khác ngay hôm nay: để riêng, xem PTA quyết 9.
4. **A1 thiếu một chỗ:** chốt cả lớp ở Cuối khoá mở lộ trình FT bằng câu ghi khác (`luatLoTrinh.ts:854–875`), cũng phải lấy số cũ.
5. **B3:** chỉ bỏ tích sẵn thì ô biến mất, vì danh sách MT sau hiện chỉ về khi đã tích. Phải sửa thêm máy chủ một chút (Việc 5).

## PTA quyết (chỗ luật chưa nói; PTA duyệt cả mười ý 25/12 23:55)

1. Lớp thường lên lớp thường: giữ số MT. FT về lớp thường: để trống như nay.
2. Việc "Xếp lịch MT" mới cho HV thiếu MT: không hạn, như việc đang có. Không nút Bỏ qua, không chuông, chưa giao được cho người khác. Hết khi đủ MT hoặc khi Head giảm Số lượng MT. PTA đếm trên bản chép 25/12: 0 trong hơn 600 lộ trình FT đang thiếu MT, nên lúc lên bản Head không bị dồn dòng.
3. HV thiếu từ hai MT trở lên: một việc, tên theo MT kế tiếp.
4. Phân công: chọn ở ô trống mà sai luật (vd GVCN chưa dạy môn nào) thì chưa lưu, câu lỗi ở ngay ô, giữ lựa chọn.
5. Dòng lớp đang đổi dở người khác (có nháp) thì ô trống chọn thêm đi cùng lượt Lưu đó, không lưu riêng.
6. Chỉ việc **báo PH** đổi sang "Gán TVV". Việc khác của TVV rơi về Head (Chốt ngày thi, Bước tiếp, Bổ sung hồ sơ) giữ như nay.
7. Head đã giao tay việc báo PH cho một người ở Phụ trách (kể cả chính mình) thì người đó báo PH bình thường.
8. Chi nhánh không có TVV nào: ô chọn trống, ghi câu sẵn có "Chưa có tài khoản Tư vấn viên…"; Head vẫn đổi người ở Phụ trách.
9. Hoàn tác đổi lớp giữ hạn 15 phút như nay. Quay lại học vào lớp khác: phần riêng, không ở đợt này.
10. B1 áp cho cả khối Vi phạm ở Hồ sơ HV, vì dùng chung một hàm.

## Để ý khi rà (người dùng dễ vấp)

- Lớp thường ghi 5 MT rồi lưu thông tin: không được mọc lượt MT nào (Việc 1).
- Head vừa xoá MT thừa của một HV: việc "Xếp lịch MT" không được hiện lại (Việc 2).
- Chọn hai GV liên tiếp ở hai ô trống cùng lớp, lần hai khi lần một chưa lưu xong: không báo "người khác vừa đổi" (Việc 3).
- Dời MT2 vào đúng tuần của MT3 mà chưa tích: bị chặn vì trùng tuần, nhưng ô "Dời các lượt sau" vẫn phải hiện để tích là hết chặn (Việc 5).
- Gán TVV xong bấm Hoàn tác: việc về lại Head, chữ đang gõ ở khối khác còn nguyên (Việc 6).

---

# 36a · Số lượng MT và HV thiếu MT

### Việc 1: Lớp thường ghi Số lượng MT, lên FT lấy số đó

**Tệp:** `shared/domain/nhapHocVien.ts` (`cotLuoiNhap`, `COT_SO_MT`) · `server/src/classes/intake.ts:406, 736` · `server/src/classes/luatLoTrinh.ts:335–337, 802–806, 854–875` · `web/src/modules/students/IntakePanel.tsx:45, 59, 71, 426` · `StudentManagePanel.tsx:195` và các chỗ dùng `coSoMt` · tạo `server/src/tests/prDot36a.tests.ts`

**Trả:** `learning_cycles.so_mt` có giá trị ở lộ trình lớp thường (1–20, trống = NULL). Cột đã có, không migrate.

- [ ] **Bước 1:** phép kiểm đỏ, mẫu ở `prN239.tests.ts`:

```ts
// Thêm HV lớp thường, số MT 5 (gõ và dán Excel) → so_mt = 5, 0 lượt MT, không lưu ý "thiếu"
// Để trống → NULL, không 0, không vào danh sách thiếu thông tin. Gõ 0, 21, "abc" → lỗi như lớp FT
// Sửa thông tin HV lớp thường: 5 → 4 → lưu được, vẫn 0 lượt MT, bài Progress / Final không đổi
// Chuyển một HV thường (5) → FT: lộ trình mới so_mt = 5, có đủ 5 MT mặc định (hoặc tới hết tuần trước ngày thi)
// Chốt cả lớp ở Cuối khoá, 3 HV số 5 / trống / 2 → FT: 5 / NULL / 2, số MT mọc đúng từng HV
// Thường → thường giữ 5. FT → thường: NULL. FT → FT giữ số như nay. Hoàn tác chốt: về đúng số cũ
```

- [ ] **Bước 2:** lưới Thêm HV và dán Excel của lớp thường có cột Số lượng MT (cùng ô, cùng kiểm 1–20 của FT). Sửa thông tin hiện ô cho lộ trình thường; câu "Trống = mặc định…" chỉ hiện ở FT.
- [ ] **Bước 3:** từng HV: `đến FT → st ? st.soMt : cu?.so_mt`, `đến lớp thường → từ FT ? null : cu?.so_mt`. Chốt cả lớp: `khoaCu` đọc thêm `so_mt`, câu ghi thêm cột `so_mt`; ghi xong mới gọi `taoMtMacDinhLo` như nay. Lộ trình mới sau thi (`st`) giữ ô của panel.
- [ ] **Bước 4:** chạy, đạt; chạy lại `prN239.tests.ts`. Chụp lưới Thêm HV lớp thường và Sửa thông tin, 1440 và 1280. Commit.

### Việc 2: HV thiếu MT thì Head có việc "Xếp lịch MT"

**Tệp:** tạo `server/src/worklist/thieuMt.ts` · `server/src/worklist/mywork.ts` (đọc trước cạnh `docMoc`, dựng dòng sau khối `mt-thi:`, câu gợi ý ở `:381`) · `server/src/ops/dongChiNhanh.ts:79` · `web/src/modules/congViec/PanelViec.tsx:355, 361` · `lamTaiCho.ts:58` · `server/src/tests/tocDoDuong.ts` · `prDot36a.tests.ts`

**Nhận:** `thieuMt`, `soMtCan`, `LUOT_MT_DA_CO_SQL` (`shared/domain/lichMt.ts`) · `lichMtCua` · `HV_DANG_HOC_SQL` · `DA_THI_THAT_SQL`. Mẫu câu đọc: `keHoach/keHoachTest.ts:138–155`.
**Trả:** `docThieuMt(): DongThieuMt[]` (một câu, cả phạm vi) và `viecThieuMt(r): { tieuDe, phu, reason, mtKe }`. Khoá việc `thieu-mt:{id lộ trình}`, nhóm `missing_data`.

- [ ] **Bước 1:** phép kiểm đỏ, mẫu `prMtQuaThi`, `prXepMtNhac`, `prBoQuaMoc`:

```ts
// HV FT cần 3, có 2 MT, không PA → Head có đúng một việc "Xếp lịch MT3 cho …", không hạn; GV, TVV không thấy
// Cùng HV đang có PA đến MT kế (việc moc:) → vẫn đúng một việc. Head đã Bỏ qua việc moc: → không hiện lại dưới khoá mới
// HV đang có việc mt-thi: → chỉ việc đó
// Head xoá MT3, hoặc MT3 vắng / huỷ hết → không việc. Head giảm Số lượng MT còn 2 → hết việc
// Tạm dừng, Lưu trữ, đã có KQ thi thật, ngày thi đã qua, lớp thường (kể cả có ghi số) → không việc
// Không cam kết điểm (KCK): như HV khác, đúng cách con số "Chưa đủ MT" ở Kế hoạch Test đang đếm; hai nơi cùng ra một HV thì cùng thiếu
// Không còn tuần trống trước ngày thi → vẫn có việc, lý do như moc: "MT3 không còn tuần trước ngày thi …"
// 4 HV cùng lớp cùng MT kế → một dòng "4 HV"; hai chi nhánh → Head nào thấy HV chi nhánh đó
```

- [ ] **Bước 2:** viết `thieuMt.ts`. Lọc trong câu: lộ trình FT đang chạy, HV đang học, chưa thi thật. Lọc "còn thiếu" bằng `thieuMt` ở JS, không chép công thức vào SQL. Số MT đã có đếm cả lượt đã xoá, đã huỷ (`LUOT_MT_DA_CO_SQL`).
- [ ] **Bước 3:** dựng dòng ở `mywork.ts`: bỏ lộ trình đã có dòng `SQL_MOC` loại "đến MT kế" (kể cả đã Bỏ qua) hoặc `mt-thi:`. Người giữ, quyền, lọc chi nhánh chép đúng khối `mt-thi:` (`CASE_APPROVE`, `giuQl`, `headCua`). `actionLabel` "Xếp lịch", `boQuaDuoc: false`. Lý do dùng chung phần `hetTuan` của `viecMoc`: tách ra hàm nhỏ trong `mocQuyChe.ts`, không chép chữ.
- [ ] **Bước 4:** web: khoá `thieu-mt:` mở Lịch MT tại chỗ như `mt-thi:`. `dongChiNhanh.ts` khai khoá `'thieu-mt': 'learning_cycles'` trong bảng `KHOA`. Câu gợi ý `:381` "(không có thì Head)" thành "HV chưa có TVV thì Lead TVV chi nhánh báo; không có Lead TVV thì Head gán TVV."
- [ ] **Bước 5:** số đếm ở Nhắc việc, badge, Tổng quan cùng ra một số với danh sách. Chạy, đạt. Chụp Công việc vai Head, dòng một HV và dòng nhiều HV đã mở. Commit.

**Tốc độ + compute 36a:** `/my-work` của Head thêm đúng 1 câu, vai khác 0 câu. Đo `/my-work`, `/tong-quan/v5` trước và sau bằng `tocDoDuong.ts`, dán vào mô tả PR; trần chỉ nới 1 câu ở đường của Head. Câu mới phải đi chỉ mục (dán `EXPLAIN QUERY PLAN`), không quét `assessment_attempts`. Chốt cả lớp: 0 câu thêm.

---

# 36b · Chọn là lưu, Hoàn tác, dời MT

### Việc 3: Phân công GV ở ô trống, chọn là lưu

**Tệp:** `web/src/modules/students/GocPhanCongGv.tsx`, `students/phanCongGv/OGv.tsx` · `web/src/modules/classes/TeacherAssignPanel.tsx`, `HopLuuPhanCong.tsx` (`luuThang`), `ClassCreatePanel.tsx:307–341` (`LuoiPhanCong`, chỉ thêm thuộc tính không bắt buộc) · tạo `shared/domain/phanCongNgay.ts` · tạo `server/src/tests/prDot36b.tests.ts`. Máy chủ không sửa.

**Trả:** `luuNgayDuoc(x: { oTrong: boolean; coLichCho: boolean; nhieuNguoi: boolean; chon: number | null; loi: string | null; dongCoNhap: boolean }): boolean`

- [ ] **Bước 1:** phép kiểm đỏ:

```ts
// ô trống, chọn một người, không gì khác → true
// ô đang có người · ô có người chờ thay từ tuần sau · ô nhiều người · bỏ chọn · có câu lỗi luật · dòng đang có nháp → false
// ô gộp FOU: oTrong chỉ đúng khi mọi môn trong ô đều trống
// Máy chủ (đường sẵn có): phân công ô trống → Hoàn tác bằng {lo} → ô trống lại, việc sinh kèm cũng hết
```

- [ ] **Bước 2:** ở hai nơi phân công, `luuNgayDuoc` đúng thì gọi `luuThang` ngay, không qua Nháp, không hiện nút Lưu, không hộp hỏi ngày. Ngoài ra đi đúng đường cũ: đổi người đang dạy vẫn hỏi ngày và ô tích bàn giao. Tạo lớp giữ như nay (lớp chưa có thì chưa lưu được).
- [ ] **Bước 3:** đang lưu thì khoá các ô của dòng đó; lưu xong lấy `phienBan` mới rồi mới mở. "✓ Đã lưu · Hoàn tác" tại ô (`ChuLuu`, `NutHoanTac`), không thêm thông báo góc màn. Lưu hỏng: giữ người vừa chọn, câu lỗi và "Thử lại" tại ô. Panel Phân công lưu xong vẫn mở. Lớp đã kết thúc vẫn hỏi "Mở lại lớp" như nay.
- [ ] **Bước 4:** mở hai màn, thử: chọn ô trống, Hoàn tác, chọn liền hai ô, chọn sai luật, đổi người đang dạy. Chụp mỗi màn một cặp trước / sau 1440. Commit.

### Việc 4: Hoàn tác "Học tiếp có đổi lớp" còn sau khi mở lại

**Tệp:** `server/src/loTrinh/buocTiep.ts` (`trangThaiBuocTiep`, khoảng 203–235) · `web/src/modules/students/PanelBuocTiep.tsx:322–325` · `prDot36b.tests.ts`

**Nhận:** `timGhiDao`, `daoDuoc`, `HOAN_TAC_PHUT` (`platform/ghiDao.ts`), đường `POST /cycles/:id/buoc-tiep/hoan-tac-doi-lop { dao }` có sẵn.
**Trả:** `trangThaiBuocTiep(…)` thêm `daoDoiLop: string | null`, là mã đảo còn dùng được.

- [ ] **Bước 1:** phép kiểm đỏ, mẫu `prOv13m.tests.ts:220`, `prDot28a.tests.ts:212`:

```ts
// Học tiếp + đổi lớp → đọc lại trạng thái (như mở lại trang) → daoDoiLop có mã; gọi đường Hoàn tác bằng mã đó → HV về lớp cũ, bước tiếp mở lại
// Quá 15 phút, đã Hoàn tác rồi, hoặc HV đã đổi lớp tiếp → null. Người không có quyền sửa bước tiếp → null
// Học tiếp không đổi lớp → như nay (hoanTacDuoc)
```

- [ ] **Bước 2:** chỉ đọc bản ghi đảo khi bước tiếp đã đổi lớp (các trường hợp khác 0 câu thêm). Web: có `daoDoiLop` thì hiện nút Hoàn tác cùng chỗ, cùng chữ với lúc vừa lưu. Hết hạn giữa chừng: báo lý do máy chủ trả, tải lại.
- [ ] **Bước 3:** chạy, đạt. Commit.

### Việc 5: Dời riêng một MT, ô "Dời các lượt sau" để trống sẵn

**Tệp:** `server/src/keHoach/keHoachTest.ts` (`kiemDot`, `chuanBiKeo`, `luotSau`) · `web/src/modules/test/keHoach/HopKyNang.tsx:123` và chỗ vẽ ô (`:435–438`) · `server/src/tests/prDoiLuotSau.tests.ts`

**Trả:** kết quả xem trước (`kiemDot`) của Mock Test luôn có `luotSau: { no: number; tu: string[] }[]`, là các lượt sẽ dời nếu tích, `tu` là thứ Hai của từng tuần đang xếp. `sau` giữ nguyên, chỉ có khi tích.

- [ ] **Bước 1:** phép kiểm đỏ:

```ts
// MT2 dời +1 tuần, KHÔNG gửi doiSau: luotSau = MT3, MT4 với tuần hiện tại; không có `sau`; lưu xong MT3, MT4 đứng yên
// MT3 đã có điểm → luotSau rỗng. Progress / Final → không có luotSau, 0 câu thêm
// Dời MT2 vào đúng tuần MT3, không tích → có câu chặn VÀ luotSau vẫn có MT3; gửi doiSau: 1 → hết chặn
```

- [ ] **Bước 2:** `useState(false)` cho ô. Ô hiện khi có đổi tuần và `luotSau` không rỗng, kể cả khi đang bị chặn. Không tích: chỉ nhãn ô. Tích: ghi từng MT "MT3 W2 NOV → W3 NOV, MT4 …", tính từ `luotSau` và số tuần dời, không gọi thêm máy chủ để có chữ này.
- [ ] **Bước 3:** hộp mở lại lần sau: ô lại trống. Chạy `prDoiLuotSau.tests.ts`, đạt. Chụp hộp khi chưa tích, đã tích, bị chặn. Commit.

**Tốc độ + compute 36b:** Việc 3: mỗi ô trống một lần ghi thay cho một lần ghi cả dòng, tải lại chỉ dòng lớp vừa đổi. Việc 4: thêm 1 câu chỉ khi đã đổi lớp. Việc 5: xem trước thêm 1 câu khi không tích, trần `kiemThem: 1` đang có không nới.

---

# 36c · Head gán TVV, bỏ chữ thừa

### Việc 6: Việc báo PH của HV chưa có TVV, Head chỉ gán TVV

Máy chủ đã làm sẵn phần chuyển việc: người giữ tính lúc đọc, nên `PATCH /students/:id { consultantUserId }` xong thì **mọi** việc báo PH của HV sang TVV đó, hạn giữ nguyên, TVV nhận một tin. Không viết đường gán mới.

**Tệp:** `server/src/yThuc/baoPhTvv.ts` · `server/src/yThuc/phoiHop.ts` (`tvvCuaHanhDong`, chú thích `:478`) · `server/src/routes/index.ts` (`/y-thuc/bao-ph-lo`) · `shared/domain/tongQuan.ts` (`tenNganViec`) · `web/src/modules/congViec/PanelBaoPhTvv.tsx`, `PanelBaoPhNhieu.tsx`, `KhoiEmBaoPh.tsx` (kiểu `EmLo`), `DanhSachViec.tsx:671` · `web/src/modules/yThuc/BangPhoiHop.tsx:295–299, ~600` · `shared/i18n/en/phoiHopV2.ts:17` · tạo `web/src/modules/congViec/OGanTvv.tsx`, `server/src/tests/prDot36c.tests.ts`

**Trả:**
- `headGanTvv(r: { khong_tvv: number; phu_trach_id: number | null; nguoi_luat: number | null; em_branch: number | null; trang_thai: string }): boolean` ở `baoPhTvv.ts`: việc còn mở, chưa giao tay, HV không có TVV còn vai (`KHONG_TVV_SQL`), không có Lead TVV giữ (`conVaiO`). Ba nơi dưới dùng chung hàm này.
- `ViecBaoPhView.ganTvv: { ds: { id: number; ten: string; phu: string }[]; lyDo: 'chua_co' | 'da_nghi'; headGiu: boolean } | null`: chỉ có khi HV không có TVV còn vai, việc mở, chưa giao tay, và người xem sửa được thông tin HV (`STUDENT_EDIT` / `STUDENT_EDIT_INFO`). `ds` = `dsTvv(studentId)`.
- `TvvMeeting.ganTvv: boolean` và `EmLo.ganTvv?: true` = `headGanTvv`.
- `<OGanTvv studentId ds lyDo onDoi />`: ô chọn, tự lưu, tự Hoàn tác.

- [ ] **Bước 1:** phép kiểm đỏ, mẫu `prVaiMoi.tests.ts:208`, `prLpb1.tests.ts:437`, `prOv2b.tests.ts:99`:

```ts
// HV không TVV, 3 việc báo PH (vi phạm, Kết quả MT, chuyển lớp), chi nhánh không Lead TVV → Head có dòng tên "Gán TVV"; gán một lần → cả 3 sang TVV, Head hết dòng, hạn từng việc y nguyên
// Hoàn tác (gán về trống) → 3 việc về Head, hạn y nguyên
// Chi nhánh có Lead TVV đang giữ → dòng của Lead TVV vẫn tên cũ, coThe = true, ganTvv có ds, headGiu = false
// TVV đã nghỉ → lyDo 'da_nghi', headGiu = true
// Việc đã giao tay cho A → ganTvv null, A báo PH bình thường
// GVCN chỉ xem, HV có TVV, việc đã xong → ganTvv null
// Lô Chuyển lớp 3 HV, 1 HV không TVV → HV đó coThe = false, ganTvv = true; hai HV kia như cũ
// Quyền không đổi: Head gọi thẳng đường ghi kết quả vẫn được; gán TVV khác chi nhánh vẫn bị chặn 400
```

- [ ] **Bước 2 (máy chủ):** tên dòng: trong `viecBaoPhCuaToi`, thêm `actionLabel: 'Gán TVV'` vào `kt` khi Head giữ (mọi dòng rải `...kt` sau `actionLabel` nên không sửa từng dòng). `tenNganViec` trả "Gán TVV" khi nhóm `bao_ph_yt` hoặc `phoi_hop_tvv` có dấu đó, cùng cách với "Ghi nhận / Xử lý". Không sửa `mywork.ts`. Bảng Phối hợp và lô: thêm `KHONG_TVV_SQL`, `nguoi_luat` vào câu đang có, 0 câu thêm.
- [ ] **Bước 3 (panel lẻ):** `OGanTvv` thay `KhoiKhongTvv`, cùng chỗ. Ô = `ChonNguoi nhom="nhan_vien" choToi={false} choNgoai={false} anh ds={…}` (mẫu `StudentManagePanel.tsx:498–503`), tiêu đề giữ "HV chưa có TVV" / "TVV của HV đã nghỉ". Chọn là lưu, "✓ Đã lưu · Hoàn tác" tại ô; Hoàn tác đưa về trống. `headGiu` thì khối nhận `hoanThanh: null` để không vẽ Kết quả và nút Hoàn thành, chân panel không mời báo PH. Dữ liệu đọc từ `v.ganTvv`, không từ `it.khongTvv` (mở từ hồ sơ HV không có).
- [ ] **Bước 4:** gán xong làm mới `/students`, `/giao-viec`, `/my-work`, `/y-thuc`, `/tuyen`, `/phoi-hop-sos`, `/classes`. Panel không tự đóng, dòng ở danh sách đứng lại như việc vừa xong. Đang gõ dở ở Mô tả hay Bình luận thì chữ còn nguyên.
- [ ] **Bước 5 (lô Chuyển lớp):** `/y-thuc/bao-ph-lo` trả `coThe: ghi(r) && !ganTvv`, nên HV đó không vào Kết quả chung và không có Hoàn thành. Dòng HV ghi "Chưa có TVV", bấm dòng mở panel lẻ của HV bằng `setLe` sẵn có (có "Về nhóm").
- [ ] **Bước 6 (bảng Phối hợp):** nhãn "Chưa có TVV — GVCN báo" thành "Chưa có TVV". `ganTvv` thì hai chỗ "Ghi kết quả" (khung bảng và `DongViecHoSo`) thành "Gán TVV", mở `OGanTvv` ngay dưới dòng, đúng chỗ `FormTvv`; danh sách TVV lấy từ `GET /y-thuc/bao-ph/:id` lúc mở.
- [ ] **Bước 7:** dòng đã tên "Gán TVV" thì bỏ chữ mờ "chưa có TVV" (lặp), giữ "TVV đã nghỉ". Chạy, đạt. Chụp 1440 và 1280: danh sách và panel vai Head, panel vai Lead TVV, lô Chuyển lớp, bảng Phối hợp ở Hồ sơ HV và Hồ sơ Lớp. Commit.

### Việc 7: Bỏ chữ thừa

**Tệp:** `web/src/modules/yThuc/DongTuyenHs.tsx:14` (`chuTomTuyen`), `BangPhoiHop.tsx:548` · `web/src/modules/congViec/HoTroHocVienTab.tsx:166, 819, 1032, 1258` · `DanhSachViec.tsx:330` · `shared/i18n/en/congViecMoi.ts:9` · `prDot36c.tests.ts`

- [ ] **Bước 1:** phép kiểm đỏ, đọc nguồn tệp web như `prUiCongViec.tests.ts:99`: `chuTomTuyen` không còn "Đang ở", tuyến xong vẫn ra "Xong {ngày}"; `HoTroHocVienTab.tsx` không còn "Khớp:". Các phép ở `prTuyen0.tests.ts`, `prN279.tests.ts` có chữ "Đang ở" là dữ liệu máy chủ của tab Đang theo dõi: không sửa, phải vẫn xanh.
- [ ] **Bước 2 (B1):** bỏ "Đang ở … · tên người"; giữ "Xong ngày", chuỗi chấm, hạn. Ở `DongTuyenHs` giữ thẻ trống để cột không lệch.
- [ ] **Bước 3 (A5):** bỏ chữ "Khớp:", các số và nút phía sau giữ nguyên. Gỡ khoá dịch nếu không còn ai dùng.
- [ ] **Bước 4 (nhỏ):** đang lọc (không phải gõ tìm) mà vừa xong hết việc trong phiên thì hiện câu sẵn có "Không còn việc đang mở", giữ nút Xoá lọc. Lọc mà vốn không có việc nào: vẫn "Không có việc nào khớp bộ lọc".
- [ ] **Bước 5:** chạy, đạt. Chụp bảng Phối hợp, khối Vi phạm hồ sơ HV, đầu trang Công việc lúc đang tìm. Commit.

**Tốc độ + compute 36c:** `/my-work`, `/y-thuc/bao-ph-lo`, bảng Phối hợp: 0 câu thêm. `GET /y-thuc/bao-ph/:id`: thêm 1 câu (danh sách TVV) chỉ khi HV không có TVV. Dán số đo trước và sau.

---

## Câu K19 mỗi PR phải trả lời (`docs/pta/cau-hoi-logic.md`)

| Phần | Câu | Phép kiểm bắt buộc |
|---|---|---|
| 36a | A1–A5, C1–C3, F3, G1–G4, H1, H2 | Việc 1 bước 1; Việc 2 bước 1, 5 |
| 36b | E1, E5, F1, F2, G3, U21 | Việc 3 bước 1, 4; Việc 4 bước 1; Việc 5 bước 1 |
| 36c | A2, A3, C3–C5, D1, D3, E1, E5, F2–F4, H1, H3, U1, U5 | Việc 6 bước 1, 4 |

## PTA làm khi nhận PR

- 36a: trước khi gộp, chạy mã mới trên bản chép `mig.sqlite` (chép ra scratchpad): số việc mới phải là 0 như đã đếm 25/12; khác 0 thì xem tay từng HV rồi mới gộp. `/code-review high`.
- 36b: `/code-review high` cho Việc 3, 4 (ghi dữ liệu, Hoàn tác).
- 36c: đếm trên bản chép số việc báo PH Head đang giữ, sau PR mọi việc đó phải mang tên "Gán TVV". `/code-review high`.
- PR vào sau trong 36a và 36c: gộp main, chụp lại mã băm TD4-a.
- Sửa câu "?" sau khi #3515 và 35b vào main: "HV chưa có TVV: Head / GVCN báo" ở `shared/huongDan/tvv.ts`, `gv.ts`, `ql.ts` (tìm "chưa có TVV").
- Gắn "[N487 SỬA]" vào dòng N72 ⑤ ở `plan.md` 1.6, ghi số PR ở `viec-sot.md`.
