# Đợt làm nốt 09/12 — kế hoạch + bàn giao (PTA Plan → PTA Plan mới)

Nguồn: chủ SP 09/12 gửi lại 16 ý 07/12 (nguyên văn `docs/superpowers/specs/2026-12-07-yeu-cau-cong-viec/00-nguyen-van.md`, số ý 4–19)
+ 2 lỗi mới **N157** (PA song song ≤ 3) · **N158** (vi phạm báo GV + xử lý cả cụm) — `plan.md` 1.6.
Chủ SP: "xem còn gì chưa làm nữa không thì tạo nốt plan, rồi cho prompt bàn giao và bắt đầu làm" → các ý 07/12 trước ghi
"LMS, Tracking không làm" (N149, cột Tracking ở `docs/chuyen-giao-lms/luat-cong-viec.md`) **nay làm ở Tracking**. Luật chi tiết từng ý = dòng L… trong tệp đó.

Main lúc bàn giao: `4a0c2015a` + PR pta này. Không session con nào chạy. PR mở: #2694 (nháp N143).

## 1. Đã xong (đừng làm lại — chỉ kiểm khi bấm thử cuối)
| Ý 07/12 | Luật | PR |
|---|---|---|
| 4 dòng con màu + thụt | L11 | #2729 |
| 5 hạn vàng / đỏ sáng | L12 | #2742 |
| 6 bỏ PH | L42 | #2742 |
| 9 xếp tên hồ sơ lớp | L41 | #2742 |
| 10a SOS chỉ sinh khi chốt hết điểm | L46 (N134) | #2618 #2629 (CHƯA deploy) |
| 14 Uông Bí Speaking chéo | L45 | #2742 (+ ô chọn xuống dòng đã sửa) |
| 16.1 chặn ghi KQ khi Case chưa đủ · 16.2 tuyến Case một dải · 16.3 một khung Case, Nhật ký cuối | L50 L50a L51 L52 L53 L54 | #2707 (+ #2733–#2735 cách chủ SP chốt) |
| 19.11 nút Quay lại việc chính | L16 | #2729 |
| 19.12 nửa màn không vỡ | L08 | #2714 |
| 19.13 hoàn thành tại chỗ (nền xanh, xuống cuối nhóm) | L20 | #2729 |
| 19.8 việc con mở được panel · L06a xem chỉ đọc | L06 L06a | #2714 #2719 |
| 19.14 lọc + đầu trang (một phần) · xem người khác · Đã hoàn thành 30 ngày + Lưu trữ | N141 N142 | #2696 #2701 #2728 #2745 |
| 06/12 F01 F02 F03–F05(A1 A2) F06–F10 F13–F15 | N140–N148 | #2676–#2701 #2683 #2689 |

## 2. CÒN LẠI — chia session (mỗi session một worktree `.claude/worktrees/<tên>`, Opus 5.5 · high, phương án B Sonnet 5.5 · high)
Cột "Mockup": màn / luồng mới hoặc đổi bố cục → mockup HTML trong `thiet-ke/` (1440 + 375, tối + sáng) chủ SP duyệt TRƯỚC khi code (CLAUDE.md).
Thêm nút / ô theo mẫu sẵn có → không cần.

### S1 `case-pa` — máy chủ + giao diện nhỏ (làm NGAY, lỗi)
- **N157** LỖI: thêm PA mới đang tự hoàn thành PA cũ → PA song song, tối đa 3 PA đang chạy / Case, chặn ở máy chủ, nút "+ PA" nói lý do khi đủ 3.
  Tìm chỗ đóng PA cũ khi thêm PA (`server/src/cases/`), kịch bản tái hiện trước, test.
- **A3** (06/12 F05 + F16): lịch sử PA đã xong ghi theo người phụ trách LÚC ĐÓ (không suy theo hôm nay); Case máy đóng ≠ GV hoàn thành trong
  chỉ số / Phân tích. Đặc tả `docs/superpowers/specs/2026-12-06-ra-soat/A-trach-nhiem-case.md` mục A3 — kiểm phần A1 đã làm rồi mới code.
- **L55** dòng Case tự tạo ghi "Case tự tạo", thứ tự trường như mọi dòng (ảnh 8) · CV-CT-CAT dòng PA cắt "Case · Pronunciation" ở ô Chi tiết.
- Rà sâu `/code-review high` (máy chủ, mất dữ liệu).

### S2 `vi-pham` — máy chủ trước, giao diện sau (mockup panel vi phạm)
- **N158**: ghi vi phạm → GVCN nhận thông báo (chuông hiện có) · bỏ nút "Đã xem" · nút **Xử lý vi phạm** cho cả cụm chưa xử lý của HV
  (bỏ tích được) · vi phạm không vào lần xử lý → 2 tuần sau tự vào lịch sử (tính lúc đọc nếu được, tránh hàm đêm mới; xem được, khôi phục được).
- **L60** thử đủ luồng ghi vi phạm → ghi xử lý → trả lại → duyệt → TVV; duyệt xong chuyển ngay TVV (ý 19.9).
- **L61** việc chính lẫn việc con hiện danh sách vi phạm cạnh mô tả việc chính (như SOS), nút **Trả lại** ngay đó · **L62** chữ dưới việc con
  theo mẫu "GV ghi # vi phạm" (bảng gọn, bấm mở rộng).
- Mockup `thiet-ke/` panel vi phạm (khối vi phạm cạnh mô tả, nút Xử lý cả cụm) → chủ SP duyệt → code. Rà sâu `/code-review high`.

### S3 `tuyen-viec` — tuyến mới + quy tắc chung người giao / theo dõi / hạn (máy chủ trước)
- **L30** chuyển lớp tích "Cần bàn giao" → việc chính Chuyển lớp (mô tả tóm tắt + ngày bắt đầu) + 3 việc con: GV bàn giao · BPXL cập nhật xếp lịch · TVV báo HV.
  Nối với ô "Tạo Bàn giao" đã có (#2730) — không thêm ô thứ hai.
- **L31** đổi GV lớp tích "Cần bàn giao" → như L30, 2 việc con (không TVV).
- **L32** thêm HV mới / HV bắt đầu lộ trình mới: người thêm chọn tạo tuyến; mô tả = thông tin cơ bản HV trình bày đẹp (N156); 2 việc con GVCN · BPXL nhận thông tin.
- **L33** hạn = muộn hơn trong (Chủ nhật tuần tạo, ngày tạo + 3).
- **L34** mọi thao tác đổi HV / lớp (quay lại sau bảo lưu · tạm dừng / bảo lưu · mở lớp mới) có ô chọn sinh việc; không tích → chỉ thông báo.
- **L01 / L01a / L01 SOS** người giao = người khởi đầu tuyến (SOS = GVCN, Bàn giao = Head, Case = Head…) cho cả việc máy sinh ·
  **L02** người giao (và người giao việc con) xoá / sửa hạn / đổi phụ trách / đổi theo dõi ở việc chính + mọi việc con, cả tuyến Case ·
  **L03** hạn việc chính = hạn việc con muộn nhất lúc tạo, sau đó không đổi theo · **L04 / L04a** theo dõi mặc định Head CN + GĐCN,
  việc về HV thêm GVBM, ai có việc con / bước trong tuyến theo dõi việc chính · **L07** mọi thứ sinh ra xoá / rút lại / hoàn tác được.
- Ý 17.4: session liệt kê thao tác khác nên có tuyến / việc lẻ → PTA gom hỏi chủ SP (không tự làm).
- Có migrate thì thử trên bản chép thật (`mig.sqlite`, memory "Kiểm trên bản chép thật"). Rà sâu `/code-review high` + `/security-review` (quyền người giao).

### S4 `mockup-v35` → `cong-viec-ui` — Công việc giao diện (MOCKUP TRƯỚC, rồi một màn một PR)
Mockup v35 (nền v34 đã duyệt, đọc luật mới hơn nền — memory "Mockup mới theo luật mới"):
- **L19 / L19a / L10** bộ lọc + đầu trang gọn, full màn và nửa màn; thứ tự trường cố định mọi dòng · **L21 / L22** lọc Chưa hoàn thành (mặc định) ·
  Đã hoàn thành · Tất cả; xong > 1 tuần vào cụm riêng cuối trang chia theo loại; > 30 ngày ở Lưu trữ (giữ v34 N142) ·
  **L24** Lưu trữ gộp (MT theo đợt, vi phạm theo HV gần nhất trước, SOS theo HV rồi MT#, Case / PA theo HV rồi kỹ năng, Bàn giao / chuyển lớp theo lớp rồi ngày) + "Tìm trong Lưu trữ" (XM-10).
- **L13** mô tả việc chính nổi (nền + viền) khi xem việc con · **L17** tiêu đề panel SOS = badge cấp SOS + "MT# – Tên HV" · **L18** chữ dưới việc con thành trường ngắn ·
  **L14** chỉ hiện quyết định mới (kiểm lại ảnh 2 + 3) · **L15** BỎ hết ⓘ trong panel (dùng ? đầu trang; ? trong panel chỉ khi panel che / popup) — SỬA luật "ⓘ = giải thích" ở CLAUDE.md + memory "Bỏ chú thích" (PTA sửa, chủ SP đã nói 07/12).
- **L05** một kiểu thao tác chung (xoá · sửa · hạn · phụ trách · theo dõi · Khẩn · lịch sử) cùng vị trí mọi loại việc + XM-2 5 loại khung còn lại
  (Case / Bước tiếp / Bàn giao / Mini Test / KQ PA mở lại cho người lúc xong) · Khẩn cho Mini Test · Bàn giao môn xoá riêng · tab Công việc 375 xuống 2 dòng.
- Chủ SP duyệt mockup → code theo Q-2 (một màn một PR, ảnh cặp, ≥ 90 % KHỚP, chủ SP duyệt ảnh trước merge). Nối sau S3 nếu chạm cùng tệp.

### S5 `thong-bao` — sau S3 (dùng sự kiện tuyến mới)
- **L43** đổi lịch MT của HV → báo Head + BPXL, không tạo việc.
- **L44 / L44a** thông báo: việc mình theo dõi thay đổi · HV mới vào · HV chuyển lớp · tương tự (chuông hiện có trước).
- **Push thật (Web Push)**: Tracking CHƯA có (không service worker / VAPID). Cần: service worker, đăng ký, khoá VAPID ở biến Netlify (chủ SP đặt khi deploy),
  bật / tắt theo người. Đo compute (gửi theo lô, không mỗi thay đổi một request). Mockup nhỏ cho chỗ bật push. `/security-review`.

### S6 `quyen-admin` — hoàn tất #2694 (N143, F11 F12)
- Rebase main, nối quyền Admin vào `mucQuanLyHocVien` (một nguồn), "Huỷ chuyển lớp" ở ⋯ dòng HV cho Admin, check, ảnh 1440 + 375, `/security-review`.
  Mô tả #2694 có đủ việc còn lại.

### S7 `don-nho` — việc để sau nhỏ (Sonnet 5.5 · medium được)
- Thẳng cột TC-HV / TC-LOP / TC-TEST (máy đo `scripts/do-thang-cot.mjs`, `khop-khac-thang-cot.md`) · N156 để sau (`khop-khac-n156.md` 4 mục) ·
  N153 ④ để sau: hàng "Đầu vào" ở tab Học thuật hồ sơ HV · `classes.ts` `dauVaoCua` tính cả `baseline_attempt_id`.

### S8 `bam-thu-cuoi` — SAU KHI S1–S7 merge (ý 18, 19.15)
- Bấm thử Playwright tự viết theo MỌI vai (GV, GVCN, Head, GĐCN, TVV, Lead TVV, BPXL, Lead BPXL, Admin, QT), mọi loại việc + việc con + tuyến
  (SOS, Case, vi phạm, Bàn giao, chuyển lớp, đổi GV, HV mới, lộ trình), 1440 / 1280 / 375, bấm vào việc ở tuyến không lỗi, không 403, không cuộn ngang.
- Kiểm L40 (lộ trình mới reset Case / ý thức / việc) và L46 trên dữ liệu thật (bản chép). Ghi lỗi → giao session chủ tệp sửa.
- impeccable `critique` + `audit` cả trang Công việc; đề xuất sáng kiến → PTA gom hỏi chủ SP.

## 3. Thứ tự + nhịp
1. Ngay: S1 · S2 (máy chủ) · S3 (máy chủ) · S6 · mockup v35 (S4) — tối đa 3 `npm run check` cùng lúc, PTA xếp lượt (chủ SP ở máy ban ngày: một check — memory "Một check một lúc").
2. Chủ SP duyệt mockup v35 + mockup vi phạm → code S4, phần giao diện S2.
3. S3 merge → S5. S7 chen khi máy rảnh. Cuối: S8.
- Mỗi PR: `karpathy-guidelines`, `/ponytail lite` khi có giao diện, impeccable (layout / polish / clarify / harden / adapt, critique + audit trước PR),
  Intent trước khi vẽ luồng mới, dòng "Tốc độ + compute" có số đo (trần `server/src/tests/tocDoDuong.ts`), ảnh không commit.
- PTA rà diff + ảnh; PR máy chủ PTA tự merge khi check đạt; PR giao diện chủ SP duyệt ảnh cặp trước merge.
- Không deploy. Câu hỏi cho chủ SP: gom một lần, đưa một khuyến nghị kèm lý do.
