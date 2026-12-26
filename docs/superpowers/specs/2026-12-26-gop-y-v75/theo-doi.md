# Người theo dõi và khung việc vừa sinh (N494 mục 8, rà mã 26/12)

Chỉ đọc mã, đo trên bản chép dữ liệu thật (`mig.sqlite`; phần quét Công việc 85 người, 1.184 việc chạy trên bản chép thứ hai đã nâng cấp vì bản gốc thiếu cột mới). Luật đang hiệu lực: **N470** (sửa N258, N279 ③), N287, N251, N204 ②, L04 và L04a. "Trống" = khung việc không hiện ai ở ô Theo dõi.

## 1 · Vì sao ô Theo dõi trống

Máy chủ có trả, web có hiện. Trống là do luật mặc định không áp xuống việc con và việc chưa giao.

| # | Nguyên nhân gốc | Số việc trống | Chỗ trong mã |
|---|---|---|---|
| a | Việc con của SOS cố ý không có ai (N258: mỗi SOS một dòng ở Đang theo dõi). Khung việc con đã nạp việc chính, có sẵn người theo dõi, nhưng không đưa ra ô | 260 / 260 | `worklist/giaoViec.ts` `nhomViecLe` (:181), `dungKhoi` (:2023 có `cha`, :2066 trả `theoDoi`) |
| b | Việc máy sinh chưa giao đích danh: chỉ tính người theo dõi khi đã giao cho người khác (PTA 28/11), trái N470 | 59 / 59 | `giaoViec.ts:169-175` (`g.pt`, `v.pt`) |
| c | Việc con của tuyến HV mới, Lộ trình mới: ghi việc mà không ghi người giao vào Theo dõi, trái N287 | 9 / 10 | `worklist/tuyenLe.ts:120-126`, thiếu `chenTheoDoi` |
| d | Case, PA, chấm, Báo cáo PH: luật nói không ai (N204 ②, N470, L04) | 603 / 605 | đúng luật nay, xem [HỎI] 1, 2 |
| e | Việc chính SOS không hiện TVV khi TVV đang giữ một bước: luật "đỡ một dòng ở Đang theo dõi" cắt luôn cả ô trên khung | 41 / 78 thiếu TVV | `theoDoiMacDinh.ts:81` (`giuBuoc`), `yThuc/sosCha.ts:209` |
| f | Mất nhãn vai (GVCN, TVV, Head) ở việc chính | mọi việc chính SOS, việc tay | `PanelViec.tsx:533`, `congViec/theoDoiViec.tsx:26` đặt `vai: null` |

### Bảng theo loại việc

QL = Head + GĐCN chi nhánh. "Đề xuất": **chính** = hiện người giữ và người theo dõi của việc chính.

| Loại việc | Phụ trách | Theo luật ai theo dõi | Mã nay đặt | Đang mở · trống | Đề xuất |
|---|---|---|---|---|---|
| Việc chính SOS | GVCN | GVBM, TVV, QL | đúng, trừ người đang giữ bước | 78 · 0 | hiện đủ, có nhãn vai |
| SOS: họp GĐCN / CX với HV (N509), GVCN Meeting, trao đổi HV | CX, GVCN, GVBM | xem qua việc chính (N258) | không | 136 · **136** | chính |
| SOS: Xếp lịch họp, Kết quả họp | CX, GVCN | như trên | không | 124 · **124** | chính |
| Trao đổi với PH (SOS, vi phạm, chuyển lớp, tình hình) | TVV | GVBM, GVCN, QL | đúng | 151 · 0 | giữ |
| Xử lý vi phạm, Đã thực hiện, bị trả lại | GVCN, Head | GVBM, TVV, QL, người ghi | đúng | 14 · 0 | giữ |
| Tình hình học tập (TVV hỏi) | GVCN | GVBM, TVV, QL | đúng | không có việc mở | giữ |
| Nhận thông tin | GVBM lớp mới | GVBM, TVV, QL, Admin | đúng | 7 · 0 | giữ |
| Bàn giao, Bàn giao môn, Bàn giao đổi GV | GVBM lớp cũ | GVBM, TVV, QL, Admin | chỉ khi đã giao | 35 · **35** | có việc chính (7 / 9 bàn giao): chính; lẻ: theo luật |
| Bước tiếp, Thi thật | GVCN, Head | GVBM, TVV, QL (Thi thật: + Admin) | chỉ khi đã giao | 24 · **24** | theo luật |
| Xếp lịch MT, Bổ sung hồ sơ, Chốt lộ trình | Admin, Head | QL, GVBM, Admin; lịch thêm BPXL | chỉ khi đã giao | 4 đã giao · 0 (Bổ sung hồ sơ có 14 dòng, phần chưa giao chưa đo) | theo luật, kể cả chưa giao |
| Việc chính Chuyển lớp, Đổi GV, HV mới, Kết luận FT | Head, người giao | GVBM hai lớp, TVV, QL, Admin | đúng | 22 · 0 | giữ |
| Việc tay lẻ | người được giao | người giao + người tự chọn (N287); gắn HV thì tự điền GVCN, GVBM, TVV, Head, GĐCN (N478 câu 20) | thiếu phần tự điền | 31 · 0 | thêm, xem mục 4 |
| Việc con của việc tay | người được giao | người giao; người nhận theo dõi việc chính | đúng, trừ máy sinh | 34 · **10** | thêm người giao (c) và chính |
| Việc con của Trao đổi với PH | người được giao | người giao | đúng | 3 · 1 (tự giao) | chính |
| Case, PA | GVBM | không ai | không | 235 · 234 | [HỎI] 1 |
| Chấm Test, Báo cáo PH | GVBM, GVCN | không ai (L04) | không | 370 · 369 | [HỎI] 2 |

Không đo được: Xét kỳ vọng, Khai bậc, đợt Báo cáo PH, Thiếu thông tin (không có khối giao việc); 3 việc tay lẻ tài khoản Quản trị không đọc được. Số "đang mở" lấy từ Công việc và bảng việc, nên bàn giao đếm theo dòng người thấy.

**Luật hiện đề xuất (một câu):** khung việc nào cũng hiện người theo dõi của chính nó, cộng người giữ và người theo dõi của việc chính, trừ người đang làm việc đó. Người đến từ việc chính chỉ ghi tên, không chữ "việc chính" (N496 ④), không có ✕. Không ghi thêm dòng vào dữ liệu, không thêm dòng ở Đang theo dõi; chuông theo mục 4 (N499 ⑩).

## 2 · Thao tác nào sinh việc cho người khác

"Khung ngay" = N494: khung việc vừa sinh mở tại chỗ. Đường dẫn dưới `web/src/modules/`.

| Màn, thao tác | Sinh việc gì, cho ai | Lưu xong nay hiện | Chỗ | Cần đổi |
|---|---|---|---|---|
| + Giao việc, việc riêng, việc từ dòng HV | việc tay, người được chọn | **khung ngay** | `worklist/PanelViecNhap.tsx:135`, `congViec/NutTask.tsx:129`, `classes/thaoTacDongHocVien.tsx:168` | không, lấy làm mẫu |
| + Việc con | việc con, người được chọn | dòng mới trong khung | `congViec/MucViecCon.tsx:193` | bấm dòng là vào khung con, đủ |
| SOS: Chọn bước | các bước, CX, GVCN, GVBM, TVV | "Đã mở", ở lại khung việc chính | `yThuc/KhoiChonBuoc.tsx:36` | tô bước vừa sinh, ghi tên người ở Tuyến |
| SOS: Thêm bước | một bước, CX hoặc GVBM | "Đã thêm việc" | `yThuc/PhoiHopSosSection.tsx:420` | khung ngay |
| SOS: xác nhận bước | bước sau (xếp lịch, kết quả họp) | thông báo | `yThuc/BangPhoiHop.tsx:341` | khung việc chính, bước sau tô sáng |
| Ghi vi phạm | Xử lý vi phạm, GVCN | thông báo, đóng | `yThuc/RecordViolationPanel.tsx:166-181` | khung ngay (người ghi là GVCN thì vẫn sang Xử lý như nay) |
| Xử lý vi phạm; đề xuất gửi Head | Đã thực hiện, Trao đổi với PH, họp; thẻ duyệt | thông báo, ở lại lần có Tuyến | `yThuc/XacNhanXuLyPanel.tsx:309,363` | hàng chọn từng việc ở đầu khung |
| Thu hồi, Trả lại vi phạm | báo lại PH, TVV; sửa, GV ghi | thông báo | `yThuc/XuLyDaXong.tsx:102`, `yThuc/TraLai.tsx:48,205` | khung ngay |
| Tình hình học tập: gửi, hỏi, trả lời | nhắn PH, TVV; trả lời, GVCN | "Đã gửi…", đóng | `yThuc/TinhHinh.tsx:173-187` | khung ngay, Tuyến 2 hoặc 3 bước |
| Chuyển lớp 1 HV | bàn giao, nhận thông tin, báo PH | hộp 5 giây, khung "Đã chuyển" hoặc thông báo | `students/ChuyenLopPanel.tsx:284-385` | khung việc chính Chuyển lớp |
| Chuyển lớp nhiều HV | như trên, theo lớp | hộp, "giao n việc", đóng | `students/ChuyenLopPanel.tsx:613-672` | khung việc chính, hàng chọn từng việc |
| Đổi GV của lớp | bàn giao GV cũ, nhận thông tin GV mới | hộp, thông báo | `classes/TeacherAssignPanel.tsx:161`, `classes/HopLuuPhanCong.tsx:209` | khung việc chính Đổi GV |
| Đổi người xếp lịch, người chấm, người giữ Case | việc đang có, người mới | thông báo | `classes/XepLichLop.tsx:35`, `congViec/ODoiCham.tsx:37`, `cases/DoiNguoiPhuTrach.tsx:27` | không sinh việc mới: giữ, thêm "Xem việc" |
| Thêm HV, Lộ trình mới, Quay lại học | việc chính + việc con cho GV của lớp | hộp 5 giây, thông báo | `students/IntakePanel.tsx:235`, `students/PanelLoTrinhMoi.tsx:240`, `students/QuayLaiHoc.tsx:79` | khung việc chính |
| Học tiếp, kết quả Thi thật | bước tiếp, GVCN hoặc Head | hộp, thông báo | `students/PanelBuocTiep.tsx:202`, `students/hoSo/useThiThat.ts:155` | khung ngay |
| Tạm dừng, Kết thúc | báo PH, dừng việc cũ | hộp, thông báo | `students/HopTamDungKetThuc.tsx:88,128` | khung ngay khi có sinh việc |
| Chốt cuối khoá cả lớp | chuyển lớp, bước tiếp, cho nhiều HV | hộp, thông báo | `classes/CuoiKhoaLop.tsx:347-408` | một khung, hàng chọn từng việc |
| Xét kỳ vọng, đợt Báo cáo PH | việc cho GV theo đợt | thông báo | `congViec/PanelXetKyVong.tsx:69`, `classes/HopDotBaoCaoPh.tsx:74` | thông báo có "Xem việc" (nhiều lớp, việc đều nhau) |
| Tạo lớp | việc chuẩn bị lớp | sang trang lớp | `classes/ClassCreatePanel.tsx:148` | mở khung trên trang lớp |
| Duyệt thẻ | việc theo loại thẻ | thông báo | `duyet/TheYeuCau.tsx:161`, `duyet/HopChoDuyet.tsx:189,240` | khung ngay khi duyệt một thẻ; duyệt nhiều thì "Xem việc" |
| Nhập điểm ra SOS hoặc Case, xếp MT ra việc chấm | máy sinh | không hiện | máy chủ | [HỎI] 5 |

**Vì sao chưa làm được ngay:** đã có `yThuc/moBuocChung.ts` mở mọi việc theo loại và số, nhưng phần lớn đường ghi không trả việc vừa sinh (Tình hình trả số của câu tình hình, Đổi GV chỉ trả số lượng). Thiếu đúng phần đó.

**Sinh nhiều việc (đúng khung v75, lần 2, B6):** một khung; đầu khung "✓ Đã giao cho {tên}" · Hoàn tác, dưới là hàng chọn từng việc (tên việc · người). Cùng loại cho nhiều HV gộp "n HV", bấm mở ra từng HV (N409). Cùng một tuyến thì mở việc chính vì đã có Tuyến. Đóng thì đứng lại chỗ cũ.

## 3 · Kế hoạch sửa

Hai phiếu, cùng model Opus 5.6 · high (B: Sonnet 5.6 · xhigh). Không migrate. Khung v75 đã duyệt (N506).

### T1 · Người theo dõi (không đổi bố cục)

| Việc | Tệp | Phép kiểm (viết đỏ trước) |
|---|---|---|
| 1. Khung việc con thêm người của việc chính: SOS lấy từ `cha` đã nạp; Chuyển lớp, Đổi GV, việc con tay qua `khungChinh` + `theoDoiViecChinh`. Nguồn mới `viec_chinh` | `worklist/giaoViec.ts` (`dungKhoi`), `worklist/tuyenChinh.ts`, `worklist/mgmttasks.ts` | `prSosChinh`: bước SOS hiện đủ người; người đang làm không tự theo dõi mình; số dòng Đang theo dõi KHÔNG đổi (chuông thì có thêm, mục 4); không ghi `viec_theo_doi` |
| 2. Việc máy sinh chưa giao: tính người theo luật cho KHUNG, trừ người phụ trách; danh sách và chuông giữ điều kiện cũ | `giaoViec.ts:169-175`, `boTheoDoi` (:1090) dùng cùng hàm để bỏ được | `prGiaoViec`: bàn giao, bước tiếp, thi thật chưa giao có QL, GVBM, TVV; bỏ rồi không hiện lại; Hoàn tác được |
| 3. Việc con của tuyến ghi người giao vào Theo dõi (trừ khi tự nhận) | `worklist/tuyenLe.ts:120` | `prTuyenLe`: HV mới, Lộ trình mới, Quay lại có người giao; `prN287` vẫn đạt |
| 4. `giuBuoc` chỉ cắt danh sách, không cắt ô trên khung | `theoDoiMacDinh.ts:81`, `yThuc/sosCha.ts:209`, `yThuc/tuyen.ts` (`sosMacDinh`) | `prTheoDoiViec`: TVV giữ bước vẫn có tên ở việc chính, Đang theo dõi của TVV không thêm dòng |
| 5. Trả và hiện nhãn vai; người từ việc chính chỉ ghi tên, không ✕ (N496 ④: không ghi "việc chính") | `PanelViec.tsx:533`, `congViec/theoDoiViec.tsx:26`, `congViec/KhoiGiaoViec.tsx` (`NHAN_VAI`, `DongTheoDoi`) | `tsc`, ảnh 1440 sáng và tối: SOS, bàn giao, việc con HV mới |

Quyền: chỉ hiện tên, không mở thêm quyền xem. Phiếu phải có phép kiểm "người hiện ở ô nhờ việc chính không tự có quyền sửa việc con". Việc tự giao (N226 ④) không lộ người.
Tốc độ: SOS thêm 0 câu SQL; Chuyển lớp, Đổi GV thêm tối đa 1 câu, chỉ khi mở khung; đo lại `/my-work` và khung việc ở `tests/tocDoDuong.ts`.
Việc cũ: đều tính khi đọc nên 260 + 59 việc đang trống tự đủ tên. Riêng việc 3 chỉ áp việc sinh mới; 9 việc cũ hiện người qua việc chính (việc 1).

### T2 · Khung việc vừa sinh (theo khung v75)

| Việc | Tệp | Phép kiểm |
|---|---|---|
| 1. Hộp 5 giây đã có kiểu `ViecSeGiao` (việc, vai, người, hạn): thêm `loai`, `id`, `hv` thành `viecSinh[]`, đường ghi trả kèm. Không lập bảng tên việc thứ hai | `shared/domain/viecSeGiao.ts`, `worklist/giaoViec.ts` | chỉ trả việc người bấm xem được; một câu SQL cho cả lô |
| 2. Khung mở chung: một việc, một tuyến, nhiều việc; Hoàn tác dùng đường sẵn có của từng thao tác | `yThuc/moBuocChung.ts`, `congViec/PanelViec.tsx`, `ui/Toast.tsx` | đóng thì về đúng chỗ cũ; không khung lồng khung; Hoàn tác xong khung tự đóng |
| 3. Vi phạm, SOS, Tình hình học tập trả `viecSinh` | `yThuc/xuLy.ts`, `yThuc/chonBuocSos.ts:87`, `yThuc/tinhHinh.ts:96` và 6 màn ở mục 2 | mỗi đường: số việc trả về = số việc ghi; bấm gửi hai lần không ra hai khung |
| 4. Chuyển lớp, Đổi GV, Thêm HV, Lộ trình mới, Quay lại, Học tiếp, Kết thúc, Cuối khoá | `classes/lienPhongBan.ts`, `worklist/tuyenLe.ts` và các màn ở mục 2 | như trên; hộp 5 giây (N367) giữ nguyên |
| 5. Duyệt, Kỳ vọng, đợt Báo cáo PH: "Xem việc" trên thông báo | `duyet/*`, `congViec/PanelXetKyVong.tsx`, `classes/HopDotBaoCaoPh.tsx` | bấm vào đúng việc |

## 4 · [HỎI] chủ SP (kèm khuyến nghị)

**Chủ SP 26/12 (N495 ⑮): 1 và 2 theo khuyến nghị.** **N499:** 3, 4 theo khuyến nghị; 5 theo khuyến nghị (không bật khung); **6: CÓ nhận chuông**.

**Việc thêm vào T1 (N499):**
- Chuông của việc con tới cả người theo dõi việc chính, trừ người vừa làm và người đã tự bỏ theo dõi. Một sự kiện, một người chỉ nhận một tin, dù theo dõi cả hai. Người không được xem việc con thì tin mở việc chính, không mở thêm quyền. Đo số chuông trước và sau trên bản chép, ghi vào PR.
- Ai cũng tự bỏ theo dõi được ở mọi loại việc, kể cả Vận hành và người mặc định; bỏ rồi không tự vào lại, có Hoàn tác. Bỏ hộ người khác: quyền giữ như nay.
- **(N478 câu 20, rà 26/12) Việc tay gắn HV tự điền người theo dõi:** chọn HV ở ô Liên quan thì ô Theo dõi điền sẵn GVCN, GVBM, TVV của HV, Head, GĐCN chi nhánh, bỏ ra được, trừ người giao và người nhận; người dùng đã sửa ô Theo dõi thì không điền đè. Ngoại lệ: việc TVV tự tạo cho mình thì không điền. Nhiều HV: hợp của các HV. Chỗ: `PanelViecNhap.tsx:83, 123`, đường đang dựng người theo dõi mặc định `theoDoiMacDinh.ts`; người điền sẵn là dòng theo dõi thật (có Hoàn tác, tự bỏ được). Việc riêng tự giao (N226 ④) không điền, không lộ.
- **(N478 câu 21, rà 26/12; thay ghi chú A9 ở `viec-sot.md`) Tin "Có kết quả" tới cả người theo dõi mặc định:** nay `baoTheoDoi` chỉ gửi người phụ trách và dòng theo dõi đã lưu (`baoPhTvv.ts:1047`, `tinhHinh.ts:241`, `giaoViec.ts:2283`). Một sự kiện một người một tin; người vừa làm, người đã tự bỏ theo dõi thì không. Đo số tin mỗi người mỗi tháng trên bản chép, ghi vào PR (ước 25/12: khoảng 7).

1. Case, PA: hiện người theo dõi của việc chính SOS không? **Nên có**, chỉ hiện tên, không thêm dòng ở Đang theo dõi (giữ N204 ②).
2. Chấm Test, Báo cáo PH: giữ không ai theo dõi và ẩn hẳn ô trống? **Nên**, vì Head xem đủ ở trang Test và Báo cáo.
3. Việc máy sinh chưa giao (bàn giao, bước tiếp, thi thật): đã có tên trên khung, có thêm dòng ở Đang theo dõi không? **Nên không**, dễ rối danh sách.
4. Hộp chờ 5 giây trước khi giao (N367) có giữ cùng khung sau khi lưu? **Nên giữ**: hộp chặn giao nhầm, khung để sửa.
5. Việc máy sinh từ nhập điểm, xếp lịch có bật khung không? **Nên không**, GV đang nhập cả lớp; chỉ thông báo có "Xem việc".
6. Người hiện nhờ việc chính có nhận chuông của việc con không? **Nên không**, việc chính đã báo.
