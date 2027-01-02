/**
 * Đợt 98 (N640): lịch và hạn của VIỆC LẶP. Máy chủ sinh việc và web hiện "Lần tới", "hạn lần tới" bằng cùng các hàm này.
 * Một LẦN = ngày giờ Việt Nam "YYYY-MM-DD HH:MM", so bằng chữ.
 */
/** `tuan`: thứ ISO (T2 = 1 … CN = 7; hằng ngày = đủ 7 thứ) · `thang`: một ngày 1 … 31, tháng ngắn lấy ngày cuối tháng. */
export type LichLap = { kieu: 'tuan' | 'thang'; ngay: readonly number[]; /** YYYY-MM-DD */ batDau: string; /** HH:MM */ gio: string };
/** Hạn tính từ lúc việc bắt đầu: `gio` = số giờ · `ngay` = số ngày, kèm giờ trong ngày (`gio` null = hết ngày). */
export type HanLap = { so: number; dv: 'gio' | 'ngay'; gio: string | null };
export type HanMotLan = { ngay: string; gio: string | null; /** Bị cắt để xong trước lần kế. */ cat: boolean };

export const BUOC_GIO_LAP = 15;
export const GIO_LAP_MAC_DINH = '07:00';

const congNgay = (d: string, n: number): string => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** Cộng phút vào "YYYY-MM-DD HH:MM" (giờ Việt Nam không đổi mùa nên cộng thẳng). */
export const congPhut = (luc: string, n: number): string => new Date(Date.parse(`${luc.replace(' ', 'T')}:00Z`) + n * 60_000).toISOString().slice(0, 16).replace('T', ' ');
const thuIso = (d: string): number => ((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
const cuoiThang = (d: string): number => new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)), 0)).getUTCDate();

const trungLich = (l: LichLap, d: string): boolean => (l.kieu === 'tuan' ? l.ngay.includes(thuIso(d)) : Number(d.slice(8, 10)) === Math.min(l.ngay[0], cuoiThang(d)));
/** Chuỗi DÀY (N226 ⑤): từ hai lần mỗi tuần — chỉ một bản mở, hạn cắt trước lần kế. */
export const lapDay = (l: Pick<LichLap, 'kieu' | 'ngay'>): boolean => l.kieu === 'tuan' && l.ngay.length >= 2;

/**
 * `n` lần đầu tiên: không sớm hơn ngày bắt đầu và `tuNgay`, SAU `sau` (ngày giờ), và sau ngày `boNgay` (ngày đã hiện một lần rồi: mỗi ngày chỉ hiện một lần).
 */
export function cacLan(l: LichLap, o: { tuNgay: string; sau?: string | null; boNgay?: string | null }, n = 1): string[] {
  const ra: string[] = [];
  let d = [l.batDau, o.tuNgay, o.boNgay ? congNgay(o.boNgay, 1) : ''].sort().pop()!;
  for (let i = 0; i <= 32 * n && ra.length < n; i++, d = congNgay(d, 1)) if (trungLich(l, d) && `${d} ${l.gio}` > (o.sau ?? '')) ra.push(`${d} ${l.gio}`);
  return ra;
}
/** Lần kế ngay sau `lan`. */
export const lanKe = (l: LichLap, lan: string): string | null => cacLan(l, { tuNgay: lan.slice(0, 10), boNgay: lan.slice(0, 10) })[0] ?? null;
/** Lần GẦN NHẤT không muộn hơn `nay` (giờ Việt Nam), kể từ `tu` (một lần đã tới giờ): lỡ nhiều lần thì chỉ lấy lần cuối. */
export function lanGanNhat(l: LichLap, tu: string, nay: string): string {
  for (let i = 0, d = nay.slice(0, 10); i <= 32 && d > tu.slice(0, 10); i++, d = congNgay(d, -1)) if (trungLich(l, d) && `${d} ${l.gio}` <= nay) return `${d} ${l.gio}`;
  return tu;
}

/** Hạn thật của việc hiện ra ở `lan`. Chuỗi dày: muộn nhất là một phút trước lần kế. */
export function hanCuaLan(l: LichLap, h: HanLap, lan: string): HanMotLan {
  let r: HanMotLan;
  if (h.dv === 'gio') { const x = congPhut(lan, Math.round(h.so * 60)); r = { ngay: x.slice(0, 10), gio: x.slice(11), cat: false }; }
  else r = { ngay: congNgay(lan.slice(0, 10), h.so), gio: h.gio, cat: false };
  const ke = lapDay(l) ? lanKe(l, lan) : null;
  if (ke && `${r.ngay} ${r.gio ?? '23:59'}` >= ke) { const x = congPhut(ke, -1); return { ngay: x.slice(0, 10), gio: x.slice(11), cat: true }; }
  return r;
}
/** Hạn rơi vào trước hoặc đúng lúc việc bắt đầu. */
export const hanTruocBatDau = (h: HanLap, gioBatDau: string): boolean => (h.dv === 'gio' ? h.so <= 0 : h.so === 0 && h.gio !== null && h.gio <= gioBatDau);
