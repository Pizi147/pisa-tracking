import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { attemptHref } from '../../lib/format.ts';
import { docKnMock, docNguCanhDs, duongDotTest, keBen } from '@shared/domain/index.ts';
import { PhieuMt } from './PhieuMt.tsx';

/** Trang Hồ sơ Mock Test (`/mock-test/:id?kn=`): đọc đường dẫn rồi vẽ `PhieuMt`, cùng thân với phiếu mở tại chỗ ở hồ sơ Lớp (Đợt 42b). */
export default function MockDetailPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const [thamSo] = useSearchParams();
  /* R1-LUU-TIEP: mở từ lưới (tên em) — danh sách lượt nguồn ở `location.state.ds` → "Lưu · em tiếp ›"; không có → "‹ Về {nguồn}". */
  const ds = docNguCanhDs((useLocation().state as { ds?: unknown } | null)?.ds, 'luot', id);
  const sau = ds ? keBen(ds.ids, id)?.sau ?? null : null;
  return (
    <PhieuMt id={id} kn={docKnMock(thamSo.get('kn'))}
      onDoiLuot={(r, studentId) => navigate(attemptHref({ ...r, studentId }), { replace: true })}
      emTiep={sau !== null ? (k) => navigate(duongDotTest({ id: sau }, k), { state: { ds }, replace: true }) : null} />
  );
}
