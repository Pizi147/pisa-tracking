import type { KyNangXinBo } from '../cases/chonKyNang.ts';
import type { BuocXinBo } from '../yThuc/phoiHop.ts';

/**
 * Đợt 62b (N539 ②): thẻ nhiều phần ("Bỏ n phần" của SOS) — Head quyết từng phần. `du_lieu.buoc` · `du_lieu.kyNang` = phần còn chờ, `du_lieu.daQuyet` = phần đã quyết
 * (có hiệu lực ngay). Phần cuối cùng đi đường Duyệt / Từ chối cả thẻ, lúc đó `du_lieu.cuoi` ghi các phần còn lại được đồng ý hay không.
 */
type Goc = BuocXinBo | KyNangXinBo;
export type DaQuyet = { ma: string; dongY: boolean; vi: string | null; boi: number; luc: string; goc: Goc };
type DuLieu = { buoc?: BuocXinBo[]; kyNang?: KyNangXinBo[]; daQuyet?: DaQuyet[]; cuoi?: boolean };
const doc = (duLieu: string | null): DuLieu => { try { return JSON.parse(duLieu ?? '{}') ?? {}; } catch { return {}; } };
const laKyNang = (g: Goc): g is KyNangXinBo => 'caseId' in g;
const maPhan = (g: Goc) => (laKyNang(g) ? `k${g.caseId}` : `b${g.id}`);
const conCho = (d: DuLieu): Goc[] => [...d.buoc ?? [], ...d.kyNang ?? []];

export const phanCho = (duLieu: string | null): string[] => conCho(doc(duLieu)).map(maPhan);
export const daQuyetCua = (duLieu: string | null): DaQuyet[] => doc(duLieu).daQuyet ?? [];

/** Mọi phần của thẻ cho giao diện, theo thứ tự lúc gửi. `kq` null = còn chờ (hoặc thẻ tự đóng). */
export type PhanHien = { ma: string; ten: string; lyDo: string; kq: 'dong_y' | 'tu_choi' | null; vi: string | null };
export function phanHien(y: { du_lieu: string | null; trang_thai: string }): PhanHien[] {
  const d = doc(y.du_lieu), kq = (x: boolean) => (x ? 'dong_y' as const : 'tu_choi' as const);
  const cuoi = y.trang_thai === 'duyet' || y.trang_thai === 'tu_choi' ? kq(d.cuoi ?? y.trang_thai === 'duyet') : null;
  const ds = [...conCho(d).map((g) => ({ g, kq: cuoi, vi: null as string | null })), ...(d.daQuyet ?? []).map((x) => ({ g: x.goc, kq: kq(x.dongY) as PhanHien['kq'], vi: x.vi }))];
  return ds.sort((a, b) => Number(laKyNang(a.g)) - Number(laKyNang(b.g)) || (laKyNang(a.g) ? a.g.caseId - (b.g as KyNangXinBo).caseId : a.g.id - (b.g as BuocXinBo).id))
    .map(({ g, kq, vi }) => ({ ma: maPhan(g), ten: g.ten, lyDo: g.lyDo, kq, vi }));
}

/** Chuyển một phần sang "đã quyết" / về lại "còn chờ". Trả `du_lieu` mới. */
export function chuyenPhan(duLieu: string | null, ma: string, q: Omit<DaQuyet, 'ma' | 'goc'> | null): string {
  const d = doc(duLieu), goc = q ? conCho(d).find((g) => maPhan(g) === ma)! : d.daQuyet!.find((x) => x.ma === ma)!.goc;
  const cho = q ? conCho(d).filter((g) => g !== goc) : [...conCho(d), goc];
  return JSON.stringify({ ...d, buoc: cho.filter((g): g is BuocXinBo => !laKyNang(g)).sort((a, b) => a.id - b.id), kyNang: cho.filter(laKyNang),
    daQuyet: q ? [...d.daQuyet ?? [], { ma, ...q, goc }] : d.daQuyet!.filter((x) => x.ma !== ma) });
}

/** Phần đã quyết không còn hiệu lực (GVCN khôi phục phần Head đã đồng ý bỏ): thẻ thôi ghi nó. Null = thẻ không có phần đó. */
export function goDaQuyet(duLieu: string | null, ma: string): string | null {
  const d = doc(duLieu);
  return d.daQuyet?.some((x) => x.ma === ma) ? JSON.stringify({ ...d, daQuyet: d.daQuyet.filter((x) => x.ma !== ma) }) : null;
}

/**
 * Thẻ đóng mà trước đó đã quyết riêng vài phần: có phần được đồng ý → "duyệt" (dù phần cuối bị từ chối), lời kèm = kết quả từng phần. Thẻ quyết một lần: null, như cũ.
 */
export function chotPhan(duLieu: string | null, trangThai: string, lyDo: string | null): { trangThai: 'duyet' | 'tu_choi' | null; chu: string; motPhan: boolean; duLieu: string } | null {
  const d = doc(duLieu);
  if (!d.daQuyet?.length) return null;
  const cuoi = trangThai === 'duyet' ? true : trangThai === 'tu_choi' ? false : null;
  const ds = [...d.daQuyet.map((x) => ({ ten: x.goc.ten, dongY: x.dongY, vi: x.vi })), ...(cuoi === null ? [] : conCho(d).map((g) => ({ ten: g.ten, dongY: cuoi, vi: cuoi ? null : lyDo })))];
  const co = ds.filter((x) => x.dongY).map((x) => x.ten), khong = ds.filter((x) => !x.dongY);
  return { trangThai: cuoi === null ? null : co.length ? 'duyet' : 'tu_choi', motPhan: !!co.length && !!khong.length, duLieu: JSON.stringify(cuoi === null ? d : { ...d, cuoi }),
    chu: [...(co.length ? [`Đồng ý: ${co.join(', ')}`] : []), ...khong.map((x) => `Từ chối ${x.ten}: ${x.vi ?? ''}`)].join(' · ') };
}
