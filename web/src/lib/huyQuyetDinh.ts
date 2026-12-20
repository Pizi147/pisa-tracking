import { ApiError, api, invalidate } from './api.ts';
import type { useToast } from '../ui/Toast.tsx';
import { t } from '@shared/i18n/index.ts';

/** N279 ⑦: báo "Đã huỷ quyết định · Hoàn tác" — Hoàn tác trả quyết định cùng việc, chuông sinh theo về như trước khi huỷ (máy chủ 409 khi có người đổi tiếp). */
export function toastDaHuyQd(toast: ReturnType<typeof useToast>, id: number, lamMoi?: () => void) {
  const key = `yc-${id}`;
  toast.hoanTac(t('Đã huỷ quyết định · thẻ về Chờ duyệt'), () => {
    void api.post(`/yeu-cau/${id}/huy-quyet-dinh/hoan-tac`).then(() => {
      for (const d of ['/yeu-cau', '/my-work', '/cases', '/tong-quan', '/students']) invalidate(d);
      toast.push('ok', t('Đã hoàn tác · quyết định giữ như trước'), { key });
      lamMoi?.();
    }, (e) => toast.push('error', e instanceof ApiError ? e.message : t('Mất kết nối, chưa hoàn tác được. Kiểm tra mạng rồi bấm lại.')));
  }, { key });
}
