# Bàn giao PR 28a · Mở lần đầu và lưu bớt lượt mạng (N437)

Nhánh `claude/dot-28a-luu-gop-882485`, đã gộp main `cb8c73b90` (có 28c). Không có màn mới, không migrate, không đổi luật.
Số đo dưới đây lấy trên Turso giả với dữ liệu mẫu. **Chưa đo trên bản chép thật và chưa đo trên máy chủ.**

| Việc | Commit | Đã làm |
|---|---|---|
| 1 | `cd6773b38` | Người thứ ba cùng vai mở một trang lần đầu thì dùng lại khuôn câu đọc của hai người trước |
| 2a | `7e4297dca` | Tự lưu Báo cáo PH |
| 2b | `fb213b8cc` | Lưu lịch Test |
| 2c | `bb55b1ed5` | Bước tiếp |
| 2d | `8013b8c6d` | Xác nhận PA |
| 2e | `2284805fe` | Sửa Case, Xác nhận Case |
| 2f | `8d28ea493` | Kết quả PA |
| 2g | `93dd2b8c2` | Trạng thái HV, bàn giao môn, việc giao tay |

## Chờ PTA

Không còn điểm nào chờ. PTA đã trả lời:

1. **N239:** với Turso, câu đọc thứ tự MT trả cột tên `NO` thay vì `no`, nên máy không nhận ra Head dời MT2 vượt MT3. Giữ bản sửa ở commit 2b; PTA báo chủ SP. Lỗi thấy qua Turso giả, chưa kiểm trên máy chủ thật.
2. **Việc 2b–2g không tới đích của kế hoạch:** chấp nhận số đã đo. Muốn xuống nữa phải đổi thứ tự ghi hoặc bớt nội dung trả về.
3. **Không làm đợt này, PTA ghi Việc để sau:** vi phạm nhiều HV (29–66 lượt), sửa lại kết quả PA (`suaKetQua`), tạo và sửa việc giao tay (`createMgmtTask`, `editMgmtTask`).

## Bốn điểm PTA rà, đã sửa

| Điểm | Sửa | Phép kiểm |
|---|---|---|
| Khôi phục Case có một mục hỏng ở câu ghi cuối: cả lần lưu bị hỏng theo, thay vì chỉ bỏ mục đó | `khoiPhucMuc` gửi hết câu ghi trước khi rời giao dịch của mục (`guiHetGhi`, `db.ts`); cuộn về điểm lưu có trước câu hỏng thì giao dịch lưu được tiếp | GB-22, GG-9 |
| Chạy thử "mở lại Case" không thấy lỗi của câu ghi cuối nên vẫn hỏi "Mở lại và lưu" | `moLaiRoiLam` gửi hết câu ghi trước khi cuộn lượt thử | GB-23 |
| Việc con của việc chính Ý thức / Phối hợp: `catch` nuốt tín hiệu gom câu đọc | `giuViecCha` ném lại `DUNG_GOM` | GB-24 |
| PA đang chạy ở Case khác: như trên | `paDangChay` ném lại `DUNG_GOM` | GB-25 |

Gỡ bản sửa ra thì GB-22 và GB-23 đỏ. **GB-24 và GB-25 vẫn xanh khi gỡ**: hai phép này giữ kết quả đúng như cách cũ, chưa dựng được ca mà lỗi hiện ra ở hai chỗ đó.

"Quay lại học" tăng từ 39 lên 40 lượt (trần đặt trong chính PR này) vì mỗi mục khôi phục gửi hết câu ghi của nó.

## Lượt mạng trước → sau

**Mở lần đầu, người thứ ba cùng vai (Việc 1)**

| Trang | Trước → sau |
|---|---|
| `/my-work` | 21 → 17 |
| `/my-work/da-xong` | 27 → 5 |
| `/students/:id/y-thuc` | 14 → 4 |
| `/students/:id/bai-tren-lop` | 9 → 5 |
| `/classes/:id/diem-theo-luot` | 11 → 9 |
| `/classes/:id/viec-theo-em` | 18 → 15 |
| `/classes/:id/roster` | 26 → 22 |

**Lưu (Việc 2).** "Trước" là `GHI_GOP=0`, cùng một bản mã. Cột cuối là đích kế hoạch, tính theo dữ liệu thật nên không so thẳng được với hai cột giữa.

| Lần lưu | Trước | Sau | Đích |
|---|---|---|---|
| 2a Báo cáo PH | 13–22 | 5 | 5 |
| 2a Báo cáo PH, sửa điểm lớp thường | 14 | 6 | 5 |
| 2b Lịch Test, một kỹ năng | 56–99 | 12–16 | 6 |
| 2b Lịch Test, cả đợt | 118–125 | 19–24 | 6 |
| 2b Lịch Test, có Hoàn tác | 155–191 | 26–30 | 6 |
| 2b Lịch Test, kèm ghi chú | 122–129 | 23–27 | 6 |
| 2b Bỏ một kỹ năng · đưa lại | 48–61 · 75–77 | 16–17 · 17 | 6 |
| 2b Kéo lượt sau · xếp MT mới | 119–120 · 53–64 | 20 · 14–18 | 6 |
| 2c Chọn Bước tiếp | 32–301 | 20–75 | 4 |
| 2c Đổi · Hoàn tác | 99–139 · 82–198 | 49–52 · 37–79 | 4 |
| 2c Đổi lớp ngay · Hoàn tác đổi lớp | 250–433 · 35–45 | 92–95 · 31–32 | 4 |
| 2c Hẹn · Huỷ hẹn · sửa ô · gửi lại | 19 · 22 · 40 · 14 | 9 · 12 · 24 · 8 | 4 |
| 2d Xác nhận PA | 62–117 | 14–25 | 3 |
| 2d Mở lại Case | 122 | 33 | 3 |
| 2e Sửa Case · không đổi gì | 47–120 · 43–51 | 12–20 · 13–16 | 2 |
| 2e Đổi kỹ năng · Xác nhận Case | 94–98 · 69–87 | 32–33 · 24 | 2 |
| 2f Giữ nguyên, Điều chỉnh, Xin hỗ trợ | 50–104 | 14–21 | 2 |
| 2f Tutor · Thay · Kết thúc · lần cuối | 60 · 105–108 · 50 · 68–69 | 17 · 29 · 16 · 23 | 2 |
| 2g Tạm dừng · Quay lại · Kết thúc | 49–175 · 40–98 · 90–143 | 19–36 · 17–40 · 24–53 | 2–4 |
| 2g Bàn giao môn | 9–16 | 5–9 | 2–4 |
| 2g Việc giao tay | 31–53 | 15–19 | 2–4 |
| 2g Chuyển lớp (đã gộp từ Đợt 21, chỉ đo) | 55–121 · ngay 279–421 | 43–59 · ngay 93–94 | 2–4 |
| 2g Vi phạm nhiều HV | 29–66 | không đổi | 2–4 |
| 2b Áp lịch MT đề xuất | 48–81 | 15–27 | – |
| 2b Xếp bài mới của lớp thường | 146–181 | 49–54 | – |

Trần đặt ở `TRAN_LUOT_GHI` (`server/src/tests/tocDoDuong.ts`), bằng số đo cao nhất. Lượt ghi mốc quét chạy sau khi đã trả lời nên không tính.

## Chỗ nên soi khi rà

- **Nhật ký Báo cáo PH** nay ghi trong cùng giao dịch với bài. Trước đây ghi sau khi lưu, đứt mạng ở đó thì có bài mà thiếu nhật ký.
- **Lịch Test có Hoàn tác:** lịch và bản ghi Hoàn tác nay cùng một giao dịch. Trước đây đứt mạng giữa hai bước thì lịch đã đổi mà web báo lỗi và không Hoàn tác được. Phép so theo từng chỗ đứt đã lộ ra lỗi này.
- **Đóng Case hàng loạt** (`systemClose.ts`): đọc danh sách Case còn mở một lần trong giao dịch, thay cho hỏi số dòng đổi sau từng câu ghi.
- **`docTruoc` gọi trong `ghiGop`** tự chuyển sang `docTruocGhi` (`db.ts`), để hàm đọc cuối lần lưu đi chung luồng của giao dịch.
- **Việc 1:** danh sách chỉ quyết định câu nào gửi sớm; trang vẫn chỉ nhận dòng của câu nó tự hỏi sau khi kiểm quyền. KC-3 mới so được nhóm GVCN; dữ liệu mẫu không đủ ba Head cùng bộ vai ở hai chi nhánh nên **nhóm Head chưa so**.
- **N434 (Chọn bước SOS), đã gộp:** `POST /phoi-hop-sos/:id/mo-tuyen` và `…/hoan-tac` dùng `tx` thường, không qua `ghiGop`, nên cách gửi câu ghi không đổi và không cần phép so. Đường nào muốn gộp phải tự bọc `ghiGop`.
- **Tên cột trùng từ khoá SQL:** tôi đã dò theo từng dòng và chỉ thấy `AS no`. Câu viết qua nhiều dòng có thể còn sót.

## Phép kiểm

`server/src/tests/prDot28a.tests.ts`: KC-1 đến KC-3 (Việc 1), GB-1 đến GB-27 (Việc 2 và phần PTA rà). Khung so ở `khungGhiGop.ts`: hai bản dữ liệu giống nhau, một bản gộp, một bản `GHI_GOP=0`, cùng chuỗi thao tác qua API, so câu trả lời và mọi bảng. Mỗi nhóm có ca mất kết nối ở từng câu ghi; nơi có so phiên bản thì có ca người khác lưu chen vào.

**Công tắc tắt gấp**

| Công tắc | Kết quả |
|---|---|
| `GHI_GOP=0` | Là bản đối chiếu của mọi phép GB: câu trả lời và mọi bảng giống |
| `NHO_CAU=0` | `prDot28a` đạt hết (chạy trước khi sửa bốn điểm PTA rà) |
| `DOC_KET_NOI=1` | `prDot28a` đạt hết (chạy trước khi sửa bốn điểm PTA rà) |
| `DOC_THANG=0` | Câu trả lời và mọi bảng giống ở mười phép so thao tác lưu; lượt mạng về mức cũ, đúng việc của công tắc. Phép kiểm trần vì vậy đỏ khi bật nó. Các phép mất kết nối, người khác chen vào và KC-1 **không so được** ở chế độ này, vì chúng chỉnh đường gửi mới |

## Để bấm thử cuối

- GVCN: gõ Báo cáo PH, chờ "Đã lưu", tải lại trang, chữ còn.
- Head: xếp lại lịch Test cả đợt rồi Hoàn tác. Dời MT2 vượt MT3 thì bị chặn, có nói lý do.
- Head: Xác nhận PA có sửa; sửa tên Case; đổi kỹ năng Case.
- GVCN: ghi kết quả PA đủ các lựa chọn, trong đó có Thay.
- Head: chọn Bước tiếp có đổi lớp ngay rồi Hoàn tác; Tạm dừng một HV rồi Quay lại học.
- GV: viết bàn giao môn; xong một việc giao tay rồi mở lại.

## Check

`npm run check` đầy đủ trên bản `a578c3508` (đã gộp main `cb8c73b90`, 5 nhóm): **EXIT 0, CHECK ĐẠT**, 456 giây.

- Máy chủ: 9284 phép đạt. Tốc độ: 98 phép đạt, QT `/cases/1` 38 câu, đúng trần.
- Mọi bước `kiem-*` và `tsc web` đạt.
- **`sqld` không chạy** vì máy không có chương trình này, nên chưa thử với máy chủ Turso thật, chỉ có Turso giả.
