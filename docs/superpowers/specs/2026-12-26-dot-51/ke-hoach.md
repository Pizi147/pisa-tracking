# Đợt 51 · Mỗi việc ghi rõ ai làm gì với ai (N509)

Một phiên, một PR: nhánh `claude/dot-51-ai-lam-gi`, cắt từ `origin/main`, không cần PR nào trước. Đợt 39a-1, 39b-1, 39g, 49a vào main cùng tối 26/12, chung nhiều tệp (`mywork.ts`, `giaoViec.ts`, `baoPhTvv.ts`, `tuyen.ts`, `cases/sos.ts`, hướng dẫn): gộp main trước khi check. Hàm dựng tên việc họp để ở `shared/` cho 39a-3 gọi lại. Opus 5.6 · high (B: Sonnet 5.6 · xhigh). Không migrate, không màn mới, không đổi bố cục.

## 1 · Luật (chủ SP 26/12)

> "để mọi thứ rõ ràng nhé: SOS: những trường hợp meeting với CX/GĐCN đều là gặp HV. RP4 / RP2.1: Meeting với CX/GĐCN (lần này ưu tiên CX) thì là gặp PH. Ghi rõ trong task cả phần mô tả lẫn task con là ai làm gì với ai nhé, rà lại và sửa lại cho kĩ"

| Buổi họp | Gặp ai | Ai gặp và ghi kết quả (thứ tự nhận việc) | Ai xếp lịch |
|---|---|---|---|
| SOS, mọi MT | **HV** | GĐCN → CX → Head (như nay) | BPXL → TVV → Head (như nay) |
| Vi phạm RP 2.1 + M (tên cũ RP4) | **PH** | **CX → GĐCN → Head** (đổi thứ tự) | như nay |

PTA tự hiểu, chủ SP chưa nói riêng: "Meeting CX/GĐCN" ngoài thang của vi phạm (`meeting_cx`) đi cùng luật vi phạm: gặp PH, ưu tiên CX. SỬA: N75 và N164 (chỉ phần họp vi phạm), N282 ("gặp HV và PH"), bảng §5.3 (MT3 SOS 3 là "HV / PH").

Không đổi: hạn, số việc, quyền xem và làm (TVV vẫn nhập hộ được), người đổi được người ghi kết quả, BPXL không thấy bậc và số vi phạm (N298 ⑤), N165 (gần ngày thi thì không họp), TVV báo PH là việc riêng, không chờ họp.

## 2 · Hiện trạng đã kiểm trên mã

- `shared/domain/sos.ts:132` hai loại `cx_meeting_student` ("HV"), `cx_meeting_family` ("HV / PH"); `DEFAULT_SOS_COORDINATION` (~335) cho MT3 SOS 3 dùng loại sau. Bản chép dữ liệu thật: 92 buổi họp SOS còn mở, 51 buổi là loại "HV / PH".
- `server/src/worklist/dongMacDinh.ts` dựng một dòng Mô tả cho việc tự giao. Câu họp (~57) ghi "với HV và PH" cho mọi vi phạm, và không câu nào nói ai làm.
- `server/src/yThuc/phoiHop.ts:620` `hopVoi` và các dòng "GVCN / TVV / CX/GĐCN" ở mô tả việc chính SOS; không có dòng BPXL.
- `server/src/worklist/giaoViec.ts`: `TEN_PHAN` (105), `coPh` (2079), `VAI_PHAN` (2511), `luatMeeting` (2518), `nguoiMeeting` (2537), `vaiMeetingXemTruoc` (2552), `chonNguoiLuat` (2562), `chotNguoiLuatMeeting` (2565), sinh phần họp vi phạm (~2200). Tất cả chỉ biết "phần", không biết họp SOS hay vi phạm.
- `server/src/yThuc/tuyen.ts:458` `buocMeeting`: tên bước trơn "Xếp lịch họp", "Kết quả họp".

## 3 · Việc

**Việc 1 · SOS chỉ gặp HV.** Mã `cx_meeting_family` giữ trong dữ liệu, không migrate; mọi chỗ hiện chữ coi nó như gặp HV.
- Việc sinh mới dùng `cx_meeting_student`: đổi bảng mặc định và quy về ở `sosCoordinationFor`, để bản cấu hình đã lưu ở Quản trị cũng ra đúng.
- "+ Thêm việc" và cấu hình Quản trị chỉ còn một lựa chọn họp. Dòng cũ vẫn đọc, sửa, bỏ, khôi phục được.
- **Bẫy:** đồng bộ bước SOS theo điểm so loại việc sẵn có với loại phải có. HV đang có dòng `cx_meeting_family` mở, đã xong hoặc đã bỏ thì KHÔNG được sinh thêm `cx_meeting_student`: so hai mã như một. Tìm mọi nơi so `kind` (`cases/sos.ts`, `yThuc/phoiHop.ts`, `chonBuocSos.ts`, `deNghiBo.ts`, lượt đổi MT ở `prN273e`).

**Việc 2 · Họp vi phạm gặp PH, ưu tiên CX.**
- `VAI_PHAN` nhận thêm họp vi phạm hay SOS; mọi hàm ở mục 2 và mọi nơi gọi truyền theo `xu_ly_id`. Để tham số bắt buộc cho `tsc` chỉ ra chỗ sót.
- Việc đang mở giữ người đang giữ (N74); chỉ việc sinh mới theo thứ tự mới. Người giữ hết vai thì về người theo thứ tự mới.
- CX đang giữ việc thì không đồng thời hiện ở Theo dõi (đã có luật cho `phu_trach_id`; kiểm cả người theo luật). Chuông "Việc mới" tới đúng CX.

**Việc 3 · Tên việc và tên bước có "với ai".** `Xếp lịch họp với HV` / `với PH`, `Kết quả họp với HV` / `với PH`: ở danh sách, đầu panel, việc con và Tuyến, chuông, Đang theo dõi, Đã hoàn thành, hồ sơ HV, thư nhắc. Một hàm dựng tên ở `shared/`, bỏ các chuỗi viết tay. Tên nhóm và bộ lọc giữ "Xếp lịch họp", "Kết quả họp". Tên người dùng tự đặt vẫn thắng (N167). Khoá gộp, khoá chuông và `xepTin` đang dò chữ "Xếp lịch họp": kiểm vẫn khớp.

**Việc 4 · Mô tả: "ai làm gì với ai, về chuyện gì".** Chủ ngữ là vai đang giữ việc; việc giao tay cho người không giữ vai đó thì dùng tên người. Tính lúc đọc, không lưu. Chữ người dùng đã gõ giữ nguyên và thắng câu máy.

| Việc | Câu Mô tả |
|---|---|
| Họp SOS · xếp lịch | BPXL xếp lịch để GĐCN/CX gặp HV về SOS sau MT2. |
| Họp SOS · kết quả | GĐCN gặp HV về SOS 3 sau MT2, ghi kết quả họp. |
| Họp vi phạm · xếp lịch | BPXL xếp lịch để CX/GĐCN gặp PH về vi phạm. (không bậc, không số vi phạm) |
| Họp vi phạm · kết quả | CX gặp PH về 3 vi phạm, xử lý RP 2.1 + M, ghi kết quả họp. |
| GVCN meeting với HV | GVCN gặp HV về SOS 3 sau MT2. |
| Trao đổi ngắn với HV | GVCN trao đổi ngắn với HV về SOS 1 sau MT2. |
| Việc phối hợp tên tự đặt | GVCN: {tên việc} về SOS 3 sau MT2. |
| Trao đổi với PH (mọi nguồn) | TVV trao đổi với PH về … (phần sau giữ như nay: SOS, vi phạm, kết quả Test, tình hình học tập, chuyển lớp, nhắc nhở, bổ sung) |
| Báo lại PH | TVV báo lại PH: xử lý … |
| Sửa vi phạm / lần xử lý bị trả lại | GV sửa vi phạm bị trả lại, gửi lại {vai người đã trả: TVV, GVCN, CX, Head}. / GVCN sửa lần xử lý bị trả lại, gửi lại {vai người đã trả} (N504). |
| Nhận thông tin | BPXL nắm thông tin chuyển lớp / đổi GV của … (vai giữ việc) |
| Bàn giao | GVCN bàn giao HV lớp A cho GVCN lớp B. / GV Reading bàn giao phần Reading lớp A cho GV lớp B. / {GV cũ} bàn giao lớp A cho {GV mới}. |
| Thi thật, bước tiếp | TVV ghi kết quả thi thật của HV. / TVV chốt bước tiếp với HV sau thi thật. |
| Chốt lộ trình, xếp lịch MT, bổ sung hồ sơ | Head chốt lộ trình lớp A. / Head xếp lịch MT1 cho lớp A (đã giao BPXL thì BPXL). / TVV bổ sung thông tin còn thiếu của HV. |

Vai ở bảng là vai mặc định: đọc luật nhận việc của từng loại trong mã rồi mới viết; bảng sai vai thì theo mã và ghi [XM].

**Việc chính**
- SOS, mô tả máy dựng, mỗi vai một dòng, chỉ dòng có việc: "**GVCN:** gặp HV về kết quả MT2." · "**TVV:** trao đổi với PH." · "**BPXL:** xếp lịch để GĐCN/CX gặp HV." · "**GĐCN/CX:** gặp HV để nắm nguyện vọng, khó khăn và thống nhất định hướng hỗ trợ, ghi kết quả họp." Không còn "GVCN: GVCN meeting…".
- Xử lý vi phạm, khi lần xử lý hoặc bậc kế có họp: thêm dưới câu nay có "**GVCN:** xử lý, gửi báo cáo." · "**TVV:** trao đổi với PH." · "**BPXL:** xếp lịch để CX/GĐCN gặp PH." · "**CX/GĐCN:** gặp PH, ghi kết quả họp." Bậc không họp: hai dòng đầu. Đọc lại câu GVCN phải làm gì ở mã trước khi chốt chữ.
- **Bẫy:** `ghiChuNguoiGo` nhận ra câu máy tự ghi để không coi là chữ người gõ, và `moTaDangTich` ở web phải ra cùng câu với `moTaViPham`. Thêm dòng ở lúc hiện, không ghi vào `discipline_measures.note`. BPXL không nhận mô tả việc chính (giữ như nay).

**Việc 5 · Rà hết chữ còn lại.** Tìm `Meeting`, `họp`, `HV / PH`, `HV và PH`, `GĐCN/CX`, `CX/GĐCN` ở `shared/`, `server/src/`, `web/src/` (trừ migrate, seed cũ): chỗ nói về buổi họp cụ thể phải đúng gặp ai và đúng thứ tự người. Đã thấy: `quyCheYThuc.ts:46` ("CX ghi kết quả" của SOS), `duyet/loaiYeuCau.ts:710`, `mywork.ts:382-390`, `giaoViec.ts:2256`, `PhoiHopSosSection.tsx:336`, `KhoiTuyen.tsx:163`, `DanhSachViec.tsx:640-712`, `metrics.ts:203, 246-249`; hướng dẫn `bpxl.ts:39-43`, `cx.ts:37-40, 131`, `ql.ts:134`, `tvv.ts:57-80, 558`; bản Anh cho mọi chữ mới. Báo cáo có bảng chỗ nào đổi gì.

## 4 · Phép kiểm (đỏ trước)

`server/src/tests/prDot51.tests.ts`:
1. MT1 đến MT5 và RF, SOS 3: việc họp mới đều gặp HV, kể cả khi bản cấu hình đã lưu còn `cx_meeting_family`.
2. HV có dòng `cx_meeting_family` ở cả ba trạng thái: đồng bộ lại điểm, đổi mức SOS, chọn bước, khôi phục đều không sinh thêm buổi họp; mọi chữ là "với HV", không còn "PH" ở việc họp.
3. RP 2.1 + M: chi nhánh có CX và GĐCN thì CX nhận; chỉ GĐCN thì GĐCN; không ai thì Head. Họp SOS vẫn GĐCN trước. Việc đang mở của GĐCN không nhảy sang CX.
4. Danh sách, panel, Tuyến và chuông của cùng một việc họp có cùng tên và cùng người giữ.
5. Một ca cho mỗi dòng bảng Mô tả ở Việc 4; giao tay cho người khác vai thì dùng tên người; mô tả người gõ giữ nguyên.
6. BPXL và Lead BPXL đọc việc họp vi phạm: không bậc, không số vi phạm ở mọi đường.
7. Số câu SQL của `/my-work`, panel, Tuyến không tăng.

Sửa phép cũ giữ luật cũ: `prC` (182, 184), `prCvM2b` CVM2b-12, `sosV3` (76, 86–91), `cauHinhCaseSos` 137, `prN170` 596, `prN273e` 98, `prN282` (thứ tự người). Chỉ đổi câu mong đợi, không bỏ phép. Băm `TD4-a` ở `tocDo.run.ts` lệch vì đổi chữ thì chụp lại sau khi gộp main, ghi lý do.

Thử trên bản chép dữ liệu (K22) PTA làm khi nhận PR: cloud không có tệp đó.
