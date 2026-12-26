import { MuiChev } from '../../ui/HangNhom.tsx';
import { useContext, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { buocNgan, mucHan, ngayNgan, type BadgeTab } from '@shared/domain/index.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { MoViecBuoc } from './KhoiTuyen.tsx';
import { moDuocBuoc } from './viecCuaBuoc.ts';
import type { DongThoiGianYt, TomTuyen } from './kieu.ts';
import { useKhoiPhucRut } from './khoiPhucLan.ts';
import { gioNayCua } from '../../lib/dongHo.ts';

/*
 * Mảnh dùng chung của Ý thức (mockup `thiet-ke/v31/dong-bo.html`, N115 + N116): nhãn nhóm việc chờ, ô vi phạm, ô bước và BẢNG LỊCH SỬ của hồ sơ lớp.
 * Hồ sơ HV vẽ dòng bằng `DongYtHv.tsx` (mockup v57, N373) và lấy ở đây phần không phải dòng.
 */

/** PR-D (N280 ④): nhãn nhóm của một lần xử lý đang chờ — theo việc CÒN LẠI (PTA 20/12); dùng chung hồ sơ HV / lớp. */
export const nhanLanCho = (x: Extract<DongThoiGianYt, { loai: 'xu-ly' }>): string =>
  x.status === 'da_duyet' ? t('Head đã duyệt')
    : x.status !== 'cho_duyet' && (x.baoPh?.trangThai === 'mo' || x.baoLai?.trangThai === 'mo') ? (x.hopMo ? t('Chờ báo PH, họp') : t('Chờ báo PH'))
    : x.status !== 'cho_duyet' && x.hopMo ? t('Chờ họp') : t('Chờ Head duyệt');
/** PR-D: badge tab con — số = MỌI dòng đang chờ, màu theo hạn (đỏ có quá hạn, vàng có gần hạn); không dòng nào tới hạn → null (viên mờ `so`). */
export type HanGio = { han?: string | null; gio?: string | null } | null | undefined;
export const badgeCho = (n: number, han: readonly HanGio[], homNay: string): BadgeTab | null => {
  const gioNay = gioNayCua(homNay), muc = han.map((h) => (h?.han ? mucHan(h.han, homNay, h.gio, gioNay) : 'xa'));
  const quaHan = muc.filter((m) => m === 'qua').length, ganHan = muc.filter((m) => m === 'sap').length;
  return quaHan + ganHan ? { so: n, n, quaHan, ganHan } : null;
};
/** N313 ②: lần đã thu hồi — một kiểu ở mọi danh sách: chữ mờ, bấm mở lần xử lý + Khôi phục cạnh bên khi được (người chỉ xem: không nút). */
export const DaThuHoi = ({ onMo, khoiPhuc }: { onMo: () => void; khoiPhuc?: ReactNode }) => (
  <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
    <button type="button" className={`appearance-none border-0 bg-transparent p-0 text-left text-[13px] text-faint max-sm:min-h-11 tai-cho`} onClick={onMo}>{t('Đã thu hồi')}</button>{khoiPhuc}
  </span>
);

/** Chip bậc nhỏ (bảng lịch sử, dòng): WL nền đỏ nhạt, Report trung tính — cùng màu chip mốc của thang. */
export function ChipBacNho({ nhan, onMo }: { nhan: string; /** Đợt 6: có thì chip là nút mở lần xử lý. */ onMo?: () => void }) {
  const wl = /^(WL|WARNING)/i.test(nhan);
  const lop = `inline-flex h-5 shrink-0 items-center whitespace-nowrap rounded border px-1.5 text-xs font-bold ${wl ? 'text-late' : 'text-[color:var(--text)]'}`;
  const style = wl ? { borderColor: 'rgb(var(--bad-line-rgb))', background: 'rgb(var(--bad-bg-rgb))' } : { borderColor: 'var(--line-strong)', background: 'var(--surface-2)' };
  return onMo
    ? <button type="button" className={`${lop} cursor-pointer appearance-none hover:border-[color:var(--text-dim)]`} style={style} aria-label={t('Xem lần xử lý · {nhan}', { nhan })} onClick={onMo}>{nhan}</button>
    : <span className={lop} style={style}>{nhan}</span>;
}

export const KEP = <svg aria-hidden viewBox="0 0 16 16" className="h-[13px] w-[13px] shrink-0 fill-none stroke-current text-dim" strokeWidth={1.5}><path d="M10.5 4.5l-5 5a1.6 1.6 0 0 0 2.3 2.3l5.4-5.4a3 3 0 0 0-4.3-4.3L3.4 7.6a4.3 4.3 0 0 0 6.1 6.1l4-4" /></svg>;

/** N298: kết quả Meeting CX / GĐCN của lần, ngay dưới bậc ở dòng Lịch sử. */
export const KetQuaHopDong = ({ kq }: { kq: { ngay: string | null; noiDung: string; nguoi: string | null } }) => (
  <span className="basis-full text-[13px] text-dim" title={kq.nguoi ?? undefined}>{[t('Đã họp'), kq.ngay ? ngayNgan(kq.ngay) : null].filter(Boolean).join(' ')}{kq.noiDung && `: ${kq.noiDung}`}</span>
);
/** N298: "Khôi phục" ngay ở dòng lần đã thu hồi. */
export const NutKhoiPhucLan = ({ nhan, busy, onClick }: { nhan: string; busy: boolean; onClick: () => void }) => (
  <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[26px]" disabled={busy} aria-label={t('Khôi phục lần xử lý {nhan}', { nhan })} onClick={onClick}>{t('Khôi phục')}</button>
);
/** Đợt 40b: "Khôi phục" ở dòng vi phạm máy đã rút (máy chủ cho cờ `coTheKhoiPhuc`). */
export function NutKhoiPhucRut({ id, ten, onXong }: { id: number; ten: string; onXong: () => void }) {
  const khoiPhuc = useKhoiPhucRut(onXong);
  const [busy, setBusy] = useState(false);
  return <button type="button" className="btn btn-sm min-h-[44px] shrink-0 sm:min-h-[26px]" disabled={busy} aria-label={t('Khôi phục {ten}', { ten: dich(ten) })}
    onClick={() => { setBusy(true); void khoiPhuc(id).finally(() => setBusy(false)); }}>{t('Khôi phục')}</button>;
}

/** PR-D (mockup v44 D6): ô "Bước đang làm" của bảng lớp — tên bước bấm được, dưới là người · "+n bước"; không chuỗi chấm. */
export function BuocGon({ tom }: { tom: TomTuyen }) {
  const moViec = useContext(MoViecBuoc);
  const o = tom.dangO;
  if (!o) return <span className="text-[13px] text-faint">–</span>;
  const mo = o.viec && moDuocBuoc(o) ? moViec?.(o.viec, { id: tom.em, ten: '', lop: null }) ?? null : null;
  const ten = dich(buocNgan(o.ten));
  return (
    <span className="grid min-w-0 gap-0.5 text-[13px]">
      {mo ? <button type="button" className="link min-h-6 justify-self-start appearance-none border-0 bg-transparent p-0 text-left text-[13px] font-semibold max-sm:min-h-11" onClick={(e) => { e.stopPropagation(); mo(); }}>{ten}</button>
        : <span className="font-semibold text-[color:var(--text)]">{ten}</span>}
      <span className="text-dim">{o.laToi ? <b className="font-bold text-[color:var(--text)]">{t('Bạn')}</b> : dichDu(o.nguoi)}{tom.soDang > 1 && <>{(o.laToi || o.nguoi) && ' · '}{t('+{n} bước', { n: tom.soDang - 1 })}</>}</span>
    </span>
  );
}

export const CHEV = (mo: boolean) => <MuiChev noi mo={mo} />;
/** Bấm vào nút / link bên trong dòng không bung dòng. */
export const tuNut = (e: MouseEvent | KeyboardEvent) => !!(e.target as HTMLElement).closest('button, a, input, select, textarea, [role=dialog]') && e.target !== e.currentTarget;
