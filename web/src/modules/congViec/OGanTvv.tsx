import { useEffect, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { ChonNguoi, type NguoiTrongDs } from '../../ui/PeoplePicker.tsx';
import type { NguoiChon } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { DongLuuO, type LuuTaiO } from '../classes/HopLuuPhanCong.tsx';

/** `ViecBaoPhView.ganTvv` (máy chủ): HV không có TVV còn vai, người xem gán được · `headGiu` = Head giữ việc, chỉ gán, không báo PH. */
export type GanTvv = { ds: NguoiTrongDs[]; lyDo: 'chua_co' | 'da_nghi'; headGiu: boolean };

/**
 * Gán xong máy chủ thôi trả `ganTvv`: giữ bản cuối để ô còn "✓ Đã lưu · Hoàn tác" (panel không bật Kết quả ra giữa chừng), tới khi máy chủ trả lại (Hoàn tác).
 * Không do ô này gán (Head giao tay ở Phụ trách, người khác gán) thì theo máy chủ ngay.
 */
export function useGanTvv(may: GanTvv | null | undefined): { gan: GanTvv | null; giuGan: () => void } {
  const [giu, setGiu] = useState<GanTvv | null>(null);
  useEffect(() => { if (may) setGiu(null); }, [may]);
  const gan = may ?? giu;
  return { gan, giuGan: () => setGiu(gan) };
}

/** Người giữ việc báo PH tính lúc đọc: gán xong thì mọi màn có việc của HV đọc lại. */
const LAM_MOI = ['/students', '/giao-viec', '/my-work', '/y-thuc', '/tuyen', '/phoi-hop-sos', '/classes'];

/**
 * Đợt 36c (viec-sot C2): GÁN TVV CHO HV NGAY TẠI VIỆC — chọn là lưu, "✓ Đã lưu · Hoàn tác" ngay dưới ô (`DongLuuO`); lỗi thì giữ người vừa chọn, nói lý do, Thử lại.
 * Hoàn tác trả đúng giá trị ngay trước lần chọn (lần đầu = trống). `onDoi(true)` = HV vừa có TVV, `false` = về lại chưa có.
 */
export function OGanTvv({ studentId, ds, tuMo, onDoi }: { studentId: number; ds: NguoiTrongDs[]; tuMo?: boolean; onDoi: (coTvv: boolean) => void }) {
  const [chon, setChon] = useState<NguoiChon | null>(null);
  const [luu, setLuu] = useState<LuuTaiO | null>(null);
  const [lan, setLan] = useState(0);   // Hoàn tác về trống: dựng lại ô, không thì ô đứng ở "—" thay vì ô gõ
  const [daLuu, setDaLuu] = useState<NguoiChon | null>(null);
  const ghi = async (v: NguoiChon | null) => {
    await api.patch(`/students/${studentId}`, { consultantUserId: v?.kieu === 'tai_khoan' ? v.id : null });
    setDaLuu(v); onDoi(!!v);
    for (const k of LAM_MOI) invalidate(k);
  };
  const luuNguoi = async (v: NguoiChon | null) => {
    if (!v) return;
    const truoc = daLuu;
    setChon(v); setLuu({ tt: 'dang' });
    try {
      await ghi(v);
      setLuu({ tt: 'da', hoanTac: async () => { await ghi(truoc); setChon(truoc); } });
    } catch (e: any) { setLuu({ tt: 'loi', loi: e?.message ?? t('Không lưu được') }); }
  };
  return (
    <div className="min-w-0">
      <ChonNguoi key={lan} nhom="nhan_vien" choToi={false} choNgoai={false} anh ds={ds} tuMo={tuMo && !lan} placeholder={t('Chọn tư vấn viên')} ariaLabel="TVV"
        value={chon} onChange={(v) => void luuNguoi(v)} disabled={luu?.tt === 'dang'} khongKhop={(go) => (go ? t('Không có tư vấn viên khớp “{go}”', { go }) : t('Chưa có ai để chọn'))} />
      {!ds.length && <p className="m-0 mt-1.5 text-[13px] text-dim">{t('Chưa có tài khoản Tư vấn viên — Quản trị tạo ở Tài khoản')}</p>}
      {luu && <DongLuuO key={`${lan}-${luu.tt}`} x={luu} onThuLai={() => void luuNguoi(chon)} onHoanTac={() => { setLuu(null); setLan((n) => n + 1); }} />}
    </div>
  );
}
