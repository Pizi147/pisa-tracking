# 42a · Case trong tuyến SOS, Đang theo dõi

> Phiên code: dùng `superpowers:subagent-driven-development` hoặc `superpowers:executing-plans`, làm từng việc, đánh dấu ô `- [ ]`. Đọc kèm: `ke-hoach.md` mục 3 và 42a · `41b-chon-buoc-sos.md` · `../2026-12-26-dot-51/ke-hoach.md` · `../2026-12-25-gop-y-buoi-hop/luat-moi.md` mục 10 · N331, N409, N434, N470, N479, N493 ở `plan.md` · `DESIGN.md` T1 đến T7.

## 1. Đích

- Mở tuyến SOS là thấy cả bước phối hợp lẫn Case từng kỹ năng, mỗi kỹ năng một dòng, bấm là mở Case. Không còn nút Hoàn thành: hết bước và hết Case thì tuyến tự đóng.
- Đang theo dõi chia theo mục, việc cần để mắt mở sẵn; tuyến chỉ còn Case nằm gập, không hạn, không đỏ.
- MT mới còn SOS mà PA quy chế cùng loại: GV chỉ bấm Xác nhận.

**Cách làm:** hai mốc của `luat-moi.md` mục 10 được tách như sau. "Phối hợp xong" là `viec_sos_cha.xong_luc` đang có (trigger tự khép khi hết bước), giữ nguyên. "Tuyến đóng" **tính khi đọc** = phối hợp xong và không còn Case mở của lượt. Không ghi gì thêm nên không migrate, Case mở lại thì tuyến tự mở theo, và tuyến cũ không bị đụng dữ liệu. Đã cân nhắc đổi trigger để đếm Case: phải migrate view và năm trigger, lại mở lại hàng loạt tuyến cũ, nên bỏ.

| | 42a-1 | 42a-2 |
|---|---|---|
| Nhánh | `claude/dot-42a-1-tuyen-case` | `claude/dot-42a-2-theo-doi`, cắt từ main sau 42a-1 |
| Việc | 1 đến 6: tuyến, nút Hoàn thành, Đổi bước, Case mở ra thấy tuyến, PA cùng loại | 7 đến 10: Đang theo dõi, A9, bản chép thật |
| Quyền | có (chặn đường Hoàn thành, Đổi bước) | có (thêm người thấy dòng vi phạm) |

- **Model:** Opus 5.6 · xhigh. **Phương án B:** Sonnet 5.6 · xhigh. **Migrate:** không. Cả hai PR chạy `/security-review` và `/code-review high`.
- **Phải vào main trước:** 39a-3 (tên việc ở Đang theo dõi, một dòng mỗi lần chuyển lớp), 39b (`tenKhac`, form PA), **51** (tên bước "với HV", "với PH"; `cx_meeting_family` coi như `cx_meeting_student`), **41b**.
- **Không chạy cùng lúc:** 39b, 39d, 40c, 41b, 42c, 42e, 43b (chung `cases.ts`, `tuyen.ts`, `giaoViec.ts`, `PanelViec.tsx`, `TabTheoDoi.tsx`).
- **Lấy từ 41b, không viết lại:** `chonKyNang.ts` (`moKyNang`, `kyNangCuaLuot`), `moLaiKyNang` (`chonBuocSos.ts`), `kyNang` ở `xemChon`, `Tuyen.kyNangBo`, hai nhóm ô tích của `KhoiChonBuoc`. **Lấy từ 51:** tên bước (`tenViec`).
- **Không làm ở đây:** khung các việc vừa sinh (42e), trang Duyệt (42c), mốc ở Hành trình (43a), tên việc (39a-3).
- **Khung:** màn 5, `thiet-ke/v75/y/a-4-sos.js` (`A.dsTuyen`, `sosTruoc`, `A.LAM.doiBuoc`, `A.dsTd`, `MUC_TD`, `theoLop`), `a-3-case.js` (`noiSos`).

**Số trên bản chép 25/12:** 180 tuyến SOS: 132 còn bước, **38 chỉ còn Case**, 10 hết cả hai. 78 tuyến từng được bấm Hoàn thành tay, 21 tự xong, 4 "Thay bởi MTn". 167 lượt cũ có Case đã đi tiếp sang MT sau. 5 PA quy chế đang chờ mà cùng loại PA đang chạy.

## 2. Bảng tệp

| Tệp | Làm gì |
|---|---|
| `server/src/yThuc/sosCha.ts` | Đếm Case mở, `SOS trước`, chặn Hoàn thành, thanh Phối hợp ở Case, chữ tin |
| `server/src/yThuc/tuyen.ts` | Ứng viên và trường mới của Đang theo dõi, A9 |
| `server/src/yThuc/chonBuocSos.ts`, `server/src/routes/index.ts` | `doiBuoc` và Hoàn tác |
| `server/src/cases/{sosAuto,chonPa}.ts` | `giu-pa-gv` nhận Nhận xét kỳ |
| **Thêm** `shared/domain/mucTheoDoi.ts` (xuất ở `index.ts`) | Dòng nào vào mục nào, gộp lớp |
| `web/src/modules/yThuc/{KhoiTuyen,KhoiViecChinh,KhoiChonBuoc,CaseSosControls,DongTuyenHs}.tsx`, `yThuc/kieu.ts` | Dòng Case trong tuyến, SOS trước, Đổi bước, khung SOS mới |
| `web/src/modules/congViec/{PanelViec,KhungViecChung,TabTheoDoi,HoTroHocVienTab}.tsx`, `students/NganCase.tsx`, `index.css` | Bỏ nút, mục theo dõi, số trên cột |
| **Thêm** `server/src/tests/{prDot42a1,prDot42a2}.tests.ts` (đăng ký cuối `run.ts`), `shared/i18n/en/dot42a.ts` | Phép kiểm, bản Anh |

## 3. Các việc

Lệnh chung, gọi là **KIỂM**: `npm run build:server && PISA_CHI_TEP=prDot42a1 node dist-server/server/src/tests/run.js` (42a-2: `prDot42a2`). Đỏ trước là thấy đúng tên phép trong "KHÔNG ĐẠT"; xanh là "0 KHÔNG ĐẠT", mã thoát 0. Đổi web thì thêm `npx tsc -p tsconfig.web.json --noEmit`.

**Bộ mẫu T1** (dựng như `prN91.tests.ts`, tuyến đã mở): MT2 SOS 2 có 3 bước, hai Case L và S cùng `attempt_id` = MT2, GVCN giữ L, GV khác giữ S.

### PR 42a-1

#### Việc 1 · Đếm Case của lượt, tuyến đóng khi hết cả hai
- [ ] **Hằng SQL** ở `sosCha.ts`: `CASE_MO(a: string): string` = số `sos_cases` có `attempt_id = {a}.id`, `tam = 0`, `status != 'done'`. **Không** đếm qua `case_signals`: Case đi tiếp sang MT sau vẫn còn tín hiệu ở lượt cũ, tuyến cũ sẽ treo mãi (167 lượt).
- [ ] `ChaSos` thêm `conCase: number` và `dong: boolean` (`trangThai !== 'mo' && conMo === 0 && conCase === 0`, hoặc `thay != null`), tính trong câu `dongChaCuaLuot`, 0 câu thêm. Người không xem được Case (cùng điều kiện `kemCase` ở `kemCha`): `conCase` không gửi ra API, `dong` tính theo bước.
- [ ] `CaseLuot` thêm `tiepMt: number | null`: số MT Case đang đứng khi nó khác lượt này (thêm một cột con trong `CASE_LUOT_JSON`).
- [ ] **`tomChaSosCuaHv`:** nay trả `null` khi hết bước nên thanh "Phối hợp" ở Case biến mất đúng lúc chỉ còn Case. Bỏ điều kiện `vc.xong_luc IS NULL`, lấy lượt mới nhất còn bước **hoặc** còn Case; hết bước thì `xong = tong`. Lượt "Thay bởi" không lấy.
- [ ] **Tin khi bước cuối xong** (`xetTuXongSos`): còn Case thì tiêu đề "Phối hợp xong · SOS · {HV}", không hiện hộp "Để mở" (tuyến chưa đóng). Hết cả Case thì như nay. Không thêm tin khi Case cuối đóng.
- [ ] **Không đổi:** trigger, view, `khepLuotCu`, "Để mở" và Hoàn tác của nó, Mở lại, việc con thêm vào tuyến đã xong (N284). `dongChaCongViec` đã lọc `xong_luc IS NULL`: chỉ còn Case thì việc chính không về Công việc.
- [ ] **Phép đỏ** `42a1-1a`: T1 xong 3 bước → `trangThai === 'tu_xong'`, `conCase === 2`, `dong === false`; đóng Case L → `1`, `false`; đóng nốt S → `0`, `true`; mở lại S → `dong === false`, bảng `viec_sos_cha` và `viec_giao_lan` không đổi dòng nào. `42a1-1b`: MT3 lại SOS, Case L sang MT3 → tuyến MT2 `conCase === 0`, `dong === true`, dòng L có `tiepMt === 3`; tuyến MT3 `conCase === 1`.
- [ ] `42a1-1c`: hết bước, còn Case → `tomChaSosCuaHv` trả `xong === tong === 3`, `/my-work` của GVCN không có `sos_cha:`; tin tới TVV có "Phối hợp xong", `ghiTuXong` không được gọi. `42a1-1d`: BPXL giữ Xếp lịch họp đọc tuyến → chuỗi JSON không có `conCase`, `cases`, tên kỹ năng.
- [ ] KIỂM xanh; `prN91`, `prN273e`, `prN283` sửa đúng phép đổi chữ tin. Commit `42a: tuyến SOS đóng khi hết bước và hết Case`.

#### Việc 2 · Bỏ nút Hoàn thành việc chính
- [ ] Hàm mới `bamTrangThaiCha(p: Principal, attemptId: number, body: { hoanTac?: unknown; nhanh?: unknown }): ChaSos` ở `sosCha.ts`; đường `POST …/viec-chinh/hoan-thanh` gọi hàm này. `hoanTac: true` (Mở lại) đi như cũ. Hoàn thành chỉ nhận khi là **Hoàn tác "Mở lại"**: `nhanh: true` và dòng `viec_giao_lan` đổi trạng thái cuối của lượt là `mo_lai` do chính người này; còn lại 409 "Tuyến tự đóng khi hết bước và hết Case."
- [ ] `hoanThanhCha` giữ nguyên thân: `ghiMoLaiBuoc`, Hoàn tác Mở lại và các tuyến cũ đã Hoàn thành tay vẫn cần.
- [ ] **Web:** `khoiCuaCha` (`PanelViec.tsx`): `hoanThanh` chỉ còn khi `c.trangThai !== 'mo'` (để Mở lại); `KhoiViecChinh` cũng vậy. Bỏ câu quy chế "Hoàn thành việc chính không đóng việc con." Chữ trạng thái: `dong` → như nay; phối hợp xong còn Case → "Chỉ còn Case", ô hạn không vẽ. Mở lại hiện khi `dong` hoặc đang chỉ còn Case.
- [ ] **Phép đỏ** `42a1-2`: GVCN, Head, QT gọi Hoàn thành (`{}` và `{ nhanh: true }`) khi tuyến đang mở → 409, không dòng nào đổi. Mở lại rồi `{ nhanh: true }` cùng người → về đúng hạn, đúng ngày xong cũ; người khác gọi → 409. Tuyến Hoàn thành tay từ trước vẫn Mở lại được.
- [ ] Phép cũ gọi thẳng `hoanThanhCha` để dựng dữ liệu thì giữ; phép kiểm **nút** ở web (`prUiCongViec` và chỗ nào đỏ) sửa theo luật mới, ghi từng phép trong mô tả PR.
- [ ] KIỂM xanh. Commit `42a: bỏ nút Hoàn thành việc chính SOS`.

#### Việc 3 · Case thành dòng trong tuyến
- [ ] `KhoiTuyen` vẽ theo khung: nhãn nhóm "Phối hợp" trước các bước, nhãn "Kỹ năng cần PA" trước các dòng Case dựng từ `tuyen.cha.cases` (máy chủ đã gửi kèm `viecTiep`, 0 câu thêm). Một dòng: dấu · tên kỹ năng · người giữ · trạng thái (`chuTtCase`) · hạn của `viecTiep`; xong thì ✓; `tiepMt` có giá trị thì dấu xong, chữ "Tiếp ở MT{n}". Kỹ năng đã bỏ (`kyNangBo` của 41b) đứng cùng nhóm.
- [ ] Bấm dòng mở Case tại chỗ qua `MoCaseTaiCho`; nơi không có ngữ cảnh này thì là chữ. Case đang mở là "Việc này" (prop `caseDang?: number`).
- [ ] Đầu khối ghi "Phối hợp **x/n**", hết bước thì "Phối hợp xong". `demBuoc`, `demBuocSos` không cộng Case, để số khớp dòng Công việc.
- [ ] Các bước đã xong vẫn gập khi tuyến dài (`GAP_KHI`), dòng Case không bao giờ vào phần gập.
- [ ] **`KhoiCasePa`:** panel việc chính và Hồ sơ HV thôi vẽ khối này (`ThanViec` khi `chaLoai === 'sos'`; `KhoiTuyen` bỏ biến `cases`). Việc con của TVV, họp **giữ** khối như khung `A.khoiPa`. Phần bung cũ (điểm, mô tả, PA, việc tiếp) đều có ngay trong Case mở ra.
- [ ] **SOS trước:** `ChaSos.truoc?: { attemptId: number; mt: number; sos: number | null; tuan: string | null }` = lượt Mock liền trước cùng lộ trình có tuyến (`LUOT_MOCK_TRUOC`, `LUOT_XEM_DUOC`), cột con trong câu việc chính, chỉ khi `kemCase`. Web: một dòng gập "SOS trước · MT1", bấm mới vẽ `TuyenTaiHs` của lượt đó ngay dưới; trong khối này không vẽ tiếp "SOS trước". Không có lượt trước thì không có dòng.
- [ ] **Phép đỏ** `42a1-3a`: T1 → `kemCha` trả hai Case kèm `viecTiep`, `xong/tong` là số bước (`0/3`), không đổi khi thêm Case. `42a1-3b`: HV có MT1 SOS 1 và MT2 → `truoc.mt === 1`; HV lần đầu SOS → không có `truoc`; BPXL không có. `42a1-3c` (đọc mã): `PanelViec` việc chính không còn `KhoiCasePa`, panel việc con còn. Số câu `GET /tuyen/phoi_hop` không tăng.
- [ ] KIỂM xanh, tsc sạch. Commit `42a: mỗi Case một dòng trong tuyến`.

#### Việc 4 · Mở Case ở đâu cũng thấy tuyến
- [ ] `NganCase`: `luotTuyen` bỏ hai điều kiện `!trongCot`, `!tuSos`; giữ `data.coTuyenPhoiHop && data.attemptId`. Mở từ việc chính thì cùng địa chỉ đã nạp, không thêm request. Trong cột Hồ sơ HV chỉ Case đang mở mới gọi.
- [ ] Thanh "Phối hợp" đầu Case (`sos-dong`): trái là chip SOS, "MT2 · W2 OCT"; phải "Phối hợp x/n ›" hoặc "Phối hợp xong ›". Cả hai bên luôn có chữ.
- [ ] **Phép đỏ** `42a1-4`: Case của T1 → `caseDetail().sosCha` khác `null` cả khi 3 bước đã xong; Case lượt không có Phối hợp → web không GET tuyến (giữ phép `prRa49` ③, sửa mẫu tìm chữ nếu đổi dòng).
- [ ] KIỂM xanh. Commit `42a: Case luôn kèm tuyến SOS`.

#### Việc 5 · Đổi bước sau khi mở tuyến
- [ ] **Hàm** ở `chonBuocSos.ts`: `doiBuoc(p: Principal, attemptId: number, body: { thay?: unknown; bo?: unknown; lai?: unknown }): { attemptId: number; choDuyet: boolean; hoanTacGiay: number }`. `bo` = `[{ id, lyDo }]` bước đang mở; `lai` = `[{ id }]` hoặc `[{ caseId }]` phần đã bỏ hoặc đang chờ Head; `thay` = `[{ id, trangThai }]` các bước web đang thấy. Đường `POST /phoi-hop-sos/luot/:id/doi-buoc` và `…/doi-buoc/hoan-tac`.
  - Chỉ gọi hàm sẵn có, trong **một** `tx`: `lai` → `ghiMoLaiBuoc`, `moLaiKyNang`; `bo` → `deNghiBo` (GVCN, Head duyệt) hoặc `removeCoordination` (Head, QT bỏ thẳng). Quyền, lý do tối thiểu, HV Tạm dừng: theo các hàm đó.
  - `id` lạ, trùng, hoặc bước đã xong → 400, không ghi gì. `thay` khác trạng thái thật (đọc lại trong `tx`) → 409 "Tuyến vừa đổi. Xem lại rồi lưu."
  - **Không nới quyền:** "Trao đổi với PH" đang mở nay chỉ người giữ việc đó (`kiemDeNghi`), Head, QT đề nghị bỏ được. Bước người xem không bỏ được thì không có ô tích, API trả 403.
  - Hoàn tác 60 giây: bọc bằng `chayCoChup`, cùng các bảng của `hoanTacMoTuyen`; đã có người làm (`coNguoiLam`, `caseCoNguoiLam` của 41b) → 409.
- [ ] **Web:** ⋯ của panel việc chính có "Đổi bước", dòng "Chờ Head duyệt bỏ · …" có "Sửa"; cả hai mở `KhoiChonBuoc` ở chế độ đổi, trên bản nháp; dữ liệu lấy từ tuyến và `kyNangBo` đã nạp, không gọi thêm (`xemChon` trả rỗng khi tuyến đã mở). Tuyến cũ không có dòng chọn vẫn đổi được bước. Bước đã xong và Case đang mở không có ô tích (cùng luật 41b ②). Chân: "Không đổi" · "Lưu", có phần bỏ mới của GVCN thì "Gửi Head duyệt". Rút thẻ, Khôi phục, Đề nghị bỏ từng dòng vẫn còn.
- [ ] **Phép đỏ** `42a1-5a`: T1, GVCN bỏ một bước (lý do "PH đã gặp hôm qua") và lấy lại một bước đã bỏ → một thẻ `bo_phoi_hop`, bước lấy lại `pending`, hạn từ hôm nay; Hoàn tác → các bảng về đúng từng cột (trừ `updated_at`). `42a1-5b`: hai mục, mục sau lỗi (lý do "ab") → 400 và mục trước cũng không đổi. `42a1-5c`: GV bộ môn, TVV, BPXL, GVCN lớp khác → 403; Head bỏ → không thẻ.
- [ ] KIỂM xanh. Commit `42a: Đổi bước SOS trong một khung`.

#### Việc 6 · SOS mới, PA cùng loại chỉ xác nhận
- [ ] **Máy chủ đã có đường này:** `giuPaGvGoc` khi `canHeadDuyetGiu` là `false` kéo PA đang chạy tới mốc mới, khép PA chờ, Hoàn tác bằng `hoan-tac-xac-nhan`. Chỉ thêm `nhanXet?: unknown` (chữ, `TRAN_CHU_DAI`, trống được) ở nhánh này, ghi vào dòng lịch sử Case qua tham số `duoi` của `ghiLichSuChon` ("Giữ Tutor · MT3 SOS 2 · {nhận xét}"); Hoàn tác gỡ cùng dòng (`traChonPa` đã đảo `lichSu`).
- [ ] **Web** (`XacNhanPaPanel`): `cp && !cp.canHead` và chưa bấm "Đổi phương án" → khung "SOS mới · MT3 · tuần": điểm và kỳ vọng (`dongSosMoi`), PA đang chạy, nội dung PA, "Quy chế SOS 2: {loại}", ô "Nhận xét kỳ này" không bắt buộc. Nút chính "Xác nhận, chạy tiếp tới MT{k}" gọi `giu()`; cạnh khung có "Đổi phương án" mở `KhoiChonPa` ba ô, "Không đổi nữa" quay lại, chữ đã gõ còn.
- [ ] Không dùng ô chọn sẵn của `chonSanPa` ở ca này (nó đang chọn "Thay"). `cp.canHead` (khác loại): ba ô như nay. Giữ "Không cần theo dõi…", "Đề xuất PA khác…", "Ghi kết quả…" ở ⋯. Panel nhiều HV mở cùng `CasePanel` nên tự có khung này.
- [ ] **Phép đỏ** `42a1-6a`: Case chạy Tutor, MT3 quy chế Tutor → `giu-pa-gv` với nhận xét: 0 thẻ duyệt, PA cũ `started` có mốc của lượt mới, PA chờ khép, lịch sử có nhận xét; Hoàn tác → về đúng trước khi bấm. `42a1-6b`: quy chế khác loại → vẫn một thẻ Head, `nhanXet` không làm mất lý do. `42a1-6c` (đọc mã): khung xác nhận chỉ hiện khi `!cp.canHead`.
- [ ] KIỂM xanh; `prDot11Case`, `prDot8` xanh. Gộp main, `npm run check` một lượt, `khop-khac.md`, `ban-giao-42a-1.md`. Commit `42a: PA cùng loại chỉ bấm Xác nhận`. Mở PR nháp.

### PR 42a-2

#### Việc 7 · Máy chủ: tuyến chỉ còn Case ở lại Đang theo dõi
- [ ] `sosMacDinh`: ứng viên thêm "lượt còn Case mở" và "Case cuối đóng trong 7 ngày" (hai `EXISTS` theo `idx_case_attempt`). Giữ `chaCuaLuot` lọc đúng người. Người phụ trách việc chính (GVCN) cũng có dòng khi tuyến chỉ còn Case, vì lúc đó Công việc của họ không còn dòng nào về tuyến này.
- [ ] `theoDoiTuyen`: một câu cho cả lô `caseMoLo(ids: readonly number[]): Map<number, { kns: string[]; nguoi: string[]; dongLuc: string | null }>`, chỉ hỏi cho tuyến `phoi_hop` đã hết bước. Còn Case → không ẩn theo mốc 7 ngày, `ketThuc: false`, `chiConCase: true`, `han: null`, `quaHan: false`. Hết Case → `ketThucLuc` = ngày muộn hơn giữa bước cuối và Case cuối đóng.
- [ ] `DongTheoDoiTuyen` thêm `chiConCase?: true`, `kns?: string[]`, `nguoiGiu?: string[]`, `sos?: number | null`, `mt?: number | null`, `tien?: { xong: number; tong: number }`. Người không xem được Case của HV: không ba trường đầu, tuyến hết bước coi là xong như nay.
- [ ] GV bộ môn, TVV đang giữ Case hoặc bước của tuyến vẫn không có dòng (N470, `GIU_BUOC_JSON`); đã bỏ theo dõi thì không tự hiện lại.
- [ ] `SQL_TUYEN_THEO_DOI` đã 19 / 20 vế `UNION`: **không** thêm vế.
- [ ] **Phép đỏ** `42a2-7a`: T1 xong bước 20 ngày trước, còn Case L, S → Head, GĐCN, TVV, GVCN mỗi người một dòng `chiConCase`, `han === null`, `quaHan === false`; GV giữ S không có dòng. Đóng cả hai hôm nay → dòng chuyển "Vừa xong"; 8 ngày sau mất. `42a2-7b`: BPXL từng xếp lịch họp → không dòng `chiConCase`, JSON không có `kns`. `42a2-7c`: bỏ theo dõi rồi Case đổi → vẫn không hiện.
- [ ] KIỂM xanh; `prDot33c` xanh. Commit `42a: tuyến chỉ còn Case ở lại Đang theo dõi`.

#### Việc 8 · A9: người theo dõi Xử lý vi phạm có dòng
- [ ] `viPhamMacDinh` nay thoát sớm nếu không phải TVV, nên GV bộ môn, Head, GĐCN có tên ở ô Theo dõi của panel mà danh sách không có dòng. Mở ứng viên theo đúng ba nhánh của `sosMacDinh` (chi nhánh giữ Head / GĐCN, lớp đang dạy, HV tôi là TVV), rồi lọc bằng **cùng** `theoDoiMacDinh({ nhom: 'vi_pham', … })` của panel (`macDinhCua` ở `giaoViec.ts`): trừ người phụ trách, người đang giữ bước, người đã bỏ. Số câu cố định, không gọi `macDinhCua` theo từng dòng.
- [ ] BPXL không thêm dòng, không thấy bậc (N218).
- [ ] **Phép đỏ** `42a2-8a`: HV có vi phạm chờ xử lý → GV bộ môn lớp đang học, TVV, Head, GĐCN mỗi người đúng một dòng `vi_pham`; GVCN (phụ trách) không; Head chi nhánh khác, BPXL, Admin không. `42a2-8b`: quét mọi vi phạm còn mở × mọi người: có tên ở ô Theo dõi của panel **khi và chỉ khi** có một dòng ở danh sách (mẫu `33c-1`). `42a2-8c`: 1 và 20 HV vi phạm: cùng số câu.
- [ ] KIỂM xanh. Commit `42a: người theo dõi vi phạm có dòng`.

#### Việc 9 · Web: năm mục
- [ ] **`mucTheoDoi.ts`:** `type MucTd = 'giao' | 'ph' | 'vh' | 'case' | 'da'` · `mucTheoDoi(d: { trangThai: 'mo' | 'xong' | 'bo'; toiGiao: boolean; loai: string; tuyenLoai: string | null; chiConCase: boolean }): MucTd`. Thứ tự xét: không còn mở → `da`; tôi giao → `giao`; `chiConCase` → `case`; Chuyển lớp, Đổi GV, việc khung vận hành → `vh`; còn lại → `ph`. Mỗi dòng đúng một mục. `gopLop<T extends { lop: string | null }>(ds: readonly T[]): { lop: string | null; ds: T[] }[]`. `soTheoDoi(ds: readonly MucTd[]): number` = không đếm `case`, `da`.
- [ ] **`DsTheoDoi`:** "Bạn giao · n", "Đang phối hợp · n", "Chuyển lớp · n" mở sẵn; "Chỉ còn Case · n", "Vừa xong 7 ngày · n" gập; mục rỗng không vẽ. Thay `chiaMucHan`. Trong mục: hạn gần trước, rồi SOS cao trước. Nhớ mở, gập như nay (`docGap`); đang tìm hoặc lọc lớp thì mở hết mục có dòng khớp.
- [ ] **Bỏ nút "Đã giao".** Link cũ `loc=da-giao` vẫn vào được: cuộn tới "Bạn giao" và mở mục đó, không lọc. `theo=`, `theo-doi=` từ chuông: mục và lớp chứa dòng đó tự mở.
- [ ] **Dòng:** SOS còn bước: "Phối hợp SOS" · MT · "x/n", chờ Head thì "Chờ Head duyệt". Chỉ còn Case: "Case" · MT · ô kỹ năng; một GV thì ghi tên, nhiều thì "n GV"; cột hạn trống, màu thường.
- [ ] **Head, GĐCN, Admin, QT:** "Đang phối hợp" và "Chỉ còn Case" gộp theo lớp: mã lớp · n HV · số HV mỗi mức SOS · "Vi phạm n" · "n người" · hạn sớm nhất. Lớp một dòng thì không gộp. Lớp đầu của "Đang phối hợp" mở sẵn. GV, TVV: danh sách phẳng, Trao đổi với PH cùng lớp cùng loại vẫn một dòng "n HV" (N409).
- [ ] **Số:** đầu trang và ô "Đang theo dõi" ở cột mục cùng `soTheoDoi`. Cột chỉ hiện số sau khi danh sách đã nạp (`demTheo`), không gọi thêm lúc mở trang.
- [ ] Giữ: ô tìm, Mọi lớp, chi nhánh, Bỏ theo dõi và Hoàn tác, panel mở từ dòng.
- [ ] **Phép đỏ** `42a2-9a`: tuyến SOS tôi giao còn bước → `giao`; tôi giao, chỉ còn Case → `giao`; tôi giao đã xong → `da`; không giao, chỉ còn Case → `case`; Đổi GV → `vh`; Báo cáo PH, chấm bài, vi phạm → `ph`. `soTheoDoi(['giao','ph','case','da']) === 2`. `42a2-9b`: 5 dòng của 3 lớp (3, 1, 1) → ba nhóm, thứ tự theo hạn sớm nhất. `42a2-9c` (đọc mã): không còn nút "Đã giao"; `loc=da-giao` còn được đọc.
- [ ] Sửa phép cũ về nút Đã giao và mục theo hạn: `prN287`, `prUiCongViec` và phép nào đỏ. KIỂM xanh, tsc sạch, `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa. Commit `42a: Đang theo dõi theo mục`.

#### Việc 10 · Bản chép thật, chốt phiếu
- [ ] **K22:** chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad (bản gốc chỉ đọc). ① Trước và sau khi mở app, đọc mọi tuyến bằng mọi vai, chạy hàm đêm: `viec_sos_cha`, `viec_giao_lan` 0 dòng đổi vì phiếu này. ② Mọi tuyến đang có `xong_luc`: không dòng nào về Công việc, không dòng nào có hạn hay màu đỏ. ③ Đếm mục "Chỉ còn Case" của từng Head, đối chiếu với câu SQL ở mục 1 (38 tuyến). ④ Lượt "Thay bởi MTn": không ở "Chỉ còn Case".
- [ ] Đo mục 6, bảng K19, `/security-review`, `/code-review high`, `/ponytail-review`; gộp main, `npm run check` một lượt (PTA xếp lượt); `khop-khac.md`; `ban-giao-42a-2.md` có "Để bấm thử cuối" (GVCN, GV bộ môn, TVV, Head, GĐCN, BPXL). `plan.md` 1.6: gắn "[N479 SỬA]" vào N91, N331 (ca cùng loại), N87. Commit `42a: chốt phiếu`.

## 4. Thao tác cũ và mới

| Cũ | Mới | Theo |
|---|---|---|
| Nút Hoàn thành việc chính SOS | Bỏ, tuyến tự đóng khi hết bước và hết Case | 5a, N479 |
| Mở lại, "Để mở", Hoàn tác của hai nút đó | Giữ; hộp "Để mở" chỉ hiện khi tuyến đóng thật | K11 |
| Khối gập "Case & phương án" ở việc chính, Hồ sơ HV | Mỗi Case một dòng trong Tuyến, bấm mở Case | khung màn 5 |
| Khối đó ở việc của TVV, họp | Giữ | 5c |
| Đề nghị bỏ, Rút, Khôi phục từng dòng | Giữ, thêm "Đổi bước" làm nhiều mục một lần | khung, 41b ① |
| Case mở từ Hồ sơ HV không có tuyến | Có | T3 3.4 |
| SOS mới cùng loại PA: luôn ba ô | Xác nhận một nút, "Đổi phương án" mới ra ba ô | 5b |
| Nút lọc "Đã giao" | Mục "Bạn giao · n"; link cũ vẫn mở | N493 |
| Đang theo dõi chia theo hạn | Chia theo mục, trong mục xếp theo hạn | khung màn 5 |
| Tuyến hết bước quá 7 ngày thì ẩn | Ở "Chỉ còn Case" tới khi hết Case | `luat-moi.md` mục 10 |

## 5. Năm chỗ dễ sai

1. Đếm Case theo tín hiệu nên tuyến MT cũ không bao giờ đóng. → `42a1-1b`, Việc 10 ④.
2. Bỏ nút ở web mà API vẫn Hoàn thành được bằng `nhanh: true`, hoặc chặn quá tay làm hỏng Hoàn tác "Mở lại". → `42a1-2`.
3. Thanh Phối hợp ở Case và dòng ở Đang theo dõi biến mất đúng lúc chỉ còn Case. → `42a1-1c`, `42a1-4`, `42a2-7a`.
4. BPXL đọc được kỹ năng, người giữ Case qua API. → `42a1-1d`, `42a2-7b`.
5. Panel ghi tên người theo dõi vi phạm nhưng danh sách không có dòng, hoặc ngược lại. → `42a2-8b`.

## 6. Tốc độ + compute

- `GET /tuyen/phoi_hop`: trần 20 và 23 giữ, 0 câu thêm (cột con trong câu việc chính). "SOS trước" chỉ gọi khi bấm mở.
- `GET /my-work/theo-doi`: thêm nhiều nhất một câu `caseMoLo` cho SOS và các câu cố định của vi phạm với vai trước đây thoát sớm. Đo từng vai với 1 và 20 tuyến, số câu phải bằng nhau. Trần nay QL 21, GVCN 22, GVBM 21, TVV 29; `TRAN_TUYEN.theoDoi` 23 câu, 560 dòng. Trần mới = số đo + 3, ghi lý do.
- `GET /cases/:id`: 0 câu thêm. `POST …/doi-buoc`: đường mới, đo với 1 và 4 mục, trần = số đo + 4 ở `tocDoDuong.ts`.
- `/my-work`: không đổi câu nào. Số ở cột mục không gọi thêm request.

## 7. Câu cần PTA quyết

| # | Câu | Khuyến nghị |
|---|---|---|
| ① | Tuyến đã xong từ trước mà còn Case mở: có hiện ở "Chỉ còn Case" không | Có, trong mục gập, không hạn, không đỏ, không về Công việc. Theo `luat-moi.md` mục 10; không ghi dữ liệu nên không phải "tự mở lại" |
| ② | "Nhận xét kỳ này" lúc xác nhận PA cùng loại lưu ở đâu | Ở dòng lịch sử của Case, không bắt buộc. Ghi thành một lần Kết quả PA thì phải chọn cả Tiến triển, Quyết định, trái ý "chỉ bấm Xác nhận" |
| ③ | Đổi bước bỏ nhiều bước: mỗi bước một thẻ duyệt như "Đề nghị bỏ" nay, hay một thẻ chung | Mỗi bước một thẻ: dùng đường đã chạy, Head từ chối từng bước được. Đổi lại Head nhận mỗi thẻ một tin (N508) |
| ④ | Đổi bước có cho bỏ Case đang mở mà chưa chạy PA không (khung cho, 41b ② thì không) | Không, dùng "Không cần theo dõi" ở Case như 41b ② |
| ⑤ | Việc theo dõi lẻ khung không vẽ (chấm bài, Báo cáo PH, việc giao tay) vào mục nào | "Đang phối hợp"; Đổi GV, việc vận hành vào "Chuyển lớp" |

**PTA 26/12:** mọi câu theo khuyến nghị.

## 8. Lời giao

Phiên 42a-2 dùng cùng lời này, đổi `42a-1` thành `42a-2`, nhánh `claude/dot-42a-2-theo-doi`, Việc 7 đến 10, và thêm điều kiện 42a-1 đã vào main.

```text
Bạn làm phần 42a-1 của Đợt 42 trong repo PISA Tracking. Model Opus 5.6, effort xhigh (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.
Chủ SP đang đi vắng: đừng hỏi, chỗ chưa rõ ghi [XM] rồi làm tiếp.

1. `git fetch`, tạo nhánh `claude/dot-42a-1-tuyen-case` từ `origin/main`. Kiểm trên `origin/main` đã có 39a-3, 39b, Đợt 51 và 41b (`server/src/cases/chonKyNang.ts`, `moLaiKyNang` ở `chonBuocSos.ts`). Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3 và phiếu 42a; rồi `docs/superpowers/specs/2026-12-26-sau-v75/42a-case-trong-tuyen.md`: các mục đầu, dòng "PTA" ở cuối nếu có (thắng khuyến nghị), và Việc 1 đến 6. Không làm phần khác.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn màn 5. Khung đã duyệt quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Khung và kế hoạch trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong. Chạy `/security-review` và `/code-review high`, sửa lỗi thật.
6. Ghi `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-42a-1.md` (có mục "Để bấm thử cuối") và `khop-khac.md`; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, danh sách phép cũ đã sửa kèm lý do, dòng cuối của check. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Máy cloud không có bản chép thật thì ghi rõ phần K22 còn nợ để PTA chạy. Commit và PR không có dòng ghi công.
```
