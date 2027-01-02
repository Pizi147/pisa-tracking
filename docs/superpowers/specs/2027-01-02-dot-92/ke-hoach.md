# Đợt 92 · Chuông: mỗi lần một tin, xếp theo giờ, không gộp (N629)

02/01/2027. Một phiên code, một PR. Không đổi ai nhận tin gì, không thêm request. **Chủ SP chọn phương án ① của mẫu `thiet-ke/v82/chuong.html` (N631); ② bỏ.** Chạy song song Đợt 91: ở `web/src/index.css` chỉ sửa khối `.tbc-*` và tin góc màn, ở tệp câu Anh chỉ thêm / sửa câu của chuông; mở PR sau khi Đợt 91 vào main. Model: Opus bản mới nhất · high (phương án B: Sonnet bản mới nhất · high).

**Luật mới:** một lần có người làm gì là một tin, đứng đúng giờ của nó. Lần sau không nhập vào tin lần trước. Thay "Gộp một dòng" của N397 và phần "gộp người" của N393.

## 1. Hết gộp lúc hiện
`gopTin(ds, gop)` (`cauTin.ts`) nay gom tin để biết cùng loại cùng ngày. Đường "mỗi tin một dòng" đã có sẵn ở tab Đã đánh dấu (`gop = false`). Ba nơi gọi còn lại dùng đường đó: danh sách và số đếm Đang theo dõi (`HopChuong.tsx`), tin góc màn (`NhacViec.tsx`). Không còn ai gọi `true` thì bỏ tham số và câu viết cho dòng nhiều tin. Tin cũ cũng tách ra ngay, không cần migrate. Cột `gop` để yên.
- Câu của dòng phải đủ ai, làm gì, HV nào, lớp nào: "[GV] đã trao đổi với PH của [HV] · MB FT 101 · 17:20". Rà câu của mọi loại trong `cauDong` khi chỉ có một tin; loại nào đang ghi "1 HV" thì ghi tên.
- Số trên chuông vẫn đếm dòng, nên sẽ lớn hơn trước. Hộp gọn 8 dòng, hộp rộng 560 px, cao tối đa 46rem như nay (theo mẫu); góc màn rộng 400 px, giữ trần ba tin.

## 1b. Tin ghi rõ ai làm gì (N630)
- Câu mỗi loại tin theo bảng cuối mẫu. Tên người làm, tên HV đều qua `tenGon`; không cắt "…". Giữ cỡ chữ 14 / 13 px, ô rộng 560 px. Tin góc màn dùng cùng câu.
- Giữ: ba tab, đầu nhóm ngày, Đã xem hết, ✓ và đánh dấu từng tin, "+n tin cũ", Xem tất cả, trạng thái rỗng, đang tải, lỗi.
- Tin không có người làm (`boi` trống: hệ thống tự gửi, hoặc tin cũ trước 26/11) thì câu bắt đầu bằng HV hoặc tên việc, không bịa tên người.
- `tinChuaDoc` (`server/src/platform/thongBao.ts`) đang đếm theo `gop` + ngày: đổi cùng lúc với web, nếu không số trên chuông lệch với số dòng.
- Tin gửi đi đang thiếu dữ liệu để viết đủ câu, thêm lúc gửi (tin cũ thiếu thì câu ngắn như nay):
  | Tin | Thiếu | Ở đâu |
  |---|---|---|
  | Việc quá hạn ≥ 7 ngày | người giữ, tên việc, lớp, hạn | `worklist/quaHan.ts` |
  | SOS 1, 2 cho GVCN | hạn Chọn bước, lớp | `cases/sos.ts` `notifyTeachers` |
  | Meeting đã có kết quả | tên HV, trích kết quả | nơi gửi `hop_kq` |
  | Đề nghị hạn mới | hạn cũ → hạn mới | `worklist/deNghiHan.ts` |
  | Báo cáo PH còn thiếu (chỉ Admin chi nhánh nhận) | mã lớp đã có trong thân tin, đưa lên câu | `classes/theoDoiBcPh.ts` |
- Tin nhiều HV: hai tên rồi "và n HV" (đúng ba HV thì ghi cả ba), bấm cả dòng để trải từng HV kèm nội dung riêng, mỗi HV bấm được như nay.
- Rê vào dòng vẫn ra họ tên đủ và ngày giờ. Đã xem thì không còn nút ✓. Tin đánh dấu: cờ đứng chỗ chấm chưa đọc.
- Giờ tin trong tuần viết ngắn "T4 17:10", "CN 17:20". Giữ dòng mời bật thông báo đẩy, góc màn tối đa ba tin rồi "+n tin nữa".
- Tên loại việc lấy từ `NHAN_LOAI_VIEC`, không đặt tên mới.

## 2. Hết dồn nhiều lần vào một tin lúc gửi
| Tin | Nay | Sau |
|---|---|---|
| HV vắng Test (`keHoach/tinVang.ts`) | một tin mỗi lớp mỗi tuần, ai vắng thêm thì vào tin cũ | mỗi lần ghi vắng một tin |
| Case SOS mới (`case-mt:`, `cases/sos.ts`) | một tin mỗi lớp mỗi MT, HV vào sau nhập vào | mỗi lần chốt điểm một tin |
| Chuyển lớp (`tinLuotChuyen.ts`) | lượt sau nhập vào tin chưa đọc về cùng việc (`tinCuSql`); một lớp một tin mỗi ngày (`lenhChuyen.ts`) | mỗi lượt một tin |
| Cảm xúc (`binhLuan.ts`) | một tin mỗi bình luận, đổi tên và số | mỗi người một tin; bỏ cảm xúc thì gỡ tin của người đó |
| Sửa việc đã xong (`baoSuaXong`) | gom 30 phút | **giữ**: ô tự lưu từng lần gõ, tách ra thì một lần sửa thành nhiều tin giống nhau |

Phiên code liệt kê đủ mọi khoá tin có thể nhận thêm HV, thêm lần (grep `dedupKey`, `LAM_MOI`, `MOI_LAI`), ghi bảng vào bàn giao, chỗ nào ngoài bảng trên thì nhắn PTA.

Giữ nguyên: dựng lại trang không sinh tin trùng; Hoàn tác, Huỷ gỡ đúng tin hoặc đúng HV của lần đó; tin đã đọc không bật lại.

## 3. Một lần bấm cho nhiều HV
**Một lần bấm là một tin (N631).** Gặp hằng ngày nhất là ghi vi phạm cả lớp (máy chủ nay đã gửi một tin mỗi lớp mỗi lần lưu, `yThuc/nhacNho.ts`), rồi mới tới chuyển lớp, vắng Test. Dòng ghi hai tên rồi "và n HV", bấm mở ra đủ từng HV.

## 3b. Xem được đủ tin cũ (N638, giao thêm 02/01 tối)
Nay `thongBaoCua` cắt `THONG_BAO_TOI_DA` = 200, xếp chưa đọc trước. Bản chép: 31 người vượt 200 tin, 5 người mất 392 tin còn trong 14 ngày; một người nhận nhiều nhất 380 tin trong 14 ngày, sau N629 còn nhiều hơn.

1. Mở chuông: **8 tin mới nhất** (`SO_DONG_GON`), xếp theo giờ, không xếp chưa đọc lên đầu. Ba tab như nhau. Chỉ tải phần đang hiện cùng các số đếm nếu như vậy nhẹ hơn.
2. Nút chữ **"Xem thêm"** thay "Xem tất cả", cùng chỗ, cùng kiểu: hộp cao hết màn, hiện **đủ tin 7 ngày gần nhất**. Cuối danh sách vẫn là "Xem thêm", mỗi lần nối thêm **7 ngày**, tính từ tin cũ kế tiếp nên bấm là luôn có tin mới hiện ra; 8 tin đầu đã phủ quá 7 ngày thì lần bấm đầu cũng tính như vậy. Hết tin thì nút mất. Đang tải: nút mờ; lỗi: "Thử lại" tại chỗ, tin đang thấy còn nguyên.
3. Không cắt lặng: một tuần quá nhiều tin thì chia trang, nhưng nút phải còn để xem tiếp. Mốc trang theo giờ và id, tin mới đến lúc đang xem không làm lặp hay sót.
4. Bỏ dòng "+n tin cũ" nếu không đếm được đúng; không hiện số sai.
5. "Đã xem hết" đánh dấu mọi tin chưa đọc của tab, kể cả tin chưa tải ra; Hoàn tác trả lại đúng các tin đó. Số ở nút chuông giữ như nay (N235). Số ở tab Đang theo dõi phải đếm đủ, không theo phần đã tải.
6. Lượt đọc thêm `CAN_LAM_DA_DOC_THEM` sinh ra vì trần 200: còn cần thì giữ, không cần thì bỏ kèm lý do. Tin đang cố ý ẩn (thẻ duyệt đã xong, họp đã bỏ, HV nghỉ học) giữ nguyên.
7. Khung, chữ, cách xếp giữ đúng mẫu ① `thiet-ke/v82/chuong.html`; chỉ đổi nút "Xem tất cả" thành "Xem thêm" và có nó ở cuối danh sách.

Kiểm: người có 1.300 tin bấm tới tin đầu tiên, đủ số và không trùng; ít hơn 8 tin; 8 tin đầu trải quá 7 ngày; khoảng trống dài hơn 7 ngày; tin mới đến giữa hai lần bấm; tin cùng giờ ở ranh trang; người không có tin; Góc nhìn khác vai gốc. Đo số câu, dung lượng, thời gian `/notifications` trước và sau với người nhiều tin nhất. Ảnh: lúc vừa mở, sau lần bấm đầu, cuối danh sách sau lần bấm hai.

## Kiểm
- Phép kiểm đỏ trước cho mỗi dòng ở mục 2: hai lần cách nhau ra hai tin, Hoàn tác lần sau không đụng tin lần trước. Đẩy ra điện thoại không tăng số tin cho cùng một lần bấm.
- Nhiều tin hơn nên đo lại câu đọc `/notifications` và số dòng bảng `notifications`; trần ở `tocDoDuong.ts` giữ nguyên.
- Sửa phép kiểm đang đòi gộp: `prDot23a`, `prDot23b`, `prDot25b`, `prChuongV2` và các tệp có `gopTin`, `cl-luot`. Hướng dẫn và Manual có câu nói tin gộp thì sửa theo.
- Ảnh trước và sau: hộp chuông gọn, Xem tất cả, Đang theo dõi, góc màn nhiều tin; vai GVCN, TVV, Head, BPXL.
- Mất dữ liệu, hoàn tác: thử trên bản chép (K22). So ảnh với mẫu ①, mỗi vai một cặp.
- Tốc độ + compute: số câu, số request của `/notifications`, lượt gửi tin trước và sau; không thêm câu cho mỗi HV.
- Mô tả PR có bảng K19 (đụng chuông). `npm run check` đầy đủ một lượt.
