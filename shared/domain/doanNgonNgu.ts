/**
 * P14 DICH (N19, spec 3.11): ĐOÁN ngôn ngữ chữ GV nhập ở trình duyệt — không gọi AI. Chỉ để quyết có hiện nút "Dịch".
 *   có `đ` hoặc ≥ 5 % chữ cái có dấu → vi · < 3 chữ cái / chỉ mã, số → null.
 *   PR-74: không dấu → chấm từng từ: không thể là âm tiết Việt (record, Part, names…) = 1 · từ Anh quen mà cũng là âm tiết Việt (can, on, to) = ½ ·
 *   mã / viết tắt (OK, MT1, W3 SEP, HV) bỏ qua · điểm > ½ số từ → en.
 * Tiếng Việt gõ không dấu → null (không nút): đoán sai thì tốn lượt dịch vô ích.
 */
export type NgonNguChu = 'vi' | 'en';

const TU_ANH = new Set(('the a an and or but is are was were be been has have had do does did not no to of in on at for with from by '
  + 'this that these those he she they it his her their them you we i my your our very more most good well better needs need '
  + 'should could would will can practice reading writing listening speaking skills skill student students class homework task tasks '
  + 'test score scores improve improved progress weak strong grammar vocabulary pronunciation fluency answer answers questions '
  + 'question still also only some many much time often always sometimes lack lacks makes make made mistakes errors').split(' '));

const coDau = (ch: string) => /[̀-ͯ]/.test(ch.normalize('NFD'));

export function doanNgonNgu(chu: string | null | undefined): NgonNguChu | null {
  const s = (chu ?? '').trim();
  const chuCai = s.match(/\p{L}/gu) ?? [];
  if (chuCai.length < 3) return null;
  if (/[đĐ]/.test(s)) return 'vi';
  if (chuCai.filter(coDau).length / chuCai.length >= 0.05) return 'vi';
  const tu = (s.match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => !laMa(w)).map((w) => w.toLowerCase());
  if (!tu.length) return null;
  const diem = tu.reduce((d, w) => d + (!amTietViet(w) ? 1 : TU_ANH.has(w) ? 0.5 : 0), 0);
  return diem / tu.length > 0.5 ? 'en' : null;
}

/** Mã / viết tắt: có chữ số (MT1, W3), viết hoa ≤ 4 chữ (OK, SEP, HV), "ok" — không nói lên ngôn ngữ. */
const laMa = (w: string) => /\d/.test(w) || (w.length <= 4 && w === w.toUpperCase()) || w.toLowerCase() === 'ok';

/** Âm tiết tiếng Việt gõ không dấu: phụ âm đầu? + 1–3 nguyên âm + phụ âm cuối? (hoc, nguyen, truong, nghieng). */
const AM_TIET = /^(ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdghklmnprstvx])?[aeiouy]{1,3}(ng|nh|ch|[cmnpt])?$/;
const amTietViet = (w: string) => AM_TIET.test(w.normalize('NFD').replace(/[̀-ͯ]/g, ''));

/** Hiện nút "Dịch" khi đoán được ngôn ngữ chữ và nó khác ngôn ngữ giao diện. */
export function canDich(chu: string | null | undefined, giaoDien: NgonNguChu): boolean {
  const ng = doanNgonNgu(chu);
  return ng !== null && ng !== giaoDien;
}
