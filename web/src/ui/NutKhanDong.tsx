import { createContext, useContext, useLayoutEffect } from 'react';
import { DauKhan, IconKhan } from './BieuTuong.tsx';
import { t } from '@shared/i18n/index.ts';

/**
 * KC-1b (N127 "Khẩn ở MỌI việc"): nút Khẩn cấp của việc THEO LUẬT (chấm, Case, Báo cáo PH…) — Công việc cấp trạng thái + thao tác cho panel đang mở;
 * panel đặt `<NutKhanDong />` ngay sau Hạn trong khối đầu `.kgv` (như `KhoiGiaoViec`). Panel không có khối đầu → đầu panel vẽ nút sau Hạn (KhungPanel — khi không nút nào trong khối, đếm `dung` = 0).
 * Việc giao (N58 / khung / việc tay) KHÔNG dùng — nút ở `KhoiGiaoViec`.
 */
export type KhanDong = { khan: boolean; duoc: boolean; dang: boolean; loi: string | null; doi: () => void; /** +1 khi nút gắn vào khối, −1 khi gỡ. */ dung: (d: 1 | -1) => void };
export const KhanDongCtx = createContext<KhanDong | null>(null);

/**
 * Khối đầu đã có nút Khẩn RIÊNG (việc giao — `KhoiGiaoViec`): báo "đã có nút trong khối" để đầu panel không vẽ nút thứ hai (MỘT nút Khẩn mỗi panel, cạnh Hạn).
 * Gặp ở dòng theo luật mà khối giao tự quản Khẩn (vd Bổ sung hồ sơ — dòng không mang `khungViec`).
 */
export function GiuChoKhanDong() {
  const dung = useContext(KhanDongCtx)?.dung;
  useLayoutEffect(() => { if (!dung) return; dung(1); return () => dung(-1); }, [!!dung]);   // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
/** `dauPanel` = bản vẽ ở đầu panel (không đăng ký "đã dùng"). */
export function NutKhanDong({ dauPanel = false }: { dauPanel?: boolean }) {
  const k = useContext(KhanDongCtx);
  const dung = k?.dung;
  useLayoutEffect(() => { if (!dung || dauPanel) return; dung(1); return () => dung(-1); }, [!!dung, dauPanel]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!k || (!k.duoc && !k.khan)) return null;
  if (!k.duoc) return <span className="nut-khan tinh"><DauKhan chu /></span>;
  return (
    <>
      <button type="button" className="nut-khan" aria-pressed={k.khan} aria-disabled={k.dang || undefined} aria-busy={k.dang || undefined} onClick={() => { if (!k.dang) k.doi(); }}
        title={k.khan ? t('Tắt Khẩn cấp') : t('Bật Khẩn cấp')}><span className={k.khan ? 'text-bad' : 'text-faint'}><IconKhan /></span>{t('Khẩn cấp')}</button>
      {k.loi && <span role="alert" className="text-[13px] font-semibold text-late">{k.loi}</span>}
    </>
  );
}
