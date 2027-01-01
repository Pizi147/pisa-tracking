import { t } from '../i18n/index.ts';
import { nhanLuotTuan } from './diemTheoLuot.ts';
import { khoaBai } from './normal.ts';
import { tuanLich } from './hienThiNgay.ts';
import { addDaysIso } from './sos.ts';
import { mondayOfDate } from './week.ts';

/**
 * KHUNG MẶC ĐỊNH CỦA LỊCH TEST (N471, chủ SP 25/12: mọi vai mở ra cả Fast Track lẫn lớp thường; thay "khung có bài của người xem" của OV-15b).
 * `null` = hiện CẢ HAI khung. Thứ tự: `loai` trên đường dẫn (`tat-ca` = cả hai) → khung của lớp trên đường dẫn → cả hai.
 * Không theo khung đã nhớ trên máy: lựa chọn cũ không được giấu bài khung kia.
 */
export type KhungLich = 'ft' | 'thuong';

export function khungLichTestMacDinh(o: {
  param: string | null; theoLop: KhungLich | null;
  /** Số lớp theo khung (mọi khối). */
  dem: Record<KhungLich, number>;
  /** Phạm vi người xem có cả hai khung — khung chọn trên đường dẫn mở được cả khi tuần này rỗng (UX-2). */
  phamViHai: boolean;
}): KhungLich | null {
  if (o.param === 'tat-ca') return null;
  if ((o.param === 'ft' || o.param === 'thuong') && (o.dem[o.param] > 0 || o.phamViHai)) return o.param;
  return o.theoLop && o.dem[o.theoLop] > 0 ? o.theoLop : null;
}

/**
 * LT-GON (chủ SP 05/11: "đừng phân ra MT mấy MT mấy — HV cùng một lớp thì một hàng rồi bấm vào hiện lên"): khối "Quá hạn chấm" MỘT HÀNG MỘT LỚP.
 * Gộp mọi dòng nợ (đợt / MT / kỹ năng / Progress / Final) của cùng lớp: số bài cộng, hạn = hạn CŨ nhất (quá hạn lâu nhất), người chưa chấm hợp lại
 * ("GV chấm chéo" cuối), lượt (attemptIds) hợp lại để lưới dưới hàng chỉ hiện các bài đó. `luoi` = các lưới cần mở (FT một lưới mọi MT; MT0 riêng;
 * lớp thường mỗi bài một lưới). Thứ tự lớp = thứ tự dòng đầu của lớp (máy chủ đã xếp quá hạn lâu trước). Chỉ gộp dữ liệu đã nạp — không thêm request.
 */
export type DongNoGopVao = {
  key: string; classId: number; mode: string; kind: string; attemptNo: number | null; dotLabel: string; periodId: number | null; weekStart: string | null;
  kyNang: string[]; kyNangLabel: string; conBai: number; soHv: number; attemptIds: number[]; han: string | null; quaHan: boolean; luiLich: unknown;
  cuaToi: boolean; duocCham: boolean; coDayLop: boolean; gvNo: string[];
  /** GD-11a: tên GV -> môn nhập còn nợ (còn chờ: GV (môn)). */
  gvMon?: Record<string, string[]>;
  /** 40a-1: Tiến độ — ô phải thi, ô đã có điểm. */ tong?: number; daCham?: number;
  phan: { toi: { kyNang: string[]; con: number } | null; khac: { kyNang: string[]; con: number; quaHanNgay: number | null } | null } | null;
};
export type LuoiNoLop = { kind: string | null; nhan: string };
/** LICH-TEST-GON (19/11): số em theo đợt của cả lớp (`dotLabel` → Σ `soHv`), đợt đông em trước — "đợt chính" = phần tử đầu (như `luot` hàng lớp Test tuần). */
export type LuotNo = { dot: string; soHv: number; /** lượt của từng HV */ ids: number[]; kind: string };
export function gopNoTheoLop<T extends DongNoGopVao>(ds: readonly T[], chamCheo: string): (T & { luoi: LuoiNoLop[]; soDong: number; luot: LuotNo[] })[] {
  const nhom = new Map<number, T[]>();
  for (const d of ds) nhom.set(d.classId, [...(nhom.get(d.classId) ?? []), d]);
  const hop = (a: readonly string[][]) => [...new Set(a.flat())];
  return [...nhom.values()].map((g) => {
    const dau = g[0];
    const han = g.map((d) => d.han).filter((h): h is string => !!h).sort()[0] ?? null;
    const gv = hop(g.map((d) => d.gvNo));
    const gopPhan = (k: 'toi' | 'khac') => {
      const p = g.map((d) => d.phan?.[k]).filter((x): x is NonNullable<typeof x> => !!x);
      if (!p.length) return null;
      const qh = p.map((x) => ('quaHanNgay' in x ? x.quaHanNgay : null)).filter((n): n is number => n !== null);
      return { kyNang: hop(p.map((x) => x.kyNang)), con: p.reduce((n, x) => n + x.con, 0), ...(k === 'khac' ? { quaHanNgay: qh.length ? Math.max(...qh) : null } : {}) };
    };
    const coPhan = g.some((d) => d.phan);
    const khoaLuoi = (d: T) => (d.mode === 'ratio' ? d.kind : d.kind === 'mt0' ? 'mt0' : '');
    const luoi: LuoiNoLop[] = [...new Set(g.map(khoaLuoi))].map((k) => ({ kind: k || null, nhan: k ? g.find((d) => khoaLuoi(d) === k)!.dotLabel.split(' · ')[0] : 'Mock Test' }));
    const theoDot = new Map<string, LuotNo>();
    for (const d of g) {
      const dot = nhanLuotTuan({ nhan: d.dotLabel, tuanStart: d.weekStart }), x = theoDot.get(dot);   // Đợt 50a: nhiều bài cùng tên "Test" → kèm tuần, không cộng HV của hai bài
      if (x) { x.soHv += d.soHv; x.ids = [...new Set([...x.ids, ...d.attemptIds])]; } else theoDot.set(dot, { dot, soHv: d.soHv, ids: d.attemptIds, kind: d.kind });
    }
    const luot = [...theoDot.values()].sort((a, b) => b.soHv - a.soHv);
    return {
      ...dau, key: `lop:${dau.classId}`, kind: g.every((d) => d.kind === dau.kind) ? dau.kind : '', attemptNo: null,
      dotLabel: [...new Set(g.map((d) => d.dotLabel))].join(' · '), periodId: null, weekStart: null,
      kyNang: hop(g.map((d) => d.kyNang)), kyNangLabel: hop(g.map((d) => d.kyNangLabel.split(', '))).join(', '),
      conBai: g.reduce((n, d) => n + d.conBai, 0), tong: g.reduce((n, d) => n + (d.tong ?? 0), 0), daCham: g.reduce((n, d) => n + (d.daCham ?? 0), 0), soHv: g.reduce((n, d) => n + d.soHv, 0), attemptIds: [...new Set(g.flatMap((d) => d.attemptIds))],
      han, quaHan: g.some((d) => d.quaHan), luiLich: null,
      cuaToi: g.some((d) => d.cuaToi), duocCham: g.some((d) => d.duocCham), coDayLop: g.some((d) => d.coDayLop),
      gvNo: [...gv.filter((x) => x !== chamCheo), ...gv.filter((x) => x === chamCheo)],
      gvMon: g.reduce<Record<string, string[]>>((m, d) => {
        for (const [ten, kn] of Object.entries(d.gvMon ?? {})) m[ten] = [...new Set([...(m[ten] ?? []), ...kn])];
        return m;
      }, {}),
      phan: coPhan ? { toi: gopPhan('toi'), khac: gopPhan('khac') } as T['phan'] : null,
      luoi, soDong: g.length, luot,
    };
  });
}

/** N602 ②: mọi bài chưa chấm của một hàng tuần đều đang nằm ở "Quá hạn chấm" (cùng lớp, cùng bài, cùng tuần thi, đủ số bài) → lớp đó chấm ở một lưới. Còn bài khác thì vẫn chấm ở hàng tuần. */
export const namHetTrongQuaHan = (l: { classId: number; kind: string | null; periodId: number; conBai: number }, no: readonly DongNoGopVao[]): boolean => l.conBai > 0
  && no.filter((d) => d.classId === l.classId && d.periodId === l.periodId && (d.kind === 'mt0' || d.mode === 'ratio' ? khoaBai(d.kind, d.attemptNo) : null) === l.kind).reduce((n, d) => n + d.conBai, 0) === l.conBai;

/** 40a-1: tên mục bài tuần trước ở trang Test. Bài được dời hạn có thể thi từ trước tuần trước: chỉ còn một tuần như vậy thì ghi mã tuần, không gọi là "Tuần trước". */
export function tenMucTuanTruoc(tuan: readonly string[], homNay: string): string {
  const mot = new Set(tuan).size === 1 ? tuan[0] : null;
  if (!mot) return t('Tuần trước');
  return mot === addDaysIso(mondayOfDate(homNay), -7) ? `${t('Tuần trước')} · ${tuanLich(mot, homNay)}` : tuanLich(mot, homNay);
}
