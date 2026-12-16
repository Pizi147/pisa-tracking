# Rà Công việc theo UX — kế hoạch sửa (17/12)

Các lỗi trong `01-loi.md` được gom theo **chỗ sửa chung**. Mỗi nhóm ghi lỗi nào đã có PR nhận, lỗi nào cần PR mới hoặc mockup mới. Phần cuối đề xuất phép kiểm bất biến tự động.

## 1. Bảng gom

| Nhóm | Chỗ sửa chung | Lỗi | Đã có PR? | Cần |
|---|---|---|---|---|
| A | `web/src/ui/KhungPanel.tsx:463-486` (đầu panel, lối về) + thân panel việc con báo `duongCha.onClick` | RC07 | **PR-20b** (N242), đang code | Không thêm. PTA soát ảnh PR-20b phải có cả `019-b2`, `038`, `044`, seed `043` (mở việc TVV từ tuyến vi phạm). |
| B | Lô Trao đổi với PH: `HoTroHocVienTab` / thẻ em | RC08 ② (một lối vào tuyến) · RC13 phần việc đã xong ("Hạn: Chưa có hạn", "Chờ xử lý 0") · RC16 phần lặp chữ / số HV Bàn giao | **PR-20b** | Không thêm. |
| C | `web/src/modules/yThuc/KhoiTuyen.tsx` + tuyến Chuyển lớp (`server/src/yThuc/tuyen.ts`, `tuyenChinh.ts`) | RC01 (N245 + N240) · RC06 (U3 "Việc này", áp mọi tuyến) · RC02 (bấm bước TVV thì panel đóng) | **PR-28 + mockup v41** (N245 ③ đã ghi "áp MỌI tuyến") | **Bổ sung vào prompt PR-28: RC02** (link bước TVV trong tuyến Chuyển lớp phải mở `?viec=xem_viec:…`). Mockup v41 nên vẽ thêm thế "Việc này" ở **việc chính** và **việc đã xong**, không chỉ ở việc con. |
| D | Tuyến của việc đã xong, phía máy chủ (`mywork.ts` + hàm dựng tuyến theo việc) | RC04 (D6 cho Nhận thông tin, Bàn giao, Bàn giao môn, Bổ sung hồ sơ, Chốt lộ trình) | Chưa. PR-16 mới sửa Xử lý vi phạm | **PR mới "PR-33 · D6 mọi loại việc"** — xem mục 2. |
| E | Dòng em trong lô Xử lý vi phạm + cột lý do của lô | RC03 (dòng em làm được + Quay lại về lô) · RC08 ① (cột lý do "Vi phạm · WL 3", không chữ "chưa báo") · RC08 tên nhóm ↔ tiêu đề, bậc WL1 ↔ Report 1 | Chưa. N243 ① chưa có PR nhận | **PR mới "PR-34 · Lô: dòng em làm được"** — xem mục 2. |
| F | Chủ việc / sinh việc (máy chủ) | RC05 (chủ việc lệch khi HV chuyển lớp) · RC11 (việc MT cũ còn mà panel báo "không còn ô trống") · RC15 (BPXL thấy dòng Chốt lộ trình) · RC12 (mgmt: bấm bước anh em ra "không được giao cho bạn", trái N152) | Chưa | **PR mới "PR-35 · Chủ việc + quyền xem bước"** — xem mục 2. Rà sâu: `/code-review high` (logic máy chủ, quyền đọc). |
| G | Chân panel một mẫu + hạn + chữ tĩnh (`KhungPanel` chân, form Case / PA, `<Han>`) | RC10 (chân lưu dính cho Case / PA) · RC14 (NH4 "quá hạn") · RC16 (chân Bàn giao 4 thứ) · RC17 (câu tĩnh) · RC18 (ⓘ) · RC21 (chân 5 kiểu, ngày 2 định dạng) · RC09 (sau khi chủ SP quyết) | Chưa. PR-24 (chữ / câu chặn) chỉ trùng một phần với RC17 | **PR mới "PR-36 · Chân panel + hạn"**, chạy sau PR-20b vì cùng `KhungPanel`. Gộp RC17 / RC18 vào PR-24 nếu PR-24 chưa chạy. |
| H | Chữ bước đầu của tuyến chung | RC19 | Chưa | Làm cùng PR-33 (cùng hàm dựng tuyến). |
| — | Dữ liệu seed | RC20 | PR-29 (N239) | Kiểm lại sau PR-29. Không cần PR. |

## 2. PR mới đề xuất (số PR-33…36 là tạm — PTA đánh lại theo bảng PR chung)

Model gợi ý cho từng PR. Phương án B là Sonnet 5.5 high. Mọi PR dùng skill `karpathy-guidelines`. PR có giao diện thì gõ `/ponytail lite`, chạy impeccable `clarify` / `polish`, rồi `critique` + `audit` trước khi mở PR.

### PR-33 · D6 + tuyến chung cho mọi loại việc
- **Model:** Opus 5.5 · high.
- **Nhóm câu hỏi logic:** B4, D5, D6, U2, U5.
- **Mockup:** không cần (dùng lại khối Tuyến).
- **Lỗi:** RC04, RC19.
- **Tốc độ + compute:** không thêm request. Tuyến của việc đã xong dựng từ bản ghi đã có, giống PR-16.
- [ ] Mọi loại việc chính có tuyến ≥ 2 bước người, khi đã xong, vẽ đúng tuyến của lần đó: đủ bước · người · ngày. Không lùi về "Tạo việc · Máy → Thực hiện".
- [ ] Panel Nhận thông tin và Bàn giao đã xong chỉ có MỘT khối tuyến.
- [ ] Bấm bước "Thực hiện" không mở lại chính việc đang xem.
- [ ] Việc một bước giữ tuyến (N137); bước đầu ghi đúng nguồn sinh việc.
- [ ] Ảnh ma trận U8: loại việc × đã xong × GVCN / BPXL / Head / GV.

### PR-34 · Lô: dòng em làm được + cột lý do
- **Model:** Opus 5.5 · medium.
- **Nhóm câu hỏi logic:** C2, C3, U1, U4, U6.
- **Mockup:** không cần (dùng lại phần một em của panel lô). Chạy sau PR-20b.
- **Lỗi:** RC03, RC08 ① và phần tên / bậc.
- [ ] Mở một dòng em trong lô Xử lý vi phạm thì làm được ngay: chọn biện pháp, nút "Xác nhận xử lý". Đầu panel có "‹ Quay lại việc chính" về lô.
- [ ] Không còn chữ "· … yêu cầu" (N230); tên người ghi chỉ hiện một lần.
- [ ] Cột thứ hai của thẻ em là lý do một dòng ("Vi phạm · WL 3"). Không chữ "chưa báo" ở chân panel hay ở dòng.
- [ ] Tên nhóm ở danh sách = tiêu đề panel. Bậc (WL / Report) ở danh sách và panel lấy cùng một hàm.

### PR-35 · Chủ việc khi HV chuyển lớp + xem bước của người khác
- **Model:** Opus 5.5 · high.
- **Nhóm câu hỏi logic:** G1, G4, D1, H1, B3, F.
- **Mockup:** không cần.
- **Rà sâu:** `/code-review high` + `/security-review` (cổng đọc).
- **Lỗi:** RC05, RC11, RC12, RC15.
- **Tốc độ + compute:** cổng đọc theo tuyến dùng truy vấn tuyến đã có, không thêm câu cho từng bước.
- [ ] Việc Xử lý vi phạm còn mở khi HV chuyển lớp đi theo luật G1 (bảng `2026-12-13-n219-ra-soat-cong-viec/01-bang-ra-soat.md`). Dòng ở danh sách và Phụ trách ở panel dùng cùng hàm chủ việc. Thử trên bản chép thật với user 29 / 27.
- [ ] Việc "Nhập điểm MT cũ" chỉ sinh khi còn em thiếu. Panel mở ra lọc đúng em đó, kể cả em chưa đủ kỹ năng.
- [ ] Mgmt nhiều việc con: bấm bước anh em thì mở xem chỉ đọc (N152), không còn câu "không được giao cho bạn".
- [ ] BPXL không thấy dòng "Chốt lộ trình" của Head; nếu đúng là việc của BPXL thì đổi tên.

### PR-36 · Chân panel một mẫu + hạn
- **Model:** Sonnet 5.5 · high (phương án B: Opus 5.5 medium).
- **Nhóm câu hỏi logic:** U1, D2, D4.
- **Mockup:** không cần (theo mẫu chân của `KhungPanel`).
- **Lỗi:** RC09 (theo quyết định của chủ SP), RC10, RC14, RC16, RC17, RC18, RC21.
- [ ] Form Case / PA có chân lưu dính đáy panel. Nút lưu thấy ngay ở 1440 và 375.
- [ ] Mọi chân panel cùng một mẫu: [chữ còn thiếu ↑] + MỘT nút chính động từ.
- [ ] Không chữ "quá hạn" hay "quá hạn n ngày" trong panel / thẻ PA. Ngày qua `<Han>`, một định dạng.
- [ ] Bỏ "Ghi kết quả rồi bấm Xong", "Tự lưu khi rời ô", câu MT cũ, ⓘ cạnh "PA đang chạy".

## 3. Câu cần chủ SP quyết (PTA trình)

1. **RC09 — nút làm xong. ✅ Chủ SP 17/12 "Đồng ý": giữ công tắc, "Việc tiếp ›" thành nút phụ, đã ghi Kết quả mà chưa Hoàn thành thì nút chính chân panel là "Hoàn thành".** Công tắc "Đang làm / Hoàn thành" (N113) trông như nhãn; nút đậm ở chân lại là "Việc tiếp ›". Đề xuất: giữ công tắc, đổi "Việc tiếp ›" thành nút phụ, và khi đã ghi Kết quả mà chưa Hoàn thành thì chân panel hiện nút chính "Hoàn thành".
2. **RC16 — bộ đếm "0 / 500" ✅ Chủ SP 17/12 "Bỏ bộ đếm" (giao PR-24 cùng việc bỏ trần 500 N138)** ở Nhận xét bàn giao: bỏ theo N138 (không giới hạn chữ), hay giữ vì đây là nhận xét bàn giao chứ không phải Mô tả / Kết quả?
3. **Đề xuất từ critique (đổi bố cục, cần mockup).** Đầu panel có một dòng vị trí "Chuyển lớp CP FT 150 › Việc này: BPXL nhận thông tin (3/10)", và khối Tuyến (dạng gọn) đưa lên ngay dưới đầu panel thay vì nằm cuối. Nếu chủ SP muốn thì giao luôn cho mockup v41 cùng N245 — không làm riêng.

## 4. Phép kiểm bất biến tự động (đề xuất, kiểu `prN222BatBien`)

### 4a. `prU8BatBien.tests.ts` — máy chủ, câu [M]
Chạy trên DB của bộ kiểm. Lặp mọi loại việc trong `NHOM_VIEC_MAY` × mọi người có việc. Lệch đã biết thì ghi vào `DANG_SUA`, kiểm ngược như N222.

| Mã | Bất biến | Bắt lỗi |
|---|---|---|
| U8-D6 | Việc đã xong của loại có tuyến ≥ 2 bước người: tuyến trả về ≠ tuyến chung `[Tạo việc, Thực hiện]`, đủ người + ngày ở mọi bước đã xong | RC04 |
| U8-U2 | Mỗi payload panel có đúng MỘT tuyến. Không có tuyến con theo em trong phần bảng em | RC01 |
| U8-B3 | Mọi bước tuyến có `href` phải là `?viec=…` hoặc `?theo-doi=…`. Gọi API mở việc bằng người xem phải trả 200 ở chế độ chỉ đọc, không 403, không dòng rỗng | RC02, RC12 |
| U8-G1 | Với mỗi dòng ở `/my-work`: `ownerId` của dòng = người Phụ trách mà API panel trả về | RC05 |
| U8-H1 | Việc `missing_data` (`lich-su:`) còn mở thì có ít nhất một em thiếu điểm trong lượt đó | RC11 |
| U8-U5 | Payload panel không có hạn rỗng (`han == null` thì không có trường Hạn). Việc đã xong không có số đếm 0 ("Chờ xử lý 0") | RC13 |

### 4b. `scripts/bam-thu-cong-viec.mjs` — mở rộng phần [B] bằng Playwright
Nền là kịch bản rà này (`chup.mjs` ở scratchpad: ma trận ô, đo U1 / U2 / U3 / B2 / D4). Đề xuất đưa vào repo dưới dạng `scripts/ma-tran-cong-viec.mjs`, chạy trên seed, ngày demo 14/09.
- **U1:** nút chính (`[data-nut-chinh]` — cần thêm thuộc tính này ở web) nằm trong khung nhìn ở 1440 và 375.
- **U3:** đúng một `li[aria-current=step]` trong khối tuyến khi người mở có bước trong tuyến; không có nhãn "Đang ở bước này" ở bước người khác.
- **U4:** việc con có đúng một nút "‹ Quay lại việc chính", không có chữ "Việc chính:" trần.
- **B2:** bấm mọi `button.tb-lk` thì URL còn `?viec=`, panel mới có nút ‹ quay về.
- **D4:** không cuộn ngang ở cấp panel (bỏ qua lưới điểm cuộn bên trong).

Không thêm thuộc tính nào ngoài `data-nut-chinh`. Các phép đo còn lại đọc DOM sẵn có.

## 5. Thứ tự

1. PR-20b (đang chạy) → PR-34, PR-36 (cùng `KhungPanel` / lô: nối tiếp nhau).
2. Mockup v41 duyệt → PR-28 (cộng RC02 + đề xuất mục 3.3 nếu chủ SP chọn).
3. PR-33 và PR-35 chạy song song với nhóm 1 (máy chủ, khác tệp). PR-33 làm trước vì là D6, chủ SP đã nhắc lâu (N238).
4. Phép kiểm 4a vào cùng PR-33 (U8-D6, U8-U2, U8-U5) và PR-35 (U8-B3, U8-G1, U8-H1). Phép 4b vào PR-36 (cần `data-nut-chinh`).
