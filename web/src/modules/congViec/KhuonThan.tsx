import type { ReactNode } from 'react';

/**
 * PR-C (N293, N280): MỘT KHUÔN cho thân mọi panel việc — chỉ giữ THỨ TỰ, không biết loại việc. Ô rỗng không vẽ; loại việc mới chỉ được thêm vào `rieng`.
 * `scripts/kiem-khuon-panel.mjs` đọc `data-o` để kiểm thứ tự.
 */
export const THU_TU_KHUON = ['dau', 'moTaChinh', 'nhanXet', 'casePa', 'moTa', 'rieng', 'ketQua', 'tuyen', 'viecCon', 'binhLuan', 'nhatKy', 'cuoi'] as const;
export type OKhuon = Partial<Record<(typeof THU_TU_KHUON)[number], ReactNode>>;

export function KhuonThan(o: OKhuon) {
  return (
    <div className="khuon">
      {THU_TU_KHUON.map((k) => (o[k] ? <div key={k} data-o={k} className={k === 'rieng' || k === 'cuoi' ? 'than-rieng' : 'contents'}>{o[k]}</div> : null))}
    </div>
  );
}
