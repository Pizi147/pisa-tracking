import { useEffect, useState } from 'react';
import { api } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { bacDu, ngay } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { DongViPham } from './DongViPham.tsx';
import type { XuLyView } from './kieu.ts';

/** Cụm "Chờ xử lý" (cùng `laCho` của XacNhanXuLyPanel): chưa xử lý, chưa vào Lịch sử, không Dừng. */
const CHO: ReadonlySet<string> = new Set(['moi', 'can_xu_ly', 'qua_han']);

/**
 * N184 (chủ SP 10/12): MỘT em MỘT lần xử lý đang đi (chờ Head duyệt / đã duyệt chưa thực hiện) — vi phạm mới không tạo lần mới mà GỘP vào lần này.
 * Hiện ở panel lần đang đi (Thực hiện xử lý · Xem xử lý); "Xử lý vi phạm" của em mở thẳng tới đây với vi phạm mới tích sẵn (`tickThem` = thêm vi phạm ở Lịch sử).
 * Lưu = `PATCH /discipline-measures/:id/vi-pham` (máy chủ kiểm quyền, việc Trao đổi với PH bổ sung khi TVV đã báo PH); Hoàn tác = đặt lại danh sách cũ.
 */
export function GopViPham({ m, tickThem, onDoi }: { m: XuLyView; tickThem?: readonly number[]; onDoi: () => void }) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const ds = m.chuaXuLy.filter((v) => (!v.dung && CHO.has(v.trangThai)) || tickThem?.includes(v.id));
  const khoa = ds.map((v) => v.id).join(',');
  const [chon, setChon] = useState<ReadonlySet<number>>(new Set());
  const [busy, setBusy] = useState(false);
  useEffect(() => setChon(new Set(ds.map((v) => v.id))), [khoa]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!m.coTheSua || (m.status !== 'cho_duyet' && m.status !== 'da_duyet') || !ds.length) return null;

  const nhan = bacDu(dich(m.nhan));
  const cu = m.viPham.map((v) => v.id);
  const dat = (ids: number[]) => api.patch(`/discipline-measures/${m.id}/vi-pham`, { violationIds: ids });
  const gop = async () => {
    setBusy(true);
    try {
      await dat([...cu, ...chon]);
      onDoi();
      toast.hoanTac(t('Đã gộp {n} vi phạm vào {nhan}', { n: chon.size, nhan }),
        () => void dat(cu).then(onDoi, (e) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'))));
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  const doi = (id: number) => setChon((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <section aria-label={t('Vi phạm mới')} className="grid grid-cols-[minmax(0,1fr)] gap-2.5 rounded-[10px] border px-3.5 pb-3 pt-3 max-sm:px-2.5"
      style={{ background: 'var(--surface-2)', borderColor: 'var(--accent-line)' }}>
      <div className="grid gap-0.5">
        <h4 className="m-0 text-sm font-semibold">{t('Vi phạm mới · {n}', { n: ds.length })}</h4>
        <p className="m-0 text-[13px] text-dim">
          {m.status === 'da_duyet' ? t('{ten} đang có {nhan} chưa thực hiện — gộp vào lần này, không tạo lần mới.', { ten: m.ten, nhan })
            : t('{ten} đang có {nhan} chờ Head duyệt — gộp vào lần này, không tạo lần mới.', { ten: m.ten, nhan })}
          {m.daBaoPh ? ` ${t('TVV nhận việc Trao đổi với PH bổ sung.')}` : ''}
        </p>
      </div>
      <ul className="m-0 list-none divide-y divide-[color:var(--line)] rounded-lg border p-0" style={{ background: 'var(--surface)', borderColor: 'var(--line)' }}>
        {/* N236: một vi phạm thì không ô tick (không có gì để chọn) — nút "Gộp vào lần này · 1". */}
        {ds.map((v) => (
          <li key={v.id} className="min-h-[48px] px-3 py-2 text-sm text-slate-200">
            <DongViPham v={v} ngay={ngay(v.occurredOn, homNay)} bo={!chon.has(v.id)} tienTo={dich(v.categoryLabel)}
              truoc={ds.length < 2 ? undefined : <label className="-m-3 shrink-0 cursor-pointer p-3"><input type="checkbox" className="mt-0.5 block h-[18px] w-[18px] accent-[color:var(--accent)]" checked={chon.has(v.id)}
                disabled={busy} onChange={() => doi(v.id)} aria-label={t('Gộp vào lần này: {ten} {ngay}', { ten: v.ten, ngay: ngay(v.occurredOn, homNay) })} /></label>}
              duoi={v.reportedByName ?? undefined} />
          </li>
        ))}
      </ul>
      <div className="flex justify-end">
        <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-[32px]" disabled={busy || !chon.size} onClick={() => void gop()}>
          {busy ? t('Đang lưu…') : t('Gộp vào lần này · {n}', { n: chon.size })}
        </button>
      </div>
    </section>
  );
}
