import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ApiError, api } from '../../../lib/api.ts';
import { useApi } from '../../../lib/useApi.ts';
import { LoiTaiNho } from '../../../ui/ui.tsx';
import { t } from '@shared/i18n/index.ts';
import { useVuaLuu } from '../TienDoTrenLop.tsx';

type Dong = { studentId: number; nhanXet: string | null; luc: string | null };

/**
 * NHẬN XÉT CUỐI của khoá thường đã xong (mockup v57 `chuY`, đứng chỗ Cần chú ý khi không còn việc): cùng ô Nhận xét ở trang Cuối khoá của lớp.
 * Fast Track không có nhận xét này. Người ngoài phạm vi lớp cũ (máy chủ 403): không vẽ.
 */
export function NhanXetCuoi({ studentId, classId }: { studentId: number; classId: number }) {
  const duong = `/classes/${classId}/danh-gia-dau-ra`;
  const { data, error, reload } = useApi<{ coTheGhi: boolean; rows: Dong[] }>(duong, [classId]);
  const { xong, bao } = useVuaLuu(duong);
  const [chu, setChu] = useState<string | null>(null);   // null = đang đọc
  const [luc, setLuc] = useState<string | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const o = useRef<HTMLTextAreaElement>(null), dang = useRef(false);
  const dangSua = chu !== null;
  useEffect(() => { if (dangSua) o.current?.focus(); }, [dangSua]);
  if (error?.status === 403 || (!data && !error)) return null;
  const d = data?.rows.find((r) => r.studentId === studentId) ?? null;
  const cu = d?.nhanXet ?? '', daSua = dangSua && chu.trim() !== cu;
  const dong = () => { setChu(null); setLoi(null); };
  const luu = async () => {
    if (dang.current) return;
    if (!daSua) { dong(); return; }
    dang.current = true; setBusy(true); setLoi(null);
    try {
      const r = await api.put<{ luc: string }>(`${duong}/${studentId}`, { nhanXet: chu!.trim() || null, luc });
      xong({ id: null, chu: t('Đã lưu'), hoanTac: () => api.put(`${duong}/${studentId}`, { nhanXet: cu || null, luc: r.luc }) });
      setChu(null);
    } catch (e: any) {
      /* 409: người khác vừa sửa. Giữ chữ đang gõ, bấm Lưu lần nữa mới ghi đè. */
      if (e instanceof ApiError && e.status === 409) setLuc(e.details?.luc ?? null);
      setLoi(e?.message ?? t('Không lưu được'));
    } finally { dang.current = false; setBusy(false); }
  };
  const phim = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape' && !busy && !daSua) { e.preventDefault(); dong(); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void luu(); }
  };
  return (
    <section className="hs-chu-y hs-nx-cuoi" aria-label={t('Nhận xét cuối')}>
      <h2>{t('Nhận xét cuối')}{data?.coTheGhi && !dangSua && <button type="button" className="hs-nut-chu" onClick={() => { setLuc(d?.luc ?? null); setChu(cu); }}>{cu ? t('Sửa') : t('Viết')}</button>}</h2>
      {error ? <LoiTaiNho chu={error.message} onRetry={reload} className="" /> : dangSua ? (
        <div className="grid gap-2" onKeyDown={phim}>
          <textarea ref={o} className="field w-full" rows={4} maxLength={2000} aria-label={t('Nhận xét cuối')} value={chu} disabled={busy} onChange={(e) => setChu(e.target.value)} />
          {loi && <p className="m-0 text-[13px] text-bad" role="alert">{loi}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn" disabled={busy} onClick={dong}>{daSua ? t('Huỷ thay đổi') : t('Đóng')}</button>
            <button type="button" className="btn btn-primary" aria-busy={busy} onClick={() => void luu()}>{busy ? t('Đang lưu…') : t('Lưu')}</button>
          </div>
        </div>
      ) : <p className={cu ? 'chu' : 'chu mo'}>{cu || t('Chưa có')}</p>}
      {bao}
    </section>
  );
}
