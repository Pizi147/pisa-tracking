# Bàn giao 62h · Lịch sử ghi đúng ai làm (N542, ý 1 đến 4)

Nhánh `claude/dot-62h-lich-su`, từ `claude/dot-62` (`f20c72e51`). Chưa mở PR, chưa chạy check đầy đủ (PTA gộp vào `claude/dot-62`). Không migrate, không đổi quyền. Ý 5 (đổi "máy" thành "hệ thống" cả web) chưa làm, đúng kế hoạch.

## Bốn ý
| Ý | Gốc | Sửa ở | Phép kiểm |
|---|---|---|---|
| 1 | Hẹn tới tuần chạy bằng quyền của người lưu hẹn sau cùng, nên nhật ký và tin mang tên họ như vừa bấm | `platform/audit.ts` `theoHen`, `vaiTheoHen`, `TEN_NK`: dòng nhật ký giữ `actor_user_id` thật, thêm dấu `_theoHen` = [lượt, người hẹn, việc]. Bọc ở `buocTiep.ts` `batDauHenDenHan`, `lenhChuyen.ts` `thiHanhLenhDenHan`, `thiHanhLenhKhiQuayLai`, `trangThaiHv.ts` `chayHenQuayLai`, `phanCongGv.ts` `apDoiDenHan`. Đọc ở `lichSuSua.ts`, `lichSu.ts`, `lichThi.ts`, `nhatKyQuanTri.ts`, câu "… vừa sửa" ở `cycles.ts`, `suaCaLop.ts` | D62h-2 đến 6 |
| 2 | `lichSuSua.ts` chỉ so Bước tiếp và Hẹn bắt đầu; hai ô đó không đổi thì cả dòng bị ẩn | `lichSuSua.ts` `oBuocTiep`, `COT_BT_TRUOC`: so lựa chọn (`vao`) với lần ghi liền trước của cùng lộ trình, trong cùng câu đọc. Dòng ghi trước đợt này cũng hiện | D62h-1 |
| 3 | `student.status` ghi cờ `buocTiep: true`, bị đọc như lựa chọn Bước tiếp | `lichSuSua.ts`: ô Bước tiếp chỉ đọc từ việc `cycle.buoc_tiep`; các dòng cùng một lượt hẹn gộp một khối. Kèm hai lỗi lộ ra khi gộp: giá trị mới nhất là trống bị lấy nhầm giá trị cũ hơn; học lại không ghi phần bỏ lưu trữ, nên khối ghi HV bị lưu trữ | D62h-2, 3 |
| 4 | Lưu xong, ô mở lại trước khi bản mới tải về: lần bấm sau tính từ danh sách cũ, gửi kèm cả các ô khác của bản cũ | `web/src/lib/luuChac.ts` `taoGopSua` (gửi lần lượt, bấm tiếp thì gửi thêm một lần với mọi ô mới nhất), `PanelBuocTiep.tsx`, `PanelLoTrinhMoi.tsx` `KhoiLoTrinhDaLuu`. Áp cho mọi ô lưu ngay của ba khối đã lưu: Lộ trình mới, Học tiếp, Dừng | D62h-8 |

Lỗi khi lưu ô: lựa chọn vẫn hiện, có **Thử lại** ngay tại ô. Ô khác không còn bị khoá trong lúc đang lưu; chỉ khoá khi đang mở hộp giao việc hoặc đang Hoàn tác.

## Đã thử trên app
DB giả riêng, app chạy thật, giao diện tối 1440 (ảnh ở scratchpad, không commit):
- Lịch sử HV, chuỗi TVV hẹn → Head giữ lớp → sửa Môn học ba lần → hệ thống thi hành: đủ sáu khối, đúng tên từng người.
- Lịch thi › ô kết quả › Bước tiếp, mỗi lần lưu chậm 0,4 giây: bấm năm môn liền nhau, gửi hai lần, máy chủ giữ đúng cái đang thấy.
- Mất mạng lúc bấm: môn vẫn hiện, báo lỗi và Thử lại tại ô; bấm Thử lại thì lưu đúng.
- Bản chép dữ liệu thật tới 25/12 01:46 (chép ra thư mục tạm, đã xoá): 152 HV từng có Bước tiếp, đọc Lịch sử không lỗi, không còn "true", dòng cũ hiện ra các ô đã sửa, chậm nhất 5 ms một HV. Tám lần lưu chiều 25/12 nằm ngoài bản chép này.

Khung Tổng kết ở Hồ sơ HV (nút Đổi) là biểu mẫu có nút lưu riêng, không có lỗi bấm nhanh, không sửa.

## Tốc độ + compute
Không thêm câu SQL nào, không thêm request nào.

| Đường | Kết quả |
|---|---|
| `GET /lich-su?loai=hv`, một lần hẹn → thêm sáu lần sửa | 6 → 6 câu (D62h-7) |
| Cùng đường, chuỗi đã thi hành hẹn | 7 câu |
| Thi hành quyết định chuyển lớp | tên người ra quyết định đọc chung câu lấy lệnh, không thêm câu |
| Bấm nhanh Môn học n lần | trước n POST; nay nhiều nhất 1 đang chạy + 1 gộp mỗi lần chờ, một lượt tải lại ở cuối |

## Câu hỏi logic (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Quét hai lần không chạy lại hẹn, luật cũ giữ nguyên | prOv13m, prN224 |
| D3 | Lưu xong panel giữ mở, ô không dựng lại, chữ đang gõ ở ô khác còn | D62h-8 · bấm thử cuối |
| E5, G3 | Hoàn tác một lần sửa ô, Hoàn tác đổi lớp: đường máy chủ không đổi | prN254, prDot25b, prDot37a |
| F3 | Không đổi ai được xem, sửa gì; quyền lúc thi hành vẫn theo người hẹn | D62h-2, prOv15i1 |
| G2 | Hẹn áp đúng lần lưu cuối | D62h-2 |
| H1 | Tin lúc thi hành không còn mang tên người như vừa bấm; người nhận như cũ | D62h-4 |
| I1 | Không migrate | không có |

## PTA cần biết
1. Dòng cũ không có dấu, nên ba khối 00:05 28/12 trên bản chính **vẫn mang tên người đó** (chỉ mất chữ "true"). Không suy đoán ngược để khỏi gán nhầm. Tám lần lưu ngày 25/12 thì sẽ hiện ra nhờ ý 2 (chưa thử trên chính dữ liệu đó).
2. "Theo hẹn của ai" là người **lưu hẹn sau cùng**, không phải người hẹn đầu tiên. TVV hẹn, Quản trị sửa ô sau đó thì ghi theo hẹn của Quản trị; các dòng sửa ở dưới cho thấy đủ từng người.
3. Ô của Lộ trình mới, Học tiếp chỉ hiện khi đang hẹn. Áp ngay thì Lớp, Môn, Target… đã có dòng riêng, hiện thêm sẽ lặp.
4. Chưa hiện ở Lịch sử khi sửa: Ghi chú và ô Giao việc của lịch hẹn.
5. Lịch sử của một ô điểm (`attempt_schedule_history`) không dùng nhật ký chung nên chưa có dấu "theo hẹn".
6. Quyết định chuyển lớp ở Cuối khoá của nhiều người ra cùng lớp, cùng tuần vẫn chạy và ghi theo người đầu, như trước. Giữa khoá thì mỗi HV đã ghi đúng người của mình.
7. Lưu ô bị mất mạng rồi sửa tiếp ô khác: lần sau gửi cả hai ô. Target, Số lượng MT sai thì báo ngay tại ô, không gửi.

8. N254-13 so nguyên văn một dòng trong `PanelBuocTiep.tsx`; dòng đó viết lại nên phép kiểm đổi theo, ý kiểm giữ nguyên.

Chú thích `ponytail:` mới: không có.

## Sửa sau rà của PTA (lượt hai, làm cùng nhánh 62i)
| Chỗ | Kiểm lại trước khi sửa | Sửa | Phép kiểm |
|---|---|---|---|
| 1 · Target KCK ghi sai người hẹn | Có thật: hai Head cùng lớp, cùng tuần, dòng Target của HV thứ hai ghi theo Head thứ nhất | `lenhChuyen.ts` `trongQuyetDinh`, dùng ngay trong `datKck` nên giữa khoá và cuối khoá cùng đúng | D62h-4b |
| 2 · Ô bị máy chủ từ chối | Có thật: Target bị từ chối kéo lần bấm môn sau đó hỏng theo | `taoGopSua`: lần gửi nhiều ô bị từ chối thì gửi lại từng ô; ô sai giữ chữ, báo tại chính ô đó, có Thử lại riêng, không gửi kèm nữa. Hết phiên, mất mạng thì giữ như cũ. Học tiếp và Dừng nay cũng chỉ gửi ô vừa đổi | D62h-9 |
| 3 · Làm mới và Hoàn tác | Có thật: bấm hai môn liền nhau, Hoàn tác chỉ lùi một | Làm mới các màn sau mỗi lần lưu được. Hoàn tác lùi hết các lần lưu của loạt bấm | D62h-10, 11 |
| 4 · Target đang gõ bị đè | Có thật: đang gõ "6.5" thì ô thành "6.0" | Đang gõ dở thì giữ chữ; Số lượng MT cũng vậy | bấm trên app |
| 5 · Đổi lộ trình lúc đang gửi | Ở Lịch thi **không xảy ra** (lần gửi sau vẫn vào đúng lộ trình cũ); bốn chỗ PTA nêu chưa bấm được từng chỗ | `key` đặt ngay trong `PanelBuocTiep`, phủ cả năm chỗ gọi, thay vì thêm ở từng chỗ | bấm trên app |
| 6 · Đóng panel lúc lưu lỗi | Có thật: đóng rồi mất mạng thì im lặng | Thông báo chung "[HV] · Bước tiếp chưa lưu: …" | bấm trên app |

Lúc bấm thử còn thấy một lỗi do chính bản sửa: gõ lại đúng số cũ rồi bấm Hoàn tác thì lùi nhầm lần sửa trước. Đã sửa: không có gì đổi thì không hiện Hoàn tác.

Ba chỗ 2, 3, 6 chung một commit vì cùng một hàm và cùng một chỗ nhận kết quả.

`ponytail:` mới, `luuChac.ts`: mất mạng **sau khi** máy chủ đã ghi, rồi bấm tiếp giá trị khác, thì Hoàn tác lùi thiếu một bước.

## Sửa sau rà phần 62j (N546), làm trên nhánh này
| Chỗ | Kiểm lại | Sửa | Phép kiểm |
|---|---|---|---|
| 1 · Rớt mạng giữa lúc chuyển một HV | Có thật: HV bị ghi "Lỗi hệ thống", bỏ cả ngày, người quyết nhận tin | `thiHanhGiuaKhoa`: lỗi tạm ném tiếp, cả nhóm cuộn lại và giữ hẹn | D62j-4 |
| 2 · Nhóm đầu hỏng chặn nhóm sau | Có thật, dựng được trên Turso giả | `db.ts` `gapLoiTam`: máy bận hoặc sắp hết giờ thì dừng cả lượt; rớt mạng hoặc mất giao dịch thì giữ hẹn nhóm đó, làm nhóm kế | D62j-5, 7, 8 |

Ba điều thêm ngoài lời rà, thiếu thì bản sửa 2 không đúng:
- Phải nối lại sau khi rớt: không nối lại thì nhóm kế cũng hỏng theo (D62j-8).
- Một lớp có hai lịch đổi GV cùng tới hạn: lịch trước bị giữ thì lịch sau của lớp đó cũng đợi, không thì lượt sau lịch cũ đè lên GV mới (D62j-6).
- `batDauHenDenHan` lúc đọc trước đây không có hạn giờ, nay 3 giây như chuyển lớp.

Các `catch` khác trong lượt quét: hẹn Quay lại học vốn đã giữ hẹn, nay dùng chung `gapLoiTam`; đường cuối khoá, Bảo lưu, Dừng học không có `catch` từng HV. "Ngay hôm nay" dùng chung hàm: rớt mạng vẫn huỷ cả lần lưu như trước, câu báo đổi từ "Chưa chuyển được…" sang câu lỗi chung của app.

`ponytail:` mới, `db.ts`: nhóm đầu mà tự nó mất hơn 3 giây mới hỏng thì lượt quét lúc đọc hết hạn trước khi tới nhóm sau; nhóm sau khi đó chỉ chạy ở hàm sáng thứ Hai. Gặp thật thì cho nhóm vừa hỏng xuống cuối hàng.

## Hẹn Tạm dừng, Kết thúc học: báo ngay lúc lưu (N543 ①, N539 ⑳, PTA giao 29/12)
Áp cho quyết định chuyển lớp hướng Bảo lưu, Dừng học đặt từ tuần sau. Mã ở `server/src/classes/henNghi.ts`; mọi đường ra, sửa, huỷ, khôi phục, Hoàn tác đều qua một chỗ (`dongBoLienPhongLenh`).

| Lúc | Ai có tin | Chữ | Phép kiểm |
|---|---|---|---|
| Lưu hẹn | đúng người đang nhận lúc thi hành, trừ người bấm; nhiều HV một lần thì một tin mỗi người | "Tạm dừng từ W4 MAR · [HV] · [lớp]" | D62i-6a, 6b |
| Tới tuần | chỉ người chưa có tin (GV, TVV mới phụ trách) | "Tạm dừng · [HV] · [lớp]" như cũ | D62i-6a, 6c, 6f |
| Đổi tuần, đổi hướng | chưa đọc: tin cũ thay bằng tin mới; đã đọc: thêm một tin | "Đổi hẹn · Tạm dừng từ W1 APR · …" | D62i-6c |
| Huỷ hẹn, đổi sang chuyển lớp | chưa đọc: gỡ; đã đọc: một tin | "Đã huỷ hẹn · Tạm dừng từ W4 MAR · …" | D62i-6b, 6d, 6e |
| Hoàn tác, khôi phục | về như trước | | D62i-6c, 6d, 6e |

Lưu hẹn không sinh việc, không đóng việc; việc còn mở của HV đóng ở lúc thi hành như cũ. Đổi mỗi lý do thì không báo. Hẹn đặt trước bản này chưa ai có tin: tới tuần vẫn báo đủ.

**PTA xem lại:** người nhận của **Kết thúc học** lúc thi hành chỉ có GVCN, TVV, BPXL; lúc lưu tôi giữ y vậy ("đúng những người đang nhận"). GV bộ môn, Head, GĐCN không có tin Kết thúc học ở cả hai lúc. Muốn đủ như Tạm dừng thì đổi một chỗ (`nguoiNhanLo`).

Hệ thống tự bỏ hẹn vì HV đã rời lớp: gỡ tin chưa đọc, không gửi thêm "Đã huỷ hẹn", vì chuyện mới đã có tin riêng. HV quay lại học khi hẹn đã tới tuần: tin để nguyên, như tin Tạm dừng thường; người ra quyết định vẫn có tin như trước.

`ponytail:` "ai đã được báo gì" đọc từ chính khoá của tin, không thêm bảng. Xoá tin bằng tay trong DB thì người đó được báo lại lúc tới tuần.

Tốc độ: ra, sửa, huỷ, thi hành quyết định chuyển lớp thường không thêm câu SQL nào; huỷ nhiều, khôi phục thêm hai câu một lần bấm; quyết định nghỉ thêm vài câu cho cả lô, không theo số HV (trừ tin nhiều HV phải viết lại: một câu mỗi tin).

Đã kiểm (không chạy check đầy đủ, chưa bấm trên app): sau khi gộp `claude/dot-62` tới `6518e51e2`, chạy 17 tệp kiểm liên quan và `tocDo.run` đạt hết, `tsc` máy chủ và web sạch. 22 tệp liên quan khác đạt ở lượt trước hai chỗ sửa cuối (HV quay lại học giữ tin; Hoàn tác Tạm dừng đọc chung lượt mạng), không chạy lại.

## Gọi "hệ thống", không gọi "máy" (ý 5, N542, PTA giao 29/12)
Đổi 141 chỗ ở 74 tệp (web, máy chủ, `shared/domain`, Hướng dẫn, khoá từ điển Anh). Bản Anh vốn không gọi là "machine", không đổi. Chỉ đổi chữ, không đổi luật, không xếp lại dòng.

| Chữ đã lưu từ trước | Đọc ra ở | Cách |
|---|---|---|
| "Máy chốt · HV đã vào lớp" | Kết quả việc Nhận thông tin, lịch sử sửa Kết quả | `chuHeThong` lúc đọc |
| "Máy thu hồi · …", "Máy rút · …" | chuông, lý do bỏ Trao đổi với PH, lịch sử thu hồi, thẻ Chờ duyệt | như trên |
| "Máy mở đủ bước · …", "(máy chốt sau 7 ngày)" | chuông | như trên |
| "Không dự thi — máy tự dời" | lịch sử lịch Test | như trên |

- Hàm ở `shared/domain/chuHeThong.ts`, chỉ nhận đúng các câu phần mềm từng ghi: chữ người dùng gõ ("làm bài máy móc", "máy tính hỏng") giữ nguyên. Dữ liệu không ghi lại, không migrate, không thêm câu SQL.
- Chỗ duy nhất so nguyên chữ: xác nhận Nhận thông tin sau khi hệ thống tự chốt (`lienPhongBan.ts`), nay gỡ được cả câu cũ lẫn câu mới. Hoàn tác, đếm, lọc khác đi theo mã (`tu_rut`, `thu_hoi`), không theo chữ.
- Phép kiểm `prDot62hHeThong`: D62h-5a quét mọi chuỗi trong `web/src`, `server/src`, `shared` (chạy trên mã cũ bắt đủ 141 chỗ), danh sách miễn nằm ở đầu tệp; D62h-5b, 5c chữ cũ đọc ra chữ mới. Phép quét không xem `migrate`, `ops`, `db.ts` (chữ in ra cửa sổ lệnh).

- Phiên 62g làm nốt (nhánh `claude/dot-62g-chu-he-thong`): N434-4a tìm tin theo chữ cũ, sửa phép kiểm; `chuHeThong` nhận "— máy tự dời" mà không chứa chữ "Không dự thi" (Dot10-7c giữ nguyên); thẻ Phối hợp SOS của GV bớt một chữ, "hết hôm sau" (HD-DAI, trần 90).
- Đã mở app ở 1440 và 1280: "Hệ thống báo SOS 1", "Hệ thống" ở Tuyến nằm một dòng, không tràn. Tuyến có "Hệ thống rút · GV không phản hồi" chưa mở xem.

**Câu còn phân vân, PTA xem:**
1. "Khôi phục vi phạm hệ thống rút" (tên dòng nhật ký): đúng nghĩa nhưng hơi khó đọc; gọn hơn có thể là "Khôi phục vi phạm đã rút".
2. "Chưa có dữ liệu demo trong máy", "Chưa có dữ liệu mẫu trong máy" (màn chào bản chạy thử): để nguyên, hiểu là máy đang chạy bản thử.
3. "{form} chưa lưu · nháp giữ trên máy", "giữ chữ đang gõ trên máy": để nguyên, là máy của người dùng.

## Để bấm thử cuối
- Head chốt Bảo lưu hai HV từ hai tuần sau: GVCN, GV bộ môn, TVV, GĐCN có một tin ghi tuần; công việc của HV còn nguyên. Đổi tuần, rồi huỷ: tin đổi theo.
- Head, HV đang hẹn Lộ trình mới: bấm nhanh bốn, năm nút Môn học liền nhau, rồi mở lại panel: đúng cái vừa thấy; Lịch sử có dòng cho các lần sửa.
- Đổi Môn học rồi gõ ngay Target khi đang "Đang lưu…": chữ không mất.
- Ngắt mạng, bấm một môn: báo lỗi tại ô, môn vẫn hiện; nối mạng, bấm Thử lại.
- Đổi Lớp có hộp giao việc: đóng hộp thì Lớp về như cũ; Hoàn tác sau khi lưu thì các ô về đúng lần trước.
- TVV, GVCN mở Lịch sử của HV vừa được hệ thống chuyển lớp: "Hệ thống · theo hẹn của …".
- Gõ Target sai luật máy chủ rồi bấm một môn: môn lưu, lỗi nằm ở ô Target, chữ còn.
- Bấm ba môn liền nhau rồi Hoàn tác: về đúng trước loạt bấm.
- Đóng panel khi đang lưu lúc mất mạng: có thông báo.
- Mở tuyến SOS và một tuyến có vi phạm hệ thống rút: bước "Hệ thống báo SOS 1", "Hệ thống rút · GV không phản hồi" dài hơn chữ cũ, xem có xuống dòng lạ không.
- Mở chuông, tìm tin cũ "thu hồi · GV không phản hồi": hiện "Hệ thống thu hồi".
