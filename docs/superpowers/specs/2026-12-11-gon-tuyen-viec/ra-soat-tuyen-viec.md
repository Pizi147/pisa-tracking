# N204 — Rà soát B: tuyến việc + việc lẻ

Chỉ rà + đề xuất, chưa sửa code. Nguồn: đọc mã · bản chép thật `mig.sqlite` (chép 11/12 01:51, chỉ đọc) · tái hiện API trên DB demo (cổng riêng, đã tắt).
Phân loại: **[ĐK]** hiện trạng đã kiểm · **[ĐX]** đề xuất · **[H]** câu hỏi cho chủ SP.

## 1. Tóm tắt — 5 điểm thừa nặng nhất

1. **Mỗi HV một việc chính "Chuyển lớp · {HV}"** giao cho chính người ra lệnh (`lienPhongBan.ts:84–108` → `taoViecChinh`). Chuyển 15 HV → 15 dòng ở `/my-work` của Head, không có gì để làm. Bản thật: 15 việc chính chuyển lớp đang mở, hầu hết của một người, cùng một lần chuyển CP BE 73 → CP FT 150. [ĐK]
2. **Panel việc chính chỉ hiện "Giao việc · Thực hiện"** — lỗi HIỂN THỊ, không phải lỗi nối tuyến: máy chủ gửi `tuyen: {loai, khoa}` (`mgmttasks.ts:765`) nhưng `MgmtTasksPage.tsx:~289` luôn vẽ `tuyenViecDon` (`MucViecCon.tsx:37–48`) và không gọi `/tuyen/chuyen_lop/:khoa`. Tuyến đầy đủ đã dựng sẵn ở `tuyen.ts:626–663` (`dungChuyenLop`). [ĐK]
3. **Tuyến lẻ (Lộ trình mới, HV mới…) cũng tạo việc chính cho người bấm** + 2 việc con "GVCN / BPXL nhận thông tin" (`tuyenLe.ts`). Bản thật: 4 việc chính lộ trình mới = 12 dòng, chưa cái nào xong. [ĐK]
4. **"Bàn giao môn" (GVBM) không nằm trong tuyến chuyển lớp** — dòng "Bàn giao môn W1 · … → CP FT 138" không có đường về tuyến (thiếu L16). [ĐK]
5. **Compute nhân theo việc chính thừa:** Đang theo dõi (`giaoViec.ts:~2600–2625`) và hàm đêm `quetViecChinh` (`tuyenChinh.ts:217`) dựng tuyến cho **mọi** việc chính → chuyển 15 HV = 15 lần dựng cùng một tuyến. [ĐK]

Đã chốt (chủ SP 11/12, qua PTA Plan): **GIỮ BPXL Nhận thông tin khi chuyển lớp.** Tuyến chuyển lớp = Head xác nhận → GVCN / GVBM bàn giao · TVV báo PH · BPXL nhận thông tin.

## 2. Tái hiện trên demo [ĐK]

Head MB chuyển cả lớp MB FOU 12 (7 HV) → MB FT 105 (`POST /classes/6/transition`): ok 7, sinh **7 việc chính** (mỗi HV một).

| Vai | `/my-work` sau lệnh | Ghi chú |
|---|---|---|
| Head MB | +7 dòng "Chuyển lớp · {HV}" (cộng việc cũ thành 20 dòng chuyển lớp / 31 dòng; 110 ms) | `mine: true`, không có việc gì phải làm |
| GVCN lớp nguồn | +1 "Bàn giao 7 HV · MB FOU 12" | đã gộp theo lớp — tốt |
| GVBM | +1 mỗi nhóm môn "Bàn giao môn G+V · MB FOU 12" | gộp theo lớp × môn — tốt, nhưng ngoài tuyến |
| TVV | +1 "Trao đổi với PH · MB FT 105 · 3 HV" | gộp theo lớp đích — tốt |
| BPXL | +1 "Nhận thông tin · Chuyển lớp · MB FT 105 (7)" | gộp theo lớp đích — GIỮ (đã chốt) |

→ Phần thừa nằm ở **việc chính mỗi HV**; các bước con đã gộp theo lớp. Chưa bấm thử CX, Lead TVV, GĐCN, QT (không có việc chuyển lớp nào giao cho các vai này theo mã).

## 3. Bảng loại việc

Đếm trên bản thật: mở / xong / bỏ · "cũ" = đang mở, tạo trước 27/11 (> 14 ngày). Bảng `tasks` chỉ có từ deploy 10/12 nên chưa có việc chính nào > 14 ngày.

| Loại | Phát sinh | Ai làm | Đầu ra / xong khi | Chính / con | Quay lại (L16) | Trùng | Bản thật | Kết luận |
|---|---|---|---|---|---|---|---|---|
| Việc chính Chuyển lớp (`tasks`, `tuyen_loai=chuyen_lop`) | Mỗi lệnh chuyển = mỗi HV | Người ra lệnh | Không có đầu ra riêng | Chính | — | Trùng nhau theo lần chuyển | 15 mở · 0 xong | **SỬA**: một khung cho cả lần chuyển, không là việc cần làm (mục 4) |
| Việc chính tuyến lẻ (`tuyenLe.ts`: hv_moi, lo_trinh_moi, quay_lai, tam_dung, lop_moi, dung_hoc) | Bấm sự kiện; hv_moi / lo_trinh_moi tạo mặc định | Người bấm | Không có đầu ra riêng | Chính | — | Trùng việc con | lo_trinh_moi 4 mở · 0 xong | **BỎ** việc chính (mục 4) |
| GVCN nhận thông tin (tuyến lẻ) | Cùng lúc việc chính | GVCN | Biết HV mới / đổi lộ trình | Con | Có (cùng việc chính) | — | 4 mở | **GỘP** vào chuông, hoặc GIỮ nếu cần GVCN xác nhận [H2] |
| BPXL nhận thông tin (tuyến lẻ) | Cùng lúc việc chính | BPXL | Biết để xếp lịch | Con | Có | — | 4 mở | **GIỮ** (cùng lý do chốt ở chuyển lớp); việc con đứng riêng khi bỏ việc chính |
| Dừng học: TVV báo PH + BPXL gỡ lịch MT | Bấm Dừng học (mặc định tắt) | TVV, BPXL | PH biết · lịch MT gỡ | Con | Có | — | 0 | **GIỮ** "gỡ lịch MT" (có đầu ra: lịch); TVV báo PH GIỮ |
| Bàn giao GVCN (lô theo lớp nguồn) | Lệnh chuyển lớp | GVCN lớp nguồn | Ghi bàn giao HV | Con, tuyến chuyển lớp | Có trong tuyến; panel không hiện (điểm 2) | — | (tính khi đọc từ lệnh: 62 lệnh chờ) | **GIỮ** |
| Bàn giao môn (`viec_ban_giao_mon`) | Lệnh chuyển lớp | GVBM | Ghi bàn giao theo môn | Con nhưng **ngoài tuyến** | **Thiếu** | — | 6 mở · 13 xong | **SỬA**: đưa vào tuyến chuyển lớp + nút Quay lại |
| Trao đổi với PH (`viec_bao_ph` có `lenh_chuyen_id`) | Lệnh chuyển lớp | TVV (thay nếu HV chưa có TVV) | PH biết lớp mới | Con | Có trong tuyến | — | 59 mở · 13 xong · 3 bỏ | **GIỮ** (đúng luồng chủ SP) |
| BPXL Nhận thông tin chuyển lớp (`viec_nhan_tin` loai=chuyen_lop) | Lệnh chuyển lớp, gộp theo lớp đích | BPXL | BPXL biết lớp đích đổi sĩ số | Con | Có trong tuyến | — | 10 mở · 4 xong · 2 bỏ | **GIỮ** (chủ SP chốt 11/12) |
| Việc chính Đổi GV (`lienPhongBan.ts:466`, tuyến `dungDoiGv` `tuyen.ts:666`) | Đổi GV lớp | Người ra lệnh | Như chuyển lớp | Chính | — | — | 0 trong `tasks` | **SỬA** cùng kiểu chuyển lớp (một khung / lần đổi) |
| Nhận thông tin Đổi GV (`viec_nhan_tin` loai=doi_gv) | Đổi GV | BPXL | Biết GV mới | Con | Có | — | 3 xong | **GIỮ** (như chuyển lớp) |
| Bàn giao GV (`ban_giao_gv`) | Đổi GV | GV cũ | Bàn giao cho GV mới | Con | Có | — | 3 mở · 7 xong · **3 cũ** (22–23/11) | **GIỮ**; 3 cái cũ cần người phụ trách xem |
| Trao đổi PH khác (`viec_bao_ph` không lệnh) | Case / vi phạm / kết quả | TVV | PH biết | Lẻ / con Case | Có qua Case | — | 112 mở · 182 xong · 33 bỏ · **19 cũ** | **GIỮ** (PR A lo vi phạm tự xong) |
| Thi thật (`viec_thi_that`) | Lịch thi | GVCN / TVV | Ghi KQ thi | Lẻ | — | — | 9 mở · 10 xong | **GIỮ** |
| Bước tiếp (`viec_buoc_tiep`) | Ghi KQ cuối | GVCN | Chọn bước tiếp | Lẻ | — | — | 1 mở · 1 xong | **GIỮ** |
| Bàn giao lẻ (`viec_ban_giao`) · Xử lý (`viec_xu_ly`) | Sự kiện | GV | — | Lẻ | — | — | 1 xong · 1 mở 1 xong | **GIỮ** (ít, không thừa) |
| SOS (`sos_cases`) | GV / hệ thống báo | Người phụ trách | Xử lý xong | Chính | — | — | 311 open · 847 in_progress · 441 done · **187 cũ** | **GIỮ**; tồn đọng là chuyện dữ liệu, không phải tuyến thừa |
| Phương án Case (`case_interventions`) | Case | GV phụ trách | Kết quả PA | Con của Case | Có (Case một tuyến) | — | 186 planned · 703 started · **515 cũ** | **GIỮ**; số "cũ" lớn — đề nghị rà riêng (ngoài N204) |
| Phối hợp SOS (`sos_coordination_actions`) | SOS | Người được nhờ | Xong phối hợp | Con SOS | Có | — | 154 pending · 99 done · **39 cũ** | **GIỮ** |
| Chấm, Nhận xét, MT | Lịch / bài | GV | Có điểm / nhận xét | Tính khi đọc | — | — | chưa đếm (không lưu dòng việc) | **GIỮ** — không thuộc phạm vi thừa |
| Chốt ngày thi, Bổ sung hồ sơ, Chốt lộ trình, Xét lại, Xếp lịch MT | Sự kiện | — | — | — | — | — | 0 dòng | Không đổi (chưa phát sinh) |

## 4. Tuyến tối giản đề xuất [ĐX]

Nguyên tắc: việc chính là **khung tuyến**, không là việc cần làm của ai; tự xong khi mọi việc con xong; người ra lệnh thấy ở **Đang theo dõi**, không ở danh sách đang làm.

**Chuyển lớp / Lộ trình (cả lớp hoặc nhiều HV):**
```
Head xác nhận (= bấm chuyển, không là việc)
 ├─ GVCN lớp nguồn: Bàn giao {n} HV · {lớp nguồn}        (gộp theo lớp nguồn)
 ├─ GVBM: Bàn giao môn {môn} · {lớp nguồn}               (gộp lớp × môn, ĐƯA VÀO tuyến)
 ├─ TVV: Trao đổi với PH · {lớp đích} · {n} HV           (gộp theo lớp đích)
 └─ BPXL: Nhận thông tin · {lớp đích} ({n})              (gộp theo lớp đích — đã chốt GIỮ)
→ khung xong khi 4 nhánh xong
```
- Khung = **một cho cả lần chuyển**, khoá `lop_nguon_id:ngay_ra_lenh` (đã có cách gộp `lo` ở `tuyen.ts:642` / `gopLo`). Tình huống 15 HV cùng lớp: 15 việc chính → 1 khung; Head: 15 dòng → 0 dòng đang làm, 1 dòng Đang theo dõi.
- Panel việc chính đọc tuyến máy chủ (`/tuyen/:loai/:khoa`, đã có) thay `tuyenViecDon`.
- Mọi việc con có nút Quay lại khung. Đang thiếu: **Bàn giao môn**.

**Đổi GV:** như trên — khung một / lần đổi; con: Bàn giao GV (GV cũ) · TVV báo PH nếu cần · BPXL nhận thông tin.

**HV mới · Lộ trình mới (một HV) · Lớp mới · Quay lại · Tạm dừng:** **bỏ việc chính** của người bấm. Giữ BPXL nhận thông tin (việc đứng riêng); GVCN nhận thông tin → chuông, trừ khi GVCN có việc thật (H2).

**Dừng học:** giữ "BPXL gỡ lịch MT còn lại" (đầu ra: lịch) + "TVV báo PH"; không có việc chính.

## 5. Câu hỏi cho chủ SP (mỗi câu một khuyến nghị)

- **H1. Việc chính một khung cho cả lần chuyển (lớp nguồn × ngày), không nằm ở "đang làm" của người ra lệnh?** Khuyến nghị: **Có** — người ra lệnh chỉ thấy ở Đang theo dõi; khung tự xong theo việc con.
- **H2. Tuyến lẻ (HV mới, Lộ trình mới…): GVCN "nhận thông tin" là việc hay chuông?** Khuyến nghị: **chuông**; chỉ giữ việc khi GVCN phải làm gì đó (vd xếp chỗ, liên hệ PH) — chủ SP nêu nếu có.
- **H3. GVBM "Bàn giao môn" là bước của tuyến chuyển lớp?** Khuyến nghị: **Có**, nằm cạnh Bàn giao GVCN, có nút Quay lại (khớp luồng "GVCN / GVBM cập nhật thông tin bàn giao").

(Câu BPXL Nhận thông tin đã chốt GIỮ — bỏ khỏi danh sách hỏi.)

## 6. Ước giảm + compute [ĐX]

- **Số dòng:** mỗi lần chuyển n HV bỏ n dòng việc chính ở người ra lệnh (+0 khung ở đang làm). Mỗi sự kiện tuyến lẻ bỏ 1 việc chính + 1 việc GVCN (nếu H2 = chuông). Bản thật hôm nay: **15 + 4 việc chính + 4 việc GVCN = 23/27 dòng `tasks`**; 4 dòng còn lại là việc BPXL lộ trình mới (giữ).
- **`/my-work`:** Head đang tải mọi việc chính `mine` + dựng tuyến — bỏ việc chính mỗi HV cắt số dòng trả về tương ứng; số câu SQL không đổi nhiều (đọc theo lô), lợi chủ yếu ở dòng JSON + thời gian dựng.
- **Đang theo dõi + `quetViecChinh` (đêm):** dựng tuyến cho từng việc chính → n khung thay n×HV: với lần chuyển 15 HV, số lần `viecMoCuaTuyen` giảm 15 → 1. PR C phải đo trước / sau ở `tocDoDuong.ts`.

## 7. Việc thừa đang mở trên dữ liệu thật [ĐX]

- **Đóng hệ thống** (đánh dấu xong, ghi nguồn "N204 gọn tuyến", không xoá): 15 việc chính `chuyen_lop` + 4 việc chính `lo_trinh_moi` trong `tasks`. Việc con (bàn giao, báo PH) **giữ nguyên** — vẫn là việc thật; sau PR C chúng gắn vào khung mới theo khoá lô.
- 4 việc "GVCN nhận thông tin" của 4 lộ trình mới: chỉ đóng **sau khi** chủ SP chốt H2 (đóng = bỏ, lý do "chuyển sang chuông"). 4 việc BPXL lộ trình + 10 việc BPXL chuyển lớp đang mở: **giữ** (đã chốt).
- Làm bằng migration của PR C, thử trên bản chép trước (theo cách deploy). Không sửa tay trên DB thật.
- Ngoài phạm vi, nêu để biết: 3 `ban_giao_gv` mở từ 22–23/11 và 515 PA Case "cũ" — không phải việc thừa, là việc tồn; đề nghị PTA quyết có rà riêng không.
