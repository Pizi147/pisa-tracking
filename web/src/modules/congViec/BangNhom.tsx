import { phimHangTab } from '../../ui/HangTab.tsx';
import { t } from '@shared/i18n/index.ts';

/** Một ô của bảng nhóm: `so` = số việc (dòng) trong phạm vi đang nhìn; `do` = có việc quá hạn (số đỏ). `so` null = không đếm (Đang theo dõi tải khi mở). */
export type ONhom = { key: string; nhan: string; so: number | null; do?: boolean; /** N142 (mockup v34 b4): đang tìm và nhóm không khớp — ô mờ. */ mo?: boolean;
  /** A13 (PR-19): số việc Speaking chung quá hạn — vế chữ "· n S chung quá hạn" sau số (không vào số đỏ, T18). */ sChung?: number };

/* Mockup v36 `#i-mat` · `#i-duyet`: biểu tượng chỗ xem (chỉ khung ≥ 1200 px). */
const IC: Record<string, string> = {
  'theo-doi': 'M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8s-2.4 4.5-6.5 4.5S1.5 8 1.5 8z M10 8a2 2 0 1 1-4 0a2 2 0 1 1 4 0',
  duyet: 'M5 2.5h6a2.5 2.5 0 0 1 2.5 2.5v6a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 11V5A2.5 2.5 0 0 1 5 2.5z M5.5 8.2 7.2 10l3.3-3.8',
};

/* Tên có " & ": phần sau "&" dính số — khung hẹp xuống dòng sau "&", số không lẻ dòng (mockup v36 `dauTen` / `duoiTen`). */
const tach = (s: string) => { const i = s.indexOf(' & '); return i < 0 ? ['', s] : [s.slice(0, i + 2) + ' ', s.slice(i + 3)]; };

function OTab({ x, chon, tab, laXem, onChange, pid }: { x: ONhom; chon: boolean; tab: boolean; laXem: boolean; onChange: (k: string) => void; pid?: string }) {
  const [dau, duoi] = tach(x.nhan);
  return (
    <button type="button" role="tab" aria-selected={chon} aria-controls={pid} tabIndex={tab ? 0 : -1} data-hd={`cv-nhom-${x.key}`}
      className={`cv-nhom-o ${laXem ? 'cv-nhom-o-xem' : ''} ${x.mo && !chon ? 'cv-nhom-o-mo' : ''}`} onClick={() => onChange(x.key)}
      aria-label={x.so == null ? x.nhan : `${x.nhan} · ${x.key === 'duyet' ? t('{n} yêu cầu', { n: x.so }) : t('{n} việc', { n: x.so })}${x.do ? ` · ${t('có việc quá hạn')}` : ''}${x.sChung ? ` ${t('· {n} S chung quá hạn', { n: x.sChung })}` : ''}`}>
      <span className="cv-nhom-chu">
        {laXem && IC[x.key] && <svg className="cv-nhom-ic" viewBox="0 0 16 16" aria-hidden><path d={IC[x.key]} /></svg>}
        <span className="cv-nhom-ten">{dau}<span className="cv-nhom-duoi">{duoi}{x.so != null && <span aria-hidden className={`cv-nhom-so ${x.do ? 'do' : x.so === 0 ? 'rong' : ''}`}>{x.so || '–'}</span>}{!!x.sChung && <span aria-hidden className="cv-nhom-s">{t('· {n} S chung quá hạn', { n: x.sChung })}</span>}</span></span>
      </span>
    </button>
  );
}

/**
 * CẶP CHỖ XEM (N181, mockup v36): Đang theo dõi · Chờ duyệt — viên bo tròn, tablist riêng (← → giữa hai chỗ xem). `dau`: bản đặt trên dòng đếm việc
 * của đầu trang (chỉ hiện khi khung < 560 px, `.cv-cot`); bản trong `BangNhom` ẩn ở bề rộng đó — luôn chỉ một bản nhìn thấy.
 */
export function CapXem({ xem, value, onChange, panelId, dau }: { xem: readonly ONhom[]; value: string; onChange: (k: string) => void; panelId?: string; dau?: boolean }) {
  if (!xem.length) return null;
  const vao = xem.some((x) => x.key === value) ? value : xem[0].key;
  return (
    <div role="tablist" aria-label={t('Chỗ xem')} className={dau ? 'cv-xem-dau' : 'cv-nhom-xem'} onKeyDown={phimHangTab}>
      {xem.map((x) => <OTab key={x.key} x={x} chon={x.key === value} tab={x.key === vao} laXem onChange={onChange} pid={panelId} />)}
    </div>
  );
}

/**
 * BẢNG NHÓM Công việc (N181 — mockup v36 `khung-tab-cong-viec.html`, thay lưới ô v30 của N114): nhóm việc kiểu GẠCH CHÂN bên trái (số sát chữ, không hộp,
 * không vạch ngăn); Đang theo dõi · Chờ duyệt (`xem`) dạng viên sát phải. TỐI ĐA 2 HÀNG khi ≥ 560 px: ≥ 1200 px khung một hàng · 560–1199 xuống hàng, cặp
 * xem cuối hàng chót · < 560 dàn đều 2 + 2 + 1 (mỗi tab một dòng), cặp xem lên dòng đếm việc (`CapXem dau` ở đầu trang). Tablist WAI-ARIA: ← → Home End chuyển focus.
 */
export function BangNhom({ nhom, xem, value, onChange, panelId }: {
  nhom: readonly ONhom[]; xem: readonly ONhom[]; value: string; onChange: (k: string) => void; panelId?: string;
}) {
  /* Không ô nào đang chọn (chip Khẩn cấp lọc xuyên nhóm) hoặc đang ở chỗ xem: ô đầu nhận Tab — bảng vẫn tới được bằng bàn phím. */
  const vao = nhom.some((x) => x.key === value) ? value : nhom[0]?.key;
  return (
    <div className="cv-nhom">
      <div className="cv-nhom-hang">
        <div role="tablist" aria-label={t('Nhóm việc')} className="cv-nhom-bang" onKeyDown={phimHangTab}>
          {nhom.map((x) => <OTab key={x.key} x={x} chon={x.key === value} tab={x.key === vao} laXem={false} onChange={onChange} pid={panelId} />)}
        </div>
        <CapXem xem={xem} value={value} onChange={onChange} panelId={panelId} />
      </div>
    </div>
  );
}
