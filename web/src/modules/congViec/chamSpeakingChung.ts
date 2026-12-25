import type { Cell } from '../fasttrack/ScoreEntry.tsx';
import type { FtSheet } from '../cham/LuoiFT.tsx';
import type { NguoiChon } from '@shared/domain/index.ts';
import { tuanLich } from '@shared/domain/index.ts';

/**
 * Dữ liệu + hàm gom của tab "Chấm Speaking" (khuôn A, mockup `thiet-ke/v26/cham-speaking.html`) — dùng chung giữa danh sách lớp (`ChamSpeakingMuc`) và panel
 * (`PanelChamSpeaking`, lazy): cùng một đường `GET /my-work/cham-speaking` (`baiChamSpeaking`, server/src/fasttrack/attempts.ts), cùng hàm đếm.
 */
export type Dong = FtSheet['rows'][number] & {
  classId: number; classCode: string; weekStart: string | null; kyVong: number | null;
  /** Lớp thường (MT0). */
  laThuong?: boolean;
  /** S-CHEO-CN: chỉ có ở `?cn=khac` (mục "Chi nhánh khác"). */
  branchName?: string;
  /** N475: mã lớp HV đang học, chỉ khi khác lớp của bài. */
  lopNay?: string;
  /** Chưa chấm (đếm vào "n bài"); false = đã có điểm (ngăn "Đã có điểm"). */
  cho: boolean; cell: Cell & { enteredById?: number | null };
};
/** Một lớp = một dòng danh sách = một panel. */
export type Lop = { khoa: string; classId: number; classCode: string; branchName: string; thuong: boolean; rows: Dong[] };
export type DuLieu = { rows: Dong[]; soBai: number;
  /** LG-5c / GD-2: "GV chấm" đã chọn của người xem theo "lớp:đợt" (`docGvChamCotLo`); ô chưa chọn → `macDinh`. */
  gvChamCot?: { chon: Record<string, NguoiChon | null>; macDinh: NguoiChon | null };
  /** L45: `cn=khac` — mọi chi nhánh khác có lớp chấm chéo (kể cả chưa có bài), cho ô Chi nhánh. */
  dsCn?: { id: number; name: string }[] };

export const duongChamSpeaking = (nguoi: number | null, cnKhac: boolean) => {
  const x = [nguoi ? `nguoi=${nguoi}` : '', cnKhac ? 'cn=khac' : ''].filter(Boolean).join('&');
  return `/my-work/cham-speaking${x ? `?${x}` : ''}`;
};

/** Tìm không dấu, không phân biệt hoa thường. */
export const chuan = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
export const soCho = (rows: readonly Dong[]) => rows.filter((r) => r.cho).length;
export const soQua = (rows: readonly Dong[]) => rows.filter((r) => r.cho && r.cell.overdue).length;
/** Hạn sớm nhất của bài còn chờ ("25/08"). */
export const hanSom = (rows: readonly Dong[]) => rows.filter((r) => r.cho && r.cell.deadline).map((r) => r.cell.deadline!).sort()[0] ?? null;
/** N475: khớp tên, email, lớp của bài, lớp đang học, "mt0". */
export const locQ = (rows: Dong[], q: string) => {
  const k = chuan(q);
  return k ? rows.filter((r) => [r.studentName, r.studentEmail, r.classCode, r.lopNay, r.mt0Sos !== undefined ? 'mt0' : null].some((x) => !!x && chuan(x).includes(k))) : rows;
};
/**
 * N475: ô tìm đầu trang (`tren`), ô của mục (`q`) và ô "Mọi lớp" (`maLop`: lớp của bài hoặc lớp HV đang học) cùng lọc.
 * Chữ đầu trang không trúng bài chờ nào mà trúng tên việc ("speaking") thì giữ đủ dòng, như mọi mục.
 */
export const locHaiO = (rows: Dong[], tren: string, q: string, tieuDe = '', maLop: string | null = null) => {
  const cuaLop = maLop ? rows.filter((r) => r.classCode === maLop || r.lopNay === maLop) : rows;
  const khop = locQ(cuaLop, tren);
  return locQ(tren && !soCho(khop) && chuan(tieuDe).includes(chuan(tren)) ? cuaLop : khop, q);
};
/** N475: bài còn chờ của lớp đều là MT0 (`chiCho = false`: mọi bài). */
export const laMt0 = (rows: readonly Dong[], chiCho = true) => {
  const ds = rows.filter((r) => !chiCho || r.cho);
  return ds.length > 0 && ds.every((r) => r.mt0Sos !== undefined);
};
const hvCho = (rows: readonly Dong[]) => [...new Map(rows.filter((r) => r.cho).map((r) => [r.studentId, r])).values()];
/** Số HV còn bài của lớp (một HV hai lượt = một HV). */
export const soEm = (l: Lop) => hvCho(l.rows).length;
/** Tên các HV còn chờ — chữ cột HV hoặc `title` của ô "n HV". */
export const dsTenHv = (l: Lop) => hvCho(l.rows).map((r) => r.studentName).join(', ');
/** Cột HV: một HV, hoặc đang tìm → tên; còn lại `null` = "n HV". */
export const tenHvDong = (l: Lop, dangTim: boolean) => (dangTim || soEm(l) === 1 ? dsTenHv(l) : null);
/** N475: mọi HV còn chờ nay cùng một lớp khác lớp của bài → mã lớp đó. */
export const lopNayChung = (rows: readonly Dong[]) => {
  const ds = new Set(hvCho(rows).map((r) => r.lopNay));
  return ds.size === 1 ? [...ds][0] ?? null : null;
};
/** Các HV còn chờ đã sang lớp khác, cho `title` của dòng. */
export const hvDoiLop = (rows: readonly Dong[]) => hvCho(rows).filter((r) => r.lopNay);
/** Mã tuần của các bài còn chờ, cũ → mới, không trùng (chủ SP 25/11: chỉ mã tuần, không ghi Mock / MT). */
export const dsTuanCuaLop = (rows: readonly Dong[], chiCho = true) =>
  [...new Set(rows.filter((r) => (!chiCho || r.cho) && r.weekStart).map((r) => r.weekStart!))].sort().map((w) => tuanLich(w));
/** Chủ SP 26/11: từ 2 tuần trở lên chỉ ghi tuần xa nhất + "+" ("W1 JUL+"), không liệt kê — đủ danh sách ở `title` (`dsTuanCuaLop`). */
export const tuanGon = (ds: readonly string[]) => (ds.length > 1 ? `${ds[0]}+` : ds[0] ?? '');
export const tuanCuaLop = (rows: readonly Dong[], chiCho = true) => tuanGon(dsTuanCuaLop(rows, chiCho));

/**
 * Gom theo lớp (S-CHEO-CN 16/11); KHUÔN A (chủ SP 25/11): lớp còn bài xếp theo hạn sớm nhất (quá hạn lên đầu), không hạn sau cùng; lớp hết bài cuối, theo mã.
 * Trong lớp: tuần gần nhất lên đầu, rồi tên em. "Lớp tiếp ›" đi theo thứ tự này.
 */
export function gom(rows: Dong[]): Lop[] {
  const lop = new Map<number, Lop>();
  for (const r of rows) {
    const l = lop.get(r.classId) ?? { khoa: `l${r.classId}`, classId: r.classId, classCode: r.classCode, branchName: r.branchName ?? '', thuong: !!r.laThuong, rows: [] };
    lop.set(r.classId, l);
    l.rows.push(r);
  }
  const ma = (a: Lop, b: Lop) => a.classCode.localeCompare(b.classCode, 'vi', { numeric: true });
  const ds = [...lop.values()].sort((a, b) => {
    const ca = soCho(a.rows) > 0, cb = soCho(b.rows) > 0;
    if (ca !== cb) return ca ? -1 : 1;
    const ha = hanSom(a.rows), hb = hanSom(b.rows);
    return (ha ?? '9999').localeCompare(hb ?? '9999') || ma(a, b);
  });
  for (const l of ds) {
    l.rows.sort((a, b) => (b.weekStart ?? '').localeCompare(a.weekStart ?? '') || a.studentName.localeCompare(b.studentName, 'vi') || a.attemptNo - b.attemptNo);
  }
  return ds;
}
/** Lớp kế còn bài sau `n` theo thứ tự danh sách, vòng lại đầu; không còn lớp nào khác → null. */
export const lopKe = (ds: readonly Lop[], n: Lop) => ds.slice(ds.indexOf(n) + 1).find((x) => soCho(x.rows)) ?? ds.find((x) => x !== n && soCho(x.rows)) ?? null;
