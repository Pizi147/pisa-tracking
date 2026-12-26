import { chuTron } from './chuDinhDang.ts';
import { t } from '../i18n/index.ts';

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

/** Từng hàng [nhãn, chữ còn định dạng] cho bảng của khung v75. Chữ đứng trước mọi nhãn (chữ cũ) là hàng nhãn null; nhãn chưa viết gì thì bỏ. */
export function tachMau(chu: string | null | undefined, mau: Mau): [string | null, string][] {
  const hang: [string | null, string][] = [];
  for (const l of (chu ?? '').replace(/\r\n?/g, '\n').split('\n')) {
    const tron = chuTron(l), n = mau.find((x) => dauNhan([x]).test(tron));
    if (n) {
      const m = new RegExp(`^\\s*(?:(?:[•-]|\\d{1,3}\\.)\\s+)?([*_]*)${n}([*_]*)\\s*:([*_]*)\\s*`).exec(l);
      /* Ký hiệu đậm ôm cả nhãn lẫn chữ thì cắt nhãn làm lệch cặp: lấy chữ trơn. */
      hang.push([n, m && m[1].length === m[2].length + m[3].length ? l.slice(m[0].length) : tron.replace(dauNhan([n]), '')]);
    } else if (hang.length) hang[hang.length - 1][1] += `\n${l}`;
    else hang.push([null, l]);
  }
  return hang.map(([n, x]): [string | null, string] => [n, x.replace(/^\n+|\s+$/g, '')]).filter(([, x]) => x.trim());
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

/** Ô nhãn mẫu báo ra ngoài chữ gì khi người dùng gõ `go`: chưa viết gì ngoài nhãn thì chữ trống. */
export const raMau = (go: string, mau: Mau): string => (chuThat(go, mau) ? go : '');
/** Chữ hiện trong ô: `giaTri` của nơi gọi; đang trống thì giữ đúng chữ vừa gõ (kể cả đã xoá hết nhãn). Chưa gõ, hoặc nơi gọi vừa xoá chữ thật: điền nhãn. */
export const hienMau = (giaTri: string, go: string | null, mau: Mau): string =>
  (giaTri.trim() ? giaTri : go !== null && !chuThat(go, mau) ? go : dienMau('', mau));

/** Hai bản khác nhau chỉ ở nhãn điền sẵn thì coi là một. */
export const giongMau = (a: string, b: string, mau: Mau): boolean => gonMau(dienMau(a, mau), mau) === gonMau(dienMau(b, mau), mau);

/** Ví dụ mờ sau từng nhãn (khung v75 màn 4), theo kỹ năng; chỉ để nhìn, không lưu. Không rõ kỹ năng: không có ví dụ. */
export function viDuMau(mau: Mau, kyNang: string | null | undefined): readonly string[] {
  const i = ['listening', 'reading', 'writing1', 'writing2', 'speaking'].indexOf(kyNang === 'writing' ? 'writing2' : kyNang ?? '');
  if (mau === MAU_MO_TA_CASE) return [
    [t('Section 3, điền bảng, đúng 4/10'), t('nghe được từ khoá nhưng không kịp ghi'), t('"accommodation" viết sai 2 lần')],
    [t('Passage 3, Matching Headings, đúng 2/7'), t('đọc chậm, đoán theo từ giống'), t('câu 31, 33 bỏ trống')],
    [t('thân bài chỉ kể số, chưa so sánh'), t('chưa biết chọn số nổi bật'), t('viết đủ 12 số của bảng')],
    [t('thân bài 2 chưa có ví dụ'), t('chưa lập dàn ý, câu phức sai'), t('"people is", lặp "important" 5 lần')],
    [t('Part 2 nói được 50 giây'), t('thiếu ý, hay dừng để sửa'), t('"he go", bỏ đuôi -s')],
  ][i] ?? [];
  if (mau === MAU_KET_QUA_PA) return [
    [t('Section 3 đúng 6/10, trước 4/10'), t('còn sai chính tả')],
    [t('Matching Headings đúng 4/7, trước 2/7'), t('hết giờ ở Passage 3')],
    [t('đã biết chọn số nổi bật'), t('còn ít câu so sánh')],
    [t('thân bài có đủ ví dụ'), t('câu phức còn sai')],
    [t('Part 2 nói được 90 giây, trước 50 giây'), t('còn bỏ đuôi -s')],
  ][i] ?? [];
  if (mau === MAU_NOI_DUNG_PA) return [
    [t('nghe chép hai đoạn Section 3 mỗi tuần'), t('GV chữa chính tả')],
    [t('hai bài Matching Headings mỗi tuần'), t('GV chữa ngay trên lớp')],
    [t('viết một đoạn so sánh số liệu mỗi tuần'), t('chọn số nổi bật trước khi viết')],
    [t('viết một dàn ý Task 2 mỗi tuần'), t('mỗi thân bài có một ví dụ')],
    [t('ghi âm một đề Part 2 mỗi tuần'), t('nói đủ 90 giây, không dừng để sửa')],
  ][i] ?? [];
  return [];
}
