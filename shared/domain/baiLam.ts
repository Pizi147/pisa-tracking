import { t } from '../i18n/index.ts';

/** BÀI ĐÃ LÀM trong Kết quả PA (Đợt 39b, N494): mỗi dòng "Bài, dạng bài" + "Kết quả" gõ tự do. Không phải điểm, không vẽ lên biểu đồ. */
export type DongBai = { bai: string; kq: string };
export const BAI_TOI_DA = 20;
export const BAI_CHU_TOI_DA = 200;

/** Danh sách gửi lên → danh sách để lưu: bỏ dòng trống cả hai ô; quá dài, quá nhiều, sai dạng thì ném câu tiếng Việt. */
export function chuanHoaBai(vao: unknown): DongBai[] {
  if (vao == null) return [];
  if (!Array.isArray(vao)) throw new Error(t('Bài đã làm không hợp lệ.'));
  const ds = vao.map((x) => {
    if (!x || typeof x !== 'object' || [x.bai, x.kq].some((v) => v != null && typeof v !== 'string')) throw new Error(t('Bài đã làm không hợp lệ.'));
    return { bai: String(x.bai ?? '').trim(), kq: String(x.kq ?? '').trim() };
  }).filter((x) => x.bai || x.kq);
  if (ds.length > BAI_TOI_DA) throw new Error(t('Bài đã làm: tối đa {n} dòng.', { n: BAI_TOI_DA }));
  if (ds.some((x) => x.bai.length > BAI_CHU_TOI_DA || x.kq.length > BAI_CHU_TOI_DA)) throw new Error(t('Bài đã làm: mỗi ô tối đa {n} ký tự.', { n: BAI_CHU_TOI_DA }));
  return ds;
}

/** Dòng bài trong cột `case_followups.metrics` — cột chứa chung điểm tự chấm (`skill`) và dòng bài (`bai`). */
export function docBai(raw: unknown): DongBai[] {
  if (typeof raw !== 'string' || !raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x) => typeof x?.bai === 'string').map((x) => ({ bai: x.bai, kq: String(x.kq ?? '') })) : [];
  } catch { return []; }
}
