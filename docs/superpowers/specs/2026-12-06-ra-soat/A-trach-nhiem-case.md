# A — Trách nhiệm Case / PA khi chuyển lớp, đổi GV (N140) — THIẾT KẾ, PTA DUYỆT 06/12

> **PTA Plan duyệt 06/12 (trả lời các [XM]):** **XM-1** giữ đóng `ket_thuc_lo_trinh` — ngoại lệ CÓ CHỦ Ý (N12: lộ trình đã kết thúc sau thi, không phải chuyển lớp / đổi GV) ·
> **XM-2** đồng ý K1–K8 như cột phải mục 2 · **XM-3** MÁY khép sau kỳ cuối (0 bước thêm — luật "không thêm bước" 08/10) · **XM-4** không cần mockup (plan.md 1.3b); PR-A4 vẫn gửi
> ảnh cả màn 1440 + 375 cho chủ SP duyệt trước merge · **Dữ liệu cũ:** KHÔNG tự sửa bản chính — PR-A3 viết sẵn migrate khôi phục 9 Case nhóm 1 thành bước riêng có cờ, chỉ chạy
> khi chủ SP duyệt lúc deploy (thử trên bản chép); 44 Case → báo cáo "cần kiểm"; 4 Case → báo cáo. Thứ tự code A1 → A2 → A3 → A4.
> **Ghi chú triển khai A1:** A1 đổi KHI NÀO Case rời GV cũ (mọi Case giữ tới xong kỳ cuối); lúc thả A1 vẫn giao như hôm nay (người chọn tay → chủ theo lớp) để A1 tự đứng được —
> A2 thay bước thả bằng `cho_nhan` (GV mới chọn Tiếp tục / Dừng hẳn).

Session `trach-nhiem-case` · 06/12/2026 · nguồn: đề bài `00-de-bai-chu-sp.md` mục A, F03–F05, F16, T06–T10, T23–T26 · luật N140 (thắng) sửa N83 phần Case,
N79 phần Case, N69 phần Case / PA; giữ N71, N92, N128. Chưa code.

Quy ước: **[ĐK]** = đã kiểm trong code / dữ liệu · **[ĐX]** = đề xuất của session · **[XM]** = cần PTA chốt (theo luật sẵn có session đã chọn một phương án, ghi ở dòng đó).

---

## 0. Tóm tắt một đoạn

Hôm nay Case đổi chủ NGAY lúc chuyển lớp / đổi GV (trừ Case có bước đã quá hạn trước mốc → dòng `cho_chuyen`, N83). N140 đảo mặc định: **mọi** Case + PA
đang mở của GV cũ **ở lại GV cũ** lúc chuyển (không đổi chủ, không đặt lại hạn, không máy đóng), tới khi GV cũ **làm xong kỳ cuối cùng của mình**; lúc đó
Case sang trạng thái **chờ GV mới chọn** (Tiếp tục / Dừng hẳn). Không dựng hệ mới: **mở rộng đúng dòng `viec_han_lan` loai `cho_chuyen` đang có** (thêm hai loai
`cho_khep`, `cho_nhan`), dùng lại `hanKyGhiKetQua` (lịch kỳ PA), `hanXacNhan`, `datLaiHanKhiChuyenLop`, `chuyen_lop:moc` của sổ nghĩa vụ, `headCua`.
**Không đổi lược đồ** (không cột, không bảng mới).

---

## 1. Bản đồ mọi đường đổi chủ / đóng / tính lại người giữ Case-PA [ĐK]

| # | Sự kiện | Đường code hôm nay | Hôm nay làm gì | Trái N140 ở đâu | Sau sửa [ĐX] |
|---|---|---|---|---|---|
| 1 | Chuyển lớp (lệnh, FT↔FT, thường↔thường) | `classes/luatLoTrinh.ts:506–525` (`d.nguoiNhan`), `cases/owner.ts:143` `doiChuTheoLopMoi` (K8, qua `ganChuCaseThieu`) | Case đổi chủ ngay sang GV lớp mới (người nhận chọn tay); chỉ Case có bước quá hạn trước mốc mới `cho_chuyen`; `datLaiHanKhiChuyenLop` tính lại hạn từ ngày chuyển cho GV mới | B nhận Case + kỳ đang chạy (chưa quá hạn) của A; F04 | Mọi Case mở → `giuCase(mode 'ban_giao')`, giữ chủ + hạn; người nhận chọn tay lưu vào `nguoi_moi` |
| 2 | FT→FT: PA quy chế | `cases/sosAuto.ts:628` `banGiaoPaQuyChe` (gọi ở `luatLoTrinh.ts:503`) | PA preset `planned/started` đổi người thực hiện ngay sang GVBM lớp mới | PA chuyển trước kỳ cuối | Bỏ gọi khi Case đang giữ; PA đi theo lựa chọn Tiếp tục |
| 3 | Lớp thường → thường (Cuối khoá, `sauChuyenCuoiKhoa`) | `normal/cuoiKhoa.ts:262–293` | Case sang lộ trình mới, đổi chủ sang GV lớp mới (trừ quá hạn); PA giữ Người dạy cũ | như #1 | `chuyenCaseSangLoTrinh` giữ nguyên (Case theo em), chủ GIỮ → `giuCase` |
| 4 | BE/ELE → FT (đổi chương trình) | `luatLoTrinh.ts:489` `closeCasesOnProgrammeSwitch` → `closeCasesBySystem(moved_to_ft)`; lô `luatLoTrinh.ts:857` | Máy đóng Case lớp thường ngay ngày chuyển, PA đang chạy `cancelled/system_closed` | Mất kỳ cuối của GV cũ; T09 | `giuCase(mode 'khep')`: GV cũ làm kỳ cuối, máy khép **sau** kỳ cuối (mục 4.4) |
| 5 | FT → thường (`moved_to_normal`) | cùng #4 | như #4 | như #4 | như #4 |
| 6 | Đổi GV cùng lớp (N79) | `classes/phanCongGv.ts:277–278` (`hanGhiCuoiDoiGv` → hoãn), `chuyenCaseSauHan` (`:406`, hàm đêm `doi-chieu-so` thứ Tư), `owner.ts:368` `chonViecChuyen` + `:417` `chuyenViecKhiDoi` | Hiệu lực T2/T3: GV cũ giữ tới thứ Ba rồi đêm thứ Tư tự chuyển; giữa tuần: chuyển ngay | Chuyển theo NGÀY, không theo việc đã làm ("tới ngày cuối kỳ mà chưa làm thì CHƯA đủ") | `chonViecChuyen` trả mọi Case/PA vào `giu`; `chuyenCaseSauHan` bỏ (không còn chuyển theo ngày) |
| 7 | Thả Case chờ (N83) | `cases/hanChuyenLop.ts:95` `banGiaoCaseCho` — gọi trong đường ghi bước Case (`sosState.ts:83,96`) + quét khi đọc (`lenhChuyen.ts:679`) | Hết bước quá hạn trước mốc → TỰ đổi chủ sang người chọn / GV lớp | Điều kiện = "hết quá hạn", không = "xong kỳ cuối"; tự giao, không cho B chọn | Điều kiện = mục 2; kết quả = `cho_nhan` (B chọn), không tự đổi chủ |
| 8 | Người giữ việc Kết quả PA | `cases/giuKetQua.ts:75` `nguoiGiuKetQua` → GVBM / GVCN lớp HIỆN TẠI; `giuLucHan` + `lucHan.ts` chỉ cho kỳ đã quá hạn và chỉ khi người lúc hạn còn vai | Kỳ chưa quá hạn → GV hôm nay; người lúc hạn mất vai → GV hôm nay (N83VC-2) | F03, F04 | Case đang giữ → người giữ = chủ (GV cũ); mất vai → Head (mục 5). Case không giữ: như cũ |
| 9 | Dòng việc Case (Xác nhận / Mô tả / Xác nhận PA / Thêm PA) | `worklist/mywork.ts:1574` (`cho_chuyen` → chủ ở lớp của lượt) | Chỉ Case `cho_chuyen` theo chủ cũ; còn lại theo lớp đang học | Theo #1, đa số đã đổi chủ | Mọi Case giữ → chủ; `cho_nhan` → một dòng "Nhận Case" cho B |
| 10 | GV nghỉ / mất vai (N69) | `cases/owner.ts:497` `chuyenViecNguoiNghi`; `ganChuCaseThieu` (L1: chủ nghỉ = "chưa có người" → gán theo lớp) | Case + PA của người nghỉ tự chuyển sang GV lớp đang học | T07 | Case/PA: ở lại tên A, việc hiện ở Head làm thay (mục 5). Tín hiệu, lần xử lý Ý thức: giữ N69 |
| 11 | Lịch sử "vừa xong" | `phanTich/viecDaXong.ts:316–318` `vuaXongCuaToi` gọi `nguoiGiuKetQua(…, homNay)` | Kỳ A đã ghi rồi đổi GV → hiện dưới B | F05 | Người = sổ nghĩa vụ `chuLuc(case, cycle_due)` (mục 3) |
| 12 | Sổ nghĩa vụ việc | `phanTich/soNghiaVu.ts:286–317` `chuyenLopCn` / `chuLuc` theo `chuyen_lop:moc` | Người theo NGÀY mốc chuyển chủ | Mốc = ngày đổi chủ, không = hết kỳ cuối | Mốc ghi lúc B chọn, `ngay` = ngày SAU hạn kỳ cuối của A (mục 3) |
| 13 | Hoàn tác chuyển lớp "Ngay hôm nay" | `classes/hoanTacChuyenNgay.ts:68` (`ghi_dao` gồm `viec_han_lan` cho_chuyen + chuyen_lop của em) | Trả mọi dòng như trước | — | Thêm `cho_khep`, `cho_nhan` vào điều kiện chụp (cùng dòng) |
| 14 | Hoàn tác đổi phân công | `phanCongGv.ts` (`GhiDao` sos_cases / case_interventions) | Chụp Case/PA sẽ chuyển | Sau sửa không đổi chủ lúc áp | Chụp thêm `viec_han_lan` loai `cho_*` của các Case giữ |
| 15 | Máy đóng ngoài phạm vi | `systemClose.ts` lý do `course_ended` (thôi học), `luu_tru` (tạm dừng), `ket_thuc_lo_trinh` (lộ trình mới sau thi, N12), `khong_con_hoc_mon`, `luot_da_huy`, `ket_qua_huy`, `overall_dat`, `ky_vong_doi`, `doi_quyet_dinh`, `cho_chot_sos` | Đóng Case + huỷ PA | Không là chuyển lớp / đổi GV | Giữ nguyên. `ket_thuc_lo_trinh` đi cùng lệnh chuyển lớp sau thi (`luatLoTrinh.ts:492`) **vẫn đóng — ngoại lệ có chủ ý** (PTA XM-1 06/12: N12 "thi xong = hết lộ trình", không phải chuyển lớp / đổi GV) |
| 16 | `/my-work`, chuông, Tổng quan | dùng `nguoiGiuKetQua` + dòng Case #9 | — | — | Tự đúng khi #8, #9 đúng (một hàm) |

Ghi chú [ĐK]: Kết thúc LỚP không có đường đóng Case riêng — lớp kết thúc thì em đi qua Cuối khoá (#3), lên FT (#4) hoặc Lưu trữ / Thôi học (#15).

---

## 2. "Kỳ cuối cùng" ánh xạ vào kỳ PA hiện có [ĐX]

**Mốc `M`** = ngày chuyển lớp / ngày hiệu lực đổi GV / ngày GV mất vai. **Ngày cuối GV cũ giữ** = `M − 1`.

Một Case giữ ở A **xong kỳ cuối** khi MỌI điều sau đúng (tính lúc đọc, không lưu):

| Thành phần của Case lúc `M` | Kỳ cuối của A | Xong khi |
|---|---|---|
| PA `started` có lịch kỳ (`action_due`, kind ≠ `bo_tro_mien_phi`) | kỳ chứa ngày `M − 1` theo `hanKyGhiKetQua(batDau, …, so_buoi)` (cùng hàm hạn kỳ, kỳ 14 / 7 ngày) | có `case_followups` với `cycle_due ≥ hạn kỳ đó` (hoặc `action_due` đã qua hạn kỳ đó do `hanKe`), hoặc PA đã khép / huỷ bởi người |
| PA bắt đầu ≥ `M` | không có kỳ của A | — |
| PA `bo_tro_mien_phi` | đã do Người dạy (GV cũ) giữ theo GV-CU-BO-TRO — **không đổi** | như hôm nay |
| Bước tuyến Case đang chờ lúc `M` (Mô tả / Xác nhận Case, Thêm PA, Xác nhận PA — `viecCaseQuaHan(…, true)` bỏ lọc `han < M`) <br>**Rà #2683:** chỉ bước phát sinh TRƯỚC `M` — Xác nhận PA máy gán tạo từ `M` và Thêm PA của Case mô tả từ `M` là việc người nhận; Speaking chờ chấm chéo (ô `cho_phu_trach_xem`) không chặn — việc của người phụ trách ô chấm, không của tuyến Case. GV cũ nghỉ / mất vai ở chi nhánh lớp em → coi như xong, thả ngay | chính bước đó | bước đó xong (bước KẾ phát sinh sau `M` không là của A) |
| Case không PA chạy, không bước chờ | không có | xong ngay → `cho_nhan` |

"Tới ngày cuối kỳ mà chưa làm thì CHƯA đủ": không điều kiện nào xét theo ngày hôm nay; chỉ xét việc đã ghi.

**Loại kỳ không ánh xạ thẳng — tình huống cụ thể [XM-2]** (session đã chọn cách xử lý ở cột phải):

| # | Tình huống | Vì sao không khớp | Xử lý đề xuất |
|---|---|---|---|
| K1 | PA Tự học (`self_study`, 99 PA đang chạy trên bản chép) / PA không `action_due` / Case KCK không hạn | không có lịch kỳ | A không nợ kỳ nào → thả ngay sang `cho_nhan` |
| K2 | Kỳ cuối của A quá hạn > 30 ngày (N90 tự sang kỳ kế, N81 ẩn khỏi Công việc) | Case kẹt ở A mãi, A không thấy việc | KHÔNG tự thả. Kỳ quá hạn hiện ở hộp quá hạn của Head như việc quá hạn khác (PR-DUYET K1-57); Head có **"Bàn giao ngay"** (lý do bắt buộc) → kỳ đó ghi "Chưa làm" cho A ở sổ |
| K3 | PA "Kết quả cuối" (đạt kỳ vọng, OV-13a, `followup_due` sớm) | lần ghi cuối không trùng lịch kỳ | kỳ cuối = lần ghi cuối đó; ghi xong PA khép → coi là xong |
| K4 | Chuyển nhiều lần A→B→C trước khi A xong | người nhận đổi | Case vẫn ở A; người nhận = người chọn tay mới nhất, không có thì chủ theo lớp ĐANG học lúc thả (C) |
| K5 | Đổi GV hiệu lực đúng thứ Hai đầu kỳ | kỳ chứa `M` hoàn toàn của B | lấy kỳ chứa `M − 1` (ra đúng "thứ Ba tuần sau" của N79 khi mốc trùng đầu tuần) |
| K6 | BE/ELE → FT, FT → thường | không bàn giao (đổi chương trình) | `cho_khep`: A làm kỳ cuối → máy khép (mục 4.4) |
| K7 | Lộ trình mới sau thi (`ket_thuc_lo_trinh`) | luật N12 đóng ngay | giữ N12 — xem [XM-1] |
| K8 | Em chuyển chi nhánh, A không có vai ở chi nhánh mới | quyền | A giữ nếu còn vai ở chi nhánh LỚP LÚC `M` (như `HOAT_DONG_O` hôm nay); không còn → mục 5 |

---

## 3. Mô hình lưu người chịu trách nhiệm theo kỳ [ĐX]

**Không bảng / cột mới.** Dùng `viec_han_lan` (đã có `loai, viec_id, han_cu, han_moi NOT NULL, boi, luc, nguoi_cu, ngay, nguoi_moi`, chỉ mục `(loai, viec_id)`):

| loai | Nghĩa | Cột | Ghi lúc |
|---|---|---|---|
| `cho_chuyen` (đã có, mở rộng) | Case GIỮ ở A, sẽ bàn giao | `nguoi_cu` = A · `ngay` = `M` · `han_moi` = `M` · `nguoi_moi` = người nhận chọn tay (null = theo lớp lúc thả) | chuyển lớp / đổi GV / A mất vai |
| `cho_khep` (mới, cùng dạng) | Case GIỮ ở A, khép sau kỳ cuối (đổi chương trình) | như trên + `han_cu` = mã lý do `moved_to_ft` / `moved_to_normal` | #4, #5 |
| `cho_nhan` (mới, cùng dạng) | A đã xong kỳ cuối, chờ B chọn | `nguoi_cu` = A · `nguoi_moi` = B · `ngay` = ngày thả · `han_moi` = hạn chọn = `hanXacNhan(ngày thả, mức SOS)` · `han_cu` = hạn kỳ cuối của A | lúc thả |
| `chuyen_lop:moc` (đã có) | mốc đổi người cho sổ nghĩa vụ | `nguoi_cu` = A · `ngay` = ngày SAU hạn kỳ cuối của A (không phải ngày thả) | lúc B chọn Tiếp tục |

Một Case tối đa một dòng `cho_*` (thay dòng cũ như `henChuyenCase` hôm nay). `sos_cases.owner_user_id` + `case_interventions.performer_user_id` **giữ = A**
tới khi B chọn Tiếp tục → lịch sử Case (`sos_case_history`) chỉ có MỘT lần đổi chủ, đúng lúc nhận.

Ba vai tách bạch (đề bài mục 3):
- **Người chịu trách nhiệm kỳ** = sổ nghĩa vụ `nguoi` (dựng bằng `chuLuc(case, hạn kỳ)`) — không đổi theo GV hôm nay.
- **Người thực hiện** = `case_followups.observer_user_id` (người nhập, đã có) + `phu_trach_user_id` (đã có, PR-LUI-a2). Head làm thay: observer = Head, phu_trach = A.
- **Người phụ trách hiện tại** = `owner_user_id` (+ dòng `cho_*`).

Khoảng chờ (kỳ có hạn sau kỳ cuối của A, trước lúc B chọn): sổ ghi `khong_tinh = 'cho-ban-giao'` (mã mới trong cột sẵn có) — không ai quá hạn (T25 "Không tự tính B quá hạn").

**Hàm mới (một chỗ):** `cases/hanChuyenLop.ts` — `giuCase(ds, mode)` (thay `henChuyenCase`), `kyCuoiXong(caseIds)` (một lượt đọc cho lô: PA + followups + bước),
`thaCaseGiu(caseIds?)` (thay `banGiaoCaseCho`: `cho_chuyen` → `cho_nhan`; `cho_khep` → khép), `nhanCase(p, caseId, 'tiep_tuc' | 'dung')`.
Một hàm hỏi "Case này đang giữ ở ai" cho `nguoiGiuKetQua`, dòng việc Case, quyền ghi (mục 5) — đọc kèm câu sẵn có (cột con `EXISTS` như `cho_chuyen` hôm nay).

**Chống trùng (T26):** lúc giữ, `sos_cases.dedup_key = NULL` (khoá dựng lại được bằng `caseDedupKey({category, studentId, cycleId})` như `chuyenCaseSangLoTrinh`).
Hệ quả: SOS mới / Case tay của B tạo Case MỚI, không gắn vào Case của A (phát sinh sau `M` là của B — đúng PTA chốt đêm 03/12). B Tiếp tục → khôi phục
khoá nếu chưa Case nào giữ khoá đó; có thì để trống (hai Case cùng kỹ năng, B tự quyết Dừng một cái). [ĐK] bản chép: 0 khoá trùng, 8 cặp em × hạng mục đã có > 1 Case mở.

---

## 4. Luồng bàn giao sau kỳ cuối + Tiếp tục / Dừng hẳn [ĐX]

1. **Lúc chuyển:** B KHÔNG có việc nào của Case cũ (T08). Hồ sơ HV của B thấy Case cũ (xem), nhãn "Đang ở {A}" thay nút sửa.
2. **A làm việc:** Case cũ ở "Của tôi" của A như hôm nay (dòng Kết quả PA / bước Case), làm tại chỗ ở Công việc (N83: làm tại chỗ). Quyền ghi: mục 5.
3. **Thả:** ngay trong đường ghi kết quả PA / bước Case (như `banGiaoCaseCho([caseId])` hôm nay — 0 câu thêm khi Case không giữ) + quét khi đọc sẵn có
   (`lenhChuyen.ts:679`). `kyCuoiXong` đúng → `cho_chuyen` → `cho_nhan`; thông báo B một lần (`case_giao`, dedup sẵn có).
4. **B chọn** — một dòng Công việc "Nhận Case {kỹ năng} · {HV} · từ {A}", hạn `hanXacNhan` (cùng hạn Xác nhận Case — không ngưỡng mới), mở tại chỗ **panel Case
   sẵn có** với khối trên cùng hai nút:
   - **Tiếp tục** → `owner` = B, PA đang chạy `performer` = B (lịch sử `pa_performer` như `chuyenViecKhiDoi`), hạn kỳ kế = `hanKyGhiKetQua(batDau, ngày chọn)`
     (kỳ đầu tiên SAU ngày chọn — không dùng hạn cũ đã quá), bước Case đang chờ (vd Thêm PA phát sinh sau `M`) hạn tính lại từ ngày chọn bằng
     `datLaiHanKhiChuyenLop` sẵn có; ghi `chuyen_lop:moc`; khôi phục `dedup_key` (mục 3). Không tự mở kỳ mới trước lựa chọn (T25).
   - **Dừng hẳn** (lý do ngắn, tuỳ chọn) → đóng Case bằng đường đóng tay sẵn có: `status = done`, `closed_by = B`, `disposition = 'other'`, ghi chú
     "Dừng sau bàn giao từ {A}"; PA đang chạy `cancelled` lý do `dung_sau_ban_giao` (không vào Hiệu quả PA, như `system_closed`). **Không** đặt `system_close_reason`.
   - Hoàn tác ngắn như mọi thao tác (luật "không khoá cứng"): đảo về `cho_nhan`.
5. **Đổi chương trình (`cho_khep`):** A xong kỳ cuối → máy khép NGAY trong đường ghi: `closeCasesBySystem({caseIds, reason: moved_to_ft})` (giữ lý do cũ,
   báo cáo đã tách máy đóng) + lịch sử "khép sau kỳ cuối của {A}". 0 bước thêm cho A. **[XM-3]** nếu PTA muốn A bấm "Khép Case" thay vì máy khép: thêm một nút ở
   form Ghi kết quả kỳ cuối.
6. **Head "Bàn giao ngay"** (K2, A mất vai lâu): nút ở panel Case (quyền `case.approve` chi nhánh), lý do bắt buộc → `cho_nhan`; kỳ chưa ghi giữ "Chưa làm" cho A.

**Giao diện:** dùng lại panel Case + dòng Công việc mẫu "Xác nhận Case" (thêm nút theo mẫu sẵn có, không đổi bố cục) → theo plan.md 1.3b **không cần mockup**.
**[XM-4]** nếu PTA xem khối "Nhận Case · Tiếp tục / Dừng hẳn" là bố cục mới → cần mockup trước PR-A4. Panel "Bàn giao" chuyển lớp (N88/N128 — ghi chú HV) KHÔNG
dùng: nó là việc viết bàn giao của GV cũ, khác lựa chọn của GV mới.

---

## 5. GV cũ hết vai → người quản lý xử lý thay [ĐX]

- **Quyền GV cũ (T08):** `suaDuocCase` thêm nhánh: Case đang `cho_chuyen` / `cho_khep`, `p.userId = owner`, còn vai ở chi nhánh lớp lúc `M` → sửa được ĐÚNG Case đó
  + PA của nó (không mở quyền lớp mới). Cùng một hàm cho cờ `canEdit` web và mọi đường ghi (không lệch nút / 403).
- **A mất vai (nghỉ, gỡ vai, sang chi nhánh khác):** `chuyenViecNguoiNghi` KHÔNG chuyển Case / PA nữa; Case chưa giữ thì `giuCase(mode 'ban_giao', M = ngày mất vai)`.
  Chủ vẫn A (tên "(đã nghỉ)" sẵn có `TEN_CHU_SQL`). Việc kỳ cuối hiện ở **Head của chi nhánh** (`headCua`, N74 — một Head) dạng "Làm thay {A}"; Head ghi →
  `observer_user_id` = Head, `phu_trach_user_id` = A. `ganChuCaseThieu` / `KHONG_CHU_SQL` bỏ qua Case đang giữ (không tự gán GV lớp).
- Không mở lại tài khoản / vai của A. Tín hiệu chờ, lần xử lý Ý thức: N69 giữ nguyên (không thuộc Case / PA).
- Sổ nghĩa vụ: kỳ của A do Head ghi vẫn tính cho A (đúng hạn / muộn theo ngày ghi) — "làm thay không làm mất danh tính người chịu trách nhiệm ban đầu" (nghiệm thu 7).

---

## 6. Chống trùng Case mới của GV mới [ĐX]

- Mục 3: Case giữ bỏ `dedup_key` → `ON CONFLICT(dedup_key)` của tạo Case / SOS tự động không còn gộp vào Case A.
- Tạo Case tay: rà `cases.ts` chỗ chặn "Case cùng kỹ năng đang mở" (nếu có kiểm ngoài khoá) → bỏ qua Case mà chủ ≠ người tạo và đang giữ. Case mới: chủ, kỳ, hạn
  riêng (hạn từ ngày tạo), không đọc nợ của Case A (T26).
- Sổ nghĩa vụ: khoá việc theo Case id → hai Case không lẫn (sẵn có).

---

## 7. Dữ liệu cũ — đối chiếu trên bản chép thật (chỉ đọc, KHÔNG sửa) [ĐK]

Bản chép `D:\Github\pisa-mig\mig.sqlite` (nhật ký mới nhất 02/12 02:20 — **trước** bản deploy 02/12 có `cho_chuyen` / migrate "Chủ Case N83 12 Case"; PR-A3
chạy lại trên bản chép mới nhất). Script: scratchpad `doi_chieu.py`, `doi_chieu2.py` → sẽ đưa vào `scripts/doi-chieu-n140.py` ở PR-A3.

| Chỉ số | Số |
|---|---|
| Case: done / in_progress / open | 292 / 719 / 374 |
| Máy đóng theo lý do | `moved_to_ft` 47 (tất cả 11/2026) · `course_ended` 47 · `ket_thuc_lo_trinh` 18 · `luu_tru` 21 · `cho_chot_sos` 15 · `overall_dat` 6 · `ket_qua_huy` 3 |
| **Máy đóng lên FT mà PA còn kỳ quá hạn chưa ghi** | **9 Case** (4, 387, 388, 406, 410, 411, 412, 413, 414) — cùng chủ (user 30), hạn 21/11, đóng 23/11 → **đề xuất khôi phục** (A còn kỳ 21/11) |
| Máy đóng lên FT / lộ trình mới khi bước Case còn quá hạn | `moved_to_ft` 29 · `ket_thuc_lo_trinh` 15 → cần kiểm (phần chưa làm của GV cũ bị xoá khỏi Công việc) |
| Đổi chủ "bàn giao khi chuyển lớp" | 205 dòng / 165 Case; ước lượng 4 Case lúc đổi còn kỳ PA quá hạn chưa ghi (nợ cũ sang GV mới) |
| `viec_han_lan chuyen_lop:*` quá hạn lúc chuyển (A chưa làm) | `action_due` 14/37 · `han_xac_nhan` 17/19 — sổ đã giữ dòng "Chưa làm" cho A |
| Case mở, chủ không dạy lớp đang học | 10 (9 Case cùng chủ user 7 ở lớp 50 không lịch sử đổi chủ; Case 89) → trạng thái "giữ ngầm", PR-A1 migrate sang `cho_chuyen` |
| Case mở chủ đã nghỉ / không chủ | 0 / 0 |
| PA đang chạy, người thực hiện ≠ chủ Case | 57 |
| Kết quả kỳ do người khác ghi (observer ≠ phụ trách) | 9 |

Đề xuất xử lý (chủ SP / PTA quyết từng nhóm, không tự sửa): 9 Case nhóm 1 → mở lại bằng `moLaiCaseHeThongDong` + `cho_khep` cho A; 44 Case nhóm 2 → đánh dấu
"cần kiểm" trong báo cáo (không đủ dấu vết để quy lỗi); 4 Case nhóm "nợ cũ sang GV mới" → sổ nghĩa vụ đã có `chuyen_lop:*` thì người đúng; còn lại báo cáo.

---

## 8. Phép kiểm

**Phải đổi (đang bảo vệ luật cũ):**

| Tệp · tên | Cũ | Mới |
|---|---|---|
| `prN83ViecCu` N83VC-2 | kỳ sau chuyển → GV mới; GV cũ nghỉ → GV mới | kỳ chứa `M−1` → A; A nghỉ → Head làm thay, sổ ghi A |
| N83VC-3, -6, -6b, -9, -9b, -10 | chỉ Case có bước QUÁ HẠN mới giữ; xong bước → tự về C | mọi Case giữ; xong kỳ cuối → `cho_nhan`, C chọn |
| N83VC-4 | kỳ chưa tới hạn tính lại cho GV mới | không tính lại lúc chuyển; tính lại lúc B Tiếp tục |
| `prPhanCongGv` A4, N79 "Ngay hôm nay thứ Hai" | Case giữ A tới thứ Ba, `chuyenCaseSauHan` thứ Tư chuyển | không chuyển theo ngày; chuyển khi A xong kỳ cuối + B chọn |
| `donLuong` K8 (2 ca) | chuyển lớp → Case đổi chủ ngay sang GV lớp mới | Case giữ A, `cho_chuyen` |
| `lenLop` PR-LT (4), (5); `luatMayChu` :672 | lớp thường → FT: Case đóng `moved_to_ft` ngay | Case mở, `cho_khep`; khép `moved_to_ft` sau kỳ cuối |
| `prS5fA` :183 | lịch sử "bàn giao khi chuyển lớp" | lịch sử đổi chủ chỉ lúc Tiếp tục |
| `soNghiaVu` :618–645 | `cho_chuyen` chỉ khi quá hạn | mọi Case; kiểm `chuLuc` theo mốc sau kỳ cuối |
| N69 (`chuyenViecNguoiNghi`, tìm `traLaiViecNguoiNghi` trong phép kiểm) | Case/PA người nghỉ → GV lớp | Case/PA ở lại, Head làm thay |

**Mới** (tệp `server/src/tests/prN140.tests.ts`, đặt tên theo nghiệm thu):
- **T06** PA quá hạn, chuyển A→B: dòng Kết quả PA ở A, không ở B (Công việc + chuông + sổ `nguoi` = A).
- **T07** A mất vai sau khi có nợ: không có ở B; Head thấy "Làm thay A"; Head ghi → sổ `nguoi` = A, followup observer = Head.
- **T08** chuyển giữa kỳ trước hạn: Case mở, chủ A; B 0 việc Case cũ; A ghi được (quyền), B không sửa được Case cũ.
- **T09** BE/ELE → FT: Case không đóng lúc chuyển; A ghi kỳ cuối → đóng `moved_to_ft`, lịch sử ghi A.
- **T10** A ghi kỳ rồi đổi GV B: "Vừa xong" của A có dòng đó, của B không (F05).
- **T23** Hoàn tác chuyển lớp Ngay hôm nay: `viec_han_lan cho_*`, chủ, `dedup_key` về như trước; không bản trùng.
- **T24** chuyển + kết thúc lớp (Cuối khoá) khi còn kỳ cuối: không đóng, không về B.
- **T25** A xong kỳ cuối → `cho_nhan`; B Tiếp tục → chủ B, hạn kỳ kế > ngày chọn; Dừng hẳn → done `closed_by = B`, không `system_close_reason`; kỳ khoảng chờ `cho-ban-giao`.
- **T26** B tạo Case cùng HV / kỹ năng khi Case A giữ: tạo được, khác id, không nhận nợ.
- Thêm: chuyển nhiều lần A→B→C (K4), A sang chi nhánh khác (K8), Head "Bàn giao ngay" (K2), kỳ 30 ngày (K2 không tự thả).
- **Tốc độ** (`tocDoDuong.ts`): `/my-work`, chuông, `chuyen-lop` (POST), hàm đêm `doi-chieu-so` — ghi số câu trước / sau; `kyCuoiXong` một lượt đọc cho lô, 0 câu khi
  không Case nào giữ (cột `EXISTS` đọc kèm câu sẵn có).

---

## 9. Chia PR (máy chủ trước)

| PR | Phạm vi | Phụ thuộc | Rà |
|---|---|---|---|
| **A1** máy chủ lõi | `giuCase` / `kyCuoiXong` / `thaCaseGiu` thay `henChuyenCase` / `banGiaoCaseCho`; đường #1–#7 không đổi chủ / không đặt lại hạn / không máy đóng đổi chương trình; `nguoiGiuKetQua` + dòng việc Case + `suaDuocCase` theo Case giữ; `dedup_key`; bỏ `chuyenCaseSauHan` khỏi hàm đêm; Hoàn tác (#13, #14); migrate: Case "giữ ngầm" (10 Case nhóm E) → `cho_chuyen`, thử trên bản chép; phép kiểm cũ đổi + T06, T08, T09, T23, T24, T26 | — | `/code-review high`, migrate thử bản chép |
| **A2** máy chủ nhận Case + làm thay | `nhanCase` Tiếp tục / Dừng hẳn + Hoàn tác; dòng Công việc "Nhận Case"; N69 phần Case/PA → Head làm thay; "Bàn giao ngay"; T07, T25, K2, K4, K8 | A1 | `/code-review high` + `/security-review` (quyền làm thay) |
| **A3** lịch sử / Phân tích / dữ liệu cũ | F05 `vuaXongCuaToi` theo sổ; sổ `cho-ban-giao` + `chuLuc` mốc sau kỳ cuối; rà chỉ số đếm `status='done'` tách máy đóng (F16); `scripts/doi-chieu-n140.py` + báo cáo bản chép mới nhất; T10 | A1 | `/code-review high` |
| **A4** web | khối Tiếp tục / Dừng hẳn trong panel Case, nhãn "Đang ở {A}", dòng "Nhận Case", "Bàn giao ngay" của Head, Hoàn tác; ảnh cặp 1440 / 375 | A2 · [XM-4] | impeccable `polish` / `harden`, `critique` + `audit`, bấm thử theo vai |

Câu hỏi cho PTA: **[XM-1]** `ket_thuc_lo_trinh` giữ đóng? · **[XM-2]** 8 tình huống kỳ không khớp (mục 2) · **[XM-3]** lên FT: máy khép sau kỳ cuối (0 bước) hay A bấm Khép? ·
**[XM-4]** A4 cần mockup? · xử lý dữ liệu cũ 9 / 44 / 4 Case (mục 7).
