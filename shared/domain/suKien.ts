import { mondayOfDate } from './week.ts';
import type { DongBai } from './baiLam.ts';

/** Đợt 43a (N477 mục 6, N496): Sự kiện của một lộ trình, tab Hành trình ở Hồ sơ HV (`GET /students/:id/su-kien`). */

/** Một bước của tuyến, hoặc một Case của lượt (`viec.loai` 'case'), xổ ngay dưới mốc. */
export type BuocMoc = {
  khoa: string; ten: string; trangThai: 'xong' | 'dang' | 'cho' | 'bo' | 'tam_dung'; chiTiet: string | null; nguoi: string | null; laToi: boolean; ngay: string | null; han: string | null; gio?: string | null;
  khongQuyen: boolean; viec?: { loai: string; id: number; xem?: string; mon?: string; lenh?: number; cung?: number[] } | null;
  /** N517 ③: bài đã làm GV ghi ở Kết quả PA của Case. */ bai?: DongBai[];
};
/** Phiếu chuyển lớp không bàn giao (chỉ xem). */
export type PhieuChuyen = { tu: string; den: string; tuan: string; nguoi: string | null; lyDo: string | null };
export type MocHv = {
  khoa: string; ngay: string; loai: 'sos' | 'case' | 'vi_pham' | 'vi_pham_cho' | 'chuyen_lop' | 'doi_gv' | 'tinh_hinh' | 'tam_dung' | 'target' | 'viec_tay' | 'mt_them';
  /** Lượt MT / Test mà mốc thuộc về. */ luotId?: number; ten: string; phu?: string; /** Tuyến còn chạy. */ dang?: boolean;
  buoc?: BuocMoc[]; mo?: { loai: string; id: number }; bai?: DongBai[];
  /** `du` = đủ bàn giao; `cho` = tên người còn nợ (HV tạm dừng: không đủ mà cũng không chờ ai). */
  banGiao?: { id: number; loai: 'hv' | 'gv'; cho: string[]; du: boolean; doc: boolean };
  chuyen?: PhieuChuyen;
};
export type SuKienHv = { moc: MocHv[]; khac: MocHv[] };

/**
 * Chia mốc vào từng giai đoạn (một giai đoạn = từ một lượt tới lượt kế). Mốc có `luotId` nằm đúng lượt đó dù xảy ra sau MT kế; còn lại vào lượt gần nhất không sau ngày của nó;
 * trước lượt đầu thì vào `dau`. Lượt chưa có điểm từ tuần này trở đi là Sắp tới. Không mốc nào mất: tổng vào bằng tổng ra. Giai đoạn và mốc: mới trước.
 * MT thêm (`them`, Đợt 44) không mở giai đoạn: chưa thi thì ở Sắp tới, đã qua thì là một dòng `khac` của MT chính trước nó.
 */
export function chiaGiaiDoan(luot: readonly { khoa: string; id?: number; iso: string; coDiem: boolean; them?: MocHv }[], homNay: string, sk: SuKienHv): { sapToi: string[]; giaiDoan: ({ khoa: string } & SuKienHv)[]; dau: SuKienHv } {
  const nay = mondayOfDate(homNay), xep = [...luot].sort((a, b) => a.iso.localeCompare(b.iso));
  const sap = xep.filter((l) => !l.coDiem && l.iso >= nay), qua = xep.filter((l) => !sap.includes(l)), gd = qua.filter((l) => !l.them).map((l) => ({ khoa: l.khoa, id: l.id, iso: l.iso, moc: [] as MocHv[], khac: [] as MocHv[] }));
  const dau: SuKienHv = { moc: [], khac: [] };
  for (const loai of ['moc', 'khac'] as const) for (const m of [...sk[loai], ...(loai === 'khac' ? qua.flatMap((l) => l.them ?? []) : [])].sort((a, b) => b.ngay.localeCompare(a.ngay))) {
    ((m.luotId != null ? gd.find((g) => g.id === m.luotId) : undefined) ?? gd.filter((g) => g.iso <= m.ngay).at(-1) ?? dau)[loai].push(m);
  }
  return { sapToi: sap.map((l) => l.khoa), giaiDoan: gd.reverse().map(({ khoa, moc, khac }) => ({ khoa, moc, khac })), dau };
}
