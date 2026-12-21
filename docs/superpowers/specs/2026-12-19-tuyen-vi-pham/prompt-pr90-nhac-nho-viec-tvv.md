# PR-90 · Nhắc nhở sinh việc Trao đổi với PH cho TVV, TVV được báo về vi phạm, bỏ mốc 30 ngày (N301)

**Model:** Opus 5.5 · high (B: Sonnet 5.5 · high). **Đợt 2**, code SAU PR-87 trong cùng nhánh gộp (trùng `baoPhTvv.ts`, `giaoViec.ts`, tin cho TVV). **CÓ migrate.** **Bấm thử:** theo đợt (N299), không bấm riêng.
**Luật:** N301, N280 ② ④.1, N246, N203, N223, N251, N293, N295 ⑧ ⑨, N296 (`grep -n "^| N301 " D:/Github/Pisa-tracking/plan.md`, bản ở gốc mới hơn main). K3, K5, K6, K8, K17–K22.
**Đọc:** `prompt-cdef-chung.md` (phần Skill, Cách làm, Kiểm; riêng PR này được migrate) · mô tả #3220 (PR-75), #3223 (PR-D) · kế hoạch PR-F và PR-87.

## Luồng
| Lúc | Trên màn |
|---|---|
| GV ghi vi phạm hoặc nhắc nhở | Nằm ở phần trên của Ý thức (hồ sơ HV, hồ sơ lớp). TVV của HV nhận MỘT tin để biết, chưa có việc |
| GVCN xử lý | Đưa nhắc nhở vào lần xử lý được (PR-F đã làm) → đi theo việc Trao đổi với PH của lần đó |
| Nhắc nhở không ai xử lý, đủ 3 ngày | Sáng ngày thứ 4 TVV có MỘT việc "Trao đổi với PH" gom mọi nhắc nhở của HV, hạn 5 ngày tính cả ngày đó |
| Việc còn mở, có nhắc nhở mới | Tự vào danh sách của việc ngay lúc ghi, hạn không dời |
| TVV hoàn thành | Các nhắc nhở trong việc sang Lịch sử. Nhắc nhở ghi sau đó mở đợt 3 ngày mới |

## Làm
1. **Loại việc mới `nhac_nho`** trong bảng `viec_bao_ph`. Loại tính ở `shared/domain/baoPhTvv.ts` (`loaiBaoPh`, `LOAI_BP_SQL`, kiểu `LoaiBaoPh`; nhánh cuối đang là `ELSE 'vi_pham'`, quên sửa là việc nhắc nhở bị nhận nhầm thành việc vi phạm). Soát MỌI nơi dùng: `platform/thongBao.ts`, `worklist/{giaoViec,gopViec}.ts`, `yThuc/baoPhTvv.ts`, `veGiBaoPh`, ba trigger `trg_bao_ph_em_*` ở `schema.sql` và bản chép ở `migrate/prN223.ts`.
2. **Migrate:** cột mới giữ danh sách id nhắc nhở (JSON) ở `viec_bao_ph`; KHÔNG dùng chung `vi_pham_them` (nhiều chỗ hiểu cột đó là "bổ sung của lần xử lý" đi với `bao_lai_cua`). Tạo lại ba trigger. Ghi mốc ngày lên bản vào `demo_config` (mẫu `KHOA_TRA_LAI_MOC`; DB mới đặt sẵn ở `duLieuNen.ts`). Chạy hai lần không đổi gì thêm.
3. **Sinh việc ở hàm đêm** (`ops/doiChieuSo.ts`, trong vòng chi nhánh, TRƯỚC `ghiSoViecChiNhanh(b.id)`, bọc try / catch như các bước khác). Điều kiện một nhắc nhở "chưa vào đâu": còn hiệu lực, ghi từ mốc ngày lên bản trở đi, chưa vào lần xử lý nào (dùng lại `daVaoLan(em)` ở `server/src/yThuc/trangThai.ts` của PR-F, không viết lại), chưa nằm trong việc nhắc nhở nào còn mở hoặc đã xong. HV có nhắc nhở loại này với ngày GHI sớm nhất ≤ hôm nay − 3 → một việc gom hết, kể cả cái mới ghi hôm qua. Tính theo ngày ghi, không theo ngày xảy ra. Lỡ một đêm thì đêm sau bù; chạy lại không sinh trùng. Sinh theo mẫu `guiTinhHinh`: INSERT → theo dõi → `chotLeadBaoPh` → `theoDoiVaiBaoPh`; hạn `hanBaoPh(homNay)`.
4. **Thêm vào việc đang mở:** ngay trong lệnh ghi nhắc nhở (cả ghi nhiều HV), cùng giao dịch. Không tích sẵn phần đã trao đổi; một tin cho người giữ việc, thay tin ở mục 6, không gửi cả hai.
5. **Rời việc:** nhắc nhở bị rút, đổi thành vi phạm, hoặc được đưa vào lần xử lý → ra khỏi danh sách. Việc rỗng tự đóng, lý do hệ thống mới ở `LY_DO_HE_THONG`; Hoàn tác thao tác đó thì nhắc nhở và việc trở lại đúng hạn cũ. Việc đã xong: không đụng.
6. **Tin cho TVV khi có vi phạm / nhắc nhở mới:** tin để biết, bấm mở mục Ý thức của HV. Một lượt ghi một tin mỗi TVV, nhiều HV thì ghi "n HV". Đặt TRƯỚC chỗ thoát sớm của `baoKhiGhiViPham` (`yThuc/xuLy.ts`: HV tạm dừng, GVCN tự ghi). HV chưa có TVV → người giữ việc TVV như `chotLeadBaoPh`. Người ghi không tự nhận tin. Rút vi phạm, hoặc việc báo PH sinh ra từ chính nó → gỡ tin chưa đọc. Gộp với tin N295 ⑧ của PR-87: một hàm, không hai tin.
7. **Panel việc nhắc nhở = khuôn panel chung** (PR-C): Mô tả mặc định một dòng, danh sách nhắc nhở hiện sẵn (ngày, ai ghi, nội dung), nội dung trao đổi với PH, "Hoàn thành", Trả lại, bình luận, theo dõi như việc Trao đổi với PH khác. Không trộn với việc vi phạm (N280 ②).
8. **[N302: phần bỏ mốc 30 ngày theo ngày ghi từ 20/12/2026 và chữ mờ đã làm ở đợt 1; ở đây chỉ nối với việc của TVV và lần xử lý bị máy đóng]** **Đang chờ / Lịch sử** (`shared/domain/yThuc.ts` `viPhamDangCho`, một cửa; web chỉ đọc cờ `dangCho`):
   - Vi phạm đã ghi nhận và nhắc nhở: bỏ `NGAY_CHO_GHI_NHAN`, ở lại bên trên, chữ mờ, tới khi vào lần xử lý hoặc (nhắc nhở) việc của TVV xong.
   - Bản ghi có TRƯỚC mốc ngày lên bản: giữ luật 30 ngày cũ, để không kéo ngược hàng loạt từ Lịch sử (bản chép: 106 vi phạm).
   - Lần xử lý, việc nhắc nhở bị máy đóng vì quá hạn hơn 30 ngày (`system_qua_han_30`, `system_don_qua_han`): KHÔNG tính là xong, ở lại bên trên ghi "Chưa trao đổi PH", có nút khôi phục việc (dùng đường khôi phục sẵn có). Chỉ áp cho việc đóng từ mốc ngày lên bản. PR-87 ③ có thể đã đổi cách đóng này: theo bản của PR-87.
   - Người bỏ việc có lý do, HV rời lớp, Lưu trữ: sang Lịch sử như nay.
9. **Chữ:** vi phạm chưa ai quyết ghi "Chờ xử lý" thay "Chờ GVCN quyết", một tên cho mọi vai ở hồ sơ HV, hồ sơ lớp, Tuyến. Đã ghi nhận: "Đã ghi nhận" chữ mờ. Nhắc nhở đang nằm trong việc: "Đang trao đổi PH". Đối chiếu bảng nhãn của PR-85 trước khi sửa; sửa cả `shared/i18n` và nút "?".

## Ca phải đúng (mỗi dòng một phép kiểm)
- Ghi ngày 1 → đêm rạng ngày 3 chưa có việc, sáng ngày 4 có, hạn ngày 8. Hai GV, hai lớp, cùng HV → một việc.
- Nhắc nhở thứ hai ghi ngày 3 → vào cùng việc ngày 4. Ghi ngày 6 → vào việc đang mở, hạn vẫn ngày 8. Ghi sau khi TVV xong → đợt mới.
- Đưa 1 trong 2 nhắc nhở vào lần xử lý → việc còn 1; đưa nốt → việc tự đóng; Hoàn tác → mở lại.
- Thu hồi lần xử lý có nhắc nhở → nhắc nhở về lại bên trên, tính 3 ngày từ lúc thu hồi, không sinh việc ngay trong đêm đó.
- Đổi TVV, HV chuyển lớp, chuyển chi nhánh: việc theo HV như việc báo PH khác. HV Tạm dừng: vẫn sinh, hạn theo `hanBaoPhHieuLuc`. HV đã rời hẳn hoặc Lưu trữ: không sinh.
- Vẫn không tính 3 vi phạm / 2 tuần, không đổi bậc, không sinh việc cho GVCN.
- Quyền: chỉ người làm được việc Trao đổi với PH như nay mới hoàn thành được; đường API không lộ nhắc nhở của HV ngoài phạm vi.
- Chạy migrate trên bản chép `mig.sqlite`: không việc nào mới sinh ra ở đêm đầu, số dòng "đang chờ" của từng HV không đổi.

## Tốc độ + compute
Hàm đêm: một câu cho cả chi nhánh, không câu theo từng HV; xét chỉ mục một phần trên `violations` cho nhắc nhở còn hiệu lực, chỉ thêm khi số đo cho thấy cần. Ghi nhắc nhở: thêm tối đa 2 câu cho cả lượt. `/my-work`, hồ sơ lớp, hồ sơ HV: không thêm request, số đo trước / sau. Trần ở `tocDoDuong.ts`.

## Không làm
Ô tích nhắc nhở trong form Xử lý (PR-F). Nút Khôi phục ở Lịch sử vi phạm (PR-E). Việc cho GVCN về nhắc nhở. Cài đặt số ngày 3 và 5 trên màn. Sinh việc cho nhắc nhở cũ.

## Xong khi
Kế hoạch `ke-hoach-pr90.md` (≤ 80 dòng) nhắn PTA duyệt trước khi code · phép kiểm cho mọi ca trên, hỏng trước, đạt sau · bảng `mã câu | trả lời | phép kiểm` (K19) · `/code-review high` trước khi gộp (có migrate, trigger) · 3 tình huống góp vào lượt bấm cuối đợt: GV ghi nhắc nhở → TVV nhận tin → có việc → trao đổi → Lịch sử; nhắc nhở mới vào việc đang mở; GVCN đưa nhắc nhở vào lần xử lý rồi Hoàn tác · ảnh cả màn 1440: việc nhắc nhở, hồ sơ HV, hồ sơ lớp. Không merge, không deploy.

## Thêm từ đợt 1 (PTA trả lời [XM] của PR-C, 20/12 tối)
- **Vi phạm, nhắc nhở, lần xử lý thuộc lộ trình cũ (N304, chủ SP chốt, KHÔNG dùng mốc 30 ngày):**
  - Rời cả "Vi phạm đang chờ" lẫn "Lịch sử vi phạm" đang xem, ở hồ sơ HV và hồ sơ lớp. Máy chủ lọc ở `dongThoiGian` (`board.ts`), dùng khái niệm lộ trình cũ sẵn có (`loTrinhCu`, N203), không viết luật thứ hai. Cùng lộ trình mà đổi lớp: vẫn hiện mờ + nhãn lớp như nay.
  - Xem lại: hồ sơ HV mở ở lộ trình cũ bằng lối SẴN CÓ (Hành trình › Các lộ trình › Tổng kết › Mở hồ sơ, tham số `loTrinh`) thì tab Ý thức hiện vi phạm, nhắc nhở, lần xử lý, bậc của đúng lộ trình đó, chỉ đọc. Nay tab Ý thức chưa nhận tham số này. Không thêm bộ chọn mới; thấy lối sẵn có không dẫn tới được thì hỏi PTA.
  - Mục 3, 4: nhắc nhở của lộ trình cũ không sinh việc, không thêm vào việc. Đang nằm trong việc nhắc nhở còn mở thì rời việc như mục 5. Việc Trao đổi với PH của lần xử lý đã giao còn mở: giữ ở Công việc như nay, mở ra vẫn đọc đủ.
  - Phép kiểm: mở lộ trình mới → hai khối trống, hồ sơ lớp không còn dòng cũ, mở lộ trình cũ thấy đủ; Hoàn tác mở lộ trình → về như cũ; cùng lộ trình đổi lớp → không mất dòng; link chuông cũ tới vi phạm cũ vẫn mở được.
- **Form Xử lý lấy hạn của đợt cũ khi đợt mới mở:** lỗi, sửa: đợt mới có hạn tính từ vi phạm của đợt mới; thêm phép kiểm.
- **Ô Theo dõi trống ở việc con tuyến SOS:** N279 ③ (19/12) mới hơn N258 (16/12) nên thắng: việc báo PH có Head, GĐCN, GV, TVV, CX khi Meeting tự theo dõi.

## PTA duyệt kế hoạch 20/12 đêm (sáu câu của 90; thắng các mục trên khi khác)
- Mỗi nhắc nhở một hàng `viec_bao_ph` (cột `nhac_nho_id`), không JSON; trên màn và khi đếm vẫn là MỘT việc mỗi HV.
- Mốc = `CHO_MAI_TU_NGAY_GHI` (20/12/2026), không thêm mốc ngày lên bản. Đêm đầu sau khi lên bản sẽ có việc cho nhắc nhở ghi từ 20/12 (ước 1–2 cái mỗi ngày).
- Việc máy đóng quá 30 ngày: chỉ viết phép kiểm (PR-87 ③ đã bỏ việc tự đóng).
- Lộ trình cũ = ngoài chuỗi đang tính (N203): lớp thường lên FT vẫn hiện. Chỉ ẩn khi HV đã có lộ trình mới; hồ sơ lớp đã kết thúc giữ lịch sử.
- Head từ chối, thu hồi, vi phạm đổi thành nhắc nhở: chờ 3 ngày từ hôm đó; đang có việc nhắc nhở mở thì vào luôn.
- Tin "n HV" mở tab Ý thức của hồ sơ lớp; một HV mở hồ sơ HV.
- Migrate thêm người theo dõi SOS: không gửi tin, không thêm lại người đã tự bỏ.
