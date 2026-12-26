/**
 * N366 (chủ SP 23/12, mockup `thiet-ke/v58/bao-giao-viec.html` #lt; thay L24): Lưu trữ › Công việc — trong mỗi mục (`chiaMucTab`) xếp theo mã lớp, việc không
 * lớp cuối. Hàm thuần trên dòng `/my-work/da-xong?cu=1` đã tải, không gọi máy chủ.
 *   Trong lớp: việc chấm MT mới trước · còn lại của Học thuật HV, kỹ năng rồi MT mới trước · Ý thức HV rồi MT mới trước · Hồ sơ HV · Vận hành không khoá riêng; bằng nhau thì ngày xong mới trước.
 */
import { chiaMucTab, laViecCham, nhomCuaViec } from './tongQuan.ts';
import { soSanhLop } from './tenLop.ts';
import { soTenViet } from './tenViet.ts';
import type { ViecGopDuoc } from './gopViec.ts';

type DongLt = ViecGopDuoc & { xong?: string; attemptNo?: number | null; kyNang?: readonly string[] | null; cn?: number | null };
export type MucLt<T> = { key: string; label: string; lop: { /** Mã lớp, rỗng = việc không thuộc lớp nào. */ khoa: string; items: T[] }[] };

const soMt = (v: DongLt) => v.attemptNo || Number(/MT(\d+)/.exec(`${v.contextLabel ?? ''} ${v.tieuDe}`)?.[1] ?? 0);
const theoHv = (a: DongLt, b: DongLt) => soTenViet(a.studentName, b.studentName);
function trongLop(a: DongLt, b: DongLt): number {
  if (laViecCham(a)) return soMt(b) - soMt(a);   // cùng một mục nên hai dòng cùng loại
  switch (nhomCuaViec(a)) {
    case 'case-hoc-thuat': return theoHv(a, b) || (a.kyNang ?? []).join().localeCompare((b.kyNang ?? []).join()) || soMt(b) - soMt(a);
    case 'y-thuc': return theoHv(a, b) || soMt(b) - soMt(a);
    case 'ho-so': return theoHv(a, b);
    default: return 0;
  }
}

export function gopLuuTru<T extends DongLt>(ds: readonly T[]): MucLt<T>[] {
  return chiaMucTab(ds).map((m) => {
    const lop = new Map<string, T[]>();
    for (const v of m.items) { const k = v.classCode ?? ''; (lop.get(k) ?? lop.set(k, []).get(k)!).push(v); }
    return {
      key: m.key, label: m.label,
      lop: [...lop].sort(([a, [x]], [b, [y]]) => (a && b ? soSanhLop({ code: a, branchId: x.cn }, { code: b, branchId: y.cn }) : Number(!a) - Number(!b)))
        .map(([khoa, items]) => ({ khoa, items: items.sort((a, b) => trongLop(a, b) || (b.xong ?? '').localeCompare(a.xong ?? '') || a.key.localeCompare(b.key)) })),
    };
  });
}
