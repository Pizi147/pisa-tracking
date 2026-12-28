import { useApi } from '../../lib/useApi.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { fmtSize } from '../../ui/TepCho.tsx';
import { chuMotDong, ngayNgan } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { ChipMon } from './BangLan.tsx';
import type { XuLyView } from './kieu.ts';

type Tep = { id: number; kind: 'file' | 'link'; displayName: string; href: string; sizeBytes: number | null };
const LA_ANH = /\.(png|jpe?g|gif|webp)$/i;
const tenMien = (url: string) => { try { return new URL(url).host; } catch { return url; } };

/**
 * #6 (rà 11/11 G3-5): vi phạm + bằng chứng của lần xử lý NGAY trong thẻ (không phải Mở › hồ sơ HV › quay lại). MỘT request khi thẻ mở (`kemTep=1`); danh sách không đọc thêm.
 * 42c: trả các cặp `dt` · `dd` ("3 vi phạm" · "1 bằng chứng") cho ô Căn cứ của `KhungYeuCau`. Ảnh xem ngay; tệp / liên kết mở tab mới.
 */
export function KhoiDuyetYThuc({ measureId }: { measureId: number }) {
  const { data, error, reload } = useApi<XuLyView & { tep: Tep[] }>(`/y-thuc/xu-ly/${measureId}?kemTep=1`, [measureId]);
  if (error) return <><dt /><dd><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></dd></>;
  if (!data) return <><dt /><dd><Skeleton rows={2} /></dd></>;
  return (
    <>
      <dt>{t('{n} vi phạm', { n: data.viPham.length })}</dt>
      <dd><ul className="m-0 grid list-none gap-2 p-0">
        {data.viPham.map((v) => (
          <li key={v.id} className="min-w-0">
            <span className="flex flex-wrap items-baseline gap-x-2">
              <b className="whitespace-nowrap font-semibold tabular-nums">{ngayNgan(v.occurredOn)}</b>
              <span className="inline-flex items-baseline">{(v.skill || !!v.skills?.length) && <ChipMon skill={v.skill} skills={v.skills} />}<span>{v.ten}</span></span>
            </span>
            <span className="block text-[13px] text-dim">
              {[dich(v.categoryLabel), v.reportedByName ?? null, v.moTa ? `“${chuMotDong(v.moTa)}”` : null].filter(Boolean).join(' · ')}
            </span>
          </li>
        ))}
      </ul></dd>
      <dt>{t('{n} bằng chứng', { n: data.tep.length })}</dt>
      <dd>{data.tep.length === 0 ? <span className="text-dim">{t('Không có tệp hoặc liên kết.')}</span> : (
        <ul className="m-0 grid list-none gap-1.5 p-0">
          {data.tep.map((f) => (
            <li key={f.id} className="min-w-0">
              <a className="link break-all font-semibold" href={f.href} target="_blank" rel="noopener noreferrer" aria-label={t('Mở {ten}', { ten: f.displayName })}>{f.displayName}</a>
              <span className="ml-2 text-xs text-dim">{f.kind === 'file' ? (f.sizeBytes != null ? fmtSize(f.sizeBytes) : '') : tenMien(f.href)}</span>
              {f.kind === 'file' && LA_ANH.test(f.displayName) && (
                <img src={f.href} alt={f.displayName} loading="lazy" className="mt-1.5 block max-h-40 max-w-full rounded-md border object-contain" style={{ borderColor: 'var(--line)' }} />
              )}
            </li>
          ))}
        </ul>
      )}</dd>
    </>
  );
}
