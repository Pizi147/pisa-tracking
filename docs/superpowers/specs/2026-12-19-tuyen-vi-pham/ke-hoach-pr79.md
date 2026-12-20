# Kế hoạch PR-79 · "+ Việc con" mọi chỗ + việc con / việc chính độc lập + cập nhật ngay (N283, N284, N289 c, N291 ⑥)

Viết 20/12 trên `origin/main` 0d157c27c, chỉ đọc code: gốc lỗi **chưa tái hiện trên web**. CHƯA code; chờ PTA nhắn "PR-79 bắt đầu". Số dòng theo bản này, soát lại sau khi gộp main.
Mức bấm thử ①. Model Opus 5.5 · high (B: Sonnet 5.5 · high).

## 1. Gốc lỗi "bỏ Hoàn thành phải tải lại mới thêm được việc con"
1. Mở panel lúc việc đã xong: máy chủ trả `quanViecCon: v.mo && (…)` = false (`giaoViec.ts:1708`).
2. Bỏ Hoàn thành: `POST /giao-viec/:loai/:id/hoan-thanh` (`hoanThanh.ts` `phanDoi`) chỉ trả trạng thái, kết quả, số việc con mở, nhật ký mới; không trả `quanViecCon`.
3. Web ghép phần đó vào khối cũ (`KhoiGiaoViec.tsx:114` `hoanThanhGv`): `mo` đổi thành true, `quanViecCon` vẫn false. `lamMoiGiaoViec` (`:125`) không làm mới `/giao-viec/…`.
4. `MucViecCon.tsx:115` `taoDuoc = !!g.quanViecCon && g.mo` nên không có nút tới khi tải lại trang.

Cùng gốc, cùng bị đứng: `coTheKhan`, `khan`, `coTheXoa` (đều `v.mo && …`), `tamDung`, và `khungChinh` (việc chính vừa tự xong mà "Xong n/N" trong panel việc con chưa đổi).
Việc tay không dính: `MgmtTasksPage` đọc lại chi tiết sau khi lưu. SOS chính không dính: máy chủ trả cả `ChaSos`.

## 2. Sửa ở đâu
**A. Cập nhật ngay (một chỗ chung).** `phanDoi` trả thêm các cờ phụ thuộc trạng thái ở trên; `hoanThanhGv` ghép vào. 0 request thêm, không vá từng panel.

**B. Bỏ điều kiện "đang mở"** (giữ nguyên ai được thêm)
- Web: `MucViecCon.tsx:115` bỏ `&& g.mo`.
- Máy chủ, cờ: `giaoViec.ts:1708` · `sosCha.ts:240` · `mgmttasks.ts:991` (`canThemCon`).
- Máy chủ, đường ghi: `mgmttasks.ts` `giuViecCha` (138) · nhánh SOS (1252) · `!v.mo` ngay dưới · `closed(parent.progress)` (~1277).
- `dungKhoi` (`giaoViec.ts`) để rỗng danh sách việc con của Xử lý vi phạm + việc khung khi dòng khác 'mo' → bỏ, nếu không thêm xong sẽ không thấy.
- Việc trong Thùng rác: dòng đã bị xoá → 404 sẵn có, thêm phép kiểm.

**C. Người giữ VIỆC CHÍNH thêm được ở bước người khác (N289 c).** `quanViecCon` và cổng tạo (`mgmttasks.ts`, `giu`) cùng dùng `giuChinh` (`giaoViec.ts:533`). Hàm này mới tính SOS + Chuyển lớp / Đổi GV còn mở: thêm việc chính đã xong và **tuyến vi phạm** (đúng khung C5: GVCN xem việc của TVV), chỉ cho quyền thêm việc con, không nới quyền sửa khác. `xemGiaoViecChiDoc` (1620) thôi ép false với người đó. `PanelXemViec.tsx:31` có Tuyến thì chưa vẽ `MucViecCon` → vẽ thêm.

**D. Tự xong một chiều (N284 ④)**
- `tuyenChinh.ts` `datTheoCon`: chỉ ĐÓNG khi có việc con vừa xong / bỏ; bỏ dòng tự mở lại (done → not_started); bỏ chặn `mo_tay` (chỉ chạy khi có việc con vừa xong nên người bỏ tay không bị đóng lại ngay).
- SOS: trigger (`sosCha.ts:82-130` + bản chép `schema.sql`) bỏ `MO_LAI_SQL` → **có migrate** (DROP + CREATE), dữ liệu cũ giữ nguyên.
- Việc tay thường (không `tuyen_loai`): thêm vào câu tìm việc chính của `dongBoViecChinh`, cùng đường ghi `datTheoCon`.
- Việc có `cha_loai` (báo PH, Meeting, Tình hình, Trả lại, Nhận thông tin, vi phạm, việc khung): có luồng riêng (N105), chỉ tự xong khi luồng đã xong → mục 6 (2).
- Quét đêm `quetViecChinh` (`doiChieuSo.ts:60`): bỏ theo N284; `xoaHocVien.ts:319` đang dựa vào nó → gọi `dongBoViecChinh` ngay ở đó.
- Nhật ký: "Tự xong vì mọi việc con xong"; Hoàn tác được như Hoàn thành tay.

**E. N291 ⑥ Chuyển lớp:** theo code, nút Hoàn thành (`canXong`, `updateMgmtTask`) không xét bước con còn mở → đã đúng; thêm phép kiểm + ảnh.

## 3. Ma trận "+ Việc con" (hiện tại → sau PR)
| Loại việc | Vị trí | Đang mở | Xong / đóng / dừng | Panel |
|---|---|---|---|---|
| Việc tay, Chuyển lớp, Đổi GV (`tasks`) | chính | có | **thiếu** → có | `MgmtTasksPage` |
| Việc con giao tay | bước | **không** (PR-47) → câu 3 | **không** → câu 3 | `MgmtTasksPage` |
| SOS | chính | có | **thiếu** → có | `PanelViec:511` |
| Phối hợp SOS | bước | có (một HV) | **thiếu** → có | `PanelViec:708`, `BangPhoiHop:331` |
| Xử lý vi phạm | chính | có | **thiếu** → có; câu 4 | `XacNhanXuLyPanel:694`, `XuLyDaXong:91` |
| Trao đổi với PH (một / nhiều HV) | bước | có | **thiếu** → có | `PanelBaoPhTvv:497`, `PanelBaoPhNhieu:230` |
| Meeting SOS; Meeting vi phạm (PR-78) | bước | có, phần của mình | **thiếu** → có | `PanelMeeting:112` |
| Trả lại vi phạm | bước | có | **thiếu** → có | `PanelTraLai:325` |
| Tình hình | việc lẻ | có | **thiếu** → có | `TinhHinh:349` |
| Nhận thông tin | bước | có | **thiếu** → có | `PanelNhanTin:117` |
| Bàn giao (3 loại), Chốt lộ trình, Xếp lịch MT, Thi thật, Bước tiếp, Bổ sung hồ sơ | bước / lẻ | có | **thiếu** → có | `KhungViecChung:100` |
| Bước của người khác, mở qua tuyến | bước | **thiếu** → có cho người giữ việc chính | **thiếu** → như bên trái | `PanelXemViec:31` |
| Đang theo dõi | mọi loại | có nếu có quyền | **thiếu** → có nếu có quyền | `TabTheoDoi:276` |
| Case, Nhập điểm, Báo cáo PH | việc lẻ | **không có khối** → câu 5 | **không có khối** → câu 5 | riêng |

Bảng so với việc tay (Phụ trách · Hạn · Theo dõi · Mô tả · Bình luận · Nhật ký · Hoàn tác) lập khi bấm thật, ghi `khop-khac.md`.

## 4. Phép kiểm (`prN283.tests.ts`, đỏ trước / xanh sau; chạy trên bản chép `mig.sqlite`)
1. Bỏ Hoàn thành → phản hồi có `quanViecCon` true; bấm thật: nút hiện, không tải lại trang.
2. Tạo việc con dưới việc đã xong (mỗi loại ở bảng) → 200, việc chính vẫn xong, việc con có trong khối, tuyến Xong 3/3 → 3/4.
3. Người giữ việc chính ở bước người khác 200; người chỉ theo dõi 403; việc đã xoá 404.
4. Việc con cuối xong → việc chính tự xong + nhật ký + Hoàn tác; mở lại việc con → việc chính giữ xong; bỏ xong bằng tay → giữ mở tới khi có việc con khác vừa xong.
5. Việc con còn mở → Hoàn thành việc chính 200 (việc tay, Chuyển lớp, SOS).
6. Vi phạm có Meeting (PR-78): chỉ tự xong khi cả Meeting và báo PH xong.
7. Migrate trigger SOS: chạy hai lần không lỗi, trạng thái cũ không đổi. Phép kiểm cũ khoá luật "tự mở lại" (`prN273e`…) sửa theo N284, liệt kê trong mô tả PR.

**Tốc độ + compute (K18):** mở panel 0 request thêm; `giuChinh` đã đọc sẵn cho quyền khác, đo số câu trước / sau; Hoàn thành việc tay thêm 1 câu tìm việc chính; bớt một lượt quét đêm.

## 5. Phụ thuộc (đã xem diff ba worktree, 20/12)
- **PR-75:** `hoanThanh.ts` (thêm `chanKhacLoai`), `KhoiGiaoViec.tsx` (nút Hoàn thành), `PanelBaoPhTvv.tsx`. Không đụng `phanDoi` hay dòng 1708; chồng nhẹ.
- **PR-82:** `mgmttasks.ts` `taoViecVh` ngay cạnh chỗ bỏ chặn (tự thêm theo dõi việc chính), `laHieuLuc` đổi nghĩa; `sosCha.ts` không đụng trigger. Phải code SAU PR này.
- **PR-78:** Meeting vi phạm neo `xu_ly_id` (không `phoi_hop_id`), đổi `giaoViec.ts`, `tuyen.ts`, `PanelMeeting.tsx`, `MucViecCon.tsx` (`BaoCha`). Cần có trên main mới làm được phép kiểm 6: PR-79 chờ PR này merge.
- **PR-76:** song song, phần người theo dõi trong `giaoViec.ts`; ai merge sau thì gỡ.

## 6. PTA đã chốt 20/12
1. SOS: **cho migrate** (DROP + CREATE trigger), dữ liệu cũ giữ nguyên, chạy hai lần trên bản chép, ghi rõ trong mô tả PR.
2. Việc con xong hết mà chưa có Kết quả (báo PH, Tình hình): **không tự xong** (N105).
3. Việc con giao tay: **có nút, việc mới gắn vào VIỆC CHÍNH**, tuyến vẫn hai tầng (N137 · N212).
4. Lần xử lý vi phạm đã xong: **gắn đúng lần đang xem**. Phải thêm cột thì DỪNG, báo PTA trước.
5. Case, Nhập điểm, Báo cáo PH: **để PR-83**, ghi [XM].
6. Mục C: chỉ thêm quyền tạo việc con. N292: không ghi "còn n ngày"; nhãn trạng thái là việc PR-85, không thêm nhãn lệch.

**Bắt đầu khi:** PTA nhắn "PR-79 bắt đầu" (PR-75, PR-82, PR-78 đều đã merge).

## 7. Soát lại trên main a8b5d7004 (PR-75, 78, 82, 84 đã merge)
- Chưa chỗ nào ở mục A–D được main làm sẵn. Mục E (N291 ⑥): code đã đúng, chỉ thêm phép kiểm + ảnh.
- **Không đụng** phần người theo dõi / chuông trong `giaoViec.ts` (PR-76 đang sửa).
- Vi phạm (PTA 20/12): việc chính chỉ coi là xong khi **cả họp VÀ Trao đổi với PH xong**. Dòng `viec_xu_ly` xong ngay khi gửi xử lý, nên luật này nằm ở tuyến (`dungViPham`): hai bước giữ trạng thái riêng → phép kiểm 6 khoá ở tuyến.
- Câu 4, lần xử lý cũ: gắn việc con vào `da_thuc_hien` × id lần (ra đúng tuyến `vi_pham:{id}`, không thêm cột); lần mới nhất giữ `xu_ly` × em. Cả hai không mở lại dòng đã xong.
- Bẫy `damBaoDong` (`mgmttasks.ts`, sau khi tạo): với `xu_ly` / việc khung đã xong, hàm này dọn việc con cũ rồi mở lại dòng → chỉ gọi khi việc chính đang mở.
- Bẫy migrate: `prN282.ts` gỡ trigger theo tên trong `TRIGGER_SOS_CHA` trước khi đổi tên bảng; bỏ bốn trigger INSERT khỏi hằng thì migrate mới phải gỡ chúng **trước** `prN282`.
- Quyền tạo việc con của người giữ việc chính là hàm riêng, không nới `giuChinh` (hàm đó còn dùng cho quyền đọc, sửa hạn).
