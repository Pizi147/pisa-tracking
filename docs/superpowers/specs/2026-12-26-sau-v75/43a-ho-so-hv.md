# 43a · Đầu Hồ sơ HV, Hành trình

> Phiên code: dùng `superpowers:executing-plans`, làm từng việc, đánh dấu ô `- [ ]`. Đọc kèm: `ke-hoach.md` mục 3 và 43a · N477 mục 6e 6f, N494 mục 4, N496 ③, N500, N501 ①, N506 ④, N63 ⑤, N226 ④, N261 ở `plan.md` · `../2026-12-25-gop-y-buoi-hop/luat-moi.md` dòng 64–74, 150–155 · `../2026-12-25-gop-y-buoi-hop/ghi-chep/`: `T4-ho-so-hv.md` mục 3 đến 5, `T9-viec-hien-o-dau.md` mục 3b đến 3g (`luat-moi.md` thắng hai tệp này) · `DESIGN.md` T1 đến T7 · `../2026-12-26-giam-doc-turso/ke-hoach.md` mục 5.

## 1. Đích

Mở hồ sơ một HV là đọc được ngay ba điều: điểm tới đâu, đang SOS và phương án gì, ý thức ra sao; biết hỏi ai (TVV, GV từng kỹ năng). Muốn biết chuyện cũ thì mở Hành trình: mỗi lộ trình một dòng thời gian, bấm mốc nào ra đúng khung của mốc đó.

**Cách làm:** không dựng trang mới.
- Đầu hồ sơ và mốc điểm của Hành trình đọc dữ liệu hồ sơ **đã nạp** (`mocDuong`, `attempts`, `bangKyNang`), nên số ở hai nơi không thể lệch nhau.
- Hành trình chỉ hỏi máy chủ phần còn thiếu, một request khi mở tab. Bước của tuyến lấy từ `dungTuyenLo` đang có: quyền xem, số bước, "xong" đều đã tính sẵn, không viết luật thứ hai. Chia giai đoạn là hàm thuần ở `shared/`.
- Link cũ (khoảng 40 chỗ máy chủ tạo, cộng chuông đã gửi) đổi nghĩa **lúc đọc**, không sửa từng chỗ.

| | 43a-1 | 43a-2 |
|---|---|---|
| Việc | 1 đến 4: đầu hồ sơ, Quay lại, hai tab | 5 đến 8: Hành trình, bàn giao, chốt |
| Quyền | thu hẹp hoặc giữ, không mở thêm | **có** (ai thấy mốc nào): `/security-review` |

- **Nhánh:** `claude/dot-43a-1-dau-ho-so`, rồi `claude/dot-43a-2-hanh-trinh`. **Model:** Opus 5.6 · high. **Phương án B:** Sonnet 5.6 · xhigh. **Migrate:** không.
- **Phải vào main trước:** 39a-2 (khung 720), 39g (`di-trang`, `MuiTenMo`), 40b (`TangViPham.tsx`, tham số `vp`), 41c (khối Công việc, thẻ chuyển lớp), 42a-2 (`caseMoLo`, tuyến đóng khi hết Case), 42b-2 (`hienMoiVao`, `PhieuMt`, ‹ › cạnh tên, menu ⋯ chia tầng, hai tab ở Hồ sơ Lớp), 42d (ô chấm; hai phiếu cùng sửa trang này).
- **Không chạy cùng lúc:** 43b, 42e, 44 và phiếu nào đụng `StudentDetailPage.tsx`, `ThanhTruocSau.tsx`, `StudentYThucSection.tsx`, `profile.ts`, `BanGiaoPanel.tsx`.
- **Khung:** màn 6, `thiet-ke/v75/y/b-1-ho-so.js` (`veDau`, `veTabs`, `veTh`, `veHanh`, `phieuChuyen`), `b-1-dung-chung.js` (`nhanMoiVao`, `dongBanGiao`, `docBanGiao`, `thanhSosCu`). **Không chép:** chữ "Đã hết SOS" (đúng là **Không SOS**, N506 ④); bảng điểm tạm (N501 ①); nút "+ MT" và MT thêm (phiếu 44).

**Đã đo trên bản chép (25/12):** 156 lần chuyển lớp cùng lộ trình, 1 lần không có phiếu bàn giao · 96 lần đổi GV đã áp, 27 lần có bàn giao · 184 dòng việc tay gắn 101 HV, nhiều nhất 8 một HV · 84 Case GV báo không gắn MT nào · gộp theo tuyến: giữa 3 mốc, 90 % dưới 6, nhiều nhất 12 một lộ trình (T9), nên không cần lọc hay chia trang.

## 2. Bảng tệp

| Tệp | Làm gì |
|---|---|
| **Thêm** `shared/domain/suKienHv.ts` (xuất ở `index.ts`) | Kiểu mốc, `chiaGiaiDoan`, `gopGvKyNang` |
| `shared/domain/{hoSoHocVien,duongHoSo}.ts` | Bốn tab, link cũ |
| `server/src/students/profile.ts` | GV từng kỹ năng, lớp để Quay lại, các lớp cũ cùng lộ trình |
| **Thêm** `server/src/students/suKien.ts`; `server/src/routes/index.ts`, `server/src/worklist/mgmttasks.ts` | Đường Sự kiện, việc tay của một HV |
| `web/src/ui/ThanhTruocSau.tsx` | Luôn về cha, ‹ › cạnh tên |
| `web/src/modules/students/{StudentDetailPage,DauHoSo}.tsx`, `hoSo/{DuongToiTarget,LopDaHoc}.tsx` | Vẽ đầu hồ sơ, tab |
| **Thêm** `web/src/modules/students/hoSo/{HanhTrinhHv,PhieuChuyenLop}.tsx` | Tab Hành trình, phiếu chuyển lớp |
| `web/src/modules/yThuc/StudentYThucSection.tsx`, `web/src/modules/classes/BanGiaoPanel.tsx`, `web/src/index.css` | Tách tab, nút Sửa, hình |
| **Thêm** `server/src/tests/{prDot43a1,prDot43a2}.tests.ts` (đăng ký cuối `run.ts`), `shared/i18n/en/dot43a.ts`; `shared/huongDan/{gv,ql,cx,admin}.ts`, `server/src/tests/tocDoDuong.ts` | Phép kiểm, bản Anh, hướng dẫn, trần |

## 3. Các việc

Lệnh chung, gọi là **KIỂM**: `npm run build:server && PISA_CHI_TEP=prDot43a1 node dist-server/server/src/tests/run.js` (43a-2: `prDot43a2`). Đỏ trước là thấy đúng tên phép trong "KHÔNG ĐẠT"; xanh là "0 KHÔNG ĐẠT", mã thoát 0. Đổi web thì thêm `tsc` của web.

### PR 43a-1

#### Việc 1 · Máy chủ: dữ liệu đầu hồ sơ
- [ ] **GV đủ kỹ năng:** `docGvcn` ở `studentProfile` nay chỉ đọc dòng `is_core = 1`. Bỏ điều kiện đó, đọc mọi phân công `active` của lớp trong **cùng câu**; tên GVCN vẫn là dòng `is_core` đầu tiên theo `id` (các chỗ dùng `gvcnHienTai` không đổi).
- [ ] `gopGvKyNang(pc: readonly { userId: number; ten: string; skill: string | null; isCore: boolean }[], mon: readonly { ma: string; ngan: string }[]): { nhan: string; ten: string | null; gvcn: boolean }[]`: GVCN đứng đầu, rồi theo thứ tự môn; một người nhiều môn thì gộp (`L R`); `writing1` + `writing2` cùng người thành `W`; dữ liệu cũ có `writing` và `reading_writing` thì tính cho từng môn con; môn chưa có GV: `ten: null`. Trả ở `dauHoSo.thongTin.gv`. `mon` là môn của lớp (`boMonThuong` với lớp thường).
- [ ] **Lớp để Quay lại:** `viewer.lopVe: { id: number; code: string } | null`, lấy lớp đầu tiên người xem mở được (cùng phép `can(ATTEMPT_VIEW)` như `moLop`), theo thứ tự: `lopDangGiu` → lớp ở `chiXemLopCu` (GV lớp cũ: lớp mình dạy) → các ghi danh từ mới tới cũ. Không có: `null`.
- [ ] **Chuyển lớp cùng lộ trình:** `dauHoSo.lopTruoc: { lenhId: number; code: string; coPhieu: boolean; doc: boolean }[]`, một câu theo `ix_lenh_hv`: `huong = 'chuyen_lop'`, `trang_thai = 'da_chuyen'`, ngày thi hành nằm trong lộ trình đang xem, mới trước. `coPhieu` dùng `CO_PHIEU_GOC_SQL`. `doc = false` với BPXL (`boVaiBpxl`).
- [ ] **Phép đỏ** `43a1-1a`: A (GVCN) dạy L, R; B dạy W1, W2; không ai dạy S → `[{nhan:'L R',ten:A,gvcn:true},{nhan:'W',ten:B,gvcn:false},{nhan:'S',ten:null,gvcn:false}]`; W1, W2 khác người → hai dòng `W1`, `W2`; GVCN không dạy môn nào → dòng đầu `nhan: ''`, `gvcn: true`.
- [ ] **Phép đỏ** `43a1-1b`: HV chuyển X → Y: GV chỉ dạy X có `lopVe.code === X`, GV Y và Head có `Y`; HV Tạm dừng → lớp giữ chỗ; người không mở được lớp nào → `null`. Lệnh còn `cho`, lệnh đã Hoàn tác, lên Fast Track: không vào `lopTruoc`.
- [ ] KIỂM xanh; số câu `GET /students/:id` tăng đúng 1. Commit `43a: dữ liệu đầu hồ sơ`.

#### Việc 2 · Quay lại, ‹ › cạnh tên
- [ ] `ThanhTruocSau`, `DuongVe` thêm `luonVeCha?: boolean`: nút là `‹ {cha.ten}`, không menu "Các bước". Trong chồng bước (`useChongVe`) có trang của **đúng lớp đó** thì về URL ấy (đúng tab con, chỗ cuộn); không thì `ve(cha.url, true)`. Cờ `veCha` tính như lùi, nên Hồ sơ Lớp không nhận HV làm nguồn.
- [ ] Hồ sơ HV: `cha` = `viewer.lopVe`, rỗng thì `trangCha('hoc-vien')`. Nút lùi của trình duyệt giữ nguyên: vẫn về Công việc, đúng dòng.
- [ ] Cụm ‹ n/N › đứng ngay sau tên HV: 42b-1 đã đổi chỗ trong `ThanhTruocSau` dùng chung, ở đây chỉ kiểm và sửa phần Hồ sơ HV (nút bên phải vẫn sát mép). Phím `[` `]`, tên danh sách ở `title` giữ. MT, GV xem ảnh trước / sau để không lệch.
- [ ] **Phép đỏ** `43a1-2` (hàm thuần `dichVe(chong, cha, luonVeCha)` ở `ThanhTruocSau`, tách ra `lib/quayLai.ts` để kiểm được): chồng `[Công việc]`, cha lớp Y → `/hoc-vien/lop/Y`, `laCha = true`; chồng `[Công việc, /hoc-vien/lop/Y?tab=y-thuc]` → đúng URL có `tab=y-thuc`, `laCha = false`; không `luonVeCha` → như nay (`chong[0]`).
- [ ] KIỂM xanh, tsc sạch. Commit `43a: Quay lại về Hồ sơ Lớp`.

#### Việc 3 · Thẻ đầu ba nhóm, hàng người
- [ ] **Hàng người** (`DongThongTin`): Lớp (+ "Mới vào · Đọc bàn giao" của 42b) · TVV | vạch mờ | GVCN và GV từng kỹ năng. Người thiếu: "Chưa có", màu cảnh báo như "Chưa xếp lớp" nay. Bỏ chữ Ý thức (sang nhóm 3). Môn học, Target, Dự kiến thi, Thi thật, Lộ trình, Liên hệ, ngày của lộ trình cũ: giữ. Lộ trình cũ: chỉ lớp và GVCN lúc đó, không GV kỹ năng.
- [ ] **Đổi lớp cùng lộ trình:** ngay sau mã lớp, chữ nhạt "từ FT 21, FT 18" (`lopTruoc`), mỗi mã bấm một phiếu (T1: `tai-cho`). `coPhieu` → `?ban-giao={lenhId}`; không → `PhieuChuyenLop` (Việc 7; ở 43a-1 tạm là chữ thường). `doc = false` → chữ thường.
- [ ] **Ba nhóm** trong thẻ số: `DuongToiTarget` nhận thêm `phu?: ReactNode`, vẽ sau dãy số, trên đường tới Target; ngăn bằng vạch dọc mờ 1 px, không nền riêng.
  - **Điểm:** Overall · Kỳ vọng · Thiếu nhiều nhất, giữ mọi thứ đang có. Tên lượt và tuần cạnh Overall bấm ra phiếu MT tại chỗ (`PhieuMt`, `trongPanel`).
  - **SOS và PA:** "SOS 2 · MT 1" từ `sosLevel` của lượt có điểm mới nhất, bấm mở tuyến bằng `moBuoc({ loai: 'sos_cha', id: lượt })`; không có mức: "Không SOS", chữ thường. "PA · 3 đang chạy" đếm bằng `dangChay` trên `bangKyNang` (**không** dùng `activeInterventions`, số đó cộng cả PA đã xong), bấm ra hộp nhỏ ngay dưới: kỹ năng, tên PA, người giữ, hạn; bấm dòng mở Case. Lớp thường không có ô SOS. Cả nhóm rỗng thì bỏ nhóm và vạch.
  - **Ý thức:** `oYThuc` đang có (bậc, WL đỏ, dự kiến), thêm "n chờ xử lý" từ `/y-thuc` đã nạp; bấm sang tab Ý thức - Vi phạm.
- [ ] BPXL: không PA (`khongXemCase`), không Ý thức. Lộ trình cũ: chỉ nhóm Điểm.
- [ ] **Phép đỏ** `43a1-3` (hàm thuần `tomPa(bang)` ở `hoSoHocVien.ts`): PA `started`, `planned`, `done`, `cancelled` → `so === 2`, đúng hai dòng. Ảnh 1440 và 1280, sáng tối: SOS 2 có PA · Không SOS · lớp thường · HV thiếu TVV · 5 GV · BPXL · lộ trình cũ.
- [ ] KIỂM xanh. Commit `43a: thẻ đầu ba nhóm, hàng người`.

#### Việc 4 · Hai tab Ý thức - Vi phạm, Tình hình học tập - SOS
- [ ] `HO_SO_TABS = ['hoc-thuat', 'y-thuc', 'tinh-hinh', 'hanh-trinh']`; nhãn "Học thuật", "Ý thức - Vi phạm", "Tình hình học tập - SOS", "Hành trình" (tab cuối vẽ từ 43a-2; ở 43a-1 `hanh-trinh` vẫn về Học thuật).
- [ ] **Link cũ:** `docThamSoHoSo` đọc `tab=y-thuc` + `sub=phoi-hop` hoặc `tinh-hinh` thành `tab: 'tinh-hinh'`. `duongHoSoHocVien` không đổi, nơi tạo link không sửa. Đổi tab thì xoá `sub`.
- [ ] `StudentYThucSection` thêm `phan: 'vi-pham' | 'tinh-hinh'` thay `TabNho` và state theo URL; nội dung hai phần giữ nguyên (phần vi phạm là của 40b, chỉ chuyển chỗ). `mo=`, `xl=`, `vp=` vẫn chạy ở tab Ý thức. Số chờ (`soTab`, `badgeCho`) lên tab chính, tính từ `/y-thuc` trang đã nạp; phần cần `/phoi-hop-sos` thì tính khi mở tab, không thêm request lúc mở hồ sơ.
- [ ] Tab Tình hình có thanh gập "SOS các đợt trước · n" (`lan-6.md`), lấy từ lượt đã nạp có `sosLevel` trước lượt mới nhất, cùng dáng thanh SOS cũ của 42b-2, chữ "Không SOS"; bấm mở tuyến của lượt đó.
- [ ] BPXL: Học thuật · "Phối hợp SOS" (`PhoiHopHocVien`, tab `tinh-hinh`) · Hành trình; mở `tab=y-thuc` thì sang tab Phối hợp.
- [ ] Sửa phép cũ theo luật mới, không xoá: `hoSoHocVien.tests.ts` ("A6 ?tab="), `hanhTrinh.tests.ts` (chỗ đọc `HO_SO_TABS`). Tìm hết chữ "Ý thức & Phối hợp" (`shared/huongDan/`, `web/src`, `shared/domain`) và đổi theo nghĩa.
- [ ] **Phép đỏ** `43a1-4`: `tab=y-thuc&sub=phoi-hop` → `tinh-hinh`; `sub=tinh-hinh` → `tinh-hinh`; `tab=y-thuc&mo=xu-ly&xl=5` → `y-thuc`; mọi `duong` có `sub=` mà máy chủ sinh trong bộ mẫu mở đúng tab thứ ba.
- [ ] KIỂM xanh. Commit `43a: hai tab Ý thức và Tình hình học tập`. Mở PR 43a-1.

### PR 43a-2

#### Việc 5 · Máy chủ: Sự kiện của một lộ trình
- [ ] `suKienHocVien(p, studentId, cycleId): { moc: MocHv[]; khac: MocHv[] }`; đường `GET /students/:id/su-kien?lo-trinh=`, quyền vào như `/students/:id/hanh-trinh`. Lộ trình không thuộc HV: 404. Kiểu: `MocHv = { khoa: string; ngay: string; loai: 'sos' | 'case' | 'vi_pham' | 'vi_pham_cho' | 'chuyen_lop' | 'doi_gv' | 'tinh_hinh' | 'tam_dung' | 'target' | 'viec_tay'; luotId?: number; ten: string; phu?: string; dang: boolean; buoc?: BuocTuyen[]; mo?: { loai: string; id: number }; banGiao?: { id: number; loai: 'hv' | 'gv'; cho: string[]; doc: boolean } }`.
- [ ] **Mốc** (đọc bảng gốc, không đọc nhật ký; Hoàn tác xong là tự mất):
  - SOS: mỗi lượt của lộ trình có việc phối hợp hoặc Case là **một** mốc, có ngay lúc tuyến mở; `buoc` từ `dungTuyenLo` khoá `phoi_hop:{lượt}`, thêm một dòng mỗi Case của lượt. `dang` theo luật 42a: còn bước **hoặc** còn Case mở (`caseMoLo`); `ketThuc` của `dungTuyenLo` chỉ tính bước, không dùng một mình. Case không gắn lượt: mốc "Case {kỹ năng}".
  - Vi phạm: mỗi lần xử lý (`discipline_measures.cycle_id`, trừ `thu_hoi`) một mốc, khoá `vi_pham:{lần}`; đang chờ xử lý thì thêm "n vi phạm chờ xử lý", chỉ ở lộ trình đang học.
  - Chuyển lớp (`lenh_chuyen_lop`, đã chuyển), đổi GV của lớp HV đang học **lúc đổi** (`doi_phan_cong` `da_ap`, gộp cùng lớp cùng ngày; có `ban_giao_gv` thì là mốc, không thì vào `khac`).
- [ ] **Sự kiện khác** (`khac`): tình hình học tập, tạm dừng / quay lại (`khoangTamDung`), đổi Target, đổi GV không bàn giao, việc tay. Bảng không ghi lộ trình (tình hình, lệnh chuyển, việc tay) xếp theo ngày, lộ trình là khoảng bắt đầu đến kết thúc.
- [ ] **Việc tay:** `viecTayCuaHv(p, studentId)` ở `mgmttasks.ts`, một câu theo `idx_task_students_student`, có luôn cờ theo dõi (`viec_theo_doi`). Lấy việc gốc: không `parent_task_id`, không `cha_loai`, không `KHUNG_SQL`. Giữ dòng khi `coQuyenViec` (quản lý; việc tự giao đã bị loại ở đó) hoặc người xem là người tạo, người làm, người theo dõi còn vai (`laHieuLuc`). Còn lại **không trả**, kể cả số đếm.
- [ ] **BPXL** (người không qua `boVaiBpxl`): chỉ mốc SOS, chỉ `khoa`, `ngay`, `luotId`, `ten`; không `buoc`, `phu`, `mo`; `khac` rỗng. Lọc ở máy chủ.
- [ ] **Phép đỏ** `43a2-5a`: HV có SOS ở MT1 với 3 bước và 2 Case → đúng 1 mốc `sos`, `buoc.length === 5`; hết 3 bước còn 1 Case → `dang === true`; hết cả Case → `false`; Hoàn tác chuyển lớp → mốc mất; đổi GV trước ngày HV vào lớp → không có.
- [ ] **Phép đỏ** `43a2-5b` (vai): việc tay Head giao GV A: A, Head thấy; GV B cùng lớp, TVV không thấy và chuỗi trả về không chứa tên việc; việc A tự giao: Head cũng không thấy. BPXL: chuỗi trả về không có "Case", "REPORT", tên GV, tên PA.
- [ ] **Phép đỏ** `43a2-5c`: HV 1 mốc và HV 12 mốc cùng số câu SQL.
- [ ] KIỂM xanh. Commit `43a: máy chủ Sự kiện`.

#### Việc 6 · Tab Hành trình
- [ ] `chiaGiaiDoan(luot: readonly { khoa: string; id?: number; iso: string; coDiem: boolean }[], bd: string, homNay: string, sk: { moc: MocHv[]; khac: MocHv[] }): { sapToi: string[]; giaiDoan: { khoa: string; moc: MocHv[]; khac: MocHv[] }[]; dau: { moc: MocHv[]; khac: MocHv[] } }`. Đầu vào là kết quả `mocDuong` (MT, Test lớp thường, thi thật). Mốc có `luotId` nằm ở đúng lượt đó dù xảy ra sau MT kế; còn lại vào lượt gần nhất trước ngày của nó; trước lượt đầu thì vào `dau`. Lượt chưa có điểm từ tuần này trở đi: `sapToi`; tuần đã qua: giai đoạn thường, chữ "Vắng", "Chưa có điểm" như `mocDuong`.
- [ ] `HanhTrinhHv.tsx`, theo khung `veHanh`, mới ở trên: Sắp tới (MT kế, thi thật dự kiến) → từng giai đoạn: tuần, "MT 3" (bấm ra `PhieuMt`), điểm, ✓ Đạt kỳ vọng / Dưới kỳ vọng, "n sự kiện" → các mốc → "Sự kiện khác · n" gập → "Bắt đầu lộ trình". Tên mốc SOS: "SOS 2 · MT 3", mức lấy từ lượt đã nạp. Tuyến đang chạy: chấm rỗng, "Đang theo dõi".
- [ ] **Bấm:** chữ của mốc mở khung sẵn có qua `moBuoc` (`sos_cha`, `xu_ly_xong`, `tinh_hinh`, `mgmt`), Case qua `moCase`; "chờ xử lý" sang tab Ý thức. Mốc không mở được: chữ thường. Mũi (`MuiTenMo`) xổ các bước ngay dưới, 0 request; bước mở theo `moDuocBuoc`.
- [ ] Mỗi lộ trình một dòng thời gian theo `HangLoTrinh` đang chọn. Đang tải: khung xương ba dòng; lỗi: "Thử lại" tại chỗ; rỗng: "Chưa có mốc nào". Khối gập "Lớp đã học" dời xuống cuối tab này (câu ①), sửa phép quét mã ở `prVaiB.tests.ts` khối 10.
- [ ] **Phép đỏ** `43a2-6`: MT1 `2026-09-07`, MT2 `2026-10-05`; Case của MT1 mở ngày 08/10 → ở giai đoạn MT1; tình hình 08/10 → MT2; đổi Target 01/09 → `dau`; MT3 tuần sau chưa điểm → `sapToi`; không lượt nào → mọi mốc ở `dau`, không mất mốc (tổng vào bằng tổng ra).
- [ ] N517 ③: mốc Kết quả PA hiện thêm dòng "bài, dạng bài · kết quả" GV đã ghi (`docBai`, `shared/domain/baiLam.ts`; đọc kèm câu `case_followups` sẵn có, không thêm câu SQL). Vai không xem được Case thì không thấy. Không đưa vào Báo cáo PH.
- [ ] KIỂM xanh; ảnh GVCN, TVV, BPXL, HV 12 mốc, lớp thường, rỗng. Commit `43a: tab Hành trình`.

#### Việc 7 · Bàn giao, phiếu chuyển lớp
- [ ] Dưới mốc chuyển lớp và đổi GV có `banGiao`: dòng "Bàn giao" + "Còn chờ {tên}" hoặc "✓ Đã đủ"; bấm mở khung xem. Đây là đường duy nhất khi nhãn "Mới vào" đã mất, nên **không** đặt hạn ngày. Đổi GV mở `BanGiaoGvPanel` (đã có xem, sửa, mở lại theo quyền).
- [ ] **Sửa:** khung xem `docLenh` nay luôn chỉ đọc. Máy chủ đã trả `suaDuoc` cho phiếu đã xác nhận: có thì hiện nút **Sửa** ở chân, bấm chuyển sang chế độ sửa sẵn có của `BanGiaoPanel` (`classId` = lớp nguồn, `lenhId`), "Quay lại" về khung xem. GVBM chỉ sửa môn mình (`monGhi`). Không đổi quyền ghi ở máy chủ.
- [ ] **(N532, chủ SP 28/12) Đọc trước bàn giao:** phiếu chưa xác nhận đủ thì GV lớp mới (GVCN, GVBM lớp đến) cũng đọc được phần đã viết, chỉ xem, phần chưa viết ghi "Chờ {tên}"; dải Sắp chuyển hiện nút "Đọc bàn giao" ngay từ khi có phiếu (`banGiao.ts` `phieuBanGiaoGoc`, `daiChuyenLop.ts`). Không đổi quyền ghi, BPXL vẫn 403. Phép đỏ: GV lớp đến đọc 200 và ghi 403 khi phiếu dở; GV lớp thứ ba 403; HV khác lớp đến không lộ (N261). Chạy `/security-review`.
- [ ] `PhieuChuyenLop.tsx` (khung 720, chỉ xem): lớp cũ → lớp mới, học lớp mới từ tuần, người quyết định, Lý do, "Không bàn giao". Dữ liệu đi kèm mốc / `lopTruoc`, 0 request. Nối vào "từ FT 21" của Việc 3.
- [ ] **Phép đỏ** `43a2-7`: phiếu đã xác nhận 60 ngày trước: GVCN lớp cũ `suaDuoc === true`, GVBM lớp cũ sửa đúng môn mình, sửa môn khác 403; GV lớp mới đọc được, `suaDuoc === false`; BPXL 403 và `doc === false`. Lớp nguồn có 2 HV đi 2 lớp: mở từ mốc của HV 1 không có HV 2 (N261). Lệnh không phiếu: `coPhieu === false`.
- [ ] KIỂM xanh. Commit `43a: bàn giao ở Hành trình`.

#### Việc 8 · Bảng điểm HV mới chuyển lớp, chốt
- [ ] `DiemKyNang` nay vẽ một kiểu cho mọi HV (đã đọc mã: không có nhánh riêng cho HV mới chuyển). Chỉ giữ cho nó không lệch: phép `43a2-8` đưa HV chuyển lớp giữa lộ trình và HV thường cùng điểm vào `diemLoTrinh` → cùng `mon`, cùng `ds`, chỉ khác `chuyen`. Ảnh hai HV cạnh nhau.
- [ ] Hướng dẫn trong app (4 tệp), bản Anh `dot43a.ts`, trần ở `tocDoDuong.ts`, danh sách đường ở `prDot14`, `prN295`, `prN71`. Phiếu 43a ở `ke-hoach.md` không tự sửa: ghi chỗ lệch vào bàn giao.
- [ ] Commit `43a: chốt`. Mở PR 43a-2.

## 4. Thao tác cũ → mới

| Nay | Sau |
|---|---|
| Quay lại về Công việc, chuông, danh sách | Nút đầu trang luôn về lớp; nút lùi trình duyệt vẫn về chỗ cũ |
| Menu "Các bước (n)" | Bỏ ở Hồ sơ HV; trang khác giữ |
| ‹ n/N ›, phím `[` `]` | Giữ, đứng cạnh tên |
| Ghi tiến độ, + Task, ⋯, Liên hệ, sửa lịch thi, điền Target, Dự kiến thi | Giữ |
| Ý thức ở dòng thông tin | Nhóm 3 của thẻ số, vẫn bấm sang tab |
| Tab con Vi phạm / Tình hình học tập | Hai tab chính; Hỏi / Báo tình hình, Khai bậc, Xử lý, Khôi phục giữ |
| Biểu đồ, Bảng, S Ex, Case, Tiến độ trên lớp, Kết quả Test | Giữ nguyên ở Học thuật |
| "Lớp đã học": Hồ sơ lớp ›, Đọc bàn giao, Lặp lại qua các lớp | Giữ, xuống cuối tab Hành trình |
| Dải Sắp chuyển / Đã chuyển, Đổi ngày, Huỷ, Hoàn tác | Giữ (41c) |

## 5. Năm chỗ dễ sai

1. **Lộ việc tay hoặc Case** cho người không liên quan, BPXL. → `43a2-5b` dò cả chuỗi trả về, không chỉ xem màn.
2. **Quay lại vòng tròn** HV → lớp → HV, hoặc 403 khi GV lớp cũ về lớp mới. → `43a1-1b`, `43a1-2`; bấm thử từ Công việc, từ link mở thẳng.
3. **Chuông cũ mở sai tab.** → `43a1-4` chạy trên mọi link máy chủ sinh ra.
4. **SOS đứng sai giai đoạn, đếm hai lần** khi MT mới tới mà Case cũ còn chạy. → `43a2-6`, tổng mốc vào bằng ra.
5. **Số PA sai** vì dùng `activeInterventions`. → `43a1-3`.

## 6. Tốc độ

- `GET /students/:id`: đúng +1 câu (`lopTruoc`); GV kỹ năng, `lopVe` 0 câu. Trần giữ (QL, QT 73 và 82; GVCN 81 và 84; GVBM 79 và 81); vượt thì gộp câu `lopTruoc` vào `daiHocVien`, không nâng trần.
- `GET /students/:id/su-kien` (mới): chỉ gọi khi mở tab, số câu không theo số mốc. Trần = số đo + 4 cho QL, QT, GVCN, GVBM, TVV, BPXL ở `tocDoDuong.ts`; ghi dòng đọc bằng `scripts/do-doc/`. Mục tiêu dưới 45 câu; quá thì báo trong PR, không tự bỏ quyền.
- `/students/:id/hanh-trinh` (24 đến 27 câu) giữ, vẫn chỉ gọi khi mở "Lớp đã học". Xổ bước, xổ Sự kiện khác, hộp PA, đổi tab đã tải: 0 request.

## 7. Câu cần PTA quyết

| # | Câu | Khuyến nghị; khi chưa có trả lời thì làm theo |
|---|---|---|
| ① | Khung không vẽ khối gập "Lớp đã học" | Giữ, dời xuống cuối tab Hành trình: nơi duy nhất có "Lặp lại qua các lớp" và lớp của lộ trình khác |
| ② | Khung bỏ tab Tình hình của BPXL; web đang có "Phối hợp SOS" | Giữ (N63 ⑤): BPXL xếp lịch họp ở đó |
| ③ | T4 cho BPXL thấy lớp, tạm dừng ở Hành trình; phiếu ghi chỉ "SOS n" | Theo phiếu, là lời muộn hơn; tên và tuần MT vẫn có |
| ④ | Đổi GV không có bàn giao (69 trong 96 lần) là mốc hay gập | Gập vào "Sự kiện khác"; có bàn giao mới là mốc |
| ⑤ | Chia hai PR? | Chia: PR 1 dùng được ngay; PR 2 đổi quyền, cần `/security-review` |

**PTA 26/12:** mọi câu theo khuyến nghị.

## 8. Lời giao

Hai phiên, chạy lần lượt. Phiên 43a-2 dán cùng đoạn dưới, đổi các chữ: `43a-1` → `43a-2` · nhánh `claude/dot-43a-2-hanh-trinh` · "39a-2, 39g, 40b, 41c, 42a-2, 42b-2, 42d" → "43a-1" · "Việc 1 đến 4" → "Việc 5 đến 8".

```text
Bạn làm phần 43a-1 của Đợt 43 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt. Chủ SP đang đi vắng: đừng hỏi, chỗ chưa rõ ghi [XM] rồi làm tiếp.
1. `git fetch`, tạo nhánh `claude/dot-43a-1-dau-ho-so` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/43a-ho-so-hv.md` và các PR 39a-2, 39g, 40b, 41c, 42a-2, 42b-2, 42d. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `ke-hoach.md` cùng thư mục, mục 3 và phiếu 43a; rồi `43a-ho-so-hv.md`: các mục đầu, dòng "PTA" ở cuối mục 7 nếu có (thắng khuyến nghị), và đúng phần của bạn: Việc 1 đến 4. Không làm phần khác. Số dòng có thể đã lệch: tìm theo tên hàm.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn màn 6. Khung quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `ban-giao-43a-1.md` cùng thư mục (có mục "Để bấm thử cuối") và `khop-khac.md`; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, kết quả đo cột, dòng cuối của check. Rồi dừng, không tự gộp.
Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```
