# Kế hoạch PR-76 — N279 ②–⑦

Đọc ở `origin/main` 0d157c27c (20/12). **Chưa sửa code.** Bắt đầu khi PR-75 và PR-82 đã merge; số dòng dưới đây phải soát lại lúc đó.
Opus 5.5 · high (B: Sonnet 5.5 · high). Bấm thử mức ① ĐỦ. Không migrate, không đổi bố cục, không cần mockup (K10: đổi chữ, thêm dòng theo mẫu có sẵn).

## Từng ý: hiện trạng → sửa → phép kiểm (tệp mới `server/src/tests/prN279.tests.ts`, đỏ trước / xanh sau)

**② Chuông Head + tên thẻ**
- Nay: `taoYeuCau` (`duyet/yeuCau.ts` ~83) cố ý không chuông (N206). Thẻ `y_thuc` sinh ở hai chỗ: gửi đề xuất (`yThuc/xuLy.ts` ~1092) và đề xuất đổi bậc (~1348).
- Sửa: hai chỗ đó gửi một tin "Cần làm" cho `quanLyCua` (trừ người gửi), khoá theo thẻ; rút / quyết / tự chốt → gỡ tin chưa đọc. Head tự áp không có thẻ → không tin.
- Tên: `shared/domain/yeuCauDuyet.ts:65` "Xử lý Ý thức" → "Xử lý vi phạm" (tên ở Công việc), kèm :78 "Thu hồi…", bản tiếng Anh, `people.ts:232`.
- Kiểm: mỗi Head chi nhánh đúng 1 tin, Head chi nhánh khác 0; rút, quyết → hết tin chưa đọc.

**③ Người theo dõi Trao đổi với PH** — có HAI nguồn, phải sửa cả hai
- Tính lúc đọc: `worklist/theoDoiMacDinh.ts` (`LUAT`) + `nhanMacDinhBaoPh` (`giaoViec.ts` ~205). Đã có Head, GĐCN, mọi GV của HV. Thiếu: TVV phụ trách khi việc giao cho người khác chỉ hiện ở panel, chưa vào tab Đang theo dõi (`LE_CTE` ~2540 chỉ quét theo lớp dạy + vai quản lý) → thêm vế TVV.
- Ghi cứng `viec_theo_doi`: `VAI_THEO_DOI_BAO_PH` (`giaoViec.ts` ~1164) + câu INSERT lúc sinh việc (`baoPhTvv.ts` ~142) thêm **CX cho mọi việc** → chỉ khi là Meeting.
- Dòng CX cũ: `theoDoiVaiBaoPh()` chạy lúc nâng cấp đã tự xoá dòng máy thêm không còn đúng luật (`them_boi IS NULL`) → không cần lệnh dọn riêng; ghi số dòng bị dọn vào nhật ký máy chủ. Người tự thêm / được tag có `them_boi` → giữ.
- Lead TVV: mã đã chỉ thêm khi HV chưa có TVV (N76) → giữ nguyên, không đụng.
- BPXL: không thấy chỗ nào trong mã thêm mặc định vào báo PH; đếm trên bản chép để chắc, phép kiểm giữ chặt.
- Kiểm: đúng danh sách cho việc thường / Meeting / việc giao người khác; người thêm tay + tag còn; chạy dọn hai lần không đổi.

**④ Một sự việc một tin**
- Tự chốt: `chotDeXuatYThuc` đã gửi tin "Head đã duyệt / hết hạn", rồi `chotYeuCau` (`yeuCau.ts:166`) gửi thêm "Tự đóng" → bỏ tin thứ hai cho `y_thuc` **tự chốt**; thẻ đóng vì không còn chờ (cũng `tu_dong`) giữ như cũ, phân biệt bằng lý do đóng.
- Duyệt → Hoàn tác: `huyQuyetDinh` (`yeuCau.ts` ~848–908) đổi khoá tin cũ rồi gửi "Head huỷ quyết định" → xoá tin kết quả chưa đọc, không gửi thêm (phạm vi: câu hỏi 1).
- Kiểm: tự chốt = 1 tin; duyệt → Hoàn tác = 0 tin còn lại; duyệt lại = 1 tin.

**⑤ Lý do từ chối trong panel GVCN**
- Nay: `dongEm` (`yThuc/board.ts` ~128, 146) trả `tuChoi: { id, nhan }`, thiếu lý do; `XacNhanXuLyPanel.tsx` đọc `/students/:id/y-thuc` và không có dòng từ chối.
- Sửa: thêm lý do + người + ngày vào `tuChoi` ở cả hai đường đọc (cùng câu SQL, không thêm request); panel hiện một dòng đầu form "Head từ chối · {lý do}" theo mẫu `XemXuLyPanel.tsx:71`. Gửi lại → dòng mất.
- Kiểm: dữ liệu panel có đúng lý do lần từ chối mới nhất; gửi lại → không còn.

**⑥ Việc chờ GVCN sửa**
- Nay: `viec_bao_ph.tra_lai_id` có giá trị mà việc vẫn tính là Cần làm của TVV (`viecBaoPhCuaToi`, `baoPhTvv.ts` ~980); TVV phụ trách không thấy ở Đang theo dõi khi người khác là người trả.
- Sửa: việc có `tra_lai_id` rời Cần làm (và số đếm), vào `viecTheoDoi` (`giaoViec.ts` ~2570) của người đang giữ việc, nhãn "Đang ở GVCN sửa · {tên}"; không hiện thêm dòng `tra_lai` trùng. GVCN gửi lại / giữ nguyên / rút → `tra_lai_id` về NULL → tự về Cần làm, không cần ghi gì. Soát nơi dùng `choGvSua`: `gomBaoPhTheoEm`, `soNghiaVu`, `viecHocVien`, `DanhSachViec`, huy hiệu.
- Kiểm: trả lại → 0 ở Cần làm, đúng 1 dòng ở Đang theo dõi; gửi lại → ngược lại. Cả ca Head / CX trả, việc giao người khác.

**⑦ Hoàn tác "Huỷ quyết định"**
- Nay: `TheYeuCau.tsx` ~222 và `HopChoDuyet.tsx` ~171 chỉ báo "Đã huỷ quyết định", không có Hoàn tác.
- Sửa: chụp `GhiDao` ngay trong `huyQuyetDinh` (gồm cả tin chuông), Hoàn tác = `daoLai`: về đúng trạng thái trước, KHÔNG chạy lại duyệt (tránh sinh việc, tin lần hai). Toast dùng `toast.hoanTac`. Dữ liệu đã đổi giữa chừng → 409 như mọi Hoàn tác. Đề nghị hạn ở `KhoiGiaoViec.tsx` ~263 đi chung đường máy chủ.
- Kiểm: duyệt → huỷ → Hoàn tác: thẻ, lần xử lý, việc báo PH, người theo dõi, tin giống hệt trước khi huỷ; cả ca từ chối; bấm hai lần → 409.

## Phụ thuộc
| PR | Đụng ý | Làm gì khi gộp |
|---|---|---|
| PR-75 | ② ④ ⑥ | Dùng lại `nguoiLam()` (không tự gửi cho mình) + lọc tin của nó; ⑥ theo khoá gộp mới (HV, người giữ, loại): nhóm có việc chờ sửa và việc còn làm thì chỉ việc chờ rời đi |
| PR-82 | ③ ⑥ | `viecTheoDoi` đổi cột + chip "Đã giao"; người mặc định vẫn theo chi nhánh (N287 GIỮ); người giao tự theo dõi có `them_boi` → không bị dọn (kiểm lại) |
| PR-78 #3215 | ③ ④ | Đổi cách nhận biết Meeting (`xu_ly_id`) và tin cho CX → CX chỉ một nơi gửi. Ai merge sau thì gộp |

## Thứ tự làm
Gộp main → `npm ci` → chép `mig.sqlite`, đo số câu `/my-work` TVV + Head → ④ → ⑦ → ② → ③ → ⑥ → ⑤ → đo lại → bấm 8 vai → agent `nguoi-dung-bam-thu` → xin lượt check → PR. (④ ⑦ trước vì ② dùng chung cách gỡ tin.)
**Tốc độ + compute:** chuông chỉ ghi lúc gửi / quyết, không thêm câu lúc đọc; ③ ⑤ ⑥ nằm trong câu sẵn có; đích: số câu `/my-work` không tăng.

## Hỏi PTA (không trả lời thì làm theo khuyến nghị)
1. ④ "Huỷ quyết định" bấm MUỘN, GVCN đã đọc tin duyệt: có báo không? → Khuyến nghị: tin chưa đọc thì gỡ im lặng; đã đọc thì gửi một tin, nếu không GVCN tưởng vẫn được duyệt.
2. ② Đề nghị sửa cấp bậc (`sua_khai_bac`) cũng chờ Head: có chuông luôn không? → Khuyến nghị: không, N279 chỉ nói đề xuất xử lý.
3. ③ áp cho mọi việc Trao đổi với PH (kể cả Test, Chuyển lớp, SOS) hay chỉ vi phạm? → Khuyến nghị: mọi việc, vì luật viết chung; bước con SOS giữ N258.
