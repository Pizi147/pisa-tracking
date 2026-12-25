# Bàn giao · 35d: Admin xoá từng kỹ năng của MT, Chốt cuối khoá theo ô tích

Nhánh `claude/dot-35d-admin-chot`. Không migrate, không cấp quyền mới cho vai, không đổi bố cục.

## Đã làm
**Việc 9 · Admin xoá, khôi phục từng kỹ năng**
- Admin đúng chi nhánh của lớp xoá và khôi phục một kỹ năng như Head, ở hộp MT (Kế hoạch Test) và hồ sơ lượt. Một hàm `duocBoKyNang` (`moSuaLichTest.ts`) cho cả nút và lúc ghi. Admin chi nhánh khác, GV, GVCN, TVV, CX: 403. BPXL giữ luật cũ (chỉ kỹ năng chưa có điểm). Admin CP kiêm BPXL thì ở lớp MB vẫn chỉ là BPXL.
- Kỹ năng đã có điểm: hỏi "Kỹ năng đã có điểm — Xoá cả điểm?". Trước đây hộp MT chỉ báo lỗi đỏ, không có nút đồng ý, kể cả với Head; nay dùng hộp hỏi chung (`canXacNhan`).
- Xoá kỹ năng trống cuối cùng: hỏi "Lượt đủ điểm, máy sẽ chốt kết quả. Vẫn xoá?" trước khi ghi. Xoá, đưa lại nhiều kỹ năng trong một lần lưu thì xét trên kết quả cuối.
- Hoàn tác ở hộp MT sau khi xoá kỹ năng có điểm: điểm về và đúng Case SOS cũ mở lại. Trước khi sửa, thử thấy điểm về mà Case vẫn đóng.
- **Hoàn tác xoá kỹ năng trống cuối rút Case chưa ai làm** (người dùng quyết 25/12, sau khi mở PR): Case về Case tạm như trước lần lưu, PA quy chế, việc phối hợp SOS và chuông vừa sinh mất, việc SOS của MT cũ vừa bị đóng thì mở lại. Case đã có người làm (bình luận, mô tả, PA, tệp, việc gắn vào) thì giữ nguyên, kể cả khi Case khác cùng lượt được rút; lịch vẫn hoàn tác được. Mã: `keHoach/hoanTacSos.ts`.
- Nút mờ ghi "Chỉ Head, Admin".

**PTA rà PR (25/12), đã sửa cả bốn, mỗi mục một phép kiểm đỏ trước**
1. Xoá Writing có điểm: xoá hết ô rồi mới xét SOS một lần, nên Case W1 và W2 cùng đóng "do xoá điểm" và nhập lại điểm mở đúng hai Case cũ (D35-14).
2. Hoàn tác ở lượt cũ không còn đổi Case đang theo lượt khác: trả phần SOS từ bản chụp, chỉ xét lại khi có Case đã có người ghi (D35-15).
3. Hoàn tác lần xoá có điểm đòi quyền xoá điểm: BPXL và Admin chi nhánh khác 403 (D35-16). Người vừa Thi lại vẫn tự hoàn tác được.
4. Một lần lưu: đưa lại, đặt tuần, rồi mới xoá; không hỏi "Lượt đủ điểm" oan (D35-17).

**PTA rà lượt 2 (26/12), sửa thêm ba lỗi của Hoàn tác, đều có phép kiểm đỏ trước**
5. Có người ghi vào việc SOS (Kết quả, Mô tả, Khẩn, bình luận, tệp, việc con; ở Trao đổi với PH, Meeting của GVCN hay việc chính SOS) thì Hoàn tác giữ việc đó. Trước đây chữ bị xoá theo, việc con mồ côi. Có người ghi ở một việc thì giữ cả nhóm việc SOS của lượt; Case chưa ai làm vẫn rút. Chỉ thêm người theo dõi thì vẫn rút. Dùng chung `coNguoiLam` (`chonBuocSos.ts`); hàm này nay tính cả tệp gắn vào việc nên Mở tuyến, Từ chối, Rút cũng giữ việc có tệp (D35-18, 19, 21, 22).
6. Hai lần lưu rồi hoàn tác 2, 1: lần 1 nay vẫn rút Case. Trước đây nhật ký máy ghi lúc hoàn tác lần 2 bị tính là có người làm (D35-20).
7. Lượt có bước SOS từng bị gỡ vì điểm đổi (dữ liệu cũ): Hoàn tác làm việc chính SOS tự khép, xoá lại kỹ năng thì các bước chờ mà việc chính vẫn báo xong. Nay việc chính về như trước (D35-23). Thấy khi thử trên bản chép dữ liệu thật.

**Việc 10 · Chốt theo ô tích**
- `locSeChot` (`shared/domain/cuoiKhoa.ts`): nút Chốt, số trên nút, câu "Khi chốt", ô "HV đang có bậc", hộp giao việc và lần gửi cùng một danh sách. "Thử lại n HV" giữ như cũ. Không tự tích hộ.
- Chân trang nói rõ HV sẵn sàng mà chưa tích: "tích HV để chốt" khi chưa tích ai, "còn n HV chưa tích" khi mới tích một phần.
- Lưu nháp xong giữ ô tích, bấm Chốt được ngay.

**Phép kiểm:** `prDot35Admin.tests.ts` D35-1 đến D35-25 (D35-11, 13, 14, 15, 20, 23, 24, 25 so cả cơ sở dữ liệu trước lần lưu và sau Hoàn tác); `prCuoiKhoa.tests.ts` CK-15, CK-15b, CK-16. Chạy lẻ: `npm run build:server`, rồi `PISA_CHI_TEP=prDot35Admin,prCuoiKhoa node dist-server/server/src/tests/run.js`. CK-16 (chốt 2 / 5, Hoàn tác, chốt nốt) xanh ngay từ đầu: máy chủ vốn đã đúng, phép kiểm này để giữ. Phần nút trên web chỉ có phép kiểm đọc mã nguồn và ảnh.

**Tốc độ:** không thêm câu nào vào `/my-work`, Công việc, chuông, Tổng quan. Lưu hộp MT khi bỏ một kỹ năng: bản đầu 19 lượt mạng, sửa còn trong trần 17 (GB-4 của `prDot28a`, không nới trần). Hộp MT luôn xin Hoàn tác nên có chụp thêm phần SOS: tối đa 23 lượt, trần mới 24 (lưu lịch có Hoàn tác vốn 26 đến 30). Bản thân thao tác Hoàn tác chưa đo trên Turso.

**Tệp sửa ngoài danh sách của Việc 9, 10:** `keHoach/hoanTacLich.ts`, `platform/ghiDao.ts`, `keHoach/hoanTacSos.ts` (mới), `yThuc/chonBuocSos.ts`, `yThuc/sosCha.ts`, `routes/index.ts` một dòng, `yThuc/phoiHop.ts` (Hoàn tác trả Case và việc SOS) · `shared/domain/nhatKy.ts` (hai nhãn nhật ký) · `tests/prDot28a.tests.ts`, `tests/tocDoDuong.ts` (đo lượt mạng) · `keHoach/keHoachTest.ts` (thứ tự xử lý trong một lần lưu) · `seed/xlmtSeed.ts` (dữ liệu demo gặp câu hỏi mới) · `HopKyNang.tsx` (một dòng chú thích).

## [XM]
1. **Câu "Lượt đủ điểm…" hỏi cả Head và BPXL**, vì chung một đường. PTA đã quyết: giữ.
2. **Đã quyết 25/12: rút Case chưa ai làm khi Hoàn tác** (xem Đã làm). Chỉ áp cho nút Hoàn tác ngay sau lần lưu. Tự bấm "Khôi phục" kỹ năng sau đó vẫn không rút Case, như cũ. Đã có trong `plan.md` (N492 ②).
3. **Thi lại hàng loạt rồi Hoàn tác:** điểm về nhưng Case cũ không mở lại. Có từ trước, không sửa ở đây vì mở lại đúng Case cần thêm luật.
4. **Hai kỹ năng có điểm xoá cùng lần lưu:** hỏi một câu chung, không nêu tên kỹ năng.
5. **HV đã sang chi nhánh khác, lượt ở lớp cũ:** nút Xoá vẫn sáng với Admin lớp cũ nhưng bấm thì 403. Head cũng vậy từ trước.
6. **Hướng dẫn Admin** (`shared/huongDan/admin.ts`, "Admin làm / không làm") chỉ ghi "xoá / khôi phục MT", chưa nói từng kỹ năng. Tệp không giao cho 35d.
7. **`HopThaoTacMt.tsx` nhánh `bo-ky-nang`** không còn lối mở; để nguyên.
8. **Câu quy chế ở nút "?" của trang Cuối khoá** vẫn tính theo mọi HV đang sửa, không theo ô tích.
9. **Đã sửa 26/12: Khôi phục kỹ năng ở hộp MT, Lưu, rồi Hoàn tác bị 409.** Nay về y như trước lần lưu, kể cả khi hoàn tác hai lần ngược thứ tự và khi lượt đã được máy chốt (D35-24, D35-25). Dòng `attempt_skill_skips` bị xoá nay ghi đúng là "xoá": gọi `xoaThat` ở `xepCoHoanTac` (`hoanTacLich.ts`), nơi duy nhất chụp bảng này, nên các nơi khác gọi `chayCoChup` không đổi. Bảng này cũng vào `ID_TU_DO` (`ghiDao.ts`), vì id vừa trống có thể được cấp cho HV khác.

## Để bấm thử cuối
1. Admin, Kế hoạch Test, mở một MT đã có điểm: Xoá L, Lưu, có câu hỏi; Đóng thì chưa đổi gì; đồng ý thì L mất; Hoàn tác thì điểm và Case về.
2. Admin, MT còn một kỹ năng trống: Xoá kỹ năng đó, Lưu, có câu "Lượt đủ điểm…"; đồng ý thì lượt chốt, Case SOS mở; Hoàn tác ngay thì Case về "Chờ chốt SOS", việc SOS mất. Làm lại, bình luận vào một Case rồi Hoàn tác: Case đó còn. Làm lại lần nữa, ghi Kết quả vào Trao đổi với PH rồi Hoàn tác: việc đó và chữ còn.
3. Admin, bỏ R và đưa lại S trong một lần lưu: không hỏi câu chốt. Khôi phục một kỹ năng, Lưu, Hoàn tác: kỹ năng về lại "đã xoá", không báo lỗi.
4. Admin, hồ sơ lượt MT: "Khôi phục" ở kỹ năng đã xoá. Admin chi nhánh khác: không có nút.
5. BPXL: xoá kỹ năng trống được, kỹ năng có điểm thì không.
6. Head, Cuối khoá: 5 HV đủ hướng, tích 2: nút "Chốt 2 HV", chân ghi "còn 3 HV chưa tích"; chốt xong 3 HV kia còn "Chưa chốt", chữ đang sửa còn nguyên; Hoàn tác trả đúng 2 HV.
7. Head, Cuối khoá: tích, Lưu nháp, ô tích còn, bấm Chốt được ngay.
8. Head, Công việc: mở Chốt lộ trình dạng panel, làm lại bước 6; việc còn cho tới khi chốt hết HV.
