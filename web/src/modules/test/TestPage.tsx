import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { useSession } from '../../lib/session.tsx';
import { HangTab } from '../../ui/HangTab.tsx';
import { LichTestTab } from './LichTestTab.tsx';
import { KeHoachTestTab } from './KeHoachTestTab.tsx';
import {
  DUONG_TAB_TEST, NAV_RONG, TAB_TEST_LABEL, duongChamCu, locTuThamSoTrong, moDiemLopCu, tabTestHienThi, tabTestMacDinh, tabTestTuDuong, type TabTest,
} from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const PanelNhapDiemLop = lazyHop(() => import('../cham/PanelNhapDiemLop.tsx').then((x) => x.PanelNhapDiemLop));

/**
 * TEST — khu vực (O2; PR-UX1 bỏ Cần chấm): Lịch Test · Kế hoạch Test, mỗi tab một đường dẫn (OV-15b bỏ tab Điểm theo lớp: link cũ
 * `/test/diem-lop?lop=&luot=` mở Lịch Test + panel nhập điểm của đúng lớp đó; không `lop` thì về Lịch Test). Mở `/test`
 * thì vào Lịch Test. Chỉ một tab thì ẩn cả hàng tab, chỉ còn tiêu đề "Test" (Q15, mockup 13).
 */
export default function TestPage() {
  const { session } = useSession();
  const { tab: seg } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { key: khoaViTri } = useLocation();
  const nav = session?.nav ?? NAV_RONG;
  const tabs = tabTestHienThi(nav);
  const macDinh = tabTestMacDinh(nav);
  const tab = tabTestTuDuong(seg);
  /* AUDIT-UI B6: tab "Chấm Test" đã bỏ — link cũ `/test/cham` sang Công việc › Chấm điểm, giữ `lop=` (`duongChamCu`: QL / Admin xem Tất cả). */
  if (seg === 'cham') return <Navigate to={duongChamCu(params, nav)} replace />;
  if (!macDinh) return <Navigate to="/" replace />;
  const lopCu = tab === 'diem-lop' && moDiemLopCu(nav) ? Number(params.get('lop')) || null : null;
  if (!tab || (!tabs.includes(tab) && !lopCu)) {
    const qs = params.toString();
    return <Navigate to={`${DUONG_TAB_TEST[macDinh]}${qs ? `?${qs}` : ''}`} replace />;
  }

  const branchId = params.get('cn') ?? params.get('branchId');
  /* K2-01: ✕ về đúng nguồn (Công việc + bộ lọc, Lịch Test…) khi mở bằng link trong app; mở thẳng URL (không có trang trước) thì về Lịch Test. */
  const dongLopCu = () => (khoaViTri !== 'default' ? navigate(-1)
    : navigate(`${DUONG_TAB_TEST.lich}${branchId ? `?cn=${branchId}` : ''}`, { replace: true }));
  const go = (k: TabTest) => navigate(`${DUONG_TAB_TEST[k]}${branchId ? `?cn=${branchId}` : ''}`);

  return (
    <div className="page space-y-4">
      {/* U05 (mockup V11): nút của tab đứng cùng hàng tiêu đề — tab gắn vào `#test-nut-trang` bằng portal. */}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="m-0 text-[20px] font-bold text-slate-100">{t('Test')}</h1>
        <span id="test-nut-trang" className="ml-auto" />
      </div>
      {tabs.length > 1 && (
        <HangTab panelId="test-vung" ariaLabel={t('Test')} value={lopCu ? 'lich' : tab} onChange={go}
          tabs={tabs.map((k) => ({ key: k, label: TAB_TEST_LABEL[k] }))} />
      )}
      {/* DON-NHO-3 (TAB-A11Y): vùng tab cùng space-y-4 của trang → khoảng cách không đổi. */}
      <div id="test-vung" role="tabpanel" aria-label={TAB_TEST_LABEL[lopCu ? 'lich' : tab]} className="space-y-4">
        {(tab === 'lich' || lopCu) && <LichTestTab />}
        {lopCu && <PanelNhapDiemLop classId={lopCu} classCode={params.get('ma')} luot={params.get('luot')} loc={locTuThamSoTrong(params.get('trong'))} onDong={dongLopCu} />}
        {tab === 'ke-hoach' && <KeHoachTestTab />}
      </div>
    </div>
  );
}
