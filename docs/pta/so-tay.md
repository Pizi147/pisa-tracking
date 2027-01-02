# Sổ tay luật PISA Tracking (16/12)

Cách đọc: mỗi dòng = **mã** luật · nguồn · vì sao. Bản này KHÔNG đổi luật nào, chỉ gom và gộp chỗ trùng. Hai nguồn nói khác nhau về cùng một điều thì lấy lời mới hơn; chỗ còn phải hỏi chủ SP ghi [MT n] (xem `bao-cao.md` mục 2). Chi tiết hình ảnh (màu, cỡ chữ, badge, thành phần) vẫn nằm ở `DESIGN.md` (NH → V → G); luật nghiệp vụ ở `plan.md` 1.6.

## A. Nghiệp vụ cốt lõi
- **A1** Luật nghiệp vụ đã chốt nằm ở bảng `plan.md` 1.6 (N…): tra bảng bằng `grep -n "^| N" plan.md` trước khi viết luật vào plan, prompt hay mockup, không viết theo trí nhớ · CLAUDE.md; N8 27/10 · PTA từng quên, bị hỏi "bạn quên hả?".
- **A2** Thứ tự khi các nguồn nói khác nhau: (1) luật nghiệp vụ, quyết định chủ SP (lời mới hơn thắng) và phần nghiệp vụ / quyền / chống mất dữ liệu của Rulebook → (2) khung mockup đã duyệt → (3) kế hoạch PR, đặc tả, `DESIGN.md` → (4) skill · CLAUDE.md 20–21/10 · tránh mỗi nơi một ý.
- **A3** Không tự đổi luật nghiệp vụ. Không tự thêm luật hay điều kiện chặn khi diễn giải lời chủ SP · CLAUDE.md; thi thật 27/10 · chủ SP gắt 2 lần vì "thêm luật lung tung".
- **A4** Những luật PTA hay làm sai (chỉ là con trỏ; nội dung đúng ở `plan.md` 1.6, bộ nhớ `luat-nghiep-vu-hay-quen`):
  - thi thật không tự kết thúc lộ trình;
  - N8: nhận xét không bắt buộc, không có nhận xét thì Case cần "Mô tả", S chéo giao GV phụ trách S;
  - N78: tuyến chưa sinh việc khi bước đầu chưa xác nhận;
  - N38: vắng không có việc "xếp lại";
  - QL ngang hoặc hơn QT về nghiệp vụ;
  - 5 luật overhaul, việc TVV, S chéo theo kỹ năng hồ sơ GV (CLAUDE.md).

  Nguồn: 08/10 → 28/11 · đều bị chủ SP nhắc lại nhiều lần.

## B. UX và giao diện
**Nguyên tắc**
- **B1** UX là hàng đầu. Mọi thiết kế, prompt, code hay lần rà PR đều nhìn từ từng vai trước khi bàn cách làm: ai mở màn, để làm gì, thấy gì, cần thấy gì, chỗ nào thừa / thiếu / chưa hợp lý. Rà theo nhóm câu U (`docs/pta/cau-hoi-logic.md`) · 17/12 · đúng luật nhưng người dùng vẫn lạc (N242–N245). Mọi màn, mọi mockup và màn chỉ để xem: trả lời thêm U9–U26, tra bảng "Dùng khi nào" ở đầu `cau-hoi-logic.md` (N357).
- **B2** Nghĩ tới đầu ra trước. Việc không ảnh hưởng đầu ra thì không thêm bước, câu hỏi, trạng thái hay điều kiện chặn · luật cứng 08/10 · workflow gọn, không ai bị kẹt.
- **B3** Mặc định làm điều hiển nhiên, không hỏi lại (vd đổi mốc lớp thì bài dời theo) · 08/10 · bớt thao tác.
- **B4** Trước mỗi quyết định về workflow, trả lời 6 câu: việc từ đâu ra · ai làm, ai chốt, ai cần biết · cần thông tin gì · đầu ra là gì · bước nào bắt buộc · sửa sai bằng đường nào · 11/10 · không thêm bước "cho đủ quy trình".
- **B5** Chấm phương án bằng tình huống thật (số bước, số lần chuyển trang, nhập lại, thiếu dữ liệu, lô lỗi một phần), rồi đưa MỘT khuyến nghị kèm lý do · 11/10 · không bày nhiều lựa chọn.

**Thao tác**
- **B6** Làm thẳng trên ô sẵn có: gõ "-" là vắng, xoá "-" là hết vắng; tẩy điểm + Lưu là xoá. Chưa thật cần thì không thêm nút riêng, kho khôi phục hay màn xem trước. Khuyến nghị bản tối giản, kèm bảng rủi ro · 06/10 · chủ SP bác PR-BV vì phức tạp.
- **B7** Bấm vào đâu sửa ngay ở đó, không thêm nút ("Sửa", "Gia hạn"…). Thao tác ít dùng cho vào ⋯; không có menu ⋯ chỉ chứa một mục · N97 30/11; N37 06/11 · chủ SP: "SỬA LẠI HẾT CHO TÔI".
- **B8** Gộp về thao tác sẵn có thay vì thêm nút mới (quay lại / học lại = Chuyển lớp) · 08/10 · ít nút.
- **B9** Ít bộ lọc: Công việc chỉ còn phạm vi + vài chip + một dải tab; cuộn dài cũng được · N93 30/11 · 5 tầng lọc bị chê "dày kinh khủng".
- **B10** Làm tại chỗ: mở panel / hộp ngay trên trang đang làm, chỉ chuyển trang khi cần không gian lớn. Tách nút làm việc với link xem hồ sơ. Quay lại về đúng nguồn (bộ lọc, tab, vị trí cuộn). Không panel lồng panel · 11/10; G4, G5, V19 · không mất chỗ đang làm.
- **B11** Hộp nhỏ mở ngay dưới nút vừa bấm · N250 16/12 · mắt không phải đi tìm.
- **B12** Có quyền sửa việc của người khác thì bấm là làm ngay trên cùng form, không qua panel đọc trung gian · N88 30/11 · bớt một bước.

**Lưu, sửa sai, trạng thái**
- **B13** Không khoá cứng. Xoá / bỏ / đổi trạng thái đều có Hoàn tác, khôi phục được về sau và lịch sử "ai · lúc · trước → sau". Xoá là xoá mềm. Chỉ khoá khi đó là luật nghiệp vụ thật · 21/10; 06/11 · người dùng không bị kẹt.
- **B14** Ô lưu ngay: không có nút Huỷ sửa; rời ô mà không đổi gì = thôi. Hiện "✓ Đã lưu · Hoàn tác" ngay tại ô, không dùng toast. Ô vẫn sửa lại được, không tự đóng · 13/11; 07/12 · sửa lại chính là đường lui [MT 11].
- **B15** Chỉ hỏi xác nhận khi hậu quả lớn, và nêu đúng đối tượng bị ảnh hưởng. Bị chặn thì nói lý do + bước tiếp, đặt lý do ngay tại nút · 11/10; 06/11 · không chặn mà không giải thích.
- **B16** Trạng thái phải rõ: đang lưu / đã lưu / lỗi / nháp / đã chốt. Không báo xong khi chưa lưu. Không làm mất chữ đang gõ · 11/10 · chống mất dữ liệu.

**Chữ và ký hiệu**
- **B17** Chữ trên màn ngắn: nhãn 1–3 từ, không câu giải thích dưới nút / ô. Mockup dùng đúng chữ sẽ hiện trên web · 05/10; plan 1.1 · chữ dài trông buồn cười.
- **B18** Không chú thích / lưu ý tĩnh. Vẫn giữ: lưu ý cần thiết (hậu quả, bước kế, ràng buộc, chỗ dễ sai), lỗi, lý do chặn, trạng thái lưu, câu khi ô rỗng · 07/11 · màn rối chữ.
- **B19** Không có dòng phụ lặp lại thông tin của hàng trên · 27/10 · chủ SP: "QUÁ THỪA THÃI".
- **B20** Trợ giúp = nút "?" đầu trang. Không đặt ⓘ trong panel; "?" trong panel chỉ khi panel che đầu trang hoặc mở kiểu popup · L15 07/12, thay V6 / NH5 / 07/11 [MT 4].
- **B21** Không dùng ký hiệu ↗. Tên HV, mã lớp, chip lượt tự là link · 28/10 (G6) · ký hiệu thừa.
- **B22** Một khái niệm một tên:
  - "việc chính", không "việc cha";
  - "HV", không "em";
  - "nhóm", không "lô" (N252 16/12: "nghe thiếu chuyên nghiệp", thay đồng loạt, `kiem-chu-em` chặn);
  - Thi = thi thật; Test = MT / Progress / Final….

  Nguồn: N96, N89, G2 · nhất quán.
- **B23** Trạng thái lặp trên nhiều dòng (chưa / nháp / xong) thể hiện bằng dấu nhìn: ✓ xanh, viền vàng nét đứt, để trống. Có aria-label, hình khác nhau, không chỉ khác màu · N98 30/11 · chữ "chưa", "nháp" không giúp gì.
- **B24** Mỗi dòng là các trường tách bằng · hoặc cột, không viết thành câu. Bớt badge: dòng việc tối đa 2 chip, tối đa một điểm màu nổi · 12/12; NH1, NH3 · dễ quét mắt.
- **B25** Dòng việc không ghi "ai giao" · N94 · người giao xem trong panel.
- **B26** Thời gian: ưu tiên mã tuần `W2 OCT`, luôn trên một dòng. Ngày chỉ dùng cho hạn cụ thể, ngày thi, ngày sinh, nhật ký · 30/09; 20/11 · dễ đọc.
- **B27** Hạn: hiện ngày dd/mm/yy, CHỈ tô màu chữ (thường / vàng sắp / đỏ quá), không ⚠, không vòng tròn, không ghi chữ "Quá hạn n ngày" · chủ SP 21/12, N308 (thay "quá hạn thêm ⚠" 16/12); NH4; V22 [MT 2, 17].

**Ô nhập, bảng, số**
- **B28** Ô ngày ở mọi nơi: ô gõ được + nút lịch (`ONgay`), không có hàng nút "Hôm nay · Hôm qua" · 06/10 · gọn.
- **B29** Mọi chỗ chọn tên / lớp / HV / người đều là ô tìm + chọn · N45 14/11 · danh sách dài.
- **B30** Ô nhập nhìn rõ, khác chữ chỉ đọc · N136 03/12. Điểm band luôn có một chữ số thập phân ("7.0") · N53. Tên HV không bao giờ bị cắt "…", hạn chế xuống dòng · N55.
- **B31** Cột bảng / lưới cân hết bề ngang: cột tên co giãn, các cột số rộng bằng nhau, cột cuối sát mép phải. Không để thừa một khoảng ở cột cuối; bảng ít cột thì thu khung lại · NH9 24/11 · chủ SP: "nói rất nhiều rồi".
- **B32** Không đặt điều khiển trong tiêu đề bảng; công cụ bảng ở hàng riêng ngoài khung · G9.
- **B33** Báo cáo thuần: báo cáo / Phân tích không lồng việc, không có cột quá hạn. "Toàn bộ" chỉ có ở Phân tích · G8, G10.
- **B34** Số trên trang = số dòng trong panel (cùng hàm, cùng tập dữ liệu). Việc đã xong thì không nơi nào còn báo chờ / quá hạn · G7; 11/10 · một số liệu một nguồn.
- **B35** Một nghĩa một dáng: ô số = mở tại chỗ; chữ + "›" = đổi trang. Một danh sách chỉ có một kiểu mở · G4, G6.
- **B36** Giao diện theo vai đi cùng quyền ở máy chủ · 11/10. Đọc bảng, dùng bàn phím và màn 375 đều phải tốt; vùng bấm ở 375 ≥ 44 px · 11/10; NH2.

**Panel việc, Case**
- **B37** Mọi loại việc dùng MỘT khung panel: Phụ trách · Hạn · Theo dõi, phần riêng của loại việc, Tuyến, Việc con, Bình luận, Nhật ký. Việc xong / đóng / dừng vẫn đủ nội dung, chỉ thêm một dòng trạng thái, vẫn sửa và Hoàn tác được. Cấm màn rỗng "Việc đã đóng" · N251 16/12; N185; N238 · chủ SP: "nói bao nhiêu lần".
- **B38** Hoàn thành là một nút bật / tắt. Chỉ ba khối chữ: Mô tả việc chính · Mô tả việc con · Kết quả / ghi chú. Không có ô Tiến độ hay Trạng thái · N100, N113 · đồng bộ, ít chữ.
- **B39** Mọi việc con có nút "Quay lại việc chính" và khối Tuyến. Không hiện khối rỗng ("Chờ xử lý 0", "Hạn: Chưa có hạn") · N212; N242 17/12 · người dùng không biết mình đang ở đâu.
- **B40** Bước Tuyến: bấm vào dòng = bung tại chỗ đủ thông tin; bấm vào tên = mở panel, có nút ‹ · N95.
- **B41** Panel rộng 60 %, không cuộn ngang ở 1440 / 1280 / 375. Dải tab nhóm và nút không trượt ngang · N101, N111 [MT 3].
- **B42** Khẩn: nhãn chữ nhỏ "Khẩn" cùng họ với nhãn SOS, đứng trước ngày hạn. Không dùng ⚡, không nhãn đỏ đặc to · N102 · chủ SP chê "xấu kinh hồn".
- **B43** Một HV có SOS = một dòng, không lồng việc con bên dưới · N139. Mô tả việc do máy tự sinh luôn trình bày gọn, đẹp · N156.
- **B44** Case → Phương án → Kết quả PA là một tuyến trong một thân Case (`CasePanel`), không xé thành các mục rời. Mini Test là kết quả của PA · 01/12 · chủ SP: "không hiểu đang nhìn cái gì".
- **B45** Cột, chip kỹ năng luôn theo L · R · W · S, ai mở cũng như nhau. Không đổi vị trí cột, mục, nút theo người xem · N622 02/01 · chủ SP: "đừng thay đổi những thứ như vậy". Ngoại lệ đã chốt: lớp KET, PET (29/11), dải điểm trong Mô tả SOS (03/12).
- **B46** Không thêm dòng phụ người đọc phải tự giải nghĩa, kiểu "4 → 4 kỹ năng". Trước khi thêm một dòng phụ: người mở màn đọc một lần có hiểu không, có làm gì khác đi vì nó không; không thì bỏ · N624 02/01 · chủ SP: "tôi không hiểu thôi đừng thêm những câu như vậy nữa".
- **B47** Trong một dòng mỗi thông tin một lần. Mọi dòng giống nhau thì ghi ở đầu panel hoặc dòng nhóm, dòng dưới chỉ ghi phần khác. Thêm chữ vào component dùng chung thì mở mọi nơi gọi xem nơi đó đã tự ghi chữ ấy chưa · N627 02/01 · chủ SP: "vừa dài dòng mà vừa lặp lại".
- **B48** Cột ngắn (lớp, người, hạn, trạng thái) rộng vừa đúng chữ đang hiện, không đặt px cứng cạnh cột co về 0; chỗ còn lại cho tên HV và tên việc. Soi cả 1650 và 1920 có mở panel · N628 02/01 · chủ SP: "chỗ thì thừa đầy ra chỗ thì co rúm lại".

## C. Mockup và PR giao diện
- **C1** Màn / luồng mới hoặc đổi bố cục phải có mockup HTML trong `thiet-ke/`, được chủ SP duyệt TRƯỚC khi code: 1440 (không cần 375 — mọi vai dùng máy tính, chủ SP 16/12), chế độ tối, đủ các trạng thái khác nhau, đúng chữ thật, ghi rõ nằm ở đâu. Chưa có thì dừng lại và soạn mockup · 06/10; CLAUDE.md · không tự chế giao diện.
- **C2** Đổi chữ, thêm nút / ô theo mẫu có sẵn, dời vị trí nhỏ: không cần mockup, chỉ mô tả bằng chữ · plan 1.3b · tiết kiệm.
- **C3** Nền mockup vẽ đúng web hiện tại (chụp web main làm nền), chỉ vẽ phần thay đổi, ghi "phần trang không đổi" · 12/12 · để session code khỏi sửa lung tung.
- **C4** Mockup dựng trên nền cũ phải soát lại mọi luật N mới hơn ngày của nền · 06/12 · v34 vẽ lại việc con SOS đã bỏ ở N139.
- **C5** Session vẽ mockup lập bảng "ý trong file yêu cầu → chỗ trong mockup". PTA tự rà từng ý trước khi gửi chủ SP; điểm critique cao chưa chắc đúng ý · 03/11 · chủ SP chán mockup audit.
- **C6** Cổng critique: nhắm ≥ 35/40. Đã chạm 30 thì sửa thêm tối đa 2 vòng, sau đó chỉ cần không còn lỗi P0/P1. Bảng trong mockup là bảng đơn giản (hàng · cột). Dữ liệu demo hợp lý theo luật · 27–28/10.
- **C7** Mockup đã duyệt thắng luật giao diện cũ hơn ngày duyệt. Quyết định mới trái với mockup → sửa mockup · 20–21/10 (G1).
- **C8** PR giao diện là NÂNG CẤP:
  - giữ mọi thao tác đã có;
  - sửa đồng bộ cả phần mockup không vẽ (panel, hộp, popover, chân lưu, trạng thái rỗng / lỗi);
  - gặp xung đột → ghi [XM] và hỏi, không tự bỏ;
  - khop-khac.md có bảng thao tác TRƯỚC → SAU.

  Nguồn: 22/10 · Hồ sơ lớp từng mất Nhập điểm, + Case.
- **C9** Hài hoà hai phía. HÌNH ẢNH (màu, nền, viền, độ đậm, cỡ chữ, khoảng cách, cân đối) theo mockup thật sát, so tầng nền bằng `getComputedStyle`. TÍNH NĂNG theo luật + plan. Lệch hình ảnh mà không có lý do là lỗi · 28–29/10 · chủ SP chê "nửa mùa".
- **C10** Cổng PR đổi bố cục:
  - một màn một PR;
  - bảng truy vết khung → thành phần → ảnh (có dòng BỎ / GIỮ);
  - ảnh cặp toàn trang;
  - ≥ 90 % KHỚP, đây chỉ là mức sàn, vẫn phải rà theo vai.

  Nguồn: 20–21/10 [MT 12].
- **C11** (N392, 23/12: chỉ làm SAU khi chủ SP duyệt đợt, một lượt; thắng câu dưới) Trước khi gửi ảnh: BẤM THỬ từng loại việc theo từng vai, kể cả QT, bằng kịch bản Playwright tự viết (mở panel, bấm bước tuyến, định dạng, Khẩn, sửa hạn) · N126 02/12 · ảnh tĩnh không bắt được lỗi thao tác [MT 7].
- **C12** (N392, 23/12: chỉ làm SAU khi chủ SP duyệt đợt, một lượt; thắng câu dưới) PR đụng panel việc: rà bằng ma trận loại việc × vị trí (việc chính / việc con / dòng con trong lô) × trạng thái × vai, trên bản chép thật. Prompt phải ghi N251 · 17/12; 16/12 · vá từng ca thì vẫn lọt.
- **C13** Chụp ảnh CẢ MÀN (danh sách + panel) ở 1440 / 1280 tối (không cần 375 từ 16/12), với việc ít cột lẫn nhiều cột, kể cả trạng thái rỗng của từng tab × vai · 24/11 · ảnh cắt riêng panel che mất lỗi.
- **C14** Soi từng chi tiết:
  - dò từng cột của MỌI bảng trong ảnh, kể cả phần ngoài phạm vi PR;
  - ✕ / ⋯ lệch không quá 1 px (đo bằng `getBoundingClientRect`, kèm ảnh zoom);
  - chip không tràn, không đè;
  - xem cả trạng thái rê chuột.

  Nguồn: 14–15/11, 08/12 · chủ SP phải tự bắt.
- **C15** Chỗ xấu hiển nhiên (chữ xuống dòng lạ, cột hẹp) thì sửa luôn, không treo [XM]. Chỉ hỏi khi phải đổi thao tác hoặc luật · 20/11.
- **C16** Không commit ảnh duyệt PR. Ảnh để ở scratchpad hoặc `docs/anh/` (đã gitignore); PTA gom thành trang ảnh (artifact). `khop-khac.md` vẫn commit · 08/12 · repo từng nặng ~30 GB.
- **C17** (N336, chủ SP 22/12 · thay bản 02/12) Giao diện đi một tuyến, skill `thiet-ke` gọi đầu tiên. Bốn loại việc:
  - A · sửa nhỏ: không mockup, không critique; dựng → máy kiểm → soát → duyệt;
  - B · màn / luồng mới, đổi bố cục: đủ 8 bước, mockup hai phương án (C19);
  - C · trang giới thiệu, app mới: đủ 8 bước, Hallmark dẫn hướng hình ảnh;
  - D · đổi hẳn diện mạo: đủ 8 bước, 2–3 hướng khác nhau về bố cục.

  Trước khi vẽ (loại B, C, D): `intent:journey` (luồng) · `intent:organize` (menu, nhóm, tên gọi) · `intent:wireframe` (bố cục) · `intent:fortify` (rỗng, lỗi, đang tải, rất nhiều dữ liệu), rồi `21st` `find` xem 2–3 mẫu thật, mỗi mẫu mượn một điều (N482). Vẽ xong: ba vai soi (C23) rồi mới gửi chủ SP.

  Vai: Intent = người và việc · 21st, Astryx = tham chiếu · `DESIGN.md` / Hallmark = hướng · impeccable = dựng và `critique` · Hairline = hình trạng thái rỗng · dataviz = biểu đồ · unslop = mắt soát cuối. Máy kiểm: `kiem.mjs <tệp vừa sửa> --tu 1280 --bo 63,19` (63 = dấu "·" trong dòng phụ, 19 = gạch dài: PISA đã chốt dùng), thêm `--render` cho mockup HTML.
  Danh sách KHÔNG dùng: xem K15.
- **C17b** unslop là bước mắt soát cuối của MỌI việc có giao diện (chủ SP 20/12, N288): đọc `references/signs.md` ở chế độ polish, sửa trong phạm vi PR. Điều lớn hơn phạm vi thì vẽ trước | sau cho chủ SP, duyệt rồi mới làm.
- **C18** Session code không chạy impeccable `init` / `document` / `hooks on` / `install|update`. PRODUCT.md và DESIGN.md chỉ session planning tạo. Không commit `.impeccable/`. PR có sửa giao diện gõ `/ponytail lite` đầu phiên · CLAUDE.md.
- **C19** (N336, chủ SP 22/12 · thay "tinh chỉnh, không làm lại") Diện mạo hiện có là mặc định, không phải lệnh cấm. Màn mới / đổi bố cục vẽ ① đúng hệ và ② vượt khung, kèm khuyến nghị; ② không hơn ① thì nói thẳng và chỉ đưa ①. Chọn ② → sửa `DESIGN.md` trước, đổi cả app thành một đợt, không để một màn lạc hệ. PR sửa nhỏ giữ nguyên hệ.
- **C21** (N399, 24/12: xong HẾT mọi đợt trong hàng mới bấm, một lượt chung; thắng câu dưới) Xong mỗi phần có giao diện / logic workflow: chạy skill `nguoi-dung-bam-thu` TRƯỚC check đầy đủ. Một agent Opus (bản mới nhất) KHÁC người code, không đọc code trước khi bấm, tự dựng tình huống trên bản chép (ai tạo việc gì cho ai → nhận tin → làm → sau khi làm → đổi ý → thời gian trôi), bấm mọi vai đụng tới ở 1440 / 1280, chấm ổn / khó / thừa / thiếu / lỗi kèm ảnh; thấy sai ngoài luồng thì bấm tới gốc và góp ý. Session tự sửa chỗ hiển nhiên trong phạm vi; "cần thiết / nâng cấp" gửi chủ SP; ngoài luồng → Việc để sau. Qua đêm chủ SP bảo chạy: PTA chạy cả bộ `tinh-huong.md` · chủ SP 16/12 · người code tự chấm vẫn lọt chỗ khó / thừa. **Bấm thử 3 mức (chủ SP 16/12):** ① ĐỦ (agent `nguoi-dung-bam-thu`, mọi vai, vòng đời việc) chỉ cho PR đụng Công việc / tuyến / sinh việc / chuông / quyền / panel việc / sự kiện HV; ② GỌN (không agent: session tự bấm đúng màn vừa sửa với vai bị ảnh hưởng + ảnh 1440 / 1280) cho PR chỉ đổi hiển thị một màn; ③ KHÔNG BẤM (chỉ check + số đo trước / sau) cho PR tốc độ, tài liệu, phép kiểm, máy chủ không vai nào thấy khác. Kế hoạch PR / đề bài session ghi rõ mức.
- **C20** Mọi prompt mockup / PR giao diện chép các câu: cột cân (B31), ✕ / ⋯ (C14), ít chữ (B17–B19), N251 nếu đụng panel · 24/11; 14/11 · lỗi lặp lại.
- **C22** Mockup gửi chủ SP là tệp HTML mở được ngay, mỗi trang một tệp, tên tệp nói rõ trang nào, đầu trang ghi đang xem bản nào, bấm được các chỗ chính. Không gửi ảnh mockup rời; ảnh trước / sau của PR code vẫn gửi như E1 · N455, 25/12.
- **C23** Ba vai soi mockup TRƯỚC khi gửi chủ SP (N482, 25/12), chỉ cho việc lớn, **chỉ lần đầu**: chủ SP góp ý thì sửa đúng ý rồi gửi luôn, không soi lại theo vai (N494, chủ SP cho sửa luật 26/12, N517 ⑩):
  - Vai: **GV** (GVCN và GV bộ môn) · **TVV** · **Lead** (Head; thêm Lead TVV khi việc của TVV). Màn không dính vai nào thì bỏ vai đó, nói rõ.
  - Một agent Opus KHÔNG phải người vẽ, lần lượt từng vai, mở và bấm thật tệp HTML. Chỉ đưa: tệp mockup, hồ sơ vai (`.claude/agents/nguoi-dung-bam-thu.md`, `tinh-huong.md`), việc vai đó cần làm. Không đưa kế hoạch hay lý do thiết kế.
  - Mỗi vai trả lời: mở ra có biết ngay phải làm gì không · thiếu gì · thừa gì · việc chính mấy lần bấm, vướng ở đâu · bấm xong ai cần biết có biết không · màn rỗng, lỗi, rất nhiều dòng có dùng được không.
  - Xếp **chặn việc / vướng / góp ý**. Tự sửa hai mức đầu nếu không trái luật, chỉ soi lại chỗ đã sửa. Gửi chủ SP mockup kèm bảng: vai nào vướng gì, đã sửa gì, còn gì cần quyết.

## D. Code, PR, check, RAM
- **D1** Tạo nhánh mới từ `origin/main` mới nhất; một PR một session. Migrate để ở tệp riêng `server/src/migrate/<tênPR>.ts` · plan 1.2.
- **D2** Worktree chỉ tạo trong `.claude/worktrees/<tên-nhánh>`. Mỗi session chỉ ghi trong worktree của mình. Hai PR đụng cùng tệp thì xếp nhánh chồng và chạy một check · CLAUDE.md; 11/11 · hook chặn ghi chéo.
- **D3** Kế hoạch:
  - `writing-plans`, tối đa 200 dòng;
  - điểm cần chủ SP quyết → `brainstorming` hỏi trước;
  - làm từng Task ngay trong session (`executing-plans`, không `subagent-driven-development`), theo TDD, gặp lỗi lạ dùng `systematic-debugging`.

  Nguồn: plan 1.2, 1.3b · tiết kiệm token.
- **D4** Dùng `karpathy-guidelines` ở mọi session có viết / sửa / rà code hoặc viết kế hoạch PR (prompt phải ghi tên skill). `ponytail` luôn bật mức full · CLAUDE.md 11/10.
- **D5** Không bao giờ bớt: kiểm tra dữ liệu nhập, xử lý lỗi chống mất dữ liệu, phân quyền, bảo mật. Việc kế hoạch đã ghi thì làm đủ, không cắt theo YAGNI. Ghi các chú thích `ponytail:` vào mô tả PR; chạy `/ponytail-review` trước khi mở PR · CLAUDE.md.
- **D6** Session code commit WIP sau mỗi bước xong. Cập nhật `ban-giao-<tên>.md` trước khi xin lượt check và trước khi dừng · plan 1.3c 07/12 · compact không làm mất việc.
- **D7** Chỉ `git add <tệp>`; fetch + gộp origin/main trước khi commit; soi `--stat` xem có tệp ngoài phạm vi không · 15/11 · #1734 suýt xoá 82 tệp mockup.
- **D8** Gộp commit theo đúng thứ tự: fetch → rebase origin/main → kiểm is-ancestor → reset --soft → commit. Thấy tệp lạ thì dừng · 02–03/12 · #2592 gỡ nhầm #2591 [MT 19].
- **D9** Lúc đang làm chỉ kiểm tệp vừa sửa (phép kiểm liên quan, `tsc`); việc nhỏ của một đợt không tự chạy check đầy đủ, việc cuối gộp cả đợt mới chạy (N482, F19). Session code chạy `npm run check` đầy đủ trước khi mở PR, sau khi đã đưa nhánh lên origin/main mới nhất; lượt này tính là check chung · 31/10; 16/11; trang-thai [MT 15].
- **D10** Chỉ báo check "đạt" khi thấy dòng EXIT 0 VÀ mọi bước kiem-* sau phần máy chủ đều qua Từ Đợt 29: dòng cuối `CHECK ĐẠT` và bảng giờ liệt kê đủ bước. Chia hai máy: `PISA_SO_NHOM=6 PISA_CHI_NHOM=1,2,3` và `=4,5,6`; chỉ tính là một lượt đủ khi cả hai đạt, dòng `NỬA …` cùng commit, số tệp cộng lại bằng tổng · 05/11; 26/11 · từng báo sai 2 lần.
- **D11** RAM:
  - cả máy chỉ chạy 1 check mỗi lúc, ngày cũng như đêm (chủ SP duyệt 26/12, từ #3530): một lượt mở tới 6 tiến trình nhỏ, tự chờ khi RAM trống dưới 2,2 GB, cả lượt khoảng 8 phút; máy đang bận thì đặt `PISA_LUONG=2`;
  - PTA xếp lượt (bỏ ô `pisa-slot`, chủ SP 16/12); sau một loạt merge chạy thêm 1 check trên main lúc máy rảnh (chủ SP 16/12); tối đa 4–5 session cùng lúc; tắt dev server / Playwright ngay khi chụp xong.

  Nguồn: 03/12, 17/12, 26/12 · máy từng còn 0,2 GB [MT 1].
- **D12** Check chết chập chờn (0xC0000005, malloc, OOM / 127): gói chết tự chạy lại một lần (#3530), chết nữa thì đỏ → chạy lại (từng bước nếu cần), không merge. Phép kiểm gói (vd multer) đỏ → `npm ci` trước khi kết luận · 31/10; 05/11.
- **D13** Khi check đang chạy:
  - không đổi nhánh, không sửa tệp;
  - không đưa worktree cho agent khác (agent rà chỉ đọc bằng `git show` / `git diff`);
  - không dừng check giữa chừng để thêm PR.

  Nguồn: 29/10, 05/11, 11/11 · kết quả check hỏng.
- **D14** Mỗi bước dài có timeout tối đa 4–5 phút. Quá 10 phút không tiến triển thì dừng và báo; session im quá 20 phút thì PTA hỏi · 02/12 · một lượt chụp ảnh từng treo 35 phút.
- **D15** PR đụng trạng thái / hoàn tác / lịch sử / migrate: thử trên bản chép thật `mig.sqlite` (chép ra rồi dùng, không ghi vào bản gốc) và báo số ca thành công · 07/11 · seed khác bản chính.
- **D16** Mọi kế hoạch PR có dòng "Tốc độ + compute": ít request, ít câu SQL, không N+1. Đường gọi nhiều phải ghi số đo trước / sau. Giữ trần ở `tocDoDuong.ts`. Không cần lo số dòng đọc Turso · 23/11; 30/11 [MT 10].
- **D17** Thêm chỉ mục cho câu SQL không có ORDER BY: chỉ mục khoá theo id, hoặc sắp xếp lại trong JS; đo bằng `do-ban-chep.mjs` trên bản chép · 12/11 · thứ tự dòng bị đổi.
- **D18** Kỹ thuật:
  - biên dịch bằng `tsc`, không dùng tsx / esbuild để chạy TS; import ghi đủ đuôi `.ts`;
  - `npm run build:server` sau khi sửa máy chủ;
  - Turso: không dùng tham số đặt tên, UNION tối đa 20 vế, tối đa 900 tham số;
  - mốc tính hạn dùng `nowNghiepVu()`;
  - giữ phần nhớ câu lệnh trong `db.ts` (libsql rò bộ nhớ).

  Nguồn: plan 1.4–1.5; CLAUDE.md.
- **D19** Mỗi session dùng một cặp cổng riêng `PORT` / `WEB_PORT` và mở web bằng `<tên>.localhost` · plan 1.4 · tránh đè phiên đăng nhập của nhau.
- **D20** Chụp ảnh trong worktree: chép `@fontsource` vào node_modules của worktree và kiểm `document.fonts` trước. Chụp ảnh "trước": commit WIP trước, khôi phục bằng tên nhánh · 03/11; 07/11.
- **D21** Mô tả PR tối đa 30 dòng. PR đụng Công việc / tuyến / sinh việc / chuông / quyền / migrate có bảng `mã câu | trả lời | phép kiểm` · plan 1.2; N222.
- **D22** Tệp tạm (log, PR nháp, ảnh thô) chỉ để trong scratchpad; lỡ ghi ra D:\Github hay repo thì tự xoá. Chỉ tắt tiến trình theo đường worktree / cổng của mình · 22/11; 20/10.
- **D23** Sửa plan.md bằng công cụ Edit (giữ LF). Trước khi merge PR tài liệu, chạy `git diff --numstat` · 19/11; 09/12 · CRLF làm đổi cả tệp [MT 16].

## E. Merge và deploy
- **E1** (N439, N441, 24/12; thay "chỉ merge khi chủ SP nói") Code vào main chưa lên web, nên PTA tự gộp, cả ban đêm: PR không đổi hình (sửa lỗi có luật sẵn, tốc độ, phép kiểm), báo một dòng · PR giao diện đúng khung chủ SP đã duyệt, so ảnh khớp thì gộp rồi gửi ảnh · PR tài liệu, gom một lần cuối lượt làm hoặc khi phiên khác cần đọc. Vẫn chờ chủ SP: luật nghiệp vụ mới hoặc đổi luật · ai được xem, sửa gì (ngoài điều đã duyệt trong kế hoạch) · xoá hoặc chuyển dữ liệu thật · khung màn mới, đổi bố cục · deploy · việc tốn tiền.
- **E2** Điều kiện merge: rà đạt · check EXIT 0 · GitHub báo MERGEABLE · numstat không có tệp lạ. PR đổi số liệu HV thật thì giữ lại, kèm câu SQL · 08/10; 03/11. **Main nhích trong lúc chờ (N439):** chỉ thêm tài liệu → gộp luôn · thêm code không trùng tệp → chạy dựng + `tsc` + `kiem-*` + phép kiểm tốc độ, gộp, rồi check đầy đủ main ngay, đỏ thì sửa trước khi gộp PR kế · trùng tệp, hoặc đụng quyền, xoá, Hoàn tác, chuyển dữ liệu → check đầy đủ trước.
- **E3** Rà mặc định = đọc diff + xem ảnh. Chỉ rà sâu (`/security-review`, `/code-review high`) khi PR đổi quyền, có thể mất dữ liệu / có migrate, sửa luồng chính hoặc logic máy chủ lớn · plan 1.3; CLAUDE.md.
- **E4** Lỗi tìm ra khi rà → gửi thẳng session đang giữ tệp đó để sửa, không hỏi chủ SP. Sửa xong gọi ReportFindings với `fixed` · 02/12 [MT 20].
- **E5** Merge không dùng `--delete-branch`. Mẫu lệnh: `gh pr merge N --squash --match-head-commit <sha> && [state = MERGED] && git push origin --delete <nhánh>`; chờ GitHub báo CLEAN trước khi merge; không bao giờ nối bằng `;` · 06/12; 08/12 · từng xoá mất worktree và nhánh.
- **E6** PR mở thẳng vào main. PR xếp chồng phải đổi base sang main trước khi merge; cuối đợt lọc PR có base ≠ main · 12/11; plan 1.5.
- **E7** Tự gỡ xung đột (`run.ts`, `plan.md`: giữ cả hai bên); merge xong `git pull` thư mục chính · 08/10.
- **E7b** Thư mục chính (planning) luôn đứng ở `main`; lưu tài liệu thì rẽ nhánh ngắn → PR → merge → về `main` và xoá nhánh trong cùng lượt · chủ SP 22/12. Tài liệu quan trọng PTA tự lưu và gộp ở mỗi mốc, không hỏi (chủ SP 23/12: "cứ lưu vào kho, đừng hỏi lại"); chỉ tài liệu, PR code vẫn chờ chủ SP; ảnh `docs/anh/` không lưu.
- **E8** Không nhắc tới deploy. Chủ SP bảo thì mới đưa hướng dẫn từng khối · 02/11.
- **E9** PTA không bao giờ chạy `deploy --prod` / `--context production` hay chạm vào DB `pisatracking`; đó là bước tay của chủ SP · plan 1.4.
- **E10** Các bước deploy:
  1. sao lưu (`sao-luu`);
  2. migrate trên `mig.sqlite` — chạy thử trên bản chép trước;
  3. `nap-so`;
  4. tạo DB mới;
  5. `khoi-phuc` sang DB mới;
  6. `chep-kho-tep`;
  7. `env:set` rồi `env:get`;
  8. `deploy --prod`.

  Nguồn: 16/10, 12/11, 11/12 · không migrate thẳng trên Turso.
- **E11** Bảng / cột nằm trong câu đăng nhập hoặc câu phiên phải có trên DB mới TRƯỚC khi mã mới chạy. Không deploy preview trên DB chưa migrate · 30/10; TL-NEN · thiếu là mọi request lỗi 500.

## F. Làm việc với chủ SP và PTA
- **F1** Nói với chủ SP bằng tiếng Việt đơn giản, ngắn: nói theo cái thấy trên màn trước, tên tệp sau. Ở chat vẫn phải giải thích đủ hiểu · 05/10; plan 1.1.
- **F2** Hỏi gộp một lần, tối đa 4 câu, mỗi câu có phương án + khuyến nghị. Đủ tự tin thì tự quyết và liệt kê "tôi đã tự quyết" · plan 1.1.
- **F3** Ghi rõ đâu là hiện trạng đã kiểm, lỗi chủ SP báo, yêu cầu đã chốt, đề xuất hay câu hỏi. "Đề xuất" chưa phải là đã duyệt · 11/10.
- **F4** Chủ SP nhắc / bảo gì → ghi vào plan.md + kế hoạch PR NGAY trong lượt đó. Mọi [XM] / "PR riêng" / "để sau" chép vào Việc để sau · 30/10; 28/10 · "liên tục sót".
- **F5** PR chờ duyệt → gửi ảnh cặp + nút duyệt trong cùng lượt. Mỗi báo cáo ghi ai đang chạy việc gì; việc cần chủ SP đặt lên đầu · 21/11 · chủ SP: "đừng bị động".
- **F6** Session planning tên "PTA Plan"; session con nhắn "sẵn sàng rà" tới tên này · 17/10; 15/11.
- **F7** Việc xong làm bỏ chặn việc khác → PTA tự giao ngay · 16/12. Việc mới = session mới với prompt ngắn mà đủ, không dồn vào session cũ · 30/10.
- **F8** Mọi prompt / `start_session` ghi model + effort + phương án B (Sonnet). Luôn bản mới nhất của dòng model, có bản mới thì dùng luôn, không hỏi (chủ SP 25/12: "lúc nào có model mới nhất thì chọn chứ"); luật ghi tên dòng, `start_session` truyền mã đầy đủ. Brainstorm, UX, mockup, kế hoạch, quyền, dữ liệu: Opus · high. Code logic, dựng theo mockup: Opus · medium (B: Sonnet · high). Sửa nhỏ, phép kiểm, tài liệu: Sonnet · medium. Fable dùng được cho planning lớn. Session con không tự mở session con khác · 30/10; 13/11; 01/12.
- **F9** Prompt phụ thuộc PR chưa merge thì giữ lại (ban ngày). Qua đêm thì mở trước, kèm câu "chờ PTA nhắn" · 15/10; 27/10 [MT 14].
- **F10** Chỉ mở được session ở lượt chủ SP nhắn. Qua đêm: mở hết session ngay ở lượt chủ SP bảo "chạy"; mọi session cùng chế độ Auto · 27/10; 20/10.
- **F11** Session con xong (PR đã merge) → archive ngay; còn PR chờ duyệt thì giữ. Không archive nhóm "LMS - Phong" · 16/11; 10/12.
- **F12** Dọn worktree TRƯỚC khi giao việc. Trước mỗi lần xoá, so cwd trong `list_sessions`; giữ worktree của session chưa archive · 07/11; 29/10 · từng xoá trúng 3 session.
- **F13** PTA không commit / push WIP hộ session con; chỉ ghi trạng thái vào `trang-thai.md` · 13/12.
- **F14** Sau compact / session mới: đọc `trang-thai.md` (planning) hoặc `ban-giao` (code), rồi `git log` + `gh pr list` trước khi làm. Tóm tắt lệch thì tin tệp + git. `trang-thai.md` tối đa 80 dòng, ghi đè ở mỗi mốc · 07/12.
- **F15** Không cài thêm plugin / skill khi chưa hỏi chủ SP · CLAUDE.md · mỗi plugin luôn bật đều tốn token.
- **F16** Chủ SP bảo "chỉ đánh giá + kế hoạch" thì không tự sửa web. Rà khách quan, không bảo vệ thiết kế cũ, kể cả của chính mình · 20/10.
- **F17** Tiết kiệm token: báo cáo session code tối đa 15 dòng; planning trả lời ngắn, không chép lại diff; đọc tệp lớn bằng grep / từng đoạn · plan 1.3b, 1.3c.
- **F18** Câu hỏi của session con về hết PTA Plan: session con không hỏi thẳng chủ SP, không để nút / câu hỏi ở phiên mình, gom vào báo cáo cuối lượt kèm đề xuất. PTA tự trả lời câu kỹ thuật, câu đã có luật và câu nhỏ theo khuyến nghị, ghi vào `docs/pta/pta-da-quyet.md` để chủ SP xem một lượt trước deploy (N439); câu thuộc phần "Vẫn chờ chủ SP" ở E1 đưa về chat ngay trong lượt; mỗi báo cáo có mục "Đang chờ bạn" · N309, 21/12.
- **F19** Kế hoạch viết đủ trước, rồi chia thành việc nhỏ hợp lý, mỗi việc một phiên: bảng chia việc ghi rõ làm gì, tệp được sửa / cấm sửa, nền, mở khi nào; hai việc chạy cùng lúc không chung tệp; việc cuối gộp cả đợt, một check, một PR; bấm thử để tới khi xong mọi đợt (K13, N399). Các việc chung một tệp thì để một phiên · N386, 23/12. Không bắt chủ SP bấm thẻ: lượt chủ SP nhắn thì PTA mở thẳng mọi việc sắp làm được; phần phải chờ phần khác thì mở sẵn, dặn phiên tự chờ tới khi phần trước vào main (có tệp bàn giao của nó trên `origin/main`), tối đa 6 giờ. Lượt tự động app không cho mở phiên: nhắn giao tiếp cho phiên trên máy cùng mạch, hoặc agent phụ trong worktree riêng · N485.
- **F20** Phiên planning KHÔNG BAO GIỜ tự cất khi chủ SP chưa nói; chỉ phiên khác mới tự cất khi PR gộp xong ("những session khác thôi, session plan không bao giờ tự archive khi tôi không nói gì"). App từng tự cất phiên khi PR gộp; 26/12 chủ SP không muốn phải ghim, đã TẮT mục đó (`auto_archive_on_pr_close`), không tự bật lại. Phiên planning không cần ghim. Phiên code trên máy xong thì PTA tự cất; phiên cloud PTA không cất được thì báo chủ SP · chủ SP 24/12, 26/12.
- **F21** Phiên planning tự bàn giao sang phiên mới sau **20 lần nén hội thoại, muộn nhất 25**; sớm hơn nếu ba lần nén liền mỗi lần quá 60 giây; hoặc hết một ngày làm. Làm cả khi chủ SP đang nhắn ở phiên đó, không hỏi (N481). Từ lần 15 viết sẵn `ban-giao-pta.md`; chuyển ở mốc vừa xong một bước, PR đang rà dở thì ghi vào tệp cho phiên mới rà tiếp. Đếm: `grep -c '"subtype":"compact_boundary"' <tệp transcript>`. Căn cứ, đo phiên 25/12: 39 lần trong 5 giờ, từ lần 27 cứ 2 đến 6 phút một lần, mỗi lần nén từ 35 giây lên 80 đến 189 giây, bản tóm tắt dài gấp ba (ngưỡng cũ 40, N440).
  1. Phiên cũ ghi đè `ban-giao-pta.md` (việc dở, phiên con + id, câu chờ chủ SP, tệp dùng tiếp), cập nhật `trang-thai.md`, gộp PR tài liệu, dừng tiến trình nền của mình.
  2. Mở phiên mới tên "PTA Plan", Opus bản mới nhất, thư mục chính, đề bài là khối "Lời mở phiên" trong `ban-giao-pta.md`. App không cho mở ở lượt đó thì đưa thẻ hoặc lời dán cho chủ SP.
  3. Phiên mới bật Remote Control cho mình (`set_remote_control` "self", chủ SP 26/12: đi vắng vẫn theo dõi được), đọc tệp, kiểm git và PR, rồi nhắn phiên cũ "đã nhận" kèm việc đang dở.
  4. Phiên cũ đổi tên mình thành "PTA Plan cũ dd/mm", nhắn từng phiên con đang dở: từ nay báo cáo, hỏi, xin duyệt ở id phiên mới. Phiên cloud nhắn bằng id `session_…`; phiên không nhắn được thì ghi tên vào tin để phiên mới tự theo.
  5. Phiên mới cất phiên cũ. Không cất được thì bước 4 vẫn phải xong. Đây là trường hợp duy nhất phiên planning được cất mà không hỏi (ngoại lệ của F20) · N440, chủ SP 24/12.
- **F22** Việc PTA tự làm không hỏi (N439): cất phiên xong, dọn nhánh, chọn cloud hay máy, chọn model + effort, giao PR kế trong kế hoạch chủ SP đã cho chạy · N441, 24/12.
- **F23** Giữ phiên planning nhẹ (N481). Phiên đầy nhanh vì: vừa nén xong đã kín khoảng 170 nghìn trên 265 nghìn token (công cụ, luật, danh sách skill, chữ của skill đã gọi), rồi đọc lại ghi chép và mã nên lại đầy.
  - Không tự đọc ghi chép dài, mã, diff, ảnh hàng loạt: giao agent phụ, nhận báo cáo tối đa 15 dòng.
  - Quyết gì ghi ngay vào một tệp ngắn; sau khi nén chỉ đọc tệp đó, không đọc lại nguồn.
  - Skill đã gọi bị nạp lại sau MỌI lần nén: PTA chỉ gọi skill thật cần; vẽ mockup, `code-review`, `security-review` để agent phụ hoặc phiên khác gọi.
  - Kết quả lệnh cắt ngắn (`head`, `cut`), ảnh ghép thu nhỏ.
- **F24** Quy trình một việc lớn, mỗi bước một skill làm chủ (N482, chủ SP duyệt 25/12). Loại nhỏ và loại lỗi: CLAUDE.md "Một việc đi thế nào". Bản dùng chung mọi dự án trên máy chủ SP: `~/.claude/quy-trinh.md`; khác nhau thì luật kho này thắng.

  | # | Bước | Skill | Phải ra được |
  |---|---|---|---|
  | 1 | Nhận ý, hỏi rõ | `superpowers:brainstorming` | câu hỏi gộp một lần, tối đa 4, mỗi câu có đề xuất (F2) |
  | 2 | Nghĩ UX trước khi vẽ | `thiet-ke` gọi đầu tiên → `intent:journey`, `organize`, `wireframe`, `fortify` | bảng theo vai: mở để làm gì, cần thấy gì trước, thừa / thiếu gì |
  | 3 | Xem mẫu thật | `21st` (`find`) | 2–3 mẫu, mỗi mẫu mượn một điều; màn đã có mẫu trong app thì bỏ |
  | 4 | Mockup | `DESIGN.md` · biểu đồ: `dataviz` · chữ: `intent:articulate` | HTML bấm được, nền đúng web, đủ trạng thái (C22) |
  | 5 | Soi mockup | `kiem.mjs --render` → `impeccable critique` + `unslop` → ba vai (C23) | hết lỗi chặn việc, có bảng ba vai |
  | 6 | Chủ SP duyệt | | mockup + bảng, một lần |
  | 7 | Kế hoạch, chia việc | `superpowers:writing-plans` + `karpathy-guidelines` | mỗi việc: làm gì, tệp được / cấm sửa, chờ việc nào, model + effort (F8, F19) |
  | 8 | Session con làm | `karpathy-guidelines` + `ponytail` · logic: `superpowers:test-driven-development` · giao diện: `impeccable`, `kiem.mjs`, `unslop` | phần chạy được, ảnh màn vừa sửa |
  | 9 | Rà từng phần | đọc diff so kế hoạch · lớn: `/code-review high` · quyền: `/security-review` (K30) | đạt, hoặc lỗi gom gửi một lần |
  | 10 | Xong mọi đợt | `nguoi-dung-bam-thu` một lượt (K13) → sửa gom → check → gộp → dọn phiên, ghi bài học | báo chủ SP: trên màn đổi gì, còn chờ gì |

  - Duyệt mockup ở bước 6 cũng là duyệt bản thiết kế mà `brainstorming` đòi. Không dùng `superpowers:subagent-driven-development`: thay bằng session con. Skill nào phiên không có thì làm tay bước đó và nói rõ.
  - Lỗi khó: bấm nút không ăn, màn hiện sai trạng thái → `click-path-audit`; lỗi cũ quay lại → `ai-regression-testing`; lỗi bị nuốt → agent `silent-failure-hunter` (gói `phong-bo-sung`, phiên nào không có thì bỏ qua).
- **F25** Ultracode / Workflow nhiều agent: chủ SP cho PTA tự dùng khi thấy hợp lý (25/12: "dùng ultracode khi nào thấy hợp lý nhé"). Hợp: việc lớn, đan xen, cần đọc nhiều chỗ, soát chéo, rà PR lớn; cả lúc lên kế hoạch lẫn lúc code. Việc nhỏ, việc một màn thì không. Trên máy chủ SP lệnh nặng vẫn theo K20.
- **F26** PTA Plan không tự sửa mã, dù nhỏ: lên kế hoạch đủ, chia việc, giao session con. Luật giao diện thì PTA tự ghi vào tài liệu · N626 02/01.

## G. Bẫy kỹ thuật (đã gặp — đừng lặp)
- **G1** Bản chính có cột `ACTION` / `KEY` viết hoa, seed thì không → phép kiểm xanh mà bản thật lỗi 409 · 07/11 → D15.
- **G2** Dev server trong worktree bị 403 phông → ảnh hiện phông dự phòng, trông "xấu" · 03/11 → D20.
- **G3** prMulter đỏ do node_modules cũ · 05/11 → D12.
- **G4** `gh pr merge --delete-branch` xoá luôn worktree đang giữ nhánh · 06/12 → E5.
- **G5** Lệnh merge nối bằng `;` xoá nhánh của PR merge hỏng → PR tự đóng · 08/12 → E5.
- **G6** `reset --soft` lên main đã tiến → gỡ nhầm thay đổi của PR khác · 02–03/12 → D8.
- **G7** Worktree cũ + `add -A` → xoá tệp mới trên main · 15/11 → D7.
- **G8** plan.md bị đổi sang CRLF (do autocrlf) → diff cả tệp · 19/11; 09/12 → D23.
- **G9** `git checkout HEAD -- <thư mục>` ghi đè phần sửa chưa commit · 07/11 → D20.
- **G10** PR xếp chồng merge vào base cũ, check chung vẫn xanh · 12/11 → E6.
- **G11** Chỉ mục mới đổi thứ tự dòng của câu không có ORDER BY · 12/11 → D17.
- **G12** TaskStop chỉ giết lớp bash bên ngoài; `run.js` vẫn chạy mồ côi · 29/10 → D13.
- **G13** App đặt session mới vào thư mục worktree tên cũ · 07/11 → F12.
- **G14** Lỗi chỉ lộ trên Turso (tham số đặt tên, UNION > 20 vế, SQLITE_BUSY) · plan 1.5 → D18.
- **G15** Giờ thật lọt vào dữ liệu demo → hạn trôi theo ngày chạy · 24/10 → D18.
- **G16** Cookie `localhost` dùng chung mọi cổng → các session đè phiên đăng nhập của nhau · 03/11 → D19.
- **G17** Revert rồi merge lại nhánh cũ không đưa code vào; phải revert chính commit revert · 08/10 · plan 1.5.
- **G18** GitHub Desktop cất tệp chưa commit vào stash khi đổi nhánh → commit + push ngay · plan 1.5.
- **G19** PR tài liệu đã merge trước khi kịp đẩy thêm commit → kiểm state trước khi đẩy · plan 1.5.
- **G20** Session con bị máy chặn force-push → gộp main bằng merge · trang-thai [MT 19].
- **G21** Turso chỉ nhận câu lệnh sâu tối đa 100 tầng, libsql ở máy cho 1000: đạt ở máy vẫn có thể lỗi 500 trên bản chính. `server/src/tests/doSau.ts` đỏ khi câu quá 95 tầng; sửa bằng cách nối bảng (JOIN, UNION ALL) thay vì lồng thêm EXISTS / SELECT, vế lồng sâu để cuối chuỗi AND · plan 1.5, sự cố 02/01/2027.

## H. LMS (pisa-lms — Phong làm Task + TVV)
- **H1** LMS là pisa-lms của anh Huy (PO). Phong chỉ phụ trách Task + TVV; khi nói về LMS gọi là "Task", không gọi "Công việc" · 07/12.
- **H2** Trong pisa-lms: không push, không deploy, không áp migration; làm xong thì gửi gói `.bundle` theo CLAUDE.md của pisa-lms mục 3; tên nhánh bắt đầu `phong/` · bộ nhớ toàn máy.
- **H3** App pisa-lms trên máy dùng DB thật:
  - chỉ thử bằng tài khoản có tên chứa "demo";
  - Claude không gõ mật khẩu;
  - task thử chỉ giao cho tài khoản demo;
  - không chạy script ghi dữ liệu.

  Nguồn: 07/12; bộ nhớ toàn máy.
- **H4** Gói .zip để ở `D:\Download\Claude stuff\Pisa tracking web\goi-phong\<việc>-<ngày giờ>`; gói bỏ chuyển vào `cu` · 07/12; 09/12.
- **H5** Session kế hoạch LMS chỉ làm plan và rà; code thì giao session con, tự chọn model + effort · 08/12.
- **H6** Không archive session "Tracking - LMS Plan" và nhóm "LMS - Phong" · 10/12.
- **H7** Ý L… mới: từ 09/12 làm ở Tracking. Tệp luật LMS (`docs/chuyen-giao-lms/luat-cong-viec.md`) vẫn giữ. Phần ngoài Task / TVV gửi anh Huy quyết · 07/12; 09/12.
- **H8** Giao diện Task ở LMS trình bày gần giống Tracking nhưng giữ tính năng hay của LMS, dựng bằng component + token của LMS · 08/12.
- **H9** Quyết định sau họp 7/12:
  - Lead TVV / Lead BPXL làm bằng cờ trên vai có sẵn;
  - người theo dõi mặc định điền sẵn trong form;
  - có nút tạo bản sao task;
  - chỉ người theo dõi xem được task, Head giữ quyền xem toàn cơ sở;
  - tự thêm GVBM;
  - người giao task chính được sửa subtask.

  Nguồn: 09–10/12.
- **H10** L42 không áp cho LMS: TVV vẫn thấy SĐT + thông tin phụ huynh, chỉ không bắt nhập · 09/12.
- **H11** Đề xuất Task ở LMS phải chừa chỗ cho Task tự sinh từ các tuyến Progress và từ sự kiện điểm mock. Chưa code phần chuyển Progress khi anh Huy chưa chốt · 07/12.
