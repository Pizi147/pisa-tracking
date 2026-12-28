import { useState, type ReactNode } from 'react';
import { buocNgan, mucHan, ngayNgan } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { TuyenTaiHs } from './DongTuyenHs.tsx';
import type { TomTuyen } from './kieu.ts';
import { bamHang } from '../classes/TenEm.tsx';
import { gioNayCua } from '../../lib/dongHo.ts';
import { DauQuaHan, GioHan, LOP_MUC_HAN } from '../../ui/Nhan.tsx';

/*
 * N246 · mockup v42 (chủ SP duyệt 16/12): mảnh vẽ của tab con Tình hình học tập ở hồ sơ lớp (nhóm, dòng một lượt, dòng SOS). Tầng vi phạm ở `TangViPham.tsx`.
 * Dữ liệu + thao tác do `ClassYThucCard` truyền vào (không gọi máy chủ ở đây).
 */

const VIEN = { borderColor: 'var(--line)' };

/** Một nhóm: tiêu đề + "n HV" / "n lượt", thân là MỘT khối viền (nhóm rỗng: nơi gọi không vẽ — U5). */
export function NhomLop({ tieu, dem, children }: { tieu: string; dem: string; children: ReactNode }) {
  return (
    <section aria-label={tieu} className="pt-4 first:pt-1">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 pb-2">
        <h3 className="m-0 text-[14px] font-bold text-[color:var(--text)]">{tieu}</h3><span className="text-[13px] tabular-nums text-dim">{dem}</span>
      </div>
      <div className="overflow-hidden rounded-khung border [container-type:inline-size]" style={{ ...VIEN, background: 'var(--surface)' }}>{children}</div>
    </section>
  );
}

/** Hạn dd/mm/yy: màu `LOP_MUC_HAN` theo `mucHan`; quá hạn thêm ⚠ trước ngày (so-tay B27 · chủ SP 16/12), không "Quá hạn n ngày". */
export function HanO({ han, gio, homNay }: { han: string; gio?: string | null; homNay: string }) {
  const m = mucHan(han, homNay, gio, gioNayCua(homNay));
  return <span className={`inline-flex whitespace-nowrap text-left text-[13px] tabular-nums ${LOP_MUC_HAN[m]}`}>{m === 'qua' && <DauQuaHan />}<span>{ngayNgan(han)}<GioHan gio={gio} /></span></span>;
}

/** Chip loại lượt Tình hình: "Báo tình hình" (GV → TVV) · "TVV hỏi" (TVV → GVCN) — chữ + nền, không chỉ màu. */
export function ChipLuot({ hoi }: { hoi: boolean }) {
  return (
    <span className={`inline-flex h-5 items-center whitespace-nowrap rounded border px-[7px] text-xs font-semibold ${hoi ? 'border-[color:var(--line-strong)] bg-doing-bg text-doing' : 'border-[color:var(--accent)] bg-[color:var(--accent-soft)] text-[color:var(--accent-strong)]'}`}>
      {hoi ? t('TVV hỏi') : t('Báo tình hình')}
    </span>
  );
}

const LUOI_TH = '[@container(min-width:640px)]:grid-cols-[clamp(200px,22cqw,260px)_minmax(0,1fr)_260px]';
/** Dòng một lượt (Tình hình · SOS) — v42 b1: Học viên | chip + nội dung + người · ngày | kết quả / nút / hạn. `duoi`: khối mở dưới dòng (tuyến SOS). `onMo`: bấm cả dòng (bàn phím: nút trong `giua`). */
export function DongLuot({ ten, giua, phai, mo = false, duoi, onMo, neo }: { ten: ReactNode; giua: ReactNode; phai: ReactNode; mo?: boolean; duoi?: ReactNode; onMo?: () => void; /** Mốc cuộn tới khi mở từ link có `hv=`. */ neo?: string }) {
  return (
    <div className="scroll-mt-24 border-t first:border-t-0" style={VIEN} data-neo={neo}>
      <div className={`grid min-h-14 gap-x-4 gap-y-2 px-4 py-2.5 max-sm:px-3 [@container(min-width:640px)]:items-baseline ${LUOI_TH} ${mo ? 'shadow-[inset_0_-2px_0_var(--accent)]' : ''} ${onMo ? 'cursor-pointer hover:bg-[color:var(--accent-soft)]' : ''}`} onClick={onMo && bamHang(onMo)}>
        <span className="min-w-0 text-[14px] font-bold">{ten}</span>
        <span className="flex min-w-0 flex-col items-start gap-1">{giua}</span>
        <span className="flex min-w-0 flex-col items-stretch gap-1.5 text-[13px]">{phai}</span>
      </div>
      {duoi}
    </div>
  );
}

/** Dòng SOS: "SOS n · MTx" + "đang ở {bước} · {người}" (xong: "✓ xong dd/mm") + "Mở tuyến" — mở khối Tuyến ngay dưới (tải khi mở). */
export function DongSos({ ten, chip, tom, neo }: { ten: ReactNode; chip: ReactNode; tom: TomTuyen; neo?: string }) {
  const [mo, setMo] = useState(false);
  const o = tom.dangO;
  return (
    <DongLuot ten={ten} mo={mo} neo={neo}
      giua={<>{chip}<span className="text-[14px] text-[color:var(--text)]">{tom.ketThuc
        ? <><span aria-hidden className="text-ok">✓ </span>{tom.ketThucLuc ? t('xong {ngay}', { ngay: ngayNgan(tom.ketThucLuc).slice(0, 5) }) : t('xong')}</>
        : o ? <>{t('đang ở')} <b className="font-semibold">{dich(buocNgan(o.ten))}</b>{(o.laToi || o.nguoi) && <> · {o.laToi ? <b className="font-bold">{t('Bạn')}</b> : o.nguoi}</>}</> : null}</span></>}
      phai={<button type="button" aria-expanded={mo} className="link min-h-6 self-end appearance-none border-0 bg-transparent p-0 text-right text-[13px] font-semibold max-sm:min-h-11" onClick={() => setMo((x) => !x)}>{t('Mở tuyến')}</button>}
      duoi={mo && <div className="border-t px-4 pb-3.5 pt-2.5 max-sm:px-2.5" style={{ ...VIEN, background: 'color-mix(in srgb, var(--accent-soft) 38%, var(--surface))' }}><TuyenTaiHs loai={tom.loai} khoa={tom.khoa} /></div>} />
  );
}
