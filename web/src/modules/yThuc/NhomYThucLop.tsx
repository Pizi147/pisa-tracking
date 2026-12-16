import { useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { buocNgan, mucHan, ngayNgan } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { TuyenTaiHs } from './DongTuyenHs.tsx';
import type { TomTuyen } from './kieu.ts';
import { DauQuaHan, LOP_MUC_HAN } from '../../ui/Nhan.tsx';

/*
 * N246 · mockup v42 (chủ SP duyệt 16/12) — mảnh vẽ của tab Ý thức hồ sơ lớp: nhóm theo VIỆC (một khối viền, mỗi em một dòng), dòng "Chờ quyết",
 * dòng "Các HV khác", dòng lượt Tình hình học tập, dòng SOS. Dữ liệu + thao tác do `ClassYThucCard` truyền vào (không gọi máy chủ ở đây).
 */

/** Bấm vào nút / link / ô bên trong dòng không mở dòng. */
const tuNut = (e: MouseEvent | KeyboardEvent) => !!(e.target as HTMLElement).closest('button, a, input, select, textarea, [role=dialog]') && e.target !== e.currentTarget;
/** Dòng bấm được (mở panel việc tại chỗ): chuột + Enter / Space. `onMo` null → dòng thường. */
const dongBam = (onMo: (() => void) | null | undefined, nhan: string) => !onMo ? {} : {
  role: 'button' as const, tabIndex: 0, 'aria-label': nhan,
  onClick: (e: MouseEvent) => { if (!tuNut(e)) onMo(); },
  onKeyDown: (e: KeyboardEvent) => { if (tuNut(e) || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); onMo(); },
};
const VIEN = { borderColor: 'var(--line)' };

/** Một nhóm: tiêu đề + "n HV" / "n lượt", thân là MỘT khối viền (nhóm rỗng: nơi gọi không vẽ — U5). */
export function NhomLop({ tieu, dem, dauCot, children }: { tieu: string; dem: string; dauCot?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={tieu} className="pt-4 first:pt-1">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 pb-2">
        <h3 className="m-0 text-[14px] font-bold text-[color:var(--text)]">{tieu}</h3><span className="text-[13px] tabular-nums text-dim">{dem}</span>
      </div>
      <div className="overflow-hidden rounded-[10px] border [container-type:inline-size]" style={{ ...VIEN, background: 'var(--surface)' }}>{dauCot}{children}</div>
    </section>
  );
}

/** Hạn dd/mm/yy: màu `LOP_MUC_HAN` theo `mucHan`; quá hạn thêm ⚠ trước ngày (so-tay B27 · chủ SP 16/12), không "Quá hạn n ngày". */
export function HanO({ han, homNay }: { han: string; homNay: string }) {
  const m = mucHan(han, homNay);
  return <span className={`whitespace-nowrap text-[13px] tabular-nums ${LOP_MUC_HAN[m]}`}>{m === 'qua' && <><span aria-hidden>⚠ </span><DauQuaHan /></>}{ngayNgan(han)}</span>;
}

/** Đầu cột nhóm "Chờ quyết" (≥ 640 px khung). `lam`: người xem có nút Chỉ ghi nhận / Xử lý. */
const LUOI_CHO = '[@container(min-width:640px)]:grid-cols-[200px_minmax(0,1fr)_96px]';
const LUOI_CHO_LAM = '[@container(min-width:640px)]:grid-cols-[200px_minmax(0,1fr)_96px_220px]';
export function DauCotCho({ lam }: { lam: boolean }) {
  return (
    <div aria-hidden className={`hidden gap-x-4 border-b px-4 pb-1.5 pt-2 text-xs font-semibold text-faint [@container(min-width:640px)]:grid ${lam ? LUOI_CHO_LAM : LUOI_CHO}`} style={VIEN}>
      <span>{t('Học viên')}</span><span>{t('Vi phạm chờ quyết')}</span><span className="text-right">{t('Hạn')}</span>{lam && <span />}
    </div>
  );
}

/** Một vi phạm trong dòng chờ quyết: ngày · loại · môn; `ghi` = đã ghi nhận trong 2 tuần (mờ, "· ✓ Đã ghi nhận"). Bấm → hộp mô tả + tệp (nơi gọi). */
export type VpCho = { id: number; ngay: string; ten: string; mon: string | null; ghi?: string };
function DsVpCho({ ds, dangMo, onMo }: { ds: VpCho[]; dangMo: number | null; onMo: (v: VpCho, nut: HTMLElement) => void }) {
  return (
    <ul className="m-0 grid list-none gap-px p-0">
      {ds.map((v) => (
        <li key={v.id}>
          <button type="button" aria-expanded={dangMo === v.id} aria-label={t('{ten} {ngay}: xem mô tả và tệp', { ten: v.ten, ngay: ngayNgan(v.ngay) })}
            onClick={(e) => { e.stopPropagation(); onMo(v, e.currentTarget); }}
            className={`group -ml-1 inline-flex min-h-6 max-w-full cursor-pointer flex-wrap items-center gap-x-1.5 rounded border-0 px-1 text-left text-[13px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--accent)] max-sm:min-h-11 ${v.ghi ? 'text-dim' : 'text-[color:var(--text)]'} ${dangMo === v.id ? 'bg-[color-mix(in_srgb,var(--accent)_22%,transparent)]' : 'bg-transparent hover:bg-[color-mix(in_srgb,var(--accent)_22%,transparent)]'}`}>
            <span className="shrink-0 text-xs tabular-nums text-dim">{ngayNgan(v.ngay).slice(0, 5)}</span>
            <span className="min-w-0 decoration-[color:var(--accent)] underline-offset-[3px] group-hover:underline">{v.ten}</span>
            {v.mon && <span className="inline-flex gap-[3px]">{v.mon.split(' ').map((m) => <span key={m} className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded px-[3px] text-xs font-bold" style={{ background: 'rgb(var(--muted-bg-rgb))' }}>{m}</span>)}</span>}
            {v.ghi && <span className="text-xs text-dim">· <span aria-hidden className="text-ok">✓</span> {v.ghi}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * DÒNG "CHỜ QUYẾT" (v42 a1): Học viên · "n vi phạm chờ quyết · m đã ghi nhận trong 2 tuần" + danh sách + câu luật · Hạn · Chỉ ghi nhận / Xử lý.
 * Bấm dòng → panel việc "Vi phạm · {em}" tại chỗ (`onMo`). `luat`: 'phai' (đủ 3 / 2 tuần) · 'phai-khac' (bắt buộc vì lý do khác) — đỏ, không Chỉ ghi nhận · 'them1' (vàng).
 */
export function DongCho({ id, ten, hv, cho, ghi, luat, phu, han, homNay, nut, lam, mo, onMo, dangMoVp, onMoVp, cuoi }: {
  id: string; ten: string; hv: ReactNode; cho: VpCho[]; ghi: VpCho[]; luat: 'phai' | 'phai-khac' | 'them1' | null; phu?: ReactNode; han: string | null; homNay: string;
  nut: ReactNode; lam: boolean; mo: boolean; onMo: (() => void) | null; dangMoVp: number | null; onMoVp: (v: VpCho, nut: HTMLElement) => void; cuoi?: ReactNode;
}) {
  return (
    <div id={id} className="scroll-mt-24 border-t first:border-t-0" style={VIEN}>
      <div {...dongBam(onMo, t('Mở việc Vi phạm · {ten}', { ten }))}
        className={`grid min-h-14 grid-cols-[minmax(0,1fr)_max-content] gap-x-3 gap-y-2 px-4 py-2.5 max-sm:px-3 [@container(min-width:640px)]:items-baseline [@container(min-width:640px)]:gap-x-4 ${lam ? LUOI_CHO_LAM : LUOI_CHO} ${onMo ? 'cursor-pointer hover:bg-[color:var(--accent-soft)]' : ''} ${mo ? 'shadow-[inset_3px_0_0_var(--accent)]' : ''}`}>
        <span className="col-start-1 row-start-1 min-w-0">{hv}</span>
        <span className="col-span-2 row-start-2 grid min-w-0 gap-0.5 [@container(min-width:640px)]:col-span-1 [@container(min-width:640px)]:col-start-2 [@container(min-width:640px)]:row-start-1">
          <span className="text-xs font-semibold text-faint">{t('{n} vi phạm chờ quyết', { n: cho.length })}{ghi.length > 0 && ` · ${t('{n} đã ghi nhận trong 2 tuần', { n: ghi.length })}`}</span>
          <DsVpCho ds={[...cho, ...ghi]} dangMo={dangMoVp} onMo={onMoVp} />
          {luat === 'phai' && <span className="mt-1 text-[13px] font-semibold text-late">{t('3 vi phạm trong 2 tuần — phải xử lý')}</span>}
          {luat === 'phai-khac' && <span className="mt-1 text-[13px] font-semibold text-late">{t('Phải xử lý')}</span>}
          {luat === 'them1' && <span className="mt-1 text-[13px] font-semibold text-soon">{t('Thêm 1 vi phạm trong 2 tuần → phải xử lý')}</span>}
          {phu}
        </span>
        <span className="col-start-2 row-start-1 justify-self-end text-right [@container(min-width:640px)]:col-start-3">
          {han ? <><span className="mr-1.5 text-xs font-semibold text-faint [@container(min-width:640px)]:hidden">{t('Hạn')}</span><HanO han={han} homNay={homNay} /></> : <span className="text-[13px] text-faint">–</span>}
        </span>
        {lam && <span className="col-span-2 row-start-3 flex justify-end gap-2 self-center max-sm:[&>.btn]:flex-1 max-sm:[&>.btn]:justify-center [@container(min-width:640px)]:col-span-1 [@container(min-width:640px)]:col-start-4 [@container(min-width:640px)]:row-start-1">{nut}</span>}
      </div>
      {cuoi}
    </div>
  );
}

/** Dòng em có lần xử lý đang đi (nhóm "Đang xử lý" / "Chờ bạn …"): ô Học viên đứng cả dòng, các lần (`DongYt31`) xếp dọc — GIỮ cột cũ. */
export function DongDang({ id, hv, mo, children, cuoi }: { id: string; hv: ReactNode; mo: boolean; children: ReactNode; cuoi?: ReactNode }) {
  return (
    <div id={id} className={`scroll-mt-24 border-t first:border-t-0 ${mo ? 'shadow-[inset_3px_0_0_var(--accent)]' : ''}`} style={VIEN}>
      <div className="[@container(min-width:900px)]:grid [@container(min-width:900px)]:grid-cols-[200px_minmax(0,1fr)]">
        <div className="min-w-0 px-4 pt-3 max-sm:px-3 [@container(min-width:900px)]:pb-3">{hv}</div>
        <div className="min-w-0 [container-type:inline-size]">{children}</div>
      </div>
      {cuoi}
    </div>
  );
}

/** Dòng "Các HV khác" (v42 a1): Học viên | lần gần nhất · kết quả (em chưa có gì: "Chưa có vi phạm"). Không cột Hạn, không bước. */
export function DongKhac({ id, hv, gan, kq, mo, cuoi }: { id: string; hv: ReactNode; gan: ReactNode | null; kq?: ReactNode; mo: boolean; cuoi?: ReactNode }) {
  return (
    <div id={id} className={`scroll-mt-24 border-t first:border-t-0 ${mo ? 'shadow-[inset_3px_0_0_var(--accent)]' : ''}`} style={VIEN}>
      <div className="grid min-h-12 gap-x-4 gap-y-1.5 px-4 py-2 max-sm:px-3 [@container(min-width:640px)]:grid-cols-[200px_minmax(0,1fr)] [@container(min-width:640px)]:items-baseline">
        <span className="min-w-0">{hv}</span>
        {gan ? <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[13px]"><span className="text-dim">{gan}</span>{kq && <span className="text-[color:var(--text)]">{kq}</span>}</span>
          : <span className="text-[13px] text-faint">{t('Chưa có vi phạm')}</span>}
      </div>
      {cuoi}
    </div>
  );
}

/** Lịch sử mở dưới dòng em (≥ 640: thẳng cột Vi phạm). */
export function KhungLsEm({ children }: { children: ReactNode }) {
  return <div className="border-t border-dashed px-4 pb-3.5 pt-1 max-sm:px-3 [@container(min-width:640px)]:pl-[232px]" style={{ ...VIEN, background: 'var(--surface)' }}>{children}</div>;
}

/** Chip loại lượt Tình hình: "Báo tình hình" (GV → TVV) · "TVV hỏi" (TVV → GVCN) — chữ + nền, không chỉ màu. */
export function ChipLuot({ hoi }: { hoi: boolean }) {
  return (
    <span className={`inline-flex h-5 items-center whitespace-nowrap rounded border px-[7px] text-xs font-semibold ${hoi ? 'border-[color:var(--line-strong)] bg-doing-bg text-doing' : 'border-[color:var(--accent)] bg-[color:var(--accent-soft)] text-[color:var(--accent-strong)]'}`}>
      {hoi ? t('TVV hỏi') : t('Báo tình hình')}
    </span>
  );
}

const LUOI_TH = '[@container(min-width:640px)]:grid-cols-[200px_minmax(0,1fr)_260px]';
/** Dòng một lượt (Tình hình · SOS) — v42 b1: Học viên | chip + nội dung + người · ngày | kết quả / nút / hạn. `duoi`: khối mở dưới dòng (tuyến SOS). */
export function DongLuot({ ten, giua, phai, mo = false, duoi }: { ten: ReactNode; giua: ReactNode; phai: ReactNode; mo?: boolean; duoi?: ReactNode }) {
  return (
    <div className="border-t first:border-t-0" style={VIEN}>
      <div className={`grid min-h-14 gap-x-4 gap-y-2 px-4 py-2.5 max-sm:px-3 [@container(min-width:640px)]:items-baseline ${LUOI_TH} ${mo ? 'shadow-[inset_0_-2px_0_var(--accent)]' : ''}`}>
        <span className="min-w-0 text-[14px] font-bold">{ten}</span>
        <span className="flex min-w-0 flex-col items-start gap-1">{giua}</span>
        <span className="flex min-w-0 flex-col items-stretch gap-1.5 text-[13px]">{phai}</span>
      </div>
      {duoi}
    </div>
  );
}

/** Dòng SOS: "SOS n · MTx" + "đang ở {bước} · {người}" (xong: "✓ xong dd/mm") + "Mở tuyến" — mở khối Tuyến ngay dưới (tải khi mở). */
export function DongSos({ ten, chip, tom }: { ten: ReactNode; chip: ReactNode; tom: TomTuyen }) {
  const [mo, setMo] = useState(false);
  const o = tom.dangO;
  return (
    <DongLuot ten={ten} mo={mo}
      giua={<>{chip}<span className="text-[14px] text-[color:var(--text)]">{tom.ketThuc
        ? <><span aria-hidden className="text-ok">✓ </span>{tom.ketThucLuc ? t('xong {ngay}', { ngay: ngayNgan(tom.ketThucLuc).slice(0, 5) }) : t('xong')}</>
        : o ? <>{t('đang ở')} <b className="font-semibold">{dich(buocNgan(o.ten))}</b>{(o.laToi || o.nguoi) && <> · {o.laToi ? <b className="font-bold">{t('Bạn')}</b> : o.nguoi}</>}</> : null}</span></>}
      phai={<button type="button" aria-expanded={mo} className="link min-h-6 self-start appearance-none border-0 bg-transparent p-0 text-left text-[13px] font-semibold max-sm:min-h-11" onClick={() => setMo((x) => !x)}>{t('Mở tuyến')}</button>}
      duoi={mo && <div className="border-t px-4 pb-3.5 pt-2.5 max-sm:px-2.5" style={{ ...VIEN, background: 'color-mix(in srgb, var(--accent-soft) 38%, var(--surface))' }}><TuyenTaiHs loai={tom.loai} khoa={tom.khoa} /></div>} />
  );
}
