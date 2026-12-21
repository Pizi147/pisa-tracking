# Bàn giao PR-75 (dừng 19/12 vì hết hạn mức dùng)

Worktree: D:\Github\Pisa-tracking\.claude\worktrees\pr75-gop-cung-loai-a901c3 (nhánh claude/pr75-gop-cung-loai-a901c3, sạch, CHƯA sửa code, chưa commit).

Đã xong: đọc đề bài `prompt-pr75-a.md`, plan.md N223 / N243 / N279 / N280, kế hoạch `ke-hoach.md` mục 1–4 (thư mục chính, chưa commit).

Chưa làm (giữ nguyên thứ tự đề bài):
1. Đọc code `server/src/yThuc/baoPhTvv.ts` (`gomBaoPhTheoEm` ~936, `nguonNgan`, `MOI_SQL`, `xemViecBaoPh`), `shared/domain/baoPhTvv.ts`, `PanelBaoPhTvv.tsx` (KhoiNoiDung 91, Kết quả 488), `KhoiEmBaoPh.tsx` (167–176, 262), `gopNguon`.
2. ② khoá gộp (HV, người giữ, loại) — loại: Vi phạm · Hỏi/Tình hình học tập · Phối hợp SOS · Meeting CX/GĐCN · Kết quả Test (MT/Progress/Final một loại) · Chuyển lớp. Không migrate. KHÔNG sửa phần người theo dõi (PR-76).
3. ① một nút "Tuyến ›" đầu thẻ cạnh Hạn; bỏ ở hàng cuối thẻ lô. ④ bỏ ô "Kết quả · Đã báo PH", xong = ô Hoàn thành.
4. ③ chuông "Cần làm" khi sinh việc báo PH MỚI (dedup, không tự gửi cho mình).
5. Phép kiểm fail→pass, đo `/my-work` trước/sau, bấm thử mức ① trên bản chép mig.sqlite, skill nguoi-dung-bam-thu, `npm run check`, mở PR (không merge), nhắn PTA Plan.
