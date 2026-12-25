# F · Đầu Hồ sơ HV, khối công việc ở hồ sơ, người theo dõi (N467 ④ ⑧ ⑨)

Đọc mã trên main 25/12, đếm trên bản chép `mig.sqlite` (24/12, chỉ số). Chưa mở web, chưa chạy phép kiểm. Chỗ nào suy ra hoặc ước tính thì ghi "(đoán)".
Viết tắt: QL = Head CN + GĐCN. HS = hồ sơ.

## 1. Đang chạy thế nào

### 1.1 Hồ sơ HV, từ trên xuống (`web/src/modules/students/StudentDetailPage.tsx:396–556`)
1. Hàng tên: ‹ nguồn · tên + trạng thái · ‹ n/N › · Ghi tiến độ · + Task · ⋯.
2. Dải chỉ hiện khi có: chỉ xem, lớp cũ (N48), Tạm dừng, Sắp chuyển, Chờ duyệt.
3. Tab lộ trình, có "tuần 14/16" (`hoSo/HangLoTrinh.tsx`).
4. Dòng thông tin (`DauHoSo.tsx` `DongThongTin`): Lớp › · GVCN · TVV · Ý thức › · "W1 SEP – nay" · Môn học (chỉ khi thiếu môn) · Ghi chú (chỉ TVV) · Liên hệ.
5. Hai cột: trái `hoSo/DuongToiTarget.tsx` (Overall to, Kỳ vọng, Thiếu nhiều nhất; dãy mốc Đầu vào → từng MT → thi thật → Target; bấm lịch thi để sửa) · phải `hoSo/CanChuY.tsx` "Cần chú ý n" (4 dòng, "n việc nữa").
6. Tab Học thuật · Ý thức & Phối hợp. Hành trình đã bỏ (N454).

**Theo vai:** GV, GVCN, Head, GĐCN, QT thấy như trên. TVV thêm Ghi chú và việc Trao đổi với PH của người khác. CX không có Ghi chú riêng TVV. BPXL không có Case, PA, Ý thức (N57, N63 ⑤).

**Năm ý người góp ý muốn nhìn nhanh:**

| Ý | Nay | Ở đâu |
|---|---|---|
| Điểm tổng các lượt | CÓ | dãy mốc, ngay đầu trang |
| Còn cách mục tiêu bao xa | CÓ, chữ nhỏ 12 px | "-1.0" dưới mốc Target (`DuongToiTarget.tsx`, khối `hs-m-dich`) |
| Mấy report, vi phạm | CÓ bậc ("REPORT 1"), KHÔNG có số lần | ô Ý thức ở dòng thông tin |
| SOS mức mấy | THIẾU ở đầu; chỉ có trong tab Học thuật, lượt đang chọn (`DiemKyNang.tsx:124`) | |
| PA nào đang chạy | THIẾU ở đầu; phải kéo xuống bảng Case, đọc từng hàng (`CotCaseHv.tsx`) | |

→ Chỉ thiếu HAI ý. Dữ liệu cả hai đã về máy người dùng trong cùng một lần tải: `sosLevel` từng lượt (`profile.ts`), `plans[].status` từng Case. Không cần câu SQL mới.
Bẫy: `profile.ts:1134 activeInterventions` tên là "đang chạy" nhưng cộng MỌI PA chưa huỷ, kể cả xong. Đừng dùng; đếm `status = 'started'` của Case đang mở.

**Chữ thừa:** "W1 SEP – nay" (tab lộ trình đã có tuần n/N) · Case đang mở hiện hai lần (Cần chú ý và bảng Case) · Overall to lặp mốc cuối (giữ được: điểm nhìn chính).

### 1.2 Hồ sơ Lớp, từ trên xuống (`ClassOverviewPage.tsx`, `DauTrangLop.tsx`)
1. ‹ nguồn · mã lớp + chương trình · n HV · tuần n/N · Nhập điểm · + Task · ⋯.
2. Dòng GV, Xếp lịch.
3. Lượt mới nhất · Đạt MT % · SOS n · nhãn "Quá hạn của lớp" (chỉ QL), Chờ duyệt, Thiếu GV.
4. `ThanhViecLop.tsx`: "Việc cần làm · n việc · m quá hạn" + chip theo loại. Chỉ việc CỦA NGƯỜI XEM. Bấm chip mở panel "1 / n", có "Việc tiếp ›". Đã bỏ chip Nhập điểm (29/11).
5. Tab Học viên · Ý thức & Phối hợp · Phân tích · Báo cáo PH (+ Tổng kết) · phần gập Điểm Mock Test của lớp.

→ Head mở HS Lớp: biết "quá hạn 5" nhưng không có danh sách việc của lớp ở đây, phải sang Công việc rồi lọc lớp.

### 1.3 Việc gắn với HV / lớp bằng gì
| Loại | Gắn bằng |
|---|---|
| Việc máy sinh | `student_id` (đi theo HV khi chuyển lớp) hoặc `class_id` |
| Việc tay (+ Task) | lớp: `tasks.class_id` · HV: bảng `task_students` (nhiều HV) · việc con: `parent_task_id`, `cha_loai/cha_id` |
| Bình luận | `viec_binh_luan(loai, ref_id)`: theo việc, không theo HV |

"+ Task" ở hai hồ sơ (`congViec/NutTask.tsx` → `worklist/PanelViecNhap.tsx`) đã điền sẵn HV / lớp vào ô Liên quan. **Tạo việc ở hai nơi đã chạy**; ô Theo dõi mở ra rỗng.

### 1.4 "Mọi việc của HV này / lớp này": ĐÃ CÓ nguồn
- **HV:** `server/src/students/viecHocVien.ts:117 viecCuaHocVien` → `dauHoSo.viec {cuaBan, nguoiKhac}`. Khoá việc TRÙNG khoá `/my-work`, bấm mở cùng `PanelViec` (`DauHoSo.tsx viecSangPanel`). Xong ở đâu cũng xong cả hai.
  Còn thiếu: ① việc tay gắn HV chỉ hiện khi giao cho chính người xem · ② Nhập điểm, Tình hình học tập chỉ hiện của mình · ③ HV không còn học (`trangThaiEm !== 'active'`, `:146`) thì gần như rỗng.
- **Lớp:** `GET /classes/:id/viec-theo-em` (`server/src/classes/viecTheoEm.ts`) lấy thẳng từ `myWork`, lọc theo lớp. Có sẵn cả việc của người khác cho QL; web chỉ gọi `?chi=toi`. GV dựng từ `/my-work` đã nạp, không thêm request.

**Ai thấy việc nào (mã nay):** QL, QT, CX thấy mọi việc trong chi nhánh (`worklist/xemViec.ts:14`) · Admin chỉ nhóm chấm điểm · GV việc của mình + đang theo dõi · TVV việc của mình · việc tự giao cho mình: quản lý không thấy (N226 ④, `mgmttasks.ts:121`) · GV KHÔNG thấy việc Trao đổi với PH của TVV ở Cần chú ý (`CanChuY.tsx VIEC_PH`, N373 ⑤).
**HV chuyển lớp:** việc theo HV sang lớp mới; việc cũ của GV lớp trước vẫn của GV đó, làm nốt được (N71, N79, N83); Case theo GV lớp đang học (N140, N465).

### 1.5 Số đo
- 734 HV đang học, 80 lớp, 13 TVV (10 HV chưa có TVV), 46 GV đang dạy.
- Mỗi HV: việc PH / SOS / vi phạm mở trung vị 1, nhiều nhất 6 → 4 dòng là đủ. Mỗi lớp: trung vị 6, nhiều nhất 22 → phải gộp.
- Việc tay đang mở 71; chỉ 13 gắn HV, 12 gắn lớp.
- PA đang chạy 887 ở 321 HV (trung vị 3, nhiều nhất 7) → "PA nào đang chạy" phải là MỘT SỐ, không liệt kê tên.
- **738 / 887 PA đang chạy (83 %) là Tutor.** Bỏ Tutor thì còn 149 PA ở 103 HV (trung vị 1, nhiều nhất 4). Ô PA phụ thuộc cách xử lý PA Tutor (phần C).

## 2. Luật liên quan
| Mã | Ý | Tình trạng |
|---|---|---|
| N354, N373 | Đầu HS HV mới, "Cần chú ý"; ⑤ Trao đổi PH chỉ TVV thấy | hiệu lực; ⑤ do PTA quyết, chủ SP đổi được |
| N454 | Bỏ Hành trình | hiệu lực |
| N468 | Bỏ dòng điểm lặp, bấm tên lượt mở phiếu | hiệu lực, chưa làm |
| N412 | Ghi chú riêng chỉ TVV + Lead TVV | hiệu lực |
| N458 | Một nút "+ Task" ở ba nơi | hiệu lực, N467 ⑧ giữ nguyên |
| N374 → N409 | Làm riêng từng HV, nhưng cùng lớp cùng loại vẫn một dòng "n HV" | N409 là bản mới |
| N462 | Mặc định "Chưa xong" | hiệu lực |
| N226 ④ | Việc tự giao cho mình: quản lý không thấy | hiệu lực |
| N253 → N258 | SOS: việc chính chỉ GVCN + Head + GĐCN theo dõi; bước con, Case, PA không ai ("rối trong phần đang theo dõi") | **đụng N467 ⑨**, xem 4C |
| N279 ③ | Báo PH: QL + mọi GV + TVV; CX khi là Meeting; BPXL chỉ việc ảnh hưởng xếp lịch (HV mới, chuyển lớp) | hiệu lực, **mã chưa có phần BPXL** |
| N173, N167 | Người theo dõi mặc định tính khi đọc; Admin chỉ ở vận hành lớp | hiệu lực |
| N206 Q5 | Người theo dõi mặc định không nhận tin giao, đổi hạn, bình luận | hiệu lực |
| N287 ③ | Thêm bất kì ai theo dõi, chỉ mở đúng việc đó | hiệu lực |

Luật nói khác mã: N279 ③ cho BPXL theo dõi việc ảnh hưởng xếp lịch, nhưng `theoDoiMacDinh.ts LUAT` không có cột BPXL. BPXL nay được báo bằng việc "Nhận thông tin" của riêng mình (N77, `classes/lienPhongBan.ts:355`).

## 3. Ý mới đụng vào gì
- **Màn:** `DuongToiTarget.tsx`, `DauHoSo.tsx`, `CanChuY.tsx`, `ThanhViecLop.tsx`, `PanelViecNhap.tsx`, `TabTheoDoi.tsx`; hướng dẫn trong app và MANUAL (N466) có chữ "Cần chú ý", "Việc cần làm".
- **API:** không đường mới. `viecCuaHocVien` thêm việc tay của người khác (một câu theo `task_students`, lọc `coQuyenViec`). HS Lớp bỏ `?chi=toi` cho QL.
- **Phép kiểm phải sửa:** trần số câu ở `prDot28b1.tests.ts:379` (QL 18, GV 15, CX 7), `prDot20c.tests.ts:148`, `prLop1Lop.tests.ts`.
- **Hàm đêm, bảng dữ liệu, migrate:** không đụng. Người theo dõi mặc định không ghi dòng.
- **Chỗ dễ hỏng:**
  1. Lộ việc: thêm việc tay của người khác mà quên `coQuyenViec` → lộ việc tự giao (N226 ④). Phải có phép kiểm quyền.
  2. Theo dõi có hai đường đọc: panel đọc `LUAT`, tab Đang theo dõi dùng câu lọc riêng (`worklist/giaoViec.ts:3034 LE_CTE`, `yThuc/tuyen.ts:1478 sosMacDinh`). Sửa một nơi → panel ghi "có theo dõi" mà tab không hiện.
  3. SOS xong gửi tin cho mọi người theo dõi, kể cả mặc định (`yThuc/sosCha.ts:303 baoXongCha`) → thêm người là thêm tin.
  4. Đếm hai lần: khối ở HS và badge Công việc phải cùng cách đếm (`demDongViec`, `donViDem`).

## 4. Phương án

### 4A. Đầu Hồ sơ HV

**Cách 1 (CHỌN): thêm hai ô vào hàng số đang có, bỏ một chữ.** Khung chủ SP duyệt 23/12 giữ nguyên.
```
Lớp FT-x ›  GVCN A  TVV B  Ý thức REPORT 1 · 2 lần ›              Liên hệ
──────────────────────────────────────────────────────────────────────────
Overall            Kỳ vọng    Thiếu nhiều nhất  SOS       PA         │ Công việc 5
5.5 ◆ Mock Test 4  6.0 -0.5   Writing 1 -1.5 ›  2 W, S ›  3 đang ›   │ (xem 4B)
      W2 DEC                                                         │
Đường tới Target                          Dự kiến thi MAR            │
4.5────5.0────5.0────5.5────○────⚑ 6.5                               │
Đầu vào MT 1  MT 2  MT 3 MT 4     Target                             │
                                  còn 1.0   (chữ to bằng hàng mốc)   │
```
- SOS: mức + kỹ năng của lượt đủ điểm gần nhất, bấm chọn lượt đó ở Học thuật. PA: số PA đang chạy, bấm cuộn tới bảng Case.
- Không SOS, không PA → không có ô (K6). Đã có kết quả thi thật → ẩn cả hai (N46). BPXL không thấy (N63 ⑤).
- "còn 1.0" thay "-1.0", chữ to hơn. Bỏ "W1 SEP – nay" khi xem lộ trình đang học; lộ trình cũ giữ.
- Bề ngang 1280: năm ô cần khoảng 746 px, có 780 px (đoán, phải dựng thử).
- Được: đủ năm ý trong một tầm mắt, thêm 2 cụm chữ, bớt 1, không thêm hàng, 0 lần bấm (nay 1–2 lần bấm + kéo). Mất: hàng số dày hơn. Cỡ: nhỏ, chỉ web.

**Cách 2: hàng năm ô bằng nhau, trả lời đúng năm câu.**
```
Lớp FT-x ›  GVCN A  TVV B                                         Liên hệ
──────────────────────────────────────────────────────────────────────────
Còn tới Target   Overall       SOS       PA đang chạy   Ý thức
1.0              5.5  MT 4     2 W, S ›  3 ›            REPORT 1 ›
Đường tới Target …
```
- Được: đọc như một bảng tóm tắt. Mất: bỏ Overall to, Kỳ vọng và Thiếu nhiều nhất phải tìm chỗ khác; đổi khung vừa duyệt, trái lời "bám vào cái đang có". Cỡ: vừa.

Chọn Cách 1: chỉ thiếu hai ý thì chỉ thêm hai ô. Cách 2 làm mockup so sánh theo K16.

### 4B. Khối Công việc ở hồ sơ
Tên: **"Công việc"** ở cả hai hồ sơ (thay "Cần chú ý" và "Việc cần làm"): cùng tên trang, cùng nguồn. Không nút tạo riêng trong khối, "+ Task" đã ở đầu trang (N458).

**Cách 1 (CHỌN): nâng hai khối đang có, dùng chung một kiểu dòng.**

HV, cột phải như nay:
```
Công việc 5
▣ Trao đổi với PH      27/12        [Làm]     ← của tôi, có nút
▣ SOS                  Tên GVCN  30/12  ›     ← của người khác, mờ hơn
▣ Gọi tư vấn thi       Tên TVV   28/12  ›     ← việc tay gắn HV (mới)
▣ Kết quả PA W1        Tên GV    29/12  ›
1 việc nữa ⌄
```
- Bỏ dòng Case "Mở Case" không ai phải làm gì: bảng Case ngay dưới đã có. Case có bước chờ (đề PA, ghi kết quả) vẫn là việc nên vẫn hiện. Khi Case thành việc con của SOS (③), gom còn một dòng SOS.
- Việc ý thức: chỉ dòng việc ở đây, lịch sử ở tab Ý thức (giữ như nay).

Lớp, đúng chỗ dải chip hiện nay:
```
Công việc 6 · 2 quá hạn ⌄   [Case 3] [Ý thức 2] [Vận hành 1]
  └ bấm "Công việc" mở ra:
    ▣ Trao đổi với PH · 4 HV    Tên TVV    27/12  ›    ← bấm mở từng HV (N409)
    ▣ Ghi kết quả PA · 2 HV     bạn        29/12  ›
    ▣ Bàn giao lớp              Tên Admin  30/12  ›    ← việc của lớp, không gắn HV
    3 việc nữa ⌄
```
- Gập sẵn, mở ra mới thấy: đầu trang không cao thêm, bảng Học viên không bị đẩy xuống.
- GV: việc của mình ở lớp. QL: mọi việc của lớp, nhãn "Quá hạn của lớp" nhập vào đây (bớt một nhãn). TVV: việc HV của mình ở lớp. Đúng quyền đang có, không mở thêm.

| | HV | Lớp |
|---|---|---|
| Hiện gì | mọi việc còn mở của HV, theo quyền | việc của lớp + việc HV gộp "n HV" |
| Số dòng | 4, rồi "n việc nữa" | 0 (gập), mở ra 6 |
| Tạo | + Task, điền sẵn HV | + Task, điền sẵn lớp |
| Bấm | mở `PanelViec` | mở `PanelViec`, "Việc tiếp ›" |

- Đồng bộ thật: cùng khoá việc, cùng panel, cùng đường lưu. Dùng lại `viecCuaHocVien`, `viec-theo-em`, `PanelViec`, `gopHien`, `gopViecTheoLop`, `chipViecLop`, `IconNhom`, `ChipHan`.
- Việc đã xong: không hiện trong khối (N462); xem ở Công việc › Đã xong.
- Được: không trang mới, không đếm hai lần, Head xem việc cả lớp tại chỗ (nay sang Công việc rồi lọc lớp, khoảng 3 lần bấm (đoán); còn 1). Mất: vai QL tải thêm phần việc người khác (đã tính trong `myWork`, cần đo). Cỡ: vừa.

**Cách 2: tab "Công việc" riêng ở cả hai hồ sơ.** Đủ chỗ cho bộ lọc, việc đã xong. Mất: thêm một tab, ẩn việc sau một lần bấm, thành bản thứ hai của trang Công việc, đúng thứ người họp than "một việc nhiều giao diện". Cỡ: vừa–lớn.

**Cách 3: danh sách đủ, luôn mở, trên cùng trang.** Thấy ngay. Mất: lớp nhiều việc đẩy bảng HV xuống hơn 200 px (đoán); HV có trung vị 1 việc thì khối rộng gần rỗng. Cỡ: vừa.

### 4C. Theo dõi: loại việc × vai
✓ = có nay · **+** = thêm theo lời chủ SP · – = không. QL ✓ mọi dòng, trừ việc tay gắn HV (**+**) và hai dòng cuối (–).

| Loại việc | GVCN | GVBM | TVV | Admin | BPXL | Đổi gì |
|---|---|---|---|---|---|---|
| SOS (việc chính) | ✓ | **+** | **+** | – | – | sửa N258 |
| Vi phạm: xử lý | ✓ | ✓ | **+** | – | – | |
| Trao đổi với PH từ vi phạm | ✓ | ✓ | ✓ | – | – | không (N279 ③) |
| Trao đổi với PH khác, Tình hình học tập | ✓ (qua GV lớp) | ✓ | **+** | – | – | |
| Bước tiếp sau thi | ✓ (qua GV lớp) | ✓ | **+** | – | – | Chốt lộ trình là việc của lớp, GVCN làm: giữ |
| Meeting trong SOS | qua dòng SOS | qua dòng SOS | qua dòng SOS | – | tự làm phần xếp lịch | không đổi riêng; CX như nay |
| Bàn giao, chuyển lớp, HV mới, đổi GV | ✓ (qua GV lớp) | ✓ | **+** khi gắn HV | ✓ | **+** | đúng N279 ③ |
| Xếp lịch MT | ✓ (qua GV lớp) | ✓ | – | ✓ | **+** | |
| Bổ sung hồ sơ, thi thật | ✓ (qua GV lớp) | ✓ | **+** | ✓ | – | |
| Việc tay gắn HV | **+** | **+** | **+** | – | – | điền sẵn, bỏ ra được; QL cũng **+** |
| Case, PA, Kết quả PA | – | – | – | – | – | GIỮ không ai (N204 ②, N253); xem qua dòng SOS |
| Chấm Test, Báo cáo PH | – | – | – | – | – | giữ, kể cả QL |

**Để ý:** bước tiếp, thi thật, bổ sung hồ sơ, bàn giao, xếp lịch MT nay chỉ có người theo dõi khi ĐÃ giao cho người khác (`giaoViec.ts:169`); còn ở người theo luật thì không ai theo dõi. Đề xuất giữ: khối Công việc ở hồ sơ đã cho thấy.

**Có ngập không (số trên bản chép):**
| Phương án | Lượt theo dõi thêm | Mỗi người |
|---|---|---|
| SOS thêm GVBM + TVV | +500 / 51 người | trung vị +8 dòng, nhiều nhất +27 |
| Vi phạm, việc khác thêm TVV | gần 0 (5 dòng) | |
| Nếu Case cũng theo dõi riêng | +5.422 | trung vị +94, nhiều nhất +279 → ngập, đúng điều N253 đã bỏ |

**Tin chuông:** theo dõi mặc định không nhận tin giao, đổi hạn, bình luận (N206 Q5). Chỉ có tin "SOS xong" gửi mọi người: 103 lần / 30 ngày → thêm khoảng 360 tin / 30 ngày / 51 người, tức 7 tin mỗi người mỗi tháng (nay trung vị 24,5 tin mỗi tuần). Đề xuất: GVBM và TVV mặc định KHÔNG nhận tin này → tăng 0.

**Sửa ở đâu:** `theoDoiMacDinh.ts LUAT` thêm cột `tvv`, `bpxl`; nơi gọi truyền TVV của HV (`yThuc/sosCha.ts:237, 253`; `worklist/`: `giaoViec.ts:170, 207, 228, 3069`, `tuyenChinh.ts:140`, `heViec.ts:76`), BPXL lấy từ `cvxlCuaLop` / `nhomVaiCn`; mở hai câu lọc của tab Đang theo dõi. `LE_CTE` có trần 20 vế UNION. Không migrate. Cỡ: vừa.

**Cách khác:** ② ghi dòng theo dõi thật cho từng người: dễ đếm nhưng đổi GV là sai, phải migrate, bỏ. ③ chỉ cho xem ở khối Công việc trong hồ sơ, không vào Đang theo dõi: không ngập nhưng trái lời "gắn theo dõi đủ".

### 4D. Mockup Đợt 30: mượn gì, bỏ gì
- **Mượn:** chữ to hơn · một HV một dòng · hết việc khẩn thì gập còn một dòng · "n việc nữa" sau vài dòng · xong việc có "Việc tiếp".
- **Bỏ:** "+ Ghi" thay "+ Task" (trái N458) · bố cục hai cột "Bàn làm việc" · cột "Đang chờ", công tắc Học thuật / Kinh doanh · bảng đổi cột theo vai · tab Cuối khoá riêng · nhắc hàng loạt (N374) · khối Hành trình (N454) · L1–L7 (chủ SP chưa trả lời).

### 4E. Thứ tự làm (đề xuất)
1. Theo dõi (4C): logic, chủ SP đã nói rõ, không đổi hình; chỉ chờ câu hỏi 1. 2. Đầu HS HV (4A) cùng N468, sau khi chốt cách bỏ Tutor. 3. Khối Công việc (4B), sau khi có thiết kế Case trong SOS (③) để khỏi sửa hai lần.

## 5. Câu phải hỏi chủ SP
1. **SOS: thêm GVBM và TVV vào theo dõi, còn Case, PA vẫn không ai theo dõi riêng?** Khuyến nghị: đúng vậy. Mỗi người thêm khoảng 8 dòng; nếu thêm cả Case thì khoảng 94 dòng, lại rối như lần 16/12 anh / chị bảo bỏ.
2. **GV có thấy việc Trao đổi với PH của TVV trong khối Công việc của HV không?** Nay không. Lời ⑨ cho GV theo dõi việc này thì giấu ở hồ sơ là trái nhau. Khuyến nghị: thấy tên việc, người làm, hạn, kết quả; Ghi chú riêng của TVV vẫn giấu (N412).
3. **Việc tay gắn HV: tự điền người theo dõi (GVCN, GVBM, TVV, Head, GĐCN), bỏ ra được?** Khuyến nghị: có; trừ việc tự giao cho mình (N226 ④).
4. **Đầu Hồ sơ HV: Cách 1 hay Cách 2?** Khuyến nghị Cách 1. Hỏi kèm mockup, không hỏi bằng chữ.
5. **Đổi tên "Cần chú ý" và "Việc cần làm" thành "Công việc"?** Khuyến nghị: đổi. Hỏi kèm mockup.
