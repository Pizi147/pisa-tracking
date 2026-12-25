import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { useSession } from '../../lib/session.tsx';
import { MeetingBoard } from '../worklist/MeetingPage.tsx';
import { HoTroHocVienTab } from './HoTroHocVienTab.tsx';
import { HanNgan } from '../../ui/hanNgan.ts';
import { YeuCauCuaToi } from '../duyet/YeuCauCuaToi.tsx';
import { DUONG_TAB_CONG_VIEC, NAV_RONG, nhanTabCongViec, tabCongViecHienThi, tabCongViecTuDuong } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * CÔNG VIỆC — MỘT DANH SÁCH (OV-15d, mockup OV-14 số 2 mục 2–3): bỏ hàng 4 tab. `/cong-viec` = Chờ bạn duyệt (khi có) · việc theo nhóm loại, xếp theo hạn ·
 * Việc quản lý (gập) — tất cả trong `HoTroHocVienTab`. Đường cũ `/cong-viec/yeu-cau|van-hanh|bao-cao` vẫn mở đúng màn đầy đủ (yêu cầu
 * 60 ngày, bảng Vận hành, Báo cáo đơn vị) với lối "‹ Công việc" — lối vào là link trong danh sách, không còn tab.
 * AUDIT-UI B6 (chủ SP 08/11): trang "Chờ duyệt" riêng đã bỏ — `/cong-viec/cho-duyet?…` (chuông cũ, bookmark) chuyển về tab "Chờ bạn duyệt", GIỮ mọi
 * tham số lọc (`xem` · `phan` · `lop` · `qua-han` · `the` · `cn`).
 */
export default function CongViecPage() {
  const { session } = useSession();
  const { tab: seg } = useParams();
  const [params] = useSearchParams();
  const tabs = tabCongViecHienThi(session?.nav ?? NAV_RONG);
  const tab = tabCongViecTuDuong(seg);

  if (!tabs.length) return <Navigate to="/" replace />;
  /* N128 ④ (chủ SP 02/12): việc giao tay MỘT nơi — trang "Bảng giao việc" (`/cong-viec/van-hanh`) bỏ; đường cũ (chuông, Họp đơn vị, Tổng quan, đánh dấu)
     về Công việc › Vận hành › Tất cả, giữ ý định: `open=<id>` → mở việc tại chỗ · `tao=1` (+ nhóm / báo cáo kỳ họp) → mở sẵn "Việc tuỳ chỉnh" · `cn` giữ. */
  if (seg === 'van-hanh' || params.get('mo-viec')) {
    const q = new URLSearchParams(session?.nav?.workOps || session?.nav?.vanHanh ? { nguoi: 'tat-ca', nhom: 'van-hanh' } : {});   // người quản lý Vận hành: Tất cả · Vận hành; GV được giao: mở việc tại chỗ
    const open = params.get('open') ?? params.get('mo-viec');
    if (open) q.set('viec', `mgmt:${open}`);
    if (params.get('tao') === '1') {
      q.set('tao', '1');
      for (const [k, k2] of [['nhom', 'nhomTao'], ['baoCao', 'baoCao'], ['periodId', 'periodId']] as const) { const v = params.get(k); if (v) q.set(k2, v); }
    }
    if (params.get('cn')) q.set('cn', params.get('cn')!);
    return <Navigate to={`/cong-viec?${q}`} replace />;
  }
  if (!tab || !tabs.includes(tab)) {
    /* NỢ PR-O (#58): việc Vận hành giao cho GV mà GV không có quyền vào bảng Vận hành — giữ đúng việc đó bằng `viec=mgmt:<id>` (panel tại chỗ). */
    const open = params.get('open');
    if (open && tabs.includes('ho-tro')) return <Navigate to={`/cong-viec?viec=mgmt:${open}`} replace />;
    return <Navigate to={DUONG_TAB_CONG_VIEC[tabs.includes('ho-tro') ? 'ho-tro' : tabs[0]]} replace />;
  }
  /* N176 ② (chủ SP 08/12): hạn trong trang + panel Công việc dạng dd/mm/yy. */
  if (tab === 'ho-tro') return <HanNgan.Provider value><div className="page"><HoTroHocVienTab /></div></HanNgan.Provider>;
  if (tab === 'cho-duyet') {
    const q = new URLSearchParams(params); q.set('nhom', 'duyet');
    return <Navigate to={`/cong-viec?${q}`} replace />;
  }

  const cn = params.get('cn');
  const lui = tabs.includes('ho-tro') && <Link to={`/cong-viec?nhom=yeu-cau${cn ? `&cn=${cn}` : ''}`} className="link w-fit text-[13px] max-sm:py-2">{t('‹ Công việc')}</Link>;
  const tieuDe = <h1 className="m-0 text-xl font-bold text-slate-100">{nhanTabCongViec(tab, session?.nav ?? NAV_RONG)}</h1>;
  return (
    <HanNgan.Provider value>
    <div className="page space-y-4">
      <div className="flex flex-col gap-1">
        {lui}
        {tieuDe}
      </div>
      {tab === 'yeu-cau' && <YeuCauCuaToi />}
      {tab === 'bao-cao' && <MeetingBoard />}
    </div>
    </HanNgan.Provider>
  );
}
