# Prompt cho Claude — sửa lỗi và hoàn tất rà soát CRM PISA sau #2857

Bạn là kỹ sư phụ trách sửa lỗi trên repository **Pizi147/pisa-tracking**. Hãy thực hiện công việc bên dưới trên mã nguồn thực tế, không chỉ trả lời bằng kế hoạch. Giữ nguyên nghiệp vụ đã được chủ sản phẩm chốt. Đọc toàn bộ prompt trước khi sửa.

## 1. Phiên bản và mục tiêu

- Repository: https://github.com/Pizi147/pisa-tracking
- Mốc được yêu cầu rà soát: [PR #2857](https://github.com/Pizi147/pisa-tracking/pull/2857), “N187 + N190: trả lại cả lần sửa tại chỗ · quyết định bậc · Dịch Mô tả · Mô tả vi phạm gọn”.
- Commit merge được kiểm tra: `1f28d91b5d588763cc76249f8739afe7a75886c0`.
- Head riêng của PR: `0c75b261acfbb479ceace9104726b96e5335ac96`.
- Snapshot `main` đã dùng để đối chiếu: `1ee11c59f37f07834789cb2de8a5f0643022bc92`, đi sau mốc merge 25 commit. Vì vậy #2857 không còn là đầu nhánh tại lúc rà soát. Số PR không biểu thị thứ tự merge.
- Báo cáo hoàn thiện ngày 11/12/2026. Các số dòng bên dưới thuộc **commit merge #2857**, có thể dịch chuyển ở nhánh mới.

Mục tiêu: sửa các lỗi đã có bằng chứng; xác minh các rủi ro còn lại; tiếp tục kiểm tra toàn bộ website về logic, luồng công việc, dữ liệu, phân quyền, UI/UX và hiệu năng. Sửa trên nhánh hiện hành phù hợp, không đưa các thay đổi sau #2857 quay về phiên bản cũ. Trước mỗi sửa đổi, xác nhận lỗi còn tồn tại trên SHA đang làm; nếu đã sửa thì chỉ rõ commit và kiểm tra hồi quy tương ứng.

Đây là **báo cáo rà soát mã nguồn + kiểm tra tự động + tái hiện chọn lọc**, không phải chứng nhận đã thao tác trực quan mọi màn hình hoặc kiểm toán bảo mật đầy đủ. Không dùng số lượng test pass để kết luận website không còn lỗi.

## 2. Bằng chứng kiểm tra đã có

| Hạng mục | Kết quả thực tế | Giới hạn |
|---|---|---|
| `npm run check` trên mốc #2857 | Log tổng: **6.955 kiểm tra đều đạt**; nhóm tốc độ báo **93 kiểm tra đều đạt** | Không cộng hai con số thành một tổng mới; đây là các phần được log riêng |
| TypeScript và kiểm tra tĩnh trong `check` | Qua các bước kiểm tra web, API bundle, hook, band, tên HV, câu chữ, CSS, hộp neo; esbuild 0 cảnh báo, API bundle 6,18 MB | Kích thước bundle không tự chứng minh tốc độ thực tế |
| `npm run build` | Thành công, exit code 0; Vite hoàn tất | Có cảnh báo chunk lớn hơn 500 kB; chưa đo tải thực tế |
| SQLD/Hrana | **Bị bỏ qua** vì môi trường không có `sqld` | Chưa kiểm chứng đường kết nối Turso/Hrana thật |
| HTTP smoke trên DB demo riêng | 200 mẫu đường GET × 3 principal = **600 request**: 301×200, 193×403, 84×400, 22×404; **0 lỗi 5xx** | Dùng ID mẫu, không phải mọi record/mọi vai trò; 400/403/404 chưa được chứng minh đều đúng nghiệp vụ; không phủ toàn bộ đường ghi |
| Trả lại cả lần xử lý | Dùng component `PanelTraLai` thật với React test renderer, mock API/hook phụ trợ và response trì hoãn | Tái hiện hành vi state/handler; không phải E2E trình duyệt hoặc kiểm tra CSS |
| Sửa vi phạm; nhập học viên | Gọi service thật trên bản sao SQLite demo, đọc lại dữ liệu | Không ghi production; không đo tải production |
| Chuyển phiên | Gọi hàm `phienSauKhiTai` thật với hai principal khác nhau | Chưa hoàn tất E2E hai tab |
| Giao diện trực quan | Chưa hoàn tất | Chromium thiếu binary; tải browser bị chặn; browser truy cập app local thất bại. Chưa có ảnh desktop/mobile, đo contrast hay kiểm tra bàn phím toàn site |

Các lỗi A01–A05 được tái hiện có kiểm soát. A06 có bằng chứng trực tiếp từ mã, chưa chạy browser. A07–A08 là rủi ro cần xác minh thêm trước khi kết luận phạm vi ảnh hưởng.

Đối chiếu snapshot `main` nêu trên: `PanelTraLai` chỉ thêm bình luận/đổi phần nhật ký; `IntakePanel` đổi gợi ý Overall; `classes/intake.ts` đổi xử lý điểm đầu vào. Các đoạn gây A01–A06 bên dưới chưa thay đổi trong snapshot này. `violations.ts`, `luuChac.ts`, `session.tsx`, `dayTin.ts` cũng không có diff trong phép đối chiếu các file này. Đây không phải khẳng định về một `main` mới hơn chưa được đọc.

## 3. Danh sách ưu tiên

P1 = có thể mất nội dung hoặc trả kết quả thành công sai, nên sửa trước. P2 = sai trạng thái/hiển thị hoặc suy giảm luồng thao tác. Không có kết luận P0 trong đợt này.

| ID | Ưu tiên | Vấn đề | Bằng chứng |
|---|---|---|---|
| A01 | P1 | Nháp sửa cả lần bị bỏ qua khi chi tiết chưa tải, yêu cầu vẫn đóng | Component + service |
| A02 | P1 | Chữ gõ thêm trong lúc gửi bị xoá dù chưa lưu | Component với response trì hoãn |
| A03 | P2 | Lưu một phần thành công nhưng UI quay về nội dung cũ | Component, bước thứ hai lỗi |
| A04 | P1 | Form cũ ghi đè sửa đổi của người/tab khác | Service thật + DB |
| A05 | P1 | Thử lại nhập học viên bằng payload mới nhưng khoá cũ, nhận kết quả lô cũ | Service thật + phân tích UI |
| A06 | P2 | Kết quả preview nhập học viên cũ ghi đè preview mới | Đọc mã, cần test thứ tự response |
| A07 | Cần xác minh, ưu tiên cao | Phiên đổi principal khi chưa `hetPhien` không đi qua nhánh reset | Hàm thật + đọc SessionProvider; chưa E2E |
| A08 | Cần xác minh | Tắt push có thể hiện đã tắt khi cả hai cách huỷ đều lỗi | Đọc mã; chưa browser/push thật |

## 4. Các lỗi cần sửa

### A01 — Gửi lại khi chi tiết cả lần chưa có làm mất nháp

**Nguồn:** [PanelTraLai.tsx](https://github.com/Pizi147/pisa-tracking/blob/1f28d91b5d588763cc76249f8739afe7a75886c0/web/src/modules/congViec/PanelTraLai.tsx#L100), khoảng dòng 100–149, 116, 176–181. Service liên quan: `server/src/yThuc/traLai.ts`, `guiLaiTraLai`, khoảng dòng 389–401.

**Tái hiện:**

1. Mở yêu cầu trả lại **cả lần xử lý**, có nháp `sua-vi-pham` đã khôi phục từ lần nhập trước.
2. Dữ liệu yêu cầu `d` đã có; dữ liệu lần xử lý `lan` vẫn `null` do chờ tải hoặc tải lỗi.
3. Bấm “Gửi lại”. Nút hiện không bị khoá theo trạng thái tải `lan`.
4. `suaLan` trở thành false; code rơi xuống nhánh `c === 'sua'`, gửi `{sua: undefined}` — JSON thực tế không chứa sửa đổi.
5. Service chấp nhận gửi lại không sửa; `sau()` gọi `xoaNhap()`, nháp bị xoá.

**Kết quả quan sát:** Nháp có tên “Bản nháp đã khôi phục”, nhưng request duy nhất là `POST /y-thuc/tra-lai/2/gui-lai` với `{}`; cờ xoá nháp được gọi. Service riêng xác nhận yêu cầu từ `mo` sang `xong`, `ket_qua = da_sua` khi gửi body rỗng.

**Điểm quan trọng:** Gửi lại không thay đổi là hành vi được phép của sản phẩm. Lỗi là **bỏ qua nội dung nháp khi thiếu dữ liệu nền**, không phải bản thân API cho gửi không sửa.

**Yêu cầu sửa:** Với chế độ sửa cả lần, phải chờ dữ liệu nền hợp lệ; kiểm tra cả trong handler lẫn trạng thái nút. Hiển thị lỗi tải và “Thử lại” rõ ràng; giữ nháp. Chặn chuyển nhầm sang nhánh sửa vi phạm đơn. Khi chi tiết đã tải đầy đủ và thực sự không có thay đổi, vẫn cho gửi lại như nghiệp vụ hiện hành.

**Nghiệm thu:** Chi tiết chậm/lỗi + nháp có nội dung ⇒ không gửi mutation, không xoá nháp; tải thành công ⇒ đúng payload. Kiểm tra cả nháp vi phạm, ghi chú, lựa chọn vi phạm và tệp bị bỏ. Không chặn nhầm “Giữ nguyên” hoặc “Thu hồi” nếu các nhánh đó đã có đủ điều kiện riêng.

### A02 — Gõ trong lúc đang lưu làm mất bản mới

**Nguồn:** [PanelTraLai.tsx](https://github.com/Pizi147/pisa-tracking/blob/1f28d91b5d588763cc76249f8739afe7a75886c0/web/src/modules/congViec/PanelTraLai.tsx#L122), vòng PATCH dòng 129–131, `sau()` dòng 116 và component `KhoiSuaVp` ở cuối file.

**Tái hiện:** Có bản sửa A → bấm Gửi lại → giữ request PATCH chưa trả về → người dùng tiếp tục nhập bản B ở ô sửa → cho request A thành công.

**Kết quả quan sát:** API chỉ nhận A; state nháp sau đó là `{}` và `xoaNhap()` được gọi. B chưa được gửi. Nguyên nhân: callback sau `await` xoá khoá nháp vô điều kiện; ô editor vẫn cho nhập trong lúc gửi. Đợt kiểm tra mô phỏng thao tác này qua setter của state; cần bổ sung test browser gõ trực tiếp để xác nhận UI đầy đủ.

**Yêu cầu sửa:** Chọn cách phù hợp hệ thống: khoá đồng bộ tất cả trường có thể thay đổi trong lúc gửi, hoặc lưu theo phiên bản và giữ/xếp lượt nội dung mới. Không chỉ disable nút chính. Với rich text, portal hoặc control tùy biến, phải kiểm tra thực sự không nhập được nếu chọn khoá. Không xoá nháp mới hơn snapshot đã được máy chủ xác nhận.

**Nghiệm thu:** Deferred PATCH + thao tác nhập tiếp ⇒ hoặc trường đã khoá và B không được nhập, hoặc B còn nguyên để lưu tiếp; không bao giờ báo hoàn tất rồi làm mất B. Bao gồm keyboard, paste, lựa chọn môn, ghi chú và chuyển phương án xử lý.

### A03 — Một phần đã lưu nhưng UI hiển thị bản cũ

**Nguồn:** Cùng vòng PATCH trong `PanelTraLai.tsx` dòng 129–131; nguồn hiển thị `lan.viPham` và nháp `suaVp`.

**Tái hiện:** Sửa vi phạm 1 và 2; PATCH số 1 thành công; PATCH số 2 lỗi. Người dùng ở lại panel.

**Kết quả quan sát:** Nháp số 1 bị xoá, dữ liệu nền `lan` chưa cập nhật. Ô sửa số 1 hiện “Tên gốc 1”, trong khi request đã lưu “Đã lưu số 1”. Nháp số 2 vẫn còn. Không có bước cập nhật bản nền theo response thành công trước khi vòng lặp tiếp tục.

**Tác động:** Người dùng không biết phần nào đã lưu, có thể sửa tiếp từ bản hiển thị cũ và ghi đè nội dung vừa lưu. Không coi việc lưu từng phần tự thân là lỗi: thiết kế hiện tại cố ý tránh gửi lại các phần đã thành công.

**Yêu cầu sửa:** Sau từng PATCH thành công, cập nhật bản nền/cache từ dữ liệu chuẩn server trả về hoặc cơ chế tương đương; chỉ xoá đúng nháp được xác nhận. Giữ nguyên phần lỗi/chưa gửi; cho biết phần đã lưu và phần cần thử lại. Nếu refetch, merge an toàn, không đè nháp còn lại. Phối hợp với A02 và kiểm tra phiên bản A04.

**Nghiệm thu:** Cho bước 2 lỗi ⇒ dòng 1 hiện bản mới, dòng 2 giữ nháp, yêu cầu trả lại chưa bị đóng do chưa hoàn thành; retry không gửi lại dòng 1 nếu nó không có thay đổi mới. Kiểm tra thêm trường hợp các PATCH xong nhưng bước cập nhật lần/gửi lại cuối cùng lỗi.

### A04 — Sửa vi phạm thiếu kiểm tra phiên bản, mất cập nhật của người khác

**Nguồn:** [violations.ts](https://github.com/Pizi147/pisa-tracking/blob/1f28d91b5d588763cc76249f8739afe7a75886c0/server/src/yThuc/violations.ts#L469), `editViolation`, dòng 469–523. Form trong `PanelTraLai` gửi cả `ten` và `description`.

**Tái hiện:** Hai editor đọc cùng bản cũ. Editor A đổi mô tả, lưu thành công. Editor B đổi tên trên bản cũ và gửi cả mô tả cũ. Service không yêu cầu phiên bản, SQL UPDATE chỉ điều kiện `id`.

**Kết quả trên DB demo:** Mô tả A = “Teacher A new description”; sau khi B lưu form cũ, mô tả trở lại chuỗi rỗng ban đầu. Service test dùng một principal đủ quyền với hai snapshot để cô lập lỗi mất cập nhật; không phải bằng chứng hai người đã gặp lỗi trên production.

**Yêu cầu sửa:** Thực hiện optimistic concurrency phù hợp quy ước dự án. Dùng revision/giá trị phiên bản ổn định; so sánh và cập nhật nguyên tử trong transaction. Chỉ kiểm tra phiên bản ở frontend hoặc đọc phiên bản ngoài transaction là chưa đủ. Nếu dùng timestamp, kiểm tra độ phân giải và khả năng hai lần cập nhật cùng thời điểm. Khi conflict, trả lỗi rõ (ví dụ HTTP 409), giữ nháp và cho xem bản mới trước khi thử lại; không tự ghi đè âm thầm.

Áp dụng đầy đủ cho các điểm gọi cùng thao tác, gồm sửa vi phạm đơn, sửa trong cả lần trả lại và nhánh `gui-lai` có nội dung sửa. Không bỏ qua version ở một đường ghi để vô hiệu hoá bảo vệ. Chỉ gửi trường đổi có thể giảm rủi ro nhưng không thay thế kiểm soát conflict nếu cùng trường bị sửa.

**Nghiệm thu:** A rồi B stale ⇒ B bị báo conflict và mô tả A còn nguyên; B tải/reconcile bản mới rồi lưu ⇒ thành công. Conflict không tạo history/audit/notification giả. Kiểm tra quyền và trường hợp vi phạm đã bị xoá/thay đổi trạng thái trong lúc panel mở.

### A05 — Retry nhập học viên dùng cùng khoá cho dữ liệu khác

**Nguồn:** [IntakePanel.tsx](https://github.com/Pizi147/pisa-tracking/blob/1f28d91b5d588763cc76249f8739afe7a75886c0/web/src/modules/students/IntakePanel.tsx#L174), dòng 174–207; [classes/intake.ts](https://github.com/Pizi147/pisa-tracking/blob/1f28d91b5d588763cc76249f8739afe7a75886c0/server/src/classes/intake.ts#L569), đoạn trả kết quả theo idempotency key, kể cả kiểm tra lại trong transaction.

**Tái hiện:**

1. Gửi lô A, server đã commit nhưng client không nhận được response (mất mạng/timeout).
2. Client giữ key cũ sau catch. Người dùng sửa/thay dòng thành B.
3. Bấm thử lại: payload B được gửi với key A.
4. Server tìm thấy key, trả kết quả A mà không kiểm tra fingerprint payload.
5. UI dùng `hangDaThem` của A để loại các đối tượng dòng thuộc lần gửi B và báo thành công.

**Kết quả service thật:** Lần đầu thêm “Audit Student Alpha”, `added: 1`, `hangDaThem: [1]`. Cùng key nhưng đổi thành “Audit Student Beta” vẫn trả `added: 1`, `[1]`; truy vấn DB chỉ có Alpha. Phần UI xoá dòng B được xác định bằng luồng `gui.filter(...)` dòng 186–187; chưa chạy đầy đủ scenario timeout trong browser.

**Yêu cầu sửa:** Một operation key phải gắn với một snapshot payload bất biến; server lưu/so fingerprint canonical đủ các trường ảnh hưởng kết quả. Retry đúng operation trả đúng kết quả cũ; cùng key nhưng payload khác trả conflict rõ ràng, không giả vờ xử lý lô mới. UI cần phân biệt “chưa biết kết quả lô trước” và “lô mới”, đối soát các dòng thành công theo snapshot/định danh ổn định, không xoá bản hiện tại chỉ dựa vào số thứ tự lô khác.

**Không sửa bằng cách tạo key mới sau mọi lỗi mạng:** Lô cũ có thể đã commit, cách đó gây nhập trùng. Cân nhắc tương thích các idempotency record đã tồn tại khi bổ sung fingerprint.

**Nghiệm thu:** Mất response sau commit + retry nguyên payload ⇒ không nhân đôi; đổi tên/email, đảo thứ tự, thêm/xoá dòng hoặc đổi môn trong thời gian chưa xác nhận ⇒ không trả thành công sai và không mất dòng. Test thêm hai request cùng key chạy đồng thời và lô thành công một phần.

### A06 — Preview nhập học viên có race condition

**Nguồn:** [IntakePanel.tsx](https://github.com/Pizi147/pisa-tracking/blob/1f28d91b5d588763cc76249f8739afe7a75886c0/web/src/modules/students/IntakePanel.tsx#L152), `runPreview` dòng 152–166.

**Bằng chứng mã:** Sau `await api.post('/intake/preview', ...)`, callback luôn gọi `setPreview`, `setTvv`, `setMonCfg`. Cleanup debounce chỉ huỷ timer, không vô hiệu hoá request đã chạy. `doiLuoi` xoá preview nhưng response cũ vẫn có thể ghi nó lại.

**Scenario cần đưa vào regression test:** Request A với lưới/lớp cũ bị chậm; người dùng đổi dữ liệu và request B chạy; B trả trước, A trả sau. Preview/cảnh báo/TVV/cấu hình môn cuối cùng có thể thuộc A trong khi lưới đang là B.

**Giới hạn kết luận:** Server commit có preview/validation riêng, nên chưa có bằng chứng vượt quyền hoặc ghi dữ liệu trái phép từ lỗi này. Vấn đề đã thấy là UI dùng kết quả không còn khớp dữ liệu đang hiển thị.

**Yêu cầu sửa:** Dùng request generation hoặc request fingerprint, vô hiệu hoá ngay khi đầu vào đổi, không chỉ khi request kế tiếp bắt đầu. Kiểm tra generation trước mọi state update và trước toast lỗi; huỷ khi unmount. Tham khảo `taoLuot()` và cách dùng trong `SuaCaLopPanel`, nhưng bảo đảm cả khoảng 400 ms debounce không nhận lại kết quả cũ. Abort request nếu transport hỗ trợ; dù abort vẫn cần bảo vệ state.

**Nghiệm thu:** B trả trước A; sửa dữ liệu trong debounce; chuyển lớp; đổi tuần; đóng panel khi request còn chạy. Chỉ kết quả tương ứng snapshot hiện tại được hiển thị; không có toast lỗi từ request đã lỗi thời.

## 5. Rủi ro cần xác minh trước khi triển khai bản sửa

### A07 — Thay đổi principal ở tab khác chưa được xử lý đầy đủ

**Nguồn:** [luuChac.ts](https://github.com/Pizi147/pisa-tracking/blob/1f28d91b5d588763cc76249f8739afe7a75886c0/web/src/lib/luuChac.ts#L108), `phienSauKhiTai`; `web/src/lib/session.tsx` dòng 115–123; cache trong `web/src/lib/api.ts`.

Hàm chỉ trả `'doi-nguoi'` khi `cu.hetPhien` đã true. Kiểm tra hàm thật: phiên đang authenticated user 7 → authenticated user 23 trả thẳng phiên 23; cùng thay đổi nhưng phiên cũ có `hetPhien: true` thì trả `'doi-nguoi'`. `reload` chỉ reload trang ở nhánh `'doi-nguoi'`, và chỉ `invalidateAll()` khi quay lại từ hết phiên.

**Cần tái hiện:** Tab A đang mở form của người X; tab B đổi sang Y trên cùng cookie; tab A nhận session mới khi reload. Kiểm tra component state, API cache, nháp, header tài khoản và request ghi tiếp theo. Đường switchAccount trong cùng tab có xử lý cache riêng, không dùng nó để kết luận scenario hai tab đã an toàn.

**Chưa được chứng minh:** Chưa tái hiện đọc trái quyền hoặc thao tác nhầm dưới tài khoản khác trong browser; không gọi đây là lỗ hổng khai thác đã xác nhận.

Nếu xác nhận, coi thay đổi authenticated principal/góc nhìn là ranh giới phiên độc lập với `hetPhien`: reset/unmount/cancel dữ liệu cũ và response đang bay; nháp vẫn gắn đúng chủ. Đồng bộ thay đổi phiên giữa tab theo cách phù hợp. Giữ nguyên trải nghiệm phục hồi nháp khi hết phiên rồi đăng nhập lại đúng người.

**Test tối thiểu:** cùng người đăng nhập lại; người khác; đổi góc nhìn; hai tab; response của X về muộn sau khi đã sang Y. Không để cache hoặc nháp của X hiển thị/lưu dưới Y.

### A08 — UI có thể báo tắt push dù huỷ thất bại

**Nguồn:** [dayTin.ts](https://github.com/Pizi147/pisa-tracking/blob/1f28d91b5d588763cc76249f8739afe7a75886c0/web/src/lib/dayTin.ts#L82), `tatDay` dòng 83–90, `boDayKhiDangXuat` dòng 94–100.

`tatDay` nuốt lỗi `/push/huy`, bỏ qua kết quả false/reject của `unsubscribe`, rồi luôn chuyển về `chua`. `boDayKhiDangXuat` chỉ unsubscribe tại máy và cũng bỏ qua lỗi. Nếu cả server revoke và browser unsubscribe đều thất bại, chưa có căn cứ để hiển thị “đã tắt”.

**Cần xác minh bằng mock lỗi và browser:** API reject + unsubscribe false/reject; thiếu registration; đổi tài khoản; đăng xuất khi offline; tình trạng subscription ở server và client. Chưa kiểm chứng việc notification thực sự tiếp tục tới máy hoặc chứa thông tin nhạy cảm.

Nếu xác nhận, hiển thị trạng thái lỗi/thử lại trung thực, không xoá dấu vết cần retry quá sớm. Đánh giá cách revoke endpoint ở server khi logout phù hợp thiết kế, không chặn người dùng đăng xuất chỉ vì push lỗi. Không hứa thu hồi được notification đã gửi hoặc đang xếp hàng ở dịch vụ bên ngoài.

## 6. Hoàn tất rà soát toàn website — ma trận cần chạy

Phần này là **công việc còn phải thực hiện**, không phải danh sách lỗi đã xác nhận. Đợt kiểm tra trước đã đọc các luồng trọng yếu và chạy suite chung, chưa duyệt từng màn hình/từng role trực quan. Lập bảng coverage thực tế theo route, vai trò và thao tác; đánh dấu `Đạt / Lỗi / Bị chặn / Chưa kiểm tra`, không ghi “Đạt” nếu mới đọc mã.

| Khu vực | Nội dung cần kiểm tra trực tiếp |
|---|---|
| Đăng nhập, phiên, góc nhìn, profile | Hết phiên đang nhập; đổi người/role/phạm vi; nhiều tab; mất mạng; nháp; push; deep link ngoài quyền |
| Trang tổng quan, điều hướng | Số đếm và danh sách nguồn thống nhất; filter; Back/Forward; link cũ; route không tồn tại; loading/empty/error/retry |
| Học viên, lớp, nhập lô | Thêm/sửa/chuyển lớp/lưu trữ/khôi phục; trùng hồ sơ; lô lỗi một phần; ngày bắt đầu; môn; quyền lớp/chi nhánh; các ca A05–A06 |
| Hồ sơ học viên và lịch sử | Dữ liệu liên tab; lưu nháp/rời trang; lịch sử đúng tác nhân; thống nhất điểm/target/lộ trình; hồ sơ bị xoá trong lúc đang mở |
| Test, MT, FT, lớp thường, chấm L/R/W/S | Số bài/điểm/band/overall; thiếu điểm so với 0; sửa đề/đổi người chấm; nhập đồng thời; retry; thay cấu hình; kiểm tra quy tắc mới sau #2857, không áp quy tắc cũ để tạo lỗi giả |
| Case, SOS và kế hoạch học | Điều kiện phát sinh/đóng/mở lại; người phụ trách; hạn; ngưỡng; học viên chuyển lớp; tính nhất quán với điểm và công việc |
| Ý thức, vi phạm, lần xử lý | Chuỗi/bậc; nhắc nhở so với vi phạm; sửa/xoá/thu hồi/khôi phục; nhiều vi phạm một lần; tệp; A01–A04; trạng thái lịch sử sau thao tác |
| Công việc, trả lại, duyệt, trao đổi PH | Người làm/người giao/theo dõi; hạn mới; giữ nguyên/gửi lại/thu hồi; hoàn tác; việc con; bình luận; tin báo; không tạo bản trùng khi retry |
| Tutor, giáo viên, lịch/buổi học | Phân công; đổi/hủy buổi; học viên có/không có quyền; điểm danh; số liệu giữa danh sách và hồ sơ; ngày/giờ VN |
| Phân tích, báo cáo, xuất file | Bộ lọc thời gian/chi nhánh; mẫu số; empty; phân trang và tổng; nội dung file so với UI; Unicode, định dạng ngày/điểm; dữ liệu ngoài quyền không lọt vào export |
| Quản trị, danh mục, thùng rác | Thay đổi quyền có hiệu lực; danh mục bị ẩn/xoá lúc form mở; khôi phục liên kết; xung đột cập nhật; tác vụ lô và rollback đúng phạm vi |
| Hạ tầng dùng chung | API phân quyền từng đối tượng; input validation; upload/download; cache; request lỗi thời; rate limit; thông báo; retry; audit log |

Với mỗi vai trò cấu hình thực tế (Admin/Head/GV/GVCN/TVV/CX/BPXL và vai khác nếu có), chọn tối thiểu một tài khoản demo đúng phạm vi và một đối tượng ngoài phạm vi. Không suy từ kết quả admin sang mọi role. Không tạo tài khoản production, gửi tin người thật, hoặc sửa dữ liệu thật để thử.

### UI/UX và khả năng tiếp cận

- Kiểm tra desktop khoảng 1440 px và màn hẹp khoảng 375 px; zoom 200%; sidebar, bảng rộng, panel, menu, tooltip, modal lồng nhau, sticky footer. Điều chỉnh theo thiết bị được sản phẩm hỗ trợ; không tự mở dự án redesign mobile.
- Tab/Shift+Tab, Enter/Escape, focus ban đầu, trả focus khi đóng, không lọt focus xuống nền; accessible name của icon button và nhãn input.
- Không chỉ dùng màu để báo lỗi/trạng thái; lỗi gắn đúng trường; người dùng tới được trường lỗi; contrast và nội dung thông báo phù hợp.
- Trạng thái chưa tải, không có dữ liệu, không có quyền, tải lỗi, lưu lỗi, lưu một phần phải phân biệt; đừng hiện số 0 như dữ liệu thật khi chưa tải xong.
- Bấm đôi, mạng chậm/offline, rời trang đang lưu, quay lại nháp, danh mục đổi khi form mở. Kiểm tra toast thành công phản ánh đúng phần server đã nhận.
- Chụp ảnh trước/sau cho lỗi trực quan thực sự tìm thấy. Không ghi lỗi spacing, contrast, breakpoint nếu chưa quan sát/đo được. Không thay toàn bộ màu/layout chỉ vì sở thích.

### Điểm cần đo hiệu năng từ bản build

Build có cảnh báo chunk >500 kB sau minify: gói `en` khoảng 1.131,98 kB (gzip 379,57 kB), `fontkit.es` khoảng 579,00 kB (gzip 329,75 kB). Đây là kích thước artifact, chưa biết chúng tải ở route nào/được lazy-load thế nào, nên **không coi là lỗi hiệu năng đã xác nhận**. Kiểm tra network waterfall, initial load, parse/execute và cache của các route thực tế trước khi đổi chunking. Chỉ tách hoặc trì hoãn tải nếu có số đo cho thấy lợi ích; không tăng giới hạn cảnh báo để coi là đã sửa.

### Dữ liệu và bảo mật

- Kiểm tra quyền server của từng ID trong route/payload, đặc biệt tệp, export, thao tác hàng loạt, việc được giao khác quyền xem hồ sơ. UI ẩn nút không thay cho kiểm tra quyền.
- Kiểm tra transaction và retry cho đường ghi nhiều bước; yêu cầu thao tác có thể lặp không tạo thông báo/history/record trùng.
- Kiểm tra encode/sanitize ở nơi render nội dung người dùng, URL download, file type/size; chỉ báo cáo khi có source hoặc tái hiện cụ thể.
- Với bậc/lịch sử xử lý, đối chiếu yêu cầu “bậc tại thời điểm đó” với cách tính từ trạng thái hiện tại. Nếu quy tắc chưa rõ, ghi câu hỏi nghiệp vụ, không tự đổi semantics lịch sử.
- Chạy đường Turso/Hrana trong môi trường test phù hợp nếu có; ghi rõ phần bị skip. Không sử dụng DB production để thay thế kiểm tra còn thiếu.

## 7. Quy tắc triển khai

1. Đọc `AGENTS.md` nếu có, `CLAUDE.md`, `PRODUCT.md`, trạng thái/tài liệu PTA và các yêu cầu liên quan đang có trong repo. Tuân thủ workflow/skill của repo nếu khả dụng. Đọc tài liệu sau #2857 trước khi sửa điểm đầu vào, lộ trình, mô tả hay trao đổi PH.
2. Chụp SHA đầu vào; kiểm tra working tree; không ghi đè thay đổi của người khác. Không giả định các script/log của lần audit này có sẵn ở máy bạn — dựng test từ các bước tái hiện trong prompt.
3. Tạo test hồi quy thất bại cho A01–A06 trên nhánh đang làm, hoặc chứng minh lỗi đã hết. Với A07–A08, tái hiện trước khi coi là bug đã xác nhận. Test hành vi và dữ liệu, không chỉ assert source chứa một chuỗi.
4. Chia thay đổi thành nhóm nhỏ: tính toàn vẹn nháp/trả lại; concurrency vi phạm; intake retry/preview; phiên/push nếu đã xác nhận. Mỗi nhóm phải có mô tả nguyên nhân, sửa đổi và kiểm tra đi kèm.
5. Ưu tiên dùng cơ chế chung sẵn có (`taoLuot`, cache invalidation, trạng thái lưu, version check) nhưng xác minh nó đáp ứng scenario. Tránh thêm dependency nếu không cần.
6. Giữ nghiệp vụ gửi lại không sửa, quyền theo việc, lưu từng phần có retry, hoàn tác và lịch sử đúng ý nghĩa. Không tự ép toàn bộ luồng hiện tại vào transaction mới nếu làm thay đổi semantics; nêu tradeoff khi cần.
7. Sau test mục tiêu, chạy kiểm tra bắt buộc của repo, typecheck/build và kiểm tra hiệu năng phù hợp. Đo request/SQL ở luồng thay đổi trước/sau; không thêm refetch toàn trang vô điều kiện chỉ để che cache lỗi.
8. Không triển khai, merge, chạy migration trên production, reset dữ liệu thật hoặc gửi thông báo ra ngoài. Nếu cần schema migration, chuẩn bị migration và kiểm tra trên DB test, báo ảnh hưởng tương thích. Không coi prompt này là cho phép tác động production.
9. Nếu môi trường không chạy được browser/backend cần thiết, ghi chính xác điểm bị chặn và bước tái hiện còn lại. Không tự chuyển “chưa kiểm tra” thành “không có lỗi”.

## 8. Kết quả Claude phải trả

- SHA đầu vào và SHA sau sửa; các file đã thay đổi.
- Bảng A01–A08: còn lỗi/đã sửa trước đó/đã sửa trong đợt này/chưa xác nhận/bị chặn; kèm test và bằng chứng.
- Những lỗi mới tìm được trong ma trận toàn website: mức độ, route/role, điều kiện, tái hiện, expected/actual, source, hướng sửa và regression test.
- Tóm tắt thay đổi theo tác động người dùng; nêu nguy cơ tương thích và migration nếu có.
- Kết quả lệnh kiểm tra thật, không ghi lệnh dự định chạy như đã chạy. Liệt kê phần skip và giới hạn coverage.
- Ảnh trước/sau nếu có thay đổi UI; checklist bàn phím/màn hẹp cho component sửa.
- Danh sách việc còn lại và lý do; không tuyên bố “đã kiểm tra toàn bộ website, không còn lỗi” khi chưa có coverage tương ứng.

Bắt đầu bằng việc xác định đúng phiên bản và dựng regression test cho lỗi mất nháp A01/A02 cùng lỗi retry nhập học viên A05, sau đó hoàn tất các nhóm còn lại và ma trận kiểm tra.
