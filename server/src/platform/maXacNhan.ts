/**
 * MÃ 6 SỐ GỬI QUA THƯ (Đợt 15, N361, N368) — đăng ký và quên mật khẩu.
 *
 * Bảng `ma_xac_nhan` chỉ giữ bản băm của email và của mã; mỗi (email, loại) một dòng nên gửi lại là mã cũ hỏng. Hạn 10 phút, thử 5 lần.
 * Mã không bao giờ vào log, phản hồi hay nhật ký — chỉ nằm trong thư.
 */
import crypto from 'node:crypto';
import { db } from '../db.ts';
import { HttpError, badRequest, loi } from '../util.ts';
import { hashPassword, verifyPassword } from './accounts.ts';
import { bam, cauGuiMaEmail, chanNeuBiKhoa, ghiLanThu } from './gioiHanThu.ts';
import { guiThu, khungThu } from './guiThu.ts';

export type LoaiMa = 'dang_ky' | 'quen_mk';

const HAN_PHUT = 10;
const SAI_TOI_DA = 5;
/** Hai lần gửi cho cùng một email cách nhau ít nhất từng này giây. */
export const CHO_GUI_LAI_GIAY = 60;
const GIU_DONG_GIO = 24;

const iso = (ms: number) => new Date(ms).toISOString();
const hetHan = () => badRequest('Mã đã hết hạn', { code: 'MA_HET_HAN' });

/** Mã mới, ghi đè mã cũ cùng loại. Vừa gửi chưa đủ 60 giây → 429 `CHO_GUI_LAI` (một câu ghi có điều kiện: hai yêu cầu cùng lúc chỉ một cái qua). */
export function taoMa(loai: LoaiMa, email: string, bayGio: number = Date.now()): string {
  const conn = db();
  const ma = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const { hash, salt } = hashPassword(ma);
  conn.prepare('DELETE FROM ma_xac_nhan WHERE gui_luc < ?').run(iso(bayGio - GIU_DONG_GIO * 3_600_000));
  const ghi = conn.prepare(
    `INSERT INTO ma_xac_nhan (email_bam, loai, ma_hash, ma_salt, het_han, gui_luc, sai) VALUES (?,?,?,?,?,?,0)
     ON CONFLICT(email_bam, loai) DO UPDATE SET ma_hash = excluded.ma_hash, ma_salt = excluded.ma_salt, het_han = excluded.het_han, gui_luc = excluded.gui_luc, sai = 0
      WHERE gui_luc <= ?`,
  ).run(bam(email), loai, hash, salt, iso(bayGio + HAN_PHUT * 60_000), iso(bayGio), iso(bayGio - CHO_GUI_LAI_GIAY * 1000));
  if (!ghi.changes) {
    const cu = conn.prepare('SELECT gui_luc FROM ma_xac_nhan WHERE email_bam = ? AND loai = ?').get(bam(email), loai) as { gui_luc: string } | undefined;
    const choGiay = Math.max(1, Math.ceil(CHO_GUI_LAI_GIAY - (bayGio - Date.parse(cu?.gui_luc ?? iso(bayGio))) / 1000));
    throw loi(429, 'Vừa gửi mã. Thử lại sau {giay} giây.', { giay: choGiay }, { code: 'CHO_GUI_LAI', choGiay });
  }
  return ma;
}

/**
 * Thử mã. Tính lần thử TRƯỚC khi so, bằng một câu ghi có điều kiện: gửi 20 yêu cầu cùng lúc cũng chỉ so được 5. Không chạy trong giao dịch —
 * cuộn lại là mất lần đếm. Đúng → trả dấu của mã, đưa cho `dungMa` trong giao dịch tạo tài khoản / đổi mật khẩu.
 */
export function thuMa(loai: LoaiMa, email: string, ma: unknown, bayGio: number = Date.now()): string {
  const conn = db();
  if (conn.inTransaction) throw new Error('thuMa không được chạy trong giao dịch');
  const so = typeof ma === 'string' ? ma.trim() : '';
  if (!/^\d{6}$/.test(so)) throw badRequest('Nhập đủ 6 số của mã.');
  const r = conn.prepare(
    'UPDATE ma_xac_nhan SET sai = sai + 1 WHERE email_bam = ? AND loai = ? AND het_han > ? AND sai < ? RETURNING ma_hash, ma_salt, sai',
  ).get(bam(email), loai, iso(bayGio), SAI_TOI_DA) as { ma_hash: string; ma_salt: string; sai: number } | undefined;
  if (!r) throw hetHan();
  if (!verifyPassword(so, r.ma_hash, r.ma_salt)) {
    const con = SAI_TOI_DA - Number(r.sai);
    if (con <= 0) throw loi(400, 'Mã đã sai {n} lần', { n: SAI_TOI_DA }, { code: 'MA_HET_HAN' });
    throw loi(400, 'Mã chưa đúng, còn {con} lần', { con }, { code: 'MA_SAI', con });
  }
  return r.ma_hash;
}

/** Bước giữa của quên mật khẩu: mã đúng thì chưa dùng, không tốn lần thử. */
export function kiemMa(loai: LoaiMa, email: string, ma: unknown): void {
  const dau = thuMa(loai, email, ma);
  db().prepare('UPDATE ma_xac_nhan SET sai = sai - 1 WHERE email_bam = ? AND loai = ? AND ma_hash = ? AND sai > 0').run(bam(email), loai, dau);
}

/** Dùng mã (xoá) — gọi TRONG giao dịch của việc chính. Mã đã bị yêu cầu khác dùng hoặc đã gửi mã mới → `MA_HET_HAN`, cả giao dịch cuộn lại. */
export function dungMa(loai: LoaiMa, email: string, dau: string): void {
  if (!db().prepare('DELETE FROM ma_xac_nhan WHERE email_bam = ? AND loai = ? AND ma_hash = ?').run(bam(email), loai, dau).changes) throw hetHan();
}

const CAU_THU = 'Mã dùng được trong 10 phút. Không phải bạn yêu cầu thì bỏ qua thư này.';

/** Tạo mã rồi gửi thư. Thư hỏng → bỏ mã vừa tạo, không tính vào giới hạn theo email: bấm lại được ngay. */
export async function guiMa(loai: LoaiMa, email: string, bayGio: number = Date.now()): Promise<{ choGiay: number }> {
  chanNeuBiKhoa('gui_ma_email', email, cauGuiMaEmail, bayGio);
  const ma = taoMa(loai, email, bayGio);
  try {
    await guiThu({
      toi: email, tieuDe: `${ma} là mã PISA Tracking của bạn`, chu: `${ma}\n\n${CAU_THU}`,
      html: khungThu(`<div style="font-size:32px;line-height:40px;font-weight:600;letter-spacing:.06em">${ma}</div><p style="margin:16px 0 0;color:#444d63">${CAU_THU}</p>`),
    });
  } catch (e) {
    if (e instanceof HttpError) db().prepare('DELETE FROM ma_xac_nhan WHERE email_bam = ? AND loai = ? AND gui_luc = ?').run(bam(email), loai, iso(bayGio));
    throw e;
  }
  ghiLanThu('gui_ma_email', email, bayGio);
  return { choGiay: CHO_GUI_LAI_GIAY };
}
