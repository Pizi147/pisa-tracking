/**
 * S5 PR 2 (L44): THÔNG BÁO ĐẨY (Web Push) — chuông vẫn là nguồn; đẩy chỉ là bản sao tới trình duyệt người đã bật.
 *
 *   · `notify` / `notifyLo` gọi `choDay` → tin vào hàng chờ của CHÍNH request (`guiKhiXong` gắn ở app.ts) (không câu SQL nào thêm trong lúc làm thao tác).
 *   · Request ghi xong (mã < 400) → `guiHangCho`: MỘT câu đọc đăng ký của mọi người nhận, mỗi người MỘT tin (nhiều tin gộp "+n"),
 *     gửi song song; đăng ký hết hạn (404 / 410) xoá trong MỘT câu. Chạy nền sau khi trả lời; Netlify chờ xong mới đóng băng.
 *   · Lỗi gửi chỉ ghi log — thao tác chính đã lưu, không bao giờ hỏng vì đẩy.
 *   · Chưa cấu hình khoá VAPID (máy dev, phép kiểm) → không làm gì, không câu SQL nào.
 *
 * ponytail: ngoài request (hàm đêm, lệnh ops) không đẩy — chuông vẫn có; thêm khi chủ SP cần đẩy cho tin đêm.
 */
import { sendNotification } from 'web-push';
import { db } from '../db.ts';
import { cauHinhDay } from '../moiTruong.ts';
import { nhoCaRequest } from './nguCanhRequest.ts';
import { ghiNhanViecNenKhoTep } from './khoTep.ts';

export type TinDay = { userId: number; title: string; url: string; dedupKey: string };

const hangCho = (): TinDay[] => nhoCaRequest('dayTin:hangCho', () => [] as TinDay[]);

export function choDay(ds: readonly TinDay[]): void {
  if (!ds.length || !cauHinhDay().bat) return;
  hangCho().push(...ds);
}

/** Một người một tin: tin đầu + "(+n thông báo khác)". Trùng dedupKey (chạy lại khi mất kết nối) tính một. */
export function gopTheoNguoi(ds: readonly TinDay[]): Array<{ userId: number; title: string; body: string; url: string }> {
  const theoNguoi = new Map<number, TinDay[]>();
  for (const t of ds) {
    const l = theoNguoi.get(t.userId) ?? [];
    if (!l.some((x) => x.dedupKey === t.dedupKey)) l.push(t);
    theoNguoi.set(t.userId, l);
  }
  return [...theoNguoi].map(([userId, l]) => ({
    userId, title: l[0].title, url: l.length > 1 ? '/' : l[0].url,
    body: l.length > 1 ? `+${l.length - 1} thông báo khác` : '',
  }));
}

const HAN_GUI_MS = 5000;

export async function guiDay(ds: readonly TinDay[]): Promise<void> {
  const ch = cauHinhDay();
  if (!ch.bat || !ds.length) return;
  /* MỘT câu: đăng ký của người nhận + tin nào CÒN trong `notifications` (giao dịch của em nào cuộn lại thì tin của em đó không có → không đẩy). */
  const dk = db().prepare(`WITH t AS (SELECT json_extract(value, '$[0]') AS u, json_extract(value, '$[1]') AS k FROM json_each(?1)),
      co AS (SELECT DISTINCT t.u, t.k FROM t JOIN notifications n ON n.user_id = t.u AND n.dedup_key = t.k)
    SELECT p.id, p.user_id, p.endpoint, p.p256dh, p.auth, (SELECT json_group_array(co.k) FROM co WHERE co.u = p.user_id) AS ks
    FROM push_dang_ky p WHERE p.user_id IN (SELECT u FROM co)`)
    .all(JSON.stringify(ds.map((t) => [t.userId, t.dedupKey]))) as Array<{ id: number; user_id: number; endpoint: string; p256dh: string; auth: string; ks: string }>;
  if (!dk.length) return;
  const con = new Set(dk.flatMap((d) => (JSON.parse(d.ks) as string[]).map((k) => `${d.user_id}|${k}`)));
  const tin = gopTheoNguoi(ds.filter((t) => con.has(`${t.userId}|${t.dedupKey}`)));
  const theoNguoi = new Map(tin.map((t) => [t.userId, t]));
  const het: number[] = [];
  await Promise.allSettled(dk.map(async (d) => {
    const t = theoNguoi.get(d.user_id)!;
    try {
      await sendNotification(
        { endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } },
        JSON.stringify({ title: t.title, body: t.body, url: t.url }),
        { vapidDetails: { subject: ch.chuDe, publicKey: ch.khoaCong, privateKey: ch.khoaRieng }, TTL: 86400, timeout: HAN_GUI_MS },
      );
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) het.push(d.id);
      else console.warn(`[day] gửi lỗi (người ${d.user_id}): ${e?.statusCode ?? ''} ${String(e?.message ?? e).slice(0, 120)}`);
    }
  }));
  if (het.length) db().prepare('DELETE FROM push_dang_ky WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(het));
}

/**
 * Gắn ở đầu request ghi (trong ngữ cảnh request): lấy hàng chờ NGAY lúc đó (sự kiện `finish` có thể chạy ngoài ngữ cảnh), trả lời xong mà
 * thành công (< 400) thì gửi nền — Netlify chờ (`choViecNenKhoTep`) trước khi đóng băng. Không bao giờ ném.
 */
export function guiKhiXong(res: { statusCode: number; on(ev: 'finish', f: () => void): unknown }): void {
  if (!cauHinhDay().bat) return;
  const h = hangCho();
  res.on('finish', () => {
    const ds = h.splice(0, h.length);
    if (res.statusCode < 400 && ds.length) ghiNhanViecNenKhoTep(guiDay(ds).catch((e) => console.warn(`[day] ${String(e?.message ?? e).slice(0, 160)}`)));
  });
}

// ------------------------------------------------------------ Đăng ký / huỷ (một trình duyệt một dòng)

/* Chỉ dịch vụ đẩy của trình duyệt — máy chủ sẽ POST tới endpoint, không cho trỏ nơi khác (SSRF). */
const MAY_DAY = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^[a-z0-9-]+\.notify\.windows\.com$/, /^web\.push\.apple\.com$/,
  /^[a-z0-9.-]+\.push\.apple\.com$/];
const B64URL = /^[A-Za-z0-9_-]+={0,2}$/;

export function docDangKy(b: unknown): { endpoint: string; p256dh: string; auth: string } | null {
  const o = b as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null;
  const endpoint = typeof o?.endpoint === 'string' ? o.endpoint : '';
  const p256dh = typeof o?.keys?.p256dh === 'string' ? o.keys.p256dh : '';
  const auth = typeof o?.keys?.auth === 'string' ? o.keys.auth : '';
  if (!endpoint || endpoint.length > 1000 || !B64URL.test(p256dh) || p256dh.length > 200 || !B64URL.test(auth) || auth.length > 100) return null;
  let u: URL;
  try { u = new URL(endpoint); } catch { return null; }
  if (u.protocol !== 'https:' || u.port || u.username || u.password || !MAY_DAY.some((r) => r.test(u.hostname))) return null;
  return { endpoint, p256dh, auth };
}

/** Bật đẩy cho trình duyệt này. Endpoint đã thuộc người khác (đổi tài khoản trên cùng máy) → chuyển sang người đang đăng nhập. */
export function dangKyDay(userId: number, d: { endpoint: string; p256dh: string; auth: string }, luc: string): void {
  db().prepare(
    `INSERT INTO push_dang_ky (user_id, endpoint, p256dh, auth, created_at) VALUES (?,?,?,?,?)
     ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = excluded.created_at`,
  ).run(userId, d.endpoint, d.p256dh, d.auth, luc);
  /* Trần 10 trình duyệt / người (cũ nhất ra trước) — không cho một tài khoản đổ đầy bảng. */
  db().prepare('DELETE FROM push_dang_ky WHERE user_id = ?1 AND id NOT IN (SELECT id FROM push_dang_ky WHERE user_id = ?1 ORDER BY id DESC LIMIT 10)').run(userId);
}

/** Tắt đẩy cho trình duyệt này — chỉ dòng của chính người gọi. */
export function huyDay(userId: number, endpoint: unknown): number {
  if (typeof endpoint !== 'string' || !endpoint || endpoint.length > 1000) return 0;
  return Number(db().prepare('DELETE FROM push_dang_ky WHERE user_id = ? AND endpoint = ?').run(userId, endpoint).changes);
}
