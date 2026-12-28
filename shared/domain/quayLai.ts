/**
 * QUAY LẠI ĐÚNG NƠI BẮT ĐẦU (PR-OV5b, đặc tả OV mục 4 "Quay lại", mockup M1 §6).
 *
 * Bấm từ một trang nguồn (Tổng quan, Công việc, Test, Phân tích, Học viên & Lớp…) sang một hồ sơ → ghi nguồn = URL đầy đủ (bộ lọc,
 * tab, cách xem đều nằm trên URL) + vị trí cuộn + tên. Đi tiếp hồ sơ → hồ sơ thì thêm bước; nút "‹ {tên nguồn}" luôn về bước đầu,
 * menu cạnh nút về từng bước. Chồng tối đa 5. Hàm ở đây thuần — giao diện (`web/src/lib/quayLai.ts`) chỉ gọi.
 */
import { NHOM_VIEC_LABEL, type NhomViec } from './tongQuan.ts';
import { LOC_NHANH_LABEL, type LocNhanh } from './congViec.ts';
import { GOC_NHIN_LABEL, gocNhinTuThamSo } from './phanTich.ts';
import { DUONG_TAB_TEST, TAB_CONG_VIEC_LABEL, tabCongViecTuDuong } from './dieuHuong.ts';
import { dich, t } from '../i18n/index.ts';

export type BuocVe = { url: string; ten: string; chiTiet?: string; cuon: number };
export type TenTrang = { ten: string; chiTiet?: string };
export type LoaiHoSo = 'hoc-vien' | 'lop' | 'mt' | 'luot' | 'gv' | 'case' | 'nhap-diem';
/** `POP` = lùi / tiến trình duyệt (hoặc nút Quay lại về trang cha): chỉ cắt chồng khi về đúng một bước, không ghi thêm. */
export type KieuDi = 'PUSH' | 'REPLACE' | 'POP';

export const CHONG_TOI_DA = 5;

const HO_SO: [RegExp, LoaiHoSo][] = [
  [/^\/hoc-vien\/\d+$/, 'hoc-vien'], [/^\/hoc-vien\/lop\/\d+$/, 'lop'], [/^\/mock-test\/\d+$/, 'mt'], [/^\/luot-test\/\d+$/, 'luot'],
  [/^\/giao-vien\/\d+$/, 'gv'], [/^\/hoc-thuat\/case\/\d+$/, 'case'], [/^\/(nhap-diem|bang-diem-thuong)\/\d+$/, 'nhap-diem'],
];
const TRANG_TRUOC = t('Trang trước');
const TEN_HO_SO: Record<LoaiHoSo, string> = {
  'hoc-vien': t('Hồ sơ học viên'), lop: t('Hồ sơ lớp'), mt: t('Hồ sơ Mock Test'), luot: t('Hồ sơ lượt Test'), gv: t('Hồ sơ giáo viên'), case: 'Case', 'nhap-diem': t('Nhập điểm'),
};

/** Trang Nhập điểm tính như hồ sơ: có nút Quay lại theo nguồn (Đầu ra 6), bấm em trong lưới là đi tiếp hồ sơ → hồ sơ. */
export function loaiHoSo(pathname: string): LoaiHoSo | null {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return HO_SO.find(([re]) => re.test(p))?.[1] ?? null;
}

const tachUrl = (url: string) => {
  const i = url.indexOf('?');
  return { path: i < 0 ? url : url.slice(0, i), q: new URLSearchParams(i < 0 ? '' : url.slice(i + 1)) };
};

/** Chỉ đường dẫn trong app: bắt đầu bằng một `/`, không `//` hay `/\` (trình duyệt hiểu là trang ngoài), không ký tự điều khiển. */
export function urlTrongApp(x: unknown): x is string {
  return typeof x === 'string' && /^\/(?![/\\])/.test(x) && !/[\\\s]/.test(x) && x.length <= 2000;
}

/** Chồng đọc lại từ `sessionStorage` là dữ liệu ngoài: bỏ bước sai dạng / URL lạ, cắt còn 5 bước. */
export function docChong(x: unknown): BuocVe[] {
  if (!Array.isArray(x)) return [];
  const ra: BuocVe[] = [];
  for (const o of x as Partial<BuocVe>[]) {
    if (!o || !urlTrongApp(o.url) || typeof o.ten !== 'string' || !o.ten) continue;
    ra.push({ url: o.url, ten: o.ten, ...(typeof o.chiTiet === 'string' && o.chiTiet ? { chiTiet: o.chiTiet } : {}),
      cuon: typeof o.cuon === 'number' && Number.isFinite(o.cuon) && o.cuon > 0 ? o.cuon : 0 });
  }
  return ra.slice(0, CHONG_TOI_DA);
}

/**
 * Một lần chuyển trang `tu` → `den` làm chồng đổi thế nào. `cuonVe` ≠ null: vừa về đúng một bước → khôi phục vị trí cuộn đó.
 *   về đúng URL một bước          → cắt từ bước đó (bước 0 = nguồn → chồng rỗng)
 *   nguồn → hồ sơ                  → chồng = [nguồn] (bắt đầu lại)
 *   hồ sơ → hồ sơ khác (PUSH)      → thêm bước; quá 5 thì bỏ bước cũ nhất SAU nguồn (nút luôn về nguồn đầu)
 *   hồ sơ lớp → Điểm theo lớp (PUSH) → thêm bước hồ sơ lớp (OV-11e, HL-6: Điểm theo lớp có "‹ Hồ sơ lớp {mã}")
 *   còn lại (POP, REPLACE giữa hai hồ sơ = Trước/Sau hoặc Case chuyển thẳng, cùng hồ sơ đổi query, sang trang nguồn) → giữ nguyên
 */
export function buocMoi(chong: BuocVe[], o: { tu: BuocVe | null; den: string; kieu: KieuDi }): { chong: BuocVe[]; cuonVe: number | null } {
  const k = chong.findIndex((b) => b.url === o.den);
  if (k >= 0) return { chong: chong.slice(0, k), cuonVe: chong[k].cuon };
  const giu = { chong, cuonVe: null };
  if (o.kieu === 'POP' || !o.tu) return giu;
  const tuPath = tachUrl(o.tu.url).path;
  const vaoDiemLop = o.kieu === 'PUSH' && loaiHoSo(tuPath) === 'lop' && tachUrl(o.den).path === DUONG_TAB_TEST['diem-lop'];
  if (!loaiHoSo(tachUrl(o.den).path) && !vaoDiemLop) return giu;
  if (tuPath === tachUrl(o.den).path) return giu;
  if (!loaiHoSo(tuPath)) return { chong: [o.tu], cuonVe: null };
  if (o.kieu === 'REPLACE') return giu;
  const moi = [...chong, o.tu];
  return { chong: moi.length > CHONG_TOI_DA ? [moi[0], ...moi.slice(-(CHONG_TOI_DA - 1))] : moi, cuonVe: null };
}

/**
 * Nút "‹ …" về đâu. Mặc định: nguồn đầu của chồng, chưa có nguồn thì trang cha. `luonVeCha` (Hồ sơ HV, N477 mục 6d): luôn về trang cha; chồng có bước của đúng trang đó
 * thì về URL ấy để giữ tab con, chỗ cuộn. `laCha` = tính như lùi, trang cha không ghi trang này làm nguồn.
 */
export function dichVe(chong: readonly BuocVe[], cha: TenTrang & { url: string }, luonVeCha = false): TenTrang & { url: string; laCha: boolean } {
  if (!luonVeCha) return { ...(chong[0] ?? cha), laCha: !chong.length };
  const buoc = [...chong].reverse().find((b) => tachUrl(b.url).path === cha.url);
  return { ...cha, url: buoc?.url ?? cha.url, laCha: !buoc };
}

/** Mở thẳng bằng link / tải lại trang: về trang cha như trước PR này. */
export function trangCha(loai: LoaiHoSo, o: { studentId?: number | null; tenHv?: string | null; nav?: { phanTichGv?: boolean; admin?: boolean; overview?: boolean; work?: boolean } | null } = {}): TenTrang & { url: string } {
  const hvLop = { url: '/hoc-vien', ten: t('Danh sách học sinh') };
  switch (loai) {
    case 'mt': case 'luot': case 'case':
      return o.studentId ? { url: `/hoc-vien/${o.studentId}`, ten: o.tenHv ? t('Hồ sơ {ten}', { ten: o.tenHv }) : TEN_HO_SO['hoc-vien'] } : hvLop;
    case 'gv':
      if (o.nav?.phanTichGv) return { url: '/phan-tich?goc=giao-vien', ten: t('Phân tích'), chiTiet: dich(GOC_NHIN_LABEL['giao-vien']) };
      if (o.nav?.admin) return { url: '/quan-tri', ten: t('Quản trị') };
      /* A1-06: vai không có Tổng quan (GV — trang đầu là Công việc, N44) quay về Công việc. */
      return o.nav && !o.nav.overview && o.nav.work ? { url: '/cong-viec', ten: t('Công việc') } : { url: '/', ten: t('Tổng quan') };
    case 'nhap-diem': return { url: '/test', ten: t('Test') };
    default: return hvLop;
  }
}

const TEN_TAB_TEST: Record<string, string> = { lich: t('Lịch Test tuần'), 'diem-lop': t('Điểm theo lớp'), 'ke-hoach': t('Kế hoạch Test') };
const noi = (...x: (string | null | undefined | false)[]) => x.filter(Boolean).join(' · ') || undefined;
const nhan = <K extends string>(bang: Record<K, string>, v: string | null, boQua?: K) => (v && v !== boQua && v in bang ? bang[v as K] : null);

/**
 * OV-11i (P1-3, Q14 — WCAG 2.4.2): tiêu đề tab "{tên màn} · PISA Tracking". Tên trống / không rõ ("Trang trước" của `tenNguon`) → "PISA Tracking".
 * App đặt theo `tenNguon`; hồ sơ đặt tên riêng qua `useTenTrang` (tên em, mã lớp…).
 */
export function tieuDeTab(ten: string | null | undefined): string {
  const s = (ten ?? '').trim();
  return s && s !== TRANG_TRUOC ? `${s} · PISA Tracking` : 'PISA Tracking';
}

/** Tên một trang theo URL (trang tự đặt tên chi tiết hơn — tuần, tên em — qua `web/src/lib/quayLai.ts › useTenTrang`). */
export function tenNguon(url: string): TenTrang {
  const { path, q } = tachUrl(url);
  const p = path.length > 1 ? path.replace(/\/+$/, '') : path;
  const hs = loaiHoSo(p);
  if (hs) return { ten: TEN_HO_SO[hs] };
  if (p === '/') return { ten: t('Tổng quan') };
  /* V2: khoá cũ (`hieu-qua-pa`, `ket-qua`…) → tab mới qua `gocNhinTuThamSo` — tên nguồn đúng tab đang mở. */
  if (p === '/phan-tich') return { ten: t('Phân tích'), chiTiet: dich(GOC_NHIN_LABEL[gocNhinTuThamSo(q).goc]) };
  const cv = /^\/cong-viec(?:\/([^/]+))?$/.exec(p);
  if (cv) {
    const tab = tabCongViecTuDuong(cv[1]);
    return { ten: t('Công việc'), chiTiet: noi(tab && tab !== 'ho-tro' && TAB_CONG_VIEC_LABEL[tab],
      nhan<LocNhanh>(LOC_NHANH_LABEL, q.get('loc'), 'tat-ca'), q.get('nhom') === 'duyet' ? t('Chờ bạn duyệt') : nhan<NhomViec>(NHOM_VIEC_LABEL, q.get('nhom'))) };   // AUDIT-UI B6: Hộp duyệt = tab
  }
  const test = /^\/test(?:\/([^/]+))?$/.exec(p);
  if (test) return { ten: TEN_TAB_TEST[test[1] ?? ''] ?? t('Test') };
  if (p === '/hoc-vien') return { ten: t('Danh sách học sinh'), chiTiet: q.get('q') ? `“${q.get('q')}”` : undefined };
  if (p === '/hoc-vien/luu-tru') return { ten: t('Lưu trữ') };
  if (p === '/quan-tri') return { ten: t('Quản trị') };
  if (p === '/ho-so-ca-nhan') return { ten: t('Hồ sơ cá nhân') };
  if (p === '/huong-dan') return { ten: t('Hướng dẫn') };   // HD-a
  return { ten: TRANG_TRUOC };
}

/**
 * NGĂN XẾP VIEW CỦA PANEL (M6 6b-1, mockup `panel-pilot.html` khu "Quay lại" — mockup gọi `?xem=`; web dùng `?panel=` vì `?xem=` đã là tab của Chờ
 * duyệt): chuỗi view đang mở trên URL `?panel=a.b` — vào sâu = push một mục lịch sử, ‹ = lùi một view, Back trình duyệt = cũng lùi một view; F5 dựng
 * lại từ chuỗi. URL là dữ liệu ngoài: đoạn lạ thì bỏ cả chuỗi.
 */
const DOAN_XEM = /^[a-z0-9-]{1,40}$/;
export function docXem(chu: string | null | undefined): string[] {
  if (!chu) return [];
  const ds = chu.split('.');
  return ds.length <= 20 && ds.every((x) => DOAN_XEM.test(x)) ? ds : [];
}
/** Mục lịch sử đang xem do app push từ view cha (`state.xem` = độ dài chuỗi lúc push) → ‹ = history.back(); không (link sâu, replace) → thay URL. */
export const luiBangBack = (st: unknown, doDai: number): boolean => (st as { xem?: unknown } | null)?.xem === doDai;
/** ✕ / Esc / nền: số mục panel đã push từ lúc mở (`state.panelSau`) → lùi đúng chừng đó; 0 = mở bằng link sâu → thay URL, không rời app. */
export function soMucPanel(st: unknown): number {
  const n = (st as { panelSau?: unknown } | null)?.panelSau;
  return typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= 20 ? n : 0;
}

/** Một view của Ngăn Case ↔ một đoạn `?panel=` (`them-pa`, `ghi-ket-qua-55`). Kiểu đầy đủ: `ViewCase` (web `cases/CasePanel.tsx`). */
export type ViewMa = { loai: string; paId?: number; followupId?: number };
const VIEW_KHONG_ID = ['case', 'them-pa', 'hoan-thanh', 'xac-nhan', 'ghi-nhan-xet', 'xac-nhan-s', 'sua'];
const VIEW_PA = ['ghi-ket-qua', 'xac-nhan-pa', 'sua-pa'];
export function maView(v: ViewMa): string {
  const id = v.loai === 'sua-ket-qua' ? v.followupId : VIEW_PA.includes(v.loai) ? v.paId : null;
  if (id === null) return v.loai;
  return id ? `${v.loai}-${id}` : 'case';   // view cần id mà thiếu (dòng việc cũ) → mở Case, như `tuViec` của Ngăn Case
}
export function viewTuMa(ma: string): ViewMa | null {
  if (VIEW_KHONG_ID.includes(ma)) return { loai: ma };
  const m = /^([a-z-]+)-(\d{1,9})$/.exec(ma);
  if (!m) return null;
  if (VIEW_PA.includes(m[1])) return { loai: m[1], paId: Number(m[2]) };
  return m[1] === 'sua-ket-qua' ? { loai: m[1], followupId: Number(m[2]) } : null;
}
