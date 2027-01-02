import { useContext, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { canDongBoONgay, chotONgay, docONgay, gioHienO, gioLuu, GIO_HET_NGAY, hienONgay, phuONgay, type KieuONgay, type LuatONgay } from '@shared/domain/index.ts';
import { useNgayNghiepVu } from './ngayNghiepVu.ts';
import { LichNho } from './LichNho.tsx';
import { NoiTren } from './NoiTren.tsx';
import { t } from '@shared/i18n/index.ts';

/**
 * Ô NGÀY THỐNG NHẤT (T11, YC-9, HE §9) — một ô cho mọi ngày/tuần/tháng: hiện `dd/mm/yy` (K7), gõ `dd/mm/yy` hoặc `dd/mm/yyyy` (tháng `mm/yyyy`) hoặc bấm biểu tượng
 * lịch mở `LichNho`. Ô hiện chữ người đọc, `value`/`onChange` luôn là ISO (`2026-09-28`, tháng `2026-09`) — thứ máy chủ đọc.
 * Luật khoảng từng chỗ (`toiThieu`/`toiDa`, tuần `moc`/`catHomNay`) đi qua `LuatONgay`; chữ lỗi đến từ `docONgay`.
 * "Hôm nay" là ngày nghiệp vụ (`useNgayNghiepVu`), không đọc đồng hồ trình duyệt.
 */
/* TOC-DO-2511: `BaoOTrongNhan` + `coOTuNhan` ở `oTuNhan.ts` (ui.tsx — gói đầu — dùng, không kéo ô ngày + lịch); xuất lại cho nơi cũ. */
export { BaoOTrongNhan, coOTuNhan } from './oTuNhan.ts';
import { BaoOTrongNhan } from './oTuNhan.ts';

type Props = {
  kieu: KieuONgay;
  value: string | null;
  onChange: (iso: string) => void;
  toiThieu?: string | null;
  toiDa?: string | null;
  moc?: 'dau' | 'cuoi';
  catHomNay?: boolean;
  /** Chữ mờ trong ô trống (mặc định `dd/mm/yy` / `mm/yyyy`). */
  goiY?: string;
  disabled?: boolean;
  ariaLabel?: string;
  id?: string;
  onBlur?: () => void;
  invalid?: boolean;
  /** Đợt 61: câu lỗi khi vừa chốt chữ gõ (null = hết lỗi), gọi SAU `onChange` — nơi gọi tự vẽ lời báo (`gon`). */
  baoLoi?: (loi: string | null) => void;
  /** Đợt 77d: ô có thể bị gỡ rồi vẽ lại (lưới đổi nhóm cột, mở bảng dán) → nơi gọi giữ chữ gõ sai: chữ sai báo qua `onSai` thay vì `onChange('')`, đưa lại qua `chuSai`. */
  chuSai?: string | null; onSai?: (chu: string) => void;
  /** Trong lưới (Thêm học viên): không vẽ dòng phụ tuần và dòng lỗi dưới ô — hàng cao đều; hai dòng đó vào `title` của ô gõ. */
  gon?: boolean;
  /** V8-PT (mockup `.o-tuan`): nút lịch nằm TRONG ô (mép phải), ô cao 36 chữ 14 — hàng lọc Phân tích. */
  nutTrong?: boolean;
  /** `gon`: id dòng lỗi người gọi vẽ dưới ô (lưới) — nối vào `aria-describedby` (D11). */
  moTa?: string;
  /** N326 (hạn có giờ): có `onGio` → thêm đoạn giờ cùng khung với ngày; chọn ngày ở lịch thì lịch còn mở, chọn giờ mới đóng. `gio` null = hết ngày, ô hiện "23:59" (N430). */
  gio?: string | null; onGio?: (gio: string | null) => void;
  /** Đợt 98: giờ chọn trong danh sách này, mở khi vào ô giờ (lịch khi đó chỉ chọn ngày) · `danhDau`: ngày được tô nền trong lịch. */
  dsGio?: readonly string[]; danhDau?: (d: string) => boolean;
  /** Ô nằm trong chân lịch của `DongHan`: không nút lịch. */
  khongNut?: boolean;
  /** N224 ⑨: không dòng phụ đọc lại giá trị dưới ô (dòng lỗi vẫn có). */
  khongPhu?: boolean;
  /** L2-L11: ô Hạn không có giờ (ô có giờ tự nhận) — xem `LichNho`. */
  laHan?: boolean;
  /** Ô lọc của trang: gõ sai thì giữ bộ lọc cũ, không chặn nút nào. */
  loc?: boolean;
};

/** Đợt 63a: ô đang báo lỗi thì mọi nút lưu cùng hộp (`.btn-primary`, nút lưu phụ gắn `data-nut-luu`) không chạy, con trỏ về ô. Ngoài hộp: vùng gần nhất có nút chính. */
const NUT_LUU = '.btn-primary, [data-nut-luu]';
const khungLuu = (e: Element | null): Element | null => {
  const hop = e?.closest('[role="dialog"]');
  if (hop) return hop;
  let k = e?.parentElement ?? null;
  while (k && !k.querySelector(NUT_LUU)) k = k.parentElement;
  return k;
};

export function ONgay({ kieu, value, onChange, toiThieu, toiDa, moc, catHomNay, goiY, disabled, ariaLabel, id, onBlur, invalid, baoLoi, chuSai, onSai, gon, moTa, nutTrong, khongPhu, gio, onGio, khongNut, loc, laHan, dsGio, danhDau }: Props) {
  const { homNay } = useNgayNghiepVu();
  const luat: LuatONgay = { toiThieu, toiDa, moc, catHomNay };
  const loiSai = () => (chuSai ? docONgay(chuSai, kieu, homNay, luat).loi : null);
  const [text, setText] = useState(chuSai || hienONgay(value, kieu, homNay));
  const [loi, setLoi] = useState<string | null>(loiSai);
  const [mo, setMo] = useState(false);
  const nut = useRef<HTMLButtonElement>(null);
  const idTu = useId();
  const idO = id ?? idTu;
  const bao = useContext(BaoOTrongNhan);
  useLayoutEffect(() => { bao?.(idO); return () => bao?.(null); }, [bao, idO]);
  /** Vừa báo '' vì gõ sai: nơi gọi đổi '' thành mặc định (hôm nay) thì chữ sai + lỗi vẫn ở lại. */
  const vuaSai = useRef(false), saiTruoc = useRef(chuSai);
  /* Chỉ `value`/`kieu` đổi mới chạy; đọc `text` lúc đó để không xoá chữ gõ sai sau khi chính ô báo '' (chotONgay). */
  useEffect(() => {
    const boSai = !!saiTruoc.current && !chuSai; saiTruoc.current = chuSai;
    if (chuSai) { setText(chuSai); setLoi(loiSai()); return; }
    if (boSai && !vuaSai.current) { setText(hienONgay(value, kieu, homNay)); setLoi(null); return; }   // nơi gọi bỏ chữ sai (Hoàn tác), kể cả về ô trống
    if (!vuaSai.current && canDongBoONgay(text, value, kieu, homNay, luat)) { setText(hienONgay(value, kieu, homNay)); setLoi(null); }
  }, [value, kieu, chuSai]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { vuaSai.current = false; });
  const chot = () => {
    const c = chotONgay(text, value, kieu, homNay, luat);
    vuaSai.current = !!c.loi;
    if (c.loi && onSai) onSai(text);
    else if (c.phat !== null || chuSai) onChange(c.phat ?? value ?? '');
    setText(c.text); setLoi(c.loi);
    if (c.loi !== loi) baoLoi?.(c.loi);
  };
  const [chuGio, setChuGio] = useState(gioHienO(value, gio));
  const [loiGio, setLoiGio] = useState<string | null>(null);
  useEffect(() => { setChuGio(gioHienO(value, gio)); setLoiGio(null); }, [gio]); // eslint-disable-line react-hooks/exhaustive-deps
  /* Vừa có / vừa mất ngày: "23:59" hiện / ẩn theo; giờ đang gõ sai thì giữ chữ. */
  useEffect(() => { if (!loiGio) setChuGio(gioHienO(value, gio)); }, [!value]); // eslint-disable-line react-hooks/exhaustive-deps
  const chotGio = () => {
    const g = gioLuu(chuGio);
    if (g === undefined) { setLoiGio(t('Giờ chưa đúng, ví dụ 14:00')); return; }
    setChuGio(gioHienO(value, g)); setLoiGio(null);
    if (g !== gioLuu(gio ?? '')) onGio?.(g);
  };
  const oNgay = useRef<HTMLInputElement>(null), oGio = useRef<HTMLInputElement>(null);
  const [moGio, setMoGio] = useState(false);
  /* Chọn giờ khi trang đã khác `gio` cũ: báo thẳng, không qua chữ đang gõ. */
  const chonGio = (g: string) => { setMoGio(false); setChuGio(g); setLoiGio(null); if (g !== gio) onGio?.(g); };
  useEffect(() => {
    if (loc || disabled || (!loi && !loiGio)) return;
    const chan = (e: MouseEvent) => {
      const o = loi ? oNgay.current : oGio.current, bam = (e.target as Element | null)?.closest?.(NUT_LUU), k = khungLuu(o);
      if (!o || !bam || !k?.contains(bam) || bam.closest('[role="dialog"]') !== o.closest('[role="dialog"]')) return;
      e.preventDefault(); e.stopPropagation(); o.focus();
    };
    document.addEventListener('click', chan, true);
    return () => document.removeEventListener('click', chan, true);
  }, [loi, loiGio, loc, disabled]);
  const phu = khongPhu ? null : phuONgay(value, kieu, homNay);
  return (
    <span className="block min-w-0">
      <span className={`flex min-w-0 items-stretch ${onGio ? 'o-ngay-gio' : nutTrong ? 'relative' : 'gap-1.5'}`} data-sai={(onGio && (invalid || loi || loiGio)) ? '' : undefined}>
        <input ref={oNgay} id={idO} className={`field min-w-0 flex-1 tabular-nums${gon && (invalid || loi) ? ' border-late' : ''}${nutTrong ? ' h-9 !py-0 pr-10 text-sm font-medium max-sm:h-11' : ''}`}
          title={gon ? [phu, loi].filter(Boolean).join(' · ') || undefined : undefined} inputMode={kieu === 'tuan' ? 'text' : 'numeric'} autoComplete="off" value={text} disabled={disabled}
          placeholder={goiY ?? (kieu === 'thang' ? 'mm/yyyy' : kieu === 'tuan' ? t('W4 SEP hoặc dd/mm') : 'dd/mm/yy')} aria-label={ariaLabel} aria-invalid={invalid || !!loi || undefined}
          aria-describedby={gon ? moTa : [phu && `${idO}-phu`, loi && `${idO}-loi`].filter(Boolean).join(' ') || undefined}
          onChange={(e) => setText(e.target.value)} onBlur={() => { chot(); onBlur?.(); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); chot(); } else if (e.key === 'ArrowDown' && e.altKey) { e.preventDefault(); setMo(true); } }} />
        {onGio && <input ref={oGio} className="field tabular-nums" inputMode="numeric" autoComplete="off" value={chuGio} disabled={disabled} placeholder={GIO_HET_NGAY}
          aria-label={ariaLabel ? `${ariaLabel} · ${t('Giờ')}` : t('Giờ')} aria-invalid={!!loiGio || undefined} aria-describedby={loiGio ? `${idO}-loig` : undefined}
          onFocus={(e) => { e.target.select(); if (dsGio) setMoGio(true); }} onClick={dsGio && (() => setMoGio(true))} onChange={(e) => { setChuGio(e.target.value); setMoGio(false); }} onBlur={() => { setMoGio(false); chotGio(); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setMoGio(false); chotGio(); } else if (e.key === 'Escape' && moGio) { e.preventDefault(); e.stopPropagation(); setMoGio(false); } }} />}
        {dsGio && moGio && <DsGio neo={oGio} ds={dsGio} chon={gio ?? null} onChon={chonGio} />}
        {!khongNut && <button ref={nut} type="button" className={onGio ? 'o-ngay-lich' : nutTrong
          ? 'absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center border-0 bg-transparent text-[color:var(--text-dim)] max-sm:w-11'
          : 'btn flex-none min-h-[44px] min-w-[44px] justify-center px-0 sm:min-h-0 sm:min-w-[36px]'}
          aria-label={kieu === 'thang' ? t('Mở lịch tháng') : t('Mở lịch')} aria-haspopup="dialog" aria-expanded={mo} disabled={disabled}
          onClick={() => setMo((v) => !v)}><BieuTuongLich /></button>}
      </span>
      {phu && !gon && <span id={`${idO}-phu`} className="mt-1 block truncate text-[12px] tabular-nums text-slate-400">{phu}</span>}
      {loi && !gon && <span id={`${idO}-loi`} data-loi-o className="mt-1 block text-xs text-late" role="alert">{loi}</span>}
      {loiGio && <span id={`${idO}-loig`} data-loi-o className="mt-1 block text-xs text-late" role="alert">{loiGio}</span>}
      {mo && <LichNho laHan={laHan ?? !!onGio} danhDau={danhDau} kieu={kieu} value={value || null} homNay={homNay} luat={luat} neo={nut}
        onChon={(iso) => { if (iso !== value) onChange(iso); setText(hienONgay(iso, kieu, homNay)); setLoi(null); baoLoi?.(null); if (onGio && !dsGio) return; setMo(false); nut.current?.focus(); }} onDong={() => setMo(false)}
        gio={gio} onGio={dsGio ? undefined : onGio && ((g) => { onGio(g); setMo(false); nut.current?.focus(); })} />}
    </span>
  );
}
ONgay.tuNhan = true;

/** Danh sách giờ ngay dưới ô giờ. Con trỏ ở lại ô (gõ tiếp được), nên chọn bằng `mousedown`. */
function DsGio({ neo, ds, chon, onChon }: { neo: RefObject<HTMLInputElement | null>; ds: readonly string[]; chon: string | null; onChon: (g: string) => void }) {
  const hop = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const h = hop.current, o = h?.querySelector<HTMLElement>('[aria-selected=true]'); if (h && o) h.scrollTop = o.offsetTop - (h.clientHeight - o.offsetHeight) / 2; }, []);
  return <NoiTren neo={neo} cach={4} ref={hop} role="listbox" aria-label={t('Giờ')} className="kl-gio surface-2 rounded-lg border shadow-xl" onMouseDown={(e) => e.preventDefault()}>
    {ds.map((g) => <button key={g} type="button" role="option" tabIndex={-1} aria-selected={g === chon} onMouseDown={() => onChon(g)}>{g}</button>)}</NoiTren>;
}

/** Biểu tượng lịch nét mảnh 14 px (không emoji — luật "dấu nhỏ gọn"). */
function BieuTuongLich() {
  return <svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <rect x="2" y="3" width="12" height="11" rx="2" /><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" /></svg>;
}
