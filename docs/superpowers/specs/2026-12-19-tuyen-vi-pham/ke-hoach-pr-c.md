# Kế hoạch PR-C · Một khuôn panel cho mọi loại việc (N293, N280)

Viết 20/12, Opus 5.5 · high (phương án B: Sonnet 5.5 · high). Đã đối chiếu với main sau PR-79 (`48b991d2a`).

Luật: N293 (thắng) · N280 · N289 · N61 · N63 · N105 · N126 · N251 · N267 · N273 · N278 · N282 · N283 · N284 · N294 · N295 ⑱ ⑲ · N296. Sổ tay: K4–K8, K10–K13, K17–K22.

**Cách làm:** một thành phần giữ thứ tự khối, mọi panel chỉ đưa dữ liệu vào. Không migrate.

## 1. Khuôn chung

### 1.1 Hiện trạng: 4 cách dựng khối đầu
| Cách | Ai dùng |
|---|---|
| `BocThan` → `KhungViecChung` | 8 loại việc khung: bước tiếp, thi thật, bổ sung hồ sơ, bàn giao (lớp, môn, đổi GV), chốt lộ trình, xếp lịch MT |
| `KhungChiXem` (việc chưa có bản ghi giao) | kỳ vọng, theo dõi BC, khai bậc, chưa có người, lô vi phạm, mốc thi, dòng lớp Phối hợp |
| Panel tự dựng `KhoiGiaoViec` rồi tự xếp phần sau | 12 panel: TVV báo PH, báo PH nhiều HV, Meeting, Phối hợp, việc chính SOS, việc tay, trả lại, nhắn tin, hỏi tình hình, xử lý, xử lý đã xong, xem việc |
| `KhoiDauCham` | việc chấm / nhập điểm |

Nhóm thứ ba là chỗ lệch: mỗi panel tự quyết thứ tự.

### 1.2 Thành phần mới, đặt trong `congViec/KhungViecChung.tsx`
1. **`KhuonThan`**: chỉ giữ thứ tự, không biết loại việc. Nhận các ô: `dau` · `moTaChinh` · `casePa` · `moTa` · `rieng` · `ketQua` · `tuyen` · `viecCon` · `binhLuan` · `nhatKy` · `cuoi`. Ô rỗng thì không vẽ. Thứ tự viết cứng một chỗ, đúng N293 ①.
2. **`ThanViec`**: nhận `gv` (kết quả `useGiaoViec`), `tuyen`, `rieng`, `onDoi`; tự lấy mọi ô còn lại từ dữ liệu máy chủ rồi đưa vào `KhuonThan`. `KhungViecChung` và 10 panel tự dựng chuyển sang dùng nó.
3. **`chanViec({ onDong, onTiep, xem, luong })`**: dựng chân. Việc thường: Đóng trái, "Việc tiếp ›" phải. Chỉ xem: "Chỉ xem · {người}, Head hoặc QT làm" (dùng `chiXemAi` sẵn có). Việc có luồng: nút của luồng ở bên phải. Nút cao 36.

`NganViecVanHanh` (việc tay, lưu ở `/mgmt-tasks`) và `PanelViecChinhSos` (lưu ở `/phoi-hop-sos/luot/...`) đưa thẳng ô vào `KhuonThan`, vì đường lưu khác. Hình và thứ tự vẫn do một chỗ giữ.

`KhoiGiaoViec` tách làm hai phần đang có sẵn bên trong: khối đầu và khối chữ (`KhoiChu`). Giữ nguyên lưu, xung đột, Hoàn tác, ảnh, Dịch.

`KhuonThan` đặt ở `congViec/KhuonThan.tsx` (tên `KhuonViec` đã bị `ui/KhuonViec.tsx` dùng). `PanelTheoDoiChung` ở `TabTheoDoi` cũng dùng `ThanViec`. Phép kiểm `scripts/kiem-khuon-panel.mjs` chép tay thứ tự đã duyệt, đổi khuôn là đỏ.

### 1.3 Bỏ được
| Bỏ | Ở đâu |
|---|---|
| `PhanMeeting`, thẻ ngày giờ họp, nhánh ba thẻ, `lyDoHop`, `moTaHop` | `PanelMeeting.tsx` |
| nhánh `laMeeting`, `useMeeting` (một request thừa), `moTaMd` | `PanelBaoPhTvv.tsx` |
| hộp `NoiViecChinh` (`.vb-noi`) | `KhoiGiaoViec.tsx`, thay bằng mục "Mô tả việc chính" cùng kiểu |
| `ChanHoanThanh`, `haNutPhu`, `htRieng` (đưa Hoàn thành xuống chân) | `KhoiGiaoViec.tsx`, `KhungPanel.tsx` |
| ô Hoàn thành + chân "✓ Đã báo PH" trong thân | `KhoiEmBaoPh.tsx`, chỉ nhánh việc lẻ; panel nhiều HV giữ (mỗi HV một ô) |
| props `gon`, `anTheoDoi`, `anChu`, `anDoi`, `moTaMacDinh`, `sauDau` nếu không còn nơi gọi | `KhoiGiaoViec.tsx` |

Không có tệp nào bỏ trọn. Nơi nào còn người gọi khác thì giữ, grep trước khi xoá.

## 2. Bảng mọi loại việc
Cột "Đề bài": ✓ = đề bài đã nêu · **thêm** = soát code mới thấy, đề bài chưa nói.

### 2.1 Việc theo khuôn đủ (có ô Hoàn thành)
Lối mở chung: dòng Công việc, link `?viec=`, bước trong Tuyến, việc con của việc chính.

| Việc | Panel | Thứ tự hiện có, chỗ lệch | Sửa | Đề bài |
|---|---|---|---|---|
| Việc tay | `NganViecVanHanh` | lưới thông tin (Trạng thái, Việc chính, Lặp lại, Liên quan) → Mô tả → Kết quả → việc con → Case căn cứ; không "Việc tiếp ›" | vào khuôn; Lặp lại, Liên quan, Case căn cứ giữ ở ô `rieng` (việc tay có từ trước); thêm "Việc tiếp ›" khi mở từ danh sách | gốc |
| Việc con tay của SOS | `NganViecVanHanh` | khối "Việc chính · SOS" có hạn + nút Hoàn thành chen trong thân | Mô tả việc chính + Case → Mô tả việc con; mở việc chính bằng "Quay lại việc chính" | ✓ |
| Việc con tay của việc khác (N283) | `NganViecVanHanh` | chỉ có link việc chính | thêm Mô tả việc chính khi người xem đọc được việc chính | **thêm** |
| TVV báo PH, SOS | `PanelBaoPhTvv` | hộp nổi việc chính, thứ tự Case / Kết quả khác | khuôn | ✓ |
| TVV báo PH, vi phạm | `PanelBaoPhTvv` nhánh `moi` | danh sách vi phạm nằm trong bước Tuyến; chữ GVCN nối vào Mô tả; chân không có Đóng | chữ GVCN + danh sách lên Mô tả việc chính; chân chung | ✓ |
| TVV báo PH, Meeting | `PanelBaoPhTvv` nhánh `laMeeting` | ô Theo dõi riêng + hai thẻ họp có nút Hoàn thành riêng | bỏ nhánh, khuôn; tên "Trao đổi với PH" | ✓ |
| TVV báo PH, kết quả Test | `PanelBaoPhTvv` | như nhánh `moi` | khuôn; bảng điểm giữ ở Mô tả | **thêm** |
| TVV báo PH, chuyển lớp · tình hình · nguồn TVV | `PanelBaoPhTvv` nhánh `laLo` | tự vẽ ô Hoàn thành trong thân, ô "Ngày gọi", chân "✓ Đã báo PH" | khuôn; bỏ ô "Ngày gọi" (N294 ②) | **thêm** |
| TVV báo PH nhiều nội dung / nhiều HV | `PanelBaoPhNhieu` | khối đầu `anChu`, mỗi HV một ô Hoàn thành | chỉ đồng bộ khối đầu, Tuyến, chân; ô từng HV giữ (PR-75, N223), nút "Tuyến ›" giữ ở thẻ | **thêm** |
| BPXL xếp lịch họp (SOS, vi phạm) | `PanelMeeting` | thẻ Ngày họp / Giờ; chữ GVCN nối vào Mô tả | Mô tả một dòng + Kết quả; không Case, không việc chính | ✓ |
| GĐCN / CX ghi kết quả họp | `PanelMeeting` | thiếu Mô tả việc chính + Case | thêm hai mục | ✓ |
| Người không giữ phần nào mở Meeting | `PanelMeeting` nhánh cuối | chồng ba thẻ | mở việc chính | ✓ |
| GVCN meeting với HV, báo BPXL… (Phối hợp SOS) | `PanelPhoiHop` | Mô tả "{tên việc}."; không Case; chân "Đã làm · hồ sơ lớp ›", không Đóng | khuôn; dòng mặc định mới; chân chung | **thêm** |
| Dòng lớp Phối hợp (nhiều HV) | `PanelPhoiHop` bảng | bảng HV, khối đầu chỉ xem | chỉ đồng bộ chân | **thêm** |
| Việc chính SOS | `PanelViecChinhSos` | gần đúng: Mô tả → Case → Kết quả → Tuyến | vào `KhuonThan` | **thêm** |
| GV trả lời tình hình học tập | `PanelHoiTinhHinh` | Mô tả = câu TVV hỏi; không Tuyến | vào khuôn, thêm Tuyến (dữ liệu đã có) | **thêm** |
| BPXL nhận thông tin (chuyển lớp, đổi GV) | `PanelNhanTin` | có việc con thì nhãn thành "Mô tả việc chính"; bảng HV / GV trước Tuyến | nhãn "Mô tả"; bảng giữ ở `rieng` | ✓ |

### 2.2 Việc có luồng sẵn (không ô Hoàn thành, N105)
Phần làm riêng giữ nguyên, nằm ở ô `rieng`. Chỉ đồng bộ khối đầu, Mô tả, Tuyến, chân.

| Việc | Panel | Lệch | Sửa | Đề bài |
|---|---|---|---|---|
| Xử lý vi phạm · đã thực hiện | `XacNhanXuLyPanel`, `XuLyDaXong` | khối vi phạm chen giữa Mô tả; nút trái "Thôi"; "Đã xử lý" không có chân | khối đầu + chân chung; danh sách vi phạm ngay dưới Mô tả | ✓ |
| Vi phạm bị trả lại | `PanelTraLai` | khối đầu bỏ phần đổi người; lời trả lại trước form | khối đầu chung; lời trả lại + form ở `rieng` | ✓ |
| Bước tiếp · thi thật | `PanelSauThi` | khối đầu đã chung; chân có 6 kiểu, có kiểu chỉ một nút "Đóng" ở bên phải | chân chung | ✓ |
| Bàn giao lớp · môn · đổi GV | `BanGiaoPanel`, `BanGiaoGvPanel` | Tuyến từng HV gập trong "Chi tiết"; bàn giao chưa thấy Hạn | hạn lấy từ `hanCua`; bản ghi không có hạn thì hiện "Đặt hạn" như việc tay | ✓ |
| Chốt lộ trình · xếp lịch MT · bổ sung hồ sơ | `PanelChotLoTrinh`, `PanelBoSungHoSo`, `PanelChotNgayThi` | khối đầu đã chung | chỉ chân + dòng Mô tả | **thêm** |
| Case · xác nhận PA · kết quả PA · mini test · nhận case | `NganCase`, `CaseLo` | thân tuyến Case riêng (Case → PA → Kết quả) | chỉ chân; không đụng thân | **thêm** |
| Nhập điểm · chấm Speaking | `PanelNhapDiem*`, `PanelChamSpeaking` | `KhoiDauCham` | chỉ chân + cao nút | **thêm** |
| Báo cáo PH · phân công | `PanelVietBcViec`, `PanelPhanCongMon`, `PanelChonPhuTrach` | khối đầu chỉ xem | chỉ chân | **thêm** |

### 2.3 Việc không có bản ghi giao
Kỳ vọng đầu ra · theo dõi báo cáo · khai bậc · chưa có người · mốc thi · lô vi phạm · thiếu thông tin HV (`PanelXetKyVong`, `PanelTheoDoiBc`, `KhaiBacPanel`, `KhaiBacLoPanel`, `LoYThucPanel`, `SuaThongTinMotEm`, `StudentPlanPanel`). Đề bài chưa nói.

Máy chủ không có dòng nào để gắn Theo dõi, Khẩn cấp, Mô tả, việc con. Muốn đủ khuôn phải tạo bản ghi, tức là migrate. PR-C chỉ đồng bộ chân; đủ khuôn làm ở PR-86, ngay sau PR-C (chủ SP 20/12).

### 2.4 Chỉ xem (`PanelXemViec`)
Đúng khuôn. Đổi chữ chân theo C5; vẫn đọc và viết bình luận.

## 3. Hai phần Mô tả

### 3.1 Mô tả việc chính
`g.viecChinh` hiện chỉ có khi việc con gắn với lượt SOS. Mở rộng thành `{ loai: 'sos' | 'xu_ly', id, moTa, tuDong, coTheSua, viPham? }`.

| | SOS | Vi phạm |
|---|---|---|
| Nguồn chữ | `sosCha` (đã có) | chữ GVCN của đúng lần xử lý: `moTaTuLan`, thứ tự như hiện nay |
| Danh sách | Case & phương án, lấy từ `tuyen.cha.cases` (đã tải sẵn) | danh sách vi phạm + "Trả lại" từng dòng (`g.viPham` đã có; việc họp phải thêm) |
| Ai sửa | `chaSua` (đã chặn 403) | GVCN hoặc người đang giữ việc xử lý + Head / GĐCN / QT: `canManageDiscipline` hoặc `lamXuLyDuocGiao`, trừ CX thuần (`laCxThuan`), cùng luật với SOS |
| Đường lưu | `PUT …/chu` `khoi: 'mo_ta_chinh'` → `suaMoTaCha` | cùng đường, rẽ sang hàm mới `suaMoTaLan` ở `xuLy.ts` |

**Nơi lưu chữ vi phạm: `discipline_measures.note` của đúng lần đó** (Mô tả lần xử lý ở hồ sơ). Một chữ, một nơi: sửa ở việc con thì hồ sơ đổi theo.
- Bẫy 1, chữ che: `moTaTuLan` đọc `viec_mo_ta('xu_ly', …)` trước `note`, nên chỉ ghi `note` thì chữ vừa lưu có thể bị chữ cũ che. Nhưng `ref_id` của dòng này là `student_id`: **một dòng cho cả HV, không phải cho từng lần**. `suaMoTaLan` luôn ghi `note`, và chỉ xoá dòng đó khi đủ **ba** điều kiện, kiểm trong cùng giao dịch:
  1. lần đang sửa là lần mới nhất của HV (không có lần sau ở trạng thái `done` / `cho_duyet` / `da_duyet`);
  2. việc Xử lý của HV không còn mở;
  3. chữ không thuộc một đợt sau đã khép mà không sinh lần xử lý ("Chỉ ghi nhận", "Không xử lý").

  Thiếu một điều kiện thì chỉ ghi `note`, không đụng dòng đó: nó là chữ của đợt khác hoặc chữ GVCN đang viết. Điều kiện 1 và 3 nằm trong một đoạn SQL dùng chung cho đọc và xoá (`MO_TA_TAY_SQL`), để hai bên không lệch nhau. Chữ bị xoá vào lịch sử.

  Điều kiện 3 đã thử trên bản chép, thêm vào `MO_TA_TAY_SQL`: `NOT EXISTS (SELECT 1 FROM violations w WHERE w.student_id = m.student_id AND COALESCE(w.khong_xu_ly_luc, w.ghi_nhan_luc) > m.created_at AND w.created_at <= mt.sua_luc)`. Vế `w.created_at <= mt.sua_luc` giữ chữ riêng của lần cũ: đợt sau khép mà không ai gõ chữ thì lần cũ vẫn đọc ra chữ của mình.

  Điều kiện 2 phải hỏi trạng thái thật (`docViec('xu_ly', …).mo`), không chỉ cột `viec_xu_ly.trang_thai`. HV có vi phạm mới mà chưa ai giao hay sửa gì thì chưa có dòng `viec_xu_ly`, cột trống bị hiểu là đã khép. Khi việc đang mở thật: gọi `damBaoDong` để có dòng `mo`, ghi `note`, không xoá; nhờ vậy lần cũ đọc ra `note` mới, còn ô Mô tả của việc đang mở giữ nguyên.
- Bẫy 2, dòng Bậc: `moTaTuLan` nối thêm "- **Bậc:** …" vào chữ GVCN. `viecChinh.moTa` phải là chữ gốc, không kèm dòng này; nếu không, sửa rồi lưu sẽ ghi dòng Bậc vào `note` và lần đọc sau hiện hai lần. Bậc đã có ở chip dòng 2.
- Bẫy 3, việc chính đã xong: sau khi xoá dòng che, máy chủ phải trả `note` của lần cho panel việc chính đã xong (hiện web tự lấy `m.note` ở `XuLyDaXong`, mà `moTaMacDinh` phía web sẽ bỏ ở mục 3.2).
- **Sửa ngay tại việc Xử lý đã xong** (PTA duyệt 20/12): `suaMoTa` với `xu_ly` rẽ theo trạng thái. Việc đang mở: lưu `viec_mo_ta` như cũ. Việc đã xong: đi qua `suaMoTaLan`, ghi `note` của đúng lần panel đang mở; web gửi kèm id lần, máy chủ kiểm lần đó thuộc HV này. Giữ lịch sử (`viec_giao_lan` trường `mo_ta`, nhật ký), Hoàn tác và 409. Hoàn tác = gửi lại chữ cũ, nên chữ cũ dùng để so là chữ đang hiện, kể cả khi đang đọc từ dòng che.
- **Quyền, một hàm chung cho cả hai chỗ** (PTA duyệt 20/12) = hợp của hai luật, đều tính trên VIỆC CHÍNH: `quyenTuyen` của việc Xử lý (người phụ trách, người đã giao, Head / GĐCN / QT; chỉ khi lần đang sửa là lần mới nhất), hoặc luật ở bảng. Người chỉ giữ việc con (TVV, BPXL, CX, GV bộ môn) chỉ đọc; BPXL không nhận chữ này. CX chỉ sửa được khi chính CX được giao việc Xử lý.
- **Lần đang chờ đổi bậc: chặn ở máy chủ như hồ sơ** (`chanKhiChoDoiBac`, PTA duyệt 20/12; chỗ duy nhất hẹp hơn hiện nay, PTA báo chủ SP). Máy chủ trả `coTheSua: false` kèm lý do; trên màn ô chỉ đọc, ghi "Chờ Head duyệt đổi bậc", không để gõ xong mới báo lỗi. Đề xuất hết chờ (duyệt, từ chối, rút) thì sửa lại được.
- **Đã chạy thử trên bản chép `mig.sqlite`** (20/12; code main `a8b5d7004`, các hàm này giống bản PR-79; phần đổi bậc chạy sau khi migrate bản chép theo `prN282`; bản gốc không đổi):

  | Thử | Kết quả |
  |---|---|
  | Quyền, 140 việc đã xong có sẵn × 85 người | hai luật khớp 908 cặp; không ai mất quyền; luật ở bảng thêm 6 cặp GV |
  | Giao việc Xử lý cho CX, GV khác hoặc TVV; GV khác là người giao | luật ở bảng chặn cả bốn, hàm hợp giữ đủ cả bốn |
  | CX, TVV, BPXL, GV khác không giữ việc chính | hàm hợp chặn cả bốn |
  | Lần 1 → đợt sau "Chỉ ghi nhận", có gõ chữ | **lỗi có sẵn:** việc TVV của lần 1 hiện chữ đợt sau; hai điều kiện đầu cho xoá chữ đó, thêm điều kiện 3 thì hết cả hai |
  | Lần 1 → đợt sau "Không xử lý", có gõ chữ | không hiện nhầm, không xoá nhầm, vì cột `trang_thai` còn `mo` (trước đây ghi ngược lại là sai) |
  | Vi phạm mới, việc đang mở thật, chưa có dòng `viec_xu_ly` | hai điều kiện theo cột vẫn cho xoá → phải hỏi trạng thái thật |
  | Chờ đổi bậc | hồ sơ chặn, việc đã xong vẫn cho sửa; ghi vào `note` lần cũ rồi duyệt thì việc TVV của lần mới không thấy chữ đó |
  | Rút đề xuất đổi bậc | hồ sơ sửa lại được (Head từ chối: chưa chạy, là phép kiểm bắt buộc ở mục 7) |

  Lỗi có sẵn thấy thêm (đợt vi phạm mới có sẵn Mô tả đợt trước): không làm ở PR-C, xem mục 12.
- So chữ cũ trước khi ghi (409 khi người khác vừa sửa), ≥ `MO_TA_MIN` ký tự, để trống = về câu máy, chặn lần đã thu hồi / huỷ / thay.

**BPXL không nhận dữ liệu này từ máy chủ.** Việc `xep_lich` và `nhan_tin` trả `viecChinh: null`, `viPham: null`; Tuyến trả cho người chỉ giữ phần xếp lịch phải bỏ `cha.cases`, chữ GVCN và tên vi phạm; tên việc không mang bậc. `xemGiaoViecChiDoc` lọc thêm `viecChinh`.

**Việc con tay của việc khác:** chỉ trả chữ việc chính khi người xem vốn có quyền đọc việc chính. Không có quyền thì không có mục này.

### 3.2 Mô tả việc con và dòng mặc định
Một hàm ở máy chủ, `dongMacDinh(loai, row)`, tệp mới `server/src/worklist/dongMacDinh.ts`. `dungKhoi` trả qua trường `moTaTuDong` sẵn có, nên mọi lối mở và nút Dịch (`dich.ts`) ra cùng chữ. Web bỏ mọi `moTaMacDinh` tự ghép. Chưa sửa thì không lưu DB. Quyền sửa giữ `coTheSuaMoTa`.

Các dòng trong đề bài làm đúng nguyên văn. Không có bài thi thì bỏ "sau MT4". Loại chưa có trong bảng, đề xuất:

| Việc tự giao | Dòng mặc định |
|---|---|
| TVV · tình hình học tập | Trao đổi với PH về tình hình học tập. |
| Việc khác của GVCN ở SOS | {Tên việc} về SOS 3 sau MT4. |
| Vi phạm bị trả lại | Sửa vi phạm bị trả lại, gửi lại TVV. |
| Bàn giao lớp · môn · đổi GV | Bàn giao {HV / môn / lớp} cho {người nhận}. |
| Bước tiếp | Chốt bước tiếp theo sau thi thật. |
| Thi thật | Ghi kết quả thi thật. |
| Chốt lộ trình | Chốt lộ trình lớp {mã lớp}. |
| Xếp lịch MT | Xếp lịch {MT}. |
| Bổ sung hồ sơ | Bổ sung thông tin còn thiếu của HV. |
| Xử lý vi phạm, đã thực hiện | giữ câu lập sẵn hiện có (N174) |
| TVV · bài Final | Trao đổi với PH về kết quả Final. |
| TVV · báo lại sau khi GVCN sửa | Báo lại PH: xử lý … |
| TVV · vi phạm bổ sung | Trao đổi với PH về vi phạm bổ sung. |
| Họp vi phạm | không ghi bậc |
| Hỏi tình hình | giữ: Mô tả = câu TVV hỏi (N137) |
| BPXL nhận thông tin | giữ câu đang có |

Nhãn: có mục "Mô tả việc chính" phía trên thì "Mô tả việc con", còn lại "Mô tả". Không dựa vào việc có việc con hay không (nguồn lỗi gọi nhầm ở BPXL).

Tên trên panel bỏ " · {HV}" và phần ngữ cảnh, vì HV đã ở dòng 2. Tên người dùng tự đặt (`viec_ten`) vẫn thắng. Tên trong chuông và danh sách chỉ đổi chữ "Meeting CX/GĐCN" của việc TVV thành "Trao đổi với PH".

## 4. Bỏ ô Ngày họp / Giờ
- **Lịch cũ:** cột `meeting_phan.ngay_gio` giữ nguyên. Đọc ở bước "BPXL xếp lịch họp" trong Tuyến, đứng đầu Kết quả ("**Họp 23/12/26 · 18:00**", `chuHop` ở `tuyen.ts`). Bước đóng như mọi bước khác, bấm mũi tên mới đọc (N296 ②).
- **Phải chặn mất dữ liệu:** `xongPhanMeeting` hiện ghi `ngay_gio = null` khi lệnh gửi lên không có ngày giờ. Bỏ ô mà không sửa chỗ này thì bấm Hoàn thành lại sẽ xoá lịch cũ. Sửa: không gửi thì giữ giá trị cũ; có phép kiểm riêng.
- **Dòng phụ "họp 23/12 18:00" ở danh sách Công việc của TVV:** lịch mới không còn giờ để hiện. Lịch cũ vẫn hiện.
- **Tin "Lịch họp đổi":** `suaKhoiChu` khối `ket_qua` của phần xếp lịch **đã xong** bắn `lich_hop` thay cho tin "sửa kết quả". Người nhận: TVV + GVCN như hiện nay, thêm người giữ phần Kết quả họp (GĐCN / CX). Chưa xong mà gõ lại thì không báo. Một lần sửa một tin.
- **Dải "Lịch họp đổi":** BỎ khỏi thân việc TVV (N296 ④). Tin ở chuông, Nhật ký việc họp, và bước họp trong Tuyến ("đổi {ngày} từ {cũ}"). Bỏ luôn `lichHopCua`, bớt một câu SQL.
- Huỷ họp giữ ở ⋯; Khôi phục họp chuyển từ thẻ họp lên ⋯.

## 5. Các mục còn lại của đề bài
- **Tuyến (mục 4):** panel có khối Tuyến thì không có nút "Tuyến ›". Việc con nằm dưới từng bước đã có ở PR-79 (`gopViecCon`, `TuyenViec`, `TuyenViecChinh`, `MucViecCon`): khuôn dùng lại, không vẽ lại.
- **Trả lại (mục 5):** "Trả lại" trên từng dòng vi phạm ở Mô tả việc chính, ô Lý do mở dưới dòng, "Chờ GV sửa" + Rút. Dùng lại `DsViPhamBaoPh`, `KhoiTraLai`; luật N61 không đổi. "Trả lại cả lần xử lý" ở ⋯.
- **Hỏi "Hoàn thành luôn?" (mục 6, chủ SP chốt N294 ①):**
  - Hỏi khi bấm "Việc tiếp ›" hoặc "Đóng", và Kết quả vừa gõ trong lần mở này, có chữ, việc chưa xong, người xem bấm Hoàn thành được. Mọi trường hợp khác không hỏi.
  - Rời ô, Ctrl + Enter, Esc, bấm ra ngoài panel: chỉ lưu. Nút ✕ làm như "Đóng".
  - Hộp nhỏ ngay trên nút vừa bấm: **Hoàn thành** (nút chính, Enter) · Chỉ lưu. Cả hai nút đều đi tiếp: sang việc tiếp hoặc đóng. Esc tắt hộp, ở lại panel; chữ đã lưu từ lúc rời ô.
  - Bấm "Việc tiếp ›" / "Đóng" làm ô mất con trỏ nên ô tự lưu trước: chờ lưu xong mới hỏi. Lưu hỏng hoặc 409 thì không hỏi, không đóng, không sang việc khác, chữ còn nguyên. Hoàn thành hỏng cũng dừng tại chỗ.
  - Làm một chỗ trong `ThanViec`, áp cho mọi `LOAI_HOAN_THANH` và việc tay. Panel nhiều HV không hỏi: mỗi HV một ô Hoàn thành, và đã có "Hoàn thành {n} HV".
- **Bỏ ô "Ngày gọi" (chủ SP chốt N294 ②):**
  - Bỏ ở việc một HV (`KhoiEmBaoPh`), từng HV và Kết quả chung của panel nhiều HV (`PanelBaoPhNhieu`). Ngày báo = ngày bấm Hoàn thành: web không gửi `ngay`, máy chủ tự lấy hôm nay (đã có sẵn). Gọi từ hôm trước thì ghi vào Kết quả.
  - Dữ liệu cũ giữ nguyên, không migrate. Việc đã xong hiện ngày đã ghi (`viec_bao_ph_lan.ngay`), không lấy ngày bấm (`ghi_luc`). Bản chép có 15 / 313 lần báo mang ngày gọi sớm hơn ngày bấm, cả 15 việc đều đã xong.
  - Bẫy: "Mở lại" rồi "Hoàn tác" ghi thêm một lần báo. `PanelBaoPhTvv` gửi lại ngày cũ, `useEmBaoPh` thì gửi hôm nay, nên việc cũ mất ngày đã ghi. Khi gộp về khuôn phải giữ cách của `PanelBaoPhTvv`; vì vậy máy chủ vẫn nhận `ngay`. Mở lại rồi bấm Hoàn thành mới thì lấy hôm nay.
  - Bỏ cả ô "Ngày" ở form TVV của bảng Phối hợp (`BangPhoiHop.tsx`, `FormTvv`), cùng luật (PTA chốt 20/12). Form chỉ còn Nội dung.
- **Vi phạm GV đã rút (chủ SP chốt N295 ⑱, "Thay chỗ bấm hoàn thành thành đã rút mờ mờ là ok"):**
  - Chỗ nút "○ Hoàn thành" ở khối đầu là chữ **"Đã rút"** mờ, không phải nút. Chân cũng không có nút Hoàn thành. Nội dung, bình luận, nhật ký vẫn xem được.
  - "Đã rút" = việc báo PH đang `bo` với một trong các mã: `system_bo_sung_rut` (GVCN bỏ vi phạm thêm), `system_huy` (lần xử lý hết vi phạm), `system_rut` (GVCN rút đề xuất), `system_rut_tinh_hinh` (GV rút tình hình học tập, nhãn trong code đúng là "GV đã rút").
  - Lỗ hiện nay: `ghiKetQuaBaoPh` cho ghi lên việc đã bỏ rồi chuyển sang xong. `system_bo_sung_rut` và `system_rut_tinh_hinh` lọt qua; hai mã kia máy chủ đã từ chối nhưng nút vẫn hiện. Bản chép có 2 việc `system_rut_tinh_hinh`, chưa có việc nào mang ba mã còn lại.
  - Chặn một chỗ, trong `ghiKetQuaBaoPh`, vì mọi đường Hoàn thành đều qua đó (panel, nhiều HV, bảng Phối hợp). Việc do NGƯỜI bỏ vẫn ghi lại được như cũ (RKC-3a).
  - Máy chủ trả cờ `daRut` trong `hoanThanh`, web không tự đoán từ mã. 0 câu SQL thêm.
  - GV khôi phục thì nút trở lại. Hoàn tác rút tình hình và Hoàn tác sửa lần xử lý đã trả việc về `mo` sẵn, không viết thêm đường nào. Lần xử lý đã huỷ khôi phục từ Thùng rác chỉ về "Đã huỷ" (luật sẵn có, `GHI_CHU_KHOI_PHUC_XU_LY`), nên việc cũ vẫn "Đã rút"; muốn tính lại thì GV ghi lại vi phạm.
  - Việc gộp nhiều nội dung: nội dung đã rút ghi "Đã rút", không tích được. Nút đầu panel chỉ thành "Đã rút" khi mọi nội dung đều đã rút. Việc đã xong trước khi GV rút giữ ✓.
- **Mở lại việc: mở ngay (chủ SP chốt N295 ⑲, thay N273 c8 và phần "Mở lại việc" của N275):**
  - Bấm ✓ là mở lại ngay ở mọi loại việc, toast "Mở lại · {việc} · Hoàn tác" (đã có sẵn). Xoá `HopMoLai` ở cả hai nơi dùng: `KhoiGiaoViec` và việc Vận hành (`MgmtTasksPage`: ⋯ Mở lại, dòng "Đã dừng (cũ) · Mở lại").
  - Hộp cũ có báo hạn mới. Bỏ hộp thì ô Hạn vẫn báo "Đã đổi hạn · Hoàn tác" như hiện nay, không thêm chữ.
  - Hoàn tác trả đủ: trạng thái xong, hạn cũ, ngày báo PH cũ (N294 ②), tin "mở lại" rút khỏi chuông.
  - Giữ nguyên hộp hỏi của Mở lại LỚP (N273 c13), không phải việc.
- **Hai hộp không chồng nhau (N294 ① với N295 ㉑, hộp của PR-79):** gõ Kết quả ở việc con cuối rồi bấm Việc tiếp / Đóng → "Hoàn thành luôn?" → Hoàn thành → hộp đóng hẳn → mới hiện hộp "Hoàn thành việc chính?" → trả lời xong mới sang việc tiếp hoặc đóng. Chọn "Chỉ lưu" thì không có hộp thứ hai. Hoàn thành hỏng thì cũng không có. Đã soát trên main `48b991d2a`: hộp này là `HopTuXong` (toàn cục, bật khi máy chủ báo việc chính đã tự xong; chỉ hỏi giữ xong hay "Để mở"), nên panel phải chờ. Cách làm: `HopTuXong` xuất hàm chờ `doiHopTuXong()`, panel gọi sau khi Hoàn thành xong, trước khi sang việc tiếp / đóng.
- **Thiếu Kết quả (mục 7):** chỉ báo khi máy chủ bắt buộc. Hiện chỉ việc báo PH bắt buộc; không thêm điều kiện chặn cho loại khác (K1).
- **Vừa xong:** ngày cạnh ✓, toast Hoàn tác, "Việc tiếp ›". Bỏ chữ xong ở chân.
- **"Đang theo dõi":** cùng kiểu nút cạnh nó (`NutTask.tsx`).
- Nút "○ Hoàn thành" giữ chữ hiện tại; đổi chữ là PR-85.

- **Không pha việc khác cùng tuyến (N296):** thân chỉ có phần của chính việc đó và của việc chính. Việc khác chỉ là một dòng trong Tuyến, mọi bước đóng khi mở panel (`moSan` chỉ còn ở hồ sơ HV). Việc TVV và việc họp vi phạm có danh sách vi phạm hiện sẵn dưới Mô tả việc chính, kể cả một vi phạm, ở mọi trạng thái. Panel nào đã hiện danh sách thì bước Vi phạm trong Tuyến không mở được nữa, tránh hiện hai lần.
- **Đầu panel:** tên việc trần; HV · lớp, chip SOS / bậc ở dòng 2. Việc gộp không chip. Panel việc chính SOS giữ tiêu đề "SOS n · MTn – HV" (L17, chủ SP 07/12).
- **Mở lại rồi Hoàn tác trả đúng hạn cũ:** máy chủ làm (lỗi có sẵn, phép kiểm PRC-12 thấy).
- **Việc đã dừng / bỏ / huỷ họp:** dòng trạng thái ở chân panel.

## 6. Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau |
|---|---|---|
| Hoàn thành / mở lại | khối đầu, chân, hoặc thẻ trong thân | một chỗ: khối đầu |
| Chọn ngày giờ họp | ô riêng | **BỎ** (N293 ③), ghi ở Kết quả |
| Hoàn thành phần họp của người khác ngay trong việc TVV | thẻ họp | **BỎ** khỏi việc TVV; người có quyền mở bước đó ở Tuyến |
| Huỷ họp | ⋯ | ⋯ |
| Khôi phục họp | thẻ họp | ⋯ |
| Trả lại vi phạm | trong bước Tuyến | dòng vi phạm ở Mô tả việc chính |
| Trả lại cả lần | ⋯ | ⋯ |
| Sửa Mô tả ở việc Xử lý đã xong, lúc chờ Head duyệt đổi bậc | được | **CHẶN** tạm, ô chỉ đọc "Chờ Head duyệt đổi bậc" |
| Sửa Mô tả việc chính của SOS | hộp nổi | mục Mô tả việc chính |
| Sửa Mô tả việc chính của vi phạm | mở việc xử lý | tại việc con, đúng quyền |
| Hoàn thành việc chính SOS từ việc con tay | nút trong thân | "Quay lại việc chính" rồi bấm, giữ quyền N284 |
| Mở hồ sơ lớp | nút ở chân "Đã làm · hồ sơ lớp ›" | tên lớp ở dòng 2 (link sẵn có) |
| Chọn Ngày gọi ở việc TVV báo PH (một HV, nhiều HV, form TVV ở bảng Phối hợp) | ô trong thân / form | **BỎ** (N294 ②), lấy ngày bấm Hoàn thành; ngày cũ vẫn hiện |
| Hoàn thành việc có vi phạm GV đã rút | bấm được, việc thành xong | **BỎ** (N295 ⑱), chữ "Đã rút" mờ; GV khôi phục thì nút trở lại |
| Mở lại việc đã xong / đã dừng | hộp hỏi ở panel dùng khối đầu chung và việc Vận hành | mở ngay, toast Hoàn tác (N295 ⑲) |
| Gõ Kết quả rồi bấm Việc tiếp / Đóng | lưu rồi đi luôn | lưu, hỏi "Hoàn thành luôn?" (N294 ①) |
| Bỏ việc / Đề nghị bỏ, Dịch, ảnh, Khẩn cấp, đổi người, hạn, theo dõi, + Việc con, bình luận | có | giữ |
| Việc tiếp ở việc tay | không có | có, khi mở từ danh sách |
| Dải "Lịch họp đổi" trong việc TVV | dải trong thân | **BỎ** (N296 ④), đọc ở chuông, Tuyến |
| Đọc danh sách vi phạm ở việc TVV | mở bước trong Tuyến | hiện sẵn (N296 ③) |
| Bỏ việc / Đề nghị bỏ ở việc TVV, chuyển lớp | nút trong thân | ⋯ đầu panel |
| Nút sang việc kế ("Việc kế: {tên}", "Tiếp: {tên}") | chữ mỗi panel một kiểu | "Việc tiếp ›" chung; Trả lại, chỉ xem, theo dõi BC, lịch MT nay cũng có |
| Nút trái ở chân | Đóng / Thôi / không có | luôn "Đóng"; "Thôi" của form xử lý sang phải |
| Chốt lộ trình, Bổ sung hồ sơ, Sửa thông tin, Viết BC PH | nút sang HV tiếp riêng | giữ, không thêm "Việc tiếp ›" |

Ngoài các dòng BỎ, CHẶN ở trên, mất thêm thao tác nào thì dừng, hỏi PTA.

## 7. Phép kiểm
1. **`scripts/kiem-khuon-panel.mjs`**, thêm vào `npm run check`. Gói thân panel bằng esbuild (đã có trong repo) rồi dựng bằng `react-dom/server` với dữ liệu mẫu cho từng loại. Kiểm: thứ tự khối · tối đa một nút Hoàn thành, việc có luồng thì không có · BPXL không Case, không ô ngày giờ, không "Mô tả việc chính" · việc con TVV, GĐCN / CX đủ ba mục · mục Mô tả không rỗng.
2. **Chống loại mới lệch khuôn:** cùng tệp đó đọc danh sách `LOAI_GIAO` và các nhóm ở `PanelMotViec`. Loại nào chưa khai trong bảng mẫu thì đỏ. Danh sách miễn chỉ gồm mục 2.3 và phần chỉ đồng bộ chân.
3. **`server/src/tests/prC.tests.ts`:** TVV, CX, BPXL, GV bộ môn sửa Mô tả việc chính → 403; GVCN, Head, GĐCN, QT được · chữ vừa lưu không bị chữ cũ che, dòng Bậc không lọt vào `note` · 409 khi trùng · dữ liệu trả cho BPXL không chứa tên vi phạm, bậc, Case, chữ GVCN · Hoàn thành lại không xoá `ngay_gio` · sửa Kết quả xếp lịch đã xong → tin tới TVV, GVCN, GĐCN / CX; chưa xong → không tin · mọi loại tự giao có dòng Mô tả.
   Riêng `suaMoTaLan`, ba ca PTA yêu cầu:
   - sửa lần cũ khi có lần mới hơn → chữ của lần mới còn nguyên;
   - sửa khi việc Xử lý đang mở → mô tả của việc đang mở còn nguyên;
   - sau khi sửa, việc chính đã xong, việc con và hồ sơ đọc ra cùng một chữ.

   Sửa tại việc Xử lý đã xong:
   - hồ sơ, việc chính và việc con ra cùng một chữ; Hoàn tác trả lại chữ cũ ở cả ba nơi; lịch sử có một dòng;
   - người khác vừa sửa ở hồ sơ → 409; id lần của HV khác → từ chối;
   - việc đang mở → vẫn lưu `viec_mo_ta`, `note` của mọi lần còn nguyên;
   - ai sửa được trước PR-C (người phụ trách, người đã giao, Head, GĐCN, QT) vẫn sửa được; CX được giao chính việc Xử lý → sửa được; TVV / BPXL / CX / GV bộ môn chỉ giữ việc con → 403;
   - chờ đổi bậc → máy chủ từ chối ở cả việc con và việc đã xong, dữ liệu trả `coTheSua: false` kèm lý do; duyệt, rút xong → sửa lại được;
   - **bắt buộc, chưa chạy thử trên bản chép:** Head từ chối đổi bậc thật qua thẻ Chờ duyệt → hồ sơ, việc đã xong và việc con đều sửa lại được, chữ trước lúc gửi đề xuất còn nguyên, `coTheSua` về `true`;
   - lần 1 có xử lý, đợt sau "Chỉ ghi nhận" hoặc "Không xử lý" có gõ chữ → việc TVV của lần 1 không hiện chữ đợt sau; sửa lần 1 không xoá chữ đợt sau (mô tả PR ghi là sửa lỗi có sẵn);
   - đợt sau khép mà không gõ chữ → lần 1 vẫn đọc ra chữ của mình;
   - có vi phạm mới, chưa có dòng `viec_xu_ly`: sửa lần 1 → việc con của lần 1 ra chữ mới, ô Mô tả của việc đang mở còn nguyên.

   Ngày báo PH (N294 ②):
   - Hoàn thành không gửi `ngay` → lần báo mang ngày hôm nay, cả việc một HV, "Hoàn thành {n} HV" và form TVV ở bảng Phối hợp;
   - việc cũ có ngày gọi sớm hơn ngày bấm → vẫn hiện ngày đã ghi; Mở lại rồi Hoàn tác → vẫn ngày đó; Mở lại rồi Hoàn thành mới → hôm nay;
   - `prCvM2` giữ ý kiểm ngày sai dạng / sau hôm nay → 400, vì máy chủ còn nhận `ngay` cho Hoàn tác.

   Đã rút (N295 ⑱), viết trước để thấy đỏ:
   - từng mã rút ở mục 5: Hoàn thành qua `/giao-viec/bao_ph/:id/hoan-thanh`, qua "cùng báo" và qua `/y-thuc/bao-ph/ghi` → 400, việc vẫn `bo`, không thêm lần báo, không tin "Có kết quả";
   - panel trả `daRut`, vẫn đủ nội dung, bình luận, nhật ký; bình luận vẫn gửi được;
   - GV Hoàn tác rút → `daRut` hết, Hoàn thành được; việc NGƯỜI bỏ → vẫn ghi lại được như trước;
   - việc gộp hai nội dung, một đã rút → Hoàn thành được nội dung còn lại, nội dung rút giữ `bo`; việc đã xong rồi mới rút vi phạm → vẫn xong.

   Mở lại (N295 ⑲):
   - không còn `HopMoLai` trong `web/src`; sửa `prN272`, `prN273d`, `prN273e`, `prViecDaXong68` chỗ đang kiểm hộp hỏi, giữ các ý kiểm khác;
   - mở lại rồi Hoàn tác, mỗi loại trong `LOAI_HOAN_THANH` và việc Vận hành: về xong (việc dừng thì về dừng, đúng lý do cũ), đúng hạn cũ, đúng ngày báo cũ, chuông không còn tin "mở lại".
4. **Hỏi "Hoàn thành luôn?" (N294 ①):** điều kiện hỏi tách thành một hàm thuần, kiểm đủ các ca: vừa gõ + Việc tiếp / Đóng → hỏi; rời ô, Ctrl + Enter, Esc, bấm ra ngoài → không; Kết quả có từ trước, trống, việc đã xong, không có quyền Hoàn thành → không. Phần lưu hỏng, 409, Enter / Esc trong hộp: bấm thử ở mục 8.
   Không chồng hai hộp (N295 ㉑): việc con cuối, vừa gõ Kết quả → lúc nào cũng tối đa một hộp trên màn; Hoàn thành → hộp việc chính hiện sau khi việc con đã xong; Chỉ lưu hoặc Hoàn thành hỏng → không có hộp việc chính; chưa trả lời hộp việc chính → chưa sang việc tiếp. Thứ tự này cũng tách thành hàm thuần để kiểm: `nenHoiHoanThanh`, `gacRoiViec` (`shared/domain/khoPanel.ts`), PRC-17, PRC-18.
5. Các phép kiểm cũ quét chữ nguồn của panel (`prPanelMc`, `prPanelXepLich`, `prDonA`, `prDonB`, `prN282`…) sửa theo khuôn mới, không xoá ý kiểm.

Mỗi phép kiểm viết trước, thấy đỏ, rồi mới sửa code.

## 8. Bấm thử (N299, thay bản ma trận cũ)
Trong lúc code: phép kiểm máy + mở đúng màn vừa sửa một lần. Không ma trận, không agent, không check đầy đủ riêng PR-C.
Bộ ảnh gửi chủ SP xem sớm (1440, cả màn): việc giao tay · TVV báo PH vi phạm · TVV báo PH SOS · BPXL xếp lịch · GĐCN họp SOS · GĐCN họp vi phạm · báo PH nhiều HV · hộp "Hoàn thành luôn?" · báo PH mở từ hồ sơ HV (một vi phạm RP4+M).
Đợt 1 = PR-C + PR-F + PR-88: gộp về nhánh này, agent bấm MỘT lượt, sửa lỗi thật, một check đầy đủ, một PR.

## 9. Tốc độ + compute
- Việc TVV của Meeting: bớt một request (`useMeeting`); mọi việc TVV có Phối hợp bớt một câu (`lichHopCua`).
- Tự thêm lại theo dõi: 34 câu (trước 45, bằng trần).
- Mô tả việc chính SOS, vi phạm ở việc báo PH, Case: 0 câu thêm, dữ liệu đã đọc sẵn.
- Việc họp của vi phạm: ước +1 đến +3 câu cố định mỗi lần mở (vi phạm của lần, lời trả lại). Việc con tay của việc khác: ước +1. Đã đo, trong trần 38 của Meeting.
- `/my-work`, chuông, hàm đêm: không thêm câu.
- Đo lại 20/12 trên bản chép, main → PR-C: Trao đổi với PH SOS 34 → 33, vi phạm 23 → 23; khối đầu họp, xếp lịch, GVCN meeting không đổi (25 / 24 / 24).

## 10. Thứ tự làm
0. Rebase main sau khi PR-79 merge, soát lại ca hai hộp (mục 5) theo code thật. **Xong 20/12**, không đổi điều người dùng thấy.
1. Phép kiểm khuôn + `KhuonThan`, `ThanViec`, `chanViec`; chuyển `KhungViecChung` sang. Kiểm: 8 loại khung không đổi ngoài chân.
2. Máy chủ: `dongMacDinh`, `viecChinh` vi phạm, lọc BPXL, `ngay_gio`, tin đổi lịch. Kiểm: `prC.tests.ts`.
3. Việc báo PH, Meeting, Phối hợp, việc chính SOS, việc tay, tình hình, nhắn tin.
4. Việc có luồng sẵn: chân, khối đầu.
5. "Đã rút", mở lại ngay, hộp "Hoàn thành luôn?" (kiểm thứ tự với hộp của PR-79), Trả lại, chỉ xem, nút Đang theo dõi.
6. Xoá phần thừa, i18n, nút "?", `khop-khac-pr-c.md`, mockup vào `thiet-ke/v44/`.

Không đụng `StudentYThucSection.tsx`, `ClassYThucCard.tsx`, `board.ts`. Không chạy cùng PR-85. PR-E chạy SAU PR-C.

**Đã làm khác / thêm so với bản viết 20/12** (bấm thử thấy, không đổi luật):
- Ở việc chính, Case đứng ngay sau Mô tả của nó; ở việc con, Case đứng sau Mô tả việc chính.
- BPXL xếp lịch họp: không Mô tả việc chính nhưng vẫn có "Quay lại việc chính" như mockup.
- "Đang theo dõi", "Chờ duyệt" cùng kiểu và cỡ với "+ Giao việc" (cao 36); nút chân cao 36.
- Việc tay: HV · lớp lên dòng 2 như mockup, bỏ dòng "Liên quan" khi chỉ có một HV; bước "Thực hiện" có nhãn "Việc này".
- Bàn giao nhiều môn: dòng Mô tả kể đủ các môn.
- Mockup đã duyệt để ở `thiet-ke/v44/panel-chung.html`.
- N297: không còn chỗ đặt lịch họp ở màn nào; lịch cũ chỉ đọc ở bước đóng trong Tuyến. Sửa kết quả việc họp đã xong → một tin "Đổi kết quả"; BPXL sửa thì GĐCN / CX giữ phần họp cũng nhận.
- Danh sách vi phạm ở việc họp của GĐCN / CX chỉ đọc; "Trả lại" chỉ có ở việc báo PH.
- Ô Mô tả có danh sách "1." "2." xen gạch đầu dòng: số chạy tiếp, trước đây lặp "1.".
- Hoàn tác "Hoàn thành" việc báo PH → yêu cầu trả lại đang chờ GV mở lại như cũ; bấm mở lại thường thì không.
- Hoàn tác "Mở lại" không đè hạn người dùng vừa đổi sau lúc mở lại.
- Huỷ họp: bước vẫn ở Tuyến với chữ "Huỷ họp", không tính vào "Xong x/y"; khối đầu ghi "Đã huỷ".
- Việc Trả lại đã xong / đã rút vẫn hiện danh sách vi phạm (chỉ đọc) và đúng người làm.

## 11. Câu chủ SP đã chốt
Không còn câu nào chờ chủ SP.

**Chốt 20/12:**
- [XM-1], câu 28 (N294 ①): hỏi "Hoàn thành luôn?" khi bấm Việc tiếp hoặc Đóng, chỉ khi Kết quả vừa gõ; rời ô chỉ lưu. Cách làm ở mục 5.
- [XM-2], câu 29 (N294 ②): bỏ ô "Ngày gọi" ở cả việc một HV và nhiều HV, lấy ngày bấm Hoàn thành. Cách làm ở mục 5.
- [XM-3], câu 30 ("ok làm khuôn chung trước, dòng nhắc để PR riêng"): việc không có bản ghi giao (mục 2.3) ở PR-C chỉ đồng bộ chân panel; đủ khuôn làm ở PR-86, ngay sau PR-C.
- Câu 18 (N295 ⑱): vi phạm GV đã rút, chỗ nút Hoàn thành là chữ "Đã rút" mờ, máy chủ cũng không nhận. Cách làm ở mục 5.
- Câu 19 (N295 ⑲): mở lại việc là mở ngay ở mọi loại, có Hoàn tác. Cách làm ở mục 5.

**PTA xác nhận giúp (kỹ thuật, không cần hỏi chủ SP nếu đồng ý):**
- Chữ Mô tả việc chính của vi phạm lưu vào Mô tả lần xử lý ở hồ sơ (mục 3.1).
- Việc con tay giao cho BPXL: không Mô tả việc chính, không Case, như việc BPXL tự giao. Giao cho GV bộ môn: đọc Mô tả việc chính, không Case (N293 ② chỉ kể GĐCN / CX / TVV).
- Các dòng mặc định đề xuất ở mục 3.2.
- Hai chỗ N294 ① chưa nói rõ: ✕ làm như "Đóng"; panel nhiều HV không hỏi "Hoàn thành luôn?" (mục 5).

**PTA đã chốt 20/12 (theo luật đã có, không phải lời mới của chủ SP):**
- Bỏ ô "Ngày" ở form TVV của bảng Phối hợp (N294 ②); dữ liệu cũ giữ nguyên, máy chủ vẫn nhận `ngay` cho Hoàn tác.
- "Đã rút" áp cả việc báo PH của tình hình học tập mà GV đã rút (N295 ⑱, N293).
- Giữ hộp hỏi khi mở lại LỚP: ⑲ chỉ nói mở lại việc.

**PTA trả lời 20/12, lượt gộp đợt 1:**
- ✕ làm như "Đóng"; panel nhiều HV không hỏi "Hoàn thành luôn?": đồng ý.
- Đang gõ lý do Trả lại mà bấm "Việc tiếp" hoặc "Quay lại việc chính": hỏi trước khi bỏ chữ, như Đóng / ✕. Đã làm (PRC-22).
- Tin "TVV đã trao đổi với PH" về vi phạm mở đúng việc, không về hồ sơ HV. Đã làm.
- GĐCN không có tin khi xếp / huỷ họp: giữ. Huỷ họp rồi Hoàn tác còn 2 tin: để PR-87.
- [XM] Ô Theo dõi trống ở việc con của tuyến SOS: do luật, không phải dữ liệu cũ. N258 (16/12) ghi bước con tuyến SOS không tự thêm ai; N279 ③ (19/12) ghi việc báo PH có Head, GĐCN, GV, TVV và CX khi Meeting. Chưa sửa, chờ PTA chốt luật nào thắng.

## 12. Ngoài phạm vi
- **Đủ khuôn cho việc không có bản ghi giao** (mục 2.3: Theo dõi, Khẩn cấp, Mô tả, việc con): PR-86, ngay sau PR-C.
- **Đợt vi phạm mới mở ra có sẵn Mô tả đợt trước** (lỗi có sẵn; PTA 20/12: để PR sau, ghi ở Việc để sau). Dựng lại: GVCN gõ Mô tả ở việc Xử lý → khép đợt (Đã thực hiện hoặc "Chỉ ghi nhận") → ghi một vi phạm mới cần xử lý cho HV đó → mở việc Xử lý: ô Mô tả đã có chữ cũ. Nguyên nhân: `viec_mo_ta('xu_ly', student_id)` là một dòng cho cả HV, khép đợt không dọn. Hướng sửa: lúc khép đợt, chuyển chữ sang `discipline_measures.note` của lần vừa sinh rồi mới dọn dòng; Hoàn tác trả lại dòng. Không dọn thẳng, vì việc TVV của lần cũ đang đọc chính dòng này. Đợt khép không sinh lần xử lý thì chữ chỉ còn trong lịch sử. PR-C chỉ hết phần chữ sửa ở việc đã xong.

## 13. Thêm vào đợt 1 (20/12)

**N302: danh sách vi phạm và vi phạm đã ghi nhận**

| # | Trước | Sau |
|---|---|---|
| ① | Dòng vi phạm lệch cột, chip và nhãn chen nhau | Một khung `DsViPham` có hàng tên cột Ngày · Vi phạm · Người ghi. Cột vi phạm hai hàng: trên là kỹ năng và loại, dưới là nội dung in đậm. Form Xử lý tách hai khối "Vi phạm" và "Xử lý"; khối Vi phạm có hai nhóm "Chờ quyết", "Đã ghi nhận, nhắc nhở". Dùng ở form Xử lý, lần đã xong, việc TVV, việc họp, việc bị trả lại |
| ② | Vi phạm đã ghi nhận / nhắc nhở rời "Vi phạm đang chờ" sau 30 ngày | Ghi từ 20/12/26 (`CHO_MAI_TU_NGAY_GHI`): ở lại tới khi vào một lần xử lý. Ghi trước đó: giữ 30 ngày. Không migrate |
| ③ | Dòng đã ghi nhận / nhắc nhở chữ đậm như dòng chờ quyết | Chữ mờ, vẫn bấm được: hồ sơ HV, hồ sơ lớp, form Xử lý |

Bản đầu của ① để mỗi vi phạm một hàng. Chủ SP xem ảnh (20/12): "cũng ổn nhưng trường thông tin và các khối thông tin cho nó RÕ RÀNG RA và nổi bật hơn những chỗ cần nổi bật nhé, đang nhìn trông như kiểu một đống mớ lộn text"; "có kĩ năng thì để trước, xong thông tin về vi phạm cho xuống dòng". PTA vẽ mockup mới, chủ SP duyệt ("Duyệt bố cục"), bản trong mã theo mockup đó.

**Sửa sau lượt bấm thử**
- Form Xử lý: bấm "Thôi" rồi "Đóng" khi có chữ thì hỏi trước khi bỏ chữ.
- Vi phạm bị người khác xoá khi form đang mở: bấm Lưu báo lỗi, danh sách cập nhật, chữ đang gõ giữ nguyên.
- Huỷ lệnh chuyển lớp thì rút tin bàn giao; khôi phục thì gửi lại.
- Huỷ họp: dòng mặc định của việc không còn nhắc họp với CX / GĐCN.
- Thẻ Chờ duyệt đếm đúng số vi phạm của lần xử lý.
- Mô tả của việc Xử lý đã xong không mất khi GVCN tự ghi thêm một vi phạm, và có câu lập sẵn khi GVCN để trống ô Mô tả cho TVV (N251).

**[XM] chờ PTA**
- Form Xử lý lấy hạn của đợt cũ khi đợt mới mở: luật về hạn, chưa sửa.
- Vi phạm ghi nhận thuộc lộ trình cũ: form Xử lý không nhận, nên theo ② sẽ ở "Vi phạm đang chờ" mãi.
