/** FAST TRACK — lịch Mock Test, kỳ vọng theo lượt và mức SOS. */

import { ngayNgan } from './display.ts';   // N268 ⑤
import type { ProgrammeCode } from './normal.ts';
import { t } from '../i18n/index.ts';
import { kyVongFtTai } from './bandNguong.ts';

// ---------------------------------------------------------------- Mock Test

/**
 * Kỳ vọng của một lần MT = target của lộ trình − mức trừ theo LẦN THỨ MẤY trong lộ trình đó.
 * MT1 trừ 1.0, MT2 trừ 0.5, từ MT3 trở đi bằng đúng target (nguồn: Quy trình SOS mục 3).
 * Học lại trong cùng lộ trình làm số MT tăng tiếp, nên MT6, MT7… cũng bằng target.
 * RF (M2, Q27-4): MỌI MT bằng target — `route` là lộ trình CỦA LƯỢT (`learning_cycles.route` theo `cycle_id`, K5-49).
 * QTV2-BAND: mức trừ đọc bản "Kỳ vọng MT FT" tại `moc` = ngày TẠO LƯỢT (`assessment_attempts.created_at`; thiếu = bản mới nhất — lượt sắp tạo).
 */
export function expectationDelta(attemptNo: number, route?: string | null, moc?: string | null): number {
  if (attemptNo <= 0) return 0;
  const k = kyVongFtTai(moc);
  if (route === 'RF') return k.rf;
  return attemptNo === 1 ? k.mt1 : attemptNo === 2 ? k.mt2 : k.mt3;
}

/**
 * BẬC THANG LỚP NORMAL — học xong một lớp thì em đi đâu tiếp.
 *
 *     Pre FOU  →  FOU  →  BE  →  ELE  →  (hết bậc Normal)
 *
 * Và ở BẤT KỲ bậc nào, em cũng có thể lên thẳng FT nếu đủ trình. Nên khi một lớp thường
 * học hết chương trình, mỗi em luôn có ĐÚNG HAI đường (owner chốt 13/09/2026):
 *
 *     1. lên FT
 *     2. lên bậc Normal kế tiếp
 *
 * Riêng lớp ELE chỉ còn một đường, vì trên ELE không còn bậc Normal nào nữa.
 *
 * Đây KHÔNG phải một quyết định hệ thống tự làm. Nó chỉ nói "em này học xong rồi, phải xếp
 * lớp cho em" và bày sẵn hai lựa chọn; người xếp lớp mới là người quyết.
 */
export const NORMAL_LADDER: Partial<Record<ProgrammeCode, ProgrammeCode>> = {
  PREFOU: 'FOU',
  FOU: 'BE',
  BE: 'ELE',
};

/** Hai đường đi tiếp của một em vừa học xong lớp thường. Luôn có 'FT'. */
export function nextStepsAfter(code: ProgrammeCode | null): ProgrammeCode[] {
  if (!code || code === 'FT') return [];
  const up = NORMAL_LADDER[code];
  return up ? [up, 'FT'] : ['FT'];
}

/**
 * CHẶNG CỦA MỘT LỚP NORMAL trong chương trình của nó.
 *
 * Sáu chặng, và mỗi chặng dẫn tới một việc khác nhau cho người vận hành — đó là lý do
 * chúng phải tách ra chứ không gộp thành "đang học / đã xong":
 *
 *   not_started    chưa tới tuần khai giảng
 *   running        đang học bình thường, chưa tới mốc nào
 *   progress_soon  tuần sau là Progress Test  → chuẩn bị đề, nhắc giáo viên
 *   progress_week  ĐANG trong tuần Progress Test
 *   final_soon     tuần sau là Final Test      → chuẩn bị đề, nhắc phụ huynh
 *   final_week     ĐANG trong tuần Final Test
 *   finished       hết chương trình            → PHẢI xếp lớp tiếp theo cho từng em
 *   unknown        chưa khai tuần bắt đầu nên chưa tính được gì
 */
export const CLASS_PHASES = [
  'unknown', 'not_started', 'running',
  'progress_soon', 'progress_week', 'final_soon', 'final_week', 'finished',
] as const;
export type ClassPhase = (typeof CLASS_PHASES)[number];

export const CLASS_PHASE_LABEL: Record<ClassPhase, string> = {
  unknown: t('Chưa khai Tuần bắt đầu LT'),
  not_started: t('Chưa khai giảng'),
  running: t('Đang học'),
  progress_soon: t('Tuần sau có Progress Test'),
  progress_week: t('Progress Test tuần này'),
  final_soon: t('Tuần sau có Final Test'),
  final_week: t('Final Test tuần này'),
  finished: t('Đã hết khoá'),
};

/**
 * Tuần học thứ mấy, tính từ TUẦN BẮT ĐẦU HỌC (tuần bắt đầu là tuần thứ 1).
 *
 * Cả hai mốc đều là thứ Hai của tuần, nên phép trừ luôn ra số nguyên tuần. Trả về `null`
 * khi thiếu một trong hai — thiếu căn cứ thì để trống, không đoán ra tuần 1.
 */
export function studyWeekOf(startMonday: string | null | undefined, monday: string | null | undefined): number | null {
  if (!startMonday || !monday) return null;
  const a = Date.parse(startMonday + 'T00:00:00Z');
  const b = Date.parse(monday + 'T00:00:00Z');
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.floor((b - a) / (7 * 86400000)) + 1;
}

/**
 * Trạng thái một lượt đánh giá.
 * KHÔNG dùng từ "thi" cho Mock — "thi" chỉ dành cho kỳ thi IELTS chính thức.
 */
export const ATTEMPT_STATUSES = ['planned', 'done', 'cancelled'] as const;
export type AttemptStatus = (typeof ATTEMPT_STATUSES)[number];
export const ATTEMPT_STATUS_LABEL: Record<AttemptStatus, string> = {
  planned: t('Đã lên lịch'), done: 'Xong', cancelled: t('Đã huỷ'),
};

/**
 * NHÃN LƯỢT CÓ TIẾN ĐỘ (F8, PR-HSM Q17): lượt đã có ≥ 1 kỹ năng mà còn thiếu thì không phải "Đã lên lịch" nữa —
 * "Đang chấm · 2/4". Dùng ở lưới FT và hồ sơ Mock (một hàm, một câu).
 */
export function nhanLuot(status: string, coDiem: number, yeuCau: number,
  /** OV-1b (ca thật 11/10): mọi kỹ năng bắt buộc đã huỷ phần thi / không còn kỹ năng nào — lượt không còn "Đã lên lịch". */
  huyHet = false): string {
  if (status === 'cancelled') return ATTEMPT_STATUS_LABEL.cancelled;
  if (huyHet && coDiem === 0 && status !== 'done') return t('Đã huỷ');
  if (status === 'done' || (yeuCau > 0 && coDiem >= yeuCau)) return ATTEMPT_STATUS_LABEL.done;
  if (coDiem > 0) return t('Đang chấm · {coDiem}/{yeuCau}', { coDiem, yeuCau });
  return ATTEMPT_STATUS_LABEL[status as AttemptStatus] ?? status;
}

/**
 * TRẠNG THÁI THI của một kỹ năng trong một đợt — thứ được LƯU, không suy ra từ điểm.
 *
 * Ô điểm trống KHÔNG đủ để kết luận em vắng (mục 10.6): có thể giáo viên chưa chấm, có
 * thể bài thất lạc. Vì thế trạng thái thi là một bản ghi riêng, do người xác nhận.
 */
export const SIT_STATUSES = ['scheduled', 'sat', 'absent', 'cancelled'] as const;
export type SitStatus = (typeof SIT_STATUSES)[number];

/**
 * TIẾN ĐỘ của một kỹ năng trong một đợt — mỗi giá trị là MỘT việc khác nhau của người dùng.
 *
 * Từ vòng 7 mỗi kỹ năng có LỊCH RIÊNG, nên bảy câu hỏi dưới đây không còn gộp được nữa
 * (mục 10.5). Đặc biệt "chưa đến lịch" phải tách khỏi "đã đến lịch mà chưa ai xác nhận":
 * môn thi tuần sau thì chưa nợ ai cái gì, còn môn thi tuần trước thì đang nợ.
 */
export const SKILL_PROGRESS = [
  'skipped', 'not_scheduled', 'upcoming', 'due', 'sat', 'absent', 'scored',
  'reschedule_pending', 'cancelled',
  /* PR-MT (T34): MT lịch sử chưa có điểm — nhập bù, KHÔNG nợ, không hạn (không thuộc `awaitingScore`). */
  'lich_su',
] as const;
export type SkillProgress = (typeof SKILL_PROGRESS)[number];
export const SKILL_PROGRESS_LABEL: Record<SkillProgress, string> = {
  skipped: t('Ngoài phạm vi'),
  not_scheduled: t('Chưa xếp tuần'),
  upcoming: t('Chưa đến lịch'),
  /**
   * Tuần thi của CHÍNH kỹ năng này đã tới hoặc đã qua mà chưa có điểm. KHÔNG nói "chưa xác nhận đã thi" (MT-P03): có
   * lịch và đúng quyền là nhập được, không có bước xác nhận bắt buộc trước khi chấm.
   */
  due: t('Chờ nhập điểm'),
  sat: t('Đã làm bài, chờ nhập điểm'),
  absent: t('Đã xác nhận vắng'),
  scored: t('Đã có điểm'),
  reschedule_pending: t('Chờ duyệt dời'),
  cancelled: t('Đã huỷ'),
  lich_su: t('Nhập bù, không tính hạn'),
};

/**
 * Kỹ năng này có đang NỢ ĐIỂM không — tức là đã đến lúc phải có điểm mà chưa có.
 *
 * Một nơi trả lời, để hàng đợi "cần nhập điểm", con số quá hạn và badge trên hồ sơ không
 * bao giờ đếm lệch nhau.
 */
export function awaitingScore(progress: SkillProgress): boolean {
  return progress === 'due' || progress === 'sat';
}

/** Kỹ năng ĐÃ HUỶ THẬT. `huy_vang = 3` (quá 30 ngày chưa chấm) là CÒN THIẾU điểm, không phải huỷ (N484). Nơi nạp dòng lịch phải kèm cột `huy_vang`. */
export const daHuyThat = (k: { sit_status?: string | null; huy_vang?: number | null }): boolean => k.sit_status === 'cancelled' && k.huy_vang !== 3;
/** `daHuyThat` trong SQL — `k`: bí danh `attempt_skills`. */
export const DA_HUY_THAT_SQL = (k: string): string => `(${k}.sit_status = 'cancelled' AND COALESCE(${k}.huy_vang, 0) != 3)`;

/**
 * OV-1c → N134 (chủ SP 03/12) — kỹ năng bắt buộc CHƯA có band mà phần thiếu đã là CUỐI, nên lượt chốt được không chờ: huỷ phần thi (`cancelled`;
 * vắng 2 lần = huỷ), hay mọi ô của buổi là "Không dự thi". Vắng / dời tuần KHÔNG còn là cuối (chờ điểm thi bù)
 * hoặc đã có điểm (`no_show_cu`; Writing: W1 + W2). "Không mock lại" = `required = 0` nên không nằm ở đây. Thuần: dữ liệu đã nạp sẵn.
 * `evaluateAttempt` ghép kết quả này với band → cờ `chot` — MỘT luật cho mọi màn, Case và migrate.
 */
export function kyNangXongThieu(
  kyNang: readonly { skill: string; required: number | boolean; sit_status: string; absence_move_count: number; bo_task?: string | null; huy_vang?: number | null }[],
  diem: readonly { skill: string; band: number | null; no_show_cu?: number | null }[],
): string[] {
  const o = (k: string) => diem.find((d) => d.skill === k);
  return kyNang.filter((k) => {
    if (!k.required) return false;
    if (k.sit_status === 'cancelled' && !daHuyThat(k)) return false;   // N81 (PTA rà #2349): huỷ vì quá hạn chấm = vẫn CHƯA LÀM — lượt giữ tạm, không chốt SOS lúc đọc lẫn lần refresh sau
    /* N134 (chủ SP 03/12): chỉ HUỶ phần thi là cuối; vắng (`absent`) / đã dời tuần (`absence_move_count > 0`) = còn chờ — lượt giữ SOS tạm (thay OV-1c "dời đã là chốt"). */
    if (daHuyThat(k)) return true;
    const buoi = (k.skill === 'writing' ? ['writing1', 'writing2'].filter((t) => t !== k.bo_task) : [k.skill]).map(o);   // P8: task Writing không học
    return buoi.some((d) => d?.no_show_cu) && buoi.every((d) => d && (d.no_show_cu || d.band !== null));
  }).map((k) => k.skill);
}

/**
 * DỰ KIẾN THI của một lộ trình, ở đúng mức chắc chắn mà người ta thực sự biết.
 *
 *   `week`  đã chốt tuần   → "W2 FEB 2027"                  — có đếm ngược
 *   `month` mới biết tháng → "FEB 2027" — KHÔNG đếm ngược, và KHÔNG kèm chú thích dài dòng
 *   `none`  chưa biết gì   → "Chưa xác định"
 *
 * Máy chủ dựng sẵn cả nhãn lẫn mức chắc chắn, để không màn hình nào tự bịa ra cách nói
 * riêng của mình — và để không chỗ nào lỡ hiển thị "còn 134 ngày" từ một cái tháng.
 */
export type ExamPlan = {
  confidence: 'week' | 'month' | 'none';
  periodId: number | null;
  /** Thứ Hai của tuần thi. CHỈ có khi `confidence = 'week'`. */
  weekStart: string | null;
  month: string | null;
  label: string;
  /** Ngày thi đã chốt; chỉ có tuần hoặc tháng thì không gửi. */ ngay?: string;
};

/**
 * BÀI CẦN CHẤM — MỘT LUẬT DUY NHẤT, dùng cho CẢ badge và danh sách.
 *
 * Đây là chỗ lỗi cũ sinh ra: badge đếm theo "được phép sửa", danh sách lọc theo "được phân
 * công", nên Quản trị thấy badge 28 rồi bấm vào ra rỗng. Hai phép đếm riêng thì dù có sửa
 * cho khớp hôm nay, lần sửa sau chúng lại lệch. Nên chỉ có một hàm, và hai nơi cùng gọi nó.
 *
 * `mine`     kỹ năng người đang xem ĐƯỢC PHÂN CÔNG dạy — việc của chính họ.
 * `managed`  mọi bài chưa chấm trong phạm vi họ được xem, ai phụ trách cũng tính. Đây là
 *            con số để ĐÔN ĐỐC, nên nó không phụ thuộc việc người xem có quyền sửa hay không.
 */
export type PendingCell = {
  skill: string;
  required: boolean;
  scored: boolean;
  progress: SkillProgress;
  mine: boolean;
  /** Đã báo '-' (không có bài): không phải bài cần chấm. */
  noShow?: boolean;
};

/**
 * NHAP-DIEM-a (chủ SP 14/11): MỘT luật "còn phải nhập" cho mọi nơi đếm nợ điểm (Công việc, việc HV, nợ chấm, Lịch Test, chuông, Phân tích —
 * qua `pendingSkillsOf` và `scoreDebtCells`). Đã huỷ / vắng / "-" / có điểm / chưa tới tuần / MT lịch sử → không nợ.
 */
export function conPhaiNhap(c: { required: boolean; scored: boolean; noShow?: boolean; progress: SkillProgress }): boolean {
  return c.required && !c.scored && !c.noShow && awaitingScore(c.progress);
}

export function pendingSkillsOf(cells: PendingCell[], scope: 'mine' | 'managed'): string[] {
  return cells
    .filter(conPhaiNhap)
    .filter((c) => (scope === 'mine' ? c.mine : true))
    .map((c) => c.skill);
}

// ---------------------------------------------------------------- dấu '-' và chốt không dự thi (PR-G)

/**
 * DẤU '-' Ở Ô ĐIỂM VÀ VIỆC CHỐT "KHÔNG DỰ THI" CUỐI CHỦ NHẬT — rule book §17.1 (chốt mới nhất, thay mọi
 * mô tả cũ mâu thuẫn).
 *
 * GV được phân công nhập '-' để báo em có lịch Mock tuần đó nhưng KHÔNG LÀM BÀI. Sửa lại được trước khi
 * tuần kết thúc; nếu '-' vẫn còn khi hết Chủ nhật thì xác lập KHÔNG DỰ THI. Không còn bước GVCN xác minh
 * thường lệ.
 *
 * "KỂ CẢ KHÔNG AI MỞ WEB" — và dự án này không có cron. Nên kết quả chốt là HÀM THUẦN THEO THỜI GIAN:
 * hàm của (dấu '-' đang có · TUẦN LỊCH CỦA CHÍNH BÀI ĐÓ · ngày nghiệp vụ hiện tại), KHÔNG phải hàm của
 * thời điểm chạy. Chạy Chủ nhật 23:59, sáng thứ Hai, hay thứ Năm tuần sau đều ra CÙNG MỘT kết quả và
 * CÙNG MỘT ngày hiệu lực (cuối Chủ nhật của tuần đó). Nhờ vậy chỉ cần gọi nó ở đường đọc.
 *
 * Ba điều nó KHÔNG làm: không suy ô trống thành vắng (ô trống chỉ là chưa nhập); không coi '-' là điểm 0;
 * không đụng bài khác (W1 báo '-' không xoá W2 hay S).
 */
export type NoShowState =
  /** Không có dấu '-' nào còn hiệu lực. */
  | 'none'
  /** Đã báo '-', tuần chưa kết thúc — còn sửa được đến hết Chủ nhật. */
  | 'khong-co-bai'
  /** '-' còn nguyên khi hết Chủ nhật → đã xác lập không dự thi. */
  | 'khong-du-thi'
  /** '-' nhập cho một tuần ĐÃ kết thúc từ trước: chờ Quản lý hiệu chỉnh (C10), chưa tự chốt. */
  | 'cho-ql-hieu-chinh';

export type NoShowView = {
  state: NoShowState;
  /** Ngày hiệu lực của việc chốt = cuối Chủ nhật của tuần lịch của bài. Không phụ thuộc lúc chạy. */
  effectiveOn: string | null;
  /** Còn sửa được đến hết ngày này (chỉ khi `khong-co-bai`). */
  editableUntil: string | null;
};

export function noShowStateOf(i: {
  /** Có dấu '-' được lưu cho ô này. */
  marked: boolean;
  /** Đã có ĐIỂM (band hoặc số câu đúng) — điểm thật luôn thắng dấu '-'. */
  hasScore: boolean;
  /** Dấu '-' được lưu cho ĐÚNG tuần lịch hiện tại của bài. Lịch đã dời sang tuần khác thì dấu cũ hết nghĩa. */
  sameWeek: boolean;
  /** Chủ nhật của tuần lịch của bài. */
  weekEnd: string | null;
  /** Ngày nghiệp vụ hiện tại. */
  today: string;
  /** Dấu '-' được nhập KHI tuần đó đã kết thúc từ trước (ngoại lệ C10). */
  enteredAfterWeekEnd: boolean;
  /** Luật C10 đang dùng — truyền từ `policy.ts`, không tự chọn ở đây. */
  lateRule: 'cho-ql-hieu-chinh' | 'chot-ngay';
}): NoShowView {
  const none: NoShowView = { state: 'none', effectiveOn: null, editableUntil: null };
  if (!i.marked || i.hasScore || !i.sameWeek || !i.weekEnd) return none;
  const end = i.weekEnd.slice(0, 10);
  if (i.enteredAfterWeekEnd && i.lateRule === 'cho-ql-hieu-chinh') {
    return { state: 'cho-ql-hieu-chinh', effectiveOn: null, editableUntil: null };
  }
  if (i.enteredAfterWeekEnd || i.today > end) return { state: 'khong-du-thi', effectiveOn: end, editableUntil: null };
  return { state: 'khong-co-bai', effectiveOn: null, editableUntil: end };
}

/**
 * OV-1b (đặc tả OV 3.3, 3.5): DẤU "-" CỦA MỘT Ô FT CÒN HIỆU LỰC KHÔNG — MỘT luật cho ô nhập / badge / khối Nợ (`skillCells`) và hàng lớp
 * Lịch Test (`oFtXong`), để hai nơi không lệch số. Không còn chốt cuối Chủ nhật: "-" có hiệu lực ngay khi ghi.
 *   · `cu` (dấu `no_show_cu`) → `khong-du-thi` (N38 L3: "-" ở MT cũ của kỹ năng = Không dự thi, không phải huỷ — kể cả dữ liệu "Đã huỷ · vắng MT cũ").
 *   · vắng đã chốt (`settled`) → còn hiệu lực khi kỹ năng còn `absent` (chờ Quản lý); Quản lý đã đổi kết luận thì dấu cũ không sống lại.
 *   · chưa chốt (buổi Writing mới một task "-") → `khong-co-bai` trong tuần, `khong-du-thi` sau tuần.
 */
export function dauTruCuaO(i: {
  marked: boolean; hasScore: boolean; sameWeek: boolean; weekEnd: string | null; today: string;
  settled: boolean; cu: boolean; sitStatus: string;
}): NoShowView {
  const ns = noShowStateOf({ ...i, enteredAfterWeekEnd: false, lateRule: 'chot-ngay' });
  if (ns.state === 'none') return ns;
  const khongDuThi: NoShowView = { state: 'khong-du-thi', effectiveOn: i.weekEnd ? i.weekEnd.slice(0, 10) : null, editableUntil: null };
  if (i.cu) return khongDuThi;
  if (i.settled) return i.sitStatus === 'absent' ? khongDuThi : { state: 'none', effectiveOn: null, editableUntil: null };
  return ns;
}

/** Gợi ý trong ô nhập điểm (rule book §17.1, TU_DIEN_VA_CHU §3). */
export const NO_SHOW_HINT = t('Nhập - nếu học viên không làm bài');

/**
 * S13 (quyết định 4.5, 22/09/2026): ô đã chốt "không dự thi" rồi Quản lý đổi kết luận — dấu "-" báo lại cho CÙNG tuần không chốt
 * lại và không hiện lại. Ô hiện đúng một dòng này để người nhập không tưởng máy bỏ sót thao tác của mình.
 */
export const NO_SHOW_OVERRIDDEN_NOTE = t('Head đã đổi kết luận tuần này — dấu "-" không được tính lại.');

/** Câu trạng thái của một ô có dấu '-'. `weekCode` là nhãn tuần đã định dạng — nơi gọi dùng `tuanLich` (`W3 SEP`, G-6). */
export function noShowText(v: NoShowView, weekCode: string | null, today: string): string | null {
  const day = (iso: string) => {
    return ngayNgan(iso.slice(0, 10));   // N268 ⑤: dd/mm/yy (`today` giữ cho chữ ký)
  };
  switch (v.state) {
    case 'khong-co-bai': return t('Không có bài · Có thể sửa đến hết Chủ nhật {day}', { day: day(v.editableUntil!) });
    case 'khong-du-thi': return t('Đã huỷ · không thi · Tuần {x}', { x: weekCode ?? '' }).trim();
    case 'cho-ql-hieu-chinh': return t('Chờ Head hiệu chỉnh');
    default: return null;
  }
}
