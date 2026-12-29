/**
 * NHẸ HƠN PR-2a (chủ SP 22/11, mockup `thiet-ke/v23/cong-viec-*`): luật thuần của trang Công việc — dùng ở web và phép kiểm, không đọc dữ liệu.
 */
import { mucHan } from './hienThiNgay.ts';
import { demDongViec, TAB_CV, tabCuaViec, type DongDem } from './tongQuan.ts';
import { t } from '../i18n/index.ts';

/** Head / QL "Của GV": chỉ việc quá hạn + sắp đến (hôm nay → còn ≤ 2 ngày, cùng mốc tô vàng `mucHan`). Việc không hạn không vào. */
export const viecGapCuaGv = (it: { due?: string | null }, homNay: string): boolean => !!it.due && mucHan(it.due.slice(0, 10), homNay) !== 'xa';

/**
 * Tab Admin (v23 ④, XM-4; PTA chốt XM-B 22/11): góc nhìn vận hành. "Mọi việc" (N337) theo hạn; Lịch thi / Hồ sơ chỉ hiện khi `/my-work` của Admin có việc loại đó.
 */
export const TAB_ADMIN = ['tat-ca', 'diem', 'bao-cao-ph', 'lich-thi', 'ho-so', 'van-hanh'] as const;
const TAB_ADMIN_CUA_LOAI: Record<string, string> = {
  score: 'diem', bao_cao_ph: 'bao-cao-ph', bc_ph_dot: 'bao-cao-ph', missing_data: 'lich-thi', bo_sung_ho_so: 'ho-so',
};
export const tabAdminCua = (it: { group: string; key: string; hangMuc?: string | null }): string => TAB_ADMIN_CUA_LOAI[it.group] ?? tabCuaViec(it);
/** N337: Admin kiêm vai khác (TVV…) có việc thuộc nhóm thường (Ý thức & SOS…) → nhóm đó thêm vào cột, để việc nào cũng có mục và các mục cộng lại bằng Mọi việc. */
export function tabCuaAdmin(ds: readonly { group: string; key: string; hangMuc?: string | null }[], /** N539 ⑯: số việc đã xong theo mục. */ xong?: Readonly<Record<string, number>> | null): readonly string[] {
  const co = new Set([...ds.map(tabAdminCua), ...Object.keys(xong ?? {}).filter((k) => xong![k] > 0)]), them = TAB_CV.filter((k) => co.has(k) && !(TAB_ADMIN as readonly string[]).includes(k));
  return them.length ? [...TAB_ADMIN.slice(0, -1), ...them, 'van-hanh'] : TAB_ADMIN;
}
/**
 * N352 (chủ SP 22/12): tên HV / nhân viên ở danh sách gọn = tên đệm + tên gọi ("Trần Nguyễn Thử Mẫu" → "Thử Mẫu"); tên đệm là "Thị" / "Văn" thì họ + tên gọi ("Nguyễn Thị Hà" → "Nguyễn Hà").
 * Chú thích trong ngoặc cuối tên ("… (part time)") bỏ trước khi rút, tên đủ ở `title`. Chỉ rút khi MỌI từ viết hoa chữ đầu và chỉ có chữ — "Chưa có người", "3 người", "HV mới · …", tên kèm năm sinh giữ nguyên.
 * ponytail: tên nước ngoài đoán bằng chữ (không dấu, có f / j / w / z hoặc từ ≥ 7 chữ) → từ đầu (tên gọi); đoán sai thì vẫn đủ tên khi rê chuột.
 */
export function tenGon(ten: string): string {
  const x = ten.normalize('NFC').replace(/\s*\([^()]*\)\s*$/, '').trim(), w = x.split(/\s+/), cuoi = w[w.length - 1];
  if (w.length < 2 || !w.every((k) => /^\p{Lu}[\p{L}'’-]*$/u.test(k))) return ten;
  if (/^[\x20-\x7e]+$/.test(x) && /[fjwz]|[a-z]{7}/i.test(x)) return /[a-z]/.test(w[0]) ? w[0] : ten;
  if (w.length < 3) return x === ten.normalize('NFC').trim() ? ten : x;
  const dem = w[w.length - 2];
  return `${/^(thị|văn)$/i.test(dem) ? w[0] : dem} ${cuoi}`;
}
export const NHAN_TAB_ADMIN: Record<string, string> = {
  'tat-ca': t('Mọi việc'), diem: t('Điểm'), 'bao-cao-ph': t('Báo cáo PH'), 'lich-thi': t('Lịch thi'), 'ho-so': t('Hồ sơ'), 'van-hanh': t('Vận hành'),
};

/** Thứ tự ô kỹ năng L R W S G; môn tự đặt ("Toán", "Lý", "Sử") đứng sau, giữ thứ tự vào (Đợt 50a). */
const hangKn = (k: string): number => (/^[LRWSG](?:$|[12+])/.test(k) ? 'LRWSG'.indexOf(k[0]) : 9);
/**
 * Admin (v23 ④ A1, PTA rà #2001): danh sách Điểm GỘP một dòng mỗi lớp · loại bài · tuần thi ("MB FT 101 · thiếu 6 bài" + chip L R W1 W2 S) — máy chủ trả
 * một dòng mỗi người phụ trách (khoá việc, làm thay theo người). Dòng gộp giữ khoá của dòng gấp nhất (bấm mở panel lớp — panel đọc lại mọi dòng gốc cùng lớp).
 * Việc khác giữ nguyên. Dòng gộp có `gopLop: true`.
 */
export function gopDiemAdmin<T extends {
  key: string; group: string; classId: number | null; kind?: string | null; tuanThi?: string | null; luot?: string; con?: unknown[] | null;
  kns?: string[]; knsQuaHan?: string[]; emIds?: number[]; studentId: number | null; soBai?: number; count?: number | null; due?: string | null; urgency: string;
  owner?: string | null; kyNang?: string[];
}>(ds: readonly T[]): T[] {
  const nang = (u: string) => (u === 'overdue' ? 0 : u === 'today' ? 1 : 2);
  const nhom = new Map<string, T[]>();
  const out: (T | string)[] = [];
  for (const x of ds) {
    if (x.group !== 'score' || !x.classId || x.con?.length) { out.push(x); continue; }
    const k = `${x.classId}|${x.kind ?? 'mock'}|${x.tuanThi ?? x.luot ?? ''}`;
    if (!nhom.has(k)) { nhom.set(k, []); out.push(k); }
    nhom.get(k)!.push(x);
  }
  return out.map((x) => {
    if (typeof x !== 'string') return x;
    const g = nhom.get(x)!;
    if (g.length === 1) return g[0];
    const dau = [...g].sort((a, b) => nang(a.urgency) - nang(b.urgency) || (a.due ?? '9999').localeCompare(b.due ?? '9999'))[0];
    const em = [...new Set(g.flatMap((y) => y.emIds ?? (y.studentId !== null ? [y.studentId] : [])))];
    return {
      /* CV-4 (XM-9): `nguoiGop` — người giữ các phần của dòng gộp (khối đầu panel lưới ghi "Phụ trách"; trước ở bảng `PanelLopAdmin`). */
      ...dau, gopLop: true, owner: null, ownerId: null, studentId: null, emIds: em, count: em.length, nguoiGop: [...new Set(g.map((y) => y.owner).filter((x): x is string => !!x))],
      kyNang: [...new Set(g.flatMap((y) => y.kyNang ?? []))].sort((a, b) => hangKn(a) - hangKn(b) || (hangKn(a) < 9 ? a.localeCompare(b) : 0)),
      kns: [...new Set(g.flatMap((y) => y.kns ?? []))], knsQuaHan: [...new Set(g.flatMap((y) => y.knsQuaHan ?? []))],
      soBai: g.reduce((n, y) => n + (y.soBai ?? 0), 0), due: g.map((y) => y.due).filter(Boolean).sort()[0] ?? null,
    } as T;
  });
}

/** Đợt 39a-3: ô "Chọn người" của Admin = GV đang có việc chấm trong danh sách "Tất cả" Admin đã tải. Không thêm ai Admin chưa thấy, không gọi thêm. */
export function nguoiCoViecCham<T extends DongDem & { group: string; ownerId?: number | null; owner?: string | null }>(ds: readonly T[], uid: number | null) {
  const theo = new Map<number, T[]>();
  for (const x of ds) if (x.group === 'score' && x.ownerId && x.ownerId !== uid) (theo.get(x.ownerId) ?? theo.set(x.ownerId, []).get(x.ownerId)!).push(x);
  return [...theo].map(([id, viec]) => { const s = demDongViec(viec); return { id, ten: viec[0].owner ?? '', loai: 'gv' as const, moTa: '', viec: s.n, quaHan: s.quaHan }; })
    .sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
}
