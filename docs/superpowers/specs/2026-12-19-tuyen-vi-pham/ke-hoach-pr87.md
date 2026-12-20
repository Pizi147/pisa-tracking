# PR-87 · Chuông và báo PH bổ sung (N295 ③ ⑤ ⑥ ⑧–⑬ ⑰, N298 ②–④, N303, N305 ① ②)

Đợt 2, Opus 5.5 · high (B: Sonnet 5.5 · high). Nhánh `claude/dot2-87-90-chuong-nhac-nho-5fd459`, nền `8e4026cb7`. Không migrate. Commit riêng, PR-90 code sau trên cùng nhánh. Session E gộp, bấm thử, check, mở PR.
**PTA duyệt 20/12/2026**, kèm ba chỗ sửa đã đưa vào dưới đây. Chỗ ghi "nghi" phải có phép kiểm tái hiện trước khi sửa.

## 1. Số việc báo PH cũ sẽ hiện lại (bản chép 18/12, đếm bằng SQL, chưa đếm qua `/my-work`)
- Đang mở 197 việc. Bỏ mốc 30 ngày thì hiện lại: **0 việc tính tới 18/12 · 5 việc / 5 HV tới 20/12 · 7 việc tới 03/01**.
- Máy **đã đóng hẳn 15 việc** vi phạm vì quá hạn: 10 việc / 9 HV ngày 14/12 (một HV đã nghỉ), 5 việc / 5 HV ngày 10/12. Bỏ mốc KHÔNG tự mở lại 15 việc này → câu hỏi A.

## 2. Đổi gì (tệp · cách làm)
**Việc quá hạn 30 ngày ③** — nay bị chặn ở hai nơi, sửa cả hai:
- Hàm đêm đóng thật (`worklist/dongQuaHan30.ts`): bỏ loại báo PH khỏi danh sách đóng. Giữ `moLaiQuaHan30` để Hoàn tác nhật ký cũ.
- Lúc đọc (`shared/domain/congViec.ts` `KHONG_AN_30`, dùng ở `mywork.ts`, `giaoViec.ts`, `theoDoiViec.ts`): thêm nhóm báo PH, gồm cả báo PH của Meeting.

**Tin về họp vi phạm ⑤ ⑥ ⑩, huỷ họp**
- ⑤ `boMeetingXuLy` (`baoPhTvv.ts`) và `dongPhanMeeting` (`giaoViec.ts`) đóng họp im lặng: thêm một tin cho BPXL đã xếp lịch + GĐCN, trừ người bấm. Chỉ khi họp đã có ngày giờ. Tin nằm trong phần chụp của Thu hồi nên Hoàn tác / Khôi phục gỡ.
- ⑥ `docViecBinhLuan`: họp vi phạm lấy thêm người nhận bằng `themHop` như tin kết quả.
- ⑩ `sinhPhanMeetingMoi`: chỗ sinh duy nhất, thêm tin "Việc mới" cho BPXL và GĐCN. Một người giữ cả hai phần → một tin. Mở lại họp không gửi lần hai.
- Huỷ họp rồi Hoàn tác (`khoiPhucHop`): gỡ tin huỷ chưa đọc. Ai đã đọc tin huỷ thì mới nhận tin "Khôi phục họp".
- Tin kết quả, thu hồi, trả lại đang mở hồ sơ HV → mở panel việc (`duongTinViec`). #3226 mới sửa tin "TVV đã trao đổi", chưa sửa các tin này.
- Tin "Việc mới" (⑩) chưa đọc của họp bị gỡ khi thu hồi; Hoàn tác / Khôi phục đưa lại đúng như trước.
- Tên bậc gửi cho BPXL ở dòng Xếp lịch họp: **session E làm**, không sửa nhánh đó ở đây.

**Nội dung thêm vào việc đang mở ⑧ ⑨ N303** (`baoPhTvv.ts`)
- Một hàm tin `baoNoiDungThem(viecId, khoa, boi)`: một tin cho người giữ việc, trừ người bấm. Gọi ở ba chỗ đang im lặng: `boSungBaoPh` khi việc gốc còn mở; khi gộp vào việc bổ sung đang mở; `chotLeadBaoPh` khi HV còn việc cùng loại. PR-90 gọi lại hàm này. Session E sửa `suaViPhamXuLy` (nhận `them` / `bo`); tin nằm trong hàm riêng nhận (lần xử lý, them, bo, mã nhật ký), gọi một dòng cạnh `boSungBaoPh`. Hoàn tác của E gọi lại với `bo`: không tin mới, gỡ tin chưa đọc.
- ⑨ `PanelBaoPhTvv.tsx`: nội dung có dấu "mới" mặc định không tích. Người dùng đã tự tích / bỏ tích thì giữ khi tải lại.

**Trả lại ⑫ ⑬ N298 ②** (`traLai.ts`, `PanelBaoPhTvv.tsx`, `PanelTraLai.tsx`)
- ② Máy chủ đã nhận trả lại theo từng lần xử lý. `NoiDungBaoPh` thêm `traLai`, `coTheTraLai`, `measureId`; mỗi nội dung có "Trả lại" (ô lý do ngay dưới), dòng "Chờ GV sửa" + Rút, Hoàn tác 60 giây riêng. Nội dung đang chờ không tích được; nội dung khác vẫn báo và xong; việc còn mở tới khi mọi nội dung xong. Một nội dung: giữ như nay.
- ⑫ `capNhatNguoiNhanTraLai`: thêm một tin cho người nhận cũ, trừ người bấm. Phần "ở GVCN cũ tới khi sang hẳn" chỉ viết phép kiểm.
- ⑬ Gửi lại khi chưa đổi gì → hộp "Chưa sửa gì, vẫn gửi?" (Vẫn gửi / Sửa tiếp). `suaLanXuLy` đang chặn 400 ở ca này → nhận cờ `vanGui` rồi cho qua. Nhật ký ghi "Gửi lại, không sửa"; vẫn một tin cho TVV.

**⑰ HV sang chi nhánh khác** (`tvvCuLamNot`, `donGiaoHetHieuLuc`)
- TVV cũ làm nốt (N291 B1 giữ): thêm tin cho TVV cũ, Lead TVV chi nhánh mới vẫn một tin.
- Việc giao tay bị gỡ vì người giữ hết vai: một tin cho người cũ, một cho người nhận theo luật. Một HV nhiều việc → mỗi người một tin.

**Việc chính tự xong N298 ③ ④** (`tuyenChinh.ts`, `mgmttasks.ts`, `tuXong.ts`, `HopTuXong.tsx`)
- ③ Nay chỉ người phụ trách việc chính được gộp tin. Người theo dõi cả hai việc (Head) còn hai tin → gỡ tin việc con cho mọi người đã nhận tin việc chính, theo mẫu SOS `xetTuXongSos`.
- ④ Hộp ghi "Mọi việc con đã xong, việc chính đã tự xong." · "Để mở" có Hoàn tác trên thông báo (dùng lại đường Hoàn tác nhật ký) · mở lại tay hoặc thêm việc con mới → `goTin(…, 'xong', chưa đọc)`; tin đã đọc giữ.

**Chuyển nhiều HV N305 ① ②** (`tinLuotChuyen.ts`, `lenhChuyen.ts`, `lienPhongBan.ts`)
- ① `gomTinLuot` gom thêm tin báo PH của lượt: mỗi TVV một tin "Trao đổi với PH · n HV", bấm ra Công việc của họ. Một HV: mở thẳng việc, như nay.
- ② GVCN lớp cũ và BPXL: một tin "Bàn giao · n HV" / "Nhận thông tin · n HV" cho cả lượt, trừ người bấm. Người đã có tin "Chuyển lớp" trong cùng lượt: thêm dòng bàn giao vào tin đó, không sinh tin riêng. "Sắp nhận n HV" vẫn riêng (N298). Tắt Bàn giao: không có tin "Bàn giao"; tin "không cần bàn giao" cho TVV, BPXL giữ nguyên (㉓).
- `dongBoBaoPh` đóng việc mà để lại tin → gỡ bằng `boDongLuot`: hết chuông thừa sau Hoàn tác "từ tuần sau" và huỷ lệnh.

**Mục 10 (nghi):** `ghiKetQuaBaoPh` gom đúng trong một lần bấm, nhưng khoá tin theo nội dung đầu nên hai lần bấm ra hai khoá. Viết phép kiểm hai lần báo của một việc gộp trước; không tái hiện được thì giữ code, báo PTA.
**⑪:** đọc code thấy đã đúng (một người một tin, tin kín không lộ nội dung) → chỉ viết phép kiểm.

## 3. Phép kiểm (`server/src/tests/prN298.tests.ts`, hỏng trước, đạt sau)
- ③ việc quá hạn 31 và 90 ngày: còn ở `/my-work`, hàm đêm không đóng, ghi kết quả được; loại việc khác vẫn đóng như cũ.
- ⑤ thu hồi: chưa xếp lịch → 0 tin; đã xếp → BPXL + GĐCN mỗi người một; SOS như vậy; Hoàn tác và Khôi phục → so bảng tin trước / sau.
- ⑥ ⑩ bình luận tới đủ người; sinh họp → mỗi người một tin; một người giữ hai phần → một; huỷ rồi Hoàn tác (chưa đọc / đã đọc).
- ⑧ N303 ba chỗ × (người giữ, người bấm chính là người giữ, Hoàn tác) → đúng một tin. ⑨ kiểm hàm chọn tích mặc định.
- ② hai nội dung: trả một → nội dung kia báo được, việc còn mở; GVCN gửi lại → tích lại được; Hoàn tác; hai yêu cầu cùng lúc; người ngoài 403.
- ⑫ chuyển ngay / từ tuần sau / huỷ lệnh × người nhận trước, sau, số tin. ⑬ không cờ → 400, có cờ → qua, vẫn một tin cho TVV.
- ⑰ TVV cũ làm nốt · việc giao tay · cùng chi nhánh (0 tin) · người bấm là người cũ.
- N298 ③ Head theo dõi cả hai → một tin. ④ Để mở → Hoàn tác → xong lại; thêm việc con / mở tay: tin chưa đọc gỡ, đã đọc giữ.
- N305 3 HV, hai TVV → mỗi người một tin đúng số; Hoàn tác một HV → đếm lại; hết → gỡ; một HV → tin cũ; người bấm không có tin.
- Phép kiểm cũ phải đổi theo luật mới: `prN203`, `prN282`, `sosV3` (phần 30 ngày báo PH). Chạy lại `prN223`, `prN279`, `prN280`, `prN287`, `prN291`, `prN295`, `prTraLai`, `prYtBaoPh`.

## 4. Tốc độ + compute
`/my-work`: 0 câu thêm (bỏ ẩn làm thêm vài dòng). Chi tiết việc báo PH nhiều nội dung: 1 câu đọc yêu cầu trả lại cho cả tập. Mọi tin ghi theo lô (`notifyLo`), không một câu mỗi HV. Hàm đêm bớt một loại. Đo trước / sau: `/my-work` từng vai, `/y-thuc/bao-ph/:id`, `/transfer`, hàm đêm; trần `tocDoDuong.ts`.

## 5. Tình huống góp lượt bấm cuối đợt
Ca 2, 5, 9, 10, 11 của đề bài chung; thêm: TVV mở việc quá hạn hơn 30 ngày rồi báo xong · "Để mở" rồi Hoàn tác.

## 6. PTA đã chốt (theo đề xuất; câu A còn hỏi chủ SP, không chờ)
- **A.** 15 việc máy đã đóng: có mở lại không? **Đề xuất: không mở hàng loạt ở PR-87.** Ở PR-90 chúng cũng giữ luật cũ, vì đề bài chỉ áp "chưa trao đổi PH" cho việc đóng từ ngày lên bản. Muốn cứu thì liệt kê 14 HV cho Head chọn.
- **B.** ⑤ gửi cho ai khi họp CHƯA có lịch? Đề xuất: không gửi, việc tự rời danh sách.
- **C.** N305 ① bấm tin gộp ra đâu? Đề xuất: Công việc của TVV, không làm màn mới.
- **D.** N298 ② nút "Trả lại" từng nội dung theo mẫu dòng sẵn có, không cần mockup (K10)?
