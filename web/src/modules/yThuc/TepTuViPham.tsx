import { useApi } from '../../lib/useApi.ts';
import { t } from '@shared/i18n/index.ts';
import type { TepDinhKem } from './kieu.ts';
import { BadgeMo } from '../../ui/Nhan.tsx';

/**
 * TEP-XU-LY (N116 ③, mockup v31 a3c): "Từ vi phạm · n" — tệp của các vi phạm đang tick (`GET /students/:id/y-thuc/tep-vi-pham?ids=`, đọc lại khi đổi tick),
 * dùng chung panel Xử lý một HV + lô (HV đang "Sửa riêng"). Mỗi tệp một chip (tên mở tệp) + ✕ bỏ khỏi lần xử lý; tệp đã bỏ hiện mờ, gạch, ↺ lấy lại (không khoá cứng). Không tệp nào → không vẽ.
 */
export function TepTuViPham({ studentId, ids, bo, onBo, khoa }: { studentId: number; ids: number[]; bo: ReadonlySet<number>; onBo: (v: ReadonlySet<number>) => void; khoa: boolean }) {
  const q = ids.slice().sort((a, b) => a - b).join(',');
  const { data } = useApi<TepDinhKem[]>(q ? `/students/${studentId}/y-thuc/tep-vi-pham?ids=${q}` : null, [studentId, q]);
  const ds = q ? data ?? [] : [];
  if (!ds.length) return null;
  const doi = (id: number) => { const n = new Set(bo); if (n.has(id)) n.delete(id); else n.add(id); onBo(n); };
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-faint">{t('Từ vi phạm')}<BadgeMo so={ds.filter((x) => !bo.has(x.id)).length} /></span>
      {ds.map((x) => {
        const da = bo.has(x.id);
        return (
          <span key={x.id} className={`inline-flex h-[26px] max-w-full items-center gap-1 rounded-md border pl-2 pr-0.5 text-xs font-medium ${da ? 'opacity-60' : ''}`}
            style={{ borderColor: 'var(--line-strong)', background: 'var(--surface-2)' }}>
            <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3 shrink-0 fill-none stroke-current text-dim" strokeWidth={1.5}><path d="M10.5 4.5l-5 5a1.6 1.6 0 0 0 2.3 2.3l5.4-5.4a3 3 0 0 0-4.3-4.3L3.4 7.6a4.3 4.3 0 0 0 6.1 6.1l4-4" /></svg>
            <a href={x.href} target="_blank" rel="noreferrer" className={`min-w-0 truncate text-[color:var(--text)] ${da ? 'line-through' : ''} di-trang`} title={x.displayName}>{x.displayName}</a>
            <button type="button" disabled={khoa} onClick={() => doi(x.id)} aria-label={da ? t('Lấy lại tệp {ten}', { ten: x.displayName }) : t('Bỏ tệp {ten} khỏi lần xử lý', { ten: x.displayName })}
              className="grid h-[22px] w-[22px] place-items-center rounded border-0 bg-transparent text-dim hover:text-[color:var(--text)] max-sm:h-11 max-sm:w-11">{da ? '↺' : '✕'}</button>
          </span>
        );
      })}
    </div>
  );
}
