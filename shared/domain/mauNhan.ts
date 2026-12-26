import { chuTron } from './chuDinhDang.ts';

/**
 * NHÃN MẪU (Đợt 39b, N479, N494): ô Mô tả Case, Kết quả PA, Nội dung PA có nhãn điền sẵn ("Nhãn: "). Chỉ có nhãn thì coi như chưa viết gì.
 * Nhãn là chữ LƯU cùng nội dung nên không qua `t()`. Web đếm và máy chủ chặn bằng cùng hàm.
 */
export type Mau = readonly string[];
export const MAU_MO_TA_CASE: Mau = ['Phần cần cải thiện', 'Nguyên nhân', 'Ví dụ'];
export const MAU_KET_QUA_PA: Mau = ['Tiến bộ', 'Vấn đề tồn đọng'];
export const MAU_NOI_DUNG_PA: Mau = ['Tập trung', 'Lưu ý'];

/** Nhãn ở ĐẦU dòng (sau dấu thụt, dấu danh sách nếu có); "bài Ví dụ: 3" giữa dòng là chữ thật. */
const dauNhan = (mau: Mau): RegExp => new RegExp(`^\\s*(?:(?:•|-|\\d{1,3}\\.)\\s+)?(?:${mau.join('|')})\\s*:\\s*`);

/** Ô trống: mỗi nhãn một dòng. Có chữ mà chưa có nhãn nào: chữ cũ vào nhãn đầu. Đã có nhãn: giữ nguyên. */
export function dienMau(chu: string, mau: Mau): string {
  const goc = chu.trim();
  const nhan = dauNhan(mau);
  if (chuTron(goc).split('\n').some((l) => nhan.test(l))) return chu;
  const dauDs = /^(-|\d{1,3}\.) /.test(goc) ? '\n' : ' ';   // danh sách phải đứng đầu dòng mới còn là danh sách
  return mau.map((n, i) => (i || !goc ? `${n}: ` : `${n}:${dauDs}${goc}`)).join('\n');
}

/** Chữ người dùng tự viết: bỏ định dạng, bỏ nhãn đầu dòng, gộp khoảng trắng. */
export function chuThat(chu: string | null | undefined, mau: Mau): string {
  const nhan = dauNhan(mau);
  return chuTron(chu).split('\n').map((l) => l.replace(nhan, '')).join(' ').replace(/\s+/g, ' ').trim();
}

/** Bản để lưu: bỏ nhãn chưa viết gì. Nhãn có chữ ở các dòng ngay dưới (gõ xuống dòng, gạch đầu dòng) thì giữ. */
export function gonMau(chu: string, mau: Mau): string {
  const nhan = dauNhan(mau);
  const dong = chu.trim().split('\n');
  const laNhan = dong.map((l) => nhan.test(chuTron(l)));
  return dong.filter((l, i) => {
    if (!laNhan[i] || chuThat(l, mau)) return true;
    const het = laNhan.indexOf(true, i + 1);
    return dong.slice(i + 1, het < 0 ? undefined : het).some((x) => x.trim());
  }).join('\n').trim();
}

/** Hai bản khác nhau chỉ ở nhãn điền sẵn thì coi là một. */
export const giongMau = (a: string, b: string, mau: Mau): boolean => gonMau(dienMau(a, mau), mau) === gonMau(dienMau(b, mau), mau);
