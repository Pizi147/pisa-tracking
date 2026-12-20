# PR-85 · Một cặp nhãn trạng thái, bỏ "còn n ngày", sáu khung unslop (N292), "Chờ GVCN sửa" (N295 ⑭)

Nền soát: `0d157c27c` (PR-81). Số dòng phải soát lại khi bắt đầu (thứ tự merge: mục 6). Opus 5.5 · high (B: Sonnet 5.5 · high). Bấm thử mức ① ĐỦ.
Luật: N292 (thay N247 ②), N293 (khuôn panel, PR-C), N295 ⑭, N113, N98, N251, N148 · K4, K6, K8, K9, K11, K13, K18. Mockup đã duyệt: `docs/anh/unslop-20-12/de-xuat.html`.
Đường dẫn: `cv/` = `web/src/modules/congViec/`, `yt/` = `web/src/modules/yThuc/`.

## 1. Cặp nhãn: một thành phần chung
Tệp mới `web/src/ui/TrangThaiViec.tsx`: xong = ✓ trong vòng xanh đặc + "Hoàn thành"; chưa = vòng rỗng + "Chưa hoàn thành", chữ và viền trung tính. Có `onClick` là nút (giữ `aria-pressed`, tên đọc màn cố định "Hoàn thành"), không có là nhãn tĩnh. CSS `index.css:2589–2604`: bỏ hai dòng tô xanh lúc chưa bấm (2593–2594).

| Loại việc · chỗ hiện | Trạng thái | Nhãn hiện tại | Nhãn sau | Tệp:dòng |
|---|---|---|---|---|
| Việc giao tay, bàn giao, SOS, Chuyển lớp (khối chung), bấm được | chưa / xong | ○ Hoàn thành (xanh) / ✓ Hoàn thành | Chưa hoàn thành / Hoàn thành | `cv/KhoiGiaoViec.tsx:369–374` |
| Như trên, chỉ xem | chưa / xong | đã đúng cặp | giữ chữ, dùng thành phần chung | `cv/KhoiGiaoViec.tsx:377–379` |
| Trao đổi với PH (việc lẻ, dòng HV trong nhóm) | chưa / xong | Chưa báo / Đã báo PH | cặp chung | `cv/KhoiEmBaoPh.tsx:170, 176` |
| Trao đổi với PH, chân panel nhóm | xong | ✓ Đã báo PH | ✓ Hoàn thành | `cv/PanelBaoPhTvv.tsx:298` |
| Meeting: dòng Trao đổi với PH | chưa / xong | Chưa xong / Đã báo PH | cặp chung | `cv/PanelMeeting.tsx:153` |
| Meeting: từng phần | chưa / xong | Chưa xong / Hoàn thành | cặp chung | `cv/PanelMeeting.tsx:260` |
| Vi phạm, chỉ ghi nhận | xong | ✓ Hoàn thành (vẽ riêng) | cùng chữ, dùng thành phần chung | `yt/XacNhanXuLyPanel.tsx:468–469` |
| Việc chính SOS | xong | Hoàn thành (chữ thường) | thành phần chung; "Còn n việc con", "Thay bởi MTn" giữ | `yt/KhoiViecChinh.tsx:36` |
| Nhãn máy chủ, Trao đổi với PH | chưa / xong | Chưa báo / Đã báo PH | cặp chung | `server/src/worklist/giaoViec.ts:2411, 2703` · `server/src/yThuc/baoPhTvv.ts:960, 1049–1109` |
| Nhãn máy chủ, Nhận thông tin | chưa / xong | Chưa xác nhận / Đã xác nhận | cặp chung | `giaoViec.ts:2393, 2697` |
| Nhãn máy chủ, phối hợp, meeting, việc giao | chưa / xong | Chưa làm, Chưa xong / Xong | cặp chung | `giaoViec.ts:2429, 2454, 2664, 2686, 2708, 2724` |
| Mọi loại | bỏ, đóng, dừng, rút, huỷ họp, có nháp, chưa liên hệ được · lần n | như cũ | **giữ** (không thuộc cặp) | — |
| Vi phạm / lần xử lý bị trả lại, Trao đổi với PH đang dừng | chờ sửa | Chờ GV sửa | **Chờ GVCN sửa** khi người phải sửa là GVCN; còn lại giữ | mục 1b |

Giữ nguyên: chữ của hành động và kết quả ("Ghi báo PH", toast "Đã báo PH · n HV", nhật ký, bước tuyến `chiTiet`), bộ đếm "n/N đã báo" của nhóm.
Ngoài panel việc cũng giữ (Q3): bảng Ý thức, hộp Ý thức ở Học viên & Lớp (`DanhSachHvLop.tsx:269`), `nhanTrangThaiBaoPh` (`baoPhTvv.ts:573`, bảng Ý thức dùng chung qua `board.ts:366`). `OBaoPh` (`BangLan.tsx:200`) không còn nơi dùng: không sửa. `statusLabel` nào không hiện trên màn thì soát lại lúc code và để nguyên.

## 1b. "Chờ GV sửa" → "Chờ GVCN sửa" (N295 ⑭)
- **Luật:** người phải sửa = `COALESCE(phu_trach_id, nguoi_nhan)` của yêu cầu trả lại. Trùng GVCN hiện tại của HV → "Chờ GVCN sửa" (cả lần xử lý; vi phạm lẻ do chính GVCN ghi hoặc đã về GVCN vì GV ghi nghỉ). Còn lại → "Chờ GV sửa". Một hàm `nhanChoSua` thay hằng `CHO_GV_SUA` (`baoPhTvv.ts:49`); không chỉ nhìn "cả lần / lẻ" vì người sửa đổi được.
- **Máy chủ:** `giaoViec.ts:2411, 2420, 2703, 2720` · `baoPhTvv.ts:634, 1109` · `board.ts:366` · bước tuyến `tuyen.ts:233` · câu báo lỗi `traLai.ts:207`. Đọc GVCN ngay trong câu SQL đang có, không thêm câu; `TraLaiMo` (`traLai.ts:501–511`) thêm cờ người sửa là GVCN.
- **Web:** thẻ `TheChoGv` (`yt/TraLai.tsx:62`, dùng ở `:264`, `cv/DanhSachViec.tsx:766`, `cv/PanelBaoPhTvv.tsx:256`) và dải `DaiChoGvSua` (`:138`, dùng cả ở `yt/ChiTietViPham.tsx:117`) đang tự ghi chữ cứng → nhận chữ / cờ từ máy chủ. Câu chung không chỉ một người (`HanMacDinhAdmin.tsx:30`, `PanelBaoPhTvv.tsx:516`) → "chờ sửa". Chữ Anh: "Waiting for homeroom teacher".
- **Soát lúc code:** `PanelBaoPhTvv.tsx:516` ghi "hạn mới 5 ngày" trong khi `NGAY_HOAN_VIEC_CON` = 3 → sửa cùng dòng. PR-87 (N295 ⑫) đổi lúc việc sang GVCN mới: nhãn theo người đang giữ; GVCN cũ còn giữ việc thì vẫn phải ra "Chờ GVCN sửa".

## 2. Bỏ "còn n ngày": hạn = ngày + màu
| Chỗ | Nay | Sau |
|---|---|---|
| `cv/PanelTheoDoiBc.tsx:91` | quá n ngày / còn n ngày / hôm nay | ngày, vàng khi gần, đỏ ⚠ khi quá |
| `shared/domain/display.ts:436` (dùng ở `TheYeuCau.tsx:248`) | "hạn {ngày} · còn n ngày" | "hạn {ngày}"; "hôm nay" giữ |
| `web/src/modules/duyet/DemNguocYThuc.tsx:15` | "Còn n ngày" + 5 vạch | "Hạn {ngày}" vàng / đỏ; giữ 5 vạch và "Hết hạn: giữ quyết định GVCN" |
| `shared/domain/quyCheVanHanh.ts:120` | "Còn n ngày · hết hạn máy chốt theo GVCN" | "Hạn {ngày} · hết hạn máy chốt theo GVCN" |
| `shared/domain/lichThiOv15f.ts:63` | "18/11/26 · còn 3 ngày" | "18/11/26"; "hôm nay" giữ |
| `web/src/modules/phanTich/BangVanHanh.tsx:345–347` | "còn n ngày" | "Chưa tới hạn", vàng khi ≤ 2 ngày (cột Hạn đã có ngày) |
| `shared/domain/chamDiem.ts:119` (`HopNhapDiem.tsx:165`) | "Còn n ngày để sửa" | "Sửa được tới {ngày dd/mm/yy}" (Q2) |
| Chữ Anh: `shared/i18n/en/b.ts:831, 1003`, `tinhHinhUi.ts:52` | "… days left" | xoá khoá mồ côi, thêm khoá mới |

## 3. Sáu khung → thành phần → tệp
1. **Bảng HV của lớp:** `classes/BangHoSoLop.tsx:611–620` (`OLichThi`, riêng của bảng này): dự kiến chỉ "03/2027" không chip; đã chốt ghi đủ ngày. Nút ⋯ ở `:214` và `BangDiemLopThuong.tsx:341` dùng lớp `ba-cham` có sẵn (không khung, luôn thấy). Tiêu đề "Học viên" thẳng tên: chỉnh đệm ô tiêu đề cột `ten`. Không đụng `ChipLichThi` nên trang Học viên & Lớp giữ nguyên.
2. **Dòng Báo cáo PH ở Công việc:** `truongDongBc` (`server/src/classes/theoDoiBcPh.ts:27–37`) + `cv/DanhSachViec.tsx:738, 764`. Một lớp: cột Lớp = mã lớp, Chi tiết "Thiếu a / b phần", đếm từ `d.lop[0].phan` đã có trong bộ nhớ. Nhiều lớp, thiếu cả: "13 lớp" + ba mã + "+10". Nhiều lớp, thiếu một phần: giữ "5 lớp thiếu" trước tên, vì lúc đó không lặp. Tin chuông (`:123–135`) giữ nguyên.
3. **Panel Báo cáo PH của Admin:** `cv/PanelTheoDoiBc.tsx:67–72, 88–107`: bỏ dòng "0 / 1 lớp đủ" + vạch; tiêu đề nhóm "Thiếu 1 / 1 lớp"; bỏ "quá / còn n ngày". Giữ "Tự xong khi đủ n lớp", nhóm Đủ, bấm lớp mở chi tiết, "‹" về đúng chỗ cuộn.
4. **Panel Chuyển lớp:** bỏ câu "GVCN … bàn giao, hạn hết …" (`students/ChuyenLopPanel.tsx:316–320`); giữ "Chuyển n · Bỏ qua m" của bản nhiều HV (512–516). Nút lồi 8 px vì chân đệm phải 12, thân 20: sửa một chỗ `ui/KhungPanel.tsx:618` (`pr-3` → `pr-5`), mọi panel cùng thẳng mép.
5. **Panel việc:** mục 1, cộng Mô tả bỏ câu đầu lặp tiêu đề và dòng "Lớp mới": `cv/KhoiEmBaoPh.tsx:187–212`. Chỉ bỏ ở cách vẽ của việc lẻ; nhóm nhiều HV vẫn cần câu đầu để phân biệt từng HV. Nguồn chữ `routes/index.ts:1981–1990`, `phoiHop.ts:1215, 1240` giữ.
6. **Final Test ở hồ sơ HV:** `students/KetLuanKhoa.tsx:81–108`: bốn ô có nhãn Final Test (% + "Pass" badge tròn) · Kỹ năng · Kỳ vọng · Lớp. Không đổi hàm `chuHopKetLuan` (máy chủ và sáu tệp kiểm đang dùng).

## 4. Thao tác TRƯỚC → SAU (không mất thao tác nào)
| Thao tác | Trước | Sau |
|---|---|---|
| Bấm nút trạng thái để Hoàn thành, bấm lại để mở lại, Hoàn tác | có | có, cùng điều kiện và cùng câu nhắc khi thiếu Kết quả |
| Dấu ○ / ✓ ở từng HV trong nhóm | có | có |
| ⋯ dòng HV (mọi mục), bấm tên, bấm điểm | có | có, ⋯ chỉ mất khung |
| Bấm dòng Báo cáo PH mở panel; bấm lớp; "‹" quay lại | có | có |
| Huỷ thay đổi · Quyết định chuyển lớp | có | có, chỉ thẳng mép |
| Final Test: Đạt, Không đạt, "Cuối khoá ›" | có | có |

## 5. Phép kiểm
- Tệp mới `server/src/tests/prNhanTrangThai.tests.ts`: ① quét web, shared, server: 0 chuỗi "còn {n} ngày" và bản Anh; ② lớp `nut-ht` chỉ có trong `TrangThaiViec.tsx` + CSS, và không còn "Chưa báo" / "Chưa xong" ở ô trạng thái; ③ `truongDongBc` với một lớp, nhiều lớp thiếu cả, nhiều lớp thiếu một phần, đủ hết; ④ N295 ⑭: cả lần → GVCN, lẻ do GVBM ghi → GV, lẻ do GVCN ghi → GVCN, đổi người phụ trách → nhãn đổi theo; cùng chữ ở Công việc, panel, bảng Ý thức, tuyến.
- Sửa phép kiểm cũ theo luật mới: `prN234:110`, `prDuyet:46–49`, `prLtSv:33`, `chamDiem:99–103`, `prSvYtTvv:82, 201`, `prUiCvTvv:93`; cho 1b: `prTraLai:213, 215, 512`, `prTuyen0:154`, mã băm `/my-work` ở `tocDo.run.ts`.
- Bấm thử ①: ma trận loại việc × trạng thái × vai (GV, GVCN, TVV, Head, GĐCN, CX, BPXL, Admin, QT), rồi `nguoi-dung-bam-thu`; ảnh cả màn 1440 / 1280, tối. `khop-khac.md` có bảng nhãn TRƯỚC / SAU; hướng dẫn `shared/huongDan/` soát các câu tả nhãn.
- **Tốc độ + compute:** 0 request, 0 câu SQL thêm; không migrate, không API mới. Mục 1b thêm một ô đọc GVCN trong câu `/my-work` sẵn có: đo trước / sau.

## 6. Trùng tệp
| PR | Tệp trùng |
|---|---|
| 75 | giaoViec, baoPhTvv, routes/index, en/b, DanhSachViec, KhoiEmBaoPh, KhoiGiaoViec, PanelBaoPhTvv |
| 78 (#3215) | giaoViec, baoPhTvv, index.css, KhoiGiaoViec, PanelMeeting |
| 82 | giaoViec, baoPhTvv, phoiHop, KhoiGiaoViec |
| 84 | giaoViec, baoPhTvv, routes/index; có thể thêm ChuyenLopPanel |
| 76, 79, D (mới có kế hoạch, chưa code) | 76: giaoViec, baoPhTvv, KhoiGiaoViec, XacNhanXuLyPanel, TheYeuCau · 79: giaoViec, KhoiGiaoViec, PanelMeeting, PanelBaoPhTvv · D: không trùng |

**Thứ tự PTA chốt 20/12:** 75 / 78 / 82 / 84 và 76 → PR-79 → PR-C (khuôn panel N293) → PR-85. Khi PTA nhắn bắt đầu: rebase `origin/main`, bỏ phần PR-C đã làm, gửi PTA chỗ thay đổi rồi mới code. Mục 1b còn trùng `traLai.ts`, `tuyen.ts`, `board.ts` với PR-87.

## 7. PTA đã chốt (20/12)
- **Q1** "Quá hạn n ngày" ở khoảng mười chỗ khác: **giữ**, N292 chỉ cấm "còn n ngày". PR này chỉ bỏ ở panel Báo cáo PH theo khung 3.
- **Q2** "Còn n ngày để sửa" ở hộp nhập điểm: **đổi** thành "Sửa được tới {ngày dd/mm/yy}".
- **Q3** "đã / chưa báo PH" ở bảng Ý thức: **giữ**, chỉ đổi ô trạng thái trong panel việc. PTA sẽ nêu cho chủ SP; có ý khác thì PTA nhắn.
- **Q4** Bước tuyến "Xong / Đang làm": **giữ**.
