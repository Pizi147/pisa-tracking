import { useEffect, useState, type ReactNode } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import type { useToast } from '../../ui/Toast.tsx';
import type { ChiTietKhung } from './PanelViecLap.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { OChonThuong } from '../../ui/OChonThuong.tsx';
import { BUOC_GIO_LAP, GIO_HET_NGAY, GIO_LAP_MAC_DINH, THU_NGAN as THU_CN, cacLan, gioLuu, hanCuaLan, hanTruocBatDau, lanKe, lapDay, ngay, ngayGioHop, type HanLap, type LichLap } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * Đợt 98 (N640, mockup v83 `viec-lap.html`): các ô của VIỆC LẶP — lịch, bắt đầu, hạn tính từ lúc bắt đầu. Một bộ ô cho cả nháp (`PanelViecNhap`) và form "Sửa việc lặp" (`PanelViecLap`).
 * Phép tính ngày giờ ở `shared/domain/khungLap.ts`, máy chủ sinh việc dùng cùng hàm.
 */

const THU_DU = [t('thứ Hai'), t('thứ Ba'), t('thứ Tư'), t('thứ Năm'), t('thứ Sáu'), t('thứ Bảy'), t('Chủ nhật')];
/** `THU_CN` xếp từ Chủ nhật; ở đây thứ ISO (T2 = 1 … CN = 7). */
const thuNgan = (n: number) => THU_CN[n % 7];
const thuIso = (d: string) => ((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
/** "T2 04/01/27" của một ngày hoặc một lần "YYYY-MM-DD HH:MM". */
export const thuNgay = (lan: string) => { const d = lan.slice(0, 10); return `${thuNgan(thuIso(d))} ${ngay(d)}`; };
/** "T2 04/01/27 08:00" của một lần "YYYY-MM-DD HH:MM". */
export const thuNgayGio = (lan: string) => `${thuNgay(lan)} ${lan.slice(11)}`;
export const chuLich = (l: Pick<LichLap, 'kieu' | 'ngay'>) => (l.kieu === 'thang' ? t('Hằng tháng · ngày {n}', { n: l.ngay[0] }) : l.ngay.length === 7 ? t('Hằng ngày') : t('Hằng tuần · {thu}', { thu: l.ngay.map(thuNgan).join(', ') }));
export const chuHan = (h: HanLap) => (h.dv === 'gio' ? t('{n} giờ', { n: String(h.so).replace('.', ',') }) : t('{n} ngày, {gio}', { n: h.so, gio: h.gio ?? GIO_HET_NGAY }));

// ---------------------------------------------------------------- tạm dừng, hình

export const lamMoiDs = () => invalidate('/viec-lap$');
/** Tạm dừng / Tiếp tục một việc lặp + Hoàn tác ở thông báo. Dùng chung form này và dòng Lặp lại trong việc. */
export async function dungViecLap(toast: ReturnType<typeof useToast>, id: number, dung: boolean, dat: (k: ChiTietKhung) => void) {
  const goi = async (d: boolean, hoanTac: boolean) => { const k = await api.post<ChiTietKhung>(`/viec-lap/${id}/dung`, { dung: d, hoanTac }); dat(k); lamMoiDs(); return k; };
  const key = `viec-lap-dung-${id}`;
  try {
    const k = await goi(dung, false);
    toast.hoanTac(dung ? t('Đã tạm dừng · việc đang mở giữ nguyên') : t('Đã tiếp tục · lần tới {luc}', { luc: k.lanToi ? thuNgayGio(k.lanToi) : '–' }), () => {
      goi(!dung, true).then(() => toast.push('ok', t('Đã hoàn tác'), { key }), (e: any) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }));
    }, { key });
  } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được'), { key }); }
}
const ICON_LAP = 'M3 7a5 5 0 0 1 8.6-3.4L13 5M13 2v3h-3M13 9a5 5 0 0 1-8.6 3.4L3 11M3 14v-3h3';
export const IconLap = ({ dung }: { dung?: boolean }) => <svg aria-hidden viewBox="0 0 16 16" className="h-[14px] w-[14px] shrink-0 fill-none stroke-current" strokeWidth={dung ? 2 : 1.5} strokeLinecap="round" strokeLinejoin="round"><path d={dung ? 'M5.5 3.5v9M10.5 3.5v9' : ICON_LAP} /></svg>;

// ---------------------------------------------------------------- lịch

export type LapNhap = { kieu: 'khong' | 'ngay' | 'tuan' | 'thang'; thu: number[]; ngay: string; batDau: string; gio: string };
export const lapTu = (l: LichLap | null | undefined, homNay: string): LapNhap => {
  const g: LapNhap = { kieu: 'khong', thu: [thuIso(homNay)], ngay: String(Number(homNay.slice(8, 10))), batDau: homNay, gio: GIO_LAP_MAC_DINH };
  return !l ? g : { ...g, batDau: l.batDau, gio: l.gio, ...(l.kieu === 'thang' ? { kieu: 'thang' as const, ngay: String(l.ngay[0]) } : { kieu: l.ngay.length === 7 ? 'ngay' as const : 'tuan' as const, thu: [...l.ngay] }) };
};
const thuCua = (l: LapNhap) => (l.kieu === 'ngay' ? [1, 2, 3, 4, 5, 6, 7] : l.thu);
/** Lỗi ở dòng Lặp lại · ở dòng Bắt đầu. */
const lapLoi = (l: LapNhap) => (l.kieu === 'tuan' && !l.thu.length ? t('Chọn ít nhất một thứ') : l.kieu === 'thang' && !(Number(l.ngay) >= 1 && Number(l.ngay) <= 31) ? t('Gõ một ngày từ 1 đến 31') : null);
const batDauLoi = (l: LapNhap) => (l.kieu === 'khong' ? null : !l.batDau ? t('Chọn ngày bắt đầu') : Number(l.gio.slice(3)) % BUOC_GIO_LAP ? t('Giờ chẵn 15 phút, ví dụ 08:15') : null);
export const lichLoi = (l: LapNhap) => lapLoi(l) ?? batDauLoi(l);
/** Lịch gửi máy chủ; không lặp hoặc đang gõ dở thì null. */
export const lichTu = (l: LapNhap): LichLap | null => (l.kieu === 'khong' || lichLoi(l) ? null : { kieu: l.kieu === 'thang' ? 'thang' : 'tuan', ngay: l.kieu === 'thang' ? [Number(l.ngay)] : thuCua(l), batDau: l.batDau, gio: l.gio });

// ---------------------------------------------------------------- hạn sau khi bắt đầu

/** Chữ đang gõ: `gio` là chữ ô giờ ("23:59" = hết ngày). */
export type HanNhap = { so: string; dv: 'gio' | 'ngay'; gio: string };
export const hanTu = (h: HanLap | null | undefined): HanNhap => (h ? { so: String(h.so).replace('.', ','), dv: h.dv, gio: h.gio ?? GIO_HET_NGAY } : { so: '', dv: 'ngay', gio: GIO_HET_NGAY });
const soCua = (h: HanNhap) => (h.so.trim() ? Number(h.so.trim().replace(',', '.')) : NaN);
const docHan = (h: HanNhap): HanLap => ({ so: soCua(h), dv: h.dv, gio: h.dv === 'ngay' ? gioLuu(h.gio) ?? null : null });
/** Chưa gõ số → "" (còn thiếu); gõ sai → câu lỗi; đúng → null. */
export function hanLoi(h: HanNhap, gioBatDau: string): string | null {
  if (!h.so.trim()) return '';
  const so = soCua(h);
  if (!(so >= 0 && so <= 999)) return t('Gõ một số, ví dụ 2');
  if (h.dv === 'ngay' && !Number.isInteger(so)) return t('Gõ số ngày chẵn, hoặc đổi sang giờ');
  if (h.dv === 'ngay' && gioLuu(h.gio) === undefined) return t('Gõ giờ dạng 17:00');
  return hanTruocBatDau(docHan(h), gioBatDau) ? t('Hạn phải sau giờ bắt đầu') : null;
}
export const hanGui = (h: HanNhap, gioBatDau: string): HanLap | null => (hanLoi(h, gioBatDau) === null ? docHan(h) : null);
/** Chọn Lặp lại khi đã có hạn theo ngày: đổi ra số ngày từ lần đầu, không mất phần đã gõ. */
export const hanTuNgay = (han: string, gio: string | null, lan: string | null, homNay: string): HanNhap =>
  ({ so: String(Math.max(0, Math.round((Date.parse(han) - Date.parse((lan ?? homNay).slice(0, 10))) / 86_400_000))), dv: 'ngay', gio: gio ?? GIO_HET_NGAY });

/** Ô [ số ｜ ngày ▾ ｜ 17:00 ]: cùng khung, cùng bề ngang với ô ngày giờ. `onRoi(h)` = rời cả ô (form tự lưu). */
export function OHanLap({ value, onChange, onRoi, nhan, sai }: { value: HanNhap; onChange: (h: HanNhap) => void; onRoi?: (h: HanNhap) => void; nhan: string; sai?: boolean }) {
  const [gio, setGio] = useState(value.gio);   // chữ giờ đang gõ, rời ô mới tính
  useEffect(() => setGio(value.gio), [value.gio]);
  const phim = (e: { key: string; preventDefault: () => void; currentTarget: HTMLInputElement }) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } };
  return (
    <span className={`o-ngay-gio kl-han ${value.dv === 'gio' ? 'la-gio' : ''}`} data-sai={sai ? '' : undefined} onBlur={(e) => {
      const g = gioLuu(gio), h = { ...value, gio: g === undefined ? gio : g ?? GIO_HET_NGAY };
      if (h.gio !== value.gio) onChange(h); else setGio(h.gio);
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onRoi?.(h);
    }}>
      <input className="field tabular-nums" inputMode="decimal" autoComplete="off" maxLength={4} value={value.so} aria-label={t('{nhan}: số', { nhan })} aria-invalid={sai || undefined}
        onFocus={(e) => e.target.select()} onChange={(e) => onChange({ ...value, so: e.target.value })} onKeyDown={phim} />
      <span className="kl-dv"><select value={value.dv} aria-label={t('{nhan}: giờ hay ngày', { nhan })} onChange={(e) => onChange({ ...value, dv: e.target.value as HanNhap['dv'] })}>
        <option value="gio">{t('giờ')}</option><option value="ngay">{t('ngày')}</option></select>
        <svg aria-hidden className="pointer-events-none absolute top-1/2 -translate-y-1/2 text-[color:var(--text-faint)]" width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 1l4 4 4-4" /></svg></span>
      {value.dv === 'ngay' && <input className="field tabular-nums kl-luc" inputMode="numeric" autoComplete="off" value={gio} aria-label={t('{nhan}: giờ trong ngày', { nhan })}
        onFocus={(e) => e.target.select()} onChange={(e) => setGio(e.target.value)} onKeyDown={phim} />}
    </span>
  );
}

/** Lần có ngày giờ thật: `lan` = lần gần nhất, `nhan` = "lần đầu" / "lần tới" / "nếu tiếp tục". */
export type LanToi = { lich: LichLap | null; lan: string | null; nhan: string };
/** Chuỗi dày: lần này hoặc một lần khác trong tuần bị cắt thì nói (N226 ⑤). */
function chuCat(l: LichLap, h: HanLap, lan: string): string | null {
  if (!lapDay(l)) return null;
  if (hanCuaLan(l, h, lan).cat) return t('phải xong trước lần kế');
  for (const x of cacLan(l, { tuNgay: lan.slice(0, 10), boNgay: lan.slice(0, 10) }, l.ngay.length)) {
    if (hanCuaLan(l, h, x).cat) return t('lần {a} phải xong trước {b}', { a: thuNgan(thuIso(x.slice(0, 10))), b: `${thuNgan(thuIso(lanKe(l, x)!.slice(0, 10)))} ${l.gio}` });
  }
  return null;
}
/** Dưới ô Hạn: câu lỗi, hoặc ngày giờ thật của lần gần nhất. `dai`: dòng của khối đầu ("sau khi bắt đầu · hạn lần đầu …"). */
export function ChuHanThat({ han, gioBatDau, toi, dai }: { han: HanNhap; gioBatDau: string; toi: LanToi; dai?: boolean }) {
  const loi = hanLoi(han, gioBatDau), h = loi === null ? docHan(han) : null;
  if (loi) return <span className="kl-loi" role="alert"><b>{loi}</b></span>;
  if (!h || !toi.lich || !toi.lan) return <>{dai ? t('sau khi bắt đầu') : ''}</>;
  const r = hanCuaLan(toi.lich, h, toi.lan), cat = chuCat(toi.lich, h, toi.lan);
  return <>{dai && `${t('sau khi bắt đầu')} · ${t('hạn')} ${toi.nhan} `}<b className="tabular-nums">{ngayGioHop(`${r.ngay} ${r.gio ?? GIO_HET_NGAY}`)}</b>{cat && <span className={`text-soon ${dai ? '' : 'block'}`}>{dai && ' · '}{cat}</span>}</>;
}

// ---------------------------------------------------------------- dòng Lặp lại, Bắt đầu

const DS_GIO = Array.from({ length: (24 * 60) / BUOC_GIO_LAP }, (_, i) => `${String(Math.floor((i * BUOC_GIO_LAP) / 60)).padStart(2, '0')}:${String((i * BUOC_GIO_LAP) % 60).padStart(2, '0')}`);

/**
 * Hai dòng cuối khối đầu: Lặp lại (kiểu · thứ / ngày) và Bắt đầu (ngày, giờ, ba lần tới). `onChange(l, cho)`: `cho` = chữ đang gõ dở, rời ô mới tới lượt lưu (`onRoi`).
 * `batBuoc`: form của việc lặp, không có "Không lặp". `bao`: dòng "✓ Đã lưu · Hoàn tác" hoặc lỗi lưu, ngay dưới.
 */
export function HaiDongLap({ value, onChange, onRoi, batBuoc, hienLoi, homNay, baLan, nhanBaLan, bao }: {
  value: LapNhap; onChange: (l: LapNhap, cho?: boolean) => void; onRoi?: () => void; batBuoc?: boolean; hienLoi: boolean; homNay: string; baLan: string[]; nhanBaLan: string; bao?: ReactNode;
}) {
  const loi = hienLoi || (value.kieu === 'thang' && value.ngay !== '') ? lapLoi(value) : null, loiBd = batDauLoi(value), lich = lichTu(value);
  return (
    <>
      <span className="kgv-o kl-ca kl-ngat"><span className="kgv-nhan">{t('Lặp lại')}</span><span className="kgv-gt"><span className="kl-lich">
        <OChonThuong value={value.kieu} aria-label={t('Lặp lại')} onChange={(e) => onChange({ ...value, kieu: e.target.value as LapNhap['kieu'] })}>
          {!batBuoc && <option value="khong">{t('Không lặp')}</option>}<option value="ngay">{t('Hằng ngày')}</option><option value="tuan">{t('Hằng tuần')}</option><option value="thang">{t('Hằng tháng')}</option>
        </OChonThuong>
        {value.kieu === 'tuan' && <span role="group" aria-label={t('Thứ')} className="flex flex-wrap gap-1">{THU_DU.map((ten, i) => {
          const on = value.thu.includes(i + 1);
          return <button key={ten} type="button" aria-pressed={on} aria-label={ten} className="vt-thu" onClick={() => onChange({ ...value, thu: on ? value.thu.filter((x) => x !== i + 1) : [...value.thu, i + 1].sort() })}>{thuNgan(i + 1)}</button>;
        })}</span>}
        {value.kieu === 'thang' && <label className="inline-flex items-center gap-2 text-sm">{t('ngày')}
          <input className="field w-16 text-center tabular-nums" inputMode="numeric" maxLength={2} value={value.ngay} aria-label={t('Ngày trong tháng')} aria-invalid={!!loi || undefined} onFocus={(e) => e.target.select()}
            onChange={(e) => onChange({ ...value, ngay: e.target.value.replace(/\D/g, '') }, true)} onBlur={onRoi} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} /></label>}
        {loi && <span className="kl-dau kl-loi" role="alert"><b>{loi}</b></span>}
      </span></span></span>
      {value.kieu !== 'khong' && <span className="kgv-o kl-ca"><span className="kgv-nhan">{t('Bắt đầu')}</span><span className="kgv-gt kl-bd">
        <span className="vt-ngay"><ONgay kieu="ngay" nutTrong khongPhu value={value.batDau} onChange={(batDau) => onChange({ ...value, batDau })} toiThieu={value.batDau && value.batDau < homNay ? value.batDau : homNay} gio={value.gio}
          onGio={(gio) => onChange({ ...value, gio: gio ?? GIO_HET_NGAY })} dsGio={DS_GIO} danhDau={lich ? (d) => d >= homNay && cacLan(lich, { tuNgay: d })[0]?.slice(0, 10) === d : undefined} invalid={!!loiBd} ariaLabel={t('Bắt đầu')} /></span>
        <span className="kl-ba"><span>{nhanBaLan}</span><b className="tabular-nums">{baLan.map(thuNgay).join(' · ') || '–'}</b></span>
      </span></span>}
      {loiBd && <p className="kl-dau kl-loi kl-trong" role="alert"><b>{loiBd}</b></p>}
      {bao}
    </>
  );
}
