# PR-59 · N274 + N273 c5, c7, d1, d2 — khớp / khác

Nguồn: `plan.md` N274 (chủ SP 18/12: bộ lọc Trạng thái luôn có, Góc nhìn mọi tài khoản ≥ 2 vai, "đừng phức tạp" — không ô chọn vai, Lưu trữ luôn có, Lead TVV / BPXL có ô chọn người, Admin giữ như cũ), N273 c5 · c7 · d1 · d2, N275 · kế hoạch `ke-hoach.md` PR-59. Không mockup (không đổi bố cục — thêm nút / link theo mẫu sẵn có, K10). Bấm thử mức ① ĐỦ (Công việc, quyền).
Ảnh (KHÔNG commit, K14) ở scratchpad session: `anh/truoc/`, `anh/sau/`, `bamthu/`.

## Sửa

| Mục | Sửa | Kiểm |
|---|---|---|
| N274 Trạng thái | Chưa hoàn thành · Đã hoàn thành · Tất cả luôn hiện: mọi vai, mọi cách xem (Của tôi · một người · Của GV / TVV / BPXL · Tất cả), cả khi danh sách trống / chưa có phạm vi. Nhóm chỉ có việc xong vẫn hiện tab khi lọc Đã hoàn thành / Tất cả. Không còn tab việc nào (vd TVV + Admin ở góc TVV) → giữ tab đầu trống, không rơi về Đang theo dõi | prN274-3, ảnh `tvv-admin-63-goc-tvv`, `admin-gv-59-goc-gv` |
| N274 Đã hoàn thành theo người | `/my-work/da-xong?nguoi=tat-ca` (mình + người trong phạm vi) · `?nguoi=gv` (người trong phạm vi, bỏ việc quản lý) — phạm vi = đúng tập người ô chọn người cho chọn (`nguoiPhamViViec`); nhân viên gửi `nguoi` → 403. Dòng người khác làm chỉ khi chi nhánh của dòng (lớp → `cn`) trong grant người xem; ô Chi nhánh đang chọn (`branchId`) lọc mọi dòng. Dòng người khác làm: cột Phụ trách = người làm (cả Speaking chấm chung đã chấm), mở như việc người khác (không "của tôi"). Việc tay (`viecTayXongCuaToi`) vẫn một câu cho nhiều người | prN274-2, tocDoDuong |
| N274 Góc nhìn | MỌI tài khoản ≥ 2 vai có "Góc nhìn" (vd TVV + Admin chọn Tư vấn viên / Admin); "Về {vai gốc}" = vai rộng nhất (`vaiGocCua`) | prN274-1, OV2a-8 |
| N274 Lưu trữ | "Lưu trữ ›" luôn ngay sau Trạng thái (cả chế độ gọn 1280), mang nhóm / chữ tìm / người đang xem; hai link cũ giữ | prN274-3 |
| N274 ô chọn người | Lead TVV "Của TVV" (việc người phụ trách giữ vai TVV), Lead BPXL "Của BPXL"; Admin giữ như cũ (không ô chọn người) | prN274-3 |
| c5 | Speaking chấm chung gập sẵn MỘT dòng "Speaking chấm chung · n bài", mở thì nhớ; bỏ câu tĩnh "chưa gồm Speaking chấm chung" | prN274-4 |
| c7 | Công việc + số menu: QT / CX (cả Lead TVV) mặc định "Tất cả", lần tự chọn vẫn thắng; ô Chi nhánh Công việc chỉ liệt kê chi nhánh trong quyền (máy chủ đã lọc theo grant) | prN274-5 |
| d2 | Không sửa: lần GET `/my-work` thứ hai là `React.StrictMode` chạy effect hai lần — chỉ bản dev; bản chạy thật một GET (badge và trang dùng chung) | đếm GET (scratchpad `demget*.mjs`) |
| d1 | Không tái hiện 1242 câu trên bản chép — xem [XM] | số đo dưới |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Quản lý xem Của GV / Tất cả, muốn xem việc đã xong | Không có bộ lọc Trạng thái | Có; Đã hoàn thành hiện việc người trong phạm vi đã xong, cột Phụ trách = người làm |
| Danh sách trống / chưa có phạm vi | Bộ lọc Trạng thái ẩn | Hiện; Đã hoàn thành vẫn tải việc xong của mình |
| TVV + Admin mở Công việc | Chỉ thấy nhóm Admin (Điểm, Báo cáo PH), việc TVV không có chỗ | Menu tài khoản "Góc nhìn": Tư vấn viên / Admin |
| Tìm việc xong cũ hơn 30 ngày | Link Lưu trữ chỉ ở cuối danh sách / hộp tìm | "Lưu trữ ›" luôn cạnh Trạng thái |
| Lead TVV / Lead BPXL lọc người | Chỉ Của tôi · Tất cả | Của tôi · Của TVV / Của BPXL · Tất cả |
| Speaking chấm chung | Mục mở sẵn + câu "chưa gồm Speaking chấm chung" ở đầu trang | Một dòng gập "Speaking chấm chung · n bài" |
| QT / CX mở Công việc | Chi nhánh mặc định = gợi ý máy chủ (một chi nhánh) | "Tất cả" (trong quyền) |
| Ô Chi nhánh Công việc | Mọi chi nhánh | Chỉ chi nhánh trong quyền (vai toàn hệ thống vẫn mọi chi nhánh) |
| Giữ nguyên | Ô chọn người, chọn một GV, Chờ duyệt, Đang theo dõi, Xem thêm, tìm, lọc lớp, panel việc, Hoàn tác, hai link Lưu trữ cũ, chi nhánh ở Tổng quan / HV & Lớp | Giữ |

## Người dùng bấm thử

Agent `nguoi-dung-bam-thu` (Opus 5.5): 15 tài khoản × 25 góc nhìn, TH-K · TH-E · TH-L (Lưu trữ) · TH-Z; ảnh scratchpad `bamthu/anh/`. 10 ổn · 13 khó · 3 thiếu · 1 thừa · 9 lỗi.
- Đã tự sửa (trong phạm vi): Đã hoàn thành nhiều người lọt việc chi nhánh ngoài quyền và không theo ô Chi nhánh (Head MB thấy UB / CP, bấm vào "Không có quyền") → lọc theo grant + `branchId` (prN274-2 thêm điều kiện); mất Trạng thái + Lưu trữ › khi không còn tab việc (63 góc TVV, 59 góc GV); cột Phụ trách "GV Speaking" ở Speaking đã chấm của người khác → tên người chấm.
- Ngoài phạm vi (có từ trước, gửi PTA): panel việc đã xong vẫn hiện Hạn đỏ ⚠ khi xong trước hạn; số tab nhảy khi mở panel ở Đã hoàn thành / Của tôi (lượt tải `/my-work?nguoi=tat-ca&cuaToi=0` không kèm chi nhánh); dòng Chuyển lớp / bàn giao đã xong không tên HV; "Không có việc quản lý nào của bạn" ở Của GV / Tất cả; "Chi nhánh" lặp trong hộp Lọc 1280; đổi góc nhìn sang Head / CX / GĐCN về Tổng quan (`session.tsx` điều hướng `/`).
- Cần chủ SP quyết: góc vai gốc = gộp mọi vai (33 ở "GĐCN" thấy số CX toàn hệ thống; Admin + GV ở "Admin" thấy việc GV, tab Tất cả · Đã hoàn thành trống trong khi đầu trang 57); 1280 Trạng thái nằm trong "Lọc"; CX không có ô chọn người; "Tất cả" (trạng thái) không gồm việc xong 8–30 ngày; tab vẫn đếm việc chưa xong khi lọc Đã hoàn thành.

## Tốc độ + compute

- `/my-work/da-xong?nguoi=tat-ca|gv`: 29–31 câu, 1 231–1 366 dòng (QL, QT, CX) — trần mới ở `tocDoDuong.ts` (câu 39–41, dòng 1 601–1 776). Một request như cũ; người phạm vi lấy từ tập ô chọn người (0 câu thêm cho Lead TVV: `ownerVai` đi cùng câu tên).
- `/my-work`: không đổi (Head 35: 61 câu / 338 ms; QT `tat-ca`: 76 câu / 1 111 ms trên bản chép).

## [XM] cho PTA

- d1: không tái hiện 1242 câu. Bản chép: `/my-work` Head 35 61 câu, QT 76 câu, lượt quét nền 87–104 câu. Nghi câu ghi trong GET → `xoaNho` xoá 'pc-active' làm lượt sau tính lại — cần log máy thật.
- Vai gốc null (làm việc bằng mọi vai) — "Về {vai gốc}" lấy vai rộng nhất.
- "Tất cả" ở Đã hoàn thành của Lead BPXL không lọc theo nhóm việc BPXL (như danh sách đang làm khi chọn Tất cả?).
- "Của TVV / BPXL" áp cùng luật việc gấp như "Của GV".
- c7: Lead TVV (vai `cx`) cũng mặc định "Tất cả"; chỉ áp ở Công việc + số menu, Tổng quan / HV & Lớp giữ như cũ.
- Không còn tab việc: tab giữ lại là tab đầu của thứ tự chung ("Chấm bài" cả với TVV) — đề xuất tab theo vai đang nhìn.
- Đã hoàn thành nhiều người: dòng người khác không rõ chi nhánh (không lớp, không `cn`) bị bỏ — quyền trước.
