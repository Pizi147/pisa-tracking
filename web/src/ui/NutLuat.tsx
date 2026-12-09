import { useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { t } from '@shared/i18n/index.ts';
import { useBamNgoai } from './useBamNgoai.ts';
import { NoiTren } from './NoiTren.tsx';
import { TrongKhung } from './khungPanelChung.ts';

/**
 * ⓘ LUẬT — hộp nổi nhỏ neo dưới nút, thay cho một khối chữ giải thích dưới bảng (G-5).
 * Rc1 dựng đầu tiên cho lưới chấm (trang lưới cũ, nay là Lịch Test tuần); tách ra đây để Kế hoạch Test dùng lại.
 * D-1 (ra-luong 30/11, mockup v30 XM-12): mở khi RÊ CHUỘT, FOCUS hoặc CHẠM/BẤM (bấm = ghim, bấm lại / Esc / bấm ngoài thì đóng); rời chuột / blur thì đóng nếu chưa ghim.
 */
export function NutLuat({ children, label = t('Luật'), phai = false, hoi = false }: {
  children: ReactNode; label?: string;
  /** L15 (chủ SP 07/12, mockup v35 a5): trợ giúp đầu trang — nút "?" cạnh tiêu đề trang thay ⓘ. */
  hoi?: boolean;
  /** UX-2 (6): neo mép phải (nút ở cột số căn phải của bảng) — hộp mở sang trái, không tràn khỏi bảng. */
  phai?: boolean;
}) {
  /* L15 (chủ SP 07/12): KHÔNG ⓘ trong panel — trợ giúp ở "?" đầu trang / "?" Hướng dẫn. Nút "?" (`hoi`) vẫn vẽ. */
  const trongPanel = useContext(TrongKhung);
  const [mo, setMo] = useState(false);
  const [ghim, setGhim] = useState(false);
  const hen = useRef<number>(0);
  const traFocus = useRef(false); // Esc trả focus về nút: đừng coi là "focus để mở"
  const hop = useRef<HTMLSpanElement>(null);
  const nut = useRef<HTMLButtonElement>(null);
  const noi = useRef<HTMLDivElement>(null);
  const dong = () => { setMo(false); setGhim(false); };
  useBamNgoai(mo, dong, hop, noi);
  useEffect(() => () => window.clearTimeout(hen.current), []);
  /* Rê: mở ngay; rời thì chờ ~150 ms để chuột kịp sang hộp (hộp vẽ ở portal, không nằm trong span). */
  const vao = () => { window.clearTimeout(hen.current); if (traFocus.current) { traFocus.current = false; return; } setMo(true); };
  const ra = () => { window.clearTimeout(hen.current); hen.current = window.setTimeout(() => { if (!ghim) setMo(false); }, 150); };
  useEffect(() => {
    if (!mo) return;
    /* Esc chỉ đóng hộp ⓘ (lớp trên cùng), không lan sang panel / hộp chứa nó; focus về nút ⓘ. */
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dong(); if (document.activeElement !== nut.current) { traFocus.current = true; nut.current?.focus(); } } };
    document.addEventListener('keydown', esc, true);
    return () => document.removeEventListener('keydown', esc, true);
  }, [mo]);
  if (trongPanel && !hoi) return null;
  return (
    <span ref={hop} className="relative inline-flex" onMouseEnter={vao} onMouseLeave={ra}>
      <button ref={nut} type="button" className={hoi
        ? 'grid h-11 w-11 place-items-center rounded-md border-0 bg-transparent text-[16px] font-semibold leading-none text-dim hover:bg-[color:var(--surface-2)] hover:text-[color:var(--text)] sm:h-7 sm:w-7'
        : '-m-[15px] p-[15px] text-slate-500 hover:text-slate-200 text-sm font-normal leading-none sm:m-0 sm:p-0'}
        aria-label={label} aria-expanded={mo} onFocus={vao} onBlur={ra}
        onClick={() => { const g = !ghim; setGhim(g); setMo(g); }}>{hoi ? '?' : 'ⓘ'}</button>
      {/* SUA-2211-A: hộp vẽ ra lớp trên cùng (`NoiTren`) — bảng cuộn / thân panel / mép màn không cắt. */}
      {mo && (
        <NoiTren ref={noi} onMouseEnter={vao} onMouseLeave={ra} neo={nut} canh={phai ? 'phai' : 'trai'} cach={8} role="dialog" aria-label={label}
          className={`${hoi ? 'w-max max-w-[22rem]' : 'w-[22rem]'} surface-2 rounded-lg border shadow-xl p-3 space-y-2 text-left text-xs font-normal normal-case tracking-normal whitespace-normal text-slate-300 leading-relaxed`}
          style={{ borderColor: 'var(--line-strong)' }}>
          {children}
        </NoiTren>
      )}
    </span>
  );
}
