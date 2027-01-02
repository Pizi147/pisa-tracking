# Bàn giao Đợt 92 · Chuông mỗi lần một tin (N629, N630, N631)

Nhánh `claude/dot-92-3fafa0`, nền `fef1570f8`. Kế hoạch: `ke-hoach.md`. Mẫu: `thiet-ke/v82/chuong.html` phương án ①.

## 1. Khoá tin nhận thêm HV hoặc thêm lần

Tìm bằng `dedupKey`, `LAM_MOI`, `MOI_LAI`, `tinCuSql`, `themVaoTinCu` và mọi câu `UPDATE notifications`.

### Trong bảng mục 2 của kế hoạch
| Khoá | Nơi gửi | Trước | Sau |
|---|---|---|---|
| `vang_lop:{lớp}:{tuần}` | `keHoach/tinVang.ts` | một tin mỗi lớp mỗi tuần | mỗi lần ghi vắng một tin |
| `case-mt:{lớp}:{MT}` | `cases/sos.ts` | một tin mỗi lớp mỗi MT | mỗi lần chốt điểm một tin |
| `cl-luot`, `cl-bg`, `cl-nt`, `cl-ngay`, `bao-ph-moi` | `classes/tinLuotChuyen.ts`, `classes/lienPhongBan.ts` | lượt sau vào tin chưa đọc | mỗi lượt một tin |
| `sap_nhan:{lớp đến}:{lớp nguồn}:{ngày}`, `lam_lai_ban_giao:{lớp}:{ngày}` | `classes/lenhChuyen.ts` | một tin mỗi lớp mỗi ngày | mỗi lượt một tin |
| `bl:cx:{bình luận}` | `worklist/binhLuan.ts` | một tin, đổi tên và số | mỗi người một tin |
| `gv:…:sua:{người}:{khung}` | `worklist/giaoViec.ts`, `yThuc/sosCha.ts` | gom 30 phút | giữ |

### Ngoài bảng (PTA duyệt 02/01/2027, đúng N629, N631)

**Tách: mỗi lần một tin, khoá riêng**
| Khoá | Nơi gửi | Trước | Sau |
|---|---|---|---|
| `nhan_case:{lớp}:{GV}:{ngày}` | `cases/tinNhanCase.ts` | HV sau trong ngày vào tin cũ | mỗi lần một tin |
| `bao-ph-vp:{các việc}` | `yThuc/baoPhTvv.ts` | lần báo sau thay tin chưa đọc của cùng HV | mỗi lần báo một tin; ghi lại đúng việc đó thì không thêm |
| `nt-ad:{việc chính}:{chi nhánh}` | `worklist/viecAdmin.ts` | HV (hoặc môn đổi GV) vào sau sửa vào tin chưa đọc | mỗi lần ra quyết định một tin. Khoá thêm `:{mã lượt hoặc giờ}` và các HV, môn của lần đó: huỷ, khôi phục, đổi tuần chỉ đụng tin của HV đó |
| `bc-ph-nguoi:{lớp}:{đợt}:{lượt}` | `classes/nguoiVietBc.ts` | lần đổi sau sửa chữ tin chưa đọc | mỗi lần đổi một tin. Người lại thôi viết ô đó thì tin giao việc chưa đọc bớt đúng ô đó, hết ô thì gỡ |

**Một lần bấm một tin**
| Khoá | Nơi gửi | Trước | Sau |
|---|---|---|---|
| `vp-tvv:`, `vp-cn:` | `yThuc/nhacNho.ts` | lưu trên 8 HV ra nhiều tin cho TVV | các lô của cùng lần lưu nối theo khoá gửi, thân ghi lỗi từng HV; lần lưu khác là tin khác |
| `ban_giao_xn:`, `ban_giao_xong:` | `classes/banGiao.ts` | một lần bấm nhiều HV ra nhiều tin | web gửi mọi HV trong một lời gọi nên một tin; mở lại một HV thì bớt đúng HV đó |

Các tin này là loại để biết, không đẩy ra điện thoại.

**Giữ**
| Khoá | Lý do |
|---|---|
| `gv:…:sua:` | ô tự lưu: mỗi lần gõ sẽ ra một tin. N629 cho gom 30 phút |
| `yt-bat-buoc:{HV}:{ngày}` | cùng một HV, cùng một việc "Cần xử lý". Trùng khoá chỉ khi trong ngày xoá bớt rồi lại đủ 3 vi phạm; khi đó tin lên đầu, chưa đọc |
| `bc-ph-han:{lớp}:{đợt}` | máy nhắc hạn của một việc, không phải ai làm gì. Hạn đổi thì hạn cũ sai, để hai tin dễ nhầm |
| `tuyen-le:{loại}:{sự kiện}:…` | khoá đã theo đúng sự kiện của đúng HV, không dồn người khác. Tạm dừng, quay lại, hẹn lại đã có giờ trong khoá nên mỗi lần một tin |
| `case_dong_gv:{Case}:{ngày}` | loại này không còn vào chuông (nhóm `bo`), đổi khoá không có tác dụng |

**Người giữ việc Admin:** HV vào việc đang mở ở lần sau thì người giữ cũng có một tin riêng, bấm mở việc của họ. Trước đây tin giao việc chưa đọc bị sửa chữ, đã đọc thì có tin "Cập nhật". Người nhận không đổi.
**Theo dõi:** huỷ HV của lần sau không gỡ Admin khỏi Đang theo dõi khi HV lần trước còn đang chuyển (`goNguoiHetLienQuan` xét theo từng lần).
**Tin gửi trước Đợt 92** không ghi HV ở khoá: đọc theo cột `hv`; tin Đổi GV cũ đọc môn từ chữ của tin, môn đổi thêm là tin riêng.

### Sửa sau lượt PTA rà (sha 97782f670), mỗi dòng có phép kiểm đỏ trước
| Chỗ | Trước | Nay | Phép kiểm |
|---|---|---|---|
| Tin Đổi GV gửi trước Đợt 92, đổi tuần hai lần | có tin "Đã huỷ" sai; môn đổi thêm bị sửa vào tin cũ | hai tin "Cập nhật"; chỉ báo huỷ khi huỷ thật; môn thêm là tin riêng | 92-4f, 92-4g |
| Tin Case đã đọc, SOS về tạm rồi chốt lại | không có tin | một tin mới; lưu y nguyên không thêm; rút lần chốt lại chỉ mất tin của lần đó | 92-2d |
| Tin bàn giao nhiều HV, một HV đã xoá hẳn | Mở lại, Huỷ của HV kia báo lỗi | lưu được, tin còn đúng HV còn lại, hết HV thì gỡ | 75b-18c |
| Tên vi phạm bắt đầu bằng "{" | lô sau không lưu; hộp chuông giấu tên đó | lưu đủ, hiện đủ | D49a-1 |
| Vắng lại kỹ năng đã có trong tin đã đọc | tin cũ bị đè, mất kỹ năng kia | tin mới, tin cũ giữ kỹ năng kia | 92-1c2 |
| Tin cảm xúc chung gửi trước Đợt 92, chưa đọc | bỏ hết cảm xúc mà tin còn | gỡ; còn người thả thì giữ nguyên chữ cũ | D14-5e2 |
| Việc tay viết hoa từng chữ ("Họp Phụ Huynh") | đoán thành tên HV, câu còn "Phụ Huynh" | ghi đủ tên việc; chỉ đoán HV ở đoạn sau tên việc ("Chuyển lớp · {HV}" như cũ) | D92 câu · việc tay (23 loại tin) |
| Môn đã đổi xong (có hiệu lực) mà đổi tiếp | sửa vào tin trước | tin riêng | 92-4i |

**Đổi cùng một môn ở hai lần lưu:** lần đầu còn chờ thì lần sau thay chính lịch đó, sửa tại chỗ tin chưa đọc như HV đổi tuần (92-4h); lần đầu đã có hiệu lực thì lần sau là lần đổi mới, tin riêng (92-4i).

## 2. Bảng thao tác trước → sau
| Chỗ | Trước | Sau |
|---|---|---|
| Ba tab, số ở Đang theo dõi | có | giữ; số đếm từng tin |
| Đầu nhóm ngày, "+n tin cũ", Xem tất cả, Quay về | có | giữ; hộp gọn 8 tin (trước 6 dòng gộp) |
| Đã xem hết + Hoàn tác | có | giữ |
| Bấm tin một HV | mở đúng chỗ, đã xem, đóng hộp | giữ; tin không có trang thì không bấm được |
| Bấm tin nhiều HV | trải, từng HV có giờ và nút đánh dấu | trải họ tên + nội dung riêng, bấm HV mở đúng chỗ; đánh dấu ở dòng tin |
| ✓ và Đánh dấu khi rê, khi đi bằng phím | có | giữ; tin đã xem thì không còn ✓; cờ đứng chỗ chấm |
| Rê vào dòng | họ tên đủ, giờ | giữ, thêm đủ HV, lớp, hạn, lời nhắn |
| Mời bật thông báo đẩy, rỗng, đang tải, lỗi + Thử lại | có | giữ |
| Góc màn: tối đa ba tin, rê thì giữ, Esc, ✕ | có | giữ, rộng 400; "Xem tất cả ›" đổi thành "+n tin nữa", vẫn mở hộp chuông |

## 3. Chỗ khác mẫu và vì sao
- **Vắng Test:** màn không có chỗ ghi vắng nhiều HV một lần, mỗi HV một tin. Ví dụ bốn HV trong mẫu chỉ có ở tin cũ.
- **Chuyển lớp nhiều HV không ghi hạn:** các việc trong một tin có thể khác hạn, bảng dữ liệu thiếu của kế hoạch không có dòng này.
- "Vi phạm mới" ở hàng dưới của GVCN: bảng câu cuối mẫu không có nên bỏ.
- Trao đổi với PH xong: mọi vai đọc "đã trao đổi với PH của …" theo bảng câu; ví dụ Head trong mẫu ghi "đã xong Trao đổi với PH".
- Yêu cầu tên "Xin …": "chờ bạn duyệt", tránh "xin duyệt Xin".
- Việc quá hạn: vòng chữ là người giữ, không có ảnh (tin chỉ ghi tên). Bỏ câu "đã vào Đang theo dõi".
- Tuần khác năm vẫn ghi năm ("W2 JAN 2027"), theo `tuanLich` chung.
- Gõ "-" từng kỹ năng của cùng HV khi tin còn chưa đọc thì vào cùng tin đó.
- Chuyển lớp từng HV không cùng mã lượt: BPXL, TVV, lớp đến mỗi lần một tin.
- `kiem-quy-uoc`: thêm ngoại lệ cho "+n tin nữa" (theo khung), bỏ một ngoại lệ hết dùng.

## 4. Đo
- `/notifications`: câu SQL không đổi (QL 3, GVCN 4); mở hộp vẫn đúng một lần tải danh sách, không thêm request.
- `tocDo.run`: EXIT 0, không nâng trần nào. Ra quyết định chuyển lớp 85 câu, ghi đè 75, Hoàn tác 65 (trần 85 / 75 / 67).
- SOS 1, 2 cho GVCN: thêm một câu đọc hạn, trong trần.
- Chưa đo bảng `notifications` lớn thêm bao nhiêu: cần vài ngày dữ liệu sau khi dùng.
- Cột `gop` vẫn ghi, không còn ai đọc; không migrate.

## 5. Kiểm
- Sau khi tách `nt-ad`, `bc-ph-nguoi`: 363 tệp kiểm có đụng chuông, chuyển lớp, đổi GV, báo cáo PH, theo dõi đạt; 10 `kiem-*` và `tsc` web đạt. Chưa chạy riêng `sosV3`, `xoaDuLieu`, `prVaiB` (phải chạy trong chuỗi) và `npm run check` đầy đủ: để Chặng 2.
- `kiem.mjs`: còn một báo nhầm có từ trước (`.nv-phu`, lớp phủ ẩn với trình đọc màn hình).
- Bấm thử TVV ở 1280: mở hộp, trải, ✓, đánh dấu, Đã xem hết rồi Hoàn tác, ba tab, Esc trả focus; câu không đè giờ, không tràn.

- Sau lượt PTA rà: 170 tệp kiểm liên quan, `tocDo.run` (không nâng trần), `tsc` hai phía, 10 `kiem-*` đạt. Chuỗi `sosV3`, `prSos`, `prYt4` chạy lẻ: 14 ca đỏ giống hệt mã gốc `fef1570f8` chạy cùng cách (thiếu dữ liệu chuỗi), không thêm ca nào; phải xanh ở `npm run check` đầy đủ. SOS (3) sửa bộ lọc của phép kiểm: tin việc Case nay gắn lượt Test, người nhận không đổi. Chưa chạy `xoaDuLieu`, `prVaiB`.

## Để bấm thử cuối
- GV ghi vi phạm cả lớp: GVCN và TVV mỗi người một tin, trải ra đúng lỗi từng HV.
- Chuyển hai lượt cùng lớp trong một ngày: lớp đến có hai tin; Hoàn tác lượt sau thì tin lượt trước còn nguyên.
- Chuyển hai HV ở hai lượt: mỗi Admin chi nhánh có hai tin; huỷ HV sau thì chỉ tin đó đổi, việc chính vẫn ở Đang theo dõi.
- Báo cáo PH: đổi người viết ba cột ở ba lần là ba tin; đổi lại khi chưa đọc thì tin của ô đó mất.
- Hai người thả cảm xúc một bình luận: hai tin; một người bỏ thì chỉ gỡ tin của người đó.
- Bản tiếng Anh của hộp chuông và góc màn: mới kiểm khoá dịch, chưa chụp.
- Nhiều tin tới cùng lúc ở góc màn: ba tin rồi "+n tin nữa", bấm vào mở hộp.
