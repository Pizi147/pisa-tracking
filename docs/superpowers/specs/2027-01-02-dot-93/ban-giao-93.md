# Bàn giao Đợt 93 (N632, N635)

Nhánh `claude/dot-93-dich-binh-luan`. **CÓ migrate**: một cột `viec_binh_luan.ban_cu`, và xoá bộ nhớ dịch cũ (`ban_dich`, vì bản nhớ cũ có thể còn tên HV chưa che). Không đổi quyền xem.

## Đã làm
1. **Máy chủ dịch** (`server/src/dich/dich.ts`): thêm Kết quả, Mô tả, Mô tả việc chính của mọi loại việc (kể cả giao tay), lần trao đổi với PH cũ, bước Tuyến, Phối hợp, biên bản họp vi phạm, chuyển lớp, lần theo dõi, mốc và câu kết của Case. Mỗi nguồn đọc chữ qua cổng đọc sẵn có; trình duyệt chỉ gửi loại và số dòng. Che tên mọi HV liên quan (HV của việc, của lớp; việc không gắn HV hay lớp thì các lớp người hỏi xem được), kể cả bình luận.
2. **Nút Dịch trên web:** mọi panel việc qua `KhoiGiaoViec.tsx`, thêm Trao đổi với PH nhiều HV, Xử lý vi phạm đã xong, Lịch sử vi phạm, Tuyến, bảng Phối hợp, Case.
3. **Sửa bình luận** (`BinhLuanViec.tsx`): Huỷ · Lưu, Ctrl + Enter, Esc; rời ô không lưu, không mất chữ, nhiều ô mở cùng lúc; Huỷ và Lưu đều có Hoàn tác; hai nơi cùng sửa thì báo và giữ chữ. "đã sửa" bấm ra các lần sửa (`soDong.ts`), chỉ tải lúc bấm.

## Khác kế hoạch
- Thêm vài nguồn ngoài bảng (chuyển lớp, mốc, lần theo dõi, câu kết của Case): tìm thấy khi rà `<ChuNhe`.
- Báo "vừa sửa ở nơi khác" rồi bấm Lưu lần nữa là lưu đè; bản kia nằm trong các lần sửa.
- Nháp sửa dở dùng đúng cách giữ của ô bình luận mới.

## Chưa có nút Dịch
- Câu trả lời của GVCN ở `PanelTraLai.tsx`, `ClassYThucCard.tsx`, `TinhHinh.tsx` (gồm kết quả báo PH ở đây), `NganTongKet.tsx`; dòng rút gọn Lịch sử Case; chữ trong `HaiBan`; dòng rút gọn Kết quả từng HV ở Trao đổi với PH nhiều HV (mở HV ra thì có nút).
- Lý do trong Yêu cầu chờ duyệt: kế hoạch bảo không làm.

## Chỗ còn nghi
- Lịch sử vi phạm dịch theo quyền xem HV: GV lớp cũ xem HV đã chuyển có thể bấm Dịch mà bị từ chối.
- `dichLo` (xuất Báo cáo PH) giữ cách che tên cũ, không thuộc đợt này.
- **Đợt 96 chung tệp:** gộp thử thì đụng ở `shared/i18n/en.ts` và `KhoiGiaoViec.tsx` (`OMoTa`, `OMoTaChinh`). Ai gộp sau thì giữ `dich` / `dichO` của 93 trong ô của 96.

## Kiểm
- `prDot93` (D93-1 … D93-14), đỏ trước với mã cũ. Liên quan: prDich, prDichLan, prEn, prDot14, prDot90b, prDot92, prN187, prN194, prN197, prN244 đạt.
- Bấm máy 16 / 16: rời ô, hai ô cùng lúc, tải lại trang, Huỷ + Hoàn tác, Esc, hai nơi cùng sửa, Ctrl + Enter, Hoàn tác lưu, hộp các lần sửa bằng chuột và bàn phím.
- Migrate hai lần trên bản chép `len-ban-270101.sqlite`: 151 bình luận giữ nguyên từng chữ, lần hai không đổi gì.
- Máy kiểm giao diện: 22 "phải sửa", đều có từ trước hoặc báo nhầm (viền bàn phím nằm ở `index.css`; dấu ⚠ cũ).

## Tốc độ + compute
Mở panel: không thêm request. Một lần bấm Dịch (chưa có trong bộ nhớ): việc 35 câu, giao tay 27, bước Tuyến 31, bình luận 17; xem các lần sửa 7. Thêm 6 HV vào lớp: số câu không đổi. Trần ở `TRAN_DICH` (`tocDoDuong.ts`).

## Để bấm thử cuối
- GV dùng giao diện tiếng Anh: việc giao tay, Trao đổi với PH, meeting, Phối hợp, Case; bấm Translate ở Mô tả, Kết quả, bình luận; sửa chữ xong thì bản dịch cũ mất.
- Sửa bình luận có ảnh dán và có "@" người mới: Huỷ thì ảnh gỡ, Lưu thì người được nhắc có chuông. Chưa bấm tay hai ca này.
- Đóng panel giữa lúc sửa dở, mở lại; sửa cùng một bình luận ở hai cửa sổ.
- Dịch thật (OpenAI): phép kiểm chỉ dùng bản dịch giả.
