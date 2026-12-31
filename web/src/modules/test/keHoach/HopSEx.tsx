import { useEffect, useRef, useState } from 'react';
import { api, cauHoanTacTrung, invalidate } from '../../../lib/api.ts';
import { Modal, NutDongHop } from '../../../ui/Drawer.tsx';
import { Truong } from '../../../ui/KhungPanel.tsx';
import { ONgay } from '../../../ui/ONgay.tsx';
import { HaiBan } from '../../../ui/HaiBan.tsx';
import { useToast } from '../../../ui/Toast.tsx';
import { Nhan } from '../../../ui/Nhan.tsx';
import { useKhoaCuoiTuan } from '../../../ui/ngayNghiepVu.ts';
import { kiemBand, NHAN_XET_TOI_DA } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import type { DongSEx } from './kieu.ts';

/**
 * HỘP MỘT LƯỢT S EXPERT (UI-CHAM-TEST, dieu-chinh-cuoi khu a) — Kế hoạch Test, cột S Ex. Thêm (`dong` null): chọn ngày rồi Lưu. Lượt có sẵn:
 * đổi ngày + Xoá chỉ khi `sua` (QL / Admin), điểm + nhận xét khi `cham`. Máy chủ kiểm quyền, band, ngày (`server/src/cham/sExpert.ts`);
 * lỗi lưu hiện trong hộp, chữ đã gõ giữ nguyên. Điểm S Ex không vào Overall / SOS (XM-1).
 */
export function HopSEx({ studentId, ten, dong, onDong, onXong }: {
  studentId: number; ten: string; dong: DongSEx | null; onDong: () => void; onXong: () => void;
}) {
  const toast = useToast();
  const [ngay, setNgay] = useState<string | null>(dong ? dong.ngay ?? dong.tuan : null);
  const [diem, setDiem] = useState(dong?.diem != null ? String(dong.diem) : '');
  const [nhanXet, setNhanXet] = useState(dong?.nhanXet ?? '');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  /* Đợt 71e (K8-L05): band, nhận xét lúc mở — chỉ gửi ô đã đổi; người khác vừa chấm (409) thì hiện hai bản ngay dưới ô đó. */
  const goc = useRef({ diem: dong?.diem ?? null, nhanXet: dong?.nhanXet ?? null });
  const [trung, setTrung] = useState<{ o: 'diem' | 'nhanXet'; bao: string; kia: string | null } | null>(null);
  const suaLich = !dong || dong.sua;
  const cham = !!dong?.cham;
  const band = diem.trim() === '' ? null : Number(diem.trim().replace(',', '.'));
  const loiBand = band === null ? null : kiemBand(band);
  /* P6 N15: S Ex chung khoá T6 → CN với MT — thêm / đổi ngày / xoá khi tuần gốc hoặc đích thuộc 3 tuần khoá (chấm điểm vẫn được). */
  const khoaCt = useKhoaCuoiTuan();
  const doiLich = suaLich && !!ngay && (!dong || ngay !== (dong.ngay ?? dong.tuan));
  const khoa = doiLich ? khoaCt(dong?.tuan, ngay) : null;
  const khoaXoa = dong ? khoaCt(dong.tuan) : null;

  const nxGui = nhanXet.trim() || null;
  const doiBand = cham && band !== goc.current.diem, doiNx = cham && nxGui !== (goc.current.nhanXet?.trim() || null);
  const nhanBan = () => { const kia = trung!.kia; if (trung!.o === 'diem') goc.current.diem = kia === null ? null : Number(kia); else goc.current.nhanXet = kia; setTrung(null); return kia ?? ''; };
  const [giuBan, setGiuBan] = useState(false);
  useEffect(() => { if (giuBan) { setGiuBan(false); void luu(); } }, [giuBan]);   // eslint-disable-line react-hooks/exhaustive-deps

  const lamMoi = () => { for (const k of ['/ke-hoach-test', '/cham', '/lich-su']) invalidate(k); onXong(); };
  /** Lưu xong: `hoan` = lượt gọi trả lại như cũ (không có = lưu y nguyên, không mời Hoàn tác). */
  const xong = (chu: string, id?: number, hoan?: () => Promise<unknown>) => {
    if (hoan) toast.hoanTac(chu, async () => {
      try { await hoan(); toast.push('ok', t('Đã hoàn tác')); lamMoi(); } catch (e: any) { toast.push('error', cauHoanTacTrung(e)); lamMoi(); }
    }, { key: `s-ex-${id}` });
    else toast.push('ok', chu);
    lamMoi(); onDong();
  };
  const luu = async () => {
    if (busy || trung) return;
    if (!ngay) { setLoi(t('Chọn ngày')); return; }
    if (loiBand) { setLoi(loiBand); return; }
    setBusy(true); setLoi(null);
    try {
      if (!dong) {
        const { id } = await api.post<{ id: number }>('/s-expert', { studentId, ngay });
        xong(t('Đã thêm S Ex · {ten}', { ten }), id, () => api.del(`/s-expert/${id}`));
      } else {
        const r = await api.put<{ tuan?: string; doi?: boolean }>(`/s-expert/${dong.id}`, { ...(doiLich ? { ngay } : {}), ...(doiBand ? { diem: band, diemLucMo: goc.current.diem } : {}), ...(doiNx ? { nhanXet: nxGui, nhanXetLucMo: goc.current.nhanXet } : {}) });
        /* B1-05: có điểm trước tuần của lượt → máy chủ dời lượt về tuần này (như Mock). */
        /* Đợt 37c: Hoàn tác gửi lại đúng ô vừa đổi. Máy tự dời tuần (`r.tuan`) thì trả cả tuần cũ — chỉ người sửa được lịch. */
        const cu = {
          ...(doiLich || (r?.tuan && dong.sua) ? (dong.ngay ? { ngay: dong.ngay } : { tuan: dong.tuan }) : {}),
          ...(doiBand ? { diem: goc.current.diem, diemLucMo: band } : {}),
          ...(doiNx ? { nhanXet: goc.current.nhanXet, nhanXetLucMo: nxGui } : {}),
        };
        xong(r?.tuan ? t('Đã lưu S Ex · {ten} · dời về tuần này', { ten }) : t('Đã lưu S Ex · {ten}', { ten }), dong.id,
          r?.doi ? () => api.put(`/s-expert/${dong.id}`, cu) : undefined);
      }
    } catch (e: any) {
      const o = e?.status === 409 ? e.details?.truong : null;
      if (o === 'diem' || o === 'nhanXet') setTrung({ o, bao: e.message, kia: e.details.hien ?? null }); else setLoi(e.message);
    } finally { setBusy(false); }
  };
  const xoa = async () => {
    if (!dong || busy) return;
    setBusy(true); setLoi(null);
    try {
      await api.del(`/s-expert/${dong.id}`);
      /* Máy chủ xoá mềm — Hoàn tác = khôi phục y như trước khi xoá (`POST /s-expert/:id/khoi-phuc`, có nhật ký). */
      toast.hoanTac(t('Đã xoá S Ex · {ten}', { ten }), async () => {
        try { await api.post(`/s-expert/${dong.id}/khoi-phuc`); toast.push('ok', t('Đã khôi phục S Ex · {ten}', { ten })); lamMoi(); }
        catch (e: any) { toast.push('error', e.message); }
      }, { key: `s-ex-${dong.id}` });
      lamMoi(); onDong();
    } catch (e: any) { setLoi(e.message); } finally { setBusy(false); }
  };

  return (
    <Modal open onClose={busy ? () => {} : onDong} viecChuaLuu={t('Nhận xét')} daSua={!busy && ((nxGui ?? '') !== (goc.current.nhanXet ?? '').trim() || diem !== (goc.current.diem != null ? String(goc.current.diem) : '') || ngay !== (dong ? dong.ngay ?? dong.tuan : null))} width="max-w-md" neo={{ rong: 400, nhan: t('S Ex') }} title={`${dong ? t('S Ex') : t('+ S Ex')} · ${ten}`}
      footer={(
        <>
          {dong?.sua && <button type="button" className="btn btn-danger mr-auto min-h-[44px] sm:min-h-0" disabled={busy || !!khoaXoa} title={khoaXoa ?? undefined} onClick={() => void xoa()}>{t('Xoá')}</button>}
          <NutDongHop className="btn min-h-[44px] sm:min-h-0" disabled={busy}>{t('Đóng')}</NutDongHop>
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy || !!trung || (!suaLich && !cham) || !!khoa} title={khoa ?? undefined} onClick={() => void luu()}>
            {busy ? t('Đang lưu…') : t('Lưu · đóng')}
          </button>
        </>
      )}>
      <div className="space-y-3">
        <Truong nhan={t('Ngày')}>
          <ONgay kieu="ngay" value={ngay} onChange={setNgay} disabled={!suaLich || busy} ariaLabel={t('Ngày')} />
        </Truong>
        {(khoa || khoaXoa) && (
          <div className="space-y-1" role="status">
            <Nhan tone="soon" title={khoa ?? khoaXoa!}>{t('Khoá đổi lịch T6 – CN')}</Nhan>
            <p className="m-0 text-xs text-slate-400">{khoa ?? khoaXoa}</p>
          </div>
        )}
        {cham && (
          <>
            <Truong nhan={t('Band')} tuyChon loi={loiBand ?? undefined}>
              <input className="field w-24 tabular-nums" inputMode="decimal" value={diem} disabled={busy} onChange={(e) => setDiem(e.target.value)} />
            </Truong>
            {trung?.o === 'diem' && <HaiBan bao={trung.bao} kia={trung.kia} onGiu={() => { nhanBan(); setGiuBan(true); }} onDung={() => setDiem(nhanBan())} />}
            <Truong nhan={t('Nhận xét')} tuyChon>
              <textarea className="field w-full" rows={3} maxLength={NHAN_XET_TOI_DA} value={nhanXet} disabled={busy} onChange={(e) => setNhanXet(e.target.value)} />
            </Truong>
            {trung?.o === 'nhanXet' && <HaiBan bao={trung.bao} kia={trung.kia} onGiu={() => { nhanBan(); setGiuBan(true); }} onDung={() => setNhanXet(nhanBan())} />}
          </>
        )}
        {loi && <p className="m-0 text-xs font-semibold text-bad" role="alert">{loi}</p>}
      </div>
    </Modal>
  );
}
