# Bàn giao planning · 21/12/2026 chiều (sang session PTA Plan mới, account khác)

**Model session planning:** Opus 5.5 · high (hoặc Fable 5.2 · high khi lập kế hoạch lớn). **Phương án B:** Sonnet 5.5 · high.

## Đang ở đâu
- `main` có: đợt 1 (#3226), đợt 2 (#3227), N312 (#3228) và tài liệu này. Không PR code nào mở, không session code nào chạy, hàng check trống.
- Web đang chạy bản deploy 18/12 02:29. Không deploy, không nhắc deploy (K25).
- Luật mới nhất: **N314**. Luật kế tiếp là N315.

## Việc kế tiếp, theo thứ tự
1. **N313 + N314**: kế hoạch đã xong ở `ke-hoach-n313.md` cùng thư mục, mockup ở `thiet-ke/v46/1` đến `4` (đã duyệt). Một đợt, một PR, không migrate. **Chưa mở session code: chờ chủ SP bảo.** Trước đó chủ SP đã nói "KHÔNG" khi PTA cũ sắp tự mở.
2. **Đợt 3** = PR-83 + PR-86 (N287, N294 ③, N295 ⑮ ⑯). Có migrate, chưa có đề bài: viết một đề bài chung, rồi `/code-review high` khi code xong (K30), thử trên bản chép (K22).
3. **Hai ý bấm thử #3228** (`plan.md`, dòng "21/12 chiều, bấm thử PR #3228"): bỏ "Thêm việc con" trong ⋯; một tên cho việc họp. Chưa trình chủ SP.
4. Mục "Việc để sau" ở `docs/pta/trang-thai.md` và `grep -n "Việc để sau (2[01]/12" plan.md`.

## Cần biết khi giao N313 + N314
- Kế hoạch dựa trên đọc code ở `64b5bc1bc`, chưa chạy thử dòng code nào trong đó. Hai chỗ session code phải kiểm trước khi viết, đã ghi trong kế hoạch: tên kỹ năng Writing ở `attempt_skills` (Việc 1.5) và nghĩa của `bo_qua` ở Tổng kết lộ trình (Việc 3).
- Chữ còn là đề xuất của PTA, chủ SP xem ở ảnh: chip "Đã huỷ" thay dấu ✗; câu "Bị huỷ 3 kỹ năng: L (huỷ tay) · R, W (vắng 2 lần). Điểm đã chốt, không có Overall"; chữ "Vắng".
- Ca thật để bấm thử: HV lớp CP FT 139, lượt MT5 · W4 NOV, chỉ có điểm S 5.5. Tra trên bản chép `D:\Github\pisa-mig\mig.sqlite` (chép ra scratchpad trước, bản gốc chỉ đọc). Tên thật HV không ghi vào tệp nào.
- Đếm trên bản chép: 199 kỹ năng Mock Test bị huỷ mà không có điểm, ở 140 lượt; 7 lượt đang có việc Phối hợp SOS, cả 7 có bước báo PH.

## Còn nợ kiểm
- #3228: chưa thử vai CX giữ Kết quả họp, chưa thử khổ 1280 (đã báo chủ SP).
- `ra-h`: session rà do chủ SP mở, dừng giữa chừng, chưa có báo cáo.

## Không đụng
- Worktree `ra-h`, `skill-unslop`, `pr75-…`, `pr77-…` (có code dở, chủ SP chưa bảo dọn). Nhóm session "PISA LMS - Phong".
- `docs/anh/panel-chung-20-12/`, `docs/anh/unslop-20-12/`: ảnh, không commit (K14).
- Session account cũ không nhắn được từ account mới: việc mới thì mở session mới.

## Ràng buộc của chủ SP
- CLAUDE.md K1–K30. Không chạm DB thật, không đọc `.env`, không ghi tên thật HV.
- Chủ SP nhắc gì thì ghi `plan.md` ngay trong lượt (K28). `plan.md`, `trang-thai.md`, thư mục spec chỉ commit khi chủ SP bảo.
- Merge chỉ khi chủ SP duyệt ảnh. Uỷ quyền đêm N311 đã hết.
- Planning không viết code, không ghi worktree của session con. Mọi đề bài ghi model + effort + phương án B.
- Trả lời tiếng Việt đơn giản, ngắn, theo cái thấy trên màn; báo cáo có dòng "Đang chờ bạn:" (N309).
