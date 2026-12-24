# GVCN chọn bước phối hợp SOS rồi tuyến mới mở (N434, cách B)

**Mục tiêu:** SOS vừa chốt thì chỉ GVCN có việc "Chọn bước SOS". Bấm "Mở tuyến": bước còn tích chạy ngay; bước bỏ tích phải có lý do, đứng chờ Head / GĐCN duyệt.

**Trạng thái:** chủ SP chọn cách B 24/12 18:31. Kế hoạch xong. **Chủ SP cho chạy 24/12 18:57.** N430 (hạn BPXL) đã vào main. Không chờ N427 (hạng mục): chỉ trùng `tests/run.ts` và `routes/index.ts`. Trước Việc 5 và trước check cuối thì gộp `origin/main` mới nhất vào nhánh (merge commit). Một nhánh, một PR.

**Cách làm:** thêm một dòng "chọn bước" vào chính bảng `sos_coordination_actions`, dựng lại phần chọn của N160 (đã viết 08/12 rồi gỡ), thêm một loại thẻ Chờ duyệt theo mẫu `bo_phoi_hop`. Không migrate, không đổi view / trigger.

## Đọc trước

1. `CLAUDE.md` (K1–K30), sổ tay `docs/pta/so-tay.md` nhóm A, B, D, E.
2. `thiet-ke.md` cùng thư mục (luật ở mục 4, ca hiếm ở mục 5) và khung `thiet-ke/v70/chon-buoc-sos.html`: dựng theo ô **1, 2, 3B, 4**. Ô 3A và 5 là cách A, không làm.
3. `grep -nE "^\| N(78|91|160|165|170|179|331|334|374|409|430|434) " plan.md | cut -c1-1500`
4. Code cũ: `git show 4204c04b7`, `git show a9fb5a9e7`, lý do gỡ `git show 3aebba0ce --stat`, ghi chú `docs/superpowers/specs/2026-12-09-lam-not/ban-giao-sos-chon-phoi-hop.md` mục 1–3.

Số dòng trong tệp này lấy ở main `48b8287d3`. Main đã đi tiếp: **tìm theo tên hàm**.

## Phiên

- Nhánh `claude/chon-buoc-sos` từ `origin/main` mới nhất. Opus 5.6 · effort high. Phương án B: Sonnet 5.6 · effort high.
- Mỗi việc dưới đây một commit, làm đúng thứ tự.
- Không nhắn được PTA Plan. Chỗ không rõ: chọn cách ít đổi nhất, ghi vào `ban-giao-chon-buoc-sos.md` mục "Chờ PTA", làm tiếp.
- Skill: `karpathy-guidelines`; `ponytail` full cho máy chủ, lite cho giao diện; `thiet-ke` (khung đã duyệt nên đi từ bước 5).

## Quyết định đã chốt (đừng chọn lại)

| # | Chốt |
|---|---|
| Q1 | Dòng chọn có `kind = 'chon_buoc_sos'`, `preset = 1`, **không** nằm trong `COORDINATION_KINDS`. Không dùng lại tên cũ `chon_phoi_hop`: `migrate/prN170.ts` xoá dòng tên đó. |
| Q2 | "Đã chọn" là điều suy ra, không thêm cột: lượt đó có ít nhất một dòng `preset = 1` khác `chon_buoc_sos`. Lượt có dòng bước mà không có dòng chọn = lượt cũ, giữ nguyên như nay. |
| Q3 | Tích hết: dòng chọn `done` ngay. Có bỏ: dòng chọn giữ `pending` tới khi thẻ đóng, để việc chính không tự khép trong lúc chờ Head. Khi đã chọn, dòng chọn không là việc, không có hạn, không quá hạn, không vào số đếm ở bất kì đâu. |
| Q4 | Bước bị bỏ: sinh dòng `removed`, `remove_reason_code = 'cho_duyet_bo'` (mã mới trong `COORDINATION_REMOVE_REASONS`, nhãn "Chờ duyệt bỏ"), `remove_reason_text` = chữ GVCN gõ. Vì không `pending` nên TVV, BPXL, CX, GĐCN không có việc và không có tin. |
| Q5 | Một thẻ mỗi lượt: loại `bo_buoc_sos`, đối tượng = dòng chọn (`DOI_TUONG_BO`), `du_lieu = { attemptId, buoc: [{ id, ten, lyDo }] }`, hạn duyệt 3 ngày. Duyệt hoặc từ chối cả thẻ. |
| Q6 | Duyệt, hoặc quá 3 ngày (N334): bước đổi sang `other` + chữ lý do, `removed_by` = người duyệt (máy: trống); Khôi phục được như bỏ thường. |
| Q7 | Từ chối, hoặc GVCN Rút lại: bước thành `pending`, `created_at` = lúc đó (nên hạn 5 ngày tính từ lúc đó), rồi `dongBoViecTvv(id, null)` sinh việc con. |
| Q8 | Người có `request.approve` với HV đó (`boThang`): bỏ bước cũng phải gõ lý do nhưng không cần thẻ; bước vào thẳng trạng thái của Q6. |
| Q9 | Thi thật trong 21 ngày: Meeting CX/GĐCN bỏ tích sẵn, hiện chữ "Thi thật trong 21 ngày", không cần lý do, không vào thẻ; dòng sinh ra giữ `LY_DO_THI_GAN` như nay. GVCN tích lại được. |
| Q10 | Hạn việc chọn = ngày SOS chốt + 1. Hàm đêm chạy sau hạn (hôm nay > hạn) mà chưa chọn: máy mở đủ bước, người làm = hệ thống, có lịch sử. SOS chốt 24/12 → hạn 25/12 → máy mở rạng sáng 26/12. |
| Q11 | Hạn từng bước do `hanPhoiHop` tính từ `created_at` lúc mở. Ngày in trong khung chỉ là ví dụ. Hạn hai phần Meeting theo N430. |
| Q12 | Lý do: ô gõ tay, bắt buộc, ≥ 3 chữ cái, tối đa `TRAN_CHU_DAI`; máy chủ kiểm lại. Hộp `FormBo` đã đổi thành gõ tay ở Đợt 27; dùng chung hàm kiểm chữ nếu Đợt 27 đã vào main. |

## Dễ vấp nhất

1. **`MIN(created_at)` làm mốc hạn việc chính** ở ba chỗ: `sosCha.ts` `chaCuaLuot` (~201), `dongChaCongViec` (~571), `cases/hanChuyenLop.ts` (~129). Phải bỏ dòng chọn và dòng `cho_duyet_bo`, nếu không hạn việc chính lùi về ngày SOS chốt.
2. **`dongViecLuotCu` (N331)** phải vẫn chạy khi SOS mới chỉ sinh dòng chọn. Điều kiện nay: `!existing.length && added`.
3. **`CON_MO` / `v_sos_cha_dem` / trigger** không đổi chữ nào: phép kiểm `prN273e` so khớp với `schema.sql`. Q3 dựa vào việc `CON_MO` đếm mọi dòng `pending`.
4. **Đồng bộ lại khi sửa điểm:** đã chọn thì `syncSosCoordination` chạy như nay (mức tăng → thêm bước mới, chạy ngay). Chưa chọn thì không sinh bước, chỉ giữ dòng chọn. Hết SOS khi chưa chọn → dòng chọn `system_sos_changed`; SOS trở lại → hồi. Bước `cho_duyet_bo` không còn trong bảng mới → bỏ khỏi thẻ; thẻ hết bước thì tự đóng.
5. **Vòng nhập:** `phoiHop.ts` ↔ `duyet/yeuCau.ts`. Đặt nghiệp vụ ở tệp mới `yThuc/chonBuocSos.ts`, cùng kiểu `deNghiBo.ts`.
6. **Bấm hai lần / hai người cùng mở:** so-và-đổi trên `updated_at` của dòng chọn, trật thì 409 và không sinh trùng (`uq_sca_attempt_kind`).
7. **`duyet/yeuCau.ts`** rẽ riêng theo `'bo_phoi_hop'` ở ba chỗ (đường mở hồ sơ ~148, tin ~209, ~212); `sosCha.ts` ~422 và `tuyen.ts` ~488 cũng vậy. Loại mới phải đi cùng.
8. **Seed và phép kiểm cũ** chờ việc con sinh ngay khi lưu điểm. Dùng lại cờ `TU_CHON` của N160 cho seed và bộ kiểm cũ; không sửa hàng loạt ca cũ. Cờ không được bật ở máy chủ thật (có phép kiểm).

## Tốc độ + compute

- Lưu điểm làm SOS chốt: số câu giảm (N160 đo 29 còn 9). Lưu điểm không ra SOS: không thêm câu.
- `/my-work` GVCN: giữ trần đang có; trạng thái "đã chọn" đọc trong câu đang có, không thêm câu theo từng HV.
- Trần mới ở `server/src/tests/tocDoDuong.ts`: `GET …/chon` 11 câu, `POST …/chon` 36 câu (số của N160), cộng phần thẻ duyệt đo thật rồi ghi.
- Hàm đêm: một câu lọc theo chi nhánh; chỉ mở từng lượt khi có.

---

## Việc 1 · SOS chốt chỉ sinh việc chọn

**Tệp:** `shared/domain/sos.ts` · `server/src/yThuc/phoiHop.ts` · `sosCha.ts` · `cases/hanChuyenLop.ts` · `server/src/seed/seed.ts`, `seed/run.ts` · phép kiểm mới `server/src/tests/prN434.tests.ts`, đăng ký ở `tests/run.ts`.

**Cho việc sau dùng:**
- `KIND_CHON_BUOC = 'chon_buoc_sos'`, `laChonBuoc(kind: string): boolean`, `HAN_CHON_BUOC_NGAY = 1`, mã `cho_duyet_bo` (`shared/domain/sos.ts`). `tenViec('chon_buoc_sos')` = "Chọn bước phối hợp".
- `daChonBuoc(rows): boolean` theo Q2.
- `sinhBuoc(attempt, sosLevel, { bo }: { bo: Map<string, { code: string; text: string | null }> }): number[]` tách từ thân `syncSosCoordination`: sinh dòng, việc TVV, phần Meeting; trả id dòng chạy ngay.

- [ ] Viết phép kiểm, chạy thấy đỏ:
  - `N434-1a` SOS chốt → đúng một dòng `chon_buoc_sos` `pending`; 0 dòng `viec_bao_ph`, 0 dòng `meeting_phan`; TVV, BPXL, CX, GĐCN không thêm dòng ở `/my-work`, không thêm tin.
  - `N434-1b` MT trước còn việc SOS mở, MT mới SOS → việc cũ khép "Thay bởi MTn" ngay lúc sinh dòng chọn.
  - `N434-1c` sửa điểm hết SOS → dòng chọn `system_sos_changed`; SOS trở lại → `pending`.
  - `N434-1d` lượt đã có việc con từ trước: chạy đồng bộ lại, mọi dòng giữ nguyên từng cột.
  - `N434-1e` đã chọn, mức SOS tăng → bước mới thêm và chạy ngay, không hỏi lại.
- [ ] Làm, chạy lại thấy xanh. Commit.

## Việc 2 · Mở tuyến và Hoàn tác

**Tệp:** mới `server/src/yThuc/chonBuocSos.ts` · `server/src/routes/index.ts` · `shared/domain/sos.ts` (kiểu trả về).

**Đường:**
- `GET /phoi-hop-sos/:id/chon` → `{ updatedAt, buoc: [{ kind, ten, nguoi, tich, thiGan }], duocChon, boThang }` (`:id` = dòng chọn).
- `POST /phoi-hop-sos/:id/chon` `{ updatedAt, bo: [{ kind, lyDo }] }`.
- `POST /phoi-hop-sos/:id/chon/hoan-tac` trong 60 giây (+10 giây mạng): xoá đúng dòng vừa sinh, việc con, phần Meeting, tin, người theo dõi mặc định; rút thẻ; dòng chọn về `pending`. Ai đã ghi vào việc vừa sinh, hoặc dòng đã đổi → 409 "Việc đã có người làm. Khôi phục hoặc đề nghị bỏ từng bước."
- Quyền: `requireLam` như N160 (người được giao · GVCN lúc hạn · `discipline.manage`). Ngoài quyền 403.
- Dòng chọn không Hoàn thành / Bỏ / Mở lại / đổi hạn được bằng đường chung (`chanChon` của N160).

- [ ] Phép kiểm:
  - `N434-2a` tích hết → đủ bước theo mức SOS, hạn mỗi bước = `hanPhoiHop` từ lúc bấm, dòng chọn `done`, không có thẻ, người làm từng bước có tin.
  - `N434-2b` bỏ một → hai bước chạy ngay; bước bỏ `removed` + `cho_duyet_bo` + chữ lý do; người làm bước đó 0 việc, 0 tin; một thẻ chờ; dòng chọn còn `pending`.
  - `N434-2c` thiếu lý do, lý do "ab", lý do toàn dấu cách, `kind` lạ, `kind` lặp → 400, không ghi gì.
  - `N434-2d` gửi hai lần cùng `updatedAt` → lần hai 409, không trùng dòng.
  - `N434-2e` Head tự chọn, bỏ một → không thẻ, bước `other` + chữ.
  - `N434-2f` GV bộ môn, GVCN lớp khác, Head chi nhánh khác → 403.
  - `N434-2g` Hoàn tác → mọi bảng về đúng như trước khi bấm (bỏ qua dấu người / giờ); TVV đã ghi → 409, không đổi gì.
  - `N434-2h` thi thật trong 21 ngày → Meeting CX bỏ tích sẵn, mở được không cần lý do, không vào thẻ; tích lại thì sinh `pending`.
  - `N434-2i` hạn việc chính tính từ lúc mở tuyến, không từ ngày SOS chốt.
- [ ] Làm, xanh, commit.

## Việc 3 · Thẻ duyệt

**Tệp:** `shared/domain/yeuCauDuyet.ts` (`LOAI_YEU_CAU` thêm cuối; `LOAI_YC_META.bo_buoc_sos` = `{ phanLoai: 'cong-viec', nhan: 'Bỏ bước SOS', kieuNut: 'duyet-tu-choi', hanNgay: 3, hangLoat: false }`) · `server/src/duyet/loaiYeuCau.ts` (mẫu `bo_phoi_hop`) · `duyet/yeuCau.ts` · `yThuc/chonBuocSos.ts` · `sosCha.ts` ~422.

- Định nghĩa đủ `khiDuyet`, `tuDuyetKhiHet: []`, `khiTuChoi`, `khiRut`, `khiHuy`, `hoanTacRut`, `chet`, `moTa` theo Q5–Q7.
- `moTa`: tiêu đề "Bỏ {tên bước, tên bước}"; mỗi bước một dòng kèm lý do; `mo` = tuyến của lượt.
- Bất kì cách nào thẻ đóng thì dòng chọn `done`, rồi `xetTuXongSos` chạy (bỏ hết bước + duyệt → việc chính khép).
- Khôi phục một bước `cho_duyet_bo` khi thẻ còn chờ = lấy bước đó ra khỏi thẻ, chạy như Q7; thẻ hết bước thì đóng.
- Lượt bị huỷ, HV vào Lưu trữ, kết thúc lộ trình: thẻ tự đóng, bước giữ `removed` với lý do hệ thống đang có, **không** chạy lại.

- [ ] Phép kiểm:
  - `N434-3a` duyệt → `other` + chữ, `removed_by` = Head; GVCN có tin; Khôi phục được.
  - `N434-3b` từ chối → `pending`, hạn từ lúc từ chối, việc con sinh, người làm có tin, GVCN có tin.
  - `N434-3c` Rút lại → như từ chối, không gửi tin "từ chối". Hoàn tác Rút → về chờ duyệt, việc vừa sinh mất.
  - `N434-3d` Head quá 3 ngày → theo GVCN, đúng một lần.
  - `N434-3e` Huỷ quyết định Duyệt và Từ chối → về đúng lúc chờ; bước đã có người ghi thì từ chối huỷ kèm lý do.
  - `N434-3f` bỏ hết ba bước: chưa duyệt thì việc chính còn mở; duyệt xong việc chính khép.
  - `N434-3g` hai bước còn tích xong trước khi Head trả lời: việc chính còn mở; từ chối → bước chạy; duyệt → khép.
  - `N434-3h` huỷ lượt, Lưu trữ khi thẻ đang chờ → thẻ đóng, không sinh việc.
  - `N434-3i` Head chi nhánh khác không thấy, không duyệt được.
- [ ] Làm, xanh, commit.

## Việc 4 · Chống kẹt: máy mở sau hạn

**Tệp:** `yThuc/chonBuocSos.ts` thêm `moBuocQuaHan(branchId: number, homNay: string): number` · `server/src/ops/doiChieuSo.ts`: gọi ngay sau `nhacNhoDem`, trước `ghiSoViecChiNhanh`, try / catch riêng cùng mẫu.

- [ ] Phép kiểm:
  - `N434-4a` hôm nay = hạn → chưa mở; hôm nay > hạn → mở đủ bước (trừ Q9), lịch sử ghi "Máy mở đủ bước", GVCN có một tin.
  - `N434-4b` chạy đêm hai lần → không trùng.
  - `N434-4c` lớp chưa có GVCN → vẫn mở.
  - `N434-4d` một lượt lỗi không chặn lượt khác và không chặn sổ việc.
- [ ] Làm, xanh, commit.

## Việc 5 · Các nơi đọc

**Tệp:** `server/src/mywork.ts` (~1890) · `yThuc/tuyen.ts` (`dungPhoiHop`, `THU_TU_VIEC`, `demBuocSos`) · Tổng quan, chuông, Đang theo dõi, Đã hoàn thành: chỉ sửa nơi phép kiểm chỉ ra.

- Chưa chọn: GVCN thấy một dòng "Chọn bước SOS · MTn" hạn 1 ngày; cùng lớp nhiều HV thì một dòng "n HV", mở ra từng HV (N409). Người khác không thấy dòng nào.
- Đã chọn: dòng việc chính SOS như nay. Tuyến có bước đầu "Chọn bước phối hợp · {người} · 2/3 bước · {ngày}" (máy mở thì người = "Máy"); bước chờ duyệt hiện "Tạm dừng · Chờ Head duyệt bỏ · hết {ngày} · {lý do}" + Rút lại; "Xong n/m" không đếm bước chọn và bước bị bỏ.

- [ ] Phép kiểm:
  - `N434-5a` số việc ở tab = Tổng quan = chuông cho GVCN ở ba lúc: chưa chọn, chờ duyệt, đã duyệt.
  - `N434-5b` GVCN mới sau khi đổi GVCN thấy việc chọn; người cũ không.
  - `N434-5c` HV chuyển lớp khi chưa chọn → theo GVCN lớp mới, như việc chính.
  - `N434-5d` hồ sơ HV, bảng Phối hợp SOS, báo cáo `phoi-hop-*` không hiện dòng chọn như một bước.
  - `N434-5e` `/my-work` GVCN không vượt trần cũ.
- [ ] Làm, xanh, commit.

## Việc 6 · Giao diện

**Tệp:** `web/src/congViec/PanelViec.tsx` (`PanelViecChinhSos`) · `web/src/yThuc/KhoiTuyen.tsx` · thẻ ở Chờ duyệt · chữ EN `shared/i18n/en/n434.ts` (đăng ký ở `en.ts`) · nút "?": `shared/huongDan/gv.ts` mục `phoi-hop-sos`, `ql.ts` mục `phoi-hop-sos`, `bpxl.ts` dòng 34–36, `cx.ts` dòng 41 (việc đến sau khi GVCN mở tuyến).

- Panel lúc chưa chọn theo ô 1: khối Tuyến đứng trên Case & phương án, mỗi bước một ô tích; không có Hoàn thành, Kết quả, "+ Việc con". Nút chính **"Mở tuyến"** cả khi tích hết lẫn khi có bỏ. Bỏ tích thì ô "Lý do" mở ngay dưới dòng, con trỏ vào sẵn; tích lại thì ô đóng, chữ còn nhớ trong lần mở panel đó. Thiếu lý do thì nút tắt.
- Bấm xong panel tại chỗ thành ô 3B, "✓ Đã mở · Hoàn tác".
- Lưu lỗi hoặc 409: giữ nguyên ô tích và chữ đang gõ, tải lại danh sách bước, báo câu của máy chủ.
- Head mở cùng panel thấy cùng khối (Q8). Người chỉ xem thấy ô tích tắt.
- Thẻ ở Chờ duyệt theo ô 4, dùng khung thẻ sẵn có.
- Bàn phím: Tab tới từng ô tích, Space đổi, thấy viền.

- [ ] Làm; `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa; mở màn một lần để chụp và soi (K13).
- [ ] Ảnh cả màn 1440, sáng và tối: chưa chọn · đang gõ lý do · đã mở có bước chờ duyệt · thẻ Chờ duyệt · Đã duyệt · dòng "n HV" ở Công việc. Ảnh cặp khung | web cho ô 1, 2, 3B, 4. Dữ liệu demo, không commit.
- [ ] Commit.

## Xong là gì

1. Mọi phép `N434-…` đạt.
2. (24/12 20:02) Đợt 27 đã vào main (#3439). Gộp sẽ vướng `yThuc/phoiHop.ts`, `tests/run.ts`, `shared/i18n/en.ts`: giữ cả hai bên; ô lý do dùng chung `web/src/ui/OLyDoBo.tsx` và hàm kiểm chữ của Đợt 27. Gộp `origin/main` mới nhất rồi check đầy đủ trên chính máy cloud: `npm ci` → `npm i --no-save --ignore-scripts @sqld/linux-x64` → `npm run check`, log ra tệp. Đạt = EXIT 0, mọi kiem-* xanh, không có dòng "SQLD: BỎ QUA".
3. PR nháp vào `main`, tên "GVCN chọn bước phối hợp SOS rồi tuyến mới mở (N434)". Mô tả có: bảng truy vết khung → thành phần → ảnh · bảng `mã câu | trả lời | phép kiểm` theo `docs/pta/cau-hoi-logic.md` (K19) · số câu trước / sau của lưu điểm, `/my-work`, hai đường mới · kết quả máy kiểm · chú thích `ponytail:` · mục "Để bấm thử cuối" (GVCN, Head, GĐCN, TVV, BPXL, CX).
4. `ban-giao-chon-buoc-sos.md` và `khop-khac.md` cùng thư mục.
5. PTA thử tiếp trên bản chép dữ liệu thật: tuyến đang mở không đổi một dòng.

**Không:** gộp PR, deploy, chạm dữ liệu thật, đổi `CLAUDE.md` / `DESIGN.md` / `plan.md`, đổi mức SOS, đổi Case / phương án.
