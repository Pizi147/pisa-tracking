import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { BaoHoanTac, ViecVuaLuu, type DaLuuPanel } from '../../ui/KhuonViec.tsx';
import { BaoDaGiao, BaoDoiViec } from './KhoiGiaoViec.tsx';

/**
 * N552 (chủ SP 29/12): trong khung của một việc, người dùng chuyển sang việc khác (Case kỹ năng khác, việc chính SOS). Trang Công việc cấp; nơi khác (hồ sơ HV,
 * lớp, chuông) không có → làm tại chỗ như cũ. `cua` = Case, hoặc khoá dòng (`sos_cha:{lượt}`).
 */
export const CaseKhacViec = createContext<{
  /** Case có dòng trong danh sách → mở dòng đó, trả true. `ve`: có "‹" về việc đang mở. */ mo: (caseId: number, ve?: boolean) => boolean;
  /** Vừa lưu / Hoàn tác ở việc khác: tải lại danh sách, dòng nào hết việc thì ✓. */ lam: (cua: number | string) => void;
  /** Băng "✓ … Hoàn tác" mang sang việc kế. */ vua: (cua: number | string, x: DaLuuPanel) => void;
  taiLai: () => void;
} | null>(null);

/** Bọc thân của việc khác: mọi lời báo (đã lưu, Hoàn tác, đổi hạn, giao người) về đúng việc đó, không vào dòng của việc gốc. */
export function TrongViecKhac({ cua, children }: { cua: number | string | null; children: ReactNode }) {
  const k = useContext(CaseKhacViec), ten = useContext(ViecVuaLuu)?.ten ?? null;
  const vua = useMemo(() => (k && cua != null ? { ten, bao: (x: DaLuuPanel | null) => (x ? k.vua(cua, x) : k.lam(cua)) } : null), [k, cua, ten]);
  if (!k || cua == null) return <>{children}</>;
  return (
    <ViecVuaLuu.Provider value={vua}><BaoHoanTac.Provider value={null}><BaoDoiViec.Provider value={(v) => { if (!v.daGiao) k.lam(cua); }}><BaoDaGiao.Provider value={k.taiLai}>
      {children}
    </BaoDaGiao.Provider></BaoDoiViec.Provider></BaoHoanTac.Provider></ViecVuaLuu.Provider>
  );
}
