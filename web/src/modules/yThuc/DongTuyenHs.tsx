import { useState } from 'react';
import { useApi } from '../../lib/useApi.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { KhoiTuyen } from './KhoiTuyen.tsx';
import { MoCaseTaiCho } from '../congViec/KhoiCasePa.tsx';
import { NganCase } from '../students/NganCaseLuoi.tsx';
import type { Tuyen } from './kieu.ts';

/**
 * Khối Tuyến tải KHI MỞ (`GET /tuyen/:loai/:khoa`) — mở sẵn nội dung bước đang ở + bước xong gần nhất (chủ SP 27/11: phần mở phải có thông tin, không một dòng chữ).
 */
export function TuyenTaiHs({ loai, khoa }: { loai: string; khoa: string }) {
  const duong = `/tuyen/${loai}/${encodeURIComponent(khoa)}`;
  const { data, error, reload } = useApi<Tuyen>(duong, [duong]);
  /* N179 ②: "Mở Case ›" trong khối Case & phương án — panel Case tại chỗ (hồ sơ không chuyển trang). */
  const [caseId, setCaseId] = useState<number | null>(null);
  if (error) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  if (!data) return <Skeleton rows={3} />;
  const xongCuoi = data.buoc.filter((b) => b.trangThai === 'xong' && b.coNoiDung).at(-1)?.khoa;
  return (
    <MoCaseTaiCho.Provider value={setCaseId}>
      <KhoiTuyen tuyen={data} moSan={(b) => b.trangThai === 'dang' || b.trangThai === 'tam_dung' || b.khoa === xongCuoi} />
      {caseId != null && <NganCase caseId={caseId} hocVien={data.em.ten} lop={data.em.lop} onClose={() => setCaseId(null)} onChanged={reload} />}
    </MoCaseTaiCho.Provider>
  );
}
