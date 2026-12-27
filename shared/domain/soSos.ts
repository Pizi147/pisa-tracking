/** Bảng SOS của hồ sơ Lớp Fast Track (Đợt 42b, N506): các đợt SOS của một HV đọc từ `timeline` của `/classes/:id/roster`, và so một đợt với đợt trước nó. */
import { t } from '../i18n/index.ts';

export type DotSos = { attemptId: number; muc: number; /** L · R · W · S. */ kn: string[]; overall: number | null; kyVong: number | null; /** MT còn ô chờ điểm: mức mới là tạm. */ thieu?: boolean };
type LuotSos = { id: number; kind?: string; status?: string; sosLevel?: number | null; truot?: readonly string[]; overall?: number | null; expectation?: number | null; thieu?: readonly string[] };

/** Chữ cái của kỹ năng, một lần mỗi kỹ năng, thứ tự L R W S. */
export const knSos = (ds: readonly string[]): string[] => { const co = new Set(ds.map((k) => k[0].toUpperCase())); return ['L', 'R', 'W', 'S'].filter((k) => co.has(k)); };

/** Mọi MT từng SOS, cũ trước (thứ tự lượt của máy chủ); MT đã huỷ, Đầu vào không tính. */
export const dotSosCua = (tl: readonly LuotSos[]): DotSos[] => tl
  .filter((x) => x.kind !== 'mt0' && x.status !== 'cancelled' && (x.sosLevel ?? 0) >= 1)
  .map((x) => ({ attemptId: x.id, muc: x.sosLevel!, kn: knSos(x.truot ?? []), overall: x.overall ?? null, kyVong: x.expectation ?? null, ...(x.thieu?.length ? { thieu: true } : {}) }));

export type SoSos = { loai: 'dau' | 'khong' | 'tien-bo' | 'khong-tien-bo' | 'nang-hon' | 'thieu'; phu: string | null };
export const NHAN_SO_SOS: Record<SoSos['loai'], string> = { dau: t('Đợt đầu'), khong: t('Không SOS'), 'tien-bo': t('Tiến bộ'), 'khong-tien-bo': t('Không tiến bộ'), 'nang-hon': t('Nặng hơn'), thieu: t('Thiếu điểm') };
/** Mức nhẹ hơn, hoặc cùng mức mà ít kỹ năng hơn = tiến bộ. MT còn thiếu điểm thì chưa kết luận tiến bộ (chấm thêm chỉ làm nặng lên): ghi Thiếu điểm. */
export function soDotSos(truoc: DotSos | null, nay: { muc: number; kn: readonly string[]; thieu?: boolean }): SoSos {
  if (nay.muc === 0) return { loai: 'khong', phu: null };
  if (!truoc) return { loai: 'dau', phu: null };
  if (nay.thieu && (nay.muc < truoc.muc || (nay.muc === truoc.muc && nay.kn.length < truoc.kn.length))) return { loai: 'thieu', phu: null };
  if (nay.muc !== truoc.muc) return { loai: nay.muc < truoc.muc ? 'tien-bo' : 'nang-hon', phu: `SOS ${truoc.muc} → SOS ${nay.muc}` };
  return { loai: nay.kn.length < truoc.kn.length ? 'tien-bo' : 'khong-tien-bo', phu: t('{a} → {b} kỹ năng', { a: truoc.kn.length, b: nay.kn.length }) };
}
