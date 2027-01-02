# Đợt 90 · Mô tả nói đủ, kỹ năng luôn L R W S, hạn Chọn bước SOS (N621 đến N625)

02/01/2027. **Chủ SP đã duyệt** (N622 đến N625 ở `plan.md`). Hai phiên code, hai nhánh, không chung tệp; 90b gộp nhánh 90a, chạy một lượt `npm run check` đầy đủ, mở một PR. **CÓ migrate** (90a: một khoá mốc ngày trong `demo_config`, không sửa dòng cũ). Chỗ duy nhất đổi bố cục là một dòng gập theo mẫu có sẵn (N573), không cần trang mẫu.

| Phần | Việc | Tệp được sửa |
|---|---|---|
| **90a** | 1 cột L R W S · 2 bỏ dòng đếm kỹ năng · 3 hạn Chọn bước SOS 2 ngày | `BangMockTest.tsx`, `BangSosLop.tsx`, `shared/domain/soSos.ts`, `shared/domain/sos.ts`, `server/src/migrate.ts`, `platform/cauHinh.ts`, `seed/duLieuNen.ts`, `ops/kiemSauInit.ts`, `shared/huongDan/gv.ts`, `shared/i18n/en/dot42b.ts`, `n434.ts`, phép kiểm đang có của các tệp này |
| **90b** | 4 đến 9: Mô tả | `server/src/worklist/` (`dongMacDinh.ts`, `giaoViec.ts`, `mywork.ts`, `moTaChinh.ts`), `server/src/classes/lienPhongBan.ts`, `yThuc/baoPhTvv.ts`, `web/src/modules/congViec/` (`PanelBaoPhNhieu.tsx`, `PanelViec.tsx`, `KhoiGiaoViec.tsx`), tệp i18n mới, phép kiểm mới `prDot90b.tests.ts` |

Cần sửa tệp của phần kia thì nhắn PTA Plan. Model: Opus bản mới nhất · high (phương án B: Sonnet bản mới nhất · high).

## 90a

### 1. Cột kỹ năng ở Hồ sơ lớp › Mock Test luôn L · R · W · S (N622)
- `BangMockTest.tsx`: `cotCua` bỏ `.sort(...)` và tham số `cuaToi`; nơi gọi bỏ phần tính môn người xem dạy, biến không còn ai dùng, chú thích "môn người xem dạy đứng trước". `cuaToi` của `chuCho` nghĩa khác (bài chờ mình chấm): không đụng. Bấm tên cột để xếp vẫn như cũ.
- Phép kiểm đỏ trước, đặt cạnh `42b1-6` (`prDot42b1.tests.ts`).
- Mở lại một lần các bảng PTA chưa đọc được trên màn: Tổng hợp, Kết quả, Báo cáo PH của lớp FT; lớp ELE, FOU, Ôn thi; Phân tích; Kế hoạch Test; lưới nhập điểm. Chỗ nào đổi thứ tự theo người xem thì sửa luôn.
- Giữ: dải điểm trong Mô tả SOS (kỹ năng thiếu nhiều đứng trước, mẫu chủ SP duyệt 03/12), lớp KET, PET (L, S, R, W, chủ SP đặt 29/11).

### 2. Bỏ dòng "4 → 4 kỹ năng" (N624)
- `soDotSos`: cùng mức SOS thì `phu: null`. "Tiến bộ", "Không tiến bộ" vẫn tính như cũ; "SOS 1 → SOS 3" giữ. Gỡ câu Anh không còn dùng ở `dot42b.ts`. Sửa phép kiểm đang đòi chữ này.
- Ô còn một dòng chữ: soi hàng trong bảng có lệch giữa không (B31).

### 3. Việc "Chọn bước SOS": hết ngày thứ hai sau ngày SOS chốt (N625, sửa N434)
- `HAN_CHON_BUOC_NGAY` 1 → 2, chỉ cho việc sinh từ ngày lên bản. Việc sinh trước giữ + 1 ngày, kể cả việc đã xong: số liệu đúng hạn cũ không đổi (N325).
- Mốc theo đúng mẫu đang có `KHOA_HAN_DOT35` / `datMocHanDot35` / `theoHanDot35`: khoá mới `dot90_han_chon_buoc_da_chay`, giá trị là ngày lên bản. Đủ năm chỗ: `sos.ts`, `cauHinh.ts` (câu `MOC_HAN` thêm một khoá, không thêm câu; mã mới chạy trước migrate thì mọi việc giữ hạn cũ), `migrate.ts`, `duLieuNen.ts` (DB mới: rỗng), `kiemSauInit.ts`. Kiểm web có nhận mốc không: nơi nào web tự tính `hanPhoiHop('chon_buoc_sos')` thì phải ra cùng ngày với máy chủ.
- Nhánh `laChonBuoc` trong `hanPhoiHop` là chỗ tính duy nhất; rà mọi nơi gọi (`quaHan.ts`, `sosCha.ts`, `tuyen.ts`, `hanChuyenLop.ts`, `viecDaXong.ts`, `moBuocQuaHan`) ra cùng một ngày. Hạn người dùng tự đặt vẫn thắng.
- Hàm đêm `moBuocQuaHan` chỉ mở đủ bước khi đã qua hạn mới. Hạn các bước sau khi mở tuyến không đổi (N480 ①).
- Hướng dẫn `gv.ts` dòng "Chọn bước: hết hôm sau, …" thành "Chọn bước: hết 2 ngày sau ngày chốt SOS, quá hạn hệ thống mở đủ bước." và câu Anh ở `n434.ts`.
- Phép kiểm: chốt thứ Hai thì hạn thứ Tư; chốt 23:30 giờ VN tính đúng ngày; chốt trước mốc giữ thứ Ba; đêm thứ Tư chưa mở, đêm thứ Năm mở; SOS về tạm rồi chốt lại tính từ lần chốt mới (N541). Các chỗ `+ 1` ở `prN434.tests.ts` đổi theo. Chạy migrate hai lần trên bản chép `mig.sqlite` (K22).

## 90b

Chữ người gõ luôn thắng câu tự điền. CVXL vẫn không thấy mức SOS, bậc, số vi phạm. Mọi câu có bản Anh. Dòng 1, 1b, 3, 4 của `ra-mo-ta.md` chủ SP bảo **giữ như nay**: không đụng.

### 4. Trao đổi với PH · Chuyển lớp, nhiều HV (dòng 2, `PanelBaoPhNhieu.tsx`)
- **Ô Mô tả** (nay không có), chỉ đọc, không tên HV: mỗi lớp mới một cụm, đếm HV của chính panel, bỏ HV đã bỏ việc.
  - Một lớp mới: `TVV báo PH: 3 HV chuyển CP FT 131 → **CP FT 143** từ W1 JAN 2027.`
  - Nhiều lớp: `TVV báo PH: 2 HV chuyển CP FT 131 → **CP FT 142**, 3 HV chuyển CP FT 131 → **CP FT 143**, từ W1 JAN 2027.` Khác tuần thì ghi tuần sau từng cụm. Nhiều lớp cũ cũng tách cụm.
- **Dòng gập "Mô tả việc chính"** trên đầu, trước Mô tả, gập sẵn, đúng mẫu `MoTaChinhGap` (N573). Mở ra là danh sách ĐỦ HV của lần chuyển, kể cả HV của TVV khác: `CP FT 131 · 5 HV`, rồi mỗi HV một dòng `Tên → CP FT 143 · W1 JAN 2027`, xếp theo lớp mới rồi theo tên. Panel có HV của nhiều lần chuyển thì mỗi lớp cũ một đoạn trong cùng dòng gập. Mô tả việc chính có chữ người gõ hoặc tệp thì hiện cùng chỗ.
- Danh sách đọc từ quyết định chuyển lớp đang hiệu lực (cùng tập HV với việc chính, `lenhDemHv`), không đọc chữ đã lưu: HV huỷ thì mất, HV thêm thì có.
- Chỉ hiện cho người mở được việc chính; người khác không thấy tên HV ngoài phạm vi. Phép kiểm quyền bắt buộc.
- Dữ kiện đi cùng đường đọc đang có của panel, tối đa thêm một câu.

### 5. Mô tả của chính việc chính Chuyển lớp phải đủ tên
PTA kiểm trên bản sao: 10 việc chính nhiều HV thì 5 việc không có tên HV nào, vì `moTa` trong `lienPhongBan.ts` rút gọn khi cả nhóm cùng lớp mới, tuần, hướng, lý do. Sửa: nhánh đó giữ các dòng chung, thêm danh sách tên HV. Một HV thì giữ như nay. Chữ người đã sửa không bị ghi đè (`theoQuyetDinh`). Việc cũ không sửa dữ liệu: dòng gập ở mục 4 đã đủ tên. Rà nơi khác đọc `note` này (chuông, Tuyến, danh sách) không bị dài ra.

### 6. Bàn giao cả lớp ghi sai lớp mới (dòng 5, LỖI)
`lopDichCua` (`dongMacDinh.ts`) chưa bỏ HV tạm dừng, nên việc Bàn giao của CP FT 131 kể cả CP FT RF 01. Dùng cùng điều kiện với panel của Đợt 89 (N539 ①). Phép kiểm đỏ trước. Hàm này cũng dùng cho Bàn giao môn: kiểm cả hai.

### 7. Năm việc đang trống Mô tả (dòng 6 đến 10)
| Việc | Câu |
|---|---|
| GVCN · Xác nhận cấp bậc vi phạm HV cũ (`khai_bac`) | `GVCN chọn bậc vi phạm của HV trước khi có trên web, để lần tiếp theo xử lý vi phạm được nâng đúng bậc.` (chữ của chủ SP) |
| Head · Xét kỳ vọng sau lên FT (`kyvong`) | `Head chọn Đạt hay Không đạt kỳ vọng đầu ra cho 8 HV đã lên **CP FT 148**, theo điểm MT0. 2 HV chờ điểm MT0.` Không ai chờ thì bỏ câu sau |
| Head · Xếp lịch MT còn thiếu (`thieu-mt`) | `Head xếp MT2 cho HV lớp **MB FT RF 14**.` (chữ của chủ SP, không thêm lý do) |
| Head · MT sau ngày thi (`mt-thi`) | `Head dời MT2 của HV lớp **UB FT 16** về trước ngày thi, hoặc xoá MT2.` |
| Admin · Theo dõi Báo cáo PH (`bc-dot`) | `Admin nhắc GV viết đủ Báo cáo Final W4 DEC của 2 lớp.` |

- Khoá dòng ở `PanelViec.tsx` (`KHOA_NHAC`); dữ kiện đã có ở dòng việc (`mywork.ts`), không thêm câu ở `/my-work`.
- Việc không do vai trong câu giữ thì chủ ngữ theo người giữ, như các loại khác (`chuNgu`). Ô Mô tả cùng kiểu mọi panel; không tạo thêm quyền sửa.

### 8. Giữ
Panel một HV giữ câu N619 (Đợt 89). Xếp lịch meeting, Kết quả meeting, Tình hình học tập: không đổi.

### 9. Gộp và kiểm
1. Chờ PTA Plan nhắn 90a xong, gộp nhánh của 90a vào nhánh mình, rồi gộp `origin/main`.
2. Đọc lại Mô tả trên bản sao dữ liệu, một HV và nhiều HV, tiếng Việt và tiếng Anh.
3. `npm run check` một lượt (tắt vite và máy chủ thử trước), đủ EXIT 0 và mọi bước `kiem-*`. Mở PR, không tự gộp: nhắn PTA.

## Tốc độ + compute
Việc 1 và 2: không đổi request. Việc 3: thêm một khoá vào câu đọc mốc sẵn có. Việc 4: tối đa một câu ở panel nhiều HV. Việc 7: 0 câu. `/my-work` và hàm đêm ghi số câu trước, sau trong mô tả PR.

## Ảnh gửi chủ SP (1440, tên HV giả trong tài liệu, ảnh không commit)
Mock Test mở bằng GV Speaking và GV Writing · bảng SOS đã bỏ dòng đếm · Trao đổi với PH 3 HV, dòng gập đóng và mở · năm panel ở mục 7 · việc Chọn bước SOS với hạn mới.

## Câu hỏi logic (K19), mô tả PR có bảng `mã câu | trả lời | phép kiểm` cho 90a mục 3, 90b mục 4 và 6.

## Việc để sau
Bản Manual và tin nhắn gửi nhân viên 02/01 còn ghi hạn Chọn bước "hết hôm sau": sửa khi bản này lên web.
