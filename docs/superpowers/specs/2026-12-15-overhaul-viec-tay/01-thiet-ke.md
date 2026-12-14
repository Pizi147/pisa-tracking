# Overhaul việc tay — bản thiết kế (phần A)

**Trạng thái:** CHỦ SP DUYỆT 15/12 tối (kèm: bật chuông mọi bản lặp). Mockup `thiet-ke/v39/viec-tay.html` (#2941) chủ SP DUYỆT 15/12. Bước kế: PR máy chủ → PR giao diện.

Chủ SP brainstorm với PTA Plan ngày 15/12 tối. Lời gốc và các câu trả lời Q1–Q7 ghi ở `plan.md`
(`grep -n "OVERHAUL TẠO VIỆC TAY" plan.md`). Phần B (định dạng chữ + dán ảnh) và phần C (vi phạm → việc GVCN, Ý thức / Phối hợp, lịch sử) có bản thiết kế riêng.

## 1. Ý định

Việc tay hiện chỉ Head / QT / CX tạo được. Form tạo (`CreateTask`, `web/src/modules/worklist/MgmtTasksPage.tsx`) là giao diện riêng,
khác panel xem việc (`NganViecVanHanh`) và khác màn sửa (`SuaViec`), nên ba nơi xếp ô khác nhau và cứ thêm tính năng là lệch nhau.
Chủ SP muốn: ai cũng giao được việc; tạo, xem, sửa cùng một khung; việc lặp đủ ngày / tuần / tháng, kể cả việc con; nhân bản việc;
và bỏ các ô, thao tác thừa cho đỡ rối.

## 2. Mục tiêu · Không làm · Phản mục tiêu

**Mục tiêu**
- Mọi vai tạo và giao được việc tay (Q1).
- Tạo việc = mở **đúng panel việc**, cùng bố cục với panel việc đang có (Q4, cách 1).
- Chỉ bắt buộc **Tên · Người nhận · Hạn**; mọi ô khác tuỳ chọn (Q4).
- Lặp **hằng ngày / hằng tuần / hằng tháng**, cả việc con (Q3).
- **Nhân bản** việc; quản lý và người giao **đổi Hạng mục · Loại việc** của việc đang làm (Q3, Q6).
- Bỏ các thao tác thừa chủ SP đã duyệt (Q5, Q7, mục 6.8).

**Không làm**
- Không đụng việc máy tự sinh theo luật (Nhập điểm, Case / PA, Xử lý vi phạm, Báo PH, các tuyến…): không đổi nhóm, không nhân bản (Q6).
- Không đổi "+ Task" của GV (Case · Vi phạm / Nhắc nhở · Tình hình).
- Không làm phần ảnh trong chữ (phần B), không làm phần vi phạm (phần C).

**Phản mục tiêu** — chạy đúng nhưng vẫn coi là hỏng nếu:
- Người nhận bị chuông nhiều lần cho một lần giao (giao + từng việc con + từng tệp).
- Tạo xong phải sang màn khác mới thêm được mô tả / việc con / lặp lại.
- Việc rơi vào chỗ người nhận không thấy (sai chi nhánh, sai mục).
- Head bị ngập đề nghị lùi hạn của việc GV giao cho nhau.

## 3. Ràng buộc

- Luật repo: màn đổi bố cục cần mockup trong `thiet-ke/` được duyệt trước khi code (1440 + 375, tối, đủ trạng thái). Một màn một PR, ảnh cặp, cổng ≥ 90 % KHỚP.
- N167: vai liên quan luôn sửa / xoá được, có Hoàn tác + lịch sử; máy chủ ép quyền. N220: bình luận theo hệ việc giữ nguyên.
- N209: thông báo gọn, không lắt nhắt.
- Tốc độ + compute: ít request, ít câu; đường mới có trần ở `server/src/tests/tocDoDuong.ts`.
- Bản chép dữ liệu thật ngày 11/12 có **0 việc tay** và **0 việc "Giao GV theo lớp + kỹ năng"** (chỉ 27 việc tuyến) → bỏ ô không cần chuyển dữ liệu cũ.

## 4. Các cách đã cân nhắc

| Cách | Mô tả | Được | Mất |
|---|---|---|---|
| **1 (chủ SP chọn)** | "+ Giao việc" mở đúng panel việc ở trạng thái nháp | Một khung cho tạo / xem / sửa, không bao giờ lệch | Làm lại panel việc tay, khối lượng lớn nhất |
| 2 | Giữ form riêng, sắp ô giống panel | Ít sửa | Vẫn hai giao diện, sẽ lệch lại |
| 3 | Hộp nhỏ Tên · Người · Hạn rồi mở panel | Nhanh cho việc ngắn | Hai bước, hai chỗ nhập |

## 5. Luật mới (thay luật cũ ở phần liên quan)

| Mã đề xuất | Nội dung | Thay |
|---|---|---|
| L-VT1 | Mọi vai tạo + giao việc tay cho người có tài khoản ở chi nhánh của mình (người ở nhiều chi nhánh: mọi chi nhánh mình có vai); tự giao cho mình được | N59, N62 phần "Head, QT, CX" |
| L-VT2 | Người giao đổi hạn thẳng; người làm bấm Hạn = "Đề nghị hạn mới" → **người giao** duyệt (người giao = người làm thì đổi thẳng) | N119 ② cho việc tay (việc luật sinh giữ N119) |
| L-VT3 | Head / GĐCN thấy mọi việc giao cho người khác trong chi nhánh; việc tự giao cho mình chỉ người đó + người theo dõi thấy | — |
| L-VT4 | Bắt buộc Tên · Người nhận · Hạn; không chọn Hạng mục → Vận hành; không chọn Loại việc → Khác | N62 (form cũ) |
| L-VT5 | Lặp hằng ngày (cả T7, CN) / hằng tuần (một hay nhiều thứ) / hằng tháng (chọn ngày); việc con lặp được; lặp ≥ 2 lần/tuần chỉ giữ một bản mở | N59 (chỉ tuần / tháng) |
| L-VT6 | Nhân bản; quản lý + người giao đổi Hạng mục · Loại việc của việc đang làm; việc máy sinh không có hai thao tác này | — |

Planning thêm các luật này vào bảng `plan.md` 1.6 khi chủ SP duyệt bản thiết kế.

## 6. Thiết kế

### 6.1. Hạng mục · Loại việc

- **Hạng mục** = các mục chính thống đang có (`HANG_MUC_CV`, `shared/domain/tongQuan.ts`) + **Vận hành** (không hạng mục, như nay).
- **Loại việc** = nhóm nằm trong một hạng mục. Dùng lại bảng `task_groups` (nhóm tự đặt), thêm cột `hang_muc` (NULL = Vận hành).
  4 nhóm khởi đầu cũ thuộc Vận hành. "Khác" = không nhóm (`group_id` NULL), luôn có ở mọi hạng mục.
- Ai thêm / đổi tên / ẩn loại việc: như N59 (Head, QT, CX). Người khác chỉ chọn.
- Trên panel: một chip **"Hạng mục · Loại việc"** ngay đầu thân panel. Người có quyền bấm là đổi (6.6), người khác chỉ đọc.
- Bỏ **Trong kỳ / Dài hạn** khỏi web và API ghi (cột `task_type` giữ, ghi mặc định; không đọc ra màn).

### 6.2. Tạo việc = panel nháp

- "+ Giao việc" hiện cho mọi vai, ở trang Công việc (cạnh "+ Task" của GV) và bảng Vận hành.
- Bấm là mở **panel việc** (khung `KhungPanel` rộng như panel việc tay hiện nay) ở trạng thái **nháp**: đủ các khối như panel đã giao, cùng thứ tự,
  tất cả đều gõ / chọn được ngay. Không có gì lưu lên máy chủ cho tới khi bấm **Giao việc** ở chân panel.
- Ba ô bắt buộc nằm hàng đầu: **Tên** (ô tiêu đề panel), **Người nhận**, **Hạn**. Nút Giao việc sáng khi đủ ba ô; thiếu thì chân panel nói thiếu ô nào (mẫu `conThieu` sẵn có).
- Các khối tuỳ chọn ngay dưới: chip Hạng mục · Loại việc · Người theo dõi (người giao tự vào, như nay) · Mô tả (📎 đính tệp trên thanh định dạng) ·
  Liên quan (một ô: gõ mã lớp hoặc tên HV) · Lặp lại · Khẩn · Việc con.
- Bấm Giao việc → **một** request tạo việc + việc con + người theo dõi trong một giao dịch; tệp tải lên sau (luật tệp: lỗi tệp không làm mất việc).
  Panel chuyển sang trạng thái đã giao **ngay tại chỗ** (không đóng, không mở panel mới), toast "Đã giao việc" có Hoàn tác.
- Đóng panel nháp khi đã gõ gì → hỏi như hộp chưa lưu sẵn có (`daSua`). Bấm đúp / mạng lỗi → khoá gửi một lần mở như `CreateTask` hiện nay.
- **Chi nhánh** máy tự lấy theo người nhận: chi nhánh chung của người giao và người nhận. Nhiều chi nhánh chung → chi nhánh đầu theo thứ tự chi nhánh
  (PTA chốt, mục 8). Bỏ lựa chọn "Toàn hệ thống".

### 6.3. Việc con: dòng nhanh + Mở rộng

- Dòng nhanh (cả lúc nháp lẫn đã giao): **Mô tả việc con · Người làm · Hạn · Người theo dõi**. Người làm mặc định là người nhận việc chính;
  hạn mặc định = hạn việc chính trừ một ngày (như nay).
- Nút **Mở rộng** trên dòng → panel việc con đủ ô (Mô tả dài, tệp, Lặp lại, Khẩn, Liên quan) trong **cùng panel**, có **"‹ Quay lại việc chính"** (L16).
  Lúc nháp, phần mở rộng lưu cùng việc chính khi bấm Giao việc.
- Việc con không có chip Hạng mục · Loại việc: theo việc chính.

### 6.4. Lặp lại

- Ô Lặp lại: **Không · Hằng ngày · Hằng tuần (chọn một hay nhiều thứ, vd T2 · T4 · T6) · Hằng tháng (chọn ngày)**.
  Chọn nhiều thứ trong tuần đã có ở form cũ (`OLap`, `MgmtTasksPage.tsx`; máy chủ lưu `lap_ngay` dạng "1,3,5"), giữ nguyên.
  **Hằng ngày = Hằng tuần tích đủ 7 thứ** (PTA chốt): nút tắt, không thêm kiểu lặp mới ở máy chủ; tích đủ 7 thứ thì ô hiện "Hằng ngày".
- **Chuỗi lặp dày** = lặp từ 2 lần mỗi tuần trở lên (Hằng ngày, Hằng tuần chọn ≥ 2 thứ). **Chủ SP 15/12: chuỗi lặp dày chỉ giữ MỘT bản mở** —
  tới ngày lặp mà bản trước chưa xong / chưa dừng thì không sinh bản mới; bản cũ vẫn hiện, quá hạn thì báo quá hạn như mọi việc. Xong bản cũ → bản mới sinh ở ngày lặp kế tiếp
  (không sinh bù ngày đã qua). Nghỉ một tuần quay lại thấy 1 việc, không phải 7.
- Chuỗi thưa (Hằng tuần một thứ, Hằng tháng) sinh như nay (mỗi kỳ một bản, kể cả khi bản trước chưa xong), vì mỗi kỳ là một đầu ra riêng (vd báo cáo tháng 11 khác tháng 12) — PTA chốt.
- Việc chính lặp: hàm đêm `taoViecLap` (`server/src/worklist/mgmttasks.ts`); bản mới kèm việc con như nay. Đêm nào hàm không chạy thì lần sau chỉ sinh bản của ngày gần nhất.
- **Việc con lặp** (Q3): mỗi kỳ tạo một việc con mới dưới **cùng việc chính**, cùng luật dày / thưa ở trên. Ngừng khi việc chính xong / Dừng hẳn, khi kỳ mới vượt hạn việc chính,
  hoặc khi có người bấm Dừng lặp. Việc chính cũng lặp thì mỗi bản kỳ mới mang việc con theo, và việc con lặp tiếp trong bản đó.
- **Hạn** mỗi bản = kỳ + khoảng hạn của bản mẫu (như nay). Chuỗi dày: hạn **không quá ngày trước ngày lặp kế** (T2 · T4 · T6 hạn 3 ngày → bản T2 hạn T3) —
  nếu không, bản cũ còn trong hạn sẽ chặn bản mới và việc lặp thưa đi mà không ai biết. Panel nháp tự cắt và ghi "hạn mỗi lần: trong ngày" / "tới {thứ}".
- **Chuông: MỌI bản lặp đều báo chuông người làm** (chủ SP 15/12: "cố tình để lặp lại là để nhắc mà, thì chuông mới có tác dụng chứ"), cả chuỗi dày. Chuỗi dày chỉ một bản mở nên tối đa một chuông mỗi ngày lặp.
- Đổi lịch lặp giữa chừng (vd T2 · T4 · T6 → T3) áp từ lần sinh kế tiếp; bản đang mở giữ nguyên.

### 6.5. Nhân bản

- ⋯ › **Nhân bản** ở mọi việc tay người xem được nội dung. Bản mới chép y hệt: tên, mô tả, Hạng mục · Loại việc, người nhận, người theo dõi, hạn,
  Liên quan, tệp, việc con (cả người, hạn, theo dõi của từng việc con), lặp lại, Khẩn. **Không** chép Kết quả, bình luận, nhật ký, dấu xong / dừng.
- Bản mới mở ngay trong **cùng panel ở trạng thái nháp**, tên thêm "(bản sao)"; sửa gì cũng được rồi bấm Giao việc. Người giao của bản mới = người bấm.
- Bản mới có lặp thì là một chuỗi lặp mới, tính từ ngày giao.
- Tệp: bản mới trỏ cùng tệp đã lưu; xoá ở một việc không xoá tệp của việc kia (người làm chọn cách, mục 9).

### 6.6. Đổi Hạng mục · Loại việc (việc đang làm)

- Quản lý (Head, GĐCN, QT, CX trong phạm vi) + người giao: bấm chip → ô chọn (hạng mục rồi loại việc) → lưu ngay, toast Hoàn tác, ghi nhật ký.
- Người làm, người theo dõi: chỉ đọc. Việc con đi theo việc chính.
- Việc máy tự sinh: chip chỉ đọc, không có thao tác.

### 6.7. Quyền và ai thấy

| Thao tác | Ai |
|---|---|
| Tạo + giao | Mọi vai, người nhận trong chi nhánh mình có vai (L-VT1) |
| Sửa tên, mô tả, Liên quan, theo dõi, Khẩn, lặp lại | Người giao + quản lý (N167); người làm sửa tên / mô tả như nay |
| Đổi người nhận | Người giao + quản lý; người làm chuyển việc cho người khác như N119 ① |
| Đổi hạn | Người giao (= người tạo, mục 8) + quản lý đổi thẳng; người làm "Đề nghị hạn mới" → người giao duyệt tại panel (L-VT2) |
| Đổi Hạng mục · Loại việc | Người giao + quản lý (6.6) |
| Nhân bản | Ai xem được nội dung việc |
| Xoá (giao nhầm, chưa cập nhật) / Dừng hẳn | Như nay |
| Thấy việc | Người giao, người làm, người theo dõi; Head / GĐCN / QT / CX trong phạm vi thấy mọi việc giao cho **người khác**; việc tự giao cho mình chỉ người đó + theo dõi, không đếm vào số người khác xem (L-VT3) |

### 6.8. Bỏ (chủ SP duyệt Q5, Q7)

| Bỏ | Thay bằng |
|---|---|
| Chip Trong kỳ / Dài hạn (form, Sửa nội dung, đầu panel) | — |
| Nút "Việc chi nhánh │ Giao GV theo lớp + kỹ năng" | Bỏ hẳn lối vào "Giao GV theo lớp + kỹ năng" trên web |
| Ô Chi nhánh + "Toàn hệ thống" | Máy lấy theo người nhận (6.2) |
| Màn "Sửa nội dung" (`SuaViec`) | Bấm là sửa trên panel |
| "Thêm việc con" trong ⋯ | Nút "+ Việc con" sẵn có |
| "Thêm mô tả" trong ⋯ | Ô Mô tả luôn hiện; trống = một dòng mờ "Thêm mô tả…", bấm là gõ |
| Ba chip trạng thái trong hộp "Dừng việc" | Hộp chỉ còn ô Lý do + nút Dừng hẳn |
| Ô Tệp riêng của form | 📎 trên thanh định dạng ô Mô tả |
| Hai ô Lớp liên quan + HV liên quan | Một ô "Liên quan" |
| "Chưa giao" | Người nhận bắt buộc; chỉ đổi người, không để trống |

**Giữ:** Khẩn, Người theo dõi, Lặp lại, Hoàn tác, Xoá (giao nhầm), Dừng hẳn, bình luận N220, Tuyến việc chính, Nhật ký, Case làm căn cứ.

### 6.9. Thông báo

- Một chuông cho người nhận việc chính khi bấm Giao việc; một chuông cho mỗi người nhận việc con **khác** người nhận việc chính.
  Người theo dõi: theo luật chuông hiện có. Không chuông riêng cho từng tệp.
- Đề nghị hạn mới → chuông người giao; duyệt / từ chối → chuông người làm.

## 7. Tốc độ + compute

- Panel nháp: 0 request tới khi Giao việc (danh sách người / lớp / HV dùng ô tìm sẵn có, một câu mỗi lần gõ).
- Giao việc: **1 request** (nay 1 + số việc con) + request tệp nếu có. Nhân bản: mở nháp từ dữ liệu panel đã tải, 0 request thêm; Giao = 1 request.
- Đổi chip / sửa tại chỗ: PATCH trả chi tiết, vẽ ngay (như nay), không GET lại.
- Hàm đêm lặp: đọc giữ 1–2 câu; ghi tăng theo số việc hằng ngày. Trần câu + dòng cho `POST /mgmt-tasks` (gộp việc con) và đường nhân bản ở `tocDoDuong.ts`; đo trước / sau trong PR.

## 8. PTA tự chốt (chủ SP xem khi đọc)

- Panel nháp lưu **một lần** khi bấm Giao việc (không tạo việc ngay khi đủ ba ô) — để người nhận nhận một chuông với đủ mô tả, việc con.
- Chi nhánh khi người giao và người nhận chung nhiều chi nhánh: chi nhánh đầu theo thứ tự chi nhánh.
- Hằng ngày = Hằng tuần đủ 7 thứ; chuỗi thưa vẫn sinh mỗi kỳ; hạn chuỗi dày cắt trước ngày lặp kế. (Chuông mọi bản lặp: chủ SP 15/12 chốt.)
- Tên bản nhân bản thêm "(bản sao)".
- Loại việc dùng lại `task_groups` + cột `hang_muc`; quyền quản lý loại việc giữ như N59.

**Sau khi người rà đọc (15/12):**
- **"Người giao" = người tạo việc, cố định** (`nguoiTao`). Hiện `nguoiGiao` của N167 là "người đổi người gần nhất" (`laNguoiGiaoVh`, `mgmttasks.ts`).
  Người làm chuyển việc cho người khác (N119 ①) giữ đúng quyền N167 đang có (Khẩn, theo dõi, Hoàn tác lần chuyển của mình), nhưng KHÔNG thành người giao:
  không đổi hạn thẳng, không duyệt đề nghị hạn, không đổi Hạng mục · Loại việc. Lý do: không để người làm tự chuyển rồi tự duyệt hạn của mình.
- **Duyệt "Đề nghị hạn mới" ngay tại panel:** khối Hạn của việc có dòng "Đề nghị {ngày} · {lý do}" với Duyệt / Từ chối cho người giao,
  kèm một dòng việc "Duyệt hạn" trong Công việc của người giao (không mở hộp Chờ duyệt cho mọi vai).
  Head / QT chi nhánh cũng bấm được Duyệt / Từ chối nhưng không nhận chuông. Đây là đường lui khi người giao vắng hoặc mất vai.
- **Việc con giao tay ở mọi nơi là việc tay:** việc con dưới SOS, Ý thức / Vi phạm, Trao đổi với PH, tuyến Chuyển lớp / Đổi GV (`cha_loai`, `tuyen_loai`) dùng CÙNG
  dòng nhanh + Mở rộng, lặp, nhân bản; đề nghị hạn → người giao (người tạo việc con). Lý do: chủ SP muốn một khung đồng bộ.
  Hệ quả: PR giao diện chạm cả khối việc con của các panel đó (`MucViecCon`, `KhungViecChung`), không chỉ panel việc tay.
- **Số liệu:** việc tự giao cho mình không đếm vào số người khác xem (hồ sơ GV, "Của một GV", Tổng quan quá hạn). QT, CX thấy việc như Head / GĐCN trong phạm vi.
- **Loại việc ngoài panel:** tab Vận hành chia theo Loại việc như nay; ở hạng mục chính thống chỉ ghi nhãn Loại việc trên dòng (không ghi khi là "Khác"),
  không chia nhóm con. Ô quản lý loại việc chọn hạng mục trước. Bảng Vận hành giữ bộ lọc Nhóm hiện có (đã gồm hạng mục).
- **Người nhận việc lặp mất vai ở chi nhánh:** bản mới giao cho người giao + chuông báo. Người giao cũng mất vai thì tự Dừng lặp, ghi nhật ký.

**Chủ SP 15/12 trả lời:** chuỗi lặp dày chỉ giữ một bản mở (cách 1); Hằng tuần chọn được nhiều thứ (vd T2 · T4 · T6) — xem 6.4.

## 9. Để người làm tự quyết

- Cách chép tệp khi nhân bản (dòng `attachments` trỏ cùng blob + đếm tham chiếu, hay chép blob).
- Gỡ code `CreateTask` / `SuaViec` / đường `teacher_task` trên web theo thứ tự nào; đường máy chủ `/tasks` giữ hay bỏ (kiểm người gọi trước).
- Cách lưu kiểu lặp `ngay` và lặp của việc con (cột hiện có `lap_kieu`, `lap_goc_id`, `lap_ky`).
- Bố cục chi tiết theo mockup được duyệt.

## 10. Chia việc

1. **Mockup** `thiet-ke/` (Intent cho luồng, impeccable cho hình ảnh), 1440 + 375, tối. Trạng thái: nháp trống · nháp điền đủ + việc con nhanh ·
   việc con Mở rộng (‹ Quay lại) · đã giao (người giao) · người làm (Đề nghị hạn mới) · đổi chip Hạng mục · Loại việc · Nhân bản (nháp từ bản cũ) ·
   hộp Dừng việc chỉ Lý do · lỗi thiếu ô bắt buộc · 375.
2. **PR máy chủ:** quyền L-VT1–3 · chi nhánh theo người nhận · `task_groups.hang_muc` + migrate · lặp `ngay` + việc con lặp · tạo gộp một request ·
   nhân bản · đề nghị hạn → người giao · bỏ ghi `task_type` từ API. Câu hỏi logic nhóm Công việc / sinh việc / chuông / quyền / migrate (`docs/pta/cau-hoi-logic.md`),
   `/code-review high` + `/security-review` (quyền).
3. **PR giao diện:** panel nháp = panel việc tay; bỏ `CreateTask`, `SuaViec`; sửa tại chỗ; việc con nhanh + Mở rộng; chip đổi nhóm; Nhân bản; hộp Dừng;
   bấm thử theo vai (GV, TVV, GVCN, Head, GĐCN, QT, CX, BPXL); ảnh cặp mockup | web; bảng thao tác TRƯỚC → SAU.
