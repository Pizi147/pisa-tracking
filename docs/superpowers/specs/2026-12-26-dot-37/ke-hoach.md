# Đợt 37 · Lỗi có sẵn đã ghi mà chưa giao: kế hoạch

> **Cho phiên làm:** dùng `superpowers:executing-plans`, làm từng việc, phép kiểm đỏ trước rồi mới sửa. Bước có ô `- [ ]` để đánh dấu. Mỗi phiên chỉ làm phần của mình, không hỏi được ai: chỗ nào kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao.

**Mục tiêu:** sửa các lỗi nhỏ đã ghi ở "biết mà không sửa" của các đợt trước mà chưa ai làm: vài chỗ lưu xong không Hoàn tác được, GV dùng tiếng Anh gặp câu lỗi tiếng Việt, một nút không hiện ở tiếng Anh. Không đổi bố cục màn nào.

**Cách làm:** dùng lại đường Hoàn tác, bản ghi đảo (`ghi_dao`), từ điển đang có. Không migrate, không bảng mới, không cột mới, không đường API mới.

**Nền:** TypeScript, Express, libsql / Turso, React 18, phép kiểm tự viết ở `server/src/tests`.

**Luật gốc:** K5 (`CLAUDE.md`), `plan.md` N224, N273 c1, N276, N489; D11 ở `docs/superpowers/specs/2026-10-26-deploy-ux-design.md:53` (chỉ màn GV có tiếng Anh). Đọc mã ở main `e55b2bce1`. Số dòng có thể đã dời: tìm lại bằng `grep` trước khi sửa.

## Ràng buộc chung
- Không ghi DB thật, không deploy, không đọc `.env`. Cloud không có bản chép dữ liệu thật: phần thử trên bản chép do PTA làm.
- Không đổi quyền ghi trên máy chủ. Không bớt kiểm dữ liệu nhập, chống mất dữ liệu.
- Không đổi bố cục. Thấy chỗ phải đổi thì ghi [XM], đừng làm.
- Chữ theo K6: "HV", nhãn 1–3 từ, không chú thích tĩnh. Chữ mới có bản tiếng Anh ở tệp mới `shared/i18n/en/dot37<x>.ts` (thêm một dòng nạp ở `shared/i18n/en.ts`).
- Hoàn tác theo K5: chỉ mời khi máy trả được thật; đã có thay đổi sau đó thì báo lý do, không đè; chưa lưu thì không báo xong.
- Không sửa `shared/huongDan/*`, `docs/pta/*`, `plan.md`, `CLAUDE.md`, `DESIGN.md`, `thiet-ke/`. Câu trợ giúp nào thành sai thì ghi vào bàn giao.
- Commit, mô tả PR không có dòng ghi công. Không commit ảnh. Chỉ `git add` từng tệp.
- Lúc làm chỉ chạy phép kiểm liên quan và `npm run typecheck`. `npm run check` một lần ở cuối phần, sau khi gộp `origin/main`; đạt = EXIT 0 và mọi bước `kiem-*`.
- Cuối phần: ghi `ban-giao-37<x>.md` cạnh tệp này (đã làm gì, biết mà không sửa, "Để bấm thử cuối"), mở PR NHÁP, dừng.

## Chia việc
Bốn phần độc lập, đều mở được ngay, chạy cùng lúc được.

| Phần | Làm gì | Mở khi nào | Model · effort | B |
|---|---|---|---|---|
| **37a** | Quay lại học sang lớp khác ngay hôm nay có Hoàn tác | ngay | Opus 5.6 · high | Sonnet 5.6 · xhigh |
| **37b** | GV dùng tiếng Anh: 123 câu lỗi phần Vi phạm còn tiếng Việt | ngay | Sonnet 5.6 · high | Opus 5.6 · medium |
| **37c** | Năm chỗ lưu xong chưa Hoàn tác được trọn: Gia hạn, S Ex, tài khoản, hồ sơ cá nhân, chuông | ngay | Opus 5.6 · medium | Sonnet 5.6 · high |
| **37d** | GV dùng tiếng Anh: nút "Vẫn dời vào tuần này" không hiện, 38 câu lỗi còn lại; log check trên Linux bị cụt | ngay | Sonnet 5.6 · medium | Opus 5.6 · low |

Mỗi phần một nhánh `claude/dot-37<x>-…`, một check, một PR.

| Tệp | Ai được sửa |
|---|---|
| `server/src/students/trangThaiHv.ts`, `students.ts`, `web/…/students/QuayLaiHoc.tsx`, `shared/i18n/en/p7SvLoTrinh.ts` | chỉ 37a |
| `shared/i18n/en/dot37b.ts`, `server/src/tests/prDot37b.tests.ts` | chỉ 37b (không sửa tệp nào ở `server/src/yThuc`) |
| `server/src/loTrinh/thiThat.ts`, `web/…/students/HopGiaHan.tsx`, `web/…/test/keHoach/HopSEx.tsx`, `web/…/platform/AccountsAdmin.tsx`, `ProfilePage.tsx`, `web/src/ui/useBamNgoai.ts` | chỉ 37c |
| `web/…/fasttrack/HopThaoTacMt.tsx` (một dòng), `server/src/tests/chayNhom.ts` (một dòng), `shared/i18n/en/dot37d.ts` | chỉ 37d |
| `server/src/tests/run.ts`, `shared/i18n/en.ts` | cả bốn, mỗi phần chỉ thêm dòng ở cuối; trùng thì giữ cả hai |

Đợt 34, 35, 36 đang giữ, 37 **không sửa**: `routes/index.ts`, `cases/*`, `worklist/*`, `yThuc/*`, `fasttrack/attempts.ts`, `skillSchedule.ts`, `loTrinh/buocTiep.ts`, `keHoach/keHoachTest.ts`, `tests/tocDoDuong.ts` (trừ một con số, xem Việc 1), `ui/HopNeo.tsx`, `ui/loiForm.tsx`.

## Đề bài sai hoặc thiếu so với mã
1. Phần lớn ý cũ trong các tệp bàn giao (khoảng 34 ý) đã được sửa ở đợt sau, không đưa vào đây.
2. **Từ điển Anh trống cho tới khi gọi `napTuDienEn()`** (`shared/i18n/tuDien.ts`). Phép kiểm hay đoạn thử nào gọi `dichMau('en', …)` mà quên lời gọi này thì câu nào cũng ra tiếng Việt, tưởng thiếu mà không thiếu.
3. **`absence.ts:206, 221, 241` có chữ Việt nhưng không tới màn:** `baoVang` không trả `message`. Bỏ khỏi 37d.
4. **Hoàn tác Gia hạn không làm bằng cách gửi lại hạn cũ được:** máy chủ chặn hạn cũ đã qua, ghi đè lý do, tăng số lần, xoá hạn đặt tay và giờ (`thiThat.ts:352–400`). Phải dùng bản ghi đảo.

## PTA quyết (chỗ luật chưa nói; PTA đã duyệt cả năm, 26/12)
1. Hoàn tác Quay lại học sang lớp khác giữ hạn 15 phút (`HOAN_TAC_PHUT`), như Hoàn tác các lượt đổi lớp khác.
2. Người Hoàn tác được là nhóm xử lý Lưu trữ (`nhomXuLy`), đúng nhóm đang được chọn lớp khác. GVCN không được, như nay.
3. Hoàn tác Gia hạn trả đủ: hạn, giờ, lý do, số lần gia hạn, hạn đặt tay và dòng lịch sử. Nhật ký vẫn ghi cả hai lượt.
4. Hoàn tác S Ex và thông tin tài khoản chỉ gửi lại đúng ô vừa đổi. Máy không nhận (đã khoá lịch, số cũ sai định dạng) thì báo lý do, không bỏ kiểm.
5. Theo D11, không dịch câu lỗi chỉ Head, TVV, Quản trị gặp.

## Để ý khi rà (người dùng dễ vấp)
- HV Tạm dừng có Case trong Thùng rác, Quay lại học sang lớp khác rồi Hoàn tác: Case phải về lại Thùng rác, việc Quay lại học vừa sinh phải mất, không còn chuông mồ côi (Việc 1).
- Quay lại học xong có người Chuyển lớp tiếp rồi mới bấm Hoàn tác: báo lý do, HV đứng yên (Việc 1).
- Gia hạn lần hai rồi Hoàn tác: về đúng hạn lần một, không về hạn gốc (Việc 3).
- Sửa tài khoản, người khác sửa tiếp ô khác rồi mới Hoàn tác: ô của người kia còn nguyên (Việc 5).
- GV tiếng Anh dời MT cách lượt khác đúng một tuần: bấm Lưu lần một hỏi lại, bấm lần hai là lưu (Việc 7).

# 37a · Quay lại học sang lớp khác có Hoàn tác
### Việc 1: Hoàn tác lượt Quay lại học vào lớp khác, ngay hôm nay

**Người dùng thấy:** Lưu trữ › Quay lại học › Học tiếp, chọn lớp khác, tuần này. Hộp ghi "Không có Hoàn tác tự động — nhầm thì Chuyển lớp hoặc Tạm dừng lại ở hồ sơ HV", lưu xong toast không có nút. Quay về lớp cũ thì có Hoàn tác. Đây là ý đã để riêng ở Đợt 36 (PTA quyết 9).

**Tệp:** `server/src/students/trangThaiHv.ts:270–287` (nhánh `tuan === homNay`), `:~440–452` (thân ghi), `:454` (dòng `export { hoanTacQuayLai }`) · `server/src/students/students.ts:873` (đường cũ, chỉ đọc hoặc xuất thêm) · `web/src/modules/students/QuayLaiHoc.tsx:46, 77–84, 149, 170, 256, 260` · `shared/i18n/en/p7SvLoTrinh.ts:88` · tạo `server/src/tests/prDot37a.tests.ts`

**Nhận:** `chayCoChup`, `luuGhiDao`, `timGhiDao`, `daoLai`, `HOAN_TAC_PHUT` (`platform/ghiDao.ts:113–180`) · `dongDaoChuyenNgay` (`classes/hoanTacChuyenNgay.ts:50`). Mẫu chép theo: `loTrinh/buocTiep.ts:829–885` (`chonGop`, `hoanTacDoiLopGop`).
**Trả:** `POST /students/:id/hoan-tac-quay-lai` (đường có sẵn, `routes/index.ts:3913`, gọi `trangThaiHvSvc.hoanTacQuayLai(p, id)`) đảo được cả lượt đổi lớp. Không đổi đường, không đổi tham số.
- [ ] **Bước 1:** phép kiểm đỏ. Cách so mọi bảng trước | sau: chép `chup` / `khac` ở `prChuyenLopSuaSai.tests.ts` (phép CLSS-2):
```ts
// HV Tạm dừng → Học tiếp, lớp khác, hôm nay → Hoàn tác: mọi bảng như trước (trừ nhật ký, chuông đã đọc); HV về Tạm dừng, đúng ngày lưu trữ cũ
// HV Kết thúc học → như trên, về Kết thúc học; nút Hoàn tác Kết thúc học ở hồ sơ hiện lại (`loaiHoanTac`)
// Có Case trong Thùng rác vì Tạm dừng (N276): sau Hoàn tác về lại Thùng rác. Việc tuyến `quay_lai` và chuông vừa sinh: mất
// Lớp cũ đã kết thúc: Hoàn tác không mở lại lớp cũ. Có Thi tiếp / đổi môn (`apThiMonQuayLai`): về như cũ
// Đang có hẹn quay lại học cũ (`r0.t`): Hoàn tác trả lại hẹn đó
// Chuyển lớp tiếp rồi mới Hoàn tác → 409, dữ liệu không đổi. Hoàn tác lần hai → 409. Quá 15 phút → 409 có câu chỉ đường
// GVCN gọi thẳng đường Hoàn tác → 403. Lớp cũ (không đổi lớp) và hẹn: hành vi như trước, không có dòng `ghi_dao` mới
```
- [ ] **Bước 2 (máy chủ, lưu):** ở `quayLaiHoc`, khi `tuan === homNay`, học tiếp, `lopMoiId` khác lớp cũ: bọc lượt ghi bằng `chayCoChup` với `dongDaoChuyenNgay(studentId, [lớp cũ, lớp mới])` cộng việc tuyến `quay_lai` mới (`tasks`, `task_history`, `notifications`), gồm cả nhánh có hẹn cũ; rồi `luuGhiDao(loai 'quay_lai.doi_lop', bang 'students')`. Bảng nào phép kiểm báo còn khác thì thêm vào danh sách chụp, không nới phép kiểm. `chayHenQuayLai` (`:341`, máy chạy hẹn) không chụp.
- [ ] **Bước 3 (máy chủ, đảo):** thay dòng `export { hoanTacQuayLai }` bằng hàm bọc: có bản `quay_lai.doi_lop` chưa đảo và đó là lần đổi trạng thái cuối thì kiểm `nhomXuLy`, kiểm 15 phút, `defer_foreign_keys`, `daoLai`, ghi nhật ký `student.resume_undo` (vốn Tạm dừng) hoặc `student.rejoin_undo` (vốn Kết thúc) như `students.ts:900, 678`. Không có thì gọi hàm cũ. `buocTiep.ts:501` gọi thẳng `students.hoanTacQuayLai`: để nguyên.
- [ ] **Bước 4 (web):** bỏ `khongHoanTac` và câu "Không có Hoàn tác tự động…"; `daLuu` nhận `'quay-lai'` như lượt về lớp cũ. Gỡ khoá dịch ở `p7SvLoTrinh.ts:88` nếu không còn ai dùng.
- [ ] **Bước 5:** chạy, đạt; chạy lại `prN224`, `prSvLoTrinh`, `prChuyenLopSuaSai`. Chụp hộp Quay lại học (chọn lớp khác) và toast sau lưu, 1440. Commit.

**Tốc độ + compute 37a:** chỉ lượt quay lại học có đổi lớp thêm câu đọc để chụp. Phép N224-31 có trần `TRAN_QUAY_LAI.ngay` 226 (`tocDoDuong.ts:2491`): đo trước / sau; vượt thì sửa đúng con số đó và ghi lý do cạnh dòng.

# 37b · Tiếng Anh cho GV: câu lỗi phần Vi phạm
### Việc 2: 123 câu lỗi có bản Anh

**Người dùng thấy:** GV để trang tiếng Anh, ghi hoặc xử lý vi phạm mà sai thì nhận câu tiếng Việt, có câu nửa nọ nửa kia ("Select một vi phạm hoặc một lần xử lý…").

**Vì sao sót:** phép quét câu lỗi của GV (`THU_MUC_LOI_GV`, `prEn.tests.ts:646`) không có thư mục `yThuc`.

**Tệp:** tạo `shared/i18n/en/dot37b.ts`, `server/src/tests/prDot37b.tests.ts` · thêm một dòng nạp ở `shared/i18n/en.ts`. Chỉ đọc `server/src/yThuc/`: `xuLy.ts` 81 câu (vd `:121, 147, 154, 311, 1024, 1616, 1781, 1927, 2036–2045`), `traLai.ts` 18 (`:48–272, 432–440`), `tinhHinh.ts` 17 (`:54–271`), `deNghiBo.ts` 5 (`:42, 52, 144, 148, 151`), `access.ts` 2 (`:171, 192`).
- [ ] **Bước 1:** phép kiểm đỏ: `await napTuDienEn()` trước, rồi đọc nguồn năm tệp trên bằng đúng cách `loiMayChuGv` (`prEn.tests.ts:648`) đang quét, thay `{biến}` bằng `7`, và đòi `dichMau('en', câu)` không còn chữ Việt có dấu. In danh sách còn thiếu (lúc đầu 123). Đổi chữ ở `yThuc` về sau (35b, 35c) mà thiếu bản Anh thì phép này đỏ: đúng ý.
- [ ] **Bước 2:** viết bản Anh. Khoá là nguyên câu Việt, chỗ có biến ghi `{tên}`. Dùng từ đang có trong từ điển cho cùng khái niệm (`grep` ở `shared/i18n/en/yThuc*.ts`: vi phạm, xử lý, trả lại, đề nghị bỏ, PH). Câu ngắn, nói lý do và bước tiếp như câu Việt, không dịch thêm.
- [ ] **Bước 3:** chạy `prDot37b` và `prEn`: khoá đã có ở mô-đun khác thì bản Anh phải giống hệt (phép EN-TRUNG). Mở app tiếng Anh vai GVCN, gây ba lỗi ở hộp Ghi vi phạm và Xử lý, chụp. Commit.

**Tốc độ + compute 37b:** máy chủ không đổi. Ghi dung lượng gói từ điển trước / sau (chỉ tải khi trang tiếng Anh).

# 37c · Lưu xong Hoàn tác được
### Việc 3: Gia hạn và Bỏ gia hạn sau thi

**Người dùng thấy:** việc Chọn bước tiếp › bấm ngày hạn › Lưu hoặc Bỏ gia hạn: toast chỉ báo xong, không có Hoàn tác. Bỏ gia hạn nhầm là mất hạn, giờ, lý do.

**Tệp:** `server/src/loTrinh/thiThat.ts:352–400` (`datHanSauThi`) · `web/src/modules/students/HopGiaHan.tsx` (hàm `gui`) · tạo `server/src/tests/prDot37c.tests.ts`. `routes/index.ts:2509` đã truyền nguyên thân gửi lên: không sửa.
- [ ] **Bước 1:** phép kiểm đỏ, mẫu ở `prOv13q.tests.ts` (Q13-4):
```ts
// Gia hạn (có giờ, lý do) → Hoàn tác: learning_cycles, viec_buoc_tiep, viec_han_gio, viec_han_lan, journey_events y như trước
// Gia hạn lần hai → Hoàn tác về hạn lần một, số lần về 1. Bỏ gia hạn → Hoàn tác: hạn, giờ, lý do trở lại, kể cả hạn cũ đã qua
// Việc đang có hạn đặt tay (han_chon) → Hoàn tác trả lại hạn đặt tay
// Có người gia hạn tiếp → Hoàn tác lần trước 409. Không đủ quyền gia hạn → 403. `dao` của lộ trình khác → 404
// Lưu không đổi gì → không có `dao`, web không mời Hoàn tác
```
- [ ] **Bước 2 (máy chủ):** bọc phần `tx` bằng `chupKhac` (`ghiDao.ts:139`): `learning_cycles` và `viec_buoc_tiep` theo `id` (`sua`), `viec_han_gio` theo `loai = 'buoc_tiep' AND ref_id` (`ca`), `viec_han_lan` theo `loai, viec_id` (`ca`), `journey_events` theo `cycle_id` (`ca`); `luuGhiDao` rồi trả thêm `dao`. Thân gửi `{ hoanTac: dao }` thì sau các kiểm quyền sẵn có đi `daoLai`, ghi nhật ký `cycle.han_sau_thi` có `_hoan: true`, bỏ các kiểm về hạn mới.
- [ ] **Bước 3 (web):** có `dao` thì `toast.hoanTac(…)` gọi lại chính đường đó, làm mới đúng các khoá đang làm mới. Không có thì giữ toast cũ. Commit.

### Việc 4: S Ex, Thêm và Lưu có Hoàn tác
**Người dùng thấy:** ở ô S Ex, Xoá có Hoàn tác, Thêm và Lưu thì không.

**Tệp:** `web/src/modules/test/keHoach/HopSEx.tsx:39–57` (`luu`), mẫu ngay dưới ở `:59–64` (Xoá). Máy chủ `cham/sExpert.ts`: không sửa.
- [ ] **Bước 1:** Thêm: giữ `id` máy trả, Hoàn tác = `DELETE /s-expert/:id`. Lưu: Hoàn tác = `PUT` lại **đúng các ô vừa gửi** với giá trị cũ của `dong` (ngày cũ; lượt cũ không có ngày thì gửi tuần cũ; điểm, nhận xét). Máy tự dời tuần theo điểm (`r.tuan`): người không sửa được lịch thì chỉ trả điểm, nhận xét. Máy từ chối thì hiện lý do máy trả.
- [ ] **Bước 2:** phép kiểm gọi thẳng máy chủ đúng thân web gửi: thêm rồi Hoàn tác còn 0 lượt; sửa điểm + ngày rồi Hoàn tác về đúng ngày, tuần, điểm, nhận xét. Chạy lại `prSvSExpert`, `sexHang`. Ghi vào bàn giao: sau Hoàn tác, người chấm là người vừa bấm. Commit.

### Việc 5: Thông tin tài khoản và Hồ sơ cá nhân có Hoàn tác
**Người dùng thấy:** Quản trị › Tài khoản › Sửa thông tin, và Hồ sơ cá nhân: lưu xong chỉ báo xong. Gõ nhầm email đăng nhập là người đó không vào được.

**Tệp:** `web/src/modules/platform/AccountsAdmin.tsx:791–807` (`SuaThongTinPanel.save`) · `ProfilePage.tsx:~95–107` (`save`). Máy chủ (`platform/accounts.ts:600, 673`) không sửa: trường không gửi thì giữ nguyên.
- [ ] **Bước 1:** Hoàn tác = `PATCH` lại **chỉ ô đã đổi** với giá trị lúc mở (`goc`, `data`). Đổi email thì gửi kèm `extraEmails` cũ. Kỹ năng chỉ gửi khi `suaKyNang` và có đổi. Hồ sơ cá nhân: Hoàn tác xong không xoá chữ người dùng đang gõ thêm (cùng cách `daGui` đang làm).
- [ ] **Bước 2:** phép kiểm: đổi email + số, người khác đổi chức danh, Hoàn tác → email, số về cũ, chức danh giữ. Số cũ sai định dạng → 400 có lý do, toast lỗi. Chạy lại `prQtTk`, `prDot22a`. Commit.

### Việc 6: Bấm Hoàn tác ở toast không đóng hộp chuông
**Người dùng thấy:** chuông › "Đã xem hết" › bấm Hoàn tác trên toast: tin chưa đọc trở lại nhưng hộp chuông đóng mất.

**Tệp:** `web/src/ui/useBamNgoai.ts:19` · `Toast.tsx:132` (`.vung-toast`, chỉ đọc) · `web/src/modules/platform/HopChuong.tsx:~137` (chỉ đọc)
- [ ] **Bước 1:** thêm `.vung-toast` vào bộ chọn ở dòng 19: `closest?.('[data-noi-tren], .vung-toast')`. Khoảng 20 hộp dùng chung hàm này, bấm toast đều không phải "bấm ra ngoài".
- [ ] **Bước 2:** phép kiểm đọc nguồn dòng đó. Mở app: chuông › Đã xem hết › Hoàn tác, hộp còn mở, tin trở lại; bấm ra nền thì hộp vẫn đóng. Chụp toast của Việc 3, 4, 5 và hộp chuông, 1440. Commit.

**Tốc độ + compute 37c:** `PUT /cycles/:id/han-sau-thi` thêm câu đọc để so trước | sau (năm nhóm dòng nhỏ, theo khoá) và một câu ghi: dán số đo. S Ex, tài khoản, chuông: 0 câu thêm lúc lưu, Hoàn tác là một lượt gọi thường.

# 37d · Tiếng Anh cho GV, phần còn lại; log check
### Việc 7: Nút "Vẫn dời vào tuần này" hiện cả ở tiếng Anh

**Người dùng thấy:** GV để trang tiếng Anh, dời một kỹ năng MT sang tuần cách lượt khác đúng một tuần. Tiếng Việt: máy hỏi lại, nút thành "Vẫn dời vào tuần này", bấm lần nữa là lưu. Tiếng Anh: chỉ hiện dòng lỗi, bấm Lưu bao nhiêu lần cũng không dời được.

**Vì sao:** `web/src/modules/fasttrack/HopThaoTacMt.tsx:167` dò chữ `/Xác nhận lại/` trong câu lỗi, mà câu đó đã dịch thành "… Confirm again if you still want this week." (khoá ở `shared/i18n/en/b.ts:1520`, máy chủ gửi ở `skillSchedule.ts:1158`).
- [ ] **Bước 1:** phép kiểm đỏ ở `prDot37d.tests.ts`: `HopThaoTacMt.tsx` không còn dò chữ Việt cố định trong `e.message`; và bản Anh của khoá đó (biến `x` bất kỳ) chứa đúng phần chữ mà web dò.
- [ ] **Bước 2:** dò bằng chính câu của trang: `e.message.includes(t('{x} Xác nhận lại nếu vẫn muốn xếp vào tuần này.', { x: '' }).trim())`. Không sửa gì khác trong tệp này. Mở app hai tiếng, thử đúng tình huống trên, chụp hộp ở tiếng Anh sau lần bấm một. Commit.

Biết mà không sửa: phần đầu câu ở hộp này ("Chỉ cách MT2 đúng một tuần.") vẫn tiếng Việt vì biến không dịch theo mẫu (`giaTri`, `shared/i18n/index.ts`). Ghi vào bàn giao.

### Việc 8: 38 câu lỗi còn lại của màn GV
**Vì sao sót:** câu ghép bằng `+` hoặc nằm trong phép chọn `a ? b : c`, phép quét của `prEn` không bắt được.

**Tệp:** tạo `shared/i18n/en/dot37d.ts` · một dòng nạp ở `en.ts` · `prDot37d.tests.ts`. Các tệp dưới đây chỉ đọc (đường dẫn tính từ `server/src/`):

| Tệp | Dòng |
|---|---|
| `cases/cases.ts` | 455 · 729 và 853 (cùng câu) · 1167 · 2340 · 4584 |
| `cases/taoPa.ts`, `chonPa.ts` | 29 · 53 |
| `routes/index.ts` | 244 (hai câu) · 799 · 1252 · 1294 · 1520 |
| `fasttrack/attempts.ts`, `cycles.ts` | 2926 · 596 |
| `fasttrack/skillSchedule.ts` | 842 · 847 và 861 (cùng câu) · 856 (851, 865 đã có bản Anh) |
| `worklist/mgmttasks.ts` | 1444 · 1448 · 1620 · 1822 (vế đầu) |
| `worklist/meeting.ts` | 301 · 306 · 538 · 642 |
| `worklist/giaoViec.ts`, `hoanThanh.ts` | 1674, 1675, 2358 · 62, 73, 75 |
| `worklist/khanDong.ts`, `theoDoiViec.ts`, `tuyenLe.ts`, `doiNguoiCham.ts`, `mywork.ts` | 46 · 226 (vế đầu) · 28 · 37 · 2765 |
| `normal/cuoiKhoa.ts` | 751 |
- [ ] **Bước 1:** phép kiểm đỏ theo **danh sách câu mẫu** chép trọn từ các dòng trên, biến thay bằng giá trị thật ("MT2", "W2 OCT", "Speaking"): `await napTuDienEn()`, rồi `dichMau('en', câu)` không còn chữ Việt có dấu, trừ phần là chữ người gõ. Không quét nguồn: các tệp đó đang do đợt khác sửa.
- [ ] **Bước 2:** viết bản Anh, khoá là TRỌN câu sau khi ghép, chỗ có biến ghi `{tên}`. Câu nào ở dòng đó đã đổi chữ trên main thì lấy chữ mới. Câu thấy chỉ Head, TVV, Quản trị gặp thì bỏ, ghi vào bàn giao.
- [ ] **Bước 3:** chạy `prDot37d`, `prEn`, đạt. Commit.

### Việc 9: Log check trên Linux đủ dòng cuối
**Thấy ở đâu:** trên cloud, `npm run check` thiếu phần cuối log của bộ phép kiểm (tổng số phép, dòng `NỬA …`), phải chạy lại để đọc kết quả (`docs/pta/ban-giao-pta.md:52`).

**Vì sao:** `server/src/tests/chayNhom.ts:154` gọi `process.exit` ngay sau `console.log`; đầu ra là ống nên chữ chưa kịp đi hết.
- [ ] **Bước 1:** đợi ghi xong rồi mới thoát: `process.stdout.write('', () => process.exit(loi.length === 0 ? 0 : 1));`. Mã thoát giữ nguyên.
- [ ] **Bước 2:** chạy `npm run check` của phần này qua ống (`… | tail -40`), dòng `NỬA …` và `CHECK ĐẠT` đều có. Cùng kiểu ở `run.ts:10683, 10690`, `sqld.run.ts:176`, `tocDo.run.ts:3153`: không sửa, ghi vào bàn giao. Commit.

**Tốc độ + compute 37d:** máy chủ không đổi. Ghi dung lượng gói từ điển trước / sau.

## Câu K19 mỗi PR phải trả lời (`docs/pta/cau-hoi-logic.md`)
| Phần | Câu | Phép kiểm bắt buộc |
|---|---|---|
| 37a | E1, E5, F1–F3, G1–G4, H1 | Việc 1 bước 1 |
| 37b | F2 | Việc 2 bước 1 |
| 37c | E1, E5, F2, F3, H1, H3 | Việc 3 bước 1; Việc 4, 5, 6 bước 2 |
| 37d | F1, F2 | Việc 7 bước 1; Việc 8 bước 1 |

## PTA làm khi nhận PR
- 37a: thử trên bản chép `mig.sqlite` (chép ra scratchpad): một HV Tạm dừng và một HV Kết thúc học, quay lại sang lớp khác rồi Hoàn tác, so mọi bảng. `/code-review high` (trạng thái, Hoàn tác).
- 37c: `/code-review high` cho Việc 3. Việc 4, 5, 6 đọc diff là đủ.
- 37b, 37d: đọc bản Anh một lượt, soát từ dùng cho cùng khái niệm. PR nào vào sau 35b, 35c thì phép 37b có thể đỏ vì câu mới: thêm bản Anh, không nới phép.
- 37d Việc 7: `HopThaoTacMt.tsx` thuộc màn Test sẽ dựng lại theo v75. Gộp 37d trước khi giao phần đó.
- Hoàn tác mới ở 37a, 37c: thêm vào danh sách bấm thử cuối (K13).
