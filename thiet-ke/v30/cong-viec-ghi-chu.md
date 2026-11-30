# v30 · Công việc + toàn bộ panel việc — ghi chú mockup

Đề bài: `docs/superpowers/specs/2026-11-30-overhaul-cong-viec/01-prompt-ui-fable.md`. Model: Fable 5.2 · high. Skill: impeccable (`shape`, `critique`) + `ui-ux-pro-max`.
Mockup là **đề xuất chờ chủ SP duyệt** — chưa là luật. Luật đã chốt (N84–N92, PTA tự quyết 30/11) vẽ đúng, không bàn lại.

## 1. Tệp và cách xem

| Tệp | Nội dung |
|---|---|
| `cong-viec.html` | Vỏ mockup: mục lục + ghi chú vàng (NGOÀI giao diện) bên trái, khung web bên phải. Mục lục và ghi chú từng màn nằm trong tệp này (`MUC_LUC`). |
| `v30.css` | Phần thêm so với nền `../v23/v23.css` + `../v27/v24-chep.css` + `../v27/v27.css` (không sửa nền, không màu mới). |
| `v30-du-lieu.js` | Người, vai, 6 nhóm + mục, 83 việc mẫu, tuyến, danh mục 77 loại việc. Tên lấy từ seed demo. |
| `v30-panel.js` | Thân panel theo họ việc (`PN`). Mọi loại đi qua MỘT khung `khungPanel` ở `v30.js`. |
| `v30.js` | Lõi bấm thử: trạng thái, danh sách, khung panel, lịch sử (Back), hộp ⓘ, nháp. |

Mở: `python -m http.server 5480 --directory thiet-ke` (cấu hình `thiet-ke` trong `.claude/launch.json`) → `http://localhost:5480/v30/cong-viec.html`. Liên kết sâu: `#mk=<mã mục lục>` (vd `#mk=d17`).

**Điều khiển ngoài khung:** Vai (đổi tài khoản demo) · Khung 1440 / 1280 / 375 · Màu Tối / Sáng · **Panel 65 % / 720 px / nửa-nửa** · **Nút chính Chân / Đầu** · Ẩn mục lục.
Hôm nay trong mockup: thứ Hai **30/11/2026 (W1 DEC)**, chi nhánh Monbay. Hạn: trước 30/11 đỏ · 30/11–02/12 vàng · còn lại thường.
Dòng "Mockup: …" màu vàng phía trên khung = việc sẽ xảy ra ngoài phạm vi vẽ (mở hồ sơ, mở lịch, tải tệp) — không phải chữ trên web.

## 2. Mục lục

| Nhóm | Mã | Nội dung |
|---|---|---|
| A · Danh sách theo vai | a1–a10 | GV (Của tôi + Lớp của tôi · mở việc 65 %) · Head (Của tôi / Của GV / Tất cả) · TVV (HV của tôi) · Admin · BPXL · CX · GĐCN |
| B · Nhóm + lọc | b1–b10 | Sáu nhóm · đếm việc / bài / HV · Speaking gộp · lọc Báo PH · Khẩn cấp · mục Vừa xong |
| C · Đang theo dõi · Chờ duyệt | c1–c4 | Một dòng / tuyến, bung "n bước đang làm" · mở tuyến (bước mở tại chỗ) · rỗng · Chờ duyệt (giữ v24) |
| D · Panel theo họ việc | d1–d27 | Chấm · Lịch MT · Case (Mô tả, Kết quả PA, N90) · Ý thức · SOS cha / con (N91) · Báo PH · Họp · Báo cáo PH · Bàn giao · Lộ trình · Nhận thông tin · Việc tay 3 tầng · Việc lặp |
| E · Một tuyến, hai lối vào | e1–e2 | SOS · Nguyễn Minh An từ Công việc và từ hồ sơ HV (cùng hàm `khoiTuyen`) |
| F · Trạng thái | f1–f16 (+ f4b) | Rỗng · đang tải · phản hồi chậm · đang lưu · đã lưu · lỗi lưu · nháp · chỉ xem · bị chặn · thiếu trường · lô lỗi một phần · cha xong còn con · dừng cha · Báo lại PH · bổ sung · link việc đã xong · ⓘ |
| G · 375 | g1–g7 | Danh sách · chi tiết trọn màn + Back · thiếu trường + bàn phím · Báo PH · Đang theo dõi · lưới điểm · Báo cáo PH |
| H · Danh mục | h1 | Bảng mọi loại việc; bấm một dòng mở biến thể panel |

## 3. Loại việc → nhóm → panel → lối vào

Mã C · T · K = kiểm kê 1 · Y · B · M · D = kiểm kê 2 · R · H · S · V = kiểm kê 3 (tệp 3 không đánh mã — đánh theo thứ tự bảng 1A · 1B · 1C · 1D). N91 = việc cha SOS (luật mới, chưa có trong kiểm kê).
Cột **Khung**: mã mục lục có sẵn; "h1" = mở từ Danh mục (bấm dòng cùng mã). Cột **Thân panel** = khoá trong `PN` (`v30-panel.js`); "›" = đổi trang, không panel.

| Mã | Loại việc | Nhóm › mục | Người làm | Thân panel | Khung | Lối vào | Ghi chú |
|---|---|---|---|---|---|---|---|
| C1 | Nhập điểm Mock Test (cả MT0) | Chấm bài › Mock Test | GVBM giữ ô lúc thi | `luoi` | a2 · d1 · f7 · f16 | Công việc · Lớp của tôi · hồ sơ HV / lớp · Lịch Test · chuông |  |
| C2 | Nhập điểm Progress / Final | Chấm bài › Progress / Final | GVBM | `luoi` | h1 | như C1 | GV cũ lớp đã kết thúc vẫn giữ (N83) |
| C3 | Nhập điểm Checkpoint | Chấm bài › Checkpoint | GVBM | `luoi` | h1 | như C1 |  |
| C4 | Chấm Speaking · n bài | Chấm bài › Speaking | mọi GV Speaking cùng CN | `speaking` | b2 · h1 | Công việc (lọc Speaking) · Tổng quan GV | [XM-2] gộp tab riêng vào Chấm bài, giữ nửa-nửa |
| C5 | Chấm chéo theo lớp (QL "Tất cả") | Chấm bài › Speaking | không chủ · QL mở thẳng | `speaking` | h1 | Công việc Tất cả |  |
| C6 | Việc chấm của GV khác | Chấm bài › Mock Test | GV giữ ô · Head / Admin sửa được | `luoi` | d2 · h1 | Của GV · Tất cả · hồ sơ GV | N88: mở là nhập, không dải |
| C7 | Chấm điểm (Admin) | Chấm bài › Mock Test | GV giữ ô · Admin nhập được | `luoi` | h1 | Công việc Admin | cùng lưới C1 (bỏ panel từng HV) |
| C8 | Nhập điểm MT cũ | Chấm bài › MT cũ | GVCN | `›` | h1 | Công việc · Lịch Test | đổi trang, không hạn |
| T1 | Xếp lịch MTn cho HV | Hồ sơ & lộ trình › Lịch MT | Head · giao được BPXL | `lich-mt` | d3 · h1 | Công việc · BPXL việc được giao | trỏ đúng MT cần xếp |
| T3 | MT sau ngày thi | Hồ sơ & lộ trình › Lịch MT | Head | `lich-mt` | h1 | Công việc |  |
| K1 | Xác nhận Case (Progress, KCK) | Case & phương án › Mô tả Case | chủ Case | `case` | h1 | Công việc · hồ sơ HV / lớp · chuông |  |
| K2 | Mô tả Case (MT) | Case & phương án › Mô tả Case | GVBM kỹ năng | `case` | d4 · h1 | như K1 | N90: quá 30 ngày không ẩn |
| K3 | Xác nhận Case · Speaking | Case & phương án › Mô tả Case | GV phụ trách S | `case` | d4a · h1 | như K1 |  |
| K4 | Xác nhận PA (một / lô) | Case & phương án › Phương án | chủ Case | `case` | d4b · f10 · h1 | như K1 | lô lỗi một phần |
| K5 | Chọn PA | Case & phương án › Phương án | chủ Case | `case` | d4d · h1 | như K1 |  |
| K6 | Thêm PA học thuật | Case & phương án › Phương án | chủ Case → Head | `case` | d4c · h1 | như K1 |  |
| K7 | Ghi kết quả PA / Kết quả cuối | Case & phương án › Kết quả PA | người giữ KQ | `case` | d5 · d5a · d5c · d6 | Công việc · PA đang chạy · hồ sơ | N90: kỳ quá 30 ngày "không ghi", việc kỳ kế |
| K8 | Ghi kết quả PA · GV cũ | Case & phương án › Kết quả PA | Người dạy (GV cũ) | `case` | h1 | Công việc GV cũ |  |
| K9 | Ghi Mini Test | Case & phương án › Kết quả PA | GVCN lớp đang học | `case` | d5b · h1 | Công việc · hồ sơ HV |  |
| K10 | Phân công GV môn / GVCN | Hồ sơ & lộ trình › Phân công | Head | `phan-cong` | d27 · h1 | Công việc Head · hồ sơ lớp |  |
| K10b | Chọn người phụ trách Case | Hồ sơ & lộ trình › Phân công | Head | `phan-cong` | h1 | như K10 |  |
| K11 | do_plan | — | — | — | — | — | không nơi sinh — mã chết, không vẽ |
| K12 | PA đang chạy (N54) | — | người giữ KQ | `case` | b3 · h1 | khối dưới mục Kết quả PA | không là việc, không đếm |
| K13 | Tutor (N54) | — | — | — | — | ô Tutor trong Ghi kết quả PA | không sinh việc |
| Y1 | Xử lý vi phạm (một HV) | Ý thức & phối hợp › Vi phạm | GVCN → một Head | `xu-ly` | d7 · h1 | Công việc · hồ sơ lớp / HV · chuông |  |
| Y1b | Xử lý vi phạm (lô lớp) | Ý thức & phối hợp › Vi phạm | GVCN | `xu-ly-lo` | h1 | như Y1 | lô có chuỗi chấm từng HV |
| Y2 | Ghi "Đã thực hiện" | Ý thức & phối hợp › Vi phạm | GVCN | `da-thuc-hien` | h1 | Công việc · hồ sơ lớp |  |
| Y3 | Xác nhận cấp bậc HV cũ | Ý thức & phối hợp › Vi phạm | GVCN | `khai-bac` | h1 | Công việc · hồ sơ lớp | không hạn, giữ tới khi khai (PTA 30/11) |
| Y3b | Nút Khai / sửa cấp bậc | — | — | — | — | hồ sơ HV / lớp | nút, không là việc |
| Y4 | Sửa cấp bậc (thẻ Chờ duyệt) | — › Chờ duyệt | Head duyệt | `cho-duyet` | c4 · h1 | Chờ duyệt · Yêu cầu của tôi | giữ v24 |
| Y5 | Tình hình học tập (TVV hỏi) | Ý thức & phối hợp › Trao đổi với PH | GVCN → một Head | `tinh-hinh` | f4 · f4b · f5 · h1 | Công việc · hồ sơ |  |
| Y6a | Vi phạm bị trả lại | Ý thức & phối hợp › Vi phạm | người ghi → GVCN → Head | `tra-lai` | d8 · h1 | Công việc · chuông | khẩn được (N84) |
| Y6b | Lần xử lý bị trả lại | Ý thức & phối hợp › Vi phạm | GVCN | `tra-lai` | h1 | như Y6a | + Thu hồi |
| Y7 | Phối hợp SOS — việc con GVCN | Ý thức & phối hợp › Phối hợp SOS | GVCN | `sos-con` | d10 · h1 | Công việc · hồ sơ | N91: con của "SOS · {HV}"; không còn lô theo lớp (PTA chốt 30/11) |
| N91 | SOS · {HV} — việc cha | Ý thức & phối hợp › Phối hợp SOS | GVCN | `sos-cha` | d9 · e1 · f11 · g2 | Công việc · hồ sơ HV · Đang theo dõi | [Chờ máy chủ] mô tả lập sẵn |
| Y8 | Trao đổi với PH (khung chung B1–B6) | Ý thức & phối hợp › Trao đổi với PH | TVV → Lead TVV → Head | `bao-ph` | g4 · b8 · h1 | Công việc · lọc Trao đổi với PH · hồ sơ HV · chuông |  |
| B1 | Trao đổi với PH · vi phạm | Ý thức & phối hợp › Trao đổi với PH | TVV | `bao-ph` | g4 · h1 | như Y8 |  |
| B2 | Báo lại PH | Ý thức & phối hợp › Trao đổi với PH | TVV | `bao-ph` | h1 | như Y8 |  |
| B3 | Trao đổi với PH · Tình hình (GV gửi) | Ý thức & phối hợp › Trao đổi với PH | TVV | `bao-ph` | h1 | như Y8 | Chờ GV sửa |
| B4 | Trao đổi với PH · Trao đổi gia đình (SOS) | Ý thức & phối hợp › Trao đổi với PH | TVV | `bao-ph` | d11 · f13 · h1 | như Y8 | N91: hiện ngay · đổi lịch họp → Báo lại PH |
| B5 | Trao đổi với PH · Kết quả Progress / Final | Ý thức & phối hợp › Trao đổi với PH | TVV | `bao-ph-lo` | h1 | như Y8 | lô theo lớp |
| B6 | Trao đổi với PH · Chuyển lớp | Hồ sơ & lộ trình › Chuyển lớp | TVV | `bao-ph-lo` | h1 | như Y8 | gộp Kết quả Final |
| Y9 | Trao đổi với PH · Meeting CX / GĐCN (cũ) | Ý thức & phối hợp › Trao đổi với PH | TVV | `bao-ph` | h1 | như Y8 |  |
| Y10a | Nhận thông tin · Chuyển lớp | Hồ sơ & lộ trình › Chuyển lớp | CVXL lớp đích | `nhan-tin` | d21 · h1 | Công việc BPXL · chuông |  |
| Y10b | Nhận thông tin · Đổi GV | Hồ sơ & lộ trình › Chuyển lớp | CVXL | `nhan-tin` | h1 | như Y10a |  |
| M1 | GVCN xác nhận Meeting (= Y7) | Ý thức & phối hợp › Phối hợp SOS | GVCN | `sos-con` | d10 · h1 | như Y7 | N91: Xếp lịch / Kết quả hiện ngay, không chờ M1 |
| M2 | Xếp lịch họp | Ý thức & phối hợp › Phối hợp SOS | CVXL lớp → BPXL → TVV → Head | `xep-lich` | d12 · h1 | Công việc · chuông | Huỷ họp · đổi lịch gửi tin |
| M3 | Kết quả meeting | Ý thức & phối hợp › Phối hợp SOS | GĐCN → CX → Head | `ket-qua-hop` | d13 · h1 | Công việc · chuông |  |
| M4 | Liên hệ PH | — | — | — | — | trong Trao đổi với PH B4 | không là loại riêng |
| D1 | Thẻ Xử lý Ý thức | — › Chờ duyệt | Head | `cho-duyet` | c4 · h1 | Chờ duyệt | giữ v24 + Tuyến |
| D2 | Thẻ Thu hồi xử lý | — › Chờ duyệt | Head | `cho-duyet` | c4 · h1 | Chờ duyệt | giữ v24 |
| D3 | Thẻ Ý thức quá hạn (Nhắc) | — › Chờ duyệt | Head | `cho-duyet` | c4 · h1 | Chờ duyệt | giữ v24 |
| D4 | Tin "Cập nhật" | — | — | — | — | chuông | không là việc |
| D5 | Đang theo dõi — dòng tuyến | — › Đang theo dõi | người xem | `theo-doi` | c1 · c2 · c3 · g5 | Công việc › Đang theo dõi | N85: bung "n bước đang làm" |
| D5b | Đang theo dõi — dòng việc N58 | — › Đang theo dõi | người xem | `theo-doi` | c1 · c2 · c3 · g5 | như D5 |  |
| R1 | Viết Báo cáo PH | Vận hành › Báo cáo PH | GV giữ phần ≥ 3 tuần (N83) | `bcph` | d14 · d15 · g7 · h1 | Công việc · hồ sơ lớp · tab Báo cáo PH | Chung + kỹ năng = một dòng · 5 mức Xuất sắc · Tốt · Khá · Trung bình · Yếu (N99) |
| R2 | Báo cáo PH quá hạn (nhắc QL) | Vận hành › Báo cáo PH | MỘT Head (PTA 30/11) | `bcph-nhac` | h1 | Công việc Head | mở thẳng phần GV được chọn |
| H1 | Xét kỳ vọng sau lên FT | Hồ sơ & lộ trình › Xét kỳ vọng sau lên FT | Head | `ky-vong` | d27a · h1 | Công việc Head | panel tại chỗ · một lần lưu cả lớp · Trung tâm → Case + PA Tutor từng kỹ năng yếu |
| H2 | Chốt lộ trình | Hồ sơ & lộ trình › Chốt lộ trình | Head | `chot-lo-trinh` | d19 · h1 | Công việc · Cuối khoá |  |
| H5 | Cập nhật kết quả thi thật | Hồ sơ & lộ trình › Thi thật | TVV | `thi-that` | d20 · h1 | Công việc · hồ sơ HV |  |
| H6 | Chọn bước tiếp | Hồ sơ & lộ trình › Thi thật | TVV | `buoc-tiep` | h1 | Công việc · hồ sơ HV |  |
| H7 | Bàn giao (GVCN) | Hồ sơ & lộ trình › Chuyển lớp | GVCN lớp nguồn | `ban-giao` | d17 · f9 · g3 · h1 | Công việc · hồ sơ lớp · Cuối khoá | bỏ dải làm thay · HV còn thiếu lên trước |
| H8 | Bàn giao môn (GVBM) | Hồ sơ & lộ trình › Chuyển lớp | GV môn | `ban-giao-mon` | d18 · f14 · h1 | như H7 | N80: giữ tới khi ghi, "bổ sung" |
| H9 | Bàn giao · đổi GV | Hồ sơ & lộ trình › Chuyển lớp | GV cũ | `ban-giao-mon` | h1 | Công việc · hồ sơ lớp |  |
| S1 | Bổ sung hồ sơ thiếu | Hồ sơ & lộ trình › Bổ sung hồ sơ | TVV | `bo-sung` | d26 · h1 | Công việc · chip Thiếu thông tin |  |
| V1 | Việc vận hành (việc tay) | Vận hành › nhóm tự đặt | 1 người | `tay` | d22 · f12 · h1 | Công việc · bảng Vận hành · chuông | Mô tả + Kết quả |
| V2 | Việc tay có hạng mục (N62) | theo hạng mục › mục của hạng mục | 1 người | `tay` | h1 | nằm cùng nghiệp vụ, nhãn "{tên} giao" |  |
| V3 | Việc con Vận hành — nhiều tầng | Vận hành › theo cha | người làm con | `tay` | d23 · h1 | panel cha · Công việc người làm con | N87 chuỗi 3 tầng |
| V4 | Việc con của việc khung / Ý thức | theo cha | người giữ cha chia | `tay` | d10 · h1 | khối Việc con trong panel cha |  |
| V5 | Bản lặp (hằng tuần / tháng) | Vận hành › theo gốc | người của việc gốc | `tay` | d24 · h1 | như V1 | Dừng lặp |
| V6 | Giao GV theo lớp (họp đơn vị) | — | — | — | — | — | không là dòng Công việc |

## 4. Phương án cho chủ SP chọn (đề xuất — chưa duyệt)

| # | Phương án | Xem ở | Ghi chú |
|---|---|---|---|
| P1 | **MỘT dải tab**: sáu nhóm (Chấm bài · Case & phương án · Ý thức & phối hợp · Báo cáo PH · Hồ sơ & lộ trình · Việc vận hành) + **Đang theo dõi** + **Chờ duyệt** (vai có duyệt). Trong mỗi nhóm là các mục lớn gập / mở được, cuộn xuống — **không có hàng lọc mục**. | a1, a5, b1–b7 | Vai nào chỉ thấy nhóm có việc của vai. Chủ SP 30/11: bỏ bớt bộ lọc. |
| P2 | **Chỉ còn hai thứ để lọc**: phạm vi Của tôi · Của GV · Tất cả, và hai chip **Khẩn cấp · Báo PH** (cùng một hàng). "Vừa xong 7 ngày" là mục gập sẵn ở cuối mỗi nhóm. | a5, b8–b10 | "Báo PH" / "Khẩn cấp" bật thì gộp MỘT danh sách xuyên nhóm; bấm lại hoặc bấm một tab để thôi lọc. |
| P3 | **Dòng việc**: Lớp · HV / "n HV ▾" · Chi tiết (chỉ thứ phân biệt bài) · Phụ trách · Hạn. Một tiêu đề cột dính đầu danh sách. Tên hành động chỉ ở đầu mục. Không ghi "ai giao". | a5 | Hẹp: hai dòng thẳng đường chữ — Lớp · HV ｜ Phụ trách / chi tiết ｜ hạn; tên HV xuống dòng đủ tên. |
| P4 | **Số đếm có đơn vị**: đầu trang + tab = số **việc** (dòng) trong phạm vi đang nhìn; đầu mục "n việc · m bài / HV · k quá hạn". | b1 | Hết "0 việc mà nhiều dòng". |
| P5 | **Bề rộng panel** — gạt nút "Panel" để so: | a2 | |
| | · **65 %** (1440: panel 936, danh sách 456 · 1280: 832 / 400) — form hai cột (chọn HV ｜ làm) vừa một màn; danh sách thành dòng hai tầng, vẫn đọc được lớp · HV · hạn. | | Khuyến nghị cho panel có danh sách HV (Bàn giao, Báo cáo PH, Case lô). |
| | · **720 px** (v23 / v24, đang là luật NH10) — danh sách còn 672 px, giữ bốn cột một dòng; form hai cột chật (cột làm còn ~430). | | An toàn nhất, ít đổi nhất. |
| | · **nửa-nửa** (v26) — danh sách đứng yên một nửa; hợp việc lặp nhanh qua nhiều lớp. | b2 | Đang chỉ dùng cho Speaking. |
| P6 | **Nút chính ở chân hay ở đầu panel** — gạt "Nút chính". Mặc định vẽ **chân** (luật V12, luôn thấy, cạnh trạng thái lưu); phương án "Đầu" đặt nút cùng hàng Phụ trách · Hạn như Base. | mọi panel | [XM-1] |
| P7 | **Speaking gộp vào Chấm bài**: một mục của nhóm; mở một dòng Speaking thì khung thành nửa-nửa. | b2 | [XM-2] |
| P8 | **Đổi nhóm khi việc đang mở rời danh sách → giữ nháp, đóng chi tiết**, báo "Đã giữ nháp · Mở lại". | f6 | Sửa lỗi panel đứng sai nhóm (rà luồng A-1, A-4). |

## 5. [XM] — chỗ mockup trái luật / mockup cũ / tính năng cũ (không tự bỏ, chờ PTA Plan + chủ SP)

| # | Chỗ | Vẽ thế nào | Trái với |
|---|---|---|---|
| XM-1 | Hành động chính | Mặc định ở **chân** panel; có nút gạt xem bản ở đầu | Đề bài mục 3.5 "hành động chính ở đầu panel" ↔ luật V12 (chân lưu) |
| XM-2 | Chấm Speaking | Thành một mục của Chấm bài, giữ nửa-nửa khi mở | Tab riêng chủ SP duyệt 25/11 (`v26/cham-speaking.html`) |
| ~~XM-3~~ PTA đồng ý 30/11 | Badge tab nhóm | = số dòng trong phạm vi đang nhìn, đỏ khi có quá hạn (mọi phạm vi) | V13: badge = việc cần làm ngay của người xem; "Của GV / Tất cả" không số |
| XM-4 | Panel 65 % | Danh sách co còn 35 % → dòng hai tầng ngay ở 1440 | NH10: MỘT khung 720 px, danh sách 680 |
| ~~XM-5~~ PTA đồng ý 30/11 (đỏ `--bad`, khớp #2373) | Màu Khẩn cấp | Tia sét **đỏ** (token `--bad` sẵn có); khác quá hạn bằng HÌNH + tên truy cập, không bằng màu | Đề bài: "màu có ý nghĩa riêng cho quá hạn, khẩn cấp, SOS" ↔ luật không thêm màu, hồng không mang nghĩa cảnh báo (V2) |
| ~~XM-6~~ PTA đồng ý 30/11 | Cột Phụ trách | Ẩn ở "Của tôi" (toàn là mình) | Đề bài mục 3.2: mặc định có Phụ trách |
| ~~XM-7~~ PTA chốt 30/11: đúng như vẽ | Việc chính SOS ở "Của tôi" của GVCN | Một dòng cha; việc con **của chính GVCN** lồng ngay dưới. Người khác: việc con nằm thẳng ở mục của nó (Báo PH, Xếp lịch họp…) | N85 "hiện thẳng bước đến lượt" — cần PTA xác nhận cha có là một dòng riêng không |
| ~~XM-8~~ → **N94** | "{tên} giao" trên dòng việc | **Bỏ** theo lời chủ SP 30/11 ("không cần ghi ai giao cái gì"); người giao vẫn có trong Nhật ký của panel | N58 / N62: việc được giao hiện kèm "{tên} giao" |
| ~~XM-9~~ PTA đồng ý 30/11 có điều kiện | Admin chấm điểm | Dùng chung lưới điểm của GV — lưới đưa HV còn thiếu lên trước, ô thiếu để trống nên thấy ngay HV nào thiếu kỹ năng nào; khối "Đã có điểm · n HV" gập lại = "Chỉ ô còn trống" | Hiện có panel riêng "từng HV · kỹ năng thiếu" (`PanelLopAdmin`) |
| ~~XM-10~~ PTA chốt 30/11 | Bàn giao: nhận xét tối thiểu | Vẽ **8 ký tự** (N50 (6); main đã dùng 8 — PTA đính chính 30/11, không có lỗi web) | Kiểm kê 3 ghi ≥ 8 ký tự; rà luồng B-3 thấy 15 trên web |
| ~~XM-11~~ PTA chốt 30/11 | Khẩn cấp ở việc khung (Bàn giao, Chốt lộ trình, Xét lại, Thi thật, Bước tiếp, Bổ sung hồ sơ, Xếp lịch MT) | **Có nút** (máy chủ #2373 nhận mọi LOAI_GIAO) | N84 chỉ nêu việc tay + việc N58; kiểm kê 3 mục 3 đề xuất cả `LOAI_GIAO` |
| ~~XM-12~~ PTA đồng ý 30/11 | ⓘ | Mở khi rê, focus và chạm | Web hiện chỉ mở khi bấm (rà luồng D-1) |
| ~~XM-13~~ → **N93** | "Lọc thêm ▾" (chọn một GV, lớp…) | **Không vẽ** — chủ SP 30/11 muốn ít bộ lọc; cần PTA xác nhận bỏ hay giữ | Tính năng cũ |
| XM-14 (PTA: GIỮ) | "Xem thêm n dòng" trong mục dài | Chưa vẽ (mockup ít dòng) — GIỮ | Tính năng cũ |
| XM-15 (PTA: GIỮ) | Hộp nhập điểm (lịch sử ô, tiêu chí W / S, nhận xét, ⋯ Huỷ điểm / Khôi phục) | Không vẽ lại — GIỮ theo `v23/panel-cham-diem.html` | Ngoài phạm vi; lưới ở đây chỉ để thấy khung + Ghi đè / Giữ |
| XM-16 (PTA: GIỮ) | "Nhập điểm MT cũ", "Kỳ vọng đầu ra" | Vẫn đổi trang (dòng có "›") | Đề bài muốn làm tại chỗ khi được; hiện trạng đổi trang |
| ~~XM-17~~ → **N96** | Thuật ngữ "việc cha" | Trên giao diện ghi **"việc chính"** ("Mô tả việc chính", "việc chính khẩn") theo lời chủ SP 30/11; "việc con" giữ | Đề bài + N86 / N91 dùng "việc cha", "cha khẩn" |
| ~~XM-18~~ → **N93** | Lọc riêng Speaking · Xếp lịch họp · Kết quả meeting | **Không có bộ lọc riêng** — là các mục gập / mở trong nhóm | Đề bài mục 3.1 (đề xuất GPT) ↔ chủ SP 30/11 "đừng nhiều bộ lọc" |
| ~~XM-19~~ → **N97** | Thao tác phụ (Bỏ việc, Trả lại, Huỷ họp, Dừng việc, Bỏ qua việc này, Không cần theo dõi, Thêm mô tả) | Đưa vào menu **⋯** đầu panel; chân panel chỉ còn nút chính (+ Lưu nháp / Không thi / Excel nơi cần) | Hiện là nút ở chân / trong thân panel — chủ SP 30/11 "đừng thêm nút lung tung" |
| ~~XM-20~~ → **N97** | "Gia hạn" (Chọn bước tiếp) | Bỏ nút — bấm thẳng vào Hạn để đổi | Nút riêng hiện có |
| ~~XM-21~~ → **N98** | Chữ trạng thái ("chưa", "nháp", "Chưa đủ điểm", "Chưa chấm", "✓ Đã xác nhận") | **Bỏ chữ, dùng dấu**: ✓ xanh = xong · viền / vòng vàng nét đứt = nháp · trống = chưa làm (có tên đọc màn) | Web hiện ghi chữ; chip "nháp" ("Có nháp") đã duyệt trước đây |

## 6. [Chờ máy chủ] — vẽ theo luật, session code đang làm

| Việc | Ở mockup | Cần từ máy chủ |
|---|---|---|
| Khẩn cấp (N84) | b9, d8; biểu tượng ở dòng + đầu panel; nút bật / tắt cho người giao + Head / CX / GĐCN; người nhận chỉ thấy; con ghi "cha khẩn" | cờ khẩn theo (loại, id), quyền bật, tin "Cập nhật", Hoàn tác |
| Cha – con nhiều tầng (N86 / N87) | d22, d23, f11, f12 | bỏ "một tầng", Hoàn thành cha không khép con, Dừng cha hỏi một câu |
| Việc cha SOS (N91) | d9, d10, e1, e2 | việc cha + mô tả lập sẵn (điểm lượt, thiếu mỗi kỹ năng, nguồn SOS) + việc con hiện ngay, hạn 5 ngày; gia hạn cha không dời con |
| Chấm cùng lúc | d2 | so "điểm lúc mở", trả người chấm trước + giờ + điểm |
| Báo lại PH / Huỷ họp | d11, d12, f13 | lần đổi lịch gần nhất (cũ → mới, ai, lúc nào); mở lại chính việc Báo PH |
| Xuất báo cáo PH | d16 | ghi lần xuất (ngày, người) |
| N90 | d6 | kỳ "không ghi" + việc kỳ kế |
| GVBM bổ sung sau GVCN xác nhận (N80) | f14 | câu "bổ sung" trong phiếu |

## 7. Thao tác TRƯỚC → SAU

| # | Trước (bản chính) | Sau (v30) | Mất? |
|---|---|---|---|
| 1 | Tab Chấm điểm · Chấm Speaking · Case học thuật · Thêm ▾ (Ý thức & Phối hợp · Xếp lịch họp · Kết quả meeting · Việc quản lý · Đang theo dõi) | Một dải tab: sáu nhóm + Đang theo dõi + Chờ duyệt; mục cũ thành mục gập trong nhóm | Không — mọi mục cũ có chỗ (bảng mục 3) |
| 2 | Của tôi · Của GV · Tất cả | Giữ | Không |
| 3 | Lọc thêm ▾ | Bỏ (N93); còn hai chip Khẩn cấp · Báo PH; ô Chi nhánh ▾ giữ khi vai có > 1 chi nhánh | **Bỏ theo N93** |
| 4 | + Giao việc / + Task | Giữ | Không |
| 5 | Gập / mở mục, nhớ theo người | Giữ (N60) | Không |
| 6 | "n em ▾" bung HV · bấm dòng mở panel | "n HV ▾" · giữ | Không |
| 7 | Dòng lặp tên hành động + người + trạng thái | Lớp · HV · Chi tiết · Phụ trách · Hạn | Không (thông tin chuyển về đầu mục / cột) |
| 8 | Việc người khác: panel tóm tắt → nút "Làm thay / Viết hộ" → dải vàng | Mở là làm trên cùng form; không quyền thì cùng panel chỉ đọc | **Bỏ có chủ ý** (N88) |
| 9 | Đầu mục "0 việc · n làm thay" | "n việc" = số dòng | **Bỏ có chủ ý** (N88) |
| 10 | Khung phải "Chọn một việc ở danh sách" | Bỏ; danh sách rộng hết | **Bỏ có chủ ý** (đề bài 3.4) |
| 11 | Đổi tab giữ panel cũ | Việc rời danh sách → giữ nháp, đóng chi tiết | Sửa lỗi |
| 12 | Việc tiếp › · Lớp tiếp › | Giữ | Không |
| 13 | Tab Đang theo dõi (dòng tuyến, Bỏ theo dõi) | Vẫn là tab; thêm bung "n bước đang làm"; trong panel bước mở tại chỗ ra đủ nội dung, tên bước vào thẳng việc | Không |
| 14 | Khối "Vừa xong 7 ngày" cuối trang | Mục gập sẵn cuối mỗi nhóm (nhớ gập / mở) | Không |
| 15 | Tab Chờ bạn duyệt | Tab "Chờ duyệt" cuối dải | Không |
| 16 | Khối Phụ trách · Hạn · Theo dõi (N58) | Giữ, có ở MỌI panel (không quyền: chữ thường); thêm Khẩn cấp | Không |
| 17 | Mô tả một dòng trong khối giao việc (N62) | Khối Mô tả có định dạng, bấm chữ là sửa (không nút "Sửa"); việc chưa có mô tả: ⋯ › Thêm mô tả; việc tay thêm Kết quả | Không |
| 18 | Hoàn thành cha → hỏi "khép luôn việc con" | Hoàn thành ngay, "Hoàn thành · còn n việc con" | **Bỏ có chủ ý** (N86) |
| 19 | Dừng cha → hỏi | Giữ một câu, nêu từng việc con mọi tầng, đứng ngay trên chân panel (⋯ › Dừng việc) | Không |
| 20 | Việc con một tầng, chỉ quản lý thêm | Nhiều tầng, người giữ việc thêm | Thêm |
| 21 | Bàn giao: nút khoá + lý do trong title · "↑↓ đi từng em" · "Còn n em ↑" | Nút luôn bấm, lý do cạnh ô + "Tới ô" · HV còn thiếu lên trước | "↑↓" và "Còn n em ↑" **bỏ** vì danh sách đã sắp HV thiếu lên đầu |
| 22 | Bàn giao: khối "Tự điền · chỉ đọc" 4 dòng | "Cần lưu ý" chỉ hiện ngoại lệ; phần còn lại trong "Chi tiết" | Không |
| 23 | Báo cáo PH: Đặt nhanh · Lưu · em tiếp › · đổi phần | Giữ ("HV tiếp") | Không |
| 24 | Xuất báo cáo PH | Thêm "Đã xuất {ngày} · {người}", Xuất lại | Thêm |
| 25 | Xếp lịch họp: Hoàn thành / Sửa | Thêm ⋯ › Huỷ họp (chỉ khi đã có lịch); đổi lịch gửi tin Cập nhật | Thêm |
| 26 | Báo PH: Đã báo / Chưa liên hệ được / Bỏ việc / Trả lại / Rút | Giữ; thêm dải lần đổi lịch + Báo lại PH | Thêm |
| 27 | Lịch MT: Bỏ qua / Khôi phục | Giữ; hàng MT cần xếp được tô sẵn | Không |
| 28 | Lớp của tôi (GV) · HV của tôi (TVV) | Giữ khi chưa mở việc | Không |
| 29 | Admin: panel từng HV → lưới | Mở thẳng lưới | Bớt một bước ([XM-9]) |
| 30 | Dòng việc được giao ghi "{tên} giao" | Không ghi; người giao xem ở Nhật ký | **Bỏ theo lời chủ SP 30/11** ([XM-8]) |
| 31 | Nút phụ ở chân panel (Bỏ việc · Trả lại · Bỏ qua · Không cần theo dõi · Dừng) | Vào menu ⋯ đầu panel | Không (đổi chỗ — [XM-19]) |
| 32 | Chọn bước tiếp: nút "Gia hạn" | Bấm thẳng Hạn | Không (đổi cách — [XM-20]) |
| 33 | Panel SOS: danh sách việc phối hợp + thanh bước | MỘT khối Tuyến: mỗi việc con là một bước, mở tại chỗ; "+ Thêm việc con" ngay dưới | Không |

## 8. Câu hỏi logic — PTA Plan đã chốt 30/11

| # | Câu hỏi | PTA chốt 30/11 | Ở mockup |
|---|---|---|---|
| 1 | Việc chính SOS trong "Của tôi" của GVCN | GVCN có MỘT dòng việc chính "SOS · {HV}" (bấm Hạn gia hạn / Hoàn thành), việc con của GVCN lồng ngay dưới; người khác thấy việc con ở mục của nó | b4, d9 — giữ như vẽ |
| 2 | Khẩn cấp cho việc khung | CÓ — mọi LOAI_GIAO gồm khung (#2373) | Thêm nút ở Bàn giao, Chốt lộ trình, Xét lại, Chốt ngày thi, Thi thật, Bước tiếp, Bổ sung hồ sơ, Xếp lịch MT (d17, d19, d20) |
| 3 | Số ký tự tối thiểu nhận xét Bàn giao | 8 (N50 (6)); main đã dùng 8 | f9, g3: "Cần ít nhất 8 ký tự" |
| 4 | Lô Phối hợp SOS của lớp | KHÔNG còn lô — mỗi HV một việc chính (N91) | Bỏ dòng "GVCN meeting · 2 HV" |
| 5 | Head "Của tôi" có bài Speaking chấm chéo | Chỉ khi Head cũng là GV Speaking (N42); còn lại ở Của GV / Tất cả | a3, a4 — giữ như vẽ |
| — | "Lọc thêm ▾" | BỎ (N93); ô Chi nhánh giữ khi vai > 1 chi nhánh | a10 |
| — | "{tên} giao" trên dòng | Bỏ (N94) | mọi danh sách |

**Còn chờ CHỦ SP chọn khi duyệt** (giữ nút gạt ngoài khung): XM-1 nút chính chân / đầu panel · XM-2 Chấm Speaking thành mục + nửa-nửa · XM-4 bề rộng panel 65 % / 720 px / nửa-nửa.

## 9. Góp ý chủ SP 30/11 (vòng 2, nhắn thẳng session mockup) — đã làm

**LUẬT MỚI chủ SP nói trong vòng này — PTA Plan đã ghi thành N93–N98 ở `plan.md` 1.6 (#2374, 30/11):**

| Luật | Lời chủ SP 30/11 | Phạm vi | Sửa luật cũ |
|---|---|---|---|
| N93 | **Ít bộ lọc, ít nhóm lọc.** Mục lớn trải dài, cuộn xuống được. | Trang Công việc: chỉ phạm vi + Khẩn cấp + Báo PH + một dải tab. PTA chốt: BỎ "Lọc thêm ▾"; ô "Chi nhánh ▾" giữ khi vai có > 1 chi nhánh (vẽ ở vai GĐCN) | Đề bài 3.1 (lọc riêng Speaking, Xếp lịch, Kết quả họp; "Vừa xong" là lọc); "Lọc thêm ▾" hiện có |
| N94 | **Không ghi "ai giao cái gì" trên dòng việc.** | Danh sách Công việc; người giao vẫn có trong Nhật ký panel | N58, N62 ("{tên} giao" trên dòng) |
| N95 | **Bước trong Tuyến bung ra phải đủ thông tin việc; bấm vào việc vẫn xem được chi tiết đầy đủ.** | Khối Tuyến ở mọi nơi | N72 ② (bấm bước mở nội dung tại chỗ) — làm rõ thêm |
| N96 | **"Việc chính", không "việc cha"** trên giao diện. | Mọi chuỗi hệ thống cha – con | N84 ("cha khẩn"), N86, N91 |
| N97 | **Bớt chữ tối đa; bấm được chỗ nào bấm ngay, sửa ngay; không thêm nút.** | Toàn panel việc (không nút "Sửa", "Gia hạn"; thao tác ít dùng vào ⋯) | — (siết thêm luật chữ ngắn) |
| N98 | **Trạng thái bằng dấu nhìn (viền vàng, ✓), không bằng chữ** ("chưa", "nháp"). "Ưu tiên visual cue." | Trạng thái lặp trên nhiều dòng; không áp cho câu báo lỗi / chặn | Chip "nháp" / "Có nháp", chữ "Chưa đủ điểm" hiện có |

Trên `main` từ lúc tách nhánh tới 30/11 tối: không có luật N mới; chỉ N79 / N80 đổi sang "ĐÃ LÀM" và các PR logic #2366 (cha – con, dừng khép cả cây, đếm cả cháu), #2370 (Ghi đè / Giữ điểm), #2371 (Đã xuất, nhắc QL một Head), #2372 (bỏ làm thay) đã merge — mockup khớp hướng, chữ chính xác trên nút để PTA đối chiếu.

| Lời chủ SP | Đã sửa |
|---|---|
| "quá nhiều bộ lọc và nó dày kinh khủng… đôi khi kéo xuống nhiều mục lớn trải dài cũng được" | Bỏ hàng lọc mục, bỏ cụm Việc / Đang theo dõi / Chờ duyệt, bỏ chip Vừa xong. Còn: phạm vi + hai chip (một hàng) + MỘT dải tab. Head "Tất cả": 25 điều khiển → 13. |
| "Phần bên trái vẫn đang hơi lệch… không cần phải ghi là ai giao cái gì" | Dòng hẹp thành hai dòng thẳng đường chữ (Lớp · HV ｜ Phụ trách / chi tiết ｜ hạn). Bỏ "{tên} giao", "… trả lại", "… hỏi" trên dòng. |
| "cái này expand ra thì sẽ ra đủ thông tin công việc đúng không… làm cẩn thận" | Khối Tuyến: bấm một bước → mở TẠI CHỖ: Trạng thái · việc cần làm / nội dung · lịch họp · lần trước · PH (theo quyền xem; BPXL không mở được nội dung Báo PH). Bấm TÊN bước → vào chính việc đó trong cùng panel. Ở Đang theo dõi, bước đang làm mở sẵn. Bước đã xong mở ra kết quả đã ghi. (c2, d9, e2) |
| "Đừng để là 'mô tả việc cha' → 'mô tả việc chính'" | Đổi; mọi chữ "việc cha" / "cha khẩn" trên giao diện thành "việc chính". |
| "bớt chữ đi tối đa, bấm được chỗ nào bấm ngay sửa ngay, đừng thêm nút lung tung" | Bỏ nút "Sửa" (bấm chữ Mô tả / Kết quả là sửa) · bỏ "Mở bước này" · bỏ "Gia hạn" (bấm Hạn) · thao tác phụ vào ⋯ · bỏ khối Mô tả rỗng · "Mô tả việc chính" gập một dòng · bỏ khối Việc con lặp với Tuyến ở panel SOS. |
| "'chưa' với 'nháp' làm cái gì?? … viền vàng chẳng hạn… visual cue rõ ràng hơn" | ✓ xanh = xong · viền vàng nét đứt quanh HV có nháp (dòng việc: vòng vàng nhỏ) · không dấu = chưa. Bỏ chữ "Chưa đủ điểm", "Chưa chấm", "✓ Đã xác nhận". |

## 10. Tự rà theo đề bài (mục 2–4)

Rà tay từng ý của đề bài (không dựa vào điểm critique). "Mã" = mục lục trong `cong-viec.html`.

**Mục 2 — luật đã chốt**

| Luật | Thấy ở | Ghi chú |
|---|---|---|
| N84 Khẩn cấp | b9, d8, d11, d17 | ⚡ đỏ ở rãnh trái dòng + nút "Khẩn cấp" trong khối Phụ trách (bật = nền đặc, tắt = viền mờ); chỉ người giao + Head / CX / GĐCN bấm được, người nhận thấy chữ; lọc bằng chip; việc khẩn lên đầu mục; việc con ghi "việc chính khẩn" (f11); cả việc khung (PTA chốt) |
| N85 Của tôi / Đang theo dõi | a1, a3, c1, c2 | "Của tôi" chỉ việc mình giữ; mở việc thấy đường việc chính + Tuyến; Đang theo dõi một dòng / tuyến, "n bước đang làm ▾" bung |
| N86 cha – con | d9, d22, f11, f12 | Hoàn thành không hỏi; "Hoàn thành · còn n việc con", hết tính quá hạn; Dừng: một câu nêu việc con mọi tầng |
| N87 không tuyến mới, chia nhiều tầng | d22, d23 | Tuyến chỉ có ở vi phạm, phối hợp, tình hình, cấp bậc, chuyển lớp, đổi GV; Case / Báo cáo PH / Sau thi không có khối Tuyến (chỉ ghi "Bước n/m" ở đầu panel Case); chuỗi 3 tầng, về việc chính một bấm |
| N88 làm trên việc người khác | a4, d2, d15, d17, f7 | Mở là làm, không dải / nhãn / số; Phụ trách là trường thường; Nhật ký ghi người mở; chỉ xem = cùng panel, ô không viền |
| N89 "HV" | mọi màn | Đã grep: chữ "em" chỉ còn trong câu người dùng viết ("Cô cho em xin tình hình…") |
| N90 | d6 | "Kỳ 1 không ghi", việc là kỳ 2 hạn mới |
| N91 SOS việc chính | b4, d9, d10, e1, e2, g2 | Mô tả lập sẵn (điểm, thiếu từng kỹ năng, nguồn), bấm chữ là sửa; việc con hiện ngay, hạn 02/12 = 5 ngày từ 27/11; việc con có "Mô tả việc chính"; bấm Hạn gia hạn; Hoàn thành bất cứ lúc nào |
| PTA 30/11 | d2 · d11, f13, d12 · d16 · b4 (Cấp bậc HV cũ không hạn) · f14 | Ghi đè / Giữ tại ô · lần đổi lịch + Báo lại PH + ⋯ Huỷ họp · Đã xuất {ngày} · {người} · bổ sung |
| N93–N98 (chủ SP 30/11 vòng 2) | mục 9 | đã làm |
| N99 Báo cáo PH 5 mức | d14, d15, g7 | Xuất sắc · Tốt · Khá · Trung bình · Yếu — năm nút cùng bề rộng, một hàng ở 1440 / 1280 / 375 |
| Luật giao diện | mọi màn | Hạn dd/mm/yyyy chỉ tô chữ · mã tuần một dòng (đo máy: 0 chỗ gãy sau khi sửa) · ô ngày gõ được + nút lịch · tên HV không cắt (đo máy: 0) · không ↗ · "›" chỉ ở dòng đổi trang và nhãn "… tiếp ›" đã duyệt · không điều khiển trong tiêu đề bảng · điểm một chữ số thập phân · 375 vùng bấm ≥ 44 |

**Mục 3 — phương án**

| Ý | Tình trạng |
|---|---|
| 3.1 sáu nhóm, phạm vi, Đang theo dõi, Vừa xong, Báo PH, sắp xếp, 78 loại vào 6 nhóm | Có (a1–a10, b1–b10, bảng mục 3). Sửa theo N93: không lọc riêng Speaking / Xếp lịch / Kết quả họp; Vừa xong là mục gập. Danh mục 77 dòng là đúng (PTA 30/11: 78 là số cộng thô) |
| 3.2 dòng việc | Có (a5); hẹp: hai dòng thẳng đường chữ; "n HV ▾" bung, thân dòng mở việc |
| 3.3 số có đơn vị, cùng phạm vi | Có (b1); bật chip thì số tab cũng theo chip |
| 3.4 khung 65 % + so sánh, không khung "Chọn một việc", giữ Lớp của tôi / HV của tôi | Có (a2 + nút gạt Panel; a1, a6) |
| 3.5 panel chung | Có: tên · bước · Phụ trách · Hạn · Khẩn cấp ở đầu; cùng panel khi chuyển việc chính ↔ việc con; Người giao / Theo dõi / Lịch sử trong "Nhật ký" gập; bấm trường để sửa; Mô tả / Kết quả có định dạng, thanh chỉ hiện khi sửa, chữ trơn cũ đọc được (d22 "In đề…"). Nút chính: chân (mặc định) / đầu (nút gạt) — [XM-1] |
| 3.6 Bàn giao | Có (d17, f9, g3) |
| 3.7 Đang theo dõi | Có (c1–c3) |

**Mục 4 — phải vẽ**

| Ý | Tình trạng |
|---|---|
| Mục lục theo vai × phạm vi, từng nhóm, Đang theo dõi, từng họ panel, danh mục | Có: 78 mục lục + h1 |
| Một tuyến từ Công việc và từ hồ sơ HV | e1, e2 (cùng hàm `khoiTuyen`) |
| Trạng thái | rỗng f1 · tải f2 · đang lưu f4 · đã lưu f4b · lỗi lưu f5 · nháp f6 · quá hạn / khẩn / SOS (a5) · đã xong b10 · chỉ xem f7 · bị chặn f8 · lô lỗi một phần f10 · việc chính xong còn con f11 · Ghi đè / Giữ d2 · phản hồi chậm f3 · link việc đã xong f15 |
| Hành vi bấm thử | chọn dòng đổi panel · đổi nhóm giữ nháp rồi đóng (f6) · Back · chuyển vai · bung "n HV" · ⓘ rê / focus / chạm, tự lật, Esc (f16) · 375 bàn phím không che ô lỗi (g3) — đã chạy máy 78 mục: 0 lỗi JS, 0 tràn |
| Dữ liệu ca khó | tên HV dài (Trần Hoàng Bảo Ngọc Khánh Linh) · lô 25 HV (b1) · nhiều PA một HV (d5) · GV cũ còn nghĩa vụ (Dương Ngọc Ánh: chấm, Báo cáo PH, Kết quả PA, bàn giao) · Head dạy lớp mở phần GV khác (d15) · việc không hạn |

**Chưa làm / chưa kiểm — nói thẳng**
- Chỉ xem 8 / 15 ảnh chủ SP (2, 4, 6, 9, 10, 12, 13, 14); ảnh còn lại dựa vào README.
- Hộp nhập điểm, form "+ Task" / "+ Giao việc", trang đổi tới từ dòng "›": không vẽ (giữ mockup cũ).
- Dòng danh sách là `role="button"` có nút "n HV" lồng bên trong; dải tab chưa đi được bằng phím mũi tên — ghi cho session code: dòng = hàng có hai nút riêng, tab theo mẫu tablist chuẩn.
- 375 mới vẽ 7 màn (g1–g7); panel khác ở 375 chạy được nhưng chưa soi từng cái.
- Chữ chính xác trên nút của các PR logic đã merge (#2366, #2370, #2371, #2372, #2373) chưa đối chiếu từng chuỗi.

**Critique (impeccable, hai agent độc lập + `ui-ux-pro-max`)**
- Vòng 1 (bản dựng đầu): **27/40**. Lỗi chính: thanh điều khiển chồng tầng, panel SOS lặp nội dung, việc chính xong vẫn đỏ, "›" nhiều nghĩa, khối Mô tả rỗng.
- Vòng 2 (sau góp ý chủ SP): **28/40**, 2 P1 (lưới điểm vỡ ở 375 · nội dung bước Tuyến tự mâu thuẫn) + 6 P2 — đã sửa hết ở vòng 3.
- Đo máy (86 màn): 0 lỗi JS, 0 tràn khung, 0 tên HV bị cắt, 0 chồng lấn, tương phản chữ ≥ 4,97; các lỗi nhỏ (ⓘ 22 px ở 375, placeholder 3,99 : 1, focus rơi về body, thiếu aria-haspopup, Tab lọt xuống danh sách dưới panel 375) đã sửa.
- Vòng 3: **31/40**, không P0, 1 P1 (tiêu đề panel vỡ dòng ở 375 do `h2` là flex) + 5 P2 (dải tab nhảy khi sang Đang theo dõi · số đếm việc con lồng / việc chính đã xong · việc Xếp lịch họp còn mở mà đã có lịch · "Mức tiến bộ" và Bàn giao môn chật ở 375 · khối Mô tả bấm-là-sửa chưa báo cho trình đọc màn). **Đã sửa hết sau vòng 3; chưa chạy lại critique** — tự kiểm bằng ảnh 375 (d5, d10, d12, d17, d18, f11) + chạy máy 78 mục (0 lỗi JS, 0 tràn).
- Vòng 4 (rà lại sau mọi sửa của vòng 3 + 3 chỗ PTA đối chiếu): **32/40, không P0, không P1**; 4 P2 (số đếm lệch ở chip Khẩn cấp / đầu mục "0 việc" / cách ghi việc con · dòng việc tay gắn HV sai cột · ⚡ và ✓ đè nhau · mỗi panel một kiểu lưu) + 4 P3. Đã sửa P2 1–3 và các P3 (mũi tên mở tại chỗ ˅ / ˄, chữ lặp đầu panel, danh sách chạy hết bề ngang, lăn chuột trên dải tab); **chưa rà lại sau đợt sửa này** — tự kiểm bằng ảnh + chạy máy 78 mục.
- P2 "kiểu lưu": quy tắc chung của mockup — chân trái panel trống → gõ thì "Nháp · chưa lưu" → bấm nút thì "Đang lưu…" → "✓ Đã lưu hh:mm" (hoặc lỗi, giữ chữ); rời ô / đổi HV / đổi việc đều giữ nháp. Lưới điểm và Bàn giao môn tự lưu từng ô. Chưa đồng nhất hết nhãn nút ("Lưu", "Lưu · HV tiếp ›", "Lưu nháp" là nhãn đã duyệt) — để session code + PTA chốt.
- Cổng: chạm 30 ở vòng 3; P1 duy nhất đã sửa và tự kiểm → mở PR theo luật cổng (≥ 30 sau các vòng, không còn P0 / P1).


## 11. Chủ SP góp ý 01/12 — đợt 1 (đã sửa, chưa critique lại)

| # | Chủ SP nói | Đã làm |
|---|---|---|
| 1 | Panel 60 % | Mặc định 60 %; nút gạt 60 % / 720 px để so. Bỏ nửa-nửa và nút gạt "Nút chính". |
| 2 | Tab không được trượt ngang, không nút "Thêm" | **Bảng nhóm**: mọi nhóm luôn thấy; đủ rộng một hàng, hẹp tự chia hai hàng ô đều (số trên, tên dưới khi rất hẹp). Đang theo dõi / Chờ duyệt là hai ô cuối. |
| 3.1 · 3.2 | Hoàn thành một nút, bấm lại = huỷ; mọi việc cùng khung | Nút **Hoàn thành** bật / tắt đứng đầu khối việc ở MỌI panel. Chân panel chỉ còn nút từng bước (Lưu · HV tiếp ›, Xuất…). Bỏ ô Tiến độ / Liên quan, bỏ dải "Hoàn thành · còn n việc con". |
| 3.3 | Lọc "Báo PH" để làm gì | Bỏ chip. Báo PH vẫn là một mục trong Ý thức & phối hợp. |
| 3.4 | Không thích ⚡ ở danh sách | Ô hạn thành **nhãn đỏ đặc "Khẩn dd/mm/yyyy"**. ⚡ chỉ còn ở nút Khẩn cấp trong panel + chip lọc. |
| 3.5 · 3.6 · 3.9 | Lớp / HV chưa rõ; SOS 3 to; dòng dưới tham | Lớp = cột mã riêng (chữ số, mờ hơn), HV = tên đậm; nhãn SOS 18 px nằm trên dòng chữ; dòng dưới chỉ còn chi tiết (bỏ "Hoàn thành · còn…", "việc chính khẩn", lặp "SOS 3 ·"). |
| 3.7 | Mô tả mặc định SOS | Theo nội dung chủ SP gõ: trạng thái · điểm thiếu · kỳ vọng tiếp theo · GVCN / TVV / CX-GĐCN làm gì. |
| 3.8 | Gạch chân | Thêm nút U ở thanh định dạng. |
| 3.10 | Theo dõi bấm chọn / xoá | Ô Theo dõi mở danh sách người, tích / bỏ tích tại chỗ. |
| 3.11 | Bấm Khẩn cấp thì mọc việc | Vì đang bật lọc Khẩn cấp: việc vừa bật khẩn vào danh sách lọc. Đầu trang nay ghi "Khẩn cấp · n việc" khi đang lọc. |
| 3.12 · 3.13 | Kết quả đơn giản, ba khối chữ | Mọi việc dạng trao đổi: **Mô tả việc chính · Mô tả việc con · Kết quả / ghi chú**. Bỏ "Đã báo PH / Chưa liên hệ được", "lần n", "Lần trước", Ngày, Người làm. Bước Tuyến mở tại chỗ cũng chỉ còn Mô tả / Kết quả. |
| 4.1 | Ô S / W mở hộp chấm đủ | Có: bấm ô W* / S mở hộp tiêu chí + nhận xét (bản tượng trưng; web giữ hộp đang có). |
| 4.2 · 4.3 | Không bung HV, không đếm bài, ba trường rõ | "n HV" là chữ thường; bỏ "n bài"; lượt đậm · tuần mờ · kỹ năng trong ô chữ. |
| 4.4 | Speaking | Bỏ khung nửa-nửa (hết tràn); GV chấm mặc định = người đang dùng; bỏ cột Kết quả + giờ; mục **CN khác** gập sẵn, ô chọn chi nhánh trên thanh. |

**[Chạm logic → PTA Plan]** (a) bỏ "Chưa liên hệ được · lần n" và nút "Báo lại PH" — chưa xong thì ghi vào Kết quả, xong thì bấm Hoàn thành, bấm lại để mở lại · (b) bỏ Tiến độ "Tạm ngưng · xem lại" của việc tay · (c) nút riêng của panel dạng form (Chốt PA, Gửi lại, Lưu xử lý, Phân công…) đang gộp vào Hoàn thành — chờ chủ SP xác nhận · (d) CN khác: ngưỡng "quá cũ" chưa có số · (e) bỏ lọc Báo PH.

**PTA trả lời 01/12 (N100–N104, plan.md 1.6):** (a) đồng ý — máy chủ không đếm lần, không tự mở lại; lịch đổi thì người làm nhận tin Cập nhật và tự bấm huỷ Hoàn thành · (b) đồng ý · (c) CHỜ chủ SP; gợi ý PTA: một nút mỗi panel, nhãn nói đúng việc khi nút làm thêm việc ngoài khép việc ("Gửi Head duyệt", "Xác nhận · 3 HV"), còn lại "Hoàn thành" · (d) quyền chấm chéo chi nhánh đã có (S-CHEO-CN); "quá cũ" = quá hạn > 30 ngày (N81) · (e) đồng ý (N102).

**Chủ SP 01/12 (lượt 2):** (1) nút **Hoàn thành** chỉ ở việc liên phòng ban / giao tay / cần ghi kết quả tay: việc tay · SOS việc chính + việc con · Báo PH · Xếp lịch họp · Kết quả meeting · Hỏi tình hình · Nhận thông tin · Đã thực hiện xử lý. Việc có luồng riêng (chấm điểm, Case, PA, kết quả PA, Mini Test, Báo cáo PH, bàn giao, lộ trình, thi thật, lịch MT, bổ sung hồ sơ, phân công, xử lý vi phạm, vi phạm bị trả lại, cấp bậc HV cũ) giữ nút / tự lưu của luồng, không có Hoàn thành. (2) Mục "Speaking CN khác". (3) Nhãn Khẩn đứng cạnh hạn, hạn GIỮ màu của hạn (đỏ = quá hạn); thứ tự dòng: Khẩn → quá hạn → theo lớp.

## 12. Chủ SP 01/12 — đợt 2: Case là MỘT tuyến (đã vẽ lại, chưa critique)

Chủ SP: sáu mục rời (Mô tả Case · Xác nhận Case · Thêm PA · Xác nhận PA · Kết quả PA · Mini Test) "không hiểu mình đang nhìn vào cái gì"; mạch cũ của web không tệ; phải có tuyến, xem được phần trước; PA không thể chỉ tick + xác nhận; Mini Test là kết quả PA; Thêm PA và Xác nhận PA không cần tách.

Đã đọc lại luật (plan.md 1.6 N8 · N35 · N37 · N54 · N90, `luat/2-sos-case-pa.md`, kiểm kê 1, `CasePanel.tsx`). Web đang có thân Case một tuyến: **Case → Phương án · n → Kết luận**, kết quả từng kỳ nằm trong thẻ PA. Mockup nay giữ đúng mạch đó.

| Phần | Trước | Sau |
|---|---|---|
| Danh sách nhóm Case & phương án | 6 mục | **3 mục theo ba chặng**: Mô tả Case (gồm Xác nhận Case Progress + Speaking chấm chéo) · Phương án (Thêm PA + Xác nhận PA + Chọn PA) · Kết quả PA (kỳ + kết quả cuối + Mini Test) |
| Dòng | chữ nối bằng "·" | lượt đậm · tuần mờ · chữ phụ · **kỹ năng trong ô chữ**; nhãn SOS rút thành S1 / S2 / S3 |
| Panel | mỗi bước một form riêng, chỉ ghi "Bước n/m" | **MỘT thân Case cho mọi việc Case**: ① Case (căn cứ điểm · nguyên nhân · mô tả) → ② Phương án · n (thẻ PA: loại · mốc · người dạy · buổi · nội dung · các kỳ đã ghi · form kỳ đang tới) → ③ Kết luận (Hoàn thành Case · Không cần theo dõi…). Chặng đang chờ mở form, chặng đã làm hiện nội dung, bấm là sửa. Nút của bước nằm ngay cuối form của bước. |
| Nhiều HV | Mô tả: danh sách HV + form · Xác nhận PA: ô tick | Mọi chặng cùng một kiểu: **danh sách HV bên trái + thân Case bên phải**, "… · HV tiếp ›"; Xác nhận PA thêm "Xác nhận cả n HV" ở chân |
| HV có nhiều Case | mở từng việc | **tab kỹ năng** ở đầu thân (Reading · Listening · …), đổi qua lại trong panel |
| Speaking chấm chéo | ba nút Dùng nhận xét / Giữ mô tả cũ / Viết khác | ô Mô tả luôn mở, điền sẵn mô tả đang có + nút "Dùng nhận xét này làm mô tả" + chọn nhóm nguyên nhân + Xác nhận Case |
| Mô tả Case (MT) | có khối "Nhận xét bài" | bỏ: việc Mô tả chỉ sinh khi bài KHÔNG có nhận xét (N8) |
| Xác nhận PA | tick + xác nhận | thẻ PA quy chế mở: Nội dung* · Bắt đầu* · Số buổi · Người dạy (Tự học / Tutor không có ô này — N54) · "Đề xuất PA khác…" |
| Kết quả kỳ | 4 mức tự đặt | đúng mã: Tiến triển 5 mức · Nhận xét* · số buổi (Tutor: buổi đã học + tên Tutor) · Quyết định (Giữ nguyên · Điều chỉnh · Kết thúc PA; PA quy chế: Xin hỗ trợ Head) |
| Mini Test | mục + panel riêng | form trong thẻ PA Bổ trợ miễn phí |
| Tên dùng sai | "Kèm 1–1", "Bổ trợ" cho HV FT, "Nhắc nhở" | loại PA thật (Xếp tự học · Học Tutor · Điều chỉnh cách dạy · Tăng cường bài tập · Hỗ trợ học thuật · Bổ trợ · Bổ trợ miễn phí); thang vi phạm thật (Report 1 › Report 2 › WL 1 …) |

**[Chạm luật → PTA Plan]** N87 ghi "Case không gom thành tuyến"; chủ SP 01/12 đòi Case phải có tuyến. Mockup KHÔNG tạo khối Tuyến kiểu N85 (không thêm bảng tuyến, không thêm việc) — chỉ bày thân Case theo mạch N37. Nhờ PTA sửa câu chữ N87.
**[Chưa chắc]** Progress có Mini Test không (kiểm kê ghi có, mã chỉ bắt ở Bổ trợ miễn phí) — mockup chỉ vẽ Mini Test cho Bổ trợ miễn phí. Nhóm nguyên nhân môn Grammar lấy tạm 3 giá trị, chờ danh mục thật (nhánh G+V).
**[Chưa vẽ]** lưới ghi kết quả nhiều PA một lượt đang có trên web (`LuoiKetQuaPa`) — mockup dùng danh sách HV + thân Case cho đồng bộ; nếu cần giữ lưới thì thêm sau. Bảng mục 3 chưa sinh lại theo ba mục mới.

**PTA 01/12 (chủ SP đồng ý) — việc `ky_vong_dau_ra`:** đổi tên "Xét kỳ vọng sau lên FT"; mở panel tại chỗ (mục lục d27a) thay dòng "›" đổi trang — XM-16 phần Kỳ vọng hết. Panel: bảng cả lớp cũ, điểm MT0 L R W S + Overall, máy điền Đạt / Không đạt; Không đạt → Trung tâm (nút ghi số Case sẽ tạo) / Học viên (ghi phương án, không Case); thiếu điểm → Chờ MT0; MỘT lần lưu; giữ nút luồng (N105). ⓘ: Đạt MT0 ≥ 4.0 (FOU, BE) / ≥ 4.5 (ELE).

**PTA 01/12 (N106, N107, PR #2394):** Mini Test chỉ ở PA Bổ trợ miễn phí — mockup đúng. Lưới `LuoiKetQuaPa` thay bằng danh sách HV + thân Case, GIỮ đường nhanh (mục lục d5c): tick nhiều HV → "Ghi nhanh HV đã tick" → một Tiến triển cho cả nhóm, quyết định Giữ nguyên.

| Thao tác | TRƯỚC (web) | SAU (mockup) |
|---|---|---|
| Ghi kết quả kỳ cho nhiều PA cùng lớp | lưới, mỗi dòng một PA, lưu từng dòng | danh sách HV + thân Case (thấy Case, PA, kỳ trước); hoặc tick nhiều HV → Ghi nhanh một lần |
| Kết quả cuối / Mini Test / PA đếm buổi | "Mở đầy đủ" từ lưới | mở thẳng thân Case của HV đó |

**[XM]** hộp Ghi nhanh có ô "Nhận xét chung" — luật bắt nhận xét 8–200 cho từng kết quả; cần PTA chốt: dùng chung một nhận xét hay bắt ghi riêng sau.

## 13. Chủ SP 01/12 — đợt 3 (đã sửa, chưa critique)

| # | Chủ SP nói | Đã làm |
|---|---|---|
| 1 | Báo cáo PH không là tab riêng; gọn lại; "Báo PH" dễ lẫn | Bỏ nhóm Báo cáo PH. Nhóm **Vận hành** có MỘT mục "Báo cáo PH" (việc viết của GV + việc nhắc khi quá hạn chung mục). Mọi chỗ "Báo PH" → **"Trao đổi với PH"**. |
| 2 | Không cần việc Xuất báo cáo | Bỏ R3 / R4 khỏi Công việc. |
| 3 | Không dùng chữ "lệnh"; bỏ Xét lại lộ trình | Bỏ H3. "Ra lệnh / có lệnh / giữ lệnh" → "Chốt / đã chốt / Chuyển lớp". |
| 4 | Kỳ vọng đầu ra là gì, sinh việc gì | Xem d27a + lời giải thích gửi chủ SP. |
| 5 | Bỏ Chốt ngày thi khỏi Công việc | Bỏ H4 / T2 / T4. |
| 6 | Phân công GV, Lịch MT phải khớp chỗ đã có | Vẽ lại theo web: Phân công = một ô đang thiếu + "Giao" / "Người phụ trách" + "Lưu · đóng" (`PanelViec.tsx`). Lịch MT = bảng Lượt · Tuần đề xuất · Hiện tại · Thao tác + "Áp lịch cho n lượt", chân không nút (`StudentPlanPanel`). |
| 7 · 8 | Form giao tay như Base; đặt vào mục nào cũng được; cần mục "Khác" | Nút "+ Giao việc" mở form Việc mới (b5a): tên · phụ trách · hạn · Khẩn cấp · theo dõi · Mục (mặc định Khác) · lớp / HV liên quan · mô tả · việc con có người + hạn · lặp lại. Mục "Không phân loại" → "Khác". |
| 9 | Đang theo dõi, Chờ duyệt lạc quẻ trong dải nhóm | Rời bảng nhóm: thành hai nút ở cuối hàng phạm vi (Của tôi · Của GV · Tất cả … Đang theo dõi · Chờ duyệt). Bảng nhóm còn 5 nhóm việc. |

**[Chạm luật → PTA Plan]** bỏ việc Xuất báo cáo PH, Xét lại lộ trình, Chốt ngày thi / Nhập dự kiến thi khỏi Công việc; đổi tên Báo PH → Trao đổi với PH; gộp nhóm.

**PTA 01/12 (N108, PR #2395):** bỏ hẳn Xét lại lộ trình (máy giữ hướng đã chốt; đổi thì vào Chuyển lớp); Chốt ngày thi không còn là việc (Lịch thi + hồ sơ HV ghi "Chưa chốt ngày thi"). Ghi nhanh Kết quả PA lô: MỘT nhận xét chung 8–200 ký tự chép vào từng kết quả, sửa riêng sau được — đã vẽ ô có bộ đếm, thiếu thì báo tại ô.

**Chủ SP 01/12 (sau đợt 3):** Đang theo dõi + Chờ duyệt Ở LẠI trong khung tab (hai ô cuối, nền khác nhẹ) — bỏ phương án đưa xuống hàng phạm vi ở mục 13 dòng 9.

## 14. Chủ SP 01/12 — đợt 4 (đã sửa, chưa critique)

| # | Chủ SP nói | Đã làm |
|---|---|---|
| 1 | Ô kỹ năng viết tắt đồng bộ | L · R · W · S · G ở mọi dòng (rê chuột ra tên đủ). |
| 2 | Nhãn thang vi phạm đâu | Dòng vi phạm có nhãn bậc (Report 2 · WL 1 · WL 2) cạnh tên HV, cùng họ nhãn S1–S3. |
| 3 | Bỏ chữ thừa kiểu "chấm chéo" | Bỏ: chấm chéo · chọn PA · GV cũ · nhắc GV · PA chờ mốc · Meeting CX / GĐCN · gộp Kết quả Final… |
| 4 | "PH có mặt" ở đâu ra | Bỏ ô tick (tôi tự thêm, không có trong luật). |
| 5 | Cùng lớp bị tách 2–3 việc, cái trên cái dưới | (a) Việc Case cùng mục + cùng lớp + cùng người gộp MỘT dòng (mỗi HV giữ kỹ năng / bước riêng trong panel). (b) Thứ tự: Khẩn → theo lớp → trong lớp quá hạn trước (thay "Khẩn → quá hạn → lớp" để cùng lớp đứng liền nhau). |
| 6 | Gộp những tuyến ngắn | Mục còn: Ý thức & phối hợp = Vi phạm · Phối hợp SOS · Trao đổi với PH (trước 9 mục). Hồ sơ & lộ trình = Chuyển lớp · Chốt lộ trình · Xét kỳ vọng · Thi thật · Lịch MT · Bổ sung hồ sơ · Phân công (trước 12). Kết quả thi thật + Chọn bước tiếp = MỘT panel "Thi thật". |
| 7 | Tên việc ở tuyến phải có vai | Bước Tuyến và dòng trong mục gộp ghi vai ở đầu: "GV cũ bàn giao", "BPXL nhận thông tin", "TVV trao đổi với PH", "GVCN xử lý", "BPXL xếp lịch họp", "GĐCN ghi kết quả họp"… |

**[Chạm luật → PTA Plan]** thứ tự dòng đổi so với N105 (Khẩn → lớp → quá hạn); gộp dòng Case theo lớp + người; Thi thật một panel (trước: hai việc H5, H6).

**Chủ SP 01/12 (sửa ý 7 đợt 4):** vai ở đầu tên việc CHỈ áp cho các bước trong khối Tuyến (nhiều dòng, nhiều việc con). Dòng danh sách bên trái giữ tên việc ngắn: Xử lý · Đã thực hiện · Bị trả lại · Bàn giao · Nhận thông tin · Xếp lịch họp · Kết quả họp…

**PTA 01/12 — làm nốt trong lúc chờ duyệt:** (1) gộp dòng theo lớp cho MỌI nhóm (N109 ⑤): việc một-HV cùng mục + lớp + người + loại panel hiện một dòng "n HV"; panel có danh sách HV bên trái, mỗi HV vẫn là việc riêng (hạn, Hoàn thành, kết quả riêng); dòng lấy hạn sớm nhất, có Khẩn nếu một việc trong nhóm khẩn. Không gộp: việc giao tay, việc chính có việc con, việc đã là lô. **[Chờ máy chủ]** gộp dòng là phần hiển thị; số "n việc" ở đầu mục vẫn đếm từng việc. (2) Bảng mục 3 đã sinh lại theo mục mới. (3) Mục lục đã dọn ghi chú cũ (nửa-nửa, 65 %, Báo lại PH, bung HV). (4) Nhóm nguyên nhân môn Grammar (Từ vựng · Ngữ pháp · Khác) là giá trị TẠM, chờ danh mục thật.

**Chủ SP 01/12 (ghi chú, không cần mockup lại):** không ghi "Case tạo tay" trên dòng. Dòng hiện TÊN Case bình thường; hết chỗ khi danh sách thu gọn thì cắt "…"; muốn gọn hơn nữa thì ghi "Case tự tạo". Mockup: dòng MB ELE 02 đã đổi sang tên Case mẫu.

**Critique vòng 5 (agent độc lập, 25 ảnh, sau mọi đợt 01/12): 27/40 · P0 = 0 · P1 = 3.** P1: (1) dải HV ở 375 cuộn ngang, cắt tên; (2) "Xác nhận cả n HV" bỏ qua ô Nội dung bắt buộc của PA; (3) tên việc đọc như trạng thái ("Đã thực hiện", "Bị trả lại"). Đã sửa cả ba: danh sách HV xuống dòng · bấm Xác nhận cả khi thiếu Nội dung thì báo tại ô · đổi tên "Thực hiện xử lý", "Sửa vi phạm". Sửa thêm P2: bảng Lịch MT gãy dòng + dữ liệu MT sau ngày thi, việc con thụt dưới việc chính ở mọi phạm vi, ngày mặc định thống nhất 30/11/2026, bỏ câu tĩnh "kết quả ghi theo kỳ 2 tuần", bỏ chữ "tick", thứ tự ô kỹ năng L R.

**Critique vòng 6 (agent độc lập, 27 ảnh): 29/40 · P0 = 0 · P1 = 2.** Ba P1 vòng 5 xác nhận đã sửa. P1-a (việc con giao tay hiện tên mục "Sự kiện" thay tên việc — lỗi tôi gây khi sửa vòng 5): ĐÃ SỬA, tự kiểm bằng ảnh. P1-b (việc chính SOS "Đã hoàn thành" trong khi Tuyến còn 2 bước mở, hạn đỏ): GIỮ theo N91 — hoàn thành việc chính không đóng việc con, việc con giữ hạn riêng nên vẫn báo quá hạn; chủ SP 01/12 đã bảo bỏ dải "Hoàn thành · còn n việc con". Nếu muốn chặn Hoàn thành khi còn bước mở thì là đổi luật — để PTA / chủ SP quyết. P2 đã sửa: chữ "sau ngày thi" đè ngày ở Lịch MT; dòng gộp trống Chi tiết; ô Nội dung PA lô ghi rõ sẽ chép cho từng HV. P2 / P3 còn lại cho session code: dấu cảnh báo ở HV chưa lưu khi lô lỗi một phần · góc tiêu đề panel lúc ⓘ lúc ⋯ · "+ Task" và "+ Giao việc" · vài tên việc còn là danh từ · Kết quả PA lô có / không Ghi nhanh.

**Chủ SP chốt P1-b (vòng 6):** giữ N91; việc chính đã Hoàn thành mà còn việc con mở thì ghi "còn n việc con" ngay cạnh nút Đã hoàn thành. Đã vẽ.

**Chủ SP 02/12:** (1) nút trạng thái: chưa xong ghi "Đang làm" (vòng rỗng, xám), bấm thì thành "Hoàn thành" (✓ xanh), nền trong suốt cả hai — bỏ nút nền xanh đặc "Đã hoàn thành". (2) Khối đầu panel HAI HÀNG cố định: hàng 1 = trạng thái (+ "còn n việc con") bên trái, Khẩn cấp bên phải; hàng 2 = Phụ trách · Hạn · Theo dõi ba cột đều, nhãn trên giá trị.

**Chủ SP 02/12 (lần 2):** bố cục hai hàng ba cột còn thưa và xấu → khối đầu panel là MỘT dải ô đều có vạch chia: Trạng thái · Phụ trách · Hạn (+ nút Khẩn ngay cạnh ngày, khớp nhãn Khẩn cạnh hạn ở danh sách) · Theo dõi; nhãn trên, giá trị dưới. Việc không có nút trạng thái: ba ô. Ở 375: lưới 2 × 2.

**Chủ SP 02/12 (lần 3, nguyên văn):** "Trạng thái một mình 1 bên, hàng đầu phụ trách + theo dõi, hàng 2 hạn + khẩn cấp, vị trí sao cho hợp lý nhìn k bị khó chịu" → khối đầu panel: ô Trạng thái đứng riêng bên trái (cao hai hàng); bên phải hàng 1 = Phụ trách · Theo dõi, hàng 2 = Hạn · Khẩn cấp; nhãn cùng bề rộng nên giá trị hai hàng thẳng cột. Thay bố cục dải 4 ô ở dòng trên.

**Chủ SP 02/12 (nguyên văn):** "để khẩn cấp ngay cạnh hạn đi" → nút Khẩn cấp nằm trong ô Hạn, ngay sau ngày.

**Chủ SP 02/12 (nguyên văn):** "nhớ là bảng công việc bên trái vẫn phải như thế này đấy nhé mấy ảnh kia hơi khác — số bên phải chữ bên trái" → bảng nhóm ở mọi bề rộng (1440 / 1280 / 375) đều tên nhóm bên trái, số bên phải; bỏ kiểu xếp chồng số trên – chữ dưới khi danh sách hẹp.

**Chủ SP 02/12 (nguyên văn):** "đừng để xuống 3 dòng, chấm bài để xuống dòng rồi co lại 1 chút cũng ok" → tên nhóm trong bảng nhóm tối đa hai dòng; cột co theo độ dài chữ (ô tên ngắn hẹp lại, ô tên dài rộng ra).

**Chủ SP 02/12 (nguyên văn):** "Đang theo dõi + chờ duyệt chia đôi phần còn lại nhé" → khi bảng nhóm xuống hai hàng, hai ô Đang theo dõi và Chờ duyệt chia đều phần còn lại của hàng sau các nhóm việc.
