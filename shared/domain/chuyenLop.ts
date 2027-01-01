/**
 * LỆNH CHUYỂN LỚP + BÀN GIAO — luật thuần (PR-CT, đặc tả §3.1f Q30-1…Q30-4, mockup 20).
 *
 * Quản lý ra lệnh: em nào, lớp chuyển đến nào, tuần bắt đầu (Thứ Hai, từ tuần sau trở đi). Tới Thứ Hai đó web tự thi hành
 * bằng luật lộ trình đang có (`lenLop.ts`). Có lệnh → phiếu bàn giao: GVBM ghi một câu mỗi em (cùng hạn), GVCN lớp
 * cũ xác nhận (hạn `hanBanGiao`, gốc 7 ngày, tính cả ngày ra lệnh). Một nguồn cho máy chủ và web.
 */
import { hanTai, lechTuThuHai } from './hanMacDinh.ts';
import { hanTruocTuanVao } from './baoPhTvv.ts';
import { CHU_TOI_THIEU } from './khac.ts';
import type { PhieuChuyen } from './suKien.ts';
import type { HuongGoiY } from './cuoiKhoa.ts';
import { NORMAL_LADDER } from './fasttrack.ts';
import type { Huong } from './lenLop.ts';
import type { ProgrammeCode } from './normal.ts';
import { tuanLich } from './hienThiNgay.ts';
import { hanChuNhat, shortDate } from './display.ts';
import { mondayOfDate } from './week.ts';
import { addDaysIso } from './sos.ts';
import { NGON_NGU, t } from '../i18n/index.ts';
import { kyHieuLop } from './tenLop.ts';
import type { DiemHv } from './diemDong.ts';
import { hienTargetKck, tachKck } from './nhapHocVien.ts';
import { fmtBand } from './display.ts';

/**
 * PR-S3 (chủ sản phẩm 02/10): bộ chữ chuyển lớp — MỘT nơi. Quyết định của Quản lý (6 hướng) gọi là "Quyết định chuyển lớp"; chữ "lệnh"
 * không còn trên màn. Ba trạng thái tách rõ: `chua` (chưa ai quyết) · `choDuyetDeXuat` (GV đã đề xuất, Quản lý chưa duyệt) ·
 * `sapChuyen(tuần)` (đã có quyết định, chưa tới tuần chuyển). Bàn giao luôn là "GVCN xác nhận bàn giao".
 * Định danh (bảng `lenh_chuyen_lop`, route `/lenh-chuyen`, khoá nhật ký `lenh_chuyen.*`) KHÔNG đổi.
 */
export const CHU_CHUYEN_LOP = {
  quyetDinh: 'Quyết định chuyển lớp',
  sua: 'Sửa quyết định…',
  huy: 'Huỷ quyết định',
  giu: 'Giữ quyết định',
  luu: 'Lưu quyết định',
  chua: 'Chưa chốt lộ trình',   // CA2-4: một khái niệm một tên — badge "n HV chưa chốt lộ trình", cột Khoá
  choDuyetDeXuat: 'Chờ Head duyệt đề xuất',
  sapChuyen: (tuan: string) => `Sắp chuyển · từ ${tuan}`,
  banGiao: 'GVCN xác nhận bàn giao',
} as const;

export const HUONG_LENH = ['len_lop', 'hoc_lai', 'fast_track', 'chuyen_lop', 'bao_luu', 'dung_hoc'] as const;
export type HuongLenh = (typeof HUONG_LENH)[number];
/** 43b: Bước tiếp chung của các HV đã tích ở Chốt lộ trình; khác nhau hoặc không ai → rỗng. */
export const huongChung = <H extends string>(ds: readonly (H | null)[]): H | '' => (ds.every((h) => h === ds[0]) && ds[0]) || '';
/** 43b: phần sửa một HV nhận từ ô áp chung: chỉ ô VỪA ĐỔI (`p`); lớp null = bỏ lớp; đổi Bước tiếp thì bỏ lớp, trùng Bước tiếp đang có thì giữ. `hop` = lớp hợp hướng của HV. */
export const suaApChung = <H extends string>(p: { huong?: H | ''; lop?: number | null; tuan?: string }, x: { huong: H | '' }, hop: (lop: number) => boolean): { huong?: H; lop?: number | null; tuan?: string } => ({
  ...(p.huong ? { huong: p.huong, ...(p.huong !== x.huong ? { lop: null } : {}) } : {}),
  ...(p.lop === null || (p.lop && hop(p.lop)) ? { lop: p.lop } : {}),
  ...(p.tuan ? { tuan: p.tuan } : {}),
});
export const NHAN_XET_TOI_THIEU = CHU_TOI_THIEU;   // N50 (6): bàn giao 15 → 8

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const congNgay = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Thứ Hai hợp lệ để bắt đầu từ tuần sau: > Thứ Hai tuần này (Q5). Trả `n` tuần kế tiếp cho ô chọn — nhãn qua `tuanLich`. "Ngay hôm nay" do ô thêm riêng. */
export function tuanChonDuoc(homNay: string, n = 6): string[] {
  const dau = mondayOfDate(homNay);
  return Array.from({ length: n }, (_, i) => congNgay(dau, 7 * (i + 1)));
}

/** OV-13l (chủ SP 15/10): tuần bắt đầu = đúng hôm nay → chuyển ngay khi lưu (không lùi về Thứ Hai, không hoàn tác). */
export const laChuyenNgay = (tuan: string | null | undefined, homNay: string): boolean => !!tuan && tuan === homNay;

/** Hợp lệ: "Ngay hôm nay" (đúng `homNay`) hoặc Thứ Hai sau tuần này. */
export function tuanHopLe(tuan: string | null | undefined, homNay: string): boolean {
  if (laChuyenNgay(tuan, homNay)) return ISO.test(homNay);
  return !!tuan && ISO.test(tuan) && !Number.isNaN(Date.parse(tuan)) && mondayOfDate(tuan) === tuan && tuan > mondayOfDate(homNay);
}
/** Các tuần xem trước Chuyển lớp dựng sẵn: hôm nay + tuần chọn được + tuần xa đang chọn (ô "Chọn tuần" không giới hạn). */
export const tuanXemTruoc = (homNay: string, tuan?: string | null): string[] => [...new Set([homNay, ...tuanChonDuoc(homNay), ...(tuan && tuanHopLe(tuan, homNay) ? [tuan] : [])])];
/** OV-13l: web gửi chuyển ngay theo lô nhỏ này (một em ~70–125 câu SQL) — một lời gọi Turso ≲ 250 câu, xa hạn 10 s. */
export const LO_CHUYEN_NGAY = 2;
/** OV-13m (rà #418): lớp thường Cuối khoá — một em 139–181 câu (bài Cuối khoá, bổ trợ Final, Lộ trình tiếp theo) → một em một lời gọi (< 150 câu). */
export const LO_CHUYEN_NGAY_THUONG = 1;
export const LOI_TUAN_BAT_DAU = 'Tuần bắt đầu phải là hôm nay hoặc từ tuần sau trở đi';

/** EN-e: thứ viết tắt theo tiếng của trang (Chủ nhật đầu, như `getUTCDay`) — MỘT mảng cho chip hạn, lịch nhỏ, "T5 15/10". */
export const THU_NGAN = NGON_NGU === 'en' ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
/** "T5" / "Thu" của một ngày ISO. */
export const thuNgan = (iso: string): string => THU_NGAN[new Date(`${iso.slice(0, 10)}T00:00:00Z`).getUTCDay()];
/** "T5 15/10" — thứ + ngày (hạn cụ thể, "Ngay hôm nay"). */
export const thuNgay = (iso: string, homNay: string): string => `${thuNgan(iso)} ${shortDate(iso, homNay)}`;
/** Nhãn tuần bắt đầu của lệnh: hôm nay → "Ngay hôm nay · T5 15/10", Thứ Hai → mã tuần. */
export const nhanTuanBatDau = (tuan: string, homNay: string): string =>
  (laChuyenNgay(tuan, homNay) ? t('Ngay hôm nay · {ngay}', { ngay: thuNgay(tuan, homNay) }) : tuanLich(tuan, homNay));

/** S3 XM-1 (L33, PTA 09/12): hạn bàn giao = Chủ nhật tuần ra lệnh (ra T6–CN thì 3 ngày sau) — cùng `hanChuNhat` của việc TVV / BPXL; GVBM = GVCN. Bỏ hạn QT chỉnh 7 ngày. */
export function hanBanGiao(ngayRaLenh: string): { gvbm: string; gvcn: string } {
  const h = hanChuNhat(ngayRaLenh);
  return { gvbm: h, gvcn: h };
}

/**
 * N20 (chủ SP 25/10, thay OV-3b "Final − 2"): mốc Chốt lộ trình lớp thường theo tuần Final (thứ Hai). Nhắc từ thứ Hai tuần trước Final · QL chốt
 * hạn thứ Năm tuần đó (quá hạn đỏ, không chặn). Final T2 21/09 → nhắc 14/09, hạn 17/09.
 */
export function mocLoTrinh(tuanFinal: string): { nhacTu: string; hanChot: string } {
  const t2 = mondayOfDate(tuanFinal.slice(0, 10));
  return { nhacTu: congNgay(t2, -7), hanChot: congNgay(t2, lechTuThuHai(hanTai('chot_lo_trinh', t2))) };   // QTV2-HAN: hạn chốt (gốc T5 tuần trước = −4)
}

/**
 * Hạn bàn giao của MỌI lệnh, máy chủ + web cùng hàm (OV-13l); GVBM = GVCN. "Từ tuần …" (`tuanVao` sau `ngay`): Chủ nhật trước tuần vào (N333).
 * "Ngay hôm nay": `hanBanGiao` (L33 Chủ nhật). N540 ②: không theo tuần Final của lớp cũ nữa.
 */
export function hanBanGiaoLenh(o: { ngay: string; tuanVao: string | null }): { gvbm: string; gvcn: string } {
  if (!o.tuanVao || o.tuanVao <= o.ngay) return hanBanGiao(o.ngay);
  const h = hanTruocTuanVao(o.tuanVao, o.ngay);
  return { gvbm: h, gvcn: h };
}

/** N540: tính LẠI hạn của lệnh đã ra — `ngay` (ngày ra) không đổi khi sửa quyết định nên có thể ra ngày đã qua: khi đó hôm nay + 3 (tối thiểu của N479). */
export function hanLenhTinhLai(o: { ngay: string; tuanVao: string | null; homNay: string }): string {
  const h = hanBanGiaoLenh(o).gvcn;
  return h >= o.homNay ? h : hanTruocTuanVao(o.tuanVao ?? o.homNay, o.homNay);
}

/** Mọi hướng có phiếu bàn giao trừ Dừng học hẳn (Q16). */
export const coPhieu = (h: HuongLenh): boolean => h !== 'dung_hoc' && h !== 'bao_luu';   // N128 ①: bảo lưu / tạm dừng không lớp đích → không bàn giao
/** N219 A3 (mục 6, [XM] #2883): MỘT cách đếm HV của lần chuyển — tên khung và đầu Tuyến: lệnh chưa huỷ, có lớp đích, có Bàn giao (= tuyến có bước Bàn giao). */
export const lenhDemHv = (l: { lop_dich_id: number | null; trang_thai: string; han_gvcn: string | null; huong: string }): boolean =>
  l.lop_dich_id != null && l.trang_thai !== 'huy' && l.han_gvcn != null && coPhieu(l.huong as HuongLenh);
/**
 * Cùng luật `coPhieu` ở SQL (+ `CON_PHIEU_SQL`) — mọi câu đọc phiếu / việc Bàn giao dùng chung. N153 ② (chủ SP 07/12): + có hạn bàn giao — lệnh tắt "Tạo Bàn giao" lưu hạn rỗng
 * (như lệnh cũ trước OV-13l): không phiếu, không việc Bàn giao GVCN / môn. Ở JS: `coPhieu(huong) && !!han_gvcn`.
 */
/**
 * N255 (chủ SP 16/12): HV chuyển nhiều lần CÙNG lớp nguồn → lệnh sau (chưa huỷ) thay lệnh cũ — lệnh cũ không còn phiếu / việc Bàn giao (GV lớp nguồn thấy MỘT dòng,
 * ghi một lần); chữ đã ghi ở lệnh cũ giữ (`ban_giao_mon` + nhật ký). Huỷ lệnh sau → lệnh cũ lại là việc. Theo chỉ mục `ix_lenh_hv`.
 */
/* N269 ⑫ (chủ SP 18/12, sửa N255): + lệnh sau đi TỪ lớp đích của lệnh này (em vào rồi rời lớp đích) — lệnh A→B không còn phiếu / việc, lớp B bỏ em khỏi Đã nhận. */
export const LENH_BI_THAY_SQL = (l: string) =>
  `EXISTS (SELECT 1 FROM lenh_chuyen_lop lsau WHERE lsau.student_id = ${l}.student_id AND (lsau.lop_nguon_id = ${l}.lop_nguon_id OR lsau.lop_nguon_id = ${l}.lop_dich_id) AND lsau.trang_thai != 'huy' AND lsau.id > ${l}.id)`;
/** N334: lệnh web tự ra vì Head quá hạn trả lời đề xuất (`nguoi_ra_lenh` khi đó là NGƯỜI GỬI — cột bắt buộc có người). Head sửa lệnh thì người ra lệnh là Head → hết đúng. */
export const LENH_TU_DUYET_SQL = (l: string) =>
  `EXISTS (SELECT 1 FROM yeu_cau_duyet ytd WHERE ytd.id = ${l}.tu_yeu_cau_id AND ytd.trang_thai = 'duyet' AND ytd.nguoi_duyet IS NULL AND ytd.nguoi_xin = ${l}.nguoi_ra_lenh)`;
/**
 * LẦN QUAY LẠI HỌC THẬT gần nhất của HV (N539 ①): mốc `resume` đứng ngay sau một lần dừng (Tạm dừng / Kết thúc học), kể cả quay lại cùng ngày. Kết thúc học CÙNG NGÀY với mốc là bước
 * nối của Lộ trình mới nên xét lần Tạm dừng / quay lại trước đó: HV đang học thì không phải quay lại (rà #2217 P2-3; mốc xong lớp, xong lộ trình cũ không tính), HV đang Tạm dừng thì phải. "Hoàn tác Kết thúc học" là hoàn tác, bỏ theo
 * tên. Hoàn tác Quay lại xoá mốc nên mọi thứ lọc theo mốc về như cũ. `cot`: ngày nghiệp vụ, hoặc giờ ghi thật (so trong cùng ngày); 'ca_hai' = JSON `[ngày, giờ ghi]`, một lần đọc. Theo chỉ mục idx_journey_student.
 */
export const LAN_QUAY_LAI_SQL = (sid: string, cot: 'event_date' | 'created_at' | 'ca_hai' = 'event_date') => `(SELECT ${cot === 'ca_hai' ? 'json_array(MAX(j.event_date), MAX(j.created_at))' : `MAX(j.${cot})`} FROM journey_events j
  WHERE j.student_id = ${sid} AND j.event_type = 'resume' AND j.title != 'Hoàn tác Kết thúc học'
    AND (SELECT CASE WHEN k.event_type = 'finish' AND k.event_date = j.event_date
          THEN (SELECT n.event_type = 'pause' FROM journey_events n WHERE n.student_id = j.student_id AND n.event_type IN ('pause', 'resume') AND (n.event_date, n.id) < (k.event_date, k.id)
            ORDER BY n.event_date DESC, n.id DESC LIMIT 1) ELSE k.event_type != 'resume' END FROM journey_events k
          WHERE k.student_id = j.student_id AND k.event_type IN ('pause', 'finish', 'resume') AND (k.event_date, k.id) < (j.event_date, j.id)
          ORDER BY k.event_date DESC, k.id DESC LIMIT 1) = 1)`;
/** Phiếu của MỘT lệnh, không xét lệnh sau — đọc thẳng một phiếu (`/lenh-chuyen/:id/ban-giao`, hồ sơ HV: phiếu cũ đã xác nhận vẫn đọc lại được). */
export const CO_PHIEU_GOC_SQL = (l: string) => `${l}.huong NOT IN ('dung_hoc', 'bao_luu') AND ${l}.han_gvcn IS NOT NULL`;
/** N539 ⑩: lệnh `l` ra trước lần quay lại học gần nhất của HV — chuyển lớp vẫn chạy (N273 c1), Bàn giao chưa làm thì thôi luôn. */
export const LENH_TRUOC_QUAY_LAI_SQL = (l: string) => `COALESCE(${l}.tao_luc < ${LAN_QUAY_LAI_SQL(`${l}.student_id`, 'created_at')}, 0)`;
/** Phiếu còn dùng của lệnh `l`: đã xác nhận thì vẫn đọc được, chưa thì HV không được nghỉ rồi quay lại sau khi ra lệnh. */
export const CON_PHIEU_SQL = (l: string) => `${CO_PHIEU_GOC_SQL(l)} AND (${l}.xac_nhan_luc IS NOT NULL OR NOT ${LENH_TRUOC_QUAY_LAI_SQL(l)})`;
export const CO_PHIEU_SQL = (l: string) => `${CON_PHIEU_SQL(l)} AND NOT ${LENH_BI_THAY_SQL(l)}`;
/**
 * Phiếu bàn giao chuyển lớp CÒN LÀ VIỆC (chưa xác nhận) — MỘT biểu thức SQL cho thẻ "Bàn giao quá hạn" (`duyet/loaiYeuCau.ts`) và quyền xem GV cũ (N68,
 * `permissions.ts`). Lệnh cũ không có phiếu (trước OV-13l: `han_gvcn` NULL — không sinh việc, không ai xác nhận) KHÔNG tính: không mở quyền xem vô hạn.
 */
export const PHIEU_BAN_GIAO_MO_SQL = (l: string) => `${l}.trang_thai != 'huy' AND ${CO_PHIEU_SQL(l)} AND EXISTS (SELECT 1 FROM students hv_pbg WHERE hv_pbg.id = ${l}.student_id AND hv_pbg.status = 'active') AND ${l}.han_gvcn IS NOT NULL AND ${l}.xac_nhan_luc IS NULL`;

/**
 * BAN-GIAO-DOT (chủ SP 26/11; PTA chốt rà #2249): ĐỢT bàn giao của MỘT lớp nguồn = các lệnh cùng TUẦN CHUYỂN (`tuan_bat_dau` quy về Thứ Hai — đúng mã tuần
 * "W3 NOV", "W1 DEC" người dùng thấy). Hiện các đợt CÒN em chưa xác nhận (mọi em của đợt đó, kể cả em đã xác nhận); đợt đã xác nhận hết thì không hiện, không đếm.
 * `chon` (lệnh người dùng mở thẳng — vd Sửa phiếu đã xác nhận của em đợt cũ) → thêm đúng đợt của lệnh đó. Không còn đợt chờ, không chọn → đợt mới nhất.
 * MỘT hàm cho panel Bàn giao, việc Bàn giao (Công việc, chip hồ sơ GV) và các dải hồ sơ lớp — cùng một số ở mọi nơi.
 */
export const tuanDotBanGiao = (tuan: string): string => mondayOfDate(tuan);
/** N80 (chủ SP 28/11): `conViec` = lệnh còn việc của người xem — mặc định "chưa xác nhận" (GVCN); GVBM: còn môn mình chưa ghi (GVCN xác nhận không thay phần GVBM). */
export function dotBanGiao<T extends { id: number; tuan_bat_dau: string; xac_nhan_luc?: string | null }>(ds: readonly T[], chon?: number | null,
  conViec: (l: T) => boolean = (l) => !l.xac_nhan_luc): T[] {
  const mo = new Set(ds.filter(conViec).map((l) => tuanDotBanGiao(l.tuan_bat_dau)));
  const lc = chon ? ds.find((l) => l.id === chon) : undefined;
  if (lc) mo.add(tuanDotBanGiao(lc.tuan_bat_dau));
  const moiNhat = ds.map((l) => tuanDotBanGiao(l.tuan_bat_dau)).sort().at(-1);
  if (!mo.size && moiNhat) mo.add(moiNhat);
  return ds.filter((l) => mo.has(tuanDotBanGiao(l.tuan_bat_dau)));
}

/** Tạm dừng học (bảo lưu) và Dừng học hẳn không có lớp chuyển đến. */
export const canLopDich = (h: HuongLenh): boolean => h !== 'bao_luu' && h !== 'dung_hoc';

/** OV-9: Target của lệnh — số, "KCK" (chưa có Target), hoặc "6.5 KCK" (Target + dấu KCK). Lưu `muc_tieu` + `khong_cam_ket` riêng. */
export type MucTieuLenh = number | 'KCK' | `${number} KCK`;
/** Band Target 0–9 bước 0,5 — một luật cho mọi ô Target (VN-1). */
export const laBandLenh = (m: unknown) => typeof m === 'number' && m >= 0 && m <= 9 && Math.round(m * 2) === m * 2;
/** MucTieuLenh → Target + dấu KCK. Phần số sai → target NaN (nơi gọi kiểm bằng `mucTieuHopLe`). */
export function tachMucTieu(m: MucTieuLenh | string | null | undefined): { target: number | null; kck: boolean } {
  if (typeof m === 'number') return { target: m, kck: false };
  const t = tachKck(m ?? '');
  const so = String(t.so ?? '').trim().replace(',', '.');
  return { target: so ? Number(so) : null, kck: t.kck };
}
/** Target + dấu KCK → MucTieuLenh (`null` khi không có gì). */
export const ghepMucTieu = (target: number | null | undefined, kck: boolean | null | undefined): MucTieuLenh | null =>
  kck ? (target != null ? `${target} KCK` as MucTieuLenh : 'KCK') : target ?? null;
/** Hiện Target của lệnh: "6.5 · KCK" · "— · KCK" · "6.5". */
export const hienMucTieu = (m: MucTieuLenh): string => {
  const t = tachMucTieu(m);
  return hienTargetKck(t.target !== null ? fmtBand(t.target) : null, t.kck);
};
const mucTieuHopLe = (m: MucTieuLenh | null | undefined) => {
  if (m === null || m === undefined) return false;
  const t = tachMucTieu(m);
  return t.target === null ? t.kck : laBandLenh(t.target);
};

/**
 * PR-LCa (LCa-2, Q2): Target Lên FT khi Quản lý không gửi — Target ghi ở Lộ trình tiếp theo → khoá lớp thường đang chạy (dấu KCK của khoá giữ)
 * → `null` (nơi gọi để `kiemDongLenh` báo "Ghi Target (hoặc KCK)").
 */
export function targetLenFt({ lt, khoa }: {
  lt: { mucTieu: number | null } | null; khoa: { target: number | null; kck: boolean } | null;
}): MucTieuLenh | null {
  /* OV-9: dấu KCK của khoá đi cùng Target (LTT → khoá), không thay Target. */
  return ghepMucTieu(typeof lt?.mucTieu === 'number' ? lt.mucTieu : khoa?.target ?? null, !!khoa?.kck);
}

/**
 * PR-LCa (LCa-4, R6): điền sẵn một dòng Chuyển tiếp lớp từ Lộ trình tiếp theo — Hướng của LTT; Target theo `targetLenFt` (chỉ Lên FT);
 * lớp chuyển đến = lớp dự kiến nếu hợp lệ cho hướng, không thì lớp hợp lệ DUY NHẤT cùng chi nhánh (PR-LCb), còn lại null. Không LTT / Chưa quyết → null.
 */
export function dienSanChuyenTiep(
  lt: { huong: Huong; lopDuKienId: number | null; mucTieu: number | null } | null,
  khoa: { target: number | null; kck: boolean } | null,
  candidates: readonly { id: number; ft: boolean; programmeCode: ProgrammeCode | null; branchId: number }[],
  ctx: { maTu: ProgrammeCode | null; branchId: number },
): { huong: HuongLenh; mucTieu: MucTieuLenh | null; lopDichId: number | null } | null {
  const huong = lt?.huong;
  if (!lt || (huong !== 'len_lop' && huong !== 'hoc_lai' && huong !== 'fast_track' && huong !== 'bao_luu' && huong !== 'dung_hoc')) return null;
  const mucTieu = huong === 'fast_track' ? targetLenFt({ lt, khoa }) : null;
  if (huong === 'bao_luu' || huong === 'dung_hoc') return { huong, mucTieu, lopDichId: null };
  const ma = huong === 'len_lop' ? NORMAL_LADDER[ctx.maTu as ProgrammeCode] ?? null : ctx.maTu;
  const hopLe = candidates.filter((c) => (huong === 'fast_track' ? c.ft : !c.ft && !!ma && c.programmeCode === ma));
  /* PR-LCb: ứng viên mọi chi nhánh — "lớp hợp lệ duy nhất" chỉ tính trong CÙNG chi nhánh lớp nguồn (lớp dự kiến vẫn ưu tiên trước). */
  const cungCn = hopLe.filter((c) => c.branchId === ctx.branchId);
  const lopDichId = hopLe.some((c) => c.id === lt.lopDuKienId) ? lt.lopDuKienId : cungCn.length === 1 ? cungCn[0].id : null;
  return { huong, mucTieu, lopDichId };
}

/**
 * Kiểm MỘT dòng trước khi ghi — câu lỗi tiếng Việt hoặc `null`. Lên FT (nguồn thường → đích FT): Target (0–9 bước .5 hoặc KCK)
 * bắt buộc. KHÔNG có nhánh "thiếu điểm Cuối khoá" (Q30-4: em thiếu điểm vẫn chuyển được).
 */
export function kiemDongLenh(d: {
  huong: HuongLenh | null; lopDichId: number | null; lopDichFt: boolean; nguonFt: boolean; tuan: string | null; homNay: string;
  lyDo: string | null; khacGoiY: boolean; mucTieu: MucTieuLenh | null; ngayXemLai: string | null;
}): string | null {
  if (!d.huong) return 'Chọn hướng cho HV';
  if (canLopDich(d.huong) && !d.lopDichId) return 'Chọn lớp chuyển đến';
  if (!d.tuan) return 'Chọn tuần bắt đầu.';   // HL-12: ô trống khác tuần sai
  if (!tuanHopLe(d.tuan, d.homNay)) return LOI_TUAN_BAT_DAU;
  /* N56 ② (chủ SP 20/11): chuyển lớp — Lý do tuỳ chọn (lịch sử vẫn ghi ai · lúc · lớp → lớp). Cuối khoá khác gợi ý / Bảo lưu / Dừng học giữ bắt buộc. */
  const canLyDo = d.khacGoiY || d.huong === 'bao_luu' || d.huong === 'dung_hoc';
  if (canLyDo && !(d.lyDo ?? '').trim()) return 'Ghi lý do ngắn';   // T7 (PR-MTa): không tối thiểu ký tự
  if (canLopDich(d.huong) && d.lopDichFt && !d.nguonFt && !mucTieuHopLe(d.mucTieu)) return 'Ghi Target (hoặc KCK)';
  if (d.huong === 'bao_luu' && !d.ngayXemLai) return 'Chọn tuần xem lại';
  return null;
}

/**
 * PR-UXF-a Q1 (K2-25): hướng Quản lý chọn có KHÁC Hệ thống gợi ý (luật Cuối khoá) không. Gợi ý 'len' khớp len_lop và fast_track; 'hoc_lai'
 * khớp hoc_lai. Gợi ý null (chưa đủ điểm / 50–59 % Quản lý cân nhắc) → false. Máy chủ tự tính — không tin web.
 */
export function khacGoiY(huong: HuongLenh | null, goiY: { huong: HuongGoiY } | null | undefined): boolean {
  if (!huong || !goiY?.huong) return false;
  return goiY.huong === 'hoc_lai' ? huong !== 'hoc_lai' : !(huong === 'len_lop' || huong === 'fast_track');
}

export type DongTomTatLenh = {
  ten: string; huong: HuongLenh | null;
  /** Mã lớp chuyển đến, đã kèm lộ trình nếu FT ("MB FT 105 · LT1"). */
  lopDich?: string | null; tuan?: string | null; mucTieu?: MucTieuLenh | null; ngayXemLai?: string | null;
  /** Câu phụ của em (PA bổ trợ, việc báo phụ huynh… — LT2b đưa vào), nối sau danh sách tên. */
  ghiChu?: string | null;
};

/** Câu tóm tắt màn C — một câu mỗi nhóm (hướng × lớp chuyển đến × tuần), liệt kê tên em; "Chưa gửi: …" cho em chưa quyết. */
export function tomTatLenh(ds: readonly DongTomTatLenh[], homNay: string): string[] {
  const thuTu: HuongLenh[] = ['len_lop', 'fast_track', 'chuyen_lop', 'hoc_lai', 'bao_luu', 'dung_hoc'];
  const nhom = new Map<string, DongTomTatLenh[]>();
  const chuaGui: string[] = [];
  for (const d of ds) {
    if (!d.huong) { chuaGui.push(d.ten); continue; }
    const khoa = [d.huong, d.lopDich ?? '', d.tuan ?? '', d.huong === 'bao_luu' ? d.ngayXemLai ?? '' : ''].join('|');
    nhom.set(khoa, [...(nhom.get(khoa) ?? []), d]);
  }
  const cau = [...nhom.values()]
    .sort((a, b) => thuTu.indexOf(a[0].huong!) - thuTu.indexOf(b[0].huong!))
    .map((g) => {
      const { huong, lopDich, tuan, ngayXemLai } = g[0];
      const tu = !tuan ? '' : laChuyenNgay(tuan, homNay) ? ` ${t('ngay hôm nay')}` : ` từ ${tuanLich(tuan, homNay)}`;
      const ten = g.map((x) => (huong === 'fast_track' && x.mucTieu != null ? `${x.ten}, Target ${x.mucTieu}` : x.ten)).join(', ');
      const phu = g.filter((x) => x.ghiChu).map((x) => ` ${x.ten} ${x.ghiChu}.`).join('');
      const dau = `${g.length} HV`;
      const than = huong === 'len_lop' ? `${dau} lên ${lopDich}${tu}`
        : huong === 'fast_track' ? `${dau} lên FT ${lopDich}${tu}`
        : huong === 'chuyen_lop' ? `${dau} chuyển sang ${lopDich}${tu}`
        : huong === 'hoc_lai' ? `${dau} học lại ${lopDich}${tu}`
        : huong === 'bao_luu' ? `${dau} tạm dừng học (bảo lưu)${ngayXemLai ? `, xem lại ${tuanLich(ngayXemLai, homNay)}` : ''}`
        : `${dau} dừng học hẳn${tu}`;
      return `${than} (${ten}).${phu}`;
    });
  if (chuaGui.length) cau.push(`Chưa gửi: ${chuaGui.join(', ')} (chưa quyết).`);
  return cau;
}

/**
 * PR-LCb: số đếm của việc Quản lý "Chốt lộ trình · {lớp}". `tong` em đang học; `chuaLenh` em chưa có quyết định chuyển lớp đang chờ; trong
 * `chuaLenh`: `choDuyet` có đề xuất chuyển lớp của GVCN chờ duyệt, `deXuat` có nháp của Quản lý (OV-3b), `chuaHuong` còn lại.
 */
export type DemChotLoTrinh = { tong: number; chuaLenh: number; chuaHuong: number; deXuat: number; choDuyet: number };

/**
 * Chữ dòng việc "Chốt lộ trình" (OV-3b): "8 em · 2 em chưa chọn · 6 nháp" · "6 em · đủ nháp, chưa chốt" · "1 em chưa chốt" · "1 em chờ duyệt
 * đề xuất". Mọi em đều chưa chọn → bỏ "{tong} em ·"; đã có em chốt cũng bỏ (R-B4: "7 em · 1 em chưa chọn" dễ đọc nhầm là 7 em còn dở).
 */
export function chuViecChotLoTrinh(x: DemChotLoTrinh): string {
  const conLai = x.chuaLenh - x.choDuyet;
  const chu = x.chuaHuong > 0
    ? `${x.chuaHuong === x.tong || x.chuaLenh < x.tong ? '' : `${x.tong} HV · `}${x.chuaHuong} HV chưa chọn${x.deXuat > 0 ? ` · ${x.deXuat} nháp` : ''}`
    : conLai <= 0 ? ''
    : x.deXuat === conLai && x.chuaLenh === x.tong ? `${x.tong} HV · đủ nháp, chưa chốt`
    : `${conLai} HV chưa chốt`;
  return [chu, x.choDuyet > 0 ? `${x.choDuyet} HV chờ duyệt đề xuất` : ''].filter(Boolean).join(' · ');
}

/** Trạng thái phiếu một em cho danh sách trái màn F. */
export function trangThaiPhieu(x: { soMonDaGhi: number; soMon: number; daXacNhan: boolean }): { khoa: 'da-xac-nhan' | 'mon' | 'chua-lam'; nhan: string } {
  if (x.daXacNhan) return { khoa: 'da-xac-nhan', nhan: 'Đã xác nhận' };
  if (x.soMonDaGhi > 0) return { khoa: 'mon', nhan: `Môn ${x.soMonDaGhi}/${x.soMon}` };
  return { khoa: 'chua-lam', nhan: 'Chưa xong' };
}

/**
 * N498 (đợt 42b): nhãn "Mới vào" cạnh tên HV. Đã đủ bàn giao: 14 ngày kể từ ngày muộn hơn giữa vào lớp và đủ. Chưa đủ: hết 1 tháng kể từ ngày vào; đã mất thì
 * không hiện lại. `du` = ngày câu bàn giao cuối cùng được ghi, null = còn thiếu.
 */
export function hienMoiVao(o: { vao: string; du: string | null; homNay: string }): boolean {
  const [y, m, d] = o.vao.split('-').map(Number), cuoi = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();   // tháng sau không có ngày đó → ngày cuối tháng
  const het = new Date(Date.UTC(y, m, Math.min(d, cuoi))).toISOString().slice(0, 10);
  if (!o.du) return o.homNay <= het;
  return o.du <= het && o.homNay <= addDaysIso(o.du > o.vao ? o.du : o.vao, 14);
}

/** Nút ở một dòng Sắp chuyển: mình còn nợ → Viết bàn giao; đọc được phiếu → Đọc bàn giao. */
export const nutBanGiao = (x: Pick<DaiLop['sapChuyen'][number], 'cho' | 'doc'>): 'viet' | 'doc' | null => (x.cho.some((c) => c.toi) ? 'viet' : x.doc ? 'doc' : null);

// ---------------------------------------------------------------- dữ liệu các dải (máy chủ trả, web vẽ — mockup 20: A, E, H)

export type DaiLop = {
  /** Phía lớp NGUỒN (A). OV-3b `loTrinh`: lớp thường từ thứ Hai tuần trước Final (N20) còn em chưa chốt (chỉ Quản lý) — `do` = quá hạn chốt. */
  loTrinh: { hanChot: string | null; tong: number; daChot: number; do: boolean } | null;
  banGiao: { daXacNhan: number; tong: number; hanGvcn: string | null } | null;
  /** AUDIT-1611 A1-22: dải gộp nhiều môn giữ số từng môn (`tung`) — "R 4/5 em · G+V 4/5 em" như dòng Công việc, không cộng ô thành "em". */
  banGiaoMon: { mon: string; monNgan: string; daGhi: number; tong: number; han: string | null; tung?: { monNgan: string; daGhi: number; tong: number }[] }[];
  /** BAN-GIAO-2: lệnh đã chuyển ≤ 14 ngày, phiếu xác nhận đủ (dải Bàn giao đã hết) — người viết vẫn mở / sửa phiếu. */
  daChuyen: { daXacNhan: number; tong: number } | null;
  /** Phía lớp ĐÍCH (H). */
  sapNhan: { /** Đợt 25b b5: mỗi tuần vào lớp một đoạn, tuần gần trước; `hv` có tên khi cả dải ≤ 3 HV. */ dot: { tuan: string; n: number; tuLop: { id: number; code: string }[]; hv: { id: number; ten: string; mo: boolean }[] }[];
    /** Mọi HV sắp vào (như chuông); `phieu` = số HV có phiếu bàn giao, `lopXem` = lớp nguồn có phiếu đã xác nhận. */ n: number; phieu: number; lopXem: number | null; tuLop: { id: number; code: string }[]; tuan: string; daXacNhan: number; /** PR-85: ≤ 3 HV có tên; `mo` = xem được hồ sơ */ hv: { id: number; ten: string; mo: boolean }[] } | null;
  /** BAN-GIAO-2: em đã vào lớp ≤ 14 ngày (cùng cửa sổ dải hồ sơ HV) — GV lớp mới đọc bàn giao. */
  daNhan: { n: number; tuLop: { id: number; code: string }[]; tuan: string; daXacNhan: number } | null;
  /** PR-S5F-a: lệnh của lớp thường (nguồn) đã tới tuần mà CHƯA chuyển được — chỉ Quản lý thấy, sửa ở trang Cuối khoá. */
  chuaChuyenDuoc: { n: number; loi: string } | null;
  /** OV-3c: lớp FT — số đợt em vào từ FOU/BE/ELE còn trong 4 tuần (cách xem "Kết quả đầu ra"); 0 = ẩn. */
  kqdrDot: number;
  /** PR-B: việc bàn giao đổi GV của lớp — đang mở (người viết `viet`, QL / GV cũ `doc`) và đã xong ≤ 14 ngày (GV mới, QL — `doc`). */
  banGiaoGv: { id: number; monNgan: string[]; nguoiMoi: string; nguoiCu: string; du: number; tong: number; han: string; /** `nhan` (Đợt 77c): GV nhận môn, phiếu còn dở; `du` = số HV đã xác nhận, đọc được. */ vai: 'viet' | 'doc' | 'nhan'; xong: boolean }[];
  /** PR-B: người xem là GV cũ chỉ xem lớp này (đã hết ô, còn hạn): `den` = "ít nhất tới"; `banGiao` = việc bàn giao còn mở của chính người đó. */
  xemTam: { /** Từng người nhận: các môn được giao, từ ngày nào (một người nhận khác ngày: mỗi ngày một mục). */ giao: { id: number; ten: string; monNgan: string[]; tu: string }[]; den: string; /** N550: còn việc cũ — xem tới khi xong, không theo `den`. */ conViec?: true; banGiao: { id: number; du: number; tong: number } | null } | null;
  /** N407 ②: người xem chưa dạy lớp, có lịch đổi GV đang chờ (chỉ xem): các ô của lần gần nhất. */
  sapDay: { monNgan: string[]; tu: string } | null;
  /** Đợt 42b (N497 ②): HV sắp đi / sắp đến của lớp, tuần gần trước. `lop` = lớp kia. `cho` = ai còn nợ câu bàn giao (`mon` null = phần GVCN; `ten` null = lớp cũ
   *  chưa có người). `phieu` = quyết định có bàn giao, `doc` = người xem đọc được phiếu lúc này, `mo` = mở được hồ sơ HV, `nghi` = HV đang tạm dừng: không ai nợ bàn giao tới khi học lại. */
  sapChuyen: { lenhId: number; studentId: number; ten: string; chieu: 'den' | 'di'; lopId: number; lop: string; huong: string; tuan: string;
    phieu: boolean; doc: boolean; mo: boolean; nghi: boolean; cho: { ten: string | null; toi: boolean; mon: string | null }[] }[];
  /** Đợt 42b (N498): HV mới vào lớp có phiếu bàn giao, còn trong hạn của nhãn (`hienMoiVao`). `phieu` = người xem đọc được. */
  moiVao: { studentId: number; lenhId: number; phieu: boolean }[];
  /** Đợt 42b: mọi HV của dải cũ đã nằm ở Sắp chuyển hoặc Mới vào → web không vẽ dải đó (`banGiao` gồm cả Bàn giao môn). */
  gop: { banGiao: boolean; sapNhan: boolean; daNhan: boolean };
  viewer: { coTheRaLenh: boolean; laGvcn: boolean; xacNhanDuoc: boolean };
};

export type DaiHocVien = {
  /** `cho-duyet` = GVCN đã đề xuất, Quản lý chưa duyệt (chưa có lệnh: `lenhId` 0, `huong` rỗng, `nguoiRaLenh` là người gửi, `tuan` có thể rỗng). */
  loai: 'sap' | 'da' | 'cho-duyet';
  lenhId: number; lopNguon: { id: number; code: string }; lopDich: { id: number; code: string } | null; huong: string; tuan: string;
  nguoiRaLenh: string | null; ngayRaLenh: string; /** N334: web tự ra vì Head quá hạn trả lời — không có người ra lệnh. */ tuDuyet?: boolean;
  /** N355: tuần của lượt MT0 đang có — quyết định lên FT chưa tới tuần chuyển. */ mt0Tuan?: string | null;
  /** `mon` (41c): từng kỹ năng của phiếu, `xong` = đã có câu bàn giao hoặc cùng GV ở lớp mới. */
  banGiao: { soMon: number; daGhi: number; mon: { ngan: string; xong: boolean }[]; hanGvcn: string | null; daXacNhan: boolean; nguoiXacNhan: string | null; ngayXacNhan: string | null; thay: boolean } | null;
  loi: string | null;
  /** Nút theo vai: bàn giao (GVCN / Quản lý thay) · bàn giao môn (GVBM) · huỷ quyết định (Quản lý, lệnh còn chờ — kể cả chưa chuyển được) · đọc bàn giao (đã xác nhận / đã chuyển). */
  nut: ('ban-giao' | 'ban-giao-mon' | 'huy-lenh' | 'doc-ban-giao' | 'hoan-tac-chuyen')[];
  mon: { ma: string; ngan: string } | null;
  /** N273 c13: id bản ghi Hoàn tác của lần "Chuyển ngay" (có khi nút `hoan-tac-chuyen`). */ dao?: number;
};
/** Đợt 43a (N477 mục 6f): một lần chuyển lớp cùng lộ trình, tên lớp cũ. `doc` = người xem mở được phiếu bàn giao; không có phiếu thì `chuyen` = phiếu chuyển lớp (chỉ xem). */
export type LopTruoc = { lenhId: number; code: string; coPhieu: boolean; doc: boolean; chuyen?: PhieuChuyen };
/** N391: ai huỷ được quyết định thì đổi được ngày (panel Chuyển lớp); Tạm dừng / Kết thúc không có lớp chuyển đến thì không. */
export const coDoiNgay = (dai: Pick<DaiHocVien, 'nut' | 'lopDich'>): boolean => dai.nut.includes('huy-lenh') && !!dai.lopDich;


// ---------------------------------------------------------------- phiếu bàn giao (máy chủ trả, web vẽ — mockup 20: F, G, Đọc bàn giao)

export type TuDien = {
  ketQua: string;
  /** 43b `sang`: Case đã đổi người phụ trách, ai giữ nay, từ ngày nào. */
  caseMo: { id: number; ten: string; nguoiNhan: string | null; sang?: { ten: string; tu: string } }[];
  yThuc: string; viecConDo: string;
};

export type PhieuMon = {
  ma: string; ten: string; ngan: string; noiDung: string | null; nguoiGhi: string | null; ghiLuc: string | null; dienThay: boolean;
  gvbm: string[];
  /** OV-3b: QL đổi hướng / lớp chuyển đến sau khi chốt — `noiDung` là chữ cũ điền sẵn, chưa tính là đã ghi. */
  lamLai: boolean;
  /** P14 DICH: id dòng `ban_giao_mon` (null = môn chưa ghi) — nút Dịch câu GVBM. */
  id: number | null;
  /** Chủ SP 30/10: môn ở lớp mới vẫn đúng GV cũ dạy → "Cùng GV · không cần bàn giao", không tính thiếu. */
  cungGv: boolean;
  /** PR-39 (chủ SP 16/12): em cần ghi môn này cho việc GVBM — CÙNG tập với việc / Tuyến (`viecBanGiaoGoc`: em đang học, phiếu sau mốc, đúng GV giữ môn…).
      Đầu panel đếm theo cờ này (trước: đếm mọi ô trừ cùng GV → "0/14 HV đã ghi" khi Tuyến ghi "13 HV chưa ghi"). Phía đích: false. */
  canGhi: boolean;
};
export type PhieuEm = {
  lenhId: number; studentId: number; ten: string; ngaySinh: string | null; maHv: string; huong: string; trangThaiLenh: string;
  lopDich: { id: number; code: string } | null; tuan: string; ngayXemLai: string | null;
  /** BAN-GIAO-DOT: đợt của em = Thứ Hai tuần chuyển (`tuanDotBanGiao`). */
  dot: string;
  hanGvbm: string | null; hanGvcn: string | null; /** N540 ②: hạn theo tuần chuyển ("Về mặc định"). */ hanMacDinh: string;
  phieu: { khoa: string; nhan: string }; soMonDaGhi: number; soMon: number;
  tuDien: TuDien | null; tuDienDaChup: boolean;
  mon: PhieuMon[];
  /** Audit 03/11 (câu 17.4): câu Writing CHUNG ghi trước khi tách W1 · W2 — chỉ đọc để GV tham khảo; W1 · W2 vẫn cần câu riêng. */
  writingCu: { noiDung: string; nguoiGhi: string | null; ghiLuc: string } | null;
  /** Mockup v11 (chủ SP duyệt 03/11): FT, phiếu chưa xác nhận — điểm TỪNG môn bàn giao (W1 · W2 riêng) của lượt mới nhất có điểm, ✓ / ✗ so kỳ vọng của lượt. */
  diemMon: DiemHv | null;
  nhanXetChung: string | null;
  xacNhan: { boi: string | null; luc: string; thay: boolean } | null;
  gvbmChuaBanGiao: string[];
  /** OV-7a: phiếu đã xác nhận mà người xem còn sửa được (tới ngày thi hành lệnh; sau đó chỉ Quản lý). */
  suaDuoc: boolean;
  /** Chủ SP 30/10 [PTA đoán]: GVCN lớp mới = GVCN lớp cũ → nhận xét chung không bắt buộc. */
  gvcnCung: boolean;
  /** N577: người xem xác nhận được phiếu này (GVCN cũ còn dạy một môn: chỉ phiếu ra lúc mình giữ lớp, N83). `cuaGvcnCu`: phần GVCN cũ, GVCN mới chọn được nhưng không tick sẵn. */
  xacNhanDuoc: boolean; cuaGvcnCu: boolean;
  /** Đợt 77c: ai còn nợ xác nhận HV này (GVCN cũ giữ phiếu, người được giao tay…), tên ở nhóm "Chờ {tên} xác nhận". Đã xác nhận thì null. */
  choTen: string | null;
  /** L05 c7 (PTA chốt 09/12): môn GVCN / QL đã bỏ khỏi bàn giao của em — dòng mờ "Khôi phục"; không trong `mon`, không đếm. */
  monBo: { ma: string; ten: string; ngan: string }[];
};
export type PhieuBanGiaoDto = {
  lop: { id: number; code: string; ct: string | null; ft: boolean; mon: { ma: string; ten: string; ngan: string }[] };
  homNay: string;
  /** `ql`: Quản lý lớp nguồn — OV-7a: sửa được phiếu đã xác nhận cả sau ngày thi hành. */
  /** `monDay` (#8): môn người xem dạy ở lớp nguồn — nút "Viết" thay "Điền thay". */
  /** N64: `lamThay` = Head làm thay GVCN (panel hiện dải, không hỏi). */
  nguoiXem: { gvcn: boolean; qlThay: boolean; monGhi: string[]; monDay: string[]; xacNhan: boolean; xemTuNguon: boolean; ql: boolean; /** N540 ③: sửa hạn, bỏ phiếu của một HV được. */ suaPhieu: boolean; lamThay: { ten: string | null } | null };
  tong: number; daXacNhan: number; hanGvcn: string | null;
  /** BAN-GIAO-DOT: các đợt đang hiện (mới trước) — "a/b đã xác nhận" từng đợt; `ds` xếp theo cùng thứ tự. */
  dot: { tuan: string; tong: number; daXacNhan: number }[];
  /** Tên em có `hanGvcn` (hạn sớm nhất trong các em chưa xác nhận). */
  hanGvcnEm: string | null;
  theoMon: { ma: string; daGhi: number; tong: number; han: string | null }[];
  ds: PhieuEm[];
};

/**
 * PANEL "LỘ TRÌNH TIẾP THEO" (PR-LCb, rà cuối I1–I3): chọn dòng gửi / lưu — hàm thuần, kiểm bằng bảng ca (LCb-x). Một dòng panel đã tính sẵn:
 * `loi` lỗi `kiemDongLenh` (null = gửi được) · `lenh` quyết định đang chờ (Hướng LTT theo lệnh + lỗi thi hành) · `daSua` QL sửa phần quyết
 * định (không tính ghi chú) · `huongLtt` Hướng Lộ trình tiếp theo đang lưu · `targetMoi` QL gõ Target hợp lệ ở ô (em Lên FT chưa có Target).
 */
export type DongPanelCk = {
  id: number; loi: string | null; huong: Huong | ''; lenh: { huong: Huong; loi: boolean } | null; daSua: boolean;
  huongLtt: Huong | null; doiGhiChu: boolean; targetMoi: boolean;
};
export type DongLuuCk<T> = { r: T; huong: Huong; target: boolean };
const giuLenh = (r: DongPanelCk) => !!r.lenh && !r.daSua && !r.lenh.loi;
/** Dòng gửi ở "Xác nhận": hợp lệ, và chưa có lệnh / QL đã sửa / lệnh lỗi thi hành. */
export const chonDongGui = <T extends DongPanelCk>(rows: readonly T[]): T[] => rows.filter((r) => !r.loi && !giuLenh(r));
/** "Chưa gửi — …" ở bước 2: chưa hợp lệ, trừ em giữ nguyên quyết định đang có. */
export const chonChuaGui = <T extends DongPanelCk>(rows: readonly T[]): T[] => rows.filter((r) => !!r.loi && !giuLenh(r));

/**
 * "Lưu hướng" (QL) / "Lưu n em" (GVCN) qua Lộ trình tiếp theo. Em có lệnh: chỉ ghi chú, Hướng = Hướng lệnh (không 409, kể cả khi QL đang sửa
 * quyết định — phần sửa đó đi "Xác nhận"). Em chưa có Hướng mà gõ ghi chú → "Chưa quyết" (không bỏ ghi chú). `target`: gửi Target ở ô (chỉ QL).
 */
export function chonDongLuu<T extends DongPanelCk>(rows: readonly T[], laQl: boolean): DongLuuCk<T>[] {
  return rows.flatMap((r): DongLuuCk<T>[] => {
    if (r.lenh) return r.doiGhiChu ? [{ r, huong: r.lenh.huong, target: false }] : [];
    if (!r.huong) return r.doiGhiChu ? [{ r, huong: 'chua_quyet', target: false }] : [];
    const target = laQl && r.targetMoi;
    return r.huong !== r.huongLtt || r.doiGhiChu || target ? [{ r, huong: r.huong, target }] : [];
  });
}

/** Sau "Xác nhận": ghi chú của em vừa xác nhận (Hướng vừa quyết; Target đã theo lệnh) + mọi dòng lưu được NGOÀI lô gửi. Em lệnh lỗi ở lại panel. */
export function chonLuuSauXacNhan<T extends DongPanelCk>(rows: readonly T[], ok: readonly number[], laQl: boolean): DongLuuCk<T>[] {
  const gui = new Set(chonDongGui(rows).map((r) => r.id));
  const xong = new Set(ok);
  return [
    ...rows.filter((r) => gui.has(r.id) && xong.has(r.id) && r.doiGhiChu).map((r) => ({ r, huong: r.huong as Huong, target: false })),
    ...chonDongLuu(rows, laQl).filter((x) => !gui.has(x.r.id)),
  ];
}

/**
 * Bản sửa còn lại sau một lần ghi (Lưu hướng / Xác nhận). `kq`: lệnh vừa gửi — em ok rời panel, em lỗi giữ. `luu`: dòng vừa PUT Lộ trình tiếp
 * theo — thành công thì bỏ ghi chú đã lưu; lỗi thì GIỮ mọi ghi chú (cả em vừa xác nhận). `dong`: đóng panel được — không lỗi, không còn sửa nào chưa ghi.
 */
export function sauGhiPanel<T extends { ghiChu?: string }>(
  dongs: Readonly<Record<number, T>>, daSua: ReadonlySet<number>,
  kq: { ok: readonly number[]; failed: readonly unknown[] }, luu: { ids: readonly number[]; loi: boolean },
): { dongs: Record<number, Partial<T>>; daSua: Set<number>; dong: boolean } {
  const xong = new Set(kq.ok);
  const daLuu = new Set(luu.loi ? [] : luu.ids);
  const con: Record<number, Partial<T>> = {};
  for (const [k, x] of Object.entries(dongs) as [string, T][]) {
    const id = Number(k);
    const { ghiChu, ...khac } = x;
    const giu: Partial<T> = xong.has(id) ? (luu.loi && ghiChu !== undefined ? { ghiChu } as Partial<T> : {}) : daLuu.has(id) ? khac as Partial<T> : x;
    if (Object.keys(giu).length) con[id] = giu;
  }
  return { dongs: con, daSua: new Set([...daSua].filter((id) => !xong.has(id))), dong: !kq.failed.length && !luu.loi && !Object.keys(con).length };
}

// ---------------------------------------------------------------- PR-CL: Chuyển lớp một em (ô gõ tên lớp + "Khi chuyển, web sẽ")

/**
 * PR-CL (B1): hướng của Chuyển lớp MỘT em — một luật cho `/transfer`, duyệt Đề xuất chuyển lớp, xem trước và lọc lớp chuyển đến.
 * Nguồn thường → đích FT = Lên FT; giữa khoá (hoặc nguồn FT) = Chuyển lớp; lớp thường đã tới Cuối khoá: cùng chương trình = Học lại, khác = Lên lớp.
 */
export function huongMotEm(
  nguon: { ft: boolean; ma: string | null }, dich: { ft: boolean; ma: string | null } | null, tuCuoiKhoa: boolean,
): 'fast_track' | 'chuyen_lop' | 'hoc_lai' | 'len_lop' {
  if (dich?.ft && !nguon.ft) return 'fast_track';
  if (!tuCuoiKhoa) return 'chuyen_lop';
  return dich?.ma === nguon.ma ? 'hoc_lai' : 'len_lop';
}

/** PR-CL (C1): dòng phụ của một lớp chuyển đến trong ô gõ tên lớp — "FT LT1 · CP · 9 em" / "ELE · CP" (GVCN không thấy sĩ số lớp khác). */
export function phuLopDich(
  c: { ft: boolean; route?: string | null; ma: string | null; branchCode?: string | null; siSo?: number | null }, coSiSo: boolean,
): string {
  return [c.ft ? `FT ${c.route ?? ''}`.trim() : kyHieuLop(c.ma, null), c.branchCode, coSiSo && typeof c.siSo === 'number' ? `${c.siSo} HV` : null]
    .filter(Boolean).join(' · ');
}

export type DuLieuKhiChuyen = {
  nguonFt: boolean; dichFt: boolean;
  /** `luatDoiLop(...).khoa` — giữ lộ trình/khoá đang chạy hay đóng rồi mở mới. */
  khoa: 'giu' | 'dong-mo';
  routeNguon: string | null; routeDich: string | null; maNguon: string | null;
  /** Lớp đích liên tục có Checkpoint (KET, PET). */ dichCp?: boolean;
  /** Thường → FT: MT0 sẽ là đầu vào; `tuXep` = mã tuần MT0 tự xếp (chưa có MT0), null = MT0 đã có, `dangO` = mã tuần của lượt đó (N355). */
  mt0: { tuXep: string | null; dangO?: string | null } | null;
  /** Thường → FT: Target đã có (§7 giữ như cũ) — null thì web hỏi. */
  target: { giaTri: MucTieuLenh; nguon: 'gvcn' | 'khoa' | 'quyet-dinh' } | null;
  /** FT → thường (B4): đúng việc `veLopThuong` sẽ làm. */
  veThuong: { mt0: { coDiem: boolean; kyNang: string[] } | null; mockHuy: string[]; giuDiem: string[] } | null;
  soCase: number; dongCase: 'ft' | 'normal' | null;
  doiChiNhanh: boolean;
};

/** N562: KET, PET sang lớp khác cùng chương trình. */
export const CP_THEO_LOP_MOI = 'Checkpoint chưa thi theo lịch lớp mới';
const cauMt0TuXep = (tuan: string): string => `MT0 làm đầu vào, tự xếp ${tuan}`;
/** N347: dòng MT0 của khối "Khi chuyển, web sẽ" theo tuần vào FT đang chọn. */
export const khiChuyenTheoTuan = (dong: readonly string[], mt0: { tuXep: string | null; theoTuan?: Record<string, string> } | null | undefined, tuan: string): string[] =>
  dong.map((c) => (mt0?.tuXep && mt0.theoTuan?.[tuan] && c === cauMt0TuXep(mt0.tuXep) ? cauMt0TuXep(mt0.theoTuan[tuan]) : c));

/**
 * PR-CL (B3): khối "Khi chuyển, web sẽ" — một nơi tính, web chỉ vẽ. Dòng rỗng bỏ. `canhBao` (viền vàng) khi FT → thường (học lại sau khi đã lên).
 * Chữ khớp mockup phần 2 + §7; Case theo đúng `dongCase` của `luatDoiLop`.
 */
export function dongKhiChuyen(x: DuLieuKhiChuyen): { khiChuyen: string[]; canhBao: boolean } {
  const ct = kyHieuLop(x.maNguon, null) ?? 'lớp thường';
  const dong: string[] = [];
  if (!x.nguonFt && x.dichFt) {
    dong.push(`Đóng lộ trình ${ct}, mở lộ trình FT ${x.routeDich ?? 'LT1'}`, 'Huỷ bài chưa tới tuần');   // N540 ①
    if (x.mt0) dong.push(x.mt0.tuXep ? cauMt0TuXep(x.mt0.tuXep) : `MT0 làm đầu vào${x.mt0.dangO ? `, đang ở ${x.mt0.dangO}` : ''}`);
    if (x.target) dong.push(`Target ${hienMucTieu(x.target.giaTri)} (${x.target.nguon === 'gvcn' ? 'GVCN ghi' : x.target.nguon === 'quyet-dinh' ? 'đã quyết' : 'khoá'})`);
  } else if (x.nguonFt && !x.dichFt) {
    dong.push(`Đóng lộ trình FT ${x.routeNguon ?? ''}`.trim());
    const v = x.veThuong;
    if (v?.mt0) dong.push(v.mt0.coDiem ? 'MT0 → “MT0 · không dùng”' : 'Huỷ MT0 chưa có điểm');
    if (v?.mockHuy.length) dong.push(`Huỷ ${v.mockHuy.length} bài Mock chưa có điểm (${v.mockHuy.join(', ')})`);
    if (v?.giuDiem.length) {
      const theoBai = new Map<string, string[]>();
      for (const s of v.giuDiem) { const [bai, ky] = s.split(' '); theoBai.set(bai, [...(theoBai.get(bai) ?? []), ky]); }
      dong.push(`Giữ điểm đã có (${[...theoBai].map(([bai, ky]) => `${bai} ${ky.join(', ')}`).join('; ')})`);
    }
  } else if (x.khoa === 'giu') {
    /* LO-TRINH-THEO-HV (chủ SP 11/11): FT → FT giữ lộ trình của EM, kể cả lớp đích khác lộ trình. */
    dong.push(x.nguonFt ? `Giữ lộ trình FT ${x.routeNguon ?? ''}`.trim() : `Giữ khoá ${ct}`);
    dong.push(x.nguonFt ? 'MT chưa làm bài chuyển sang lớp mới' : x.dichCp ? CP_THEO_LOP_MOI : 'Bài chưa làm chuyển sang lớp mới');
  } else {
    dong.push('Đóng lộ trình cũ và mở lộ trình mới theo lớp chuyển đến', 'Huỷ bài chưa tới tuần');
  }
  /* OV-13l (chủ SP 15/10): đổi chương trình → khoá cũ đóng, điểm ở lại khoá cũ; "điểm đi theo" chỉ khi cùng chương trình (giữ lộ trình). */
  if (x.khoa !== 'giu' && !(x.nguonFt && !x.dichFt)) dong.push('Điểm đã có ở lại khoá cũ (xem ở hồ sơ)');
  /* 43b: Case không tự đóng thì sang GV lớp mới đúng ngày, kể ở khối "Case đổi GV" (`xemChuyenLop.caseDoiGv`). */
  if (x.soCase && x.dongCase) {
    dong.push(x.dongCase === 'ft' ? `${x.soCase} Case đang mở: tự đóng “Lên FT”`   /* N273 c10: lên FT không giữ GV cũ */
      : `${x.soCase} Case FT: GV cũ làm nốt kỳ cuối rồi tự đóng`);
  }
  if (x.doiChiNhanh) dong.push('Head chi nhánh mới và GVCN lớp mới được báo');
  return { khiChuyen: dong, canhBao: x.nguonFt && !x.dichFt };
}

// ---------------------------------------------------------------- Chuyển lớp nhiều em (PR-CL C1)

/** Tối đa em một lần ở panel nhiều em (mỗi em một lời gọi `/transfer`). */
export const TOI_DA_NHIEU_EM = 50;

/** Một dòng khối "Khi chuyển, web sẽ" nhiều em: "{Tên} · FT → Thường: đóng lộ trình FT LT1 · …" — dòng `dongKhiChuyen` nối " · ", chữ thường đầu (trừ chữ viết tắt MT0, FT…). */
export function tomTatChuyenEm(ten: string, nguonFt: boolean, dichFt: boolean, khiChuyen: readonly string[]): string {
  const thuong = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
  return `${ten} · ${nguonFt ? 'FT' : 'Thường'} → ${dichFt ? 'FT' : 'Thường'}: ${khiChuyen.map(thuong).join(' · ')}`;
}

/** Em sẽ gửi = đánh dấu, đã chọn lớp, chưa chuyển xong; bỏ qua = đánh dấu mà chưa chọn lớp (chân "Chuyển n · Bỏ qua k (chưa chọn lớp)"). */
export function chonGuiNhieuEm<T extends { chon: boolean; lop: number | null; xong?: boolean }>(rows: readonly T[]): { gui: T[]; boQua: number } {
  const conLai = rows.filter((r) => r.chon && !r.xong);
  return { gui: conLai.filter((r) => r.lop !== null), boQua: conLai.filter((r) => r.lop === null).length };
}

/** §7: hỏi Target CHỈ khi Lên FT từ lớp thường mà em chưa có Target nào (`targetSan` của xem trước = null). Dùng cho panel một em và nhiều em. */
export const canHoiTarget = (nguonFt: boolean, dichFt: boolean, targetSan: MucTieuLenh | null | undefined): boolean =>
  !nguonFt && dichFt && targetSan === null;

/** `coKck` = false: người này không đặt được KCK. Ô Target ở Chuyển lớp (một em + nhiều em): "6,5" / "6.5" / "kck" → giá trị; trống → "Chưa điền"; sai → lỗi tại ô (cùng luật `kiemDongLenh` của máy chủ). */
export function docOTarget(v: string, coKck = true): { giaTri: MucTieuLenh | undefined; loi: string | null } {
  const s = v.trim().replace(',', '.');
  if (!s) return { giaTri: undefined, loi: 'Chưa điền' };
  const t = tachMucTieu(s);
  const g = t.kck ? ghepMucTieu(t.target, true)! : Number(s);
  if (!coKck) return !t.kck && mucTieuHopLe(g) ? { giaTri: g, loi: null } : { giaTri: undefined, loi: 'Gõ band 0–9, bước 0,5 (ví dụ 6.5)' };
  return mucTieuHopLe(g) ? { giaTri: g, loi: null } : { giaTri: undefined, loi: 'Gõ band 0–9, bước 0,5 (ví dụ 6.5), thêm KCK nếu không cam kết' };
}

/**
 * #8 (G4-05, bản rà 11/11): ô "Lớp chuyển đến" — lớp hay chọn nhất lên đầu: cùng chi nhánh, rồi cùng loại (FT ↔ FT cùng lộ trình · lớp thường cùng chương
 * trình), rồi mã lớp theo số (MB FT 102 trước MB FT 103). Không bỏ lớp nào.
 */
export function xepLopDich<T extends { code: string; chiNhanhId: number; ft: boolean; route: string | null; ma: string | null }>(
  lop: readonly T[], nguon: { chiNhanhId: number; ft: boolean; route: string | null; ma: string | null },
): T[] {
  const diem = (l: T) => (l.chiNhanhId === nguon.chiNhanhId ? 0 : 4) + (l.ft === nguon.ft ? 0 : 2) + ((nguon.ft ? l.route === nguon.route : l.ma === nguon.ma) ? 0 : 1);
  return [...lop].sort((a, b) => diem(a) - diem(b) || a.code.localeCompare(b.code, 'vi', { numeric: true }));
}

/** d17 "Cần lưu ý" gọn: Case cùng đầu ("Final Test FOU · Listening không đạt", "Final Test FOU · Reading không đạt") → "Final Test FOU · Listening · Reading không đạt". */
export function gopCase(ten: readonly string[]): string[] {
  const nhom = new Map<string, string[]>();
  for (const x of ten) {
    const i = x.indexOf(' · ');
    const [dau, sau] = i < 0 ? [x, ''] : [x.slice(0, i), x.slice(i + 3)];
    nhom.set(dau, [...(nhom.get(dau) ?? []), sau]);
  }
  return [...nhom].map(([dau, ds]) => {
    const co = ds.filter(Boolean);
    if (!co.length) return dau;
    const duoi = co.every((s) => s.endsWith(' không đạt')) ? ' không đạt' : '';
    return `${dau} · ${co.map((s) => (duoi ? s.slice(0, -duoi.length) : s)).join(' · ')}${duoi}`;
  });
}

/** d17 "Cần lưu ý chỉ ngoại lệ": việc dở tự điền ("Không có" = không ngoại lệ → null). */
export const viecDoNgoaiLe = (v: string): string | null => (v && v !== 'Không có' ? v : null);
