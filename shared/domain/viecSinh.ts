/** Đợt 42e (N494 mục 8 ②): việc vừa sinh của MỘT lần lưu, đường ghi trả cho người bấm (chỉ việc người đó xem được). */
export type ViecSinh = {
  /** Loại việc như bước Tuyến (`xu_ly`, `bao_ph`, `meeting`…) + id. */ loai: string; id: number; ten: string;
  nguoi: string | null; laToi: boolean; han: string | null; gio?: string | null;
  /** Người bấm chỉ XEM được việc này, qua tuyến `loai:khoa` (N152). */ xem?: string;
  em: { id: number; ten: string; lop: string | null } | null;
  /** Đợt 43c: việc không có id riêng (Báo cáo PH) thì mở theo khoá dòng Công việc. */ khoa?: string;
};
/** Khoá của một việc trong lượt (không phải khoá dòng Công việc). */
export const khoaViecSinh = (v: Pick<ViecSinh, 'loai' | 'id' | 'khoa'>): string => v.khoa ?? `${v.loai}:${v.id}`;
/** N409: cùng loại và cùng tên việc của nhiều HV đứng một ô "n HV"; giữ thứ tự. Việc không theo HV đứng riêng từng ô. */
export function gopViecSinh(ds: readonly ViecSinh[]): { ten: string; ds: ViecSinh[] }[] {
  const nhom = new Map<string, { ten: string; ds: ViecSinh[] }>();
  for (const v of ds) {
    const k = v.em ? `${v.loai}|${v.ten}` : khoaViecSinh(v), n = nhom.get(k);
    if (n) n.ds.push(v); else nhom.set(k, { ten: v.ten, ds: [v] });
  }
  return [...nhom.values()];
}
