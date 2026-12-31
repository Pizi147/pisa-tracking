/**
 * LUẬT THUẦN CỦA PHÂN TÍCH (PR-Pb, đặc tả 2026-09-22-ux-toan-web-truoc-deploy-design §3.3).
 *
 * Cùng tinh thần `tongQuan.ts` (PR-Pa): không con số nào tính ở đây — số luôn đến từ lõi tập ID
 * ở máy chủ (`server/src/phanTich/*.ts`). File này chỉ giữ những gì máy chủ và web PHẢI đồng ý với
 * nhau: góc nhìn, khoảng thời gian, bộ kỹ năng theo chương trình, cột bảng Tổng hợp, màu ô kết quả,
 * nhóm nguyên nhân chung, "Nên dùng", bước tiếp theo của Ý thức, và cách xuất Excel từ đúng dữ liệu đang hiện.
 */
import {
  CASE_CATEGORY_LABEL, CASE_CATEGORY_SHORT, FT_CASE_CATEGORIES, NORMAL_CASE_CATEGORIES, SELF_SERVE_KINDS, caseCategoryLabel,
  type CaseCategory,
} from './cases.ts';
import { laKhac } from './khac.ts';
import { mondayOfDate } from './week.ts';
import { type ChuongTrinh } from './tongQuan.ts';
import type { TrangThaiCaseV4 } from './sosV4.ts';
import { khoaBai, nhanBai, nhanBaiThuong } from './normal.ts';
import { dich, t } from '../i18n/index.ts';
import { O_TRONG } from './display.ts';

// ------------------------------------------------------------------ góc nhìn (Q1, Q16)

/*
 * OV-15e (C28, plan §7): Phân tích là mục thanh trên; sáu tab — Báo cáo (đầu, mặc định) · Test + SOS · Kết quả thi · Hiệu quả PA · Phân tích GV · Ý thức.
 * "Tổng hợp vấn đề HV" (`van-de`) đã bỏ khỏi tab: link cũ về Test + SOS (máy chủ `/phan-tich/van-de-hv` bỏ ở OV-15h2).
 */
/** UI-PHAN-TICH (`phan-tich.html`): Báo cáo HV · Phân tích GV đứng đầu (C22 — tách báo cáo HV / GV), các tab cũ giữ sau. */
/* 06/11 (chủ SP): KQ Thi thật đứng thứ 3, ngay sau Phân tích GV; khoá URL `ket-qua-thi` giữ (link cũ). */
/* Phân tích V2 (chủ SP 12/11, đặc tả mục 2, 11): Chi nhánh · Thi thật · SOS · Giáo viên · Ý thức — khoá URL cũ GIỮ (`bao-cao` = Chi nhánh, `ket-qua-thi` = Thi thật,
   `tong-hop` = SOS, `giao-vien` = Giáo viên) nên link cũ `?goc=` vào thẳng đúng báo cáo. Hiệu quả PA còn là tab riêng tới PR SOS (gộp vào SOS). */
/* Bảng vận hành (mockup v32, N122): tab cuối — đúng hạn theo người, mọi vai; ai thấy như tab Giáo viên. */
export const GOC_NHIN = ['bao-cao', 'ket-qua-thi', 'tong-hop', 'giao-vien', 'y-thuc', 'van-hanh'] as const;
export type GocNhin = (typeof GOC_NHIN)[number];
export const GOC_NHIN_LABEL: Record<GocNhin, string> = {
  'bao-cao': 'Chi nhánh',
  'tong-hop': 'SOS',
  'ket-qua-thi': 'Thi thật',   // THI-THAT (05/11): bỏ phần Mock, tab chỉ thi thật — khoá URL giữ
  'giao-vien': 'Giáo viên',
  'van-hanh': 'Bảng vận hành',
  'y-thuc': 'Ý thức',   // PR-YT4 (K1-25): Phối hợp SOS ở Việc của GVCN, không ở góc nhìn này
};
export const GOC_NHIN_MAC_DINH: GocNhin = 'bao-cao';
/** PR-S6F-b (D8): lớp thường không có SOS — tab, tiêu đề Excel của Tổng hợp khung Lớp thường là "Test". */
export const nhanGocNhin = (goc: GocNhin, ct: ChuongTrinh | null): string =>
  goc === 'tong-hop' && ct === 'thuong' ? 'Test' : GOC_NHIN_LABEL[goc];

/**
 * ĐƯỜNG DẪN CŨ VẪN PHẢI MỞ ĐÚNG MÀN (Q16). `boThamSo` là các tham số CŨ cần xoá khỏi URL.
 * `ct` khác `null` nghĩa là `loai-lop` cũ cần đổi thành tham số chương trình mới.
 * `gocMoi` khác `null` nghĩa là `goc` trên URL là TÊN CŨ (`ket-qua`, `chua-ai-nhan`, `van-de`) — web thay bằng tên mới (replace).
 * Bộ lọc cũ của Danh sách Case (`hang-doi`/`tinh-hinh`/`ky-nang`) không tới được đây: `duongMoi` đã chuyển hướng trước.
 * Link cũ không `goc` (`?xem=tuan`, `?loai-lop=`, chỉ còn bộ lọc Case) vẫn mở Test + SOS như trước; không tham số gì → Báo cáo.
 */
export type KetQuaGocNhinTuThamSo = { goc: GocNhin; ct: ChuongTrinh | null; boThamSo: string[]; gocMoi: GocNhin | null };

export function gocNhinTuThamSo(params: { get(key: string): string | null }): KetQuaGocNhinTuThamSo {
  const gocParam = params.get('goc');
  let gocMoi: GocNhin | null = null;
  let goc: GocNhin;
  /* V2 (PR-3): Hiệu quả PA gộp vào SOS — `hieu-qua-pa` / `ket-qua` cũ → SOS (web cuộn tới khối PA `#khoi-pa`). */
  if (gocParam === 'ket-qua' || gocParam === 'hieu-qua-pa') { goc = 'tong-hop'; gocMoi = goc; }
  else if (gocParam === 'chua-ai-nhan' || gocParam === 'van-de') { goc = 'tong-hop'; gocMoi = goc; }
  else if ((GOC_NHIN as readonly string[]).includes(gocParam ?? '')) goc = gocParam as GocNhin;
  else goc = ['xem', 'loai-lop', 'hang-doi', 'tinh-hinh', 'ky-nang', 'theo', 'goc', 'tg'].some((k) => params.get(k) !== null) ? 'tong-hop' : GOC_NHIN_MAC_DINH;
  const boThamSo: string[] = [];
  if (params.get('xem') !== null) boThamSo.push('xem');
  const loaiLop = params.get('loai-lop');
  let ct: ChuongTrinh | null = null;
  if (loaiLop !== null) {
    ct = loaiLop === 'normal' ? 'thuong' : loaiLop === 'ft' ? 'ft' : null;
    boThamSo.push('loai-lop');
  }
  return { goc, ct, boThamSo, gocMoi };
}

/**
 * THAM SỐ CẦN XOÁ KHI BẤM SANG MỘT GÓC NHÌN — ba bộ lọc cũ của Danh sách Case (đã bỏ) luôn dọn; `gv` là bộ lọc RIÊNG của Hiệu quả PA — rời góc đó thì dọn.
 * OV-15e (C29): `kieu`/`tu`/`den` là bộ chọn thời gian CHUNG — giữ khi đổi tab; `thang` cũ của GV đã đổi sang `kieu=thang`.
 */
export function thamSoXoaKhiDoiGoc(goc: GocNhin, _tuGoc?: GocNhin): readonly string[] {
  /* K7-16 / K7-17: `mo-hang` (hàng mở của SOS) và bộ lọc Bảng vận hành (`vai`/`tim`/`chon`/`xep`) chỉ thuộc tab của nó — rời tab thì dọn. */
  return [...['hang-doi', 'tinh-hinh', 'ky-nang'], ...(goc === 'tong-hop' ? [] : ['gv', 'mo-hang']), ...(goc === 'van-hanh' ? [] : ['vai', 'tim', 'chon', 'xep'])];   // `gv` = lọc khối PA của SOS
}

// ------------------------------------------------------------------ khoảng thời gian (Q5)

export const KHOANG = [4, 8, 12, 26] as const;
export type Khoang = (typeof KHOANG)[number];
export const KHOANG_MAC_DINH: Khoang = 8;

export function khoangTuThamSo(s: string | null | undefined): Khoang {
  const n = Number(s);
  return (KHOANG as readonly number[]).includes(n) ? (n as Khoang) : KHOANG_MAC_DINH;
}

function addDaysIso(date: string, n: number): string {
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * MỘT MỐC "TỪ NGÀY" CHO MỌI GÓC NHÌN CÓ KHOẢNG THỜI GIAN (Tổng hợp, Kết quả hỗ trợ, Ý thức) —
 * máy chủ và web cùng gọi hàm này nên không có chuyện hai nơi tính lệch một tuần.
 * Ví dụ: `homNay` một thứ Tư bất kỳ trong tuần W3 SEP 2026 (thứ Hai 21/09), khoảng 8 tuần thì
 * lùi 7 tuần từ chính thứ Hai đó → thứ Hai W... đầu tháng 8.
 */
export function tuDauKhoang(homNay: string, soTuan: number): string {
  return addDaysIso(mondayOfDate(homNay), -7 * (soTuan - 1));
}

// ------------------------------------------------------------------ kỹ năng theo chương trình (Q7)

/** Fast Track L·R·W1·W2·S; lớp thường L·R·W·S (PR-Pb2-a: khung gộp đã bỏ). */
export function kyNangTheoCt(ct: ChuongTrinh): readonly CaseCategory[] {
  return ct === 'ft' ? FT_CASE_CATEGORIES : NORMAL_CASE_CATEGORIES;
}

/** Tooltip đầy đủ của một kỹ năng. */
export function kyNangTooltip(cat: CaseCategory, _ct: ChuongTrinh): string {
  return CASE_CATEGORY_LABEL[cat];
}

// ------------------------------------------------------------------ cách xếp dòng (Q9)

export const THEO_DONG = ['tuan', 'lop', 'dot', 'cn'] as const;
export type TheoDong = (typeof THEO_DONG)[number];
/** Nhãn cột đầu bảng ("Tuần", "Lớp"…) theo trục đang xếp. */
export const THEO_DONG_COT_DAU: Record<TheoDong, string> = {
  tuan: 'Tuần', lop: 'Lớp', dot: 'Đợt', cn: 'Chi nhánh',
};
/** Danh từ đếm dùng cho nhãn dòng Tổng — "Tổng {n} tuần", "Tổng {n} lớp"… */
export const THEO_DONG_DANH_TU: Record<TheoDong, string> = {
  tuan: 'tuần', lop: 'lớp', dot: 'đợt', cn: 'chi nhánh',
};

/** Đợt của một lượt — FT theo số lần thi (MT1…MT5), lớp thường theo mốc Giữa khoá / Cuối khoá. */
export function nhanDot(kind: string, attemptNo: number | null): string {
  if (kind === 'progress' || kind === 'final') return nhanBaiThuong(kind);
  if (kind.startsWith('checkpoint')) return nhanBai(kind === 'checkpoint' ? khoaBai(kind, attemptNo) : kind);   // OV-6b2
  return `MT${attemptNo ?? '?'}`;
}
/** Khoá ổn định của một đợt — dùng để gom dòng con và để sắp thứ tự (`thuTuDot`). */
export function khoaDot(kind: string, attemptNo: number | null): string {
  if (kind === 'progress') return 'giua';
  if (kind === 'final') return 'cuoi';
  if (kind === 'checkpoint') return `cp:${attemptNo ?? 0}`;
  return `mt:${attemptNo ?? 0}`;
}
/** K1-21: `mt:n` → n (tới MT8 và hơn); Giữa/Cuối khoá đứng sau mọi MT; khoá lạ xếp cuối. */
export function thuTuDot(khoa: string): number {
  const n = khoa.startsWith('mt:') || khoa.startsWith('cp:') ? Number(khoa.slice(3)) : NaN;
  return khoa === 'giua' ? 1000 : khoa === 'cuoi' ? 1001 : Number.isInteger(n) && n > 0 ? n + (khoa.startsWith('cp:') ? 2000 : 0) : 9999;
}

// ------------------------------------------------------------------ cột bảng Tổng hợp (P10, Q14, Q17, Q18)

export type NhomCot = 'ket-qua' | 'so-truoc' | 'ky-nang' | 'xu-ly';
const NHAN_NHOM_KY_NANG: Record<ChuongTrinh, string> = {
  ft: 'Dưới kỳ vọng theo kỹ năng (đếm HV)',
  thuong: 'Chưa đạt theo môn (đếm HV)',
};
export function nhomCotLabel(nhom: NhomCot, ct: ChuongTrinh): string {
  if (nhom === 'ket-qua') return 'Kết quả Test';
  if (nhom === 'so-truoc') return 'So với MT trước';
  if (nhom === 'xu-ly') return 'Xử lý (tình trạng hiện tại)';
  return NHAN_NHOM_KY_NANG[ct];
}

/** Động từ của nhóm "dưới kỳ vọng"/"chưa đạt" theo chương trình — dùng cho tooltip cột kỹ năng và các nhãn ngắn. */
const DONG_TU_KY_NANG: Record<ChuongTrinh, string> = {
  ft: 'dưới kỳ vọng', thuong: 'chưa đạt',
};
/** Nhãn NGẮN của nhóm cột (đầu đề bảng, menu "Cột hiện") — cùng luật ct với `nhomCotLabel`, chỉ ngắn hơn. */
export function nhomCotNhanNgan(nhom: NhomCot, ct: ChuongTrinh): string {
  if (nhom === 'ket-qua') return 'Kết quả';
  if (nhom === 'so-truoc') return 'So với MT trước';
  if (nhom === 'xu-ly') return 'Xử lý';
  return ct === 'ft' ? 'Dưới kỳ vọng' : 'Chưa đạt';
}

export const NHOM_COT: readonly NhomCot[] = ['ket-qua', 'so-truoc', 'ky-nang', 'xu-ly'];
/** Nhóm cột đang bật từ hai chuỗi trình duyệt đã lưu. N426: chỉ có bản cũ (trước nhóm "So với MT trước") → lựa chọn cũ cộng nhóm mới. Hỏng / rỗng → đủ nhóm. */
export function cotHienDaLuu(moi: string | null, cu: string | null): Set<NhomCot> {
  try {
    const luu = JSON.parse(moi ?? cu ?? '[]') as string[];
    const ds = NHOM_COT.filter((n) => luu.includes(n));
    return new Set(ds.length ? NHOM_COT.filter((n) => ds.includes(n) || (moi === null && n === 'so-truoc')) : NHOM_COT);
  } catch { return new Set(NHOM_COT); }
}

/** Nhóm cột thật sự hiện: chương trình chỉ có một nhóm (lớp thường) thì không có mục "Cột hiện" → hiện hết, không theo lựa chọn của Fast Track. */
export const nhomCotHien = (ct: ChuongTrinh, chon: ReadonlySet<NhomCot>): ReadonlySet<NhomCot> =>
  (new Set(cotTongHopFor(ct).map((c) => c.nhom)).size > 1 ? chon : new Set(NHOM_COT));

export type CotTongHop = {
  khoa: string; nhom: NhomCot; donVi: 'dot-test' | 'hoc-vien' | 'case';
  nhan: (ct: ChuongTrinh) => string;
  /** Chú giải cột (tooltip). Nhóm Xử lý không có — một ⓘ chung `GOI_Y_XU_LY` (OV-12d). */
  goiY?: string;
  /** PR-Pb2-a (P4, K1-19): tầng đầu đề con của lớp thường — Giữa khoá (theo môn) · Cuối khoá (% tổng) · Mini Test. */
  nhomCon?: NhomCon;
  /** PR-HK2 (Q1): cột ghép — MỘT ô hiện hai số của hai cột số liệu (`cotSoLieu`), mỗi số bấm mở danh sách riêng. */
  gop?: readonly [string, string];
};
export type NhomCon = 'giua' | 'cuoi' | 'checkpoint' | 'mini';
export const NHAN_NHOM_CON: Record<NhomCon, string> = {
  giua: 'Progress Test (theo môn)', cuoi: 'Final Test (% tổng)', checkpoint: 'Checkpoint (theo môn)', mini: 'Mini Test',
};

/** Cột lượt — nhãn đổi theo chương trình (Q18); đứng đầu bảng, cùng nhóm "Kết quả" (sáu cột sau cộng lại đúng bằng nó). */
const COT_LUOT: CotTongHop = {
  khoa: 'luot', nhom: 'ket-qua', donVi: 'dot-test',
  nhan: (ct) => (ct === 'ft' ? 'Lượt MT' : 'Bài kiểm tra'),
  goiY: 'Số lượt đã chấm ít nhất một kỹ năng trong khoảng đang xem. Năm cột Kết quả cộng lại đúng bằng cột này. Không tính học viên KCK (không cam kết đầu ra).',
};
const COT_LUOT_THUONG: CotTongHop = {
  ...COT_LUOT,
  goiY: 'Số bài Progress Test, Final Test đã chấm ít nhất một môn trong khoảng đang xem (không tính Checkpoint). Các cột Progress Test, Final Test và Thiếu điểm cộng lại đúng bằng cột này. Không tính học viên KCK.',
};
const COT_KET_QUA: CotTongHop[] = [
  { khoa: 'dat', nhom: 'ket-qua', donVi: 'dot-test', nhan: () => 'Đạt', goiY: 'Đủ điểm mọi kỹ năng, không kỹ năng nào dưới kỳ vọng.' },
  { khoa: 'sos1', nhom: 'ket-qua', donVi: 'dot-test', nhan: () => 'SOS 1', goiY: 'Đủ điểm, đúng một kỹ năng dưới kỳ vọng.' },
  { khoa: 'sos2', nhom: 'ket-qua', donVi: 'dot-test', nhan: () => 'SOS 2', goiY: 'Đủ điểm, hai kỹ năng dưới kỳ vọng.' },
  { khoa: 'sos3', nhom: 'ket-qua', donVi: 'dot-test', nhan: () => 'SOS 3', goiY: 'Đủ điểm, từ ba kỹ năng dưới kỳ vọng.' },
  /* PR-HK2 (Q1, 07/10): bỏ cột "Tạm thời" — lượt chưa đủ điểm (kể cả đã tạm có mức SOS) nằm hết ở đây. */
  { khoa: 'chuaDu', nhom: 'ket-qua', donVi: 'dot-test', nhan: () => 'Thiếu điểm',
    goiY: 'Lượt còn thiếu điểm ít nhất một kỹ năng — gồm SOS tạm (chưa chốt): mức còn có thể đổi khi vào thêm điểm.' },
];
/** N426 (chỉ Fast Track): mức SOS của lượt so với MT liền trước. Ba cột đếm LƯỢT, ghi ở dòng của MT sau (`soVoiLuotTruoc`). */
export type KqSoTruoc = 'st-tien' | 'st-giu' | 'st-kem';
export const GOI_Y_SO_TRUOC = 'So mức SOS với MT đã chấm liền trước của chính HV trong cùng lộ trình, kể cả khi MT đó ở ngoài khoảng đang xem hoặc ở lớp khác. Mức nhẹ đi là Tiến bộ, bằng là Giữ nguyên (gồm Đạt → Đạt), nặng hơn là Kém đi. Một trong hai MT thiếu điểm thì không so, nên ba cột cộng lại ít hơn Lượt MT.';
const COT_SO_TRUOC: (CotTongHop & { khoa: KqSoTruoc })[] = [
  { khoa: 'st-tien', nhom: 'so-truoc', donVi: 'dot-test', nhan: () => 'Tiến bộ', goiY: GOI_Y_SO_TRUOC },
  { khoa: 'st-giu', nhom: 'so-truoc', donVi: 'dot-test', nhan: () => 'Giữ nguyên', goiY: GOI_Y_SO_TRUOC },
  { khoa: 'st-kem', nhom: 'so-truoc', donVi: 'dot-test', nhan: () => 'Kém đi', goiY: GOI_Y_SO_TRUOC },
];
export const laSoTruoc = (cot: string): cot is KqSoTruoc => COT_SO_TRUOC.some((c) => c.khoa === cot);
/** G30: % SOS (lớp thường: % môn trượt) chia cho lượt ĐÃ ĐỦ ĐIỂM — lượt "Thiếu điểm" chưa thể có kết quả; chưa lượt nào đủ điểm → null. */
/** N581 câu 22: bài "chỉ ghi điểm" (chương trình không xét đạt, `chi-diem`) cũng không có kết quả đạt / trượt nên không vào mẫu số. */
export const mauDuDiem = (o: Partial<Record<string, number>>): number => (o.luot ?? 0) - (o.chuaDu ?? 0) - (o['chi-diem'] ?? 0);
export const tyLeDuDiem = (n: number, o: Partial<Record<string, number>>): number | null => {
  const mau = mauDuDiem(o);
  return mau > 0 ? Math.round((n * 100) / mau) : null;
};
export const MUC_SOS: Record<string, number> = { dat: 0, sos1: 1, sos2: 2, sos3: 3 };
/**
 * N426: `luot` = các MT ĐÃ CHẤM (`loai` = `phanLoaiLuot`; null = KCK). Mỗi lượt so với lượt liền trước theo `attemptNo` trong cùng lộ trình; một trong hai
 * không có mức chốt (thiếu điểm, KCK) thì không so, KHÔNG nhảy qua để so với lượt xa hơn.
 */
export function soVoiLuotTruoc(luot: readonly { id: number; cycleId: number; attemptNo: number; loai: string | null }[]): Map<number, { truoc: number; kq: KqSoTruoc }> {
  const out = new Map<number, { truoc: number; kq: KqSoTruoc }>();
  const xep = [...luot].sort((a, b) => a.cycleId - b.cycleId || a.attemptNo - b.attemptNo);
  for (let i = 1; i < xep.length; i++) {
    const truoc = xep[i - 1], sau = xep[i];
    const cu = MUC_SOS[truoc.loai ?? ''], moi = MUC_SOS[sau.loai ?? ''];
    if (truoc.cycleId !== sau.cycleId || cu === undefined || moi === undefined) continue;
    out.set(sau.id, { truoc: truoc.id, kq: moi < cu ? 'st-tien' : moi > cu ? 'st-kem' : 'st-giu' });
  }
  return out;
}
/**
 * PR-Pb2-a (P4, K1-19, Q12): khung lớp thường KHÔNG có chữ SOS. Giữa khoá đếm MÔN trượt; Cuối khoá theo 4 dải % tổng (`daiCuoiKhoa`);
 * Thiếu điểm; Σ ba nhóm đó = cột Bài. Mini Test đếm HỌC VIÊN, gắn dòng của bài Cuối khoá sinh ra nó (`tu_attempt_id`) — không cộng vào Bài.
 */
const COT_KET_QUA_THUONG: CotTongHop[] = [
  { khoa: 'gk-dat', nhom: 'ket-qua', nhomCon: 'giua', donVi: 'dot-test', nhan: () => 'Đạt hết', goiY: 'Bài Progress Test đủ điểm, mọi môn từ 70 %.' },
  { khoa: 'gk-1', nhom: 'ket-qua', nhomCon: 'giua', donVi: 'dot-test', nhan: () => '1 môn trượt', goiY: 'Bài Progress Test đủ điểm, đúng một môn dưới 70 %.' },
  { khoa: 'gk-2', nhom: 'ket-qua', nhomCon: 'giua', donVi: 'dot-test', nhan: () => '≥ 2 môn trượt', goiY: 'Bài Progress Test đủ điểm, từ hai môn dưới 70 %.' },
  /* QTV2-BAND (PTA 11/11): mỗi bài theo bản ngưỡng của lớp nó ⇒ cột theo TÊN dải, không kèm số % (Quản trị › Band & ngưỡng). */
  { khoa: 'ck-duoi50', nhom: 'ket-qua', nhomCon: 'cuoi', donVi: 'dot-test', nhan: () => 'Học lại', goiY: 'Bài Final Test đủ điểm, % tổng dưới mức "Học lại dưới" — gợi ý học lại.' },
  { khoa: 'ck-50', nhom: 'ket-qua', nhomCon: 'cuoi', donVi: 'dot-test', nhan: () => 'Cân nhắc', goiY: 'Bài Final Test đủ điểm, % tổng từ "Học lại dưới" tới dưới "Lên từ" — Head cân nhắc.' },
  { khoa: 'ck-60', nhom: 'ket-qua', nhomCon: 'cuoi', donVi: 'dot-test', nhan: () => 'Lên + bổ trợ', goiY: 'Bài Final Test đủ điểm, % tổng từ "Lên từ" tới dưới "Đạt từ" — lên lớp kèm bổ trợ.' },
  { khoa: 'ck-dat', nhom: 'ket-qua', nhomCon: 'cuoi', donVi: 'dot-test', nhan: () => 'Từ 70 %', goiY: 'Bài Final Test đủ điểm, % tổng từ 70 % — Pass.' },
  /* OV-11h (PT-1): Checkpoint PET / KET — cùng luật đếm môn trượt như Progress Test, nhóm riêng (chỉ hiện khi bảng có Checkpoint: `cotTheoDuLieu`). */
  { khoa: 'cp-dat', nhom: 'ket-qua', nhomCon: 'checkpoint', donVi: 'dot-test', nhan: () => 'Đạt hết', goiY: 'Bài Checkpoint đủ điểm, mọi môn đạt.' },
  { khoa: 'cp-1', nhom: 'ket-qua', nhomCon: 'checkpoint', donVi: 'dot-test', nhan: () => '1 môn trượt', goiY: 'Bài Checkpoint đủ điểm, đúng một môn chưa đạt.' },
  { khoa: 'cp-2', nhom: 'ket-qua', nhomCon: 'checkpoint', donVi: 'dot-test', nhan: () => '≥ 2 môn trượt', goiY: 'Bài Checkpoint đủ điểm, từ hai môn chưa đạt.' },
  { khoa: 'chuaDu', nhom: 'ket-qua', donVi: 'dot-test', nhan: () => 'Thiếu điểm', goiY: 'Bài Progress Test, Final Test chưa nhập đủ điểm các môn — chưa xếp vào cột Progress Test hay Final Test.' },
  { khoa: 'mini-dat', nhom: 'ket-qua', nhomCon: 'mini', donVi: 'hoc-vien', nhan: () => 'Đạt', goiY: 'Học viên làm Mini Test sau bổ trợ (từ bài Final Test của dòng này) và đạt — đếm học viên.' },
  { khoa: 'mini-truot', nhom: 'ket-qua', nhomCon: 'mini', donVi: 'hoc-vien', nhan: () => 'Trượt', goiY: 'Học viên làm Mini Test sau bổ trợ và chưa đạt — đếm học viên.' },
];
/** Cột Kết quả cộng lại đúng bằng cột Bài/Lượt (theo khung) — Mini Test đếm học viên nên đứng ngoài. */
export function cotKetQuaCong(ct: ChuongTrinh): string[] {
  return (ct === 'thuong' ? COT_KET_QUA_THUONG_MAN : COT_KET_QUA).map((c) => c.khoa);
}
/**
 * PT-LOP-THUONG (đặc tả 2B, PTA XM-2 05/11): màn Test + SOS lớp thường bỏ Checkpoint, Mini Test, Xử lý — Bài kiểm tra = Progress Test + Final Test + Thiếu điểm
 * (bài Checkpoint không vào Bài, không vào Thiếu điểm). Excel giữ đủ cột cũ (`cotExcel`).
 */
const COT_KET_QUA_THUONG_MAN = COT_KET_QUA_THUONG.filter((c) => c.nhomCon !== 'checkpoint' && c.nhomCon !== 'mini');
/** Ô không áp dụng (dòng không có bài loại đó; N426: dòng chỉ có MT1) → web và Excel ghi "—" thay vì 0. */
export function oKhongApDung(c: CotTongHop, coDot: CoDot | undefined, chiMt1?: boolean): boolean {
  if (c.nhom === 'so-truoc') return !!chiMt1;
  if (!coDot || !c.nhomCon) return false;
  return c.nhomCon === 'giua' ? !coDot.giua : c.nhomCon === 'checkpoint' ? !coDot.checkpoint : !coDot.cuoi;
}
/** OV-11h (PT-1): dòng có bài Giữa khoá / Cuối khoá / Checkpoint không. */
export type CoDot = { giua: boolean; cuoi: boolean; checkpoint?: boolean };
/** Nhóm Checkpoint chỉ hiện khi bảng có bài Checkpoint (PET / KET) — lớp FOU / BE / ELE không thêm ba cột "—". */
export const cotTheoDuLieu = (cols: readonly CotTongHop[], tongCoDot: CoDot | undefined): CotTongHop[] =>
  cols.filter((c) => c.nhomCon !== 'checkpoint' || !!tongCoDot?.checkpoint);
/**
 * PR-HK2 (Q1): hai cột số liệu `hvCoCase` + `case` hiện chung MỘT ô `HV - Case` (`17 - 26`, mỗi số bấm mở danh sách riêng). Máy chủ, Excel và
 * nguồn mở danh sách vẫn đi theo hai cột này (`cotSoLieu`); màn chỉ vẽ cột ghép.
 */
const COT_HV_CO_CASE: CotTongHop = { khoa: 'hvCoCase', nhom: 'xu-ly', donVi: 'hoc-vien', nhan: () => 'HV có Case' };
const COT_CASE: CotTongHop = { khoa: 'case', nhom: 'xu-ly', donVi: 'case', nhan: () => 'Case' };
const COT_HV_CASE: CotTongHop = { khoa: 'hvCase', nhom: 'xu-ly', donVi: 'hoc-vien', nhan: () => 'HV - Case', gop: ['hvCoCase', 'case'] };
/** OV-12d: chữ chung của nhóm Xử lý — MỘT ⓘ trên đầu nhóm (web) thay ⓘ từng cột. */
export const GOI_Y_XU_LY = t('HV - Case: học viên có Case - số Case sinh từ các lượt trong dòng (kể cả Case đã xong / huỷ). Chưa chốt PA: Case chưa có PA đang theo dõi — chưa có PA, PA chờ xác nhận / chờ Head duyệt, PA Bổ trợ chưa chạy, PA đã xong hết nhưng chưa Chốt Case, "Không cần theo dõi" chờ Head, Case Mock Test chờ mô tả Case, Case Progress Test chờ Xác nhận Case; số đỏ = quá hạn. Đang xử lý: Case có PA đang theo dõi. Tính theo hôm nay, không phải lúc chấm.');
const COT_XU_LY: CotTongHop[] = [
  COT_HV_CASE,
  /* OV-12d (chủ SP 14/10): hai cột theo `cotXuLy` — xong / huỷ chỉ nằm trong tổng HV - Case. */
  { khoa: 'choDuyet', nhom: 'xu-ly', donVi: 'case', nhan: () => t('Chưa chốt PA') },   // UX-1: "Chờ duyệt" chỉ còn là hộp thẻ QL
  { khoa: 'dangLam', nhom: 'xu-ly', donVi: 'case', nhan: () => t('Đang xử lý') },
];
/**
 * OV-12d: cột nhóm Xử lý của MỘT Case — Tổng hợp (cột) và Tổng quan ("Case chờ duyệt") cùng hàm (`xuLyCaseMany`). `coPaDangTheoDoi`: còn PA chưa
 * huỷ / chưa xong, đã chạy (không phải PA quy chế chưa xác nhận) và không chờ Quản lý duyệt. Đang làm mà không có PA nào như vậy (chưa có PA, PA chờ
 * duyệt, PA đã xong hết chờ Chốt Case) = vẫn chờ người chốt.
 */
export type CotXuLy = 'choDuyet' | 'dangLam' | 'xongHuy';
export function cotXuLy(k: TrangThaiCaseV4, coPaDangTheoDoi: boolean): CotXuLy {
  if (k === 'xong' || k === 'huy-khong-theo-doi' || k === 'he-thong-dong' || k === 'rut-sua-diem') return 'xongHuy';
  return (k === 'dang-lam' && coPaDangTheoDoi) || k === 'tam' ? 'dangLam' : 'choDuyet';   // OV-13a: Case tạm không là việc Chờ duyệt
}

/**
 * Cột kỹ năng "dưới kỳ vọng", sinh từ `kyNangTheoCt` — khoá kỹ thuật `kn:<hạng mục>`, không lộ ra màn (chỉ dùng nội bộ).
 * MH3/MH5 (PR-MON): CHỈ khung Fast Track có cột môn — Lớp thường không lọc/cột theo môn.
 */
export function cotKyNangFor(ct: ChuongTrinh): CotTongHop[] {
  if (ct !== 'ft') return [];
  return kyNangTheoCt(ct).map((cat) => ({
    khoa: `kn:${cat}`, nhom: 'ky-nang' as const, donVi: 'hoc-vien' as const,
    nhan: () => CASE_CATEGORY_SHORT[cat],
    /* PR-UXF-a Q14: đếm cả lượt Tạm thời — khớp Case SOS sinh từ điểm một phần. */
    goiY: `${kyNangTooltip(cat, ct)} ${DONG_TU_KY_NANG[ct]} — đếm học viên, không đếm lượt. Kể cả lượt chưa đủ điểm.`,
  }));
}

/** Toàn bộ cột của bảng Tổng hợp, đúng thứ tự hiển thị: Lượt + Kết quả · So với MT trước (FT, N426) · Dưới kỳ vọng theo kỹ năng · Xử lý. */
export function cotTongHopFor(ct: ChuongTrinh): CotTongHop[] {
  return ct === 'thuong'
    ? [COT_LUOT_THUONG, ...COT_KET_QUA_THUONG_MAN]
    : [COT_LUOT, ...COT_KET_QUA, ...COT_SO_TRUOC, ...cotKyNangFor(ct), ...COT_XU_LY];
}
const tachGop = (cs: readonly CotTongHop[]) => cs.flatMap((c) => (c.gop ? [COT_HV_CO_CASE, COT_CASE] : [c]));
/** Cột SỐ LIỆU thật (máy chủ giữ tập ID, Excel xuất, nguồn mở danh sách): như `cotTongHopFor` nhưng cột ghép tách lại thành hai. */
export function cotSoLieu(ct: ChuongTrinh): CotTongHop[] {
  return tachGop(cotTongHopFor(ct));
}
/** Cột Excel + máy chủ giữ tập (PT-LOP-THUONG): lớp thường còn Checkpoint, Mini Test, Xử lý như trước 05/11; FT = `cotSoLieu`. */
export function cotExcel(ct: ChuongTrinh): CotTongHop[] {
  return ct === 'thuong' ? tachGop([COT_LUOT_THUONG, ...COT_KET_QUA_THUONG, ...COT_XU_LY]) : cotSoLieu(ct);
}

// ------------------------------------------------------------------ màu ô kết quả (N-1b, Q23)

export type MauOKetQua = 'dat' | 'sos1' | 'sos2' | 'sos3' | 'xam';

/**
 * Màu MỘT Ô của bảng Tổng hợp. Cột Đạt / SOS 1 / SOS 2 / SOS 3 mang màu riêng khi có số (ô 0 xám);
 * cột khác (Lượt, Thiếu điểm, kỹ năng, xử lý) không tô nền — `null` (PR-HK2: bỏ "Tạm thời"; Thiếu điểm chỉ đổi màu chữ ở ô).
 */
/** PR-Pb2-a: cột lớp thường mượn thang màu (không chữ SOS): đạt xanh · 1 môn / 60–69 vàng · 50–59 cam · ≥ 2 môn / dưới 50 / Mini Test trượt đỏ. */
const MAU_THUONG: Record<string, MauOKetQua> = {
  'gk-dat': 'dat', 'ck-dat': 'dat', 'mini-dat': 'dat', 'gk-1': 'sos1', 'ck-60': 'sos1', 'ck-50': 'sos2', 'gk-2': 'sos3', 'ck-duoi50': 'sos3', 'mini-truot': 'sos3',
};
export function mauOKetQua(khoaCot: string, v: number): MauOKetQua | null {
  if (khoaCot in MAU_THUONG) return v > 0 ? MAU_THUONG[khoaCot] : 'xam';
  if (khoaCot === 'dat' || khoaCot === 'sos1' || khoaCot === 'sos2' || khoaCot === 'sos3') return v > 0 ? khoaCot : 'xam';
  return null;
}

// ------------------------------------------------------------------ vấn đề HV: nhóm nguyên nhân chung, họ kỹ năng (Q3, Q5)

/**
 * LOẠI LỖI CHUNG (Q3) — công tắc "Gộp theo nhóm nguyên nhân chung". Một mã có thể nằm ở nhiều nhóm: Reading/Listening chỉ có
 * mục `language` (Từ vựng / ngữ pháp) nên mục đó tính ở cả Ngữ pháp lẫn Từ vựng.
 */
export const LOI_CHUNG: readonly { khoa: string; nhan: string; ma: readonly string[] }[] = [
  { khoa: 'ngu-phap', nhan: 'Ngữ pháp',
    ma: ['student.writing.grammar', 'student.speaking.grammar', 'student.reading.language', 'student.listening.language',
      'student.gv.grammar', 'student.tong_hop.language'] },
  { khoa: 'tu-vung', nhan: 'Từ vựng',
    ma: ['student.writing.lexical', 'student.speaking.lexical', 'student.reading.language', 'student.listening.language',
      'student.gv.vocabulary', 'student.tong_hop.language'] },
  { khoa: 'to-chuc', nhan: 'Tổ chức ý / mạch lạc', ma: ['student.writing.organisation', 'student.speaking.fluency'] },
  { khoa: 'ky-nang-lam-bai', nhan: 'Kỹ năng làm bài', ma: ['student.reading.technique', 'student.listening.technique'] },
  /* K1-22: Phát âm gom Speaking cũ và nhánh P của FOU. */
  { khoa: 'phat-am', nhan: 'Phát âm',
    ma: ['student.speaking.pronunciation', 'student.phat_am.sound', 'student.phat_am.stress', 'student.phat_am.intonation'] },
];

export type HoKyNang = 'listening' | 'reading' | 'writing' | 'speaking';
export const NHAN_HO_KY_NANG: Record<HoKyNang, string> = {
  listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking',
};

/** Họ kỹ năng của một hạng mục Case (W1/W2/Writing → writing); mã lạ → null. Dùng cho Q5 (Vấn đề HV) lẫn Q18 (Bỏ quên). */
export function hoKyNang(k: string | null | undefined): HoKyNang | null {
  if (!k) return null;
  if (k === 'writing1' || k === 'writing2' || k === 'writing' || k === 'prep_writing' || k === 'gv') return 'writing';
  if (k === 'pronunciation' || k === 'phat_am') return 'speaking';   // nhánh nguyên nhân FOU (T57) nằm ở ô W/S
  // `tong_hop` (Pre FOU) → null: không thuộc họ kỹ năng nào.
  return k === 'listening' || k === 'reading' || k === 'speaking' ? k : null;
}

// ------------------------------------------------------------------ hai việc "bỏ quên" (Q17–Q19)

/** Loại "bỏ quên" cũ — PR-VAI-a (Q7) đã gỡ chỉ số U3 + boQuen.ts; chỉ còn để `duongMoi` chuyển đường dẫn cũ `hang-doi=…` về Tổng quan. */
export const LOAI_BO_QUEN = ['can-ho-tro-2-lan'] as const;
export type LoaiBoQuen = (typeof LOAI_BO_QUEN)[number];
export const laLoaiBoQuen = (s: string | null | undefined): s is LoaiBoQuen => (LOAI_BO_QUEN as readonly string[]).includes(s ?? '');

// ------------------------------------------------------------------ Hiệu quả PA (Q9, Q10)

export const NGUONG_IT_DU_LIEU = 5;
/** 70% tính bằng số nguyên (7/10) để biên 70% đúng tuyệt đối, không dính sai số số thực. */
const NGUONG_NEN_DUNG_PHAN_MUOI = 7;

/**
 * "Nên dùng" (Q9): đủ mẫu (≥ 5 PA), cải thiện ≥ 70% và cao nhất trong vấn đề (hoà thì cả hai). `anhEm` = các loại PA khác
 * của CÙNG vấn đề; loại dưới 5 PA không được xếp hạng (cấm xếp hạng mẫu nhỏ) nên không ngăn ai "Nên dùng".
 */
export function nenDung(
  dong: { soPa: number; caiThien: number },
  anhEm: readonly { soPa: number; caiThien: number }[],
): boolean {
  if (dong.soPa < NGUONG_IT_DU_LIEU) return false;
  const ty = dong.caiThien / dong.soPa;
  if (dong.caiThien * 10 < dong.soPa * NGUONG_NEN_DUNG_PHAN_MUOI) return false;
  return anhEm.every((x) => x.soPa < NGUONG_IT_DU_LIEU || x.caiThien / x.soPa <= ty + 1e-9);
}

/** "Thời gian thường mất" (P9b, PR-Pb2-a): TRUNG VỊ số ngày → tuần, làm tròn, tối thiểu 1; không có PA nào → null. */
export function tuanTrungVi(soNgay: readonly number[]): number | null {
  if (!soNgay.length) return null;
  const x = [...soNgay].sort((a, b) => a - b);
  const g = x.length >> 1;
  const tv = x.length % 2 ? x[g] : (x[g - 1] + x[g]) / 2;
  return Math.max(1, Math.round(tv / 7));
}

/** Tham số URL của Hiệu quả PA (Hợp đồng a↔b): `tu`/`den` = Thứ Hai tuần đầu / tuần cuối (gồm cả tuần `den`); không trần (P9, 22/10). */
/** Kiểm `tu`/`den`: trả lỗi (chuỗi) hoặc null. `den` vắng = tới hôm nay. */
export function loiKhoangTuan(tu: string, den: string | null): string | null {
  const laThuHai = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).getUTCDay() === 1
    && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
  if (!laThuHai(tu) || (den !== null && !laThuHai(den))) return 'Khoảng tuần phải bắt đầu bằng ngày Thứ Hai (YYYY-MM-DD).';
  if (den !== null && tu > den) return 'Tuần đầu phải trước hoặc bằng tuần cuối.';
  return null;
}

// ------------------------------------------------------------------ hiệu quả PA theo điểm MT sau (39c, `thiet-ke/HOP_DONG_SO_LIEU.md` mục 7)

/** Điểm một kỹ năng ở một lần thi. `lop` lớp của lượt; `lan` 'MT2' · 'Progress' · 'Final'; `v` band hoặc % (0–100); `kv` kỳ vọng của lượt cùng đơn vị. */
export type DiemCap = { luot: number; lop: number | null; lan: string; tuan: string; v: number; kv: number | null };
/** HV có PA · có MT sau (mẫu số) · tăng điểm · đạt kỳ vọng. */
export type SoCap = { hv: number; sau: number; tang: number; dat: number };
export type DongCap = SoCap & { ma: string; nhan: string };
/** % HV tăng điểm; dưới `NGUONG_IT_DU_LIEU` HV có MT sau → null (màn ghi "2 / 3"). */
export const tiLeCap = (x: SoCap): number | null => (x.sau < NGUONG_IT_DU_LIEU ? null : Math.round((x.tang * 100) / x.sau));
/** Phương án tốt nhất: đủ mẫu, % tăng điểm cao nhất; hoà → nhiều HV có MT sau hơn → theo tên. */
export function paTotNhat(ds: readonly DongCap[]): DongCap | null {
  return ds.filter((x) => x.sau >= NGUONG_IT_DU_LIEU)
    .sort((a, b) => b.tang * a.sau - a.tang * b.sau || b.sau - a.sau || a.nhan.localeCompare(b.nhan))[0] ?? null;
}

/** Case chưa chọn nhóm nguyên nhân: khoá dòng riêng. */
export const NHOM_CHUA = 'chua';
/** Nhóm đứng ở dòng kỹ năng: nhiều HV nhất; "Khác" chỉ khi không có nhóm nào khác, "Chưa chọn nhóm" không bao giờ. */
export function nhomDung<T extends { ma: string; hv: number }>(ds: readonly T[]): T | null {
  const that = ds.filter((x) => x.ma !== NHOM_CHUA);
  const ro = that.filter((x) => !laKhac(x.ma));
  return [...(ro.length ? ro : that)].sort((a, b) => b.hv - a.hv)[0] ?? null;
}
/** Thứ tự loại PA: bốn loại mặc định, "Khác", còn lại theo số HV. */
export function xepLoaiPa<T extends { ma: string; nhan: string; hv: number }>(ds: readonly T[]): T[] {
  const thu = (ma: string) => { const i = [...SELF_SERVE_KINDS, 'other_proposal'].indexOf(ma.startsWith('khac:') ? 'other_proposal' : ma); return i < 0 ? 99 : i; };
  return [...ds].sort((a, b) => thu(a.ma) - thu(b.ma) || b.hv - a.hv || a.nhan.localeCompare(b.nhan));
}
/** Màn 9: một kỹ năng. `khongPa` chỉ để so, không vào số của dòng. */
export type DongKnPa = SoCap & { kn: string; nhom: DongCap[]; pa: DongCap[]; khongPa: SoCap | null; totNhat: DongCap | null };
export type KyNangPaKq = { hang: DongKnPa[]; chuaGhi: number; loc: HieuQuaPaKetQua['loc']; scopeEmpty: boolean };

/** Excel "Kỹ năng và phương án": dòng 0 = tên cột; mỗi loại PA một dòng, cả kỹ năng đứng đầu, "Không có PA" cuối. Ô % trống khi dưới 5 HV có điểm sau. */
export function bangXuatKyNangPa(d: KyNangPaKq): (string | number)[][] {
  const dong = (kn: string, ten: string, x: SoCap) => [caseCategoryLabel(kn), ten, x.hv, x.sau, x.tang, tiLeCap(x) ?? '', x.dat];
  return [
    [t('Kỹ năng'), t('Phương án'), 'HV', t('Có MT sau'), t('Tăng điểm'), '%', t('Đạt kỳ vọng')],
    ...d.hang.flatMap((h) => [
      dong(h.kn, t('Mọi phương án'), h), ...h.pa.map((x) => dong(h.kn, dich(x.nhan), x)), ...(h.khongPa ? [dong(h.kn, t('Không có PA'), h.khongPa)] : []),
    ]),
  ];
}

/* 39c việc 6 · tab Phân tích lớp: mọi số ở dòng kỹ năng cộng từ `hv` bằng `gopKnLop`, nên luôn bằng số HV mở ra. */
export type HvKnLop = {
  id: number; ten: string;
  /** Đã rời lớp: chỉ có mặt vì PA làm ở lớp này, không vào `co`. */
  roi: boolean;
  /** HV ở Lưu trữ (kết thúc học hoặc tạm dừng): màn ghi "Lưu trữ" thay "Đã rời lớp". */
  luuTru?: true;
  /** PTA 26/12: người xem không mở được hồ sơ HV (đã sang nơi khác) → tên chữ thường. */
  xemHoSo?: false;
  /** Lần thi mới nhất có điểm kỹ năng này và chấm được đạt / chưa (`danhGiaMon`), trừ lượt KCK. */
  mt: { luot: number; lan: string; v: number; kv: number | null; dat: boolean; /** Lớp thường (N590). */ mocNguong?: string | null } | null;
  lanTruoc: { lan: string; v: number } | null;
  coCase: boolean; nhom: { ma: string; nhan: string } | null;
  /** `an`: điểm sau thi ở lớp khác mà người xem không có quyền xem HV — máy chủ bỏ điểm, số ở dòng vẫn đếm. `chuaChay`: PA mới lên kế hoạch, không được đo. */
  pa: { ma: string; nhan: string; truoc: DiemCap | null; sau: DiemCap | null; dat: boolean | null; an?: true; chuaChay?: true }[];
};
/** Case của kỹ năng ở lớp: đang theo dõi · đã có PA · đã xong (máy đóng không tính là xong) — cùng luật `issueBoard`. */
export type SoCaseKn = { dang: number; coPa: number; xong: number };
export type DongKnLop = {
  kn: string; hv: HvKnLop[]; duoi: number; co: number; nhom: { ma: string; nhan: string; hv: number }[]; pa: DongCap[];
  /** So với lần thi liền trước: số HV tăng / giảm, chênh trung bình (band hoặc điểm %); HV mới có một lần thi không vào. */
  tang: number; giam: number; chenh: number | null; soCase: SoCaseKn;
};
export type KyNangLop = {
  hang: DongKnLop[]; yeuNhat: string | null; nguyenNhan: { kn: string; nhan: string; hv: number } | null; paTot: DongCap | null; chuaGhi: number;
};
export function gopKnLop(kn: string, hv: readonly HvKnLop[], soCase: SoCaseKn): DongKnLop {
  const nhom = new Map<string, { ma: string; nhan: string; hv: number }>();
  const pa = new Map<string, DongCap>();
  for (const h of hv) {
    if (h.coCase) {
      const g = h.nhom ?? { ma: NHOM_CHUA, nhan: 'Chưa chọn nhóm' };
      (nhom.get(g.ma) ?? nhom.set(g.ma, { ...g, hv: 0 }).get(g.ma)!).hv++;
    }
    for (const p of h.pa) {
      const x = pa.get(p.ma) ?? pa.set(p.ma, { ma: p.ma, nhan: p.nhan, hv: 0, sau: 0, tang: 0, dat: 0 }).get(p.ma)!;
      x.hv++;
      if (!p.truoc || !p.sau) continue;
      x.sau++; if (p.sau.v > p.truoc.v) x.tang++; if (p.dat) x.dat++;
    }
  }
  const doi = hv.flatMap((h) => (h.mt && h.lanTruoc ? [h.mt.v - h.lanTruoc.v] : []));
  return {
    kn, hv: [...hv], soCase, co: hv.filter((h) => h.mt).length, duoi: hv.filter((h) => h.mt?.dat === false).length,
    nhom: [...nhom.values()].sort((a, b) => Number(a.ma === NHOM_CHUA) - Number(b.ma === NHOM_CHUA) || b.hv - a.hv || a.nhan.localeCompare(b.nhan)),
    pa: xepLoaiPa([...pa.values()]),
    tang: doi.filter((x) => x > 0).length, giam: doi.filter((x) => x < 0).length, chenh: doi.length ? doi.reduce((a, x) => a + x, 0) / doi.length : null,
  };
}

// ------------------------------------------------------------------ Ý thức (PR-YT4): bỏ "bước tiếp theo · Sắp Thư CC" (v3)
/* "Học viên cần chú ý" = nhóm Quá hạn · Bắt buộc xử lý · Chờ QL duyệt của cửa trạng thái (K1-25); cột Bậc hiện tại + Bậc kế đọc từ
   `EmYThuc`. Luật 8 tuần / Thư CC của v3 đã bỏ. */

/** Chênh lệch "so với lần trước / kỳ trước": nhiều hơn = xấu (đỏ ↑), ít hơn = tốt (xanh ↓), bằng = xám. null → "—". */
export function nhanSoVoiTruoc(d: number | null): { chu: string; tone: 'bad' | 'ok' | 'muted' } {
  if (d === null) return { chu: O_TRONG, tone: 'muted' };
  if (d > 0) return { chu: `↑${d}`, tone: 'bad' };
  if (d < 0) return { chu: `↓${-d}`, tone: 'ok' };
  return { chu: '=', tone: 'muted' };
}

/** S3-1: hàng lớp CÓ vi phạm (kỳ này hoặc còn mở) — hàng chỉ có vi phạm kỳ trước nằm trong bảng cho "± kỳ trước" nhưng không vào "Lớp có vi phạm". */
export const coViPhamLop = (x: { viPham: number; chuaXuLy: number }) => x.viPham > 0 || x.chuaXuLy > 0;

// ------------------------------------------------------------------ kiểu trả về dùng chung máy chủ ↔ web

export type DongTongHop = {
  khoa: string; nhan: string;
  /** Một dòng phụ ≤ 60 ký tự (G-3) — ví dụ khoảng ngày của tuần, hoặc tên chi nhánh khi xem nhiều chi nhánh. */
  phu?: string;
  o: Record<string, number>;
  con?: DongTongHop[];
  /** PR-Pb2-a (lớp thường): dòng có bài Giữa khoá / Cuối khoá không — ô không áp dụng hiện "—". */
  coDot?: CoDot;
  /** PR-OV1a (7.2): chỉ hàng lớn khi xếp theo tuần — tuần chứa hôm nay nghiệp vụ (web mở sẵn tuần TRƯỚC, tuần này còn đang chấm). */
  tuanNay?: boolean;
  /** N218: dòng ngoài phạm vi Phân tích thật của người xem — ô Case hiện số, không bấm được. */
  khongCase?: boolean;
  /** N426: mọi lượt trong dòng là MT1 (hoặc MT0) — không có MT trước để so, nhóm "So với MT trước" hiện "—". */
  chiMt1?: boolean;
};
export type TongHopKetQua = {
  theo: TheoDong; ct: ChuongTrinh; cot: string[];
  hang: DongTongHop[];
  /** Dòng Tổng = HỢP các tập (đếm duy nhất), không phải cộng các dòng — nhất là các cột học viên. */
  tong: Record<string, number>;
  /** V8-PT-2: số em khác nhau của tập lượt dòng Tổng (thẻ "16 HV"). */
  soHv: number;
  tongCoDot?: CoDot;
  scopeEmpty: boolean;
  /** 39c: mỗi kỹ năng / môn — HV dưới kỳ vọng ở ít nhất một lượt trong bảng · HV có điểm. Chỉ số về điểm, không Case, không PA (BPXL đọc được đường này). */
  kyNang: Record<string, { duoi: number; co: number }>;
  tongKhongCase?: boolean;
  tongChiMt1?: boolean;
};

/** Tổng hợp vấn đề HV (PR-UX4): hàng lớn = kỹ năng (hoặc nhóm nguyên nhân chung), hàng con = nhóm nguyên nhân (hoặc kỹ năng · nhóm nguyên nhân). */
export type DongVanDeHv = {
  khoa: string; nhan: string; loai: 'ky-nang' | 'loi' | 'chung' | 'gom';
  soHv: number; soLop: number;
  top3: { classId: number; ma: string; n: number }[];
  /** Hiệu số HV so với lần Test trước của chính từng lớp, cộng qua các lớp; `null` khi không lớp nào đủ 2 đợt. */
  soVoiTruoc: number | null;
  /** "Lỗi phổ biến" (chế độ kỹ năng) hoặc "Kỹ năng nhiều nhất" (chế độ gộp). */
  phu?: string | null;
  goiY?: string;
  con?: DongVanDeHv[];
};

/**
 * Hiệu quả PA — một dòng. PA do GV thêm: hàng lớn = vấn đề (mã lỗi chính), hàng con = loại PA. PA theo quy chế: hàng lớn = SOS 1·2·3 (FT)
 * hoặc Bổ trợ Giữa khoá / sau Cuối khoá (lớp thường), không `nenDung` (PR-Pb2-a, Q8). `tvTuan` = trung vị (Q10); `dongThoi` = số PA chạy cùng PA khác của cùng Case.
 */
export type DongHieuQuaPa = {
  khoa: string; nhan: string; soPa: number; caiThien: number; hocVien: number;
  tvTuan: number | null; dongThoi: number; itDuLieu: boolean; nenDung: boolean;
  con?: DongHieuQuaPa[];
};
export type HieuQuaPaKetQua = {
  /** PA do giáo viên thêm (`preset = 0`) — như bảng cũ, giữ "Nên dùng". */
  gvThem: {
    tomTat: { paCoKetQua: number; caiThien: number; vanDeDuDuLieu: number };
    hang: DongHieuQuaPa[];
    gom: { soVanDe: number; hang: DongHieuQuaPa[] } | null;
  };
  /** PA theo quy chế (`preset = 1`, gồm Bổ trợ) — thứ tự cố định, không so, không xếp hạng. */
  quyChe: { tomTat: { paCoKetQua: number; caiThien: number }; hang: DongHieuQuaPa[] };
  /** V8-PT-2: thẻ "Thời gian thường mất" (tuần) trên cả hai bảng — cùng luật cột `tvTuan`; ít dữ liệu / rỗng → null. */
  thoiGianThuongMat: number | null;
  chuaGhiKetQua: number; caseChuaPhanLoai: number;
  /** PA có kết quả mà chưa rõ em học ở đâu lúc làm PA (F03) — không vào bảng nào. */
  chuaRoNguon: number;
  /** Ngữ cảnh đang lọc: tên GV đọc từ máy chủ (không tin URL); khoảng tuần (`den` null = tới hôm nay). */
  loc: { gv: { id: number; ten: string } | null; tu: string; den: string | null; theoKhoang: boolean };
  scopeEmpty: boolean;
};

/** OV-13f (Q8): tiêu đề sheet "HV cần chú ý" của tệp Ý thức — không cột Mã, Email ngay sau tên làm định danh. */
/** AUDIT-UI B10: báo cáo không cột trạng thái quá hạn (G8). */
export const COT_XUAT_HV_CAN_CHU_Y = ['Học viên', 'Email', 'Lớp', 'Bậc hiện tại', 'Bậc kế', 'Vi phạm', 'Chưa xử lý', 'Lần xử lý gần nhất', 'Ngày'] as const;
/** Ý thức (PR-YT4): "Học viên cần chú ý" + "Lớp nhiều vi phạm". */
export type DongHvCanChuY = {
  studentId: number; ten: string; email: string | null; lop: string | null; viPham: number; chuaXuLy: number;
  /** PT-b (mockup v19): phần Chưa xử lý đã quá hạn — ô đỏ (không thì vàng). */
  quaHan?: number;
  bienPhapGanNhat: string | null; ngay: string | null;
  /** G-058: lần xử lý MỚI HƠN lần đã xong gần nhất, còn đang chờ duyệt / bị từ chối — kèm nhãn trạng thái. */
  lanXuLyMoi: { ten: string; nhan: string } | null;
  /** PR-YT4 (K1-25): nhóm em (Quá hạn · Bắt buộc xử lý · Chờ QL duyệt), bậc hiện tại và bậc kế trên thang. */
  nhom: 'qua_han' | 'bat_buoc' | 'cho_duyet'; bac: string | null; bacKe: string | null;
};
export type DongLopViPham = {
  khoa: string; classId: number | null; nhan: string; viPham: number; chuaXuLy: number; quaHan?: number;
  hvCoViPham: number; siSo: number | null; soVoiTruoc: number | null; gvcn: string | null;
  con?: DongLopViPham[];
};
export type YThucPhanTichKetQua = {
  hvCanChuY: DongHvCanChuY[]; lop: DongLopViPham[];
  gom: { soLop: number; hang: DongLopViPham[] } | null;
  /** V8-PT-2: tổng vi phạm kỳ này − kỳ liền trước (cùng số ngày đã qua), gồm cả lớp chỉ có vi phạm kỳ trước; `null` khi xem Toàn bộ (K10-L08). */
  soVoiTruoc: number | null;
  bienPhapTheoLoai: Record<string, number>; scopeEmpty: boolean;
};

// ------------------------------------------------------------------ xuất Excel (Q13)

/**
 * MẢNG HAI CHIỀU CHO EXCEL — `XLSX.utils.aoa_to_sheet` nhận thẳng kết quả này. Chỉ xuất đúng các
 * cột đang hiện trên bảng (`cotHien` là các nhóm đang bật, Q14); dòng con thụt hai dấu cách; dòng
 * Tổng ở cuối. Không lộ khoá kỹ thuật `kn:` — mọi tiêu đề cột đọc qua `nhan(ct)`, không qua `khoa`.
 */
export function bangXuatTongHop(
  kq: TongHopKetQua, cotHien: ReadonlySet<NhomCot>, moTaBoLoc: string,
): (string | number)[][] {
  const cols = cotTheoDuLieu(cotExcel(kq.ct), kq.tongCoDot).filter((c) => cotHien.has(c.nhom));   // PT-LOP-THUONG: Excel lớp thường giữ đủ cột cũ (`cotExcel`)   // số liệu thô: HV có Case và Case là hai cột riêng (ô web ghép "HV - Case")
  const out: (string | number)[][] = [];
  out.push([`${nhanGocNhin('tong-hop', kq.ct)} · ${moTaBoLoc}`]);
  out.push([]);
  out.push(['', ...cols.map((c) => (c.nhomCon ? NHAN_NHOM_CON[c.nhomCon] : nhomCotLabel(c.nhom, kq.ct)))]);
  out.push([THEO_DONG_COT_DAU[kq.theo], ...cols.map((c) => c.nhan(kq.ct).replace(/(\d) %/g, '$1%'))]);   // tệp Excel giữ nhãn cột cũ
  const dong = (r: DongTongHop, thut: boolean) =>
    [`${thut ? '  ' : ''}${r.nhan}${r.phu ? ` · ${r.phu}` : ''}`, ...cols.map((c) => (oKhongApDung(c, r.coDot, r.chiMt1) ? '—' : r.o[c.khoa] ?? 0))];
  for (const r of kq.hang) {
    out.push(dong(r, false));
    for (const con of r.con ?? []) out.push(dong(con, true));
  }
  out.push([`Tổng ${kq.hang.length} ${THEO_DONG_DANH_TU[kq.theo]}`, ...cols.map((c) => (oKhongApDung(c, kq.tongCoDot, kq.tongChiMt1) ? '—' : kq.tong[c.khoa] ?? 0))]);
  return out;
}

// ------------------------------------------------------------------ Phân tích V2 · báo cáo Chi nhánh (đặc tả 2026-11-12 mục 3, 11, 12)

export type TyLeCn = { dat: number; mau: number };
/** Một hàng bảng Theo lớp / Theo chi nhánh. `khoa` = `lop:<id>` | `cn:<id>` | `tong` — cùng khoá hàng của bảng chi nhánh (panel Học viên). */
export type DongChiNhanhV2 = {
  id: number; khoa: string; ten: string; hv: number;
  datMt: TyLeCn | null; tienBo: TyLeCn | null;
  /** Lớp thường: bài Progress "Đạt hết" + Final "Từ 70%" / bài đủ điểm. */ datTest: TyLeCn | null;
  /** Lớp thường: Final Đạt (≥ 70 %) · 60–69 · 50–59 · < 50 (bài); null = lớp không có Final trong kỳ. */ cuoiKhoa: [number, number, number, number] | null;
  /** FT: Vượt · Đạt · Chưa đạt Target, trừ KCK; null = không em nào thi trong kỳ. */ thi: { vuot: number; dat: number; chuaDat: number } | null;
};
export type ChiNhanhV2Kq = {
  tu: string; den: string; ct: ChuongTrinh; branchId: number | null; tenChiNhanh: string | null; cheDo: 'lop' | 'chi-nhanh';
  hv: { dangHoc: number; vao: number; ketThuc: number };
  datMt: (TyLeCn & { chuaDu: number }) | null; tienBo: TyLeCn | null; tienBoKn: { skill: string; tang: number; giam: number; tong: number }[] | null;
  datTest: TyLeCn | null; cuoiKhoa: [number, number, number, number] | null;
  /** FT: tổng ô Thi thật — Vượt · Đạt · Chưa đạt (trừ KCK) · Em thi (có KQ hoặc Không thi, gồm KCK) · Chưa có KQ (hiện tại). */
  thiThat: { vuot: number; dat: number; chuaDat: number; emThi: number; chuaCoKq: number } | null;
  hang: DongChiNhanhV2[]; tong: DongChiNhanhV2;
};
