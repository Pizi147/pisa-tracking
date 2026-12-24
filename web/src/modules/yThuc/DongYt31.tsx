import { useContext, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { buocNgan, mucHan, ngayNgan, type BadgeTab } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { Bang } from '../../ui/Bang.tsx';
import { ChuoiCham, MoViecBuoc } from './KhoiTuyen.tsx';
import type { EmTuyen } from './moBuocChung.ts';
import { moDuocBuoc } from './viecCuaBuoc.ts';
import { HanTomTuyen, TuyenTaiHs } from './DongTuyenHs.tsx';
import type { DongThoiGianYt, TomTuyen } from './kieu.ts';
import { gioNayCua } from '../../lib/dongHo.ts';

/*
 * ĐB-1 (mockup `thiet-ke/v31/dong-bo.html` b1–b6, a1 · a2b — chủ SP duyệt 02/12, N115 + N116): MỘT kiểu dòng Ý thức cho hồ sơ HV (và hồ sơ lớp — PR sau):
 *   Ngày · Vi phạm (nhãn nhóm · n, mỗi vi phạm một dòng, bấm → mô tả + tệp + Sửa · Xoá) · Đã xử lý (bậc · người) ·
 *   Bước đang làm (chuỗi chấm + tên bước — bấm mở panel việc 60 % — · người · "+n bước") · Hạn · ˅ (bấm dòng bung khối Tuyến ngay dưới).
 * Bảng Lịch sử vi phạm 4 cột (Ngày · Vi phạm · Kết quả · Trao đổi với PH — v42 a8) dùng chung hồ sơ lớp / HV.
 */

/** Lưới cột (Tailwind cần thấy đủ tên lớp): ≥ 720 px khung — hồ sơ HV có cột Ngày; < 720 xếp dọc. */
const LUOI_NGAY = '[@container(min-width:720px)]:grid-cols-[110px_minmax(0,3.4fr)_minmax(0,2.8fr)_minmax(0,3.4fr)_96px_20px]';
const LUOI = '[@container(min-width:720px)]:grid-cols-[minmax(0,3.4fr)_minmax(0,2.8fr)_minmax(0,3.4fr)_96px_20px]';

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
/** Tên bấm được: gạch chân mờ sẵn, rê / focus thì rõ (mockup v44 `.mo-lan`). */
export const MO_LAN = 'underline decoration-[color:var(--line-strong)] decoration-1 underline-offset-4';
/** N313 ②: lần đã thu hồi — một kiểu ở mọi danh sách: chữ mờ gạch chân mờ, bấm mở lần xử lý + Khôi phục cạnh bên khi được (người chỉ xem: không nút). */
export const DaThuHoi = ({ onMo, khoiPhuc }: { onMo: () => void; khoiPhuc?: ReactNode }) => (
  <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
    <button type="button" className={`appearance-none border-0 bg-transparent p-0 text-left text-[13px] text-faint max-sm:min-h-11 ${MO_LAN}`} onClick={onMo}>{t('Đã thu hồi')}</button>{khoiPhuc}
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
const KEP = <svg aria-hidden viewBox="0 0 16 16" className="h-[13px] w-[13px] shrink-0 fill-none stroke-current text-dim" strokeWidth={1.5}><path d="M10.5 4.5l-5 5a1.6 1.6 0 0 0 2.3 2.3l5.4-5.4a3 3 0 0 0-4.3-4.3L3.4 7.6a4.3 4.3 0 0 0 6.1 6.1l4-4" /></svg>;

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
                  className={`group -ml-1 inline-flex min-h-6 max-w-full cursor-pointer items-center gap-1.5 whitespace-nowrap rounded border-0 px-1 text-left text-[13px] font-medium ${g.nhat ? 'text-faint' : 'text-[color:var(--text)]'} focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--accent)] max-sm:min-h-11 ${dangMo === v.id ? `${VP_NEN} shadow-[inset_0_0_0_1px_var(--accent)]` : v.vua ? VP_NEN : `bg-transparent ${VP_HOVER}`}`}>
                  {!boNgay && <span className={`shrink-0 text-xs font-medium tabular-nums ${g.nhat ? 'text-faint' : 'text-dim'}`}>{ngayNgan(v.ngay).slice(0, 5)}</span>}
                  <span className="min-w-0 truncate" title={v.ten}><span className={`${MO_LAN} group-hover:decoration-current group-focus-visible:decoration-current`}>{v.ten}</span></span>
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

/** Ô ĐÃ XỬ LÝ: nhãn GVCN / TVV thẳng cột (40 px) + nội dung; dòng không nhãn (bậc · người, PR-D) đứng sát mép cột. */
export function ODaXuLy31({ dong }: { dong: { nhan?: string; chu: ReactNode }[] }) {
  if (!dong.length) return <span className="text-[13px] text-faint">–</span>;
  return (
    <span className="grid min-w-0 gap-0.5">
      {dong.map((x) => !x.nhan ? <span key="" className="min-w-0 text-[13px] text-[color:var(--text)]">{x.chu}</span> : <span key={x.nhan} className="grid grid-cols-[40px_minmax(0,1fr)] items-baseline text-[13px] text-[color:var(--text)]"><span className="text-xs font-semibold text-faint">{x.nhan}</span><span className="min-w-0">{x.chu}</span></span>)}
    </span>
  );
}

/** Bậc + người (ô Đã xử lý PR-D, cột Kết quả). */
export const BacNguoi = ({ bac, onMo, children }: { bac?: string | null; onMo?: () => void; children: ReactNode }) => (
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

/**
 * Ô BƯỚC ĐANG LÀM: chuỗi chấm · tên bước ngắn (nút gạch chân → panel việc khi người xem mở được: `MoViecBuoc` / `moRieng`) · người ("Bạn" đậm); nhiều bước cùng lúc: "+n bước" cạnh chuỗi chấm, tên bước đầu xuống dòng (v44) — `mot`: một hàng (dòng SOS).
 * Tuyến đã xong: "Xong {ngày}". Không mở được → tên là chữ thường (bấm dòng vẫn bung Tuyến).
 */
export function OBuoc31({ tom, moRieng, mot = false }: { tom: TomTuyen; mot?: boolean; /** Mở dự phòng theo quyền ở hồ sơ (panel việc v30 dựng từ bước — `viecCuaBuoc`) khi việc không trong danh sách người xem. */ moRieng?: (v: { loai: string; id: number; han?: string | null }, em?: EmTuyen) => (() => void) | null }) {
  const moViec = useContext(MoViecBuoc);
  if (tom.ketThuc) return <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><ChuoiCham chuoi={tom.chuoi} /><span className="text-[13px] text-dim">{tom.ketThucLuc ? `${t('Xong')} ${ngayNgan(tom.ketThucLuc)}` : t('Xong')}</span></span>;
  const o = tom.dangO;
  const em = { id: tom.em, ten: '', lop: null };   // KC-3: HV của tuyến — nơi mở tự điền tên
  const mo = o?.viec && moDuocBuoc(o) ? moViec?.(o.viec, em) ?? moRieng?.({ ...o.viec, han: o.han }, em) ?? null : null;   // XM: như bước Tuyến — ngoài quyền xem thì chữ thường
  const ten = o ? dich(buocNgan(o.ten)) : '';
  const them = tom.soDang > 1 ? <span className="whitespace-nowrap text-xs text-dim">{t('+{n} bước', { n: tom.soDang - 1 })}</span> : null;
  return (
    /* N126 ⑤: chấm + tên bước luôn cùng dòng đầu (cột hẹp 1280 trước đẩy tên xuống dưới chấm → lệch đường chữ với cột khác); phần dài tự xuống dòng trong khối tên. */
    <span className={`flex min-w-0 items-baseline gap-x-2.5 ${them && !mot ? 'flex-wrap' : ''}`}>
      <span className="inline-flex shrink-0 items-baseline gap-x-2"><ChuoiCham chuoi={tom.chuoi} />{!mot && them}</span>
      {o && (
        <span className={`inline-flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-sm ${them && !mot ? 'basis-full' : ''}`}>
          {mo ? <button type="button" className="link min-h-6 appearance-none border-0 bg-transparent p-0 text-left text-sm font-semibold underline decoration-1 underline-offset-[3px] max-sm:min-h-11" onClick={(e) => { e.stopPropagation(); mo(); }}>{ten}</button>
            : <span className="font-semibold text-[color:var(--text)]">{ten}</span>}
          {(o.laToi || o.nguoi) && <span className="whitespace-nowrap text-dim">{o.laToi ? <b className="font-bold text-[color:var(--text)]">{t('Bạn')}</b> : o.nguoi}</span>}
          {mot && them}
        </span>
      )}
    </span>
  );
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
      {mo ? <button type="button" className="link min-h-6 justify-self-start appearance-none border-0 bg-transparent p-0 text-left text-[13px] font-semibold underline decoration-1 underline-offset-[3px] max-sm:min-h-11" onClick={(e) => { e.stopPropagation(); mo(); }}>{ten}</button>
        : <span className="font-semibold text-[color:var(--text)]">{ten}</span>}
      <span className="text-dim">{o.laToi ? <b className="font-bold text-[color:var(--text)]">{t('Bạn')}</b> : o.nguoi}{tom.soDang > 1 && <>{(o.laToi || o.nguoi) && ' · '}{t('+{n} bước', { n: tom.soDang - 1 })}</>}</span>
    </span>
  );
}

const CHEV = (mo: boolean) => <svg aria-hidden viewBox="0 0 12 12" className="h-3.5 w-3.5 fill-none stroke-current text-faint" strokeWidth={1.6}><path d={mo ? 'M3 7.5L6 4.5 9 7.5' : 'M3 4.5L6 7.5 9 4.5'} /></svg>;
/** Bấm vào nút / link bên trong dòng không bung dòng. */
const tuNut = (e: MouseEvent | KeyboardEvent) => !!(e.target as HTMLElement).closest('button, a, input, select, textarea, [role=dialog]') && e.target !== e.currentTarget;

/**
 * MỘT DÒNG Ý THỨC (v31 `.lan31`): bấm dòng (hoặc Enter / Space) → khối Tuyến ngay dưới (tải khi mở). `tom` null → dòng không có tuyến (không ˅).
 * `cuoi`: nội dung thêm dưới khay Tuyến (vd nút Đã xem của vi phạm chưa có việc).
 */
export function DongYt31({ ngayO, vanDe, daXuLy, buoc, tom, chon = false, cuoi }: {
  ngayO?: ReactNode; vanDe: ReactNode; daXuLy: ReactNode; buoc: ReactNode; tom: TomTuyen | null; chon?: boolean; cuoi?: ReactNode;
}) {
  const [mo, setMo] = useState(false);
  const bat = (e: MouseEvent | KeyboardEvent) => { if (!tom || tuNut(e)) return; if ('key' in e) { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); } setMo((x) => !x); };
  return (
    <div className="border-t first:border-t-0" style={{ borderColor: 'var(--line)' }}>
      <div role={tom ? 'button' : undefined} tabIndex={tom ? 0 : undefined} aria-expanded={tom ? mo : undefined} onClick={bat} onKeyDown={bat}
        className={`relative grid min-h-14 grid-cols-[minmax(0,1fr)_max-content] gap-x-3 gap-y-1 px-4 py-2.5 max-sm:px-3 ${ngayO !== undefined ? LUOI_NGAY : LUOI} [@container(min-width:720px)]:items-baseline [@container(min-width:720px)]:gap-x-4 ${tom ? 'cursor-pointer hover:bg-[color:var(--accent-soft)]' : ''} ${mo ? 'shadow-[inset_0_-2px_0_var(--accent)]' : ''} ${chon ? 'bg-[color:var(--accent-soft)] shadow-[inset_3px_0_0_var(--accent)]' : ''}`}>
        {/* < 720 px (v31 b6): Ngày · (Vi phạm | Hạn) · Đã xử lý · Bước — hạn ở góc phải ngang Vi phạm; ≥ 720: một hàng theo cột. */}
        {ngayO !== undefined && <span className={`col-span-2 whitespace-nowrap pt-0.5 text-[13px] font-medium tabular-nums text-dim [@container(min-width:720px)]:col-span-1`}>{ngayO}</span>}
        <span className={`col-start-1 min-w-0 pt-0.5 ${ngayO !== undefined ? 'row-start-2' : 'row-start-1'} [@container(min-width:720px)]:col-start-auto [@container(min-width:720px)]:row-start-auto`}>{vanDe}</span>
        <span className={`col-span-2 min-w-0 pt-0.5 ${ngayO !== undefined ? 'row-start-3' : 'row-start-2'} [@container(min-width:720px)]:col-start-auto [@container(min-width:720px)]:row-start-auto [@container(min-width:720px)]:col-span-1`}>{daXuLy}</span>
        <span className={`col-span-2 min-w-0 ${ngayO !== undefined ? 'row-start-4' : 'row-start-3'} [@container(min-width:720px)]:col-start-auto [@container(min-width:720px)]:row-start-auto [@container(min-width:720px)]:col-span-1`}>{buoc}</span>
        <span className={`col-start-2 justify-self-end pt-0.5 ${ngayO !== undefined ? 'row-start-2' : 'row-start-1'} [@container(min-width:720px)]:col-start-auto [@container(min-width:720px)]:row-start-auto`}>{tom?.dangO && (tom.dangO.han || tom.dangO.khan) ? <HanTomTuyen tom={tom} /> : <span className="text-[13px] text-faint">–</span>}</span>
        <span className={`hidden self-start pt-1 [@container(min-width:720px)]:grid [@container(min-width:720px)]:place-items-center`}>{tom && CHEV(mo)}</span>
      </div>
      {mo && tom && <div className="border-t px-4 pb-3.5 pt-2.5 max-sm:px-2.5" style={{ borderColor: 'var(--line)', background: 'color-mix(in srgb, var(--accent-soft) 38%, var(--surface))' }}><TuyenTaiHs loai={tom.loai} khoa={tom.khoa} /></div>}
      {cuoi}
    </div>
  );
}

/** Đầu cột (ẩn < 720 px khung). `cot`: tên cột 2 · 3 (bảng Tình hình khác bảng Vi phạm). */
export function DauCot31({ ngayO = false, cot = [t('Vi phạm'), t('Đã xử lý')] }: { ngayO?: boolean; cot?: [string, string] }) {
  return (
    <div aria-hidden className={`hidden px-4 pb-1 text-xs font-semibold text-faint ${ngayO ? LUOI_NGAY : LUOI} [@container(min-width:720px)]:grid [@container(min-width:720px)]:gap-x-4`}>
      {ngayO && <span>{t('Ngày')}</span>}<span>{cot[0]}</span><span>{cot[1]}</span><span>{t('Bước đang làm')}</span><span className="justify-self-end">{t('Hạn')}</span><span />
    </div>
  );
}

/**
 * DÒNG MỘT LƯỢT PHỐI HỢP SOS (v31 b2 / b3): lượt · chip SOS · chuỗi chấm + bước (tên mở panel) · hạn · ˅ → khối Tuyến Phối hợp (việc chính SOS · {HV}, "+ Thêm việc con" ở panel việc chính — N91).
 */
export function DongLuot31({ ten, tom }: { ten: ReactNode; tom: TomTuyen }) {
  const [mo, setMo] = useState(false);
  const bat = (e: MouseEvent | KeyboardEvent) => { if (tuNut(e)) return; if ('key' in e) { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); } setMo((x) => !x); };
  return (
    <div className="border-t" style={{ borderColor: 'var(--line)' }}>
      <div role="button" tabIndex={0} aria-expanded={mo} onClick={bat} onKeyDown={bat}
        className={`grid min-h-12 cursor-pointer grid-cols-[minmax(0,1fr)_auto_16px] items-baseline gap-x-4 gap-y-1 px-4 py-2 hover:bg-[color:var(--accent-soft)] max-sm:px-3 sm:grid-cols-[180px_minmax(0,1fr)_auto_20px] ${mo ? 'shadow-[inset_0_-2px_0_var(--accent)]' : ''}`}>
        <span className="min-w-0 text-sm font-semibold text-[color:var(--text)]">{ten}</span>
        <span className="col-span-3 min-w-0 max-sm:row-start-2 sm:col-span-1"><OBuoc31 tom={tom} mot /></span>
        <span className="max-sm:col-start-2 max-sm:row-start-1"><HanTomTuyen tom={tom} /></span>
        <span className="grid place-items-center self-start pt-0.5 max-sm:col-start-3 max-sm:row-start-1">{CHEV(mo)}</span>
      </div>
      {mo && <div className="border-t px-4 pb-3.5 pt-2.5 max-sm:px-2.5" style={{ borderColor: 'var(--line)', background: 'color-mix(in srgb, var(--accent-soft) 38%, var(--surface))' }}><TuyenTaiHs loai={tom.loai} khoa={tom.khoa} /></div>}
    </div>
  );
}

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
