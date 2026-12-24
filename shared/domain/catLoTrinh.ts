import { addDaysIso } from './sos.ts';
import { mondayOfDate } from './week.ts';

/**
 * CẮT HÀNH TRÌNH THEO TỪNG LẦN ĐO (N373 phần 5): xếp Case, vi phạm, lần xử lý của MỘT lộ trình vào từng Mock Test, để tab Hành trình dựng từ dữ liệu hồ sơ đã có,
 * không gọi máy chủ. Hàm thuần, phép kiểm `hoSoCatLoTrinh.tests.ts`.
 */

/** Một lần đo của lộ trình; `iso` = tuần / ngày của lần đó ('' = Đầu vào). Đầu vào luôn có khoá 'vao'. */
export type MocCat = { khoa: string; iso: string; attemptNo?: number; kind?: string };
export type CaseCat = { openedOn: string | null; status: string; /** Case mở ở lộ trình khác, còn hiện vì chưa xong. */ carriedOver?: boolean; attempts: readonly { attemptNo: number; week: string | null; attemptKind?: string | null }[] };
export type ViPhamCat = { id: number; cycleId: number | null; occurredOn: string };
export type XuLyCat = { ngay: string; status: string; viPhamIds: readonly number[] };
/** Một dòng ở cột Ý thức: một lần xử lý kèm các vi phạm của nó, hoặc một vi phạm chưa nằm trong lần xử lý nào. */
export type DongYtCat<V, X> = { xuLy: X | null; viPham: V[]; ngay: string };
export type OCat<C, V, X> = { cases: C[]; yThuc: DongYtCat<V, X>[] };

/** Case đi qua nhiều lượt: lượt mở Case = lượt gần ngày mở nhất mà không sau nó (mọi lượt đều sau thì lượt đầu). Không lượt nào = Case tạo tay. */
export function luotMoCase(c: Pick<CaseCat, 'openedOn' | 'attempts'>) {
  const luot = c.attempts.filter((a) => a.week).sort((a, b) => a.week!.localeCompare(b.week!));
  return (c.openedOn ? luot.filter((a) => a.week! <= c.openedOn!).at(-1) : null) ?? luot[0] ?? null;
}

export function catLoTrinh<C extends CaseCat, V extends ViPhamCat, X extends XuLyCat>({ cycleId, moc, cases, viPham, xuLy }: {
  cycleId: number; moc: readonly MocCat[]; cases: readonly C[]; viPham: readonly V[]; xuLy: readonly X[];
}): Map<string, OCat<C, V, X>> {
  const xep = [...moc].filter((m) => m.iso).sort((a, b) => a.iso.localeCompare(b.iso));
  const o = new Map<string, OCat<C, V, X>>();
  const vao = (khoa: string) => { let x = o.get(khoa); if (!x) o.set(khoa, x = { cases: [], yThuc: [] }); return x; };
  /** Lần đo gần nhất không sau `ngay`; chưa có lần nào thì là Đầu vào. */
  const cua = (ngay: string) => xep.filter((m) => m.iso <= ngay).at(-1)?.khoa ?? 'vao';

  for (const c of cases) {
    if (c.carriedOver || c.status === 'cancelled') continue;
    const mo = luotMoCase(c);
    const m = mo && xep.find((x) => x.attemptNo === mo.attemptNo && x.kind === mo.attemptKind);
    vao(m ? m.khoa : cua(c.openedOn ?? '')).cases.push(c);
  }

  const cuaLt = new Map(viPham.filter((v) => v.cycleId === cycleId).map((v) => [v.id, v]));
  const daXep = new Set<number>();
  for (const x of xuLy) {
    const vp = x.status === 'thu_hoi' ? [] : x.viPhamIds.flatMap((id) => cuaLt.get(id) ?? []);
    if (!vp.length) continue;
    vp.forEach((v) => daXep.add(v.id));
    vao(cua(x.ngay)).yThuc.push({ xuLy: x, viPham: vp, ngay: x.ngay });
  }
  for (const v of cuaLt.values()) if (!daXep.has(v.id)) vao(cua(v.occurredOn)).yThuc.push({ xuLy: null, viPham: [v], ngay: v.occurredOn });

  for (const x of o.values()) {
    x.cases.sort((a, b) => (a.openedOn ?? '').localeCompare(b.openedOn ?? ''));
    x.yThuc.sort((a, b) => b.ngay.localeCompare(a.ngay));
  }
  return o;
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
