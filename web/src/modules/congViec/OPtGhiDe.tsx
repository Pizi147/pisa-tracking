import { useContext, useRef, useState } from 'react';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { NUT_DONG } from '../../ui/KhungPanel.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { BaoDaGiao, HopNho, useTimNguoi } from './KhoiGiaoViec.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { dich, t } from '@shared/i18n/index.ts';

import { TenGon } from './TenGon.tsx';
import { AnhNguoi } from '../../ui/AnhNguoi.tsx';
import { O_TRONG } from '@shared/domain/index.ts';

type Nguoi = { id: number; ten: string | null };
/** Máy chủ `server/src/worklist/ghiDe.ts` `HopGhiDe`. */
type Hop = { loai: string; khoa: string; tieuDe: string; phuTrach: Nguoi | null; macDinh?: Nguoi | null; ungVien: (Nguoi & { nhom?: string; phu?: string })[]; branchId: number | null; /** Báo cáo PH: lượt đổi — Hoàn tác. */ luot?: number | null };
type DoiXong = (ten: string | null, macDinh: string | null | undefined, khoa: string) => void;
const duong = (loai: string, khoa?: string) => `/ghi-de/${loai}${khoa ? `?khoa=${encodeURIComponent(khoa)}` : ''}`;

/**
 * N154 PR2 (chủ SP 08/12 "bấm vào cái sửa được luôn hiện box chọn người"): cột Phụ trách của dòng việc TÍNH LÚC ĐỌC (Khai bậc, Kỳ vọng, Báo cáo PH…) —
 * Head / GĐCN / QT (`it.doiNguoi` máy chủ gắn) bấm tên → hộp nhỏ chọn BẤT KÌ AI còn làm việc (PR-83: ô chọn chung, người liên quan máy chủ gửi lên đầu)
 * + "Về mặc định". Người khác chỉ thấy tên.
 * Lưu ngay; Hoàn tác = đổi lại người cũ (toast).
 */
export function OPtGhiDe({ it, ten, onDoi }: { it: Pick<WorkItem, 'doiNguoi' | 'ownerId'>; ten: string;
  /** Panel (Đợt 3 · f): tên mới vừa lưu (null = về mặc định; `macDinh` = tên người theo luật khi máy chủ biết; `khoa` = khoá việc sau khi đổi) — vẽ ngay tại ô. */ onDoi?: DoiXong }) {
  const [mo, setMo] = useState(false);
  const nut = useRef<HTMLButtonElement>(null);
  const d = it.doiNguoi!;
  /* N369: panel vẽ ảnh cạnh tên (cột danh sách chỉ chữ). Người vừa đổi giữ tới khi dòng việc về bản mới. */
  const [vua, setVua] = useState<{ tu: number | null; id: number | null; khoa: string } | null>(null);
  const moi = vua && vua.tu === it.ownerId ? vua : null, ptId = moi ? moi.id : it.ownerId;
  const dong = () => { setMo(false); nut.current?.focus(); };
  return (
    /* Bấm trong ô (kể cả hộp nổi — sự kiện React đi qua cổng) không mở panel của dòng. */
    <span className="cvA-pt relative" onClick={(e) => e.stopPropagation()}>
      <button ref={nut} type="button" className="cvA-pt-bam" aria-haspopup="dialog" aria-expanded={mo} title={t('Đổi người phụ trách')} onClick={() => setMo(!mo)}>
        {ten && onDoi && ptId ? <span className="nguoi-anh"><AnhNguoi id={ptId} ten={ten} co={24} /><TenGon ten={ten} /></span> : ten ? <TenGon ten={ten} /> : O_TRONG}<span aria-hidden className="mui">▾</span>
      </button>
      {mo && <HopNho nhan={t('Đổi người phụ trách')} nut={nut} onDong={dong}><HopGhiDe loai={d.loai} khoa={moi?.khoa ?? d.khoa} dangLam={ptId ?? null} onDong={dong} onDoi={onDoi} onId={(id, khoa) => setVua({ tu: it.ownerId, id, khoa })} /></HopNho>}
    </span>
  );
}

function HopGhiDe({ loai, khoa, dangLam, onDong, onDoi, onId }: { loai: string; khoa: string; dangLam: number | null; onDong: () => void; onId: (id: number | null, khoa: string) => void; onDoi?: DoiXong }) {
  const toast = useToast();
  const baoDaGiao = useContext(BaoDaGiao);
  const { data, error } = useApi<Hop>(duong(loai, khoa), [loai, khoa]);
  const [chon, setChon] = useState<Nguoi | null>(null);
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const cu = data?.phuTrach ?? null;
  /* Đợt 32b: khoá việc Báo cáo PH mang người đang viết → đổi xong máy chủ trả khoá mới + `luot`; Hoàn tác gửi lại đúng hai thứ đó. */
  const gui = (userId: number | null, phuTrachCu: number | null, hoanTac?: Hop) => api.post<Hop>(duong(loai), { khoa, userId, phuTrachCu, ...(hoanTac ? { hoanTac: true, khoa: hoanTac.khoa, luot: hoanTac.luot } : {}) });
  const doi = async (moi: Nguoi | null) => {
    setDang(true); setLoi(null);
    try {
      const r = await gui(moi?.id ?? null, cu?.id ?? null);
      invalidate('/my-work'); onId(moi?.id ?? r.macDinh?.id ?? null, r.khoa); onDoi?.(moi?.ten ?? null, r.macDinh?.ten, r.khoa); baoDaGiao?.();
      const key = `ghi-de:${loai}:${khoa}`;
      toast.hoanTac(moi ? t('Đã đổi người phụ trách: {ten}', { ten: moi.ten ?? '' }) : t('Về mặc định'), async () => {
        try { const h = await gui(cu?.id ?? null, moi?.id ?? null, r); invalidate('/my-work'); onId(cu?.id ?? h.macDinh?.id ?? null, h.khoa); onDoi?.(cu?.ten ?? null, h.macDinh?.ten, h.khoa); baoDaGiao?.(); toast.push('ok', t('Đã hoàn tác'), { key }); }
        catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); }
      }, { key });
      onDong();
    } catch (e: any) {
      if (e instanceof ApiError && e.status === 409) {   // K2-L11: người khác vừa đổi → dòng ra người mới ngay, không bắt mở lại hộp
        const h = loai === 'bc_ph' ? null : await api.get<Hop>(duong(loai, khoa)).catch(() => null);   // khoá Báo cáo PH mang người viết cũ: người mới chỉ có ở danh sách
        invalidate('/my-work');
        if (h) { onId(h.phuTrach?.id ?? h.macDinh?.id ?? null, h.khoa); onDoi?.(h.phuTrach?.ten ?? null, h.macDinh?.ten, h.khoa); }
        baoDaGiao?.();
        toast.push('error', h?.phuTrach?.ten ? t('Vừa đổi sang {ten}', { ten: h.phuTrach.ten }) : t('Người khác vừa đổi người phụ trách'));
        onDong();
        return;
      }
      setLoi(e?.message ?? t('Không lưu được'));
    } finally { setDang(false); }
  };
  /* Bỏ người đang làm (được giao hoặc theo luật) — chọn lại chính họ không đổi gì. */
  const tim = useTimNguoi(data?.ungVien, data?.branchId, cu?.id ?? dangLam);
  return (
    <div className="grid w-[420px] max-w-full">
      <div className="flex items-start gap-3 border-b px-4 py-3" style={{ borderColor: 'var(--line)' }}>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <b className="text-[14px] font-bold">{t('Đổi người phụ trách')}</b>
          {data && <span className="text-[13px] text-dim">{dich(data.tieuDe)}</span>}
        </div>
        <button type="button" className={NUT_DONG} aria-label={t('Đóng')} onClick={onDong}>✕</button>
      </div>
      <div className="grid gap-2 px-4 py-3">
        {error ? <p role="alert" className="m-0 text-[13px] text-bad">⚠ {error.message}</p>
          : !data ? <p className="m-0 text-[13px] text-dim">{t('Đang tải…')}</p>
          : <ChonNguoi value={chon ? { kieu: 'tai_khoan', id: chon.id, ten: chon.ten ?? '' } : null} onChange={(v) => { setChon(v?.kieu === 'tai_khoan' ? { id: v.id, ten: v.ten } : null); setLoi(null); }}
              nhom="nhan_vien" tim={tim} tinh tuMo choToi={false} choNgoai={false} placeholder={t('Gõ tên người')} ariaLabel={t('Người phụ trách mới')} tieuDe={t('Đổi người phụ trách')} />}
        {loi && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loi}</p>}
      </div>
      {/* Nhấn nút chân không làm ô tìm mất focus (như hộp Đổi người của khung việc). */}
      <div onMouseDown={(e) => e.preventDefault()} className="flex flex-wrap items-center gap-2 border-t px-4 py-2.5" style={{ borderColor: 'var(--line)' }}>
        <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" disabled={!cu || dang} onClick={() => void doi(null)}>{t('Về mặc định')}</button>
        <span className="ml-auto flex gap-2">
          <button type="button" className="btn min-h-[44px] sm:min-h-[36px]" disabled={dang} onClick={onDong}>{t('Đóng')}</button>
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" disabled={!chon || dang} onClick={() => chon && void doi(chon)}>{dang ? t('Đang lưu…') : t('Giao')}</button>
        </span>
      </div>
    </div>
  );
}
