# Bàn giao 62i · Việc sinh ngay lúc quyết, nhận thông tin trước tuần xảy ra (N543)

Làm tiếp trên nhánh 62h (`claude/dot-62h-lich-su`), sau khi gộp nhánh 62a. Chưa mở PR, chưa chạy check đầy đủ (PTA gộp vào `claude/dot-62`). Không migrate, không đổi quyền, không thêm loại việc.

## Năm ý
| Ý | Nay | Sửa ở | Phép kiểm |
|---|---|---|---|
| 1 · Hạn | Một hàm `hanNhanTin` (`shared/domain`): GVCN đúng Chủ nhật trước tuần xảy ra; BPXL Chủ nhật tuần giao (N430) hoặc Chủ nhật đó, lấy cái sớm hơn; không trước hôm nay. Dùng ở chuyển lớp, đổi GV, HV mới, lớp mới, ba loại hẹn. `hanChuNhat` giữ nguyên | `lienPhongBan.ts`, `intake.ts`, `tuyenLe.ts` | D62i-1a đến 1e |
| 2 · Lúc lưu hẹn | Lộ trình mới, Học tiếp, Quay lại học hẹn tuần: sinh việc chính, việc con, tin ngay; mô tả đủ lớp, môn, Target, tuần, thi tiếp, ghi chú. Không tích Giao việc thì chỉ tin | `worklist/viecHen.ts` (mới), `buocTiep.ts`, `trangThaiHv.ts` | D62i-2, 2q |
| 3 · Tới tuần | Chỉ thi hành, không sinh, không báo lần hai. Hẹn đặt trước bản này chưa có việc thì sinh lúc thi hành như cũ. Không thi hành được: việc Dừng hẳn, mô tả ghi lý do, người hẹn có tin | như trên, `nguoiNhan.ts` `trongHenDaBao` | D62i-3, 3f |
| 4 · Đổi hẹn | Việc giữ, mô tả và hạn đổi theo; đổi lớp thì người cũ thôi, người mới nhận; mỗi người đúng một tin Cập nhật cho cả chuỗi sửa; người đặt hẹn đầu tiên cũng có tin | `viecHen.ts` | D62i-4, 4b, 4c, 4d |
| 5 · Huỷ, Hoàn tác, HV nghỉ | Việc còn mở thôi, tin chưa đọc gỡ, việc đã xong giữ và người đó có tin. Khôi phục thì trả đủ. Kết thúc học, Tạm dừng, học lại bằng đường khác: việc của hẹn thôi | `viecHen.ts`, `dongLuuTru.ts`, `students.ts` | D62i-5, 5b |

Web: phần Giao việc của Lộ trình mới, Học tiếp, Kết thúc và hộp của Quay lại học nay hiện đúng người (hộp có hạn) cả khi hẹn tuần; bỏ chữ "khi vào W…".

## 12 lỗi rà độc lập (A1 đến A12, đã sửa)
Gốc chung: việc, tin sinh lúc lưu hẹn nhưng không được xét lại khi HV hoặc người phụ trách đổi trong lúc chờ. Nay `viecHen.ts` có `xetLaiHen` (một lô trước COMMIT) đưa về đúng hiện trạng, và tới tuần xét lại lần cuối (`henToiTuan`).

| Lỗi | Nay |
|---|---|
| A1 | HV Tạm dừng, Kết thúc rồi học lại (mọi đường): việc của hẹn sống lại ngay, hạn tính lại, người giữ có tin "Việc mới"; việc đã xong giữ |
| A2 | Đổi GVCN, GV bộ môn, TVV, người xếp lịch, tài khoản hết vai: việc chưa xong sang người đang phụ trách ngay lúc đổi, người mới một tin; việc người cũ đã xong giữ. Việc đã giao tay cho người khác thì giữ người đó |
| A3 | Huỷ rồi hẹn lại trong ngày: tin mới, chưa đọc |
| A4 | Bắt đầu sớm rồi Hoàn tác (cả Quay lại học): đúng việc, tin cũ, việc đã xong không giao lại. Ai làm xong theo tuần bắt đầu sớm nhận một tin về tuần cũ |
| A5, A6 | Hẹn giữ lớp đổi sang lớp khác và ngược lại: người đặt hẹn, người đã đọc nhận Cập nhật, không phải "Đã huỷ hẹn"; người đặt hẹn đầu tiên được giữ |
| A7 | Khôi phục hoặc hẹn lại y hệt vào ngày khác: hạn, người của hôm đó. Cùng ngày: trả y như trước |
| A8 | Tuần, ngày thi so theo ngày, không so chữ |
| A9 | Lộ trình mới đổi sang Học tiếp và ngược lại: ai đã đọc đều có một tin |
| A10 | Có thật: BPXL không có tin nào. Đường xảy ra: Học tiếp, có kết quả thi lần sau, Học tiếp lần 2 lúc việc lần 1 chưa xong. Nay không giao trùng nhưng GVCN, BPXL, TVV đều có tin |
| A11 | Học tiếp hẹn sang lớp khác: tới tuần không sinh việc Học tiếp nữa |
| A12 | Lớp chưa có người xếp lịch: giữ BPXL đang có tin, cả khi đổi lý do lẫn khi tới tuần |

Phép kiểm: mục 7 của `prDot62i` (D62i-A1 đến A12), đều đỏ trước. A3 đến A7 chung một commit, A8 đến A12 một commit, vì cùng sửa vài hàm trong `viecHen.ts`.

Số câu tới tuần, một hẹn đã có việc: Lộ trình mới 133 → 145, Học tiếp 49 → 57, Quay lại học 68 → 82 và 129 → 143 (đọc lại người đang phụ trách). Đổi phân công, TVV, trạng thái HV: thêm một câu khi không có hẹn liên quan. Lưu hẹn Quay lại học 43 câu (trần 45). Đổi Bước tiếp không thêm lượt mạng (trần 52). Trần không đổi.

Để ý: đổi TVV chỉ báo TVV mới với loại hẹn vốn báo TVV (Học tiếp, Quay lại học).

## Thử 12 tình huống trên bản chép dữ liệu thật (30/12)
Bản chép `mig.sqlite` đã migrate, HV và lớp Fast Track thật, 75 lượt (A1 đến A12 nhân các loại hẹn, thêm ba ca), mỗi lượt một bản chép riêng. Mỗi bước xem: ai có việc, hạn, ai có tin, Lịch sử của HV và của việc, khoá ngoại.

**Hẹn đặt trước bản này.** Bản chính chạy mã `4cf93f54b` (25/12): mã đó và `main` không có `viecHen.ts`, bản chép có 0 dòng chứa `viecHen`. Nên hẹn cũ là hẹn **không có** `viecHen`; loại có `viecHen` mà thiếu `vai`, `nhan` (chỉ mã 62i giữa chừng, 29/12, ghi ra) không thể có ở bản chính, không thêm mã phòng. Đã đặt hẹn bằng chính mã `4cf93f54b`, migrate, rồi chạy mã mới: đổi GVCN, TVV, BPXL · huỷ, hẹn lại · dời tuần · bắt đầu sớm, Hoàn tác · nghỉ giữa chừng · tới tuần. Không lỗi; việc sinh khi sửa hẹn hoặc khi tới tuần, cho người đang phụ trách.

Lộ ba lỗi, đã sửa (đỏ trước, D62i-A1c, A1d, A2):
| Lỗi | Nay |
|---|---|
| Tới tuần mà HV vẫn đang nghỉ (gồm ca Tạm dừng và Bước tiếp cùng tuần): hẹn đưa HV về học, nhưng Học tiếp không ai có việc, có tin; Lộ trình mới sinh bộ việc thứ hai, TVV không có tin | Việc cũ sống lại, hạn tính lại; người còn lại mỗi người một tin "Quay lại học"; Hoàn tác gỡ tin chưa đọc |
| Như trên với Học tiếp đặt trước bản này (có sẵn trên `main`) | Có việc, có tin |
| Đổi GVCN, BPXL: Lịch sử của việc không ghi đổi người | Có dòng, lý do "Theo người đang phụ trách" |

Để ý: Học tiếp giữ lớp đặt trước bản này rồi dời tuần, TVV chưa đọc tin cũ thì tin đó còn ghi tuần cũ. Bản chép không có hẹn nào loại này.

HV Tạm dừng mà còn hẹn Bước tiếp: tới tuần hẹn máy vẫn đưa HV về đang học, như trước. HV Kết thúc học: xem N555 ngay dưới.

## Kết thúc học thì bỏ hẹn đang chờ (N555, 30/12)
Mã: `server/src/loTrinh/henKetThuc.ts`, gọi từ `setStudentStatus` nên mọi đường Kết thúc học đều qua.

| Tình huống | Nay |
|---|---|
| Kết thúc học khi còn hẹn (Lộ trình mới, Học tiếp, sang lớp khác, Quay lại học) | hẹn bỏ ngay, việc còn mở dừng, tin chưa đọc gỡ; mỗi người một tin Kết thúc học, ghi "Bỏ hẹn Lộ trình mới, W3 JAN" |
| Ai biết hẹn mà không thuộc người nhận tin Kết thúc học | một tin "Đã huỷ hẹn" |
| Đặt hẹn Kết thúc học cho tuần sau | hẹn kia còn nguyên, bỏ khi Kết thúc học có hiệu lực |
| Hoàn tác Kết thúc học, tuần hẹn chưa tới | hẹn, việc, tin về đúng như trước; việc đã bị sửa thì hẹn vẫn về, việc sinh lại |
| Hoàn tác khi tuần hẹn đã qua, hoặc đã chọn bước tiếp khác | HV về trạng thái trước, có câu báo chọn lại bước tiếp |
| Kết thúc học rồi mới hẹn (N224) | vẫn chạy khi tới tuần |
| Hẹn có sẵn, đặt trước lúc Kết thúc học | tới tuần bỏ hẹn, HV không về học. Xét theo nhật ký, không migrate |

Trước bản này hẹn Quay lại học cũng còn nguyên khi HV Kết thúc học, tới tuần cũng tự đưa HV về đang học; nay xử như trên.
Bản chép (`mig.sqlite`): 0 HV đã Kết thúc học mà còn hẹn. Còn hẹn Bước tiếp: 2 HV đang học, 1 HV Tạm dừng, đều Lộ trình mới sang lớp khác.
Phép kiểm: `D62i-8a` đến `8e`. `D62i-A1b` đổi kỳ vọng theo N555.

## Tin Kết thúc học gửi đủ người (N553, 30/12)
GVCN, TVV, BPXL, GV bộ môn, Head, GĐCN đều có tin, trừ người làm; mỗi người một tin, không sinh việc. Áp cho Kết thúc học ngay, hàng loạt, Bước tiếp › Kết thúc, đặt, dời, huỷ hẹn, Hoàn tác, tới tuần. Tới tuần chỉ người chưa có tin nhận.

| Chỗ | Trước | Nay |
|---|---|---|
| Kết thúc lớp còn HV đang học | mỗi HV một tin, cho GVCN, TVV, BPXL | một tin mỗi người cho cả lớp, đủ người |
| Bảng chuyển lớp: nhiều HV Kết thúc học cùng lúc | mỗi HV một tin | một tin mỗi người cho cả lô |

Kiểm: `D62i-6g`, `6a`, `6c`, `TB-10`, `TB-11`; bản chép thật: ngay, hẹn, dời, huỷ, hẹn đặt bằng mã `4cf93f54b`, hẹn mới báo ba người, Kết thúc lớp 5 HV. Người nhận đọc gộp một lượt mạng, trần `GB-16` giữ 53.

## Bảo lưu, Dừng học theo quyết định có tuần (đã sửa, xem `ban-giao-62h.md`)
Bảng dưới là hiện trạng TRƯỚC khi sửa.

Chạy thử trên DB giả, một HV, quyết định cho hai tuần sau:

| Quyết định | Lúc lưu | Thứ Hai tuần đó |
|---|---|---|
| Bảo lưu | **không ai có tin, không việc** | GVCN, TVV, BPXL, Head, Giám đốc chi nhánh có tin "Tạm dừng"; không việc |
| Dừng học | **không ai có tin, không việc** | đủ người như Tạm dừng có tin "Kết thúc học" (N553); không việc |

GV bộ môn không thử riêng (lớp thử không có). PTA: theo N543 ①, báo ngay lúc lưu.

## Quyết định lúc làm (PTA xem lại)
1. Lộ trình mới, Học tiếp hẹn sang **lớp khác** khi HV đang học: ra quyết định chuyển lớp ngay lúc lưu, việc là việc của quyết định đó (Bàn giao, Trao đổi với PH, Nhận thông tin). Trước đây Học tiếp chỉ ra quyết định lúc tới tuần. Hoàn tác sau khi hẹn đã chạy: lớp đã chuyển giữ, như cũ.
2. Học tiếp hẹn lúc HV ở Lưu trữ: chỉ tin, không việc. Nếu sang lớp khác thì việc Bàn giao vẫn sinh lúc tới tuần. Chỗ hiếm còn lại.
3. Đổi tuần: hạn BPXL giữ, chỉ kéo sớm nếu tuần mới sớm hơn. Hạn và chữ người dùng tự sửa trong mô tả được giữ.
4. Chỉ sửa ô hoặc dời tuần của hẹn đã giao việc thì không hỏi lại hộp báo; đổi lớp thì hỏi.
5. Quay lại học hẹn khi quyết định chuyển lớp cũ đã tới tuần: HV sẽ vào lớp mới, GVCN lớp cũ vẫn có một tin, ghi đúng lớp mới (giữ ý Đợt 61).

## Đã kiểm
- Đã gộp `claude/dot-62` tới `41670ab64` (đủ 62a đến 62h, N545); chỉ vướng danh sách tệp kiểm, giữ cả hai.
- Đã gộp `claude/dot-62` tới `8873d07cb` (có 62b, c, d, e, j, k). 194 tệp kiểm liên quan, chạy theo nhóm qua các lần gộp; sau lần gộp cuối chỉ chạy lại các tệp 62, `prDot21a`, `prDot28a`, `prDot40b`, `prPhanCongGv`.
- Còn đỏ một phép: DEPLOY-3b (`prDeploy`), vì worktree này không có `node_modules` riêng, phép kiểm chỉ tìm gói ở đó. Chạy lại ở thư mục có `npm ci`. Các phép vượt trần có sẵn trên `claude/dot-62` (GB-8, GB-13, GG-10) đã được 62b sửa.
- N546 đúng với việc hẹn của 62i: máy bận thì giữ hẹn, không báo "không thành". Hai lỗi rà của 62j ghi ở `ban-giao-62h.md`.
- Bộ đo tốc độ `tocDo.run`: 98 đạt, 1 đỏ: TD4-a (ảnh chụp JSON trang Công việc của Admin, QL, QT đã đổi). `claude/dot-62` nguyên bản tại `8c7e31b2f` cũng đỏ phép này; nghi do dòng Theo dõi Báo cáo PH (N551, 62e), chưa kiểm. `tsc` máy chủ và web sạch.
- Máy kiểm giao diện: 4 "phải sửa" đều có từ trước (viền bàn phím đặt chung ở `index.css`; dấu ⚠ ở Quay lại học). `kiem-o-soan`, `kiem-tran-chu` **chưa chạy được**: worktree thiếu gói `playwright`.
- Phép kiểm ý 2 đến 5 viết **sau** mã, không đỏ trước. Bù lại đã chạy ngược với mã cũ: 32 phép đỏ. Ý 1 đỏ trước đúng luật.
- Ý 2 đến 5 chung **một commit** vì cùng nằm trong `viecHen.ts`, không tách được mỗi ý một commit.

Phép kiểm cũ đổi theo N543: `prDot13` (hẹn tuần: hộp = việc thật, trước là không việc), `prDot40c2` 9b, `prDot61b` 32, `prN224` 28 (so hẹn trả lại, trừ mốc sinh việc), `prDot10`.

## Bản chép dữ liệu thật (tới 25/12, chép ra thư mục tạm, đã migrate)
- Hẹn đang chờ: 3 Lộ trình mới, đều tuần 28/12, đều sang lớp khác và đã có quyết định chuyển lớp kèm việc Trao đổi với PH, Nhận thông tin. 0 hẹn Quay lại học. Tới tuần cả ba thi hành, **0 việc sinh thêm**, không báo giao việc lần hai.
- Đặt thử hẹn cho ba HV thật (Lộ trình mới, Học tiếp) và một HV Tạm dừng (Quay lại học), tuần 18/01/2027: mỗi hẹn 1 việc chính + GVCN (hạn 17/01) + BPXL (hạn 03/01). Cả hai vai đều thấy ở Công việc, kể cả khi HV còn ở Lưu trữ. Huỷ thì cả ba việc dừng.

## Tốc độ + compute
| Đường | Trước → sau |
|---|---|
| Lưu hẹn Lộ trình mới | 9 → 15 lượt mạng (gộp câu đọc, lúc đầu 19) |
| Huỷ hẹn | 12 → 17 lượt mạng |
| Lưu hẹn Quay lại học · Hoàn tác hẹn | 12 → 42 câu · 9 → 30 câu, không theo số HV |
| Tới tuần, một hẹn (không sinh việc / có sinh) | Lộ trình mới 133 / 158 câu · Học tiếp 49 / 70 · Quay lại học 68 / 96 và 129 / 160 |
| `GET /cycles/:id/buoc-tiep/viec` có tuần · có tuần và lớp | 10 câu · 15 câu (dòng trần mới) |
| Đổi bước tiếp, ra quyết định cả lớp | không đổi |

Việc chuyển từ lượt quét đêm sang lúc lưu, nên lượt quét nhẹ đi. Trần `TRAN_QUAY_LAI` (hen, sua) và `TRAN_LUOT_GHI.buocTiep` (hẹn, Huỷ hẹn) nâng theo số đo, có ghi lý do.

## Câu hỏi logic (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Quét hai lần, sửa hẹn nhiều lần: vẫn đúng một bộ việc | D62i-3, 4, 4d |
| B2, B3 | Việc con mở panel riêng, có Quay lại việc chính và Tuyến; người giữ một bước thấy bước kia | ảnh `62i-gvcn.png`, `62i-bpxl.png` |
| D3 | Không đổi cách lưu của panel | bấm thử cuối |
| E5, G3 | Huỷ rồi khôi phục: cả kho như trước, trừ nhật ký và số dòng của tin | D62i-5, 5b |
| F3 | Không đổi ai được xem, sửa. Đường hỏi việc theo lớp kiểm lớp trong phạm vi người hỏi | D62i-2q |
| G2 | Hẹn áp đúng lần lưu cuối | D62i-4 |
| G4 | HV nghỉ: việc của hẹn dừng, học lại mà hẹn Bước tiếp còn thì sống lại; hẹn Quay lại học mà HV đã về bằng đường khác thì thôi | D62i-5, 5b, A1 |
| H1 | Hộp báo và việc thật cùng một hàm | D62i-1b, prDot13 N367 |
| I1 | Không migrate | không có |

Chú thích `ponytail:` mới: `lienPhongBan.ts`, Hoàn tác dời mốc đổi GV không trả hạn cũ (sớm hơn cần, không muộn).

## Ảnh (scratchpad, không commit; tối, 1440)
`C:/Users/Admin/AppData/Local/Temp/claude/s/400065591892/scratchpad/anh/`: `62i-gvcn.png`, `62i-bpxl.png` (panel hai vai, hẹn chưa tới tuần), `62i-lo-trinh-moi-bao-truoc.png`, `62i-hoc-tiep-bao-truoc.png`, `62i-quay-lai-bao-truoc.png`.

## Để bấm thử cuối
- Head hẹn Lộ trình mới hai tuần sau, tích Giao việc: GVCN và BPXL có việc và tin ngay, hạn đúng hộp báo.
- Đổi môn, Target, tuần liền nhau: GVCN có một tin Cập nhật, mô tả theo bản cuối.
- TVV đặt hẹn, Head đổi lớp: TVV có tin; GVCN lớp cũ hết việc, GVCN lớp mới có.
- GVCN bấm xong rồi Head huỷ hẹn: việc đã xong còn đó, GVCN có tin huỷ.
- Quay lại học hẹn tuần rồi Huỷ hẹn, Khôi phục: việc và tin về như cũ.
- Học tiếp hẹn sang lớp khác: có quyết định chuyển lớp ngay ở hồ sơ lớp; huỷ quyết định ở đó thì hẹn cũng huỷ.
- HV đang hẹn Lộ trình mới, Head bấm Kết thúc học: GVCN chỉ một tin, việc dừng; Hoàn tác thì hẹn và việc trở lại.
