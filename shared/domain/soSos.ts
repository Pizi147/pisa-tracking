/** Bảng SOS của hồ sơ Lớp Fast Track (Đợt 42b, N506): các đợt SOS của một HV đọc từ `timeline` của `/classes/:id/roster`, và so một đợt với đợt trước nó. */
import { t } from '../i18n/index.ts';

export type DotSos = { attemptId: number; muc: number; /** L · R · W · S. */ kn: string[]; overall: number | null; kyVong: number | null; /** MT còn ô chờ điểm: mức mới là tạm. */ thieu?: boolean;
  /** Trước đợt này có MT đủ điểm mà không SOS (N522 ②). */ taiDien?: boolean };
export type LuotSos = { id: number; kind?: string; status?: string; sosLevel?: number | null; truot?: readonly string[]; overall?: number | null; expectation?: number | null; thieu?: readonly string[]; /** Kết quả tạm, MT chưa đủ điểm. */ tam?: boolean };

/** Chữ cái của kỹ năng, một lần mỗi kỹ năng, thứ tự L R W S. */
export const knSos = (ds: readonly string[]): string[] => { const co = new Set(ds.map((k) => k[0].toUpperCase())); return ['L', 'R', 'W', 'S'].filter((k) => co.has(k)); };

/** Mọi MT từng SOS, cũ trước (thứ tự lượt của máy chủ); MT đã huỷ, Đầu vào không tính. */
export function dotSosCua(tl: readonly LuotSos[]): DotSos[] {
  const ds: DotSos[] = [];
  let het = false;   // từ đợt SOS gần nhất đã có MT đủ điểm, không SOS
  for (const x of tl) {
    if (x.kind === 'mt0' || x.status === 'cancelled') continue;
    if ((x.sosLevel ?? 0) >= 1) {
      ds.push({ attemptId: x.id, muc: x.sosLevel!, kn: knSos(x.truot ?? []), overall: x.overall ?? null, kyVong: x.expectation ?? null, ...(x.thieu?.length ? { thieu: true } : {}), ...(het && ds.length ? { taiDien: true } : {}) });
      het = false;
    } else if (x.sosLevel === 0 && !x.tam && !x.thieu?.length) het = true;
  }
  return ds;
}

/** Hồ sơ HV (Đợt 43a): các đợt SOS TRƯỚC lượt mới nhất (`nay`, lượt đang ghi ở đầu hồ sơ), cũ trước. */
export function sosTruocCua(ds: readonly (LuotSos & { attemptNo: number; mode?: string; provisional?: boolean })[], nay: number | null): DotSos[] {
  const moc = ds.find((x) => x.id === nay);
  if (!moc || moc.mode === 'ratio') return [];
  return dotSosCua(ds.filter((x) => x.attemptNo < moc.attemptNo).sort((a, b) => a.attemptNo - b.attemptNo).map((x) => ({ ...x, tam: !!x.provisional })));
}

export type SoSos = { loai: 'dau' | 'khong' | 'tien-bo' | 'khong-tien-bo' | 'nang-hon' | 'tai-dien' | 'thieu'; phu: string | null };
export const NHAN_SO_SOS: Record<SoSos['loai'], string> = { dau: t('Đợt đầu'), khong: t('Không SOS'), 'tien-bo': t('Tiến bộ'), 'khong-tien-bo': t('Không tiến bộ'), 'nang-hon': t('Nặng hơn'), 'tai-dien': t('Tái diễn SOS'), thieu: t('Thiếu điểm') };
/** Đợt sau một MT đã đạt (`taiDien`) là Tái diễn SOS, không so với đợt cũ (N522 ②). Mức nhẹ hơn, hoặc cùng mức mà ít kỹ năng hơn = tiến bộ. MT còn thiếu điểm thì chưa kết luận tiến bộ (chấm thêm chỉ làm nặng lên): ghi Thiếu điểm. */
export function soDotSos(truoc: DotSos | null, nay: { muc: number; kn: readonly string[]; thieu?: boolean; taiDien?: boolean }): SoSos {
  if (nay.muc === 0) return { loai: 'khong', phu: null };
  if (!truoc) return { loai: 'dau', phu: null };
  if (nay.taiDien) return { loai: 'tai-dien', phu: null };
  if (nay.thieu && (nay.muc < truoc.muc || (nay.muc === truoc.muc && nay.kn.length < truoc.kn.length))) return { loai: 'thieu', phu: null };
  if (nay.muc !== truoc.muc) return { loai: nay.muc < truoc.muc ? 'tien-bo' : 'nang-hon', phu: `SOS ${truoc.muc} → SOS ${nay.muc}` };
  return { loai: nay.kn.length < truoc.kn.length ? 'tien-bo' : 'khong-tien-bo', phu: t('{a} → {b} kỹ năng', { a: truoc.kn.length, b: nay.kn.length }) };
}
