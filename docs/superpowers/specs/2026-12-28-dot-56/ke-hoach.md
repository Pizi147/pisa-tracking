# Đợt 56 · Báo cáo PH tháng theo GV dạy TỪNG HV nhiều tuần hơn (N529)

Trạng thái: **đang code từ 28/12 tối (N530)**. Một phiên, một PR. Opus bản mới nhất · high (phương án B: Sonnet bản mới nhất · high).

## Lời chủ SP (28/12)
"Tôi đã bảo là HV nếu GV dạy HV nào nhiều hơn thì mặc định trong tháng đấy sẽ phải có trách nhiệm viết báo cáo cho HV đấy mà? Tại sao vẫn không tự động chuyển?"

## Vì sao web chưa tự chuyển (đã đọc mã, main `afb7ba33c`)
- N359 (23/12) được làm theo LỚP: `nguoiPhanDot` (`server/src/classes/baoCaoPh.ts`) chọn người dạy phần đó nhiều tuần nhất **của lớp**. Lớp đổi GV giữa tháng thì đã tự chuyển đúng.
- HV đổi LỚP giữa tháng thì không: `emTrongDot` chỉ xếp HV vào lớp đang học ở ngày hạn (đợt còn mở: hôm nay), nên cả báo cáo thuộc GV lớp mới, dù GV lớp cũ dạy HV đó ba tuần và GV mới một tuần. Không chỗ nào đếm số tuần theo từng HV.
- Ước lượng trên bản chép 25/12 (chỉ đọc; HV đang ở lớp có báo cáo tháng, chỉ đếm tuần ở lớp có báo cáo tháng): tháng 11 có 13 HV, 56 phần sai người; tháng 12 có 16 HV, 81 phần.

## Luật (N529)
1. Đợt THÁNG: mỗi ô (phần × HV) thuộc GV dạy phần đó cho **chính HV đó** nhiều tuần nhất trong tháng, cộng qua mọi lớp HV học trong tháng. Phần Chung = GVCN.
2. Bằng nhau thì GV mới (N359). Hai GV dạy cùng lúc cả tháng ở một lớp thì vẫn cả hai như nay.
3. Đếm tuần như nay: tuần thuộc tháng theo thứ Năm, tuần tính cho lớp và người giữ vào thứ Hai.
4. Head, GĐCN, Admin, Quản trị đổi người (cột hoặc riêng HV) vẫn thắng luật tự động. Đổi riêng từng HV như nay (chủ SP nhắc lại 28/12). Dòng đổi lưu theo lớp (`bao_cao_ph_nguoi`), nên HV đã đổi tay ở lớp cũ rồi sang lớp mới trong cùng tháng: người đã chọn tay phải theo HV, không rơi về luật tự động; thêm phép kiểm cho ca này.
5. GV đã nghỉ, hết vai không được chọn; không còn ai thì về người của lớp đang học như nay.
6. Đợt Progress, Final, đợt thêm giữ như nay.
7. **(N531, chủ SP 28/12 tối)** HV có tuần FT đầu tiên trong tháng và cộng mọi lớp FT chỉ được 1 tuần: mặc định "Không báo cáo", dùng trạng thái và nút Khôi phục đang có; lựa chọn tay thắng. Từ 2 tuần thì viết. Ô đã có chữ thì giữ.

PTA hiểu thêm, chủ SP đã đồng ý 28/12 (N532): tuần HV học lớp thường (không có báo cáo tháng) không tính, vì GV lớp thường viết báo cáo Progress, Final · áp cho đợt tháng đang mở và các đợt sau; đợt đã qua hạn giữ người cũ, không dồn việc quá hạn sang người khác · chữ GV mới đã gõ thì giữ nguyên, người viết mới sửa tiếp trên đó.

## Việc
1. **Phép đỏ trước** (`server/src/tests/`): HV học lớp A ba tuần, lớp B một tuần, cả hai FT → ô của HV về GV lớp A; bằng nhau → GV lớp B; GV hai lớp là một người → không đổi; phần Chung theo GVCN; HV từ lớp thường lên FT 2 tuần → GV lớp FT; lên FT 1 tuần → miễn (N531), Khôi phục thì phải viết; Head đổi riêng HV thắng; GV cũ nghỉ → GV lớp B; đợt đã qua hạn không đổi.
2. **Một hàm chọn người theo HV**, đặt ở `nguoiVietDot` / `nguoiVietO`: thứ tự đổi riêng HV → đổi của cột → **luật theo HV** → luật của lớp. Chỉ tính cho HV có ghi danh khác trong tháng của đợt; HV khác dùng luật lớp như nay. Mọi nơi đã đi qua `nguoiVietO` (đầu cột, Công việc, quyền viết, Theo dõi, Phân tích GV, tên GV in trên báo cáo): không viết hàm thứ hai. `gvLuc` ở `xuatBaoCaoPh.ts:140` đang gọi thẳng `nguoiPhanDot`, phải sửa theo HV.
3. **Việc và quyền của GV lớp cũ:** GV lớp A không có phân công ở lớp B. Dùng lại đường "được đổi sang viết riêng một HV" của Đợt 32b (`duocDoi`, `docNguoiVietCua`, `gvCuBc`, `capNguoiDot`): thấy việc ở Công việc, mở đúng panel, chỉ viết đúng HV và phần của mình, không thấy cả lớp B. GV lớp B thôi có việc ở ô đó.
4. **Tên hiện đúng:** ô của HV đó ghi tên GV lớp A như ô đã đổi riêng (mẫu có sẵn của 32b, 42d); đầu cột vẫn là người của lớp. Không vẽ màn mới. Panel báo đủ như ô đổi riêng, thêm mã lớp cũ nếu mẫu có sẵn cho phép.
5. **Chuông:** HV chuyển lớp làm người viết đổi thì không bắn tin riêng; việc tự hiện ở Công việc của người viết. Có tin sẵn khi người đổi tay như N463 thì giữ.
6. **Hướng dẫn trong web** (`shared/huongDan/gv.ts`, `ql.ts`) và bản Anh: sửa câu nói về người viết báo cáo tháng.
7. **Bản chép:** chạy trên bản chép của `mig.sqlite`, liệt kê (không tên HV) số ô đổi người ở đợt tháng 12, so với ước lượng ở trên; kiểm ngẫu nhiên năm HV bằng tay.

## Tốc độ + compute
Đọc thêm tối đa một câu cho cả lô: ghi danh trong tháng của HV đang ở các lớp liên quan, và lớp mà HV cũ của GV đang học. Công việc của GVCN đang đúng trần lượt đọc (D19-2d): gộp vào câu ghi danh sẵn có. Ghi số câu trước / sau của `/my-work`, tab Báo cáo, Tiến độ báo cáo.

## Không làm
Không đổi hạn, không đổi đợt, không migrate, không đụng nút Không báo cáo.

## Câu hỏi logic phải trả lời trong mô tả PR
Quyền đọc và viết của GV lớp cũ · HV chuyển lớp rồi Hoàn tác chuyển lớp thì người viết trở lại · chuyển lần hai trong tháng · chuyển ngay sau khi GV cũ đã viết xong (bản viết giữ, không mở lại việc) · Phân tích GV đếm trễ cho đúng người.
