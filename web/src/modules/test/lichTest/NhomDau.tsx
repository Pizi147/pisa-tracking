import type { ReactNode } from 'react';
import { MuiTenMo } from '../../../ui/HangNhom.tsx';

/**
 * MỘT MỤC của trang Test (40a-1, N494; khung v75 `.c3-muc`): tên mục là chữ trên nền trang + số phụ, bên dưới là MỘT thẻ cho cả mục; "Quá hạn chấm" chữ đỏ.
 * Bấm cả dòng tên để mở / thu.
 */
export function NhomDau({ id, mo, onMo, tieuDe, phu, qua, children }: {
  id: string; mo: boolean; onMo: () => void; tieuDe: string; phu?: ReactNode; qua?: boolean; children?: ReactNode;
}) {
  return (
    <section className="lt-muc" aria-label={tieuDe}>
      <div className="lt-muc-h" onClick={onMo}>
        <MuiTenMo mo={mo} onMo={onMo} nhan={tieuDe} />
        <h2 className={qua ? 'text-late' : undefined}>{tieuDe}</h2>
        {phu && <span>{phu}</span>}
      </div>
      {/* overflow-clip: đầu cột dính cần khung bao không phải khung cuộn. */}
      {mo && <div id={id} className="card overflow-clip p-0">{children}</div>}
    </section>
  );
}
