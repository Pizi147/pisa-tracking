# Bàn giao Đợt 51: mỗi việc ghi rõ ai làm gì với ai

Nhánh `claude/dot-51-ai-lam-gi`, đã gộp main tới 8682d7310. Luật: `plan.md` N509, N504. Đề bài: `ke-hoach.md`. Không migrate, không đổi quyền, không đổi hạn, không thêm nút hay màn.

## Đã đổi gì
1. **Họp SOS chỉ gặp HV.** Mọi MT, mọi mức sinh một loại họp. Quản trị và "+ Thêm việc" còn một lựa chọn họp. Dòng cũ loại "HV / PH" vẫn đọc, sửa, bỏ, khôi phục được; đồng bộ lại điểm không sinh buổi họp thứ hai.
2. **Kết quả họp vi phạm giao CX trước**, rồi GĐCN, rồi Head. Họp SOS vẫn GĐCN trước. Việc đang mở giữ người đang giữ.
3. **Tên việc có "với ai"** ở danh sách, panel, Tuyến, chuông, Đang theo dõi, Đã hoàn thành. Một hàm `tenHop(phan, viPham)` ở `shared/domain/sos.ts` (39a-3 gọi lại được). Tên nhóm, bộ lọc giữ "Xếp lịch họp", "Kết quả họp".
4. **Mô tả mở đầu bằng người làm.** Vai đang giữ việc; giao tay cho người không giữ vai đó thì ghi tên. Việc chính SOS và vi phạm có mỗi vai một dòng. Tính lúc đọc, không lưu; chữ người gõ giữ nguyên và thắng.
5. **Chữ còn lại** ở quy chế, hướng dẫn, gợi ý ô nhập, câu báo lỗi, bản Anh.

## Chữ trước và sau
| Chỗ | Trước | Sau |
|---|---|---|
| Tên việc họp SOS | Xếp lịch họp · Kết quả họp | Xếp lịch họp với HV · Kết quả họp với HV |
| Tên việc họp vi phạm | Xếp lịch họp · Kết quả họp | Xếp lịch họp với PH · Kết quả họp với PH |
| Mô tả, họp SOS xếp lịch | Xếp lịch họp CX/GĐCN với HV sau MT2. | BPXL xếp lịch để GĐCN/CX gặp HV về SOS sau MT2. |
| Mô tả, họp SOS kết quả | Họp với HV về SOS 3 sau MT2, ghi kết quả họp. | GĐCN gặp HV về SOS 3 sau MT2, ghi kết quả họp. |
| Mô tả, họp vi phạm xếp lịch | Xếp lịch họp CX/GĐCN với HV và PH về vi phạm. | BPXL xếp lịch để CX/GĐCN gặp PH về vi phạm. |
| Mô tả, họp vi phạm kết quả | Họp với HV và PH về 3 vi phạm, ghi kết quả họp. | CX gặp PH về 3 vi phạm, xử lý RP 2.1 + M, ghi kết quả họp. |
| GVCN meeting | Họp với HV về SOS 3 sau MT2. | GVCN gặp HV về SOS 3 sau MT2. |
| Trao đổi ngắn | Trao đổi ngắn với HV về SOS 1 sau MT2. | GVCN trao đổi ngắn với HV về SOS 1 sau MT2. |
| Việc phối hợp tên tự đặt | {tên} về SOS 3 sau MT2. | GVCN: {tên} về SOS 3 sau MT2. |
| Trao đổi với PH | Trao đổi với PH về … | TVV trao đổi với PH về … |
| Báo lại PH | Báo lại PH: xử lý … | TVV báo lại PH: xử lý … |
| Bị trả lại | Sửa vi phạm bị trả lại, gửi lại TVV. | GV sửa vi phạm bị trả lại, gửi lại GVCN. (TVV, CX, Head: theo người đã trả) |
| Nhận thông tin | Nắm thông tin chuyển lớp của … | BPXL nắm thông tin chuyển lớp của … |
| Bàn giao | Bàn giao HV lớp A cho GVCN lớp B. | GVCN bàn giao HV lớp A cho GVCN lớp B. |
| Bàn giao môn | Bàn giao phần môn lớp A cho GV lớp B. | GV Reading bàn giao phần Reading lớp A cho GV lớp B. |
| Bàn giao đổi GV | Bàn giao lớp A cho {GV mới}. | {GV cũ} bàn giao lớp A cho {GV mới}. |
| Thi thật · bước tiếp | Ghi kết quả thi thật. · Chốt bước tiếp theo sau thi thật. | TVV ghi kết quả thi thật của HV. · TVV chốt bước tiếp với HV sau thi thật. |
| Chốt lộ trình · xếp lịch MT · bổ sung hồ sơ | Chốt lộ trình lớp A. · Xếp lịch MT1. · Bổ sung thông tin còn thiếu của HV. | Head chốt lộ trình lớp A. · Head (hoặc BPXL được giao) xếp lịch MT1 cho HV. · TVV bổ sung thông tin còn thiếu của HV. |
| Việc chính SOS | **GVCN:** GVCN meeting với HV. **TVV:** Trao đổi với Phụ huynh HV. **CX/GĐCN:** Lên lịch meeting với HV… | **GVCN:** gặp HV về kết quả MT2. **TVV:** trao đổi với PH. **BPXL:** xếp lịch để GĐCN/CX gặp HV. **GĐCN/CX:** gặp HV để nắm nguyện vọng…, ghi kết quả họp. |
| Việc chính vi phạm | một dòng bậc · số vi phạm · ngày | thêm **GVCN:** xử lý vi phạm với HV. **TVV:** trao đổi với PH. Bậc có họp thêm **BPXL:** xếp lịch để CX/GĐCN gặp PH. **CX/GĐCN:** gặp PH, ghi kết quả họp. |

## Việc 5: chỗ nào đổi gì
| Tệp | Đổi |
|---|---|
| `shared/domain/quyCheYThuc.ts` | Quy chế SOS "CX ghi kết quả" → "GĐCN/CX gặp HV, ghi kết quả" |
| `server/src/duyet/loaiYeuCau.ts` | Câu "nếu duyệt" của bậc có họp: "CX/GĐCN gặp PH, ghi kết quả họp" |
| `server/src/worklist/mywork.ts` | Giải thích hai nhóm họp: gặp ai, vai nào trước |
| `server/src/worklist/giaoViec.ts` | Câu chặn: "Chỉ GĐCN, CX, TVV của HV hoặc Head ghi được kết quả họp." (thiếu GĐCN) |
| `server/src/yThuc/baoPhTvv.ts` | Lý do việc TVV: "cả việc GĐCN/CX gặp HV nếu có"; việc sau họp ghi "họp với HV" |
| `server/src/cases/sos.ts` | Bước SOS 3: "GĐCN/CX meeting với HV" |
| `shared/domain/metrics.ts` | Chỉ số Meeting quá hạn: bỏ "hoặc HV / PH" |
| `web PhoiHopSosSection.tsx` | "GĐCN/CX gặp HV", bỏ nhánh "HV và PH" |
| `web BangPhoiHop.tsx` | Gợi ý ô nhập: bỏ "mời ai họp", "hẹn họp ngày nào" |
| `web KhoiGiaoViec.tsx` | Gợi ý ô Kết quả họp: "HV nói gì…" hoặc "PH nói gì…" theo buổi họp |
| `shared/huongDan` bpxl, cx, ql, tvv | Gặp ai, thứ tự người, theo từng loại họp |
| `shared/i18n/en/dot51.ts` | Bản Anh của chữ mới; bỏ bản Anh của chữ đã thay |

Giữ nguyên, đã xem: tên loại "Meeting CX/GĐCN" (tên bậc xử lý, tên nhóm việc TVV sau họp), `KhoiTuyen.tsx` và `DanhSachViec.tsx` phần so tên cũ (để đọc dữ liệu cũ), hướng dẫn "việc của GĐCN / CX" (nói chung cả hai loại).

## [XM] cho PTA
1. **Dòng GVCN ở việc chính vi phạm:** kế hoạch ghi "xử lý, gửi báo cáo". Trong mã GVCN không gửi báo cáo nào (chọn bậc, ghi, lưu; TVV báo PH; Báo cáo PH là việc Admin). Đã ghi "xử lý vi phạm với HV."
2. **Việc chính vi phạm nay nhiều dòng** (ba đến năm), trước là một dòng theo N313 ①. Làm theo N509, mới hơn.
3. **Xếp lịch MT là việc của từng HV**, không phải của lớp: ghi "cho HV", không ghi "cho lớp A" như bảng.
4. **HV chưa có TVV:** câu ghi "Lead TVV" hoặc "Head", đúng người đang giữ.
5. **"Meeting CX/GĐCN" ngoài thang** đi cùng luật vi phạm (gặp PH, CX trước) như PTA hiểu, chủ SP chưa nói riêng.
6. **Cấu hình đã lưu ở Quản trị** quy về một loại họp ngay lúc đọc bản cấu hình (`docBan`), không ở `sosCoordinationFor` như kế hoạch: một chỗ, màn Quản trị cũng đúng. Bản lưu không bị sửa.
7. **Cẩm nang `docs/cam-nang`** còn chữ cũ, chưa sửa vì phải in lại PDF: `bpxl.mjs` 11, 15, 30, 42 · `head.mjs` 88, 92 · `tvv.mjs` 8, 12, 66, 108, và câu "Web không tự giao việc cho CX" (nay CX nhận Kết quả họp với PH).
8. Mô tả máy dựng vẫn chỉ có tiếng Việt khi xem bản Anh, như trước.
9. Phiên này không có skill `thiet-ke`.

## Tốc độ (câu SQL, cùng ca 51-7, trước → sau)
Công việc 9 → 9 · panel Xếp lịch họp 14 → 14 · panel Kết quả họp 23 → 23 · panel Trao đổi với PH 23 → 23 · mô tả SOS 6 → 6 · Tuyến 8 → 8. Vai của người giữ đọc chung câu lấy tên.

## Để bấm thử cuối
- CX có chi nhánh: GVCN xử lý một HV ở bậc RP 2.1 + M → CX thấy "Kết quả họp với PH" ở Của tôi và một tin; GĐCN không giữ việc đó.
- HV lên SOS 3: GĐCN thấy "Kết quả họp với HV"; Tuyến có BPXL, GĐCN đúng tên.
- BPXL mở "Xếp lịch họp với PH": không thấy bậc, số vi phạm, mô tả việc chính.
- Panel việc chính SOS và vi phạm: mỗi vai một dòng, đọc không rối, không cắt chữ ở 1280.
- Panel Xử lý vi phạm: tích thêm bớt vi phạm, Mô tả đổi số mà vẫn đủ dòng vai.
- Đổi người phụ trách Kết quả họp sang một GV: Mô tả đổi sang tên GV đó.
- Thử trên bản chép dữ liệu thật (K22): máy cloud không có tệp, PTA chạy. Đáng xem nhất: 51 buổi họp loại "HV / PH" đang mở không sinh thêm buổi thứ hai sau khi đồng bộ.

## Check
`npm run check` đầy đủ trên commit 17d6dc2ba: **EXIT 0**, 674 tệp, 9.844 phép kiểm, tốc độ 97, chín bước `kiem-*`, `tsc` hai phía đều đạt. Riêng **sqld bị bỏ qua** vì máy cloud không có sqld, nên các ca Hrana chưa chạy.
Bốn băm TD4-a được chụp lại: so JSON với main 8682d7310 ở 11 góc, chỉ các trường chữ `ten`, `tieuDe`, `conTen`, `hint`, `reason` lệch; không việc nào thêm, mất, đổi người, đổi hạn hay đổi thứ tự.
Đã mở app dữ liệu demo xem năm panel (Xếp lịch và Kết quả họp với PH, với HV; việc chính SOS 1) ở 1440 và danh sách Công việc của BPXL ở 1280. Chưa mở panel việc chính vi phạm, Trao đổi với PH, và chưa thử trên bản chép dữ liệu thật.
