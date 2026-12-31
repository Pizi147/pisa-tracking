/**
 * Đợt 41c (N226 ④, N409, N495 ④ ⑤, N496 ⑧): luật bày khối "Công việc" ở Hồ sơ Lớp (cột trái), Hồ sơ HV và "Việc khác với HV này". Hàm thuần: chia nhóm, lọc, đếm, cắt "Xem thêm".
 * Không luật sinh việc, không luật quyền: danh sách vào đây đã lọc đúng người xem ở máy chủ.
 */
import { gopDeHien, gopViecTheoLop, laChaSos, laViecChamCheo, longViecConSos, soSanhDongViec, type ViecGopDuoc } from './gopViec.ts';
import { NHAN_LOAI_VIEC } from './chuong.ts';
import { NHOM_VIEC, dongNhinThay, donViDem, locNhieuNguoi, nhomCuaViec, type NhomViec } from './tongQuan.ts';

/** Việc máy chủ trả (chưa gộp) → dòng của khối, hạn gần trước: gộp và lồng như Công việc, HV cùng loại việc dưới một dòng "n HV", Chấm Test mỗi tuần một dòng. */
export function dongKhoi<T extends ViecGopDuoc>(ds: readonly T[], homNay: string): T[] {
  const nhan = (g: string) => NHAN_LOAI_VIEC[g] ?? g;
  const dong = dongNhinThay(locNhieuNguoi(longViecConSos(gopViecTheoLop(ds.filter((x) => !laViecChamCheo(x)), nhan) as T[])));
  return gopDeHien(dong.sort(soSanhDongViec), nhan, homNay, undefined, true) as T[];
}
/** Số của khối = đơn vị đếm của trang Công việc (`donViDem`, HV × việc). Mọi số của khối đi qua đây. */
export const demKhoi = (dong: readonly ViecGopDuoc[]): number => donViDem(dong).length;

/** Đợt 71f: số quá hạn của khối, cũng là số ở chip đầu trang lớp (máy chủ `soQuaHanLop`). */
export const quaHanKhoi = (dong: readonly ViecGopDuoc[]): number => donViDem(dong).filter((x) => x.urgency === 'overdue').length;

export type NhomKhoi<T> = { ten: '' | 'Của bạn' | 'Người khác' | 'Đã xong'; so: number; hien: T[] };
/** Chia nhóm + cắt: hiện 5 · 3 · 2 dòng (một nhóm thì 8); nhóm thiếu thì phần dư nhường nhóm sau tới đủ 8. `het` = đã bấm Xem thêm. `conLai` = số việc chưa hiện. */
export function chiaKhoi<T extends ViecGopDuoc & { mine?: boolean }>(ds: readonly T[], o: { haiNhom: boolean; het: boolean; xong?: readonly T[] }): { nhom: NhomKhoi<T>[]; conLai: number } {
  const tach: [NhomKhoi<T>['ten'], readonly T[]][] = o.haiNhom ? [['Của bạn', ds.filter((x) => x.mine)], ['Người khác', ds.filter((x) => !x.mine)]] : [['', ds]];
  const nhom = [...tach, ['Đã xong', o.xong ?? []] as (typeof tach)[number]].filter(([, d]) => d.length);
  const cat = nhom.map(([ten, d]) => Math.min(d.length, o.het ? Infinity : nhom.length < 2 ? 8 : ten === 'Của bạn' ? 5 : ten === 'Đã xong' ? 2 : 3));
  if (!o.het) nhom.forEach(([, d], i) => { cat[i] += Math.max(0, Math.min(8 - cat.reduce((a, b) => a + b, 0), d.length - cat[i])); });
  return { nhom: nhom.map(([ten, d], i) => ({ ten, so: demKhoi(d), hien: d.slice(0, cat[i]) })), conLai: nhom.reduce((s, [, d], i) => s + demKhoi(d.slice(cat[i])), 0) };
}

/** `nguoi`: id người giữ việc, 0 = việc chưa có ai giữ, null = mọi người. */
export type LocKhoi = { hangMuc: NhomViec | ''; nguoi: number | null };
type ViecLoc = ViecGopDuoc & { owner?: string | null };
/** Lọc VIỆC trước khi gộp dòng: lọc một người thì việc của họ đang lồng trong dòng SOS vẫn hiện ra. */
export const locKhoi = <T extends ViecLoc>(ds: readonly T[], o: LocKhoi): T[] =>
  ds.filter((x) => (!o.hangMuc || nhomCuaViec(x) === o.hangMuc) && (o.nguoi === null || (x.ownerId ?? 0) === o.nguoi));
/** Hai ô lọc: số của ô này tính theo ô kia đang chọn; "Bạn" đứng đầu; mục 0 việc ẩn, trừ mục đang chọn. `xong` = việc đã xong khi tắt "Chưa làm" (mỗi việc một dòng). */
export function oLocKhoi<T extends ViecLoc>(ds: readonly T[], o: LocKhoi, toi: number, homNay: string, xong: readonly T[] = []):
  { hangMuc: { khoa: NhomViec; so: number }[]; nguoi: { id: number; ten: string | null; so: number }[] } {
  const so = (loc: LocKhoi) => demKhoi(dongKhoi(locKhoi(ds, loc), homNay)) + locKhoi(xong, loc).length;
  const ten = new Map<number, string | null>();
  for (const x of [...ds, ...xong]) if (!ten.get(x.ownerId ?? 0)) ten.set(x.ownerId ?? 0, x.owner ?? null);
  if (o.nguoi !== null && !ten.has(o.nguoi)) ten.set(o.nguoi, null);
  return {
    hangMuc: NHOM_VIEC.map((khoa) => ({ khoa, so: so({ ...o, hangMuc: khoa }) })).filter((x) => x.so || x.khoa === o.hangMuc),
    nguoi: [...ten].map(([id, t]) => ({ id, ten: t, so: so({ ...o, nguoi: id }) })).filter((x) => x.so || x.id === o.nguoi)
      .sort((a, b) => Number(b.id === toi) - Number(a.id === toi) || Number(a.id === 0) - Number(b.id === 0) || (a.ten ?? '').localeCompare(b.ten ?? '', 'vi')),
  };
}

type ViecHv = { key: string; studentId: number | null; con?: readonly { studentId: number | null }[] | null; xuLyId?: number | null; phoiHopId?: number | null; loaiBaoPh?: string | null };
/** Việc là một bước của tuyến SOS: khung của nó đã có khối Tuyến liệt kê các bước còn lại. */
const laBuocSos = (x: ViecHv): boolean => laChaSos(x) || x.key.startsWith('phoi_hop_viec:') || (x.key.startsWith('meeting_') && x.xuLyId == null) || x.phoiHopId != null || x.loaiBaoPh === 'sos';
/** "Việc khác với HV này": việc cùng HV trong danh sách trang đã nạp, bỏ chính việc đang mở (và bước cùng tuyến SOS). Việc của nhiều HV hoặc không gắn HV → không có. */
export function viecKhacCua<T extends ViecHv>(ds: readonly T[], dang: T): T[] {
  if (dang.studentId == null || dang.con?.some((c) => c.studentId !== dang.studentId)) return [];
  return ds.filter((x) => x.studentId === dang.studentId && x.key !== dang.key && !(laBuocSos(dang) && laBuocSos(x)));
}
