import type { CSSProperties } from 'react';
import { phimHangTab } from '../../ui/HangTab.tsx';
import { t } from '@shared/i18n/index.ts';

/** Một ô của bảng nhóm: `so` = số việc (dòng) trong phạm vi đang nhìn; `do` = có việc quá hạn (số đỏ). `so` null = không đếm (Đang theo dõi tải khi mở). */
export type ONhom = { key: string; nhan: string; so: number | null; do?: boolean; /** N142 (mockup v34 b4): đang tìm và nhóm không khớp — ô mờ. */ mo?: boolean };

/**
 * BẢNG NHÓM Công việc (CV-1 — N101, N114, mockup v30 `.o-nhom`): mọi nhóm luôn thấy, không trượt ngang, không nút "Thêm". Rộng (≥ 900 px khung) một hàng ô đều;
 * hẹp tự hai hàng (cột co theo chữ, tên tối đa hai dòng); < 420 px ô theo chữ một dòng, thiếu chỗ thì xuống hàng (XM-O-TAB-375). Ô: tên trái · số phải ở MỌI bề rộng. Đang theo dõi + Chờ duyệt (`xem`) là hai ô cuối nền
 * khác nhẹ, chia đôi phần còn lại của hàng sau các nhóm việc (hẹp hơn hai ô thì cả cặp xuống hàng riêng). Tablist WAI-ARIA: ← → Home End chuyển focus.
 */
export function BangNhom({ nhom, xem, value, onChange, panelId }: {
  nhom: readonly ONhom[]; xem: readonly ONhom[]; value: string; onChange: (k: string) => void; panelId?: string;
}) {
  const g = nhom.length, k = xem.length, n = g + k;
  const n2 = n <= 4 ? n : Math.ceil(n / 2);
  /* Mockup `veTabs`: số cột còn lại của hàng sau các nhóm việc (cặp xem chia đôi phần đó); hẹp hơn cặp → cả cặp xuống hàng riêng, nhóm việc cuối kéo hết hàng. */
  const con = (c: number) => { const r = c - (g % c) || c; return r < k ? c : r; };
  const du = (c: number) => { const r = c - (g % c) || c; return r < k ? r + 1 : 1; };
  const style = { '--n': n, '--n2': n2, '--k': Math.max(k, 1), '--sx': n <= 4 ? k : con(n2), '--dg': n <= 4 ? 1 : du(n2) } as CSSProperties;
  /* Không ô nào đang chọn (chip Khẩn cấp lọc xuyên nhóm): ô đầu nhận Tab — bảng vẫn tới được bằng bàn phím. */
  const dau = [...nhom, ...xem].some((x) => x.key === value) ? value : nhom[0]?.key ?? xem[0]?.key;
  const o = (x: ONhom, laXem: boolean) => {
    const chon = x.key === value;
    return (
      <button key={x.key} type="button" role="tab" aria-selected={chon} aria-controls={panelId} tabIndex={x.key === dau ? 0 : -1} data-hd={`cv-nhom-${x.key}`}
        className={`cv-nhom-o ${laXem ? 'cv-nhom-o-xem' : ''} ${x.mo && !chon ? 'cv-nhom-o-mo' : ''}`} onClick={() => onChange(x.key)}
        aria-label={x.so == null ? x.nhan : `${x.nhan} · ${x.key === 'duyet' ? t('{n} yêu cầu', { n: x.so }) : t('{n} việc', { n: x.so })}${x.do ? ` · ${t('có việc quá hạn')}` : ''}`}>
        <span className="cv-nhom-ten">{x.nhan}</span>
        <span aria-hidden className={`cv-nhom-so ${x.do ? 'do' : x.so === 0 ? 'rong' : ''}`}>{x.so == null ? '' : x.so || '–'}</span>
      </button>
    );
  };
  return (
    <div className="cv-nhom">
      <div role="tablist" aria-label={t('Nhóm việc')} className="cv-nhom-bang" style={style} onKeyDown={phimHangTab}>
        {nhom.map((x) => o(x, false))}
        {k > 0 && <span className="cv-nhom-xem" role="presentation">{xem.map((x) => o(x, true))}</span>}
      </div>
    </div>
  );
}
