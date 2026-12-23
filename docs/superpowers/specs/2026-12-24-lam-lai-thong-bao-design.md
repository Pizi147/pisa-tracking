# Làm lại thông báo (N397, Đợt 23)

Trạng thái: **chủ SP duyệt 24/12** ("duyệt chuông nữa làm đi"), cùng mockup `thiet-ke/v64/chuong.html`. Kế hoạch code: `2026-12-24-lam-lai-thong-bao/ke-hoach.md`.
Nền code đã đọc: đầu nhánh Đợt 14 `61d5ff01d`. Một người đọc kiểm độc lập đã đối chiếu với code; 12 điều người đó nêu đã vào bản này. Đợt 23 bắt đầu sau khi Đợt 14 vào main.

## 1. Vì sao làm

Chủ SP 24/12: "Thông báo vẫn trông rất lôm côm, lên plan sửa lại làm lại hẳn hệ thống luôn và hình ảnh, xem cái gì cần thông báo nữa nhé".

Trên bản chép dữ liệu thật (5 ngày 13–17/12, 1.617 tin còn hiện, 71 người):

| Cái thấy | Số |
|---|---|
| Tin chỉ để biết | 1.222 trên 1.617 (76 %) |
| Người nhiều tin nhất | 110 dòng trong 5 ngày |
| Gộp theo loại và ngày | người đó còn 36 dòng |
| Gộp thêm theo từng lớp | vẫn 75 dòng, nên không tách theo lớp |

Chuông nay có ba điểm yếu: việc của mình lẫn trong tin để biết, mọi dòng nhìn như nhau, và một lần TVV làm 20 HV thì GVCN nhận 20 dòng.

**Xong thì được gì.** Mở chuông trong 5 giây, GV biết có gì cần làm, ai nhắc mình, và phần còn lại đã xong tới đâu mà không phải đọc từng dòng.

## 2. Làm gì, không làm gì

**Làm:** hộp chuông mới; tin bật góc màn mới; gộp tin cùng loại trong ngày; chữ của tin thành câu có người làm; thêm ba tin; số đếm theo dòng nhìn thấy.

**Không làm:** không đổi nút Nhắc việc (N327); không thêm thư hay thông báo điện thoại; không thêm bộ lọc hay cài đặt tắt / bật từng loại tin; không đổi ai nhận tin, trừ các dòng ghi ở mục 5.

**Coi là hỏng nếu:** một việc mới nằm trong dòng để biết; Hoàn tác xong mà tin vẫn còn; số trên chuông khác số dòng mới khi mở ra.

## 3. Các hướng đã xem

**Hình của hộp chuông** (`thiet-ke/v64/ba-huong.html`):

| Hướng | Được | Mất |
|---|---|---|
| ① Hai phần: Cho bạn ở trên, Để biết ở dưới | thấy việc của mình trước | hai trục đọc, tin mới có khi nằm dưới |
| **② Theo thời gian (chủ SP chọn 24/12: "Cứ theo thời gian nhé")** | giống các app quen dùng, tin mới luôn ở trên cùng | dài hơn, việc của mình nằm lẫn |
| ③ Theo lớp | hợp GV dạy nhiều lớp | TVV, Head có hàng chục lớp thì vỡ |

Hai điểm yếu của ② được xử lý ngay trong ②: tin của bạn và tin để biết khác dáng (mục 4), và tin để biết được gộp nên danh sách ngắn lại.

**Cách gộp ở máy chủ** (PTA chọn, chủ SP không cần quyết):

| Cách | Vì sao chọn / bỏ |
|---|---|
| **Mỗi tin vẫn là một dòng dữ liệu, thêm khoá gộp ghi lúc gửi; lúc hiện mới gộp** | Chọn. Hoàn tác, gỡ tin theo `dedup_key`, đã đọc, đánh dấu đều chạy như nay; máy chủ và web đọc cùng một khoá |
| Suy khoá từ chữ của tin mỗi lần đọc | Bỏ. Máy chủ phải đếm bằng SQL, web gộp bằng JS: hai bản luật, dễ lệch số |
| Ghi sẵn một dòng tổng rồi sửa dần | Bỏ. Mọi đường hoàn tác (hơn 40 chỗ xoá / sửa tin) phải viết lại |

## 4. Hộp chuông

Một danh sách, tin mới nhất ở trên. Đầu nhóm: Hôm nay · Hôm qua · Tuần này · Trước đó (như nay). Trong một nhóm xếp **đúng theo giờ**, không kéo tin chưa đọc lên trước như hiện nay; tin chưa đọc nhận ra bằng chấm và chữ đậm.

**Hai dáng dòng:**

| | Tin của bạn | Tin để biết |
|---|---|---|
| Bên trái | ảnh người làm 40 px + dấu loại tin; máy tự gửi thì chỉ có biểu tượng | biểu tượng nhỏ, không ảnh |
| Chữ | ba hàng: ai làm gì · **tên việc · HV** (16 px) · lớp, hạn hoặc lời nhắn | hai hàng: câu ngắn có số ("**5 HV** đã trao đổi với PH") · người làm, lớp |
| Gộp | không, trừ ba loại ở mục 5 (bình luận cùng việc, nhận xét Speaking cùng lớp và MT, một lượt chuyển nhiều HV) | cùng loại, cùng ngày thành một dòng |

**Tin nào thuộc dáng nào.** Mỗi chỗ gửi trong code đã ghi sẵn nhóm `viec` hoặc `biet` (N209). Lấy luôn nhóm đó: `viec` là tin của bạn, `biet` là để biết. Cùng một tin mà hai người nhận khác nhóm thì hai người thấy hai dáng: HV vào lớp là việc của GVCN, là tin để biết của GV bộ môn. Chỉ bốn loại đang là `biet` được đưa lên thành tin của bạn, vì là câu trả lời cho chính người nhận: yêu cầu của mình có kết quả, trả lời bình luận của mình, GVCN trả lời tình hình học tập mình hỏi, GV đã sửa vi phạm mình trả lại. Thông báo điện thoại vẫn chỉ gửi nhóm `viec` như nay.

- Tên HV, mã lớp, hạn không gãy giữa chừng; hết chỗ thì cả cụm xuống dòng.
- Hạn hôm nay màu vàng cam, hạn đã qua màu đỏ. Hạn xa giữ màu thường.
- Hàng dưới của dòng gộp: một người thì ghi tên, từ hai người ghi "3 người"; một lớp ghi mã lớp, từ hai lớp ghi "4 lớp".
- Dòng gộp chỉ có một tin thì viết như câu thường: "**[tên HV]** đã trao đổi với PH".

**Bấm:**

| Bấm vào | Được gì |
|---|---|
| Tin của bạn | mở đúng việc, tin thành đã xem, hộp đóng (như nay) |
| Dòng gộp có từ hai tin | trải ra ngay tại chỗ, thấy từng HV; mọi tin trong dòng thành đã xem. Bấm lần nữa thì gập |
| Dòng gộp chỉ có một tin | mở như tin của bạn |
| Một HV trong phần trải ra | mở việc của HV đó, hộp đóng |
| ✓ | đã xem, không mở. Ở dòng gộp là xem cả dòng |
| Đánh dấu | giữ tin ở tab Đã đánh dấu. Dòng gộp từ hai tin không có nút này; từng HV bên trong có |
| Đã xem hết | như nay, có Hoàn tác |

✓ và nút đánh dấu hiện khi rê chuột hoặc khi đi tới bằng bàn phím; lúc thường chỉ thấy chấm chưa đọc. Tin đã đánh dấu thì dấu luôn hiện. Máy không có chuột (`hover: none`) thì cả hai luôn hiện.

**Giữ nguyên:** ba tab (Tất cả · Đang theo dõi · Đã đánh dấu), hộp gọn 6 dòng + "+n tin cũ", Xem tất cả, dòng mời bật thông báo, cách hiện khi đổi Góc nhìn, phím Esc và thứ tự Tab. Tab Đang theo dõi gộp như Tất cả; tab Đã đánh dấu hiện từng tin, không gộp.

**Số.** Số trên chuông, "(n)" trên tab trình duyệt, số trên tab Đang theo dõi, "+n tin cũ" và câu "Đã xem hết n tin" đều đếm **dòng sau khi gộp**. Số trên chuông giữ luật N235: chỉ tính tin tới sau lần mở chuông gần nhất, mở ra là về 0. Số cạnh chữ "Thông báo" ở đầu hộp (tổng tin chưa xem) bỏ: chấm ở từng dòng và nút Đã xem hết đã cho biết còn tin chưa xem.

**Tin bật góc màn.** Chỉ bật cho **tin của bạn**, máy chủ lọc ngay trong câu lấy tin mới để tin để biết không đẩy mất chỗ. Tin để biết chỉ làm tăng số trên chuông. Một tin thì hiện đúng dáng dòng trong hộp; từ hai tin thì tối đa ba dòng một hàng, còn lại ghi "+2 tin nữa". Thời gian hiện 6 giây, rê chuột thì giữ, bấm thì mở như nay.

**Trạng thái phải vẽ:** thường · đang rê một dòng · dòng gộp đang trải · đã xem hết · đang tải · lỗi tải · chưa có tin · tab Đang theo dõi · tab Đã đánh dấu (có tin, rỗng) · Xem tất cả với rất nhiều tin · nền tối · tin bật góc màn một tin và nhiều tin.

## 5. Tin nào gửi, tin nào gộp

Người nhận giữ như bảng `2026-12-11-thong-bao-nhac-viec/khop-khac-tb2.md` và các luật N256, N257, N268, N277, N279, N295, N305, N393. Chỉ những dòng ghi **mới** là đổi.

**Tin của bạn:**

| Loại | Câu đầu | Dấu |
|---|---|---|
| Người khác tự tay giao hoặc đổi người phụ trách sang bạn; chuyển bài cho bạn chấm; gán xếp lịch lớp | **Minh Quân** giao bạn | cộng, xanh nhấn |
| Việc do tuyến sinh ra (Trao đổi với PH, Nhận thông tin, họp vi phạm, Case, phân công, việc lặp lại), kể cả khi sinh ngay lúc có người bấm lưu | Việc mới, không ghi tên người bấm | cộng, xanh nhấn |
| Đến lượt bạn (kết quả họp, chốt), mọi việc con đã xong, đề nghị hạn mới | Đến lượt bạn · Việc con đã xong · **Lan Phương** đề nghị hạn mới | cộng, xanh nhấn |
| Việc tay của bạn vừa quá hạn | Quá hạn từ hôm nay | đồng hồ, đỏ |
| HV vào lớp, HV sắp chuyển tới (GVCN) | HV mới vào lớp · HV sắp chuyển tới | người, xanh nhấn |
| Nhận xét Speaking chấm chéo | **Minh Quân** nhận xét Speaking. Cùng lớp và MT từ hai HV: một dòng "6 HV", trải ra từng HV | bong bóng, xanh nhấn |
| Một lượt chuyển nhiều HV, có ít nhất một việc cho bạn | Việc mới · Chuyển lớp · 5 HV, trải ra từng HV | cộng, xanh nhấn |
| Khẩn | **Minh Quân** đặt Khẩn cấp | tia, đỏ |
| Nhắc tên | **Lan Phương** nhắc bạn + lời nhắn | @, xanh nhấn |
| Bình luận, trả lời bình luận | **Lan Phương** trả lời bạn / bình luận + lời nhắn. Cùng một việc trong ngày từ hai bình luận: **3 bình luận mới**. Không trải, không có nút đánh dấu; bấm mở bình luận mới nhất, ✓ là xem cả | bong bóng, xanh nhấn |
| Yêu cầu có kết quả | **Minh Quân** đã duyệt / từ chối yêu cầu + lý do | ✓ xanh lá / mũi quay đỏ |
| Vi phạm bị trả lại, GV đã sửa | **Minh Quân** trả lại vi phạm / đã sửa vi phạm | mũi quay đỏ / ✓ |
| SOS mới, vi phạm cần xử lý | SOS 1 · Cần xử lý vi phạm | tam giác, đỏ |
| Head đã duyệt cách xử lý, còn chờ bạn thực hiện | Head đã duyệt | ✓ xanh lá |
| Hỏi tình hình học tập, GVCN đã trả lời | **Thu Hà** hỏi / trả lời tình hình học tập | dấu hỏi, xanh nhấn |
| Làm lại bàn giao | Cần làm lại bàn giao | mũi quay, đỏ |
| Lỗi máy không làm được (chuyển lớp, đổi phân công, bước tiếp, quay lại học) | Chưa làm được + việc | tam giác, đỏ |
| Duyệt tài khoản, đề nghị dời lịch | Chờ bạn duyệt | cộng, xanh nhấn |
| **Mới:** việc có giờ hạn còn không quá 1 giờ | Sắp tới giờ hạn | đồng hồ, vàng cam |

**Tin để biết (gộp theo loại và ngày):**

| Loại | Câu khi gộp | Gộp những tin nào của nay |
|---|---|---|
| Trao đổi với PH | **5 HV** đã trao đổi với PH | Có kết quả · Trao đổi với PH (mọi nguồn), TVV đã báo PH vi phạm / tình hình |
| Việc xong | **4 việc** đã xong | Xong của Vận hành, Nhận thông tin, thi thật, SOS, việc con |
| Việc dừng | **3 việc** đã dừng | Dừng hẳn, đã bỏ việc, việc chính bị huỷ |
| Đổi người phụ trách | **4 việc** đổi người phụ trách | tin cho người vừa rời việc |
| Họp | **2 cuộc họp** đã có kết quả | kết quả họp, đổi lịch họp, huỷ họp mỗi thứ một dòng |
| Quá hạn | **12 việc** quá hạn, đã vào Đang theo dõi | việc quá hạn từ 7 ngày |
| Vi phạm mới | **3 vi phạm** mới (dấu đỏ) | thay cách gộp cũ theo lớp và chỉ tin chưa đọc |
| Vi phạm không xử lý, thu hồi, khôi phục, đổi bậc | **2 vi phạm** đã đổi | các tin sửa vi phạm còn lại |
| HV vào lớp (GV bộ môn, Head) | **3 HV** mới vào lớp | HV mới, đã nhận, chuyển vào lớp |
| HV nghỉ | **2 HV** nghỉ học · **1 HV** tạm dừng · **1 HV** quay lại học (mỗi thứ một dòng) | Kết thúc học, Tạm dừng, Quay lại học |
| Case xong | **3 Case** đã đóng | GV đóng Case, ghi kết quả cuối |
| Học tiếp | **3 HV** học tiếp | tin học tiếp (N257) |
| Đã có bàn giao | **4 HV** đã có bàn giao | GV bộ môn, GVCN lớp mới (N268) |
| Báo cáo PH (Admin) | **5 lớp** còn thiếu Báo cáo PH · Báo cáo PH đủ **8 / 8 lớp** (mỗi đợt một dòng, không trải) | tin theo dõi đợt (N234, `theoDoiBcPh.ts:145`) |
| Hạn Báo cáo PH sớm hơn (GV) | Hạn Báo cáo PH sớm hơn + hạn mới | tin sửa hạn đợt (`dotBaoCaoPh.ts:138`), không gộp |
| **Mới:** HV về TVV mới | **3 HV** mới về bạn | nay không gửi |
| **Mới:** HV không chuyển tới nữa | **1 HV** không chuyển tới nữa | nay tin cũ biến mất mà không nói gì |

Hai loại đã tự gộp sẵn trong một tin giữ nguyên cách gộp của máy chủ, chỉ đổi hình: HV vắng Test (theo lớp và tuần, N57) và một lượt chuyển nhiều HV (N295 ㉕; không có việc nào cho người nhận thì là tin để biết). Cảm xúc (N393) giữ một dòng mỗi bình luận: "**Thu Hà** và 2 người khác thả cảm xúc", dáng để biết. Tin sửa việc đã xong (chủ SP 09/12) **giữ**, gộp theo việc như nay, dáng để biết. Loại nào không khớp bảng thì hiện nguyên chữ của tin, không gộp, dáng theo nhóm `viec` / `biet` của chỗ gửi, để không tin nào bị mất và không việc nào bị xếp thành để biết.

**Ba tin mới:**

1. **HV về TVV mới.** Người nhận: TVV mới, trừ khi chính họ bấm đổi. TVV cũ không nhận. Gửi ở mọi đường làm HV đổi TVV: sửa ô TVV ở hồ sơ (một HV hoặc cả lớp), thêm HV có sẵn TVV. PTA đọc lại code 24/12: HV sang chi nhánh khác và xoá tài khoản TVV không tự gán TVV mới, nên hai lúc đó chưa có tin; khi có người chọn TVV mới thì tin gửi như thường. Cùng lần lưu đó TVV đã nhận tin khác về HV này thì không gửi thêm. Tin này từng có và bị tắt khi dọn chuông 11/12 (N209, `students.ts:1287`), nay bật lại.
2. **HV không chuyển tới nữa.** Khi huỷ quyết định chuyển lớp hoặc đổi HV sang lớp khác: ai đã đọc tin "sắp chuyển tới" thì nhận tin này, ghi tên HV; ai chưa đọc thì không nhận gì. Tin cũ là một tin cho cả nhóm HV cùng lớp đến, cùng lớp cũ, cùng ngày: còn HV thì sửa lại số như nay, hết HV thì gỡ (`demLaiSapNhan`, `lenhChuyen.ts:385–429`). Hoàn tác thì tin mới được gỡ và số cũ về như trước.
3. **Sắp tới giờ hạn.** Mọi loại việc có đặt giờ hạn mà mình đang giữ, còn không quá 60 phút, chưa xong. Không tính giờ họp. Việc vừa giao mà hạn còn dưới 60 phút thì bỏ tin này, vì tin giao việc đã ghi giờ. Không gửi tới điện thoại. Mỗi việc mỗi mốc giờ một tin; đổi giờ thì tính lại, làm xong thì tin tự ẩn. Trang đang mở tự hẹn giờ từ danh sách việc đã tải rồi báo máy chủ ghi tin cho chính người đó; máy chủ kiểm lại người giữ, giờ và trạng thái việc. **Giới hạn:** người không mở PISA trong giờ đó thì không nhận. Trên bản chép chỉ 5 trên 85 người bật thông báo điện thoại, nên chưa đáng chạy một hàm định kỳ cho việc này.

**Rút một đề xuất.** PTA từng đề xuất bỏ tin "đã sửa kết quả". Chủ SP yêu cầu tin này ngày 09/12 và nó chỉ chiếm 2 % số tin, nên giữ.

## 6. Dữ liệu và máy chủ

- Bảng `notifications` thêm năm cột, đều ghi ngay lúc gửi trong `notify` / `notifyLo`, không sửa hơn 130 chỗ gửi:

| Cột | Giữ gì |
|---|---|
| `boi` | người làm, từ `nguoiLam()`; máy tự làm thì trống |
| `loai` | mã loại tin theo bảng mục 5 |
| `cua_ban` | 1 là tin của bạn, 0 là để biết; dùng để lọc tin bật góc màn ngay trong SQL |
| `gop` | khoá gộp; trống là không gộp |
| `hv` | danh sách id HV, chỉ khi một tin nói về nhiều HV (Sắp nhận 3 HV, HV mới · 3 HV, vi phạm ghi theo lô, Trao đổi với PH theo lô); dùng để đếm và để trải ra |

- `nguoiLam()` có tên ở mọi lần bấm lưu, kể cả khi việc do tuyến sinh ra. Vì vậy câu "[tên] giao bạn" chỉ dùng cho `loai` giao tay; các chỗ giao tay truyền thêm một dấu lúc gửi. Loại khác vẫn ghi `boi` để hiện ảnh hoặc tên ở hàng dưới khi bảng mục 5 cần.
- Bốn nơi chèn thẳng không qua `notify` (`hanChuyenLop.ts`, `tinLuotChuyen.ts`, `tinVang.ts`, `cuoiKhoa.ts` hai chỗ) ghi đủ năm cột. Ba nơi sửa thẳng tin đã gửi (Sắp nhận thành Đã nhận ở `lenhChuyen.ts`; Xong đổi qua lại với Mọi việc con đã xong ở `tuXong.ts`; đổi GV ở `phanCongGv.ts`) tính lại `loai`, `cua_ban`, `gop`.
- Một bảng loại tin duy nhất ở `shared/domain`: từ `kind` + `dedup_key` + nhóm của chỗ gửi ra `loai`, dấu, màu, mẫu câu. Máy chủ dùng để ghi, web dùng để vẽ. Không nơi nào khác tự suy.
- Ngày của dòng gộp tính theo giờ Việt Nam của `created_at` (dùng `ngayTheoGioVN`, cùng luật N394). Tin nào được làm mới (`LAM_MOI`) thì sang ngày mới.
- Số đếm HV trong câu là số HV khác nhau, lấy từ `hv` hoặc HV của tin, không phải số tin. Tin không gắn HV thì đếm theo tin.
- `/notifications` lấy tối đa 200 tin thay vì 50 (chưa đọc trước, rồi mới nhất), web gộp rồi xếp theo giờ. Không thêm câu SQL; thêm một `LEFT JOIN users` lấy tên người làm.
- Số trên chuông đếm ở câu đã có của `tinChuaDoc`: đếm số khoá khác nhau thay cho số tin.
- Nâng cấp dữ liệu: thêm năm cột; điền `loai`, `cua_ban`, `gop` cho tin 14 ngày gần nhất bằng chính hàm chung; `boi` và `hv` của tin cũ để trống (dòng đó hiện biểu tượng thay ảnh, không trải được từng HV thì mở như tin thường). Chạy lặp được.
- Mọi luật ẩn tin lúc đọc giữ nguyên: HV đã nghỉ, việc đã bỏ, thẻ hết chờ, họp đã huỷ, bình luận đã xoá. Tin bị ẩn thì không tính vào số của dòng gộp.

**Tốc độ + compute.** `/my-work` không thêm câu nào. `/notifications` chỉ gọi khi mở hộp, cùng số câu, nhiều dòng hơn; phải đo trước / sau và nằm trong trần `tocDoDuong.ts`. Tin sắp giờ: một lời gọi cho mỗi việc có giờ, chỉ trong giờ cuối.

## 7. Phép kiểm phải có

| Kiểm | Đạt khi |
|---|---|
| 20 HV được trao đổi với PH trong ngày, 3 người làm, 4 lớp | một dòng "20 HV", "3 người · 4 lớp"; số trên chuông tăng 1 |
| Hoàn tác 5 trong 20 | còn "15 HV"; hoàn tác hết thì dòng mất |
| Đã xem rồi có thêm 2 HV cùng ngày | dòng lên đầu, có chấm, "22 HV"; khi trải ra, đúng 2 HV mới chữ đậm, 20 HV đã xem chữ thường |
| Tin lúc 23:50 và 00:10 giờ Việt Nam | hai dòng, hai ngày |
| Cùng HV hai lần trao đổi | đếm 1 HV, phần trải có hai hàng |
| Việc mới, Khẩn, nhắc tên, từ chối | không bao giờ vào dòng để biết |
| Mọi chỗ gửi nhóm `viec` trong code | ra dáng tin của bạn, kể cả loại chưa có trong bảng |
| GVCN bấm Xử lý vi phạm, việc Trao đổi với PH sinh ra cho TVV | TVV thấy "Việc mới", không thấy "GVCN giao bạn" |
| Năm tin để biết tới sau một việc mới | góc màn vẫn bật việc mới |
| Một tin "Sắp nhận 3 HV", huỷ 1 HV | GVCN đã đọc: tin cũ còn "2 HV", thêm một tin ghi tên HV không tới nữa |
| Thêm HV có sẵn TVV, đổi TVV | TVV mới nhận đúng một tin về HV đó; HV sang chi nhánh khác mà giữ TVV thì không có tin |
| Huỷ chuyển lớp: một người đã đọc, một người chưa | người đã đọc nhận tin mới, người chưa đọc hết tin cũ và không nhận gì; Hoàn tác thì về như trước |
| Đặt giờ 17:00, lúc 16:00 trang đang mở hai tab | một tin; làm xong thì ẩn; đổi giờ thành 18:00 thì tin mới lúc 17:00 |
| Gọi API báo sắp giờ cho việc của người khác | bị từ chối, không ghi tin |
| Số trên chuông | bằng số dòng có tin tới sau lần mở trước, đếm ở Xem tất cả ngay lúc mở, ở cả năm vai GV, GVCN, TVV, Head, Admin |
| Mọi loại tin có trong bản chép | mỗi loại ra đúng câu; không dòng nào trống chữ |

## 8. Để người dựng tự quyết

Tên hàm và tệp, cách viết câu đếm trong SQL, chia bao nhiêu phiên, hiệu ứng khi trải dòng, chữ của thông báo đẩy (dùng cùng mẫu câu). Phần nhìn theo mockup v64 đã duyệt.

## 9. Những điều PTA tự quyết, chủ SP đã duyệt 24/12

Ba điều chạm lời chủ SP đã nói trước đây, cần xem kỹ:

1. **Ghi tên người giao trong chuông.** N94 bỏ tên người giao ở dòng việc. Chuông vẫn ghi "Minh Quân giao bạn", chỉ khi người đó tự tay giao; việc do tuyến sinh ghi "Việc mới".
2. **Bật lại tin "HV về TVV mới".** Tin này bị tắt khi dọn chuông 11/12 (N209).
3. **Tin "Sắp tới giờ hạn".** N394 ghi chủ SP chưa yêu cầu nhắc trước giờ hạn. Tin chỉ tới người đang mở PISA, không gửi tới điện thoại.

Những điều còn lại:

4. Trong một ngày xếp đúng theo giờ, không kéo tin chưa đọc lên trước.
5. Mở dòng gộp là coi như đã xem cả dòng.
6. Tin để biết không bật ở góc màn nữa.
7. ✓ và đánh dấu chỉ hiện khi rê chuột.
8. Bỏ số tổng chưa xem ở đầu hộp.
9. Giữ tin "đã sửa kết quả" (trước đó đề xuất bỏ).
10. Nhận xét Speaking chấm chéo của cùng lớp và MT gom một dòng, vẫn là tin của bạn.
11. Đổi HV đang chờ chuyển sang lớp khác cũng báo GVCN của lớp định chuyển tới là "không chuyển tới nữa".
