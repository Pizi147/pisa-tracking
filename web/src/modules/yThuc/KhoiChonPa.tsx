import { type ReactNode } from 'react';
import { INTERVENTION_KIND_LABEL, chuKhoangPa, chuNhanSos, coNguoiDay, tenKhac, type LuaChonPa } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { fmtBand } from '../../lib/format.ts';

/**
 * CHỌN PA khi MT mới còn SOS mà HV còn PA đang chạy (N331, N341; mockup `thiet-ke/v53/chon-pa.html` Cách 1) — phần dùng chung của thẻ PA, dải vừa lưu và
 * panel nhiều HV: vì sao PA đổi (`dongSosMoi`), PA đang chạy + điều sẽ xảy ra với từng PA, ba ô Chạy thêm · Thay · Giữ.
 */

/** `iv.chonPa` của `caseDetail` (máy chủ: `duLieuChonPa`). */
export type DlChonPa = {
  paChay: { id: number; loai: string; ten: string | null; nguoi: string | null; tu: string | null; mocNgay: string | null; mocQuyChe: string | null; nguon: 'quy_che' | 'gv'; toiMoc: boolean;
    mocMoi: string | null; mt: number | null; tenCase: string | null }[];
  chonSan: LuaChonPa | null; thayIds: number[]; duBa: boolean; canHead: boolean;
  mtCu: number | null; mtMoi: number | null; sosCu: number | null; sosMoi: number | null; suaDiem: string | null;
  themKyNang: string[]; botKyNang: string[]; diemCu: number | null; diemMoi: number | null; kyVong: number | null; quyChe: string;
};
/** Đợt 42a: quy chế mới cùng loại PA đang chạy → chỉ cần xác nhận, không phải chọn (máy chủ: `canHeadDuyetGiu`). */
export const chiXacNhanPa = (iv: { chonPa?: DlChonPa | null }): boolean => !!iv.chonPa && !iv.chonPa.canHead;
export type ODaChon = { chon: LuaChonPa | null; thay: number[] };

export const tenPa = (loai: string, moTa?: string | null): string => tenKhac({ kind: loai, description: moTa }) ?? dich(INTERVENTION_KIND_LABEL[loai as keyof typeof INTERVENTION_KIND_LABEL] ?? loai);
/** Ô đang chọn: GV đã bấm thì theo GV (bỏ PA không còn chạy), chưa thì theo máy chủ. */
export function oChonPa(cp: DlChonPa, daBam: ODaChon | null): ODaChon {
  if (!daBam) return { chon: cp.chonSan, thay: cp.thayIds };
  const thay = daBam.thay.filter((id) => cp.paChay.some((x) => x.id === id));
  return { chon: daBam.chon === 'them' && cp.duBa ? cp.chonSan : daBam.chon, thay: thay.length || !daBam.thay.length ? thay : cp.thayIds };
}

const cuMoi = (cu: string | null, moi: string, phu: string | null) => (
  <span className="tabular-nums">{cu && <>{cu}<span aria-hidden className="px-1.5 text-faint">→</span></>}<b className="font-semibold">{moi}</b>{phu && <span className="text-dim"> · {phu}</span>}</span>
);
/** Dòng SOS · Điểm · Quy chế của Case (nhãn, giá trị). */
export function dongSosMoi(cp: DlChonPa, loai: string, ngan: (d: string) => string): [string, ReactNode][] {
  const luot = (mt: number | null, x: string | null) => (mt != null && x ? `MT${mt} ${x}` : null);
  const sos = (n: number | null) => (n ? chuNhanSos(n) : null);
  const moi = luot(cp.mtMoi, sos(cp.sosMoi)), diem = luot(cp.mtMoi, cp.diemMoi != null ? fmtBand(cp.diemMoi) : null);
  const ds = (x: string[]) => x.map((k) => dich(k)).join(', ');
  const phu = [cp.suaDiem ? t('sửa điểm {ngay}', { ngay: ngan(cp.suaDiem) }) : null, cp.themKyNang.length ? t('thêm {kn}', { kn: ds(cp.themKyNang) }) : null,
    cp.botKyNang.length ? t('bớt {kn}', { kn: ds(cp.botKyNang) }) : null].filter(Boolean).join(' · ') || null;
  const viec = `${tenPa(loai)} ${dich(cp.quyChe).split(' · ')[0]}`;
  return [
    ['SOS', moi && cuMoi(luot(cp.mtCu, sos(cp.sosCu)), moi, phu)],
    [t('Điểm'), diem && cuMoi(luot(cp.mtCu, cp.diemCu != null ? fmtBand(cp.diemCu) : null), diem, cp.kyVong != null ? t('kỳ vọng {kv}', { kv: fmtBand(cp.kyVong) }) : null)],
    [t('Quy chế'), (cp.mtMoi ?? 0) >= 3 ? t('Từ MT3, mọi mức: {viec}', { viec }) : [moi, viec].filter(Boolean).join(' · ')],
  ];
}

export function KhoiChonPa({ cp, loai, o, dat, ten, khoa = false, daLuu = false }: {
  cp: DlChonPa; loai: string; o: ODaChon; dat: (x: ODaChon) => void; /** Tên nhóm radio — riêng từng PA. */ ten: string; khoa?: boolean;
  /** Vừa lưu, còn Hoàn tác: ba ô vẫn đổi được (nơi gọi hoàn tác rồi chọn lại), ô tick chỉ để xem. */ daLuu?: boolean;
}) {
  const quyChe = tenPa(loai), cungLoai = !cp.canHead;
  const nhieu = o.chon === 'thay' && cp.paChay.length > 1;
  const tick = (id: number) => {
    const thay = o.thay.includes(id) ? o.thay.filter((x) => x !== id) : [...o.thay, id];
    dat(!thay.length && !cp.duBa ? { chon: 'them', thay: cp.thayIds } : { chon: 'thay', thay });
  };
  const oChon = [
    ['them', t('Chạy thêm'), cp.duBa ? t('Đã đủ 3 PA') : cungLoai ? t('Thêm một {pa}', { pa: quyChe }) : quyChe],
    ['thay', t('Thay'), cungLoai ? t('Bằng {pa} mới', { pa: quyChe }) : t('Bằng {pa}', { pa: quyChe })],
    ['giu', t('Giữ'), cp.canHead ? t('Không thêm PA · Head duyệt') : t('Không thêm PA')],
  ] as const;
  return (
    <div data-chon-pa>
      <ul aria-label={t('PA đang chạy')} className="m-0 list-none overflow-hidden rounded-khung border p-0" style={{ borderColor: 'var(--line-strong)' }}>
        {cp.paChay.map((x, i) => {
          const thay = o.chon === 'thay' && o.thay.includes(x.id);
          const nguon = [x.tenCase, x.nguon === 'gv' ? t('GV thêm') : x.tenCase ? null : x.mt ? t('Quy chế MT{n}', { n: x.mt }) : t('Quy chế')].filter(Boolean).join(' · ');
          const khoang = chuKhoangPa({ startedOn: x.tu, completedOn: x.mocQuyChe === 'until_exam' ? null : x.mocNgay }, '')?.replace(' → ', ' – ');
          const than = <>
            {nhieu && <input type="checkbox" className="h-5 w-5 shrink-0" checked={thay} disabled={khoa || daLuu} aria-label={t('Thay {pa}', { pa: tenPa(x.loai, x.ten) })} onChange={() => tick(x.id)} />}
            <span className="grid min-w-0 flex-1 gap-0.5"><b className="font-semibold text-[color:var(--text)]">{tenPa(x.loai, x.ten)}</b>
              <span className="text-[13px] text-dim">{[nguon, khoang, coNguoiDay(x.loai) || x.loai === 'tutor' ? x.nguoi : null].filter(Boolean).join(' · ')}</span></span>
            {o.chon && <span className="grid shrink-0 justify-items-end gap-0.5 text-right"><b className="font-semibold text-[color:var(--text)]">{thay ? t('Được thay') : t('Chạy tiếp')}</b>
              {(thay ? x.toiMoc : x.mocMoi) && <span className="text-[13px] text-dim">{thay ? t('ghi Kết quả cuối') : dich(x.mocMoi!)}</span>}</span>}
          </>;
          return (
            <li key={x.id} className={i ? 'border-t' : ''} style={{ borderColor: 'var(--line)' }}>
              {nhieu ? <label className="flex min-h-[56px] cursor-pointer items-center gap-3 px-4 py-2 text-sm">{than}</label> : <div className="flex min-h-[56px] items-center gap-3 px-4 py-2 text-sm">{than}</div>}
            </li>
          );
        })}
      </ul>
      {o.chon === 'thay' && !o.thay.length && <p role="alert" className="m-0 mt-1.5 text-[13px] text-bad">{t('Tick 1 PA để thay')}</p>}
      <div role="radiogroup" aria-label={t('Chọn PA')} className="mt-3 grid grid-cols-3 gap-2">
        {oChon.map(([k, nhan, phu]) => {
          const tat = k === 'them' && cp.duBa, chon = o.chon === k;
          return (
            <label key={k} className={`grid min-h-[64px] grid-cols-[16px_minmax(0,1fr)] content-start gap-x-2 gap-y-0.5 rounded-khung border px-3 py-2.5 text-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[color:var(--accent)] ${tat ? 'cursor-not-allowed border-dashed border-[color:var(--line-strong)]'
              : chon ? 'cursor-pointer border-[color:var(--accent)] bg-[color:var(--accent-soft)] shadow-[0_0_0_1px_var(--accent)]' : 'surface-2 cursor-pointer border-[color:var(--line-strong)] hover:border-[color:var(--accent)]'}`}>
              <input type="radio" name={ten} className="m-0 mt-0.5" checked={chon} disabled={khoa || tat} onChange={() => dat({ chon: k, thay: k === 'thay' && !o.thay.length ? cp.thayIds : o.thay })} />
              <b className={`font-semibold ${tat ? 'text-faint' : 'text-[color:var(--text)]'}`}>{nhan}</b>
              <span className={`col-start-2 text-[13px] leading-snug ${tat ? 'text-faint' : 'text-dim'}`}>{phu}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
