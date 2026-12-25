# Bàn giao 35a · PA đang chạy sang 4 tuần

Nhánh `claude/dot-35a-pa-4-tuan`. Làm Việc 1 và Việc 2 của `ke-hoach.md`. Chưa deploy, chưa chạm DB thật.

## Đã làm

- PA đang chạy lúc lên bản: lần đang nợ giữ hạn cũ, từ kỳ sau 4 tuần một lần, hạn thứ Năm.
- Hạn của lần đang nợ gọi là **M**, lưu ở cột mới `case_interventions.ky_4_tuan_tu`. Hạn tới M tính kiểu cũ, sau M tính 4 tuần.
- Migrate một lần điền M (khoá `pr_dot35_pa_4_tuan` = ngày lên bản). Không đổi cột nào khác. Lần hai không đổi gì.
- Hoàn tác việc làm trước ngày lên bản (Kết thúc PA, Xếp bù…) vẫn chạy: `ghiDao.ts` chỉ so các cột có trong bản chụp cũ. Trước đây thêm cột nào vào bảng là Hoàn tác của bảng đó hỏng.
- Mọi màn đọc hạn PA cùng một hàm. Câu đọc nào quên cột M thì báo lỗi, không lặng lẽ tính 2 tuần.
- Bỏ câu "PA cũ giữ kỳ cũ" ở Công việc, trang Hướng dẫn, bản tiếng Anh. Form Ghi kết quả nói đúng số tuần của kỳ đang ghi.

## Chỗ luật chưa nói, đã chọn cách ít đổi nhất

| Tình huống | Đã chọn | Nếu sai thì |
|---|---|---|
| Xếp bù đúng lần đang nợ | Hạn và M cùng lùi 7 ngày, lần sau vẫn đủ 4 tuần | Kỳ sau lệch một tuần |
| PA tạo sau migrate mà kỳ gốc còn 2 tuần (tạo đúng ngày lên bản, lùi ngày bắt đầu) | M = hạn đầu, chỉ khi bản Hạn mặc định mới nhất là 4 tuần | Quản trị đặt lại 2 tuần thì PA mới theo 2 tuần |
| Mốc PA (MT kế, ngày thi) không muộn hơn M | Không gộp Kết quả cuối vào M | Thêm một kỳ 4 tuần sau M, như PA cũ trước đây thêm kỳ 2 tuần |
| Đổi ngày bắt đầu khi chưa ghi lần nào | M tính lại từ hạn đầu mới | |
| Huỷ quyết định duyệt, Hoàn tác Xác nhận PA | M trả về trống | |
| PA vào Thùng rác trước ngày lên bản (xoá tay, HV Tạm dừng), về lại sau | M điền theo ngày lên bản | |
| PA đã quá hạn, hạn lệch lưới (đã xếp bù, đổi lớp) | M = hạn đang có cộng từng 14 ngày tới ngày lên bản, không theo lưới từ ngày bắt đầu như kế hoạch ghi. Theo lưới thì sổ nghĩa vụ mất kỳ đã trễ | PA đúng lưới không khác gì |

## Biết mà không sửa

- HV quay lại học hoặc đổi lớp làm hạn rời lưới 4 tuần, kỳ ngay sau đó có thể ngắn hơn 4 tuần, có khi chỉ 1 tuần (đổi lớp 30/12: hạn 28/01, kỳ sau 04/02). PA mới cũng vậy từ Đợt 33b. **PTA hỏi chủ SP có cần sửa không.**
- Sửa ngày bắt đầu của PA đang quá hạn, chưa ghi lần nào: M tính lại từ hạn đầu mới, kỳ trễ ở giữa không còn đếm.
- Kết quả PA xoá trước ngày lên bản, khôi phục sau: M giữ như lúc lên bản, kỳ ngay sau có thể khoảng 2 tuần. Hiếm.
- PA của SOS tạm chưa có hạn lúc lên bản: khi chốt SOS, kỳ đầu vẫn 2 tuần, rồi mới 4 tuần.
- Xác nhận PA hoặc duyệt Đề xuất PA đúng ngày lên bản (hoặc lùi ngày bắt đầu về trước đó): câu quy chế ghi "2 tuần một lần" theo kỳ đầu; từ kỳ sau là 4 tuần. Chỗ này ở `CaseSosControls.tsx` và `loaiYeuCau.ts`, chỉ gặp quanh ngày lên bản.

## PTA cần chạy trên bản chép dữ liệu thật

Phiên cloud không có `mig.sqlite`.

1. Chép ra scratchpad, chạy migrate hai lần. Lần hai phải báo "Không có gì để nâng cấp".
2. So mọi PA có hạn (852 đang chạy) trước và sau: `action_due` không đổi.
3. Sổ nghĩa vụ: mọi dòng có hạn tới M, và mọi dòng có hạn tới ngày lên bản, không đổi dòng nào.

## Để bấm thử cuối

- GV: mở một PA cũ đang nợ, ghi kết quả. Hạn mới là thứ Năm, sau 4 tuần, giống nhau ở Công việc, panel Case và hồ sơ HV.
- GV: Hoàn tác lần ghi đó. Hạn về đúng hạn cũ.
- GV: Xếp bù lần đang nợ, ghi kết quả. Lần sau vẫn cách 4 tuần.
- Head: PA cũ sau lần ghi đầu, form Ghi kết quả ghi "Tiến triển (4 tuần)".
