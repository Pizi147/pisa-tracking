# Bàn giao 35c · Hạn mới

Nhánh `claude/dot-35c-han-moi`. Làm Việc 6, 7, 8 của `ke-hoach.md` (N479). Chưa deploy, chưa chạm DB thật, chưa chạy trên bản chép dữ liệu thật (máy cloud không có).

## Đã làm

- **Chủ nhật tuần mở, tối thiểu 4 ngày** (không đủ thì ngày sinh + 4: mở thứ Năm thì hạn thứ Hai tuần sau, đúng bảng chủ SP đã chọn ở `cau-hoi-2.md` câu 1): Thêm PA, mọi bước GVCN của tuyến SOS, Trao đổi với PH (trừ vi phạm và nhắc nhở cũ).
- **Kết quả họp SOS:** Chủ nhật tuần sau tuần mở. Xếp lịch họp giữ Chủ nhật tuần mở.
- **Bàn giao:** Chủ nhật trước tuần vào, tối thiểu 3 ngày, mức tối thiểu thắng dù qua ngày vào lớp. Head duyệt chuyển lớp vẫn không cộng.
- **Mốc ngày lên bản:** khoá `dot35_han_moi_da_chay` ở `demo_config`, migrate ghi một lần. Việc sinh trước mốc đi công thức cũ, từng việc một. Chưa có khoá (mã chạy trước migrate) thì mọi việc giữ hạn cũ.
- **Việc chính SOS** hạn theo bước muộn nhất: tính cả bước đã xong và hạn người dùng sửa tay, không tính bước đã bỏ. Bỏ hay khôi phục một bước thì hạn việc chính đi theo ngay. Tuyến mở trước mốc giữ như cũ.
- **HV Tạm dừng rồi quay lại:** việc Trao đổi với PH lấy ngày muộn hơn giữa hạn đang có và Chủ nhật tính từ ngày quay lại.
- **Chữ và màn Quản trị:** Hướng dẫn, câu quy chế, gợi ý nhóm việc nói hạn mới, có bản tiếng Anh. Hạn mặc định và Case & SOS ẩn các ô ngày hết tác dụng, số cũ giữ trong dữ liệu vì việc cũ còn đọc.

## Chỗ luật chưa nói, đã chọn cách ít đổi nhất

| Tình huống | Đã chọn | Nếu sai thì |
|---|---|---|
| Hạn Thêm PA tính từ ngày nào | Sau mốc: ngày tạo Case (kế hoạch ghi). Trước mốc: ngày phát hiện, như cũ | Vài Case cũ lệch 1–3 ngày |
| Đặt lại hạn Thêm PA khi HV chuyển lớp | Là hạn mới sinh ngày chuyển, nên theo luật mới | Hạn sau chuyển lớp dài hơn vài ngày |
| Số ngày Quản trị tự đặt cho bước GVCN, Meeting | Không còn thắng từ mốc (PTA quyết 6) | |
| "Từ tuần" khi đổi GV, và hộp Chuyển lớp trên web | Cùng luật bàn giao tối thiểu 3 ngày | Hai nơi hiện hai hạn |
| Bước do máy bỏ | Coi như đã bỏ, trừ khi bỏ vì việc chính đóng | Việc chính lấy hạn của bước không ai làm |
| Tuyến không còn bước nào có hạn | Về cách tính cũ của việc chính | |
| Lượt đang "Đề nghị bỏ" | Hạn việc chính tạm theo các bước còn lại, trả lại thì về như trước | |
| HV Học tiếp | Hạn việc chính chưa sửa tay thì tự theo bước; đã sửa tay thì chỉ kéo khi dài hơn | |
| HV Học tiếp mà tuyến chỉ còn họp | Xếp lịch họp, Kết quả họp (sinh từ mốc) cũng tính lại từ ngày Học tiếp như các việc khác (N219 A4), Hoàn tác trả lại. Trước nay hai việc này không dời; để vậy thì việc chính đỏ ngay lúc HV quay lại | Hạn họp của HV Học tiếp dài hơn |
| Dời tuần Final sau khi đã ra lệnh chuyển lớp | Hạn bàn giao đang có muộn hơn thì giữ. **Khác kế hoạch:** kế hoạch bảo chép công thức 3 ngày vào câu SQL, nhưng làm vậy thì lệnh cũ đổi hạn và mỗi lần dời Final lại đẩy thêm 3 ngày | Dời Final sát ngày vào lớp không được thêm ngày |
| Mô tả Case, Xác nhận Case | Giữ hạn và chữ cũ (PTA quyết 7) | |

## Cần PTA để ý

1. **Họp vi phạm:** hạn Kết quả họp vi phạm vẫn đọc số ngày của bước Meeting ở Case & SOS. Vì số còn tác dụng nên dòng Meeting CX/GĐCN · HV có lại ô "Hạn Kết quả họp vi phạm (ngày)" (trống = 5 ngày); các bước khác vẫn ẩn ô số ngày. Số đang có chạy đúng như cũ.
2. **Công việc "Đang theo dõi"** không hiện hạn của việc chính, và sổ nghĩa vụ không có dòng việc chính (từ trước đã vậy). Phép kiểm so hạn việc chính ở panel, Công việc (hai đường) và Tuyến.
3. **Lên bản:** chạy migrate trước hay sau khi đẩy mã đều được. Việc sinh trong lúc chưa có khoá mang hạn cũ.

## Biết mà không sửa

- Đang chờ duyệt "Đề nghị bỏ" bước họp: hạn việc chính tạm dài thêm vài ngày (bước đó tạm dừng), duyệt hoặc từ chối xong thì về đúng.
- **Chỉ ở bộ demo** (ngày demo cố định): việc Trao đổi với PH ghi giờ sinh bằng giờ thật, nên cho HV Tạm dừng rồi quay lại thì hạn không dời. DB demo seed bằng mã cũ rồi mới migrate thì hạn Thêm PA nhảy tới cuối tháng 12: **seed lại demo trước khi bấm thử**. Bản chính không bị.
- Lưu lại lệnh chuyển lớp mà không đổi tuần: giữ hạn cũ.
- Việc Trao đổi với PH cũ được mở lại sau mốc: ngày sinh không ghi lại, nên HV Tạm dừng thì vẫn cộng kiểu cũ, lệch tối đa 2 ngày.
- "Việc đã xong" lọc việc TVV theo hạn gốc, chưa cộng khoảng Tạm dừng (hạn chế có sẵn).
- Tắt rồi bật lại ô "sinh việc TVV" của một bước: số ngày ẩn của bước về 5 (như trước). Chỉ việc sinh trước mốc còn đọc số này.

## Phép kiểm cũ đổi theo luật mới

- Đổi số ngày mong đợi: các phép về hạn Thêm PA, bước GVCN, Kết quả họp, Trao đổi với PH, bàn giao. Nhóm vi phạm không phép nào đổi.
- **TD4-a** (ảnh chụp Công việc): chụp lại 9 góc. Đã so từng trường với main ở 11 góc: cùng tập việc, chỉ hạn của bốn loại việc, thứ tự theo hạn và ba câu gợi ý khác.
- **D35c-7** kiểm hạn của ngày ra lệnh trên cả bảy ngày, rồi dời Final thêm lần nữa và thử với lệnh cũ.
- **DB2-1, RA20b-4, QN-8:** mốc đọc một lần mỗi kết nối, nên gọi trước một lần rồi mới đếm câu. Không nới trần nào.
- Bộ demo: `sos_cases.created_at` lấy ngày phát hiện, để hạn demo không trôi theo ngày chạy.

## Chạy trên bản chép dữ liệu thật (PTA)

1. Chép ra scratchpad, chụp hạn mọi việc đang mở, rồi chạy migrate hai lần. Lần hai không đổi gì.
2. So lại: không việc đang mở nào đổi hạn, sổ nghĩa vụ không đổi dòng nào.
3. Mở một SOS mới: bước GVCN Chủ nhật (≥ 4 ngày), Kết quả họp Chủ nhật tuần sau, việc chính bằng bước muộn nhất.

Trên bộ demo đã làm bước 1, 2: 260 đường đọc (Công việc, đã xong, theo dõi, Tổng quan của 35 người, hồ sơ HV, 28 tuyến) và 1096 dòng sổ nghĩa vụ, không dòng nào khác.

## Để bấm thử cuối

- GV: mở Case mới, ghi nguyên nhân. Hạn Thêm PA là Chủ nhật, giống nhau ở Công việc, panel Case, hồ sơ HV.
- GVCN: tuyến SOS mới. Bước GVCN và việc chính có hạn đúng; bỏ bước Meeting thì hạn việc chính về bước còn lại, Hoàn tác thì trở lại.
- TVV: việc Trao đổi với PH của tuyến SOS mới. Cho HV Tạm dừng một tuần rồi quay lại: hạn là Chủ nhật, không sớm hơn hạn cũ (thử trên bản chép thật, không thử trên demo).
- Head: ra lệnh chuyển lớp vào thứ Sáu, vào lớp tuần sau. Hạn bàn giao là thứ Hai, hộp Chuyển lớp và việc của GV hiện cùng ngày.
- GVCN: một tuyến SOS đang mở từ trước ngày lên bản. Mọi hạn như cũ.
- Quản trị: Hạn mặc định, sửa "còn xem" của Bàn giao đổi GV, Hoàn tác. Case & SOS, sửa tên một việc phối hợp rồi lưu; đổi "Hạn Kết quả họp vi phạm" ở dòng Meeting CX/GĐCN · HV rồi tải lại trang.

## Rà và check

- Một agent khác rà cả nhánh: không lỗi nghiêm trọng, hai lỗi đáng sửa (Học tiếp khi chỉ còn họp; dời tuần Final), một câu chữ còn ghi "5 ngày". Cả ba đã sửa, mỗi lỗi một phép kiểm đỏ trước (D35c-21, 7, 18).
- `npm run check` đầy đủ trên `9a01637` (đã gộp `origin/main` `b663132`): EXIT 0, 9678 phép đạt, mọi bước `kiem-*` đạt.
- Lượt check trước đó đỏ một phép (DTL1): câu gộp mới ở Học tiếp thiếu tên cột, trên Turso hạn đọc ra trống. Đã sửa.
- `sqld` bỏ qua vì máy cloud không có: các ca chạy qua mạng như Turso **chưa kiểm**, PTA chạy ở máy có `sqld`.
