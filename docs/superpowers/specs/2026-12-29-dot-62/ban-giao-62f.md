# Bàn giao 62f · Rời lớp thường giữa chừng, bàn giao (N540)

Nhánh `claude/dot-62f-ban-giao`, gốc `5428289b7`. Không có PR (PTA gộp sáu nhánh). Mã luật: N540, N71, N153 ③, N261, N333, N476, N532; sổ tay B6, B13, D15, D17, D21.

## Bảy ý
| Ý | Gốc | Sửa ở | Phép kiểm |
|---|---|---|---|
| 1 Hạn | `hanBanGiaoLenh` lấy muộn hơn của Chủ nhật và tuần Final; `doiViecTheoMoc` kéo hạn khi dời Final | `shared/domain/chuyenLop.ts`, `lenhChuyen.ts`, `lienPhongBan.ts`, `luatLoTrinh.ts`, `schedule.ts`: bỏ hẳn nhánh Final và các tham số của nó | 62f-1a (sáu ca), 62f-1b; prCt, prCuoiKhoa, prDot10, prDot25b, prDot35Han, prOv11d, prOv13l, prOv3b, prSuaLichLop sửa theo luật mới |
| 2 Dữ liệu cũ | lệnh ra dưới bản cũ giữ hạn 14/02/27 | `migrate/prDot62f.ts` (khoá một lần), gọi cuối `migrate.ts` | 62f-2 |
| 3 Bài còn lại | nhánh đóng lộ trình để mọi bài `planned` ở lớp cũ | `luatLoTrinh.ts`: `BAI_CHUA_TOI_SQL`, `huyBaiChuaToi`, gọi ở chuyển một HV và cả lớp; khối "Khi chuyển, web sẽ" ghi "Huỷ bài chưa tới tuần" | 62f-3a đến 3d; prCl CL-g2 |
| 4 Hệ quả | bài huỷ rồi thì các nơi tự đúng, không phải sửa thêm | chỉ thêm phép kiểm | 62f-4: GV cũ chỉ còn chờ điểm bài đã tới tuần, Cuối khoá không tính HV, lớp hết HV tự kết thúc |
| 5 "n bài chưa làm" | đếm mọi bài `planned` của HV, gồm cả lộ trình mới | `banGiao.ts` `tuDienTheoLo`: bài của lớp nguồn, đã tới tuần, còn ô chờ; chữ "n bài chờ điểm" | 62f-5; prCt, prDot61c |
| 6 Quyền theo người | `BanGiaoPanel` đặt chỉ đọc khi mở từ lớp đích | `BanGiaoPanel.tsx`: chỉ đọc khi người xem không có quyền nào; bỏ nút Sửa ở phiếu mở theo lệnh (sửa thẳng tại ô) | 62f-6 (4 vai × 3 cửa + máy chủ chặn ghi) |
| 7 Sửa hạn, bỏ phiếu | chưa có đường cho một HV | `PUT /lenh-chuyen/:id/han-ban-giao`; `DELETE /giao-viec/ban_giao_lenh/:id` (đường xoá Bàn giao sẵn có, qua Thùng rác); web: bấm hạn là sửa, ✕ ở hàng HV | 62f-7a, 7b, 7c |

Quyết định khi làm, đã theo kế hoạch hoặc N540:
- Bài của đúng tuần chuyển: chuyển thứ Hai thì huỷ, giữa tuần thì ở lại.
- Bài chưa xếp tuần, bài GV đã huỷ tay hết ô: cũng huỷ khi chuyển (migrate thì không đụng bài đã huỷ tay hết ô).
- Thi bù (đã tới tuần rồi mới dời ra sau): ở lại cho GV cũ (N476).
- Hạn đặt sau cùng thắng: hạn cả lớp đặt trước không đè hạn riêng của HV, đặt lại cả lớp sau đó thì đè.
- Bỏ phiếu cuối của lần chuyển thì việc chính Chuyển lớp tự xong; Hoàn tác mở lại việc chính.

## Bản chép thật (lệnh 394)
| | Trước | Sau |
|---|---|---|
| Hạn GVCN, GVBM | 14/02/27 | 01/01/27 (hôm chạy migrate 29/12 + 3 ngày; Chủ nhật trước tuần vào là 27/12, đã qua) |
| Progress 3628, Final 3629 | còn chờ ở lớp cũ | huỷ "Chuyển lớp" |
| MT0 3953 | sang lộ trình FT | sang lộ trình FT, vẫn là đầu vào |
| Dòng Việc dở | 8 bài chưa làm | 1 bài chờ điểm (MT0 tuần 21/12) |
| Quản trị mở từ lớp đích | chỉ đọc | viết, sửa hạn, bỏ phiếu, Hoàn tác được |

Chuyển chính HV này "Ngay hôm nay" rồi Hoàn tác trên bản chép: mọi bảng về y như trước (trừ nhật ký, chuông, sổ Hoàn tác không so).

**Migrate:** lần một đổi 9 dòng: 1 hạn (lệnh 394) và 8 bài sót (357, 2469, 2473, 3157, 3158, 3167, 3168, 3174). Lần hai 0 dòng. Giữ 2327, 2600 (thi bù), 3693, 3694, 3695 (GV đã huỷ tay hết ô) và 3507 (HV kết thúc học, không phải chuyển lớp). Kế hoạch ước khoảng 14 bài.

## Bảng mã câu (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4, I1 | chuyển lại, migrate lại không đổi thêm; DB mới ghi khoá sẵn | 62f-2, banChinh |
| D1, F3 | bốn cửa cùng một phiếu, cùng quyền; gọi API thẳng bị 403 | 62f-6, 7a, 7c |
| E1, E5 | sửa hạn, bỏ phiếu, chuyển ngay đều Hoàn tác được, trả đúng từng dòng | 62f-3d, 7a, 7c, 7d, 7e |
| E2 | người ra được lệnh ở lớp nguồn, Quản trị, CX, GĐCN; phiếu vào Thùng rác | 62f-7c |
| F1 | không thêm chặn mới | rà diff |
| G1 | bài chưa tới huỷ, bài đã tới ở lại GV cũ, MT0 đi theo lộ trình FT | 62f-3a, 3b |
| G2 | phiếu không lấy bài của lộ trình mới | 62f-5 |
| G3 | Hoàn tác "Ngay hôm nay" một HV và cả lớp về như trước | 62f-3d |
| G4 | lớp cũ không còn chờ bài của HV đã rời | 62f-4 |
| H1 | hạn ở phiếu và ở Công việc cùng một nguồn | 62f-7a, 7b |
| I2, I3 | số trước và sau ở trên; hạn đặt tay và phiếu vừa Mở lại thì giữ; không việc nào thành quá hạn vì migrate | 62f-2, 2b |

## Tốc độ + compute
Đo cùng một bản chép đã migrate, số câu SQL trước (bản dựng ở thư mục chính, sáng 29/12, gồm phần lớn Đợt 61) → sau:

| Việc | Trước | Sau |
|---|---|---|
| Chạy lệnh đến hạn, 32 HV | 8522 | 8520 |
| Phiếu từ lớp đích · theo lệnh | 23 · 24 | 25 · 26 |
| Phiếu lớp nguồn 11 HV | 23 | 23 |
| Việc bàn giao cả hệ thống | 6 | 6 |
| `/my-work` GVCN cũ · Quản trị | 2538 · 2818 | 2538 · 2818 |
| Sửa hạn một HV · bỏ phiếu một HV | mới | 15 · 7 |

Số ở `/my-work` đo ngoài bộ nhớ của request nên lớn hơn lúc chạy thật; chỉ dùng để so hai bản. Trần mới `suaHanBanGiaoHv`, `boBanGiaoHv` ở `tocDoDuong.ts`; `chotCaLopNgay` 281 → 282, `chuyenCaLopSangFT` 332 → 335 (tìm, huỷ bài chưa tới và ghi nhật ký lịch: số câu cố định cho cả lô, không theo số HV).

## Sửa sau rà
1. **Hoàn tác hạn một HV (có thật).** Gốc: Hoàn tác là một lần lưu mới, ghi hạn GVCN cũ vào cả `han_gvcn` lẫn `han_gvbm` và thêm một dòng `viec_han_lan`, nên thành "đặt sau cùng" và đè hạn đặt tay theo môn. Sửa: dòng `viec_han_lan` giữ hai hạn trước lần sửa; `PUT …/han-ban-giao` trả `lan`, Hoàn tác gửi lại `hoanTac: lan` → trả hai cột và gỡ dòng đã ghi. Gõ mấy ngày trong một lần mở ô thì về lúc mở. Người khác vừa sửa thì 409. Nhật ký vẫn đủ. Tệp: `banGiao.ts`, `routes/index.ts`, `DongHan.tsx` (thêm `dau`, nơi khác không đổi), `BanGiaoPanel.tsx`. Phép kiểm 62f-7d.
2. **Migrate làm quá hạn (có thật).** Gốc: `ngay_ra_lenh` không đổi khi sửa quyết định, tính lại có thể ra ngày đã qua. Xem mục 4 (thay cách sửa đầu tiên là giữ hạn đang có).
3. **Khoá migrate của 62g** chưa có trong `kiemSauInit.ts` và `banChinh.tests.ts` (phép kiểm bản chính đỏ sau khi gộp). Đã khai, một commit riêng.
4. **Hạn sinh từ tuần Final cũ mà Chủ nhật trước tuần vào đã qua** (lệnh 394, PTA quyết): hôm chạy migrate + 3 ngày. Hàm chung `hanLenhTinhLai` (`shared/domain/chuyenLop.ts`) dùng `hanTruocTuanVao`. Nhận ra "hạn từ luật Final cũ" bằng cách so với hạn luật mới cho lệnh ra hôm nay: chỉ hạn muộn hơn mốc đó mới đổi, nên quyết định vừa đổi tuần (hạn đúng luật, còn vài ngày) không bị rút ngắn. Hạn người đặt tay giữ. Phép kiểm 62f-2b; trên bản chép chạy lần hai không đổi.
5. **"Về mặc định" ra ngày đã qua:** cùng hàm ở mục 4. Phiếu quá hạn mà chưa ai sửa vẫn coi là đang ở hạn mặc định, nên không hiện nút "Về mặc định". Phép kiểm 62f-7f.
6. **Hoàn tác hạn cả lớp, cả môn đè hạn riêng của HV:** cùng cách với mục 1, chung hàm `goLanHan` (`khungViec.ts`); `suaHan` trả `hanLan`, `KhoiGiaoViec.tsx` gửi lại ở `hoanTac`. Chỉ `ban_giao`, `ban_giao_mon` so thứ tự "đặt sau cùng" nên chỉ hai loại này đổi. Phép kiểm 62f-7e. Lần sửa đã Hoàn tác không còn ở Lịch sử của việc, vẫn còn ở Nhật ký.
   Thử từng loại trên bản chép (sửa rồi Hoàn tác, so ngày, giờ, mặc định): Trao đổi với PH, Phối hợp SOS, Họp, Xử lý vi phạm, Nhận tin, Thi thật, Bổ sung hồ sơ, Bàn giao cả lớp / môn / đổi GV, Chốt lộ trình đều về đúng. Bản chép không có việc đang mở sửa hạn được để thử: Tình hình học tập, Trả lại, Đã thực hiện, Bước tiếp, Xếp lịch MT.

## PTA cần biết
- **Quyền (PTA chốt 29/12):** GVCN cũ viết, xác nhận, bỏ môn; không sửa hạn, không bỏ phiếu (N153 ③). Sửa hạn, bỏ phiếu: Quản trị, Head, GĐCN. Một chỗ quyết: `suaPhieuDuoc` ở `banGiao.ts`.
- **Thi bù (PTA chốt 29/12):** bài đã tới tuần trước ngày chuyển rồi mới dời ra sau thì ở lại cho GV cũ.
- **MT0 chưa tới tuần vẫn ở lớp cũ** (giữ luật `noiMt0VaoFt`): GV cũ chấm, và lớp cũ chờ MT0 có điểm mới tự kết thúc. Trong đợt này không đổi.
- Lệnh 394 sau migrate: hạn = ngày chạy migrate trên bản chính + 3 ngày (01/01/27 nếu chạy 29/12).
- Hạn đã quá mà dời Final: nay giữ nguyên (trước tự kéo theo Final).
- Lớp nguồn có khung việc thì hạn sửa ở khối đầu, cho cả lớp như trước; hạn riêng từng HV sửa ở phiếu mở từ lớp đích hoặc hồ sơ HV.
- Khi gộp sáu nhánh, các tệp dễ đụng: `shared/domain/nhatKy.ts` dòng 38, `shared/i18n/en/dot53c.ts`, `dot61.ts`, `server/src/migrate.ts`, `tocDoDuong.ts`, `banChinh.tests.ts` (danh sách khoá).
- Máy kiểm giao diện: 1 "phải sửa" là báo nhầm (viền focus khai chung ở `index.css`), 2 "nên xem" có từ trước.


## Để bấm thử cuối
- Quản trị, GĐCN: mở phiếu từ lớp đích, viết một môn, viết nhận xét, Xác nhận, Hoàn tác.
- Lớp nguồn có 2 HV đi hai lớp: ✕ một HV rồi Hoàn tác; HV kia không đổi.
- Sửa hạn một HV rồi xem dòng ở Công việc của GVCN cũ và GVBM.
- GVCN lớp đích mở phiếu: chỉ đọc, không ✕, không ô hạn.
- Chuyển một HV lớp thường sang FT "Ngay hôm nay", xem Kế hoạch Test của lớp cũ, rồi Hoàn tác.

## Chú thích `ponytail:`
Không thêm chú thích nào.
