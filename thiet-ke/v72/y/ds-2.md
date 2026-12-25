# HV & Lớp C "Hôm nay của tôi", Lịch thi, Phân công GV

## Từng vai cần gì
**TVV.** Mở để biết gọi ai trước. Cần thấy cùng lúc: HV nào, vì sao, số của ai, nói gì với PH. Một HV có ba lý do thì gọi một lần nói hết, ghi xong sang HV kế ngay. Thừa: 27 dòng lớp gập. Thiếu: lâu chưa gọi, GV vừa làm gì mà PH chưa biết. Gọi hụt thì vẫn là việc: HV mai thi hẹn lại trong hôm nay, HV khác sang mai.
**GVCN, GV bộ môn.** Năm phút trước giờ dạy: HV mai thi, rồi lớp dạy hôm nay theo giờ; ai chưa có Case, ô điểm nào trống, TVV đang hỏi gì. Làm tại chỗ, không vào từng lớp. GV bộ môn chỉ thấy kỹ năng mình dạy. Thứ thừa: Phân công GV.
**Leader.** Một mặt học thuật, một mặt tư vấn của cùng HV, chỗ nào hai bên lệch nhau và ai đang giữ. Lớp thiếu GV. HV sắp thi còn dưới Target. Muốn nhắc đúng người ngay tại dòng. Không cần đọc từng điểm.
**CX.** Lớp nào chưa có người xếp lịch, HV nào chờ KQ, chưa chốt ngày thi, lớp nào thiếu GV. Chốt ngày tại ô. Xem phân công nhưng không sửa. Không cần Case, PA.

## Hai bên phối hợp (blueprint rút gọn)
GV ghi (điểm, Case, vi phạm, trả lời tình hình) → TVV thấy ở "GV vừa báo" kèm lời nên nói → TVV gọi PH, ghi kết quả → GV thấy lần trao đổi ở dòng HV. Đứt ở bước nào thì Leader thấy ở "Lệch nhịp", có tên người đang giữ và số ngày.

## Phác thảo đã cân nhắc (Fable 5.2 đóng TVV, TVV mới, Head, GVCN, CX chấm từ ảnh)
| Bản | Được | Chưa được | Quyết |
|---|---|---|---|
| C ① ba cột việc cạnh nhau, dưới là bảng | liếc một lần thấy ba nhóm | mỗi cột 4 dòng, 40 việc thì cụt; không còn chỗ cho số điện thoại và ô ghi | bỏ |
| **C ② dải nhóm có số, dưới là một danh sách, làm ngay ở dòng** | 4/5 người chọn; chịu được 40 việc; có câu nói với PH, số điện thoại, sang HV kế | thiếu nhóm cho CX, chưa có hẹn gọi lại, chưa tách rõ với Công việc | **chọn, sửa cả ba, đổi sang hai khung** |
| Lịch thi: dải tuần + danh sách | thấy tuần nào nặng | điểm không ghi lượt nào, thiếu thao tác cho HV dưới Target, "Chưa chốt" nằm cuối | giữ, sửa |
| Phân công ① lưới | thấy trọn một lớp, CX tra được | không báo quá tải, hộp che hàng dưới | giữ, thêm số lớp của GV vào hộp |
| Phân công ② theo GV | chia đều sức dạy | không thấy lớp đó đã có ai | giữ, thêm GV hiện có của lớp |

## Khác trang Công việc và Tổng quan ở đâu
Công việc: việc được giao, có hạn. Tổng quan: số liệu. Trang này lấy **HV** làm đơn vị, lý do máy tự tính từ dữ liệu (số ngày chưa trao đổi, sắp thi, GV vừa ghi, hai bên lệch nhau), kể cả khi chưa ai giao việc. Một HV chỉ nằm ở một nhóm, gộp mọi lý do vào một dòng. HV đang có việc được giao thì dòng ghi rõ; ghi kết quả ở đây là việc bên kia xong luôn. Không có biểu đồ.

**Vì sao hai khung.** Bản phác mở dòng ngay trong danh sách: mở ra là dòng dưới bị đẩy, 13 HV phải cuộn liên tục. Nay danh sách bên trái đứng yên, HV đầu tự mở bên phải, ghi xong tự sang HV kế. Bấm nhóm nào thì chỉ nhóm đó hiện.

## Yêu cầu → chỗ trong mockup
| Yêu cầu | Chỗ |
|---|---|
| Vừa mở biết làm gì trước, vì sao | Nhóm đầu và HV đầu mở sẵn; dòng hai của mỗi HV là lý do |
| Xong một HV, sang HV kế dễ | Ghi là sang; Hoàn tác đưa về đúng HV cũ |
| TVV: phụ trách ai, cần gọi ai, bước tiếp | Gọi hôm nay (gồm HV sắp thi), GV vừa báo; "Nói với PH" soạn sẵn, SOS chưa báo đứng đầu |
| GV: HV nào cần hỗ trợ, ở kỹ năng nào | PH chờ trả lời; HV cần giúp (chọn bước, meeting, dặn trước khi thi, PA quá hạn, chưa có Case); Vi phạm; Còn điểm trống; GV bộ môn chỉ thấy kỹ năng mình |
| Leader: hai góc nhìn, chỗ phải phối hợp | Lệch nhịp xếp theo người đang giữ, có Bên kia và nút Nhắc; công tắc Học thuật / Kinh doanh |
| Tìm, lọc, mở hồ sơ, quay lại | HV & Lớp: bảng HV, bảng Lớp, bốn nút lọc; quay lại đúng bộ lọc, chỗ cuộn, dòng vừa mở |
| Lịch thi, Phân công GV theo quyền | GV không thấy Phân công; CX thấy, không sửa; TVV chốt ngày HV của mình |

## Số lần bấm (bấm máy 25/12): nay → C
| Luồng | Nay | C |
|---|---|---|
| Tìm một HV theo tên; mở Hồ sơ Lớp rồi quay lại | 1–2; 2 | 2, hoặc 1 bằng ô tìm trên cùng; 2 |
| Thi hai tuần tới, dưới Target | 1 rồi đọc 82 dòng | 1, còn đúng 3 HV |
| TVV: ai lâu chưa liên hệ | không có | 0 (trong Gọi hôm nay) hoặc 2 (lọc cả 49 HV) |
| Leader: lớp nào có chuyện | 2, đọc 27 dòng | 2, lớp nhiều việc gấp nằm trên, ghi rõ việc gì |
| Lớp thiếu GV, gán GV | 4 | 2 |
| TVV ghi đã trao đổi, HV kế | ~3, thêm 2 mỗi HV | 1 mỗi HV |

## Đối chiếu mục 4
| Đang có | Ở C |
|---|---|
| Tất cả, Đang SOS, Tạm dừng, Lịch thi, Phân công GV | HV & Lớp, Lịch thi, Phân công GV; SOS thành nút lọc, Tạm dừng là chip ở dòng HV |
| Chi nhánh, Fast Track / thường, lọc lớp, tìm | gộp một ô chọn, một ô tìm |
| Lọc TVV | **bỏ**: gõ tên TVV vào ô tìm |
| Thi tháng này, Sắp thi, chờ KQ | Lịch thi theo tuần, nhóm Chờ KQ lên đầu |
| Có việc quá hạn, Case / PA, Kỹ năng, Kết quả gần nhất, khoảng thời gian | **bỏ nút lọc**: đã là nhóm việc hoặc cột |
| Dải lớp gập mở | bảng Lớp riêng: SOS, đạt kỳ vọng, việc cần làm, GV thiếu |
| Hỗ trợ, Ý thức, Việc cần làm | một cột Cần làm, theo vai |
| Panel một HV | khung bên phải; ở bảng HV thì mở thẳng hồ sơ |
| + Lớp, + Học viên, Lưu trữ, Xuất Excel | có đủ, theo quyền; Xuất Excel ở mọi bảng tra cứu |
| Dán Excel, ⋯ của lớp | **chưa vẽ**; giữ như web |
| Lịch thi (sửa ngày tại ô, Không thi, ghi chú, KQ); Phân công (lưu gộp, hẹn tuần khi đổi GV, số lớp mỗi GV) | có đủ; tuần hẹn nằm sẵn ở thanh lưu, không còn hộp hiện sau khi bấm Lưu; Lịch thi thêm lọc Dưới Target |

## Đổi luật (nhãn trên màn, cùng mã với bản đề xuất ghép)
**L1** ghi với PH lúc nào cũng được, một lần xong mọi việc báo PH (nay: ghi ở từng việc Trao đổi với PH, chưa có việc thì phải tạo Task trước) · **L3** quá 30 ngày chưa trao đổi thì vào Gọi hôm nay · **L5** Leader nhắc tại dòng (nay: mở từng việc, gõ @ trong Bình luận) · **L6** ở nhóm Thiếu GV, chọn là lưu, không bấm Lưu (nay: chỗ trống bấm Lưu là lưu ngay, đổi GV mới có hộp hẹn tuần). Hai màn Phân công GV vẫn chọn rồi bấm Lưu; chỉ khác là tuần đổi GV chọn được trước khi bấm.

## Để chủ SP quyết
1. Web chỉ có lịch lớp, chưa có GV nào dạy buổi nào. Mockup ghi vàng "cùng ca" khi GV đã có lớp khác cùng thứ, cùng giờ và đẩy người đó xuống dưới, không chặn. Có cần nhập buổi dạy từng GV để báo trùng chắc chắn không?
2. Có đặt số lớp tối đa cho mỗi GV không? Mockup chỉ tô vàng người dạy nhiều hơn hẳn mức chung.
3. Gọi không nghe máy thì hẹn sẵn ngày mai (mai thi: hôm nay); muốn ngày khác thì bấm Hẹn gọi lại. Đủ chưa?
4. Phân công: nên lấy cách 1 (lưới) làm chính, người đi thử cũng chọn cách này; cách 2 (theo GV) chỉ hơn khi chia lại nhiều lớp đầu kỳ.
5. PH cần suy nghĩ: mockup hỏi ngày gọi lại, điền sẵn hai ngày nữa. Có cần bước này không?

## Người đi thử góp ý mà chưa làm theo
Cách 2, lớp giao từ tuần sau vẫn cộng ngay vào số lớp của GV: để người giao kế thấy đủ, không giao chồng; lớp cũ vẫn hiện ở GV cũ, ghi "đến W…". Điền gợi ý (cách 1) vẫn có thể ra hai chỗ cùng ca khi mọi người dạy kỹ năng đó đều trùng: tô vàng, không chặn. Nút Nhắc chỉ ghi "Đã nhắc", chưa ghi giờ. Lưới (cách 1) chưa có thanh số lớp và chưa tự nhảy sang chỗ thiếu kế như cách 2.

Phiếu bản 2 (Lead TVV): đã sửa lỗi 1 (Lệch nhịp giữ nguyên số, ghi "n đã nhắc") và lỗi 4 (mặt Kinh doanh nói PH đã được báo chưa, nút chính nhắc TVV); bỏ được từng lời nhắc. Chờ nền và bản ghép: lỗi 2 (Lệch nhịp chưa gồm kết quả Progress, Final; tạm nói rõ ở "?"); lỗi 3 (mỗi trang ghi "đã nhắc" một nơi): Lớp C, Lịch thi đã đọc `DL.daNhac` chung của nền, các trang Lớp do phiên giữ tệp đổi. "14 ngày tới" giữ đúng 14 ngày, HV thi ngày thứ 15 xem ở Lịch thi. Chưa lọc theo TVV.

Thử bản đề xuất (Head, TVV): mỗi người ở Lệch nhịp nay đủ mọi việc đang giữ: số quá hạn, việc lâu nhất, HV mai thi, "n việc khác"; bấm vào người thấy bảng "Việc gấp khác" (kể cả HV mai thi đã đạt Target mà chưa nhắn PH), việc chưa gấp gập lại một dòng; nút Nhắc gộp chỉ gồm việc lệch nhịp và việc gấp; TVV thấy "PH n ngày trước" ở từng dòng và nút "Vừa gọi: tên HV" để mở lại sau khi câu Hoàn tác đã tắt.

## Skill nào giúp gì, tự chấm
`intent:journey` ra khung "ghi xong sang HV kế"; `intent:blueprint` ra nhóm Lệch nhịp; `brainstorming` ra ba bản phác để chọn; 21st `find` tìm ba lượt, chỉ tham chiếu bố cục, không lấy mã; `impeccable critique` bắt lỗi gọi hụt mất việc, hai bảng lệch nhau; `unslop` bỏ chữ thừa, bớt đỏ. Critique: vòng 1 24/40, vòng 2 26/40, vòng 3 28/40, vòng 4 29/40, vòng 5 30/40, vòng 6 32/40, vòng 7 33/40 (không P0, hai P1: HV đã xong mở ra trống, kết quả meeting không xem lại được). Bản 2 đã sửa hai P1 và tám P2 của vòng 7, chưa chấm lại; **chưa đạt mức 35/40**.
