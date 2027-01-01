/**
 * NHỚ CÂU ĐỌC CỦA MỖI TRANG (Đợt 20, N387). Lần đầu mở một trang, máy chủ ghi lại các câu đọc kèm tham số; lần sau, câu đọc đầu tiên nằm trong danh sách kéo cả danh sách
 * đi MỘT lượt mạng vào kho gửi trước của Đợt 19 (`khoTruoc`), rồi trang chạy như thường.
 *   · Chỉ nhớ câu và tham số, KHÔNG nhớ kết quả giữa hai request: dữ liệu luôn đọc mới. Trang chỉ nhận dòng của đúng câu + tham số nó đang hỏi, nên danh sách cũ hay
 *     nhầm chỉ làm tốn câu, không làm sai dữ liệu.
 *   · Chỉ GET (Đợt 86: thêm `PUT /classes/:id/bao-cao-ph`, các câu đọc trước `BEGIN`), chỉ kết nối Turso đọc thẳng, ngoài giao dịch (`CauDocThang`, db.ts), và chỉ sau khi `resolveSession` nhận người (`attachPrincipal`).
 *   · Khoá = băm của mã phiên + địa chỉ + principal (vai, quyền, góc nhìn, phân công) + ngày nghiệp vụ: đổi một thứ là danh sách khác. Mã phiên không nằm trong khoá, danh sách hay log.
 *   · Lần đầu mở một trang thì mượn khuôn của hai trang cùng loại vừa mở (`cauTheoKhuon`): của chính phiên này trước, rồi của hai người khác nhau cùng vai (Đợt 28a, N437).
 *   · Đợt 86: mới mở MỘT trang cùng loại trong phiên này thì mượn khuôn của trang đó (`cauTheoMotTrang`).
 *   · Câu ghi xen giữa xoá kho (`ghiNhanBang`); câu đọc kế gửi lại phần chưa dùng, tối đa `TOI_DA_LAN` lần mỗi request.
 * Tắt khẩn cấp: `NHO_CAU=0`. `DOC_THANG=0` cũng tắt (không có đường đọc thẳng thì không có câu nào để nhớ).
 */
import { createHash } from 'node:crypto';
import { todayInBusinessTz } from '../util.ts';
import type { CauDoc } from './docTurso.ts';
import { coNho, datNhoCau, khoTruoc, type NhoCau } from './nguCanhRequest.ts';

const TOI_DA_KHOA = 500, TOI_DA_CAU = 150, TOI_DA_LAN = 3;
/** Khoá → câu đọc của lần mở gần nhất. Khoá lâu không dùng ở đầu. */
export const nhoTienTrinh = new Map<string, CauDoc[]>();

/** Khoá của một câu đọc trong kho gửi trước; null = tham số không làm khoá được (blob). */
export const khoaCau = (sql: string, args: readonly unknown[]): string | null =>
  (args.some((a) => a !== null && typeof a === 'object') ? null : `${sql}\n${args.map((a) => `${typeof a}:${String(a)}`).join('\n')}`);

/** Mở danh sách cho request GET này; trả hàm gọi khi đã trả lời (nhận mã HTTP) để nhớ cho lần sau. `phan`: phần còn lại của khoá. `kin`: câu mang giá trị này (mã phiên) không được nhớ.
 *  `chung`: người đang mở và bộ vai của họ, để dùng khuôn chung với người cùng vai. `ghi`: request ghi được nhớ các câu đọc ngoài giao dịch. */
export function moNhoCau(url: string, phan: readonly string[] = [], kin?: string, chung?: { uid: number; vai: string }, ghi = false): (ma: number) => void {
  if (!(coNho() || ghi) || process.env.NHO_CAU === '0') return () => {};
  const bam = (...x: string[]) => createHash('sha256').update([...x, todayInBusinessTz()].join('\0')).digest('base64');
  const khoa = bam(url, ...phan), so = url.match(SO_TRONG_URL) ?? [], mau = url.replace(SO_TRONG_URL, ':id');
  /* Khuôn theo thứ tự tìm. `cua`: hai trang của một khuôn phải khác nhau ở đây. Khuôn chung coi mã người như một số nữa trong địa chỉ. */
  const khuon = [
    ...(so.length ? [{ k: bam(mau, ...phan), so, cua: khoa }] : []),
    ...(chung ? [{ k: bam('chung', mau, chung.vai), so: [...so, String(chung.uid)], cua: String(chung.uid) }] : []),
  ];
  let cau = nhoTienTrinh.get(khoa) ?? [];
  for (const x of khuon) if (!cau.length) cau = cauTheoKhuon(cungKhuon.get(x.k) ?? [], x.so);
  if (!cau.length && so.length) cau = cauTheoMotTrang(cungKhuon.get(khuon[0].k)?.at(-1), so, chung?.uid);
  const n: NhoCau = { cho: new Map(cau.map((c) => [khoaCau(c.sql, c.args)!, c])), dung: new Map(), lan: 0, kin };
  datNhoCau(n);
  return (ma) => {
    if (n.hong) { nhoTienTrinh.delete(khoa); return; }
    if (ma >= 400 || !n.dung.size) return;   // lỗi, hoặc trang trả từ `nhoDoc` không đọc gì: giữ danh sách cũ
    datCuoi(nhoTienTrinh, khoa, [...n.dung.values()]);
    for (const { k, ...x } of khuon) datCuoi(cungKhuon, k, [...(cungKhuon.get(k) ?? []).filter((y) => y.cua !== x.cua), { khoa, ...x }].slice(-2));
  };
}
function datCuoi<T>(m: Map<string, T>, khoa: string, v: T): void {
  m.delete(khoa);
  m.set(khoa, v);
  if (m.size > TOI_DA_KHOA) m.delete(m.keys().next().value as string);
}

/*
 * THEO KHUÔN: lần đầu mở một HV / Case / lớp khác. So danh sách của hai trang cùng khuôn (`/students/:id`) mở gần nhất; câu nào giống hệt sau khi thay số trong địa chỉ
 * (khuôn chung: cả mã người) thì áp cho số mới. Không lưu thêm danh sách: `cungKhuon` chỉ giữ khoá của hai trang đó.
 */
const SO_TRONG_URL = /(?<=[/=])\d+(?=[/?&]|$)/g;
type TrangKhuon = { khoa: string; so: readonly string[]; cua: string };
export const cungKhuon = new Map<string, TrangKhuon[]>();
/** Tham số là số trong địa chỉ (hay mảng JSON một số đó) → [vị trí, dạng]; còn lại null. */
const viTri = (a: unknown, so: readonly string[]): [number, 'mang' | 'so'] | null => {
  const s = String(a), mang = typeof a === 'string' && s[0] === '[';
  const i = so.indexOf(mang ? s.slice(1, -1) : s);
  return i < 0 ? null : [i, mang ? 'mang' : 'so'];
};
function cauTheoKhuon(hai: readonly TrangKhuon[], so: readonly string[]): CauDoc[] {
  const [a, b] = hai.map((x) => ({ so: x.so, cau: nhoTienTrinh.get(x.khoa) ?? [] }));
  if (!b) return [];
  const khuon = (c: CauDoc, s: readonly string[]) => khoaCau(c.sql, c.args.map((x) => viTri(x, s)?.join() ?? x));
  const chung = new Set(a.cau.map((c) => khuon(c, a.so)));
  return b.cau.filter((c) => chung.has(khuon(c, b.so))).map((c) => doiSo(c, b.so, so));
}
const doiSo = (c: CauDoc, cu: readonly string[], moi: readonly string[]): CauDoc => ({
  sql: c.sql,
  args: c.args.map((x) => {
    const v = viTri(x, cu);
    return !v ? x : v[1] === 'mang' ? `[${moi[v[0]]}]` : typeof x === 'number' ? Number(moi[v[0]]) : moi[v[0]];
  }),
});
const NGAY_GIO = /\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?/g;
/** Đợt 86: phiên này mới mở một trang cùng khuôn nên không có trang thứ hai để so. Chỉ lấy câu mà mọi tham số là số trong địa chỉ, mã người đang mở, ngày, hoặc chữ không có số: tham số còn lại
 *  là id riêng của trang cũ. Không dùng cho khuôn chung (người khác mở). */
function cauTheoMotTrang(x: TrangKhuon | undefined, so: readonly string[], uid?: number): CauDoc[] {
  const chac = (a: unknown) => a === null || viTri(a, x!.so) !== null || a === uid || (typeof a === 'string' && !/\d/.test(a.replace(NGAY_GIO, '')));
  return (x && nhoTienTrinh.get(x.khoa) || []).filter((c) => c.args.every(chac)).map((c) => doiSo(c, x!.so, so));
}

/** Trước một câu đọc: câu này nằm trong danh sách mà chưa có kết quả → gửi mọi câu còn lại một lượt. Lô hỏng thì bỏ danh sách, trang đọc lẻ như cũ. */
export function guiNhoCau(n: NhoCau, khoa: string, gui: (ds: CauDoc[]) => void): void {
  if (n.lan >= TOI_DA_LAN || !n.cho.has(khoa) || khoTruoc()?.has(khoa)) return;
  const ds = [...n.cho].flatMap(([k, c]) => (khoTruoc()?.has(k) ? [] : [c]));
  if (ds.length < 2) return;
  n.lan++;
  try { gui(ds); } catch (e) {
    n.hong = true;
    n.cho.clear();
    console.warn(`[turso] gửi ${ds.length} câu của lần mở trước hỏng, đọc lẻ từng câu: ${(e as Error).message}`);
  }
}

/** Trang vừa dùng câu này (từ kho hay đọc lẻ). `xem` = mới chạy thử trong `docTruoc`: kết quả còn trong kho, có câu ghi xen giữa thì vẫn gửi lại. */
export function ghiCauDaDung(n: NhoCau, khoa: string, cau: CauDoc, xem = false): void {
  if (!xem) n.cho.delete(khoa);
  if (n.dung.size < TOI_DA_CAU && !(n.kin && cau.args.includes(n.kin))) n.dung.set(khoa, cau);
}
