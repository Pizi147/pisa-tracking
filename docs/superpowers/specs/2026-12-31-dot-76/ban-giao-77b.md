# Bàn giao Đợt 77b · Báo cáo PH, Hồ sơ lớp, Hồ sơ HV, khung SOS, nút Nhắc việc

Nhánh `claude/dot-77b-bao-cao-ho-so-73174b` (nền `fbe3d86cb`). Không PR, không push. PTA ghép rồi chạy check đầy đủ.
## Đã làm
- **17** nút Lưu thẳng mép ô nhập; Ctrl / ⌘ + Enter = "Lưu, sang HV kế".
- **17a** cụm Tham khảo gập ở ô viết từng kỹ năng: tuần trên lớp của kỳ + nhận xét Mock Test gần nhất; Chèn / ✓ Hoàn tác. Đường mới `GET /classes/:id/bao-cao-ph/tham-khao`.
- **18** đầu Hồ sơ lớp bỏ danh sách TVV; ai xem lớp cũng thấy "BPXL {tên}"; người gán được bấm tên để đổi.
- **19** bấm số Target là sửa tại chỗ (ô Lý do không bắt buộc), "✓ Đã lưu · Hoàn tác"; máy chủ bỏ bắt buộc lý do (N586).
- **20** thanh "Bạn cần làm" ở panel SOS, dưới Theo dõi, trên Mô tả (bước Tuyến đang chạy của mình + Case đang chờ mình).
- **21** nút Nhắc việc nép vào mép khi trang đã cuộn hoặc còn dòng bên dưới.
## Tệp
- Máy chủ: `classes/{baoCaoPh,chuDaGhi,classes}.ts`, `fasttrack/cycles.ts`, `routes/index.ts`.
- Web: `classes/{CumThamKhao,VietBc,TabBaoCaoPh,DauTrangLop,XepLichLop}.tsx`, `students/hoSo/{SuaTarget,DuongToiTarget}.tsx`, `congViec/{ThanhCanLam,PanelViec}.tsx`, `platform/NhacViec.tsx`, `index.css`.
- Ngoài danh sách được sửa (không nằm trong danh sách cấm): `students/{DauHoSo,StudentDetailPage}.tsx` (truyền ô Target), `scripts/man-gv.json` (sinh lại).
- Chữ Anh: `shared/i18n/en/{dot77b,vai1}.ts`, `en.ts`.
- Phép kiểm: mới `prDot77b`; đổi theo hành vi `prOv2b`, `prOv8b`, `prDot39e` (thiếu lý do không còn 400), `prDot42b1`, `thanhPhanChung` (bỏ TVV), `prVaiA`, `prDot39g`, `prNenTypoMau`, `tocDoDuong`.
## Thao tác trước → sau
| Màn | Trước | Sau |
|---|---|---|
| Viết Báo cáo PH | bấm "Lưu, sang HV kế" | giữ, thêm Ctrl / ⌘ + Enter |
| Viết Báo cáo PH | gõ tay | thêm Chèn / Hoàn tác từ cụm Tham khảo |
| Đầu Hồ sơ lớp | đổi người xếp lịch (BPXL, người gán) | giữ, tên BPXL là nút |
| Đầu Hồ sơ lớp | xem tên TVV | bỏ (N585 ⑥); TVV vẫn ở Hồ sơ HV |
| Hồ sơ HV | Target sửa qua Sửa thông tin | giữ, thêm bấm thẳng vào số |
| Hồ sơ HV, GVCN | Sửa thông tin → gửi đề xuất | giữ, thêm bấm số mở đúng panel đó |
| Panel SOS | tìm việc của mình trong Tuyến; nút "Tiếp · {kn}" | giữ, thêm thanh "Bạn cần làm" |
## Quyền
| Mã · câu | Trả lời | Phép kiểm |
|---|---|---|
| F3 · Ai thấy tên BPXL | ai xem được lớp | 77b-18a |
| F3 · Ai đổi BPXL (gọi API thẳng) | như cũ (`canGanXepLich`) | 77b-18b |
| F1, F3 · Ai đổi Target thẳng | như cũ; bỏ lý do không mở thêm quyền | 77b-19c |
| F3 · Ai đọc Tham khảo (chữ và số đếm) | theo từng HV × kỹ năng: xem được điểm lớp này, hoặc đang được giao viết ô đó và xem được một lớp HV đã học; người viết hộ chưa dạy HV nhận rỗng | 77b-17a3, rà4b |
| F3 · Gói phần có mang chữ không | không, chỉ số tuần + nhãn MT | 77b-17a1 |
## Sửa theo rà mã của PTA (nhánh `claude/dot-77b-sua`, cắt từ `claude/dot-76-gop`), mỗi lỗi một commit
- 1 Mock Test chỉ của lộ trình đang học trong đợt · 3 kỳ tháng đúng các tuần của tháng · 5 vắng chưa có điểm không tính · 6 ghi trước khi có điểm: xét tuần thi.
- 4 HV đổi lớp giữa tháng: lấy tuần ở mọi lớp HV học; GV lớp cũ đang được giao viết (N529) thấy cụm. Thêm tối đa 1 câu ghi danh, chỉ khi cần.
- 2 "Hoàn tác" chỉ ở dòng đã bấm Chèn, chỉ gỡ câu nút đó chèn (`classes/chenCau.ts`) · 7 Ctrl + Enter ngoài form không lưu.
- 8 Rời cửa sổ khi đang sửa Target thì chưa lưu; số không đổi mà có Lý do: giữ ô, báo "Chưa đổi Target".
- Bấm thật trên bản chép cho 2, 7, 8: đúng. Phép kiểm 7, 8 chỉ đọc mã nguồn (không có khung chạy trình duyệt).
## PTA đã quyết
- Lưới Sửa cả lớp: 77d đã sửa · gạch chấm Target, chữ 15 px: PTA ghi `DESIGN.md` · chỗ mẫu Báo cáo PH khác web mà kế hoạch không nêu: để nguyên web.
- Còn sót: `shared/huongDan/*` còn câu dặn ghi Lý do đổi Target.
## Chỗ khác mẫu
- Target: thêm ô "Lý do" (N586; mẫu vẽ trước quyết định này), nằm dưới cờ, thay dòng chênh lệch lúc đang sửa; đặt bên trái thì che điểm mốc trước.
- Tham khảo: người không viết được (chỉ đọc) không thấy cụm.
- Mock Test gần nhất chưa có nhận xét thì không lấy nhận xét bài cũ hơn.
## Số đo (bản chép, máy chủ thử, trung vị 31 lượt)
| Đường | Trước | Sau |
|---|---|---|
| `bao-cao-ph/phan` | 9–10 câu · 18–29 ms | 10–11 câu (+1 đếm, trần 15) · 24–32 ms |
| `bao-cao-ph/tham-khao` | chưa có | 6 câu, 33 dòng (trần 10 / 56) · 15–17 ms, gọi khi mở cụm lần đầu |
## Kiểm
- Sau sửa theo rà (trên nền nhánh chung): `typecheck` đạt; 60 tệp phép kiểm liên quan chạy chia lượt, đỏ 3, `tocDo.run` đỏ 1, chưa chạy `npm run check` đầy đủ.
- Bốn chỗ đỏ không thuộc phần sửa: `tocDo.run` TD4-a (ảnh chụp Công việc) và `prDot34` d34-6b (2 ca) đỏ y hệt khi để `baoCaoPh.ts` của nhánh chung; `prNenTypoMau` K-CHU-1 chỉ ra `BangDan.tsx:101` (tệp 77d).
- `ponytail:`: không có chú thích mới.
- `kiem.mjs --tu 1280 --bo 63,19`: 7 phải sửa · 14 nên xem, không sửa thêm: 5 "thiếu :focus-visible" (luật chung ở `index.css`, máy chỉ đọc tsx); 2 "div có onClick" là mã cũ (lớp phủ `NhacViec`, vỏ chặn sự kiện `XepLichLop`). Nên xem: trạng thái :active / :disabled, hai `autoFocus` (ô vừa bấm mở), màu / bề rộng cũ.
## Ảnh (scratchpad của 77b)
`C:/Users/Admin/AppData/Local/Temp/claude/s/110937936589/scratchpad/`: `mau-bc-tk.png` | `w-bc-tk.png` · `mau-lop.png` | `w-lop.png` · `mau-hs.png` | `w-hs.png` · `mau-hs-sua.png` | `w-hs-sua.png` · `mau-sos.png` | `w-sos.png`; thêm `w-hs-luu.png`, `w-hs-loi.png`.
## Để bấm thử cuối
- GV viết Báo cáo PH: mở Tham khảo, Chèn giữa câu, đang bôi đen, bấm đúp; Hoàn tác; Ctrl + Z; đổi HV rồi quay lại.
- Head sửa Target bằng phím (Enter, Esc, Tab sang ô Lý do); GVCN bấm số mở panel đề xuất.
- GVCN / TVV mở SOS của mình: bấm thanh "Bạn cần làm"; nhiều việc thì "Thêm n việc của bạn".
- Nút Nhắc việc ở trang ngắn (đứng ngoài) và trang dài (nép mép).
