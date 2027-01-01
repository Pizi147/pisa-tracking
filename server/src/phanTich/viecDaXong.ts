/**
 * NGÀY XONG CỦA VIỆC (sổ nghĩa vụ — `tinhViecChiNhanh`; gốc XM-VIEC-DUNG-HAN b, chủ SP 07/11): VIỆC ĐÃ XONG — mọi loại `VIEC_CO_HAN` (trừ Kết quả PA, Chấm Test
 * đã có tập riêng) có HẠN trong kỳ và NGÀY XONG: xong ≤ hạn = đúng hạn (tử + mẫu), xong sau hạn = không đúng hạn (mẫu). Trước đây việc xong rời Công việc là
 * rời luôn số liệu (làm trễ còn làm % đẹp lên). Việc đã xong mà KHÔNG có ngày xong (dữ liệu cũ của Mô tả / Xác nhận Case) → không tính, như cũ.
 *
 * Ngày xong (đọc sẵn, trừ một cột mới):
 *   Xác nhận Case · Mô tả Case (cả Xác nhận Case S) — `sos_cases.mo_ta_luc` (migrate `prNgayXong0711`; Xác nhận Case cũ: mốc `xac_nhan_case`) · hạn `han_xac_nhan`
 *   Xác nhận PA — `confirmed_at` của PA quy chế · hạn `han_xac_nhan` (một Case một việc)
 *   Thêm PA — PA đầu tiên (`created_at`) của Case không có PA quy chế, và mỗi lần Case hết PA rồi có PA mới (`lanThemPa`) · hạn `hanThemPa` của đúng lần đó
 *   Ghi Mini Test — `ghi_luc` · `han`  ·  Trao đổi với PH — lần "đã báo" đầu (`viec_bao_ph_lan.ngay`) · `hanBaoPhHieuLuc` (không trượt theo Tạm dừng)
 *   Chọn bước tiếp — `buoc_tiep_luc` · `trangThaiSauThi`  ·  Bàn giao — `xac_nhan_luc` / `ban_giao_mon.ghi_luc` / `ban_giao_gv.xong_luc` · hạn của lệnh
 *   Xử lý vi phạm — `phan_hoi_ngay` · `han_xu_ly` (một lần phản hồi một việc)  ·  Phối hợp SOS — meeting CX `performed_on` · `hanPhoiHop`
 *   N92: Đã thực hiện — `performed_on` · quyết + 5 · Trả lại / Tình hình / phần Meeting / Nhận thông tin — lúc xong · hạn hiệu lực (mục 8)
 * Người giữ việc: như Công việc khi đọc lại được (chủ Case, GVCN / GVBM theo phân công lúc hạn, TVV của em, người giữ Mini Test); không ai giữ → không tính.
 * Lớp như Công việc: Case — lớp của lượt, không thì lớp đang học (`COT_CASE`); việc khác — lớp đang học. Đọc: 8 câu cho MỌI chi nhánh của lời gọi (TOC-DO-2511c; N219 A4 + lịch sử thi).
 * ponytail: Bàn giao môn sửa lại câu thì `ghi_luc` là lần sửa cuối; Trao đổi với PH bỏ trượt hạn theo Tạm dừng — thêm cột "xong lần đầu" nếu chủ SP báo lệch.
 */
import { db, docTruoc, motLanTinh } from '../db.ts';
import { nho, nhoCaRequest } from '../platform/nguCanhRequest.ts';
import { bangLop, type Principal } from '../permissions.ts';
import { demoToday, getConfig } from '../demoConfig.ts';
import { KHOA_MOC_BC_PH_VIEC_GV } from '../migrate/prBcPhViecGv.ts';
import { viecBcPhXong } from '../classes/xuatBaoCaoPh.ts';
import { HV_DANG_HOC_SQL, SU_KIEN_TAM_DUNG_SQL, khoangTuSuKien } from '../students/tamDung.ts';
import { LA_CASE_SOS } from '../cases/sosState.ts';
import { COT_SAU_THI, NGAY_CO_KQ, ngayCoKq } from '../loTrinh/cotSauThi.ts';
import { HV_TUNG_HOC_SQL, tuNgayKhaiBac } from '../worklist/mywork.ts';
import { tuanKnSql } from '../fasttrack/mt0.ts';
import { nguoiGiuMiniTest } from '../normal/cuoiKhoa.ts';
import { KHONG_NANG_SQL, LOAI_BP_SQL, NHAN_BP_SQL, tenHop, HAN_KHAI_BAC_NGAY, KHOA_N91, KHOA_QUA_HAN_CHUNG, KHOA_YT3, hanKqThiThat, addDaysIso, hanViecLonNhat, maViecCoHan, duongHoSoHocVien, hanBaoPhHieuLuc, hanPhanMeeting, hanPhoiHop, hanTheoNgay, INTERVENTION_KIND_LABEL, tenKhac, kyHieuKyNang, skillShort, laMeetingCx, nhanDotNgan, laViecTvvBaoPh, tenViec, veGiBaoPh, ngayTheoGioVN, trangThaiSauThi, type ViecGopDuoc } from '../../../shared/domain/index.ts';
import { headCua, nguoiQuanLy } from '../worklist/nguoiNhan.ts';
import { gomBaiNhapDiem, gvDangXem, sauCham, viecQuanLy, type BaiChuaCham } from '../worklist/mywork.ts';
import { cnAdminXemXong, cnPhamViViec, gopCn, nguoiCuaCn, nguoiPhamViViec } from '../worklist/xemViec.ts';
import { ghiDeHieuLuc } from '../worklist/ghiDe.ts';
import { tuanFinalCacLop } from '../classes/schedule.ts';
import { CO_PHIEU_SQL, mocLoTrinh } from '../../../shared/domain/chuyenLop.ts';
import { ganGio, viecTayXongCuaToi } from '../worklist/giaoViec.ts';
import { gioHanLo } from '../worklist/hanGio.ts';
import { dungHan, mocXong } from '../../../shared/domain/hienThiNgay.ts';
import { nguoiGiuKetQua, nguoiLucHan } from '../cases/giuKetQua.ts';
import { GVCN_XONG, ROI_GOC, chaCuaLuot } from '../yThuc/sosCha.ts';
import { nhomBoSauFinal } from '../cases/boTro.ts';
import { datChotTruoc } from '../cases/hanChuyenLop.ts';
import { COT_LAN_THEM_PA, khoaLanThemPa, lanThemPa } from './lanThemPa.ts';
import { giaoCuaDong, khoaCoKhan, laViecCase, nhomCuaViec } from '../../../shared/domain/tongQuan.ts';
import { LOC_NHANH, khopLocNhanh, type LocNhanh } from '../../../shared/domain/congViec.ts';
import { laViecQlRieng } from '../../../shared/domain/tongQuan.ts';
import { tabAdminCua } from '../../../shared/domain/congViecNhe.ts';
import { boDau } from '../../../shared/huongDan/kieu.ts';
import { badRequest, forbidden } from '../util.ts';
import { tenBaiTu } from '../normal/regular.ts';
import { CON_LAM, HOAT_DONG_O } from '../worklist/hieuLuc.ts';
import { cnTheoDoiBc, dongTheoDoiBcPh, truongDongBc } from '../classes/theoDoiBcPh.ts';
import { HAN_TAY_BG_SQL, type LoaiKhung } from '../worklist/khungViec.ts';

/** `caseId` / `paId` (VX-WEB): mục "Vừa xong" mở panel Case / Kết quả PA tại chỗ như dòng Công việc (`lamTaiCho`); sổ nghĩa vụ không đọc. */
export type ViecXong = ViecGopDuoc & { xong: string; dung: boolean; /** N326: xong ĐÚNG ngày hạn mà quá giờ hạn — `YYYY-MM-DD HH:MM` giờ VN (sổ ghi vào `xong_luc`: chuỗi lớn hơn `han` = làm muộn). */ xongGio?: string; caseId?: number | null; paId?: number | null; lenhId?: number | null;
  /** N238: việc Xử lý vi phạm đã xong — lần xử lý của đợt (panel mở tuyến `vi_pham:{id}`); null = "Không xử lý". */
  lanXuLy?: number | null; /** N238: "Không xử lý" — vi phạm của đợt. */ vpIds?: number[];
  /** N238: Bàn giao GVCN / GVBM đã xong — lệnh neo của LẦN chuyển (lô lớp nguồn × ngày ra lệnh): panel vẽ tuyến `chuyen_lop_lo:{neo}` cố định. */
  neoLo?: number | null; /** Đợt 71g: HV của việc con SOS đã xong — chỉ cho đầu panel (`studentId` để trống, sổ nghĩa vụ đếm theo đơn vị). */ hvXem?: number;
  /** XM-2: người phụ trách lúc xong (người của danh sách) · người nay giữ việc khi khác (null = vẫn người đó). Chỉ `viecXongCua`. */
  nguoiXong?: string; phuTrachNay?: string | null; /** N274: Leader xem nhiều người — dòng người khác làm: `mine` false, `owner` = người làm. */ mine?: boolean; owner?: string | null;
  /** N219 A2: kỳ Kết quả PA Head làm thay người giữ đã mất vai — tên người giữ (web "làm thay {tên}"). */
  thayCho?: string;
  /** PR-68 (N278 ①): bước Phối hợp SOS khép theo việc chính — người bấm Hoàn thành việc chính (`removed_by`): Đã hoàn thành của người đó cũng có. */
  nguoiBam?: number | null };
type Ky = { cns: readonly number[]; khung: 'ft' | 'thuong'; tu: string; cuoi: string; homNay: string;
  /** Chỉ `viecXongCua` (lọc theo NGÀY XONG, mọi hạn): ba mục nặng (Case, Trao đổi với PH, Bàn giao) đọc đúng dòng CÓ THỂ xong trong [tu, den) — tập bao (giờ UTC nới một ngày),
      lọc đúng vẫn ở JS. `ai` + `khoa` (khoá việc đã chốt người lúc xong): Case chỉ của những người này. Sổ nghĩa vụ và lượt chốt người không truyền. */
  xong?: { tu: string; den: string; ai: string; khoa: readonly string[] };
  /** Đợt 48 lượt 2: chỉ một lớp (`viecXongCuaLop`). `hv` = JSON mọi HV có thể có việc mang lớp này (tập bao); lọc đúng lớp ở nơi gọi. */
  lop?: { id: number; hv: string } };
/** Chi nhánh của câu: MỘT câu cho mọi chi nhánh (TOC-DO-2511c), dòng mang cột `cn_` để chia lại. */
const CN_IN = 'IN (SELECT value FROM json_each(?))';
/** PR-68 (N278 ①): ngày xong bước Phối hợp SOS — ngày thực hiện; bước khép theo việc chính (N269 ①) = ngày (giờ VN) bấm Hoàn thành việc chính. */
/** Đợt 71g: lớp nguồn đã có lần chuyển SAU lần này — khung việc (dùng lại theo lớp) đang mang Tuyến, hạn, HV của lần sau → dòng đã xong không gắn khung, panel vẽ khối chỉ xem + Tuyến của đúng lần. */
const CO_LAN_SAU = `EXISTS (SELECT 1 FROM lenh_chuyen_lop y WHERE y.lop_nguon_id = k.lop_nguon_id AND y.ngay_ra_lenh > k.ngay_ra_lenh AND y.trang_thai != 'huy' AND ${CO_PHIEU_SQL('y')})`;
const XONG_PH = `CASE WHEN x.status = 'done' THEN x.performed_on ELSE date(x.removed_at, '+7 hours') END`;
/** N326: loại giờ hạn của bốn việc mục 8. */
const GIO_N92 = { tl: 'tra_lai', th: 'tinh_hinh', mp: 'meeting', nt: 'nhan_tin' } as const;
/** N251 ②: loại khung việc Bàn giao theo cột `loai` của câu mục 5. */
const KHUNG_BG = { gvcn: 'ban_giao', gvbm: 'ban_giao_mon', gv: 'ban_giao_gv' } as const satisfies Record<string, LoaiKhung>;

/** PA của một Case (`[id, preset, kind, confirmed_at, created_at]`) → lần Xác nhận PA sau cùng của PA quy chế (không kể bổ trợ) + PA đó (XM-2: mở đúng PA), PA đầu tiên, có PA quy chế. */
export function tuPa(json: string): { xnpa: string | null; xnpaPa: number | null; paDau: string | null; coQc: boolean } {
  let xnpa: string | null = null, xnpaPa: number | null = null, paDau: string | null = null, coQc = false;
  for (const [id, preset, kind, xn, tao] of JSON.parse(json) as [number, number, string, string | null, string][]) {
    if (paDau === null || tao < paDau) paDau = tao;
    if (preset !== 1) continue;
    coQc = true;
    if (kind !== 'bo_tro' && (xnpaPa === null || (xn ?? '') > (xnpa ?? '') || ((xn ?? '') === (xnpa ?? '') && id > xnpaPa))) { xnpa = xn; xnpaPa = id; }
  }
  return { xnpa, xnpaPa, paDau, coQc };
}
/** N326: chỉ tra lúc làm trong nhật ký cho việc có đặt giờ hạn (khoá chính `viec_han_gio`) — việc hạn không giờ không tốn thêm. */
const khiCoGio = (loai: string, id: string, luc: string) => `CASE WHEN EXISTS (SELECT 1 FROM viec_han_gio hg WHERE hg.loai = '${loai}' AND hg.ref_id = ${id}) THEN ${luc} END`;
/** Lần ghi nhật ký cuối trong ngày `ngay` (giờ VN) — `dk` khớp chỉ mục `idx_audit_viec`. */
const nhatKyNgay = (dk: string, ngay: string) => `(SELECT MAX(al.created_at) FROM audit_logs al WHERE ${dk} AND date(al.created_at, '+7 hours') = ${ngay})`;

/** Lớp em đang học (ghi danh active mới nhất), không thì lớp của lượt — như `napPa` / Công việc. `hv` = cột em. */
const lopEm = (hv: string, luot: string) => `COALESCE((SELECT e.class_id FROM enrollments e WHERE e.student_id = ${hv} AND e.status = 'active' ORDER BY e.id DESC LIMIT 1), ${luot})`;
/** Người có phân công ở lớp (GVCN `is_core` hoặc môn — Writing FT do GV W1 / W2 giữ, như `kyNangPhuTrach`) hiệu lực tại ngày. */
const gvLop = (lop: string, ngay: string, mon: string | null) => `(SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = ${lop} AND ta.status IN ('active', 'ended')
  AND ${mon ? `(ta.skill = ${mon} OR (${mon} = 'writing' AND ta.skill IN ('writing1', 'writing2')))` : 'ta.is_core = 1'} AND ta.effective_from <= ${ngay} AND (ta.effective_to IS NULL OR ta.effective_to >= ${ngay}) ORDER BY ta.id DESC LIMIT 1)`;

/**
 * Việc đã xong theo chi nhánh (`cns`), hạn trong [tu, cuoi] — mọi khung; số câu không theo số chi nhánh. `kemThieuNgay` (sổ nghĩa vụ, spec 1.3): thêm
 * Xác nhận / Mô tả Case ĐÃ có mô tả mà KHÔNG có ngày xong (dữ liệu cũ) với `xong = ''`.
 */
export function viecXongCn(c: Ky, kemThieuNgay = false): Map<number, ViecXong[]> {
  const muc = mucXongCn(c, kemThieuNgay);
  docTruoc(muc);
  return gomXongCn(c.cns, muc);
}
type DongCn = readonly [cn: number, v: ViecXong];
const gomXongCn = (cns: readonly number[], muc: readonly (() => DongCn[])[]): Map<number, ViecXong[]> => {
  const out = new Map<number, ViecXong[]>(cns.map((cn) => [cn, []]));
  for (const m of muc) for (const [cn, v] of m()) out.get(cn)?.push(v);   // đọc theo lớp: HV có thể ở chi nhánh ngoài `cns`
  return out;
};
/** Mốc ngày lên bản của từng luật (chỉ migrate đổi) — bốn mục dưới dùng chung. */
const docMocLuat = () => nho('viecXong:moc', () => {
  const moc = new Map((db().prepare('SELECT key AS k, value AS v FROM demo_config WHERE key IN (?, ?, ?)').all(KHOA_N91, KHOA_QUA_HAN_CHUNG, KHOA_YT3) as any[]).map((r) => [r.k as string, String(r.v ?? '')]));   // bí danh: bản chính có cột KEY viết hoa
  const ngay = (k: string) => (moc.get(k) ?? '9999-12-31').slice(0, 10);
  return { mocN91: ngay(KHOA_N91), mocB: ngay(KHOA_QUA_HAN_CHUNG), mocYt3: ngay(KHOA_YT3) };
});
/** Đợt 28b (N437): mỗi mục một hàm đọc riêng, không chờ nhau — nơi gọi gửi cả lô bằng `docTruoc` rồi gom theo đúng thứ tự mục. */
function mucXongCn(c: Ky, kemThieuNgay = false): (() => DongCn[])[] {
  const conn = db();
  let ra: DongCn[] = [];
  const ds: (() => DongCn[])[] = [];
  const muc = (doc: () => void) => { ds.push(motLanTinh(() => { ra = []; doc(); return ra; })); };
  /* Request ghi (đổi chủ Case, đổi TVV) không có `nho`: giữ ở đây để ba mục dùng chung một lần đọc. */
  let mocDaDoc: ReturnType<typeof docMocLuat> | undefined;
  const mocLuat = () => mocDaDoc ??= docMocLuat();
  const json = JSON.stringify([...new Set(c.cns)]);
  /* Phạm vi HV / lớp của câu: theo chi nhánh, hoặc đúng một lớp — cùng một tham số. */
  const [CUA_HV, jHv, CUA_LOP, jLop] = c.lop ? [`s.id ${CN_IN}`, c.lop.hv, `l.id ${CN_IN}`, JSON.stringify([c.lop.id])] : [`s.branch_id ${CN_IN}`, json, `l.branch_id ${CN_IN}`, json];
  const x = c.xong;
  const xongTrong = (cot: string) => (x ? ` AND ${cot} >= ? AND ${cot} < ?` : '');
  const tsXong = x ? [x.tu, x.den] : [];
  /** Đợt 48 lượt 2: chỉ dòng của `x.ai`, hoặc việc đã chốt người lúc xong (`x.khoa`, `khoa` lấy phần id) — nơi gọi bỏ mọi dòng khác. Bỏ sớm ở SQL để không tra lớp, tên, hạn của chúng. */
  const cuaAi = (owner: string, id: string) => (x ? ` AND (${owner} ${CN_IN} OR ${id} ${CN_IN})` : '');
  const tsAi = (khoa: RegExp) => (x ? [x.ai, JSON.stringify(x.khoa.flatMap((k) => khoa.exec(k)?.[1] ?? []))] : []);
  const trong = (han: string | null | undefined): han is string => !!han && han >= c.tu && han <= c.cuoi;
  const gioHan = gioHanLo();
  const them = (r: { cn: number; owner: number | null; han: string | null; xong: string | null; lop: number | null; ma: string | null; ft: number | null; hv?: number | null; ten?: string | null; daXong?: boolean;
      /** N326: việc có thể đặt giờ hạn — khoá `viec_han_gio` + lúc làm (ISO UTC); không có = so ngày. */ gio?: { loai: string; id: number; luc: string | null } },
    x: { key: string; group: string; tieuDe: string; href: string; khungViec?: { loai: LoaiKhung; id: number }; caseSos?: boolean; sos?: number | null; caseId?: number; paId?: number | null; lenhId?: number | null; neoLo?: number | null; lanXuLy?: number | null; vpIds?: number[]; hvXem?: number; viecId?: number; phoiHopId?: number; nguoiBam?: number | null; contextLabel?: string | null; tuanThi?: string | null; kyNang?: string[]; luot?: string; kn?: string }) => {
    /* Ngày xong sau hôm nay nghiệp vụ (bản demo: dấu giờ máy đi trước ngày demo) — không tính. */
    if (!r.owner || r.owner <= 0 || !trong(r.han) || (r.xong ? r.xong > c.homNay : !(kemThieuNgay && r.daXong))) return;
    const moc = r.xong && r.gio ? mocXong(r.xong, r.gio.luc) : r.xong;
    const dung = !!moc && dungHan(r.han, r.gio && gioHan(r.gio.loai, r.gio.id, r.han), moc);
    ra.push([r.cn, { contextLabel: null, ...x, urgency: 'normal', due: r.han, studentId: r.hv ?? null, studentName: r.ten ?? (r.ma ? `Lớp ${r.ma}` : ''), classId: r.lop, classCode: r.ma,
      khung: r.lop == null ? null : r.ft ? 'ft' : 'thuong', ownerId: r.owner, count: null, actionLabel: '', xong: r.xong ?? '', dung,
      ...(!dung && r.xong && r.xong <= r.han ? { xongGio: new Date(Date.parse(moc!) + 7 * 3_600_000).toISOString().slice(0, 16).replace('T', ' ') } : {}) }]);
  };
  const lopCua = (r: any) => ({ cn: r.cn_ as number, lop: r.lop ?? null, ma: r.ma ?? null, ft: r.ft ?? null, hv: r.hv ?? null, ten: r.ten ?? null });

  muc(() => {
  /* 1. Case: Xác nhận / Mô tả Case, Xác nhận PA, Thêm PA — một câu (Case của em chi nhánh: đi chỉ mục idx_student_branch). */
  for (const r of conn.prepare(
    `SELECT sc.id, sc.student_id AS hv, s.full_name AS ten, sc.owner_user_id AS owner, sc.han_xac_nhan, sc.detected_at, sc.created_at, sc.urgency, sc.sos_level, sc.kck, sc.han_them_pa,
            ${LA_CASE_SOS('sc')} AS sos, COALESCE(a.kind = 'mock', 0) AS mt,
            COALESCE(sc.mo_ta_luc, (SELECT MIN(m.occurred_on) FROM case_milestones m WHERE m.case_id = sc.id AND m.kind = 'xac_nhan_case')) AS mo_ta,
            EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary') AS co_mo_ta,
            (SELECT json_group_array(json_array(iv.id, iv.preset, iv.kind, iv.confirmed_at, iv.created_at)) FROM case_interventions iv WHERE iv.case_id = sc.id) AS pas, ${COT_LAN_THEM_PA},   -- mọi PA một lần đọc (tuPa)
            EXISTS (SELECT 1 FROM sos_case_history h WHERE h.case_id = sc.id AND h.field = 'chon_pa' AND (h.new_value NOT LIKE 'Giữ %' OR h.new_value LIKE '%Head duyệt%' OR h.new_value LIKE '%chốt theo GV%')) AS chon_pa,   -- N331: tên việc như lúc còn mở
            l.id AS lop, l.code AS ma, l.is_fast_track AS ft, s.branch_id AS cn_,
            a.attempt_no AS lan, a.kind AS loai_bai, CASE WHEN a.kind NOT IN ('mock', 'mtp', 'mt0') THEN (SELECT lb.bai_test FROM classes lb WHERE lb.id = a.class_id) END AS bai_test, sc.topic, ${tuanKnSql('a.id', 'sc.topic', '(SELECT rp.week_start FROM report_periods rp WHERE rp.id = a.planned_period_id)')} AS tuan_thi
       FROM sos_cases sc JOIN students s ON s.id = sc.student_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
       JOIN classes l ON l.id = COALESCE(a.class_id, ${lopEm('sc.student_id', 'NULL')})   -- lớp của lượt trước, như COT_CASE của Công việc
      WHERE ${CUA_HV} AND l.branch_id = s.branch_id AND sc.owner_user_id IS NOT NULL
        AND (sc.han_xac_nhan BETWEEN ?2 AND ?3 OR sc.han_them_pa BETWEEN ?2 AND ?3
          OR date(sc.created_at, '+7 hours') BETWEEN date(?2, '-7 day') AND ?3 OR sc.detected_at BETWEEN date(?2, '-7 day') AND ?3   -- Thêm PA: từ ngày tạo (N479); Case trước ngày lên bản từ ngày phát hiện
          OR EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.created_at >= date(?2, '-7 day')))   -- lần Thêm PA sau của Case cũ
        ${x ? `AND sc.id IN (SELECT o.id FROM sos_cases o WHERE o.owner_user_id IN (SELECT value FROM json_each(?6)) UNION SELECT value FROM json_each(?7))
        AND (sc.mo_ta_luc >= ?4 AND sc.mo_ta_luc < ?5
          OR EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND (iv.created_at >= ?4 AND iv.created_at < ?5 OR iv.confirmed_at >= ?4 AND iv.confirmed_at < ?5))
          OR sc.mo_ta_luc IS NULL AND EXISTS (SELECT 1 FROM case_milestones m WHERE m.case_id = sc.id AND m.kind = 'xac_nhan_case' AND m.occurred_on >= ?4 AND m.occurred_on < ?5))` : ''}`,
  ).all(jHv, c.tu, c.cuoi, ...(x ? [...tsXong, x.ai, JSON.stringify(x.khoa.flatMap((k) => /^(?:ghi_nhan_xet|cause|xnpa-case|support):(\d+)(?::\d+)?$/.exec(k)?.slice(1).map(Number) ?? []))] : [])) as any[]) {
    /* `caseSos` + mức SOS: dòng gộp như Công việc (Case SOS FT giữ từng dòng / gộp theo mức SOS). */
    const { xnpa, xnpaPa, paDau, coQc } = tuPa(r.pas);
    const ca = { href: duongHoSoHocVien(r.hv, { caseId: r.id }), caseSos: !!r.sos, sos: r.sos_level ?? null, caseId: r.id as number };
    /* v35 XM-A3 (PTA 08/12): Case đã xong vẫn ghi lượt · tuần · kỹ năng như khi đang làm (`mywork` dòng Case) — cột đã đọc, 0 câu thêm. */
    const bai = { contextLabel: tenBaiTu(r.bai_test, r.loai_bai, r.lan) ?? nhanDotNgan(r.loai_bai, r.lan), tuanThi: r.tuan_thi ?? null, kyNang: kyHieuKyNang(bangLop().get(r.lop)?.ct ?? null, r.topic ?? '') };
    if (r.sos) {
      them({ ...lopCua(r), owner: r.owner, han: r.han_xac_nhan, xong: r.mo_ta ? String(r.mo_ta).slice(0, 10) : null, daXong: !!r.co_mo_ta },
        { ...ca, ...bai, ...(r.mt && r.lan ? { luot: `mt:${r.lan}`, kn: r.topic ?? undefined } : {}), key: `${r.mt ? 'ghi_nhan_xet' : 'cause'}:${r.id}`, group: r.mt ? 'ghi_nhan_xet' : 'cause', tieuDe: r.mt ? 'Mô tả Case' : 'Xác nhận Case' });
      them({ ...lopCua(r), owner: r.owner, han: r.han_xac_nhan, xong: ngayTheoGioVN(xnpa) }, { ...ca, ...bai, paId: xnpaPa, key: `xnpa-case:${r.id}`, group: 'xac_nhan_pa', tieuDe: r.chon_pa ? 'Chọn PA' : 'Xác nhận PA' });
    }
    for (const [i, l] of lanThemPa({ ...r, co_qc: coQc, pa_dau: paDau }).entries()) them({ ...lopCua(r), owner: r.owner, ...l }, { ...ca, ...bai, key: khoaLanThemPa(r.id, i), group: 'no_plan', tieuDe: 'Thêm PA học thuật' });
  }

  });
  muc(() => {
  /* 2. Ghi Mini Test — người giữ như Công việc (`nguoiGiuMiniTest`: GVCN lớp đang học, không có thì chủ Case). */
  const mini = conn.prepare(
    `SELECT m.id, m.student_id AS hv, s.full_name AS ten, m.han, m.ghi_luc, m.nhom_bo_tro, l.id AS lop, l.code AS ma, l.is_fast_track AS ft, s.branch_id AS cn_,
            (SELECT MIN(sc.owner_user_id) FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro = m.nhom_bo_tro) AS chu,
            (SELECT iv.id || ':' || iv.case_id FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro = m.nhom_bo_tro AND sc.student_id = m.student_id ORDER BY iv.id DESC LIMIT 1) AS pa_case   -- XM-2: mở panel Case tại chỗ
       FROM mini_test m JOIN students s ON s.id = m.student_id LEFT JOIN classes l ON l.id = ${lopEm('m.student_id', 'NULL')}
      WHERE ${CUA_HV} AND m.ty_le IS NOT NULL AND m.ghi_luc IS NOT NULL AND m.han BETWEEN ? AND ?`,
  ).all(jHv, c.tu, c.cuoi) as any[];
  const giu = nguoiGiuMiniTest(mini.map((m) => ({ id: m.id, nhom: m.nhom_bo_tro, lop: m.lop ?? null, owner: m.chu ?? null, han: m.han, sid: m.hv })));
  for (const m of mini) them({ ...lopCua(m), owner: giu.get(m.id) ?? null, han: m.han, xong: ngayTheoGioVN(m.ghi_luc) },
    { key: `minitest:${m.id}`, group: 'mini_test', tieuDe: 'Ghi Mini Test', href: duongHoSoHocVien(m.hv),
      ...(m.pa_case ? { paId: Number(m.pa_case.split(':')[0]), caseId: Number(m.pa_case.split(':')[1]) } : {}) });

  });
  muc(() => {
  /* 3. Trao đổi với PH (TVV của em) — lần "đã báo" đầu. PHOI-HOP-V2: việc sau Meeting CX là loại việc riêng (`phoi_hop_tvv`, khớp Công việc). */
  for (const r of conn.prepare(
    `SELECT v.id, v.phoi_hop_id, ${LOAI_BP_SQL('v')} AS loai_bp, ${NHAN_BP_SQL('v')} AS nhan, (SELECT x.kind FROM sos_coordination_actions x WHERE x.id = v.phoi_hop_id) AS ph_kind,
            (SELECT a.attempt_no FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id WHERE x.id = v.phoi_hop_id) AS ph_luot, v.measure_id, (SELECT ${KHONG_NANG_SQL('m_')} FROM discipline_measures m_ WHERE m_.id = v.measure_id AND v.vi_pham_them IS NULL) AS chi_nhac, v.bao_lai_cua, v.student_id AS hv, s.full_name AS ten, COALESCE(v.phu_trach_id, s.consultant_user_id) AS owner, v.han, v.han_chon, v.tao_luc, l.id AS lop, l.code AS ma, l.is_fast_track AS ft, s.branch_id AS cn_,
            (SELECT MIN(x.ngay) FROM viec_bao_ph_lan x WHERE x.viec_id = v.id AND x.ket_qua = 'da_bao') AS xong,
            (SELECT x.ghi_luc FROM viec_bao_ph_lan x WHERE x.viec_id = v.id AND x.ket_qua = 'da_bao' ORDER BY x.ngay, x.id LIMIT 1) AS ghi_luc,
            CASE WHEN v.han_chon IS NULL THEN ${SU_KIEN_TAM_DUNG_SQL('v.student_id')} END AS dung   -- R1-L2: hạn như panel (Tạm dừng → Quay lại)
       FROM viec_bao_ph v JOIN students s ON s.id = v.student_id LEFT JOIN classes l ON l.id = ${lopEm('v.student_id', 'NULL')}
      WHERE ${CUA_HV} AND v.trang_thai = 'xong' AND COALESCE(v.han_chon, v.han) BETWEEN ? AND ?
        ${x ? `AND v.id IN (SELECT b.viec_id FROM viec_bao_ph_lan b WHERE b.ket_qua = 'da_bao'${xongTrong('b.ngay')})
        AND (COALESCE(v.phu_trach_id, s.consultant_user_id) ${CN_IN} OR v.id ${CN_IN})` : ''} ORDER BY v.id`,
  ).all(jHv, c.tu, c.cuoi, ...tsXong, ...tsAi(/^bao-ph:(\d+)$/)) as any[]) {
    them({ ...lopCua(r), owner: r.owner, han: hanBaoPhHieuLuc(r.han, r.loai_bp, khoangTuSuKien(r.dung), r.han_chon, r.tao_luc), xong: r.xong ? String(r.xong).slice(0, 10) : null, gio: { loai: 'bao_ph', id: r.id, luc: r.ghi_luc } },
      /* rà #2233 vòng 2 P2 (3): nhãn theo nguồn thật — Meeting CX · Trao đổi gia đình (Phối hợp SOS) · kết quả Progress / Final (Trao đổi với PH). */
      /* TUYEN-2 (rà PTA #2273 P2-1): Trao đổi gia đình cùng nhóm Trao đổi với PH như Công việc (`laViecTvvBaoPh`) — chỉ Trao đổi với PH sau Meeting còn nhóm riêng. */
      r.phoi_hop_id != null && !laViecTvvBaoPh(r.ph_kind ?? '')
        /* N238: `viecId` — việc đã xong mở CÙNG panel Trao đổi với PH (tuyến của lượt) như lúc làm, không lưới lớp chỉ còn việc đang mở. */
        ? { key: `bao-ph:${r.id}`, group: 'phoi_hop_tvv', viecId: r.id, tieuDe: 'Trao đổi với PH · Meeting CX/GĐCN với HV',   // PR-85: một tên ở Công việc, panel, Đã hoàn thành
            href: duongHoSoHocVien(r.hv, { tab: 'y-thuc', sub: 'phoi-hop' }) }
        /* N126 ⑰b: MỌI nhánh ghi "về gì" cùng hàm Công việc (`veGiBaoPh`) — SOS có lượt, vi phạm có bậc, tình hình / chuyển lớp theo nhãn máy ghi. */
        : { key: `bao-ph:${r.id}`, group: 'bao_ph_yt', viecId: r.id, tieuDe: `Trao đổi với PH · ${veGiBaoPh({ phKind: r.ph_kind, phLuot: r.ph_luot, nhan: r.nhan, viPham: r.measure_id != null || r.bao_lai_cua != null })}`, ...(r.chi_nhac ? { chiNhac: true as const } : {}),   // N524 ②
          href: duongHoSoHocVien(r.hv, r.phoi_hop_id != null ? { tab: 'y-thuc', sub: 'phoi-hop' } : { tab: 'y-thuc' }) });
  }

  });
  muc(() => {
  /* 4. Chọn bước tiếp (TVV của em) — hạn tính lại như lúc chờ (`buoc_tiep` = NULL). */
  for (const r of conn.prepare(
    /* LPB-1 (rà PTA #2280 P1-2): như Trao đổi với PH — người được giao (khung `viec_buoc_tiep`) thắng TVV, hạn đặt tay thắng hạn sau thi. */
    `SELECT c.id, c.student_id AS hv, s.full_name AS ten, COALESCE(kb.phu_trach_id, s.consultant_user_id) AS owner, kb.han_chon, ${COT_SAU_THI}, ${NGAY_CO_KQ} AS ngay_kq_dau, c.buoc_tiep_luc,
            ${khiCoGio('buoc_tiep', 'c.id', "(SELECT MAX(j.created_at) FROM journey_events j WHERE j.cycle_id = c.id AND j.event_type = 'buoc_tiep' AND j.event_date = substr(c.buoc_tiep_luc, 1, 10))")} AS luc,   -- khung viec_buoc_tiep đóng lúc quét ngày, không phải lúc chọn
            l.id AS lop, l.code AS ma, l.is_fast_track AS ft, s.branch_id AS cn_
       FROM learning_cycles c JOIN students s ON s.id = c.student_id LEFT JOIN report_periods ep ON ep.id = c.exam_period_id
       LEFT JOIN viec_buoc_tiep kb ON kb.id = c.id AND kb.trang_thai != 'bo' AND substr(c.buoc_tiep_luc, 1, 10) >= date(kb.tao_luc, '+7 hours') AND (kb.xong_luc IS NULL OR substr(c.buoc_tiep_luc, 1, 10) <= date(kb.xong_luc, '+7 hours'))   -- rà #2280 P1-B: đúng đợt
       LEFT JOIN classes l ON l.id = ${lopEm('c.student_id', 'NULL')}
      WHERE ${CUA_HV} AND c.buoc_tiep IS NOT NULL AND c.buoc_tiep_luc >= date(?, '-60 day')
        AND NOT (c.buoc_tiep = 'hoc_tiep' AND json_extract(c.buoc_tiep_json, '$.hocTiep') IS NOT NULL)${xongTrong('c.buoc_tiep_luc')}${cuaAi('COALESCE(kb.phu_trach_id, s.consultant_user_id)', 'c.id')}`,   /* N216: Học tiếp đã vào lịch sử thi — dòng của lần đó ở mục 9b */
  ).all(jHv, c.tu, ...tsXong, ...tsAi(/^buoc_tiep:(\d+)$/)) as any[]) {
    const han = r.han_chon ?? trangThaiSauThi({ ...r, buoc_tiep: null, ngay_kq: r.ngay_kq_dau }, c.homNay).han;
    them({ ...lopCua(r), owner: r.owner, han, xong: r.buoc_tiep_luc ? String(r.buoc_tiep_luc).slice(0, 10) : null, gio: { loai: 'buoc_tiep', id: r.id, luc: r.luc } },
      { key: `buoc_tiep:${r.id}`, group: 'buoc_tiep', tieuDe: 'Chọn bước tiếp', href: duongHoSoHocVien(r.hv, { buocTiep: r.id }), khungViec: { loai: 'buoc_tiep', id: r.id } });   // N251 ②: cùng khung dòng đang mở
  }

  });
  muc(() => {
  /* 5. Bàn giao — GVCN (lệnh) · GVBM (lệnh × môn) · đổi GV; lớp nguồn, người giữ theo phân công lúc hạn (GVBM: lúc TẠO lệnh — N83, như `viecBanGiao`).
   *    Câu Writing chung cũ (`mon = 'writing'`, trước tách W1 / W2) do GV tự ghi → tính cho người ghi, không cho GV W phân công sau cùng (chủ SP 07/11). */
  for (const r of conn.prepare(
    /* LPB-1 (rà PTA #2280 P1-2): khung Bàn giao (lớp nguồn · lớp × môn · đổi GV) — người được giao thắng người theo phân công, hạn đặt tay thắng hạn luật. */
    `${x ? 'SELECT * FROM (' : ''}SELECT 'gvcn' AS loai, k.id AS id, k.id AS lenh, COALESCE(${HAN_TAY_BG_SQL('ban_giao', 'kg', 'k')}, k.han_gvcn) AS han, k.xac_nhan_luc AS xong, COALESCE(kg.phu_trach_id, ${gvLop('k.lop_nguon_id', 'k.han_gvcn', null)}) AS owner,
            l.id AS lop, l.code AS ma, l.is_fast_track AS ft, NULL AS mon, l.branch_id AS cn_, (SELECT MIN(y.id) FROM lenh_chuyen_lop y WHERE y.lop_nguon_id = k.lop_nguon_id AND y.ngay_ra_lenh = k.ngay_ra_lenh) AS neo, CASE WHEN kg.id IS NOT NULL AND NOT ${CO_LAN_SAU} THEN kg.id END AS kh,
            k.student_id AS hv, (SELECT s.full_name FROM students s WHERE s.id = k.student_id) AS ten, (SELECT d.code FROM classes d WHERE d.id = k.lop_dich_id) AS dich
       FROM lenh_chuyen_lop k JOIN classes l ON l.id = k.lop_nguon_id LEFT JOIN viec_ban_giao kg ON kg.id = k.lop_nguon_id AND kg.trang_thai != 'bo'
         AND k.xac_nhan_luc >= kg.tao_luc AND (kg.xong_luc IS NULL OR k.xac_nhan_luc <= kg.xong_luc)   -- rà #2280 P1-B (cùng mốc nghiệp vụ mocNghiepVu, so tới giờ): dòng khung dùng lại cho đợt sau — chỉ quyết định chuyển lớp xác nhận trong đợt của dòng
      WHERE ${CUA_LOP} AND k.xac_nhan_luc IS NOT NULL AND COALESCE(${HAN_TAY_BG_SQL('ban_giao', 'kg', 'k')}, k.han_gvcn) BETWEEN ? AND ?${xongTrong('k.xac_nhan_luc')}
     UNION ALL
     SELECT 'gvbm', b.id, k.id, COALESCE(${HAN_TAY_BG_SQL('ban_giao_mon', 'km', 'k')}, k.han_gvbm), b.ghi_luc,
            COALESCE(km.phu_trach_id, CASE WHEN b.mon = 'writing' AND b.dien_thay = 0 THEN b.nguoi_ghi ELSE ${gvLop('k.lop_nguon_id', 'k.ngay_ra_lenh', 'b.mon')} END), l.id, l.code, l.is_fast_track, b.mon, l.branch_id, (SELECT MIN(y.id) FROM lenh_chuyen_lop y WHERE y.lop_nguon_id = k.lop_nguon_id AND y.ngay_ra_lenh = k.ngay_ra_lenh), CASE WHEN km.id IS NOT NULL AND NOT ${CO_LAN_SAU} THEN km.id END,
            k.student_id, (SELECT s.full_name FROM students s WHERE s.id = k.student_id), (SELECT d.code FROM classes d WHERE d.id = k.lop_dich_id)
       FROM ban_giao_mon b JOIN lenh_chuyen_lop k ON k.id = b.lenh_id JOIN classes l ON l.id = k.lop_nguon_id
       LEFT JOIN viec_ban_giao_mon km ON km.lop_id = k.lop_nguon_id AND km.mon = b.mon AND km.trang_thai != 'bo'
         AND b.ghi_luc >= km.tao_luc AND (km.xong_luc IS NULL OR b.ghi_luc <= km.xong_luc)
      WHERE ${CUA_LOP} AND b.lam_lai = 0 AND COALESCE(${HAN_TAY_BG_SQL('ban_giao_mon', 'km', 'k')}, k.han_gvbm) BETWEEN ? AND ?${xongTrong('b.ghi_luc')}
     UNION ALL
     SELECT 'gv', g.id, NULL, COALESCE(g.han_chon, g.han), g.xong_luc, COALESCE(g.phu_trach_id, g.nguoi_lam), l.id, l.code, l.is_fast_track, NULL, l.branch_id, NULL, g.id, NULL, NULL, NULL
       FROM ban_giao_gv g JOIN classes l ON l.id = g.class_id
      WHERE ${CUA_LOP} AND g.trang_thai = 'xong' AND COALESCE(g.han_chon, g.han) BETWEEN ? AND ?${xongTrong('g.xong_luc')}${x ? `) WHERE owner ${CN_IN} OR loai || ':' || id ${CN_IN}` : ''}`,
  ).all(...[1, 2, 3].flatMap(() => [jLop, c.tu, c.cuoi, ...tsXong]), ...tsAi(/^ban-giao-xong:(\w+:\d+)/)) as any[]) {
    them({ ...lopCua(r), owner: r.owner, han: r.han, xong: ngayTheoGioVN(r.xong), ...(r.kh ? { gio: { loai: KHUNG_BG[r.loai as 'gvcn' | 'gvbm' | 'gv'], id: r.kh, luc: r.xong } } : {}) },   // PR-61 ②: Chuyển lớp (GVCN · GVBM) có tên HV như dòng đang mở; đổi GV giữ "Lớp …"
      { key: `ban-giao-xong:${r.loai}:${r.id}${r.mon ? `:${r.mon}` : ''}`, contextLabel: r.dich ? `→ ${r.dich}` : null, group: 'ban_giao', tieuDe: r.loai === 'gvbm' && r.mon ? `Bàn giao môn ${skillShort(r.mon)}` : r.loai === 'gv' ? 'Bàn giao đổi GV' : 'Bàn giao', href: `/hoc-vien/lop/${r.lop}`, lenhId: r.lenh ?? null, neoLo: r.neo ?? null,
        /* N251 ②: khung việc của đợt (chỉ khi khung khớp đợt — `kh` null = đợt không có dòng khung) — panel bọc cùng khung dòng đang mở. */
        ...(r.kh ? { khungViec: { loai: KHUNG_BG[r.loai as 'gvcn' | 'gvbm' | 'gv'], id: r.kh as number } } : {}) });
  }

  });
  muc(() => {
  /* 6. Xử lý vi phạm bắt buộc (GVCN lớp lúc ghi, theo phân công lúc hạn) — một lần phản hồi (em × ngày phản hồi) một việc, hạn sớm nhất. */
  for (const r of conn.prepare(
    /* N238 (chủ SP 17/12): lần xử lý của đợt — lần còn hiệu lực mới nhất, không thì lần đã thu hồi; "Không xử lý" không có lần (NULL). Cùng câu. */
    `SELECT v.student_id AS hv, s.full_name AS ten, v.phan_hoi_ngay AS xong, MIN(v.han_xu_ly) AS han, ${gvLop('v.class_id', 'v.phan_hoi_ngay', null)} AS owner,
            l.id AS lop, l.code AS ma, l.is_fast_track AS ft, l.branch_id AS cn_,
            COALESCE(MAX(CASE WHEN m.status NOT IN ('nhap', 'rut', 'thu_hoi') THEN m.id END), MAX(CASE WHEN m.status NOT IN ('nhap', 'rut') THEN m.id END)) AS lan, group_concat(DISTINCT v.id) AS vps,
            MIN(${khiCoGio('xu_ly', 'v.student_id', `COALESCE(${nhatKyNgay("al.entity_type = 'discipline_measure' AND al.action IN ('discipline.handle', 'discipline.propose', 'discipline.apply') AND al.entity_id = m.id", 'v.phan_hoi_ngay')},
              ${nhatKyNgay("al.entity_type = 'violation' AND al.action = 'violation.khong_xu_ly' AND al.entity_id = v.id", 'v.phan_hoi_ngay')}, ${nhatKyNgay("al.entity_type = 'student' AND al.action = 'violation.ghi_nhan' AND al.entity_id = v.student_id", 'v.phan_hoi_ngay')})`)}) AS luc
       FROM violations v JOIN students s ON s.id = v.student_id JOIN classes l ON l.id = v.class_id
       LEFT JOIN measure_violations mv ON mv.violation_id = v.id LEFT JOIN discipline_measures m ON m.id = mv.measure_id
      WHERE ${CUA_LOP} AND v.phan_hoi_ngay IS NOT NULL AND v.han_xu_ly BETWEEN ? AND ?${xongTrong('v.phan_hoi_ngay')}
      GROUP BY v.student_id, v.phan_hoi_ngay, v.class_id`,
  ).all(jLop, c.tu, c.cuoi, ...tsXong) as any[]) {
    them({ ...lopCua(r), owner: r.owner, han: r.han, xong: String(r.xong).slice(0, 10), gio: { loai: 'xu_ly', id: r.hv, luc: r.luc } },
      { key: `yt-xong:${r.hv}:${r.xong}`, group: 'yt_xu_ly', tieuDe: 'Xử lý vi phạm', href: duongHoSoHocVien(r.hv, { tab: 'y-thuc' }), lanXuLy: r.lan ?? null, ...(r.lan ? {} : { vpIds: String(r.vps).split(',').map(Number) }) });
  }

  });
  muc(() => {
  /* L24 XM 9: dòng có tên HV + MT# của hành động (Lưu trữ gộp theo HV rồi MT#); `hv` vẫn null — sổ nghĩa vụ giữ đơn vị lớp. Cùng một câu. */
  /* 7. Phối hợp SOS — có hạn theo `hanPhoiHop`; GVCN lớp em đang học. Rà #2387: việc XONG trước mốc N91 (ngày lên bản — giá trị `KHOA_N91`; chưa migrate = luật cũ)
     giữ luật + khoá cũ (chỉ Meeting / cấu hình có hạn, đơn vị lớp × hạn) → lịch sử sổ nghĩa vụ không nhảy. */
  /* Tuyến quá hạn PR-B (rà #2505 (1)(2)): việc xong TRƯỚC mốc PR-B (ngày lên bản — `KHOA_QUA_HAN_CHUNG`; DB mới '' = không có việc cũ) giữ luật cũ: hạn + 5 và Meeting
     CX/GĐCN là việc GVCN; SAU mốc: hạn + 4, Meeting CX/GĐCN là khung (hai phần Meeting — mục 8 — đã tính, không đếm trùng). Hai mốc MỘT câu. */
  const { mocN91, mocB, mocYt3 } = mocLuat();
  /* PR-68 (BAOPH-0): bước TVV báo PH chỉ là NGUỒN — việc là `viec_bao_ph` của TVV (mục Trao đổi với PH), không vào Đã hoàn thành của GVCN. */
  const maPh = maViecCoHan().filter((k) => !laViecTvvBaoPh(k));
  for (const r of conn.prepare(
    `SELECT x.id, x.student_id, x.kind, x.custom_name, x.created_at, x.han_chon, x.pb_moc, ${XONG_PH} AS xong, x.phu_trach_id AS giao, s.full_name AS ten, a.attempt_no AS mt_, l.id AS lop, l.code AS ma, l.is_fast_track AS ft, s.branch_id AS cn_,
            ${gvLop('l.id', XONG_PH, null)} AS owner, CASE WHEN x.status = 'removed' THEN x.removed_by END AS bam,
            CASE WHEN x.status = 'removed' THEN x.removed_at ELSE ${khiCoGio('phoi_hop', 'x.id', nhatKyNgay("al.entity_type = 'sos_coordination_action' AND al.action = 'sos_coordination.confirm' AND al.entity_id = x.id AND json_extract(al.before_json, '$.status') IS NOT 'done'", 'x.performed_on'))} END AS luc   -- lần bấm Hoàn thành; sửa ghi chú sau khi xong (trước = done) không tính
       FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id LEFT JOIN assessment_attempts a ON a.id = x.attempt_id
       JOIN classes l ON l.id = ${lopEm('x.student_id', 'a.class_id')}
      WHERE ${CUA_HV} AND (x.status = 'done' AND x.performed_on IS NOT NULL OR x.status = 'removed' AND x.remove_reason_code = 'system_theo_cha') AND x.kind IN (${maPh.map(() => '?').join(',')})
        AND COALESCE(x.han_chon, substr(x.created_at, 1, 10)) BETWEEN date(?, ?) AND ?${xongTrong(XONG_PH)}`,
  ).all(jHv, ...maPh, c.tu, `-${Math.max(10, hanViecLonNhat() + 5)} day`, c.cuoi, ...tsXong) as any[]) {
    /* CAU-HINH-CASE-SOS: việc có hạn theo bản chụp của dòng (bản gốc: chỉ Meeting CX, 5 ngày → cửa sổ 10 như cũ; Quản trị đặt hạn dài → cửa sổ theo hạn). */
    const cu = String(r.xong).slice(0, 10) < mocN91;
    const cuB = String(r.xong).slice(0, 10) < mocB;
    if (!cuB && laMeetingCx(r.kind)) continue;   // PR-B: khung Meeting — phần Meeting (mục 8) là việc
    const han = hanPhoiHop(r.kind, r.created_at, r.han_chon, r.pb_moc ?? null, cu, cuB);
    if (!han) continue;
    /* GV-1 (N58): việc đã giao — đơn vị riêng theo hành động (khớp dòng mở `phoi_hop_viec:`), đứng tên người được giao. */
    /* YT-3 (rà PTA (1)): từ mốc YT-3 mọi việc con là MỘT việc theo hành động — khoá xong = khoá mở `phoi_hop_viec:{id}` (khoaDonVi), không còn lớp × việc × hạn. */
    if (r.giao || r.bam || String(r.xong).slice(0, 10) >= mocYt3) {
      const tenB = r.kind === 'other' && r.custom_name ? r.custom_name : tenViec(r.kind, r.pb_moc ?? null);   // PR-68: tiêu đề = tên lúc mở (dòng Đang làm); contextLabel giữ MT# (Lưu trữ gộp HV → MT#, L24 XM 9)
      /* N238: một việc con của MỘT em → mở lại cùng panel lúc làm (`phoi_hop_viec`: thẻ của em + Tuyến của lượt; panel đọc lớp `includeDone=1`), không lưới lớp chỉ còn việc đang mở. `hv` null: sổ nghĩa vụ giữ đơn vị (N91-9). */
      them({ ...lopCua(r), hv: null, owner: r.giao ?? r.owner ?? r.bam, han, xong: String(r.xong).slice(0, 10), gio: { loai: 'phoi_hop', id: r.id, luc: r.luc } },
        { key: `phoi-hop-giao-xong:${r.id}`, group: 'phoi_hop_sos', viecId: r.id, hvXem: r.student_id, nguoiBam: r.bam ?? null, tieuDe: `${tenB} · ${r.ten}`, contextLabel: r.mt_ ? `MT${r.mt_}` : null, href: `/hoc-vien/lop/${r.lop}?tab=y-thuc&sub=phoi-hop` });
      continue;
    }
    them({ ...lopCua(r), hv: null, owner: r.owner, han, xong: String(r.xong).slice(0, 10) },
      { contextLabel: r.mt_ ? `MT${r.mt_}` : null, key: cu ? `phoi-hop-xong:${r.id}` : `phoi-hop-xong:${r.id}:${r.kind === 'other' ? `other:${encodeURIComponent(r.custom_name ?? '')}` : r.kind}`, group: 'phoi_hop_sos', tieuDe: 'Phối hợp SOS', href: `/hoc-vien/lop/${r.lop}?tab=y-thuc&sub=phoi-hop` });
  }
  });
  muc(() => {
  const { mocN91 } = mocLuat();
  /*
   * 8. N92 (chủ SP 30/11): mọi việc có hạn + một người — Vi phạm bị trả lại (N278 ②: bỏ Đã thực hiện — Head duyệt là xong) · Tình hình học tập (GVCN trả lời) · Xếp lịch họp ·
   * Kết quả meeting · Nhận thông tin. Hạn hiệu lực (hạn đặt tay thắng hạn luật — N34 ③) + người giữ như dòng Công việc (người được giao → người theo luật). MỘT câu.
   */
  for (const r of conn.prepare(
    `SELECT 'tl' AS l, t.id AS id, t.student_id AS hv, s.full_name AS ten, COALESCE(t.phu_trach_id, t.nguoi_nhan) AS owner, t.han_chon AS han_chon, t.han AS han, t.xong_luc AS xong,
            NULL AS moc, t.xong_boi AS phan, s.branch_id AS cn_, l.id AS lop, l.code AS ma, l.is_fast_track AS ft, l.branch_id AS lop_cn, NULL AS ph
       FROM vi_pham_tra_lai t JOIN students s ON s.id = t.student_id LEFT JOIN classes l ON l.id = ${lopEm('t.student_id', 'NULL')}
      WHERE ${CUA_HV} AND t.trang_thai = 'xong' AND COALESCE(t.han_chon, t.han) BETWEEN ? AND ?
     UNION ALL
     SELECT 'th', t.id, t.student_id, s.full_name, COALESCE(t.phu_trach_id, ${gvLop('l.id', 't.han', null)}), NULL, t.han, t.tra_loi_luc, NULL, NULL, s.branch_id, l.id, l.code, l.is_fast_track, l.branch_id, NULL
       FROM tinh_hinh_hoc_tap t JOIN students s ON s.id = t.student_id LEFT JOIN classes l ON l.id = ${lopEm('t.student_id', 't.class_id')}
      WHERE ${CUA_HV} AND t.chieu = 'tvv_gvcn' AND t.trang_thai = 'xong' AND t.han BETWEEN ? AND ?
     UNION ALL
     SELECT 'mp', mp.id, mp.student_id, s.full_name, COALESCE(mp.phu_trach_id, mp.nguoi_luat, CASE WHEN mp.phan = 'xep_lich' THEN s.consultant_user_id END), mp.han_chon, NULL, mp.xong_luc, CASE WHEN substr(mp.xong_luc, 1, 10) < ? THEN COALESCE(x.performed_on, mp.tao_luc) ELSE mp.tao_luc END, mp.phan, s.branch_id, l.id, l.code, l.is_fast_track, l.branch_id, COALESCE(mp.phoi_hop_id, -mp.xu_ly_id)   -- N282: âm = lần xử lý vi phạm (giữ số cột)
       FROM meeting_phan mp LEFT JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id JOIN students s ON s.id = mp.student_id LEFT JOIN classes l ON l.id = ${lopEm('mp.student_id', 'NULL')}   -- N282: phần Meeting vi phạm không có dòng phối hợp
      WHERE ${CUA_HV} AND mp.trang_thai = 'xong' AND mp.xong_luc >= date(?, '-60 day')
     UNION ALL
     SELECT 'nt', v.id, NULL, NULL, COALESCE(v.phu_trach_id, v.nguoi_luat), v.han_chon, v.han, v.xong_luc, NULL, v.loai, v.branch_id, c.id, c.code, c.is_fast_track, c.branch_id, NULL
       FROM viec_nhan_tin v JOIN classes c ON c.id = v.class_id
      WHERE ${c.lop ? 'c.id' : 'v.branch_id'} ${CN_IN} AND v.trang_thai = 'xong' AND COALESCE(v.han_chon, v.han) BETWEEN ? AND ?`,
  ).all(jHv, c.tu, c.cuoi, jHv, c.tu, c.cuoi, mocN91, jHv, c.tu, jLop, c.tu, c.cuoi) as any[]) {   // mốc N91: phần Meeting xong trước — hạn từ ngày GVCN xác nhận như cũ
    const ngay = (s: string | null | undefined) => (s ? (/^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ngayTheoGioVN(s)) : null);
    const han = r.l === 'mp' ? r.han_chon ?? hanPhanMeeting(r.phan, ngay(r.moc) ?? c.homNay, r.ph < 0)
      : r.han_chon ?? r.han;
    /* Không ai theo luật (em không GVCN · phần Meeting không BPXL / CX): MỘT Head (`headCua`) của chi nhánh HIỆN TẠI của em — lớp đang học, không có → hồ sơ
       (như Công việc `viecHoiTinhHinhCuaToi` / `viecGiaoChoToi`, Tuyến `CHI_NHANH_EM`). */
    const owner = r.owner ?? (r.l === 'th' || r.l === 'mp' ? headCua(r.lop_cn ?? r.cn_) : null);
    const x = r.l === 'tl' ? { key: `yt_tra_lai:${r.id}`, group: 'yt_tra_lai', nguoiBam: r.phan ?? null /* TVV báo PH / máy khép yêu cầu thay GV: "Hoàn thành · người làm" */, tieuDe: 'Vi phạm bị trả lại', href: duongHoSoHocVien(r.hv, { tab: 'y-thuc' }) }
      : r.l === 'th' ? { key: `yt_hoi_tinh_hinh:${r.id}`, group: 'yt_hoi_tinh_hinh', tieuDe: 'Tình hình học tập', href: duongHoSoHocVien(r.hv, { tab: 'y-thuc' }) }
      : r.l === 'mp' ? { key: `${r.phan === 'xep_lich' ? 'meeting_xep_lich' : 'meeting_ket_qua'}:${r.id}`, group: r.phan === 'xep_lich' ? 'meeting_xep_lich' : 'meeting_ket_qua',
          tieuDe: tenHop(r.phan, r.ph < 0), ...(r.ph < 0 ? { xuLyId: -r.ph } : { phoiHopId: r.ph }) /* panel Meeting tại chỗ (lamTaiCho) */, href: duongHoSoHocVien(r.hv, r.ph < 0 ? { tab: 'y-thuc' } : { tab: 'y-thuc', sub: 'phoi-hop' }) }
      : { key: `nhan_tin:${r.id}`, group: 'nhan_tin', tieuDe: 'Nhận thông tin', href: `/cong-viec?viec=nhan_tin:${r.id}` };
    them({ ...lopCua(r), hv: r.hv ?? null, ten: r.ten ?? null, owner, han, xong: ngay(r.xong), gio: { loai: GIO_N92[r.l as keyof typeof GIO_N92], id: r.id, luc: r.xong } }, x);
  }

  });
  muc(() => {
  /*
   * 9. Tuyến quá hạn PR-B (rà #2505 (5)): KQ thi thật (người được giao → TVV của em; xong = ngày có KQ; hạn `hanKqThiThat`) · Khai bậc HV cũ THEO EM (GVCN lớp em lúc khai;
   *    xong = ngày khai; hạn 7 ngày từ ngày tạo hồ sơ, em có trước lúc lên bản → không sớm hơn 7 ngày từ ngày lên bản). Cùng khoá với dòng mở. Một câu.
   */
  for (const r of conn.prepare(
    `SELECT 'tt' AS l, c.id AS id, c.student_id AS hv, s.full_name AS ten, COALESCE(v.phu_trach_id, s.consultant_user_id) AS owner, v.han_chon, ${COT_SAU_THI}, ${NGAY_CO_KQ} AS xong_kq,
            ${khiCoGio('thi_that', 'c.id', ngayCoKq('c', 'created_at'))} AS luc, NULL AS tao, NULL AS khai, l.id AS lop, l.code AS ma, l.is_fast_track AS ft, s.branch_id AS cn_
       FROM learning_cycles c JOIN students s ON s.id = c.student_id LEFT JOIN report_periods ep ON ep.id = c.exam_period_id LEFT JOIN viec_thi_that v ON v.id = c.id
       LEFT JOIN classes l ON l.id = ${lopEm('c.student_id', 'NULL')}
      WHERE ${CUA_HV} AND c.route IS NOT NULL AND COALESCE(c.thi_that_ngay, c.exam_date, c.ended_at) >= date(?, '-14 day') AND COALESCE(c.thi_that_ngay, c.exam_date, c.ended_at) <= ?${cuaAi('COALESCE(v.phu_trach_id, s.consultant_user_id)', 'c.id')}`,
  ).all(jHv, c.tu, c.cuoi, ...tsAi(/^thi_that:(\d+)$/)) as any[]) {
    const st = trangThaiSauThi({ ...r, ngay_kq: r.xong_kq }, c.homNay);
    if (!r.xong_kq || !st.ngayThi) continue;
    them({ ...lopCua(r), owner: r.owner, han: hanKqThiThat(st.ngayThi, r.han_chon), xong: String(r.xong_kq).slice(0, 10), gio: { loai: 'thi_that', id: r.id, luc: r.luc } },
      { key: `thi_that:${r.id}`, group: 'thi_that', tieuDe: 'Cập nhật kết quả thi thật', href: duongHoSoHocVien(r.hv, { loTrinh: r.id, viec: 'thi-that' }), khungViec: { loai: 'thi_that', id: r.id } });
  }
  });
  muc(() => {
  /*
   * 9b. N216 (chủ SP 13/12, N219 A4): LẦN THI TRƯỚC của lộ trình Học tiếp — Học tiếp xoá cột lộ trình (bản chụp `thi_that_lich_su.cot_json`), việc đã xong của lần đó
   *     (KQ thi thật · Chọn bước tiếp = Học tiếp) đọc từ lịch sử, không mất. Xong KQ = mốc "Kết quả thi thật" đầu tiên giữa lần chọn trước và lần này; xong Bước tiếp = ngày chọn.
   *     Khoá `…:{lộ trình}@{dòng lịch sử}` (khác dòng đang mở; `soCuaKhoa` không mở tại chỗ → đi hồ sơ). Một câu cho mọi chi nhánh.
   *     Đợt 54 (N517 ⑦): hạn đặt tay + giờ hạn đọc từ khung của đúng đợt đó, xong sau giờ hạn là trễ; khung đã sang đợt sau thì về hạn luật.
   *     ponytail: người giữ = TVV của em (bỏ người được giao của khung lần đó) — đọc khung theo đợt nếu chủ SP báo lệch.
   */
  const hanDot = (b: string, id: string, xong: string) => `(SELECT kb.han_chon FROM ${b} kb WHERE kb.id = ${id} AND kb.trang_thai != 'bo' AND ${xong} >= date(kb.tao_luc, '+7 hours') AND (kb.xong_luc IS NULL OR ${xong} <= date(kb.xong_luc, '+7 hours')))`;
  for (const r of conn.prepare(
    `SELECT x.*, ${hanDot('viec_thi_that', 'x.id', 'x.xong_kq')} AS han_tt,
            ${khiCoGio('thi_that', 'x.id', "(SELECT MIN(j.created_at) FROM journey_events j WHERE j.cycle_id = x.id AND j.event_type = 'cycle_outcome' AND j.event_date = x.xong_kq)")} AS luc_tt
       FROM (SELECT h.id AS h, h.cycle_id AS id, h.created_at AS luc, ${hanDot('viec_buoc_tiep', 'h.cycle_id', 'h.chon_luc')} AS han_bt, h.student_id AS hv, s.full_name AS ten, s.consultant_user_id AS owner, h.cot_json, h.chon_luc, json_extract(h.cot_json, '$._huyChon') AS huy, c.ended_at, ep.week_start AS exam_week,
            (SELECT MIN(j.event_date) FROM journey_events j WHERE j.student_id = h.student_id AND j.cycle_id = h.cycle_id AND j.event_type = 'cycle_outcome'
               AND j.event_date > COALESCE((SELECT MAX(h2.chon_luc) FROM thi_that_lich_su h2 WHERE h2.cycle_id = h.cycle_id AND h2.id < h.id), '') AND j.event_date <= h.chon_luc) AS xong_kq,
            l.id AS lop, l.code AS ma, l.is_fast_track AS ft, s.branch_id AS cn_
       FROM thi_that_lich_su h JOIN students s ON s.id = h.student_id JOIN learning_cycles c ON c.id = h.cycle_id
       LEFT JOIN report_periods ep ON ep.id = json_extract(h.cot_json, '$.exam_period_id')
       LEFT JOIN classes l ON l.id = ${lopEm('h.student_id', 'h.class_id')}
      WHERE ${CUA_HV} AND h.chon_luc >= date(?, '-60 day')) x`,
  ).all(jHv, c.tu) as any[]) {
    const st = trangThaiSauThi({ ...JSON.parse(r.cot_json), ended_at: r.ended_at, exam_week: r.exam_week, buoc_tiep: null, ngay_kq: r.xong_kq }, c.homNay);
    const ho = { loTrinh: r.id };
    if (r.xong_kq && st.ngayThi) them({ ...lopCua(r), owner: r.owner, han: hanKqThiThat(st.ngayThi, r.han_tt), xong: String(r.xong_kq).slice(0, 10), gio: { loai: 'thi_that', id: r.id, luc: r.luc_tt } },
      { key: `thi_that:${r.id}@${r.h}`, group: 'thi_that', tieuDe: 'Cập nhật kết quả thi thật', href: duongHoSoHocVien(r.hv, ho) });
    if (!r.huy) them({ ...lopCua(r), owner: r.owner, han: r.han_bt ?? st.han, xong: String(r.chon_luc).slice(0, 10), gio: { loai: 'buoc_tiep', id: r.id, luc: r.luc } },   // Học tiếp đã Hoàn tác (giữ KQ lần sau): chỉ còn KQ
      { key: `buoc_tiep:${r.id}@${r.h}`, group: 'buoc_tiep', tieuDe: 'Chọn bước tiếp', href: duongHoSoHocVien(r.hv, ho) });
  }
  });
  muc(() => {
  const { mocB } = mocLuat();
  for (const r of conn.prepare(
    `SELECT k.hv, s.full_name AS ten, substr(s.created_at, 1, 10) AS tao, k.khai, ${gvLop('l.id', 'k.khai', null)} AS owner,
            l.id AS lop, l.code AS ma, l.is_fast_track AS ft, s.branch_id AS cn_
       FROM (SELECT student_id AS hv, substr(MIN(khai_luc), 1, 10) AS khai FROM y_thuc_khai_bac WHERE sua_luc IS NOT '2000-01-01T00:00:00.000Z' GROUP BY student_id) k JOIN students s ON s.id = k.hv
       LEFT JOIN classes l ON l.id = ${lopEm('k.hv', 'NULL')}
      WHERE ${CUA_HV} AND (substr(s.created_at, 1, 10) BETWEEN date(?, '-7 day') AND ? OR substr(s.created_at, 1, 10) < ?) AND ${HV_TUNG_HOC_SQL('s')}${xongTrong('k.khai')}`,
  ).all(jHv, c.tu, c.cuoi, mocB !== '9999-12-31' ? mocB : '', ...tsXong) as any[]) {
    if (r.tao < tuNgayKhaiBac(r.khai)) continue;   // như dòng mở: chỉ em là việc Khai bậc lúc khai (cửa sổ / mốc `MOC_KHAI_BAC`)
    const lenB = mocB !== '9999-12-31' && mocB && r.tao < mocB ? hanTheoNgay(mocB, HAN_KHAI_BAC_NGAY) : '';
    const han = [hanTheoNgay(r.tao, HAN_KHAI_BAC_NGAY), lenB].sort().pop()!;
    if (han < c.tu || han > c.cuoi) continue;   // hạn em (có mốc lên bản) trong cửa sổ đọc
    them({ ...lopCua(r), owner: r.owner ?? null, han, xong: r.khai },
      { key: `khai_bac_em:${r.hv}`, group: 'khai_bac', tieuDe: 'Xác nhận cấp bậc vi phạm HV cũ', href: duongHoSoHocVien(r.hv, { tab: 'y-thuc' }) });
  }
  });
  return ds;
}

/** XM-2 N142: chốt người lúc xong cho việc xong trong ngần này ngày gần nhất (lượt ghi sổ chạy sau mỗi lần ghi khi có người đọc + đêm đối chiếu). */
export const CHOT_XONG_NGAY = 7;
/**
 * XM-2 N142 (chủ SP 07/12): CHỐT người phụ trách LÚC XONG — gọi kèm lượt ghi sổ nghĩa vụ (`ghiSoViecDaTinh`, sau khi tính xong: không xen câu ghi vào lượt tính).
 * Một câu cho mọi việc xong trong `CHOT_XONG_NGAY` ngày: chưa có dòng → người giữ hiện nay; đã có mà ngày xong khác (mở lại rồi xong lần nữa) → chốt lại; cùng ngày xong
 * → GIỮ (đổi phụ trách sau khi xong không đè người lúc xong).
 * Đổi phụ trách trước lượt ghi sổ kế tiếp: đường đổi người gọi `chotTruocDoiNguoi` trước (chốt (b)).
 */
export function chotNguoiXong(theoCn: ReadonlyMap<number, readonly ViecXong[]>): void {
  const tu = addDaysIso(demoToday(), -CHOT_XONG_NGAY);
  const moi = [...theoCn].flatMap(([cn, ds]) => ds.filter((x) => x.xong && x.xong >= tu && x.ownerId && x.ownerId > 0).map((x) => [x.key, x.ownerId, x.xong, cn]));
  if (!moi.length) return;
  db().prepare(`INSERT INTO viec_xong_nguoi (khoa, nguoi, xong, cn) SELECT json_extract(j.value, '$[0]'), json_extract(j.value, '$[1]'), json_extract(j.value, '$[2]'), json_extract(j.value, '$[3]')
      FROM json_each(?) j WHERE true
      ON CONFLICT (khoa) DO UPDATE SET nguoi = excluded.nguoi, xong = excluded.xong, cn = excluded.cn WHERE viec_xong_nguoi.xong IS NOT excluded.xong`).run(JSON.stringify(moi));
}
/** XM-2 (rà PTA 1): MỞ LẠI việc → bỏ dòng người lúc xong (gọi trong tx của đường mở lại) — lần xong sau, kể cả cùng ngày, chốt người lúc đó. */
export function boNguoiLucXong(khoa: string): void {
  db().prepare('DELETE FROM viec_xong_nguoi WHERE khoa = ?').run(khoa);
}

/**
 * XM-2 N142 (PTA 08/12, chốt (b)): gọi TRONG tx, NGAY TRƯỚC khi đổi người giữ việc (đổi chủ Case · đổi TVV · Đổi người khung) — chốt người lúc xong cho việc xong
 * `CHOT_XONG_NGAY` ngày của các chi nhánh liên quan (lượt ghi sổ chưa kịp chạy sau khi xong). Một câu tìm chi nhánh + `viecXongCn` (~10 câu) + một câu ghi.
 */
export function chotTruocDoiNguoi(o: { cns?: readonly (number | null | undefined)[]; caseIds?: readonly number[]; studentIds?: readonly number[] }): void {
  const cns = new Set(o.cns?.filter((x): x is number => x != null));
  if (o.caseIds?.length || o.studentIds?.length) {
    for (const r of db().prepare(`SELECT DISTINCT s.branch_id AS cn FROM students s WHERE s.id IN (SELECT value FROM json_each(?1))
        OR s.id IN (SELECT sc.student_id FROM sos_cases sc WHERE sc.id IN (SELECT value FROM json_each(?2)))`)
      .all(JSON.stringify(o.studentIds ?? []), JSON.stringify(o.caseIds ?? [])) as any[]) if (r.cn != null) cns.add(r.cn);
  }
  const da = nhoCaRequest('xm2:daChot', () => new Set<number>());   // rà check: sửa TVV cả lớp đổi N HV một request → chốt MỘT lần mỗi chi nhánh
  for (const cn of da) cns.delete(cn);
  if (!cns.size) return;
  for (const cn of cns) da.add(cn);
  const homNay = demoToday();
  const tu = addDaysIso(homNay, -CHOT_XONG_NGAY);
  chotNguoiXong(viecXongCn({ cns: [...cns], khung: 'ft', tu: addDaysIso(tu, -VUA_XONG_HAN_NGAY), cuoi: addDaysIso(homNay, VUA_XONG_HAN_NGAY), homNay }));
}

/**
 * XM-2 N142: `uid` là người phụ trách LÚC XONG của việc `khoa` — mở panel + mở lại (nút Hoàn thành) dù đã đổi người. Gọi khi việc ĐANG xong (mở lại xoá dòng —
 * `boNguoiLucXong`). Rà PTA 2: tài khoản còn hoạt động + còn vai ở chi nhánh của việc. N287: người từng được CHỌN TAY cho việc này (`viec_giao_lan`) không xét chi nhánh.
 */
export const laNguoiLucXong = (uid: number, khoa: string, loai: string): boolean =>
  !!db().prepare(`SELECT 1 WHERE ${LUC_XONG_SQL('?1', '?2', '?3', '?4')}`).get(khoa, uid, loai, Number(khoa.slice(khoa.indexOf(':') + 1)));
/** Câu con của `laNguoiLucXong` (Đợt 74: ô tròn trong Tuyến hỏi mọi bước trong một câu). */
export const LUC_XONG_SQL = (khoa: string, uid: string, loai: string, ref: string) => `EXISTS (SELECT 1 FROM viec_xong_nguoi x WHERE x.khoa = ${khoa} AND x.nguoi = ${uid} AND (${HOAT_DONG_O('x.nguoi', 'x.cn')} OR (${CON_LAM('x.nguoi')}
      AND EXISTS (SELECT 1 FROM viec_giao_lan l WHERE l.loai = ${loai} AND l.ref_id = ${ref} AND l.truong = 'phu_trach' AND l.moi = CAST(x.nguoi AS TEXT)))))`;

/** Cửa sổ HẠN đọc khi chốt người lúc xong (`chotTruocDoiNguoi`): hạn cách hôm nay ≤ 60 ngày. Danh sách việc đã xong (`viecXongCua`) không dùng — lọc theo ngày xong (N175). */
export const VUA_XONG_HAN_NGAY = 60;
/** N175: cửa sổ hạn đọc của `viecXongCua` — mọi hạn (trước mốc dữ liệu PISA 2025 tới mãi sau). Ngày, không phải '0000-…' (câu có `date(?, '-7 day')`). */
const HAN_DOC_TU = '2024-01-01';
const HAN_DOC_DEN = '9999-12-31';

/**
 * CV-M2b (PTA 02/12): mục "Vừa xong 7 ngày" (gập sẵn) của Công việc — CHỈ gọi khi người dùng mở mục (`GET /my-work/vua-xong`), không vào `/my-work`, badge,
 * chuông, Tổng quan. Việc CỦA TÔI (người giữ như Công việc) có ngày xong trong 7 ngày, mới trước. Dùng lại `viecXongCn` (8 câu) trên chi nhánh tôi làm việc.
 * VX-DU (PTA 02/12): + ba loại `viecXongCn` không có — mỗi loại MỘT câu trên dữ liệu sẵn có (không bảng mới), dòng dựng bằng CÙNG hàm của Công việc:
 *   Kết quả PA — kỳ (PA × kỳ của `case_followups`) ghi lần đầu trong 7 ngày (`observed_on`), người giữ = `nguoiGiuKetQua`, khoá `action:{PA}` (một dòng / PA, PA chung một dòng / nhóm);
 *   Chấm — ô bài của tôi trong sổ nghĩa vụ (`nghia_vu`, ghi cùng giao dịch nhập điểm) gom lớp × loại bài × tuần thi: xong khi MỌI ô có điểm, ngày xong = ô nhập cuối
 *     (`nhap_dau_ngay`), dòng = `gomBaiNhapDiem` (khoá `score:…|u{tôi}`);
 *   Việc tay — `tasks` Hoàn thành (`completed_at`), dòng = `dongVanHanh` (`mgmt:{id}`, hạng mục).
 * N175: mọi hạn (lọc theo ngày xong). Người giữ Kết quả PA = người giữ hôm nay, trừ kỳ có hạn TRƯỚC lần đổi chủ Case (A3 F05 — người cũ).
 */
export function vuaXongCuaToi(p: Principal): ViecXong[] {
  const homNay = demoToday();
  return viecXongCua(p, { tu: addDaysIso(homNay, -7), den: homNay });
}

/** Người giữ Case tại ngày `d` theo các lần chuyển (`viec_han_lan` loai `chuyen_lop:*`): trước lần chuyển đầu SAU `d` là người cũ của lần đó; không có → `hienTai`. Chung với sổ nghĩa vụ (`chuLuc`). */
export function chuLucTheoSuKien(suKien: ReadonlyMap<number, readonly { ngay: string; nguoiCu: number | null }[]>, caseId: number | null, d: string,
  hienTai: number | null | undefined): number | null {
  return (caseId == null ? hienTai : (suKien.get(caseId) ?? []).find((x) => x.ngay > d)?.nguoiCu ?? hienTai) ?? null;
}

/** Các lần chuyển của những Case `caseIds` / PA `paIds` (như `chuyenLopCn` của sổ nghĩa vụ, theo `h.ngay, h.id`; một lần = một `luc`) — một câu, theo chỉ mục `(loai, viec_id)`. */
function suKienChuyen(caseIds: readonly number[], paIds: readonly number[]): Map<number, { luc: string; ngay: string; nguoiCu: number | null }[]> {
  const out = new Map<number, { luc: string; ngay: string; nguoiCu: number | null }[]>();
  if (!caseIds.length) return out;
  for (const r of db().prepare(`SELECT case_id, ngay, luc, nguoi_cu FROM (
        SELECT h.id, h.viec_id AS case_id, h.ngay, h.luc, h.nguoi_cu FROM viec_han_lan h
         WHERE h.loai IN ('chuyen_lop:moc', 'chuyen_lop:han_xac_nhan', 'chuyen_lop:han_them_pa') AND h.viec_id IN (SELECT value FROM json_each(?))
        UNION ALL SELECT h.id, iv.case_id, h.ngay, h.luc, h.nguoi_cu FROM viec_han_lan h JOIN case_interventions iv ON iv.id = h.viec_id
         WHERE h.loai = 'chuyen_lop:action_due' AND h.viec_id IN (SELECT value FROM json_each(?))) ORDER BY ngay, id`)
    .all(JSON.stringify(caseIds), JSON.stringify(paIds)) as any[]) {
    const ds = out.get(r.case_id) ?? out.set(r.case_id, []).get(r.case_id)!;
    if (!ds.some((x) => x.luc === r.luc)) ds.push({ luc: r.luc, ngay: r.ngay, nguoiCu: r.nguoi_cu ?? null });
  }
  return out;
}

/** Số mục của `mucXongCn` khai cho `docTruoc` (lúc khai chưa biết chi nhánh). */
const SO_MUC = 16;
/** Chạy `fn` một lần rồi giữ kết quả; `docTruoc` dừng giữa chừng (ném lỗi) thì chưa giữ. Chỉ dùng trong một lần gọi không có câu ghi. */
const motLan = <T>(fn: () => T): (() => T) => { let o: { v: T } | undefined; return () => (o ??= { v: fn() }).v; };

/** Chỉ phép kiểm bật: đọc MỌI ngày xong rồi lọc ở JS (cách cũ) — so với cách đọc đúng khoảng (prGiamDocTurso). */
export const docDuKhiKiem = { bat: false };

/**
 * N142 (v34): việc đã xong của người `p` (người giữ như Công việc) có ngày xong trong [`tu`, `den`] — chung cho "Vừa xong 7 ngày", Đã hoàn thành 30 ngày
 * (`GET /my-work/da-xong`) và Lưu trữ › Công việc (`cu=1`). N175: theo NGÀY XONG, mọi hạn (việc xong sớm hạn còn ở tương lai / xong rất trễ vẫn hiện).
 */
export function viecXongCua(p: Principal, w: { tu: string; den: string; /** Tìm đúng một việc: khoá loại khác thì không đọc Báo cáo PH. */ khoa?: string }, ai: readonly number[] = [p.userId], motLop?: number): ViecXong[] {
  /* N274 (PR-59): `ai` = những người cần lấy việc đã xong (Leader xem "Tất cả" / "Của GV" — `p` là người xem, chi nhánh theo grant của `p`). Mọi câu dưới
     lọc `IN` cả tập — số câu không theo số người. Mặc định chính `p` (như cũ). */
  const coAi = new Set(ai);
  const jsAi = JSON.stringify(ai);
  /* Ai hoàn thành từng dòng (người giữ lúc xong) — "Hoàn thành · {người}" ở panel; khác người nay giữ thì kèm "Phụ trách nay". */
  const lam = new Map<ViecXong, number>();
  const homNay = demoToday();
  const cnGrant = p.grants.map((g) => g.branchId);
  const lop = [...new Set(p.assignments.map((a) => a.classId))];
  /* XM-2 N142: + việc tôi giữ LÚC XONG (đã chốt, cùng ngày xong) mà nay người khác giữ — một câu (chỉ mục `idx_viec_xong_nguoi`). */
  const docLx = () => db().prepare('SELECT khoa, xong, cn, nguoi FROM viec_xong_nguoi WHERE nguoi IN (SELECT value FROM json_each(?)) AND xong BETWEEN ? AND ?').all(jsAi, w.tu, w.den) as any[];
  const docCns = () => (cnGrant.includes(null)
    ? (db().prepare('SELECT id FROM branches').all() as any[]).map((r) => r.id as number)
    : [...new Set([...cnGrant as number[], ...(lop.length ? (db().prepare(`SELECT DISTINCT branch_id FROM classes WHERE id ${CN_IN}`).all(JSON.stringify(lop)) as any[]).map((r) => r.branch_id as number) : [])])]);
  /* N175 (chủ SP 08/12): lọc theo NGÀY XONG trong [tu, den], MỌI hạn — việc xong sớm mà hạn còn xa ở tương lai, hay xong rất trễ, vẫn hiện (trước: chỉ hạn trong
     [tu − 60, den + 60]). Cửa sổ hạn đọc mở hết (từ trước mốc dữ liệu tới mãi sau); ngày xong lọc ở JS (`trong`) như cũ. */
  const hanTu = HAN_DOC_TU;
  const trong = (x: string): boolean => x >= w.tu && x <= w.den;
  /* Đợt 86: câu sau dùng kết quả câu trước thì gọi hàm đọc (`motLan`), không chờ cả lô trước xong: mọi chuỗi câu đi song song trong một `docTruoc`. */
  const layLx = motLan(docLx);
  const layLucXong = motLan(() => new Map(layLx().map((r) => [r.khoa as string, { xong: r.xong as string, nguoi: r.nguoi as number }])));
  /* Rà PTA 4: việc tôi giữ lúc xong ở chi nhánh tôi đã rời vẫn hiện — đọc thêm chi nhánh của các dòng đó. */
  const layCns = motLan(() => [...new Set([...docCns(), ...layLx().flatMap((r) => (r.cn != null ? [r.cn as number] : []))])]);
  /* PR-68 (N278 ①): bước khép theo việc chính — cả người bấm Hoàn thành việc chính (`nguoiBam`) có dòng (người làm = người đó khi không phải người phụ trách). */
  const quaBam = (x: ViecXong) => x.group !== 'yt_tra_lai' && !coAi.has(x.ownerId as number) && x.nguoiBam != null && coAi.has(x.nguoiBam);
  /* Đợt 28b (N437): mọi câu đọc không chờ nhau đi một lô; mỗi hàm dùng ở mục của nó bên dưới. */
  const du = docDuKhiKiem.bat, xongTu = du ? '' : addDaysIso(w.tu, -1), xongDen = du ? '9999' : addDaysIso(w.den, 1);   // mốc giờ UTC: ngày VN `d` bắt đầu từ chiều `d − 1`
  /* Đợt 48 lượt 2: "Đã xong" của MỘT lớp — chỉ HV có thể mang lớp này (ghi danh, lượt, dòng tự ghi lớp), không đọc cả chi nhánh rồi lọc. */
  const layHvLop = motLan(() => (motLop === undefined ? undefined : JSON.stringify((db().prepare(`SELECT student_id AS id FROM enrollments WHERE class_id = ?1 UNION SELECT student_id FROM assessment_attempts WHERE class_id = ?1
      UNION SELECT student_id FROM tinh_hinh_hoc_tap WHERE class_id = ?1 UNION SELECT student_id FROM thi_that_lich_su WHERE class_id = ?1`).all(motLop) as { id: number }[]).map((r) => r.id))));
  const layMuc = motLan(() => { const hvLop = layHvLop(); return !layCns().length ? [] : mucXongCn({ cns: layCns(), ...(hvLop === undefined ? {} : { lop: { id: motLop!, hv: hvLop } }), khung: 'ft', tu: hanTu, cuoi: HAN_DOC_DEN, homNay, xong: du ? undefined : { tu: xongTu, den: xongDen, ai: jsAi, khoa: [...layLucXong().keys()] } }); });
  const docKq = () => { const cns = layCns(), hvLop = layHvLop(); return (!cns.length ? [] : db().prepare(
    `SELECT f.intervention_id AS iv, MIN(f.observed_on) AS xong, MIN(f.created_at) AS luc_ghi, MIN(f.cycle_due) AS han, f.cycle_no AS ky, iv.kind, iv.description, iv.nhom_bo_tro, sc.id AS case_id, sc.topic, sc.owner_user_id,
            sc.student_id AS hv, s.full_name AS ten, l.id AS lop, l.code AS ma, COALESCE(l.branch_id, s.branch_id) AS cn_em,
            (SELECT f2.observer_user_id FROM case_followups f2 WHERE f2.intervention_id = f.intervention_id AND f2.cycle_no = f.cycle_no ORDER BY f2.observed_on, f2.id LIMIT 1) AS nguoi_ghi
       FROM case_followups f JOIN case_interventions iv ON iv.id = f.intervention_id JOIN sos_cases sc ON sc.id = f.case_id JOIN students s ON s.id = sc.student_id
       LEFT JOIN classes l ON l.id = ${lopEm('sc.student_id', 'NULL')}
      WHERE f.intervention_id IN (SELECT intervention_id FROM case_followups WHERE observed_on BETWEEN ? AND ?) AND f.cycle_no IS NOT NULL AND s.branch_id ${CN_IN}${hvLop === undefined ? '' : ` AND s.id ${CN_IN}`}
      GROUP BY f.intervention_id, f.cycle_no HAVING substr(MIN(f.observed_on), 1, 10) BETWEEN ? AND ?`,
  ).all(w.tu, w.den, JSON.stringify(cns), ...(hvLop === undefined ? [] : [hvLop]), w.tu, w.den) as any[]); };
  const COT_CHAM = `SELECT n.nguoi, n.kieu, n.han, n.tuan, n.xong_luc, n.s_cheo, n.hoc_vien, s.full_name AS ten, a.id AS aid, a.class_id AS lop, c.code AS ma, a.kind, a.attempt_no, a.luot_lop, rp.id AS period_id`, NOI_CHAM = `LEFT JOIN classes c ON c.id = a.class_id LEFT JOIN students s ON s.id = n.hoc_vien LEFT JOIN report_periods rp ON rp.week_start = n.tuan`;
  const docCham = () => (motLop !== undefined ? db().prepare(
    /* Một lớp: đi từ lượt của lớp sang ô sổ theo khoá `bai:{lượt}:{kỹ năng}` (chỉ mục khoá; dấu + để không đi chỉ mục người). Nhóm chấm luôn cùng lớp nên đủ ô như câu dưới; ngày xong lọc ở JS. */
    `${COT_CHAM} FROM assessment_attempts a CROSS JOIN nghia_vu n ON n.khoa >= 'bai:' || a.id || ':' AND n.khoa < 'bai:' || a.id || ';'
       ${NOI_CHAM} WHERE a.class_id = ? AND +n.nguoi ${CN_IN} AND +n.han >= ? AND n.loai = 'bai' AND n.khong_tinh IS NULL AND n.tuan IS NOT NULL ORDER BY n.nguoi, n.han, n.rowid`,
  ).all(motLop, jsAi, hanTu) : db().prepare(
    `${COT_CHAM}
       /* Chỉ (người × tuần) có ô xong trong khoảng, rồi lấy đủ MỌI ô của tuần đó (còn ô chưa xong = nhóm chưa xong) — đi chỉ mục (người, hạn). Đợt 85b: xếp người, tuần, hạn ở JS. */
       FROM nghia_vu n JOIN assessment_attempts a ON a.id = CAST(substr(n.khoa, 5, instr(substr(n.khoa, 5), ':') - 1) AS INTEGER)
       ${NOI_CHAM}
      WHERE n.nguoi IN (SELECT value FROM json_each(?1)) AND n.han >= ?2 AND n.loai = 'bai' AND n.khong_tinh IS NULL
        AND (n.nguoi, n.tuan) IN (SELECT nguoi, tuan FROM nghia_vu WHERE nguoi IN (SELECT value FROM json_each(?1)) AND han >= ?2
          AND xong_luc >= ?3 AND xong_luc < ?4 AND loai = 'bai' AND khong_tinh IS NULL)`,
  ).all(jsAi, hanTu, xongTu, xongDen).sort((x: any, y: any) => x.nguoi - y.nguoi || (x.tuan < y.tuan ? -1 : x.tuan > y.tuan ? 1 : 0) || (x.han < y.han ? -1 : x.han > y.han ? 1 : 0))) as any[];
  const docVtx = motLanTinh(() => viecTayXongCuaToi(ai, addDaysIso(w.tu, -1), homNay));
  const docChinh = () => db().prepare(
    `SELECT * FROM (SELECT 'sos' AS loai, vc.attempt_id AS id, vc.xong_boi AS xong_boi, vc.xong_luc AS xong_luc, vc.han_chon AS han_chon, a.attempt_no AS attempt_no, a.student_id AS hv, s.full_name AS ten, l.id AS lop, l.code AS ma, NULL AS n, NULL AS luc,
            COALESCE(vc.phu_trach_id, ${GVCN_XONG}) AS pt, CASE WHEN vc.phu_trach_id IS NULL THEN ${ROI_GOC} END AS roi
       FROM viec_sos_cha vc JOIN assessment_attempts a ON a.id = vc.attempt_id JOIN students s ON s.id = a.student_id
       LEFT JOIN classes l ON l.id = ${lopEm('a.student_id', 'a.class_id')}
      WHERE vc.xong_luc >= ?2
     UNION ALL   -- mục 5
     SELECT 'chot', g.lop, g.bam, g.xong, v.han_chon, NULL, NULL, NULL, g.lop, c.code, g.n, g.luc, v.phu_trach_id, NULL
       FROM (SELECT l.lop_nguon_id AS lop, MAX(l.ngay_ra_lenh || printf('%09d', l.id)), l.ngay_ra_lenh AS xong, l.nguoi_ra_lenh AS bam, l.tao_luc AS luc, COUNT(*) AS n
         FROM lenh_chuyen_lop l WHERE l.boi_canh = 'cuoi-khoa' AND l.trang_thai != 'huy' GROUP BY l.lop_nguon_id) g
       JOIN classes c ON c.id = g.lop LEFT JOIN viec_chot_lo_trinh v ON v.id = g.lop
      WHERE g.xong BETWEEN ?3 AND ?4 AND NOT EXISTS (SELECT 1 FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = g.lop AND e.status = 'active' AND ${HV_DANG_HOC_SQL('s')}
        AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop x WHERE x.student_id = e.student_id AND x.trang_thai = 'cho'))   -- còn HV chưa có quyết định: việc còn mở (cùng luật demChotTheoLop)
     ) WHERE xong_boi IN (SELECT value FROM json_each(?1)) OR pt IN (SELECT value FROM json_each(?1)) OR roi IS NOT NULL`,
  ).all(jsAi, addDaysIso(w.tu, -1), w.tu, w.den) as any[];
  /* 6. Báo cáo PH đã viết đủ phần. Chỉ của mình: lớp đang / từng dạy; nhiều người: mọi lớp ở chi nhánh; một lớp: lớp đó. */
  const docBc = motLanTinh(() => (w.khoa && !w.khoa.startsWith('bc-ph:') ? [] : viecBcPhXong({ userId: p.userId, assignments: p.assignments, lopCu: p.lopPcHet }, ai, homNay, () => getConfig(KHOA_MOC_BC_PH_VIEC_GV) || homNay, w,
    motLop !== undefined ? [motLop] : ai.length === 1 && ai[0] === p.userId ? undefined : [...bangLop()].filter(([, c]) => c.branchId != null && layCns().includes(c.branchId)).map(([id]) => id))));
  /* 1. Kết quả PA: mọi kỳ của PA có lần ghi trong 7 ngày (chỉ mục `idx_followup_iv`) → kỳ có lần ghi ĐẦU trong 7 ngày. */
  const layKq = motLan(() => docKq().filter((r) => trong(String(r.xong).slice(0, 10))));
  const layGiu = motLan(() => { const kq = layKq(); return kq.length ? nguoiGiuKetQua(kq.map((r) => ({ id: r.iv, topic: r.topic ?? null, nhomBoTro: r.nhom_bo_tro ?? null, classId: r.lop ?? null, ownerUserId: r.owner_user_id ?? null })), homNay) : null; });
  /* A3 F05 (N140, spec A mục 3): kỳ ĐÃ GHI thuộc người giữ LÚC HẠN kỳ — Case đổi chủ sau hạn kỳ (nhận Case, chuyển lớp) → người cũ, cùng luật sổ nghĩa vụ (`chuLuc`). */
  const laySuKien = motLan(() => { const kq = layKq(); return kq.length ? suKienChuyen([...new Set(kq.map((r) => r.case_id as number))], [...new Set(kq.map((r) => r.iv as number))]) : new Map(); });
  /* N208 Q2 (PTA 12/12): PA mà GVBM khác chủ Case giữ (GVBM đúng môn, GVCN với Case / nhóm chung) — kỳ đã ghi thuộc người LÚC HẠN kỳ (`nguoiLucHan`, N83), không phải
     GV hôm nay. Bổ trợ miễn phí `mt:` (Người dạy giữ) giữ như cũ. Một câu, chỉ khi có dòng như vậy. */
  const chungKq = (r: any) => r.topic === 'tong_hop' || (!!r.nhom_bo_tro && nhomBoSauFinal(r.nhom_bo_tro));
  /* N556: chủ Case giữ cả kỳ quá hạn — kỳ GHI SAU HẠN thuộc chủ lúc hạn; GVBM lúc hạn tự ghi (kỳ xong trước N556, lúc việc còn nhảy sang họ) → giữ ở họ. */
  const sauHan = (r: any) => !!r.han && String(r.han).slice(0, 10) < String(r.xong).slice(0, 10);
  const layLucKq = motLan(() => { const kq = layKq(), giu = layGiu(); return kq.length ? nguoiLucHan(kq.flatMap((r, i) => {
    const g = giu!.get(r.iv);
    return g != null && (g !== r.owner_user_id || sauHan(r)) && r.han && !String(r.nhom_bo_tro ?? '').startsWith('mt:')
      ? [{ k: i, sid: r.hv as number, han: String(r.han).slice(0, 10), mon: chungKq(r) ? null : (r.topic ?? null) }] : [];
  }), homNay) : new Map<number, number>(); });
  const layChinh = motLan(docChinh);
  /* HV đã rời lớp của lượt: người giữ ở ngày xong đọc từ `chaCuaLuot`, cùng người với panel (một lô, chỉ khi có dòng như vậy). */
  const layRoi = motLan(() => chaCuaLuot(layChinh().filter((r) => r.roi && trong(ngayTheoGioVN(r.xong_luc) ?? '')).map((r) => r.id as number), undefined, { boMoTa: true }));
  /* `SO_MUC`: dư thì bỏ qua, thiếu thì mục đó tự đọc lẻ. */
  docTruoc([docMocLuat, gioHanLo, bangLop, ghiDeHieuLuc, hanViecLonNhat, docCham, docVtx, docBc, layLucKq, laySuKien, layRoi, ...Array.from({ length: SO_MUC }, (_, i) => () => layMuc()[i]?.())]);
  const lucXong = layLucXong();
  const out = [...gomXongCn(layCns(), layMuc()).values()].flat()
    .filter((x) => (coAi.has(x.ownerId as number) || lucXong.get(x.key)?.xong === x.xong || quaBam(x)) && trong(x.xong));
  /* Dòng có người bấm khác người làm: "Hoàn thành · người bấm" (`nguoiBam` null = việc chính tự xong — không tên). */
  const daBam = new Set<ViecXong>();
  for (const x of out) {
    const lx = lucXong.get(x.key);
    lam.set(x, lx && lx.xong === x.xong ? lx.nguoi : quaBam(x) ? x.nguoiBam! : x.ownerId as number);
    if (x.nguoiBam != null && x.nguoiBam !== lam.get(x)) daBam.add(x);
  }
  const bang = bangLop(), xongDong = dongXong(bang);
  const ctCua = (id: number | null | undefined) => (id ? bang.get(id)?.ct ?? null : null);

  const kq = layKq(), giu = layGiu(), suKien = laySuKien(), lucKq = layLucKq();
  /* N219 A2 (PTA 14/12 — việc đã xong không mất, ghi đúng người thực hiện): PA theo chủ Case, người ghi lần đầu là CHỦ LÚC GHI (chủ nay, hoặc người cũ của lần chuyển
     đầu tiên SAU lúc ghi — PTA rà #2907 (5): so THỜI ĐIỂM lần ghi đầu với lúc chuyển, không so ngày) → kỳ của họ (CVM2b-7b, 7e, 7f); ghi sau hạn chỉ khi Case đã sang chủ khác sau hạn. */
  const theoChu = (r: any) => { const g = giu!.get(r.iv); return g != null && g === r.owner_user_id; };
  const chuGhi = (r: any) => (suKien.get(r.case_id) ?? []).find((x: any) => String(x.luc ?? x.ngay) > String(r.luc_ghi ?? r.xong))?.nguoiCu ?? r.owner_user_id;
  const nguoiCua = (r: any, i: number): number | null | undefined => {
    const g = giu!.get(r.iv);
    if (!theoChu(r)) return lucKq.get(i) ?? g;
    const chuLuc = chuLucTheoSuKien(suKien, r.case_id, String(r.han ?? r.xong).slice(0, 10), g);
    if (r.nguoi_ghi != null && r.nguoi_ghi === chuGhi(r) && (!sauHan(r) || (chuLuc !== g && chuLuc === r.nguoi_ghi))) return r.nguoi_ghi;
    return sauHan(r) && r.nguoi_ghi != null && lucKq.get(i) === r.nguoi_ghi ? r.nguoi_ghi : chuLuc;
  };
  /* N219 A2 (PTA 14/12, N140): Head làm thay (`giuMatVai`) — kỳ Head ghi của Case mà chủ lúc ghi đã mất vai ở chi nhánh em → "Việc đã xong" của Head, chữ "làm thay {tên}"
     (dòng đã ở "Của tôi" của Head). Sổ / Phụ trách vẫn chủ cũ. Một câu, chỉ với Head / QT khi có kỳ chính họ ghi trên Case người khác. */
  const thayO = new Map<number, string>();
  const ungThay = !coAi.has(p.userId) || !p.roleKeys.some((k) => k === 'manager' || k === 'system_admin') ? [] : kq.flatMap((r, i) => {
    const c = chuGhi(r);
    return theoChu(r) && r.nguoi_ghi === p.userId && c != null && c !== p.userId && nguoiCua(r, i) !== p.userId && headCua(r.cn_em ?? null) === p.userId ? [[i, c, r.cn_em]] : [];
  });
  if (ungThay.length) {
    const mat = new Map((db().prepare(`SELECT json_extract(j.value, '$[0]') AS i, u.full_name AS ten FROM json_each(?) j JOIN users u ON u.id = json_extract(j.value, '$[1]')
       WHERE NOT EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND u.status = 'active' AND u.deleted_at IS NULL AND ur.status = 'active'
                           AND (ur.branch_id IS NULL OR ur.branch_id = json_extract(j.value, '$[2]')))`).all(JSON.stringify(ungThay)) as any[]).map((x) => [x.i as number, x.ten as string]));
    for (const [i, ten] of mat) thayO.set(i, ten);
  }
  const motPa = new Map<string, ViecXong>();
  for (const [i, r] of kq.entries()) {
    const xong = String(r.xong).slice(0, 10);
    /* chỉ PA mà người giữ = chủ Case (đi theo chủ): Bổ trợ chung / Người dạy / GVBM khác chủ giữ như `nguoiGiuKetQua` */
    const nguoi = thayO.has(i) ? p.userId : nguoiCua(r, i);
    const k = `${r.iv}|${nguoi}`;
    if (nguoi == null || !coAi.has(nguoi) || (motPa.get(k)?.xong ?? '') >= xong) continue;
    motPa.set(k, xongDong({ key: `action:${r.iv}`, group: 'ghi_ket_qua_pa', urgency: 'normal', due: r.han ?? null, studentId: r.hv, studentName: r.ten ?? '', classId: r.lop ?? null,
      classCode: r.ma ?? null, ownerId: nguoi, tieuDe: `Ghi kết quả PA${sauCham(r.topic, ctCua(r.lop))}`,
      /* v35 a3: Chi tiết như mockup — loại PA (ngắn, không mô tả dài) · kỳ · ô kỹ năng; cột đã đọc, 0 câu thêm. */
      ten: tenKhac(r) ?? INTERVENTION_KIND_LABEL[r.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? r.kind, kyNang: kyHieuKyNang(ctCua(r.lop), r.topic ?? ''), contextLabel: r.ky ? `kỳ ${r.ky}` : null, count: null, actionLabel: '',
      href: duongHoSoHocVien(r.hv, { caseId: r.case_id, paId: r.iv }), caseId: r.case_id, paId: r.iv, ...(thayO.has(i) ? { thayCho: thayO.get(i)! } : {}) }, xong));
  }
  out.push(...motPa.values());

  /* Đợt 7 (bấm thử): ô của việc Nhập điểm đã giao ghi sổ theo người được giao (`u{người được giao}`) → dòng xong mang lại khoá việc (`u{người theo luật}`),
     link / mở lại ra đúng việc đó, không ra việc cũ của người theo luật cùng khoá. Ghi đè đã nhớ trong request (0 câu thêm). */
  const giaoCham = [...ghiDeHieuLuc().values()].filter((g) => g.loai === 'cham');
  const boNguoi = (k: string) => k.replace(/\|u\d+(\|cc)?$/, '|u$1');
  const khoaGiaoCham = (k: string, nguoi: number): string => giaoCham.find((g) => g.pt === nguoi && boNguoi(g.khoa) === boNguoi(k))?.khoa ?? k;
  /* 2. Chấm: ô bài của tôi (chỉ mục `idx_nghia_vu_nguoi_han`) gom người × lớp × loại bài × tuần thi × chấm chéo — như khoá Công việc. */
  const nhom = new Map<string, any[]>();
  for (const r of docCham()) {
    const k = `${r.nguoi}|${r.lop}|${r.kind ?? 'mock'}|${r.tuan}|${r.s_cheo}`;
    (nhom.get(k) ?? nhom.set(k, []).get(k)!).push(r);
  }
  for (const o of nhom.values()) {
    if (o.some((r) => !r.xong_luc)) continue;
    const xong = o.map((r) => String(r.xong_luc).slice(0, 10)).sort().at(-1)!;
    if (!trong(xong)) continue;
    const dongs: BaiChuaCham[] = o.map((r) => ({ classId: r.lop, classCode: r.ma ?? null, attemptNo: r.attempt_no ?? null, luotLop: r.luot_lop, kind: r.kind ?? null, attemptId: r.aid, studentId: r.hoc_vien,
      studentName: r.ten ?? '', skill: r.kieu, deadline: r.han, ownerId: r.nguoi, overdue: false, periodId: r.period_id ?? null, weekStart: r.tuan }));
    for (const it of gomBaiNhapDiem(p, homNay, ctCua, dongs)) out.push(xongDong({ ...it, key: khoaGiaoCham(it.key, o[0].nguoi) } as ViecGopDuoc, xong));
  }

  /* 3. Việc tay Hoàn thành. */
  out.push(...dongTayXong(docVtx(), w, homNay, xongDong));
  const gioHan = gioHanLo();
  /* 4. XM SVX (chủ SP 09/12): việc chính "SOS · {HV}" đã xong — một câu; panel `PanelViecChinhSos` tự nạp chi tiết. PR-68 (N278 ①): dòng của người phụ trách
     (Head giao `phu_trach_id`, không thì GVCN lớp em lúc xong) VÀ người bấm (`xong_boi`) — việc tự xong / thay MTn / người khác bấm thay vẫn ở Đã hoàn thành người phụ trách. */
  const chinh = layChinh(), roiLuot = layRoi();
  for (const r of chinh) {
    if (r.loai !== 'sos') continue;
    const xong = ngayTheoGioVN(r.xong_luc);
    if (!xong || !trong(xong)) continue;
    const pt = (r.roi ? roiLuot.get(r.id)?.phuTrach?.id : null) ?? r.pt;
    const nguoi = coAi.has(pt) ? pt as number : r.xong_boi as number;   // Leader xem cả hai người: một dòng, của người phụ trách
    if (!coAi.has(nguoi)) continue;
    const v = xongDong({ key: `sos_cha:${r.id}`, group: 'phoi_hop_sos', urgency: 'normal', due: r.han_chon ?? null, studentId: r.hv, studentName: r.ten ?? '', classId: r.lop ?? null,
      classCode: r.ma ?? null, ownerId: nguoi, nguoiBam: r.xong_boi ?? null, attemptId: r.id, attemptNo: r.attempt_no ?? null, tieuDe: `SOS · ${r.ten ?? ''}`, contextLabel: r.attempt_no ? `MT${r.attempt_no}` : null,
      count: 1, actionLabel: '', href: duongHoSoHocVien(r.hv, { tab: 'y-thuc', sub: 'phoi-hop' }) } as ViecGopDuoc, xong);
    v.dung = dungHan(r.han_chon, gioHan('sos', r.id, r.han_chon), r.xong_luc);
    out.push(v);
    if (r.xong_boi !== nguoi) daBam.add(v);   // dòng vẫn của người phụ trách
  }
  /* 5. Đợt 25b b6: "Chốt lộ trình · {lớp}" đã xong = mọi HV đang học có quyết định (đọc chung câu mục 4) — ngày + người của quyết định Cuối khoá cuối cùng.
     Dòng của người được giao và người bấm (như mục 4). Huỷ một quyết định thì việc mở lại, dòng tự mất. */
  const ck = chinh.filter((r) => r.loai === 'chot');
  if (ck.length) {
    const final = tuanFinalCacLop(ck.map((r) => r.lop));
    for (const r of ck) {
      const nguoi = coAi.has(r.pt) ? r.pt as number : r.xong_boi as number, tuanFinal = final.get(r.lop);
      const v = xongDong({ key: `chotft:${r.lop}`, group: 'chot_len_ft', urgency: 'normal', due: r.han_chon ?? (tuanFinal ? mocLoTrinh(tuanFinal).hanChot : null), studentId: null, studentName: `Lớp ${r.ma}`,
        classId: r.lop, classCode: r.ma, ownerId: nguoi, nguoiBam: r.xong_boi, count: r.n, tieuDe: `Chốt lộ trình · ${r.ma}`, contextLabel: null, actionLabel: '', href: `/hoc-vien/lop/${r.lop}?xem=cuoi-khoa` } as ViecGopDuoc, r.xong_luc);
      v.dung = dungHan(v.due, gioHan('chot_lo_trinh', r.lop, v.due), mocXong(r.xong_luc, r.luc));   // Đợt 54: giờ hạn đặt tay
      out.push(v);
      if (r.xong_boi !== nguoi) daBam.add(v);
    }
  }
  for (const v of docBc()) {
    out.push(xongDong({ key: `bc-ph:${v.userId}:${v.classId}:${v.dot}`, group: 'bao_cao_ph', urgency: 'normal', due: v.han, studentId: null, studentName: `Lớp ${v.code}`, classId: v.classId, classCode: v.code,
      ownerId: v.userId, tieuDe: 'Viết Báo cáo PH', contextLabel: v.nhanDot, count: v.soEm, hvBc: { du: v.soEm, tong: v.soEm }, actionLabel: '', href: `/hoc-vien/lop/${v.classId}?tab=bao-cao-ph&dot=${encodeURIComponent(v.dot)}`,
      ...(v.giaoBoi ? { kyNang: v.nganPhan, giaoBoi: v.giaoBoi } : {}), ...(v.tenHv ? { tenHv: v.tenHv } : {}) } as ViecGopDuoc, v.xong));
  }
  return dienNguoi(p, out, lam, daBam).sort((a, b) => b.xong.localeCompare(a.xong));
}

const dongXong = (bang: ReturnType<typeof bangLop>) => (d: Omit<ViecXong, 'xong' | 'dung' | 'khung'>, xong: string): ViecXong => {
  const l = d.classId == null ? undefined : bang.get(d.classId);
  return { ...d, urgency: 'normal', khung: l ? (l.isFastTrack ? 'ft' : 'thuong') : null, actionLabel: '', xong, dung: !d.due || xong <= d.due };
};
/** Việc tay Hoàn thành — `completed_at` là ISO (UTC): lọc thô từ đêm trước, so đúng theo ngày giờ VN. */
function dongTayXong(vtx: ReturnType<typeof viecTayXongCuaToi>, w: { tu: string; den: string }, homNay: string, xongDong: ReturnType<typeof dongXong>): ViecXong[] {
  ganGio(vtx, homNay);   // N326
  return vtx.flatMap(({ xongLuc, aiTen: _, ...it }) => {
    const xong = ngayTheoGioVN(xongLuc);
    return xong && xong >= w.tu && xong <= w.den ? [{ ...xongDong(it as ViecGopDuoc, xong), dung: dungHan(it.due, it.gio, xongLuc) }] : [];
  });
}
const docTayMot = (id: number, tu: string, homNay: string) => nho(`tay-xong:${id}:${tu}:${homNay}`, () => viecTayXongCuaToi({ id }, addDaysIso(tu, -1), homNay));
/** Đúng MỘT việc tay đã xong, cùng dòng với `viecXongCua` (mở panel, link): không dựng cả danh sách để lấy một dòng. */
function viecTayXongMot(p: Principal, id: number, w: { tu: string; den: string }, ai: readonly number[] = [p.userId]): ViecXong[] {
  const homNay = demoToday();
  const ds = docTayMot(id, w.tu, homNay).filter((v) => ai.includes(v.ownerId as number));
  return dienNguoi(p, dongTayXong(ds, w, homNay, dongXong(bangLop())), undefined, undefined, new Map(ds.map((v) => [v.ownerId as number, v.aiTen ?? ''])));
}
/** `lam` = người làm khi khác người giữ; `daBam` = dòng có người bấm khác người làm; `coTen` = tên đã đọc sẵn. */
function dienNguoi(p: Principal, out: ViecXong[], lam: ReadonlyMap<ViecXong, number> = new Map(), daBam: ReadonlySet<ViecXong> = new Set(), coTen: ReadonlyMap<number, string> = new Map()): ViecXong[] {
  /* XM-2 (v34 .ht-tin): hàng "Hoàn thành · người lúc xong · Phụ trách nay" ở panel — tên người làm + người nay giữ khi khác `p` (một người: thường 0 câu; nhiều người: một câu). */
  const lamCua = (v: ViecXong) => lam.get(v) ?? v.ownerId;
  const khac = [...new Set(out.flatMap((v) => [v.ownerId, lamCua(v), daBam.has(v) ? v.nguoiBam : null]).filter((id): id is number => !!id && id !== p.userId && !coTen.has(id)))];
  const tenNay = new Map<number, string>([...coTen, ...(khac.length ? (db().prepare('SELECT id, full_name FROM users WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(khac)) as any[])
    .map((u) => [u.id as number, u.full_name as string] as const) : [])]);
  tenNay.set(p.userId, p.fullName);
  for (const v of out) {
    const ai = lamCua(v);
    v.nguoiXong = daBam.has(v) ? (v.nguoiBam ? tenNay.get(v.nguoiBam) : undefined) : (ai != null ? tenNay.get(ai) : undefined) ?? p.fullName;
    v.phuTrachNay = v.ownerId && v.ownerId !== ai ? tenNay.get(v.ownerId) ?? null : null;
    /* N274: Leader xem nhiều người — dòng người khác làm: cột Phụ trách = người làm, mở như việc người khác (không "của tôi"). */
    if (ai != null && ai !== p.userId) { v.mine = false; v.owner = tenNay.get(ai) ?? v.nguoiXong; }
  }
  return out;
}

/** N142: Đã hoàn thành (Công việc) = 30 ngày gần nhất; việc xong cũ hơn ở Lưu trữ › Công việc (`cu`). */
export const DA_XONG_NGAY = 30;
/** Một lượt "Xem thêm" của Đã hoàn thành / Lưu trữ › Công việc. */
export const DA_XONG_LUOT = 20;
/** Lưu trữ để trống Từ = mọi ngày — mốc xa nhất đọc (dữ liệu PISA bắt đầu 2025). */
const MOC_XA = '2025-01-01';
const NGAY = /^\d{4}-\d{2}-\d{2}$/;
const chuTim = (s: string) => boDau(s).toLowerCase().trim();

export type LocDaXong = { nhom?: string; q?: string; lop?: number; cu?: boolean; tu?: string; den?: string; sau?: string; khoa?: string;
  /** N226 L-VT3: người khác xem — bỏ việc tay tự giao (của người không phải `x`). */ boTuGiao?: boolean;
  /** N274 (PR-59): Leader xem nhiều người — `ai` = tập người (`x` là người xem); `boQl` = "Của GV": bỏ việc quản lý của Head / GĐCN / QT (như `ownerQl` ở /my-work). */
  ai?: readonly number[]; boQl?: boolean; /** N539 ⑯: bỏ Case, PA của người khác (Admin xem). */ boCase?: boolean; /** N274: chi nhánh đang chọn ở Công việc. */ cn?: number | null;
  /** Đợt 39a-3, N549: việc người khác chỉ ở các chi nhánh này (null = mọi chi nhánh). */ chiCn?: readonly number[] | null;
  /** N234 PR-C: trang Công việc của Admin — nhóm / số theo tab Admin (`tabAdminCua`: Điểm · Báo cáo PH…). */ tabAdmin?: boolean;
  /** Chủ SP 24/12: bộ lọc đang bật ở Công việc — loại việc (link chuông, Tổng quan), khung lớp, hạn. */ loai?: string; khung?: string; loc?: string };
/** Khoá các việc đã xong từng bật Khẩn cấp (cùng khoá `ganKhan`; việc tay đã xong vẫn tính) — một câu theo khoá chính, chỉ khi lọc Khẩn cấp. */
function tungKhan(ds: readonly ViecXong[]): Set<string> {
  const giao: [string, string, number][] = [], dong: [string, string, string | null][] = [];
  for (const v of ds) { const g = giaoCuaDong(v); if (g) giao.push([v.key, ...g]); else dong.push([v.key, khoaCoKhan(v.key), v.due]); }
  return new Set((db().prepare(`SELECT json_extract(j.value, '$[0]') AS k FROM json_each(?) j JOIN viec_khan k ON k.loai = json_extract(j.value, '$[1]') AND k.ref_id = json_extract(j.value, '$[2]')
    UNION ALL SELECT json_extract(j.value, '$[0]') FROM json_each(?) j JOIN viec_khan_dong d ON d.khoa = json_extract(j.value, '$[1]') AND COALESCE(d.han, '') = COALESCE(json_extract(j.value, '$[2]'), '')`)
    .all(JSON.stringify(giao), JSON.stringify(dong)) as { k: string }[]).map((r) => r.k));
}
/**
 * N142 (v34 mục 5): `GET /my-work/da-xong` — việc đã xong của `x` (người giữ như Công việc). Mặc định 30 ngày gần nhất; `cu` = Lưu trữ (cũ hơn 30 ngày, lọc
 * `tu` – `den`, trống = mọi ngày). Tìm `q` (tên HV · mã HV · lớp · tên việc, không dấu) + `lop` lọc TRƯỚC khi đếm → `dem` = số khớp theo nhóm (tab); `nhom` chỉ
 * cắt danh sách. `loai` · `khung` lọc trước khi đếm; `loc` (hạn) thì `dem` giữ nguyên (số trên cột chưa áp lọc hạn, như việc đang làm), `demLoc` = số khớp cả hạn. Phân trang keyset theo (ngày xong ↓, khoá ↓, người làm ↓ — `catTrang`): `sau` = khoá sắp của dòng cuối lượt trước, `tiep` = con trỏ lượt sau (null = hết).
 * ponytail: dựng cả tập trong khoảng ngày rồi cắt 20 dòng (nguồn là ~10 câu trên dữ liệu sẵn có, không bảng "việc đã xong") — bảng riêng có chỉ mục nếu đo Lưu trữ chậm.
 */
/** Đợt 39a-3: Đã xong của MỘT người khác — cùng luật xem với `/my-work?nguoi=` (`viecCuaNguoi`): Admin không Case, PA (N539 ⑯), quản lý chỉ việc ở chi nhánh mình (chủ SP 06/11). */
export function daXongCuaNguoi(p: Principal, nguoi: number, o: LocDaXong, dang = gvDangXem(p, nguoi)) {
  const { xemViec, pv, x } = dang;
  return daXongCua(x, { ...o, boTuGiao: true, chiCn: pv.branchIds, boCase: xemViec === 'cham-diem' });
}
/** N274, N549: Đã xong của NHIỀU người: "Tất cả" (mình + mọi người trong phạm vi) · "gv" (người trong phạm vi, không việc quản lý). Mỗi người cùng tập với `daXongCuaNguoi`. */
export function daXongPhamVi(p: Principal, kieu: 'tat-ca' | 'gv', o: LocDaXong) {
  const pv = phamViDaXong(p, kieu);
  if (!pv) throw forbidden('Bạn chỉ xem được việc của mình.');
  return daXongCua(p, { ...o, ...pv.loc, ai: kieu === 'tat-ca' ? [p.userId, ...pv.nguoi()] : pv.nguoi() });
}
/** Phạm vi Đã xong của người xem; null = chỉ xem việc của mình (0 câu). `nguoi` đọc khi gọi. */
function phamViDaXong(p: Principal, kieu: 'tat-ca' | 'gv') {
  const cnAdmin = cnAdminXemXong(p), chiCn = cnAdmin ? gopCn(cnAdmin) : cnPhamViViec(p, kieu);   // N539 ⑯
  if (!cnAdmin && chiCn?.length === 0) return null;
  return { loc: { boQl: kieu === 'gv', chiCn, boCase: !!cnAdmin }, nguoi: () => (cnAdmin ? nguoiCuaCn(p, cnAdmin) : nguoiPhamViViec(p, kieu) ?? []) };
}
/**
 * Dòng của khoá trong Đã xong "Tất cả" của người xem — một luật cho danh sách, link và panel việc tay. Người không xem việc người khác: undefined, 0 câu.
 * Việc tay: xét việc đó qua đủ phép lọc của danh sách trước (một câu), qua được mới đọc danh sách người trong phạm vi.
 */
export function dongDaXong(p: Principal, khoa: string): ViecXong | undefined {
  const pv = phamViDaXong(p, 'tat-ca'), tay = khoaTay(khoa);
  if (!pv) return undefined;
  if (!tay) return daXongPhamVi(p, 'tat-ca', { khoa }).ds[0];
  const nguoi = docTayMot(tay, MOC_XA, demoToday())[0]?.ownerId, d = nguoi ? daXongCua(p, { khoa, ...pv.loc, ai: [p.userId, nguoi] }).ds[0] : undefined;
  return d && (nguoi === p.userId || pv.nguoi().includes(nguoi!)) ? d : undefined;
}
const khoaTay = (khoa?: string) => Number(/^mgmt:(\d+)$/.exec(khoa ?? '')?.[1]) || null;
export function daXongCua(x: Principal, o: LocDaXong) {
  const homNay = demoToday();
  const moc = addDaysIso(homNay, -DA_XONG_NGAY);
  for (const [ten, v] of [['Từ', o.tu], ['Đến', o.den]] as const) if (v && !NGAY.test(v)) throw badRequest(`Ngày ${ten} không hợp lệ (yyyy-mm-dd).`);
  if (o.tu && o.den && o.tu > o.den) throw badRequest('Từ phải trước Đến.');
  const truocMoc = addDaysIso(moc, -1);
  const w = o.cu
    ? { tu: o.tu && o.tu > MOC_XA ? o.tu : MOC_XA, den: o.den && o.den < truocMoc ? o.den : truocMoc }
    : { tu: o.khoa ? MOC_XA : moc, den: homNay, khoa: o.khoa };   // N251 ①: tra một việc theo khoá (`/my-work/mo`) — mọi ngày xong, cả việc đã sang Lưu trữ
  const tay = khoaTay(o.khoa);
  let ds = w.tu > w.den ? [] : tay ? viecTayXongMot(x, tay, w, o.ai) : viecXongCua(x, w, o.ai);
  /* N234 PR-C: dòng Admin theo dõi Báo cáo PH đã đủ hết — ở đây tới 7 ngày sau hạn đợt (PTA chọn: thấy dòng vừa xong, không giữ mãi). Không vào Lưu trữ. Mở theo khoá (tin cũ): mọi ngày, như N251 ①. */
  const cnAd = o.cu || tay || (o.ai && !o.ai.includes(x.userId)) ? [] : cnTheoDoiBc(x, ['office_admin']);
  if (cnAd.length) {
    ds = [...ds, ...dongTheoDoiBcPh(cnAd, homNay).filter((d) => !d.thieu && d.xong && (o.khoa || homNay <= addDaysIso(d.han, 7))).map((d) => ({
      ...truongDongBc(d), khung: null, ownerId: x.userId, xong: d.xong!, dung: d.xong! <= d.han,
    }) as ViecXong)];
  }
  if (o.boTuGiao || o.ai) ds = ds.filter((v) => !(v as { tuGiao?: boolean }).tuGiao || (!o.boTuGiao && v.ownerId === x.userId));
  if (o.boQl) { const ql = nguoiQuanLy(); ds = ds.filter((v) => !laViecQlRieng({ group: v.group, ownerQl: viecQuanLy(v, ql) })); }
  /* Một phép lọc cho "Tất cả", "Của GV" và chọn một người (N549: cùng tập, cùng số đếm). Chi nhánh của dòng: lớp → `cn` → HV không còn lớp thì chi nhánh của HV (một câu, chỉ khi có dòng như vậy). */
  const chiCn = o.ai && o.chiCn === undefined ? [] : o.chiCn;   // xem nhiều người mà không nói chi nhánh nào: chỉ việc của mình
  const cuaToi = (v: ViecXong) => !!o.ai && v.mine !== false;   // `x` là người xem: việc của chính mình không lọc theo quyền
  if (chiCn || o.cn != null) {
    const cnLop = (v: ViecXong) => (v.classId != null ? bangLop().get(v.classId)?.branchId : null) ?? v.cn ?? null;
    const hv = [...new Set(ds.filter((v) => v.studentId != null && cnLop(v) == null).map((v) => v.studentId))];
    const cnHv = new Map(hv.length ? (db().prepare('SELECT id, branch_id AS cn FROM students WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(hv)) as { id: number; cn: number | null }[]).map((r) => [r.id, r.cn]) : []);
    /* Không rõ chi nhánh thì bỏ, trừ việc tay "Toàn hệ thống" không lớp, không HV: giữ, như lúc đang mở (`viecCuaNguoi`); có gắn HV (`hocVienLienQuan`) thì vẫn là không rõ. */
    const toanHt = (v: ViecXong) => v.group === 'mgmt' && v.classId == null && v.studentId == null && !(v as { hocVienLienQuan?: string }).hocVienLienQuan;
    ds = ds.filter((v) => {
      const cn = cnLop(v) ?? cnHv.get(v.studentId!) ?? null;
      if (o.cn != null && cn != null && cn !== o.cn) return false;
      return !chiCn || cuaToi(v) || (cn != null ? chiCn.includes(cn) : toanHt(v));
    });
  }
  if (o.boCase) ds = ds.filter((v) => cuaToi(v) || !laViecCase(v));
  if (o.lop) ds = ds.filter((v) => v.classId === o.lop);
  if (o.loai) ds = ds.filter((v) => v.group === o.loai);
  if (o.khung) ds = ds.filter((v) => !v.khung || v.khung === o.khung);
  if (o.khoa) ds = ds.filter((v) => v.key === o.khoa);   // XM SVX: link chuông / `?viec=` tới việc đã xong — tra đúng một việc
  const q = chuTim(o.q ?? '');
  if (q) {
    const ids = [...new Set(ds.map((v) => v.studentId).filter((id): id is number => id != null))];
    const ma = new Map(ids.length ? (db().prepare('SELECT id, student_code FROM students WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(ids)) as any[])
      .map((r) => [r.id as number, chuTim(r.student_code ?? '')]) : []);
    ds = ds.filter((v) => [v.studentName, v.classCode, v.tieuDe].some((s) => s && chuTim(s).includes(q)) || (v.studentId != null && ma.get(v.studentId)?.includes(q)));
  }
  const nhomCua = o.tabAdmin ? tabAdminCua : nhomCuaViec;
  const demNhom = () => { const c: Record<string, number> = {}; for (const v of ds) { const n = nhomCua(v); c[n] = (c[n] ?? 0) + 1; } return c; };
  const dem = demNhom();
  /* Quá hạn = xong trễ hạn; Hôm nay, Tuần này theo hạn của việc. */
  const loc = LOC_NHANH.find((l) => l === o.loc && l !== 'tat-ca') as LocNhanh | undefined;
  if (loc) {
    const khan = loc === 'khan' ? tungKhan(ds) : null;
    ds = ds.filter((v) => khopLocNhanh({ due: v.due, urgency: !v.dung ? 'overdue' : v.due?.slice(0, 10) === homNay ? 'today' : 'normal', khan: khan?.has(v.key) }, loc, homNay));
  }
  const demLoc = loc && demNhom();
  if (o.nhom && o.nhom !== 'tat-ca') ds = ds.filter((v) => nhomCua(v) === o.nhom);
  const { trang, tiep } = catTrang(ds, o.sau);
  return { ds: trang, dem, ...(demLoc && { demLoc }), tiep, tu: w.tu, den: w.den };
}
/**
 * Một lượt "Xem thêm": sắp và cắt cùng một phép so (`<`) trên cùng một khoá. `localeCompare` xếp dấu câu, chữ có dấu khác `<` nên từng rơi dòng ở mép trang.
 * Khoá phụ là người làm: hai người làm hai kỳ của một PA là hai dòng cùng `key`.
 */
export function catTrang<T extends Pick<ViecXong, 'xong' | 'key' | 'ownerId'>>(ds: readonly T[], sau?: string): { trang: T[]; tiep: string | null } {
  const khoa = (v: T) => `${v.xong}|${v.key}|${v.ownerId ?? ''}`;
  const con = ds.filter((v) => !sau || khoa(v) < sau).sort((a, b) => (khoa(a) < khoa(b) ? 1 : khoa(a) > khoa(b) ? -1 : 0));
  const trang = con.slice(0, DA_XONG_LUOT);
  return { trang, tiep: con.length > DA_XONG_LUOT ? khoa(trang.at(-1)!) : null };
}

/* 43b: Case sang thẳng GV mới chốt người lúc xong như mọi đường đổi chủ (`datChotTruoc`: hanChuyenLop không nhập được tệp này). */
datChotTruoc(chotTruocDoiNguoi);
