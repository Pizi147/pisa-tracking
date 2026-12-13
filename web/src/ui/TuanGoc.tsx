import { tuanGocBu } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * N204 ① (chủ SP 13/12): tuần của lượt MT — tuần GỐC chữ đậm, tuần làm bù (lịch dời vì vắng / nghỉ) chữ thường màu phụ, không mũi tên.
 * Trùng / chưa có gốc → chỉ tuần đang xếp, như cũ. `hien` = Thứ Hai tuần đang xếp.
 */
export function TuanGoc({ goc, hien, homNay, className = '' }: { goc?: string | null; hien: string; homNay?: string | null; className?: string }) {
  const r = tuanGocBu(goc, hien, homNay);
  if (!r.goc) return <span className={`tabular-nums ${className}`}>{r.hien}</span>;
  return (
    <span className={`whitespace-nowrap tabular-nums ${className}`} title={t('tuần gốc {goc}, bù {hien}', { goc: r.goc, hien: r.hien })}>
      <span className="font-bold">{r.goc}</span><span className="sr-only">,</span> <span className="font-normal text-dim"><span className="sr-only">{t('bù')} </span>{r.hien}</span>
    </span>
  );
}
