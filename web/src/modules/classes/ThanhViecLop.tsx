import { useMemo } from 'react';
import type { ApiError } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { NHAN_LOAI_VIEC, viecLopTuDong } from '@shared/domain/index.ts';
import { useSession } from '../../lib/session.tsx';

/** `GET /classes/:id/viec-theo-em` (SV-LOP + UI-HO-SO-LOP): việc theo em (cột Case + PA đọc lại) + `cuaToi` = việc của người xem ở lớp.
 * P1 G2-03: `dongToi` = DÒNG hiển thị của `cuaToi` như Công việc (dòng gộp "Cả lớp" = 1, không kèm `con`) — dải vẽ ô + đếm từ đây, cùng số `demDongViec`.
 * LOP-1-LOP: `soQuaHanLop` = badge "n việc quá hạn" đầu hồ sơ lớp (cùng lần `myWork`, cùng `demDongViec` — S11 đếm dòng); `null` = vai không có badge (TVV / CX / Admin).
 * Đợt 41c: `cot` = việc cả lớp người xem được thấy, từng việc chưa gộp (cột Công việc `CotViecLop`); không có = chỉ thấy việc mình → dùng `cuaToi`. */
export type ViecLop = { theoEm: Record<number, WorkItem[]>; cuaToi: WorkItem[]; dongToi: WorkItem[]; soQuaHanLop: number | null; cot?: WorkItem[] };
export const duongViecLop = (classId: number) => `/classes/${classId}/viec-theo-em?chi=toi`;

/** Tài khoản CHỈ là GV (không kiêm QL, Quản trị, Admin, TVV, CX) — máy chủ đi nhánh "việc của mình" (`viecTheoEmCuaLop`). */
const VAI_KHAC_GV = new Set(['manager', 'system_admin', 'office_admin', 'consultant', 'cx']);
export const laGvThuan = (roles: readonly string[] | null | undefined) =>
  !!roles?.includes('teacher') && !roles.some((r) => VAI_KHAC_GV.has(r));

/**
 * AUDIT-1611 gói 13 (Turso, báo cáo mục 8): việc của tôi ở hồ sơ lớp. GV thuần dựng từ `/my-work` mà badge menu ĐÃ NẠP (`chiNghe`: nhận bản của App, không gọi
 * thêm; `viecLopTuDong` — cùng tập máy chủ, phép kiểm L4) → bớt `viec-theo-em` (~35–39 câu / ~550–700 dòng mỗi lần mở hồ sơ lớp). Vai khác giữ đường máy chủ
 * (QL / Quản trị xem việc mọi người; badge "Quá hạn của lớp"). Cùng một hook cho đầu trang, cột Công việc, bảng HV, badge tab.
 * `caLop` (đợt 41c): GVCN thấy việc cả lớp → đọc máy chủ dù là GV thuần (phần `viecCuaToi` của lượt tải trang).
 */
export function useViecLop(classId: number | null, bat = true, caLop = false): { data: ViecLop | null; error: ApiError | null; reload: () => void } {
  const { session } = useSession();
  const gv = !caLop && laGvThuan(session?.roles) && !!session?.nav?.workSupport;
  const w = useApi<{ dong?: WorkItem[] }>(bat && gv && classId ? '/my-work' : null, [], { chiNghe: true, dungBanLuu: true });
  const s = useApi<ViecLop>(bat && !gv && classId ? duongViecLop(classId) : null, [classId]);
  const dong = w.data?.dong;
  const tuDong = useMemo(() => (gv && classId && dong ? { theoEm: {}, ...viecLopTuDong(dong, classId, (g) => NHAN_LOAI_VIEC[g] ?? g), soQuaHanLop: null } : null),
    [gv, classId, dong]);
  return gv ? { data: tuDong, error: w.error, reload: w.reload } : { data: s.data, error: s.error, reload: s.reload };
}
