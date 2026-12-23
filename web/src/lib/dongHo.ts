/**
 * N394 — ĐỒNG HỒ CHUNG của trang đang mở: sang ngày mới thì tải lại phiên một lần, tới giờ hạn thì danh sách có hạn đó tải lại một lần.
 * Ngày giờ theo máy chủ (`bayGio` của phiên), không theo đồng hồ máy. MỘT hẹn giờ cho cả trang; nhịp 60 giây chỉ xem lại đồng hồ (máy ngủ dậy),
 * không gọi máy chủ, không vẽ lại. Tab ẩn thì nghỉ, hiện lại thì xem ngay. Đang đặt ngày demo / chưa đăng nhập: không làm gì.
 */
type Phien = { authenticated?: boolean; demoDate: string; bayGio?: number; ngayDemo?: boolean };
const NHIP_MS = 60_000;
/** Mất mạng lúc sang ngày: thử lại cách nhau ít nhất chừng này. */
const THU_LAI_MS = 5 * 60_000;
/** Gọi trễ một chút sau mốc — máy chủ chắc chắn đã qua mốc. */
const TRE_MS = 2_000;

let ngay = '';        // ngày của phiên; '' = nghỉ
let lech = 0;         // giờ máy chủ − giờ máy
let taiPhien: (() => void) | null = null;
let goiLuc = -Infinity;
let hen: ReturnType<typeof setTimeout> | null = null;
type Nghe = { moc: string[]; tu: string; f: () => void };
const nghe = new Set<Nghe>();

/** Qua `globalThis`: tệp này còn được dựng cho phép kiểm máy chủ (không có kiểu DOM). */
type Doc = { hidden: boolean; addEventListener(k: string, f: () => void): void; removeEventListener(k: string, f: () => void): void };
const layDoc = () => (globalThis as { document?: Doc }).document;
/** "2026-12-23 14:00" giờ VN theo máy chủ. */
const phutVn = (luc = Date.now()) => new Date(luc + lech + 7 * 3_600_000).toISOString().slice(0, 16).replace('T', ' ');

/** Khớp đồng hồ theo phiên vừa tải (mọi lần tải được). */
export function khopGio(p: Phien): void {
  if (p.bayGio !== undefined) lech = p.bayGio - Date.now();
  ngay = p.authenticated && p.ngayDemo === false ? p.demoDate : '';
  datHen();
}
/** Phiên cùng người vừa sang ngày khác (không phải đổi ngày demo) — nơi gọi làm mới dữ liệu đang hiện. */
export const quaNgay = (cu: Phien | null, moi: Phien): boolean =>
  !!cu?.authenticated && !!moi.authenticated && moi.ngayDemo === false && cu.demoDate !== moi.demoDate;

/** Giờ VN lúc này để so hạn của ngày phiên `homNay`; đã sang ngày mà phiên chưa tải lại được → '24:00' (hạn có giờ vẫn đỏ); ngày demo → đầu ngày. */
export function gioNayCua(homNay: string): string {
  const vn = phutVn();
  if (vn.slice(0, 10) === homNay) return vn.slice(11);
  return ngay === homNay && vn.slice(0, 10) > homNay ? '24:00' : '00:00';
}

const quaMoc = (moc: string[], tu: string, nay: string) => moc.some((m) => tu <= m && m < nay);   // hạn 14:00 → từ 14:01
function kiem(): void {
  if (!ngay || layDoc()?.hidden) return;
  const nay = phutVn();
  if (nay.slice(0, 10) !== ngay) {
    if (Math.abs(Date.now() - goiLuc) >= THU_LAI_MS) { goiLuc = Date.now(); taiPhien?.(); }
  } else {
    for (const x of [...nghe]) if (quaMoc(x.moc, x.tu, nay)) { x.tu = nay; x.f(); }
  }
  datHen();
}
function datHen(): void {
  if (hen) { clearTimeout(hen); hen = null; }
  if (!ngay || !taiPhien || layDoc()?.hidden) return;
  const nay = phutVn(), luc = Date.now() + lech;
  let toi = Date.parse(`${ngay}T24:00:00+07:00`);
  for (const x of nghe) for (const m of x.moc) if (m >= x.tu && m >= nay) toi = Math.min(toi, Date.parse(`${m.replace(' ', 'T')}:00+07:00`) + 60_000);
  const con = toi + TRE_MS - luc;
  hen = setTimeout(kiem, con > 0 ? Math.min(con, NHIP_MS) : NHIP_MS);
}
/** Chạy đồng hồ (SessionProvider); trả hàm tắt. */
export function chayDongHo(f: () => void): () => void {
  taiPhien = f;
  goiLuc = -Infinity;
  const khiDoi = () => { goiLuc = -Infinity; if (layDoc()?.hidden) datHen(); else kiem(); };
  layDoc()?.addEventListener('visibilitychange', khiDoi);
  datHen();
  return () => { taiPhien = null; layDoc()?.removeEventListener('visibilitychange', khiDoi); datHen(); };
}

/* Mốc giờ hạn trong một gói dữ liệu: mọi dòng có `gio` cạnh `due` / `han`. Nhớ theo gói, kèm lúc bắt đầu tải. */
const daQuet = new WeakMap<object, { moc: string[]; tu: string }>();
/** ponytail: việc đã xong có giờ hôm nay cũng tính là mốc → thừa một lần tải lại, vô hại. */
export function quetMoc(d: unknown, bd = 0): { moc: string[]; tu: string } | null {
  if (!d || typeof d !== 'object') return null;
  const co = daQuet.get(d);
  if (co) return co;
  const moc = new Set<string>();
  const di = (x: object) => {
    const r = x as { gio?: unknown; due?: unknown; han?: unknown };
    const h = r.due ?? r.han;
    if (typeof r.gio === 'string' && typeof h === 'string') moc.add(`${h.slice(0, 10)} ${r.gio}`);
    for (const k in x) { const v = (x as Record<string, unknown>)[k]; if (v && typeof v === 'object') di(v); }
  };
  di(d);
  const kq = { moc: [...moc], tu: phutVn(bd || Date.now()) };
  daQuet.set(d, kq);
  return kq;
}
/** Gói đã tải trước một giờ hạn nay đã qua → số trong gói đã cũ. */
export const daQuaMoc = (d: unknown): boolean => { const x = quetMoc(d); return !!x && !!ngay && quaMoc(x.moc, x.tu, phutVn()); };
/** Gọi `f` MỘT lần mỗi khi qua một giờ hạn của gói `d`; trả hàm gỡ. */
export function ngheMoc(d: unknown, f: () => void): () => void {
  const x = quetMoc(d);
  if (!x?.moc.length) return () => { /* gói không có giờ hạn */ };
  const n: Nghe = { ...x, f };
  nghe.add(n);
  datHen();
  return () => { nghe.delete(n); };
}
