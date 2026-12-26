import type { MouseEvent, ReactNode } from 'react';
import { CHIP_TRON } from './Nhan.tsx';
import { t } from '@shared/i18n/index.ts';

/**
 * HÀNG LỚN / HÀNG CON (PR-UX0, N-2 — mockup 17 phương án A). Kiểu dáng nằm ở `index.css` (`.hang-lon`, `.hang-con`,
 * `.khoi-nhom-*`), màu ở token `--hang-*`. Nút mở (T7) ở cột riêng 26 px, có tooltip "Mở" / "Thu gọn" (G-7).
 * `<details>` nhỏ trong panel KHÔNG dùng thứ này — nó không phải hàng.
 */

/**
 * GD-18 (mockup ⑥ `.mui`, ⑤ H4): mũi mở = chevron nét — "›" khi gập, "⌄" khi mở (xoay 90°); thay tam giác ▸ ▾. `currentColor`, `aria-hidden`.
 * `noi` (T7, N506): dáng nút nổi cho hàng tự là nút hoặc `<summary>` (`mo={false}`, CSS xoay theo `details[open]`). `nho` = 22 px, hàng thấp dưới 36 px.
 */
export function MuiChev({ mo, cl = '', noi = false, nho = false }: { mo: boolean; cl?: string; noi?: boolean; nho?: boolean }) {
  return noi ? <span aria-hidden className={`mui-mo ${nho ? 'nho' : ''} ${cl}`} data-mo={mo || undefined}><MuiChev mo={mo} /></span> : (
    <svg aria-hidden viewBox="0 0 16 16" width="16" height="16" className={`shrink-0 fill-none stroke-current transition-transform motion-reduce:transition-none ${mo ? 'rotate-90' : ''} ${cl}`} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3.5 10.5 8 6 12.5" />
    </svg>
  );
}

/** T7 (N506): NÚT mở rộng nổi 26 px (`nho` 22 px), dáng ở `.mui-mo` cuối index.css. aria-expanded, tooltip "Mở" / "Thu gọn"; `doc` = tên đọc riêng thay "Mở {nhan}". */
export function MuiTenMo({ mo, onMo, nhan, doc, nho = false, cl = '', ...them }: { mo: boolean; onMo: () => void; nhan: string; doc?: string; nho?: boolean; cl?: string; 'aria-controls'?: string }) {
  const chu = mo ? t('Thu gọn') : t('Mở');
  return (
    <button type="button" title={chu} aria-label={doc ?? `${chu} ${nhan}`} aria-expanded={mo} data-mo={mo || undefined} {...them}
      onClick={(e) => { e.stopPropagation(); onMo(); }}
      className={`mui-mo ${nho ? 'nho' : ''} ${cl}`}>
      <MuiChev mo={mo} />
    </button>
  );
}

/** Bấm vào chỗ trống trên hàng thì mở/đóng; bấm vào liên kết/nút con thì để yên. */
export function boQuaNutCon(e: MouseEvent<HTMLElement>, lam: () => void) {
  const nut = (e.target as HTMLElement).closest('a,button');
  if (nut && nut !== e.currentTarget) return;
  lam();
}

/** Hàng lớn của bảng: `<tr>`; ô đầu = mũi tên + tiêu đề, `children` là các `<td>` còn lại. */
export function HangNhom({ mo, onMo, nhan, tieuDe, children, className = '', soCotDau = 1, title }: {
  mo: boolean; onMo: () => void; nhan: string; tieuDe: ReactNode; children?: ReactNode; className?: string;
  /** LT-GON: chữ rê chuột cả hàng (thông tin bỏ khỏi dải, vd đợt · kỹ năng · hạn của hàng lớp Lịch Test). */
  title?: string;
  /** Ô đầu trải mấy cột (tiêu đề dài chiếm nhiều cột đầu). */
  soCotDau?: number;
}) {
  return (
    <tr title={title} className={`hang-lon cursor-pointer ${mo ? '' : 'dong'} ${className}`} onClick={(e) => boQuaNutCon(e, onMo)}>
      <td className="px-3" colSpan={soCotDau}>
        <span className="flex min-w-0 items-center gap-2">
          <MuiTenMo mo={mo} onMo={onMo} nhan={nhan} />
          <span className="min-w-0 flex-1">{tieuDe}</span>
        </span>
      </td>
      {children}
    </tr>
  );
}

/** Hàng con của bảng: `<tr>` các `<td>`; ô đầu tự thụt sau cột mũi tên (CSS `.hang-con`). */
export function HangCon({ children, className = '', title }: { children: ReactNode; className?: string; title?: string }) {
  return <tr className={`hang-con ${className}`} title={title}>{children}</tr>;
}

/**
 * Khối nhóm cho DANH SÁCH (không phải bảng): đầu nhóm là hàng lớn, thân chỉ có khi mở.
 * `dem` là số việc (pill `tabular-nums`; `demMau="late"` tô đỏ cam), `phu` là dòng chữ mờ sau đó.
 * `rong` (PR-LT3 D1): khối không có gì — đầu tĩnh, không mũi tên, không mở; vị trí khối không nhảy.
 * `phang`: thân không thụt (bảng trải hết bề ngang khối — Lịch Test).
 */
export function KhoiNhom({ mo, onMo, nhan, tieuDe, dem, demMau, phu, children, id, rong, phang }: {
  mo: boolean; onMo: () => void; nhan: string; tieuDe: ReactNode; dem?: number; demMau?: 'late'; phu?: ReactNode; children?: ReactNode; id: string;
  rong?: boolean; phang?: boolean;
}) {
  const demCls = demMau ? 'bg-late-bg text-late' : 'text-slate-300';
  if (rong) {
    return (
      <section>
        <div className={`khoi-nhom-dau dong rong ${phang ? 'max-sm:min-h-[44px]' : ''}`}>
          <span className="w-[26px] shrink-0" aria-hidden />
          <span className="text-slate-400">{tieuDe}</span>
          {dem !== undefined && <span className={`${CHIP_TRON} tabular-nums text-slate-400`} style={{ background: 'var(--surface-2)' }}>{dem}</span>}
        </div>
      </section>
    );
  }
  return (
    <section>
      <div className={`khoi-nhom-dau ${mo ? '' : 'dong'} ${phang ? 'max-sm:min-h-[44px]' : ''}`} onClick={(e) => boQuaNutCon(e, onMo)}>
        <MuiTenMo mo={mo} onMo={onMo} nhan={nhan} />
        <span className="text-slate-100">{tieuDe}</span>
        {dem !== undefined && <span className={`${CHIP_TRON} tabular-nums ${demCls}`} style={demMau ? undefined : { background: 'var(--surface-2)' }}>{dem}</span>}
        {phu && <span className="text-xs font-normal text-slate-500">{phu}</span>}
      </div>
      {mo && <div id={id} className={phang ? '' : 'khoi-nhom-con'}>{children}</div>}
    </section>
  );
}
