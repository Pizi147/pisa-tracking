import { useState } from 'react';
import { t } from '@shared/i18n/index.ts';
import { api, invalidate } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';
import { useToast } from '../../ui/Toast.tsx';

/** Dải "chờ Head duyệt bỏ · hết dd/mm · lý do" (N170, N434) — người gửi Rút lại (Hoàn tác ngắn). `nut` null = thẻ này đã có nút Rút ở dải khác. */
export function DaiChoBo({ yc, han, lyDo, xin, nhan, nut = t('Rút lại'), onXong }: { yc: number; han: string | null; lyDo: string | null; xin: number | null; nhan: string; nut?: string | null; onXong?: () => void }) {
  const toast = useToast();
  const toi = useSession().session?.user?.id ?? null;
  const [busy, setBusy] = useState(false);
  const xong = () => { invalidate('/yeu-cau'); invalidate('/my-work'); invalidate('/tuyen'); onXong?.(); };   // + bước Tuyến "Chờ Head duyệt bỏ"
  const rut = async () => {
    setBusy(true);
    try {
      await api.post(`/yeu-cau/${yc}/rut`);
      toast.hoanTac(t('Đã rút đề nghị bỏ'), () => void api.post(`/yeu-cau/${yc}/rut/hoan-tac`).then(xong, (e: any) => toast.push('error', e?.message ?? t('Không lưu được'))),
        { key: `de-nghi-bo:${yc}` });
      xong();
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  return (
    <span className="cho-xoa w-full">
      <span><b>{nhan}</b>{han ? ` · ${t('hết {ngay}', { ngay: `${han.slice(8, 10)}/${han.slice(5, 7)}` })}` : ''}{lyDo ? ` · ${lyDo}` : ''}</span>
      {nut && xin === toi && <span className="phai"><button type="button" className="link-nho min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void rut()}>{busy ? t('Đang lưu…') : nut}</button></span>}
    </span>
  );
}
