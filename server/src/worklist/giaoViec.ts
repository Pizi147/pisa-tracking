/**
 * GV-1 (N58, chủ SP 20/11 — thiết kế `docs/superpowers/specs/2026-11-20-bpxl-giao-viec/thiet-ke.md` B, B2): KHUNG GIAO VIỆC LIÊN PHÒNG BAN, phần máy chủ.
 *
 * Một việc = (loai, ref_id). Áp cho việc có dòng lưu sẵn: `bao_ph` (viec_bao_ph — Trao đổi với PH về vi phạm / tình hình / Meeting của TVV) · `phoi_hop`
 * (sos_coordination_actions — Phối hợp SOS, Meeting CX, Trao đổi với PH về kết quả Test của GVCN) · `tinh_hinh` (tinh_hinh_hoc_tap chiều tvv_gvcn — GVCN trả lời) ·
 * `meeting` (meeting_phan — Xếp lịch họp · Kết quả meeting). PR sau (Vận hành, Trả lại vi phạm) thêm một dòng vào `BANG` / `MO` + một nhánh `docViec`.
 *
 *  · Phụ trách: `phu_trach_id` NULL = theo luật (suy khi đọc, như nay); có = người được giao — làm ĐƯỢC đúng việc đó (quyền kiểm theo việc ở nơi ghi).
 *    Ghi đè chỉ có hiệu lực khi người đó còn hoạt động + còn vai ở chi nhánh của việc: hết hiệu lực → về người theo luật (đọc: `docViec`; dữ liệu:
 *    `donGiaoHetHieuLuc` ở mọi chỗ đổi vai / xoá tài khoản / chuyển lớp — đặt NULL + lịch sử).
 *    Đổi được: người đang phụ trách · Head / Quản trị · CX trong phạm vi. Người nhận: tài khoản đang hoạt động có vai ở chi nhánh của việc. Không lý do.
 *    Người giao tự thành người theo dõi; người phụ trách trước (một người) thành người theo dõi. Hoàn tác = bản ghi đảo (`ghi_dao`, loại `giao_viec`).
 *  · Theo dõi (`viec_theo_doi`): chỉ xem + tin "Cập nhật" (giao / đổi người · đổi hạn · có kết quả · bỏ việc). Không tin quá hạn tự động.
 *    `nguon`: gvcn · tvv (mặc định theo vai — đổi GVCN / TVV thì chuyển theo) · gv_ghi · head (mặc định, không chuyển) · tay (người dùng / người giao).
 *  · Lịch sử: `viec_giao_lan` (người, theo dõi, phần Meeting) + `viec_han_lan` (hạn — bảng sẵn có). Xoá dòng việc → `donViec` (id được dùng lại).
 */
import { DS_JSON, db, docKhiMo, docNho, docTruoc, docTruocGhi, docTruocSauCong, tx } from '../db.ts';
import { boNguoiLucXong, laNguoiLucXong } from '../phanTich/viecDaXong.ts';
import type { LoaiNhanTin } from '../classes/lienPhongBan.ts';
import { chuHeThong, PERMISSIONS, TASK_PROGRESS_LABEL, laMeetingCx, laViecTvvBaoPh, tenHop, loaiBaoPh, nguonBaoPh, type TaskProgress, duongHoSoHocVien, hanBaoPhHieuLuc, ngayNgan, hanPhanMeeting, hanPhoiHop, ngayTheoGioVN, nhanLoaiXuLy, nhomChuyenLopCua, anQuaHan30, quaHanBaoPh, tenViec, laChoXuLy, hanThucHienTuMoc, nhanDotNgan } from '../../../shared/domain/index.ts';
import { bangLop, boVaiBpxl, can, laTvvCuaEm, laVaiThat, loadPrincipal, napTruocPhamVi, phanCongDangHoatDong, type Principal } from '../permissions.ts';
import { addDays, badRequest, chuTuDo, conflict, forbidden, isIsoDate, loi, notFound, nowIso } from '../util.ts';
import { demoToday, gioNay, nowNghiepVu } from '../demoConfig.ts';
import { datGioHan, gioHan, gioHanLo, gioMoiCua, hanKemGio } from './hanGio.ts';
import { docTinDoi, gopTinDoi, mucDoi, mucHan, mucMoTa, mucThat, nhanDoi, thanDoi, type TinSua } from './tinDoi.ts';
import type { MucDoi } from '../../../shared/domain/tinChuong.ts';
import { daQuaHan, soHanGio } from '../../../shared/domain/hienThiNgay.ts';
import { ghiNhatKy, notify, notifyLo, nguoiVaiCuaChiNhanh, quanLyCuaChiNhanh, writeAudit, type NhomTin, type TinMoi } from '../platform/audit.ts';
import { GhiDao, HOAN_TAC_PHUT, daoLai, luuGhiDao, timGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { HV_DANG_HOC_SQL, LOP_TU_DAT_SQL, LUOT_SAU_THI_SQL, SU_KIEN_TAM_DUNG_SQL, khoangTamDung, khoangTuSuKien } from '../students/tamDung.ts';
import { laNangCap, nguoiLam, nho, trongBoNho } from '../platform/nguCanhRequest.ts';
import { nhoThamChieu } from '../platform/mocHeThong.ts';
import { gvcnCuaEm, nguoiGiuDot, quanYThucNho, xemLienHePh, xemYThucHv } from '../yThuc/access.ts';
import type { BoChup } from '../platform/thungRac.ts';
import { chaCuaLuot, chaSua, docChaCuaLuot, giuChinhSos, goTinTuXongSos, themDongTheoDoi, type ChaSos, docGiuChinhSos, mocTuXongSos, nguoiBoTinSos, sosLuotSql } from '../yThuc/sosCha.ts';
import { aiBaoPh, dongCauPh, CHI_NHANH_EM, CHO_GV_SUA, CHUA_HT, DA_HT, nhanChoSua, coTheGhi, MO_TA_TAY_SQL, TRA_LOI_TH_SQL, daRutBaoPh, ghiChuNguoiGo, moTaViPham, suaHanBaoPh, tenMayViPham, viPhamThem, viPhamXuLy, xuLyCon, type ViPhamXuLy } from '../yThuc/baoPhTvv.ts';
import { docPhCuaViPham, traLaiNhieuViPham, type TraLaiMo } from '../yThuc/traLai.ts';
import { deNghiBoCua, dongBoPhoiHopTheoKetQuaMeeting, lucHanCuaToi, suaHanPhoiHop, moTaSosTuDong } from '../yThuc/phoiHop.ts';
import { diemCuaLuot } from '../fasttrack/attempts.ts';
import { loadSkillRows } from '../fasttrack/skillSchedule.ts';
import { hanHoiTinhHinh, suaCauHoiDuoc, suaTinhHinh } from '../yThuc/tinhHinh.ts';
import { giuViecQl, leadTvvCua, tvvConVai, vaiTvvConHieuLuc } from './viecTvv.ts';
import { nguoiGiuYThuc, nhanCoQuyetBac, trangThaiYThuc } from '../yThuc/trangThai.ts';
import { nguoiLucHan } from '../cases/lucHan.ts';
import { CHON_DA_MO } from '../cases/sosState.ts';
import type { WorkItem } from './mywork.ts';
import { tenBaiLop } from '../normal/regular.ts';
import { CON_VAI_BPXL, KHONG_TVV_SQL, coVai, conVaiO, headCua, itViecNhat, nguoiNhanTuDong, nhomVaiCn } from './nguoiNhan.ts';
import { coTheChotLoTrinh } from '../classes/quyenChuyenLop.ts';
import { nhanTinHetHieuLuc } from '../classes/lienPhongBan.ts';
import { CAU_PH_SQL, NHAN_BP_SQL, KHONG_NANG_SQL, TEN_LAN_SQL, tenLanXuLy, TEN_KHONG_NANG, type CauPh, LY_DO_CHO_DUYET_BO, laChonBuoc, BAC_CO_MEETING, bacNgan, LOAI_BP_SQL, TRAN_CHU_DAI, VAI_GDCN, VAI_LEAD_TVV, tenBaoPh, tenTin, veGiBaoPh, giaoCuaDong as giaoCuaDongChung, khoaCoKhan, khoaDongGiao, nhanTienDoVh, kyHieuKyNang, tenMon, TEN_VIEC_NHAN_TIN, tuLopCu } from '../../../shared/domain/index.ts';
import { BANG_KHUNG, CN_KHUNG, LOAI_KHUNG, NHAN_KHUNG, SID_KHUNG, giaoCua, giaoKhung, goLanHan, laKhung, type GiaoKhung, type LoaiKhung } from './khungViec.ts';
import { dongMacDinh, LO_BAO_PH_SQL } from './dongMacDinh.ts';
import { chuCuaLan, docQuyenMoTaLan, giuChuLanCu, lanCuaViecXong, quyenMoTaLan, suaMoTaLan } from '../yThuc/xuLy.ts';
import { buocVeTam, loiVeTam } from '../yThuc/sosVeTam.ts';
import { boDotTruoc, docViecKhung, docViecKhungLo, type ViecKhung } from './khungDoc.ts';
import { quyenBanGiao, viecBanGiao } from '../classes/banGiao.ts';
import { mocNghiepVu } from '../duyet/yeuCau.ts';
import { tepCuaNhieu, tepViecChinh, type AttachmentOwnerType, type AttachmentRow } from '../platform/attachments.ts';
import { BO_TUYEN_SQL, LEN_TAY_SQL, VE_CON_SQL, XL_CUA_VI_PHAM, hetBoTuyen, khoaCuaViec, kiemDocTuyen, nguoiBoTuyen, theoDoiVeCon, viecChinhQuaTuyen, type KhoaTuyen } from '../yThuc/tuyen.ts';
import { datKhanVh, phamVi as phamViVanHanh, quanLyVanHanh } from './mgmttasks.ts';
import { CHA_TUYEN_COT, CON_VC_SQL, EM_VC_SQL, KHUNG_TUYEN_SQL, LENH_VC_SQL, TVV_VC_SQL, docTuyenCha, nguoiViecChinh, theoDoiViecChinh, type NguoiViecChinh, type TuyenCha } from './tuyenChinh.ts';
import { noiChuyenLopTuyenLe } from './tuyenLe.ts';
import { xetLaiHen } from './viecHen.ts';
import { adminHetVai } from './viecAdmin.ts';
import { daBoTheoLichSu, gvCuaLop, gvcnCuaLop, theoDoiMacDinh, type NguoiMacDinh, type NhomTheoDoi } from './theoDoiMacDinh.ts';

/* TL-1 (N61): `tra_lai` = vi_pham_tra_lai — GV xử lý vi phạm / lần xử lý TVV trả lại (người theo luật = `nguoi_nhan`, hết vai → GVCN → Head). */
/* BAOPH-0 (N72 ⑥, 4.6 — chủ SP 26/11 "Cho mọi việc"): + `xu_ly` (Xử lý vi phạm — việc tính theo em, dòng `viec_xu_ly` id = em) · `da_thuc_hien` (discipline_measures da_duyet). */
/* LPB-0 (N73): + `nhan_tin` (viec_nhan_tin — việc BPXL "Nhận thông tin · Chuyển lớp / Đổi GV", việc của LỚP: không em, chi nhánh = `branch_id` của việc). */
/* LPB-1 (N73 ⑤): + 10 loại khung (`khungViec.ts` — việc TVV, Bàn giao, việc Head): việc tính khi đọc, bảng phụ id = đơn vị việc (mẫu `xu_ly`). */
export const LOAI_GIAO = ['bao_ph', 'phoi_hop', 'tinh_hinh', 'meeting', 'tra_lai', 'xu_ly', 'da_thuc_hien', 'nhan_tin', ...LOAI_KHUNG] as const;
export type LoaiGiao = (typeof LOAI_GIAO)[number];
/**
 * VH-1 (N59): việc Vận hành (`tasks`) dùng CHUNG người theo dõi (`viec_theo_doi`), tin "Cập nhật" (`baoTheoDoi`), dọn id (`donViec`), hết hiệu lực
 * (`donGiaoHetHieuLuc`) — KHÔNG đi đường đổi người / hạn / Hoàn tác của `LOAI_GIAO` (người phụ trách = `assignee_user_id`, không có "theo luật";
 * sửa ở `worklist/mgmttasks.ts`). Chi nhánh = `tasks.branch_id` (NULL = Toàn hệ thống: ai có vai đang hiệu lực ở đâu cũng được).
 */
export type LoaiTheoDoi = LoaiGiao | 'van_hanh';
export const BANG: Record<LoaiTheoDoi, string> = { bao_ph: 'viec_bao_ph', phoi_hop: 'sos_coordination_actions', tinh_hinh: 'tinh_hinh_hoc_tap', meeting: 'meeting_phan', tra_lai: 'vi_pham_tra_lai',
  xu_ly: 'viec_xu_ly', da_thuc_hien: 'discipline_measures', nhan_tin: 'viec_nhan_tin', van_hanh: 'tasks', ...BANG_KHUNG };
/** Bảng → loại việc (bản ghi đảo xoá dòng việc → `donViec`). */
export const LOAI_CUA_BANG: Readonly<Record<string, LoaiTheoDoi>> = Object.fromEntries(Object.entries(BANG).map(([l, b]) => [b, l as LoaiTheoDoi]));
/** Câu SQL chi nhánh của việc Vận hành cho `HOAT_DONG_O` (`cn` = biểu thức chi nhánh; NULL → mọi vai đang hiệu lực). */
export const CN_VH = (cn: string) => `COALESCE(${cn}, ur_.branch_id)`;
/**
 * CHA-CON (chủ SP 30/11, việc nhiều tầng): id việc GỐC (không còn cha) của việc `col` — hạng mục / lớp / HV của việc con theo việc gốc. Câu con tương quan, chạy theo
 * chỉ mục khoá chính (vài tầng). UNION (không ALL): dữ liệu lỡ thành vòng cha–con thì câu dừng (không có gốc → NULL), không treo.
 */
export const GOC_VH = (col: string) => `(WITH RECURSIVE len_(id, cha) AS (SELECT id, parent_task_id FROM tasks WHERE id = ${col}
  UNION SELECT x_.id, x_.parent_task_id FROM tasks x_ JOIN len_ ON x_.id = len_.cha) SELECT id FROM len_ WHERE cha IS NULL)`;
/** CHA-CON: mọi việc con / cháu của việc `ph` (chỉ mục `idx_task_parent`) — dùng `${CAY_VH(ph)} SELECT id FROM cay_`. UNION: vòng không treo. */
export const CAY_VH = (ph: string) => `WITH RECURSIVE cay_(id) AS (SELECT id FROM tasks WHERE parent_task_id = ${ph} UNION SELECT x_.id FROM tasks x_ JOIN cay_ ON x_.parent_task_id = cay_.id)`;
/** Điều kiện "việc còn mở" của từng bảng (không bí danh). */
const MO: Record<LoaiGiao, string> = { bao_ph: `trang_thai = 'mo'`, phoi_hop: `status = 'pending'`, tinh_hinh: `trang_thai = 'mo'`, meeting: `trang_thai = 'mo'`, tra_lai: `trang_thai = 'mo'`,
  xu_ly: `trang_thai = 'mo'`, da_thuc_hien: `status = 'da_duyet'`, nhan_tin: `trang_thai = 'mo'`,
  ...(Object.fromEntries(LOAI_KHUNG.map((l) => [l, `trang_thai = 'mo'`])) as Record<LoaiKhung, string>) };
/** Tuyến quá hạn PR-B (`worklist/quaHan.ts`): bảng + điều kiện "còn mở" của loại việc — gỡ dòng theo dõi `qua_han` của việc đã đóng. */
export const BANG_VIEC_MO = (loai: LoaiTheoDoi): { bang: string; mo: string } | null =>
  loai === 'van_hanh' ? { bang: 'tasks', mo: `progress NOT IN ('done', 'stopped')` } : loai in MO ? { bang: BANG[loai], mo: (MO as Record<string, string>)[loai] } : null;
const NHAN_LOAI: Record<LoaiTheoDoi, string> = { bao_ph: 'Trao đổi với PH', phoi_hop: 'Phối hợp SOS', tinh_hinh: 'Tình hình học tập', meeting: 'Meeting CX/GĐCN', tra_lai: 'Vi phạm bị trả lại',
  xu_ly: 'Xử lý vi phạm', da_thuc_hien: 'Đã thực hiện', nhan_tin: 'Nhận thông tin', van_hanh: 'Vận hành', ...NHAN_KHUNG };
const LOAI_GHI_DAO = 'giao_viec';
/** N273 c14: lần "Đã thực hiện" đã xong hiện hạn LÚC LÀM — em vào lớp đang học trước ngày thực hiện (chuyển lớp khi việc đang chờ) → hạn từ ngày vào lớp; chuyển sau → hạn cũ. */
const hanXong = (r: { quyet_luc?: string | null; performed_on?: string | null }, mocLop: string | null): string | null =>
  r.quyet_luc ? hanThucHienTuMoc(r.quyet_luc, mocLop && r.performed_on && mocLop <= r.performed_on.slice(0, 10) ? mocLop : null) : null;
/** Vai BPXL (PR BPXL-1 thêm) — tìm theo khoá chuỗi; chưa có vai / chưa có người → TVV của em (N58). */
export const VAI_BPXL = 'scheduler';
export const PHAN_MEETING = ['xep_lich', 'ket_qua'] as const;
export type PhanMeeting = (typeof PHAN_MEETING)[number];
export type Nguon = 'gvcn' | 'tvv' | 'gv_ghi' | 'head' | 'cx' | 'tay' | 'tag';   // N197: 'tag' = được nhắc trong bình luận

import { doiBpxl } from './xemViec.ts';
import { HT_TAY_SQL, ganHtCha, ganTuDong, type HtBuoc } from './htBuoc.ts';
import { CHA_XONG_SQL, CN_EM, CON_LAM, HOAT_DONG_O, O_VIEC_CHINH, KHUNG_SQL, LENH_BAO_PH_SQL, LO_LENH_SQL, SUA_LA_GVCN_SQL, TU_GIAO_SQL, conHieuLuc, conLam } from './hieuLuc.ts';
export { CON_LAM, HOAT_DONG_O, conHieuLuc, conLam };   // rà #2233 P1-6: định nghĩa ở tệp lá hieuLuc.ts
/** Câu SQL: id em của một dòng việc (`v` = bí danh bảng việc). */
const SID_VIEC: Record<LoaiGiao, (v: string) => string> = {
  bao_ph: (v) => `${v}.student_id`, phoi_hop: (v) => `${v}.student_id`, tinh_hinh: (v) => `${v}.student_id`, tra_lai: (v) => `${v}.student_id`,
  xu_ly: (v) => `${v}.student_id`, da_thuc_hien: (v) => `${v}.student_id`,
  meeting: (v) => `COALESCE(${v}.student_id, (SELECT x_.student_id FROM sos_coordination_actions x_ WHERE x_.id = ${v}.phoi_hop_id))`,   // N282: phần Meeting vi phạm không có dòng phối hợp
  nhan_tin: () => 'NULL',
  ...SID_KHUNG,
};
/** Mọi loại việc theo HV: bảng + câu SQL id HV (bí danh `v`) — bản chụp Hoàn tác chuyển lớp (`dongDaoChuyenNgay`) trả người phụ trách / theo dõi mà `sauDoiChiNhanhEm` đổi. */
export const VIEC_THEO_EM = LOAI_GIAO.filter((l) => SID_VIEC[l]('v') !== 'NULL').map((loai) => ({ loai, bang: BANG[loai], sid: SID_VIEC[loai]('v') }));
/** Câu SQL: chi nhánh HIỆN TẠI của một dòng việc — chi nhánh em; việc của lớp (`nhan_tin`) = chi nhánh lớp. */
const CN_VIEC = (loai: LoaiGiao, v: string) => (laKhung(loai) ? CN_KHUNG(loai, v) : loai === 'nhan_tin' ? `${v}.branch_id` : CN_EM(SID_VIEC[loai](v)));
/** LPB-0 (N77): người còn hiệu lực với việc Nhận thông tin — vai ở chi nhánh lớp, hoặc còn vai BPXL bất kỳ (BPXL xếp lịch mọi chi nhánh). */
export const HL_NHAN_TIN = (u: string, cn: string) => `(${HOAT_DONG_O(u, cn)} OR ${CON_VAI_BPXL(u)})`;
/**
 * LOI-4 (chủ SP 28/11, câu 6): chuyển lớp khác chi nhánh — GVCN ĐANG phụ trách lớp NGUỒN của một em trong việc Nhận thông tin `viec` theo dõi được việc đó dù không có
 * vai ở chi nhánh lớp đích (còn hoạt động + còn vai ở chi nhánh lớp nguồn). Head lớp nguồn không (chỉ `HL_NHAN_TIN`). Chỉ cho NGƯỜI THEO DÕI, không cho người nhận việc.
 */
export const GVCN_NGUON_NT = (u: string, viec: string) => `EXISTS (SELECT 1 FROM viec_nhan_tin_dong d_ JOIN lenh_chuyen_lop l_ ON l_.id = d_.lenh_id
  JOIN teacher_assignments ta_ ON ta_.class_id = l_.lop_nguon_id WHERE d_.viec_id = ${viec} AND COALESCE(d_.mau, '') != 'x' AND ta_.user_id = ${u} AND ta_.is_core = 1 AND ta_.status = 'active'
  AND ta_.effective_from <= '${demoToday()}' AND (ta_.effective_to IS NULL OR ta_.effective_to >= '${demoToday()}')
  AND ${HOAT_DONG_O(u, '(SELECT c_.branch_id FROM classes c_ WHERE c_.id = l_.lop_nguon_id)')})`;
/** Câu SQL "còn hoạt động + còn vai ở chi nhánh của việc" theo loại. `viec` (id việc) có → người THEO DÕI việc Nhận thông tin gồm cả GVCN lớp nguồn (`GVCN_NGUON_NT`). */
export const HD_VIEC = (loai: LoaiTheoDoi, u: string, cn: string, viec?: string) => (loai === 'nhan_tin'
  ? (viec ? `(${HL_NHAN_TIN(u, cn)} OR ${GVCN_NGUON_NT(u, viec)})` : HL_NHAN_TIN(u, cn)) : HOAT_DONG_O(u, loai === 'van_hanh' ? CN_VH(cn) : cn));

export function docLoai(v: unknown): LoaiGiao {
  const s = String(v ?? '');
  if (!(LOAI_GIAO as readonly string[]).includes(s)) throw badRequest('Loại việc không hợp lệ.');
  return s as LoaiGiao;
}

export type Viec = {
  loai: LoaiGiao; id: number; row: any; /** null = việc của lớp (`nhan_tin`). */ studentId: number | null; tenEm: string; tvv: number | null; gvcn: number | null; branchId: number | null; mo: boolean; tieuDe: string;
  /** Người được giao CÒN hiệu lực (null = theo luật — kể cả khi người được giao đã hết vai / bị xoá). */
  pt: number | null;
  /** N167: có tên riêng (`viec_ten`) → `tieuDe` đã thay, đây là tiêu đề máy đặt. */
  tenMay?: string;
  /** Người phụ trách theo luật (có thể nhiều: QL chi nhánh / BPXL / CX). */
  macDinh: number[];
  /** Người đang phụ trách: người được giao, không có → theo luật. */
  phuTrach: number[];
};

const ten = (r: any) => r.full_name as string;
/** GV-3 (PTA chốt): nhãn vai của người theo dõi — vai cao nhất LIÊN QUAN tới việc: Head · CX (vai ở chi nhánh việc / toàn hệ thống) > GVCN · TVV của em > GV ghi vi phạm > vai TVV
 * > Admin · Quản trị > GV. Không vai nào → null (web không gắn nhãn). `t.vai` = các khoá vai (group_concat) đọc cùng câu theo dõi. */
export type VaiTheoDoi = 'nhac' | 'head' | 'gdcn' | 'cx' | 'lead_tvv' | 'gvcn' | 'tvv' | 'gv_ghi' | 'admin' | 'qt' | 'gv' | 'bpxl' | 'giao' | 'viec_con';
/** PR ① (bảng L01a + N173): nhóm luật theo dõi của từng loại khung — vận hành lớp có Admin CN; bước tiếp (học thuật, về một em) Head · GĐCN · GVBM; chốt lộ trình Head · GĐCN. N470: việc của HV thêm TVV; Xếp lịch MT thêm BPXL chi nhánh. */
const NHOM_KHUNG: Record<LoaiKhung, NhomTheoDoi> = {
  buoc_tiep: 'buoc_tiep', thi_that: 'van_hanh_lop', bo_sung_ho_so: 'van_hanh_lop', xep_lich_mt: 'xep_lich',
  ban_giao: 'ban_giao', ban_giao_mon: 'ban_giao', ban_giao_gv: 'ban_giao', chot_lo_trinh: 'chot_lo_trinh',
};
/**
 * PTA 28/11 (a) — tiền lệ #2290, luật 26/11 "lead chủ yếu theo dõi việc đã giao": việc KHUNG đã GIAO cho người khác (`pt`) có người theo dõi MẶC ĐỊNH, TÍNH KHI ĐỌC
 * (không chèn `viec_theo_doi`) — PR ① (N167, N173): `theoDoiMacDinh` (Head + GĐCN chi nhánh việc · Admin CN ở việc vận hành · GVBM lớp đang học của em + TVV ở việc về một em, BPXL ở Xếp lịch MT);
 * trừ người được giao và người đã bỏ theo dõi (`daBo`). MỘT hàm cho khối (`xemGiaoViec`), bỏ theo dõi (`boTheoDoi`) và tab Đang theo dõi (`viecTheoDoi`). 0 câu.
 * Việc đang ở người theo luật: không người theo dõi mặc định (Head thấy ở "Tất cả"; việc khung chưa giao tính khi đọc, chưa có dòng).
 */
export const theoDoiMacDinhKhung = (g: { loai: string; pt: number | null; cn: number | null; lopEm: readonly number[]; tvv: number | null }, daBo?: (uid: number) => boolean): NguoiMacDinh[] =>
  (laKhung(g.loai) && g.pt ? theoDoiMacDinh({ nhom: NHOM_KHUNG[g.loai], cn: g.cn, lop: g.lopEm, tvv: [g.tvv], tru: [g.pt], daBo }) : []);
/** Một việc khung đã đọc (`Viec`): lớp đang học của em đọc riêng (+1 câu, chỉ khi về một em — panel / bỏ theo dõi, không ở danh sách). `chuaGiao` (N494 ②): khung của việc
 *  máy sinh chưa giao ai cũng hiện người theo luật; danh sách và chuông không truyền (N499 ⑨). */
const macDinhKhungCua = (v: Viec, daBo?: (uid: number) => boolean, chuaGiao = false): NguoiMacDinh[] => !laKhung(v.loai) || !(v.pt || chuaGiao) ? [] : theoDoiMacDinh({ nhom: NHOM_KHUNG[v.loai], cn: v.branchId, tvv: [v.tvv], tru: v.phuTrach, daBo,
  lop: v.studentId == null ? [] : (db().prepare(`SELECT class_id AS c FROM enrollments WHERE student_id = ? AND status = 'active'`).all(v.studentId) as { c: number }[]).map((r) => r.c) });

/**
 * PR ① (PTA 08/12): việc con LẺ — người theo dõi mặc định tính khi đọc CHỈ khi việc ĐỨNG MỘT MÌNH. Nằm trong việc chính đã tính mặc định → null, người theo dõi thấy qua
 * việc chính (L04a): Phối hợp SOS · Meeting (việc chính SOS `chaCuaLuot`) · Trao đổi với PH Chuyển lớp / Nhận thông tin khi tuyến CÓ việc chính
 * (`tuyenChinh`). Đứng một mình: vi phạm (Trao đổi với PH vi phạm / báo lại / chờ GV sửa · Vi phạm bị trả lại · Xử lý vi phạm · Đã thực hiện) → nhóm vi phạm ·
 * Chuyển lớp / Nhận thông tin chưa có việc chính → bàn giao · Tình hình học tập · Trao đổi với PH khác → L04 chung. Bảng: ban-giao-tuyen-viec.md 8.7.
 */
export const nhomViecLe = (loai: string, r: { phoi_hop_id?: number | null; lenh_chuyen_id?: number | null; measure_id?: number | null; bao_lai_cua?: number | null; tra_lai_id?: number | null },
  coChinh: boolean): NhomTheoDoi | null =>
  loai === 'phoi_hop' || loai === 'meeting' || laKhung(loai) ? null
  : loai === 'nhan_tin' ? (coChinh ? null : 'ban_giao')
  : loai === 'bao_ph' ? (   // N279 ③ (thắng N258): Trao đổi với PH của tuyến SOS cũng có người theo dõi như việc lẻ; tab vẫn một dòng mỗi SOS (`theoDoiTuyen`)
    r.lenh_chuyen_id != null ? (coChinh ? null : 'ban_giao')
    : r.measure_id != null || r.bao_lai_cua != null || r.tra_lai_id != null ? 'vi_pham' : 'hv')
  : loai === 'tinh_hinh' ? 'hv' : 'vi_pham';
/* Câu SQL dùng chung panel + tab: lớp đang học của em (JSON) · lớp nguồn + đích của lệnh chuyển lớp (JSON) · tuyến có việc chính (Chuyển lớp theo lệnh; Nhận thông tin: Đổi GV theo việc, Chuyển lớp theo lệnh của dòng). */
const LOP_EM_SQL = (sid: string) => `(SELECT json_group_array(e_.class_id) FROM enrollments e_ WHERE e_.student_id = ${sid} AND e_.status = 'active')`;
const LENH_LOP_SQL = (lenh: string) => `(SELECT json_array(l_.lop_nguon_id, l_.lop_dich_id) FROM lenh_chuyen_lop l_ WHERE l_.id = ${lenh})`;
/* N204 H1: việc chính Chuyển lớp = khung một lần chuyển, neo ở một lệnh của lô (`LO_LENH_SQL`). */
const CHINH_CL_SQL = (lenh: string) => `EXISTS (SELECT 1 FROM tasks t_ WHERE t_.tuyen_loai = 'chuyen_lop' AND t_.tuyen_khoa IN ${LO_LENH_SQL(lenh)})`;
const CHINH_NT_SQL = (v: string) => `(EXISTS (SELECT 1 FROM tasks t_ WHERE ${v}.loai = 'doi_gv' AND t_.tuyen_loai = 'doi_gv' AND t_.tuyen_khoa = ${v}.id)
  OR EXISTS (SELECT 1 FROM viec_nhan_tin_dong d_ JOIN tasks t_ ON t_.tuyen_loai = 'chuyen_lop' AND t_.tuyen_khoa IN ${LO_LENH_SQL('d_.lenh_id')} WHERE d_.viec_id = ${v}.id))`;
/** N470: người giữ Trao đổi với PH / phần Meeting còn mở của lần xử lý `v` (HV `s`) — TVV giữ bước thì không thêm dòng theo dõi. */
const GIU_XL_SQL = (xl: string, them = '') => `(SELECT json_group_array(COALESCE(b_.phu_trach_id, s.consultant_user_id)) FROM viec_bao_ph b_ WHERE b_.student_id = s.id AND b_.trang_thai = 'mo' AND (b_.measure_id = ${xl} OR b_.bao_lai_cua = ${xl}${them})) AS md_giu,
        (SELECT json_group_array(json_array(mp_.phan, mp_.phu_trach_id, mp_.nguoi_luat)) FROM meeting_phan mp_ WHERE mp_.xu_ly_id = ${xl} AND mp_.trang_thai = 'mo') AS md_hop`;
const lopLe = (loai: string, lop: string | null, lenh: string | null): number[] => (loai === 'nhan_tin' ? [] : [...JSON.parse(lop ?? '[]'), ...(lenh ? JSON.parse(lenh) : [])]);
/** Người theo dõi mặc định của MỘT việc đã đọc (`Viec`): việc khung (`macDinhKhungCua`) · việc con lẻ đứng một mình (+1 câu: lớp + việc chính; việc trong SOS: 0 câu). */
const macDinhCua = (v: Viec, daBo?: (uid: number) => boolean, chuaGiao = false): NguoiMacDinh[] => {
  if (laKhung(v.loai)) return macDinhKhungCua(v, daBo, chuaGiao);
  /* N478 câu 21: họp của lần xử lý vi phạm không có việc chính — người theo dõi của nhóm vi phạm (tab Đang theo dõi vẫn một dòng mỗi lần xử lý). */
  const hopVp = v.loai === 'meeting' && v.row.xu_ly_id != null;
  if (!hopVp && nhomViecLe(v.loai, v.row, false) == null) return [];
  const nt = v.loai === 'nhan_tin' ? v.id : 0;
  /* Lớp em / lệnh / việc chính đã đọc kèm dòng việc ở `docViec` (md_*: 0 câu thêm); nhan_tin đọc riêng một câu. */
  const k = 'md_lop' in v.row ? { lop: v.row.md_lop, lenh: v.row.md_lenh ?? null, chinh: v.row.md_chinh ?? 0 } : db().prepare(`SELECT ${LOP_EM_SQL('?1')} AS lop, ${LENH_LOP_SQL('?2')} AS lenh,
      CASE WHEN ?3 > 0 THEN (SELECT ${CHINH_NT_SQL('v')} FROM viec_nhan_tin v WHERE v.id = ?3) ELSE ${CHINH_CL_SQL('?2')} END AS chinh`)
    .get(v.studentId, v.loai === 'bao_ph' ? v.row.lenh_chuyen_id ?? null : null, nt) as { lop: string; lenh: string | null; chinh: number };
  const nhom = hopVp ? 'vi_pham' : nhomViecLe(v.loai, v.row, !!k.chinh);
  return nhom ? theoDoiMacDinh({ nhom, cn: v.branchId, lop: lopLe(v.loai, k.lop, k.lenh), gvcn: v.gvcn, tvv: [v.tvv], tru: v.phuTrach, giuBuoc: v.row.md_giu ? [...JSON.parse(v.row.md_giu), ...nguoiGiuHop(v.row.md_hop, v.branchId, v.tvv, true)] : [], daBo }) : [];
};
/** PR ① (N167): người theo dõi mặc định nhận chuông giao / đổi hạn như người có dòng — trừ người đã bỏ (T1). Chỉ đường ghi: +1 câu khi có người mặc định.
 * ponytail: Khẩn + lượt quét "xong" việc khung chưa gửi người mặc định (Khẩn: nơi gọi tự truyền người nhận; quét đêm: tránh câu theo từng việc) — S5 `thong-bao`. */
/**
 * HAN-6 (PTA rà PR ①): chuông sửa hạn Trao đổi với PH — người mặc định từ dòng việc nơi gọi ĐÃ đọc (`loadViec`), không đọc lại việc (`docViec` 5 câu):
 * MỘT câu: lớp đang học (mới nhất trước) + GVCN lớp đó (như `gvcnCuaEm`) + việc chính Chuyển lớp + lịch sử bỏ theo dõi.
 * ponytail: người giữ trừ ra = người được giao, không có → TVV của HV (không lùi Lead / Head như `docViec`) — Head giữ thay vẫn nhận chuông như người theo dõi.
 */
export const nhanMacDinhBaoPh = (x: { id: number; student_id: number; em_branch: number | null; phu_trach_id: number | null; consultant_user_id: number | null;
  lenh_chuyen_id: number | null; lc_nguon_id: number | null; lc_dich_id: number | null; phoi_hop_id: number | null; ph_kind: string | null; measure_id: number | null; bao_lai_cua: number | null; tra_lai_id: number | null }): number[] => {
  if (nhomViecLe('bao_ph', x, false) == null) return [];
  const k = db().prepare(`SELECT (SELECT json_group_array(class_id) FROM (SELECT class_id FROM enrollments WHERE student_id = ?1 AND status = 'active' ORDER BY id DESC)) AS lop,
      (SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = (SELECT class_id FROM enrollments WHERE student_id = ?1 AND status = 'active' ORDER BY id DESC LIMIT 1)
        AND ta.is_core = 1 AND ta.status = 'active' AND ta.effective_from <= ?4 AND (ta.effective_to IS NULL OR ta.effective_to >= ?4) ORDER BY ta.id LIMIT 1) AS gvcn,
      ${CHINH_CL_SQL('?2')} AS chinh, (SELECT json_group_array(json_object('truong', truong, 'cu', cu, 'moi', moi)) FROM
      (SELECT truong, cu, moi FROM viec_giao_lan WHERE loai = 'bao_ph' AND ref_id = ?3 AND truong = 'theo_doi' ORDER BY id)) AS lan`)
    .get(x.student_id, x.lenh_chuyen_id, x.id, demoToday()) as { lop: string; gvcn: number | null; chinh: number; lan: string };
  const nhom = nhomViecLe('bao_ph', x, !!k.chinh);
  if (!nhom) return [];
  const lopEm: number[] = JSON.parse(k.lop);
  return theoDoiMacDinh({ nhom, cn: x.em_branch, lop: [...lopEm, ...(x.lenh_chuyen_id != null ? [x.lc_nguon_id, x.lc_dich_id] : [])], gvcn: k.gvcn,
    tvv: [x.consultant_user_id], tru: [x.phu_trach_id ?? x.consultant_user_id], daBo: daBoTheoLichSu(JSON.parse(k.lan)) }).map((m) => m.u);
};
const daBoCua = (v: Viec) => daBoTheoLichSu(db().prepare(`SELECT truong, cu, moi FROM viec_giao_lan WHERE loai = ? AND ref_id = ? AND truong = 'theo_doi' ORDER BY id`).all(v.loai, v.id) as any[]);
const themMacDinh = (v: Viec): number[] => {
  const md = macDinhCua(v);
  if (!md.length) return [];
  const bo = daBoCua(v);
  return md.filter((x) => !bo(x.u)).map((x) => x.u);
};
/** N478 câu 21: người theo dõi mặc định nhận tin "Có kết quả" của việc (đã trừ người tự bỏ). */
export const macDinhNhanTin = (v: Viec): number[] => themMacDinh(v);
/** N258 (PR-25): phần Meeting tuyến SOS không còn dòng theo dõi máy thêm — tin Đổi kết quả / Khôi phục họp vẫn tới TVV của HV (báo lại PH) + GVCN, trừ người đã tự bỏ theo dõi. */
const themHop = (v: Viec): number[] => {
  const bo = daBoCua(v);
  return [v.tvv, v.gvcn].filter((u): u is number => !!u && !bo(u));
};

const vaiTheoDoi = (v: Viec, t: { user_id: number; nguon: string; vai: string | null }): VaiTheoDoi | null => {
  const k = new Set((t.vai ?? '').split(',').filter(Boolean));
  if (t.nguon === 'tag') return 'nhac';   // N197: được nhắc trong bình luận
  return k.has('manager') ? 'head' : k.has(VAI_GDCN) ? 'gdcn' : k.has('cx') ? 'cx' : t.user_id === v.gvcn ? 'gvcn' : t.user_id === v.tvv ? 'tvv' : t.nguon === 'gv_ghi' ? 'gv_ghi' : k.has('consultant') ? 'tvv' : k.has(VAI_LEAD_TVV) ? 'lead_tvv'
    : k.has('office_admin') ? 'admin' : k.has('system_admin') ? 'qt' : k.has('teacher') ? 'gv' : null;
};
/** Head chi nhánh (chi nhánh NULL → Head toàn hệ thống); không có ai → Quản trị. */
/* VAI-0 (N74): MỘT người — Head chi nhánh gán sớm nhất → Head toàn hệ thống → Quản trị (`headCua`). */
export const ql = (branchId: number | null): number[] => { const h = headCua(branchId); return h ? [h] : []; };
/** Người giữ việc Trao đổi với PH theo luật (chưa giao ai): TVV còn vai → Lead TVV chốt lúc sinh → Head. */
const giuBaoPh = (tvv: number | null, nguoiLuat: number | null, cn: number | null): number[] =>
  tvv && tvvConVai(tvv, cn) ? [tvv] : conVaiO(nguoiLuat, VAI_LEAD_TVV, cn) ? [nguoiLuat!] : ql(cn);
const hoatDongO = (uid: number, branchId: number | null) => (db().prepare(`SELECT ${HOAT_DONG_O('?', '?')} AS ok`).get(uid, branchId) as any).ok === 1;
/** AU-2111 P0-01: người giao (`giao_boi`; Hoàn tác: người đã đổi) chỉ có quyền theo việc khi còn làm việc — như người được giao. N287: không xét chi nhánh. */
export const laNguoiGiao = (p: Principal, v: { giao_boi?: number | null }) =>
  v.giao_boi != null && v.giao_boi === p.userId && conLam(p.userId);   // GET: một câu cho cả panel

/** N91 (chủ SP 30/11): ngày tính hạn phần Meeting = lúc phần sinh (lên SOS — `tao_luc`, ngày nghiệp vụ), không chờ GVCN xác nhận; thiếu → hôm nay nghiệp vụ. */
const ngayMeeting = (taoLuc: string | null | undefined): string => ngayTheoGioVN(taoLuc) ?? demoToday();

/** Đọc một việc + người theo luật (vài câu, chỉ ở đường panel / ghi — không ở /my-work). */
/** N167 tên ghi đè: tên người dùng đặt lại theo `loai:id` (bảng nhỏ, nhớ theo tiến trình qua trigger `tham-chieu` — 0 câu trong request). Nơi gọi không sửa tại chỗ. */
export const tenGhiDeMap = (): ReadonlyMap<string, string> => nhoThamChieu('viec-ten', () =>
  new Map((db().prepare('SELECT loai, ref_id, ten FROM viec_ten').all() as { loai: string; ref_id: number; ten: string }[]).map((r) => [`${r.loai}:${r.ref_id}`, r.ten])));
/** Tên hiện: tên riêng thay phần tên máy, giữ đuôi " · HV" khi tên máy có. */
export const apTen = (may: string, rieng: string | null | undefined, hv: string | null | undefined): string =>
  !rieng ? may : hv && may.endsWith(` · ${hv}`) ? `${rieng} · ${hv}` : rieng;
/** Đợt 83b: việc đã sang đợt mới mà dòng trong bảng còn là của đợt TRƯỚC (`damBaoDong` dọn ở lần ghi đầu): chữ, tên, cờ Khẩn, lịch sử, theo dõi gắn theo id là của đợt trước, không đọc. */
const conDotTruoc = (v: Viec): boolean => v.mo && (v.loai === 'xu_ly' || (laKhung(v.loai) && v.loai !== 'ban_giao_gv')) && !!v.row.trang_thai && v.row.trang_thai !== 'mo';
const ganTen = (v: Viec, ten = tenGhiDeMap()): Viec => {
  const rieng = conDotTruoc(v) ? undefined : ten.get(`${v.loai}:${v.id}`);
  return rieng ? { ...v, tenMay: v.tieuDe, tieuDe: apTen(v.tieuDe, rieng, v.tenEm) } : v;
};

export function docViec(loai: LoaiGiao, id: number): Viec {
  return ganTen(docViecMay(loai, id));
}
const dongViecBaoPh = (id: number): any => db().prepare(`SELECT v.*, ${NHAN_BP_SQL('v')} AS nhan_nay, s.full_name, s.consultant_user_id AS tvv, ${CHI_NHANH_EM} AS em_branch, m.status AS xu_ly_status,
        m.kind AS mt_kind, m.custom_name AS mt_ten, m.note AS mt_note, m.created_by AS xl_ghi, ${MO_TA_TAY_SQL} AS mt_tay, (SELECT COALESCE(${TRA_LOI_TH_SQL('th')}, th.noi_dung) FROM tinh_hinh_hoc_tap th WHERE th.id = v.tinh_hinh_id) AS th_nd, (SELECT ${TRA_LOI_TH_SQL('th')} IS NOT NULL FROM tinh_hinh_hoc_tap th WHERE th.id = v.tinh_hinh_id) AS th_tl, (SELECT th.trang_thai = 'rut' AND th.rut_boi IS NOT NULL FROM tinh_hinh_hoc_tap th WHERE th.id = v.tinh_hinh_id) AS th_rut, ${CAU_PH_SQL('v')} AS md_cau,
        (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = v.phoi_hop_id) AS attempt_id, (SELECT x.kind FROM sos_coordination_actions x WHERE x.id = v.phoi_hop_id) AS ph_kind,
        (SELECT a.attempt_no FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id WHERE x.id = v.phoi_hop_id) AS ph_luot,
        ${LOP_EM_SQL('v.student_id')} AS md_lop, ${LENH_LOP_SQL('v.lenh_chuyen_id')} AS md_lenh, ${CHINH_CL_SQL('v.lenh_chuyen_id')} AS md_chinh, CASE WHEN v.lenh_chuyen_id IS NOT NULL THEN ${LO_BAO_PH_SQL} END AS md_lo FROM viec_bao_ph v
        JOIN students s ON s.id = v.student_id LEFT JOIN discipline_measures m ON m.id = COALESCE(v.measure_id, v.bao_lai_cua) WHERE v.id = ?`).get(id);
function docViecMay(loai: LoaiGiao, id: number): Viec {
  if (!Number.isInteger(id) || id <= 0) throw badRequest('Việc không hợp lệ.');
  if (loai === 'nhan_tin') return docViecNhanTin(id);
  if (laKhung(loai)) return ganKhung(loai, id, docViecKhung(loai, id));
  const homNay = demoToday();
  let r: any;
  if (loai === 'meeting') {
    /* N282: phần Meeting của lần xử lý vi phạm (`xu_ly_id`) — không dòng phối hợp; `xl_kind` / `xl_ten` = bậc xử lý. */
    r = dongViecHop(id);
  } else if (loai === 'xu_ly') {
    /* 4.6: việc tính theo em — chưa ai giao / đặt hạn thì chưa có dòng (đọc như dòng rỗng, `id` = em). */
    /* Dòng của đợt trước đọc như chưa giao khi việc tính lại (`boDotTruoc` dưới — đợt mới, `damBaoDong` làm lại dòng khi ghi). */
    r = db().prepare(`SELECT s.id AS id, s.id AS student_id, x.trang_thai, x.han_chon, x.phu_trach_id, x.giao_boi, x.giao_luc, s.full_name, s.consultant_user_id AS tvv, ${CHI_NHANH_EM} AS em_branch, ${LOP_EM_SQL('s.id')} AS md_lop
        FROM students s LEFT JOIN viec_xu_ly x ON x.id = s.id WHERE s.id = ?`).get(id);
  } else if (loai === 'bao_ph') {
    r = dongViecBaoPh(id);
  } else {
    r = dongViecThuong(loai, id);
  }
  if (!r) throw notFound('Không tìm thấy việc.');
  /* (13) chi nhánh HIỆN TẠI của em; phần Meeting em chưa có chi nhánh → ảnh chụp lúc tạo; vẫn NULL → Head toàn hệ thống / Quản trị. */
  const branchId: number | null = r.em_branch ?? (loai === 'meeting' ? r.branch_id ?? null : null);
  const tvv: number | null = r.tvv ?? null;
  const gvcn = gvcnCuaEm(r.student_id, homNay).gvcn;
  let macDinh: number[]; let mo: boolean; let tieuDe: string;
  if (loai === 'bao_ph') {
    macDinh = giuBaoPh(tvv, r.nguoi_luat, branchId);   // TVV hết vai = chưa có TVV   // BAOPH-0 (N72 ⑤) + VAI-0 (N76b): em chưa có TVV → Lead TVV chốt lúc sinh → Head
    mo = r.trang_thai === 'mo';
    /* N126 ⑰b: "về gì" cùng hàm dòng Công việc — dòng cũ nhan "Trao đổi với gia đình" ra "Phối hợp SOS · MTn". */
    tieuDe = tenBaoPh(veGiBaoPh({ phKind: r.ph_kind, phLuot: r.ph_luot, nhan: r.nhan_nay ?? r.nhan, meeting: r.phoi_hop_id != null && laMeetingCx(r.ph_kind), viPham: r.measure_id != null || r.bao_lai_cua != null }), ten(r));
  } else if (loai === 'phoi_hop') {
    if (laViecTvvBaoPh(r.kind)) throw loi(404, 'Việc này là Trao đổi với PH của TVV — giao ở việc Trao đổi với PH.');   // BAOPH-0: dòng nguồn, không phải việc · PR-27 A8: 404 (không phải việc giao) — hàm đọc chưa có người gọi để kiểm phạm vi
    macDinh = gvcn ? [gvcn] : ql(branchId);
    mo = r.status === 'pending';
    tieuDe = `${r.kind === 'other' && r.custom_name ? r.custom_name : tenViec(r.kind, r.pb_moc ?? null)} · ${ten(r)}`;
  } else if (loai === 'tinh_hinh') {
    if (r.chieu !== 'tvv_gvcn') throw loi(404, 'Việc của tình hình này là Trao đổi với PH của TVV — giao ở việc Trao đổi với PH.');   // PR-27 A8: như trên
    macDinh = gvcn ? [gvcn] : ql(branchId);
    mo = r.trang_thai === 'mo';
    tieuDe = `Tình hình học tập · ${ten(r)}`;
  } else if (loai === 'xu_ly' || loai === 'da_thuc_hien') {
    /* 4.6: người theo luật = người giữ (dưới), không thì GVCN lớp em đang học, không có → Head (N1). Việc còn khi luật Ý thức còn đòi (một nguồn với /my-work — `trangThaiYThuc`). */
    const em = trangThaiYThuc([r.student_id], homNay).get(r.student_id);
    /* RC05 (G1 · H1): người giữ theo lớp gốc (em rời lớp / quá hạn / Head làm thay) — CÙNG hàm với dòng /my-work và quyền ghi (`nguoiGiuYThuc`). */
    const giu = em ? nguoiGiuYThuc(new Map([[r.student_id, em]]), homNay).get(loai === 'xu_ly' ? `x:${r.student_id}` : `d:${id}`) : undefined;
    mo = loai === 'xu_ly' ? !!em?.conViecXuLy : r.status === 'da_duyet';
    if (loai === 'xu_ly') r = boDotTruoc(r, mo);
    /* PR-48 ③: việc đã xong giữ người giữ của đợt đó (em rời lớp gốc — N219 A3) + hạn cũ (K8), không nhảy sang GVCN lớp mới. */
    const dot = loai === 'xu_ly' && !mo ? dotCuoi(r.student_id) : null;
    const giuDot = dot && !giu ? nguoiGiuDot(r.student_id, dot.lop, dot.h) : undefined;
    macDinh = giu ? [giu] : giuDot ? [giuDot] : gvcn ? [gvcn] : ql(branchId);
    r.han_luat = loai === 'xu_ly' ? em?.hanXl ?? dot?.h ?? null   // N246: hạn chờ quyết + bắt buộc — cùng `due` của /my-work
      : em?.daDuyet.find((x) => x.id === id)?.han ?? (r.status === 'done' ? hanXong(r, em?.mocLop ?? null) : null);   // PR-20b K2-20: lần đã xong vẫn hiện hạn lúc làm
    /* L61: cụm vi phạm của việc Xử lý vi phạm = mọi vi phạm Mới / bắt buộc (cùng cụm panel Xử lý tích sẵn) — dùng lại `em`, không tính lại ở khối. */
    if (loai === 'xu_ly') r.cho_gv = !!em?.choGvSua;   // N504
    if (loai === 'xu_ly') r.bac_ke = em?.keTiep.kind ?? null;   // N174: bậc kế cho Mô tả lập sẵn — dùng lại `em`
    if (loai === 'xu_ly') r.vp_cum = em ? [...em.viPham].filter(([, k]) => laChoXuLy(k)).map(([vid]) => vid) : [];
    tieuDe = loai === 'xu_ly' ? `Xử lý vi phạm · ${ten(r)}` : `Đã thực hiện · ${nhanLoaiXuLy(r.kind, r.ten_lan)} · ${ten(r)}`;
  } else if (loai === 'tra_lai') {
    /* N61: người nhận lúc trả (người ghi / GVCN); người đó hết hoạt động / hết vai ở chi nhánh em → GVCN hiện tại → Head. */
    const nn = nguoiNhanTraLai(r);
    macDinh = nn ? [nn] : ql(branchId);
    mo = r.trang_thai === 'mo';
    tieuDe = `${r.measure_id ? 'Lần xử lý' : 'Vi phạm'} bị trả lại · ${ten(r)}`;
  } else {
    const u = nguoiMeeting(r.phan, branchId, r.nguoi_luat, tvv, r.xu_ly_id != null).u;   // QUYỀN-DÒNG: cùng hàm với Công việc / Tuyến
    macDinh = u ? [u] : [];
    mo = r.trang_thai === 'mo';
    tieuDe = `${tenHop(r.phan, r.xu_ly_id != null)} · ${ten(r)}`;   // Đợt 3 · Việc 11 (N319 ②): một tên như dòng Công việc — tin, Đang theo dõi không thêm "· Meeting CX/GĐCN"
  }
  /* (2) người được giao hết hiệu lực (khoá / xoá / không còn vai nào — N287) → như NULL: việc về người theo luật, người đó không còn quyền theo việc. */
  const pt: number | null = r.phu_trach_id && conLam(r.phu_trach_id) ? r.phu_trach_id : null;
  return { loai, id, row: r, studentId: r.student_id, tenEm: ten(r), tvv, gvcn, branchId, mo, tieuDe, pt, macDinh, phuTrach: pt ? [pt] : macDinh };
}

/** Đợt 28b: câu đọc DÒNG việc tách riêng — `docKhoiViec` khai trước các câu chỉ cần dòng, không chờ người giữ. */
const dongViecHop = (id: number): any => db().prepare(`SELECT mp.*, COALESCE(x.student_id, mp.student_id) AS student_id, x.kind, x.attempt_id, x.performed_on AS ph_ngay, m.kind AS xl_kind, m.custom_name AS xl_ten, m.status AS xl_status, m.kind AS mt_kind, m.note AS mt_note, m.created_by AS xl_ghi, ${KHONG_NANG_SQL('m')} AS mt_kn, ${MO_TA_TAY_SQL} AS mt_tay,
        COALESCE((SELECT k.ngay_gio FROM meeting_phan k WHERE k.phoi_hop_id = mp.phoi_hop_id AND k.phan = 'xep_lich'),
          (SELECT k.ngay_gio FROM meeting_phan k WHERE k.xu_ly_id = mp.xu_ly_id AND k.phan = 'xep_lich')) AS gio_hop,   -- Đợt 3 · e: giờ họp (phần Xếp lịch) ở đầu panel Kết quả họp — chỉ mục duy nhất
        CASE WHEN mp.phan = 'xep_lich' THEN (SELECT json_group_array(json_object('ten', z.ten, 'description', z.description, 'category', z.category)) FROM measure_violations y JOIN violations z ON z.id = y.violation_id WHERE y.measure_id = mp.xu_ly_id) END AS vp_lan,   -- N606: tên vi phạm của lần, chỉ để nhận ra câu máy tự ghi
        s.full_name, s.consultant_user_id AS tvv, ${CHI_NHANH_EM} AS em_branch FROM meeting_phan mp
        LEFT JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id LEFT JOIN discipline_measures m ON m.id = mp.xu_ly_id
        JOIN students s ON s.id = COALESCE(x.student_id, mp.student_id) WHERE mp.id = ?`).get(id);
const dongViecThuong = (loai: LoaiGiao, id: number): any => db().prepare(`SELECT v.*, s.full_name, s.consultant_user_id AS tvv, ${CHI_NHANH_EM} AS em_branch, ${LOP_EM_SQL('v.student_id')} AS md_lop${loai === 'da_thuc_hien' ? `, ${TEN_LAN_SQL('v')} AS ten_lan, ${GIU_XL_SQL('v.id')}` : loai === 'tra_lai' ? `, ${GIU_XL_SQL(`COALESCE(v.measure_id, ${XL_CUA_VI_PHAM('v.violation_id', 'v.tra_luc')})`, ' OR b_.tra_lai_id = v.id')}` : ''}
        FROM ${BANG[loai]} v JOIN students s ON s.id = v.student_id WHERE v.id = ?`).get(id);

/**
 * LPB-1 (N73 ⑤): việc khung — người mặc định / còn việc / hạn luật theo CÙNG hàm với Công việc (`khungDoc.ts`). Người được giao còn hiệu lực đọc từ `giaoKhung`
 * (một câu mỗi request, chung với Công việc) — không câu theo dòng.
 */
const ganKhung = (loai: LoaiKhung, id: number, k: ViecKhung): Viec => {
  const row = loai === 'ban_giao_gv' ? k.row : boDotTruoc(k.row, k.mo);
  const x: number | null = row.phu_trach_id ?? null;
  const pt = x && (row.trang_thai === 'mo' ? giaoCua(loai, id)?.pt === x : row.trang_thai === 'xong' && conLam(x)) ? x : null;
  return { loai, id, ...k, row, pt, phuTrach: pt ? [pt] : k.macDinh };
};
/** Rà PTA #2280 (tốc độ): nhiều việc khung cùng loại một lượt (Đang theo dõi, quét ngày) — câu theo loại, không theo dòng. */
export function docViecLo(loai: LoaiKhung, ids: readonly number[]): Map<number, Viec> {
  const ten = tenGhiDeMap();
  return new Map([...docViecKhungLo(loai, ids)].map(([id, k]) => [id, ganTen(ganKhung(loai, id, k), ten)]));
}

/**
 * LPB-0 (N73, N74, N77): việc BPXL "Nhận thông tin" — việc của LỚP. Người theo luật = người chốt lúc sinh (`nguoi_luat`); người đó hết hiệu lực → CVXL nhận lớp →
 * BPXL gán chi nhánh sớm nhất → Head (ổn định, không đếm lại việc — VAI-0 điểm 10). Hai câu.
 */
/** N240: tên lớp đích của việc Nhận thông tin — lớp của việc + lớp đích khác của dòng còn trong bảng (việc gộp: "CP FT 150, CP BE 75"). Bí danh việc `v`, lớp `c`. */
export const LOP_NT_SQL = `c.code || COALESCE(', ' || (SELECT replace(group_concat(DISTINCT c2.code), ',', ', ') FROM viec_nhan_tin_dong d2 JOIN classes c2 ON c2.id = d2.lop_dich_id
    WHERE d2.viec_id = v.id AND d2.lop_dich_id != v.class_id AND COALESCE(d2.mau, '') != 'x'), '')`;
/** Chi tiết dòng Nhận thông tin (JSON, `v` = viec_nhan_tin): Chuyển lớp {"hv","cu"} · Đổi GV {"mon"}. */
const CHI_TIET_NT_SQL = `CASE v.loai WHEN 'doi_gv' THEN (SELECT json_object('mon', json_group_array(p.khoa)) FROM viec_nhan_tin_dong d JOIN doi_phan_cong p ON p.id = d.doi_id WHERE d.viec_id = v.id)
          ELSE (SELECT json_object('hv', json_group_array(DISTINCT s.full_name), 'cu', json_group_array(DISTINCT (SELECT n_.code FROM classes n_ WHERE n_.id = l.lop_nguon_id))) FROM viec_nhan_tin_dong d JOIN lenh_chuyen_lop l ON l.id = d.lenh_id AND l.trang_thai != 'huy' JOIN students s ON s.id = l.student_id AND s.archived_at IS NULL
            WHERE d.viec_id = v.id AND COALESCE(d.mau, '') != 'x') END`;
function docViecNhanTin(id: number): Viec {
  const r = db().prepare(`SELECT v.*, ${LOP_NT_SQL} AS lop_code, c.code AS lop_chinh, xu.full_name AS xong_ten,
      CASE WHEN v.phu_trach_id IS NOT NULL AND ${CON_LAM('v.phu_trach_id')} THEN v.phu_trach_id END AS pt_con
    FROM viec_nhan_tin v JOIN classes c ON c.id = v.class_id LEFT JOIN users xu ON xu.id = v.xong_boi WHERE v.id = ?`).get(id) as any;
  if (!r) throw notFound('Không tìm thấy việc.');
  const branchId: number | null = r.branch_id ?? null;
  /* Rà PTA #2266 P1-3: MỘT nguồn — cột `nguoi_luat` (chốt lúc sinh; Nhận lớp / hết vai chốt lại — `chotNguoiNhanTin`), cùng cột Công việc / Tuyến / Đang theo dõi đọc. */
  const luat = r.nguoi_luat ?? headCua(branchId);
  const macDinh = luat ? [luat] : [];
  const pt: number | null = r.pt_con ?? null;
  const tieuDe = `${TEN_VIEC_NHAN_TIN[r.loai as LoaiNhanTin]} · ${r.lop_code}`;
  return { loai: 'nhan_tin', id, row: r, studentId: null, tenEm: r.lop_code, tvv: null, gvcn: null, branchId, mo: r.trang_thai === 'mo', tieuDe, pt, macDinh, phuTrach: pt ? [pt] : macDinh };
}

/** 4.6: việc Xử lý vi phạm chưa có dòng (tính theo em) — tạo dòng rỗng trước lần ghi đầu (giao / hạn). TRONG tx. */
export function damBaoDong(loai: LoaiGiao, id: number): void {
  if (laKhung(loai)) {
    /* LPB-1: như `xu_ly` — dòng đợt trước (`xong` / `bo`) làm lại, không mang người giao / hạn / theo dõi / lịch sử cũ. Bàn giao đổi GV / Bàn giao môn: dòng có sẵn. */
    if (loai === 'ban_giao_gv') return;
    const b = BANG_KHUNG[loai];
    const cuK = db().prepare(`SELECT trang_thai FROM ${b} WHERE id = ?`).get(id) as { trang_thai: string } | undefined;
    if (cuK?.trang_thai === 'mo') return;
    if (cuK) donViec(loai, [id]);
    if (loai === 'ban_giao_mon') {
      if (!cuK) throw notFound('Không tìm thấy việc.');
      db().prepare(`UPDATE viec_ban_giao_mon SET trang_thai = 'mo', han_chon = NULL, phu_trach_id = NULL, giao_boi = NULL, giao_luc = NULL, tao_luc = ?, xong_luc = NULL,
          lam_boi = NULL, lam_truong = NULL WHERE id = ?`).run(mocNghiepVu(), id);
      return;
    }
    db().prepare(`INSERT INTO ${b} (id, trang_thai, tao_luc) VALUES (?1, 'mo', ?2) ON CONFLICT(id) DO UPDATE
        SET trang_thai = 'mo', han_chon = NULL, phu_trach_id = NULL, giao_boi = NULL, giao_luc = NULL, tao_luc = ?2, xong_luc = NULL, lam_boi = NULL, lam_truong = NULL`).run(id, mocNghiepVu());   // rà #2280: mốc nghiệp vụ (đợt so với ngày nghiệp vụ ở Việc đã xong)
    return;
  }
  if (loai !== 'xu_ly') return;
  /* Dòng của đợt TRƯỚC (`xong` — đã xử lý; `bo` — em vào Lưu trữ) mà nay việc tính lại → dòng mới: không mang người giao / hạn / người theo dõi / lịch sử của đợt trước. */
  const cu = db().prepare('SELECT trang_thai FROM viec_xu_ly WHERE id = ?').get(id) as { trang_thai: string } | undefined;
  if (cu?.trang_thai === 'mo') return;
  if (cu) { giuChuLanCu(id); donViec('xu_ly', [id]); }
  db().prepare(`INSERT INTO viec_xu_ly (id, student_id, trang_thai, tao_luc) VALUES (?1, ?1, 'mo', ?2) ON CONFLICT(id) DO UPDATE
      SET trang_thai = 'mo', han_chon = NULL, phu_trach_id = NULL, giao_boi = NULL, giao_luc = NULL, tao_luc = ?2`).run(id, nowIso());
}
/** Dòng `viec_xu_ly` là của một đề xuất còn chờ Head (gửi sau khi có dòng; đề xuất đổi bậc không đụng việc). */
export const DE_XUAT_CUA_DONG_SQL = `EXISTS (SELECT 1 FROM discipline_measures dx WHERE dx.student_id = viec_xu_ly.id AND dx.status IN ('cho_duyet', 'da_duyet') AND dx.thay_cho IS NULL AND dx.updated_at >= viec_xu_ly.tao_luc)`;
/**
 * 4.6: TRONG tx — em vừa được xử lý (lưu xử lý / gửi đề xuất) → khối giao việc "Xử lý vi phạm" của đợt này `xong` (rà #2233 P2-1: giữ dòng để Hoàn tác xử lý trả lại
 * người được giao / hạn; đợt sau `damBaoDong` làm dòng mới). Một câu cho cả lô.
 * PR-90: dòng đã `xong` lúc đợt này đóng là của đợt TRƯỚC (đợt này chưa ai giao / đặt hạn — màn đọc trống, `boDotTruoc`) → xoá trắng, không thì khung đã xong và Hoàn tác của
 * đợt này lấy hạn / người giữ cũ. `conDeXuat` (Chỉ ghi nhận): đề xuất của đợt trước còn chờ Head thì dòng `xong` vẫn là của đề xuất đó → giữ, Head từ chối / người gửi rút
 * còn trả về đúng người. Lúc GỬI đề xuất không truyền: lần vừa gửi đã `cho_duyet`, và N184 không cho gửi khi lần trước còn chờ.
 */
export function xongViecXuLy(studentIds: readonly number[], o: { conDeXuat?: boolean } = {}): void {
  const giu = (cot: string) => `${cot} = CASE WHEN trang_thai = 'mo'${o.conDeXuat ? ` OR ${DE_XUAT_CUA_DONG_SQL}` : ''} THEN ${cot} END`;
  if (studentIds.length) db().prepare(`UPDATE viec_xu_ly SET trang_thai = 'xong', ${['han_chon', 'phu_trach_id', 'giao_boi', 'giao_luc'].map(giu).join(', ')}
      WHERE trang_thai IN ('mo', 'xong') AND id IN (${DS_JSON})`).run(JSON.stringify(studentIds));
}
/** PR-90: TRONG tx — em hết vi phạm chờ mà dòng còn `mo` (xoá hết vi phạm của đợt, lượt quét `dongXuLyHetDot` chưa tới) nay có vi phạm mới → đóng dòng cũ trước, đợt mới không mang hạn cũ. */
export function dongDotXuLyCu(ems: readonly { studentId: number; tamDung: boolean; soBatBuoc: number; soMoi: number }[]): void {
  const ids = ems.filter((e) => !e.tamDung && !e.soBatBuoc && !e.soMoi).map((e) => e.studentId);
  if (ids.length) db().prepare(`UPDATE viec_xu_ly SET trang_thai = 'xong' WHERE trang_thai = 'mo' AND id IN (${DS_JSON})`).run(JSON.stringify(ids));
}
/**
 * PTA 30/11 (kiểm kê 2 L8 / Q5): TRONG tx của lần lưu / gửi xử lý — tuyến Vi phạm đổi khoá `em{sid}` → lần xử lý `measureId`: "Bỏ theo dõi" tuyến + người theo dõi
 * TAY việc Xử lý vi phạm đi theo (sang việc Trao đổi với PH của lần đó, chưa có thì việc Đã thực hiện — hai vế sẵn có của `SQL_TUYEN_THEO_DOI`). CHÉP, không chuyển:
 * Hoàn tác xử lý mở lại việc cũ còn nguyên người theo dõi. Hai câu ghi cho cả lô (`[em, lần xử lý]`).
 */
export function noiTheoDoiTuyen(cap: readonly (readonly [number, number])[]): void {
  if (!cap.length) return;
  const j = JSON.stringify(cap);
  db().prepare(`INSERT OR IGNORE INTO tuyen_bo_theo_doi (loai, khoa, user_id, luc) SELECT 'vi_pham', CAST(json_extract(c.value, '$[1]') AS TEXT), b.user_id, b.luc
      FROM json_each(?) c JOIN tuyen_bo_theo_doi b ON b.loai = 'vi_pham' AND b.khoa = 'em' || json_extract(c.value, '$[0]')`).run(j);
  db().prepare(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc)
      SELECT CASE WHEN b.id IS NULL THEN 'da_thuc_hien' ELSE 'bao_ph' END, COALESCE(b.id, json_extract(c.value, '$[1]')), t.user_id, 'tay', t.them_boi, t.luc
        FROM json_each(?) c JOIN viec_theo_doi t ON t.loai = 'xu_ly' AND t.ref_id = json_extract(c.value, '$[0]') AND t.nguon = 'tay'
        LEFT JOIN viec_bao_ph b ON b.measure_id = json_extract(c.value, '$[1]')`).run(j);
}
/**
 * RA-2711: đợt hết KHÔNG qua lưu / gửi (xoá vi phạm, hết cửa sổ 3 vi phạm / 2 tuần) → dòng 'mo' còn người được giao + hạn cũ; đợt sau việc hiện ở người cũ,
 * đỏ Quá hạn ngay. Lượt quét nền (`quet:doi-qua-han`, ≤ 1 lần / 60 s): dòng 'mo' mà em không còn bắt buộc xử lý (không tạm dừng — tạm dừng giữ đợt) → `xong`,
 * đợt sau `damBaoDong` làm dòng mới. Không dòng 'mo' → một câu.
 */
export function dongXuLyHetDot(homNay: string): void {
  /* Chỉ dòng mang người được giao / hạn đặt tay (dòng trống không dính gì sang đợt sau). */
  const ids = (db().prepare(`SELECT id FROM viec_xu_ly WHERE trang_thai = 'mo' AND (phu_trach_id IS NOT NULL OR han_chon IS NOT NULL)`).all() as { id: number }[]).map((r) => r.id);
  if (!ids.length) return;
  const tt = trangThaiYThuc(ids, homNay);
  xongViecXuLy(ids.filter((id) => { const e = tt.get(id); return !e || (!e.tamDung && e.soBatBuoc === 0 && e.soMoi === 0); }));   // N246: còn vi phạm chờ quyết = còn đợt
}

/**
 * LPB-1 (N73 ⑤): Bàn giao môn (lớp × môn) chưa có id → tạo dòng khung (một lần, chạy lặp trả cùng id) để panel mở khối Phụ trách · Hạn · Theo dõi.
 * Người đọc được phiếu bàn giao lớp nguồn (GV lớp, Head / QL, người được giao); việc phải còn ở Công việc (cùng hàm `viecBanGiao`).
 */
export function moBanGiaoMon(p: Principal, body: { lopId?: unknown; mon?: unknown }): { id: number } {
  const lop = Number(body.lopId), mon = String(body.mon ?? '').trim();
  if (!Number.isInteger(lop) || lop <= 0 || !mon) throw badRequest('Thiếu lớp hoặc môn.');
  if (!quyenBanGiao(p, { lop_nguon_id: lop }).doNguon) throw forbidden('Bàn giao của lớp này ngoài phạm vi của bạn.');
  const cu = db().prepare('SELECT id, trang_thai FROM viec_ban_giao_mon WHERE lop_id = ? AND mon = ?').get(lop, mon) as { id: number; trang_thai: string } | undefined;
  if (cu?.trang_thai === 'mo') return { id: cu.id };
  if (!viecBanGiao(null, null, lop).some((v) => v.loai === 'gvbm' && v.mon.split(',').includes(mon))) throw badRequest('Lớp không còn việc bàn giao môn này.');
  return tx(() => {
    if (cu) { damBaoDong('ban_giao_mon', cu.id); return { id: cu.id }; }
    const r = db().prepare(`INSERT INTO viec_ban_giao_mon (lop_id, mon, trang_thai, tao_luc) VALUES (?, ?, 'mo', ?) ON CONFLICT(lop_id, mon) DO NOTHING RETURNING id`).get(lop, mon, mocNghiepVu()) as { id: number } | undefined;
    return { id: r?.id ?? (db().prepare('SELECT id FROM viec_ban_giao_mon WHERE lop_id = ? AND mon = ?').get(lop, mon) as { id: number }).id };
  });
}

/** Head / Quản trị / CX có grant ở chi nhánh của việc (hoặc toàn hệ thống). */
export const vaiQuanLy = (p: Principal, branchId: number | null) =>
  p.grants.some((g) => (g.roleKey === 'manager' || g.roleKey === 'system_admin' || g.roleKey === 'cx') && (g.branchId === null || g.branchId === branchId));
/**
 * N203 (chủ SP 10/12, N141 thắng N76): LÀM THAY (đổi người / hạn / Khẩn / Hoàn thành / Meeting / Nhận thông tin / Vận hành) — Head / Quản trị / CX như `vaiQuanLy`;
 * grant Lead TVV (roleKey cx) CHỈ khi người giữ việc (`giu`) là TVV còn vai ở chi nhánh việc — không việc GV / BPXL / Head. Đọc panel vẫn `vaiQuanLy`.
 */
export const vaiQuanLyLam = (p: Principal, branchId: number | null, giu: readonly (number | null | undefined)[] = []) =>
  p.grants.some((g) => !laVaiThat(g, VAI_LEAD_TVV) && (g.roleKey === 'manager' || g.roleKey === 'system_admin' || g.roleKey === 'cx') && (g.branchId === null || g.branchId === branchId))
  || (branchId !== null && laLeadTvvO(p, branchId) && giu.some((u) => !!u && tvvConVai(u, branchId)));
const laLeadTvvO = (p: Principal, branchId: number | null) => p.grants.some((g) => laVaiThat(g, VAI_LEAD_TVV) && (g.branchId === null || g.branchId === branchId));
/** Lý do 403 khi Lead TVV bị chặn (thay câu chung — nói đúng luật N141). */
export const LY_DO_LEAD_TVV = 'Lead TVV chỉ làm thay việc của TVV trong chi nhánh mình — việc của GV, CVXL hoặc Head nhờ Head chi nhánh.';
export const lyDoChan = (p: Principal, branchId: number | null, chung: string) => (p.grants.some((g) => laVaiThat(g, VAI_LEAD_TVV)) && !vaiHeadQt(p, branchId) ? LY_DO_LEAD_TVV : chung);
/** Head / GĐCN (roleKey manager) / Quản trị có grant ở chi nhánh của việc — không CX, Lead TVV. */
export const vaiHeadQt = (p: Principal, branchId: number | null) =>
  p.grants.some((g) => (g.roleKey === 'manager' || g.roleKey === 'system_admin') && (g.branchId === null || g.branchId === branchId));
/**
 * N203 ② (chủ SP 10/12, N52 thắng N119 ③): việc HỌC THUẬT của GV — CX / Lead TVV KHÔNG đổi người / hạn / Khẩn (chỉ Head / GĐCN / Quản trị). CX vẫn quản việc
 * phía TVV / PH / vận hành (Trao đổi với PH, Meeting, Nhận thông tin, Bước tiếp, Thi thật, Hồ sơ thiếu, Xếp lịch MT).
 */
export const LOAI_HOC_THUAT: ReadonlySet<string> = new Set(['phoi_hop', 'tinh_hinh', 'xu_ly', 'da_thuc_hien', 'tra_lai', 'ban_giao', 'ban_giao_mon', 'ban_giao_gv', 'chot_lo_trinh']);
/** Quản lý việc giao theo loại: học thuật → Head / GĐCN / Quản trị; còn lại → + CX (`quanKhanCn`). */
export const quanViec = (p: Principal, v: { loai: string; branchId: number | null; phuTrach?: readonly number[] }) =>
  LOAI_HOC_THUAT.has(v.loai) ? vaiHeadQt(p, v.branchId) : quanKhanCn(p, v.branchId, v.phuTrach);
/** LPB-0 (N77): lead BPXL (BPXL toàn hệ thống) — làm hộ mọi việc BPXL mọi chi nhánh. */
export const laLeadBpxl = (p: Principal) => p.grants.some((g) => g.roleKey === VAI_BPXL && g.branchId === null);
/** N118: phần Xếp lịch họp — việc BPXL của Meeting (phần Kết quả meeting KHÔNG — N57). */
const laXepLich = (v: Viec) => v.loai === 'meeting' && v.row.phan === 'xep_lich';
/** N118, N141: Lead BPXL làm thay việc BPXL (Xếp lịch họp · Nhận thông tin) của người trong đội → người đó; không phải thì null. Khẩn không đi theo. */
const lamThayBpxl = (p: Principal, v: Viec): number | null => ((v.loai === 'nhan_tin' || laXepLich(v)) && laLeadBpxl(p) && !v.phuTrach.includes(p.userId)
  ? v.phuTrach.find((u) => doiBpxl(p).has(u)) ?? null : null);
/** Quyền tuyến (N167) hoặc Lead làm thay: mô tả, tên, việc con. */
const nhuNguoiGiu = (p: Principal, v: Viec): boolean => quyenTuyen(p, v) || lamThayBpxl(p, v) !== null;
/** N141: đầu tx của mỗi lần ghi: Lead đang làm thay ai (đổi mới ghi một dòng; null = từ đây không làm thay nữa). `THAY_SQL` đọc lại cho Nhật ký. Người không phải Lead: 0 câu. */
export function ghiLamThay(p: Principal, v: Viec): void {
  if (!laLeadBpxl(p) || !(v.loai === 'nhan_tin' || laXepLich(v))) return;
  const ai = quanViec(p, v) ? null : lamThayBpxl(p, v);
  db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT ?1, ?2, 'lam_thay', NULL, ?3, ?4, ?5
    WHERE ?3 IS NOT (SELECT moi FROM viec_giao_lan WHERE loai = ?1 AND ref_id = ?2 AND truong = 'lam_thay' AND boi = ?4 ORDER BY id DESC LIMIT 1)`).run(v.loai, v.id, ai === null ? null : String(ai), p.userId, nowIso());
}
/** Tên người được làm thay ở một dòng lịch sử (`boi`, `luc`) của việc (?1, ?2): dấu gần nhất trước đó của người ghi. */
const THAY_SQL = (boi: string, luc: string) => `(SELECT full_name FROM users WHERE id = (SELECT CAST(lt_.moi AS INTEGER) FROM viec_giao_lan lt_
  WHERE lt_.loai = ?1 AND lt_.ref_id = ?2 AND lt_.truong = 'lam_thay' AND lt_.boi = ${boi} AND lt_.luc <= ${luc} ORDER BY lt_.id DESC LIMIT 1)) AS thay`;
/**
 * N73 ④ (chủ SP 26/11, sửa N58): đổi người / hạn — người đang giữ · NGƯỜI ĐÃ GIAO (người đổi gần nhất; A → B → C thì A chỉ còn theo dõi) · Head · Quản trị · CX của
 * chi nhánh việc (+ lead BPXL với việc Nhận thông tin). Người theo dõi chỉ xem.
 */
const doiNguoiChung = (p: Principal, v: Viec) => quyenTuyen(p, v) || ((v.loai === 'nhan_tin' || laXepLich(v)) && laLeadBpxl(p));   // N118: lead BPXL như với Nhận thông tin
/** N164 ③ (chủ SP 08/12): phần Kết quả họp (GĐCN/CX ghi, mặc định GĐCN) — CHỈ GĐCN / Head / Quản trị của chi nhánh đổi người; giao cho ai cũng được (N287). */
const laKetQuaHop = (v: Viec) => v.loai === 'meeting' && v.row.phan === 'ket_qua';
export const coTheDoiNguoi = (p: Principal, v: Viec) => laKetQuaHop(v)
  ? vaiHeadQt(p, v.branchId)   // GĐCN mang roleKey 'manager' (VAI-0)
  : doiNguoiChung(p, v);
const coTheSuaTheoDoi = doiNguoiChung;
/** N167: việc chính Chuyển lớp / Đổi GV còn mở chứa việc này — người phụ trách việc chính (`tasks` tuyến). Bàn giao chuyển lớp: id = lớp nguồn. */
const MO_CHINH = `t.progress NOT IN ('done', 'stopped')`;
/** N204 ④ (L16): việc chính (khung tuyến) chứa việc — phần FROM … WHERE v.id = ? dùng chung cho người giữ (`GC_SQL`) và nút Quay lại việc chính (`khungChinh`). */
const CHINH_BAO_PH = (lenh: string) => `FROM viec_bao_ph v JOIN tasks t ON t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa IN ${LO_LENH_SQL(lenh)} WHERE v.id = ?`;
const TU_CHINH: Partial<Record<LoaiGiao, string>> = {
  bao_ph: CHINH_BAO_PH(LENH_BAO_PH_SQL('v')),   // hiện theo quyết định đang hiệu lực; quyền (`GC_SQL`) theo quyết định đã sinh việc
  nhan_tin: `FROM viec_nhan_tin v JOIN tasks t ON (v.loai = 'doi_gv' AND t.tuyen_loai = 'doi_gv' AND t.tuyen_khoa = v.id)
    OR (t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa IN (SELECT l2.id FROM viec_nhan_tin_dong d JOIN lenh_chuyen_lop l1 ON l1.id = d.lenh_id JOIN lenh_chuyen_lop l2
      ON l2.lop_nguon_id = l1.lop_nguon_id AND l2.ngay_ra_lenh = l1.ngay_ra_lenh WHERE d.viec_id = v.id)) WHERE v.id = ?`,
  ban_giao: `FROM lenh_chuyen_lop l JOIN tasks t ON t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa = l.id WHERE l.lop_nguon_id = ?`,   // lô cùng lớp nguồn: neo cũng là lệnh của lớp
  /* N204 H3: Bàn giao môn là bước của khung chuyển lớp (lớp nguồn). */
  ban_giao_mon: `FROM viec_ban_giao_mon v JOIN lenh_chuyen_lop l ON l.lop_nguon_id = v.lop_id JOIN tasks t ON t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa = l.id WHERE v.id = ?`,
  ban_giao_gv: `FROM ban_giao_gv_mon m JOIN viec_nhan_tin_dong d ON d.doi_id = m.doi_id JOIN tasks t ON t.tuyen_loai = 'doi_gv' AND t.tuyen_khoa = d.viec_id WHERE m.ban_giao_id = ?`,
};
const GC_SQL = Object.fromEntries(Object.entries({ ...TU_CHINH, bao_ph: CHINH_BAO_PH('v.lenh_chuyen_id') }).map(([k, tu]) => [k, `SELECT t.id, t.assignee_user_id AS u, t.created_by AS tao, ${MO_CHINH} AS mo ${tu}`])) as Partial<Record<LoaiGiao, string>>;
/** N204 ④ (L16): khung việc chính của việc — còn mở trước, mới nhất. Một câu, chỉ loại có tuyến dựng sẵn (Trao đổi với PH: chỉ khi của lệnh chuyển lớp). */
/* N212: + tuyến của việc chính (`CHA_TUYEN_COT`, cùng câu) — panel việc con vẽ khối Tuyến của việc chính. */
/* `p`: kèm ô tròn (Đợt 74) của việc con giao tay, cùng câu — câu trả của nút Hoàn thành. */
export function khungChinh(loai: LoaiGiao, v: Viec, p?: Principal): TuyenCha | null {
  /* N212: cả Bàn giao Đổi GV (nút Quay lại panel tự báo — `BanGiaoGvPanel` `viecChinh`; khối Tuyến của việc chính cần dữ liệu này). */
  const tu = loai === 'bao_ph' && v.row.lenh_chuyen_id == null ? undefined : TU_CHINH[loai];
  const ht = p ? `, (SELECT json_group_array(${HT_TAY_SQL('vh_', 'u_.u')}) FROM (SELECT ? AS u) u_ CROSS JOIN tasks vh_ WHERE vh_.parent_task_id = t.id) AS cha_ht` : '';
  const r = tu ? db().prepare(`SELECT t.id, t.title AS ten, ${CHA_TUYEN_COT('t')}${ht} ${tu} ORDER BY t.progress IN ('done', 'stopped'), t.id DESC LIMIT 1`).get(...(p ? [p.userId, v.id] : [v.id])) as any : undefined;
  const cha = r ? docTuyenCha(r.id, r.ten, r) : null;
  return cha && p ? ganHtCha(cha, ganTuDong(p, JSON.parse(r.cha_ht).map((x: { id: number }) => ({ loai: 'mgmt', id: x.id, r: JSON.stringify(x) })))) : cha;
}
/**
 * N167 (PTA chốt 08/12): người giữ việc chính của tuyến chứa việc — SOS (việc của lượt): GVCN / Head của HV (cùng cờ `chaCuaLuot.coTheSua`);
 * Chuyển lớp / Đổi GV (N637): người phụ trách và người đã tạo việc chính, ở mọi tiến độ (`GC_SQL`, +1 câu chỉ khi điều kiện rẻ hơn không đạt) · việc sinh từ một lần xử lý
 * vi phạm: GVCN, Head của HV, người đã ghi lần đó. Phải còn làm việc.
 * Nhớ trên chính việc đã đọc (`docViec` mỗi thao tác một lần) — request ghi không nhớ `nho`, các cờ của khối gọi nhiều lần.
 */
const gcNho = new WeakMap<Viec, Map<number, { mo: boolean; moi: boolean }>>();
/** `canManageDiscipline` (4 câu) nhớ theo việc đã đọc — một khối hỏi nhiều lần (sửa hạn, theo dõi, việc con…), cả ở request ghi. */
const qytNho = new WeakMap<Viec, Map<number, boolean>>();
const quanYtCua = (p: Principal, v: Viec): boolean => {
  if (v.studentId == null) return false;
  const m = qytNho.get(v) ?? new Map<number, boolean>();
  qytNho.set(v, m);
  if (!m.has(p.userId)) m.set(p.userId, quanYThucNho(p, v.studentId));
  return m.get(p.userId)!;
};
const giuChinh = (p: Principal, v: Viec): boolean => docGiuChinh(p, v).mo;
/** `mo` = quyền sửa bước (`giuChinh`) · `moi` = quyền thêm việc con (N283: chỉ người phụ trách việc chính). Cùng một câu. */
const docGiuChinh = (p: Principal, v: Viec): { mo: boolean; moi: boolean } => {
  const m = gcNho.get(v) ?? new Map<number, { mo: boolean; moi: boolean }>();
  gcNho.set(v, m);
  if (!m.has(p.userId)) {
    const sql = v.loai === 'bao_ph' && v.row.lenh_chuyen_id == null ? undefined : GC_SQL[v.loai];   // Trao đổi với PH ngoài Chuyển lớp: 0 câu
    if ((v.loai === 'phoi_hop' || v.loai === 'meeting' || v.loai === 'bao_ph') && v.row.attempt_id && v.studentId != null) {
      const co = quanYtCua(p, v) && !laCxThuan(p, v.branchId);   // N203: quyền Ý thức gộp từ CX / Lead TVV không thành người giữ việc chính (CX vẫn qua `quanViec`)
      m.set(p.userId, { mo: co, moi: co });
    } else if ((v.loai === 'bao_ph' && (v.row.measure_id ?? v.row.bao_lai_cua) != null) || (v.loai === 'meeting' && v.row.xu_ly_id != null)) {
      m.set(p.userId, { mo: (quanYtCua(p, v) && !laCxThuan(p, v.branchId)) || (v.row.xl_ghi === p.userId && conLam(p.userId)), moi: false });   // N637; thêm việc con: `laBuocViPham` như cũ
    } else {
      const ds = sql ? db().prepare(sql).all(v.id) as { id: number; u: number | null; tao: number | null; mo: number }[] : [];
      const toi = ds.filter((r) => r.u === p.userId || r.tao === p.userId), con = toi.length > 0 && hoatDongO(p.userId, v.branchId);
      /* Bàn giao lớp, môn: một lớp có việc chính của nhiều đợt cũ, chỉ tính đợt còn mở hoặc mới nhất. */
      const moiNhat = v.loai === 'ban_giao' || v.loai === 'ban_giao_mon' ? Math.max(...ds.map((r) => r.id)) : null;
      m.set(p.userId, { mo: con && toi.some((r) => r.mo === 1 || moiNhat === null || r.id === moiNhat), moi: con && toi.some((r) => r.u === p.userId) });
    }
  }
  return m.get(p.userId)!;
};
/** Bước của tuyến vi phạm (một lần xử lý): việc chính do GVCN / Head giữ. */
const laBuocViPham = (v: Viec) => v.loai === 'xu_ly' || v.loai === 'da_thuc_hien' || v.loai === 'tra_lai' || (v.loai === 'bao_ph' && v.row.measure_id != null) || (v.loai === 'meeting' && v.row.xu_ly_id != null);
/**
 * N283 · N289 c: ai THÊM được việc con — cờ `quanViecCon` và cổng tạo (`taoViecVh`) dùng chung. Người giữ việc · Vận hành chi nhánh · người giữ VIỆC CHÍNH của tuyến; việc đang
 * mở hay đã xong như nhau. Chỉ quyền thêm — đọc / sửa bước của người khác vẫn theo `requireDoc` / `quyenTuyen`.
 */
export const themConDuoc = (p: Principal, v: Viec): boolean => v.phuTrach.includes(p.userId) || quanLyVanHanh(p, { branchId: v.branchId }) || docGiuChinh(p, v).moi
  || (laBuocViPham(v) && quanYtCua(p, v) && !laCxThuan(p, v.branchId)) || lamThayBpxl(p, v) !== null;
/** N284 ①: cờ của khối đổi theo trạng thái việc — khối đầy đủ (`dungKhoi`) và phần trả sau khi bấm Hoàn thành / Bỏ hoàn thành (`phanDoi`) cùng hàm, panel không phải tải lại. */
export const coTheoTrangThai = (p: Principal, v: Viec, khan: boolean): Pick<KhoiGiaoViec, 'tamDung' | 'khan' | 'coTheKhan' | 'coTheXoa' | 'quanViecCon'> => ({
  tamDung: v.mo && ((v.loai === 'bao_ph' && !!v.row.tra_lai_id) || (v.loai === 'xu_ly' && !!v.row.cho_gv)),
  khan: khan && v.mo, coTheKhan: v.mo && coTheKhan(p, v),   // rà #2373: chỉ việc còn mở
  coTheXoa: v.mo && (v.loai === 'ban_giao' || v.loai === 'ban_giao_mon' || v.loai === 'ban_giao_gv') && quanViec(p, v),   // N189: + Bàn giao môn · N203 ②: Bàn giao = học thuật (không CX)
  quanViecCon: themConDuoc(p, v),
});
/**
 * N167 — một khung quyền cho MỌI việc của tuyến: người giao · người giữ việc chính · Head / Quản trị / CX / GĐCN của chi nhánh việc (+ người phụ trách trên việc của mình)
 * sửa mô tả, hạn, phụ trách, theo dõi, Khẩn; vai khác 403. Tính từ dòng đã đọc (người giữ việc chính Chuyển lớp / Đổi GV: một câu, cuối cùng). Luật riêng cũ giữ (OR).
 */
export const quyenTuyen = (p: Principal, v: Viec): boolean =>
  v.phuTrach.includes(p.userId) || quanViec(p, v) || laNguoiGiao(p, v.row) || giuChinh(p, v);   // N203 ②
const goc = (v: Viec) => ({ consultant_user_id: v.tvv, student_id: v.studentId!, em_branch: v.row.em_branch ?? null, phoi_hop_id: v.row.phoi_hop_id ?? null, phu_trach_id: v.pt, giao_boi: v.row.giao_boi ?? null });
/** Nguồn theo dõi của người theo luật: TVV / GVCN chuyển theo khi đổi người; Head giữ. */
const nguonLuat = (v: Viec, uid: number): Nguon => (uid === v.tvv ? 'tvv' : uid === v.gvcn ? 'gvcn' : 'head');

/** Sửa hạn = N34 ① (theo loại) + người phụ trách + người giao. Cùng điều kiện với máy chủ ghi hạn (`suaHanBaoPh`, `suaHanPhoiHop`, `suaHan`). */
function coTheSuaHan(p: Principal, v: Viec): boolean {
  if (!conSua(v)) return false;
  if (v.loai === 'bao_ph' && xuLyCon(v.row) !== 'con') return false;
  if (quyenTuyen(p, v)) return true;   // N167
  if (v.loai === 'nhan_tin' || v.studentId == null || laKhung(v.loai)) return coTheDoiNguoi(p, v);   // LPB-0 / LPB-1 (N73 ④): cùng nhóm với đổi người
  if (v.loai === 'bao_ph') return coTheGhi(p, goc(v)) || quanYtCua(p, v);   // = `coTheSuaHan` (baoPhTvv), người giao đã xét ở `quyenTuyen`
  if (v.loai === 'phoi_hop' || v.loai === 'xu_ly' || v.loai === 'da_thuc_hien') return quanYtCua(p, v) && !laCxThuan(p, v.branchId);   // N203 ②
  if (v.loai === 'tra_lai') return (v.row.nguoi_tra === p.userId && conHieuLuc(p.userId, v.studentId)) || (quanYtCua(p, v) && !laCxThuan(p, v.branchId)) || vaiHeadQt(p, v.branchId);   // N61: người trả · người nhận · GVCN · Head (N203 ②: không CX)
  return (quanYtCua(p, v) && !(LOAI_HOC_THUAT.has(v.loai) && laCxThuan(p, v.branchId))) || coTheGhi(p, goc(v)) || (v.loai === 'meeting' && vaiQuanLy(p, v.branchId)) || (laXepLich(v) && laLeadBpxl(p));
}
/** N203 ②: quyền Ý thức (`discipline.manage`) ở chi nhánh việc chỉ đến từ grant CX / Lead TVV (không Head / QT / GV) — không đổi hạn việc học thuật. */
export const laCxThuan = (p: Principal, branchId: number | null) => !vaiHeadQt(p, branchId) && p.grants.some((g) => g.roleKey === 'cx' && (g.branchId === null || g.branchId === branchId))
  && !p.grants.some((g) => g.roleKey !== 'cx' && g.permissions.has(PERMISSIONS.DISCIPLINE_MANAGE) && (g.branchId === null || g.branchId === branchId));
/**
 * N119 (chủ SP 02/12): NGƯỜI NHẬN việc qua giao tay KHÔNG tự đổi hạn — bấm Hạn = "Đề nghị hạn mới" (thẻ Chờ duyệt, Head chi nhánh duyệt). Người giao · người giữ việc theo luật ·
 * người giữ việc chính "SOS · {HV}" · Head / Quản trị / CX / GĐCN của chi nhánh việc đổi thẳng (không thêm quyền mới: vẫn cần `coTheSuaHan`). Vận hành: `chiDeNghiHanVh`.
 * N167 (chủ SP 08/12, thay N119 ② của PTA 02/12): việc MÁY sinh theo tuyến (việc con SOS của TVV / BPXL…) — người phụ trách theo luật sửa hạn thẳng (lịch sử + Hoàn tác,
 * người theo dõi nhận chuông `baoTheoDoi`); chỉ người nhận qua giao tay mới phải đề nghị. Đổi Phụ trách (chuyển việc) của người nhận giữ như cũ (`coTheDoiNguoi`).
 */
export function chiDeNghiHan(p: Principal, v: Viec): boolean {
  if (v.pt !== p.userId || v.macDinh.includes(p.userId)) return false;   // không phải người nhận qua giao tay
  if (laNguoiGiao(p, v.row) || quanViec(p, v) || !coTheSuaHan(p, v)) return false;
  if (giuChinh(p, v)) return false;   // N167: người giữ việc chính đổi thẳng
  if (v.loai === 'bao_ph' && v.tvv === p.userId) return false;   // PR-84 (N291 B1): TVV của HV làm nốt việc của mình — không phải việc người khác giao
  const att = (v.loai === 'phoi_hop' || v.loai === 'meeting' || v.loai === 'bao_ph') ? v.row.attempt_id ?? null : null;
  return !(att && quanYtCua(p, v));   // người giữ việc chính SOS (GVCN / Head — cùng cờ `chaCuaLuot.coTheSua`)
}
/* N119: thẻ "Đề nghị đổi hạn" đang chờ — ở đây (không ở `deNghiHan.ts`) để mgmttasks đọc được mà không thêm vòng import. */
/** Thẻ đang chờ trên khối Hạn: hạn đề nghị · lý do · người gửi · `cuaToi` = người xem là người gửi (nút Rút). */
/** PR-03 (K3-04): `choTen` = người giao việc tay mà thẻ chờ (dấu `nguoiGiao` lúc gửi) — null = hộp Chờ duyệt của Head. */
export type DeNghiHan = { id: number; han: string; /** N326: giờ đề nghị. */ gio: string | null; lyDo: string | null; nguoi: string | null; cuaToi: boolean; choTen: string | null };
/** Biểu thức con (chỉ mục `ux_ycd_dang_cho`): thẻ "Đề nghị đổi hạn" đang chờ của việc (`loai`, `id` là biểu thức SQL) → JSON | NULL — ghép vào câu sẵn có (0 câu thêm). */
export const DE_NGHI_HAN_SQL = (loai: string, id: string) => `(SELECT json_object('id', y_.id, 'han', json_extract(y_.du_lieu, '$.han'), 'gio', json_extract(y_.du_lieu, '$.gio'), 'lyDo', y_.ly_do, 'nguoiXin', y_.nguoi_xin,
    'nguoi', (SELECT full_name FROM users WHERE id = y_.nguoi_xin), 'choTen', (SELECT full_name FROM users WHERE id = json_extract(y_.du_lieu, '$.nguoiGiao'))) FROM yeu_cau_duyet y_ WHERE y_.loai = 'doi_han' AND y_.doi_tuong_loai = 'viec:' || ${loai} AND y_.doi_tuong_id = ${id}
    AND y_.trang_thai = 'cho')`;
export const docDeNghiHan = (json: string | null | undefined, toi: number): DeNghiHan | null => {
  if (!json) return null;
  const d = JSON.parse(json);
  return { id: d.id, han: d.han, gio: d.gio ?? null, lyDo: d.lyDo ?? null, nguoi: d.nguoi ?? null, cuaToi: d.nguoiXin === toi, choTen: d.choTen ?? null };
};
export const CHI_DE_NGHI_HAN = 'Việc được giao cho bạn: đổi hạn cần Head duyệt — bấm Hạn để gửi "Đề nghị hạn mới".';
/** N226 (L-VT2): việc tay — người giao duyệt. */
export const CHI_DE_NGHI_HAN_VH = 'Việc được giao cho bạn: đổi hạn cần người giao duyệt — bấm Hạn để gửi "Đề nghị hạn mới".';
/** N119: đường sửa hạn (cả đường cũ `/y-thuc/bao-ph/:id/han`, `/phoi-hop-sos/:id/han`) chặn người nhận — 403 có lý do + bước tiếp. */
export function chanDeNghiHan(p: Principal, loai: LoaiGiao, id: number, v = docViec(loai, id)): void {
  if (chiDeNghiHan(p, v)) throw forbidden(CHI_DE_NGHI_HAN);
}
/**
 * N119: thẻ "Đề nghị đổi hạn" (đối tượng `viec:{loai}`) — điều kiện "việc đã kết thúc" trên bí danh `y` (thẻ tự đóng khi quét). Xử lý vi phạm (id = em) không có dòng
 * riêng theo id → không tự đóng (Head từ chối / người gửi rút).
 */
export const VIEC_DA_DONG_SQL = () => `CASE y.doi_tuong_loai ${LOAI_GIAO.filter((l) => l !== 'xu_ly')
  .map((l) => `WHEN 'viec:${l}' THEN NOT EXISTS (SELECT 1 FROM ${BANG[l]} x_ WHERE x_.id = y.doi_tuong_id AND ${MO[l]})`).join(' ')}
  WHEN 'viec:van_hanh' THEN NOT EXISTS (SELECT 1 FROM tasks x_ WHERE x_.id = y.doi_tuong_id AND x_.progress NOT IN ('done', 'stopped')) ELSE 0 END`;

/** N287: dòng theo dõi còn hiệu lực — thêm tay / được nhắc: còn làm việc là đủ; nguồn theo vai: còn vai ở chi nhánh việc như cũ. N570 ③: dòng máy thêm vào việc chính (`them_boi` trống) còn phải có vai ở chi nhánh liên quan. `t` = bí danh `viec_theo_doi`. */
export const THEO_DOI_CON = (loai: LoaiTheoDoi, t: string, cn: string, viec?: string) =>
  `(CASE WHEN ${t}.nguon IN ('tay', 'tag') THEN ${loai === 'van_hanh' ? `CASE WHEN ${t}.them_boi IS NULL AND EXISTS (SELECT 1 FROM tasks k_ WHERE k_.id = ${t}.ref_id AND k_.tuyen_loai IS NOT NULL) THEN ${O_VIEC_CHINH(`${t}.user_id`, `${t}.ref_id`)} ELSE ${CON_LAM(`${t}.user_id`)} END` : CON_LAM(`${t}.user_id`)} ELSE ${HD_VIEC(loai, `${t}.user_id`, cn, viec)} END)`;
/** Người theo dõi đọc được panel — chỉ khi dòng còn hiệu lực (`THEO_DOI_CON`; baoPhTvv `xemViecBaoPh`: chỉ xem, không SĐT PH). */
export const laNguoiTheoDoi = (loai: LoaiTheoDoi, id: number, uid: number, branchId: number | null) =>
  !!db().prepare(`SELECT 1 FROM viec_theo_doi t WHERE t.loai = ?1 AND t.ref_id = ?2 AND t.user_id = ?3 AND ${THEO_DOI_CON(loai, 't', '?4', 't.ref_id')}`).get(loai, id, uid, branchId);
const LOAI_CO_TUYEN = new Set(['xu_ly', 'da_thuc_hien', 'bao_ph', 'nhan_tin', 'phoi_hop', 'meeting', 'tinh_hinh', 'tra_lai']);
/** Khoá tuyến của việc chính khác loại — cổng mở việc con (`xemQuaTuyen`) và khối Tuyến của panel việc con cùng một tuyến. `v` = việc chính đã đọc (không có thì đọc khi cần). Loại không có tuyến dựng sẵn → null. */
export function khoaTuyenCha(loai: string, id: number, v?: Viec): KhoaTuyen | null {
  if (loai === 'sos') return { loai: 'phoi_hop', khoa: String(id) };
  /* N283: đợt Xử lý vi phạm đã khép — tuyến `em{id}` không còn (404) → tuyến của lần xử lý mới nhất, cùng tuyến panel việc chính đang vẽ. Bàn giao → tuyến khung Chuyển lớp / Đổi GV. */
  const viec = () => v ?? docViec(docLoai(loai), id);
  if (loai === 'xu_ly' && !viec().mo) {
    const lan = (db().prepare(`SELECT MAX(id) AS id FROM discipline_measures WHERE student_id = ? AND status != 'nhap'`).get(id) as { id: number | null }).id;
    if (lan) return { loai: 'vi_pham', khoa: String(lan) };
  }
  return LOAI_CO_TUYEN.has(loai) ? khoaCuaViec(loai as Parameters<typeof khoaCuaViec>[0], id) : khungChinh(docLoai(loai), viec())?.tuyen ?? null;
}
/**
 * PTA 20/12 (N287 ④ + N63 ⑤ + N293 ⑤): người theo dõi việc chính CHỈ vì máy thêm theo việc con, không giữ việc, không xem được Ý thức HV, không có bước thật trong tuyến
 * → không mở thẳng việc chính; `xem` = khoá tuyến của khối chỉ đọc. MỘT luật cho mọi cổng đọc, tab Đang theo dõi và chữ tin. Không phải người này → null (0 câu ngoài câu theo dõi đã nhớ).
 */
export function kinVeCon(p: Principal, loai: LoaiGiao, id: number, viec?: Viec): { xem: string | null; ten: string } | null {
  if (!theoDoiVeCon(p, loai, id)) return null;
  const v = viec ?? docViec(loai, id);
  if (v.studentId == null || v.phuTrach.includes(p.userId) || xemYThucHv(p, v.studentId)) return null;
  const kt = khoaTuyenCha(loai, id, v), qt = kt && viecChinhQuaTuyen(p, kt, loai, id);
  return qt?.kin ? { xem: qt.mo ? `${kt!.loai}:${kt!.khoa}` : null, ten: tenKin(v) } : null;
}
/** Tên việc cho người không đọc được nội dung: tên máy của Đã thực hiện · Trao đổi với PH · Meeting mang mức xử lý → chỉ loại việc · HV. */
export const tenKin = (v: Viec): string => (v.studentId && !laKhung(v.loai) ? `${(v.tenMay ?? v.tieuDe).split(' · ')[0]} · ${v.tenEm}` : v.tieuDe);
/** Người theo dõi / người giao / người phụ trách / người xem được hồ sơ em / Head-CX: đọc được khối giao việc. */
/** Các vế của `requireDoc` chỉ cần dòng việc (không cần người giữ). */
const docNguon = (p: Principal, v: Viec): boolean => vaiQuanLy(p, v.branchId) || laNguoiGiao(p, v.row)
  || (laXepLich(v) && laLeadBpxl(p))   // N118: lead BPXL đọc + làm Xếp lịch họp mọi BPXL (chỉ phần này — N57)
  /* RA-2511 (N63 ⑤): BPXL không đọc việc người khác (tên vi phạm, ghi chú xử lý) — việc giao / theo dõi của chính mình vẫn qua các vế khác của `requireDoc`. */
  /* LPB-0: việc của lớp (Nhận thông tin) — lead BPXL / BPXL bất kỳ (xếp lịch mọi chi nhánh, N77) / người xem được lớp. */
  /* LPB-1: việc khung — người xem được em / lớp (trừ vai BPXL — N57: không đọc bàn giao, hồ sơ); BPXL được giao / theo dõi vẫn qua các vế khác. N470: BPXL chi nhánh đọc việc Xếp lịch MT đã giao (chỉ việc này). */
  || (laKhung(v.loai) ? can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, v.studentId != null ? { studentId: v.studentId } : { classId: v.row.class_id })
      || (v.loai === 'xep_lich_mt' && v.pt != null && conVaiO(p.userId, VAI_BPXL, v.branchId))
    : v.studentId == null ? laLeadBpxl(p) || p.roleKeys.includes(VAI_BPXL) || can(p, PERMISSIONS.STUDENT_VIEW, { classId: v.row.class_id })
    : can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { studentId: v.studentId }));
function requireDoc(p: Principal, v: Viec): void {
  if (v.phuTrach.includes(p.userId) || docNguon(p, v)) return;
  if (laNguoiTheoDoi(v.loai, v.id, p.userId, v.branchId) && !kinVeCon(p, v.loai, v.id, v)) return;
  if (lucHanPhoiHop(p, v)) return;   // YT-3 rà PTA (2), N83: GVCN cũ giữ việc con quá hạn — dòng hiện ⇒ mở + làm được
  if (lucXongCuaToi(p, v)) return;   // XM-2 N142: người phụ trách lúc xong xem việc đã xong (Đã hoàn thành)
  if (giuChinh(p, v)) return;   // N167 (rà bảo mật #2792 P2): người giữ việc chính của tuyến đọc + làm việc con (khung quyền tuyến)
  throw forbidden('Việc này ngoài phạm vi của bạn — nhờ Head chi nhánh của HV.');
}
export const docDuoc = (p: Principal, v: Viec): boolean => { try { requireDoc(p, v); return true; } catch { return false; } };
/** N194: bình luận của việc — cổng đọc = `requireDoc`; `them()` (chỉ khi gửi) = phụ trách · người giao · theo dõi mặc định (dòng theo dõi do `baoTheoDoiLo` đọc). */
export function docViecBinhLuan(p: Principal | null, loai: LoaiGiao, id: number) {
  /* Đợt 86: các câu kiểm quyền không chờ nhau đi chung lượt. */
  if (p && loai === 'bao_ph') docTruoc([() => requireDoc(p, docViec(loai, id)), () => { const r = dongViecBaoPh(id); if (r) napTruocPhamVi([r.student_id]); }, () => dongViecBaoPh(id)?.tvv && vaiTvvConHieuLuc()]);
  const v = docViec(loai, id);
  if (p) requireDoc(p, v);   // N220: null = người được mở bình luận nhờ hệ việc (kiểm ở `congBinhLuan`)
  return { tieuDe: v.tieuDe, studentId: v.studentId, pt: v.phuTrach, cn: () => v.branchId, damBao: () => { if (v.mo) damBaoDong(loai, id); }, them: () => [...v.phuTrach, ...themMacDinh(v), ...(v.row.giao_boi ? [v.row.giao_boi as number] : [])],
    /* N295 ⑥: họp vi phạm — TVV, GVCN của HV + người giữ phần họp kia (họp SOS: người liên quan đã ở việc chính). */
    rieng: () => (v.loai === 'meeting' && v.row.xu_ly_id ? nguoiLienQuanHop(v) : []) };
}

/** N220: MỌI việc chính (khung tuyến Chuyển lớp / Đổi GV) chứa việc — Bàn giao / Bàn giao môn / Nhận thông tin là việc chung của lớp, nằm trong nhiều hệ. */
export function khungCuaViec(loai: LoaiGiao, id: number, conMo = false): number[] {
  const tu = TU_CHINH[loai];
  return tu ? (db().prepare(`SELECT DISTINCT t.id ${tu}${conMo ? ` AND ${MO_CHINH}` : ''}`).all(id) as { id: number }[]).map((r) => r.id) : [];
}
/** N287 ④: việc chính của tuyến chứa việc `v` — SOS (`attempt_id`) hoặc khung Chuyển lớp / Đổi GV; việc không thuộc tuyến nào → []. */
export type Chinh = { loai: LoaiTheoDoi | 'sos' | `k:${string}`; id: number };   // `k:{loại}` = dòng nhắc (Đợt 3 · Việc 9, id = `viec_khoa`)
function chinhCuaViec(v: Viec): Chinh[] {
  if ((v.loai === 'phoi_hop' || v.loai === 'meeting' || v.loai === 'bao_ph') && v.row.attempt_id) return [{ loai: 'sos', id: v.row.attempt_id as number }];
  return khungCuaViec(v.loai, v.id, true).map((id) => ({ loai: 'van_hanh' as const, id }));   // chỉ việc chính CÒN MỞ — lớp có thể có nhiều đợt chuyển cũ
}
/** N494 ①, N499 ⑩: người giữ + người theo dõi của các việc chính `ds` (khoá `{loại}:{id}`) — khung và chuông của việc con. Một lô câu mỗi loại. */
type CuaChinh = { mo: boolean; giu: number | null; ds: NguoiViecChinh[]; rieng?: boolean };
export function nguoiCuaChinh(ds: readonly Chinh[]): Map<string, CuaChinh> {
  const ra = new Map<string, CuaChinh>();
  const cua = (l: string) => [...new Set(ds.filter((c) => c.loai === l).map((c) => c.id))];
  for (const [id, c] of chaCuaLuot(cua('sos'), undefined, { boMoTa: true })) ra.set(`sos:${id}`, { mo: c.xongLuc == null, giu: c.phuTrach?.id ?? null, ds: nguoiCuaCha(c) });
  for (const [id, c] of nguoiViecChinh(cua('van_hanh'))) ra.set(`van_hanh:${id}`, c);
  /* Việc con tay của việc có khối giao / dòng nhắc: hiếm, đọc từng việc chính. */
  for (const c of ds) {
    const k = `${c.loai}:${c.id}`;
    if (ra.has(k) || c.loai === 'sos' || c.loai === 'van_hanh') continue;
    if (c.loai.startsWith('k:')) {
      const giu = (db().prepare('SELECT phu_trach_id AS u FROM viec_khoa WHERE id = ?').get(c.id) as { u: number | null } | undefined)?.u ?? null;
      ra.set(k, { mo: true, giu, ds: [...(giu ? [{ id: giu, ten: null }] : []), ...dongTd(c.loai, c.id)] });
    } else try { const v = docViec(c.loai as LoaiGiao, c.id); ra.set(k, { mo: v.mo, giu: v.phuTrach[0] ?? null, ds: nguoiVaTheoDoi(v) }); } catch { /* việc chính không còn */ }
  }
  return ra;
}
const dongTd = (loai: string, id: number) => db().prepare(`SELECT u.id, u.full_name AS ten FROM viec_theo_doi t JOIN users u ON u.id = t.user_id WHERE t.loai = ? AND t.ref_id = ? AND t.nguon != 'qua_han' ORDER BY t.id`).all(loai, id) as NguoiViecChinh[];
/** Người giữ + người theo dõi (dòng, mặc định) của việc chính có khối giao đã đọc. */
export const nguoiVaTheoDoi = (v: Viec): NguoiViecChinh[] => [...v.phuTrach.map((id) => ({ id, ten: null })), ...dongTd(v.loai, v.id), ...themMacDinh(v).map((id) => ({ id, ten: null }))];
/** Người giữ + người theo dõi của việc chính SOS đã đọc (0 câu). */
export const nguoiCuaCha = (c: ChaSos): NguoiViecChinh[] => [...(c.phuTrach ? [c.phuTrach] : []), ...c.theoDoi];
/** Người của việc chính thêm vào ô Theo dõi của việc con: chỉ tên (`nguon: 'viec_chinh'`), không nhãn vai (N496 ④); bỏ người đã có, đang làm việc con (`tru`), đã tự bỏ. Không ghi dòng, không cấp quyền. */
export const themTuChinh = (ds: readonly NguoiViecChinh[], tru: Iterable<number>, daBo: (u: number) => boolean, ten: (u: number) => string | null) => {
  const co = new Set(tru);
  return ds.flatMap((x) => (co.has(x.id) || daBo(x.id) ? [] : (co.add(x.id), [{ id: x.id, ten: x.ten ?? ten(x.id), nguon: 'viec_chinh', vai: null }])));
};
/** N287 ④ — TRONG tx: người vừa được GIAO TAY một việc con theo dõi việc chính (không chuông thêm: đã có tin giao việc con). Đang giữ chính việc đó / đang theo dõi → thôi. */
export function themTheoDoiChinh(ds: readonly Chinh[], uid: number, boi: number, luc = nowIso()): void {
  for (const c of ds) {
    if (c.loai === 'sos') {   // người theo dõi mặc định không có dòng — đi qua việc chính
      const cha = conLam(uid) ? chaCuaLuot([c.id], undefined, { boMoTa: true }).get(c.id) : undefined;
      if (cha && cha.phuTrach?.id !== uid) themDongTheoDoi(cha, [uid], boi, luc);
      continue;
    }
    const giu = c.loai.startsWith('k:') ? 'SELECT 1 FROM viec_khoa k WHERE k.id = ?2 AND k.phu_trach_id = u.id' : 'SELECT 1 FROM tasks t WHERE t.id = ?2 AND t.assignee_user_id = u.id';
    db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) SELECT ?1, ?2, u.id, 'tay', ?3, ?4 FROM users u
        WHERE u.id = ?5 AND ${CON_LAM('u.id')} AND NOT EXISTS (${giu})
        ON CONFLICT(loai, ref_id, user_id) DO NOTHING`).run(c.loai, c.id, boi, luc, uid);
    /* `changes()` = số dòng câu ngay trên vừa thêm: không thêm ai thì không ghi lịch sử, khỏi một lượt mạng để hỏi. */
    db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT ?, ?, 'theo_doi', NULL, ?, ?, ? WHERE changes() > 0`).run(c.loai, c.id, String(uid), boi, luc);
  }
}
/**
 * N287 ④ — TRONG tx xoá việc con `ids`: gỡ theo dõi việc chính mà chính các việc này sinh ra (`luc` = giờ tạo / giờ đổi người, `themTheoDoiChinh`), qua `chup` để Khôi phục trả lại.
 * Giữ khi người đó còn việc con khác / bước SOS khác của việc chính.
 * ponytail: việc chính của tuyến (Chuyển lớp, Đổi GV) giữ nguyên theo dõi — còn nhiều loại bước khác; soi từng loại khi có người kêu.
 */
export function goTheoDoiChinh(chup: BoChup, ds: readonly Chinh[], ids: string): void {
  for (const c of ds) {
    const anhEm = c.loai === 'van_hanh' ? 't.parent_task_id = ?2' : c.loai.startsWith('k:') ? `t.cha_loai = 'khoa' AND t.cha_id = ?2` : 't.cha_loai = ?1 AND t.cha_id = ?2';
    const con = (cot: string) => `(SELECT 1 FROM tasks t WHERE ${anhEm} AND t.assignee_user_id = ${cot} AND t.id NOT IN (SELECT value FROM json_each(?3)))
      ${c.loai === 'van_hanh' ? 'AND NOT EXISTS (SELECT 1 FROM tasks g WHERE g.id = ?2 AND g.tuyen_loai IS NOT NULL)'
    : c.loai === 'sos' ? `AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x LEFT JOIN viec_bao_ph b ON b.phoi_hop_id = x.id LEFT JOIN meeting_phan m ON m.phoi_hop_id = x.id
        WHERE x.attempt_id = ?2 AND ${cot} IN (x.phu_trach_id, b.phu_trach_id, m.phu_trach_id))` : ''}`;
    const luc = `luc IN (SELECT created_at FROM tasks WHERE id IN (SELECT value FROM json_each(?3)) UNION SELECT created_at FROM task_history WHERE field = 'assignee_user_id' AND task_id IN (SELECT value FROM json_each(?3)))`;
    chup.chay(`DELETE FROM viec_giao_lan WHERE loai = ?1 AND ref_id = ?2 AND truong = 'theo_doi' AND cu IS NULL AND ${luc} AND NOT EXISTS ${con('CAST(viec_giao_lan.moi AS INTEGER)')}`, c.loai, c.id, ids);
    chup.chay(`DELETE FROM viec_theo_doi WHERE loai = ?1 AND ref_id = ?2 AND nguon = 'tay' AND ${luc} AND NOT EXISTS ${con('viec_theo_doi.user_id')}`, c.loai, c.id, ids);
  }
}
/** N220: phụ trách · theo dõi mặc định · người giao của một việc khối giao — cùng tập nhận chuông bình luận (không kiểm quyền đọc). */
export function nguoiCuaViec(loai: LoaiGiao, id: number): { ids: number[]; pt: number[]; cn: number | null } {
  const v = docViecBinhLuan(null, loai, id);
  return { ids: v.them(), pt: v.pt, cn: v.cn() };
}

/** N287 (chủ SP 20/12): MỌI tài khoản còn làm việc nhận / theo dõi được việc — không xét chi nhánh, vai. MỘT câu; một người sai → 400; giữ thứ tự, bỏ trùng. */
export function kiemNguoiNhanLo(uids: readonly unknown[]): number[] {
  const ids = [...new Set(uids.map(Number))];
  if (ids.some((id) => !Number.isInteger(id) || id <= 0)) throw badRequest('Chọn người nhận việc.');
  const ok = new Set((db().prepare(`SELECT CAST(j.value AS INTEGER) AS id FROM json_each(?) j WHERE ${CON_LAM('j.value')}`).all(JSON.stringify(ids)) as { id: number }[]).map((r) => r.id));
  if (ids.some((id) => !ok.has(id))) throw badRequest('Tài khoản này đã khoá hoặc không còn vai nào — chọn người khác.');
  return ids;
}

// ---------------------------------------------------------------- theo dõi + tin "Cập nhật"

/** TRONG tx: thêm người theo dõi (trùng / không còn hiệu lực — `THEO_DOI_CON` — → bỏ qua). Không hỏi số dòng → giao dịch gộp gửi cùng lượt kế tiếp (Đợt 28d). */
export function chenTheoDoi(loai: LoaiTheoDoi, refId: number, uids: readonly (number | null | undefined)[], nguon: Nguon, boi: number | null, branchId: number | null): { changes: number }[] {
  const luc = nowIso();
  return [...new Set(uids.filter((x): x is number => !!x))].map((uid) =>
    db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) SELECT ?1, ?2, u.id, ?3, ?4, ?5 FROM users u
        WHERE u.id = ?6 AND CASE WHEN ?3 IN ('tay', 'tag') THEN ${CON_LAM('u.id')} ELSE ${HD_VIEC(loai, 'u.id', '?7')} END ${LEN_TAY_SQL()}`).run(loai, refId, nguon, boi, luc, uid, branchId));
}
/** Như `chenTheoDoi`, trả số dòng thêm. */
export const themTheoDoiDong = (...a: Parameters<typeof chenTheoDoi>): number => chenTheoDoi(...a).reduce((n, r) => n + r.changes, 0);
export const ghiLan = (loai: LoaiTheoDoi, refId: number, truong: string, cu: unknown, moi: unknown, boi: number | null) =>
  db().prepare('INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES (?,?,?,?,?,?,?)')
    .run(loai, refId, truong, cu == null ? null : String(cu), moi == null ? null : String(moi), boi, nowIso());
/** Như `ghiLan` đổi người phụ trách, cả lô một câu: [id việc, người cũ, người mới]. */
const ghiLanNguoi = (loai: LoaiTheoDoi, ds: readonly (readonly [number, number | null, number | null])[], boi: number | null) => {
  if (ds.length) db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT ?1, value ->> 0, 'phu_trach', CAST(value ->> 1 AS TEXT), CAST(value ->> 2 AS TEXT), ?3, ?4 FROM json_each(?2)`).run(loai, JSON.stringify(ds), boi, nowIso());
};

/**
 * (1) TRONG tx của chỗ XOÁ dòng việc: dọn người theo dõi, lịch sử giao, lịch sử hạn, bản ghi đảo giao việc — id dòng việc được dùng lại
 * (`INTEGER PRIMARY KEY` không AUTOINCREMENT), không dọn thì việc mới thừa hưởng người theo dõi của việc cũ.
 */
/** PTA rà #3047: việc Xử lý vi phạm đã xong (ghi nhận / xử lý) vẫn hiện hạn cũ — hạn đã chốt (`han_xu_ly`) của đợt phản hồi mới nhất; PR-48 ③: + lớp gốc
 *  (lớp vi phạm của đợt) cho người giữ. Một câu, chỉ khi việc đóng. */
function dotCuoi(sid: number): { h: string | null; lop: number | null } {
  const r = db().prepare(`SELECT MIN(han_xu_ly) AS h, MIN(class_id) AS lop FROM violations WHERE student_id = ?1
      AND phan_hoi_ngay = (SELECT MAX(phan_hoi_ngay) FROM violations WHERE student_id = ?1)`).get(sid) as { h: string | null; lop: number | null } | undefined;
  return { h: r?.h ?? null, lop: r?.lop ?? null };
}

/** Gỡ tin "Việc mới" (`bao-ph-moi:{id}:…`) của các việc Trao đổi với PH bị xoá dòng — tham số: mảng id JSON; khoảng khoá theo chỉ mục `ix_notifications_dedup`. */
export const XOA_TIN_BAO_PH_MOI = `DELETE FROM notifications WHERE id IN (SELECT n.id FROM json_each(?) j JOIN notifications n
      ON n.dedup_key >= 'bao-ph-moi:' || CAST(j.value AS INTEGER) || ':' AND n.dedup_key < 'bao-ph-moi:' || CAST(j.value AS INTEGER) || ';')`;
/** N295 ⑩: như trên cho tin "Việc mới" của họp vi phạm (`hop-moi:{id phần}:…`). */
export const XOA_TIN_HOP_MOI = XOA_TIN_BAO_PH_MOI.replaceAll('bao-ph-moi:', 'hop-moi:');
/** Kết quả vừa rút lại (mở lại, Hoàn tác Hoàn thành) → tin CHƯA đọc của lần xong đó gỡ: mọi khoá `{khoa}:…` (N279 ④, N312 ②, Đợt 79a). */
export const goTinRutLai = (khoa: string): void => { db().prepare('DELETE FROM notifications WHERE read_at IS NULL AND dedup_key >= ? AND dedup_key < ?').run(`${khoa}:`, `${khoa};`); };
export function donViec(loai: LoaiTheoDoi, ids: readonly number[]): void {
  if (!ids.length) return;
  const json = JSON.stringify(ids);
  if (loai === 'meeting') db().prepare(XOA_TIN_HOP_MOI).run(json);
  /* N279 ①: việc gỡ hẳn (Hoàn tác, xoá lần xử lý) → tin "Việc mới" của nó đi theo, không trỏ vào việc đã mất. Vào Thùng rác: `vaoThungRac` chụp rồi gỡ. */
  if (loai === 'bao_ph') db().prepare(XOA_TIN_BAO_PH_MOI).run(json);
  /* LPB-1: một câu hỏi trước (việc không người theo dõi / lịch sử / mô tả / bản ghi đảo / việc con — thường gặp khi Hoàn tác xoá việc vừa sinh) → không chạy 7 câu xoá. */
  const co = loai === 'van_hanh' ? null : db().prepare(`SELECT EXISTS (SELECT 1 FROM khung_lap WHERE cha_loai = ?1 AND cha_id IN (SELECT value FROM json_each(?2))) AS lap, EXISTS (SELECT 1 FROM viec_theo_doi WHERE loai = ?1 AND ref_id IN (SELECT value FROM json_each(?2))
      UNION ALL SELECT 1 FROM viec_giao_lan WHERE loai = ?1 AND ref_id IN (SELECT value FROM json_each(?2))
      UNION ALL SELECT 1 FROM viec_han_lan WHERE loai = ?1 AND viec_id IN (SELECT value FROM json_each(?2))
      UNION ALL SELECT 1 FROM viec_mo_ta WHERE loai = ?1 AND ref_id IN (SELECT value FROM json_each(?2))
      UNION ALL SELECT 1 FROM viec_ten WHERE loai = ?1 AND ref_id IN (SELECT value FROM json_each(?2))
      UNION ALL SELECT 1 FROM viec_han_gio WHERE loai = ?1 AND ref_id IN (SELECT value FROM json_each(?2))
      UNION ALL SELECT 1 FROM viec_ket_qua WHERE loai = ?1 AND ref_id IN (SELECT value FROM json_each(?2))
      UNION ALL SELECT 1 FROM viec_khan WHERE loai = ?1 AND ref_id IN (SELECT value FROM json_each(?2))
      UNION ALL SELECT 1 FROM viec_binh_luan WHERE loai = ?1 AND ref_id IN (SELECT value FROM json_each(?2))
      UNION ALL SELECT 1 FROM ghi_dao WHERE ((loai = ?3 AND bang = ?4) OR (loai = 'bo_theo_doi' AND bang LIKE ?5)) AND doi_tuong_id IN (SELECT value FROM json_each(?2))
      UNION ALL SELECT 1 FROM tasks WHERE cha_loai = ?1 AND cha_id IN (SELECT value FROM json_each(?2))) AS viec`).get(loai, json, LOAI_GHI_DAO, BANG[loai], `viec_theo_doi:${loai}:%`) as { lap: number; viec: number };
  if (co && !co.lap && !co.viec) return;
  db().prepare(`DELETE FROM viec_theo_doi WHERE loai = ? AND ref_id IN (${DS_JSON})`).run(loai, json);
  db().prepare(`DELETE FROM viec_giao_lan WHERE loai = ? AND ref_id IN (${DS_JSON})`).run(loai, json);
  db().prepare(`DELETE FROM viec_han_lan WHERE loai = ? AND viec_id IN (${DS_JSON})`).run(loai, json);
  db().prepare(`DELETE FROM viec_mo_ta WHERE loai = ? AND ref_id IN (${DS_JSON})`).run(loai, json);   // VH-1b: mô tả của id cũ
  db().prepare(`DELETE FROM viec_ten WHERE loai = ? AND ref_id IN (${DS_JSON})`).run(loai, json);   // N167: tên ghi đè của id cũ
  db().prepare(`DELETE FROM viec_han_gio WHERE loai = ? AND ref_id IN (${DS_JSON})`).run(loai, json);   // N326: giờ hạn của id cũ
  db().prepare(`DELETE FROM viec_ket_qua WHERE loai = ? AND ref_id IN (${DS_JSON})`).run(loai, json);   // CV-M2: Kết quả của id cũ
  db().prepare(`DELETE FROM viec_khan WHERE loai = ? AND ref_id IN (${DS_JSON})`).run(loai, json);   // KHAN (N84): cờ Khẩn cấp của id cũ
  db().prepare(`DELETE FROM viec_binh_luan WHERE loai = ? AND ref_id IN (${DS_JSON})`).run(loai, json);   // N194: bình luận của id cũ
  db().prepare(`DELETE FROM ghi_dao WHERE loai = ? AND bang = ? AND doi_tuong_id IN (${DS_JSON})`).run(LOAI_GHI_DAO, BANG[loai], json);
  db().prepare(`DELETE FROM ghi_dao WHERE loai = 'bo_theo_doi' AND bang LIKE ? AND doi_tuong_id IN (${DS_JSON})`).run(`viec_theo_doi:${loai}:%`, json);   // PTA rà #2166: bản chụp bỏ theo dõi của id cũ
  /* 4.6: việc con không theo id dùng lại — `cha_id` 0 (giữ `cha_loai`: không lọt lên bảng Vận hành; người được giao vẫn thấy ở Việc được giao). */
  if (loai !== 'van_hanh') db().prepare(`UPDATE tasks SET cha_id = 0 WHERE cha_loai = ? AND cha_id IN (${DS_JSON})`).run(loai, json);
  if (co?.lap) db().prepare(`UPDATE khung_lap SET cha_id = 0 WHERE cha_loai = ? AND cha_id IN (${DS_JSON})`).run(loai, json);   // Đợt 98: việc con tự lặp thôi sinh (`chaConMo`)
  if (loai === 'van_hanh') {
    /* VH-1: việc Vận hành — lịch sử / cập nhật / liên kết / tệp của id cũ + bản lặp trỏ việc gốc cũ (id dùng lại không thừa hưởng). ponytail: dòng tệp xoá, tệp trong kho để dọn kho. */
    for (const b of ['task_history', 'task_updates', 'task_case_links', 'task_followers', 'task_students']) db().prepare(`DELETE FROM ${b} WHERE task_id IN (${DS_JSON})`).run(json);
    db().prepare(`DELETE FROM attachments WHERE owner_type = 'task' AND owner_id IN (${DS_JSON})`).run(json);
    db().prepare(`UPDATE tasks SET lap_goc_id = NULL WHERE lap_goc_id IN (${DS_JSON})`).run(json);
  }
}

export type SuKien = 'giao' | 'doi' | 'ket_qua' | 'bo' | 'tien_do' | 'xong' | 'dung' | 'khan' | 'doi_ket_qua' | 'khoi_phuc_hop' | 'huy_cha' | 'sua' | 'binh_luan';
const NHAN_SU_KIEN: Record<SuKien, string> = { giao: 'Đổi người phụ trách', doi: 'Đã đổi', ket_qua: 'Có kết quả', bo: 'Đã bỏ việc',
  tien_do: 'Cập nhật tiến độ', xong: 'Xong', dung: 'Dừng hẳn', khan: 'Khẩn cấp',   // VH-1: ba sự kiện của việc Vận hành
  doi_ket_qua: 'Đổi kết quả', khoi_phuc_hop: 'Khôi phục meeting',
  huy_cha: 'Việc chính đã huỷ', sua: 'Đã sửa', binh_luan: 'Bình luận' };
/**
 * PR-TB2 (N209 mục 4.4): nhóm tin theo sự kiện — [người phụ trách, người theo dõi]. Đổi hạn / tiến độ chỉ là nhật ký với người theo dõi.
 * N273 c3 (chủ SP 18/12, MỘT luật tin): việc mới → người nhận · bước con xong → người giữ việc chính · xong → người giao (người giao tự theo dõi — N58) ·
 * người theo dõi CHỈ Xong (gồm `ket_qua` — ghi kết quả là lúc việc xong) / Dừng (`dung`, `bo` = việc bỏ không làm nữa) / quá hạn (tin quá hạn ở `quaHan.ts`). Người nhận theo luật của MỘT sự kiện
 * (người giữ việc chính, người vừa mất việc, người giao khi việc bị chuyển, người dự họp) đi qua `rieng` — không qua cột người theo dõi.
 */
const NHOM_SU_KIEN: Record<SuKien, readonly [NhomTin, NhomTin]> = { giao: ['viec', 'bo'], doi: ['biet', 'biet'] /* N637: người sửa tay, mọi ô (`tinDoi.ts`), thay N206 Q5 */, ket_qua: ['biet', 'biet'] /* có kết quả = việc xong */, bo: ['biet', 'biet'],
  tien_do: ['bo', 'bo'], xong: ['biet', 'biet'], dung: ['biet', 'biet'], khan: ['viec', 'bo'], doi_ket_qua: ['biet', 'bo'],
  khoi_phuc_hop: ['biet', 'bo'], huy_cha: ['biet', 'bo'], sua: ['biet', 'bo'], binh_luan: ['biet', 'bo'] };   // PTA 02/12: lượt SOS huỷ → báo người nhận việc con tay (không tự dừng — N86 giữ con)   // PTA 30/11 (kiểm kê 2 L4): Meeting đổi lịch / huỷ sau khi đã xếp
/** Người chỉ theo dõi việc chính cũng nhận tin việc con: có kết quả, xong, dừng, bỏ. Sửa chữ, sửa hạn của việc con thì không. */
const tuChinhNhan = (k: SuKien): boolean => k !== 'doi' && NHOM_SU_KIEN[k][1] !== 'bo';

/**
 * TRONG tx của thao tác: tin "Cập nhật" cho người được giao + người theo dõi còn hoạt động (trừ người làm). MỘT câu đọc người nhận.
 * `khoa` phân biệt lần (id nhật ký) — cùng lần gửi lại không thành hai tin. Trả tập người đã nhận.
 */
export function baoTheoDoi(loai: LoaiTheoDoi, refId: number, boi: number, o: { suKien: SuKien; tieuDe: string; chiTiet?: string | null; khoa: string | number; duong?: string | null; studentId?: number | null;
  /** Người đã nhận tin riêng của luật cũ cho cùng sự kiện (N41: GVCN; người gửi tình hình) — không gửi lần hai. */ boQua?: readonly (number | null)[];
  /** PR ① (N167): người theo dõi MẶC ĐỊNH (tính khi đọc, không dòng) — nơi gọi đã trừ người đã bỏ. */ them?: readonly number[];
  /** PR-TB2 XM-1 (PTA 12/12): người được trả lời bình luận — nhận như người phụ trách (`biet`), không như người theo dõi (`bo`). */ traLoi?: readonly number[];
  /** TB3 B2 (N222 ④): người phụ trách THEO LUẬT (cột phụ trách rỗng, vd Báo PH em chưa có TVV) — nhận như người phụ trách, link `?viec=`. */ phuTrach?: readonly number[];
  /** Chủ SP 17/12 (chuông TVV): tin bình luận — link theo từng người (`duongTinViec`) kèm `&bl=` (khối Bình luận cuộn tới dòng). */ bl?: number;
  /** Chữ đầu tin thay nhãn sự kiện ("A đã sửa kết quả" — `baoSuaXong`). */ nhan?: string;
  /** N273 c3: người nhận theo luật của sự kiện (người giữ việc chính khi bước con có kết quả, người vừa mất việc, người giao, người dự họp) — nhận `biet`
   *  dù sự kiện không báo người theo dõi; link `duongRieng` (vd mở thẳng việc chính) hoặc như người theo dõi. */ rieng?: readonly (number | null | undefined)[]; duongRieng?: string;
  /** N312 ②: người có việc riêng nối tiếp — tin mở thẳng việc đó (người → link), thắng mọi link khác. */ duongNguoi?: ReadonlyMap<number, string>;
  /** Đợt 3 · Việc 12 (PTA 21/12): tiêu đề tin riêng theo người (người giữ Kết quả họp: "Đến lượt bạn · Kết quả họp · {HV}"), thắng nhãn sự kiện. */ tieuNguoi?: ReadonlyMap<number, string>;
  /** N539 ㉑: chỉ những người này, cùng người giữ việc và người được thêm tay, nhận tin; người theo dõi máy thêm thì thôi. */ chi?: ReadonlySet<number>;
  /** Đợt 96: thân tin nguyên văn (không cắt) + bản không kèm nội dung cho người chỉ thấy tên việc · tin chưa đọc được sửa lại thay vì gửi mới (người → tin). */ than?: { du: string; kin: string }; sua?: ReadonlyMap<number, TinSua>;
  /** Đợt 23: người giao tay (không phải máy sinh việc) → người nhận việc thấy loại "giao". */ tay?: boolean }): Set<number> {
  return baoTheoDoiLo(loai, [{ ...o, id: refId }], boi).get(refId) ?? new Set();
}
export type TinTheoDoi = Parameters<typeof baoTheoDoi>[3] & { id: number };
/** Lượt SOS của việc con `j.value` (câu con); null = loại việc không thuộc tuyến SOS nào. */
const LUOT_SOS_CON = (loai: LoaiTheoDoi): string | null => (loai === 'phoi_hop' || loai === 'meeting' || loai === 'bao_ph' || loai === 'van_hanh' ? `(SELECT c_.i FROM (${CHINH_LO[loai]}) c_ WHERE c_.l = 'sos' LIMIT 1)` : null);
/** N539 ㉒: việc con (`?2`) thuộc tuyến SOS có người từng bỏ theo dõi → (việc con, lượt). */
const CO_BO_SOS = (loai: LoaiTheoDoi): string | null => (LUOT_SOS_CON(loai) ? `SELECT b_.id AS id, b_.a AS a FROM (SELECT j.value AS id, ${LUOT_SOS_CON(loai)} AS a FROM json_each(?2) j) b_
      WHERE b_.a IS NOT NULL AND (EXISTS (SELECT 1 FROM viec_giao_lan g WHERE g.loai = 'sos' AND g.ref_id = b_.a AND g.truong = 'theo_doi' AND g.moi IS NULL)
        OR EXISTS (SELECT 1 FROM tuyen_bo_theo_doi x_ WHERE x_.loai = 'phoi_hop' AND x_.khoa = CAST(b_.a AS TEXT)))` : null);
/** N539 ㉒: người đã bỏ theo dõi tuyến SOS của việc con: không nhận tin việc con, trừ người đang giữ việc con, việc chính, hoặc được thêm tay vào chính việc con sau lần bỏ. */
function boTinCon(loai: LoaiTheoDoi, id: number, luot: number): Set<number> {
  const bo = nguoiBoTinSos(luot);
  if (!bo.size) return bo;
  for (const { u } of db().prepare(`SELECT t.user_id AS u FROM viec_theo_doi t WHERE t.loai = ?1 AND t.ref_id = ?2 AND t.nguon = 'tay' AND t.luc > COALESCE((SELECT MAX(g.luc) FROM viec_giao_lan g
      WHERE g.loai = 'sos' AND g.ref_id = ?3 AND g.truong = 'theo_doi' AND g.moi IS NULL AND g.cu = CAST(t.user_id AS TEXT)), (SELECT b.luc FROM tuyen_bo_theo_doi b WHERE b.user_id = t.user_id AND b.loai = 'phoi_hop' AND b.khoa = CAST(?3 AS TEXT)))`)
    .all(loai, id, luot) as { u: number }[]) bo.delete(u);
  if (bo.size && loai !== 'van_hanh') for (const u of docViec(loai as LoaiGiao, id).phuTrach) bo.delete(u);
  return bo;
}
/** N539 ㉒, cho nơi gửi tin riêng (báo quá hạn): việc con → người đã bỏ theo dõi tuyến SOS của nó. Một câu, thường 0 dòng. */
export function boTinSosLo(loai: LoaiTheoDoi, ids: readonly number[]): Map<number, Set<number>> {
  const cau = CO_BO_SOS(loai);
  return new Map(cau && ids.length ? (db().prepare(`${cau} AND ?1 = ?1`).all(loai, JSON.stringify(ids)) as { id: number; a: number }[]).map((r) => [r.id, boTinCon(loai, r.id, r.a)]) : []);
}
/** N560 ③: vế `la` 4 của `nguoiNhanLo` — việc Nhận thông tin (của lớp; việc con máy sinh của tuyến lẻ) và người giao nó. 0 = máy giao, người giao đã nghỉ hoặc đã bỏ theo dõi. */
const GIAO_NHAN_TIN = (loai: LoaiTheoDoi): string => {
  if (loai !== 'nhan_tin' && loai !== 'van_hanh') return '';
  const u = loai === 'nhan_tin' ? 'COALESCE(v.giao_boi, v.tao_boi)' : 'v.created_by';
  return ` UNION ALL SELECT v.id, CASE WHEN ${CON_LAM(u)} AND (SELECT g.moi IS NULL FROM viec_giao_lan g WHERE g.loai = ?1 AND g.ref_id = v.id AND g.truong = 'theo_doi' AND CAST(${u} AS TEXT) IN (g.cu, g.moi) ORDER BY g.id DESC LIMIT 1) IS NOT 1 THEN ${u} ELSE 0 END, 4, 0
      FROM ${loai === 'nhan_tin' ? 'viec_nhan_tin v' : `tasks v JOIN tasks c_ ON c_.id = v.parent_task_id AND c_.tuyen_loai IN (${[...LE_NHAN_TIN, 'chuyen_lop', 'doi_gv'].map((l) => `'${l}'`).join()}) AND v.source_type = 'tuyen'`} WHERE v.id IN (SELECT value FROM json_each(?2))`;
};
/** Tuyến lẻ mà mọi việc con máy sinh đều là Nhận thông tin (`tuyenLe.ts`; Kết thúc học thì không). */
export const LE_NHAN_TIN = ['hv_moi', 'lo_trinh_moi', 'hoc_tiep', 'quay_lai', 'tam_dung', 'lop_moi'] as const;
/** Câu người nhận của `baoTheoDoiLo`: dòng theo dõi còn hiệu lực (`la` 0; 3 = được thêm tay) + người phụ trách (1) + lượt SOS có người từng bỏ theo dõi (2, `u` = lượt) + người giao Nhận thông tin (4). */
function nguoiNhanLo(loai: LoaiTheoDoi, ids: readonly number[]): { id: number; u: number; la: number; vc: number }[] {
  /* VH-1: việc Vận hành — chi nhánh của việc, người phụ trách = assignee_user_id. */
  const cn = loai === 'van_hanh' ? 'v.branch_id' : CN_VIEC(loai, 'v');   // LPB-0: việc của lớp — chi nhánh lớp
  const pt = loai === 'van_hanh' ? 'v.assignee_user_id' : 'v.phu_trach_id';
  /* Tuyến quá hạn PR-B: người theo dõi nguồn `qua_han` (Head / Lead được báo quá hạn) không nhận tin sự kiện sau đó. */
  return db().prepare(`SELECT t.ref_id AS id, t.user_id AS u, CASE WHEN t.nguon = 'tay' AND t.them_boi IS NOT NULL THEN 3 ELSE 0 END AS la, ${VE_CON_SQL('t')} AS vc FROM viec_theo_doi t JOIN ${BANG[loai]} v ON v.id = t.ref_id
      WHERE t.loai = ?1 AND t.ref_id IN (SELECT value FROM json_each(?2)) AND t.nguon != 'qua_han' AND ${THEO_DOI_CON(loai, 't', cn, 't.ref_id')}
      UNION SELECT v.id, ${pt}, 1, 0 FROM ${BANG[loai]} v WHERE v.id IN (SELECT value FROM json_each(?2)) AND ${pt} IS NOT NULL AND ${CON_LAM(pt)}${CO_BO_SOS(loai) ? ` UNION ALL SELECT id, a, 2, 0 FROM (${CO_BO_SOS(loai)})` : ''}${GIAO_NHAN_TIN(loai)}`)
    .all(loai, JSON.stringify(ids)) as { id: number; u: number; la: number; vc: number }[];
}
/** Đợt 28b: câu đọc của `baoTheoDoiLo` khai trước. `chinh` false: sự kiện không tới người theo dõi (giao, hạn, sửa) thì không đọc việc chính. */
export const docTheoDoiLo = (loai: LoaiTheoDoi, ids: readonly number[], chinh = true): (() => unknown)[] => [() => nguoiNhanLo(loai, ids), ...(chinh ? [() => nhanTuChinh(loai, ids)] : [])];
/** Việc con thuộc việc chính nào — câu con theo `j.value` (id việc con), cột (loại, id việc chính). */
const TU_SOS = (tu: string) => `SELECT 'sos' AS l, x.attempt_id AS i FROM ${tu} AND x.attempt_id IS NOT NULL`;
const CHINH_LO: Partial<Record<LoaiTheoDoi, string>> = {
  ...Object.fromEntries(Object.entries(TU_CHINH).map(([l, tu]) => [l, `SELECT DISTINCT 'van_hanh' AS l, t.id AS i ${tu.replace(/\?$/, 'j.value')} AND ${MO_CHINH}`])),
  phoi_hop: TU_SOS('sos_coordination_actions x WHERE x.id = j.value'),
  meeting: TU_SOS('meeting_phan v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE v.id = j.value'),
  van_hanh: `SELECT CASE WHEN v.parent_task_id IS NOT NULL THEN 'van_hanh' WHEN v.cha_loai = 'khoa' THEN (SELECT 'k:' || k.loai FROM viec_khoa k WHERE k.id = v.cha_id) ELSE v.cha_loai END AS l,
    COALESCE(v.parent_task_id, v.cha_id) AS i FROM tasks v WHERE v.id = j.value AND COALESCE(v.parent_task_id, v.cha_id) IS NOT NULL`,
};
CHINH_LO.bao_ph += ` UNION ALL ${TU_SOS('viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE v.id = j.value')}`;
/** N499 ⑩: người giữ + người theo dõi việc chính CÒN MỞ nhận chuông việc con: việc con → người → đường mở VIỆC CHÍNH (không mở thêm quyền xem việc con). Trừ người đã tự bỏ việc con / việc chính, hết hiệu lực. */
function nhanTuChinh(loai: LoaiTheoDoi, ids: readonly number[]): Map<number, Map<number, { duong: string; /** Có dòng theo dõi lưu ở việc chính (tự bấm, được thêm), không phải máy tính ra. */ luu: boolean }>> {
  const tu = CHINH_LO[loai], ra: ReturnType<typeof nhanTuChinh> = new Map();
  if (!tu || !ids.length) return ra;
  const rows = (db().prepare(`SELECT j.value AS id, (SELECT json_group_array(json_array(c.l, c.i)) FROM (${tu}) c) AS chinh,
      (SELECT json_group_array(json_object('truong', g.truong, 'cu', g.cu, 'moi', g.moi)) FROM (SELECT truong, cu, moi FROM viec_giao_lan WHERE loai = ?1 AND ref_id = j.value AND truong = 'theo_doi' ORDER BY id) g) AS lan
      FROM json_each(?2) j`).all(loai, JSON.stringify([...new Set(ids)])) as { id: number; chinh: string; lan: string }[])
    .map((r) => ({ id: r.id, daBo: daBoTheoLichSu(JSON.parse(r.lan)), chinh: (JSON.parse(r.chinh) as [string, number][]).map(([l, id]) => ({ loai: l as Chinh['loai'], id }))
      .filter((c) => c.loai === 'sos' || c.loai === 'van_hanh' || c.loai.startsWith('k:') || (LOAI_GIAO as readonly string[]).includes(c.loai)) }));
  const nguoi = nguoiCuaChinh([...new Map(rows.flatMap((r) => r.chinh).map((c) => [`${c.loai}:${c.id}`, c])).values()]);
  const tat = [...new Set([...nguoi.values()].flatMap((n) => (n.mo ? n.ds.filter((x) => x.con !== 0).map((x) => x.id) : [])))];
  if (!tat.length) return ra;
  const lam = new Set((db().prepare(`SELECT CAST(j.value AS INTEGER) AS u FROM json_each(?) j WHERE ${CON_LAM('j.value')}`).all(JSON.stringify(tat)) as { u: number }[]).map((r) => r.u));
  for (const r of rows) for (const c of r.chinh) {
    const n = nguoi.get(`${c.loai}:${c.id}`);
    if (!n?.mo) continue;
    const m = ra.get(r.id) ?? new Map<number, { duong: string; luu: boolean }>();
    ra.set(r.id, m);
    for (const x of n.ds) if (x.con !== 0 && lam.has(x.id) && !r.daBo(x.id) && !m.has(x.id)) {
      m.set(x.id, { luu: x.con === 1 && !x.may, duong: c.loai === 'sos' ? `/cong-viec?viec=sos_cha:${c.id}` : c.loai.startsWith('k:') ? `/cong-viec?theo-doi=${c.loai}:${c.id}` : duongTinViec(c.loai as LoaiTheoDoi, c.id, n.giu === x.id, x.id) });
    }
  }
  return ra;
}
/**
 * S5 (L44): `baoTheoDoi` cho NHIỀU việc cùng loại (lô tự xong / Dừng hẳn) — MỘT câu đọc người nhận + MỘT câu chèn tin, không theo số việc. Trả người nhận theo việc.
 * (F) chỉ dòng theo dõi còn hiệu lực (như `laNguoiTheoDoi`) — người theo dõi THEO VAI đã rời chi nhánh không nhận nội dung kết quả.
 */
export function baoTheoDoiLo(loai: LoaiTheoDoi, ds: readonly TinTheoDoi[], boi: number): Map<number, Set<number>> {
  const ra = new Map<number, Set<number>>();
  if (!ds.length) return ra;
  const giu = new Set<string>();   // S8: "id:người" phụ trách — link tin `?viec=` của việc (`duongTinViec`) chỉ cho họ; người theo dõi / người giao mở ở Đang theo dõi
  const veCon = new Set<string>();   // theo dõi chỉ vì được giao việc con (hiếm) — chữ tin theo `kinVeCon`
  /* N499 ⑩: chỉ sự kiện người theo dõi được nhận (Có kết quả, Xong, Dừng, Bỏ). Hai câu đọc đi một lượt mạng. */
  const ids = ds.map((o) => o.id), idChinh = ds.filter((o) => tuChinhNhan(o.suKien)).map((o) => o.id);
  if (idChinh.length) docTruocGhi([() => nguoiNhanLo(loai, ids), () => nhanTuChinh(loai, idChinh)]);
  const themTay = new Set<string>(), boSos = new Map<number, Set<number>>(), giaoNt = new Map<number, number>();
  for (const r of nguoiNhanLo(loai, ids)) {
    if (r.la === 2) { boSos.set(r.id, boTinCon(loai, r.id, r.u)); continue; }
    if (r.la === 4) { giaoNt.set(r.id, r.u); continue; }
    if (!ra.has(r.id)) ra.set(r.id, new Set());
    ra.get(r.id)!.add(r.u);
    if (r.la === 1) giu.add(`${r.id}:${r.u}`);
    if (r.la === 3) themTay.add(`${r.id}:${r.u}`);
    if (r.vc) veCon.add(`${r.id}:${r.u}`);
  }
  const tin: TinMoi[] = [];
  const tuChinh = nhanTuChinh(loai, idChinh);
  for (const o of ds) {
    const nhan = ra.get(o.id) ?? new Set<number>();
    for (const u of o.them ?? []) nhan.add(u);
    const rieng = new Set((o.rieng ?? []).filter((u): u is number => !!u));
    if (o.chi) for (const u of [...rieng]) if (nhan.has(u)) rieng.delete(u);   // N539 ㉑: người đang theo dõi vẫn mở thẳng việc
    for (const u of rieng) nhan.add(u);
    /* Người chỉ biết việc này qua việc chính: tin mở việc chính, không kèm nội dung kết quả. */
    const chinh = new Map([...(tuChinh.get(o.id) ?? [])].filter(([u]) => !nhan.has(u) && tuChinhNhan(o.suKien)));
    for (const u of chinh.keys()) nhan.add(u);
    /* N560 ③: xong Nhận thông tin chỉ báo người giao, và ai tự bấm Theo dõi (việc này hoặc việc chính). */
    const giaoXong = o.suKien === 'xong' ? giaoNt.get(o.id) : undefined;
    if (giaoXong !== undefined) {
      for (const u of [...nhan]) if (!themTay.has(`${o.id}:${u}`) && !chinh.get(u)?.luu) nhan.delete(u);
      if (giaoXong) nhan.add(giaoXong);
    }
    if (nhan.size) ra.set(o.id, nhan);
    nhan.delete(boi);
    for (const u of o.boQua ?? []) if (u) nhan.delete(u);
    for (const u of o.phuTrach ?? []) giu.add(`${o.id}:${u}`);
    for (const u of [...nhan]) if (!giu.has(`${o.id}:${u}`) && !o.traLoi?.includes(u) && (boSos.get(o.id)?.has(u) || (o.chi && !o.chi.has(u) && !themTay.has(`${o.id}:${u}`)))) nhan.delete(u);
    const [nhomPt, nhomTd] = NHOM_SU_KIEN[o.suKien];
    for (const uid of [...nhan]) {
      const pt = giu.has(`${o.id}:${uid}`) || !!o.traLoi?.includes(uid);
      const laRieng = !pt && rieng.has(uid);
      const nhom = pt ? nhomPt : laRieng && nhomPt !== 'bo' ? 'biet' : nhomTd;
      if (nhom === 'bo') { nhan.delete(uid); continue; }   // PR-TB2: trả về chỉ người ĐÃ nhận tin — nơi gọi (tin riêng) vẫn báo người đó
      const kin = veCon.has(`${o.id}:${uid}`) && loai !== 'van_hanh' ? kinVeCon(loadPrincipal(uid), loai, o.id) : null;
      /* N220: người nhận việc con ở trong hệ việc → vẫn đọc được chữ bình luận (`bl`); nội dung khác của việc chính thì không. */
      const quaChinh = chinh.get(uid)?.duong, cu = o.sua?.get(uid);
      tin.push({ nhom, userId: uid, kind: 'giao_viec', title: cu?.title ?? o.tieuNguoi?.get(uid) ?? `${o.nhan ?? NHAN_SU_KIEN[o.suKien]} · ${kin?.ten ?? tenTin(loai, o.tieuDe)}`, body: cu?.body ?? (quaChinh || (kin && !o.bl) ? o.than?.kin ?? null : o.than?.du ?? o.chiTiet?.slice(0, 160) ?? null),
        entityType: o.studentId ? 'student' : null, entityId: o.studentId ?? null, dedupKey: cu?.khoa ?? `gv:${loai}:${o.id}:${o.suKien}:${o.khoa}`, tay: o.tay, cuaBan: o.traLoi?.includes(uid),
        duong: o.duongNguoi?.get(uid) ?? quaChinh ?? (laRieng ? o.duongRieng : null) ?? o.duong ?? `${duongTinViec(loai, o.id, giu.has(`${o.id}:${uid}`), uid)}${o.bl ? `&bl=${o.bl}` : ''}` });
    }
  }
  notifyLo(tin);
  return ra;
}
/**
 * N539 ㉑: người liên quan của lệnh chuyển lớp: người ra quyết định, GVCN lớp cũ, mọi GV đang dạy lớp mới, cùng người giữ / người được thêm tay ở việc chính. `caLo`: gộp mọi HV của lần chuyển (việc chính).
 * Khoá = id lệnh gửi vào. Một câu; GV lớp đọc từ phân công đã nhớ.
 */
export function nguoiChuyenLop(lenhIds: readonly number[], caLo = false): Map<number, Set<number>> {
  const ra = new Map<number, Set<number>>();
  if (!lenhIds.length) return ra;
  const chinh = `t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa IN ${LO_LENH_SQL('j.value')}`;
  for (const r of db().prepare(`SELECT j.value AS k, l.nguoi_ra_lenh AS ra, l.lop_nguon_id AS cu, l.lop_dich_id AS moi, (SELECT json_group_array(u) FROM (SELECT t.assignee_user_id AS u FROM tasks t WHERE ${chinh} AND t.assignee_user_id IS NOT NULL
        UNION SELECT v.user_id FROM tasks t JOIN viec_theo_doi v ON v.loai = 'van_hanh' AND v.ref_id = t.id AND v.nguon = 'tay' WHERE ${chinh})) AS them
      FROM json_each(?) j JOIN lenh_chuyen_lop l ON l.id ${caLo ? `IN ${LO_LENH_SQL('j.value')}` : '= j.value'}`).all(JSON.stringify([...new Set(lenhIds)])) as { k: number; ra: number; cu: number; moi: number | null; them: string }[]) {
    const s = ra.get(r.k) ?? ra.set(r.k, new Set()).get(r.k)!;
    for (const u of [r.ra, gvcnCuaLop(r.cu), ...gvCuaLop([r.moi]), ...(JSON.parse(r.them) as number[])]) if (u) s.add(u);
  }
  return ra;
}
/**
 * Đợt 96 (N637), TRONG tx: người bấm `p` đổi các ô `muc` của việc → người phụ trách + người theo dõi (trừ người sửa) một tin, xem `tinDoi.ts`. Máy tự đổi (không có người) thì không báo.
 * `khoa` = id nhật ký của lần sửa · `tieuDe` = tên việc trước lần sửa.
 */
export function baoDoi(loai: LoaiTheoDoi, id: number, p: Pick<Principal, 'userId' | 'fullName'>, khoa: string | number, muc: readonly MucDoi[],
  o: Pick<TinTheoDoi, 'tieuDe' | 'studentId' | 'them' | 'phuTrach' | 'rieng'> & { boQua?: readonly (number | null)[] }): void {
  const that = mucThat(muc);
  if (!p.userId || !that.length) return;
  const goc = `gv:${loai}:${id}`, { go, sua } = gopTinDoi(goc, p.userId, that, o.studentId ?? null);
  baoTheoDoi(loai, id, p.userId, { ...o, suKien: 'doi', nhan: nhanDoi(p.fullName, that), than: thanDoi(that), khoa: `${p.userId}:${khoa}`, sua, boQua: [...(o.boQua ?? []), ...go] });
}
/** `baoDoi` của việc máy sinh (`v` đọc trước lần sửa): thêm người theo dõi mặc định, người phụ trách theo luật. `giu` = người đang giữ sau lần sửa, khi lần sửa là đổi người. */
export function baoDoiMay(v: Viec, p: Pick<Principal, 'userId' | 'fullName'>, khoa: string | number, muc: readonly MucDoi[], { giu = v.phuTrach, boQua, studentId = v.studentId }: { giu?: readonly number[]; boQua?: readonly (number | null)[]; studentId?: number | null } = {}): void {
  if (mucThat(muc).length) baoDoi(v.loai, v.id, p, khoa, muc, { tieuDe: v.tieuDe, studentId, them: [...v.phuTrach, ...giu, ...themMacDinh(v)], phuTrach: giu, boQua });
}
/** Câu đọc của `baoDoiMay` khai trước. */
export const docBaoDoi = (v: Viec, p: Pick<Principal, 'userId'>): (() => unknown)[] => [docTinDoi(`gv:${v.loai}:${v.id}`, p.userId), () => themMacDinh(v), ...docTheoDoiLo(v.loai, [v.id], false)];

const khungSua = (ms: number) => Math.floor(ms / 1_800_000);
/**
 * Chủ SP 09/12 trưa (PTA #2817): sửa việc ĐÃ XONG / bỏ hoàn thành → chuông người theo dõi + người giữ việc (trừ người sửa): "A đã sửa <mục> · <việc>".
 * Cùng người sửa cùng việc trong một khung 30 phút → MỘT chuông (khoá `gv:…:sua:{người}:{khung}` — `notifyLo` cập nhật chữ, đưa lên đầu, về chưa đọc).
 * ponytail: khung 30 phút theo đồng hồ (không trượt) — sửa lúc :29 rồi :31 thành hai chuông; đủ để không dội chuông khi sửa nhiều ô.
 */
const chuongSua = (v: Viec, khoa: string) => (db().prepare(`SELECT title FROM notifications WHERE dedup_key = ? ORDER BY id DESC LIMIT 1`).get(`gv:${v.loai}:${v.id}:sua:${khoa}`) as { title: string } | undefined)?.title;
const khoaSua = (p: Principal) => `${p.userId}:${khungSua(Date.now())}`;
/** Đợt 28b: câu đọc của `baoSuaXong` khai trước. */
export const docBaoSuaXong = (v: Viec, p: Principal): (() => unknown)[] => [() => chuongSua(v, khoaSua(p)), () => themMacDinh(v), ...docTheoDoiLo(v.loai, [v.id], false)];
/** Các mục đã ghi trong tin "A đã sửa …" của việc này. Tin gửi trước Đợt 39f mang tên cũ của việc. Không phải tin của việc → rỗng. */
export function mucDaSua(title: string | undefined, dau: string, loai: LoaiTheoDoi, tieuDe: string): string[] {
  const duoi = [tenTin(loai, tieuDe), tieuDe].map((x) => ` · ${x}`).find((x) => title?.endsWith(x));
  return duoi && title!.startsWith(dau) ? title!.slice(dau.length, -duoi.length).split(', ') : [];
}
export function baoSuaXong(v: Viec, p: Principal, muc: string): Set<number> {
  const khoa = khoaSua(p), dau = `${p.fullName ?? 'Ai đó'} đã `;
  /* S8 (PTA 09/12): chuông gộp GIỮ đủ việc đã làm trong khung — "A đã sửa kết quả, bỏ hoàn thành · việc" (trước: chữ mới đè chữ cũ). MỘT câu đọc. */
  const cu = chuongSua(v, khoa);
  const ds = mucDaSua(cu, dau, v.loai, v.tieuDe);
  if (!ds.includes(muc)) ds.push(muc);
  return baoTheoDoiLo(v.loai, [{ id: v.id, suKien: 'sua', nhan: `${dau}${ds.join(', ')}`, tieuDe: v.tieuDe, khoa,
    studentId: v.studentId, them: [...v.phuTrach, ...themMacDinh(v)], phuTrach: v.phuTrach }], p.userId).get(v.id) ?? new Set();
}
/** Câu đọc của `thuSuaXong`, để khai cho `docKhiMo`. */
export const docThuSuaXong = (v: Viec, p: Pick<Principal, 'userId'>, luc?: string) => () => db().prepare(`SELECT id, title, user_id FROM notifications WHERE dedup_key GLOB ?${luc ? ' AND read_at IS NULL' : ''}`)
  .all(`gv:${v.loai}:${v.id}:sua:${p.userId}:${luc ? khungSua(Date.parse(luc)) : '*'}`) as { id: number; title: string; user_id: number }[];
/** Agent PR-38c · Cần thiết 5 (PTA 16/12): Hoàn tác thao tác vừa báo bằng {@link baoSuaXong} → thu hồi `muc` khỏi chuông gộp của người đó (còn mục khác thì
 *  chỉ bỏ mục này, hết mục thì xoá chuông). Khoá theo chỉ mục `dedup_key` (GLOB tiền tố).
 *  N401 ⑪: có `luc` = chỉ khung của lượt lúc đó, chỉ tin CHƯA ĐỌC. Trả người có tin vừa rút. */
export function thuSuaXong(v: Viec, p: Pick<Principal, 'userId' | 'fullName'>, muc: string, luc?: string): number[] {
  const dau = `${p.fullName ?? 'Ai đó'} đã `, da: number[] = [];
  for (const r of docThuSuaXong(v, p, luc)()) {
    const co = mucDaSua(r.title, dau, v.loai, v.tieuDe);
    if (!co.length) continue;
    da.push(r.user_id);
    const ds = co.filter((x) => x !== muc);
    if (ds.length) db().prepare('UPDATE notifications SET title = ? WHERE id = ?').run(`${dau}${ds.join(', ')} · ${tenTin(v.loai, v.tieuDe)}`, r.id);
    else db().prepare('DELETE FROM notifications WHERE id = ?').run(r.id);
  }
  return da;
}
/** Việc đã xong (khung: dòng đã đóng; việc có nút Hoàn thành: đã bấm). */
export const daXong = (v: Viec): boolean => !v.mo || laXong(v);
/** Chủ SP 09/12 chiều: việc đang làm hoặc ĐÃ XONG (không phải đã bỏ) — Phụ trách · Hạn sửa như lúc đang làm ("bấm chỗ nào sửa chỗ đấy"). */
export const conSua = (v: Viec): boolean => v.mo || laXong(v) || v.row.trang_thai === 'xong';
/** N287: khoá dòng Công việc của việc khung — khoá theo lộ trình, lớp, môn hoặc người giữ, không suy từ (loại, id) như `khoaDongGiao`. Không thấy dòng → null. */
function khoaDongKhung(loai: LoaiTheoDoi, id: number, uid: number | null): string | null {
  const mot = (sql: string) => db().prepare(sql).get(id) as { x: string | number | null } | undefined;
  switch (loai) {
    case 'buoc_tiep': case 'thi_that': case 'ban_giao': case 'ban_giao_gv': return `${loai}:${id}`;
    case 'chot_lo_trinh': return `chotft:${id}`;
    case 'xep_lich_mt': return `moc:${id}`;
    case 'ban_giao_mon': { const r = mot(`SELECT lop_id || ':' || mon AS x FROM viec_ban_giao_mon WHERE id = ?`); return r ? `ban_giao_mon:${r.x}` : null; }
    case 'bo_sung_ho_so': return uid ? `bo-sung-ho-so:${uid}:${mot(`SELECT MAX(e.id), e.class_id AS x FROM enrollments e JOIN classes c ON c.id = e.class_id AND c.status = 'active' WHERE e.student_id = ? AND e.status = 'active'`)?.x ?? 0}` : null;
    default: return null;
  }
}
/** TB3 B2 (PTA rà 14/12): link tin — người PHỤ TRÁCH (`uid`) mở việc của mình (`?viec=`), người theo dõi / người vừa mất việc mở Đang theo dõi. */
export const duongTinViec = (loai: LoaiTheoDoi, id: number, phuTrach: boolean, uid: number | null = null): string => {
  const k = phuTrach ? khoaDongGiao(loai, id) ?? khoaDongKhung(loai, id, uid) : null;
  return k ? `/cong-viec?viec=${k}` : `/cong-viec?theo-doi=${loai}:${id}`;
};
/** Một tin riêng (người vừa nhận / mất việc) — không gửi chính người thao tác. */
const tinRieng = (uids: readonly number[], boi: number, v: Viec, title: string, khoa: string | number, nhom: NhomTin = 'biet') => {
  for (const uid of new Set(uids)) if (uid !== boi && conLam(uid)) {
    notify({ nhom, userId: uid, kind: 'giao_viec', title: `${title} · ${tenTin(v.loai, v.tieuDe)}`, entityType: v.studentId ? 'student' : null, entityId: v.studentId,
      dedupKey: `gv:${v.loai}:${v.id}:giao:${khoa}:${uid}`, duong: duongTinViec(v.loai, v.id, nhom === 'viec', uid) });   // 'viec' = "Việc về lại bạn" (người nhận)
  }
};

/** Rà Hoàn tác 25/11: dòng theo dõi vừa bị bỏ chụp vào `ghi_dao` (khoá theo việc + người) — Hoàn tác thêm lại đúng NGUỒN / người thêm cũ (`gvcn`, `head`…). */
const GD_BO_TD = (loai: string, uid: number) => ({ loai: 'bo_theo_doi', bang: `viec_theo_doi:${loai}:${uid}` });
type DongBo = { nguon: string; them_boi: number | null; luc: string; gd: number | null };
/**
 * Rà Hoàn tác 25/11 (+ PTA rà #2166 P1): với mỗi `uid`, dòng lịch sử theo dõi MỚI NHẤT của `uid` ở việc này là lần `boi` bỏ `uid`, trong `HOAN_TAC_PHUT`
 * phút → dòng theo dõi đã bỏ (để thêm lại y như cũ); không có trong Map = không phải Hoàn tác. Với `uid = boi = p`: điều kiện DUY NHẤT để người không có
 * quyền sửa theo dõi thêm lại chính mình; tự bỏ → tự thêm → Head bỏ thì dòng mới nhất là lần Head bỏ → không có.
 * Hai câu cho cả danh sách (lịch sử mới nhất từng người · bản chụp `ghi_dao`), không theo số người. Đợt 45: việc chính SOS (`sos`), việc theo khoá (`theoDoiViec.ts`) hỏi cùng hàm.
 */
export function vuaBo(loai: string, id: number, uids: readonly number[], boi: number): Map<number, DongBo> {
  const ra = new Map<number, DongBo>();
  const moc = new Date(Date.now() - HOAN_TAC_PHUT * 60_000).toISOString();
  const ls = (db().prepare(`SELECT CAST(j.value AS INTEGER) AS uid, l.moi, l.boi, l.luc FROM json_each(?) j JOIN viec_giao_lan l ON l.id = (SELECT MAX(x.id)
      FROM viec_giao_lan x WHERE x.loai = ? AND x.ref_id = ? AND x.truong = 'theo_doi' AND (x.cu = CAST(j.value AS TEXT) OR x.moi = CAST(j.value AS TEXT)))`)
    .all(JSON.stringify(uids), loai, id) as { uid: number; moi: string | null; boi: number | null; luc: string }[])
    .filter((l) => l.moi === null && l.boi === boi && l.luc >= moc);
  if (!ls.length) return ra;
  const bang = new Map(ls.map((l) => [GD_BO_TD(loai, l.uid).bang, l]));
  const gs = db().prepare(`SELECT id, bang, du_lieu, luc FROM ghi_dao WHERE loai = 'bo_theo_doi' AND doi_tuong_id = ? AND dao_luc IS NULL AND bang IN (${DS_JSON}) ORDER BY id DESC`)
    .all(id, JSON.stringify([...bang.keys()])) as { id: number; bang: string; du_lieu: string; luc: string }[];
  for (const l of ls) {
    const g = gs.find((x) => x.bang === GD_BO_TD(loai, l.uid).bang);
    /* Bản chụp phải của CHÍNH lần bỏ này (ghi ngay sau dòng lịch sử) — lần bỏ đi đường khác (không chụp) → thêm `tay` như trước. */
    const d = g && g.luc >= l.luc ? (JSON.parse(g.du_lieu) as { truoc: any[] }[])[0]?.truoc[0] : null;
    ra.set(l.uid, d ? { nguon: d.nguon, them_boi: d.them_boi ?? null, luc: d.luc, gd: g!.id } : { nguon: 'tay', them_boi: boi, luc: nowIso(), gd: null });
  }
  return ra;
}

/** Thêm người theo dõi (chọn nhiều) — người phụ trách, người giao, Head / Quản trị / CX; hoặc chính mình ngay sau khi tự bỏ (`vuaBo`). Người vừa bị bỏ → thêm lại đúng dòng cũ. */
export function themTheoDoi(p: Principal, loai: LoaiGiao, id: number, body: { userIds?: unknown }): KhoiGiaoViec | { ok: true } {
  const v = docViec(loai, id);
  const tho = (Array.isArray(body.userIds) ? body.userIds : [body.userIds]).slice(0, 20);
  const tuThemLai = !coTheSuaTheoDoi(p, v);
  if (!tuThemLai) requireDoc(p, v);   // rà #2792 P2: cổng đọc TRƯỚC khi ghi (tự thêm lại chính mình trong cửa sổ Hoàn tác giữ đường cũ)
  const chinhMinh = tho.length === 1 && Number(tho[0]) === p.userId;
  const traKhoi = () => { try { return xemGiaoViec(p, loai, id); } catch { return { ok: true as const }; } };
  /* PTA rà #2166: bấm Hoàn tác hai lần — đang theo dõi rồi thì coi như xong, không 403. */
  if (tuThemLai && chinhMinh && db().prepare('SELECT 1 FROM viec_theo_doi WHERE loai = ? AND ref_id = ? AND user_id = ?').get(loai, id, p.userId)) return traKhoi();
  const ds = tuThemLai ? (chinhMinh ? [p.userId] : []) : kiemNguoiNhanLo(tho);
  const bo = ds.length ? vuaBo(loai, id, ds, p.userId) : new Map<number, DongBo>();
  if (tuThemLai && !bo.has(p.userId)) throw forbidden('Chỉ người phụ trách, người giao, Head hoặc CX thêm được người theo dõi.');
  if (!ds.length) throw badRequest('Chọn người theo dõi.');
  tx(() => {
    ghiLamThay(p, v);
    if (v.mo) damBaoDong(loai, id);   // chủ SP 09/12 trưa: việc đã xong vẫn thêm theo dõi được — KHÔNG làm lại dòng khung (giữ người giao / lịch sử)
    /* Rà 25/11 (việc 4): MỘT câu thêm + MỘT câu lịch sử cho cả lô (trước: 2–3 câu mỗi người). Người vừa bỏ trong cửa sổ Hoàn tác về đúng nguồn cũ (`vuaBo`);
       còn lại `tay`. Người nhận đã kiểm ở trên (`kiemNguoiNhanLo`; tự thêm lại = chính mình có trong `bo`). */
    const luc = nowIso();
    /* N494 ②: Hoàn tác bỏ người MẶC ĐỊNH (bản bỏ không chụp dòng nào) chỉ ghi lịch sử "thêm" — không sinh dòng, Đang theo dõi không thêm việc. */
    const chiLs = [...bo].some(([, x]) => x.gd === null) ? new Set(macDinhCua(v, undefined, true).map((x) => x.u).filter((u) => bo.get(u)?.gd === null)) : new Set<number>();
    const dong = ds.filter((u) => !chiLs.has(u)).map((uid) => { const cu = bo.get(uid); return cu ? [uid, cu.nguon, cu.them_boi, cu.luc] : [uid, 'tay', p.userId, luc]; });
    const moi = (db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc)
        SELECT ?1, ?2, json_extract(j.value, '$[0]'), json_extract(j.value, '$[1]'), json_extract(j.value, '$[2]'), json_extract(j.value, '$[3]') FROM json_each(?3) j WHERE true
        ${LEN_TAY_SQL()} RETURNING user_id`).all(loai, id, JSON.stringify(dong)) as { user_id: number }[])
      .map((r) => r.user_id).concat([...chiLs]);
    if (moi.length) db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT ?1, ?2, 'theo_doi', NULL, CAST(j.value AS TEXT), ?3, ?4 FROM json_each(?5) j`)
      .run(loai, id, p.userId, luc, JSON.stringify(moi));
    hetBoTuyen(loai, id, ds);
    const gds = [...bo.values()].map((x) => x.gd).filter((x): x is number => x != null);
    if (gds.length) db().prepare(`UPDATE ghi_dao SET dao_luc = ?, dao_boi = ? WHERE dao_luc IS NULL AND id IN (${DS_JSON})`).run(nowIso(), p.userId, JSON.stringify(gds));
  });
  if (!tuThemLai) return xemGiaoViec(p, loai, id);
  /* Tự thêm lại mà quyền xem việc không đi theo việc theo dõi → không trả khối (như `boTheoDoi`), không báo lỗi sau khi đã lưu. */
  return traKhoi();
}

/** TRONG tx: xoá dòng theo dõi của `uid` + lịch sử + bản chụp để Hoàn tác thêm lại đúng nguồn. Không có dòng → false. */
function boDongTheoDoi(loai: LoaiTheoDoi, id: number, uid: number, boi: number): boolean {
  const g = new GhiDao(db());
  g.xoa('viec_theo_doi', 'loai = ? AND ref_id = ? AND user_id = ?', loai, id, uid);
  if (!db().prepare('DELETE FROM viec_theo_doi WHERE loai = ? AND ref_id = ? AND user_id = ?').run(loai, id, uid).changes) return false;
  ghiLan(loai, id, 'theo_doi', uid, null, boi);
  luuGhiDao(db(), { ...GD_BO_TD(loai, uid), id, nguoi: boi, ghi: g });
  return true;
}
/**
 * N499: ai cũng TỰ bỏ theo dõi được ở việc Vận hành, kể cả người mặc định của việc chính tuyến (`macDinh`: không dòng → chỉ lịch sử); `them` = Hoàn tác lần chính mình
 * vừa bỏ (`vuaBo`). Bỏ / thêm người khác đi đường sửa việc, quyền như cũ (`editMgmtTask`).
 */
export function tuTheoDoiVh(uid: number, id: number, them: boolean, macDinh: () => boolean): boolean {
  if (!them) return tx(() => {
    if (boDongTheoDoi('van_hanh', id, uid, uid)) return true;
    if (!macDinh()) return false;   // không theo dõi việc này: không có gì để bỏ
    ghiLan('van_hanh', id, 'theo_doi', uid, null, uid);
    return true;
  });
  if (db().prepare(`SELECT 1 FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ? AND user_id = ?`).get(id, uid)) return true;   // bấm Hoàn tác hai lần
  const cu = vuaBo('van_hanh', id, [uid], uid).get(uid);
  if (!cu) throw forbidden('Chỉ người phụ trách, người giao, Head hoặc CX thêm được người theo dõi.');
  tx(() => {
    if (cu.gd !== null || !macDinh()) db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('van_hanh', ?, ?, ?, ?, ?)`).run(id, uid, cu.nguon, cu.them_boi, cu.luc);
    ghiLan('van_hanh', id, 'theo_doi', null, uid, uid);
    if (cu.gd !== null) db().prepare('UPDATE ghi_dao SET dao_luc = ?, dao_boi = ? WHERE id = ?').run(nowIso(), uid, cu.gd);
  });
  return true;
}
/** Bỏ một người theo dõi — tự bỏ (ai cũng được), người khác: như thêm. */
export function boTheoDoi(p: Principal, loai: LoaiGiao, id: number, uid: number): KhoiGiaoViec | { ok: true } {
  const v = docViec(loai, id);
  if (uid !== p.userId) requireDoc(p, v);   // rà #2792 P2: cổng đọc TRƯỚC khi ghi (tự bỏ theo dõi chính mình giữ đường cũ)
  if (uid !== p.userId && !coTheSuaTheoDoi(p, v)) throw forbidden('Chỉ người phụ trách, người giao, Head hoặc CX bỏ được người theo dõi khác.');
  tx(() => {
    ghiLamThay(p, v);
    if (boDongTheoDoi(loai, id, uid, p.userId) || !macDinhCua(v, undefined, true).some((x) => x.u === uid)) return;
    if (v.mo) damBaoDong(loai, id);   // N494 ②: việc khung chưa có dòng — lịch sử "bỏ" phải theo dòng của đợt này (giao sau đó không dọn mất)
    ghiLan(loai, id, 'theo_doi', uid, null, p.userId);   // PTA 28/11 (a): bỏ người theo dõi MẶC ĐỊNH (không dòng) — lịch sử "bỏ" là điều kiện ẩn
  });
  /* Tự bỏ theo dõi mà không còn quyền xem việc → không trả khối (tránh 403 ngay sau thao tác thành công). */
  try { return xemGiaoViec(p, loai, id); } catch { return { ok: true }; }
}

// ---------------------------------------------------------------- đổi người phụ trách · về mặc định · Hoàn tác

/**
 * `userId` = người nhận · null = về mặc định (theo luật). `phuTrachCu` BẮT BUỘC = người được giao đang thấy (null = theo luật) — khác → 409; ghi có điều kiện
 * (`phu_trach_id IS cũ` + việc còn mở) → hai người đổi cùng lúc: người sau 409. Giao cho chính người theo luật (một người) = về mặc định.
 */
export function doiPhuTrach(p: Principal, loai: LoaiGiao, id: number, body: { userId?: unknown; phuTrachCu?: unknown }): KhoiGiaoViec & { hoanTac: number | null } {
  if (!('phuTrachCu' in body)) throw badRequest('Thiếu người phụ trách đang xem — mở lại việc rồi đổi.');
  const v = docViec(loai, id);
  requireDoc(p, v);   // rà #2792 P2: cổng đọc TRƯỚC khi ghi
  if (!conSua(v)) throw badRequest('Việc đã bỏ — khôi phục việc trước khi đổi người phụ trách.');
  if (!coTheDoiNguoi(p, v)) throw forbidden(lyDoChan(p, v.branchId, laKetQuaHop(v) ? 'Chỉ GĐCN, Head hoặc Quản trị của chi nhánh đổi được người ghi kết quả meeting.'
    : 'Chỉ người đang phụ trách, Head, Quản trị hoặc CX của chi nhánh đổi được người phụ trách.'));
  const CHAM = 'Người phụ trách vừa được người khác đổi — mở lại việc để xem.';
  if ((body.phuTrachCu == null || body.phuTrachCu === '' ? null : Number(body.phuTrachCu)) !== v.pt) throw conflict(CHAM);
  const nhan = body.userId == null || body.userId === '' ? null : kiemNguoiNhanLo([body.userId])[0];
  const moi = nhan !== null && v.macDinh.length === 1 && v.macDinh[0] === nhan ? null : nhan;
  if (moi === v.pt && (v.row.phu_trach_id ?? null) === moi) return { ...xemGiaoViec(p, loai, id), hoanTac: null };
  const bang = BANG[loai];
  const ghiDaoId = tx(() => {
    ghiLamThay(p, v);
    if (v.mo) damBaoDong(loai, id);   // chủ SP 09/12 chiều: việc đã xong đổi người tại chỗ — KHÔNG làm lại dòng khung (giữ người đã làm, lịch sử)
    const g = new GhiDao(db());
    g.sua(bang, 'id = ?', id);
    g.theoDoi('viec_theo_doi', 'loai = ? AND ref_id = ?', [loai, id], () => {
      /* Rà #2280 vòng 3: đổi người → bỏ dấu "người đã làm" của người trước (Hoàn tác ngắn không theo người cũ). */
      if (!db().prepare(`UPDATE ${bang} SET phu_trach_id = ?, giao_boi = ?, giao_luc = ?${v.mo && laKhung(loai) && loai !== 'ban_giao_gv' ? ', lam_boi = NULL, lam_truong = NULL' : ''} WHERE id = ? AND phu_trach_id IS ?${v.mo ? ` AND ${MO[loai]}` : ''}`)
        .run(moi, moi === null ? null : p.userId, moi === null ? null : nowIso(), id, v.row.phu_trach_id ?? null).changes) throw conflict(CHAM);
      if (moi !== null) {
        /* Người phụ trách trước (một người) theo dõi tiếp: theo luật → nguồn theo vai (đổi TVV / GVCN thì chuyển theo), người được giao trước → `tay`.
           Chạy TRƯỚC dòng người giao: người theo luật tự giao đi giữ đúng nguồn của vai. */
        if (v.phuTrach.length === 1 && v.phuTrach[0] !== moi) themTheoDoiDong(loai, id, v.phuTrach, v.pt ? 'tay' : nguonLuat(v, v.phuTrach[0]), p.userId, v.branchId);
        themTheoDoiDong(loai, id, [p.userId], 'tay', p.userId, v.branchId);   // người giao tự vào
      }
    });
    /* N287 ④: người nhận theo dõi việc chính — cùng bản ghi đảo, Hoàn tác gỡ theo. */
    if (nhan !== null) for (const c of chinhCuaViec(v)) g.theoDoi('viec_theo_doi', 'loai = ? AND ref_id = ?', [c.loai, c.id],
      () => g.theoDoi('viec_giao_lan', 'loai = ? AND ref_id = ?', [c.loai, c.id], () => themTheoDoiChinh([c], nhan, p.userId)));
    /* Người phụ trách mới nếu đang theo dõi thì GIỮ dòng (xoá thì Hoàn tác không trả lại được) — tab Đang theo dõi bỏ việc của chính mình. */
    const gid = luuGhiDao(db(), { loai: LOAI_GHI_DAO, bang, id, nguoi: p.userId, ghi: g });
    ghiLan(loai, id, 'phu_trach', v.pt, moi, p.userId);
    const aid = writeAudit({ actorUserId: p.userId, action: moi === null ? 'giao_viec.mac_dinh' : 'giao_viec.giao', entityType: bang, entityId: id,
      entityLabel: v.tieuDe, before: { phuTrach: v.pt }, after: { phuTrach: moi } });
    const tenMoi = moi === null ? 'theo luật' : tenNguoi(moi), nhanMoi = moi === null ? v.macDinh : [];
    /* (10) người vừa NHẬN (theo luật khi về mặc định) và người vừa MẤT việc — mỗi người một tin, không trùng tin theo dõi, không gửi chính người làm. Việc đã xong: không còn việc để giao, mọi người nhận tin báo đổi. */
    const daBao = v.mo ? baoTheoDoi(loai, id, p.userId, { suKien: 'giao', tay: moi !== null, tieuDe: v.tieuDe, chiTiet: `Phụ trách: ${tenMoi}`, khoa: aid, studentId: v.studentId }) : new Set<number>();
    const matViec = v.phuTrach.filter((u) => u !== moi && !nhanMoi.includes(u));
    if (v.mo) {
      tinRieng(nhanMoi, p.userId, v, 'Việc về lại bạn', aid, 'viec');
      tinRieng(matViec, p.userId, v, `Việc chuyển sang ${tenMoi}`, aid);
    }
    baoDoiMay(v, p, aid, [mucDoiNguoi(v, v.pt, moi, tenMoi)], { giu: nhanMoi, boQua: v.mo ? [...daBao, ...nhanMoi, ...matViec] : [] });   // N637: người theo dõi
    baoHeadChotHo(p, v, loai, id, moi);
    return gid;
  });
  return { ...xemGiaoViec(p, loai, id), hoanTac: ghiDaoId };
}

/**
 * N295 ⑯ (Đợt 3): Chốt lộ trình giao cho người KHÔNG chốt được → Head chi nhánh lớp (người sẽ chốt) nhận MỘT tin; giao lại cho người chốt được / về mặc định /
 * Hoàn tác → gỡ tin chưa đọc. Head tự giao thì không báo chính mình. Một câu đọc quyền người mới + một câu ghi / xoá tin.
 */
function baoHeadChotHo(p: Principal, v: ReturnType<typeof docViec>, loai: LoaiGiao, id: number, pt: number | null): void {
  if (loai !== 'chot_lo_trinh') return;
  const head = headCua(v.branchId);
  if (!head) return;
  const khoa = `chot-ho:${id}`;
  if (pt !== null && pt !== head && !coTheChotLoTrinh(loadPrincipal(pt), id)) {
    if (head !== p.userId) notify({ nhom: 'viec', userId: head, kind: 'giao_viec', title: `Bạn sẽ chốt: ${tenTin(v.loai, v.tieuDe)}`, entityType: 'class', entityId: id, dedupKey: khoa, duong: '/cong-viec' });
  } else db().prepare('DELETE FROM notifications WHERE user_id = ? AND dedup_key = ? AND read_at IS NULL').run(head, khoa);
}

/** Ô người phụ trách của tin báo sửa; về theo luật (`moi` null) thì ghi tên người theo luật. */
const mucDoiNguoi = (v: Viec, cu: number | null, moi: number | null, ten = ''): MucDoi => mucDoi('nguoi', cu == null ? null : String(cu), moi == null ? null : String(moi), [null, moi != null ? ten || tenNguoi(moi) : v.macDinh.map(tenNguoi).join(', ') || null]);
const tenNguoi = (id: number): string => (db().prepare('SELECT full_name FROM users WHERE id = ?').get(id) as any)?.full_name ?? '';
/**
 * N401 ⑪: gỡ tin CHƯA ĐỌC của đúng lượt đổi người `g` (khoá mang id nhật ký của lượt). Trả người vừa được gỡ — họ chưa biết lượt đó
 * nên không cần tin nào nữa. Mỗi lượt ghi một bản đảo + một dòng nhật ký, nên lượt thứ n từ cuối của bên này là lượt thứ n từ cuối của bên kia. Gọi TRƯỚC khi ghi nhật ký hoàn tác.
 */
function goTinLuot(v: Viec, g: BanGhiDao): Set<number> {
  const nk = (db().prepare(`SELECT id FROM audit_logs WHERE entity_type = ? AND action IN ('giao_viec.giao', 'giao_viec.mac_dinh') AND entity_id = ? ORDER BY id DESC
      LIMIT 1 OFFSET (SELECT COUNT(*) FROM ghi_dao WHERE loai = ? AND bang = ? AND doi_tuong_id = ? AND id > ?)`).get(g.bang, v.id, g.loai, g.bang, v.id, g.id) as { id: number } | undefined)?.id, goc = `gv:${v.loai}:${v.id}:`;
  const da = nk ? (db().prepare(`DELETE FROM notifications WHERE (dedup_key IN (?1, ?2) OR (dedup_key > ?1 || ':' AND dedup_key < ?1 || ';')) AND read_at IS NULL RETURNING user_id`).all(`${goc}giao:${nk}`, `${goc}doi:${g.nguoi}:${nk}`) as { user_id: number }[]).map((r) => r.user_id) : [];
  return new Set(da);
}

/** Hoàn tác lần đổi người gần nhất (người đã đổi, hoặc người đổi được) — 409 khi sau đó đã có thay đổi. */
export function hoanTacGiao(p: Principal, loai: LoaiGiao, id: number): KhoiGiaoViec | { ok: true } {
  const v = docViec(loai, id);
  requireDoc(p, v);   // rà #2792 P2: cổng đọc TRƯỚC khi ghi
  const g = timGhiDao(db(), LOAI_GHI_DAO, BANG[loai], id);
  if (!g) throw conflict('Không có lần đổi người phụ trách nào để hoàn tác.');
  const duoc = coTheDoiNguoi(p, v) || laNguoiGiao(p, { giao_boi: g.nguoi });
  /* Đợt 71f: người bấm từng giao việc này, người nhận đã giao tiếp → nói đúng ai giao cho ai. */
  if (!duoc && g.nguoi && db().prepare('SELECT 1 FROM ghi_dao WHERE loai = ? AND bang = ? AND doi_tuong_id = ? AND nguoi = ? LIMIT 1').get(LOAI_GHI_DAO, BANG[loai], id, p.userId)) {
    throw loi(409, '{a} đã giao tiếp cho {b}, không hoàn tác được.', { a: tenNguoi(g.nguoi), b: v.pt === null ? 'người phụ trách theo luật' : tenNguoi(v.pt) });
  }
  if (!duoc) throw forbidden('Chỉ người đã đổi, Head, Quản trị hoặc CX hoàn tác được.');
  tx(() => {
    ghiLamThay(p, v);
    daoLai(db(), g, p.userId);
    const sau = docViec(loai, id), chuaBiet = goTinLuot(v, g);
    baoHeadChotHo(p, sau, loai, id, sau.pt);
    ghiLan(loai, id, 'phu_trach', v.pt, sau.pt, p.userId);
    const aid = writeAudit({ actorUserId: p.userId, action: 'giao_viec.hoan_tac', entityType: BANG[loai], entityId: id, entityLabel: v.tieuDe,
      before: { phuTrach: v.pt }, after: { phuTrach: sau.pt } });
    /* (10) người vừa mất việc (bị hoàn tác) + người nhận lại — trừ người chưa đọc tin của lượt vừa hoàn tác. */
    tinRieng(sau.phuTrach.filter((u) => !v.phuTrach.includes(u) && !chuaBiet.has(u)), p.userId, v, 'Việc về lại bạn', aid, 'viec');
    tinRieng(v.phuTrach.filter((u) => !sau.phuTrach.includes(u) && !chuaBiet.has(u)), p.userId, v, 'Đã hoàn tác giao việc', aid);
  });
  /* AU-2111 R1: đã đảo xong mà người làm không còn quyền xem khối → không trả 403 ngay sau thao tác thành công (như `boTheoDoi`). */
  try { return xemGiaoViec(p, loai, id); } catch { return { ok: true }; }
}

/** PR-84 (N291 B1) câu SQL: người phụ trách việc Trao đổi với PH `v` là TVV của HV, còn vai TVV (ở chi nhánh nào cũng được) — làm nốt việc khi HV sang chi nhánh khác. */
const TVV_LAM_NOT = (loai: LoaiTheoDoi) => (loai !== 'bao_ph' ? '0' : `EXISTS (SELECT 1 FROM students st_ JOIN user_roles ur_ ON ur_.user_id = st_.consultant_user_id JOIN roles r_ ON r_.id = ur_.role_id
  JOIN users u_ ON u_.id = ur_.user_id WHERE st_.id = v.student_id AND st_.consultant_user_id = v.phu_trach_id AND r_.key = 'consultant' AND ur_.status = 'active' AND u_.status = 'active' AND u_.deleted_at IS NULL)`);
/** `giao`: ai giao, lúc nào (Đợt 63d: Khôi phục trả lại đúng như trước). `moi`: Head vừa nhận việc (Đợt 76b); không có = việc chưa có người. */
export type ViecRoi = { loai: LoaiGiao | 'van_hanh'; id: number; pt: number; giao?: [number | null, string | null]; moi?: number; /** Đợt 77e: việc đi theo người nhận HV này. */ sid?: number };
/** Đợt 76b (N581 câu 5): Head nhận việc của người nghỉ `tru` ở chi nhánh `cn`, mỗi chi nhánh tra một lần. Chi nhánh không có Head (chỉ lùi được về Quản trị) → null, nơi gọi giữ luật cũ. */
export function headNhanViec(tru: number): (cn: number | null) => number | null {
  const nhoCn = new Map<number | null, number | null>();
  return (cn) => {
    if (!nhoCn.has(cn)) { const h = headCua(cn); nhoCn.set(cn, h && h !== tru && coVai(h, 'manager', cn) ? h : null); }
    return nhoCn.get(cn)!;
  };
}
/**
 * (2) Người được giao hết hiệu lực (N287: khoá / xoá tài khoản, không còn vai nào; hoặc em sang CHI NHÁNH mà người đó không có vai): đặt lại NULL (việc về người theo luật) + lịch sử.
 * Họp vi phạm (N282) đang "Đã bỏ" cũng xét khi em đổi chi nhánh (mở lại được).
 * `mayDat` (HV đổi TVV): chỉ việc Trao đổi với PH máy đặt tên TVV cũ làm nốt (N291 B1) — người được giao tay giữ việc.
 * `nhan` (Đợt 77e, N585 ý 10): người được chọn nhận việc, khi còn vai ở chi nhánh của việc.
 * `veHead` (Đợt 76b, N581 câu 5; chỉ cùng `userId`): không ai được chọn nhận thì việc về Head chi nhánh của việc, không có Head thì NULL như thường. Việc Trao đổi với PH không vào đây: TVV của HV, Lead TVV rồi mới Head (`veLeadBaoPh`).
 * Gọi TRONG tx của nơi đổi: `setRoles`, xoá tài khoản (`userId`), chuyển lớp (`studentIds`). Hai câu mỗi bảng, chỉ khi có đổi.
 */
export function donGiaoHetHieuLuc(o: { userId?: number; studentIds?: readonly number[]; mayDat?: boolean; /** N295 ⑰: nơi gọi nhận các việc vừa rời người để báo. */ roi?: ViecRoi[]; veHead?: boolean; nhan?: number | null }, boi: number | null): number {
  /* MỘT câu đọc (UNION ALL bốn bảng, mỗi vế đi chỉ mục `phu_trach_id` một phần); ghi chỉ khi có dòng. */
  /* LPB-0: việc của lớp (Nhận thông tin) không theo em — chỉ vào khi xét theo người. */
  const loaiXet = LOAI_GIAO.filter((loai) => (o.mayDat ? loai === 'bao_ph' : o.userId || SID_VIEC[loai]('v') !== 'NULL'));   // LPB-1: việc của lớp (khung) cũng chỉ xét theo người
  const ve = loaiXet.map((loai) => {
    const sid = SID_VIEC[loai]('v');
    const pt = 'v.phu_trach_id', hd = `(${HD_VIEC(loai, pt, CN_VIEC(loai, 'v'))} OR ${TVV_LAM_NOT(loai)})`;
    /* `userId`: người được giao tay giữ việc tới khi hết mọi vai (N287); TVV cũ máy đặt tên thì phải còn vai TVV (N291 B1). */
    const con = !o.userId ? hd : loai === 'bao_ph' ? `(${CON_LAM(pt)} AND (v.giao_boi IS NOT NULL OR ${hd}))` : CON_LAM(pt);
    return `SELECT '${loai}' AS loai, v.id AS id, v.phu_trach_id AS pt, v.giao_boi AS gb, v.giao_luc AS gl${o.veHead ? `, ${CN_VIEC(loai, 'v')} AS cn` : ''} FROM ${BANG[loai]} v WHERE ${loai === 'meeting' && !o.userId ? `(v.${MO.meeting} OR (v.xu_ly_id IS NOT NULL AND v.trang_thai = 'bo'))` : `v.${MO[loai]}`} AND v.phu_trach_id IS NOT NULL
        AND ${o.userId ? 'v.phu_trach_id = ?' : `${sid} IN (${DS_JSON})`}${o.mayDat ? ' AND v.giao_boi IS NULL' : ''} AND NOT ${con}`;
  });
  const rows = db().prepare(ve.join(' UNION ALL ')).all(...loaiXet.map(() => o.userId ?? JSON.stringify(o.studentIds ?? []))) as { loai: LoaiGiao; id: number; pt: number; gb: number | null; gl: string | null; cn?: number | null; moi?: number | null }[];
  const ve1 = o.veHead && o.userId ? headNhanViec(o.userId) : null, luc = nowIso();
  const nhanO = o.nhan && o.userId ? new Set((db().prepare(`SELECT ur.branch_id AS cn FROM user_roles ur JOIN users u ON u.id = ur.user_id WHERE u.id = ? AND u.status = 'active' AND u.deleted_at IS NULL AND ur.status = 'active'`).all(o.nhan) as { cn: number | null }[]).map((r) => r.cn)) : null;
  const head = nhanO ? (cn: number | null) => (nhanO.has(null) || nhanO.has(cn) || (cn === null && nhanO.size > 0) ? o.nhan! : ve1?.(cn) ?? null) : ve1;
  if (head) for (const r of rows) if (r.loai !== 'bao_ph') r.moi = head(r.cn ?? null);
  for (const loai of LOAI_GIAO) {
    const ds = rows.filter((r) => r.loai === loai);
    if (!ds.length) continue;
    db().prepare(`UPDATE ${BANG[loai]} SET phu_trach_id = j.value ->> 1, giao_boi = CASE WHEN j.value ->> 1 IS NOT NULL THEN ?2 END, giao_luc = CASE WHEN j.value ->> 1 IS NOT NULL THEN ?3 END FROM json_each(?1) j WHERE ${BANG[loai]}.id = j.value ->> 0`)
      .run(JSON.stringify(ds.map((r) => [r.id, r.moi ?? null])), boi, luc);
    ghiLanNguoi(loai, ds.map((r) => [r.id, r.pt, r.moi ?? null]), boi);
  }
  o.roi?.push(...rows.map(({ loai, id, pt, gb, gl, moi }) => ({ loai, id, pt, giao: [gb, gl] as [number | null, string | null], ...(moi ? { moi } : {}) })));
  if (o.userId) capNhatNguoiNhanTraLai({ userId: o.userId }, boi);   // TL-1: người nhận theo luật hết vai → người kế (đổi chi nhánh em: `theoGvcnHienTai` làm)
  if (o.userId) nhanTinHetHieuLuc(o.userId);   // LPB-0 (rà PTA #2266 P1-3): người chốt việc Nhận thông tin hết vai → chốt lại theo N74 (một nguồn cho mọi nơi đọc)
  if (o.userId) adminHetVai(o.userId, boi);   // N569: việc Admin của Chuyển lớp, Đổi GV
  if (o.userId) xetLaiHen(boi);   // N543: hẹn chưa tới tuần: việc, tin sang người đang phụ trách
  if (o.userId) banGiaoGvHetVai(o.userId, boi);   // Tuyến quá hạn PR-B: người viết Bàn giao đổi GV hết vai → người viết theo luật lúc này
  return rows.length + (o.userId ? vanHanhHetHieuLuc(o.userId, boi, o.roi, head) : 0);
}

/**
 * Tuyến quá hạn PR-B (spec 5.2 "người giữ hết vai → về người theo luật"): Bàn giao đổi GV chốt người viết MỘT lần lúc tạo (`nguoiVietBanGiao`) — người đó hết vai ở chi nhánh
 * lớp → người viết theo luật lúc này: GVCN lớp còn vai (khác GV cũ) → không ai (QL chi nhánh điền, như việc không người viết). Đổi người ghi lịch sử việc (như đổi người giữ).
 */
function banGiaoGvHetVai(userId: number, boi: number | null): number {
  const cn = '(SELECT c_.branch_id FROM classes c_ WHERE c_.id = ban_giao_gv.class_id)';
  const ds = db().prepare(`UPDATE ban_giao_gv SET nguoi_lam = (SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = ban_giao_gv.class_id AND ta.is_core = 1 AND ta.status = 'active'
        AND ta.user_id != ban_giao_gv.nguoi_cu AND ta.user_id != ?1 AND ${HOAT_DONG_O('ta.user_id', cn)} ORDER BY ta.id DESC LIMIT 1)
      WHERE trang_thai = 'mo' AND nguoi_lam = ?1 AND NOT ${HOAT_DONG_O('?1', cn)} RETURNING id, nguoi_lam`).all(userId) as { id: number; nguoi_lam: number | null }[];
  for (const r of ds) ghiLan('ban_giao_gv', r.id, 'phu_trach', userId, r.nguoi_lam, boi);   // rà #2505 (10): hiện như đổi người giữ
  return ds.length;
}

/**
 * VH-1 (N59, 9): việc Vận hành còn mở giao cho `userId` mà người đó hết hiệu lực (N287: khoá / xoá tài khoản, không còn vai nào) → không người phụ trách
 * (Head thấy "Chưa giao"), hoặc `head` của chi nhánh việc (Đợt 76b) + lịch sử `task_history`. Một câu đọc (chỉ mục `idx_task_assignee`), hai câu ghi cho cả lô, chỉ khi có dòng.
 */
function vanHanhHetHieuLuc(userId: number, boi: number | null, roi?: ViecRoi[], head: ((cn: number | null) => number | null) | null = null): number {
  const ds = db().prepare(`SELECT t.id, COALESCE(t.branch_id, (SELECT c.branch_id FROM classes c WHERE c.id = t.class_id)) AS cn FROM tasks t WHERE t.assignee_user_id = ? AND t.progress NOT IN ('done','stopped')   -- N203 #3: cả việc Giao GV theo lớp (teacher_task)
      AND NOT ${CON_LAM('t.assignee_user_id')}`).all(userId) as { id: number; cn: number | null }[];
  if (!ds.length) return 0;
  const luc = nowIso(), cap = ds.map((r) => ({ id: r.id, moi: head?.(r.cn) ?? null })), J = JSON.stringify(cap.map((r) => [r.id, r.moi]));
  db().prepare('UPDATE tasks SET assignee_user_id = j.value ->> 1, updated_at = ?2 FROM json_each(?1) j WHERE tasks.id = j.value ->> 0 AND assignee_user_id = ?3').run(J, luc, userId);
  db().prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, actor_user_id, created_at, reason) SELECT j.value ->> 0, 'assignee_user_id', ?2, CAST(j.value ->> 1 AS TEXT), ?3, ?4, ?5 FROM json_each(?1) j`)
    .run(J, String(userId), boi, luc, 'Người phụ trách không còn tài khoản hoặc không còn vai nào');
  roi?.push(...cap.map((r) => ({ loai: 'van_hanh' as const, id: r.id, pt: userId, ...(r.moi ? { moi: r.moi } : {}) })));
  return ds.length;
}
/**
 * Đợt 63d ④ (N69 ②): trả các việc giao tay vừa rời người (`donGiaoHetHieuLuc.roi`) về lại người đó — chỉ khi việc còn mở, chưa ai nhận (hoặc còn ở người vừa nhận `r.moi`) và chưa ai sửa sau mốc `sau`. Mỗi loại hai câu; trả các việc đã về.
 */
export function traLaiViecGiao(tat: readonly ViecRoi[], sau: string, boi: number): ViecRoi[] {
  const ra: ViecRoi[] = [], conn = db(), luc = nowIso();
  for (const loai of new Set(tat.map((r) => r.loai))) {
    const ds = tat.filter((r) => r.loai === loai), J = JSON.stringify(ds.map((r) => [r.id, r.pt, r.moi ?? null, r.giao?.[0] ?? null, r.giao?.[1] ?? null]));
    const xong = new Set((loai === 'van_hanh'
      ? conn.prepare(`UPDATE tasks SET assignee_user_id = j.value ->> 1, updated_at = ?2 FROM json_each(?1) j WHERE tasks.id = j.value ->> 0 AND assignee_user_id IS j.value ->> 2 AND updated_at <= ?3 AND progress NOT IN ('done','stopped') RETURNING tasks.id AS id`).all(J, luc, sau)
      : conn.prepare(`UPDATE ${BANG[loai]} AS v SET phu_trach_id = j.value ->> 1, giao_boi = j.value ->> 3, giao_luc = j.value ->> 4 FROM json_each(?1) j WHERE v.id = j.value ->> 0 AND v.phu_trach_id IS j.value ->> 2 AND v.${MO[loai]}
          AND NOT EXISTS (SELECT 1 FROM viec_giao_lan l WHERE l.loai = ?2 AND l.ref_id = v.id AND l.luc > ?3) RETURNING id`).all(J, loai, sau) as { id: number }[]).map((r: any) => r.id as number));
    const ve = ds.filter((r) => xong.has(r.id));
    if (!ve.length) continue;
    if (loai !== 'van_hanh') ghiLanNguoi(loai, ve.map((r) => [r.id, r.moi ?? null, r.pt]), boi);
    else conn.prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, actor_user_id, created_at, reason) SELECT value ->> 0, 'assignee_user_id', CAST(value ->> 1 AS TEXT), CAST(value ->> 2 AS TEXT), ?2, ?3, 'Khôi phục / Hoàn tác' FROM json_each(?1)`)
      .run(JSON.stringify(ve.map((r) => [r.id, r.moi ?? null, r.pt])), boi, luc);
    ra.push(...ve);
  }
  return ra;
}
/**
 * Đợt 77e (N585 ý 10), TRONG tx, trước khi đổi TVV của HV: việc giao tay `cu` đang giữ của từng HV sang người nhận HV đó. Trao đổi với PH thì bỏ tên, TVV mới giữ theo luật. `cap`: [HV, người nhận].
 */
export function viecTheoNguoiNhanHv(cu: number, cap: readonly (readonly [number, number])[], boi: number): ViecRoi[] {
  const loaiXet = LOAI_GIAO.filter((loai) => SID_VIEC[loai]('v') !== 'NULL'), moi = new Map(cap), luc = nowIso(), conn = db();
  const rows = conn.prepare(loaiXet.map((loai) => `SELECT '${loai}' AS loai, v.id, ${SID_VIEC[loai]('v')} AS sid, v.giao_boi AS gb, v.giao_luc AS gl FROM ${BANG[loai]} v WHERE v.phu_trach_id = ?1 AND v.${MO[loai]}`).join(' UNION ALL '))
    .all(cu) as { loai: LoaiGiao; id: number; sid: number; gb: number | null; gl: string | null }[];
  const ds: ViecRoi[] = rows.filter((r) => moi.has(r.sid)).map((r) => ({ loai: r.loai, id: r.id, pt: cu, sid: r.sid, giao: [r.gb, r.gl], ...(r.loai === 'bao_ph' ? {} : { moi: moi.get(r.sid)! }) }));
  for (const loai of new Set(ds.map((r) => r.loai as LoaiGiao))) {
    const d = ds.filter((r) => r.loai === loai);
    conn.prepare(`UPDATE ${BANG[loai]} AS v SET phu_trach_id = j.value ->> 1, giao_boi = CASE WHEN j.value ->> 1 IS NOT NULL THEN ?2 END, giao_luc = CASE WHEN j.value ->> 1 IS NOT NULL THEN ?3 END FROM json_each(?1) j WHERE v.id = j.value ->> 0`)
      .run(JSON.stringify(d.map((r) => [r.id, r.moi ?? null])), boi, luc);
    ghiLanNguoi(loai, d.map((r) => [r.id, cu, r.moi ?? null]), boi);
  }
  return ds;
}

/**
 * TL-1 (N61, rà #1927 (4)): người nhận THEO LUẬT của một yêu cầu trả lại — MỘT hàm cho cột `nguoi_nhan` (lúc trả + mỗi lần người giữ đổi), `docViec`,
 * `/my-work` (đọc cột) và quyền ghi (`access.ts` đọc cột). Một vi phạm: người ghi còn hoạt động + còn vai ở chi nhánh em → người ghi; không → GVCN HIỆN TẠI
 * của lớp em → Head (→ Quản trị). Cả lần xử lý: GVCN HIỆN TẠI → Head.
 */
export function nguoiNhanTraLai(r: { student_id: number; violation_id: number | null }): number | null {
  const ghi = r.violation_id ? (db().prepare('SELECT reported_by FROM violations WHERE id = ?').get(r.violation_id) as any)?.reported_by as number | undefined : undefined;
  if (ghi && conHieuLuc(ghi, r.student_id)) return ghi;
  const g = gvcnCuaEm(r.student_id, demoToday());
  if (g.gvcn) return g.gvcn;
  const cn = g.branchId ?? (db().prepare('SELECT branch_id FROM students WHERE id = ?').get(r.student_id) as any)?.branch_id ?? null;
  return ql(cn)[0] ?? null;
}

/**
 * TRONG tx của chỗ người giữ có thể đổi (đổi vai / xoá tài khoản — `{ userId }`; đổi GVCN / chuyển lớp — tập em): tính lại `nguoi_nhan` của yêu cầu còn mở,
 * đổi thì ghi lịch sử + báo người mới và người cũ (N298 ⑫ — người cũ một tin dù mấy yêu cầu; chưa đọc tin "Việc về bạn" thì chỉ gỡ tin đó), khi chưa giao ai. `hoanTac` (Hoàn tác chuyển ngay — tin của lần chuyển đã gỡ theo bản chụp): không tin. Vài câu mỗi yêu cầu bị ảnh hưởng — chỉ ở đường ghi, không ở `/my-work`.
 */
export function capNhatNguoiNhanTraLai(o: { userId: number } | readonly number[], boi: number | null, hoanTac = false): void {
  if (Array.isArray(o) && !o.length) return;
  const rows = (Array.isArray(o)
    ? db().prepare(`SELECT t.id, t.student_id, t.violation_id, t.measure_id, t.nguoi_nhan, t.phu_trach_id, s.full_name FROM vi_pham_tra_lai t JOIN students s ON s.id = t.student_id
        WHERE t.trang_thai = 'mo' AND t.student_id IN (${DS_JSON})`).all(JSON.stringify(o))
    : db().prepare(`SELECT t.id, t.student_id, t.violation_id, t.measure_id, t.nguoi_nhan, t.phu_trach_id, s.full_name FROM vi_pham_tra_lai t JOIN students s ON s.id = t.student_id
        WHERE t.trang_thai = 'mo' AND t.nguoi_nhan = ?`).all((o as { userId: number }).userId)) as any[];
  const go = db().prepare('DELETE FROM notifications WHERE user_id = ? AND dedup_key = ? AND read_at IS NULL');
  const mat = new Map<number, { r: any; moi: number | null }[]>();
  for (const r of rows) {
    const moi = nguoiNhanTraLai(r), cu: number | null = r.nguoi_nhan ?? null;
    if (moi === cu) continue;
    db().prepare('UPDATE vi_pham_tra_lai SET nguoi_nhan = ? WHERE id = ?').run(moi, r.id);
    ghiLan('tra_lai', r.id, 'nguoi_nhan', r.nguoi_nhan, moi, boi);
    if (r.phu_trach_id != null || hoanTac) continue;
    if (moi) go.run(moi, `tra-lai:${r.id}:cu:${moi}`);   // việc về lại: gỡ tin "chuyển sang" chưa đọc
    if (cu && cu !== boi && !go.run(cu, `tra-lai:${r.id}:nhan:${cu}`).changes && conLam(cu)) mat.set(cu, [...(mat.get(cu) ?? []), { r, moi }]);
    if (moi && moi !== boi) {
      notify({ nhom: 'viec', userId: moi, kind: 'tra_lai_vi_pham', title: `Việc về bạn · ${r.measure_id ? 'Lần xử lý' : 'Vi phạm'} bị trả lại · ${r.full_name}`, entityType: 'student', entityId: r.student_id,
        dedupKey: `tra-lai:${r.id}:nhan:${moi}`, duong: `/cong-viec?viec=${encodeURIComponent(`yt_tra_lai:${r.id}`)}` });
    }
  }
  for (const [cu, ds] of mat) {
    const { r, moi } = ds[0], chung = ds.every((x) => x.moi === moi) ? moi : null;
    const ten = (chung && (db().prepare('SELECT full_name FROM users WHERE id = ?').get(chung) as any)?.full_name) || 'người khác';
    notify({ nhom: 'biet', userId: cu, kind: 'giao_viec', title: ds.length > 1 ? `${ds.length} việc bị trả lại chuyển sang ${ten}` : `Việc chuyển sang ${ten} · ${r.measure_id ? 'Lần xử lý' : 'Vi phạm'} bị trả lại · ${r.full_name}`,
      body: ds.length > 1 ? [...new Set(ds.map((x) => x.r.full_name))].join(', ') : null, entityType: 'student', entityId: r.student_id, dedupKey: `tra-lai:${r.id}:cu:${cu}` });
  }
}

/**
 * PR-84 (N291 B1, chủ SP 20/12): HV sang chi nhánh khác khi báo PH chưa xong → TVV cũ làm nốt việc đang mở (đứng tên `phu_trach_id`), Lead TVV chi nhánh mới MỘT tin.
 * Còn việc dở thì việc sinh thêm CÙNG LOẠI cũng về TVV cũ (trigger trg_bao_ph_em_moi); loại khác hay hết việc dở thì theo luật chi nhánh mới. `cnCu`: chi nhánh trước khi chuyển. Một câu đọc; ghi chỉ khi có việc.
 */
function tvvCuLamNot(studentIds: readonly number[], cnCu: ReadonlyMap<number, number | null>, boi: number | null, luc: string): void {
  const rows = (db().prepare(`SELECT v.id, s.id AS sid, s.full_name AS hv, s.branch_id AS cn, s.consultant_user_id AS tvv, u.full_name AS ten FROM viec_bao_ph v
      JOIN students s ON s.id = v.student_id JOIN users u ON u.id = s.consultant_user_id
      WHERE v.student_id IN (${DS_JSON}) AND v.trang_thai = 'mo' AND v.phu_trach_id IS NULL ORDER BY v.id`).all(JSON.stringify(studentIds)) as
    { id: number; sid: number; hv: string; cn: number; tvv: number; ten: string }[])
    .filter((r) => cnCu.get(r.sid) != null && cnCu.get(r.sid) !== r.cn && tvvConVai(r.tvv, cnCu.get(r.sid)!) && !tvvConVai(r.tvv, r.cn));
  if (!rows.length) return;
  const ghi = db().prepare('UPDATE viec_bao_ph SET phu_trach_id = ?, giao_boi = NULL, giao_luc = ? WHERE id = ?');
  for (const r of rows) { ghi.run(r.tvv, luc, r.id); ghiLan('bao_ph', r.id, 'phu_trach', null, r.tvv, boi); }
  notifyLo([...new Map(rows.map((r) => [r.sid, r])).values()].flatMap((r) => {
    const lead = leadTvvCua(r.cn);
    return lead && lead !== r.tvv && lead !== boi ? [{ nhom: 'biet' as const, userId: lead, kind: 'tvv_lam_not', title: `${r.hv} vừa sang chi nhánh của bạn`, body: `TVV ${r.ten} báo PH nốt việc đang mở`,
      entityType: 'student', entityId: r.sid, dedupKey: `tvv-lam-not:${r.sid}:${luc}` }] : [];
  }));
  /* N295 ⑰: TVV cũ cũng biết mình còn giữ việc. */
  notifyLo([...new Map([...rows].reverse().map((r) => [r.sid, r])).values()].filter((r) => r.tvv !== boi).map((r) => ({ nhom: 'biet' as const, userId: r.tvv, kind: 'giao_viec',
    title: `Bạn báo PH nốt · ${r.hv} sang chi nhánh khác`, entityType: 'student', entityId: r.sid, dedupKey: `doi-cn:${r.sid}:${luc}`, duong: duongTinViec('bao_ph', r.id, true) })));
}

/** N295 ⑰: việc giao tay rời người hết vai ở chi nhánh mới → người cũ + người nhận theo luật, mỗi người MỘT tin mỗi HV (trừ người bấm). Chạy sau khi người giữ mới đã chốt. */
function baoViecRoi(roi: readonly ViecRoi[], boi: number | null, luc: string): void {
  type Tin = { u: number; ve: boolean; v: Viec; sang: string | null; khoa: Set<string> };
  const tin = new Map<string, Tin>();
  const them = (u: number, ve: boolean, v: Viec, sang: string | null) => {
    if (u === boi || !conLam(u)) return;
    const k = `${u}|${v.studentId}`, n = tin.get(k);
    const ma = `${v.loai}:${v.id}`;
    if (!n) tin.set(k, { u, ve, v, sang, khoa: new Set([ma]) });
    else { n.khoa.add(ma); if (n.sang !== sang) n.sang = null; }
  };
  for (const r of roi) {
    if (r.loai === 'van_hanh') continue;   // chỉ có khi xoá tài khoản, gỡ hết vai — không qua đây
    const v = docViec(r.loai, r.id);
    if (!v.mo || v.phuTrach.includes(r.pt)) continue;
    for (const u of v.phuTrach) them(u, true, v, null);
    them(r.pt, false, v, v.phuTrach.length === 1 ? (db().prepare('SELECT full_name FROM users WHERE id = ?').get(v.phuTrach[0]) as any)?.full_name ?? null : null);
  }
  notifyLo([...tin.values()].map(({ u, ve, v, sang, khoa }) => {
    const n = khoa.size, dau = ve ? 'iệc về bạn' : `iệc chuyển sang ${sang ?? 'người khác'}`;
    return { nhom: ve ? 'viec' as const : 'biet' as const, userId: u, kind: 'giao_viec', title: n > 1 ? `${n} v${dau} · ${v.tenEm}` : `V${dau} · ${v.tieuDe}`, entityType: 'student', entityId: v.studentId,
      dedupKey: `doi-cn:${v.studentId}:${luc}`, duong: !ve ? null : n > 1 ? '/cong-viec' : duongTinViec(v.loai, v.id, true, u) };
  }));
}

/**
 * (C) TRONG tx của chỗ em đổi chi nhánh (chuyển lớp một em / cả lô, nhận lại em vào lớp): phần Meeting còn mở theo chi nhánh MỚI (lọc /my-work theo chỉ mục; N282: họp
 * vi phạm theo cả khi đang "Đã bỏ" / xong — mở lại bằng đường nào cũng đúng chi nhánh) ·
 * em ĐỔI CHI NHÁNH THẬT (`doiCn`, N287): người được giao không có vai ở chi nhánh mới → về người theo luật; đổi lớp cùng chi nhánh → giữ · người theo dõi `gvcn` theo
 * GVCN lớp mới. Ba câu cho cả tập em.
 */
export function sauDoiChiNhanhEm(studentIds: readonly number[], boi: number | null, doiCn: readonly number[] = studentIds, cnCu?: ReadonlyMap<number, number | null>): void {
  if (!studentIds.length) return;
  const json = JSON.stringify(studentIds);
  db().prepare(`UPDATE meeting_phan SET branch_id = ${CN_EM(SID_VIEC.meeting('meeting_phan'))}
      WHERE (trang_thai = 'mo' OR xu_ly_id IS NOT NULL) AND (student_id IN (${DS_JSON}) OR phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE student_id IN (${DS_JSON})))`).run(json, json);
  const roi: ViecRoi[] = [], luc = nowIso();   // một giờ cho cả lượt: hai tin của một người cùng khoá → một
  if (doiCn.length) donGiaoHetHieuLuc({ studentIds: doiCn, roi }, boi);
  if (cnCu) tvvCuLamNot(studentIds, cnCu, boi, luc);
  theoGvcnHienTai(studentIds);
  theoDoiVaiBaoPh({ studentIds });
  if (roi.length) baoViecRoi(roi, boi, luc);
  noiChuyenLopTuyenLe(studentIds, boi);   // N227 ②: việc Lộ trình mới / Quay lại học còn mở — một dòng "Chuyển sang …" + Liên quan lớp mới + việc con GVCN sang GVCN lớp mới
}

/**
 * TD-HEAD-CX (N58 bổ sung, chủ SP 21/11): việc Trao đổi với PH sinh từ lần xử lý vi phạm (`measure_id`) — Head (vai `manager` ĐÚNG chi nhánh em) + CX (chi nhánh em
 * hoặc toàn hệ thống) theo dõi mặc định: chỉ xem + tin "Cập nhật", không thành việc. Trừ người theo luật (`nguoiGiuBaoPh`): TVV của em; em chưa có TVV → Head
 * chi nhánh em / Head toàn hệ thống là người theo luật nên không thêm — kể cả khi người đó kiêm CX (rà PTA (2)). Bí danh: `ur` `r` `u` (vai · người —
 * `NGUOI_VAI`), `v` `s` (việc · em) truyền vào.
 */
/* Nhớ theo KẾT NỐI, chỉ khi CÓ (cột không mất đi) — DB cũ đang migrate hỏi lại tới khi bước VAI-0 thêm cột; phép kiểm mở nhiều DB không lẫn nhau. */
const coCotNguoiLuatCua = new WeakSet<object>();
const coCotNguoiLuat = (): boolean => {
  const c = db() as unknown as object;
  if (coCotNguoiLuatCua.has(c)) return true;
  const co = !!db().prepare(`SELECT 1 FROM pragma_table_info('viec_bao_ph') WHERE name = 'nguoi_luat'`).get();
  if (co) coCotNguoiLuatCua.add(c);
  return co;
};
/** N279 ③ (chủ SP 19/12): CX chỉ theo dõi Trao đổi với PH của lần xử lý CÓ Meeting (gồm báo lại / bổ sung của lần đó) · của Meeting SOS. */
const CO_MEETING = (v: string) => `(EXISTS (SELECT 1 FROM sos_coordination_actions mh_ WHERE mh_.id = ${v}.phoi_hop_id AND mh_.kind IN ('cx_meeting_student', 'cx_meeting_family')) OR EXISTS (SELECT 1 FROM discipline_measures dm_ WHERE dm_.id = COALESCE(${v}.measure_id, ${v}.bao_lai_cua) AND dm_.kind IN (${BAC_CO_MEETING.map((k) => `'${k}'`).join(', ')}) AND NOT ${KHONG_NANG_SQL('dm_')}))`;
export const VAI_THEO_DOI_BAO_PH = (v: string, s: string) => {
  const cn = CN_EM(`${v}.student_id`);
  /* RA-2711 (N72 ⑤ / N76): người giữ theo luật như `nguoiGiuBaoPh` — TVV CÒN vai → Lead TVV đã chốt (còn vai ở CN em) → Head. Head theo dõi khi người giữ không
     phải Head (trước: chỉ khi em có `consultant_user_id` — em chưa TVV mà Lead TVV giữ thì Head không theo dõi; TVV hết vai thì Head vừa giữ vừa theo dõi). */
  const tvvCon = `NOT ${KHONG_TVV_SQL(s)}`;
  /* Migrate DB cũ: `theoDoiVaiBaoPh` (prGiaoViec) chạy TRƯỚC bước VAI-0 thêm cột `nguoi_luat` → chưa có cột thì chưa có Lead TVV giữ việc. */
  const leadGiu = !coCotNguoiLuat() ? '0' : `(${v}.nguoi_luat IS NOT NULL AND EXISTS (SELECT 1 FROM user_roles l_ JOIN roles lr_ ON lr_.id = l_.role_id JOIN users lu_ ON lu_.id = l_.user_id
    WHERE l_.user_id = ${v}.nguoi_luat AND lr_.key = 'lead_consultant' AND l_.status = 'active' AND lu_.status = 'active' AND lu_.deleted_at IS NULL AND l_.branch_id = ${cn}))`;
  /* PTA rà #2290 (7): việc đã GIAO cho người khác (`phu_trach_id`) → người giữ là người đó: Head theo dõi (trừ khi chính Head được giao). */
  return `ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL AND ur.user_id IS NOT ${s}.consultant_user_id AND ur.user_id IS NOT ${v}.phu_trach_id
  AND ((r.key = 'manager' AND (${v}.phu_trach_id IS NOT NULL OR ${tvvCon} OR ${leadGiu}) AND ur.branch_id = ${cn})
    OR (r.key = '${VAI_GDCN}' AND ur.branch_id = ${cn})   -- LOI-4 (chủ SP 28/11): GĐCN chi nhánh HV theo dõi như Head (GĐCN không giữ việc theo luật — N75), nguồn 'head'
    OR (r.key = 'lead_consultant' AND ur.branch_id = ${cn} AND ${tvvCon})   -- VAI-0 (N76): Lead TVV chi nhánh HV theo dõi (nguồn 'cx')
    OR (r.key = 'cx' AND ${CO_MEETING(v)} AND (ur.branch_id IS NULL OR ur.branch_id = ${cn})
      AND NOT (${v}.phu_trach_id IS NULL AND NOT ${tvvCon} AND NOT ${leadGiu} AND EXISTS (SELECT 1 FROM user_roles m_ JOIN roles mr_ ON mr_.id = m_.role_id WHERE m_.user_id = ur.user_id
        AND mr_.key = 'manager' AND m_.status = 'active' AND (m_.branch_id IS NULL OR m_.branch_id = ${cn})))))`;
};
export const NGUOI_VAI = 'user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id';
/** Vai làm thay đổi người theo dõi Head / CX — đổi vai của người KHÔNG có vai này cả trước lẫn sau thì không cần đồng bộ (rà PTA (3)). */
export const VAI_THEO_DOI = new Set(['manager', 'cx', 'lead_consultant', VAI_GDCN]);
/** Người đã tự bỏ / bị bỏ theo dõi việc (`boTheoDoi` ghi lịch sử) không bị thêm lại khi đồng bộ — trừ khi đã được thêm lại SAU lần bỏ (Hoàn tác, rà 25/11). */
const DA_BO_THEO_DOI = (v: string, loai: LoaiTheoDoi = 'bao_ph') => `NOT EXISTS (SELECT 1 FROM viec_giao_lan l_ WHERE l_.loai = '${loai}' AND l_.ref_id = ${v}.id AND l_.truong = 'theo_doi'
  AND l_.cu = CAST(ur.user_id AS TEXT) AND l_.moi IS NULL AND NOT EXISTS (SELECT 1 FROM viec_giao_lan l2_ WHERE l2_.loai = l_.loai AND l2_.ref_id = l_.ref_id
  AND l2_.truong = 'theo_doi' AND l2_.moi = l_.cu AND l2_.id > l_.id))`;

/** Lô đang gom (sửa cả lớp gọi `updateStudent` từng em): đổi TVV chỉ ghi id em, đồng bộ MỘT lần cuối lô (rà PTA (3)). */
let loEm: Set<number> | null = null;
export function trongLoTheoDoi<T>(fn: () => T): T {
  if (loEm) return fn();
  loEm = new Set();
  try {
    const kq = fn();
    const ids = [...loEm];
    loEm = null;
    theoDoiVaiBaoPh({ studentIds: ids });
    return kq;
  } finally { loEm = null; }
}

/** N282: CX theo dõi họp của lần xử lý vi phạm — vai CX ở chi nhánh HV hiện tại (hoặc toàn hệ thống), còn hoạt động. Bí danh `ur` `r` `u` (`NGUOI_VAI`), `mp`. */
const VAI_CX_HOP = `r.key = 'cx' AND ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL AND (ur.branch_id IS NULL OR ur.branch_id = ${CN_EM('mp.student_id')})`;
/**
 * N282 TRONG tx: dòng CX máy tự thêm của họp VI PHẠM đang mở theo CX HIỆN TẠI (như `theoDoiVaiBaoPh`) — HV đổi chi nhánh (`studentIds`), đổi vai (`userId`), phần vừa mở lại
 * (`ids`). Hai câu cho cả tập. Người thêm tay giữ; người đã tự bỏ không thêm lại; họp SOS và phần đã xong / đã bỏ không đụng.
 */
export function theoDoiCxMeeting(o: { userId?: number; studentIds?: readonly number[]; ids?: readonly number[] }): number {
  const a = o.userId ?? JSON.stringify(o.studentIds ?? o.ids);
  const mo = `mp.trang_thai = 'mo' AND mp.xu_ly_id IS NOT NULL${o.studentIds ? ` AND mp.student_id IN (${DS_JSON})` : o.ids ? ` AND mp.id IN (${DS_JSON})` : ''}`;
  /* Thường gặp: không có họp vi phạm nào đang mở → một câu đọc, không hai câu ghi (chuyển lớp cả lô). */
  if (!o.ids && !db().prepare(`SELECT 1 FROM meeting_phan mp WHERE ${mo} LIMIT 1`).get(...(o.studentIds ? [a] : []))) return 0;
  return db().prepare(`DELETE FROM viec_theo_doi WHERE loai = 'meeting' AND nguon = 'cx' AND them_boi IS NULL${o.userId != null ? ' AND user_id = ?' : ''}
      AND ref_id IN (SELECT mp.id FROM meeting_phan mp WHERE ${mo})
      AND NOT EXISTS (SELECT 1 FROM meeting_phan mp, ${NGUOI_VAI} WHERE mp.id = viec_theo_doi.ref_id AND ur.user_id = viec_theo_doi.user_id AND ${VAI_CX_HOP})`).run(a).changes
    + db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc)
      SELECT DISTINCT 'meeting', mp.id, ur.user_id, 'cx', NULL, ? FROM meeting_phan mp, ${NGUOI_VAI}
       WHERE ${mo}${o.userId != null ? ' AND ur.user_id = ?' : ''} AND ur.user_id IS NOT mp.phu_trach_id AND ${VAI_CX_HOP} AND ${DA_BO_THEO_DOI('mp', 'meeting')}
      ON CONFLICT(loai, ref_id, user_id) DO NOTHING`).run(nowIso(), a).changes;
}
/**
 * N282 TRONG tx, ngay sau khi phần họp VI PHẠM mở lại: người được giao đã khoá / không còn vai nào (N287) → về người theo luật · người theo luật chốt lại — duyệt lại (`duyetLai`)
 * chốt như lần mới, đường mở lại khác chỉ khi người cũ không còn giữ được (Hoàn tác về đúng người) · CX theo dõi. Phần SOS trong `ids` bỏ qua.
 */
export function sauMoLaiHopViPham(ids: readonly number[], o: { duyetLai?: boolean } = {}): void {
  if (!ids.length) return;
  const ds = db().prepare(`SELECT id, phan, branch_id, nguoi_luat, phu_trach_id AS pt, phu_trach_id IS NOT NULL AND NOT ${CON_LAM('phu_trach_id')} AS het
      FROM meeting_phan WHERE id IN (${DS_JSON}) AND xu_ly_id IS NOT NULL AND trang_thai = 'mo'`)
    .all(JSON.stringify(ids)) as { id: number; phan: string; branch_id: number | null; nguoi_luat: number | null; pt: number | null; het: number }[];
  if (!ds.length) return;
  for (const x of ds.filter((r) => r.het)) {
    db().prepare('UPDATE meeting_phan SET phu_trach_id = NULL, giao_boi = NULL, giao_luc = NULL WHERE id = ?').run(x.id);
    ghiLan('meeting', x.id, 'phu_trach', x.pt, null, null);
  }
  const chot = ds.filter((x) => o.duyetLai || (luatMeeting(x.phan, x.branch_id, x.nguoi_luat, true)?.u ?? null) !== x.nguoi_luat).map((x) => x.id);
  if (chot.length) chotNguoiLuatMeeting(chot);
  theoDoiCxMeeting({ ids: ds.map((x) => x.id) });
}

/**
 * TRONG tx: đồng bộ dòng `head` / `cx` TỰ ĐỘNG (`them_boi IS NULL`) của việc Trao đổi với PH về vi phạm còn mở — đổi vai / tạo / duyệt / khôi phục tài khoản (`userId`),
 * em đổi chi nhánh / đổi TVV / đổi GVCN (`studentIds`), migrate (không đối số, tự lành). HAI câu cho cả tập: bỏ dòng hết điều kiện · thêm dòng còn thiếu
 * (người giữ vai đọc ngay trong câu). Dòng người dùng thêm (Head giao việc → theo dõi `nguon='head'`, `them_boi` = Head — `giao`) KHÔNG bị bỏ (rà PTA (1)).
 * Không đối số: thêm câu dọn dòng tự động của việc đã đóng quá 7 ngày (tab Đang theo dõi không tích mãi — rà PTA (4)).
 */
export function theoDoiVaiBaoPh(o: { userId?: number; studentIds?: readonly number[] } = {}): number {
  if (o.studentIds && !o.studentIds.length) return 0;
  if (o.studentIds && loEm) { for (const id of o.studentIds) loEm.add(id); return 0; }
  const ps = o.userId != null ? [o.userId] : o.studentIds ? [JSON.stringify(o.studentIds)] : [];
  /* Phạm vi đặt TRONG câu con theo chỉ mục: em → `idx_viec_bao_ph_hv` (student_id, trang_thai); người → dòng của người đó (`idx_viec_theo_doi_nguoi`) + tra id việc. */
  /* BAOPH-0 (N72 ⑤): MỌI nguồn việc TVV báo PH (vi phạm · Báo lại · Tình hình · Meeting · Trao đổi gia đình · kết quả Test) — trước chỉ việc có lần xử lý. */
  const viecMo = o.studentIds ? `SELECT id FROM viec_bao_ph WHERE student_id IN (${DS_JSON}) AND trang_thai = 'mo'`
    : `SELECT id FROM viec_bao_ph WHERE trang_thai = 'mo'`;
  const bo = db().prepare(`DELETE FROM viec_theo_doi WHERE loai = 'bao_ph' AND nguon IN ('head', 'cx') AND them_boi IS NULL
      AND ${o.userId != null ? `user_id = ? AND EXISTS (SELECT 1 FROM viec_bao_ph b_ WHERE b_.id = viec_theo_doi.ref_id AND b_.trang_thai = 'mo')` : `ref_id IN (${viecMo})`}
      AND NOT EXISTS (SELECT 1 FROM viec_bao_ph v JOIN students s ON s.id = v.student_id, ${NGUOI_VAI} WHERE v.id = viec_theo_doi.ref_id AND ur.user_id = viec_theo_doi.user_id
        AND (CASE viec_theo_doi.nguon WHEN 'head' THEN r.key IN ('manager', '${VAI_GDCN}') ELSE r.key IN ('cx', 'lead_consultant') END) AND ${VAI_THEO_DOI_BAO_PH('v', 's')})`).run(...ps);
  /* Một người vừa Head vừa CX → một dòng `head` (MAX). Người phụ trách hiện tại của việc không thành người theo dõi. */
  const them = db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc)
      SELECT 'bao_ph', v.id, ur.user_id, MAX(CASE WHEN r.key IN ('manager', '${VAI_GDCN}') THEN 'head' ELSE 'cx' END), NULL, ? FROM viec_bao_ph v JOIN students s ON s.id = v.student_id, ${NGUOI_VAI}
       WHERE v.trang_thai = 'mo'
         AND ${o.userId != null ? 'ur.user_id = ?' : o.studentIds ? `v.student_id IN (${DS_JSON})` : '1'}
         AND ur.user_id IS NOT v.phu_trach_id AND ${VAI_THEO_DOI_BAO_PH('v', 's')} AND ${DA_BO_THEO_DOI('v')}
       GROUP BY v.id, ur.user_id
      ON CONFLICT(loai, ref_id, user_id) DO NOTHING`).run(nowIso(), ...ps);
  const don = o.userId == null && !o.studentIds ? db().prepare(`DELETE FROM viec_theo_doi WHERE loai = 'bao_ph' AND nguon IN ('head', 'cx') AND them_boi IS NULL
      AND ref_id IN (SELECT id FROM viec_bao_ph b_ WHERE b_.trang_thai != 'mo'
        AND COALESCE(b_.bo_luc, (SELECT MAX(l.ghi_luc) FROM viec_bao_ph_lan l WHERE l.viec_id = b_.id), b_.tao_luc) < ?)`).run(new Date(Date.now() - 7 * 86_400_000).toISOString()).changes : 0;
  /* N282: họp vi phạm theo cùng chỗ gọi; không đối số = migrate trên DB có thể chưa có cột `xu_ly_id` → bỏ qua. */
  const cx = o.userId != null || o.studentIds ? theoDoiCxMeeting(o) : 0;
  return bo.changes + them.changes + don + cx;   // Đợt 21: hỏi số dòng sau cùng — giao dịch gộp gửi cả ba câu một lượt
}

// ---------------------------------------------------------------- hạn

/**
 * Sửa / đặt hạn — `han` YYYY-MM-DD | null (về mặc định; việc không hạn → bỏ hạn), `hanCu` = hạn chọn đang thấy (409 khi khác).
 * bao_ph / phoi_hop đi đường sẵn có (`han_chon`, `viec_han_lan`, đã mở quyền người phụ trách + người giao); tinh_hinh sửa cột `han`; meeting `han_chon`.
 */
export function suaHan(p: Principal, loai: LoaiGiao, id: number, body: { han?: unknown; hanCu?: unknown; gio?: unknown; gioCu?: unknown; hoanTac?: unknown }, /** Người đã có tin riêng cho lần đổi này. */ boQua: readonly (number | null)[] = []): KhoiGiaoViec {
  /* AU-2111 P0-01: quyền đọc khối kiểm TRƯỚC khi ghi — không còn "403 nhưng đã ghi" (quyền ghi của đường riêng rộng hơn quyền đọc khi vai đã đổi). */
  if (loai === 'bao_ph' || loai === 'phoi_hop') {
    const v0 = docViec(loai, id); requireDoc(p, v0); chanDeNghiHan(p, loai, id, v0);
    /* N167: khung quyền tuyến (`quyenTuyen`) mở thêm trên luật riêng của đường cũ — đã kiểm ở đây thì đường riêng không kiểm lại; không đạt → luật riêng như cũ. */
    const daKiem = quyenTuyen(p, v0);
    if (loai === 'bao_ph') suaHanBaoPh(p, id, body, { daKiem, traVe: false, viec: v0, boQua });   // người giữ việc chính có thể không xem được hồ sơ HV: chỉ trả khối việc
    else suaHanPhoiHop(p, id, body, { daKiem, viec: v0, boQua });
    return xemGiaoViec(p, loai, id);
  }
  if (!('hanCu' in body)) throw badRequest('Thiếu hạn đang xem — mở lại việc rồi sửa.');
  const han = body.han == null || body.han === '' ? null : String(body.han);
  if (han !== null && !isIsoDate(han)) throw badRequest('Ngày hạn không hợp lệ.');
  const hanCu = body.hanCu == null || body.hanCu === '' ? null : String(body.hanCu);
  const v = docViec(loai, id);
  requireDoc(p, v);
  if (!conSua(v)) throw badRequest('Việc đã bỏ — khôi phục việc trước khi sửa hạn.');
  if (!coTheSuaHan(p, v)) throw forbidden(lyDoChan(p, v.branchId, 'Bạn không sửa được hạn của việc này — nhờ người giao hoặc Head đổi hạn.'));
  chanDeNghiHan(p, loai, id, v);
  const macDinh = loai === 'tinh_hinh' ? hanHoiTinhHinh(ngayTheoGioVN(v.row.tao_luc) ?? demoToday()) : null;
  /* meeting: "Về mặc định" = `han_chon` NULL (hạn mặc định tính lại, không ghi cột) — lịch sử / tin ghi hạn HIỆU LỰC. */
  const mdMeeting = loai === 'meeting' ? hanPhanMeeting(v.row.phan, ngayMeeting(v.row.tao_luc), v.row.xu_ly_id != null) : null;
  const cot = loai === 'tinh_hinh' ? 'han' : 'han_chon';
  const hienTai: string | null = v.row[cot] ?? null;
  const ganMoi = han ?? macDinh;
  /* tra_lai: `han_chon` NULL = hạn mặc định (cột `han`) — lịch sử + tin ghi hạn HIỆU LỰC. */
  const hl = (x: string | null) => (loai === 'tra_lai' || loai === 'nhan_tin' ? x ?? v.row.han : loai === 'meeting' ? x ?? mdMeeting
    : loai === 'xu_ly' || loai === 'da_thuc_hien' || laKhung(loai) ? x ?? v.row.han_luat ?? null : x);
  /* tinh_hinh: `hanCu` = hạn hiệu lực đang thấy; meeting: hạn chọn đang thấy. */
  if (hanCu !== hienTai) throw conflict('Hạn vừa được người khác sửa — mở lại việc để xem hạn mới.');
  const { gioCu, gio } = gioMoiCua(loai, id, body, hl(hienTai), han);   // N326
  /* Bàn giao cả lớp / môn: hạn đặt SAU CÙNG thắng hạn riêng của HV (`hanTayCho`) → Hoàn tác gỡ dòng, không ghi thêm. Loại khác không so thứ tự: giữ như cũ. */
  const xepSau = loai === 'ban_giao' || loai === 'ban_giao_mon', hoanTac = xepSau && body.hoanTac != null ? Number(body.hoanTac) : null;
  if (hoanTac === null && ganMoi === hienTai && gio === gioCu) return xemGiaoViec(p, loai, id);
  let hanLan: number | undefined;
  tx(() => {
    ghiLamThay(p, v);
    if (v.mo) damBaoDong(loai, id);
    if (!db().prepare(`UPDATE ${BANG[loai]} SET ${cot} = ? WHERE id = ? AND ${cot} IS ?${v.mo ? ` AND ${MO[loai]}` : ''}`).run(ganMoi, id, hienTai).changes) throw conflict('Hạn vừa được người khác sửa — mở lại việc để xem hạn mới.');
    /* `han_moi` NOT NULL: bỏ hạn (việc không hạn) ghi chuỗi rỗng. ponytail: '' = "không hạn" trong lịch sử; tách cột nếu cần. */
    if (hoanTac !== null) goLanHan(loai as 'ban_giao', id, hoanTac, p.userId);
    else {
      const r = db().prepare('INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, gio_cu, gio_moi) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(loai, id, hl(hienTai), hl(ganMoi) ?? '', han === null ? 1 : 0, p.userId, nowIso(), gioCu, gio);
      if (xepSau) hanLan = Number(r.lastInsertRowid);
    }
    datGioHan(loai, id, hl(ganMoi), gio, p.userId);
    const aid = writeAudit({ actorUserId: p.userId, action: 'giao_viec.han', entityType: BANG[loai], entityId: id, entityLabel: v.tieuDe, before: { han: hanKemGio(hienTai, gioCu) }, after: { han: hanKemGio(ganMoi, gio) } });
    baoDoiMay(v, p, aid, [mucHan(hanKemGio(hl(hienTai), gioCu), hanKemGio(hl(ganMoi), gio))], { boQua });
  });
  return { ...xemGiaoViec(p, loai, id), ...(hanLan && { hanLan }) };
}

/**
 * Chủ SP 09/12 trưa: BỎ hoàn thành → hạn giữ như cũ; hạn đã qua → hôm nay + 3 (cùng cột + lịch sử hạn như `suaHan`). Gọi sau đường mở lại của luồng, trong tx của nơi gọi.
 */
export function hanKhiBoXong(p: Principal, v: Viec): boolean {
  const { loai, id } = v;
  const { han } = hanCua(v);   // cột hạn không đổi khi mở lại — việc đọc TRƯỚC khi mở lại dùng được
  const homNay = demoToday();
  if (!han || han >= homNay) return false;
  const moi = addDays(homNay, 3);
  if (loai === 'ban_giao_mon' || loai === 'ban_giao_gv') return false;   // ponytail: hai việc này chưa có đường bỏ hoàn thành
  /* Việc khung: dòng cũ (`xong`) mở lại GIỮ người giao / theo dõi (việc giữ ở người cũ) — không làm dòng mới như `damBaoDong`. */
  if (laKhung(loai)) db().prepare(`INSERT INTO ${BANG[loai]} (id, trang_thai, tao_luc, han_chon) VALUES (?1, 'mo', ?2, ?3)
      ON CONFLICT(id) DO UPDATE SET trang_thai = 'mo', han_chon = ?3, xong_luc = NULL`).run(id, mocNghiepVu(), moi);
  else db().prepare(`UPDATE ${BANG[loai]} SET ${loai === 'tinh_hinh' ? 'han' : 'han_chon'} = ? WHERE id = ?`).run(moi, id);
  db().prepare('INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc) VALUES (?,?,?,?,?,?,?)').run(loai, id, han, moi, 0, p.userId, nowIso());
  return true;
}

// ---------------------------------------------------------------- mô tả (VH-1b, N62)

const TRAN_MO_TA = TRAN_CHU_DAI;   // N138: không giới hạn chữ — chỉ trần kỹ thuật
/** Sửa Mô tả: người phụ trách (người được giao còn hiệu lực / người theo luật) · người giao · Head / Quản trị / CX của chi nhánh. Người theo dõi chỉ đọc. */
const coTheSuaMoTa = (p: Principal, v: Viec) => (v.loai === 'tinh_hinh' ? suaCauHoiDuoc(p, v.row)   // N137: Mô tả = câu hỏi — người hỏi / Head / QT, GVCN chỉ đọc
  : nhuNguoiGiu(p, v));   // N167
/**
 * `moTa` ≤ `TRAN_CHU_DAI` (N138; rỗng = bỏ) · `moTaCu` BẮT BUỘC = nội dung đang thấy (null = chưa có) — khác → 409 (so-và-đổi). Lịch sử `viec_giao_lan` (truong mo_ta),
 * tin báo người theo dõi (N637). Việc Vận hành dùng `tasks.note` (`/mgmt-tasks`), không đi đường này.
 */
export function suaMoTa(p: Principal, loai: LoaiGiao, id: number, body: { moTa?: unknown; moTaCu?: unknown; /** PR-C: `lanMoTa` đang thấy. */ lan?: unknown }): KhoiGiaoViec {
  if (!('moTaCu' in body)) throw badRequest('Thiếu mô tả đang xem — mở lại việc rồi sửa.');
  if (!('moTa' in body)) throw badRequest('Thiếu mô tả mới (gửi chuỗi rỗng để bỏ).');
  const v = docViec(loai, id);
  requireDoc(p, v);   // rà #2792 P2: cổng đọc TRƯỚC khi ghi
  /* N137: Tình hình học tập — Mô tả CHÍNH LÀ câu TVV hỏi (`tinh_hinh_hoc_tap.noi_dung`): sửa qua luật sửa câu hỏi (người hỏi / QL, chưa có trả lời), lịch sử `mo_ta`. */
  if (loai === 'tinh_hinh') {
    if (!coTheSuaMoTa(p, v)) throw forbidden('Chỉ người hỏi, Head hoặc Quản trị sửa được câu hỏi — trả lời ở ô Kết quả.');
    suaTinhHinh(p, id, { noiDung: body.moTa, noiDungCu: body.moTaCu == null ? '' : String(body.moTaCu) });
    return xemGiaoViec(p, loai, id);
  }
  /* PR-C: việc Xử lý vi phạm ĐÃ XONG — chữ của đúng lần xử lý panel đang mở. */
  if (loai === 'xu_ly' && !v.mo) {
    const lan = body.lan != null ? Number(body.lan) : lanCuaViecXong(id)?.id ?? null;
    if (lan != null) {
      if (!Number.isInteger(lan) || !db().prepare('SELECT 1 FROM discipline_measures WHERE id = ? AND student_id = ?').get(lan, id)) throw badRequest('Lần xử lý không thuộc học viên này.');
      suaMoTaLan(p, lan, body);
      return xemGiaoViec(p, loai, id);
    }
  }
  /* R2 C13 (rà 24/11 — lỗi chính tả việc đã đóng): Mô tả sửa được cả khi việc đã kết thúc (lịch sử + nhật ký như thường); Hạn / Phụ trách giữ chặn. */
  if (!coTheSuaMoTa(p, v)) throw forbidden('Chỉ người phụ trách, người giao, Head, Quản trị hoặc CX sửa được mô tả.');
  const moi = chuTuDo(body.moTa, 'Mô tả', TRAN_MO_TA);
  const cuGui = body.moTaCu == null || body.moTaCu === '' ? null : String(body.moTaCu);
  const cu = conDotTruoc(v) ? null : (db().prepare('SELECT noi_dung FROM viec_mo_ta WHERE loai = ? AND ref_id = ?').get(loai, id) as any)?.noi_dung ?? null;
  const CHAM = 'Mô tả vừa được người khác sửa — mở lại việc để xem.';
  if (cuGui !== cu) throw conflict(CHAM);
  if (moi === cu) return xemGiaoViec(p, loai, id);
  docKhiMo(docBaoDoi(v, p));
  tx(() => {
    ghiLamThay(p, v);
    if (v.mo) damBaoDong(loai, id);   // N278 ③ (PR-70): việc đã xong sửa mô tả — KHÔNG làm lại dòng khung (mất mô tả + lịch sử; TVV đọc mô tả Xử lý vi phạm)
    const doi = moi === null
      ? db().prepare('DELETE FROM viec_mo_ta WHERE loai = ? AND ref_id = ? AND noi_dung = ?').run(loai, id, cu).changes
      : cu === null
        ? db().prepare('INSERT INTO viec_mo_ta (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES (?,?,?,?,?) ON CONFLICT(loai, ref_id) DO NOTHING').run(loai, id, moi, p.userId, nowIso()).changes
        : db().prepare('UPDATE viec_mo_ta SET noi_dung = ?, sua_boi = ?, sua_luc = ? WHERE loai = ? AND ref_id = ? AND noi_dung = ?').run(moi, p.userId, nowIso(), loai, id, cu).changes;
    if (!doi) throw conflict(CHAM);
    ghiLan(loai, id, 'mo_ta', cu, moi, p.userId);
    const aid = writeAudit({ actorUserId: p.userId, action: 'giao_viec.mo_ta', entityType: BANG[loai], entityId: id, entityLabel: v.tieuDe, before: { moTa: cu }, after: { moTa: moi } });
    baoDoiMay(v, p, aid, [mucMoTa(cu, moi)]);
  });
  docTruocGhi(docKhoiViec(p, loai, id, v));
  return xemGiaoViec(p, loai, id);
}

// ---------------------------------------------------------------- tên ghi đè (N167, PTA 08/12)

const TRAN_TEN = 200;
/** Trường lịch sử là chữ tự do (không phải id người) — không tra tên. */
const CHU_LICH_SU = new Set(['mo_ta', 'khan', 'ten']);
const boDuoiHv = (s: string, hv: string | null | undefined) => (hv && s.endsWith(` · ${hv}`) ? s.slice(0, -` · ${hv}`.length) : s);
const tenKhoi = (v: Viec) => ({ tenMay: boDuoiHv(v.tenMay ?? v.tieuDe, v.tenEm), tenRieng: v.tenMay ? boDuoiHv(v.tieuDe, v.tenEm) : null });
/**
 * `ten` ≤ 200 (rỗng hoặc đúng tên máy = về tên máy) · `tenCu` BẮT BUỘC = tên riêng đang thấy (null = đang theo máy) — khác → 409 (so-và-đổi; Hoàn tác = gửi lại tên cũ).
 * Quyền = khung quyền tuyến (N167 `quyenTuyen`, như Mô tả). Sửa được cả khi việc đã kết thúc (như Mô tả). Lịch sử `viec_giao_lan` truong `ten` + nhật ký.
 */
export function suaTen(p: Principal, loai: LoaiGiao, id: number, body: { ten?: unknown; tenCu?: unknown }): KhoiGiaoViec {
  if (!('tenCu' in body)) throw badRequest('Thiếu tên đang xem — mở lại việc rồi sửa.');
  if (!('ten' in body)) throw badRequest('Thiếu tên mới (gửi chuỗi rỗng để về tên hệ thống đặt).');
  const v = docViec(loai, id);
  requireDoc(p, v);   // rà #2792 P2: cổng đọc TRƯỚC khi ghi (cùng suaMoTa)
  if (!nhuNguoiGiu(p, v)) throw forbidden('Chỉ người phụ trách, người giao, Head, Quản trị hoặc CX đổi được tên việc.');
  const go = chuTuDo(body.ten, 'Tên việc', TRAN_TEN);
  if (go && /[\r\n]/.test(go)) throw badRequest('Tên việc: một dòng.');
  const moi = go === tenKhoi(v).tenMay ? null : go;
  const cuGui = body.tenCu == null || body.tenCu === '' ? null : String(body.tenCu);
  const cu = conDotTruoc(v) ? null : (db().prepare('SELECT ten FROM viec_ten WHERE loai = ? AND ref_id = ?').get(loai, id) as any)?.ten ?? null;
  const CHAM = 'Tên việc vừa được người khác sửa — mở lại việc để xem.';
  if (cuGui !== cu) throw conflict(CHAM);
  if (moi === cu) return xemGiaoViec(p, loai, id);
  docKhiMo(docBaoDoi(v, p));
  tx(() => {
    ghiLamThay(p, v);
    if (v.mo) damBaoDong(loai, id);   // như `suaMoTa`: việc đã xong thì không làm lại dòng khung (mất người giao, mô tả, lịch sử)
    const doi = moi === null
      ? db().prepare('DELETE FROM viec_ten WHERE loai = ? AND ref_id = ? AND ten = ?').run(loai, id, cu).changes
      : cu === null
        ? db().prepare('INSERT INTO viec_ten (loai, ref_id, ten, sua_boi, sua_luc) VALUES (?,?,?,?,?) ON CONFLICT(loai, ref_id) DO NOTHING').run(loai, id, moi, p.userId, nowIso()).changes
        : db().prepare('UPDATE viec_ten SET ten = ?, sua_boi = ?, sua_luc = ? WHERE loai = ? AND ref_id = ? AND ten = ?').run(moi, p.userId, nowIso(), loai, id, cu).changes;
    if (!doi) throw conflict(CHAM);
    ghiLan(loai, id, 'ten', cu, moi, p.userId);
    const aid = writeAudit({ actorUserId: p.userId, action: 'giao_viec.ten', entityType: BANG[loai], entityId: id, entityLabel: v.tenMay ?? v.tieuDe, before: { ten: cu }, after: { ten: moi } });
    baoDoiMay(v, p, aid, [mucDoi('ten', cu, moi, [null, moi ?? tenKhoi(v).tenMay])]);
  });
  return xemGiaoViec(p, loai, id);
}

// ---------------------------------------------------------------- khẩn cấp (KHAN, N84)

/** GĐCN có vai ở chi nhánh việc (hoặc toàn hệ thống). */
const laGdcnO = (p: Principal, branchId: number | null) => p.grants.some((g) => laVaiThat(g, VAI_GDCN) && (g.branchId === null || g.branchId === branchId));   // N203 (P3): GĐCN mang roleKey 'manager'
/** KHAN (N84): quản lý bật / tắt Khẩn cấp — Head / Quản trị / CX (`vaiQuanLy`, như quyền đổi người N58 / N59) + GĐCN của chi nhánh việc. */
export const quanKhanCn = (p: Principal, branchId: number | null, giu?: readonly (number | null | undefined)[]) => vaiQuanLyLam(p, branchId, giu) || laGdcnO(p, branchId);   // N203: Lead TVV theo `giu`
/** Người giao (người đổi gần nhất, còn hiệu lực) + quản lý chi nhánh. Người nhận chỉ thấy. */
/** N167: + người phụ trách trên việc của mình · người giữ việc chính (khung quyền tuyến). */
const coTheKhan = quyenTuyen;
export const coKhan = (loai: LoaiTheoDoi, id: number): boolean => !!db().prepare('SELECT 1 AS c FROM viec_khan WHERE loai = ? AND ref_id = ? /* mot */').get(loai, id);

/**
 * Ghi cờ Khẩn cấp (đã kiểm quyền ở nơi gọi): so-và-đổi theo `khanCu` (409 khi người khác vừa đổi) · lịch sử `viec_giao_lan` (khan 0 / 1) · bật: MỘT tin "Khẩn cấp"
 * cho người theo dõi + người nhận (như đổi hạn N58; `nguoiNhan` = người phụ trách theo luật chưa có trong `baoTheoDoi`) · tắt: không tin, gỡ tin khẩn chưa đọc
 * (Hoàn tác ngay không để lại chuông sai). Không lan sang việc con.
 */
export function ghiKhan(loai: LoaiTheoDoi, id: number, khan: boolean, khanCu: boolean, boi: number,
  o: { tieuDe: string; studentId: number | null; nguoiNhan: readonly number[]; bang: string; dotTruoc?: boolean }): void {
  const CHAM = 'Khẩn cấp vừa được người khác đổi — mở lại việc để xem.';
  const co = !o.dotTruoc && coKhan(loai, id);
  if (co !== khanCu) throw conflict(CHAM);
  if (co === khan) return;
  tx(() => {
    if (loai !== 'van_hanh') damBaoDong(loai, id);
    const n = khan
      ? db().prepare('INSERT INTO viec_khan (loai, ref_id, boi, luc) VALUES (?,?,?,?) ON CONFLICT(loai, ref_id) DO NOTHING').run(loai, id, boi, nowIso())
      : db().prepare('DELETE FROM viec_khan WHERE loai = ? AND ref_id = ?').run(loai, id);
    ghiLan(loai, id, 'khan', co ? 1 : 0, khan ? 1 : 0, boi);
    const nk = ghiNhatKy({ actorUserId: boi, action: 'giao_viec.khan', entityType: o.bang, entityId: id, entityLabel: o.tieuDe, before: { khan: co }, after: { khan } });
    if (!n.changes) throw conflict(CHAM);   // hỏi sau câu nhật ký: ba câu ghi đi một lượt, sai thì cả `tx` cuộn lại
    const aid = Number(nk.lastInsertRowid);
    if (!khan) { db().prepare(`DELETE FROM notifications WHERE dedup_key LIKE ? AND read_at IS NULL`).run(`gv:${loai}:${id}:khan:%`); return; }
    const da = baoTheoDoi(loai, id, boi, { suKien: 'khan', tieuDe: o.tieuDe, khoa: aid, studentId: o.studentId, phuTrach: o.nguoiNhan });
    for (const uid of new Set(o.nguoiNhan)) if (uid !== boi && !da.has(uid)) {
      notify({ nhom: 'viec', userId: uid, kind: 'giao_viec', title: `${NHAN_SU_KIEN.khan} · ${tenTin(loai, o.tieuDe)}`, entityType: o.studentId ? 'student' : null, entityId: o.studentId,
        dedupKey: `gv:${loai}:${id}:khan:${aid}`, duong: duongTinViec(loai, id, true, uid) });   // người phụ trách theo luật
    }
  });
}

/** `POST /giao-viec/:loai/:id/khan` { khan, khanCu } — việc N58 / khung; `van_hanh` đi `datKhanVh` (mgmttasks.ts, quyền theo việc tay). */
export function datKhan(p: Principal, loai: LoaiTheoDoi, id: number, body: { khan?: unknown; khanCu?: unknown }): any {
  if (typeof body.khan !== 'boolean' || typeof body.khanCu !== 'boolean') throw badRequest('Thiếu trạng thái Khẩn cấp — mở lại việc rồi thử lại.');
  if (loai === 'van_hanh') return datKhanVh(p, id, body.khan, body.khanCu);
  const v = docViec(loai, id);
  requireDoc(p, v);   // rà #2792 P2: cổng đọc TRƯỚC khi ghi
  if (!coTheKhan(p, v)) throw forbidden(lyDoChan(p, v.branchId, 'Chỉ người giao, người phụ trách, người giữ việc chính, Head, Quản trị, CX hoặc GĐCN của chi nhánh bật / tắt được Khẩn cấp.'));
  if (!v.mo) throw badRequest('Việc đã kết thúc — mở lại việc trước khi đổi Khẩn cấp.');
  ghiKhan(loai, id, body.khan, body.khanCu, p.userId, { tieuDe: v.tieuDe, studentId: v.studentId, nguoiNhan: v.phuTrach, bang: BANG[loai], dotTruoc: conDotTruoc(v) });
  return xemGiaoViec(p, loai, id);
}

// ---------------------------------------------------------------- khối panel (Phụ trách · Hạn · Theo dõi · Lịch sử)

type Nguoi = { id: number; ten: string | null };
export type KhoiGiaoViec = {
  loai: LoaiGiao; id: number; tieuDe: string; studentId: number | null; mo: boolean; branchId: number | null;
  phuTrach: Nguoi[]; macDinh: Nguoi[]; duocGiao: boolean; giaoBoi: Nguoi | null; giaoLuc: string | null;
  han: string | null; /** N326: giờ của hạn (null = hết ngày). */ gio: string | null; hanMacDinh: string | null; hanChon: string | null; coTheSuaHan: boolean;
  /** N119: người xem là người NHẬN qua giao tay — bấm Hạn = "Đề nghị hạn mới" (`coTheSuaHan` false). `hanDeNghi`: thẻ đề nghị đang chờ Head (mọi người xem thấy). */
  deNghiHan: boolean; hanDeNghi: DeNghiHan | null;
  /** TL-1 / GV-2: Trao đổi với PH "Chờ GV sửa" — hạn tạm dừng, giao diện không tô quá hạn (`quaHanBaoPh`). */
  tamDung: boolean;
  /** N362 mục 7: bước Phối hợp SOS này có Đề nghị bỏ đang chờ Head — hạn đang lùi (`dungHan`). */ choBo?: true;
  /** N434: việc này là "Chọn bước SOS" → lượt của nó; web mở panel việc chính, không mở panel việc con. */ chonBuoc?: number;
  /** TL-2: hạn đang có do MÁY tính lại khi hết "Chờ GV sửa" (dòng hạn cuối `mac_dinh` = 2, còn đúng hạn chọn) — không hiện như "đã chỉnh". */
  hanTinhLai: boolean;
  /** Khoá Hoàn tác của lần sửa hạn vừa lưu (`suaHan`, chỉ Bàn giao cả lớp / môn) — gửi lại ở `hoanTac`. */ hanLan?: number;
  theoDoi: (Nguoi & { nguon: Nguon; vai: VaiTheoDoi | null })[]; toiTheoDoi: boolean; coTheDoiNguoi: boolean; coTheSuaTheoDoi: boolean; hoanTacDuoc: boolean;
  /** Đợt 8 · Việc 2: người xem từng giữ việc (người theo luật đã giao đi / người phụ trách trước), nay người khác giữ — dòng "Đã giao cho …" đầu panel. */
  daGiaoCho?: string;
  /** VH-1b (N62): Mô tả tuỳ chọn (một chỗ chung theo loai × id) — `noiDung` gửi lại làm `moTaCu` khi sửa; người theo dõi chỉ đọc. */
  moTa: { noiDung: string; suaBoi: string | null; suaLuc: string } | null; coTheSuaMoTa: boolean;
  /** N174: Mô tả LẬP SẴN của việc vi phạm (`moTaViPham`) — hiện khi chưa có `moTa`, bấm là sửa (lưu thành mô tả). Không lưu. */ moTaTuDong?: string | null;
  /** N187 → N313: chữ người gõ trong Mô tả lập sẵn (ghi chú GVCN của Đã thực hiện) — chỉ để web đoán ngôn ngữ (nút Dịch). */ chuGv?: string[];
  /** N167 tên ghi đè: `tenMay` phần tên máy (không " · HV") · `tenRieng` tên người dùng đặt (null = theo máy; gửi lại làm `tenCu`) · cùng quyền tuyến như Mô tả. */
  tenMay: string; tenRieng: string | null; coTheSuaTen: boolean;
  /** KHAN (N84): cờ Khẩn cấp · người xem bật / tắt được (người giao · Head / Quản trị / CX / GĐCN của chi nhánh; việc đang mở). */
  khan: boolean; coTheKhan: boolean;
  /** N153 ③ + N189: Xoá việc (Thùng rác + Hoàn tác) — chỉ Bàn giao chuyển lớp / môn / đổi GV đang mở; cùng nhóm quyền với Khẩn của chi nhánh (`xoaBanGiao.ts`). */
  coTheXoa: boolean;
  /** Mỗi lần đổi người / theo dõi / hạn / phần Meeting, cũ trước: `truong` phu_trach | theo_doi | han | xong | sua | mo_lai. */
  lichSu: { truong: string; cu: string | null; moi: string | null; cuTen: string | null; moiTen: string | null; nguoi: string | null; luc: string; /** N141: Lead BPXL làm thay ai. */ thay?: string }[];
  /** BAOPH-0 (N72 ⑥, 4.6): việc con (N59, một tầng) gắn việc này — tên · người · hạn · tiến độ; không chặn việc cha, không vào số việc của việc cha. */
  viecCon: { id: number; ten: string; nguoi: string | null; han: string | null; gio?: string | null; tienDo: string; /** Đợt 74 */ ht?: HtBuoc }[];
  /** LOI-4: người xem tạo / tick / sửa hạn việc con được — CÙNG điều kiện `createMgmtTask` (người giữ việc · Head / QT / CX chi nhánh việc), web không tự đoán. */
  quanViecCon: boolean;
  /** CV-M2 (N100, N105, N113): nút trạng thái "Đang làm" ⇄ "Hoàn thành" — CHỈ việc liên phòng ban / ghi kết quả tay (`LOAI_HOAN_THANH`); null = việc có luồng riêng. */
  hoanThanh: { xong: boolean; coThe: boolean; /** N295 ⑱: GV đã rút — chỗ nút là chữ "Đã rút". */ daRut?: true } | null;
  /** CV-M2 (N100): khối "Kết quả / ghi chú" — ghi dở khi việc còn mở, Hoàn thành dùng chữ này. Chưa ghi ở khối → chữ của luồng cũ (đọc như ghi chú). */
  ketQua: { noiDung: string; suaBoi: string | null; suaLuc: string | null } | null; coTheSuaKetQua: boolean;
  /** N244: tệp `gv_<loai>` của việc (ảnh Mô tả / Kết quả theo `khoi`) — đi cùng lượt đọc khối, không gọi thêm. */
  tep: AttachmentRow[];
  /** CV-M2 (N100, N91) · PR-C (N293): ô "Mô tả việc chính" của việc con — `sos` (lượt) hoặc `xu_ly` (lần xử lý vi phạm) · `tinh_hinh` (chữ GV gửi, N296 — chỉ đọc); người giữ việc chính / Head sửa, việc con chỉ đọc. `khoa` = lý do ô đang khoá. */
  viecChinh: { loai: 'sos' | 'xu_ly' | 'tinh_hinh'; id: number; moTa: string | null; tuDong: boolean; coTheSua: boolean; khoa?: string; /** Chip ngữ cảnh ở đầu panel: mức SOS · bậc xử lý. */ sos?: number | null; bac?: string | null; /** Đợt 72 (N571): tệp của việc chính, chỉ xem. */ tep: AttachmentRow[] } | null;
  /** PR-C: việc Xử lý vi phạm ĐÃ XONG — Mô tả là chữ của lần xử lý này (gửi lại làm `lan` khi sửa). */ lanMoTa?: number; khoaMoTa?: string;
  /** N204 ④ (L16): việc chính Chuyển lớp / Đổi GV (khung `tasks`) chứa việc — web vẽ "‹ Quay lại việc chính". */
  khungChinh: TuyenCha | null;
  /** CV-M2 (N112): số việc con còn mở — việc đã Hoàn thành hiện "còn n việc con". */
  conMo: number;
  /** L61: vi phạm của việc Ý thức (Xử lý vi phạm: cụm chờ xử lý · Đã thực hiện / Trao đổi với PH / bị trả lại: vi phạm của lần xử lý, hoặc vi phạm bị trả lại) — đặt cạnh
      mô tả việc chính như SOS; `traLai` yêu cầu đang mở · `coTheTraLai` người xem bấm Trả lại tại chỗ (CÙNG luật `traLai`). null = không phải việc vi phạm / không xem được Ý thức em. */
  viPham: (ViPhamXuLy & { traLai: TraLaiMo | null; coTheTraLai: boolean })[] | null;
  /** Phần Meeting (loai meeting). */
  meeting?: { phan: PhanMeeting; ten: string; phoiHopId: number | null; /** N282: phần Meeting của lần xử lý vi phạm (thay `phoiHopId`) · lần đó đã thu hồi / huỷ. */ xuLyId: number | null; hetHieuLuc: boolean; /** N509: họp vi phạm gặp PH — false = họp SOS, gặp HV. */ coPh: boolean; trangThai: 'mo' | 'xong' | 'bo'; ngayGio: string | null; /** Đợt 3 · e: giờ họp của phần Xếp lịch (đầu panel Kết quả họp). */ gioHop: string | null; ketQua: string | null;
    xongBoi: string | null; xongLuc: string | null; nhapHoBoi: string | null; coTheLam: boolean;
    /** Họp đã huỷ trong dữ liệu cũ (lý do · ai · lúc) · được Khôi phục họp. */ huy: { lyDo: string | null; nguoi: string | null; luc: string } | null; coTheKhoiPhuc: boolean };
};

export function hanCua(v: Viec): { han: string | null; macDinh: string | null; chon: string | null } {
  const r = v.row;
  if (v.loai === 'nhan_tin') return { han: r.han_chon ?? r.han, macDinh: r.han, chon: r.han_chon ?? null };   // LPB-0: hạn Chủ nhật lúc sinh
  if (v.loai === 'bao_ph') {
    const k = khoangTamDung([v.studentId!])[v.studentId!];
    const l = loaiBaoPh({ phoiHopId: r.phoi_hop_id, phKind: r.ph_kind, lenhChuyenId: r.lenh_chuyen_id, tinhHinhId: r.tinh_hinh_id, nhacNhoId: r.nhac_nho_id });
    return { han: hanBaoPhHieuLuc(r.han, l, k, r.han_chon, r.tao_luc), macDinh: hanBaoPhHieuLuc(r.han, l, k, null, r.tao_luc), chon: r.han_chon ?? null };
  }
  if (v.loai === 'phoi_hop') return { han: hanPhoiHop(r.kind, r.created_at, r.han_chon, r.pb_moc ?? null), macDinh: hanPhoiHop(r.kind, r.created_at, null, r.pb_moc ?? null), chon: r.han_chon ?? null };
  if (v.loai === 'tinh_hinh') {
    const md = hanHoiTinhHinh(ngayTheoGioVN(r.tao_luc) ?? demoToday());
    return { han: r.han ?? null, macDinh: md, chon: r.han && r.han !== md ? r.han : null };
  }
  if (v.loai === 'tra_lai') return { han: r.han_chon ?? r.han, macDinh: r.han, chon: r.han_chon ?? null };
  if (v.loai === 'xu_ly' || v.loai === 'da_thuc_hien' || laKhung(v.loai)) return { han: r.han_chon ?? r.han_luat ?? null, macDinh: r.han_luat ?? null, chon: r.han_chon ?? null };
  /* meeting: hạn mặc định theo dòng Meeting CX ở Case & SOS (PR-63, N91) — `han_chon` chỉ khi người dùng sửa. */
  const md = hanPhanMeeting(r.phan, ngayMeeting(r.tao_luc), r.xu_ly_id != null);
  return { han: r.han_chon ?? md, macDinh: md, chon: r.han_chon ?? null };
}

/** Phần Meeting làm được: người phụ trách · Head / Quản trị / CX · TVV của em / TVV cùng chi nhánh (nhập hộ — Kết quả meeting; Xếp lịch khi chưa BPXL đã là TVV). */
const coTheLamMeeting = (p: Principal, v: Viec) =>
  v.phuTrach.includes(p.userId) || vaiQuanLyLam(p, v.branchId, v.phuTrach) || (laXepLich(v) && laLeadBpxl(p)) || (v.row.phan === 'ket_qua' && coTheGhi(p, { consultant_user_id: v.tvv, student_id: v.studentId!, em_branch: v.row.em_branch ?? null }));

/**
 * CV-M2 (N100, N105 — chủ SP 01/12): loại việc CÓ nút trạng thái "Đang làm" ⇄ "Hoàn thành" (liên phòng ban / ghi kết quả tay). Việc có luồng sẵn (Xử lý vi phạm,
 * Sửa vi phạm, việc khung…) giữ nút của luồng. Việc tay (`tasks`) và việc chính SOS có đường riêng (`mgmttasks`, `sosCha.hoanThanhCha`).
 */
export const LOAI_HOAN_THANH: ReadonlySet<LoaiGiao> = new Set<LoaiGiao>(['bao_ph', 'phoi_hop', 'tinh_hinh', 'meeting', 'nhan_tin']);   // N278 ② (PR-70): bỏ 'da_thuc_hien' — Head duyệt là xong
const XONG: Partial<Record<LoaiGiao, (r: any) => boolean>> = {
  bao_ph: (r) => r.trang_thai === 'xong', tinh_hinh: (r) => r.trang_thai === 'xong', meeting: (r) => r.trang_thai === 'xong', nhan_tin: (r) => r.trang_thai === 'xong',
  /* PR-68 (N278 ①): bước khép theo việc chính (N269 ①) là đã xong — panel hiện Hoàn thành, bấm lại = Mở lại. */
  phoi_hop: (r) => r.status === 'done' || (r.status === 'removed' && r.remove_reason_code === 'system_theo_cha'), da_thuc_hien: (r) => r.status === 'done',
};
export const laXong = (v: Viec): boolean => !!XONG[v.loai]?.(v.row);
/** XM-2 N142: khoá sổ nghĩa vụ (`viecDaXong`) của việc có nút Hoàn thành — tra người phụ trách lúc xong (`viec_xong_nguoi`). */
export const DAU_KHOA_XONG = { bao_ph: 'bao-ph:', phoi_hop: 'phoi-hop-giao-xong:', tinh_hinh: 'yt_hoi_tinh_hinh:' };
export const KHOA_XONG: Partial<Record<LoaiGiao, (v: Pick<Viec, 'id' | 'row'>) => string>> = {
  bao_ph: (v) => `${DAU_KHOA_XONG.bao_ph}${v.id}`, phoi_hop: (v) => `${DAU_KHOA_XONG.phoi_hop}${v.id}`, tinh_hinh: (v) => `${DAU_KHOA_XONG.tinh_hinh}${v.id}`, da_thuc_hien: (v) => `yt_thuc_hien:${v.id}`,
  meeting: (v) => `${v.row.phan === 'xep_lich' ? 'meeting_xep_lich' : 'meeting_ket_qua'}:${v.id}`, nhan_tin: (v) => `nhan_tin:${v.id}`,
};
/** Việc ĐANG xong và người xem là người phụ trách lúc xong — xem panel + mở lại (một câu, chỉ khi cổng thường không qua). */
const lucXongCuaToi = (p: Principal, v: Viec): boolean => laXong(v) && !!KHOA_XONG[v.loai] && laNguoiLucXong(p.userId, KHOA_XONG[v.loai]!(v), v.loai);
/** N83: việc Phối hợp quá hạn mà người xem là GVCN lớp em LÚC HẠN (`lucHanCuaToi` — 0 câu khi chưa quá hạn). */
const lucHanPhoiHop = (p: Principal, v: Viec): boolean => v.loai === 'phoi_hop' && lucHanCuaToi(p, [{ ...v.row, id: v.id }]).has(v.id);
/** N83: việc Ý thức đang mở đã quá hạn mà người xem là GVCN lớp em LÚC HẠN — một câu, chỉ khi cổng thường đã đóng. */
const lucHanYThuc = (p: Principal, v: Viec): boolean => {
  const han: string | null = !v.mo ? null : v.loai === 'tinh_hinh' ? v.row.han : v.row.han_luat;   // cùng hạn hai cổng ghi đọc
  return !!han && han < demoToday() && nguoiLucHan([{ k: 0, sid: v.studentId!, han, mon: null }], demoToday()).get(0) === p.userId;
};
/** Ai bấm được nút trạng thái — CÙNG điều kiện máy chủ kiểm khi lưu ở từng luồng (`requireGhi` Trao đổi với PH · `requireLam` / `requireLamViecYThuc` Ý thức · Meeting · Nhận tin). */
/* `san` (Đợt 74): hai điều nơi gọi đã đọc cho cả tập việc của một Tuyến — không hỏi lại từng việc. */
export function coTheHoanThanh(p: Principal, v: Viec, san?: { lucXong: boolean; lucHan: boolean }): boolean {
  return coTheHoanThanhTheoVai(p, v, san?.lucHan) || (san ? san.lucXong && laXong(v) : lucXongCuaToi(p, v));   // XM-2 N142: người lúc xong mở lại được (việc đang xong)
}
function coTheHoanThanhTheoVai(p: Principal, v: Viec, lucHan?: boolean): boolean {
  const r = v.row;
  const yThuc = () => quanYtCua(p, v) || (r.phu_trach_id != null && r.phu_trach_id === p.userId && conLam(p.userId));
  switch (v.loai) {
    case 'bao_ph': return coTheGhi(p, { ...r, consultant_user_id: v.tvv });
    case 'phoi_hop': return yThuc() || (lucHan ?? lucHanPhoiHop(p, v));   // YT-3 rà PTA (2): CÙNG `requireLam` (N83 người lúc hạn)
    case 'tinh_hinh': case 'da_thuc_hien': return yThuc() || lucHanYThuc(p, v);   // N203 (N83): như `traLoiTinhHinh` (`giuLucHan`) · `daThucHien` (`requireLamViecYThuc`)
    case 'meeting': return r.trang_thai !== 'bo' && coTheLamMeeting(p, v);
    case 'nhan_tin': return v.phuTrach.includes(p.userId) || laLeadBpxl(p) || vaiQuanLyLam(p, v.branchId, v.phuTrach);
    default: return false;
  }
}
/**
 * Phần khối đổi khi bấm nút trạng thái / cần cho nút (CV-M2b, PTA: Hoàn thành chỉ trả phần đổi) — Kết quả đang hiện (khối Kết quả → chữ luồng cũ) · số việc con mở ·
 * lịch sử từ `tu` (dòng mới của lần bấm). MỘT câu cho Kết quả + việc con, MỘT câu lịch sử (khi có `tu`).
 */
export function phanHoanThanh(v: Viec, tu?: string): { ketQua: KhoiGiaoViec['ketQua']; conMo: number; coKhan: boolean; lichSuMoi: KhoiGiaoViec['lichSu'] } {
  const kq = db().prepare(`SELECT (SELECT 1 FROM viec_khan h WHERE h.loai = ?1 AND h.ref_id = ?2) AS khan, k.noi_dung, k.sua_luc, ku.full_name AS sua_ten,
      CASE WHEN ?1 = 'bao_ph' THEN (SELECT l.ghi_chu FROM viec_bao_ph_lan l WHERE l.viec_id = ?2 ORDER BY l.id DESC LIMIT 1) END AS kq_cu,
      (SELECT COUNT(*) FROM tasks t WHERE t.cha_loai = ?1 AND t.cha_id = ?2 AND t.progress NOT IN ('done', 'stopped')) AS con_mo
    FROM (SELECT 1) x LEFT JOIN viec_ket_qua k ON k.loai = ?1 AND k.ref_id = ?2 LEFT JOIN users ku ON ku.id = k.sua_boi`).get(v.loai, v.id) as any;
  const cu = kq.noi_dung == null ? ketQuaCu(v.loai, { ...v.row, kq_cu: kq.kq_cu }) : null;
  const lan = tu ? db().prepare(`SELECT l.truong, l.cu, l.moi, l.luc, u.full_name AS nguoi, ${THAY_SQL('l.boi', 'l.luc')} FROM viec_giao_lan l LEFT JOIN users u ON u.id = l.boi
      WHERE l.loai = ?1 AND l.ref_id = ?2 AND l.luc >= ?3 AND l.truong != 'lam_thay' ORDER BY l.luc, l.id`).all(v.loai, v.id, tu) as any[] : [];
  return {
    ketQua: kq.noi_dung != null ? { noiDung: chuHeThong(kq.noi_dung), suaBoi: kq.sua_ten ?? null, suaLuc: kq.sua_luc ?? null } : cu ? { noiDung: cu, suaBoi: null, suaLuc: null } : null,
    conMo: kq.con_mo, coKhan: !!kq.khan,
    lichSuMoi: lan.map((l) => ({ truong: l.truong, cu: chuHeThong(l.cu ?? null), moi: l.moi ?? null, cuTen: null, moiTen: null, nguoi: l.nguoi ?? null, luc: l.luc, ...(l.thay && { thay: l.thay }) })),
  };
}
/** Chữ Kết quả của luồng cũ — khối Kết quả chưa ghi thì đọc như ghi chú (Meeting kết quả · trả lời tình hình · ghi chú xác nhận Phối hợp · lần báo PH cuối). */
export const ketQuaCu = (loai: LoaiGiao, r: any): string | null =>
  (loai === 'meeting' ? r.ket_qua : loai === 'tinh_hinh' ? r.tra_loi : loai === 'phoi_hop' ? r.note : loai === 'bao_ph' ? r.kq_cu : null) ?? null;

/**
 * N244: quyền tệp `gv_<loai>` (ảnh Mô tả / Kết quả) — xem = cổng đọc việc (`requireDoc`; `sos` = việc chính SOS, id lượt: cổng tuyến Phối hợp như bình luận);
 * thêm / gỡ = người sửa được Mô tả hoặc Kết quả / làm được việc (CÙNG cờ của khối); `sos`: GVCN · Head (`chaSua`).
 */
export function giaoViecOwnerAccess(loai: string, id: number) {
  if (loai === 'sos') return {
    requireView: (p: Principal) => kiemDocTuyen(p, { loai: 'phoi_hop', khoa: String(id) }),
    requireEdit: (p: Principal) => { chaSua(p, id); },
  };
  const l = docLoai(loai);
  return {
    requireView: (p: Principal) => requireDoc(p, docViec(l, id)),
    requireEdit: (p: Principal) => {
      const g = xemGiaoViec(p, l, id);
      if (!g.coTheSuaMoTa && !g.coTheSuaKetQua && !g.hoanThanh?.coThe && !g.meeting?.coTheLam) throw forbidden('Chỉ người làm, người giao, Head hoặc Quản trị thêm / gỡ được ảnh của việc này.');
    },
  };
}

/**
 * Đợt 72 (N571): tệp của việc chính (lần xử lý · vi phạm · SOS · tình hình) mở được khi đang GIỮ việc con hiện đúng tệp đó — kể cả người được giao tay ngoài phạm vi HV.
 * Hỏi lại chính khối của việc con (`xemGiaoViec`): tệp không hiện ở đó thì không mở. Chỉ gọi khi cửa thường (`ownerAccess`) từ chối.
 * Đợt 76b (N581 câu 11): + người theo dõi việc báo PH thì mở được tệp Tình hình học tập hiện ở đó (gỡ, thêm vẫn theo `requireEdit`).
 * N573: + việc con giao tay — ảnh ô Mô tả của việc chính ngay trên nó (`moTaChinhCua`), không tệp Kết quả. Việc chính là việc giao tay: `quyenXem` đã cho người giữ việc con.
 */
export function docTepQuaViecCon(p: Principal, tep: { id: number; owner_type: string; owner_id: number; khoi?: string | null }): boolean {
  if (tep.owner_type.startsWith('gv_') && tep.khoi !== 'ket_qua' && db().prepare(`SELECT 1 FROM tasks WHERE cha_loai = ? AND cha_id = ? AND assignee_user_id = ? AND source_type IS NOT 'tuyen' AND tuyen_loai IS NULL LIMIT 1`)
    .get(tep.owner_type.slice(3), tep.owner_id, p.userId)) return true;
  const viec = db().prepare(`WITH lan AS (SELECT ?2 AS id WHERE ?1 = 'discipline_measure' UNION SELECT measure_id FROM measure_violations WHERE ?1 = 'violation' AND violation_id = ?2),
      ph AS (SELECT id, phu_trach_id FROM sos_coordination_actions WHERE ?1 = 'gv_sos' AND attempt_id = ?2)
    SELECT 'bao_ph' AS loai, id AS id FROM viec_bao_ph WHERE phu_trach_id = ?3 AND (measure_id IN (SELECT id FROM lan) OR bao_lai_cua IN (SELECT id FROM lan) OR phoi_hop_id IN (SELECT id FROM ph)
      OR (?1 = 'violation' AND nhac_nho_id = ?2) OR (?1 = 'gv_tinh_hinh' AND tinh_hinh_id = ?2))
    UNION ALL SELECT 'meeting', id FROM meeting_phan WHERE phu_trach_id = ?3 AND (xu_ly_id IN (SELECT id FROM lan) OR phoi_hop_id IN (SELECT id FROM ph))
    UNION ALL SELECT 'phoi_hop', id FROM ph WHERE phu_trach_id = ?3
    UNION ALL SELECT 'bao_ph', b.id FROM viec_bao_ph b JOIN viec_theo_doi t ON t.loai = 'bao_ph' AND t.ref_id = b.id AND t.user_id = ?3 WHERE ?1 = 'gv_tinh_hinh' AND b.tinh_hinh_id = ?2 AND b.phu_trach_id IS NOT ?3`).all(tep.owner_type, tep.owner_id, p.userId) as { loai: LoaiGiao; id: number }[];
  return viec.some((v) => { if (!docDuoc(p, docViec(v.loai, v.id))) return false; const g = xemGiaoViec(p, v.loai, v.id); return [...(g.viecChinh?.tep ?? []), ...(g.viPham ?? []).flatMap((x) => x.tep ?? [])].some((x) => x.id === tep.id); });
}

/** N251 ① (`GET /my-work/mo`): mở việc theo khoá — CÙNG cổng đọc `requireDoc` của panel, chỉ phần đủ dựng dòng (không dựng khối: panel tự đọc). */
export function docViecMo(p: Principal, loai: LoaiGiao, id: number): { studentId: number | null; tenEm: string; tieuDe: string; row: any; xong: { ngay: string; nguoi: string | null } | null } {
  const v = docViec(loai, id);
  requireDoc(p, v);
  /* PR-49 ⑥ (K8): việc đã xong mở từ lối khác (người khác, Tuyến, chuông) — ngày + người lúc xong từ sổ (`viec_xong_nguoi`) để panel có dòng "Hoàn thành …". Một câu, chỉ việc đã xong. */
  const k = laXong(v) ? KHOA_XONG[v.loai]?.(v) : undefined;
  const lx = k ? db().prepare('SELECT x.xong, u.full_name AS ten FROM viec_xong_nguoi x LEFT JOIN users u ON u.id = x.nguoi WHERE x.khoa = ?').get(k) as { xong: string; ten: string | null } | undefined : undefined;
  return { studentId: v.studentId, tenEm: v.tenEm, tieuDe: v.tieuDe, row: v.row, xong: lx ? { ngay: lx.xong, nguoi: lx.ten } : null };
}

/** Cả lượt đọc một bộ nhớ: đường ghi trả khối về (ngoài GET) không đọc lại cùng câu quyền. */
export function xemGiaoViec(p: Principal, loai: LoaiGiao, id: number): KhoiGiaoViec {
  return trongBoNho(() => dungKhoi(p, loai, id, cuaGiaoViec(p, loai, id)));
}
/** Đọc việc + kiểm quyền đọc (`requireDoc`). */
function cuaGiaoViec(p: Principal, loai: LoaiGiao, id: number): Viec {
  const v = docViec(loai, id);
  if (loai === 'bao_ph') napTruocPhamVi([v.studentId]);   // Đợt 28b: quyền theo em một câu (chỉ GET)
  requireDoc(p, v);
  return v;
}

/** Trường lịch sử chỉ mang người / ngày (không chữ tự do) — khối chỉ đọc không quyền nội dung vẫn giữ nguyên. */
const LICH_SU_KHONG_CHU = new Set(['phu_trach', 'theo_doi', 'han', 'han_tinh_lai', 'khan']);
/**
 * N152 (chủ SP 07/12): người xem được TUYẾN mà không đọc được việc (`requireDoc`) — khối CHỈ ĐỌC: thông tin + lịch sử, mọi cờ làm / sửa tắt. Chữ tự do (mô tả,
 * kết quả, lý do, chữ trong lịch sử, tên việc con) chỉ khi bước đó trong tuyến cho người xem đọc nội dung (`docNd`: quyền đọc nội dung bước — xem Ý thức em hoặc quyền riêng của bước, KHÔNG nhánh dòng PH; `xemViecQuaTuyen` tính).
 * CHỈ gọi sau cổng tuyến (`xemViecQuaTuyen`: xem được khung + việc là bước của tuyến). Đường ghi không đổi: vẫn `requireDoc` + quyền làm → người chỉ xem 403.
 */
export function xemGiaoViecChiDoc(p: Principal, loai: LoaiGiao, id: number, o: { ten: string; docNd: boolean; /** Chỉ nhờ việc con (`chiNhoCon`): tên máy / tên riêng có thể mang mức xử lý. */ kin?: boolean }): KhoiGiaoViec & { chiXem: true; /** Người xem không được đọc nội dung → web bỏ hẳn khối Mô tả / Kết quả. */ khongDoc?: true } {
  const v = docViec(loai, id);
  const g = dungKhoi(p, loai, id, v);
  const nd = o.docNd;
  return { ...g, chiXem: true, tieuDe: o.ten, ...(o.kin ? { tenMay: o.ten, tenRieng: null } : {}),
    coTheSuaHan: false, deNghiHan: false, coTheDoiNguoi: false, coTheSuaTheoDoi: false, hoanTacDuoc: false, coTheSuaMoTa: false, coTheSuaTen: false, coTheKhan: false,   // `quanViecCon` giữ: người giữ việc chính thêm việc con ở bước của người khác (N289 c)
    coTheSuaKetQua: false, hoanThanh: g.hoanThanh && { ...g.hoanThanh, coThe: false },
    tep: [],   // N244: tải tệp qua cổng đọc việc (`requireDoc`) — người chỉ xem qua tuyến không mở được ảnh, nên không liệt kê
    viecChinh: g.viecChinh && { ...g.viecChinh, coTheSua: false, ...(nd ? {} : { moTa: null, tep: [] }) },
    viPham: nd ? g.viPham && g.viPham.map((x) => ({ ...x, coTheTraLai: false })) : null, moTaTuDong: nd ? g.moTaTuDong : null,
    ...(g.meeting ? { meeting: { ...g.meeting, coTheLam: false, coTheKhoiPhuc: false, ...(nd ? {} : { ketQua: null, huy: g.meeting.huy && { ...g.meeting.huy, lyDo: null } }) } } : {}),
    ...(nd ? {} : { khongDoc: true as const, moTa: null, ketQua: null, viecCon: g.quanViecCon ? g.viecCon : [], hanDeNghi: g.hanDeNghi && { ...g.hanDeNghi, lyDo: null },
      lichSu: g.lichSu.map((l) => (LICH_SU_KHONG_CHU.has(l.truong) ? l : { ...l, cu: null, moi: null })) }) };
}

const docTheoDoiViec = (loai: LoaiGiao, id: number, cn: number | null) => db().prepare(`SELECT t.user_id, t.nguon, u.full_name,
      (SELECT group_concat(r.key) FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = t.user_id AND ur.status = 'active' AND (ur.branch_id IS NULL OR ur.branch_id IS ?3)) AS vai
    FROM viec_theo_doi t LEFT JOIN users u ON u.id = t.user_id WHERE t.loai = ?1 AND t.ref_id = ?2 AND t.nguon != 'qua_han' ORDER BY t.id`).all(loai, id, cn) as any[];
const docMoTaViec = (loai: LoaiGiao, id: number) => db().prepare(`SELECT (SELECT 1 FROM viec_khan k WHERE k.loai = ?1 AND k.ref_id = ?2) AS khan, m.noi_dung, m.sua_luc, u.full_name,
      kq.noi_dung AS kq, kq.sua_luc AS kq_luc, ku.full_name AS kq_ten,
      CASE WHEN ?1 = 'bao_ph' THEN (SELECT l.ghi_chu FROM viec_bao_ph_lan l WHERE l.viec_id = ?2 ORDER BY l.id DESC LIMIT 1) END AS kq_cu, ${DE_NGHI_HAN_SQL('?1', '?2')} AS de_nghi, ${BO_TUYEN_SQL(loai)} AS bo_tuyen
      FROM (SELECT 1) x LEFT JOIN viec_mo_ta m ON m.loai = ?1 AND m.ref_id = ?2 LEFT JOIN users u ON u.id = m.sua_boi
      LEFT JOIN viec_ket_qua kq ON kq.loai = ?1 AND kq.ref_id = ?2 LEFT JOIN users ku ON ku.id = kq.sua_boi`).get(loai, id) as any;
const docLanGiao = (loai: LoaiGiao, id: number) => db().prepare(
    `SELECT l.truong AS truong, l.cu AS cu, l.moi AS moi, l.luc AS luc, u.full_name AS nguoi, ${THAY_SQL('l.boi', 'l.luc')} FROM viec_giao_lan l LEFT JOIN users u ON u.id = l.boi WHERE l.loai = ?1 AND l.ref_id = ?2 AND l.truong != 'lam_thay'
     UNION ALL SELECT CASE h.mac_dinh WHEN 2 THEN 'han_tinh_lai' ELSE 'han' END, h.han_cu || COALESCE(' ' || h.gio_cu, ''), NULLIF(h.han_moi, '') || COALESCE(' ' || h.gio_moi, ''), h.luc, u.full_name, ${THAY_SQL('h.boi', 'h.luc')} FROM viec_han_lan h LEFT JOIN users u ON u.id = h.boi WHERE h.loai = ?1 AND h.viec_id = ?2
     ORDER BY 4`,
  ).all(loai, id) as any[];
/** Việc con giao tay của việc (`cua` = 1) và, Đợt 74, của khung việc chính `khung`: cùng câu mang dữ liệu quyền Hoàn thành từng việc con (`r`) với người xem. */
const docViecCon = (p: Principal, loai: LoaiGiao, id: number, khung: number | null) => {
  const cau = (cua: number, dk: string) => `SELECT ${cua} AS cua, t.id AS id, t.title, t.due_date, t.progress, u.full_name, 'mgmt' AS loai, ${HT_TAY_SQL('t', '?3')} AS r FROM tasks t LEFT JOIN users u ON u.id = t.assignee_user_id WHERE ${dk}`;
  return db().prepare(`${cau(1, 't.cha_loai = ?1 AND t.cha_id = ?2')} UNION ALL ${cau(0, 't.parent_task_id = ?4')} ORDER BY id`).all(loai, id, p.userId, khung) as any[];
};
/**
 * Đợt 28b: gửi trước câu đọc không chờ nhau của `xemGiaoViec` cho việc Trao đổi với PH, sau khi người xem qua cổng (`docNguon` là các vế của `requireDoc` chỉ cần dòng việc:
 * đúng thì khỏi chờ `docViec` tính người giữ). `nhe`: việc mới có dòng gốc (chưa tính người giữ) — đủ cho các hàm chỉ đọc `row`, học viên, TVV, chi nhánh.
 */
export function docTruocGiaoViec(p: Principal, loai: LoaiGiao, id: number): void {
  if (loai !== 'bao_ph') return;
  const dong = () => { const r = dongViecBaoPh(id); if (!r) throw notFound('Không tìm thấy việc.'); return r; };
  const nhe = () => { const r = dong(); return { loai, id, row: r, studentId: r.student_id, tvv: r.tvv ?? null, branchId: r.em_branch ?? null, gvcn: null, macDinh: [], phuTrach: [], mo: r.trang_thai === 'mo' } as unknown as Viec; };
  const nheQ = () => { const v = nhe(); napTruocPhamVi([v.studentId]); return v; };
  const du = () => { const v = docViec(loai, id); napTruocPhamVi([v.studentId]); return v; };
  const lanXl = () => { const v = nheQ(), r = v.row; return !r.attempt_id && viPhamCuaViec(p, loai, v) ? { id: (r.measure_id ?? r.bao_lai_cua) as number | null, student_id: v.studentId!, status: r.xu_ly_status } : null; };
  docTruocSauCong(() => { if (!docNguon(p, nheQ())) cuaGiaoViec(p, loai, id); }, () => [() => xemGiaoViec(p, loai, id), () => gvcnCuaEm(dong().student_id, demoToday()), () => docTheoDoiViec(loai, id, nhe().branchId), () => docMoTaViec(loai, id), () => docLanGiao(loai, id), () => { const v = nhe(); docViecCon(p, loai, id, v.row.attempt_id ? null : khungChinh(loai, v)?.id ?? null); }, () => tepCuaNhieu(`gv_${loai}`, [id]),
    () => macDinhCua(nhe()), () => khoangTamDung([dong().student_id]), () => coTheHoanThanh(p, du()),
    () => { const v = du(); if (conSua(v) && coTheDoiNguoi(p, v)) timGhiDao(db(), LOAI_GHI_DAO, BANG[loai], id); },
    ...docChaCuaLuot(() => dong().attempt_id, p, () => false), () => { const v = nhe(), k = khungChinh(loai, v); if (k && !v.row.attempt_id) nguoiViecChinh([k.id]); },
    () => viPhamCuaViec(p, loai, nheQ()), () => { const v = nheQ(); tepViecChinh(chuTepViecCon(loai, v, viPhamCuaViec(p, loai, v))); }, () => { const v = nheQ(), ds = xemYThucHv(p, v.studentId!) ? viPhamGoc(loai, v) : []; docPhCuaViPham(p, ds.map((x) => x.id), { consultant_user_id: v.tvv, student_id: v.studentId! }); }, () => { const v = nheQ(), l = lanXl(); if (l?.id && v.row.vi_pham_them != null) viPhamXuLy(l.id); },
    ...docQuyenMoTaLan(p, () => { const l = lanXl(); return l?.id ? { ...l, id: l.id } : null; }),
    () => { const r = dong(); if (r.trang_thai === 'mo' && r.han_chon && r.phoi_hop_id) deNghiBoCua([r.phoi_hop_id]); }],
  [() => dong().tvv && vaiTvvConHieuLuc()]);
}

/** Phần Xếp lịch họp: người giữ là CVXL — N606: khối mang chữ GVCN ghi ở lần xử lý (chỉ đọc), không vi phạm, không tệp, không bậc của HV. */
const laPhanXepLich = (v: Viec) => v.loai === 'meeting' && v.row.phan === 'xep_lich';
function dungKhoi(p: Principal, loai: LoaiGiao, id: number, v: Viec): KhoiGiaoViec {
  const r = v.row, gioHan = gioHanLo();
  /* GV-3 (PTA chốt): nhãn chip theo VAI ở chi nhánh của việc (không theo nguồn) — vai đọc TRONG cùng câu (một câu con mỗi dòng theo dõi, đi chỉ mục user_roles). */
  /* KHAN (N84): cờ Khẩn cấp đọc CÙNG câu mô tả (luôn một dòng; mô tả null khi chưa có). */
  /* CV-M2: khối Kết quả (+ lần báo PH cuối cho chữ cũ) đọc CÙNG câu — 0 câu thêm. */
  const cuHet = conDotTruoc(v), mt = { ...docMoTaViec(loai, id), ...(cuHet && { khan: null, noi_dung: null, sua_luc: null, full_name: null, kq: null }) };
  const lan = cuHet ? [] : docLanGiao(loai, id);
  const boT = nguoiBoTuyen(mt.bo_tuyen, loai);   // Đợt 60a: đã bỏ theo dõi cả tuyến ở tab
  const tdTat = cuHet ? [] : docTheoDoiViec(loai, id, v.branchId), td = tdTat.filter((t) => !boT.dong.has(t.user_id));   // PR-B: báo quá hạn không hiện ở ô Theo dõi
  /* PTA 28/11 (a), N494 ②: người theo dõi mặc định — tính khi đọc (`lan` sắp cũ → mới), kể cả việc khung chưa giao; chưa có dòng `viec_theo_doi` thì thêm vào danh sách. */
  const boLs = daBoTheoLichSu(lan), daBo = (u: number) => boT.md.has(u) || boLs(u);
  const md = macDinhCua(v, daBo, true).filter((x) => !tdTat.some((t) => t.user_id === x.u));
  /* Việc con của "SOS · {HV}" (Phối hợp GVCN · phần Meeting · Trao đổi với PH của lượt): việc chính đọc khi mở panel (một việc, `chaCuaLuot`): mô tả, người theo dõi (N494 ①).
     Khung Chuyển lớp / Đổi GV: người của việc chính +1 câu. */
  const cha = (loai === 'phoi_hop' || loai === 'meeting' || loai === 'bao_ph') && r.attempt_id ? chaCuaLuot([r.attempt_id], p).get(r.attempt_id) : undefined;
  const khung = cha ? null : khungChinh(loai, v);
  const nguoiChinh = cha ? nguoiCuaCha(cha) : khung ? nguoiViecChinh([khung.id]).get(khung.id)?.ds ?? [] : [];
  const ids = new Set<number>([...md.map((x) => x.u), ...nguoiChinh.filter((x) => !x.ten).map((x) => x.id), ...v.phuTrach, ...v.macDinh, ...(r.giao_boi ? [r.giao_boi] : []), ...(r.xong_boi ? [r.xong_boi] : []), ...(r.nhap_ho_boi ? [r.nhap_ho_boi] : []),
    ...lan.filter((l) => l.truong === 'phu_trach' || l.truong === 'theo_doi').flatMap((l) => [l.cu, l.moi]).filter(Boolean).map(Number)]);
  const tenCua = new Map<number, string>((db().prepare(`SELECT id, full_name FROM users WHERE id IN (${DS_JSON})`).all(JSON.stringify([...ids])) as any[]).map((u) => [u.id, u.full_name]));
  const nguoi = (uid: number): Nguoi => ({ id: uid, ten: tenCua.get(uid) ?? null });
  const tenSo = (s: string | null) => (s && /^\d+$/.test(s) ? tenCua.get(Number(s)) ?? null : null);
  const h = hanCua(v);
  const deNghi = chiDeNghiHan(p, v);
  const doiDuoc = conSua(v) && coTheDoiNguoi(p, v);   // chủ SP 09/12 chiều: việc đã xong vẫn đổi người
  /* TUYEN-1: Xử lý vi phạm / việc khung — đợt ĐANG MỞ chưa có dòng → không hiện việc con của đợt trước. N283: việc đã xong thì hiện đủ (thêm việc con sau khi xong). */
  const chuaCo = (loai === 'xu_ly' || laKhung(loai)) && v.mo && r.trang_thai !== 'mo';
  const dongCon = chuaCo && !khung ? [] : docViecCon(p, loai, id, khung?.id ?? null), gan = ganTuDong(p, dongCon);   // Đợt 74: ô tròn của việc con, cùng câu
  const con = (chuaCo ? [] : dongCon.filter((t) => t.cua)).map((t) => ({ id: t.id as number, ten: chuHeThong(t.title as string), nguoi: t.full_name ?? null, han: t.due_date ?? null, gio: gioHan('van_hanh', t.id, t.due_date), tienDo: t.progress as string })).map(gan);
  const gd = doiDuoc ? timGhiDao(db(), LOAI_GHI_DAO, BANG[loai], id) : null;
  const coHt = LOAI_HOAN_THANH.has(loai);
  const htDuoc = coHt && coTheHoanThanh(p, v);
  const kqCu = coHt ? ketQuaCu(loai, { ...r, kq_cu: mt.kq_cu }) : null;
  const viPhamDoc = viPhamCuaViec(p, loai, v);
  /* Đợt 72 (N571): việc con mang luôn tệp của việc chính (lần xử lý · từng vi phạm · SOS · tình hình) — MỘT câu. */
  const lanTep: number | null = viPhamDoc && LOAI_KEM_TEP.has(loai) ? nguonViPham(loai, v).mid : null;
  const tepCua = tepViecChinh(chuTepViecCon(loai, v, viPhamDoc), !!r.th_tl);   // chữ là câu trả lời của GVCN thì tệp cũng của câu trả lời
  const viPham = viPhamDoc && LOAI_KEM_TEP.has(loai) ? viPhamDoc.map((x) => { const tep = tepCua('violation', x.id, lanTep); return { ...x, tep, soTep: tep.length }; }) : viPhamDoc;
  /* N187: Trao đổi với PH — tên lưu lúc sinh + quyết định của lần xử lý nguồn (một câu, chỉ khi mở panel). */
  /* N174: bậc — Xử lý vi phạm: bậc kế · Đã thực hiện: lần này (kèm quyết bậc) · Trao đổi với PH, họp: tên trần trong dòng mặc định. */
  const cauPh = r.md_cau ? JSON.parse(r.md_cau) as CauPh : null;
  const bac = !viPham?.length ? null : cauPh?.khongNang && !cauPh.lai ? TEN_KHONG_NANG : loai === 'xu_ly' ? (r.bac_ke ? `${nhanLoaiXuLy(r.bac_ke, null)} (bậc kế)` : null)
    : loai === 'da_thuc_hien' ? nhanCoQuyetBac(nhanLoaiXuLy(r.kind, r.ten_lan), r) : loai === 'bao_ph' ? (r.nhan ? bacNgan(r.nhan_nay ?? r.nhan) : null) : loai === 'meeting' && r.xl_kind ? nhanLoaiXuLy(r.xl_kind, r.xl_ten ?? null) : null;
  /* N174: Xử lý vi phạm / Đã thực hiện giữ câu lập sẵn kể vi phạm; PR-C: loại khác một dòng mặc định (`dongMacDinh`). */
  const lanXong = loai === 'xu_ly' && !v.mo ? lanCuaViecXong(id) : null, vpXong = lanXong && viPhamXuLy(lanXong.id);
  const ghiChuDt = loai === 'da_thuc_hien' && viPham?.length ? ghiChuNguoiGo(r, viPham.map((x) => x.ten)) : '';   // N313: chữ GVCN người gõ (câu máy tự ghi lọc ra)
  const moTaTuDong = lanXong && vpXong?.length ? moTaViPham(vpXong, tenLanXuLy(lanXong.kind, lanXong.custom_name, lanXong.khongNang), null, lanXong.kind, lanXong.khongNang)
    : loai === 'xu_ly' || loai === 'da_thuc_hien' ? (viPham?.length ? moTaViPham(viPham, bac, ghiChuDt || null, loai === 'xu_ly' ? r.bac_ke ?? null : undefined) : null)
    : dongMacDinh({ loai, id, row: r, tieuDe: v.tenMay ?? v.tieuDe, tenEm: v.tenEm, sos: cha, soVp: viPham?.length ?? null, bac,
      giu: v.phuTrach[0] ?? null, giaoTay: !!v.pt, tenGiu: v.phuTrach.length ? nguoi(v.phuTrach[0]).ten : null, gvcn: v.gvcn, tvv: v.tvv, cn: v.branchId });
  /* PR-C: việc con của một lần xử lý — chữ GVCN của lần đó (chỉ chữ gốc, Bậc ở chip). Việc Xử lý đã xong: Mô tả = chữ của lần. */
  const lanXl = laPhanXepLich(v) ? null : loai === 'bao_ph' ? r.measure_id ?? r.bao_lai_cua ?? null : loai === 'meeting' ? r.xu_ly_id ?? null : null;
  /* Việc bổ sung (N159) chỉ mang vi phạm thêm: tên so với câu máy phải đủ cả lần. */
  const tenVp = (viPham && lanXl && r.vi_pham_them != null ? viPhamXuLy(lanXl) : viPham ?? []).map((x) => x.ten);
  const chuLan = lanXl && r.mt_kind ? chuCuaLan({ kind: r.mt_kind, custom_name: r.mt_ten ?? r.xl_ten ?? null, note: r.mt_note ?? null, tay: r.mt_tay ?? null }, tenVp) : lanXong ? chuCuaLan(lanXong, vpXong!.map((x) => x.ten)) : null;
  const chuXepLich = laPhanXepLich(v) && r.xu_ly_id && r.mt_kind ? chuCuaLan({ kind: r.mt_kind, custom_name: r.mt_ten ?? r.xl_ten ?? null, note: r.mt_note ?? null, tay: r.mt_tay ?? null }, (JSON.parse(r.vp_lan) as any[]).map(tenMayViPham)) : null;
  const qLan = lanXong ? quyenMoTaLan(p, lanXong) : null;
  const phBo = v.mo && h.chon ? (loai === 'phoi_hop' ? id : loai === 'bao_ph' || loai === 'meeting' ? r.phoi_hop_id ?? null : null) : null;   // Đề nghị bỏ luôn đặt hạn chọn → việc khác không thêm câu
  return {
    ...((phBo != null && deNghiBoCua([phBo]).has(phBo)) || (loai === 'phoi_hop' && r.status === 'removed' && r.remove_reason_code === LY_DO_CHO_DUYET_BO) ? { choBo: true as const } : {}),   // + N434: bước chờ duyệt bỏ
    ...(loai === 'phoi_hop' && laChonBuoc(r.kind) ? { chonBuoc: r.attempt_id as number } : {}),
    moTaTuDong,
    tep: tepCuaNhieu(`gv_${loai}`, [id]).get(id) ?? [],
    /* N187: chữ GV ghi trong Mô tả lập sẵn (tên + mô tả vi phạm) — web đoán ngôn ngữ trên phần này để hiện nút Dịch (cả đoạn có khung chữ Việt của máy). */
    /* N313: Mô tả lập sẵn không còn kể chữ GV → chỉ ghi chú GVCN người gõ (Đã thực hiện); không có thì không nút Dịch ở Mô tả (nút Dịch từng dòng vi phạm giữ). */
    chuGv: ghiChuDt ? [ghiChuDt] : undefined,
    hoanThanh: coHt ? { xong: laXong(v), coThe: htDuoc && !(loai === 'meeting' && hetHieuLuc(r)) && !daRutBaoPh(r), ...(daRutBaoPh(r) && { daRut: true as const }) } : null,   // N282: lần xử lý đã thu hồi → phần họp đã xong không mở lại (`moLaiPhanMeeting` 409), Kết quả vẫn sửa được
    ketQua: mt.kq != null ? { noiDung: chuHeThong(mt.kq), suaBoi: mt.kq_ten ?? null, suaLuc: mt.kq_luc ?? null } : kqCu ? { noiDung: kqCu, suaBoi: null, suaLuc: null } : null,
    coTheSuaKetQua: htDuoc,
    viecChinh: laPhanXepLich(v) ? (chuXepLich ? { loai: 'xu_ly', id: r.xu_ly_id, moTa: chuXepLich, tuDong: false, coTheSua: false, tep: [] } : null) : cha ? { loai: 'sos', id: cha.attemptId, moTa: cha.moTa, tuDong: cha.moTaTuDong, coTheSua: cha.coTheSua, sos: cha.sos ?? null, tep: tepCua('gv_sos', cha.attemptId) }
      : lanXl && viPham ? { loai: 'xu_ly', id: lanXl, moTa: chuLan ?? moTaViPham(viPham, bac, null, r.mt_kind ?? r.xl_kind ?? null, r.mt_kn ?? cauPh?.khongNang), tuDong: chuLan == null, bac, tep: tepCua('discipline_measure', lanXl), ...quyenMoTaLan(p, { id: lanXl, student_id: v.studentId!, status: loai === 'meeting' ? r.xl_status : r.xu_ly_status }) }
        : loai === 'bao_ph' && r.tinh_hinh_id != null && r.th_nd ? { loai: 'tinh_hinh', id: r.tinh_hinh_id, moTa: r.th_nd, tuDong: false, coTheSua: false, tep: tepTinhHinh(p, r, v.branchId, tepCua('gv_tinh_hinh', r.tinh_hinh_id)) } : null,
    ...(lanXong ? { lanMoTa: lanXong.id, ...(qLan!.khoa ? { khoaMoTa: qLan!.khoa } : {}) } : {}),
    khungChinh: khung && ganHtCha(khung, gan),
    conMo: con.filter((c) => c.tienDo !== 'done' && c.tienDo !== 'stopped').length,
    viPham,
    loai, id, tieuDe: v.tieuDe, studentId: v.studentId, mo: v.mo, branchId: v.branchId,
    phuTrach: v.phuTrach.map(nguoi), macDinh: v.macDinh.map(nguoi), duocGiao: !!v.pt,
    giaoBoi: v.pt && r.giao_boi ? nguoi(r.giao_boi) : null, giaoLuc: v.pt ? r.giao_luc ?? null : null,
    han: h.han, gio: gioHan(loai, id, h.han), hanMacDinh: h.macDinh, hanChon: h.chon, coTheSuaHan: coTheSuaHan(p, v) && !deNghi, deNghiHan: deNghi, hanDeNghi: docDeNghiHan(mt.de_nghi, p.userId),
    hanTinhLai: (() => { const c = lan.filter((l) => l.truong === 'han' || l.truong === 'han_tinh_lai').at(-1); return c?.truong === 'han_tinh_lai' && c.moi === h.chon; })(),
    /* GV-3 (rà PTA): người đang phụ trách (kể cả người theo luật khi việc về mặc định) không hiện là người theo dõi việc của chính mình — dòng giữ trong bảng
       (giao đi lần nữa thì hiện lại; Hoàn tác cần dòng còn nguyên), chỉ lọc khi đọc. Tab Đang theo dõi đã bỏ việc của mình (`viecTheoDoi`). */
    theoDoi: [...td.filter((t) => !v.phuTrach.includes(t.user_id)).map((t) => ({ id: t.user_id, ten: t.full_name ?? null, nguon: t.nguon, vai: vaiTheoDoi(v, t) })),
      ...md.map((x) => ({ id: x.u, ten: tenCua.get(x.u) ?? null, nguon: 'mac_dinh', vai: x.k as VaiTheoDoi })),
      ...themTuChinh(nguoiChinh, [...td.map((t) => t.user_id as number), ...md.map((x) => x.u), ...v.phuTrach], daBo, (u) => tenCua.get(u) ?? null)],
    toiTheoDoi: (td.some((t) => t.user_id === p.userId) || md.some((x) => x.u === p.userId)) && !v.phuTrach.includes(p.userId),
    coTheDoiNguoi: doiDuoc, coTheSuaTheoDoi: coTheSuaTheoDoi(p, v), hoanTacDuoc: !!gd,
    ...(v.phuTrach.length && !v.phuTrach.includes(p.userId) && (v.macDinh.includes(p.userId) || lan.some((l) => l.truong === 'phu_trach' && l.cu === String(p.userId)))
      ? { daGiaoCho: v.phuTrach.map((u) => tenCua.get(u) ?? '').filter(Boolean).join(', ') } : {}),
    moTa: loai === 'tinh_hinh' ? { noiDung: r.noi_dung ?? '', suaBoi: null, suaLuc: r.sua_luc ?? r.tao_luc }   // N137: Mô tả = câu hỏi
      : lanXong ? (chuLan ? { noiDung: chuLan, suaBoi: lanXong.tay != null ? mt.full_name ?? null : null, suaLuc: mt.sua_luc ?? '' } : null)
        : mt.noi_dung != null ? { noiDung: mt.noi_dung, suaBoi: mt.full_name ?? null, suaLuc: mt.sua_luc } : null, coTheSuaMoTa: qLan ? qLan.coTheSua : coTheSuaMoTa(p, v), viecCon: con,
    ...tenKhoi(v), coTheSuaTen: nhuNguoiGiu(p, v),
    ...coTheoTrangThai(p, v, !!mt.khan),
    lichSu: lan.map((l) => ({ truong: l.truong, cu: chuHeThong(l.cu ?? null), ...(l.thay && { thay: l.thay }), moi: l.moi ?? null, cuTen: CHU_LICH_SU.has(l.truong) ? null : tenSo(l.cu), moiTen: CHU_LICH_SU.has(l.truong) ? null : tenSo(l.moi),   /* VH-1b: mô tả "12" không phải id người */ nguoi: l.nguoi ?? null, luc: l.luc })),
    ...(loai === 'meeting' ? { meeting: {
      phan: r.phan, ten: tenHop(r.phan, r.xu_ly_id != null), phoiHopId: r.phoi_hop_id ?? null, xuLyId: r.xu_ly_id ?? null, hetHieuLuc: hetHieuLuc(r), coPh: r.xu_ly_id != null, trangThai: r.trang_thai, ngayGio: r.ngay_gio ?? null, gioHop: r.gio_hop ?? null, ketQua: r.ket_qua ?? null,
      xongBoi: r.xong_boi ? tenCua.get(r.xong_boi) ?? null : null, xongLuc: r.xong_luc ?? null, nhapHoBoi: r.nhap_ho_boi ? tenCua.get(r.nhap_ho_boi) ?? null : null,
      coTheLam: r.trang_thai !== 'bo' && coTheLamMeeting(p, v),
      /* Khôi phục họp (phần đang bỏ vì huỷ — lần ghi mới nhất `huy_hop`). */
      ...(() => {
        const cuoi = lan.filter((l) => l.truong === 'huy_hop' || l.truong === 'khoi_phuc_hop').at(-1);
        const huy = r.trang_thai === 'bo' && cuoi?.truong === 'huy_hop' ? { lyDo: cuoi.moi ?? null, nguoi: cuoi.nguoi ?? null, luc: cuoi.luc } : null;
        return { huy, coTheKhoiPhuc: !!huy && coTheLamMeeting(p, v) && !hetHieuLuc(r) };
      })(),
    } } : {}),
  };
}

/**
 * Đợt 28b (`docTruocGhi` / `docKhiMo`): câu đọc của `docViec` cho năm loại việc có nút Hoàn thành. `v` = việc nơi gọi vừa đọc: học viên của việc không đổi nên lớp và GVCN
 * đọc cùng lượt với dòng việc. Chỉ gửi trước; quyền vẫn kiểm nguyên ở lần chạy thật.
 */
export const docNguoiViec = (loai: LoaiGiao, id: number, v?: Viec): (() => unknown)[] => [() => docViec(loai, id), ...(loai === 'bao_ph' ? [() => vaiTvvConHieuLuc()] : []),
  ...(v?.studentId ? [() => gvcnCuaEm(v.studentId!, demoToday())] : []), ...(v && loai === 'meeting' ? [() => nguoiMeeting(v.row.phan, v.branchId, v.row.nguoi_luat, v.tvv, v.row.xu_ly_id != null)] : [])];
/** Đợt 28b: câu đọc không chờ nhau của `xemGiaoViec` ở đường GHI, mọi loại việc. */
export function docKhoiViec(p: Principal, loai: LoaiGiao, id: number, v?: Viec): (() => unknown)[] {
  const coDong = loai === 'bao_ph' || loai === 'meeting' || loai === 'phoi_hop' || loai === 'tinh_hinh';
  /* Dòng việc chưa tính người giữ: đủ cho các hàm chỉ đọc `row`, học viên, chi nhánh. */
  const nhe = (): Viec => {
    if (!coDong) return docViec(loai, id);
    const r = loai === 'bao_ph' ? dongViecBaoPh(id) : loai === 'meeting' ? dongViecHop(id) : dongViecThuong(loai, id);
    if (!r) throw notFound('Không tìm thấy việc.');
    return { loai, id, row: r, studentId: r.student_id, tvv: r.tvv ?? null, branchId: r.em_branch ?? (loai === 'meeting' ? r.branch_id ?? null : null), gvcn: null, macDinh: [], phuTrach: [], mo: (loai === 'phoi_hop' ? r.status === 'pending' : r.trang_thai === 'mo') } as unknown as Viec;
  };
  const luot = (): number | null => (loai === 'phoi_hop' || loai === 'meeting' || loai === 'bao_ph' ? nhe().row.attempt_id ?? null : null);
  /* Việc chính chưa có chữ người gõ → mô tả lập sẵn đọc điểm của lượt. */
  const luotTuDong = (): number[] => { const a = luot(); return a && chaCuaLuot([a], undefined, { boMoTa: true }).get(a)?.moTaTuDong ? [a] : []; };
  return [() => trongBoNho(() => xemGiaoViec(p, loai, id)), ...docNguoiViec(loai, id, v), () => { const x = nhe(); if (x.studentId) gvcnCuaEm(x.studentId, demoToday()); },
    () => docTheoDoiViec(loai, id, nhe().branchId), () => docMoTaViec(loai, id), () => docLanGiao(loai, id), () => { const x = nhe(); docViecCon(p, loai, id, x.row.attempt_id ? null : khungChinh(loai, x)?.id ?? null); }, () => tepCuaNhieu(`gv_${loai}`, [id]),
    () => { const x = nhe(); if (x.mo && !x.row.han_chon) hanCua(x); }, () => { const x = docViec(loai, id); if (conSua(x) && coTheDoiNguoi(p, x)) timGhiDao(db(), LOAI_GHI_DAO, BANG[loai], id); },
    () => { const x = docViec(loai, id); if (LOAI_HOAN_THANH.has(loai)) coTheHoanThanh(p, x); }, () => { const x = nhe(); const k = x.row.attempt_id ? null : khungChinh(loai, x); if (k) nguoiViecChinh([k.id]); }, () => viPhamCuaViec(p, loai, nhe()), () => { const x = nhe(); tepViecChinh(chuTepViecCon(loai, x, viPhamCuaViec(p, loai, x))); },
    () => { const a = luot(); if (a) chaCuaLuot([a], p); }, () => { const ds = luotTuDong(); if (ds.length) moTaSosTuDong(ds); }, () => { const ds = luotTuDong(); if (ds.length) loadSkillRows(ds); }, () => { const ds = luotTuDong(); if (ds.length) diemCuaLuot(ds); }];
}

/** Không mở được tệp thì không đưa tên tệp. CÙNG cửa mở tệp: `ownerAccess` (gv_tinh_hinh), không thì đang giữ hoặc theo dõi việc báo PH (`docTepQuaViecCon`). */
const tepTinhHinh = (p: Principal, r: { id: number; phu_trach_id: number | null; tinh_hinh_id: number }, cn: number | null, tep: AttachmentRow[]): AttachmentRow[] =>
  !tep.length || r.phu_trach_id === p.userId || laNguoiTheoDoi('bao_ph', r.id, p.userId, cn) || docDuoc(p, docViec('tinh_hinh', r.tinh_hinh_id)) ? tep : [];
const nguonViPham = (loai: LoaiGiao, v: Viec): { mid: number | null; ids?: number[] } => {
  const r = v.row;
  const mid: number | null = loai === 'da_thuc_hien' ? v.id : loai === 'bao_ph' ? r.measure_id ?? r.bao_lai_cua ?? null : loai === 'tra_lai' ? r.measure_id ?? null : loai === 'meeting' && r.phan === 'ket_qua' ? r.xu_ly_id ?? null : null;
  const ids: number[] | undefined = loai === 'xu_ly' ? r.vp_cum : loai === 'bao_ph' && r.vi_pham_them != null ? viPhamThem(r.vi_pham_them) : loai === 'bao_ph' && r.nhac_nho_id != null ? [r.nhac_nho_id] : loai === 'tra_lai' && !r.measure_id && r.violation_id ? [r.violation_id] : undefined;
  return { mid, ids };
};
const viPhamGoc = (loai: LoaiGiao, v: Viec) => { const { mid, ids } = nguonViPham(loai, v); return viPhamXuLy(mid, ids); };
/** Đợt 72 (N571): việc con đọc chữ của việc chính — giữ việc thì đọc đủ (chữ, vi phạm, tệp) kể cả khi HV ngoài phạm vi. */
const LOAI_KEM_TEP: ReadonlySet<LoaiGiao> = new Set(['bao_ph', 'meeting']);
const chuTepViecCon = (loai: LoaiGiao, v: Viec, vp: readonly { id: number }[] | null): (readonly [AttachmentOwnerType, number])[] => {
  const r = v.row, mid = LOAI_KEM_TEP.has(loai) ? nguonViPham(loai, v).mid : null;
  if (laPhanXepLich(v)) return [];
  if (r.attempt_id && (loai === 'phoi_hop' || LOAI_KEM_TEP.has(loai))) return [['gv_sos', r.attempt_id]];
  if (loai === 'bao_ph' && r.tinh_hinh_id != null) return [['gv_tinh_hinh', r.tinh_hinh_id]];
  return vp && LOAI_KEM_TEP.has(loai) ? [...(mid ? [['discipline_measure', mid] as const] : []), ...vp.map((x) => ['violation', x.id] as const)] : [];
};
/** L61: vi phạm của việc Ý thức — một câu đọc (+ một câu yêu cầu trả lại mở; phía TVV thêm một câu Trao đổi với PH). Người không xem được Ý thức em mà không giữ việc → null. */
function viPhamCuaViec(p: Principal, loai: LoaiGiao, v: Viec): KhoiGiaoViec['viPham'] {
  const { mid, ids } = nguonViPham(loai, v);
  if ((!mid && !ids) || v.studentId == null || !(xemYThucHv(p, v.studentId) || (LOAI_KEM_TEP.has(loai) && v.phuTrach.includes(p.userId)))) return null;
  const ds = viPhamXuLy(mid, ids);
  const tl = traLaiNhieuViPham(p, ds.map((x) => x.id), { consultant_user_id: v.tvv, student_id: v.studentId });
  return ds.map((x) => ({ ...x, traLai: tl.get(x.id)!.dangMo, coTheTraLai: loai !== 'meeting' && tl.get(x.id)!.coThe }));   // N296 ③: việc họp của GĐCN / CX chỉ đọc
}

// ---------------------------------------------------------------- Meeting CX / GĐCN: hai phần độc lập (B2)

/** N282: hai phần cùng một Meeting — cùng dòng phối hợp SOS (`phoi_hop_id`) HOẶC cùng lần xử lý vi phạm (`xu_ly_id`); cột kia NULL. Tham số: `capMp(row)`. */
export const CAP_MP = 'phoi_hop_id IS ? AND xu_ly_id IS ?';
/** N282: phần Meeting của lần xử lý đã thu hồi / đổi bậc / huỷ. */
export const hetHieuLuc = (r: { xu_ly_id?: number | null; xl_status?: string | null }): boolean => r.xu_ly_id != null && !['done', 'da_duyet'].includes(r.xl_status ?? '');
export const capMp = (r: { phoi_hop_id?: number | null; xu_ly_id?: number | null }) => [r.phoi_hop_id ?? null, r.xu_ly_id ?? null];

/**
 * TRONG tx (phoiHop `dongBoViecTvv`): dòng Meeting CX sinh / hồi → hai phần Xếp lịch họp + Kết quả meeting CÙNG LÚC (N273 c4) + người theo dõi mặc định
 * (TVV của em · GVCN · Head — trừ người theo luật của chính phần đó) cho ba phần (kể cả việc Trao đổi với PH sau Meeting của TVV, `baoPhId`, khi cấu hình có bước TVV).
 * Phần hệ thống đã đóng (đưa lại Cần xử lý) → mở lại. Chạy lặp không đổi.
 */
export function moPhanMeeting(phoiHopId: number, studentId: number, baoPhId: number | null): void {
  const luc = nowNghiepVu();   // N91: mốc hạn phần (lúc lên SOS) theo ngày nghiệp vụ — như `sos_coordination_actions.created_at`
  const em = db().prepare(`SELECT s.consultant_user_id AS tvv, ${CHI_NHANH_EM} AS branch_id FROM students s WHERE s.id = ?`).get(studentId) as any;
  const branchId: number | null = em?.branch_id ?? null;
  /* N273 c4 (thay N206 Q2): Xếp lịch họp + Kết quả meeting sinh CÙNG LÚC (không chờ nhau). */
  const vuaChen = db().prepare(`INSERT INTO meeting_phan (phoi_hop_id, phan, branch_id, trang_thai, tao_luc, student_id) VALUES (?1, 'xep_lich', ?2, 'mo', ?3, ?4), (?1, 'ket_qua', ?2, 'mo', ?3, ?4)
      ON CONFLICT(phoi_hop_id, phan) DO NOTHING RETURNING id, phan`).all(phoiHopId, branchId, luc, studentId) as { id: number; phan: string }[];
  if (vuaChen.length) sinhPhanMeetingMoi(vuaChen, studentId, branchId, false);
  /* N91 (PTA 30/11 — lên SOS trong request lưu điểm): Meeting chưa có phần nào → người nhận theo LÔ (không mở lại / tự xong). */
  if (vuaChen.length === 2) return;
  const moLai = db().prepare(`UPDATE meeting_phan SET trang_thai = 'mo', branch_id = ?, tao_luc = MAX(tao_luc, ?) WHERE phoi_hop_id = ? AND trang_thai = 'bo' RETURNING id`).all(branchId, luc, phoiHopId) as { id: number }[];   // mở lại: chi nhánh hiện tại
  if (moLai.length) goTinHopBo('phoi_hop_id', phoiHopId);
  /* VAI-0 (N74): phần mới / mở lại chốt MỘT người nhận (lúc sinh) — ít việc mở nhất trong nhóm, không đổi khi người mới vào chi nhánh. */
  const canChot = db().prepare(`SELECT id FROM meeting_phan WHERE phoi_hop_id = ? AND trang_thai = 'mo' AND (nguoi_luat IS NULL OR id IN (SELECT value FROM json_each(?)))`)
    .all(phoiHopId, JSON.stringify(moLai.map((r) => r.id))) as { id: number }[];
  if (canChot.length) chotNguoiLuatMeeting(canChot.map((r) => r.id));
  /* N67: mở lại mà Kết quả meeting vẫn xong (giữ kết quả) → Xếp lịch họp tự xong như lúc ghi Kết quả. */
  for (const r of db().prepare(`UPDATE meeting_phan SET trang_thai = 'xong', xong_boi = NULL, xong_luc = ?2, nhap_ho_boi = NULL WHERE phoi_hop_id = ?1 AND phan = 'xep_lich' AND trang_thai = 'mo'
      AND EXISTS (SELECT 1 FROM meeting_phan k WHERE k.phoi_hop_id = ?1 AND k.phan = 'ket_qua' AND k.trang_thai = 'xong') RETURNING id`).all(phoiHopId, luc) as { id: number }[]) {
    ghiLan('meeting', r.id, 'tu_xong', null, null, null);
  }
}

/** N206 Q2 (chủ SP 11/12, sửa N91): TRONG tx — Xếp lịch họp xong lần đầu → sinh phần Kết quả meeting (hạn tính từ lúc này) + người nhận / theo dõi như phần mới. Đã có → không đổi.
 *  Phép kiểm cũ gọi thẳng để dựng "Kết quả đã sinh, Xếp lịch còn mở" (= Xếp lịch xong rồi Hoàn tác). */
export function sinhKetQuaMeeting(phoiHopId: number, studentId: number): void {
  const em = db().prepare(`SELECT s.consultant_user_id AS tvv, ${CHI_NHANH_EM} AS branch_id FROM students s WHERE s.id = ?`).get(studentId) as any;
  const ds = db().prepare(`INSERT INTO meeting_phan (phoi_hop_id, phan, branch_id, trang_thai, tao_luc, student_id) VALUES (?, 'ket_qua', ?, 'mo', ?, ?)
      ON CONFLICT(phoi_hop_id, phan) DO NOTHING RETURNING id, phan`).all(phoiHopId, em?.branch_id ?? null, nowNghiepVu(), studentId) as { id: number; phan: string }[];
  if (ds.length) sinhPhanMeetingMoi(ds, studentId, em?.branch_id ?? null, false);
}

/**
 * N282 (chủ SP 19/12): TRONG tx — lần xử lý có Meeting (RP4 + Meeting · Ngoài thang Meeting CX) vừa có hiệu lực (chốt không cần duyệt / Head duyệt) → hai phần
 * Xếp lịch họp (BPXL) + Kết quả họp (N524: CX toàn hệ thống → CX chi nhánh → GĐCN; TVV nhập hộ) CÙNG LÚC, người nhận qua `chonNguoiLuat`. Người theo dõi: CX chi nhánh em (theo dõi lần
 * xử lý có Meeting — thay tin "Để biết" cũ). Gửi lại cùng lần (UNIQUE xu_ly_id, phan) không sinh thêm.
 */
export function moPhanMeetingXuLy(xuLyId: number, studentId: number): void {
  const em = db().prepare(`SELECT ${CHI_NHANH_EM} AS branch_id FROM students s WHERE s.id = ?`).get(studentId) as { branch_id: number | null } | undefined;
  const cn = em?.branch_id ?? null;
  const ds = db().prepare(`INSERT INTO meeting_phan (xu_ly_id, student_id, phan, branch_id, trang_thai, tao_luc) VALUES (?1, ?2, 'xep_lich', ?3, 'mo', ?4), (?1, ?2, 'ket_qua', ?3, 'mo', ?4)
      ON CONFLICT(xu_ly_id, phan) WHERE xu_ly_id IS NOT NULL DO NOTHING RETURNING id, phan`).all(xuLyId, studentId, cn, nowNghiepVu()) as { id: number; phan: string }[];
  if (!ds.length) return;
  baoHopMoi(sinhPhanMeetingMoi(ds, studentId, cn, true), studentId, cn, true);
  const cx = (db().prepare(`SELECT DISTINCT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'cx' AND ur.status = 'active'
      AND (ur.branch_id IS NULL OR ur.branch_id IS ?)`).all(cn) as { u: number }[]).map((r) => r.u);
  for (const x of ds) themTheoDoiDong('meeting', x.id, cx, 'cx', null, cn);
}

/** Phần vừa sinh: chốt người nhận (một câu ghi). N258 (chủ SP 16/12): phần Meeting của tuyến SOS KHÔNG tự thêm người theo dõi —
 *  việc chính SOS có người theo dõi mặc định; người tự thêm / được tag giữ. */
function sinhPhanMeetingMoi(ds: readonly { id: number; phan: string }[], studentId: number, cn: number | null, viPham: boolean): { id: number; phan: string; u: number | null }[] {
  const g = gvcnCuaEm(studentId, demoToday());
  const luat = ds.map((p) => ({ ...p, u: chonNguoiLuat(p.phan, cn, studentId, viPham, g.lopId) }));
  if (luat.some((x) => x.u)) db().prepare(`UPDATE meeting_phan SET nguoi_luat = (SELECT json_extract(j.value, '$[1]') FROM json_each(?1) j WHERE json_extract(j.value, '$[0]') = meeting_phan.id)
      WHERE id IN (SELECT json_extract(value, '$[0]') FROM json_each(?1))`).run(JSON.stringify(luat.filter((x) => x.u).map((x) => [x.id, x.u])));
  return luat;
}

/** N295 ⑩: họp vi phạm vừa sinh → người giữ mỗi phần MỘT tin "Việc mới" (một người giữ cả hai: một tin, mở phần Xếp lịch), trừ người bấm; không tên bậc (PR-C). Họp bị bỏ thì tin chưa
 *  đọc ẩn lúc đọc chuông (`TIN_HOP_DA_BO`), mở lại tự hiện. Khoá có giờ tạo: id phần đã xoá được dùng lại. */
export function baoHopMoi(ds: readonly { id: number; phan: string; u: number | null }[], studentId: number, cn: number | null, viPham: boolean): void {
  if (laNangCap()) return;
  const hv = db().prepare('SELECT full_name AS ten, consultant_user_id AS tvv FROM students WHERE id = ?').get(studentId) as { ten: string; tvv: number | null };
  const boi = nguoiLam(), luc = nowIso(), nhom = new Map<number, { id: number; phan: string }[]>();
  for (const x of [...ds].sort((a, b) => b.phan.localeCompare(a.phan))) {   // xep_lich trước
    const u = nguoiMeeting(x.phan, cn, x.u, hv.tvv, viPham).u;
    if (u && u !== boi) nhom.set(u, [...(nhom.get(u) ?? []), x]);
  }
  notifyLo([...nhom].map(([u, p]) => ({ nhom: 'viec' as const, userId: u, kind: 'giao_viec', entityType: 'student', entityId: studentId, dedupKey: `hop-moi:${p[0].id}:${luc}`,
    han: hanPhanMeeting(p[0].phan, demoToday(), true), title: `Việc mới · ${p.map((x) => tenHop(x.phan as PhanMeeting, viPham)).join(' + ')} · ${hv.ten}`, duong: duongTinViec('meeting', p[0].id, true) })));
}

type CotHop = 'xu_ly_id' | 'phoi_hop_id';
const khoaHopBo = (cot: CotHop, id: number) => `hop-bo:${cot === 'xu_ly_id' ? 'yt' : 'sos'}:${id}`;
/** N295 ⑤: TRONG tx, sau khi nguồn (lần xử lý / dòng phối hợp SOS) đóng phần họp còn mở — họp ĐÃ XẾP LỊCH (phần Xếp lịch xong, hoặc có ngày giờ) và chưa có kết quả → một tin cho người
 *  giữ mỗi phần, trừ người bấm. Chưa xếp lịch: việc tự rời danh sách, không tin; `chuaXep` (N539 ⑲, thu hồi lần xử lý) thì vẫn báo. Mở lại thì gỡ (`goTinHopBo`), nên đóng lần nữa báo lại. */
export function baoHopBo(cot: CotHop, id: number, chuaXep = false): void {
  if (laNangCap()) return;
  const ds = db().prepare(`SELECT id, phan, trang_thai, ngay_gio FROM meeting_phan WHERE ${cot} = ? ORDER BY phan DESC`).all(id) as { id: number; phan: string; trang_thai: string; ngay_gio: string | null }[];
  const xep = ds.find((x) => x.phan === 'xep_lich');
  if (!xep || !(chuaXep || xep.trang_thai === 'xong' || xep.ngay_gio) || ds.some((x) => x.phan === 'ket_qua' && x.trang_thai === 'xong')) return;
  const boi = nguoiLam(), tin = new Map<number, TinMoi>();
  for (const x of ds) {
    const v = docViec('meeting', x.id);
    for (const u of v.phuTrach) if (u !== boi && !tin.has(u)) {
      tin.set(u, { nhom: 'biet', userId: u, kind: 'giao_viec', title: `Huỷ meeting · ${v.row.full_name}`, body: xep.ngay_gio ? `Lịch đã xếp: ${chuNgayGio(xep.ngay_gio)}` : null,
        entityType: 'student', entityId: v.studentId, dedupKey: khoaHopBo(cot, id), duong: duongTinViec('meeting', x.id, true) });
    }
  }
  notifyLo([...tin.values()]);
}
export const goTinHopBo = (cot: CotHop, id: number): void => { db().prepare('DELETE FROM notifications WHERE dedup_key = ?').run(khoaHopBo(cot, id)); };

/** TRONG tx: Meeting không còn xác nhận (Hoàn tác / Đưa lại / Bỏ) → phần chưa xong "Đã bỏ" (hệ thống); phần đã xong giữ kết quả. */
export function dongPhanMeeting(phoiHopId: number): void {
  if (db().prepare(`UPDATE meeting_phan SET trang_thai = 'bo' WHERE phoi_hop_id = ? AND trang_thai = 'mo'`).run(phoiHopId).changes) baoHopBo('phoi_hop_id', phoiHopId);
}

const NGAY_GIO = /^(\d{4}-\d{2}-\d{2})(?: (\d{2}):(\d{2}))?$/;
const chuNgayGio = (x: string) => `${ngayNgan(x.slice(0, 10))}${x.slice(10)}`;
/**
 * Hoàn thành một phần (ô tuỳ chọn: ngày giờ họp — Xếp lịch; kết quả — cả hai). Phần đã xong lưu lại = sửa (có lịch sử). Ai bấm mà không phải người phụ trách
 * → "nhập hộ" (Kết quả meeting do TVV nhập hộ CX). Không phần nào chờ phần nào.
 */
export function xongPhanMeeting(p: Principal, id: number, body: { ngayGio?: unknown; ketQua?: unknown }, o: { traVe?: boolean; /** Đợt 28b: nơi gọi vừa đọc việc này. */ v?: Viec } = {}): KhoiGiaoViec | null {   // CV-M2b: traVe false = nút trạng thái tự trả phần đổi
  const v = o.v ?? docViec('meeting', id);
  requireDoc(p, v);   // AU-2111 P0-01: TRƯỚC khi ghi (TVV của em đã đổi vai vẫn qua `coTheGhi`)
  if (v.row.trang_thai === 'bo' && buocVeTam(v.row.phoi_hop_id)) throw loiVeTam();
  if (v.row.trang_thai === 'bo') throw badRequest(v.row.xu_ly_id ? 'Meeting đã huỷ hoặc lần xử lý không còn hiệu lực — phần này chỉ xem.' : 'Meeting đã đưa về Cần xử lý — phần này chỉ xem.');
  if (!coTheLamMeeting(p, v)) throw forbidden(lyDoChan(p, v.branchId, v.row.phan === 'ket_qua' ? 'Chỉ GĐCN, CX, TVV của HV hoặc Head ghi được kết quả meeting.' : 'Chỉ BPXL, người được giao hoặc Head xếp được lịch meeting.'));
  const ketQua = chuTuDo(body.ketQua, 'Kết quả', TRAN_CHU_DAI);
  /* Đợt 3 · e (PTA 22/12): Kết quả họp theo mẫu Trao đổi với PH — không xong khi chưa ghi Kết quả (chữ web: "Còn thiếu Kết quả ↑"). */
  if (v.row.phan === 'ket_qua' && !(ketQua ?? v.row.ket_qua ?? '').trim()) throw badRequest('Còn thiếu Kết quả.');
  let ngayGio: string | null = body.ngayGio === undefined ? v.row.ngay_gio ?? null : null;   // PR-C: panel không còn ô Ngày / Giờ — không gửi thì giữ lịch đã có
  if (v.row.phan === 'xep_lich' && body.ngayGio != null && body.ngayGio !== '') {
    const m = NGAY_GIO.exec(String(body.ngayGio).trim());
    if (!m || !isIsoDate(m[1]) || (m[2] && (Number(m[2]) > 23 || Number(m[3]) > 59))) throw badRequest('Ngày giờ meeting không hợp lệ (ngày YYYY-MM-DD, giờ HH:MM).');
    ngayGio = m[0];
  }
  const sua = v.row.trang_thai === 'xong';
  const nhapHo = v.phuTrach.includes(p.userId) ? null : p.userId;
  docKhiMo([mocTuXongSos, () => headCua(v.branchId)]);
  tx(() => {
    ghiLamThay(p, v);
    /* So-và-đổi theo trạng thái đã đọc: hai người bấm cùng lúc → người sau 409, không ghi đè im lặng. */
    if (!db().prepare(`UPDATE meeting_phan SET trang_thai = 'xong', ngay_gio = ?, ket_qua = ?, xong_boi = ?, xong_luc = ?, nhap_ho_boi = ? WHERE id = ? AND trang_thai = ? AND xong_luc IS ?`)
      .run(ngayGio, ketQua, p.userId, nowIso(), nhapHo, id, v.row.trang_thai, v.row.xong_luc ?? null).changes) throw conflict('Phần này vừa được cập nhật — mở lại để xem.');
    if (!sua) docTruocGhi([...docTheoDoiLo('meeting', [id]), ...(v.row.phan === 'xep_lich' ? [() => phanHop(v, 'ket_qua')] : []),
      ...(v.studentId != null ? [() => gvcnCuaEm(v.studentId!, demoToday())] : []), ...docGiuChinhSos(v.row.phoi_hop_id, v.row.attempt_id)]);
    ghiLan('meeting', id, sua ? 'sua' : 'xong', sua ? JSON.stringify({ ngayGio: v.row.ngay_gio ?? null, ketQua: v.row.ket_qua ?? null }) : null, JSON.stringify({ ngayGio, ketQua }), p.userId);
    const aid = writeAudit({ actorUserId: p.userId, action: sua ? 'meeting_phan.sua' : 'meeting_phan.xong', entityType: 'meeting_phan', entityId: id, entityLabel: v.tieuDe,
      before: sua ? { ngayGio: v.row.ngay_gio, ketQua: v.row.ket_qua } : { trangThai: v.row.trang_thai }, after: { ngayGio, ketQua, nhapHo } });
    if (sua && v.row.phan === 'ket_qua') if (v.row.phoi_hop_id) dongBoPhoiHopTheoKetQuaMeeting(v.row.phoi_hop_id, 'sua', { ngay: ngayGio ?? v.row.ngay_gio ?? null, ketQua, boi: p.userId });   // PR-B (rà #2505 (4))
    if (sua && ((v.row.ngay_gio ?? null) !== ngayGio || (v.row.ket_qua ?? null) !== ketQua)) baoDoiKetQuaHop(v, p, ketQua, String(aid));   // N297
    if (!sua) {
      /* N312 ②: người giữ Kết quả họp cũng nhận tin; việc đó còn mở → tin mở thẳng việc của họ, không thì việc Xếp lịch họp. */
      const kq = v.row.phan === 'xep_lich' ? phanHop(v, 'ket_qua') : null;
      baoTheoDoi('meeting', id, p.userId, { suKien: 'ket_qua', tieuDe: v.tieuDe, chiTiet: [ngayGio ? `Meeting ${chuNgayGio(ngayGio)}` : null, ketQua].filter(Boolean).join(' · ') || 'Hoàn thành',
        khoa: aid, studentId: v.studentId, them: [...(kq?.phuTrach ?? []), ...(v.row.phan === 'ket_qua' ? themMacDinh(v) : [])],   // N312 ②: Xếp lịch họp xong chỉ báo người giữ Kết quả họp + GVCN
        ...(kq?.row.trang_thai === 'mo' ? { duongNguoi: new Map(kq.phuTrach.map((u) => [u, duongTinViec('meeting', kq.id, true, u)])),
          tieuNguoi: new Map(kq.phuTrach.map((u) => [u, `Đến lượt bạn · ${kq.tieuDe}`])) } : {}),   // Đợt 3 · Việc 12: không đọc như "Có kết quả" của việc mình
        ...(v.row.xu_ly_id && v.studentId != null
          ? { rieng: [gvcnCuaEm(v.studentId, demoToday()).gvcn].filter((u) => !u || !daBoCua(v)(u)) }   // N282 (trừ GVCN đã tự bỏ theo dõi, N478 câu 21); link: panel việc họp (N295)
          : giuChinhSos(v.row.phoi_hop_id)) });   // N273 c3: bước con có kết quả → người giữ việc chính
      /* N67 (chủ SP 24/11): Kết quả meeting xong → Xếp lịch họp chưa xong tự xong (`xong_boi` NULL = tự xong), rời Công việc / quá hạn. */
      if (v.row.phan === 'ket_qua') {
        for (const r of db().prepare(`UPDATE meeting_phan SET trang_thai = 'xong', xong_boi = NULL, xong_luc = ?, nhap_ho_boi = NULL
            WHERE ${CAP_MP} AND phan = 'xep_lich' AND trang_thai = 'mo' RETURNING id`).all(nowIso(), ...capMp(v.row)) as { id: number }[]) {
          ghiLan('meeting', r.id, 'tu_xong', null, null, p.userId);
        }
        /* Tuyến quá hạn PR-B: dòng phối hợp Meeting (khung, không còn việc "Xác nhận" của GVCN) tự xong theo Kết quả meeting. */
        if (v.row.phoi_hop_id) dongBoPhoiHopTheoKetQuaMeeting(v.row.phoi_hop_id, 'xong', { ngay: ngayGio ?? v.row.ngay_gio ?? null, ketQua, boi: p.userId });
      } else if (v.studentId != null && v.row.phoi_hop_id) sinhKetQuaMeeting(v.row.phoi_hop_id, v.studentId);   // N206 Q2 (N282: Meeting vi phạm sinh sẵn cả hai phần)
    }
  });
  return o.traVe === false ? null : xemGiaoViec(p, 'meeting', id);
}

/** N297: kết quả của việc họp ĐÃ XONG bị sửa (phần BPXL hay phần GĐCN / CX) → MỘT tin "Đổi kết quả" tới TVV, GVCN của HV (`themHop`) + người giữ phần Kết quả họp. */
export const baoDoiKetQuaHop = (v: Viec, p: Principal, chu: string | null, khoa: string): void => {
  baoTheoDoi('meeting', v.id, p.userId, { suKien: 'doi_ket_qua', tieuDe: v.tieuDe, chiTiet: chu, khoa, studentId: v.studentId,
    rieng: nguoiLienQuanHop(v, 'ket_qua') });
};
/** TVV, GVCN của HV (`themHop`) + người giữ phần họp còn hiệu lực: `chi` = chỉ phần đó, không thì phần kia của `v`. */
function nguoiLienQuanHop(v: Viec, chi?: PhanMeeting): number[] {
  return [...new Set([...themHop(v), ...(phanHop(v, chi ?? (v.row.phan === 'ket_qua' ? 'xep_lich' : 'ket_qua'))?.phuTrach ?? [])])];
}
/** Phần `phan` còn hiệu lực của buổi họp. */
function phanHop(v: Viec, phan: PhanMeeting): Viec | null {
  const x = db().prepare(`SELECT id FROM meeting_phan WHERE ${CAP_MP} AND phan = ? AND trang_thai != 'bo'`)
    .get(...capMp(v.row), phan) as { id: number } | undefined;
  return x ? docViec('meeting', x.id) : null;
}

/** Khôi phục họp đã huỷ trong dữ liệu cũ (N312 ①: không còn huỷ mới): phần đang bỏ VÌ huỷ họp (lần ghi mới nhất là `huy_hop`) về trạng thái trước — người làm được phần Meeting. */
export function khoiPhucHop(p: Principal, id: number): KhoiGiaoViec {
  const v = docViec('meeting', id);
  requireDoc(p, v);
  if (!coTheLamMeeting(p, v)) throw forbidden(lyDoChan(p, v.branchId, 'Chỉ BPXL, người được giao hoặc Head khôi phục được meeting.'));
  if (hetHieuLuc(v.row)) throw conflict('Lần xử lý không còn hiệu lực — không khôi phục meeting được.');   // như `khoiPhucViecBaoPh`
  const ds = db().prepare(`SELECT mp.id, (SELECT l.cu FROM viec_giao_lan l WHERE l.loai = 'meeting' AND l.ref_id = mp.id AND l.truong = 'huy_hop'
      AND l.id = (SELECT MAX(l2.id) FROM viec_giao_lan l2 WHERE l2.loai = 'meeting' AND l2.ref_id = mp.id AND l2.truong IN ('huy_hop', 'khoi_phuc_hop'))) AS cu
    FROM meeting_phan mp WHERE mp.${CAP_MP.replace(' AND ', ' AND mp.')} AND mp.trang_thai = 'bo'`).all(...capMp(v.row)) as { id: number; cu: string | null }[];
  const lai = ds.filter((x) => x.cu);
  if (!lai.length) throw conflict('Meeting không ở trạng thái huỷ — mở lại để xem.');
  tx(() => {
    ghiLamThay(p, v);
    for (const x of lai) {
      const tt = (JSON.parse(x.cu!) as { tt: string }).tt === 'xong' ? 'xong' : 'mo';
      db().prepare(`UPDATE meeting_phan SET trang_thai = ? WHERE id = ? AND trang_thai = 'bo'`).run(tt, x.id);
      ghiLan('meeting', x.id, 'khoi_phuc_hop', null, tt, p.userId);
    }
    sauMoLaiHopViPham(lai.map((x) => x.id));
    if (v.row.phoi_hop_id) dongBoPhoiHopTheoKetQuaMeeting(v.row.phoi_hop_id, 'khoi_phuc', { boi: p.userId });   // PR-B: khung Meeting về chờ
    const aid = writeAudit({ actorUserId: p.userId, action: 'meeting_phan.khoi_phuc_hop', entityType: 'meeting_phan', entityId: id, entityLabel: v.tieuDe, after: { phan: lai.map((x) => x.id) } });
    /* Chưa đọc tin huỷ → gỡ tin đó, không báo gì (người đó chưa biết họp từng huỷ); đã đọc → được báo họp trở lại. */
    const chuaBiet = lai.flatMap((x) => db().prepare('DELETE FROM notifications WHERE read_at IS NULL AND dedup_key >= ? AND dedup_key < ? RETURNING user_id AS u')
      .all(`gv:meeting:${x.id}:huy_hop:`, `gv:meeting:${x.id}:huy_hop;`) as { u: number }[]).map((r) => r.u);
    baoTheoDoi('meeting', id, p.userId, { suKien: 'khoi_phuc_hop', tieuDe: v.tieuDe, khoa: aid, studentId: v.studentId, rieng: themHop(v), boQua: chuaBiet });
  });
  return xemGiaoViec(p, 'meeting', id);
}

/** Hoàn tác Hoàn thành (về chưa xong, giữ chữ đã ghi để sửa) — cùng quyền. */
export function moLaiPhanMeeting(p: Principal, id: number, o: { traVe?: boolean } = {}): KhoiGiaoViec | null {
  const v = docViec('meeting', id);
  requireDoc(p, v);
  if (v.row.trang_thai !== 'xong') throw conflict('Phần này chưa hoàn thành — không có gì để hoàn tác.');
  if (!coTheLamMeeting(p, v) && !lucXongCuaToi(p, v)) throw forbidden('Bạn không hoàn tác được phần này.');
  if (hetHieuLuc(v.row)) throw conflict('Lần xử lý không còn hiệu lực — không mở lại phần meeting được.');   // như `khoiPhucHop`
  /* ponytail: N206 Q2 — Hoàn tác Xếp lịch GIỮ phần Kết quả meeting đã sinh (không gỡ việc người khác đang giữ); gỡ khi có ca thật cần.
     C-9 (N67): Kết quả meeting đã xong thì Xếp lịch họp luôn xong (tự xong) — không mở lại để khỏi hiện lại việc / quá hạn. */
  if (v.row.phan === 'xep_lich' && db().prepare(`SELECT 1 FROM meeting_phan WHERE ${CAP_MP} AND phan = 'ket_qua' AND trang_thai = 'xong'`).get(...capMp(v.row))) {
    throw conflict('Kết quả meeting đã xong nên Xếp lịch tự xong.', { tuXong: true });   // Đợt 3 · Việc 12 (PTA 21/12): đúng N67, không phải lỗi — web báo nhẹ, không "Chưa lưu."
  }
  tx(() => {
    ghiLamThay(p, v);
    if (!db().prepare(`UPDATE meeting_phan SET trang_thai = 'mo', xong_boi = NULL, xong_luc = NULL, nhap_ho_boi = NULL WHERE id = ? AND trang_thai = 'xong'`).run(id).changes) {
      throw conflict('Phần này vừa được cập nhật — mở lại để xem.');
    }
    ghiLan('meeting', id, 'mo_lai', null, null, p.userId);
    sauMoLaiHopViPham([id]);
    boNguoiLucXong(KHOA_XONG.meeting!(v));   // XM-2
    goTinTuXongSos({ phoiHop: [v.row.phoi_hop_id] });   // N295 ㉑
    goTinRutLai(`gv:meeting:${id}:ket_qua`);   // N312 ②
    writeAudit({ actorUserId: p.userId, action: 'meeting_phan.mo_lai', entityType: 'meeting_phan', entityId: id, entityLabel: v.tieuDe, before: { trangThai: 'xong' }, after: { trangThai: 'mo' } });
    /* N67: Hoàn tác Kết quả → Xếp lịch họp đã TỰ xong theo nó về như trước; Xếp lịch người làm đã Hoàn thành / sửa (`xong_boi` có) giữ nguyên. */
    if (v.row.phan === 'ket_qua') {
      for (const r of db().prepare(`UPDATE meeting_phan SET trang_thai = 'mo', xong_luc = NULL
          WHERE ${CAP_MP} AND phan = 'xep_lich' AND trang_thai = 'xong' AND xong_boi IS NULL RETURNING id`).all(...capMp(v.row)) as { id: number }[]) {
        ghiLan('meeting', r.id, 'tu_mo_lai', null, null, p.userId);
        sauMoLaiHopViPham([r.id]);
        boNguoiLucXong(`meeting_xep_lich:${r.id}`);   // XM-2
      }
      if (v.row.phoi_hop_id) dongBoPhoiHopTheoKetQuaMeeting(v.row.phoi_hop_id, 'mo_lai', { boi: p.userId, tu: v.row.xong_luc ?? null });   // PR-B: dòng phối hợp xong theo Kết quả → về chờ
    }
  });
  return o.traVe === false ? null : xemGiaoViec(p, 'meeting', id);
}

/** Panel Meeting: ba phần cạnh nhau — Xếp lịch họp · Kết quả meeting (khối giao việc) + id việc Trao đổi với PH sau Meeting của TVV (panel Trao đổi với PH sẵn có). */
export type BoiCanhMeeting = { sos: number | null; ngay: string | null; gvcn: string | null; ghiChu: string | null;
  /** null = người xem không được thấy liên hệ PH (người theo dõi thuần). */ phuHuynh: { ten: string | null; quanHe: string | null; sdt: string | null } | null };
/** N282: `theo` = cột neo — dòng phối hợp SOS (`phoi_hop_id`) hoặc lần xử lý vi phạm (`xu_ly_id`). */
export function xemMeeting(p: Principal, refId: number, theo: 'phoi_hop_id' | 'xu_ly_id' = 'phoi_hop_id'): { phoiHopId: number | null; xuLyId: number | null; phan: KhoiGiaoViec[]; baoPhId: number | null; boiCanh: BoiCanhMeeting } {
  const ids = db().prepare(`SELECT id FROM meeting_phan WHERE ${theo} = ? ORDER BY CASE phan WHEN 'xep_lich' THEN 0 ELSE 1 END`).all(refId) as any[];
  if (!ids.length) throw notFound('Meeting này chưa có phần Xếp lịch meeting / Kết quả meeting.');
  const phoiHopId = theo === 'phoi_hop_id' ? refId : null;
  /* Meeting vi phạm: Trao đổi với PH của lần là bước riêng của tuyến — panel Meeting không kèm. */
  const bp = phoiHopId ? db().prepare('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?').get(phoiHopId) as { id: number } | undefined : undefined;
  /* TUYEN-2: chỉ các phần người xem ĐỌC ĐƯỢC (requireDoc từng phần, TRƯỚC khi đọc bối cảnh) — BPXL giữ Xếp lịch họp không đọc phần Kết quả meeting
     (trước: một phần 403 → cả panel 403). Phần kia hiện ở khối Tuyến (khung bước, nội dung theo quyền — C3). Không phần nào đọc được → 403 như cũ. */
  const phan: KhoiGiaoViec[] = [];
  let chan: unknown = null;
  for (const r of ids) { try { phan.push(xemGiaoViec(p, 'meeting', r.id)); } catch (e: any) { if (e?.status !== 403) throw e; chan = e; } }
  if (!phan.length) throw chan;
  /* GV-2 (mockup v22 G8a): bối cảnh đầu panel — một câu: mức SOS của lượt · ngày + GVCN xác nhận · ghi chú GVCN · PH. SĐT PH chỉ cho người LÀM được một
     phần / người đổi được việc (Head · QT · CX) / người quản lý Ý thức của em (GVCN, Head) — người theo dõi thuần không thấy. */
  const x = (phoiHopId ? db().prepare(`SELECT x.performed_on, x.note, x.student_id, s.consultant_user_id AS tvv, u.full_name AS gvcn, s.parent_name, s.parent_relation, s.parent_phone,
      (SELECT ${sosLuotSql('a')} FROM assessment_attempts a WHERE a.id = x.attempt_id) AS sos
    FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id LEFT JOIN users u ON u.id = x.performed_by WHERE x.id = ?`)
    /* N282: bối cảnh Meeting vi phạm — ngày chốt + người lập lần xử lý (GVCN) + ghi chú lần. */
    : db().prepare(`SELECT COALESCE(m.performed_on, date(m.quyet_luc, '+7 hours')) AS performed_on, m.note, m.kind, m.student_id, s.consultant_user_id AS tvv, u.full_name AS gvcn,
      s.parent_name, s.parent_relation, s.parent_phone, NULL AS sos FROM discipline_measures m JOIN students s ON s.id = m.student_id LEFT JOIN users u ON u.id = m.created_by WHERE m.id = ?`)).get(refId) as any;
  /* Chủ SP 27/11 (rà #2273 P1, "Có, khi đang giữ việc"): MỘT luật với bước GVCN của Tuyến (`xemLienHePh`) — BPXL chỉ khi ĐANG GIỮ phần còn mở của em này;
     BPXL khác / theo dõi / đã giao đi / phần đã xong / GV bộ môn chỉ xem → không thấy PH, ghi chú GVCN. */
  const lienHe = xemLienHePh(p, { id: x.student_id, tvv: x.tvv ?? null, cn: phan[0].branchId },
    phan.some((g) => g.meeting?.trangThai === 'mo' && (g.phuTrach.some((n) => n.id === p.userId) || (g.meeting.phan === 'xep_lich' && laLeadBpxl(p)))));   // N118: lead làm hộ như người giữ
  return { phoiHopId, xuLyId: phoiHopId ? null : refId, phan, baoPhId: bp?.id ?? null, boiCanh: {
    /* LOI-4 (chủ SP 28/11): ghi chú GVCN gửi Meeting — ai xem được Ý thức em thì xem (cùng Tuyến / hồ sơ HV); SĐT PH theo `xemLienHePh`. */
    sos: x.sos ?? null, ngay: x.performed_on ?? null, gvcn: x.gvcn ?? null, ghiChu: xemYThucHv(p, x.student_id) ? (x.kind && x.note?.startsWith('**') ? ghiChuNguoiGo(x, viPhamXuLy(refId).map((v) => v.ten)) : x.note?.trim()) || null : null,
    phuHuynh: lienHe ? { ten: x.parent_name ?? null, quanHe: x.parent_relation ?? null, sdt: x.parent_phone ?? null } : null,
  } };
}

// ---------------------------------------------------------------- đổi GVCN / TVV: người theo dõi mặc định của việc còn mở theo người HIỆN TẠI

/** Câu SQL: id dòng theo dõi (nguồn `nguon`) của việc còn mở của các em `em` (câu con trả student_id). */
const THEO_DOI_MO_CUA_EM = (nguon: Nguon, em: string) => `SELECT t.id FROM viec_theo_doi t WHERE t.nguon = '${nguon}' AND (
     (t.loai = 'bao_ph' AND t.ref_id IN (SELECT id FROM viec_bao_ph WHERE trang_thai = 'mo' AND student_id IN (${em})))
  OR (t.loai = 'phoi_hop' AND t.ref_id IN (SELECT id FROM sos_coordination_actions WHERE status = 'pending' AND student_id IN (${em})))
  OR (t.loai = 'tinh_hinh' AND t.ref_id IN (SELECT id FROM tinh_hinh_hoc_tap WHERE trang_thai = 'mo' AND student_id IN (${em})))
  OR (t.loai = 'tra_lai' AND t.ref_id IN (SELECT id FROM vi_pham_tra_lai WHERE trang_thai = 'mo' AND student_id IN (${em})))
  OR (t.loai = 'meeting' AND t.ref_id IN (SELECT mp.id FROM meeting_phan mp WHERE mp.trang_thai = 'mo' AND mp.student_id IN (${em}))))`;
/** Câu SQL: id em của dòng theo dõi đang cập nhật (`viec_theo_doi` không bí danh). */
const SID_THEO_DOI = `(CASE viec_theo_doi.loai WHEN 'bao_ph' THEN (SELECT student_id FROM viec_bao_ph WHERE id = viec_theo_doi.ref_id)
  WHEN 'phoi_hop' THEN (SELECT student_id FROM sos_coordination_actions WHERE id = viec_theo_doi.ref_id)
  WHEN 'tinh_hinh' THEN (SELECT student_id FROM tinh_hinh_hoc_tap WHERE id = viec_theo_doi.ref_id)
  WHEN 'tra_lai' THEN (SELECT student_id FROM vi_pham_tra_lai WHERE id = viec_theo_doi.ref_id)
  ELSE (SELECT mp.student_id FROM meeting_phan mp WHERE mp.id = viec_theo_doi.ref_id) END)`;
const EM_CUA_LOP_JSON = `SELECT student_id FROM enrollments WHERE class_id IN (${DS_JSON}) AND status = 'active'`;
/** Tập em (JSON) ở tham số đánh số `?1` — dùng lại ở MỌI nhánh, gắn một giá trị. */
const EM_1 = 'SELECT value FROM json_each(?1)';

/**
 * (7) TRONG tx của nơi đổi: dòng theo dõi nguồn `gvcn` của việc còn mở → GVCN HIỆN TẠI của lớp em đang học (đổi phân công, Hoàn tác phân công — tính lại sau
 * khi đảo, không nằm trong bản ghi đảo; chuyển lớp; GVCN cũ đã xoá). Lớp chưa có GVCN → giữ người cũ. GVCN mới đã theo dõi sẵn → bỏ dòng cũ. `em` = câu con student_id.
 */
export function theoGvcnHienTai(ids: readonly number[], hoanTac = false): void {
  const ngay = demoToday();
  if (!isIsoDate(ngay) || !ids.length) return;
  /* (rà #1927 (1)) tập em là MỘT tham số JSON `?1` cho mọi nhánh của THEO_DOI_MO_CUA_EM — thêm loại việc không phải đếm lại tham số. */
  const json = JSON.stringify(ids);
  capNhatNguoiNhanTraLai(ids, null, hoanTac);   // TL-1: cả lần xử lý / người ghi hết vai → GVCN hiện tại
  const G = `(SELECT ta.user_id FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active'
      AND ta.effective_from <= '${ngay}' AND (ta.effective_to IS NULL OR ta.effective_to >= '${ngay}') WHERE e.student_id = ${SID_THEO_DOI} AND e.status = 'active' ORDER BY e.id DESC, ta.id LIMIT 1)`;
  const doi = db().prepare(`UPDATE OR IGNORE viec_theo_doi SET user_id = ${G} WHERE id IN (${THEO_DOI_MO_CUA_EM('gvcn', EM_1)}) AND ${G} IS NOT NULL AND ${G} != user_id`).run(json).changes;
  /* GVCN mới đã theo dõi sẵn (UPDATE OR IGNORE bỏ qua) → bỏ dòng `gvcn` của GVCN cũ. */
  const bo = db().prepare(`DELETE FROM viec_theo_doi WHERE id IN (${THEO_DOI_MO_CUA_EM('gvcn', EM_1)}) AND ${G} IS NOT NULL AND ${G} != user_id`).run(json).changes;
  /* TD-HEAD-CX (rà PTA (5)): GVCN cũ kiêm Head / CX mất dòng `gvcn` → đồng bộ lại ngay (chỉ khi có dòng đổi). */
  if (doi + bo) theoDoiVaiBaoPh({ studentIds: ids });
}
/** Đổi GVCN của lớp (`ghiPhanCong`). */
export const theoGvcnCuaLop = (classId: number) => theoGvcnCacLop([classId]);
/** Hoàn tác phân công nhiều lớp: một lượt cho mọi lớp (đọc em một câu). */
export const theoGvcnCacLop = (classIds: readonly number[]) => {
  if (classIds.length) theoGvcnHienTai((db().prepare(`${EM_CUA_LOP_JSON}`).all(JSON.stringify(classIds)) as any[]).map((r) => r.student_id as number));
};

/**
 * (7) TRONG tx của `updateStudent` (đổi / gán / bỏ TVV): dòng `tvv` của việc còn mở → TVV mới (trùng → bỏ dòng cũ; bỏ TVV → bỏ dòng); gán lần đầu → TVV theo dõi
 * hai phần Meeting đang mở của em (như lúc tạo).
 */
export function theoTvvHienTai(hv: number | readonly number[]): void {
  const ids = typeof hv === 'number' ? [hv] : hv;
  if (!ids.length) return;
  const T = `(SELECT consultant_user_id FROM students WHERE id = ${SID_THEO_DOI})`;
  const dk = `id IN (${THEO_DOI_MO_CUA_EM('tvv', EM_1)})`;   // (rà #1927 (1)) một tham số cho mọi nhánh
  const json = JSON.stringify(ids);
  db().prepare(`UPDATE OR IGNORE viec_theo_doi SET user_id = ${T} WHERE ${dk} AND ${T} IS NOT NULL AND ${T} != user_id`).run(json);
  db().prepare(`DELETE FROM viec_theo_doi WHERE ${dk} AND (${T} IS NULL OR ${T} != user_id)`).run(json);
  db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc)
      SELECT 'meeting', mp.id, s.consultant_user_id, 'tvv', NULL, ? FROM meeting_phan mp JOIN students s ON s.id = mp.student_id
       WHERE mp.student_id IN (${DS_JSON}) AND mp.trang_thai = 'mo' AND s.consultant_user_id IS NOT NULL ON CONFLICT(loai, ref_id, user_id) DO NOTHING`).run(nowIso(), json);
  donGiaoHetHieuLuc({ studentIds: ids, mayDat: true }, null);   // PR-84 (N291 B1): TVV cũ chi nhánh khác đang làm nốt mà HV đổi TVV → việc về người theo luật
  theoDoiVaiBaoPh({ studentIds: ids });   // TD-HEAD-CX: có / hết TVV → Head thôi / thành người theo luật; TVV mới trùng Head / CX → bỏ dòng
}

// ---------------------------------------------------------------- /my-work: việc giao cho tôi (+ phần Meeting theo luật) — MỘT câu

const VAI_MEETING = new Set([VAI_BPXL, 'cx', 'consultant', 'manager', 'system_admin']);
/** Phần Meeting còn là việc: hành động Meeting đã xác nhận, lượt chưa huỷ, lộ trình chưa có KQ thi thật (N46). Em thôi học: lọc `HV_DANG_HOC` ở câu ngoài. */
/* N282: phần Meeting của lần xử lý vi phạm (`xu_ly_id`) không có dòng phối hợp / lượt — sống khi lần xử lý còn (Hoàn tác xử lý xoá phần cùng lúc). */
const MEETING_SONG = `LEFT JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id LEFT JOIN assessment_attempts a ON a.id = x.attempt_id
       LEFT JOIN discipline_measures dm ON dm.id = mp.xu_ly_id
       WHERE (dm.id IS NOT NULL OR (x.status != 'removed'   -- N91: phần hiện ngay khi lên SOS (không chờ GVCN xác nhận)
         AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')}))`;
/* VAI-0: cột `vai_id` của phần Meeting mang `nguoi_luat` (người chốt lúc sinh) — `luatMeeting` thay bằng người theo luật thật ngay sau câu. */
/* N282: th_id = lần xử lý (phần Meeting vi phạm) · kind / ten = bậc xử lý khi không có dòng phối hợp. */
const COT_MEETING = `'meeting', mp.id, COALESCE(mp.student_id, x.student_id), mp.phu_trach_id, mp.giao_boi, NULL, mp.han_chon, a.kind || ':' || COALESCE(a.class_id, 0), mp.phoi_hop_id, mp.xu_ly_id, a.attempt_no, COALESCE(x.kind, dm.kind), dm.custom_name, (SELECT MAX(c.sos_level) FROM sos_cases c WHERE c.attempt_id = x.attempt_id), mp.branch_id, mp.tao_luc, mp.phan, mp.nguoi_luat,
              NULL, NULL, NULL`;
/** TL-1 (N61): vi phạm / lần xử lý bị trả lại — `kind` = tên vi phạm (hoặc loại xử lý), `ten` = tên tự đặt của xử lý, `pb` = tên người trả, `tao` = lúc trả. */
/* `bl` = id người trả (cờ làm thay N64); `vai_id` = người nhận theo luật (`nguoi_nhan`, dòng "Tất cả" của Head). LEFT JOIN trong vế — không câu con theo dòng (rà #1927). */
const COT_TRA_LAI = `SELECT 'tra_lai', t.id, t.student_id, t.phu_trach_id, t.giao_boi, COALESCE(t.han_chon, t.han), t.han_chon, t.ly_do, t.violation_id, t.measure_id, t.nguoi_tra,
              COALESCE(NULLIF(tx.ten, ''), tx.description, tm.kind), ${TEN_LAN_SQL('tm')}, NULL, tu.full_name, t.tra_luc, NULL, t.nguoi_nhan, NULL, NULL, CASE WHEN ${SUA_LA_GVCN_SQL('t.id', 't.student_id')} THEN 'gvcn' END
         FROM vi_pham_tra_lai t LEFT JOIN violations tx ON tx.id = t.violation_id LEFT JOIN discipline_measures tm ON tm.id = t.measure_id LEFT JOIN users tu ON tu.id = t.nguoi_tra`;
/**
 * (B) Người giữ vai BPXL / GĐCN / CX — MỘT câu mỗi request (bộ nhớ request), chỉ khi có phần Meeting cần xét (không câu con theo từng dòng). Sắp theo lúc được gán.
 */
export const nguoiGiuVai = () => nho('gv1:vai-meeting', () => {
  const m = new Map<string, { u: number; b: number | null; ten: string }[]>();
  for (const r of db().prepare(`SELECT r.key, ur.user_id AS u, ur.branch_id AS b, uu.full_name AS ten FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users uu ON uu.id = ur.user_id
      WHERE r.key IN ('${VAI_BPXL}', '${VAI_GDCN}', 'cx') AND ur.status = 'active' AND uu.status = 'active' AND uu.deleted_at IS NULL ORDER BY ur.created_at, ur.id`).all() as any[]) {
    m.set(r.key, [...(m.get(r.key) ?? []), { u: r.u, b: r.b ?? null, ten: r.ten }]);
  }
  return m;
});
const VAI_KQ_HOP = (viPham: boolean) => (viPham ? ['cx', VAI_GDCN] : [VAI_GDCN, 'cx']);
/** VAI-0 (N74 / N75), N509, N524: bậc nhận phần Meeting theo thứ tự — Xếp lịch họp: BPXL · Kết quả họp: SOS (gặp HV) GĐCN → CX chi nhánh, vi phạm (gặp PH) CX toàn hệ thống
 *  (`cn` null) → CX chi nhánh → GĐCN. */
const BAC_PHAN = (phan: string, viPham: boolean, cn: number | null): { vai: string; cn: number | null }[] => [
  ...(phan === 'ket_qua' && viPham ? [{ vai: 'cx', cn: null }] : []),
  ...(cn == null ? [] : (phan === 'xep_lich' ? [VAI_BPXL] : VAI_KQ_HOP(viPham)).map((vai) => ({ vai, cn })))];
export type LuatMeeting = { u: number; ten: string; vai: string };
/**
 * VAI-0 (N74): MỘT người theo luật của phần Meeting ở chi nhánh `cn` — người đã chốt lúc sinh (`nguoi_luat`) còn giữ vai (BPXL: mọi chi nhánh — N77; GĐCN / CX: đúng
 * chi nhánh hoặc toàn hệ thống) → người đó; không → người gán sớm nhất theo thứ tự `BAC_PHAN`. null = không ai
 * → nơi gọi lùi (Xếp lịch: TVV của em → Head; Kết quả: Head). 0 câu thêm (bộ nhớ `nguoiGiuVai`).
 */
export function luatMeeting(phan: string, cn: number | null, nguoiLuat: number | null | undefined, viPham: boolean): LuatMeeting | null {
  const m = nguoiGiuVai();
  /* Chưa chốt (chi nhánh chưa ai giữ vai lúc sinh) → giữ người lùi (TVV / Head), không tự nhảy sang người mới vào chi nhánh (N74). */
  if (!nguoiLuat) return null;
  for (const k of phan === 'xep_lich' ? [VAI_BPXL] : VAI_KQ_HOP(viPham)) {
    const x = (m.get(k) ?? []).find((y) => y.u === nguoiLuat && (k === VAI_BPXL || y.b === null || y.b === cn));
    if (x) return { u: x.u, ten: x.ten, vai: k };
  }
  /* Người đã chốt hết vai / nghỉ → người gán sớm nhất của bậc đầu còn người (ổn định). */
  for (const k of BAC_PHAN(phan, viPham, cn)) { const x = (m.get(k.vai) ?? []).find((y) => y.b === k.cn); if (x) return { u: x.u, ten: x.ten, vai: k.vai }; }
  return null;
}
/**
 * QUYỀN-DÒNG (chủ SP 02/12): MỘT người giữ phần Meeting chưa giao tay — Công việc (dòng "của tôi" / người đứng tên), panel + đường ghi (`docViec` → `phuTrach`), Tuyến
 * dùng CHUNG. N58 / N74: người theo luật (`luatMeeting`) → Xếp lịch: TVV của HV CÒN VAI (hết vai = chưa có TVV) → MỘT Head (`headCua`).
 * `cn` = chi nhánh HIỆN TẠI của HV cho CẢ luật lẫn người lùi (PTA 02/12, N74 "chi nhánh HV"): `meeting_phan.branch_id` chỉ là ảnh chụp để lọc theo chỉ mục,
 * đồng bộ khi HV đổi CN — đọc nó cho luật mà CN HV cho người lùi thì hai nửa có thể lệch nhau. Phần HV chưa có CN → nơi gọi truyền CN của phần. 0 câu thêm.
 */
export function nguoiMeeting(phan: string, cn: number | null, nguoiLuat: number | null | undefined, tvv: number | null | undefined, viPham: boolean):
  { u: number | null; luat: LuatMeeting | null; laTvv: boolean } {
  const luat = luatMeeting(phan, cn, nguoiLuat, viPham);
  if (luat) return { u: luat.u, luat, laTvv: false };
  if (phan === 'xep_lich' && tvv && tvvConVai(tvv, cn)) return { u: tvv, luat: null, laTvv: true };
  return { u: headCua(cn), luat: null, laTvv: false };
}
/** N470: người giữ các phần Meeting còn mở — `ds` = JSON [phần, người được giao, người theo luật][] đọc cùng câu của nơi gọi. */
export const nguoiGiuHop = (ds: string, cn: number | null, tvv: number | null | undefined, viPham: boolean): (number | null)[] =>
  (JSON.parse(ds) as [string, number | null, number | null][]).map(([phan, pt, luat]) => pt ?? nguoiMeeting(phan, cn, luat, tvv, viPham).u);
/**
 * RA-2711 (rà #2290): phần Meeting CHƯA SINH (bước ○ của Tuyến) — VAI giữ phần ở chi nhánh em theo thứ tự của phần (`BAC_PHAN`) + mọi
 * người của bậc đầu còn người. Không đoán tên: người cụ thể chọn lúc sinh theo ít việc (`chonNguoiLuat`). Không ai → null (nơi gọi lùi như cũ).
 */
export const TEN_VAI_PHAN: Record<string, string> = { [VAI_BPXL]: 'CVXL', [VAI_GDCN]: 'GĐCN', cx: 'CX' };
export function vaiMeetingXemTruoc(phan: string, cn: number | null, viPham: boolean): { ids: number[]; ten: string } | null {
  const m = nguoiGiuVai();
  for (const k of BAC_PHAN(phan, viPham, cn)) { const ds = (m.get(k.vai) ?? []).filter((y) => y.b === k.cn); if (ds.length) return { ids: [...new Set(ds.map((y) => y.u))], ten: TEN_VAI_PHAN[k.vai] ?? k.vai }; }
  return null;
}
/** Lớp đang học của em (việc BPXL theo lớp — N77). */
const lopCuaEm = (studentId: number): number | null => (db().prepare(`SELECT e.class_id AS c FROM enrollments e WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1`)
  .get(studentId) as any)?.c ?? null;
/** VAI-0 (N74): chốt người nhận lúc SINH phần Meeting — Xếp lịch: CVXL của lớp em → BPXL chi nhánh ít việc nhất · Kết quả: bậc đầu còn người (`BAC_PHAN`), người ít việc nhất. */
export const chonNguoiLuat = (phan: string, cn: number | null, studentId: number, viPham: boolean, lop?: number | null): number | null =>
  phan === 'xep_lich' ? nguoiNhanTuDong(VAI_BPXL, cn, { lopId: lop !== undefined ? lop : lopCuaEm(studentId) }) : BAC_PHAN(phan, viPham, cn).reduce<number | null>((u, k) => u ?? itViecNhat(nhomVaiCn(k.vai, k.cn)), null);
/** TRONG tx: chốt `nguoi_luat` cho các phần Meeting đang mở chưa có (migrate VAI-0; `ids` = chỉ các phần này). Trả số dòng ghi. */
export function chotNguoiLuatMeeting(ids?: readonly number[]): number {
  const ds = db().prepare(`SELECT mp.id, mp.phan, mp.xu_ly_id AS xl, s.id AS sid, ${CHI_NHANH_EM} AS cn FROM meeting_phan mp
      JOIN students s ON s.id = ${SID_VIEC.meeting('mp')} WHERE mp.trang_thai = 'mo' AND ${ids ? `mp.id IN (${DS_JSON})` : 'mp.nguoi_luat IS NULL'}`).all(...(ids ? [JSON.stringify(ids)] : [])) as any[];
  let n = 0;
  for (const r of ds) {
    const u = chonNguoiLuat(r.phan, r.cn ?? null, r.sid, r.xl != null);
    n += db().prepare('UPDATE meeting_phan SET nguoi_luat = ? WHERE id = ? AND nguoi_luat IS NOT ?').run(u, r.id, u).changes;
  }
  return n;
}

/**
 * Việc người khác giao cho tôi (ba bảng có `phu_trach_id = tôi`, đi chỉ mục một phần) + phần Meeting (giao cho tôi; theo luật ở chi nhánh tôi có vai
 * BPXL / CX / TVV / Head / Quản trị — nhánh riêng đi chỉ mục `idx_meeting_phan_mo` theo chi nhánh, không quét). MỘT câu UNION ALL (+ một câu người giữ vai mỗi
 * request khi có phần Meeting). GV thuần: mọi nhánh lọc `phu_trach_id = ?` → 0 dòng khi không ai giao. `tatCa` (Head / QT / CX "Tất cả"): thêm phần Meeting của
 * người khác trong phạm vi, đứng tên người giữ. `studentId`: một em (dải "Việc cần làm" hồ sơ HV) — lọc ngay trong từng vế.
 * `meeting_phan.branch_id` cập nhật khi em đổi chi nhánh (`sauDoiChiNhanhEm`); người giữ / quyền theo chi nhánh hiện tại của em.
 */
/* VH-1 (PTA mục 10): `vanHanh` — thêm vế việc Vận hành còn mở giao cho tôi (chỉ mục một phần `idx_task_giao_mo`) vào CÙNG câu; không câu nào thêm. */
export function viecGiaoChoToi(p: Principal, o: { today: string; branchId?: number | null; studentId?: number; tatCa?: boolean; vanHanh?: boolean; /** Đợt 71f: "Tất cả" gồm mọi việc con đang mở (hộp Chọn người đếm). */ moiCon?: boolean }): WorkItem[] {
  const vai = p.grants.filter((g) => VAI_MEETING.has(g.roleKey));
  const toanBo = vai.some((g) => g.branchId === null);
  const cn = [...new Set(vai.map((g) => g.branchId).filter((b): b is number => b !== null))];
  /* Tham số theo thứ tự xuất hiện (không đánh số: nhánh Meeting / một em có hay không). */
  const thamSo: unknown[] = [];
  const em = (bd: string) => (o.studentId ? ` AND ${bd}.student_id = ?` : '');
  const veToi = (sql: string, bd: string) => { thamSo.push(p.userId, ...(o.studentId ? [o.studentId] : [])); return `${sql}${em(bd)}`; };
  const ve: string[] = [
    veToi(`SELECT 'bao_ph' AS loai, v.id AS id, v.student_id AS student_id, v.phu_trach_id AS phu_trach_id, v.giao_boi AS giao_boi, v.han AS han, v.han_chon AS han_chon, ${NHAN_BP_SQL('v')} AS nhan,
              v.phoi_hop_id AS ph_id, v.tinh_hinh_id AS th_id, CASE WHEN v.vi_pham_them IS NULL THEN v.bao_lai_cua ELSE -v.bao_lai_cua END AS bl, COALESCE(m.kind, (SELECT x.kind FROM sos_coordination_actions x WHERE x.id = v.phoi_hop_id)) AS kind, ${CAU_PH_SQL('v')} AS ten, NULL AS so_lan,
              /* TUYEN-2 (rà PTA #2273 P2-1): nguồn × đợt như /my-work theo luật (nguonBaoPh) — pb = lượt (MTn) của nguồn TVV · tao / phan = lớp MỚI lệnh chuyển lớp (N193; phan = JSON [mã, tuần vào, hướng, mã lớp cũ, lenh_mau], khác NULL = việc Chuyển lớp). */
              (SELECT a.attempt_no FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id WHERE x.id = v.phoi_hop_id) AS pb,
              (SELECT l.lop_dich_id FROM lenh_chuyen_lop l WHERE l.id = v.lenh_chuyen_id) AS tao,
              CASE WHEN v.lenh_chuyen_id IS NOT NULL THEN COALESCE((SELECT json_array(c.code, l.tuan_bat_dau, l.huong, (SELECT n.code FROM classes n WHERE n.id = l.lop_nguon_id), v.lenh_mau) FROM lenh_chuyen_lop l JOIN classes c ON c.id = l.lop_dich_id WHERE l.id = v.lenh_chuyen_id), '[]') END AS phan,
              (SELECT CASE WHEN x.kind != 'bao_ph_tvv' THEN ${sosLuotSql('a')} END FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id WHERE x.id = v.phoi_hop_id) AS vai_id, v.tao_luc AS tao_luc,   -- vai_id của vế bao_ph = mức SOS
                -- N479: hạn khi HV quay lại học
              ${SU_KIEN_TAM_DUNG_SQL('v.student_id')} AS quay_lai,   -- rà 25/11 PR 2 (N34 ③): Trao đổi với PH = sự kiện Tạm dừng / Quay lại (JSON, khoangTuSuKien); Vận hành dùng cột này cho tên HV
              CASE WHEN v.tra_lai_id IS NOT NULL THEN CASE WHEN ${SUA_LA_GVCN_SQL('v.tra_lai_id', 'v.student_id')} THEN 'gvcn' ELSE 'gv' END END AS cho   -- N295 ⑭ (chữ, không trùng cho = 1 của Vận hành)
         FROM viec_bao_ph v LEFT JOIN discipline_measures m ON m.id = COALESCE(v.measure_id, v.bao_lai_cua) WHERE v.phu_trach_id = ? AND v.trang_thai = 'mo'
          AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id WHERE x.id = v.phoi_hop_id AND ${LOP_TU_DAT_SQL('a.class_id')})   -- N539 ㉖
        `, 'v'),
    /* như dòng theo luật (dongPhoiHopTheoViec · Trao đổi với PH về kết quả Test) */
    veToi(`SELECT 'phoi_hop', x.id, x.student_id, x.phu_trach_id, x.giao_boi, NULL, x.han_chon, NULL, x.attempt_id, NULL, NULL, x.kind, x.custom_name, a.attempt_no, x.pb_moc, x.created_at, NULL, NULL, NULL, NULL, NULL
         FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
        WHERE x.phu_trach_id = ? AND x.status = 'pending'
          AND x.kind != 'talk_family' AND NOT ${CHON_DA_MO('x')} AND a.status != 'cancelled' AND COALESCE(a.kind, 'mock') = 'mock' AND NOT ${LUOT_SAU_THI_SQL('a')}`, 'x'),   // BAOPH-0: nguồn TVV ở viec_bao_ph
    /* BAOPH-0 (4.6): Xử lý vi phạm giao cho tôi (N278 ②: bỏ Đã thực hiện) (chỉ mục một phần `idx_viec_xu_ly_giao` / `idx_dm_giao`) — hạn + còn việc theo `trangThaiYThuc` ở dưới. */
    veToi(`SELECT 'xu_ly', x.id, x.student_id, x.phu_trach_id, x.giao_boi, NULL, x.han_chon, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, x.tao_luc, NULL, NULL, NULL, NULL, NULL
         FROM viec_xu_ly x WHERE x.phu_trach_id = ? AND x.trang_thai = 'mo'`, 'x'),
    veToi(`SELECT 'tinh_hinh', t.id, t.student_id, t.phu_trach_id, t.giao_boi, t.han, NULL, t.noi_dung, NULL, NULL, NULL, NULL, (SELECT u.full_name FROM users u WHERE u.id = t.nguoi_gui), NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL
         FROM tinh_hinh_hoc_tap t WHERE t.phu_trach_id = ? AND t.trang_thai = 'mo' AND t.chieu = 'tvv_gvcn'`, 't'),
    /* TL-1 (N61): giao cho tôi (chỉ mục `idx_tra_lai_giao`) + người nhận theo luật là tôi, chưa giao ai (chỉ mục một phần `idx_tra_lai_nhan`) — cùng câu, 0 dòng khi không có. */
    veToi(`${COT_TRA_LAI} WHERE t.phu_trach_id = ? AND t.trang_thai = 'mo'`, 't'),
    veToi(`${COT_TRA_LAI} WHERE t.nguoi_nhan = ? AND t.phu_trach_id IS NULL AND t.trang_thai = 'mo'`, 't'),
  ];
  if (o.vanHanh) {
    /* Cột như các vế: nhan = tên việc, ph_id = việc cha, th_id = nhóm (việc con theo nhóm việc cha), kind = tiến độ, ten = tên việc cha, pb = chi nhánh,
       phan = hạng mục (VH-1b, N62; việc con theo cha), bl = lớp liên quan.
       B2-06 (AUDIT-2111): HV liên quan (`task_students` của việc / việc cha) — quay_lai = tên các em (dòng phụ; student_id giữ NULL: dòng Vận hành không là việc
       của một em ở các bộ lọc / gộp); hồ sơ HV (`studentId`):
       chỉ việc có em này. Câu con chỉ chạy trên dòng Vận hành còn mở giao cho tôi (vài dòng, chỉ mục `task_id`) — CÙNG câu, không thêm câu. */
    /* CHA-CON: việc nhiều tầng — hạng mục / lớp / HV theo việc GỐC (`gt`, câu con chỉ cho dòng có cha); `pt` = việc cha trực tiếp (tên ở dòng phụ). */
    const hv = `FROM task_students ts WHERE ts.task_id IN (t.id, pt.id, gt.id) AND ts.case_id IS NULL`;
    const COT_VH = (chaO = 'NULL') => `SELECT 'van_hanh', t.id, NULL, t.assignee_user_id, CASE WHEN t.created_by != t.assignee_user_id THEN t.created_by END, t.due_date, NULL, t.title, t.parent_task_id,
              COALESCE(pt.group_id, t.group_id), COALESCE(t.class_id, pt.class_id, gt.class_id), t.progress,
              COALESCE(pt.title, (SELECT k_.nhan FROM viec_khoa k_ WHERE t.cha_loai = 'khoa' AND k_.id = t.cha_id)), NULL, t.branch_id, ${chaO}, COALESCE(gt.hang_muc, t.hang_muc), NULL, NULL,
              (SELECT GROUP_CONCAT(ten, ', ') FROM (SELECT DISTINCT s.full_name AS ten FROM task_students ts JOIN students s ON s.id = ts.student_id WHERE ts.task_id IN (t.id, pt.id, gt.id) AND ts.case_id IS NULL)),
              CASE WHEN ${TU_GIAO_SQL('t')} THEN 1 END
         FROM tasks t LEFT JOIN tasks pt ON pt.id = t.parent_task_id LEFT JOIN tasks gt ON t.parent_task_id IS NOT NULL AND gt.id = ${GOC_VH('t.parent_task_id')}`;
    const emVh = o.studentId ? ` AND EXISTS (SELECT 1 ${hv} AND ts.student_id = ?)` : '';
    thamSo.push(p.userId, ...(o.studentId ? [o.studentId] : []));
    ve.push(`${COT_VH()}
        WHERE t.assignee_user_id = ? AND t.progress NOT IN ('done','stopped') AND t.kind = 'branch_ops' AND NOT ${KHUNG_SQL('t')}
          AND ${CON_LAM('t.assignee_user_id')}${emVh}`);   // N204 H1: khung tuyến không là việc cần làm — Đang theo dõi
    /* N226 (L-VT2): đề nghị hạn việc tay chờ TÔI (người giao = người tạo, còn vai) duyệt — dòng "Duyệt hạn" (giao_boi = người đề nghị, ten = hạn đề nghị, so_lan = thẻ).
       Chỉ mục một phần `idx_ycd_loai_doi_tuong_cho` (thẻ đang chờ, ít dòng). Cùng câu. */
    if (!o.studentId) {
      thamSo.push(p.userId);
      ve.push(`SELECT 'duyet_han', t.id, NULL, t.created_by, y.nguoi_xin, y.han_duyet, NULL, t.title, NULL, NULL, NULL, NULL, json_extract(y.du_lieu, '$.han'), y.id, t.branch_id,
              NULL, NULL, NULL, NULL, NULL, NULL
         FROM yeu_cau_duyet y JOIN tasks t ON t.id = y.doi_tuong_id
        WHERE y.loai = 'doi_han' AND y.doi_tuong_loai = 'viec:van_hanh' AND y.trang_thai = 'cho' AND t.created_by = ? AND json_extract(y.du_lieu, '$.nguoiGiao') = t.created_by
          AND t.progress NOT IN ('done', 'stopped')
          AND ${CON_LAM('t.created_by')}`);
    }
    /* N128 ④ (chủ SP 02/12: việc giao tay MỘT nơi — bỏ "Bảng giao việc"): "Tất cả" của người quản lý Vận hành (Head / Quản trị / CX) có việc Vận hành đang mở
       của người khác (kể cả người giữ đã nghỉ — để đổi người / hạn). CÙNG tập bảng cũ (`listMgmtTasks`): chỉ việc GỐC (việc con xem trong panel việc chính — không
       dòng lặp), KHÔNG việc con của Ý thức / nguồn khác (`cha_loai`), phạm vi chi nhánh lọc NGAY TRONG SQL bằng cùng hàm `phamVi` (Toàn hệ thống + chi nhánh trong phạm vi;
       lọc một chi nhánh: chi nhánh đó + Toàn hệ thống như dòng Vận hành của tôi). Cùng câu (một vế UNION), không N+1. Rà bảo mật PTA #2554. */
    const pvVh = o.tatCa ? phamViVanHanh(p) : null;
    if (pvVh && !pvVh.none) {
      /* N203 #2, #3: việc "Chưa giao" (người giữ hết vai — `vanHanhHetHieuLuc`) hiện cả khi là việc con / việc Giao GV theo lớp — không thì không ai thấy. */
      const loc = ['t.assignee_user_id IS NOT ?', "t.progress NOT IN ('done','stopped')", `NOT ${TU_GIAO_SQL('t')}`,   // N226 L-VT3: việc tự giao của người khác không vào "Tất cả"
        /* Đợt 71f: việc con mà việc chính không còn ở danh sách (đã xong, đã dừng, người khác tự giao) cũng hiện; `moiCon` = mọi việc con (chỉ để đếm). */
        /* N204 H1: khung tuyến không là việc của ai — thay bằng các việc con giao tay của khung (không thì không ai thấy ở "Tất cả"). */
        `((t.kind = 'branch_ops' AND t.cha_loai IS NULL AND ((t.parent_task_id IS NULL AND NOT ${KHUNG_SQL('t')})
          OR EXISTS (SELECT 1 FROM tasks k_ WHERE k_.id = t.parent_task_id AND (${KHUNG_SQL('k_')} OR k_.progress IN ('done', 'stopped') OR (${TU_GIAO_SQL('k_')} AND k_.assignee_user_id IS NOT ?)))))
          OR (t.kind = 'branch_ops' AND ${o.moiCon ? '1' : `t.cha_loai IS NOT NULL AND ${CHA_XONG_SQL('t')}`} AND NOT ${KHUNG_SQL('t')}) OR (t.assignee_user_id IS NULL AND NOT ${KHUNG_SQL('t')}))`];
      const ts: unknown[] = [p.userId, p.userId];
      if (!pvVh.all) { loc.push(`(t.branch_id IS NULL OR t.branch_id IN (${DS_JSON}))`); ts.push(JSON.stringify(pvVh.branchIds)); }
      if (o.branchId) { loc.push('(t.branch_id IS NULL OR t.branch_id = ?)'); ts.push(o.branchId); }
      thamSo.push(...ts, ...(o.studentId ? [o.studentId] : []));
      ve.push(`${COT_VH(o.moiCon ? undefined : CHA_O_SQL('t'))}
        WHERE ${loc.join(' AND ')}${emVh}`);
    }
  }
  /* TL-1 (rà #1927): Head / Quản trị / CX "Tất cả" — việc trả lại của người khác (đứng tên người giữ), lọc phạm vi chi nhánh ở dưới. Chỉ mục một phần `idx_tra_lai_nhan` (mở). */
  const xemTatCaTraLai = !!o.tatCa && p.grants.some((g) => g.roleKey === 'manager' || g.roleKey === 'system_admin' || g.roleKey === 'cx');
  if (xemTatCaTraLai) ve.push(veToi(`${COT_TRA_LAI} WHERE t.trang_thai = 'mo' AND COALESCE(t.phu_trach_id, t.nguoi_nhan) IS NOT ?`, 't'));
  ve.push(veToi(`SELECT ${COT_MEETING} FROM meeting_phan mp ${MEETING_SONG} AND mp.phu_trach_id = ? AND mp.trang_thai = 'mo'`, 'mp'));
  /* VAI-0 (N74 / N77): phần theo luật chốt cho tôi (`nguoi_luat`, chỉ mục `idx_meeting_phan_luat`) — kể cả chi nhánh tôi không có grant (CVXL nhận lớp chi nhánh khác). */
  ve.push(veToi(`SELECT ${COT_MEETING} FROM meeting_phan mp ${MEETING_SONG} AND mp.nguoi_luat = ? AND mp.phu_trach_id IS NULL AND mp.trang_thai = 'mo'`, 'mp'));
  if (vai.length) {
    /* N118: người xem chỉ có vai BPXL (lead BPXL ở "Tất cả") — chỉ phần Xếp lịch họp của người khác (Kết quả meeting không — N57). */
    const chiXep = o.tatCa && vai.every((g) => g.roleKey === VAI_BPXL);
    const loc = [`mp.trang_thai = 'mo'`, ...(toanBo ? [] : [`mp.branch_id IN (${DS_JSON})`]), o.tatCa ? '(mp.phu_trach_id IS NULL OR mp.phu_trach_id != ?)' : 'mp.phu_trach_id IS NULL',
      ...(chiXep ? [`mp.phan = 'xep_lich'`] : [])];
    if (!toanBo) thamSo.push(JSON.stringify(cn));
    if (o.tatCa) thamSo.push(p.userId);
    if (o.studentId) thamSo.push(o.studentId);
    ve.push(`SELECT ${COT_MEETING} FROM meeting_phan mp ${MEETING_SONG} AND ${loc.join(' AND ')}${em('mp')}`);
  }
  /* LPB-0 (N73 ⑥): việc BPXL "Nhận thông tin" (việc của lớp — không ở dải một em): giao cho tôi · theo luật chốt cho tôi (còn hiệu lực) · "Tất cả" của Head / QT / CX /
     lead BPXL (lọc chi nhánh ở dưới). Chỉ mục một phần `idx_viec_nhan_tin_giao` / `idx_viec_nhan_tin_luat`; vế "Tất cả" quét việc đang mở (ít dòng). */
  if (!o.studentId) {
    /* LPB-2a (PTA rà #2292): ô `ten` (NULL ở vế này) mang chi tiết dòng — Chuyển lớp: {"hv","cu"} (lệnh còn hiệu lực, HV không Lưu trữ; tên HV để tìm, mã lớp cũ) · Đổi GV: {"mon"} — cùng câu. */
    const COT_NT = `SELECT 'nhan_tin', v.id, NULL, v.phu_trach_id, v.giao_boi, v.han, v.han_chon, ${LOP_NT_SQL}, NULL, NULL, v.class_id, v.loai,
        ${CHI_TIET_NT_SQL},
        CASE v.loai WHEN 'doi_gv' THEN (SELECT COUNT(DISTINCT e.student_id) FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = v.class_id AND e.status = 'active' AND ${HV_DANG_HOC_SQL('s')})
          ELSE (SELECT COUNT(*) FROM viec_nhan_tin_dong d LEFT JOIN lenh_chuyen_lop l ON l.id = d.lenh_id LEFT JOIN students s ON s.id = l.student_id   -- RA-2711: bỏ HV Lưu trữ như panel xemNhanTin
          WHERE d.viec_id = v.id AND COALESCE(d.mau, '') != 'x' AND s.archived_at IS NULL) END, v.branch_id, v.tao_luc, NULL, v.nguoi_luat, NULL, NULL, NULL FROM viec_nhan_tin v JOIN classes c ON c.id = v.class_id`;
    const tatCaNt = !!o.tatCa && (laLeadBpxl(p) || p.grants.some((g) => g.roleKey === 'manager' || g.roleKey === 'system_admin' || g.roleKey === 'cx'));
    ve.push(`${COT_NT} WHERE v.phu_trach_id = ? AND v.trang_thai = 'mo'`, `${COT_NT} WHERE v.nguoi_luat = ? AND v.phu_trach_id IS NULL AND v.trang_thai = 'mo'`);   // `nguoi_luat` luôn còn hiệu lực (`nhanTinHetHieuLuc`)
    thamSo.push(p.userId, p.userId);
    if (tatCaNt) { ve.push(`${COT_NT} WHERE v.trang_thai = 'mo' AND COALESCE(v.phu_trach_id, v.nguoi_luat) IS NOT ?`); thamSo.push(p.userId); }
  }
  /* TOC-DO-2511c: `docNho` — Tổng quan kèm "Của tôi" gọi hai lượt Công việc cùng câu; dòng chép vì `vai_id` gán tại chỗ. */
  const rows = docNho(
    `SELECT u.*, s.full_name, s.consultant_user_id AS tvv, e.class_id, c.code AS class_code, COALESCE(c.branch_id, s.branch_id) AS em_branch, g.full_name AS giao_ten,
            tg.ten AS nhom_ten, tg.thu_tu AS nhom_thu_tu, vc.code AS vh_lop FROM (
       ${ve.join(' UNION ALL ')}
     ) u LEFT JOIN students s ON s.id = u.student_id AND ${HV_DANG_HOC_SQL('s')}
     LEFT JOIN enrollments e ON e.id = (SELECT MAX(x.id) FROM enrollments x WHERE x.student_id = s.id AND x.status = 'active')
     LEFT JOIN classes c ON c.id = e.class_id LEFT JOIN users g ON g.id = u.giao_boi
     LEFT JOIN task_groups tg ON u.loai = 'van_hanh' AND tg.id = u.th_id
     LEFT JOIN classes vc ON u.loai = 'van_hanh' AND vc.id = u.bl
    WHERE s.id IS NOT NULL OR u.loai IN ('van_hanh', 'nhan_tin', 'duyet_han')`, ...thamSo).map((r) => ({ ...r }));
  /* QUYỀN-DÒNG: người giữ theo luật (kể cả lùi TVV còn vai → Head) — CÙNG hàm với panel / Tuyến (`nguoiMeeting`). */
  for (const r of rows) if (r.loai === 'meeting') r.vai_id = nguoiMeeting(r.phan, r.em_branch ?? r.pb ?? null, r.vai_id, r.tvv, r.th_id != null).u;
  /* 4.6: hạn mặc định + còn việc của Xử lý vi phạm / Đã thực hiện theo luật Ý thức (một nguồn với dòng GVCN) — chỉ khi có dòng giao (thường 0, 0 câu). */
  const yt = rows.filter((r) => r.loai === 'xu_ly' || r.loai === 'da_thuc_hien');
  const emYt = yt.length ? trangThaiYThuc([...new Set(yt.map((r) => r.student_id as number))], o.today) : null;
  for (const r of yt) {
    const e = emYt!.get(r.student_id);
    r.con = r.loai === 'xu_ly' ? !!e?.conViecXuLy : true;
    r.dung = r.loai === 'xu_ly' && !!e?.choGvSua;   // N504
    r.han = r.dung ? null : r.han_chon ?? (r.loai === 'xu_ly' ? e?.hanXl : e?.daDuyet.find((x) => x.id === r.id)?.han) ?? null;
  }
  const coVai = (key: string, b: number | null) => p.grants.some((g) => laVaiThat(g, key) && (g.branchId === null || g.branchId === b));
  const giu = giuViecQl(p);
  const items: WorkItem[] = [];
  const co = new Set<string>();
  for (const r of rows) {
    const branchId: number | null = r.loai === 'van_hanh' || r.loai === 'nhan_tin' || r.loai === 'duyet_han' ? r.pb ?? null : r.em_branch ?? (r.loai === 'meeting' ? r.pb ?? null : null);
    if (o.branchId && branchId !== o.branchId && !(r.loai === 'van_hanh' && branchId == null)) continue;   // VH-1: việc Toàn hệ thống giao cho tôi hiện ở mọi bộ lọc chi nhánh
    if (r.loai === 'duyet_han') { items.push(dongDuyetHan(r, o.today, p.userId)); continue; }
    if (r.loai === 'van_hanh') {
      if (r.phu_trach_id !== p.userId && !quanLyVanHanh(p, { branchId: branchId ?? null, anyScope: branchId == null })) continue;   // N128 ④: phòng thủ (SQL đã lọc phạm vi) — cùng hàm máy chủ khi sửa việc
      items.push(dongVanHanh(r, o.today, p.userId, r.phu_trach_id ?? null)); continue;
    }
    if (r.loai === 'nhan_tin') {
      if (r.kind === 'doi_gv' ? !JSON.parse(r.ten).mon.length : !r.so_lan) continue;   // hết HV / hết cặp đổi — không còn gì để nhận
      const giuNt = r.phu_trach_id ?? r.vai_id ?? null;
      if (giuNt !== p.userId && !(vaiQuanLy(p, branchId) || laLeadBpxl(p))) continue;
      const it = dongViecGiao(r, o.today, giuNt, giuNt === p.userId);
      if (!co.has(it.key)) { co.add(it.key); items.push(it); }
      continue;
    }
    if (r.con === false) continue;   // 4.6: em hết bắt buộc xử lý / đã có đề xuất chờ duyệt
    let ownerId: number | null = p.userId; let mine = true;
    if (r.loai === 'meeting' && r.phu_trach_id !== p.userId) {
      /* Theo luật (N58, VAI-0 N74 một người): Xếp lịch — CVXL / BPXL chi nhánh, không có → TVV của em, không có → Head; Kết quả — GĐCN → CX chi nhánh, không có → Head. */
      mine = r.phu_trach_id == null && r.vai_id === p.userId;   // `vai_id` = `nguoiMeeting` (TVV hết vai không giữ; không ai → MỘT Head — N92)
      if (!mine && !o.tatCa) continue;
      ownerId = mine ? p.userId : r.phu_trach_id ?? r.vai_id ?? null;
    }
    if (r.loai === 'tra_lai') {
      const giuViec = r.phu_trach_id ?? r.vai_id ?? null;
      if (giuViec !== p.userId) { if (!vaiQuanLy(p, branchId)) continue; ownerId = giuViec; mine = false; }
    }
    const it = dongViecGiao(r, o.today, ownerId, mine);
    if (co.has(it.key)) continue;
    co.add(it.key);
    items.push(it);
  }
  return items;
}

/** N226 (L-VT2): dòng "Duyệt hạn" của người giao — mở panel việc (khối Hạn có Duyệt / Từ chối, đi `/yeu-cau/:id/duyet|tu-choi`). */
function dongDuyetHan(r: any, today: string, uid: number): WorkItem {
  const nhan = 'Duyệt hạn';
  return {
    /* PR-03 (K3-06): `studentName` rỗng — tên việc (r.nhan) đặt ở đây làm web gọt mất tên việc khỏi "Duyệt hạn · {việc}"; dòng phụ nói ai đề nghị. */
    key: `mgmt-han:${r.id}`, group: 'mgmt', urgency: urgencyOf(r.han, today), studentId: null, studentName: '', classId: null, classCode: null,
    attemptId: null, attemptNo: null, caseId: null, level: null, count: null, contextLabel: r.giao_ten ? `${r.giao_ten} đề nghị hạn ${ngayNgan(r.ten)}` : `Đề nghị hạn ${ngayNgan(r.ten)}`,
    reason: nhan, tieuDe: `${nhan} · ${r.nhan}`, actionLabel: nhan, href: `/cong-viec?viec=mgmt:${r.id}`, cn: r.pb ?? null,
    ownerId: uid, owner: null, mine: true, due: r.han ?? null, statusLabel: 'Chờ duyệt', ...(r.giao_ten ? { giaoBoi: r.giao_ten } : {}),
  };
}

/** Đợt 66b: HV của "GVCN / BPXL / Admin nhận thông tin · {HV}" khi hồ sơ HV đã xoá (không còn `task_students`) — lấy ở tên việc; "… · {lớp}" là việc của cả lớp. */
const hvNhanTin = (r: any): string | null => { const ten = /^(?:GVCN|BPXL|Admin) nhận thông tin · (?:.+ · )?([^·]+)$/.exec(r.nhan ?? '')?.[1]; return ten && ten !== r.vh_lop ? ten : null; };

/** VH-1 (8): một dòng "Việc được giao" Vận hành — nhóm (null = Không phân loại), việc cha, người giao. `/cong-viec?viec=mgmt:<id>` mở panel cập nhật tiến độ. */
/** Đợt 83b: nơi tìm việc chính tính lúc đọc của việc con `t` (ô `tao` của dòng Vận hành ở "Tất cả"): khoá dòng Công việc, việc khung `khung:{loại}:{id}`. Việc con của đợt trước → NULL. */
const CHA_O_SQL = (t: string) => `CASE ${t}.cha_loai WHEN 'sos' THEN 'sos_cha:' || ${t}.cha_id WHEN 'khoa' THEN (SELECT x_.khoa FROM viec_khoa x_ WHERE x_.id = ${t}.cha_id)
    WHEN 'xu_ly' THEN (SELECT 'yt_xu_ly:' || x_.id FROM viec_xu_ly x_ WHERE x_.id = ${t}.cha_id AND x_.trang_thai = 'mo')
    ${LOAI_KHUNG.map((l) => `WHEN '${l}' THEN (SELECT 'khung:${l}:' || x_.id FROM ${BANG_KHUNG[l]} x_ WHERE x_.id = ${t}.cha_id AND x_.trang_thai = 'mo')`).join(' ')} END`;
/** Đợt 83b: bỏ việc con mà việc chính đang ở danh sách `items` (mở từ việc chính, không lặp dòng). Việc khung hỏi thẳng việc còn mở không (chỉ khi có việc con như vậy). */
export function boConCoChinh(items: (WorkItem & { chaO?: string })[]): void {
  const con = items.filter((it) => it.chaO);
  if (!con.length) return;
  const co = new Set(items.map((it) => it.key)), lo = new Map<LoaiKhung, number[]>();
  for (const it of con) { const [, l, id] = /^khung:(\w+):(\d+)$/.exec(it.chaO!) ?? []; if (l) lo.set(l as LoaiKhung, [...(lo.get(l as LoaiKhung) ?? []), Number(id)]); }
  for (const [l, ids] of lo) for (const [id, v] of docViecLo(l, ids)) if (v.mo) co.add(`khung:${l}:${id}`);
  const giu = items.filter((it) => !it.chaO || !co.has(it.chaO));
  for (const it of con) delete it.chaO;
  items.splice(0, items.length, ...giu);
}
function dongVanHanh(r: any, today: string, uid: number, giu: number | null = uid): WorkItem {
  const nhan = TASK_PROGRESS_LABEL[r.kind as TaskProgress] ?? r.kind;
  return {
    key: `mgmt:${r.id}`, group: 'mgmt', urgency: urgencyOf(r.han, today), studentId: null, studentName: r.nhan, classId: r.bl ?? null, classCode: r.vh_lop ?? null,
    attemptId: null, attemptNo: null, caseId: null, level: null, count: null, contextLabel: r.ten ? `Việc con của: ${r.ten}` : 'Công việc quản lý',
    reason: nhan, tieuDe: r.nhan, actionLabel: 'Cập nhật', href: `/cong-viec?viec=mgmt:${r.id}`, cn: r.pb ?? null, ...(r.ph_id ? { chaId: r.ph_id as number } : {}),
    /* N128 ④: việc của người khác ("Tất cả" của Head / QT / CX) đứng tên người giữ; tên điền ở `myWork` (một câu chung). */
    ownerId: giu, owner: null, mine: giu === uid, due: r.han ?? null, statusLabel: nhan, tienDo: r.kind,
    nhomViec: r.th_id && r.nhom_ten ? { id: r.th_id, ten: r.nhom_ten, thuTu: r.nhom_thu_tu } : null, ...(r.giao_ten ? { giaoBoi: r.giao_ten } : {}),
    /* VH-1b (N62): hạng mục chính thống → web xếp dòng vào đúng mục / tab đó (`mucCuaViec`, `tabCuaViec`), mục tự hiện khi người nhận chưa có. */
    ...(r.phan ? { hangMuc: r.phan } : {}),
    /* B2-06: tên HV liên quan — dòng phụ của dòng Vận hành (`DanhSachViec`). */
    ...(r.quay_lai ?? hvNhanTin(r) ? { hocVienLienQuan: String(r.quay_lai ?? hvNhanTin(r)) } : {}),
    /* N226 L-VT3: việc tự giao (ô `cho` của vế Vận hành) — người khác xem (Của một GV, hồ sơ GV, Đã hoàn thành) bỏ dòng này. */
    ...(r.cho === 1 ? { tuGiao: true } : {}),
    ...(r.tao ? { chaO: r.tao as string } : {}),
  };
}

/**
 * VX-DU ("Vừa xong 7 ngày"): việc tay giao cho tôi đã Hoàn thành từ `tu` (lúc, ISO) — cùng cột + `dongVanHanh` với dòng Công việc (khoá `mgmt:{id}`, hạng mục, nhóm).
 * `{ id }`: đúng một việc, của bất kì ai. MỘT câu (chỉ mục `idx_task_assignee`); `xongLuc` = `completed_at`. N274 (PR-59): `uid` nhiều người (Leader xem Đã hoàn thành của phạm vi) — vẫn một câu.
 */
export function viecTayXongCuaToi(uid: number | readonly number[] | { id: number }, tu: string, today: string): (WorkItem & { xongLuc: string; aiTen: string | null })[] {
  const mot = typeof uid === 'object' && 'id' in uid ? uid.id : null;
  const ds = (db().prepare(`SELECT t.id, t.title AS nhan, t.parent_task_id AS ph_id, COALESCE(pt.group_id, t.group_id) AS th_id, COALESCE(t.class_id, pt.class_id, gt.class_id) AS bl,
        t.progress AS kind, pt.title AS ten, t.branch_id AS pb, COALESCE(gt.hang_muc, t.hang_muc) AS phan, t.due_date AS han, t.completed_at,
        (SELECT GROUP_CONCAT(ten, ', ') FROM (SELECT DISTINCT s.full_name AS ten FROM task_students ts JOIN students s ON s.id = ts.student_id WHERE ts.task_id IN (t.id, pt.id, gt.id) AND ts.case_id IS NULL)) AS quay_lai,
        g.full_name AS giao_ten, tg.ten AS nhom_ten, tg.thu_tu AS nhom_thu_tu, vc.code AS vh_lop, CASE WHEN ${TU_GIAO_SQL('t')} THEN 1 END AS cho, t.assignee_user_id AS ai, (SELECT full_name FROM users WHERE id = t.assignee_user_id) AS ai_ten
      FROM tasks t LEFT JOIN tasks pt ON pt.id = t.parent_task_id LEFT JOIN tasks gt ON t.parent_task_id IS NOT NULL AND gt.id = ${GOC_VH('t.parent_task_id')}
      LEFT JOIN users g ON g.id = t.created_by AND t.created_by != t.assignee_user_id LEFT JOIN task_groups tg ON tg.id = COALESCE(pt.group_id, t.group_id)
      LEFT JOIN classes vc ON vc.id = COALESCE(t.class_id, pt.class_id, gt.class_id)
     WHERE ${mot === null ? 't.assignee_user_id IN (SELECT value FROM json_each(?))' : 't.id = ?'} AND t.progress = 'done' AND t.kind = 'branch_ops' AND NOT ${KHUNG_SQL('t')} AND t.completed_at >= ?`)
    .all(mot ?? JSON.stringify(typeof uid === 'number' ? [uid] : uid), tu) as any[])
    .map((r) => ({ ...dongVanHanh(r, today, r.ai), xongLuc: r.completed_at as string, aiTen: r.ai_ten ?? null }));   // N204 H1: khung tuyến tự xong không là "việc tôi đã làm"
  return ds;
}

/** Lượt của dòng họp: `nhan` = "loại:lớp của lượt" (`COT_MEETING`). Đợt 50b: bài có tên riêng thì ghi tên đó. */
const chuLuotHop = (nhan: string | null, no: number | null) => { const [kind, lop] = (nhan ?? '').split(':'); return tenBaiLop(Number(lop), kind, no) ?? nhanDotNgan(kind || null, no); };
const urgencyOf = (han: string | null, today: string) => (!han ? 'normal' : han < today ? 'overdue' : han === today ? 'today' : 'normal') as WorkItem['urgency'];

/** KHAN (N84): khoá dòng → việc giao — một hàm chung với web (`shared/domain/tongQuan.ts`). */
export const giaoCuaDong = (it: Pick<WorkItem, 'key' | 'khungViec'>) => giaoCuaDongChung(it) as [LoaiTheoDoi, number] | null;
/** N326: gắn giờ của hạn cho dòng Công việc; hạn hôm nay đã qua giờ → Muộn. 0 câu (`gioHan` nhớ theo tiến trình). */
export function ganGio(items: WorkItem[], today: string): void {
  if (!items.length) return;
  const luc = gioNay(), gioHan = gioHanLo();
  for (const it of items) {
    const g = it.due ? giaoCuaDong(it) : null, gio = g && gioHan(g[0], g[1], it.due);
    if (!gio) continue;
    it.gio = gio;
    if (it.urgency === 'today' && !it.choGvSua && daQuaHan(it.due, gio, today, luc)) it.urgency = 'overdue';
  }
}
/**
 * KHAN (N84): gắn cờ `khan` (việc đang khẩn) + `chaKhan` (việc con của việc tay đang khẩn — chỉ chữ nhỏ, không vào lọc Khẩn cấp) cho dòng Công việc.
 * MỘT câu theo khoá chính `viec_khan` cho mọi dòng giao được của request (dòng theo luật lẫn dòng đã giao); không dòng nào giao được → 0 câu.
 * KC-1b (N127): dòng KHÔNG giao được (chấm, Case, Báo cáo PH, Mini Test…) đọc cờ theo khoá dòng ở `viec_khan_dong` — CÙNG câu (UNION ALL), không thêm câu.
 */
export function ganKhan(items: WorkItem[]): void {
  /* KC-1 (N126 ⑨): Bàn giao môn chưa có người giao / hạn → `khungViec.id` null (banGiao chỉ gắn id khi có giao) nên cờ Khẩn không lên dòng.
     Tìm id khung theo lớp × môn đầu của khoá (`ban_giao_mon:<lớp>:<môn,…>` — cùng môn panel mở) — một câu, chỉ khi có dòng như vậy. */
  const thieu = items.filter((it) => it.khungViec?.loai === 'ban_giao_mon' && it.khungViec.id == null && it.key.startsWith('ban_giao_mon:'));
  if (thieu.length) {
    const lop = [...new Set(thieu.map((it) => Number(it.key.split(':')[1])))];
    const id = new Map((db().prepare(`SELECT id, lop_id || ':' || mon AS k FROM viec_ban_giao_mon WHERE lop_id IN (SELECT value FROM json_each(?))`)
      .all(JSON.stringify(lop)) as { id: number; k: string }[]).map((r) => [r.k, r.id]));
    for (const it of thieu) {
      const x = id.get(it.key.slice('ban_giao_mon:'.length).split(',')[0]);   // `<lớp>:<môn đầu>`; môn tự đặt có dấu ":"
      if (x) it.khungViec = { loai: 'ban_giao_mon', id: x };
    }
  }
  const can = new Set<string>();
  const dong: string[] = [];
  const ten = tenGhiDeMap();   // N167: tên ghi đè — 0 câu (nhớ theo tiến trình)
  for (const it of items) {
    const g = giaoCuaDong(it);
    if (g) {
      can.add(`${g[0]}:${g[1]}`);
    } else if (!it.khungViec) dong.push(khoaCoKhan(it.key));
    if (it.chaId) can.add(`van_hanh:${it.chaId}`);
  }
  if (!can.size && !dong.length) return;
  /* Rà #2373: việc tay đã khép giữ dòng `viec_khan` — "việc chính khẩn" chỉ khi việc chính còn mở (việc N58 ở Công việc luôn đang mở). */
  const co = new Set((db().prepare(`SELECT k.loai || ':' || k.ref_id AS k FROM json_each(?1) j JOIN viec_khan k ON k.loai = json_extract(j.value, '$[0]') AND k.ref_id = json_extract(j.value, '$[1]')
      WHERE k.loai != 'van_hanh' OR EXISTS (SELECT 1 FROM tasks t_ WHERE t_.id = k.ref_id AND t_.progress NOT IN ('done','stopped'))
    UNION ALL SELECT 'dong:' || d.khoa || '|' || COALESCE(d.han, '') FROM viec_khan_dong d WHERE d.khoa IN (SELECT value FROM json_each(?2))
    UNION ALL SELECT 'cu:' || x.id FROM json_each(?1) j JOIN viec_xu_ly x ON x.id = json_extract(j.value, '$[1]') AND x.trang_thai != 'mo' WHERE json_extract(j.value, '$[0]') = 'xu_ly'`)
    .all(JSON.stringify([...can].map((k) => { const i = k.lastIndexOf(':'); return [k.slice(0, i), Number(k.slice(i + 1))]; })), JSON.stringify(dong)) as { k: string }[]).map((r) => r.k));
  for (const it of items) {
    const g = giaoCuaDong(it), cu = g?.[0] === 'xu_ly' && co.has(`cu:${g[1]}`);   // Đợt 83b: tên, cờ Khẩn còn lại của đợt vi phạm trước
    const rieng = g && !cu && ten.get(`${g[0]}:${g[1]}`);
    if (rieng) { it.tieuDe = apTen(it.tieuDe, rieng, it.studentName); it.tenRieng = rieng; }
    if (g ? !cu && co.has(`${g[0]}:${g[1]}`) : co.has(`dong:${khoaCoKhan(it.key)}|${it.due ?? ''}`)) it.khan = true;   // KC-1b: cờ chỉ khi cùng hạn lúc bật
    if (it.chaId && co.has(`van_hanh:${it.chaId}`)) it.chaKhan = true;
  }
}

/** Một dòng /my-work — khoá + nhóm + chữ như dòng theo luật cùng loại (bỏ trùng theo khoá). Dùng chung: việc giao cho tôi · "Tất cả" (việc giao cho người khác). */
export function dongViecGiao(r: any, today: string, ownerId: number | null, mine: boolean): WorkItem {
  const chung = {
    studentId: r.student_id as number, studentName: r.full_name as string, classId: r.class_id ?? null, classCode: r.class_code ?? null,
    attemptId: null, attemptNo: null, caseId: null, level: null, count: null, ownerId, owner: null, mine,
    ...(r.giao_boi && r.phu_trach_id ? { giaoBoi: r.giao_ten ?? null } : {}),
  };
  if (r.loai === 'nhan_tin') {
    /* LPB-0 (N73 ⑥): nhóm "Nhận thông tin" của BPXL — `nhan` = mã lớp, `bl` = id lớp, `kind` = loại, `so_lan` = số HV, `pb` = chi nhánh lớp. */
    const ten = r.kind === 'doi_gv' ? 'Đổi GV' : 'Chuyển lớp';
    const han = r.han_chon ?? r.han;
    /* Đợt 39a-3 (N493): lớp cũ / môn đổi, không tuần vào (tuần của từng HV ở panel) — chữ dòng do `tenViecDu`. */
    const d = JSON.parse(r.ten) as { mon?: string[]; hv?: string[]; cu?: (string | null)[] };
    const mon = [...new Set(d.mon ?? [])], cu = (d.cu ?? []).filter((x): x is string => !!x).sort();
    const ctLop = bangLop().get(r.bl)?.ct ?? null;   // Đợt 81c: FOU ghi G+V, P
    const ct = r.kind === 'doi_gv' ? mon.map((k) => (k === 'gvcn' ? 'GVCN' : tenMon(ctLop, k))).join(', ') : cu.length ? `từ ${cu.join(', ')}` : null;
    const kn = kyHieuKyNang(ctLop, ...mon.filter((k) => k !== 'gvcn'));
    return { ...chung, studentId: null, studentName: `${ten} · ${r.nhan}`, classId: r.bl, classCode: r.nhan, cn: r.pb ?? null, key: `nhan_tin:${r.id}`, group: 'nhan_tin',
      urgency: urgencyOf(han, today), count: r.so_lan, contextLabel: [ten, ct].filter(Boolean).join(' · '),
      reason: 'Xem thông tin để xếp lịch rồi bấm Xác nhận đã nhận', tieuDe: `${TEN_VIEC_NHAN_TIN[r.kind as LoaiNhanTin]} · ${r.nhan}`, phu: ten, actionLabel: 'Xác nhận',
      href: `/cong-viec?viec=nhan_tin:${r.id}`, due: han, statusLabel: CHUA_HT, viecId: r.id, ...(d.hv ? { tenHv: d.hv } : {}), ...(cu.length ? { lopCu: cu } : {}), ...(kn.length ? { kyNang: kn } : {}) };
  }
  if (r.loai === 'bao_ph') {
    const loaiPh = loaiBaoPh({ phoiHopId: r.ph_id, phKind: r.kind, lenhChuyenId: r.phan != null ? 1 : null, tinhHinhId: r.th_id, nhacNhoId: r.kind ? null : 1 });   // N301: không bậc, không nguồn khác = nhắc nhở
    const han = hanBaoPhHieuLuc(r.han, loaiPh, khoangTuSuKien(r.quay_lai), r.han_chon, r.tao_luc);
    const cau = JSON.parse(r.ten) as CauPh;
    const nhan = r.ph_id || r.th_id ? r.nhan : r.kind ? `${tenLanXuLy(r.kind, cau.ten, cau.khongNang)}${r.bl ? (r.bl < 0 ? ' bổ sung' : ' đã thu hồi') : ''}`   /* N159: bl âm = việc Báo PH bổ sung (vế UNION giữ số cột) */ : r.nhan;
    const meeting = r.ph_id != null && !laViecTvvBaoPh(r.kind ?? '');   // BAOPH-0: Trao đổi gia đình / kết quả Test là Trao đổi với PH thường
    const [lopMoi, tuan, huong, lopCu, mau] = r.phan != null ? JSON.parse(r.phan) as (string | undefined)[] : [];
    const g = meeting ? null : nguonBaoPh({ phKind: r.ph_id != null ? r.kind : null, phLuot: r.pb ?? null, nhan: r.nhan, lenh: r.phan != null, tuan, lopMoi: r.tao && lopMoi ? { id: r.tao, code: lopMoi } : null });

    /* N126 ⑰b: "về gì" cùng hàm dòng theo luật (`viecBaoPhCuaToi`): SOS có lượt, vi phạm "Vi phạm · {bậc}", tình hình / chuyển lớp nhãn máy ghi. */
    const ve = g?.nguon ?? veGiBaoPh({ nhan, viPham: !r.ph_id && !r.th_id && !!r.kind });
    return {
      ...chung, ...(g?.lop ? { classId: g.lop.id, classCode: g.lop.code } : {}),
      loaiBaoPh: loaiPh,
      ...(r.phan != null ? { nhomChuyenLop: nhomChuyenLopCua({ lopId: r.tao, ma: lopMoi, tuan, huong, nguon: lopCu, mau }, today) } : {}),   // Đợt 16: gộp như dòng theo luật
      key: `bao-ph:${r.id}`, group: meeting ? 'phoi_hop_tvv' : 'bao_ph_yt', urgency: r.cho ? 'normal' : urgencyOf(han, today),   /* `quaHanBaoPh`: đang chờ GV sửa không quá hạn */ contextLabel: meeting ? null : ve,
      ...dongCauPh(cau, today, aiBaoPh(ownerId, null, true)),
      tieuDe: meeting ? `Trao đổi với PH · Meeting CX/GĐCN với HV · ${r.full_name}` : `Trao đổi với PH · ${ve} · ${r.full_name}`, phu: meeting ? null : `Trao đổi với PH · ${ve}`,
      actionLabel: meeting ? 'Ghi KQ' : 'Ghi báo PH', href: duongHoSoHocVien(r.student_id, { tab: 'y-thuc', ...(meeting ? { sub: 'phoi-hop' } : {}) }),
      due: han, statusLabel: r.cho ? nhanChoSua(r.cho === 'gvcn') : CHUA_HT, viecId: r.id, ...(r.vai_id ? { sos: r.vai_id } : {}), ...(r.cho ? { choGvSua: true } : {}),
    };
  }
  if (r.loai === 'tra_lai') {
    /* TL-1 (N61): `kind` = tên vi phạm (một vi phạm) / loại xử lý (cả lần), `pb` = người trả. Quá hạn chỉ đỏ — máy không làm gì thêm. */
    const caLan = r.th_id != null;
    const ten = caLan ? (r.kind ? nhanLoaiXuLy(r.kind, r.ten ?? null) : 'Lần xử lý') : r.kind ?? 'Vi phạm';
    return { ...chung, key: `yt_tra_lai:${r.id}`, group: 'yt_tra_lai', urgency: urgencyOf(r.han, today), contextLabel: ten,
      reason: `${r.pb ?? 'TVV'} trả lại: ${r.nhan}`, tieuDe: `${caLan ? 'Lần xử lý' : 'Vi phạm'} bị trả lại · ${r.full_name}`, phu: ten,
      actionLabel: 'Xử lý', href: duongHoSoHocVien(r.student_id, { tab: 'y-thuc' }), due: r.han, statusLabel: nhanChoSua(r.cho === 'gvcn'), viecId: r.id,
      nguoiTra: r.pb ?? null, nguoiTraId: r.bl ?? null };   // TL-2 (mockup v22 T4a): thẻ "{tên} trả" trên dòng
  }
  if (r.loai === 'phoi_hop') {
    const han = hanPhoiHop(r.kind, r.tao, r.han_chon, r.pb ?? null);
    const tenV = r.kind === 'other' && r.ten ? r.ten : tenViec(r.kind, r.pb ?? null);
    const khoa = r.kind === 'other' ? `other:${encodeURIComponent(r.ten ?? '')}` : r.kind;
    return { ...chung, key: `phoi_hop_viec:${r.id}`, group: 'phoi_hop_sos', urgency: urgencyOf(han, today), attemptId: r.ph_id, contextLabel: null,
      reason: `${tenV} · ${r.full_name}`, tieuDe: `${tenV} · ${r.full_name}`, actionLabel: 'Xác nhận',
      href: duongHoSoHocVien(r.student_id, { tab: 'y-thuc', sub: 'phoi-hop' }), due: han, statusLabel: CHUA_HT, viecId: r.id,
      ...(r.so_lan ? { attemptNo: Number(r.so_lan) } : {}), phoiHop: { kind: r.kind, khoa }, emIds: [r.student_id], emTen: [r.full_name] };
  }
  if (r.loai === 'xu_ly' || r.loai === 'da_thuc_hien') {
    /* 4.6: cùng khoá / nhóm với dòng GVCN theo luật (mywork 5b) — bỏ trùng theo khoá. */
    const xl = r.loai === 'xu_ly', nhan = xl ? null : nhanLoaiXuLy(r.kind, r.ten ?? null);
    return { ...chung, key: xl ? `yt_xu_ly:${r.student_id}` : `yt_thuc_hien:${r.id}`, group: xl ? 'yt_xu_ly' : 'yt_thuc_hien', urgency: urgencyOf(r.han, today), contextLabel: 'Ý thức',
      reason: xl ? 'Vi phạm bắt buộc xử lý' : `Head đã duyệt ${nhan}`, tieuDe: xl ? `Xử lý vi phạm · ${r.full_name}` : `Ghi "Đã thực hiện" ${nhan} · ${r.full_name}`, phu: nhan,
      actionLabel: xl ? 'Xác nhận xử lý' : 'Đã thực hiện',
      href: r.class_id ? `/hoc-vien/lop/${r.class_id}?tab=y-thuc&hv=${r.student_id}${xl ? '&mo=xu-ly' : `&mo=da-thuc-hien&xl=${r.id}`}` : duongHoSoHocVien(r.student_id, { tab: 'y-thuc' }),
      due: r.han, statusLabel: r.dung ? CHO_GV_SUA : xl ? 'Bắt buộc xử lý' : 'Đã duyệt · chờ thực hiện', viecId: r.id };
  }
  if (r.loai === 'tinh_hinh') {
    return { ...chung, key: `yt_hoi_tinh_hinh:${r.id}`, group: 'yt_hoi_tinh_hinh', urgency: urgencyOf(r.han, today), contextLabel: 'Tình hình học tập', ...(r.ten ? { nguoiHoi: r.ten } : {}),
      reason: r.nhan, tieuDe: `Tình hình học tập · ${r.full_name}`, phu: 'Tình hình học tập', actionLabel: 'Ghi kết quả',
      href: duongHoSoHocVien(r.student_id, { tab: 'y-thuc' }), due: r.han, statusLabel: 'Chờ trả lời', viecId: r.id };
  }
  const xep = r.phan === 'xep_lich';
  const han = r.han_chon ?? hanPhanMeeting(r.phan, ngayMeeting(r.tao), r.th_id != null);   // PR-63: mặc định theo dòng Meeting CX ở Case & SOS
  /* GV-2 (mockup v22 G8a / G8e): chip SOS của lượt (sos_cases, cột `so_lan` của vế Meeting) — BPXL / CX biết mức em. */
  const sos = r.so_lan == null ? null : Number(r.so_lan);
  return { ...chung, key: `${xep ? 'meeting_xep_lich' : 'meeting_ket_qua'}:${r.id}`, group: xep ? 'meeting_xep_lich' : 'meeting_ket_qua', urgency: urgencyOf(han, today),
    /* PR-E (N63 ⑤, N298 ⑤): Meeting vi phạm — Xếp lịch họp (BPXL) không mang tên bậc ở trường nào; ghi kết quả (GĐCN / CX) có nhãn bậc. */
    attemptId: null, contextLabel: !r.th_id ? tenViec(r.kind) : xep ? null : nhanLoaiXuLy(r.kind, r.ten), ...(r.th_id && !xep && /^(RP|WL)/.test(nhanLoaiXuLy(r.kind, r.ten)) ? { bac: nhanLoaiXuLy(r.kind, r.ten) } : {}), level: sos ? { tone: sos >= 3 ? 'danger' : sos === 2 ? 'warn' : 'info', text: `SOS ${sos}` } : null, reason: xep ? 'Xếp lịch meeting, ghi kết quả rồi bấm Hoàn thành' : 'Ghi kết quả meeting rồi bấm Hoàn thành',
    tieuDe: `${tenHop(r.phan, r.th_id != null)} · ${r.full_name}`, actionLabel: xep ? 'Hoàn thành' : 'Ghi KQ',
    /* Đợt 12 mục 30: hai lượt Test của một HV → hai dòng họp phải khác nhau (`nhan` = loại lượt, `bl` = số lượt; Meeting vi phạm không có lượt). */
    phu: chuLuotHop(r.nhan, r.bl),
    /* Đợt 3 (bấm thử, K4): đường của dòng mở đúng panel việc ở Công việc — không về tab hồ sơ HV. */
    href: `/cong-viec?viec=${xep ? 'meeting_xep_lich' : 'meeting_ket_qua'}:${r.id}`, due: han, statusLabel: CHUA_HT, viecId: r.id,
    ...(r.th_id ? { xuLyId: r.th_id } : { phoiHopId: r.ph_id }) };   // N282: Meeting vi phạm — panel theo lần xử lý
}

/**
 * B2-13 (TURSO-5, AUDIT-2111): dọn dòng theo dõi của việc ĐÃ ĐÓNG quá `NGAY_GIU_THEO_DOI` ngày — tab "Đang theo dõi" đọc mọi dòng theo dõi của người xem
 * (`idx_viec_theo_doi_nguoi`) rồi mới bỏ việc đóng > 7 ngày, nên không dọn thì dòng duyệt tăng mãi. "Đóng lúc" = cùng cột `viecTheoDoi` dùng; việc còn mở /
 * không rõ lúc đóng (NULL) giữ nguyên. Một câu đọc mỗi ngày (+1 câu xoá khi có dòng) — lượt quét ngày `quetLopTrong`.
 * ponytail: việc mở lại sau > 30 ngày mất người theo dõi thêm tay (theo dõi theo luật Head / CX tự thêm lại khi đồng bộ) — thêm cột "đóng lúc" chung nếu cần giữ.
 */
const docKhungMo = () => db().prepare(LOAI_KHUNG.filter((l) => l !== 'ban_giao_gv').map((l) => `SELECT '${l}' AS loai, id AS id FROM ${BANG_KHUNG[l]} WHERE trang_thai = 'mo'`).join(' UNION ALL '))
    .all() as { loai: LoaiKhung; id: number }[];
/** Câu đọc của `dongKhungHetViec` cho `docTruoc` (hàm đó nuốt lỗi từng loại nên không khai thẳng được). */
export const docTruocKhung = (): (() => unknown)[] => LOAI_KHUNG.map((l) => () => { const ids = docKhungMo().filter((r) => r.loai === l).map((r) => r.id); if (ids.length) docViecLo(l, ids); });
/**
 * LPB-1 (N73 ⑤): việc khung tính khi đọc — việc HẾT (đã chốt ngày thi, chọn bước tiếp, đủ hồ sơ, xác nhận bàn giao, chốt lộ trình…) thì dòng bảng phụ còn 'mo'
 * → đóng `xong` (người theo dõi nhận tin "Xong", việc mở lại sau đó là đợt mới — `damBaoDong`). Lượt quét ngày (`quetLopTrong`); docViec mỗi dòng đang mở
 * (bảng phụ chỉ có dòng khi có người giao / hạn / theo dõi — vài dòng). Bàn giao đổi GV có vòng đời riêng (`ban_giao_gv.trang_thai`).
 * ponytail: việc hết rồi mở lại TRONG NGÀY (trước lượt quét) giữ người giao cũ — quét theo sự kiện ở từng đường ghi nếu cần chặt hơn.
 */
export function dongKhungHetViec(): number {
  const ds = docKhungMo();
  let n = 0;
  const lo = new Map<string, Viec>();
  const loi = new Set<string>();
  for (const l of LOAI_KHUNG) {
    const ids = ds.filter((r) => r.loai === l).map((r) => r.id);
    /* Rà #2280: một loại lỗi không chặn loại khác (dòng của loại lỗi giữ nguyên, lượt sau thử lại). */
    try { if (ids.length) for (const [id, v] of docViecLo(l, ids)) lo.set(`${l}:${id}`, v); } catch (e) { loi.add(l); console.error('[khung] đọc', l, e); }
  }
  for (const r of ds) {
    if (loi.has(r.loai)) continue;
    const v = lo.get(`${r.loai}:${r.id}`) ?? null;   // không có = đơn vị việc đã xoá
    if (v?.mo) continue;
    try {
      tx(() => {
        if (!db().prepare(`UPDATE ${BANG_KHUNG[r.loai]} SET trang_thai = 'xong', xong_luc = ? WHERE id = ? AND trang_thai = 'mo'`).run(mocNghiepVu(), r.id).changes) return;
        n++;
        if (v) baoTheoDoi(r.loai, r.id, 0, { suKien: 'xong', tieuDe: v.tieuDe, khoa: ngayTheoGioVN(nowIso())!, studentId: v.studentId });
      });
    } catch (e) { console.error('[khung] đóng', r.loai, r.id, e); }
  }
  return n;
}

const NGAY_GIU_THEO_DOI = 30;
export function donTheoDoiCu(homNay: string): number {
  const moc = addDays(homNay, -NGAY_GIU_THEO_DOI);
  /* Đọc id trước, chỉ ghi khi có dòng cần dọn — câu ghi (cả DELETE 0 dòng) làm request đó bỏ nhớ bảng tham chiếu (`coGhiTrongRequest`, +3 câu). */
  const ids = (db().prepare(`SELECT t.id FROM viec_theo_doi t
      LEFT JOIN viec_bao_ph b ON t.loai = 'bao_ph' AND b.id = t.ref_id
      LEFT JOIN sos_coordination_actions x ON t.loai = 'phoi_hop' AND x.id = t.ref_id
      LEFT JOIN tinh_hinh_hoc_tap th ON t.loai = 'tinh_hinh' AND th.id = t.ref_id
      LEFT JOIN meeting_phan mp ON t.loai = 'meeting' AND mp.id = t.ref_id
      LEFT JOIN vi_pham_tra_lai tl ON t.loai = 'tra_lai' AND tl.id = t.ref_id
      LEFT JOIN tasks vh ON t.loai = 'van_hanh' AND vh.id = t.ref_id
      LEFT JOIN viec_nhan_tin nt ON t.loai = 'nhan_tin' AND nt.id = t.ref_id
     WHERE (b.trang_thai != 'mo' AND COALESCE(b.bo_luc, (SELECT MAX(l.ghi_luc) FROM viec_bao_ph_lan l WHERE l.viec_id = b.id)) < ?1)
        OR (nt.trang_thai != 'mo' AND COALESCE(nt.xong_luc, nt.bo_luc) < ?1)
        OR (x.status != 'pending' AND x.updated_at < ?1)
        OR (th.trang_thai != 'mo' AND COALESCE(th.tra_loi_luc, th.rut_luc) < ?1)
        OR (mp.trang_thai != 'mo' AND mp.xong_luc < ?1)
        OR (tl.trang_thai != 'mo' AND tl.xong_luc < ?1)
        OR (vh.progress IN ('done', 'stopped') AND vh.updated_at < ?1 AND NOT EXISTS (${CAY_VH('vh.id')} SELECT 1 FROM cay_ JOIN tasks c_ ON c_.id = cay_.id WHERE c_.progress NOT IN ('done','stopped')))   -- CHA-CON: cha xong còn con mở → vẫn theo dõi
        ${LOAI_KHUNG.map((l) => `OR (t.loai = '${l}' AND EXISTS (SELECT 1 FROM ${BANG_KHUNG[l]} k_ WHERE k_.id = t.ref_id AND k_.trang_thai != 'mo' AND k_.xong_luc < ?1))`).join(' ')}`)
    .all(moc) as { id: number }[]).map((r) => r.id);   // LPB-1: việc khung đã xong / bỏ (`xong_luc`)
  return ids.length ? db().prepare(`DELETE FROM viec_theo_doi WHERE id IN (SELECT value FROM json_each(?1))`).run(JSON.stringify(ids)).changes : 0;
}

// ---------------------------------------------------------------- GET /my-work/theo-doi

export type DongTheoDoi = { loai: LoaiTheoDoi; refId: number; tieuDe: string; studentId: number | null; studentName: string | null; classCode: string | null;
  phuTrach: string | null; han: string | null; /** N326: giờ của hạn. */ gio?: string | null; quaHan: boolean; trangThai: 'mo' | 'xong' | 'bo'; nhanTrangThai: string; xongLuc: string | null; /** Công việc mới: chi nhánh của việc — ô chi nhánh ở đầu trang lọc tại máy; null = không gắn chi nhánh. */ cn: number | null; /** KHAN (N84). */ khan?: boolean;
  /** N287 ①: việc TÔI giao cho người khác — chip "Đã giao". */ toiGiao?: true;
  /** Theo dõi chỉ vì được giao việc con (`kinVeCon`) → mở khối chỉ đọc qua tuyến `loại:khoá`. */ xem?: string;
  /** N279 ⑥: việc của TÔI đang chờ GVCN sửa (rời Cần làm) — panel mở như việc của tôi (Rút yêu cầu, ghi kết quả), không phải chỉ xem. */ giuCho?: true;
  /** N298 ⑦: lần xử lý vi phạm của việc (`vi_pham:{id}`; N470: Tình hình học tập của TVV `tinh_hinh:{id}`) — Đang theo dõi gộp các việc cùng lần vào MỘT dòng tuyến (`voiTuyen`). Tên riêng: web dùng `tuyen` cho dòng tuyến. */ xlTuyen?: string;
  /** N493: tuyến của việc chính máy tạo (`KHUNG_TUYEN_SQL`) — `voiTuyen` gom dòng vào dòng tuyến đó. */ khungTuyen?: string;
  /** N493: Nhận thông tin Chuyển lớp — HV và lớp cũ. */ tenHv?: string[]; lopCu?: string[];
  /** Trao đổi với PH · Chuyển lớp — "từ {lớp cũ}" như danh sách. */ tuLop?: string | null };

/**
 * Tab "Đang theo dõi" (chỉ gọi khi mở tab, không vào /my-work, không số đếm): việc tôi theo dõi còn mở + xong trong 7 ngày (lọc TRONG câu), chia theo loại,
 * quá hạn trước. MỘT câu (chỉ mục `idx_viec_theo_doi_nguoi`), tên người phụ trách đọc cùng câu. Việc mà tôi đang là người phụ trách (giao cho tôi, hoặc theo luật)
 * không vào tab này (đã ở "Của tôi").
 * ponytail: chỉ mục theo người đọc mọi dòng theo dõi của tôi rồi bỏ việc đã đóng > 7 ngày trong câu — dòng đọc tăng theo số việc từng theo dõi; dọn định kỳ
 * dòng theo dõi của việc đóng lâu nếu đo bản chính thấy nặng.
 */
/**
 * PR ① (PTA 08/12): việc con LẺ đứng một mình mà tôi theo dõi MẶC ĐỊNH (`nhomViecLe` + `theoDoiMacDinh` — CÙNG hàm với panel), không dòng `viec_theo_doi`.
 * Ứng viên đọc CÙNG câu tab (0 câu thêm), đi chỉ mục theo HV / lớp (không OR với tham số → không quét bảng): HV đang học lớp tôi dạy + HV (lớp / hồ sơ) ở chi nhánh
 * tôi là Head · GĐCN · Admin; N470: + HV tôi là TVV (`tvv_`); việc mở hoặc xong trong 7 ngày; trừ việc đã có dòng của tôi và việc tôi đã bỏ (T1). Người không vai quản lý, không dạy lớp: vế rỗng.
 * Xử lý vi phạm / Đã thực hiện không có ở đây (qua tuyến Vi phạm; TVV: `viPhamMacDinh` ở tuyen.ts). Tham số: ?4 lớp tôi dạy · ?5 có vai toàn hệ thống · ?6 chi nhánh vai quản lý · ?7 id tôi (chuỗi).
 */
const LE_CTE = `cn_(id) AS (SELECT value FROM json_each(?6) UNION SELECT id FROM branches WHERE ?5 = 1),
      lop_(id) AS (SELECT value FROM json_each(?4) UNION SELECT c.id FROM classes c WHERE c.branch_id IN (SELECT id FROM cn_)),
      hv(sid) AS (SELECT e.student_id FROM enrollments e WHERE e.class_id IN (SELECT id FROM lop_) AND e.status = 'active'
        UNION SELECT s.id FROM students s WHERE s.branch_id IN (SELECT id FROM cn_)),
      tvv_(sid) AS (SELECT s.id FROM students s WHERE s.consultant_user_id = ?1),
      k(loai, id, sid, phoi_hop_id, lenh_chuyen_id, measure_id, bao_lai_cua, tra_lai_id, chinh, cn_viec) AS (
        SELECT 'bao_ph', b.id, b.student_id, NULL, b.lenh_chuyen_id, b.measure_id, b.bao_lai_cua, b.tra_lai_id, ${CHINH_CL_SQL('b.lenh_chuyen_id')}, NULL
          FROM hv JOIN viec_bao_ph b ON b.student_id = hv.sid
         WHERE (b.trang_thai = 'mo' OR COALESCE(b.bo_luc, (SELECT MAX(l.ghi_luc) FROM viec_bao_ph_lan l WHERE l.viec_id = b.id)) >= ?3)
        /* Đợt 60a: GV lớp cũ / lớp mới của lần chuyển — như panel (lopLe), kể cả khi HV không (chưa) học lớp tôi dạy. */
        UNION SELECT 'bao_ph', b.id, b.student_id, NULL, b.lenh_chuyen_id, b.measure_id, b.bao_lai_cua, b.tra_lai_id, ${CHINH_CL_SQL('b.lenh_chuyen_id')}, NULL
          FROM (SELECT l_.id FROM lenh_chuyen_lop l_ WHERE l_.lop_nguon_id IN (SELECT id FROM lop_) UNION SELECT l_.id FROM lenh_chuyen_lop l_ WHERE l_.lop_dich_id IN (SELECT id FROM lop_)) l
          JOIN viec_bao_ph b ON b.lenh_chuyen_id = l.id
         WHERE (b.trang_thai = 'mo' OR COALESCE(b.bo_luc, (SELECT MAX(l.ghi_luc) FROM viec_bao_ph_lan l WHERE l.viec_id = b.id)) >= ?3)
        /* N279 ③: TVV phụ trách HV theo dõi việc đã giao cho người khác (UNION: người vừa TVV vừa GV / Head một dòng). */
        UNION SELECT 'bao_ph', b.id, b.student_id, NULL, b.lenh_chuyen_id, b.measure_id, b.bao_lai_cua, b.tra_lai_id, ${CHINH_CL_SQL('b.lenh_chuyen_id')}, NULL
          FROM tvv_ JOIN viec_bao_ph b ON b.student_id = tvv_.sid
         WHERE b.phu_trach_id IS NOT NULL
           AND (b.trang_thai = 'mo' OR COALESCE(b.bo_luc, (SELECT MAX(l.ghi_luc) FROM viec_bao_ph_lan l WHERE l.viec_id = b.id)) >= ?3)
        /* N470: TVV đang giữ Trao đổi với PH chờ chính yêu cầu này → đã có dòng "Đang ở GVCN sửa" (md = 2), không thêm. */
        UNION ALL SELECT 'tra_lai', tl.id, tl.student_id, NULL, NULL, NULL, NULL, NULL, 0, NULL FROM (SELECT sid FROM hv UNION SELECT sid FROM tvv_) h JOIN vi_pham_tra_lai tl ON tl.student_id = h.sid
         WHERE (tl.trang_thai = 'mo' OR tl.xong_luc >= ?3) AND (h.sid IN (SELECT sid FROM hv)
           OR NOT EXISTS (SELECT 1 FROM viec_bao_ph b_ WHERE b_.tra_lai_id = tl.id AND b_.trang_thai = 'mo' AND COALESCE(b_.phu_trach_id, ?1) = ?1))
        UNION ALL SELECT 'tinh_hinh', th.id, th.student_id, NULL, NULL, NULL, NULL, NULL, 0, NULL FROM (SELECT sid FROM hv UNION SELECT sid FROM tvv_) h JOIN tinh_hinh_hoc_tap th ON th.student_id = h.sid
         WHERE th.chieu = 'tvv_gvcn' AND (th.trang_thai = 'mo' OR COALESCE(th.tra_loi_luc, th.rut_luc) >= ?3)
        UNION ALL SELECT 'nhan_tin', v.id, NULL, NULL, NULL, NULL, NULL, NULL, ${CHINH_NT_SQL('v')}, v.branch_id FROM viec_nhan_tin v
         WHERE v.class_id IN (SELECT id FROM lop_) AND (v.trang_thai = 'mo' OR COALESCE(v.xong_luc, v.bo_luc) >= ?3))`;
/** Vế ứng viên của bảng `t` trong câu tab (cùng cột với vế dòng `viec_theo_doi`, dòng lưu: cột `le_*` NULL). */
const LE_T = `SELECT k.loai, k.id, ?1, 1, COALESCE(k.cn_viec, ${CN_EM('k.sid')}), ${LOP_EM_SQL('k.sid')}, ${LENH_LOP_SQL('k.lenh_chuyen_id')},
        (SELECT e_.class_id FROM enrollments e_ WHERE e_.student_id = k.sid AND e_.status = 'active' ORDER BY e_.id DESC LIMIT 1), k.chinh,
        k.phoi_hop_id, k.lenh_chuyen_id, k.measure_id, k.bao_lai_cua, k.tra_lai_id, NULL FROM k
       WHERE NOT EXISTS (SELECT 1 FROM viec_theo_doi z WHERE z.loai = k.loai AND z.ref_id = k.id AND z.user_id = ?1)
         AND NOT COALESCE((SELECT x.moi IS NULL FROM viec_giao_lan x WHERE x.loai = k.loai AND x.ref_id = k.id AND x.truong = 'theo_doi' AND (x.cu = ?7 OR x.moi = ?7)
           ORDER BY x.id DESC LIMIT 1), 0)`;
/** Tham số ?4–?7 của câu tab (0 câu: vai từ principal, lớp từ phân công đã nhớ). */
const thamSoLe = (p: Principal): [string, number, string, string] => {
  const ql = p.grants.filter((g) => ['manager', VAI_GDCN, 'office_admin'].some((k) => laVaiThat(g, k)));
  const lop = [...new Set(phanCongDangHoatDong().filter((r) => r.userId === p.userId).map((r) => r.classId))];
  return [JSON.stringify(lop), ql.some((g) => g.branchId === null) ? 1 : 0, JSON.stringify([...new Set(ql.map((g) => g.branchId).filter((x) => x != null))]), String(p.userId)];
};
/** Dòng ứng viên (`md`) chỉ giữ khi tôi đúng là người theo dõi mặc định — CÙNG `theoDoiMacDinh` với panel. */
const laMacDinhLe = (p: Principal, r: any, lenh: string | null = r.le_lenh) => {
  const nhom = nhomViecLe(r.loai, { phoi_hop_id: r.le_ph, lenh_chuyen_id: r.le_lenh_id, measure_id: r.le_xl, bao_lai_cua: r.le_bl, tra_lai_id: r.le_cho }, !!r.le_chinh);
  return !!nhom && theoDoiMacDinh({ nhom, cn: r.le_cn, lop: lopLe(r.loai, r.le_lop, lenh), gvcn: gvcnCuaLop(r.le_lop_cn), tvv: [r.tvv] }).some((x) => x.u === p.userId);
};

/** N279 ⑥ (theo N72): "Đang ở GVCN sửa · {tên}"; người ghi vi phạm không phải GVCN → "GV sửa". */
const dangSua = (r: any): string => {
  const [ten, id] = JSON.parse(r.b_sua ?? '[]') as [string?, number?];
  return ten ? `Đang ở ${id === r.gvcn_id ? 'GVCN' : 'GV'} sửa · ${ten}` : CHO_GV_SUA;   // không có người sửa → không biết GVCN hay GV
};

export function viecTheoDoi(p: Principal): { nhom: { loai: LoaiTheoDoi; ten: string; mo: DongTheoDoi[]; vuaXong: DongTheoDoi[] }[] } {
  const today = demoToday();
  const tu = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const tho = db().prepare(
    `WITH ${LE_CTE}
     SELECT t.loai, t.ref_id, t.nguon, EXISTS (SELECT 1 FROM viec_theo_doi d WHERE d.loai = t.loai AND d.ref_id = t.ref_id AND d.user_id = ?1 AND ${VE_CON_SQL('d')}) AS ve_con, t.md, t.le_cn, t.le_lop, t.le_lenh, t.le_lop_cn, t.le_chinh, t.le_ph, t.le_lenh_id, t.le_xl, t.le_bl, t.le_cho,
            COALESCE(b.student_id, x.student_id, th.student_id, mx.student_id, mp.student_id, tl.student_id) AS sid,
            bx.kind AS b_ph_kind, (SELECT a.attempt_no FROM assessment_attempts a WHERE a.id = bx.attempt_id) AS b_luot, b.measure_id AS b_xl, b.bao_lai_cua AS b_bl, b.vi_pham_them AS b_vpt, b.trang_thai AS b_tt, ${LOAI_BP_SQL('b')} AS b_loai, b.han AS b_han, b.han_chon AS b_hc, b.tao_luc AS b_tao, ${NHAN_BP_SQL('b')} AS b_nhan, b.bo_luc AS b_bo, b.phoi_hop_id AS b_ph, b.tra_lai_id AS b_cho, b.nguoi_luat AS b_nl,
            CASE WHEN b.tra_lai_id IS NOT NULL THEN (SELECT json_array(u_.full_name, u_.id) FROM vi_pham_tra_lai t_ JOIN users u_ ON u_.id = COALESCE(t_.phu_trach_id, t_.nguoi_nhan) WHERE t_.id = b.tra_lai_id) END AS b_sua,   -- N279 ⑥: người đang sửa
            CASE WHEN t.md = 2 THEN (SELECT json_group_array(t_.id) FROM vi_pham_tra_lai t_ WHERE t_.student_id = b.student_id AND t_.trang_thai = 'mo' AND (t_.measure_id = b.measure_id
              OR t_.violation_id IN (SELECT mv.violation_id FROM measure_violations mv WHERE mv.measure_id = b.measure_id))) END AS b_tl,
            CASE WHEN b.trang_thai = 'mo' AND b.han_chon IS NULL THEN ${SU_KIEN_TAM_DUNG_SQL('b.student_id')} END AS b_dung,   -- R1-L2: hạn như panel (Tạm dừng → Quay lại)
            tl.trang_thai AS tl_tt, COALESCE(tl.han_chon, tl.han) AS tl_han, tl.xong_luc AS tl_luc, tl.measure_id AS tl_xl, tl.nguoi_nhan AS tl_nhan, nn.full_name AS tl_nhan_ten,
            (SELECT MAX(l.ghi_luc) FROM viec_bao_ph_lan l WHERE l.viec_id = b.id) AS b_xong,
            CASE WHEN b.nhac_nho_id IS NOT NULL AND b.trang_thai = 'xong' THEN (SELECT MIN(l.ngay) FROM viec_bao_ph_lan l WHERE l.viec_id = b.id AND l.ket_qua = 'da_bao') END AS b_ngay,   -- N301: đợt báo
            x.status AS x_tt, x.kind AS x_kind, x.custom_name AS x_ten, x.created_at AS x_tao, x.han_chon AS x_hc, x.pb_moc AS x_pb, x.updated_at AS x_luc,
            th.trang_thai AS th_tt, th.han AS th_han, COALESCE(th.tra_loi_luc, th.rut_luc) AS th_luc,
            mp.trang_thai AS mp_tt, mp.phan AS mp_phan, mp.xu_ly_id AS mp_xl, mp.nguoi_luat AS mp_nl, mp.branch_id AS mp_cn, mp.han_chon AS mp_hc, mp.xong_luc AS mp_luc, mp.tao_luc AS mp_ngay,
            CASE t.loai WHEN 'bao_ph' THEN COALESCE(b.measure_id, b.bao_lai_cua) WHEN 'meeting' THEN mp.xu_ly_id
              WHEN 'tra_lai' THEN COALESCE(tl.measure_id, ${XL_CUA_VI_PHAM('tl.violation_id', 'tl.tra_luc')}) END AS xl_tuyen,   -- N298 ⑦: khoá lần xử lý như khoaCuaViec
            vh.title AS vh_ten, vh.progress AS vh_tt, vh.due_date AS vh_han, vh.updated_at AS vh_luc, vh.branch_id AS vh_cn, ${EM_VC_SQL('vh')} AS vh_em, CASE WHEN vh.tuyen_loai IS NULL AND NOT EXISTS (SELECT 1 FROM task_students e_ WHERE e_.task_id = vh.id) THEN (SELECT k_.code FROM classes k_ WHERE k_.id = vh.class_id) END AS vh_lop, nt.branch_id AS nt_cn,
            (SELECT 1 FROM viec_khan k_ WHERE k_.loai = t.loai AND k_.ref_id = t.ref_id) AS khan,   -- KHAN (N84): cùng câu
            (${CAY_VH('vh.id')} SELECT COUNT(*) FROM cay_ JOIN tasks c_ ON c_.id = cay_.id WHERE c_.progress NOT IN ('done','stopped')) AS vh_con_mo,
            nt.trang_thai AS nt_tt, COALESCE(nt.han_chon, nt.han) AS nt_han, COALESCE(nt.xong_luc, nt.bo_luc) AS nt_luc, nt.loai AS nt_loai, nt.nguoi_luat AS nt_nl,
            CASE WHEN nt.id IS NOT NULL THEN (SELECT ${LOP_NT_SQL} FROM viec_nhan_tin v JOIN classes c ON c.id = v.class_id WHERE v.id = nt.id) END AS nt_lop,   -- N240: tên lớp nhận như panel
            CASE WHEN b.lenh_chuyen_id IS NOT NULL THEN (SELECT json_object('nguon', n_.code, 'huong', l.huong) FROM lenh_chuyen_lop l JOIN classes n_ ON n_.id = l.lop_nguon_id WHERE l.id = b.lenh_chuyen_id) END AS b_cl,
            CASE WHEN nt.loai = 'chuyen_lop' THEN (SELECT ${CHI_TIET_NT_SQL} FROM viec_nhan_tin v WHERE v.id = nt.id) END AS nt_ct,   -- N493: "n HV", lớp cũ như danh sách
            CASE WHEN vh.id IS NOT NULL THEN ${KHUNG_TUYEN_SQL('vh')} END AS vh_tuyen,
            CASE WHEN nt.id IS NOT NULL THEN (SELECT nlu.full_name FROM users nlu WHERE nlu.id = nt.nguoi_luat) END AS nt_nl_ten,
            COALESCE(b.phu_trach_id, x.phu_trach_id, th.phu_trach_id, mp.phu_trach_id, tl.phu_trach_id, vh.assignee_user_id, nt.phu_trach_id) AS pt, pu.full_name AS pt_ten,
            COALESCE(b.giao_boi, x.giao_boi, th.giao_boi, mp.giao_boi, tl.giao_boi, nt.giao_boi, CASE WHEN vh.assignee_user_id IS NOT NULL AND vh.tuyen_loai IS NULL THEN vh.created_by END) AS giao_boi,   -- N287 ①
            CASE WHEN vh.assignee_user_id IS NOT NULL THEN (SELECT h.actor_user_id FROM task_history h WHERE h.task_id = vh.id AND h.field = 'assignee_user_id' AND h.new_value IS NOT NULL ORDER BY h.id DESC LIMIT 1) END AS giao_lai,
            s.id AS student_id, s.full_name, s.consultant_user_id AS tvv, tv.full_name AS tvv_ten, c.code AS class_code, COALESCE(c.branch_id, s.branch_id) AS em_branch, g.user_id AS gvcn_id, gu.full_name AS gvcn_ten
       FROM (SELECT loai, ref_id, user_id, 0 AS md, NULL AS le_cn, NULL AS le_lop, NULL AS le_lenh, NULL AS le_lop_cn, NULL AS le_chinh, NULL AS le_ph, NULL AS le_lenh_id,
               NULL AS le_xl, NULL AS le_bl, NULL AS le_cho, nguon FROM viec_theo_doi WHERE user_id = ?1
             UNION ALL ${LE_T}   -- PR ①: + việc con lẻ theo dõi mặc định (LE_CTE)
             /* N279 ⑥: việc đang chờ GVCN sửa mà TÔI giữ (md = 2) — đã rời Cần làm nên luôn hiện ở đây. Chỉ mục một phần idx_viec_bao_ph_tra_lai; ai giữ: giuBaoPh. */
             UNION ALL SELECT 'bao_ph', b.id, ?1, 2, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, b.tra_lai_id, NULL FROM viec_bao_ph b
              WHERE b.tra_lai_id IS NOT NULL AND b.trang_thai = 'mo' AND (b.phu_trach_id = ?1 OR (b.phu_trach_id IS NULL
                AND (b.nguoi_luat = ?1 OR ?5 = 1 OR ?6 != '[]' OR (SELECT s_.consultant_user_id FROM students s_ WHERE s_.id = b.student_id) = ?1)))) t
       LEFT JOIN viec_bao_ph b ON t.loai = 'bao_ph' AND b.id = t.ref_id
       LEFT JOIN sos_coordination_actions bx ON bx.id = b.phoi_hop_id
       LEFT JOIN sos_coordination_actions x ON t.loai = 'phoi_hop' AND x.id = t.ref_id
       LEFT JOIN tinh_hinh_hoc_tap th ON t.loai = 'tinh_hinh' AND th.id = t.ref_id
       LEFT JOIN meeting_phan mp ON t.loai = 'meeting' AND mp.id = t.ref_id
       LEFT JOIN sos_coordination_actions mx ON mx.id = mp.phoi_hop_id
       LEFT JOIN vi_pham_tra_lai tl ON t.loai = 'tra_lai' AND tl.id = t.ref_id
       LEFT JOIN users nn ON nn.id = tl.nguoi_nhan
       LEFT JOIN tasks vh ON t.loai = 'van_hanh' AND vh.id = t.ref_id AND vh.kind IN ('branch_ops', 'teacher_task')   -- PR ① (bảng 8.1 T): việc Giao GV theo lớp (Meeting / báo cáo đơn vị) cũng vào tab — mở cùng đường mgmt
       LEFT JOIN viec_nhan_tin nt ON t.loai = 'nhan_tin' AND nt.id = t.ref_id   -- LPB-0: việc của lớp (lớp / người theo luật đọc bằng câu con chỉ cho dòng này)
       LEFT JOIN students s ON s.id = COALESCE(b.student_id, x.student_id, th.student_id, mx.student_id, mp.student_id, tl.student_id)
       LEFT JOIN users tv ON tv.id = s.consultant_user_id
       LEFT JOIN users pu ON pu.id = COALESCE(b.phu_trach_id, x.phu_trach_id, th.phu_trach_id, mp.phu_trach_id, tl.phu_trach_id, vh.assignee_user_id, nt.phu_trach_id)
       LEFT JOIN enrollments e ON e.id = (SELECT MAX(z.id) FROM enrollments z WHERE z.student_id = s.id AND z.status = 'active')
       LEFT JOIN classes c ON c.id = e.class_id
       LEFT JOIN teacher_assignments g ON g.id = (SELECT ta.id FROM teacher_assignments ta WHERE ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active'
               AND ta.effective_from <= ?2 AND (ta.effective_to IS NULL OR ta.effective_to >= ?2) ORDER BY ta.id LIMIT 1)
       LEFT JOIN users gu ON gu.id = g.user_id
      WHERE t.user_id = ?1
        /* N494 ③: việc con máy sinh mà tôi là người giao (dòng ghi cùng lúc sinh việc) — đã thấy ở dòng việc chính tôi giữ. */
        AND NOT EXISTS (SELECT 1 FROM viec_theo_doi g_ WHERE vh.source_type = 'tuyen' AND vh.parent_task_id IS NOT NULL AND g_.loai = t.loai AND g_.ref_id = vh.id AND g_.user_id = ?1 AND g_.luc = vh.created_at)
        AND (s.id IS NOT NULL OR vh.id IS NOT NULL OR nt.id IS NOT NULL OR t.loai IN (${LOAI_KHUNG.map((l) => `'${l}'`).join(', ')}))
        /* TD-HEAD-CX (rà PTA (4)): điều kiện CHỈ trên t → SQLite xét ở vòng ngoài cùng — Trao đổi với PH đã đóng quá 7 ngày bị bỏ trước ~10 phép nối / tra. */
        AND (t.loai != 'bao_ph' OR EXISTS (SELECT 1 FROM viec_bao_ph b_ WHERE b_.id = t.ref_id
          AND (b_.trang_thai = 'mo' OR COALESCE(b_.bo_luc, (SELECT MAX(l.ghi_luc) FROM viec_bao_ph_lan l WHERE l.viec_id = b_.id)) >= ?3)))
        AND (CASE WHEN t.loai IN (${LOAI_KHUNG.map((l) => `'${l}'`).join(', ')}) THEN 1   -- LPB-1: việc khung — phạm vi + trạng thái đọc ở docViec (dưới)
          WHEN t.md = 2 OR t.nguon IN ('tay', 'tag') THEN ${CON_LAM('t.user_id')}   -- N287: thêm tay / được nhắc → thấy dù khác chi nhánh
          WHEN t.loai = 'nhan_tin' THEN ${HD_VIEC('nhan_tin', 't.user_id', 'nt.branch_id', 't.ref_id')}
          ELSE ${HOAT_DONG_O('t.user_id', `CASE WHEN t.loai = 'van_hanh' THEN ${CN_VH('vh.branch_id')} ELSE COALESCE(c.branch_id, s.branch_id) END`)} END) AND (   -- (F) người đã rời chi nhánh của việc không thấy
           (t.loai = 'nhan_tin' AND (nt.trang_thai = 'mo' OR COALESCE(nt.xong_luc, nt.bo_luc) >= ?3)) OR
           t.loai IN (${LOAI_KHUNG.map((l) => `'${l}'`).join(', ')}) OR

           (t.loai = 'bao_ph' AND (b.trang_thai = 'mo' OR COALESCE(b.bo_luc, (SELECT MAX(l.ghi_luc) FROM viec_bao_ph_lan l WHERE l.viec_id = b.id)) >= ?3))
        OR (t.loai = 'phoi_hop' AND (x.status = 'pending' OR x.updated_at >= ?3))
        OR (t.loai = 'tinh_hinh' AND (th.trang_thai = 'mo' OR COALESCE(th.tra_loi_luc, th.rut_luc) >= ?3))
        OR (t.loai = 'meeting' AND (mp.trang_thai = 'mo' OR mp.xong_luc >= ?3))
        OR (t.loai = 'tra_lai' AND (tl.trang_thai = 'mo' OR tl.xong_luc >= ?3))
        OR (t.loai = 'van_hanh' AND (vh.progress NOT IN ('done','stopped') OR vh.updated_at >= ?3
          OR EXISTS (${CAY_VH('vh.id')} SELECT 1 FROM cay_ JOIN tasks c_ ON c_.id = cay_.id WHERE c_.progress NOT IN ('done','stopped')))))`,   // CHA-CON: cha xong còn con mở → tuyến vẫn theo dõi
  ).all(p.userId, today, tu, ...thamSoLe(p)) as any[];
  /* Đợt 60a: theo dõi chỉ vì là GV lớp cũ / lớp mới của lần chuyển thì phải còn quyền xem HV (GV lớp cũ hết 30 ngày: khung 403, không dòng). */
  const quaLenh = new Set(tho.filter((r) => r.md === 1 && r.le_lenh != null && laMacDinhLe(p, r) && !laMacDinhLe(p, r, null)));
  napTruocPhamVi([...quaLenh].map((r) => r.sid));
  const rows = tho.filter((r) => !r.md
    || (r.md === 2 ? r.pt === p.userId || (!r.pt && giuBaoPh(r.tvv, r.b_nl, r.em_branch ?? null)[0] === p.userId) : quaLenh.has(r) ? can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { studentId: r.sid }) : laMacDinhLe(p, r)));
  /* N279 ⑥: một việc chờ sửa của tôi = MỘT dòng — bỏ dòng theo dõi thường của chính việc đó và các yêu cầu trả lại nó đang chờ. */
  const choSua = new Set(rows.filter((r) => r.md === 2).flatMap((r) => [`bao_ph:${r.ref_id}`, ...(JSON.parse(r.b_tl ?? '[]') as number[]).map((i) => `tra_lai:${i}`)]));
  /* PTA 28/11 (a) + PR ① (N167, N173) + N470: Head / GĐCN / Admin CN / GVBM / TVV / BPXL — việc khung đã GIAO cho người khác, theo dõi mặc định tính khi đọc (CÙNG `theoDoiMacDinhKhung` với khối); trừ việc
     đã có dòng theo dõi và việc người xem đã bỏ theo dõi. +1 câu (tập việc khung đã giao `giaoKhung`, nhớ theo request) · +1 câu lịch sử "bỏ" chỉ khi có ứng viên.
     Rà #2334: lọc `lamBoi` trước, chỉ phần còn lại đọc `docViecLo` (dưới). */
  const macDinh: GiaoKhung[] = [];
  if (['manager', VAI_GDCN, 'office_admin', 'consultant', VAI_BPXL].some((k) => p.roleKeys.includes(k)) || phanCongDangHoatDong().some((r) => r.userId === p.userId)) {
    const co = new Set(rows.map((r) => `${r.loai}:${r.ref_id}`));
    const ung = [...new Set(giaoKhung().values())].filter((g) => !co.has(`${g.loai}:${g.id}`) && theoDoiMacDinhKhung(g).some((x) => x.u === p.userId));
    if (ung.length) {
      const bo = new Set((db().prepare(`SELECT j.value AS k FROM json_each(?2) j WHERE (SELECT x.moi IS NULL AND x.cu = ?1 FROM viec_giao_lan x
          WHERE x.loai = json_extract(j.value, '$[0]') AND x.ref_id = json_extract(j.value, '$[1]') AND x.truong = 'theo_doi' AND (x.cu = ?1 OR x.moi = ?1) ORDER BY x.id DESC LIMIT 1)`)
        .all(String(p.userId), JSON.stringify(ung.map((g) => [g.loai, g.id]))) as { k: string }[]).map((r) => r.k));
      /* Rà #2334 (PTA chọn A + C): dòng bảng phụ chỉ đóng ở lượt quét ngày (giữ quyền Hoàn tác của người được giao — #2280 vòng 3) → bỏ ngay việc người được
         giao ĐÃ LÀM (`lamBoi`, 0 câu); phần còn lại kiểm "còn việc" bằng `docViecLo` lọc id, chung lượt đọc với dòng theo dõi thường (dưới).
         ponytail: chi phí theo số LOẠI có mặt (~+4 câu / loại); đo bản chép 8 loại → xem mô tả #2334 — nếu chậm thì đóng bảng phụ ngay ở đường làm xong. */
      for (const g of ung) if (!bo.has(JSON.stringify([g.loai, g.id])) && !g.lamBoi) macDinh.push(g);
    }
  }
  const giu = giuViecQl(p);
  const coVai = (key: string, b: number | null) => p.grants.some((g) => laVaiThat(g, key) && (g.branchId === null || g.branchId === b));
  /* Rà PTA #2280 (tốc độ): việc khung đọc theo LOẠI một lượt (`docViecLo`). */
  const khung = new Map<string, Viec>();
  for (const l of LOAI_KHUNG) {
    const ids = [...new Set([...rows.filter((r) => r.loai === l).map((r) => r.ref_id as number), ...macDinh.filter((g) => g.loai === l).map((g) => g.id)])];
    if (ids.length) for (const [id, v] of docViecLo(l, ids)) khung.set(`${l}:${id}`, v);
  }
  const theoLoai = new Map<LoaiTheoDoi, { mo: DongTheoDoi[]; vuaXong: DongTheoDoi[] }>();
  const theoVai: [DongTheoDoi, number[]][] = [];
  const tenRieng = tenGhiDeMap();   // N167: tên ghi đè (việc khung đã thay trong `docViecLo`) — 0 câu
  const luc0 = gioNay(), gioHan = gioHanLo();
  const hanGio = (loai: string, id: number, han: string | null, tinh = true) => { const gio = gioHan(loai, id, han); return { han, gio, quaHan: tinh && daQuaHan(han, gio, today, luc0) }; };   // N326
  for (const g of macDinh) {
    const v = khung.get(`${g.loai}:${g.id}`);
    if (!v?.mo) continue;   // việc đã hết (người khác làm xong) — rời tab ngay, không chờ lượt quét
    const han = hanCua(v).han;
    const d: DongTheoDoi = { loai: g.loai, refId: g.id, tieuDe: v.tieuDe, studentId: v.studentId, studentName: v.studentId ? v.tenEm : null, classCode: v.studentId ? null : v.tenEm,
      phuTrach: null, ...hanGio(g.loai, g.id, han), trangThai: 'mo', nhanTrangThai: CHUA_HT, xongLuc: null, cn: v.branchId ?? null, ...(v.row.giao_boi === p.userId ? { toiGiao: true as const } : {}) };
    theoVai.push([d, [g.pt!]]);
    const n = theoLoai.get(g.loai) ?? theoLoai.set(g.loai, { mo: [], vuaXong: [] }).get(g.loai)!;
    n.mo.push(d);
  }
  const che = (d: DongTheoDoi, r: any) => { const k = r.ve_con && d.loai !== 'van_hanh' ? kinVeCon(p, d.loai, d.refId) : null; if (k) { d.tieuDe = k.ten; if (k.xem) d.xem = k.xem; } };
  for (const r of rows) {
    if (r.loai === 'meeting') {   // QUYỀN-DÒNG: cùng hàm với Công việc / panel / Tuyến
      const g = nguoiMeeting(r.mp_phan, r.em_branch ?? r.mp_cn ?? null, r.mp_nl, r.tvv, r.mp_xl != null);
      r.mp_vai = g.luat?.u ?? null; r.mp_vai_key = g.luat?.vai ?? null; r.mp_giu = g.u; r.mp_tvv = g.laTvv;
    }
    const loai = r.loai as LoaiTheoDoi;
    if (r.md !== 2 && choSua.has(`${loai}:${r.ref_id}`)) continue;
    if (laKhung(loai)) {
      /* LPB-1 (N73 ⑤): việc khung — CÙNG `docViec` với panel (người mặc định, còn việc, hạn). Vài câu mỗi dòng (người theo dõi việc khung thường ít). */
      const v = khung.get(`${loai}:${r.ref_id}`);
      if (!v) continue;
      if (r.nguon !== 'tay' && r.nguon !== 'tag' && !p.grants.some((g) => g.branchId === null || g.branchId === v.branchId)) continue;   // (F) theo dõi theo vai mà đã rời chi nhánh → không thấy (N287: thêm tay / được nhắc thì thấy)
      if (v.phuTrach.includes(p.userId)) continue;   // (11) việc của tôi nằm ở "Của tôi"
      const tt: 'mo' | 'xong' | 'bo' = v.mo ? 'mo' : v.row.trang_thai === 'bo' || v.row.trang_thai === 'huy' ? 'bo' : 'xong';
      const luc: string | null = tt === 'mo' ? null : v.row.xong_luc ?? null;   // xong trong ngày, lượt quét chưa đóng dòng → chưa có giờ (không lấy giờ hiện tại: mỗi lần mở một giờ)
      if (luc && luc < addDays(today, -7)) continue;   // `xong_luc` theo ngày nghiệp vụ (`mocNghiepVu`)
      const han = hanCua(v).han;
      const d: DongTheoDoi = { loai, refId: r.ref_id, tieuDe: v.tieuDe, studentId: v.studentId, studentName: v.studentId ? v.tenEm : null, classCode: v.studentId ? null : v.tenEm,
        phuTrach: null, ...hanGio(loai, r.ref_id, han, tt === 'mo'), trangThai: tt, nhanTrangThai: tt === 'mo' ? CHUA_HT : tt === 'bo' ? 'Đã bỏ' : DA_HT, xongLuc: luc, cn: v.branchId ?? null, ...(v.row.giao_boi === p.userId ? { toiGiao: true as const } : {}) };
      che(d, r);
      if (v.phuTrach.length) theoVai.push([d, v.phuTrach]);
      const g = theoLoai.get(loai) ?? theoLoai.set(loai, { mo: [], vuaXong: [] }).get(loai)!;
      (tt === 'mo' ? g.mo : g.vuaXong).push(d);
      continue;
    }
    let ptIds: number[] | null = null;   // GV-2 ([XM 4]): người theo luật theo VAI → tên người (đầu + "+n"); chỉ ghi vai khi chi nhánh chưa có ai
    let tt: 'mo' | 'xong' | 'bo'; let han: string | null; let luc: string | null; let tieuDe: string; let nhan: string; let ptLuat: string | null; let luatLaToi: boolean;
    if (loai === 'nhan_tin') {
      /* LPB-0: việc của lớp — người theo luật chốt lúc sinh (một người). */
      tt = r.nt_tt; han = r.nt_han; luc = r.nt_luc; r.class_code = r.nt_lop; r.full_name = null;
      tieuDe = `${TEN_VIEC_NHAN_TIN[r.nt_loai as LoaiNhanTin]} · ${r.nt_lop}`; nhan = tt === 'xong' ? DA_HT : tt === 'bo' ? 'Đã đóng' : CHUA_HT;
      ptLuat = r.nt_nl_ten ?? 'CVXL chi nhánh'; luatLaToi = r.nt_nl === p.userId;
    } else if (loai === 'bao_ph') {
      tt = r.b_tt; han = tt === 'mo' ? hanBaoPhHieuLuc(r.b_han, r.b_loai, khoangTuSuKien(r.b_dung), r.b_hc, r.b_tao) : r.b_hc ?? r.b_han; luc = tt === 'bo' ? r.b_bo : r.b_xong;
      tieuDe = r.b_vpt ? `Trao đổi với PH bổ sung · ${r.full_name}` : r.b_ph && laMeetingCx(r.b_ph_kind ?? '') ? `Trao đổi với PH · Meeting CX/GĐCN với HV · ${r.full_name}` : `Trao đổi với PH · ${veGiBaoPh({ phKind: r.b_ph_kind, phLuot: r.b_luot, nhan: r.b_nhan, viPham: r.b_xl != null || r.b_bl != null })} · ${r.full_name}`;   // N126 ⑰b
      /* BAOPH-0 (N72 ⑤): em chưa có TVV → Head ở mọi nguồn (Meeting thôi về GVCN). */
      nhan = tt === 'xong' ? DA_HT : tt === 'bo' ? 'Đã bỏ' : r.b_cho ? dangSua(r) : CHUA_HT; ptLuat = r.tvv_ten ?? 'Head chi nhánh';
      luatLaToi = r.tvv ? laTvvCuaEm(p, { consultant_user_id: r.tvv, student_id: r.student_id, em_branch: r.em_branch ?? undefined }) : giu(r.em_branch);
    } else if (loai === 'phoi_hop') {
      tt = r.x_tt === 'pending' ? 'mo' : r.x_tt === 'done' ? 'xong' : 'bo'; han = hanPhoiHop(r.x_kind, r.x_tao, r.x_hc, r.x_pb ?? null); luc = r.x_luc;
      tieuDe = `${r.x_kind === 'other' && r.x_ten ? r.x_ten : tenViec(r.x_kind, r.x_pb ?? null)} · ${r.full_name}`;
      nhan = tt === 'xong' ? DA_HT : tt === 'bo' ? 'Đã bỏ' : CHUA_HT; ptLuat = r.gvcn_ten ?? 'Head chi nhánh';
      luatLaToi = r.gvcn_id ? r.gvcn_id === p.userId : giu(r.em_branch);
    } else if (loai === 'tinh_hinh') {
      tt = r.th_tt === 'mo' ? 'mo' : r.th_tt === 'xong' ? 'xong' : 'bo'; han = r.th_han; luc = r.th_luc;
      tieuDe = `Tình hình học tập · ${r.full_name}`; nhan = tt === 'xong' ? 'Đã trả lời' : tt === 'bo' ? 'Đã rút' : 'Chờ trả lời'; ptLuat = r.gvcn_ten ?? 'Head chi nhánh';
      luatLaToi = r.gvcn_id ? r.gvcn_id === p.userId : giu(r.em_branch);
    } else if (loai === 'van_hanh') {
      tt = r.vh_tt === 'done' ? 'xong' : r.vh_tt === 'stopped' ? 'bo' : 'mo'; han = r.vh_han ?? null; luc = r.vh_luc ?? null;
      tieuDe = r.vh_ten; nhan = nhanTienDoVh(r.vh_tt, TASK_PROGRESS_LABEL[r.vh_tt as TaskProgress] ?? r.vh_tt, r.vh_con_mo ?? 0); ptLuat = 'Chưa giao'; luatLaToi = false;
      if (r.vh_em) [r.full_name, r.class_code] = JSON.parse(r.vh_em);
    } else if (loai === 'tra_lai') {
      /* `nguoi_nhan` giữ đúng người theo luật (`capNhatNguoiNhanTraLai` ở mọi chỗ người giữ đổi). */
      tt = r.tl_tt === 'mo' ? 'mo' : r.tl_tt === 'xong' ? 'xong' : 'bo'; han = r.tl_han; luc = r.tl_luc;
      tieuDe = `${r.tl_xl ? 'Lần xử lý' : 'Vi phạm'} bị trả lại · ${r.full_name}`; nhan = tt === 'xong' ? 'GV đã xử lý' : tt === 'bo' ? 'Đã rút' : nhanChoSua(!!r.gvcn_id && (r.pt ?? r.tl_nhan) === r.gvcn_id);   // N295 ⑭
      ptLuat = r.tl_nhan_ten ?? r.gvcn_ten ?? 'Head chi nhánh'; luatLaToi = r.tl_nhan === p.userId;
    } else {
      tt = r.mp_tt; han = r.mp_hc ?? (r.mp_phan ? hanPhanMeeting(r.mp_phan, ngayMeeting(r.mp_ngay), r.mp_xl != null) : null); luc = r.mp_luc;
      tieuDe = `${tenHop(r.mp_phan, r.mp_xl != null)} · ${r.full_name}`; nhan = tt === 'xong' ? DA_HT : tt === 'bo' ? 'Đã bỏ' : CHUA_HT;
      ptLuat = r.mp_phan === 'xep_lich' ? (r.mp_vai ? 'CVXL chi nhánh' : r.mp_tvv ? r.tvv_ten ?? 'TVV' : 'Head chi nhánh') : r.mp_vai ? (r.mp_vai_key === VAI_GDCN ? 'GĐCN chi nhánh' : 'CX chi nhánh') : 'Head chi nhánh';
      if (r.mp_vai) ptIds = [r.mp_vai];
      luatLaToi = r.mp_giu === p.userId;
    }
    /* (11) việc tôi đang phụ trách (giao cho tôi / theo luật) nằm ở "Của tôi" — không lặp ở đây. */
    if (r.md !== 2 && (r.pt ? r.pt === p.userId : luatLaToi)) continue;
    if (!r.pt && ptLuat === 'Head chi nhánh') ptIds = nho(`gv2:ql:${r.em_branch ?? 0}`, () => ql(r.em_branch ?? null));
    const ct = r.nt_ct ? JSON.parse(r.nt_ct) as { hv: string[]; cu: (string | null)[] } : null;
    const cl = r.b_cl && r.b_loai === 'chuyen_lop' ? JSON.parse(r.b_cl) as { nguon: string; huong: string | null } : null;
    const d: DongTheoDoi = { ...(cl ? { tuLop: tuLopCu(cl.nguon, cl.huong) } : {}), ...(ct ? { tenHv: ct.hv, lopCu: ct.cu.filter((x): x is string => !!x).sort() } : {}), ...(r.vh_tuyen ? { khungTuyen: r.vh_tuyen as string } : {}), loai, refId: r.ref_id, tieuDe: apTen(tieuDe, tenRieng.get(`${loai}:${r.ref_id}`), r.full_name), studentId: r.sid, studentName: r.full_name, classCode: r.class_code ?? r.vh_lop ?? null,   // Đợt 42a: việc tay của cả lớp ghi lớp
      phuTrach: r.pt ? r.pt_ten ?? null : ptLuat, ...hanGio(loai, r.ref_id, han, tt === 'mo' && !(loai === 'bao_ph' && r.b_cho)), trangThai: tt, nhanTrangThai: nhan, xongLuc: tt === 'mo' ? null : luc, cn: r.em_branch ?? r.vh_cn ?? r.nt_cn ?? r.mp_cn ?? null, ...(r.khan && tt === 'mo' ? { khan: true } : {}), ...(r.giao_boi === p.userId || r.giao_lai === p.userId ? { toiGiao: true as const } : {}), ...(r.md === 2 ? { giuCho: true as const } : r.xl_tuyen ? { xlTuyen: `vi_pham:${r.xl_tuyen}` } : loai === 'tinh_hinh' && r.tvv === p.userId ? { xlTuyen: `tinh_hinh:${r.ref_id}` } : {}) };   // N470: TVV thường là người hỏi → đã có dòng tuyến, gom một dòng
      che(d, r);
    if (!r.pt && ptIds?.length) theoVai.push([d, ptIds]);
    const g = theoLoai.get(loai) ?? theoLoai.set(loai, { mo: [], vuaXong: [] }).get(loai)!;
    (tt === 'mo' ? g.mo : g.vuaXong).push(d);
  }
  /* PR ① (N167, N173): việc chính tuyến mà tôi là người theo dõi MẶC ĐỊNH (tính khi đọc, `theoDoiViecChinh` — CÙNG hàm với panel), không dòng `viec_theo_doi`.
     Ứng viên: việc chính ở chi nhánh tôi có vai, còn mở hoặc xong trong 7 ngày (một câu) — trừ việc đã có dòng (đã vào ở trên), việc tôi phụ trách, việc tôi đã bỏ
     theo dõi (T1). Việc con + lần theo dõi cuối của tôi đọc CÙNG câu (0 câu thêm khi có việc chính). ponytail: tính mọi việc chính của chi nhánh (dựng tuyến một lô) — số việc chính mở lớn thì lọc ứng viên theo vai trước. */
  const vcCo = new Set(rows.filter((r) => r.loai === 'van_hanh').map((r) => r.ref_id as number));
  const cnToi = p.grants.some((g) => g.branchId === null) ? null : JSON.stringify([...new Set(p.grants.map((g) => g.branchId))]);
  const vc = (db().prepare(`SELECT t.id, t.title, t.tuyen_loai, t.tuyen_khoa, t.branch_id, t.class_id, t.assignee_user_id, t.progress, t.due_date, t.updated_at, u.full_name AS pt_ten, ${KHUNG_TUYEN_SQL('t')} AS khung_tuyen,
        (${CAY_VH('t.id')} SELECT COUNT(*) FROM cay_ JOIN tasks c_ ON c_.id = cay_.id WHERE c_.progress NOT IN ('done','stopped')) AS con_mo, ${CON_VC_SQL('t')} AS con_u, ${LENH_VC_SQL('t')} AS lenh_lop, ${TVV_VC_SQL('t')} AS tvv_hv, ${EM_VC_SQL('t')} AS vh_em,
        (SELECT x.moi IS NULL FROM viec_giao_lan x WHERE x.loai = 'van_hanh' AND x.ref_id = t.id AND x.truong = 'theo_doi' AND (x.cu = ?3 OR x.moi = ?3) ORDER BY x.id DESC LIMIT 1) AS da_bo
      FROM tasks t LEFT JOIN users u ON u.id = t.assignee_user_id
     WHERE t.tuyen_loai IS NOT NULL AND (?1 IS NULL OR t.branch_id IN (SELECT value FROM json_each(?1))) AND (t.progress NOT IN ('done', 'stopped') OR t.updated_at >= ?2)`)
    .all(cnToi, tu, String(p.userId)) as any[]).filter((t) => !vcCo.has(t.id) && (t.assignee_user_id !== p.userId || t.tuyen_loai !== 'ket_luan_ft') && !t.da_bo);
  const mdVc = theoDoiViecChinh(vc);
  for (const t of vc) {
    /* N204 H1: khung tuyến của tôi (người ra lệnh / người bấm) — không ở danh sách đang làm, thấy ở đây. */
    if (t.assignee_user_id !== p.userId && !mdVc.get(t.id)?.some((x) => x.u === p.userId)) continue;
    const tt: 'mo' | 'xong' | 'bo' = t.progress === 'done' ? 'xong' : t.progress === 'stopped' ? 'bo' : 'mo';
    const [ten, lop] = (t.vh_em ? JSON.parse(t.vh_em) : [null, null]) as [string | null, string | null];
    const d: DongTheoDoi = { ...(t.khung_tuyen ? { khungTuyen: t.khung_tuyen as string } : {}), loai: 'van_hanh', refId: t.id, tieuDe: chuHeThong(t.title), studentId: null, studentName: ten, classCode: lop,
      phuTrach: t.pt_ten ?? 'Chưa giao', ...hanGio('van_hanh', t.id, t.due_date ?? null, tt === 'mo'), trangThai: tt,
      nhanTrangThai: nhanTienDoVh(t.progress, TASK_PROGRESS_LABEL[t.progress as TaskProgress] ?? t.progress, t.con_mo ?? 0), xongLuc: tt === 'mo' ? null : t.updated_at ?? null, cn: t.branch_id ?? null };
    const g = theoLoai.get('van_hanh') ?? theoLoai.set('van_hanh', { mo: [], vuaXong: [] }).get('van_hanh')!;
    (tt === 'mo' ? g.mo : g.vuaXong).push(d);
  }
  /* Tên người theo vai: MỘT câu cho cả tab (chỉ khi có dòng theo luật theo vai). */
  if (theoVai.length) {
    const ten = new Map<number, string>((db().prepare(`SELECT id, full_name FROM users WHERE id IN (${DS_JSON})`).all(JSON.stringify([...new Set(theoVai.flatMap(([, ids]) => ids))])) as any[]).map((u) => [u.id, u.full_name]));
    for (const [d, ids] of theoVai) if (ten.has(ids[0])) d.phuTrach = `${ten.get(ids[0])}${ids.length > 1 ? ` +${ids.length - 1}` : ''}`;
  }
  const xep = (a: DongTheoDoi, b: DongTheoDoi) => Number(b.quaHan) - Number(a.quaHan) || soHanGio(a.han, a.gio, b.han, b.gio);
  return { nhom: ([...LOAI_GIAO, 'van_hanh'] as LoaiTheoDoi[]).filter((l) => theoLoai.has(l)).map((l) => {
    const g = theoLoai.get(l)!;
    /* N81: việc mở quá hạn > 30 ngày thôi hiện — trừ `KHONG_AN_30` (Chọn bước tiếp, KQ thi thật: N237 ②). */
    return { loai: l, ten: NHAN_LOAI[l], mo: g.mo.filter((d) => !(d.quaHan && anQuaHan30(l, d.han, today))).sort(xep), vuaXong: g.vuaXong.sort((a, b) => (b.xongLuc ?? '').localeCompare(a.xongLuc ?? '')) };
  }).filter((g) => g.mo.length || g.vuaXong.length) };
}

