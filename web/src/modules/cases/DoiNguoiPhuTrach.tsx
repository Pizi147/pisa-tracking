import { useState } from 'react';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Truong } from '../../ui/KhungPanel.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { useTimNguoi } from '../congViec/KhoiGiaoViec.tsx';
import { t } from '@shared/i18n/index.ts';

/**
 * R1-NO-CU (đặc tả 27/10 mục 4.5, D17): hộp một ô đổi người phụ trách Case — dùng ở dải đầu Ngăn Case và ở dòng việc "Chọn người phụ trách" (Công việc).
 * Chọn được mọi tài khoản còn làm việc (PR-83, N287 ③); `doiChu.ungVien` (N154: GV kỹ năng + GVCN lớp phát sinh Case ∪ lớp đang học) lên đầu; chỉ Head / QT; máy chủ kiểm lại. `ownerCu` = người lúc mở —
 * người khác vừa đổi → 409: câu lỗi dưới ô, nơi gọi tải lại Case, GIỮ người đang chọn.
 */
export function DoiNguoiPhuTrach({ caseId, ownerCu, ungVien, branchId, onXong, onTaiLai, onHuy }: {
  caseId: number; ownerCu: number | null; ungVien: { id: number; ten: string | null }[]; branchId: number | null;
  onXong: () => void; onTaiLai: () => void; onHuy?: () => void;
}) {
  const toast = useToast();
  const tim = useTimNguoi(ungVien, branchId, ownerCu);
  const [chon, setChon] = useState<{ id: number; ten: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const luu = async () => {
    if (chon === null) { setLoi(t('Chọn người phụ trách.')); return; }
    setBusy(true); setLoi(null);
    try {
      await api.post(`/cases/${caseId}/nguoi-phu-trach`, { ownerId: chon.id, ownerCu });
      invalidate('/cases'); invalidate('/my-work'); invalidate('/students');
      const chu = t('Đã đổi người phụ trách: {ten}', { ten: chon.ten });
      const key = `doi-chu-case-${caseId}`;
      /* R2 C12: Hoàn tác = đổi lại người cũ qua cùng đường (so-và-đổi: người khác vừa đổi → 409 nói rõ). Chưa có người cũ → không có gì để trả. */
      if (ownerCu === null) toast.push('ok', chu);
      else toast.hoanTac(chu, async () => {
        try {
          await api.post(`/cases/${caseId}/nguoi-phu-trach`, { ownerId: ownerCu, ownerCu: chon.id });
          invalidate('/cases'); invalidate('/my-work'); invalidate('/students'); onTaiLai();
          toast.push('ok', t('Đã hoàn tác'), { key });
        } catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); }
      }, { key });
      onXong();
    } catch (e: any) {
      setLoi(e?.message ?? t('Không lưu được'));
      if (e instanceof ApiError && e.status === 409) onTaiLai();
    } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-col gap-2">
      <Truong nhan={t('Người phụ trách')} batBuoc loi={loi} as="div">
        <ChonNguoi nhom="giao_vien" choToi={false} choNgoai={false} tuMo ariaLabel={t('Người phụ trách')} tim={tim}
          value={chon ? { kieu: 'tai_khoan', id: chon.id, ten: chon.ten } : null}
          onChange={(v) => { setChon(v?.kieu === 'tai_khoan' ? { id: v.id, ten: v.ten } : null); setLoi(null); }} />
      </Truong>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void luu()}>{busy ? t('Đang lưu…') : t('Lưu · đóng')}</button>
        {onHuy && <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={busy} onClick={onHuy}>{t('Đóng')}</button>}
      </div>
    </div>
  );
}
