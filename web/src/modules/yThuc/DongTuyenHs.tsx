import { useContext, useState } from 'react';
import { chuNhanSos, tuanLich } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { DiemLuot } from '../../ui/ChuDinhDang.tsx';
import { LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useApi } from '../../lib/useApi.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { KhoiTuyen } from './KhoiTuyen.tsx';
import { MoCaseTaiCho } from '../congViec/KhoiCasePa.tsx';
import { NganCase } from '../students/NganCaseLuoi.tsx';
import type { ChaSos, Tuyen } from './kieu.ts';

/**
 * Khối Tuyến tải KHI MỞ (`GET /tuyen/:loai/:khoa`) — mở sẵn nội dung bước đang ở + bước xong gần nhất (chủ SP 27/11: phần mở phải có thông tin, không một dòng chữ).
 */
export function TuyenTaiHs({ loai, khoa }: { loai: string; khoa: string }) {
  const duong = `/tuyen/${loai}/${encodeURIComponent(khoa)}`;
  const { data, error, reload } = useApi<Tuyen>(duong, [duong]);
  /* N179 ②: "Mở Case ›" trong khối Case & phương án — panel Case tại chỗ (hồ sơ không chuyển trang). */
  const [caseId, setCaseId] = useState<number | null>(null);
  const moCase = useContext(MoCaseTaiCho);   // đang ở trong panel việc (dòng "SOS trước") → mở ngay panel đó, không panel lồng panel
  if (error) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  if (!data) return <Skeleton rows={3} />;
  const xongCuoi = data.buoc.filter((b) => b.trangThai === 'xong' && b.coNoiDung).at(-1)?.khoa;
  return (
    <MoCaseTaiCho.Provider value={moCase ?? setCaseId}>
      <KhoiTuyen tuyen={data} moSan={(b) => b.trangThai === 'dang' || b.trangThai === 'tam_dung' || b.khoa === xongCuoi} />
      {caseId != null && <NganCase caseId={caseId} hocVien={data.em?.ten ?? ''} lop={data.em?.lop ?? null} onClose={() => setCaseId(null)} onChanged={reload} />}
    </MoCaseTaiCho.Provider>
  );
}

/** Đợt 42a (khung v75 màn 5): dòng gập "SOS trước · SOS 1 · MT1 · W2 OCT" ở panel việc chính — bấm mới tải tuyến của lượt đó. */
export function SosTruoc({ truoc: x }: { truoc: NonNullable<ChaSos['truoc']> }) {
  const [mo, setMo] = useState(false);
  const { homNay } = useNgayNghiepVu();
  return (
    <LichSuGap muc so={null} tieuDe={t('SOS trước')} phu={[x.sos ? chuNhanSos(x.sos) : null, `MT${x.mt}`, x.tuan && homNay ? tuanLich(x.tuan, homNay) : null].filter(Boolean).join(' · ')} onMo={setMo}>
      {mo && <DiemLuot.Provider value={null}><TuyenTaiHs loai="phoi_hop" khoa={String(x.attemptId)} /></DiemLuot.Provider>}
    </LichSuGap>
  );
}
