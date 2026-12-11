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
| GVCN nhận thông tin (tuyến lẻ) | Cùng lúc việc chính | GVCN | Biết HV mới / đổi lộ trình | Con | Có (cùng việc chính) | — | 4 mở | **GIỮ** (H2 chốt 11/12) |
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

**HV mới · Lộ trình mới (một HV) · Lớp mới · Quay lại · Tạm dừng:** **bỏ việc chính** của người bấm. Giữ BPXL nhận thông tin (việc đứng riêng); Giữ GVCN nhận thông tin là việc (H2 chốt).

**Dừng học:** giữ "BPXL gỡ lịch MT còn lại" (đầu ra: lịch) + "TVV báo PH"; không có việc chính.

## 5. Câu hỏi cho chủ SP — ĐÃ CHỐT 11/12

**Chốt (chủ SP qua PTA Plan 11/12):** H1 **Đồng ý** (một khung / lần chuyển, chỉ ở Đang theo dõi) · H2 **GIỮ** GVCN nhận thông tin là **việc** (không đổi thành chuông) · H3 **Đồng ý** Bàn giao môn vào tuyến. Phần này PR C làm.

- **H1. Việc chính một khung cho cả lần chuyển (lớp nguồn × ngày), không nằm ở "đang làm" của người ra lệnh?** Khuyến nghị: **Có** — người ra lệnh chỉ thấy ở Đang theo dõi; khung tự xong theo việc con.
- **H2. Tuyến lẻ (HV mới, Lộ trình mới…): GVCN "nhận thông tin" là việc hay chuông?** Khuyến nghị: **chuông**; chỉ giữ việc khi GVCN phải làm gì đó (vd xếp chỗ, liên hệ PH) — chủ SP nêu nếu có.
- **H3. GVBM "Bàn giao môn" là bước của tuyến chuyển lớp?** Khuyến nghị: **Có**, nằm cạnh Bàn giao GVCN, có nút Quay lại (khớp luồng "GVCN / GVBM cập nhật thông tin bàn giao").

(Câu BPXL Nhận thông tin đã chốt GIỮ — bỏ khỏi danh sách hỏi.)

## 6. Ước giảm + compute [ĐX]

- **Số dòng:** mỗi lần chuyển n HV bỏ n dòng việc chính ở người ra lệnh (+0 khung ở đang làm). Mỗi sự kiện tuyến lẻ bỏ 1 việc chính (H2 chốt GIỮ việc GVCN). Bản thật hôm nay: **15 + 4 việc chính = 19/27 dòng `tasks`**; 8 dòng còn lại là việc GVCN / BPXL nhận thông tin của lộ trình mới (giữ).
- **`/my-work`:** Head đang tải mọi việc chính `mine` + dựng tuyến — bỏ việc chính mỗi HV cắt số dòng trả về tương ứng; số câu SQL không đổi nhiều (đọc theo lô), lợi chủ yếu ở dòng JSON + thời gian dựng.
- **Đang theo dõi + `quetViecChinh` (đêm):** dựng tuyến cho từng việc chính → n khung thay n×HV: với lần chuyển 15 HV, số lần `viecMoCuaTuyen` giảm 15 → 1. PR C phải đo trước / sau ở `tocDoDuong.ts`.

## 7. Việc thừa đang mở trên dữ liệu thật [ĐX]

- **Đóng hệ thống** (đánh dấu xong, ghi nguồn "N204 gọn tuyến", không xoá): 15 việc chính `chuyen_lop` + 4 việc chính `lo_trinh_moi` trong `tasks`. Việc con (bàn giao, báo PH) **giữ nguyên** — vẫn là việc thật; sau PR C chúng gắn vào khung mới theo khoá lô.
- 4 việc GVCN + 4 việc BPXL nhận thông tin của lộ trình mới + 10 việc BPXL chuyển lớp đang mở: **giữ** (H2 + chốt BPXL).
- Làm bằng migration của PR C, thử trên bản chép trước (theo cách deploy). Không sửa tay trên DB thật.
- Ngoài phạm vi, nêu để biết: 3 `ban_giao_gv` mở từ 22–23/11 và 515 PA Case "cũ" — không phải việc thừa, là việc tồn; đề nghị PTA quyết có rà riêng không.

---

# Vòng 2 — các tuyến còn lại (11/12)

Chủ SP: "đã rà soát các tuyến công việc khác nữa chưa? nhiều lắm đấy, rà hết đi". Phần chuyển lớp / đổi GV / tuyến lẻ đã chốt (H1–H3) và PR C làm, nên vòng này không rà lại.
Phần của session A chỉ ghi nhận, không đề xuất: theo dõi Case, "Bạn đã ghi", tuần MT gốc, vi phạm tự xong.
Cách làm: đọc `mywork.ts` (28 nhóm việc trong `WorkGroupKey` + `GROUP_META`), `yThuc/tuyen.ts`, `sosCha.ts`, `phoiHop.ts`, `baoPhTvv.ts`, `duyet/loaiYeuCau.ts`. Đếm trên bản chép thật (chỉ đọc). Gọi `/my-work` theo 9 vai trên demo (cổng riêng, đã tắt).

## V2.1 Tóm tắt — 8 điểm thừa nặng nhất

| # | Điểm | Số thật | Đề xuất |
|---|---|---|---|
| 1 | **Chuông trùng việc, gần như không ai đọc.** 14 ngày qua có 3 807 chuông, đã đọc 129 (3 %). Nguồn chính: "Có kết quả" (chuông theo dõi) 969 · "Chờ duyệt" 408 (đọc 0) · "Đã có bàn giao" 317 · "Đổi hạn" 248 · "Báo Head" 153. | `notifications` | SỬA [Q5] |
| 2 | **Thẻ "Báo Head" (`bao_len_*`) chưa từng được Head xử lý.** 255 thẻ; 0 thẻ có người duyệt; 220 thẻ tự đóng "Việc gốc đã xong / Case đã xoá / Đổi luật"; 35 thẻ còn chờ. Mỗi thẻ còn kèm 1 chuông "Báo Head". Thẻ không có đầu ra riêng: đầu ra là việc gốc xong. | `yeu_cau_duyet` | BỎ [Q1] |
| 3 | **"GĐCN/CX ghi kết quả họp" sinh trước khi có lịch họp** (N91: hai phần Meeting sinh ngay lúc lên SOS). 35 việc mở, **0 xong**. Trong đó 22 việc chưa có lịch họp (Xếp lịch còn mở), 13 việc có lịch nhưng không ghi ngày giờ. Một người giữ 27 việc. | `meeting_phan` | SỬA [Q2] |
| 4 | **Việc chính "SOS · {HV}" nằm ở danh sách đang làm của GVCN kể cả khi GVCN hết việc** (cùng kiểu lỗi chuyển lớp). Mỗi HV một dòng, không gộp theo lớp. Demo: GVCN lớp MB FT 101 có 10 dòng SOS. Bản thật: 44 lượt SOS mở, trong đó 6 lượt GVCN không còn việc con nào. | `sos_coordination_actions`, `viec_sos_cha` | SỬA [Q3] |
| 5 | **Case không có PA đang chạy mà vẫn "đang theo dõi".** 193 Case `in_progress` không còn PA mở: 143 Case chưa từng có PA, 50 Case chỉ còn PA đã xong. Ngoài ra 135 Case cũ thuộc nhóm này. | `sos_cases` | SỬA (kiểm luật đóng Case) |
| 6 | **Mô tả Case chặn PA quy chế** (N8). Theo định nghĩa trong mã (Case chưa có `case_issues` vai `primary`): 237 Case mở chưa mô tả. Trong đó 128 Case quá 14 ngày, không PA chạy, kèm 57 PA `planned` đang chờ; 71 Case trong số đó **không có hạn** (`han_xac_nhan` trống). *(Bản đầu vòng 2 đếm theo `mo_ta_luc` ra 150 / 74 — đã sửa.)* | `case_issues`, `sos_cases` | [Q6] — GIỮ N8 |
| 7 | **Trao đổi với PH không gộp theo em.** 22 em có 2–4 việc mở cùng lúc (chuyển lớp, vi phạm, Kết quả Progress, Phối hợp SOS). 19 việc cũ đều là vi phạm, 13 việc trong đó của một TVV; 5 em đã có việc mới hơn. | `viec_bao_ph` | GỘP [Q4] |
| 8 | **"Trao đổi với PH · Kết quả Progress" (TVV) và "Viết Báo cáo PH" (GV) cùng đầu ra "PH biết kết quả Progress".** Việc TVV có 47 mở / 16 xong; 39 việc mở > 14 ngày (đây chính là "39 Phối hợp cũ"). | `viec_bao_ph`, `bao_cao_ph` | [Q7] |

## V2.2 Từng tuyến

Ký hiệu: **ĐR** = đầu ra · **L16** = việc con có nút Quay lại việc chính · **⑤** = việc chính tự xong theo việc con cuối.

### A. SOS (Mock FT) — Phối hợp SOS — Meeting CX/GĐCN
```
Mock có SOS ─► việc chính "SOS · {HV}" (GVCN, hạn 5 ngày, TÍNH khi đọc, tự xong theo con ⑤ ✓)
   ├─ GVCN: Trao đổi với HV (talk_student) · Họp GVCN (gvcn_meeting)          ĐR: ghi nội dung
   ├─ TVV: Trao đổi với PH · Phối hợp SOS (talk_family → viec_bao_ph)        ĐR: PH biết
   └─ Meeting CX/GĐCN (cx_meeting_*, dòng nguồn = khung)
        ├─ BPXL: Xếp lịch họp                                                ĐR: có lịch
        └─ GĐCN/CX: Ghi kết quả họp      ← sinh CÙNG LÚC với Xếp lịch         ĐR: kết quả họp
Song song: Case từng kỹ năng (GV môn) — tuyến B.
```
- L16: có (tuyến `phoi_hop`, `chaSos`). ⑤: có.
- Thừa:
  - Việc chính nằm ở đang làm của GVCN cả khi GVCN hết việc con (điểm 4).
  - Kết quả họp sinh trước khi có lịch (điểm 3).
  - Mỗi lần lên SOS có chuông "SOS n" (113 chuông / 14 ngày), trùng với việc chính.
- Không trùng: SOS (phối hợp với gia đình / HV) và Case (học thuật theo kỹ năng) có đầu ra khác nhau → GIỮ cả hai.
- Dòng nguồn `sos_coordination_actions` và việc TVV `viec_bao_ph` lưu hai nơi (BAOPH-0). Danh sách không hiện hai lần, nhưng đã có 1 cặp lệch: nguồn `pending`, việc `bo`. → SỬA nhỏ: đồng bộ khi bỏ.
- Kết luận:
  - GIỮ tuyến.
  - SỬA ba chỗ: việc chính rời đang làm khi GVCN hết việc con [Q3]; Kết quả họp chỉ sinh khi đã xếp lịch [Q2]; bỏ chuông "SOS n" vì đã có việc chính.

### B. Case → Phương án → Kết quả PA (Mock FT · Progress lớp thường · GV tạo)
```
Case sinh (máy / GV) ─► [Mô tả Case] (GV môn, N8; khi bài không có nhận xét) ─► [Xác nhận Case / Xác nhận PA] ─► PA chạy
   ─► Kết quả PA mỗi kỳ 2 tuần (người dạy / GV môn) ─► Kết quả cuối (mốc PA) ─► Case xong
   ├─ Mini Test (bổ trợ miễn phí) ─► đạt: Case tự xong · chưa đạt: Head được báo
   └─ quá hạn Xác nhận ─► thẻ "Báo Head" (bao_len_nguyen_nhan) + chuông
```
- Số thật:
  - 426 HV có Case mở; 140 HV có 4–5 Case cùng lúc (mỗi kỹ năng 1 Case).
  - PA mở: 764 Case có 1 PA, 61 Case có 2–3 PA.
- **"515 PA cũ" không phải tồn đọng:**
  - 341 PA vẫn được cập nhật trong 14 ngày qua.
  - 293 PA chưa tới hạn kỳ kế (PA tạo lâu nhưng chạy theo kỳ).
  - Tồn thật:
    - **44 PA** đã quá hạn Kết quả mà chưa ghi lần nào;
    - **26 PA** đã chạy mà **không có hạn Kết quả** (`followup_due` trống), nên không bao giờ vào Công việc;
    - **84 PA** chưa có người dạy (76 PA kèm);
    - **78 PA** còn `planned` vì Case chưa qua bước Mô tả / Xác nhận.
- Gộp: lớp thường gộp theo lớp. FT giữ mỗi HV một dòng (PR-GOP, chủ SP 08/10). Demo GVCN: "Mô tả Case · MB FT 101 · 5 HV · 9 việc" đã gộp → GIỮ.
- L16: Case một tuyến (Case → PA → KQ trong một thân) ✓.
- Kết luận:
  - GIỮ tuyến.
  - SỬA dữ liệu: 26 PA không hạn + 84 PA thiếu người dạy cần có hạn / người, nếu không thì không ai làm được.
  - Case `in_progress` không còn PA mở (điểm 5): xác định đầu ra. Khuyến nghị: Case không PA quá 1 kỳ → hiện "Thêm PA" cho GV môn (đã có nhóm `no_plan`, cần kiểm lại 143 Case này có vào nhóm đó không) hoặc đóng khi PA cuối xong.
  - Thẻ "Báo Head" quá hạn: BỎ [Q1].

### C. Vi phạm / Ý thức (vắng, muộn, BTVN, nội quy — có / không Head duyệt)
```
GV ghi vi phạm ─► (≥ 3 trong tuần này + tuần trước) GVCN "Xử lý vi phạm" (hạn) ─► [mức cần duyệt] Head duyệt (y_thuc)
   ─► GVCN "Thực hiện xử lý" (5 ngày) ─► TVV "Trao đổi với PH · {bậc}" (hạn ngày lưu + 4)
   ├─ TVV trả lại ─► người ghi / GVCN "Sửa vi phạm" (3 ngày)
   └─ quá hạn ─► thẻ "Báo Head" (bao_len_y_thuc) + chuông
Vi phạm người khác ghi = chuông "Để biết" (discipline_de_biet 236 / 14 ngày, đọc 26)
```
- Số thật: 197 lần xử lý xong, 7 đã duyệt chờ thực hiện, 2 chờ duyệt, 9 thu hồi. Trao đổi với PH vi phạm: 33 mở, 19 cũ.
- Demo: GVCN có "Xử lý vi phạm · lớp · 2 HV" (đã gộp lớp) + "Thực hiện xử lý · HV" (mỗi lần một dòng).
- L16: tuyến `vi_pham` ✓. Phần "vi phạm tự xong" thuộc session A, chỉ ghi nhận.
- Thừa:
  - Thẻ "Báo Head" ý thức: 38 tự đóng, 4 chờ, 0 Head xử lý [Q1].
  - Chuông "Để biết" vi phạm có 11 % người đọc, nhưng là luật LG-11 (tin Cập nhật) → GIỮ, chỉ ghi số.
  - 19 việc Trao đổi PH cũ: 13 việc thuộc một TVV. Đây là việc người phụ trách chưa làm, không phải việc thừa → báo Head / Lead TVV, không đổi luật.
- Kết luận: GIỮ tuyến; BỎ thẻ Báo Head [Q1].

### D. Trao đổi với PH — mọi nguồn (TVV)
Nguồn: vi phạm · tình hình học tập · Phối hợp SOS (Trao đổi gia đình) · Kết quả Progress / Final · chuyển lớp (tuyến đã chốt) · Meeting CX.
- Số thật đang mở: chuyển lớp 59 · Kết quả Progress 47 · Phối hợp SOS 30 · vi phạm 33 · Final 1 · tình hình 1.
- Demo: TVV có 12 dòng. Dòng đã gộp theo lớp × nguồn ("MB FT 105 · 3 HV"), còn vi phạm / Progress / SOS là từng HV.
- Thừa: một em nhận nhiều việc riêng cùng lúc (22 em có 2–4 việc mở) → TVV phải gọi PH nhiều lần hoặc bấm xong nhiều lần cho một cuộc gọi.
- Kết luận: **GỘP theo em** [Q4]: một em một việc Trao đổi với PH đang mở, các nguồn mới cộng vào (đã có cột `vi_pham_them` cho vi phạm, mở rộng cho mọi nguồn). Phần Kết quả Progress xem thêm [Q7].

### E. Tình hình học tập
TVV hỏi ─► GVCN ghi kết quả (3 ngày) ─► TVV Trao đổi với PH. Số thật: 6 lần (5 xong). GIỮ, không thừa.

### F. Thi thật → Bước tiếp → Lộ trình mới / Kết thúc
GVCN "Cập nhật kết quả thi thật" (không hạn) ─► Head "Chọn bước tiếp" ─► Lộ trình mới (tuyến lẻ, đã chốt) / Kết thúc / Học lại.
- Số thật: thi thật 9 mở / 10 xong; bước tiếp 1 mở / 1 xong. Mỗi HV một việc (thi thật là việc của từng em) → hợp lý.
- Kết luận: GIỮ. Luật "thi thật không tự kết thúc" (bộ nhớ) giữ nguyên.

### G. Chấm · Nhận xét · Nhập điểm · MT · Final / bổ trợ · Kế hoạch Test · Xếp lịch MT · Chốt ngày thi · Bổ sung hồ sơ · Chốt lộ trình · Xét lại · Xét kỳ vọng
Các việc này tính khi đọc (không lưu dòng). Mỗi việc có đầu ra là dữ liệu (điểm, lịch, hồ sơ), nên tự hết khi dữ liệu đủ.
- Demo GVCN: 10 dòng Nhập điểm (gộp lớp × bài × kỹ năng, có dòng "W3 SEP · 25 bài") · 4 dòng Viết Báo cáo PH (lớp × đợt) · Nhập điểm MT cũ · Xác nhận cấp bậc HV cũ (gộp lớp).
- Head: 5 dòng Chốt lộ trình (theo lớp). Lead TVV: 1 dòng Bổ sung hồ sơ (gộp).
- Kết luận: GIỮ hết. Không thấy việc mỗi HV lẽ ra gộp lớp. Có một lưu ý: "Báo cáo PH quá hạn" (Head) trùng đầu ra với "Viết Báo cáo PH" (GV) nhưng chỉ sinh sau 7 ngày quá hạn (N49) → GIỮ.

### H. Việc giao tay · việc con · Meeting · việc vai CX / Lead TVV / BPXL / GĐCN / QT
Demo `/my-work` theo vai:

| Vai | Dòng | Nhóm |
|---|---|---|
| QT | 0 | — (QT không giữ việc nghiệp vụ) |
| CX | 0 | demo: kết quả họp mặc định cho GĐCN |
| GĐCN | 4 | 4 × "GĐCN/CX ghi kết quả họp · HV" (cả 4 chưa có lịch họp) |
| Lead TVV | 1 | Bổ sung hồ sơ · 1 HV |
| BPXL | 8 | 4 Xếp lịch họp + 4 Nhận thông tin |
| TVV | 12 | Trao đổi với PH (mục D) |
| Head (manager) | 31 | 20 Chuyển lớp (đã chốt H1) + 5 Chốt lộ trình + việc tay |
| Head tutor | **403** | vai `head_tutor` không mở được `/my-work` — chủ SP đã hoãn Tutor; ghi nhận, không đề xuất |

- Việc giao tay (`tasks`): bản thật chỉ có 8 việc con tay, đều là tuyến lẻ (mục 3). Khung việc (phụ trách · hạn · theo dõi · việc con) có L16 ✓.
- Kết luận: GIỮ. GĐCN chỉ có việc khi họp xong [Q2].

### I. Chuông sinh kèm việc (14 ngày, bản thật)

| Chuông | Số | Đã đọc | Trùng với |
|---|---|---|---|
| giao_viec "Có kết quả" | 969 | ~2 % | Đang theo dõi (người theo dõi) |
| duyet_moi "Chờ duyệt" | 408 | 0 | thẻ Duyệt |
| ban_giao "Đã có bàn giao" | 317 | — | hồ sơ HV / tuyến chuyển lớp |
| giao_viec "Đổi hạn" | 248 | — | dòng việc (hạn mới) |
| bao_len "Báo Head" | 153 | 16 | thẻ Báo Head (Q1) |
| sos "SOS n" | 113 | — | việc chính SOS |
| case_dong_gv "đã đóng Case" | 137 | 1 | Case |

Phần "Có kết quả" gắn với theo dõi; session A đang làm theo dõi Case, nên đây chỉ ghi nhận số.

## V2.3 Câu hỏi cho chủ SP (mỗi câu một khuyến nghị)

- **Q1. Bỏ thẻ "Báo Head" khi việc quá hạn?** Khuyến nghị: **Bỏ.** Thẻ và chuông kèm thẻ bỏ hết. Head xem quá hạn ở Tổng quan / "GV quá hạn" (đã có), hoặc mở việc từ đó để làm thay. Lý do: 255 thẻ, 0 thẻ Head xử lý, 220 thẻ tự đóng.
- **Q2. "Ghi kết quả họp" chỉ sinh khi BPXL đã xếp lịch?** Khuyến nghị: **Có.** Trước đó bước này hiện ○ trong tuyến, chưa là việc (như luật N78 tuyến chưa sinh việc). Thay quyết định N91 "sinh ngay": 22 / 35 việc đang mở không làm được vì chưa có lịch họp.
- **Q3. Việc chính "SOS · {HV}" rời danh sách đang làm của GVCN khi GVCN hết việc con, chỉ còn ở Đang theo dõi?** Khuyến nghị: **Có**, cùng kiểu H1. GVCN vẫn sửa mô tả / gia hạn / Hoàn thành từ Đang theo dõi.
- **Q4. Trao đổi với PH: một em một việc đang mở, nguồn mới cộng vào?** Khuyến nghị: **Có.** TVV gọi một lần, ghi một kết quả cho mọi nguồn. Mỗi nguồn vẫn đánh dấu đã báo.
- **Q5. Chuông chỉ cho việc mới giao cho mình / bị trả lại / khẩn?** Khuyến nghị: **Có.** Bỏ chuông trùng với việc hoặc thẻ: "Chờ duyệt", "Báo Head", "Đổi hạn", "SOS n", "đã đóng Case". Riêng "Có kết quả" theo dõi để session A quyết.
- **Q6. Mô tả Case (N8) có còn chặn PA quy chế bắt đầu?** Khuyến nghị: **Không chặn.** PA quy chế chạy ngay khi Case sinh; mô tả ghi sau, có hạn riêng. Lý do: 57 PA đang chờ chỉ vì thiếu mô tả, và 71 Case thiếu mô tả không có hạn nên nằm im mãi. → **Đã chốt: GIỮ N8, dọn Case quá cũ (V2.6).**
- **Q7. "Trao đổi với PH · Kết quả Progress" (TVV) có cần khi đã có "Viết Báo cáo PH" (GV) cùng đợt?** Khuyến nghị: **Giữ việc TVV nhưng chỉ sinh khi Báo cáo PH của em đã đủ**, và TVV mở báo cáo đó trong panel. Như vậy TVV báo đúng nội dung GV viết, không báo hai lần. Nếu chủ SP xác nhận Báo cáo PH đã gửi PH bằng đường khác thì BỎ việc TVV này.

## V2.4 Ước giảm + compute

- Q1: bỏ ~35 thẻ đang chờ và ~150 chuông / 14 ngày. Câu quét `quetYeuCau` của các loại `bao_len_*` cũng bỏ, giảm compute hàm đêm.
- Q2: GĐCN bớt 22 / 35 dòng, BPXL không đổi.
- Q3 (bản thật): bớt 6 / 44 dòng SOS của GVCN. Lợi ích chính là GVCN chỉ thấy việc mình phải làm.
- Q4: TVV bớt ~27 dòng (22 em có 2–4 việc).
- Q5: bớt ~1 050 chuông / 14 ngày (không tính "Có kết quả"). Mỗi chuông là một dòng ghi + một lần đọc ở `/notifications`.
- Không đổi `/my-work` về số câu: các nhóm trên đọc theo lô. Lợi ích là số dòng JSON và thời gian dựng. PR thực hiện phải đo ở `tocDoDuong.ts`.

## V2.5 Việc tồn trên dữ liệu thật — cách xử lý

| Tồn | Vì sao | Xử lý đề xuất |
|---|---|---|
| 515 PA "cũ" | Phần lớn là PA đang chạy theo kỳ, không phải tồn | Không làm gì. Đổi cách đếm "cũ" = quá hạn KQ, không theo ngày tạo |
| 44 PA quá hạn KQ chưa ghi lần nào | Người dạy chưa ghi | Đã có trong Công việc; N203 đóng khi quá 30 ngày → giữ |
| 26 PA không có hạn KQ · 84 PA thiếu người dạy | Dữ liệu thiếu → không ai làm được | Migration gán hạn theo kỳ; thiếu người dạy → GV môn gán người dạy (PR kiểm xem đã có dòng việc nào nhắc chưa) |
| 187 Case mở > 14 ngày | 128 Case chưa mô tả, không PA chạy (71 Case không hạn) | Q6 chốt: Case thiếu mô tả quá cũ → Thùng rác (V2.6) |
| 193 Case `in_progress` không PA mở | 143 Case chưa từng có PA | Kiểm vào nhóm Thiếu PA; không vào thì sửa luật |
| 39 Phối hợp cũ | = 39 việc TVV Kết quả Progress chưa làm, 7 TVV | Theo Q7; trong lúc chờ, báo Lead TVV |
| 19 Trao đổi PH cũ | Vi phạm; 13 việc thuộc một TVV | Không đổi luật; báo Lead TVV / Head |
| 35 Kết quả họp mở, 0 xong | Sinh trước lịch họp | Theo Q2: việc chưa có lịch về ○ |
| 35 thẻ Báo Head đang chờ | Không ai xử lý | Theo Q1: đóng `tu_dong` lý do "Bỏ thẻ báo lên" |
| 1 cặp Phối hợp lệch (nguồn pending, việc bỏ) | Ghi hai nơi | Đồng bộ trong PR sửa |

## V2.6 Chủ SP chốt Q1–Q7 (11/12, qua PTA Plan — plan.md N206)

| Câu | Chốt |
|---|---|
| Q1 | **Bỏ** thẻ "Báo Head" quá hạn (cùng chuông kèm thẻ). |
| Q2 | **Có**: Ghi kết quả họp chỉ sinh khi đã xếp lịch. |
| Q3 | **Có**: "SOS · HV" rời danh sách đang làm khi GVCN hết việc con, chỉ còn ở Đang theo dõi. |
| Q4 | **Có**: Trao đổi với PH, một em một việc mở, nguồn mới cộng vào. |
| Q5 | **Có**: chuông chỉ cho việc mới giao / bị trả lại / khẩn. |
| Q6 | **GIỮ N8**: "Phải case có mô tả mới được xác nhận PA nhé, xóa mấy trường hợp quá cũ đi thôi". Case thiếu mô tả quá cũ → Thùng rác. |
| Q7 | **Có**: việc TVV Kết quả Progress chỉ sinh khi Báo cáo PH của em đã đủ. |

**Đếm cho Q6** (bản chép thật 11/12, chỉ đọc). Ngưỡng PTA đề: Case `open` / `in_progress`, chưa mô tả (không có `case_issues` vai `primary` — cùng định nghĩa `cases/hanChuyenLop.ts:180`), không có PA `started`, tạo quá N ngày.

| Ngưỡng | Case | HV | Lớp | PA `planned` đi kèm | Theo nguồn |
|---|---|---|---|---|---|
| > 14 ngày | 128 | 92 | 35 | 57 | Mock 113 · Progress 15 (đều `open`) |
| **> 30 ngày (đề xuất)** | **29** | **17** | **9** | **29** | Mock 16 · Progress 13 (đều `open`, đều có hạn xác nhận) |
| > 60 ngày | 0 | 0 | 0 | 0 | — (Case mở cũ nhất tạo 06/10) |

Ghi chú:
- Case mở chưa mô tả, mọi tuổi: 237.
- Ở ngưỡng 14 ngày, 71 / 128 Case không có hạn xác nhận. Ở ngưỡng 30 ngày không còn Case nào thiếu hạn.
- Đưa vào Thùng rác thì 29 PA `planned` đi kèm phải đi theo (huỷ cùng Case), không để PA mồ côi.
