import { OKck } from '../../ui/ui.tsx';
import { chuTargetKck, tachKck } from '@shared/domain/index.ts';

/** Target + ô tích KCK (§7: chỉ khi em chưa có Target nào) — Chuyển lớp (một em, nhiều em), Quay lại học (N224 ⑦). OV-9: giá trị chữ "6.5" · "6.5 KCK" · "KCK". */
export function OTarget({ value, onChange, ariaLabel, oProps, disabled, coKck = true }: {
  value: string; onChange: (v: string) => void; ariaLabel: string; oProps?: Record<string, unknown>; disabled?: boolean; /** false = người này không đặt được KCK: không có ô tích. */ coKck?: boolean;
}) {
  const { so, kck } = tachKck(value);
  const s = String(so ?? '');
  return (
    <span className="flex items-center gap-3">
      <input className="field w-20 tabular-nums" inputMode="decimal" aria-label={ariaLabel} {...oProps} disabled={disabled}
        value={coKck ? s : value} onChange={(e) => onChange(coKck ? chuTargetKck(e.target.value || null, kck) : e.target.value)} />
      {coKck && <OKck chon={kck} disabled={disabled} onChange={(v) => onChange(chuTargetKck(s || null, v))} />}
    </span>
  );
}
