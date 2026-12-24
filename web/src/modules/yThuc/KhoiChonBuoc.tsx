import { Fragment, useId, useState } from 'react';
import { duLyDoBuoc, loiLyDoBo } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { KhoiTuyen } from './KhoiTuyen.tsx';
import type { Tuyen } from './kieu.ts';

type BuocChon = { kind: string; ten: string; /** Meeting: [người xếp lịch, người ghi kết quả]. */ nguoi: { id: number; ten: string | null }[]; tich: boolean; /** Q9: máy bỏ tích sẵn, không cần lý do. */ thiGan: boolean };
type DsChon = { updatedAt: string | null; buoc: BuocChon[]; duocChon: boolean; boThang: boolean };

/**
 * N434 (khung `thiet-ke/v70/chon-buoc-sos.html` ô 1, 2): dữ liệu + nháp của việc "Chọn bước phối hợp". Nháp giữ ở panel (không ở khối) — tích lại, lưu lỗi, 409 hay Hoàn tác
 * thì ô tích và chữ còn nguyên trong lần mở panel đó. `id` = dòng chọn (`cha.viecChon`), null = lượt đã mở tuyến.
 */
export function useChonBuoc(id: number | null) {
  const { data, error, reload } = useApi<DsChon>(id ? `/phoi-hop-sos/${id}/chon-buoc` : null, [id]);
  const [tich, setTich] = useState<Record<string, boolean>>({});
  const [chu, setChu] = useState<Record<string, string>>({});
  const [dang, setDang] = useState(false);
  const toast = useToast();
  const con = (b: BuocChon) => tich[b.kind] ?? b.tich;
  const canLyDo = (b: BuocChon) => !con(b) && !b.thiGan;
  const buoc = data?.buoc ?? [];
  useBaoDangSua(!!id && buoc.some((b) => canLyDo(b) && !!chu[b.kind]?.trim()));
  const du = buoc.length > 0 && buoc.every((b) => !canLyDo(b) || duLyDoBuoc(chu[b.kind]));
  const lamMoi = () => { invalidate('/tuyen'); invalidate('/my-work'); invalidate('/yeu-cau'); invalidate('/students'); };
  const moTuyen = async () => {
    if (!id || !data || !du || dang) return;
    setDang(true);
    try {
      const r = await api.post<{ hoanTacGiay: number }>(`/phoi-hop-sos/${id}/mo-tuyen`, { updatedAt: data.updatedAt, buoc: buoc.map((b) => b.kind), bo: buoc.filter((b) => !con(b)).map((b) => ({ kind: b.kind, lyDo: b.thiGan ? '' : chu[b.kind].trim() })) });
      toast.hoanTac(t('Đã mở'), () => void api.post(`/phoi-hop-sos/${id}/mo-tuyen/hoan-tac`).then(lamMoi, (e: any) => { toast.push('error', e?.message ?? t('Không lưu được')); lamMoi(); }),
        { key: `mo-tuyen:${id}`, ms: r.hoanTacGiay * 1000 });
      lamMoi();
    } catch (e: any) {
      toast.push('error', e?.message ?? t('Không lưu được'));
      reload(); invalidate('/tuyen');
    } finally { setDang(false); }
  };
  return { id, data, error, reload, buoc, con, canLyDo, chu, du, dang, moTuyen,
    doiTich: (b: BuocChon) => setTich((x) => ({ ...x, [b.kind]: !con(b) })), doiChu: (b: BuocChon, v: string) => setChu((x) => ({ ...x, [b.kind]: v })) };
}

/** Khối Tuyến lúc chưa mở: mỗi bước một ô tích, bỏ tích → ô "Lý do" ngay dưới dòng, rồi nút "Mở tuyến". Người chỉ xem: ô tích tắt, không nút. */
export function KhoiChonBuoc({ c, tuyen }: { c: ReturnType<typeof useChonBuoc>; tuyen: Tuyen }) {
  const goc = useId();
  const toi = useSession().session?.user?.id;
  if (!c.data) return c.error ? <ErrorState message={c.error.message} hint={c.error.hint} status={c.error.status} onRetry={c.reload} /> : <Skeleton rows={4} />;
  const { duocChon } = c.data;
  return <div>
    <KhoiTuyen tuyen={tuyen} anCha anCase chon={{
      id: c.id!,
      tien: <>{t('Chọn')} <b>{c.buoc.filter(c.con).length}/{c.buoc.length}</b></>,
      dong: <>
        {c.buoc.length > 1 && <li className="nhom"><span>{t('Cùng lúc · {n} bước', { n: c.buoc.length })}</span></li>}
        {c.buoc.map((b) => {
          const o = `${goc}-${b.kind}`, tich = c.con(b), ten = dich(b.ten), chu = c.chu[b.kind] ?? '', loi = !chu || duLyDoBuoc(chu) ? null : loiLyDoBo(chu) ?? t('Ít nhất 3 chữ cái');
          const ng = b.nguoi[0] ? (b.nguoi[0].id === toi ? t('Bạn') : b.nguoi[0].ten) : null;
          const ct = !tich && b.thiGan ? t('Thi thật trong 21 ngày') : b.nguoi[1]?.ten ? t('{ten} ghi kết quả', { ten: b.nguoi[1].id === toi ? t('Bạn') : b.nguoi[1].ten }) : null;
          return <Fragment key={b.kind}>
            <li className={`tb con chon-b${tich ? '' : ' tat'}`}>
              <input type="checkbox" id={o} checked={tich} disabled={!duocChon || c.dang} onChange={() => c.doiTich(b)} />
              <label className="tb-ten" htmlFor={o}>{ten}</label>
              <span className="tb-ng">{b.nguoi[0]?.id === toi ? <span className="ban">{ng}</span> : ng}</span><span className="tb-ct">{ct}</span><span className="tb-ngay" /><span />
              <span className="tb-phu2">{[ng, ct].filter(Boolean).join(' · ')}</span>
            </li>
            {duocChon && c.canLyDo(b) && <li className="chon-ld">
              <input autoFocus={!chu} className="field w-full" maxLength={200} value={chu} placeholder={t('Lý do')} aria-label={t('Lý do bỏ {ten}', { ten })} aria-required disabled={c.dang}
                aria-invalid={!!loi || undefined} aria-describedby={loi ? `${o}-loi` : undefined} onChange={(e) => c.doiChu(b, e.target.value)} />
              {loi && <span id={`${o}-loi`} className="mt-1 block text-xs text-late">{loi}</span>}
            </li>}
          </Fragment>;
        })}
      </>,
    }} />
    {duocChon && <div className="chon-nut"><button type="button" className="btn btn-primary" disabled={!c.du || c.dang} onClick={() => void c.moTuyen()}>{c.dang ? t('Đang lưu…') : t('Mở tuyến')}</button></div>}
  </div>;
}
