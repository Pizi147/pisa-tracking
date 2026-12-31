import { useEffect, useState } from 'react';
import { t } from '../../../shared/i18n/index.ts';
import { datHoiXacNhan } from '../lib/api.ts';
import { ConfirmDialog } from './Drawer.tsx';

/** RKC: hộp hỏi chung cho 409 `canXacNhan` (lib/api.ts) — câu máy chủ nêu đúng ảnh hưởng; đồng ý → gửi lại, Đóng → thao tác báo lỗi như cũ. */
export function HopXacNhanChung() {
  const [hoi, setHoi] = useState<{ cau: string; nut?: string; khong?: string; tra: (ok: boolean | 'giu') => void } | null>(null);
  useEffect(() => datHoiXacNhan((cau, nut, khong) => new Promise<boolean | 'giu'>((tra) => setHoi({ cau, nut, khong, tra }))), []);
  const dong = (ok: boolean | 'giu') => { hoi?.tra(ok); setHoi(null); };
  return (
    <ConfirmDialog open={!!hoi} onClose={() => dong(false)} onConfirm={() => dong(true)} title={t('Xác nhận')}
      body={hoi?.cau} confirmLabel={hoi?.nut ?? t('Vẫn làm')} closeLabel={hoi?.khong} onKhong={hoi?.khong ? () => dong('giu') : undefined} z="z-[90]" />
  );
}
