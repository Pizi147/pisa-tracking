# PR-90 · Nhắc nhở thành việc của TVV, TVV được báo về vi phạm, lộ trình cũ (N301, N302, N304)

Đợt 2, Opus 5.5 · high (B: Sonnet 5.5 · high). Cùng nhánh, code SAU PR-87, commit riêng. **Có migrate.** Session E gộp, bấm thử, check, mở PR.
Mới đọc code và đếm trên bản chép 18/12. Chưa chạy phép kiểm nào; chỗ ghi "chưa tái hiện" là chưa thử lại được.

## 1. Cần PTA chốt (đề xuất của tôi đứng đầu mỗi câu)
- **A. Mỗi nhắc nhở một hàng `viec_bao_ph`, KHÔNG giữ danh sách id trong một ô JSON** (khác đề bài mục 2). Hệ thống đang coi các hàng mở cùng HV + cùng loại là các nội dung của MỘT việc (N223, N280 ②), nên trên màn vẫn là một việc. Nhờ đó dùng lại được: gom dòng, một người giữ, hoàn thành cả việc, trả lại từng nội dung, dấu "mới", đóng / mở lại từng phần. Dùng JSON thì phải viết lại các phần này, và trả lại một nhắc nhở sẽ khoá cả việc.
- **B. Mốc dùng hằng số sẵn có `CHO_MAI_TU_NGAY_GHI` = 20/12/2026, không thêm mốc ngày lên bản ở `demo_config`.** Hai mốc khác nhau thì nhắc nhở ghi từ 20/12 tới ngày lên bản nằm mãi ở trên mà không bao giờ có việc. Đánh đổi: đêm đầu sau khi lên bản sinh việc cho các nhắc nhở ghi trong khoảng đó (bản chép: 27 nhắc nhở / 17 ngày, tức khoảng 1–2 cái mỗi ngày).
- **C. Phần "việc bị máy đóng vì quá 30 ngày" ở mục 8: chỉ viết phép kiểm.** PR-87 ③ bỏ hẳn việc máy đóng báo PH, nên sau khi lên bản không còn ca mới. 15 việc đã đóng trước đó theo câu A của PR-87.
- **D. "Lộ trình cũ" = ngoài chuỗi đang tính, đúng N203.** Lớp thường lên FT là một chuỗi nối nhau (bậc vẫn nối), nên vi phạm ở lớp thường vẫn hiện sau khi lên FT.
- **E. 3 ngày tính lại từ ngày nhắc nhở quay về**, cho cả ca Head từ chối đề xuất và ca vi phạm đổi thành nhắc nhở, như ca thu hồi đã ghi trong đề bài.
- **F. Tin "n HV" mở tab Ý thức của hồ sơ lớp** (chưa có việc nên không mở Công việc). Một HV thì mở hồ sơ HV.

## 2. Loại việc mới và migrate
- Cột `viec_bao_ph.nhac_nho_id` (id vi phạm, NULL = việc khác) + chỉ mục DUY NHẤT một phần, cùng mẫu `tinh_hinh_id`: một nhắc nhở nhiều nhất một hàng, chạy lại không sinh trùng.
- `LoaiBaoPh`, `loaiBaoPh`, `LOAI_BP_SQL`: thêm `nhac_nho` TRƯỚC nhánh cuối `vi_pham`.
- Migrate mới thêm cột + chỉ mục, chạy ngay TRƯỚC `migratePrN223`: hàm này tự DROP + CREATE trigger khi định nghĩa khác. `schema.sql` sửa cùng chữ. Cột chỉ đặt lúc INSERT nên không thêm vào `UPDATE OF`.
- Soát mọi nơi đọc loại: `thongBao`, `dongMacDinh`, `giaoViec`, `mywork`, `gopViec`, việc đã xong, `tuyen`, `routes/index.ts` (tự dựng `loaiHang`), `baoPhTvv` (`loadViec`, `boiCanhCua`, `noiDungCua`, `noiDungCacEm`, `xuLyCon`, `MOI_SQL`, `veGiBaoPh`), `catBaoPh0`. Kiểu `LoaiBaoPh` có thêm giá trị thì tsc chỉ ra chỗ map thiếu; chỗ dùng chuỗi SQL thì soát bằng grep.

## 3. Vòng đời
- **Sinh (hàm đêm, trước `ghiSoViecChiNhanh`, try / catch riêng):** một câu lấy nhắc nhở của chi nhánh: ghi từ mốc B, chưa rút, HV còn học hoặc Tạm dừng, chưa có hàng (hoặc hàng đã rời vì hệ thống). Rồi một lượt `trangThaiYThuc` cho các HV đó: bỏ cái đã vào lần (`daVaoLan`), bỏ cái ngoài chuỗi. HV có cái sớm nhất ≤ hôm nay − 3 → sinh hàng cho tất cả. Đuôi như `guiTinhHinh`: GV ghi + GVCN theo dõi → `chotLeadBaoPh` (một tin mỗi TVV) → `theoDoiVaiBaoPh`. Hạn `hanBaoPh`.
- **Thêm vào việc đang mở:** trong giao dịch ghi (một HV và nhiều HV), hoặc khi đổi vi phạm thành nhắc nhở. Hàng mới chép hạn của hàng đang mở nên hạn việc không dời. Tin dùng `baoNoiDungThem` của PR-87, thay tin để biết.
- **Nối với session E:** `suaViPhamXuLy` (E sửa) và `suaLanXuLy` gọi một dòng cạnh `boSungBaoPh`, hàm nhận (lần xử lý, them, bo, mã nhật ký): `them` → nhắc nhở rời việc; Hoàn tác gọi lại với `bo` → về việc cũ, hạn cũ, không tin mới.
- **Rời việc:** một hàm `roiViecNhacNho(ids, lyDo)` đóng đúng hàng đó với `system_nhac_roi`; hàng cuối đóng thì việc tự hết. Gọi khi: vào lần xử lý (kể cả N303, E gọi được) · rút · đổi thành vi phạm · sang lộ trình mới. Xoá vi phạm: chụp hàng vào Thùng rác cùng nó.
- **Hoàn tác** thao tác vừa làm → mở lại đúng hàng, hạn cũ. **Thu hồi** (không phải Hoàn tác) → không mở lại, chờ 3 ngày rồi mở lại hàng đó với hạn mới.
- **Xong** → nhắc nhở sang Lịch sử. Người bỏ việc có lý do → Lịch sử, không sinh lại. Việc đã xong: không đụng.

## 4. Tin cho TVV
Một hàm gọi SAU vòng lặp ở `recordViolation` và `recordViolations`, ngoài `baoKhiGhiViPham` (hàm này thoát sớm khi Tạm dừng / GVCN tự ghi). Gom theo người giữ, trừ người ghi, trừ HV vừa có tin "nội dung thêm". Gỡ tin chưa đọc khi vi phạm bị xoá / rút, hoặc khi việc báo PH sinh từ chính nó.

## 5. Trên màn (không bố cục mới)
- Panel việc nhắc nhở = khuôn chung: Mô tả một dòng, mỗi nhắc nhở một nội dung (ngày · ai ghi · nội dung), nội dung trao đổi, Hoàn thành, bình luận, theo dõi. Trả lại từng nhắc nhở về GV đã ghi (`traLai.ts` `dongBoTamDung` nhận thêm `nhac_nho_id`).
- `viPhamDangCho`: nhắc nhở có việc `xong` / người bỏ → Lịch sử; còn lại ở trên. `dongThoiGian` đọc việc nhắc nhở bằng MỘT câu, chỉ khi có nhắc nhở. Nhãn "Đang trao đổi PH" khi việc đang mở.
- "Chờ GVCN quyết" → "Chờ xử lý": `shared/domain/yThuc.ts`, `nhatKy.ts`, `violations.ts`, `mywork.ts`, `khoiYThuc.tsx`, `ClassYThucCard.tsx` (cả "Chờ bạn quyết", một tên mọi vai), `shared/i18n/en`, nút "?".

## 6. Lộ trình cũ (N304)
- `dongThoiGian` bỏ dòng có lộ trình và lộ trình đó ngoài chuỗi. Dòng KHÔNG gắn lộ trình (dữ liệu cũ) vẫn hiện như nay, nên không dùng thẳng `chiTrongChuoi`. Đếm lại theo luật mục 11 trên bản chép: 16 vi phạm / 7 HV (0 nhắc nhở, 0 dòng đang chờ) và 6 lần xử lý / 6 HV rời màn hiện tại, thay số cũ 99 / 44 / 27.
- Xem lại: địa chỉ hồ sơ đã có `lo-trinh` (nút "Mở hồ sơ" ở Tổng kết tạo ra), tab Ý thức chưa đọc. Truyền tiếp vào `/students/:id/y-thuc`; `trangThaiYThuc` nhận lộ trình cần xem để ra đúng chuỗi, bậc; máy chủ trả mọi quyền ghi = false. Kiểm lộ trình đúng của HV đó, sai → 404.
- Panel từ chuông cũ đọc theo id, không qua `dongThoiGian`: thêm phép kiểm cho chắc.

## 7. Hai lỗi thêm từ đợt 1
- Form Xử lý lấy hạn đợt cũ: **chưa tái hiện**. Viết phép kiểm trước, sửa ở máy chủ (`trangThai.ts`); nếu lỗi nằm ở `XacNhanXuLyPanel.tsx` thì gửi E.
- Ô Theo dõi việc báo PH tuyến SOS trống vì `theoDoiVaiBaoPh` đang cố ý bỏ qua (N258): gỡ điều kiện đó; migrate chạy hàm một lần cho việc đang mở, báo số dòng thêm.

## 8. Ca phải đúng → phép kiểm (hỏng trước, đạt sau; tệp `tests/nhacNho.tests.ts`)
| Nhóm | Phép kiểm |
|---|---|
| Ngày | ghi ngày 1: đêm ngày 3 không có, đêm ngày 4 có, hạn ngày 8 · 2 GV 2 lớp một HV = một việc · chạy hàm đêm hai lần, lỡ một đêm |
| Gộp | ghi ngày 3 vào chung · ghi ngày 6 vào việc mở, hạn ngày 8, đúng một tin · ghi sau khi xong = đợt mới |
| Rời / về | vào lần 1 trong 2, rồi nốt → việc hết; Hoàn tác → mở lại hạn cũ · thu hồi → 3 ngày mới · rút, đổi loại, xoá + khôi phục |
| HV | đổi TVV, chuyển lớp, chuyển chi nhánh, chưa có TVV · Tạm dừng vẫn sinh · rời hẳn, Lưu trữ không sinh |
| Không đổi | 3 vi phạm / 2 tuần, bậc, việc GVCN giữ nguyên |
| Quyền | GV, TVV khác, Head chi nhánh khác: không hoàn thành được, không đọc được nhắc nhở ngoài phạm vi; xem lộ trình cũ không ghi được |
| Tin | 1 HV, n HV, GVCN tự ghi, Tạm dừng, người ghi là TVV, xoá thì gỡ |
| Lộ trình | mở mới → hai khối trống ở HV và lớp · mở cũ thấy đủ · Hoàn tác · cùng lộ trình đổi lớp không mất dòng · tin cũ mở được |
| Migrate | bản chép chạy hai lần, lần hai 0 thay đổi · đêm đầu 0 việc mới · số dòng "đang chờ" từng HV không đổi, trừ dòng lộ trình cũ |

## 9. Tốc độ + compute
Hàm đêm: +1 câu ứng viên + lượt `trangThaiYThuc` chỉ cho HV có nhắc nhở (bản chép: 24 HV toàn hệ thống), không câu theo từng HV. Ghi nhắc nhở: +2 câu cho cả lượt. Hồ sơ HV, hồ sơ lớp: +1 câu khi có nhắc nhở, không thêm request. `/my-work`: 0 câu thêm. Đo trước / sau trên bản chép, so trần `tocDoDuong.ts`. Chỉ mục trên `violations`: chỉ thêm nếu số đo cho thấy cần.

## 10. Không làm
Ô tích nhắc nhở trong form Xử lý (có rồi) · nút thêm vi phạm vào lần chưa xong, N303 (E) · việc cho GVCN · cài đặt số ngày · sinh việc cho nhắc nhở cũ.

## 11. PTA duyệt 21/12 (thắng các mục trên khi khác)
- A–F đồng ý. A kèm phép kiểm: 3 nhắc nhở của một HV = MỘT dòng, đếm 1 ở Công việc, số trên thẻ, Đã hoàn thành, việc theo dõi, chuông. B: báo cách đếm số việc sinh đêm đầu. E: vi phạm đổi thành nhắc nhở mà HV đang có việc nhắc nhở mở thì vào luôn việc đó.
- Chỉ ẩn khi HV ĐÃ có lộ trình mới ngoài chuỗi; vừa kết thúc, chưa mở cái mới thì vẫn hiện. Đếm lại 99 / 44 theo luật này.
- Hồ sơ lớp ĐÃ kết thúc giữ nguyên lịch sử; chỉ ẩn ở lớp đang chạy.
- Liệt kê mọi đường mở lộ trình; mỗi đường và Hoàn tác của nó có phép kiểm.
- Migrate người theo dõi SOS: không tin, không thêm lại người đã tự bỏ.
- "Lưu và xử lý" một HV: TVV chỉ còn tin của việc Trao đổi với PH. `roiViecNhacNho` gọi được từ chỗ them / bo trong `suaViPhamXuLy`.
- Lỗi hạn đợt cũ: không tái hiện được thì báo, không sửa đoán.

## 12. Làm khác kế hoạch, đã xong (21/12)
- **Một hàm đối chiếu** (`nhacNho.ts` `dongBoNhacNho`) chạy trong `chotHanXuLy` thay các lời gọi `roiViecNhacNho` rời. Đường đổi lộ trình không chốt hạn vi phạm thì gọi `nhacNhoTheoLoTrinh`: đổi ca lớp, tạo lộ trình, lập kế hoạch Test, Hoàn tác Học lại, Hoàn tác Kết thúc. `suaViPhamXuLy` (E) tự có, không phải gọi thêm.
- Một lượt ghi nhiều HV khác lớp → một tin mỗi lớp. HV chưa có TVV: tin tới Lead TVV được gán sớm nhất, có thể khác Lead được chia việc sau.
- Hoàn tác lần xử lý đưa lại tin vi phạm đã gỡ lúc xử lý (tin đã đọc thì không gửi lại).
- Tên việc khi có nhiều nhắc nhở: "Trao đổi với PH · 3 nội dung · HV".
- FT sang FT khác route vẫn cùng lộ trình nên nhắc nhở ở lại việc.
- TVV bỏ việc có lý do → nhắc nhở xuống Lịch sử, không sinh lại.
- "Chưa xử lý" ở hai khối "Vi phạm đang chờ" và "Vi phạm chờ quyết" của danh sách lớp cũng thành "Chờ xử lý". Chữ "Chờ quyết" còn ở `XacNhanXuLyPanel.tsx:674` là tệp của E.
- N304: mảng `viPham` của `yThucHocVien` vẫn đủ lộ trình cũ; chỉ `dongThoiGian` (thứ màn đọc) lọc. Mở lộ trình cũ thì cả Tình hình học tập cũng chỉ đọc.
- Người theo dõi việc Trao đổi với PH của SOS (N279 ③ thắng N258): sinh việc là có GVCN, Head, GĐCN, CX khi có Meeting. Tab Đang theo dõi vẫn một dòng mỗi SOS.
- **Hạn đợt cũ: tái hiện được, đã sửa.** Hai chỗ: ① đợt mới xong mà chưa ai đặt hạn thì khung đã xong và Hoàn tác lấy lại hạn, người giữ của đợt trước; ② xoá hết vi phạm của đợt rồi ghi vi phạm mới ngay (trước lượt quét) thì đợt mới nhận hạn cũ. Sửa ở `xongViecXuLy` và `dongDotXuLyCu`; `loXuLy` chỉ đóng đợt của HV lưu ở chính lượt đó (gửi lại cùng khoá không đụng).
- HV Tạm dừng: web nay cho Tạm dừng vào Lưu trữ (P7), nên HV Tạm dừng qua web không sinh việc tới khi Quay lại học. Việc đã đóng lúc Lưu trữ: Hoàn tác Tạm dừng → về hạn cũ; Quay lại học cùng lộ trình → hàm đêm sinh lại với hạn mới (3 ngày vẫn đếm từ ngày ghi), trong lúc chờ không tính là đã báo PH.
- **PTA rà 21/12, đã sửa 7 điểm:** ① việc đóng lúc Lưu trữ (dòng trên); ② Chỉ ghi nhận vi phạm mới khi đề xuất trước còn chờ Head không xoá người giao, hạn của đề xuất đó (`DE_XUAT_CUA_DONG_SQL`), Hoàn tác Chỉ ghi nhận cũng không mở lại đợt của đề xuất; ③ nhắc nhở về lại việc thì theo hạn việc đang mở; ④ Đang theo dõi: việc mở một dòng mỗi HV và người giữ (nội dung chờ GV sửa đứng sau), việc đã báo mỗi ngày báo một dòng; ⑤ tin TVV tách nhắc nhở và vi phạm; ⑥ Head lùi tra một lần mỗi chi nhánh; ⑦ vi phạm lộ trình cũ có đề xuất còn chờ Head hoặc đã duyệt chờ thực hiện: mở lộ trình cũ thấy dòng của lần xử lý đó ("Chờ Head duyệt", "Đã duyệt · chờ thực hiện"), vi phạm không hiện hai nơi.
- **Trần tốc độ (`tocDo.run`, commit riêng):** 8 ca đỏ từ PR-87 và PR-90, main đạt hết. Huỷ nhiều quyết định chuyển lớp: gỡ tin lượt một lần cho cả lượt (8 quyết định 190 → 162 câu). Sáu trần nâng 1–5 câu cố định, lý do ghi tại dòng ở `tocDoDuong.ts`. Ảnh chụp Công việc chụp lại vì chỉ đổi chữ "Chờ xử lý".
- **Turso:** câu gộp trong `traLaiNhieuViPham` thiếu tên cột, chạy trên Turso thì TVV mất nút Trả lại; đã đặt tên cột (phép kiểm DTL1 bắt được).
