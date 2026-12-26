import { useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { buocNgan, mucHan, ngayNgan } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { TuyenTaiHs } from './DongTuyenHs.tsx';
import type { TomTuyen } from './kieu.ts';
import { NhanDeXuat } from './DongViPham.tsx';
import { gioNayCua } from '../../lib/dongHo.ts';
import { DauQuaHan, GioHan, LOP_MUC_HAN } from '../../ui/Nhan.tsx';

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
      <div className="overflow-hidden rounded-khung border [container-type:inline-size]" style={{ ...VIEN, background: 'var(--surface)' }}>{dauCot}{children}</div>
    </section>
  );
}

/** Hạn dd/mm/yy: màu `LOP_MUC_HAN` theo `mucHan`; quá hạn thêm ⚠ trước ngày (so-tay B27 · chủ SP 16/12), không "Quá hạn n ngày". */
export function HanO({ han, gio, homNay }: { han: string; gio?: string | null; homNay: string }) {
  const m = mucHan(han, homNay, gio, gioNayCua(homNay));
  return <span className={`inline-flex whitespace-nowrap text-left text-[13px] tabular-nums ${LOP_MUC_HAN[m]}`}>{m === 'qua' && <DauQuaHan />}<span>{ngayNgan(han)}<GioHan gio={gio} /></span></span>;
}

/** Đầu cột nhóm "Chờ quyết" (≥ 640 px khung). Cột tên 260 px, khung hẹp co về 200 — mọi nhóm của tab dùng CÙNG công thức để thẳng cột. `lam`: người xem có nút Chỉ ghi nhận / Xử lý. */
const LUOI_CHO = '[@container(min-width:640px)]:grid-cols-[clamp(200px,22cqw,260px)_minmax(0,1fr)_96px]';
const LUOI_CHO_LAM = '[@container(min-width:640px)]:grid-cols-[clamp(200px,22cqw,260px)_minmax(0,1fr)_96px_220px]';
export function DauCotCho({ lam }: { lam: boolean }) {
  return (
    <div aria-hidden className={`hidden gap-x-4 border-b px-4 pb-1.5 pt-2 text-xs font-semibold text-faint [@container(min-width:640px)]:grid ${lam ? LUOI_CHO_LAM : LUOI_CHO}`} style={VIEN}>
      <span>{t('Học viên')}</span><span>{t('Vi phạm chờ xử lý')}</span><span className="text-right">{t('Hạn')}</span>{lam && <span />}
    </div>
  );
}

/** Một vi phạm trong dòng chờ quyết: ngày · loại · môn; `ghi` = đã ghi nhận trong 2 tuần (mờ, "· ✓ Đã ghi nhận"). Bấm → hộp mô tả + tệp (nơi gọi). */
export type VpCho = { id: number; ngay: string; ten: string; mon: string | null; ghi?: string; deXuat?: boolean };
function DsVpCho({ ds, dangMo, onMo }: { ds: VpCho[]; dangMo: number | null; onMo: (v: VpCho, nut: HTMLElement) => void }) {
  return (
    <ul className="m-0 grid list-none gap-px p-0">
      {ds.map((v) => (
        <li key={v.id}>
          <button type="button" aria-expanded={dangMo === v.id} aria-label={t('{ten} {ngay}: xem mô tả và tệp', { ten: v.ten, ngay: ngayNgan(v.ngay) })}
            onClick={(e) => { e.stopPropagation(); onMo(v, e.currentTarget); }}
            className={`tai-cho -ml-1 inline-flex min-h-6 max-w-full cursor-pointer flex-wrap items-center gap-x-1.5 rounded border-0 px-1 text-left text-[13px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--accent)] max-sm:min-h-11 ${v.ghi ? 'text-dim' : 'text-[color:var(--text)]'} ${dangMo === v.id ? 'bg-[color-mix(in_srgb,var(--accent)_22%,transparent)]' : 'bg-transparent hover:bg-[color-mix(in_srgb,var(--accent)_22%,transparent)]'}`}>
            <span className="shrink-0 text-xs tabular-nums text-dim">{ngayNgan(v.ngay).slice(0, 5)}</span>
            <span className="min-w-0">{v.ten}</span>
            {v.mon && <span className="inline-flex gap-[3px]">{v.mon.split(' ').map((m) => <span key={m} className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded px-[3px] text-xs font-bold" style={{ background: 'rgb(var(--muted-bg-rgb))' }}>{m}</span>)}</span>}
            {v.ghi && <span className="text-xs text-dim">· <span aria-hidden className="text-ok">✓</span> {v.ghi}</span>}
            {v.deXuat && <NhanDeXuat />}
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
  id: string; ten: string; hv: ReactNode; cho: VpCho[]; ghi: VpCho[]; luat: LuatCho; phu?: ReactNode; han: string | null; homNay: string;
  nut: ReactNode; lam: boolean; mo: boolean; onMo: (() => void) | null; dangMoVp: number | null; onMoVp: (v: VpCho, nut: HTMLElement) => void; cuoi?: ReactNode;
}) {
  return (
    <div id={id} className="scroll-mt-24 border-t first:border-t-0" style={VIEN}>
      <div {...dongBam(onMo, t('Mở việc Vi phạm · {ten}', { ten }))}
        className={`grid min-h-14 grid-cols-[minmax(0,1fr)_max-content] gap-x-3 gap-y-2 px-4 py-2.5 max-sm:px-3 [@container(min-width:640px)]:items-baseline [@container(min-width:640px)]:gap-x-4 ${lam ? LUOI_CHO_LAM : LUOI_CHO} ${onMo ? 'cursor-pointer hover:bg-[color:var(--accent-soft)]' : ''} ${mo ? 'shadow-[inset_3px_0_0_var(--accent)]' : ''}`}>
        <span className="col-start-1 row-start-1 min-w-0">{hv}</span>
        <span className="col-span-2 row-start-2 grid min-w-0 gap-0.5 [@container(min-width:640px)]:col-span-1 [@container(min-width:640px)]:col-start-2 [@container(min-width:640px)]:row-start-1">
          {(cho.length !== 1 || ghi.length > 0) && <span className="text-xs font-semibold text-faint">{[cho.length !== 1 && t('{n} vi phạm chờ xử lý', { n: cho.length }), ghi.length > 0 && t('{n} đã ghi nhận trong 2 tuần', { n: ghi.length })].filter(Boolean).join(' · ')}</span>}
          <DsVpCho ds={[...cho, ...ghi]} dangMo={dangMoVp} onMo={onMoVp} />
          <CauLuat luat={luat} />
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

/** Câu luật 3 vi phạm / 2 tuần dưới danh sách vi phạm chờ quyết. */
export type LuatCho = 'phai' | 'phai-khac' | 'them1' | null;
export const CauLuat = ({ luat }: { luat: LuatCho }) => !luat ? null : (
  <span className={`mt-1 text-[13px] font-semibold ${luat === 'them1' ? 'text-soon' : 'text-late'}`}>
    {luat === 'phai' ? t('3 vi phạm trong 2 tuần — phải xử lý') : luat === 'phai-khac' ? t('Phải xử lý') : t('Thêm 1 vi phạm trong 2 tuần → phải xử lý')}
  </span>
);

const LUOI_DANG = 'grid-cols-[minmax(0,1fr)] [@container(min-width:640px)]:grid-cols-[calc(16px+clamp(200px,22cqw,260px))_minmax(0,1fr)]';
const LUOI_KHOI = 'grid-cols-[minmax(0,1fr)] [@container(min-width:640px)]:grid-cols-[minmax(0,1fr)_96px_220px]';
/** Đầu cột "Vi phạm đang chờ" (mockup v44 D6) — thẳng cột với nhóm "Chờ bạn quyết". */
export const DauCotDang = () => (
  <div aria-hidden className={`hidden gap-x-4 border-b px-4 pb-1.5 pt-2 text-xs font-semibold text-faint [@container(min-width:640px)]:grid ${LUOI_CHO_LAM}`} style={VIEN}>
    <span>{t('Học viên')}</span><span>{t('Vi phạm')}</span><span className="text-right">{t('Hạn')}</span><span>{t('Bước đang làm')}</span>
  </div>
);

/** Một khối của dòng: một lần xử lý (bấm → panel của lần, có Tuyến), hoặc các vi phạm ghi nhận / nhắc nhở (không hạn, không bước). */
export type KhoiCho = { key: string; vp: ReactNode; han: string | null; gio?: string | null; buoc: ReactNode | null; onMo: (() => void) | null; cuoi?: ReactNode };
/** DÒNG "VI PHẠM ĐANG CHỜ" (v44 D6): một HV một dòng, các khối xếp dọc; mọi khối không bước thì hai cột cuối ghi "–" một lần. */
export function DongDang({ id, ten, hv, khoi, homNay, mo, cuoi }: { id: string; ten: string; hv: ReactNode; khoi: KhoiCho[]; homNay: string; mo: boolean; cuoi?: ReactNode }) {
  const KHONG = <span className="text-[13px] text-faint">–</span>;
  return (
    <div id={id} className={`scroll-mt-24 border-t first:border-t-0 ${mo ? 'shadow-[inset_3px_0_0_var(--accent)]' : ''}`} style={VIEN}>
      <div className={`grid min-h-14 [@container(min-width:640px)]:items-baseline ${LUOI_DANG}`}>
        <div className="min-w-0 px-4 pt-2.5 max-sm:px-3 [@container(min-width:640px)]:pb-2.5 [@container(min-width:640px)]:pr-0">{hv}</div>
        <div className="min-w-0 py-2">
          {khoi.map((k, i) => {
            const trong = !k.buoc && i > 0;   // khối ghi nhận dưới một lần xử lý: không lặp "–"
            return (
              <div key={k.key}>
                <div {...dongBam(k.onMo, t('Mở việc Vi phạm · {ten}', { ten }))}
                  className={`grid gap-x-4 gap-y-1 px-4 py-[3px] max-sm:px-3 [@container(min-width:640px)]:items-baseline ${LUOI_KHOI} ${k.onMo ? 'cursor-pointer hover:bg-[color:var(--accent-soft)]' : ''}`}>
                  <span className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0.5">{k.vp}</span>
                  <span className="[@container(min-width:640px)]:text-right">{k.han ? <HanO han={k.han} gio={k.gio} homNay={homNay} /> : !trong && KHONG}</span>
                  <span className="min-w-0">{k.buoc ?? (!trong && KHONG)}</span>
                </div>
                {k.cuoi}
              </div>
            );
          })}
        </div>
      </div>
      {cuoi}
    </div>
  );
}

/** Dòng "Các HV khác" (v42 a1): Học viên | lần gần nhất · kết quả (em chưa có gì: "Chưa có vi phạm"). Không cột Hạn, không bước. */
export function DongKhac({ id, hv, gan, kq, mo, cuoi }: { id: string; hv: ReactNode; gan: ReactNode | null; kq?: ReactNode; mo: boolean; cuoi?: ReactNode }) {
  return (
    <div id={id} className={`scroll-mt-24 border-t first:border-t-0 ${mo ? 'shadow-[inset_3px_0_0_var(--accent)]' : ''}`} style={VIEN}>
      <div className="grid min-h-12 gap-x-4 gap-y-1.5 px-4 py-2 max-sm:px-3 [@container(min-width:640px)]:grid-cols-[clamp(200px,22cqw,260px)_minmax(0,1fr)] [@container(min-width:640px)]:items-baseline">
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
  return <div className="border-t border-dashed px-4 pb-3.5 pt-1 max-sm:px-3 [@container(min-width:640px)]:pl-[calc(32px+clamp(200px,22cqw,260px))]" style={{ ...VIEN, background: 'var(--surface)' }}>{children}</div>;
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
      phai={<button type="button" aria-expanded={mo} className="link min-h-6 self-end appearance-none border-0 bg-transparent p-0 text-right text-[13px] font-semibold max-sm:min-h-11" onClick={() => setMo((x) => !x)}>{t('Mở tuyến')}</button>}
      duoi={mo && <div className="border-t px-4 pb-3.5 pt-2.5 max-sm:px-2.5" style={{ ...VIEN, background: 'color-mix(in srgb, var(--accent-soft) 38%, var(--surface))' }}><TuyenTaiHs loai={tom.loai} khoa={tom.khoa} /></div>} />
  );
}
