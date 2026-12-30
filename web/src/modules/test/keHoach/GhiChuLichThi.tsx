import { useEffect, useRef, useState } from 'react';
import { api, invalidate } from '../../../lib/api.ts';
import { fmtDateTime } from '../../../lib/format.ts';
import { useChanRoiNhap } from '../../../ui/chanRoiNhap.tsx';
import { DaDoi } from '../../cases/TaiCho.tsx';
import { t } from '@shared/i18n/index.ts';
import type { GhiChuLich } from './kieu.ts';

/** Khoá một ghi chú: em × đợt (`dot` = `khoaDot`), hoặc cả lớp (không `studentId`). */
export type KhoaGhiChu = { classId: number; studentId?: number | null; dot?: string | null };

/** POST /ke-hoach-test/ghi-chu — chữ trống = xoá. CHỈ ghi chú, không dời lịch (C21). */
export async function luuGhiChu(k: KhoaGhiChu, noiDung: string): Promise<GhiChuLich | null> {
  const r = await api.post<{ ghiChu: GhiChuLich | null }>('/ke-hoach-test/ghi-chu', { ...k, noiDung });
  invalidate('/ke-hoach-test');
  return r.ghiChu;
}

export const GHI_CHU_TOI_DA = 500;
/** `Nguyễn Khánh Vy · 12/09/2026 10:20` */
export const chuTacGia = (g: GhiChuLich) => [g.ai, fmtDateTime(g.luc)].filter(Boolean).join(' · ');

/* Khai ngoài component: trang khác đường dẫn mới gỡ ô (lọc, mở lớp đổi `?` thì ô còn). */
const CUNG_TRANG = (a: { pathname: string }, b: { pathname: string }) => a.pathname === b.pathname;

/**
 * Ghi chú SỬA TẠI CHỖ (OV-15c, C21 — mockup 4 khung 1): một dòng (dài thì "…", rê chuột / chạm xem đủ); bấm = ô gõ, rời ô hoặc Enter thì lưu · Esc huỷ.
 * Đang lưu / lỗi hiện ngay dưới ô, chữ đang gõ KHÔNG mất khi lỗi; lưu xong "✓ Đã lưu · Hoàn tác", rời trang lúc chưa lưu thì hỏi (K8-L07). `them` = chữ nút khi chưa có ghi chú (ghi chú lớp); không có thì không vẽ gì.
 */
export function GhiChuTaiCho({ khoa, ghiChu, onDoi, them, nhan, className = '', chiDoc = false }: {
  khoa: KhoaGhiChu; ghiChu: GhiChuLich | null; onDoi: () => void; them?: string; nhan: string; className?: string;
  /** Chủ SP 28/10: GV chỉ xem Kế hoạch Test — đọc ghi chú, không sửa. */
  chiDoc?: boolean;
}) {
  const [sua, setSua] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  /** Chữ trước lần lưu vừa xong, để Hoàn tác. */
  const [cu, setCu] = useState<string | null>(null);
  const o = useRef<HTMLInputElement>(null);
  useChanRoiNhap(sua !== null && sua.trim() !== (ghiChu?.noiDung ?? ''), t('{viec} chưa lưu — chữ đang gõ sẽ mất.', { viec: nhan }), CUNG_TRANG);
  useEffect(() => { if (sua !== null) o.current?.focus(); }, [sua !== null]);   // eslint-disable-line react-hooks/exhaustive-deps

  const luu = async () => {
    if (sua === null || busy) return;
    if (sua.trim() === (ghiChu?.noiDung ?? '')) { setSua(null); return; }
    setBusy(true); setLoi(null);
    try { await luuGhiChu(khoa, sua); setCu(ghiChu?.noiDung ?? ''); setSua(null); onDoi(); } catch (e: any) { setLoi(e.message ?? t('Không lưu được — thử lại.')); } finally { setBusy(false); }
  };

  if (sua !== null) {
    return (
      <div className={className}>
        <input ref={o} className={`field w-full min-h-[44px] py-0.5 text-xs sm:min-h-[28px] ${them ? 'sm:w-80' : ''}`} value={sua} maxLength={GHI_CHU_TOI_DA} disabled={busy} aria-label={nhan}
          onChange={(e) => setSua(e.target.value)} onBlur={() => void luu()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); void luu(); }
            else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setSua(null); setLoi(null); }
          }} />
        <div className="mt-0.5 text-left text-[12px] text-slate-500" role="status">
          {busy ? t('Đang lưu…') : loi && <><span className="text-bad">{loi}</span> · <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={() => void luu()}>{t('Thử lại')}</button></>}
        </div>
      </div>
    );
  }
  if (chiDoc) {
    return ghiChu ? (
      <span title={`${ghiChu.noiDung}
${chuTacGia(ghiChu)}`} className={`block w-full truncate text-left text-[12px] italic text-slate-400 ${className}`}>{ghiChu.noiDung}</span>
    ) : null;
  }
  const mo = (chu: string) => { setCu(null); setSua(chu); };
  const daLuu = cu !== null && <span className="mt-1 block"><DaDoi chu={t('Đã lưu')} hoanTac={() => luuGhiChu(khoa, cu)} onXong={() => { setCu(null); onDoi(); }} /></span>;
  if (!ghiChu) {
    return <>{them && <button type="button" className={`btn btn-sm min-h-[44px] sm:min-h-0 ${className}`} onClick={() => mo('')}>{them}</button>}{daLuu}</>;
  }
  return (<>
    <button type="button" onClick={() => mo(ghiChu.noiDung)} title={`${ghiChu.noiDung}\n${chuTacGia(ghiChu)}`} aria-label={`${nhan}: ${ghiChu.noiDung}`}
      className={`tai-cho block w-full min-h-[24px] max-sm:min-h-[44px] truncate border-0 bg-transparent py-0 pl-0 pr-1 text-left text-[12px] italic text-slate-400 hover:text-slate-200 ${className}`}>
      {ghiChu.noiDung}
    </button>{daLuu}
  </>);
}
