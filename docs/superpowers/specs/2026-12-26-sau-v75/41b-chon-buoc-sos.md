# 41b · GVCN chọn kỹ năng và bước SOS một lần

> Phiên code: dùng `superpowers:subagent-driven-development` hoặc `superpowers:executing-plans`, làm từng việc, đánh dấu ô `- [ ]`. Đọc kèm: `ke-hoach.md` mục 3 và 41b · N434, N479, N484, N494, N495 ⑥, N499, N509 ở `plan.md` · `../2026-12-25-gop-y-buoi-hop/luat-moi.md` mục 2 và 10 · `../2026-12-24-chon-buoc-sos/ban-giao-chon-buoc-sos.md` (phần đã chạy).

## 1. Đích

HV lên SOS thì GVCN chọn một lần: kỹ năng nào làm Case, bước phối hợp nào làm. Bấm Mở tuyến xong GV bộ môn mới có việc; phần bỏ vào chung một thẻ chờ Head.

**Cách làm:** phần chọn BƯỚC đã chạy từ N434 (`server/src/yThuc/chonBuocSos.ts`), phiếu này nối thêm KỸ NĂNG vào đúng đường đó. Trong lúc chờ chọn, Case đứng ở dạng Case tạm (`sos_cases.tam = 1`) đang có sẵn: chưa có hạn, chưa có PA quy chế, không vào số đếm, GV vẫn gõ được Mô tả. Mở tuyến gọi `chotCaseTam`, hàm vẫn dùng lúc chốt SOS hôm nay.

- **Nhánh:** `claude/dot-41b-chon-ky-nang-sos`, một PR. **Model:** Opus 5.6 · xhigh. **Phương án B:** Sonnet 5.6 · xhigh.
- **Migrate: có**, một cột TEXT cho phép NULL. Không đổ dữ liệu, không đổi dòng cũ.
- **Đổi quyền: có.** GVCN (hoặc người đang giữ việc chọn) quyết kỹ năng nào thành Case; Head, GĐCN, QT duyệt phần bỏ; GV bộ môn chỉ xem. Chạy `/security-review` và `/code-review high`.
- **Phải vào main trước:** 39b, 40b, **49a** (tin "Mô tả Case" cho GV bộ môn, gộp một tin mỗi người mỗi lớp + MT), **51** (sửa `chonBuocSos.ts`, `phoiHop.ts`, `cases/sos.ts`; coi `cx_meeting_family` và `cx_meeting_student` là một, họp SOS gặp HV). **Không chạy cùng lúc:** 42a, 42c, 42e, 43b (chung `cases.ts`, `loaiYeuCau.ts`, `PanelViec.tsx`, `tuyen.ts`).
- **Khung:** màn 5 "Chọn bước SOS", "Sau khi mở tuyến" (`thiet-ke/v75/y/a-4-sos.js`: `A.VE.sos`, `oTich`, `soi`, `A.LAM.moTuyen`), thẻ `bokn`, `bobuoc` ở `a-5-duyet.js`. Panel rộng 720 px như mọi panel.
- **Không làm ở đây:** khối Case trong tuyến, bỏ nút Hoàn thành việc chính, "SOS mới" cùng loại PA, menu "Đổi bước" (42a); khung các việc vừa sinh (42e).

**Xem trên mã**

| Hỏi | Trả lời |
|---|---|
| Case và tuyến sinh từ đâu | `raiseSignalsForResult` (`cases/sos.ts:381`): lượt chốt thì `syncSosCoordination` ghi một dòng chọn, rồi vòng từng kỹ năng sinh Case thật NGAY. Đây là chỗ phải hoãn |
| Chỗ lưu "chờ GVCN chọn" | Bước: dòng `sos_coordination_actions.kind = 'chon_buoc_sos'` còn `pending`. Kỹ năng: cột mới `sos_cases.chon_sos = 'cho'` |
| Chỗ lưu "đã bỏ + lý do" | Bước: `remove_reason_code/text`. Kỹ năng: `chon_sos = 'xin_bo'` khi chờ Head, `'bo'` khi đã bỏ; lý do ở `dismiss_reason_text`, Case đóng, vẫn `tam = 1` nên không vào số đếm nào |
| Vì sao không thêm bảng | Case đã giữ người, Mô tả, PA GV gõ sớm, Thùng rác, chuyển lớp, đổi GV. Bảng riêng phải chép lại hết các đường đó |
| Tuyến đang chạy | `chon_sos` NULL nên đi đường cũ. Lượt đang chờ chọn lúc lên bản: Case của nó đã là việc thật, hiện "Case đang mở", không ô tích |

**Ai không qua bước chọn kỹ năng (Case sinh thẳng như nay):** KCK (Case nhẹ) · lớp thường · mốc SOS cấu hình không có bước nào (không có dòng chọn) · kỹ năng mới tụt sau khi tuyến đã mở (sửa điểm) · seed và bộ kiểm cũ (`TU_CHON.bat = true`).

**Trạng thái một kỹ năng**

| `chon_sos` | Nghĩa | Đi tiếp |
|---|---|---|
| `'cho'`, Case tạm | Chờ GVCN, có ô tích | Tích: `chotCaseTam`, hạn từ hôm mở. Bỏ: `'xin_bo'` (Head, QT bỏ thẳng: `'bo'`) |
| `'cho'`, Case đang mở từ MT trước, hoặc Case tạm GV đã thêm PA | Không ô tích, luôn chạy | Mở tuyến: tạo PA chờ và hạn như nay |
| `'xin_bo'` | Trong thẻ chờ Head | Duyệt, quá 3 ngày: `'bo'`. Từ chối, Rút, Khôi phục: chạy, hạn từ hôm đó |
| `'bo'` | Đã bỏ, Case đóng | GVCN Khôi phục: chạy, hạn từ hôm đó |
| NULL | Ngoài luật này, hoặc đã chạy | Như nay |

**Bất biến** (hàm kiểm `sai41b`, dùng ở mọi phép và ở bản chép thật): Case chưa đóng có `chon_sos` khác NULL thì lượt `attempt_id` của nó phải có dòng chọn đang `pending`.

## 2. Bảng tệp

| Tệp | Làm gì |
|---|---|
| **Thêm** `server/src/cases/chonKyNang.ts` | Mọi câu ghi `chon_sos`: đặt chờ, chạy, xin bỏ, đóng, khôi phục, dọn |
| **Thêm** `server/src/migrate/dot41b.ts`; `migrate.ts`, `schema.sql` | Cột `chon_sos` |
| `server/src/cases/sos.ts` | Lúc chốt: giữ Case chờ; xuất `chotCaseTam`, `xoaCaseTamThua` |
| `server/src/cases/{sosAuto,chonPa,cases,caseLop,sosState}.ts`, `shared/domain/sosV4.ts` | Tách lõi đóng Case, nhãn trạng thái, tin TVV, Mở lại Case đã bỏ |
| `server/src/yThuc/{chonBuocSos,phoiHop,sosCha,tuyen}.ts` | Chọn, mở, thẻ, hàm đêm, Hoàn tác, tuyến |
| `server/src/duyet/{loaiYeuCau,yeuCau}.ts` | Thẻ `bo_buoc_sos` mang cả kỹ năng |
| `server/src/fasttrack/attempts.ts`, `server/src/students/{dongLuuTru,students}.ts` | Huỷ lượt, Tạm dừng, Quay lại học |
| `server/src/keHoach/hoanTacSos.ts` | `caseCoNguoiLam` chuyển sang `chonKyNang.ts`, đọc từ đó |
| `server/src/routes/index.ts` | Thân `mo-tuyen` có kỹ năng; đường Khôi phục kỹ năng |
| `web/src/modules/yThuc/{KhoiChonBuoc,KhoiTuyen}.tsx`, `yThuc/kieu.ts`, `congViec/PanelViec.tsx`, `duyet/{TheYeuCau,DsDuyet}.tsx`, `classes/BangHoSoLop.tsx`, `index.css` | Hai nhóm ô tích, phần đã bỏ, nhãn |
| **Thêm** `server/src/tests/prDot41b.tests.ts` (đăng ký cuối `run.ts`), `shared/i18n/en/dot41b.ts` | Phép kiểm, bản Anh |

## 3. Các việc

Lệnh chung, gọi là **KIỂM**: `npm run build:server && PISA_CHI_TEP=prDot41b node dist-server/server/src/tests/run.js`. Đỏ trước: thấy đúng tên phép trong "KHÔNG ĐẠT". Xanh: "0 KHÔNG ĐẠT", mã thoát 0. Sau mỗi việc chạy thêm `PISA_CHI_TEP=prN434`.

**Dựng dữ liệu:** lượt sạch theo `dung`, `diem`, `chot` ở `prSosTamPa.tests.ts:47–85` (kỳ vọng 6.5); bọc trong `thu` của `prN434.tests.ts:28` để `TU_CHON.bat = false` và trả DB. Bộ mẫu **M1**: L 3, S 5, R 7, W 7 → hai kỹ năng dưới kỳ vọng, `L` và `S`; MT2 là lượt kế, dựng bằng `dung(luot, true)`. Mỗi phép gọi `sai41b()` ở cuối, phải bằng 0 dòng.

### Việc 1 · Cột và nhãn
- [ ] **Migrate** (`dot41b.ts`): `themCotDot41b(conn: any, applied: string[]): void`, theo mẫu `themCotPrOv13a`, gọi ở đầu migrate cạnh `migrate.ts:301` (trước mọi bước chạy luật Case). `ALTER TABLE sos_cases ADD COLUMN chon_sos TEXT`; thêm cùng cột vào `schema.sql` bảng `sos_cases`.
- [ ] **Nhãn:** `CaseV4Input` thêm `chonSos?: 'cho' | 'xin_bo' | 'bo' | null`; `trangThaiCaseV4` xét trước dòng `tam`: `'cho'` khi `tam` → chữ "Chờ GVCN chọn", `'xin_bo'` → "Chờ Head duyệt bỏ", Case đóng `'bo'` → "Đã bỏ". Case thật đang mở có `'cho'` giữ nhãn cũ. Truyền ở `cases.ts` 2700 và 4216, `caseLop.ts:108`, `sosState.ts` 188 và 252–266. `BangHoSoLop.tsx:571` đọc nhãn từ dữ liệu, thôi viết cứng "Chờ chốt SOS".
- [ ] **Phép đỏ** `41b-1`: migrate hai lần trên DB bỏ cột: lần đầu một dòng `applied`, lần hai 0; mọi cột khác của `sos_cases` y nguyên. `trangThaiCaseV4({ tam: true, chonSos: 'cho', … }).chu === 'Chờ GVCN chọn'`; `chonSos: null` và `tam: true` vẫn "Chờ chốt SOS".
- [ ] KIỂM xanh. Commit `41b: cột chờ chọn của Case, nhãn trạng thái`.

### Việc 2 · Chốt SOS chưa sinh việc cho GV bộ môn
- [ ] **Hàm** (`chonKyNang.ts`): `choChon(attemptId: number): boolean` (có dòng chọn `pending` và chưa mở tuyến) · `datCho(caseIds: readonly number[]): void` (`UPDATE … SET chon_sos = 'cho' WHERE status != 'done'`).
- [ ] **Sửa vòng kỹ năng ở `raiseSignalsForResult`**, khi `autoCases && !kck && choChon(attempt.id)` (đọc một lần sau `syncSosCoordination`):
  - Chưa có Case: `taoCaseTuDong({ …, tam: true })` rồi `datCho`. Case tạm của chính lượt: KHÔNG gọi `chotCaseTam`, chỉ cập nhật `sos_level` và `datCho`.
  - Case đang mở của lượt trước (thật hoặc còn chờ): vẫn ghi mốc `repeat`, `attempt_id`, mức, tín hiệu như nay; bỏ `taoPaChoChon` và `datHanXacNhan`, thay bằng `datCho`.
  - Nhánh `already`: có `chon_sos` khác NULL thì bỏ `hoiLaiPa`; không kéo `'xin_bo'` về `'cho'`.
  - `resyncUnconfirmedPresets` bỏ qua Case có `chon_sos` khác NULL.
- [ ] **Phép đỏ** `41b-2a`: M1 chốt → một dòng chọn, hai Case `tam = 1`, `chon_sos = 'cho'`, `han_xac_nhan` NULL, 0 PA; `/my-work` của GV L và GV S không có dòng của hai Case; GV hai kỹ năng 0 tin mới; HV vẫn có mức SOS ở Danh sách và hồ sơ.
- [ ] `41b-2b`: lưu lại điểm L 3 lần nữa → vẫn hai Case, cùng id. KCK, lớp thường, cấu hình mốc rỗng: Case sinh thẳng, `chon_sos` NULL. Lượt còn ô chưa chấm: không dòng chọn (N484).
- [ ] `41b-2c`: tuyến đã mở, sửa W1 từ 7 xuống 5 → Case W1 sinh thẳng có PA quy chế và hạn từ hôm nay, không hỏi GVCN lại.
- [ ] KIỂM xanh; `prSosTamPa`, `prOv13a` xanh không sửa. Commit `41b: chốt SOS giữ Case chờ GVCN chọn`.

### Việc 3 · Lõi chạy, bỏ, khôi phục một kỹ năng
- [ ] **Kiểu, hàm** (`chonKyNang.ts`, mọi hàm ghi gọi TRONG `tx` của nơi gọi):
  `type KyNangXinBo = { caseId: number; skill: string; ten: string; lyDo: string }`
  `type KyNangChon = { caseId: number; skill: string; ten: string; band: number | null; thieu: number | null; nguoi: { id: number; ten: string } | null; trangThai: 'cho' | 'dang_mo' | 'xin_bo' | 'bo'; coO: boolean; lyDo: string | null }`
  `kyNangCuaLuot(attemptId: number): KyNangChon[]` (một câu, xếp L R W1 W2 S; `coO` = Case tạm, không PA sống)
  `moKyNang(actor: number | null, attempt: any, sosLevel: number | null, caseIds: readonly number[]): number[]` (từng Case: `UPDATE … SET chon_sos = NULL WHERE id = ? AND chon_sos IN ('cho', 'xin_bo', 'bo')`; `changes = 0` thì bỏ qua; Case tạm → `chotCaseTam`, Case thật → `taoPaChoChon` + `datHanXacNhan`; Case `'bo'` thì mở lại trước: `status = 'open'`, xoá `closed_*`, `dismiss_*`, lấy lại `dedup_key`, đã có Case mới cùng kỹ năng thì 409 như `chanMoLai`; trả id đã đổi)
  `xinBoKyNang(ds: readonly KyNangXinBo[]): void` · `dongKyNangBo(actor: number | null, ds: readonly KyNangXinBo[]): void`
- [ ] **Tách lõi** `dongKhongTheoDoi(conn, c, { reasonCode, reasonText, note }, nguoi)` từ `apDungKhongTheoDoi` (`sosAuto.ts:1128`); hàm cũ gọi lại lõi, hành vi không đổi. `dongKyNangBo` gọi lõi với `reasonCode: 'other'`, `note` = "GVCN bỏ lúc chọn · {lý do}", rồi đặt `chon_sos = 'bo'`, nhả `dedup_key`. PA GV lỡ thêm trong lúc chờ Head bị huỷ như "Không cần theo dõi".
- [ ] `moLaiCase` gặp Case `chon_sos = 'bo'`: đi đường khôi phục của phiếu này (về Case SOS có PA quy chế), không thành Case thường bỏ mức SOS.
- [ ] **Phép đỏ** `41b-3a`: `moKyNang` gọi hai lần liền: lần hai trả `[]`, vẫn đúng một PA quy chế, một tin cho GV. Tin này là tin của 49a dời từ lúc chốt điểm sang lúc mở tuyến, GIỮ cách gộp: GV có 5 HV cùng lớp cùng MT mở trong một lượt thì một tin, không mỗi Case một tin. `41b-3b`: `dongKyNangBo` rồi lưu lại điểm L 3 → không đẻ Case mới; MT sau L lại dưới kỳ vọng → một Case mới, không lỗi trùng khoá. `41b-3c`: `prSos` phần "Không cần theo dõi" xanh không sửa.
- [ ] KIỂM xanh. Commit `41b: lõi chạy và bỏ một kỹ năng`.

### Việc 4 · Mở tuyến nhận cả kỹ năng, Hoàn tác
- [ ] **`xemChon`** trả thêm `kyNang: KyNangChon[]`, `han: string | null`. Người không được xem Case (BPXL, cùng điều kiện `kemCase` ở `tuyen.ts:1220`): `kyNang: []`.
- [ ] **`moTuyen`** nhận thêm `kyNang?: unknown` (mảng `caseId` có trạng thái `'cho'` đang thấy) và `boKyNang?: unknown` (`[{ caseId, lyDo }]`). Đọc bằng `docBoKyNang(v: unknown, ds: readonly KyNangChon[]): KyNangXinBo[]`: `caseId` lạ, gửi hai lần, hoặc `coO = false` → 400; lý do theo `duLyDoBuoc` và `TRAN_CHU_DAI` như bước.
  - `kyNang` khác danh sách máy tính lại, hoặc thiếu mà lượt có kỹ năng chờ (trang mở từ bản cũ) → 409 "Kỹ năng vừa đổi. Xem lại rồi mở tuyến."
  - Kiểm lại danh sách lần nữa TRONG `tx`, sau câu giữ chỗ `updated_at`.
  - Kỹ năng còn tích: `moKyNang` ngay, kể cả khi có thẻ chờ. Kỹ năng bỏ: `boThang(p, r)` thì `dongKyNangBo`, không thì `xinBoKyNang` và vào CHUNG thẻ với bước: `duLieu` thêm `kyNang: KyNangXinBo[]`. Có một trong hai là có đúng một thẻ. Dòng chọn khép khi không còn gì chờ Head.
  - Bỏ hết bước nhưng còn kỹ năng thì vẫn mở được, và ngược lại.
- [ ] **Hoàn tác:** `dongCaseChup(caseIds: readonly number[]): DongChup[]` = `sos_cases`, `case_interventions`, `case_issues`, `case_milestones`, `sos_case_history`, `case_signals`, `journey_events`, `notifications` của đúng các Case đó (cha trước con, theo `dongSos` ở `hoanTacSos.ts`). Bọc phần kỹ năng bằng `chayCoChup`, gọi `chayHenNgay()` BÊN TRONG hàm được bọc (mốc PA điền trước COMMIT phải nằm trong bản chụp), rồi nối `muc` vào `GhiDao` đang có của `moTuyen`. `hoanTacMoTuyen` thêm `caseCoNguoiLam(caseIds, g.luc)` → 409 `DA_LAM`.
- [ ] **Phép đỏ** `41b-4a`: M1, bỏ S lý do "HV vừa ốm dậy", các bước tích hết → Case L thật, có PA chờ, hạn = `hanXacNhan(hôm nay)`; Case S `'xin_bo'`; một thẻ có `buoc: []`, `kyNang.length === 1`; bước nào cũng chạy. `41b-4b`: bỏ một bước và S → vẫn một thẻ. `41b-4c`: Head bỏ S → Case S đóng, 0 thẻ.
- [ ] `41b-4d` (hai người): GVCN và Head cùng `updatedAt`, người sau 409, số Case, PA, bước, thẻ như sau lần một. `41b-4e`: sửa S lên 7 sau khi xem → 409, không sinh gì. `41b-4f`: GV bộ môn, TVV, GVCN lớp khác gọi `mo-tuyen` → 403; GVCN mới sau đổi GVCN giữa chừng mở được, GVCN cũ 403. Lý do "ab" → 400.
- [ ] `41b-4g`: Hoàn tác trong 60 giây → mọi bảng ở `dongCaseChup` và các bảng của N434 về đúng từng cột (trừ `updated_at`), GV hết việc và hết tin; mở lại lần hai được. GV đã gõ Mô tả hoặc xác nhận PA sau khi mở → 409, giữ nguyên.
- [ ] KIỂM xanh. Commit `41b: mở tuyến theo kỹ năng và bước, Hoàn tác trọn`.

### Việc 5 · Một thẻ duyệt cho cả bước và kỹ năng
- [ ] `duyetBoBuoc`: thêm `dongKyNangBo` cho Case `'xin_bo'` của thẻ. `chayBuocBiBo` (Từ chối, Rút): thêm `moKyNang`, việc sinh hôm đó, hạn từ hôm đó. Quá 3 ngày: duyệt theo người gửi như nay.
- [ ] `dongCuaThe(yc, chay)` nối `dongCaseChup` của `duLieu.kyNang`; `chanDuaVeCho` xét thêm `caseCoNguoiLam`; `yeuCau.ts:754` thêm các bảng Case vào `boKhongDoi` cho `bo_buoc_sos`. Case con phải nằm sau `sos_cases`.
- [ ] `THE_CHET_SQL`: thẻ còn sống khi còn bước chờ duyệt HOẶC còn Case `'xin_bo'` của lượt. `dongTheoThe`: Case `'xin_bo'` còn lại giao cho `chinhKyNangCho` (Việc 7).
- [ ] **Khôi phục một kỹ năng:** `moLaiKyNang(p: Principal, chonId: number, caseId: number): { caseId: number }` ở `chonBuocSos.ts`, đường `POST /phoi-hop-sos/:id/ky-nang/:caseId/khoi-phuc`; quyền `requireLam`, `kiemHocLai`. Còn trong thẻ chờ: lấy khỏi thẻ (`goBuocKhoiThe` nhận thêm kỹ năng), thẻ hết nội dung thì đóng như Rút.
- [ ] `moTa` của thẻ: tiêu đề "Bỏ {bước, kỹ năng}", mỗi thứ một dòng kèm lý do; `neuDuyet` 'Phần bỏ thành "Đã bỏ". GVCN Khôi phục được.'; `chuBuocXinBo` gồm cả kỹ năng. Thẻ cũ không có `kyNang` đọc như mảng rỗng.
- [ ] **Phép đỏ** `41b-5a`: thẻ có một bước và S. Duyệt → cả hai "Đã bỏ", 0 việc mới. Từ chối → bước chạy, Case S thật, hạn đều tính từ hôm từ chối. Rút → như Từ chối. `41b-5b`: Huỷ quyết định sau Duyệt và sau Từ chối → DB về đúng lúc thẻ chờ; GV S đã gõ Mô tả thì Huỷ Từ chối bị chặn. `41b-5c`: Khôi phục S khi thẻ còn bước → thẻ còn bước, S chạy; Khôi phục nốt bước → thẻ đóng, dòng chọn xong. `41b-5d`: thẻ chỉ có kỹ năng không bị tự đóng "Việc đã đổi" ở lần dọn thẻ. Thẻ N434 cũ vẫn duyệt được.
- [ ] KIỂM xanh. Commit `41b: thẻ bỏ bước SOS mang cả kỹ năng`.

### Việc 6 · Hết hạn thì máy mở
- [ ] `moBuocQuaHan`: trong cùng `tx`, sau `sinhBuoc`, gọi `moKyNang(null, a, muc, mọi Case 'cho' của lượt)`. Thiếu 0.5 vẫn được mở. Mức 0 hoặc không còn bước nào: giữ như nay. `writeAudit` thêm `kyNang`.
- [ ] **Phép đỏ** `41b-6a`: hạn chọn hôm qua, chạy `moBuocQuaHan` hai lần liền → lần một trả 1, lần hai 0; đúng hai Case thật, mỗi Case một PA quy chế; hạn từ ngày máy chạy. `41b-6b`: GVCN mở trước, máy chạy sau → 0 đổi. Đang có thẻ chờ → máy không mở S hộ. `41b-6c`: một lượt lỗi giữa chừng → lượt đó không đổi gì, lượt khác vẫn mở.
- [ ] KIỂM xanh. Commit `41b: máy mở tuyến kèm Case khi quá hạn chọn`.

### Việc 7 · MT mới, sửa điểm, huỷ lượt, Tạm dừng
- [ ] **Một hàm dọn:** `chinhKyNangCho(actor: number | null, studentId: number): void` (`chonKyNang.ts`). Xét mọi Case chưa đóng của HV có `chon_sos` khác NULL mà lượt của nó không còn dòng chọn `pending`:

  | Dòng chọn của lượt | Case tạm | Case thật đang mở |
  |---|---|---|
  | `done` (tuyến đã mở, thẻ đóng theo HV) | `moKyNang` | `moKyNang` |
  | `system_thay_mt`, `system_sos_changed`, không có dòng | `xoaCaseTamThua` với đúng lượt đó (có PA thì giữ, có Mô tả thì "Đã rút", trống thì Thùng rác) | `chon_sos` về NULL, PA cũ chạy tiếp |
  | `system_luot_huy` | Đường huỷ lượt đã đóng Case; Khôi phục lượt trả lại cùng `chon_sos` | NULL |

- [ ] Gọi ở: cuối `raiseSignalsForResult` và ngay sau `dongViecLuotCu` khi MT mới đạt hoặc KCK · `dongTheoThe` · huỷ và khôi phục lượt (`attempts.ts` 2006, 2154) · Quay lại học (`students.ts:397`) và Hoàn tác Tạm dừng, sau `khoiPhucCaseRac`.
- [ ] **MT mới còn SOS khi lượt cũ chưa chọn hoặc đang chờ Head:** Case đi theo lượt mới và về `'cho'` (Việc 2), GVCN chọn lại ở lượt mới; thẻ cũ tự đóng. Kỹ năng đã `'bo'` ở lượt cũ: lượt mới tạo Case mới, hỏi lại.
- [ ] **Quay lại học:** dòng chọn `system_luu_tru` chưa mở tuyến thì mở lại, hạn = ngày quay lại + 1 (`hoiDong` đặt lại ngày tạo, không ghi `han_chon`). Tách phần ghi của `moLaiChon` (`sosCha.ts:472`) thành `ghiMoLaiChon(actor: number | null, attemptId: number): void` để hai nơi dùng chung. Chỉ mở lượt mới nhất của lộ trình; HV đã qua MT khác thì thôi.
- [ ] **Phép đỏ** `41b-7a`: M1 chờ chọn, MT2 L 3, S 7 chốt SOS → một Case L (id cũ, `attempt_id` = MT2, `'cho'`), Case S vào Thùng rác, lượt cũ "Thay bởi MT2"; Mô tả GV đã gõ ở L còn nguyên. `41b-7b`: Case L đang chạy PA, MT2 lại SOS → không Case mới, PA cũ chạy tiếp, chưa có PA chờ; mở tuyến → đúng một PA chờ, hạn từ hôm mở. `41b-7c`: MT2 hết SOS khi thẻ MT1 còn chờ → thẻ đóng, không Case treo.
- [ ] `41b-7d`: Tạm dừng lúc chờ chọn, quay lại sau 10 ngày → hai Case về, dòng chọn `pending`, hạn = hôm quay lại + 1; hàm đêm trong lúc dừng không mở. Tạm dừng lúc chờ Head → quay lại, Case S chạy (thẻ đã đóng), không mất. `41b-7e`: sửa điểm hết SOS, huỷ lượt rồi khôi phục lượt, Hoàn tác Tạm dừng: mỗi đường về đúng số Case trước đó.
- [ ] KIỂM xanh; `prN203`, `prDot35*`, `prSosChinh` xanh. Commit `41b: MT mới, huỷ lượt, Tạm dừng với kỹ năng đang chờ chọn`.

### Việc 8 · Tuyến và tin cho TVV
- [ ] `dungPhoiHop` (`tuyen.ts:495`): bước đầu ghi "n/m" tính cả kỹ năng. Trước khi mở: TVV, CX, GĐCN thấy "GV đang chọn" và hạn. `Tuyen` thêm `kyNangBo?: { caseId: number; ten: string; trangThai: 'cho' | 'bo'; lyDo: string; han: string | null; khoiPhuc: boolean }[]`, cùng câu đang đọc Case (`CASE_LUOT_JSON`, `sosCha.ts:129`). BPXL không nhận trường này và không thấy tên kỹ năng trong bước đầu.
- [ ] **Tin TVV:** `baoXongChonPa(attemptId: number): void` (`chonKyNang.ts`): lượt không còn `'cho'`, `'xin_bo'`, mọi Case SOS chưa đóng đều có PA chạy và không còn PA chờ xác nhận hay chờ Head → một tin nhóm `biet` cho TVV của HV, `dedupKey` `sos:{attemptId}:chon_xong_pa`, tiêu đề "GV đã chọn xong PA · {HV}", thân "{kỹ năng}: {tên PA}" theo `tenKhac` của 39b, mở việc chính SOS. Hẹn bằng `henTruocCommit` nên nhiều Case trong một lần lưu chỉ xét một lần.
  Gọi sau: `xacNhanPaQuyCheGoc`, `xacNhanCase`, chọn PA (`chonPa.ts`), `recordIntervention`, Head duyệt `de_xuat_pa` và "Không cần theo dõi", `duyetBoBuoc`. Hoàn tác về trước đó thì gỡ tin chưa đọc.
- [ ] Trao đổi với PH hiện ngay khi mở tuyến như N434, không chờ PA.
- [ ] **Phép đỏ** `41b-8a`: đọc tuyến bằng từng vai: GVCN, GV L, TVV, CX, GĐCN, Head thấy "S · Đã bỏ" kèm lý do; BPXL: chuỗi JSON trả về không chứa tên kỹ năng, lý do, `kyNangBo`. `41b-8b`: xác nhận PA L → 0 tin; xác nhận nốt S → đúng một tin cho TVV; hoàn tác rồi xác nhận lại → vẫn một. HV chưa có TVV → không lỗi, không tin.
- [ ] KIỂM xanh. Commit `41b: tuyến hiện kỹ năng đã bỏ, tin TVV khi chọn xong PA`.

### Việc 9 · Web
- [ ] `useChonBuoc`: nháp ô tích và lý do cho cả bước và kỹ năng (khoá `b:{kind}`, `k:{caseId}`), gửi `kyNang`, `boKyNang`. 409: tải lại, giữ chữ đang gõ cho mục còn trong danh sách.
- [ ] `KhoiChonBuoc`: đầu khối "Chọn n/m" tính cả hai; hai nhóm "Phối hợp" và "Kỹ năng cần PA". Dòng kỹ năng: tên · GV giữ · "Thiếu 0.5". `coO = false`: không ô tích, chữ "PA đang chạy" (có PA) hoặc "Case đang mở", bấm mở Case. Bỏ tích thì ô Lý do ngay dưới, con trỏ vào ô.
- [ ] Nút theo khung: "Mở tuyến"; không còn gì chạy thì "Gửi Head duyệt". Thiếu lý do vẫn bấm được: đưa tới ô thiếu đầu tiên, cạnh nút ghi "Còn thiếu lý do: {tên}" hoặc "Lý do cần từ 3 ký tự: {tên}".
- [ ] Sau khi mở, cùng panel: khối Tuyến; dòng "Chờ Head duyệt bỏ · {tên} · {hạn}" có Rút; kỹ năng bỏ kèm lý do và Khôi phục (chỉ khi `khoiPhuc`). GVCN giữ một Case của lượt: nút "Tiếp · {kỹ năng} ›" mở Case trong panel qua `MoCaseTaiCho`. Toast "✓ Đã mở tuyến" hoặc "✓ Đã mở tuyến, gửi Head duyệt phần bỏ", có Hoàn tác.
- [ ] Ô tích không đè đường tuyến (N494): cho ô một cột riêng, bỏ `translateX(19px)` ở `.chon-b > input` (`index.css:3811`). Vùng bấm cao 44 px giữ nguyên.
- [ ] `TheYeuCau`, `DsDuyet`: thẻ ghi cả kỹ năng và lý do; bố cục thẻ để 42c. Chữ mới có bản Anh ở `dot41b.ts`.
- [ ] Kiểm: `npx tsc -p tsconfig.web.json --noEmit` sạch; `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa. Mở bằng GVCN, GV bộ môn, TVV, BPXL, Head ở 1440 và 1280, sáng và tối: chưa chọn, bỏ hai mục, chờ Head, đã bỏ, Case đang mở từ MT trước. Commit `41b: GVCN chọn kỹ năng và bước trong một khối`.

### Việc 10 · Chốt phiếu
- [ ] `n434Seed.ts`: lượt mẫu "chờ chọn" có Case ở `'cho'`. Phép cũ phải đổi theo luật mới (dự kiến chỉ `prN434` ở phần Case sau chốt và chữ thẻ) ghi rõ từng phép trong mô tả PR; không xoá phép về quyền, mất dữ liệu, hoàn tác.
- [ ] **Bản chép thật (K22):** chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad. ① Migrate hai lần, so từng bảng: 0 dòng khác ngoài cột mới. ② `sai41b` bằng 0. ③ Chạy hàm đêm ba lần: số Case, PA, bước của tuyến đang chạy không đổi. ④ Chốt, bỏ, từ chối, Tạm dừng, quay lại trên ba HV đang SOS, mỗi lần kiểm `sai41b`.
- [ ] Bảng `docs/pta/cau-hoi-logic.md` (K19) trong mô tả PR; trần mới ở `tocDoDuong.ts`; `/security-review`, `/code-review high`; gộp `origin/main`, `npm run check` một lượt (PTA xếp lượt); `khop-khac.md`; tệp bàn giao có "Để bấm thử cuối". `plan.md` 1.6: gắn "[N479 SỬA]" vào N434 (chọn cả kỹ năng) và OV-13a (Case thành việc khi mở tuyến).

## 4. Thao tác cũ và mới

| Cũ | Mới | Theo |
|---|---|---|
| SOS chốt là GV bộ môn có Case, PA, hạn ngay | GV có việc khi GVCN mở tuyến, hạn từ hôm đó | 41b, N479 |
| Chọn bước: ô tích, lý do, Mở tuyến | Giữ, thêm nhóm "Kỹ năng cần PA" | khung màn 5 |
| Nút Mở tuyến mờ khi thiếu lý do | Bấm được, đưa tới ô thiếu | khung màn 5 |
| Thẻ "Bỏ bước SOS" | Giữ loại thẻ, có thêm kỹ năng | 41b mục 2 |
| Từ chối, Rút, quá 3 ngày, Huỷ quyết định | Giữ, áp cho cả kỹ năng | N434, N334 |
| Khôi phục, Đề nghị bỏ, Thêm bước ở từng dòng | Giữ; Khôi phục thêm cho kỹ năng | K11 |
| Máy mở đủ bước khi quá hạn | Giữ, mở cả Case | 41b mục 3 |
| Quay lại học: phải mở lại việc chọn bằng tay | Tự mở lại, hạn từ ngày quay lại; mở tay vẫn còn | `luat-moi.md` mục 10 |
| "Không cần theo dõi" ở Case | Giữ, là đường bỏ Case sau khi đã mở | K11 |
| Mô tả Case, thêm PA khi SOS còn tạm | Giữ, làm được cả lúc chờ GVCN chọn | SOS-TAM-PA |

## 5. Năm chỗ dễ sai

1. Ba đường cùng mở một Case (GVCN, hàm đêm, Từ chối) sinh hai PA. Mọi đường qua `moKyNang`, đổi có điều kiện. → `41b-3a`, `41b-4d`, `41b-6a`, `41b-6b`.
2. Case kẹt ở "chờ" mãi vì dòng chọn đã đóng theo đường khác. → `sai41b` cuối mỗi phép, `41b-7a` đến `41b-7e`.
3. Hoàn tác báo 409 oan hoặc sót PA, tin vì mốc PA được điền ngay trước COMMIT, sau bản chụp. → `41b-4g`, `41b-5b`.
4. Thẻ chỉ bỏ kỹ năng bị lần dọn thẻ coi là hết ý nghĩa. → `41b-5d`.
5. BPXL đọc được kỹ năng, lý do qua API dù màn không vẽ. → `41b-8a`.

## 6. Tốc độ + compute

- Ghi số câu trước và sau: lưu điểm làm chốt SOS (giảm, vì PA và tin dời sang lúc mở) · `GET …/chon-buoc` (trần 26, thêm một câu) · `POST …/mo-tuyen` (trần 66; 71 khi có bỏ) với 1 và 5 kỹ năng · Duyệt, Từ chối thẻ · hàm đêm mỗi lượt. Trần mới = số đo + 4.
- Tổng "lưu điểm + mở tuyến" không vượt tổng hôm nay quá phần chụp Hoàn tác. `chotCaseTam` chạy theo Case, nhiều nhất năm; gửi trước các câu đọc bằng `docTruocGhi`, đo số vòng đi về Turso.
- `/my-work`: không thêm câu. `GET /tuyen/phoi_hop`: trần 20 và 22 giữ. `chinhKyNangCho`: một câu đọc, không có Case chờ thì dừng.
- Lưu điểm không ra SOS: không thêm câu nào.

## 7. Câu cần PTA quyết

| # | Câu | Khuyến nghị |
|---|---|---|
| ① | Khung có menu "Đổi bước" và "Sửa" ở dòng chờ Head; phiếu 41b không nhắc | Để 42a. 41b đã đủ đường sửa: Rút, Khôi phục, Đề nghị bỏ từng dòng |
| ② | Case mở từ MT trước nhưng chưa có PA chạy: khung chỉ vẽ ca "PA đang chạy" | Không ô tích, ghi "Case đang mở". Muốn bỏ thì dùng "Không cần theo dõi" như nay |
| ③ | HV đang chờ chọn (nhiều nhất hai ngày) chưa được đếm vào "Case mở"; mức SOS vẫn hiện | Chấp nhận, vì chưa phải việc của GV |
| ④ | Mốc SOS cấu hình không có bước phối hợp nào thì không có việc chọn | Case sinh thẳng như nay |
| ⑤ | Kỹ năng GVCN đã bỏ, MT sau vẫn dưới kỳ vọng | Hỏi lại ở lượt mới, tích sẵn |

**PTA 26/12:** ① đến ⑤ theo khuyến nghị.
