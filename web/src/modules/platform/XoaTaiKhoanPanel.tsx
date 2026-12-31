import { api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { HopChuyenNguoi, cauLuu } from './HopChuyenNguoi.tsx';
import type { DaLuu } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** E-5 (N69): câu báo số việc máy đã tự chuyển khi xoá tài khoản / gỡ hết vai — null khi không chuyển gì. */
export function nhanDaChuyen(c: { soCase: number; soPa: number; soTinHieu: number; soXuLy: number; soBaoPh?: number } | null | undefined): string | null {
  if (!c) return null;
  const ds = [c.soCase && t('{n} Case', { n: c.soCase }), c.soPa && t('{n} PA', { n: c.soPa }), c.soTinHieu && t('{n} Case chờ xác nhận nguyên nhân', { n: c.soTinHieu }), c.soXuLy && t('{n} lần xử lý', { n: c.soXuLy }), c.soBaoPh && t('{n} việc Trao đổi với PH', { n: c.soBaoPh })].filter(Boolean);
  return ds.length ? `${t('Đã chuyển')} ${ds.join(' · ')}` : null;
}

/**
 * QUẢN TRỊ HỆ THỐNG › TÀI KHOẢN › ⋯ › XOÁ TÀI KHOẢN (PR-XOA, đặc tả §3). Rà 11/11 G5-10: luôn khoá và ẩn (xoá mềm), khôi phục ở Đã xoá + Hoàn tác
 * ngay sau xoá. Bị chặn (tự xoá, QT cuối) thì nói lý do và tắt nút. Đợt 77e: chọn luôn ai nhận HV, lớp, việc (`HopChuyenNguoi`). Máy chủ kiểm lại tất cả.
 */
export function XoaTaiKhoanPanel({ userId, ten, onClose, onDone }: { userId: number; ten: string; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  return <HopChuyenNguoi userId={userId} cua="xoa" onDong={onClose} luu={async (chia, bao) => {
    const kq = await api.post<{ chuyen?: Parameters<typeof nhanDaChuyen>[0]; dem?: DaLuu }>(`/admin/accounts/${userId}/xoa`, { baoDoi: bao, chia });
    const lamMoi = () => { invalidate('/admin/accounts'); invalidate('/demo/accounts'); };
    lamMoi();
    /* G5-10: Hoàn tác = Khôi phục (Đã xoá) — mật khẩu đặt lại như mọi lần khôi phục. */
    toast.hoanTac([t('Đã xoá tài khoản {ten}', { ten }), cauLuu(kq?.dem), nhanDaChuyen(kq?.chuyen)].filter(Boolean).join(' · '), async () => {
      let canhBao: string[] = [];
      try { canhBao = (await api.post<{ canhBao: string[] }>(`/admin/accounts/${userId}/khoi-phuc`))?.canhBao ?? []; } catch (e: any) { toast.push('error', e.message); return; }
      lamMoi(); toast.push('ok', t('Đã khôi phục tài khoản {ten}', { ten }));
      for (const c of canhBao) toast.push('info', dich(c));   // #1418: chỗ không trả lại được (lớp đã có người khác, email đã dùng…)
    }, { key: `xoa-tk:${userId}` });
    onDone();
  }} />;
}
