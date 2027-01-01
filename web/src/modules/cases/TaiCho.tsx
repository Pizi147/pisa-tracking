import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from '../../lib/api.ts';
import { useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { OSoan } from '../../ui/ChuDinhDang.tsx';
import type { AnhO } from '../../ui/HangAnh.tsx';
import { KyNangMau, veNhanDau } from '../../ui/OMau.tsx';
import { TRAN_CHU_DAI, chuThat, dienMau, gioVnHm, gonMau, viDuMau, type Mau } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/**
 * CASE-PA-UI — THÀNH PHẦN DÙNG CHUNG của tuyến Case – Phương án – Kết quả PA (mockup `thiet-ke/v16/case-pa.html`, ghi chú mục 7–8, chủ SP duyệt 06/11 #1040).
 * Một mẫu cho mọi nơi: giá trị sửa được = ô khung nhẹ có dấu (▾ chọn · bút gõ) — bấm chính giá trị đang thấy để sửa; giá trị không sửa = chữ thường;
 * nút xoá viền đỏ nhỏ; xoá xong dải "Đã xoá … · Hoàn tác" ngay chỗ cũ (Thùng rác N28); lý do chặn cạnh nút (ⓘ lý do đủ).
 */

const IC_BUT = <svg className="ic-sd" viewBox="0 0 16 16" aria-hidden><path d="M10.5 2.5l3 3L6 13H3v-3z" /></svg>;
const IC_MUI = <svg className="ic-sd" viewBox="0 0 16 16" aria-hidden><path d="M4 6l4 4 4-4" /></svg>;

/** Giờ:phút của lần lưu ("14:02") — chân panel và dòng dưới ô cùng chữ. */
export const gioLuu = () => gioVnHm(new Date().toISOString());

/**
 * Trạng thái lưu tại chỗ của panel Case — ô tự lưu báo lên để chân panel nói "Đang lưu… / ✓ Đã lưu 14:02 / ⚠ Chưa lưu được" (mockup `pn-chan .trai`).
 * Không có nơi nghe (khối Case trong cột hồ sơ HV) thì bỏ qua.
 */
export type TtLuuCase = { tt: 'dang' | 'da' | 'loi'; luc?: string };
export const BaoLuuCase = createContext<(x: TtLuuCase | null) => void>(() => {});

/**
 * GIÁ TRỊ SỬA ĐƯỢC TẠI CHỖ (`.sd`): `kieu` 'chon' (▾, mở hộp chọn) · 'go' (bút, ô ngắn) · 'chu' (bút, đoạn dài — rộng hết hàng). Không `sua` → chữ thường (không bút,
 * không ▾). Tên trường cho trình đọc màn đứng trước giá trị ("Sửa người phụ trách: Nguyễn Khánh Vy").
 */
export function GiaTriSua({ kieu, nhan, sua = true, mo = false, tieu = false, khongDau = false, onClick, children }: {
  kieu: 'chon' | 'go' | 'chu'; nhan: string; sua?: boolean; mo?: boolean;
  /** Nhiều hộp liền nhau cho một trường (Nguyên nhân: mỗi nhóm một hộp) — chỉ hộp cuối mang dấu ▾. */
  khongDau?: boolean;
  /** Tên Case ở đầu panel: chữ 17 / 700, khung chỉ hiện khi rê. */
  tieu?: boolean;
  onClick: () => void; children: ReactNode;
}) {
  if (!sua) return <span className="min-w-0">{children}</span>;
  return (
    <button type="button" className={`sd ${kieu === 'chu' ? 'chu' : ''} ${tieu ? 'tieu' : ''} ${mo ? 'mo-o' : ''}`} onClick={onClick}
      aria-haspopup={kieu === 'chon' ? 'listbox' : undefined} aria-expanded={kieu === 'chon' ? mo : undefined}>
      <span className="sr-only">{nhan}: </span>
      <span className="min-w-0">{children}</span>
      {khongDau ? null : kieu === 'chon' ? IC_MUI : IC_BUT}
    </button>
  );
}

/* KIEM-R3 W1 (kiểm 24/11): chuột đang nhấn — rời ô bằng chuột thì ô chỉ co lại khi NHẢ (sau click). Co ngay lúc nhấn làm nút bên dưới
   (vd "Dùng nhận xét này" khi ô Mô tả tự focus) nhảy lên trước khi nhả → cú bấm mất. */
let chuotDangNhan = false;
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', () => { chuotDangNhan = true; }, true);
  document.addEventListener('pointerup', () => { chuotDangNhan = false; }, true);
}

/**
 * Ô GÕ TỰ LƯU (v16 b1 · b2 · k1 · k1b, [XM4]): lưu khi ngừng gõ ~1 giây hoặc rời ô, chỉ khi chữ khác bản đã lưu (không nhân câu theo phím gõ). Chưa đủ luật (ngắn /
 * quá trần N35 / `chan`) → KHÔNG lưu, báo tại ô, chữ giữ. Lỗi lưu → chữ giữ, "⚠ Chưa lưu được … · Thử lại". Esc = bỏ thay đổi chưa lưu. Rời ô khi đã lưu → đóng ô
 * (`onDong`). Chữ chưa lưu báo panel (`useBaoDangSua`) — đóng panel / đổi việc hỏi "Bỏ chữ?" như mọi form.
 */
/** PR-38c (agent PR-40): một câu — lỗi máy chủ đã mở bằng "Không lưu được" / đã nói "giữ" thì không lặp, không "..". */
const cauLoiLuu = (loi: string | null | undefined) => {
  const ly = (loi ?? '').trim().replace(/\.+$/, '');
  if (!/^Không lưu được/.test(ly)) return t('Không lưu được — {loi}. Chữ vẫn giữ.', { loi: ly });
  return /giữ/.test(ly) ? `${ly}.` : `${ly}. ${t('Chữ vẫn giữ.')}`;
};

/** Đợt 25 a1: bản người khác vừa lưu, máy chủ gửi kèm lỗi 409 của `PATCH /cases/:id`. */
export type BanCaseMoi = { luc: string; moTa: string | null; nhom: { code: string; label: string }[] };
export const xungDotCase = (e: any): BanCaseMoi | null => (e?.status === 409 && Array.isArray(e.details?.nhom) ? e.details : null);
/** Hai người cùng sửa một Case: chữ đang lưu hiện ngay dưới ô, chữ đang gõ giữ nguyên, người dùng tự chọn. */
export function XungDotCase({ ban, onDe, onLay }: { ban: Omit<BanCaseMoi, 'luc'> & { luc: string | null }; onDe: () => void; onLay: () => void }) {
  return (
    <div role="alert" className="grid gap-1.5 text-[13px]">
      <span className="tt-luu loi">⚠ {ban.luc ? t('Có người vừa lưu lúc {luc}', { luc: gioVnHm(ban.luc) }) : t('Ô này vừa có người sửa')}</span>
      {ban.nhom.length > 0 && <span className="text-dim">{ban.nhom.map((x) => dich(x.label)).join(' · ')}</span>}
      {ban.moTa && <span className="whitespace-pre-line break-words text-sm text-slate-300">{ban.moTa}</span>}
      <span className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-sm" onClick={onDe}>{t('Lưu đè')}</button>
        <button type="button" className="btn btn-sm" onClick={onLay}>{t('Lấy bản mới')}</button>
      </span>
    </div>
  );
}

export function OGoTuLuu({ dau, mau, toiThieu, toiDa, nhan, mot = false, placeholder, chan = null, goiY, anh, luu, onLayMoi, onDong }: {
  dau: string; toiThieu: number; /** Trần riêng (vd Số buổi) — có thì hiện "n / trần"; không có = N138, chỉ trần kỹ thuật `TRAN_CHU_DAI`, không bộ đếm. */ toiDa?: number; nhan: string;
  /** Đợt 39b: nhãn điền sẵn khi ô trống; chỉ có nhãn thì không lưu, không báo dở. Chữ cũ không nhãn giữ nguyên. */
  mau?: Mau;
  /** Ô một dòng (Enter = lưu + đóng). */
  mot?: boolean; placeholder?: string;
  /** Lý do chưa lưu được nằm NGOÀI ô (vd "Chọn Nguyên nhân để lưu") — hết lý do thì tự lưu chữ đang chờ. */
  chan?: string | null;
  /** Dòng gợi ý khi chưa có gì để báo (vd "việc của bạn · hạn 16/09"). */
  goiY?: ReactNode;
  /** N244 ④ (PR-39): hàng ảnh của ô (Mô tả Case, Nội dung PA) → ô `OSoan` dán / kéo thả ảnh; Esc bỏ cả ảnh mới dán. */
  anh?: AnhO;
  /** `luc` = mốc của bản người khác vừa lưu (bấm "Lưu đè"). */
  luu: (v: string, luc?: string) => Promise<unknown>; /** Bấm "Lấy bản mới" — nơi gọi tải lại Case. */ onLayMoi?: () => void; onDong: () => void;
}) {
  const bao = useContext(BaoLuuCase);
  const kyNang = useContext(KyNangMau);
  const viDu = mau && viDuMau(mau, kyNang).map((x, i) => [`${mau[i]}:`, x] as const);
  const dien = (x: string) => (mau && !x.trim() ? dienMau('', mau) : x);
  const gon = (x: string) => (mau ? gonMau(x, mau) : x.trim());
  const [v, setV] = useState(() => dien(dau));
  const daLuu = useRef(gon(dau));
  const [tt, setTt] = useState<'go' | 'dang' | 'da' | 'loi'>('go');
  const [loi, setLoi] = useState<string | null>(null);
  const [luc, setLuc] = useState<string | null>(null);
  const [khac, setKhac] = useState<BanCaseMoi | null>(null);
  const dang = useRef(false);
  const khung = useRef<HTMLDivElement>(null);
  const o = useRef<HTMLTextAreaElement & HTMLInputElement>(null);
  const n = v.trim().length;
  const nThat = mau ? chuThat(v, mau).length : n;
  const ngan = nThat < toiThieu;
  const tran = toiDa ?? TRAN_CHU_DAI;
  const dai = n > tran;
  const chuaLuu = gon(v) !== daLuu.current;
  const moiNhat = useRef(v);
  moiNhat.current = v;
  useBaoDangSua(chuaLuu);
  useEffect(() => { if (chuaLuu) bao(null); }, [chuaLuu]);   // eslint-disable-line react-hooks/exhaustive-deps   // gõ tiếp: chân panel thôi ghi "✓ Đã lưu" của lần trước
  useEffect(() => {
    const el = o.current;
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } else khung.current?.querySelector<HTMLElement>('[contenteditable="true"]')?.focus();
    if (!mau || dau.trim()) return;
    if (el) veNhanDau(el); else window.getSelection()?.modify('move', 'forward', 'lineboundary');   // gõ tiếp ngay sau nhãn đầu
  }, []);

  /** Gửi bản đang gõ; `true` = máy chủ đã có đúng chữ trên màn. Gõ thêm lúc đang gửi thì chưa báo "Đã lưu": về 'go', hẹn giờ bên dưới gửi tiếp phần mới. */
  const gui = async (de?: string): Promise<boolean> => {
    const x = gon(v);
    if (x === daLuu.current) return true;
    if (khac && !de) return false;   // chờ chọn "Lưu đè" / "Lấy bản mới"
    if (ngan || dai || chan || dang.current) return false;
    dang.current = true; setTt('dang'); setLoi(null); bao({ tt: 'dang' });
    try {
      await luu(x, de);
      setKhac(null);
      daLuu.current = x;
      anh?.chot();
      if (gon(moiNhat.current) !== x) { setTt('go'); bao(null); return false; }
      const g = gioLuu();
      setTt('da'); setLuc(g); bao({ tt: 'da', luc: g });
      return true;
    } catch (e: any) {
      setKhac(xungDotCase(e) ?? khac);
      setTt('loi'); setLoi(e?.message ?? t('Không lưu được')); bao({ tt: 'loi' });
      return false;
    } finally { dang.current = false; }
  };
  useEffect(() => {
    if (!chuaLuu || tt === 'loi' || tt === 'dang') return undefined;
    const h = setTimeout(() => { void gui(); }, 1000);
    return () => clearTimeout(h);
  }, [v, chan, tt]);   // eslint-disable-line react-hooks/exhaustive-deps
  const roi = async (e?: React.FocusEvent) => {
    if (e && khung.current?.contains(e.relatedTarget as Node | null)) return;   // bấm "Thử lại" trong ô
    if (!(await gui())) return;
    anh?.chot();   // rời ô: ảnh vừa dán thành ảnh của bản ghi
    if (!chuotDangNhan) onDong();
    else document.addEventListener('pointerup', () => { setTimeout(onDong, 0); }, { once: true });
  };
  const layMoi = () => { const x = khac?.moTa ?? ''; setV(dien(x)); daLuu.current = gon(x); setKhac(null); setTt('go'); onLayMoi?.(); };
  const ban = () => { setV(daLuu.current); void anh?.huyMoi(); onDong(); };
  const lopO = 'field w-full';
  const coLoi = dai || tt === 'loi';
  return (
    <div ref={khung} className={`o-mo ${coLoi ? 'loi' : ''}`}>
      {mot ? (
        <input ref={o} className={lopO} aria-label={nhan} value={v} placeholder={placeholder} onChange={(e) => { setV(e.target.value); if (tt === 'loi') setTt('go'); }}
          onBlur={(e) => void roi(e)} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); ban(); } else if (e.key === 'Enter') { e.preventDefault(); void gui().then((ok) => ok && onDong()); } }} />
      ) : anh ? (
        <OSoan value={v} viDu={viDu} ariaLabel={nhan} placeholder={placeholder} thap anh={{ o: anh, coTheGo: () => true }} onChange={(x) => { setV(x); if (tt === 'loi') setTt('go'); }}
          onBlur={() => void roi()} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); ban(); } }} />
      ) : (
        <textarea ref={o} className={lopO} rows={3} aria-label={nhan} value={v} placeholder={placeholder} onChange={(e) => { setV(e.target.value); if (tt === 'loi') setTt('go'); }}
          onBlur={(e) => void roi(e)} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); ban(); } }} />
      )}
      <div className="duoi-o" aria-live="polite">
        {tt === 'dang' ? <span className="tt-luu dang">{t('Đang lưu…')}</span>
          : khac ? <XungDotCase ban={khac} onDe={() => void gui(khac.luc)} onLay={layMoi} />
          : tt === 'loi' ? <><span className="tt-luu loi">⚠ {cauLoiLuu(loi)}</span>
            <button type="button" className="link-nho" onClick={() => void gui()}>{t('Thử lại')}</button></>
          : dai ? <span className="tt-luu loi">⚠ {t('Dài quá {toiDa} — rút bớt {n} ký tự để lưu', { toiDa: tran, n: n - tran })}</span>
          : chuaLuu && nThat > 0 && ngan ? <span className="tt-luu nhap">{t('Cần ít nhất {n} ký tự để lưu', { n: toiThieu })}</span>
          : chuaLuu && chan ? <span className="tt-luu nhap">{chan}</span>
          : tt === 'da' && !chuaLuu ? <span className="tt-luu da">✓ {t('Đã lưu')} {luc}</span>
          : goiY ? <span>{goiY}</span> : null}   {/* RC17 (PR-36): không chú thích tĩnh "Tự lưu khi ngừng gõ" — trạng thái lưu hiện khi có */}
        {toiDa != null && <span className={`dem-chu ${dai ? 'qua' : n > toiDa * 0.9 ? 'gan' : ''}`}>{n}/{toiDa}</span>}
      </div>
    </div>
  );
}

/** NÚT XOÁ (chủ SP 06/11): nhỏ, viền 1 px đỏ, chữ đỏ, nền trong — "Xoá Case", "Xoá PA", "Đề nghị QL xoá…", "Xoá kết quả". */
export function NutXoa({ children, onClick, busy = false, title }: { children: ReactNode; onClick: () => void; busy?: boolean; title?: string }) {
  return <button type="button" className="nut-xoa" disabled={busy} title={title} onClick={onClick}>{busy ? t('Đang xoá…') : children}</button>;
}

/**
 * DẢI "ĐÃ XOÁ … · Hoàn tác" (v16 f2 · f4): thay đúng chỗ thứ vừa xoá, 10 giây rồi gọn đi (`onHet`); Thùng rác vẫn giữ (khôi phục được 30 ngày, N28).
 * Hoàn tác = `POST /thung-rac/:id/khoi-phuc` (máy chủ kiểm quyền, như toast cũ).
 */
export function DaiDaXoa({ chu, thungRacId, onKhoiPhuc, onHet, phu }: {
  chu: ReactNode; thungRacId: number | null | undefined; onKhoiPhuc: () => void; onHet: () => void; phu?: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  useEffect(() => { const h = setTimeout(onHet, 10_000); return () => clearTimeout(h); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const hoanTac = async () => {
    setBusy(true); setLoi(null);
    try { await api.post(`/thung-rac/${thungRacId}/khoi-phuc`); onKhoiPhuc(); } catch (e: any) { setLoi(e?.message ?? t('Chưa hoàn tác được — thử lại.')); setBusy(false); }
  };
  return (
    <div className="da-xoa" role="status">
      <span>{chu}</span>
      <span className="nho">{t('vào Thùng rác')}</span>
      {loi && <span role="alert" className="text-bad">⚠ {loi}</span>}
      {thungRacId ? <button type="button" className="link-nho" disabled={busy} onClick={() => void hoanTac()}>{busy ? t('Đang lưu…') : t('Hoàn tác')}</button> : null}
      {phu && <span className="basis-full text-[13px] text-faint">{phu}</span>}
    </div>
  );
}

/**
 * NÚT BỊ CHẶN + LÝ DO NGAY CẠNH (v16 h1 · k2, thay dòng khoá đỏ): nút mờ (`aria-describedby` tới lý do ngắn) · ⓘ mở lý do đủ (+ "Tới PA ↑").
 * `chiTiet` cùng hàm tính lý do với máy chủ (`closeBlockers`) — không viết luật lần hai.
 */
export function LyDoChan({ nut, ngan, chiTiet, id, onBam }: { nut: string; ngan: string; chiTiet?: ReactNode; id: string;
  /** RKC-2a: có = nút VẪN bấm được (máy chủ hỏi xác nhận nêu hệ quả), lý do thành lưu ý cạnh nút. */
  onBam?: () => void }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={!onBam} onClick={onBam} aria-describedby={id}>{nut}</button>
      <span className="ly-do" id={id}>{ngan}{chiTiet ? <NutLuat label={onBam ? t('Khi {x}', { x: nut.toLocaleLowerCase('vi') }) : t('Vì sao chưa {x} được', { x: nut.toLocaleLowerCase('vi') })}>{chiTiet}</NutLuat> : null}</span>
    </span>
  );
}

/** "✓ Đã đổi · Hoàn tác" cạnh giá trị vừa đổi (v16 c2) — Hoàn tác 10 giây, gọi đường đảo của nơi gọi. */
export function DaDoi({ chu, hoanTac, onXong }: { chu: string; hoanTac?: () => Promise<unknown>; onXong: () => void }) {
  const [con, setCon] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  useEffect(() => { const h = setTimeout(() => setCon(false), 10_000); return () => clearTimeout(h); }, []);
  const bam = async () => {
    setBusy(true); setLoi(null);
    try { await hoanTac!(); onXong(); } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  return (
    <span className="dai-hoan" role="status">✓ {chu}
      {con && hoanTac && <button type="button" className="link-nho" disabled={busy} onClick={() => void bam()}>{busy ? t('Đang lưu…') : t('Hoàn tác')}</button>}
      {loi && <span role="alert" className="text-bad">⚠ {loi}</span>}
    </span>
  );
}
