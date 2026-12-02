import { useContext, useEffect, useId, useRef, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { LOP_MUC_HAN } from '../../ui/Nhan.tsx';
import { HanBam } from '../../ui/HanBam.tsx';
import { BaoMucDau } from '../../ui/KhungPanel.tsx';
import { OSoan } from '../../ui/ChuDinhDang.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { moiKhoaGui, mucHan, ngay, type NguoiChon } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import type { KhoiGv } from './KhoiGiaoViec.tsx';

type ViecCon = NonNullable<KhoiGv['viecCon']>[number];
const XONG = (x: ViecCon) => x.tienDo === 'done' || x.tienDo === 'stopped';

/**
 * VIỆC CON (TUYEN-1, N72 ⑥ — mockup v27 `.vcon`, như việc Vận hành N59): tên · người · hạn (người phụ trách việc con chia tiếp ở panel việc — CHA-CON), tick = xong; không chặn việc cha, không vào số việc của việc cha.
 * Dữ liệu đi cùng khối giao việc (`GET /giao-viec/:loai/:id` → `viecCon`) — không request riêng. Tạo = `POST /mgmt-tasks` (`chaLoai`, `chaId`, BAOPH-0);
 * PTA chốt (theo mockup): NGƯỜI ĐANG GIỮ việc cha (người phụ trách của khối) tạo / tick / sửa hạn việc con như Head · Quản trị · CX CHI NHÁNH việc (cờ `quanViecCon` của máy chủ — LOI-4); người được giao
 * việc con tick được việc của mình; người theo dõi chỉ xem. Máy chủ kiểm lại (`giuViecCha`, mgmttasks.ts). Hạn = ô bấm (sửa tại chỗ, `PATCH /mgmt-tasks/:id`).
 */
export function MucViecCon({ g, onDoi, chaLoai }: { g: KhoiGv; onDoi: () => void; /** PR SOS-chính: việc chính SOS gắn `chaLoai` 'sos' (khối dựng lại mang loai 'phoi_hop'). */ chaLoai?: string }) {
  const { session } = useSession();
  const { homNay } = useNgayNghiepVu();
  const hn = homNay ?? '';
  const toast = useToast();
  const [them, setThem] = useState(false);
  const [dang, setDang] = useState<number | null>(null);
  const ds = g.viecCon ?? [];
  /* LOI-4: quyền quản việc con lấy từ máy chủ (`quanViecCon` — cùng điều kiện tạo việc con), không đoán theo `nav.vanHanh` (lệch chi nhánh). */
  const quan = !!g.quanViecCon;
  const taoDuoc = quan;
  const [suaHan, setSuaHan] = useState<{ id: number; han: string } | null>(null);
  /* N137 (PTA chốt A): chưa có việc con → KHÔNG vẽ khối "Việc con / + Việc con" (việc đơn = Mô tả + Kết quả); "Thêm việc con" vào ⋯ đầu panel.
     Ngoài khung panel (không có ⋯) → giữ nút như cũ, không mất thao tác. */
  const baoMucDau = useContext(BaoMucDau);
  const quaDau = !!baoMucDau && !ds.length;
  useEffect(() => {
    if (!baoMucDau || !quaDau || !taoDuoc) return undefined;
    baoMucDau('viec-con', { key: 'viec-con', nhan: t('Thêm việc con'), onChon: () => setThem(true) });
    return () => baoMucDau('viec-con', null);
  }, [baoMucDau, quaDau, taoDuoc]);
  if (!ds.length && !taoDuoc) return null;
  if (quaDau && !them) return null;
  const toi = session?.user?.fullName;
  const luuHan = async () => {
    if (!suaHan) return;
    setDang(suaHan.id);
    try { await api.patch(`/mgmt-tasks/${suaHan.id}`, { due: suaHan.han || null }); setSuaHan(null); invalidate('/my-work'); onDoi(); toast.push('ok', t('Đã lưu hạn')); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setDang(null); }
  };
  const tick = async (x: ViecCon) => {
    setDang(x.id);
    try { await api.post(`/mgmt-tasks/${x.id}/update`, { progress: x.tienDo === 'done' ? 'doing' : 'done' }); invalidate('/my-work'); onDoi(); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setDang(null); }
  };
  const soXong = ds.filter(XONG).length;
  return (
    <section className="grid gap-1" aria-label={t('Việc con')}>
      <h3 className="m-0 mb-0.5 text-[13px] font-semibold text-dim">{t('Việc con')}{ds.length > 0 && <span className="ml-1.5 tabular-nums">{soXong}/{ds.length}</span>}</h3>
      {ds.map((x) => {
        const xong = XONG(x);
        const laToi = !!toi && x.nguoi === toi;
        const muc = x.han && !xong && hn ? mucHan(x.han, hn) : 'xa';
        return (
          <div key={x.id} className="grid min-h-[40px] grid-cols-[18px_minmax(0,1fr)_max-content_max-content] items-center gap-x-3 rounded-lg border px-3 text-sm max-sm:min-h-[52px] max-sm:grid-cols-[18px_minmax(0,1fr)_max-content] max-sm:py-1.5"
            style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>
            <input type="checkbox" className="h-[18px] w-[18px] accent-[color:var(--accent)]" checked={x.tienDo === 'done'} disabled={dang === x.id || x.tienDo === 'stopped' || !(laToi || quan)}
              aria-label={t('Xong: {ten}', { ten: x.ten })} onChange={() => void tick(x)} />
            <span className={`min-w-0 ${xong ? 'text-faint line-through' : 'text-[color:var(--text)]'}`}>{x.ten}</span>
            <span className="whitespace-nowrap text-dim max-sm:col-start-2 max-sm:row-start-2 max-sm:text-[13px]">{laToi ? t('Bạn') : x.nguoi ?? t('chưa giao')}</span>
            {quan && !xong
              ? suaHan?.id === x.id
                ? <span className="col-span-full flex flex-wrap items-center gap-2 py-1.5" onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); setSuaHan(null); } }}>
                    <span className="w-[200px] max-sm:w-full"><ONgay kieu="ngay" value={suaHan.han} onChange={(v) => setSuaHan({ id: x.id, han: v })} ariaLabel={t('Hạn mới')} /></span>
                    <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-[32px]" disabled={dang === x.id || suaHan.han === (x.han ?? '')} onClick={() => void luuHan()}>{t('Lưu hạn')}</button>
                    <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" onClick={() => setSuaHan(null)}>{t('Huỷ sửa')}</button>
                  </span>
                : <HanBam className="nho" ten={x.han ? ngay(x.han) : t('không hạn')} onClick={() => setSuaHan({ id: x.id, han: x.han ?? hn })}>
                    <span className={`whitespace-nowrap tabular-nums ${LOP_MUC_HAN[muc]}`}>{x.han ? ngay(x.han) : t('không hạn')}</span></HanBam>
              : <span className={`whitespace-nowrap text-[13px] tabular-nums ${xong ? 'text-dim' : LOP_MUC_HAN[muc]}`}>{x.han ? ngay(x.han) : t('không hạn')}</span>}
          </div>
        );
      })}
      {taoDuoc && (them
        ? <ThemViecCon g={g} chaLoai={chaLoai} onHuy={() => setThem(false)} onXong={() => { setThem(false); invalidate('/my-work'); onDoi(); }} />
        : !quaDau && <button type="button" className="btn btn-sm mt-0.5 min-h-[44px] justify-self-start sm:min-h-[30px]" onClick={() => setThem(true)}>{t('+ Việc con')}</button>)}
    </section>
  );
}

/** Thêm một việc con tại chỗ: tên · người · hạn (tuỳ chọn) · Thêm / Huỷ. Một khoá mỗi lần mở — bấm lại sau lỗi mạng không tạo đôi. */
function ThemViecCon({ g, chaLoai, onHuy, onXong }: { g: KhoiGv; chaLoai?: string; onHuy: () => void; onXong: () => void }) {
  const { session } = useSession();
  const toast = useToast();
  const [ten, setTen] = useState('');
  const [nguoi, setNguoi] = useState<NguoiChon | null>(null);
  const [han, setHan] = useState('');
  const [moTa, setMoTa] = useState('');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const khoa = useRef(moiKhoaGui('viec-con'));
  const id = useId();
  const gui = async () => {
    if (!ten.trim() || busy) return;
    setBusy(true); setLoi(null);
    try {
      const uid = nguoi?.kieu === 'toi' ? session?.user?.id ?? null : nguoi?.kieu === 'tai_khoan' ? nguoi.id : null;
      await api.post('/mgmt-tasks', { title: ten.trim(), chaLoai: chaLoai ?? g.loai, chaId: g.id, assigneeUserId: uid, due: han || null, note: moTa.trim() || null, idempotencyKey: khoa.current });
      toast.push('ok', t('Đã thêm việc con'));
      onXong();
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  return (
    <div className="grid gap-2 rounded-lg border p-3" style={{ borderColor: 'var(--line-strong)', background: 'var(--surface-2)' }} role="group" aria-label={t('Thêm việc con')}
      onKeyDown={(e) => { if (e.key === 'Escape' && !busy) { e.preventDefault(); onHuy(); } }}>
      <label htmlFor={id} className="text-[13px] font-semibold">{t('Tên việc con')}</label>
      <input id={id} name="ten-viec-con" className="field w-full" autoFocus maxLength={200} autoComplete="off" value={ten} readOnly={busy} onChange={(e) => setTen(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void gui(); } }} />
      {/* N137: nội dung việc lưu thẳng thành Mô tả việc con (tasks.note) — một nguồn với khối Mô tả của panel. */}
      <span className="text-[13px] font-semibold" aria-hidden>{t('Mô tả việc con')}</span>
      <OSoan thap toiDa={500} ariaLabel={t('Mô tả việc con')} value={moTa} onChange={setMoTa} readOnly={busy} placeholder={t('Cần làm gì, lưu ý gì (tuỳ chọn)')} />
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_200px]">
        <ChonNguoi nhom="nhan_vien" value={nguoi} onChange={setNguoi} choNgoai={false} ariaLabel={t('Người phụ trách')} placeholder={t('Người phụ trách')} />
        <ONgay kieu="ngay" value={han} onChange={setHan} ariaLabel={t('Hạn')} />
      </div>
      {loi && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loi}</p>}
      <span className="flex gap-2">
        <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-[32px]" disabled={busy || !ten.trim()} onClick={() => void gui()}>{busy ? t('Đang lưu…') : t('Thêm việc con')}</button>
        <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" disabled={busy} onClick={onHuy}>{t('Huỷ')}</button>
      </span>
    </div>
  );
}
