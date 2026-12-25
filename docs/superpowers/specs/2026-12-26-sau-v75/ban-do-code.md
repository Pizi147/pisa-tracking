# Bản đồ code cho các đợt sau khung v75 (đọc ở main `41d4ef9ee`, 26/12)

Chỉ đọc, không chạy phép kiểm, không mở app. **[T]** = đã thấy trong code · **[Đ]** = đoán · **[?]** = chưa rõ.
Đường dẫn gốc `D:/Github/Pisa-tracking/`. Viết tắt: `W/` = `web/src/modules/` · `S/` = `server/src/` · `D/` = `shared/domain/` · phép kiểm ở `S/tests/`.

## 0. Phải xong TRƯỚC mọi P: nhánh đang mở cùng đụng tệp [T]

| Nhánh (chưa vào main) | Tệp đụng | P bị ảnh hưởng |
|---|---|---|
| `claude/dot-35a-pa-4-tuan` | cases.ts, CapNhatTuan.tsx, sosAuto.ts, mywork.ts, metrics.ts, hieuQuaPa.ts, schema.sql, migrate.ts | P9, P2, P21, mọi migrate |
| `claude/dot-35b-vi-pham` | violations.ts, xuLy.ts, loaiYeuCau.ts, routes, ClassYThucCard, XacNhanXuLyPanel, RecordViolationPanel, StudentYThucSection, DauTrangLop, StudentDetailPage, NutTask | P19, P18, P8, P13, P14 |
| `claude/dot-35d-admin-chot` | attempts.ts, skillSchedule.ts, routes, phoiHop.ts, CuoiKhoaLop, HopKyNang | P6/7, P17 |
| `claude/dot-36b-chon-la-luu` | HopLuuPhanCong, TeacherAssignPanel, ThongTinLopPanel, GocPhanCongGv, keHoachTest.ts, PanelBuocTiep | P23, P8 |

`dot-37b` không đụng tệp mã ngoài i18n / phép kiểm. `dot-38` chưa có commit. Phạm vi 35a–d, 36, 37 xem kế hoạch từng đợt.

## 1. Bảng tổng

| P | Màn | Cỡ | API thiếu | Migrate | Quyền | Chờ sau |
|---|---|---|---|---|---|---|
| P1 | 1 Danh sách HV + trang đầu GV | vừa | đầu vào, ngày sinh [T] | không | không | P2 (hàm đếm Chấm Test) |
| P2 | 2 Công việc | lớn | hàm đếm Chấm Test chung [T] | không | góc Admin [Đ] | 35a |
| P6+P7+35e | 3 Test, ô chấm | lớn | khối Chưa chấm đủ; quá 30 ngày | không [Đ] | **có** | 35d, P2 |
| P9 | 4 Case | vừa | không (dùng cột sẵn) [Đ] | không [Đ] | không | 35a |
| P11+P12 | 5 SOS | lớn | chọn kỹ năng; Đang theo dõi | **có** [Đ] | **có** | P9 |
| P18 | 5 Duyệt | vừa | vài trường thẻ [Đ] | không | không | 35b |
| P13 | 6 Đầu HS HV, Hành trình | lớn | dòng thời gian gộp [T] | không [Đ] | **có** (ai thấy mốc) | 35b, P11/12 |
| P14 | 6, 8 Khối Công việc | vừa | việc cả lớp + việc tay, "Việc khác · n" [T] | không | **có** | P2 |
| P19 | 7 Vi phạm | vừa | đề xuất nâng bậc, tin TVV | **có** | nhỏ | 35b |
| P8 | 8 HS Lớp | lớn | MT theo từng HV kèm MT cũ [Đ] | không | không | P14, 35b |
| P20 | 8 Phân tích lớp | vừa | hiệu quả PA theo điểm MT sau [T] | không | không | P21 (dùng chung phép đo) |
| P21 | 9 Phân tích SOS | vừa | kỹ năng × PA [T] | không | BPXL ẩn | 35a |
| P22 | 10 Tổng quan | nhỏ | dùng API của P6 | không | theo P6 | P6 |
| P23 | 11 Chuyển lớp | vừa | ô tích ĐÃ CÓ [T]; đổi luật khi không tích | không [Đ] | **có** (ai giữ Case) | 36b, P9 |
| P17 | 3, 8 MT 4.1 | [?] | [?] | [?] | [?] | xếp cuối |
| Bảng tra (màn 12) | – | không phải PR [T] | – | – | – | dùng làm checklist P2, P14 |

## 2. Tệp nhiều P cùng đụng (không chạy song song)

| Tệp (dòng) | P |
|---|---|
| `D/tongQuan.ts` (573), `D/gopViec.ts` (359) — cây hạng mục | P2, P14, P8, P13 |
| `S/worklist/mywork.ts` (2821) | P2, P6, P11/12, P14, P19, P23 |
| `W/congViec/HoTroHocVienTab.tsx` (1423), `PanelViec.tsx` (719), `DanhSachViec.tsx` (866) | P2, P11/12, P18, P23, P14 |
| `W/students/StudentDetailPage.tsx` (910) | P13, P14, P19, P6 (ô "GV chưa chấm") |
| `W/classes/{DauTrangLop (426), ClassOverviewPage (335), BangHoSoLop (647)}` | P8, P14, P20, P6 (dòng GVCN), P23 |
| `W/cases/CasePanel.tsx` (1734), `S/cases/cases.ts` (5761) | P9, P11/12, P23 |
| `S/yThuc/tuyen.ts` (1667), `sosCha.ts` (696) | P11/12, P13, P19 |
| `S/duyet/loaiYeuCau.ts` (1244) | P18, P11, P19 |
| `S/routes/index.ts`, `S/schema.sql`, `S/migrate.ts`, `tests/tocDoDuong.ts`, `shared/i18n/en/*`, `shared/huongDan/*`, `web/src/index.css` | gần như mọi P |

## 3. Thứ tự nên làm [Đ]

1. Gộp 35a, 35b, 35d, 36b.
2. **P2** (cây hạng mục + hàm "Chấm Test n": P1, P6, P8, P14 đều dùng).
3. **P6+P7** (API "Chưa chấm đủ") → P22. **P1** chạy được sau P2.
4. **P9** → **P11+P12** → **P23**.
5. **P19** → **P18** (khung thẻ làm sau khi loại thẻ / trường của P11, P19 đã chốt; làm P18 trước cũng được nếu khung nhận trường tự do).
6. **P14** (khối Công việc) → **P13** và **P8** → P20 (cùng P21).
7. P17 cuối.

Song song an toàn nhất: P1 · P9 · P21 (ít tệp chung). Một máy một check (K20).

## 4. Từng P

### P1 · Danh sách Học Viên
- Web [T]: `W/students/StudentsPage.tsx:85,123,816` (900) · `DanhSachHvLop.tsx` (530; `MenuEm:65`, `OViecCan:152`, `DaiEm:222`).
- Thay: hàng / cột ở DanhSachHvLop, đầu lớp `DauLop`, `OSosLop`, lọc chip + `NhomLocThem`. Dùng lại: `D/locThem.ts`, `NganXuatDs`, `GocLichThi`, `thaoTacDongHocVien`, `PanelMotEm`, `PanelViec`.
- API [T]: `GET /hoc-vien-lop`, `/ids`, `/em/:id` → `S/classes/hocVienLop.ts` (579), `hocVienSos.ts`; kiểu `HangHv` `D/hocVienLop.ts:58`.
- Thiếu [T]: `HangHv` không có ngày sinh, đầu vào (grep `ngaySinh|dauVao|ngay_sinh|dau_vao` trong `hocVienLop.ts`: không có). Có sẵn: target (`loTrinh.target`), TVV, lịch thi (`lich`), SOS (`hoTro`), bậc ý thức.
- Trang đầu GV: `D/dieuHuong.ts:61-81`, `S/platform/nav.ts:42-65`, `web/src/App.tsx`. Đổi tên trang đụng thêm i18n, hướng dẫn.
- Phép kiểm: `hocVienLop`, `prHvl`, `prHvLopViec` (dòng 22–34 đọc mã 2 tệp web), `prDot25a:234`, `prDot10b`, `prDot18c`, `prS4f`, `prUiHvLop`, `prKhung`, `prLuiB`, `prHk2`, `prEn`, `tongQuan`.
- Cỡ **vừa** (khoảng 6 tệp mã, hơn 20 tệp phép kiểm đọc hai tệp web).

### P2 · Công việc
- Web [T]: `W/congViec/CongViecPage.tsx:17` · `HoTroHocVienTab.tsx:132` (1423) · `DanhSachViec.tsx:136` (866) · `CotMuc.tsx`, `LopCuaToi.tsx` (202), `HvCuaToi.tsx`, `ChamSpeakingMuc.tsx`; `W/worklist/NhomViec.tsx`.
- Thay: cây mục, dòng Chấm Test, chip "Lớp của tôi". Dùng lại: khung dòng, panel, hàng tab.
- API [T]: `GET /my-work`, `/theo-doi`, `/da-xong`, `/cham-speaking` → `S/worklist/mywork.ts`, `viecTvv.ts`, `xemViec.ts`. Cây: `D/tongQuan.ts` (`mucCuaViec:294`, `MUC_CV` ~210), `D/gopViec.ts`; hạng mục việc tay `HANG_MUC_CV:248` và `W/platform/HangMucAdmin.tsx`.
- Thiếu: một hàm đếm "Chấm Test n" cho 4 màn (chỉ thấy đếm riêng: `pendingSkillsOf`, `canCham.lichTest`, mywork) [Đ]. Góc nhìn Admin N487: [?] Đợt 36 đã làm phần nào.
- Phép kiểm: `tongQuan`, `congViec`, `prCvM1`, `prCvTab`, `prCvM2b`, `prCongViecMoi`, `prHangMuc`, `hangMuc2`, `prDot8`, `prN282` (`mucCuaViec` → ĐỎ khi đổi cây); "Case & Phương án" có ở `prDot6`, `prDot11Case`, `prN91`, `prOv12d`, `prOv5b`, `prRa20b`, `prDich`, `tocDoDuong`. `kiem-trao-doi-ph`, `kiem-hop-neo`, `kiem-ten-hv`.
- Đo tốc độ trước / sau (`/my-work`, K18). Cỡ **lớn**.

### P6+P7 (+35e) · Test và ô chấm
- Web [T]: `W/test/TestPage.tsx` (63) · `LichTestTab.tsx:47` (454) · `lichTest/{HangLop (212), KhoiNo (146), LuoiNhung, DaiSo}` · `W/fasttrack/HopNhapDiemHop.tsx:34,558` (745), `HopThaoTacMt` · `W/cham/LuoiThuong.tsx:312,559` (851), `LuoiFT` (846), `LuoiChamLop`, `thaoTacO.tsx` · `W/worklist/PanelGvTre.tsx` (262).
- Thay: khối nợ → "Chưa chấm đủ"; chân hộp chấm; dải chân lưới lớp thường (bỏ nút nổi `OHuyGo:179`). Dùng lại: hộp chấm, `usePhienCham`, lưới nhúng.
- API [T]: `GET /cham/lich-test`, `/qua-han` → `S/cham/canCham.ts` (1028) · `GET /classes/:id/cham` · `GET /tong-quan/gv-tre` → `S/worklist/gvTre.ts` (132).
- Thiếu [T]: `gvTre` không có "Chấm thiếu" (`DongGvTre` chỉ `soBai`, `han`); nhánh từng GV chặn bằng `ANALYSIS_VIEW` ("Bảng này dành cho Head"), GVCN chưa xem được. Ô "GV chưa chấm", "Quá 30 ngày · n bài ›": grep web không có chữ nào.
- Coi chừng [T]: `S/fasttrack/absence.ts:249-271` (N81: quá 30 ngày → máy huỷ kỹ năng, `huy_vang=3`). Luật mới "ra khỏi danh sách, vẫn chấm được" phải đối chiếu với chỗ này [?].
- N475 (bài MT0 của HV đã sang lớp mới) đã vào main ở Đợt 33d: khung mới phải giữ (`prDot33d`).
- Admin xoá từng kỹ năng của lượt = đổi quyền (`S/permissions.ts`, `attempts.ts`).
- Phép kiểm: `LichTestTab` 12 tệp (`prMt`, `prMta`, `prHk2`, `prDl`, `prUxd`, `prXuat`, `tenChiSo`…); `KhoiNo` `prBang0`, `prAuSoQl`, `prUxG` + `kiem-hook`; hộp chấm `dot26Vang`, `prMtb`, `prChanRoiNhap`, `r1LuuTiep`; lưới thường `chamDiem`, `prLt2a`, `prMon`, `prNenPanel`; `prDot33a` (mở đúng tuần) [Đ]; `kiem-hop-neo`, `kiem-band`.
- Cỡ **lớn** (khoảng 12 tệp web + 4 máy chủ; nên tách: ① trang + khối, ② hộp / lưới, ③ 35e).

### P9 · Mô tả Case, Kết quả PA
- Web [T]: `W/cases/CasePanel.tsx` (`ThanCase:229`, `MoTaCase:772`) · `CapNhatTuan.tsx:120,869` (886) · `FormPa.tsx` (210) · `TaiCho.tsx` · `W/congViec/{KhoiCasePa, PanelViecLuoi}` [Đ] · nhãn mẫu nhận xét MT ở `W/fasttrack/NhanXet.tsx`.
- API [T]: `GET /cases/:id`, `POST /interventions/:id/result`, `/nhap`, sửa lần ghi (`routes:3464-3504`), `PATCH /interventions/:id` → `S/cases/{cases, planRevisions, sosAuto}.ts`.
- Dữ liệu [T]: `case_followups` đã có `note`, `remaining_issue`, `decision_note`, `next_step`, `metrics` (JSON) → "Tiến bộ / Tồn đọng / dòng Bài" không cần cột mới [Đ].
- A10 (sửa PA có Điều chỉnh / Thay / Mini Test chưa Hoàn tác): grep `hoanTacSuaPa` ở routes không thấy [T].
- Phép kiểm: `CapNhatTuan` / `CasePanel` hơn 25 tệp (`prCaseGon`, `prGhiNhanh`, `prFormPaGon`, `prHoanThanhCase`, `prMotChoHoanThanh`, `prHoanTacXn`, `prN35`, `prRa50`, `prMoTaChung`); "Giữ nguyên chọn sẵn" (`prOv12e` [Đ]), ô "Lưu xong thì hoàn thành Case" (`prHoanThanhCase`) sẽ đỏ.
- Cỡ **vừa** (4–6 tệp mã, rất nhiều phép kiểm). PR đụng hoàn tác → thử trên mig (K22).

### P11+P12 · GVCN chọn kỹ năng, Case trong tuyến, Đang theo dõi (+A9)
- Web [T]: `W/yThuc/{KhoiChonBuoc:50, KhoiTuyen (213), KhoiViecChinh, DongTuyenHs}.tsx` · `W/congViec/TabTheoDoi.tsx:65,358` (437) · `HoTroHocVienTab` · `KhoiTheoDoiCase`.
- API [T]: `GET/POST /phoi-hop-sos/:id/chon-buoc|mo-tuyen(/hoan-tac)`, `de-nghi-bo`, `/luot/:id/viec-chinh/*`, `/my-work/theo-doi` → `S/yThuc/{chonBuocSos (310; xemChon:47, moTuyen:87), tuyen, sosCha}.ts`, `S/worklist/theoDoiViec.ts` (517), `theoDoiMacDinh.ts`.
- Thiếu [T]: `BuocChon` chỉ có bước, không có kỹ năng. Route `viec-chinh/hoan-thanh` phải bỏ. Sau khi mở tuyến chưa có "Tiếp" sang Case [Đ].
- Migrate **có** [Đ]: Case đang sinh ngay ở MT (N434) → cần chỗ lưu "chờ GVCN chọn / bỏ kỹ năng". Đụng sinh việc, chuông → bảng câu K19.
- Quyền **có**: GVCN quyết kỹ năng, Head duyệt bỏ (loại thẻ `bo_buoc_sos` đã có).
- A9 [T theo `viec-sot.md`]: Xử lý vi phạm ghi người theo dõi mà tab không có dòng.
- Phép kiểm: `prDot33c` (tuyến ẩn sau 7 ngày, người theo dõi), `prN91`, `prTuyenBam`, `prN170`, `prDot9`, `prRa20b`, `prUiCongViec`, `prDonA` (KhoiChonBuoc), `cauHinhCaseSos` [Đ]; `kiem-khuon-panel`.
- Cỡ **lớn**. `/security-review` + `/code-review high`. Tách P11, P12 thành hai PR nối tiếp.

### P18 · Duyệt của Head
- Web [T]: `W/duyet/{HopChoDuyet:56 (468), TheYeuCau:47 (574), DsDuyet (140), YeuCauCuaToi}.tsx`.
- API [T]: `GET /yeu-cau`, `/dem`, `duyet|tu-choi|tra-loi|duyet-nhieu` → `S/duyet/{yeuCau (1149; ganBoiCanh), loaiYeuCau (1244)}.ts`, `D/yeuCauDuyet.ts`.
- [?] Số loại: `LOAI_YEU_CAU` có **21** khoá (`D/yeuCauDuyet.ts:26`), kế hoạch ghi "14 đang chạy" — cần kê loại nào đã nghỉ.
- Thiếu [Đ]: tách "Hiện tại | Đề nghị · Căn cứ · Duyệt thì | Từ chối thì · Quá hạn" — máy chủ phải trả theo trường cho từng loại (chưa đọc từng loại).
- Phép kiểm: `prDuyetQl`, `prRa05` (đọc mã TheYeuCau: nút quyết ở chân, dòng Điểm), `prDuyet`, `prOv15h1`, `prUiConLai`, `prHk1`, `prTabA11y`, `prDonA` — khẳng định khung thẻ cũ sẽ đỏ.
- Cỡ **vừa** (4 web + 2 máy chủ).

### P13 · Đầu Hồ sơ HV, Hành trình
- Web [T]: `W/students/StudentDetailPage.tsx:102` (910) · `DauHoSo.tsx` (192) · `hoSo/{DiemKyNang (268), DuongToiTarget, CanChuY, HangLoTrinh}` · `CotCaseHv`.
- Thay: đầu hồ sơ, hàng người, khối `CanChuY`. Dùng lại: biểu đồ, bảng điểm, `PHIEU` (hộp phiếu MT) — trang `MockDetailPage.tsx` (1181) bỏ theo câu 2 [?] thuộc P13 hay P8.
- API [T]: `GET /students/:id` → `S/students/profile.ts` (1230, `dauHoSo`), `viecHocVien.ts`; `/hanh-trinh` → `students/hanhTrinh.ts:47`; tuyến `yThuc/tuyen.ts:1332` (`tuyenCuaEm`).
- Thiếu [T]: hiện 2 tab, Hành trình đã bỏ (N454, `D/hoSoHocVien.ts:22-31`). Route `/hanh-trinh` phục vụ lộ trình / lớp đã học, chưa thấy trả dòng thời gian gộp (test, tuyến, việc tay, chuyển lớp) [Đ].
- Quyền: mốc nào ai thấy (BPXL chỉ "SOS n", việc tay chỉ người liên quan).
- Phép kiểm: `hoSoHocVien`, `hanhTrinh`, `hoSoCatLoTrinh`, `prVaiA`, `prVaiB`, `prS6fB`, `prYt4`, `prHslLt`, `prDot32*` (gỡ Hành trình) [Đ]; hơn 25 tệp đọc StudentDetailPage.
- Cỡ **lớn**.

### P14 · Khối Công việc ở hai hồ sơ
- Web [T]: `DauHoSo.tsx:40-113` (việc đầu HV) · `W/classes/ThanhViecLop.tsx` (85) · `DauTrangLop`, `ClassOverviewPage`; `PanelViec` mở tại chỗ.
- API [T]: `GET /classes/:id/viec-theo-em` → `S/classes/viecTheoEm.ts` (91; có cờ `chiToi`) · `students/viecHocVien.ts` (374).
- Thiếu [T]: "Việc khác với HV này · n" (grep không có); khối lớp cần cả việc chuyển lớp, việc tay, người làm, hạn [Đ].
- Quyền **có**: GV bộ môn chỉ việc mình; không lộ việc tự giao kể cả ở số đếm (N226 ④).
- Phép kiểm: `prViecCuaToi`, `prHvLopViec`, `prBadgeCuaToi`, `prAuSoQl`, `prUiChung` [Đ].
- Cỡ **vừa** (khoảng 6 tệp).

### P19 · Vi phạm
- Web [T]: `W/yThuc/{ClassYThucCard:58 (658), XacNhanXuLyPanel:97 (758), RecordViolationPanel (520), StudentYThucSection:100 (433), ChiTietViPham, XuLyDaXong, ThangYThuc}.tsx`.
- API [T]: `/classes/:id/y-thuc`, `/students/:id/y-thuc*`, `/y-thuc/xu-ly*` → `S/yThuc/{violations, xuLy (2171), board, trangThai, traLai}.ts`, `D/yThuc.ts`.
- Migrate **có** [T]: bảng `violations` không có cột đề xuất nâng bậc (grep `de_xuat_nang|deXuatNang` không có). Thêm tin TVV khi có vi phạm mới (`platform/thongBao.ts`) [Đ].
- "Bỏ Chỉ nhắc nhở" nằm ở nhánh 35b.
- Phép kiểm: `yThuc`, `nhacNho`, `prYt4`, `prE`, `prF`, `prTinhHinh`, `prDonB`, `prDot24b`, `prDot25a`, `panelUx3`; `kiem-khuon-panel` (XacNhanXuLyPanel).
- Cỡ **vừa** (bốn tầng: 4 web + 3 máy chủ + migrate).

### P8 · Hồ sơ Lớp, Mock Test theo HV
- Web [T]: `W/classes/{ClassOverviewPage:46, DauTrangLop:105, TabHocVienLop:40, BangHoSoLop:104 (647), BangDiemLopThuong (630), BangKqdrLopFt}.tsx`.
- Thay: thẻ đầu, `BangHoSoLop` (đang xếp theo đợt MT) → một dòng mỗi HV. Dùng lại: ô điểm, `TeacherAssignPanel`, `TabBaoCaoPh`, `ThongTinLopPanel`. Bỏ nút "Nhập điểm".
- API [T]: `/classes/:id/{overview, roster, ho-so (routes:1515), diem-theo-luot}` → `S/classes/classes.ts` (1335). MT cũ theo HV và Case đang mở trong bảng: `ho-so` có đủ chưa [?].
- TVV ở hàng người lớp: [?] (chưa thấy trong overview, chưa đọc hết).
- Phép kiểm: hơn 20 tệp DauTrangLop (`prHvl:639` giữ menu ⋯, `<NutTask noi="dau">`, chip +n; `prUiHvLop:187`), `prUiHoSoLop`, `prBangEmGon`, `prBangVanHanh`, `prDauVao`, `prHslMoRong`, `prMtb`, `tocDoDuong` (ClassOverviewPage).
- Cỡ **lớn**.

### P20 · Phân tích lớp
- Web [T]: `W/classes/PhanTichLopTab.tsx` (107), `ClassIssueBoard.tsx` (105).
- API [T]: `/classes/:id/phan-tich-lop`, `/can-ho-tro`, `/issue-board` → `S/classes/phanTichLop.ts` (242), `cases/effectiveness.ts` (592).
- Thiếu [T]: hiệu quả PA nay đếm theo mức GV chấm (`planOutcomes`); chưa thấy phép đo theo điểm MT sau.
- Phép kiểm: `prHvl:599-602` (tên bảng vấn đề, `VanDeKyNang`, `moRong`) sẽ đỏ; `prBang0`, `prKhung`, `prEn`, `phanTich`.
- Cỡ **vừa**.

### P21 · Phân tích SOS
- Web [T]: `W/phanTich/HieuQuaPa.tsx:28` (265), `PhanTich.tsx:31`, `TongHopTestSos.tsx` (506).
- API [T]: `/phan-tich/hieu-qua-pa(/o)` → `S/phanTich/hieuQuaPa.ts` (360); `/tong-hop` → `tongHop.ts`.
- Thiếu [T]: bảng kỹ năng × phương án đo bằng điểm MT sau (grep `diemSau|mtSau|tangDiem` không có). Bản vẽ: mỗi số bấm ra đúng danh sách → cần cả đường `/o`. Mẫu < 5 không %. BPXL không thấy (quyền xem, giữ N218).
- Phép kiểm: `phanTich`, `prPb2a`, `prPtPanel`, `prPanelMc`, `prPanelRieng`, `v8Pt2`, `prS6fA`, `prOv15e`, `soTruoc` — khẳng định bảng cũ sẽ đỏ. Hợp đồng số liệu "Tỷ lệ có cải thiện".
- Cỡ **vừa** (2 web + 1–2 máy chủ).

### P22 · Tổng quan
- Web [T]: `W/worklist/TongQuanV5.tsx` (248), `OverviewPage.tsx` (67). API `GET /tong-quan/v5` → `S/worklist/tongQuanV5.ts` (186), `tongQuanQl.ts`; khối lấy từ API của P6.
- Phép kiểm: `tongQuan`, `prMoTatCa`, `prTqViecCuaToi`, `prBadgeCuaToi`; "Người quá hạn" không lặp phần chấm bài → phép đếm cũ có thể đỏ [Đ].
- Cỡ **nhỏ** (khi đã có khối ở P6).

### P23 · Chuyển lớp, bàn giao
- Web [T]: `W/students/ChuyenLopPanel.tsx:170,514` (827) — **ô "Tạo bàn giao" đã có** (`:203`, `:545`, mặc định BẬT) · `W/classes/{BanGiaoPanel (708), BanGiaoGvPanel, DaiChuyenLop, HopLuuPhanCong}`.
- API [T]: `S/classes/{lenhChuyen:209, banGiao, banGiaoGv, phanCongGv:210}.ts`, `cases/{owner, hanChuyenLop}.ts`; cột `tao_ban_giao` đã có.
- Phần mới: không tích → Case sang GV mới đúng ngày vào lớp (thay N219 / N465), tin "Nhận Case · n HV", dòng "Nhận từ …", kỳ dở ghi "Chuyển lớp", "Chờ phân công GV", hiện ở cả hai lớp. "Nhận từ" suy từ lịch sử đổi chủ, không cần cột [Đ].
- [?] Mặc định ô tích ở v75 bật hay tắt.
- Phép kiểm: `prBanGiaoDot`, `prBanGiaoGv`, `prChuyenLopSuaSai`, `prN291`, `prN295`, `prCl`, `prDot13`, `prDot22c`; khẳng định "Case ở lại GV cũ tới kỳ cuối" sẽ đỏ.
- Cỡ **vừa**, rủi ro cao (đổi người giữ Case) → `/code-review high`, thử trên mig.

### P17 · MT 4.1
- Chưa đọc sâu. Ghi chép `ghi-chep/E-mt41.md`; code đánh số ở `D/lichMt.ts`, `S/fasttrack/attempts.ts` (`createAttempt`). Bản vẽ b-1: MT 2.1 / 3.1 chấm mờ, không vào Overall / SOS / Case / Phân tích / Báo cáo PH. Cỡ, migrate [?].

## 5. Chung
- `kiem-*` trong `scripts/check.mjs`: esbuild, hook, band, ten-hv, chu-em, trao-doi-ph, css, hop-neo, khuon-panel. `kiem-t8-cong-viec`, `kiem-chong-cat` chạy tay, cần app (nên chạy ở P2 và các P có hộp neo).
- Phép kiểm đọc mã web theo chữ (`doc(...)`, `web(...)`) rất nhiều: mỗi PR đổi bố cục phải tính giờ sửa phép kiểm; danh sách trên là tệp CÓ nhắc tên thành phần, chưa đọc từng khẳng định.
- Đường API mới / đổi: thêm trần ở `tests/tocDoDuong.ts` (K18).
- Bản vẽ có việc ngoài bảng P [T]: Head chọn TVV tại chỗ cho HV chưa có TVV (`y/a-4-sos.js`, `y/b-2-vi-pham.js`, N487 ⑥) — cần xác nhận thuộc Đợt 36 hay P11/P19.
