# Yêu cầu chủ SP gửi 07/12 tối: rà Công việc, Case, lộ trình (soạn 06/12)

Có hai bản. Bản tóm tắt do GPT viết (`D:\Download\Pisa tracking web\261206 -PISA_CRM_Prompt_Claude_06-12.md`, ngoài repo). Bản gốc 16 ý do chủ SP dán 07/12, chép nguyên văn ở mục 2 (tệp này).
Kèm câu chủ SP gửi 07/12: "tạm thời chỉ sửa lỗi và làm những gì bạn cho là cần thiết để app chạy tốt và tính năng + workflow hợp lý trước đã, còn lại thì lưu lại để làm luật, vì chúng ta sắp chuyển giao sang LMS".

Phân loại: `plan.md` mục 4, khối "YÊU CẦU 07/12 + CHUYỂN GIAO LMS". Luật cho LMS: `docs/chuyen-giao-lms/luat-cong-viec.md`.

## 1. Ảnh (10 ảnh, bản demo 14/09/2026; PTA mô tả, ảnh không vào repo)
| Ảnh | Màn | Chủ SP đánh dấu |
|---|---|---|
| 1 | Chấm bài · panel Nhập điểm MB FT 559 | Dòng gộp "MB FT 559 10 HV ^" mở ra các dòng con "8 HV · MT2 W1 DEC". Khó phân biệt dòng con với dòng chính; các trường dính nhau. |
| 2 | Panel SOS · Ngô Bảo Châu (MB FT 101) | Cột giữa của dòng tuyến ghi "Phối hợp SOS · MT2" và "xong khi có Kết quả meeting" (khoanh đỏ). Chữ thừa. |
| 3 | Panel Thực hiện xử lý · Lương Gia Bảo WL3 | Dòng tuyến "GVCN xử lý · đề xuất WL3" (gạch xanh). Đây là kiểu thông tin cần giữ. |
| 4 | Chấm bài · Speaking CN khác · ô chi nhánh | Danh sách chỉ có Mọi CN · Bãi Cháy · Hải Dương · Monbay, thiếu Uông Bí. |
| 5 | Panel Mô tả Case · Lê Hoàng Anh SOS 2 | Khối "Phương án" (chip Bổ trợ 2 buổi/tuần…) nằm trên nút "Xác nhận Case" (gạch xanh), lặp với "Phương án · 1" ngay dưới. Case "chờ xác nhận" mà PA đã như chốt. |
| 6 | Panel Mô tả Case · 5 HV (gộp) | Chỉ có Phụ trách và Hạn. Không có Theo dõi, Khẩn cấp, Nhật ký. |
| 7 | Panel Mô tả Case · Phan Khánh Linh | Có Theo dõi, Khẩn cấp. Nhật ký ở ĐẦU panel. Khác ảnh 6. |
| 8 | Danh sách Phương án (Công việc) | Dòng "Case tự tạo" lẫn dòng có mô tả dài. Thứ tự trường mỗi dòng mỗi kiểu (gạch xanh). |
| 9 | Panel Trao đổi với PH · Vi phạm · RP1 · Lê Quang Huy | Chữ quay lại "‹ Trao đổi với PH · Phối hợp SOS · MT2" còn sót từ việc trước (gạch đỏ). Có dòng "Phụ huynh 0910 023 757". |
| 10 | Panel Xác nhận / sửa cấp bậc vi phạm, mở cạnh danh sách | Các nút bậc bị cắt ở mép phải ("WL…"), panel có thanh cuộn ngang. |

## 2. Bản gốc của chủ SP (nguyên văn)

1. Ảnh 1: phần công việc bên trái vẫn đang hơi khó phân biệt trường thông tin, cho những phần công việc con màu gì để nó rõ hơn và cho thụt vào về phía bên phải hơn một chút.
2. Màu hạn vàng/ đỏ đang hơi chìm trong giao diện sáng, cần làm rõ hơn.
3. Bỏ thông tin liên quan đến phụ huynh đi nhé, không cần nữa, bỏ hết việc cần phải đưa thông tin phụ huynh vào bao gồm tên PH, sđt phụ huynh, tạm ẩn đi.
4. Khi lịch MT của một HV có thay đổi, Head và BPXL sẽ được thông báo, không tạo task.
5. Hệ thống thông báo hiện tại khá ổn nhưng nên có chế đọ push noti hẳn hoi, và ngoài những task ra thì luôn rõ ràng bởi con số rồi, những thông tin liên quan đến task được theo dõi, học sinh mới vào, chuyển lớp hay gì đó tương tự thì cũng nên được thông báo nhé.
6. Danh sách lớp trong HS lớp vẫn đang xếp theo thứ tự loạn xì ngậu hết cả lên, tôi đã bảo là xếp theo tên thật trước rồi đến đệm rồi đến họ mà, từ phải qua trái.
7. Tôi đã nói rồi, những việc liên quan đến SOS không được sinh ra nếu như chưa chốt hết điểm, nếu như xác định là không chấm hủy điểm vì những lý do khác nhau. Ngoài ra, trong panel công việc, ở phần tên công việc trên đầu, ghi rõ SOS mấy theo đúng nhãn dạng badge và sau đó là MT# - Tên HV. Những thông tin của bảng list tasks bên trái vẫn cần gọn, panel công việc thì mới cần kĩ hơn thôi.
8. Ô mô tả việc chính trong các phần việc con vẫn cần làm nổi bật hơn 1 chút, đang hơi chìm.
9. Ảnh 2 + 3: Những chỗ phần khoanh đỏ này không cần một vài thông tin thừa kiểu như vậy, nếu như có quyết định gì mà thông tin khá quan trọng và mới, cần thiết thì mới để hiển thị, như chỗ ‘đề xuất WL3’ ở ảnh 3, đấy mới là cái cần, còn những chỗ khác thông tin bị thừa thãi không cần thiết, bỏ đi
10. Ở các panel công việc hay panel khác, nên nhớ là không cần nút chữ ‘i’ để biết thêm thông tin, vì đã có nút ‘?’ ở trên đầu trang. Ở đâu mà panel che nút đó hoặc popup hẳn thì mới cần nút ‘?’ hiện lên thôi
11. Ảnh 4: Danh sách chọn CN khác khi chấm speaking lại thiếu 1 chi nhánh - Uông Bí? Cái quỷ gì đây?
12. Những học sinh mà thi rồi và bắt đầu lộ trình mới thì mọi thứ reset hết như tôi đã từng nói, case không còn nữa, ý thức không còn nữa, không còn gì cả, muốn xem lại thì vào phần lộ trình học sinh để mà xem chứ
13. Tuyến case vẫn đang có chút vấn đề: (Ảnh 5 6 7 8)
   1. mô tả chưa ghi, nhóm nguyên nhân chưa ghi (và phải chọn được nhiều nhóm nhé) thì việc chặn chưa được xác nhận PA là đúng, nhưng tại sao lại được ghi kết quả PA? Logic ở đâu?
   2. Ngoài ra cần phải tách biệt và rõ hơn nữa phần xác nhận PA/ cập nhật nội dung/ sửa PA với phần kết quả, và mọi thứ cần phải rõ ràng hơn, workflow chuẩn và theo dõi dễ dàng, nó cùng ở một khu vực cũng được, nhưng nếu ở chung 1 khu vực đó thì khi bấm vào ghi kết quả thì cũng có thể back lại ngay trong box nhỏ đó để xem lại mô tả PA, hoặc cho nó thành một dải kéo dài hẳn luôn. THÊM NỮA, cần đồng bộ giao diện Case ở trong phần công việc với lại ở những chỗ khác, HS HV, HS lớp?, vân vân…
   3. Tuyến case - Phương án đang rất thiếu nhất quán và có nhiều vấn đề, lúc thì đổi được người phụ trách, lúc thì không? Lúc thì có chỉnh hạn lúc thì không? Lúc thì  có thêm người theo dõi lúc thì không? Lúc thì có lịch sử, lúc thì không? Và để lịch sử ở cuối nhé không để trên đầu task. Như ảnh 5: Chỗ tôi bôi đỏ rất là khó hiểu? Chỗ có chỗ không có? Và tại sao cần phải có nó? Trong khi PA bên ngay bên dưới, và tiếp tục lại là vấn đề logic, tại sao chưa cập nhật mô tả cho case chưa xác nhận case mà phương án đã chốt
   4. Ảnh 8: Phần bên trái này cần nhất quán và gọn gàng text lại, chỉ cần ghi là ‘case tự tạo’ là được, thông tin thì cái ở bên trên cái ở bên dưới, rất khó hiểu, nhất quán và đồng bộ đi. Ngoài ra, trường thông tin rõ ràng ra, phân loại rõ hơn, nhìn rõ hơn (những chỗ text đều luôn cần xử lý như thế này ở tất cả mọi ngóc ngách của website)
14. Cần tạo tuyến task hợp lý cho những thao tác sau:
   1. Khi chuyển học sinh sang lớp khác: Nếu như tích vào cần bàn giao thì mới sinh ra tuyến công việc. Việc chính là chuyển lớp (mô tả sẽ tóm tắt lại thông tin chuyển, bắt đầu từ ngày nào), việc con sẽ là GV bàn giao, BPXL cập nhật thông tin để xếp lịch, TVV báo về việc chuyển lớp cho HV. Hạn mặc định đều đến cuối tuần hoặc tối thiểu 3 ngày cho tất cả các đầu việc, nếu từ 2 ngày trở xuống thì cho sang tuần sau tương ứng với số ngày tối thiểu.
   2. Khi đổi GV của một lớp: Nếu như tích là cần bàn giao thì mới sinh ra tuyến công việc. Tương tự như 4a nhưng không cần việc cho TVV, vì không liên quan gì đến HV
   3. Khi add thêm học sinh mới hoặc học sinh bắt đầu lộ trình mới: Người thêm vào được quyền lựa chọn có tạo tuyến task cho việc này hay không. Mô tả việc chính sẽ là thông tin cơ bản của HV được format rõ ràng và đẹp, chỉ cần việc con cho GVCN nhận thông tin và BPXL nhận thông tin là được.
   4. Ngoài ra xem còn những việc gì bạn thấy cần tạo tuyến task hoặc task đơn lẻ hợp lý thì hỏi lại tôi nhé.
15. RÀ SOÁT VÀ KIỂM TRA LẠI TOÀN BỘ hệ thống công việc, bấm thử lại hết để xem có lỗi không nhất là khi bấm vào cv ở các tuyến, tôi vẫn hay thoảng gặp lỗi khi bấm vào công việc ở các tuyến nhé.
16. RÀ SOÁT LẠI TẤT CẢ các đầu việc, các phần công việc và xem lại logic, giao diện hiển thị, workflow của chúng đã đủ hợp lý hay chưa:
   1. Các công việc kể cả là máy chủ động giao thì vẫn phải xác định được rõ ai là người đầu tiên bắt đầu tuyến và cho đó là người giao, ví dụ như các xử lý SOS thì thường là GVCN, Bàn giao là Head, Case là do Head giao,...
   2. Cần nhớ những người giao việc đó là những người có thể XÓA CÔNG VIỆC, sửa lại hạn, người phụ trách việc, người theo dõi, kể cả các công việc con,... (cái này áp dụng cho cả tuyến CASE)
   3. Những người giao công việc con trong một công việc chính cũng được sửa thông tin của công việc con như mục 4b.
   4. Hạn của công việc chính luôn là xa nhất, cùng ngày với hạn của công việc con xa nhất theo mặc định, nhưng nếu hạn công việc con thay đổi thì công việc chính không thay đổi theo.
   5. Luôn nhớ là cần phải có đường lui cho tất cả mọi việc, mọi thứ sinh ra được, đều có thể xóa được, rút lại được hay hoàn tác được.
   6. Luôn nhớ là phải đồng bộ UI cho TẤT CẢ CÁC PHẦN DÙNG CHUNG, tất nhiên mỗi công việc đều có UI và cách thực hiện riêng, nhưng có những chức năng dùng chung thì nên đồng bộ, chỗ xóa, chỗ sửa, chỗ hạn, chỗ chọn người theo dõi, người phụ trách, vân vân và mây mây, rà lại và xử lý nhé.
   7. Rà soát lại và tự xem lại luật, logic, workflow để hiểu được rằng ai nên là người theo dõi mặc định cho mỗi đầu công việc, hầu hết các việc sẽ cần người theo dõi là Head CN và GĐCN, còn lại sẽ tùy thuộc vào từng công việc.
   8. Vẫn có rất nhiều công việc con không thể được access, ngoại trừ các công việc quá đặc thù như kiểu duyệt của Head thì các công việc khác thì nên đồng bộ form và có panel công việc con để khi bấm vào còn thấy chứ?
   9. Flow công việc của vi phạm/ ý thức cần xem xét lại kỹ lưỡng, thử hết tất cả mọi logic vì sẽ có phần trả lại, duyệt,... nên cần phải chắc chắn và đảm bảo rằng tất cả các đầu việc đều có thể truy cập, ngoài ra cần phải đảm bảo rằng là công việc chính lẫn công việc con đều cần phải được access đến các thông tin cụ thể về việc có những vi phạm nào, ra làm sao, hơi hơi giống với SOS khi có mô tả công việc chính ở mọi nơi. Ngoài ra, logic phải hợp lý, nếu đã ghi xử lý mà cần quản lý duyệt, quản lý duyệt rồi, thì đổi sang TVV luôn chứ?
   10. Những text ở bên dưới CV con tôi vẫn thấy cần làm rõ ràng hơn, trường thông tin rõ ràng hoặc ít nhất cần làm mọi thứ gọn nhẹ và chuẩn xác hơn. Khá giống với phần ‘GV ghi # vi phạm’: có bảng biểu rõ ràng, bấm vào expand ra thêm thông tin cần thiết và có thao tác cần thiết. (Tuy nhiên việc này cũng bổ sung thêm cho phần 16h, ở chỗ là tại sao phải bấm vào phần công việc con ở trong tuyến thì mới thấy vi phạm và có thể trả lại? Trong khi đáng nhẽ ra đây là một phần quan trọng mà nên có ở trên khu vực cùng với mô tả công việc.
   11. Ảnh 9: Nếu như tôi bấm vào công việc con của một một đầu việc và sau đó chọn một công việc khác ở list tasks bên trái, thì text ở phần bôi đỏ (để quay lại việc chính) vẫn còn ở đó, rất vô lý, cần phải hiểu rõ workflow và sửa lại logic cho đúng, nếu như nó là việc con thì phải cho back về đúng việc chính, nếu không phải việc con thì thôi như bình thường. Ngoài ra, cần sửa lại chỗ đó cho mặc định là luôn là một nút ở bên trên đầu panel công việc, không phải text (nếu đang ở trong công việc con của 1 tuyến)
   12. Ảnh 10: Đừng để những vấn đề này xảy ra nữa,
   13. Việc hoàn thành công việc đang rất intrusive và khó chịu, khi tôi lưu công việc, đôi khi công việc sẽ hoàn thành luôn và tự chủ động đóng panel luôn, và công việc đấy biến mất như chưa từng tồn tại, rất khó hiểu. Tôi cần nó ở yên đó, cập nhật hoàn thành theo một cách khác, đổi màu xanh lá nhẹ nhàng, vẫn giữ nguyên các text thông tin, chỉ khác là có chữ ‘đã hoàn thành’ (hoặc dấu tick) ở đâu đó trong thanh này, và sau đó đẩy xuống cuối trong chính hạng mục công việc đó, nếu là chuyển lớp thì xuống cuối của chuyển lớp chẳng hạn. Đồng thời khi sửa chỗ này cũng đổi luật và cách hiển thị luôn:
      1. TẤT CẢ CÁC CÔNG VIỆC ĐỀU CẦN ĐƯỢC HIỂN THỊ, KHÔNG CHỪA CÁI NÀO, ngoài những filter mà tôi đã nói từ trước, sẽ có thêm filter là các công việc đã hoàn thành, chưa hoàn thành và tất cả, mặc định nhìn là chưa hoàn thành.
      2. Nhưng việc đã hoàn thành trên 1 tuần thì đẩy hết xuống bên dưới một cụm riêng, và cần có chia mục công việc cho hợp lý và cũng được sắp xếp một cách hợp lý, có sự rõ ràng riêng biệt chứ không vớ vẩn
      3. Nếu như sợ việc hiển thị tất cả bị quá nặng web, có thể tạo thêm mục lưu trữ dành riêng cho công việc đã hoàn thành từ 2-3 tháng? (bạn đề xuất)  trở lên, ai cũng có thể truy cập và xem được, và cách sắp xếp cũng sẽ giống y hệt như trang công việc gốc, có cái là gộp nhiều hơn và gọn gàng hơn nữa thôi. Ví dụ: nếu cùng là một loại việc, cùng là một thời điểm hoặc cùng một HV thì gộp vào với nhau, tự thống nhất theo từng loại công việc, kiểu như là nếu như là điểm MT thì nên gộp theo thứ tự MT, bình thường hay chia tách ra theo hạn theo đợt theo tên hơi nhiều lớp, thì bây giờ gộp và làm đơn giản hẳn lại là chỉ theo đợt MT, vì hạn giờ không còn quan trọng nữa rồi, hay là với vi phạm thì nên chia theo HV và theo đúng trình tự vi phạm từ gần nhất đến xa nhất, bạn hiểu chứ? Bạn tự chủ động sắp xếp cho hợp lý.
   14. Cần phải làm gọn lại bộ lọc và phần phía trên của công việc, làm cho thông minh, hợp lý, gọn gàng, đẹp, dễ nhìn, dễ theo dõi ở cả dạng full và dạng bị còn lại 1 nửa.
   15. Tất cả những thứ bên trên chỉ là những phần nhỏ mà tôi bắt được trong quá trình sử dụng. Chính bạn phải là người tự chủ động rà soát lại thêm mọi ngóc ngách mọi nút, mọi text mọi thứ để xem chỗ nào thấy không hợp lý thì mình sửa lại, có sáng kiến gì thú vị để nâng cấp thì đề xuất, không hiểu ý như thế nào thì hỏi lại. Và luôn luôn code chắc chắn cẩn thận. Luôn nhớ là mọi thứ không nên bị chặn cứng, những chỗ hợp lý phải xóa được, sửa được, rút lại được, bỏ đi được, hoàn tác được,...

## 3. So bản GPT với bản gốc (PTA 07/12)
GPT tóm đủ 16 ý. Có ba chỗ lệch, lấy theo bản gốc:
- 16.13.3 Lưu trữ: bản gốc ghi "ai cũng có thể truy cập và xem được". GPT thêm "theo phạm vi quyền". Chủ SP 07/12 (N141, v34) đã chốt: mọi vai có việc vào được, mỗi người chỉ thấy việc trong phạm vi mình. Hai cách đọc khớp nhau.
- 16.12 Ảnh 10: bản gốc ghi "đừng để những vấn đề này xảy ra nữa", tức là luật chung: không cuộn ngang, không cắt nút ở mọi panel khi chỉ còn nửa màn. GPT thu hẹp thành một panel.
- 16.13: câu "đang lọc Chưa hoàn thành mà dòng vừa xong vẫn hiện tới khi đổi lọc" do GPT tự suy ra. Cách suy hợp lý, PTA giữ.
