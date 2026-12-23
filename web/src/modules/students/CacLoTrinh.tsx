import { useRef, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ROUTE_KHAC, ROUTE_LO_TRINH_MOI, chuKetQuaKyThi, tuanLich, type KetQuaKyThi } from '@shared/domain/index.ts';
import type { TrangThaiBuocTiep } from './PanelBuocTiep.tsx';
import { Nhan, type ToneNhan } from '../../ui/Nhan.tsx';
import { Empty, ErrorState, NutChon, Skeleton } from '../../ui/ui.tsx';
import { useBamNgoai } from '../../ui/useBamNgoai.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { fmtBand } from '../../lib/format.ts';

export type KetQuaGon = { chinh: string; tone: 'ok' | 'soon' | 'late' | 'muted'; phu?: string; kyThi?: KetQuaKyThi; ovr?: number };
/** Chữ kết quả gọn theo tiếng của trang: số liệu máy chủ gửi (kỳ thi, Overall thi thật) ghép bằng t(); câu khác qua dich(). */
export const chuKetQuaGon = (k: KetQuaGon) => (k.kyThi ? (k.kyThi.khongThi ? t('Không thi') : t('Thi thật {kq}', { kq: chuKetQuaKyThi(k.kyThi) }))
  : k.ovr != null ? t('Thi thật {kq}', { kq: fmtBand(k.ovr) }) : dich(k.chinh));
export type DongCacLoTrinh = {
  id: number; ten: string; lop: string | null; thoiGian: string; dangHoc: boolean; ketQua: KetQuaGon | null; huong: string | null;
  /** OV-13m: lộ trình FT mới nhất có kết quả thi thật — "Đã xong · OVR …" + Chọn bước tiếp / Hẹn bắt đầu / chờ QL · TVV. */
  buocTiep: TrangThaiBuocTiep | null;
  /** N317 ⑥: lộ trình FT đã kết thúc, người xem đổi được lộ trình → tên bấm được, sửa nhãn ghi nhầm. */
  suaLt?: boolean; route?: string | null;
};

const LT_CHON = ROUTE_LO_TRINH_MOI.filter((k) => k !== ROUTE_KHAC);

/** Tên lộ trình. N317 ⑥ (K4, K5): lộ trình FT đã kết thúc ghi nhầm — bấm tên mở LT1 · LT2 · RF ngay dưới, chọn là lưu, "✓ Đã lưu · Hoàn tác" tại chỗ, sửa lại được. */
export function TenLoTrinh({ d, onDoi }: { d: DongCacLoTrinh; onDoi: () => void }) {
  const toast = useToast();
  const [mo, setMo] = useState(false);
  const [dang, setDang] = useState(false);
  const [vua, setVua] = useState<number | null>(null);   // id bản ghi Hoàn tác của lần vừa lưu
  const cum = useRef<HTMLSpanElement>(null);
  useBamNgoai(mo || vua != null, () => { setMo(false); setVua(null); }, cum);
  const ten = <>{dich(d.ten)}{d.dangHoc && !d.buocTiep && <span className="ml-2 align-middle"><Nhan tone="doing">{t('Đang học')}</Nhan></span>}</>;
  if (!d.suaLt) return ten;
  const xong = () => { ['/students', '/cycles', '/hoc-vien-lop'].forEach((x) => invalidate(x)); onDoi(); };
  const chon = async (route: string) => {
    if (route === d.route) { setMo(false); return; }
    setDang(true);
    try { const r = await api.post<{ dao: number }>(`/cycles/${d.id}/lo-trinh`, { route }); setVua(r.dao); setMo(false); xong(); }
    catch (e: any) { toast.push('error', e.message); }
    finally { setDang(false); }
  };
  const hoanTac = async () => {
    if (vua == null) return;
    setDang(true);
    try { await api.post(`/cycles/${d.id}/lo-trinh/hoan-tac`, { dao: vua }); setVua(null); xong(); }
    catch (e: any) { toast.push('error', e.message); }
    finally { setDang(false); }
  };
  return (
    <span ref={cum} className="inline-flex flex-col items-start gap-1.5 py-1.5">
      <button type="button" className="appearance-none border-0 bg-transparent p-0 text-left font-bold text-slate-100 underline decoration-dotted underline-offset-4 hover:text-white"
        aria-expanded={mo} onClick={() => { setMo(!mo); setVua(null); }}>{ten}</button>
      {mo && (
        <span role="group" aria-label={t('Lộ trình')} className="flex flex-wrap gap-1.5" onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); setMo(false); } }}>
          {LT_CHON.map((k) => <NutChon key={k} nho chon={d.route === k} disabled={dang} onClick={() => void chon(k)}>{k}</NutChon>)}
        </span>
      )}
      {vua != null && !mo && (
        <span role="status" className="inline-flex items-center gap-2 whitespace-nowrap text-[13px] font-normal text-slate-400">
          <span><span aria-hidden="true" className="text-ok">✓ </span>{t('Đã lưu')}</span>
          <button type="button" className={NUT_CHU} disabled={dang} onClick={() => void hoanTac()}>{t('Hoàn tác')}</button>
        </span>
      )}
    </span>
  );
}

/** Nhãn hướng tiếp: Học lại vàng · Kết thúc / Chuyển lớp xám · còn lại xanh dương (như mockup). */
export const toneHuong = (h: string): ToneNhan => (h === 'Học lại' ? 'soon' : h === 'Kết thúc' || h === 'Chuyển lớp' ? 'muted' : 'doing');

const toneXong = (kl: string | null): ToneNhan => (kl === 'not_reached' ? 'bad' : kl === 'reached' ? 'ok' : 'muted');
const NUT_CHU = 'link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0';

function KetQua({ d, onBuocTiep, onDoi }: { d: DongCacLoTrinh; onBuocTiep?: (cycleId: number) => void; onDoi: () => void }) {
  const { homNay } = useNgayNghiepVu();
  const toast = useToast();
  const k = d.ketQua;
  const bt = d.buocTiep;
  if (bt) {
    /* OV-13m (mockup bước tiếp §2): "Đã xong · OVR 6.5 · Đạt Target" (một hàm nhãn) + việc tiếp theo người xem. */
    const huyHen = async () => {
      try { await api.del(`/cycles/${d.id}/buoc-tiep`); } catch (e: any) { toast.push('error', e.message); return; }
      ['/students', '/lo-trinh', '/my-work', '/hoc-vien-lop'].forEach((x) => invalidate(x)); onDoi();
    };
    return (
      <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
        <Nhan tone={toneXong(bt.ketLuan)}>{dich(bt.daXong)}</Nhan>
        {bt.hen ? <><Nhan tone="muted">{t('Hẹn bắt đầu {tuan}', { tuan: tuanLich(bt.hen, homNay) })}</Nhan>{bt.coTheChon && <button type="button" className={NUT_CHU} onClick={() => void huyHen()}>{t('Huỷ hẹn')}</button>}</>
          : bt.chon ? <>{!d.dangHoc && d.huong && <Nhan tone={toneHuong(d.huong)}>{dich(d.huong)}</Nhan>}
            {/* SUA-LUU-TRU (việc 5): kết quả đổi sau khi chọn — nhắc nhẹ, mở panel Bước tiếp (không chặn). */}
            {bt.kqDaDoi && onBuocTiep && <button type="button" className={NUT_CHU} onClick={() => onBuocTiep(d.id)}>{t('Kết quả đã đổi — xem lại bước tiếp?')}</button>}</>
            : bt.coTheChon && onBuocTiep ? <button type="button" className={NUT_CHU} onClick={() => onBuocTiep(d.id)}>{t('Chọn bước tiếp ›')}</button>
              : bt.luuTru ? <span className="text-[12px] text-slate-500">{t('HV đang trong Lưu trữ')}</span>
              : <span className="text-[12px] text-slate-500">{t('Chờ chọn bước tiếp')}</span>}
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      {/* P13: KQ thi thật KET / PET — ghép từ số liệu (EN đúng), không dịch nguyên câu máy chủ. */}
      {k ? <Nhan tone={k.tone}>{chuKetQuaGon(k)}</Nhan> : <span className="text-slate-500">—</span>}
      {k?.phu && <span className="text-[12px] text-slate-500">{dich(k.phu)}</span>}
      {!d.dangHoc && d.huong && <Nhan tone={toneHuong(d.huong)}>{dich(d.huong)}</Nhan>}
    </span>
  );
}

/**
 * KHỐI "CÁC LỘ TRÌNH" (PR-TK, TK-8; mockup `mockup-tong-ket-lo-trinh-2026-10-06.html`, bản 2) — đầu tab Hành trình, LUÔN hiện (kể cả một lộ trình).
 * Đang học → "Học thuật ›" (sang tab Học thuật); đã đóng → kết quả từ BẢN CHỤP + hướng tiếp, nút "Tổng kết" mở ngăn. 375: mỗi lộ trình một thẻ.
 */
export function CacLoTrinh({ studentId, onTongKet, onHocThuat, onBuocTiep }: {
  studentId: number; onTongKet: (cycleId: number) => void; onHocThuat: () => void;
  /** OV-13m: "Chọn bước tiếp ›" mở panel Bước tiếp (hồ sơ `?buoc-tiep=`). */
  onBuocTiep?: (cycleId: number) => void;
}) {
  const { data, loading, error, reload } = useApi<DongCacLoTrinh[]>(`/students/${studentId}/lo-trinh`, [studentId]);
  const nut = (d: DongCacLoTrinh) => (d.dangHoc
    ? <button type="button" className="btn btn-sm btn-ghost min-h-[44px] sm:min-h-0" onClick={onHocThuat}>{t('Học thuật ›')}</button>
    : <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onTongKet(d.id)}>{t('Tổng kết')}</button>);
  return (
    <section className="card" aria-label={t('Các lộ trình')}>
      <header className="flex items-center gap-2 border-b px-4 py-3" style={{ borderColor: 'var(--line)' }}>
        <h2 className="m-0 text-sm font-semibold text-slate-200">{t('Các lộ trình')}</h2>
        {data && data.length > 0 && <span className="text-xs font-semibold tabular-nums text-slate-500">{data.length}</span>}
      </header>
      {error && <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />}
      {loading && !data && <div className="p-4"><Skeleton rows={3} /></div>}
      {data && data.length === 0 && <Empty title={t('Chưa có lộ trình nào')} />}
      {data && data.length > 0 && (
        <>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[640px] text-[13px]">
              <thead>
                <tr className="text-left text-[12px] text-slate-400">
                  <th className="px-4 py-2 font-semibold">{t('Lộ trình')}</th><th className="px-3 py-2 font-semibold">{t('Lớp')}</th>
                  <th className="px-3 py-2 font-semibold">{t('Thời gian')}</th><th className="px-3 py-2 font-semibold">{t('Kết quả')}</th><th className="w-28 px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {data.map((d) => (
                  <tr key={d.id} className="h-11 border-t align-middle" style={{ borderColor: 'var(--line)' }}>
                    <td className="px-4 font-bold text-slate-100"><TenLoTrinh d={d} onDoi={reload} /></td>
                    <td className="px-3 text-slate-300">{d.lop ?? '—'}</td>
                    <td className="whitespace-nowrap px-3 tabular-nums text-slate-300">{dich(d.thoiGian)}</td>
                    <td className="px-3"><KetQua d={d} onBuocTiep={onBuocTiep} onDoi={reload} /></td>
                    <td className="px-4 text-right">{nut(d)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="m-0 list-none p-0 sm:hidden">
            {data.map((d) => (
              <li key={d.id} className="border-t px-3 py-2.5 first:border-t-0" style={{ borderColor: 'var(--line)' }}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-100"><TenLoTrinh d={d} onDoi={reload} /></div>
                    <div className="text-xs text-slate-500">{d.lop ?? '—'} · <span className="tabular-nums">{dich(d.thoiGian)}</span></div>
                  </div>
                  {nut(d)}
                </div>
                <div className="mt-1.5"><KetQua d={d} onBuocTiep={onBuocTiep} onDoi={reload} /></div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
