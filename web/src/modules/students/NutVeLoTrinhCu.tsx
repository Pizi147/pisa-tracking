import { useRef, useState } from 'react';
import { NHAN_SAU_THI, lopChonLoTrinhMoi } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { ChonLop } from '../../ui/ChonLop.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { Truong } from '../../ui/KhungPanel.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { LoiTaiNho } from '../../ui/ui.tsx';
import { LAM_MOI } from './hoSo/useThiThat.ts';
import type { TrangThaiBuocTiep } from './PanelBuocTiep.tsx';

/** `GET /cycles/:id/ve-lo-trinh-cu` (máy chủ `xemVeLoTrinhCu`). */
type Xem = { loTrinh: string; loTrinhMoi: string; lop: { id: number; code: string } | null; chonLop: boolean; giu: boolean; ve: 'tam_dung' | 'luu_tru' | null };
type Vao = { b: TrangThaiBuocTiep; ten: string; className: string; onXong: () => void };

/**
 * N558: "Về lộ trình cũ" (Lộ trình mới đã chạy, `veCu`) thay nút Hoàn tác của Bước tiếp, không hạn thời gian; hộp nhỏ ngay dưới nút nói HV về đâu, lộ trình mới còn hay gỡ.
 * Vừa về xong (`daoVeCu`): cùng chỗ là nút Hoàn tác của chính lần về. Dùng chung ở khung Thi thật (hồ sơ), panel Bước tiếp, panel Thi thật.
 */
export function NutVeLoTrinhCu({ b, ten, className, onXong }: Vao) {
  const toast = useToast();
  const nut = useRef<HTMLButtonElement>(null);
  const [mo, setMo] = useState(false);
  const [dang, setDang] = useState(false);
  const key = `ve-lo-trinh-cu:${b.cycleId}`;
  const xong = () => { LAM_MOI.forEach((k) => invalidate(k)); onXong(); };
  const hoanTac = async (dao: number | string) => {
    setDang(true);
    try { await api.post(`/cycles/${b.cycleId}/ve-lo-trinh-cu/hoan-tac`, { dao }); toast.push('ok', t('Đã hoàn tác'), { key }); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được'), { key }); }
    setDang(false); xong();
  };
  if (!b.veCu) return b.daoVeCu ? <button type="button" className={className} disabled={dang} onClick={() => void hoanTac(b.daoVeCu!)}>{t('Hoàn tác về lộ trình cũ')}</button> : null;
  return (
    <>
      <button ref={nut} type="button" className={className} aria-haspopup="dialog" aria-expanded={mo} onClick={() => setMo(!mo)}>{t('Về lộ trình cũ')}</button>
      {mo && <Hop b={b} neo={nut} onDong={() => setMo(false)} onDaVe={(x, r) => {
        setMo(false);
        toast.hoanTac(t('{ten} · Đã về {x}', { ten, x }), () => void hoanTac(r.dao!), { key });
        if (r.khongMoLai.length) toast.push('info', t('Chưa mở lại được: {ds}', { ds: r.khongMoLai.join(', ') }));
        xong();
      }} />}
    </>
  );
}

function Hop({ b, neo, onDong, onDaVe }: { b: TrangThaiBuocTiep; neo: React.RefObject<HTMLButtonElement | null>; onDong: () => void; onDaVe: (x: string, r: { dao: number | null; khongMoLai: string[] }) => void }) {
  const { data: x, error, reload } = useApi<Xem>(`/cycles/${b.cycleId}/ve-lo-trinh-cu`, [b.cycleId]);
  const ds = useApi<{ lop: Parameters<typeof lopChonLoTrinhMoi>[1] }>(x?.chonLop ? `/students/${b.studentId}/hoc-lai/lop-dich` : null, [b.studentId, x?.chonLop]);
  const [lopId, setLopId] = useState<number | null>(null);
  const [bam, setBam] = useState(false);
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const lops = lopChonLoTrinhMoi(b.route ?? 'LT1', ds.data?.lop ?? []).filter((l) => l.id !== x?.lop?.id);
  const lop = x?.chonLop ? lops.find((l) => l.id === lopId)?.ma : x?.lop?.code;
  const ve = async () => {
    setBam(true);
    if (!x || !lop) return;
    setDang(true); setLoi(null);
    try { onDaVe(`${x.loTrinh} · ${lop}`, await api.post(`/cycles/${b.cycleId}/ve-lo-trinh-cu`, x.chonLop ? { lopId } : {})); }
    catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); setDang(false); reload(); }
  };
  return (
    <HopNeo neo={neo} nhan={t('Về lộ trình cũ')} rong={340} lop="grid gap-3 p-3.5" onNgoai={() => { if (!dang) onDong(); }}>
      {error && !x ? <p className="m-0 text-sm text-bad" role="alert">{error.message} <button type="button" className="hs-nut-chu" onClick={reload}>{t('Thử lại')}</button></p>
        : !x ? <p className="m-0 text-sm text-dim" role="status">{t('Đang tải…')}</p> : <>
          <b className="text-sm">{t('Về {x}', { x: [x.loTrinh, x.chonLop ? null : x.lop?.code, x.ve === 'tam_dung' ? NHAN_SAU_THI.tam_dung : x.ve === 'luu_tru' ? t('Lưu trữ') : null].filter(Boolean).join(' · ') })}</b>
          {x.chonLop && <Truong nhan={t('Lớp')}>
            {ds.error && !ds.data ? <LoiTaiNho chu={t('Không tải được lớp.')} onRetry={ds.reload} className="" />
              : <ChonLop ariaLabel={t('Lớp')} value={lopId} onChange={setLopId} tat={dang} invalid={bam && !lopId} khongKhop={ds.data ? undefined : t('Đang tải…')} ds={lops} />}
            <p className={`m-0 mt-1 text-[13px] ${bam && !lopId ? 'text-bad' : 'text-dim'}`} role={bam && !lopId ? 'alert' : undefined}>{x.lop ? t('{lop} đã kết thúc, chọn lớp khác', { lop: x.lop.code }) : t('Chọn lớp')}</p>
          </Truong>}
          <p className="m-0 text-sm text-dim">{x.giu ? t('{lt}: giữ ở hồ sơ, đã đóng', { lt: x.loTrinhMoi }) : t('{lt}: chưa có dữ liệu, gỡ bỏ', { lt: x.loTrinhMoi })}</p>
        </>}
      {loi && <p className="m-0 text-[13px] font-semibold text-bad" role="alert">{loi}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn" disabled={dang} onClick={onDong}>{t('Đóng')}</button>
        {x && <button type="button" className="btn btn-primary" disabled={dang} onClick={() => void ve()}>{dang ? t('Đang lưu…') : t('Về lộ trình cũ')}</button>}
      </div>
    </HopNeo>
  );
}
