# N270 · Rà toàn bộ Task + Case sau PR-50 — kết quả bấm thử (17/12/26)

Bộ tình huống: `tinh-huong-task-case.md` (TC-1 … TC-7). Mỗi nhóm một agent `nguoi-dung-bam-thu` (Opus 5.5), bấm trên bản chép thật (db4base đã migrate), Edge tối 1440 (một số 1280), chạy trên main sau PR-50 (TC-5 chạy trước PR-50b).
Báo cáo gốc + ảnh (không commit, K14): `C:\Users\Admin\AppData\Local\Temp\claude\s\144050871166\scratchpad\n270\tc<số>\` — `bao-cao.md` và thư mục `anh\` (TC-5: ảnh nằm ngay thư mục `tc5\`). Cột "ảnh" ghi `tc<số>/<tên tệp>`.
Tên HV và tên người trong báo cáo gốc không chép sang đây; dùng số tài khoản (vd GV 5, Head 35).

**Mức nặng:** **N1** mất dữ liệu / khoá cứng / sai quyền / báo xong khi chưa xong · **N2** sai số, sai nghiệp vụ, việc mồ côi, tin sai · **N3** hiển thị, chữ, thừa bước.

## 0. Tóm tắt

| nhóm | nội dung | vai | ổn | khó | thừa | thiếu | lỗi |
|---|---|---|---|---|---|---|---|
| TC-1 | việc tay | 11 | 20 | 10 | 6 | 4 | 15 |
| TC-2 | tuyến việc chính (SOS, Vi phạm, Lộ trình mới, Bàn giao) | 11 | 22 | 13 | 6 | 6 | 11 |
| TC-3 | vòng đời Case | 8 | 13 | 14 | 5 | 8 | 9 |
| TC-4 | Phương án | 10 | 22 | 7 | 4 | 4 | 9 |
| TC-5 | Kết quả PA | 7 | 16 | 19 | 3 | 7 | 10 |
| TC-6 | sự kiện HV (đổi GV, tạm dừng, chuyển lớp, kết thúc lớp) | 11 | 9 | 7 | 5 | 7 | 8 |
| TC-7 | số đếm, chuông, khối lượng một tuần | 8 | 14 | 7 | 3 | 2 | 5 |

**Mười điều đáng lo nhất** (chi tiết ở các bảng dưới):
1. TVV gõ Kết quả rồi bấm ngay Hoàn thành → máy lưu ô trống đè chữ (a1).
2. Chọn nguyên nhân Case thứ 2 lúc máy đang tự lưu → mất, vẫn báo "✓ Đã lưu" (a2).
3. Nhóm việc đổi mã sau khi lưu một HV / kỹ năng → chữ đang gõ ở HV khác mất, link cũ "Không tìm thấy việc" (a3).
4. Việc tay "Dừng hẳn" không ai mở lại được, kể cả Head / QT; GV tự dừng được việc Head giao (a4).
5. Tạm dừng HV đóng Case và huỷ quyết định chuyển lớp; quay lại thì HV kẹt ở lớp cũ, không ai theo dõi (c1).
6. Xác nhận PA rồi Hoàn tác: dữ liệu về "chưa xác nhận" nhưng danh sách vẫn ✓ xong (a6).
7. "Xác nhận cả nhóm" ghi đè PA quy chế bằng câu mẫu sai "đến MT kế tiếp" (a7).
8. Việc chính SOS / Lộ trình mới rời danh sách khi người giữ xong phần mình → tuyến xong mà việc chính mở mãi (c2).
9. Số trên tab / đầu nhóm đếm theo HV trong dòng gộp, không theo dòng nhìn thấy; số đổi khi mở một việc (a12, a13).
10. Ô "người thực hiện" PA chưa có tác dụng: người được chọn không có tin, không mở được HV, không có việc (c6).

**Đã sửa sau khi bấm:** TC-5 ① "Tải lại" sau khi người khác lưu trước làm mất chữ dòng Tutor → PR-50b #3166 (đã merge, main 7113f8059). Các mục còn lại chưa sửa.

## a. Lỗi (sai luật đã chốt, mất dữ liệu, số sai, khoá cứng)

| # | mức | vai | màn | lỗi | gốc (agent tìm) | ảnh | TC |
|---|---|---|---|---|---|---|---|
| a1 | N1 | TVV (cả việc con Phối hợp SOS) | Panel Trao đổi với PH › ô Kết quả | Gõ rồi bấm ngay Hoàn thành: không hoàn thành, ô trống "Nháp"; bấm ra ngoài thì lưu "" đè chữ. Lặp 3/3 (K5) | `web/src/modules/congViec/KhoiGiaoViec.tsx:295` tìm `[data-o-kq] textarea` nhưng ô là `OSoan` (`:566`) → `dangGo` luôn sai; `OChu key={moKq}` (`:506`) dựng lại với chữ rỗng; `ghi()` (`:538-541`) lưu "" | tc2/81a, 81b, 81c | TC-2 |
| a2 | N1 | GV phụ trách | Panel Mô tả Case › chip Nguyên nhân | Chọn nguyên nhân 2 trong < 0,5 giây sau nguyên nhân 1 → chỉ lưu 1, vẫn "✓ Đã lưu" (K5) | `web/src/modules/cases/CasePanel.tsx:412`, `:694` (`if (nhap) { nhap.dat(nhom); return; }`), `:772` chỉ gửi `nhom` khi `!chinh` | tc3/07, 08, 55-gv8-* | TC-3 |
| a3 | N1 | GV | Panel nhóm Kết quả PA / Xác nhận PA | Lưu một HV / kỹ năng → nhóm đổi mã `gop:kq-pa:…` → `action:…`; chữ gõ dở ở HV / kỹ năng khác mất; F5 / link cũ "Không tìm thấy việc." (K5, Quay lại đúng nguồn) | `web/src/ui/KhungPanel.tsx:56`, `:136`, `:163` khoá nháp theo `n.viec` | tc5/a18-mo-lai-mat-chu, a17-link-nhom-con-1hv; tc4/a10a; tc3/67-1280-gv5-pa-nhom | TC-3, 4, 5 |
| a4 | N1 | Người giao, Head, QT, GV | Panel việc tay đã Dừng hẳn | Không có cách mở lại (⋯ chỉ Sửa nội dung / Thêm mô tả / Lịch sử; Phụ trách, Hạn khoá). Người nhận tự dừng được việc Head giao → việc chết sau 9 giây (K5, K8, N167) | `server/src/worklist/mgmttasks.ts:962`, `:965` (`canDung`), `:967`, `:1698`; `MgmtTasksPage.tsx:223` | tc1/36a, 37-35, 37-85, 43a–c | TC-1 |
| a5 | N1 | GV lớp cũ | Case nhóm, HV đã lên FT | Xác nhận → Case đóng ngay "Hệ thống đóng · Lên FT"; Hoàn tác báo 409 "Case đã đóng — Mở lại Case trước" (K5) | `server/src/cases/sosState.ts:94` `banGiaoCaseCho` + `server/src/cases/sosAuto.ts:960` | tc3/48, 49 | TC-3 |
| a6 | N1 | GV | Panel nhóm Xác nhận PA sau Hoàn tác | Dữ liệu về "chưa xác nhận", nhưng danh sách trái vẫn ✓, đầu nhóm "1 xong", băng việc sau vẫn "✓ Đã xác nhận PA"; Hoàn tác lần 2 "Không còn hoàn tác được" (K5, N251) | chưa tìm | tc4/a42, a43, a44 | TC-4 |
| a7 | N1 | Head, GV | Xác nhận cả nhóm | Ghi đè nội dung PA quy chế bằng câu mẫu "đến MT kế tiếp" (PA quy chế là "đến lúc thi") | `web/src/modules/congViec/XacNhanPaLo.tsx:43` gọi `mauNoiDungPa(k, kn, null)` → `shared/domain/paDongBo.ts:248` | tc4/a46, a47 | TC-4 |
| a8 | N1 | GVCN, GV phụ trách | Trang HV › Case kỹ năng GV khác | Câu "Chỉ {phụ trách}, Head, GĐCN hoặc QT làm được…" hiện cùng bút sửa, GVCN sửa được thật (PATCH 200), không Hoàn tác, GV phụ trách không được báo | `server/src/cases/cases.ts:1411–1415` (`nguoiSuaCase`, theo lớp) khác `canEdit` (`suaDuocCase`, `:521`); câu ở `shared/domain/cases.ts:1136`, `CasePanel.tsx:580` | tc3/15-u39, 54-u39-* | TC-3 |
| a9 | N1 | GV phụ trách | Thẻ PA, kết quả do Head ghi thay | Không có Sửa, chỉ "Đề nghị Head xoá kết quả" — khoá cứng (K5) | `server/src/cases/cases.ts:2807` (`observer_user_id === userId \|\| quanLyCase`) | tc5/a10-mo-pa-c1 | TC-5 |
| a10 | N1 | GV, mọi vai | Panel việc tay › rời trang sau lỗi lưu; Bàn giao lỗi lưu rồi tải lại | Chữ mất, không hỏi (K5) | chưa tìm | tc1/47c; tc2 (TH-Z) | TC-1, 2 |
| a11 | N2 | GVCN | Công việc › Tất cả, bước SOS xong | Dòng xong ghi người là GV lớp dù TVV làm, tên cứng "Phối hợp SOS", không HV; cùng HV 2 dòng (N139, N269 ②, K8) | `server/src/phanTich/viecDaXong.ts:229-230` (`owner: r.giao ?? r.owner`, `tieuDe: 'Phối hợp SOS'`, `hv: null`) | tc2 (dòng "Tất cả") | TC-2 |
| a12 | N2 | TVV, GV, Head (menu, Tổng quan, Người quá hạn) | Công việc › tab / đầu nhóm Trao đổi với PH, Thi thật, Vi phạm, Chuyển lớp | Đếm theo HV trong dòng gộp: "Trao đổi với PH 19 việc" có 8 dòng, "Thi thật 13" có 5, "Vi phạm 6" có 3 (S11, N269 ⑤ mới sửa PA / KQ PA) | `shared/domain/tongQuan.ts:64-69` `donViDem` tách theo `khoaDemCu`, trừ mục PA | tc7/d17-u66-tab0, d17-u29-tab0 | TC-7 |
| a13 | N2 | Head, GĐCN | Công việc, mở việc bằng link / chuông | Số đầu trang và tab đổi khi mở một việc (Head 11→13; GĐCN 9→17, "Ý thức & phối hợp" 3→11), mất chữ "quá hạn" | nghi `HoTroHocVienTab.tsx:151`, `:261`, `:796` (phạm vi đổi theo việc mở) | tc1/13a, 14a, 18b-*, 18c-* | TC-1 |
| a14 | N2 | GVCN | Nhóm SOS | Đầu nhóm "2 việc · 2 xong" khi có 4 dòng; dòng "3/4", Tuyến "Xong 4/5"; việc chính xong vẫn "3/4" | chưa tìm | tc2/19a, 24a | TC-2 |
| a15 | N2 | CX, GĐCN (2 chi nhánh) | Menu / đầu trang / Tổng quan | Công việc tự lọc một chi nhánh (menu 10, 14 việc), Tổng quan "Tất cả" 23 việc; menu đổi theo bộ lọc 7 ↔ 15 | chưa tìm | tc7/wed-cx33-tatca, wed-cx33-tongquan; tc2/80c | TC-2, 7 |
| a16 | N2 | GV, Head | Panel nhóm Xác nhận cả nhóm | Đếm PA mà ghi HV: "4/4", "4 HV" (thật là 3 HV / 4 PA); xong vẫn "còn 3 / 3 HV", HV không ✓ | chưa tìm | tc4/a47 | TC-4 |
| a17 | N2 | GV | Panel nhóm Kết quả PA | Lưu xong một Case không có dấu tiến (không ✓ cạnh HV, vẫn "còn 2 / 2 HV") — N266 | chưa tìm | tc7/mon-gv29-kqpa-hv1-sau-hv1 | TC-7 |
| a18 | N2 | GV | Khối PA | "n / 3 PA đang chạy" đếm cả PA chờ Head duyệt và chưa xác nhận | `server/src/cases/cases.ts:2768` (planned + started) | tc4/a11b, a54; tc3/17 | TC-3, 4 |
| a19 | N2 | BPXL | Việc "Nhận thông tin · Đổi GV" | Head đổi GV rồi đổi lại trong ngày: việc BPXL vẫn mở, vẫn ghi đổi cũ (N73 ①) | `server/src/classes/phanCongGv.ts:194-219`, `:239` — `ntThay` chỉ gồm dòng `cho`, dòng đã áp `da_ap` bị bỏ qua | tc6/16-bpxl-viec-doi-gv | TC-6 |
| a20 | N2 | GVCN lớp mới | Chuông | Tin "TVV đã báo PH **vi phạm**" cho việc Chuyển lớp / Kết quả Final | `server/src/yThuc/baoPhTvv.ts:778` điều kiện `gvcnVp` thiếu `x.measure_id != null` | tc7 (tin 12520 bản chép) | TC-7 |
| a21 | N2 | Head | Sự kiện HV › Quay lại học | Việc "Lộ trình" quay về với hạn 10/12 → quá hạn ngay lúc sinh | chưa tìm | tc6/25-u1-hoso | TC-6 |
| a22 | N2 | Head, GVBM | Hồ sơ HV / Công việc / phiếu Bàn giao | Cùng bàn giao: hồ sơ hạn 20/12, Công việc 13/12 quá hạn; phiếu "0/15" khi lớp 14 HV | chưa tìm | tc6/02-hv49-ho-so-full, 05-head-lop33, 38-head-lop33-da-ket-thuc | TC-6 |
| a23 | N2 | Head | Hồ sơ HV sau Quay lại học | Khối đầu hiện Final lớp trước "3/4 môn · lớp … (đã chuyển)", bảng dưới "Chờ 4 môn" | chưa tìm | tc6/23-head-hv49-sau-quay-lai | TC-6 |
| a24 | N2 | GV 11 | Phiếu Bàn giao sau kết thúc lớp | "Bàn giao W, GVCN cho …" vẫn mở dù 0 HV (K3) | chưa tìm | tc6/g1-u11-Hsltrnh2 | TC-6 |
| a25 | N2 | BPXL | Dòng Đổi GV | Cột HV ghi số môn ("1 HV", "2 HV"); dòng nằm dưới nhóm "Chuyển lớp" | chưa tìm | tc6/a1-u75-Hsltrnh1, a3-u75-Hsltrnh2 | TC-6 |
| a26 | N2 | GV 5, Head, QT | Link việc Kết quả PA của Case đã xong; GVCN mở link Case | 404 "Không tìm thấy việc." cho mọi vai, kể cả người phụ trách; GVCN 403 (N251 ①) | `server/src/routes/index.ts:768`; web `HoTroHocVienTab.tsx:483–496` | tc3/23, 12-u*, 66-u35-link-viec-1845 | TC-3 |
| a27 | N2 | GV 5 | Panel Kết quả PA của Case đã hoàn thành | Vẫn form bắt buộc + "Kết quả PA chưa chốt · Lưu nháp · Lưu" (K8) | chưa tìm | tc3/23 | TC-3 |
| a28 | N2 | GV 21 | Panel Case đã xong › Tuyến | Tuyến "Xong 0/2", bước TVV / GVCN vẫn quá hạn | chưa tìm | tc5/d4-mo-lai-case-xong-c1 | TC-5 |
| a29 | N2 | Người giao, Head | Việc tay đã Dừng hẳn | Tuyến "Xong 2/2 ✓"; dòng "○ Chưa hoàn thành" + "Dừng hẳn" gạch ngang (K8) | chưa tìm | tc1/35b | TC-1 |
| a30 | N2 | Head | Chuông việc tay | Hoàn tác "Hoàn thành" không rút tin "Xong"; một việc Head nhận 3 tin "Xong" | chưa tìm | tc1/16c, 53, 16-chuong-35 | TC-1 |
| a31 | N2 | GV 13 | Yêu cầu của tôi | Đầu nhóm "1 bị từ chối", mở ra rỗng | `server/src/duyet/yeuCau.ts:500` đếm mọi phiếu từ chối; `web/src/modules/duyet/YeuCauCuaToi.tsx:111–112` ẩn phiếu "cùng HV / lớp" — việc tay không có HV nên mọi đề nghị là "cùng" | tc1/26b, 27a, 27c-* | TC-1 |
| a32 | N2 | GV 5 | Yêu cầu của tôi (PA) | Dòng "Kết quả" trống dù Head đã duyệt | chưa tìm | tc4/a20 | TC-4 |
| a33 | N2 | GV 5 | Nhật ký Case | "Chưa có thay đổi nào" dù vừa thêm và xoá PA | chưa tìm | tc4/a30 | TC-4 |
| a34 | N2 | GV cũ | Đổi phụ trách Case | Người cũ không được báo; dòng `support:<case>` còn trong Công việc người cũ | chưa tìm | tc3/67-1280-gv5-pa-nhom | TC-3 |
| a35 | N2 | QT | Panel việc tay, QT hoàn thành thay | Tuyến ghi "Thực hiện — Bạn" (QT) thay người phụ trách | chưa tìm | tc1/42c | TC-1 |
| a36 | N2 | GV 5 | Dòng việc đã xong | Vẫn "Hạn ⚠ 12/12/26" đỏ | chưa tìm | tc3/08 | TC-3 |
| a37 | N2 | GV | Tìm Tutor (Kết quả PA) | Gợi ý cả GV chi nhánh khác, chọn nhầm không cảnh báo | chưa tìm | tc5/a1-tutor-goi-y | TC-5 |
| a38 | N2 | GV | PA Bổ trợ lần cuối | Không có ô Mini Test (N131 ③) | chưa tìm | tc5/h1-bo-tro-c1 | TC-5 |
| a39 | N2 | Head | Speaking, lọc chi nhánh Monbay | Vẫn hiện lớp BC | chưa tìm | tc1/01 | TC-1 |
| a40 | N2 | TVV ngoài chi nhánh | Mở link việc | Toast "Vai trò của bạn không có khu Công việc." (sai lý do) | `server/src/routes/index.ts:230` một câu chung | tc1/41-66 | TC-1 |
| a41 | N3 | GV | Panel việc tay › Đóng | Hộp "Bỏ chữ đang gõ?" hiện dù Kết quả đã lưu; "Bỏ chữ, đóng" không bỏ chữ | `KhoiGiaoViec.tsx:534` cờ "đang sửa" không tắt sau lưu | tc1/29a, 29b, 29c | TC-1 |
| a42 | N3 | BPXL | Việc tay đã dừng | ⋯ mở menu rỗng (K4) | chưa tìm | tc1/35c, 37-88 | TC-1 |
| a43 | N3 | GV, GĐCN | Hàng tab Công việc 1280 / panel mở; tiêu đề PA | Xuống 2 dòng (K9) | — | tc2/80a; tc1/18b-*, 35b; tc4/a10, a11b | TC-1, 2, 4 |
| a44 | N3 | GV | Panel nhóm Kết quả PA | Cuộn form thì cột danh sách HV trống (1280, 1440) | chưa tìm | tc5/k1-1280-pa-mo-c1, a13-sau-tai-lai | TC-5 |
| a45 | N3 | GV, Head | Thẻ PA / toast | "Đề nghị Head xoá PA" bị "Nháp kỳ này" đè; toast xoá kết quả đè nút "Ghi kết quả" | — | tc5/a10-mo-pa-c1, b3-head-xoa-kq-hoi | TC-5 |
| a46 | N3 | GĐCN | Dòng phụ việc chính SOS sau "Quay lại việc chính" | "Meeting CX/GĐCN (sau Mock) · HV" thay mã tuần (K7) | — | tc2/18b | TC-2 |
| a47 | N3 | GVCN | Việc con thêm tay | Nhảy tab Vận hành, danh sách trái trống; "Khác · Dài hạn" khi đã có hạn (Lộ trình mới cũng thế); panel con lộ nút Hoàn thành + ô hạn của việc chính (K8) | — | tc2 (dòng việc con tay), 04b | TC-2 |
| a48 | N3 | Head | Công việc, đổi phạm vi "Tất cả" | Tab nhảy về Chấm bài | — | tc2 (dòng Head) | TC-2 |
| a49 | N3 | GV | Chân panel Hoàn thành Case | Hai nút "Đóng" | — | tc3/21 | TC-3 |
| a50 | N3 | GV | Panel một HV Kết quả PA | Khối "Kết luận" rỗng (K8) | — | tc5/s5-564-c1 | TC-5 |
| a51 | N3 | GV | Bàn giao / ô hạn | Ô hạn điền sẵn, con trỏ ở cuối, gõ ngày mới bị nối | — | tc2 | TC-2 |

## b. UI / UX (khó, thừa, thiếu — không sai luật nhưng người dùng vấp)

| # | mức | vai | màn | điều thấy | đề xuất của agent | ảnh | TC |
|---|---|---|---|---|---|---|---|
| b1 | N3 | GV, chuông | Case: chuông / danh sách / nút | Một việc ba tên: "Xác nhận Case" / "Mô tả Case"; "Đề nghị Head xoá Case" / "Xin xoá"; "Đề nghị hạn mới / đổi hạn / Duyệt hạn"; "Đề xuất PA khác" 3 tên; "Ghi kết quả PA" / "Kết quả cuối"; một kết quả hai tên kỳ "Kỳ W1–W2 DEC" / "KQ W3 DEC" (K6) | một tên mỗi thứ; kết quả gọi theo kỳ | tc3/10-*, 11-chuong, 35; tc1/20a, 21a, 22a; tc4/a11b, a17, a53; tc5/a12-sau-sua | TC-1, 3, 4, 5 |
| b2 | N3 | mọi vai | Chú thích tĩnh / dòng lặp | "Quy chế Không cần theo dõi…", "Chỉ … làm được việc ở Case này" (TVV), câu chặn "Ghi Kết quả trước khi Hoàn thành." 2 lần (`KhoiGiaoViec.tsx:374`, `:574`), "Nhận xét *" + "(bắt buộc)", ba dòng "Không có quyền" cùng ý, "Đang ở <tên việc>" lặp (K6) | bỏ | tc3/15-u69, 27–29; tc2/55a, 74a; tc6/40-ngoai-cn-tvv82-hv62; tc1/40d | TC-1, 2, 3, 6 |
| b3 | N3 | GV, Head | Ô lưu ngay thiếu "· Hoàn tác" | Mô tả Case "✓ Đã lưu"; "Mở lại" Case; "Rút lại" đề nghị xoá; sửa nội dung PA; Sửa kết quả PA; toast BPXL thiếu "✓"; toast tạo Case của GVCN (K5) | thêm "✓ Đã lưu · Hoàn tác" tại ô | tc3/08, 26-mo-lai-bam, 46, 52-xong; tc4/a24, a25; tc5/a12-sau-sua; tc7/wed-bpxl75-xong | TC-3, 4, 5, 7 |
| b4 | N3 | GĐCN | Hộp "Dừng việc" việc tay | Còn 4 chip trạng thái (thiết kế 6.8 đã bỏ); chip "Trong kỳ"; ⋯ "Sửa nội dung / Thêm mô tả / Thêm việc con" (N226 ⑧ đã bỏ) | theo thiết kế 6.8 | tc1/34a, 06c, 10a; `MgmtTasksPage.tsx:217–220`, `:248` | TC-1 |
| b5 | N3 | Head | Vừa giao việc tay | Tab Vận hành "Của tôi" báo "Không có việc quản lý nào của bạn"; phải bấm "Của GV" | Vận hành gồm cả việc mình giao; lọc nhanh "Tôi giao" | tc1/07-* | TC-1 |
| b6 | N3 | BPXL, GVCN | Việc tay | Không ở tab mặc định, phải sang Vận hành | việc tay hạn gần vào tab mặc định | tc1/28-88-* | TC-1 |
| b7 | N3 | Head, GV | Ô chọn người | Ghi vai phụ ("Giáo viên", "Admin"); GĐCN chọn được người chi nhánh khác; gõ tên vẫn hiện "Tôi" | vai chính, người cùng chi nhánh lên trước | tc1/03, 03b, 17b | TC-1 |
| b8 | N3 | GV | Kết quả PA | Form "Điều chỉnh" hai ô cùng tên "Nội dung"; ô số buổi trống báo "Từ 0 đến 60 buổi"; câu "Không lưu được" giữa form, không thấy khi bấm Lưu ở chân; bấm chữ "Lưu xong thì hoàn thành Case" không tick | sửa nhãn, câu cạnh nút Lưu, nhãn bấm được | tc5/a3b-dieu-chinh-c1, a1-luu-trong, c1-loi-luu, d2-tick-hoan-thanh | TC-5 |
| b9 | N3 | GV | Nhóm Kết quả PA | Danh sách HV không có dấu nháp (N98); mở lại thì HV đã xong biến mất, mẫu số 6/6 → 5/5; Hoàn tác không đưa chữ về form | giữ HV đã xong (mờ, ✓) | tc5/a5-sau-luu-nhap, a3b-hv-tiep, a3-sau-hoan-tac | TC-5 |
| b10 | N3 | GV | Dòng nhóm Công việc | Nhãn "S3" khi Case bên trong SOS 2; hạn kỳ cũ cho kỳ mới; cột "Chi tiết" mỗi dòng một kiểu; "PA đang chạy · còn 2/2 HV" khi chưa tới hạn | nhãn đúng, hạn gần nhất đang mở | tc5/s8-u31-bcft54-c0, a8-pa-dang-chay-c0 | TC-5 |
| b11 | N3 | GV | Xác nhận PA đã xong mở lại | Form vẫn chế độ sửa, nút "Xác nhận PA" bấm lại được; PA đang chạy mở form Kết quả bắt buộc khi kỳ chưa mở | hiện dạng đã chốt + Sửa | tc3/26, 20 | TC-3 |
| b12 | N3 | GVCN | Tạo Case | Kỹ năng GVCN chọn sẵn → dễ "Tạo 2 Case"; chọn 1 kỹ năng không hiện "phụ trách: …"; toast có "Thêm PA" GVCN không làm được | hiện "tới: {GV}", không chọn sẵn | tc3/52-* | TC-3 |
| b13 | N3 | GV | Panel Case mở từ chuông / panel một HV / panel nhóm / vi phạm GVCN / phiếu bàn giao người nhận | Mỗi chỗ một khung, khác nút (N251) | một khung, một nút Hoàn thành cùng chỗ | tc3/53; tc5/s5-564-c1; tc2/50a, 50b, 76a | TC-2, 3, 5 |
| b14 | N3 | GVCN, TVV | Mở link nhóm việc của GV | "Bạn chỉ xem được việc của mình", phải đi 4 bấm qua trang HV | mở dạng chỉ xem | tc5/g1-gvcn46-nhom-u31, g1-tvv82-nhom | TC-5 |
| b15 | N3 | GV, Head | Khôi phục Case / PA đã xoá | Chỉ ở "Cấu hình hệ thống › Đã xoá" (Head / QT); trang HV, Lưu trữ không có lối; GV người xoá không có chỗ | thêm Case / PA vào Lưu trữ › Đã xoá + dòng "1 Case đã xoá · Khôi phục" ở trang HV | tc3/37–43, 64-quan-tri-da-xoa-u35; tc4/a32, a33, a34-u5, b06, b07 | TC-3, 4 |
| b16 | N3 | Head | Thẻ yêu cầu Không cần theo dõi / Xin xoá | Không có mô tả Case → +2 đổi trang mỗi yêu cầu | thẻ hiện nguyên nhân + mô tả + PA đang chạy | tc3/32 | TC-3 |
| b17 | N3 | Head | Đường làm thay Kết quả PA | ~6 bấm mới tới form | ô tìm HV / lớp ở "Của GV" | tc5/s6-u35-cuagv, b1-head-hv | TC-5 |
| b18 | N3 | Tin chuông | Nội dung tin | Không ghi tên HV / lớp / việc / kỹ năng / MT ("Đề nghị đổi hạn", "Xin xoá · … · Đã duyệt", "Việc mới · GV Writing kèm thêm 2 buổi", hai tin SOS 1 trông như trùng) | thêm "· HV · lớp · MT" | tc1/23b, 24d; tc3/37; tc2/34b, 37a; tc7/d17-u5-chuong | TC-1, 2, 3, 7 |
| b19 | N3 | Mọi vai | Dấu hạn | Vàng "○" giống nhau cho "sắp tới hạn" và "hôm nay" | "hôm nay" đậm hơn | tc1/44-ngay20-13, 45a | TC-1 |
| b20 | N3 | Head | Hai hộp xác nhận liền nhau khi kết thúc lớp còn HV; câu đầu hồ sơ HV tạm dừng ngược nghĩa ("mọi hạn đang dừng" / "Việc cũ dừng hẳn") | gộp một hộp; giữ một câu đúng luật | tc6/36-head-ket-thuc-lop-hop, 37b-head-xac-nhan-lan-2 | TC-6 |
| b21 | N3 | GV, Head | Ô tìm Công việc | Gõ tên HV không khớp dòng nhóm / cả lớp có HV đó | khớp cả dòng nhóm | tc6 | TC-6 |
| b22 | N3 | Hai phiên | Báo "Người khác vừa sửa" | Không cho xem chữ người kia vừa ghi; Thử lại đè chữ người kia | hiện chữ người kia cạnh chữ mình | tc2; tc1/49b | TC-1, 2 |

## c. Logic workflow + khối lượng (cần chủ SP quyết)

Mỗi dòng: khuyến nghị của agent (chưa duyệt). Mã luật để PTA tra `plan.md` 1.6.

| # | mức | vai | việc | hiện trạng | khuyến nghị | ảnh | TC |
|---|---|---|---|---|---|---|---|
| c1 | N1 | Head, GVBM, TVV | Tạm dừng / Quay lại học | Tạm dừng đóng Case L/R (N11 chỉ cho dừng hạn) và huỷ quyết định chuyển lớp đã chốt; quay lại mặc định về lớp cũ tuần cuối → HV SOS 2 không còn Case, kẹt một mình, bị "Kết thúc học" theo lớp | Tạm dừng chỉ dừng hạn Case / PA và treo quyết định chuyển lớp; quay lại vào lớp đích nếu tuần bắt đầu đã qua | tc6/20-head-hv49-tam-dung-hop, 23-head-hv49-sau-quay-lai, 24-head-lop33-sau-quay-lai, 34-head-hv49-sau-21-12 | TC-6 |
| c2 | N2 | GVCN, TVV, Head | Việc chính SOS / Lộ trình mới | Rời danh sách khi người giữ xong phần mình (N206 Q3) → tuyến 4/4 xong mà việc chính mở mãi; TVV đầu trang "0 việc" dù bước của mình quá hạn | Tuyến xong hết thì máy tự khép việc chính (Hoàn tác + lịch sử); hoặc đưa lại danh sách "Tuyến xong · chờ đóng" | tc2/05b, 06a, 64a | TC-2 |
| c3 | N2 | Mọi vai | Luật tin chuông chung | Không đều: SOS xong không báo ai, Lộ trình mới báo 11 người; vi phạm giao việc, PA cần duyệt, Head ghi / xoá kết quả GV, người thực hiện PA, việc bàn giao mới, TVV khi HV đổi trạng thái — không có tin; người theo dõi nhận mọi tin việc tay; "Có kết quả / bỏ hoàn thành" Trao đổi với PH tới 6–7 người (~30 tin / tuần / CX) | Một luật: báo người nhận việc mới; báo người giữ việc chính khi bước con xong; báo người giao khi xong; người theo dõi chỉ Xong / Dừng / quá hạn; không báo cả danh sách theo dõi (N209) | tc2/39a, 68a; tc4/a12-u35; tc5/c-gv31-sau-head-xoa; tc6/a1-u29-chuong, c2-u73-chuong; tc7/mon-head60-chuong; tc1/12-chuong-33 | TC-1, 2, 4, 5, 6, 7 |
| c4 | N2 | Việc máy chuyển tới người kế | CX sau khi BPXL xếp lịch; Báo cáo PH mở thứ 2 | Không có tin, chỉ số menu tăng | Giữ như hiện tại (N206 Q5) và ghi thành luật | tc7/wed-bpxl75-xong | TC-7 |
| c5 | N2 | GV, GVCN, GĐCN | Speaking chấm chung | 25–38 dòng đỏ mỗi ngày không vào số nào; đầu trang có câu tĩnh "chưa gồm Speaking chấm chung" | Thu thành một dòng "Speaking chấm chung · n bài", bỏ câu tĩnh | tc7/d27-u32-tab0 | TC-7 |
| c6 | N2 | GV được chọn, GV phụ trách | Ô "người thực hiện" PA | Người được chọn không có tin, không mở được HV, không nhận việc Kết quả PA | Hoặc người đó nhận tin + việc + quyền xem HV, hoặc bỏ ô chọn | tc4/b02, b04 | TC-4 |
| c7 | N2 | GĐCN, CX (nhiều chi nhánh) | Bộ lọc chi nhánh | Che việc quá hạn chi nhánh khác (11 việc "ghi kết quả họp" của CX bị giấu); ô tìm không ra | Menu + đầu trang luôn đếm mọi chi nhánh; mặc định "Tất cả"; bộ lọc chỉ lọc danh sách | tc2/80c; tc7/wed-cx33-tatca | TC-2, 7 |
| c8 | N2 | GV, Head | Bỏ hoàn thành / Mở lại | Máy tự dời hạn (05/12 → 20/12; 13/12 → 20/12; → 28/12) không nói gì; hạn việc con còn mở cũng đổi (đối chiếu N86) | "Hạn dời … · Hoàn tác" tại ô hạn / trong toast (đã có ở Việc để sau PR-36b (c)) | tc2; tc7/fri-tvv66-molai | TC-2, 7 |
| c9 | N2 | GVCN, Head | Một HV 2 SOS mở cùng lúc | MT2 W2 SEP và MT3 W1 NOV cùng mở, 2 dòng (N139) | Lượt mới mở thì lượt cũ tự khép ("Thay bởi MT3") | tc2; tc7/d17-u5-chuong | TC-2, 7 |
| c10 | N2 | GV lớp cũ | Case "chờ khép" của HV đã lên FT | Vẫn sinh việc Xác nhận; xác nhận xong máy đóng ngay (9 bấm + 3 tin cho nhóm 3 HV, kết quả bị bỏ) | Không sinh Xác nhận, chỉ "Khép Case" hoặc máy tự khép (N140); nếu giữ thì Hoàn tác phải mở lại được | tc3/48, 49, 11-chuong | TC-3 |
| c11 | N2 | GVCN, GV phụ trách | Quyền GVCN với Case kỹ năng GV khác | Máy cho sửa, màn ghi không | GVCN chỉ xem, góp ý qua Bình luận | tc3/15-u39 | TC-3 |
| c12 | N2 | GV 29, 27, 33 | Bàn giao chồng | Đổi GV ở lớp tuần cuối đã có bàn giao cuối khoá → phiếu thứ 2 cùng HV cùng môn (2 × 14 HV, +28 góp ý); HV vào lớp B rời sau 3 phút → 3 GV lớp B vẫn phải bàn giao | Không sinh bàn giao đổi GV cho HV đã có lệnh cuối khoá; HV quay về nguồn trước buổi học ở B thì bỏ bàn giao B (như N255) | tc6/a1-u29-Hsltrnh2, d2-u21-Hsltrnh1 | TC-6 |
| c13 | N1 | Head | Hoàn tác chuyển lớp / Kết thúc học | Chuyển lớp chỉ Hoàn tác trong hộp; Hoàn tác Kết thúc học một HV tự mở lại cả lớp đã kết thúc | "Hoàn tác chuyển lớp" ở dòng "Đã chuyển" như Tạm dừng; hỏi trước khi mở lại lớp | tc6/32-head-hv62-menu-sau-chuyen | TC-6 |
| c14 | N2 | Head | Vi phạm của HV vừa chuyển lớp | Việc ở GVCN cũ (N140 / N83), hạn quá 12/12 tự thành 21/12 | Giữ ở GVCN cũ nhưng không tự dời hạn | tc6/d1-u29-thcphihp2 | TC-6 |
| c15 | N2 | Head, GV | Việc tay: ai được Dừng hẳn / đổi người / bật Khẩn cấp | GV tự dừng, tự đổi người, bật Khẩn cấp việc Head giao | Giữ chuyển việc nhưng báo người giao; Khẩn cấp chỉ người giao / quản lý; mở lại luôn được (a4) | tc1/43a–c, 50a–c | TC-1 |
| c16 | N3 | Head, GV | Việc tay | Giao nhiều người một lúc; việc con bắt buộc chọn người + hạn −1 ngày; "Bỏ hoàn thành" không lý do; việc tay quá hạn không có chuông | Giữ 1 người; việc con mặc định người nhận việc chính; đổi chữ "Mở lại"; một tin "Quá hạn" ngày đầu | tc1/30a, 31a, 14a | TC-1 |
| c17 | N3 | GV | Kỳ PA lệch trong cùng nhóm | HV kỳ W2–W3 và W3–W4 chung dòng, có kỳ chồng | Nhóm chỉ gộp HV cùng hạn | tc5/f1-2712-ds, f2-2712-nhom | TC-5 |
| c18 | N3 | GV, GVCN, Head | Ai kết thúc PA sớm | GVCN có "Kết thúc sớm…", GV chỉ có đường "HV vắng", Head có ở Quyết định | Chốt danh sách vai, cùng một chỗ bấm | tc5/g2-gvcn46-hv318, g2-gv31-hv318, e2-ket-thuc-pa-c1 | TC-5 |
| c19 | N3 | Head | Đổi phụ trách việc chính SOS | Không đổi được, chỉ qua đổi GVCN lớp | Cho đổi ngay ở ô Phụ trách (K4) | tc2 | TC-2 |
| c20 | N3 | Tutor, GV | Người dạy Tutor ghi nội dung buổi | GV phụ trách ghi hộ | Giữ như hiện nay | tc5/c-u59, g3-tutor59-pa | TC-5 |
| c21 | N3 | Head | PA quy chế SOS 3 | Không có "Đề xuất PA khác" (SOS 1 có) | Làm giống nhau | tc4 | TC-4 |
| c22 | N3 | Mọi vai | Tin "Có kết quả" / "Đã duyệt" mở hồ sơ HV hoặc Yêu cầu của tôi | Không mở việc / PA | Mở thẳng panel việc / PA | tc7/mon-head60-chuong-bam; tc4 | TC-4, 7 |

### Khối lượng (một tuần, TC-7 đo + các nhóm khác đo từng việc)

| vai | việc / tuần | số bấm (đo hoặc ước) | đổi trang | lặp / máy làm thay được / thừa |
|---|---|---|---|---|
| GV bộ môn | 35 (32 dòng) | ước ≥ 200; Kết quả PA 4–7 bấm / PA, nhóm 6 HV × 1–2 PA = 30–60 mỗi 2 tuần | 0 | Kết quả PA cùng PA nhiều HV (N266 đã chọn không gộp); 7 Báo cáo PH cùng ngày |
| GVCN | 36 + 25–27 dòng Speaking không đếm | ước ≥ 150; xử lý RP1 3; xác nhận bàn giao 4 (+1 trang); thêm việc con tay ~10 (+1 trang) | 0–1 | khép SOS lượt cũ (máy làm được); Báo cáo PH lớp đã kết thúc (thừa) |
| TVV | 31 trên số (16 dòng) | ~95; Trao đổi với PH 3 + gõ (vi phạm: phải Hoàn thành 2 lần vì a1) | 0 | Thi thật 13 HV |
| Head | 35 (một chi nhánh), 49–53 mọi chi nhánh | duyệt 1 yêu cầu 4–5 (+2 trang xem mô tả); khôi phục Case 4–5 (+1–2 trang); ghi thay KQ PA ~6 + 4–7 | 0–2 | tin "Có kết quả" gần như ngày nào |
| GĐCN | 15 + 38 dòng Speaking | ghi kết quả họp ~5 (phải đổi bộ lọc) | 0 | 38 dòng Speaking đỏ; một HV 4 dòng Mock |
| BPXL | 8 → 7 | 3 / việc → ~24 | 0 | 5 "Xếp lịch họp" giống nhau → "Xếp lịch cả n HV" (~15 → 4 bấm) |
| CX | 22–23 (thấy 9–14 nếu không đổi chi nhánh) | ~45 | 1 | ~30 tin "Có kết quả" / tuần |
| GV bộ môn | ghi vi phạm | ~7 | 2 | form nên nói việc tới GVCN nào |
| GV lớp cũ | Xác nhận Case nhóm 3 HV đã lên FT | 9 + 3 tin | 0 | thừa cả việc (c10) |

## d. Ngoài luồng (tốc độ, dữ liệu)

| # | điều thấy | ghi chú | TC |
|---|---|---|---|
| d1 | `GET /my-work` 1451 ms, 1242 câu SQL; hai câu phân công mỗi câu 646 lần / request | Nghi `server/src/classes/banGiao.ts:779-784` (`viecBanGiaoGoc` khi `phanCongDaNap()` chưa nạp) + `server/src/permissions.ts:257-263`. Mới đo một lần (có thể lần đầu sau khi bật). K18 | TC-2 |
| d2 | Mở Công việc gọi `/api/my-work` 2 lần (GV 5, CX 33) | K18, chưa tìm gốc | TC-7 |
| d3 | Tổng quan Head `/tong-quan/v5` 1777 ms, 1324 câu (từ đợt PR-50) | chưa so main | PR-50 |
| d4 | Giờ trong tin theo đồng hồ thật, không theo ngày demo; dời ngày demo làm máy tự đóng yêu cầu / chạy hàng đêm trên bản chép | chỉ ảnh hưởng bấm thử | TC-3, 7 |
| d5 | Tên HV có ngoặc kép thừa (meeting_ket_qua:198) | lỗi dữ liệu | TC-7 |
| d6 | Báo cáo PH tháng vẫn bật cho lớp đã kết thúc; "Lớp của tôi" thiếu lớp chỉ còn việc Case | cần chủ SP xác nhận | TC-7 |
| d7 | Phiếu Bàn giao "Cần lưu ý › Case" liệt kê 4 tên + chữ "Case" trơn; dòng thời gian Lộ trình "chưa có PA" dù có PA Bổ trợ | chưa tìm gốc | TC-6 |

## e. Chưa thử được (gộp)

- Việc tay: lặp lại, Nhân bản, Hạng mục chính thống; dán ảnh; sửa / xoá bình luận; Lead TVV, CX / Admin giao việc; Thùng rác sau 9 giây.
- Tuyến: Head đổi GVCN lớp (bàn giao GVCN cũ → mới); Hoàn tác / thu hồi xử lý vi phạm; Head duyệt RP2; GVCN mới sửa xử lý của GVCN cũ (N268 ①); BPXL làm bước; N255, N261 "2 HV đi 2 lớp".
- Case: bàn giao Case cũ (N140 "Tiếp tục / Dừng hẳn"); S chấm chéo (N8 ③); Head làm thay xác nhận PA; Hoàn tác Hoàn thành Case / Duyệt xoá; Case tạm (N271); khôi phục từ Cấu hình › Đã xoá.
- PA / Kết quả PA: Mini Test (không có dữ liệu); điều chỉnh PA qua Kết quả; hai phiên cùng mở một PA; GĐCN làm thay; chuông Head khi GV đề nghị xoá; hộp hỏi trình duyệt khi F5.
- Sự kiện HV: Học tiếp / Lộ trình mới sau thi thật; khôi phục từ Lưu trữ / Thùng rác; SOS và việc tay đi theo sự kiện; GVBM tự ghi phần môn bàn giao.
- Số đếm: chưa bấm sâu Chấm bài, Báo cáo PH, Mô tả Case, Thi thật / Lịch MT / Xét kỳ vọng, ghi kết quả họp (số bấm trong bảng Khối lượng là ước); Hoàn tác một HV trong nhóm; GV chưa có lớp.
- Ảnh 1280: chỉ TC-1, TC-2, TC-3, TC-5 có một phần.
