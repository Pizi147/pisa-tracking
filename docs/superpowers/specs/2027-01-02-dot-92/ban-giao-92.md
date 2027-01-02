# Bàn giao Đợt 92 · Chuông mỗi lần một tin (N629, N630, N631)

Nhánh `claude/dot-92-3fafa0`, nền `fef1570f8`. Kế hoạch: `ke-hoach.md`. Mẫu: `thiet-ke/v82/chuong.html` phương án ①.

## 1. Khoá tin nhận thêm HV hoặc thêm lần

Tìm bằng `dedupKey`, `LAM_MOI`, `MOI_LAI`, `tinCuSql`, `themVaoTinCu` và mọi câu `UPDATE notifications`.

### Trong bảng mục 2 của kế hoạch
| Khoá | Nơi gửi | Trước | Sau |
|---|---|---|---|
| `vang_lop:{lớp}:{tuần}` | `keHoach/tinVang.ts` | một tin mỗi lớp mỗi tuần | mỗi lần ghi vắng một tin |
| `case-mt:{lớp}:{MT}` | `cases/sos.ts` | một tin mỗi lớp mỗi MT | mỗi lần chốt điểm một tin |
| `cl-luot`, `cl-bg`, `cl-nt`, `cl-ngay`, `bao-ph-moi` | `classes/tinLuotChuyen.ts`, `classes/lienPhongBan.ts` | lượt sau vào tin chưa đọc | mỗi lượt một tin |
| `sap_nhan:{lớp đến}:{lớp nguồn}:{ngày}`, `lam_lai_ban_giao:{lớp}:{ngày}` | `classes/lenhChuyen.ts` | một tin mỗi lớp mỗi ngày | mỗi lượt một tin |
| `bl:cx:{bình luận}` | `worklist/binhLuan.ts` | một tin, đổi tên và số | mỗi người một tin |
| `gv:…:sua:{người}:{khung}` | `worklist/giaoViec.ts`, `yThuc/sosCha.ts` | gom 30 phút | giữ |

### Ngoài bảng (đã nhắn PTA Plan)
| Khoá | Nơi gửi | Hôm nay | Đề xuất |
|---|---|---|---|
| `nhan_case:{lớp}:{GV}:{ngày}` | `cases/tinNhanCase.ts` | HV sau trong ngày vào tin cũ, đã đọc thì bật lại | tách |
| `nt-ad:{việc chính}:{chi nhánh}` | `worklist/viecAdmin.ts` | HV vào sau sửa vào tin chưa đọc của Admin | tách |
| `bao-ph-vp:` | `yThuc/baoPhTvv.ts` | lần báo sau thay tin chưa đọc của cùng HV | tách |
| `bc-ph-nguoi:` | `classes/nguoiVietBc.ts` | đổi người viết lần sau sửa chữ tin chưa đọc | tách |
| `yt-bat-buoc:{HV}:{ngày}` | `yThuc` | cùng ngày đủ 3 vi phạm lần nữa thì bật lại | giữ (nhắc, không phải thêm người) |
| `bc-ph-han:` | `classes/dotBaoCaoPh.ts` | hạn mới thay tin hạn cũ | giữ |
| `tuyen-le:…:{ngày}`, `case_dong_gv:{case}:{ngày}` | `worklist/tuyenLe.ts`, `cases` | cùng HV, cùng ngày: lần sau đè chữ | giữ |
| `ban_giao_xn:{lệnh}`, `ban_giao_xong:` | `classes/banGiao.ts` | một lần bấm nhiều HV ra nhiều tin, gộp lúc hiện | một lần bấm một tin |
| `vp-tvv:` | `yThuc/nhacNho.ts` | lưu trên 8 HV ra hai tin cho TVV | một lần bấm một tin |
