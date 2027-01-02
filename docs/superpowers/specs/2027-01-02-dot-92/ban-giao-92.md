# Bàn giao Đợt 92 · Chuông mỗi lần một tin, xem đủ tin cũ (N629, N630, N631, N638)

Nhánh `claude/dot-92-3fafa0`, nền `fef1570f8`, đã gộp main tới `2436b07b0` (có Đợt 97, 99). Kế hoạch: `ke-hoach.md`. Mẫu: `thiet-ke/v82/chuong.html` phương án ①.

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
| Đầu nhóm ngày, Quay về | có | giữ; hộp gọn 8 tin (trước 6 dòng gộp) |
| "Xem tất cả" | chỉ ở Tất cả, tối đa 200 tin | "Xem thêm" ở cả ba tab, tới tin đầu tiên (mục 2b); bỏ "+n tin cũ" |
| Đã xem hết + Hoàn tác | các tin đang tải | mọi tin chưa đọc của tab, kể cả chưa tải; Hoàn tác đúng các tin đó |
| Bấm tin một HV | mở đúng chỗ, đã xem, đóng hộp | giữ; tin không có trang thì không bấm được |
| Bấm tin nhiều HV | trải, từng HV có giờ và nút đánh dấu | trải họ tên + nội dung riêng, bấm HV mở đúng chỗ; đánh dấu ở dòng tin |
| ✓ và Đánh dấu khi rê, khi đi bằng phím | có | giữ; tin đã xem thì không còn ✓; cờ đứng chỗ chấm |
| Rê vào dòng | họ tên đủ, giờ | giữ, thêm đủ HV, lớp, hạn, lời nhắn |
| Mời bật thông báo đẩy, rỗng, đang tải, lỗi + Thử lại | có | giữ |
| Góc màn: tối đa ba tin, rê thì giữ, Esc, ✕ | có | giữ, rộng 400; "Xem tất cả ›" đổi thành "+n tin nữa", vẫn mở hộp chuông |

## 2b. Xem được đủ tin cũ (N638)
- **Mở chuông:** 8 tin mới nhất theo giờ, chưa đọc không nhảy lên. **Xem thêm:** hộp cao hết màn, đủ tin 7 ngày gần nhất (tính trọn ngày, giờ VN); mỗi lần bấm nữa thêm 7 ngày kể từ tin cũ kế tiếp; hết tin thì nút mất. Ba tab như nhau. Đang tải thì nút mờ, lỗi thì "Chưa tải được thông báo · Thử lại" tại chỗ, tin đang thấy còn nguyên.
- **Cách trả:** `GET /notifications/trang?tab=&truoc=` → `{ ds, con, chuaDoc, theoDoi }`. `truoc` = giờ và id của tin cuối đang thấy, nên tin mới đến không làm lặp hay sót, tin cùng giờ vẫn đúng. `con` = còn tin cũ hơn: máy chủ đọc dư một tin, không đếm cả bảng. Một lần tối đa 200 tin; tuần nhiều hơn thì nút còn để bấm tiếp.
- **Trang web mở từ trước Đợt 92:** web không có cách nhận ra bản mới, chỉ tự tải lại khi thiếu mảnh mã. Nên `GET /notifications` vẫn trả mảng (tối đa 200 tin mới nhất, cả ba tab), không thì bấm chuông trắng cả trang. **Gỡ ở đợt sau** (đường này, tham số `soDong` của `thongBaoCua`, phép kiểm 92-5h và phần "đường cũ" ở `tocDo.run.ts`, hai dòng trần ở `tocDoDuong.ts`).
- `chuaDoc`, `theoDoi` là id (không phải số) của mọi tin chưa đọc, trả lúc mở: web tự trừ khi bấm đã xem, và "Đã xem hết" gửi đúng các id đó nên tin đến sau lúc mở hộp không bị đánh dấu nhầm. Gửi một lần (trần 200 → 2.000 id) để không dở dang.
- **Bỏ** lượt đọc thêm `CAN_LAM_DA_DOC_THEM`: nó sinh ra vì trần 200, nay tin nào cũng bấm tới được.
- **Góc nhìn khác vai gốc:** máy chủ lọc và đếm (trước web lọc sau khi tải, trang 8 tin có thể còn vài tin). Lúc này đọc hết tin rồi lọc bằng mã.
- Tin đang cố ý ẩn (thẻ duyệt đã xong, họp đã bỏ, HV nghỉ học, loại đã bỏ chuông) giữ nguyên. Số ở nút chuông giữ như cũ.

| Người nhiều tin nhất (bản chép) | Trước | Mở chuông | Một lần Xem thêm |
|---|---|---|---|
| A | 7 câu · 217 dòng · 113 KB · 24 ms | 6 câu · 26 dòng · 5 KB · 16 ms | 3 câu · 202 dòng · 41 KB · 20 ms |
| B | 2 câu · 200 dòng · 113 KB · 18 ms | 2 câu · 10 dòng · 8 KB · 20 ms | 2 câu · 201 dòng · 85 KB · 14 ms |
| C | 2 câu · 200 dòng · 109 KB · 17 ms | 2 câu · 10 dòng · 7 KB · 19 ms | 2 câu · 201 dòng · 61 KB · 19 ms |

Bấm tới hết: 683, 783, 566 tin sau 11 đến 13 lần, không lần nào rỗng, không trùng, đủ bằng cả danh sách. `tocDo.run` EXIT 0, không nâng trần.
Phép kiểm 92-5a … 92-5g. Bấm thật ở 1440 và 1280, sáng và tối: mở, Xem thêm, lỗi mạng rồi Thử lại, bấm bằng phím tới hết (con trỏ sang tin vừa hiện), thu lại rồi mở lại không tải thêm, Đang theo dõi, Đã xem hết rồi Hoàn tác, Góc nhìn Giáo viên, người 4 tin, người không có tin.

## 2c. Chỗ nối cho Đợt 96 mục 4 (tin "ai đổi gì")

**Đường đi của một tin:** nơi bấm → `baoSuaXong` / `baoTheoDoiLo` (việc máy sinh) hoặc `baoSuaVh` → `bao` (việc giao tay) → `notifyLo` ghi bảng `notifications` → `cauDong` viết câu. Web không phải sửa.

| Cần làm | Chỗ | Ghi chú |
|---|---|---|
| Gửi tin | `server/src/platform/audit.ts`: `notify`, `notifyLo` | trùng (người, `dedupKey`) là **sửa tin cũ**, khoá khác là tin mới. Người làm (`boi`) tự ghi. `nhom: 'biet'` thì không đẩy điện thoại |
| Người nhận | `server/src/worklist/giaoViec.ts`: `NHOM_SU_KIEN` = [người phụ trách, người theo dõi] | `han: ['bo','bo']`, `sua: ['biet','bo']` là lý do người theo dõi nay không nhận tin. Người sửa đã được trừ sẵn. Người chỉ theo dõi việc chính cũng nhận khi cột hai khác `bo` (`nhanTuChinh`) |
| Gom 30 phút | `khoaSua`, `chuongSua`, `mucDaSua`, `thuSuaXong` (`giaoViec.ts`) · `baoSuaVh` (`mgmttasks.ts`) · `MOI_LAI`, `LAM_MOI` (`audit.ts`) | nay gom cả tin **đã đọc** và bật lại chưa đọc. Luật Đợt 96 chỉ gom khi còn chưa đọc: đã đọc thì khoá phải khác. Khoá nay theo mốc nửa giờ, không phải 30 phút kể từ lần sửa đầu |
| Loại tin | `shared/domain/tinChuong.ts`: `LoaiTinChuong`, `DE_BIET`, `SU_KIEN` (khoá `gv:{loại}:{id}:{sự kiện}…`) | loại mới khai đủ ba chỗ. Sự kiện không có ở `SU_KIEN` thành `khac`, in nguyên chữ |
| Câu, biểu tượng | `shared/domain/cauTin.ts`: `DAU` (biểu tượng, màu), `switch (n.loai)` trong `cauDong` | `ra(câu, hàng dưới, lời nhắn)`; chữ trong `**…**` là đậm; `V` = việc kèm HV; `nd(…)` = hàng dưới. Mẫu gần nhất: `case 'sua_xong'`, `'doi_nguoi'` |
| Tiêu đề lạ | `cauTin.ts`: `DAU_VIEC`, `DAU_SU_KIEN`, `TEN_DAU` | tiêu đề mở đầu bằng nhãn mới phải thêm vào, không thì tên việc tay ("Họp Phụ Huynh") lại bị đoán thành tên HV, hoặc câu lặp tên người làm |
| Hạn | `CO_HAN` | tin đổi hạn: để "22/01/27 → 25/01/27" ở hàng dưới, **không** thêm loại vào `CO_HAN`, kẻo hiện hai hạn |
| Mô tả | `nd` bỏ mẩu trùng `THAN_THUA`; lời người gõ thì đưa vào tham số thứ ba của `ra` | thân tin dài không tự lên hàng dưới (trần 120 ký tự); chữ người gõ bắt đầu bằng "{" vẫn là chữ (`laJson`) |
| Gỡ khi Hoàn tác | `goTinRutLai(khoá)` gỡ tin chưa đọc theo đầu khoá; `thuSuaXong` bớt một mục của tin gom | gỡ theo khoá của đúng lần đó, không theo cả việc |
| Tab Đang theo dõi | `duongTinViec`, `LA_THEO_DOI` (`platform/thongBao.ts`) | link `?theo-doi=` thì tin tự vào tab |
| Tiếng Anh | `shared/i18n/en/`, mỗi câu `t()` một khoá | thiếu thì `tsc` báo lỗi |

**Phép kiểm theo mẫu:** câu ở `prDot23b.tests.ts` (mỗi loại × có / không người làm); gửi, gom, Hoàn tác ở `prDot92.tests.ts`. Chuông nay trả từng trang nên phép kiểm muốn mọi tin thì gọi `thongBaoCua(người)`, đừng đọc `/notifications/trang`.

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
- `/notifications/trang`: số đo mới ở mục 2b; mở hộp vẫn đúng một lần tải danh sách, mỗi lần Xem thêm một request.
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
- Xem thêm tới tin đầu tiên ở cả ba tab; có tin mới đến giữa hai lần bấm thì không lặp, không sót.
- Nhiều tin tới cùng lúc ở góc màn: ba tin rồi "+n tin nữa", bấm vào mở hộp.
