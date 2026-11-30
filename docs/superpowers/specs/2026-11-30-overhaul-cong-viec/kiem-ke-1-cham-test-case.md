# Kiểm kê 1 — Chấm bài · Kế hoạch Test · Case / PA / Mini Test / Tutor (30/11/2026)

Đọc mã `main` (sau #2358), **không chạy server**. Ký hiệu: **[M]** = đã thấy trong mã (có tệp:dòng) · **[S]** = suy luận (chưa đọc hết đường / chưa thử).
Luật đối chiếu: `plan.md` 1.6 N7 N8 N9 N16 N37 N38 N39 N42 N46 N54 N71 N81 N83, N85–N89 (chốt 30/11). Đường dẫn tính từ gốc repo.

Chung cho mọi dòng dưới (không lặp lại ở từng ô):
- Dòng việc dựng **lúc đọc** trong `myWork` (`server/src/worklist/mywork.ts:892`) — không có bảng lưu việc cho cả ba họ này (trừ khung giao "Xếp lịch MT"). Dòng hiển thị gộp bằng `gopViecTheoLop` (`shared/domain/gopViec.ts:130`).
- Trang: `/cong-viec?tab={tab}&viec={khoá}` (`web/src/modules/congViec/HoTroHocVienTab.tsx`) → `PanelViec` (`PanelViec.tsx:148`) chọn panel theo `group`; việc làm tại chỗ hay đổi trang theo `lamTaiCho` (`lamTaiCho.ts:15`).
- Trạng thái chung mọi panel: đang tải (`Skeleton`) · lỗi tải (`ErrorState` + Thử lại) · nháp giữ theo khoá việc (`NhapViec`) · đã lưu → dòng giữ chỗ mờ + gạch · "Hết việc {nhóm} của bạn" + "Việc tiếp ›" · link cũ "Việc này đã xong hoặc đã đổi" · việc của người khác (hiện: "Theo dõi" / "Làm thay" / "Chỉ xem" — N88 bỏ).
- N81: việc **không phải chấm** quá hạn > 30 ngày bị bỏ ở MỘT chỗ (`mywork.ts:920`, `boQua30`); việc chấm do hàm đêm `huyQuaHan30` (`server/src/fasttrack/absence.ts:232`) huỷ từng ô.

---

## 1. Bảng kiểm

Mỗi loại một mã dòng; bảng chia hai nửa (1a nhận diện · 1b làm việc) cùng mã dòng cho dễ đọc.

### Họ 1 — Chấm bài + chấm chéo Speaking

**1a. Nhận diện, người, hạn**

| Mã | Loại (`group` · tên trên web) | Nguồn sinh [M] | Khoá / gom | Xuất hiện → biến mất | Người làm · theo dõi · `lamThay` | Hạn |
|---|---|---|---|---|---|---|
| C1 | `score` · "Nhập điểm L, R…" (mục **Mock Test**; MT0 cũng rơi vào mục này) — dòng gộp "Nhập điểm · W3 OCT · n bài" | `mywork.ts:1043` → `gomBaiNhapDiem` (`:728`) từ `listAttempts().myPendingDetail` (`fasttrack/attempts.ts:943`); hồ sơ HV cùng hàm `viecNhapDiemCuaEm` (`:821`) | `score:{lớp}\|{kind}\|p{tuần}\|u{người giữ}`; web gộp `gop:score:t{tuần}:c{lớp}:u{người}` (`gopViec.ts:85`). Gom **lớp × tuần thi × người giữ**, kỹ năng nối L·R·W·S (N39) | Ô bắt buộc đã tới tuần thi (`awaitingScore`: due/sat), chưa điểm, em đang học, lượt không huỷ → hết khi: có điểm · "-" (N38: dời tuần sau tuần thi / lần 2 huỷ) · Huỷ điểm · huỷ quá hạn 30 ngày (đêm) · em Tạm dừng / Lưu trữ / có KQ thi thật (N46) [S] | GVBM giữ ô **lúc thi** (`oCuaToi` / `nguoiGiuO`, N71·Q2); không ai → `ownerId` null "Chưa phân công giáo viên". Theo dõi: Head/QT "Của GV", Admin. `lamThay` = `editableSkills` đủ mọi kỹ năng của dòng (`mywork.ts:2257`) | `skillScoreDeadline` (`platform/week.ts:97`): hết **thứ Tư tuần sau tuần thi** (Hạn mặc định `cham_test`); quá hạn = `quaHanNhapDiem` (sau max(hạn, CN tuần thi)); dòng: hạn sớm nhất, đỏ khi có ô quá hạn |
| C2 | `score` · Progress / Final lớp thường (mục **Progress / Final Test**) | như C1 (nhánh lớp thường `attempts.ts:880`) | như C1, `luot = thuong:{kind}`; nhãn "Progress W3 OCT" | như C1; "-" lớp thường = dời môn sang tuần sau (`reportRegularNoShow`) | như C1 | như C1 (T19) |
| C3 | `score` · Checkpoint (mục **Checkpoint**) | như C1 | `luot = cp:{n}` | như C1 (KET/PET QL tự xếp — N18) | như C1 | như C1 |
| C4 | `score` · **"Chấm Speaking · n bài"** (tab Chấm Speaking) | `mywork.ts:1060–1094` từ `pendingDetail` lớp `lopFtChoGvSpeaking` + `lopMt0ChoGvSpeaking`; panel đọc `GET /my-work/cham-speaking` (`routes/index.ts:671`) | Khoá cố định `score:cham-speaking\|cc` (MỘT việc / người); web tách mỗi lớp một dòng (`ChamSpeakingMuc`, `chamSpeakingChung.ts:gom`) + mục "Chi nhánh khác" `?cn=khac` (N7) | Ô S của Mock / MT0 chưa điểm, từ **thứ Hai tuần thi** (`canChamCheo`) → hết khi có điểm / "-" / huỷ. **Không** bị huỷ quá hạn 30 ngày (`absence.ts:239` loại S chéo) | Mọi GV Speaking cùng CN (N7 / N42) — không của riêng ai (T18). QL / Admin nhập hộ **phải chọn "GV chấm"** (`gvChamHopLe`, N42). Theo dõi: QL "Của GV" (hàng đợi của GV đó, `nguoi=`) | Dòng không hạn; có ô quá hạn → ghi "quá hạn" + hạn sớm nhất, **chỉ ghi, không đếm** |
| C5 | `score` · dòng chấm chéo theo lớp (QL "Tất cả"), `statusLabel` "GV chấm chéo" | `mywork.ts:1097–1124` (`khacDongs`, `ownerId` null khi `laChamCheo`) | `…\|u0\|cc`, web `gop:score:…\|cc` theo lớp (`gopViec.ts:89`) | như C4 | Không chủ; QL mở thẳng (không "theo dõi" vì `ownerId` null) | như C4 |
| C6 | `score` · việc chấm của GV khác ("Của GV", hồ sơ GV, "Của một GV") | `mywork.ts:1097` (Tất cả) · `viecCuaNguoi` (`:2186`) | như C1 (khoá kèm `u{GV}`) | như C1 | Chủ = `nguoiGiuO`; người xem Head/QT/Admin nhập hộ nếu `editableSkills` đủ | như C1 |
| C7 | `score` · Admin (`cham-diem`) — panel lớp từng em | `mywork.ts:955` (chỉ nhóm Chấm điểm + Xuất BC PH) + `emThieu` (`:808`) | như C1 | như C1 | Admin nhắc / nhập hộ | như C1 |
| C8 | `missing_data` · **"Nhập điểm MT cũ"** (mục Thiếu dữ liệu, Việc quản lý) | `mywork.ts:1752–1768` `mtLichSuChuaNhap` (cùng hàm dòng nhắc Lịch Test) | `lich-su:{lớp}` — một việc / lớp, reason "MT1 · 3 em · …" | Lượt MT lịch sử chưa nhập → hết khi nhập / "-" (= Không dự thi, T23) | GVCN lớp (`gvcnLop`); không GVCN → QL | Không hạn ("Không tính hạn", xám) |

**1b. Làm việc, hiển thị, đếm**

| Mã | Đầu ra + điều kiện xong | Sửa / hoàn tác | Panel / trang mở | Lối vào | Trường + hành động | Trạng thái cần vẽ | Cách đếm | Mockup |
|---|---|---|---|---|---|---|---|---|
| C1–C3 | Mọi ô của dòng có điểm (band / raw; tiêu chí W, S nguyên 0–9 — N16) hoặc "-" / huỷ. Nhận xét, nhóm nguyên nhân **không** bắt buộc (N9; chỉ viền vàng MT mới nhất — N8 ①) | Sửa điểm mọi lúc, lý do tuỳ chọn, lịch sử ô (`LichSuO`); "-" đè điểm → Hoàn tác = Khôi phục; ⋯ Huỷ điểm / Khôi phục (`/attempts/:id/skills/:skill/huy-diem`, `/khoi-phuc-ket-qua`); nhập điểm vào ô huỷ / vắng = em đã làm bài (`saveScore` `attempts.ts:2275`) | Có tuần / dòng gộp → `PanelNhapDiemTuan` (`PanelNhapDiemTuan.tsx`) → `LuoiNhung` chỉ HV của việc (`emCuaViec`, `emCoBaiTuan`), chỉ cột `kns`; không tuần → `PanelNhapDiem` (`PanelViec.tsx:274`) → `LuoiChamLop` (+ "Cả lớp" → `PanelNhapDiemLop`). `href` máy chủ = Lịch Test lớp + kỹ năng, **không tuần** (`mywork.ts:746`) | Tab Chấm điểm · "Lớp của tôi" chip Nhập điểm + cột Test · hồ sơ HV / lớp / GV · Tổng quan QL "bài quá hạn chưa nhập điểm" · Lịch Test khối "Test quá hạn chấm" (`KhoiNo`) · chuông (`href`) · `/test/cham` → Công việc (`TestPage.tsx:29`) | Ô điểm em × kỹ năng · "-" · ⋯ Huỷ / Khôi phục · hộp nhập (`HopNhapDiemHop`: lịch sử, "Vắng lần n · đã dời sang …", "Đã huỷ · lý do", kỳ vọng MTn, xem trước band W) · "Lớp tiếp: {mã} ›" / "Việc tiếp ›" · link "lớp · MT · tuần · còn n/m bài" | Ô đang lưu / đã lưu / lỗi · chân "✓ Đã lưu 15:40 · còn n/m" · quá hạn · hôm nay · ô vắng / dời / "Đã huỷ · quá hạn chấm" (N81) · viền vàng thiếu nhận xét · hết bài (nút Việc tiếp nổi) · chỉ xem (CX: tiêu đề "Điểm …", "Chỉ xem · GV / Head nhập") | Badge / đầu trang = **dòng nhìn thấy** (1 dòng = lớp × tuần × người; `demDongViec`); dòng phụ + chip Lớp của tôi = **bài** (`soBai` = kỹ năng × HV) | v23/panel-cham-diem · v23/cong-viec-gv · v24/cong-viec-gon · v23/lich-test · 2026-11-13-test-g1/g1-11-nhap-diem |
| C4 | Điểm S (+ GV chấm, nhận xét). Người chấm ≠ GV phụ trách S + có nhận xét + em có Case S → sinh **K3** | Như C1; "GV chấm" nhớ theo lớp × đợt (`useGvChamCot`, lỗi trả lựa chọn cũ) | `PanelChamSpeaking` (`LuoiFT` cột S, ngăn "Đã có điểm · n bài", chân "Lớp tiếp: {mã} ›" → "Việc tiếp ›", "✓ Đã lưu n bài"); `/cong-viec?tab=cham-cheo&viec=score%3Acham-speaking%7Ccc&lc={lớp}` | Tab Chấm Speaking · Tổng quan GV · hồ sơ GV (QL). **Không** ở Lớp của tôi (N42), không chuông | Ô "GV chấm" · ô điểm S · ô tìm HV · mục Chi nhánh khác (gập) | Rỗng "Không có bài Speaking chờ chấm" · lỗi CN khác · "Đã chấm bởi X lúc Y" (chỉ khi dữ liệu đã tải thấy) · lớp hết bài "đã chấm n bài" · nhiều tuần "W1 JUL+" | **Bài** (`demBai`); badge tab đỏ khi có bài quá hạn, mờ khi không; **không** vào "n việc", badge menu, chuông (T18) | v26/cham-speaking (+ ghi chú) |
| C5 | như C4 | như C4 | Khay lớp → `PanelNhapDiemTuan` (N39 "kể cả Speaking chấm chéo", `PanelViec.tsx:172`) | Tab Chấm Speaking (QL Tất cả) | như C1 cột S | như C4 | như C4 | v23/cong-viec-head |
| C6 | như C1 | như C1 | Mở **thẳng lưới** (CV-SUA-1011, `HoTroHocVienTab.tsx:577`) + dải "Bạn đang làm thay"; panel GV trễ chấm: `nhapHo` "Bạn nhập hộ ·" ở quy chế (`PanelViec.tsx:320`) | Công việc "Của GV" / "Tất cả" · hồ sơ GV · Tổng quan QL | như C1 | như C1 + "Phụ trách {GV}" | Không vào số của người xem; mục ghi "· n làm thay" | v23/cong-viec-head · v8/cong-viec-ql |
| C7 | như C1 | như C1 | `PanelLopAdmin` (từng HV · kỹ năng thiếu) → "lưới" → `PanelNhapDiemTuan` (`HoTroHocVienTab.tsx:811`) | Công việc Admin | Danh sách HV thiếu, mở lưới | như C1 | như C1 | v23/cong-viec-admin |
| C8 | Nhập đủ MT cũ | như C1 | **Đổi trang** (`l.href`, lượt đầu) — không tại chỗ (`lamTaiCho.ts:38`) | Việc quản lý / Thiếu dữ liệu · dòng nhắc Lịch Test | Nút "Nhập điểm ›" | Xám, "Không tính hạn" | 1 dòng / lớp; không vào badge (không hạn) | chưa có mockup riêng (chỉ v21/huong-dan) |

### Họ 2 — Kế hoạch Test + dữ liệu thiếu

| Mã | Loại · tên | Nguồn [M] | Khoá / gom | Xuất hiện → biến mất | Người · theo dõi | Hạn | Đầu ra · sửa | Panel · lối vào | Trạng thái · đếm | Mockup |
|---|---|---|---|---|---|---|---|---|---|---|
| T1 | `missing_data` · **"Xếp lịch MT{n} cho {HV}"** (mục Thiếu dữ liệu, Việc quản lý) | `mywork.ts:1770–1817`; `SQL_MOC` / `viecMoc` / `conXepLichMt` (`worklist/mocQuyChe.ts`); điền mốc trước bằng `dienMocQuyChe` (**ghi trong GET**) | `moc:{PA}`; khung giao `xep_lich_mt:{PA}` (`chuKhung`, LPB-1); web gộp lớp | PA quy chế `until_next_mt` đang chạy, chưa mốc, lộ trình **thiếu MT** (`thieuMt`), MT sau chưa huỷ / xoá hết, chưa KQ thi thật, Head chưa bỏ qua mốc này → hết khi xếp MT (mốc điền), đủ MT, MT sau huỷ / xoá hết, **Bỏ qua** | Head CN (`giuQl`; Quản trị chỉ khi CN không có Head); giao được cho người xếp lịch (BPXL) kèm hạn | Không (trừ hạn đặt khi giao) | MT{n} có tuần → PA chạy tới MT đó. Bỏ qua ↔ Khôi phục (`boQuaViec` `mywork.ts:659`, nhật ký); dời / xoá MT có Hoàn tác xếp | `StudentPlanPanel` (Lịch MT cả lộ trình — **không trỏ MT cần xếp**) + khối Phụ trách · Hạn · Theo dõi (`BocThan`); ⋯ đầu panel "Bỏ qua việc này". Lối vào: Công việc · BPXL "Việc được giao" · `href` hồ sơ HV trơn (`mywork.ts:1810`) | "Đã bỏ qua" (+ Khôi phục) · khoá cuối tuần N15 · "Việc này không còn — có thể đã xếp lịch". 1 dòng / HV (gộp lớp "n em"); không badge | v23/cong-viec-head · v28/viec-lien-phong-ban (khung giao) |
| T2 | `missing_data` (`kind: 'thi'`) · **"Nhập dự kiến thi · {HV}"** | như T1 (`moc_quy_che = until_exam`) | `moc:{PA}`; **không** khung giao | PA quy chế đến lúc thi mà lộ trình chưa có ngày thi → hết khi có ngày | Head CN | Không | Ngày thi dự kiến; sửa ở Chốt ngày thi | `PanelChotNgayThi` (`PanelViec.tsx:235`) | như T1 | v16/lich-thi |
| T3 | `missing_data` · **"MT2, 3 sau ngày thi · {HV}"** (mục **Lịch MT**) | `mywork.ts:1818–1842`; `sqlMtThi` / `viecMtThi` (`:613–640`) | `mt-thi:{lộ trình}`; gộp lớp `…\|mt-thi` (`gopViec.ts:93`); lớp = lớp của MT sớm nhất sau ngày thi | Ngày thi cụ thể (thi thật / dự kiến) + còn MT `planned` tuần bắt đầu **sau** ngày thi, em đang học, chưa KQ thi thật → hết khi dời MT về trước / xoá MT / đổi ngày thi / Bỏ qua (đổi ngày thi hoặc thêm MT sau thi → hiện lại, `daBoQuaMtThi`) | Head CN; không giao | Không; cột ngày ghi "Thi dd/mm/yyyy" | Dời tuần / xoá MT tại chỗ; Bỏ qua ↔ Khôi phục | `StudentPlanPanel` (không trỏ MT) · `href` hồ sơ HV trơn (`:1838`) | như T1 | chưa có mockup riêng [S] |
| T4 | (họ TVV — tham chiếu) `missing_data` · "Chốt ngày thi" | `viecHoSoTvv` | `chot-ngay-thi:{lộ trình}` | — | TVV của HV | Không | — | `PanelChotNgayThi` | — | xem kiểm kê 3 |

**Không thành việc — chỉ là trạng thái (vẽ ở Kế hoạch Test / Lịch Test / ô điểm, không thêm dòng Công việc):**

| Tình huống | Có việc? | Hiện ở đâu, chữ gì | Căn cứ |
|---|---|---|---|
| Thiếu lịch (lượt chưa tuần, lộ trình chưa đủ MT) | Không (đã bỏ "Chốt tuần MT"); chỉ T1 khi PA quy chế cần mốc | Chip "Chưa đủ MT" ở Kế hoạch Test (`thieuMt`) | `mywork.ts:1683` XEP-MT-NHAC [M] |
| Chưa thi (tuần thi chưa tới) | Không | Ô "lịch" (khối 3 Lịch Test) | `khoiCham` `shared/domain/chamDiem.ts` [M] |
| Vắng "-" lần 1 | Không | Dời sang tuần kế **của tuần thi**; ô "vắng W3 SEP"; dời tay = reset | N38, `saveScore` [M] |
| Vắng lần 2 / Huỷ tay / quá hạn chấm > 30 ngày | Không | Ô "Đã huỷ · {vắng 2 lần / lý do / quá hạn chấm}" (`huy_vang` 1/2/3); nhập điểm muộn = em đã làm bài | `absence.ts:207` [M] |
| MT cũ "-" | Không | "Không dự thi" | T23 [M] |
| Lượt huỷ | Không | Lượt "Đã huỷ"; lưu điểm vào lượt huỷ → hỏi rồi khôi phục lượt (`moLaiLuotNeuHuy`) | `attempts.ts:2283` [M] |
| Đã thi thiếu điểm | **Có** — C1–C5 | — | — |

### Họ 3 — Case, PA, Mini Test, Tutor

**1a. Nhận diện, người, hạn**

| Mã | Loại · tên | Nguồn [M] | Khoá / gom | Xuất hiện → biến mất | Người · theo dõi · `lamThay` | Hạn |
|---|---|---|---|---|---|---|
| K1 | `cause` · **"Xác nhận Case · {môn} · {HV}"** (mục Mô tả Case, nhóm Xác nhận Case) | `dongCase` `mywork.ts:1527` ← `napCaseMo.la_cause` + `sosCaseStateMany.awaitingCause` (`cases/sosState.ts:125`) | `cause:{Case}`; lớp thường gộp lớp × người → khay từng HV | Case SOS **không phải MT** (Progress lớp thường, KCK lớp thường), chưa nguyên nhân chính, không có thẻ Không cần theo dõi đang chờ, Case thật, em đang học, chưa sau thi (N46) → hết khi Xác nhận Case / gửi Không cần theo dõi / Case đóng | Chủ Case (GVBM môn). GVCN lớp đang học **làm được** (`laGvcnLopDangHoc`) nhưng chỉ thấy khi là chủ. QL "Tất cả" thấy dòng GV. Quá hạn → thẻ **Báo QL** (`bao_len_nguyen_nhan`) ở Chờ duyệt. `lamThay` = SOS_EDIT theo Case | `han_xac_nhan` (`hanXacNhan`, Progress cố định 5 ngày, tính cả ngày đầu); KCK không hạn |
| K2 | `ghi_nhan_xet` · **"Mô tả Case · {môn} · MTn · {HV}"** | như K1, `choNhanXet` | `ghi_nhan_xet:{Case}`; Case SOS FT gộp **lớp + tuần thi + mức SOS** (`gopViec.ts:94`) → khay | Case MT chưa mô tả (bài không nhận xét — N8) → hết khi ghi mô tả + nhóm (Case sang K4); bị K3 thay khi là S chấm chéo (`mywork.ts:1622`) | Chủ Case (GVBM kỹ năng); QL Tất cả | `han_xac_nhan` (5 ngày; Gấp / SOS 3: 3). N8 ⑤: quá hạn vẫn phải ghi |
| K3 | `xem_nx_s` · **"Xác nhận Case · Speaking · {HV} · MTn"** | `mywork.ts:1594–1623` | `xem_nx_s:{lượt}` | Ô S Mock `cho_phu_trach_xem = 1` (người chấm chéo ≠ GV phụ trách S, có nhận xét) + Case S thật đang mở theo lượt → hết khi chọn cách mô tả | GV phụ trách S của lớp (`phanCongDangHieuLuc`); làm được: + GVCN, SCORE_OVERRIDE, Head điểm (`quyenPhuTrachS` `attempts.ts:2193`) | `han_xac_nhan` (hạn SOS — N8 ③) |
| K4 | `xac_nhan_pa` · **"Xác nhận PA · {môn} · {HV}"** (mục Phương án) | `mywork.ts:1192–1204` + `dongCase` | `xnpa:{PA}`; Case SOS FT gộp lớp + tuần thi + SOS → **cả dòng** (`moCaDong`) | PA quy chế chưa xác nhận, `planned`, không phải bổ trợ, không chờ đổi PA, Case có nguyên nhân, không thẻ Không cần theo dõi chờ → hết khi Xác nhận PA / Đề xuất PA khác (thẻ Head) / Không cần theo dõi / PA huỷ | Chủ Case; QL Tất cả; `lamThay` SOS_EDIT | `han_xac_nhan` của Case (chung mọi PA) |
| K5 | `xac_nhan_pa` + `chonPa` · **"Chọn PA · {môn} · {HV}"** | như K4 (cột `chon_pa`) | `xnpa:{PA}`; **không gộp** | Case có PA GV khác loại PA quy chế (SOS-TAM-PA) → chọn một | như K4 | như K4 |
| K6 | `no_plan` · **"Thêm PA học thuật · {môn}"** | `mywork.ts:1476–1514` ← `la_no_plan` | `support:{Case}`; Case SOS FT từng dòng, khác gộp lớp | Case mở, mức > 0, không KCK / tạm / đã quyết, em active, **chưa PA nào**, có chủ, người xem `coTheThemPa` → hết khi có PA / Case đóng | Chủ Case; chủ không đủ quyền → Head CN (`nguoiLamThemPa`) | `hanThemPa` (`shared/domain/cases.ts:881`): 5 ngày / Gấp-SOS 3: 3 từ ngày phát hiện; `han_them_pa` đặt lại thắng. **Chỉ overdue / normal, không "hôm nay"** (`mywork.ts:1492`) |
| K7 | `ghi_ket_qua_pa` · **"Ghi kết quả PA · {môn}"** / **"Kết quả cuối · {PA}"** (mục Kết quả PA) | `mywork.ts:1136–1314`, câu `cauPaGhiKetQua` (`:843`), người giữ `nguoiGiuKetQua` (`cases/giuKetQua.ts`); bổ trợ chung một dòng / nhóm (`daiDienNhomBoTro`) | `action:{PA}`; web gộp **lớp + cùng hạn kỳ** → lưới (`gopViec.ts:91`) | PA planned / started, `action_due` ≤ hôm nay + 2 (hiện từ CN trước hạn), Case chưa xong, không chờ duyệt, PA quy chế đã xác nhận, em đang học → hết khi ghi kỳ (`action_due` tiến kỳ sau) / Kết quả cuối / PA kết thúc / **ẩn sau 30 ngày quá hạn** (N81) | `nguoiGiuKetQua` (GV môn lớp hiện tại → chủ Case → Người dạy); QL Tất cả; PA bổ trợ miễn phí: Người dạy môn kia "theo dõi" + `lamThay` (`:1312`) | `action_due` = hết **Thứ Ba sau kỳ 2 tuần** (`hanTai('ghi_kq_pa')`); PA quy chế chạm mốc → "Kết quả cuối" |
| K8 | `ghi_ket_qua_pa` · GV cũ (N71 2b') | `mywork.ts:1316–1340` (nhánh `UNION ALL` của câu K7) | `action:{PA}` (khử trùng `daCo`) | PA GV tự tạo, HV vừa chuyển khỏi lớp người xem (≤ 14 ngày), Người dạy = GV cũ ≠ người giữ mới → hết khi ghi / quá hạn (về chủ Case mới) | Người dạy (GV cũ); QL | `hanGvCuTuNgayChuyen`: Thứ Ba tuần sau ngày chuyển |
| K9 | `mini_test` · **"Ghi Mini Test · {HV}"** (mục Phương án) | `mywork.ts:1222–1238` + `1653–1682`, `nguoiGiuMiniTest` | `minitest:{mini_test}`; `paId` = PA đầu của nhóm hoặc PA người xem dạy | Bản ghi `mini_test` chưa tỷ lệ, em đang học, chưa sau thi, nhóm bổ trợ chưa đóng vì Lưu trữ / kết thúc khoá → hết khi ghi % + ngày | GVCN lớp HV **đang** học (không có → chủ Case); Người dạy (GV cũ) + GVCN lớp mới "theo dõi" + `lamThay` (`:1680`); QL | Ngày buổi cuối + 2 (`m.han`) |
| K10 | `no_owner` · **"Phân công GV {môn}" / "Phân công GVCN" / "Chọn người phụ trách"** (mục Phân công) | `mywork.ts:1844–1879`, `caseChuaCoNguoi` (`cases/owner.ts`) | `owner:{Case}`; gộp lớp | Case mở không chủ (hoặc chủ đã nghỉ — N69), không tạm, em đang học → hết khi phân công (Case tự về người đó) / chọn người | Head CN (`giuQl`); QT khi CN không có Head | Không |
| K11 | `do_plan` | **Không có nơi sinh** (không trong `WorkGroupKey`) — chỉ còn nhãn ở `shared/domain/tongQuan.ts:46,178`, `DanhSachViec.tsx:153` | — | — | — | — |
| K12 | Khối **"PA đang chạy"** (không phải việc, N54) | `sapToiCuaGv` (`worklist/tongQuan.ts:401`) → `paDangChay` của `/my-work`; web `PaDangChay.tsx` | Dòng giả cùng khoá `action:{PA}` / `pdc-lop:{lớp}` | PA người xem giữ, đang chạy, **chưa tới hạn** | Người giữ KQ | — |
| K13 | Tutor (N54) | Không sinh việc nào (không có nhánh Tutor trong `myWork`) [M] | — | Ghi buổi ở ô Tutor của Ghi KQ PA | — | — |

**1b. Làm việc, hiển thị, đếm**

| Mã | Đầu ra + xong | Sửa / hoàn tác [M] | Panel / trang | Lối vào | Trường + hành động | Trạng thái cần vẽ | Đếm | Mockup |
|---|---|---|---|---|---|---|---|---|
| K1 | Nhóm nguyên nhân + mô tả + PA Bổ trợ → Case "Đang xử lý" | `POST /cases/:id/hoan-tac-xac-nhan`; mô tả sửa mọi lúc (N8 ②) | `NganCase viec="xac-nhan"`; "Xem Case" là view trong cùng panel (`PanelViec.tsx:89`); `href` hồ sơ HV `?caseId=` | Công việc · hồ sơ HV / lớp / GV ("Cần làm trước") · Tổng quan QL "Case chưa chốt PA quá hạn" · Chờ duyệt (Báo QL) · chuông | Nhóm nguyên nhân · Mô tả (≤ 500, N35) · xem PA Bổ trợ · **Xác nhận Case** · **Không cần theo dõi** (lý do → Head) | Quá hạn · KCK không hạn · chờ Head duyệt Không cần theo dõi (việc rời) · toast Hoàn tác | 1 dòng / Case; dòng gộp lớp = 1 việc ("n em") | v24/cong-viec-gon · v16/case-pa · v7/panel-pilot |
| K2 | Mô tả + nhóm → Case sang K4 | Mô tả sửa mọi lúc; tách khỏi nhận xét khi sửa riêng (N8 ②) | `NganCase viec="ghi-nhan-xet"`; dòng gộp → khay từng HV | như K1 | Mô tả (≥ tối thiểu, ≤ 500) · nhóm nguyên nhân | Quá hạn (vẫn phải làm — N8 ⑤) | 1 dòng / Case; gộp lớp+tuần+SOS = 1 việc | v24/cong-viec-gon · v23/cong-viec-head |
| K3 | Dùng nhận xét chấm chéo / Giữ mô tả / Viết khác (`xacNhanCaseS` `cases/cases.ts:1566`, đọc cờ trong giao dịch — người sau nhận 400) | `POST /cases/:id/hoan-tac-xac-nhan-s` | `NganCase viec="ghi-nhan-xet"` (phần Mô tả) | như K1 | 3 lựa chọn + ô Mô tả khi "Viết khác" · hiện sẵn nhận xét chấm chéo | "Đã được xác nhận" (người khác vừa làm) | 1 dòng / lượt | v26/cham-speaking (có Xác nhận Case) |
| K4 | PA bắt đầu → K7 theo kỳ | `hoan-tac-xac-nhan` (một PA) · `hoan-tac-xac-nhan-pa-lo` (lô) | Một PA: `NganCase viec="xac-nhan-pa"` + `paId`; dòng gộp: `XacNhanPaLo` | như K1 | Tick HV · loại PA · nội dung máy gán · Người dạy ("Em đã có người dạy giữ nguyên") · Số buổi tuỳ chọn (Tutor thôi bắt "/ 2 tuần" — N54) · **Xác nhận PA · n em** · "Đề xuất PA khác cho em này…" (thẻ Head) · Không cần theo dõi | "Đang xác nhận n/m em" · "Thử lại · n em" (lỗi một phần) · "Đã xác nhận n em" | 1 dòng / PA; dòng lô = 1 việc | mockup-ov13-2026-10-15 §3a · v7/panel-pilot |
| K5 | Chọn PA quy chế hoặc PA GV | như K4 | `NganCase viec="xac-nhan-pa"` | như K1 | Hai PA cạnh nhau, chọn một | — | 1 dòng / PA | v16/case-pa [S] |
| K6 | Có ít nhất một PA | `POST /interventions/:id/hoan-tac-them`; xoá PA qua Thùng rác (N37; PA quy chế xoá cần Head — `xin_xoa`) | `NganCase viec="them-pa"`; `href` hồ sơ HV `viec=them-pa` | như K1 | Loại PA · nội dung ≤ 200 · Người dạy · kỳ / mốc | Quá hạn (không có "hôm nay" — lỗi B2) | 1 dòng / Case | v16/case-pa · v7/panel-pilot |
| K7 | Kỳ: mức + nhận xét; cuối: kết luận PA (+ Mini Test nếu bổ trợ miễn phí) | `POST /followups/:id/hoan-tac` (`routes/index.ts:2921`); Kết thúc PA sớm + `hoan-tac-ket-thuc`; Lưu nháp (chip "Có nháp", hạn không đổi) | Một PA: `NganCase viec="ghi-ket-qua"`; gộp lớp + kỳ: `LuoiKetQuaPa` (mỗi dòng một PA) | Công việc · khối "PA đang chạy" · hồ sơ HV / lớp · Tổng quan QL "PA chưa có Kết quả" · trang Tutor (chỉ xem) | Mức tiến bộ · nhận xét ≤ 200 (Giữ nguyên ≥ 8 ký tự — N56 ④) · ô Tutor (GV / danh bạ / gõ tay) · số buổi a/b · Có / Không (tuỳ chọn, sau khi có tên Tutor) · Lưu nháp · Lưu | Có nháp · quá hạn · hôm nay · lưới lỗi từng dòng [S] | 1 dòng / PA; gộp lớp+kỳ = 1 việc ("1 em · 2 việc" khi một HV hai PA) | v21/tutor-ket-qua · v16/case-pa · v24/cong-viec-gon |
| K8 | như K7 | như K7 | như K7 | Công việc của GV cũ | như K7 | Hạn Thứ Ba tuần sau ngày chuyển | như K7 | — |
| K9 | ≥ ngưỡng (70 %) → mọi Case nhóm tự Hoàn thành; < ngưỡng → thẻ `bao_len_mini_test` (Head) hoặc dòng Xét lại lộ trình (`normal/cuoiKhoa.ts:700`) | Sửa % (cùng người ghi được, lý do tuỳ chọn; máy tính lại: mở lại / đóng Case) — `PUT /mini-test/:id` (`cuoiKhoa.ts:739`); **không có toast Hoàn tác** [S] | `NganCase viec="ghi-ket-qua"` + `paId`; gộp → `LuoiKetQuaPa` | Công việc · hồ sơ HV | % · ngày làm | Đạt / chưa đạt (hệ quả nêu ngay) [S] | 1 dòng / Mini Test | v24/cong-viec-gon · v12/cong-viec |
| K10 | Case có chủ | Đổi người phụ trách (có lịch sử) [S] | `PanelPhanCongMon` (thiếu GV môn / GVCN) · `PanelChonPhuTrach` (`DoiNguoiPhuTrach`); `href` `/hoc-vien/lop/{id}?viec=phan-cong` | Công việc Head · Tổng quan QL "lớp thiếu GV môn" | Ô tìm + chọn GV (N45) | — | 1 dòng / Case; không badge (không hạn) | v9/phan-cong-gv · v8/cong-viec-ql |
| K12 | — | — | Bấm dòng = form Ghi KQ PA (Lưu nháp cạnh Lưu); lớp ≥ 2 PA → lưới | Dưới mục Kết quả PA | "nháp 2/6 · 12/09" | — | **Không** vào n việc / badge / chuông (N54) | v21/tutor-ket-qua · v16/case-pa |

**Thẻ Chờ duyệt cùng họ (không phải dòng việc; tab "Chờ bạn duyệt", `server/src/duyet/loaiYeuCau.ts`):** `khong_theo_doi` (Không cần theo dõi) · `de_xuat_pa` (Đề xuất PA khác) · `bao_len_nguyen_nhan` (Case quá hạn chờ nguyên nhân) · `bao_len_mini_test` (Mini Test chưa đạt) · `ke_hoach_bo_tro` · `giu_pa_gv` · `xin_xoa` (xoá PA quy chế / trạng thái SOS — N37). Chi tiết ở kiểm kê họ Duyệt.

---

## 2. Đánh giá đề xuất GPT

| Đề xuất | Đánh giá | Bằng chứng |
|---|---|---|
| Mock gom theo **tuần + lớp**, chỉ HV có bài; giữ kỹ năng, người giữ bài, quyền chấm chéo | **Đồng ý — đã đúng** | Khoá `…\|p{tuần}\|u{người}` (`mywork.ts:764`), gộp web theo lớp × tuần (`gopViec.ts:85`); lưới `chiHv={emCuaViec}` + `emCoBaiTuan` (`PanelNhapDiemTuan.tsx`), `chiCot={kns}`; người giữ `nguoiGiuO` / `oCuaToi`; chấm chéo `lopFtChoGvSpeaking` + `canChamCheo` + `gvChamHopLe` [M] |
| Progress / Final / Checkpoint đúng lượt | **Đồng ý — đã đúng** | Khoá có `kind`; `luot` = `thuong:{kind}` / `cp:{n}` (`mywork.ts:803`); mục tách `pf` / `cp` (`tongQuan.ts:211`) [M] |
| Lưu một ô / một bài, giữ vị trí, tới bài thiếu kế tiếp khi người dùng chọn | **Đồng ý — đã có** | Lưu từng ô; danh sách lớp chốt lúc mở (`useState` lớp, `choLucMo`); "Lớp tiếp ›" / "Việc tiếp ›" do người bấm (`hetLop`, `onHet`) [M] |
| Bài được người khác chấm xong khi form đang mở **phải báo đúng** | **Đồng ý — CHƯA có** | `saveScore` không kiểm phiên bản (`attempts.ts:2275`) → người lưu sau đè im lặng; cảnh báo "Đã chấm bởi …" chỉ ở ô S và chỉ khi dữ liệu đã tải thấy (`HopNhapDiemHop.tsx:233`); Chấm Speaking giữ ảnh chụp bài chờ lúc mở (`choLucMo`). Xem B1, Q4 |
| Bấm vấn đề đi đúng **lớp / tuần / ô** | **Đồng ý — thiếu một phần** | Trong Công việc: chấm mở đúng lớp + tuần + cột [M]. Thiếu: `moc:` / `mt-thi:` mở Lịch MT cả lộ trình, không trỏ MT (`PanelViec.tsx:238`); `href` (chuông, link) của chấm không có tuần (`mywork.ts:746`), của `moc:` / `mt-thi:` là hồ sơ trơn (`:1810`, `:1838`) — B7 |
| Dời lịch, nhập muộn, khôi phục lượt cập nhật việc, **không bản trùng** | **Đồng ý — đã đúng** | Việc dựng lúc đọc từ ô / lượt (không bảng việc) → không thể trùng; khoá ổn định; dời đổi tuần = dòng mới, dòng cũ hết; nhập vào ô huỷ đưa về "đã làm bài"; lưu vào lượt huỷ tự khôi phục lượt (`moLaiLuotNeuHuy`). Sổ nghĩa vụ upsert theo `khoa` (`phanTich/soNghiaVu.ts`) [M] |
| So **N81** | **Khớp phần lớn, lệch 3 chỗ** | Đúng: việc thường bỏ ở một chỗ (`mywork.ts:920`), Phân tích vẫn đếm (`kemQuaHan30`, sổ coi `huy_vang = 3` là chưa làm), nhập muộn nhận điểm. Lệch: S chấm chéo không huỷ (B3) · lớp đã kết thúc không huỷ + trần 50 lượt / đêm (B5) · việc có kỳ / bước sau bị ẩn làm tuyến kẹt (B4) |
| Nối mô tả → xác nhận → thêm / xác nhận PA → KQ / Mini Test theo nhánh thật | **Đồng ý — đã nối trong mã**, cần vẽ thành tuyến | Thứ tự máy: K2 / K3 → K4 (hoặc K1 → PA bổ trợ) → K7 → K9; K6 cho Case tay. Mục 3 |
| Mỗi lần mở đúng Case / PA, kể cả nhiều PA một HV | **Đồng ý — đúng trong Công việc, sai ở lối vào ngoài** | Dòng mang `caseId` + `paId`, khoá theo PA (`xnpa:` / `action:`); `NganCase` nhận `paId`. Nhưng `href` của K1 / K2 / K4 chỉ `{caseId}` (`mywork.ts:1575`) → chuông / Nhắc mở Case không đúng PA — B6 |
| Hiện căn cứ + kết quả trước đó ngay chỗ quyết định | **Đồng ý — một phần** | Lưới KQ PA có "MT gần nhất" mỗi dòng (`LuoiKetQuaPa.tsx:389`); tóm tắt theo dõi có "Gần nhất" (`ketQuaGanNhat`). Panel Case (K1 / K4) chưa kiểm có hiện điểm vs kỳ vọng + nhận xét MT cạnh nút quyết định [S] — mockup nên bắt buộc |
| PA đang chạy + Tutor theo N54 không thêm việc / badge | **Đồng ý — đã đúng** | Khối PA đang chạy ngoài `n việc` / badge / chuông (`PaDangChay.tsx`); không có nhánh Tutor trong `myWork` [M] |

---

## 3. Chuỗi nhiều bước (đầu vào cho N87 — chủ SP chốt)

| Tuyến (lần phát sinh) | Bước → người | Bước do người khác / Head |
|---|---|---|
| **Case Mock FT (SOS)** — máy tạo Case + PA quy chế khi chốt SOS lượt | ① Mô tả Case (K2, GVBM kỹ năng) — bỏ qua nếu bài có nhận xét; S chấm chéo: ①' Xác nhận Case Speaking (K3, GV phụ trách S, **sau** khi GV Speaking khác chấm — C4) → ② Xác nhận PA / Chọn PA (K4 / K5, chủ Case) → ③ Ghi KQ PA mỗi kỳ (K7, người giữ KQ) → ④ Kết quả cuối (K7) → Case xong | Head: duyệt Không cần theo dõi · Đề xuất PA khác · Báo QL khi quá hạn · **Xếp lịch MTn / Nhập dự kiến thi** (T1 / T2, khi PA cần mốc) — giao được cho BPXL |
| **Case Progress lớp thường** | ① Xác nhận Case + PA Bổ trợ (K1, GVBM; GVCN làm được) → ② Ghi KQ PA (K7, Người dạy) → ③ Ghi Mini Test (K9, GVCN lớp đang học) | Head: kế hoạch bổ trợ (thẻ) · Mini Test chưa đạt (thẻ) → Xét lại lộ trình |
| **Case tạo tay / chuyển cấp / khai bù** | (⓪ Phân công K10 nếu không chủ — Head) → ① Thêm PA (K6, chủ Case; dự phòng Head) → ② Ghi KQ PA → ③ Kết quả cuối | — |
| Chuyển lớp / đổi GV giữa chừng | KQ PA của GV cũ (K8) → về chủ Case mới | — |

**Khuyến nghị:** MỘT tuyến **"Case"**, cha = Case (`case:{id}`); bước = mọi việc có `caseId` (K1–K10, T1 / T2 qua `case_id` của PA) + thẻ Chờ duyệt có đối tượng Case / PA. Nhiều PA một Case = nhánh song song ("2 bước đang làm" — N85). **Không** đưa Chấm (C1–C5) vào tuyến: một lượt chấm sinh nhiều Case khác người; ở bước Case chỉ cần link về lượt / ô điểm. T3 (MT sau ngày thi) thuộc lộ trình, không thuộc tuyến Case.

---

## 4. Nghi lỗi đã thấy trong mã

| # | Tệp:dòng | Kịch bản | Mức |
|---|---|---|---|
| B1 | `server/src/fasttrack/attempts.ts:2275` (`saveScore` không kiểm phiên bản) · `web/src/modules/fasttrack/HopNhapDiemHop.tsx:233` · `PanelChamSpeaking.tsx` (`choLucMo`) | GV nhập R = 6.5 lúc 8:55; Head mở lưới từ 8:50 (dữ liệu cũ), lưu 7.0 lúc 9:00 → điểm GV bị đè, không ai được báo (chỉ lịch sử ô có). Với S: hai GV Speaking cùng chấm một bài | **Mất dữ liệu** |
| B2 | `server/src/worklist/mywork.ts:1492` | "Thêm PA" hạn đúng hôm nay vẫn `normal` → không vào badge "cần làm ngay" (quá hạn + hôm nay) trong khi việc khác cùng hạn có | Sai đếm |
| B3 | `server/src/fasttrack/absence.ts:236–247` (loại S Mock / MT0) + `mywork.ts:919–920` (bỏ `score` khỏi lọc 30 ngày) | Bài S MT2 tuần W1 SEP chưa ai chấm → 30/11 vẫn ở Chấm Speaking, tab đỏ mãi; trái N81 "mọi loại việc (kể cả chấm)" | Sai luật |
| B4 | `mywork.ts:920` × `cases/cases.ts:4280 / 4845 / 5185` (`action_due` chỉ tiến khi ghi) | PA hạn kỳ 1 là 06/10, GV không ghi → 06/11 việc biến; PA vẫn "Đang thực hiện", không kỳ 2, không ở "PA đang chạy" (chỉ PA chưa tới hạn) → không ai được nhắc, Case không đóng. Tương tự Mô tả Case > 30 ngày → Case kẹt không nguyên nhân (trái N8 ⑤) | Sai người-bước (mất nhắc) |
| B5 | `absence.ts:222` (`TRAN_LUOT_HUY_30 = 50`), `:236` (`c.status = 'active'`) | Bài lớp đã kết thúc không bao giờ huỷ → hiện mãi ở Công việc GV cũ dù > 30 ngày; tồn > 50 lượt thì trễ nhiều đêm | Sai luật nhẹ (xem Q3) |
| B6 | `mywork.ts:1575` (K1 / K2 / K4), `:1616` (K3) | `href` chỉ `{caseId}` → mở từ chuông / Nhắc / link: vào Case nhưng không đúng PA / form khi Case có nhiều PA | Sai bước (lối vào ngoài) |
| B7 | `web/src/modules/congViec/PanelViec.tsx:238`; `mywork.ts:1810`, `:1838` | "Xếp lịch MT3 cho An": panel Lịch MT cả lộ trình, người dùng tự tìm hàng; từ chuông vào hồ sơ trơn | UX (không tới đúng ô) |
| B8 | `mywork.ts:1779–1782`, `:1820` | Mỗi GET Công việc của Head: đọc `SQL_MOC`, **ghi** `dienMocQuyChe`, đọc lại; thêm `sqlMtThi` — ghi trong GET + 3 câu lặp | Compute (đo ở `do-compute.md`) |
| B9 | `shared/domain/tongQuan.ts:46, 178`; `DanhSachViec.tsx:153` | `do_plan` có nhãn / mục nhưng không nơi nào sinh | Dọn mã |
| B10 | `server/src/routes/index.ts:3247` | Chú thích "sửa Mini Test: chỉ Quản lý" sai với `quyenGhiMiniTest` (`normal/cuoiKhoa.ts:764`) | Chú thích cũ |

---

## 5. "Làm thay" trong họ này (N88: BỎ hết; có quyền sửa → mở thẳng form)

| Chỗ | Tệp:dòng [M] | Việc cần làm |
|---|---|---|
| Panel đọc trung gian `TomTatTheoDoi` (việc người khác, không có cờ làm thay — chủ yếu Case K1–K7) | `HoTroHocVienTab.tsx:579, 813–815, 898–943` | Thay bằng chính panel việc ở chế độ chỉ xem (N88 "người chỉ có quyền xem vẫn mở được nội dung") |
| Dải "Bạn đang làm thay {ai}." + nhãn đầu panel "Làm thay · / Theo dõi · / Chỉ xem ·" | `HoTroHocVienTab.tsx:580–589`; `web/src/modules/worklist/TongQuanVai.tsx:88–92`; khe `daiLamThay` `ui/KhungPanel.tsx:166, 453`; `ui/DaiLamThay.tsx` | Bỏ dải; đầu panel ghi "Phụ trách {tên}" như trường thường |
| Nhãn / số "· n làm thay" ở đầu mục, loại khỏi `n` | `DanhSachViec.tsx:173–175, 249–251`; `HoTroHocVienTab.tsx:286, 371–375, 557` | Bỏ nhãn; quyết định dòng nào nằm trong "Của tôi" (Q5) |
| Chữ quy chế "Bạn nhập hộ ·" (panel GV trễ chấm) · Chấm Speaking hàng đợi người khác | `PanelViec.tsx:275, 320` (`nhapHo`); `PanelChamSpeaking.tsx` (`quyCheChamSpeaking(nguoi != null)`) | Bỏ |
| Hậu tố lý do "chưa ghi" / "người phụ trách chưa làm" trên dòng của người khác | `mywork.ts:1296`, `:1571` | Bỏ (Phụ trách đã có cột riêng) |
| Cờ `lamThay` trên dòng KHÔNG-của-tôi trong "Của tôi" của GV: PA bổ trợ miễn phí của Người dạy khác, Mini Test (GVCN lớp mới / GV cũ) | `mywork.ts:1312`, `:1680` | Xem Q5 |
| Cờ `lamThay` "Tất cả" / "Của một GV" | `mywork.ts:2083–2086`, `:2222`; hàm `lamThayCua` `:2253` | **Giữ phép kiểm** (đổi tên kiểu `suaDuoc`) — web cần biết mở form hay chỉ xem; chỉ bỏ phần chữ |
| Hướng dẫn "Việc của {vai}. Bạn làm thay được." | `web/src/modules/huongDan/NutHuongDan.tsx:257, 298` | Đổi chữ |
| "Chỉ xem · GV / Head nhập" (CX không sửa điểm — N52) | `PanelNhapDiemTuan.tsx:56, 87` | Giữ (chỉ xem hợp lệ, không phải làm thay) |

---

## 6. Chữ "em" chỉ HV (N89 → "HV")

Khoảng **40 chuỗi** trong họ này (không tính chú thích mã):
- `server/src/worklist/mywork.ts` (nhóm của họ): hướng dẫn Nhập điểm "Các em cùng lớp…" (`:348`), Thêm PA "…sẽ làm gì cho em" (`:352`), Xác nhận Case Speaking "…của em có Case" (`:282`), Mini Test "Em đã học bổ trợ…" (`:342`, lý do dòng `:1674`), MT cũ "MT1 · 3 em" (`:1764`) — 6.
- `shared/domain/gopViec.ts:156, 160`: đơn vị dòng gộp "n em", "1 em · 2 việc" (mọi dòng gộp Case / KQ PA) — 2.
- `web/src/modules/congViec/`: `XacNhanPaLo.tsx` "Xác nhận PA · {n} em", "Đang xác nhận {n}/{m} em", "Thử lại · {n} em", "Đã xác nhận {n} em", "Đề xuất PA khác cho em này…", "Em đã có người dạy giữ nguyên" (6) · `LuoiKetQuaPa.tsx` "{n} PA · {m} em", mẫu nhập "Em học được gì, còn yếu gì" (2) · `ChamSpeakingMuc.tsx` "{n} em" · `PaDangChay.tsx` "n em" — ~10.
- `web/src/modules/cases/` (panel Case / PA): ~14 chuỗi — vd mẫu nhập "Em vướng gì ở {kn}? Gõ ở đây" (×3), "Sau cả đợt hỗ trợ, em tiến bộ đến đâu?", "Em tiến bộ đến đâu", "Ví dụ: Em nghỉ ốm cả tuần cuối…" (`CasePanel`, `CapNhatTuan`, `ThaoTacCase`, `DoiPa`, `BuoiTutorO`, `QuickReport`, `SkillBoard`).
- Chấm: `cham/LuoiFT.tsx` 3 · `fasttrack/HopNhapDiemHop.tsx` 4.

---

## 7. Câu hỏi logic còn mở (chỉ câu đổi luật)

| # | Tình huống | Khuyến nghị |
|---|---|---|
| Q1 | **N81 × việc có kỳ / bước sau.** PA "Bổ trợ Reading" hạn ghi KQ kỳ 1 là 06/10, GV không ghi; 06/11 việc biến khỏi Công việc, PA vẫn chạy, không kỳ 2, Case không bao giờ đóng. Mô tả Case quá 30 ngày cũng biến → Case kẹt (N8 ⑤ bắt phải làm). | Kỳ KQ PA quá 30 ngày: máy ghi kỳ đó "không ghi" (Phân tích tính thiếu) và **tự sang kỳ kế** (việc mới, hạn mới). Mô tả Case / Xác nhận Case / Xác nhận PA (bước chặn cả tuyến): **không ẩn** theo N81, đã có thẻ Báo QL cho Head. |
| Q2 | **N81 × Chấm Speaking chấm chéo.** Bài S MT2 W1 SEP chưa ai chấm, 30/11 vẫn trong hàng đợi, tab đỏ mãi. | Áp N81 như mọi bài: sau 30 ngày "Đã huỷ · quá hạn chấm", sổ nghĩa vụ tính cho nhóm GV Speaking; nhập muộn vẫn nhận. |
| Q3 | **N81 × lớp đã kết thúc (N71 "cho GV làm nốt").** Final lớp BE 03 kết thúc 10/10, còn 4 bài chưa chấm; 30/11 vẫn ở Công việc GV cũ. Hiện mã cố ý không huỷ ô lớp kết thúc để Cuối khoá tính đủ môn. | Công việc **ẩn** sau 30 ngày như mọi việc (N81 mới hơn N71), nhưng **không huỷ ô** của lớp đã kết thúc (giữ dữ liệu cho Cuối khoá); Phân tích vẫn đếm thiếu. |
| Q4 | **Hai người cùng chấm một ô.** GV và Head cùng mở lưới; Head lưu sau → điểm GV bị đè im lặng. | Máy chủ nhận "điểm lúc mở"; khác điểm hiện tại → không ghi, hỏi MỘT câu tại ô: "Đã chấm bởi X lúc Y: 6.5 — Ghi đè / Giữ"; lịch sử ghi cả hai. |
| Q5 | **Dòng của người khác trong "Của tôi" (sau N88).** Mini Test của An (đã chuyển lớp): GVCN lớp mới giữ việc, GV cũ (Người dạy) cũng thấy dòng ở "Của tôi" với nhãn "làm thay". Bỏ nhãn thì dòng này còn ở "Của tôi" không? | "Của tôi" chỉ việc mình giữ (N85); người khác có quyền thấy bước đó ở tuyến Case / Đang theo dõi và mở thẳng form (N88). Áp chung cho PA bổ trợ miễn phí của Người dạy khác. |
| Q6 | **Tuyến Case (N87 — PTA đề xuất, chủ SP chốt).** Một HV có Case Reading: Mô tả → Xác nhận PA → 3 kỳ KQ → Kết quả cuối, xen Head xếp MT và duyệt Đề xuất PA khác. | Chốt MỘT tuyến "Case", cha = Case; mọi bước có `caseId` + thẻ duyệt của Case / PA là bước; nhiều PA = nhánh song song; Chấm và "MT sau ngày thi" **không** vào tuyến. |
