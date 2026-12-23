/**
 * GỬI THƯ (Đợt 15, N368 ②) — một cửa cho mọi thư: mã đăng ký / quên mật khẩu, thư nhắc thứ Hai. Gmail của trung tâm, cổng 465.
 *
 * Địa chỉ người nhận, nội dung (có mã 6 số) và khoá Gmail KHÔNG bao giờ vào log: lỗi chỉ ghi mã lỗi. Riêng máy dev, bộ gửi giả
 * (`MAIL_GIA=1`) in tiêu đề — có mã — để thử được luồng; `cauHinhThu` không cho chế độ này chạy ở bản chính.
 */
import { createTransport } from 'nodemailer';
import { cauHinhThu } from '../moiTruong.ts';
import { HttpError } from '../util.ts';
import { conLaiMs } from './hanGio.ts';

type Noi = { sendMail(m: object): Promise<unknown>; close(): void };
export type Thu = { toi: string; tieuDe: string; chu: string; html: string };

const HAN_GUI_MS = 8_000;
/** Chừa cho việc ghi sau khi gửi (bỏ mã khi thư hỏng) trước lúc Netlify cắt hàm. */
const CHUA_LAI_MS = 1_500;
const hopThuGia: Thu[] = [];
/** Thư của bộ gửi giả, cũ → mới (máy dev, phép kiểm). */
export const thuDaGui = (): readonly Thu[] => hopThuGia;

/** Khung chung của mọi thư: chữ và lề đọc được trên điện thoại. `than` là HTML đã thoát ký tự. */
export const khungThu = (than: string) => `<div style="max-width:600px;margin:0 auto;padding:20px;background:#fff;color:#1a2133;font:14px/20px 'Be Vietnam Pro',Arial,sans-serif">${than}</div>`;

const loiGui = () => new HttpError(502, 'Chưa gửi được thư. Thử lại sau ít phút.', { code: 'THU_HONG' });

/** `o` chỉ cho phép kiểm: thay chỗ nối Gmail, rút hạn chờ. */
export async function guiThu(t: Thu, o: { taoNoi?: (c: object) => Noi; hanMs?: number } = {}): Promise<void> {
  const ch = cauHinhThu();
  if (!ch.bat) throw new HttpError(503, 'Chưa gửi được thư. Báo Quản trị.', { code: 'THU_TAT' });
  if (ch.gia === 'loi') throw loiGui();
  if (ch.gia) {
    hopThuGia.push(t);
    console.log(`[thu] đã gửi giả: ${t.tieuDe}`);
    return;
  }
  /* Hạn từng bước nối chặn từng chỗ treo; hạn chung giữ cả lời gọi trong giờ của Netlify. */
  const han = Math.min(o.hanMs ?? HAN_GUI_MS, (conLaiMs() ?? Infinity) - CHUA_LAI_MS);
  if (han <= 0) throw loiGui();
  const noi = (o.taoNoi ?? (createTransport as (c: object) => Noi))({
    host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: ch.nguoiGui, pass: ch.khoa },
    connectionTimeout: HAN_GUI_MS, greetingTimeout: HAN_GUI_MS, socketTimeout: HAN_GUI_MS, dnsTimeout: HAN_GUI_MS,
  });
  let hen: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      noi.sendMail({ from: { name: 'PISA Tracking', address: ch.nguoiGui }, to: t.toi, subject: t.tieuDe, text: t.chu, html: t.html }),
      new Promise((_, hong) => { hen = setTimeout(() => hong({ code: 'QUA_HAN' }), han); }),
    ]);
  } catch (e: any) {
    console.error(`[thu] lỗi gửi: ${e?.code ?? 'KHONG_RO'} ${e?.responseCode ?? ''}`);
    throw loiGui();
  } finally {
    clearTimeout(hen);
    noi.close();
  }
}
