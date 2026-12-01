# Tuyến quá hạn: Trả lại vi phạm = việc con · cơ chế quá hạn chung · Bảng vận hành

Ngày 02/12/2026 · PTA Plan · chủ SP duyệt hướng (bàn giao 02/12) + chọn **cách 1** + trả lời 3 câu (N125) — **ĐÃ DUYỆT**.
Luật nền: `plan.md` 1.6 — N74, N81, N83, N88, N90, N91, N92, N100, N119, N122, N123. Mockup Bảng vận hành: `thiet-ke/v32/bang-van-hanh.html` (#2490).

Ký hiệu: **[chủ SP]** = chủ SP đã nói · **[PTA]** = PTA tự quyết theo luật sẵn có, chủ SP sửa được · **[người làm]** = để session code chọn.

---

## 1. Vì sao làm

Đầu ra chủ SP cần: việc nào cũng có người giữ, có hạn, và **không treo mãi**. Hiện nay:
- GV im lặng khi bị trả lại vi phạm thì vi phạm treo, Trao đổi với PH treo theo.
- Việc quá hạn lâu chỉ bị ẩn sau 30 ngày (N81). Không ai được báo, không có việc nào tự đóng.
- Head không biết ai trễ, trễ bao nhiêu. Phân tích chỉ có phần GV (N92).

Mục tiêu:
1. Trả lại vi phạm là một bước rõ trong tuyến, có hạn, và im lặng thì máy tự xử lý theo luật.
2. Một cơ chế quá hạn chung cho mọi loại việc. Việc vẫn của người giữ; Head / Lead được báo. Máy chỉ tự chốt khi luật quyết được.
3. Bảng vận hành trong Phân tích: đúng hạn theo người, mọi vai.

**Không làm:**
- Không tự chuyển việc quá hạn sang Head / Lead.
- Không thêm bước duyệt, không thêm trạng thái chờ.
- Không ép mọi loại việc vào một khuôn bảng.

**Thất bại dù chạy được:**
- Việc đã xong mà nơi nào đó vẫn báo trễ.
- Máy tự rút / tự thu hồi mà không để lại dấu, không khôi phục được.
- Bảng vận hành làm chậm Phân tích hoặc tăng compute rõ.

## 2. Cách làm (chủ SP chọn cách 1)

| | Cách | Được | Mất |
|---|---|---|---|
| **1 ✔** | Dựa trên cái sẵn có: giữ bảng `vi_pham_tra_lai` + cờ tạm dừng `viec_bao_ph.tra_lai_id`, hiện như việc con trong Tuyến. Thêm một bước vào hàm đêm hằng ngày (`doiChieuSo`). Quá hạn chung = MỘT bảng luật đọc ở một hàm. | Ít đổi dữ liệu, deploy an toàn, không thêm lượt gọi khi mở trang | Việc con của trả lại vẫn ở bảng riêng (không dùng `tasks.cha_id`) |
| 2 | Chuyển mọi việc con sang một bảng việc chung | Gọn về lâu dài | Chuyển dữ liệu lớn, nhiều PR, dễ vỡ việc đang chạy |

## 3. Hiện trạng (đã kiểm trong mã, 02/12)

**Trả lại vi phạm:**
- Bảng `vi_pham_tra_lai` (`server/src/schema.sql` ~2593). Mỗi dòng có ĐÚNG MỘT trong hai: `violation_id` hoặc `measure_id`. Trạng thái `mo | xong | rut`, kết quả `da_sua | giu_nguyen | da_xoa | thu_hoi | tvv_da_bao`.
- Chỉ mục duy nhất: một vi phạm / một lần xử lý chỉ có một lần trả lại đang mở.
- Logic ở `server/src/yThuc/traLai.ts`.
  - Người trả: TVV của HV, TVV / CX cùng chi nhánh, Head.
  - Người nhận: vi phạm lẻ → người ghi (rồi GVCN, rồi Head); cả lần xử lý → GVCN.
- Hạn `hanTraLai` = 3 ngày, tính cả ngày trả. Quá hạn chỉ đỏ, không tự đóng.
- Lúc trả lại đang mở, `viec_bao_ph.tra_lai_id` được gán, Trao đổi với PH hiện "Chờ GV sửa" và không tính trễ.
- Khi đóng, `dongBoTamDung` đặt hạn Trao đổi với PH = `hanBaoPh(hôm nay)` CHỈ KHI muộn hơn hạn cũ. Khi Rút thì giữ hạn cũ.

**Thu hồi lần xử lý:**
- `thuHoiXuLy` (`server/src/yThuc/xuLy.ts` ~1105) tạo thẻ chờ Head duyệt. `apDungThuHoi` thì áp ngay:
  - lần xử lý chuyển `thu_hoi`, vi phạm về "chưa xử lý";
  - trả lại đang mở đóng với kết quả `thu_hoi`;
  - Trao đổi với PH đóng.
- Chưa có "huỷ vì hết vi phạm".
- Thùng rác (`server/src/platform/thungRac.ts`, giữ 30 ngày) chưa nhận loại "lần xử lý".

**Việc quá hạn:**
- N81 chỉ ẩn (`boQua30`, `mywork.ts` ~926), miễn cho nhóm `KHONG_AN_30` (Case / PA — N90).
- Riêng ô chấm thì hàm đêm `huyQuaHan30` huỷ.
- Báo quá hạn chỉ có thẻ "Báo QL" (`quetYeuCau`) và `bc_ph_qua_han`. Không có việc nào tự vào "Đang theo dõi" khi quá hạn.
- Hỏi tình hình (`tinhHinh.ts`, hạn 3 ngày) và Nhận thông tin (`lienPhongBan.ts`) chỉ đóng tay.
- Hàm đêm `doiChieuSo` (hằng ngày) và `chotVangDinhKy` (thứ Hai) không đóng việc nào.

**SOS:**
- `syncSosCoordination` (`phoiHop.ts` ~63) sinh dòng `cx_meeting_*` thành việc "Xác nhận" của GVCN, TRÙNG với phần Meeting của BPXL / CX.
- Hạn SOS = `addDaysIso(sos, 5)`, tức không tính cả ngày đầu. Lệch với `hanTheoNgay`.

**Khai bậc HV cũ và KQ thi thật:**
- Khai bậc HV cũ (`khai_bac`): GVCN giữ, `due = null`.
- KQ thi thật (`thiThat.ts` ~286): TVV giữ, lùi về QL, không hạn.

**Đếm ngày:** hàm chuẩn `hanTheoNgay(batDau, n) = batDau + (n − 1)`, tính cả ngày đầu (`shared/domain/cases.ts` ~772).

## 4. Phần A: Trả lại vi phạm = việc con của Trao đổi với PH

### 4.1 Luật [chủ SP]
- Trả lại là **việc con** của Trao đổi với PH, hạn **3 ngày**. Hạn việc chính hoãn trong lúc việc con mở.
- GV **sửa / giữ / xoá** → việc con xong. Việc chính (TVV) có hạn mới **+3 ngày**.
- GV **im lặng quá 2 ngày** sau hạn (tổng 5 ngày, tính cả ngày đầu) → máy tự rút vi phạm khỏi lần xử lý.
  - Vi phạm vẫn ở lịch sử. Muốn tính thì phải ghi lại.
- Trả lại **CẢ lần xử lý**: GVCN thu hồi HOẶC im lặng → lần xử lý tự thu hồi, vi phạm về "Chưa xử lý" để GVCN xử lý lại.
- Lần xử lý **hết vi phạm** (do rút dần) → huỷ. Trao đổi với PH **đóng băng**, 3 ngày sau vào **Thùng rác**.
- **Một lần xử lý = một lần nâng bậc.** Rút bớt vi phạm KHÔNG đổi bậc.
- **Hoãn hạn một kiểu** cho mọi việc con: hạn mới của việc chính = ngày việc con chốt + n, đếm bằng `hanTheoNgay`.

### 4.2 Thiết kế

**Hiển thị:**
- Tuyến của Trao đổi với PH có thêm bước con "Trả lại · {vi phạm | lần xử lý}". Bước con ghi người nhận, hạn, kết quả. Bấm dòng là bung, bấm tên là mở panel (N95).
- Công việc của GV giữ nhóm `yt_tra_lai` như nay. Panel hiện "việc chính: Trao đổi với PH · {HV}", có ‹ lùi về.
- Việc chính trong lúc chờ hiện "Chờ GV sửa", không đỏ (như nay).

**Hạn việc chính sau khi việc con chốt:**
- **[PTA, sửa sau builder check — mục 9]** Hạn mới = MUỘN HƠN trong hai: hạn cũ và `hanTheoNgay(ngày việc con chốt, 3)` (không rút ngắn). Ghi `viec_han_lan` nguồn "hoãn theo việc con".
- Rút (TVV tự rút trả lại) cũng đi luật này, vì TVV vừa có lại việc cần làm.
- Ngoại lệ: Quản trị đã đặt hạn riêng (`han_chon` do người đặt) thì vẫn thắng, khớp N91 "cấu hình riêng thắng".

**Máy tự xử lý khi im lặng** (hàm đêm, mốc = `hanTheoNgay(tra_luc, 5)` đã qua, việc con còn `mo`):
- **Vi phạm lẻ:**
  - Việc con đóng: `trang_thai = 'xong'`, `ket_qua = 'tu_rut'` (giá trị mới), `xong_boi = NULL` (máy).
  - Vi phạm tách khỏi lần xử lý và đánh dấu **không tính**.
    - **[người làm]** chọn cột / trạng thái phù hợp với bảng vi phạm hiện có. Yêu cầu:
      - không vào thang, không vào bậc;
      - hiện ở lịch sử Ý thức HV với nhãn "Đã rút · GV không phản hồi" + ngày;
      - không vào Thùng rác.
  - Lần xử lý GIỮ bậc.
  - Việc chính có lại hạn: `hanTheoNgay(ngày máy rút, 3)`.
- **Cả lần xử lý:** gọi đường `apDungThuHoi` sẵn có, KHÔNG qua thẻ Head. Nhật ký ghi "Máy thu hồi · GV không phản hồi trả lại". Từ đó:
  - vi phạm về "Chưa xử lý" (việc Xử lý vi phạm của GVCN sinh lại theo luật sẵn có);
  - Trao đổi với PH đóng như thu hồi thường.
- **[chủ SP, N125]** GVCN Thu hồi lần xử lý (ở việc con hay ở đâu) = áp NGAY, không thẻ QL duyệt — áp cho MỌI thu hồi, không chỉ trong trả lại. Lý do ngắn ghi lịch sử, có Hoàn tác. Thẻ `thu_hoi_y_thuc` chờ duyệt đang mở lúc deploy: áp luôn theo GVCN.

**Hết vi phạm → huỷ lần xử lý:**
- Lần xử lý còn 0 vi phạm tính (do rút dần, máy hoặc người) → máy chuyển lần xử lý sang `huy` (trạng thái mới). Nhật ký ghi lý do.
- Trao đổi với PH của lần đó **đóng băng**:
  - không ở Công việc, không vào sổ nghĩa vụ từ lúc đóng băng;
  - mở xem được ở Tuyến / hồ sơ HV, chỉ đọc, có dòng "Lần xử lý đã huỷ (hết vi phạm) · {ngày}".
- Sau 3 ngày (`hanTheoNgay(ngày huỷ, 3)` đã qua, hàm đêm): lần xử lý + Trao đổi với PH vào **Thùng rác**, loại mới `xu_ly`, giữ 30 ngày như loại khác.
- **[PTA] Khôi phục từ Thùng rác:**
  - lần xử lý về trạng thái trước huỷ, Trao đổi với PH mở lại với hạn `hanTheoNgay(ngày khôi phục, 3)`;
  - vi phạm đã rút KHÔNG tự về (đúng luật "muốn tính phải ghi lại"). Thông báo khôi phục ghi rõ điều này.
- **[chủ SP, N125]** Lần hết vi phạm → `huy`, **không tính bậc** (hàm bậc bỏ qua lần `huy`; lần sau tự tính lại, Head + GVCN một chuông "bậc cũ → mới"). Thùng rác chụp + xoá dòng được vì bậc đã không tính.
  - **Câu hỏi cho chủ SP** nếu hàm hiện đếm khác nhau (xem mục 9).

**Đường sửa sai:**
- Thao tác của người: Hoàn tác 60 giây như nay.
- Thao tác của máy: nhật ký + khôi phục (Thùng rác với huỷ). Vi phạm tự rút thì ghi lại vi phạm mới.
- Không thêm hộp xác nhận.

## 5. Phần B: Cơ chế quá hạn chung (cách B, không ép một khuôn)

### 5.1 Luật [chủ SP]
- Việc quá hạn **VẪN của người giữ**; trễ tính cho người giữ (N92).
- Head / Lead **chỉ được báo** + việc vào **Đang theo dõi** của họ. KHÔNG tự chuyển việc.
- Ngưỡng báo: quá hạn **≥ 7 ngày**.
- Máy **tự chốt chỉ khi luật quyết được**:
  - Hỏi tình hình 7 ngày chưa trả lời → đóng "Không có trả lời";
  - Nhận thông tin: HV đã vào lớp + 7 ngày → máy chốt.
- Người giữ **hết vai** → việc về người theo luật.
- **SOS:**
  - bỏ dòng Meeting trùng của GVCN; việc đóng theo kết quả của CX / GĐCN;
  - Trao đổi gia đình hiện ngay khi lên SOS (N91);
  - việc chính chỉ đỏ khi phần GVCN quá hạn.
- **Khai bậc HV cũ:** hạn 7 ngày; không GVCN → Head.
- **KQ thi thật:** hạn 14 ngày.
- N81 KHÔNG ẩn các tuyến này.
- Mọi "n ngày" tính cả ngày đầu (`hanTheoNgay`). Hoãn hạn một kiểu (mục 4.1).

### 5.2 Thiết kế: MỘT bảng luật

Đặt ở `shared/domain/quaHan.ts` (tệp mới), dùng chung máy chủ + web:

```ts
type LuatQuaHan = {
  bao: number;                 // quá hạn ≥ bao ngày → báo người theo dõi (mặc định 7)
  khongAn30?: true;            // N81 không ẩn
  tuChot?: { sauNgay: number; tu: 'tao' | 'han' | 'vao_lop'; ketQua: string };  // máy chốt
};
export const LUAT_QUA_HAN: Partial<Record<LoaiViec, LuatQuaHan>> = { … };
```

| Loại việc | Hạn | Máy tự chốt | N81 không ẩn | Người nhận báo ≥ 7 ngày |
|---|---|---|---|---|
| Trả lại vi phạm | 3 ngày | ngày 5 tính từ lúc trả → mục 4.2 | ✓ | Head CN HV |
| Trao đổi với PH | như nay | — | ✓ | Lead TVV (CN HV) → Head |
| Hỏi tình hình | 3 ngày (như nay) | 7 ngày tính từ ngày hỏi → "Không có trả lời" | ✓ | Head |
| Nhận thông tin | như nay | ngày HV vào lớp + 7 → "Máy chốt · HV đã vào lớp" | ✓ | Lead BPXL → Head |
| Xếp lịch họp / Kết quả meeting | như nay | — | ✓ | Lead BPXL / GĐCN → Head |
| SOS (việc chính + con) | 5 ngày tính cả ngày lên SOS | việc chính đóng khi hết con (như nay) | ✓ | Head |
| Khai bậc HV cũ | 7 ngày từ khi sinh việc | — | ✓ | Head |
| KQ thi thật | 14 ngày từ ngày thi | — | ✓ | Lead TVV → Head |
| Case / PA | như nay (N90) | kỳ PA quá 30 ngày → kỳ kế (như nay) | ✓ (đã có) | Head |
| Loại khác (chấm, BC PH, việc tay…) | như nay | ô chấm: N81 như nay | — | Head |

Ghi chú bảng:
- **[PTA]** Người nhận báo = người theo dõi theo vai của việc: Lead của vai nếu có ở chi nhánh, không có thì `headCua(cn)`. Mọi người nhận báo chỉ xem, không thành việc.
- **[PTA]** "Không có trả lời" / "Máy chốt" là kết quả của việc; việc tính **xong muộn** cho người giữ trong sổ nghĩa vụ, Bảng vận hành, Phân tích. Tự chốt KHÔNG xoá trễ.

**Hàm đêm** (thêm một bước vào `doiChieuSo`, chạy hằng ngày):
1. Tự chốt theo `tuChot`: trả lại (mục 4.2), Hỏi tình hình, Nhận thông tin.
   - Mỗi loại MỘT câu chọn theo chỉ mục `trang_thai = 'mo'` + hạn, rồi ghi theo lô.
2. Báo quá hạn ≥ `bao` ngày:
   - thêm `viec_theo_doi` nguồn mới `qua_han` cho người nhận báo (ON CONFLICT DO NOTHING — đã theo dõi thì thôi);
   - MỘT chuông mỗi việc mỗi người, lần đầu.
   - Việc xong → dòng theo dõi nguồn `qua_han` tự gỡ ở lượt đêm kế, hoặc khi đọc thì lọc bỏ việc đã xong (như nguồn khác).
3. Huỷ lần xử lý hết vi phạm quá 3 ngày → Thùng rác (mục 4.2).
- Đặt sau bước sổ nghĩa vụ, để số trễ ghi trước khi máy chốt.

**Người giữ hết vai:**
- Mọi loại có người giữ gọi chung `donGiaoHetHieuLuc` + hàm người theo luật của loại (đã có cho Meeting / Trao đổi với PH). **[người làm]** liệt kê loại còn thiếu (theo rủi ro rà 02/12: **Bàn giao** khi GV nghỉ → GV mới của môn) và nối vào.
- Trễ trước khi đổi người vẫn tính người cũ (N83). Từ lúc đổi tính người mới, hạn không đổi.

**SOS:**
- Bỏ dòng Công việc "Xác nhận" của GVCN cho `cx_meeting_*`. Dòng `sos_coordination_actions` vẫn giữ làm khung, nhưng không thành việc của GVCN; đóng khi phần Kết quả meeting xong.
- Việc chính SOS chỉ đỏ khi phần GVCN quá hạn. Con của vai khác quá hạn thì chỉ con đỏ.
- Hạn con = `hanTheoNgay(ngày lên SOS, 5)` (sửa từ +5). Cấu hình hạn riêng của Quản trị vẫn thắng.
- Trao đổi gia đình sinh cùng lúc lên SOS. **[người làm]** kiểm đường sinh muộn (rủi ro rà 02/12) và sửa.

**Khai bậc HV cũ:**
- Việc có hạn `hanTheoNgay(ngày sinh việc, 7)`. Lớp không GVCN → Head (`headCua`).
- Bỏ cửa sổ 14 ngày tự mất cho HV cũ trước `MOC_KHAI_BAC` (việc giữ tới khi khai — luật PTA 30/11).
- **[PTA]** Lúc deploy, việc đang mở đã quá 7 ngày: hạn = `hanTheoNgay(ngày deploy, 7)`. Tránh cả loạt đỏ cùng lúc vì luật mới.

**KQ thi thật:**
- Hạn `hanTheoNgay(ngày thi, 14)`, gia hạn theo N119 như việc khác.
- Lúc deploy, việc đang mở đã quá: hạn = `hanTheoNgay(ngày deploy, 14)`.

**Đếm ngày:**
- Mọi hạn mới / sửa trong spec dùng `hanTheoNgay`.
- **[người làm]** grep `addDaysIso(` ở chỗ tính HẠN việc; chỗ nào lệch luật "tính cả ngày đầu" thì sửa trong PR B, liệt kê trong mô tả.

## 6. Phần C: Bảng vận hành (Phân tích) — mockup v32, N122, N123

- **Vị trí:** tab "Bảng vận hành" trong Phân tích. Theo khung mockup v32 đã duyệt + sửa N122 / N123. Ai thấy tab theo quyền Phân tích hiện có của chi nhánh.
- **Khung thời gian:** như tab khác ("Toàn bộ | Chọn khoảng tuần"); mặc định = các tuần của tháng hiện tại.
- **Thẻ đầu trang:** Đúng hạn % · Trễ (lần, người, ngày trễ TB) · Đang quá hạn (hôm nay) · Đã xong (xong sau hạn).
- **Bảng mỗi người một dòng (▸ tách theo vai):**
  - Hôm nay: Đang quá hạn.
  - Trong khung: Trễ (lần) · **Ngày trễ TB** · % đúng hạn (đúng / đến hạn) · Đã xong.
  - Dòng "Chưa có người giữ".
- **Xếp:** mặc định A–Z kiểu Việt (N123). Bấm tiêu đề cột để xếp theo cột (▲▼, `aria-sort`).
- **Ô số:** bấm là mở panel việc của người (tab Đang quá hạn · Trễ · Đã xong). Mỗi dòng việc có link "›" tới việc.
- **Nguồn số:**
  - MỘT nguồn: sổ nghĩa vụ (N92) + việc đang mở. Cùng hàm với Công việc / Đang theo dõi; việc đã xong không nơi nào còn báo trễ.
  - Vai của việc = vai người giữ lúc hạn.
  - Tự chốt của máy tính xong muộn (mục 5.2).
- **Xuất Excel:** cùng cột, cùng khung.
- **N123 (cùng PR C, hoặc PR riêng nếu lớn):**
  - hàm chung `soTenViet(a, b)` ở `shared/` (tên → tên đệm → họ, `localeCompare('vi')`);
  - áp cho Bảng vận hành, Phân tích GV (+ bấm tiêu đề để xếp), danh sách HV hồ sơ lớp, và danh sách người khác session thấy hợp lý (liệt kê trong PR).

## 7. Dữ liệu + migrate

- `vi_pham_tra_lai.ket_qua` thêm `tu_rut`.
- Trạng thái lần xử lý thêm `huy`.
- Vi phạm thêm dấu "đã rút / không tính" ([người làm] chọn theo bảng hiện có).
- `viec_bao_ph` thêm trạng thái đóng băng (hoặc suy từ lần xử lý `huy` — [người làm] chọn cách không cần cột nếu được).
- Thùng rác: loại `xu_ly`.
- `viec_theo_doi.nguon` thêm `qua_han`.
- Một lần (khoá `demo_config`, như `prVaiMoi`):
  - đặt hạn Khai bậc / KQ thi thật cho việc đang mở (mục 5.2);
  - KHÔNG tự rút / thu hồi bù cho trả lại đã im lặng từ trước. Hàm đêm đầu tiên sau deploy mới xử lý.
  - **[PTA]** Trả lại đang mở đã quá ngày 5 lúc deploy: mốc tính lại = `hanTheoNgay(ngày deploy, 3)`, để GV có 3 ngày biết luật mới.
- Thử migrate trên bản chép thật (`mig.sqlite`) trước khi merge (memory "Kiểm trên bản chép thật").

## 8. Tốc độ + compute

- Mở trang: **0 lượt gọi thêm** cho Công việc / Đang theo dõi. Bảng luật là hằng số.
- Báo quá hạn và tự chốt chạy ở hàm đêm, không ở `/my-work`.
- **Hàm đêm:** mỗi loại tự chốt 1 câu chọn + 1 câu ghi lô; báo quá hạn 1 câu chọn + 1 câu `INSERT … SELECT`. Ghi số đo trước / sau (số câu, thời gian) của `doiChieuSo` trong PR.
- **Bảng vận hành:**
  - MỘT câu gộp theo người trong khung (GROUP BY trên sổ nghĩa vụ, đi chỉ mục theo ngày / chi nhánh) + MỘT câu việc đang quá hạn hôm nay. Panel người chỉ nạp khi mở.
  - Thêm trần câu + dòng ở `server/src/tests/tocDoDuong.ts`. Mục tiêu ≤ 5 câu cho trang.
  - Ngày trễ TB cùng câu (SUM ÷ COUNT). Đo vượt rõ → bỏ cột (N122 ②).

## 9. Câu hỏi còn mở cho chủ SP

Builder check 02/12 hỏi 9 câu. PTA tự quyết 6 câu (ghi đè lên chỗ khác trong spec nếu lệch):

- **[PTA] Vi phạm chưa thuộc lần xử lý nào bị trả lại:** im lặng tới ngày 5 → cũng tự rút (không tính, ở lịch sử). Không có việc chính nên không có hạn TVV.
- **[PTA] Hạn việc chính sau việc con (sửa N61 "tính lại 5 ngày" theo lời mới 02/12 "+3"):** hạn mới = MUỘN HƠN trong hai: hạn cũ và `hanTheoNgay(ngày chốt, 3)`. Không bao giờ rút ngắn. Áp cả khi TVV Rút.
- **[PTA] Báo quá hạn ≥ 7 ngày chỉ cho loại có dòng việc lưu** (`LOAI_CUA_BANG`: Trao đổi với PH, Phối hợp, Hỏi tình hình, Meeting, Trả lại, Xử lý vi phạm, Nhận thông tin, việc tay). Bỏ ô chấm. Loại tính khi đọc (Báo cáo PH, Khai bậc, KQ thi thật, con SOS) chỉ hiện ở Bảng vận hành, không vào Đang theo dõi.
- **[PTA] Nguồn `qua_han`:** chỉ hiện ở tab Đang theo dõi của người nhận báo. Không nhận chuông sự kiện sau đó, không hiện ở ô Theo dõi trên panel. Đúng một chuông lúc vượt ngưỡng.
- **[PTA] Nhận thông tin tự chốt:** mốc = tuần bắt đầu MUỘN NHẤT của các HV trong việc + 7 ngày. Loại `doi_gv`: ngày thi hành đổi GV + 7.
- **[PTA] Hàm đêm:** tự chốt + báo chạy theo từng chi nhánh, ngay SAU `ghiSoViecChiNhanh` của chi nhánh đó. Chấp nhận mỗi chi nhánh một câu thay vì một câu chung.

**Chủ SP trả lời 02/12 (N125):** 1 theo khuyến nghị · 2 thu hồi KHÔNG cần duyệt (sửa N5) · 3 theo khuyến nghị. Các câu cũ:
1. Lần xử lý bị rút HẾT vi phạm thì bậc thế nào? Thùng rác xoá dòng thật nên bậc không giữ được nếu vào Thùng rác. **Khuyến nghị:** hết vi phạm = lần đó không tính bậc (không còn căn cứ). Trao đổi với PH đóng băng rồi vào Thùng rác như đã chốt.
2. GVCN chủ động Thu hồi cả lần xử lý khi bị trả lại: vẫn qua Head duyệt như N5, hay áp ngay? **Khuyến nghị:** giữ N5 (qua Head). Chỉ trường hợp máy tự thu hồi vì GV im lặng mới không qua Head.
3. Máy tự thu hồi một lần xử lý mà HV đã có lần xử lý SAU đó. **Khuyến nghị:** máy vẫn thu hồi, bậc lần sau tự tính lại; Head + GVCN nhận một chuông ghi rõ bậc cũ → mới.

## 10. Phép kiểm (mỗi PR)

**A:**
- trả lại lẻ: sửa / giữ / xoá → hạn TVV = chốt + 3;
- im lặng ngày 5 → `tu_rut`, vi phạm không tính, bậc lần giữ;
- rút hết → lần `huy`, Trao đổi với PH đóng băng, ngày 3 → Thùng rác → khôi phục;
- trả lại cả lần: im lặng / GVCN thu hồi → vi phạm "Chưa xử lý", không thẻ Head;
- Hoàn tác 60 giây vẫn chạy.

**B:**
- Hỏi tình hình ngày 7 → "Không có trả lời", tính xong muộn;
- Nhận thông tin vào lớp + 7 → chốt;
- quá hạn 7 ngày → Head / Lead có trong Đang theo dõi + một chuông; chạy lại hàm đêm không thêm chuông;
- người giữ hết vai → về người theo luật, trễ cũ tính người cũ;
- SOS không còn dòng trùng của GVCN, hạn +4;
- Khai bậc / KQ thi thật có hạn;
- N81 không ẩn các loại `khongAn30`.

**C:**
- số Bảng vận hành = số sổ nghĩa vụ (cùng hàm) cho mọi vai;
- xếp A–Z kiểu Việt;
- bấm tiêu đề để xếp;
- trần câu ở `tocDoDuong.ts`.

## 11. Chia PR đề xuất

1. **PR-A** (Opus 5.5 · high): trả lại = việc con + tự rút / tự thu hồi / huỷ + Thùng rác `xu_ly`. Rà `/code-review high` (migrate, logic người giữ).
2. **PR-B** (Opus 5.5 · high): bảng luật quá hạn + hàm đêm + SOS + Khai bậc + KQ thi thật + hết vai + đếm ngày. Rà `/code-review high`. Chạy sau PR-A (cùng `doiChieuSo`, `mywork.ts`).
3. **PR-C** (Opus 5.5 · medium): Bảng vận hành theo mockup v32 + N123. Song song PR-A được (khác tệp, trừ sổ nghĩa vụ chỉ đọc). Ảnh cặp, chủ SP duyệt trước merge.

## 12. Để lại cho người làm

- Tên hàm / cột cụ thể, cách đánh dấu vi phạm "không tính" và Trao đổi với PH đóng băng.
- Chỗ đặt bước con trong Tuyến (dùng lại thành phần bước sẵn có).
- Danh sách loại việc còn thiếu đường "người giữ hết vai".
