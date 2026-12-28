import { useEffect, useState, type RefObject } from 'react';
import { tuanLich } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { api, invalidate } from '../../../lib/api.ts';
import { useApi } from '../../../lib/useApi.ts';
import { HopNeo } from '../../../ui/HopNeo.tsx';
import { Truong } from '../../../ui/KhungPanel.tsx';
import { useNgayNghiepVu } from '../../../ui/ngayNghiepVu.ts';
import { useToast } from '../../../ui/Toast.tsx';
import { BoLocDoan } from '../../../ui/ui.tsx';
import { baoXepCoHoanTac } from './hoanTacXep.ts';

type Loai = 'ke' | 'them';
type Chon = { so: number; tuan: { periodId: number; weekStart: string; /** MT cách đúng một tuần. */ sat: string[] }[] };
const KN = ['listening', 'reading', 'writing', 'speaking'] as const;

/**
 * HỘP "+ MT" (Đợt 44, khung v75 màn 6): xếp MT kế hoặc MT thêm (MT4.1) vào một tuần, bốn kỹ năng cùng tuần (dời từng kỹ năng ở Kế hoạch Test). Số và các tuần
 * xếp được do máy chủ đưa (`chonThemMt`). Hồ sơ HV mở cả hai loại; Kế hoạch Test mở thẳng MT thêm (`chiThem`).
 */
export function HopThemMt({ neo, studentId, ten, chiThem, onDong, onXong }: {
  neo: RefObject<HTMLElement | null>; studentId: number; ten: string; chiThem?: boolean; onDong: () => void; onXong: () => void;
}) {
  const toast = useToast(), homNay = useNgayNghiepVu().homNay;
  const { data, error, reload } = useApi<Record<Loai, Chon>>(`/ke-hoach-test/them-mt/${studentId}`, [studentId]);
  const [loaiChon, setLoai] = useState<Loai | null>(null);
  const [tuanChon, setTuan] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const co = data ? (chiThem ? ['them'] as const : ['ke', 'them'] as const).filter((k) => data[k].tuan.length) : [];
  const loai = co.find((k) => k === loaiChon) ?? co[0], ds = data && loai ? data[loai].tuan : [], w = ds.find((x) => x.periodId === tuanChon) ?? ds[0];
  useEffect(() => { setLoi(null); }, [loaiChon, tuanChon]);

  const luu = async () => {
    if (busy || !data || !loai || !w) return;
    setBusy(true); setLoi(null);
    try {
      /* `force`: câu "cách đúng một tuần" đã hiện ngay dưới ô Tuần. */
      const r = await api.post<{ dao?: number }>('/ke-hoach-test/xep-moi', { studentId, tuan: Object.fromEntries(KN.map((k) => [k, w.periodId])), force: true, hoanTac: true, ...(loai === 'them' ? { them: true } : { attemptNo: data.ke.so }) });
      const lamMoi = () => { for (const k of ['/ke-hoach-test', '/attempts', '/cham', '/cycles', '/students']) invalidate(k); onXong(); };
      baoXepCoHoanTac(toast, [r.dao], 'ok', t('Đã thêm {dot} · {tuan} · {ten}', { dot: `MT${data[loai].so}`, tuan: tuanLich(w.weekStart, homNay), ten }), lamMoi);
      lamMoi(); onDong();
    } catch (e: any) { setLoi(e.message); reload(); } finally { setBusy(false); }
  };

  return (
    <HopNeo neo={neo} nhan={t('Thêm MT')} rong={300} lop="grid gap-3.5 p-3.5" onNgoai={() => { if (!busy) onDong(); }}>
      {error ? <p className="m-0 text-sm text-bad" role="alert">{error.message} <button type="button" className="hs-nut-chu" onClick={reload}>{t('Thử lại')}</button></p>
        : !data ? <p className="m-0 text-sm text-dim" role="status">{t('Đang tải…')}</p>
        : !loai || !w ? <p className="m-0 text-sm text-dim">{t('Không còn tuần trống trước MT kế')}</p> : <>
          {co.length > 1 ? <div className="flex"><BoLocDoan v8 ariaLabel={t('Loại')} value={loai} onChange={(k) => { setLoai(k); setTuan(null); }} muc={co.map((k) => ({ key: k, nhan: `MT${data[k].so}` }))} /></div>
            : <b className="text-[15px]">MT{data[loai].so}</b>}
          <Truong nhan={t('Tuần')}>
            <select className="field w-full" aria-label={t('Tuần')} disabled={busy} value={w.periodId} onChange={(e) => setTuan(Number(e.target.value))}>
              {ds.map((x) => <option key={x.periodId} value={x.periodId}>{tuanLich(x.weekStart, homNay)}</option>)}
            </select>
          </Truong>
          {w.sat.length > 0 && <p className="m-0 text-[13px] text-dim" role="status">{t('Cách {dot} một tuần', { dot: w.sat.join(', ') })}</p>}
        </>}
      {loi && <p className="m-0 text-[13px] font-semibold text-bad" role="alert">{loi}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn" disabled={busy} onClick={onDong}>{t('Đóng')}</button>
        {w && <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void luu()}>{busy ? t('Đang lưu…') : t('Lưu')}</button>}
      </div>
    </HopNeo>
  );
}
