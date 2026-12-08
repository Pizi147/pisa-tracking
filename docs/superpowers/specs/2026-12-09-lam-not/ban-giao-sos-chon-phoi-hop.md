# Bàn giao S9 `sos-chon-phoi-hop` — N160 "Chọn phối hợp" → **N170 bỏ bước chọn** (chủ SP 08/12 tối)

> **Mục 2–3 (N160) đã THAY bằng N170 (mục 5)** — giữ để tra lịch sử. Bản đúng hiện tại: mục 4 + 5.

Session code S9 (Opus 5.5 · high). Điều phối: PTA Plan. Đọc lại tệp này sau compact.

## 1. Hiện trạng đã kiểm (09/12)

- **Sinh việc con SOS** = `syncSosCoordination` (`server/src/yThuc/phoiHop.ts`), gọi từ `refreshOutcome` → `cases/sos.ts` (dòng ~435) MỖI lần điểm lượt Mock FT đổi,
  CHỈ khi lượt đã chốt (`result.chot`, N134; chưa chốt → `return` sớm, Case tạm). Hàm chèn ngay mọi việc trong bảng mốc (`sosCoordinationFor` — `COORDINATION_KINDS` +
  mã cấu hình `viec.mN`) với `preset = 1`, `pending`, `created_at = nowNghiepVu()`; Meeting CX → `moPhanMeeting` (Xếp lịch họp BPXL + Kết quả meeting CX/GĐCN);
  Trao đổi với PH (`talk_family`) → `dongBoViecTvvLuot` (việc TVV `viec_bao_ph`). Mức SOS đổi: thêm việc thiếu, hồi việc hệ thống bỏ (`system_sos_changed`), bỏ việc chờ không còn cần.
- **Phụ thuộc**: Meeting CX/GĐCN → hai phần Meeting (+ Trao đổi với PH sau Meeting nếu cấu hình có bước TVV và lượt không có `talk_family`, C8) · `talk_family` → việc TVV.
  Việc GVCN khác (Trao đổi ngắn với HV, GVCN meeting, Khác) không có bước sau.
- **Việc chính** (`sosCha.ts`) không có bảng bước: TÍNH từ các dòng `sos_coordination_actions` của lượt (`LUOT_CO_VIEC_SONG`, `CON_MO`, `CON_TONG`); hạn mặc định
  = 5 ngày từ `MIN(created_at)` của dòng (`hanSos`); tự xong khi mọi việc con xong / bỏ.
- **Công việc** (`mywork.ts` ~1705): việc GVCN chờ → việc con `phoi_hop_viec:{id}` lồng dưới dòng "SOS · HV" (N139 một dòng). Hạn việc con `hanPhoiHop` (5 ngày N91).
- **Tuyến** (`tuyen.ts dungPhoiHop`): bước = dòng phối hợp (trừ dòng hệ thống bỏ), sắp theo `COORDINATION_KINDS`.
- **"Tự về tạm" N134**: không có đường chạy thường (hết chốt không gỡ gì — `cases/sos.ts`); chỉ migrate một lần `prN134.veTamN134` (bỏ việc `pending preset = 1` chưa ai ghi
  → `system_sos_changed`). Đường bỏ khi mức SOS về 0 / lượt huỷ / Lưu trữ / Kết thúc lộ trình là đường sẵn có cho mọi dòng `pending`.
- **Người giao (L01 SOS)**: Tracking không có trường "người giao" cho việc SOS — GVCN là người giữ bước đầu, không cần lưu thêm.

## 2. Thiết kế (máy chủ)

- Bước GVCN = MỘT dòng `sos_coordination_actions` kind **`chon_phoi_hop`** (`preset = 1`) — không bảng mới, không migrate schema; đi qua sẵn mọi máy móc của việc GVCN
  (Công việc lồng dưới "SOS · HV", badge, hạn 5 ngày = hạn sẵn có của việc GVCN SOS, quá hạn, sổ nghĩa vụ, Tuyến bước đầu, chuông nhắc hạn).
- `syncSosCoordination`: lượt CHƯA có dòng nào (lượt mới) hoặc có dòng `chon_phoi_hop` chưa xong → chỉ đồng bộ dòng `chon_phoi_hop` (SOS hết → bỏ hệ thống; SOS lại → hồi,
  hạn tính lại từ lúc hồi). Lượt đã có việc trước bản này (không có dòng chọn) → như cũ (không áp ngược).
- `POST /phoi-hop-sos/:id/chon { chon: [mã…], updatedAt }` (GVCN / Head / người được giao): danh sách lấy LẠI ở máy chủ (`sosCoordinationFor` theo bản mốc của lượt);
  phương án được chọn → dòng `pending` (hạn từ lúc xác nhận) + bước phụ thuộc (phần Meeting, việc TVV); phương án không chọn → dòng "Đã bỏ" lý do **`khong_chon`**
  (máy không hồi, không phải bước trên Tuyến). Một câu INSERT cho cả lô. Bỏ hết → việc chính tự xong ngay (lịch sử). Lịch sử việc chính: `viec_giao_lan` truong `chon_phoi_hop`.
- `GET /phoi-hop-sos/:id/chon` → danh sách phương án (mã · tên · bước sau) cho khối "Chọn phối hợp".
- "Thêm phương án" sau khi xác nhận = `POST /attempts/:id/phoi-hop-sos` sẵn có: mã đang "không chọn" → hồi dòng đó (hạn mới từ hôm nay, sinh bước phụ thuộc); mã khác → thêm như cũ.
  Trước khi xác nhận: chặn thêm ("Chọn phối hợp trước"). Bỏ một phương án đã sinh việc → đường bỏ / Hoàn tác / Khôi phục sẵn có.
- Dòng `chon_phoi_hop`: không Hoàn thành / bỏ / đưa lại bằng đường việc thường (nói lý do + bước tiếp).
- Hạn việc chính (L03): trước xác nhận = hạn bước chọn; sau = 5 ngày từ ngày xác nhận (= hạn việc con lúc tạo).
- Cờ `TU_CHON` (`phoiHop.ts`): seed + bộ kiểm cũ (`tests/run.ts` bật) → lượt mới như trước N160 (không dòng chọn, việc con ngay) — dữ liệu / phép kiểm cũ không lệch. Máy thật tắt.
- Lượt đã chọn rồi mà mức SOS tăng → việc mới của bảng vẫn tự thêm (P02 như cũ) — nêu PTA nếu chủ SP muốn khác.
- Không làm "Hoàn tác cả lần chọn": đường lui = Khôi phục / Thêm phương án từng cái + bỏ từng việc (nêu PTA).

## 3. Tiến độ

- [x] Đọc hiện trạng
- [x] Máy chủ: `phoiHop.ts` (xemChonPhoiHop · chonPhoiHop · hoiKhongChon · chặn), `sosCha.ts` SOS_LUC, `tuyen.ts` lọc `khong_chon`, route GET/POST `/phoi-hop-sos/:id/chon`, EN `shared/i18n/en/n160.ts`
- [x] Phép kiểm `tests/prN160.tests.ts` 8/8 đạt (+ prN91 đạt) · trần `TRAN_CHON` (GET 11 câu, POST 36 câu đo) · seed mẫu `seed/n160Seed.ts` (chỉ `npm run seed`, 2 lượt chờ chọn — đã thử)
- [x] PTA (2): Hoàn tác ngắn 60 s (`HOAN_TAC_CHON_GIAY`, `POST /phoi-hop-sos/:id/chon/hoan-tac`, ghi_dao `chon_phoi_hop`): TẤT CẢ-hoặc-KHÔNG — xoá việc con / phần Meeting / việc TVV + người theo dõi vừa sinh, bước về chờ (hạn cũ); đã có người đụng / TVV đã ghi lần → 409 giữ nguyên, nói lý do; lịch sử giữ cả `chon_phoi_hop` + `hoan_tac_chon`. Phép kiểm N160-9, N160-10
- [x] Đo: GET chọn 11 · POST chọn 39 (load 1 · quyền 4 · phương án 6 · insert 2 · TVV 7 · Meeting 11 · audit 2 · ghi đảo 6; bỏ view trả về −3) · đồng bộ lúc SOS chốt (lưu điểm) 29 → 9
- PTA duyệt: Hoàn tác tất cả-hoặc-không · `TRAN_CHON` 40 · không sửa giaoViec.ts · mô tả PR có bảng đo trước | sau (POST chọn 36 → 39, lưu điểm 29 → 9, GET 11)
- [ ] Đo Công việc / badge trước | sau (số câu không đổi — chỉ đổi dữ liệu; lấy số từ check)
- Không migrate, không đổi schema → không cần thử mig.sqlite
- Lưu ý PTA: PR máy chủ một mình → web cũ hiện bước chọn như việc thường, bấm Xác nhận ra lỗi 400 → KHÔNG deploy trước PR giao diện
- [x] PR máy chủ #2758 — PTA merge 08/12 (bbbe39788)
- [ ] Giao diện — mockup bộ A DUYỆT 08/12 (#2754): khung i1–i6 `thiet-ke/v35/cong-viec.html`, ghi chú `cong-viec-ghi-chu.md` mục 5. Làm SAU khi PR máy chủ merge; một màn một PR, ảnh cặp ≥ 90 % KHỚP, chủ SP duyệt ảnh trước merge; `/ponytail lite`, impeccable polish + critique + audit.
  Lời chủ SP: panel SOS GIỮ khối Case (kỹ năng tạch + mức, nhận xét GV, mô tả, PA đang chuẩn bị) — chỉ chau chuốt theo hình ảnh v35, không bỏ.
  CHẶN DEPLOY: PR máy chủ N160 chỉ deploy cùng PR giao diện.

## 4. Đợt 2 — N164 ①③ · N165 · N166 (nhánh `claude/sos-tuyen-n164`, base main)

- [x] N164 ①: tuyến bỏ dòng khung Meeting (bước Meeting không thụt, cùng lúc), bỏ dòng PH / ghi chú GVCN khỏi tuyến (PH ở panel Xếp lịch họp)
- [x] N164 ③: tên "GĐCN/CX ghi kết quả họp" ở tuyến, phương án, dòng / nhóm Công việc, chuông, hạn mặc định, Việc đã xong; đổi người phần Kết quả: CHỈ GĐCN / Head / QT chi nhánh, CHỈ sang GĐCN / CX (`giaoViec.ts` coTheDoiNguoi / kiemNguoiNhan); chữ gợi ý TVV (Lead TVV → Head)
- [x] N165: phương án Meeting bỏ tích sẵn khi ngày thi ≤ 21 ngày sau SOS (`meetingTichSan`, 0 câu thêm)
- [x] N166: `migrate/prN166.ts` — bản chép mig 02/12: 342 lượt · 885 việc Phối hợp · 152 phần Meeting · 163 việc TVV · 83 chuông · 1894 theo dõi; 56 ms; lần 2 không làm gì; lượt / Case / PA giữ; Progress / Final "Báo PH kết quả Test" giữ
- [x] Phép kiểm N164-1/2, N165, N166 + sửa TUYEN0-6, TUYEN2-1, SOSYT-1d; nhóm 9 tệp 532/532 · /security-review: 0 phát hiện
- [x] check đầy đủ · PR #2779 (merge 84eb265f5)
- [x] (thay bằng mục 5, PR #2785) Giao diện N160 + N164 (+ N168: Huỷ họp ở PanelMeeting huỷ ngay + toast Hoàn tác, bỏ ô lý do) — chưa làm: ô chọn người Kết quả họp lọc GĐCN / CX; hiện `tichSan`

## 5. N170 (chủ SP 08/12 tối, PTA duyệt bảng `S9-N170-bang.md`) — cùng nhánh `claude/sos-tuyen-n164`, MỘT PR máy chủ

- [x] Gỡ N160 (`git revert -m 1 bbbe39788`): bỏ `TU_CHON`, `chonPhoiHop`, route `/chon`, `n160Seed`, `en/n160.ts`, `TRAN_CHON`. SOS chốt → việc con + hai phần Meeting + việc TVV sinh NGAY (như N91).
- [x] N165 (bản N170): thi thật 0–21 ngày sau hôm nay lúc sinh → Meeting CX/GĐCN sinh sẵn "Đã bỏ" lý do `system_thi_gan` ("Thi thật trong 21 ngày"), không phần Meeting; đồng bộ lại không hồi; GVCN Khôi phục = thêm tay (hạn từ hôm nay, đủ hai phần). Câu đọc ngày thi lười (chỉ khi sắp THÊM Meeting).
- [x] Bỏ việc: việc hệ thống (`preset = 1`) chỉ Head / QT (`request.approve`) bỏ thẳng; GVCN → 403 nói dùng "Đề nghị bỏ". Việc GVCN tự thêm: bỏ thẳng. View có `boThang`, `deNghiBo`.
- [x] "Đề nghị bỏ" = thẻ Chờ duyệt `bo_phoi_hop` (`yThuc/deNghiBo.ts` — tệp riêng tránh vòng nhập phoiHop → yeuCau → metrics), `POST /phoi-hop-sos/:id/de-nghi-bo`, hạn 3 ngày; duyệt → bỏ (người bỏ = Head, Khôi phục như thường); từ chối / rút → việc giữ; quá hạn → `tu_dong` "Hết hạn duyệt, bước vẫn phải làm" + chuông `duyet_tu_choi`; việc đổi đường khác → thẻ chết "Việc đã đổi". Không "Huỷ quyết định" (đường lui = Khôi phục).
- [x] Migrate `prN170.ts` (khoá `pr_n170_bo_buoc_chon_da_chay`): xoá dòng `chon_phoi_hop` (+ theo dõi / chuông), `khong_chon` → hồi, sync. `mig.sqlite`: 0 dòng chọn · 0 `khong_chon` (N160 chưa deploy).
- [x] Phép kiểm `prN170.tests.ts` 13/13 (N170-1…7, N170-mig, N165, N164-1/2, N166) · sửa sosV3 / prQrl2cYThuc / prOv7a / prGiaoViec (GVCN → Head / QT khi bỏ việc hệ thống) · 8 tệp 571/571 · prEn đạt.
- Đo: POST đề nghị bỏ 16 câu (trần 20) · đồng bộ lúc SOS chốt 30 câu (trước N160 29 · N160 9; +1 câu ngày thi) — trần `TRAN_DE_NGHI_BO`.
- [x] /security-review 0 phát hiện · check trước gộp main EXIT 0 (6842/6842, tốc độ 93/93, kiem-* ok) · sửa /my-work +1 câu (hết hạn Đề nghị bỏ vào câu quá hạn sẵn có, `hetHan` của loại thẻ) · TD4-a chụp 4 băm N164 ③ · PR #2779 (PTA chọn B). CHẶN DEPLOY tới PR giao diện.
- [x] PTA rà sâu #2779 (không P0/P1), sửa trên nhánh: P2-1 lượt N166 đã xoá không sinh lại tuyến khi tính lại (`pr_n166_luot_da_xoa` + `luotDaXoaN166`) · P3-2 thẻ Đề nghị bỏ chết khi việc không còn pending (cả "xong"), `apDungDeNghiBo` 409 · P3-3 việc TVV không có Đề nghị bỏ (`coTheDeNghi`) · P3-4 Tuyến: Meeting thi gần = MỘT bước ✕ "Đã bỏ · Thi thật trong 21 ngày" (`viec` phoi_hop → panel Khôi phục) · P3-5 KHÔNG xoá nội dung tệp kho (migrate chạy cục bộ, không với Blobs — chỉ đếm vào dòng báo) · P3-6 prN170 dọn `ghi_dao` chon_phoi_hop + lịch sử chọn trên việc chính.
- [x] Ghép main bdd445a83 (#2780 sửa TD4-a): chụp lại CHỈ 4 góc N164 ③ (QL toi · QL / QT tat-ca · QT tat-ca cn), 7 góc giữ băm main; tốc độ 93/93. prN170 13/13, đồng bộ lúc SOS chốt 31 câu (trần 33). /code-review high chưa chạy.
- [x] #2779 gộp main 179333970 (en.ts bỏ EN_N160, migrate N172 → N166 → N170) · 579/579 · tốc độ 93/93 · merge 84eb265f5.
- [x] Giao diện → PR #2785 (nhánh `claude/sos-giao-dien-n170`, khop-khac-n170.md): bấm thử 20/20, critique không P0/P1, Tuyến tự làm mới (`invalidate('/tuyen')`). CHẶN DEPLOY tới #2785. Còn: check đầy đủ (lượt PTA), chủ SP duyệt ảnh cặp, PTA merge.
- [x] (cũ) Giao diện (nhánh `claude/sos-giao-dien-n160` — GỠ khối chọn, giữ kq_hop + N168): nút "Đề nghị bỏ" cho GVCN, thẻ chờ trên dòng việc, Meeting "Đã bỏ · Thi thật trong 21 ngày" + Khôi phục (máy chủ đã có bước ✕ ở Tuyến, rà #2779 P3-4).
