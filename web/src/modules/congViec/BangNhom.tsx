import { phimHangTab } from '../../ui/HangTab.tsx';
import { t } from '@shared/i18n/index.ts';

/** Một ô của bảng nhóm: `so` = số việc (dòng) trong phạm vi đang nhìn; `do` = có việc quá hạn (số đỏ). `so` null = không đếm (Đang theo dõi tải khi mở). */
export type ONhom = { key: string; nhan: string; so: number | null; do?: boolean; /** N142 (mockup v34 b4): đang tìm và nhóm không khớp — ô mờ. */ mo?: boolean };

/* N322 (mockup v49): cột hẹp hơn 760 px dùng tên ngắn "Case · Ý thức · Hồ sơ" — phần trước "&" (CSS `.cv-nhom-dai`). */
const tach = (s: string) => { const i = s.indexOf(' & '); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i)]; };

function OTab({ x, chon, tab, laXem, onChange, pid }: { x: ONhom; chon: boolean; tab: boolean; laXem: boolean; onChange: (k: string) => void; pid?: string }) {
  const [dau, duoi] = tach(x.nhan);
  return (
    <button type="button" role="tab" aria-selected={chon} aria-controls={pid} tabIndex={tab ? 0 : -1} data-hd={`cv-nhom-${x.key}`}
      className={`cv-nhom-o ${laXem ? 'cv-nhom-o-xem' : ''} ${x.mo && !chon ? 'cv-nhom-o-mo' : ''}`} onClick={() => onChange(x.key)}
      aria-label={x.so == null ? x.nhan : `${x.nhan} · ${x.key === 'duyet' ? t('{n} yêu cầu', { n: x.so }) : t('{n} việc', { n: x.so })}${x.do ? ` · ${t('có việc quá hạn')}` : ''}`}>
      <span className="cv-nhom-chu">
        <span className="cv-nhom-ten">{dau}{duoi && <span className="cv-nhom-dai">{duoi}</span>}</span>
        {!!x.so && <span aria-hidden className={`cv-nhom-so ${x.do ? 'do' : ''}`}>{x.so}</span>}{/* PR-39 ⑦ (chủ SP 16/12): 0 việc → ẩn số, không "–" */}
      </span>
    </button>
  );
}

/** CẶP CHỖ XEM (N181 → N322, mockup v49): Đang theo dõi · Chờ duyệt — tablist riêng (← → giữa hai chỗ xem), nền mờ, ở hàng đầu trang cạnh nút tạo. */
export function CapXem({ xem, value, onChange, panelId }: { xem: readonly ONhom[]; value: string; onChange: (k: string) => void; panelId?: string }) {
  if (!xem.length) return null;
  const vao = xem.some((x) => x.key === value) ? value : xem[0].key;
  return (
    <div role="tablist" aria-label={t('Chỗ xem')} className="cv-xem-hl" onKeyDown={phimHangTab}>
      {xem.map((x) => <OTab key={x.key} x={x} chon={x.key === value} tab={x.key === vao} laXem onChange={onChange} pid={panelId} />)}
    </div>
  );
}

/**
 * BẢNG NHÓM Công việc (N181 gạch chân; N322 mockup v49): nhóm việc kiểu GẠCH CHÂN, số sát chữ, không hộp, không vạch ngăn — luôn MỘT hàng;
 * cột hẹp hơn 760 px dùng tên ngắn. Cặp chỗ xem ở đầu trang. Tablist WAI-ARIA: ← → Home End chuyển focus.
 */
export function BangNhom({ nhom, value, onChange, panelId }: {
  nhom: readonly ONhom[]; value: string; onChange: (k: string) => void; panelId?: string;
}) {
  /* Không ô nào đang chọn (chip Khẩn cấp lọc xuyên nhóm) hoặc đang ở chỗ xem: ô đầu nhận Tab — bảng vẫn tới được bằng bàn phím. */
  const vao = nhom.some((x) => x.key === value) ? value : nhom[0]?.key;
  return (
    <div role="tablist" aria-label={t('Nhóm việc')} className="cv-nhom" onKeyDown={phimHangTab}>
      {nhom.map((x) => <OTab key={x.key} x={x} chon={x.key === value} tab={x.key === vao} laXem={false} onChange={onChange} pid={panelId} />)}
    </div>
  );
}
