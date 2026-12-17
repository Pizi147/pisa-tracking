import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSession } from '../lib/session.tsx';
import { chiNhanhMacDinh, chiNhanhPhanTich, cnLamHead, coDichLienKet, gocNhinTuThamSo, phamViChoDuyet } from '@shared/domain/index.ts';
import { hauToGocNhin } from './CongTacKhung.tsx';

/* PR-NV (T9): MỘT giá trị nhớ cho mọi ô chi nhánh — id hoặc 'tat-ca', mỗi tài khoản một khoá (máy dùng chung). localStorage hỏng /
   bị chặn thì chạy như chưa nhớ gì. */
const khoaChiNhanh = (uid: number | undefined) => `pisa.chiNhanh.${uid ?? 0}${hauToGocNhin()}`;
export function docChiNhanhDaNho(uid: number | undefined): number | 'tat-ca' | null {
  try {
    const v = localStorage.getItem(khoaChiNhanh(uid));
    if (v === 'tat-ca') return v;
    const n = Number(v);
    return v && Number.isInteger(n) && n > 0 ? n : null;
  } catch { return null; }
}
export function nhoChiNhanh(uid: number | undefined, id: number | null): void {
  try { localStorage.setItem(khoaChiNhanh(uid), id ? String(id) : 'tat-ca'); } catch { /* không nhớ được thì thôi */ }
}
/** N218: chi nhánh + quyền hiện của trang Phân tích (luật ở `chiNhanhPhanTich`). */
export function useChiNhanhPhanTich() {
  const { session, branchCount } = useSession();
  const [params] = useSearchParams();
  const macDinh = useChiNhanhMacDinh();
  return chiNhanhPhanTich({
    vai: session?.grants ?? [], chiTestSos: !!session?.nav?.chiTestSos, tabSos: gocNhinTuThamSo(params).goc === 'tong-hop',
    nhieuCn: branchCount > 1, cn: params.get('cn'), macDinh,
  });
}
/**
 * Chi nhánh mặc định khi URL không có `cn` (và không trỏ một thẻ / lớp — `coDichLienKet`): lần tự chọn trước (còn trong quyền) → gợi ý của máy chủ (Quản lý/Quản trị) → `cuoi` → Tất cả.
 * Ô chi nhánh ẩn (≤ 1 chi nhánh) → null như hôm nay. Không ghi URL, không ghi localStorage — chỉ lần người dùng tự chọn mới nhớ.
 */
export function useChiNhanhMacDinh(o?: { cuoi?: number | null; /** DEM-VIEC: khung App (badge) — không theo link trỏ thẻ / lớp của trang đang mở. */ boQuaDich?: boolean;
  /** N273 c7: Công việc + số menu — CX / QT mặc định "Tất cả" (lần tự chọn vẫn thắng). */ viec?: boolean }): number | null {
  const { session, branchCount } = useSession();
  const [params] = useSearchParams();
  if (branchCount <= 1 || (!o?.boQuaDich && coDichLienKet(params))) return null;
  const nho = docChiNhanhDaNho(session?.user?.id);
  const g = session?.grants ?? [];
  /* ponytail: chi nhánh ngừng hoạt động vẫn qua kiểm này — người dùng chọn lại một lần; kiểm theo /ref/branches nếu gặp */
  const hopLe = nho === 'tat-ca' || (nho !== null && g.some((x) => x.branchId === null || x.branchId === nho));
  const moiCn = o?.viec && g.some((x) => x.role === 'system_admin' || x.role === 'cx');
  return chiNhanhMacDinh({ daChon: hopLe ? nho : null, quanLy: [], lopDay: [], cuoi: moiCn ? null : session?.chiNhanhGoiY ?? o?.cuoi ?? null });
}

/** N210 · PR-05: chi nhánh mình làm Head (luật chung `cnLamHead`, đọc vai của phiên — không request). */
export function useCnLamHead(): number[] | null {
  const g = useSession().session?.grants;
  return useMemo(() => cnLamHead((g ?? []).map((x) => ({ role: x.role, branchId: x.branchId, duyet: x.permissions.includes('request.approve') }))), [g]);
}
/**
 * PR-05 (B1-01, B1-02): phạm vi tab Chờ duyệt của Công việc — `qs` dùng CHUNG cho số trên tab (`/yeu-cau/dem`) và danh sách (`/yeu-cau`), nên hai số luôn bằng nhau.
 * `cn` trên URL thì theo đó; link trỏ một thẻ (`the=`) → mọi chi nhánh trong quyền; chưa chọn → `phamViChoDuyet` (= chuông). KHÔNG theo chi nhánh mặc định của
 * các tab khác (Head hai chi nhánh từng thấy chuông 5 · tab 3). `branchId` = giá trị hiện ở ô Chi nhánh (Head đúng một chi nhánh → chi nhánh đó).
 */
export function usePhamViDuyet(): { qs: string; branchId: number | null } {
  const [params] = useSearchParams();
  const head = useCnLamHead();
  const cn = params.get('cn');
  if (cn === 'tat-ca') return { qs: '', branchId: null };
  if (cn && Number(cn) > 0) return { qs: `branchId=${Number(cn)}`, branchId: Number(cn) };
  if (params.has('the')) return { qs: '', branchId: null };
  return { qs: phamViChoDuyet(head), branchId: head?.length === 1 ? head[0] : null };
}
