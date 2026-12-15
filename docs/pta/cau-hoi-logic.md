# Bộ câu hỏi logic (chủ SP duyệt 14/12 — N222)

Dùng khi lập kế hoạch, code và rà mọi PR đụng tới: Công việc, tuyến việc, sinh việc, chuông / Nhắc việc / badge, sự kiện HV, quyền, migrate.

Cách kiểm mỗi câu:
- **[M]** máy kiểm được. PR phải có phép kiểm: bất biến chung `prN222BatBien` nếu đã phủ câu đó, nếu chưa thì phép kiểm riêng của PR.
- **[B]** bấm thử Playwright theo vai, ảnh để ở scratchpad.
- **[Đ]** trả lời bằng lời trong mô tả PR.

## Cách dùng
1. **Prompt PR** (PTA): ghi nhóm áp dụng, tra ở bảng dưới.
2. **Mô tả PR** (session code): bảng `mã câu | trả lời | phép kiểm / ảnh`.
   - Câu không áp dụng: ghi "–" và lý do một dòng.
   - Còn câu chưa trả lời được thì PR chưa xong.
3. **Rà** (PTA): đối chiếu bảng.
   - Câu [M] phải có tên phép kiểm.
   - Câu [B] phải có ảnh hoặc log bấm thử.
4. Loại việc mới phải tự lọt vào bất biến chung. Đếm loại việc từ nguồn, không dùng danh sách chép tay. Không thêm ngoại lệ khi chưa hỏi PTA.

| Thay đổi | Nhóm |
|---|---|
| Sinh việc mới / sửa nguồn việc (worklist, giao việc) | A, B (nếu có tuyến), F, H |
| Tuyến / việc con | B, D, E, U |
| Gộp / lô nhiều HV | C, H, U6, U7 |
| Panel / màn Công việc | D, E, F2, H3, U |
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
- D4 [B] Ở 375 và nửa màn có bị cuộn ngang hay cắt nút không?
- D5 [B] Mở lại việc đã xong có xem và sửa được không (N142)?
- D6 [M] Việc đã xong mở lại có thấy ĐÚNG tuyến của lần đó (đủ bước · ai · ngày · bước còn mở) và nội dung đã làm không? KHÔNG được lùi về tuyến chung "Tạo việc · Máy → Thực hiện", không câu rỗng kiểu "chờ 0 · mới sẽ hiện ở đây" (N212, N238).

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

## U. Rõ ràng panel / tuyến (chủ SP 17/12 khuya — N242–N245: "không hiểu tôi đang ở đâu, làm cái gì")
- U1 [B] Mở việc bất kỳ (1440 + 375): trong 3 giây thấy VIỆC CỦA TÔI là gì và NÚT CHÍNH để xong, không cuộn.
- U2 [M][B] Panel có đúng MỘT khối tuyến — không tuyến lồng theo từng em, không cột chấm tuyến trong bảng em.
- U3 [B] Trong tuyến, bước "việc này" khác hẳn các bước khác (đang làm của người khác / xong / chưa tới), không chỉ bằng màu — mọi loại tuyến.
- U4 [M] Đúng MỘT lối vào tuyến, cùng chỗ, cùng tên ở mọi panel / dòng trong lô.
- U5 [M] Không khối rỗng / vô nghĩa: "… 0", "Chưa có hạn", "Không còn … chờ", chữ trạng thái lặp lại dấu ○ / ✓ ("Chưa báo").
- U6 [B] Bảng em trong lô chỉ có cột bước đó cần; cột cạnh tên = lý do của em ("Vi phạm · WL 3", "MT2 · 5.5 / 6").
- U7 [Đ] Gộp (nhiều em / nhiều bước "Cùng lúc" / nhiều lớp): gộp có rõ hơn tách không? Không rõ thì TÁCH.
- U8 [B] Ma trận ảnh CẢ MÀN: mọi loại việc × (việc chính / việc con / dòng trong lô) × (đang làm / đã xong) × vai mở. Thiếu ô = PR chưa xong.
