import { createContext, useContext, useState } from 'react';
import { INTERVENTION_KIND_LABEL, tenMon } from '@shared/domain/index.ts';
import { fmtBand } from '@shared/domain/display.ts';
import { dich, t } from '@shared/i18n/index.ts';
import type { CaseLuot } from '../yThuc/kieu.ts';

/** E1 (mockup v33 e1): panel việc chính mở Case tại chỗ — view `case-{id}` trong ngăn xếp panel việc (‹ về việc chính). Null = nơi không hỗ trợ (chỉ xem). */
export const MoCaseTaiCho = createContext<((caseId: number) => void) | null>(null);

/* N131 ④: MỘT bộ chữ trạng thái Case / PA. Dấu nhìn kèm chữ: vòng nét đứt = chờ · chấm đặc = đang chạy · ✓ = xong. */
const TT: Record<CaseLuot['trangThai'], { chu: () => string; dau: 'cho' | 'dang' | 'xong' }> = {
  cho_mo_ta: { chu: () => t('Chờ mô tả Case'), dau: 'cho' },
  cho_xac_nhan: { chu: () => t('Chờ xác nhận PA'), dau: 'cho' },
  dang: { chu: () => t('Đang chạy'), dau: 'dang' },
  xong: { chu: () => t('Xong'), dau: 'xong' },
};

/**
 * E1 (mockup v33 e1, thiết kế E · N91 · N95 · N103): khối "Case & phương án" trong panel việc chính SOS — mỗi kỹ năng một dòng: kỹ năng + điểm thiếu · nguyên nhân · PA ·
 * trạng thái. Bấm dòng = bung tại chỗ (điểm / kỳ vọng · mô tả · phương án) + "Mở Case ›" (panel Case, ‹ về việc chính). Một dòng một kiểu mở (không link trong dòng).
 * Dữ liệu đi CÙNG câu việc chính (`chaCuaLuot` `kemCase`) — 0 request thêm.
 */
export function KhoiCasePa({ cases, nhanLuot }: { cases: CaseLuot[]; /** "W4 NOV MT2" — chữ mờ cạnh tiêu đề. */ nhanLuot: string | null }) {
  const moCase = useContext(MoCaseTaiCho);
  const [mo, setMo] = useState<number | null>(null);
  if (!cases.length) return null;
  return (
    <div className="cpa-bo"><section className="cpa" aria-label={t('Case và phương án')}>
      <div className="cpa-dau"><h4>{t('Case & phương án')}</h4><span className="text-dim">{[t('{n} kỹ năng', { n: cases.length }), nhanLuot].filter(Boolean).join(' · ')}</span></div>
      <div className="cpa-cot" aria-hidden><span>{t('Kỹ năng')}</span><span>{t('Nguyên nhân')}</span><span>{t('Phương án')}</span><span>{t('Trạng thái')}</span><span /></div>
      {cases.map((c) => {
        const bung = mo === c.id;
        const thieu = c.band != null && c.kyVong != null && c.band < c.kyVong ? c.kyVong - c.band : null;
        const tt = TT[c.trangThai];
        const pa = c.pa ? dich(INTERVENTION_KIND_LABEL[c.pa as keyof typeof INTERVENTION_KIND_LABEL] ?? c.pa) : null;
        const kn = tenMon(null, c.kyNang);
        return (
          <div key={c.id}>
            <div className={`cp-h ${bung ? 'mo' : ''}`} role="button" tabIndex={0} aria-expanded={bung}
              onClick={() => setMo(bung ? null : c.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMo(bung ? null : c.id); } }}>
              <span className="cp-kn"><b>{kn}</b>{thieu != null && <b className="so chua">−{fmtBand(thieu)}</b>}</span>
              <span className="cp-case">{c.nguyenNhan ? dich(c.nguyenNhan) : <span className="text-faint">{t('chưa mô tả')}</span>}</span>
              <span className="cp-pa">{pa ?? <span className="text-faint">—</span>}</span>
              <span className={`cp-tt tt-${tt.dau}`}>{tt.dau === 'xong'
                ? <svg className="cp-dau xong" viewBox="0 0 14 14" aria-hidden><path d="M2.5 7.5l3 3 6-6.5" /></svg>
                : <i className={`cp-dau tt-${tt.dau}`} aria-hidden />}{tt.chu()}</span>
              <svg className="chev" viewBox="0 0 12 12" aria-hidden><path d="M4.5 2.5L8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
            </div>
            {bung && (
              <div className="cp-ct">
                <div className="cp-kv">
                  <span className="lb">{t('Điểm')}</span><span className="cp-so">{c.band != null ? fmtBand(c.band) : '—'}{c.kyVong != null ? ` / ${t('kỳ vọng')} ${fmtBand(c.kyVong)}` : ''}</span>
                  <span className="lb">{t('Mô tả')}</span><span>{c.moTa ?? <span className="text-faint">{t('chưa mô tả')}</span>}</span>
                  <span className="lb">{t('Phương án')}</span><span>{pa ?? '—'}</span>
                </div>
                {moCase && <button type="button" className="btn btn-sm min-h-[44px] justify-self-start sm:min-h-[32px]" onClick={() => moCase(c.id)}>{t('Mở Case {kn} ›', { kn })}</button>}
              </div>
            )}
          </div>
        );
      })}
    </section></div>
  );
}
