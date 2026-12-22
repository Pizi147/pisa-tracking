# Kế hoạch code Đợt 3 · PR-83 + PR-86 · thêm bất kì ai vào việc tính lúc đọc, dòng máy nhắc đủ khuôn

> **Cho session code:** làm theo từng việc bằng skill `executing-plans` (làm tại chỗ) hoặc `subagent-driven-development`. Ô `- [ ]` để đánh dấu. Mọi câu hỏi cho chủ SP đã có trả lời (N316, N319), không còn gì chặn.

**Mục tiêu:** mọi việc tính lúc đọc (Case, Nhập điểm, Báo cáo PH, Khai bậc, Kỳ vọng, BC PH quá hạn, dữ liệu MT / thi) giao và thêm theo dõi được cho BẤT KÌ AI như việc có bản ghi. Các dòng máy nhắc có đủ khuôn panel: Theo dõi, Khẩn cấp, Mô tả, việc con.

**Cách làm:** dùng lại bảng `viec_khoa` (khoá chữ của việc tính lúc đọc, đã có cho theo dõi và ghi đè người làm) làm "bản ghi neo". Theo dõi, Mô tả, việc con gắn vào `viec_khoa.id` bằng các bảng sẵn có (`viec_theo_doi`, `viec_mo_ta`, `tasks.cha_loai / cha_id`). Khẩn cấp đã có (`viec_khan_dong`). Migrate chỉ THÊM 3 cột vào `viec_khoa`, để việc đã hết vẫn hiện đủ nội dung (K8).

**Model:** Opus 5.5 · high. **Phương án B:** Sonnet 5.5 · high. Skill: `karpathy-guidelines`, `ponytail` (lite, vì có giao diện), `impeccable` (polish, critique, audit), `unslop` (polish, chỉ đề xuất).

**Nguồn:** luật N287 ③ ④ (và phần "PTA tự chốt"), N294 ③, N295 ⑮ ⑯ (`grep -nE "^\| N(287|294|295) " plan.md`); luật liên quan N6, N17, N58, N71, N74, N105, N251, N283, N284, N293. Kế hoạch trước: `plan-pr82-viec-da-giao-them-bat-ki-ai.md` (mục "Ngoài PR này (PR-83)"), `ke-hoach-pr-c.md` mục 2.3.

## Ràng buộc chung
- Một đợt, một nhánh, một PR. Nền: `origin/main` = `0eabbe2bc` (22/12: đã có N313 + N314 #3230, Đợt 5 #3231, Đợt 4 #3232). Worktree riêng trong `.claude/worktrees/`. Không session code nào khác đang chạy.
- Số dòng lấy ở `a73f8c9fa`; #3230 đã sửa `giaoViec.ts`, `KhoiGiaoViec.tsx`, `xuLy.ts`, `phoiHop.ts`, `tuyen.ts`, `TraLai.tsx`, `DongViPham.tsx` nên số dòng các tệp đó lệch: tìm theo tên hàm.
- **Giữ (N287):** người MẶC ĐỊNH theo luật vẫn chọn theo chi nhánh. Người ngoài chi nhánh chỉ xem / làm ĐÚNG việc được giao hoặc theo dõi: không mở hồ sơ HV, không xem lớp. SĐT PH: chỉ người phụ trách việc Trao đổi với PH. Giao Chốt lộ trình, Xếp lịch MT không cấp thêm quyền chốt / xếp.
- **Không bớt:** kiểm dữ liệu nhập, chống mất dữ liệu, phân quyền (K17). Mỗi cổng đọc mới có phép kiểm "người không liên quan vẫn 403".
- Không thêm điều kiện chặn. Nhãn 1–3 từ, nhãn mới có bản tiếng Anh trong `shared/i18n/en/`.
- Chạy một tệp phép kiểm: `npm run build:server` rồi `PISA_CHI_TEP=prDot3 PISA_SO_NHOM=1 node dist-server/server/src/tests/run.js`.

## Hiện trạng (đã đọc code ở `a73f8c9fa`)
| Việc | Lưu người làm / theo dõi | Còn chặn |
|---|---|---|
| Nhập điểm `cham`, Báo cáo PH `bc_ph`, Case `case` | theo dõi: `worklist/theoDoiViec.ts` (`LOAI_THEO_DOI_VIEC` :27, khoá `KHOA_CHAM` :45, `KHOA_BC` :46, Case = id Case) | `themTheoDoiViec` :124–128 đòi người được thêm `xemDuoc` (quyền xem lớp / Case); `docTheoDoiViec` :109 403; `nhomTheoDoiViec` :189–195 bỏ dòng; web gửi `gan=1` (`KhoiGiaoViec.tsx:681`) nên ô chọn chỉ còn người cùng chi nhánh (`timNguoi.ts:172`) |
| Khai bậc, Kỳ vọng, BC PH, BC PH quá hạn, dữ liệu MT / thi | người làm: `worklist/ghiDe.ts` (`LOAI_GHI_DE` :25, `TIEN_TO` :29) | `ungVienCua` :149–158 chỉ vai có sẵn quyền + cùng chi nhánh, LIMIT 60; `doiGhiDe` :191 từ chối người ngoài; `ghiDeHieuLuc` :102 bỏ ghi đè khi người làm hết vai ở chi nhánh việc (`HOAT_DONG_O`). Không có theo dõi |
| Người làm Case | `cases/owner.ts` (`ungVienCua` :287, `doiChuCase` :337) | chỉ GV lớp của HV; lỗi "Chỉ chọn GV phụ trách HV này" :352 |
| Panel đọc dữ liệu | — | Nhập điểm `requireXemLuotCham` (`diemTheoLuot.ts:26`) · BC PH `napChung` (`baoCaoPh.ts:391`) · Kỳ vọng `lopNguon` (`normal/kyVong.ts:134`) · Khai bậc `requireManageDiscipline` (`xuLy.ts:306`) · Case `kiemXemCase` (`cases.ts:2527`, không đọc `viec_theo_doi`) · dữ liệu MT quyền xem HV / lộ trình. Không chỗ nào đọc `viec_khoa` |
| "@" ở Case / SOS | `binhLuan.ts` `kiemNhac` :222–247 | 400 "{ten} chưa xem được Case này / việc SOS này" |
| Thi thật → Bước tiếp (N295 ⑮) | `loTrinh/buocTiep.ts:380` `chonDuoc` có `duocGiao(p,'buoc_tiep')`, KHÔNG có `thi_that` | người được giao Thi thật thấy câu dài ở `PanelSauThi.tsx:330` |
| Chốt lộ trình (N295 ⑯) | `classes/quyenChuyenLop.ts:24` `coTheChotLoTrinh` = Head / QT | `transitionPlan` (`classes/transition.ts:98`) đòi `ATTEMPT_VIEW` → người được giao ngoài chi nhánh 403; panel chỉ ghi câu chung "Chỉ Head / Quản trị chốt…" (`CuoiKhoaLop.tsx:175`) |
| Dòng máy nhắc (N294 ③) | khoá: `kyvong:{lớp}`, `khai_bac:{lớp}`, `owner:{case}`, `moc:{intervention}` (kind thi), `bc-dot:{cn}:{hạn}:{tên}`, `mt-thi:{cycle}`, `lich-su:{lớp}`, `mt-trung:{hv}:{tuần}`, `xep-lai-vang:{attempt}:{kn}` (`mywork.ts` 1972–2297) | panel dùng `KhungChiXem` (`KhungViecChung.tsx:139`): chỉ Phụ trách · Hạn · Khẩn (`viec_khan_dong`, đã có) · Bình luận. Không Theo dõi (trừ Case ở `no_owner`), không Mô tả, không việc con. `tasks.cha_loai` chỉ nhận `sos` + `LOAI_GIAO` (`mgmttasks.ts:1282–1297`). Khoá `bc-dot` chứa hạn: sửa hạn là đổi khoá (`theoDoiBcPh.ts:185`) |
| Lô vi phạm | không phải dòng máy chủ: web gộp các dòng `yt_xu_ly:{hv}` (`WorkList.tsx:117`); mỗi dòng con là việc có bản ghi `xu_ly` | — |

## Bản đồ tệp
| Tệp | Đổi gì | Việc |
|---|---|---|
| `server/src/worklist/viecKhoa.ts` (mới) | hàm chung: `docKhoa`, `idKhoa` (tạo khi ghi lần đầu), `laNguoiCuaKhoa(p, loai, khoa)` (phụ trách / theo dõi), `doiKhoa` (đổi khoá giữ dữ liệu) | 2, 7, 10 |
| `server/src/worklist/theoDoiViec.ts` | bỏ chặn `xemDuoc` người được thêm; người theo dõi tự đọc được; thêm loại dòng nhắc | 1, 8 |
| `server/src/worklist/ghiDe.ts` | `ungVienCua` mọi tài khoản `CON_LAM`, xếp liên quan → cùng chi nhánh → khác; `ghiDeHieuLuc` dùng `conLam`; `doiDuoc` giữ | 1 |
| `server/src/cases/owner.ts` | người làm Case: mọi tài khoản, GV của HV lên đầu | 1 |
| `server/src/platform/timNguoi.ts`, `web/.../congViec/KhoiGiaoViec.tsx:681`, `OPtGhiDe.tsx` | bỏ `gan=1`; ô ghi đè dùng cùng ô chọn người | 1 |
| `diemTheoLuot.ts`, `canCham.ts`, `classes/baoCaoPh.ts`, `normal/kyVong.ts`, `yThuc/xuLy.ts`, `cases/cases.ts`, đường dữ liệu MT | cổng đọc / làm cho người của đúng việc | 2, 3 |
| `server/src/worklist/binhLuan.ts` | "@" người chưa xem được → tự vào theo dõi | 4 |
| `loTrinh/buocTiep.ts`, `PanelSauThi.tsx` | "Chờ TVV chọn" | 5 |
| `classes/transition.ts`, `CuoiKhoaLop.tsx`, `mywork.ts:1508–1520`, chuông | người được giao đọc được; "{Head} sẽ chốt"; báo Head | 6 |
| `server/src/migrate/prDot3ViecKhoa.ts` (mới), `migrate.ts`, `schema.sql` | `viec_khoa` thêm `nhan`, `lop_id`, `hv_id` | 7 |
| `routes/index.ts`, `giaoViec.ts` (`dungKhoi`), `mgmttasks.ts` | đọc khuôn theo khoá; việc con có cha `khoa` | 8, 9 |
| `congViec/PanelViec.tsx`, `KhungViecChung.tsx`, `KhuonThan.tsx`, `scripts/kiem-khuon-panel.mjs` | dòng nhắc dùng khuôn đủ | 8 |
| `classes/theoDoiBcPh.ts` | sửa hạn: đổi khoá giữ dữ liệu | 10 |
| `server/src/tests/prDot3.tests.ts` (mới), `tocDoDuong.ts` | phép kiểm, trần | mọi việc |

---

## PR-83 · thêm bất kì ai vào việc tính lúc đọc (N287 ③ ④, N295 ⑮ ⑯)

### Việc 1 · Ô chọn người: mọi tài khoản còn vai
- [ ] **1.1 Phép kiểm hỏng trước** (`prDot3.tests.ts`, dựng trong SAVEPOINT như các tệp `pr*.tests.ts`):
  - `Dot3-1a` thêm theo dõi Nhập điểm / Báo cáo PH / Case cho một GV chi nhánh khác, không dạy lớp đó → được; người hết vai → 400 như cũ.
  - `Dot3-1b` ghi đè người làm Khai bậc cho QL chi nhánh khác → được; `ghiDeHieuLuc` vẫn giữ ghi đè khi người đó còn vai ở chi nhánh khác.
  - `Dot3-1c` người làm Case = GV chi nhánh khác → được; lịch sử ghi đúng.
  - `Dot3-1d` ô chọn `/ref/nguoi` cho việc `cham`: người liên quan lên đầu, rồi cùng chi nhánh, rồi chi nhánh khác (như việc có bản ghi ở PR-82).
- [ ] **1.2** `theoDoiViec.ts:124–128`: giữ `kiemNguoiNhanLo` (còn hoạt động), bỏ vòng `loadPrincipal` + `xemDuoc` cho người được thêm. Người THÊM vẫn phải `suaDuoc` (:52).
- [ ] **1.3** `ghiDe.ts`: `ungVienCua` lấy mọi tài khoản `CON_LAM` qua `timNguoiGiaoViec` (thứ tự sẵn có), bỏ LIMIT 60 / lọc vai / lọc `lamDuoc`. `doiGhiDe` :191 kiểm `conLam` thay vì "có trong danh sách". `ghiDeHieuLuc` :102 `HOAT_DONG_O` → `conLam` (người còn vai ở bất kì đâu). `doiDuoc` :93 (ai được đổi người) GIỮ.
- [ ] **1.4** `cases/owner.ts`: `ungVienCua` :287 mọi tài khoản, GV lớp của HV lên đầu; bỏ lỗi :352. Mặc định khi tạo Case GIỮ theo luật (`phanCongCuaLuot`).
- [ ] **1.5** Web: bỏ `qs.set('gan','1')` ở `KhoiGiaoViec.tsx:681` và chú thích "PR-83 mới mở". `OPtGhiDe.tsx` dùng ô chọn người chung (như ô Phụ trách việc có bản ghi), không danh sách riêng.
- [ ] **1.6** Chạy prDot3, prN287, prGhiDe, prTheoDoiViec (tên tệp có thật thì dùng, tìm bằng `git grep -l "ghiDe\|theoDoiViec" server/src/tests`). **Commit.**

### Việc 2 · Cổng đọc: người của việc mở được ĐÚNG việc đó
Người phụ trách (ghi đè / người làm Case) và người theo dõi của một việc tính lúc đọc mở được panel việc đó dù không có quyền lớp. Không mở hồ sơ HV, trang lớp, việc khác của lớp.

- [ ] **2.1 Phép kiểm hỏng trước** `Dot3-2`: GV chi nhánh khác được thêm theo dõi Nhập điểm lớp X → đọc bảng chấm của ĐÚNG lượt / kỹ năng đó: 200; đọc lượt khác của lớp X: 403; mở hồ sơ HV: 403. Cùng mẫu cho Báo cáo PH (đúng đợt, đúng người viết), Case (đúng Case), Kỳ vọng, Khai bậc, BC PH quá hạn, dữ liệu MT. Người bị gỡ khỏi theo dõi: 403 lại.
- [ ] **2.2** `viecKhoa.ts`: `laNguoiCuaKhoa(p, loai, khoa): 'phu_trach' | 'theo_doi' | null`, MỘT câu: `viec_khoa` (phụ trách) LEFT JOIN `viec_theo_doi` (ref_id = viec_khoa.id, user_id = p.userId). Case dùng `viec_theo_doi` loai `case`, ref_id = id Case.
- [ ] **2.3** Thêm nhánh "hoặc là người của việc" vào đúng cổng đọc của từng việc (bảng Hiện trạng), KHÔNG vào hàm quyền lớp chung. Khoá dựng từ tham số của chính yêu cầu (lớp, lượt, kỹ năng, đợt), không nhận khoá từ web.
  - `kiemXemCase` (`cases.ts:2527`): thêm người theo dõi Case.
  - `nhomTheoDoiViec` (:189–195) và `docTheoDoiViec` (:109): người theo dõi tự thấy dòng / đọc được.
- [ ] **2.4** Phép kiểm âm: người không phải phụ trách / theo dõi vẫn 403 ở mọi cổng vừa sửa. **Commit.**

### Việc 3 · Người được giao làm được việc đó (chờ câu hỏi 1)
Theo khuyến nghị (câu hỏi 1): người phụ trách được giao làm được thao tác chính của ĐÚNG việc đó, như Bước tiếp và việc có bản ghi. Trừ: Kỳ vọng đầu ra (chỉ QL quyết, N17), Chốt lộ trình, Xếp lịch MT (N287 "PTA tự chốt") → giữ quyền cũ, panel ghi ai sẽ làm (Việc 6).

- [ ] **3.1 Phép kiểm hỏng trước** `Dot3-3`: người ngoài được ghi đè Khai bậc → khai được cho HV của lớp đó, không khai được lớp khác; người được giao Nhập điểm → nhập được đúng lượt / kỹ năng; người được giao Báo cáo PH → viết được đúng báo cáo; người theo dõi → không làm được, chỉ đọc + bình luận.
- [ ] **3.2** Ở đường ghi của từng việc (`khaiBac` `xuLy.ts:306`, lưu điểm `canCham.ts`, lưu báo cáo `baoCaoPh.ts`, sửa dữ liệu MT), thêm "hoặc `laNguoiCuaKhoa(...) === 'phu_trach'`". Nhập điểm: người làm hiện đổi qua `doiNguoiCham.ts` (chỉ hai lựa chọn); thêm đường giao bất kì ai bằng `viec_khoa` loai `cham` như ghi đè.
- [ ] **3.3** Lịch sử / nhật ký ghi đúng người thực hiện. **Commit.**

### Việc 4 · "@" người chưa xem được Case / SOS (chờ câu hỏi 2)
- [ ] **4.1 Phép kiểm** `Dot3-4`: "@" GV chi nhánh khác ở bình luận Case → không lỗi, người đó vào theo dõi Case (nguồn `nhac`), nhận tin, mở được đúng Case. Hoàn tác / xoá bình luận không gỡ theo dõi (người đó đã đọc). SOS cùng mẫu với nơi lưu theo dõi của SOS (session kiểm `kiemXemTuyen` `binhLuan.ts:88` đọc gì).
- [ ] **4.2** `kiemNhac` :222–247: người còn hoạt động mà chưa xem được → thêm theo dõi trong cùng giao dịch thay vì 400. Ô gợi ý `nguoiNhac` :261: cho Case / SOS lấy mọi `CON_LAM` như các loại có theo dõi (một câu, :263–268), người liên quan lên đầu. **Commit.**

### Việc 5 · Thi thật: "Chờ TVV chọn" (N295 ⑮)
- [ ] Phép kiểm: người được giao Thi thật không có quyền Bước tiếp → `coTheChon=false`, máy chủ trả tên người sẽ chọn (TVV của HV; không TVV → QL chi nhánh theo N6).
- [ ] `PanelSauThi.tsx:330`: câu dài → "Chờ TVV chọn" (có tên khi có: "Chờ {tên} chọn"). Bản Anh. **Commit.**

### Việc 6 · Chốt lộ trình giao cho người không chốt được (N295 ⑯)
- [ ] Phép kiểm: giao Chốt lộ trình cho GV ngoài chi nhánh → đọc được `transitionPlan` của đúng lớp (`duocGiao(p,'chot_lo_trinh', id)`, như `xemLoTrinh` index.ts:2388), nút chốt không có; máy chủ trả `nguoiChot` = Head chi nhánh (`headCua(cnLop)`, `mywork.ts:1517`); Head nhận MỘT tin khi việc được giao cho người không chốt được; giao lại cho Head / Hoàn tác thì gỡ tin chưa đọc.
- [ ] `CuoiKhoaLop.tsx:175–179`: thay câu chung bằng "{tên Head} sẽ chốt". Cập nhật phép kiểm N287-13 (`prN287.tests.ts:330`). **Commit.**

---

## PR-86 · dòng máy nhắc đủ khuôn (N294 ③)

### Việc 7 · Migrate: `viec_khoa` nhớ việc là gì
Việc nhắc tự biến mất khi xong (ví dụ: HV đã khai bậc). Nếu nó có Mô tả, theo dõi, việc con thì việc con vẫn còn (N284) và "Quay lại việc chính" phải mở được việc chính ở trạng thái xong, đủ nội dung (K8). Cần nhớ tên việc, lớp, HV lúc gắn.

- [ ] **7.1** `migrate/prDot3ViecKhoa.ts`: `ALTER TABLE viec_khoa ADD COLUMN nhan TEXT`, `lop_id INTEGER`, `hv_id INTEGER` (mỗi cột có `coCot` chặn, như `prGhiDe.ts`). Đăng ký ở `migrate.ts` cạnh `migratePrGhiDe` (:715). Sửa `schema.sql` cùng lúc; `DEPLOY-2c` (`prDeploy.tests.ts:407`) phải đạt. Không sửa dữ liệu cũ.
- [ ] **7.2** `idKhoa(loai, khoa, ngucanh)` ghi `nhan / lop_id / hv_id` khi tạo dòng; dòng đã có mà cột trống thì điền ở lần ghi kế.
- [ ] **7.3** Phép kiểm: migrate chạy hai lần không đổi; DB dựng từ `schema.sql` giống DB cũ sau migrate. Thử trên bản chép `D:\Github\pisa-mig\mig.sqlite` chép ra scratchpad (K22). **Commit.**

### Việc 8 · Khuôn đủ cho dòng nhắc
Loại: Kỳ vọng đầu ra, Theo dõi BC PH (`bc_ph_dot`), Khai bậc, Chưa có người (`no_owner`), Mốc thi, MT sau ngày thi, thiếu thông tin HV (`lich-su`, `mt-trung`, `xep-lai-vang`).

- [ ] **8.1 Phép kiểm hỏng trước** `Dot3-8`: với từng loại, đọc khuôn theo khoá khi chưa có dòng `viec_khoa` → `theoDoi: []`, `moTa: null`, `viecCon: []`, KHÔNG tạo dòng (GET không ghi); sửa Mô tả lần đầu → tạo dòng, lưu, có lịch sử `viec_giao_lan`; thêm theo dõi → người đó thấy dòng ở Đang theo dõi; Hoàn tác Mô tả trả chữ cũ.
- [ ] **8.2** Máy chủ: `GET /giao-viec-khoa/:loai?khoa=` trả đúng phần khuôn của `dungKhoi` (`giaoViec.ts:1877–1907`): `theoDoi`, `coTheSuaTheoDoi`, `moTa`, `coTheSuaMoTa`, `khan` (từ `viec_khan_dong`), `viecCon`, `quanViecCon`. Các đường ghi dùng lại `themTheoDoi`, `suaMoTa` với `loai = 'k:' + loại`, `ref_id = viec_khoa.id` (tiền tố `k:` để không trùng `LOAI_GIAO`). Quyền sửa: người phụ trách dòng nhắc (sau ghi đè) + người quản lý như việc thường.
- [ ] **8.3** `nhomTheoDoiViec`: thêm các loại dòng nhắc; dòng đã hết hiện theo `nhan` + trạng thái "Đã xong".
- [ ] **8.4** Web: `PanelMotViec` (`PanelViec.tsx:234–361`) cho các loại trên dùng khuôn đủ (`ThanViec` + `chanViec`) với nguồn khoá thay vì `KhungChiXem`. Phần làm riêng (`PanelXetKyVong`, `KhaiBacPanel`…) ở ô `rieng`, không đổi. Thứ tự khối theo `THU_TU_KHUON` (`KhuonThan.tsx:7`). Khối không có gì thì không vẽ (K8). `scripts/kiem-khuon-panel.mjs`: chuyển các loại này từ `LUONG` sang `KHUON`.
- [ ] **8.5** Lô vi phạm (chờ câu hỏi 3): khuôn ở từng lần xử lý (đã có bản ghi `xu_ly`), panel lô hiện khuôn của HV đang chọn như `CaseLo`; không thêm Mô tả chung cho lô. **Commit.**

### Việc 9 · Việc con của dòng nhắc
- [ ] **9.1 Phép kiểm hỏng trước** `Dot3-9`: tạo việc con cho Khai bậc lớp X → `tasks.cha_loai = 'khoa'`, `cha_id = viec_khoa.id`, người được giao việc con tự vào theo dõi việc chính (N287 ④); HV khai bậc xong, dòng nhắc biến mất → việc con vẫn mở, "Quay lại việc chính" mở panel Khai bậc "Đã xong" đủ Mô tả + một dòng trạng thái; mọi việc con xong → việc chính KHÔNG tự xong (việc nhắc có luồng riêng, giữ điều kiện N284 như N295 ㉑ "PTA tự chốt").
- [ ] **9.2** `mgmttasks.ts`: kiểm cha (:1282–1297), `giuViecCha` (:126–147), việc con lặp kiểm cha còn mở (:393–396), `chinhCuaVh` (:1963) nhận `khoa`. Đọc ở `dungKhoi` (:1907) dùng chung. Dòng việc con trong Công việc có "Việc chính: {nhan}". **Commit.**

### Việc 10 · Khoá không đổi khi sửa hạn
- [ ] Phép kiểm: dòng Theo dõi BC PH có Mô tả + theo dõi + việc con; sửa hạn đợt (đường PR-89, `theoDoiBcPh.ts:185`) → khoá mới mang đủ Mô tả, theo dõi, việc con, Khẩn; Hoàn tác sửa hạn → về khoá cũ, vẫn đủ.
- [ ] `doiKhoa(loai, cu, moi)`: `UPDATE viec_khoa SET khoa = ?` và `UPDATE viec_khan_dong SET khoa = ?` trong cùng giao dịch với sửa hạn. Khoá mới đã có dòng (hiếm) thì gộp theo dõi, giữ Mô tả mới hơn, ghi lịch sử. **Commit.**

### Việc 11 · Hai ý bấm thử #3228 (chốt N319: gộp vào Đợt 3)
- [ ] Bỏ mục "Thêm việc con" trong ⋯ của panel việc (đã có nút "+ Việc con" ngay trên panel, K4).
- [ ] Một tên cho việc họp ở danh sách / panel / chuông: "Kết quả họp", "Xếp lịch họp" (K6); tìm mọi chỗ ghép "GĐCN/CX ghi kết quả họp", "Xếp lịch họp CX/GĐCN", "BPXL xếp lịch họp". **Commit.**

### Việc 12 · Lỗi bấm thử nợ #3228 (session `bam-thu-3228`, 21/12 tối, ảnh `C:\Users\Admin\AppData\Local\Temp\claude\s\468329327649\scratchpad\bam-thu-n312\`)
Luồng N312 đạt (CX nhận tin, mở đúng việc, ghi / Hoàn thành / Hoàn tác, không còn Huỷ họp, chuông = số tab = Tổng quan, 1280 các màn khác không cuộn ngang).
- [ ] **K9 ở 1280, panel Kết quả họp của CX** (ảnh `20-cx-ketqua-1280.png`): tên ô Phụ trách xuống 2 dòng; ô "Tìm HV…" cụt còn "Tìm H"; hàng tab xuống 2 dòng lệch nhau. Soát cả panel việc chung ở 1280 (KhungViecChung) vì có thể không riêng Kết quả họp.
- [ ] **Chữ tin cho người giữ Kết quả họp (PTA quyết 21/12):** nay dùng nhãn chung `NHAN_SU_KIEN.ket_qua` = "Có kết quả · Xếp lịch họp" (`worklist/giaoViec.ts:845`) → người giữ Kết quả họp đọc như báo đã có kết quả. Đổi tiêu đề tin CHỈ cho người giữ bước Kết quả họp thành "Đến lượt bạn · Kết quả họp"; GVCN / người theo dõi giữ "Có kết quả".
- [ ] **Thanh đỏ "Chưa lưu." khi BPXL mở lại Xếp lịch mà Kết quả họp đã xong (PTA quyết 21/12):** đúng N67 (Kết quả xong thì Xếp lịch tự xong) nên không phải lỗi người dùng → bỏ hai chữ "Chưa lưu." và màu đỏ ở ca này, chỉ hiện "Kết quả họp đã xong nên Xếp lịch tự xong." (`KhoiGiaoViec.tsx` ~392 / 637 — tìm đúng nhánh). Các ca lưu hỏng thật giữ "Chưa lưu." (K5).
- [ ] Chưa thử được vì bản chép thiếu dữ liệu: họp đã huỷ cũ + Khôi phục họp, "Vào lớp" khi khác tuần chung, GĐCN giữ Kết quả họp, họp vi phạm → đưa vào 12 ca bấm thử cuối Đợt 3 (dựng dữ liệu trên bản chép). **Commit.**

---

## Tốc độ + compute (K18)
| Đường | Đổi | Số câu thêm |
|---|---|---|
| `/my-work` (trần `tocDoDuong.ts:903–920`, `:832`) | không đọc theo dõi / Mô tả / việc con; Khẩn vẫn một câu `ganKhan` | 0 |
| `/my-work/theo-doi` (trần :686) | thêm loại dòng nhắc vào câu sẵn có của `nhomTheoDoiViec` | 0, cùng một câu |
| `GET /giao-viec-khoa` (mới) | một câu `viec_khoa` + theo dõi + Mô tả, một câu việc con | ≤ 3, thêm trần mới |
| Cổng đọc Việc 2 | `laNguoiCuaKhoa` một câu, chỉ chạy khi quyền lớp đã hỏng | ≤ 1 |
| `/ref/nguoi` (trần :161–163) | bỏ lọc `chiGan` | 0 |
| `kiemNhac` Case / SOS | gợi ý một câu thay vì `loadPrincipal` từng người | giảm |

Ghi số câu trước / sau của `/my-work` (GVCN, QL, TVV), `/my-work/theo-doi` (QL, GVCN), panel Khai bậc vào mô tả PR.

## Câu hỏi logic (K19, điền bảng `mã câu | trả lời | phép kiểm` trong mô tả PR, thêm câu liên quan ở `docs/pta/cau-hoi-logic.md`)
| Câu | Trả lời mong đợi | Kiểm |
|---|---|---|
| Người ngoài chi nhánh được theo dõi Nhập điểm có xem được lượt khác, hồ sơ HV? | Không | Dot3-2 |
| Người bị gỡ theo dõi còn đọc được? | Không | Dot3-2 |
| Người theo dõi có làm được việc? | Không, chỉ đọc + bình luận | Dot3-3 |
| Giao Kỳ vọng / Chốt lộ trình cho người không có quyền: nút chốt? | Không, ghi "{tên} sẽ chốt", báo người đó | Dot3-3, Dot3-6 |
| Người làm hết vai ở chi nhánh việc nhưng còn vai nơi khác: ghi đè còn? | Còn | Dot3-1b |
| GET khuôn dòng nhắc có ghi DB? | Không | Dot3-8 |
| Dòng nhắc xong mà còn việc con: việc con? panel việc chính? | Việc con giữ; việc chính "Đã xong", đủ nội dung | Dot3-9 |
| Sửa hạn đợt BC PH: Mô tả, theo dõi, việc con? | Giữ đủ, Hoàn tác cũng giữ | Việc 10 |
| Khai bậc lớp X hiện lại (HV mới): Mô tả cũ? | Dùng lại, một lớp một việc Khai bậc | thêm một ca |
| Migrate chạy lại? | Không đổi | 7.3 |

## Bấm thử cuối đợt (K13, mức ① ĐỦ theo N287, một lượt, ≤ 30 phút, trước check đầy đủ)
Skill `nguoi-dung-bam-thu` trên bản chép `mig.sqlite`, vai GV chi nhánh khác, GVCN, QL / Head, TVV, CX:
1. Head thêm GV chi nhánh khác theo dõi việc Nhập điểm: GV đó thấy ở Đang theo dõi, mở được, không làm được, không mở được hồ sơ HV.
2. Head giao Khai bậc cho QL chi nhánh khác: QL đó khai được đúng lớp đó.
3. GVCN "@" GV chi nhánh khác ở bình luận Case: GV đó nhận tin, mở được Case.
4. Giao Báo cáo PH cho GV khác lớp: viết được đúng báo cáo.
5. Người được giao Thi thật mở Bước tiếp: thấy "Chờ TVV chọn".
6. Giao Chốt lộ trình cho GV: GV thấy "{Head} sẽ chốt", Head có tin.
7. Dòng Kỳ vọng đầu ra: Mô tả, Theo dõi, Khẩn, + Việc con đủ; Hoàn tác Mô tả.
8. Việc con của Khai bậc; khai xong → việc con còn, Quay lại việc chính thấy "Đã xong".
9. Sửa hạn đợt Theo dõi BC PH: mọi thứ gắn vẫn còn.
10. Lô vi phạm: khuôn của từng HV.
11. Ô chọn người: thứ tự liên quan → cùng chi nhánh → khác.
12. Người không liên quan mở link panel của việc trên: không vào được.

## Xong khi
- [ ] `khop-khac-dot-3.md` cùng thư mục: bảng thao tác TRƯỚC → SAU (K11), ảnh cả màn 1440 (+1280 Công việc) cho từng loại dòng nhắc và ô chọn người. Ảnh không commit (K14). Không cần mockup: khối theo khuôn sẵn có (K10).
- [ ] `/security-review` (N287) + `/code-review high` (K30, có migrate); session chạy, dán tóm tắt vào mô tả PR.
- [ ] `impeccable critique` + `audit`, `unslop` polish; đề xuất ngoài phạm vi chỉ ghi lại.
- [ ] `/ponytail-review`; liệt kê chú thích `ponytail:`.
- [ ] Gộp `origin/main`, `npm run check` đầy đủ EXIT 0 và đủ mọi bước kiem-*.
- [ ] Mở PR, gửi ảnh cho PTA. **Chủ SP duyệt ảnh mới merge.** Không deploy.

## Câu hỏi cho chủ SP — ĐÃ TRẢ LỜI 21/12 tối (N316)
- ① "cứ để cho họ làm, họ không phải là người phụ trách họ tự có trách nhiệm đi hỏi lại người giao để đổi người phụ trách" → Việc 3 làm theo khuyến nghị: người được giao làm được, máy không chặn. Ngoại lệ Chốt lộ trình / Kỳ vọng / Xếp lịch MT: giữ theo luật sẵn có N295 ⑯ / N287 "PTA tự chốt" (N319: chủ SP đồng ý mọi khuyến nghị đang chờ).
- ② "Có" → Việc 4 như khuyến nghị.
- ③ "Từng HV chứ, mỗi HV vi phạm khác nhau mà?" → Việc 8.5 như khuyến nghị.
- ④ chủ SP hỏi lại "hai ý gì?". Lượt 21/12 tối PTA giải thích NHẦM (nói thành hai ca bấm thử còn nợ của session `bam-thu-3228`); lượt sau PTA nói lại đúng: (1) bỏ mục "Thêm việc con" trong ⋯, (2) một tên cho việc họp → N319 ②: gộp vào Việc 11.

Bản câu hỏi gốc:
1. **Giao việc tính lúc đọc cho người không có quyền làm việc đó** (ví dụ giao Khai bậc, Nhập điểm, Báo cáo PH cho người khác lớp / khác chi nhánh): người đó làm được luôn không? **Khuyến nghị:** làm được đúng việc đó, như Bước tiếp và việc có bản ghi; trừ Kỳ vọng đầu ra, Chốt lộ trình, Xếp lịch MT vẫn chỉ người có quyền chốt, panel ghi "{tên} sẽ chốt". Lý do: giao mà không làm được thì việc nằm chết ở người được giao.
2. **"@" người chưa xem được Case / SOS:** **Khuyến nghị:** người đó tự vào theo dõi đúng việc đó và mở được, thay vì báo lỗi. Lý do: nhắc là để người đó đọc, bắt thêm bước "thêm theo dõi" là thừa (K4).
3. **Lô vi phạm:** **Khuyến nghị:** Theo dõi, Mô tả, việc con đặt ở từng HV trong lô (mỗi HV một lần xử lý, đã có sẵn), không thêm một Mô tả chung cho cả lô. Lý do: hai Mô tả cho cùng một việc dễ lệch.
4. **Hai ý bấm thử #3228** (bỏ "Thêm việc con" trong ⋯; một tên cho việc họp): **Khuyến nghị:** gộp vào đợt này. Lý do: cùng đụng panel việc và tên việc, nhỏ, đỡ một lượt check.
