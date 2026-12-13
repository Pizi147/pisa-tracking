# N219 · A0 — Rà lõi logic Công việc + tuyến (PTA, 13/12)

Nguồn:
- Code `main` f9fce0a05, ba lượt rà chỉ đọc: việc GV · Case / PA · việc TVV, thi thật, tuyến.
- Bản chép thật 11/12 (`mig.sqlite`, mở chỉ đọc). Bản chép cũ hơn ảnh chủ SP 13/12, nên các số dưới đây là số lúc 11/12.

Trạng thái: **chủ SP 13/12 DUYỆT khuôn mục 1, kể cả việc chưa tới hạn ở lại GV cũ hết** ("Duyệt, làm PR đầu"). Prompt + phân chia song song: `02-prompt-n219.md`.

## 1. Khuôn chung (PTA đề xuất, gom từ N83 + N140 + N217 — không thêm luật mới)
1. **Việc theo nơi phát sinh.** Mỗi việc / Case / PA gắn với lớp + lượt nơi nó sinh ra (với thi thật: lần thi).
   - Người giữ là người giữ phần đó ở lớp đó lúc việc phát sinh (N83).
   - Sự kiện HV xảy ra sau (chuyển lớp, lên lớp, lớp kết thúc, tạm dừng, Học tiếp, lộ trình mới) **không đổi người, không đổi hạn**, kể cả khi việc chưa tới hạn.
2. **Việc cũ kết thúc bằng một trong ba cách** (không có cách thứ tư):
   - làm xong;
   - máy huỷ khi việc hết nghĩa, có ghi lý do;
   - bàn giao: Case / PA chỉ bàn giao khi GV cũ đã xong kỳ cuối. Sau đó GV mới chọn **Tiếp tục** hoặc **Dừng hẳn**; hạn tính lại từ ngày nhận (N140 / N217).
3. **Quyền đi cùng việc.** GV đang giữ việc thì làm được việc đó, kể cả khi em đã rời lớp hoặc lớp đã kết thúc.
   - GV cũ mất vai: Head làm thay. Được cấp lại vai: việc về lại đúng GV đó (N140, 07/12).
4. **Việc mới sinh sau sự kiện gắn ngữ cảnh mới** (lớp mới, lần thi mới). Không đọc kết quả hay lựa chọn của lần trước.
5. **Một hàm "lớp hiện tại / gần nhất" của HV.** Hiện có 11 cách tính khác nhau.

**Câu hỏi cho chủ SP (đã trả lời 13/12: ở lại GV cũ hết):** việc CHƯA tới hạn lúc em rời lớp có ở lại GV cũ hết không?
- Các việc thuộc diện này: Phối hợp SOS, việc chính SOS, xử lý Ý thức, trả lời Hỏi tình hình. Hiện tất cả đều tự sang GV lớp mới.
- PTA khuyến nghị: **ở lại GV cũ hết**, đúng nguyên văn N217, một luật cho mọi loại việc, không ngoại lệ.
- Mini Test đi theo Người dạy nhóm Bổ trợ: vẫn như cũ, vì người này đi cùng PA, không theo lớp.

## 2. Năm lỗi chủ SP báo — nguyên nhân đã kiểm
| Lỗi | Nguyên nhân (đã kiểm code + bản chép) | Đếm 11/12 |
|---|---|---|
| **N213** Case CP FOU 24 không xác nhận được | (a) **Lỗi thật:** panel lấy nhóm nguyên nhân theo chương trình GỐC (FOU: môn G lưu chủ đề `writing`, nhóm G+V), máy chủ kiểm theo chương trình lộ trình MỚI (BE). Mọi mã G+V bị trả 400 (`sosAuto.ts:418` → `maNhomHopLe`). Case 1513 và 1517 (G) dính lỗi này. Case 1516 (L) chưa rõ, session code tái hiện. (b) Case được giữ ở GV cũ (N140, dòng `cho_chuyen` mốc 07/12) và chỉ thả khi GV cũ xác nhận. Vì không xác nhận được nên kẹt mãi. | 23 Case mở có gốc FOU, lộ trình BE (16 chưa mô tả). 69 Case mở có lớp gốc đã kết thúc |
| **N215** "Gọi PH báo kết quả Progress" cho HV 0/0 | Lượt Progress W2 NOV của lớp CŨ CP FOU 24 ở trạng thái `planned`: em vào sau, không làm, 3 ô điểm trống. Dù vậy lượt vẫn sinh tín hiệu → Case → nguồn Báo PH → việc TVV. Khi em lên lớp, nguồn không bị rút (chỉ rút ở nhánh sau thi thật, `luatLoTrinh.ts:532`; nhánh lớp đã kết thúc bỏ qua, `regular.ts:1101`). Dòng việc hiện lớp HIỆN TẠI (BE 75), mô tả tính lúc đọc nên ra "0/0". | 48 nguồn Báo PH đang chờ: 33 thuộc lớp đã kết thúc, 14 thuộc lượt chưa làm |
| **N216** Thi thật 12/12 hiện kết quả 29/11 | Học tiếp dùng lại lộ trình cũ. Việc thi thật và Bước tiếp có một khoá theo lộ trình (`thi_that:{cycle}`), kết quả ghi đè cùng một bộ cột. Lần 2 mở panel Bước tiếp lần 1 (vì `buoc_tiep = hoc_tiep` vẫn còn) nên không có đường nhập KQ lần 2. "Xong 1/2" là tuyến giả do web dựng (`MucViecCon.tsx:40`). | 4 HV Học tiếp có lịch thi mới trong cùng lộ trình |
| **N217** Case về GV mới, quá hạn ngay | Có nhiều đường tự đổi chủ hoặc người làm khi em chuyển lớp: (1) N83 `lopChuCase`: Case / PA sinh SAU ngày chuyển từ lượt lớp cũ thuộc GV lớp mới; (2) migrate `prChuCaseLopMoi` (03/12) đổi chủ hàng loạt, không đổi hạn; (3) `banGiaoPaQuyChe`: FT → FT đổi ngay người làm PA quy chế; (4) người giữ Kết quả PA kỳ chưa tới hạn là GVBM lớp hiện tại (`giuKetQua.ts:72`); (5) N140 thả sớm. Case 237 (Phạm Mai An) bị thả ngay lúc chuyển 05/12, dù PA còn kỳ quá hạn 21/11 — **session code tái hiện đường thả này trên bản chép**. | 193 Case đổi chủ "bàn giao khi chuyển lớp" (10/2026: 5, 11/2026: 159, 12/2026: 29). 114 còn mở: 88 chưa mô tả, 78 quá hạn xác nhận |
| **N214** Lớp FT 12 / FT 13 | Ba chỗ chọn lớp theo ba thứ tự khác nhau (`profile.ts` theo ngày bắt đầu; `tongKet.ts` và `thiThat.ts` theo id). Bản chụp lộ trình ưu tiên lớp của lượt cuối hơn ghi danh. Dải "Đã chuyển" không xét em đã tạm dừng. HV 362 chuyển RF 12 → RF 13 ngày 30/11 rồi bảo lưu ngay. | Giả thuyết, session code kiểm |

**#2882 (N207 "chủ tạm"):** thêm hai đường tự đổi chủ, không tính lại hạn, không chuông: ① khi ghi phân công, và migrate `prN207`. Hai đường này trái N217. **Không merge như hiện tại.** Phần ② (kỳ quá hạn thuộc người giữ lúc hạn) và N208 thì hợp N217, giữ lại.

## 3. Bảng nguồn việc × sự kiện HV — hiện trạng (✓ hợp khuôn · ✗ lệch)
Cột "Chuyển / lên lớp" xét việc chưa tới hạn; việc đã quá hạn đi theo người giữ lúc hạn (`nguoiLucHan`) ở mọi dòng có hàm đó.

| Nguồn việc | Gắn theo | Chuyển / lên lớp | Lớp kết thúc | Thi thật lần 2 · Học tiếp · Lộ trình mới | Tạm dừng / quay lại |
|---|---|---|---|---|---|
| Nhập điểm, chấm Speaking | lượt | ✓ ở GV lúc thi (`giuOCu`) | ✓ | ✓ | ẩn; quay lại không mở lại ô cũ |
| Case: Mô tả / Xác nhận | lượt | ✗ đổi chủ qua các đường (1)–(5); ✗ 400 khi khác chương trình | ✗ kẹt (N213) | ✗ Học tiếp: Case hiện lại với hạn gốc, quá hạn ngay | ẩn, không đổi chủ ✓ |
| PA / Kết quả PA | Case | ✗ kỳ chưa tới hạn về GVBM mới; ✗ PA quy chế đổi người ngay | như Case | như Case | ẩn ✓ |
| Mini Test | PA Bổ trợ | Người dạy nhóm ✓; không có thì GVCN lớp mới ✗ | ✓ | — | chỉ ẩn, quay lại hiện với hạn cũ ✗ |
| Phối hợp SOS (việc con) | HV (lấy lớp theo ghi danh) | ✗ về GVCN mới | — | lộ trình mới: rút ✓ | đóng; quay lại không mở |
| SOS việc chính | lượt | ✗ luôn là GVCN hiện tại | — | — | ẩn |
| Ý thức xử lý / thực hiện | HV | ✗ về GVCN mới | — | — | bỏ |
| Hỏi tình hình (GVCN trả lời TVV) | HV | ✗ về GVCN mới (comment ghi là cố ý) | — | — | rút |
| Bàn giao GVCN / GVBM, đổi GV | lệnh / lớp | ✓ người giữ ngày ra lệnh | ✓ | — | ✗ việc GV ẩn nhưng thẻ Head vẫn còn |
| Việc tay, khung, Họp GĐCN | người được giao lúc giao | ✓ | ✓ | — | đóng phần lớn; ✗ việc chính tuyến không đóng |
| Báo PH Progress (TVV) | lượt | ✗ không rút khi lên lớp; ✗ dòng hiện lớp hiện tại | ✗ không rút | ✓ lộ trình mới thì rút | bỏ |
| Thi thật: nhập KQ, Bước tiếp | **lộ trình** (không theo lần thi) | ✓ FT → FT giữ | — | ✗ N216: lần 2 dùng lại khoá và cột của lần 1 | giữ thi thật ✓; Bước tiếp bỏ |
| Báo Head (`bao_len_*`) | thẻ duyệt | ✗ hai chỗ lấy lớp bằng `LIMIT 1` không ORDER | — | — | ✗ `bao_len_ban_giao` không xét tạm dừng |

**Quyền** (`permissions.ts:572`, `coreDangHoc`): GVCN cũ mất quyền NGAY khi em chuyển lớp. Ngoại lệ chỉ có Nhập điểm và GVCN lớp đã kết thúc trong 30 ngày.
→ Giữ việc ở GV cũ thì phải mở quyền theo việc (khuôn điểm 3). Nếu không, GV cũ vẫn thấy việc mà không làm được.

## 4. Kế hoạch lại luồng A (sau khi chủ SP duyệt mục 1)
Thứ tự PR (cùng một session `n219`, Opus 5.5 · high, phương án B Sonnet 5.5 · high). Mỗi ô ✗ có một phép kiểm đỏ trước.
| PR | Phạm vi | Ghi chú |
|---|---|---|
| A1 | **Sửa gấp, không phụ thuộc khuôn:** N213a (máy chủ kiểm nhóm theo chương trình gốc như panel) + N215 (không sinh nguồn Báo PH cho lượt chưa có điểm; rút nguồn khi lên lớp hoặc lớp kết thúc) | Nhỏ, có thể giao ngay khi chủ SP gật |
| A2 | **Case / PA theo khuôn:** bỏ các đường đổi chủ (1)–(5); thả N140 chỉ khi xong kỳ cuối; quyền theo việc; Học tiếp: hạn Case / PA bị ẩn chờ bước tiếp tính lại từ ngày chọn. Nhận lại nhánh #2882: bỏ ①, bỏ `prN207`, giữ ② và N208 | `/code-review high` (PTA). Đo `/my-work` trước → sau |
| A3 | **Việc GV khác theo khuôn:** Phối hợp SOS, việc chính SOS, Ý thức, Hỏi tình hình, Mini Test (khi không có người dạy) + một hàm lớp hiện tại (gồm N214) + `LIMIT 1` không ORDER | Ảnh cặp hồ sơ N214 (không đổi bố cục) |
| A4 | **Thi thật theo lần thi (N216):** khoá việc theo lần thi; lần 2 mở panel nhập KQ; Bước tiếp lần trước chỉ còn là lịch sử; bỏ tuyến giả "1/2" | Bấm thử HV Học tiếp 2 lần |
| A5 | N206 Q1–Q4, Q7 (PR D cũ) + migrate dọn dữ liệu lệch (Case đổi chủ sai, nguồn Báo PH sai, 23 Case FOU → BE) + N206 Q6 | Chạy thử trên bản chép; số trước → sau |

- Cuối A5: bấm thử theo vai (GV cũ, GV mới, GVCN, GVBM, TVV, Head, QT), mỗi ô ✗ một kịch bản Playwright.
- Luồng B (Nhắc việc) và C (N218) không đổi: không đụng logic sinh việc, chạy song song được.
