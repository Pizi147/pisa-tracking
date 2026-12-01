import type { ReactNode } from 'react';
import { TheoDoiDauViec } from '../../ui/KhoiPtHan.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { useTheoDoiViec } from './theoDoiViec.tsx';

/** Việc Case một HV (không dòng gộp) — mở panel Case (`NganCase`). */
const NHOM_CASE = new Set(['cause', 'ghi_nhan_xet', 'xem_nx_s', 'xac_nhan_pa', 'ghi_ket_qua_pa', 'mini_test', 'no_plan']);

/**
 * PR Theo dõi việc (PTA 02/12): việc Case mở từ Công việc — ô Theo dõi + thanh Nhật ký vào KHỐI ĐẦU sẵn có của Case (`CasePanel` `.kgv`, CV-3a) qua
 * `TheoDoiDauViec`; không khối thứ hai, không sửa thân Case. Việc khác: trả nguyên `children` (không request). Tab Đang theo dõi: Case theo dõi (`caseId`).
 */
export function KhoiTheoDoiCase({ caseId, children }: { caseId: number | null; children: ReactNode }) {
  const td = useTheoDoiViec('case', caseId ? String(caseId) : null);
  if (!caseId) return <>{children}</>;
  return <TheoDoiDauViec.Provider value={{ theoDoi: td.o, nhatKy: td.nhatKy }}>{children}</TheoDoiDauViec.Provider>;
}
/** Việc Case một HV (không dòng gộp) → id Case; việc khác null. */
export const caseCuaViec = (it: WorkItem) => (NHOM_CASE.has(it.group) && !it.con?.length ? it.caseId ?? null : null);
