import { useContext } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { bacDu } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { BaoDoiViec } from '../congViec/KhoiGiaoViec.tsx';
import { lamMoiYThuc } from './kieu.ts';

/**
 * N298 · N269 ⑧ (K5): KHÔI PHỤC một lần xử lý đã thu hồi — một đường cho panel lần xử lý và dòng Lịch sử ở hồ sơ HV / hồ sơ lớp.
 * Lưu xong mới báo, có Hoàn tác; lỗi = một toast, trả false.
 */
export function useKhoiPhucLan(onDone?: () => void): (lan: { id: number; studentId: number; nhan: string }) => Promise<boolean> {
  const toast = useToast();
  const baoDoi = useContext(BaoDoiViec);
  return async ({ id, studentId, nhan }) => {
    const taiLai = () => { lamMoiYThuc(); invalidate('/yeu-cau'); onDone?.(); baoDoi?.({ loai: 'xu_ly', id: studentId, han: null, taiLai: true }); };
    try { await api.post(`/discipline-measures/${id}/khoi-phuc`); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); return false; }
    taiLai();
    toast.hoanTac(t('Đã khôi phục {nhan}', { nhan: bacDu(dich(nhan)) }), async () => {
      try { await api.post(`/discipline-measures/${id}/khoi-phuc/hoan-tac`); taiLai(); toast.push('ok', t('Đã hoàn tác')); }
      catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.')); }
    }, { key: `khoi-phuc-${id}` });
    return true;
  };
}

/** Đợt 40b: KHÔI PHỤC một vi phạm máy đã rút (về Chờ xử lý), có Hoàn tác 15 phút. `xong` chạy sau khi lưu và sau khi hoàn tác. */
export function useKhoiPhucRut(xong: () => void): (x: { id: number; ten: string }) => Promise<void> {
  const toast = useToast();
  return async ({ id, ten }) => {
    const taiLai = () => { lamMoiYThuc(); xong(); };
    try { await api.post(`/violations/${id}/khoi-phuc`); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); return; }
    taiLai();
    toast.hoanTac(t('Đã khôi phục {nhan}', { nhan: dich(ten) }), async () => {
      try { await api.post(`/violations/${id}/khoi-phuc/hoan-tac`); taiLai(); toast.push('ok', t('Đã hoàn tác')); }
      catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.')); }
    }, { key: `khoi-phuc-vp-${id}` });
  };
}
