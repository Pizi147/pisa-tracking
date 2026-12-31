import { phimHangTab } from '../../ui/HangTab.tsx';
import { BadgeMo } from '../../ui/Nhan.tsx';
import { t } from '@shared/i18n/index.ts';

/** Hàng nhóm việc của Lưu trữ › Công việc (gạch chân, N181; trang Công việc đã sang cột bên trái — `CotMuc`, N337). `so` = số việc trong lọc; `mo` = không có việc khớp. */
export function NhomLuuTru({ nhom, value, onChange, panelId }: {
  nhom: readonly { key: string; nhan: string; so: number | null; mo?: boolean }[]; value: string; onChange: (k: string) => void; panelId?: string;
}) {
  const vao = nhom.some((x) => x.key === value) ? value : nhom[0]?.key;
  return (
    <div role="tablist" aria-label={t('Nhóm việc')} className="cv-nhom" onKeyDown={phimHangTab}>
      {nhom.map((x) => (
        <button key={x.key} type="button" role="tab" aria-selected={x.key === value} aria-controls={panelId} tabIndex={x.key === vao ? 0 : -1}
          className={`cv-nhom-o ${x.mo && x.key !== value ? 'cv-nhom-o-mo' : ''}`} onClick={() => onChange(x.key)} aria-label={x.so == null ? x.nhan : `${x.nhan} · ${t('{n} việc', { n: x.so })}`}>
          <span className="cv-nhom-chu"><span className="cv-nhom-ten">{x.nhan}</span>{!!x.so && <span aria-hidden className="inline-flex"><BadgeMo so={x.so} /></span>}</span>
        </button>
      ))}
    </div>
  );
}
