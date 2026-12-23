import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { api, invalidate } from '../lib/api.ts';
import { useApi } from '../lib/useApi.ts';
import { useSession } from '../lib/session.tsx';
import { lazyHop } from './lazyHop.tsx';
import { useToast } from './Toast.tsx';
import { t } from '@shared/i18n/index.ts';

const HopCatAnh = lazyHop(() => import('./HopCatAnh.tsx').then((m) => m.HopCatAnh));
const TRAN_GOC = 15 * 1024 * 1024;
const KEY = 'anh-dai-dien';

/** N369: đổi / bỏ ảnh của CHÍNH MÌNH (Hồ sơ cá nhân · menu Tài khoản). `hop` = ô chọn tệp + hộp cắt ảnh, đặt một lần ở nơi gọi. */
export function useDoiAnh() {
  const { session } = useSession();
  const toast = useToast();
  const { data } = useApi<Record<string, string>>('/anh-nguoi');
  const o = useRef<HTMLInputElement>(null);
  const [anh, setAnh] = useState<HTMLImageElement | null>(null);
  useEffect(() => (anh ? () => URL.revokeObjectURL(anh.src) : undefined), [anh]);

  const loi = (e: any) => toast.push('error', e?.message ?? t('Không lưu được'), { key: KEY });
  const xong = (chu: string) => {
    invalidate('/anh-nguoi');
    toast.hoanTac(chu, () => void api.post('/me/anh/hoan-tac').then(() => { invalidate('/anh-nguoi'); toast.push('ok', t('Đã hoàn tác'), { key: KEY }); }, loi), { key: KEY });
  };
  /* Mở được mới vào hộp; hỏng thì ảnh đang dùng (và ảnh đang cắt) giữ nguyên. */
  const nhan = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > TRAN_GOC) { toast.push('error', t('Ảnh quá lớn: tối đa 15 MB.'), { key: KEY }); return; }
    const im = new Image();
    im.src = URL.createObjectURL(f);
    try {
      await im.decode();
      if (!im.naturalWidth || !im.naturalHeight) throw new Error();
      setAnh(im);
    } catch { URL.revokeObjectURL(im.src); toast.push('error', t('Không mở được ảnh này.'), { key: KEY }); }
  };
  const chon = () => o.current?.click();
  return {
    coAnh: !!(session?.user && data?.[session.user.id]),
    chon,
    bo: () => void api.del('/me/anh').then(() => xong(t('Đã bỏ ảnh')), loi),
    hop: createPortal(<>
      <input ref={o} type="file" accept="image/*" hidden aria-label={t('Chọn ảnh đại diện')} onChange={(e) => { void nhan(e.target.files?.[0]); e.target.value = ''; }} />
      {anh && <HopCatAnh key={anh.src} anh={anh} onKhac={chon} onDong={() => setAnh(null)}
        onLuu={async (b: Blob) => { await api.putTep('/me/anh', b); setAnh(null); xong(t('Đã đổi ảnh')); }} />}
    </>, document.body),
  };
}
