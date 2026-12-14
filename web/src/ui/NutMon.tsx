import { ENTRY_SKILLS, ENTRY_SKILL_LABEL, ENTRY_SKILL_SHORT } from '@shared/domain/index.ts';
import { CHON } from './ui.tsx';

/**
 * MÔN HỌC — 5 nút bật L · R · W1 · W2 · S (P8, mockup V6 `lo-trinh-moi.html` k1, k4, k5). `value` null = đủ môn; tắt hết → [] (nơi gọi báo lỗi tại ô,
 * máy chủ cũng chặn). Một kiểu cho Lộ trình mới, Sửa thông tin, Sửa cả lớp (ô + thanh "Áp cho n em").
 */
export function NutMon({ value, onChange, ariaLabel, nho, disabled, ds }: {
  value: readonly string[] | null; onChange: (v: string[] | null) => void; ariaLabel: string; nho?: boolean; disabled?: boolean;
  /** N155: lộ trình lớp thường — môn của chương trình (khoá + tên ngắn như Progress / Final Test). Không truyền = FT L · R · W1 · W2 · S. */
  ds?: readonly { k: string; nhan: string }[] | null;
}) {
  const mon = ds ?? ENTRY_SKILLS.map((k) => ({ k, nhan: ENTRY_SKILL_SHORT[k], ten: ENTRY_SKILL_LABEL[k] }));
  const khoa = mon.map((m) => m.k);
  const co = new Set(value ?? khoa);
  const bat = (k: string) => {
    const moi = khoa.filter((x) => (x === k ? !co.has(x) : co.has(x)));
    onChange(moi.length === khoa.length ? null : moi);
  };
  return (
    <div role="group" aria-label={ariaLabel} className={`flex flex-wrap ${nho ? 'gap-1' : 'gap-1.5'}`}>
      {mon.map((m) => (
        /* mockup V6 `.bat button[aria-pressed]`: "✓ L" — dấu ✓ trong nút. N224 ⑨ (chủ SP 15/12 đêm): bật = nền + viền nhấn + ✓ (như `NutChon`), tắt = viền đứt, không nền —
           chữ vẫn sáng (mờ = không bấm được), không gạch ngang; nền nhấn gần nền nút thường nên tắt bỏ nền cho khác rõ. */
        <button key={m.k} type="button" aria-pressed={co.has(m.k)} disabled={disabled} title={'ten' in m ? String(m.ten) : m.nhan} onClick={() => bat(m.k)}
          className={`btn ${nho ? 'btn-sm min-w-[40px] px-1.5 sm:min-h-[28px]' : 'min-w-[48px]'} min-h-[44px] justify-center gap-1 tabular-nums ${co.has(m.k) ? CHON : '!bg-transparent border-dashed'}`}>
          {co.has(m.k) && <span aria-hidden className="text-[12px] text-[color:var(--accent-strong)]">✓</span>}{m.nhan}
        </button>
      ))}
    </div>
  );
}
