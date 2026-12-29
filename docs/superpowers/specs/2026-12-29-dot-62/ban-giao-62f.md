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
| Hạn GVCN, GVBM | 14/02/27 | 27/12/26 (Chủ nhật trước tuần vào 28/12) |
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
| E1, E5 | sửa hạn, bỏ phiếu, chuyển ngay đều Hoàn tác được, trả đúng từng dòng | 62f-3d, 7a, 7c |
| E2 | người ra được lệnh ở lớp nguồn, Quản trị, CX, GĐCN; phiếu vào Thùng rác | 62f-7c |
| F1 | không thêm chặn mới | rà diff |
| G1 | bài chưa tới huỷ, bài đã tới ở lại GV cũ, MT0 đi theo lộ trình FT | 62f-3a, 3b |
| G2 | phiếu không lấy bài của lộ trình mới | 62f-5 |
| G3 | Hoàn tác "Ngay hôm nay" một HV và cả lớp về như trước | 62f-3d |
| G4 | lớp cũ không còn chờ bài của HV đã rời | 62f-4 |
| H1 | hạn ở phiếu và ở Công việc cùng một nguồn | 62f-7a, 7b |
| I2, I3 | số trước và sau ở trên; hạn đặt tay và phiếu vừa Mở lại thì giữ | 62f-2 |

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

## PTA cần biết
- **Quyền (PTA chốt 29/12):** GVCN cũ viết, xác nhận, bỏ môn; không sửa hạn, không bỏ phiếu (N153 ③). Sửa hạn, bỏ phiếu: Quản trị, Head, GĐCN. Một chỗ quyết: `suaPhieuDuoc` ở `banGiao.ts`.
- **Thi bù (PTA chốt 29/12):** bài đã tới tuần trước ngày chuyển rồi mới dời ra sau thì ở lại cho GV cũ.
- **MT0 chưa tới tuần vẫn ở lớp cũ** (giữ luật `noiMt0VaoFt`): GV cũ chấm, và lớp cũ chờ MT0 có điểm mới tự kết thúc. Trong đợt này không đổi.
- Lệnh 394 sau migrate là quá hạn ngay (27/12), vì tuần vào đã qua.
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
