# S2: soát mockup v74 từ vai quản lý và phối hợp (Head, GĐCN, Admin, BPXL, TVV)

Bản soát: `v74.html` dựng lúc 16:04 ngày 25/12. Đã bấm thật ở 1440 và so với ảnh màn đang chạy (`nen/man/`).
"Mã" = đọc từ mã hoặc luật, không phải bấm. HV viết theo màn, không ghi tên.

## 25 lỗi, nặng nhất trước

| # | Màn / bước | Thấy gì | Vì sao là vấn đề | Sửa thế nào | Mức |
|---|---|---|---|---|---|
| 1 | ⑧ Lớp, Mock Test | "Chấm Test · còn 57 bài", đầu cột đỏ "còn 11, 11, 11, 12, 12" | 55 trong 57 bài chưa tới ngày thi, thật sự nợ chỉ 2. Cùng lớp ở ⑤ lại ghi "còn 59". Head đọc là lớp bỏ chấm | Chỉ đếm bài đã thi mà chưa có điểm, dùng đúng cách đếm của trang Test ở mọi màn | Phải sửa |
| 2 | ⑧ Lớp | Còn nút "Nhập điểm" ở đầu trang (bấm không ra gì) và 73 ô điểm sửa được trong bảng Mock Test | Trái điều đã chốt: chấm chỉ ở trang Test. Sửa điểm từ hồ sơ (N120) còn chờ chủ SP, và chỉ nói ô đã có điểm | Bỏ nút. Ô trống không gõ được. Ô có điểm bấm ra phiếu MT | Phải sửa |
| 3 | ① Test · Head | Ba số Tuần trước 6, Tuần này 44, Quá hạn 45 bấm không đổi gì. Mất "Đã chấm 49 / 93" của màn đang chạy. Không có tên GV còn nợ | Chủ SP muốn thấy "hoàn thành đến đâu, còn bao nhiêu". Head phải mở từng lớp đọc "Còn chờ" | Giữ "Đã chấm n / m" cạnh ba số. Bấm số ra danh sách GV · lớp · còn n | Phải sửa |
| 4 | ⑧ Hồ sơ HV · TVV → phiếu MT | TVV bấm "MT 1" ra phiếu của HV khác, ô điểm bấm là gõ được, có nút "Chỉnh lịch" | TVV không có quyền nhập điểm (mã: `seed/data.ts:106`). Cho xem sai HV | Phiếu đúng HV. TVV chỉ đọc, không có Chỉnh lịch | Phải sửa |
| 5 | ⑤ Xử lý · Ngoài thang | Ghi "Head duyệt trước khi áp", nhưng bấm Hoàn thành thì tuyến sang thẳng TVV gọi PH hạn 17/09, không có bước Head | Trái N5, N125, N278. TVV báo PH một mức Head chưa duyệt | Thêm bước "Head duyệt" vào tuyến, việc của TVV ra sau khi duyệt | Phải sửa |
| 6 | ④, ⑧ TVV · ô PA | Đầu trang ghi "PA · 2 đang chạy", bấm ra 3 dòng, có cả Speaking. Tuyến SOS của chính HV này: 3 Case đều "Chờ mô tả", Speaking "Không cần PA" | Chưa PA nào chạy. TVV mở hồ sơ để trả lời PH sẽ nói sai | Số ở đầu trang bằng đúng số PA đang chạy trong tuyến. Kỹ năng chưa chọn PA thì không đếm | Phải sửa |
| 7 | ③ · TVV gọi PH | Trao đổi với PH và Mô tả Case cùng hạn 18/09. Không chỗ nào ghi "GV đang chọn phương án" | TVV gọi PH khi chưa có gì để nói. `thiet-ke.md` ③ khuyên chờ và đã hứa dòng chữ đó, màn chưa vẽ | Chủ SP chưa trả lời câu này: vẽ theo cách PTA khuyên, bước Trao đổi với PH có hai trạng thái, chờ GV (tên, hạn) rồi tới lượt TVV | Phải sửa |
| 8 | TVV bấm việc của mình (⑧, ③ Đang theo dõi) | Bấm "Trao đổi với PH · Ghi" sang màn của GVCN. "Báo cáo PH" ra tuyến SOS. Năm dòng Đang theo dõi bấm không mở gì | Chưa có màn nào cho việc chính của TVV: gọi PH | Vẽ panel Trao đổi với PH của TVV, có từng kỹ năng: PA gì, hoặc "không cần PA". Dòng theo dõi mở tuyến chỉ đọc | Phải sửa |
| 9 | ⑤ "Chưa báo PH" | Nhãn chỉ có ở danh sách lớp của GVCN. Bấm "Chỉ ghi nhận" xong không sinh gì cho ai | TVV là người báo PH nhưng không thấy nhãn này ở đâu. Head cũng không. `thiet-ke.md` đo 32 % số lần rơi vào nhánh này | Hiện nhãn ở Hồ sơ HV phía TVV. Cần chủ SP trả lời: ai báo PH ở nhánh này | Phải sửa |
| 10 | ⑤ Xử lý · ô tích | Bấm trúng ô tích thì mở chi tiết, không bỏ tích được (tên vi phạm phủ lên ô). Bỏ hết bằng máy, 0 / 3, nút Hoàn thành vẫn sáng. ⑤ GV ghi: để trống vẫn "Đã lưu vi phạm" | Chủ SP bấm thử sẽ gặp ngay. Lần xử lý không có vi phạm nào vẫn đi tiếp | Đưa ô tích lên trên. 0 vi phạm hoặc chưa chọn vi phạm thì nút mờ | Phải sửa |
| 11 | ② Kết quả cuối → Case xong | Lưu với ô "Lưu xong thì hoàn thành Case" đang tích, nhưng tuyến vẫn "Chờ kết quả cuối 17/09", bước 3 chưa xong, dòng bên trái còn nguyên | Chuỗi dừng ở đây: không màn nào cho thấy Case xong, cả GV lẫn TVV, Head | Sau khi lưu: bước 3 có ✓, tuyến ghi "Xong · Tiến bộ rõ", dòng bên trái rời danh sách | Phải sửa |
| 12 | ④ khối Công việc | Dòng "SOS MT1 · Phối hợp 0/1, kỹ năng cần PA 3", ngay dưới lại có "Mô tả Case Reading" và "Trao đổi với PH" của chính SOS đó. Hai Case Writing thì không thấy, không có "n việc nữa" | Một việc thấy hai lần, việc khác lại mất. TVV tưởng chỉ có một Case | SOS một dòng, chỉ tách riêng việc của người đang xem. Còn dư thì "n việc nữa" như màn đang chạy | Phải sửa |
| 13 | ③ và ④, ⑧ cùng một HV | ③: Writing Task 1 4.5 (−1.0), Speaking 5.0 (−0.5). ④: Writing Task 1 4.0 (−1.5), Speaking 6.0 đạt. TVV của HV là hai người khác nhau giữa các màn | Chủ SP sẽ đối chiếu. GVCN chọn kỹ năng cần PA dựa đúng các số này | Lấy một bộ số cho cả ba màn, theo màn đang chạy (Speaking đạt) | Phải sửa |
| 14 | ③ GVCN mở Case Reading của mình | Tên góc trên là GVCN, trong panel lại "Phụ trách: GV Writing (bạn)". Bấm "Trao đổi với PH" có gạch chân mà không mở. GV Writing bấm Quay lại việc chính thì thành trang của GVCN | Ai làm bước nào là thứ người phối hợp cần nhất, ở đây đọc sai | "Bạn" theo người đang đăng nhập. Mọi dòng gạch chân phải mở được. Quay lại giữ nguyên vai | Phải sửa |
| 15 | ⑤ Xử lý so với màn đang chạy | Mất: Vượt bậc, + Tệp, + Liên kết, định dạng chữ, "Lưu · việc tiếp", dòng "3 vi phạm trong 2 tuần, phải xử lý". Chữ mờ gợi "đã báo PH" ở ô viết cho TVV | K11 giữ mọi thao tác cũ; `D-vi-pham.md` dòng 175 cũng giữ Vượt bậc. Người báo PH là TVV, không phải GVCN | Trả lại đủ. Chữ mờ đổi thành ví dụ khác | Phải sửa |
| 16 | ②, ③, ⑤ cột Công việc bên trái | Vẫn từng dòng "Mock Test MT1 L R", trong khi ① đã gộp "Chấm Test · còn 13 bài". Việc Kết quả PA của cùng HV: ② hạn 17/09, màn khác quá hạn 08/09. ② ghi "Quá hạn 8" mà có 7 dòng | Hai kiểu danh sách trong một bản mockup: chủ SP không biết màn nào là thật | Dùng danh sách của ① cho mọi màn, một hạn cho một việc, sửa lại số nhóm | Phải sửa |
| 17 | Head / GĐCN | Không có màn nào vẽ thẻ duyệt: bỏ bước SOS + bỏ kỹ năng (③), Ngoài thang (⑤). Tuyến chỉ ghi "Chờ Head duyệt bỏ" | Head quá 3 ngày không trả lời thì máy theo GVCN (N434). Thẻ gộp mới, chưa ai thấy hình | Vẽ một thẻ: HV, bước và kỹ năng bị bỏ, lý do, Duyệt / Từ chối | Phải sửa |
| 18 | Sau một tháng · TVV, Head | Đang theo dõi chỉ ghi "Đang chạy PA, còn 2", không hạn. GV ghi trễ kết quả tháng thì dòng vẫn y nguyên | Kỳ dài gấp đôi, trễ một lần là mất một tháng. Ô "GV trễ" của Head chỉ đếm bài chấm (mã `gvTre.ts`), kết quả PA trễ chỉ nằm trong tỉ lệ đúng hạn; TVV không có gì | Dòng ghi "Kết quả tháng 1: Tiến bộ một phần" hoặc "chưa ghi", chữ thường, không đỏ | Nên sửa |
| 19 | Đang chạy PA sau khi SOS xong | Mockup vẽ dòng còn ở Đang theo dõi | Mã hiện giấu tuyến 7 ngày sau khi hết việc phối hợp (`yThuc/tuyen.ts:1478–1503`), không tính Case còn mở. Không sửa thì dòng này không bao giờ hiện như vẽ | Ghi rõ vào kế hoạch ③, ⑨: còn Case mở thì tuyến còn hiện, kèm phép kiểm | Nên sửa |
| 20 | HV có cả SOS và vi phạm | Dòng việc của TVV chỉ ghi "Trao đổi với PH", không ghi vì chuyện gì. HV mẫu ở ④, ⑧ không có trường hợp này | N280 ② giữ hai việc riêng, nên TVV sẽ có hai dòng giống hệt nhau cho một PH | Thêm nguồn vào dòng: "Trao đổi với PH · SOS MT1", "Trao đổi với PH · Vi phạm" | Nên sửa |
| 21 | ③ bỏ hết | Bỏ cả bước lẫn mọi kỹ năng, gõ lý do thì vẫn Mở tuyến, tuyến chỉ còn các dòng chờ Head. Mở xong, dòng bên trái vẫn "Chọn bước SOS 15/09" | SOS không còn ai làm gì. `thiet-ke.md` chỉ nói trường hợp giữ kỹ năng. Dòng cũ làm GVCN tưởng chưa mở | Hỏi chủ SP: bỏ hết thì SOS đóng, hay phải giữ ít nhất một mục. Mở xong, dòng trái đổi thành "SOS MT1 · 18/09" | Nên sửa |
| 22 | ⑧ Lớp · khối Công việc | "SOS 11" cạnh chip "SOS 5" không nói khác nhau chỗ nào. Bấm "Chấm Test ›" ra trang Test của GV khác. "Tình hình học tập", "Trao đổi với PH" mở tuyến SOS. Số 26 đếm cả việc con lẫn SOS chính | Bấm sai chỗ thì mất tin vào khối. Head không biết lớp thật sự có mấy việc | Dòng nào mở đúng việc đó. Bỏ một trong hai số SOS. Việc con không cộng thêm vào 26 | Nên sửa |
| 23 | ③ Đang theo dõi (TVV) | Tiêu đề "16 việc đang làm", bảng 5 dòng. Cả 6 mục cột trái cùng nền sáng. Ô Theo dõi trong panel SOS chỉ có hai quản lý | Không biết đang ở mục nào. ⑨ đã chốt SOS có GVBM, TVV theo dõi | Số bằng số dòng. Chỉ mục đang mở có nền. Thêm GVBM, TVV vào ô Theo dõi | Nên sửa |
| 24 | ④ HV không SOS, ④ phiếu | "Thêm PA Speaking" và "PA Speaking chờ Head duyệt" là hai dòng một chuyện. Ô PA mở ra 3 dòng của HV khác. Mọi dòng việc bấm không ra gì. Mũi ▾ ở ô PA nhỏ như dấu chấm | Thấy hai lần. Không nhìn ra ô PA bấm được | Gộp một dòng "Thêm PA Speaking · chờ Head". Dữ liệu đúng HV. Mũi tên bằng cỡ ô "Thiếu nhiều nhất" | Nên sửa |
| 25 | Admin, BPXL; ⑥ ⑦ ⑨ | Không có màn nào | Admin: tiến độ chấm ở ①, việc vận hành lớp ở ⑨. BPXL: việc xếp lịch MT ở ⑨. ⑥ thêm mục vào nút "+ MT". ⑦ đụng loại PA của 83 % PA | ⑨ và ⑦ chỉ cần một ảnh màn cũ có chỗ đổi. ⑥ xếp cuối, chưa cần. Admin vẽ một màn ① | Nên sửa |

## Phần 2: đi theo một HV từ đầu tới cuối

Số trong ngoặc là số dòng ở bảng trên.

| Bước | GVCN / GV bộ môn | TVV | Head / GĐCN | Đứt ở đâu |
|---|---|---|---|---|
| MT1 dưới kỳ vọng, máy báo SOS 2 | "Chọn bước SOS" trong Công việc | Chưa có việc; Hồ sơ HV có ô SOS 2 | Màn Head chưa vẽ | Không đứt |
| GVCN chọn bước, kỹ năng | Ô tích, lý do khi bỏ | Tuyến có "Không cần PA" | Thẻ duyệt chưa vẽ (17) | Số điểm khác Hồ sơ HV (13); dòng trái không đổi (21) |
| TVV trao đổi với PH | Tuyến ghi 18/09 | Hồ sơ HV có dòng "Ghi", bấm sai chỗ (8) | Phối hợp 0/1 | Gọi khi chưa có PA (7) |
| GV viết Mô tả, chọn PA | Dòng Case ở Công việc, tab từng kỹ năng | Đang theo dõi "chờ mô tả 3" | như TVV | Hồ sơ HV đã báo 2 PA chạy (6); hai Case Writing không có ở Hồ sơ HV (12) |
| Một tháng sau, ghi Kết quả | "Kết quả PA" hạn 17/09 | "Đang chạy PA, còn n" | như TVV, thêm tỉ lệ đúng hạn | Không thấy đã ghi hay chưa (18); mã giấu dòng sau 7 ngày (19) |
| MT2 có điểm, Kết quả cuối | Ô điểm MT kế và mẫu chữ | Chưa vẽ | Chưa vẽ | MT2 vẫn dưới kỳ vọng thì có SOS mới, kỹ năng cũ ghi "PA đang chạy" (đã vẽ, bấm HV thứ hai ở ③). Kết quả cuối thì chưa vẽ TVV, Head thấy ở đâu |
| Case xong | Vẫn "Chờ kết quả cuối" (11) | Chưa vẽ | Chưa vẽ | Không màn nào cho thấy Case đã xong và kết quả ra sao |
| Song song 3 vi phạm / 2 tuần | GVCN "Xử lý vi phạm" | Có việc sau khi GVCN xử lý | Ngoài thang không tới Head (5) | Hai dòng "Trao đổi với PH" giống nhau (20); Chỉ ghi nhận thì không ai báo PH (9) |

## Chưa thử

- Chưa bấm ở màn 1280 và nền tối.
- Các ý ghi "mã" chưa bấm trên web đang chạy.
