import { Link } from 'react-router-dom';
import { oGon, tuanLich, ngay } from '@shared/domain/index.ts';
import { fmtBand } from '../../../lib/format.ts';
import { t } from '@shared/i18n/index.ts';
import type { DongSEx, HangFT } from './kieu.ts';

/**
 * Ô S EX DẸT (chủ SP 06/11: "S Ex cũng để một box dẹt nhỏ ngang cùng với từng đợt MT chính nhé") — hàng dưới hàng MT, mỗi lượt một ô dẹt (26 px)
 * thẳng cột MT: S Ex 1 dưới MT1, 2 dưới MT2… (số = thứ tự theo tuần, không phải suất). Ô có lượt: tuần (+ band), bấm mở hộp S Ex (`HopSEx`:
 * dời, Xoá + Hoàn tác, chấm) khi sửa / chấm được. Ô trống: "+ S Ex" khi `onThem` (người sửa được lịch Test — máy chủ kiểm), không thì trống nhạt.
 * Dữ liệu = `sEx` lưới đã nạp (không câu đọc thêm).
 */
export const sapSEx = (ds: readonly DongSEx[]) => [...ds].sort((a, b) => a.tuan.localeCompare(b.tuan) || a.id - b.id);

export function OSEx({ x, so, onMo, onThem, soKe }: {
  x: DongSEx | null; so: number; onMo?: (d: DongSEx) => void; onThem?: () => void;
  /** Số của lượt S Ex sẽ tạo (= số lượt đã có + 1): chỉ ô trống mang số đó có "+ S Ex n"; ô trống sau nó trống nhạt (bấm ô sau cũng ra S Ex n — RA-LOI-0711i). */
  soKe?: number;
}) {
  if (!x) {
    /* GD-11b (mockup ⑦ B1): chỉ ô mang số lượt kế ("+ S Ex n") hiện; ô trống sau nó không vẽ khung. */
    if (onThem && soKe != null && so !== soKe) return null;
    return onThem
      ? <button type="button" className="o-sex o-sex-trong o-sex-them" aria-label={t('Xếp S Ex {n}', { n: so })} onClick={onThem}>{t('+ S Ex {n}', { n: so })}</button>
      /* GD-11b (mockup ⑦ B5): người chỉ xem không có S Ex nào → không vẽ ô trống "S Ex n —". */
      : null;
  }
  const tuan = tuanLich(x.tuan);
  const doc = [`${t('S Ex')} ${so}`, tuan, x.diem != null ? fmtBand(x.diem) : x.diem === null ? t('chờ chấm') : null].filter(Boolean).join(' · ');
  const title = [x.ngay && ngay(x.ngay), x.themBoi && t('{ai} thêm', { ai: x.themBoi }), x.nguoiCham && t('{ai} chấm', { ai: x.nguoiCham }), x.nhanXet]
    .filter(Boolean).join('\n') || undefined;
  const chu = <><b className="o-sex-nhan">{t('S Ex {n}', { n: so })}</b><span className="o-sex-tuan">{tuan}</span>{x.diem != null && <b className="tabular-nums">{fmtBand(x.diem)}</b>}</>;
  return onMo && (x.sua || x.cham)
    ? <button type="button" className="o-sex" aria-label={doc} title={title} onClick={() => onMo(x)}>{chu}</button>
    : <span className="o-sex" aria-label={doc} title={title}>{chu}</span>;
}

/** Đợt 44: MT thêm — ô dẹt dưới cột MT cùng số nguyên (MT2.1 dưới MT2), bấm mở hộp một đợt. `href`: người chỉ xem mở phiếu. */
export function OMtThem({ x, homNay, anDiem, onMo, href }: { x: NonNullable<HangFT['mtThem']>[number]; homNay: string; anDiem?: boolean; onMo?: (el: HTMLElement) => void; href?: string }) {
  const g = oGon(x.kn, homNay), nhan = `MT${x.attemptNo}`, ds = Object.values(x.kn).flatMap((o) => (o?.batBuoc && o.tuan ? [o.tuan] : [])).sort();
  const tuan = ds.length ? tuanLich(ds[0]) : t('chưa xếp'), ovr = !anDiem && x.ovr !== undefined ? fmtBand(x.ovr) : null, tt = ovr ? null : g?.tt?.chu ?? null;
  const doc = [nhan, tuan, ovr ?? tt].filter(Boolean).join(' · '), chu = <><b className="o-sex-nhan">{nhan}</b><span className="o-sex-tuan">{tuan}</span>{ovr && <b className="tabular-nums">{ovr}</b>}</>;
  return href ? <Link to={href} className="o-sex o-mtp" aria-label={doc} title={tt ?? undefined}>{chu}</Link>
    : <button type="button" className="o-sex o-mtp" aria-label={doc} title={tt ?? undefined} onClick={(e) => onMo?.(e.currentTarget)}>{chu}</button>;
}

/** 375: thẻ em không có cột MT — chữ "S Ex" nhỏ + các ô dẹt chia đều (tối thiểu 3). */
export function HangSExThe({ ds, onMo, onThem }: { ds: readonly DongSEx[]; onMo?: (d: DongSEx) => void; onThem?: () => void }) {
  const xep = sapSEx(ds);
  return (
    <div className="hang-sex" role="group" aria-label={t('S Ex')}>
      {Array.from({ length: Math.max(3, xep.length) }, (_, i) => (
        <OSEx key={xep[i] ? `x${xep[i].id}` : `o${i}`} x={xep[i] ?? null} so={i + 1} onMo={onMo} onThem={onThem} soKe={xep.length + 1} />
      ))}
    </div>
  );
}
