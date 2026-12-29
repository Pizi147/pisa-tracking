import { useRef } from 'react';
import { BoLocDoan } from '../../ui/ui.tsx';
import { Truong } from '../../ui/KhungPanel.tsx';
import type { useLoiForm } from '../../ui/loiForm.tsx';
import { useApi } from '../../lib/useApi.ts';
import { doiCach, loiDiem, raDiem, tieuChiCua, tieuChiNganCua, type BangQuyDoi, type EntrySkill, type KieuDiem, type LoiTruong, type ODiem } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/** Lỗi của khối điểm theo dạng lỗi chung của form (khoá `diem`). */
export const loiKhoiDiem = (kieu: KieuDiem, skill: string, o: ODiem): LoiTruong[] => {
  const l = loiDiem(kieu, skill, o);
  return l ? [{ khoa: 'diem', nhan: t('Đánh giá band điểm'), lyDo: l.chu }] : [];
};

/**
 * ĐÁNH GIÁ BAND ĐIỂM lúc Chốt Case (N547 ③, mockup `thiet-ke/v78/danh-gia-band-diem.html`): hiện sẵn, để trống được. Ghi Band, hoặc số câu / 40 (L, R) · bốn tiêu chí (W, S)
 * rồi tự ra band như chấm MT; đổi cách ghi không mất chữ. Dùng chung ở Chốt Case và form Kết quả PA. Lỗi hiện khi rời cả khối hoặc bấm Lưu.
 */
export function DanhGiaDiem({ kieu, skill, o, dat, lf, tat }: {
  kieu: KieuDiem; skill: string; o: ODiem; dat: (o: ODiem) => void; lf: ReturnType<typeof useLoiForm>; tat?: boolean;
}) {
  const bang = useApi<BangQuyDoi>(kieu === 'cau' && o.cach === 'phu' ? '/ref/bang-quy-doi' : null, [kieu, o.cach]).data;
  const khoi = useRef<HTMLDivElement>(null);
  const loi = loiDiem(kieu, skill, o), hien = lf.hien('diem') ? loi : null;
  const ten = tieuChiNganCua(skill as EntrySkill) ?? [], day = tieuChiCua(skill as EntrySkill) ?? [];
  const ra = raDiem(kieu, skill, o.phu, bang);
  const oNhap = (k: 'band' | number, nhan: string) => (
    <input className={`field text-center tabular-nums ${kieu === 'tc' && k !== 'band' ? 'w-12 px-0' : 'w-16'}`} inputMode="decimal" autoComplete="off" maxLength={5} aria-label={nhan} readOnly={tat}
      aria-invalid={hien?.o === k} placeholder={k === 'band' ? '0–9' : undefined} value={k === 'band' ? o.band : o.phu[k]}
      onChange={(e) => { const v = e.target.value; dat(k === 'band' ? { ...o, band: v, tay: !!v.trim() } : { ...o, phu: o.phu.map((x, i) => (i === k ? v : x)) }); }} />
  );
  const doi = (cach: ODiem['cach']) => {
    if (tat || cach === o.cach) return;
    dat(doiCach(kieu, skill, o, cach, bang));
    requestAnimationFrame(() => khoi.current?.querySelector('input')?.focus());
  };
  return (
    <Truong nhan={t('Đánh giá band điểm')} as="div" loi={hien?.chu}>
      <div ref={khoi} id={lf.oId('diem')} className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-300 [&_.field[aria-invalid=false]]:!border-[color:var(--line-strong)] [&_.field[aria-invalid=false]]:!ring-0"
        onBlur={(e) => { if (e.target instanceof HTMLInputElement && !e.currentTarget.contains(e.relatedTarget)) lf.roi('diem')(); }}>
        <BoLocDoan ariaLabel={t('Cách ghi điểm')} value={o.cach} onChange={doi} muc={[{ key: 'band', nhan: t('Band') }, { key: 'phu', nhan: kieu === 'cau' ? t('Số câu') : t('Từng tiêu chí') }]} />
        <span className="inline-flex flex-wrap items-center gap-2">
          {o.cach === 'band' ? oNhap('band', t('Band')) : <>
            {kieu === 'cau' ? <>{oNhap(0, t('Số câu đúng trên 40'))}<span>{t('/ 40 câu')}</span></>
              : ten.map((n, i) => <label key={n} className="inline-flex items-center gap-1.5" title={day[i]}><span aria-hidden>{n}</span>{oNhap(i, day[i])}</label>)}
            <span className={`ml-1 whitespace-nowrap font-bold tabular-nums ${ra ? 'text-slate-100' : 'text-slate-400'}`} aria-live="polite">{t('Band')} {ra ?? '–'}</span>
          </>}
        </span>
      </div>
    </Truong>
  );
}
