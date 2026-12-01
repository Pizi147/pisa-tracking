# Kế hoạch PR: tuyến quá hạn + Bảng vận hành (02/12)

- **Spec:** `docs/superpowers/specs/2026-12-02-tuyen-qua-han-design.md` (đã duyệt)
- **Luật:** N122–N125
- **Mockup:** `thiet-ke/v32/bang-van-hanh.html` (#2490). Riêng cột Ngày trễ: chỉ ghi số TB, theo N122 bản sửa.
- **Cách chia việc:** mỗi session tự lập kế hoạch chi tiết (TDD) trong phạm vi của mình. PTA rà theo plan.md 1.3 / 1.6.

| PR | Nội dung | Model · effort | Thứ tự | Rà |
|---|---|---|---|---|
| A | Trả lại = việc con (spec mục 4) + N125 thu hồi không duyệt + huỷ lần hết vi phạm + Thùng rác `xu_ly` + tự rút / tự thu hồi ở hàm đêm | Opus 5.5 · high (B: Sonnet 5.5 · high) | ngay | `/code-review high` (migrate, bậc) |
| B | Bảng luật quá hạn (spec mục 5): báo ≥ 7 ngày, tự chốt Hỏi tình hình / Nhận thông tin, SOS (bỏ dòng trùng, hạn +4), Khai bậc 7 ngày, KQ thi thật 14 ngày, hết vai, đếm ngày | Opus 5.5 · high | SAU A merge (cùng `doiChieuSo`, `mywork.ts`) | `/code-review high` |
| C | Bảng vận hành (spec mục 6, N122) + N123 (hàm xếp tên Việt, bấm tiêu đề để xếp ở Bảng vận hành + Phân tích GV, rà các danh sách người) | Opus 5.5 · medium (B: Sonnet 5.5 · high) | ngay, song song A | ảnh cặp ≥ 90 % KHỚP, chủ SP duyệt ảnh trước merge |
| N124 | Migrate bỏ việc Báo cáo PH cũ chưa làm | Sonnet 5.5 · high | ngay | đọc diff; chặn deploy tới khi merge |

**Ghi chú về thứ tự:**
- C đọc sổ nghĩa vụ. Phần "tự chốt = xong muộn" của A / B không đổi cách C đọc sổ.
- B merge sau C thì C không phải sửa lại.

**Đạt khi:**
- Phép kiểm ở spec mục 10 đều có.
- `npm run check` EXIT 0 và qua mọi bước.
- Đo trước / sau ghi trong mô tả PR: số câu và thời gian của `doiChieuSo` cho A / B; số câu của trang Bảng vận hành cho C, có trần ở `tocDoDuong.ts`.
- PR có migrate (A, B, N124): thử trên bản chép thật trước khi mở PR.

**Sau khi hết việc** (chủ SP 02/12, "chỉ khi đã xong hết mọi thứ"):
- Rà lại cách thông báo / chuông cho hợp lý.
- Sửa phần Hướng dẫn theo các luật mới.
