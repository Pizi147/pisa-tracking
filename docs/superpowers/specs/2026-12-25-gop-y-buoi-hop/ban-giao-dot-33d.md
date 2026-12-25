# Bàn giao · Đợt 33d: GV tìm thấy bài MT0 của HV đã sang lớp mới (N475)

Nhánh `claude/dot-33d-tim-bai-mt0`. Không migrate, không đổi bố cục.

## Đã làm
- **Dòng mục Speaking:** còn một HV chờ thì hiện tên HV, từ hai HV giữ "n HV" (rê chuột thấy đủ tên). Bài MT0 ghi **MT0** trước mã tuần. Mọi HV của dòng nay cùng một lớp khác thì thêm "nay ở {lớp}"; khác lớp nhau thì chỉ ghi khi rê chuột.
- **Panel Chấm Speaking:** "nay ở {lớp}" dưới tên HV; đầu panel ghi MT0. Mở panel, danh sách hẹp lại vẫn giữ MT0, mã tuần và "nay ở".
- **Ô tìm đầu trang:** gõ tên HV, lớp cũ, lớp mới hay "mt0" ra đúng dòng Speaking. Ô tìm trong mục khớp cùng luật; hai ô cùng có chữ thì phải khớp cả hai. Mục Mock Test cũng tìm được theo lớp mới.
- **Ô "Mọi lớp":** có thêm lớp của bài và lớp HV đang học; chọn lớp nào thì mục Speaking chỉ còn dòng của lớp đó. `lop=` từ hồ sơ lớp dùng chung luật.
- **Máy chủ:** lớp đang học là một cột trong câu đọc bài sẵn có (`LOP_NAY_SQL`, `permissions.ts`), không thêm câu nào.
- **Phép kiểm:** `prDot33d.tests.ts`, 33D-1 đến 33D-13. Chạy lẻ: `npm run build:server`, rồi `PISA_CHI_TEP=prDot33d node dist-server/server/src/tests/run.js`.

## [XM]
PTA trả lời 25/12: đồng ý 1, 4, 5; 2 và 3 giữ như hiện nay, vào Việc để sau.

1. Kế hoạch ghi "một câu theo lô" cho lớp đang học; đã làm thành cột trong câu sẵn có, vì thêm một câu thì vượt trần bốn phép đo tốc độ. Kết quả như nhau.
2. Đang tìm hoặc lọc, đầu trang ghi "Khớp: 0 việc đang làm" dù mục Speaking còn dòng: số này không đếm mục Speaking. Có từ trước, giữ vì kế hoạch bảo không đổi số việc.
3. Gõ "MT0" ở ô đầu trang không ra dòng Mock Test (L R W); kế hoạch chỉ nói Speaking.
4. Một lớp vừa có MT0 vừa có MT khác còn chờ: dòng không ghi MT0, chỉ mã tuần.
5. HV đang học hai lớp khác lớp của bài: "nay ở" ghi lớp tạo sau. HV còn học ở lớp của bài thì không ghi.

## Để bấm thử cuối
1. GV Speaking, Công việc: dòng của lớp thường đã kết thúc ghi MT0, mã tuần, "nay ở {lớp mới}"; dòng một HV ghi tên.
2. Gõ tên một HV, rồi mã lớp cũ, rồi mã lớp mới ở ô đầu trang: mỗi lần ra đúng dòng; xoá chữ thì đủ dòng lại.
3. Ô "Mọi lớp": chọn lớp mới, mục Speaking còn đúng dòng; chọn lớp không có bài Speaking thì mục ẩn; bỏ chọn thì đủ dòng.
4. Mở dòng bốn HV: dưới từng tên có "nay ở …". Nhập điểm S cho một HV: dòng còn ba HV; Hoàn tác thì về bốn.
5. Mở "Speaking CN khác" khi đang có chữ tìm: danh sách lọc theo chữ đó.
6. Từ hồ sơ lớp mới, bấm sang Công việc của lớp: thấy bài MT0 còn ở lớp cũ.
7. GV L R W: gõ mã lớp mới ra dòng Mock Test của lớp cũ.
8. Head, Quản trị xem Công việc của GV Speaking: thấy như GV.
