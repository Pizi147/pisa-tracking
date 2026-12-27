/** Các ô nhỏ của form Thi thật + Bước tiếp, chung cho panel Thi thật (`congViec/PanelSauThi.tsx`) và khung ở Hồ sơ HV (`KhungThiThat.tsx`). */
import type { ReactNode } from 'react';
import { ENTRY_SKILL_SHORT, nguoiNhan, tuanChonDuoc, tuanLich, type EntrySkill, type ViecSeGiao } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { LoiTaiNho } from '../../../ui/ui.tsx';
import type { KyNangThi } from '../diemLanTruoc.tsx';

export const TEN_KN: Record<KyNangThi, string> = { l: 'Listening', r: 'Reading', w: 'Writing', s: 'Speaking' };
const MON: [EntrySkill, string][] = [['listening', 'Listening'], ['reading', 'Reading'], ['writing1', 'Writing 1'], ['writing2', 'Writing 2'], ['speaking', 'Speaking']];
const MON_CUA: Record<KyNangThi, EntrySkill[]> = { l: ['listening'], r: ['reading'], w: ['writing1', 'writing2'], s: ['speaking'] };

/** RF: chọn sẵn kỹ năng dưới Target, trừ khi không có hoặc cả bốn đều dưới (null = để nguyên). */
export function monDuoiTarget(diem: Record<KyNangThi, number | null | undefined>, target: number | null): EntrySkill[] | null {
  const kem = target == null ? [] : (Object.keys(MON_CUA) as KyNangThi[]).filter((k) => diem[k] != null && diem[k]! < target);
  return kem.length && kem.length < 4 ? kem.flatMap((k) => MON_CUA[k]) : null;
}

/** Một ô của form: nhãn 13 trên ô, lỗi ngay dưới ô. `nhom` = nhóm nút (không bọc `<label>`). */
export function O({ nhan, loi, phu, nhom, children }: { nhan: string; loi?: string | null; phu?: ReactNode; nhom?: boolean; children: ReactNode }) {
  const trong = <>{phu ? <span className="hs-tk-nhan2"><span>{nhan}</span>{phu}</span> : <span>{nhan}</span>}{children}{loi && <span role="alert" className="hs-tk-loi">{loi}</span>}</>;
  return nhom || phu ? <div className="hs-tk-nh">{trong}</div> : <label className="hs-tk-nh">{trong}</label>;
}
export function Chon<K extends string>({ ds, v, ten, onChon, tat }: { ds: [K, string][]; v: string | null; ten: string; onChon: (k: K) => void; tat: boolean }) {
  return <div className="hs-tk-chon" role="radiogroup" aria-label={ten}>{ds.map(([k, chu]) => <button key={k} type="button" role="radio" aria-checked={v === k} disabled={tat} onClick={() => onChon(k)}>{chu}</button>)}</div>;
}
/** `null` = đủ 5 môn (như `NutMon`), tắt hết = [] để máy chủ và ô báo lỗi. `ngan`: L, R, W1, W2, S. */
export function ChonMon({ v, ten, onDoi, tat, ngan }: { v: readonly string[] | null; ten: string; onDoi: (v: string[] | null) => void; tat: boolean; ngan?: boolean }) {
  const co = new Set<string>(v ?? MON.map(([k]) => k));
  const bat = (k: string) => { const moi = MON.map(([m]) => m).filter((m) => (m === k ? !co.has(m) : co.has(m))); onDoi(moi.length === MON.length ? null : moi); };
  return <div className="hs-tk-chon" role="group" aria-label={ten}>{MON.map(([k, chu]) => <button key={k} type="button" aria-pressed={co.has(k)} aria-label={ngan ? chu : undefined} disabled={tat} onClick={() => bat(k)}>{ngan ? ENTRY_SKILL_SHORT[k] : chu}</button>)}</div>;
}
export function ChonTuan({ v, hn, onDoi, tat, nay }: { v: string; hn: string; onDoi: (v: any) => void; tat: boolean; /** Chữ của "bắt đầu ngay". */ nay?: string }) {
  const ds = tuanChonDuoc(hn, 4);
  return (
    <select className="field" value={v} disabled={tat} onChange={(e) => onDoi(e.target.value)}>
      <option value="ngay">{nay ?? t('Ngay bây giờ')}</option>
      {[...(v !== 'ngay' && !ds.includes(v) ? [v] : []), ...ds].map((m) => <option key={m} value={m}>{tuanLich(m, hn)}</option>)}
    </select>
  );
}

/**
 * Ô "Giao việc" (Đợt 40c-2, N499 ⑦) của cả ba hướng sau thi: tắt sẵn; tích thì hiện việc nào, ai nhận. Hẹn tuần sau thì tới tuần đó mới giao.
 * `lopKhac`: chuyển lớp luôn có việc bàn giao (N367) — chỉ liệt kê, không có ô tích.
 */
export function OGiaoViec({ co, onCo, viec, hen, loi, taiLai, lopKhac, tat }: { co: boolean; onCo: (co: boolean) => void; viec: readonly ViecSeGiao[] | null; hen: string | null; loi?: string | null; taiLai?: () => void; lopKhac?: boolean; tat: boolean }) {
  if (lopKhac && !viec?.length) return null;
  const mo = co || lopKhac, nhom = new Map<string, string[]>();
  for (const v of viec ?? []) nhom.set(v.viec, [...(nhom.get(v.viec) ?? []), ...nguoiNhan(v).map((n) => dich(n.ten))]);
  return (
    <div className="tt-tao">
      {lopKhac ? <b>{t('Giao việc')}</b> : <label className="hs-tk-tich"><input type="checkbox" checked={co} disabled={tat} onChange={(e) => onCo(e.target.checked)} /><b>{t('Giao việc')}</b>{hen && <span>{t('khi vào {tuan}', { tuan: hen })}</span>}</label>}
      {mo && (loi ? <LoiTaiNho chu={dich(loi)} onRetry={() => taiLai?.()} className="" /> : nhom.size > 0 ? <ul>{[...nhom].map(([ten, ng]) => <li key={ten}><span>{dich(ten)}</span><span>{[...new Set(ng)].join(', ')}</span></li>)}</ul>
        : viec && !hen ? <p>{t('Không có việc để giao')}</p> : null)}
    </div>
  );
}
