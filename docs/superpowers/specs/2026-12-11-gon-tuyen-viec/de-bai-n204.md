# N204 — Gọn tuyến việc + sửa lặt vặt Công việc (chủ SP 11/12)

Luật: `plan.md` N204 (lời chủ SP nguyên văn) + bảng luật `plan.md` 1.6 + luật công việc `docs/chuyen-giao-lms/luat-cong-viec.md` (L01–L34) + các dòng N gần nhất
(`grep -n "^| N1[5-9][0-9] \|^| N20[0-9] " plan.md`). Lời chủ SP N204 mới hơn → thắng L30 và luật cũ về cùng điều.
Skill: `karpathy-guidelines`, `ponytail` (code logic `full`; phần giao diện `/ponytail lite` + impeccable `clarify` / `polish`). Không mockup mới (không đổi bố cục; thêm nút theo mẫu sẵn có).
Tốc độ + compute: `/my-work` và panel việc là đường gọi nhiều — không thêm câu; bỏ việc thừa phải GIẢM số câu / số dòng; ghi số đo trước / sau trong PR (`server/src/tests/tocDoDuong.ts`).

---

## PR A — sửa ngay (một PR, nhánh `n204-sua-nhanh`)

| # | Lời chủ SP | Làm |
|---|---|---|
| ① | "Để nguyên tuần MT gốc kể cả bị dời lịch" | Tìm mọi nơi hiện tuần của lượt MT (tên lượt, chip tuần, panel chấm / nhập điểm, lưới Test, hồ sơ HV, Kế hoạch Test, việc Chấm). Tuần hiện = **tuần gốc** trong kế hoạch; lịch bị dời (lùi / dời buổi / dời lớp) chỉ đổi ngày làm. Nơi cần biết ngày thật thì thêm chữ phụ "dời → W… " cạnh tuần gốc, không thay tuần gốc. Nếu máy chưa lưu tuần gốc → lấy từ kế hoạch / bản chụp lộ trình (`loTrinh/banChup.ts`); không có nguồn nào → ghi [XM] hỏi PTA, không tự thêm cột. |
| ② | "Bỏ người theo dõi mặc định ở Case - PA" | `server/src/worklist/theoDoiMacDinh.ts` nhóm `case` → không ai mặc định (như `giao_tay`). Áp cho Case, Phương án, Kết quả PA. Người tự thêm / được tag (N197) / dòng `viec_theo_doi` thêm tay giữ nguyên. Kiểm chuông "theo dõi" không còn gửi cho người mặc định cũ. Sửa test theo luật mới. |
| ③ | "Bỏ chèn thông tin đã từng ghi trong những chỗ bàn giao + báo cáo PH" | Phiếu bàn giao (GVCN nhận xét chung, GVBM từng môn, đổi GV `banGiaoGv.ts`, phiếu "làm lại" sau đổi lộ trình — `lam_lai`, `tu_dien`) và Báo cáo PH / Trao đổi với PH (mọi nguồn: chuyển lớp, Final, vi phạm…): mở ra **ô trống**, không chép chữ lần trước vào ô. Lần trước vẫn xem được ở lịch sử / dòng lần trước (chỉ đọc). Chữ đang gõ dở (nháp của chính lần này) vẫn giữ — không mất chữ. Tìm cả web (`web/src/…`) lẫn máy chủ (`tu_dien`, "điền sẵn", "phiếu cũ đã điền sẵn" ở `lenhChuyen.ts`). Chuông "Cần làm lại bàn giao" bỏ câu "phiếu cũ đã điền sẵn". |
| ⑤ | "Việc báo xử lý vi phạm sau khi đã có kết quả báo phụ huynh ở công việc con cuối, kết quả này cũng là kết quả của công việc chính và tự động hoàn thành luôn công việc chính" | Tuyến xử lý vi phạm: việc con cuối (Báo PH) ghi kết quả → kết quả đó hiện là **kết quả của việc chính** (ô Kết quả việc chính) và việc chính **tự xong** (như `tuyenChinh.ts` tự xong, lịch sử `tu_xong`). Việc con mở lại → việc chính mở lại, kết quả việc chính về như trước. Kiểm mọi tuyến có bước cuối Báo PH cùng kiểu (SOS, Case…) — cùng luật thì áp chung một chỗ, ghi danh sách vào khop-khac. |

Kiểm: test máy chủ cho ②③⑤ (mỗi điều một test nhỏ); bấm thử theo vai (GV, GVCN, TVV, Head) trên DB demo bằng Playwright tự viết (N126); ảnh trước / sau để scratchpad, KHÔNG commit. `khop-khac-n204a.md` có bảng thao tác TRƯỚC → SAU.

---

## Rà soát B — mọi tuyến việc + việc lẻ (chỉ rà + đề xuất, KHÔNG sửa code)

Chủ SP: "công việc này có ý nghĩa gì? Tại sao lại tạo ra các công việc đơn lẻ không rõ mục đích như vậy? … RẤT RỐI VÀ VÔ DỤNG".
Ảnh chủ SP: nhóm "Chuyển lớp 15 việc" ở tab Hồ sơ & lộ trình — mỗi HV một việc chính "Chuyển lớp · {HV}", phụ trách = người ra lệnh, theo dõi "Yến, Nghĩa +8", tuyến trong panel chỉ "Giao việc · Bạn" → "Thực hiện · Bạn" (Xong 1/2), không thấy việc con bàn giao / TVV / BPXL. Kèm dòng lẻ "Bàn giao môn W1 · Đỗ Thùy Dương → CP FT 138" không có đường về tuyến.

**Luồng chủ SP muốn (chuyển lớp / lộ trình):** Head xác nhận chuyển → GVCN / GVBM cập nhật thông tin bàn giao → TVV nhận thông tin các HV được chuyển và báo lại PH. "Thế thôi."

Làm:
1. Liệt kê **mọi loại việc** máy sinh hoặc người giao (`worklist/`, `yThuc/tuyen.ts`, `tuyenChinh.ts`, `tuyenLe.ts`, `lienPhongBan.ts`, `banGiao*.ts`, `cases/`, `sos*`, Bước tiếp, Lộ trình mới, HV mới, lớp mới, đổi GV, quay lại, tạm dừng, dừng học, Chấm, Nhận xét…). Mỗi loại một dòng: **phát sinh từ đâu · ai làm · đầu ra / thế nào là xong · việc chính hay việc con, của tuyến nào · có nút Quay lại việc chính không (L16) · có trùng / lặp với việc khác không · đếm trên bản chép thật** (số việc mở, số đã xong, số tự đóng, số chưa ai đụng > 14 ngày).
2. Kết luận từng loại: **GIỮ** · **GỘP** (vào việc nào) · **BỎ** (thay bằng chuông hay không gì) · **SỬA** — kèm lý do theo luật chủ SP "đầu ra trước, không thêm bước không ảnh hưởng đầu ra".
3. Riêng tuyến **Chuyển lớp / Lộ trình mới / Đổi GV / HV mới / lớp mới / quay lại / tạm dừng / dừng học**: vẽ lại tuyến tối giản theo luồng chủ SP ở trên. Câu hỏi phải trả lời:
   - Việc chính nên là **một việc cho cả lần chuyển** (lớp nguồn → lớp đích, cùng tuần) hay mỗi HV một việc? Khuyến nghị một phương án kèm tình huống thật (15 HV chuyển cùng lớp).
   - Việc chính có nên nằm trong danh sách "đang làm" của người ra lệnh không, khi người đó không còn gì phải làm? (gợi ý: việc chính chỉ là khung tuyến, tự xong theo việc con, không là việc cần làm của ai; người ra lệnh thấy ở Đang theo dõi.)
   - Vì sao panel việc chính chỉ hiện "Giao việc · Thực hiện" mà không hiện việc con — lỗi nối tuyến hay hiển thị? (tái hiện trên demo + bản chép thật).
   - Việc **BPXL Nhận thông tin** (N73, L30): **GIỮ** — chủ SP 11/12: "BPXL vẫn cần nhận thông tin khi chuyển lớp nhé". Tuyến tối giản = Head xác nhận → GVCN / GVBM bàn giao · TVV báo PH · BPXL nhận thông tin.
   - Mọi việc con có nút Quay lại việc chính (④) — liệt kê loại nào đang thiếu.
4. Ước số việc / số dòng danh sách giảm được + tác động compute `/my-work`.

Cách: đọc mã theo luồng; bấm thử từng vai (GV, GVCN, GVBM, TVV, Lead TVV, BPXL, CX, Head, GĐCN, QT) trên DB demo (`data/pisa-demo.sqlite`, POST `/api/demo/session` {userId}) bằng Playwright tự viết; bản chép thật `D:\Github\pisa-mig\mig.sqlite` CHỈ ĐỌC (chép ra scratchpad). Không chạy `npm run check`.

Đầu ra: `docs/superpowers/specs/2026-12-11-gon-tuyen-viec/ra-soat-tuyen-viec.md` — bảng loại việc + kết luận + tuyến tối giản đề xuất + danh sách câu hỏi cho chủ SP (ngắn, mỗi câu một khuyến nghị). PR docs riêng, nhắn PTA Plan link + 5 điểm thừa nặng nhất.

---

## PR C — sửa theo rà soát (sau khi chủ SP duyệt B)
④ nút Quay lại việc chính ở mọi việc con + ⑥ tuyến chuyển lớp / lộ trình tối giản + phần GỘP / BỎ chủ SP duyệt. PTA soạn prompt riêng khi B được duyệt (dữ liệu cũ: việc thừa đang mở xử lý thế nào — nằm trong đề xuất của B).
