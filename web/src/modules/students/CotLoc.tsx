import { useState, type ReactNode } from 'react';
import type { NhomTich } from '@shared/domain/index.ts';
import { useSession } from '../../lib/session.tsx';
import { t } from '@shared/i18n/index.ts';

const HINH = <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="12" height="10" rx="1.5" /><path d="M6.2 3v10" /></svg>;
const khoa = (uid: number | null | undefined) => `pisa.hvl-thu-loc:${uid ?? 0}`;
const docThu = (uid: number | null | undefined) => { try { return localStorage.getItem(khoa(uid)) === '1'; } catch { return false; } };

/**
 * CỘT Ô TÍCH của Danh sách Học Viên (Đợt 40c-1, N493; khung v75 màn 1) — Tất cả, Đang SOS, Lịch thi cùng một cột. Luật lọc và số cạnh ô ở `shared/domain/locDanhSach.ts`.
 * Ô 0 HV ẩn, trừ khi đang tích hoặc thuộc nhóm `luonHien`. Thu thành dải hẹp, nhớ theo người trên máy này; `.hvl-hai` (nơi đặt cột) tự co theo.
 */
export function CotLoc<H>({ nhom, tich, dem, cho = {}, luonHien, soHv, soLoc, dangLoc, onTich, onBoLoc, duoi }: {
  nhom: readonly NhomTich<H>[]; tich: ReadonlySet<string>; dem: ReadonlyMap<string, number>;
  /** Ô chưa đếm được: '…' đang tải, '!' lỗi. */ cho?: Record<string, string>;
  luonHien?: string;
  /** HV còn lại sau mọi bộ lọc · số ô đang lọc · có đang lọc (kể cả tìm, lớp). */ soHv: number; soLoc: number; dangLoc: boolean;
  onTich: (k: string) => void; onBoLoc: () => void; duoi?: ReactNode;
}) {
  const uid = useSession().session?.user?.id;
  const [thu, setThu] = useState(() => docThu(uid));
  const doiThu = () => { setThu(!thu); try { localStorage.setItem(khoa(uid), thu ? '0' : '1'); } catch { /* không nhớ được thì thôi */ } };
  if (thu) return (
    <aside className="card hvl-cot hvl-cot-thu" aria-label={t('Lọc')}>
      <button type="button" className="hvl-thu-dai" aria-expanded={false} aria-label={soLoc ? t('Mở cột lọc, đang lọc {n} ô', { n: soLoc }) : t('Mở cột lọc')} onClick={doiThu}>
        {HINH}<span>{t('Lọc')}{soLoc > 0 && ` · ${soLoc}`}</span>
      </button>
    </aside>
  );
  return (
    <aside className="card hvl-cot" aria-label={t('Lọc')}>
      <header>
        <span role="status">{dangLoc ? <><b>{t('{n} HV', { n: soHv })}</b><button type="button" className="link hvl-bo-loc" onClick={onBoLoc}>{t('Bỏ lọc')}</button></> : <b>{t('Lọc')}</b>}</span>
        <button type="button" className="hvl-thu" aria-expanded aria-label={t('Thu cột lọc')} title={t('Thu gọn')} onClick={doiThu}>{HINH}</button>
      </header>
      {nhom.map((n) => {
        const muc = n.muc.filter((m) => cho[m.k] || dem.get(m.k) || tich.has(m.k) || n.k === luonHien);
        return muc.length > 0 && (
          <fieldset key={n.k}>
            <legend>{n.nhan}</legend>
            {muc.map((m) => (
              <label key={m.k} className="hvl-tich" title={m.goiY}><input type="checkbox" checked={tich.has(m.k)} onChange={() => onTich(m.k)} /><span>{m.nhan}</span><b>{cho[m.k] ?? dem.get(m.k) ?? 0}</b></label>
            ))}
          </fieldset>
        );
      })}
      {duoi}
    </aside>
  );
}
