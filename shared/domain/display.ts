/**
 * LUẬT HIỂN THỊ DÙNG CHUNG — bốn lỗi lặp ở nhiều màn được đóng ở ĐÂY, không ở từng màn.
 *
 *   hạn không nói rõ là hạn gì            → `deadlineView`        (F11, rule book §9.2)
 *   badge "đạt" khi chưa đủ điểm          → `attemptProgressView` (MT-P01, MT-P02)
 *   phần trăm không có mẫu số             → `rateView`            (rule book §11)
 *   ngày nghiệp vụ lẫn ngày ghi nhận      → `businessDateText`    (MT-P10)
 *
 * TẠI SAO LÀ HÀM THUẦN Ở `shared/`: component React (`web/src/ui/Han.tsx`, `KetQuaDot.tsx`,
 * `TyLe.tsx`) chỉ là lớp vẽ mỏng phía trên các hàm này. Luật nằm ở một chỗ duy nhất, kiểm
 * được bằng bộ kiểm thử của máy chủ (không cần trình duyệt), và giao diện không có luật riêng
 * để sai khác đi. Ba component gọi cùng một hàm thì không thể có hai màn hai câu.
 *
 * Đặc tả: `thiet-ke/HE_GIAO_DIEN.md` §4–§7.
 */
import { MONTH_CODE, dauKyKqPa, hanGhiBu, kyDai, mondayOfDate, owningMonthOf, soNgayKyCuaHan, tuanKetQuaCuaHan, weekNumberInMonthOf, type PaKy } from './week.ts';
import { t } from '../i18n/index.ts';

/** N589: ô chưa có số — "–" mờ ở mọi màn (N314). Ô nhập điểm để trống, dấu "-" ghi vắng là chuyện khác (N410). Tệp Excel giữ "—". */
export const O_TRONG = '–';
/** N589: `67 %` — tròn, có khoảng cách không ngắt dòng. `v` là 0–100; không có số → `O_TRONG`. */
export const chuPhanTram = (v: number | null | undefined): string => (v == null || !Number.isFinite(v) ? O_TRONG : `${Math.round(v)}\u00a0%`);
/** N589: tỉ số viết liền — `4/7`. */
export const tiSo = (a: number, b: number): string => `${a}/${b}`;
/** N590: mức của phần trăm / tỉ số → màu chữ (`TyLe`, `SoTiLe`). CHỈ đặt ở chỗ có mốc sẵn; `null` = để màu thường. Điểm HV lớp thường: `mucDiemThuong`. */
export type MucSo = 'ok' | 'soon' | 'late';
/** N590: tiến độ việc (Báo cáo PH đã viết, HV đã chốt cuối khoá, HV đã xác nhận bàn giao) — đủ = xanh, qua hạn chưa đủ = đỏ, còn hạn = thường. */
export const mucTienDo = (xong: number, tong: number, quaHan: boolean): MucSo | null => (tong <= 0 ? null : xong >= tong ? 'ok' : quaHan ? 'late' : null);

const DAY_MS = 86_400_000;
const dayNumber = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / DAY_MS;

/** Số ngày từ `from` đến `to` (dương nếu `to` muộn hơn). */
export function daysBetween(from: string, to: string): number {
  return Math.round(dayNumber(to) - dayNumber(from));
}

/** Ngày theo lịch có thật không — `Date.parse` tự lăn 31/02 thành 03/03 nên không dùng được một mình. */
function ngayCoThat(y: number, m: number, d: number): boolean {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/**
 * NGÀY THẬT CỦA MỘT CHUỖI, THEO GIỜ VIỆT NAM (G-6, nợ sau rà PR-O #58) — `YYYY-MM-DD` hoặc `null`.
 *
 *   ngày trần            giữ nguyên (sau khi kiểm ngày có thật)
 *   có giờ, có múi giờ    đổi về +7 rồi lấy ngày
 *   có giờ, không múi giờ coi là UTC — `nowIso()` và `datetime('now')` của SQLite đều ghi UTC
 *
 * 31/02, 29/02 năm thường, tháng 13, giờ 25 → `null`. Mọi hàm hiện ngày đi qua đây, nên 20:00 UTC ngày 22 hiện là 23/09.
 */
export function ngayTheoGioVN(s: string | null | undefined): string | null {
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/.exec(s.trim());
  if (!m) return null;
  const [, y, mo, d, hh, mi, ss, tz] = m;
  if (!ngayCoThat(Number(y), Number(mo), Number(d))) return null;
  if (hh === undefined) return `${y}-${mo}-${d}`;
  const muiGio = !tz || tz === 'Z' ? 'Z' : tz.includes(':') ? tz : `${tz.slice(0, 3)}:${tz.slice(3)}`;
  const t = Date.parse(`${y}-${mo}-${d}T${hh}:${mi}:${ss ?? '00'}${muiGio}`);
  if (Number.isNaN(t)) return null;
  return new Date(t + 7 * 3_600_000).toISOString().slice(0, 10);
}

/**
 * LPB-0 (N73 ③, chủ SP 26/11): hạn "Chủ nhật gần nhất" của việc liên phòng ban (Trao đổi với PH · Chuyển lớp, Nhận thông tin · Chuyển lớp / Đổi GV; N430: Xếp lịch họp) —
 * sinh T2–T5 → Chủ nhật tuần đó; cách Chủ nhật ≤ 2 ngày thì 3 ngày: T6 → T2, T7 → T3, CN → T4 tuần sau. Ngày giờ VN.
 * N479: `toiThieu` = 4 (gặp HV, Thêm PA, Trao đổi với PH) → T5 → T2, T6 → T3, T7 → T4, CN → T5.
 */
export const hanChuNhat = (sinh: string, toiThieu = 3): string => {
  const d = ngayTheoGioVN(sinh) ?? sinh.slice(0, 10);
  return congNgay(d, Math.max((7 - new Date(`${d}T00:00:00Z`).getUTCDay()) % 7, toiThieu));   // getUTCDay: 0 = Chủ nhật
};
/** N479: Chủ nhật của tuần KẾ tuần có ngày `sinh` (Kết quả họp SOS). */
export const hanChuNhatSau = (sinh: string): string => { const d = ngayTheoGioVN(sinh) ?? sinh.slice(0, 10); return congNgay(mondayOfDate(d), 13); };

/** R1-L6: 00:00 giờ VN của ngày `ngay` (YYYY-MM-DD) dạng ISO UTC — so `created_at` / `tao_luc` (`nowIso`) với ngày VN mà vẫn đi chỉ mục: `col >= dauNgayVnUtc(tu)`. */
export const dauNgayVnUtc = (ngay: string): string => new Date(Date.parse(`${ngay.slice(0, 10)}T00:00:00+07:00`)).toISOString();

const validIso = (s: string | null | undefined): s is string => ngayTheoGioVN(s) !== null;

/**
 * NGÀY HIỆN TRÊN WEB — N268 ⑤ (chủ SP 17/12 "Đổi hết dd/mm/yy", thay luật 22/11): LUÔN `dd/mm/yy` ("21/11/26"). Đi qua giờ Việt Nam.
 * `_today` giữ cho chỗ gọi cũ — không còn dùng.
 */
export function shortDate(iso: string | null | undefined, _today?: string | null): string {
  return ngayNgan(iso);
}

/** Ngày ghi vào TỆP xuất (Excel): `dd/mm/yyyy` — không phải chữ trên web. */
export function ngayTep(iso: string | null | undefined): string {
  const s = ngayTheoGioVN(iso);
  return s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—';
}

/** `dd/mm/yy` ("21/11/26") — một dạng cho cả web (N268 ⑤). */
export function ngayNgan(iso: string | null | undefined): string {
  const s = ngayTheoGioVN(iso);
  return s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(2, 4)}` : O_TRONG;
}

/** PR-14 (K4-11…): `HH:mm` giờ Việt Nam (UTC+7) từ ISO UTC; không có giờ / sai → `''`. */
export function gioVnHm(iso: string | null | undefined): string {
  if (!iso || !/[T ]\d{2}:\d{2}/.test(iso)) return '';
  const t = Date.parse(/(Z|[+-]\d{2}:?\d{2})$/.test(iso) ? iso : `${iso.replace(' ', 'T')}Z`);
  return Number.isNaN(t) ? '' : new Date(t + 7 * 3_600_000).toISOString().slice(11, 16);
}

/** PR-14: MỘT hàm ngày + giờ cho cả web — `dd/mm/yy HH:mm` giờ Việt Nam ("15/12/26 01:30"); chỉ ngày (không giờ) thì `dd/mm/yy`. */
export function fmtDateGioVn(iso: string | null | undefined): string {
  const ngay = ngayNgan(iso);
  if (ngay === O_TRONG) return ngay;
  const gio = gioVnHm(iso);
  return gio ? `${ngay} ${gio}` : ngay;
}

/** NEN-V5 (P7, chủ SP 22/10): MỘT nhãn hạn cho cả web — ngày / tháng thật "hạn 28/10" (khác năm thì kèm năm); không thứ, không "tuần này / tuần sau". */
export function nhanHan(han: string | null | undefined, today: string): string {
  return t('hạn {ngan}', { ngan: shortDate(han, today) });
}

// ====================================================================== <TyLe>

/**
 * Cỡ mẫu dưới ngưỡng này thì bật cờ `smallSample` — giao diện không ghi chữ "mẫu nhỏ" (chủ SP 22/10; rule book §11: mẫu nhỏ không được gọi là
 * "tốt nhất"). Một hằng số có tên — muốn đổi ngưỡng thì đổi đúng một dòng.
 */
export const SMALL_SAMPLE_BELOW = 5;

export type RateView =
  /** N = 0 — không có gì để chia. KHÔNG được vẽ thành 0%. */
  | { kind: 'no-data' }
  | { kind: 'value'; n: number; N: number; percent: number; smallSample: boolean }
  /** n > N, số âm, không nguyên, NaN — dữ liệu sai, phải lộ ra chứ không vẽ một con số nghe hợp lý. */
  | { kind: 'invalid' };

/**
 * PHẦN TRĂM KHÔNG BAO GIỜ ĐỨNG MỘT MÌNH: `n/N` trước, `%` trong ngoặc sau.
 *
 * Hàm này CỐ Ý không có tham số "xếp hạng" hay "tốt nhất": một tỷ lệ chỉ là một tỷ lệ, và xếp
 * hạng giáo viên hay đơn vị bằng nó (nhất là với mẫu nhỏ) là điều rule book §11 cấm.
 */
export function rateView(n: number, N: number): RateView {
  if (!Number.isInteger(n) || !Number.isInteger(N) || n < 0 || N < 0 || n > N) return { kind: 'invalid' };
  if (N === 0) return { kind: 'no-data' };
  return { kind: 'value', n, N, percent: Math.round((n / N) * 100), smallSample: N < SMALL_SAMPLE_BELOW };
}

export function rateText(n: number, N: number, label?: string): string {
  const v = rateView(n, N);
  if (v.kind === 'no-data') return t('Chưa có dữ liệu');
  if (v.kind === 'invalid') return t('Số liệu không hợp lệ');
  return `${tiSo(v.n, v.N)}${label ? ` ${label}` : ''} (${chuPhanTram(v.percent)})`;
}

// ====================================================================== <KetQuaDot>

/** Tone chỉ có bốn — trùng bốn màu điểm ở `ui.tsx`: đỏ dưới kỳ vọng, xanh dương bằng, xanh lá vượt, xám thiếu dữ liệu. */
export type ProgressTone = 'muted' | 'danger' | 'info' | 'ok';

export type ProgressOverall =
  /** Chưa đủ điểm các kỹ năng bắt buộc — Overall là chữ "Chưa đủ điểm", cấm badge đạt. */
  | 'incomplete'
  | 'passed'
  | 'not-passed'
  /** Đủ điểm nhưng lộ trình chưa có kỳ vọng để so — không bịa ra đạt hay chưa đạt. */
  | 'no-expectation'
  /** Số liệu đầu vào vô lý (kể cả đếm nhầm W1/W2 thành hai kỹ năng) — lộ ra thay vì vẽ. */
  | 'invalid';

/** Đơn vị đếm là BỐN kỹ năng L/R/W/S. W1/W2 là hai bài nhập của Writing, không phải hai kỹ năng. */
export const ATTEMPT_SKILL_UNITS = 4;

export type AttemptProgressInput = {
  /** Số KỸ NĂNG (L/R/W/S) đã có điểm. */
  scored: number;
  /** Số KỸ NĂNG bắt buộc của đợt. */
  required: number;
  /** Overall đạt kỳ vọng; null khi chưa đủ điểm hoặc chưa có kỳ vọng. */
  passed: boolean | null;
  /** Số kỹ năng dưới kỳ vọng ở các môn đã chấm; null khi chưa tính được. */
  sos: number | null;
  /** OV-1c: lượt đã chốt (máy chủ `AttemptResult.chot`) — thiếu điểm mà đã chốt (kỹ năng dời / huỷ / Không dự thi) thì SOS không còn "tạm thời". Thiếu = `scored >= required`. */
  chot?: boolean;
  /**
   * CHẾ ĐỘ CHỮ (PR-Qb, Q17) — `ielts` (mặc định, mọi nơi gọi cũ không đổi) nói "kỹ năng"/"kỳ
   * vọng"/"Overall" như FT; `ratio` nói "môn"/"đạt" như lớp thường, KHÔNG có khái niệm Overall
   * hay "kỳ vọng" — lớp thường chỉ có ĐẠT hay CHƯA ĐẠT từng môn.
   */
  cheDo?: 'ielts' | 'ratio';
  /**
   * CHỈ `cheDo: 'ratio'` — số môn chưa đạt THẬT, đủ điểm cả 4 môn. `sos` (`sosLevel`) bị chặn
   * trần ở 3 nên KHÔNG dùng được để dựng "Đạt {k}/{n} môn" khi trượt cả 4 — thiếu trường này thì
   * tạm lấy `sos` (sai khi trượt ≥ 3 môn); luôn truyền khi biết được.
   */
  soMonChuaDat?: number | null;
};

export type AttemptProgressView = {
  /** MỘT câu duy nhất cho tiến độ một đợt Test — đầu hồ sơ, bảng lớp, bảng tuần, hành trình đều dùng chính câu này. */
  text: string;
  tone: ProgressTone;
  overall: ProgressOverall;
  /** Chữ hiện ở ô Overall khi chưa đạt được kết luận — không phải ô trống, không phải 0.0. */
  overallText: string;
  /** CHỈ true khi đủ điểm VÀ Overall đạt kỳ vọng. Chưa đủ điểm thì luôn false, bất kể `passed`. */
  passBadge: boolean;
  /** SOS mới chấm một phần (chưa đủ điểm): số còn đổi được — vẽ viền nét đứt + `title`, không ký hiệu cảnh báo (PR-UX3 Q13, B-7). */
  tamThoi?: boolean;
  /** Câu giải thích cho tooltip khi `tamThoi`: "Tạm thời: 1/3 môn có điểm". */
  title?: string;
};

/**
 * MỘT CÂU DUY NHẤT cho tiến độ một đợt Test.
 *
 * Hai luật cứng (HE_GIAO_DIEN §5):
 *   (a) scored < required → Overall là "Chưa đủ điểm" và TUYỆT ĐỐI không có badge đạt, dù
 *       `passed` được truyền vào là true. Đây là lỗi MT-P01: Overall trống mà badge vẫn "Đạt".
 *   (b) đơn vị đếm là bốn kỹ năng. required > 4 hoặc scored > required nghĩa là ai đó đang
 *       đếm bài nhập (W1/W2) thay vì kỹ năng — báo lỗi, không vẽ "1/5 kỹ năng" (MT-P02).
 */
export function attemptProgressView(i: AttemptProgressInput): AttemptProgressView {
  const { scored, required, passed, sos, cheDo = 'ielts', soMonChuaDat, chot = scored >= required } = i;
  const ratio = cheDo === 'ratio';
  const donVi = ratio ? t('môn') : t('kỹ năng');
  const bad = (why: string): AttemptProgressView => ({
    text: t('Số liệu tiến độ không hợp lệ ({why})', { why }), tone: 'muted', overall: 'invalid',
    overallText: t('Chưa đủ điểm'), passBadge: false,
  });
  if (!Number.isInteger(scored) || !Number.isInteger(required) || scored < 0 || required <= 0) {
    return bad(t('đợt không có {donVi} bắt buộc nào', { donVi }));
  }
  if (!ratio && required > ATTEMPT_SKILL_UNITS) return bad(t('đơn vị đếm là bốn kỹ năng L/R/W/S, W1/W2 là hai bài nhập'));
  if (scored > required) return bad(t('số {donVi} có điểm vượt số yêu cầu', { donVi }));

  const incomplete = (text: string, tone: ProgressTone): AttemptProgressView => ({
    text, tone, overall: 'incomplete', overallText: t('Chưa đủ điểm'), passBadge: false,
  });

  if (scored === 0) return incomplete(t('Chưa có điểm · 0/{required} {donVi}', { required, donVi }), 'muted');

  if (scored < required) {
    if (sos !== null && sos > 0 && chot && !ratio) return incomplete(`SOS ${sos} · ${scored}/${required} ${donVi}`, 'danger');
    if (sos !== null && sos > 0) {
      /* Số tạm KHÔNG được nói như số cuối: mới chấm một phần, mức SOS còn có thể đổi khi đủ điểm. PR-N1 A2: chữ "tạm thời"
         nằm NGAY trong câu (không chỉ tooltip) + màu của mức SOS với viền nét đứt ở `KetQuaDot`. */
      const tam = { tamThoi: true, title: t('Tạm thời: {scored}/{required} {donVi} có điểm', { scored, required, donVi }) };
      if (ratio) return { ...incomplete(t('{dat}/{required} {donVi} đạt · tạm thời', { dat: scored - sos, required, donVi }), 'danger'), ...tam };
      return { ...incomplete(t('SOS {sos} tạm thời · {scored}/{required} {donVi}', { sos, scored, required, donVi }), 'danger'), ...tam };
    }
    if (sos === 0) {
      return incomplete(ratio
        ? t('{scored}/{required} {donVi} đạt · còn {con} {donVi}', { scored, required, con: required - scored, donVi })
        : t('Các {donVi} đã chấm đều đạt · còn thiếu {con}', { donVi, con: required - scored }), 'muted');
    }
    return incomplete(ratio
      ? t('{scored}/{required} {donVi} đạt · còn {con} {donVi}', { scored, required, con: required - scored, donVi })
      : t('{scored}/{required} {donVi} có điểm', { scored, required, donVi }), 'muted');
  }

  /* Đủ điểm. */
  if (sos !== null && sos > 0) {
    const soChuaDatThat = ratio ? (soMonChuaDat ?? sos) : sos;
    return {
      /* PR-N1 A4: "x/y môn đạt" — không nhãn đỏ nào mở đầu bằng "Đạt" ("0/4 môn đạt · SOS 3"). */
      /* PR-LT2a (T58): lớp thường không có chữ SOS — chỉ `x/y môn đạt`. */
      text: ratio ? t('{dat}/{required} {donVi} đạt', { dat: required - soChuaDatThat, required, donVi }) : t('Đã đủ điểm · SOS {sos}', { sos }),
      tone: 'danger', overall: 'not-passed', overallText: ratio ? t('Chưa đạt') : t('Dưới kỳ vọng'), passBadge: false,
    };
  }
  if (passed === true) {
    return {
      text: ratio ? t('{dat}/{required} {donVi} đạt', { dat: required, required, donVi }) : t('Đã đủ điểm · Đạt kỳ vọng'),
      tone: 'info', overall: 'passed', overallText: ratio ? t('Đạt') : t('Đạt kỳ vọng'), passBadge: true,
    };
  }
  if (passed === false) {
    return {
      text: ratio ? t('Chưa đạt {required}/{required} {donVi}', { required, donVi }) : t('Đã đủ điểm · Overall dưới kỳ vọng'),
      tone: 'danger', overall: 'not-passed', overallText: ratio ? t('Chưa đạt') : t('Dưới kỳ vọng'), passBadge: false,
    };
  }
  return {
    text: ratio ? t('{required}/{required} {donVi} đã chấm', { required, donVi }) : t('Đã đủ điểm · chưa có kỳ vọng để so'),
    tone: 'muted', overall: 'no-expectation',
    overallText: t('Chưa có kỳ vọng'), passBadge: false,
  };
}

// ====================================================================== <Han>

/**
 * MƯỜI MỘT LOẠI HẠN, mỗi loại một đồng hồ riêng + một thứ KHÔNG PHẢI HẠN (`du-kien-ket-thuc`).
 *
 * Rule book §9.2: hạn thực hiện PA, cập nhật PA, nhập điểm và duyệt lịch không dùng chung một
 * trường — nên cũng không được dùng chung một cách hiển thị. `du-kien-ket-thuc` là ngày DỰ
 * KIẾN, không ai "trễ" nó: nhầm nó thành hạn là lỗi F11.
 */
export const DEADLINE_KINDS = [
  /* PR-YT4 (K5-24): bỏ `thuc-hien-y-thuc`, `hoan-thanh-y-thuc` (mô hình Case Ý thức cũ) — Ý thức dùng `xu-ly-vi-pham`. */
  'xac-minh-sos', 'lap-pa', 'cap-nhat-pa', 'nhap-diem',
  'du-kien-ket-thuc', 'viec-van-hanh',
  /* PR-NEN Q16 (K1-56 + T66): bốn loại hạn mới — chưa chỗ nào gắn, PR sau gắn khi có hạn thật. */
  'duyet', 'xu-ly-vi-pham', 'mini-test',   // PR-CT2: bỏ 'ke-hoach-bo-tro' (không còn nộp kế hoạch)
  /* PR-MT0 → PR-LCb: việc Quản lý "Chốt lộ trình" (mã giữ tên cũ) — hạn là Chủ nhật trước tuần Cuối khoá. */
  'chot-len-ft',
  /* OV-12h: meeting CX / GĐCN (Phối hợp SOS) xác nhận trong 5 ngày từ lúc tạo việc. */
  'phoi-hop',
  /* OV-13q: một "Hạn sau thi" (ngày thi + 7, gia hạn được) cho Cập nhật kết quả thi thật và Chọn bước tiếp. */
  'sau-thi',
] as const;
export type DeadlineKind = (typeof DEADLINE_KINDS)[number];

/**
 * Việc + tiền tố hạn của từng loại — MỘT nơi duy nhất, khớp bảng ở HE_GIAO_DIEN §4.
 * PR-UX0 (B-2/B-3): "việc" là tiêu đề dòng ở chỗ hiện hạn, còn `<Han>` chỉ nói mốc ("hạn 29/09").
 * PR-N1 (R-PA1/R-PA3): hạn ghi kết quả tuần là HẾT THỨ HAI tuần kế tiếp; việc có hạn nói rõ tuần ("Ghi kết quả tuần W4 SEP").
 */
/** D-046: một chữ cho việc lập PA; nơi so khớp (việc học viên, ngăn Case) dùng hằng này, không so chuỗi hiển thị. */
export const CHU_THEM_PA = 'Thêm PA';

/** PR-EN-c: `tien` là chữ tiền tố đã dịch ("hạn" → "due"). */
const DEADLINE_VIEC: Record<DeadlineKind, { viec: string; tien: string }> = {
  /* PR-NEN Q16: giữ khoá `xac-minh-sos`, chữ đổi theo thuật ngữ chốt (như N1 Q4). */
  'xac-minh-sos': { viec: t('Xác nhận'), tien: t('hạn') },   // OV-12c: Xác nhận Case (Progress) · Xác nhận PA · Mô tả Case (MT)
  'lap-pa': { viec: t('Thêm PA'), tien: t('hạn') },
  'cap-nhat-pa': { viec: t('Kết quả PA'), tien: t('hạn') },   // OV-15a: hạn chỉ ghi ngày (trước: "hạn hết T3")
  'nhap-diem': { viec: t('Nhập điểm'), tien: t('hạn') },
  'du-kien-ket-thuc': { viec: t('Dự kiến kết thúc'), tien: t('dự kiến kết thúc') },
  /* PR-Ra Q9: quá hạn tính theo hạn HIỆN TẠI — hạn gốc/lý do dời hiện ở dòng phụ riêng (`dongHanDaDoi`), không qua `originalDue` ở đây. */
  'viec-van-hanh': { viec: t('Việc'), tien: t('hạn') },
  duyet: { viec: t('Duyệt'), tien: t('hạn') },
  'xu-ly-vi-pham': { viec: t('Xử lý vi phạm'), tien: t('hạn') },
  'mini-test': { viec: 'Mini Test', tien: t('hạn') },
  'phoi-hop': { viec: t('Xác nhận meeting CX'), tien: t('hạn') },
  'chot-len-ft': { viec: t('Chốt lộ trình'), tien: t('hạn') },   // OV-15a: hạn chỉ ghi ngày (trước: "hạn hết CN")
  'sau-thi': { viec: t('Hạn sau thi'), tien: t('hạn') },
};

/** "quá hạn 15 ngày" · gọn: "15 ngày" · không biết số ngày: "quá hạn". */
export function nhanQuaHan(n: number | null, gon = false): string {
  if (n === null) return t('quá hạn');
  return gon ? t('{n} ngày', { n }) : t('quá hạn {n} ngày', { n });
}

/** `neutral` = không phải hạn hoặc chưa đến hạn; `overdue` = quá hạn thật; `waiting` = hạn đang chạy. */
export type DeadlineTone = 'neutral' | 'waiting' | 'overdue';

export type DeadlineInput = {
  kind: DeadlineKind;
  /** Hạn đang hiệu lực (có thể đã dời có quyền). */
  due: string | null;
  /** Hạn GỐC, nếu `due` là hạn đã dời. Quá hạn luôn đếm từ đây (rule book §9.1: không ghi đè hạn gốc). */
  originalDue?: string | null;
  /** Hẹn xử lý mới — hiện CẠNH hạn, không thay hạn. */
  reschedule?: string | null;
  /** Ngày nghiệp vụ hiện tại (KHÔNG phải đồng hồ trình duyệt). */
  today: string;
  /** N469: kỳ của PA (máy chủ gửi) khi `kind` = 'cap-nhat-pa' — thiếu thì chữ kỳ là hai tuần trước hạn. */
  ky?: PaKy | null;
};

export type DeadlineView = {
  /** Câu đầy đủ cho tooltip: "Ghi kết quả W3–W4 SEP · hạn 29/09 · quá hạn 2 ngày". */
  text: string;
  tone: DeadlineTone;
  /** Số ngày quá hạn tính từ hạn gốc; null khi không quá hạn hoặc không áp dụng (dự kiến). */
  daysOverdue: number | null;
  /** Ghi chú phụ cho tooltip — ví dụ hạn gốc khi hạn đã dời. */
  title: string | null;
  /** Việc: "Ghi kết quả tuần W4 SEP" (có hạn) · "Ghi kết quả PA" (chưa có hạn). */
  viec: string;
  /** Mốc: "hạn 29/09" · "hạn 09/09" · "dự kiến kết thúc 14/09" · "chưa có hạn". */
  han: string;
  /** Đúng ngày hạn, chưa quá (không bao giờ true với `du-kien-ket-thuc`). */
  homNay: boolean;
  /** OV-12e (chủ SP 14/10 tối): còn ≤ `HAN_GAN_NGAY` ngày, chưa quá (gồm hôm nay) — chip hạn vàng; MỘT ngưỡng cho mọi nơi. */
  ganHan: boolean;
  /** "quá hạn 15 ngày" — nối ngay sau mốc, không nền, không khung. */
  quaHan: string | null;
  /** "hẹn xử lý 30/09". */
  hen: string | null;
};

const congNgay = (iso: string, n: number) => {
  const x = new Date(`${iso.slice(0, 10)}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10);
};
/** "W4 SEP" — cùng luật `tuanLich` (hienThiNgay.ts), chép lại để display.ts không import vòng; khác năm thì thêm năm. */
function maTuan(iso: string, homNay: string): string {
  const t2 = mondayOfDate(iso);
  const { year, month } = owningMonthOf(t2);
  const ma = `W${weekNumberInMonthOf(t2)} ${MONTH_CODE[month - 1]}`;
  return owningMonthOf(mondayOfDate(homNay)).year === year ? ma : `${ma} ${year}`;
}
/** "W3–W4 SEP" · qua tháng "W5 SEP – W1 OCT": tuần `dau` tới tuần `cuoi` (Thứ Hai). */
function khoangTuan(dau: string, cuoi: string, homNay: string): string {
  const a = maTuan(dau, homNay); const b = maTuan(cuoi, homNay);
  const cungThang = a.slice(a.indexOf(' ')) === b.slice(b.indexOf(' '));
  return cungThang ? `${a.split(' ')[0]}–${b}` : `${a} – ${b}`;
}
/**
 * OV-12a: KỲ mà hạn ghi kết quả `han` đòi — "W3–W4 SEP"; PA 4 tuần (N469) "W1–W4 JAN". MỘT hàm cho form Ghi kết quả, Cần xử lý, thanh việc, nhật ký PA.
 * `pa` thiếu, hoặc PA kỳ 1–2 tuần → hai tuần trước tuần hạn như cũ.
 */
export function kyGhiKetQua(han: string, homNay: string, pa?: PaKy | null): string {
  return khoangTuan(dauKyKqPa(han, pa), congNgay(mondayOfDate(han), -7), homNay);
}
/**
 * Tiêu đề khối kết quả ở form Ghi kết quả (K3-17 → OV-12a): kỳ của hạn đang ghi; trễ qua nhiều kỳ thì khoảng + "(ghi bù n kỳ)" — n = số kỳ lần ghi này
 * khép (cùng luật `hanKe`: hạn kỳ đầu tiên > ngày ghi). Ghi thêm khi kỳ đang đòi chưa bắt đầu (trước hạn − 15 ngày) → kỳ vừa xong, hạn không đổi.
 */
export function nhanTuanGhiKetQua(actionDue: string | null, homNay: string, pa?: PaKy | null): { tieuDe: string; soKy: number } {
  if (!validIso(actionDue)) return { tieuDe: t('Kết quả PA'), soKy: 1 };
  if (pa && kyDai(pa.batDau, pa.soBuoi, pa.ky4Tu) && !(soNgayKyCuaHan(pa, actionDue) <= 14 && homNay < tuanKetQuaCuaHan(actionDue))) {   // N469: đếm bằng chính lưới hạn của PA, không nhân số ngày
    const bu = hanGhiBu(actionDue, homNay, pa), soKy = bu.length;
    if (soKy === 1) return { tieuDe: t('Kết quả PA · {ky}', { ky: kyGhiKetQua(actionDue, homNay, pa) }), soKy };
    return { tieuDe: t('Kết quả PA · {ky} (ghi bù {soKy} kỳ)', { ky: khoangTuan(dauKyKqPa(actionDue, pa), congNgay(mondayOfDate(bu[soKy - 1]), -7), homNay), soKy }), soKy };
  }
  if (homNay < tuanKetQuaCuaHan(actionDue)) return { tieuDe: t('Kết quả PA · {ky}', { ky: kyGhiKetQua(congNgay(actionDue, -14), homNay) }), soKy: 1 };
  const soKy = homNay < actionDue ? 1 : Math.floor(daysBetween(actionDue, homNay) / 14) + 1;
  if (soKy === 1) return { tieuDe: t('Kết quả PA · {ky}', { ky: kyGhiKetQua(actionDue, homNay) }), soKy };
  const dau = tuanKetQuaCuaHan(actionDue);
  return { tieuDe: t('Kết quả PA · {ky} (ghi bù {soKy} kỳ)', { ky: khoangTuan(dau, congNgay(dau, 14 * soKy - 7), homNay), soKy }), soKy };
}

/**
 * LUẬT HIỆN HẠN (PR-UX0, B-3): việc · mốc · quá hạn/hôm nay · hẹn — mỗi thông tin nói MỘT lần.
 * Quá hạn đếm số ngày từ hạn GỐC cho mọi loại, kể cả `cap-nhat-pa` (mockup 17 #1, #21).
 */
/** Luật hạn NHẸ HƠN (chủ SP 22/11): vàng = từ hôm nay tới còn ≤ 2 ngày · đỏ = quá hạn · xa hơn chữ thường. MỘT ngưỡng (`mucHan`, `deadlineView.ganHan`, máy chủ). */
export const HAN_GAN_NGAY = 2;

/** C-004: một chữ cho "việc không đặt hạn"; nơi so khớp (hồ sơ HV, thẻ kỹ năng) dùng hằng này, không so chuỗi hiển thị. */
export const CHUA_CO_HAN = t('Chưa có hạn');

export function deadlineView(i: DeadlineInput): DeadlineView {
  const { viec, tien } = DEADLINE_VIEC[i.kind];   // bảng đã dịch theo tiếng của trang (EN-c)
  if (!validIso(i.due)) {
    return {
      text: `${viec} · ${CHUA_CO_HAN}`, tone: 'neutral', daysOverdue: null, title: null,
      viec, han: CHUA_CO_HAN, homNay: false, ganHan: false, quaHan: null, hen: null,
    };
  }
  /* C-khác (Dọn-b 14a): hạn có giờ (ISO UTC) đổi sang NGÀY giờ Việt Nam trước khi so — 18:30Z ngày 21 là 01:30 ngày 22 ở VN. */
  const ngayVn = (s: string) => ngayTheoGioVN(s)!;   // đã qua validIso
  const han = `${tien} ${shortDate(ngayVn(i.due), i.today)}`;
  /* OV-12a: hạn là hạn của KỲ trước nó — "Kết quả PA · W3–W4 SEP · hạn 29/09". */
  const viecHien = i.kind === 'cap-nhat-pa' ? t('Kết quả PA · {ky}', { ky: kyGhiKetQua(i.due, i.today, i.ky) }) : viec;
  const base = ngayVn(validIso(i.originalDue) ? i.originalDue : i.due);
  const duKien = i.kind === 'du-kien-ket-thuc';
  let daysOverdue: number | null = null;
  let quaHan: string | null = null;
  let tone: DeadlineTone = duKien ? 'neutral' : 'waiting';

  /* "Dự kiến kết thúc" không bao giờ quá hạn — nó không phải một nghĩa vụ. */
  if (!duKien && i.today > base) {
    tone = 'overdue';
    daysOverdue = daysBetween(base, i.today);
    quaHan = nhanQuaHan(daysOverdue);
  }
  const homNay = !duKien && i.today === base;
  const ganHan = !duKien && tone !== 'overdue' && daysBetween(i.today, base) <= HAN_GAN_NGAY;
  const hen = validIso(i.reschedule) ? t('hẹn xử lý {ngay}', { ngay: shortDate(i.reschedule, i.today) }) : null;
  const text = duKien
    ? [han.charAt(0).toUpperCase() + han.slice(1), hen].filter(Boolean).join(' · ')
    : [viecHien, han, quaHan, homNay ? t('hôm nay') : null, hen].filter(Boolean).join(' · ');

  const moved = validIso(i.originalDue) && ngayVn(i.originalDue) !== ngayVn(i.due);
  return {
    text, tone, daysOverdue, quaHan, homNay, ganHan, hen, viec: viecHien, han,
    title: moved ? t('Hạn gốc {ngay}', { ngay: shortDate(ngayVn(i.originalDue as string), i.today) }) : null,
  };
}

// ====================================================================== ngày nghiệp vụ

/** Ngày (theo giờ Việt Nam) của một mốc thời gian thật. Ngày trần thì giữ nguyên. */
export function vietnamDateOf(stamp: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(stamp)) return stamp;
  const t = Date.parse(stamp);
  if (Number.isNaN(t)) return stamp.slice(0, 10);
  return new Date(t + 7 * 3_600_000).toISOString().slice(0, 10);
}

/**
 * NGÀY NGHIỆP VỤ VÀ NGÀY GHI NHẬN THẬT LÀ HAI THỨ (MT-P10).
 *
 * Bộ demo chạy ở ngày 14/09 nhưng thao tác được gõ vào ngày 19/09. Không sửa timestamp thật cho
 * đẹp ảnh, cũng không giấu một trong hai: khác nhau thì hiện cả hai, giống nhau thì chỉ một.
 */
export function businessDateText(businessDate: string, recordedAt: string | null | undefined, today: string): string {
  const b = shortDate(businessDate, today);
  if (!recordedAt) return b;
  const r = vietnamDateOf(recordedAt);
  if (r === businessDate.slice(0, 10)) return b;
  return t('Ngày nghiệp vụ {b} · Ghi nhận {r}', { b, r: shortDate(r, today) });
}

/**
 * GIỜ MỘT THÔNG BÁO (UX-G G3): hôm nay (ngày nghiệp vụ) chỉ giờ; ngày trước thì `dd/mm giờ`. Ghi nhận SAU ngày nghiệp vụ — chỉ có ở bản demo
 * (đồng hồ thật chạy trước ngày demo) — ghi thẳng `Ghi nhận dd/mm giờ`: không giả làm ngày nghiệp vụ, cũng không để ngày tương lai trơ trọi (§7).
 */
/* RA-2711: một bộ định dạng dùng lại (toLocaleTimeString có tuỳ chọn dựng bộ mới mỗi lần — danh sách thông báo gọi từng dòng). */
const GIO_VN = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Ho_Chi_Minh' });
/** `nhanGhiNhan = false` (CV-6: câu "Đã chấm bởi … lúc {giờ}"): không thêm chữ "Ghi nhận" — câu đã có "lúc". */
export function thoiGianThongBao(iso: string | null | undefined, homNay: string, nhanGhiNhan = true): string {
  const ngayVn = ngayTheoGioVN(iso);
  if (!iso || !ngayVn) return '';
  const gio = GIO_VN.format(new Date(iso));
  if (ngayVn === homNay) return gio;
  const dm = `${shortDate(ngayVn, homNay)} ${gio}`;
  return ngayVn > homNay && nhanGhiNhan ? t('Ghi nhận {dm}', { dm }) : dm;
}

/**
 * ĐIỂM BAND HIỂN THỊ (luật N53, chủ SP 18/11): luôn MỘT chữ số thập phân — "7.0", "6.5", không bao giờ "7". Trống = "–" (KHÁC điểm 0).
 * Mọi chỗ hiện band / Target / Overall / kỳ vọng / đầu vào đi qua ĐÂY (web `lib/format.ts` re-export; máy chủ, PDF, Excel gọi thẳng).
 * Nhận số hoặc chuỗi số ("7" từ ô nhập). Giá trị > 9 (thang Cambridge KET / PET, vd 140) và chuỗi không phải số giữ nguyên.
 * Chỉ đổi PHẦN HIỂN THỊ; giá trị lưu DB / JSON không đổi.
 */
export function fmtBand(n: number | string | null | undefined): string {
  if (n === null || n === undefined || (typeof n === 'string' && n.trim() === '')) return O_TRONG;
  const x = Number(n);
  if (!Number.isFinite(x)) return String(n);
  return x > 9 ? String(n).trim() : x.toFixed(1);
}

/**
 * N195 (chủ SP 10/12, thay N183): ô W của ĐIỂM ĐẦU VÀO — MỘT luật cho mọi nơi hiện (hồ sơ HV, bảng lớp FT + lớp thường, tổng kết), FT và lớp thường như nhau:
 * có W1 / W2 → W1 · W2; không thì W gộp; không có W mà có Grammar → Grammar ở chỗ W; không gì → trống.
 */
export type OWDauVao = { kieu: 'w12'; w1: number | null; w2: number | null } | { kieu: 'w'; w: number } | { kieu: 'grammar'; chu: string } | { kieu: 'trong' };
export function oWDauVao(d: { writing?: number | null; writing1?: number | null; writing2?: number | null; grammar?: string | null } | null | undefined): OWDauVao {
  if (d?.writing1 != null || d?.writing2 != null) return { kieu: 'w12', w1: d.writing1 ?? null, w2: d.writing2 ?? null };
  if (d?.writing != null) return { kieu: 'w', w: d.writing };
  return d?.grammar ? { kieu: 'grammar', chu: d.grammar } : { kieu: 'trong' };
}
/** Chữ một dòng của ô W: "W1 6.0 · W2 6.5" · "W 6.0" · "Grammar 35/50" · "". */
export const chuWDauVao = (o: OWDauVao): string => (o.kieu === 'w12' ? `W1 ${fmtBand(o.w1)} · W2 ${fmtBand(o.w2)}`
  : o.kieu === 'w' ? `W ${fmtBand(o.w)}` : o.kieu === 'grammar' ? `Grammar ${o.chu}` : '');
/** N264 (chủ SP 16/12): lượt này là MT0 làm đầu vào của lộ trình (`baseline_attempt_id`) → bảng Mock Test vẽ nó thành dòng "Đầu vào · MT0", không thêm dòng Đầu vào riêng. */
export const laMt0DauVao = (a: { id: number; attemptNo: number }, dauVaoId: number | null | undefined): boolean => a.attemptNo === 0 && a.id === dauVaoId;
/** N264 (PR-43b, chủ SP 16/12): MỘT tên cho lượt MT0 ở mọi chỗ xem điểm (bảng Mock Test, bảng kỹ năng, hồ sơ lớp, hộp điểm). */
export const tenMt0DauVao = (): string => `${t('Đầu vào')} · MT0`;
