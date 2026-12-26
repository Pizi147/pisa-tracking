import { MuiChev } from '../../ui/HangNhom.tsx';
import { useContext, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { buocNgan, mucHan, ngayNgan, type BadgeTab } from '@shared/domain/index.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { Bang } from '../../ui/Bang.tsx';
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

/** Một vi phạm trong ô Vi phạm. */
export type VpO = { id: number; ngay: string; ten: string; mon: string | null; soTep?: number;
  /** Vừa thao tác (vd vừa ghi Nhắc nhở) — nền nhấn tại dòng. */ vua?: boolean };
/** Một vi phạm (dòng thời gian / danh sách) → dòng ô Vi phạm: loại ngắn (nhóm) · môn L R W S G · 📎. */
const MON1: Record<string, string> = { listening: 'L', reading: 'R', writing1: 'W', writing2: 'W', writing: 'W', speaking: 'S', pronunciation: 'P', grammar: 'G', listening_speaking: 'L+S', reading_writing: 'R+W' };
/** v42 a1 → N313 ⑥: "BTVN · Nộp thiếu" (nhóm · tên); tên trùng nhóm thì chỉ nhóm. */
export const vpOCua = (v: { id: number; ngay: string; ten: string; nhom?: string | null; skill?: string | null; skills?: readonly string[]; soTep?: number }): VpO => {
  const nhom = v.nhom && dich(v.nhom);
  return { id: v.id, ngay: v.ngay, ten: v.nhom && v.ten && v.ten !== v.nhom ? `${nhom} · ${v.ten}` : nhom || v.ten, mon: [...new Set((v.skills?.length ? v.skills : v.skill ? [v.skill] : []).map((k) => MON1[k] ?? k.slice(0, 1).toUpperCase()))].join(' ') || null, soTep: v.soTep };
};
export const KEP = <svg aria-hidden viewBox="0 0 16 16" className="h-[13px] w-[13px] shrink-0 fill-none stroke-current text-dim" strokeWidth={1.5}><path d="M10.5 4.5l-5 5a1.6 1.6 0 0 0 2.3 2.3l5.4-5.4a3 3 0 0 0-4.3-4.3L3.4 7.6a4.3 4.3 0 0 0 6.1 6.1l4-4" /></svg>;

/* N126 ⑤: nền vi phạm đậm hơn nền dòng (dòng cũng sáng khi rê) — không lẫn vào nhau. Viết đủ tên lớp cho Tailwind. */
const VP_NEN = 'bg-[color-mix(in_srgb,var(--accent)_22%,transparent)]';
const VP_HOVER = 'hover:bg-[color-mix(in_srgb,var(--accent)_22%,transparent)]';
/**
 * Ô VI PHẠM (v31 a1 / b1, chủ SP 02/12 lượt 3 ý 2): nhãn nhóm · n ("Chưa xử lý" vàng); mỗi vi phạm một dòng ngày · loại · môn · 📎.
 * Bấm / Enter → hộp mô tả + tệp + Sửa · Xoá (nơi gọi — `ChiTietViPham` trong `HopNeo`). KHÔNG mở khi rê chuột: mỗi lần mở đọc chi tiết một lần (luật compute:
 * không gọi API cho từng tooltip).
 */
export function OVanDe({ nhom, dangMo, onMo, phu, ngayO }: {
  nhom: { nhan: string; chua?: boolean; /** N302 ③: đã ghi nhận / nhắc nhở, chữ mờ. */ nhat?: boolean; ds: VpO[] }[]; dangMo: number | null; onMo: (v: VpO, nut: HTMLElement) => void;
  /** Chữ ở cột Ngày: mọi vi phạm cùng ngày đó thì không ghi lại ngày. */ ngayO?: string;
  /** Chữ phụ dưới các nhóm (vd "Trong 2 tuần: n / 3" — thông tin vấn đề, không phải bước). */ phu?: ReactNode;
}) {
  const boNgay = nhom.every((g) => g.ds.every((v) => ngayNgan(v.ngay) === ngayO));   // có một ngày khác → mọi dòng ghi ngày, tên thẳng cột
  return (
    <span className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5">
      {nhom.map((g) => (
        <span key={g.nhan} className="grid grid-cols-[minmax(0,1fr)] gap-px">
          <span className={`text-xs font-semibold ${g.chua ? 'text-soon' : g.nhat ? 'text-faint' : 'text-dim'}`}>{g.nhan} · {g.ds.length}</span>
          <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-px p-0">
            {g.ds.map((v) => (
              <li key={v.id}>
                <button type="button" aria-expanded={dangMo === v.id} aria-label={t('{ten} {ngay}: xem mô tả và tệp', { ten: v.ten, ngay: ngayNgan(v.ngay) })}
                  onClick={(e) => { e.stopPropagation(); onMo(v, e.currentTarget); }}
                  /* N126 ⑤: rê / focus lộ rõ là bấm được — nền + gạch chân tên + con trỏ tay. */
                  className={`tai-cho -ml-1 inline-flex min-h-6 max-w-full cursor-pointer items-center gap-1.5 whitespace-nowrap rounded border-0 px-1 text-left text-[13px] font-medium ${g.nhat ? 'text-faint' : 'text-[color:var(--text)]'} focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--accent)] max-sm:min-h-11 ${dangMo === v.id ? `${VP_NEN} shadow-[inset_0_0_0_1px_var(--accent)]` : v.vua ? VP_NEN : `bg-transparent ${VP_HOVER}`}`}>
                  {!boNgay && <span className={`shrink-0 text-xs font-medium tabular-nums ${g.nhat ? 'text-faint' : 'text-dim'}`}>{ngayNgan(v.ngay).slice(0, 5)}</span>}
                  <span className="min-w-0 truncate" title={v.ten}>{v.ten}</span>
                  {v.mon && <span className="-ml-0.5 shrink-0">· <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded px-0.5 align-middle text-xs font-bold tabular-nums" style={{ background: 'rgb(var(--muted-bg-rgb))' }}>{v.mon}</span></span>}
                  {!!v.soTep && <span role="img" aria-label={t('có tệp')}>{KEP}</span>}
                </button>
              </li>
            ))}
          </ul>
        </span>
      ))}
      {phu}
    </span>
  );
}

/** Bậc + người (cột Kết quả). */
const BacNguoi = ({ bac, onMo, children }: { bac?: string | null; onMo?: () => void; children: ReactNode }) => (
  <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5">{bac && <ChipBacNho nhan={bac} onMo={onMo} />}{children}</span>
);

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
    onClick={() => { setBusy(true); void khoiPhuc({ id, ten }).finally(() => setBusy(false)); }}>{t('Khôi phục')}</button>;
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

/** Một dòng bảng lịch sử. `bac` = nhãn bậc (chip) trước `daXuLy`; `baoPh` = ngày đã báo PH (✓) hoặc chữ. */
export type DongLs31 = { key: string; ngay: string; viPham: ReactNode; bac?: string | null; /** Đợt 6: bấm chip bậc mở lần xử lý. */ moBac?: () => void; daXuLy: ReactNode; baoPh: { ngay: string } | string | null; vua?: boolean; /** N406 ②: vi phạm đã xoá — không tính vào "n lần". */ daXoa?: true;
  /** N126 ㉖b: dòng của lộ trình / lớp cũ — mờ + nhãn lớp dưới ngày ('' = không rõ lớp → "Lớp cũ"). */ cu?: string };

/**
 * BẢNG LỊCH SỬ VI PHẠM (v31 b1 `.ls31`): "n lần" · lọc của nơi gọi (loại · nhóm · Lộ trình | Cả lịch sử) · bảng chung `Bang` Ngày · Vi phạm · Kết quả (v42) · Trao đổi với PH (N108 — mockup ghi "Báo PH") (< 640 px: thẻ).
 */
export function BangLs31({ dong, loc, ten = t('Lịch sử vi phạm'), cot = [t('Vi phạm'), t('Kết quả')], rong = t('Chưa có vi phạm trong lịch sử.') }: { dong: DongLs31[];
  /** PR-D: bảng "Lịch sử tình hình" dùng cùng khung — tên bảng · tên cột 2, 3 · chữ rỗng. */ ten?: string; cot?: [string, string]; rong?: string; /** Lọc loại · nhóm · phạm vi (nơi gọi — giữ của web cũ). */ loc?: ReactNode }) {
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span className="text-[13px] tabular-nums text-dim">{t('{n} lần', { n: dong.filter((x) => !x.daXoa).length })}</span>
        {loc}
      </div>
      {/* Chia cột theo % (cột chữ đầu của `Bang` là cột co giãn, còn lại 240 px → lệch) · chữ xuống dòng, không "…" (PTA rà #2450). */}
      <div className="[&_col:nth-child(1)]:!w-[22%] [&_col:nth-child(2)]:!w-[28%] [&_col:nth-child(3)]:!w-[30%] [&_col:nth-child(4)]:!w-[20%] [&_table]:!min-w-0 [&_td]:!whitespace-normal [&_td]:[overflow-wrap:anywhere]">
      <Bang ten={ten} khung={false} khoa={(x) => x.key} hang={dong} lopHang={(x) => `${x.vua ? 'bg-[color:var(--accent-soft)]' : ''} ${x.cu !== undefined ? 'group' : ''}`}
        rong={{ tieuDe: rong }}  /* B1-15: bảng chỉ có vi phạm đã xong / vào lịch sử — vi phạm chờ xử lý ở khối trên */
        cot={[{ key: 'ngay', nhan: t('Ngày'), kieu: 'chu' }, { key: 'vp', nhan: cot[0], kieu: 'chu' }, { key: 'xl', nhan: cot[1], kieu: 'chu' }, { key: 'ph', nhan: t('Trao đổi với PH'), kieu: 'chu' }]}
        oCua={(x, c) => { const o = oLs(x, c.key); return x.cu === undefined ? o : c.key === 'ngay' ? <span className="grid"><span className={MO}>{o}</span><span className="text-xs text-dim">{x.cu || t('Lớp cũ')}</span></span> : <span className={MO}>{o}</span>; }} />
      </div>
    </div>
  );
}

/** N126 ㉖b: nội dung dòng lớp / lộ trình cũ mờ (nhãn lớp giữ rõ) — rê / focus vào dòng thì rõ lại (vẫn bấm được). */
const MO = 'opacity-75 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100';
function oLs(x: DongLs31, key: string): ReactNode {
  return key === 'ngay' ? <span className="whitespace-nowrap tabular-nums">{ngayNgan(x.ngay)}</span>
          : key === 'vp' ? x.viPham
          : key === 'xl' ? <BacNguoi bac={x.bac} onMo={x.moBac}>{x.daXuLy}</BacNguoi>
          : x.baoPh == null ? <span className="text-faint">–</span> : typeof x.baoPh === 'string' ? <span className="text-dim">{x.baoPh}</span>
          : <span className="tabular-nums"><span aria-hidden className="text-ok">✓ </span><span className="sr-only">{t('Đã báo PH')} </span>{ngayNgan(x.baoPh.ngay)}</span>;
}
