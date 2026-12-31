import { Fragment, useEffect, useRef, useState, type RefObject } from 'react';
import { CO_TRANG, CO_TRANG_MAC_DINH, catTrang, laCoTrang, type CoTrang } from '@shared/domain/index.ts';
import { useSession } from '../lib/session.tsx';
import { MuiChev } from './HangNhom.tsx';
import { t } from '@shared/i18n/index.ts';

/**
 * PHÂN TRANG (OV-15e, mockup 6 khung 7) — mặc định 10 dòng, chọn 20 / 50; thanh trang + cỡ ở ĐẦU và CUỐI bảng, hai thanh cùng một trạng thái
 * (đổi ở thanh dưới → cuộn về đầu bảng). Đổi bộ lọc (`khoa`) → về trang 1, giữ cỡ. Cỡ trang nhớ theo người dùng (máy này). Xuất Excel xuất đủ mọi trang
 * (nơi gọi xuất từ dữ liệu gốc, không từ `hien`). Không áp lưới nhập điểm cả lớp và hàng đợi Công việc.
 *
 *   const pt = usePhanTrang(rows.length, khoaLoc, 'lượt');
 *   <PhanTrang {...pt.thanh} />  …  pt.cat(rows).map(…)  …  <PhanTrang {...pt.thanh} duoi />
 */
/** Đợt 40c-1 (N494): bảng có bộ cỡ riêng (Danh sách Học Viên: 20 / 50, mặc định 20), nhớ riêng theo `khoa`. */
export type CoTuy = { co: readonly CoTrang[]; macDinh: CoTrang; khoa: string };
const khoaNho = (uid: number | null, khoa?: string) => `pisa.phan-trang.co${khoa ? `.${khoa}` : ''}:${uid ?? 0}`;
function docCo(uid: number | null, tuy?: CoTuy): CoTrang {
  const macDinh = tuy?.macDinh ?? CO_TRANG_MAC_DINH;
  try { const n = Number(localStorage.getItem(khoaNho(uid, tuy?.khoa))); return laCoTrang(n) && (!tuy || tuy.co.includes(n)) ? n : macDinh; } catch { return macDinh; }
}

export type ThanhPhanTrang = {
  tong: number; trang: number; soTrang: number; co: CoTrang; dau: number; cuoi: number; donVi: string;
  onTrang: (n: number) => void; onCo: (n: CoTrang) => void; dauBang: RefObject<HTMLDivElement>;
  /** Cỡ trang cố định (Chi nhánh V2: 6 lớp / trang) — không ô "Mỗi trang". */ coDinh?: number;
  /** Bộ cỡ riêng (`CoTuy`) → chân bảng kiểu khung v75: đoạn chọn cỡ bên trái, số trang bên phải. */ coChon?: readonly CoTrang[];
};

export function usePhanTrang(tong: number, khoa: string, donVi: string, coDinh?: number, tuy?: { co: readonly CoTrang[]; macDinh: CoTrang; khoa: string }) {
  const uid = useSession().session?.user?.id ?? null;
  const [coNho, setCo] = useState<CoTrang>(() => docCo(uid, tuy));
  const co = (coDinh ?? coNho) as CoTrang;
  const [trang, setTrang] = useState(1);
  const dauBang = useRef<HTMLDivElement>(null);
  useEffect(() => { setTrang(1); }, [khoa]);
  const c = catTrang(tong, trang, co);
  const thanh: ThanhPhanTrang = {
    tong, trang: c.trang, soTrang: c.soTrang, co, dau: c.dau, cuoi: c.cuoi, donVi, dauBang, coDinh, coChon: tuy?.co,
    onTrang: setTrang,
    onCo: (n) => { setCo(n); setTrang(1); try { localStorage.setItem(khoaNho(uid, tuy?.khoa), String(n)); } catch { /* không nhớ được thì dùng cỡ này đến khi tải lại */ } },
  };
  return { thanh, cat: <T,>(ds: readonly T[]) => ds.slice(c.dau, c.cuoi) };
}

/** Thanh "1–10 / 34 lượt · 1 2 3 4 · Mỗi trang 10 20 50". Ít hơn 11 dòng → không hiện (không có gì để lật). */
export function PhanTrang({ duoi, ...p }: ThanhPhanTrang & { duoi?: boolean }) {
  if (p.tong <= (p.coDinh ?? (p.coChon ?? CO_TRANG)[0])) return duoi ? null : <div ref={p.dauBang} />;
  const doi = (n: number) => {
    p.onTrang(n);
    if (duoi) p.dauBang.current?.scrollIntoView({ block: 'start' });
  };
  /* Nút số trang: ≤ 7 trang hiện đủ; nhiều hơn → 1 … quanh trang này … cuối. Điện thoại: "n / m". */
  const so = p.soTrang <= 7 ? Array.from({ length: p.soTrang }, (_, i) => i + 1)
    : [...new Set([1, p.trang - 1, p.trang, p.trang + 1, p.soTrang].filter((x) => x >= 1 && x <= p.soTrang))];
  if (p.coChon) return (
    <nav aria-label={t('Phân trang')} className="chan-trang print:hidden">
      <span className="doan" role="group" aria-label={t('{dv} một trang', { dv: p.donVi })}>{p.coChon.map((n) => <button key={n} type="button" aria-pressed={n === p.co} onClick={() => p.onCo(n)}>{n}</button>)}</span>
      <span>{t('một trang')}</span>
      {p.soTrang > 1 && <span className="chan-trang-so">
        <button type="button" disabled={p.trang <= 1} onClick={() => doi(p.trang - 1)} aria-label={t('Trang trước')}>‹</button>
        {so.map((n, i) => <Fragment key={n}>{i > 0 && n - so[i - 1] > 1 && <span aria-hidden>…</span>}
          <button type="button" aria-label={t('Trang {n}', { n })} aria-current={n === p.trang ? 'page' : undefined} onClick={() => doi(n)}>{n}</button></Fragment>)}
        <button type="button" disabled={p.trang >= p.soTrang} onClick={() => doi(p.trang + 1)} aria-label={t('Trang sau')}>›</button>
      </span>}
    </nav>
  );
  const nut = 'inline-flex min-h-[44px] min-w-[36px] items-center justify-center rounded-lg border-0 px-2 text-[13px] tabular-nums sm:min-h-[32px] sm:min-w-[32px]';
  return (
    <nav ref={duoi ? undefined : p.dauBang} aria-label={duoi ? t('Phân trang cuối bảng') : t('Phân trang')}
      className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 py-1.5 text-xs text-slate-400 print:hidden">
      <span className="tabular-nums text-slate-300">{p.dau + 1}–{p.cuoi}/{p.tong} {p.donVi}</span>
      <span className="flex items-center gap-0.5">
        <button type="button" className={`${nut} bg-transparent text-slate-300 disabled:opacity-40`} disabled={p.trang <= 1} onClick={() => doi(p.trang - 1)} aria-label={t('Trang trước')}>‹</button>
        <span className="tabular-nums sm:hidden">{p.trang}/{p.soTrang}</span>
        {so.map((n, i) => (
          <span key={n} className="hidden items-center sm:inline-flex">
            {i > 0 && n - so[i - 1] > 1 && <span aria-hidden className="px-0.5">…</span>}
            <button type="button" aria-current={n === p.trang ? 'page' : undefined} onClick={() => doi(n)}
              className={`${nut} ${n === p.trang ? 'bg-[color:var(--accent-soft)] font-semibold text-slate-100 shadow-[inset_0_0_0_1px_var(--accent)]' : 'bg-transparent text-slate-300 hover:text-slate-100'}`}>{n}</button>
          </span>
        ))}
        <button type="button" className={`${nut} bg-transparent text-slate-300 disabled:opacity-40`} disabled={p.trang >= p.soTrang} onClick={() => doi(p.trang + 1)} aria-label={t('Trang sau')}>›</button>
      </span>
      {!p.coDinh && <span className="flex items-center gap-1">
        <span>{t('Mỗi trang')}</span>
        {CO_TRANG.map((n) => (
          <button key={n} type="button" aria-pressed={n === p.co} onClick={() => p.onCo(n)}
            className={`${nut} ${n === p.co ? 'bg-[color:var(--accent-soft)] font-semibold text-slate-100 shadow-[inset_0_0_0_1px_var(--accent)]' : 'bg-transparent text-slate-400 hover:text-slate-200'}`}>{n}</button>
        ))}
      </span>}
    </nav>
  );
}

/**
 * B13 (audit-ui 08/11) — PANEL SỐ: không phân trang, không chọn cỡ. Hiện 20 dòng đầu, cuối danh sách "Xem thêm n" (mỗi lần thêm 20), hết thì "Thu gọn" (N589).
 * Danh sách đã nạp MỘT lần (cắt ở máy khách) → "Xem thêm" không gọi máy chủ. Đổi tab / bộ lọc (`khoa`) → về 20 dòng.
 *
 *   const xt = useXemThem(rows.length, khoaLoc);  …  xt.cat(rows).map(…)  …  <XemThem {...xt} donVi="Case" />
 */
export const BUOC_XEM_THEM = 20;
export function useXemThem(tong: number, khoa: string) {
  const [so, setSo] = useState(BUOC_XEM_THEM);
  useEffect(() => { setSo(BUOC_XEM_THEM); }, [khoa]);
  return {
    so, con: Math.max(0, tong - so), moThem: tong > BUOC_XEM_THEM && so > BUOC_XEM_THEM,
    them: () => setSo((s) => s + BUOC_XEM_THEM),
    thu: () => setSo(BUOC_XEM_THEM),
    /** Dòng thứ `i` (0-based) đang bị ẩn → mở rộng tới nó (dòng `?dong=` về từ hồ sơ). */
    hienToi: (i: number) => setSo((s) => (i < s ? s : Math.ceil((i + 1) / BUOC_XEM_THEM) * BUOC_XEM_THEM)),
    cat: <T,>(ds: readonly T[]) => ds.slice(0, so),
  };
}

/**
 * N589: MỞ THÊM DÒNG, một nút cả web — "Xem thêm 13" + mũi tên, mở tại chỗ, bấm nữa thì "Thu gọn". Sang trang khác thì ghi "Xem tất cả ›", không dùng nút này.
 * `n` = số dòng sẽ hiện thêm · `donVi` chỉ vào tên đọc ("Xem thêm 13 HV") · `gon` = đứng trong dòng chữ, không chiếm hết bề ngang.
 */
export function NutXemThem({ n, mo, onBam, donVi, gon, cl = '' }: { n: number; mo: boolean; onBam: () => void; donVi?: string; gon?: boolean; cl?: string }) {
  return (
    <button type="button" className={`xem-them print:hidden ${gon ? 'gon' : ''} ${cl}`} aria-expanded={mo} onClick={onBam}
      aria-label={!mo && donVi ? t('Xem thêm {n} {dv}', { n, dv: donVi }) : undefined}>
      {mo ? t('Thu gọn') : t('Xem thêm {n}', { n })}
      <MuiChev noi nho mo={false} cl={mo ? '[&>svg]:-rotate-90' : '[&>svg]:rotate-90'} />
    </button>
  );
}

/** `NutXemThem` cho danh sách nạp dần (`useXemThem`) — ít hơn một nấc thì không hiện. */
export function XemThem({ con, moThem, them, thu, donVi, cl = '-mx-4' }: { con: number; moThem: boolean; them: () => void; thu: () => void; donVi: string; cl?: string }) {
  if (con <= 0 && !moThem) return null;
  return <div className={cl}><NutXemThem n={Math.min(con, BUOC_XEM_THEM)} mo={con <= 0} onBam={con <= 0 ? thu : them} donVi={donVi} /></div>;
}
