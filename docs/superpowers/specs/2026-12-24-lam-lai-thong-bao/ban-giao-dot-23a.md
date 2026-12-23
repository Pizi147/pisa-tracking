# Bàn giao Đợt 23a · máy chủ thông báo (N397)

Nhánh `claude/dot-23a-chuong-may-chu-78efad`, tách từ main `ba1200b78`, đã gộp main có N394 (`95157530c`). Chưa push, chưa có PR. Chưa chạy `npm run check` đầy đủ (theo đề bài): `dot-23b` chạy sau khi gộp hai phần.

## Việc xong

| Việc | Commit | Kết quả |
|---|---|---|
| 1 | `492862af7` | Mỗi tin ghi lúc gửi: người làm (`boi`), loại, của bạn hay để biết, khoá gộp, HV. Migrate xếp loại tin 14 ngày gần đây |
| 2 | `648fb05c5` | `/notifications` trả tới 200 tin kiểu `TinDoc`; số chuông đếm theo dòng sau khi gộp; pop-up 8 tin của bạn + `them` |
| 1 (sót) | `d1b400889` | `DEPLOY-2g`: mốc bước migrate 90 → 91 vì Việc 1 thêm một bước thêm cột ở trước |
| 3 | `6e68a260d` | Tin "HV mới về bạn" cho TVV mới; tin "{HV} không chuyển tới lớp {lớp} nữa" |
| 6, phần máy chủ | commit "nhắc khi việc còn 1 giờ" | `POST /notifications/sap-gio` và luật ẩn tin |
| Lỗi `dot-23b` báo | `36f455784` | Tin "HV mới về bạn" (`doi_tvv`) hiện ở chuông; tin tự đóng (`qua-han-30:`) không gộp; xếp loại khoá `yt-vao-lan:` của Đợt 18b |
| 6, phần web | commit chứa tệp này | `web/src/modules/platform/nhacGioHan.ts` và một chỗ gắn ở `App.tsx`. PTA giao cho 23a, các tệp web khác vẫn của `dot-23b` |

## Việc 3 làm thế nào

**HV về TVV mới** (`tvv_moi`, để biết)
- Sửa ô TVV (hồ sơ hoặc Sửa cả lớp): TVV mới một tin mỗi HV, cùng khoá gộp. TVV cũ, người tự bấm, bỏ trống ô: không tin.
- Thêm HV có sẵn TVV: một tin cho cả lô. TVV cũng là GVCN / BPXL / Head đã nhận tin của lô đó thì không gửi thêm. Hoàn tác thêm HV thì gỡ tin.

**HV không chuyển tới nữa** (`khong_toi`, để biết)
- Gửi khi huỷ một, huỷ nhiều, đổi sang lớp khác, "Ngay hôm nay" sang lớp khác, và khi Hoàn tác làm HV rời lớp đến. Chỉ ai đã đọc "Sắp nhận" có HV đó mới nhận.
- HV lại được xếp về lớp ấy (Hoàn tác, Khôi phục, ra quyết định lại): gỡ tin này. Chưa đọc tin này thì "Sắp nhận" giữ là đã đọc. **Đã đọc rồi thì "Sắp nhận" về chưa đọc**, để người nhận biết HV lại tới (kế hoạch không kể).
- Hoàn tác và Khôi phục sửa đúng tin "Sắp nhận" đang có, kể cả gửi hôm trước, không thêm tin thứ hai.
- "Ngay hôm nay": bản chụp Hoàn tác nay gồm cả lớp HV đang chờ sang, trước đây chỉ có lớp nguồn và lớp mới.
- Tin "Sắp nhận" gửi trước Đợt 23 không ghi HV nào: chỉ tính là đã đọc khi gửi từ ngày ra quyết định trở đi. Bản chép có người còn tin cũ của 27/11, nếu không lọc thì bị báo nhầm.

## Việc 6 làm thế nào (máy chủ)

- Web gửi `{ viec: [{ khoa, nhom }] }` (1–20 việc, `khoa` = `key`, `nhom` = `group` của dòng Công việc), nhận `{ ok, n }`. Một khoá không còn trong "Của tôi" (kể cả việc vừa xong) → 404 cho cả lời gọi, không ghi tin nào: web tải lại `/my-work` rồi thôi. Sai dạng → 400.
- Tin: "Sắp tới giờ hạn · {tên việc}", thân "Hạn 24/12 17:00", bấm mở đúng việc. Báo lại cùng mốc: `n` = 0, tin cũ giữ nguyên đã đọc / chưa đọc.
- Dòng Trao đổi với PH gộp nhiều nội dung: tin theo nội dung có giờ hạn sớm nhất, không phải nội dung đầu.
- Việc đang chờ GV sửa thì không báo, như luật không tính Muộn.
- Giờ sửa khi còn không quá 1 giờ thì cũng không báo: tin đổi hạn đã ghi giờ.
- Việc tính khi đọc (Bàn giao, Chốt lộ trình, Thi thật…): dòng trong bảng chỉ đóng ở lượt quét đêm, nên trong ngày xét thêm bằng `khungConMo`; làm xong thì tin ẩn ngay. Chỗ đơn giản hoá (`ponytail:` ở `thongBao.ts`): "Đọc hết" lúc tin loại này đang ẩn vẫn đánh dấu đã đọc.

**Phần web** (`nhacGioHan.ts`)
- Chạy theo danh sách "Của tôi" App đã tải, không thêm lượt đọc nào. Đồng hồ và luật quá hạn là của N394 (`ngheMoc`, `gioNayCua`, `daQuaHan`).
- Báo đúng lúc còn 60 phút; mở trang trong giờ cuối thì báo ngay. Mỗi việc mỗi mốc báo một lần trong phiên, tối đa 20 việc một lời gọi. Tab ẩn thì nghỉ, hiện lại mới báo.
- Có tin mới (`n` > 0) mới tải lại `/my-work`. 404 thì báo từng việc một; lỗi khác thì báo lại khi có danh sách mới.
- Đang đặt ngày demo thì không chạy: muốn bấm thử phải để ngày thật.

## Lệch kế hoạch

- Tin cũ chưa có `loai`: xếp loại lúc đọc, `gop` để trống để số đếm khớp số dòng. `hv` có thể là mảng rỗng khi mọi HV đã nghỉ.
- `gv:meeting:…:doi_ket_qua:` tách theo chữ: có "Xếp lịch họp" → `hop_doi`, còn lại `hop_kq`.
- `tra-lai-kq:` phía GV → `khac`; phía TVV luôn `da_sua_vp`, kể cả khi kết quả không phải là sửa. `dot-23b` lấy chữ của tin.
- `move:` / `schedule_move` gửi để biết, hoặc tin cũ "Khôi phục…" → `khac`; còn lại `cho_duyet`.
- Tin nhóm `viec` mà khoá thuộc loại để biết → `khac`, không gộp. `yc_kq` không gửi đích danh: để biết, không gộp. `bc_ph_dot` gộp theo từng đợt và đủ / thiếu.
- Cố ý để `khac`: `tu_choi_ktd:`, `tra_lai_nguoi_nghi:`, `ban_giao_xn:`, `cl-khong-bg:`, `nt:`, `case-rac-tam:`, `lenh_doi:`, `tvv-lam-not:`, `tuyen-le:lo_trinh_moi:`, `tuyen-le:lop_moi:`, `yt-xu-ly:`, `bao-ph-dong:`. "Khôi phục họp" (`gv:meeting:…:khoi_phuc_hop:`) kế hoạch không kể: cũng `khac`, hiện đúng chữ nhưng không gộp.
- Trên bản chép 1.046 tin rơi vào `khac`, nhiều nhất `doi-mt`, `ban_giao*`, `no_show:*`, `gv:*:han`. Đối chiếu: các khoá này nay không còn được gửi (`doi-mt`, `no_show` là nhóm `bo`), chỉ còn tin cũ.
- Thêm cờ giao tay ở `mgmttasks.ts` khi đổi người; `giaoViec.ts` chỉ tính giao tay khi chọn người, về mặc định → `viec_moi`.
- `boDongLuot`, `tuXong`, `suaTinNhan` giữ `boi` như lúc gửi.

## Phép kiểm

- `prDot23a`: ca mới của cả ba việc, viết trước và đỏ trước khi sửa, trừ hai ca canh "không gửi" của Việc 3 (TVV kiêm GVCN; HV sang chi nhánh khác) vốn đã xanh.
- Lượt cuối, trên code đã chốt: 97 tệp (`prDot23a`, `prDeploy` và 95 tệp cũ đụng tin, chuyển lớp, thêm HV, hoàn tác), 0 đỏ. Các tệp còn lại chưa chạy: để check đầy đủ của `dot-23b`.
- Phép kiểm cũ đổi theo luật mới, **không xoá ca nào**: `prChuongV2` TB3-2 (8 tin của bạn, thêm `them`) · `prVaiA` (50 → 200) · `donLuong` hai ca K42a · `prThongBao` TB-8 ("không chuông đổi TVV" → chỉ TVV mới có một chuông) · `prDeploy` DEPLOY-2g · trần `chuong500Dong` 103 → 262 (đo 201).

- Việc 6: 7 ca viết trước, đỏ rồi mới sửa. Ca "Bàn giao lớp" thêm sau khi có code nên xanh ngay từ đầu. Sau khi gộp main và làm Việc 6: 202 tệp đụng chuông, giờ hạn, việc giao chạy đủ, 0 đỏ; tốc độ 99 đạt, 0 đỏ.
- Việc 6 trên bản chép: 14 loại việc có hạn (2–3 việc mỗi loại) đặt hạn 17:00, báo lúc 16:30 → đều ghi và thấy tin. Bản chép không có việc loại Vi phạm bị trả lại, Đã thực hiện, Bổ sung hồ sơ, Xếp lịch MT nên bốn loại này chưa thử. Riêng một việc Bàn giao môn gộp hai môn có hạn theo môn kia nên dòng không mang giờ: không báo, đúng luật.
- Hai lỗi `dot-23b` báo: 4 ca đỏ trước khi sửa. Có thêm ca quét mã nguồn: loại tin còn gửi thì không được nằm trong danh sách chuông bỏ qua.
- Việc 6 phần web: 6 ca "web · …" đỏ với hàm rỗng rồi mới viết. Lượt cuối `prDot23a, prGioHan, prChuongV2, prThongBao, prCache, prRa27Quyen` 477 đạt, 0 đỏ; `build:server` và kiểm kiểu web thoát 0.
- Thử trên trình duyệt, dữ liệu mẫu, ngày thật: việc còn 40 phút → mở trang là có tin; việc còn 64 phút → tới đúng phút còn 60 có một lời gọi, một tin, số chuông 4 → 5 không cần tải trang; việc giao khi chỉ còn 30 phút → không báo; tải lại trang → không thêm tin. Chưa thử tay: hai tab cùng mở, làm xong rồi Hoàn tác (phép kiểm máy chủ đã có).

## Tốc độ (trước → sau, [câu, dòng đọc])

Đo lại trên code cuối: 98 phép kiểm tốc độ đạt, 0 đỏ. Trong 1.130 cặp đường × vai, không cặp nào tăng số câu.

| Đường | Trước → sau |
|---|---|
| `/notifications` | QL 3, 41 · GVCN 4, 37 · GVBM 4, 22 · QT 3, 1: không đổi |
| `/notifications`, người có 500 tin | 4 câu giữ nguyên, 51 → 201 dòng (trang 50 → 200 tin theo kế hoạch) |
| `/my-work` GVCN | 51, 634 → 51, 637 |
| `/my-work` GVBM | 43, 583 → 43, 586 |
| `/my-work` QL | 36, 142 → 36, 145 |
| `/my-work` TVV | 16, 98 → 16, 99 |

Sau Việc 6 đo lại: vẫn không cặp nào tăng số câu. Đường mới `POST /notifications/sap-gio`: 1 việc 19 câu (bộ nhớ nguội), 20 việc 12 câu, báo lại 11 câu; trần `TRAN_SAP_GIO` 25.

Đường ghi: Hoàn tác một quyết định chuyển lớp 52 → 54 câu (gỡ tin, trả đã đọc), vẫn trong trần. Ra quyết định, huỷ 8 quyết định, thêm 35 HV: trần giữ nguyên, đều đạt.

## Câu hỏi logic

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| E5 | Hoàn tác trả số "Sắp nhận", đã đọc / chưa đọc và gỡ tin mới | `prDot23a`: huỷ nhiều, đổi lớp, "Ngay hôm nay"; `thêm 3 HV` |
| F3 | Một đường mới `sap-gio`: cần đăng nhập, chỉ nhận việc người gọi đang giữ, việc của người khác → 404. Tin chỉ đọc theo người đăng nhập như cũ | `prDot23a`, `prRa27Quyen` |
| G2 | Tin cũ của lượt chuyển trước không bị tính cho HV hôm nay | `prDot23a`: tin gửi trước Đợt 23 |
| G3 | Như E5 | bản chép: 12 lớp, huỷ rồi khôi phục |
| G4 | HV nghỉ / đã xoá không hiện trong `hv` của tin | `prDot23a` |
| H1 | Số chuông, số trên tab và pop-up cùng một câu, đếm theo dòng đã gộp | `prDot23a`, `prChuongV2` |
| I1 | Chạy lần hai không đổi gì | `prDeploy`; bản chép |
| I2 | Bản chép: thêm 5 cột, xếp loại 3.459 tin, số dòng giữ nguyên. Huỷ rồi khôi phục 12 lớp: 11 khớp từng dòng; lớp còn lại chỉ mất một tin "Sắp nhận 4 em" cũ không còn HV nào chờ, đúng cách gỡ có từ trước | bản chép |
| I3 | Không đè chỗ người dùng sửa. Deploy: chạy migrate như thường | `prDeploy` |

## Còn lại, chưa làm

- Hệ thống tự huỷ quyết định khi HV đã rời lớp nguồn (`huyHeThong`, `lenhChuyen.ts`): tin "Sắp nhận" không đếm lại và không ai được báo. Có từ trước, kế hoạch không kể. PTA quyết có báo không.
- `CODE_MAP.md` chưa có `sapGio.ts`, `nhacGioHan.ts`: để `dot-23b` ghi trong PR chung.

## Để ý khi gộp

- Migrate: tin "đổi TVV" cũ (bản chép có 4 tin, 3 người, đều đã đọc) nay hiện lại trong chuông ở dạng đã đọc.
- Đợt 18b (`39bfbd866`, chưa vào main lúc viết): xoá vi phạm cất tin vào Thùng rác bằng `RETURNING *` nên giữ đủ 5 cột mới. Đọc code, chưa chạy chung hai nhánh.

## Để bấm thử cuối

1. TVV: người khác đổi TVV của hai HV sang mình → chuông có một dòng "HV mới về bạn" gộp hai HV.
2. Thêm 3 HV có sẵn TVV → TVV đó một dòng; Hoàn tác → dòng mất.
3. GVCN lớp đến đọc "Sắp nhận 3 HV"; Head huỷ 1 → còn "2 HV" và một dòng ghi tên HV không tới. Người chưa đọc chỉ thấy "2 HV".
4. Head Hoàn tác lần huỷ đó → dòng "không chuyển tới" mất, "Sắp nhận" về 3.
5. Giao việc hạn 17:00 từ sáng; tới 16:00 người giữ đang mở PISA có một tin "Sắp tới giờ hạn", mở hai tab vẫn một tin; làm xong thì tin mất, Hoàn tác thì hiện lại.
6. Số trên chuông bằng số dòng chưa đọc đang thấy trong chuông.
