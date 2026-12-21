# PR-87 · Chuông và báo PH bổ sung (N295 ③ ⑤ ⑥ ⑧–⑬ ⑰)

**Model:** Opus 5.5 · high (B: Sonnet 5.5 · high). **Mở khi:** PR-79 đã merge (cùng `baoPhTvv.ts`, `giaoViec.ts`). Worktree mới từ `origin/main`. **Bấm thử:** ① ĐỦ. **Migrate:** dự kiến không; cần thì dừng, hỏi PTA.
**Luật:** N295, N279, N61, N38, N72, N223, N282, N284 (`plan.md` ở gốc). K3, K5, K11, K13, K17–K22.
**Đọc:** mô tả #3222, #3224, #3215 · `server/src/yThuc/{baoPhTvv,traLai,xuLy}.ts`, `worklist/{giaoViec,mywork,theoDoiMacDinh}.ts`, `platform/{thongBao,binhLuan}.ts`.

## Làm
1. **③** Việc báo PH quá hạn hơn 30 ngày vẫn ở Công việc của người giữ, kết thúc được. Đếm trước trên bản chép xem bao nhiêu việc cũ hiện lại, báo PTA con số.
2. **⑤** Thu hồi vi phạm / lần xử lý khi đã hẹn họp → báo BPXL đã xếp lịch + GĐCN; họp SOS cũng vậy. Hoàn tác gỡ tin.
3. **⑥** Bình luận ở việc họp vi phạm báo người liên quan như họp SOS.
4. **⑧** Vi phạm mới khi TVV còn việc báo PH cũ → một tin. **⑨** Nội dung mới thêm vào việc đó không tích sẵn.
5. **⑩** BPXL, GĐCN nhận việc họp vi phạm → mỗi người một tin, không trùng tin N279 ①.
6. **⑪** GV chỉ theo dõi VẪN nhận tin "Có kết quả". Chỉ một tin dù có nhiều nguồn theo dõi; không lộ nội dung người đó không được xem (N287, N63 ⑤).
7. **⑫** Việc chờ sửa ở GVCN cũ tới khi HV sang hẳn lớp mới. PTA đọc code 20/12: `nguoiNhanTraLai` tính theo lớp đang học nên phần này có vẻ đã đúng; viết phép kiểm cho cả chuyển ngay, chuyển từ tuần sau, huỷ lệnh. Thêm: lúc đổi, GVCN cũ nhận một tin.
8. **⑬** "Gửi lại" khi chưa sửa gì → hỏi "Chưa sửa gì, vẫn gửi?", không chặn.
9. **⑰** HV sang chi nhánh khác → báo cả người đang giữ việc và người nhận mới (N291 B1: TVV cũ làm nốt thì giữ nguyên).
10. **Lỗi đã báo, kiểm rồi sửa nếu đúng:** GVCN nhận hai tin khi TVV báo gộp hai lần (trái N279 ④).

## Không làm
Tin "đặt / đổi lịch họp", mọi giao diện lịch họp (N297: chỉ báo khi đổi kết quả, PR-C làm).
Chữ "Chờ GVCN sửa" (PR-85), bố cục panel (PR-C), quyền xử lý của Lead TVV / CX (⑦ giữ).

## Xong khi
Như PR-88: kế hoạch `ke-hoach-pr87.md` PTA duyệt trước khi code · bảng `mã câu | trả lời | phép kiểm` (K19) · số đo `/my-work` trước / sau · bấm thử mọi vai + ảnh cả màn · check EXIT 0 · PR mở, gửi PTA. Không merge, không deploy.

## Thêm 20/12 (N298 ② ③ ④, chủ SP chốt)
- **②** Việc báo PH có nhiều nội dung: "Trả lại" ở TỪNG nội dung, lý do riêng; nội dung kia vẫn báo và hoàn thành được, việc chỉ xong khi mọi nội dung xong. Hoàn tác từng lần trả lại. Vẽ theo khuôn panel chung của PR-C.
- **③** Việc con giao tay cuối xong làm việc chính tự xong: Head nhận MỘT tin, không hai.
- **④** Hộp "Hoàn thành việc chính?" (PR-79): ghi rõ việc chính đã tự xong; "Để mở" có Hoàn tác; mở lại việc chính hoặc thêm việc con mới → gỡ tin "đã xong" chưa đọc. Tin đã đọc để nguyên.
- **Mở sau khi PR-C merge** (cùng `baoPhTvv.ts`, `giaoViec.ts`, `PanelBaoPhTvv.tsx`), không chạy cùng lúc PR-85.

## Thêm 20/12 tối (đợt 1 để lại)
- Huỷ họp rồi Hoàn tác để lại hai tin (tin huỷ và tin cũ): Hoàn tác gỡ tin huỷ chưa đọc, không gửi lại tin cũ (cùng chỗ với mục 2).
- Hoàn tác quyết định chuyển lớp "từ tuần sau" vẫn để lại chuông Trao đổi với PH của TVV: gỡ khi Hoàn tác, như tin của GVCN, GV (PR-88 đã làm cho các tin khác bằng `boDongLuot`).
- Bấm tin kết quả vi phạm phải mở panel việc, không về hồ sơ HV: làm ở đây nếu nhánh gộp đợt 1 chưa sửa (đọc mô tả PR đợt 1).
- Nền: nhánh gộp đợt 1, không phải `origin/main` như dòng đầu; lượt bấm thử theo đợt (N299), không bấm riêng.

## Thêm 20/12 đêm (N305 ① ②, chủ SP chốt)
- **①** Chuyển nhiều HV một lượt: mỗi TVV nhận MỘT tin ghi "n HV", bấm ra danh sách / việc tương ứng. Một HV thì giữ tin như nay. Hoàn tác gỡ tin chưa đọc.
- **②** Người phải bàn giao (GVCN lớp cũ, BPXL) có chuông khi việc bàn giao sinh ra: mỗi người một tin cho cả lượt. Người tự bấm chuyển không tự nhận tin.
- **[Chuyển sang PR-E, PTA 20/12 đêm; 87 không làm]** Dòng Công việc của Xếp lịch họp vi phạm vẫn gửi tên bậc cho BPXL (`contextLabel`, `dongViecGiao` ở `giaoViec.ts`): máy chủ không gửi (N293, N63 ⑤). Phép kiểm đọc phản hồi của đường API với vai BPXL.
- Đường thêm vi phạm vào lần xử lý (PATCH `…/vi-pham`, N303): TVV đang giữ việc nhận một tin; dùng chung hàm với mục ⑧.

## PTA duyệt kế hoạch 20/12 đêm (bốn câu của 87)
- Bỏ mốc 30 ngày: việc còn mở hiện lại 5 việc tới 20/12 (đếm trên bản chép 18/12). 15 việc máy đã đóng hẳn (10/12, 14/12): KHÔNG mở lại, không lập danh sách (chủ SP 20/12: "Bỏ qua").
- Thu hồi khi họp chưa có lịch: không gửi tin, gỡ tin "Việc mới" chưa đọc.
- Tin gộp của TVV bấm ra Công việc; một HV thì mở thẳng việc.
- "Trả lại" từng nội dung theo mẫu dòng sẵn có, không mockup; ảnh duyệt cuối đợt.
- Cùng lượt đã có tin "Chuyển lớp" thì dòng bàn giao vào chính tin đó; tắt Bàn giao thì giữ tin "không cần bàn giao" như nay.
