# Lượt bấm thử cuối theo vai (N399, N537) · bản 29/12

Thay `2026-12-24-bam-thu-cuoi/danh-sach.md`. Bấm khi mọi đợt trong hàng đã vào main: đủ từ 28fa30f8f (29/12).

**Cách chạy:** bản chép dữ liệu thật trên máy chủ SP, không lên cloud, không ghi DB thật (K22) · agent `nguoi-dung-bam-thu`, mỗi mảng một agent, mỗi lúc một agent, hai khi RAM trống từ 2 GB · 1440 tối (thêm 1280 ở bảng nhiều cột), không cần 375 · tối đa 30 phút một mảng · lỗi gom một PR sửa cuối.

**Đọc bảng:** ★ = dễ mất dữ liệu, sai quyền, sai Hoàn tác, hoặc luồng nhiều vai nối nhau: bấm trước. Cột Nguồn là tên đợt; agent mở "Để bấm thử cuối" của đợt đó (đường dẫn ở cuối) khi cần đủ bước. Một dòng gộp nhiều ý: bấm hết, hết giờ thì ghi phần chưa bấm. "HT" = Hoàn tác, "CV" = trang Công việc.

## Mảng 1 · Công việc hằng ngày (GV, GVCN, Head, Admin)
| Vai | Bấm | Phải thấy | Nguồn |
|---|---|---|---|
| GVCN | Bốn mục cột trái của CV; mở một Chấm Test, một Case, một Phối hợp SOS | Cộng bốn mục = Mọi việc | 39a-1 |
| GVCN, GV | Chip lớp ở "Lớp của tôi" và hộp Lọc: bật, bỏ, đổi Trạng thái, "Bỏ lọc"; bấm chip khi panel đang gõ dở | Ô ngoài hộp đổi theo; Bỏ lọc giữ trạng thái; chữ còn; không còn "Khớp: 0" | 39a-2, 59, 34, 36c, 39f |
| GV L R W, GV Speaking | Vào Test, bấm "Tuần này", tải lại; link từ chuông hoặc việc chấm | L R W mở tuần trước (chấm hết thì sang tuần này), Speaking mở tuần này "Mọi lớp"; link ra đúng lớp, đúng tuần | 33a, 40a-1 |
| GV hai lớp | Bấm dòng "n bài" và dòng một lớp ở Chấm Test; chấm hết một lớp; Quay lại | Đúng tuần, đủ lớp; lớp xong đứng cuối; về đúng CV | 39a-2 |
| ★ GV, Head | Lớp vừa đổi GV: bấm tên trên dòng chấm chuyển người, HT; Head đổi người, đổi hạn, "Việc tiếp" | Đúng người; dòng đang mở luôn thấy | 39a-2 |
| Admin | Ba góc nhìn, tải lại; Của GV › Chọn người, nhập một điểm, đóng; Đã xong | Giữ góc nhìn và GV; không thấy Case, SOS, vi phạm | 39a-2, 39a-3 |
| Head | Tất cả › Học thuật, giao lại người chấm, HT; Tổng quan bấm "quá hạn nhập điểm"; Bảng vận hành, số Học thuật, Xuất Excel | Chỉ ra việc chấm, không có Case; Excel đủ bốn nhóm | 39a-1, 53a |
| Mọi vai | Chuông cũ, link cũ `?nhom=cham-diem`, lô Chuyển lớp khoá có tuần; đổi tiếng Anh | Ra đúng việc; tên việc, Nhắc việc, chuông không còn chữ Việt | 39a-1, 39a-3 |
| BPXL, TVV | Mở việc Xếp lịch họp, Kết quả họp | Ở nhóm Học thuật; họp xử lý vi phạm ở Ý thức & PH | 39a-1 |
| GVCN, GVBM, Head, TVV | Cột "Việc khác với HV này": gõ dở khung việc rồi bấm dòng khác; tắt "Chưa làm", mở việc đã xong | Chữ được hỏi hoặc giữ; việc xong đủ nội dung, sửa được; số đầu cột cùng Hồ sơ HV đổi, HT trả lại | 41c |
| ★ GVCN | Mở việc của GVBM, TVV, Head từ cột lớp và Hồ sơ HV | Chỉ xem, không có nút lưu rồi báo lỗi quyền | 41c |
| CV 1280 | Mở panel một việc | Tên việc đủ chữ; "Xác nhận" không đẩy nút chính xuống khuất | 39a-3, 51 |
| Hai người | Người kia xoá việc đang mở | Tin góc màn; HT giao bài chấm đã đọc | 25c |

## Mảng 2 · Điểm, Test, Tiến độ, vắng (GV, GVCN, BPXL, Admin)
| Vai | Bấm | Phải thấy | Nguồn |
|---|---|---|---|
| GVCN, lớp thường | Gõ cả cột bằng Enter, HT khi ô kế gõ dở; Tab từ điểm sang tổng khi nút Vắng hiện; gõ "-" hoặc số lớn hơn tổng | Không mất ô đang gõ; số sai bị chặn | 40a-2, 41a |
| ★ GV, Head | Đổi tuần hoặc ⋯ khi ô còn chữ chưa lưu; bấm Vắng và ⋯ cạnh nhau | Hỏi trước; không bấm nhầm | 40a-2 |
| ★ GV | Ô vắng: gõ dở, Tab, xoá trống, Bỏ vắng, Lý do, HT; Fast Track vắng lần 1, 2; môn đã huỷ bỏ vắng rồi HT | Nhận xét đang gõ còn; về "Đã huỷ · vắng" | 26, 45 |
| ★ Admin | Kế hoạch Test, MT có điểm: Xoá L, Lưu, Đóng, đồng ý, HT | Có câu hỏi; Đóng chưa đổi; HT trả điểm và Case | 35d |
| ★ Admin | MT còn một kỹ năng trống: xoá, "Lượt đủ điểm…", HT ngay; làm lại, bình luận vào Case rồi HT | Case SOS mở rồi về "Chờ chốt SOS"; Case có bình luận và việc có chữ còn | 35d |
| Admin, BPXL | Bỏ R đưa lại S một lần lưu; khôi phục kỹ năng, HT; Admin chi nhánh khác; BPXL xoá kỹ năng trống và có điểm | Về "đã xoá"; không có nút; chỉ xoá được cái trống | 35d |
| ★ Head | ⋯ › Xoá kỹ năng đã có điểm, đồng ý, HT | Case, SOS của HV như trước | 40a-2 |
| GV Speaking, Head | + S Ex › HT, sửa ngày và điểm › HT; chấm S Ex › HT; Speaking CN khác; nhận bài "Speaking chưa ai nhận" | Về như cũ; bài rời khối | 37c, bố cục A, 40a-1 |
| GVCN, GV cũ | Lưu trữ › Bài quá 30 ngày: chấm, HT, chấm lại; Speaking MT0 lớp đã kết thúc; chấm bù khi HV đã / chưa thi MT sau | Đóng panel là hết sửa; đã thi sau thì không sinh SOS, Case; chưa thi thì chốt như thường | 41a, 55a |
| GV tiến độ | Tiến độ trên lớp: gõ liền tay, Cả lớp, Ghi đè, HT, thêm / sửa / xoá bài; hai người cùng ô; mất mạng Thử lại | Người chỉ xem không có ô nhập; đầu cột và cột tên dính khi cuộn; bấm tên bài mở hộp Sửa ngay dưới | 42d-1, 58 |
| Head, BPXL | Lịch MT: Áp lịch, Nhập điểm một MT; dời MT1 không tích; dời tới tuần đã có MT2 | MT2, 3 đứng yên; bị chặn, tích ô thì được, HT đủ lượt; panel không cuộn ngang | 36b, 59 |
| GVCN, Head | Hồ sơ Lớp: sửa W2 của MT cũ; bấm "MT1 · 5 HV ›"; Head ‹ › qua HV, Xoá MT rồi Khôi phục; đang gõ nhận xét rồi bấm ‹ › / ✕ | Overall đổi theo, dòng vẫn mở; hỏi trước khi bỏ chữ | 42b-1, 47a |
| GV | Dời kỹ năng MT (tiếng Anh: Reschedule) sang tuần cách lượt khác đúng một tuần | Có "Move into this week anyway" | 37d |

## Mảng 3 · Vi phạm và xử lý (GV → GVCN → Head / CX → TVV, BPXL)
| Vai | Bấm | Phải thấy | Nguồn |
|---|---|---|---|
| GV | + Vi phạm ở hồ sơ HV, hồ sơ lớp, + Task; một và nhiều HV; HT | Không công tắc; lưu và HT được | 35b, 42e |
| ★ GVBM → GVCN | Ghi vi phạm FT (tích "Đề xuất nâng bậc"), ghi cả lớp | GVCN đúng một tin (chưa có GVCN thì Head), mở đúng panel, thấy nhãn đề xuất | 40b-1, 49a |
| ★ GVCN → GV | Trả lại vi phạm người khác ghi; GV "Giữ nguyên" kèm trả lời | "đã trả lại · chờ {tên}"; GVCN nhận tin; vi phạm tự ghi không có nút Trả lại | 49a, 49b |
| ★ GVCN | Trả lại quá 60 giây: Rút, HT; Rút đã quá hạn | Hạn thành hôm nay + 2; yêu cầu TVV gửi thì GVCN không thấy Rút | 49b, 54 |
| GVCN | HV đủ 3 vi phạm: chỉ ghi nhận rồi HT; Xử lý vi phạm cũ từ Lịch sử; 1 vi phạm lưu ngay, 3 vi phạm gửi Head; vi phạm thứ ba ghi lúc form mở | Chỉ còn nút Xử lý; form đòi gửi Head; chữ còn | 40b-2, 55c |
| ★ GVCN → Head | "Không nâng bậc" ở HV RP 2.1 + M; Head duyệt không nâng / duyệt nâng | Cùng chữ ở thẻ; không nâng thì không có việc họp, nâng RP 2.1 thì có hai | 35b, 55c |
| GVCN | Đổi ô tích và bậc ở panel Xử lý, gõ ghi chú; "Vượt bậc", "Ngoài thang" sáng và tối; 2 vi phạm để máy ghi mô tả rồi bỏ, đổi tên, khôi phục | Hai dòng BPXL, CX/GĐCN theo bậc; chữ tự gõ còn; mô tả đi theo | 51, 33a, 45 |
| ★ GV, GVCN, Head, người ngoài | Khôi phục vi phạm đã xoá từ Hồ sơ HV / lớp; tab cũ bấm lại | Người không liên quan không thấy nút; câu báo, không mất gì; đủ "3 / 2" thì GVCN có tin | 25a, 40b-1 |
| ★ Head | Thu hồi lần xử lý khi TVV đang giữ việc báo PH; trả lại rồi GV giữ nguyên | TVV có tin; tin của Head mở yêu cầu trả lại | 49a, 49b |
| ★ BPXL | Mở việc Xếp lịch họp, Kết quả họp, chuông, tin | Không nơi nào thấy bậc, số vi phạm, mức SOS; tên có "với HV" / "với PH" | 39a-3, 51, 39f |
| CX, GĐCN | RP 2.1 + M ở chi nhánh có cả hai; đổi người sang CX; CX toàn hệ thống ghi kết quả | Kết quả họp PH vào CX, họp HV vào GĐCN; mô tả đổi "CX gặp HV…" | 51, 55c |
| GVCN, GV, TVV, Head | Ở khung Xử lý / Trao đổi với PH: trả lời tình hình, Mở lại, trả lại, HT từ hồ sơ HV và Đang theo dõi | HT về đúng khung trước (hai chỗ sau chưa từng bấm) | 42e, 37b |

## Mảng 4 · Case và PA (GV, GVCN, Head, TVV)
| Vai | Bấm | Phải thấy | Nguồn |
|---|---|---|---|
| GV | Case mới: bấm ô mô tả rồi đóng; gõ hai nhãn, bỏ nhãn ba; thêm ảnh trong ô soạn | Không lưu khi chưa gõ; còn hai nhãn; chọn được tệp | 39b-1, 59 |
| ★ Hai GV | Cùng sửa Mô tả; Head sửa lúc GV mở form cuối | "Lưu đè" và "Lấy bản mới" chạy đúng | 25a, 39b-2 |
| GV, Head, TVV | Mở từ CV, Tuyến, Hồ sơ HV: xác nhận chạy tiếp, đổi PA, ghi kết quả, Chốt Case; mỗi thao tác HT một lần | Bốn bước như nhau ở mọi cửa; TVV chỉ xem; chân Case xong chỉ còn "Đóng" | 42a-3, 38, 39b-2 |
| ★ GV | PA cũ đang nợ: ghi kết quả, HT, Xếp bù rồi ghi; Head mở form | Hạn thứ Năm sau 4 tuần, giống nhau CV, panel, hồ sơ; HT về hạn cũ; "Tiến triển (4 tuần)" | 35a |
| ★ GV, Head | PA mới: kỳ 1; Head đổi lịch MT rồi đổi lại; MT kế đạt, chốt điểm | Một việc Kết quả PA mỗi kỳ, "mở từ {ngày}"; kỳ nợ giữ hạn; Kết quả cuối mở ngay; bảng PA không tràn ở 1280 | 33b |
| GV | Case mới ghi nguyên nhân | Hạn Thêm PA cùng ngày ở CV, panel, hồ sơ (T2–T4: Chủ nhật; T5: T2 tuần sau) | 35c |
| ★ GV | Kết quả hai dòng bài, đóng giữa chừng, mở lại, chốt, sửa, HT; sửa không đổi gì rồi HT; Thay PA gõ dở, Lưu nháp, tải lại | Không mất ô nào; HT đúng từng lần; Lưu nháp "Tiếp tục theo dõi" không nhảy về Kết thúc Case | 39b-1, 39b-2 |
| GV | Tutor, Bổ trợ miễn phí có Mini Test, số buổi; PA "Khác" tên 2 / 40 ký tự; "Kèm 1-1 với GV" | Đủ số buổi và dòng buổi; chip "Kèm 1-1"; "0/4 buổi"; PA cũ giữ câu | 39b-1, 39b-2, 35b, 58 |
| ★ GV → Head | Điều chỉnh › Kết thúc PA / Xin kết thúc Case rồi Rút; Case hai PA | PA vẫn ghi được khi chờ; Head duyệt, từ chối kèm lý do (GV thấy ở chuông), HT | 39b-2, 54 |
| ★ GVCN, GV | Kết thúc sớm… PA của GV khác; GV ghi kết quả Kết thúc PA rồi HT; xin kết thúc, GVCN bấm sớm, GV HT | Thẻ và lời GVCN còn; đóng form mở lại còn lý do | 39b-2, 53c |
| ★ Head | Xoá kết quả đã Thay PA rồi Khôi phục; GV xoá kết quả cuối, Khôi phục; làm lại có thêm bình luận | Case đóng lại; có bình luận thì giữ mở và báo | 39b-2, 53c |
| ★ GVCN | Nhập kết quả PA rồi HT (quyết định Tutor hoặc Mini Test); xoá Case nhóm bổ trợ có Mini Test Khẩn | Case về như trước; tin Khẩn của người dạy PA mất | 45 |
| GV | Panel Case nhiều HV (Kết quả PA lô), Case chưa mô tả | Bấm được "Viết Mô tả" và "+ Thêm PA" | 59, 42a-3 |
| Mọi vai | Tiếng Anh: nút lưu, "Next steps", thẻ duyệt; in đậm trong Nhận xét | Nhãn đã lưu giữ tiếng Việt; không lộ ký hiệu đậm | 39b-1, 39b-2 |

## Mảng 5 · SOS và tuyến phối hợp (GVCN → Head → GVBM → TVV)
| Vai | Bấm | Phải thấy | Nguồn |
|---|---|---|---|
| ★ GVCN | "Chọn bước SOS": bỏ bước và kỹ năng, Mở tuyến khi chưa có lý do, mở, HT 60 giây, mở lại, Rút; "Tiếp · Reading ›", "‹ SOS" | Nhảy tới ô thiếu; HT được | 41b, N434 |
| ★ Head, GĐCN | Thẻ "Bỏ bước SOS": xổ, duyệt, từ chối, HT quyết định; tự chọn thay GVCN | GVBM có việc đúng hôm đó | 41b, N434 |
| ★ GVBM, TVV, BPXL, CX | Trước và sau khi mở tuyến | Trước không việc, không tin; sau đúng việc của mình, hạn tính từ lúc mở | N434, 41b |
| ★ GVCN, Head | Quá hạn chọn; MT mới thay khi chưa chọn rồi Hoàn thành mở lại; HT khi bước đã có người ghi | Máy mở đủ bước; bị chặn có lời báo | N434 |
| ★ GVCN | ⋯ › Đổi bước: bỏ một, lấy lại một, gửi Head; Head từ chối ở trang Duyệt | Tuyến đúng trạng thái; panel nhiều HV có khung SOS mới, "Đổi phương án" | 42a-1 |
| ★ Hai người | Cùng mở tuyến, một người đổi trước | Người sau gặp "Tuyến vừa đổi"; chữ còn | 42a-1, 41b |
| GVBM | MT mới vẫn SOS khác loại / cùng loại đang chờ Kết thúc: "Xác nhận, chạy tiếp", HT | Khác loại: ba ô + thẻ Head; cùng loại: thẻ Duyệt biến, HT thì về | 42a-1, 42a-2 |
| GVCN | Xong bước cuối khi còn Case, đóng Case cuối; ở tuyến đang mở từ trước | "Chỉ còn Case" rồi "Vừa xong"; hạn tuyến cũ giữ nguyên | 42a-2, 35c |
| GVCN | Bỏ bước Meeting trong tuyến mới, HT; GVCN xong một bước | Hạn việc chính về bước còn lại rồi trở lại; Head một tin mở việc chính | 35c, 39d |
| ★ TVV | Nhận tin sau khi GV xác nhận hết PA; HV Tạm dừng một tuần rồi quay lại (bản chép thật) | Hạn Trao đổi với PH không sớm hơn hạn cũ | 41b, 35c |
| GV nhiều HV SOS | Nhập điểm MT cả lớp | GVBM một tin, mở đúng nhóm Case | 49a |
| Head, GĐCN | Công việc › Tất cả: số cột "Còn SOS", "Tái diễn SOS" ở HV SOS → đạt → SOS, mũi đầu dòng | Vạch đỏ, thấy đợt cũ; Hồ sơ HV có "SOS các đợt trước" | 55a, 43a-1 |
| BPXL, CX, GVCN, Head, TVV | Ô Overall ở Meeting, tab Đang theo dõi; BPXL, CX tự đăng nhập vào xem tuyến | BPXL không thấy kỹ năng, bậc, "Chỉ còn Case"; tên dài không tràn | giao diện, 42a-2 |

## Mảng 6 · Báo cáo PH và người viết (GV, GVCN, Head, TVV, Admin)
| Vai | Bấm | Phải thấy | Nguồn |
|---|---|---|---|
| GVBM | Viết phần mình ngay tại tab, "Lưu, sang HV kế" hết phần | Phần khác chỉ đọc; sang phần kế | 42d-2 |
| ★ GVCN | Phần Chung: bấm vi phạm, Case rồi đóng; HT hai lần; viết tiếp rồi HT | Chữ còn; HT đúng | 42d-2 |
| ★ GV | Gõ rồi đổi phần, đổi đợt, rời tab, "Viết ›" ở CV, mất mạng | Chữ còn hoặc hỏi | 42d-2 |
| GV | Bấm lại mức đang chọn, đóng, mở lại (HV có và chưa có mức tháng trước); "Cả n tiêu chí" hai lần; "Như tháng 11"; Lịch sử ô từng Đặt nhanh | Bỏ chọn giữ; không còn nút Đặt nhanh; dòng cũ vẫn hiện | 59 |
| GV | Mở từ Hồ sơ lớp đợt quá hạn; viết đủ; xoá chữ HV cuối rồi Lưu | Hạn đỏ rồi xám; "Còn 1 HV" | 38 |
| ★ Head | Ô của HV: đổi người viết, HT, "về mặc định"; hai Head cùng đổi; đổi khi đang gõ nhận xét | Chỉ ô đó đổi; người sau thấy báo; chữ còn | 32b, 56 |
| ★ Head | Đổi liền ba HV/cột cho một GV; đổi ở dòng việc | GV một tin ghi đủ; hộp ghi đúng ô sẽ đổi; HV đổi lớp giữ GV cũ | 32b, 56 |
| ★ GV cũ → GV mới | HV sang lớp mới: GV cũ viết từ CV; GV mới mở cột | "… viết" tên GV cũ, số phần của GV mới bớt đúng; GV cũ chỉ thấy HV đó; Head giao cho GV mới thì GV cũ chỉ xem | 56 |
| ★ Quản lý | Chuyển HV đang có việc, HT chuyển lớp; HV Tạm dừng vài tuần quay lại lớp khác | Người viết đổi theo rồi về như cũ; theo số tuần thật học | 56 |
| Head | HV lên FT tuần cuối tháng: "Không báo cáo · FT 1 tuần", Khôi phục, HT, GV viết thử; Không báo cáo một phần / cả HV / nhiều HV rồi Khôi phục | Đúng trạng thái; viết được sau Khôi phục | 56, 42d-2 |
| Admin, TVV | Xuất cả lớp và một HV (Excel, PDF); Xuất tháng 12; ⋯ thêm bỏ đợt; TVV mở | Tên GV theo từng HV; TVV chỉ đọc, xuất được | 42d-2, 56 |
| Người viết hộ | Viết ở CV | Không thấy bậc, vi phạm | 42d-2 |
| Admin CN, BPXL, CX | Theo dõi đợt Báo cáo PH, mở lớp thiếu, đổi người, quay lại; "Viết" tại chỗ, "›" đổi trang | Danh sách ghi tên mới; không có "Báo cáo PH quá hạn" ở CV Head | 32b, 47a, bố cục B |

## Mảng 7 · Chuyển lớp, đổi GV, bàn giao (Head / Admin → GV cũ → GV mới → TVV)
| Vai | Bấm | Phải thấy | Nguồn |
|---|---|---|---|
| Quản lý | Đổi GV rồi đổi về; từ tuần sau; huỷ lịch; đổi GV một ô có / không tích "Tạo việc bàn giao"; đổi thành "Chưa có" | Chỉ xem trước ngày; GV cũ có đúng một tin; "Sắp thôi" mất khi huỷ; bấm không ra lỗi quyền | 25b, 32d, 49b |
| ★ Head | Đổi người đang dạy (hộp hỏi ngày); hai người cùng sửa; mất mạng lúc lưu ô, Thử lại | Vẫn Nháp; người sau thấy báo; chữ còn; ô đúng | 36b |
| Head | Phân công: chọn liền ba ô, tải lại, HT lần lượt; "Thiếu GV" ô cuối; lớp trống chọn một GV làm cả GVCN rồi HT | Còn nguyên; bấm HT được; "Hoàn tác ô lưu sau trước" | 36b |
| ★ Quản lý, BPXL | Chuyển ba HV, HT người giữa; hai tuần khác nhau; hạn BPXL khi tuần vào cách 3 tuần; dời lịch MT không tích | Chỉ HV đó về; hạn đúng | 25b, hạn BPXL |
| ★ Head | Chuyển HV có Case sang lớp khác; sang lớp chưa có GV rồi xếp GV; nhiều HV cùng kỹ năng | Khối "Case đổi GV" đúng; GV mới một tin "Nhận Case · n HV"; "Chờ phân công GV"; HT thì Case về, tin bớt | 43b-1, 43b-2, 34 |
| ★ Head | Chuyển ngay HV có PA sang lớp GV đó cũng dạy; HT | Hạn PA thứ Năm sau đủ 4 tuần, HT về cũ; hạn bàn giao thứ Hai khi ra lệnh thứ Sáu | 39b-3, 35c |
| ★ GVCN → GV | Việc Bàn giao nhiều HV: gõ dở, sang HV khác, Xác nhận; GV bị đổi: Bàn giao cho GV mới | Chữ không mất; tự mở HV kế; "Còn n HV thiếu góp ý"; quá hạn: "Case đã sang…" | 43b-2 |
| ★ GVCN, GVBM lớp mới | Dải Sắp chuyển › Đọc bàn giao khi chưa viết, viết một phần, đã xác nhận; GVCN cũ mở lại phiếu; huỷ lệnh khi panel đang mở | Đúng ba trạng thái; "Chờ {tên}"; lời báo, không còn chữ cũ; mỗi lớp chỉ thấy HV mình | 57b, 41c, 42b-2 |
| Head, BPXL | Đọc bàn giao từ lớp đến; tiếng Anh | Head một HV đủ nội dung; BPXL không có nút | 57b |
| ★ TVV, Head | Nhóm Chuyển lớp: xong từng HV, HT, Hoàn thành chung; HV có và chưa có TVV | Dòng về một HV rồi ✓; Kết quả chung chỉ HV có TVV; GVCN chỉ xem | 46, 36c, 39a-3 |
| Head | Theo dõi: bỏ một tuyến Chuyển lớp rồi HT; dải ở lớp đi và đến; đổi lớp khi chờ "Xếp lịch MTn" | HT được; dòng ghi lớp mới | 39a-3, 42b-2 |
| ★ GV → Head | Xoá tài khoản GV đang được mời nhận Case (HT 15 phút); gỡ vai, HT | Lời mời về đúng GV, đúng hạn; chuông người kia mất | 38, 34 |

## Mảng 8 · Trạng thái HV, lịch MT, TVV của HV (Head, Admin, TVV)
| Vai | Bấm | Phải thấy | Nguồn |
|---|---|---|---|
| ★ Head | HV Tạm dừng có Case › Quay lại sang lớp khác "Lưu và giao việc", HT; HV Kết thúc sang chi nhánh khác, HT | Case về Thùng rác, hết việc Quay lại học; lại có HT Kết thúc | 37a |
| ★ Head | Quay lại sang lớp khác: bình luận vào việc rồi HT; Chuyển lớp tiếp ở tab khác rồi HT toast cũ; báo Case mới rồi HT | Báo lý do, bình luận còn, HV đứng yên; Case mới vào Thùng rác | 37a |
| ★ Head | Tạm dừng có quyết định chuyển lớp / Bảo lưu đã tới tuần › Quay lại lớp cũ › HT; hẹn quay lại tuần sau | Quyết định mất rồi trở lại khi HT; người ra quyết định nhận "Đã huỷ quyết định" | 37a, 39b-3, 45 |
| ★ Head | Tạm dừng vài tuần có Case đã / chưa có PA › Quay lại học, HT | Hạn Kết quả PA, Thêm PA đúng ở CV GV | 39b-3 |
| ★ Admin / Head | Xoá HV đã xếp MT rồi Khôi phục; Học lại sang lớp khác rồi HT | Phân tích GV về đúng số, không thêm "Chưa làm" | 55b |
| ★ Head | Sửa Target, Môn, Tuần bắt đầu, Lộ trình một lần lưu rồi HT; GV gửi đề xuất Target rồi HT | Trả đủ bốn; thẻ Chờ duyệt biến mất | 52 |
| Head | Quay lại, HV lớp thường chọn lớp FT; Admin làm cùng | Head có KCK, Admin chỉ Target | 53b, 53c |
| Head | Việc "Xếp lịch MT": mở từng HV, Áp lịch, HT; giảm Số lượng MT; so "Chưa đủ MT" | Số đếm giảm; việc hết khi đủ; bằng nhau; CX, Lead TVV chỉ xem, GV và TVV không thấy | 36a |
| Admin, Head | Lớp thường: Số lượng MT (gõ, dán Excel, xoá trống); chuyển lên FT, chốt cả lớp, HT | Đủ lượt MT đúng số mỗi HV | 36a |
| ★ Head | Đổi Tuần bắt đầu có Dời MT theo, HT; dời MT cả lớp, HT; Xếp hàng loạt Thi lại cho HV có Case, HT; lớp có HV đã huỷ MT | Hạn chấm, hạn PA "đến MT kế" về cũ; Case, PA, SOS như cũ | 53b, 53c, 54 |
| Head, TVV | "Gán TVV" (CV, Hồ sơ HV): gõ dở bình luận, mất mạng, HT | Việc chuyển sang TVV đúng hạn, một chuông; HT về Head; chữ còn | 36c, 40b-2 |
| ★ Lead TVV, TVV khác, GVCN | HV chưa có TVV: ghi Kết quả báo PH, gán | Lead giữ việc, ghi và gán được; TVV khác làm thay; GVCN chỉ xem | 36c, 46 |
| Head | HV đổi chi nhánh khi PA chờ MT kế | Head mới thấy việc, Head cũ hết | 46 |

## Mảng 9 · Đầu ra, Lịch thi, sau thi (Head, GVCN, TVV)
| Vai | Bấm | Phải thấy | Nguồn |
|---|---|---|---|
| ★ Head, lớp thường | Kết quả đầu ra: chốt một HV khi dòng khác đang chọn; chốt thiếu lớp / tuần / lý do | Dòng kia giữ nguyên; nhắc đúng ô | 57a |
| ★ Head | "Chốt và giao việc" | Sinh việc Bàn giao, Trao đổi với PH, Chuyển lớp đúng | 57a |
| ★ Head | Bỏ chốt rồi HT; HV đã chuyển ngay; Lên FT chưa Target; không đạt MT0; reset bậc một HV; "+ Mở lớp mới" ở ô Lớp | HT đúng từng ca | 57a |
| ★ GVCN | Nhận xét rời tab khi chưa rời ô; hai GVCN cùng sửa; tải lại | Không mất chữ, "Đã lưu · HT" | 57a, 42b-2 |
| TVV, GVBM | Mở tab Cuối khoá | Chỉ chữ, không nút, không ô tích | 57a, 45 |
| ★ Head | FT, panel Chốt lộ trình: tích hai HV khác Bước tiếp, Lưu nháp, Chốt, HT | "Lớp mới, Tuần khoá"; HV không tích giữ nguyên; chung Bước tiếp thì mở | 43b-2, 35d |
| Head | Cuối khoá 5 HV tích 2, "Chốt 2 HV", CV làm lại bước 6; "Ngay hôm nay" trộn "Từ tuần", Kỳ vọng | 3 HV "Chưa chốt", chữ còn; việc còn tới khi chốt hết | 35d, 22b |
| ★ TVV, Head | Học tiếp kèm đổi lớp, mở lại (hồ sơ, CV) rồi HT; chờ quá 15 phút | HT trả đủ; hết nút và có lý do | 36b |
| GVCN | Lịch thi › Nhập KQ, chọn hướng, tích Giao việc, Lưu, HT; chỉ nhập điểm; chọn Kết thúc, HT 15 phút | TVV / BPXL nhận đúng việc rồi dừng khi HT; việc Chọn bước tiếp sang TVV | 40c-2 |
| GVBM, BPXL | Mở Lịch thi | Không có Nhập KQ | 40c-2 |
| TVV | Việc Thi thật ở CV: tích Không thi, chọn hướng; Lịch thi gõ sai ngày, xoá trắng, đổi tháng | HT từng lần; HV sang bảng tháng mới | 40c-2 |
| GVCN, Head, TVV | Học tiếp kèm lịch thi, đổi lịch ở hồ sơ, lộ trình mới, Kết thúc rồi HT; KET / PET nhập điểm Cambridge | Đúng; KET / PET không có Bước tiếp | 27, 40c-2, giao diện |
| Head | Lớp đã kết thúc: đổi mốc, huỷ lịch, HT; kết thúc lớp còn HV rồi HT; mở lại từ Lưu trữ | Đều hỏi Mở lại lớp; đóng hộp không lỗi | 52, 47b |

## Mảng 10 · Duyệt, chuông, theo dõi, giao việc (Head, GĐCN, CX, mọi vai)
| Vai | Bấm | Phải thấy | Nguồn |
|---|---|---|---|
| ★ Head | Trang Duyệt: năm thẻ bằng chuột rồi bàn phím, HT; gõ lý do rồi bấm thẻ khác, đổi lọc, kéo hẹp; mất mạng khi Duyệt | Chữ còn; thẻ ở lại; có yêu cầu mới không đổi thẻ đang xem | 42c |
| ★ Head | Ba Đề xuất PA cùng lớp: Duyệt, Từ chối; tích rồi tìm cho khuất một dòng | Đúng thẻ đã tích | 42c |
| Head | Xin ý kiến › Trả lời + Thêm PA; Đề xuất chuyển lớp › Xem phiếu › chốt; Đã xử lý › Huỷ quyết định | Mỗi loại đúng; thẻ người khác vừa xử lý báo đúng | 42c |
| ★ GĐCN, QT, CX | Mở Duyệt, đổi chi nhánh; CX duyệt thẻ Ý thức ở tab lớp | "n yêu cầu ở chi nhánh khác"; CX không thấy trang Duyệt | 42c |
| ★ GV, GVCN → Head | Gửi từng loại yêu cầu, Sửa, Rút, gửi lại thẻ bị từ chối | Head chi nhánh một tin mở đúng thẻ; một Head duyệt thì tin Head kia mất | 49b, 42c |
| GVCN, TVV | Tin gộp: bấm từng HV, "Đã xem hết" rồi HT; sửa hạn hai lần / 30 phút; "Mở lần" và HT sau hai vi phạm | Một tin gộp, HT rút đúng mục; chữ trong tin giống danh sách | 39f, 37c |
| ★ Mọi vai | Bấm tin cũ: Báo cáo PH đã đủ, vi phạm xong, "Bạn thôi lớp" quá 30 ngày, lớp kết thúc | Ra đúng panel hoặc chỉ đọc, không 403 | 45, 47a, 32d |
| TVV, GVBM | Đang theo dõi: SOS của HV mình; làm xong báo PH; nhận mô tả Case | Chỉ xem; dòng rời / sang đúng mục; Head đổi TVV thì dòng đổi người ngay | 33c, 42a-2 |
| ★ BPXL | Head giao Xếp lịch MT cho GV; BPXL chi nhánh và chi nhánh khác | Thấy không điểm, không Case; khác chi nhánh không thấy | 33c |
| GV, TVV, GVCN, Mọi vai | Bỏ theo dõi rồi tải lại, HT; theo dõi Vận hành từ chuông; chỉ theo dõi Case, Nhập điểm: tự bỏ | Không hiện lại; HT thì về | 33c, 39d, 45, 42a-2 |
| Head, TVV | + Task: một rồi hai HV, bỏ một người, tự giao cho mình | Theo dõi giữ sửa tay; TVV tự giao thì trống; Chấm, Báo cáo PH không ô trống | 39d |
| TVV | Ghi Trao đổi với PH SOS: ô Theo dõi; GV mở Mô tả Case SOS | GVCN, Head, GĐCN, Lead TVV, GV; không ✕ ở Case, "+ Thêm người" được | 39d |
| ★ GV mới | Đổi người viết / đổi GV: chuông "Việc mới" / "Việc chuyển sang" | Ra đúng dòng; GV cũ chỉ xem | 32b, 32c |

## Mảng 11 · Admin: lớp, HV, chương trình tự đặt (Admin, Head, GV)
| Vai | Bấm | Phải thấy | Nguồn |
|---|---|---|---|
| ★ Admin MB | Mở lớp FT, đổi GVCN "Hôm nay", HT; GV bộ môn "Từ tuần" rồi huỷ; lớp đã kết thúc | Được; lớp kết thúc không nút Đổi; không ô BPXL | 32c |
| ★ Admin CP, GVCN kiêm Admin, TVV, Head, BPXL | Mở lớp MB / lớp CP | Không nút của Admin MB; người kiêm chỉ đổi GV bộ môn | 32c, 39e, 47b |
| Admin MB | + Lớp một / nhiều, có / không GV; "+ Mở lớp mới…" từ Chuyển nhiều HV | Tạo được, chuyển HV vào ngay | 39e |
| ★ Admin MB | Đổi khai giảng (Dời / Không dời), đổi số lớp và chương trình lớp có HV, HT | Câu hỏi hệ quả; HT đúng; hồ sơ HV có lịch sử Tuần bắt đầu | 39e, 47b, 52 |
| ★ Admin | + Học viên dán Excel có dòng lỗi, "6.5 KCK", ngày "05/03/09", HT lô | Dòng lỗi báo, dòng khác thêm; ra 05/03/2009 | 39e, 52, 45 |
| Admin | Sửa thông tin cả lớp: email, TVV, Target nhiều HV một lý do | Ô Target, môn, Tuần bắt đầu theo quyền từng màn | 39e, 47b |
| Admin | Chuyển lớp FOU → FT cho HV chưa Target (một và chọn nhiều) | Không ô KCK, gõ 6.5 được; TVV, Head có KCK | 53b |
| Quản trị | Chương trình không Test (môn có dấu, `/`, đổi thứ tự, 0 môn), bật Báo cáo PH, tắt rồi HT | Tạo lớp từ thông báo được | 50a |
| Head → GV | Lớp chương trình tự đặt: xếp / dời / huỷ Test, HT; GV nhập, Vắng, sửa điểm | Việc Chấm Test đúng tên; HV không học môn không có việc | 50a, 40a-1 |
| GVCN, TVV, BPXL | Vi phạm, Case, Báo cáo tháng môn tự đặt; xuất; link cũ `?tab=phan-tich` | Đúng tên môn; "Không học"; BPXL không cột Vi phạm; về tab Học viên | 50a, 53c |
| Quản trị, Head, GV | 12 tuần "Unit 1 / Unit 2 / Cuối kỳ", HV vào tuần 6, chương trình lặp 6 tuần, HV trượt Toán | Đúng tên ở mọi trang; "Unit Test 1, 2"; chip SOS ghi "Toán" | 50b-1 |
| ★ Quản trị → GV | Sửa chương trình đang có lớp "Cả n lớp", HT; làm lại, GV nhập một điểm rồi HT | Lần hai báo không HT được, điểm còn | 50b-2 |
| Head | Đổi chương trình lớp có bài tự đặt sang FOU rồi đổi lại | Không mất bài | 50b-2, 50a |
| Admin | Kế hoạch Test (HV sang chi nhánh khác) mở MT lớp cũ | Nút Xoá từng môn tắt | 53b |

## Mảng 12 · Hồ sơ, Danh sách, Phân tích, Quản trị, tiếng Anh
| Vai | Bấm | Phải thấy | Nguồn |
|---|---|---|---|
| ★ GVCN, GVBM, TVV, BPXL | Hồ sơ HV: ba nhóm Điểm / SOS và PA / Ý thức, hai tab "Ý thức - Vi phạm" và "Tình hình học tập - SOS", link cũ | Đúng quyền từng ô; BPXL không thấy Case; số SOS theo MT | 43a-1, 40b-2 |
| Mọi vai | Vào hồ sơ từ CV / link / GV lớp cũ, ‹ n/N ›, Quay lại, nút lùi trình duyệt; phiếu MT sửa điểm; đổi Target, Dự kiến thi | Về đúng nguồn, giữ tab; Overall đổi theo | 43a-1, giao diện |
| GV, GVCN | Công việc "Lớp đã học", đọc bàn giao cũ; Tổng kết lộ trình đã đóng; `?tab=hanh-trinh`; `?tab=dau-ra&em=`, `?che-do=lo-trinh` | Mở đúng, không trang trống | 31, 42b-2 |
| GV, TVV, Head, BPXL | Danh sách: GV một / nhiều / chưa lớp; "HV của tôi" ⇄ "Mọi HV"; thu cột lọc, tải lại; Xuất Excel theo ô tích | GV mở Danh sách gập; chưa lớp mở CV; lọc còn; BPXL có "Việc tuỳ chỉnh" | 40c-1 |
| GVCN, Head | Hồ sơ Lớp bốn cách xem, ⋯ ở dòng HV mọi vai, "Chưa ai nhận ▾", nút mở cạnh tên; 1280 | Không lấn chip, cột cân | 39g, 42b-2 |
| GVCN, GVBM, Head, TVV | Phân tích lớp: bấm điểm, sửa, HT; ghi kết quả PA từ "n PA chưa có kết quả"; lớp chưa thi, thường, Pre FOU | Số đổi tại chỗ; không màn rỗng; Xếp lịch không thấy tab | 39c |
| Head, GĐCN | Phân tích › SOS 3 tháng, bấm số, lọc GV, ba cột, bốn cách xếp, Excel; › Giáo viên / Thi thật bấm sang lớp; Test Fast Track tắt nhóm Kết quả | Đúng dòng mở; Excel đủ cột | 39c, N426, 53c, bố cục A |
| Quản trị, Head | Hạng mục: thêm, sửa, ẩn, HT, hai cửa sổ; Quyền theo vai, Đã xoá tutor cũ, menu không còn Tutor (`/tutor` ra Tổng quan) | Đúng quyền; không còn Head tutor; Xếp lịch xem CN khác không thấy điểm | hạng mục, 33a, N426, 39a-1 |
| ★ Quản trị, mọi vai | Đổi email rồi HT, đăng nhập email cũ; Hồ sơ cá nhân Lưu, gõ ô khác rồi HT; Ghi chú TVV / Lead / QT / CX | Đăng nhập được; chữ đang gõ còn; vai khác sửa hồ sơ không mất Ghi chú | 37c, giao diện |
| Quản trị | Hạn mặc định ("còn xem" Bàn giao, "Ghi kết quả PA" 4 tuần, họp vi phạm), sửa tên việc phối hợp, HT, khôi phục | Có lịch sử, khôi phục được | 33b, 35c |
| Mọi vai | "?" đầu trang CV, Chấm bài, hồ sơ lớp, Tổng quan; 1280 Quản trị › Chương trình; hộp ở Tài khoản với cửa sổ thấp | Đúng tên nút, cả tiếng Anh; nút Lưu luôn thấy | 34, 50b-2 |
| GV, GVCN, tiếng Anh | Gửi đề xuất Target trùng / trùng mục, hai người lưu một HV, Không xử lý, Thu hồi, HT quá giờ; Danh sách lọc, Lịch thi, KQ thi | Câu báo tiếng Anh, chữ còn; "Student list", "3/7 students"; "GVCN" ở hồ sơ GV (60b) | 53a, 37b, 33a, 58 |
| Mọi vai | Ô giờ (gõ đè, xoá trống, 14:00 → 23:59, HT); chuông nhiều tin góc màn; chip CV ở 1440 và 1280 | Đúng, không chồng | hạn BPXL, bố cục B |

## Đợt vào main sau cùng: bấm thêm
| Đợt | Vào mảng | Ghi |
|---|---|---|
| 43a-2 (Hồ sơ HV: sự kiện lộ trình, Hành trình, phiếu chuyển lớp, bảng điểm HV mới) | 12, 7 | agent của mảng đó bấm thêm mục "Để bấm thử cuối" ở `2026-12-26-sau-v75/ban-giao-43a-2.md` |
| 43c (khung việc vừa giao ở chuyển lớp, đổi GV, cuối khoá, duyệt; Chọn TVV trong dòng, #3663) | 7, 9, 10 | agent của mảng đó bấm thêm mục "Để bấm thử cuối" ở `2026-12-26-sau-v75/ban-giao-43c.md` |
| 44 (MT 4.1) | 2, 4, 5 | agent của mảng đó bấm thêm mục "Để bấm thử cuối" ở `2026-12-26-sau-v75/ban-giao-44.md` |
| 60a (lỗi máy chủ: HV hai lớp, Tuyến, TVV, Theo dõi, thẻ Kết thúc PA) | 3, 6, 10, 4 | agent của mảng đó bấm thêm mục "Để bấm thử cuối" ở `2026-12-29-dot-60/ban-giao-60a.md` |
| 60b (chữ lý do bỏ bước SOS, ✓ ở CV, cột Bàn giao, lưới Tiến độ, tiếng Anh) | 1, 5, 7, 12 | agent của mảng đó bấm thêm mục "Để bấm thử cuối" ở `2026-12-29-dot-60/ban-giao-60b.md` |

## Tổng hợp
| Mảng | Vai chính | Tình huống | Chuẩn bị trên bản chép |
|---|---|---|---|
| 1 | GV, GVCN, Head, Admin | 13 | GV hai lớp cùng tuần thi; lớp vừa đổi GV; vài việc quá hạn |
| 2 | GV, GVCN, BPXL, Admin | 13 | MT đã có điểm, MT còn một kỹ năng trống; bài quá 30 ngày; HV đã huỷ MT |
| 3 | GV, GVCN, Head, CX, TVV, BPXL | 12 | HV RP 2.1 + M; HV đủ 3 vi phạm; chi nhánh có cả CX và GĐCN |
| 4 | GV, Head, GVCN, TVV | 14 | PA cũ đang nợ, PA mới, Case chờ Head, Case lô nhiều HV |
| 5 | GVCN, GVBM, Head, TVV | 13 | SOS vừa chốt chưa chọn bước; tuyến mở từ trước; HV SOS → đạt → SOS |
| 6 | GV, Head, TVV, Admin | 13 | đợt báo cáo tháng quá hạn; HV đổi lớp giữa tháng, lên FT tuần cuối |
| 7 | Head, GV cũ / mới, GVCN, TVV | 12 | HV có Case + PA chuyển được; lớp chưa có GV; lệnh chuyển tuần sau |
| 8 | Head, Admin, TVV | 13 | HV Tạm dừng, Kết thúc, Bảo lưu đã tới tuần; HV chưa có TVV |
| 9 | Head, GVCN, TVV | 13 | lớp thường đã có điểm Final; FT tới cuối khoá; HV có lịch thi thật |
| 10 | Head, GĐCN, CX, mọi vai | 13 | vài yêu cầu chờ duyệt mỗi loại; tin cũ; hai chi nhánh |
| 11 | Admin MB / CP, Quản trị, Head | 14 | hai chi nhánh, chương trình không Test và có bài tự đặt |
| 12 | mọi vai | 13 | HV có lộ trình cũ; tài khoản đủ vai |

**Tổng 12 mảng, 156 tình huống.** Trước khi chạy: chép `mig.sqlite` ra scratchpad, seed lại demo cho 35c, thử hạn TVV trên bản chép thật.

**Thứ tự nên chạy:** 5 → 3 → 4 → 7 → 8 (luồng nối nhiều vai, sai thì ảnh hưởng nhiều nhất) → 9 → 6 → 2 → 10 → 11 → 1 → 12. Mỗi mảng chạy lần lượt các dòng ★ trước. Đợt 60 vào main sau thì chạy lại mảng 3, 6, 10 cho ý của 60a.

## Phải có người thật hoặc công cụ riêng
- Gửi thư nhắc thật (chỉ bấm "xem thử" và so tên việc với CV, `16c`); gửi ảnh qua máy chủ thật; đẩy tin trên máy có bật thông báo (`49b`: máy của chính mình không kêu).
- Qua nửa đêm: màn đang mở tự đổi ngày, chữ gõ còn (`n394`, `20`).
- Turso giả `tests/hranaGia.ts`: bảy ca Đợt 20, năm ca 20c (tệp cục bộ không qua phần nhớ này); Đợt 48 lượt 2.
- Mất mạng đúng lúc đã ghi mà chưa nhận trả lời (`36b` ý 7, `22c`): cần chặn mạng ở máy thật.
- Đẩy nút ở chân panel Sau thi (`36b`): chưa chụp được ảnh. Panel Chấm ba môn (`40a-2`): chưa có lớp mẫu giao đúng ba môn cho một GV.
- "Chưa có GVCN" ở việc chính SOS và hai dòng bàn giao khác hạn (`25b` ý 7): dữ liệu không có ca này, chỉ phép kiểm máy.
- Chủ SP quyết trước khi bấm (`37/de-sau.md`): tự bỏ theo dõi việc Vận hành, hạn Thêm PA khi HV quay lại.

## Tệp nguồn (`docs/superpowers/specs/`)
- 25a–d, 26, 27: `2026-12-24-dot-25-sua-cuoi/`, `-ghi-vang-dau-gach/`, `-dot-27-sua-gom/` · giao diện: `2026-12-23-dong-bo-giao-dien/` + PR 3419 · bố cục A/B: `2026-12-24-chinh-bo-cuc/`
- N426, hạng mục, hạn BPXL, N434: `2026-12-24-{sos-so-truoc,hang-muc,han-bpxl,chon-buoc-sos}/` · 16c, 20: `2026-12-23-*` · 22b, 22c: `-loi-co-san/` · 24a: `-loi-gom-dem/` · n394: `-gio-han/`
- 31: `2026-12-25-bo-hanh-trinh/ke-hoach.md` · 32b–d, 34: `2026-12-25-dot-{32,34}/` · 33a–d: `2026-12-25-gop-y-buoi-hop/` · 35a–d, 36a–c: `2026-12-25-dot-{35,36}/`
- 37a–d, 38, 46–54: `2026-12-26-dot-NN/` (45: `ke-hoach.md`, không có tệp bàn giao) · 50: `2026-12-26-chuong-trinh-tu-do/` · 39a-1…43b-2: `2026-12-26-sau-v75/ban-giao-*.md`
- 55a–c, 56, 57a–b, 58, 59: `2026-12-27-dot-55/`, `2026-12-28-dot-{56,57,58,59}/`

**Đợt không có mục "Để bấm thử cuối":** 32a (nút + Task, ngày sinh), 45 (ý lấy từ danh sách cũ), 48 lượt 1. Đợt 30 chỉ là mockup.
