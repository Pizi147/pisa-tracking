import { createContext, useContext, useLayoutEffect, useState } from 'react';
import { api, invalidate } from '../lib/api.ts';
import { useToast } from './Toast.tsx';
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

/**
 * L53 (chủ SP 07/12): Khẩn của việc tiếp của Case khi panel mở NGOÀI Công việc (hồ sơ HV, lớp, chuông…) / trong khung lô — cùng `POST /viec-khan` và Hoàn tác như Công việc.
 * `v` = khoá dòng /my-work của việc (máy chủ `khanViecCase` / dòng con của lô); null → không nút.
 */
export function useKhanViec(v: { khoa: string; nhom: string; khan: boolean; duoc: boolean } | null): KhanDong | null {
  const toast = useToast();
  const [doi, setDoi] = useState<{ khoa: string; khan: boolean } | null>(null);
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<{ khoa: string; chu: string } | null>(null);
  if (!v) return null;
  const khan = doi?.khoa === v.khoa ? doi.khan : v.khan;
  const gui = async (bat: boolean, choHoanTac = true) => {
    setDang(true); setLoi(null);
    try {
      await api.post('/viec-khan', { khoa: v.khoa, nhom: v.nhom, khan: bat, khanCu: !bat });
      setDoi({ khoa: v.khoa, khan: bat });
      invalidate('/my-work');
      if (choHoanTac) toast.hoanTac(bat ? t('Đã bật Khẩn cấp') : t('Đã tắt Khẩn cấp'), () => void gui(!bat, false), { key: `khan:${v.khoa}` });
    } catch (e: any) {
      const chu = e?.message ?? t('Không lưu được');
      if (choHoanTac) setLoi({ khoa: v.khoa, chu }); else toast.push('error', chu);
    } finally { setDang(false); }
  };
  return { khan, duoc: v.duoc, dang, loi: loi?.khoa === v.khoa ? loi.chu : null, doi: () => void gui(!khan), dung: () => {} };
}
