import { useEffect, useId, useRef, useState } from 'react';
import { BAI_CHU_TOI_DA, BAI_TOI_DA, type DongBai as Dong } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { useApi } from '../../lib/useApi.ts';

const TRONG: Dong = { bai: '', kq: '' };

/** Đợt 39b (khung v75 màn 4): "Bài, dạng bài" + "Kết quả", mỗi bài một dòng. `ds` trống vẫn hiện một dòng để gõ; dòng trống không lưu (`chuanHoaBai`). */
export function DongBai({ ds, dat, caseId, khoa }: { ds: Dong[]; dat: (x: Dong[]) => void; caseId: number; khoa?: boolean }) {
  const id = useId();
  const khung = useRef<HTMLDivElement>(null);
  const [goiY, setGoiY] = useState(false);
  const [vuaThem, setVuaThem] = useState(false);
  const mau = useApi<string[]>(goiY ? `/cases/${caseId}/goi-y-bai` : null).data ?? [];   // chỉ gọi khi bấm vào ô "Bài" lần đầu
  const dong = ds.length ? ds : [TRONG];
  const sua = (i: number, p: Partial<Dong>) => dat(dong.map((x, j) => (j === i ? { ...x, ...p } : x)));
  useEffect(() => {
    if (!vuaThem) return;
    khung.current?.querySelector<HTMLInputElement>('[data-bai]:last-of-type input')?.focus();
    setVuaThem(false);
  }, [vuaThem]);
  return (
    <div ref={khung} className="flex flex-col items-start gap-2">
      <datalist id={id}>{mau.map((x) => <option key={x} value={x} />)}</datalist>
      {dong.map((x, i) => (
        <div key={i} data-bai className="grid w-full grid-cols-[minmax(0,3fr)_minmax(0,2fr)_32px] gap-2">
          <input className="field w-full" list={id} maxLength={BAI_CHU_TOI_DA} autoComplete="off" readOnly={khoa} value={x.bai} placeholder={t('Bài, dạng bài')} aria-label={t('Bài, dạng bài {n}', { n: i + 1 })}
            onFocus={() => setGoiY(true)} onChange={(e) => sua(i, { bai: e.target.value })} />
          <input className="field w-full" maxLength={BAI_CHU_TOI_DA} autoComplete="off" readOnly={khoa} value={x.kq} placeholder={t('Kết quả')} aria-label={t('Kết quả {n}', { n: i + 1 })}
            onChange={(e) => sua(i, { kq: e.target.value })} />
          {dong.length > 1 && <button type="button" className="rounded-md text-dim hover:bg-[color:var(--accent-soft)] hover:text-[color:var(--text)]" disabled={khoa} aria-label={t('Bỏ dòng {n}', { n: i + 1 })}
            onClick={() => dat(dong.filter((_, j) => j !== i))}>✕</button>}
        </div>
      ))}
      {dong.length < BAI_TOI_DA && <button type="button" className="link-nho min-h-[44px] sm:min-h-0" disabled={khoa} onClick={() => { dat([...dong, TRONG]); setVuaThem(true); }}>{t('+ Thêm dòng')}</button>}
    </div>
  );
}
