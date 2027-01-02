/**
 * SV-YT-TVV (luật 1–2, Q-D1 ①, Q-D3 ①; chủ SP 21–22/10) — việc "Trao đổi với PH · {bậc} · {em}" của TVV sau MỖI lần lưu xử lý vi phạm.
 *
 *  · Sinh NGAY khi lưu (`luuXuLy` — một em / lô; `guiDeXuat` — lần chờ QL duyệt), mọi bậc. Hạn = ngày lưu (giờ VN) + 4 (`hanBaoPh`).
 *  · Người giữ suy khi đọc: TVV của em (`students.consultant_user_id`), không có → QL chi nhánh của em. Đổi TVV: việc theo người mới, hạn giữ.
 *  · Ghi kết quả: "Đã báo PH" (xong) / "Chưa liên hệ được" (một lần thử — việc vẫn mở, hạn giữ) + ngày (≤ hôm nay) + ghi chú; MỖI lần một dòng
 *    `viec_bao_ph_lan`. Trạng thái = lần ghi mới nhất (ghi "Chưa liên hệ được" sau "Đã báo PH" = sửa nhầm, mở lại).
 *  · Kết thúc ngoại lệ = Bỏ việc với lý do bỏ sẵn có (`COORDINATION_USER_REMOVE_REASONS`).
 *  · Xử lý bị thu hồi (được duyệt) / QL từ chối / GVCN rút: việc chưa xong → "Đã bỏ" kèm lý do hệ thống; việc đã xong giữ + nhãn + chuông để biết.
 * Quyền ghi kiểm ở MÁY CHỦ: TVV của em / TVV cùng chi nhánh làm thay (chủ SP 22/10), hoặc QL / Quản trị trong phạm vi em. GV / GVCN / CX không ghi.
 */
import { dongBoViecChinh } from '../worklist/tuyenChinh.ts';
import { DS_JSON, db, docNho, docTruocSauCong, tx, docKhiMo, docTruocGhi } from '../db.ts';
import { boNguoiLucXong, laNguoiLucXong } from '../phanTich/viecDaXong.ts';
import {
  COORDINATION_USER_REMOVE_REASONS, chuHeThong, nhanLyDoBo, KET_QUA_BAO_PH, PERMISSIONS,
  GHI_CHU_MEETING_TOI_THIEU, VIEC_TVV_BAO_PH, buocTvvViec, laMeetingCx, laViecTvvBaoPh, tenViec, quaHanBaoPh, VIOLATION_CATEGORY_LABEL, duongHoSoHocVien, hanBaoPh, hanBaoPhHieuLuc, nhanLoaiXuLy, nhomChuyenLopCua, reasonNeedsText, tachTenMoTa, tuanLich, nguonBaoPh, type KetQuaBaoPh,
  nhomViPham, kyNangViPham, laQuaCu, ngayTheoGioVN,
} from '../../../shared/domain/index.ts';
import { boVaiBpxl, can, coQuyenBuocTiep, laTvvCuaEm, loadPrincipal, napTruocPhamVi, scopeFor, type Principal } from '../permissions.ts';
import { badRequest, chuTuDo, conflict, forbidden, isIsoDate, notFound, nowIso } from '../util.ts';
import { GhiDao, coNguoiGhi, daoDuoc, daoLai, luuGhiDao, timGhiDao } from '../platform/ghiDao.ts';
import { demoToday, gioNay, nowNghiepVu } from '../demoConfig.ts';
import { datGioHan, gioHan, gioMoiCua, hanKemGio, hanTin } from '../worklist/hanGio.ts';
import { soHanGio } from '../../../shared/domain/hienThiNgay.ts';
import { notify, notifyLo, quanLyCuaChiNhanh, writeAudit, type TinMoi } from '../platform/audit.ts';
import { HV_DANG_HOC_SQL, LOP_TU_DAT_SQL, LUOT_SAU_THI_SQL, SU_KIEN_TAM_DUNG_SQL, khoangTamDung, khoangTuSuKien } from '../students/tamDung.ts';
import type { WorkItem } from '../worklist/mywork.ts';
import { khongTvvCua, laLeadTvv, tvvConVai, tvvHieuLuc } from '../worklist/viecTvv.ts';
import { KHONG_TVV_SQL, chonLanLuot, coVai, conVaiO, headCua, nhomVaiCn } from '../worklist/nguoiNhan.ts';
import { cungTenBac, NHAN_BP_SQL, BAC_CO_MEETING, CAU_PH_SQL, KHONG_NANG_SQL, LY_DO_VE_TAM, TEN_LAN_SQL, TEN_KHONG_NANG, tenLanXuLy, cauBaoPh, chuTron, type CauPh, bacNgan, LOAI_BP_SQL, TRAN_CHU_DAI, chuMotDong, VAI_GDCN, VAI_LEAD_TVV, TEN_GAN_TVV, loaiBaoPh, moTaViPham, tenBaoPh, tenTin, veGiBaoPh, nhanDotNgan, type LoaiBaoPh, type ViecSeGiao } from '../../../shared/domain/index.ts';
import { loiVeTam } from './sosVeTam.ts';
import { LT_KHAC, canManageDiscipline, gvcnCuaEm, laLanLoTrinhCu, xemYThucHv } from './access.ts';
import { nhanCoQuyetBac, trangThaiYThuc } from './trangThai.ts';
import { laNangCap, nguoiLam, nho } from '../platform/nguCanhRequest.ts';
import type { BoChup } from '../platform/thungRac.ts';
import { HOAT_DONG_O, NGUOI_VAI, VAI_THEO_DOI_BAO_PH, baoHopBo, baoTheoDoi, baoTheoDoiLo, type TinTheoDoi, docViec, donViec, duongTinViec, ghiLan, goTinHopBo, goTinRutLai, kinVeCon, laNguoiGiao, laNguoiTheoDoi, moPhanMeetingXuLy, nguoiChuyenLop, nguoiNhanTraLai, nhanMacDinhBaoPh, sauMoLaiHopViPham, themTheoDoiDong, theoDoiVaiBaoPh, conLam, docTheoDoiLo } from '../worklist/giaoViec.ts';
import { tenBaiLop } from '../normal/regular.ts';
import { banChupBaoPh, deNghiBoCua, docNguonTvv, moTaBaoPhLo, nhanXetSosLuot, noiDungNguonTvv, type DeNghiBo, type MoTaBaoPh } from './phoiHop.ts';
import { traHanKhiMoLai } from './deNghiBo.ts';
import type { MucChuyen } from '../cases/owner.ts';
import { CN_EM, LENH_BAO_PH_SQL, SUA_LA_GVCN_SQL } from '../worklist/hieuLuc.ts';
export { SUA_LA_GVCN_SQL };
import { coTheTraLai, dongTheoDuongSanCo, traLaiDangMo } from './traLai.ts';
import { baoPhTheoLenhCho, gopFinalVaoChuyenLop } from '../classes/lienPhongBan.ts';
import { DOI, baoViecLuot, boDongLuot, suaChuLuot } from '../classes/tinLuotChuyen.ts';
import { dsTvv } from '../students/students.ts';
import { giuChinhSos, goTinTuXongSos, mocTuXongSos, sosLuotSql } from './sosCha.ts';
import { docTuyen, khoaCuaViec, type KhoaTuyen } from './tuyen.ts';
import { tepViecChinh, type AttachmentRow } from '../platform/attachments.ts';
/** LPB-0: tên việc nguồn chuyển lớp (khớp `NHAN_BAO_PH_CL.moi`, lienPhongBan — hằng chữ để không đọc vòng import lúc nạp). */
const NHAN_CHUYEN_LOP = 'Chuyển lớp';

export const NHAN_KET_QUA_BAO_PH: Record<KetQuaBaoPh, string> = { da_bao: 'Đã báo PH', chua_lien_he: 'Chưa liên hệ được' };
/** TL-1 (N61): việc đang có yêu cầu trả lại mở (`tra_lai_id`) — hạn tạm dừng, không quá hạn ở mọi nơi. */
export const CHO_GV_SUA = 'Chờ GV sửa';
export const CHO_GVCN_SUA = 'Chờ GVCN sửa';
/** N295 ⑭: người phải sửa là GVCN hiện tại của HV → "Chờ GVCN sửa", còn lại "Chờ GV sửa". */
export const nhanChoSua = (gvcn: boolean) => (gvcn ? CHO_GVCN_SUA : CHO_GV_SUA);
/** Cột `sua_gvcn` (1 / 0, NULL khi không chờ sửa) cho câu có bí danh việc `v`. */
const SUA_GVCN_COT = `CASE WHEN v.tra_lai_id IS NOT NULL THEN ${SUA_LA_GVCN_SQL('v.tra_lai_id', 'v.student_id')} END AS sua_gvcn`;
/** N292 ③ (chủ SP 20/12): MỘT cặp nhãn trạng thái ở panel việc. */
export const CHUA_HT = 'Chưa hoàn thành';
export const DA_HT = 'Hoàn thành';
/** Lý do hệ thống đóng việc theo lần xử lý (Q-D1 ①). */
export const LY_DO_HE_THONG = { system_thu_hoi: 'Xử lý đã thu hồi', system_tu_choi: 'Head từ chối xử lý', system_rut: 'Đề xuất đã rút', system_huy_thu_hoi: 'Head huỷ thu hồi',
  system_huy_duyet: 'Head huỷ quyết định duyệt',
  system_meeting_mo_lai: 'GVCN đưa Meeting về Cần xử lý', system_rut_tinh_hinh: 'GV đã rút', system_luu_tru: 'Học viên vào Lưu trữ',
  /* BAOPH-0 (N72 ⑤): nguồn việc TVV gỡ theo điểm (sửa điểm hết trượt / mức SOS đổi) · C8: việc Trao đổi với PH sau Meeting cũ gộp vào việc Trao đổi gia đình cùng lượt. */
  system_nguon_go: 'Nguồn việc đã gỡ theo điểm', system_thay_mt: 'Thay bởi MT mới', system_ve_tam: 'SOS về tạm, chờ đủ điểm', system_gop_trao_doi: 'Gộp vào Trao đổi với PH · Phối hợp SOS', system_sau_thi: 'Lộ trình đã có KQ thi thật',
  /* LPB-0 (N73 ①): việc Trao đổi với PH · Chuyển lớp tự đóng theo lệnh (`classes/lienPhongBan.ts`) — lệnh trở lại thì mở lại. */
  system_lenh_huy: 'Quyết định chuyển lớp đã huỷ', system_chuyen_ngay: 'Đã chuyển lớp ngay hôm nay', system_lenh_khoi_phuc: 'Quyết định chuyển lớp đã khôi phục',
  /* S3 L30 (chủ SP 07/12): bỏ tích "Cần bàn giao" — lệnh vẫn chạy, không tuyến việc; tích lại thì mở lại. */
  system_khong_ban_giao: 'Chuyển lớp không cần bàn giao',
  system_lenh_da_chay: 'HV đã sang lớp khác',   // Đợt 71l
  system_dung_tuyen: 'Việc chính đã dừng',   // Đợt 63d (N167)
  /* N78 (chủ SP 28/11): việc Trao đổi gia đình chưa ai ghi — GVCN đưa việc của lượt về chờ xác nhận (Hoàn tác / Đưa lại) → đóng theo, GVCN xác nhận lại thì mở lại. */
  system_cho_buoc_dau: 'Chờ GVCN xác nhận lại',
  /* N125 ② (spec 02/12 4.2): lần xử lý máy huỷ vì hết vi phạm — việc ĐÓNG BĂNG (chỉ xem; 3 ngày sau vào Thùng rác cùng lần xử lý, khôi phục thì mở lại). */
  system_huy: 'Lần xử lý đã huỷ (hết vi phạm)',
  /* N159: việc Báo PH bổ sung hết vi phạm (GVCN bỏ các vi phạm thêm ra khỏi lần xử lý trước khi TVV báo). */
  system_bo_sung_rut: 'GVCN đã bỏ vi phạm thêm',
  /* N159 x4: Head duyệt đề xuất đổi bậc — việc của lần cũ đóng, TVV nhận việc báo PH bậc mới. */
  system_thay_the: 'Lần xử lý đã đổi bậc (Head duyệt)',
  /* N203 (chủ SP 10/12): việc quá hạn > 30 ngày tự đóng (hàm đêm) · kịch bản dọn lúc deploy (`worklist/dongQuaHan30.ts`). */
  /* N301: nhắc nhở rời việc của TVV (`nhacNho.ts`) — hàng giữ lại, về thì mở lại. */
  system_nhac_roi: 'Nhắc nhở đã được xử lý hoặc đã rút', system_nhac_lo_trinh: 'HV đã sang lộ trình mới',
  system_het_bac: 'HV hết cấp bậc vi phạm',   // Đợt 76b (N581 câu 20): Head sửa về chưa có bậc trước khi TVV báo; có bậc lại thì mở lại
  system_qua_han_30: 'Quá hạn > 30 ngày — tự đóng', system_don_qua_han: 'Dọn quá hạn > 30 ngày (10/12)' } as const;
/** Phối hợp đóng vì lý do riêng của chính nó (Lưu trữ, quá hạn > 30 ngày) — việc Trao đổi với PH của TVV KHÔNG đóng theo. */
const KHONG_THEO_PHOI_HOP: ReadonlySet<string> = new Set(['system_luu_tru', 'system_qua_han_30', 'system_don_qua_han']);
/** PHOI-HOP-V2: việc TVV sau Meeting CX đóng vì GVCN đưa Meeting về Cần xử lý / bỏ — xác nhận lại thì mở lại (`phoiHop.ts dongBoViecTvv`). */
export const LY_DO_MEETING_MO_LAI = 'system_meeting_mo_lai';
type LyDoHeThong = keyof typeof LY_DO_HE_THONG;
const nhanLyDo = (code: string | null, chu?: string | null): string | null =>
  code ? (LY_DO_HE_THONG as Record<string, string>)[code] ?? nhanLyDoBo(code, chu) : null;

/** Tên bậc của việc — đọc từ lần xử lý (rà #516: loại đổi thì tên theo); lần xử lý đã xoá (rút) → tên lưu lúc sinh việc. YT-BAO-PH: việc báo lại → "{bậc} đã thu hồi".
 *  N159: việc Báo PH bổ sung (`vi_pham_them`) → "{bậc} bổ sung". */
const nhanViec = (r: { nhan: string; m_kind?: string | null; m_ten?: string | null; bao_lai_cua?: number | null; vi_pham_them?: string | null }): string =>
  (r.m_kind ? `${nhanLoaiXuLy(r.m_kind, r.m_ten)}${r.bao_lai_cua ? (r.vi_pham_them ? ' bổ sung' : ' đã thu hồi') : ''}` : bacNgan(r.nhan));
/** N159: id vi phạm thêm của việc Báo PH bổ sung (JSON) — [] khi không phải việc bổ sung / hỏng. */
export const viPhamThem = (s: string | null | undefined): number[] => {
  try { const a = JSON.parse(s ?? '[]'); return Array.isArray(a) ? a.filter((x) => Number.isInteger(x)) : []; } catch { return []; }
};

/** Chi nhánh của em = lớp đang học, không có thì chi nhánh hồ sơ. */
export const CHI_NHANH_EM = `COALESCE((SELECT c.branch_id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = s.id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1), s.branch_id)`;

/** Người giữ việc của một em: TVV → Lead TVV chốt lúc sinh (`nguoi_luat`, còn vai ở CN em — VAI-0 N76b) → MỘT Head (N74) — cùng nguồn với Công việc / panel / Tuyến. */
export function nguoiGiuBaoPh(studentId: number, nguoiLuat?: number | null): number[] {
  const s = db().prepare(`SELECT s.consultant_user_id AS tvv, ${CHI_NHANH_EM} AS branch_id FROM students s WHERE s.id = ?`).get(studentId) as any;
  if (!s) return [];
  if (s.tvv && tvvConVai(s.tvv, s.branch_id ?? null)) return [s.tvv as number];   // TVV hết vai = chưa có TVV
  if (conVaiO(nguoiLuat, VAI_LEAD_TVV, s.branch_id)) return [nguoiLuat!];
  const h = s.branch_id ? headCua(s.branch_id) : null;
  return h ? [h] : [];
}

/** Lead TVV gán chi nhánh của HV `s` (json mảng id, gán sớm → muộn). */
const LEADS_SQL = `(SELECT json_group_array(l.u) FROM (SELECT ur.user_id AS u FROM user_roles ur JOIN roles rl ON rl.id = ur.role_id JOIN users lu ON lu.id = ur.user_id
        WHERE rl.key = 'lead_consultant' AND ur.status = 'active' AND lu.status = 'active' AND lu.deleted_at IS NULL AND ur.branch_id = ${CHI_NHANH_EM} ORDER BY ur.created_at, ur.id) l)`;
/**
 * VAI-0 (N76b, N74): TRONG tx — việc Trao đổi với PH vừa sinh của em CHƯA có TVV → chốt MỘT Lead TVV gán chi nhánh em (ít việc mở nhất) vào `nguoi_luat`. Không có Lead TVV → NULL
 * (Head giữ). Việc sinh trước khi có Lead TVV giữ ở Head (không nhảy). Em được gán TVV sau → việc về TVV (đọc).
 */
/* TVV hết vai = chưa có TVV (như viecTvv). */
export function chotLeadBaoPh(ids: readonly number[], theo: 'id' | 'measure_id' = 'id'): void {
  if (!ids.length) return;
  /* MỘT câu đọc cho cả chốt Lead lẫn chuông: việc vừa sinh + `co_viec` = HV đã có việc mở CÙNG LOẠI TRƯỚC lô này (việc mới theo người đang gọi PH của HV — trigger trg_bao_ph_em_moi chép,
     không chốt Lead) + Lead TVV gán chi nhánh em (sớm → muộn) khi em chưa có TVV; không Lead TVV → không ghi gì (rà PTA: trần câu lô xử lý). */
  const ds = db().prepare(`SELECT v.id, v.student_id AS sid, v.nhan, v.han, v.tao_luc, v.trang_thai, v.phu_trach_id AS pt, v.nguoi_luat AS luat, s.full_name AS ten, x.kind AS ph_kind, xa.attempt_no AS ph_luot,
        ${LOAI_BP_SQL('v')} AS loai, ${CAU_PH_SQL('v')} AS cau, ${CHI_NHANH_EM} AS cn, CASE WHEN ${KHONG_TVV_SQL('s')} THEN NULL ELSE s.consultant_user_id END AS tvv,
        CASE WHEN v.nguoi_luat IS NULL AND ${KHONG_TVV_SQL('s')} THEN ${LEADS_SQL} END AS leads,
        EXISTS (SELECT 1 FROM viec_bao_ph o WHERE o.student_id = v.student_id AND o.trang_thai = 'mo' AND o.id < v.id AND NOT COALESCE(o.${theo} IN (${DS_JSON}), 0) AND ${LOAI_BP_SQL('o')} = ${LOAI_BP_SQL('v')}) AS co_viec
      FROM viec_bao_ph v JOIN students s ON s.id = v.student_id LEFT JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id LEFT JOIN assessment_attempts xa ON xa.id = x.attempt_id
      WHERE v.${theo} IN (${DS_JSON})
      ORDER BY v.id`).all(JSON.stringify(ids), JSON.stringify(ids)) as any[];
  chotLead(ds.filter((r) => !r.co_viec));
  chuongViecMoi(ds);
}

/** Không TVV, không Lead TVV vừa chốt → Lead TVV ghi sẵn / Head: tra MỘT lần mỗi (người, chi nhánh) — câu không theo số HV của lô, kể cả ngoài request (LC-i). */
const traGiuLuat = () => {
  const daTra = new Map<string, number | null>();
  return (luat: number | null, cn: number | null): number | null => {
    const k = `${luat}|${cn}`;
    if (!daTra.has(k)) daTra.set(k, conVaiO(luat, VAI_LEAD_TVV, cn) ? luat : headCua(cn));
    return daTra.get(k)!;
  };
};
/**
 * N279 ① (chủ SP 19/12), N572: việc Trao đổi với PH MỚI → người giữ nhận một tin "Việc mới", kể cả khi HV còn việc khác đang mở. Chỉ khi người giữ không phải người vừa thao tác (`nguoiLam`). Lô (chuyển lớp cả lớp) → một tin mỗi người giữ × loại; HV có việc thứ hai trong lô thì việc đó tin riêng (tin một HV ẩn theo đúng việc của nó). Mở lại việc cũ không đi qua đây.
 * Gọi ở đuôi `chotLeadBaoPh` — mọi chỗ sinh việc đều qua đó, sau khi người giữ đã chốt. Chỉ thêm MỘT câu ghi cho cả lô (chi nhánh không Lead TVV: + tập người giữ vai, nhớ request).
 */
function chuongViecMoi(ds: readonly any[]): void {
  if (laNangCap()) return;
  const boi = nguoiLam(), homNay = demoToday();   // ngày đọc một lần: lượt ghi không nhớ `demoToday`, đọc trong vòng lặp là một câu mỗi HV
  const giuLuat = traGiuLuat();
  const nhom = new Map<string, { u: number; id: number; luc: string; ve: string; han: string; ten: Map<number, string>; /** N524 ②: câu Mô tả; nhiều HV mà câu khác nhau → không ghi. */ cau: string | null }>(), dem = new Map<string, number>();
  for (const r of ds) {
    if (r.trang_thai !== 'mo') continue;
    const u = (r.pt ?? r.tvv ?? r.leadMoi ?? giuLuat(r.luat, r.cn)) as number | null;
    if (!u || u === boi) continue;
    const ve = veGiBaoPh({ phKind: r.ph_kind, phLuot: r.ph_luot, nhan: r.nhan, meeting: r.loai === 'meeting', viPham: r.loai === 'vi_pham' });
    const em = `${u}|${r.loai}|${r.sid}`, thu = dem.get(em) ?? 0, k = `${u}|${r.loai}|${thu}`;
    dem.set(em, thu + 1);
    const n = nhom.get(k), cau = cauBaoPh(JSON.parse(r.cau), homNay, u === r.leadMoi ? 'Lead TVV' : 'TVV');
    if (n) { n.ten.set(r.sid, r.ten); if (n.cau !== cau) n.cau = null; }
    else nhom.set(k, { u, id: r.id, luc: r.tao_luc, ve, han: r.han, ten: new Map([[r.sid, r.ten]]), cau });
  }
  notifyLo([...nhom.values()].map((n) => ({ nhom: 'viec' as const, userId: n.u, kind: 'giao_viec', entityType: 'viec_bao_ph', entityId: n.id, dedupKey: `bao-ph-moi:${n.id}:${n.luc}`, hv: [...n.ten.keys()],   // giờ tạo: id việc đã xoá (Hoàn tác) được dùng lại
    han: n.han,
    title: `Việc mới · ${tenTin('bao_ph', tenBaoPh(n.ve, n.ten.size === 1 ? [...n.ten.values()][0] : `${n.ten.size} HV: ${[...n.ten.values()].join(', ')}`))}`.slice(0, 300), body: n.cau,
    duong: n.ten.size === 1 ? duongTinViec('bao_ph', n.id, true) : '/cong-viec' })));
}

/**
 * TRONG tx: các việc `ids` sắp có tin mới → tin "Việc mới" cũ của chúng gỡ (đã đọc thì gửi lại không hiện); tin chung nhiều HV chỉ bớt HV đó, khoá và đường dẫn sang việc của HV còn lại.
 * ponytail: đọc mọi tin `bao-ph-moi:` (chỉ lúc "Báo lại · Huỷ" mở lại, hiếm); nhiều tin quá thì lọc thêm theo người giữ.
 */
export function botTinBaoPh(ids: readonly number[]): void {
  const bo = db().prepare(`SELECT id, student_id AS sid, tao_luc AS luc FROM viec_bao_ph WHERE id IN (${DS_JSON})`).all(JSON.stringify(ids)) as { id: number; sid: number; luc: string }[];
  const tin = db().prepare(`SELECT n.id, n.dedup_key AS k, n.title, n.hv FROM notifications n WHERE n.dedup_key >= 'bao-ph-moi:' AND n.dedup_key < 'bao-ph-moi;' AND EXISTS (SELECT 1 FROM json_each(?) j
      WHERE n.dedup_key LIKE '%:' || (j.value ->> 'luc') AND (n.dedup_key = 'bao-ph-moi:' || (j.value ->> 'id') || ':' || (j.value ->> 'luc') OR EXISTS (SELECT 1 FROM json_each(COALESCE(n.hv, '[]')) h WHERE h.value = j.value ->> 'sid')))`)
    .all(JSON.stringify(bo)) as { id: number; k: string; title: string; hv: string | null }[];
  for (const n of tin) {
    const luc = n.k.split(':').slice(2).join(':'), con = (JSON.parse(n.hv ?? '[]') as number[]).filter((s) => !bo.some((b) => b.luc === luc && b.sid === s));
    /* Việc của HV còn lại, cùng lần sinh. */
    const viec = !con.length ? [] : db().prepare(`SELECT v.id, v.student_id AS sid, s.full_name AS ten FROM json_each(?) j JOIN viec_bao_ph v ON v.student_id = j.value AND v.tao_luc = ? JOIN students s ON s.id = v.student_id GROUP BY v.student_id ORDER BY j.key`).all(JSON.stringify(con), luc) as { id: number; sid: number; ten: string }[];
    if (!viec.length) { db().prepare('DELETE FROM notifications WHERE id = ?').run(n.id); continue; }
    const giu = viec.find((v) => n.k === `bao-ph-moi:${v.id}:${luc}`) ?? viec[0], mot = viec.length === 1;
    db().prepare('UPDATE notifications SET dedup_key = ?, entity_id = ?, hv = ?, title = ?, duong = ? WHERE id = ?').run(`bao-ph-moi:${giu.id}:${luc}`, giu.id, JSON.stringify(viec.map((v) => v.sid)),
      n.title.replace(/\d+ HV: [\s\S]*$/, () => (mot ? viec[0].ten : `${viec.length} HV: ${viec.map((v) => v.ten).join(', ')}`)).slice(0, 300), mot ? duongTinViec('bao_ph', giu.id, true) : '/cong-viec', n.id);
  }
}

/** Vế nói lớp mới, tuần vào trong câu `cauBaoPh`. */
const VE_CHUYEN = /chuyển (?:sang )?lớp[^.]*\./;
/** TRONG tx: quyết định chuyển lớp vừa đổi lớp / tuần → tin CHƯA ĐỌC của các việc `ids` ghi lớp, tuần, hạn mới (cả dòng trong tin một lượt); người giữ đã đọc thì có tin "Cập nhật" (`baoDoiLich`). Tin chung nhiều HV mà nay mỗi HV một tuần thì bỏ câu, như lúc gửi. */
export function suaTinBaoPh(ids: readonly number[], homNay: string): void {
  if (!ids.length) return;
  /* + việc sinh cùng lần lưu của cùng lần chuyển: có thể chung một tin với việc vừa đổi. Tin lẻ đọc kèm, một câu; `luot` = có dòng trong tin một lượt. */
  const ds = (db().prepare(`SELECT v.id, v.student_id AS sid, v.tao_luc AS luc, v.han, ${CAU_PH_SQL('v')} AS cau, v.id IN (${DS_JSON}) AS doi, n.id AS tin, n.body AS than, n.hv,
      v.trang_thai = 'mo' AS mo, v.phu_trach_id AS pt, v.nguoi_luat AS luat, ${CHI_NHANH_EM} AS cn, CASE WHEN ${KHONG_TVV_SQL('s')} THEN NULL ELSE s.consultant_user_id END AS tvv, s.full_name AS ten, lc.lop_nguon_id AS lop,
      EXISTS (SELECT 1 FROM notifications q WHERE q.read_at IS NULL AND q.dedup_key >= 'cl-luot:' AND q.dedup_key < 'cl-luot;' AND instr(q.body, '"bao-ph-moi:' || v.id || ':' || v.tao_luc || '"')) AS luot
    FROM viec_bao_ph v JOIN students s ON s.id = v.student_id LEFT JOIN lenh_chuyen_lop lc ON lc.id = v.lenh_chuyen_id LEFT JOIN notifications n ON n.dedup_key = 'bao-ph-moi:' || v.id || ':' || v.tao_luc AND n.read_at IS NULL WHERE v.id IN (${DS_JSON})
      OR (v.lenh_chuyen_id IN (SELECT y.id FROM viec_bao_ph c JOIN lenh_chuyen_lop x ON x.id = c.lenh_chuyen_id JOIN lenh_chuyen_lop y ON y.lop_nguon_id = x.lop_nguon_id AND y.ngay_ra_lenh = x.ngay_ra_lenh WHERE c.id IN (${DS_JSON}))
        AND v.tao_luc IN (SELECT tao_luc FROM viec_bao_ph WHERE id IN (${DS_JSON})))`).all(...Array(4).fill(JSON.stringify(ids))) as
      { id: number; sid: number; luc: string; han: string; cau: string; doi: number; tin: number | null; than: string | null; hv: string | null; luot: number; mo: number; pt: number | null; luat: number | null; cn: number | null; tvv: number | null; ten: string; lop: number }[])
    .map((r) => ({ ...r, chung: (JSON.parse(r.hv ?? '[]') as number[]).length > 1 ? JSON.parse(r.hv!) as number[] : null, ve: VE_CHUYEN.exec(cauBaoPh(JSON.parse(r.cau), homNay))?.[0] ?? '' }));
  const sua = (r: (typeof ds)[number], cu: string) => (r.chung && new Set(ds.filter((x) => x.luc === r.luc && r.chung!.includes(x.sid)).map((x) => x.ve)).size > 1 ? '' : r.ve ? cu.replace(VE_CHUYEN, r.ve) : cu);
  const le = ds.filter((r) => r.tin && (r.doi || r.chung));
  if (le.length) db().prepare(`UPDATE notifications SET body = json_extract(j.value, '$[1]'), han = COALESCE(json_extract(j.value, '$[2]'), han) FROM json_each(?) j WHERE notifications.id = json_extract(j.value, '$[0]')`)
    .run(JSON.stringify(le.map((r) => [r.tin, sua(r, r.than ?? '') || null, r.chung ? null : r.han])));
  const luot = ds.filter((r) => r.doi && r.luot);
  if (luot.length) suaChuLuot(new Map(luot.map((r) => [`bao-ph-moi:${r.id}:${r.luc}`, (cu: string) => sua(r, cu)])));
  baoDoiLich(ds.filter((r) => r.doi && r.mo && r.ve));
}
/**
 * N543 ③: quyết định đổi lớp / tuần mà người giữ việc đã đọc tin → một tin "Cập nhật" ghi lớp, tuần mới (nhiều HV một lần lưu: một tin gộp). Còn tin chưa đọc (đã sửa chữ), hoặc tin đã đọc sau
 * cùng nói đúng điều này rồi (Hoàn tác về như cũ) thì không gửi. Mỗi việc nhiều nhất một tin "Cập nhật", ghi lần đổi mới nhất.
 */
function baoDoiLich(ds: readonly { id: number; sid: number; luc: string; ve: string; pt: number | null; luat: number | null; cn: number | null; tvv: number | null; ten: string; lop: number }[]): void {
  if (!ds.length || laNangCap()) return;
  const boi = nguoiLam(), giuLuat = traGiuLuat();
  const viec = ds.flatMap((r) => { const u = r.pt ?? r.tvv ?? giuLuat(r.luat, r.cn); return u && u !== boi ? [{ ...r, u }] : []; });
  if (!viec.length) return;
  /* Mọi tin của người giữ về đúng việc đó: tin lẻ, tin chung nhiều HV của cùng lần lưu (khoá mang việc đầu tiên), dòng trong tin gộp; đi chỉ mục (người, khoá). */
  const tin = db().prepare(`SELECT json_extract(j.value, '$[1]') AS id, n.dedup_key AS k, n.body AS body, n.read_at AS doc, n.id AS nid FROM json_each(?1) j CROSS JOIN notifications n WHERE n.user_id = json_extract(j.value, '$[0]')
        AND n.dedup_key >= 'bao-ph-moi:' AND n.dedup_key < 'bao-ph-moi;' AND (instr(n.dedup_key, 'bao-ph-moi:' || json_extract(j.value, '$[1]') || ':') = 1
          OR (n.dedup_key LIKE '%:' || json_extract(j.value, '$[2]') AND EXISTS (SELECT 1 FROM json_each(COALESCE(n.hv, '[]')) h WHERE h.value = json_extract(j.value, '$[3]'))))
      UNION ALL SELECT json_extract(j.value, '$[1]'), n.dedup_key, n.body, n.read_at, n.id FROM json_each(?1) j CROSS JOIN notifications n WHERE n.user_id = json_extract(j.value, '$[0]')
        AND n.dedup_key >= 'cl-luot:' AND n.dedup_key < 'cl-luot;' AND instr(n.body, '"bao-ph-moi:' || json_extract(j.value, '$[1]') || ':') ORDER BY doc, nid`)
    .all(JSON.stringify(viec.map((r) => [r.u, r.id, r.luc, r.sid]))) as { id: number; k: string; body: string | null; doc: string | null }[];
  const khoa = (id: number) => `bao-ph-moi:${id}:${DOI}`, coDoi = (t: { id: number; k: string; body: string | null }) => t.k === khoa(t.id) || !!t.body?.includes(`"${khoa(t.id)}"`);
  const bo = [...new Set(tin.filter(coDoi).map((t) => khoa(t.id)))];
  if (bo.length) boDongLuot({ khoa: bo });
  /** Phần của tin nói về đúng việc đó: tin gộp thì chỉ dòng của việc, không lẫn HV khác. */
  const chuCua = (t?: { id: number; k: string; body: string | null }) => (t?.k.startsWith('cl-luot:') && t.body ? (JSON.parse(t.body).ds as { tin: Record<string, string> }[])
    .flatMap((d) => Object.entries(d.tin).filter(([k]) => k.startsWith(`bao-ph-moi:${t.id}:`)).map(([, c]) => c)).join(' ') : t?.body);
  const canBao = viec.filter((r) => {
    const cua = tin.filter((t) => t.id === r.id && !t.k.includes(':them:')), doc = cua.filter((t) => t.doc);
    /* Chưa từng có tin đầu (Head tự ra quyết định rồi giữ việc) thì không có gì để cập nhật; giao tay báo bằng tin khác nên vẫn cập nhật. */
    return (r.pt != null || doc.length > 0) && !cua.some((t) => !t.doc && !coDoi(t)) && !chuCua(doc.at(-1))?.includes(r.ve.slice(1, -1));
  });
  if (canBao.length) baoViecLuot(boi, canBao.map((r) => ({ u: r.u, sid: r.sid, hv: r.ten, lop: r.lop, khoa: khoa(r.id), chu: chuDau(r.ve.slice(0, -1)) })), false, ':ph');
}
const chuDau = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** N303: vi phạm thêm vào việc Trao đổi với PH ĐANG mở → người đang giữ (kể cả giao tay) một tin "Nội dung mới" ghi tên vi phạm. `tru`: người đã có tin khác của cùng lần lưu.
 *  Khoá chung tiền tố `bao-ph-moi:{việc}:` → việc bị bỏ thì tin ẩn, việc bị xoá thì tin đi theo. Đuôi khoá = id vi phạm (`boTinNoiDungThem` đọc). */
const docViecTin = (viecId: number) => db().prepare(`SELECT ${NHAN_BP_SQL('v')} AS nhan, v.han, s.full_name AS ten FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.id = ?`).get(viecId) as { nhan: string; han: string; ten: string };
function tinNoiDungThem(viecId: number, them: readonly number[], khoa: number, tru: number | null): void {
  if (!them.length || laNangCap()) return;
  const nhan = docViec('bao_ph', viecId).phuTrach.filter((u) => u !== nguoiLam() && u !== tru);
  if (!nhan.length) return;
  const r = docViecTin(viecId);
  for (const userId of nhan) notify({ nhom: 'viec', userId, kind: 'giao_viec', entityType: 'viec_bao_ph', entityId: viecId, dedupKey: `bao-ph-moi:${viecId}:them:${khoa}:${them.join('-')}`, han: r.han,
    title: `Nội dung mới · ${tenBaoPh(veGiBaoPh({ nhan: r.nhan, viPham: true }), r.ten)}`, body: viPhamXuLy(null, them).map((x) => x.ten).join(' · ').slice(0, 160) || null, duong: duongTinViec('bao_ph', viecId, true) });
}
/** N303: vi phạm rời lần xử lý (bỏ ra / Hoàn tác thêm) → gỡ tin chưa đọc chỉ nói về chúng. ponytail: tin còn vi phạm khác giữ nguyên chữ; viết lại `body` nếu có người thắc mắc. */
function boTinNoiDungThem(viecId: number, bo: readonly number[]): void {
  const het = tinChiNoiVe(viecId, bo);
  if (het.length) db().prepare(`DELETE FROM notifications WHERE id IN (${DS_JSON})`).run(JSON.stringify(het));
}
/** Tin "Nội dung mới" chưa đọc chỉ nói về các mục `bo`. */
function tinChiNoiVe(viecId: number, bo: readonly number[]): number[] {
  if (!bo.length) return [];
  const dau = `bao-ph-moi:${viecId}:them:`;
  return (db().prepare('SELECT id, dedup_key AS k FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND read_at IS NULL').all(dau, `${dau.slice(0, -1)};`) as { id: number; k: string }[])
    .filter((t) => t.k.split(':').at(-1)!.split('-').every((x) => bo.includes(Number(x)))).map((t) => t.id);
}

function chotLead(ds: readonly any[]): void {
  const chon = new Map<string, () => number | null>(), daChot = new Map<string, number | null>();
  const ghi: [number, number][] = [];
  for (const r of ds) {
    if (!r.leads) continue;
    const leads = [...new Set(JSON.parse(r.leads) as number[])];
    /* LPB-0 (lô chuyển lớp cả lớp): đếm việc mở MỘT lần mỗi nhóm Lead TVV rồi chia LẦN LƯỢT (N74 — ít việc nhất, cộng dần); MỘT câu ghi cho cả lô (trước: một UPDATE mỗi việc). */
    const k = leads.join();
    if (!chon.has(k)) chon.set(k, chonLanLuot(leads));
    const em = `${r.sid}|${r.loai}`;   // nhiều việc cùng loại của một HV trong lô: một người gọi PH
    if (!daChot.has(em)) daChot.set(em, r.san ?? chon.get(k)!());
    r.leadMoi = daChot.get(em);
    if (r.leadMoi) ghi.push([r.id, r.leadMoi]);
  }
  if (ghi.length) db().prepare(`UPDATE viec_bao_ph SET nguoi_luat = (SELECT json_extract(j.value, '$[1]') FROM json_each(?1) j WHERE json_extract(j.value, '$[0]') = viec_bao_ph.id)
      WHERE id IN (SELECT json_extract(value, '$[0]') FROM json_each(?1))`).run(JSON.stringify(ghi));
}

/**
 * Đợt 71k (L2-L01, N76b): Lead TVV trước chỉ được chốt lúc việc SINH, nên TVV hết vai (nghỉ, bị gỡ vai, bị gỡ khỏi HV) là việc đọc thẳng thành Head. Nơi gỡ gọi hai hàm, trong cùng giao dịch:
 * `viecBaoPhTheoLuat` TRƯỚC khi gỡ (việc đang mở, chưa giao tay mà người đó đang giữ: TVV của HV, hoặc Lead TVV đã chốt), `veLeadBaoPh` SAU khi gỡ và trước khi đồng bộ người theo dõi.
 * Việc Head đang giữ từ trước không nằm trong tập này nên đứng yên.
 */
export function viecBaoPhTheoLuat(userId: number, studentIds?: readonly number[]): number[] {
  return (db().prepare(`SELECT v.id, v.nguoi_luat AS luat, ${CHI_NHANH_EM} AS cn, ${KHONG_TVV_SQL('s')} AS khong FROM viec_bao_ph v JOIN students s ON s.id = v.student_id
      WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL AND (s.consultant_user_id = ?1 OR v.nguoi_luat = ?1)${studentIds ? ` AND v.student_id IN (${DS_JSON.replace('?', '?2')})` : ''}`).all(userId, ...(studentIds ? [JSON.stringify(studentIds)] : [])) as { id: number; luat: number | null; cn: number | null; khong: number }[])
    .filter((r) => !r.khong || (r.luat === userId && conVaiO(userId, VAI_LEAD_TVV, r.cn))).map((r) => r.id);
}
/**
 * Mỗi HV một Lead TVV của chi nhánh, người ít việc nhất trước; không có Lead thì Head giữ như cũ. Mỗi người nhận MỘT tin gộp (Head: gán TVV, N487 ⑥).
 * `theo`: người đó nghỉ / mất vai (`vai`), hay chỉ gỡ TVV của vài HV (`hv`). Trả mục để Hoàn tác lần đổi vai, xoá (`traLeadBaoPh`, `goTinVeBaoPh`).
 */
export function veLeadBaoPh(ids: readonly number[], cu: { id: number; ten?: string }, boi: number | null, theo: 'vai' | 'hv' = 'vai'): MucChuyen[] {
  if (!ids.length) return [];
  /* HV còn TVV (người đó còn vai ở chi nhánh này, hoặc việc giao tay vừa trả về TVV của HV) thì không đụng. */
  const ds = (db().prepare(`SELECT v.id, v.student_id AS sid, v.nguoi_luat AS luat, ${CHI_NHANH_EM} AS cn, ${LEADS_SQL} AS leads,
        (SELECT json_group_array(o.l) FROM (SELECT nguoi_luat AS l FROM viec_bao_ph WHERE student_id = v.student_id AND trang_thai = 'mo' AND phu_trach_id IS NULL AND nguoi_luat IS NOT NULL ORDER BY id) o) AS dang
      FROM viec_bao_ph v JOIN students s ON s.id = v.student_id
      WHERE v.id IN (${DS_JSON}) AND v.trang_thai = 'mo' AND v.phu_trach_id IS NULL AND ${KHONG_TVV_SQL('s')} ORDER BY v.id`).all(JSON.stringify(ids)) as any[])
    .map((r) => ({ ...r, con: conVaiO(r.luat, VAI_LEAD_TVV, r.cn), /** Lead đang giữ việc còn mở khác của HV: một HV một Lead. */ san: (JSON.parse(r.dang) as number[]).find((u) => conVaiO(u, VAI_LEAD_TVV, r.cn)) }));
  if (!ds.length) return [];
  const ten = cu.ten ?? (db().prepare('SELECT full_name FROM users WHERE id = ?').get(cu.id) as { full_name: string }).full_name;
  const chuyen = ds.filter((r) => !r.con);
  chotLead(chuyen);
  const luc = nowIso(), nhan = new Map<number, { lead: boolean; viec: number; hv: Set<number> }>();
  for (const r of ds) {
    const lead = (r.con ? r.luat : r.leadMoi) as number | null | undefined, u = lead ?? headCua(r.cn);
    if (!u || u === boi || u === cu.id) continue;
    const n = nhan.get(u) ?? nhan.set(u, { lead: !!lead, viec: 0, hv: new Set() }).get(u)!;
    n.viec += 1; n.hv.add(r.sid);
  }
  notifyLo([...nhan].map(([userId, n]) => ({ nhom: 'viec' as const, userId, kind: 'giao_viec', dedupKey: `bao-ph-ve:${cu.id}:${theo}:${luc}`, hv: [...n.hv], duong: '/cong-viec',
    title: n.lead ? `${n.viec} việc Trao đổi với PH của ${ten} về bạn` : `${n.hv.size} HV của ${ten} cần gán TVV` })));
  return chuyen.filter((r) => r.leadMoi).map((r) => ({ k: 'l', id: r.id, moi: r.leadMoi, luc, caseId: null, sid: r.sid, luat: r.luat ?? null }));
}
/**
 * Đợt 76b (N581 câu 6): `lead` vừa thành Lead TVV thì việc Head giữ tạm (HV chưa có TVV, không Lead nào còn vai) mà chưa ghi lần báo, chưa giao tay sang Lead TVV của chi nhánh, một tin gộp. Thôi vai thì đọc tự về Head.
 * Gọi khi đã cấp đủ vai và đã trả HV cho TVV.
 */
export function veLeadMoi(lead: number, boi: number | null): void {
  const ds = (db().prepare(`SELECT v.id, v.student_id AS sid, v.nguoi_luat AS luat, ${CHI_NHANH_EM} AS cn, ${LEADS_SQL} AS leads
      FROM viec_bao_ph v JOIN students s ON s.id = v.student_id
      WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL AND ${KHONG_TVV_SQL('s')} AND NOT EXISTS (SELECT 1 FROM viec_bao_ph_lan l WHERE l.viec_id = v.id)
        AND ${CHI_NHANH_EM} IN (SELECT ur.branch_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ? AND ur.status = 'active' AND r.key = 'lead_consultant') ORDER BY v.id`).all(lead) as any[])
    .filter((r) => !conVaiO(r.luat, VAI_LEAD_TVV, r.cn));
  if (!ds.length) return;
  chotLead(ds);
  const luc = nowIso(), theoLead = new Map<number, any[]>();
  for (const r of ds) if (r.leadMoi) (theoLead.get(r.leadMoi) ?? theoLead.set(r.leadMoi, []).get(r.leadMoi)!).push(r);
  notifyLo([...theoLead].filter(([u]) => u !== boi).map(([userId, v]) => ({ nhom: 'viec' as const, userId, kind: 'giao_viec', dedupKey: `bao-ph-ve:moi:${lead}:${luc}`, hv: [...new Set(v.map((r) => r.sid as number))],
    duong: '/cong-viec', title: `${v.length} việc Trao đổi với PH về bạn` })));
  theoDoiVaiBaoPh({ studentIds: [...new Set(ds.map((r) => r.sid as number))] });   // Head thành người theo dõi
}
/** Hoàn tác `veLeadBaoPh`: việc còn mở, chưa giao tay, vẫn đúng Lead đó. Một câu cho cả lô; trả các mục đã về. */
export function traLeadBaoPh(ds: readonly MucChuyen[]): MucChuyen[] {
  if (!ds.length) return [];
  const ve = new Set((db().prepare(`UPDATE viec_bao_ph SET nguoi_luat = j.value ->> 1 FROM json_each(?) j WHERE viec_bao_ph.id = j.value ->> 0 AND trang_thai = 'mo' AND phu_trach_id IS NULL AND nguoi_luat = j.value ->> 2 RETURNING viec_bao_ph.id AS id`)
    .all(JSON.stringify(ds.map((m) => [m.id, m.luat ?? null, m.moi]))) as { id: number }[]).map((r) => r.id));
  return ds.filter((m) => ve.has(m.id));
}
/** Việc `v` của HV `s` đang ở Lead `lead` theo luật (HV không có TVV, chưa giao tay, Lead còn vai ở chi nhánh HV). */
const O_LEAD_SQL = (lead: string) => `v.trang_thai = 'mo' AND v.phu_trach_id IS NULL AND v.nguoi_luat = ${lead} AND ${KHONG_TVV_SQL('s')} AND ${lead} IN (SELECT value FROM json_each(${LEADS_SQL}))`;
/** Tin gộp chưa đọc không còn đúng thì gỡ, gọi SAU khi vai, TVV, việc đã đổi xong. Giữ khi còn HV của tin chưa có TVV và: tin Lead thì Lead còn giữ việc của HV đó, tin Head (gán TVV) thì đủ. */
export function goTinVeBaoPh(): void {
  db().prepare(`DELETE FROM notifications WHERE read_at IS NULL AND dedup_key >= 'bao-ph-ve:' AND dedup_key < 'bao-ph-ve;'
    AND NOT EXISTS (SELECT 1 FROM json_each(notifications.hv) j JOIN students s ON s.id = j.value WHERE ${KHONG_TVV_SQL('s')}
      AND (notifications.title LIKE '%cần gán TVV' OR EXISTS (SELECT 1 FROM viec_bao_ph v WHERE v.student_id = s.id AND ${O_LEAD_SQL('notifications.user_id')})))`).run();
}
/** Khôi phục tài khoản muộn: trong các việc đã về Lead (`veLeadBaoPh`), tên Lead còn giữ việc. */
export const leadConGiu = (ds: readonly MucChuyen[]): string[] => (!ds.length ? [] : (db().prepare(`SELECT DISTINCT u.full_name AS ten FROM json_each(?) j JOIN viec_bao_ph v ON v.id = j.value ->> 0 JOIN students s ON s.id = v.student_id
    JOIN users u ON u.id = j.value ->> 1 WHERE ${O_LEAD_SQL('u.id')} ORDER BY 1`).all(JSON.stringify(ds.map((m) => [m.id, m.moi]))) as { ten: string }[]).map((r) => r.ten));

export const laLanKhongNang = (lanId: number): boolean => !!(db().prepare(`SELECT ${KHONG_NANG_SQL('m')} AS k FROM discipline_measures m WHERE m.id = ?`).get(lanId) as { k: number } | undefined)?.k;
/** Tên lần xử lý ở tin, thẻ ghi lúc bấm (một câu): lần không nâng bậc nói thế, không ghi bậc HV đang giữ. */
export const tenLan = (m: { id: number; kind: string; custom_name?: string | null }): string => tenLanXuLy(m.kind, m.custom_name, laLanKhongNang(m.id));
/** Cùng tên đó, đọc ngay trong câu INSERT (?1 = lần, ?3 = tên theo loại): 0 câu thêm. */
const TEN_LAN_LUU = `COALESCE((SELECT '${TEN_KHONG_NANG}' FROM discipline_measures m WHERE m.id = ?1 AND ${KHONG_NANG_SQL('m')}), ?3)`;
/** TRONG tx của lần lưu: một việc cho lần xử lý (UNIQUE measure_id — gửi lại cùng khoá không sinh việc thứ hai). */
export function sinhViecBaoPh(m: { id: number; studentId: number; kind: string; customName?: string | null }, homNay: string): void {
  const nhan = nhanLoaiXuLy(m.kind, m.customName ?? null);
  const han = hanBaoPh(homNay, 'vi_pham');
  /* Chuông (CHUONG-V2): việc Trao đổi với PH của người giữ HIỆN TẠI đọc từ `/my-work` (`bao_ph_yt`) — đổi TVV thì chuông sang người mới. */
  db().prepare(
    /* TL-1 (rà #1927 (5)): vi phạm của lần này đã bị trả lại (yêu cầu còn mở) → việc sinh ra đã "Chờ GV sửa" — trong CÙNG câu (0 câu thêm mỗi em). */
    `INSERT INTO viec_bao_ph (measure_id, student_id, nhan, han, trang_thai, tao_luc, tra_lai_id) VALUES (?1, ?2, ${TEN_LAN_LUU}, ?4, 'mo', ?5,
       (SELECT t.id FROM vi_pham_tra_lai t WHERE t.trang_thai = 'mo' AND (t.measure_id = ?1
          OR t.violation_id IN (SELECT mv.violation_id FROM measure_violations mv WHERE mv.measure_id = ?1)) ORDER BY t.id DESC LIMIT 1))
     ON CONFLICT(measure_id) DO NOTHING`,
  ).run(m.id, m.studentId, nhan, han, nowIso());
  /* Họp trước, tin của TVV sau: câu trong tin chỉ nhắc họp khi có việc họp thật (`CAU_PH_SQL.hop`). */
  if (BAC_CO_MEETING.includes(m.kind) && !laLanKhongNang(m.id)) {   // N525: không nâng bậc thì không họp · N282: + Xếp lịch họp · Kết quả meeting; duyệt lại sau khi Head huỷ quyết định → phần cũ mở lại
    moPhanMeetingXuLy(m.id, m.studentId);
    moLaiMeetingTheoLyDo(m.id, 'system_huy_duyet');
  }
  chotLeadBaoPh([m.id], 'measure_id');   // VAI-0 (N76b)
  /* GV-1 (N58): người theo dõi mặc định của Trao đổi với PH về vi phạm — GVCN lớp em + GV đã ghi vi phạm (nhận tin "Cập nhật" khi có kết quả; thay tin riêng N41). */
  /* MỘT câu (lô xác nhận xử lý: +1 câu / em): GVCN đang hiệu lực của lớp em đang học (nguồn `gvcn` — đổi GVCN thì chuyển theo) + người ghi các vi phạm
     (`gv_ghi` — giữ); GVCN cũng là người ghi → một dòng `gvcn`. Chỉ người còn hoạt động + còn vai ở chi nhánh của em.
     TD-HEAD-CX (chủ SP 21/11): + Head chi nhánh em (`head`) + CX chi nhánh em / toàn hệ thống (`cx`) — trừ người theo luật (`VAI_THEO_DOI_BAO_PH`); đổi vai / đổi
     chi nhánh chuyển theo (`theoDoiVaiBaoPh`). Một người nhiều nguồn → nguồn bền nhất (gvcn > gv_ghi > head > cx: hạng ở chữ đầu, MIN rồi bỏ chữ đầu). Vẫn MỘT câu. */
  db().prepare(
    `INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc)
     SELECT 'bao_ph', v.id, n.uid, substr(MIN(n.nguon), 2), NULL, ?1 FROM viec_bao_ph v JOIN students s ON s.id = v.student_id JOIN (
       SELECT x.reported_by AS uid, '2gv_ghi' AS nguon FROM measure_violations mv JOIN violations x ON x.id = mv.violation_id WHERE mv.measure_id = ?2
       UNION ALL SELECT ta.user_id, '1gvcn' FROM teacher_assignments ta WHERE ta.class_id = (SELECT e.class_id FROM enrollments e WHERE e.student_id = ?3 AND e.status = 'active' ORDER BY e.id DESC LIMIT 1)
         AND ta.is_core = 1 AND ta.status = 'active' AND ta.effective_from <= ?4 AND (ta.effective_to IS NULL OR ta.effective_to >= ?4)
       UNION ALL SELECT ur.user_id, CASE WHEN r.key IN ('manager', '${VAI_GDCN}') THEN '3head' ELSE '4cx' END FROM viec_bao_ph v2 JOIN students s2 ON s2.id = v2.student_id, ${NGUOI_VAI}
         WHERE v2.measure_id = ?2 AND ${VAI_THEO_DOI_BAO_PH('v2', 's2')}
     ) n WHERE v.measure_id = ?2 AND n.uid IS NOT NULL AND ${HOAT_DONG_O('n.uid', CHI_NHANH_EM)}
     GROUP BY n.uid
     ON CONFLICT(loai, ref_id, user_id) DO NOTHING`,
  ).run(nowIso(), m.id, m.studentId, homNay);
}

const docViecGoc = (lanId: number) => db().prepare('SELECT id, trang_thai, nguoi_luat FROM viec_bao_ph WHERE measure_id = ?').get(lanId) as { id: number; trang_thai: string; nguoi_luat: number | null } | undefined;
/** Đợt 28d: câu đọc `boSungBaoPh` cần khi THÊM vi phạm vào lần có việc còn mở, khai cho `docTruocGhi`. */
export const docBoSungBaoPh = (lanId: number, them: readonly number[]): (() => unknown)[] => {
  const mo = (doc: (viecId: number) => unknown) => () => { const g = docViecGoc(lanId); if (g?.trang_thai === 'mo') doc(g.id); };
  return [mo((id) => docViec('bao_ph', id)), mo(docViecTin), () => viPhamXuLy(null, them)];
};
/**
 * N159 (chủ SP 09/12 chọn A): TRONG tx của Sửa cả lần xử lý (`suaLanXuLy`). Chỉ khi việc Trao đổi với PH của lần ĐÃ XONG (TVV đã báo):
 *  · vi phạm THÊM → việc "Báo PH bổ sung" chỉ gồm vi phạm thêm (`bao_lai_cua` = lần xử lý, `vi_pham_them`); đã có việc bổ sung còn mở → gộp vào đó, hạn giữ.
 *  · vi phạm BỎ ra → rời việc bổ sung còn mở (hết vi phạm → đóng `system_bo_sung_rut`); vi phạm TVV đã báo PH → chuông người giữ việc "để biết".
 * Việc chưa xong: panel đọc vi phạm sống của lần xử lý, hạn giữ; người giữ một tin nội dung thêm (N303, `tru` = người trả lại đã có tin "đã sửa"). Việc đã bỏ: không làm gì.
 * `khoa`: id nhật ký của lần sửa (khoá chuông, Hoàn tác gỡ theo).
 */
export function boSungBaoPh(m: { id: number; student_id: number; kind: string; custom_name: string | null }, them: readonly number[], bo: readonly number[], khoa: number, tru: number | null = null): void {
  if (!them.length && !bo.length) return;
  const goc = docViecGoc(m.id);
  if (goc?.trang_thai === 'mo') { boTinNoiDungThem(goc.id, bo); tinNoiDungThem(goc.id, them, khoa, tru); }
  if (goc?.trang_thai !== 'xong') return;
  const bs = db().prepare(`SELECT id, vi_pham_them FROM viec_bao_ph WHERE bao_lai_cua = ? AND vi_pham_them IS NOT NULL AND trang_thai = 'mo' ORDER BY id DESC LIMIT 1`).get(m.id) as any;
  const cu = bs ? viPhamThem(bs.vi_pham_them) : [];
  const con = [...cu.filter((x) => !bo.includes(x)), ...them.filter((x) => !cu.includes(x))];
  if (bs && con.length) {
    db().prepare('UPDATE viec_bao_ph SET vi_pham_them = ? WHERE id = ?').run(JSON.stringify(con), bs.id);
    boTinNoiDungThem(bs.id, bo);
    tinNoiDungThem(bs.id, them.filter((x) => !cu.includes(x)), khoa, tru);
  }
  else if (bs) db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'system_bo_sung_rut', bo_luc = ? WHERE id = ?`).run(nowIso(), bs.id);
  else if (them.length) {
    const id = Number(db().prepare(`INSERT INTO viec_bao_ph (measure_id, bao_lai_cua, vi_pham_them, student_id, nhan, han, trang_thai, tao_luc) VALUES (NULL, ?1, ?2, ?4, ${TEN_LAN_LUU} || ' bổ sung', ?5, 'mo', ?6)`)
      .run(m.id, JSON.stringify([...them]), nhanLoaiXuLy(m.kind, m.custom_name), m.student_id, hanBaoPh(demoToday(), 'vi_pham'), nowIso()).lastInsertRowid);
    chotLeadBaoPh([id]);   // VAI-0 (N76b)
    /* Người theo dõi như việc gốc (GVCN · GV ghi · Head · CX) — một câu. */
    db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) SELECT 'bao_ph', ?, user_id, nguon, them_boi, ? FROM viec_theo_doi
      WHERE loai = 'bao_ph' AND ref_id = ? ON CONFLICT(loai, ref_id, user_id) DO NOTHING`).run(id, nowIso(), goc.id);
  }
  const daBao = bo.filter((x) => !cu.includes(x));
  if (!daBao.length) return;
  const em = db().prepare(`SELECT s.full_name, m.kind, ${TEN_LAN_SQL('m')} AS ten FROM discipline_measures m JOIN students s ON s.id = m.student_id WHERE m.id = ?`).get(m.id) as { full_name: string; kind: string; ten: string | null };
  for (const uid of nguoiGiuBaoPh(m.student_id, goc.nguoi_luat)) {
    notify({ nhom: 'biet', userId: uid, kind: 'discipline_de_biet', title: `GVCN bỏ ${daBao.length} vi phạm khỏi ${nhanLoaiXuLy(em.kind, em.ten)} · ${em.full_name} · để biết`,
      body: viPhamXuLy(null, daBao).map((x) => x.ten).join(' · ').slice(0, 160) || null, entityType: 'discipline_measure', entityId: m.id,
      dedupKey: `sua-lan:${m.id}:${khoa}`, duong: duongHoSoHocVien(m.student_id, { tab: 'y-thuc' }) });
  }
}

/**
 * Đợt 76b (N581 câu 20) · TRONG tx, ngay sau khi bậc của HV đổi vì Sửa cấp bậc (`bac` = tên bậc mới, null = hết bậc) hoặc Hoàn tác lần sửa đó (`lui` = lúc sửa: chỉ mở lại việc chính lần đó dừng, giữ hạn cũ): việc Trao đổi với PH về lần xử lý mà TVV chưa ghi lần báo nào.
 * Hết bậc → việc tự dừng, người giữ một tin; có bậc lại → mở lại việc của lần xử lý mới nhất, hạn tính từ hôm nay (hạn tự chọn còn tới thì giữ). Đổi bậc → người giữ một tin cho HV đó, thay tin chưa đọc của lần sửa trước. `khoa`: id nhật ký của lần sửa.
 * Dòng "Bậc đã sửa thành …" của việc đọc từ dòng khai bậc (`CAU_PH_SQL`), không ghi ở đây.
 */
export function baoPhTheoBac(studentId: number, bac: string | null, boi: number | null, khoa: number, lui?: string): void {
  const conn = db();
  const ds = conn.prepare(`SELECT v.id, v.nguoi_luat AS luat, v.phu_trach_id AS pt, EXISTS (SELECT 1 FROM y_thuc_khai_bac k WHERE k.student_id = v.student_id AND k.sua_luc > v.tao_luc) AS sua FROM viec_bao_ph v JOIN discipline_measures m ON m.id = v.measure_id
      WHERE v.student_id = ?1 AND (v.trang_thai = 'mo' OR (v.trang_thai = 'bo' AND v.bo_ly_do = 'system_het_bac' AND m.status IN ('done', 'cho_duyet', 'da_duyet')
          AND CASE WHEN ?2 IS NULL THEN NOT EXISTS (SELECT 1 FROM discipline_measures n WHERE n.student_id = m.student_id AND n.id > m.id AND n.status IN ('done', 'cho_duyet', 'da_duyet')) ELSE v.bo_luc >= ?2 END))
        AND NOT EXISTS (SELECT 1 FROM viec_bao_ph_lan l WHERE l.viec_id = v.id) ORDER BY v.id DESC`).all(studentId, lui ?? null) as { id: number; luat: number | null; pt: number | null; sua: number }[];
  if (!ds.length) return;
  const ids = JSON.stringify(ds.map((v) => v.id));
  const cu = conn.prepare(`DELETE FROM notifications WHERE id IN (SELECT n.id FROM json_each(?1) j JOIN notifications n ON n.dedup_key >= 'bao-ph-moi:' || j.value || ':bac:' AND n.dedup_key < 'bao-ph-moi:' || j.value || ':bac;')
      OR dedup_key IN (SELECT 'bao-ph-dong:' || value FROM json_each(?1)) RETURNING read_at`).all(ids) as { read_at: string | null }[];
  const homNay = demoToday();
  conn.prepare(bac ? `UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_boi = NULL, bo_luc = NULL${lui ? '' : ', han = ?2, han_chon = CASE WHEN han_chon >= ?3 THEN han_chon END'} WHERE trang_thai = 'bo' AND id IN (SELECT value FROM json_each(?1))`
    : `UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'system_het_bac', bo_boi = ?2, bo_luc = ?3 WHERE trang_thai = 'mo' AND id IN (SELECT value FROM json_each(?1))`).run(ids, ...(!bac ? [boi, nowIso()] : lui ? [] : [hanBaoPh(homNay, 'vi_pham'), homNay]));
  /* Hoàn tác về đúng như lúc sinh việc mà người giữ chưa đọc tin nào: không có gì để báo. */
  if (lui && !ds[0].sua && !cu.some((t) => t.read_at)) return;
  const nhan = new Map<number, number>();
  for (const v of ds) { const u = v.pt ?? nguoiGiuBaoPh(studentId, v.luat)[0]; if (u && u !== boi && !nhan.has(u)) nhan.set(u, v.id); }
  for (const [userId, id] of nhan) {
    const r = docViecTin(id), viec = tenBaoPh(veGiBaoPh({ nhan: r.nhan, viPham: true }), r.ten);
    notify(bac ? { nhom: 'viec', userId, kind: 'giao_viec', entityType: 'viec_bao_ph', entityId: id, dedupKey: `bao-ph-moi:${id}:bac:${khoa}`, han: r.han, title: `Nội dung mới · ${viec}`, body: `Bậc đã sửa thành ${bac}`, duong: duongTinViec('bao_ph', id, true) }
      : { nhom: 'biet', userId, kind: 'discipline_de_biet', entityType: 'student', entityId: studentId, dedupKey: `bao-ph-dong:${id}`, title: `${LY_DO_HE_THONG.system_het_bac} · Trao đổi với PH · ${veGiBaoPh({ nhan: r.nhan, viPham: true })} · ${r.ten} · để biết`, duong: duongHoSoHocVien(studentId, { tab: 'y-thuc' }) });
  }
}

/** Việc báo bổ sung mà mục vừa xoá đã rời (`roiViecBaoPh`) — Khôi phục trả lại. */
export type RoiBoSung = { viec: number; lan: number };
/** N384 · TRONG tx xoá vi phạm (trước khi gỡ khỏi lần): gỡ tin "Nội dung mới" chưa đọc (vào bản chụp Thùng rác), rời việc báo bổ sung còn mở. Không có việc mở: một câu. */
export function roiViecBaoPh(vpId: number, lanIds: readonly number[], chup: BoChup): RoiBoSung[] {
  if (!lanIds.length) return [];
  const ds = db().prepare(`SELECT id, bao_lai_cua AS lan, vi_pham_them AS them FROM viec_bao_ph WHERE trang_thai = 'mo' AND (measure_id IN (SELECT value FROM json_each(?1))
      OR (vi_pham_them IS NOT NULL AND bao_lai_cua IN (SELECT value FROM json_each(?1))))`).all(JSON.stringify(lanIds)) as { id: number; lan: number | null; them: string | null }[];
  const roi: RoiBoSung[] = [];
  for (const v of ds) {
    const tin = tinChiNoiVe(v.id, [vpId]);
    if (tin.length) chup.chay(`DELETE FROM notifications WHERE id IN (${DS_JSON})`, JSON.stringify(tin));
    const co = v.them ? viPhamThem(v.them) : [];
    if (v.lan == null || !co.includes(vpId)) continue;
    const con = co.filter((x) => x !== vpId);
    if (con.length) db().prepare('UPDATE viec_bao_ph SET vi_pham_them = ? WHERE id = ?').run(JSON.stringify(con), v.id);
    else db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'system_bo_sung_rut', bo_luc = ? WHERE id = ?`).run(nowIso(), v.id);
    roi.push({ viec: v.id, lan: v.lan });
  }
  return roi;
}
/** N384 · TRONG tx khôi phục vi phạm (mục đã về lần cũ theo bản chụp): về đúng việc báo bổ sung đã rời; TVV đã báo xong việc đó trong lúc mục nằm ở Thùng rác → việc bổ sung mới. */
export function veViecBaoPh(ds: readonly RoiBoSung[] | undefined, vpId: number, khoa: number): void {
  for (const r of ds ?? []) {
    const v = db().prepare(`SELECT b.trang_thai AS tt, b.bo_ly_do AS ly, b.vi_pham_them AS them, m.id, m.student_id, m.kind, m.custom_name FROM viec_bao_ph b JOIN discipline_measures m ON m.id = b.bao_lai_cua
        WHERE b.id = ? AND m.id = ? AND m.status = 'done' AND EXISTS (SELECT 1 FROM measure_violations mv WHERE mv.measure_id = m.id AND mv.violation_id = ?)`).get(r.viec, r.lan, vpId) as any;
    if (!v) continue;
    const dong = v.tt === 'bo' && v.ly === 'system_bo_sung_rut';
    if (v.tt === 'xong') boSungBaoPh(v, [vpId], [], khoa);
    else if (v.tt === 'mo' || dong) db().prepare(`UPDATE viec_bao_ph SET vi_pham_them = ?, trang_thai = 'mo', bo_ly_do = NULL, bo_luc = NULL WHERE id = ?`)
      .run(JSON.stringify([...new Set([...(dong ? [] : viPhamThem(v.them)), vpId])].sort((a, b) => a - b)), r.viec);
  }
}

/** N282: phần Meeting chưa xong của lần xử lý → "Đã bỏ" (lịch sử ghi lý do, mở lại theo mã — `moLaiMeetingTheoLyDo`); phần đã xong giữ. */
function boMeetingXuLy(measureId: number, lyDo: LyDoHeThong, chu: string | null, boi: number | null): void {
  const ds = db().prepare(`UPDATE meeting_phan SET trang_thai = 'bo' WHERE xu_ly_id = ? AND trang_thai = 'mo' RETURNING id`).all(measureId) as { id: number }[];
  for (const r of ds) {
    ghiLan('meeting', r.id, 'he_thong_bo', lyDo, [LY_DO_HE_THONG[lyDo], chu?.slice(0, 2000)].filter(Boolean).join(' · '), boi);   // cu = mã (mở lại theo mã), moi = chữ nhật ký
  }
  if (ds.length) baoHopBo('xu_ly_id', measureId, lyDo === 'system_thu_hoi');
}
/** N282: gỡ hẳn hai phần Meeting của lần xử lý + người theo dõi / lịch sử (id dùng lại). */
function goMeetingXuLy(measureId: number): void {
  donViec('meeting', (db().prepare('DELETE FROM meeting_phan WHERE xu_ly_id = ? RETURNING id').all(measureId) as { id: number }[]).map((r) => r.id));
}
/** N282: phần Meeting đóng vì `lyDo` (lần đổi trạng thái mới nhất của phần — bỏ qua sửa Mô tả, hạn…) → mở lại; phần đã xong / đã huỷ họp từ trước giữ.
 *  Duyệt lại: hạn tính từ lúc duyệt như việc Trao đổi với PH cùng lần (hạn sửa tay đã qua → về mặc định); Hoàn tác / huỷ thu hồi: hạn giữ. */
function moLaiMeetingTheoLyDo(measureId: number, lyDo: LyDoHeThong): void {
  const duyetLai = lyDo === 'system_huy_duyet';
  const ds = db().prepare(`UPDATE meeting_phan SET trang_thai = 'mo'${duyetLai ? ', tao_luc = ?3, han_chon = CASE WHEN han_chon >= ?4 THEN han_chon END' : ''} WHERE xu_ly_id = ?1 AND trang_thai = 'bo' AND (SELECT l.cu FROM viec_giao_lan l
      WHERE l.loai = 'meeting' AND l.ref_id = meeting_phan.id AND l.truong IN ('he_thong_bo', 'he_thong_mo', 'huy_hop', 'khoi_phuc_hop') ORDER BY l.id DESC LIMIT 1) = ?2 RETURNING id`).all(measureId, lyDo, ...(duyetLai ? [nowNghiepVu(), demoToday()] : [])) as { id: number }[];
  for (const r of ds) ghiLan('meeting', r.id, 'he_thong_mo', null, null, null);
  if (ds.length) goTinHopBo('xu_ly_id', measureId);
  sauMoLaiHopViPham(ds.map((r) => r.id), { duyetLai });
}
/** N282: đã có người ghi / đổi gì ở phần Meeting của lần xử lý (lịch họp, kết quả, huỷ họp, giao, hạn, mô tả, bình luận, ảnh, việc con…) → không được gỡ hẳn. */
export function meetingDaGhi(measureId: number): boolean {
  return !!db().prepare(`SELECT 1 FROM meeting_phan mp WHERE mp.xu_ly_id = ? AND (mp.trang_thai <> 'mo' OR ${[['viec_giao_lan', 'ref_id'], ['viec_han_lan', 'viec_id'], ['viec_mo_ta', 'ref_id'],
    ['viec_ten', 'ref_id'], ['viec_han_gio', 'ref_id'], ['viec_ket_qua', 'ref_id'], ['viec_khan', 'ref_id'], ['viec_binh_luan', 'ref_id']].map(([b, c]) => `EXISTS (SELECT 1 FROM ${b} g WHERE g.loai = 'meeting' AND g.${c} = mp.id)`).join(' OR ')}
    OR EXISTS (SELECT 1 FROM tasks t WHERE t.cha_loai = 'meeting' AND t.cha_id = mp.id) OR EXISTS (SELECT 1 FROM attachments a WHERE a.owner_type = 'gv_meeting' AND a.owner_id = mp.id)) LIMIT 1`).get(measureId);
}
/**
 * N282: TRONG tx — Head huỷ quyết định duyệt lần có Meeting: chưa ai ghi gì ở cả hai phần → gỡ (như chưa duyệt); đã có người ghi (lịch họp, giao, hạn, mô tả, bình luận…)
 * → "Đã bỏ", chữ giữ nguyên, duyệt lại thì mở lại (K5 — không chặn). Có kết quả Meeting thì đã chặn ở `dao.chan`.
 */
export function dongMeetingHuyDuyet(measureId: number, boi: number): void {
  if (meetingDaGhi(measureId)) boMeetingXuLy(measureId, 'system_huy_duyet', null, boi); else goMeetingXuLy(measureId);
}

/** Đợt 13 (N367): việc "Báo lại PH" sẽ sinh nếu thu hồi có tích "Nhờ TVV báo lại PH" — cùng luật `chotLeadBaoPh` + trigger `trg_bao_ph_em_moi` (HV đang có việc cùng loại → theo người giữ việc đó). */
export function seGiaoBaoLai(studentId: number): ViecSeGiao | null {
  const s = db().prepare(`SELECT s.consultant_user_id AS tvv, ${CHI_NHANH_EM} AS cn, (SELECT json_array(o.phu_trach_id, o.nguoi_luat) FROM viec_bao_ph o
      WHERE o.student_id = s.id AND o.trang_thai = 'mo' AND ${LOAI_BP_SQL('o')} = 'vi_pham' ORDER BY o.id LIMIT 1) AS cu FROM students s WHERE s.id = ?`).get(studentId) as { tvv: number | null; cn: number | null; cu: string | null } | undefined;
  if (!s) return null;
  const [pt, luat] = s.cu ? JSON.parse(s.cu) as [number | null, number | null] : [null, null];
  const tvv = s.tvv && tvvConVai(s.tvv, s.cn) ? s.tvv : null;
  const lead = tvv || !s.cn ? null : s.cu ? (conVaiO(luat, VAI_LEAD_TVV, s.cn) ? luat : null) : chonLanLuot(nhomVaiCn('lead_consultant', s.cn))();
  const u = pt ?? tvv ?? lead ?? (s.cn ? headCua(s.cn) : null);
  if (!u) return null;
  const ten = (db().prepare('SELECT full_name FROM users WHERE id = ?').get(u) as { full_name: string }).full_name;
  return { viec: 'Báo lại PH', vai: pt && pt !== tvv ? '' : tvv ? 'TVV' : lead ? 'Lead TVV' : 'Head', nguoi: [ten], han: hanBaoPh(demoToday(), 'vi_pham') };
}

/**
 * TRONG tx: lần xử lý bị thu hồi (được duyệt) / QL từ chối / GVCN rút → việc chưa xong "Đã bỏ" kèm lý do; việc đã xong giữ. TVV một tin để biết (N503), trừ khi có việc mới
 * thay vào (Báo lại PH, đổi bậc: việc đó có tin riêng).
 * Rút xoá lần xử lý → gỡ `measure_id` (việc + lịch sử giữ, `nhan` còn tên bậc).
 */
export function dongViecTheoXuLy(measureId: number, lyDo: LyDoHeThong, chu: string | null, boi: number | null, o: { baoLai?: boolean; /** Người vừa nhận tin kết quả trả lại của chính sự kiện này: không thêm tin thứ hai. */ daBiet?: ReadonlySet<number> } = {}): void {
  /* N159: việc Báo PH bổ sung chưa xong của lần này đóng cùng lý do (đã xong thì giữ — lịch sử). */
  db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = ?, bo_ly_do_chu = ?, bo_boi = ?, bo_luc = ? WHERE bao_lai_cua = ? AND vi_pham_them IS NOT NULL AND trang_thai = 'mo'`)
    .run(lyDo, chu?.slice(0, 2000) ?? null, boi, nowIso(), measureId);
  if (lyDo === 'system_rut') goMeetingXuLy(measureId);   // rút xoá hẳn lần xử lý (phần còn lại từ lần Head huỷ quyết định) — id lần xử lý được dùng lại
  else boMeetingXuLy(measureId, lyDo, chu, boi);
  const v = db().prepare(`SELECT v.*, s.full_name, m.kind AS m_kind, ${TEN_LAN_SQL('m')} AS m_ten FROM viec_bao_ph v JOIN students s ON s.id = v.student_id
    LEFT JOIN discipline_measures m ON m.id = v.measure_id WHERE v.measure_id = ?`).get(measureId) as any;
  if (!v) return;
  v.nhan = nhanViec(v);
  const bao = (v.trang_thai === 'mo' || v.trang_thai === 'xong') && lyDo !== 'system_thay_the';
  if (v.trang_thai === 'mo') {
    db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = ?, bo_ly_do_chu = ?, bo_boi = ?, bo_luc = ? WHERE id = ? AND trang_thai = 'mo'`)
      .run(lyDo, chu?.slice(0, 2000) ?? null, boi, nowIso(), v.id);
  } else if (v.trang_thai === 'xong' && lyDo === 'system_thu_hoi' && o.baoLai) {
    /* YT-BAO-PH ([XM 1], chủ SP 11/11): PH đã nghe biện pháp nay thu hồi → việc "Báo lại PH" cho TVV (cùng loại việc, cùng hạn 5 ngày); chuông theo việc. */
    const bl = Number(db().prepare(`INSERT INTO viec_bao_ph (measure_id, bao_lai_cua, student_id, nhan, han, trang_thai, tao_luc) VALUES (NULL, ?, ?, ?, ?, 'mo', ?)`)
      .run(measureId, v.student_id, `${v.nhan} đã thu hồi`, hanBaoPh(demoToday(), 'vi_pham'), nowIso()).lastInsertRowid);
    chotLeadBaoPh([bl]);   // VAI-0 (N76b)
    /* BAOPH-0 (N72 ⑤): theo dõi mặc định Báo lại PH — GVCN lớp em (người tạo lần xử lý) + người chốt thu hồi + Head + CX (N279 ③: chỉ lần xử lý có Meeting). */
    const g = gvcnCuaEm(v.student_id, demoToday());
    themTheoDoiDong('bao_ph', bl, [g.gvcn], 'gvcn', null, g.branchId ?? null);
    themTheoDoiDong('bao_ph', bl, [boi], 'tay', boi, g.branchId ?? null);
    theoDoiVaiBaoPh({ studentIds: [v.student_id] });
  }
  if (bao && !(v.trang_thai === 'xong' && lyDo === 'system_thu_hoi' && o.baoLai)) {
    for (const uid of nguoiGiuBaoPh(v.student_id, v.nguoi_luat)) {
      if (uid !== boi && !o.daBiet?.has(uid)) notify({ nhom: 'biet', userId: uid, kind: 'discipline_de_biet', title: `${LY_DO_HE_THONG[lyDo]} · Trao đổi với PH · ${veGiBaoPh({ nhan: v.nhan, viPham: true })} · ${v.full_name} · để biết`, body: chu?.slice(0, 120) ?? null,
        entityType: 'discipline_measure', entityId: lyDo === 'system_rut' ? null : measureId, dedupKey: `bao-ph-dong:${v.id}`,
        duong: duongHoSoHocVien(v.student_id, { tab: 'y-thuc' }) });
    }
  }
  if (lyDo === 'system_rut') db().prepare('UPDATE viec_bao_ph SET measure_id = NULL WHERE id = ?').run(v.id);
}

/** TRONG tx: QL huỷ quyết định thu hồi (trong ngày) → việc hệ thống đã bỏ vì thu hồi mở lại, hạn giữ. */
export function moLaiViecTheoXuLy(measureId: number): void {
  db().prepare(`DELETE FROM notifications WHERE dedup_key IN (SELECT 'bao-ph-dong:' || id FROM viec_bao_ph WHERE measure_id = ?)`).run(measureId);
  moLaiMeetingTheoLyDo(measureId, 'system_thu_hoi');   // N282
  db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_ly_do_chu = NULL, bo_boi = NULL, bo_luc = NULL
                 WHERE measure_id = ? AND trang_thai = 'bo' AND bo_ly_do = 'system_thu_hoi'`).run(measureId);
  /* YT-BAO-PH: việc "Báo lại PH" chưa ghi lần nào → gỡ hẳn (như chưa từng có); đã ghi, hoặc có bình luận / tệp / kết quả / mô tả (Đợt 37a) → giữ lịch sử, "Đã bỏ" kèm lý do. */
  const xoa = (db().prepare(`SELECT id FROM viec_bao_ph WHERE bao_lai_cua = ? AND vi_pham_them IS NULL AND NOT EXISTS (SELECT 1 FROM viec_bao_ph_lan l WHERE l.viec_id = viec_bao_ph.id)`).all(measureId) as any[]).map((r) => r.id as number)
    .filter((id) => !coNguoiGhi(db(), [['viec_bao_ph', id]]));   // mỗi lần xử lý nhiều nhất một việc "Báo lại PH"
  donViec('bao_ph', xoa);   // GV-1: id được dùng lại — dọn người theo dõi / lịch sử của việc bị gỡ
  if (xoa.length) db().prepare(`DELETE FROM viec_bao_ph WHERE id IN (${DS_JSON})`).run(JSON.stringify(xoa));
  db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'system_huy_thu_hoi', bo_luc = ? WHERE bao_lai_cua = ? AND vi_pham_them IS NULL AND trang_thai = 'mo'`).run(nowIso(), measureId);
  /* N159: việc Báo PH bổ sung đóng vì thu hồi → mở lại theo lần xử lý. */
  db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_ly_do_chu = NULL, bo_boi = NULL, bo_luc = NULL
                 WHERE bao_lai_cua = ? AND vi_pham_them IS NOT NULL AND trang_thai = 'bo' AND bo_ly_do = 'system_thu_hoi'`).run(measureId);
}

// ---------------------------------------------------------------- BAOPH-0 (N72 ⑤): việc TVV từ nguồn Phối hợp (Trao đổi gia đình · kết quả Progress / Final)

/** Kết quả bài nào (việc Trao đổi với PH về kết quả Test): tên riêng của bài ở lớp của lượt, không đặt thì Progress / Final. MỘT nguồn cho tên việc, tuyến. */
export const nhanKetQuaBai = (lop: number | null, aKind: string | null, so: number | null): string => `Kết quả ${tenBaiLop(lop, aKind, so) ?? (aKind === 'checkpoint' ? nhanDotNgan(aKind, so) : aKind === 'final' ? 'Final' : 'Progress')}`;
/** Tên việc TVV theo nguồn (dòng đọc ở `dongBoViecTvvLuot`). */
const nhanViecTvvNguon = (r: any): string =>
  r.kind === 'bao_ph_tvv' ? nhanKetQuaBai(r.a_lop, r.a_kind, r.a_so) : r.kind === 'talk_family' ? 'Phối hợp SOS' : tenViec(r.kind, r.pb_moc ?? null);   // N126 ⑰: nhãn = nguồn (tên việc luôn "Trao đổi với PH")

/**
 * TRONG tx — đồng bộ dòng nguồn (`VIEC_TVV_BAO_PH`) của các lượt với việc TVV (`viec_bao_ph.phoi_hop_id`), MỘT câu đọc; chạy lặp không đổi gì:
 *  · nguồn Cần xử lý, chưa có việc → sinh việc (hạn N2 từ hôm nay) + theo dõi mặc định: Head (+ CX khi có Meeting, N279 ③) (`theoDoiVaiBaoPh`) + người tạo (GVCN lớp em; `nguoiTao` — người chốt Final);
 *  · nguồn Cần xử lý, việc đã đóng vì nguồn gỡ → mở lại, hạn mới · nguồn do HỆ THỐNG bỏ (điểm sửa, mức SOS đổi) → việc còn mở "Đã bỏ" lý do hệ thống.
 * Nguồn người dùng bỏ / xong / Lưu trữ: việc đã theo cùng lúc (`nguonTheoViecTvv`, `dongViecLuuTru`) — không đụng.
 */
/** Lý do đóng việc TVV vì nguồn bị HỆ THỐNG gỡ (điểm sửa / mức SOS · huỷ lượt · Lộ trình mới / chốt Cuối khoá) — nguồn hồi thì việc mở lại. */
const NGUON_GO = new Set(['system_nguon_go', 'system_luot_huy', 'system_ket_thuc_lo_trinh', 'system_sau_thi', 'system_cho_buoc_dau', 'system_roi_lop', 'system_thay_mt', 'system_ve_tam']);   // N215: em rời lớp của bài
/** N46: việc TVV của các lộ trình vừa có / gỡ KQ thi thật — đóng / mở lại theo `dongBoViecTvvLuot`. TRONG tx; hai câu. */
export function dongBoViecTvvLoTrinh(cycleIds: readonly number[]): void {
  if (!cycleIds.length) return;
  dongBoViecTvvLuot((db().prepare(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
      WHERE a.cycle_id IN (SELECT value FROM json_each(?)) AND x.kind IN (SELECT value FROM json_each(?))`).all(JSON.stringify(cycleIds), JSON.stringify(VIEC_TVV_BAO_PH)) as any[]).map((r) => r.id as number));
}
/** N91 (chủ SP 30/11, sửa N78 cho Phối hợp SOS): việc TVV Trao đổi gia đình sinh NGAY khi lên SOS — không chờ GVCN xác nhận việc của lượt. */
export function dongBoViecTvvLuot(attemptIds: readonly number[], nguoiTao: number | null = null, o: { /** migrate BAOPH-0 tự gộp + ghi nhật ký (bước ②) */ khongGopMeeting?: boolean } = {}): number[] {
  if (!attemptIds.length) return [];
  const rows = db().prepare(
    `SELECT x.id, x.student_id, x.kind, x.pb_moc, x.status, x.remove_reason_code AS ly_do, a.kind AS a_kind, a.status AS a_tt, a.class_id AS a_lop, a.attempt_no AS a_so, v.id AS viec, v.trang_thai, v.bo_ly_do, v.lenh_chuyen_id AS lenh,
            (a.status = 'cancelled' OR ${LUOT_SAU_THI_SQL('a')}) AS ngoai,   -- N46 (rà #2233 P1-4): lượt huỷ / lộ trình đã thi thật không sinh việc
            (SELECT COUNT(*) FROM viec_bao_ph_lan l WHERE l.viec_id = v.id) AS so_lan
       FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id LEFT JOIN viec_bao_ph v ON v.phoi_hop_id = x.id
      WHERE x.attempt_id IN (SELECT value FROM json_each(?1)) AND x.kind IN (SELECT value FROM json_each(?2))`,
  ).all(JSON.stringify(attemptIds), JSON.stringify(VIEC_TVV_BAO_PH)) as any[];
  const homNay = demoToday(), luc = nowIso();
  const moi: { id: number; sid: number }[] = [];
  const chotLead: number[] = [];
  const gopMeeting: number[] = [];   // nguồn Trao đổi gia đình vừa có việc mở (C8)
  /* LPB-0 (rà PTA #2266 P1-4): dòng gộp Kết quả Final + Chuyển lớp mà nguồn Final bị HỆ THỐNG gỡ (huỷ lượt / sau thi thật / gỡ theo điểm) → tách phần Final, việc
     Chuyển lớp còn nguyên (không đóng cả dòng). Nguồn hồi → `gopFinalVaoChuyenLop` nhập lại. */
  const tachFinal = (viec: number) => db().prepare(`UPDATE viec_bao_ph SET phoi_hop_id = NULL, nhan = ? WHERE id = ? AND trang_thai = 'mo'`).run(NHAN_CHUYEN_LOP, viec);
  for (const r of rows) {
    if (r.ngoai && r.lenh && r.trang_thai === 'mo') { tachFinal(r.viec); continue; }
    if (r.ngoai) {
      /* N46 (rà #2233 vòng 2 P1-A): lộ trình đã có KQ thi thật / lượt huỷ → việc còn mở ĐÓNG ở gốc (Việc được giao, KPI đọc DB) — KQ thi thật gỡ thì mở lại (nhánh dưới). */
      if (r.trang_thai === 'mo') db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = ?, bo_boi = NULL, bo_luc = ? WHERE id = ? AND trang_thai = 'mo'`)
        .run(r.a_tt === 'cancelled' ? 'system_luot_huy' : 'system_sau_thi', luc, r.viec);
      continue;
    }
    if (r.status === 'pending' && !r.viec && r.kind === 'bao_ph_tvv' && r.a_kind === 'final') {
      /* LPB-0 (N73 ①, gộp hai chiều): em đang có việc Trao đổi với PH · Chuyển lớp còn mở → nhập Kết quả Final vào việc đó (một lần báo PH, hạn muộn hơn). */
      const gop = gopFinalVaoChuyenLop(r.id, r.student_id, nhanViecTvvNguon(r), homNay);
      if (gop) { moi.push({ id: gop, sid: r.student_id }); continue; }
    }
    /* N273 c4 (thay N206 Q7): Kết quả Progress sinh ngay, không chờ Báo cáo PH của HV. */
    if (r.status === 'pending' && !r.viec) {
      const k = db().prepare(`INSERT INTO viec_bao_ph (measure_id, phoi_hop_id, student_id, nhan, han, trang_thai, tao_luc) VALUES (NULL, ?, ?, ?, ?, 'mo', ?)`)
        .run(r.id, r.student_id, nhanViecTvvNguon(r), hanBaoPh(homNay, r.kind === 'talk_family' ? 'sos' : 'test'), luc);
      moi.push({ id: Number(k.lastInsertRowid), sid: r.student_id });
      chotLead.push(Number(k.lastInsertRowid));   // VAI-0 (N76b) — chốt theo lô sau vòng lặp (RA-2711: trước một câu mỗi việc)
      if (r.kind === 'talk_family') gopMeeting.push(r.id);
    } else if (r.status === 'pending' && r.trang_thai === 'bo' && NGUON_GO.has(r.bo_ly_do)) {   // rà #2233 P1-1 / P1-2: cả huỷ lượt, kết thúc lộ trình
      db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_ly_do_chu = NULL, bo_boi = NULL, bo_luc = NULL, han = ?, han_chon = NULL WHERE id = ?`).run(hanBaoPh(homNay, r.kind === 'talk_family' ? 'sos' : 'test'), r.viec);
      if (r.kind === 'talk_family') gopMeeting.push(r.id);
    } else if (r.status === 'removed' && r.trang_thai === 'mo' && !KHONG_THEO_PHOI_HOP.has(r.ly_do) && !laLyDoNguoiDung(r.ly_do) && r.lenh) {
      tachFinal(r.viec);
    } else if (r.status === 'removed' && r.trang_thai === 'mo' && !KHONG_THEO_PHOI_HOP.has(r.ly_do) && !laLyDoNguoiDung(r.ly_do)) {
      db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = ?, bo_boi = NULL, bo_luc = ? WHERE id = ? AND trang_thai = 'mo'`)
        .run(NGUON_GO.has(r.ly_do) ? r.ly_do : 'system_nguon_go', luc, r.viec);
    }
  }
  /* C8 + N78 (rà #2295 P1) + LOI-4 (chủ SP 28/11): Trao đổi gia đình vừa có việc TVV mở (sinh SAU / mở lại) → Trao đổi với PH sau Meeting TVV còn mở của cùng lượt gộp vào — MỘT việc
     báo PH, kể cả khi TVV đã ghi "chưa liên hệ được" ở việc Meeting (lần ghi giữ ở việc đã gộp). Một câu cho cả lô. */
  if (gopMeeting.length && !o.khongGopMeeting) db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'system_gop_trao_doi', bo_boi = NULL, bo_luc = ?1 WHERE trang_thai = 'mo'
      AND phoi_hop_id IN (SELECT m.id FROM sos_coordination_actions m WHERE m.kind IN ('cx_meeting_student', 'cx_meeting_family')
        AND m.attempt_id IN (SELECT attempt_id FROM sos_coordination_actions WHERE id IN (SELECT value FROM json_each(?2))))`).run(luc, JSON.stringify(gopMeeting));
  chotLeadBaoPh(chotLead);
  if (moi.length) {
    /* Rà #2233 P2-3: theo dõi theo LÔ — GVCN hiệu lực lớp em đang học (nguồn `gvcn`) · người tạo (còn hoạt động ở chi nhánh em) · Head (+ CX khi có Meeting) — ba câu cho cả lô. */
    const ids = JSON.stringify(moi.map((m) => m.id));
    db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc)
        SELECT 'bao_ph', v.id, g.uid, 'gvcn', NULL, ?2 FROM viec_bao_ph v JOIN (SELECT v2.id AS vid, (SELECT ta.user_id FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id
            AND ta.is_core = 1 AND ta.status = 'active' AND ta.effective_from <= ?3 AND (ta.effective_to IS NULL OR ta.effective_to >= ?3)
          WHERE e.student_id = v2.student_id AND e.status = 'active' ORDER BY e.id DESC, ta.id LIMIT 1) AS uid FROM viec_bao_ph v2 WHERE v2.id IN (SELECT value FROM json_each(?1))) g ON g.vid = v.id
        WHERE g.uid IS NOT NULL AND ${HOAT_DONG_O('g.uid', CN_EM('v.student_id'))} ON CONFLICT(loai, ref_id, user_id) DO NOTHING`).run(ids, luc, homNay);   // rà vòng 2 P2 (4): như themTheoDoiDong
    if (nguoiTao) db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) SELECT 'bao_ph', v.id, ?2, 'tay', ?2, ?3 FROM viec_bao_ph v
        WHERE v.id IN (SELECT value FROM json_each(?1)) AND ${HOAT_DONG_O('?2', CN_EM('v.student_id'))}
        ON CONFLICT(loai, ref_id, user_id) DO NOTHING`).run(ids, nguoiTao, luc);
    theoDoiVaiBaoPh({ studentIds: [...new Set(moi.map((m) => m.sid))] });
  }
  return moi.map((m) => m.id);
}

/**
 * TRONG tx: việc TVV của nguồn (`VIEC_TVV_BAO_PH`) đổi trạng thái → dòng nguồn theo — lượt Phối hợp xong / chưa xong, hồ sơ, Xét lại lộ trình đọc NGÀY · NGƯỜI BÁO
 * (TVV thật) · nội dung như trước. Đã báo PH → xong (+ bản chụp 4 nội dung Trao đổi với PH về kết quả Test) · còn mở → Cần xử lý · người dùng bỏ → bỏ cùng lý do.
 */
export function nguonTheoViecTvv(p: Principal, x: { phoi_hop_id: number | null; ph_kind?: string | null }, sau: 'mo' | 'xong' | 'bo', o: { ngay?: string; ghiChu?: string; lyDo?: string; lyDoChu?: string | null } = {}): void {
  if (x.phoi_hop_id == null || !laViecTvvBaoPh(x.ph_kind ?? '')) return;
  const luc = nowIso();
  if (sau === 'xong') {
    const chup = x.ph_kind === 'bao_ph_tvv' ? banChupBaoPh(p, x.phoi_hop_id, o.ngay!) : null;
    db().prepare(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ?, performed_by = ?, performer_name = NULL, note = ?, noi_dung_luc_bao = ?,
        remove_reason_code = NULL, remove_reason_text = NULL, removed_by = NULL, removed_at = NULL, updated_at = ? WHERE id = ?`)
      .run(o.ngay, p.userId, o.ghiChu ?? null, chup ? JSON.stringify(chup) : null, luc, x.phoi_hop_id);
  } else if (sau === 'mo') {
    db().prepare(`UPDATE sos_coordination_actions SET status = 'pending', performed_on = NULL, performed_by = NULL, performer_name = NULL, noi_dung_luc_bao = NULL,
        remove_reason_code = NULL, remove_reason_text = NULL, removed_by = NULL, removed_at = NULL, updated_at = ? WHERE id = ? AND status != 'pending'`).run(luc, x.phoi_hop_id);
  } else {
    db().prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = ?, remove_reason_text = ?, removed_by = ?, removed_at = ?, updated_at = ? WHERE id = ?`)
      .run(o.lyDo, o.lyDoChu ?? null, p.userId, luc, luc, x.phoi_hop_id);
  }
}

/** Dữ liệu mẫu / phép kiểm: việc TVV của một nguồn báo xong — người ghi = TVV của em, không có → Head (người giữ theo luật). */
export function baoXongNguonTvv(actionId: number, ngay: string, ghiChu: string): void {
  const doc = () => db().prepare('SELECT id, student_id, nguoi_luat FROM viec_bao_ph WHERE phoi_hop_id = ?').get(actionId) as { id: number; student_id: number; nguoi_luat: number | null } | undefined;
  const v = doc();
  if (!v) throw notFound('Nguồn này chưa có việc TVV.');
  ghiKetQuaBaoPh(loadPrincipal(nguoiGiuBaoPh(v.student_id, v.nguoi_luat)[0]), { viecIds: [v.id], ketQua: 'da_bao', ngay, ghiChu });
}

// ---------------------------------------------------------------- quyền + đọc

/** N126 ⑰: "trao đổi về gì" của một việc (dòng `loadViec`) — panel, chuông / theo dõi cùng hàm với dòng Công việc (`veGiBaoPh`). */
const veCua = (v: any): string => veGiBaoPh({ phKind: v.ph_kind, phLuot: v.ph_luot, nhan: v.nhan, meeting: v.phoi_hop_id != null && laMeetingCx(v.ph_kind), viPham: v.measure_id != null || v.bao_lai_cua != null });

/** N278 ③: mô tả GVCN sửa ở việc chính Xử lý vi phạm, chỉ khi lần `m` là lần mới nhất và việc chính đã khép (`moTaTuLan`). Câu con theo `m`. */
export const MO_TA_TAY_SQL = `(SELECT mt.noi_dung FROM viec_mo_ta mt LEFT JOIN viec_xu_ly x ON x.id = mt.ref_id
      WHERE COALESCE(x.trang_thai, 'xong') != 'mo' AND mt.loai = 'xu_ly' AND mt.ref_id = m.student_id AND NOT EXISTS (SELECT 1 FROM discipline_measures n WHERE n.student_id = m.student_id AND n.id > m.id
        AND n.status IN ('done', 'cho_duyet', 'da_duyet')) AND NOT EXISTS (SELECT 1 FROM violations w WHERE w.student_id = m.student_id
        AND COALESCE(w.khong_xu_ly_luc, w.ghi_nhan_luc) > m.created_at AND w.created_at <= mt.sua_luc))`;   // PR-C: chữ gõ ở đợt SAU (khép không sinh lần xử lý) không phải chữ của lần này
/** Đợt 42e: việc báo PH của câu TVV hỏi nói theo CÂU TRẢ LỜI của GVCN; chiều GV gửi (hoặc câu trả lời đã Hoàn tác mà việc còn giữ) → NULL, đọc chữ gửi. */
export const TRA_LOI_TH_SQL = (th: string) => `CASE WHEN ${th}.chieu = 'tvv_gvcn' THEN ${th}.tra_loi END`;
/** Cột của panel Trao đổi với PH (`loadViec`). */
/** "Báo lại · Huỷ": lớp và tuần PH nghe cuối (`lớp|tuần`), không phải lớp của quyết định vừa huỷ. */
const PH_NGHE_SQL = `CASE WHEN v.lenh_mau = 'huy' THEN (SELECT o.lenh_mau FROM viec_bao_ph o WHERE o.student_id = v.student_id AND o.lenh_chuyen_id IS NOT NULL AND o.trang_thai = 'xong' AND o.lenh_mau != 'huy' AND (v.trang_thai != 'xong' OR o.id < v.id)
    ORDER BY (SELECT MAX(n.id) FROM viec_bao_ph_lan n WHERE n.viec_id = o.id AND n.ket_qua = 'da_bao') DESC, o.id DESC LIMIT 1) END`;
const CAU_VIEC = `SELECT v.*, ${SUA_GVCN_COT}, ${MO_TA_TAY_SQL} AS m_tay, s.full_name, s.student_code, s.consultant_user_id, s.parent_name, s.parent_relation, s.parent_phone, m.status AS xu_ly_status, ${CHI_NHANH_EM} AS em_branch,
            m.kind AS m_kind, m.custom_name AS m_custom, ${TEN_LAN_SQL('m')} AS m_ten, m.note AS m_note, m.created_at AS m_luc, (SELECT group_concat(violation_id) FROM (SELECT violation_id FROM measure_violations WHERE measure_id = m.id ORDER BY violation_id)) AS m_cap_nhat, m.performed_on AS m_ngay, mu.full_name AS m_nguoi, mc.code AS m_lop,
            ph.note AS ph_note, ph.performed_on AS ph_ngay, COALESCE(ph.performer_name, pu.full_name) AS ph_nguoi, ph.kind AS ph_kind, ph.pb_moc AS ph_pb, ph.preset AS ph_preset, ph.attempt_id AS ph_luot_id, (SELECT pa.attempt_no FROM assessment_attempts pa WHERE pa.id = ph.attempt_id) AS ph_luot,
            (SELECT pc.code FROM assessment_attempts pa JOIN classes pc ON pc.id = pa.class_id WHERE pa.id = ph.attempt_id) AS ph_lop,
            ${CAU_PH_SQL('v')} AS cau, COALESCE(${TRA_LOI_TH_SQL('th')}, th.noi_dung) AS th_nd, CASE WHEN ${TRA_LOI_TH_SQL('th')} IS NULL THEN th.tao_luc ELSE th.tra_loi_luc END AS th_luc, th.nguoi_gui AS th_gui, (th.trang_thai = 'rut' AND th.rut_boi IS NOT NULL) AS th_rut, thu.full_name AS th_nguoi, tc.code AS th_lop,
            ${KHONG_TVV_SQL('s')} AS khong_tvv, lc.id AS lc_id, lc.lop_nguon_id AS lc_nguon_id, lcn.code AS lc_nguon, lcd.id AS lc_dich_id, lcd.code AS lc_dich, COALESCE(substr(${PH_NGHE_SQL}, instr(${PH_NGHE_SQL}, '|') + 1), lc.tuan_bat_dau) AS lc_tuan, lc.huong AS lc_huong, lc.ly_do AS lc_ly_do,
            lc.trang_thai AS lc_tt, lcu.full_name AS lc_nguoi, lc.ngay_ra_lenh AS lc_ngay,
            (SELECT MIN(y.id) FROM lenh_chuyen_lop y WHERE y.lop_nguon_id = lc.lop_nguon_id AND y.ngay_ra_lenh = lc.ngay_ra_lenh) AS lc_neo,   -- rà A3 (6): khoá tuyến khung, cùng câu
            (SELECT gu.full_name FROM teacher_assignments ta JOIN users gu ON gu.id = ta.user_id WHERE ta.class_id = lcd.id AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id LIMIT 1) AS lc_gvcn,
            COALESCE(m.cycle_id, (SELECT nv.cycle_id FROM violations nv WHERE nv.id = v.nhac_nho_id)) AS cycle_id, CASE WHEN v.nhac_nho_id IS NULL THEN ${LT_KHAC} ELSE (SELECT ${LT_KHAC} FROM violations m WHERE m.id = v.nhac_nho_id) END AS lt_khac   -- N304: laLanLoTrinhCu
       FROM viec_bao_ph v JOIN students s ON s.id = v.student_id LEFT JOIN discipline_measures m ON m.id = COALESCE(v.measure_id, v.bao_lai_cua)
       LEFT JOIN lenh_chuyen_lop lc ON lc.id = ${LENH_BAO_PH_SQL('v')} LEFT JOIN classes lcn ON lcn.id = lc.lop_nguon_id LEFT JOIN classes lcd ON lcd.id = COALESCE(CAST(${PH_NGHE_SQL} AS INTEGER), lc.lop_dich_id) LEFT JOIN users lcu ON lcu.id = lc.nguoi_ra_lenh
       LEFT JOIN users mu ON mu.id = m.created_by LEFT JOIN classes mc ON mc.id = m.class_id
       LEFT JOIN sos_coordination_actions ph ON ph.id = v.phoi_hop_id LEFT JOIN users pu ON pu.id = ph.performed_by
       LEFT JOIN tinh_hinh_hoc_tap th ON th.id = v.tinh_hinh_id LEFT JOIN users thu ON thu.id = CASE WHEN ${TRA_LOI_TH_SQL('th')} IS NULL THEN th.nguoi_gui ELSE th.tra_loi_boi END LEFT JOIN classes tc ON tc.id = th.class_id`;
/** Dòng việc — nhớ theo request GET (đọc trước rồi dựng panel: một câu). */
const viecNho = (id: number): any => nho(`bao-ph:${id}`, () => (db().prepare(`${CAU_VIEC} WHERE v.id = ?`).get(id) as any) ?? null);
function loadViec(id: number): any {
  const v = viecNho(id);
  if (!v) throw notFound('Không tìm thấy việc Trao đổi với PH.');
  return { ...v, nhan: nhanViec(v) };
}

/**
 * Ghi được = TVV của em · TVV cùng chi nhánh làm thay (chủ SP 22/10 — như Chọn bước tiếp, `coQuyenBuocTiep`; lịch sử ghi người làm) · QL / Quản trị trong
 * phạm vi em. CX, GV, GVCN: không. Người GIỮ việc (việc của tôi, chuông) vẫn chỉ một: TVV của em / QL khi em chưa có TVV.
 */
export const coTheGhi = (p: Principal, v: { consultant_user_id: number | null; student_id: number; em_branch?: number | null; phoi_hop_id?: number | null; phu_trach_id?: number | null }): boolean =>
  /* GV-1 (N58): người được giao làm được đúng việc này dù vai thường không có quyền. */
  (v.phu_trach_id != null && v.phu_trach_id === p.userId && conLam(p.userId))
  /* BAOPH-0 (N72 ⑤): mọi nguồn (kể cả Meeting CX) em chưa có TVV → Head — GVCN thôi báo (bỏ nhánh PHOI-HOP-V2 "GVCN báo"). */
  || laTvvCuaEm(p, v) || coQuyenBuocTiep(p, v.student_id) || can(p, PERMISSIONS.REQUEST_APPROVE, { studentId: v.student_id });
/**
 * Đợt 36c (viec-sot C2): việc báo PH của HV không có TVV còn vai đang do HEAD giữ theo luật → Head chỉ gán TVV, không mời báo PH ở panel / lô / bảng Phối hợp (việc sang TVV mới, hạn giữ).
 * Lead TVV giữ hay Head đã giao tay thì người đó báo như thường. Chỉ đổi lời mời: quyền ghi (`coTheGhi`) giữ nguyên.
 */
export const headGanTvv = (r: { khong_tvv: number; phu_trach_id: number | null; nguoi_luat: number | null; em_branch: number | null; trang_thai: string }): boolean =>
  r.trang_thai === 'mo' && r.phu_trach_id == null && !!r.khong_tvv && !conVaiO(r.nguoi_luat, VAI_LEAD_TVV, r.em_branch);
/** Người xem chỉ được mời gán: phía Head / Quản trị. TVV cùng chi nhánh làm thay (chủ SP 22/10) vẫn ghi Kết quả; GVCN chỉ xem như trước. */
export const chiGanTvv = (p: Principal, r: Parameters<typeof headGanTvv>[0] & { student_id: number }): boolean => headGanTvv(r) && can(p, PERMISSIONS.REQUEST_APPROVE, { studentId: r.student_id });
/** Panel một việc: người xem gán được TVV tại chỗ (HV không có TVV còn vai, việc mở, chưa giao tay, sửa được thông tin HV). GVCN sửa được thông tin HV nhưng chỉ xem việc này → không ô gán. */
const ganDuocTvv = (p: Principal, v: any): boolean => v.trang_thai === 'mo' && v.phu_trach_id == null && !!v.khong_tvv && coTheGhi(p, v)
  && (can(p, PERMISSIONS.STUDENT_EDIT, { studentId: v.student_id }) || can(p, PERMISSIONS.STUDENT_EDIT_INFO, { studentId: v.student_id }));
/** Chi nhánh chưa có TVV nào để gán → không khoá Head vào ô trống: vẫn ghi Kết quả như trước. */
const ganTvvView = (p: Principal, v: any): ViecBaoPhView['ganTvv'] => {
  const ds = dsTvv(v.student_id, v.em_branch);
  return { ds, lyDo: khongTvvCua(v.consultant_user_id), headGiu: ds.length > 0 && chiGanTvv(p, v) };
};
/** HAN-BAO-PH (chủ SP 03/11, 17.1): sửa hạn = người ghi được + GVCN lớp em đang học / QL (`discipline.manage`). Tách quyền ghi — GVCN sửa hạn, không ghi kết quả. */
export const coTheSuaHan = (p: Principal, v: { consultant_user_id: number | null; student_id: number; em_branch?: number | null; phoi_hop_id?: number | null; phu_trach_id?: number | null; giao_boi?: number | null }): boolean =>
  coTheGhi(p, v) || canManageDiscipline(p, v.student_id) || laNguoiGiao(p, v);   // GV-1: + người giao (AU-2111 P0-01: còn hoạt động + còn vai)
/** Đọc panel CHỈ XEM (ngoài người ghi được): xem được HV (BPXL không tính) · người theo dõi đúng việc — `xemViecBaoPh` và lô (`/y-thuc/bao-ph-lo`) cùng một luật. */
export const chiXemBaoPh = (p: Principal, v: { student_id: number; em_branch?: number | null }, id: number): boolean =>
  can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { studentId: v.student_id }) || (laNguoiTheoDoi('bao_ph', id, p.userId, v.em_branch ?? null) && !kinVeCon(p, 'bao_ph', id));
function requireGhi(p: Principal, v: any): void {
  if (!coTheGhi(p, v)) throw forbidden('Chỉ TVV hoặc Head chi nhánh của HV ghi được kết quả báo phụ huynh.');
}
/** Đọc việc + kiểm quyền ghi (Đề nghị bỏ của TVV — `deNghiBo.ts`). */
export function viecBaoPhDeGhi(p: Principal, id: number): any { const x = loadViec(id); requireGhi(p, x); return x; }
/** N237 ④ (chủ SP 17/12): Trao đổi với PH nguồn Phối hợp SOS hệ thống sinh — người không duyệt được (TVV…) không bỏ thẳng, gửi Đề nghị bỏ (N179 ①, Head duyệt). */
export const phaiDeNghiBo = (p: Principal, x: any): boolean =>
  x.phoi_hop_id != null && x.ph_kind === 'talk_family' && !!x.ph_preset && !can(p, PERMISSIONS.REQUEST_APPROVE, { studentId: x.student_id });
/** Lần xử lý còn hiệu lực (không thu hồi / từ chối / rút). */
export const xuLyCon = (v: any): 'con' | 'thu_hoi' | 'tu_choi' | 'rut' | 'huy' | 'thay_the' =>
  v.xu_ly_status === 'thay_the' && v.bao_lai_cua == null && v.phoi_hop_id == null && v.tinh_hinh_id == null && v.lenh_chuyen_id == null ? 'thay_the'   // N159 x4 (PTA rà #2783 P3): việc của lần cũ đã đổi bậc
  : v.vi_pham_them != null ? (v.xu_ly_status === 'thu_hoi' ? 'thu_hoi' : v.xu_ly_status === 'huy' ? 'huy' : 'con') : v.bao_lai_cua != null || v.phoi_hop_id != null || v.tinh_hinh_id != null || v.lenh_chuyen_id != null || v.nhac_nho_id != null ? 'con' : v.measure_id == null ? 'rut' : v.xu_ly_status === 'thu_hoi' ? 'thu_hoi'
    : v.xu_ly_status === 'tu_choi' ? 'tu_choi' : v.xu_ly_status === 'huy' ? 'huy' : 'con';

/** N295 ⑱ (PR-C): GV / máy đã RÚT nội dung của việc → "Đã rút", không báo được nữa. Việc do NGƯỜI bỏ vẫn ghi lại được (RKC-3a). */
/** N301: nhắc nhở được máy đưa ra khỏi việc (không phải người bỏ; gồm HV vào Lưu trữ) — PH chưa được báo, về lại thì vào việc tiếp. */
export const LY_DO_NHAC_ROI_SQL = `'system_nhac_roi', 'system_nhac_lo_trinh', 'system_luu_tru'`;
const LY_DO_DA_RUT: ReadonlySet<string> = new Set(['system_bo_sung_rut', 'system_huy', 'system_rut', 'system_rut_tinh_hinh', 'system_nhac_roi', 'system_nhac_lo_trinh'] satisfies LyDoHeThong[]);
/** Đợt 71k (K9-L05): TVV bỏ việc trước, GV rút tin sau thì lý do bỏ vẫn là của TVV: xét thêm tin gốc (`th_rut`). GV hoàn tác rút thì hết. */
export const daRutBaoPh = (v: { trang_thai?: string; bo_ly_do?: string | null; th_rut?: number | null }): boolean => v.trang_thai === 'bo' && (LY_DO_DA_RUT.has(v.bo_ly_do ?? '') || !!v.th_rut);
export type ViecBaoPhView = {
  id: number; measureId: number | null; /** N301: nhắc nhở (id vi phạm) — việc không từ lần xử lý. */ nhacNhoId: number | null; studentId: number; ten: string; nhan: string; tieuDe: string; /** N126 ⑰: trao đổi về gì (`veGiBaoPh`). */ ve: string;
  /** PR-C (N293): kết quả Test — bảng điểm + nhận xét GV (trước ở GET `/y-thuc/bao-ph-lo`, panel lẻ nay không gọi đường đó). */ bangDiem: MoTaBaoPh | null;
  /** PHOI-HOP-V2: việc sau Meeting CX/GĐCN (id hành động phối hợp); null = Trao đổi với PH về ý thức. */
  phoiHopId: number | null;
  /** TUYEN-2: việc TVV báo PH sinh thẳng từ nguồn (Trao đổi gia đình · kết quả Progress / Final — `laViecTvvBaoPh`), KHÔNG phải Trao đổi với PH sau Meeting — panel không vẽ hai phần Meeting. */
  nguonTvv: boolean;
  /** N159: việc "Báo PH bổ sung" — `boiCanh.viPham` chỉ là vi phạm thêm; `daBaoTruoc` = vi phạm của lần đã báo PH (gập) + ngày báo gần nhất. */
  boSung: boolean; daBaoTruoc: { ngay: string | null; viPham: ViPhamXuLy[] } | null;
  /** N159 (x9): mốc sửa gần nhất của lần xử lý (null = việc không theo lần xử lý) — gửi lại khi ghi; GVCN vừa sửa lần → 409 "Lần xử lý vừa được sửa — mở lại". */
  xuLyLuc: string | null;
  /** TINH-HINH: việc "Trao đổi với PH · Tình hình học tập" (id `tinh_hinh_hoc_tap`, GV gửi). */
  tinhHinhId: number | null;
  han: string; gio: string | null; quaHan: boolean; trangThai: 'mo' | 'xong' | 'bo'; nhanTrangThai: string;
  /** HAN-BAO-PH: hạn mặc định (lưu + 4, Quay lại học) · hạn người dùng chọn (null = mặc định) · sửa được không · mỗi lần đổi hạn. `han` = hạn hiệu lực. */
  hanMacDinh: string; hanChon: string | null; coTheSuaHan: boolean; lichSuHan: LanDoiHan[];
  /** Q-D1 ①: việc đã xong mà lần xử lý không còn → nhãn ("Xử lý đã thu hồi"…). */
  xuLy: 'con' | 'thu_hoi' | 'tu_choi' | 'rut' | 'huy' | 'thay_the'; nhanXuLy: string | null;
  bo: { lyDo: string; nhan: string | null; chu: string | null; luc: string } | null;
  lan: { ketQua: KetQuaBaoPh; nhan: string; ngay: string; ghiChu: string | null; nguoi: string | null; luc: string }[];
  lienHe: { ten: string | null; quanHe: string | null; sdt: string | null };
  coTheGhi: boolean;
  /** Đợt 36c: HV không có TVV còn vai, người xem gán được → ô chọn TVV; `headGiu` (`chiGanTvv`, có TVV để gán): panel không mời báo PH. */
  ganTvv: { ds: ReturnType<typeof dsTvv>; lyDo: 'chua_co' | 'da_nghi'; headGiu: boolean } | null;
  /** Q-RL2c: việc NGƯỜI DÙNG đã bỏ, người xem có quyền bỏ, lần xử lý còn, chưa ai đổi tiếp → nút "Khôi phục". */
  khoiPhucDuoc: boolean;
  /** UI-CV-TVV (mockup `tvv.html` khối bối cảnh): lần xử lý GVCN đã lưu — người lưu · giờ lưu · lớp · nội dung (vi phạm + ghi chú GVCN). */
  /** G3-13: `ngayLam` = ngày THỰC HIỆN xử lý (ngày nghiệp vụ) — ô ② ghi ngày này, không giờ máy lưu. */
  boiCanh: { nguoiLuu: string | null; luuLuc: string | null; ngayLam?: string | null; lop: string | null; noiDung: string | null;
    /** UI-1 (mockup U10 K5): vi phạm của lần xử lý, mỗi dòng một (ngày · tên) + ghi chú GVCN riêng — panel tách trường. */
    viPham: ViPhamXuLy[]; ghiChu: string | null;
    /** VI-PHAM-MO: lần xử lý nguồn của `ghiChu` (nút Dịch) — null khi ghi chú là của Meeting / tình hình. */
    xuLyId?: number | null };
  /** T22: GVCN đang xin thu hồi lần xử lý (thẻ chờ QL) — TVV chỉ cần biết, lịch sử báo PH giữ. */
  thuHoiCho: { lyDo: string | null } | null;
  /** N237 ④: Bỏ phải qua "Đề nghị bỏ…" (gửi `/phoi-hop-sos/{phoiHopId}/de-nghi-bo`) · đề nghị đang chờ Head (việc tạm dừng, N179 ①). */
  boPhaiDeNghi: boolean; deNghiBo: DeNghiBo | null;
  /** P1 G3-2: lần xử lý còn CHỜ QL duyệt (đề xuất WL 3, Meeting…) — ô ② "Chờ QL duyệt", hạn QL trả lời; null = đã chốt. Việc vẫn sinh ngay (N1). */
  choQlDuyet: { han: string | null } | null;
  /** TL-1 (N61): "Chờ GV sửa" (hạn tạm dừng) · yêu cầu trả lại đang mở của vi phạm / lần xử lý này · người xem trả lại được (việc còn mở). */
  choGvSua: boolean; traLai: ReturnType<typeof traLaiDangMo>; coTheTraLai: boolean;
  /** PR-39: tên người nhận THEO LUẬT khi trả lại cả lần (`nguoiNhanTraLai`: GVCN hiện tại → Head) — hộp Trả lại ghi tên này, không phải người lưu. */
  nhanTraLai: string | null;
  /** LPB-0 (N73 ①): nội dung MÁY điền của nguồn chuyển lớp — đọc thẳng từ lệnh (lệnh sửa thì đổi theo). `loai`: chuyển lớp · báo lại (lệnh đã đổi) · báo lại lệnh huỷ.
      Gộp với Kết quả Final: `boiCanh` là Kết quả Final, khối này thêm bên dưới. */
  chuyenLop: { lenhId: number; loai: 'moi' | 'bao_lai' | 'huy'; lopCu: { id: number; code: string } | null; lopMoi: { id: number; code: string } | null; tuan: string | null; maTuan: string | null;
    gvcnMoi: string | null; huong: string | null; lyDo: string | null; nguoiRaLenh: string | null; ngayRaLenh: string | null; lenhDaHuy: boolean; neo: number } | null;
};

/** Vi phạm của lần xử lý (ngày tăng dần) — `noiDung` một câu ("Không làm bài tập về nhà (09/09, 10/09)") + danh sách cho panel tách trường. */
/** NHẸ HƠN PR-2b: `nhom` = mã nhóm vi phạm (`violations.category`, đã đọc cùng câu) — panel Trao đổi với PH mở dòng hiện "Nhóm". */
export type ViPhamXuLy = { id: number; ngay: string; ten: string; moTa: string; skill: string | null; /** N82 */ skills: string[]; nhom: string; nguoiGhi: string | null; ghiLuc: string | null; daSua: boolean;
  /** N313 ①: số tệp của vi phạm (cùng câu) — dòng mở sẵn chỉ gọi `/attachments` khi > 0. */ soTep: number;
  /** Đợt 72 (N571): tệp của vi phạm đi cùng việc con (trừ tệp GVCN đã bỏ khỏi lần) — có thì web không gọi `/attachments`. */ tep?: AttachmentRow[];
  /** N451: đã ghi nhận từ lâu rồi mới đưa vào lần xử lý → nhãn "Quá cũ"; đếm tới lúc đưa vào lần đầu nên không tự hiện thêm. */ quaCu?: true };
/** L61: `ids` (vi phạm chưa vào lần xử lý — cụm của việc Xử lý vi phạm / vi phạm bị trả lại) thay cho `measureId` — cùng câu, cùng chữ. */
/** Tên vi phạm như mọi danh sách (câu máy tự ghi kể đúng tên này). */
export const tenMayViPham = (r: { ten: string; description: string | null; category: string }): string =>
  tachTenMoTa(r.ten, r.description, r.category).ten || ((VIOLATION_CATEGORY_LABEL as Record<string, string>)[r.category] ?? String(r.category));
export function viPhamXuLy(measureId: number | null, ids?: readonly number[]): ViPhamXuLy[] {
  if (ids ? !ids.length : !measureId) return [];
  /* TL-2 (mockup v22 T1 / T6b): người ghi + lúc ghi + "đã sửa" (GV sửa rồi gửi lại) đọc CÙNG câu — panel mở chi tiết vi phạm không cần request thêm. */
  return (db().prepare(
    `SELECT x.id, x.ten, x.description, x.category, x.nhom_ds, x.occurred_on, x.skill, x.ky_nang_ds, x.created_at, u.full_name AS nguoi_ghi,
        EXISTS (SELECT 1 FROM violation_history h WHERE h.violation_id = x.id AND h.field = 'tra_lai_da_sua') AS da_sua,
        (SELECT COUNT(*) FROM attachments a WHERE a.owner_type = 'violation' AND a.owner_id = x.id) AS so_tep,
        x.reported_on, CASE WHEN x.ghi_nhan_luc IS NOT NULL THEN (SELECT MIN(z.added_at) FROM measure_violations z WHERE z.violation_id = x.id) END AS vao_luc
      FROM ${ids ? `violations x LEFT JOIN users u ON u.id = x.reported_by WHERE x.id IN (${DS_JSON})`
        : 'measure_violations mv JOIN violations x ON x.id = mv.violation_id LEFT JOIN users u ON u.id = x.reported_by WHERE mv.measure_id = ?'} ORDER BY x.occurred_on, x.id`,
  ).all(ids ? JSON.stringify(ids) : measureId) as any[]).map((r) => {
    const tm = tachTenMoTa(r.ten, r.description, r.category);   // VI-PHAM-MO: cùng chữ với các danh sách vi phạm khác; mô tả mở tại chỗ, không request thêm
    return { id: r.id as number, ngay: r.occurred_on as string, ten: tenMayViPham(r), moTa: tm.moTa, skill: r.skill ?? null, skills: kyNangViPham(r), nhom: nhomViPham(r).join(','),   /* N82: mọi nhóm, dấu phẩy */
     
      nguoiGhi: r.nguoi_ghi ?? null, ghiLuc: r.created_at ?? null, daSua: !!r.da_sua, soTep: r.so_tep as number, ...(r.vao_luc && laQuaCu(r.reported_on, ngayTheoGioVN(r.vao_luc)!) ? { quaCu: true as const } : {}) };
  });
}
/* `moTaViPham`: `shared/domain/yThuc.ts` (panel Xử lý vi phạm dùng cùng hàm theo ô đang tích). */
export { moTaViPham };

/** Ghi chú lần xử lý do NGƯỜI gõ — câu máy tự ghi "**bậc** · vi phạm" (`moTaTuDong` ở xuLy.ts) → ''. `ten` = tên vi phạm của lần. */
export function ghiChuNguoiGo(r: { kind: string; custom_name?: string | null; note: string | null }, ten: readonly string[]): string {
  const note = r.note?.trim() ?? '';
  const [, bac, sau] = /^\*\*([^*]+)\*\*(?: · ([\s\S]*))?$/.exec(note) ?? [];   // N346, N568: câu máy ghi lúc trước mang tên bậc cũ ("**Report 1** · …", "**RP 1.2** · …") → so theo tên mới
  return bac && cungTenBac(bacNgan(bac), nhanLoaiXuLy(r.kind, r.custom_name)) && (sau === undefined || laDsTen(sau, ten)) ? '' : note;
}
/** Chuỗi chỉ gồm tên vi phạm nối ", " (như `moTaTuDong`). Tên có thể chứa ", " ("Thiếu bài W1, W2 NOV") → thay tên dài trước rồi xem phần còn lại chỉ là dấu nối. */
const laDsTen = (s: string, ten: readonly string[]) =>
  /^\0(, \0)*$/.test([...new Set(ten)].filter(Boolean).sort((a, b) => b.length - a.length).reduce((r, t) => r.split(t).join('\0'), s));

/**
 * N278 ③ (PR-70, chủ SP 18/12 "việc TVV có đủ mô tả"): Mô tả việc Trao đổi với PH của MỘT lần xử lý — (1) mô tả GVCN sửa ở việc chính Xử lý vi phạm (lần này là lần
 * mới nhất, việc chính đã khép) › (2) ghi chú / lý do GVCN (kể cả lý do Không nâng; câu máy tự ghi "**bậc** · vi phạm" — `moTaTuDong` ở xuLy.ts — không tính) ›
 * (3) câu lập sẵn. (1)(2) kèm dòng Bậc, không kể lại vi phạm (danh sách ngay dưới). Hàm thuần: `r` = kind · note · `MO_TA_TAY_SQL` đọc trong câu đọc việc (không thêm câu).
 */
export function moTaTuLan(r: { kind: string; custom_name?: string | null; note: string | null; tay: string | null } | undefined, vp: readonly Pick<ViPhamXuLy, 'ngay' | 'ten'>[], bac: string | null): string | null {
  const chu = r?.tay?.trim() || (r ? ghiChuNguoiGo(r, vp.map((x) => x.ten)) : '');
  return chu ? [chu, bac ? `- **Bậc:** ${bac}` : null].filter(Boolean).join('\n') : moTaViPham(vp, bac);
}

/**
 * CV-M2 (N100, PTA 01/12 — thay "Báo lại PH" #2375): MỞ LẠI việc đã báo (nút trạng thái bấm lại "Hoàn thành" → "Đang làm") — không điều kiện lịch họp, không đếm
 * lần, hạn giữ như cũ; lịch sử `mo_lai`. Đổi lịch họp sau khi đã báo: người làm nhận tin Cập nhật (đã có) và tự bấm. Quyền như ghi kết quả.
 */
export function moLaiBaoPh(p: Principal, id: number, o: { traVe?: boolean } = {}): ViecBaoPhView | null {
  const v = loadViec(id);
  if (!(coTheGhi(p, v) || (v.trang_thai === 'xong' && laNguoiLucXong(p.userId, `bao-ph:${id}`, 'bao_ph')))) requireGhi(p, v);   // XM-2 N142: người lúc xong (chỉ tra khi vai không đủ)
  if (v.trang_thai === 'mo') return o.traVe === false ? null : xemViecBaoPh(p, id);
  if (v.trang_thai !== 'xong') throw conflict('Việc đã bỏ — dùng Khôi phục.');
  tx(() => {
    if (!db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo' WHERE id = ? AND trang_thai = 'xong'`).run(id).changes) throw conflict('Việc vừa được cập nhật — mở lại.');
    nguonTheoViecTvv(p, v, 'mo');   // BAOPH-0: dòng nguồn (Trao đổi gia đình / kết quả Test) mở theo — như ghi "Chưa liên hệ được" trước CV-M2
    dongBoViecChinh({ baoPh: [id], boi: p.userId });   // N295 ㉑: việc chính giữ xong, tin Xong chưa đọc gỡ
    goTinTuXongSos({ phoiHop: [v.phoi_hop_id] });
    if (v.phoi_hop_id != null) traHanKhiMoLai(v.phoi_hop_id);   // PR-25 N179 ①: Xong lúc đề nghị bỏ đang chờ → Mở lại trả hạn tạm
    ghiLan('bao_ph', id, 'mo_lai', null, null, p.userId);
    boNguoiLucXong(`bao-ph:${id}`);   // XM-2
    baoPhTheoLenhCho(v.lenh_chuyen_id, id, p.userId);
    /* N279 ④: kết quả vừa rút lại → tin "Có kết quả" CHƯA đọc của nó gỡ (xong lại gửi một tin mới, không thành hai). Tin gộp nhiều việc mang id việc đầu. */
    goTinRutLai(`gv:bao_ph:${id}:ket_qua`);
    if (v.tinh_hinh_id != null) db().prepare('DELETE FROM notifications WHERE read_at IS NULL AND dedup_key = ?').run(`tinh-hinh-bao:${v.tinh_hinh_id}`);
    rutTinVp(v.student_id, id);
    writeAudit({ actorUserId: p.userId, action: 'discipline.bao_ph_mo_lai', entityType: 'viec_bao_ph', entityId: id, entityLabel: `${v.student_code} · Mở lại Trao đổi với PH · ${v.nhan}` });
  });
  return o.traVe === false ? null : xemViecBaoPh(p, id);
}

/**
 * N279 ④ (PR-87): tin "TVV đã báo PH vi phạm" CHƯA đọc của một HV là MỘT tin dù TVV bấm mấy lần — khoá mang id mọi việc (`bao-ph-vp:12,15`): báo thêm thì gộp vào, mở lại thì rút ra.
 * Đã đọc rồi mới báo thêm → tin mới.
 */
const TIN_VP = 'bao-ph-vp:', tenTinVp = (nhan: readonly string[], ten: string) => `TVV đã báo PH vi phạm · ${[...new Set(nhan)].join(', ')} · ${ten}`.slice(0, 200);
const tinVpChuaDoc = (sids: readonly number[]) => (db().prepare(`SELECT id, user_id AS u, entity_id AS sid, dedup_key AS k FROM notifications
    WHERE entity_type = 'student' AND entity_id IN (${DS_JSON}) AND kind = 'discipline_de_biet' AND read_at IS NULL AND dedup_key GLOB '${TIN_VP}*'`).all(JSON.stringify(sids)) as { id: number; u: number; sid: number; k: string }[])
  .map((r) => ({ ...r, ids: r.k.slice(TIN_VP.length).split(',').map(Number) }));
const nhanCua = (ids: readonly number[]) => (db().prepare(`SELECT ${NHAN_BP_SQL('v')} AS nhan FROM viec_bao_ph v WHERE v.id IN (${DS_JSON}) ORDER BY v.id`).all(JSON.stringify(ids)) as { nhan: string }[]).map((r) => bacNgan(r.nhan));
function rutTinVp(sid: number, id: number): void {
  for (const t of tinVpChuaDoc([sid]).filter((x) => x.ids.includes(id))) {
    const con = t.ids.filter((x) => x !== id);
    /* Khoá mới có thể trùng một tin đã đọc của đúng các việc còn lại: người đó đã biết → bỏ tin gộp. */
    if (!con.length || !db().prepare('UPDATE OR IGNORE notifications SET dedup_key = ?, title = ?, duong = ? WHERE id = ?')
      .run(TIN_VP + con.join(), tenTinVp(nhanCua(con), (db().prepare('SELECT full_name AS t FROM students WHERE id = ?').get(sid) as { t: string }).t), duongTinViec('bao_ph', con[0], false), t.id).changes) {
      db().prepare('DELETE FROM notifications WHERE id = ?').run(t.id);
    }
  }
}

/** Một tên cho trạng thái việc Trao đổi với PH — panel (`xemViecBaoPh`) và hàng em ở tab Ý thức lớp (`bangYThucLop`) đọc chung. */
export const nhanTrangThaiBaoPh = (trangThai: string, coLan: boolean): string =>
  trangThai === 'xong' ? 'Đã báo PH' : trangThai === 'bo' ? 'Đã bỏ' : coLan ? 'Chưa liên hệ được' : 'Chưa báo';

/** N187: dòng Bậc của bối cảnh = tên lưu lúc sinh + quyết định của lần xử lý nguồn (cột `loadViec`, không câu thêm ngoài trạng thái Ý thức nhớ theo request). */
const nhanQuyetBac = (v: any): string => (v.m_kind ? nhanCoQuyetBac(v.nhan, { id: v.measure_id ?? v.bao_lai_cua, student_id: v.student_id, kind: v.m_kind, custom_name: v.m_custom, status: v.xu_ly_status }) : v.nhan);
/** N524 ②: vai của người giữ trong câu Mô tả ở danh sách (khung việc: `chuNgu`, dongMacDinh). `giao` = được giao tay. */
export const aiBaoPh = (u: number | null, tvv: number | null, giao: boolean): string =>
  !u || u === tvv || coVai(u, 'consultant') ? 'TVV' : coVai(u, VAI_LEAD_TVV) ? 'Lead TVV' : giao ? 'Người được giao' : 'TVV';
/** Câu Mô tả của dòng Công việc (chữ rê chuột) + cờ "Không nâng bậc VP" cho dòng dưới (`tenViecDu`). */
export const dongCauPh = (c: CauPh, homNay: string, ai: string): { reason: string; chiNhac?: true } =>
  ({ reason: chuTron(cauBaoPh(c, homNay, ai)), ...(c.loai === 'vi_pham' && c.khongNang && !c.lai ? { chiNhac: true as const } : {}) });
/** Bối cảnh MÁY điền của một việc (dòng `CAU_VIEC`). `vp` = vi phạm của việc (`viPhamXuLy`). */
function boiCanhCua(p: Principal, v: any, vp: ViPhamXuLy[]): ViecBaoPhView['boiCanh'] {
  return v.tinh_hinh_id != null
    /* TINH-HINH: bối cảnh = GV báo tình hình, hoặc GVCN trả lời câu TVV hỏi (người, ngày, nội dung). */
    ? { nguoiLuu: v.th_nguoi ?? null, luuLuc: v.th_luc ?? null, lop: v.th_lop ?? null, noiDung: v.th_nd ?? null, viPham: [], ghiChu: v.th_nd ?? null }
    : v.nhac_nho_id != null
    /* N301: nhắc nhở của GV (người ghi, lúc ghi, mô tả) — chưa có bậc, chưa có lần xử lý. */
    ? { nguoiLuu: vp[0]?.nguoiGhi ?? null, luuLuc: vp[0]?.ghiLuc ?? null, lop: null, noiDung: moTaViPham(vp, null), viPham: vp, ghiChu: null }
    : v.phoi_hop_id != null && laViecTvvBaoPh(v.ph_kind)
    /* BAOPH-0 (N72 ⑤): nội dung MÁY điền theo nguồn (Trao đổi gia đình: lượt · Overall · kỹ năng trượt; kết quả Test: 4 nội dung) — GVCN không xác nhận bước này. */
    ? { nguoiLuu: null, luuLuc: v.tao_luc ?? null, lop: null, noiDung: noiDungNguonTvv(p, v.phoi_hop_id), viPham: [], ghiChu: null }
    : v.phoi_hop_id != null
    /* PHOI-HOP-V2: bối cảnh = GVCN xác nhận Meeting (ngày, người, nội dung gửi TVV). */
    /* LOI-4 (chủ SP 28/11, luật 7): ghi chú GVCN gửi Meeting — ai xem được Ý thức em thì xem (cùng Tuyến / panel Meeting / hồ sơ HV); người theo dõi tay khác không. */
    ? (() => { const nd = xemYThucHv(p, v.student_id) ? v.ph_note?.trim() || null : null;
      return { nguoiLuu: v.ph_nguoi ?? null, luuLuc: v.ph_ngay ?? null, lop: null, noiDung: nd, viPham: [], ghiChu: nd }; })()
    : { nguoiLuu: v.m_nguoi ?? null, luuLuc: v.m_luc ?? null, ngayLam: v.m_ngay ?? null, lop: v.m_lop ?? null, noiDung: v.measure_id != null ? moTaTuLan(v.m_kind ? { kind: v.m_kind, custom_name: v.m_custom ?? null, note: v.m_note ?? null, tay: v.m_tay ?? null } : undefined, vp, nhanQuyetBac(v)) : moTaViPham(vp, nhanQuyetBac(v), v.m_note ?? null), viPham: vp, ghiChu: v.m_note?.trim() || null, xuLyId: v.measure_id ?? v.bao_lai_cua ?? null };
}

/** Lần đã báo PH của việc Báo PH bổ sung (N159). */
const viecGoc = (measureId: number) => db().prepare(`SELECT v.id, (SELECT MAX(l.ngay) FROM viec_bao_ph_lan l WHERE l.viec_id = v.id AND l.ket_qua = 'da_bao') AS ngay FROM viec_bao_ph v WHERE v.measure_id = ?`).get(measureId) as any;
const theThuHoi = (measureId: number) => db().prepare(`SELECT ly_do FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'`).get(measureId) as { ly_do: string | null } | undefined;
const cacLanGhi = (id: number) => db().prepare(
  `SELECT l.ket_qua, l.ngay, l.ghi_chu, l.ghi_luc, u.full_name FROM viec_bao_ph_lan l LEFT JOIN users u ON u.id = l.ghi_boi WHERE l.viec_id = ? ORDER BY l.id`).all(id) as any[];
/** Vi phạm của việc: nhắc nhở · chỉ phần bổ sung · cả lần xử lý. */
const viPhamCuaViecPh = (v: any): ViPhamXuLy[] => v.nhac_nho_id != null ? viPhamXuLy(null, [v.nhac_nho_id]) : v.vi_pham_them != null ? viPhamXuLy(null, viPhamThem(v.vi_pham_them)) : viPhamXuLy(v.measure_id ?? v.bao_lai_cua ?? null);
/** Rút yêu cầu đang mở: lộ trình cũ vẫn rút được (`rutTraLai` không chặn); Trả lại thì không (N304, cùng luật `traLai`). */
const rutDuocKhong = (p: Principal, v: any): boolean => (v.trang_thai === 'mo' || v.trang_thai === 'xong') && !!(v.measure_id || v.nhac_nho_id) && xuLyCon(v) === 'con' && coTheTraLai(p, v);
const traLaiDuocKhong = (p: Principal, v: any): boolean => rutDuocKhong(p, v) && !laLanLoTrinhCu(v);
const traLaiCua = (v: any, vp: readonly ViPhamXuLy[]) => (v.measure_id || v.nhac_nho_id ? traLaiDangMo({ violationIds: vp.map((x) => x.id), measureIds: v.measure_id ? [v.measure_id] : [] }) : []);
/** Đợt 28b (`docTruoc`): các câu đọc không chờ nhau của `xemViecBaoPh`, khi đã có dòng việc. Điều kiện từng câu như ở hàm đó. */
function docXemBaoPh(p: Principal, v: any): (() => unknown)[] {
  const id = v.id as number, sid = v.student_id as number, mo = v.trang_thai === 'mo';
  /* Hàm có hỏi quyền theo em: nạp phạm vi (một câu) trước như lần chạy thật, không đọc lẻ từng khoá. */
  const ds = [() => napTruocPhamVi([sid]), () => { if (!coTheGhi(p, v)) chiXemBaoPh(p, v, id); }, () => khoangTamDung([sid]), () => cacLanGhi(id), () => lichSuHan('bao_ph', id),
    () => { if (traLaiDuocKhong(p, v)) nguoiNhanTraLai({ student_id: sid, violation_id: v.nhac_nho_id ?? null }); },
    () => traLaiCua(v, viPhamCuaViecPh(v)), () => nhanQuyetBac(v),
    ...(mo && v.ph_kind === 'talk_family' ? [() => deNghiBoCua([v.phoi_hop_id])] : []),
    ...(v.measure_id ? [() => theThuHoi(v.measure_id)] : []), () => { if (ganDuocTvv(p, v)) dsTvv(sid, v.em_branch); },
    ...(v.vi_pham_them != null ? [() => viecGoc(v.bao_lai_cua), () => viPhamXuLy(v.bao_lai_cua)] : []),
    ...(v.phoi_hop_id != null && laViecTvvBaoPh(v.ph_kind) ? docNguonTvv(p, v) : []),
    ...(v.trang_thai === 'bo' && xuLyCon(v) === 'con' && khoiPhucTay(v.bo_ly_do) ? [() => { if (coTheGhi(p, v)) daoDuocHoacCu(id); }] : [])];
  return ds.map((f) => () => { napTruocPhamVi([sid]); return f(); });
}
/** Khoá tuyến của dòng việc — cùng luật `khoaBaoPh` (tuyen.ts), biết trước khi dựng panel. */
const khoaTuyenCua = (v: any): KhoaTuyen | null => {
  const xl = v.measure_id ?? (v.tinh_hinh_id == null && v.nhac_nho_id == null && v.phoi_hop_id == null ? v.bao_lai_cua : null);
  return xl ? { loai: 'vi_pham', khoa: String(xl) } : v.tinh_hinh_id ? { loai: 'tinh_hinh', khoa: String(v.tinh_hinh_id) }
    : v.phoi_hop_id ? { loai: 'phoi_hop', khoa: String(v.ph_luot_id) } : v.lenh_chuyen_id != null ? { loai: 'chuyen_lop_lo', khoa: String(v.lc_neo ?? v.lenh_chuyen_id) } : null;
};
/** Đọc việc + kiểm quyền mở panel: người ghi được (`ghi`) hoặc người chỉ xem; không thì 403. */
function cuaBaoPh(p: Principal, id: number): { v: any; ghi: boolean } {
  const v = loadViec(id);
  napTruocPhamVi([v.student_id]);
  const ghi = coTheGhi(p, v);
  /* GV-1: người theo dõi đọc được panel (chỉ xem — không SĐT phụ huynh, không nút ghi). */
  /* RA-2511 (N63 ⑤): BPXL không xem Ý thức — chỉ đọc khi được giao / theo dõi đúng việc này. */
  if (!ghi && !chiXemBaoPh(p, v, id)) throw forbidden('Học viên ngoài phạm vi của bạn.');
  return { v, ghi };
}
/** Đợt 28b: gửi trước mọi câu đọc của `GET /y-thuc/bao-ph/:id` (panel + tuyến), sau khi người xem qua `cuaBaoPh`. */
export function docTruocBaoPh(p: Principal, id: number): void {
  docTruocSauCong(() => cuaBaoPh(p, id), () => {
    const v = viecNho(id), k = khoaTuyenCua(v);
    return [...docXemBaoPh(p, v), ...(v.phoi_hop_id && k ? [() => khoaCuaViec('phoi_hop', v.phoi_hop_id)] : []), ...(k ? docTuyen(p, k, v.student_id) : [])];
  });
}

export function xemViecBaoPh(p: Principal, id: number): ViecBaoPhView {
  const { v, ghi } = cuaBaoPh(p, id);
  const homNay = demoToday();
  const khoang = khoangTamDung([v.student_id])[v.student_id];
  const hanMacDinh = hanBaoPhHieuLuc(v.han, loaiHang(v), khoang, null, v.tao_luc);
  const han = hanBaoPhHieuLuc(v.han, loaiHang(v), khoang, v.han_chon, v.tao_luc);
  const lan = cacLanGhi(id).map((l) => ({ ketQua: l.ket_qua, nhan: NHAN_KET_QUA_BAO_PH[l.ket_qua as KetQuaBaoPh] ?? l.ket_qua, ngay: l.ngay, ghiChu: l.ghi_chu ?? null, nguoi: l.full_name ?? null, luc: l.ghi_luc }));
  const xl = xuLyCon(v);
  const traLaiDuoc = traLaiDuocKhong(p, v);
  const nhanTl = traLaiDuoc ? nguoiNhanTraLai({ student_id: v.student_id, violation_id: v.nhac_nho_id ?? null }) : null;
  const the = v.measure_id ? theThuHoi(v.measure_id) : undefined;
  const nhanTrangThai = nhanTrangThaiBaoPh(v.trang_thai, lan.length > 0);
  /* N159: việc Báo PH bổ sung — chỉ vi phạm thêm; phần đã báo (lần còn lại) gập ở `daBaoTruoc`. */
  const them = v.vi_pham_them != null ? viPhamThem(v.vi_pham_them) : null;
  const vp = viPhamCuaViecPh(v);
  const daBaoTruoc = them ? (() => {
    const goc = viecGoc(v.bao_lai_cua);
    return { ngay: goc?.ngay ?? null, viPham: viPhamXuLy(v.bao_lai_cua).filter((x) => !them.includes(x.id)) };
  })() : null;
  /* P1 G3-2: hạn QL trả lời — một câu, chỉ khi lần xử lý đang chờ duyệt (đa số việc không thêm câu). */
  const choQl = v.xu_ly_status === 'cho_duyet'
    ? { han: ((db().prepare(`SELECT han_duyet FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_loai = 'discipline_measure' AND doi_tuong_id = ? AND trang_thai = 'cho'`)
      .get(v.measure_id) as { han_duyet: string | null } | undefined)?.han_duyet ?? null) }
    : null;
  const gio = gioHan('bao_ph', id, han);
  return {
    id, measureId: v.measure_id ?? null, nhacNhoId: v.nhac_nho_id ?? null, studentId: v.student_id, ten: v.full_name, nhan: v.nhan, tieuDe: them ? `Trao đổi với PH bổ sung · ${v.full_name}` : tenBaoPh(veCua(v), v.full_name),
    boSung: them != null, daBaoTruoc, xuLyLuc: v.tinh_hinh_id == null && v.phoi_hop_id == null ? v.m_cap_nhat ?? null : null,
    /* N126 ⑰: "trao đổi về gì" — cùng hàm với dòng Công việc (đầu panel mở từ hồ sơ không có dòng việc). */
    ve: veCua(v), phoiHopId: v.phoi_hop_id ?? null, tinhHinhId: v.tinh_hinh_id ?? null,
    nguonTvv: v.phoi_hop_id != null && laViecTvvBaoPh(v.ph_kind),
    han, gio, quaHan: v.trang_thai === 'mo' && quaHanBaoPh(han, homNay, v.tra_lai_id, gio, gioNay()), trangThai: v.trang_thai, nhanTrangThai: v.trang_thai === 'mo' && v.tra_lai_id ? nhanChoSua(!!v.sua_gvcn) : nhanTrangThai,
    hanMacDinh, hanChon: v.han_chon ?? null, coTheSuaHan: (v.trang_thai === 'mo' || v.trang_thai === 'xong') && xl === 'con' && coTheSuaHan(p, v), lichSuHan: lichSuHan('bao_ph', id),
    xuLy: xl, nhanXuLy: xl === 'con' ? null : LY_DO_HE_THONG[`system_${xl}` as LyDoHeThong],
    bo: v.trang_thai === 'bo' ? { lyDo: v.bo_ly_do, nhan: nhanLyDo(v.bo_ly_do, v.bo_ly_do_chu), chu: chuHeThong(v.bo_ly_do_chu ?? null), luc: v.bo_luc } : null,
    /* SĐT phụ huynh chỉ cho người làm việc (TVV / QL) — người chỉ xem trạng thái (GV) không cần. */
    lan, lienHe: ghi ? { ten: v.parent_name ?? null, quanHe: v.parent_relation ?? null, sdt: v.parent_phone ?? null } : { ten: null, quanHe: null, sdt: null },
    coTheGhi: xl === 'con' && ghi,   // RKC-3a: việc đã bỏ vẫn ghi được (ghi = mở lại theo kết quả)
    ganTvv: ganDuocTvv(p, v) ? ganTvvView(p, v) : null,   // +1 câu chỉ khi HV không có TVV
    khoiPhucDuoc: v.trang_thai === 'bo' && xl === 'con' && ghi && khoiPhucTay(v.bo_ly_do) && !v.th_rut && daoDuocHoacCu(id),
    boiCanh: boiCanhCua(p, v, vp),
    /* Đợt 6b (PTA 22/12): việc con SOS (`talk_family`) — Mô tả việc chính đã có điểm, chỉ thêm dòng "Nhận xét GV" như Mô tả việc nhóm. */
    bangDiem: v.phoi_hop_id == null || !laViecTvvBaoPh(v.ph_kind) ? null : v.ph_kind === 'talk_family' ? nhanXetSosLuot(p, v.ph_luot_id) : moTaBaoPhLo(p, [v.phoi_hop_id]).get(v.phoi_hop_id) ?? null,
    thuHoiCho: the ? { lyDo: the.ly_do ?? null } : null,
    boPhaiDeNghi: v.trang_thai === 'mo' && ghi && phaiDeNghiBo(p, v),
    deNghiBo: v.trang_thai === 'mo' && v.ph_kind === 'talk_family' ? deNghiBoCua([v.phoi_hop_id]).get(v.phoi_hop_id) ?? null : null,   // +1 câu chỉ nguồn SOS
    choQlDuyet: choQl,
    /* TL-1: một câu chỉ khi việc Trao đổi với PH về vi phạm (có lần xử lý). */
    choGvSua: !!v.tra_lai_id,
    traLai: traLaiCua(v, vp).map((y) => ({ ...y, coTheRut: rutDuocKhong(p, v) })),
    coTheTraLai: traLaiDuoc,
    nhanTraLai: nhanTl ? (db().prepare('SELECT full_name FROM users WHERE id = ?').get(nhanTl) as any)?.full_name ?? null : null,
    chuyenLop: v.lenh_chuyen_id == null ? null : {
      lenhId: v.lc_id ?? v.lenh_chuyen_id, loai: v.lenh_mau === 'huy' ? 'huy' : /^Báo lại/.test(v.nhan) ? 'bao_lai' : 'moi',
      lopCu: v.lc_nguon_id ? { id: v.lc_nguon_id, code: v.lc_nguon } : null, lopMoi: v.lc_dich_id ? { id: v.lc_dich_id, code: v.lc_dich } : null,
      tuan: v.lc_tuan ?? null, maTuan: v.lc_tuan ? tuanLich(v.lc_tuan, homNay) : null, gvcnMoi: v.lc_gvcn ?? null,
      huong: ({ len_lop: 'Lên lớp', hoc_lai: 'Học lại', fast_track: 'Lên FT', chuyen_lop: 'Chuyển lớp' } as Record<string, string>)[v.lc_huong] ?? null,
      lyDo: v.lc_ly_do ?? null, nguoiRaLenh: v.lc_nguoi ?? null, ngayRaLenh: v.lc_ngay ?? null, lenhDaHuy: v.lc_tt === 'huy', neo: v.lc_neo ?? v.lenh_chuyen_id,
    },
  };
}

/** Loại của một hàng `viec_bao_ph` đọc kèm `ph_kind` (CAU_VIEC / câu lô). */
export const loaiHang = (r: { phoi_hop_id?: number | null; ph_kind?: string | null; lenh_chuyen_id?: number | null; tinh_hinh_id?: number | null; nhac_nho_id?: number | null }): LoaiBaoPh =>
  loaiBaoPh({ phoiHopId: r.phoi_hop_id, phKind: r.ph_kind, lenhChuyenId: r.lenh_chuyen_id, tinhHinhId: r.tinh_hinh_id, nhacNhoId: r.nhac_nho_id });
// ---------------------------------------------------------------- ghi kết quả / bỏ việc

/**
 * Ghi kết quả cho MỘT việc (N572: mỗi lần trao đổi một việc, ghi riêng). Ngày mặc định hôm nay, không sau hôm nay.
 */
/** `o.traVe = false` (CV-M2b — nút trạng thái tự trả phần đổi): không dựng lại màn từng việc. */
export function ghiKetQuaBaoPh(p: Principal, v: { viecIds?: unknown; ketQua?: unknown; ngay?: unknown; ghiChu?: unknown; khoa?: unknown; xuLyLuc?: unknown }, o: { traVe?: boolean; /** Đợt 28b: câu đọc nơi gọi biết trước, đi cùng BEGIN. */ doc?: readonly (() => unknown)[] } = {}): { ok: true; viec: ViecBaoPhView[] } {
  const ids = [...new Set((Array.isArray(v.viecIds) ? v.viecIds : [v.viecIds]).map(Number))], id = ids[0];
  if (ids.length !== 1 || !Number.isInteger(id) || id <= 0) throw badRequest('Chọn một việc Trao đổi với PH cần ghi.');
  const ketQua = String(v.ketQua ?? '') as KetQuaBaoPh;
  if (!(KET_QUA_BAO_PH as readonly string[]).includes(ketQua)) throw badRequest('Chọn kết quả: Đã báo PH.');
  /* CV-M2 (N100, PTA 01/12): bỏ kết quả "Chưa liên hệ được · lần n" — chưa liên hệ được thì ghi vào Kết quả, việc vẫn mở; xong bấm Hoàn thành. Dữ liệu cũ giữ (đọc như ghi chú). */
  if (ketQua !== 'da_bao') throw badRequest('Chưa liên hệ được: ghi vào Kết quả, việc vẫn mở. Xong thì bấm Hoàn thành.');
  const homNay = demoToday();
  const ngay = v.ngay == null || v.ngay === '' ? homNay : String(v.ngay);
  if (!isIsoDate(ngay)) throw badRequest('Ngày không hợp lệ.');
  if (ngay > homNay) throw badRequest('Ngày báo không được sau hôm nay.');
  const ghiChu = chuTuDo(v.ghiChu, 'Nội dung', TRAN_CHU_DAI);
  /* Y-THUC-V2 (chủ SP 11/11): MỘT ô "Nội dung" cho mọi kết quả, BẮT BUỘC — GV của lớp đọc được TVV báo gì, PH nói gì. */
  if (!ghiChu?.trim()) throw badRequest('Ghi Nội dung: đã báo PH gì, PH nói gì.');
  /* X04 (audit 03/11): web gửi MỘT khoá cho mỗi ý định ghi; gửi lại sau mất phản hồi (máy chủ đã lưu) → trả bản đã lưu, không thêm lần liên hệ.
     Hai lần liên hệ thật = hai khoá. */
  const khoa = v.khoa == null || v.khoa === '' ? null : String(v.khoa).slice(0, 80);
  const kq = () => ({ ok: true as const, viec: o.traVe === false ? [] : [xemViecBaoPh(p, id)] });
  if (khoa && db().prepare('SELECT 1 FROM viec_bao_ph_lan WHERE khoa = ?').get(`${khoa}:${id}`)) {
    requireGhi(p, loadViec(id));
    return kq();
  }
  docKhiMo([mocTuXongSos, ...(o.doc ?? [])]);   // Đợt 28b: đi cùng BEGIN (`loadViec` có `date('now')` nên không khai trước được)
  tx(() => {
    const x = loadViec(id);
    requireGhi(p, x);
    /* RKC-3a: việc đã kết thúc (bỏ) vẫn ghi lần liên hệ được — ghi = việc mở lại theo kết quả (xong / còn mở); nhật ký giữ trạng thái trước. */
    if (x.trang_thai === 'bo' && x.bo_ly_do === LY_DO_VE_TAM) throw loiVeTam();
    if (daRutBaoPh(x)) throw badRequest('Nội dung đã rút — không cần báo PH.');
    const xl = xuLyCon(x);
    if (xl !== 'con') throw badRequest(`${LY_DO_HE_THONG[`system_${xl}` as LyDoHeThong]} — việc Trao đổi với PH chỉ xem.`);
    /* N159 (x9): panel một việc gửi mốc sửa của lần xử lý lúc mở — GVCN vừa sửa lần (thêm / bỏ vi phạm) → 409, TVV mở lại thấy bản mới (chữ đang gõ web giữ). */
    if (typeof v.xuLyLuc === 'string' && x.m_cap_nhat && x.tinh_hinh_id == null && x.phoi_hop_id == null && v.xuLyLuc !== x.m_cap_nhat) {
      throw conflict('Lần xử lý vừa được sửa — mở lại.');
    }
    /* PHOI-HOP-V2: kết quả buổi Meeting CX/GĐCN — luật ≥ 10 ký tự (OV-12h) chuyển từ bước GVCN sang bước TVV. */
    const toiThieu = x.phoi_hop_id != null && laMeetingCx(x.ph_kind) ? buocTvvViec({ kind: x.ph_kind, pb_moc: x.ph_pb ?? null })?.toiThieu ?? GHI_CHU_MEETING_TOI_THIEU : 0;   // CAU-HINH-CASE-SOS
    if (ketQua === 'da_bao' && ghiChu.trim().length < toiThieu) throw badRequest(`Meeting CX/GĐCN với HV: Nội dung ít nhất ${toiThieu} ký tự.`);
    const lanId = Number(db().prepare('INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc, khoa) VALUES (?,?,?,?,?,?,?)')
      .run(id, ketQua, ngay, ghiChu, p.userId, nowIso(), khoa ? `${khoa}:${id}` : null).lastInsertRowid);
    const sau = ketQua === 'da_bao' ? 'xong' : 'mo';
    /* 2.7 (chủ SP 13/11): GVCN lớp em nhận MỘT tin khi TVV báo PH vi phạm xong (khối dưới) — GV-1 (N58): người được giao + người theo dõi khác nhận tin
       "Có kết quả" cùng lúc (GVCN không nhận lần hai — một nguồn). Chưa liên hệ được: không tin. */
    const gvcnVp = sau === 'xong' && x.tinh_hinh_id == null && x.phoi_hop_id == null && x.lenh_chuyen_id == null && x.nhac_nho_id == null /* N301: GVCN theo dõi việc → tin "Có kết quả" */ ? gvcnCuaEm(x.student_id, homNay).gvcn : null;
    const tinXong: TinTheoDoi[] = [];
    if (sau === 'xong') {
      /* N539 ㉑: báo PH chuyển lớp xong → chỉ người liên quan của lệnh. */
      const chi = x.lenh_chuyen_id != null ? nguoiChuyenLop([x.lenh_chuyen_id]).get(x.lenh_chuyen_id) : undefined;
      tinXong.push({ id, suKien: 'ket_qua', tieuDe: tenBaoPh(veCua(x), x.full_name), chiTiet: ghiChu, khoa: lanId, studentId: x.student_id,
        them: [...nhanMacDinhBaoPh(x), ...(chi ?? [])], ...(chi && { chi }), boQua: [gvcnVp, x.th_gui ?? null], ...giuChinhSos(x.phoi_hop_id) });   // N273 c3 · c22: người giữ việc chính SOS; link mở thẳng việc (không về hồ sơ)   // BAOPH-0: người gửi tình hình nhận tin riêng dưới
    }
    /* TL-1 (N61): TVV không bị chặn — báo PH xong khi đang "Chờ GV sửa" → yêu cầu trả lại còn mở tự đóng "TVV đã báo PH". Gọi TRƯỚC khi việc sang xong:
       hạn tính lại (hôm nay + 4) nên lần báo này không bị tính trễ ở sổ nghĩa vụ / "Trao đổi với PH đúng hạn" (rà #1927 (3)). */
    if (sau === 'xong' && x.tra_lai_id) dongTheoDuongSanCo({ baoPhId: id }, 'tvv_da_bao', p.userId);
    /* B-6 (N24 ②): ghi lại lần liên hệ trên việc đã bỏ = việc mở lại / xong → xoá dấu "bỏ" (không vừa xong vừa mang lý do bỏ). */
    db().prepare('UPDATE viec_bao_ph SET trang_thai = ?, bo_ly_do = NULL, bo_ly_do_chu = NULL, bo_boi = NULL, bo_luc = NULL WHERE id = ?').run(sau, id);
    nguonTheoViecTvv(p, x, sau, { ngay, ghiChu });   // BAOPH-0: lượt Phối hợp / Xét lại đọc kết quả TVV
    baoPhTheoLenhCho(x.lenh_chuyen_id, id, p.userId);
    let tinGui: TinMoi | null = null;
    if (x.tinh_hinh_id != null) {
      /* TINH-HINH: kết quả về GV đã báo (chuông khi Đã báo PH). */
      db().prepare(`UPDATE tinh_hinh_hoc_tap SET trang_thai = ? WHERE id = ? AND trang_thai != 'rut' AND chieu = 'gv_tvv'`).run(sau, x.tinh_hinh_id);   // chiều TVV hỏi: cột này là câu của GVCN
      if (sau === 'xong' && x.th_gui && x.th_gui !== p.userId) {
        tinGui = { nhom: 'biet', userId: x.th_gui, kind: 'tinh_hinh', title: `TVV đã báo PH tình hình học tập · ${x.full_name}`, body: ghiChu.slice(0, 120),
          entityType: 'student', entityId: x.student_id, dedupKey: `tinh-hinh-bao:${x.tinh_hinh_id}`, duong: duongHoSoHocVien(x.student_id, { tab: 'y-thuc' }) };
      }
    }
    writeAudit({ actorUserId: p.userId, action: 'discipline.bao_ph', entityType: 'discipline_measure', entityId: x.measure_id,
      entityLabel: `${x.student_code} · Trao đổi với PH · ${x.nhan}`, before: { trangThai: x.trang_thai }, after: { trangThai: sau, ketQua, ngay, ghiChu } });
    const baoGvcn = gvcnVp != null && gvcnVp !== p.userId;
    docTruocGhi([...docTheoDoiLo('bao_ph', tinXong.map((y) => y.id)), ...(baoGvcn ? [() => tinVpChuaDoc([x.student_id])] : []), () => dongBoViecChinh({ baoPh: ids, boi: p.userId })]);
    baoTheoDoiLo('bao_ph', tinXong, p.userId);
    const tin: TinMoi[] = [];
    if (baoGvcn) {
      /* 2.7 (chủ SP 13/11): TVV báo PH về VI PHẠM xong → GVCN lớp HV đang học nhận MỘT tin (không vào số việc); tin trước của HV chưa đọc thì gộp vào, ghi đủ các việc. */
      const gop = tinVpChuaDoc([x.student_id]).filter((y) => y.u === gvcnVp && y.sid === x.student_id);
      const tatCa = [...new Set([...gop.flatMap((y) => y.ids), id])].sort((a, b) => a - b);
      for (const y of gop) db().prepare('DELETE FROM notifications WHERE id = ?').run(y.id);
      tin.push({ nhom: 'biet' /* tin "Có kết quả" của GVCN theo dõi (boQua ở `tinXong` trên) */, userId: gvcnVp, kind: 'discipline_de_biet', title: tenTinVp(nhanCua(tatCa), x.full_name), body: ghiChu.slice(0, 120),
        entityType: 'student', entityId: x.student_id, dedupKey: TIN_VP + tatCa.join(), duong: duongTinViec('bao_ph', id, false) });   // bấm tin mở đúng việc, không về hồ sơ HV
    }
    if (tinGui) tin.push(tinGui);
    notifyLo(tin);
    dongBoViecChinh({ baoPh: ids, boi: p.userId });   // S3 D1: việc con cuối xong → việc chính Chuyển lớp tự xong
    if (sau === 'mo' && x.trang_thai !== 'mo') goTinTuXongSos({ phoiHop: [x.phoi_hop_id] });
  });
  return kq();
}

/** Kết thúc ngoại lệ (thao tác phụ): lý do gõ tay (`other`; mã chọn sẵn cũ vẫn nhận). Chỉ việc đang mở. */
export function boViecBaoPh(p: Principal, id: number, v: { lyDo?: unknown; lyDoKhac?: unknown }): ViecBaoPhView {
  const lyDo = String(v.lyDo ?? '');
  if (!(COORDINATION_USER_REMOVE_REASONS as readonly string[]).includes(lyDo)) throw badRequest('Chọn lý do bỏ việc.');
  const chu = chuTuDo(v.lyDoKhac, 'Lý do', 2000);
  if (reasonNeedsText(lyDo) && !chu) throw badRequest('Lý do: Cần ghi rõ.');
  const x = loadViec(id);
  requireGhi(p, x);
  if (x.trang_thai !== 'mo') throw badRequest('Chỉ bỏ được việc đang mở.');
  if (phaiDeNghiBo(p, x)) throw forbidden('Nội dung Phối hợp SOS — bấm "Đề nghị bỏ…" để Head duyệt; trong lúc chờ, việc tạm dừng.');
  tx(() => {
    const g = new GhiDao(db());   // Q-RL2c: chụp dòng trước khi bỏ → Hoàn tác / Khôi phục trả y nguyên
    g.sua('viec_bao_ph', 'id = ?', id);
    const doi = db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = ?, bo_ly_do_chu = ?, bo_boi = ?, bo_luc = ? WHERE id = ? AND trang_thai = 'mo'`)
      .run(lyDo, reasonNeedsText(lyDo) ? chu : null, p.userId, nowIso(), id).changes;
    if (!doi) throw badRequest('Việc vừa được cập nhật — mở lại.');
    if (x.phoi_hop_id != null && laViecTvvBaoPh(x.ph_kind)) {
      g.sua('sos_coordination_actions', 'id = ?', x.phoi_hop_id);   // BAOPH-0: nguồn bỏ cùng — Hoàn tác / Khôi phục trả y nguyên cả hai
      nguonTheoViecTvv(p, x, 'bo', { lyDo, lyDoChu: reasonNeedsText(lyDo) ? chu : null });
    }
    luuGhiDao(db(), { loai: LOAI_BO, bang: 'viec_bao_ph', id, nguoi: p.userId, ghi: g });
    baoTheoDoi('bao_ph', id, p.userId, { suKien: 'bo', tieuDe: tenBaoPh(veCua(x), x.full_name), chiTiet: nhanLyDo(lyDo, chu), khoa: nowIso(), studentId: x.student_id });
    writeAudit({ actorUserId: p.userId, action: 'discipline.bao_ph_bo', entityType: 'discipline_measure', entityId: x.measure_id,
      entityLabel: `${x.student_code} · bỏ Trao đổi với PH · ${x.nhan}`, before: { trangThai: 'mo' }, after: { trangThai: 'bo', lyDo, chu } });
    dongBoViecChinh({ baoPh: [id] , boi: p.userId });   // S3 D1
  });
  return xemViecBaoPh(p, id);
}

const LOAI_BO = 'bo_bao_ph';

const laLyDoNguoiDung = (code: string | null): boolean => (COORDINATION_USER_REMOVE_REASONS as readonly string[]).includes(code ?? '');
/** N331: việc MT cũ đóng vì có MT mới — không tự hồi theo điểm, người giữ Khôi phục được. */
const khoiPhucTay = (code: string | null): boolean => laLyDoNguoiDung(code) || code === 'system_thay_mt';
/** Có bản ghi đảo → còn đảo được; không có (việc bỏ trước Q-RL2c) → mở lại theo cách cũ được. */
const daoDuocHoacCu = (id: number): boolean => { const r = timGhiDao(db(), LOAI_BO, 'viec_bao_ph', id); return !r || daoDuoc(r); };

/**
 * Q-RL2c (N24 ②): Hoàn tác / Khôi phục việc NGƯỜI DÙNG đã bỏ → dòng y như trước khi bỏ (đang mở, hạn giữ). Quyền = quyền bỏ, theo việc HIỆN TẠI.
 * Việc hệ thống đóng (thu hồi / từ chối / rút) hay lần xử lý không còn: không khôi phục tay. Việc bỏ trước Q-RL2c (không có bản ghi đảo): mở lại cách cũ.
 */
export function khoiPhucViecBaoPh(p: Principal, id: number): ViecBaoPhView {
  const x = loadViec(id);
  requireGhi(p, x);
  if (x.trang_thai !== 'bo') throw conflict('Việc Trao đổi với PH này không ở trạng thái Đã bỏ — không có gì để khôi phục.');
  if (!khoiPhucTay(x.bo_ly_do)) throw conflict('Việc này do hệ thống đóng theo lần xử lý — muốn mở lại: Thu hồi lần xử lý ở tab Ý thức của HV.');
  if (x.th_rut) throw conflict('GV đã rút tình hình này, không cần báo PH nữa.');
  const xl = xuLyCon(x);
  if (xl !== 'con') throw conflict(`${LY_DO_HE_THONG[`system_${xl}` as LyDoHeThong]} — không khôi phục việc Trao đổi với PH được.`);
  tx(() => {
    const r = timGhiDao(db(), LOAI_BO, 'viec_bao_ph', id);
    if (r) daoLai(db(), r, p.userId);
    else if (!db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_ly_do_chu = NULL, bo_boi = NULL, bo_luc = NULL
                 WHERE id = ? AND trang_thai = 'bo' AND bo_ly_do = ?`).run(id, x.bo_ly_do).changes) throw conflict('Việc vừa được cập nhật — mở lại.');
    if (!r) nguonTheoViecTvv(p, x, 'mo');   // BAOPH-0: bản ghi đảo đã trả cả nguồn; cách cũ mở nguồn theo
    writeAudit({ actorUserId: p.userId, action: 'discipline.bao_ph_khoi_phuc', entityType: 'discipline_measure', entityId: x.measure_id,
      entityLabel: `${x.student_code} · khôi phục Trao đổi với PH · ${x.nhan}`, before: { trangThai: 'bo', lyDo: x.bo_ly_do, chu: x.bo_ly_do_chu ?? null }, after: { trangThai: 'mo' } });
    baoPhTheoLenhCho(x.lenh_chuyen_id, id, p.userId);
    dongBoViecChinh({ baoPh: [id] , boi: p.userId });   // S3 D1
  });
  return xemViecBaoPh(p, id);
}

// ---------------------------------------------------------------- sửa hạn (HAN-BAO-PH, chủ SP 03/11 — dùng chung Meeting CX ở `phoiHop.ts`)

export type LanDoiHan = { cu: string | null; moi: string; macDinh: boolean; nguoi: string | null; luc: string };
export type LoaiViecHan = 'bao_ph' | 'phoi_hop';

/** Mỗi lần đổi hạn của một việc, cũ nhất trước. */
export function lichSuHan(loai: LoaiViecHan, id: number): LanDoiHan[] {
  return (db().prepare(
    `SELECT l.han_cu || COALESCE(' ' || l.gio_cu, '') AS han_cu, l.han_moi || COALESCE(' ' || l.gio_moi, '') AS han_moi, l.mac_dinh, l.luc, u.full_name FROM viec_han_lan l LEFT JOIN users u ON u.id = l.boi WHERE l.loai = ? AND l.viec_id = ? ORDER BY l.id`,
  ).all(loai, id) as any[]).map((l) => ({ cu: l.han_cu ?? null, moi: l.han_moi, macDinh: l.mac_dinh === 1, nguoi: l.full_name ?? null, luc: l.luc }));
}

/**
 * Thân yêu cầu sửa hạn: `han` = ngày YYYY-MM-DD hoặc null (về mặc định) · `hanCu` = `hanChon` người dùng đang thấy (null = mặc định); khác giá trị hiện
 * tại → 409 (hai người sửa cùng lúc không đè nhau trong im lặng). Không trần, không lý do; ngày đã qua vẫn nhận (hiện "quá hạn").
 */
export function docSuaHan(v: { han?: unknown; hanCu?: unknown }): { han: string | null; hanCu: string | null } {
  if (!('hanCu' in v)) throw badRequest('Thiếu hạn đang xem — mở lại việc rồi sửa.');
  const han = v.han == null || v.han === '' ? null : String(v.han);
  if (han !== null && !isIsoDate(han)) throw badRequest('Ngày hạn không hợp lệ.');
  return { han, hanCu: v.hanCu == null || v.hanCu === '' ? null : String(v.hanCu) };
}

/** TRONG tx: đổi `han_chon` (so-và-đổi theo `hanCu`) + một dòng lịch sử. Trả false khi không có gì đổi. */
export function doiHanChon(o: { loai: LoaiViecHan; bang: 'viec_bao_ph' | 'sos_coordination_actions'; id: number; han: string | null; hanCu: string | null; cuHieuLuc: string | null; moiHieuLuc: string; boi: number; gio: string | null; gioCu: string | null }): boolean {
  if (o.han === o.hanCu && o.gio === o.gioCu) return false;
  const doi = db().prepare(`UPDATE ${o.bang} SET han_chon = ? WHERE id = ? AND han_chon IS ?`).run(o.han, o.id, o.hanCu).changes;
  if (!doi) throw conflict('Hạn vừa được người khác sửa — mở lại việc để xem hạn mới.');
  db().prepare('INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, gio_cu, gio_moi) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(o.loai, o.id, o.cuHieuLuc, o.moiHieuLuc, o.han === null ? 1 : 0, o.boi, nowIso(), o.gioCu, o.gio);
  datGioHan(o.loai, o.id, o.moiHieuLuc, o.gio, o.boi);
  return true;
}

/** Sửa hạn việc Trao đổi với PH đang mở (17.1). Việc xong / bỏ / lần xử lý không còn: không sửa (không mở lại việc). */
export function suaHanBaoPh(p: Principal, id: number, body: { han?: unknown; hanCu?: unknown; gio?: unknown; gioCu?: unknown }, o: { daKiem?: boolean; traVe?: boolean } = {}): ViecBaoPhView | null {
  const x = loadViec(id);
  if (!o.daKiem && !coTheSuaHan(p, x)) throw forbidden('Chỉ TVV, GVCN lớp HV đang học, người phụ trách, người giao hoặc Head sửa được hạn báo phụ huynh.');
  const { han, hanCu } = docSuaHan(body);   // PR-27 A8: phạm vi trước thân
  if (x.trang_thai !== 'mo' && x.trang_thai !== 'xong') throw badRequest('Việc Trao đổi với PH đã bỏ — không sửa hạn.');   // chủ SP 09/12 chiều: việc đã xong sửa hạn được
  const xl = xuLyCon(x);
  if (xl !== 'con') throw badRequest(`${LY_DO_HE_THONG[`system_${xl}` as LyDoHeThong]} — việc Trao đổi với PH chỉ xem.`);
  const khoang = khoangTamDung([x.student_id])[x.student_id];
  tx(() => {
    const l = loaiHang(x), cu = hanBaoPhHieuLuc(x.han, l, khoang, hanCu, x.tao_luc), moi = hanBaoPhHieuLuc(x.han, l, khoang, han, x.tao_luc);
    const { gioCu, gio } = gioMoiCua('bao_ph', id, body, cu, han);   // N326
    if (doiHanChon({ loai: 'bao_ph', bang: 'viec_bao_ph', id, han, hanCu, cuHieuLuc: cu, moiHieuLuc: moi, boi: p.userId, gio, gioCu })) {
      const aid = writeAudit({ actorUserId: p.userId, action: 'discipline.bao_ph_han', entityType: 'discipline_measure', entityId: x.measure_id,
        entityLabel: `${x.student_code} · hạn Trao đổi với PH · ${x.nhan}`, before: { han: hanKemGio(cu, gioCu), hanChon: hanCu }, after: { han: hanKemGio(moi, gio), hanChon: han } });
      if (x.trang_thai === 'mo') baoTheoDoi('bao_ph', id, p.userId, { suKien: 'han',   // đã xong: `suaHan` báo "A đã sửa hạn" (gộp 30 phút)
        tieuDe: tenBaoPh(veCua(x), x.full_name), chiTiet: `Hạn mới: ${hanTin(moi, gio)}`, khoa: aid, studentId: x.student_id,
        them: nhanMacDinhBaoPh(x) });   // PR ① (N167): người theo dõi mặc định (việc lẻ đứng một mình) nhận chuông đổi hạn — từ dòng đã đọc (HAN-6)
    }
  });
  return o.traVe === false ? null : xemViecBaoPh(p, id);
}

// ---------------------------------------------------------------- việc của tôi (`/my-work`)

/** S3: chỉ phép kiểm bật — câu cũ `(x = ? OR ? = 1)` (quét cả bảng) để so với câu theo nhánh: TVV đi chỉ mục idx_student_consultant. */
export const baoPhCuKhiKiem = { bat: false };

/**
 * Việc Trao đổi với PH đang mở, em đang học (Tạm dừng → ẩn — K7). Người giữ: TVV của em; em không có TVV → QL trong phạm vi em là người giữ.
 * `tatCa` (QL "Của GV"): cả việc TVV giữ trong phạm vi. Một câu; TVV chỉ đọc em của mình.
 */
/* P1-04: `studentId` — chỉ việc của một em (thanh "Việc cần làm" hồ sơ HV), cùng luật người giữ, cùng khoá.
   N473: `gvXem` (chỉ đi cùng `studentId`) — GV đang dạy lớp của HV đọc đủ việc của HV đó như QL xem "Tất cả"; người giữ không đổi. */
export function viecBaoPhCuaToi(p: Principal, o: { today: string; tatCa: boolean; branchId: number | null; studentId?: number; gvXem?: boolean }): WorkItem[] {
  /* MỘT câu, không thêm câu phạm vi / Tạm dừng (TD4-b): phạm vi QL tính từ quyền đã nạp (`scopeFor`, chi nhánh của em); lần Quay lại học sau ngày lưu
     (có Tạm dừng trước hạn) đọc ngay trong câu → `hanBaoPhHieuLuc`. X05 (audit 03/11): QL không toàn quyền → lọc chi nhánh của em NGAY trong câu. */
  const pv = scopeFor(p, PERMISSIONS.REQUEST_APPROVE, o.today);
  const ql = !pv.none;
  const tvv = p.roleKeys.includes('consultant');
  const lead = laLeadTvv(p);   // VAI-0 (N76b): việc Lead TVV giữ = `nguoi_luat` là tôi
  const gvXem = !!o.gvXem && !!o.studentId;
  if (!ql && !tvv && !lead && !gvXem) return [];   // GV không giữ việc này — khỏi tốn câu (BAOPH-0: em chưa có TVV → Head, GVCN thôi giữ việc sau Meeting)
  const trongPv = (branchId: number | null) => gvXem || pv.all || (branchId !== null && pv.branchIds.includes(branchId));
  const COT = `SELECT v.id, v.student_id, ${SUA_GVCN_COT}, ${CAU_PH_SQL('v')} AS cau, v.phu_trach_id, v.nguoi_luat, v.tra_lai_id, v.nhan, v.bao_lai_cua, v.vi_pham_them, v.phoi_hop_id, v.tinh_hinh_id, v.nhac_nho_id, m.kind AS m_kind, ${TEN_LAN_SQL('m')} AS m_ten, v.tao_luc, v.han, v.han_chon, s.full_name, s.consultant_user_id AS tvv, ${CHI_NHANH_EM} AS branch_id,
            e.class_id, c.code AS class_code, 
            ${SU_KIEN_TAM_DUNG_SQL('s.id')} AS dung,   -- rà 25/11 PR 2 (N34 ③): ĐỦ khoảng Tạm dừng như panel / bảng lớp (khoangTuSuKien), không ghép một khoảng
            ph.kind AS ph_kind, pa.kind AS ph_a_kind, pa.attempt_no AS ph_luot, CASE WHEN ph.kind != 'bao_ph_tvv' THEN ${sosLuotSql('pa')} END AS sos,   -- BAOPH-0: nguồn của việc TVV (Trao đổi gia đình · kết quả Progress / Final)
            pa.class_id AS pa_class_id, (SELECT c5.code FROM classes c5 WHERE c5.id = pa.class_id) AS pa_class_code,   -- N215: dòng kết quả Test ghi lớp của bài
            CASE WHEN v.tinh_hinh_id IS NOT NULL THEN (SELECT tu.full_name FROM tinh_hinh_hoc_tap t2 JOIN users tu ON tu.id = t2.tra_loi_boi WHERE t2.id = v.tinh_hinh_id AND t2.chieu = 'tvv_gvcn') END AS th_tra_loi,
            v.lenh_chuyen_id, v.lenh_mau, (SELECT l.lop_nguon_id FROM lenh_chuyen_lop l WHERE l.id = v.lenh_chuyen_id) AS lc_nguon_id,   -- LPB-0
            (SELECT c2.code FROM lenh_chuyen_lop l JOIN classes c2 ON c2.id = l.lop_nguon_id WHERE l.id = v.lenh_chuyen_id) AS lc_nguon,
            (SELECT l.lop_dich_id FROM lenh_chuyen_lop l WHERE l.id = v.lenh_chuyen_id) AS lc_dich_id,   -- N193: dòng gộp theo lớp mới
            (SELECT c3.code FROM lenh_chuyen_lop l JOIN classes c3 ON c3.id = l.lop_dich_id WHERE l.id = v.lenh_chuyen_id) AS lc_dich,
            (SELECT l.tuan_bat_dau FROM lenh_chuyen_lop l WHERE l.id = v.lenh_chuyen_id) AS lc_tuan,   -- LPB-2b: dòng danh sách ghi "vào {tuần}" + dòng HV "Lên MB ELE 02"
            (SELECT l.huong FROM lenh_chuyen_lop l WHERE l.id = v.lenh_chuyen_id) AS lc_huong
       FROM viec_bao_ph v JOIN students s ON s.id = v.student_id AND ${HV_DANG_HOC_SQL('s')}
       LEFT JOIN sos_coordination_actions ph ON ph.id = v.phoi_hop_id LEFT JOIN assessment_attempts pa ON pa.id = ph.attempt_id
       LEFT JOIN discipline_measures m ON m.id = COALESCE(v.measure_id, v.bao_lai_cua)
       LEFT JOIN enrollments e ON e.id = (SELECT MAX(x.id) FROM enrollments x WHERE x.student_id = s.id AND x.status = 'active')
       LEFT JOIN classes c ON c.id = e.class_id
      WHERE v.trang_thai = 'mo'${o.studentId ? ' AND v.student_id = ?' : ''}
        AND (pa.id IS NULL OR (pa.status != 'cancelled' AND NOT ${LOP_TU_DAT_SQL('pa.class_id')} AND NOT ${LUOT_SAU_THI_SQL('pa')}))`;   // N539 ㉖ · N46 (rà #2233 P1-4): việc theo lượt sau thi thật / lượt huỷ không còn là việc
  const em = o.studentId ? [o.studentId] : [];
  const rows = docNho(   // TOC-DO-2511: nhớ trong request; chép dòng — dưới còn push + gán `r.nhan`
    `${COT}${baoPhCuKhiKiem.bat ? ' AND (s.consultant_user_id = ? OR ? = 1)' : gvXem || pv.all ? '' : !ql ? ` AND (s.consultant_user_id = ?${lead ? ' OR v.nguoi_luat = ?' : ''})`
        : ` AND (s.consultant_user_id = ? OR v.nguoi_luat = ? OR ${CHI_NHANH_EM} IN (${DS_JSON}))`} ORDER BY v.han, v.id`,
  ...em, ...(baoPhCuKhiKiem.bat ? [p.userId, ql ? 1 : 0] : gvXem || pv.all ? [] : !ql ? [p.userId, ...(lead ? [p.userId] : [])] : [p.userId, p.userId, JSON.stringify(pv.branchIds)])).map((r) => ({ ...r }));
  const items: WorkItem[] = [];
  for (const r of rows) {
    if (o.branchId && r.branch_id !== o.branchId) continue;
    let ownerId: number | null;
    /* AUDIT-2111 (rà #1960): TVV hết hiệu lực ở chi nhánh em = chưa có TVV → Head giữ (không mồ côi); chính người xem: grant đã nạp, 0 câu. */
    const tvv = r.phu_trach_id != null ? r.tvv : tvvHieuLuc(p, r.tvv, r.student_id, r.branch_id ?? undefined, () => null);
    /* GV-1 (N58): việc đã giao rời danh sách người theo luật — người được giao thấy qua `viecGiaoChoToi`; "Tất cả" của QL thấy tên người được giao. */
    if (r.phu_trach_id != null) { if (!o.tatCa || r.phu_trach_id === p.userId || !trongPv(r.branch_id)) continue; ownerId = r.phu_trach_id; }
    else if (tvv !== null && tvv === p.userId) ownerId = p.userId;
    /* VAI-0 (N76b): em chưa có TVV, Lead TVV chốt lúc sinh còn vai ở CN em → Lead TVV giữ; Head / Quản trị chỉ thấy ở "Tất cả". */
    else if (!tvv && conVaiO(r.nguoi_luat, VAI_LEAD_TVV, r.branch_id) && r.nguoi_luat === p.userId) ownerId = p.userId;
    else if (!trongPv(r.branch_id)) continue;
    else if (!tvv && conVaiO(r.nguoi_luat, VAI_LEAD_TVV, r.branch_id)) { if (o.tatCa) ownerId = r.nguoi_luat; else continue; }
    /* DEM-VIEC: em chưa có TVV → QL chi nhánh giữ; Quản trị chỉ giữ khi chi nhánh không có QL (`giuViecQl`), còn lại thấy ở "Tất cả" (chưa ai giữ). */
    else if (!tvv) { if (headCua(r.branch_id) === p.userId) ownerId = p.userId; else if (o.tatCa) ownerId = headCua(r.branch_id); else continue; }   // VAI-0 (N74): một Head
    else if (o.tatCa) ownerId = tvv;
    else continue;
    /* VAI-1 XM-2 (mockup v29 V4): việc về Lead TVV / Head vì em chưa có TVV hoặc TVV hết vai — dòng + panel ghi lý do (đọc từ cột sẵn có, 0 câu thêm). */
    const kt = r.phu_trach_id == null && !tvv ? { khongTvv: khongTvvCua(r.tvv),
      ...(headGanTvv({ khong_tvv: 1, phu_trach_id: null, nguoi_luat: r.nguoi_luat, em_branch: r.branch_id, trang_thai: 'mo' }) ? { actionLabel: TEN_GAN_TVV } : {}) } : {};   // Đợt 36c: dòng tên "Gán TVV" (`tenNganViec`)
    const han = hanBaoPhHieuLuc(r.han, loaiHang(r), khoangTuSuKien(r.dung), r.han_chon, r.tao_luc);
    /* TL-1 (N61): "Chờ GV sửa" — hạn tạm dừng (không quá hạn, không "hôm nay"), cờ cho web. */
    const urgency = r.tra_lai_id ? 'normal' : quaHanBaoPh(han, o.today) ? 'overdue' : han === o.today ? 'today' : 'normal';
    const cho = r.tra_lai_id ? { choGvSua: true as const } : {};
    const loai = loaiHang(r), cau = dongCauPh(JSON.parse(r.cau), o.today, aiBaoPh(ownerId, tvv, r.phu_trach_id != null));   // N524 ②
    if (r.phoi_hop_id != null && laViecTvvBaoPh(r.ph_kind ?? '')) {
      /* BAOPH-0 (N72 ⑤): Trao đổi gia đình (Phối hợp SOS — một lần báo PH mỗi em × lượt, nói luôn việc họp CX) · kết quả Progress / Final (Trao đổi với PH). */
      const traoDoi = r.ph_kind === 'talk_family';
      /* TUYEN-2 (mockup v27 T11c, N72 ⑤): mọi nguồn báo PH là MỘT nhóm "Trao đổi với PH" — dòng lớp × nguồn × đợt, "n em" mở tại chỗ (`gopNguon`, khuôn A). */
      const { nguon } = nguonBaoPh({ phKind: r.ph_kind, phLuot: r.ph_luot, nhan: r.nhan })!;
      const lopBai = (r.ph_kind === 'bao_ph_tvv' || traoDoi) && r.pa_class_id != null;   // N215: Trao đổi với PH về kết quả Test — lớp của BÀI (em tạm dừng / đã chuyển vẫn đúng lớp) · N317 ④: cả Phối hợp SOS
      items.push({
        key: `bao-ph:${r.id}`, group: 'bao_ph_yt', urgency,
        studentId: r.student_id, studentName: r.full_name, classId: lopBai ? r.pa_class_id : r.class_id ?? null, classCode: lopBai ? r.pa_class_code : r.class_code ?? null,
        attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: nguon, count: null,
        ...cau,
        tieuDe: `Trao đổi với PH · ${nguon} · ${r.full_name}`, phu: `Trao đổi với PH · ${nguon}`, actionLabel: 'Ghi báo PH',   // N126 ⑰: nguồn rõ (Phối hợp SOS · MT2)
        href: traoDoi && r.class_id ? `/hoc-vien/lop/${r.class_id}?tab=y-thuc&sub=phoi-hop` : duongHoSoHocVien(r.student_id, { tab: 'y-thuc', sub: 'phoi-hop' }),
        ownerId, owner: null, mine: ownerId === p.userId,
        due: han, statusLabel: CHUA_HT, viecId: r.id, ...(r.sos ? { sos: r.sos } : {}), ...kt, loaiBaoPh: loai,
      });
      continue;
    }
    if (r.phoi_hop_id != null) {
      /* PHOI-HOP-V2: việc sau Meeting CX — nhóm riêng (mục Phối hợp SOS), gộp theo lớp như việc khác; khoá `bao-ph:{id}` như Trao đổi với PH (sổ nghĩa vụ, đúng hạn). */
      items.push({
        key: `bao-ph:${r.id}`, group: 'phoi_hop_tvv', urgency,
        studentId: r.student_id, studentName: r.full_name, classId: r.class_id ?? null, classCode: r.class_code ?? null,
        attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: null, count: null,
        ...cau,
        tieuDe: `Trao đổi với PH · Meeting CX/GĐCN với HV · ${r.full_name}`, phu: null, actionLabel: 'Ghi KQ',
        href: r.class_id ? `/hoc-vien/lop/${r.class_id}?tab=y-thuc&sub=phoi-hop` : duongHoSoHocVien(r.student_id, { tab: 'y-thuc', sub: 'phoi-hop' }),
        ownerId, owner: null, mine: ownerId === p.userId,
        due: han, statusLabel: CHUA_HT, viecId: r.id, ...(r.sos ? { sos: r.sos } : {}), ...kt, loaiBaoPh: loai,
      });
      continue;
    }
    if (r.lenh_chuyen_id != null) {
      /* LPB-0 (N73 ①): Trao đổi với PH · Chuyển lớp — cùng nhóm Trao đổi với PH. N193 (chủ SP 10/12): dòng gộp theo LỚP MỚI × tuần vào (`gopNguon` + lớp của dòng
         = lớp đích lệnh; thiếu → lớp hiện tại); dòng em ghi "Lên lớp từ {lớp cũ}". Máy chủ vẫn một việc mỗi HV. */
      const g = nguonBaoPh({ nhan: r.nhan, lenh: true, tuan: r.lc_tuan, lopMoi: r.lc_dich_id ? { id: r.lc_dich_id, code: r.lc_dich } : null })!;
      items.push({
        key: `bao-ph:${r.id}`, group: 'bao_ph_yt', urgency,
        studentId: r.student_id, studentName: r.full_name, classId: g.lop?.id ?? r.class_id ?? null, classCode: g.lop?.code ?? r.class_code ?? null,
        attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: r.nhan, count: null,
        ...cau,
        tieuDe: `Trao đổi với PH · ${r.nhan} · ${r.full_name}`, phu: `Trao đổi với PH · ${r.nhan}`, actionLabel: 'Ghi báo PH',
        href: duongHoSoHocVien(r.student_id, { tab: 'y-thuc' }), ownerId, owner: null, mine: ownerId === p.userId,
        due: han, statusLabel: CHUA_HT, viecId: r.id, ...kt, loaiBaoPh: loai,
        nhomChuyenLop: nhomChuyenLopCua({ lopId: r.lc_dich_id, ma: r.lc_dich, tuan: r.lc_tuan, huong: r.lc_huong, nguon: r.lc_nguon, mau: r.lenh_mau }, o.today),


      });
      continue;
    }
    if (r.tinh_hinh_id != null) {
      /* TINH-HINH: GV báo tình hình học tập (hoặc GVCN trả lời câu TVV hỏi) — cùng nhóm, cùng mục Trao đổi với PH, khoá `bao-ph:{id}` (sổ nghĩa vụ, đúng hạn như Trao đổi với PH). */
      items.push({
        key: `bao-ph:${r.id}`, group: 'bao_ph_yt', urgency,
        studentId: r.student_id, studentName: r.full_name, classId: r.class_id ?? null, classCode: r.class_code ?? null,
        attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: r.nhan, count: null,
        ...cau,
        tieuDe: `Trao đổi với PH · ${r.nhan} · ${r.full_name}`, phu: `Trao đổi với PH · ${r.nhan}`, actionLabel: 'Ghi báo PH',
        href: duongHoSoHocVien(r.student_id, { tab: 'y-thuc' }), ownerId, owner: null, mine: ownerId === p.userId,
        due: han, statusLabel: CHUA_HT, viecId: r.id, ...kt, ...(r.th_tra_loi ? { nguoiTraLoi: r.th_tra_loi } : {}), loaiBaoPh: loai,
      });
      continue;
    }
    if (r.nhac_nho_id != null) {
      /* N301: nhắc nhở quá 3 ngày — cùng nhóm, cùng khoá `bao-ph:{id}`, mỗi nhắc nhở một việc (N572). */
      items.push({
        key: `bao-ph:${r.id}`, group: 'bao_ph_yt', urgency,
        studentId: r.student_id, studentName: r.full_name, classId: r.class_id ?? null, classCode: r.class_code ?? null,
        attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: r.nhan, count: null,
        ...cau,
        tieuDe: `Trao đổi với PH · ${r.nhan} · ${r.full_name}`, phu: `Trao đổi với PH · ${r.nhan}`, actionLabel: 'Ghi báo PH',
        href: duongHoSoHocVien(r.student_id, { tab: 'y-thuc' }), ownerId, owner: null, mine: ownerId === p.userId,
        due: han, statusLabel: r.tra_lai_id ? nhanChoSua(!!r.sua_gvcn) : CHUA_HT, viecId: r.id, ...cho, ...kt, loaiBaoPh: loai,
      });
      continue;
    }
    r.nhan = nhanViec(r);
    items.push({
      key: `bao-ph:${r.id}`, group: 'bao_ph_yt', urgency,
      studentId: r.student_id, studentName: r.full_name, classId: r.class_id ?? null, classCode: r.class_code ?? null,
      attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: veGiBaoPh({ nhan: r.nhan, viPham: true }), count: null,   // N126 ⑰: "Vi phạm · Report 1"
      ...cau,
      tieuDe: `Trao đổi với PH · ${veGiBaoPh({ nhan: r.nhan, viPham: true })} · ${r.full_name}`,   // việc bổ sung: `nhanViec` đã có "bổ sung" ("Vi phạm · Report 2 bổ sung")
      phu: `Trao đổi với PH · ${veGiBaoPh({ nhan: r.nhan, viPham: true })}`, actionLabel: 'Ghi báo PH',
      href: duongHoSoHocVien(r.student_id, { tab: 'y-thuc' }), ownerId, owner: null, mine: ownerId === p.userId,
      due: han, statusLabel: r.tra_lai_id ? nhanChoSua(!!r.sua_gvcn) : CHUA_HT, viecId: r.id, ...cho, ...kt, loaiBaoPh: loai,
    });
  }
  return items;
}
