import { MuiChev } from '../../../ui/HangNhom.tsx';
import { useState } from 'react';
import { t } from '@shared/i18n/index.ts';
import { useApi } from '../../../lib/useApi.ts';
import { ErrorState, Skeleton } from '../../../ui/ui.tsx';
import { ChuongLop, type ChuongWeb } from '../ChuongLop.tsx';

/** LỚP ĐÃ HỌC: phần gập cuối tab Hành trình (Đợt 43a), dùng lại nguyên `ChuongLop` (bàn giao, hồ sơ lớp, vì sao sang lớp sau). Mở ra mới gọi máy chủ. Bấm một lớp = xem lộ trình của lớp đó. */
export function LopDaHoc({ studentId, onChon }: { studentId: number; onChon: (c: ChuongWeb) => void }) {
  const [mo, setMo] = useState(false);
  const { data, loading, error, reload } = useApi<{ chuong?: ChuongWeb[]; lapLai?: { kyNang: string; lop: string[] }[]; homNay: string }>(mo ? `/students/${studentId}/hanh-trinh` : null, [studentId, mo]);
  return (
    <section className="card hs-the hs-the-gap">
      <h2><button type="button" aria-expanded={mo} onClick={() => setMo(!mo)}><MuiChev noi mo={mo} />{t('Lớp đã học')}</button></h2>
      {mo && (error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : loading || !data ? <Skeleton rows={3} />
        : <ChuongLop chuong={data.chuong ?? []} lapLai={data.lapLai ?? []} homNay={data.homNay} onChon={onChon} />)}
    </section>
  );
}
