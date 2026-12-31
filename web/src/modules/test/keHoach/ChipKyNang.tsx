import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { O_TRONG, oCuaLuot, nhanTuanKhoa, tenMonNgan, type KyNangKH, type MonGon, type OGon, type OKyNang } from '@shared/domain/index.ts';
import { ODiem } from '../../../ui/ODiem.tsx';
import { BadgeHan } from '../../../ui/Nhan.tsx';
import { kqOverall } from '../../students/GocLichThi.tsx';
import { fmtBand } from '../../../lib/format.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * Ô MỘT ĐỢT của lưới Kế hoạch Test (U05, mockup `thiet-ke/v11/ke-hoach-test.html` khu A — chủ SP 03/11 khuya, 14-ra-ux-b 11.2) — dùng chung FT và lớp thường.
 * Mỗi DÒNG một tuần thi: tuần + 4 vị trí badge môn cố định (L R W S): môn thi tuần đó sáng, môn khác MỜ HẲN (giữ chỗ, đọc màn "không thi").
 * Môn dời vì vắng đứng ở tuần vắng. Dòng cuối = trạng thái CHỮ: điểm "✓ 6.5" (ODiem) · "Quá hạn chấm" (badge môn nền đỏ đặc; V22 không biểu tượng) ·
 * BPXL-2 (mockup v22 K1, N38): "L R vắng · dời W4 SEP" / "Đã huỷ · vắng 2 lần" (khung đứt) — chỉ để biết · "Chờ chấm" (badge môn chờ viền vàng) ·
 * "Đang làm bài". Nội dung do `oGon` quyết — ở đây chỉ vẽ.
 */
const CHU_MON: Record<MonGon['loai'], string> = { co: t('có điểm'), cho: t('chưa có điểm'), tre: t('trễ chấm'), vang: t('vắng') };

export function ODotGon({ o, kn, ct = null, nhan, ketQua, anDiem, khoa, chon, onMo, href, children }: {
  o: OGon;
  /** Ô kỹ năng của đợt (thứ tự badge, môn dời vì vắng `doiTu`). */
  kn: Partial<Record<KyNangKH, OKyNang>>;
  ct?: string | null;
  /** Tên đợt đọc màn (`MT3`, `Progress Test`). */
  nhan: string;
  /** FT đợt xong: Overall + kỳ vọng (null: không có kỳ vọng). */
  ketQua?: { ovr: number; dat: boolean | null; kyVong?: number | null } | null;
  /** VAI-1 (N77): lớp chỉ lịch (máy chủ không trả điểm) — đợt xong ghi "Đã có điểm" thay band. */
  anDiem?: boolean;
  /** Lớp thường: tuần trong khoá (`tuần 4/8`) của tuần chính. */
  khoa?: { khaiGiang: string | null; tongTuan: number | null; tuan: string | null } | null;
  chon?: boolean;
  onMo: (el: HTMLElement) => void;
  /** GV chỉ xem: ô là LINK tới trang lượt (Ctrl / chuột giữa mở tab mới) thay vì mở hộp. */
  href?: string | null;
  /** Dòng ghi chú lịch (sửa tại chỗ) — dưới ô, ngoài nút. */
  children?: ReactNode;
}) {
  const kq = o.xong && ketQua ? ketQua : null;
  const nhanKhoa = khoa ? nhanTuanKhoa(khoa.tuan, khoa.khaiGiang, khoa.tongTuan) : null;
  const mon = oCuaLuot(kn);
  const choCham = o.dong.some((d) => d.tt?.loai === 'cho');
  /* Một chữ trạng thái cho cả ô: trễ chấm > vắng chưa dời (dữ liệu trước N38) > kết quả vắng máy đã làm > chờ chấm > đang làm bài > chưa xếp tuần. */
  const tt: { chu: string; lop: string } | null = kq ? null
    : o.tt?.loai === 'tre' ? { chu: t('Quá hạn chấm'), lop: 'text-bad' }
    : o.tt?.loai === 'vang' ? { chu: o.tt.chu, lop: 'text-soon' }
    : o.vangHuy ? { chu: o.vangHuy, lop: o.huyHet ? 'text-faint' : '' }   // N204 ①: "vắng · dời W…" chỉ ở câu đọc, không hiện
    : choCham ? { chu: t('Chờ chấm'), lop: 'text-soon' }
    : o.tt?.loai === 'nay' || o.dong.some((d) => d.tt?.loai === 'nay') ? { chu: t('Đang làm bài'), lop: 'text-doing' }
    : anDiem && o.xong ? { chu: t('Đã có điểm'), lop: 'text-dim' }
    : o.dong.some((d) => d.tt?.loai === 'chua') ? { chu: t('Chưa xếp tuần'), lop: 'text-dim' } : null;
  const doc = [
    nhan,
    ...o.dong.map((d) => [d.tuanDu ?? t('chưa xếp'), ...d.mon.map((m) => `${m.ten} ${CHU_MON[m.loai]}`)].join(' ')),
    kq ? `${kq.dat === null ? '' : kq.dat ? '✓ ' : '✗ '}${t('Overall')} ${fmtBand(kq.ovr)}${kq.kyVong != null ? ` · ${t('kỳ vọng')} ${fmtBand(kq.kyVong)}` : ''}` : tt?.chu,
    o.khongThi, tt?.chu === o.vangHuy ? (o.vang === o.vangHuy ? null : o.vang) : o.vang,
  ].filter(Boolean).join(', ');
  const vien = o.tt?.loai === 'tre' ? 'o-kh-tre' : tt?.lop === 'text-doing' ? 'o-kh-dang' : '';
  const lop = `o-kh ${vien} ${o.huyHet ? 'o-kh-huy' : ''} ${chon ? 'o-kh-chon' : ''}`;
  const noi = (
    <>
      {o.huyHet && <span className="o-kh-hang"><span className="o-kh-tuan text-faint">{o.tuan ?? O_TRONG}</span></span>}
      {o.dong.map((d, i) => {
        const coMat = new Map(d.mon.map((m) => [m.k, m]));
        return (
          <span key={d.tuanDu ?? `chua-${i}`} className="o-kh-hang">
            {/* N204 ① (chủ SP 13/12): dòng kế hoạch (tuần gốc) chữ đậm, dòng làm bù chữ thường màu phụ. */}
            <span className={`o-kh-tuan ${d.bu ? 'o-kh-tuan-bu' : d.tuan ? 'o-kh-tuan-goc' : ''}`}>{d.tuan ?? O_TRONG}</span>
            <span className="o-kh-mon">
              {mon.map((k) => {
                const m = coMat.get(k);
                const ten = tenMonNgan(ct, k);
                const kieu = !m ? 'knb-tat' : m.loai === 'vang' ? 'knb-vang' : m.loai === 'tre' ? 'knb-qua' : m.loai === 'cho' && d.tt?.loai === 'cho' ? 'knb-cho' : '';
                const doc = !m ? t('{m} không thi', { m: ten }) : `${ten} ${CHU_MON[m.loai]}`;
                return <span key={k} className={`knb ${kieu}`} aria-label={doc} title={m?.loai === 'vang' ? doc : undefined}>{ten}</span>;
              })}
            </span>
          </span>
        );
      })}
      {(kq || tt || nhanKhoa) && (
        <span className="o-kh-tt">
          {nhanKhoa && <span className="text-xs font-normal tabular-nums text-faint">{nhanKhoa}</span>}
          {kq ? <ODiem so={fmtBand(kq.ovr)} kq={kq.kyVong == null ? null : kqOverall(kq.ovr, kq.kyVong)} nhan="Overall" />
            : tt && (o.tt?.loai === 'tre' ? <BadgeHan muc="qua">{tt.chu}</BadgeHan> : <span className={tt.lop}>{tt.chu}</span>)}
        </span>
      )}
    </>
  );
  return (
    <div>
      {href ? <Link to={href} aria-label={doc} title={doc} className={`${lop} no-underline`}>{noi}</Link>
        : <button type="button" onClick={(e) => onMo(e.currentTarget)} aria-label={doc} title={doc} className={lop}>{noi}</button>}
      {children}
    </div>
  );
}

/** Ô MT KẾ TIẾP chưa xếp: nút "Xếp MTn" (mockup `.oxep`; `ke` = em chưa có MT kế tiếp nào → viền nhấn đậm). GV chỉ xem: "—" như lượt không áp dụng. */
export function NutXepO({ chu, title, ke = false, lang = false, onMo, chan }: { chu: string; title?: string; ke?: boolean;
  /** N340: nút lặng "+ MT0" (không phải việc phải làm) — viền đứt nhạt, chữ mờ. */
  lang?: boolean; onMo?: (el: HTMLElement) => void;
  /** GD-11b (mockup ⑦ B1, [XM-5]): ô bị chặn ở cột KẾ TIẾP — nút mờ không bấm được + lý do ngay dưới ("Xếp MT1 trước"). */
  chan?: string;
}) {
  if (chan) return <span className="inline-flex flex-col items-start"><button type="button" disabled className="o-xep o-xep-chan">{chu}</button><span className="o-xep-ly-do">{chan}</span></span>;
  if (!onMo) return <OTrong title={title} />;
  return <button type="button" onClick={(e) => onMo(e.currentTarget)} title={title} className={`o-xep ${ke ? 'o-xep-ke' : ''} ${lang ? 'border-[color:var(--line-strong)] font-medium text-faint hover:border-[color:var(--accent-line)] hover:text-[color:var(--accent)] focus-visible:border-[color:var(--accent-line)] focus-visible:text-[color:var(--accent)]' : ''}`}>{chu}</button>;
}

/** Ô không có gì để làm (MT sau MT kế tiếp, Checkpoint em không có) — mockup `.okhong` "—". */
export const OTrong = ({ title }: { title?: string }) => <span className="o-kh-khong" title={title}>{O_TRONG}</span>;

/**
 * Ô MT ĐÃ XOÁ (chủ SP 06/11 "đừng để nó xoá ẩn hẳn đi"): khung đứt mờ "Đã xoá" — bấm mở hộp như mọi ô (Dời từng môn, ⋯ Khôi phục MT) — và
 * "Khôi phục" bấm ngay, trong khung (dòng dưới). GV chỉ xem: ô là link trang lượt, không Khôi phục.
 */
export function ODaXoa({ nhan, onMo, href, onKhoiPhuc, busy = false }: {
  nhan: string; onMo: (el: HTMLElement) => void; href?: string | null; onKhoiPhuc?: () => void; busy?: boolean;
}) {
  const doc = t('{dot}, đã xoá', { dot: nhan });
  /* PTA rà PR 1078: "Khôi phục" nằm TRONG khung, cùng cao ô thường — khung là div; lớp bấm mở hộp (hoặc link GV chỉ xem) phủ cả ô, nút Khôi phục nổi trên. */
  const phu = 'absolute inset-0 rounded-[6px] border-0 bg-transparent p-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--accent)]';
  return (
    <div className="o-kh o-kh-huy relative">
      {href ? <Link to={href} aria-label={doc} title={doc} className={phu} />
        : <button type="button" onClick={(e) => onMo(e.currentTarget.parentElement as HTMLElement)} aria-label={doc} title={doc} className={`${phu} cursor-pointer`} />}
      <span className="o-kh-tt pointer-events-none text-faint">{t('Đã xoá')}</span>
      {onKhoiPhuc && (
        <button type="button" className="link relative z-[1] justify-self-start appearance-none border-0 bg-transparent p-0 text-xs font-semibold max-sm:min-h-[44px]" disabled={busy}
          aria-label={t('Khôi phục {dot}', { dot: nhan })} onClick={onKhoiPhuc}>{busy ? t('Đang khôi phục…') : t('Khôi phục')}</button>
      )}
    </div>
  );
}

/** Ô đợt chỉ còn lượt đã huỷ: khung đứt "Đã huỷ" (mockup `.omt.huy`); bấm mở hộp Khôi phục (QL). */
export function OHuy({ onMo }: { onMo?: (el: HTMLElement) => void }) {
  const noi = <span className="o-kh-tt text-faint">{t('Đã huỷ')}</span>;
  return onMo
    ? <button type="button" onClick={(e) => onMo(e.currentTarget)} title={t('Bấm để xem / khôi phục')} className="o-kh o-kh-huy">{noi}</button>
    : <span className="o-kh o-kh-huy">{noi}</span>;
}
