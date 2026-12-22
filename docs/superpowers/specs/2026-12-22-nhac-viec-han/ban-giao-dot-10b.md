# Bàn giao Đợt 10, phiên B (`claude/dot-10b-diem-vi-pham-lich-mt-56fea9`)

Đọc tệp này trước khi làm tiếp. Kế hoạch: `ke-hoach-dot-10.md`, phiên B = Việc 9, 7, 8, 4, 10, 11 (đúng thứ tự). Mỗi Việc một commit, phép kiểm ở `server/src/tests/prDot10b.tests.ts`.
Chạy riêng cho nhanh: `PISA_NHOM=2/4 PISA_CHI_TEP=prDot10b node dist-server/server/src/tests/run.js` (sau `npm run build:server`).

| Việc | Trạng thái | Ghi chú |
|---|---|---|
| 9 · tên mức vi phạm (N346) | xong | `bacNgan` = dữ liệu, `bacDu` = chỗ hiện (dấu cách không ngắt). Thẻ duyệt: máy chủ đổi tên, web không đổi chữ người gõ. Bỏ bảng "tên đầy đủ" ở thang (nay một tên). Chưa đo bề ngang trên màn: làm lúc bấm thử. |
| 7 · "Đã huỷ" (N342) | xong | Mọi "Không dự thi" thành "Đã huỷ", rê chuột "Đã huỷ · không thi", dáng ô `huy`, vẫn bấm được. Mục ⋯ và câu báo là "Khôi phục" / "Đã khôi phục L". Nhật ký giữ `Dấu "-"`. Sửa chữ mong đợi ở 7 tệp phép kiểm cũ, không nới điều kiện. |
| 8 · panel ⋯ ở Học viên & Lớp | xong | Hook `useThaoTacDongHocVien` lên TRANG (`StudentsPage`), không chỉ lên bảng: HV cuối cùng của bộ lọc rời đi thì bảng cũng mất. Mỗi dòng truyền lớp + quyền qua `mucCua(d, lop)`; panel nhớ mã lớp lúc bấm. Còn chip Ý thức của dòng (`OYThuc`) tự vẽ panel Xác nhận xử lý, cùng kiểu lỗi, ngoài kế hoạch: đưa vào Việc để sau. |
- **Việc 4 (N324) xong.** `quyenBc.vietHo` thêm Admin chi nhánh, tách cờ `qlViec` (Head / GĐCN / Quản trị) cho người nhận ghi đè và sửa người theo dõi. `quyenGhiMiniTest` thêm Admin; hồ sơ HV trả `nhapTaiCho` để Admin ghi / sửa Mini Test ở ô tại chỗ (không qua Kết quả PA, không mở quyền PA). Panel Theo dõi Báo cáo PH: bấm ô đổi thân sang `PanelVietBc`, "‹ {lớp}" về đúng ô. Hướng dẫn Admin bỏ ba câu "của Head". Phép kiểm `Dot10-4` … `4d`. Sửa phép kiểm cũ: `prBaoCaoPh` BC-5 và quyền đặt nhanh (N324); `prDl` DL-2 chụp lại vì chữ "Đã huỷ" (N342, đã thử đổi chữ về cũ = đúng băm cũ).
