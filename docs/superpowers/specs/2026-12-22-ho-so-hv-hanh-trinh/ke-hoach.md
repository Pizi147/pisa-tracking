# Kế hoạch · Hồ sơ HV mới (bản C, `thiet-ke/v57/ho-so-hv.html`)

> **Người làm:** phiên "PTA Design UI/UX" (`local_9752be68-a7d3-4ef3-99a1-ad3e13d18661`). Opus 5.6 · high; phương án B: Sonnet 5.6 · high.
> **Skill:** `thiet-ke` gọi đầu tiên (loại B, mockup đã duyệt nên vào từ bước 5); `karpathy-guidelines` + `ponytail` lite khi viết code; `dataviz` trước Phần 3. Skill bị cấm ở K15 thì không gọi.
> **Đọc kèm:** `thiet-ke.md` cạnh tệp này (khung, trạng thái, quyền, thao tác giữ). Kế hoạch này không chép lại, chỉ ghi điều đã quyết thêm.

**Mục tiêu:** Hồ sơ HV theo bản C đã duyệt 23/12 (N354), mỗi lúc một lộ trình, giữ đủ thao tác đang có.

**Cách làm:** chỉ giao diện web và một hàm thuần có phép kiểm. Bảy phần dựng khối mới từ những đường API đang có, phần 8 chạy lại tất cả với lộ trình cũ. Không thêm đường API, không thêm câu SQL.

**Nhánh:** `giao-dien-dong-bo`, chung với đồng bộ toàn web; luật nhánh ở `../2026-12-23-dong-bo-giao-dien/ke-hoach.md`. Không mở PR, không gộp khi cả nhánh chưa xong.

**Duyệt ảnh:** chủ SP 23/12 xem sáu ảnh cặp mockup | web của phần 1–7 và trả lời "Đúng ý rồi". Đã nêu ba chỗ cố ý khác mockup: biểu tượng "Cần chú ý" theo bộ của Công việc, hộp Liên hệ không có dòng Phụ huynh, phần gập "Lớp đã học" ở tab Hành trình. Chưa duyệt: phần 8 (lộ trình đã đóng, Nhận xét cuối), nền sáng, và việc gộp nhánh.

## Luật bao trùm

1. **Không sửa `server/src` ngoài thư mục `tests/`; ở `shared/` chỉ thêm một tệp `shared/domain/catLoTrinh.ts`** (đặt ở đó để phép kiểm nạp được). Thiếu dữ liệu thì ghi vào "Chuyển PTA" của `kiem-ke.md` và nhắn PTA, không tự tính quyền hay luật ở web.
2. Chữ, nút, ô theo cờ máy chủ trả về (`viewer.*`, `sua`, `coTheChon`, `xemYThuc`, `khongXemCase`). Thiếu cờ thì coi như không được sửa.
3. **Panel công việc giữ bố cục** (N372 bổ sung): không sửa bố cục tệp nào ở `web/src/modules/congViec/`.
4. Không bỏ thao tác nào ở bảng mục 7 của `thiet-ke.md` và bảng "Thao tác mục 7 chưa kể" bên dưới. Mọi tham số địa chỉ mà `docThamSoHoSo` (`shared/domain/duongHoSo.ts`) đọc phải mở đúng chỗ như nay, kể cả `?ban-giao=`; `?giai-doan=` chỉ còn mở tab Hành trình.
5. Màu qua token, không viết mã màu trong tsx. Tối và sáng; 1440, xem lại 1280; không làm 375.
6. Mọi chữ mới đi qua `t()` và có bản tiếng Anh như các màn khác.
7. Không ghi tên thật HV vào tệp, không commit ảnh, không DB thật, không `.env`, không deploy.

## Dữ liệu: đã có đủ (trả lời mục 9)

Trang đang tải `GET /students/:id?cycleId=` và `GET /students/:id/y-thuc?pham-vi=tat-ca`; tải trước `GET /students/:id/bai-tren-lop`. Kế hoạch đồng bộ từng ghi PTA làm phần máy chủ riêng: **đã tra code, không cần nữa**.

| Cần | Lấy ở đâu | Điều phải biết |
|---|---|---|
| Kỳ vọng, điểm, nhận xét từng Mock Test | `attempts[]`: `expectation, overall, bands, diemKn` (W1 / W2 tách), `nhanXet, weekStart, sosLevel, chot, vangCu, doiKyNang, status` | Chỉ của lộ trình đang chọn. Khoá thường: `skills, tyLeTong, nguongDat`; `expectation`, `bands` là null |
| Bài trên lớp, cả lộ trình cũ | `bai-tren-lop` → `bai[]`: mọi lớp HV từng học | Không có mã lộ trình: cắt theo khoảng `startedAt … endedAt` của `cycles[]`. Hàm cắt đặt một chỗ, Phần 3, 4 cùng dùng |
| Case + phương án | `bangKyNang.rows[].cases[]`: `id, title, status, sosLevel, trangThaiV4, viecTiep, nguoiLam, luot, plans[]` (`name, performer, status, startedOn, completedOn, lastOutcomeLabel, lastNote`) | Gồm mọi Case của lộ trình đang chọn và **mọi Case còn mở ở lộ trình khác** (`carriedOver`). `cases[]` cho thêm `attemptId, cycleId` theo cùng `id` |
| Việc của người khác | `dauHoSo.viec = { cuaBan, nguoiKhac }`, máy chủ đã trả cả hai, web mới vẽ `cuaBan` | Mỗi việc: `key, loai, chu, kyNang, caseId, paId, han, gio, gap, quaHanNgay, nut, mo, nguoi{id,ten,vai}, cuaBan` |
| Chờ ai chọn bước tiếp | `dauHoSo.buocTiep`; trong khung: `nguoiChon` của `GET /cycles/:id/buoc-tiep` | Việc này chỉ nằm ở `cuaBan` của người giữ, nên người khác đọc từ đây |
| Ý thức theo lộ trình | `y-thuc` → `viPham[]` (`cycleId, occurredOn, ten`) và `dongThoiGian[]` loại `xu-ly` (`nhan, ngay, viPhamIds`) | Lần xử lý không có mã lộ trình: nối qua `viPhamIds` |
| Lớp, chuyển lớp, tạm dừng | `enrollments[]`; `dauHoSo.thongTin.khoangDung[]` | Cắt theo khoảng ngày của lộ trình |
| Overall khi gõ | `roundToHalf`, `goiYSauThi` ở `shared/domain/tongKetLoTrinh.ts` | Không viết hàm thứ hai |
| Hoàn tác bước tiếp kèm Case | `DELETE /cycles/:id/buoc-tiep`; đổi lớp ngay: `POST /cycles/:id/buoc-tiep/hoan-tac-doi-lop` | Máy chủ đã mở lại đúng Case vừa tự đóng. `/cycles/:id/lo-trinh/hoan-tac` là việc khác (sửa nhãn LT ghi nhầm) |
| Dòng kết quả của lộ trình cũ, quyền sửa nhãn lộ trình | `GET /students/:id/lo-trinh`: `ketQua, huong, buocTiep, suaLt, route` | `cycles[]` không có các trường này. Vẽ tab ngay từ `cycles[]`, dòng kết quả điền sau; chỉ gọi khi HV có lộ trình đã đóng hoặc đã thi |
| Lớp đã học, đọc bàn giao, hồ sơ lớp cũ | `GET /students/:id/hanh-trinh`: `chuong[]` | Chỉ gọi khi mở phần gập "Lớp đã học" ở tab Hành trình |

Các đường máy chủ giữ nguyên hết, không gỡ đường nào ở nhánh này.

## Thao tác mục 7 chưa kể (rà từ code 23/12), phải giữ

| Nay ở đâu | Đặt ở đâu |
|---|---|
| Bấm ngày thi để chốt / sửa ngay (`DongThongTin`, `lichThi`) | mốc Dự kiến thi ở Đường tới Target; khoá không có Target thì ở thông tin chung |
| "Đề xuất sửa" khi thiếu Target (`deXuatTarget`) | cùng chỗ Target |
| Bấm Ý thức ở thông tin chung | giữ, mở tab Ý thức & Phối hợp |
| Mini Test của khoá thường: Ghi kết quả, Mở Case (`MiniTestO`) | trên cùng tab Học thuật như nay |
| Báo Case từ bảng Case (`onReport`, theo `canReport`) | đầu bảng Case |
| Ô Thi thật cạnh Overall, có "thi lại L · S" (`daThi.layLai`) | khối Overall và Đường tới Target; dòng Thi thật ở kiểu Bảng |
| Sửa nhãn LT1 / LT2 / RF ghi nhầm của lộ trình cũ (`TenLoTrinh`, theo `suaLt`), có Hoàn tác | tên lộ trình ở thông tin chung: bấm là đổi (trên tab thì bấm là chọn lộ trình) |
| "Đọc bàn giao", "Hồ sơ lớp ›" của lớp cũ (`ChuongLop`) | phần gập "Lớp đã học" dưới bảng Hành trình |
| "Tổng kết", Bước tiếp của lộ trình cũ (`CacLoTrinh`) | hàng Thi thật của lộ trình đang chọn |

## Năm ý mục 10: PTA trả lời

1. **Đổi bước tiếp khi lộ trình mới đã học:** luật có sẵn, không chặn. Lộ trình mới còn trắng thì gỡ; đã có dữ liệu thì **giữ lộ trình và dữ liệu**, chỉ đổi lựa chọn. Web chưa biết trước trường hợp nào, nên thay câu "<lộ trình> đang học sẽ bỏ" bằng "<lộ trình> chưa có dữ liệu thì được gỡ; đã có thì giữ lại". Nút Hoàn tác theo `hoanTacDuoc`; máy chủ trả 409 thì hiện nguyên câu của máy chủ.
2. **Target mới thấp hơn điểm đã đạt:** không nhắc. Máy chủ đã gợi ý sẵn Target, không có luật nào đòi (K1, K3).
3. **"Chưa liên hệ được":** N100 đã bỏ kết quả này, máy chủ trả 400. Bỏ lựa chọn đó khỏi khung: chưa gọi được thì ghi vào ô Kết quả, việc vẫn mở, hạn giữ; xong bấm Hoàn thành.
4. **Việc Trao đổi với PH:** như mockup, chỉ TVV thấy ở Cần chú ý. GVCN, Head xem ở tab Ý thức & Phối hợp.
5. **"Nhận xét cuối":** khoá thường dùng nhận xét ở Đánh giá đầu ra (`GET /classes/:id/danh-gia-dau-ra`, chỉ tải khi mở khoá đã xong; sửa bằng `PUT …/:studentId` khi `coTheGhi`). Fast Track không có trường này: không vẽ ô.

## Tệp

| Tệp (`web/src/modules/students/`) | Việc |
|---|---|
| `StudentDetailPage.tsx` | Giữ: tải dữ liệu, đọc địa chỉ, panel, menu ⋯. Phần thân thay bằng các khối dưới |
| `shared/domain/catLoTrinh.ts` (mới) | Hàm thuần, không đọc web: cắt bài, Case, vi phạm, lần xử lý, lớp, khoảng dừng theo một lộ trình; xếp Case và Ý thức vào từng Mock Test |
| `hoSo/HangLoTrinh.tsx` · `hoSo/DuongToiTarget.tsx` · `hoSo/CanChuY.tsx` (mới) | Phần 1, 2 |
| `hoSo/DiemKyNang.tsx` · `hoSo/BieuDoHaiDuong.tsx` (mới) | Phần 3 |
| `hoSo/BangCase.tsx` (mới) · `TienDoTrenLop.tsx` (sửa) | Phần 4 |
| `hoSo/BangHanhTrinh.tsx` (mới) | Phần 5 |
| `hoSo/KhungThiThat.tsx` (mới) · `useThiThat.ts` (mới, tách từ `congViec/PanelSauThi.tsx`) | Phần 6 |
| `DauHoSo.tsx`, `HanhTrinh.tsx`, `HanhTrinhKyNang.tsx`, `BieuDoD.tsx`, `CacLoTrinh.tsx` (`ChuongLop.tsx` giữ) | Gỡ phần không còn ai dùng ở Phần 8, sau khi `grep` cả `web/src`, `scripts`, `server/src/tests`. `toneHuong`, `chuKetQuaGon`, `DongCacLoTrinh` còn nơi khác dùng thì giữ |

Phép kiểm máy chủ có đọc chữ / lớp của các tệp trên: `pr6cPanelAp`, `prBang0`, `prDauVao`, `prDich`, `prEn`, `prHsm`, `prMauKq`, `prPR39`, `prS6fB`, `prVaiA`, `prVaiB`, `thanhPhanChung`, và `scripts/man-gv.json`, `scripts/do-khung.mjs`. Đỏ vì đổi khung thì trỏ phép kiểm sang khối mới và ghi lý do; không xoá điều nó đang giữ.

## Các phần

Mỗi phần: dựng → `npx tsc -p tsconfig.web.json --noEmit` → `kiem.mjs --tu 1280 --bo 63,19 <tệp vừa sửa>` → mở đúng màn một lần → một commit. Phần 1 trước; 2–7 đổi thứ tự được; 8 cuối.

### Phần 1 · Màu và khung trang
- [ ] `DESIGN.md` V2 dòng 180: thêm "Ở Hồ sơ HV, hồng `--mt` là màu dữ liệu Mock Test, xanh `--lop` là màu bài trên lớp (N354, N362)"; giữ câu "hồng không mang nghĩa lỗi / SOS".
- [ ] `index.css`: `--mt` `#ee6aa2` tối / `#d6337c` sáng; `--lop` `#5aa5e0` tối / `#2f7fc0` sáng. Khai ở cả hai khối màu.
- [ ] Đầu trang, các dải Chờ duyệt / Tạm dừng / Sắp chuyển lớp, hàng lộ trình (`cycles[]` + `/lo-trinh`, đếm "n Case mở" từ `cases[]`), thông tin chung, ba tab.
- **Xong khi:** đổi lộ trình đổi cả trang và địa chỉ `?lo-trinh=`; 7 lộ trình ở 1280 cuộn trong hàng, tab đang chọn nhìn thấy; đủ mục ⋯ theo vai như trước.

### Phần 2 · Số đầu trang
- [ ] Overall + Kỳ vọng + Thiếu nhiều nhất; thiếu kỹ năng ghi "3/4 kỹ năng", không so (N13).
- [ ] Đường tới Target từ `baseline`, `attempts[]`, `cycle.target`, `cycle.examPlan`, `sauThi`. Khoá thường: không có Target thì không vẽ đường.
- [ ] Cần chú ý, thứ tự: `cuaBan` → `nguoiKhac` (ghi tên, nút "Xem") → Case còn mở chưa có trong hai nhóm trên (so theo `caseId`; người lấy ở `nguoiLam`) → "Chờ <tên> chọn" khi `buocTiep` chưa chọn và người xem không chọn được. Việc Trao đổi với PH chỉ hiện với phía TVV. Bấm mở đúng panel như thanh việc nay (`viecSangPanel`).
- **Xong khi:** một Case không hiện hai dòng; người không làm được không thấy nút làm; không có việc thì không có khối.

### Phần 3 · Điểm từng kỹ năng
- [ ] Gọi `dataviz` trước. Bảng kỹ năng bên trái, biểu đồ hai đường bên phải, công tắc Biểu đồ / Bảng, `3 tháng / Toàn bộ`, nhận xét của lần đo đang chọn hiện sẵn.
- [ ] Đường xanh chỉ lấy bài có `band`. Không nối qua `khoangDung`. Lượt `cancelled` không vẽ. Điểm Speaking chéo (`/s-expert`) giữ như nay.
- [ ] Báo cáo PH, xuất, mở phiếu Test từ điểm: đặt ở nhận xét lần đo.
- **Xong khi:** `?dot=` và `?kn=` mở đúng lần đo và kỹ năng; số trên biểu đồ bằng số ở kiểu Bảng và ở phiếu Test; dùng bàn phím đi được giữa các điểm.

### Phần 4 · Case và Tiến độ trên lớp
- [ ] `BangCase`: Tuần · Nguyên nhân · Phương án · Kết quả · Người làm · Mở. "Mở" gọi `NganCase` đang có.
- [ ] Tiến độ trên lớp: xếp lại hình ảnh, giữ `FormTienDo` và `KetQuaBai` (hồ sơ lớp cũng dùng). Sửa / xoá theo cờ `sua` từng dòng (N263), có Hoàn tác.
- **Xong khi:** vai không xem Case (BPXL) không thấy bảng Case; ghi một bài ở lộ trình đang học xong thì chỉ tải lại bài lớp.

### Phần 5 · Hành trình
- [ ] `BangHanhTrinh` dựng từ `catLoTrinh.ts`, mở tab không gọi máy chủ. Case xếp theo `attemptId` (lấy từ `cases[]` cùng `id`); Case tạo tay không có lượt thì xếp vào Mock Test gần nhất không sau ngày mở; chưa có Mock Test nào thì vào hàng Đầu vào.
- [ ] Ý thức xếp vào khoảng từ Mock Test đó tới trước Mock Test sau. Chuyển lớp và Tạm dừng là hàng mảnh.
- [ ] Nút Tổng kết mở khung thi thật ở bước 2; tên Mock Test mở Hồ sơ Mock Test như nay.
- [ ] Phần gập "Lớp đã học" dưới bảng, đóng sẵn: dùng lại `ChuongLop` y nguyên, bấm một lớp thì chọn lộ trình của lớp đó (nút "Xem trục tuần" đổi chữ "Xem lộ trình"). Không có trong `v57`: chụp cho PTA xem khi xong phần này.
- [ ] Bỏ so với trang cũ, ghi vào `khop-khac.md`: chọn giai đoạn, trục tuần, xem gọn. Chủ SP đã bảo hành trình "chỉ nên tập trung vào trong một lộ trình" (N354); trục theo tuần đã có ở biểu đồ hai đường.
- **Phép kiểm** `server/src/tests/hoSoCatLoTrinh.tests.ts` (nối vào danh sách phép kiểm như các tệp khác): Case có lượt vào đúng hàng · Case tay vào hàng gần nhất trước nó · Case của lộ trình khác không lọt vào bảng · vi phạm và lần xử lý của lộ trình khác không lọt · hai lộ trình sát ngày không đếm trùng một bài · lộ trình chưa kết thúc (`endedAt` null) vẫn lấy tới hôm nay.

### Phần 6 · Khung thi thật
`PanelSauThi` là bản duy nhất ghi điểm thi thật, Công việc, Lịch thi và hồ sơ lớp cùng dùng. Vì panel công việc giữ bố cục, làm **một bộ luật, hai bố cục**:
- [ ] Tách phần tải, kiểm ô, lưu, hoàn tác của `PanelSauThi` sang `useThiThat.ts`. `PanelSauThi` gọi lại hook này, **nhìn và bấm y như cũ**. Một commit riêng, chưa đổi gì khác.
- [ ] `KhungThiThat`: Nhập điểm → Tổng kết (`GET /lo-trinh/:id/tong-ket`, chỉ khi lộ trình đã đóng; chưa đóng thì lấy từ hồ sơ) → Bước tiếp (thân `PanelBuocTiep`, `PanelLoTrinhMoi`). Chỉ Hồ sơ HV mở khung này: `?viec=thi-that`, `?tong-ket=`, `?buoc-tiep=`, Cần chú ý, hàng Thi thật, mục "Kết quả thi thật" trong ⋯.
- [ ] Đủ như bản cũ: Không thi, KET / PET thang Cambridge không có Bước tiếp, lưu thiếu kỹ năng, Lịch sử + khôi phục, Tuần dạy, Hẹn / Huỷ hẹn, Học lại, sửa từng ô bước tiếp.
- [ ] Khung ba bước cho Công việc: ghi thành một đề xuất ở `v60` để chủ SP chọn, không làm ở đây.
- **Xong khi:** lưu lỗi thì chữ còn nguyên và không báo xong; đóng rồi mở lại còn lựa chọn dở; Hoàn tác trả lại Case vừa tự đóng; mở từ Công việc giống hệt trước (ảnh cặp).

### Phần 7 · Ý thức & Phối hợp, Liên hệ
- [ ] Xếp lại `StudentYThucSection` / `PhoiHopHocVien` theo mục 3b; panel Xử lý, Ghi kết quả giữ nguyên. Hộp Liên hệ gom SĐT, email, ngày sinh, lần báo PH gần nhất, nút Sửa.
- [ ] Bỏ "Chưa liên hệ được" theo ý 3 ở trên. Để trống Kết quả thì báo "Còn thiếu Kết quả".
- **Xong khi:** BPXL chỉ thấy Phối hợp, không có lệnh gọi `y-thuc`; `?case=`, `?viec=` từ chuông mở đúng việc.

### Phần 8 · Lộ trình cũ và mọi trạng thái
- [ ] **N391:** dải "Sắp chuyển" có nút **Đổi ngày** trước **Huỷ quyết định**, mở panel Chuyển lớp đang có. Hiện khi `nut` có `huy-lenh` và có `lopDich`. Bấm thử: đổi tuần rồi Lưu, dải ghi tuần mới, Hoàn tác về tuần cũ; quyết định chốt ở Cuối khoá đổi tuần thì hướng giữ nguyên; GVCN không thấy nút.
**Chờ Đợt 13 vào main và đã kéo về nhánh** (cờ `chiXem`, `loTrinh{nhan, dong, choDiem, chiXem}`, `coTheNhapThiThat` mở cho GV lớp cũ, N363); nhãn "Chỉ xem" ở Đợt 14.
- [ ] Chạy lại phần 1–7 với lộ trình đã đóng; dòng "Ghi vào <tên lộ trình>, lộ trình đã xong" ở mọi chỗ ghi; Nhận xét cuối theo ý 5.
- [ ] Đủ trạng thái mục 5 của `thiet-ke.md`; gỡ khối cũ; viết `khop-khac.md` (khung → khối → ảnh, bảng thao tác TRƯỚC → SAU).
- **Xong khi:** mục 12 của `thiet-ke.md`, trừ lượt bấm thử: gộp vào lượt cuối của cả nhánh.

## Dễ hỏng nhất, phải thử tay

1. HV có hai lớp cùng lúc hoặc chuyển lớp giữa lộ trình: bài, Case không mất và không đếm hai lần.
2. Lộ trình FT đi liền sau khoá thường: đổi tab không giữ lại kỹ năng của lộ trình trước (khoá thường có kỹ năng khác L / R / W / S).
3. Đổi tab lộ trình thật nhanh: số của lộ trình trước không hiện dưới tên lộ trình sau.
4. Đang gõ điểm thi thật mà trang tải lại nền: chữ không mất.
5. HV chưa có lộ trình, hoặc chưa có Mock Test nào: trang vẫn mở, không khối rỗng.

## Tốc độ + compute (K18)

Mở trang: thêm đúng một request nhỏ `/lo-trinh`, chỉ với HV có lộ trình đã đóng hoặc đã thi, gọi sau khi trang đã vẽ. Mở tab Hành trình: bớt `/hanh-trinh` và `/lo-trinh`. Không đường API nào thêm câu SQL (`/students/{hv}` đang sát trần 90). Khoá thường đã xong: thêm một request Nhận xét cuối, chỉ khi mở khoá đó. Biểu đồ và khung thi thật tải lười (`lazyHop`). Đo số request trước / sau khi mở hồ sơ và mở từng tab, ghi vào `khop-khac.md`.

## PTA giữ

Mọi thứ ở "Chuyển PTA"; đưa Đợt 13, 14 vào main và báo để kéo về; xếp lượt check; rà code cuối nhánh; gửi chủ SP duyệt ảnh; gộp.
