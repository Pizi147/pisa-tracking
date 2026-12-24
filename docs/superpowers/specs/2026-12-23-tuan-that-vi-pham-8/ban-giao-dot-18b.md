# Bàn giao 18b · Máy chủ vi phạm (N384, N386)

Nhánh `claude/dot-18b-vi-pham-may-chu-88b46d`, nền `0f1c0caa9`. Kế hoạch: `ke-hoach.md`, Việc 3, 4, 5. Chưa push, chưa PR, không migrate, không cột mới.

## Đã làm

| Việc | Kết quả |
|---|---|
| 3 | Mục mới (vi phạm, nhắc nhở) tự vào lần còn dở không chờ Head, tới đủ 8. Xoá thì rời lần, rời việc báo bổ sung; Khôi phục trả đủ |
| 4 | Tối đa 8 mục ở mọi lối của luật 13. Lần cũ quá 8 vẫn bỏ bớt, sửa được. Hoàn tác trả đủ |
| 5 | `taoMoi: true` thì tạo được lần thứ hai; thiếu thì 409 như nay. Xử lý theo lớp bỏ qua HV có lần còn dở |

## 18c dùng

- `EmYThuc.lanDo`, và `lanDo` ở `yThucHocVien`: đúng kiểu trong kế hoạch.
- `taoMoi` chỉ nhận đúng `true`; ba đường: xác nhận xử lý, đề xuất, gửi đề xuất (body).
- Kết quả ghi: `vaoLan` ở `recordViolation` (cạnh `similar`) và ở từng dòng `ok` của `recordViolations`. Gửi lại cùng khoá thì không trả `vaoLan`.
- 409 vẫn theo `lanDangDi` (chờ Head, Head đã duyệt). Lần đã chốt chỉ còn chờ TVV hay họp thì API KHÔNG chặn: hộp hỏi phải dựa vào `lanDo`, không dựa vào 409.
- Mục tự vào làm `updated_at` của lần đổi: panel đang mở mà bấm lưu sẽ gặp 409 "vừa được sửa", như N159.
- `macDinhTick` trả nhiều nhất 8 mục cũ nhất, phần dư ở `cuHon`.

## Dòng gửi tin đã thêm hoặc sửa (cho dot-23a)

| Hàm | Đổi gì |
|---|---|
| `xuLy.ts` `tinDaVaoLan` | MỚI. Tin GVCN "Vi phạm mới / Nhắc nhở mới · {HV} · đã vào {lần}", nhóm `biet`, khoá `yt-vao-lan:{id mục cuối}`, mở lần đó |
| `xuLy.ts` `baoKhiGhiViPham` | Có `vaoLan` thì gọi `tinDaVaoLan` rồi thôi, thay tin cũ. Mục ở hàng chờ: tin như cũ |
| `xuLy.ts` `tuVaoLan` | Gọi thêm `boSungBaoPh` (tin "Nội dung mới" / "Việc mới" của TVV). Không sửa chữ hay khoá |
| `baoPhTvv.ts` `roiViecBaoPh` | Xoá vi phạm thì gỡ tin "Nội dung mới" CHƯA đọc chỉ nói về mục đó (cất vào Thùng rác) |
| `baoPhTvv.ts` `veViecBaoPh` | Khôi phục mà TVV đã báo xong thì gọi `boSungBaoPh`, có thể sinh tin |

Một lần ghi vừa có mục vào lần vừa có mục dư: TVV có thể nhận hai tin khác nội dung.

## Lệch kế hoạch

- `tuVaoLan` có thêm tham số thứ ba: trạng thái đã đọc trước khi ghi. Nhờ vậy HV không có lần còn dở không tốn câu nào.
- `chanLanMoi(em, taoMoi, tru?)`: đổi thứ tự hai tham số cuối.
- Hoàn tác vượt 8 chỉ được khi các mục trả về do chính người đó vừa bỏ ra. Cờ Hoàn tác là web gửi nên không tin riêng nó.
- Sửa ngoài danh sách, vì thiếu thì không chạy được: `platform/khoiPhucRac.ts` (2 dòng, Khôi phục trả việc bổ sung), `routes/index.ts` (truyền `taoMoi`), `shared/i18n/en/viPhamB.ts` (2 câu dịch bắt buộc), `tests/run.ts` (khai tệp mới).
- Khoá dịch cũ "có lần {nhan} chưa thực hiện, gộp…" không còn ai dùng, chưa xoá.
- `prRa16`, `prRa20b` có trong danh sách Việc 5 nhưng vẫn xanh, không phải sửa.

## Phép kiểm cũ đã sửa (không xoá ca nào)

`nhacNho`, `prC`, `prE`, `prN159`, `prN184`, `prN187`, `prN279`, `prN287`, `prN298`, `prS3f`, `prTuyen0`, `prTuyenQuaHan`, `prYt4`: ca ghi vi phạm mới lúc lần trước còn việc mở, trong khi ca cần mục chờ hoặc lần thứ hai. Nay ghi mục trước lần đầu, cho TVV báo xong trước, hoặc GVCN bỏ mục ra. `prOv13d`: chỉ đổi câu lý do bỏ qua ở xử lý theo lớp (luật 16). Mỗi tệp có ghi `N384` ở chỗ sửa. Kế hoạch chỉ nêu bốn tệp, các tệp còn lại là phát sinh.

## Kết quả đo

**Phép kiểm.** Chạy mọi tệp phép kiểm có gọi tới phần vi phạm, chia nhóm. Lần chạy cuối của từng tệp đều xanh. Chưa chạy `npm run check` đầy đủ.

| Lượt | Đạt | Đỏ |
|---|---|---|
| `prDot18b` (18 ca mới) và phần chung | 388 | 0 |
| `prC`, `prTuyen0`, `prS3f`, `prOv13d`, `prN287`, `prN298` sau khi sửa | 557 | 0 |
| 25 tệp liên quan, nhóm 1 | 944 | 0 |
| 29 tệp liên quan, nhóm 2 | 1483 | 0 |
| Trần tốc độ (`tocDo.run`) | 98 | 0 |

Số đạt của mỗi lượt gồm cả phần chung nên không cộng lại được. Các tệp khác chạy trong những lượt còn ca đỏ ở tệp bên cạnh; ca đỏ đó đã sửa và chạy lại xanh.

**Bản chép dữ liệu thật** (đã migrate trên bản chép, 775 HV đang học):

- 47 HV có lần còn dở: 46 đã chốt chờ TVV hoặc họp, 1 chờ Head. Không lần nào quá 8 mục.
- Ghi thử một vi phạm cho cả 47: 46 vào đúng lần, 1 ở hàng chờ. Xoá rồi Khôi phục trả đủ 46 / 46.
- 60 HV không có lần còn dở: không ai bị đưa vào lần nào.
- Hai tiến trình cùng ghi 6 mục vào một lần đang có 2: lần dừng ở 8, 6 mục còn lại chờ, không lỗi.

**Tốc độ + compute.** So với mã nền trên cùng bản chép, `/my-work` (10 người) và trang ý thức lớp: 26 đường trả 200, số câu, số dòng, nội dung trả về đều như cũ. Ghi vi phạm thêm đúng 1 câu đọc cho cả lần gửi, và chỉ khi có HV đang có lần còn dở (18b-6).

## Câu hỏi logic

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A1 | Từ việc ghi vi phạm / nhắc nhở, gắn theo HV và lần xử lý còn dở mới nhất chưa đủ 8 | 18b-1, 18b-6 |
| A2 | Máy đưa vào; TVV báo PH; GVCN theo dõi, sửa. Không thêm việc Xử lý vi phạm cho mục đã vào | 18b-1, 18b-7 |
| A3 | Việc báo PH hay họp của lần đó xong là xong. Không việc mới, trừ việc báo bổ sung sẵn có (N159) | 18b-1, 18b-8 |
| A4 | Gửi lại cùng khoá không thêm mục, không thêm tin | 18b-4 |
| A5 | Vào ngay lúc ghi. Lần chờ Head thì chờ, Head trả lời xong máy cũng không tự đưa vào | 18b-2 |
| D1 | Tin GVCN mở đúng lần, tin TVV mở đúng việc báo PH | 18b-7 |
| D2–D5 | Không đổi màn ở phần này, 18c trả lời | — |
| D6 | Lần đã xong không đổi mục: mục mới ở hàng chờ | 18b-3 |
| E1, E3 | Máy chủ giữ các cửa Hoàn tác, mở lại sẵn có; nút là việc của 18c | 18b-12 |
| E2 | GVCN bỏ mục khỏi lần: mục về hàng chờ, không tự vào lại. Xoá thì vào Thùng rác | 18b-8, 18b-9 |
| E4 | Xong việc nào đóng việc đó, đúng người giữ | 18b-17 |
| E5 | Xoá rồi Khôi phục trả lần, việc bổ sung, tin chưa đọc. Hoàn tác bỏ mục trả đủ dù lên quá 8 | 18b-8, 18b-12 |
| F1 | Chỉ chặn quá 8 mục (N386) và tạo lần thứ hai khi chưa chọn. Ghi vi phạm không bao giờ bị chặn | 18b-5, 18b-10, 18b-11 |
| F2 | Lỗi có câu riêng, 409 kèm id lần; chỗ hiện là của 18c | 18b-15 |
| F3 | GV bộ môn ghi thì mục vẫn vào lần, nhưng gọi API sửa lần thì 403 | 18b-4 |
| F4 | Không đổi người giữ việc | — |
| G1 | Lần cũ giữ bậc, hạn, trạng thái; lần cũ quá 8 giữ nguyên | 18b-1, 18b-11 |
| G2 | Lần mới lấy bậc `keTiep`, chỉ gồm mục đã chọn | 18b-15 |
| G3 | Hoàn tác lần mới: mục về hàng chờ, lần cũ không đổi | 18b-17 |
| G4 | Lần thu hồi hay mục đổi giữa chừng: mục ở hàng chờ, không mất. Lộ trình cũ không vào lần đang học | 18b-3, 18b-5 |

## Cần chủ SP quyết

Không có.

## Để bấm thử cuối

- GVCN: HV có lần đã chốt, TVV chưa báo PH. GV bộ môn ghi thêm một vi phạm. Mở chuông xem có vào đúng lần không, việc Xử lý vi phạm có hiện thừa không.
- TVV: mở việc Trao đổi với PH đang có, thấy nội dung mới; xoá vi phạm đó rồi Khôi phục, nội dung mất rồi về.
- Head: hai đề xuất của một HV cùng chờ, duyệt cái mới trước, từ chối cái cũ.
- GVCN: đang mở panel lần xử lý thì người khác ghi thêm vi phạm, bấm lưu xem câu báo có dễ hiểu không.
- GV: ghi 10 vi phạm cho HV có lần 3 mục: 5 mục vào, 5 mục chờ.
