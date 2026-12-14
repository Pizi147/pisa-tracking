# N223 · Trao đổi với PH — một em một việc mở · truy vết mockup (15/12)

Mockup: `thiet-ke/mockup-n223-trao-doi-ph-2026-12-15.html` (chạy độc lập, nền = web 14/12, chỉ đổi phần N223).
Luật: `plan.md` N223 (chủ SP 15/12 chọn phương án B của N206 Q4). Ảnh duyệt: scratchpad, không commit.

Skill: Intent không có trong môi trường (như mockup 12/12) → câu hỏi workflow CLAUDE.md trả lời ở mục 1;
impeccable lúc dựng + `critique` (điểm ở mô tả PR).

## 1. Câu hỏi workflow (trước khi vẽ)
- **Phát sinh từ đâu:** mọi nguồn sinh `viec_bao_ph` (Progress / MT, Phối hợp SOS, vi phạm, Chuyển lớp, Hỏi tình hình…). Không đổi nguồn nào.
- **Ai làm / chốt / cần biết:** TVV của em (chưa có TVV → Lead TVV → Head, luật hiện có). Người theo dõi = hợp người theo dõi các nội dung.
- **Cần gì để làm ngay:** mọi nội dung đang chờ của em trong MỘT panel → gọi PH một lần nói hết.
- **Đầu ra:** PH đã được báo từng nội dung, kết quả gọi ghi một lần. Xong = mọi nội dung đã báo (hoặc bị máy rút).
- **Bỏ / gộp bước:** bỏ việc "mở từng việc rồi Cùng báo" của #2914; không thêm bước "đã xem", không chuông cho nội dung cộng thêm.
- **Sửa sai:** Hoàn tác cả lô (toast 9 giây) · bấm "✓ Hoàn thành" để mở lại · bỏ tích = nội dung ở lại việc.

## 2. Danh sách — chọn MỘT cách (mục ⓪ trên mockup)
**Đề xuất: nhóm theo LỚP** (khoá gộp `lớp · người giữ`, bỏ phần nguồn). Mỗi em một dòng; lớp nhiều em → dòng "n HV" bung tại chỗ, bấm mở panel lô theo lớp (khuôn v35 giữ).
Dòng phụ: 1 nguồn = như web; ≥ 2 nguồn = "**2** nội dung · Phối hợp SOS · Vi phạm" (+ "mới").

| Cách | Một em hiện | Vì sao không / có |
|---|---|---|
| Hiện có — lớp × nguồn (`gopNguon`) | 2–3 dòng | Trái N223 ① ⑤ |
| C — giữ lớp × nguồn của nội dung đầu | 1 dòng | Nhãn nhóm sai ("Phối hợp SOS" mà có vi phạm); nhóm của em đổi theo thứ tự nguồn tới; lọc "Vi phạm" không thấy em |
| **Theo lớp (chọn)** | 1 dòng | TVV gọi theo em; cột Lớp vẫn đúng nghĩa; ít dòng nhất; nguồn vẫn đọc được ở dòng phụ |

## 3. Luật → thành phần → khung

| Luật N223 | Thành phần | Khung | Khớp |
|---|---|---|---|
| ① một em một việc mở; nguồn mới = nội dung, không dòng mới, không chuông | dòng em một lần · chip "mới" ở thẻ + dòng phụ | ①, ⑦ | KHỚP |
| ① hạn = hạn sớm nhất của nội dung còn mở | ô Hạn khối đầu · hạn riêng ở từng thẻ | ①, ②, ③b | KHỚP |
| ② panel liệt kê nội dung (nguồn, lớp của bài, chi tiết) | thẻ nội dung: nguồn · bài · lớp của bài · hạn · "Tuyến 2/3 ›" · thân như panel hiện có | ①, ② | KHỚP |
| ② kết quả ghi một lần | một ô "Kết quả trao đổi với PH · em" + Ngày gọi | ①–③ | KHỚP |
| ② Hoàn thành tích sẵn; bỏ tích = ở lại | ô tích "báo lần này" (chỉ khi ≥ 2 nội dung) · viền đứt + "ở lại việc" · nút "Xong · báo 2/3 nội dung" | ②, ③b | KHỚP |
| ② Hoàn tác cả lô | toast "Hoàn thành · em · 2 nội dung · Hoàn tác (9)" | ③, ④a | KHỚP |
| ③ máy rút → gỡ, ghi lý do; hết → việc huỷ | thẻ gạch "Máy gỡ 16/09 · lý do" · panel việc huỷ có lý do. Em rời lớp: chỉ Progress bài lớp cũ bị rút (N215, `rutBaoPhRoiLop`); nguồn khác ở lại, ghi lớp cũ | ④d, ④e | KHỚP |
| ④ việc đã xong + nguồn mới → việc mới | việc mới, dòng "Lần trước ›" | ⑥b | KHỚP |
| ⑤ danh sách em hiện một lần | nhóm theo lớp (mục 2) | ⓪, ①, ⑦ | KHỚP · chờ duyệt |
| ⑥ deploy gộp việc mở trùng em | mục 5 | — | KHỚP |
| Lỗi lưu · em chưa có TVV · 375 · không ⓘ · hạn dd/mm/yy · mã tuần | "Chưa lưu được · chữ còn nguyên · Thử lại" · khối "HV chưa có TVV · Gán TVV cho HV ›" | ④b, ④c, ⑤, ⑦ | KHỚP |

BỎ: khối "Cùng báo" (#2914) — thay bằng thẻ nội dung trong cùng việc; logic Hoàn tác cả lô của nó dùng lại.
GIỮ: khối đầu (Phụ trách · Theo dõi · Hạn · Khẩn cấp), Bỏ việc…, Case & phương án, Tuyến (link trên thẻ) + Việc con, Việc tiếp ›, ⋯, panel lô theo lớp, khối chưa có TVV.

## 4. Thao tác TRƯỚC → SAU

| Thao tác | Trước (#2914) | Sau (N223) |
|---|---|---|
| Thấy việc của em | 1 dòng mỗi nguồn (nhóm lớp × nguồn) | 1 dòng mỗi em (nhóm lớp), dòng phụ kể nội dung |
| Nguồn mới tới khi còn việc mở | dòng mới + chuông | thêm thẻ "mới" vào việc đang mở, không chuông |
| Báo PH nhiều nguồn | mở một việc, tích "Cùng báo" các việc khác | mở một việc, mọi nội dung đã tích sẵn |
| Báo một phần | bỏ tích ở "Cùng báo" | bỏ tích thẻ → nội dung ở lại việc |
| Ghi kết quả | một ô cho lần báo | giữ (một ô) |
| Hoàn tác | cả lô Cùng báo | cả lô nội dung vừa báo (giữ) |
| Bỏ việc… | một việc | chỉ các nội dung đang tích; tích một phần thì chữ nói phạm vi "Bỏ 2/3 nội dung…", tích hết giữ "Bỏ việc…" |
| Tuyến › / Việc con | một tuyến | ≥ 2 nội dung: tiến độ ở link "Tuyến 2/3 ›" của từng thẻ, bỏ khối Tuyến lặp; còn "+ Việc con" · 1 nội dung: như web |
| Mở lại việc đã xong | bấm "✓ Hoàn thành" | giữ (mở lại cả lô đã báo cùng lúc) |
| Gán TVV cho HV | khối chưa có TVV | giữ; mọi nội dung đổi người giữ một lần |
| Mở panel lô "n HV" | theo lớp × nguồn | theo lớp; mở dòng em = nội dung của em + một ô kết quả |

Không mất thao tác nào.

## 5. Kế hoạch dữ liệu + migrate lúc deploy (gợi ý cho session code)
- **Không bảng mới.** Mỗi hàng `viec_bao_ph` vẫn là một nguồn = một **nội dung**. "Việc" = các hàng `trang_thai = 'mo'` cùng `student_id`, gom lúc đọc;
  id việc = id nhỏ nhất của nhóm; link `?viec=<id bất kỳ của nhóm>` mở cả nhóm (link cũ vẫn chạy).
- Sinh nội dung mới khi em đã có việc mở: chép người giữ (`phu_trach_id`, `nguoi_luat`) của nhóm vào hàng mới → nhóm luôn một người giữ. Không chuông (N206 Q5).
- Hạn việc = MIN hạn (kể `han_chon`) các nội dung còn mở. "mới" = `tao_luc` sau lần ghi kết quả gần nhất của nhóm (`viec_bao_ph_lan`) — không cột mới.
- Máy rút: dùng lý do đã có (`LY_DO_HE_THONG`, `system_roi_lop`…); hết nội dung = các hàng đều huỷ → không còn nhóm.
- Việc xong rồi nguồn mới → hàng mới không có hàng mở cùng em → tự thành việc mới (N223 ④), không cần mã riêng.
- **Migrate deploy (N223 ⑥):** với mỗi `student_id` có ≥ 2 hàng mở khác người giữ → đặt `phu_trach_id`, `nguoi_luat` theo hàng id nhỏ nhất;
  người theo dõi gộp theo hợp (đọc lúc mở, không ghi). Hàng đã cùng người giữ: không ghi gì. Chạy hai lần không đổi gì (I1). Thử trên bản chép thật, ghi số nhóm trước → sau (I2).
- Nếu session code thấy gom lúc đọc không đủ (vd việc cần id cố định qua các lần xong một phần), thêm cột `gop_vao` thì báo PTA trước — không tự thêm.

**Tốc độ + compute:** badge `/my-work` và danh sách Công việc gom trong JS từ hàng đã nạp → **0 câu thêm, 0 request thêm**; trần ở `tocDoDuong.ts` giữ.
Panel đọc nội dung cùng em bằng một câu (thay câu `cungEm` hiện có). Ghi số câu trước → sau trong PR.

## 6. Câu [XM] — PTA chốt 15/12 (nhận cả 4 ý theo mockup)
1. **Lớp của dòng khi em đã Chuyển lớp:** dòng dùng lớp hiện tại của em; nội dung bài lớp cũ ghi "Lớp của bài: … (lớp cũ)". **PTA chốt.**
2. **Người giữ khi hai nguồn khác người** (vd một nội dung được giao tay N58): mockup lấy người giữ của nội dung đầu, nội dung sau theo. Đổi Phụ trách = đổi cả việc. **PTA chốt.**
3. **Tuyến:** một việc nhiều tuyến / việc chính → mỗi thẻ có link "Tuyến a/b ›" (bấm = mở việc chính), không khối Tuyến lặp (critique: cùng nội dung hiện ba lần); **PTA chốt:** "+ Việc con" gắn vào việc chung (id nhỏ nhất của nhóm), không gắn từng nội dung; "‹ Quay lại việc chính" chỉ khi mở từ tuyến.
4. **Bỏ việc…** chỉ áp cho nội dung đang tích (cùng luật "tích = phạm vi" với Xong); tích một phần → "Bỏ 2/3 nội dung…" (cùng kiểu "Xong · báo 2/3 nội dung"), tích hết → "Bỏ việc…". **PTA chốt.**

## 7. Bộ câu hỏi logic (nhóm A, C, D, E + F1, H1)

| Mã | Trả lời | Phép kiểm / ảnh (session code) |
|---|---|---|
| A1 [Đ] | Nguồn không đổi; nội dung gắn HV · lớp của bài · nguồn như hôm nay | — |
| A2 [Đ] | TVV của em (Lead TVV khi chưa có); một em một việc nên không trùng việc cho cùng một lần gọi | — |
| A3 [Đ] | Xong = mọi nội dung đã báo / bị rút; hết nội dung → việc huỷ tự đóng | — |
| A4 [M] | Chạy lại sinh nguồn không tạo hàng trùng (khoá duy nhất hiện có giữ); không tạo nhóm thứ hai | prN223: sinh lại 2 lần → 1 nhóm, cùng số hàng |
| A5 [Đ] | Sinh ngay như nguồn hiện có (không đổi N78 / N160) | — |
| C1 [Đ] | Gộp theo `student_id` + đang mở; danh sách nhóm theo `lớp · người giữ` | — |
| C2 [B] | Dòng "n HV" mở panel lô theo lớp, làm riêng từng em được | ảnh ⑥c + bấm thử |
| C3 [M] | Mỗi em một việc: "6 việc · 6 HV" (đầu nhóm) = số em mở ra = số ở tab / badge / Nhắc việc (mỗi em đếm 1) | prN223: badge = số nhóm |
| C4 [M] | Lô lớp: một em lỗi thì em khác vẫn lưu, báo đúng em lỗi (khuôn v35) | prN223: lô có 1 em lỗi |
| C5 [Đ] | Em rời lớp → chỉ Progress bài lớp cũ bị máy rút (N215, `rutBaoPhRoiLop` lọc `kind = 'progress'`, ④d); nguồn khác (vd Hỏi tình hình) ở lại, ghi "(lớp cũ)" (②, ③b); dòng theo lớp hiện tại | — |
| D1 [M] | Mở từ danh sách / Nhắc việc / hồ sơ / link id bất kỳ của nhóm → cùng panel; việc còn nội dung mở không báo "đã xong" | prN223: `?viec=` id hàng thứ hai mở cả nhóm |
| D2 [B] | Đủ Phụ trách / Theo dõi, nội dung, kết quả, Hoàn thành, Case, Tuyến | ảnh ①, ⑦ |
| D3 [B] | Lưu xong panel giữ mở; xong một phần → dòng còn lại cập nhật tại chỗ; chữ đang gõ còn khi lỗi | ảnh ③b, ④b |
| D4 [B] | 375: thẻ 2 dòng, ô tích 44 px, không cuộn ngang | ảnh ⑦ |
| D5 [B] | Việc đã xong mở lại xem / sửa kết quả được | ảnh ③ |
| E1 [B] | Toast Hoàn tác 9 giây sau Xong | ảnh ③ |
| E2 [Đ] | Bỏ việc… theo ô tích, người giữ làm; vào lịch sử như hiện có | — |
| E3 [B] | Bấm "✓ Hoàn thành" mở lại cả lô đã báo | ảnh ③ |
| E4 [M] | Mỗi nội dung đã báo vào "Việc đã xong" của người làm, kể cả làm thay | prN223: làm thay → đúng người |
| E5 [M] | Hoàn tác trả mọi nội dung của lô về mở, hạn = MIN cũ, "mới" hiện lại như trước khi Xong (④a), không đụng nội dung không tích | prN223: xong 2/3 → Hoàn tác → 3 mở |
| F1 | Quyền như hiện có: người giữ + QL/QT; người theo dõi chỉ xem | prN223: theo dõi không bấm Xong được |
| H1 | Nội dung cộng thêm không chuông; badge đếm theo em | prN223: thêm nguồn → số chuông không tăng |
