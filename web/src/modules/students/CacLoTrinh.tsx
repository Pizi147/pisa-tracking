import { useRef, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ROUTE_KHAC, ROUTE_LO_TRINH_MOI, chuKetQuaKyThi, type KetQuaKyThi } from '@shared/domain/index.ts';
import type { TrangThaiBuocTiep } from './PanelBuocTiep.tsx';
import { Nhan, type ToneNhan } from '../../ui/Nhan.tsx';
import { NutChon } from '../../ui/ui.tsx';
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
  /** GVCN lúc lộ trình đóng. */ gvcn?: string | null;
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
      <button type="button" className="appearance-none border-0 bg-transparent p-0 text-left font-bold text-slate-100 hover:text-white tai-cho"
        aria-expanded={mo} onClick={() => { setMo(!mo); setVua(null); }}>{ten}</button>
      {mo && (
        <span role="group" aria-label={t('Lộ trình')} className="flex flex-wrap gap-1.5" onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); setMo(false); } }}>
          {LT_CHON.map((k) => <NutChon dau={null} key={k} nho chon={d.route === k} disabled={dang} onClick={() => void chon(k)}>{k}</NutChon>)}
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

const NUT_CHU = 'link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0';

/** Nhãn hướng tiếp: Học lại vàng · Kết thúc / Chuyển lớp xám · còn lại xanh dương (như mockup). */
export const toneHuong = (h: string): ToneNhan => (h === 'Học lại' ? 'soon' : h === 'Kết thúc' || h === 'Chuyển lớp' ? 'muted' : 'doing');
