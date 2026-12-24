# Bàn giao Đợt 26: ghi vắng bằng dấu "-" (N410)

Nhánh `claude/dot-26-ghi-vang`, đã gộp main tới `28c59e157` (có Đợt 25a, 25b, 25c, N420, N424, N425). Sáu việc của `ke-hoach.md` xong mã và phép kiểm. Check đầy đủ trên `40dc68102` (đã có bản sửa lỗi PTA rà): đủ mọi bước của `npm run check`, nửa máy chủ và nửa web chạy song song, cả hai EXIT 0; 9.035 phép máy chủ, 98 phép tốc độ, 5 phép SQLD đều đạt. Sau đó gộp thêm Đợt 25b (chỉ vướng dòng đăng ký ở `run.ts` và `en.ts`, giữ cả hai bên): kiểu, phép kiểm của Đợt 26, Đợt 25b và các nhóm liên quan đều đạt, chưa chạy lại check đầy đủ. Check đầy đủ chạy lại một lần sau khi giao diện mới vào main. Không migrate, không đổi luật dời / huỷ, không đổi quyền, không thêm chuông, không chạm DB thật. Dữ liệu thử là dữ liệu giả tự nạp.

Đang chờ: nhánh `giao-dien-dong-bo` vào main, rồi gộp main lần nữa (thử gộp trước: chỉ vướng `shared/i18n/en.ts` và `web/src/index.css`), chạy lại `npm run check`, chụp ảnh (`ke-hoach.md`, mục "Xong là gì"), chuyển PR sang sẵn sàng duyệt.

## Từng việc

| Việc | Commit | Kết quả | Phép kiểm |
|---|---|---|---|
| 1 · Nói trước kết quả | `f013609e9` | Luật thuần `shared/domain/vang.ts`; máy chủ gắn `vangRa` vào ô nhập được mà chưa có điểm (Nhập điểm, Mock, Kế hoạch Test) | D26-1a…1e |
| 2 · Ô điểm lớp thường | `ca3266b16` | Tuần mới: ô trống + "vắng W2 SEP". Tuần cũ: "-" + "→ W3 SEP". Xoá trống ở tuần mới không gỡ vắng. Nút nổi "Vắng → …" dưới ô đang có con trỏ | D26-2a…2c |
| 3 · Mock | `86fa6917b` | Nút "Vắng → …" trong hộp nhập điểm; ⋯ "Bỏ vắng, về …" ở cả tuần thi bù | D26-3a, 3b, 4e |
| 4 · ⋯ và Kết quả lớp thường | `0c2f82d3d` | "Bỏ vắng, về …" có Hoàn tác; "Vắng → …" mở hộp nhỏ tại ô; cột bảng nửa màn | D26-4a…4d, 4f |
| 5 · Hộp kỹ năng của Admin | `14fa9af77` | Vắng mở hộp nhỏ ngay dưới nút, dòng đầu nói kết quả; dưới chip tuần có "vắng W…" | D26-5a…5c |
| 6 · Số "Vắng" lớp thường | `5a5dbac66` | Hàng lớp thường có "Vắng · n HV", bằng đúng số hàng khi bấm lọc | D26-6a, 6b; LTQ-5 |

**Số câu SQL** (bộ demo sạch, trước → sau): không đổi ở đâu cả. `/ke-hoach-test/lop?branchId=1` Admin 9 → 9, QL 8 → 8, GV 9 → 9; `/ke-hoach-test/thuong/17` 13; `/ke-hoach-test/ft/3` 12. Ô điểm không thêm câu nào. Không nâng trần nào ở `tocDoDuong.ts`.

**Rà mã một lượt sau sáu việc** (agent rà, mắt mới): bốn lỗi đã sửa, mỗi lỗi có phép đỏ trước rồi xanh.
- Hoàn tác "Bỏ vắng" quá giờ hoặc của người khác từng rơi về đường ghi "-" thường, có thể huỷ bài. Nay từ chối, không đổi gì (D26-4b).
- Hộp Mock: bấm "Vắng → …" khi đang gõ nhận xét thì mất nhận xét. Nay gửi kèm (D26-3a, 4e).
- Hộp kỹ năng: bấm ngoài khi hộp vắng nhỏ đang có Lý do thì cả hộp đóng, mất chữ. Nay hộp ở lại (D26-5c).
- Nút trong hộp Mock không tới được bằng Tab. Nay tới được.

**PTA rà và thử trên bản chép (24/12):** một lỗi, đã sửa.
- Lớp thường, môn đã vắng rồi bị Huỷ điểm: "Bỏ vắng" mở lại môn (như trước), nhưng Hoàn tác không trả lại "Đã huỷ", bài lại thành việc phải chấm. Nay Hoàn tác trả đúng dòng lịch, dòng điểm, lượt và chip như trước khi gỡ (D26-4f, đỏ trước rồi xanh). Trạng thái cũ nằm trong nhật ký của lần gỡ, không thêm câu SQL ở đường đọc lưới.
- Cùng chỗ đó: môn vừa bị người khác huỷ sau lần gỡ thì Hoàn tác bị từ chối, không âm thầm mở lại môn (D26-4f).

## Làm khác kế hoạch

1. **Bảng nửa màn, bốn môn cùng sửa:** ô 92, cột 100, Kết quả 134 (kế hoạch 98 / 106 / 120). Cộng theo kế hoạch ra 684, khung chỉ có 677, ô S bị cắt mép và chữ "✗ Chưa đạt 58%" không vừa cột.
2. **⋯ ở bảng nửa màn** nằm góc trên phải ô, không xuống tầng dưới: tầng dưới bị nút "Vắng → …" che và làm hàng nhảy.
3. **Hoàn tác "Bỏ vắng" quá giờ, của người khác, hoặc khi ô đã có điểm** đều bị từ chối, không đổi gì. Kế hoạch (dòng 81) coi quá giờ là không có cờ, tức là ghi "-" thường: có thể huỷ bài hoặc cất mất điểm.
4. **Ai gỡ được dấu thì Hoàn tác được lần gỡ của mình** (`duocGoDau`). Không đổi quyền. Dấu trả lại ghi người và giờ của lần Hoàn tác.
5. **Hộp Mock:** mục "Vắng" ở ⋯ còn khi hộp không có nút (ô đã có điểm vẫn ghi vắng được như trước).
6. **Hồ sơ Mock** cũng đưa `vangRa` vào hộp kỹ năng; kế hoạch chỉ nêu Kế hoạch Test. Thiếu thì cùng một hộp nói hai kiểu.
7. **Tên môn trong hộp nhỏ** dùng chữ ngắn ("huỷ bài L") như mockup k4, ở mọi nơi mở hộp.
8. **Dải số của BPXL:** ô "Vắng tuần này" đếm theo loại lớp đang xem, ba ô kia vẫn chỉ Fast Track, để số bằng đúng danh sách bấm ra. BPXL phải đổi loại lớp mới thấy số của loại kia.
9. **GV Speaking** chỉ thấy MT0 ở lớp thường, nên số vắng = 0 và lưới không có cờ (LTQ-5). Gửi thì lộ HV vắng Progress / Final mà GV đó không được xem.
10. **Đếm vắng không thêm câu SQL.** Kế hoạch cho thêm một câu và nâng trần 1. Tổng quan của Admin cũng gọi danh sách lớp này và đang sát trần, nên phần đếm vắng nối vào câu "HV chưa có bài" sẵn có (`UNION ALL`).
11. **Câu "Lớp đã kết thúc: huỷ bài L"** trong hộp nhỏ: kế hoạch không nêu ca này.
12. **D26-5b và D26-4e xanh ngay từ đầu**, vì phần máy chủ đã đúng sẵn.
13. **Chữ số ô nửa màn 16 px**, mockup vẽ 17: 17 không có trong thang chữ (K-CHU-1, `prChuThi`).
14. **`prOv11a` OV11a-5 đổi câu kiểm:** câu cũ đòi nút luôn ghi "Vắng" (LUAT-34), N410 thay bằng "Vắng → …".

## Quyết định nhỏ khi làm

- Lớp thường không gắn `vangRa` khi bài đã dời mà tuần mới chưa tới, hoặc đã "không dự thi" ở tuần đó. Gõ "-" lúc đó vô hại như trước.
- Nút nói tuần theo luật chung. Tuần thật có thể nhảy tiếp khi tuần kế đã có MT khác (N130); câu báo sau khi ghi nói tuần thật.
- Mock không có `vangRa` khi ô đã có điểm, đã huỷ, hoặc đã vắng ở chính tuần đó; hộp dùng câu chung cũ.
- Gõ lại "-" ở ô "-" của tuần cũ khi tuần mới đã tới vẫn dời tiếp (hành vi cũ).
- Dời tay về đúng tuần có dấu thì ô "-" không in "→" chính tuần đó; điểm của tuần đó thắng dấu.
- Bảng rộng không in "→ W3 SEP" dưới ô vì dòng dưới tên đã nói "Đã dời sang …". Ô đã có điểm không in "vắng …", chữ hiện khi rê chuột có nói.
- "Bỏ vắng" ở Mock không kèm tuần khi bài đã huỷ vì vắng, hoặc khi task Writing kia đã có điểm. Quản lý đã dời sau lần vắng thì nhãn vẫn nói tuần cũ; câu báo sau khi gỡ nói tuần thật. Muốn nhãn đúng cả ca này phải thêm câu SQL cho từng ô.
- Đang gõ điểm thì nút trong hộp Mock ẩn mà giữ chỗ, hộp không co.
- "Bỏ vắng, về …" ở ⋯ lớp thường hiện cả khi xem tuần cũ lẫn tuần mới, cho giống Mock.
- Lớp thường chỉ hỏi "lớp đã kết thúc chưa" khi có ô cần nói kết quả, không hỏi sẵn cho mọi lượt.
- Hộp ghi vắng nhỏ đã gõ Lý do thì bấm ngoài hay Esc không đóng, để không mất chữ.
- `prDl` DL-2: thêm `vangRa` vào danh sách trường ngoài băm. Băm cũ khớp y nguyên, tức mọi trường khác không lệch.

## Biết mà không sửa

- `regular.ts` (~1423) tính tiến độ môn theo `demoToday()`, không theo ngày truyền vào. Mọi nơi gọi thật đều truyền ngày của máy nên app không sai; phép kiểm phải đặt `demo_date`.
- MT0 của lớp thường không hiện "vắng W…" ở hộp kỹ năng của Kế hoạch Test.
- Lớp thường: nút có thể nói "Vắng → W4" mà máy chủ từ chối vì vượt đợt kế tiếp. Chỉ hiện câu lỗi, không đổi dữ liệu.
- Vắng nối W2 → W3 → W4 chỉ giữ dấu của lần cuối. Muốn giữ đủ phải migrate.
- "-" ở một task Writing cất điểm của task kia (luật cũ); Hoàn tác trả lại.
- Vài phép D26 phần giao diện so chữ trong mã nguồn, không mở trình duyệt.
- Hồ sơ lượt lớp thường: cột Lịch đã có chữ "vắng" (N383, giữ), dưới ô có thêm "vắng W2 SEP".
- Kế hoạch Test xét quyền ở mức lớp, nên GV bộ môn không có `vangRa` ở đó. Ở Nhập điểm thì có.
- Hoàn tác "Bỏ vắng": tin "vắng lần 2" của GVCN gửi lại đúng khoá cũ, không phải chuông mới.
- Gỡ "Không dự thi" không có Hoàn tác riêng.
- Hoàn tác "Bỏ vắng" ở môn đã huỷ: chip về "Đã huỷ", nhưng câu báo vẫn là câu ghi vắng thường ("dời sang …").
- Cột Kết quả nửa màn trống khi chưa đủ điểm (N98), như cũ.
- Nút Vắng của kỹ năng ở tuần chưa tới vẫn mờ, như cũ.
- Bản impeccable trong plugin `thiet-ke` xuống dòng kiểu Windows nên `sh` không chạy. Đã chạy bằng bản có sẵn trong repo (`.claude/skills/impeccable`).

## Để bấm thử cuối

**GV (lớp thường)**
1. Nhập điểm: đặt con trỏ vào ô trống, bấm nút nổi "Vắng → …"; gõ dở một số rồi bấm ra ngoài; gõ "-" rồi Tab liên tục qua ba ô.
2. Sang tuần mới: ô trống có "vắng W…", xoá trống rồi rời ô (không được gỡ vắng), gõ điểm.
3. ⋯ "Bỏ vắng, về …" rồi Hoàn tác; làm lại khi tuần mới đã có điểm (không có Hoàn tác).
4. ⋯ "Vắng → …": gõ Lý do, Esc, bấm ngoài, rồi Ghi vắng.
5. Kế hoạch Test, Lớp thường: bấm số "Vắng" của một lớp, rồi "Bỏ vắng" khi đang lọc.

**GV (Fast Track)**
6. Hộp Mock: "Vắng → …" lần 1, sang tuần thi bù ⋯ "Bỏ vắng, về …"; ghi vắng lần 2 (nút đỏ, bài huỷ); gõ nhận xét rồi bấm "Vắng → …", nhận xét phải còn.

**Admin**
7. Kế hoạch Test, hộp kỹ năng: bấm Vắng, gõ Lý do, Ghi vắng thật (phiên này mới mở hộp, chưa ghi); Esc đóng hộp nhỏ trước, hộp kỹ năng còn mở.
8. Bảng nửa màn bốn môn cùng sửa, 1440 và 1280.

**Quản lý, BPXL**
9. Kế hoạch Test, Lớp thường: số "Vắng" ở hàng lớp và ở dải số bằng số hàng bấm ra.

## Đã thử trên bản chép (K22, PTA làm 24/12)

Phiên cloud không có bản chép nên PTA thử và báo lại: 38 ô vắng thành ô trống kèm "vắng W…", 75 ô không dự thi vẫn "-", Hoàn tác "Bỏ vắng" 5 ô về đúng, người khác Hoàn tác bị từ chối. Lỗi môn đã huỷ (mục "PTA rà") tìm ra ở lượt này; bản sửa chưa thử lại trên bản chép.
