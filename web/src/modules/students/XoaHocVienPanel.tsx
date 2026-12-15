import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api.ts';
import { hoanTacXoa, lamMoiHocVien } from '../../lib/thungRac.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Khoi, KhungPanel } from '../../ui/KhungPanel.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { dich, t } from '@shared/i18n/index.ts';

/** `GET /students/:id/xoa` (chỉ Quản trị hệ thống) — `server/src/students/xoaHocVien.ts`. */
export type XemXoaHocVien = {
  id: number; ma: string; ten: string; lop: string | null; lopId: number | null; email: string | null; dangHoc: boolean;
  mat: { khoa: string; nhan: string; so: number }[];
  congViecGoLienKet: number;
};

/**
 * ⋮ HỒ SƠ HV › XOÁ HỌC VIÊN (PR-XOA, đặc tả §1) — chỉ Quản trị hệ thống; máy chủ kiểm quyền và kiểm lại mã. Panel nêu em là ai, bảng
 * "Những gì sẽ mất" (hai cột thẳng, số canh phải). Rà 11/11 G5-12: không gõ "XOÁ" (Thùng rác 30 ngày + Hoàn tác đã là đường sửa sai).
 * Xoá xong về hồ sơ lớp của em (không lớp: Học viên & Lớp) + toast Hoàn tác (Q-RL2b → PR-18: khôi phục ở Lưu trữ › Đã xoá).
 */
export function XoaHocVienPanel({ studentId, studentName, lop, onClose }: {
  studentId: number; studentName: string; lop?: string | null; onClose: () => void;
}) {
  const toast = useToast();
  const navigate = useNavigate();
  const xem = useApi<XemXoaHocVien>(`/students/${studentId}/xoa`, [studentId]);
  const [busy, setBusy] = useState(false);
  const d = xem.data;

  const xoa = async () => {
    if (!d) return;
    setBusy(true);
    try {
      const r = await api.post<{ thungRacId?: number }>(`/students/${studentId}/xoa`, {});
      lamMoiHocVien();
      hoanTacXoa(toast, r.thungRacId, t('Đã xoá học viên · {ten}', { ten: d.ten }), lamMoiHocVien);
      onClose();
      navigate(d.lopId ? `/hoc-vien/lop/${d.lopId}` : '/hoc-vien', { replace: true });
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };

  return (
    <KhungPanel tieuDe={t('Xoá học viên')} hocVien={studentName} lop={lop} onDong={onClose}
      chan={{
        chinh: <button type="button" className="btn btn-danger min-h-[44px] sm:min-h-0" disabled={busy || !d} onClick={xoa}>{t('Xoá')}</button>,
      }}>
      {xem.error ? <div className="pt-3"><ErrorState message={xem.error.message} hint={xem.error.hint} status={xem.error.status} onRetry={xem.reload} /></div>
        : !d ? <div className="pt-3"><Skeleton rows={4} /></div> : (
          <>
            <Khoi tieuDe={t('Học viên')}>
              <p className="m-0 text-sm text-slate-200">
                {d.ten} · {d.lop ?? t('Chưa xếp lớp')} · {d.email ?? t('Chưa có email')}
                {d.dangHoc && <span className="text-soon"> · {t('đang học')}</span>}
              </p>
            </Khoi>
            <Khoi tieuDe={t('Những gì sẽ mất')}>
              {d.mat.length === 0 ? (
                <p className="m-0 text-sm text-slate-400">{t('Chưa có dữ liệu nào ngoài hồ sơ.')}</p>
              ) : (
                <table className="w-full text-sm" style={{ tableLayout: 'fixed' }}>
                  <tbody>
                    {d.mat.map((m) => (
                      <tr key={m.khoa} className="border-t first:border-t-0" style={{ borderColor: 'var(--line)' }}>
                        <td className="py-1 pr-3 text-slate-300">{dich(m.nhan)}</td>
                        <td className="w-20 py-1 text-center tabular-nums text-slate-100">{m.so}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {d.congViecGoLienKet > 0 && (
                <p className="m-0 text-xs text-slate-400">{t('{n} công việc giữ lại, bỏ liên kết với HV.', { n: d.congViecGoLienKet })}</p>
              )}
            </Khoi>
            {/* PR-18 (K4-21): bỏ mục "Xác nhận" không có ô nào; chỉ đường một nơi mọi vai vào được (Lưu trữ › Đã xoá — Head không có Quản trị). */}
            <p className="m-0 pt-3 text-xs text-slate-400">{t('Khôi phục được trong 30 ngày ở Lưu trữ › Đã xoá.')}</p>
          </>
        )}
    </KhungPanel>
  );
}
