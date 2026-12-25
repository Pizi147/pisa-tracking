import { addDaysIso } from './sos.ts';
import { mondayOfDate } from './week.ts';

/** Case đi qua nhiều lượt: lượt mở Case = lượt gần ngày mở nhất mà không sau nó (mọi lượt đều sau thì lượt đầu). Không lượt nào = Case tạo tay. */
export function luotMoCase(c: { openedOn: string | null; attempts: readonly { attemptNo: number; week: string | null; attemptKind?: string | null }[] }) {
  const luot = c.attempts.filter((a) => a.week).sort((a, b) => a.week!.localeCompare(b.week!));
  return (c.openedOn ? luot.filter((a) => a.week! <= c.openedOn!).at(-1) : null) ?? luot[0] ?? null;
}

/**
 * Đang xem lộ trình KHÔNG phải lộ trình hiện tại: bảng kỹ năng chỉ giữ Case của chính nó (máy chủ kèm Case còn mở của lộ trình khác, `carriedOver`).
 * Hàng ngoài bộ kỹ năng của lộ trình (`chuan`) chỉ có vì Case đó thì bỏ theo.
 */
export function boCaseLoTrinhKhac<R extends { category: string; cases: readonly { carriedOver?: boolean }[] }>(rows: readonly R[], chuan: readonly string[]): R[] {
  return rows.flatMap((r) => {
    const cases = r.cases.filter((c) => !c.carriedOver);
    if (cases.length === r.cases.length) return [r];
    return cases.length || chuan.includes(r.category) ? [{ ...r, cases }] : [];
  });
}

export type LtTuan = { id: number; startedAt: string | null; endedAt?: string | null };
/**
 * Các tuần (thứ Hai) thuộc về một lộ trình, để bài trên lớp không đếm hai lần khi hai lộ trình nối sát ngày: tuần giao nhau thuộc lộ trình đang chạy vào thứ Hai của
 * tuần đó. Lộ trình chưa kết thúc lấy tới tuần này.
 */
export function tuanLoTrinh(cy: LtTuan, tatCa: readonly LtTuan[], homNay: string): { tu: string; den: string } {
  const tu = mondayOfDate(cy.startedAt ?? homNay), den = mondayOfDate(cy.endedAt ?? homNay);
  const dau = (x: LtTuan) => x.startedAt ?? homNay, sau = (a: LtTuan, b: LtTuan) => dau(a) > dau(b) || (dau(a) === dau(b) && a.id > b.id);
  const khac = tatCa.filter((x) => x.id !== cy.id);
  /* Lộ trình trước còn chạy vào thứ Hai của tuần đầu, còn lộ trình này vào sau thứ Hai: tuần đó của lộ trình trước. */
  const nhuong = dau(cy) > tu && khac.some((x) => sau(cy, x) && dau(x) <= tu && (x.endedAt ?? homNay) >= tu);
  /* Lộ trình sau bắt đầu đúng thứ Hai của tuần cuối: tuần đó của lộ trình sau. */
  const mat = !!cy.endedAt && khac.some((x) => sau(x, cy) && dau(x) === den) && den > tu;
  return { tu: nhuong ? addDaysIso(tu, 7) : tu, den: mat ? addDaysIso(den, -7) : den };
}
