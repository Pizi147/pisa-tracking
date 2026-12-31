import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { lopMuc } from '../../../ui/TyLe.tsx';
import { chuPhanTram, mucDiemThuong, type MucSo, chuWDauVao, mondayOfDate, oWDauVao, tuanLoTrinh, type LtTuan } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { attemptHref, fmtBand } from '../../../lib/format.ts';
import { OKhongDiem, maHuyKn } from '../../../ui/Nhan.tsx';
import { OTuanDay } from '../../../ui/TuanDayGv.tsx';
import type { SkillBoardRow } from '../../cases/SkillBoard.tsx';
import { NutDiemMt, OChuaChamMt } from '../../fasttrack/NutDiemMt.tsx';
import { KN_THI, OVERALL, chuLanTruoc, duLieuKn, thiThatCua, thiThatTruocCua, type ChonKn, type DongKn, type LuotD, type SEx, type ThiThatD } from './duLieuKn.ts';
import { mocDuong, type LoTrinhMoc, type LuotMoc, type Moc } from './DuongToiTarget.tsx';

/**
 * ĐIỂM MỘT LỘ TRÌNH, một nguồn cho khối "Điểm từng kỹ năng" (`DiemKyNang`) và khung thi thật (`KhungThiThat`): kỹ năng nào có cột, các lần đo, điểm và kỳ vọng của từng
 * kỹ năng ở từng lần đo (`duLieuKn`, `mocDuong`), nhận xét của lần đo. Chỉ đọc hồ sơ đã nạp.
 */
export type LuotHs = LuotD & LuotMoc & { classCode?: string | null; goc?: string | null; scopeNote?: string | null };
type DauVao = { overall: number | null; listening: number | null; reading: number | null; writing: number | null; speaking: number | null; writing1: number | null; writing2: number | null; grammar: string | null };
export type LoTrinhHs = LoTrinhMoc & { id: number; khongCoTest?: boolean; programmeCode?: string | null; startedAt: string | null; /** Đầu khoảng tuần ghi trên màn (Tuần bắt đầu LT). */ tuanDau?: string | null; endedAt?: string | null; baseline?: (NonNullable<LoTrinhMoc['baseline']> & { dauVao?: DauVao | null }) | null };
export type LopQua = { id: number; classCode: string; startedAt: string; endedAt: string | null };
/** Điểm một kỹ năng ở một lần đo. */
export type O = { v: number | null; kv: number | null; chu: string; duoi: boolean; khuyet: ReactNode; chuKhuyet: string | null; d?: DongKn; phu?: string | null; /** N590: màu % của lớp thường. */ muc?: MucSo | null };

export const pt = (v: number) => chuPhanTram(v);
export const chenhChu = (d: number, ratio: boolean) => (ratio ? chuPhanTram(d) : fmtBand(d)!);

/** N450: kỹ năng thuộc lộ trình đang xem — có học (`monDangKy`), khoá thường, hoặc đã có điểm. Kỹ năng ngoài tập này không có dòng điểm nào để vẽ. */
export const rowsCuaLoTrinh = (rows: readonly SkillBoardRow[], cy: { monDangKy?: readonly string[] | null }): SkillBoardRow[] =>
  rows.filter((r) => !r.tuLopTruoc && (!cy.monDangKy || r.ratio || cy.monDangKy.includes(r.category) || r.band !== null));

export function diemLoTrinh({ cy, attempts, rows, lopQua, loTrinhs, homNay, ketThuc, sEx }: {
  cy: LoTrinhHs; attempts: LuotHs[]; rows: SkillBoardRow[]; lopQua: LopQua[]; /** Mọi lộ trình của HV: hai lộ trình sát ngày không đếm trùng một bài. */ loTrinhs: readonly LtTuan[];
  homNay: string; ketThuc: string | null; /** S Ex của Speaking (khối điểm gọi khi chọn Speaking). */ sEx?: SEx[];
}) {
  const ratio = cy.ratio, mon = cy.monDangKy ?? null, nay = mondayOfDate(homNay);
  const ds = rowsCuaLoTrinh(rows, cy);
  /* Đã thi / đã kết thúc: lượt chưa điểm từ ngày đó trở đi không còn là lượt sắp tới (A3-21). */
  const chot = cy.thiThat?.ngay ?? ketThuc;
  const luot = attempts.filter((a) => a.status !== 'cancelled' && (!chot || a.scored || !a.weekStart || a.weekStart < chot));
  const moc = mocDuong(cy, luot, homNay);
  /** Học lại 1–3 kỹ năng, chương trình không có Test (Đợt 50a, bản vẽ v76): không có Overall. */
  const coOvr = ratio ? ds.length > 1 && !cy.khongCoTest : !mon || moc.some((m) => m.v != null) || ds.length > 3;
  const tenKn = (r: SkillBoardRow) => dich(r.label);
  const { tu, den } = tuanLoTrinh({ ...cy, startedAt: cy.startedAt ?? moc.find((m) => m.iso)?.iso ?? homNay }, loTrinhs, homNay);
  const dl = new Map(ds.map((r) => [r.category, duLieuKn({ kn: r.category, attempts: luot, cy, sEx: r.category === 'speaking' ? sEx ?? [] : [], homNay })]));

  const thTruoc = thiThatTruocCua(cy, homNay), thNay = thiThatCua(cy, homNay);
  const thiCua = (m: Moc): ThiThatD | null => { const x = m.khoa === 'thi' ? thNay : m.khoa.startsWith('thi-truoc') ? thTruoc[Number(m.khoa.slice(9))]?.th : null; return x && x !== 'khong' ? x : null; };
  const luotCua = (m: Moc) => (m.id ? luot.find((a) => a.id === m.id) : undefined);
  const dv = cy.baseline?.dauVao ?? null;
  const fmt = ratio ? pt : (v: number) => fmtBand(v)!;
  const dung = (v: number | null, kv: number | null, con: Partial<O> = {}): O => ({ v, kv, chu: v != null ? fmt(v) : '', duoi: v != null && kv != null && v < kv - 1e-9, khuyet: '–', chuKhuyet: null, ...con });
  const nguong = luot.find((a) => a.nguongDat != null)?.nguongDat;
  const mucDat = ratio && nguong ? nguong * 100 : null;
  const o = (k: ChonKn, m: Moc): O => {
    if (k === OVERALL) return dung(m.v != null && ratio ? m.v * 100 : m.v, m.loai === 'thi' ? thiCua(m)?.target ?? null : m.loai === 'vao' || m.du ? null : ratio ? mucDat : m.kyVong ?? null, { phu: m.du ? t('{du} kỹ năng', { du: m.du }) : null, chuKhuyet: m.cho ?? null, khuyet: '–', muc: m.muc });
    if (m.loai === 'thi' && m.khoa !== 'vao') { const th = thiCua(m), c = KN_THI[k]; return dung(th?.diem[c] ?? null, th?.target ?? null, { phu: th && c && chuLanTruoc(th, c) ? t('Lần thi trước') : null }); }
    if (m.khoa === 'vao') {
      const w = k.startsWith('writing') && dv ? oWDauVao(dv) : null;
      return dung(w ? (w.kieu === 'w12' ? (k === 'writing1' ? w.w1 : w.w2) ?? null : dv!.writing) : (dv as Record<string, number | null> | null)?.[k] ?? null, null,
        { phu: w && w.kieu !== 'w12' && dv!.writing != null ? t('Writing chung') : null, khuyet: w && w.kieu !== 'w12' && dv!.writing == null && chuWDauVao(w) ? chuWDauVao(w) : '–' });
    }
    const d = dl.get(k)?.diem.find((x) => x.a?.id === m.id), a = luotCua(m);
    if (!d || !a) return dung(null, null);
    const vang = d.loai === 'vang' && !a.huyKn?.[k];
    return dung(d.v, d.kv, { d, muc: ratio && d.v != null ? mucDiemThuong(d.v / 100, a.nguongDat, a.mocNguong) : null, chuKhuyet: d.loai === 'khong' ? t('Không học') : vang ? t('Vắng') : null, khuyet: d.loai === 'khong' ? t('Không học') : vang ? t('Vắng') : maHuyKn(a.huyKn, k) === 3 && !ratio ? <OChuaChamMt attemptId={a.id} skill={k} nhan={`${tenKn(ds.find((r) => r.category === k)!)} · ${m.nhan}`} />
      : a.huyKn?.[k] ? <OKhongDiem huyKn={a.huyKn} vangKn={a.vangKn} k={k} /> : '–' });
  };
  const daDo = moc.filter((m) => m.v != null || (m.iso <= nay && (m.cho || m.rieng)) || (m.loai === 'mt' && ds.some((r) => o(r.category, m).v != null)));
  const chuyen = (() => {
    const l = [...lopQua].filter((e) => e.startedAt !== e.endedAt).sort((a, b) => a.startedAt.localeCompare(b.startedAt) || a.id - b.id);
    return l.flatMap((e, i) => (i && l[i - 1].classCode !== e.classCode && mondayOfDate(e.startedAt) > tu && mondayOfDate(e.startedAt) <= den ? [{ tuan: mondayOfDate(e.startedAt), chu: t('Chuyển sang lớp {code}', { code: e.classCode }) }] : []));
  })();

  return { cy, ratio, mon, nay, ds, luot, moc, coOvr, tenKn, tu, den, dl, thNay, thiCua, luotCua, fmt, mucDat, nguong, o, daDo, chuyen };
}
export type DiemLt = ReturnType<typeof diemLoTrinh>;

/** Ô điểm một kỹ năng ở một lần đo: Mock Test bấm mở hộp chấm, thi thật bấm mở hộp Tuần dạy (như trước). */
export function ODiem({ p, ten, k, m, lop = '' }: { p: DiemLt; ten: string; k: ChonKn; m: Moc; lop?: string }) {
  const x = p.o(k, m);
  if (x.v == null) return <span className="hs-khuyet">{x.khuyet}</span>;
  const a = p.luotCua(m), th = m.loai === 'thi' ? p.thiCua(m) : null, nhan = `${k === OVERALL ? 'Overall' : p.tenKn(p.ds.find((r) => r.category === k)!)} · ${m.nhan}: ${x.chu}`;
  const so = <b className={x.muc ? lopMuc(x.muc) : lop}>{x.chu}</b>;
  if (a && k !== OVERALL && !p.ratio) return <NutDiemMt attemptId={a.id} skill={k} nhan={nhan}>{so}</NutDiemMt>;
  if (th && k !== OVERALL) return <OTuanDay kn={KN_THI[k]} cycleId={p.cy.id} ten={ten} diem={th.diem} target={th.target} nhan={nhan}>{so}</OTuanDay>;
  return so;
}

/** Nhận xét của một lần đo, mở ngay trong bảng (kiểu Bảng): kết quả · mở phiếu · từng kỹ năng một dòng. */
export function NhanXetLanDo({ p, ten, m, ketQuaMt, ketQuaThi }: { p: DiemLt; ten: string; m: Moc; ketQuaMt: (a: any) => ReactNode; ketQuaThi: (th: ThiThatD) => ReactNode }) {
  const a = p.luotCua(m), th = m.loai === 'thi' ? p.thiCua(m) : null;
  return (
    <div className="hs-doc">
      <div className="hs-doc-dau">
        {a && !p.ratio && a.scored ? ketQuaMt(a) : th ? ketQuaThi(th) : null}
        {a && <Link className="hs-nut-chu" to={attemptHref(a)}>{t('Mở phiếu Test')}</Link>}
      </div>
      <LoiLanDo p={p} ten={ten} m={m} />
    </div>
  );
}
export function LoiLanDo({ p, ten, m }: { p: DiemLt; ten: string; m: Moc }) {
  const a = p.luotCua(m), loi = a ? p.ds.map((r) => ({ r, x: p.o(r.category, m) })).filter(({ x }) => x.v != null || x.d?.nhanXet) : [];
  return (
    <>
      {a?.scopeNote && <p>{dich(a.scopeNote)}</p>}
      {loi.length > 0 && <dl className="hs-loi-kn">{loi.map(({ r, x }) => <div key={r.category}><dt>{p.tenKn(r)}</dt><dd className="so"><ODiem p={p} ten={ten} k={r.category} m={m} lop={x.duoi ? 'kem' : ''} /></dd><dd>{x.d?.nhanXet ?? ''}</dd></div>)}</dl>}
    </>
  );
}
