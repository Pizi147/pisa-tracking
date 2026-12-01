import { useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Truong } from '../../ui/KhungPanel.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ONgay } from '../../ui/ONgay.tsx';
import { nguongMiniTest } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/** Số câu: số nguyên ≥ 0, trống → null. */
const soCau = (v: string): number | null => (/^\d{1,3}$/.test(v.trim()) ? Number(v.trim()) : null);

/** Tỉ lệ THÔ đúng / tổng (0–1, như máy chủ tính) — so ngưỡng bằng số này; tổng 1–500 như máy chủ. Sai / chưa đủ → null. */
export function tyLeMiniTest(dung: string, tong: string): number | null {
  const d = soCau(dung); const n = soCau(tong);
  if (d === null || n === null || n < 1 || n > 500 || d > n) return null;
  return d / n;
}
/** Chỉ để HIỆN: % cắt xuống một chữ số (69,98 % → 69,9 %, không làm tròn lên qua ngưỡng). */
const chuPt = (r: number) => { const x = Math.floor(r * 1000 + 1e-9) / 10; return Number.isInteger(x) ? String(x) : x.toFixed(1).replace('.', ','); };

/**
 * N126 ㉓ (mockup v30 d5b): khối Mini Test trong thẻ PA Bổ trợ miễn phí — việc "Ghi Mini Test" mở thẳng khối này, không phụ thuộc ngày ghi kỳ.
 * Đúng / tổng câu → % (ngưỡng hiện cạnh số), ngày làm, Lưu. Cùng đường với hồ sơ HV (`PUT /mini-test/:id`): PA nhóm khép, ≥ ngưỡng → Case tự hoàn thành,
 * dưới ngưỡng → Case mở + Báo Head. Máy chủ lưu số câu và tính % từ đó.
 */
export function KhoiMiniTest({ miniTestId, dau, onXong, onThoi }: {
  miniTestId: number;
  /** Sửa Mini Test đã ghi: số câu đã gõ (dữ liệu cũ chỉ có % → ô câu trống) + ngày làm. */
  dau?: { dung: number | null; tong: number | null; ngay: string | null };
  onXong: () => void;
  /** Có → nút "Huỷ" cạnh Lưu (sửa tại chỗ ở hồ sơ HV). */
  onThoi?: () => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const toast = useToast();
  const [dung, setDung] = useState(dau?.dung != null ? String(dau.dung) : '');
  const [tong, setTong] = useState(dau?.tong != null ? String(dau.tong) : '');
  const [ngayLam, setNgayLam] = useState(dau?.ngay ?? homNay ?? '');
  const [daBam, setDaBam] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const pt = tyLeMiniTest(dung, tong);
  /* rà #2531: ngưỡng theo lúc ghi (hôm nay) — như máy chủ (`nguongMiniTest(lúc ghi)`). */
  const nguongTi = nguongMiniTest(homNay);
  const nguong = Math.round(nguongTi * 100);
  const tongSo = soCau(tong);
  const loiTong = !daBam ? null : !tongSo ? t('Nhập tổng số câu') : tongSo > 500 ? t('Tổng từ 1 đến 500 câu') : null;
  const loiDung = !daBam ? null : soCau(dung) === null ? t('Nhập số câu đúng') : !loiTong && pt === null ? t('Không quá tổng số câu') : null;
  const loiNgay = daBam && !ngayLam ? t('Chọn ngày làm Mini Test') : null;
  const luu = async () => {
    setDaBam(true);
    if (pt === null || !ngayLam) return;
    setBusy(true); setLoi(null);
    try {
      await api.put(`/mini-test/${miniTestId}`, { dung: Number(dung), tong: Number(tong), ngay: ngayLam });
      invalidate('/students'); invalidate('/cases'); invalidate('/yeu-cau'); invalidate('/my-work');
      toast.push('ok', t('Đã lưu Mini Test {pt}%', { pt: chuPt(pt) }));
      onXong();
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-col gap-3 border-t pt-3" style={{ borderColor: 'var(--line)' }}
      onKeyDown={(e) => { if (e.key === 'Escape' && onThoi) { e.stopPropagation(); onThoi(); } if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); void luu(); } }}>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <Truong nhan={t('Mini Test')} batBuoc as="div" loi={loiDung ?? loiTong}
          luat={t('Từ {n} %: Case tự hoàn thành. Dưới {n} %: Head quyết.', { n: nguong })}>
          <span className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
            <input className="field w-16 text-center tabular-nums" inputMode="numeric" autoFocus aria-label={t('Số câu đúng')} aria-invalid={!!loiDung}
              value={dung} onChange={(e) => setDung(e.target.value)} placeholder="0" />
            <span aria-hidden>/</span>
            <input className="field w-16 text-center tabular-nums" inputMode="numeric" aria-label={t('Tổng số câu')} aria-invalid={!!loiTong}
              value={tong} onChange={(e) => setTong(e.target.value)} placeholder="0" />
            <span>{t('câu')}</span>
            {pt !== null && (
              <span className={`ml-1 whitespace-nowrap font-bold tabular-nums ${pt >= nguongTi ? 'text-slate-100' : 'text-soon'}`} aria-live="polite">
                {chuPt(pt)} %{pt < nguongTi && <span className="font-semibold"> · {t('dưới {n} %', { n: nguong })}</span>}
              </span>
            )}
          </span>
        </Truong>
        <Truong nhan={t('Ngày làm Mini Test')} batBuoc loi={loiNgay}>
          <span className="block w-[11.5rem]"><ONgay kieu="ngay" value={ngayLam} onChange={setNgayLam} toiDa={homNay || null} /></span>
        </Truong>
      </div>
      <div className="flex gap-2">
        {onThoi && <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={busy} onClick={onThoi}>{t('Huỷ')}</button>}
        <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void luu()}>{busy ? t('Đang lưu…') : t('Lưu')}</button>
      </div>
      {loi && <p role="alert" className="m-0 text-xs text-late">{loi}</p>}
    </div>
  );
}
