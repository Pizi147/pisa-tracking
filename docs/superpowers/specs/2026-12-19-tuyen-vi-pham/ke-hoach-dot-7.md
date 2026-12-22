# Kế hoạch Đợt 7 · Giao bất kì ai · phần còn lại (N287 ③)

> **Cho session code:** làm từng việc bằng skill `executing-plans`, đánh dấu ô `- [ ]`. Nền: `origin/main` `b221931c2` (đã có Đợt 3 #3235, Đợt 6 #3233, 6b #3234).

**Mục tiêu:** sau Đợt 3, mọi loại việc giao được và theo dõi được bởi BẤT KÌ AI (N287 ③). Còn bốn chỗ hở. Chủ SP 22/12 đêm: "cứ để cho mở nhé đừng chặn cứng nhiều quá".

**Model:** Opus 5.5 · high. **Phương án B:** Sonnet 5.5 · high. Skill: `karpathy-guidelines`, `ponytail` (lite), `impeccable` polish / critique / audit, `unslop` polish.

**Nguồn:**
- `grep -nE "^\| N287 " plan.md`, đọc cả phần "SỬA 22/12 đêm".
- Dòng "Sửa N287", "Đợt 7", "Đợt 3 bấm thử (22/12" ở Việc để sau: `grep -n "Đợt 7\|Sửa N287\|Đợt 3 bấm thử" plan.md`.
- Ghi chú bàn giao Đợt 3, mục "Cho PTA viết kế hoạch Đợt 7".

## Ràng buộc
- **Quyền theo (việc, HV / lớp), không mở rộng ra ngoài.** Người phụ trách làm được đúng việc. Người theo dõi chỉ xem. Người không liên quan 403. Hồ sơ HV vẫn 403 với người ngoài chi nhánh. Mọi ghi đều có nhật ký như cũ. Không bớt kiểm dữ liệu nhập (K17).
- Không thêm luật, không thêm điều kiện chặn mới (K1, K3). Giao việc không cấp thêm quyền NGOÀI việc đó.
- Panel một khung (K8, N251): khối Phụ trách / Theo dõi / Hạn / Mô tả / Bình luận theo khuôn Việc 8 của Đợt 3. Không cần mockup vì theo mẫu sẵn có (K10). Panel lạ dạng (Lịch MT, Chốt ngày thi, Nhập điểm) thì gắn khuôn ở đầu panel như các dòng nhắc Đợt 3 đã làm.
- Migrate (nếu có) thử trên bản chép `D:\Github\pisa-mig\mig.sqlite`, chép ra scratchpad trước (K22).

## Việc 1 · Khối Theo dõi + Mô tả cho 5 dòng nhắc MT
Các dòng: `mt_trung` (`mt-trung:`), `xep_lai_vang` (`xep-lai-vang:`), `mt_thi` (`mt-thi:`), `du_kien_thi` (`moc:`), `mt_cu` (`lich-su:`). Tiền tố ở `ghiDe.ts` TIEN_TO (khoảng dòng 30).
- [ ] Phép kiểm hỏng trước `Dot7-1`:
  - thêm người theo dõi (cả người ngoài chi nhánh) cho từng loại;
  - người đó thấy việc ở Đang theo dõi, mở được panel chỉ xem, ghi bị 403.
- [ ] Gắn khuôn Việc 8 vào `PanelViec.tsx` (KHOA_NHAC khoảng :183, `xemCua` khoảng :185) và `theoDoiViec.ts` LOAI_NHAC. Panel đích là `StudentPlanPanel` (ngoaiHv). Người theo dõi thấy panel chỉ xem: nút xếp / chốt mờ, không gõ rồi mới 403. **Commit.**

## Việc 2 · Giao Nhập điểm cho bất kì ai
Bốn chỗ quyền ô điểm:
- `permissions.ts`: `coTheXemLuotCham` / `giuOCu`
- `worklist/scoreDebt.ts`: `nguoiGiuO` / `oCuaToi`
- `cham/canCham.ts`: `chamSheet` (quaViec)
- `fasttrack/attempts.ts`: `nguoiLamMon`

Khoá việc là `score:{lớp}|{bài}|p{tuần}|u{người}`.
- [ ] Phép kiểm hỏng trước `Dot7-2`:
  - Head giao Nhập điểm cho GV bất kì (kể cả chi nhánh khác) → GV đó nhập được đúng ô của việc (lớp · bài · tuần), ô khác 403;
  - người giữ ô cũ vẫn nhập được (không tước quyền người theo luật, N225);
  - Hoàn tác giao thì quyền về như cũ;
  - sổ nghĩa vụ (Nợ điểm) không tính trùng: ô có người được giao thì nợ thuộc người được giao.
- [ ] Sửa ở MỘT chỗ chung nếu được: người giữ ô = người theo luật ∪ người được giao (`viec_khoa` / ghi đè). Bốn chỗ trên gọi cùng một hàm. Ô chọn Phụ trách của Nhập điểm mở cho mọi tài khoản như N287 ③ (người liên quan lên đầu), thay vì chỉ cho đổi giữa GV lúc thi và GV đang dạy. **Commit.**
- [ ] Việc 2b · khối Theo dõi cho Nhập điểm (mục d của Đợt 3): người theo dõi thấy lưới chỉ xem. **Commit.**

## Việc 3 · "Nhập MT cũ" (lich-su) giao bất kì ai
- [ ] Cùng cơ chế Việc 2, vì đây là nhập điểm theo LỚP và mở trang Nhập điểm. Phép kiểm `Dot7-3`. **Commit.**

## Việc 4 · Bình luận cho Theo dõi BC đợt (mục c của Đợt 3)
- [ ] Dùng loại bình luận sẵn có theo khoá việc (`binhLuan.ts`). Cổng: người phụ trách / theo dõi / người có quyền xem việc. Có "@" + chuông như các việc khác. Phép kiểm `Dot7-4`:
  - người theo dõi bình luận được;
  - người không liên quan 403. **Commit.**

## Tốc độ + compute (K18)
- `/my-work` (Đang theo dõi thêm 5 loại nhắc MT + Nhập điểm): trần ở `tocDoDuong.ts`, không N+1. Ghi số câu trước → sau.
- Quyền ô điểm: hàm chung đọc `viec_khoa` theo lô, một câu cho cả lưới, không mỗi ô một câu.

## Câu hỏi logic (K19, bảng trong mô tả PR)
| Câu | Mong đợi | Kiểm |
|---|---|---|
| Người theo dõi ngoài chi nhánh mở việc nhắc MT → thấy gì? | panel chỉ xem, nút mờ | Dot7-1 |
| GV khác chi nhánh được giao Nhập điểm: nhập ô khác bài / tuần? | 403 | Dot7-2 |
| Người giữ ô theo luật sau khi giao cho người khác? | vẫn nhập được | Dot7-2 |
| Hoàn tác giao Nhập điểm? | quyền về như cũ | Dot7-2 |
| Nợ điểm tính cho ai? | người được giao, không trùng | Dot7-2 |
| Người không liên quan bình luận BC đợt? | 403 | Dot7-4 |

## Bấm thử cuối đợt (K13: một lượt, ≤ 30 phút, trước check)
Dùng skill `nguoi-dung-bam-thu` trên bản chép. Vai: Head, GV (cùng và khác chi nhánh), BPXL, QT.
1. Head giao Nhập điểm cho GV chi nhánh khác: GV nhập được, chuông đúng.
2. GV giữ ô cũ vẫn nhập được.
3. Người theo dõi Nhập điểm: lưới chỉ xem.
4. Theo dõi một việc nhắc MT, mở panel: chỉ xem.
5. Người phụ trách việc nhắc MT ngoài chi nhánh xếp được.
6. Nhập MT cũ giao cho GV khác.
7. Bình luận + "@" ở Theo dõi BC đợt.
8. Hoàn tác giao: quyền về như cũ.
9. Nợ điểm sau khi giao.
10. QT vẫn sửa được mọi thứ.

## Xong khi
- [ ] `/security-review` và `/code-review high` (đụng quyền, có thể có migrate). Lỗi tìm được thì sửa trong nhánh.
- [ ] critique / audit / unslop polish / `/ponytail-review`.
- [ ] Gộp origin/main, chạy `npm run check` đầy đủ: EXIT 0 + mọi kiem-*.
- [ ] Mở PR, ảnh 1440 gửi PTA (không commit). Không merge, không deploy.

## Không làm
Các nâng cấp nhỏ ghi ở Việc để sau (thêm nhiều người theo dõi một lượt, "Liên quan" có GV lớp, thống nhất lời 403, số menu khác số danh sách, Mô tả ẩn trong ⋯, một Case hai tên).
