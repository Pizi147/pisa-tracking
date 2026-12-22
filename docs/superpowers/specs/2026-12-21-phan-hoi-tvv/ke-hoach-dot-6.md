# Kế hoạch Đợt 6 · N317 ① ② + lỗi và nâng cấp từ bấm thử 21/12

> **Cho session code:** làm từng việc bằng skill `executing-plans`, ô `- [ ]` để đánh dấu. Việc 1–2 có giao diện mới: vẽ mockup TRƯỚC, gửi PTA, chờ chủ SP duyệt mới code; trong lúc chờ làm Việc 3–8.

**Mục tiêu:** TVV mở việc SOS / Trao đổi với PH thấy ngay ai giữ Case, Case đang ở đâu, và đủ chi tiết (điểm thiếu từng kỹ năng, kỳ vọng, nhận xét GV, nguyên nhân, PA) để trả lời PH khi PH hỏi kỹ. Sửa các lỗi và chỗ thiếu bấm thử 21/12 tìm ra.

**Model:** Opus 5.5 · high. **Phương án B:** Sonnet 5.5 · high. Skill: `karpathy-guidelines`, `ponytail` (lite), `impeccable` (polish, critique, audit), `unslop` (polish; đề xuất ngoài phạm vi chỉ ghi lại).

**Nguồn:** N317 ① ② (`grep -nE "^\| N317 " plan.md`), dòng "Việc để sau (21/12 khuya" (`grep -n "Việc để sau (21/12 khuya" plan.md`), chủ SP 22/12 "còn gì chưa làm viết kế hoạch và làm đi". Luật liên quan: N8, N154 (người giữ Case), N171, N174 (Mô tả theo khung), N215, N251 (panel một khung), K8.

## Ràng buộc chung
- Một đợt, một nhánh, một PR. Nền `origin/main` `0eabbe2bc`. Worktree riêng trong `.claude/worktrees/`.
- **Chạy song song Đợt 3** (session `dot-3`). Đợt 3 sửa `KhoiGiaoViec.tsx`, `PanelViec.tsx`, `KhungViecChung.tsx`, `giaoViec.ts`, `mywork.ts`, `cases/cases.ts`, `cases/owner.ts`, `normal/kyVong.ts` (hàm `lopNguon`), `xuLy.ts`, `binhLuan.ts`, `theoDoiViec.ts`, `mgmttasks.ts`. Đợt 6 KHÔNG sửa các tệp đó, trừ `kyVong.ts` hàm `viecPhKetLuanFt` (khác hàm, rebase được). PR nào merge sau thì rebase.
- Số dòng lấy ở `0eabbe2bc`; lệch thì tìm theo tên hàm.
- Không thêm điều kiện chặn, không tự sinh việc mới (chủ SP 21/12: "Không sinh việc gọi lại PH"). Nhãn 1–3 từ, nhãn mới có bản Anh trong `shared/i18n/en/`.
- Không bớt kiểm dữ liệu nhập, phân quyền: người giữ Case chỉ hiện cho người đã xem được Case (`kemCase` cần `ATTEMPT_VIEW`, `tuyen.ts:1158`), không mở rộng quyền.

## Hiện trạng (agent tra code ở `0eabbe2bc`)
| Ý | Hiện trạng |
|---|---|
| ① người giữ Case | `sosCha.ts:119` `CASE_LUOT_JSON` không có người giữ (`sos_cases.owner_user_id`). `KhoiCasePa.tsx` cột Kỹ năng · Nguyên nhân · Phương án · Trạng thái · Hạn; tên chỉ ở "Việc tiếp" khi bung một Case (:79), không có Việc tiếp thì không thấy ai. `tuyen.ts:1162` `kemCha` đã gọi `listCases` và có tên người giữ (`giu`), chỉ đưa vào `viecTiepNguoi`. |
| ① nhãn sai | `sosCha.ts:145` `caseLuot`: Case có mô tả / nguyên nhân mà CHƯA có PA rơi vào nhánh cuối "Chờ xác nhận PA". |
| ② chi tiết báo PH | SOS Mock: `noiDungNguonTvv` / `noiDungLuot` (`phoiHop.ts:1176–1184`) và nhánh Mock của `moTaBaoPhLo` (:1224–1235) chỉ có "MTn: Overall x / kỳ vọng y", Bị huỷ, "Kỹ năng trượt: L, R". Đã có mà chưa dùng: `diemSosLuot().thieu` (điểm thiếu từng kỹ năng, `phoiHop.ts:478`; `moTaSosTuDong` :521 đã dùng "Reading −1.5"), kỳ vọng tiếp + Target (:524, :530), nhận xét GV (nhánh lớp thường :1246 đã đọc), nguyên nhân / mô tả / PA của Case (`CASE_LUOT_JSON`), người giữ Case. FT: `viecPhKetLuanFt` (`kyVong.ts:455`) chỉ kết luận + kỹ năng + lý do, không điểm / ngưỡng / PA. Mô tả vẽ ở `PanelBaoPhTvv.tsx:287` → `MoTaEmBaoPh` (`KhoiEmBaoPh.tsx:189`). |
| Lỗi SOS 2 / SOS 1 | đầu panel `PanelViec.tsx:466` lấy `sos_muc` = `MAX(case_signals.sos_level)` chưa thu hồi (`sosCha.ts:156, :177, :543`); Mô tả + Tuyến lấy `resultOf(...).sosLevel` tính lại từ điểm. Tín hiệu cũ còn sống thì lệch (bản chép: HV id 195). |
| Hộp Trả lại | `TraLai.tsx:100` nút chỉ khoá khi đang lưu; kiểm ≥ 8 ký tự chỉ chạy lúc bấm (:83). "(bắt buộc)" là `sr-only` (`KhungPanel.tsx:779`), trên màn chỉ có "*". |
| Chip RP ở hồ sơ HV | `StudentYThucSection.tsx:249` → `DongYt31.tsx` `ChipBacNho` là `<span>`, không bấm được; hồ sơ lớp (`ClassYThucCard.tsx:344`) đã bấm được (`xemXl(x.id)`). |
| Lần đã thu hồi lặp | `XuLyDaXong.tsx`: người + ngày ở đầu panel (:77), phần phải mục "Đã thu hồi" (:151–153), ô Thu hồi (:133/162), Nhật ký (:183). Tuyến `tuyen.ts` ~:231, :323, :345, :362 có nhiều bước `bo` → web ghi "Đã bỏ" (`KhoiTuyen.tsx:29`). |
| Quay lại việc chính từ hồ sơ HV | `StudentDetailPage.tsx:279–284` `moBuoc` trả `null` khi không có `em`; `KhoiGiaoViec.tsx:376` gọi không kèm `em` → không có nút (trái K8). |
| Nhãn "Final Test" | `profile.ts:502–503` `dongThongTin`: không còn lượt Final thì lấy tuần kết thúc lớp mà vẫn gán nhãn "Final Test"; vẽ ở `DauHoSo.tsx:81`. |
| GVCN không thấy câu hỏi tình hình | Câu hỏi ở tab Ý thức & phối hợp (`tongQuan.ts:206, :225`); tab mặc định = tab có nhiều việc quá hạn nhất, không có thì Chấm bài (`tongQuan.ts:310`). Số trên tab chỉ đếm quá hạn + gần hạn. |

---

## Việc 1 · Người giữ Case + nhãn đúng (N317 ①) — mockup trước
- [ ] **1.0 Mockup** `thiet-ke/v48/dot-6.html` khung 1: khối "Case & phương án" trong panel Trao đổi với PH của TVV (1440, tối, nền chụp đúng web hiện tại), thêm người giữ mỗi Case (cột hoặc dòng phụ, theo cách ít chữ nhất, K6 / K9) và nhãn mới cho Case chưa có PA. Đủ trạng thái: chưa mô tả, chưa có PA, chờ xác nhận PA, đang làm, xong; Case không có người giữ. Critique ≥ 35, unslop polish. Gửi PTA đường dẫn ảnh; CHỜ duyệt.
- [ ] **1.1 Phép kiểm hỏng trước** (`prDot6.tests.ts`): `Dot6-1a` Case có nguyên nhân, `pa = null` → trạng thái mới (không phải `cho_xac_nhan`); Case có PA chưa xác nhận → `cho_xac_nhan` như cũ. `Dot6-1b` `kemCha` trả người giữ mỗi Case; người không có `ATTEMPT_VIEW` không nhận dữ liệu Case (như cũ).
- [ ] **1.2** `sosCha.ts`: `caseLuot` thêm nhánh `!x.pa` trước nhánh cuối; kiểu `CaseLuot['trangThai']` (:140) thêm giá trị; `tuyen.ts` `kemCha` gắn `nguoiGiu` từ `giu` (không thêm câu SQL). Web: `yThuc/kieu.ts`, `KhoiCasePa.tsx` (`TT` :15 + cột / dòng theo mockup). Bản Anh. **Commit.**

## Việc 2 · Chi tiết để trả lời PH (N317 ②) — mockup trước
- [ ] **2.0 Mockup** khung 2: Mô tả việc Trao đổi với PH của SOS MT và kết luận FT, theo khung Mô tả N171 / N174 (dòng ngắn, không đoạn văn). Nội dung đề xuất: điểm từng kỹ năng thiếu so kỳ vọng ("Reading 4.5 · thiếu 1.0"), Overall / kỳ vọng / Target, nhận xét GV (rút gọn, có nút Dịch như mọi chữ GV — N19), nguyên nhân + PA + người giữ của từng Case nếu đã có. Ca: SOS chưa có Case / có Case chưa PA / có PA; FT không đạt. Cùng lượt gửi khung 1.
- [ ] **2.1 Phép kiểm hỏng trước** `Dot6-2`: Mô tả SOS Mock có điểm thiếu từng kỹ năng giống `moTaSosTuDong`; có nhận xét GV khi có; có nguyên nhân / PA / người giữ khi Case có; chuông / Excel không có danh sách bên dưới thì giữ đủ chữ (N313 ①). FT: có điểm + ngưỡng + PA khi có.
- [ ] **2.2** `phoiHop.ts` `noiDungLuot` / nhánh Mock của `moTaBaoPhLo`: dùng `diemSosLuot().thieu`, nhận xét GV (cách nhánh lớp thường đọc ở :1246), Case từ `CASE_LUOT_JSON` (gỡ chú thích ponytail :1174 "Case / PA chưa ghép"). `kyVong.ts` `viecPhKetLuanFt` theo mockup. Một câu SQL cho cả lô, không N+1. **Commit.**

## Việc 3 · Một mức SOS ở đầu panel, Mô tả, Tuyến (lỗi)
- [ ] Tra bản chép (HV id 195) vì sao tín hiệu mức 2 còn sống khi điểm cho mức 1. Sửa GỐC: nơi đổi / huỷ điểm phải cập nhật hoặc thu hồi tín hiệu cũ (nếu đúng là gốc), cộng đầu panel lấy cùng nguồn với Mô tả. Phép kiểm `Dot6-3`: đổi điểm làm SOS 2 → 1 thì đầu panel, Mô tả, Tuyến, dòng Công việc cùng ghi SOS 1. Cần migrate sửa dữ liệu cũ thì đếm trước trên bản chép (K22), ghi số vào PR. Không sửa `PanelViec.tsx` (Đợt 3): sửa ở máy chủ (`sosCha.ts`). **Commit.**

## Việc 4 · Hộp Trả lại
- [ ] `TraLai.tsx:100` `disabled={dang || !!loiLyDo(lyDo)}`; kiểm trên trình duyệt nhãn chỉ còn "*" (nếu thấy cả "(bắt buộc)" trên màn thì sửa `Truong`). **Commit.**

## Việc 5 · Chip bậc ở Lịch sử vi phạm hồ sơ HV mở lần xử lý
- [ ] `DongYt31.tsx` `BacNguoi` / `ChipBacNho` nhận `onClick`; `StudentYThucSection.tsx:249` truyền `() => xemXl(x.id)`, giống hồ sơ lớp. Nút có tên đọc được (a11y). **Commit.**

## Việc 6 · Lần xử lý đã thu hồi bớt lặp
- [ ] `XuLyDaXong.tsx`: bỏ phần phải `[performedOn, m.nguoi]` (:151–153) khi `m.status === 'thu_hoi'` (đã có ở ô Thu hồi). Tuyến: tra dữ liệu ca hai dòng "Đã bỏ"; bước bị bỏ do thu hồi ghi một lý do rõ (ví dụ "Thu hồi") thay vì chữ chung, các bước cùng lý do không lặp. Phép kiểm tuyến cho lần thu hồi. **Commit.**

## Việc 7 · "Quay lại việc chính" từ hồ sơ HV (K8)
- [ ] `StudentDetailPage.tsx:283`: thiếu `em` thì dùng HV của trang (`{ id: data.id, ten: data.fullName, lop: data.currentClass?.code ?? null }`). Không sửa `KhoiGiaoViec.tsx` (Đợt 3). Kiểm: mở việc con tuyến SOS từ hồ sơ HV → có nút, bấm về đúng việc chính. **Commit.**

## Việc 8 · Nhãn ô cuối khoá ở đầu hồ sơ HV + hướng dẫn GVCN
- [ ] `profile.ts:502`: không còn lượt Final thì nhãn "Cuối khoá" (tuần kết thúc lớp), không ghi "Final Test". Phép kiểm `Dot6-8`. Bản Anh.
- [ ] Nút "?" GVCN (`shared/huongDan/`): thẻ trả lời câu hỏi tình hình của TVV nói rõ "tab Ý thức & phối hợp", hạn 3 ngày. Có rồi thì chỉ soát chữ. KHÔNG đổi tab mặc định (K3). Sau merge PTA sinh lại sổ tay. **Commit.**

---

## Tốc độ + compute (K18)
| Đường | Đổi | Số câu thêm |
|---|---|---|
| panel việc SOS / Trao đổi với PH (`kemCha`) | người giữ lấy từ `listCases` đã gọi | 0 |
| Mô tả báo PH (`moTaBaoPhLo`, lô) | điểm thiếu + nhận xét + Case: gộp vào câu sẵn có hoặc một câu cho cả lô | ≤ 1 / lô |
| `/my-work` | không đổi (mức SOS: cùng một câu) | 0 |
Ghi số câu trước / sau của panel Trao đổi với PH (TVV) và `/my-work` TVV vào mô tả PR.

## Câu hỏi logic (K19, bảng `mã câu | trả lời | phép kiểm` trong mô tả PR)
| Câu | Trả lời mong đợi | Kiểm |
|---|---|---|
| Case có nguyên nhân, chưa PA: nhãn? | trạng thái mới, không "Chờ xác nhận PA" | Dot6-1a |
| Người không xem được Case có thấy người giữ? | Không | Dot6-1b |
| Mô tả báo PH của SOS Mock có điểm thiếu từng kỹ năng? | Có, khớp `moTaSosTuDong` | Dot6-2 |
| Đổi điểm SOS 2 → 1: đầu panel / Mô tả / Tuyến / Công việc? | cùng SOS 1 | Dot6-3 |
| HV không còn lượt Final: ô đầu hồ sơ? | "Cuối khoá" | Dot6-8 |

## Bấm thử cuối đợt (K13, một lượt, ≤ 30 phút, trước check)
Skill `nguoi-dung-bam-thu` trên bản chép, vai TVV, GV, GVCN, Head:
1. TVV mở Trao đổi với PH của SOS MT có Case chưa PA: thấy người giữ, nhãn đúng.
2. Cùng việc khi Case đã có PA: thấy PA + người.
3. TVV đọc Mô tả và trả lời được "kỹ năng nào, thiếu bao nhiêu, GV nhận xét gì" mà không mở trang khác.
4. Kết luận FT không đạt: Mô tả có điểm + ngưỡng.
5. Đổi điểm làm SOS giảm mức: mọi chỗ cùng mức.
6. Hộp Trả lại: ô trống thì nút mờ; gõ đủ thì gửi được.
7. Chip RP ở hồ sơ HV mở lần xử lý.
8. Lần đã thu hồi: không lặp người / ngày; Tuyến không hai dòng "Đã bỏ".
9. Việc con tuyến SOS mở từ hồ sơ HV có "Quay lại việc chính".
10. HV không còn Final: đầu hồ sơ ghi "Cuối khoá".

## Xong khi
- [ ] Mockup v48 chủ SP DUYỆT trước khi code Việc 1–2 (K10). `khop-khac-dot-6.md` cùng thư mục mockup: bảng truy vết khung → thành phần → ảnh, thao tác TRƯỚC → SAU (K11, K12); ảnh cặp mockup | web 1440. Ảnh không commit (K14).
- [ ] `impeccable critique` + `audit`, `unslop` polish, `/ponytail-review`, liệt kê `ponytail:`. `/code-review high` nếu Việc 3 có migrate.
- [ ] Gộp `origin/main`, `npm run check` đầy đủ EXIT 0 + mọi kiem-* (xem RAM: Đợt 3 có thể đang check — dưới 2 GB trống thì chờ).
- [ ] Mở PR, gửi ảnh PTA. Chủ SP duyệt ảnh mới merge. Không deploy.

## Không làm trong đợt này
- Dấu hiệu chuyển vào lớp đang ở tuần cuối (#3232 ①): chờ chủ SP quyết, vẫn ở Việc để sau.
- Đổi màu hồng báo cáo PH #F25A98 → #D13A79: đề xuất unslop chưa duyệt.
