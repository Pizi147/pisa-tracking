import type { Route } from '../../../shared/domain/index.ts';

/**
 * BỘ DEMO DỰNG TỪ HÀNH TRÌNH — mục 11.
 *
 * Bộ cũ dựng theo chiều ngược: sinh lớp, rải học viên, rồi bốc một mẫu điểm và một mẫu case
 * cho từng vị trí trong lớp. Kết quả là một đống bản ghi đúng về mặt kiểu dữ liệu nhưng
 * KHÔNG kể được câu chuyện nào: một em có case Reading mà điểm Reading lại đang tăng, một
 * phương án "đã xong" trước cả ngày nó bắt đầu.
 *
 * Nay đi đúng chiều của đời thật:
 *
 *   Ghi danh → Chương trình → Test → Case → Phương án → Cập nhật → Chuyển tiếp / Kết quả
 *
 * MỌI CON SỐ Ở ĐÂY ĐỀU VIẾT TAY, KHÔNG CÓ CHỖ NÀO NGẪU NHIÊN. Điểm của MT2 phải nói tiếp
 * được câu chuyện mà MT1 mở ra; ngày ghi kết quả phải sau ngày phương án bắt đầu; không có
 * sự kiện nào "đã hoàn thành" ở một ngày chưa tới.
 *
 * Mã J01–J12 chỉ dùng trong tài liệu kiểm chứng, KHÔNG hiện ra sản phẩm.
 */

export const DEMO_DATE = '2026-09-14';

/* ================================================================= kiểu dữ liệu kịch bản */

export type FtSkill = 'listening' | 'reading' | 'writing1' | 'writing2' | 'speaking';
export type NormalSkill = 'listening' | 'reading' | 'writing' | 'speaking' | 'tong_hop';

export type TestSeed = {
  no: number;
  kind: 'mock' | 'progress' | 'final';
  /** Thứ Hai của TUẦN kế hoạch. Một lượt thuộc đúng một tuần, không có ngày riêng. */
  week: string;
  status: 'planned' | 'done';
  /** Fast Track: band từng ô nhập. Thiếu một khoá = CHƯA NHẬP ĐIỂM, không phải trượt. */
  bands?: Partial<Record<FtSkill, number>>;
  /** Normal: [điểm đạt, tổng điểm]. Thiếu một khoá = chưa nhập. */
  ratios?: Partial<Record<NormalSkill, [number, number]>>;
  /** Kỹ năng ĐÁNH GIÁ nằm ngoài phạm vi yêu cầu của lượt này. */
  skip?: 'listening' | 'reading' | 'writing' | 'speaking';
  /**
   * TUẦN THI RIÊNG của một số kỹ năng, khi đợt này KHÔNG thi gọn trong một tuần (mục 10.1).
   *
   * Khoá nào không khai thì dùng `week` chung ở trên. Ví dụ FT thi R/L/W tuần 14/9 rồi
   * Speaking tuần 21/9: `week: '2026-09-14'` và `skillWeeks: { speaking: '2026-09-21' }`.
   *
   * Đây vẫn là MỘT đợt: một định danh, một bảng điểm, một kết luận.
   */
  skillWeeks?: Partial<Record<'listening' | 'reading' | 'writing' | 'speaking', string>>;
  /**
   * EM VẮNG BUỔI THI của kỹ năng này, và bộ demo đang đứng ở khúc nào của mục 10.6.
   *
   * `moveCount` là số lần đã dời do vắng TRƯỚC thời điểm demo — nó quyết định lần tới GVCN
   * tự dời được hay phải xin duyệt. `pending` dựng sẵn một đề nghị đang chờ Quản lý, để màn
   * hình có thứ để bấm mà không ai phải tự tạo dữ liệu.
   *
   * KHÔNG bịa trạng thái vắng ở chỗ nào khác: vắng là một xác nhận CỦA NGƯỜI, nên chỉ kịch
   * bản nào khai ở đây mới có nó.
   */
  absent?: {
    skill: 'listening' | 'reading' | 'writing' | 'speaking';
    /** Số lần đã dời do vắng trước đó. 0 = GVCN còn tự dời được. */
    moveCount?: number;
    /** Dựng sẵn một đề nghị đang chờ Quản lý duyệt, dời sang tuần kế tiếp. */
    pending?: boolean;
    /** Ai xác minh em vắng. Mặc định là GVCN của lớp. */
    by?: string;
    note?: string;
    reason?: string;
  };
  /** Ngày nhập điểm. Bỏ trống thì lấy Chủ nhật của tuần. */
  enteredOn?: string;
  /** Hạn nhập điểm riêng do Quản lý đặt, thay hạn mặc định. */
  deadlineOverride?: { date: string; by: string; reason: string };
  /** Ghi chú của lượt — ví dụ "Học tiếp lộ trình" khi em học lại trong cùng lộ trình. */
  note?: string;
  /** Điểm giáo viên TỰ CHẤM khi cập nhật kết quả, KHÔNG phải điểm chính thức. */
  teacherEstimate?: { skill: string; band: number; on: string; by: string; note: string };
};

export type FollowUpSeed = {
  on: string;
  outcome: 'improved' | 'partial' | 'unchanged' | 'worse' | 'insufficient';
  nextStep: 'complete' | 'monitor' | 'continue' | 'propose' | 'ask_manager';
  note: string;
  /** Mã giáo viên quan sát. Bỏ trống thì lấy người thực hiện phương án. */
  by?: string;
  /**
   * ĐIỂM GIÁO VIÊN TỰ CHẤM kèm lần cập nhật này — KHÔNG phải điểm chính thức.
   * Nó không ghi đè điểm MT và không đổi mức SOS; chỉ là căn cứ của người dạy.
   */
  metrics?: { skill: string; score: number; total: number | null }[];
};

export type PlanSeed = {
  kind: string;
  description: string;
  /** Mã người THỰC HIỆN. */
  performer?: string;
  /** Mã người GHI HỘ, khi khác người thực hiện. */
  recordedBy?: string;
  cycleNo?: number;
  cycleStart: string;
  status: 'planned' | 'started' | 'completed' | 'cancelled';
  actionDue?: string;
  startedOn?: string;
  completedOn?: string;
  followupDue?: string;
  closedReason?: 'done' | 'superseded';
  /** Đề xuất cần Quản lý duyệt. */
  approval?: {
    state: 'pending' | 'approved' | 'declined';
    due: string;
    on?: string;
    by?: string;
    note?: string;
  };
  followups?: FollowUpSeed[];
};

export type CaseSeed = {
  /** Hạng mục — quyết định định danh của case. Một em × một hạng mục = một case. */
  topic: string;
  /**
   * PHÂN LOẠI VẤN ĐỀ, BẮT BUỘC (mục 6.4).
   *
   * Để tuỳ chọn thì bộ demo sẽ có case không phân loại, và bảng phân tích vấn đề của lớp
   * (mục 13.4) chỉ còn đúng một hàng "Chưa phân loại" — tức là cái bảng không nói gì cả.
   * Bộ dựng kiểm mã này có thuộc đúng hạng mục không, và dừng ngay nếu không.
   */
  primaryCode: string;
  /** Tên case do người báo đặt. Bỏ trống thì hệ thống tự đặt theo hạng mục. */
  title?: string;
  summary: string;
  detectedAt: string;
  /** Sinh từ lượt thứ mấy (số MT/Test), hay do giáo viên tự báo. */
  fromTest?: number;
  originKind?: 'mock' | 'teacher_report' | 'manager_task';
  sosLevel?: number | null;
  /** Hai bậc: `attention` (hiện là "Bình thường") và `urgent` (Gấp). Không khai thì là `attention`. */
  urgency?: 'attention' | 'urgent';
  status: 'open' | 'in_progress' | 'done';
  /** Mã người phụ trách. Bỏ trống = CHƯA CÓ AI — và đó là một tình huống có thật. */
  owner?: string;
  reportedBy?: string;
  /** Hai case cùng hạng mục mở song song có chủ ý. */
  parallel?: boolean;
  /** Nối vào case CŨ cùng hạng mục đã đóng — tái diễn. */
  linksPreviousOf?: string;
  /** Mốc tái diễn: case còn mở mà lượt sau vẫn yếu. */
  repeatsAt?: number[];
  disposition?: 'monitor' | 'offline' | 'no_action' | 'action' | 'other';
  dispositionNote?: string;
  /** L46 (N134): lượt chưa đủ điểm mọi kỹ năng → Case TẠM (không việc, không hạn) — như máy chủ sinh. */
  tam?: boolean;
  outcome?: 'much_better' | 'improved' | 'unchanged' | 'worse';
  outcomeNote?: string;
  closedOn?: string;
  closedBy?: string;
  plans?: PlanSeed[];
};

export type CycleSeed = {
  seq: number;
  route?: Route | null;
  target?: number | null;
  /** Tuần bắt đầu học của lộ trình (thứ Hai). */
  startWeek?: string | null;
  examMonth?: string | null;
  /** Thứ Hai của tuần dự kiến thi, khi đã chốt được tuần. */
  examWeek?: string | null;
  baseline?: { score: number; source: string; note?: string };
  status: 'active' | 'completed';
  /** Lớp gắn các lượt đánh giá của lộ trình này. */
  classCode: string;
  startedAt: string;
  endedAt?: string;
  /** Kết thúc lộ trình: đạt mục tiêu hay chưa. */
  outcome?: 'reached' | 'not_reached' | 'unknown';
  outcomeNote?: string;
  tests: TestSeed[];
  cases?: CaseSeed[];
};

export type StudentSeed = {
  /** Mã kịch bản, chỉ dùng trong tài liệu. */
  code: string;
  name: string;
  branch: string;
  dob?: string | null;
  /** `finished` = đã kết thúc học; hồ sơ vẫn tra lại được đầy đủ. */
  status?: 'active' | 'finished';
  finishedAt?: string;
  enrollments: {
    class: string; from: string; to?: string;
    status: 'active' | 'completed' | 'transferred';
    /** Ghi chú bàn giao khi chuyển lớp giữa chừng. */
    handover?: string;
  }[];
  cycles: CycleSeed[];
  /** Một câu cho tài liệu hướng dẫn xem demo. */
  story: string;
};

/* ================================================================= giáo viên và lớp */

/**
 * MƯỜI GIÁO VIÊN CHO CẢ TRUNG TÂM.
 *
 * Ít người nhưng mỗi người ôm nhiều kỹ năng ở nhiều lớp — giống thực tế hơn hẳn việc mỗi
 * lớp một bộ giáo viên riêng, và người xem demo theo dõi được ai đang làm gì.
 *
 * HAI NGƯỜI DẠY Ở HAI CHI NHÁNH (`branches` có hai mã): đây là chỗ kiểm tra rằng số liệu
 * của một người KHÔNG lẫn giữa hai nơi khi Quản lý xem chi nhánh của mình.
 */
export const TEACHERS = [
  { code: 'T_HA', name: 'Trần Ngọc Hà', branches: ['MB'] },
  { code: 'T_KHOA', name: 'Lê Minh Khoa', branches: ['MB'] },
  { code: 'T_TRANG', name: 'Phạm Thu Trang', branches: ['MB', 'BC'] },
  { code: 'T_LINH', name: 'Cao Khánh Linh', branches: ['MB'] },
  { code: 'T_QUAN', name: 'Đặng Thanh Quân', branches: ['BC'] },
  { code: 'T_HAN', name: 'Vũ Gia Hân', branches: ['BC'] },
  { code: 'T_NAM', name: 'Ngô Bảo Nam', branches: ['CP'] },
  { code: 'T_DUNG', name: 'Hoàng Quang Dũng', branches: ['CP', 'HD'] },
  { code: 'T_YEN', name: 'Bùi Hải Yến', branches: ['HD'] },
  { code: 'T_KIEN', name: 'Dương Tuấn Kiên', branches: ['UB'] },
] as const;

export type ClassSeed = {
  code: string; branch: string; kind: string; route: Route | null;
  isFastTrack: boolean;
  /** Thứ Hai của tuần khai giảng. */
  startDate: string;
  status: 'active' | 'finished';
  /** OV-11g (HL-1): lớp đã kết thúc — ngày cuối khoá (Chủ nhật tuần học cuối), ghi vào `classes.finished_at` như Kết thúc lớp thật. */
  finishedAt?: string;
  /** Phân công: kỹ năng → mã giáo viên. GVCN ghi riêng. */
  teachers: Record<string, string>;
  core?: string;
  note?: string;
};

/**
 * MƯỜI BỐN LỚP, trong đó hai lớp đã kết thúc — chúng tồn tại vì hành trình J01 đi qua đó,
 * và lịch sử của em phải mở lại được nguyên vẹn.
 *
 * Vài lớp CỐ TÌNH THIẾU NGƯỜI: nhãn "Thiếu GV W1, W2" và "Chưa có GVCN" chỉ chứng minh được
 * là nó chạy khi có lớp thật đang thiếu.
 */
export const CLASSES: ClassSeed[] = [
  /* ------------------------------------------------------------------ Monbay */
  {
    code: 'MB FOU 03', branch: 'MB', kind: 'FOU', route: null, isFastTrack: false,
    startDate: '2025-12-01', status: 'finished', finishedAt: '2026-01-25',
    teachers: { listening: 'T_HA', reading: 'T_HA', writing: 'T_KHOA', speaking: 'T_TRANG' },
    core: 'T_HA', note: 'Lớp đã kết thúc — giữ lại để tra lịch sử.',
  },
  {
    code: 'MB BE 08', branch: 'MB', kind: 'BE', route: null, isFastTrack: false,
    startDate: '2026-02-16', status: 'finished', finishedAt: '2026-04-26',
    teachers: { listening: 'T_HA', reading: 'T_KHOA', writing: 'T_KHOA', speaking: 'T_TRANG' },
    core: 'T_KHOA', note: 'Lớp đã kết thúc — giữ lại để tra lịch sử.',
  },
  {
    /*
     * W1 VÀ W2 GIAO CHO HAI NGƯỜI KHÁC NHAU.
     *
     * Ngoài đời Task 1 và Task 2 thường do hai giáo viên chấm, và đó chính là chỗ luật
     * "chỉ sửa được kỹ năng mình phụ trách" có ý nghĩa: cô dạy Task 1 ĐỌC được điểm Task 2
     * nhưng KHÔNG sửa được. Giao cả hai cho một người thì luật đó không bao giờ lộ ra.
     */
    code: 'MB FT 101', branch: 'MB', kind: 'FT', route: 'LT1', isFastTrack: true,
    startDate: '2026-06-01', status: 'active',
    teachers: {
      listening: 'T_HA', reading: 'T_HA', writing1: 'T_KHOA', writing2: 'T_LINH', speaking: 'T_TRANG',
    },
    core: 'T_HA',
  },
  {
    /* Lớp Fast Track thứ hai của Monbay — cùng chi nhánh, khác lộ trình và khác lịch MT. */
    code: 'MB FT 102', branch: 'MB', kind: 'FT', route: 'LT2', isFastTrack: true,
    startDate: '2026-06-29', status: 'active',
    teachers: {
      listening: 'T_LINH', reading: 'T_LINH', writing1: 'T_KHOA', writing2: 'T_KHOA', speaking: 'T_TRANG',
    },
    core: 'T_LINH',
  },
  {
    /* Lớp lộ trình RF — chưa có HV: kỳ vọng và lịch MT của RF thuộc PR-MT. */
    code: 'MB FT RF 12', branch: 'MB', kind: 'FT', route: 'RF', isFastTrack: true,
    startDate: '2026-09-07', status: 'active',
    teachers: { listening: 'T_HA', reading: 'T_KHOA', writing1: 'T_KHOA', writing2: 'T_LINH', speaking: 'T_TRANG' },
    core: 'T_KHOA',
  },
  {
    code: 'MB FOU 12', branch: 'MB', kind: 'FOU', route: null, isFastTrack: false,
    startDate: '2026-07-27', status: 'active',
    teachers: { listening: 'T_HA', reading: 'T_HA', writing: 'T_KHOA', speaking: 'T_TRANG' },
    core: 'T_HA', note: 'Tuần 8/8 — đang trong tuần Final Test.',
  },
  {
    /* PR-MON D12: Pre FOU không chia môn — một ô Tổng hợp, chỉ GVCN (GVCN dạy luôn, T56). Tuần 5/5 = tuần Cuối khoá. */
    code: 'MB Pre FOU 03', branch: 'MB', kind: 'PREFOU', route: null, isFastTrack: false,
    startDate: '2026-08-17', status: 'active',
    teachers: { tong_hop: 'T_HA' },
    core: 'T_HA', note: 'Pre FOU 5 tuần — Final Test tuần này, một HV chưa nhập điểm.',
  },

  /* ------------------------------------------------------------------ Bãi Cháy */
  {
    code: 'BC FT 205', branch: 'BC', kind: 'FT', route: 'LT2', isFastTrack: true,
    startDate: '2026-06-08', status: 'active',
    teachers: {
      listening: 'T_QUAN', reading: 'T_QUAN', writing1: 'T_HAN', writing2: 'T_QUAN', speaking: 'T_TRANG',
    },
    core: 'T_QUAN', note: 'MT2 của tuần trước chưa có điểm — chỗ nhãn quá hạn phải hiện lên.',
  },
  {
    /* Chưa ai nhận chủ nhiệm — lớp mới khai giảng ở chi nhánh xa. */
    code: 'BC ELE 01', branch: 'BC', kind: 'ELE', route: null, isFastTrack: false,
    startDate: '2026-08-17', status: 'active',
    teachers: { listening: 'T_QUAN', reading: 'T_QUAN', writing: 'T_HAN', speaking: 'T_HAN' },
    note: 'Tuần 5/10 — đang trong tuần Progress Test. Chưa có GVCN.',
  },

  /* ------------------------------------------------------------------ Cẩm Phả */
  {
    code: 'CP FT 110', branch: 'CP', kind: 'FT', route: 'LT1', isFastTrack: true,
    startDate: '2026-04-13', status: 'active',
    teachers: {
      listening: 'T_NAM', reading: 'T_NAM', writing1: 'T_DUNG', writing2: 'T_DUNG', speaking: 'T_NAM',
    },
    core: 'T_NAM', note: 'Ba lượt MT đã xong — nơi có case kéo dài và case tái diễn.',
  },

  /* ------------------------------------------------------------------ Hải Dương */
  {
    code: 'HD FOU 05', branch: 'HD', kind: 'FOU', route: null, isFastTrack: false,
    startDate: '2026-06-01', status: 'active',
    teachers: { listening: 'T_YEN', reading: 'T_YEN', writing: 'T_DUNG', speaking: 'T_YEN' },
    core: 'T_YEN', note: 'Đã học hết 8 tuần — còn hai HV chưa được xếp lớp tiếp.',
  },
  {
    code: 'HD BE 21', branch: 'HD', kind: 'BE', route: null, isFastTrack: false,
    startDate: '2026-08-03', status: 'active',
    teachers: { listening: 'T_YEN', reading: 'T_YEN', writing: 'T_DUNG', speaking: 'T_YEN' },
    core: 'T_YEN', note: 'Lớp đích của luồng FOU → BE. Tuần 7/10.',
  },
  {
    /* Lớp mới mở, chưa xếp xong người: thiếu giáo viên cả hai phần Writing. */
    code: 'HD FT 302', branch: 'HD', kind: 'FT', route: 'LT1', isFastTrack: true,
    startDate: '2026-08-10', status: 'active',
    teachers: { listening: 'T_YEN', reading: 'T_YEN', speaking: 'T_YEN' },
    core: 'T_YEN', note: 'MT1 rơi đúng tuần này. Thiếu GV W1 và W2.',
  },

  /* ------------------------------------------------------------------ Uông Bí */
  {
    code: 'UB FT 401', branch: 'UB', kind: 'FT', route: 'LT2', isFastTrack: true,
    startDate: '2026-02-23', status: 'active',
    teachers: {
      listening: 'T_KIEN', reading: 'T_KIEN', writing1: 'T_KIEN', writing2: 'T_KIEN', speaking: 'T_KIEN',
    },
    core: 'T_KIEN', note: 'Lớp gần cuối lộ trình — nơi có học viên đã thi thật.',
  },
  {
    /*
     * MÃ CŨ "FOUND" chứ không phải "FOU": trung tâm đã đặt tên lớp như vậy từ trước, và đổi
     * tên lớp cũ chỉ vì phần mềm chuẩn hoá lại mã là chuyện không được phép. Hệ thống đọc mã
     * cũ ra đúng chương trình Foundation mà không sửa gì trên mã lớp. Thiếu GV Speaking.
     */
    code: 'UB FOU 07', branch: 'UB', kind: 'FOUND', route: null, isFastTrack: false,
    startDate: '2026-07-06', status: 'active',
    teachers: { listening: 'T_KIEN', reading: 'T_KIEN', writing: 'T_KIEN' },
    core: 'T_KIEN', note: 'Đã học hết chương trình. Thiếu GV Speaking.',
  },

  /* ------------------------------------------------------------------ PR-LT2a — Giữa khoá lớp thường (demo G1–G5, thêm CUỐI mảng) */
  {
    code: 'MB FOU 15', branch: 'MB', kind: 'FOU', route: null, isFastTrack: false,
    startDate: '2026-08-17', status: 'active',
    teachers: { listening: 'T_HA', reading: 'T_HA', writing: 'T_KHOA', speaking: 'T_TRANG' },
    core: 'T_HA', note: 'Tuần 5/8 — Progress Test tuần trước, Final Test W1 OCT.',
  },
  {
    code: 'MB BE 03', branch: 'MB', kind: 'BE', route: null, isFastTrack: false,
    startDate: '2026-08-10', status: 'active',
    teachers: { listening: 'T_HA', reading: 'T_HA', writing: 'T_KHOA', speaking: 'T_TRANG' },
    core: 'T_HA', note: 'Tuần 6/10 — Progress Test tuần trước.',
  },

  /* ------------------------------------------------------------------ PR-LT2b — Cuối khoá lớp thường (demo D10–D13, thêm CUỐI mảng) */
  {
    code: 'MB BE 04', branch: 'MB', kind: 'BE', route: null, isFastTrack: false,
    startDate: '2026-06-29', status: 'active',
    teachers: { listening: 'T_HA', reading: 'T_HA', writing: 'T_KHOA', speaking: 'T_TRANG' },
    core: 'T_KHOA', note: 'Tuần 11/10 — Final Test tuần trước; một số HV đã chuyển.',
  },
  {
    code: 'MB ELE 02', branch: 'MB', kind: 'ELE', route: null, isFastTrack: false,
    startDate: '2026-09-07', status: 'active',
    teachers: { listening: 'T_HA', reading: 'T_KHOA', writing: 'T_KHOA', speaking: 'T_TRANG' },
    core: 'T_HA', note: 'Tuần 2/10 — nhận HV lên từ BE có bổ trợ miễn phí.',
  },
];
