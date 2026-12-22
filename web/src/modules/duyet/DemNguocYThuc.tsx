import { ngayNgan } from '@shared/domain/index.ts';
import { DauHan } from '../../ui/Nhan.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * TINH-HINH (mockup v20 E, chủ SP 12/11): thẻ Xử lý Ý thức khác mặc định (LG-10, 15/11: cả thẻ Thu hồi) — Head có số ngày theo Hạn mặc định, hết hạn TỰ CHỐT theo GVCN. Hạn + mỗi ngày một vạch
 * (vạch đã qua tô) + "hết hạn: giữ quyết định GVCN"; ≤ 1 ngày: chữ vàng "Còn n ngày" (V22: chỉ màu, chữ nói hạn).
 * CHO-DUYET-TAI-CHO (v24 H1): vẽ trong phần mở của dòng (dòng chỉ còn ngày tô màu chữ).
 */
/** `loi`: đã quá hạn mà chưa giữ được quyết định GVCN (WL thiếu thư) — câu lý do thay lời hứa. */
export function DemNguocYThuc({ han, soNgay, loi }: { han: string; /** Số ngày của hạn, tính cả ngày gửi. */ soNgay: number; loi?: string | null }) {
  const { homNay } = useNgayNghiepVu();
  const con = Math.max(0, Math.round((Date.parse(`${han.slice(0, 10)}T00:00:00Z`) - Date.parse(`${homNay}T00:00:00Z`)) / 86_400_000));
  const gap = con <= 1, vach = Math.max(soNgay, con + 1);
  return (
    <span className="grid w-48 max-w-full gap-1" title={loi ? undefined : t('Hết hạn: tự chốt theo GVCN')}>
      {/* N292 ② + N308: "Hạn {ngày}", vàng khi ≤ 1 ngày — không "Còn n ngày", không biểu tượng. */}
      <span className={`text-[13px] font-bold tabular-nums ${gap ? 'text-soon' : 'text-[color:var(--text)]'}`}>{gap && <DauHan muc="sap" />}{t('Hạn {ngay}', { ngay: ngayNgan(han.slice(0, 10)) })}</span>
      <span aria-hidden className="flex gap-[3px]">{Array.from({ length: vach }, (_, i) => <i key={i} className={`h-[4px] flex-1 rounded-sm ${i < vach - con ? (gap ? 'bg-soon' : 'bg-[color:var(--accent)]') : 'bg-[color:var(--line-strong)]'}`} />)}</span>
      <span className="text-xs leading-tight text-dim">{loi ?? t('Hết hạn: giữ quyết định GVCN')}</span>
    </span>
  );
}
