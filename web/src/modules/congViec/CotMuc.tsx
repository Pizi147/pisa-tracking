import { Fragment, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cotSau, type MauMuc, type TrangThaiCot } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/** Một mục của cột: `so` = số việc (null = chưa biết / không đếm); `mau` = màu của số (N349: đỏ có quá hạn, vàng có việc hạn trong 3 ngày); `mo` = đang tìm mà không khớp (N142 b4); `den` = đổi trang, hiện "›". */
export type MucCot = { key: string; nhan: string; so: number | null; mau?: MauMuc; mo?: boolean; den?: string };

/* Hình từng mục (mockup v54 `.ray`) — nét 16 px. */
const but = <path d="M2.8 13.2l.7-3.1 7.3-7.3 2.4 2.4-7.3 7.3zM9.2 4.4l2.4 2.4" />;
const the = <><rect x="1.8" y="3" width="12.4" height="10" rx="1.3" /><circle cx="5.7" cy="6.9" r="1.3" /><path d="M3.7 10.7c.3-1 1-1.4 2-1.4s1.7.4 2 1.4M10 6.6h2M10 9.4h2" /></>;
const lich = <><rect x="2.3" y="3.3" width="11.4" height="10.4" rx="1.2" /><path d="M2.3 6.7h11.4M5.4 1.8v2.7M10.6 1.8v2.7" /></>;
const HINH: Record<string, ReactNode> = {
  cot: <><rect x="2" y="3" width="12" height="10" rx="1.5" /><path d="M6.2 3v10" /></>,
  'tat-ca': <><path d="M5.7 4h7.8M5.7 8h7.8M5.7 12h7.8" /><path d="M2.7 4h.01M2.7 8h.01M2.7 12h.01" strokeWidth={2} /></>,
  khan: <path d="M9.2 1.4 3.6 9.1h4l-.9 5.5 5.8-8h-4z" fill="currentColor" stroke="none" />,
  diem: but,
  'case-hoc-thuat': <path d="M2 12V4.6a1 1 0 0 1 1-1h3.3l1.5 1.8H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z" />,
  'y-thuc': <><circle cx="6" cy="5.3" r="2.4" /><path d="M1.7 13c.3-2.4 2-3.7 4.3-3.7s4 1.3 4.3 3.7M10.7 3.1a2.3 2.3 0 0 1 0 4.3M12.1 9.7c1.2.5 2 1.7 2.2 3.3" /></>,
  'ho-so': the,
  'bao-cao-ph': <path d="M4 1.9h5l3.2 3.2v9H4zM9 1.9v3.2h3.2M6.2 8.5h3.7M6.2 11.2h3.7" />,
  'lich-thi': lich,
  'van-hanh': <><circle cx="10.2" cy="5" r="1.8" /><circle cx="5.8" cy="11" r="1.8" /><path d="M2.5 5h5.9M12 5h1.5M2.5 11H4M7.6 11h5.9" /></>,
  'theo-doi': <><path d="M1.5 8S4 3.9 8 3.9 14.5 8 14.5 8 12 12.1 8 12.1 1.5 8 1.5 8z" /><circle cx="8" cy="8" r="1.9" /></>,
  duyet: <><circle cx="8" cy="8" r="6" /><path d="M5.4 8.2l1.8 1.8 3.4-3.7" /></>,
  'viec-lap': <path d="M3 7a5 5 0 0 1 8.6-3.4L13 5M13 2v3h-3M13 9a5 5 0 0 1-8.6 3.4L3 11M3 14v-3h3" />,
  'yeu-cau': <path d="M13.8 2.2 7 9M13.8 2.2 9.5 13.8 7 9 2.2 6.5z" />,
  'luu-tru': <><rect x="2" y="3" width="12" height="3.2" rx=".7" /><path d="M3 6.2V13h10V6.2M6.5 9h3" /></>,
};
const Hinh = ({ k }: { k: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden width="16" height="16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round">{HINH[k] ?? the}</svg>
);

/** N338: cột thu gọn chưa — không mở việc thì theo lựa chọn đã nhớ của người này; vừa mở việc thì tự thu gọn (luật ở `cotSau`). */
export function useThuCot(uid: number | null, dangMo: boolean): [boolean, () => void] {
  const khoa = uid != null ? `pisa.cv.cot.u${uid}` : null;
  const nho = () => { try { return !!khoa && localStorage.getItem(khoa) === '1'; } catch { return false; } };
  const [c, setC] = useState<TrangThaiCot & { mo: boolean; khoa: string | null }>(() => ({ thu: dangMo || nho(), tay: false, mo: dangMo, khoa }));
  let nay = c;
  if (c.mo !== dangMo || c.khoa !== khoa) { nay = { ...cotSau(c, dangMo ? 'mo' : 'dong', nho()), mo: dangMo, khoa }; setC(nay); }   // đổi ngay lúc vẽ: không nháy cột rộng
  const bam = () => {
    const sau = { ...cotSau(nay, 'bam', nho()), mo: dangMo, khoa };
    if (!dangMo) try { if (khoa) localStorage.setItem(khoa, sau.thu ? '1' : '0'); } catch { /* không lưu được: lần sau mở rộng */ }
    setC(sau);
  };
  return [nay.thu, bam];
}

/** CỘT MỤC Công việc (N337, N338, mockup v54): mỗi cụm cách nhau một vạch; thu gọn còn hình + số, tên hiện khi rê chuột hoặc Tab tới. */
export function CotMuc({ nhom, chon, thu, onThu, onChon }: { nhom: readonly (readonly MucCot[])[]; chon: string; thu: boolean; onThu: () => void; onChon: (key: string) => void }) {
  return (
    <nav className="cv-cot-muc" aria-label={t('Mục công việc')}>
      <div className="cv-muc-ds">
        <button type="button" className="cv-m cv-m-thu" aria-expanded={!thu} onClick={onThu}><Hinh k="cot" /><span className="cv-m-ten">{thu ? t('Mở rộng') : t('Thu gọn')}</span></button>
        {nhom.filter((c) => c.length).map((cum, i) => (
          <Fragment key={cum[0].key}>
            {i > 0 && <hr />}
            {cum.map((x) => {
              const ten = <><Hinh k={x.key} /><span className="cv-m-ten">{x.nhan}{x.den && <span aria-hidden> ›</span>}</span></>;
              if (x.den) return <Link key={x.key} to={x.den} className="cv-m" data-hd={`cv-nhom-${x.key}`} aria-label={x.nhan}>{ten}</Link>;
              return (
                <button key={x.key} type="button" className={`cv-m ${x.mo && x.key !== chon ? 'cv-m-mo' : ''}`} aria-current={x.key === chon || undefined} data-hd={`cv-nhom-${x.key}`} onClick={() => onChon(x.key)}
                  aria-label={x.so ? `${x.nhan} · ${x.key === 'duyet' || x.key === 'yeu-cau' ? t('{n} yêu cầu', { n: x.so }) : t('{n} việc', { n: x.so })}${x.mau ? ` · ${x.key === 'yeu-cau' ? t('có yêu cầu bị từ chối') : x.mau === 'do' ? t('có việc quá hạn') : t('có việc gần hạn')}` : ''}` : x.nhan}>
                  {ten}{!!x.so && <span aria-hidden className={`cv-m-so ${x.mau ?? ''}`} data-dai={x.so > 999 || undefined}>{thu && x.so > 99 ? '99+' : x.so}</span>}
                </button>
              );
            })}
          </Fragment>
        ))}
      </div>
    </nav>
  );
}
