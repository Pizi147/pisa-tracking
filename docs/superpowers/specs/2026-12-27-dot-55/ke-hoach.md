# Đợt 55 · Các ý chủ SP trả lời 27/12 (N522)

> Luật: N522 ở `plan.md`. Skill: `karpathy-guidelines`, `ponytail`, `superpowers:test-driven-development`; Việc 1 đụng chữ trên màn thì thêm `thiet-ke`. Tìm theo tên hàm, số dòng có thể lệch.

| | 55a | 55b |
|---|---|---|
| Nhánh | `phong/dot-55a-tra-loi` | `phong/dot-55b-so-nghia-vu` |
| Việc | 1 đến 4 | 5 |
| Migrate | không | **có**, dọn dòng thừa |
| Quyền | **có** (Việc 3) → `/security-review` | không |
| Model · effort | Opus 5.6 · high (B: Sonnet 5.6 · xhigh) | Opus 5.6 · high (B: Sonnet 5.6 · xhigh) |
| Không chạy cùng | phiếu đụng `mywork.ts`, `dongHocVien.ts`, `BangSosLop.tsx` | 42d-1 (chung `migrate.ts`): mở sau khi 42d-1 vào main |

## 55a

### Việc 1 · "Tái diễn SOS"
- `shared/domain/soSos.ts`, `web/src/modules/yThuc/BangSosLop.tsx`. HV từng SOS, sau đó có ít nhất một MT **đủ điểm và không SOS**, rồi SOS lại: cột So với đợt trước ghi **"Tái diễn SOS"**, không so với đợt cũ, không ra Tiến bộ / Không tiến bộ / Nặng hơn. MT huỷ, Đầu vào, MT còn thiếu điểm không tính là "đã hết SOS".
- Nhãn dùng chung ở `NHAN_SO_SOS`, có bản tiếng Anh. Chỗ nào khác tự so hai đợt SOS thì cùng một hàm (grep `soDotSos`, `NHAN_SO_SOS`; Phân tích SOS có cột riêng thì chỉ báo [XM], không tự đổi số).
- Phép đỏ trước: SOS2, không SOS, SOS1 → Tái diễn SOS · SOS2, thiếu điểm, SOS1 → so như nay · SOS2, SOS1 → Tiến bộ như nay.

### Việc 2 · BPXL xem điểm: BỎ
Chủ SP 27/12 tối (N524 ⑥): giữ nguyên màn BPXL hiện nay. Không mở thêm, không thêm chặn.

### Việc 3 · Người kiêm Head và CX
- `server/src/worklist/mywork.ts` (`nhinNhuQl`, `boVaiCx`, `viecQuetCua` và `myWork` phải cùng nhánh), `web/src/modules/congViec`. Người có vai Head (hoặc GĐCN kiêm Head) và CX: Công việc › Tất cả hiện việc học thuật của GV trong chi nhánh mình làm Head, như Head thường. CX không kiêm Head: giữ như nay (luật CX 03/12).
- Số ở tab, chuông, Tổng quan, cột việc ở Hồ sơ Lớp phải khớp nhau. So trên bản chép: mọi tài khoản không kiêm hai vai thì không lệch một dòng.

### Việc 4 · Chấm bù Final khi HV đã học tiếp
- HV **đã có điểm bài sau** (bài cùng loại hoặc MT / Test của lớp kế, ngày thi muộn hơn) thì lưu điểm Final cũ chỉ ghi điểm: không sinh Case, bổ trợ, việc Trao đổi với PH. Chưa có điểm bài sau: như nay.
- Case, việc đã sinh từ trước giữ nguyên. Sửa điểm Final đã có cũng theo luật này, không đóng thứ đang mở.
- Phép đỏ trước cho cả hai ca; đếm lại trên bản chép (24 lượt chấm muộn đã ghi ở 41a).

## 55b

### Việc 5 · Sổ nghĩa vụ còn dòng của MT đã xoá
- **Gốc:** Hoàn tác Lộ trình mới xoá MT mà không xoá dòng của chúng ở sổ (`server/src/phanTich/soNghiaVu.ts`). SQLite dùng lại số thứ tự nên dòng thừa có thể gắn sang bài của HV khác. Tìm MỌI đường xoá MT, sửa ở chỗ chung.
- **Dọn:** migrate `server/src/migrate/prDot55b.ts` xoá đúng các dòng trỏ tới MT không còn. Trước khi xoá chép các dòng đó sang bảng lưu để lùi được. Chạy hai lần: lần hai không áp gì.
- Thử trên bản chép `mig.sqlite` (chép ra scratchpad, bản gốc chỉ đọc): bản 25/12 có 315 dòng, 32 HV. Bảng trước / sau của Phân tích đúng hạn, trễ theo GV; không dòng nào của MT còn sống bị mất.
- Lên bản chính cùng lần deploy kế, khi chủ SP bảo.

## 55c · Mô tả rõ việc, tên hai chữ, CX toàn hệ thống, báo PH không nâng bậc (N524)

Nhánh `phong/dot-55c-mo-ta-tvv`. Opus 5.6 · high (B: Sonnet 5.6 · xhigh). Không migrate; thấy phải migrate thì dừng và báo. Đổi luật duyệt → `/security-review`. Không chạy cùng 42e, 42c, 55a (chung `yThuc/*`, `PanelViec.tsx`).

### Việc 6 · Tên rút hai chữ khi mở panel
- `web/src/index.css` (`.ten-du`, `.ten-gon`, `.co-pn`), `DanhSachViec.tsx`, `TabTheoDoi.tsx`, `TenGon.tsx`. Đang mở panel (`.co-pn`): tên HV và người phụ trách luôn dùng `tenGon`, bỏ điều kiện ≤ 560 px / ≤ 640 px CHO TÊN. Phần rút chữ dòng dưới giữ điều kiện bề ngang như nay. Đóng panel: tên đủ. Rê chuột vẫn thấy tên đủ.
- Chỗ người phụ trách còn in thẳng tên (dòng HV đơn, dòng gộp, việc SOS, việc họp) phải đi qua `TenGon`. Đo ở 1440, 1600, 1920 (tỉ lệ màn 100 % và 125 %): không tên nào còn "…". Sửa CVM-15, CVM-16, `DESIGN.md` CV5 (ghi [XM], PTA sửa DESIGN).

### Việc 7 · Mô tả: một câu ngắn, rõ cần làm gì
Nguồn chung: `server/src/worklist/dongMacDinh.ts` (`dongMacDinh`), `moTaSosTuDong` (`yThuc/phoiHop.ts`), `moTaViPham` (`shared/domain/yThuc.ts`; `moTaDangTich` phải ra cùng câu). Không chép điểm, PA, danh sách vi phạm: đã có bên dưới. Chữ người dùng gõ vẫn thắng câu máy. Có bản Anh.

| Việc | Câu mới |
|---|---|
| Báo PH · SOS | TVV báo PH điểm MT2 của con và những gì trung tâm đang hỗ trợ. |
| Báo PH · kết quả Test | TVV báo PH kết quả MT2 của con. |
| Báo PH · nâng bậc | TVV báo PH các vi phạm của con, xử lý lần này: RP 1.2. |
| Báo PH · không nâng bậc | TVV báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.** |
| Báo PH · RP 2.1 có họp | TVV báo PH các vi phạm của con, xử lý lần này: RP 2.1, có họp với CX. BPXL xếp lịch họp. |
| Báo PH · thu hồi | TVV báo lại PH: RP 1.2 đã thu hồi. |
| Báo PH · chuyển lớp | TVV báo PH: con chuyển sang lớp B từ W2 JAN. |
| Báo PH · tình hình học tập | TVV báo PH tình hình học tập GVCN đã trả lời. |
| Việc chính SOS, dòng TVV | báo PH điểm của con và những gì đang hỗ trợ. |
| Việc chính vi phạm, dòng TVV | theo đúng cách xử lý đã chọn (nâng: báo PH, bậc nào · không nâng: báo PH, chỉ nhắc nhở, không report). |

- Tên bậc dùng hàm sẵn có. Trường nào không có thì bỏ vế đó, không để câu cụt. BPXL vẫn không thấy bậc, số vi phạm ở việc xếp lịch họp.
- Ô Mô tả ở khung việc, danh sách nhiều HV, Tuyến, chuông: cùng một câu. Ở danh sách Công việc của TVV, dòng dưới của việc không nâng bậc có chữ "Chỉ nhắc nhở".

### Việc 8 · Họp RP 2.1: CX toàn hệ thống trước
- `VAI_PHAN`, `chonNguoiLuat`, `luatMeeting`, `nguoiMeeting` (`giaoViec.ts`), `nguoiNhan.ts`. Nay `nguoiNhanTuDong('cx', cn)` chỉ lấy CX gán đúng chi nhánh, nên CX toàn hệ thống không bao giờ được giao. Họp **vi phạm**: CX gán toàn hệ thống (nhiều người thì ít việc nhất) → CX chi nhánh → GĐCN → Head. Họp SOS giữ GĐCN → CX chi nhánh → Head.
- Việc đang mở giữ người. Bước chưa sinh ở Tuyến, ô chọn người, chuông "Việc mới", Đang theo dõi khớp cùng một người. Người toàn hệ thống mở, ghi kết quả được việc ở mọi chi nhánh.

### Việc 9 · "Báo PH, không nâng bậc"
- `XacNhanXuLyPanel.tsx`, `xuLy.ts`, `trangThai.ts`. HV chưa đủ 3 vi phạm / 2 tuần: lựa chọn "Không nâng bậc VP" nay đổi thành **"Báo PH, không nâng bậc"**: lưu là TVV có việc ngay, không cần Head, lý do không bắt buộc. Đủ 3 / 2: vẫn "Không nâng bậc VP", lý do bắt buộc, gửi Head (N5, N278). Máy chủ quyết theo số vi phạm lúc lưu, không tin web.
- Kết quả lưu như lần xử lý không nâng bậc đã duyệt: bậc giữ nguyên, vào Lịch sử, có Hoàn tác, Thu hồi, Trả lại như mọi lần. Thẻ chờ Head đang có trước bản này giữ luật cũ.
- Phép đỏ trước: 1 và 2 vi phạm → không thẻ duyệt, một việc TVV · 3 vi phạm → thẻ duyệt, chưa có việc TVV · vi phạm thứ ba vừa được ghi lúc đang mở form → máy chủ báo lại, không mất chữ · Hoàn tác thu việc TVV.
- Hướng dẫn "?" của GVCN, TVV, Head sửa theo.

### Việc 10 · Hai lỗi thấy khi soi tuyến Case (27/12)
- Bước Phương án có dấu ✓ xanh trong khi PA duy nhất còn "Chưa bắt đầu" (Case đang xin không theo dõi, lớp thường, bản mẫu Case 57): chỉ ✓ khi có ít nhất một PA đã chạy hoặc đã xong. `CasePanel.tsx`.
- PA loại cũ hiện mã thô `teacher_change_request` thay tên (bản mẫu Case 16): loại không có trong `INTERVENTION_KIND_LABEL` thì hiện "Khác"; đếm trên bản chép xem dữ liệu thật có loại nào như vậy.
