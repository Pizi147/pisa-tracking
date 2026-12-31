import type { ReactNode } from 'react';

/**
 * N196 (chủ SP 10/12, mockup v38): MỘT tiêu đề mục cho mọi panel việc — Mô tả · Kết quả / ghi chú · Học viên · Tuyến · Bình luận · Nhật ký.
 * Vạch nhấn 3 px `--accent` + chữ 15 / 700 (`.muc-h`, V21 DESIGN.md) + số trong viên tròn nhỏ (N590); phần phải tuỳ mục. `cap="span"`: trong `<summary>`.
 */
export function DauMuc({ chu, so, phai, id, cap = 3 }: { chu: ReactNode; so?: number | string | null; phai?: ReactNode; id?: string; cap?: 3 | 4 | 'span' }) {
  const H = cap === 'span' ? 'span' : cap === 4 ? 'h4' : 'h3';
  return (
    <H className="muc-h" id={id}>
      {chu}
      {so != null && so !== 0 && <span className="dem">{so}</span>}
      {phai && <span className="phai-h">{phai}</span>}
    </H>
  );
}
