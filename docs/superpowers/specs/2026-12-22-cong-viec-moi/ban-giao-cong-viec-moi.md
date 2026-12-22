# Bàn giao đợt Công việc mới (session code)

Nhánh `claude/cong-viec-moi-9d6bd3`, nền `cdab8b36e`. Chạy một tệp phép kiểm: `npm run build:server`, rồi `PISA_CHI_TEP=prCongViecMoi node dist-server/server/src/tests/run.js`.

## Tiến độ

- [x] Việc 1 · `DESIGN.md` Luật V6, `chiaMucHan`, `cachTuan`, `cotSau`, phép kiểm CVM-1..3.
- [x] Việc 2 · Mọi việc (`chiaMoiViec`, `chiaTuanXong`, `chiaTab`; bỏ `tabMacDinh`), phép kiểm CVM-4..6
- [x] Việc 3 · `CotMuc` (Lưu trữ, Khẩn cấp, Yêu cầu của tôi là mục của cột)
- [x] Việc 4 · lưới ba cột, hàng lọc gọn khi mở việc
- [x] Việc 5 · Đang theo dõi (chia theo hạn, ô tìm · Đã giao · Mọi lớp, lọc theo ô chi nhánh), Chờ duyệt. CVM-7..9; 47 tệp phép kiểm liên quan đạt
- [x] Việc 6 · trạng thái, hướng dẫn, `khop-khac.md`
- [x] Máy kiểm (44 phải sửa · 21 nên xem: chỗ cũ hoặc báo nhầm), unslop, ponytail-review, 17 ảnh cặp
- [x] Bấm thử 14 tình huống × 6 vai (một lượt). Sửa bốn lỗi, tự bấm lại đúng ca đó: đạt (CVM-13, CVM-14)
- [x] N349 số vàng (`mauMuc` ở `tongQuan.ts`, `DaiNhom.gan`, `demHop.ganHan`), CVM-10..12
- [x] Danh sách gọn khi mở khung việc (N352, chủ SP 22/12): `tenGon` (`congViecNhe.ts`), `TenGon.tsx`, CSS `.co-pn .ten-gon`; CVM-15, CVM-16. Đổi bằng CSS, không vẽ lại, không gọi máy chủ. HV trùng tên gọn trong cùng lớp: 28 / 961 lượt, xem đủ tên khi rê chuột
- [ ] Gộp main, check, PR

## Quyết định (ghi vào mô tả PR)

- `BangNhom.tsx` còn dùng ở `students/LuuTruPage.tsx` (Lưu trữ): kế hoạch bảo xoá mà quên chỗ này.
- Khung việc: từ 1440 là 800, nhỏ hơn là 768 (kế hoạch ghi hai cách, theo mockup).
- Việc quá ngày mà máy chủ không tính quá hạn → mục Hôm nay (không mất dòng).
- "Sau đó" bản Anh dùng chung với tờ hướng dẫn: đổi "Then" → "After that", hợp cả hai chỗ.
- Ô chi nhánh lọc cả Đang theo dõi, danh sách và số đếm: chủ SP đã chốt (N344).
- N349: một hàm `mauMuc` cho cột mục và đầu mục. `badgeTab.ganHan` bỏ dòng Admin theo dõi báo cáo như `demDongViec` (N234).
- Mọi việc: dòng tự ghi tên mục (đề mục là khoảng hạn); lọc Tất cả = việc đang làm theo hạn, rồi một mục Đã hoàn thành; hết việc ở đây ghi "Không còn việc đang mở".
- PA đang chạy không vào Mọi việc (không phải việc, không vào số); mockup vẽ một dòng ở "Sau đó" thì bỏ.
- `BangNhom` ở Lưu trữ: giữ hàng nhóm nguyên hình, chuyển phần còn dùng sang chỗ của Lưu trữ.
- Admin kiêm TVV: nhóm thường nào có việc thì thêm vào cột (`tabCuaAdmin`), để các mục cộng lại bằng Mọi việc. Admin khác không đổi.
- Duyệt: chặn bấm lặp theo từng dòng, không chặn cả bảng.
- Số ở "Mọi việc" không đỏ (theo mockup); đỏ ở Khẩn cấp và từng nhóm. Mục Quá hạn ghi đúng số "n quá hạn" của đầu trang.
- Mục xong cuối còn trang sau ghi "n+". Tìm không thấy: đầu trang ghi "Khớp: n việc đang làm".
- Việc theo dõi báo cáo đã qua hạn mà máy chủ không tính quá hạn: nằm ở Hôm nay, ngày vẫn đỏ (không đổi cách tính hạn).
- Đang theo dõi: việc không gắn chi nhánh hiện ở mọi lựa chọn; việc không gắn HV thì tên việc nằm ở cột HV. (N344).
- Ô tìm giãn tới 300 theo mockup v54 (thay 200 cố định của Q6 18/12).
- Hướng dẫn: chỉ câu "Lọc việc" chỉ sang cột bên trái; chữ "tab" ở các câu khác giữ, vì "mục" đã là tên phần con.
- Phép kiểm cũ viết lại theo N337 / N338: Dot9-1, PR39 ⑦, G5-04, N274, RA05-5.
