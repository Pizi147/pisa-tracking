# Đợt 92 · Chuông: mỗi lần một tin, xếp theo giờ, không gộp (N629)

02/01/2027. Một phiên code, một PR. Không đổi ai nhận tin gì, không đổi khung hộp chuông (v64), không thêm request. Không đụng tệp của Đợt 91. Giao khi Đợt 90 đã vào main. Model: Opus bản mới nhất · high (phương án B: Sonnet bản mới nhất · high).

**Luật mới:** một lần có người làm gì là một tin, đứng đúng giờ của nó. Lần sau không nhập vào tin lần trước. Thay "Gộp một dòng" của N397 và phần "gộp người" của N393.

## 1. Hết gộp lúc hiện
`gopTin(ds, gop)` (`cauTin.ts`) nay gom tin để biết cùng loại cùng ngày. Đường "mỗi tin một dòng" đã có sẵn ở tab Đã đánh dấu (`gop = false`). Ba nơi gọi còn lại dùng đường đó: danh sách và số đếm Đang theo dõi (`HopChuong.tsx`), tin góc màn (`NhacViec.tsx`). Không còn ai gọi `true` thì bỏ tham số và câu viết cho dòng nhiều tin. Tin cũ cũng tách ra ngay, không cần migrate. Cột `gop` để yên.
- Câu của dòng phải đủ ai, làm gì, HV nào, lớp nào: "[GV] đã trao đổi với PH của [HV] · MB FT 101 · 17:20". Rà câu của mọi loại trong `cauDong` khi chỉ có một tin; loại nào đang ghi "1 HV" thì ghi tên.
- Số trên chuông vẫn đếm dòng, nên sẽ lớn hơn trước. Hộp gọn vẫn 6 dòng, góc màn vẫn giữ trần đang có.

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
**Chờ chủ SP chọn.** PTA khuyên: một lần bấm là một tin, ghi tên HV ngay trên dòng ("[BPXL] chuyển [HV 1], [HV 2], [HV 3] và 2 HV sang MB FT 102"), bấm mở ra đủ từng HV. Phương án kia: mỗi HV một tin.

## Kiểm
- Phép kiểm đỏ trước cho mỗi dòng ở mục 2: hai lần cách nhau ra hai tin, Hoàn tác lần sau không đụng tin lần trước. Đẩy ra điện thoại không tăng số tin cho cùng một lần bấm.
- Nhiều tin hơn nên đo lại câu đọc `/notifications` và số dòng bảng `notifications`; trần ở `tocDoDuong.ts` giữ nguyên.
- Sửa phép kiểm đang đòi gộp: `prDot23a`, `prDot23b`, `prDot25b`, `prChuongV2` và các tệp có `gopTin`, `cl-luot`. Hướng dẫn và Manual có câu nói tin gộp thì sửa theo.
- Ảnh trước và sau: hộp chuông gọn, Xem tất cả, Đang theo dõi, góc màn nhiều tin; vai GVCN, TVV, Head, BPXL.
- Mô tả PR có bảng K19 (đụng chuông). `npm run check` đầy đủ một lượt.
