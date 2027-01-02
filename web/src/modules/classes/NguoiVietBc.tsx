import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { useTimNguoi } from '../congViec/KhoiGiaoViec.tsx';
import { ngay, type NguoiViet } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** Máy chủ `server/src/classes/nguoiVietBc.ts` `chonNguoiViet`. */
type DsChon = { dangDay: (NguoiViet & { cot: string[] })[]; tungDay: (NguoiViet & { den: string })[]; macDinh: NguoiViet[]; nguoiCu: number | null; branchId: number | null };

/** Tên người viết trên màn: chính người xem = "Bạn". */
export const tenViet = (g: NguoiViet, toiId: number | null | undefined) => (g.id === toiId ? t('Bạn') : g.ten);

/**
 * Đợt 32b (N459, N463 ③, khung v73): tên người viết Báo cáo PH bấm được — ở đầu cột (cả lớp) và trong panel viết (cả lớp, riêng một HV). Hộp ngay dưới tên, chọn là
 * lưu, "✓ Đã lưu · Hoàn tác" ngay dưới tên. Chỉ vẽ khi người xem đổi được (`TrangBc.doiNguoi`); máy chủ kiểm lại quyền và 409.
 */
export function ONguoiViet({ lopId, dot, phan, hv = null, nguoi, ten, tenDu = ten, lon = false }: {
  lopId: number; dot: string; phan: { khoa: string; ten: string }; /** null = cả cột. */ hv?: { id: number; ten: string } | null;
  /** Người đang viết (hai GV cùng cột → hai người). */ nguoi: readonly NguoiViet[]; /** Chữ trên nút. */ ten: string; /** Tên đủ ở title khi nút ghi tên rút gọn. */ tenDu?: string; /** Trong panel: chữ 14, đậm, "Đã lưu" cùng dòng. */ lon?: boolean;
}) {
  const [mo, setMo] = useState(false);
  const [vua, setVua] = useState<number | null>(null);   // lượt đổi vừa lưu — Hoàn tác đúng lượt đó
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const nut = useRef<HTMLButtonElement>(null);
  const duong = `/classes/${lopId}/bao-cao-ph`;
  /* Bảng, panel đang mở, Theo dõi và số việc cùng đổi theo người mới; bài đang gõ trong panel không mất (`PanelVietBc` giữ form riêng). */
  const lamMoi = () => { invalidate(duong); invalidate('/bao-cao-ph/theo-doi'); invalidate('/my-work'); };
  const hoanTac = async () => {
    setDang(true); setLoi(null);
    try { await api.post(`${duong}/nguoi`, { dot, hoanTac: vua }); setVua(null); nut.current?.focus(); lamMoi(); }
    catch (e: any) { setLoi(e?.message ?? t('Chưa hoàn tác được — thử lại.')); if (e instanceof ApiError && e.status === 409) { setVua(null); lamMoi(); } }
    finally { setDang(false); }
  };
  return (
    <span className={lon ? 'inline-flex flex-wrap items-center gap-x-2.5' : 'block'}>
      <button ref={nut} type="button" className={`bc-nguoi${lon ? ' lon' : ''}`} aria-haspopup="dialog" aria-expanded={mo} title={`${tenDu} · ${t('Đổi người viết')}`} onClick={() => setMo(!mo)}>
        {ten}<span aria-hidden className="mui">▾</span>
      </button>
      {vua !== null && !loi && (
        <span role="status" className={`${lon ? '' : 'block '}whitespace-nowrap text-xs font-medium text-ok`}>✓ {t('Đã lưu')} · <button type="button" className="link appearance-none border-0 bg-transparent p-0 font-semibold" disabled={dang} onClick={() => void hoanTac()}>{t('Hoàn tác')}</button></span>
      )}
      {loi && <span role="alert" className={`${lon ? '' : 'block '}text-xs font-medium text-bad`}>⚠ {loi}</span>}
      {mo && (
        <HopNeo neo={nut} nhan={t('Đổi người viết')} rong={300} lop="bc-hop p-1.5" ngayDuoi onNgoai={() => setMo(false)}>
          <HopChon duong={`${duong}/nguoi`} dot={dot} phan={phan} hv={hv} nguoi={nguoi} onDong={() => setMo(false)}
            onXong={(luot) => { setMo(false); setLoi(null); if (luot !== null) setVua(luot); lamMoi(); }} />
        </HopNeo>
      )}
    </span>
  );
}

function HopChon({ duong, dot, phan, hv, nguoi, onDong, onXong }: {
  duong: string; dot: string; phan: { khoa: string; ten: string }; hv: { id: number; ten: string } | null; nguoi: readonly NguoiViet[]; onDong: () => void; onXong: (luot: number | null) => void;
}) {
  const { data, error, reload } = useApi<DsChon>(`${duong}?dot=${encodeURIComponent(dot)}&phan=${encodeURIComponent(phan.khoa)}${hv ? `&em=${hv.id}` : ''}`, [duong, dot, phan.khoa, hv?.id]);
  const [khac, setKhac] = useState(false);
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const than = useRef<HTMLDivElement>(null);
  const mot = nguoi.length === 1 ? nguoi[0] : null;
  const tim = useTimNguoi(undefined, data?.branchId, mot?.id);
  /* Danh sách về → con trỏ vào người đang viết (không có thì dòng đầu). */
  const coDs = !!data;
  useEffect(() => { if (coDs) (than.current?.querySelector<HTMLElement>('[aria-current]') ?? than.current?.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true }); }, [coDs]);
  /* Màn thấp hộp phải cuộn: bấm "Người khác…" → ô tìm lên đầu phần thấy, danh sách tên nằm ngay dưới. */
  const oKhac = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!khac) return undefined;
    const h = setTimeout(() => oKhac.current?.scrollIntoView({ block: 'start' }), 60);   // sau khi `HopNeo` đo lại và kẹp cao
    return () => clearTimeout(h);
  }, [khac]);
  const luu = async (userId: number | null) => {
    if (dang || !data) return;
    if (userId !== null && userId === mot?.id) { onDong(); return; }
    setDang(true); setLoi(null);
    try { onXong((await api.post<{ luot: number | null }>(duong, { dot, phan: phan.khoa, studentId: hv?.id ?? null, userId, nguoiCu: data.nguoiCu })).luot); }
    catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); setDang(false); if (e instanceof ApiError && e.status === 409) reload(); }
  };
  const phim = (e: KeyboardEvent) => {
    if (khac || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    const ds = [...(than.current?.querySelectorAll<HTMLElement>('button') ?? [])], i = ds.indexOf(document.activeElement as HTMLElement);
    e.preventDefault(); ds[(i + (e.key === 'ArrowDown' ? 1 : -1) + ds.length) % ds.length]?.focus();
  };
  const dong = (g: NguoiViet, phu?: ReactNode) => (
    <button key={g.id} type="button" className="bc-chon" aria-current={g.id === mot?.id || undefined} disabled={dang} onClick={() => void luu(g.id)}>
      <span aria-hidden className="tick">{g.id === mot?.id ? '✓' : ''}</span><span className="min-w-0">{g.ten}</span>{phu && <small>{phu}</small>}
    </button>
  );
  const nhom = (ten: string, ds: ReactNode[]) => ds.length > 0 && <div role="group" aria-label={ten}><div className="px-2.5 pb-0.5 pt-2 text-xs font-semibold text-dim">{ten}</div>{ds}</div>;
  const la = data && mot && ![...data.dangDay, ...data.tungDay].some((g) => g.id === mot.id);
  return (
    <div ref={than} onKeyDown={phim}>
      <h4 className="m-0 px-2.5 pb-1 pt-2 text-sm font-bold">{phan.ten} · {hv ? hv.ten : t('cả lớp')}</h4>
      {error ? <p role="alert" className="m-0 px-2.5 py-2 text-[13px] text-bad">⚠ {error.message} <button type="button" className="link border-0 bg-transparent p-0" onClick={reload}>{t('Thử lại')}</button></p>
        : !data ? <p className="m-0 px-2.5 py-2 text-[13px] text-dim">{t('Đang tải…')}</p> : <>
          {la && dong(mot)}
          {nhom(t('Đang dạy lớp'), data.dangDay.map((g) => dong(g, g.cot.map((c) => dich(c)).join(' '))))}
          {nhom(t('Từng dạy lớp'), data.tungDay.map((g) => dong(g, t('đến {ngay}', { ngay: ngay(g.den) }))))}
          <div aria-hidden className="mx-1 my-1.5 h-px bg-[color:var(--line)]" />
          {khac ? (
            <div ref={oKhac} className="px-1 pb-1">
              <ChonNguoi value={null} onChange={(v) => { if (v?.kieu === 'tai_khoan') void luu(v.id); }} nhom="nhan_vien" tim={tim} tinh tuMo choToi={false} choNgoai={false}
                placeholder={t('Gõ tên người')} ariaLabel={t('Người viết mới')} tieuDe={t('Đổi người viết')} />
            </div>
          ) : <button type="button" className="bc-chon" disabled={dang} onClick={() => setKhac(true)}><span aria-hidden className="tick" />{t('Người khác…')}</button>}
          {data.nguoiCu !== null && (
            <button type="button" className="bc-chon" disabled={dang} onClick={() => void luu(null)}><span aria-hidden className="tick" />{t('Về mặc định')}<small>{data.macDinh.map((g) => g.ten).join(', ')}</small></button>
          )}
        </>}
      {loi && <p role="alert" className="m-0 px-2.5 py-1.5 text-[13px] text-bad">⚠ {loi}</p>}
    </div>
  );
}
