/** N623 (chủ SP 02/01): chữ của panel Trao đổi với PH · Chuyển lớp nhiều HV. Mô tả chỉ đếm HV; tên từng HV nằm ở dòng gập "Mô tả việc chính". */
import { t } from '../../../../shared/i18n/index.ts';
import { soSanhLop } from '../../../../shared/domain/tenLop.ts';

/** Mã lớp, mã tuần không bẻ xuống dòng. */
const lien = (s: string) => s.replace(/ /g, '\u00a0');
/** Câu Mô tả: mỗi lớp cũ → lớp mới một cụm, bỏ HV đã bỏ việc; cùng tuần thì tuần đứng cuối câu. `cauMot` = câu máy của việc một HV, lấy người báo. */
export function cauChuyenLopNhieu(ds: readonly { trangThai: string; lopCu?: string | null; lopMoi?: string | null; tuan?: string | null }[], cauMot?: string | null): string | null {
  const cum = new Map<string, { n: number; lop: string; lopMoi: string; tuan: string }>();
  for (const x of ds) {
    if (x.trangThai === 'bo' || !x.lopCu || !x.lopMoi || !x.tuan) continue;
    const khoa = `${x.lopCu}|${x.lopMoi}|${x.tuan}`, c = cum.get(khoa);
    if (c) c.n += 1; else cum.set(khoa, { n: 1, lop: lien(x.lopCu), lopMoi: lien(x.lopMoi), tuan: lien(x.tuan) });
  }
  const cs = [...cum.values()].sort((a, b) => soSanhLop({ code: a.lop }, { code: b.lop }) || soSanhLop({ code: a.lopMoi }, { code: b.lopMoi }));
  if (!cs.length) return null;
  const ai = cauMot?.match(/^(.+?) báo (?:lại )?PH/)?.[1] ?? 'TVV', motTuan = cs.every((c) => c.tuan === cs[0].tuan);
  const chu = cs.map((c) => (motTuan && cs.length > 1 ? t('{n} HV chuyển {lop} → **{lopMoi}**', c) : t('{n} HV chuyển {lop} → **{lopMoi}** từ {tuan}', c))).join(', ');
  return motTuan && cs.length > 1 ? t('{ai} báo PH: {cum}, từ {tuan}.', { ai, cum: chu, tuan: cs[0].tuan }) : t('{ai} báo PH: {cum}.', { ai, cum: chu });
}

/** Một lớp cũ của dòng gập (máy chủ `moTaChinhChuyenLop`): đủ HV của lần chuyển + chữ người gõ. */
export type MoTaChinhLop<Tep = unknown> = { lop: string; ds: { ten: string; lopMoi: string; tuan: string }[]; chu: string | null; tep: Tep[]; /** Chữ người gõ theo từng việc chính (nút Dịch). */ viec?: { id: number; chu: string }[] };
export const chuMoTaChinhLop = (ds: readonly MoTaChinhLop[]): string => ds.map((m) => [
  ...(m.ds.length ? [`**${m.lop} · ${t('{n} HV', { n: m.ds.length })}**`, ...m.ds.map((x) => `- ${x.ten} → ${x.lopMoi} · ${x.tuan}`)] : []), ...(m.chu ? [m.chu] : []),
].join('\n')).filter(Boolean).join('\n');
