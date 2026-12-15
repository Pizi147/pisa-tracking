# PR-32 · Đổi người chấm bài đã thi (N225) — khớp / khác

Theo `01-thiet-ke.md` (cùng thư mục). Không đổi bố cục: tên ở khối Phụ trách của panel chấm thành ô bấm ▾ theo mẫu sẵn có (ô Phụ trách việc giao tay, `o-bam`),
mở hộp nhỏ `HopNho` như Đổi người phụ trách (`OPtGhiDe`). Không cần mockup mới (thêm ô theo mẫu sẵn có — plan.md 1.3b).
Ảnh bấm thử ở scratchpad, không commit: `gv-cu-*`, `gv-moi-*`, `head-*`, `qt-*`, `cx-*` (1440 + 375).

## Khớp thiết kế

| Ý thiết kế | Làm | Kiểm |
|---|---|---|
| Lựa chọn chỉ có khi bài đã thi và GV lúc thi ≠ GV đang dạy môn | `luaChonCham` (cùng lượt `nguoiGiuO`) | prN225 ① |
| Có dòng `doi_nguoi_cham` = nhóm theo GV đang dạy; xoá = về GV lúc thi | bảng mới, khoá (lớp, môn, tuần) | prN225 ②④ |
| Công việc, Nợ điểm, Lịch Test, quyền nhập, sổ nghĩa vụ đi theo | cùng hàm `nguoiGiuO` | prN225 ③④ |
| Ai bấm: người đang giữ, Head / GĐCN / QT chi nhánh lớp | `quanLyDoiCham` + người giữ; máy chủ ép | prN225 ④⑤ |
| Hai lựa chọn có nhãn "{tên} · GV lúc thi" / "{tên} · GV đang dạy môn {môn}" | `ODoiCham` | bấm thử GV cũ |
| Chọn là lưu, toast Hoàn tác | POST một lần; Hoàn tác = POST chiều ngược `hoanTac` | prN225 ④ + bấm thử |
| Hai người cùng bấm → báo, không đè | `nguoiGiu` lệch → 409 + tải lại | prN225 ⑤ |
| Chuông người nhận; quản lý bấm thì báo cả người bị chuyển | `notify` cùng `dedup_key` | prN225 ④⑤ |

## Khác / quyết định của người làm

- **CX chỉ thấy tên** (thiết kế cũ ghi CX đổi được): N52 thắng — PTA trả lời [XM] 17/12, đã sửa `01-thiet-ke.md` (#3026). CX gửi API thẳng → 403 (prN225 ⑤).
- **W1 / W2:** lớp thường gộp một nhóm `writing` (phân công một môn Writing); lớp FT giữ `writing1` / `writing2` riêng (FT phân công riêng từng phần).
- **Hoàn tác** gỡ chuông CHƯA ĐỌC của lần đổi (cùng khoá) thay vì gửi chuông mới; nhật ký `doi_nguoi_cham.hoan_tac`.
- **Ô đã có điểm không chuyển**: nhóm hết bài chưa chấm → 409. Sổ nghĩa vụ ô đã xong: như cũ (người lúc thi), trừ ô của nhóm đã chuyển mà chính GV đang dạy nhập → tính cho GV đang dạy.
- **Không bỏ lớp khỏi phân công cũ** của GV lúc thi: GV cũ vẫn thấy lớp tới khi hết bài như trước PR.
- **Sau lưu** đọc lại `/my-work` NGAY (bỏ hoãn T8 riêng thao tác này), panel giữ mở (`BaoDaGiao`). **Chuyển một phần** (PTA rà 15/12: GV giữ L R W, chuyển riêng L):
  máy chủ bỏ L khỏi dòng của GV cũ (cùng key) → panel dựng lại theo môn mới: Phụ trách một tên = người giữ việc, chip / dòng phụ / cột lưới chỉ R W; không lọc ở web (prN225 ⑧).
  Không dòng nhỏ "L · {người} chấm" cho nhóm vừa chuyển (PTA 16/12): toast + Hoàn tác đã báo, việc L nằm hẳn ở người nhận; không thêm trường máy chủ.
- **Speaking chấm chéo** không có lựa chọn (không theo GV lúc thi) — web không hiện ô, API trả 409.

## Bảng thao tác TRƯỚC → SAU

| Ai | Thao tác | TRƯỚC | SAU |
|---|---|---|---|
| GV lúc thi (đã rời môn) | Bài đã thi chưa chấm sau khi đổi GV | Luôn phải tự chấm (N71 Q2), không có đường giao lại | Bấm tên ở Phụ trách → chọn "GV đang dạy môn" → bài sang GV mới, Hoàn tác được |
| GV đang dạy | Nhận lại bài đã được chuyển | — | Việc chấm hiện ở Công việc, Lịch Test; bấm tên → trả lại "GV lúc thi" |
| Head / GĐCN / QT | Xử lý bài kẹt của GV đã rời môn | Chỉ nhắc GV cũ, hoặc tự nhập | Mở việc chấm của GV → bấm tên → chọn người chấm; cả hai GV có chuông |
| CX | Xem việc chấm | Thấy tên người chấm | Như cũ (chỉ thấy tên) |
| Mọi vai | Nhập điểm, Nhắc, mở panel chấm, Lịch Test | có | Giữ nguyên |

Không bỏ thao tác nào.

## Tốc độ + compute (bản chép `mig.sqlite` thật, cùng dữ liệu, main 4caed4ed0 → nhánh)

| Đường · người | Main | Nhánh |
|---|---|---|
| `/my-work` GV lúc thi (có nhóm đổi được) | 51 câu | 53 câu |
| `/my-work` GV đang dạy | 52 | 53 · 55 sau khi nhận nhóm |
| `/my-work` Head | 60 | 60 |
| `/cham/lich-test` GV · Head | 18 · 19 | 20 · 20 |
| `POST /doi-nguoi-cham` (đổi · Hoàn tác) | — | 29 · 27 |

Câu thêm là cố định (đọc bảng `doi_nguoi_cham` một lần mỗi request, chỉ khi có nhóm lúc thi ≠ đang dạy), không lớn theo số bài.
Trần ở `tocDoDuong.ts` `TRAN_DOI_NGUOI_CHAM` (seed: POST 32 · `/my-work` người nhận 60 → trần đo + 6), phép kiểm prN225 ⑦.
Migrate trên bản chép thật: chạy hai lần, lần hai không làm gì; bảng rỗng, không đụng dữ liệu cũ. Dữ liệu thật hiện có 3 nhóm đổi được (lớp 15 L / R, lớp 92 L).

## Bấm thử (Playwright tự viết, seed + tình huống đổi GV như prN225) — 27 / 27 đạt
GV cũ: ô ▾ → hộp hai lựa chọn → chuyển (POST 200 · 32 ms, toast + Hoàn tác, panel giữ mở) → Hoàn tác → chuyển lại, GV cũ hết ô · GV mới: ✓ ở "GV đang dạy" ·
chuyển MỘT PHẦN (GV cũ giữ L R W, chuyển L): panel GV cũ Phụ trách một tên, dòng phụ + cột chỉ R W, Head xem việc GV cũ cũng vậy; GV mới trả L → GV cũ một dòng đủ L R W cùng key ·
Head, QT (xem việc của GV): đổi được · CX: chỉ tên, không ô · 375: không cuộn ngang ngoài lưới điểm (lưới cuộn ngang sẵn có). Không lỗi trang.
Lỗi bấm thử bắt được và đã sửa: (1) "xem việc của GV" dựng việc theo góc nhìn GV nên CX thấy ô — `viecCuaNguoi` giờ lọc ô theo NGƯỜI XEM (thêm phép kiểm prN225 ③);
(2) hộp neo theo ô tên, ở 375 lòi khỏi panel — neo mép phải khối Phụ trách như hộp Đổi người phụ trách; chữ lựa chọn xuống dòng;
(3) PTA rà ảnh: chuyển một phần, panel GV cũ ghi Phụ trách = GV mới và còn cột L (danh sách hoãn tải khi panel mở) — Phụ trách theo người giữ việc, đọc lại danh sách ngay, panel dựng lại theo môn.
