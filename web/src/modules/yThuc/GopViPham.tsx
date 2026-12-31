import { useEffect, useState } from 'react';
import { api } from '../../lib/api.ts';
import { DauMuc } from '../../ui/DauMuc.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { bacDu, laChoXuLy, ngayNgan, VI_PHAM_TOI_DA_LAN } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { DongViPham, DsViPham, nhanVp } from './DongViPham.tsx';
import { choCon, tichSan } from './chonLan.ts';
import type { XuLyView } from './kieu.ts';

/**
 * N303 (+ N184): THÊM vi phạm / nhắc nhở vào lần xử lý đã có — khối ngay dưới "Vi phạm" của panel lần xử lý, không có gì để thêm thì không hiện.
 * `dangCho` (lần chưa hoàn tất): các mục đang ở "Vi phạm đang chờ", tích sẵn mục chưa quyết + nhắc nhở. `het`: bấm "Thêm vi phạm" → mọi mục chưa vào lần nào.
 * Lưu = `PATCH /discipline-measures/:id/vi-pham` `{ them }` (bậc không đổi, TVV nhận việc bổ sung nếu đã báo PH); Hoàn tác = bỏ đúng các mục vừa thêm.
 */
export function GopViPham({ m, dangCho, het, tickThem, onDoi }: { m: XuLyView; dangCho: boolean; het: boolean; tickThem?: readonly number[]; onDoi: () => void }) {
  const toast = useToast();
  const ds = m.chuaXuLy.filter((v) => het || (dangCho && v.dangCho) || tickThem?.includes(v.id));
  const con = choCon(m.viPham.length);   // N384: chỗ còn của lần; hết thì danh sách vẫn hiện, không thêm được
  const khoa = `${con}:${ds.map((v) => v.id).join(',')}`;
  const [chon, setChon] = useState<ReadonlySet<number>>(new Set());
  const [busy, setBusy] = useState(false);
  useEffect(() => setChon(new Set(tichSan(ds.filter((v) => (ds.length === 1 && !v.quaCu) || tickThem?.includes(v.id) || (v.dangCho && (v.chiNhac || laChoXuLy({ t: v.trangThai, dung: v.dung })))), tickThem ?? [], con))), [khoa]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!ds.length) return null;

  const dat = (body: { them?: number[]; bo?: number[]; hoanTac?: true }) => api.patch(`/discipline-measures/${m.id}/vi-pham`, body).then(onDoi);
  const gop = async () => {
    const ids = [...chon];
    setBusy(true);
    try {
      await dat({ them: ids });
      toast.hoanTac(t('Đã thêm {n} mục vào {nhan}', { n: ids.length, nhan: bacDu(dich(m.nhan)) }),
        () => void dat({ bo: ids, hoanTac: true }).catch((e) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'))));
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  const doi = (id: number) => setChon((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else if (n.size < con) n.add(id); return n; });
  const du = chon.size >= con;
  /* K9-L18: mục đã ghi nhận hết (vừa bỏ tích ở form Xử lý) thì không còn là "mới". */
  const tieuDe = het ? t('Vi phạm khác') : ds.every((v) => v.trangThai === 'da_ghi_nhan') ? t('Đã ghi nhận') : t('Vi phạm mới');

  return (
    <section aria-label={tieuDe} className="muc-pn">
      <DauMuc chu={tieuDe} so={du ? `${m.viPham.length + chon.size}/${VI_PHAM_TOI_DA_LAN}` : ds.length} phai={
        <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-[30px]" disabled={busy || !chon.size} onClick={() => void gop()}>
          {busy ? t('Đang lưu…') : t('Thêm · {n}', { n: chon.size })}
        </button>} />
      <DsViPham>
        {/* N236: một mục thì không ô tích (không có gì để chọn); N451: mục quá cũ luôn có ô, tự tích mới vào. */}
        {ds.map((v) => (
          <DongViPham key={v.id} v={v} ngay={ngayNgan(v.occurredOn)} tienTo={dich(v.categoryLabel)} nguoi={v.reportedByName} nhan={nhanVp(v)}
            nut={<span aria-hidden="true" />}
            truoc={ds.length < 2 && !v.quaCu ? undefined : <label className="-m-3 block cursor-pointer p-3"><input type="checkbox" className="block h-[18px] w-[18px] accent-[color:var(--accent)]" checked={chon.has(v.id)}
              disabled={busy || (du && !chon.has(v.id))} onChange={() => doi(v.id)} aria-label={t('Thêm: {ten} {ngay}', { ten: v.ten, ngay: ngayNgan(v.occurredOn) })} /></label>} />
        ))}
      </DsViPham>
    </section>
  );
}
