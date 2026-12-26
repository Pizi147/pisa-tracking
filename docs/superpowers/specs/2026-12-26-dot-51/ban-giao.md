# Bàn giao Đợt 51 · Mỗi việc ghi rõ ai làm gì với ai (N509)

Nhánh `phong/dot-51-ai-lam-gi`, từ main d187604e8. Năm việc, mỗi việc một commit. Không migrate, không đổi quyền, không đổi hạn, không thêm nút hay màn.

## 1 · Đã đổi gì

1. **Họp SOS chỉ gặp HV.** Hai mã họp cũ (HV · HV và PH) coi như một, lúc đọc cấu hình, đồng bộ điểm, đổi mức SOS, chọn bước, khôi phục, Tuyến. Dòng cũ trong dữ liệu không sửa.
2. **Họp vi phạm gặp PH, về CX trước**, rồi GĐCN, rồi Head. Họp SOS vẫn GĐCN, CX, Head. Việc đang mở của GĐCN không nhảy sang CX.
3. **Tên việc**: "Xếp lịch họp với HV / với PH", "Kết quả họp với HV / với PH" ở danh sách, panel, Tuyến, chuông, việc đã xong. Tên nhóm và bộ lọc giữ nguyên.
4. **Mô tả máy viết có chủ ngữ** là vai đang giữ việc; giao tay cho người không giữ vai đó thì ghi tên người. Chữ người gõ luôn thắng. Việc chính SOS và Xử lý vi phạm có mỗi vai một dòng. Chỉ thêm lúc hiện, không ghi vào `discipline_measures.note`.
5. **Rà chữ còn lại** về buổi họp ở quy chế, gợi ý, chữ mờ trong ô, hướng dẫn, bản tiếng Anh.

## 2 · Chữ trước và sau

### Mô tả từng việc

| Việc | Trước | Sau |
|---|---|---|
| Họp SOS · xếp lịch | Xếp lịch họp CX/GĐCN với HV sau MT2. | BPXL xếp lịch để GĐCN/CX gặp HV về SOS sau MT2. |
| Họp SOS · kết quả | Họp với HV về SOS 3 sau MT2, ghi kết quả họp. | GĐCN gặp HV về SOS 3 sau MT2, ghi kết quả họp. |
| Họp vi phạm · xếp lịch | Xếp lịch họp CX/GĐCN với PH về vi phạm. | BPXL xếp lịch để CX/GĐCN gặp PH về vi phạm. |
| Họp vi phạm · kết quả | Họp với PH về 3 vi phạm, ghi kết quả họp. | CX gặp PH về 3 vi phạm, xử lý RP 2.1 + M, ghi kết quả họp. |
| GVCN meeting với HV | Họp với HV về SOS 3 sau MT2. | GVCN gặp HV về SOS 3 sau MT2. |
| Trao đổi ngắn với HV | Trao đổi ngắn với HV về SOS 1 sau MT2. | GVCN trao đổi ngắn với HV về SOS 1 sau MT2. |
| Việc phối hợp tên tự đặt | Kèm Listening về SOS 3 sau MT2. | GVCN: Kèm Listening về SOS 3 sau MT2. |
| Trao đổi với PH (mọi nguồn) | Trao đổi với PH về … | TVV trao đổi với PH về … |
| Báo lại PH | Báo lại PH: xử lý … | TVV báo lại PH: xử lý … |
| Vi phạm bị trả lại | Sửa vi phạm bị trả lại, gửi lại TVV. | GV sửa vi phạm bị trả lại, gửi lại {TVV, GVCN, CX hoặc Head, đúng người đã trả}. |
| Lần xử lý bị trả lại | Sửa lần xử lý bị trả lại, gửi lại TVV. | GVCN sửa lần xử lý bị trả lại, gửi lại {vai người đã trả}. |
| Nhận thông tin | Nắm thông tin chuyển lớp của … | BPXL nắm thông tin chuyển lớp của … |
| Bàn giao HV | Bàn giao HV lớp A cho GVCN lớp B. | GVCN bàn giao HV lớp A cho GVCN lớp B. |
| Bàn giao môn | Bàn giao phần môn lớp A cho GV lớp B. | GV Reading bàn giao phần Reading lớp A cho GV lớp B. |
| Bàn giao lớp (đổi GV) | Bàn giao lớp A cho {GV mới}. | {GV cũ} bàn giao lớp A cho {GV mới}. |
| Thi thật | Ghi kết quả thi thật. | TVV ghi kết quả thi thật của HV. |
| Bước tiếp | Chốt bước tiếp theo sau thi thật. | TVV chốt bước tiếp với HV sau thi thật. |
| Chốt lộ trình | Chốt lộ trình lớp A. | Head chốt lộ trình lớp A. |
| Xếp lịch MT | Xếp lịch MT1. | Head xếp lịch MT1 cho HV. (đã giao BPXL thì "BPXL") |
| Bổ sung hồ sơ | Bổ sung thông tin còn thiếu của HV. | TVV bổ sung thông tin còn thiếu của HV. |

### Mô tả việc chính

| Việc chính | Trước | Sau |
|---|---|---|
| SOS | GVCN: GVCN meeting… · TVV: Trao đổi với Phụ huynh HV · CX/GĐCN: Lên lịch meeting với HV để nắm… | **GVCN:** gặp HV về kết quả MT2. **TVV:** trao đổi với PH. **BPXL:** xếp lịch để GĐCN/CX gặp HV. **GĐCN/CX:** gặp HV để nắm nguyện vọng, khó khăn và thống nhất định hướng hỗ trợ, ghi kết quả họp. (chỉ hiện dòng có việc) |
| Xử lý vi phạm, bậc không họp | RP 1.1 · 1 vi phạm · ngày | câu cũ, thêm **GVCN:** xử lý vi phạm với HV, chọn bậc. **TVV:** trao đổi với PH. |
| Xử lý vi phạm, bậc có họp | như trên | hai dòng trên, thêm **BPXL:** xếp lịch để CX/GĐCN gặp PH. **CX/GĐCN:** gặp PH, ghi kết quả họp. |

### Chữ còn lại (Việc 5)

| Chỗ | Trước | Sau |
|---|---|---|
| Quy chế Phối hợp SOS (`quyCheYThuc.ts`) | BPXL xếp lịch · CX ghi kết quả | BPXL xếp lịch · GĐCN/CX gặp HV, ghi kết quả |
| Hộp duyệt bậc có họp (`loaiYeuCau.ts`) | BPXL xếp lịch họp · GĐCN/CX ghi kết quả họp | BPXL xếp lịch họp với PH · CX/GĐCN ghi kết quả họp |
| Gợi ý nhóm Xếp lịch họp (`mywork.ts`) | Meeting CX/GĐCN — xếp lịch họp… | Xếp lịch để GĐCN/CX gặp HV (SOS) hoặc CX/GĐCN gặp PH (vi phạm)… |
| Gợi ý nhóm Kết quả họp (`mywork.ts`) | Mặc định GĐCN | Họp SOS với HV: mặc định GĐCN, rồi CX. Họp vi phạm với PH: mặc định CX, rồi GĐCN. |
| Câu báo không ghi được kết quả họp (`giaoViec.ts`) | Chỉ CX, TVV của HV hoặc Head… | Chỉ GĐCN, CX, TVV của HV hoặc Head… (quyền không đổi) |
| Bước Meeting bổ sung của quy trình SOS (`cases/sos.ts`) | CX / GĐCN meeting với HV | GĐCN / CX meeting với HV |
| Chữ mờ ô Kết quả họp (`KhoiGiaoViec.tsx`) | HV, PH nói gì, thống nhất gì | HV nói gì… (SOS) · PH nói gì… (vi phạm) |
| Chữ mờ ghi buổi gặp SOS (`PhoiHopSosSection.tsx`) | …thống nhất gì với HV / phụ huynh | …thống nhất gì với HV |
| Chữ mờ bảng Phối hợp SOS (`BangPhoiHop.tsx`) | Cần báo gia đình gì, mời ai họp · Đã báo PH gì, hẹn họp ngày nào, kết quả buổi họp | Cần báo gia đình gì · Đã báo PH gì, PH nói gì, hẹn gì |
| Định nghĩa số liệu Meeting quá hạn (`metrics.ts`) | HV hoặc HV / PH còn Cần xử lý | với HV còn Cần xử lý |
| Hướng dẫn BPXL, CX | Họp vi phạm: ở Ý thức & PH › Vi phạm. | Họp SOS: GĐCN/CX gặp HV; họp vi phạm: CX/GĐCN gặp PH, ở Ý thức & PH › Vi phạm. |
| Hướng dẫn CX, QL, TVV | GĐCN ghi kết quả họp; "Buổi gặp HV (có thể cả phụ huynh)…" | GĐCN gặp HV, ghi kết quả; "SOS 3: … gặp HV. Vi phạm RP 2.1 + M: … gặp phụ huynh." |

Đã xem và giữ: `KhoiTuyen.tsx`, `metrics.ts` dòng 203 (đề xuất chung), hướng dẫn GV / QL "việc của GĐCN / CX" (nói chung cả hai loại họp).

## 3 · Bảng câu K19

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| A1, A2, A5 | Không có nguồn việc mới. SOS: BPXL xếp lịch, GĐCN/CX gặp HV. Vi phạm: BPXL xếp lịch, CX/GĐCN gặp PH. | Đ51-1a, 2a |
| A4 | HV còn dòng họp loại cũ: đồng bộ điểm, đổi mức, chọn bước, khôi phục đều không sinh buổi thứ hai. | Đ51-1a, 1b, 1c |
| D1 | Danh sách, panel, Tuyến, chuông cùng tên, cùng người giữ. | Đ51-2a |
| D6, U5 | Việc đã xong vẫn có Mô tả; việc chính chỉ hiện dòng vai có việc. | Đ51-4d |
| F3 | Quyền không đổi. BPXL và Lead BPXL không thấy bậc, số vi phạm, chữ GVCN. | Đ51-4a, PRC-6 |
| F4 | Người giữ hết vai: lùi theo thứ tự của loại họp, câu Mô tả đổi theo. | Đ51-2a, 2b |
| E5 | Không thêm trạng thái; `note` của lần xử lý không đổi. | Đ51-4d |
| G4, H1 | Không đổi nguồn đếm. | bất biến chung `prN222BatBien` (chạy trong check đầy đủ) |
| I | Không migrate. Dòng họp loại cũ và cấu hình đã lưu chỉ đổi cách đọc. | Đ51-1a, 1b, 1c |

## 4 · Tốc độ + compute

- Không thêm request, không thêm câu SQL: `tocDo.run` đạt mọi trần số câu (panel, Tuyến, `/my-work`, chuông). Vai của người giữ đọc từ tập vai đã nhớ trong request (`giuVai`).
- Tập vai đó thêm CX trong cùng câu, nên mỗi CX là thêm 1 dòng đọc. Hai trần dòng nâng theo: `BPXL /my-work` 77 → 79 (đo 78), `TVV /classes/{lopFT}/ho-so` 290 → 292 (đo 291). Bỏ CX khỏi tập đó thì hai đường về dưới trần cũ, đã thử.
- Băm Công việc (`TD4-a`): chụp lại 4 trong 11 góc (QL toi, QL tat-ca, QT tat-ca, QT tat-ca cn). Thay ngược đúng các chữ đã đổi (tên việc họp, hai câu gợi ý) thì cả 11 băm trùng ảnh trước.

## 5 · [XM]

1. **Dòng GVCN ở việc chính Xử lý vi phạm.** Kế hoạch ghi "xử lý, gửi báo cáo". Trong mã GVCN không có bước gửi báo cáo (TVV báo PH), nên ghi "xử lý vi phạm với HV, chọn bậc".
2. **HV chưa có TVV, việc Trao đổi với PH đang ở Head.** Vẫn ghi "TVV trao đổi với PH", vì Head giữ việc chỉ để gán TVV (Đợt 36c). Giao tay cho Head thì ghi tên người.
3. **Thêm tay buổi họp thứ hai** trong cùng lượt SOS nay báo "đã có": hai mã họp là một.
4. **CX vẫn theo dõi** phần Xếp lịch họp do BPXL giữ, như trước.
5. **Nhãn loại bước "Meeting CX/GĐCN (sau Mock) · HV"**, tên nhóm "Meeting CX/GĐCN" và bộ lọc giữ nguyên.
6. **"TVV chỉ báo PH khi có Meeting CX / GĐCN"** ở hướng dẫn QL có vẻ cũ so với luật nay. Ngoài phạm vi, chưa sửa.
7. **Nội dung lần xử lý trong dữ liệu của việc báo PH** (`baoPhTvv.ts`) vẫn là câu một dòng, không có dòng vai. Câu máy ghi vào `note` cũng giữ như cũ.
8. Bốn câu tiếng Anh cũ có "HV / PH" ở `en/cv2.ts` không còn chỗ nào gọi từ trước đợt này. Chưa xoá.

## 6 · Để bấm thử cuối

- **BPXL**: mở Xếp lịch họp của SOS và của vi phạm. Tên có "với HV" / "với PH"; họp vi phạm không thấy bậc, số vi phạm.
- **CX**: chi nhánh có cả CX và GĐCN, xử lý RP 2.1 + M. Kết quả họp với PH vào Công việc của CX, chuông cùng tên.
- **GĐCN**: SOS 3 sau MT2. Kết quả họp với HV vào Công việc của GĐCN; đổi người sang CX thì Mô tả đổi thành "CX gặp HV…".
- **GVCN**: panel Xử lý vi phạm, đổi ô tích và bậc. Mô tả thêm / bớt hai dòng BPXL, CX/GĐCN theo bậc có họp hay không; gõ ghi chú rồi lưu thì chữ còn nguyên.
- **GV / GVCN**: vi phạm bị Head hoặc CX trả lại. Câu ghi đúng "gửi lại Head" / "gửi lại CX".
- **TVV**: Trao đổi với PH của SOS, vi phạm, kết quả Test. Mô tả bắt đầu bằng "TVV".
- Cả màn ở 1440: ô Mô tả việc chính nay nhiều dòng hơn, xem có đẩy nút chính xuống không.

## 7 · Phép đã chạy

- Phép mới `prDot51`: đỏ trên mã cũ rồi xanh. Riêng Đ51-2b (việc đang mở của GĐCN không nhảy sang CX) chưa từng đỏ: mã cũ đã đúng, phép này giữ cho khỏi hỏng.
- 99 tệp phép kiểm có đọc khối việc, Tuyến, Mô tả, hướng dẫn, bản Anh: năm lượt đạt hết; một lượt đỏ 1 phép (45-10), do panel lần xử lý chưa có dòng vai như việc TVV. Đã sửa ở `xuLy.ts`; lượt cuối (10 tệp, có cả phép đó) 1027 đạt.
- Chín tệp khác (duyệt, SOS, Ý thức, BPXL): 647 đạt.
- `tocDo.run`: 97 đạt, sau khi chụp lại 4 băm và nâng hai trần dòng ở mục 4.
- `tsc` máy chủ và web: không lỗi. Máy kiểm giao diện trên bốn tệp web đã sửa: 8 "phải sửa", đều ở dòng có từ trước, đợt này chỉ đổi chữ.
- CHƯA chạy: `npm run check` đầy đủ, thử trên bản chép dữ liệu (K22), chụp ảnh màn.
- Chạy lẻ bằng `PISA_NHOM=k/6` cùng `PISA_CHI_TEP` thì nhóm 2 trở đi đỏ 14 phép cũ (PR-T, YT4…). Chạy không chia nhóm thì đạt cả, nên nghi do cách chia nhóm khi chạy lẻ; check đầy đủ sẽ cho kết quả chắc.
