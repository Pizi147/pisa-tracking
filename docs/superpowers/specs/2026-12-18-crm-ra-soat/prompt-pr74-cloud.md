# Prompt PR-74 (chạy cloud, tài khoản khác): nút Dịch không sót chữ tiếng Anh + dòng "Tiếp" gọn

Model: **Opus 5.5 · medium** (phương án B: Sonnet 5.5 · high). Dán nguyên khối dưới đây vào session cloud (bắt đầu từ `main` trên GitHub).

```
Bạn làm PR-74 của PISA Tracking: hai việc nhỏ sau PR-66 (#3207, nút Dịch tại chỗ). Trả lời tiếng Việt đơn giản; đầu phiên nói model thật, ghi vào mô tả PR.

ĐỌC TRƯỚC: CLAUDE.md (K1–K30, nhất là K6, K13, K17, K20), docs/pta/so-tay.md nhóm B + D, `shared/domain/doanNgonNgu.ts` (hàm `canDich`), `web/src/ui/ChuDich.tsx`, `web/src/modules/students/MoRongSos.tsx` (dòng "Tiếp" ~165), `web/src/modules/students/PanelMotEm.tsx`, PR #3207 (gh pr view 3207 / gh pr diff 3207).

VIỆC 1 — nút Dịch sót chữ tiếng Anh: `canDich` đoán ngôn ngữ còn sót, nên vài câu tiếng Anh không có nút Dịch. Ví dụ thật (dữ liệu demo): "Speaking self-study: record Part 2…", "Numbers OK; names still misspelled…". Nới cách đoán cho các câu tiếng Anh ngắn, có dấu ":" / ";", có tên phần thi (Part 2, Task 1), có chữ viết tắt (OK, MT1, W3 SEP) → vẫn có nút Dịch. Câu tiếng Việt (có dấu hoặc không dấu) KHÔNG được có nút. Phép kiểm bảng ≥ 15 câu (Anh / Việt có dấu / Việt không dấu / trộn), fail trước / pass sau với các câu đang sót.

VIỆC 2 — dòng "Tiếp" ở Học viên & Lớp › Mở rộng SOS (`MoRongSos.tsx`) và hồ sơ HV (`PanelMotEm.tsx`): đang ghép nhãn máy với cả nội dung PA ("Kết quả cuối [nội dung PA dài] · người · hạn") → khó đọc. Đổi thành chỉ TÊN VIỆC tiếp theo + người + hạn (vd "Ghi kết quả PA · Trần Ngọc Hà · hạn 29/09/26"); nội dung PA đã có ở dòng "PA" ngay trên. Giữ nguyên thao tác bấm / mở cũ (K11).

PHẠM VI: chỉ các tệp trên + tệp test. KHÔNG đụng `server/src/yThuc/*`, `web/src/modules/yThuc/*`, `tuyen.ts`, `PanelViec.tsx` (PR-70 đang sửa). Không thêm request (K18).

KHÔNG ĐƯỢC: deploy, chạm DB thật / Turso, đọc hay in .env / khoá API, ghi tên thật HV, merge, xoá nhánh. Tệp tạm không để trong repo.

KIỂM: `npm run check` đầy đủ sau khi gộp origin/main mới nhất; chỉ báo đạt khi EXIT 0 và mọi bước kiem-*. Mức bấm thử ② GỌN: nếu cloud chạy được trình duyệt thì chụp 1440 Mở rộng SOS + hồ sơ HV (trước / sau) ở thư mục tạm, không commit; không được thì ghi "chưa chụp ảnh" để PTA chụp.

MỞ PR vào main, KHÔNG merge. Nhánh `pta/pr74-dich-tiep`. Tiêu đề "PR-74 · nút Dịch không sót tiếng Anh + dòng Tiếp gọn". Mô tả ≤ 25 dòng: model, thay đổi, bảng câu thử canDich (câu | trước | sau), Tốc độ + compute, EXIT check, ảnh có / chưa.

Xong: báo một dòng "PR-74 đã mở: <link>".
```
