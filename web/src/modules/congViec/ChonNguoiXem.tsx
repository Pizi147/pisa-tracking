import { useRef, useState } from 'react';
import { useApi } from '../../lib/useApi.ts';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { boDau } from '@shared/huongDan/kieu.ts';
import { t } from '@shared/i18n/index.ts';

/** N141: một người trong bộ chọn (`GET /my-work/nguoi-chon`). */
export type NguoiChon = { id: number; ten: string; loai: 'gv' | 'tvv' | 'bpxl' | 'quan-ly'; moTa: string; viec: number; quaHan: number };
const NHAN_LOAI: Record<NguoiChon['loai'], string> = { gv: t('GV'), tvv: t('TVV'), bpxl: 'CVXL', 'quan-ly': 'Head' };   // HEAD-2: vai manager tên "Head" (mockup a7 vẽ "Quản lý" trước đổi tên)

/** ✕ thôi xem một người — cạnh nút Chọn người, và cạnh tên trang ở Công việc của Lead (N585). */
export const NutBoXem = ({ lop, nhan, onBo }: { lop: string; nhan: string; onBo: () => void }) => (
  <button type="button" className={`btn-icon grid shrink-0 place-items-center rounded-lg border-0 bg-transparent text-dim hover:text-[color:var(--text)] ${lop}`} aria-label={nhan} onClick={onBo}>
    <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth={1.75} strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
  </button>
);

/**
 * N141 (mockup v34 a1 · a7 · a8 · a12): "Chọn người" cạnh Của tôi · Của GV · Tất cả. MỘT request khi MỞ hộp (giữ trong phiên — `useApi`),
 * gõ tên lọc tại máy. Đang xem một người: nút ghi tên + ✕ (thôi xem). Esc / bấm ngoài: đóng.
 */
export function ChonNguoiXem({ nhan, chon, tenChon, branchId, onChon, san }: {
  nhan: string; chon: number | null; tenChon: string | null; branchId: number | null; onChon: (id: number | null, ten?: string) => void;
  /** Danh sách có sẵn ở trang (Admin) — không gọi máy chủ. */
  san?: NguoiChon[];
}) {
  const neo = useRef<HTMLButtonElement>(null);
  const [mo, setMo] = useState(false);
  const [q, setQ] = useState('');
  const { data: tai, error, reload } = useApi<{ ds: NguoiChon[] }>(mo && !san ? `/my-work/nguoi-chon${branchId ? `?branchId=${branchId}` : ''}` : null, [mo, branchId]);
  const data = san ? { ds: san } : tai;
  const tim = boDau(q).toLowerCase().trim();
  /* Đợt 8 · Việc 1: người đang có việc xếp đầu mỗi nhóm (sort ổn định — giữ thứ tự tên của máy chủ). */
  const ds = (data?.ds ?? []).filter((n) => !tim || boDau(`${n.ten} ${n.moTa}`).toLowerCase().includes(tim)).sort((a, b) => Number(b.viec > 0) - Number(a.viec > 0));
  const nhom = (['gv', 'tvv', 'bpxl', 'quan-ly'] as const).map((k) => ({ k, ds: ds.filter((n) => n.loai === k) })).filter((x) => x.ds.length);
  const dong = () => { setMo(false); setQ(''); };
  return (
    <span className="inline-flex items-center gap-1 max-sm:w-full">
      <button ref={neo} type="button" aria-haspopup="dialog" aria-expanded={mo} onClick={() => setMo((x) => !x)}
        className={`btn h-9 gap-1.5 px-3 text-[14px] max-sm:min-h-[46px] max-sm:flex-1 max-sm:justify-center ${chon ? 'font-bold' : 'font-semibold'}`}
        style={chon ? { borderColor: 'var(--accent)' } : undefined}>
        <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth={1.6} strokeLinecap="round"><circle cx="8" cy="5.5" r="2.75" /><path d="M2.75 14c.6-2.9 2.7-4.4 5.25-4.4s4.65 1.5 5.25 4.4" /></svg>
        <span className="max-w-[220px] truncate">{chon ? tenChon ?? t('Đang xem một người') : nhan}</span>
        <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3 rotate-90 fill-none stroke-current" strokeWidth={1.75}><path d="M6 3.5 10.5 8 6 12.5" /></svg>
      </button>
      {chon && (
        <NutBoXem lop="h-9 w-9 max-sm:h-[46px] max-sm:w-[46px]" nhan={t('Bỏ xem {ten} — về việc của tôi', { ten: tenChon ?? '' })} onBo={() => onChon(null)} />
      )}
      {mo && (
        <HopNeo neo={neo} nhan={nhan} rong={380} onNgoai={dong} lop="grid gap-2 p-2">
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <input autoFocus type="search" className="field h-10 w-full" placeholder={t('Tìm tên')} aria-label={t('Tìm tên')} value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="max-h-[min(420px,60vh)] overflow-y-auto">
            {error ? (
              <p className="m-0 px-2 py-3 text-[13px] text-dim" role="alert">{t('Chưa tải được danh sách.')} <button type="button" className="link border-0 bg-transparent p-0" onClick={reload}>{t('Thử lại')}</button></p>
            ) : !data ? <p className="m-0 px-2 py-3 text-[13px] text-dim">{t('Đang tải…')}</p>
              : !nhom.length ? <p className="m-0 px-2 py-3 text-[13px] text-dim">{q ? t('Không có ai tên “{q}” trong phạm vi của bạn.', { q }) : t('Không có ai trong phạm vi của bạn.')}</p>
                : nhom.map((g) => (
                  <div key={g.k} role="group" aria-label={NHAN_LOAI[g.k]}>
                    <div className="px-2 pb-1 pt-2 text-[12px] font-semibold text-dim">{NHAN_LOAI[g.k]}</div>
                    {g.ds.map((n) => (
                      <button key={n.id} type="button" aria-current={n.id === chon || undefined} onClick={() => { dong(); onChon(n.id, n.ten); }}
                        className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-md border-0 px-2 py-1.5 text-left hover:bg-[color:var(--accent-soft)] max-sm:min-h-[44px] ${n.id === chon ? 'bg-[color:var(--accent-soft)]' : 'bg-transparent'}`}>
                        <span className="grid min-w-0">
                          <span className="truncate text-[14px] font-semibold text-[color:var(--text)]">{n.ten}</span>
                          {n.moTa && <span className="truncate text-[12px] text-dim">{n.moTa}</span>}
                        </span>
                        <span className="whitespace-nowrap text-[13px] text-dim">
                          {n.viec ? <><b className="tabular-nums text-[color:var(--text)]">{n.viec}</b> {t('việc')}</> : t('Hết việc')}
                          {n.quaHan > 0 && <> · <span className="font-semibold text-late"><b className="tabular-nums">{n.quaHan}</b> {t('quá hạn')}</span></>}
                        </span>
                      </button>
                    ))}
                  </div>
                ))}
          </div>
        </HopNeo>
      )}
    </span>
  );
}
