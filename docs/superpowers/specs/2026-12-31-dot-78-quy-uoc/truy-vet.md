# Đợt 78 · Truy vết 11 thứ trong bộ quy ước chung (N589, sửa hai thứ ở N590)

Bảng ở mục 4 do `node scripts/kiem-quy-uoc.mjs --md` in ra; số dòng theo nền `bb1d1d024`. Trước khi làm phần của mình, chạy lại
`node scripts/kiem-quy-uoc.mjs --chi-tiet --phan 78b` (hoặc `78c`, `78d`), vì Đợt 76 và 77 đang sửa cùng thư mục.

## 1. Số chỗ còn phải đổi
| Thứ | 78b | 78c | 78d | Tổng |
|---|---|---|---|---|
| Mục đang chọn | 0 | 25 | 29 | 54 |
| Mở thêm dòng | 0 | 6 | 15 | 21 |
| Số cạnh tiêu đề | 0 | 4 | 4 | 8 |
| Bậc vi phạm | 0 | 4 | 12 | 16 |
| SOS của một HV, số HV theo mức | 0 | 4 | 5 | 9 |
| Case chưa chốt | 4 | 5 | 0 | 9 |
| Việc chưa xong | 1 | 3 | 3 | 7 |
| Ngày và tháng | 18 | 0 | 0 | 18 |
| Phần trăm | 74 | 0 | 0 | 74 |
| Tỉ số | 34 | 0 | 0 | 34 |
| Ô chưa có số | 308 | 0 | 0 | 308 |
| Tổng | 439 | 51 | 68 | 558 |

Chia tệp: **78c** chỉ `web/src/modules/{students,classes}`, **78d** chỉ các thư mục `modules` còn lại, nên hai phần không chung tệp nào.
**78b** làm số và thời gian ở mọi nơi, cộng mọi chỗ trong `shared/`, `server/`, `web/src/lib`; xong 78b rồi mới mở 78c và 78d.
N590 soi bằng mắt, không nằm trong số trên: mục 5 (số cạnh tiêu đề) và mục 6 (màu của phần trăm, tỉ số). Màu của ĐIỂM do 78b làm cùng lúc với cách viết; màu của tiến độ việc theo thư mục (78c, 78d).

## 2. Chỗ máy không bắt được, soi bằng mắt
| Chỗ | Kiểu nay | Dùng | Phần |
|---|---|---|---|
| `students/NganXuatDs.tsx:85` | hàm `nhanThang` riêng "Tháng 1 · 2027" | bỏ, gọi `nhanThang` của `shared/domain` | 78b |
| `shared/xlsxDep.ts:114` | căn giữa ô theo `v === '—'`; ô xuất qua `fmtBand(null)` nay là "–" | căn giữa cả hai gạch | 78b |
| `fasttrack/ODiemLon.tsx:194,226` | so sánh `chuRong !== '—'` | đổi cùng lúc với chỗ truyền `chuRong` | 78b |
| `test/keHoach/XepTheoHocVien.tsx:491` | so sánh `x.seDoi !== '—'` | đổi cùng lúc với chỗ đặt `seDoi` | 78b |
| `shared/domain/tongKetLoTrinh.ts:15,22`, `server/src/worklist/viecHen.ts:122` | hằng "—" dùng lại nhiều nơi | đổi hằng, rà phép kiểm so chuỗi | 78b |
| `classes/VietBc.tsx:224`, `yThuc/BangLan.tsx:229`, `yThuc/KhaiBacLoPanel.tsx:339`, `yThuc/DongYt31.tsx:36` | bốn `ChipBac` / `ChipBacNho` viết riêng | `BacVp` (ô CHỌN bậc ở `KhaiBacLoPanel` giữ dáng nút, chỉ đổi mục đang chọn sang viền) | 78c · 78d |
| `yThuc/KhaiBacLoPanel.tsx:348` | bậc đang chọn tô đặc `btn-primary` | viền bốn cạnh `CHON` | 78d |
| `phanTich/KetQuaThi.tsx:408` | ô đang chọn viền 2 px | viền 1 px | 78d |
| `cham/MotKyNang.tsx:81`, `cham/DiemTheoLop.tsx:287` | mục chọn viền `accent-line` nhạt, `MotKyNang` bo tròn | viền `accent` 1 px, chữ đậm | 78d |
| `test/keHoach/XepTheoHocVien.tsx:323`, `test/keHoach/NganXepLichMt.tsx:382` | mục chọn đổi màu xanh `doing`, vòng `ring-2` | `.nut-loc` có sẵn viền chọn | 78d |
| `classes/BangHoSoLop.tsx:473`, `classes/BangDiemLopThuong.tsx:554`, `yThuc/khoiYThuc.tsx:72` | viền + bóng trong cùng màu, nhìn thành 2 px | bỏ bóng, còn 1 px | 78c · 78d |
| `classes/CuoiKhoaLop.tsx:1008` | "✓ " trước nhãn khi chọn một | bỏ ✓ | 78c |
| `students/NganTongKet.tsx:88,376`, `students/CotCaseHv.tsx:123`, `students/HangLichThi.tsx:306`, `phanTich/SapThiSos.tsx:71` | "SOS 2 · R W" viết tay cạnh tên HV | `ChipSos` / `KnSos` | 78c · 78d |
| `congViec/DanhSachViec.tsx:633` | chip "S2" (`NhanSos`) | `NhanS` | 78d |
| `platform/AccountsAdmin.tsx:231` | số trong chip vuông cạnh tiêu đề | `.so-dem` | 78d |
| `students/DanhSachHvLop.tsx:145` | so chữ `nhan === t('Đang làm')` để đổi màu | so mã trạng thái, rồi mới đổi chữ | 78c |
| `yThuc/TangViPham.tsx:251` | nút mở thêm viết riêng | `NutXemThem` | 78d |

## 3. KHÔNG đổi
| Giữ | Vì sao |
|---|---|
| "—" nằm trong câu, `join(' — ')` | dấu câu, không phải ô trống |
| "-" ở ô ghi vắng | luật N410 |
| "Đang theo dõi" ở `congViec/*`, `platform/HopChuong`, `cauTin` | người theo dõi việc, không phải Case |
| "Đã chốt", "Chờ xác nhận"… của Case; "Chưa hoàn thành" (N292); "Làm muộn" (đã xong, trễ hạn) | trạng thái khác, đã có luật riêng |
| Tên cột, tên mục "Case đang mở" | đúng nghĩa và đúng chữ |
| "5.5 / 6.0", "/ ngưỡng 70" | điểm so với kỳ vọng, không phải tỉ số |
| Tệp Excel (`xuatV2`, `xuatMock`, `bangXuatTongHop`, `xuatExcel`, `ngayTep`) | nằm ngoài web, người nhận đang quen dạng cũ |
| "—" ở `intake`, `nhapHocVien` | đọc dữ liệu dán vào, nhận mọi kiểu gạch |
| Nét đứt của nháp (N98), môn tắt (N224), SOS tạm | luật riêng của từng thứ |
| "SOS 2" trong câu, tin, tên panel, hướng dẫn | chữ trong câu, không phải nhãn cạnh HV |
| Tab trang gạch dưới | tab chuyển trang, không phải bộ chọn |
| "+2 bước", "Còn 3 HV thiếu góp ý", "Xem thêm" / "Xem đủ" của một đoạn chữ dài | câu báo hoặc mở chữ, không phải mở thêm dòng |
| ✓ của mục chọn NHIỀU | dấu đánh dấu, `NutChon` mặc định |

Ngoại lệ theo tệp, mỗi dòng một lý do: `NGOAI_LE` trong `scripts/kiem-quy-uoc.mjs`.

### PTA quyết 31/12
| Câu | Quyết |
|---|---|
| Nét đứt của SOS tạm, nháp, môn tắt | giữ; "nét đứt chỉ nghĩa dự kiến" là riêng bậc vi phạm |
| "5.5 / 6.0", điểm so với kỳ vọng | giữ khoảng cách |
| Nhãn "Cần làm" (`shared/domain/trangThai.ts`, `NhanTrangThai`) | đổi thành "Chưa xong" ở 78d |
| Điểm Mini Test | giữ hai màu đạt, chưa đạt |

### Tệp xuất và thư: hàm chữ chung đổi "—" thành "–" có lọt vào không
Chỉ Excel Mock Test (`phanTich/xuatMock.ts`) lọt, đã sửa: tệp tự ghi "—". Không lọt: Excel Test, danh sách HV, kế hoạch Test, Ý thức, Báo cáo PH và bốn báo cáo Phân tích (tự ghi ô trống hoặc chỉ gọi hàm khi có số) · PDF Báo cáo PH (không điểm thì không in) · thư nhắc việc (chỉ gồm việc có hạn) · chữ chép gửi GV (`PanelGvTre`, `PanelChuaLam`, chỉ ghi tuần, hạn khi có). 78b sửa hàm chữ nào có tệp xuất gọi thì soi lại danh sách này.

## 4. Từng chỗ (máy in)

### Mục đang chọn

Dùng: viền 1 px bốn cạnh: `BoLocDoan`, `.doan`, `CHON`; `NutChon` chọn MỘT truyền `dau={null}`.

| Chỗ | Kiểu nay | Phần |
|---|---|---|
| `classes/ClassCreatePanel.tsx:369` PhanDoan | ` NutChon chon={m.v === giaTri} ` | 78c |
| `classes/chuyenLopChung.tsx:36` NutHomNay | ` NutChon chon={chon} ` | 78c |
| `classes/chuyenLopChung.tsx:73,74` OTuanBatDau | ` NutChon chon={tuan === t && !khac} ` | 78c |
| `students/CacLoTrinh.tsx:58` TenLoTrinh | ` NutChon chon={d.route === k} ` | 78c |
| `students/KetLuanKhoa.tsx:182,183` PanelKhongDat | ` NutChon chon={nn === 'trung_tam'} ` | 78c |
| `students/NganCase.tsx:355,358` SuaTenCase | ` NutChon chon={topic === k} ` | 78c |
| `students/PanelLoTrinhMoi.tsx:161,162` KhoiHocTiep | ` NutChon chon={!v.lopKhac} ` | 78c |
| `students/PanelLoTrinhMoi.tsx:414,437,449,450` KhoiLoTrinhDaLuu | ` NutChon chon={route === k} ` | 78c |
| `students/PanelLoTrinhMoi.tsx:42,44` OBatDau | ` NutChon chon={value === 'ngay'} ` | 78c |
| `students/PanelLoTrinhMoi.tsx:310,348,349` PanelLoTrinhMoi | ` NutChon chon={r === k} ` | 78c |
| `students/QuayLaiHoc.tsx:189,214` OQuayLai | ` NutChon chon={v.cach === k} ` | 78c |
| `students/StudentManagePanel.tsx:579` ThongTinPanel | ` NutChon chon={lt === k} ` | 78c |
| `students/XemTruocHangLoatPanel.tsx:141,142` XemTruocHangLoatPanel | ` NutChon chon={dich === 'cu'} ` | 78c |
| `cases/DoiPa.tsx:48` FormDoiPa | ` NutChon chon={d.v.kind === k} ` | 78d |
| `cases/QuickReport.tsx:449,450,495,665,715` QuickReport | ` NutChon chon={gop === 'ghi-vao'} ` | 78d |
| `cases/ThaoTacCase.tsx:268` HoanThanhCasePanel | ` NutChon chon={outcome === o} ` | 78d |
| `congViec/HoTroHocVienTab.tsx:1271` HoTroHocVienTab | ` gạch dưới ` | 78d |
| `duyet/DeXuatSuaPanel.tsx:91,111` DeXuatSuaPanel | ` NutChon chon={truong === x.key} ` | 78d |
| `duyet/TheYeuCau.tsx:341` TheYeuCau | ` NutChon chon={lyDoKtd === r} ` | 78d |
| `phanTich/dungChung.tsx:47` doanNut | ` gạch dưới ` | 78d |
| `platform/AccountsAdmin.tsx:124` AccountsAdmin | ` NutChon chon={loc3.phanLoai === k} ` | 78d |
| `platform/WelcomePage.tsx:385` RegisterForm | ` NutChon chon={role === r} ` | 78d |
| `test/keHoach/NganXepHangLoat.tsx:221,238` NganXepHangLoat | ` NutChon chon={ctChon === c} ` | 78d |
| `test/keHoach/NganXepLichMt.tsx:277,279` XepTheoTuan | ` NutChon chon={dot === 'moi'} ` | 78d |
| `worklist/MeetingPage.tsx:198` MeetingBoard | ` NutChon chon={active} ` | 78d |
| `worklist/MeetingPage.tsx:362` NganBaoCao | ` NutChon chon={status === s} ` | 78d |
| `worklist/MgmtTasksPage.tsx:497` OLap | ` NutChon chon={value.kieu === k} ` | 78d |
| `worklist/MgmtTasksPage.tsx:480,481` OLoaiViec | ` NutChon chon={value === 'in_period'} ` | 78d |
| `worklist/MgmtTasksPage.tsx:444` UpdateDialog | ` NutChon chon={progress === s} ` | 78d |
| `worklist/TongQuanV5.tsx:133` CongTac | ` gạch dưới ` | 78d |
| `yThuc/CaseSosControls.tsx:491` KhongTheoDoiForm | ` NutChon chon={reason === r} ` | 78d |
| `yThuc/KhaiBacLoPanel.tsx:200` KhaiBacLoPanel | ` gạch dưới ` | 78d |
| `yThuc/RecordViolationPanel.tsx:450` DongViPham | ` NutChon chon={chon} ` | 78d |
| `yThuc/XacNhanXuLyPanel.tsx:669` XacNhanXuLyPanel | ` NutChon chon={loai === k} ` | 78d |

### Mở thêm dòng

Dùng: `NutXemThem` / `XemThem` (sang trang khác: "Xem tất cả ›").

| Chỗ | Kiểu nay | Phần |
|---|---|---|
| `classes/CotViecLop.tsx:122` CotViecLop | ` Xem thêm {n} ` | 78c |
| `classes/TabBaoCaoPh.tsx:406` TabBaoCaoPh | ` Xem thêm {n} HV ` | 78c |
| `students/CotCaseHv.tsx:173` CotCaseHv | ` Xem thêm {n} ` | 78c |
| `students/TienDoTrenLop.tsx:186` TienDoTrenLop | ` Xem thêm {n} ` | 78c |
| `students/hoSo/CanChuY.tsx:82` CanChuY | ` Xem thêm {n} ` | 78c |
| `students/phanCongGv/TongHopPc.tsx:83` BangTong | ` Xem đủ {n} GV ` | 78c |
| `cases/CasePanel.tsx:1468` KyDaGhi | ` Xem thêm {n} ` | 78d |
| `congViec/DanhSachViec.tsx:263` DanhSachViec | ` Xem thêm {n} dòng ` | 78d |
| `congViec/HoTroHocVienTab.tsx:1235` HoTroHocVienTab | ` + {n} việc đã xong khớp · Xem ` | 78d |
| `duyet/HopChoDuyet.tsx:482` HopChoDuyet | ` Xem thêm {n} yêu cầu ` | 78d |
| `giaoVien/HoSoGiaoVienPage.tsx:395` KhoiLop | ` + {n} lớp ` | 78d |
| `huongDan/NutHuongDan.tsx:396` DsGioiHan | ` + {n} việc khác ` | 78d |
| `phanTich/KetQuaThi.tsx:283` BangGv | ` + {n} GV ` | 78d |
| `platform/BangQuyDoiAdmin.tsx:185` DsDoi | ` +{n} ô ` | 78d |
| `platform/NhacViec.tsx:207` NhacViec | ` +{n} tin nữa ` | 78d |
| `test/lichTest/KhoiThieuDiem.tsx:106,111` KhoiThieuDiem | ` Còn {n} lớp ` | 78d |
| `worklist/TongQuanVai.tsx:270` KhoiGiaoVien | ` + {n} người ` | 78d |
| `worklist/TongQuanVai.tsx:328` LopCanChuYC | ` + {n} lớp ` | 78d |
| `worklist/TongQuanVai.tsx:481` TongQuanHead | ` + {n} yêu cầu ` | 78d |
| `yThuc/TangViPham.tsx:251` DsLichSu | ` Xem thêm {n} ` | 78d |

### Số cạnh tiêu đề

Dùng: `DauMuc so`, `BadgeMo`, `.so-dem` (viên tròn nhỏ, mỗi số một viên); quá hạn: `BadgeTabSo`.

| Chỗ | Kiểu nay | Phần |
|---|---|---|
| `classes/banGiaoChung.tsx:109` DsEmBanGiao | ` {t('HV · {n}', { n: ds.length })} ` | 78c |
| `students/DanhSachHvLop.tsx:224,229,241` DaiEm | ` className="hvl-dai-t" ` | 78c |
| `cases/CasePanel.tsx:564` ThanCase | ` soPa > 0 && !paThu ? t('Phương án · {n}', { n: soPa }) : t('Phương án' ` | 78d |
| `congViec/CaseLo.tsx:114` CaseLo | ` {t('HV · {n}', { n: hvs.length })} ` | 78d |
| `congViec/ViecKhacHv.tsx:22` ViecKhacHv | ` {t('Việc khác với HV này · {n}', { n: ds.length })} ` | 78d |
| `yThuc/TepTuViPham.tsx:17` TepTuViPham | ` {t('Từ vi phạm · {n}', { n: ds.filter((x) => !bo.has(x.id)).length })} ` | 78d |

### Bậc vi phạm

Dùng: `BacVp` (dự kiến: `BadgeDuKien`; đang xử lý: `ChipCham`).

| Chỗ | Kiểu nay | Phần |
|---|---|---|
| `classes/VietBc.tsx:224` ChipBac | ` chip-bac ` | 78c |
| `classes/VietBc.tsx:243,249` HangThamKhao | ` <ChipBac bac={x.bac} /> ` | 78c |
| `students/DanhSachHvLop.tsx:265` OYThuc | ` chip-bac ` | 78c |
| `congViec/DanhSachViec.tsx:645` NhanDong | ` cv-nhan cv-nhan-bac ` | 78d |
| `congViec/PanelTraLai.tsx:85` PanelTraLai | ` <ChipBacNho nhan={bacDu(d.nhanXuLy)} /> ` | 78d |
| `congViec/TabTheoDoi.tsx:274` DongTheoDoiViec | ` cv-nhan-bac ` | 78d |
| `congViec/dauPanelViec.tsx:18` chipNguon | ` <ChipBacNho nhan={bacDu(c.bac)} /> ` | 78d |
| `yThuc/ClassYThucCard.tsx:223,304` ClassYThucCard | ` <ChipBacNho nhan={tenBac(e.bacNhan ?? '')} /> ` | 78d |
| `yThuc/KhaiBacLoPanel.tsx:271,326` KhaiBacLoPanel | ` <ChipBac ds={bacChonChung(duoc.filter((e) => tick.has(e.studentId)))}  ` | 78d |
| `yThuc/KhaiBacPanel.tsx:165` KhaiBacPanel | ` <ChipBac lon ds={bacChon(d.rf, d.bac)} chon={bac} cu={laSua && d.khai  ` | 78d |
| `yThuc/TangViPham.tsx:229` DsLichSu | ` <ChipBacNho nhan={tenBac(x.nhan)} onMo={() => onMoXl(x.id)} /> ` | 78d |

### SOS của một HV, số HV theo mức

Dùng: `NhanS` / `ChipSos` + `KnSos`; số HV: `DemMuc`.

| Chỗ | Kiểu nay | Phần |
|---|---|---|
| `classes/BangMockTest.tsx:105` BangMockTest | `` {`${CHIP_SOS} ${lopSos(x.sosLevel)}`} `` | 78c |
| `classes/DauTrangLop.tsx:316` DauTrangLop | `` {`${CHIP_SOS} ${lopSos(muc)} tabular-nums`} `` | 78c |
| `students/DanhSachHvLop.tsx:495` BangSosGon | `` {`${CHIP_SOS} ${lopSos(r.sosLevel, r.tam)}`} `` | 78c |
| `students/StudentsPage.tsx:803` OSosLop | `` {`${CHIP_SOS} ${lopSos(m)}`} `` | 78c |
| `congViec/DanhSachViec.tsx:633` NhanSos | `` {`cv-nhan ${lopSos(muc)}`} `` | 78d |
| `phanTich/SapThiSos.tsx:43` OSapThiSos | `` {`${CHIP_SOS} ${lopSos(i + 1)} cursor-pointer gap-1 border-0`} `` | 78d |
| `phanTich/SapThiSos.tsx:71` PanelSapThi | `` {`${CHIP_SOS} ${lopSos(r.sos.muc)}`} `` | 78d |
| `worklist/TongQuanV5.tsx:97` SosDem | `` {`${CHIP_SOS} ${lopSos(i + 1)}`} `` | 78d |
| `worklist/TongQuanVai.tsx:596` TongQuanCx | `` {`${CHIP_SOS} ${lopSos(r.sos.muc, r.sos.tam)}`} `` | 78d |

### Case chưa chốt

Dùng: `CaseMo` / `CHU_CASE_MO`; PA: `CHU_PA_CHAY`.

| Chỗ | Kiểu nay | Phần |
|---|---|---|
| `server/src/classes/phanTichLop.ts:236` oPhanTichLop | ` 'dang-theo-doi': [b.tong?.dangTheoDoi ?? [], 'Case đang theo dõi'] ` | 78b |
| `server/src/students/standing.ts:139` standingLine | ` Case đang theo dõi ` | 78b |
| `shared/domain/sosV4.ts:146,152` trangThaiCaseV4 | ` chu: t('Đang làm') ` | 78b |
| `classes/PhanTichLopTab.tsx:131` BangKyNangLop | ` ['dang-theo-doi', t('Case đang theo dõi'), s.dang] ` | 78c |
| `students/DanhSachHvLop.tsx:145,146` OMotViec | ` nhan === t('Đang làm') ` | 78c |
| `students/DanhSachHvLop.tsx:458` trangThaiCase | ` chu: t('Đang làm') ` | 78c |
| `students/hoSo/HanhTrinhHv.tsx:44` DongMoc | ` {t('Đang theo dõi')} ` | 78c |

### Việc chưa xong

Dùng: `CHU_VIEC`: Chưa xong · Quá hạn · Làm muộn.

| Chỗ | Kiểu nay | Phần |
|---|---|---|
| `shared/domain/chuyenLop.ts:340` trangThaiPhieu | ` Chưa làm ` | 78b |
| `classes/CotViecLop.tsx:116,117` CotViecLop | ` Chưa làm ` | 78c |
| `students/DanhSachHvLop.tsx:146` OMotViec | ` Chưa làm ` | 78c |
| `cases/CasePanel.tsx:1877` buildLichSu | ` Chưa làm ` | 78d |
| `platform/NhacViec.tsx:29` TEN_MUC | ` Muộn ` | 78d |
| `platform/NhacViec.tsx:28` TEN_TAB | ` Muộn ` | 78d |

### Ngày và tháng

Dùng: `ngay` / `ngayNgan` · `tuanLich` · `nhanThang`.

| Chỗ | Kiểu nay | Phần |
|---|---|---|
| `shared/domain/baoCaoPh.ts:227` thangCuaDot | `` `T${Number(m[1])}` `` | 78b |
| `fasttrack/PhieuMt.tsx:1033` BangKetQuaLuot | ` fmtDate(r.pendingMove.decideBy).slice(0, 5) ` | 78b |
| `fasttrack/PhieuMt.tsx:921` dongKhoiPhucVang | ` fmtDate(history[i].createdAt).slice(0, 5) ` | 78b |
| `phanTich/KetQuaThi.tsx:122` KetQuaThi | `` `T${Number(homNay.slice(5, 7))}` `` | 78b |
| `phanTich/SapThiSos.tsx:24` thang | `` `T${Number(ym.slice(5, 7))}` `` | 78b |
| `students/NganXuatDs.tsx:85` NganXuatDs | ` (ym: string) => t('Tháng {m} · {y}', { m: Number(ym.slice(5, 7)), y: y ` | 78b |
| `yThuc/BangSosLop.tsx:67` useDotSos | ` ngayNgan(tom.ketThucLuc).slice(0, 5) ` | 78b |
| `yThuc/ClassYThucCard.tsx:330,350,352,360` ClassYThucCard | ` ngayNgan(x.traLoiLuc).slice(0, 5) ` | 78b |
| `yThuc/NhomYThucLop.tsx:66` DongSos | ` ngayNgan(tom.ketThucLuc).slice(0, 5) ` | 78b |
| `yThuc/TangViPham.tsx:83` DongCan | ` ngayNgan(v.ngay).slice(0, 5) ` | 78b |
| `yThuc/TangViPham.tsx:164,172` DongDangCho | ` ngayNgan(x.ngay).slice(0, 5) ` | 78b |
| `yThuc/TangViPham.tsx:127` khoangNgay | ` ngayNgan(x).slice(0, 5) ` | 78b |

### Phần trăm

Dùng: `chuPhanTram` ("67 %"); cạnh tỉ số: `SoTiLe` ("57 % · 4/7").

| Chỗ | Kiểu nay | Phần |
|---|---|---|
| `server/src/classes/phanTichLop.ts:142` tinhMotLop | `` `Cả bài — đạt khi % tổng ≥ ${Math.round(nguong * 100)}%` `` | 78b |
| `server/src/duyet/loaiYeuCau.ts:1028,1040` DINH_NGHIA_LOAI | `` `${Math.round(x.ty_le * 100)}%` `` | 78b |
| `server/src/loTrinh/tongKet.ts:28` phanTram | `` `${Math.round(x * 100)}%` `` | 78b |
| `server/src/migrate.ts:1541` migrateNormalPassThreshold | `` `Ngưỡng đạt lớp Normal: ${Math.round(Number(from) * 100)}% → 70%. ` `` | 78b |
| `server/src/normal/cuoiKhoa.ts:903,916` daoCaseMiniTest | `` `Mini Test ${chuPtMt(x.tyLe)}% ≥ ${Math.round(nguongMt * 100)}%` `` | 78b |
| `server/src/normal/cuoiKhoa.ts:801` ghiMiniTestTrongTx | `` `Mini Test ${phanTram}% ≥ ${ptNguong}%` `` | 78b |
| `server/src/normal/cuoiKhoa.ts:812` hoanThanhCaseMiniTestDaDat | `` `Mini Test ${chuPtMt(mt.ty_le)}% ≥ ${Math.round(nguong * 100)}%` `` | 78b |
| `server/src/normal/cuoiKhoa.ts:503,505,542,553` taoBoTroFinal | `` `${ten} ${phanTram}% — bổ trợ miễn phí ${b.soBuoi} buổi · Mini Test hạ `` | 78b |
| `server/src/phanTich/chiNhanh.ts:231` oCuoiKhoaChiNhanh | ` Từ 70% ` | 78b |
| `server/src/phanTich/kyNangPa.ts:73` chuDiem | `` `${Math.round(d.v)}%` `` | 78b |
| `server/src/students/standing.ts:118,124` standingLine | `` `${Math.round(s.tyLeTong * 100)}%` `` | 78b |
| `server/src/students/students.ts:1247` docGrammar | ` Grammar: gõ chữ, ví dụ 35/50 hoặc 70%. ` | 78b |
| `shared/domain/bandNguong.ts:44,45,46,47` khoangDai | `` `< ${n.hocLai}%` `` | 78b |
| `shared/domain/chamDiem.ts:108` ketQuaThuong | `` `${Math.round(i.tyLe * 100)}%` `` | 78b |
| `shared/domain/cuoiKhoa.ts:305,306` chuHopKetLuan | `` `${x.tenBai ?? 'Final Test'} ${Math.round(x.tyLe * 100)}%` `` | 78b |
| `shared/domain/hanhTrinh.ts:346,353` chuoiDiem | `` `${phanTram}%` `` | 78b |
| `shared/domain/hanhTrinh.ts:441,450,463` nhanGhim | `` `${Math.round(a.tyLe * 100)}%` `` | 78b |
| `shared/domain/hoSoHocVien.ts:286` cauTomTat | `` `${k.dau} ${k.phanTram}%` `` | 78b |
| `shared/domain/hocVienLop.ts:296,298` ketQuaGanNhat | `` `${Math.round(k.tyLeTong * 100)}%` `` | 78b |
| `shared/domain/lopThuong.ts:73` nhanKetQuaThuong | `` `${Math.round(r.tyLeTong * 100)}%` `` | 78b |
| `shared/domain/normal.ts:44` GOI_Y_DUOI_KY_VONG | ` Lớp thường: HV có ít nhất một môn dưới {pct}% số câu đúng ở bài Test m ` | 78b |
| `shared/domain/phanTich.ts:264,265,266,271` COT_KET_QUA_THUONG | ` Bài Progress Test đủ điểm, mọi môn từ 70%. ` | 78b |
| `shared/domain/phanTichGv.ts:117` chuOPtGv | `` `${o.pt ?? phanTramGv(o.dung, o.tong)}%` `` | 78b |
| `shared/domain/xuatMt.ts:343` dongXemTruocThuong | `` `${m.pct}%` `` | 78b |
| `cham/LuoiThuong.tsx:645,756` DongThuong | ` {n}% tổng ` | 78b |
| `cham/LuoiThuong.tsx:854,878` KetQua | `` `${Math.round(r.tyLeTong! * 100)}%` `` | 78b |
| `cham/LuoiThuong.tsx:443` LuoiThuong | ` Đạt từ 70% trở lên. Thiếu điểm khác chưa đạt: môn chưa chấm không bị t ` | 78b |
| `classes/BangDiemLopThuong.tsx:449` OBaiTest | ` <span className="ml-1.5 text-[13px] text-dim">{Math.round(b.tyLe * 100 ` | 78b |
| `classes/BangDiemLopThuong.tsx:677` OPhanTram | ` <span className="text-sm font-medium tabular-nums text-slate-100">{Mat ` | 78b |
| `classes/BangKqdrLopFt.tsx:81` BangKqdrLopFt | `` `${Math.round(e.final * 100)}%` `` | 78b |
| `classes/CuoiKhoaLop.tsx:1266` CuoiKhoaLop | `` `${Math.round(diem.tyLe! * 100)}%` `` | 78b |
| `classes/PhanTichLopTab.tsx:164` QuaCacMt | ` Mỗi ô: số học viên đạt (từ 70%) / số học viên đã có điểm môn đó. ` | 78b |
| `classes/TabTongKetLop.tsx:49` Cuoi | `` `${Math.round(c.tyLe * 100)}%` `` | 78b |
| `fasttrack/LuotThuongPage.tsx:209,224` LuotThuongPage | ` <span className="tabular-nums">{Math.round(d.passThreshold * 100)}%</s ` | 78b |
| `fasttrack/ScoreEntry.tsx:421` phanTram | `` `${String(Math.round(r * 1000) / 10).replace('.', ',')}%` `` | 78b |
| `students/CotCaseHv.tsx:36` diemCase | `` `${Math.round(v)}%` `` | 78b |
| `students/HangLichThi.tsx:301` VungMo | `` `${Math.round(m.v)}%` `` | 78b |
| `students/IntakePanel.tsx:121` GOI_Y_COT | ` Chữ tự do, tối đa 20 ký tự — vd 35/50, 70%. Không tính vào Overall. ` | 78b |
| `students/KetLuanKhoa.tsx:252` MiniTestDaGhi | ` <span className="font-bold tabular-nums text-slate-100">{chuPtMiniTest ` | 78b |
| `students/KetLuanKhoa.tsx:283` SuaMiniTestCu | ` Đã lưu Mini Test {pt}% ` | 78b |
| `students/NganTongKet.tsx:344` NganTongKet | ` <Lon>{Math.round(kq.tyLe * 100)}%</Lon> ` | 78b |
| `students/NganTongKet.tsx:92` nhanLuot | `` `${Math.round(l.tyLe * 100)}%` `` | 78b |
| `students/StudentDetailPage.tsx:892` RatioAttempts | ` Số câu đúng / tổng số câu từng môn. Đạt khi từ 70% trở lên. ` | 78b |
| `students/hoSo/DuongToiTarget.tsx:111` DuongToiTarget | `` `${Math.round(x * 100)}%` `` | 78b |
| `students/hoSo/DuongToiTarget.tsx:31` pt | `` `${Math.round(x * 100)}%` `` | 78b |
| `students/hoSo/HanhTrinhHv.tsx:84` HanhTrinhHv | `` `${Math.round(x * 100)}%` `` | 78b |
| `students/hoSo/oDiem.tsx:25` chenhChu | `` `${Math.round(d)}%` `` | 78b |
| `students/hoSo/oDiem.tsx:24` pt | `` `${Math.round(v)}%` `` | 78b |

### Tỉ số

Dùng: `tiSo` ("4/7"); cạnh phần trăm: `SoTiLe`.

| Chỗ | Kiểu nay | Phần |
|---|---|---|
| `server/src/classes/theoDoiBcPh.ts:154` tinTheoDoiBcPh | `` `${ten}: đủ ${d.lop.length} / ${d.lop.length} lớp` `` | 78b |
| `server/src/classes/theoDoiBcPh.ts:38` truongDongBc | `` `Đủ ${d.lop.length} / ${d.lop.length} lớp` `` | 78b |
| `server/src/phanTich/thiThatThongKe.ts:86` oThiThat | ` {a} / {b} HV {nhan} ` | 78b |
| `server/src/platform/lichSu.ts:155` baiLop | `` `${x.diem} / ${x.thang}` `` | 78b |
| `shared/domain/paDongBo.ts:372` abBuoi | ` {a} / {b} buổi ` | 78b |
| `shared/domain/paDongBo.ts:469` nhatKyPa | ` dạy {a} / {b} buổi ` | 78b |
| `cases/CasePanel.tsx:566` ThanCase | ` {n} / {toiDa} PA đang chạy ` | 78b |
| `cases/TaiCho.tsx:197` OGoTuLuu | `` <span className={`dem-chu ${dai ? 'qua' : n > toiDa * 0.9 ? 'gan' : '' `` | 78b |
| `classes/PhanTichLopTab.tsx:59,61` BaOTraLoi | ` {duoi} / {co} HV dưới kỳ vọng ` | 78b |
| `classes/PhanTichLopTab.tsx:90` BangKyNangLop | `` <><b className={`knl-so ${h.duoi ? 'text-kq-duoi' : ''}`}>{h.duoi}</b> `` | 78b |
| `classes/TabBaoCaoPh.tsx:764` PanelVietBc | ` còn {con} / {tong} HV ` | 78b |
| `congViec/CaseLo.tsx:188` CaseLo | ` còn {n} / {m} HV ` | 78b |
| `congViec/PanelNhapDiemTuan.tsx:58` chanTraiCham | ` còn {con} / {tong} bài ` | 78b |
| `congViec/PanelTheoDoiBc.tsx:221,241,251` ChiTietLop | ` đủ {a} / {b} phần ` | 78b |
| `congViec/PanelTheoDoiBc.tsx:161` DongLop | ` đủ {a} / {b} phần ` | 78b |
| `congViec/PanelTheoDoiBc.tsx:86,90` PanelTheoDoiBc | ` Đủ {n} / {n} lớp ` | 78b |
| `phanTich/BangVanHanh.tsx:266` BangVanHanh | ` {a} / {b} việc tới hạn · {m} làm muộn ` | 78b |
| `phanTich/KyNangPhuongAn.tsx:62,85` KyNangPhuongAn | ` <span className={NHAT}>/ {x.sau}</span> ` | 78b |
| `platform/AccountsAdmin.tsx:231,242` AccountsAdmin | `` `${rows.length} / ${goc.length}` `` | 78b |
| `platform/DaXoaAdmin.tsx:161` DaXoaAdmin | ` <span className="text-[13px] text-dim"><b className="tabular-nums text ` | 78b |
| `platform/Header.tsx:230` Header | `` `${lops.length} / ${lopKhop.length}` `` | 78b |
| `platform/QuyenTheoVai.tsx:172` QuyenTheoVai | ` <span className="text-[13px] font-normal tabular-nums text-slate-400"> ` | 78b |
| `test/keHoach/NganXuatKeHoach.tsx:91` NganXuatKeHoach | ` Xem trước · sheet “Kế hoạch Test” ({n} / {tong} hàng) ` | 78b |
| `test/lichTest/HangLop.tsx:38` TienDo | ` <span className="lt-td" title={t('Đã chấm {daCham} trong {tong} bài',  ` | 78b |
| `worklist/TongQuanVai.tsx:348,355` TinhHinh | `` `${d.datMt.dat} / ${t('{n} HV', { n: d.datMt.mau })}` `` | 78b |
| `yThuc/XacNhanXuLyPanel.tsx:703` XacNhanXuLyPanel | ` <span aria-live="polite" className="vp-phai">{t('Đưa vào xử lý')} <b c ` | 78b |

### Ô chưa có số

Dùng: `O_TRONG` / `<OTrong />`.

| Chỗ | Kiểu nay | Phần |
|---|---|---|
| `server/src/cases/cases.ts:3324,3328` caseDetail | ` m.ten_cu ?? '—' ` | 78b |
| `server/src/cases/cases.ts:1625` loiCaseVuaDoi | ` gioVnHm(c.updated_at) \|\| '—' ` | 78b |
| `server/src/cases/cases.ts:1753` suaCaseGoc | ` (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(id) as a ` | 78b |
| `server/src/cases/nhanCase.ts:40` nhanCase | ` (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(u) as an ` | 78b |
| `server/src/cases/owner.ts:654` chuyenViecKhiDoi | ` ten.get(x.u) ?? '—' ` | 78b |
| `server/src/cases/owner.ts:718` chuyenViecNguoiNghi | ` (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(id) as a ` | 78b |
| `server/src/cases/owner.ts:798` traLaiViecNguoiNghi | ` (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(id) as a ` | 78b |
| `server/src/cases/sos.ts:609` raiseSignalsForResult | ` result.expectation ?? '—' ` | 78b |
| `server/src/cham/canCham.ts:455` noQuaHan | ` a.classCode ?? '—' ` | 78b |
| `server/src/classes/danhGiaDauRa.ts:80` ghiDanhGiaDauRa | ` cu?.boi ?? '—' ` | 78b |
| `server/src/classes/danhGiaDauRa.ts:100` gioNgay | ` return '—'; ` | 78b |
| `server/src/classes/lienPhongBan.ts:1109,1111` dongBoNhanTinDoi | ` x.ten_cu ?? '—' ` | 78b |
| `server/src/classes/lienPhongBan.ts:1016,1017` dongMoTaDoi | ` c.cu ?? '—' ` | 78b |
| `server/src/classes/luatLoTrinh.ts:429` apDungMotDong | ` tuMa: '—' ` | 78b |
| `server/src/fasttrack/absence.ts:173` chuTheDoiLan2 | ` o.tuanDich ? tuanLich(o.tuanDich, o.homNay) : '—' ` | 78b |
| `server/src/fasttrack/attempts.ts:2282` kiemChamTrung | ` (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(cuoi.ai) ` | 78b |
| `server/src/fasttrack/attempts.ts:2293` kiemTrungMt | ` o.raw_score ?? '—' ` | 78b |
| `server/src/loTrinh/buocTiep.ts:388` xemTruocLoTrinhMoi | ` lt.lopDich?.code ?? '—' ` | 78b |
| `server/src/loTrinh/ghiNhan.ts:25` caseVaGhiNhanLoTrinh | ` gon(r.ten) \|\| '—' ` | 78b |
| `server/src/loTrinh/thiThat.ts:392` datHanSauThi | ` st.hanGoc ? ngay(st.hanGoc, homNay) : '—' ` | 78b |
| `server/src/loTrinh/thiThat.ts:312` viecThiThat | ` l?.code ?? '—' ` | 78b |
| `server/src/loTrinh/tongKet.ts:77` ketQuaSong | ` t.overall !== null ? fmtBand(t.overall) : '—' ` | 78b |
| `server/src/normal/cuoiKhoa.ts:977` ghiKetLuanFt | ` (chot ?? r)?.ai ?? '—' ` | 78b |
| `server/src/normal/regular.ts:1001` kiemTrungThuong | ` o.raw_score ?? '—' ` | 78b |
| `server/src/phanTich/yThucPhanTich.ts:285` dongViPham | ` tt?.nhan ?? '—' ` | 78b |
| `server/src/platform/viecKhiXoa.ts:56` casePaCua | ` ten.get(id) ?? '—' ` | 78b |
| `server/src/routes/index.ts:2110` | ` l.lopCu ?? '—' ` | 78b |
| `server/src/students/hanhTrinh.ts:376` hanhTrinhHocVien | ` e.class_programme ?? '—' ` | 78b |
| `server/src/students/students.ts:538` hocLai | ` code: '—' ` | 78b |
| `server/src/students/trangThaiHv.ts:87,93` dongTomTat | ` mot.lop ?? '—' ` | 78b |
| `server/src/students/viecHocVien.ts:389` viecCuaHocVien | ` nguoi.get(id)?.ten ?? '—' ` | 78b |
| `server/src/worklist/tongQuanQl.ts:55` treCham | ` luot.get(tachBaiId(b).attemptId)?.code ?? '—' ` | 78b |
| `server/src/worklist/viecAdmin.ts:362,363` dongBoAdminDoi | ` x.cu ?? '—' ` | 78b |
| `server/src/worklist/viecHen.ts:122` TRONG | ` TRONG = '—' ` | 78b |
| `server/src/yThuc/phoiHop.ts:1435` moTaBaoPhLo | ` s.ovr ?? '—' ` | 78b |
| `server/src/yThuc/phoiHop.ts:671` moTaSosTuDong | ` r.overall != null ? fmtBand(r.overall) : '—' ` | 78b |
| `server/src/yThuc/phoiHop.ts:1373` noiDungLuot | ` s.ovr ?? '—' ` | 78b |
| `shared/domain/cases.ts:238` caseCategoryLabel | ` category ? tenMon(null, category) : '—' ` | 78b |
| `shared/domain/cauTin.ts:33` hvCua | ` e.tuanMoi ? tuanLich(e.tuanMoi, homNay) : '—' ` | 78b |
| `shared/domain/chamDiem.ts:109` ketQuaThuong | ` chinh: '—' ` | 78b |
| `shared/domain/cuoiKhoa.ts:304` chuHopKetLuan | ` m.ratio === null ? '—' : Math.round(m.ratio * 100) ` | 78b |
| `shared/domain/hanhTrinh.ts:423` nhanGhim | ` a.overall != null ? fmtBand(a.overall) : '—' ` | 78b |
| `shared/domain/hocVienLop.ts:290,296,299,313` ketQuaGanNhat | ` chinh: '—' ` | 78b |
| `shared/domain/hocVienLop.ts:336` khoaLopThuong | ` i.maChuongTrinh ?? '—' ` | 78b |
| `shared/domain/keHoachOv15c.ts:13` tuanNam | ` return '—'; ` | 78b |
| `shared/domain/lenLop.ts:46` ten | ` x ? kyHieuLop(x, null) ?? x : '—' ` | 78b |
| `shared/domain/lenLop.ts:214,221` tomTatChuyenTiep | ` d.toClassCode ?? '—' ` | 78b |
| `shared/domain/lopThuong.ts:76,78,79` nhanKetQuaThuong | ` r.scored > 0 ? t('{a}/{b} môn có điểm', { a: r.scored, b: r.required } ` | 78b |
| `shared/domain/lopThuong.ts:99` noiDungBaoPh | ` x.monTruot.join(', ') \|\| '—' ` | 78b |
| `shared/domain/paDongBo.ts:468` nhatKyPa | ` f.observerName ?? '—' ` | 78b |
| `shared/domain/phanTich.ts:553` nhanSoVoiTruoc | ` chu: '—' ` | 78b |
| `shared/domain/phanTichGv.ts:115` chuOPtGv | ` phu: '—' ` | 78b |
| `shared/domain/skills.ts:52` dongTieuChi | ` tc[i] === null \|\| tc[i] === undefined ? '—' : String(tc[i]) ` | 78b |
| `shared/domain/tongKetLoTrinh.ts:22` HUONG_TIEP_TK_NHAN | ` khong_ro: '—' ` | 78b |
| `shared/domain/tongKetLoTrinh.ts:15` LY_DO_DONG_NHAN | ` khong_ro: '—' ` | 78b |
| `shared/domain/tongKetLoTrinh.ts:217` khoangTuan | ` return '—'; ` | 78b |
| `shared/domain/xuatMt.ts:343` dongXemTruocThuong | `` m.pct === null ? '—' : `${m.pct}%` `` | 78b |
| `shared/domain/xuatMt.ts:336` so1 | ` n === null ? '—' : fmtBand(n) ` | 78b |
| `shared/domain/yThucGon.ts:61` nhanLichSuViPham | ` return '—'; ` | 78b |
| `cases/BanGiaoCase.tsx:27` DongDoiGv | ` cho.nguoiCu ?? '—' ` | 78b |
| `cases/BanGiaoCase.tsx:93,112,117,121,128,135` KhoiBanGiao | ` bg.nguoiCu ?? '—' ` | 78b |
| `cases/BuoiTutorO.tsx:177` DongBuoiTutor | ` b.tutor \|\| '—' ` | 78b |
| `cases/CasePanel.tsx:957` MoTaCase | ` s.nguoiCham ?? '—' ` | 78b |
| `cases/CasePanel.tsx:712` ThanCase | ` <span className="text-faint">—</span> ` | 78b |
| `cases/CasePanel.tsx:1329` ThePa | ` iv.startedDate ? (iv.completedDate ? chuKhoangPa({ startedOn: iv.start ` | 78b |
| `cases/FormPa.tsx:189` NhatKyPa | ` d.ngay ? ngan(d.ngay) : '—' ` | 78b |
| `cham/LuoiFT.tsx:855` ChuGiaiKhongHoc | ` <span className="text-faint">—</span> ` | 78b |
| `cham/LuoiFT.tsx:534,539,564` SheetRow | ` <span className="text-slate-500">—</span> ` | 78b |
| `cham/LuoiThuong.tsx:756` DongThuong | `` row.result.tyLeTong != null ? `${Math.round(row.result.tyLeTong * 100) `` | 78b |
| `cham/LuoiThuong.tsx:840` KetQua | `` s.score === null ? '—' : `${s.score}/${s.total ?? '?'}` `` | 78b |
| `cham/LuoiThuong.tsx:475` LuoiThuong | ` placeholder="—" ` | 78b |
| `cham/MotKyNang.tsx:270` DongFt | ` <span className="text-slate-500">—</span> ` | 78b |
| `cham/MotKyNang.tsx:388` DongThuongMot | ` chuDung ?? '—' ` | 78b |
| `cham/MotKyNang.tsx:337` MotKyNangThuong | ` placeholder="—" ` | 78b |
| `classes/BanGiaoPanel.tsx:589` KetQuaBanGiao | ` kn.v === null ? '—' : <span className={kn.dat === null ? '' : lopKq(mu ` | 78b |
| `classes/BangDiemLopThuong.tsx:270,292,362` BangDiemLopThuong | ` s.lienHe ? <OPhuHuynh l={s.lienHe} /> : '—' ` | 78b |
| `classes/BangHoSoLop.tsx:239` BangHoSoLop | ` <span className="text-faint">—</span> ` | 78b |
| `classes/BangKqdrLopFt.tsx:74,80` BangKqdrLopFt | ` <span className="text-faint">—</span> ` | 78b |
| `classes/ClassCreatePanel.tsx:200` ClassCreatePanel | ` cnDangTai ? '…' : '—' ` | 78b |
| `classes/ClassProgressPanel.tsx:177,217` PhanLichTest | ` tuan ? t('tuần {n}', { n: tuan }) : '—' ` | 78b |
| `classes/CuoiKhoaLop.tsx:601,608,618,785,837,851,901,1060,1061,1182,1287` CuoiKhoaLop | ` <span className="text-faint">—</span> ` | 78b |
| `classes/CuoiKhoaLop.tsx:80` b1 | ` n === null ? '—' : fmtBand(n) ` | 78b |
| `classes/LuoiTienDo.tsx:561` OHoc | ` o.suaBoi ?? o.ghiBoi ?? '—' ` | 78b |
| `classes/PhanTichLopTab.tsx:168` QuaCacMt | ` <span className={NHAT}>—</span> ` | 78b |
| `classes/TabBaoCaoPh.tsx:289` TabBaoCaoPh | ` <option value="">—</option> ` | 78b |
| `classes/TabTongKetLop.tsx:40` Gach | ` <span className="text-slate-500">—</span> ` | 78b |
| `classes/TabTongKetLop.tsx:39` Huong | ` <span className="text-slate-500">—</span> ` | 78b |
| `classes/TabTongKetLop.tsx:166,167` TabTongKetLop | ` d.thiThat?.ovr != null ? <>L {b1(d.thiThat.l)} · R {b1(d.thiThat.r)} · ` | 78b |
| `classes/TabTongKetLop.tsx:27` b1 | ` v === null \|\| v === undefined ? '—' : fmtBand(v) ` | 78b |
| `classes/ThongTinLopPanel.tsx:182,183` PhanLop | ` lop.programmeName ?? lop.programmeCode ?? '—' ` | 78b |
| `classes/TienDoLop.tsx:97,113` TienDoLop | ` c.gv.map((g) => (g === ten ? t('Bạn') : g)).join(', ') \|\| '—' ` | 78b |
| `classes/VietBc.tsx:572` LichSuO | ` d.nguoi ?? '—' ` | 78b |
| `congViec/CaseLo.tsx:200` CaseLo | ` <span className="text-faint">—</span> ` | 78b |
| `congViec/HoTroHocVienTab.tsx:1468` DaBoQua | ` x.boi ?? '—' ` | 78b |
| `congViec/HvCuaToi.tsx:189` DongEm | ` <span className="pr-1 text-faint" aria-hidden>—</span> ` | 78b |
| `congViec/HvCuaToi.tsx:149` NhomLop | ` ma: '—' ` | 78b |
| `congViec/KhoiCasePa.tsx:68,69,81,87` KhoiCasePa | ` <span className="text-faint">—</span> ` | 78b |
| `congViec/OPtGhiDe.tsx:39` OPtGhiDe | ` ten ? <TenGon ten={ten} /> : '—' ` | 78b |
| `congViec/PanelBaoPhNhieu.tsx:229` DongEm | ` <span className="text-dim">—</span> ` | 78b |
| `congViec/PanelNhanTin.tsx:152` BangDoi | ` d.gvCu ?? '—' ` | 78b |
| `congViec/PanelNhanTin.tsx:107` BangEm | ` e.lopMoi?.code ?? '—' ` | 78b |
| `congViec/PanelTraLai.tsx:230` PanelTraLai | ` d.nguoiTra.ten ?? '—' ` | 78b |
| `fasttrack/DongThoiGianLuot.tsx:48` DongThoiGianLuot | ` d.at ? lucNgan(d.at) : '—' ` | 78b |
| `fasttrack/HopNhapDiemHop.tsx:334,405` HopNhapDiem | ` cell.enteredAt ? lucNgan(cell.enteredAt, homNay) : '—' ` | 78b |
| `fasttrack/LuotThuongPage.tsx:381,404,441,444` DongMon | ` s.weekStart ? tuanLich(s.weekStart, homNay) : '—' ` | 78b |
| `fasttrack/LuotThuongPage.tsx:225` LuotThuongPage | ` huy ? '—' : r.result.required === 0 && r.result.daHuy?.length ? t('đã  ` | 78b |
| `fasttrack/ODiemLon.tsx:129,139,188,189,194,226,240` useODiem | ` c.band === null ? '—' : fmtBand(c.band) ` | 78b |
| `fasttrack/PhieuMt.tsx:1010,1045,1047,1050` BangKetQuaLuot | ` <span className="text-slate-500 max-md:hidden">—</span> ` | 78b |
| `fasttrack/PhieuMt.tsx:1121` LopLucTest | `` lop ? <Link to={`/hoc-vien/lop/${lop.id}`} className="link no-underlin `` | 78b |
| `fasttrack/PhieuMt.tsx:379` PhieuMt | ` <span className="text-[26px] font-bold leading-none text-slate-600">—< ` | 78b |
| `giaoVien/HoSoGiaoVienPage.tsx:557` BangKyNang | ` <span className="text-slate-500">—</span> ` | 78b |
| `giaoVien/HoSoGiaoVienPage.tsx:284,295` DaiDungHan | ` cs.loading ? '…' : '—' ` | 78b |
| `giaoVien/HoSoGiaoVienPage.tsx:152` HoSoGiaoVienPage | ` [gv.vai.map((v) => dich(v)).join(' · '), gv.chiNhanh.join(', ')].filte ` | 78b |
| `giaoVien/HoSoGiaoVienPage.tsx:704,705` KhoiBoTro | ` x.soBuoi ? t('buổi {n}/{m}', { n: x.daDay, m: x.soBuoi }) : '—' ` | 78b |
| `giaoVien/HoSoGiaoVienPage.tsx:481` KhoiHocThuat | ` cs.loading ? '…' : '—' ` | 78b |
| `giaoVien/HoSoGiaoVienPage.tsx:419` OTyLe | ` <span className="text-slate-500" title={t('Chưa có dữ liệu')}>—</span> ` | 78b |
| `phanTich/BangVanHanh.tsx:265` BangVanHanh | ` ptChu({ tre: tong.tre, denHan: tong.den }) ?? '—' ` | 78b |
| `phanTich/BangVanHanh.tsx:40` GACH | ` <span className="text-[color:var(--text-faint)]">—</span> ` | 78b |
| `phanTich/BangVanHanh.tsx:208` xuatExcel | ` [t('Chưa có người giữ'), '', ...soNhom(cg.nhom), cg.chuaLam, soX(cg.qu ` | 78b |
| `phanTich/BaoCao.tsx:70,77,168` BaoCao | ` <span className="text-slate-500" title={t('Chưa có dữ liệu')}>—</span> ` | 78b |
| `phanTich/KetQuaThi.tsx:274,277` BangGv | ` g.tb === null ? '—' : fmtBand(g.tb) ` | 78b |
| `phanTich/KetQuaThi.tsx:206` BangKyNang | ` <span className="text-faint">—</span> ` | 78b |
| `phanTich/KetQuaThi.tsx:303,372,377` DanhSach | ` <span className="text-faint">—</span> ` | 78b |
| `phanTich/KetQuaThi.tsx:415` KhoiKetQua | `` mau(x) ? `${pt(x.vuot + x.dat, mau(x))} %` : '—' `` | 78b |
| `phanTich/KetQuaThi.tsx:61` chipMuc | ` <span className="text-faint">—</span> ` | 78b |
| `phanTich/KetQuaThi.tsx:42` oLop | ` lopMa ?? '—' ` | 78b |
| `phanTich/KetQuaThi.tsx:109` xuatExcel | ` x.tb == null ? '—' : { v: x.tb, dang: 'band' } ` | 78b |
| `phanTich/PhanTichGiaoVien.tsx:114` GACH | ` <span className="text-slate-500">—</span> ` | 78b |
| `phanTich/PhanTichGiaoVien.tsx:74,135,149` PhanTichGiaoVien | `` m ? `${Math.round((100 * x.dung) / m)} %` : '—' `` | 78b |
| `phanTich/SapThiSos.tsx:67,72` PanelSapThi | ` r.lop ?? '—' ` | 78b |
| `phanTich/TongHopTestSos.tsx:387` TongHopTestSos | ` kn[0].goiY.indexOf('—') ` | 78b |
| `phanTich/YThucPhoiHop.tsx:127,131,177` YThucPhoiHop | ` x.lop ?? '—' ` | 78b |
| `platform/AccountsAdmin.tsx:380,390` HangTaiKhoan | ` <span className="text-xs text-slate-500">—</span> ` | 78b |
| `platform/BangQuyDoiAdmin.tsx:206` OIdp | ` BANG_IDP[k][n] === null ? '—' : fmtBand(BANG_IDP[k][n]) ` | 78b |
| `platform/CatalogAdmin.tsx:130,131` CatalogAdmin | ` khoa('—') ` | 78b |
| `platform/CatalogAdmin.tsx:404` TruongCt | ` f.mt.at(-1) \|\| '—' ` | 78b |
| `platform/CatalogAdmin.tsx:61` chuMoc | `` [p !== null ? `Progress ${tu(p)}` : null, f !== null ? `Final ${tu(f)} `` | 78b |
| `platform/CatalogAdmin.tsx:50` doDai | ` n !== null ? t('{n} tuần', { n }) : '—' ` | 78b |
| `platform/CauHinhCaseSos.tsx:129` CauHinhCaseSos | ` d.thayDoi.map(chuDoi).join(' · ') \|\| '—' ` | 78b |
| `platform/DaXoaAdmin.tsx:79,90,93,99,100` DaXoaAdmin | ` m.khoiPhucBoi ?? '—' ` | 78b |
| `platform/HanMacDinhAdmin.tsx:28` DONG | ` ai: '—' ` | 78b |
| `platform/MoSuaLichTest.tsx:53` MoSuaLichTest | ` data.nguoi ?? '—' ` | 78b |
| `platform/QuyenTheoVai.tsx:234,235` MaTranChiDoc | ` d.co[v.key]?.includes(q.key) ? t('có') : '—' ` | 78b |
| `platform/cauHinh/BangDanhSach.tsx:128` BangDanhSach | ` p.coDinh(m) ? null : '—' ` | 78b |
| `platform/cauHinh/BangMoc.tsx:161,162` MOC_THUONG | ` caseChu: '—' ` | 78b |
| `platform/cauHinh/BangMoc.tsx:195` MocSosThuong | ` <span className="text-slate-500">—</span> ` | 78b |
| `students/ChuyenLopPanel.tsx:117` SeGiao | ` nguoi ?? '—' ` | 78b |
| `students/ChuyenLopPanel.tsx:72` gopNguoi | ` x ?? '—' ` | 78b |
| `students/DanhSachHvLop.tsx:269` OYThuc | ` !cl ? '—' : (cl.han ?? null) ? <ChipHan loai="xu-ly-vi-pham" han={cl.h ` | 78b |
| `students/DanhSachHvLop.tsx:56` trong | ` <span className="text-faint">—</span> ` | 78b |
| `students/IntakePanel.tsx:538,575` IntakePanel | ` <span className="block text-right text-slate-500">—</span> ` | 78b |
| `students/LuuTruPage.tsx:168,308,309,311,316,344` LuuTruPage | ` s.chiNhanh ?? '—' ` | 78b |
| `students/NganCase.tsx:354,359` SuaTenCase | ` topic ? tenMon(ct, topic) : '—' ` | 78b |
| `students/NganTongKet.tsx:154,165,166,174,176,180,212,224` BangLuot | ` chuW(dauVao) \|\| '—' ` | 78b |
| `students/NganTongKet.tsx:250` MucBuocTiep | ` bt.henLop ?? '—' ` | 78b |
| `students/NganTongKet.tsx:320,350` NganTongKet | ` <div className="text-sm font-semibold text-slate-500">—</div> ` | 78b |
| `students/NganTongKet.tsx:48` b1 | ` v === null \|\| v === undefined ? '—' : fmtBand(v) ` | 78b |
| `students/PanelBuocTiep.tsx:389` PanelMotLoTrinh | ` bt.henLop ?? '—' ` | 78b |
| `students/PanelLoTrinhMoi.tsx:328` PanelLoTrinhMoi | ` <b className="tabular-nums text-slate-100">—</b> ` | 78b |
| `students/PhieuChuyenLop.tsx:7` PhieuChuyenLop | ` x.nguoi ?? '—' ` | 78b |
| `students/StudentDetailPage.tsx:542` HoSoHv | ` lopCu.lopMoi ?? '—' ` | 78b |
| `students/StudentDetailPage.tsx:932` KetQuaThuongO | ` <span className="text-muted">—</span> ` | 78b |
| `students/StudentDetailPage.tsx:846,877,883,901` RatioAttempts | `` s.score !== null ? `${s.score}/${s.total}` : '—' `` | 78b |
| `students/StudentsPage.tsx:898` DaiLop | ` lop.programmeName ? dich(lop.programmeName) : '—' ` | 78b |
| `students/SuaCaLopPanel.tsx:418` SuaCaLopPanel | ` <span className="text-slate-500">—</span> ` | 78b |
| `students/TienDoTrenLop.tsx:175` TienDoTrenLop | ` (bai ? bai.suaBoi ?? bai.ghiBoi : d.ghiBoi) ?? '—' ` | 78b |
| `test/KeHoachTestTab.tsx:223` KeHoachTestTab | ` tq.error ? '—' : '…' ` | 78b |
| `test/keHoach/ChipKyNang.tsx:62,68` ODotGon | ` o.tuan ?? '—' ` | 78b |
| `test/keHoach/ChipKyNang.tsx:112` OTrong | ` <span className="o-kh-khong" title={title}>—</span> ` | 78b |
| `test/keHoach/NganXepHangLoat.tsx:388,401` DongXemTruoc | ` <td className="py-1.5">—</td> ` | 78b |
| `test/keHoach/NganXepLichMt.tsx:442` HangEm | ` <span className="text-slate-500">—</span> ` | 78b |
| `test/keHoach/XepTheoHocVien.tsx:416,422,423,491` BangEm | ` doi.length ? gomTheoTuan(doi, (k) => d.nhap!.kn[k]!.weekStart).map(([t ` | 78b |
| `worklist/LopToiDay.tsx:59` LopChuNhiem | ` <span className="text-slate-500">—</span> ` | 78b |
| `worklist/MeetingPage.tsx:255` MeetingBoard | `` <td key={`pad-${i}`} className="td text-slate-600">—</td> `` | 78b |
| `worklist/MeetingPage.tsx:301` OTaBang | ` <span className="text-slate-500">—</span> ` | 78b |
| `worklist/TongQuanV5.tsx:220` DaiChiSoTvv | ` n="—" ` | 78b |
| `worklist/TongQuanV5.tsx:72,74` PhanTram | ` <span className="text-slate-500">—</span> ` | 78b |
| `worklist/TongQuanVai.tsx:541` PanelDiemAdmin | ` x.classCode ?? '—' ` | 78b |
| `worklist/TongQuanVai.tsx:349,356` TinhHinh | ` <span className="text-dim">—</span> ` | 78b |
| `worklist/TongQuanVai.tsx:618,619` TongQuanCx | ` <span className="text-faint">—</span> ` | 78b |
| `yThuc/BangLan.tsx:107` DsVp | ` <span className="text-slate-500">—</span> ` | 78b |
| `yThuc/BangLan.tsx:156` KhoiLan | ` <span className="text-slate-500">—</span> ` | 78b |
| `yThuc/BangLan.tsx:300` ODaXuLy | ` <span className="text-slate-500" aria-label={t('Chưa xử lý')}>—</span> ` | 78b |
| `yThuc/CaseSosControls.tsx:384` XacNhanPaPanel | ` x.nhom.map((g) => g.label).join(' · ') \|\| '—' ` | 78b |
| `yThuc/ChiTietViPham.tsx:123` ChiTietViPham | ` h.actorName ?? '—' ` | 78b |
| `yThuc/KhoiTuyen.tsx:67` truongThem | ` x.lichHop.doi.tu ? ngayGioHop(x.lichHop.doi.tu) : '—' ` | 78b |
| `yThuc/XacNhanXuLyPanel.tsx:627` CACH | ` bacVuot.length ? t('Lên {nhan} trở lên', { nhan: tenBac(bacVuot[0]) }) ` | 78b |
| `yThuc/XacNhanXuLyPanel.tsx:642` XacNhanXuLyPanel | ` loai ? (loai === 'other' && tenKhac.trim() ? tenKhac.trim() : tenBac(l ` | 78b |
| `yThuc/khoiYThuc.tsx:50,60` CanLamEm | ` <span className="text-slate-500">—</span> ` | 78b |

## 5. Số cạnh tiêu đề (N590): từng chỗ

Mỗi số một viên tròn, chỉ số, không đơn vị: `DauMuc so`, `BadgeMo` hoặc lớp `.so-dem`. Quá hạn: viên đỏ `BadgeTabSo`.

### 5a. Đã đúng ngay sau 78a (dùng thành phần chung)

| Chỗ | Màn | Số nói gì | Nay có màu không |
|---|---|---|---|
| `students/StudentsPage.tsx:625` TrangTheoLop | Danh sách HV, tab | HV mỗi chế độ | không |
| `giaoVien/HoSoGiaoVienPage.tsx:167` HoSoGiaoVienPage | Hồ sơ GV, tab | lớp, việc | đỏ khi có việc quá hạn, `BadgeTabSo` |
| `classes/ClassOverviewPage.tsx:255` ClassOverviewPage | Trang lớp, tab | việc của tab | đỏ khi quá hạn, `BadgeTabSo` |
| `phanTich/BangVanHanh.tsx:391` PanelVanHanh · `phanTich/PanelChuaLam.tsx:107` PanelChuaLam | Phân tích, panel Việc của một người | việc mỗi tab | đỏ ở tab Quá hạn, `BadgeTabSo` |
| `platform/NhacViec.tsx:224` NhacViec · `platform/HopChuong.tsx:225` HopChuong · `students/LuuTruPage.tsx:265` LuuTruPage | Nhắc việc, Chuông, Lưu trữ, tab | mục mỗi tab | theo `BadgeTabSo` nếu có quá hạn |
| `cases/CasePanel.tsx:1448` KetQuaDaGhi | Case | kết quả đã ghi | không |
| `congViec/BinhLuanViec.tsx:329` KhoiBinhLuan | Panel việc | bình luận | không |
| `congViec/PanelBaoPhNhieu.tsx:182` PanelBaoPhNhieu | Báo PH nhiều HV | HV | không |
| `yThuc/XuLyDaXong.tsx:155` XuLyDaXong · `yThuc/GopViPham.tsx:43` GopViPham | Vi phạm | vi phạm; "2/3" khi có trần | không |
| `platform/AccountsAdmin.tsx:203` AccountsAdmin · `platform/DaXoaAdmin.tsx:203` DaXoaAdmin · `platform/NhatKyChung.tsx:142` NhatKyMuc | Quản trị | tài khoản chờ duyệt, mục đã xoá, dòng nhật ký | không |
| `cases/CasePanel.tsx:729,1341` ThanCase · `fasttrack/HopNhapDiem.tsx:69` LichSuO · `fasttrack/PhieuMt.tsx:1170` LichSuGon · `test/keHoach/HopKyNang.tsx:469` HopKyNang · `duyet/LichSuYeuCau.tsx:15` LichSuYeuCau · `worklist/MeetingPage.tsx:410` NganBaoCao | Khối gập Lịch sử, Nhật ký | lần thay đổi | không (`LichSuGap`: "Lịch sử · 3" nay là viên) |
| `congViec/KhungViecChung.tsx:212` NhatKyViec · `congViec/theoDoiViec.tsx:54` useTheoDoiViec · `worklist/MgmtTasksPage.tsx:381` NganViecVanHanh · `yThuc/ClassYThucCard.tsx:488` ClassYThucCard | Nhật ký của panel việc, Lịch sử ở tab Ý thức | dòng nhật ký | không |

### 5b. Còn phải đổi

| Chỗ | Màn | Số nói gì, kiểu nay | Nay có màu không, theo gì | Đổi thành | Phần |
|---|---|---|---|---|---|
| `students/hoSo/CanChuY.tsx:71` CanChuY | Hồ sơ HV, thẻ Công việc | việc cần chú ý; viên đỏ `.hs-chu-y .so` cao 20 | đỏ LUÔN, không theo gì | đỏ chỉ khi có việc quá hạn, còn lại viên nhạt | 78c |
| `classes/CotViecLop.tsx:62` CotViecLop | Trang lớp, cột Công việc | việc; chữ `demKhoi`, "n quá hạn" chữ đỏ | đỏ theo số quá hạn | một viên nhạt, một viên đỏ | 78c |
| `classes/CotViecLop.tsx:119` CotViecLop | Trang lớp, nhóm việc | việc mỗi nhóm; số trơn `.lcv h3 b` | không | viên nhạt | 78c |
| `classes/CuoiKhoaLop.tsx:1382` CuoiKhoaLop | Cuối khoá | HV đã chuyển; "Đã chuyển · 7 HV" | không | viên nhạt | 78c |
| `classes/VietBc.tsx:268` ConTrongBc | Viết Báo cáo PH | HV còn trống; chữ cạnh `h4` | không | viên nhạt | 78c |
| `classes/banGiaoChung.tsx:109` DsEmBanGiao | Bàn giao, cột HV | HV; "HV · 12" | không | viên nhạt | 78c |
| `classes/BangDiemLopThuong.tsx:190` BangDiemLopThuong | Bảng điểm lớp thường | HV bổ trợ; ô vuông | không | viên nhạt | 78c |
| `students/NhomLuuTru.tsx:14` NhomLuuTru | Lưu trữ, đầu nhóm | mục mỗi nhóm; số trơn `.cv-nhom-so` | không | viên nhạt | 78c |
| `students/hoSo/HanhTrinhHv.tsx:61` CacMoc | Hồ sơ HV, Hành trình | sự kiện khác; "Sự kiện khác · 3" | không | viên nhạt | 78c |
| `students/phanCongGv/BangLopPc.tsx:73,79,83` BangLopPc · `students/phanCongGv/TheLopPc.tsx:79,85,88` TheLopPc | Danh sách, Phân công GV, đầu nhóm | lớp; ô vuông `.pc-dem-n` "3 lớp" | không | viên nhạt, chỉ số | 78c |
| `congViec/DanhSachViec.tsx:290` DaiNhom | Công việc, đầu mục (`DaiNhom chip`) | việc, bài; "12 việc" số đậm | đỏ mục Quá hạn, vàng khi sắp hạn, theo `qua` / `gan` | viên nhạt, viên đỏ ở mục Quá hạn; bỏ vàng ở viên (tên mục Hôm nay vẫn vàng) | 78d |
| `congViec/DanhSachViec.tsx:241,248,336,390` DanhSachViec · `congViec/HoTroHocVienTab.tsx:1459` DaBoQua · `congViec/PaDangChay.tsx:100` PaDangChayKhoi · `congViec/TabTheoDoi.tsx:162` DsTheoDoi · `duyet/YeuCauCuaToi.tsx:103` DanhSach | nơi gọi `DaiNhom` | bài, việc, PA, yêu cầu | theo `DaiNhom` | chỉ truyền số, bỏ đơn vị | 78d |
| `congViec/ChamSpeakingMuc.tsx:94` ChamSpeakingMuc | Chấm Speaking, đầu nhóm | việc và "n quá hạn" | đỏ theo số quá hạn | một viên nhạt, một viên đỏ | 78d |
| `congViec/PanelTheoDoiBc.tsx:96` PanelTheoDoiBc | Theo dõi Báo cáo PH | lớp đã đủ; số trơn `.ds-lop-dau .so` | không | viên nhạt | 78d |
| `congViec/CaseLo.tsx:114` CaseLo · `congViec/ViecKhacHv.tsx:22` ViecKhacHv | Case nhiều HV; panel việc | HV; việc khác, "· n" | không | viên nhạt | 78d |
| `congViec/PanelTraLai.tsx:265` PanelTraLai | Trả lại vi phạm, nhãn ô | vi phạm của lần; "· 2/3" | không | viên nhạt | 78d |
| `congViec/PanelXetKyVong.tsx:134` PanelXetKyVong | Xét kỳ vọng | HV mỗi lớp; "PISA 101 · 7 HV" | không | viên nhạt | 78d |
| `cases/CasePanel.tsx:564` ThanCase | Case | phương án; "Phương án · 2" | không | `DauMuc so` | 78d |
| `duyet/DsDuyet.tsx:75` DsDuyet | Chờ duyệt, đầu nhóm | yêu cầu và "n quá hạn" | vàng khi sắp hạn, đỏ khi quá hạn (`.dyc-gan`, `.dyc-qua`) | viên nhạt, viên đỏ; bỏ vàng | 78d |
| `giaoVien/HoSoGiaoVienPage.tsx:380,708` KhoiLop · `worklist/LopToiDay.tsx:71` LopChuNhiem | Hồ sơ GV, Tổng quan | lớp đang dạy, HV đang bổ trợ, lớp tôi dạy; `DemDau` riêng | không | `BadgeMo`, xoá `DemDau` | 78d |
| `phanTich/dungChung.tsx:143` DauThe | Phân tích, tiêu đề bảng (`DauThe dem`) | GV, HV, lớp, chi nhánh; ô vuông "83 GV" | không | viên nhạt, chỉ số | 78d |
| `phanTich/BaoCao.tsx:272` BaoCao · `phanTich/KetQuaThi.tsx:256,323` BangGv · `phanTich/PhanTichGiaoVien.tsx:297` PhanTichGiaoVien · `phanTich/TongHopTestSos.tsx:409` TongHopTestSos · `phanTich/YThucPhoiHop.tsx:242,248` YThucPhoiHop | nơi gọi `DauThe` | như trên | không | truyền số, bỏ đơn vị | 78d |
| `phanTich/BangVanHanh.tsx:269,333` BangVanHanh | Vận hành, tiêu đề và đầu nhóm | người; chữ mờ | không | viên nhạt | 78d |
| `platform/AccountsAdmin.tsx:231,297` AccountsAdmin | Quản trị, Tài khoản | tài khoản, người mỗi nhóm; ô vuông, "· 5 người" | không | viên nhạt | 78d |
| `platform/DaXoaAdmin.tsx:116,131` DaXoaAdmin | Quản trị, Đã xoá | mục mỗi chi nhánh; chữ mờ | không | viên nhạt | 78d |
| `platform/NhacViec.tsx:234` NhacViec | Nhắc việc | việc mỗi mục; số trơn | đỏ, vàng theo `mauSo` | viên đỏ ở mục quá hạn, còn lại viên nhạt | 78d |
| `platform/Header.tsx:290` Header | Tìm chung, đầu nhóm | kết quả; số trơn `.oc-nhom .so` | không | viên nhạt; "8/20" thay "8 / 20" | 78d |
| `test/lichTest/NhomDau.tsx:16` NhomDau · `test/lichTest/KhoiNo.tsx:70` KhoiNo · `test/LichTestTab.tsx:448` LichTestTab | Lịch Test, đầu mục | lớp, bài quá hạn chấm; chữ | đỏ theo `qua` | mỗi số một viên, bài quá hạn viên đỏ | 78d |
| `test/lichTest/KhoiThieuDiem.tsx:94` KhoiThieuDiem | Lịch Test, Thiếu điểm | HV và bài; "· 3 HV · 5 bài" | không | giữ chữ có đơn vị (hai số khác loại cạnh nhau, viên trơn không rõ số nào) | 78d |
| `worklist/TongQuanVai.tsx:134` PanelDsViec | Tổng quan, đầu nhóm | việc mỗi nhóm; chữ | đỏ khi mọi việc quá hạn | viên đỏ / nhạt, chỉ số | 78d |
| `yThuc/ClassYThucCard.tsx:447,448` ClassYThucCard | Trang lớp, tab Ý thức, đầu nhóm | lượt; chữ | không | viên nhạt | 78d |
| `yThuc/TepTuViPham.tsx:17` TepTuViPham | Vi phạm, nhãn tệp | tệp; "Từ vi phạm · 2" | không | viên nhạt | 78d |

Không phải số cạnh tiêu đề, giữ nguyên: số trong nút ("Thêm · 3", "Bàn giao · 4/7 HV"), trong ô lọc và cột mục bên trái, trong tên panel ("… · 7 HV"), "Chọn tất cả · n", "Bộ lọc hiện tại · n", số trong câu.

## 6. Phần trăm và tỉ số (N590): màu từng chỗ

Dạng: "57 % · 4/7" (`SoTiLe`, `TyLe`). Màu do nơi gọi truyền `muc`. Điểm lớp thường: `mucDiemThuong(tyLe, nguong, mocNguong)`, hoặc `mucTuDai(dai, nguong)` khi máy chủ đã trả `dai` (phải kèm ngưỡng: lớp ngưỡng 0 có dải luôn là `dat` mà không được tô). Tiến độ việc: `mucTienDo(xong, tong, quaHan)`.
Trong ô điểm: `ODiem muc=…`, dấu ✓ ✗ vẫn theo `kq`. Lớp chỉ ghi điểm (ngưỡng 0) không có mốc nên không tô.

### 6a. TÔ: điểm HV lớp thường

Mốc: "Đạt từ" của lớp (`nguong`, `passThreshold`) và "Học lại dưới" của bản cấu hình lúc tạo lượt (`mocNguong`).

| Chỗ | Màn | Con số nói gì | Nay có màu không, theo gì | Lấy ngưỡng ở đâu | Phần |
|---|---|---|---|---|---|
| `cham/LuoiThuong.tsx:645,756` DongThuong | Nhập điểm lớp thường | % cả bài Checkpoint | hai màu xanh dương / đỏ, theo `row.chip.dat` | `passThreshold` có sẵn; `mocNguong` máy chủ có tính (`evaluateRegular`), khai thêm kiểu hoặc gửi kèm | 78b |
| `cham/LuoiThuong.tsx:854,878` KetQua | Nhập điểm, cột Kết quả | % cả bài Final | theo nhãn Đạt / Chưa đạt (`tone`) | như trên | 78b |
| `classes/BangDiemLopThuong.tsx:449` OBaiTest | Trang lớp, Bảng điểm | điểm một bài "140/200 70%" | không | `LuotThuong` đã có `nguong`, `mocNguong` từ máy chủ, chỉ khai thêm kiểu | 78b |
| `classes/BangDiemLopThuong.tsx:677` OPhanTram | Trang lớp, phần mở rộng | % một mốc | không | như trên | 78b |
| `classes/BangDiemLopThuong.tsx:710` ODiemThuong | Trang lớp | điểm một môn "14/20" | xanh dương / đỏ theo `outcome` | như trên, `tyLe` = điểm / tổng của môn | 78b |
| `classes/BangKqdrLopFt.tsx:81` BangKqdrLopFt | Trang lớp, Kết quả đầu ra | % Final của HV | xanh dương / đỏ theo `finalDat` | máy chủ thêm `nguong`, `mocNguong` | 78b |
| `classes/CuoiKhoaLop.tsx:590,623,1266` CuoiKhoaLop | Cuối khoá | % Final của HV | ✓ ✗ hai màu theo `datFinalMon` | `diem.nguong` có sẵn; thêm `mocNguong` | 78b |
| `classes/CuoiKhoaLop.tsx:625` CuoiKhoaLop | Cuối khoá, hộp điểm | điểm từng môn "14/20" hoặc % | hai màu theo `datFinalMon` | như trên | 78b |
| `classes/TabTongKetLop.tsx:49` Cuoi | Trang lớp, Tổng kết | % Final | chip xanh / đỏ theo `toneDai` | `dai` có sẵn: `mucTuDai`; máy chủ gửi thêm `nguong` | 78b |
| `fasttrack/LuotThuongPage.tsx:224` LuotThuongPage | Phiếu bài lớp thường | % cả bài | đỏ khi có môn chưa đạt (`failedCount`) | `d.passThreshold` có sẵn; ✗ giữ, màu theo % | 78b |
| `fasttrack/ScoreEntry.tsx:440,710` DongDatPhanTram | Nhập điểm một môn | % và điểm môn | đỏ khi `ketQua = fail` | ô nhận thêm `muc` từ lưới | 78b |
| `students/NganTongKet.tsx:92,344` nhanLuot | Hồ sơ HV, Tổng kết | % Final | chip theo số môn đạt; số lớn không màu | `kq.dai` có sẵn: `mucTuDai`; máy chủ gửi thêm `nguong`, dòng 92 thêm `dai` | 78b |
| `students/CotCaseHv.tsx:36` diemCase | Danh sách, cột Case | % các bài gần nhất | đỏ ở phần thiếu | thêm `nguong` theo lượt | 78b |
| `students/HangLichThi.tsx:301` VungMo | Danh sách, Lịch thi | % môn của bài gần nhất | đỏ khi `m.dat === false` | thêm `nguong` theo lượt | 78b |
| `students/MoRongSos.tsx:84` MoRongSos | Danh sách, Đang SOS | điểm môn "14/20" | xanh dương / đỏ theo `o.kq` | thêm `nguong` theo lượt | 78b |
| `students/StudentDetailPage.tsx:846` RatioAttempts | Hồ sơ HV, bảng bài lớp thường | điểm môn "14/20" | theo `outcome` | lượt có `nguongDat` | 78b |
| `students/hoSo/oDiem.tsx:24` pt · `students/hoSo/DuongToiTarget.tsx:31,111` pt · `students/hoSo/HanhTrinhHv.tsx:84` HanhTrinhHv · `students/hoSo/DiemKyNang.tsx:27` chuBai | Hồ sơ HV, thẻ Điểm, Đường tới mục tiêu, Hành trình | % của chu kỳ lớp thường, điểm từng bài | đỏ khi dưới mức của lớp (`p.kq`) | `nguongDat` của lượt có sẵn; chỉ tô khi `cy.ratio` | 78b |

Bảng điểm và lưới nhập điểm: màu đạt nay là xanh dương (`text-kq-bang`), theo N590 đổi thành xanh lá (`text-ok`) ở lớp thường. Lớp Fast Track giữ nguyên ba màu so với kỳ vọng.

### 6b. TÔ: tiến độ việc

Đủ = xanh, qua hạn chưa đủ = đỏ, còn hạn = màu thường.

| Chỗ | Màn | Con số nói gì | Nay có màu không, theo gì | Hạn lấy ở đâu | Phần |
|---|---|---|---|---|---|
| `classes/TabBaoCaoPh.tsx:472` ThePhanBc | Trang lớp, Báo cáo PH, từng phần | HV đã viết "5/12" | xanh khi đủ | `data.dot.han` | 78c |
| `classes/TabBaoCaoPh.tsx:764` PanelVietBc | Viết Báo cáo PH, đầu panel | "còn 7 / 12 HV" | không | hạn của việc; đổi thành đã viết "5/12" | 78c |
| `classes/TabBaoCaoPh.tsx:779` PanelVietBc | Viết xong một phần | HV đã viết | không | như trên | 78c |
| `classes/CuoiKhoaLop.tsx:1360` CuoiKhoaLop | Cuối khoá, chân bảng | HV đã chốt | xanh dương + ✓ khi đủ | `moc.hanChot`; đổi `text-kq-bang` thành xanh lá | 78c |
| `classes/CuoiKhoaLop.tsx:1462,1481` CuoiKhoaLop | Cuối khoá, đầu panel | HV đã chốt | không | `moc.hanChot` | 78c |
| `classes/DaiChuyenLop.tsx:55` DaiLopChuyen | Trang lớp, dải Chốt lộ trình | HV đã chốt | không; cả dải đỏ khi `lt.do` | `lt.hanChot` | 78c |
| `classes/DaiChuyenLop.tsx:61,66,72` DaiLopChuyen | Trang lớp, dải bàn giao | HV đã xác nhận | không | `hanGvcn`; dòng 72 đã chuyển xong, không còn hạn: chỉ xanh khi đủ | 78c |
| `classes/DaiChuyenLop.tsx:79` DaiLopChuyen | Trang lớp, dải bàn giao từng môn | HV đã ghi | không | `m.han` | 78c |
| `classes/DaiChuyenLop.tsx:96,107` DaiLopChuyen | Trang lớp nhận HV | HV đã xác nhận bàn giao | không | máy chủ chưa trả hạn: chỉ xanh khi đủ | 78c |
| `classes/DaiChuyenLop.tsx:147` DaiDoiGv | Trang lớp, dòng bàn giao GV | HV đủ góp ý | không | `b.han` | 78c |
| `classes/BanGiaoPanel.tsx:383,412,723` MasterDetail | Panel Bàn giao | HV đã xác nhận, đã ghi | không | `hanGvcn`, `hanGvbm`; bản đọc lại (412): chỉ xanh khi đủ | 78c |
| `classes/BanGiaoGvPanel.tsx:150,167` Phieu | Panel bàn giao GV | HV đủ góp ý | dòng "✓ Đủ" chữ `done` | hạn của phiếu (`quaHan` có sẵn) | 78c |
| `congViec/PanelTheoDoiBc.tsx:86` PanelTheoDoiBc | Theo dõi Báo cáo PH | lớp đã đủ, "Đủ 7 / 7 lớp" | xanh (`.bao-xong`) | đã đủ: xanh | 78d |
| `congViec/PanelTheoDoiBc.tsx:90` PanelTheoDoiBc | Theo dõi Báo cáo PH | lớp còn THIẾU "3 / 7 lớp" | không | hạn của đợt; số ngược chiều: qua hạn thì đỏ, còn hạn thì thường, không bao giờ xanh | 78d |
| `congViec/PanelTheoDoiBc.tsx:161,221,241,251` DongLop | Theo dõi Báo cáo PH, từng lớp, từng phần | phần đã đủ | xanh ở 251 khi đủ (`.dem.tot`) | `l.han`, `p.han` | 78d |
| `congViec/DanhSachViec.tsx:685` DongA | Công việc, cột HV của việc Báo cáo PH | HV đã viết "5/12 HV" | không | hạn của việc; nằm trong mục Quá hạn đã đỏ sẵn thì vẫn dùng cùng hàm | 78d |

### 6c. TÔ như đang có: Phân tích lớp

| Chỗ | Màn | Con số nói gì | Nay có màu không, theo gì | Đổi gì | Phần |
|---|---|---|---|---|---|
| `classes/PhanTichLopTab.tsx:171,174` QuaCacMt | Trang lớp, Phân tích, Qua các bài | HV đạt "3/12" | đỏ + ✗ khi dưới một nửa (`kem = dat * 2 < tong`) | giữ nguyên | không |
| `classes/PhanTichLopTab.tsx:59` BaOTraLoi | Trang lớp, Phân tích, dải số | HV dưới kỳ vọng "7 / 12" | không | chỉ đổi cách viết "7/12"; đếm số KHÔNG đạt nên không áp mốc một nửa | 78b |
| `classes/PhanTichLopTab.tsx:90` BangKyNangLop | Bảng kỹ năng | HV dưới kỳ vọng | đỏ khi có HV dưới kỳ vọng | giữ màu; viết "7/12 HV" | 78b |
| `classes/PhanTichLopTab.tsx:61,93` BaOTraLoi | Bảng kỹ năng, phương án | HV tăng điểm "3/5" | xanh khi có HV tăng | giữ | 78b |

### 6d. KHÔNG tô

| Chỗ | Màn | Con số nói gì | Nay có màu không, theo gì | Vì sao không tô |
|---|---|---|---|---|
| `giaoVien/HoSoGiaoVienPage.tsx:315,423,425,497` ChipBanGiaoLop | Hồ sơ GV | bàn giao, tỉ lệ đạt, PA hiệu quả của một GV | không | số của từng GV |
| `phanTich/PhanTichGiaoVien.tsx:74,137,153,155,286,287` PhanTichGiaoVien | Phân tích, Giáo viên | đúng hạn, đạt, chấm Test của GV | không | số của từng GV |
| `phanTich/KetQuaThi.tsx:228` oPct | Phân tích, Kết quả thi, Theo GV | % vượt, đạt, dưới theo GV | chữ nhạt, số chính theo mức kết quả | số của từng GV; màu đang có là màu nghĩa của cột |
| `phanTich/BangVanHanh.tsx:142,266` BangVanHanh | Phân tích, Vận hành | % làm muộn "12 % 3/25" của một người | không | số của từng người; chỉ đổi thành "12 % · 3/25" |
| `phanTich/KetQuaThi.tsx:202,415,416,444` BangKyNang | Phân tích, Kết quả thi | % đạt Target, từng mức | màu nghĩa của mức (`MAU_MUC`) | chỉ để xem; band theo Target |
| `phanTich/BaoCao.tsx:71,74,75,96,98,108,125,302` BaoCao | Phân tích, Báo cáo | đạt MT, tiến bộ, đạt Test | không; cột tăng / giảm có màu nghĩa | chỉ để xem |
| `phanTich/KyNangPhuongAn.tsx:62,85,89,91` KyNangPhuongAn | Phân tích, Kỹ năng và phương án | HV tăng điểm sau PA, dưới kỳ vọng | không | chỉ để xem; viết "57 % · 4/7" |
| `phanTich/TongHopTestSos.tsx:355` TongHopTestSos · `phanTich/YThucPhoiHop.tsx:225` YThucPhoiHop | Phân tích, Tổng hợp | tỉ lệ từng mức, HV có vi phạm | không | chỉ để xem |
| `worklist/TongQuanV5.tsx:76,104` PhanTram · `worklist/TongQuanVai.tsx:348,355` TinhHinh | Tổng quan | đạt MT, đạt Target, đúng hạn | không | chỉ để xem |
| `classes/DauTrangLop.tsx:308` DauTrangLop | Trang lớp, đầu trang | HV đạt MT hoặc Test gần nhất | không | chỉ để xem; không có mốc riêng |
| `fasttrack/PhieuMt.tsx:228` PhieuMt · `cham/MotKyNang.tsx:87,328` HangChip · `test/lichTest/HangLop.tsx:38` TienDo · `classes/TienDoLop.tsx:97` TienDoLop | Nhập điểm, Lịch Test, Tiến độ | số đã nhập / tổng, thứ tự HV | `MotKyNang` theo mục chọn | tiến độ nhập, không nằm trong ba việc của N590 |
| `congViec/PanelBaoPhNhieu.tsx:115,171` PanelBaoPhNhieu · `congViec/PanelNhapDiemTuan.tsx:58` chanTraiCham · `congViec/CaseLo.tsx:188` CaseLo | Panel việc nhiều HV | HV đã xong, còn lại | xanh khi đủ (`.lo-tien.du`) | giữ như đang có, ngoài ba việc của N590 |
| `students/DanhSachHvLop.tsx:514` BangSosGon · `students/NganCase.tsx:274` ThanNganCase · `yThuc/KhoiTuyen.tsx:136,248` tienSos · `yThuc/KhoiChonBuoc.tsx:133,215` KhoiChonBuoc · `congViec/TabTheoDoi.tsx:189` chuDong | Danh sách, Case, Tuyến | bước phối hợp đã xong | cột PH xanh khi đủ | giữ như đang có, ngoài ba việc của N590 |
| `students/NganTongKet.tsx:95` nhanLuot · `classes/TabTongKetLop.tsx:44` Giua | Tổng kết | môn đạt "3/4" | chip theo có môn trượt hay không | số môn, không phải điểm; giữ |
| `students/KetLuanKhoa.tsx:252,253,299` MiniTestDaGhi · `classes/BangDiemLopThuong.tsx:663` KetQuaPaO | Mini Test | % Mini Test | đạt / chưa đạt theo `nguongMiniTest` | có ngưỡng riêng của Mini Test, "Học lại dưới" không áp: giữ hai màu |
| `classes/BangDiemLopThuong.tsx:448` OBaiTest | Trang lớp, Bảng điểm | "2/4 môn", bài chưa đủ điểm | không | chưa đủ điểm thì chưa xét |
| `classes/BangDiemLopThuong.tsx:520,595` MoRongThuong · `fasttrack/LuotThuongPage.tsx:209` LuotThuongPage · `platform/KyVongNguongAdmin.tsx:18,48` pt · `platform/CatalogAdmin.tsx:131` CatalogAdmin | Bảng điểm, Quản trị | chính cái ngưỡng "70 %" | không | là mốc, không phải kết quả |
| `fasttrack/HopNhapDiemHop.tsx:805` HopNhanXetThuong · `cases/TaiCho.tsx:197` OGoTuLuu · `cases/DoiPa.tsx:24` useDoiPa | Ô nhập chữ | số ký tự / tối đa | đỏ khi quá, theo giới hạn chữ | không phải tiến độ |
| `yThuc/HopLanDangDo.tsx:58` HopLanDangDo · `yThuc/GopViPham.tsx:43` GopViPham · `cases/CasePanel.tsx:566` ThanCase · `platform/QuyenTheoVai.tsx:172` QuyenTheoVai · `platform/cauHinh/BangMoc.tsx:71` KhungO · `platform/AccountsAdmin.tsx:242` AccountsAdmin · `test/keHoach/NganXepHangLoat.tsx:248` NganXepHangLoat · `students/NganXuatDs.tsx:144` NganXuatDs | Bộ chọn, bộ lọc | đã chọn / tối đa, đang lọc / tổng | không | đếm lựa chọn |
| `students/SuaCaLopPanel.tsx:272` SuaCaLopPanel · `students/XemTruocHangLoatPanel.tsx:125` XemTruocHangLoatPanel · `classes/CuoiKhoaLop.tsx:953,1373` CuoiKhoaLop · `classes/TabBaoCaoPh.tsx:589` chuDangXuat · `yThuc/RecordViolationPanel.tsx:315` RecordViolationPanel | Đang lưu, đang tải | "Đang lưu 3/12…" | không | chữ chạy vài giây |
| `students/DanhSachHvLop.tsx:223,429` DaiEm · `students/GocPhanCongGv.tsx:328` GocPhanCongGv · `students/StudentDetailPage.tsx:426` HoSoHv · `giaoVien/HoSoGiaoVienPage.tsx:704` KhoiBoTro | Lộ trình | "MT 3/8", tuần 5/10, buổi 2/6 | không | vị trí trong lộ trình |

Chuỗi do `shared/domain` và `server` ghép ("70% · 3/4 môn đạt", tên chuông, lý do việc): chỉ là chữ, không tô; cách viết đổi theo mục 4. Màu ở nơi vẽ theo bảng trên.
