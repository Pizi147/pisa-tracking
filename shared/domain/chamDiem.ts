/**
 * LUẬT THUẦN CỦA VIỆC CHẤM ĐIỂM — khu vực Test (spec §3.5).
 *
 * Ở đây chỉ có luật KHÔNG ĐỌC DATABASE: nhãn hàng lớp của Lịch Test, dựng ô của lưới lớp thường, đếm ngược cửa
 * sổ sửa dấu "-", tính tuần kế tiếp, và luật lý do hiệu chỉnh điểm. Máy chủ và giao diện cùng gọi một nơi, nên hai
 * bên không thể nói hai con số khác nhau — và harness kiểm được mà không cần mở trình duyệt.
 */
import { mondayOfDate } from './week.ts';
import { addDaysIso } from './sos.ts';
import { t } from '../i18n/index.ts';
import { chuPhanTram, O_TRONG, fmtBand, ngayNgan } from './display.ts';
import { bandTieuChi } from './tongKetLoTrinh.ts';

/** Lịch Test lọc lớp nào (PR-UX1 Q4): lớp người xem có phân công, hay cả phạm vi được xem. */
export type PhamViLichTest = 'cua-toi' | 'tat-ca';

export type LoaiNhanLop = 'da-cham' | 'chua-toi-han' | 'cho-ban' | 'cho-gv-khac' | 'cho-cham';

/**
 * NHÃN MỘT HÀNG LỚP Ở LỊCH TEST (PR-UX1 Q6, Q7) — một trạng thái, ≤ 3 từ, nói bài còn lại là của ai. Quá hạn KHÔNG
 * nằm ở đây: cột Hạn đã nói (mockup 17 B-5, quá hạn nói một lần). Người không chấm (Quản lý) thấy "Chờ chấm" — với họ
 * "GV khác" sai nghĩa.
 */
export function nhanLopLichTest(i: { conBai: number; conBaiCuaToi: number; chuaToiHan: boolean; coDayLop: boolean })
  : { loai: LoaiNhanLop; chu: string } {
  if (i.conBai === 0) return { loai: 'da-cham', chu: t('Đã chấm') };          // web thêm ✓ nhỏ (G-1)
  if (i.chuaToiHan) return { loai: 'chua-toi-han', chu: t('Chưa đến lịch') };
  if (i.conBaiCuaToi > 0) return { loai: 'cho-ban', chu: t('Chờ bạn chấm') };
  return i.coDayLop ? { loai: 'cho-gv-khac', chu: t('Chờ GV khác') } : { loai: 'cho-cham', chu: t('Chờ chấm') };
}

/** Ba khối của Lịch Test (PR-LT3, T15): Test quá hạn chấm · Test chấm tuần này · Lịch Test tuần này. */
export type KhoiCham = 'qua-han' | 'tuan-nay' | 'lich';

/**
 * T15: khối của MỘT ô chưa chấm — một bài đúng một khối. `tuanThi`, `tuanHomNay` = thứ Hai (ISO); `quaHan` = cờ `overdue` của chính ô
 * (đã qua `quaHanNhapDiem`). Thi tuần trước luôn ở khối 2 (kể cả đã quá hạn từ thứ Năm); cũ hơn mà chưa quá hạn = hạn riêng dời xa → khối 2.
 */
export function khoiCham(i: { tuanThi: string; tuanHomNay: string; quaHan: boolean }): KhoiCham {
  const thi = i.tuanThi.slice(0, 10), nay = i.tuanHomNay.slice(0, 10);
  if (thi >= nay) return 'lich';
  if (thi === addDaysIso(nay, -7)) return 'tuan-nay';
  return i.quaHan ? 'qua-han' : 'tuan-nay';
}

/**
 * CHẤM TEST (39a ý 3): ô chưa chấm nào là việc của người chấm HÔM NAY — quá hạn, thi từ tuần trước trở về (hoặc chưa có tuần), riêng Speaking thêm tuần này.
 * L R W thi tuần này chờ hết tuần. Một luật cho Công việc, trang Test, hàng HV, Tổng quan. `weekStart`, `tuanNay` = thứ Hai (ISO).
 */
export function vaoChamTest(o: { skill: string; weekStart: string | null; overdue: boolean }, tuanNay: string): boolean {
  if (o.overdue || !o.weekStart) return true;
  const thi = o.weekStart.slice(0, 10), nay = tuanNay.slice(0, 10);
  return thi < nay || (thi === nay && o.skill === 'speaking');
}

/** Tổng số câu của một đề: 1 đến 999 (Đợt 81a). */
export const TONG_CAU_MAX = 999;
/** Tổng của lớp khi chưa ai gõ ở "Tổng số câu": số hay gặp nhất trong cột; bằng nhau thì giữ số có trước (bài chấm sớm hơn, `luc`), N598. */
export function tongHayGap(ds: readonly { tong: number | null; luc: string | null }[]): number | null {
  const dem = new Map<number, { n: number; luc: string }>();
  for (const { tong, luc } of ds) {
    if (tong === null) continue;
    const x = dem.get(tong), l = luc ?? '';   // không rõ lúc chấm = dòng cũ: đứng trước
    dem.set(tong, { n: (x?.n ?? 0) + 1, luc: x && x.luc < l ? x.luc : l });
  }
  return [...dem].sort(([, a], [, b]) => b.n - a.n || (a.luc < b.luc ? -1 : a.luc > b.luc ? 1 : 0))[0]?.[0] ?? null;
}

/** T18: Speaking của Mock Test và MT0 (chủ SP 08/11: "MT0 Speaking vẫn là chấm chéo") không có GV mặc định — ai dạy Speaking cùng chi nhánh
 *  cũng chấm được. Progress / Final lớp thường không áp. */
export const laChamCheo = (kind: string | null | undefined, skill: string): boolean => (kind === 'mock' || kind === 'mtp' || kind === 'mt0') && skill === 'speaking';
/**
 * OV-13g / OV-13o; OV-14c (chủ SP 18/10): bài chấm chéo CẦN CHẤM từ **thứ Hai tuần thi** (không chờ hết tuần), chưa chấm thì còn tới khi chấm.
 * Một luật cho Công việc, Tổng quan "Lớp tôi dạy". Hạn chấm không đổi (cờ quá hạn của ô).
 */
export const canChamCheo = (chamCheo: boolean, tuanThi: string | null | undefined, tuanHomNay: string): boolean =>
  chamCheo && !!tuanThi && tuanThi.slice(0, 10) <= tuanHomNay.slice(0, 10);
/** Q3 (chủ sản phẩm 06/10): chữ ở chỗ "người giữ việc" của ô Speaking Mock chưa ai nhập. */
export const CHAM_CHEO = t('GV chấm chéo');

/** Lớp nào tự mở khi vào Lịch Test (Q8): người có phân công — lớp còn bài của mình; Quản lý — lớp còn bài. */
export const lopTuMo = (i: { conBai: number; conBaiCuaToi: number; coPhanCong: boolean }) =>
  (i.coPhanCong ? i.conBaiCuaToi > 0 : i.conBai > 0);

/**
 * MỘT Ô CỦA LƯỚI LỚP THƯỜNG: số câu đúng / tổng số câu (Writing và Speaking chấm theo thang điểm thì là điểm đạt /
 * tổng điểm — cùng hai ô, xem ⓘ của lưới).
 *
 * `vienVang` = tổng của dòng này KHÁC tổng đang đặt ở đầu cột, tức là em làm đề khác. Không có tổng cố định theo
 * chương trình, nên "khác tổng cột" là chỉ báo duy nhất có thật.
 */
export function oLuoiThuong(i: { diem: number | null; tong: number | null; tongCot: number | null }): {
  hien: string; vienVang: boolean; trong: boolean;
} {
  const trong = i.diem === null || i.diem === undefined;
  return {
    trong,
    hien: trong || i.tong === null ? '' : `${i.diem}/${i.tong}`,
    vienVang: i.tong !== null && i.tongCot !== null && i.tong !== i.tongCot,
  };
}

/**
 * PANEL-GON (PTA rà #2072): nhãn Kết quả MỘT dòng của lưới điểm trong panel việc (lớp thường lẫn Mock). "✗" chỉ khi bài ĐÃ ĐỦ điểm (chốt) mà
 * trượt; còn môn chưa có điểm (kể cả ô của người xem) → "Chưa đủ điểm" dù đã có môn trượt — không đọc như em đã trượt môn còn trống.
 */
export function nhanKetQuaLuoi(i: { daCham: number; du: boolean; dat: boolean }): 'chua-co' | 'chua-du' | 'dat' | 'truot' {
  if (i.daCham === 0) return 'chua-co';
  if (!i.du) return 'chua-du';
  return i.dat ? 'dat' : 'truot';
}

/**
 * CÂU KẾT QUẢ CỦA MỘT DÒNG LỚP THƯỜNG, đếm trên đủ số môn phải thi (N599, N601). Thiếu điểm KHÁC chưa đạt (spec §3.5): môn chưa chấm
 * gọi tên ở dòng phụ, không tính là trượt.
 */
export function ketQuaThuong(i: { dat: number; daCham: number; tong: number; thieu: string[]; tyLe?: number | null; khongChiaMon?: boolean }): {
  chinh: string; phu: string | null;
} {
  /* MH7: Pre FOU không chia môn — chỉ % tổng. Làm tròn CHỈ để hiện; đạt/không xét trên tỷ lệ chính xác ở máy chủ. */
  if (i.khongChiaMon && i.tyLe != null) return { chinh: chuPhanTram(i.tyLe * 100), phu: null };
  if (i.daCham === 0) return { chinh: O_TRONG, phu: null };   // N431 A4: chưa có điểm → gạch mờ
  const du = i.daCham >= i.tong;
  return {
    chinh: t('{dat}/{tong} môn đạt', { dat: i.dat, tong: i.tong }),
    phu: du || !i.thieu.length ? null : t('còn {x} chưa chấm', { x: i.thieu.join(', ') }),
  };
}

/**
 * DS02 — đếm ngược nhẹ trong ô đang mang dấu "-" của lớp Fast Track: còn bao nhiêu ngày để đổi sang điểm thật trước
 * khi hết Chủ nhật của tuần thi. CHỈ CHỮ, không tô đỏ (plan.md §20 DS02). Lớp thường không dùng hàm này: ở đó dấu "-"
 * dời môn sang tuần sau ngay, không có cửa sổ sửa.
 */
export function demNguocSuaDau(cuoiTuan: string | null, homNay: string): string | null {
  if (!cuoiTuan) return null;
  const het = cuoiTuan.slice(0, 10);
  const nay = homNay.slice(0, 10);
  if (nay > het) return null;
  /* N292 ② / Q2 (PTA 20/12): hạn = ngày, không "Còn n ngày". */
  return t('Sửa được tới {ngay}', { ngay: ngayNgan(het) });
}

/** Thứ Hai của tuần kế tiếp — dùng khi lớp thường ghi "-" và môn đó tự dời (C08). */
export function tuanKeTiep(weekStart: string): string {
  const monday = mondayOfDate(weekStart);
  return new Date(Date.parse(`${monday}T00:00:00Z`) + 7 * 86400000).toISOString().slice(0, 10);
}

/** Một câu trạng thái chấm cho dòng kỹ năng của Lịch Test. */
export function trangThaiChamLabel(i: { conBai: number; tong: number; quaHan: boolean; chuaToiHan: boolean }): string {
  if (i.conBai === 0) return t('Đã chấm xong');
  if (i.chuaToiHan) return t('Chưa đến lịch');
  return i.quaHan ? t('Quá hạn · còn {conBai} bài', { conBai: i.conBai }) : t('Còn {conBai} bài', { conBai: i.conBai });
}

/**
 * TRẠNG THÁI LƯU THEO TỪNG Ô của lưới chấm (PR-UX1, lỗi thật bản chính 24/09): trước đây một dòng chỉ nhớ lần lưu CUỐI
 * — ô L lưu hỏng (503/BUSY/mạng) rồi ô R lưu được thì dòng hiện "Đã lưu", giáo viên tưởng đủ điểm. Nay mỗi ô giữ trạng
 * thái riêng; dòng chỉ "đã lưu" khi KHÔNG còn ô nào lỗi.
 *
 *   bat-dau     gửi ô lên máy chủ            → dang-luu
 *   thanh-cong  máy chủ nhận                 → da-luu (xoá lỗi cũ của chính ô đó)
 *   loi         lỗi mạng / 5xx               → loi (giữ tới khi chính ô đó lưu được)
 *   bo          máy chủ từ chối có chủ ý (4xx của lệnh "-"), hộp lý do tự báo lỗi → ô về như chưa gửi
 */
export type TrangThaiLuuO = 'dang-luu' | 'da-luu' | 'loi';
export function capNhatLuuO(
  o: Readonly<Record<string, TrangThaiLuuO>>, oKey: string, su: 'bat-dau' | 'thanh-cong' | 'loi' | 'bo',
): Record<string, TrangThaiLuuO> {
  const moi = { ...o };
  if (su === 'bo') delete moi[oKey];
  else moi[oKey] = su === 'bat-dau' ? 'dang-luu' : su === 'thanh-cong' ? 'da-luu' : 'loi';
  return moi;
}
/** Dòng/hàng lớp: có ô lỗi → "n ô chưa lưu" (thắng mọi trạng thái khác); còn ô đang gửi → đang lưu; rồi mới đã lưu. */
export function tomTatLuuDong(cacO: readonly (TrangThaiLuuO | null | undefined)[]): { tt: TrangThaiLuuO | null; soLoi: number } {
  const soLoi = cacO.filter((x) => x === 'loi').length;
  if (soLoi) return { tt: 'loi', soLoi };
  if (cacO.includes('dang-luu')) return { tt: 'dang-luu', soLoi: 0 };
  return { tt: cacO.includes('da-luu') ? 'da-luu' : null, soLoi: 0 };
}
export const chuOChuaLuu = (n: number) => t('{n} ô chưa lưu', { n });

/**
 * CỘT "CÒN LẠI" của hàng lớp ở trang Test (40a-1, N494): ô lưu hỏng thắng tất cả; người có phân công (`phan`) thấy bài của mình trước, hết thì bài của GV khác;
 * Speaking chưa ai nhận và người không chấm (quản lý, `phan` = null) thấy số bài còn lại của lớp.
 */
export function chuConLai(l: { conBai: number; conBaiCuaToi: number; phan: { khac: { chamCheo?: boolean } | null } | null }, chuaLuu = 0): { muc: 'loi' | 'ban' | 'con' | 'khac' | 'xong'; chu: string } {
  if (chuaLuu > 0) return { muc: 'loi', chu: chuOChuaLuu(chuaLuu) };
  if (l.conBai === 0) return { muc: 'xong', chu: t('Đã chấm đủ') };
  if (l.phan && l.conBaiCuaToi > 0) return { muc: 'ban', chu: t('Bạn · {n} bài', { n: l.conBaiCuaToi }) };
  if (l.phan && !l.phan.khac?.chamCheo) return { muc: 'khac', chu: t('GV khác · {n} bài', { n: l.conBai }) };
  return { muc: 'con', chu: t('Còn {n} bài', { n: l.conBai }) };
}

/**
 * BẢNG QUY ĐỔI số câu đúng → band (L / R), index = số câu 0–40 (BAND-QUY-DOI, chủ SP 28/10). Bảng ĐANG DÙNG nằm ở DB (`bang_quy_doi`, mỗi lần
 * sửa một phiên bản; Quản trị sửa ở Quản trị › Bảng quy đổi): máy chủ đọc `bangHienHanh()`, web lấy `/ref/bang-quy-doi`. Cả hai tính band qua
 * `bandTuSoCau` — một hàm, một nguồn.
 */
export type BangQuyDoi = { listening: number[]; reading: number[] };
/** Bảng GỐC của trung tâm (sheet 'Bang quy doi') — phiên bản 0, dùng khi DB chưa có phiên bản nào; seed / phép kiểm dò số câu theo bảng này. */
export const BANG_QUY_DOI_GOC: BangQuyDoi = {
  listening: [
    0, 0, 1, 2.5, 2.5, 3, 3, 3.5, 3.5, 3.5, 4, 4, 4, 4.5, 4.5, 4.5, 5, 5, 5, 5,
    5.5, 5.5, 5.5, 6, 6, 6, 6, 6.5, 6.5, 6.5, 7, 7, 7, 7.5, 7.5, 8, 8, 8.5, 8.5, 9, 9,
  ],
  reading: [
    0, 0, 1, 1.5, 2.5, 2.5, 3, 3, 3.5, 3.5, 4, 4, 4, 4.5, 4.5, 5, 5, 5, 5, 5.5,
    5.5, 5.5, 5.5, 6, 6, 6, 6, 6.5, 6.5, 6.5, 7, 7, 7, 7.5, 7.5, 8, 8, 8.5, 8.5, 9, 9,
  ],
};
const theoKhoang = (ds: [number, number, number][]): (number | null)[] =>
  Array.from({ length: 41 }, (_, n) => ds.find(([tu, den]) => n >= tu && n <= den)?.[2] ?? null);
/**
 * BẢNG THAM CHIẾU IDP (chỉ đọc, KHÔNG phải dữ liệu sửa được) — bảng "trung bình" IDP công bố, mỗi đề lệch nhẹ; `null` = IDP không công bố.
 * Nguồn (tra 28/10/2026): Listening ielts.idp.com/vietnam/results/scores/listening · Academic Reading ielts.idp.com/southafrica/results/scores/reading.
 * Màn Quản trị › Bảng quy đổi hiện cạnh bảng đang dùng (tô ô lệch) + nút "Áp bảng IDP" (ô `null` giữ số đang có).
 */
export const BANG_IDP: { listening: (number | null)[]; reading: (number | null)[] } = {
  listening: theoKhoang([[39, 40, 9], [37, 38, 8.5], [35, 36, 8], [32, 34, 7.5], [30, 31, 7], [26, 29, 6.5], [23, 25, 6], [18, 22, 5.5], [16, 17, 5], [13, 15, 4.5], [11, 12, 4]]),
  reading: theoKhoang([[39, 40, 9], [37, 38, 8.5], [35, 36, 8], [33, 34, 7.5], [30, 32, 7], [27, 29, 6.5], [23, 26, 6], [19, 22, 5.5], [15, 18, 5], [13, 14, 4.5],
    [10, 12, 4], [8, 9, 3.5], [6, 7, 3], [4, 5, 2.5]]),
};
/** Band của `n` câu đúng (L/R) theo `bang`. Ngoài 0–40 hoặc không nguyên → null. */
export function bandTuSoCau(bang: BangQuyDoi, skill: 'listening' | 'reading', n: number): number | null {
  return Number.isInteger(n) && n >= 0 && n <= 40 ? bang[skill][n] : null;
}
/** Một lỗi của bảng quy đổi — `cau` = số câu của ô sai (null = cả cột); `ngan` = lý do ngắn (≤ 7 ký tự) hiện ngay dưới ô (màn Quản trị). */
export type LoiBangQuyDoi = { skill: 'listening' | 'reading'; cau: number | null; loi: string; ngan: string };
/** Bảng hợp lệ: mỗi kỹ năng đủ 41 ô (0–40 câu), band 0–9 bậc 0.5, KHÔNG giảm khi số câu tăng. Rỗng = hợp lệ. Máy chủ + web cùng gọi. */
export function kiemBangQuyDoi(b: unknown): LoiBangQuyDoi[] {
  const loi: LoiBangQuyDoi[] = [];
  for (const skill of ['listening', 'reading'] as const) {
    const ten = skill === 'listening' ? 'Listening' : 'Reading';
    const cot = (b as Partial<BangQuyDoi> | null)?.[skill];
    if (!Array.isArray(cot) || cot.length !== 41) { loi.push({ skill, cau: null, loi: t('{ten}: cần đủ 41 ô (0–40 câu).', { ten }), ngan: t('thiếu ô') }); continue; }
    cot.forEach((v, n) => {
      if (v === null || v === undefined || Number.isNaN(v)) loi.push({ skill, cau: n, loi: t('{ten} {n} câu: chưa có band.', { ten, n }), ngan: t('trống') });
      else if (kiemBand(v) !== null) loi.push({ skill, cau: n, loi: t('{ten} {n} câu: band từ 0 đến 9, bậc 0.5 (đang là {v}).', { ten, n, v }), ngan: t('bậc 0.5') });
      else if (n > 0 && kiemBand(cot[n - 1]) === null && v < cot[n - 1]) {
        const a = fmtBand(v), m = n - 1, truoc = fmtBand(cot[m]);
        loi.push({ skill, cau: n, loi: t('{ten} {n} câu: {a} thấp hơn {m} câu ({b}) — band không giảm khi số câu tăng.', { ten, n, a, m, b: truoc }), ngan: `≥ ${truoc}` });
      }
    });
  }
  return loi;
}
/** Câu lỗi số câu ngoài 0–40 (hộp nhập điểm, chủ SP mockup §3). */
export const LOI_SO_CAU_KHOANG = t('số câu đúng từ 0 đến 40.');

/** T10 (PR-MTa): band nhập tay — số hữu hạn 0..9, bậc 0.5. `null` = hợp lệ. */
export function kiemBand(v: unknown): string | null {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 9 && Number.isInteger(v * 2)
    ? null : t('Band từ 0 đến 9, bậc 0.5 (ví dụ 6.5 hoặc b6).');
}

export type ONhapLR = { raw: number } | { band: number };

/** T10: ô L/R — số nguyên = số câu đúng (như cũ); có dấu chấm hoặc tiền tố "b" = band. '' → null. */
export function docONhapLR(s: string): ONhapLR | { loi: string } | null {
  const t = s.trim();
  if (!t) return null;
  if (/^\d+$/.test(t)) return { raw: Number(t) };
  const m = /^[bB](\d+(?:\.\d+)?)$|^(\d+\.\d+)$/.exec(t);
  const band = m ? Number(m[1] ?? m[2]) : NaN;
  const loi = kiemBand(band);
  return loi ? { loi } : { band };
}

/** Lệnh điểm một ô gửi máy chủ (phần chung của `SavePatch` ở web). */
export type PatchDiem = { rawScore?: number | null; band?: number | null; criteria?: (number | null)[]; noShow?: boolean };
/** Ô chỉ cần biết có dấu "-" đang hiệu lực không. */
type OCoDau = { noShow?: unknown; daChot?: unknown };   // PR-BV: dấu đã chốt (`daChot`) cũng là ô mang dấu

/**
 * Chữ người dùng gõ ở ô SỐ CÂU ĐÚNG (L/R) → lệnh gửi máy chủ. '-' LÀ MỘT LỆNH, KHÔNG PHẢI MỘT SỐ (rule book §17.1): "học
 * viên có lịch mà không làm bài". Ô trống vẫn chỉ là chưa nhập; xoá ô đang có dấu '-' là gỡ dấu, không phải chấm điểm.
 * T10: số có dấu chấm hoặc tiền tố "b" là BAND ("6.5", "6.0", "b6"); số nguyên trơn là số câu ("6" = 6 câu).
 * MỘT hàm cho mọi nơi nhập (bảng cả lớp, hồ sơ Test) — không có luật thứ hai.
 *
 * `null` = chữ không hợp lệ ("--", "abc", "6,5", "b6.3", "10.5"…): KHÔNG gửi gì. Trước đây `Number("--")` ra NaN, lên
 * máy chủ thành `null` — tức là xoá ô mà không ai định xoá.
 */
export const LOI_SO_CAU = t('Số câu đúng là số nguyên, hoặc band 6.5 / b6, hoặc "-" nếu học viên không làm bài.');
export function rawPatchFrom(text: string, cell: OCoDau): PatchDiem | null {
  const t = text.trim();
  if (t === '-') return { noShow: true };
  if (t === '') return cell.noShow || cell.daChot ? { noShow: false } : { rawScore: null };
  const o = docONhapLR(t);
  if (!o || 'loi' in o) return null;
  return 'band' in o ? { band: o.band } : { rawScore: o.raw };
}

/**
 * Bốn ô tiêu chí (+ ô Band tuỳ chọn) → lệnh gửi máy chủ + band xem trước. MỘT DẤU '-' TRONG BỐN Ô LÀ ĐỦ báo chưa có bài
 * cho ĐÚNG BÀI NÀY: không ghi các tiêu chí thành 0, không xoá bài khác. Xoá sạch bốn ô của bài đang có dấu '-' là GỠ dấu;
 * xoá sạch bốn ô của bài có điểm là xoá điểm như cũ.
 *
 * T10 + BAND-THANG (chủ SP 06/11 khuya, thay OV-4c): W1 / W2 / S ở MỌI lượt nhập MỘT trong hai kiểu — đủ 4 tiêu chí (Band tự tính) HOẶC chỉ ô Band.
 * `bandText` có chữ → chỉ nhận khi bốn tiêu chí đều trống (`{ band }`, xem trước = band); band cùng tiêu chí → `LOI_MOT_KIEU` (máy chủ 400 cùng câu,
 * cùng hàm `caHaiKieu`).
 *
 * `patch: null` = có ô không hợp lệ (không phải số, không phải đúng một "-", ví dụ "--"): KHÔNG gửi gì — trước đây ô
 * đó thành NaN rồi thành `null` trên máy chủ, tức là xoá tiêu chí mà không ai định xoá. `loi` = câu nói vì sao.
 */
export const LOI_TIEU_CHI = t('Mỗi tiêu chí là số nguyên 0–9, hoặc "-" nếu học viên không làm bài.');
/** P1 (chủ SP 24/10): tiêu chí W1 / W2 / S chỉ số nguyên 0–9 — band kỹ năng / Overall vẫn x.5. Một hàm cho hộp nhập, Dán Excel, `saveScore`. */
export const LOI_TIEU_CHI_NGUYEN = t('Tiêu chí là số nguyên 0–9 (ví dụ 6 7 6 7).');
export const kiemTieuChi = (v: number | null): string | null =>
  v === null || (Number.isInteger(v) && v >= 0 && v <= 9) ? null : LOI_TIEU_CHI_NGUYEN;
/** BAND-THANG: W1 / W2 / S — hoặc 4 tiêu chí hoặc Band, không cả hai. Web đỏ ô + chữ nhỏ, máy chủ 400, cùng câu. */
export const LOI_MOT_KIEU = t('Chỉ chọn một kiểu: 4 tiêu chí hoặc Band');
/** Có chữ / số ở Band VÀ ở ít nhất một tiêu chí ("-" cũng là chữ). Một hàm cho web (chữ gõ) và máy chủ (số). */
export const caHaiKieu = (tieuChi: readonly unknown[], band: unknown): boolean =>
  band != null && String(band).trim() !== '' && tieuChi.some((v) => v != null && String(v).trim() !== '');   // band-ok: chỉ kiểm có nhập, không in
/** N607 ①: Enter ở ô thứ `i` (-1 = ô Band) khi bốn tiêu chí mới gõ dở → ô trống kế (vòng lại đầu; chỉ còn ô đang đứng thì ở lại). null = đủ bốn, chưa gõ gì, hoặc "-": Enter là nút chính. */
export function oKeTieuChi(vals: readonly string[], i: number): number | null {
  if (vals.some((v) => v.trim() === '-') || vals.every((v) => !v.trim())) return null;
  return vals.map((_, k) => (i + 1 + k) % vals.length).find((j) => !vals[j].trim()) ?? null;
}
export function criteriaPatchFrom(vals: string[], cell: OCoDau, bandText = ''): {
  dash: boolean; preview: number | null; patch: PatchDiem | null; loi: string | null;
} {
  if (caHaiKieu(vals, bandText)) return { dash: vals.some((v) => v.trim() === '-'), preview: null, patch: null, loi: LOI_MOT_KIEU };
  const hong = vals.some((v) => { const t = v.trim(); return t !== '' && t !== '-' && !Number.isFinite(Number(t)); });
  if (hong) return { dash: false, preview: null, patch: null, loi: LOI_TIEU_CHI };
  const dash = vals.some((v) => v.trim() === '-');
  const allEmpty = vals.every((v) => v.trim() === '');
  const bt = bandText.trim();
  if (bt) {
    const m = /^[bB]?(\d+(?:\.\d+)?)$/.exec(bt);
    const band = m ? Number(m[1]) : NaN;
    const loi = kiemBand(band);
    return loi ? { dash: false, preview: null, patch: null, loi } : { dash: false, preview: band, patch: { band }, loi: null };
  }
  const nums = vals.map((v) => (v.trim() === '' || v.trim() === '-' ? null : Number(v)));
  const filled = nums.filter((v) => v !== null) as number[];
  const preview = !dash && filled.length === 4 ? bandTieuChi(filled) : null;   // N169: làm tròn xuống, cùng hàm máy chủ
  /* P1: ô cũ có tiêu chí lẻ vẫn xem trước được; chỉ không thành lệnh (web chỉ gửi khi người dùng sửa ô). */
  if (filled.some((v) => kiemTieuChi(v))) return { dash, preview, patch: null, loi: LOI_TIEU_CHI_NGUYEN };
  const patch: PatchDiem = dash ? { noShow: true }
    : allEmpty && (cell.noShow || cell.daChot) ? { noShow: false }
    : { criteria: nums };
  return { dash, preview, patch, loi: null };
}
