/**
 * Đợt 61 ý 84: form sửa nhiều ô, hai người cùng mở. `cu` = giá trị LÚC MỞ của các ô gửi lên (web giữ từ lúc mở, không lấy bản tải lại sau đó).
 *  · ô gửi lên bằng lúc mở: người dùng không đổi, bỏ khỏi lần lưu (form gửi đủ ô cũng không trả ô người khác vừa sửa về cũ);
 *  · ô có đổi, mà bản đang lưu khác lúc mở và khác giá trị gửi: 409, không ghi ô nào. Web giữ chữ đang gõ; Lưu lần nữa (gửi `cu` = bản mới) là thay có chủ ý, như Chi nhánh.
 * Không gửi `cu` thì không so. `chuan`: chuẩn hoá như lúc ghi (email, số điện thoại), để Hoàn tác so đúng với bản đã lưu.
 */
import { loi } from '../util.ts';

const chu = (v: unknown): string => (v == null ? '' : Array.isArray(v) ? JSON.stringify(v.map(String).sort()) : String(v).trim());

export function boOKhongDoi<T extends Record<string, any>>(gui: T | null | undefined, hien: Record<string, unknown>, ten: Record<string, string>, o: {
  /** Tên người sửa cuối, chỉ đọc khi phải báo. */ ai: (k: string) => string | null | undefined;
  chuan?: (k: string, v: unknown) => unknown;
  /** Chữ hiện trong câu báo; `null` = không ghi giá trị (điểm đầu vào…). */ hienChu?: (k: string, v: any) => string | null;
}): T {
  const { cu, ...con } = (gui ?? {}) as Record<string, any>;
  if (!cu || typeof cu !== 'object' || Array.isArray(cu)) return con as T;
  const giong = (k: string, a: unknown, b: unknown) => {
    if (chu(a) === chu(b)) return true;
    if (!o.chuan) return false;
    const c = (v: unknown) => { try { return chu(o.chuan!(k, v)); } catch { return chu(v); } };
    return c(a) === c(b);
  };
  for (const k of Object.keys(con)) {
    if (!(k in cu) || !(k in hien) || con[k] === undefined) continue;
    if (giong(k, con[k], cu[k])) { delete con[k]; continue; }
    if (giong(k, hien[k], cu[k]) || giong(k, hien[k], con[k])) continue;
    const nay = chu(hien[k]) === '' ? 'trống' : o.hienChu ? o.hienChu(k, hien[k]) : chu(hien[k]);
    const bien = { o: ten[k] ?? k, ai: o.ai(k) ?? 'người khác' }, them = { truong: k, hien: hien[k] ?? null, ai: bien.ai, chu: nay };   // `ai`, `chu`: câu báo riêng của Hoàn tác (web `cauHoanTacTrung`)
    throw nay === null ? loi(409, '{o}: {ai} vừa sửa, chữ của bạn chưa lưu. Lưu lần nữa để thay.', bien, them)
      : loi(409, '{o}: {ai} vừa sửa thành “{hien}”, chữ của bạn chưa lưu. Lưu lần nữa để thay.', { ...bien, hien: nay.length > 120 ? `${nay.slice(0, 120)}…` : nay }, them);
  }
  return con as T;
}
