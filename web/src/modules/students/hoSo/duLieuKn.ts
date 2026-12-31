import {
  diemW12, duongDotTest, mondayOfDate, ngay, tuanLich, type LayLaiThi,
} from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/** DỮ LIỆU KỸ NĂNG của hồ sơ HV: kỹ năng đang chọn, thi thật của lộ trình, từng lần đo của một kỹ năng. Chỉ đọc hồ sơ đã nạp. */

/** Kỹ năng đang chọn: `overall` hoặc `category` của bảng kỹ năng (listening · reading · writing1 · writing2 · speaking · môn lớp thường). */
export type ChonKn = string;
export const OVERALL = 'overall';

/** Lượt của hồ sơ (`GET /students/:id` → `attempts`), phần màn này đọc. */
type Luot = {
  id: number; attemptNo: number; khongDuBoMon?: boolean; kind: string; status: string; lichSu?: boolean; weekStart: string | null;
  overall: number | null; expectation: number | null; vangCu?: Record<string, string> | null;
};
export type SEx = { diem: number; tuan: string; tuanMa: string };

/** Lượt kèm điểm từng ô + nhận xét MT (UI-CHART-D, `GET /students/:id`) — lớp thường: `skills` + `nguongDat`. */
export type LuotD = Luot & {
  classId?: number | null; studentId?: number | null; mode?: string;
  diemKn?: Record<string, number | null>; bands?: Record<string, number | null> | null; nhanXet?: Record<string, string>; doiKyNang?: string[]; /** N314 */ huyKn?: Record<string, number>;
  skills?: { skill: string; score: number | null; total: number | null }[] | null; /** 0 = không xét đạt (Đợt 50a). */ nguongDat?: number; /** Chọn bản "Học lại dưới" (màu điểm, N590). */ mocNguong?: string | null;
};
/** Phần lộ trình chart D đọc (`cycle` của hồ sơ). */
export type LoTrinhD = {
  ratio: boolean; target: number | null; monDangKy?: string[] | null;
  targetRevisions: { oldTarget: number | null; newTarget: number | null; effectiveFrom: string }[];
  examPlan?: { confidence: string; weekStart: string | null; month: string | null; label: string; ngay?: string } | null;
  thiThat?: { ngay: string | null; l: number | null; r: number | null; w: number | null; s: number | null; ovr: number | null; target: number | null; khongThi: boolean;
    /** RA-2511: máy chủ `coKetQuaThi` (cùng luật `CO_KET_QUA_THI_SQL`) — "đã có KQ thi thật". */ coKq?: boolean;
    /** THI-LAI-1-KN: kỹ năng lấy điểm KQ thi thật lần trước (em chỉ thi lại kỹ năng còn lại). */
    layLai?: LayLaiThi | null } | null;
  /** N254: KQ thi thật đã vào lịch sử khi chọn Học tiếp (cũ → mới). */
  thiThatTruoc?: { ngay: string | null; l: number | null; r: number | null; w: number | null; s: number | null; ovr: number | null; target: number | null; khongThi: boolean }[];
};
/** Một lần đo của kỹ năng: có điểm · vắng · thiếu điểm · không học · sắp tới. */
export type DongKn = { tuan: string; v: number | null; kv: number | null; loai: 'diem' | 'vang' | 'thieu' | 'khong' | 'sap'; a: LuotD; nhanXet: string | null; href: string };

export const KN_THI: Record<string, 'l' | 'r' | 'w' | 's'> = { listening: 'l', reading: 'r', writing1: 'w', writing2: 'w', speaking: 's' };
const kyNangDot = (k: string) => (k.startsWith('writing') ? 'writing' : k);

/** Thi thật của lộ trình FT, một nguồn cho chart D, Bảng kỹ năng và hàng Thi thật bảng Mock Test: đã nhập (kết quả / chờ) → ngày thi; chưa nhập → kế hoạch
 * thi (tuần; tuần đã qua = đã thi chờ kết quả · tháng → khối tháng). `khong` = em không thi. */
export type ThiThatD = { loai: 'kq' | 'cho' | 'du-kien'; tuan: string | null; thang: string | null; nhan: string; diem: Record<'l' | 'r' | 'w' | 's' | 'ovr', number | null>; target: number | null; layLai?: LayLaiThi | null };
/** THI-LAI-1-KN: "điểm lần trước · W2 SEP" khi kỹ năng `k` lấy điểm KQ thi thật lần trước; không thì null. */
export const chuLanTruoc = (th: ThiThatD, k: 'l' | 'r' | 'w' | 's'): string | null =>
  th.layLai?.kn.includes(k) ? [t('điểm lần trước'), th.layLai.ngay ? tuanLich(th.layLai.ngay) : null].filter(Boolean).join(' · ') : null;
export function thiThatCua(cy: LoTrinhD, homNay: string): ThiThatD | 'khong' | null {
  const tt = cy.thiThat, ke = cy.examPlan, target = tt?.target ?? cy.target;
  const trong = { l: null, r: null, w: null, s: null, ovr: null };
  if (tt?.khongThi) return 'khong';
  if (tt?.ngay) {
    const diem = { l: tt.l, r: tt.r, w: tt.w, s: tt.s, ovr: tt.ovr };
    /* RA-2511: "có KQ" = cờ máy chủ `coKq` (`coKetQuaThi` — cùng luật `CO_KET_QUA_THI_SQL`); nhập dở 1–3 kỹ năng = còn chờ. */
    return { loai: tt.coKq ? 'kq' : 'cho', tuan: mondayOfDate(tt.ngay), thang: null, nhan: ngay(tt.ngay, homNay), diem, target, layLai: tt.layLai ?? null };
  }
  if (ke?.confidence === 'week' && ke.weekStart) return { loai: (ke.ngay ? ke.ngay <= homNay : ke.weekStart <= mondayOfDate(homNay)) ? 'cho' : 'du-kien', tuan: ke.weekStart, thang: null, nhan: ke.label, diem: trong, target };
  if (ke?.confidence === 'month' && ke.month) return { loai: 'du-kien', tuan: null, thang: ke.month, nhan: ke.label, diem: trong, target };
  return null;
}

/** N254 (PTA 16/12): các lần thi thật trước Học tiếp — mỗi lần một hàng "Thi thật" (cùng kiểu hàng KQ), `ngay` để đặt đúng chỗ giữa các lượt MT. */
export const thiThatTruocCua = (cy: LoTrinhD, homNay: string): { ngay: string | null; th: ThiThatD | 'khong' }[] =>
  (cy.thiThatTruoc ?? []).map((h) => ({ ngay: h.ngay, th: h.khongThi ? 'khong' as const : { loai: 'kq' as const, tuan: h.ngay ? mondayOfDate(h.ngay) : null, thang: null,
    nhan: h.ngay ? ngay(h.ngay, homNay) : '', diem: { l: h.l, r: h.r, w: h.w, s: h.s, ovr: h.ovr }, target: h.target } }));

/**
 * Một kỹ năng: điểm từng lượt (kỳ vọng của CHÍNH lượt), S Ex (Speaking), Target bậc thang từ `targetRevisions`. Không đổi luật tính.
 */
export function duLieuKn({ kn, attempts, cy, sEx, homNay }: { kn: string; attempts: LuotD[]; cy: LoTrinhD; sEx: SEx[]; homNay: string }) {
  const nay = mondayOfDate(homNay), ratio = cy.ratio;
  const hocKn = !cy.monDangKy || cy.monDangKy.includes(kn);
  const diem = attempts.filter((a) => a.status !== 'cancelled' && !!a.weekStart).flatMap((a): DongKn[] => {
    const tuan = mondayOfDate(a.weekStart!), mt0 = a.kind === 'mt0';
    const o = ratio ? a.skills?.find((x) => x.skill === kn) : null;
    /* PTA 12/11: W1 · W2 qua `diemW12` như Tổng kết lộ trình: lượt cũ chỉ có W gộp thì W ở cả hai ô, không mất điểm. */
    const w = kn === 'writing1' ? 'w1' : kn === 'writing2' ? 'w2' : null;
    const v = ratio ? (o?.score != null && o.total ? (100 * o.score) / o.total : null)
      : w ? diemW12((x) => (x === 'writing' ? a.bands?.writing : a.diemKn?.[x]))[w] : a.diemKn?.[kn] ?? null;
    if (v === null && mt0 && tuan <= nay) return [];
    const kv = ratio ? (a.nguongDat ? a.nguongDat * 100 : null) : mt0 ? null : a.expectation;
    /* Vắng (dời / đang vắng) khác chưa có điểm (việc nhập còn nợ): hai chữ. */
    const loai = v !== null ? 'diem' : tuan > nay ? 'sap' : !hocKn ? 'khong' : a.vangCu?.[kn] || a.doiKyNang?.includes(kyNangDot(kn)) ? 'vang' : 'thieu';
    return [{ tuan, v, kv, loai, a, nhanXet: a.nhanXet?.[kn] ?? null, href: duongDotTest(a as any, kyNangDot(kn)) }];
  });
  const sex = kn === 'speaking' ? sEx.map((x) => ({ tuan: mondayOfDate(x.tuan), v: x.diem })) : [];
  /* Mức trước lần đổi đầu → mỗi lần đổi từ tuần hiệu lực (đổi Target không tô lại lượt cũ, kỳ vọng lượt vẫn của lượt). */
  const rev = [...cy.targetRevisions].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
  const target = ratio ? null : rev.length
    ? [{ tu: null, v: rev[0].oldTarget }, ...rev.map((r) => ({ tu: mondayOfDate(r.effectiveFrom), v: r.newTarget }))].filter((g): g is { tu: string | null; v: number } => g.v != null)
    : cy.target != null ? [{ tu: null, v: cy.target }] : null;
  return { diem, sex, target };
}
