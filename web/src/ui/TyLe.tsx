import type { ReactNode } from 'react';
import { chuPhanTram, rateView, type MucSo } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { Nhan } from './Nhan.tsx';

/** N590: màu chữ của một mức — dùng chung với `ODiem`. N594 (chủ SP 01/01): điểm mức giữa để chữ thường, không vàng; `mucTienDo` không trả `soon` nên màu hạn không đổi. */
export const MAU_MUC: Record<MucSo, string> = { ok: 'text-ok', soon: 'text-slate-100', late: 'text-late' };
/** Lớp màu của một mức; không có mốc (null) thì không tô. */
export const lopMuc = (muc: MucSo | null | undefined): string => (muc ? MAU_MUC[muc] : '');
/**
 * N590: PHẦN TRĂM · TỈ SỐ — "57 % · 4/7", hay một mình "4/7 lớp". `muc` do NƠI GỌI tính (`mucDiemThuong`, `mucTienDo`), chỉ ở chỗ có mốc sẵn; thiếu = màu thường.
 * Hai số đếm thì dùng `TyLe` (có chặn n > N); đây cho điểm lẻ ("12.5/20") và số đã tính sẵn.
 */
export function SoTiLe({ pt, ti, muc }: { /** 0–100 */ pt?: number | null; ti?: ReactNode; muc?: MucSo | null }) {
  return (
    <span className={`inline-flex items-baseline gap-x-1 whitespace-nowrap tabular-nums ${muc ? MAU_MUC[muc] : ''}`}>
      {pt != null && <b className={`font-bold ${muc ? '' : 'text-slate-100'}`}>{chuPhanTram(pt)}</b>}
      {pt != null && ti != null && <span aria-hidden className="text-faint">·</span>}
      {ti != null && <span className={muc || pt == null ? '' : 'text-slate-400'}>{ti}</span>}
    </span>
  );
}

/** N594: nhãn điểm lớp thường theo mức; mức giữa dáng trung tính, chữ thường. */
export const NhanMuc = ({ muc, children }: { muc: MucSo | null; children: ReactNode }) => (
  <Nhan tone={muc === 'soon' || !muc ? 'muted' : muc}>{muc === 'soon' ? <span className={MAU_MUC.soon}>{children}</span> : children}</Nhan>
);

/**
 * PHẦN TRĂM KHÔNG BAO GIỜ ĐỨNG MỘT MÌNH (HE_GIAO_DIEN §6, rule book §11).
 *
 *   <TyLe n={12} N={18} nhan="PA có cải thiện" />   →   **67 %** · 12/18 PA có cải thiện
 *
 *   · NEN-V5 (C03): phần trăm TO đứng trước, dấu chấm giữa (N590), `n/N` + đơn vị ngay sau (cùng dòng); `lon` = % cỡ 28 và n/N xuống dòng dưới (ô tóm tắt).
 *   · N = 0 → `Chưa có dữ liệu`. KHÔNG bao giờ vẽ `0%`.
 *   · N < 5: chỉ số và % (chủ SP 22/10 bỏ chữ "mẫu nhỏ"; cờ `smallSample` vẫn có).
 *   · Số vô lý (n > N, số âm) → báo `Số liệu không hợp lệ` thay vì vẽ một phần trăm nghe hợp lý.
 *
 * CỐ Ý KHÔNG NHẬN prop kiểu "tốt nhất" hay "xếp hạng": một tỷ lệ chỉ là một tỷ lệ, và xếp hạng
 * giáo viên/đơn vị bằng nó (nhất là với mẫu nhỏ) là điều rule book §11 cấm. Mẫu số theo đúng
 * định nghĩa ở `thiet-ke/HOP_DONG_SO_LIEU.md` — "Chưa đủ dữ liệu" không nằm trong N.
 */
export function TyLe({ n, N, nhan, soN, lon, muc }: {
  n: number; N: number; nhan?: string;
  /** PR-Pb2-a: thay chữ số `n` bằng một nút số bấm được (`OSo`) — giá trị vẫn là `n`. */
  soN?: ReactNode;
  /** Ô tóm tắt: % cỡ 28, n/N dòng dưới. */
  lon?: boolean;
  /** N590: màu theo mức, nơi gọi tính (xem `SoTiLe`). */
  muc?: MucSo | null;
}) {
  const v = rateView(n, N);
  if (v.kind === 'no-data') return <span className="text-xs text-slate-500">{t('Chưa có dữ liệu')}</span>;
  if (v.kind === 'invalid') return <span className="text-xs text-bad">{t('Số liệu không hợp lệ')}</span>;
  const ti = <>{soN ?? v.n}/{v.N}</>;
  if (!lon) return <span className="inline-flex flex-wrap items-baseline gap-x-1.5"><SoTiLe pt={v.percent} ti={ti} muc={muc} />{nhan && <span className="text-slate-400">{nhan}</span>}</span>;
  return (
    <span className="inline-flex flex-col flex-wrap items-baseline gap-0.5 tabular-nums">
      <b className={`text-2xl font-bold ${muc ? MAU_MUC[muc] : 'text-slate-100'}`}>{chuPhanTram(v.percent)}</b>
      <span className="text-xs text-slate-500">{ti}{nhan && <> {nhan}</>}</span>
    </span>
  );
}
