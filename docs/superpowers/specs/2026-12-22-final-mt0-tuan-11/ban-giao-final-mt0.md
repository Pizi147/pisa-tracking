# Bàn giao · đợt Final + MT0 (nhánh `claude/final-mt0-d3e61a`, nền `cdab8b36e`)

Session code do PTA Plan mở. Nguồn: `ke-hoach.md`, `thiet-ke.md` cùng thư mục. Phép kiểm: `server/src/tests/prFinalMt0.tests.ts` (nhóm FinalMt0-1 … 6).

## Tiến độ
- [x] Việc 1 · mốc + tuần MT0 + migrate `prFinalMt0`
- [ ] Việc 2 · bổ trợ trong tuần sau Final
- [ ] Việc 3 · sang FT khi bổ trợ chưa ghi xong
- [ ] Việc 4 · hạn chấm Final, việc chấm MT0
- [ ] Việc 5 · tuần vào FT, chữ
- [ ] Việc 6 · MT0 ở Kế hoạch Test
- [ ] Cuối đợt (rà, bấm thử, gộp main, check, PR)

## Ruling (chỗ quyết khác / thêm so với kế hoạch)
- Ruling: `mt0TheoFinal` (một HV) và phần MT0 của `doiBaiTheoMoc` (cả lớp) gộp thành MỘT hàm theo lô ở `fasttrack/mt0.ts`, migrate dùng chung. Lý do: ba nơi cùng một luật. Sai thì: chỉ một chỗ phải sửa. Kèm theo: lớp dời Final giờ cũng ghi dòng lịch sử MT0 "Theo tuần Final Test" (trước không ghi).
- Ruling: lớp luật mới không kéo MT0 về tuần đã qua khi Final đổi; chốt muộn thì MT0 vào tuần này (bảng câu hỏi logic của kế hoạch). Sai thì: MT0 đứng ở tuần đang có, Head dời tay.
- Ruling: HV thi bù muộn thì "muộn nhất" của MT0 tính từ tuần Final cuối của HV, để không ra câu hỏi "sớm nhất" sau "muộn nhất". Chỉ là câu hỏi lại, không chặn.
- Ruling: migrate không dùng khoá `demo_config`, vì xếp xong MT0 không còn ở tuần Final nên chạy lại không đổi gì (có phép kiểm).
