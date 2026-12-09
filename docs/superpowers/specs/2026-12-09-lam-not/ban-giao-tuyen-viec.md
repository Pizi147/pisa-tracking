# Bàn giao S3 `tuyen-viec` — tuyến mới + quy tắc chung người giao / theo dõi / hạn

Session code S3 (Opus 5.5 · high), nhánh `claude/tuyen-viec-6381a9`, worktree `.claude/worktrees/thang-cot-0dcbe5`. Điều phối: PTA Plan.
Nguồn: `00-ke-hoach.md` mục S3 · `docs/chuyen-giao-lms/luat-cong-viec.md` L01 L01a "L01 SOS" L02 L03 L04 L04a L07 L30–L34 · `plan.md` N153 ② N156.

## 1. Hiện trạng đã kiểm (đọc code main `9ca743526`, 09/12)

| Luật | Tracking đang có | Thiếu |
|---|---|---|
| L30 chuyển lớp | Lệnh (`lenh_chuyen_lop`) sinh 3 việc: **Bàn giao** GVCN + GVBM (phiếu, `han_gvcn`) · **Trao đổi với PH · Chuyển lớp** của TVV (`viec_bao_ph.lenh_chuyen_id`) · **Nhận thông tin · Chuyển lớp** của BPXL (`viec_nhan_tin`, MỘT việc mỗi lớp đích, nhiều HV). Tuyến `chuyen_lop` (khoá = lệnh) dựng khi đọc ở `yThuc/tuyen.ts` (`dungChuyenLop`). Ô "Tạo Bàn giao" (#2730) chỉ tắt Bàn giao (`han_gvcn` NULL); TVV + BPXL vẫn sinh. | Việc chính "Chuyển lớp · HV" (mô tả + ngày bắt đầu); ô tắt → KHÔNG sinh cả tuyến, chỉ thông báo. |
| L31 đổi GV | Hộp lưu phân công có tích "Tạo việc bàn giao" theo cặp → **Bàn giao đổi GV** (`ban_giao_gv`) + **Nhận thông tin · Đổi GV** (BPXL). Tuyến `doi_gv` (khoá = việc Nhận thông tin). | Việc chính "Đổi GV · lớp". |
| L32 HV mới / lộ trình mới | Không có việc nào. Thêm HV: `classes/intake.ts` (`commitIntake`). Lộ trình mới: `PanelSauThi` → `loTrinh/buocTiep.ts` · chuyển lớp hướng lộ trình mới. | Toàn bộ (ô chọn + việc chính + 2 việc con GVCN · BPXL). |
| L33 hạn | `hanChuNhat` (`shared/domain/baoPhTvv.ts`) = T2–T5 → CN cùng tuần, T6 / T7 / CN → +3 ngày = **đúng công thức L33** (đã thử tay 7 thứ). TVV + BPXL dùng sẵn. Bàn giao chuyển lớp: `hanBanGiao` = 7 ngày (hạn QT chỉnh được, `hanTai('ban_giao_chuyen_lop')`). | Bàn giao chưa theo L33 → [XM-1]. |
| L34 ô chọn | Bảo lưu / tạm dừng không sinh gì (N128). Quay lại học (`trangThaiHv.quayLaiHoc`) đi qua xếp lớp. Mở lớp mới (`createClass`) không sinh gì. | Ô chọn + tuyến / thông báo. |
| L01 người giao | Việc giao tay (`tasks.created_by`). SOS: việc chính "SOS · HV" phụ trách = GVCN (`yThuc/sosCha.ts`) = đúng "L01 SOS". Tuyến chuyển lớp / đổi GV: `phuTrachChinh` = GVCN lớp (chỉ đứng tên). | Ghi người giao cho tuyến mới. |
| L02 quyền người giao | Việc giao tay: người tạo sửa nội dung / hạn / người / theo dõi, xoá (Thùng rác) khi chưa cập nhật (`mgmttasks.ts` `quyenXoaViec`, `editMgmtTask`). Việc con tay của việc chính SOS (`tasks.cha_loai='sos'`). Case: chỉ Head đổi người (N154). | Áp cho tuyến mới; tuyến cũ (SOS, Case) đã có quyền riêng — xem mục 3. |
| L03 hạn việc chính | SOS: hạn riêng 5 ngày, không dời theo con. | Tuyến mới: hạn = max hạn con lúc tạo. |
| L04 / L04a theo dõi | `viec_theo_doi` + Head / GĐCN mặc định tính khi đọc cho việc khung đã giao (`headGdcnO`). | Tuyến mới: Head CN + GĐCN + GVBM (việc về HV) + người có việc con. |
| L07 đường lui | Việc giao tay: Xoá → Thùng rác (Khôi phục 30 ngày), Dừng hẳn, Hoàn tác giao. Lệnh chuyển lớp: Huỷ + Khôi phục. | Tuyến mới đi cùng đường đó. |

## 2. Thiết kế (PTA chốt 09/12: đồng ý D1 D2 XM-1 XM-2, sửa D3)

**PTA chốt 09/12:**
- D1 đồng ý. Người giao = người bấm thao tác (người khởi đầu tuyến). Migrate CHỈ thêm cột `tuyen_loai` / `tuyen_khoa`, thử trên mig.sqlite, ghi đếm dòng trước / sau.
  Tự xong khi việc con cuối xong; huỷ → dừng, khôi phục → mở lại. Việc chính đã xong không còn báo chờ / quá hạn ở bất kỳ đâu (badge, Công việc, chuông — một hàm).
- D2 đồng ý: chữ "Cần bàn giao"; tắt → chỉ chuông GVCN nguồn · TVV · BPXL. Chuyển lớp / đổi GV GIỮ mặc định BẬT (N153 ②).
- D3 SỬA: L34 mặc định TẮT (tắt → chỉ chuông); L32 (HV mới / lộ trình mới) mặc định BẬT. PTA gom hỏi chủ SP; đổi = một hằng số.
- XM-1 đồng ý: Bàn giao chuyển lớp lẻ = L33 (`hanChuNhat`); bỏ mốc 7 ngày QT chỉnh (cấu hình cũ để lại, ghi PR). Cuối khoá giữ mốc Final.
- XM-2 đồng ý làm trong PR này: tính khi đọc, KHÔNG thêm câu theo dòng (gộp Head / GĐCN theo chi nhánh, GVBM theo lớp đã nạp); đo /my-work, badge, Công việc trước | sau, trần ở tocDoDuong.ts.


**D1 — Việc chính = một việc giao tay (`tasks`) do máy tạo**, không bảng / panel mới:
`tasks` đã có đủ khung chung của L02 + L07 (người giao = `created_by`; sửa hạn, đổi phụ trách, theo dõi `viec_theo_doi` loai `van_hanh`,
Khẩn, mô tả `note` hiển thị định dạng N156, lịch sử, Xoá → Thùng rác + Hoàn tác, Dừng hẳn, việc con `parent_task_id`), đã hiện ở Công việc + panel.
Thêm 2 cột `tasks.tuyen_loai`, `tasks.tuyen_khoa` (migrate nhỏ, NULL cho việc cũ) nối việc chính với tuyến:
- L30: `('chuyen_lop', lệnh)` — việc con = 3 việc sẵn có (bước của tuyến `chuyen_lop`), panel việc chính hiện khối Tuyến sẵn có (KhoiTuyen).
- L31: `('doi_gv', việc Nhận thông tin)` — 2 việc con sẵn có.
- L32 / L34: `('hv_moi', HV)` … — việc con = 2 việc giao tay con (GVCN · BPXL) — cùng khung, không gì mới.
- Người giao + phụ trách việc chính = người bấm (L01). Hạn việc chính = max hạn con lúc tạo, lưu một lần (L03).
- Theo dõi lúc tạo: Head CN + GĐCN chi nhánh + GVBM của HV (việc về HV) + người giữ từng việc con (L04, L04a) — chèn MỘT câu `viec_theo_doi`.
- Tự xong: việc con cuối cùng xong → việc chính xong (lịch sử "Tự xong theo việc con"), như SOS. Lệnh huỷ → việc chính Dừng hẳn (hệ thống); khôi phục → mở lại.

**D2 — Ô "Cần bàn giao"** = ô "Tạo Bàn giao" sẵn có (#2730, đổi chữ; không thêm ô thứ hai). Tích: như nay + việc chính. Không tích: không Bàn giao,
không TVV, không BPXL, không việc chính → chỉ thông báo (chuông) cho người lẽ ra nhận việc (GVCN lớp nguồn · TVV · BPXL lớp đích).

**D3 — L34** (bảo lưu / tạm dừng · quay lại · mở lớp mới): ô "Tạo việc" trong hộp sẵn có, mặc định TẮT (đổi HV hằng ngày, việc không ảnh hưởng đầu ra → không thêm việc
khi không chọn); tắt → thông báo người nhận đề xuất ở L34. Tích → việc chính + việc con giao tay như L32.

## 3. Xung đột / câu hỏi
- **[XM-1]** L33 nói hạn mọi việc L30 / L31 = công thức Chủ nhật; Bàn giao chuyển lớp đang 7 ngày và QT chỉnh được (`QTV2-HAN`). Đề xuất: chuyển lớp lẻ → L33; Cuối khoá giữ mốc Final (`mocLoTrinh`).
- **[XM-2]** "Quy tắc chung cho mọi tuyến, cả SOS / Case": SOS đã đúng L01 (GVCN). Case: N154 (08/12) "chỉ Head sửa người phụ trách" ≈ L02 (Head = người giao). Theo dõi mặc định SOS / Case
  (Head CN + GĐCN + GVBM) chưa có — đề xuất làm ở PR này bằng cùng hàm `theoDoiMacDinh` (tính khi đọc, 0 dòng mới), nếu PTA đồng ý.

## 4. Điểm nối cho S5 `thong-bao`
- Không tích "Cần bàn giao" (L30): `baoKhongBanGiao` trong `classes/lienPhongBan.ts` (gọi cuối `dongBoLienPhongLenh`) — `notify` kind `giao_viec`, khoá `cl-khong-bg:{lệnh}`; S5 đổi chữ / kênh ở đây.
- Không tích "Tạo việc" (L32 / L34): `tuyenLe` trong `worklist/tuyenLe.ts` — `notify` kind `giao_viec` cho GVCN + BPXL lớp, khoá `tuyen-le:{loai}:{khoa}:{người}:{ngày}`.
- Tạo việc chính: `taoViecChinh` (`worklist/tuyenChinh.ts`) — audit `mgmt_task.create`; việc con giao tay báo qua `baoTheoDoi(..., suKien 'giao')`.
- Tự xong / mở lại / Dừng hẳn việc chính: `ghiTienDo` (`tuyenChinh.ts`, một câu sửa + một câu lịch sử cho lô); chuông đổi tiến độ (nếu S5 cần) gắn ở đây.

### [XM] ghi khi làm L31–L34 (08/12)
- [XM] Hạng mục (`HANG_MUC` trong `tuyenChinh.ts`) của loại lẻ hv_moi / lo_trinh_moi / quay_lai / tam_dung / lop_moi: tạm xếp theo nhóm Học viên / Lớp — PTA xem có cần mục riêng.
- [XM] HV mới: MỘT việc chính mỗi LÔ thêm HV (khoá = nhật ký lô, mô tả liệt kê từng em), không một việc mỗi HV.
- Lộ trình mới qua "Bước tiếp" (hocLai) dùng mặc định BẬT khi web chưa gửi ô.
- Migrate OV-13l thành bước rỗng: ép hạn ≥ 7 ngày trái L33 (XM-1), giữ thì mỗi lần migrate dời hạn lệnh mới.
- XM-2 (theo dõi mặc định SOS / Case): PTA đồng ý tách PR sau (08/12, PTA ghi Việc để sau) — Case chưa nằm trong "Đang theo dõi"; SOS khung thiếu GVBM. Migrate OV-13l rỗng: PTA đồng ý (L33 thắng), ghi trong mô tả PR.
- ponytail (ghi vào mô tả PR): Hoàn tác chung `daoLai` không gọi hook tuyến lẻ (chỉ các Hoàn tác riêng của thêm HV / học lại / tạm dừng / quay lại) · `quetViecChinh` chỉ bắt việc đang mở · `tuyenLe` vài câu mỗi lớp khi tạo nhiều lớp (lô ≤ trần dòng tạo lớp, hiếm).

## 5. Ý 17.4 — thao tác khác nên có tuyến / việc lẻ (gửi PTA gom hỏi chủ SP, KHÔNG tự làm)
Rà mọi đường ghi HV / lớp (`routes/index.ts`, 08/12). Đã có: chuyển lớp L30 · đổi GV L31 · thêm HV / lộ trình mới L32 · tạm dừng / bảo lưu · quay lại · mở lớp mới L34 · mở lại lớp (`deViec` sẵn).
Luật "đầu ra trước": chỉ đề xuất VIỆC khi có người phải làm gì để HV có lịch / điểm / PH biết; còn lại chỉ chuông hoặc không gì.

| # | Thao tác (đường) | Đề xuất | Lý do |
|---|---|---|---|
| 1 | Kết thúc học HV (`status` finished → Lưu trữ) | Ô "Tạo việc" như L34, mặc định TẮT: việc chính + TVV báo PH · BPXL gỡ lịch MT còn lại; tắt → chuông GVCN · TVV · BPXL | HV rời hẳn: lịch MT còn treo, PH cần biết; hiếm, cùng mẫu L34 |
| 2 | Kết luận FT Đạt / Không đạt kỳ vọng (`ket-luan-ft`) | Không đạt → chuông TVV (không việc); hoặc việc lẻ "Trao đổi với PH · kết luận FT" nếu chủ SP muốn chắc PH được báo | Ảnh hưởng HV có lên FT không — PH nên biết; câu hỏi cho chủ SP |
| 3 | Đổi tuần bắt đầu / mốc kiểm tra lớp (`classes/:id/progress`) | Chuông GV lớp · BPXL · TVV khi MT dời (gộp vào L43 của S5, mức lớp); không việc | Lịch thi cả lớp đổi; máy đã tự dời MT — chỉ cần biết |
| 4 | Sửa thông tin cả lớp có MT dời (`sua-ca-lop`) | Như 3: chuông khi có MT dời | Cùng hậu quả với 3 |
| 5 | Đổi TVV của HV (`PATCH students`) | Chuông TVV mới (+ TVV cũ); không việc | Việc TVV đang mở đã tự chuyển (`theoTvvHienTai`); không ảnh hưởng đầu ra |
| 6 | Kết thúc lớp (`ket-thuc`, chỉ QT) | Chuông GV lớp · BPXL; không việc | Bước tiếp từng em đã có ở Cuối khoá |
| 7 | CVXL nhận / bỏ / gán hộ lớp (`xep-lich`) | Chuông người nhận mới; không việc | Chỉ đổi người làm |
| 8 | GVCN đề xuất chuyển lớp (`de-xuat-chuyen-lop`) | Giữ (đã là việc duyệt của QL; duyệt = lệnh → L30) | Đã có tuyến |
| 9 | Xoá HV / xoá lớp / sửa hồ sơ thường | Không gì | Sửa sai dữ liệu; đã có Thùng rác + Hoàn tác |

Khuyến nghị: chỉ #1 thành tuyến (ô mặc định TẮT, cùng mẫu L34); #2 hỏi chủ SP; #3–#7 làm ở S5 (chuông), không thêm việc.

- **Chủ SP chốt 08/12 (N177, plan.md #2786) ý 17.4 #1:** Kết thúc học bình thường → KHÔNG việc, chỉ chuông (S5 lo chuông). Dừng học GIỮA CHỪNG (chưa thi thật) → ô "Tạo việc" như L34 (việc chính + TVV báo PH + BPXL gỡ lịch MT còn lại); không tích → chỉ chuông. Làm SAU PR ① (cùng nhánh PR ② hoặc PR nhỏ riêng). #2 (kết luận FT) giao S5.

  - **Máy chủ N177 xong 09/12 (nhánh `claude/n177-dung-hoc`):** giữa chừng = lộ trình đang chạy chưa có KQ thi thật (điều kiện của `cotSauThi`) VÀ lớp đang học chưa kết thúc (`trangThaiHv.ts` `dungGiuaChung`, một câu). Xem trước Kết thúc trả `giuaChung: true` → web hiện ô "Tạo việc" (mặc định TẮT, `TAO_VIEC_MAC_DINH.dung_hoc`). Tích → `tuyenLe('dung_hoc')` SAU khi ghi trạng thái: việc chính "Dừng học · HV" + con "TVV báo PH" (TVV của em) · "BPXL gỡ lịch MT còn lại"; người nhận việc không nhận thêm chuông Kết thúc học (`boChuongKetThuc` trong `gomKetThucHoc`), GVCN vẫn chuông. Hoàn tác Kết thúc → Dừng hẳn (`dungTuyenLe`). Hàng loạt không có ô (như L34). Kiểm TLE-11. Web (ô trong hộp Kết thúc) → S4.

## 6. Tiến độ
- 09/12 đêm: #2797, #2802 đã merge. **Web N177 (S3, nhánh `claude/n177-web`)**: ô "Tạo việc" trong hộp Kết thúc học khi `giuaChung` (một em, tắt sẵn), `khop-khac-n177.md`, ảnh cặp ở scratchpad. Bấm thử lưu + Hoàn tác đạt; chờ chủ SP duyệt ảnh.
- 09/12 (trạng thái, PTA nhắn): **máy chủ xong, web chờ S4** — #2797 tên ghi đè (gộp main daffac9ad, 515 phép + tốc độ đạt; đo: tự thêm lại theo dõi 40 câu, thêm 20 người 34 / 36) · #2802 N177 (TLE-11; nhóm liên quan 930 phép + tốc độ 93 đạt). Hàng check: #2797 trước, #2802 sau — chờ PTA nhắn lượt; lúc chạy check bỏ nháp, phần máy chủ merge trước. Web (ô sửa tên + lịch sử `ten`; ô "Tạo việc" hộp Kết thúc khi `giuaChung`) PTA giao S4.
- 09/12: đọc hiện trạng, soạn thiết kế, nhắn PTA D1–D3 + XM-1 XM-2.
- 09/12: D2 phần máy chủ xong (commit WIP): lệnh "Từ tuần" không hạn bàn giao = `tat` → không việc TVV / Nhận thông tin (đang mở thì đóng `system_khong_ban_giao`, bật lại mở lại), chỉ chuông. Kiểm `S3-L30` (prChuyenLopSuaSai) đạt. Chờ PTA chốt D1 D3 XM.
- 08/12: D1 + L31 + L32/L34 máy chủ xong (commit 9a9464eaa, 43ebe0b4a, 33b1f2cc3); kiểm prTuyenLe + LPB-10 (L31) đạt, trần TRAN_TUYEN_LE (tích +18 câu). PTA: XM-2 tách PR sau; check lượt 4 (sau S2 → S1 → S9).
- 08/12: rà `/code-review high` (commit 0e5b69cd9): xoá việc con → đồng bộ việc chính (xoá hết = giữ mở, khôi phục = mở lại); Hoàn tác tạm dừng / quay lại chỉ dừng việc của lần đó (lọc `created_at` ≥ lúc ghi); trùng việc đang mở → chuông; `taoViec` lạ → 400. Thêm TLE-7 · TLE-8; nhóm liên quan 592 phép đạt. Đang `/security-review`, soạn PR.
- 08/12: chủ SP đồng ý mặc định ô sinh việc — chuyển lớp / đổi GV BẬT, L32 BẬT, L34 TẮT (khớp code: `lenhChuyen.ts` banGiao mặc định bật, `phanCongGv.ts` banGiao mặc định bật, `TAO_VIEC_MAC_DINH`). Giao diện tuyến: S4 `cong-viec-ui` theo `thiet-ke/v35/cong-viec.html` e1–e5; S3 chỉ còn PR máy chủ L30–L34 sau lượt check 4.

## 7. N167 — một logic tuyến cho mọi tuyến (PTA giao 08/12 tối; bảng để PTA xem TRƯỚC khi code)

Vai: **NG** người giao tuyến (người khởi đầu) · **GC** người giữ việc chính · **PT** người phụ trách bước / việc con · **QL** Head / QT / CX của chi nhánh · **GĐ** GĐCN · **M** máy.
✗ = không có đường. Kiểm kê code 08/12 (`yThuc/tuyen.ts`, `worklist/giaoViec.ts` khung chung, `mgmttasks.ts`, `yThuc/sosCha.ts`, `cases/`).

### 7.1 Hiện trạng (ai làm được gì)

| Tuyến · mục | Tên | Mô tả | Hạn | Phụ trách | Theo dõi | Khẩn | Xoá / bỏ | Hoàn tác | Lịch sử |
|---|---|---|---|---|---|---|---|---|---|
| Việc chính `tasks` (Chuyển lớp, Đổi GV, HV mới…, Giao việc) | QL | QL | QL · NG · PT (chỉ nhận: đề nghị) | QL · PT chuyển | QL · NG · PT | QL · GĐ · NG | QL · NG, chỉ khi chưa cập nhật + không con; Chuyển lớp / Đổi GV: ✗ (Dừng hẳn) | đổi người 60 s · Thùng rác | thiếu tên, mô tả |
| Việc con tay (`parent_task_id`) | QL · GC | QL · GC | QL · NG · GC | QL · GC · PT chuyển | QL · NG · PT · GC | QL · GĐ · NG | QL · NG (GC ✗) | như trên | như trên |
| Việc chính SOS (tính khi đọc) | ✗ | GVCN · QL | GVCN · QL | ✗ (cố định GVCN) | GVCN · QL | QL · GĐ | ✗ | Hoàn thành ↔ mở lại | `viec_giao_lan` |
| Report vi phạm — không việc chính; bước xử lý · duyệt · thực hiện · Trao đổi PH · trả lại · thu hồi | ✗ | PT · QL · NG | theo loại (bao_ph: TVV · GVCN · NG · QL) | PT · QL · NG | PT · QL · NG | NG · QL · GĐ | riêng từng bước: bỏ bao_ph · rút trả lại · thu hồi / xoá nháp xử lý · xoá vi phạm → Thùng rác | đổi người · trả lại · thu hồi · xử lý 60 s | `viec_giao_lan` + `viec_han_lan` |
| SOS bước (phối hợp, Trao đổi PH, meeting xếp lịch / kết quả) | ✗ | như trên | như trên (`suaHanPhoiHop`) | như trên | như trên | như trên | bỏ phối hợp · huỷ meeting (khôi phục) · bỏ bao_ph | đổi người · mở lại | như trên |
| Chuyển lớp: Bàn giao GVCN · GVBM | ✗ | PT · QL · NG | PT · NG (+QL) | PT · QL · NG | như trên | NG · QL · GĐ | GVCN: QL · GĐ → Thùng rác; GVBM ✗ | mở lại · Thùng rác | như trên; hạn hai nguồn (`han_chon` ≠ `lenh.han_gvcn`) |
| Chuyển lớp / Đổi GV: Trao đổi PH (TVV) · Nhận thông tin (BPXL) | ✗ | như trên | như trên | như trên (+ lead BPXL) | như trên | như trên | bao_ph: Bỏ (NG ✗) · nhan_tin ✗ (máy tự bỏ) | mở lại | như trên |
| Đổi GV: Bàn giao đổi GV | ✗ | như trên | như trên | như trên | như trên | như trên | QL · GĐ → Thùng rác | Thùng rác | như trên |
| Case | người sửa Case (SOS_EDIT môn, người báo, chủ, QL) | như trên | ✗ (máy) | Head · QT (N154) | SOS_EDIT | QL · GĐ | QL ngay; người sửa: Case báo tay ngay, còn lại "xin xoá" | Thùng rác · mở lại | `sos_case_history` |
| PA · Kết quả PA | theo vai / người giữ | như trên | ✗ (chỉ xếp bù +1 tuần) | qua `suaPa` | ✗ | QL · GĐ | `quyenXoaPa` (PA quy chế: xin xoá); KQ nhiều chặn | thêm PA ~10 s · Thùng rác · hoàn tác KQ | sửa PA · audit |

Lỗ hổng chính: không bước nào sửa tên được · NG / GC không sửa tên, mô tả việc chính · Dừng hẳn việc chính không dừng các bước của tuyến · việc chính SOS không đổi người, không bỏ được · nhan_tin, Bàn giao GVBM không bỏ tay được · sửa tên / mô tả không ghi lịch sử, không Hoàn tác · xoá bị chặn khi đã có cập nhật / có việc con.

### 7.2 Đích — một luật (đề xuất S3)

| Thao tác | Việc chính của tuyến | Bước / việc con | Vai khác |
|---|---|---|---|
| Tên · mô tả · hạn · phụ trách · theo dõi · Khẩn | NG · GC · QL (+ GĐ) | NG · GC · QL (+ GĐ) trên MỌI việc của tuyến · PT trên việc của mình | máy chủ 403 |
| Bỏ / xoá | Việc tay (Giao việc, tuyến lẻ): Xoá → Thùng rác CẢ CÂY, khôi phục cả cây. Việc máy sinh (SOS, Chuyển lớp, Đổi GV): **Bỏ** = Dừng hẳn việc chính + mọi bước còn mở; **Mở lại** trả lại đúng các bước đã bỏ cùng lượt | việc tay: Xoá → Thùng rác; bước máy sinh: Bỏ (Dừng hẳn) + Mở lại | 403 |
| Hoàn tác | mọi lần ghi ở trên trả `dao`; web hiện Hoàn tác ngay sau khi ghi | như cột trái | — |
| Lịch sử | một luồng `viec_giao_lan` (thêm tên, mô tả, bỏ / mở lại) | như cột trái | xem chỉ đọc (L06a) |

- Tên bước máy sinh: tên riêng ghi đè (mặc định = tên máy), lưu chung một chỗ theo (loai, id).
- Nghiệp vụ gốc (lệnh chuyển lớp, lịch đổi GV, vi phạm, Case) KHÔNG xoá qua nút việc — giữ đường riêng; bỏ việc không đổi việc HV chuyển lớp.
- Máy chủ: MỘT hàm quyền `quyenTuyen(p, viec)` → {sửa, xoá} cho khung chung, tính từ dòng đã đọc (0 câu thêm); mỗi đường có test quyền (vai liên quan được, vai khác 403).
- Bấm bước mở đúng panel: giữ `moBuocChung` + `viecCuaBuoc`; thêm bước của Chuyển lớp, Đổi GV, tuyến lẻ vào `NHOM` (phần web: S4).

### 7.3 [XM] cần PTA / chủ SP chốt trước khi code
1. **PT sửa hạn việc của mình:** N167 "luôn sửa" ≠ luật cũ "người chỉ được giao thì Đề nghị hạn". Đề xuất: bước máy sinh → PT sửa thẳng; việc giao tay → giữ Đề nghị hạn (người giao quyết), vì giao việc có hạn là ý của người giao.
2. **GĐCN có trong QL không?** Hiện chỉ có Khẩn + xoá Bàn giao. Đề xuất: có (cùng tầng Head ở tuyến việc).
3. **Case: đổi người phụ trách** — N154 "chỉ Head" (08/12) vs N167 "vai liên quan". Đề xuất giữ N154 cho Case (Head là người giao Case theo L01), mở thêm: theo dõi, Khẩn cho người giữ Case.
4. **Case / PA thành tuyến?** Case chưa có trong `LOAI_TUYEN`, PA không sửa hạn tay, không theo dõi. Đề xuất đợt này: PA thêm sửa hạn + theo dõi + Khẩn qua khung chung; Case giữ panel riêng (không dựng tuyến).
5. **Xoá việc tay đã có cập nhật / có việc con:** đề xuất cho NG · QL xoá (Thùng rác 30 ngày, xác nhận nêu số cập nhật + việc con); PT chỉ Dừng hẳn.
6. **Bỏ việc chính Chuyển lớp / Đổi GV** (thay cho xoá — xoá thì máy tạo lại, đã chặn ở PR L30–L34): Bỏ = Dừng hẳn cả tuyến, lệnh vẫn còn. Đồng ý?

Ước lượng: lớn (khung quyền chung + ~9 đường + test quyền từng đường) → đề xuất chia 2 PR máy chủ: ① khung quyền + lịch sử + Hoàn tác + tên ghi đè (mọi loại khung chung) ② Bỏ / Mở lại cả tuyến + xoá cả cây + PA.

### 7.4 PTA chốt 08/12 (đã ghi dòng N167 plan.md) — hướng 7.2 đạt
1. Bước máy sinh → PT sửa hạn thẳng; việc giao tay → PT Đề nghị hạn, người giao quyết.
2. GĐCN cùng tầng QL.
3. Case đổi phụ trách giữ N154 (Head); thêm theo dõi + Khẩn cho người giữ Case.
4. PA thêm hạn / theo dõi / Khẩn qua khung chung; Case giữ panel riêng.
5. NG · QL xoá việc tay kể cả đã có cập nhật / việc con → Thùng rác cả cây, khôi phục cả cây; xác nhận nêu số cập nhật + số việc con. PT chỉ Dừng hẳn.
6. Bỏ = Dừng hẳn cả tuyến + Mở lại; lệnh vẫn còn.

Chia 2 PR máy chủ (①, ② như trên). **PR ① tách từ main SAU khi PR L30–L34 merge.** Mỗi PR: mục "Tốc độ + compute" (quyền tính từ dòng đã đọc, 0 câu thêm; đo trước / sau các đường /my-work) · test quyền từng đường · `/security-review` + `/code-review high`.

### 7.5 N167 PR ① máy chủ — phần quyền đã làm (nhánh `claude/tuyen-quyen-n167`, chồng lên `claude/theo-doi-mac-dinh`, 08/12)
- `giaoViec.quyenTuyen(p, v)` = người phụ trách · Head / QT / CX / GĐCN (`quanKhanCn`) · người giao · người giữ việc chính (`giuChinh`). Áp OR lên luật cũ cho đổi người, theo dõi, hạn, mô tả, Khẩn (không bớt quyền cũ nào).
- Người giữ việc chính: việc của lượt SOS = GVCN / Head của HV (`quanYThucNho`, cùng cờ `chaCuaLuot.coTheSua`); Chuyển lớp / Đổi GV (Trao đổi PH của lệnh · Nhận thông tin · Bàn giao chuyển lớp · Bàn giao đổi GV) = người phụ trách việc chính `tasks` còn mở, còn hoạt động ở chi nhánh việc. +1 câu, chỉ khi các điều kiện rẻ hơn không đạt; nhớ trên đối tượng việc (request ghi không nhớ `nho`).
- Đường hạn riêng (`suaHanBaoPh`, `suaHanPhoiHop`) nhận `daKiem` từ `/giao-viec/:loai/:id/han` (đã kiểm `quyenTuyen`); đường cũ `/y-thuc/bao-ph/:id/han`, `/phoi-hop-sos/:id/han` giữ luật riêng.
- Việc vận hành / việc chính (`mgmttasks`): người giao (còn hiệu lực) sửa theo danh sách trắng như người giữ việc cha (tên, mô tả, hạn, người, theo dõi); người phụ trách + tên, mô tả; Khẩn + người phụ trách, người giữ việc cha. Cờ mới `viewer.canSuaTen` (web S4 nối); `canDoiNguoi` + người giao.
- GĐCN mang `roleKey: 'manager'` (VAI_NHU) nên đã nằm trong `vaiQuanLy` / `quanLyVanHanh` — không cần thêm.
- Test: `prN167Quyen` (4 ca); sửa test luật cũ theo N167: KHAN-1, KHAN-2 (người nhận bật Khẩn), prBaoPh0 TUYEN-1 (người giao việc con sửa được), prVanHanh VH1-3 + prN119 N119-5 (người phụ trách sửa tên → đổi sang trường quản lý 403).
- Tốc độ + compute: đường đọc /my-work không đổi (quyền chỉ ở panel / ghi). GV1-HT tự thêm lại theo dõi 38 câu (= trước); `GET /mgmt-tasks/:id` TVV 18 câu (= trước, cờ Khẩn dùng lại `q`). tocDo 93/93 đạt.
- **[XM] cho PTA:** (1) 7.4.1 "bước máy sinh → PT sửa hạn thẳng" trái N119 ② (TVV / BPXL nhận việc con SOS theo luật chỉ đề nghị hạn — test CVC-1/2). Chưa đổi, giữ N119 ②; chốt thì bỏ nhánh `att` trong `chiDeNghiHan`. (2) Tên ghi đè bước máy sinh: hiện ở danh sách (/my-work, tuyến, Đang theo dõi) cần JOIN bảng tên vào các câu đường nóng — đề xuất làm cùng PR ② hoặc PR riêng có số đo; Hoàn tác tên / mô tả / hạn / Khẩn = ghi ngược bằng so-và-đổi (`…Cu`), không cần `ghi_dao`. (3) Bàn giao môn (`ban_giao_mon`) chưa có người giữ việc chính (chưa rõ nối tuyến nào).
- **PTA chốt 08/12:** (1) theo N167: việc / bước MÁY sinh theo tuyến (việc con SOS của TVV / BPXL) → người phụ trách sửa hạn thẳng (lịch sử, chuông người theo dõi); người nhận qua giao tay vẫn N119 ② Đề nghị hạn — ĐÃ LÀM (`chiDeNghiHan` bỏ nhánh `att`; CVC-1/2, N167-3 sửa theo, CVC-2 giữ một phép giao tay → chỉ đề nghị; 434 kiểm đạt). (2) Tên ghi đè tách PR riêng (hoặc gộp PR ②) có số đo trước / sau trên /my-work, tuyến, Đang theo dõi; PR ① chỉ quyền + lịch sử + Hoàn tác (so-và-đổi). (3) `ban_giao_mon` chưa hỏi lại — để PR sau.

### 7.6 PR tên ghi đè (nhánh `claude/ten-ghi-de`, chồng lên `claude/tuyen-quyen-n167` #2792 nháp — 08/12)
- Thiết kế S3: bảng `viec_ten (loai, ref_id, ten, sua_boi, sua_luc, PK(loai, ref_id))` — chỉ dòng ĐÃ đổi tên; `ten` = phần tên việc (không " · HV"); về tên máy = xoá dòng.
- Đọc: `tenGhiDe()` nhớ theo tiến trình (`nhoThamChieu`, trigger `tg_tc_viec_ten_*` tăng phiên bản `tham-chieu`; thêm `viec_ten` vào `NGUON_THAM_CHIEU`) → 0 câu ở /my-work (`ganKhan` đổi `tieuDe`), tuyến (`dungLo` đổi `buoc.ten`), Đang theo dõi, panel (`docViec.tieuDe`), chuông.
- Ghi: `PUT /giao-viec/:loai/:id/ten` `{ ten, tenCu }` so-và-đổi (409), quyền = `coTheSuaMoTa` (N167 `quyenTuyen`), lịch sử `viec_giao_lan` truong `ten`, audit; Hoàn tác = gửi lại tên cũ. Khối thêm `tenMay` · `tenRieng` · `coTheSuaTen`. Web: S4.
- Dọn: thêm `viec_ten` vào mọi nơi dọn `viec_mo_ta` (donViec, xoaHocVien, xoaKetThucLop, thungRac, xoaTaiKhoan, prN166).
- **09/12 xong:** #2792 sửa P2 (requireDoc trước mọi đường ghi + giuChinh) · P3 (người giao VH = lần đổi người gần nhất; việc khép chỉ QL VH sửa hạn), commit 9d2f8288c, test N167-5/6/7. PR tên ghi đè **#2797** (nháp, base #2792): suaTen có requireDoc; viec_ten trong schema.sql sau khối GV-1; prN166 KHÔNG thêm; trần tocDoDuong tuThemLaiTheoDoi 42, themTheoDoi20 38. Test riêng 443/443, tocDo 93/93; check đầy đủ chờ lượt. Tiếp: N177 (mục 5).

## 8. Ai tự vào theo dõi — loại việc × vai (PTA giao 08/12, chủ SP hỏi; làm ở PR ① N167, thay XM-2)
Luật: L04 (Head CN + GĐCN; việc về một HV thêm GVBM) · L04a (người có việc con / bước phải làm theo dõi việc chính tới khi xong) · bảng L01a (`luat-cong-viec.md` 83–96).
Ký hiệu: ✓ có · ✗ không · — không áp dụng · **T** = THIẾU so với luật. "lưu" = dòng `viec_theo_doi`; "đọc" = tính khi đọc.

### 8.1 Hiện trạng (main + nhánh S3, đọc code 08/12)
| Loại việc | Head CN | GĐCN | GVBM | GVCN | Người giao | Việc con / bước (L04a) | Cách |
|---|---|---|---|---|---|---|---|
| Việc giao tay `tasks` | ✗ (L01a: người giao tự chọn) | ✗ | — | — | ✓ | ✗ **T** | lưu, một câu / người (`mgmttasks.ts` 1106) |
| Việc con giao tay (kể cả con của SOS) | ✗ | ✗ | ✗ | ✗ | ✓ | người làm con KHÔNG vào cha **T** | lưu |
| Việc từ Meeting / báo cáo đơn vị (`teacher_task`) | ✓ mọi Head + Head hệ thống | ✗ **T** | ✗ | ✗ | ✗ | — | lưu; KHÔNG hiện ở tab Đang theo dõi (lọc `branch_ops`) **T** |
| Việc chính `chuyen_lop` / `doi_gv` (S3) | ✓ | ✓ | ✓ GV lớp nguồn; lớp đích ✗ **T** | ✓ | — (= phụ trách) | chỉ người giữ bước LÚC TẠO **T** | lưu một câu / lô, nguồn `tay` (đổi vai không chuyển theo **T**) |
| Việc chính L32 / L34 (S3) | ✓ | ✓ | ✓ GV lớp | ✓ | — | ✓ GVCN · BPXL nhận thông tin | lưu một câu / lô |
| `bao_ph` vi phạm | ✓ | ✓ | chỉ GV ghi vi phạm; GVBM khác ✗ **T** | ✓ (chuyển theo) | — | — | lưu một câu |
| `bao_ph` khác (SOS TVV · Báo lại · Tình hình · Chuyển lớp) | ✓ | ✓ | ✗ **T** | một phần | ✓ | — | lưu |
| `phoi_hop` (việc GVCN của SOS) | ✗ **T** | ✗ **T** | ✗ **T** | — | chỉ khi đổi người | — | lưu |
| Việc chính SOS | ✗ **T** | ✗ **T** | ✗ **T** | — | — | ✗ **T** | — (chỉ thêm tay) |
| `meeting` (xếp lịch · kết quả) | ✓ một Head | ✗ **T** | ✗ **T** | ✓ | — | ✓ TVV | lưu, một câu / người |
| `tra_lai` · `xu_ly` · `da_thuc_hien` | ✗ **T** | ✗ **T** | ✗ **T** | một phần | ✓ | — | lưu |
| `nhan_tin` (nhận thông tin chuyển lớp / đổi GV) | chỉ khi lớp không GVCN | ✗ **T** | ✗ | ✓ | ✓ | ✓ CVXL | lưu một câu |
| 8 loại khung (bàn giao, bàn giao môn / GV, bước tiếp, thi thật, bổ sung hồ sơ, chốt lộ trình, xếp lịch MT) | ✓ khi đã giao | ✓ khi đã giao | ✗ **T** (việc về một HV) | ✗ | ✓ | — | **đọc** (`theoDoiMacDinhKhung`) |
| Case | ✗ **T** | ✗ **T** | ✗ **T** | ✗ **T** | ✗ | ✗ | chỉ thêm tay; tab: có |
| PA | không có ô theo dõi **T** | | | | | | tab: không có **T** |
| Chấm / nhập điểm · Báo cáo PH | ✗ | ✗ | ✗ | ✗ | — | — | đúng L01a ("không có") |
| Tuyến `LOAI_TUYEN` (vi phạm, phối hợp, tình hình, cấp bậc, chuyển lớp, đổi GV) | qua việc con | qua việc con | ✗ | qua việc con | — | chỉ người ĐÃ làm bước (60 ngày); người chờ tới lượt ✗ **T** | **đọc** |
| Quá hạn ≥ 7 ngày | Lead của vai, không có thì Head (`qua_han`) | ✗ | — | — | — | — | lưu, một câu / việc |

Ghi chú hiện trạng: GVBM gần như chỉ có ở việc chính tuyến S3 · Head chọn ba kiểu khác nhau (một Head / mọi Head CN / cả Head hệ thống) · GĐCN chỉ ở `bao_ph`, việc chính tuyến, việc khung · nhiều chỗ ghi một câu / người (`themTheoDoiDong`, `setFollowers`, `quaHan`).

### 8.2 Đích (đề xuất S3 — chờ PTA chốt)
- **Một hàm `theoDoiMacDinh(viec)` tính KHI ĐỌC cho mọi loại** (mở rộng `theoDoiMacDinhKhung`), không ghi dòng mặc định: Head CN + GĐCN của chi nhánh việc (từ `headGdcnO` đã nạp theo chi nhánh) · GVBM của HV khi việc gắn một HV (GV lớp đang hiệu lực — gộp một lượt cho cả trang / panel từ dữ liệu lớp đã nạp) · GVCN theo cột L01a (Case + PA, vi phạm) · người giao · L04a: người giữ việc con / bước đang mở hoặc đã làm (từ dòng việc con đã đọc). Đổi Head / GV / GVCN thì tự đúng, không cần đồng bộ.
- `viec_theo_doi` chỉ còn: thêm tay (`tay`) + **dòng "Bỏ theo dõi" của người mặc định** (cần để người mặc định tự bỏ được — [XM-T1]).
- Theo loại (theo L01a): SOS + việc con SOS → Head CN · GĐCN · GVBM · L04a · Case / PA → + GVCN · Vi phạm → cả bốn vai · Bàn giao / chuyển lớp → Head CN · GĐCN (+ GVBM khi một HV) · HV mới / lộ trình mới → Head CN · GĐCN · GVBM · Việc giao tay → người giao chọn + L04a cho việc con · Chấm điểm / báo cáo PH → không.
- Tab "Đang theo dõi" thêm PA và việc Meeting `teacher_task`; việc chính tuyến S3 đổi dòng lưu `tay` lúc tạo → mặc định tính khi đọc (bỏ câu ghi theo dõi trong `taoViecChinh`).
- Tốc độ + compute: mục tiêu 0 câu thêm trên /my-work, badge, Công việc (vai + GV lớp đã có trong dòng đọc / bộ nhớ request); đo trước / sau trong PR ①; bớt được các câu ghi một câu / người khi tạo việc.

### 8.3 [XM] cho PTA
- **T1** Người mặc định muốn "Bỏ theo dõi" một việc: giữ (lưu dòng bỏ) hay không cho bỏ? Đề xuất: cho bỏ, lưu một dòng.
- **T2** Dòng mặc định đã lưu từ trước (`head` / `cx` / `gvcn` / `tvv` / `gv_ghi` / dòng `tay` của việc chính S3): giữ nguyên làm dữ liệu cũ, hàm đọc hợp hai nguồn (không migrate xoá) — đề xuất.
- **T3** Quá hạn ≥ 7 ngày (Lead / Head) giữ như hiện tại (ngoài L04)?
- **T4** Việc giao tay thường (không tuyến): L01a ghi "người giao tự chọn" → KHÔNG thêm Head / GĐCN mặc định, chỉ L04a cho việc con. Đúng ý?

### 8.4 PTA chốt 08/12 — hướng 8.2 đạt (làm ở PR ①, chồng lên nhánh L30–L34)
- Một hàm `theoDoiMacDinh` tính khi đọc, 0 câu thêm trên /my-work · badge · Công việc; đo trước / sau trong PR ①.
- T1: cho bỏ — lưu một dòng "bỏ"; người đó thêm lại được (không khoá cứng). T2: giữ dòng cũ, hàm đọc hợp hai nguồn, không migrate xoá.
  T3: giữ quá hạn ≥ 7 ngày như hiện tại. T4: việc giao tay thường chỉ người giao chọn + L04a cho việc con.
- Thêm: chuyển lớp / đổi GV → GVBM của cả lớp NGUỒN và lớp ĐÍCH. Người chờ tới lượt trong tuyến (đã có bước, chưa làm) cũng theo dõi việc chính (L04a).
  Không lưu theo dõi nguồn `tay` lúc tạo việc chính nữa (bỏ câu ghi trong `taoViecChinh`).
- Trần PR L30–L34: PTA chấp nhận (chi phí cố định mỗi lô; huỷ nhiều lệnh +3 câu / lệnh — ghi rõ tăng theo số lệnh).

### 8.5 N173 — Admin chi nhánh (`office_admin`) theo dõi việc VẬN HÀNH lớp (chủ SP 08/12, PTA chuyển)
Chủ SP: Admin theo dõi việc liên quan vận hành lớp học (HV mới, báo cáo…), việc học thuật thì không. Admin của CHI NHÁNH việc, tính khi đọc trong `theoDoiMacDinh`.
| Loại việc | Admin CN | Ghi chú |
|---|---|---|
| Việc chính HV mới / lộ trình mới / quay lại / tạm dừng / lớp mới (L32 / L34) | ✓ | vận hành |
| Việc chính Chuyển lớp · Đổi GV + việc con Nhận thông tin (`nhan_tin`) | ✓ | vận hành |
| Khung: bàn giao, bàn giao môn / GV, bổ sung hồ sơ, xếp lịch MT, thi thật | ✓ | vận hành |
| Tạm dừng / kết thúc học (việc của tuyến) | ✓ | vận hành |
| Việc khung vận hành / việc giao tay hạng mục vận hành | ✓ khi việc gắn lớp | [XM-A1] việc giao tay thường theo T4 (người giao chọn) — Admin chỉ ở việc khung? |
| `bao_ph` Chuyển lớp (TVV trao đổi PH khi chuyển lớp) | [XM-A2] | TVV + PH là vận hành, nhưng nội dung là kết quả học — đề xuất ✓ |
| Khung bước tiếp sau thi thật · chốt lộ trình | [XM-A3] | quyết định học thuật nhưng là thủ tục lớp — đề xuất ✗ (học thuật) |
| Meeting SOS (`meeting`, xếp lịch) | [XM-A4] | xếp lịch là vận hành, nội dung SOS — đề xuất ✗ |
| SOS · Case · PA · vi phạm · chấm / nhập điểm · Báo cáo PH · Tutor · lộ trình học thuật | ✗ | học thuật |

### 8.6 PR ① — đã làm + quyết định khi làm (nhánh `claude/theo-doi-mac-dinh`, 08/12)
- Xong: việc chính tuyến (063496595) · việc khung (9e3b437cf) · Case (commit kế). XM-A1–A4 PTA chốt 08/12: A1 ✓ việc khung (giao tay theo T4) · A2 ✓ (thuộc chuyển lớp) · A3 ✗ (lộ trình học thuật) · A4 ✗ (SOS; "xếp lịch" N173 = xếp lịch thi thật).
- Xem được việc chính = người mặc định, kể cả người đã bỏ. `listMgmtTasks` không thêm người mặc định (0 câu). Việc khung: người mặc định chỉ khi việc đã giao (luật 28/11).
- Khung theo nhóm: bàn giao (ba loại) = Head · GĐCN · Admin (không GV — việc của lớp) · thi thật / bổ sung hồ sơ / xếp lịch MT = vận hành lớp · bước tiếp = Head · GĐCN · GVBM · chốt lộ trình = Head · GĐCN.
- Case: Head CN · GĐCN · GVCN · GV lớp, trừ người phụ trách; không dòng — bỏ / tự thêm lại = dòng lịch sử. Panel +1 câu đọc tên; tab: ứng viên một câu, quyền xem theo lớp (0 câu / Case).
- Xong thêm: SOS việc chính (bc03e5a0c) · `teacher_task` vào tab (nhóm "Vận hành") · việc con lẻ (8.7).
- Còn: PA · chuông `baoTheoDoi` loại khác · đo trước / sau + trần `tocDoDuong.ts`.

### 8.7 Việc con lẻ — tính mặc định ở đâu (PTA chốt 08/12: chỉ bỏ khi việc nằm trong việc chính đã tính mặc định)
Hàm `nhomViecLe` (`giaoViec.ts`), dùng chung cho panel, bỏ theo dõi và tab Đang theo dõi. Dòng `viec_theo_doi` lưu lúc tạo vẫn giữ (T2).
| Loại | Trong việc chính → KHÔNG tính riêng (thấy qua việc chính, L04a) | Đứng một mình → tính khi đọc |
|---|---|---|
| `phoi_hop` | luôn (mọi dòng có lượt SOS → việc chính SOS) | — |
| `meeting` | luôn (qua `phoi_hop` → việc chính SOS) | — |
| `bao_ph` | có `phoi_hop_id` (SOS) · có `lenh_chuyen_id` VÀ tuyến Chuyển lớp có việc chính | vi phạm / báo lại / chờ GV sửa → nhóm vi phạm (Head · GĐCN · GVCN · GVBM) · Chuyển lớp chưa có việc chính → bàn giao (Head · GĐCN · Admin · GVBM lớp em + lớp nguồn / đích) · khác (Tình hình…) → L04 chung (Head · GĐCN · GVBM) |
| `tra_lai` | — | luôn → nhóm vi phạm |
| `xu_ly` · `da_thuc_hien` | — | luôn → nhóm vi phạm (chỉ panel; hai loại này không có ở tab — thấy qua tuyến Vi phạm) |
| `nhan_tin` | tuyến Đổi GV / Chuyển lớp có việc chính | chưa có việc chính (dữ liệu trước S3) → bàn giao, không GV (việc của lớp) |
| `tinh_hinh` (ngoài 6 loại, thêm cho đủ) | — | luôn → L04 chung |
Người phụ trách không theo dõi việc của mình · người đã bỏ (T1) không tính. Tab: ứng viên đọc CÙNG câu tab (0 câu thêm, PTA 08/12 — không câu riêng), đi chỉ mục theo HV / lớp (lớp tôi dạy + chi nhánh tôi là Head / GĐCN / Admin), không vế OR với tham số (tránh quét `students` / `classes`); không có vai đó → vế rỗng. Chuông: giao + đổi hạn gửi người mặc định (+1 câu lịch sử bỏ, chỉ đường ghi); Khẩn + quét đêm chưa (S5). Phép kiểm: TDV-7.

### 8.8 PTA rà PR ① (08/12 tối)
- HAN-6: chuông sửa hạn Trao đổi với PH — `nhanMacDinhBaoPh` tính từ dòng `loadViec` đã đọc (1 câu: lớp + GVCN + việc chính + lịch sử bỏ), không `docViec` đọc lại; 29 → 25 câu, trần 26 (4 câu nạp vai / phân công chỉ ngoài request).
- QHC-3: trả lại = nhóm vi phạm → Head theo dõi mặc định; ô Theo dõi có Head đúng một lần, nguồn `mac_dinh`. [XM] dòng `qua_han` của trả lại nay thừa (Head đã theo dõi) — chờ PTA.
- Gộp main sau #2777 merge (P3: `maMoi` MAX theo số · xoá HV → việc chính Dừng hẳn + gỡ khoá tuyến · `mo_tay` máy không đóng lại).
