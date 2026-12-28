# Bộ câu hỏi: logic và trải nghiệm (chủ SP duyệt 14/12 — N222; thêm phần nhìn từ người dùng 23/12 — N357)

Hai phần:
- **A–I · Logic**: máy có làm đúng không. Dùng khi đụng Công việc, tuyến việc, sinh việc, chuông / Nhắc việc / badge, sự kiện HV, quyền, migrate.
- **U · Người dùng**: người mở màn có thấy, hiểu và làm được không. Dùng cho mọi mockup và mọi màn, kể cả màn chỉ để xem.

Cách kiểm mỗi câu:
- **[M]** máy kiểm được. PR phải có phép kiểm: bất biến chung `prN222BatBien` nếu đã phủ câu đó, nếu chưa thì phép kiểm riêng của PR.
- **[B]** bấm thử Playwright theo vai, ảnh để ở scratchpad.
- **[Đ]** trả lời bằng lời trong mô tả PR.

## Dùng khi nào

| Lúc | Câu dùng | Ai trả lời | Nộp gì |
|---|---|---|---|
| Nghe yêu cầu, chưa vẽ | U9, U11, U12, U19 | PTA | bốn câu trả lời ở đầu đặc tả |
| Vẽ mockup | U9–U26; có panel việc thì thêm U1–U8 | phiên vẽ tự trả lời, rồi agent đóng từng vai | bảng vai × câu; hết câu Trượt mới đưa chủ SP |
| Viết kế hoạch, đề bài PR | nhóm tra ở bảng "Đụng gì" | PTA | mã nhóm trong đề bài |
| Code, mô tả PR | nhóm ghi trong đề bài | phiên code | bảng `mã câu · trả lời · phép kiểm / ảnh` |
| Bấm thử cuối đợt | U1–U8, U14, U19–U22, U24 | agent `nguoi-dung-bam-thu` | báo cáo bấm thử |
| Xem ảnh PR trước khi xin duyệt | U10, U16–U18, U22–U25 | PTA | mỗi câu Trượt một dòng, sửa rồi mới gửi chủ SP |
| Màn chỉ để xem: Hồ sơ HV, Tổng quan, Phân tích, báo cáo | U9–U18, U22–U26 | như mockup | không cần A–I |
| Rà màn đang chạy trên web | U9–U26 | PTA hoặc agent đóng vai | danh sách đề xuất, chủ SP chọn |
| Sửa nhỏ: chữ, một nút, khoảng cách | U5, U12, U17, U22, chỉ ở chỗ sửa | phiên code | không cần bảng |
| Tốc độ, tài liệu, phép kiểm | không dùng | | |

Mỗi câu U trả lời theo **từng vai**, bằng một trong ba mức: **Đạt** · **Vướng** (dùng được nhưng khó chịu) · **Trượt** (không thấy, hiểu sai, hoặc phải đi chỗ khác). Vướng và Trượt phải kèm: thấy gì trên màn, vì sao, sửa thế nào.

**Ai trả lời câu nào** (rút từ lượt năm vai dùng thử Hồ sơ HV, 23/12): U14 chỉ hỏi người chưa từng dùng web; U9 hỏi vai đã quen việc. U23, U25 chỉ PTA trả lời, vì người dùng thử không thấy trang khác và bản đang chạy. U21 bỏ qua ở màn chỉ để xem. Mỗi vai xem các bản theo thứ tự khác nhau, viết năm giây đầu trước khi bấm.

## Cách dùng
1. **Prompt PR** (PTA): ghi nhóm áp dụng, tra ở bảng dưới.
2. **Mô tả PR** (session code): bảng `mã câu | trả lời | phép kiểm / ảnh`.
   - Câu không áp dụng: ghi "–" và lý do một dòng.
   - Còn câu chưa trả lời được thì PR chưa xong.
3. **Rà** (PTA): đối chiếu bảng.
   - Câu [M] phải có tên phép kiểm.
   - Câu [B] phải có ảnh hoặc log bấm thử.
4. Loại việc mới phải tự lọt vào bất biến chung. Đếm loại việc từ nguồn, không dùng danh sách chép tay. Không thêm ngoại lệ khi chưa hỏi PTA.

| Đụng gì | Nhóm |
|---|---|
| Sinh việc mới / sửa nguồn việc (worklist, giao việc) | A, B (nếu có tuyến), F, H |
| Tuyến / việc con | B, D, E, U |
| Gộp / lô nhiều HV | C, H, U6, U7 |
| Panel / màn Công việc | D, E, F2, H3, U |
| Màn mới, đổi bố cục, màn chỉ để xem | U9–U26 (cộng nhóm logic nếu có thao tác ghi) |
| Sự kiện HV (chuyển lớp, kết thúc, học tiếp, tạm dừng, thi lại) | G, A4, E5 |
| Chuông / Nhắc việc / badge | H, D1 |
| Quyền / chặn | F |
| Migrate / dọn dữ liệu | I, G4 |
| Mọi PR ở trên | thêm F1, H1 |

## A. Sinh việc mới / sửa nguồn việc
- A1 [Đ] Việc phát sinh từ sự kiện nào? Gắn theo HV · lớp · lượt · lần thi · Case nào?
- A2 [Đ] Ai làm, ai chốt, ai theo dõi, ai cần biết? Có trùng việc khác cho cùng một hành động không?
- A3 [Đ] Đầu ra là gì, thế nào là xong? Hết nghĩa thì việc có tự đóng không?
- A4 [M] Chạy lại hay làm mới có sinh bản trùng không?
- A5 [Đ] Sinh ngay, hay chỉ sinh sau khi bước đầu xác nhận (N78 / N160)?

## B. Tuyến nhiều bước (việc chính – việc con)
- B1 [Đ] Việc chính là gì? Có những bước con nào, theo thứ tự nào? Bước nào bỏ được?
- B2 [M][B] Bấm từng việc con có mở panel riêng không? Có "‹ Quay lại việc chính" và khối Tuyến không (N150, N212)? Lọt 14/12: việc con tay gắn việc chính khác loại.
- B3 [M] Người chỉ giữ một bước có xem được việc chính và các bước khác không (N152)?
- B4 [Đ] Việc chính và việc con hoàn thành độc lập không? Xong hết thì tuyến hiện thế nào?
- B5 [Đ] Bước bị trả lại hoặc quá hạn thì báo ai, đi tiếp đường nào?
- B6 [Đ] Tuyến mới có dùng lại khung tuyến chung không (N167)?

## C. Gộp / lô nhiều HV
- C1 [Đ] Gộp theo khoá gì? Có gộp nhầm hai việc khác bản chất không?
- C2 [B] Mở dòng gộp thì ra gì? Có làm riêng từng HV được không?
- C3 [M] Số trên dòng gộp có bằng số mục mở ra, và bằng số ở badge / Nhắc việc không?
- C4 [M] Một HV lỗi giữa lô thì các HV khác có vẫn được lưu, và báo đúng HV lỗi không?
- C5 [Đ] HV rời lô (chuyển lớp, xong trước) thì lô có tự cập nhật không?

## D. Panel việc
- D1 [M] Mở từ danh sách, Nhắc việc, chuông hay hồ sơ HV có ra cùng một panel không? Việc còn mở không bao giờ bị báo "đã xong". Link dùng tham số mà trang đọc được: người làm dùng `?viec=`, người theo dõi dùng `?theo-doi=`. Lọt 14/12: N222 ① ④ ⑤.
- D2 [B] Panel có đủ phần chung không: Phụ trách / Theo dõi, nội dung, Bình luận, Hoàn thành?
- D3 [B] Lưu xong panel có giữ mở không? Dòng có cập nhật tại chỗ không? Chữ đang gõ có còn không?
- D4 [B] Ở 1440, 1280 và khi mở panel nửa màn, có bị cuộn ngang hay cắt nút không?
- D5 [B] Mở lại việc đã xong có xem và sửa được không (N142)?
- D6 [M] Việc đã xong mở lại có thấy ĐÚNG tuyến của lần đó (đủ bước · ai · ngày · bước còn mở) và nội dung đã làm không? KHÔNG được lùi về tuyến chung "Tạo việc · Máy → Thực hiện", không câu rỗng kiểu "chờ 0 · mới sẽ hiện ở đây" (N212, N238). Bước đã xong hiện đủ, không gom sau một dòng bấm (N528).

## E. Trạng thái và đường lui
- E1 [B] Ngay sau thao tác có Hoàn tác ngắn không?
- E2 [Đ] Có bỏ / huỷ / xoá được không? Ai được làm? Việc đi đâu (Thùng rác, lịch sử)?
- E3 [B] Mở lại việc đã xong được không?
- E4 [M] Việc xong có sang "Việc đã xong" của đúng người làm không, kể cả khi làm thay?
- E5 [M] Hoàn tác có trả đủ mọi thứ đã đổi (hạn, chủ, việc sinh kèm) không?

## F. Chặn và quyền
- F1 [Đ] Chặn này có phải luật nghiệp vụ thật không? Nếu không phải thì bỏ chặn: cho làm, rồi Hoàn tác được.
- F2 [B] Bị chặn thì có nói lý do và bước tiếp ngay tại nút không?
- F3 [M] Web ẩn / hiện có khớp quyền máy chủ không? Gọi API thẳng có lọt không?
- F4 [Đ] Người hết vai thì việc của họ đi đâu, ai làm thay (N140)?

## G. Sự kiện HV làm đổi việc cũ (chuyển lớp, kết thúc, học tiếp, tạm dừng, thi lại)
- G1 [Đ] Việc cũ được giữ, đóng, huỷ hay bàn giao, theo luật nào? Bảng có sẵn ở `docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/01-bang-ra-soat.md`.
- G2 [M] Việc mới có lấy nhầm điểm hay lựa chọn của lần cũ không?
- G3 [M] Hoàn tác sự kiện có trả việc về đúng như trước không?
- G4 [M] Có việc mồ côi không (lớp đã đóng, HV đã rời)?

## H. Số đếm, badge, Nhắc việc, chuông
- H1 [M] Mọi nơi có dùng cùng một hàm tính không? Việc đã xong có còn bị báo chờ / quá hạn ở đâu không?
- H2 [B] Bấm vào số có mở đúng danh sách của số đó không?
- H3 [B] Xong một việc thì số có cập nhật mà không phải tải lại cả trang không?

## I. Migrate / dọn dữ liệu
- I1 [M] Chạy hai lần có đổi thêm gì không? DB mới có bị ghi gì không? Phép kiểm sẵn có: DEPLOY-1c / 2a / 2g, SO-4b.
- I2 [Đ] Đã thử trên bản chép thật và ghi số trước → sau chưa?
- I3 [Đ] Có đè lên chỗ người dùng sửa tay không? Cần làm gì trước / sau deploy?

## U. Nhìn từ người dùng

### U1–U8 · Panel việc và tuyến (chủ SP 17/12 khuya — N242–N245: "không hiểu tôi đang ở đâu, làm cái gì")
- U1 [B] Mở việc bất kỳ (1440 + 1280): trong 3 giây thấy VIỆC CỦA TÔI là gì và NÚT CHÍNH để xong, không cuộn.
- U2 [M][B] Panel có đúng MỘT khối tuyến — không tuyến lồng theo từng HV, không cột chấm tuyến trong bảng HV.
- U3 [B] Trong tuyến, bước "việc này" khác hẳn các bước khác (đang làm của người khác / xong / chưa tới), không chỉ bằng màu — mọi loại tuyến.
- U4 [M] Đúng MỘT lối vào tuyến, cùng chỗ, cùng tên ở mọi panel / dòng trong lô.
- U5 [M] Không khối rỗng / vô nghĩa: "… 0", "Chưa có hạn", "Không còn … chờ", chữ trạng thái lặp lại dấu ○ / ✓ ("Chưa báo").
- U6 [B] Bảng HV trong lô chỉ có cột bước đó cần; cột cạnh tên = lý do của HV ("Vi phạm · WL 3", "MT2 · 5.5 / 6").
- U7 [Đ] Gộp (nhiều HV / nhiều bước "Cùng lúc" / nhiều lớp): gộp có rõ hơn tách không? Không rõ thì TÁCH.
- U8 [B] Ma trận ảnh CẢ MÀN: mọi loại việc × (việc chính / việc con / dòng trong lô) × (đang làm / đã xong) × vai mở. Thiếu ô = PR chưa xong.

### U9–U26 · Mọi màn, mọi mockup (chủ SP 23/12 — N357)

Đứng ở người đang vội, không ở người làm ra màn. Trong ngoặc là lời chê thật của chủ SP, để biết thế nào là trượt.

**Thấy gì**
- U9 [B] Vai này mở màn để trả lời câu hỏi nào? Viết ra ba câu, theo thứ tự cần biết. Nhìn 5 giây có trả lời được cả ba không?
- U10 [B] Thứ đập vào mắt đầu tiên có phải câu trả lời quan trọng nhất không? Cái nào cần nổi hơn, cái nào nên lùi lại? Có số tổng hay dấu xanh nào làm người ta tưởng ổn trong khi một phần bên trong đang không ổn không?
- U11 [Đ] Còn thiếu gì? Để quyết bước tiếp, người dùng có phải sang trang khác, hỏi người khác, tự nhớ hoặc tự tính không?
- U12 [Đ] Có gì thừa? Với từng khối, cột, nhãn, con số: bỏ đi thì ai mất gì? Không trả lời được thì bỏ. Có hai chỗ nói lại cùng một điều không? ("tại sao phải ghi nghỉ mấy tuần?")
- U13 [Đ] Có chỗ nào kể nửa chừng không? Đã kể một nhóm thì kể đủ, hoặc chỉ kể người chính. Danh sách bị rút gọn có nói là đã rút không? Hai chỗ đếm cùng một thứ có ra cùng số không? ("GV phụ trách sao chỉ ghi mỗi GV Writing?")

**Hiểu gì**
- U14 [B] Người chưa từng dùng web nhìn 10 giây: nói được đây là trang gì, về ai, đang có chuyện gì không? Từ, mã, chữ viết tắt nào họ không hiểu, và rê chuột vào có giải thích không? ("tôi đang ở đâu, làm cái gì")
- U15 [B] Mỗi con số có tên, đơn vị và mốc so ngay cạnh không ("thiếu 0.5" so với gì)? Màu và dấu có hiểu được mà không cần chú thích không?
- U16 [B] Mỗi khối nói một chuyện, có đầu có cuối, xếp theo thứ tự người ta nghĩ không? ("cần rõ ràng cách mạch thông tin … vẫn trông rối lắm")

**Đọc có mệt không**
- U17 [B] Có quá nhiều chữ không? Dấu hiệu: đoạn từ ba dòng trở lên, hơn bảy thông tin cùng cỡ cùng đậm trong một khối, nhãn dài hơn nội dung. Chữ dài như nhận xét, mô tả đã thu gọn chưa?
- U18 [B] Chữ chính có đọc được khi ngả lưng ra ghế không? Chữ nhỏ và nhạt có chỉ dành cho thứ phụ không?

**Làm thế nào**
- U19 [B] Việc hay làm nhất ở màn này mất mấy lần bấm, mấy lần đổi trang? Bớt được bước nào: máy điền sẵn, bấm thẳng vào chỗ cần sửa, làm ngay tại chỗ?
- U20 [B] Nhìn có biết chỗ nào bấm được và bấm xong ra gì không? Có chỗ trông bấm được mà không bấm được, hoặc ngược lại không?
- U21 [B] Làm xong có biết chắc là đã lưu không? Lỡ tay thì quay lại thế nào, có về đúng chỗ đang đứng không?

**Nhìn có dễ không**
- U22 [B] Có khó nhìn không: chữ nhạt trên nền tối, hai màu gần giống nhau, bảng sít, khung lồng khung, phải cuộn ngang? Xem ảnh cả màn 1440 và 1280. ("Màu 2 line trong chart vẫn hơi có tí không oke lắm")
- U23 [B] Đặt cạnh các trang khác có lạc không: chỗ đặt tên trang, nút, cỡ chữ, màu? Khác thì được gì cho người dùng? ("cảm giác mỗi trang này bị lạc quẻ")
- U24 [B] Với dữ liệu khó nhất còn đọc được không: chưa có gì, rất nhiều chặng, tên dài, nhận xét dài, thiếu điểm, nhiều Case cùng lúc?

**Có đáng đổi không**
- U25 [Đ] So với bản đang dùng: việc nào nhanh hơn, việc nào chậm đi, thao tác nào mất? Không việc nào nhanh hoặc rõ hơn thì không đổi.
- U26 [Đ] Nếu đang vội mà gặp màn này, bạn có muốn dùng không? Trả lời một câu, chê thẳng. ("người dùng nhìn thế này chỉ muốn đập máy đi thôi")
