/** Bảng Mock Test của hồ sơ Lớp Fast Track (Đợt 42b, N487 ④): chọn MT cho dòng HV, chữ ở ô chưa có điểm. Đọc từ `timeline` của `/classes/:id/roster`. */
import { t } from '../i18n/index.ts';

type MtBang = { kind?: string; status: string; weekStart: string | null; scoredRequired: number; /** Ô phải thi, đã tới tuần, chưa có điểm. */ cho: string[] };

/**
 * MT gần nhất (`nay`) và các MT cũ, mới trước, theo THỨ TỰ LƯỢT của máy chủ (`xepLuot`, như `standing`): MT1 dời sang sau MT2 vẫn là MT cũ. Bỏ MT0 (là Đầu vào), MT đã huỷ, MT tuần sau, MT không điểm mà cũng không ô nào chờ.
 * MT của tuần này chưa có điểm nào thì chưa thành dòng (khung v75: cột Kết quả ghi "MT3 tuần này").
 */
export function mtCuaBang<T extends MtBang>(tl: readonly T[], tuanNay: string): { nay: T | null; cu: T[] } {
  const [nay = null, ...cu] = tl
    .filter((x) => x.kind !== 'mt0' && x.status !== 'cancelled' && (x.weekStart ?? '') <= tuanNay && (x.scoredRequired > 0 || (x.weekStart !== tuanNay && x.cho.length > 0)))
    .reverse();
  return { nay, cu };
}

/** Ô chưa có điểm, còn hạn: của người xem → "Chấm ›"; người khác → "chờ {tên gọi}" (chữ mờ, T5). */
export function chuCho(o: { kn: string; cuaToi: boolean; gv: string | null }): { loai: 'cham' | 'cho'; chu: string } {
  if (o.cuaToi) return { loai: 'cham', chu: t('Chấm ›') };
  const ten = o.gv?.trim().split(/\s+/).at(-1);
  return { loai: 'cho', chu: ten ? t('chờ {ten}', { ten }) : o.kn === 'speaking' ? t('chờ GV Speaking') : t('chờ GV') };
}

/** Tuần để mở trang Test từ hồ sơ Lớp: MT gần nhất người xem còn phải chấm (`luot` = "mt:3" thì đúng MT đó); null = để Test tự mở tuần này. */
export function tuanChamLop(hv: readonly { timeline: readonly { attemptNo?: number; weekStart?: string | null; periodId?: number | null; myPending: readonly string[]; choTuan?: Record<string, number | null> }[] }[], luot?: string | null): number | null {
  const tl = hv.flatMap((h) => h.timeline).filter((x) => !luot || `mt:${x.attemptNo}` === luot).sort((a, b) => (b.weekStart ?? '').localeCompare(a.weekStart ?? ''));
  const x = tl.find((y) => y.myPending.length > 0) ?? (luot ? tl[0] : undefined);
  return x ? x.choTuan?.[x.myPending[0]] ?? x.periodId ?? null : null;
}

/** Lọc `?loc=` của Tổng hợp và Mock Test: "thieu" = HV thiếu điểm từ tuần trước, "thieu-3" = thiếu ở MT3. Null = không phải lọc thiếu điểm. */
export function locThieu(loc: string): ((tl: readonly { attemptNo?: number; thieu?: readonly string[] }[]) => boolean) | null {
  const m = /^thieu(?:-(\d+))?$/.exec(loc);
  return m && ((tl) => tl.some((x) => !!x.thieu?.length && (m[1] === undefined || x.attemptNo === Number(m[1]))));
}

/** Cách xem của tab Học viên (`?che-do=`): khoá URL. */
export type CheDoHocVien = 'diem' | 'tien-do' | 'mock-test' | 'ket-qua' | 'thong-tin';
/**
 * Cách xem theo vai (khung v75 màn 8): Tổng hợp · Tiến độ trên lớp · Mock Test · Kết quả đầu ra LT Normal. Admin không xem học thuật ở lớp nên chỉ Tổng hợp, Mock Test;
 * lớp thường không có Mock Test; Kết quả đầu ra chỉ khi còn đợt (`coDot`; lớp thường: đã tới bước chốt lộ trình, ai xem lớp cũng mở được như dải "Chốt lộ trình"); TVV, CX, Admin có thêm Thông tin lớp ở cuối (PTA câu ③).
 */
export function cacCheDoLop(o: { vai: string | null; thuong: boolean; coDot: boolean }): CheDoHocVien[] {
  const hocThuat = o.vai !== 'admin';
  return ['diem', ...(hocThuat ? ['tien-do' as const] : []), ...(o.thuong ? [] : ['mock-test' as const]), ...(o.coDot && (hocThuat || o.thuong) ? ['ket-qua' as const] : []), ...(o.vai ? ['thong-tin' as const] : [])];
}
