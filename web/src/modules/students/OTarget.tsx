import { OKck } from '../../ui/ui.tsx';
import { chuTargetKck, tachKck } from '@shared/domain/index.ts';

/** Target + ô tích KCK (§7: chỉ khi em chưa có Target nào) — Chuyển lớp (một em, nhiều em), Quay lại học (N224 ⑦). OV-9: giá trị chữ "6.5" · "6.5 KCK" · "KCK". */
export function OTarget({ value, onChange, ariaLabel, oProps, disabled }: {
  value: string; onChange: (v: string) => void; ariaLabel: string; oProps?: Record<string, unknown>; disabled?: boolean;
}) {
  const { so, kck } = tachKck(value);
  const s = String(so ?? '');
  return (
    <span className="flex items-center gap-3">
      <input className="field w-20 tabular-nums" inputMode="decimal" aria-label={ariaLabel} {...oProps} disabled={disabled}
        value={s} onChange={(e) => onChange(chuTargetKck(e.target.value || null, kck))} />
      <OKck chon={kck} disabled={disabled} onChange={(v) => onChange(chuTargetKck(s || null, v))} />
    </span>
  );
}
