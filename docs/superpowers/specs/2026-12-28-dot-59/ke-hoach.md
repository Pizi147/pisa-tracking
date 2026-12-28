# Đợt 59 · Hộp Lọc có trạng thái, panel không cuộn ngang thừa, bỏ chọn mức ở báo cáo PH (N534 đến N536, chủ SP 28/12 đêm)

Trạng thái: **giao 28/12 đêm**, phiên trên máy. Một nhánh `claude/dot-59-panel-khong-cuon-ngang`, một PR. Opus 5.6 · high (phương án B: Sonnet 5.6 · high). Không migrate, không đổi luật, không đổi quyền, không đổi API. Loại A (sửa nhỏ, không mockup).

Luật áp dụng: N534 · K4 (làm tại chỗ) · K9 (cột cân hết bề ngang) · K11 (giữ mọi thao tác cũ) · K16 (giữ nguyên hệ) · B31, C14, C15.

## Việc 1 · Hộp Lọc ở Công việc
`web/src/modules/congViec/HoTroHocVienTab.tsx`, `hopLoc` (khoảng 1130 đến 1155).
- Thêm hàng đầu tiên "Trạng thái" = `elTt` đã có sẵn (`BoLocDoan` Chưa xong · Đã xong · Tất cả). Ô trạng thái đứng ngoài hộp (`elTtGon`) giữ nguyên; hai chỗ cùng một giá trị `tt`.
- Khi hàng chưa gọn (panel đóng, màn rộng) trạng thái đã bày ngoài hộp: xem hộp Lọc có dùng ở cảnh đó không, có thì không bày lần hai cùng dạng nút.
- `hopLoc` hiện chỉ có khi có Phạm vi, Người hoặc Lớp: thêm trạng thái vào thì vai chỉ có trạng thái (không có ba ô kia) không cần hộp Lọc, giữ như nay.
- Hộp cao theo nội dung, không thanh cuộn ở 1440 x 900 và 1280 x 720, cả khi có nút "Bỏ lọc", cả bản tiếng Anh. Trạng thái không tính vào số ở nút Lọc, "Bỏ lọc" không đổi trạng thái (như nay).

## Việc 2 · Lịch MT
`web/src/modules/students/StudentPlanPanel.tsx` (khoảng 118), `HangLichMt.tsx` (`DaiDiemMt`, khoảng 213). Mở "Nhập điểm" thì dải năm ô điểm rộng hơn panel, kéo cả bảng tràn, nút ⋯ bị cắt. Dải điểm phải tự co theo bề ngang panel (ô co giãn, hẹp quá thì xuống hàng), bảng giữ đúng bề ngang. `DaiODiemLon` dùng ở nhiều nơi (hồ sơ MT, chỗ khác): chỉ đổi trong panel, hoặc đổi chung mà chụp đủ nơi dùng.

## Việc 3 · Rà mọi panel
Viết một tệp đo tạm ở scratchpad (không commit), chạy trên bản chép dữ liệu, 1440 x 900 và 1280 x 800, giao diện tối. Với mỗi panel mở được: ghi mọi khối trong panel có `scrollWidth > clientWidth + 1` mà cuộn ngang được, và cả khối bị cắt (`overflow: hidden`, `clip`) làm mất nút hoặc chữ. Đo cả sau khi bấm mở phần bên trong (Nhập điểm, dòng xổ xuống, form sửa).

Phải đi đủ: mọi loại việc trong Công việc (dùng danh sách nhóm ở `PanelViec.tsx`, mỗi nhóm một việc thật, khung một HV và khung nhiều HV), và các panel mở từ Hồ sơ HV, Hồ sơ Lớp, Test, Kế hoạch Test, Phân tích, Chờ duyệt. Vai: GV, GVCN, TVV, Head, BPXL, Quản trị. Chỗ nghi trước: `NganTongKet.tsx` 132, `IntakePanel.tsx` 369, `ChuyenLopPanel.tsx` 746, `SuaCaLopPanel.tsx` 321, `NganXepLichMt.tsx` 334 (bảng tối thiểu 960), `NganXepHangLoat.tsx` 315, `NganXuatKeHoach.tsx` 94, `StudentDetailPage.tsx` 835 (tối thiểu 640), `TabTongKetLop.tsx` 97 và 128, `YThucPhoiHop.tsx` 274, bảng `.pn-than .bang-dinh`.

Chia hai loại:
- **Thừa, phải sửa:** nội dung xếp lại được mà vẫn đọc tốt (bỏ bề rộng tối thiểu, cột co giãn, gộp dòng phụ, dải ô tự xuống hàng). Cột cuối sát mép phải, nút không xuống dòng lạ, chữ không cắt giữa từ.
- **Cần cuộn, giữ:** lưới nhiều cột thật (theo tuần, theo bài, theo HV). Giữ cuộn trong lưới, cột tên đứng yên. Ghi vào bảng kèm một dòng lý do.

Không bỏ cột, không bỏ nút, không thu chữ dưới 13 px để cho vừa. Chỗ nào chỉ vừa khi bỏ cột hoặc đổi bố cục lớn: không làm, ghi [XM] kèm ảnh.

## Việc 4 · Báo cáo PH: bấm lại mức đang chọn thì bỏ chọn (N535)
`web/src/modules/classes/VietBc.tsx`: `chonMuc` (363), `datCa` (khoảng 368), `HangThang` (420). Dùng chung cho báo cáo tuần, tháng, đợt, ở panel Công việc và tab của lớp; tìm mọi nơi gọi `HangThang`, `DaiChon` của tiêu chí.
- Bấm vào mức đang chọn (nền đặc): bỏ chọn. Tiêu chí có mức đặt sẵn từ kỳ trước ở lần mở này thì về mức đặt sẵn (viền đứt, vào lại `datSan`); không có thì trống, hiện chấm vàng.
- Bấm vào mức đặt sẵn (viền đứt): nhận mức đó, như nay.
- "Cả n tiêu chí": còn tiêu chí viền đứt thì bấm là nhận hết, như nay; mọi tiêu chí đã đặc cùng mức thì bấm lại là bỏ hết theo luật trên.
- Phím: số 1 đến 5 trùng mức đang chọn thì bỏ chọn; phím mũi tên ở đầu, cuối dải KHÔNG được bỏ chọn (`phim` gọi `onChon` với đúng mức cũ). Trình đọc màn hình đọc đúng trạng thái sau khi bỏ.
- Bỏ chọn phải được LƯU: mở lại HV thì vẫn trống, không hiện lại mức cũ. Kiểm đường lưu có nhận "xoá một mức" không (cả khi bỏ hết mọi mức và chưa có chữ), và HV đã đủ mà bỏ một mức thì trạng thái "đủ / xong" đổi theo đúng luật đang có. Hai người cùng sửa vẫn giữ kiểm xung đột.
- Phép kiểm: hàm thuần cho bước chọn / bỏ (đỏ trước), và một ca lưu rồi đọc lại.

## Việc 5 · Báo cáo PH: bỏ hẳn "Đặt nhanh" (N536)
- `web/src/modules/classes/TabBaoCaoPh.tsx`: bỏ nút ở thanh trên và hộp Đặt nhanh, kèm state, hàm, import chỉ nó dùng.
- Máy chủ: bỏ đường `POST /classes/:id/bao-cao-ph/dat-nhanh` và `tieuChiTrong` nếu không còn ai gọi (tìm mọi nơi gọi trước). Bỏ hoặc sửa phép kiểm chỉ thử đường này (BC-23, phần Đặt nhanh trong BC-25, 27, 28, `prDot42d2` 10b); ca nào còn thử thứ khác (lịch sử, nhận bản mới khi người khác đổi) thì giữ phần đó, dựng bằng đường lưu thường.
- GIỮ: nhãn nhật ký và lịch sử ô để đọc dòng Đặt nhanh cũ (`shared/domain/nhatKy.ts`, lịch sử ô). Không migrate, không xoá dữ liệu.
- GIỮ trong bài từng HV: "Cả n tiêu chí", "Như tháng 8", mức đặt sẵn viền đứt.
- Hướng dẫn `shared/huongDan/ql.ts` và `gv.ts`, bản Anh `shared/i18n/en/baoPhDatNhanh.ts`: bỏ câu nói về Đặt nhanh, giữ câu còn dùng.
- Đợt 56 cũng sửa vài dòng ở `TabBaoCaoPh.tsx`: gộp main sau khi 56 vào thì giữ phần của 56.

## Xong là gì
1. Bảng trong mô tả PR: panel · vai · 1440 trước / sau · 1280 trước / sau · đã sửa hoặc giữ và vì sao.
2. Đo lại sau khi sửa: loại "thừa" còn 0 chỗ ở cả hai cỡ.
3. Một phép kiểm chặn lỗi quay lại, rẻ, không cần trình duyệt (kiểu `server/src/tests/prNen*.tests.ts`).
4. Ảnh trước / sau cả màn 1440, thêm 1280 cho bảng nhiều cột, ở scratchpad.
5. `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa: không thêm lỗi so với trước. Unslop soát ảnh một lượt.
6. `npm run check` đầy đủ một lần khi PTA báo tới lượt, EXIT 0 và đủ các `kiem-*`.

**Đang có người sửa, tránh đụng nếu được, phải đụng thì đổi ít nhất:** 42e (`yThuc/*`, `PanelViec.tsx`, khung việc vi phạm) · 43a-1 (`StudentDetailPage.tsx`, `ThanhTruocSau.tsx`) · Đợt 56 (`classes/baoCaoPh.ts`, panel Báo cáo PH) · 57a cloud (`CuoiKhoaLop.tsx`) · Đợt 58 (`CasePanel.tsx`, `CapNhatTuan.tsx`, `ThaoTacCase.tsx`, `LuoiTienDo.tsx`). `run.ts`, `en.ts` chỉ thêm ở cuối.
