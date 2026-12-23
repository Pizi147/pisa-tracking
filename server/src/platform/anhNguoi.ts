/**
 * ẢNH ĐẠI DIỆN (N369, chủ SP 23/12). Mỗi người chỉ đổi ảnh của CHÍNH MÌNH; ai đăng nhập cũng xem được. `users.anh` = khoá tệp đang dùng, `users.anh_truoc` = khoá
 * trước đó cho Hoàn tác — kho giữ tối đa hai tệp mỗi người. Loại tệp nhận theo BYTE đầu, không tin header gửi lên (SVG / HTML không lọt).
 */
import crypto from 'node:crypto';
import { db, tx } from '../db.ts';
import type { Principal } from '../permissions.ts';
import { badRequest, notFound } from '../util.ts';
import { uploadsDir } from './attachments.ts';
import { ghiNhanViecNenKhoTep, khoTepHienTai } from './khoTep.ts';

export const TRAN_ANH_NGUOI = 300 * 1024;
const LOAI = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' } as const;

const loaiTheoByte = (d: Buffer): keyof typeof LOAI | null =>
  d.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'png'
    : d.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? 'jpg'
      : d.toString('latin1', 0, 4) === 'RIFF' && d.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : null;
const tenTep = (khoa: string) => khoa.slice(khoa.lastIndexOf('/') + 1);
const kho = () => khoTepHienTai(uploadsDir());
const xoaNen = (khoa: string | null) => {
  if (khoa) ghiNhanViecNenKhoTep(kho().xoa(khoa).catch((e) => console.error('[ảnh đại diện] không xoá được', khoa, e)));
};
const cua = (id: number) => db().prepare('SELECT anh, anh_truoc AS truoc FROM users WHERE id = ?').get(id) as { anh: string | null; truoc: string | null };
const dat = (id: number, anh: string | null, truoc: string | null) => { db().prepare('UPDATE users SET anh = ?, anh_truoc = ? WHERE id = ?').run(anh, truoc, id); };

/** { [id tài khoản]: tên tệp } — cả app đọc một lần. */
export function dsAnh(): Record<string, string> {
  return Object.fromEntries((db().prepare("SELECT id, anh FROM users WHERE anh IS NOT NULL AND status = 'active'").all() as { id: number; anh: string }[]).map((r) => [r.id, tenTep(r.anh)]));
}

export async function docAnh(userId: number, tep: string): Promise<{ duLieu: Buffer; mime: string }> {
  const khoa = cua(userId)?.anh;
  const duLieu = khoa && tenTep(khoa) === tep ? await kho().doc(khoa) : null;
  if (!duLieu) throw notFound('Không tìm thấy ảnh');
  return { duLieu, mime: LOAI[loaiTheoByte(duLieu) ?? 'png'] };
}

export async function datAnh(p: Principal, duLieu: unknown) {
  if (!Buffer.isBuffer(duLieu) || !duLieu.length) throw badRequest('Chưa chọn ảnh.');
  if (duLieu.length > TRAN_ANH_NGUOI) throw badRequest('Ảnh quá lớn: tối đa 300 KB.');
  const loai = loaiTheoByte(duLieu);
  if (!loai) throw badRequest('Chỉ nhận ảnh PNG, JPG, WebP.');
  const khoa = `anh-nguoi/${p.userId}/${crypto.randomBytes(16).toString('hex')}.${loai}`;
  await kho().ghi(khoa, duLieu, LOAI[loai]);
  let bo: string | null;
  try {
    bo = tx(() => { const c = cua(p.userId); dat(p.userId, khoa, c.anh); return c.truoc; });
  } catch (e) { xoaNen(khoa); throw e; }
  xoaNen(bo);
  return { anh: tenTep(khoa) };
}

/** Đang không có ảnh thì không làm gì — bấm hai lần không mất ảnh để Hoàn tác. */
export function boAnh(p: Principal) {
  xoaNen(tx(() => { const c = cua(p.userId); if (!c.anh) return null; dat(p.userId, null, c.anh); return c.truoc; }));
  return { anh: null };
}

export function hoanTacAnh(p: Principal) {
  return tx(() => { const c = cua(p.userId); dat(p.userId, c.truoc, c.anh); return { anh: c.truoc && tenTep(c.truoc) }; });
}
