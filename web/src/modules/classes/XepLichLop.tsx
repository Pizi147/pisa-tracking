import { useRef, useState } from 'react';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { MuiChev } from '../../ui/HangNhom.tsx';
import type { ViecSinh } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { useXemViec } from '../congViec/khoVuaSinh.ts';

export type NguoiXepLich = { userId: number; ten: string } | null;
type KqDoi = { xepLich: NguoiXepLich; hoanTac: number | null; soViec?: number; viecSinh?: ViecSinh[] };

/**
 * VAI-1 (N77, mockup v29 K1 / V2): CỤM "XẾP LỊCH" — CVXL đã nhận lớp. BPXL: "Xếp lịch Bạn · Bỏ nhận" / "Xếp lịch {tên} · Nhận lại" / "Chưa ai nhận · Nhận lớp" —
 * một nút, bấm là lưu (`POST /classes/:id/xep-lich`, `cu` = người đang thấy → 409 khi vừa có người khác nhận), toast Hoàn tác. `ganHo` (Head / GĐCN / Quản trị /
 * lead BPXL — máy chủ `ganHoDuoc`): ô tên bấm mở hộp chọn BPXL (`ungVien`). Người khác: chữ trơn.
 * Ở đầu Hồ sơ lớp (không `dong`) nhãn là "BPXL" (N585 ⑥, khung v80); hàng lớp Kế hoạch Test giữ "Xếp lịch".
 */
export function XepLichLop({ classId, code, xepLich, onDoi, ganHo, ungVien, dong }: {
  classId: number; code: string; xepLich: NguoiXepLich; onDoi: (x: NguoiXepLich) => void;
  ganHo?: boolean; ungVien?: { id: number; ten: string; chiNhanh: string }[];
  /** Hàng lớp Kế hoạch Test: cụm thẳng cột (nhãn căn phải · nút rộng cố định). */
  dong?: boolean;
}) {
  const { session } = useSession();
  const toast = useToast(), xemViec = useXemViec();
  const toi = session?.user?.id;
  const laBpxl = !!session?.roles?.includes('scheduler');
  const [busy, setBusy] = useState(false);
  const [mo, setMo] = useState(false);
  const neo = useRef<HTMLButtonElement>(null);

  const doi = async (userId: number | null, tenMoi: string) => {
    if (busy) return;
    setBusy(true); setMo(false);
    try {
      const r = await api.post<KqDoi>(`/classes/${classId}/xep-lich`, { userId, cu: xepLich?.userId ?? null });
      onDoi(r.xepLich);
      invalidate('/ke-hoach-test'); invalidate('/my-work');
      const chu = (userId === null ? t('Đã bỏ nhận {lop}', { lop: code }) : userId === toi ? t('Đã nhận {lop}', { lop: code }) : t('{ten} xếp lịch {lop}', { ten: tenMoi, lop: code }))
        + (r.soViec ? ` · ${t('{n} việc Xếp lịch meeting chuyển theo', { n: r.soViec })}` : '');
      const key = `xep-lich-lop-${classId}`;
      if (r.hoanTac === null) { toast.push('ok', chu, { key }); return; }
      const phu = xemViec(r.viecSinh);
      toast.hoanTac(chu, async () => {
        try {
          const h = await api.post<{ xepLich: NguoiXepLich }>(`/classes/${classId}/xep-lich/hoan-tac`);
          onDoi(h.xepLich); invalidate('/ke-hoach-test'); invalidate('/my-work');
          toast.push('ok', t('Đã hoàn tác'), { key });
        } catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); }
      }, { key, phu });
    } catch (e: any) {
      if (e instanceof ApiError && e.status === 409) {
        toast.push('error', t('Lớp vừa có người khác nhận.'), { hanhDong: { nhan: t('Tải lại'), onBam: () => invalidate('/ke-hoach-test') } });
        invalidate(`/classes/${classId}/xep-lich`);
      } else toast.push('error', e?.message ?? t('Không lưu được — thử lại.'));
    } finally { setBusy(false); }
  };

  const cuaToi = !!xepLich && xepLich.userId === toi;
  const chuNhan = dong ? t('Xếp lịch') : 'CVXL';
  const nhan = (
    <span className="whitespace-nowrap">
      {chuNhan} {xepLich ? <b className="font-bold text-slate-100">{cuaToi ? t('Bạn') : xepLich.ten}</b> : null}
    </span>
  );
  /* Head / GĐCN / Quản trị / lead BPXL: ô tên mở hộp chọn BPXL (lưu ngay khi chọn). */
  if (ganHo) {
    const ds = (ungVien ?? []).map((u) => ({ id: u.id, ten: u.ten, phu: [u.chiNhanh, u.id === xepLich?.userId ? t('đang nhận') : ''].filter(Boolean).join(' · ') }));
    return (
      <span className="nv">
        <u>CVXL</u>
        <button ref={neo} type="button" className="xl-ten" aria-haspopup="dialog" aria-expanded={mo} disabled={busy}
          aria-label={t('Đổi CVXL phụ trách: {ten}', { ten: xepLich?.ten ?? t('chưa ai nhận') })} onClick={() => setMo((v) => !v)}>
          <b className={xepLich ? undefined : 'trong'}>{xepLich ? xepLich.ten : t('Chưa ai nhận')}</b>
          <MuiChev noi nho mo={mo} />
        </button>
        {mo && (
          <HopNeo neo={neo} nhan={t('CVXL phụ trách {lop}', { lop: code })} rong={320} onNgoai={() => setMo(false)} lop="grid gap-2 p-3">
            <ChonNguoi value={null} onChange={(v) => { if (v?.kieu === 'tai_khoan' && v.id !== xepLich?.userId) void doi(v.id, v.ten); }} nhom="nhan_vien"
              anh ds={ds} tinh tuMo choToi={false} choNgoai={false} placeholder={t('Tìm CVXL')} ariaLabel="CVXL" tieuDe="CVXL" />
            {xepLich && <button type="button" className="btn btn-sm min-h-[44px] justify-self-start sm:min-h-[32px]" disabled={busy}
              onClick={() => void doi(null, '')}>{t('Bỏ người phụ trách')}</button>}
          </HopNeo>
        )}
      </span>
    );
  }
  if (!laBpxl) return xepLich && !dong ? <span className="text-[13px] text-dim">{nhan}</span> : null;
  return (
    <span className={`${dong ? 'xl-dong' : 'inline-flex items-center gap-2.5'} text-[13px] text-dim`} onClick={(e) => e.stopPropagation()}>
      {xepLich ? <span className="xl-ai">{nhan}</span> : <span className="xl-ai whitespace-nowrap">{!dong && 'CVXL '}<span className="text-faint">{t('Chưa ai nhận')}</span></span>}
      <button type="button" className={`btn btn-sm min-w-[92px] justify-center max-sm:min-h-[44px] ${xepLich ? '' : 'btn-primary'}`} disabled={busy}
        onClick={() => void doi(cuaToi ? null : toi ?? null, session?.user?.fullName ?? '')}>
        {busy ? t('Đang lưu…') : cuaToi ? t('Bỏ nhận') : xepLich ? t('Nhận lại') : t('Nhận lớp')}
      </button>
    </span>
  );
}
