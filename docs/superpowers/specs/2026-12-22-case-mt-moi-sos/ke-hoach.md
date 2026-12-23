# Kế hoạch Đợt 11 · Tuyến Case khi MT mới còn SOS: Chạy thêm / Thay / Giữ, và gộp việc Case

> **Cho session code:** dùng `superpowers:executing-plans` (tuần tự trong phiên, không chia agent), `karpathy-guidelines`, ponytail `full` cho máy chủ, `/ponytail lite` cho Việc 7–9. Giao diện gọi skill `thiet-ke` đầu tiên (K15): đang ở bước 5 (dựng), mockup đã duyệt. Bước đánh dấu bằng ô `- [ ]`.

**Mục tiêu:** mỗi lần MT mới còn SOS mà Case còn PA đang chạy, GV được hỏi một lần và chọn Chạy thêm, Thay hoặc Giữ; mọi trường thông tin chỉ nhập ở một bước; việc Case chỉ gộp khi giống hết.

**Cách làm:** không thêm bước mới. "Chọn PA" là chính bước Xác nhận PA đang có (nhóm việc `xac_nhan_pa`). Máy luôn tạo một PA quy chế chờ khi MT mới còn SOS; đường xác nhận nhận thêm `chon`. Lịch sử, Hoàn tác, thẻ duyệt, chữ "Được thay" dùng lại cái đã có.

**Đặc tả:** [thiet-ke.md](thiet-ke.md) (bảng ba lựa chọn, A–K, 10 trường hợp, 15 chỗ dễ vỡ: đọc trước khi làm) · [hien-trang.md](hien-trang.md) · mockup `thiet-ke/v53/chon-pa.html`, **Cách 1**.

**Nền:** main `52ff8c75f` trở lên. Model Opus 5.6 high; phương án B Sonnet 5.6 high. Một nhánh, một check, một PR (K13). **Có migrate** (`prDot11Case`). PTA `/code-review high` trước khi xin gộp (K30).

**Mã luật:** N331, N332, N334, N339, N341, N343 · giữ N38, N46, N78, N92, N106, N108, N151, N157, N182, N223, N280 · SỬA N86 (chỉ việc Phối hợp SOS chưa làm), N252, N259 · K2–K9, K11, K12, K15, K17–K20, K22.

## Ràng buộc (áp cho mọi việc)

- Hình ảnh theo mockup sát. Mọi thao tác cũ của panel còn đủ: ⋯ (Ghi kết quả, Đề xuất PA khác, Không cần theo dõi), Xem Case, Nhận xét GV phụ trách, Theo lượt, dòng "Tiếp: …", "Xác nhận · việc tiếp".
- Chữ đúng từng chữ: `Chọn PA` · `PA đang chạy` · `Chạy thêm` · `Thay` · `Giữ` · `Được thay` · `ghi Kết quả cuối` · `Chạy tiếp` · `đến MT3 · W4 JAN` · `Đã đủ 3 PA` · `Xác nhận` · `Gửi Head duyệt` · `✓ Đã thay` / `✓ Đã chạy thêm` / `✓ Đã giữ`. Dòng phụ của ô: khác loại "Học Tutor" · "Bằng Học Tutor" · "Không thêm PA · Head duyệt"; cùng loại "Thêm một Học Tutor" · "Bằng Học Tutor mới" · "Không thêm PA". Không có nhãn "Mặc định", không có chữ "khớp". Đủ bản tiếng Anh ở `shared/i18n/en`.
- Không khoá cứng (K5): chọn xong vẫn đổi được, có Hoàn tác, có lịch sử. Đổi qua lại ba ô không mất chữ đang gõ.
- Trần 3 PA (N157) tính **sau khi trừ PA được thay**, kiểm trong giao dịch.
- Chỉ hỏi từ MT có điểm sau khi bản này lên web. Không tạo việc hồi tố cho 104 lần đã qua; hạn cũ giữ nguyên (N325).

## Tuyến Case: mỗi trường nhập ở đâu, đọc ở đâu

| Bước | Ai | Trường | Bắt buộc | Đọc lại ở |
|---|---|---|---|---|
| 1 Case mở / theo MT mới | máy | mức SOS cũ → mới, kỹ năng trượt thêm, quy chế MT mới | | đầu panel Case |
| 2 Mô tả Case | chủ Case | Nguyên nhân, Mô tả | có | khối Case ở mọi panel Case |
| 3 Chọn PA / Xác nhận PA | chủ Case | ô chọn (khi còn PA chạy) · PA nào bị thay (khi ≥ 2 PA) | có | thẻ PA, Lịch sử Case |
| | | Nội dung, Bắt đầu (khi Chạy thêm / Thay / không còn PA) | có | thẻ PA |
| | | Lý do (khi Giữ khác loại) | không | thẻ Chờ duyệt, thẻ PA |
| 3b Duyệt Giữ | Head, 3 ngày, im lặng thì theo GV (N334) | Duyệt / Từ chối | | thẻ PA |
| 4 Kết quả PA | chủ Case; Bổ trợ miễn phí: người dạy | Nội dung, nhận xét | như nay | thẻ PA, hồ sơ HV |
| | | Số buổi, Người dạy / Tutor (N339) | **không** | thẻ PA, trang Tutor, hồ sơ GV |
| 5 Đóng Case | Head, GV đúng môn | như nay | | Lịch sử |

Bước 2 chưa xong thì việc là Mô tả Case; ghi xong mới hiện Chọn PA (câu việc `xac_nhan_pa` đã đòi Case có nguyên nhân chính, giữ).

## Điều hay vỡ (mỗi dòng có phép kiểm ở việc ghi trong ngoặc)

1. Hoàn tác một lần xác nhận ghi **trước** bản này: nhật ký cũ chỉ có 4 cột của PA cũ, không được xoá trắng cột mới (Việc 3).
2. Ghi Kết quả cuối cho PA "Được thay" rồi Hoàn tác lần ghi: PA phải về lại "Được thay, chờ Kết quả cuối", không thành PA đang chạy bình thường (`cases.ts:5165` hiện xoá cả hai cột) (Việc 3).
3. Điểm nhập từng kỹ năng trong nhiều ngày: GV Writing đã chọn lúc SOS 1, hôm sau lượt lên SOS 3: hỏi lại đúng một lần, lưu điểm lại lần nữa không hỏi thêm (Việc 2).
4. Hai người cùng bấm: GV chọn Thay lúc người khác vừa ghi Kết quả cuối PA đó: báo rõ "PA này vừa xong", không khép đè (Việc 3).
5. Số buổi để trống rồi xem trang Tutor, Excel: "—", không phải 1 buổi, không phải 0 (Việc 5).

## Tệp

| Tệp | Việc |
|---|---|
| `shared/domain/chonPa.ts` | MỚI: luật chọn sẵn, PA đã tới mốc, quy chế nặng hơn, có cần Head không |
| `server/src/migrate/prDot11Case.ts`, `schema.sql` | Cột `case_interventions.moc_tu_luot`; đóng việc phối hợp MT cũ đang treo |
| `server/src/cases/{sosAuto,sos,sosState}.ts` | Tạo PA chờ mỗi MT mới; chọn PA; mốc theo lượt đã chọn; hạn theo MT mới |
| `server/src/cases/cases.ts` | `caseDetail` trả PA đang chạy + chọn sẵn; Kết quả không bắt buộc số buổi; bỏ dùng chung; tách Bổ trợ |
| `server/src/yThuc/{phoiHop,sosCha}.ts` | Đóng việc phối hợp MT cũ |
| `server/src/cases/boTro.ts`, `giuKetQua.ts`, `phanTich/viecDaXong.ts` | Kết quả Bổ trợ từng môn |
| `shared/domain/{gopViec,paDongBo,sosV4}.ts`, `server/src/worklist/{mywork,moViec}.ts`, `server/src/cases/caseLop.ts` | Khoá gộp, luật số buổi, tên bước |
| `web/src/modules/yThuc/CaseSosControls.tsx`, `web/src/modules/cases/{CasePanel,FormPa,CapNhatTuan}.tsx` | Màn Chọn PA, thẻ PA, form |
| `web/src/modules/congViec/{CaseLo,XacNhanPaLo,KhoiCasePa,PaDangChay}.tsx` | Nhiều HV, khối Case |
| `shared/huongDan/{gv,ql}.ts`, `shared/i18n/en/*`, `DESIGN.md` | Chữ hướng dẫn, tiếng Anh |
| `server/src/tests/prDot11Case.tests.ts` | MỚI; sửa `prGop:69`, `prSosTamPa:148`, `prN273c:148–151`. `prN223:49`, `prN280:61`, `prOv13c:65` **không được đổi** |

---

## Việc 1 · Luật chọn (hàm thuần)

**Tạo ra** ở `shared/domain/chonPa.ts`:

```ts
export type LuaChonPa = 'them' | 'thay' | 'giu';
export type PaChay = { id: number; loai: string; quyChe: boolean; mocQuyChe: string | null; mocNgay: string | null };
export type QuyCheMoi = { loai: string; mocQuyChe: string };
export function daToiMoc(pa: PaChay, homNay: string): boolean;
export function chonSanPa(pa: readonly PaChay[], q: QuyCheMoi, homNay: string): { chon: LuaChonPa | null; thayIds: number[] };
export function canHeadDuyetGiu(pa: readonly PaChay[], q: QuyCheMoi): boolean;
export function quyCheNangHon(moi: string | null, cu: string | null): boolean;
```

- `daToiMoc`: PA quy chế `one_month` / `until_next_mt` của lượt trước → có (K3-16: hết ở MT mới); `until_exam` → không; PA GV → có khi `mocNgay` ≤ hôm nay.
- `chonSanPa`, xét theo thứ tự: ① có PA quy chế `until_exam` cùng loại với quy chế mới → `giu`; ② có PA quy chế khác → `thay`; ③ chỉ có PA GV: có PA cùng loại → `giu`, không → `them`; ④ ra `them` mà đủ 3 PA → `thay` nếu có PA đã tới mốc, không thì `null` (GV tự chọn, nút mờ).
- `thayIds` luôn tính sẵn dù ô nào được chọn: các PA đã tới mốc; không có thì các PA quy chế; vẫn không có thì mọi PA.
- `canHeadDuyetGiu`: không PA đang chạy nào cùng loại quy chế mới.
- `quyCheNangHon`: chỉ `tutor` sau `self_study`.

- [ ] Phép kiểm từng dòng bảng "Chọn sẵn gì" của `thiet-ke.md`: Tự học 1 tháng → Tutor: `thay` · Tutor đến MT → Tutor đến lúc thi: `thay` · Tutor đến lúc thi → Tutor đến lúc thi: `giu` · Tự học → Tự học: `thay` · Tutor đến MT → Tự học: `thay` · PA GV Bài tập thêm, quy chế Tutor: `them` · PA GV Tutor, quy chế Tutor: `giu`. Thêm: ba PA GV khác loại chưa tới mốc: `null`; hai PA (quy chế hết mốc + GV): `thay`, `thayIds` chỉ PA quy chế.
- [ ] Đỏ → viết → xanh → commit.

## Việc 2 · Máy hỏi mỗi MT mới còn SOS

**Dùng:** `quyCheNangHon`. **Tạo ra:** `taoPaChoChon(input, actor): number | null` ở `sosAuto.ts` (thay `paQuyCheTheoGv` ở nhánh trượt lại); cột `moc_tu_luot INTEGER REFERENCES assessment_attempts(id)`, NULL = như cũ.

- `taoPaChoChon`: Case đang có PA quy chế chờ thì trả id đó; không thì chèn PA quy chế chờ theo `presetFor`, **bỏ điều kiện trùng `until_exam`** và bỏ gắn dấu PA GV. `moc_tu_luot` = lượt mới. Case không còn PA chạy cũng đi đường này (ra Xác nhận PA thường, trường hợp 6).
- Nhánh "chưa nối" trong `sos.ts` (mốc `repeat`): gọi `taoPaChoChon` cho mọi lượt không KCK, kể cả Case chưa có nguyên nhân (việc vẫn là Mô tả Case trước); **luôn đặt lại `han_xac_nhan` từ hôm nay** (trường hợp G). Nhánh KCK thành SOS dùng chung đường này.
- Bỏ lời gọi `paHetMocTruotLai` ở đây; chuyển sang lúc chọn Thay (Việc 3). PA cũ vẫn chạy khi GV chưa chọn.
- Nhánh "đã nối" (sửa điểm cùng MT): mức SOS đổi, không còn PA chờ, và quy chế mới `quyCheNangHon` quy chế của mức cũ → `taoPaChoChon` + đặt lại hạn (E). Nhẹ đi hoặc cùng loại: không hỏi (F).
- `resyncUnconfirmedPresets`: PA chờ theo lượt mới thì ghi `moc_tu_luot` = lượt đó. Khối "đổi loại thành trùng PA GV → gắn dấu, khép PA chờ" chỉ còn chạy khi Case do chính lượt này mở (`opened`); Case trượt lại (`repeat`) thì giữ PA chờ để GV chọn.
- Case tạm (`chotCaseTam`): **giữ như nay**, PA GV cùng loại gắn dấu và không hỏi, vì PA đó GV vừa viết cho chính lượt này (quyết định chủ SP 11/11). Khác loại thì ra ba ô.
- Mốc: `CHON_MOC` và `mtKeTheoPa` lấy `iv.moc_tu_luot` trước, không có mới theo mốc `opened` / `repeat` như cũ. `keHoachMocQuyChe` nhận thêm PA GV có `moc_tu_luot`. Nhờ vậy PA giữ lại ghi "đến MT3", không còn "đến MT2".

- [ ] Phép kiểm máy: MT2 SOS 3 trên Case có Tutor đến MT2 → một PA chờ, PA cũ còn `started`, `followup_due` không đổi, có một việc `xac_nhan_pa` · từ MT3 mức đổi, quy chế y hệt → vẫn một PA chờ (D) · nhảy MT2 → theo hàng MT3 (J) · MT trước chưa chọn, MT mới về → vẫn MỘT PA chờ, hạn tính từ hôm nay (G) · SOS 1 đã chọn, sửa điểm lên SOS 3 → hỏi lại một lần, lưu điểm lần nữa không thêm (E) · SOS 3 đã chọn, sửa xuống SOS 1 → không hỏi (F) · sửa điểm làm hết SOS khi chưa chọn → PA chờ huỷ `score_fixed`, PA cũ nguyên · KCK thành SOS → một PA chờ · vắng, kỹ năng huỷ → không hỏi · MT mới đạt kỹ năng đó → `paSangKetQuaCuoi` như nay.
- [ ] Migrate `prDot11Case`: chỉ thêm cột (và phần Việc 4); chạy hai lần không đổi gì thêm. Thử trên bản chép.
- [ ] Đỏ → viết → xanh → commit.

## Việc 3 · Chọn PA ở máy chủ

**Dùng:** `chonSanPa`, `canHeadDuyetGiu`, `daToiMoc`. **Tạo ra:** `chonPa(p, qId, input: VaoXacNhanPa & { chon?: LuaChonPa; thayIds?: number[]; lyDo?: string })`; `caseDetail` trả thêm `chonPa: { paChay: (PaChay & { ten; tu; nguon; caseId; mocMoi })[]; chonSan; thayIds; duBa: boolean; canHead: boolean; sosCu; sosMoi; themKyNang: string[]; quyChe: string } | null` trên PA chờ.

Đường API không thêm mới: `/interventions/:id/xac-nhan-pa` nhận thêm `chon`, `thayIds`, `lyDo`; `/interventions/xac-nhan-pa-lo` nhận ba trường đó theo từng HV trong `ds`; `/interventions/:id/giu-pa-gv` thành lối gọi `chon: 'giu'` cho web cũ.

| `chon` | PA đang chạy | PA quy chế chờ |
|---|---|---|
| không gửi, không còn PA chạy | | chạy như nay |
| không gửi, còn PA chạy | 409 "Case còn PA đang chạy: chọn Chạy thêm, Thay hoặc Giữ." | nguyên |
| `them` | PA đã tới mốc: `moc_tu_luot` = lượt mới, `moc_quy_che` và `followup_due` theo quy chế mới; còn lại nguyên | chạy như Xác nhận PA |
| `thay` | PA trong `thayIds`: đã tới mốc → vẫn `started`, `closed_reason='superseded'`, `superseded_by` = PA mới, `followup_due` = ngày lượt (`paHetMocTruotLai` cho đúng PA đó); chưa tới mốc → `completed` hôm nay, cùng hai cột, không đòi kết quả. PA không tick: như `them` | chạy như Xác nhận PA |
| `giu`, có PA cùng loại | PA đã tới mốc kéo như `them`; PA GV cùng loại `ganDauQuyChe` | `completed`, `closed_reason='doi_pa'`, không qua Head |
| `giu`, không PA nào cùng loại | chạy tiếp; kéo mốc lúc duyệt | thẻ `giu_pa_gv` như nay, `duLieu.paGv` = đủ danh sách PA giữ |

- PA đang chạy = `PA_DANG_CHAY`, đã duyệt, không phải Bổ trợ, của **mọi Case đang mở cùng HV cùng kỹ năng** (trường hợp 3). `thayIds` phải nằm trong tập này và người bấm phải sửa được Case đó, không thì 400.
- `closed_reason='superseded'` với `status='started'` nghĩa là "Được thay, còn nợ Kết quả cuối": không tính vào trần, không rơi vào `CHO_DOI_PA`. Soát mọi chỗ đọc `closed_reason` (45 chỗ) xem có chỗ nào giả định đã khép.
- PA cũ đang chờ Head (Đề xuất PA khác, Giữ, Thêm PA chờ duyệt): xác nhận lựa chọn mới thì thẻ cũ tự rút bằng `chotYeuCau(… 'tu_dong')` trong cùng giao dịch (trường hợp 5).
- `apDungGiuPaGv`: `duyet` và hết 3 ngày → kéo mốc các PA trong `duLieu.paGv` như `them`; `tu_choi` → như nay (PA quy chế chạy từ hôm nay, trần 3); `tra` → như nay.
- Hoàn tác (người vừa bấm, trong hạn `HOAN_TAC_PA_MS`): nhật ký `case.preset.confirm` ghi `after.paGvThay = [{ id, truoc }]` với `truoc` đủ các cột vừa đổi: thêm `followup_due`, `moc_quy_che`, `moc_tu_luot`, `action_due`, `preset`, `confirmed_by`, `confirmed_at`. `traPaGv` **chỉ trả cột có mặt trong `truoc`**. PA đã có Kết quả sau đó thì Hoàn tác báo lý do, không trả đè.
- Sửa / Hoàn tác lần ghi Kết quả cuối của PA "Được thay" trả về đúng `closed_reason`, `superseded_by` trước lần ghi.
- Lịch sử Case một dòng dễ đọc: "Thay Tự học bằng Học Tutor · MT2 SOS 3", "Giữ Học Tutor · Head duyệt".
- **Sửa lỗi ngày Bắt đầu:** form một HV gửi `startedDate`, máy chủ đọc `batDau`, nên PA luôn bắt đầu hôm nay. Sửa web gửi `batDau` (`CaseSosControls.tsx:297`), phép kiểm: gửi ngày lùi 3 ngày → `started_date`, hạn kết quả và mốc tính từ ngày đó.

- [ ] Phép kiểm: mỗi dòng bảng trên · 2 PA chỉ thay 1 · đủ 3 PA: `them` 400 `LY_DO_DU_PA`, `thay` một PA được, `giu` được · hai Case cùng kỹ năng: PA Case kia được thay, lịch sử ghi ở cả hai · Hoàn tác từng lựa chọn: so toàn bộ dòng `case_interventions` trước = sau · Hoàn tác nhật ký cũ 4 cột: cột mới nguyên · Head duyệt, từ chối, im 3 ngày, Rút · PA vừa xong giữa chừng → 409 "PA này vừa xong, mở lại để chọn." · HV chuyển lớp lúc đang chờ: việc ở lại GV cũ (N140, N217) · người không có quyền sửa Case: 403.
- [ ] Đỏ → viết → xanh → commit.

## Việc 4 · Việc phối hợp của MT cũ (H, I)

**Tạo ra:** `dongViecLuotCu(attempt, { xongKhongSos?: boolean })` cạnh `khepLuotCu`.

- Lượt SOS mới sinh việc lần đầu, **hoặc** MT mới đã đủ điểm và không SOS → việc chính các lượt Mock trước tự khép "Thay bởi MTn" (`khepLuotCu`), và mọi `sos_coordination_actions` còn `pending` của các lượt đó → `removed`, `remove_reason_code='system_thay_mt'`, chữ "Thay bởi MT{n}", gọi `dongPhanMeeting` và đóng việc TVV báo PH theo dòng nguồn.
- Giữ lại dòng họp đã xếp lịch (cùng điều kiện mà việc Kết quả meeting đang dùng).
- `system_thay_mt` **không** vào `COORDINATION_SYNC_REVIVE_REASONS`: lưu lại điểm MT cũ không làm việc sống lại. Người dùng vẫn Khôi phục tay được.
- Chỉ khi MT mới đã chốt đủ điểm mới coi là hết SOS; mới nhập một kỹ năng thì chưa đóng gì.
- Migrate: chạy đúng hàm này cho lượt mới nhất đã chốt của mỗi HV. Trên bản chép kỳ vọng khoảng 15 HV (5 + 10); ghi số thật vào PR.

- [ ] Phép kiểm: MT2 SOS → việc MT1 chưa làm đóng, việc đã xong nguyên, họp đã xếp lịch nguyên · MT2 hết SOS → như trên · nhập một kỹ năng MT2 → chưa đóng · lưu lại điểm MT1 → không sống lại · Khôi phục tay được · việc TVV báo PH của MT1 biến khỏi danh sách TVV.
- [ ] Đỏ → viết → xanh → commit.

## Việc 5 · Người dạy, Số buổi ở Kết quả, không bắt buộc (N339)

- `coSoBuoiKy`: Tutor và Bổ trợ luôn có ô, không cần PA có số buổi. `kiemSoBuoiKy`, `kiemSoBuoiTuan`, `loiKetQuaTuan`: trống = hợp lệ (null); có gõ thì vẫn 0–60 và luật "a / b" như nay.
- `buoiTutorCua`: số buổi trống mà có Nội dung hoặc Tutor → **vẫn ghi một dòng Tutor**. 0 buổi vẫn là nghỉ cả kỳ, miễn Nội dung; trống thì Nội dung bắt buộc.
- Lần ghi có `case_followups.so_buoi` trống: trang Tutor, hồ sơ GV, Excel ghi "—", không cộng vào "Buổi" (`tutors/trang.ts:179,198,235,244`); ba tỉ lệ vẫn đếm lần ghi. Bản chép hiện 0 dòng như vậy, nên tổng 793 buổi phải giữ nguyên trước và sau.
- Lần ghi trống số buổi vẫn hiện tên Tutor (`CasePanel.tsx:1033,1642`), vẫn sửa được, không bị coi là "lần ghi cũ" (`cases.ts:5080`).
- Bỏ Người dạy, Số buổi khỏi `FormPa.tsx` ở cả 6 chỗ (Xác nhận, Thêm, Thay, Đề xuất, Sửa); PA cũ đã có giá trị thì vẫn hiện và sửa được. Web **không gửi** hai trường này khi ô không hiện, để số máy đã gán còn nguyên. Bỏ chữ cam "Chưa chọn", "chưa chọn người dạy" (`CasePanel.tsx:1048,1155`).
- `CapNhatTuan.tsx`: bỏ dấu `*` ở Số buổi; thứ tự ô giữ.
- Giữ: máy đặt hạn theo số buổi cho Bổ trợ miễn phí và Tutor N163; PA không số buổi hạn 2 tuần; Bổ trợ miễn phí không người dạy về GVCN.

- [ ] Phép kiểm: Tutor trống số buổi có Nội dung → lưu, đọc lại đủ tên + nội dung · trống số buổi, trống Nội dung → 400 · 0 buổi, trống Nội dung → lưu · Bổ trợ không số buổi → lưu, hoàn thành được · sửa thêm số buổi sau → trang Tutor cộng đúng · Hoàn tác · PA 1 buổi: xác nhận lại không mất `so_buoi`.
- [ ] Đỏ → viết → xanh → commit.

## Việc 6 · Chỉ gộp khi giống hết (N332)

- `ViecGopDuoc` thêm `mt?: number | null` và `loaiPa?: string | null`, điền ở `mywork.ts` cho mọi việc `PANEL_CASE`.
- `khoaGopCua` với việc Case: `gop:{mục}:case:{lớp}:u{người}|v{loại việc}|k{kỹ năng}|m{MT}|p{loại PA}`, Kết quả PA thêm `|h{hạn}`. "Chọn PA" và "Xác nhận PA" là hai loại việc. Việc không phải Case giữ khoá cũ.
- Sửa cùng lúc các nơi đọc khoá: `PanelViec.tsx`, `moViec.ts:224`, `khoaDemCu` (số đếm không đổi), khối "PA đang chạy" (`khoaLop`), `caseLop.ts:76`, `CaseLo.tsx`.
- Máy chủ: mọi đường xác nhận / ghi nhiều HV từ chối cả lô khi khác khoá: 400 "Chỉ làm cùng lúc các HV cùng kỹ năng, lớp, MT và loại PA."
- Khoá mở cũ trong link chuông (`gop:…` không có `|v`): mở dòng đầu khớp, không báo lỗi.

- [ ] Phép kiểm: hai HV cùng lớp khác kỹ năng → hai dòng · cùng kỹ năng khác MT → hai dòng · giống hết → một dòng "2 HV" · số tổng việc trên bản chép trước = sau; số dòng Kết quả PA khoảng 249 → 316 · gọi thẳng API với hai kỹ năng → 400.
- [ ] Đỏ → viết → xanh → commit.

## Việc 7 · Bỏ dùng chung giữa kỹ năng

- Mô tả Case: bỏ ô "Dùng chung cho {kỹ năng}" ở web (`CasePanel.tsx` 143, 775–811) và cả đường máy chủ (`ghiMoTaChung`, tham số `dungChung`, danh sách `cases.ts:2603`). Gửi `dungChung` từ web cũ: bỏ qua, không lỗi. Mô tả đã chép giữ nguyên.
- PA Bổ trợ chung nhiều môn: ghi, sửa, hoàn tác kết quả môn nào chỉ đổi môn đó. Bỏ phần chép (`chepKetQuaNhom`, `anhEmNhom` ở `cases.ts:5529`, 4949–4981, `giuKetQua.ts:62`, `viecDaXong.ts:492`). Giữ khoá `nhom_bo_tro` vì Mini Test và lịch dạy chung còn dùng; topic `tong_hop` giữ như nay.

- **Bộ bổ trợ sau Final (`mt:{lượt}`, đợt Final + MT0 để lại):** mỗi kỹ năng một dòng việc Kết quả, do **người dạy của chính PA đó** giữ (`nguoiDayNhom` đang chọn một người cho cả nhóm, `daiDienNhomBoTro` đang gộp một dòng: bỏ với việc Kết quả). Mini Test vẫn một bài, một dòng; ghi Mini Test không tự khép và không giấu việc Kết quả của kỹ năng khác (`boKetQuaChoMiniTest`). **Phải lên trước 18/01/2027:** lớp đầu tiên học bổ trợ tuần 18/01, ghi kết quả đến 26/01. Đợt 11 không kịp thì tách riêng việc này làm trước.

- [ ] Phép kiểm: hai GV dạy hai kỹ năng của một bộ `mt:` → mỗi GV một dòng của mình, ghi Mini Test xong dòng Kết quả của GV kia còn nguyên · hai môn cùng nhóm, ghi kết quả môn A → môn B còn nguyên việc · hoàn tác A không đụng B · Mini Test chung vẫn chạy (phép kiểm cũ xanh).
- [ ] Đỏ → viết → xanh → commit.

## Việc 8 · Màn Chọn PA một HV (web)

Theo mockup v53 Cách 1, trong `XacNhanPaPanel` và thẻ PA của `ThanCase` (một thành phần dùng chung, vì thẻ này được nhúng ở Công việc, hồ sơ HV, hồ sơ Mock, panel nhiều HV).

- Đầu khối Case: dòng SOS "MT1 SOS 1 → MT2 SOS 3 · thêm Listening, Reading"; dòng Quy chế "MT2 SOS 3 · Học Tutor đến MT3", từ MT3 "Từ MT3, mọi mức: Học Tutor đến lúc thi" (A, B); Điểm cũ → mới của chính kỹ năng này.
- "PA đang chạy": mỗi PA một dòng, bên phải là điều sẽ xảy ra theo ô đang chọn. Thay với ≥ 2 PA: ô tick ngay trên dòng. Bỏ tick hết → về Chạy thêm; đang đủ 3 PA thì báo cần tick 1 PA.
- Ba ô ngang, thứ tự cố định, chọn sẵn theo máy chủ. Đủ 3 PA: Chạy thêm mờ, chữ "Đã đủ 3 PA". `chonSan = null`: chưa ô nào chọn, nút mờ. Dùng radio thật, đi bằng phím mũi tên.
- Form chỉ Nội dung *, Bắt đầu * (`ONgay`). Giữ thì ẩn form; cần Head thì hiện Lý do (≤ 500) và nút "Gửi Head duyệt".
- Nháp: thêm khoá `chon-pa:{id}` cho ô chọn + PA tick, giữ ba khoá nháp cũ.
- Đã lưu: "✓ Đã thay · tên · giờ · Hoàn tác" dưới khối trạng thái. Bấm ô khác lúc còn hạn Hoàn tác = hoàn tác rồi chọn lại với chữ vừa lưu. Chờ Head: "25/12/26 tự duyệt" + Rút.
- Bước Case (`trangThaiCaseV4`, `buocCase`): còn PA chạy + có PA chờ → "Chờ chọn PA", không phải "Chờ xác nhận PA". Tên việc, chuông, `metrics.ts:205` theo cùng tên.

- [ ] Dựng, chạy `kiem.mjs --tu 1280 --bo 63,19`, chụp 1440 và 1280: khác loại, cùng loại, 2 PA, đủ 3, chờ Head, đã lưu, sửa điểm hỏi lại, nền tối. Commit.

## Việc 9 · Nhiều HV và khối Case (web)

- `XacNhanPaLo.tsx`: mỗi HV một dòng có ba lựa chọn riêng (`Rieng` thêm `chon`, `thayIds`, `lyDo`); form dùng chung cho HV Chạy thêm / Thay. HV Giữ khác loại: Lý do ngay dưới dòng đó. Nút "Xác nhận 3 · gửi Head 1". Lỗi HV nào báo ngay dòng HV đó, HV khác vẫn lưu.
- Hoàn tác cả lô: xác nhận thì hoàn tác, đã gửi Head thì rút.
- `KhoiCasePa` + `CASE_LUOT_JSON` (`sosCha.ts`): hiện mọi PA đang chạy, không chỉ PA mới nhất; vẫn một câu SQL.
- `SkillBoard`, `BangSos`, `MoRongSos`, `ChiTietKyNang`: đọc lại, sửa chỗ nào chỉ hiện PA mới nhất hoặc ghi "Chờ xác nhận PA".

- [ ] Dựng, chụp lô 4 HV (1 Giữ khác loại), khối Case có 2 PA. Commit.

## Việc 10 · Hướng dẫn, kiểm cuối

- [ ] `shared/huongDan/gv.ts` (116, 474), `ql.ts` (64, 741): ba lựa chọn, N339; bỏ câu dùng chung. Tiếng Anh `i18n/en/sosTamPa.ts`, `gopYGv.ts`. `DESIGN.md`: mẫu ba ô chọn. `/ponytail-review`.
- [ ] Gộp main mới, bấm thử (dưới), `npm run check` đủ tới EXIT 0, ảnh cặp mockup | web, `khop-khac.md` có bảng thao tác TRƯỚC → SAU, mở PR.

## Tốc độ + compute (K18)

- `/my-work`: thêm `mt`, `loaiPa` lấy từ cột đã có trong câu Case, **không thêm câu**. Đo số câu và thời gian trước / sau.
- `caseDetail`: PA của Case đã nạp; PA của Case thứ hai cùng kỹ năng thêm tối đa một câu, chỉ khi có PA chờ. Lưu điểm: `taoPaChoChon` thay câu cũ, `dongViecLuotCu` tối đa 3 câu, chỉ lần đầu của lượt.
- Trang Tutor: nối thêm `case_followups` theo khoá chính, không quét bảng.

## Bảng câu hỏi (K19)

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| Ai nhận việc, khi nào mất việc | GV bộ môn của Case; mất khi chọn, khi điểm hết SOS, khi Case đóng | Việc 2, 3 [M] |
| MT mới về lúc việc cũ chưa làm | một việc theo MT mới, hạn từ MT mới | Việc 2 (G) [M] |
| Sửa điểm sau khi đã làm | nặng lên thì hỏi lại một lần, còn lại nguyên | Việc 2 (E, F) [M] |
| Hoàn tác trả đủ chưa | so cả dòng PA trước = sau | Việc 3 [M] |
| Head im lặng | 3 ngày theo GV (N334) | Việc 3 [M] |
| HV chuyển lớp, đổi GV giữa chừng | Case và PA cũ ở GV cũ tới hết kỳ cuối (N140, N217), GV mới chỉ nhận khi bàn giao; MT mới hỏi Chọn PA lại thì việc cũng về GV cũ; thẻ duyệt còn | D11-49 [M], bấm thử 9 [B] |
| Số đếm có đổi vì gộp khác | không, chỉ số dòng đổi | Việc 6 [M] |
| Việc MT cũ | tự đóng "Thay bởi MTn", họp đã xếp giữ | Việc 4 [M] |

Mã câu lấy đúng theo `docs/pta/cau-hoi-logic.md` khi viết mô tả PR.

## Bấm thử cuối đợt (K13, một lượt, ≤ 30 phút, bản chép)

Vai: GV bộ môn, Head, GVCN, TVV. 1 MT2 SOS 3 sau Tự học: chọn sẵn Thay, xác nhận, PA cũ đòi Kết quả cuối · 2 Hoàn tác rồi chọn Chạy thêm · 3 hai PA, thay một · 4 đủ 3 PA · 5 PA GV khác loại, Giữ có Lý do, Head duyệt · 6 như 5, Head từ chối · 7 MT4 cùng quy chế, chọn sẵn Giữ, không qua Head · 8 sửa điểm SOS 1 → 3 sau khi đã chọn · 9 HV chuyển lớp lúc đang chờ · 10 lô 4 HV, một HV gửi Head · 11 Kết quả Tutor bỏ trống Số buổi, xem trang Tutor · 12 Bổ trợ hai môn chung lịch, ghi một môn · 13 GVCN, TVV: việc MT cũ biến mất, họp đã xếp còn · 14 lớp có 2 kỹ năng SOS: hai dòng riêng · 15 Bắt đầu lùi 3 ngày: hạn đúng.

## Xong khi

Chủ SP duyệt ảnh cặp · `npm run check` EXIT 0 và mọi `kiem-*` đạt · migrate chạy hai lần sạch trên bản chép, có số dòng · 15 tình huống qua · không thao tác cũ nào mất.

## Không làm

Lịch 12 tuần (Cách 2) · hỏi lại các MT đã qua · đổi quy chế SOS hay trần 3 PA · đổi cách tính hiệu quả PA (đã loại "Được thay") · MT0 (không sinh Case) · deploy.
