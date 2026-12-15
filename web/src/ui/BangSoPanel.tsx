import { Fragment, type ReactNode } from 'react';

/**
 * BẢNG TRONG PANEL SỐ 720 (SO-720, mockup v24 `phan-tich-panel-so.html` B0–B8; DESIGN NH9). Một bảng sát mép panel: cột 1 (Học viên) vừa chữ, mọi cột còn lại rộng
 * BẰNG NHAU và căn GIỮA; cột chữ / ngày căn trái; cột cuối căn phải sát mép. Cột lý do (`nen`) nền nhấn nhạt. Dòng 48 px, không đường kẻ dọc.
 * Cố định bố cục (`table-layout: fixed`): chữ dài xuống dòng trong ô, không đè sang ô bên.
 */
export type CotSo = {
  key: string; nhan: ReactNode; can?: 'trai' | 'giua' | 'phai';
  /** Cột lý do của con số (nền nhấn). */ nen?: boolean;
  /** Bề rộng cố định (px) — mặc định: cột đầu 220, các cột khác chia đều phần còn lại. */ rong?: number;
  /** Chữ đầy đủ cho trình đọc màn khi `nhan` là chữ rút gọn. */ ten?: string;
};

const CAN = { trai: 'text-left', giua: 'text-center', phai: 'text-right' } as const;

/* NH9: cột cuối SÁT MÉP PHẢI (không để khoảng trống giữa số cuối và mép panel). */
const canCua = (cot: readonly CotSo[], c: CotSo, i: number) => c.can ?? (i === 0 ? 'trai' : i === cot.length - 1 ? 'phai' : 'giua');

/** Một hàng dữ liệu của bảng (dùng lại khi nơi gọi tự dựng `<tbody>` — nhóm nạp lười của Bảng vận hành). `vien` = kẻ trên. */
export function HangSo<T>({ cot, h, o, vien }: { cot: readonly CotSo[]; h: T; o: (h: T, c: CotSo) => ReactNode; vien: boolean }) {
  return (
    <tr className={`[&>td]:h-12 ${vien ? '[&>td]:border-t' : ''}`} style={{ borderColor: 'var(--line)' }}>
      {cot.map((c, i) => (
        <td key={c.key} style={{ ...(c.nen ? { background: 'var(--accent-soft)' } : null), borderColor: 'var(--line)' }}
          className={`py-1 text-[14px] leading-snug tabular-nums ${CAN[canCua(cot, c, i)]} ${i === 0 ? 'pl-5 max-sm:pl-4' : 'px-1'} ${i === cot.length - 1 && canCua(cot, c, i) === 'phai' ? 'pr-5 max-sm:pr-4' : ''}`}>{o(h, c)}</td>
      ))}
    </tr>
  );
}

export function BangSoPanel<T>({ ten, cot, hang, khoa, o, nhom, than }: {
  ten: string; cot: readonly CotSo[]; hang: readonly T[]; khoa: (h: T) => string | number; o: (h: T, c: CotSo) => ReactNode;
  /** Bảng vận hành (mockup v32 `.bs tr.nhom`): dòng tên nhóm 36 px nền nhạt TRƯỚC hàng này (vd vai "GVCN 5"); null = không mở nhóm. */
  nhom?: (h: T, i: number) => ReactNode;
  /** Thân bảng nơi gọi tự dựng (các `<tbody>`, dùng `HangSo`) thay cho `hang` — K7-21 nhóm nạp khi mở. */
  than?: ReactNode;
}) {
  return (
    <div className="table-scroll">
      <table className="w-full" style={{ tableLayout: 'fixed' }} aria-label={ten}>
        <colgroup>{cot.map((c, i) => <col key={c.key} className={c.rong ? undefined : i === 0 ? 'w-[45%] sm:w-[220px]' : undefined} style={c.rong ? { width: c.rong } : undefined} />)}</colgroup>
        <thead>
          <tr>
            {cot.map((c, i) => (
              <th key={c.key} scope="col" aria-label={c.ten} style={c.nen ? { background: 'var(--accent-soft)' } : undefined}
                className={`whitespace-nowrap border-b py-2.5 text-[12px] font-medium text-[color:var(--text-faint)] ${CAN[canCua(cot, c, i)]} ${i === 0 ? 'pl-5 max-sm:pl-4' : 'px-1'} ${i === cot.length - 1 && canCua(cot, c, i) === 'phai' ? 'pr-5 max-sm:pr-4' : ''}`}
                data-so-cot={c.key}>{c.nhan}</th>
            ))}
          </tr>
        </thead>
        {than ?? <tbody>
          {hang.map((h, hi) => { const n = nhom?.(h, hi); return (
            <Fragment key={khoa(h)}>
            {n != null && <tr><td colSpan={cot.length} className="h-9 pl-5 text-[13px] font-semibold text-[color:var(--text)] max-sm:pl-4" style={{ background: 'var(--surface-2)' }}>{n}</td></tr>}
            <HangSo cot={cot} h={h} o={o} vien={n == null} />
            </Fragment>
          ); })}
        </tbody>}
      </table>
    </div>
  );
}
