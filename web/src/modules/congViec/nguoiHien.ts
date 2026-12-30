/** Ô Theo dõi ở khối đầu panel (N413, N570 ④): `tran` ảnh đầu, còn lại gộp "+n". */
export const nguoiHien = <T,>(ds: readonly T[], tran: number): { hien: readonly T[]; du: number } => ({ hien: ds.slice(0, tran), du: Math.max(0, ds.length - tran) });
