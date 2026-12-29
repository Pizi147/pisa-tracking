/* Tệp thuần (không React, không .tsx) — kiểm máy chủ CVM2b-10 nạp thẳng. Hook tải "Đã hoàn thành": `useDaXong.ts`. */
import { chiaMucTab, chiaTuanXong, gopDeHien, NHAN_LOAI_VIEC, type DongGop, type LocNhanh, type ViecGopDuoc } from '../../../../shared/domain/index.ts';
/**
 * VX-WEB (PTA 02/12): mục "Vừa xong" = việc vừa xong TRONG PHIÊN (dải đã hết, trước — mới nhất) + việc máy chủ trả (chỉ khi mở mục)
 * thuộc đúng tab (`loc`), bỏ khoá đã có — việc vừa lưu chưa kịp vào bản máy chủ không biến mất / nhấp nháy. `may` null = chưa tải.
 */
export function gopVuaXong<T extends { key: string }>(phien: readonly T[], may: readonly T[] | null, loc: (x: T) => boolean): T[] {
  const co = new Set(phien.map((x) => x.key));
  return [...phien, ...(may ?? []).filter((x) => !co.has(x.key) && loc(x))];
}

type DongCase = { key: string; caseId?: number | null; mine?: boolean; con?: readonly unknown[] };
/** N552: dòng việc của Case `caseId` để mở khi bấm chip kỹ năng: việc chưa xong trước (`cho`), rồi việc vừa xong (`daXong`); việc của mình trước. */
export function dongMoCase<T extends DongCase>(cho: readonly T[], daXong: readonly T[], caseId: number): T | null {
  const loc = (ds: readonly T[]) => { const g = ds.filter((x) => !x.con?.length && x.caseId === caseId); return g.find((x) => x.mine) ?? g[0]; };
  return loc(cho) ?? loc(daXong) ?? null;
}
/** N552: các dòng của việc khác vừa làm trong khung (`cua` = Case, hoặc khoá dòng như `sos_cha:{lượt}`). */
export const dongCuaViecKhac = <T extends DongCase>(ds: readonly T[], cua: number | string): T[] =>
  ds.filter((x) => (typeof cua === 'string' ? x.key === cua : !x.con?.length && x.caseId === cua));

/** N462: lọc Trạng thái (`tt=`) — không có trên địa chỉ = Chưa xong. */
export type TrangThaiCv = 'chua' | 'da' | 'tat';
export const trangThaiTu = (tt: string | null): TrangThaiCv => (tt === 'da' || tt === 'tat' ? tt : 'chua');
/** N403: ở Tất cả, Quá hạn và Khẩn cấp chỉ có việc chưa xong — danh sách, số và cột đọc trạng thái này; ô Trạng thái vẫn hiện lựa chọn. */
export const trangThaiXem = (tt: TrangThaiCv, loc: LocNhanh): TrangThaiCv => (tt === 'tat' && (loc === 'qua-han' || loc === 'khan') ? 'chua' : tt);

/**
 * Đợt 25d (N409): các việc ĐÃ XẾP của một mục → xếp HV dưới dòng "n HV" (`gopDeHien`), rồi dòng vừa xong xuống cuối mục (L20). Gộp trước khi đưa xuống cuối: HV đầu
 * vừa xong thì nhóm vẫn đứng chỗ cũ. `vt` = chỗ đã nhớ của từng việc: HV trong nhóm nhớ chỗ của nhóm, nên HV đầu rời đi hay nhóm tan thì các HV còn lại không nhảy.
 */
export function xepDeHien<T extends ViecGopDuoc>(items: readonly T[], homNay: string, xong: ReadonlySet<string>, vt: Map<string, number>, gopCham = false): (T | DongGop<T>)[] {
  const ra = gopDeHien(items, (g) => NHAN_LOAI_VIEC[g] ?? g, homNay, xong, gopCham);
  for (const x of ra as DongGop<T>[]) if (x.gopHien) {
    const con = x.con.map((c) => c.key).sort((a, b) => vt.get(a)! - vt.get(b)!), dau = vt.get(con[0])!;
    con.forEach((k, i) => vt.set(k, dau + i * 1e-9));   // nhỏ hơn bước 1e-6 của dòng mới chen vào
  }
  return [...ra.filter((x) => !xong.has(x.key)), ...ra.filter((x) => xong.has(x.key))];
}

/** N409: việc của HV trong nhóm "n HV" → khoá dòng nhóm. Dòng nhóm đang trên màn thì HV bên trong là "đang hiện" dù nhóm gập: "Việc tiếp ›" đi đúng thứ tự, không bỏ qua cả nhóm. */
export const dongCuaViec = <T extends ViecGopDuoc>(items: readonly DongGop<T>[]): ReadonlyMap<string, string> =>
  new Map(items.flatMap((x) => (x.gopHien ? x.con!.map((c) => [c.key, x.key] as const) : [])));

/** N409: nhóm "n HV" nào đang xổ. Bình thường nhớ nhóm người dùng MỞ; đang tìm thì nhóm xổ sẵn nên nhớ nhóm người dùng GẬP (`tim:`). */
export const nhomDangXo = (s: ReadonlySet<string>, k: string, dangTim: boolean): boolean => s.has(dangTim ? `tim:${k}` : k) !== dangTim;
export const datNhomXo = (s: ReadonlySet<string>, k: string, mo: boolean, dangTim: boolean): ReadonlySet<string> => {
  if (nhomDangXo(s, k, dangTim) === mo) return s;
  const ra = new Set(s), khoa = dangTim ? `tim:${k}` : k;
  if (!ra.delete(khoa)) ra.add(khoa);
  return ra;
};

type Muc<T> = { key: string; label: string; items: T[]; quaHan: number };
/**
 * Mục đang vẽ = việc chưa xong (`mucs`, giữ nguyên thứ tự) + việc đã xong (`ganDay`) ở cuối.
 * N337: Mọi việc — Đã hoàn thành: Tuần này · Tuần trước · Trước đó; Tất cả: việc đang làm theo hạn, rồi một mục Đã hoàn thành (mới xong trước).
 */
export function ghepMucXong<T extends { key: string; xong?: string | null }>(mucs: readonly Muc<T>[], ganDay: readonly T[], tt: TrangThaiCv, tab: string, homNay: string, nhanXong: string): Muc<T>[] {
  const goc = tt === 'da' ? [] : [...mucs];
  if (!ganDay.length) return goc;
  if (tab === 'tat-ca') return (tt === 'da' ? chiaTuanXong(ganDay as any, homNay) : [...goc, { key: 'xong-het', label: nhanXong, items: chiaTuanXong(ganDay as any, homNay).flatMap((m) => m.items), quaHan: 0 }]) as Muc<T>[];
  const moi = (chiaMucTab(ganDay as any) as unknown as Muc<T>[]).map((m) => ({ ...m, items: [...m.items].sort((a, b) => (b.xong ?? homNay).localeCompare(a.xong ?? homNay)) }));
  /* Thứ tự mục: như `chiaMucTab` của cả hai phần (một dòng đại diện mỗi mục). */
  const thuTuMuc = chiaMucTab([...goc, ...moi].map((m) => m.items[0]) as any).map((m) => m.key);
  return thuTuMuc.map((k) => {
    const a = goc.find((m) => m.key === k), b = moi.find((m) => m.key === k);
    return { ...(a ?? b)!, items: [...(a?.items ?? []), ...(b?.items ?? [])], quaHan: a?.quaHan ?? 0 };
  });
}

/** N377: số đã xong theo nhóm = máy chủ đếm (`dem`) + việc vừa xong trong phiên mà bản đó chưa đếm (`daCo` = việc của phiên lúc bản bắt đầu tải). */
export function congDemPhien<T extends { key: string }>(dem: Record<string, number>, phien: readonly T[], daCo: ReadonlySet<string>, nhom: (x: T) => string, so: (x: T) => number): Record<string, number> {
  const them = phien.filter((x) => !daCo.has(x.key));
  if (!them.length) return dem;
  const ra = { ...dem };
  for (const x of them) ra[nhom(x)] = (ra[nhom(x)] ?? 0) + so(x);
  return ra;
}

/** Có việc rời danh sách mà phiên này không làm (lưu một việc làm xong luôn việc khác, người khác vừa làm xong) → bản Đã hoàn thành thiếu nó, phải tải lại. */
export const matNgoaiPhien = (truoc: ReadonlySet<string>, nay: ReadonlySet<string>, phien: ReadonlySet<string>): boolean => [...truoc].some((k) => !nay.has(k) && !phien.has(k));

type BanDx<T> = { trang: T; daCo: ReadonlySet<string>; luc: number; /** đã lưu việc sau khi tải: trang đang mở vẫn dùng (việc vừa xong có sẵn trong phiên), lần vào trang sau thì bỏ */ cu: boolean; canTai: boolean };
const HET_MS = 5 * 60_000;   // như `MOI_MY_WORK_MS`
const GIU_TOI_DA = 40;
/** N377: các lượt Đã hoàn thành đã tải, theo đường — lưu một việc hay quay lại nhóm vừa xem không gọi lại máy chủ. */
export function taoKhoDx<T>() {
  const m = new Map<string, BanDx<T>>();
  return {
    lay: (duong: string): BanDx<T> | null => m.get(duong) ?? null,
    canTai: (duong: string): boolean => m.get(duong)?.canTai ?? true,
    cat(duong: string, trang: T, daCo: ReadonlySet<string>, luc: number) {
      m.delete(duong);
      m.set(duong, { trang, daCo, luc, cu: false, canTai: false });
      if (m.size > GIU_TOI_DA) m.delete(m.keys().next().value as string);
    },
    danhDauCu() { for (const b of m.values()) b.cu = true; },
    /** Bản cũ còn hiện trong lúc chờ bản mới. */
    taiLai() { for (const b of m.values()) b.canTai = true; },
    vaoTrang(luc: number) { for (const [k, b] of m) if (b.cu || b.canTai || luc - b.luc >= HET_MS) m.delete(k); },
    xoa() { m.clear(); },
  };
}
