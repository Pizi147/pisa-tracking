import { Fragment, useContext, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { buocNgan, mucHan, ngayNgan } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { LOP_MUC_HAN } from '../../ui/Nhan.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { CHEV, KEP, tuNut, type VpO } from './DongYt31.tsx';
import { TuyenTaiHs } from './DongTuyenHs.tsx';
import { MoViecBuoc } from './KhoiTuyen.tsx';
import type { TomTuyen } from './kieu.ts';
import type { EmTuyen } from './moBuocChung.ts';
import { moDuocBuoc } from './viecCuaBuoc.ts';

/*
 * Dòng của tab Ý thức & Phối hợp ở hồ sơ HV (mockup `thiet-ke/v57` `.ds-yt`, N373): hai tầng chữ, mốc bên trái, nút của bước đang ở bên phải; bấm dòng bung Tuyến.
 * Hồ sơ lớp vẫn dùng dòng của `DongYt31.tsx`.
 */

type MoRieng = (v: { loai: string; id: number; han?: string | null }, em?: EmTuyen) => (() => void) | null;

/** Nối các mẩu chữ bằng dấu phẩy, bỏ mẩu trống. */
export const Noi = ({ ds }: { ds: ReactNode[] }) => <>{ds.filter(Boolean).map((x, i) => <Fragment key={i}>{i > 0 && ', '}{x}</Fragment>)}</>;

/** "chờ GVCN xử lý, hạn 18/09/26, +1 bước" · tuyến xong thì "Xong 18/09/26". `dau`: đứng đầu câu (viết hoa). */
export function ChuBuoc({ tom, dau = false }: { tom: TomTuyen; dau?: boolean }) {
  const { homNay, gioNay } = useNgayNghiepVu();
  if (tom.ketThuc) return <>{`${t('Xong')} ${ngayNgan(tom.ketThucLuc)}`.trim()}</>;
  const o = tom.dangO;
  if (!o) return null;
  const loai = o.viec?.loai;
  const chu = loai === 'xu_ly' ? t('chờ GVCN xử lý') : loai === 'bao_ph' ? t('chờ TVV báo PH') : loai === 'tinh_hinh' ? t('chờ GVCN trả lời')
    : o.laToi || o.nguoi ? t('chờ {ai}: {buoc}', { ai: o.laToi ? t('bạn') : o.nguoi!, buoc: dich(buocNgan(o.ten)) }) : dich(buocNgan(o.ten));
  const muc = o.han && homNay ? mucHan(o.han, homNay, o.gio, gioNay) : 'xa';
  return (
    <Noi ds={[dau ? chu.charAt(0).toUpperCase() + chu.slice(1) : chu,
      o.khan && <b className="cv-nhan-khan">{t('Khẩn')}</b>,
      o.han && <span className={`whitespace-nowrap tabular-nums ${muc === 'xa' ? '' : LOP_MUC_HAN[muc]}`}>{t('hạn {ngay}', { ngay: ngayNgan(o.han) })}{o.gio ? ` ${o.gio}` : ''}</span>,
      tom.soDang > 1 && t('+{n} bước', { n: tom.soDang - 1 })]} />
  );
}

/** Nút của bước đang ở: mở đúng panel việc của người xem (`MoViecBuoc`), không có trong danh sách thì theo quyền ở hồ sơ (`moRieng`); không mở được thì không vẽ. */
export function NutBuoc({ tom, moRieng }: { tom: TomTuyen; moRieng?: MoRieng }) {
  const moViec = useContext(MoViecBuoc);
  const o = tom.ketThuc ? null : tom.dangO;
  if (!o?.viec || !moDuocBuoc(o)) return null;
  const em = { id: tom.em, ten: '', lop: null };
  const mo = moViec?.(o.viec, em) ?? moRieng?.({ ...o.viec, han: o.han }, em) ?? null;
  if (!mo) return null;
  const loai = o.viec.loai;
  const nhan = loai === 'xu_ly' ? t('Xử lý') : loai === 'bao_ph' ? t('Ghi kết quả') : loai === 'tinh_hinh' ? t('Trả lời') : t('Mở việc');
  return <button type="button" className={o.laToi || loai === 'xu_ly' ? 'btn btn-primary hs-nut' : 'btn hs-nut'} onClick={(e) => { e.stopPropagation(); mo(); }}>{nhan}</button>;
}

/** Tên vi phạm: mỗi vi phạm một nút, bấm mở hộp chi tiết (mô tả, tệp, Sửa, Xoá). Nhiều vi phạm khác ngày thì ghi ngày trước tên. */
export function TenVp({ ds, dangMo, onMo }: { ds: readonly VpO[]; dangMo: number | null; onMo: (v: VpO, nut: HTMLElement) => void }) {
  const nhieuNgay = new Set(ds.map((v) => v.ngay)).size > 1;
  return <>{ds.map((v) => (
    <button key={v.id} type="button" className="hs-yt-vp" data-vp={v.id} data-vua={v.vua || undefined} aria-haspopup="dialog" aria-expanded={dangMo === v.id} onClick={(e) => { e.stopPropagation(); onMo(v, e.currentTarget); }}>
      {nhieuNgay && <span className="mr-2 font-normal tabular-nums text-dim">{ngayNgan(v.ngay)}</span>}{v.ten}{v.mon ? ` ${v.mon}` : ''}{!!v.soTep && <span className="ml-1.5 inline-block align-[-2px]" title={t('{soTep} tệp', { soTep: v.soTep })}>{KEP}</span>}
    </button>
  ))}</>;
}

/** Bậc gạch chấm, bấm mở lần xử lý; rê chuột thấy tên đủ. */
export const BacYt = ({ nhan, day, onMo }: { nhan: string; day?: string; onMo: () => void }) => (
  <button type="button" className="hs-tu text-[color:var(--text)]" title={day} aria-label={t('Xem lần xử lý · {nhan}', { nhan })} onClick={(e) => { e.stopPropagation(); onMo(); }}>{nhan}</button>
);

/** Một dòng. `tom` có thì bấm dòng (Enter, Space) bung Tuyến ngay dưới; `onMo` (N423) = bấm chuột vào đâu trên dòng cũng mở, bàn phím dùng nút trong dòng; `cuoi` = nút bên phải; `cu` = lớp / lộ trình cũ (tên nhạt). */
export function DongYtHv({ tom = null, onMo, cuoi, vua, cu, children }: { tom?: TomTuyen | null; onMo?: () => void; cuoi?: ReactNode; vua?: boolean; cu?: boolean; children: ReactNode }) {
  const [mo, setMo] = useState(false);
  const bat = (e: MouseEvent | KeyboardEvent) => { if (!tom || tuNut(e)) return; if ('key' in e) { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); } setMo((x) => !x); };
  const moDong = onMo && ((e: MouseEvent) => { if (!tuNut(e) && !window.getSelection()?.toString()) onMo(); });   // đang bôi chữ để chép thì không mở
  return (
    <li className="hs-yt-d" data-vua={vua || undefined} data-cu={cu || undefined}>
      <div className="hs-yt-o" data-bam={onMo ? '' : undefined} role={tom ? 'button' : undefined} tabIndex={tom ? 0 : undefined} aria-expanded={tom ? mo : undefined} onClick={moDong ?? bat} onKeyDown={bat}>
        {children}
        {(cuoi || tom) && <span className="hs-yt-cuoi">{cuoi}{tom && CHEV(mo)}</span>}
      </div>
      {mo && tom && <div className="hs-yt-tuyen"><TuyenTaiHs loai={tom.loai} khoa={tom.khoa} /></div>}
    </li>
  );
}
