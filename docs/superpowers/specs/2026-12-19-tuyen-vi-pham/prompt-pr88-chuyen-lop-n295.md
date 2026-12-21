# PR-88 · Chuyển lớp: báo trước khi lưu đè, gộp tin, GVCN mới xem hồ sơ (N295 ㉔–㉗)

**Model:** Opus 5.5 · high (B: Sonnet 5.5 · high). **Mở:** worktree mới từ `origin/main`. **Bấm thử:** ① ĐỦ (đụng quyền + chuông). **Migrate:** dự kiến không; cần thì dừng, hỏi PTA.
**Luật:** N295, N291, N286, N143, N73, N61 (`grep -n "^| N295 " D:/Github/Pisa-tracking/plan.md`, bản ở gốc mới hơn main). K3, K5, K11, K13, K17–K20, K22.
**Đọc:** mô tả #3221 (PR-84) · `server/src/classes/{lenhChuyen,quyenChuyenLop,hoanTacChuyenNgay,banGiao}.ts` · `web/src/modules/classes/chuyenLopChung.tsx` và panel chuyển lớp một HV / nhiều HV.

## Làm
1. **㉔ Báo trước khi lưu.** Mở panel rồi người khác đã lưu, hoặc HV đã sang lớp khác: máy chủ trả 409, panel báo ai đổi gì, giữ nguyên chữ đang nhập, cho "Tải lại" hoặc "Lưu đè". HV không còn ở lớp nguồn thì không cho lưu đè. Panel nhiều HV: chỉ dừng HV bị trùng, nói rõ tên. Dùng lại mốc `updated_at` / `sua_luc` sẵn có.
2. **Kèm ㉔:** người sau lưu không được tự bật lại Bàn giao đã tắt (#3221 ý ②).
3. **㉕ Gộp tin.** Một lượt chuyển nhiều HV: mỗi người nhận MỘT tin, có tên HV hoặc "n HV". Hoàn tác cả lượt gỡ tin; Hoàn tác một HV thì tin còn đúng số HV. Việc sinh ra cho từng HV giữ nguyên.
4. **㉖ GVCN lớp mới xem hồ sơ HV** từ lúc chốt chuyển tới lúc HV sang lớp: chỉ ĐỌC, chỉ GVCN của lớp đích, chỉ khi lệnh còn chờ. Huỷ / đổi lớp đích là mất quyền ngay. Không được ghi, không thấy thêm HV khác của lớp nguồn. Kiểm ở máy chủ, mọi đường API của hồ sơ; chạy `/security-review`.
5. **㉗ Bàn giao còn môn chưa ghi:** không chặn; tin cho GVCN mới ghi rõ môn thiếu.

## Không làm
Luật ai được chuyển lớp, ô Bàn giao (㉓ giữ 07/12), bố cục panel (PR-85 đổi `ChuyenLopPanel` sau), chuông báo PH (PR-87).

## Xong khi
Kế hoạch `ke-hoach-pr88.md` (≤ 80 dòng) nhắn PTA duyệt trước khi code · phép kiểm mới cho từng ý, thử trên bản chép `mig.sqlite` · số đo trước / sau của đường hồ sơ HV · bấm thử mọi vai (GVCN cũ, GVCN mới, GV khác, TVV, Admin, Head) + ảnh cả màn · check EXIT 0 đủ kiem-* (xin PTA suất) · PR mở, gửi PTA ảnh. Không merge, không deploy.

## Thêm 20/12 (N298 ⑥, chủ SP chốt)
- Panel chuyển nhiều HV: một ô chọn lớp đến cho cả lượt, đặt trên danh sách HV; chọn xong điền cho mọi HV, từng HV vẫn đổi được lớp riêng. HV đã đổi riêng thì chọn lại ô chung không ghi đè. Lớp không hợp với một HV (trùng lớp đang học…) thì báo ngay ở dòng HV đó, HV khác vẫn điền.
- Một HV: giữ như nay. Dùng ô chọn lớp sẵn có, không thêm nút.
- PR-C đang sửa `BanGiaoPanel.tsx`, `CuoiKhoaLop.tsx`, `KhungPanel.tsx`, `giaoViec.ts`: tránh sửa các tệp này; buộc phải sửa thì ghi ở kế hoạch.
