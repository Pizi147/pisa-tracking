# Đợt 13/12 — kế hoạch mọi việc chủ SP đã gửi (PTA Plan, chờ chủ SP duyệt)

Chủ SP 13/12: "Lên plan cho tất cả mọi thứ tôi đã gửi đi nhé". Main lúc lập: `20792be36`. Không session con nào chạy, hàng check trống.
Deploy gần nhất 11/12 (DB `pisatracking-261211`). Đã merge, chưa deploy: #2878 #2879 #2881 #2883 #2885 #2886. Deploy chỉ khi chủ SP bảo.

## 1. Mọi việc còn mở → luồng
| Việc | Nội dung ngắn | Luồng · PR | Ghi chú |
|---|---|---|---|
| N219 | Rà toàn bộ logic Công việc + tuyến | **A** · A0 rà → A1–A4 | Ưu tiên số 1 |
| N213 | Case lớp cũ kẹt, không xác nhận được | A · A1 | |
| N215 | "Gọi PH báo kết quả Progress" sinh cho HV chưa thi (0/0 môn) | A · A1 | Cùng nguồn với N206 Q7 |
| N216 | Việc thi thật đọc kết quả + lựa chọn của lần thi cũ | A · A1 | Bản chép 11/12 chưa có lần thi 12/12 → dựng lại tình huống |
| N217 | LUẬT: Case / PA lớp cũ giữ ở GV cũ; kết thúc bằng huỷ / bàn giao | A · A1 | Chặn #2882 |
| #2882 | N207 / N208 người làm việc Case (nháp) | A · A1 | Đề xuất: session A nhận lại nhánh, bỏ phần "chủ tạm" trái N217, sửa migrate prN207; chốt sau bảng A0 |
| N208 | Rà luật / logic còn sót (ra-soat-n208 mục 4: Vi phạm, Báo PH, Bàn giao, việc TVV / BPXL) | A · A0 | Bảng A0 phủ hết nguồn việc |
| N214 | Hồ sơ HV lúc ghi FT 12, lúc ghi FT 13 | A · A2 | Một nguồn "lớp hiện tại / gần nhất" |
| N206 Q1–Q4, Q7 | Gọn tuyến vòng 2 (PR D cũ) | A · A3 | Q5 đã làm ở TB2 #2886 → chỉ kiểm |
| N206 Q6 | Xoá (vào Thùng rác) Case thiếu mô tả > 14 ngày | A · A4 (migrate) | Chạy lúc deploy |
| [XM] 12–13/12 | Case Head chọn tay không là chủ tạm · Case chưa chủ chọn theo lớp đang học · đếm "4 HV" ≠ "5 HV" · `/y-thuc/bao-ph` tính tuyến riêng | A · A1 / A3 | |
| N209 / N211 PR-TB3 | Nút + hộp Nhắc việc, pop-up, chuông + "Xem tất cả" theo mockup đã duyệt `thiet-ke/2026-12-12-nhac-viec/` | **B** · B1 B2 | Song song ngay |
| N218 | Phân tích SOS theo chi nhánh (Admin, Lead TVV: CN mình · BPXL: mọi CN, mặc định CN mình) | **C** · C1 | Song song ngay |
| [XM] 13/12 | BPXL đọc bình luận qua tuyến bị 403 | C · C1 | Cùng việc quyền BPXL |
| XM-10 | Tin `vang_lop` | — | Giữ nguyên (N57) |

## 2. Luồng A — N219 (nối tiếp, một session code; không vá lẻ)
**A0 — Rà, PTA làm (13/12, không code):**
- Bảng **nguồn việc × sự kiện HV**. Hàng: mọi nguồn sinh việc / Case / PA (việc GV, Case, việc TVV, thi thật, tuyến, Báo PH, Bàn giao, Vi phạm, việc tay).
  Cột: chuyển lớp · lên lớp · kết thúc lớp · thi thật nhiều lần · Học tiếp / Lộ trình mới · tạm dừng / quay lại.
  Mỗi ô ghi: gắn theo gì (HV / lớp / lượt / lần thi), ai giữ, đóng / huỷ / bàn giao đường nào, lệch ở đâu.
- Đếm từng kiểu lệch trên bản chép `D:\Github\pisa-mig\mig.sqlite`: chép ra scratchpad, mở `mode=ro`.
- Đầu ra: `01-bang-ra-soat.md` (cùng thư mục) + nguyên tắc chung + câu hỏi cho chủ SP. **Chủ SP duyệt rồi mới giao code.**

**Nguyên tắc dự kiến (PTA đề xuất, chưa duyệt):** mỗi việc / Case gắn đúng lớp · lượt · lần thi của nó. Sự kiện HV mới không đổi chủ việc cũ.
Việc cũ kết thúc theo một trong ba cách: tự đóng khi hết nghĩa · huỷ · GV cũ bàn giao (N217).

**A1–A4 — session `n219` (Opus 5.5 · high; phương án B Sonnet 5.5 · high). PR nối tiếp trong một session:**
| PR | Phạm vi | Kiểm |
|---|---|---|
| A1 | Máy chủ: gắn ngữ cảnh + luật giữ / đóng / bàn giao theo bảng A0. Gồm N213 N215 N216 N217, #2882 (nhận lại nhánh, sửa theo N217), [XM] Case chủ tạm / Case chưa chủ | Mỗi ô lệch của bảng có một phép kiểm đỏ trước. /code-review high (PTA). Đo `/my-work` trước → sau |
| A2 | N214: một hàm "lớp hiện tại / gần nhất" cho Lưu trữ, đầu hồ sơ, Lộ trình gần nhất, dải "Đã chuyển" | Ảnh cặp trước → sau (không đổi bố cục) |
| A3 | N206 Q1–Q4, Q7 (PR D cũ) + [XM] đếm một cách, `/y-thuc/bao-ph` theo tuyến khung | Phép kiểm từng Q. Đo `/my-work` |
| A4 | Migrate dọn dữ liệu lệch + N206 Q6 + prN207 đã sửa | Chạy thử trên bản chép, ghi số trước → sau. Chạy lúc deploy |

- Cuối A4: bấm thử theo vai (GV cũ, GV mới, GVCN, GVBM, TVV, Head, QT) bằng kịch bản Playwright tự viết, mỗi ô lệch của bảng một kịch bản.
- Prompt A1–A4: PTA soạn sau khi chủ SP duyệt bảng A0 (ghi vào `02-prompt-n219.md`).

## 3. Luồng B — PR-TB3 Nhắc việc (song song ngay; không đụng logic sinh việc)
- Session `tb3-nhac-viec` (Opus 5.5 · high; phương án B Sonnet 5.5 · high). Hai PR nối tiếp:
  - **B1:** nút Nhắc việc + hộp + pop-up.
  - **B2:** chuông mới + "Xem tất cả" (N211).
- Ảnh cặp mockup | web (1440 + 375, tối) gửi chủ SP duyệt trước merge.
- Khuyến nghị: deploy B cùng lúc với A, để Nhắc việc không nhắc các việc sai mà A đang dọn.

## 4. Luồng C — N218 + quyền BPXL (song song ngay)
- Session `n218-sos-cn` (Sonnet 5.5 · high; phương án B Opus 5.5 · medium). Một PR.
- Chỉ thêm ô chọn chi nhánh theo mẫu sẵn có → không cần mockup.
- Quyền máy chủ đi cùng → /security-review (PTA).

## 5. Hàng check + thứ tự merge
- Cả máy MỘT `npm run check` một lúc. Session báo "sẵn sàng check" → PTA xếp lượt theo thứ tự xong trước.
- Merge: PR session con chỉ khi chủ SP nói "Merge #…". Merge không dùng `--delete-branch`.
- PR chạm `/my-work` (A1, A3) ghi số câu trước → sau.

## 6. Prompt (dán vào session mới, thư mục `D:\Github\Pisa-tracking`; app tự tạo worktree)

### B — `tb3-nhac-viec`
```
Model: Opus 5.5 · high (phương án B: Sonnet 5.5 · high). Gõ /ponytail lite đầu phiên.
Việc: PR-TB3 (N209 / N211) — code Nhắc việc + chuông theo mockup ĐÃ DUYỆT thiet-ke/2026-12-12-nhac-viec/ (đọc nhac-viec-ghi-chu.md trước).
Đọc: CLAUDE.md · plan.md 9.0 (phần chung) · grep -n "^| N209 \|^| N211 " plan.md · docs/superpowers/specs/2026-12-11-thong-bao-nhac-viec-design.md mục 4–7 ·
docs/superpowers/specs/2026-12-11-thong-bao-nhac-viec/khop-khac-tb2.md (TB2 #2886 đã merge: nhóm tin việc · biết · bỏ).
Hai PR nối tiếp, nhánh mới từ origin/main: B1 nút Nhắc việc + hộp + pop-up · B2 chuông mới + "Xem tất cả" (N211).
KHÔNG đổi logic sinh việc / Case (đang rà ở N219). Nhắc việc 0 request thêm; pop-up lấy từ lượt làm mới sẵn có. Đo request trước → sau.
Skill: Intent cho luồng · impeccable layout / polish / harden / adapt · critique + audit trước khi mở PR · /ponytail-review.
Ảnh cặp mockup | web cả màn 1440 + 375 (tối), dữ liệu thật — ảnh để scratchpad, KHÔNG commit. khop-khac-tb3.md có bảng thao tác TRƯỚC → SAU.
Xong mỗi PR: báo PTA Plan "sẵn sàng check", chờ lượt rồi mới chạy npm run check (cả máy một check). Không merge.
```

### C — `n218-sos-cn`
```
Model: Sonnet 5.5 · high (phương án B: Opus 5.5 · medium).
Việc: N218 — Phân tích "Test + SOS" theo chi nhánh: Admin, Lead TVV thấy CN mình phụ trách; BPXL thấy mọi CN, mặc định CN của mình.
Quyền máy chủ đi cùng (không chỉ ẩn ở web). Kèm [XM] 13/12: BPXL mở việc qua tuyến → /api/binh-luan/{ban_giao|bao_ph}/{id} 403 — cho BPXL đọc
bình luận khi được xem việc đó (cùng luật quyền xem việc).
Đọc: CLAUDE.md · plan.md 9.0 · grep -n "^| N218 " plan.md · web/src/modules/phanTich/TongHopTestSos.tsx · server/src/phanTich/tongHop.ts ·
server/src/permissions.ts · server/src/worklist/xemViec.ts.
Ô chọn chi nhánh theo mẫu sẵn có (không cần mockup). Phép kiểm theo vai × chi nhánh (đỏ trước). Đo câu / request đường /phan-tich chạm.
Xong: báo PTA Plan "sẵn sàng check", chờ lượt rồi mới chạy npm run check. Mở PR vào main, không merge.
```
