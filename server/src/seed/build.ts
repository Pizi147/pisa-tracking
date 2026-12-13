import {
  ATTEMPT_KIND_SHORT, PROGRAMME_TEMPLATES, boMonLich, categoryOf, cycleDeadline, issuesForTopic,
  hanDuyetDoiLan2, hanKyGhiKetQua, mondayOfDate, programmeOf,
  type AttemptKind,
} from '../../../shared/domain/index.ts';
import { addDays, normalizeName, nowIso, padCode } from '../util.ts';
import { ensurePeriod } from '../platform/week.ts';
import { LISTENING_BY_RAW, READING_BY_RAW, expectationFor, failingEntrySkills } from '../fasttrack/scoring.ts';
import { raiseSignal } from '../cases/signals.ts';
import { refreshRegularOutcome } from '../normal/regular.ts';
import { loadPrincipal } from '../permissions.ts';
import { DEMO_DATE, type CaseSeed, type CycleSeed, type TestSeed } from './journeys.ts';
import { STUDENTS } from './students.ts';

/**
 * DỰNG DỮ LIỆU TỪ KỊCH BẢN HÀNH TRÌNH — mục 11.2.
 *
 * File này KHÔNG chứa quyết định nghiệp vụ nào. Nó chỉ đọc kịch bản trong `students.ts` rồi
 * viết xuống đúng các bảng, theo đúng thứ tự đời thật:
 *
 *   học viên → ghi danh → lộ trình → lượt đánh giá → điểm → case → phương án → cập nhật
 *
 * BA LUẬT CỨNG, kiểm ngay khi ghi chứ không để sót vào dữ liệu:
 *   1. Không có ngày "đã hoàn thành" nào nằm sau ngày demo.
 *   2. Không lượt nào ở tương lai mà có điểm.
 *   3. Ngày ghi kết quả luôn ≥ ngày phương án bắt đầu.
 */

const NOW = nowIso();

/** Chặn mọi ngày "đã xảy ra" vượt quá ngày demo — dữ liệu mẫu phải theo đúng luật nó dạy. */
function past(d: string | null | undefined): string | null {
  if (!d) return null;
  return d > DEMO_DATE ? DEMO_DATE : d;
}

/** Số câu đúng tương ứng một band, để điểm thô của Listening/Reading hợp lệ. */
export function rawFor(skill: 'listening' | 'reading', band: number): number {
  const table = skill === 'listening' ? LISTENING_BY_RAW : READING_BY_RAW;
  for (let raw = 40; raw >= 0; raw -= 1) if (table[raw] <= band) return raw;
  return 0;
}

/** Bốn tiêu chí quanh band, để ô Writing/Speaking có dữ liệu chi tiết đọc được. */
export function criteriaFor(band: number): [number, number, number, number] {
  const step = 0.5;
  return [band, Math.max(0, band - step), band, Math.min(9, band + step)];
}

export type BuildCtx = {
  conn: any;
  adminId: number;
  branchId: Map<string, number>;
  classId: Map<string, number>;
  /** Mã người (T_*, MGR_*) → id tài khoản. */
  userId: Map<string, number>;
  /** Mã lớp → mã chi nhánh, để tra người của đúng nơi. */
  classBranch: Map<string, string>;
  nextStudentCode: () => string;
  /** Mã kịch bản (J01, S12…) → id học viên, do `buildJourneys` điền — bộ dựng Ý thức (`yThucSeed.ts`) đọc lại. */
  studentIdByCode?: Map<string, number>;
};

export type BuildCounts = {
  students: number; cycles: number; attempts: number; scores: number; skips: number;
  cases: number; interventions: number; followups: number; milestones: number;
  /** Tín hiệu từ điểm — đếm riêng vì nó KHÔNG phải case (mục 6.2). */
  signals: number;
};

export function buildJourneys(ctx: BuildCtx): BuildCounts {
  const { conn, adminId } = ctx;
  const counts: BuildCounts = {
    students: 0, cycles: 0, attempts: 0, scores: 0, skips: 0,
    cases: 0, interventions: 0, followups: 0, milestones: 0, signals: 0,
  };

  const journey = (sid: number, cycleId: number | null, type: string, date: string,
                   title: string, detail: string | null, ref?: { table: string; id: number }) =>
    conn
      .prepare(
        `INSERT INTO journey_events (student_id, cycle_id, event_type, event_date, title, detail,
                                     ref_table, ref_id, created_by, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(sid, cycleId, type, date, title, detail, ref?.table ?? null, ref?.id ?? null, adminId, NOW);

  for (const s of STUDENTS) {
    /* ---------------------------------------------------------------- 1. học viên */
    /* PR-XOA §2 (Q15): em đã thôi học thì đã ở Lưu trữ từ ngày thôi học — cùng luật `setStudentStatus`. */
    const finishedAt = s.status === 'finished' ? (s.finishedAt ?? null) : null;
    const info = conn
      .prepare(
        `INSERT INTO students (student_code, full_name, normalized_name, dob, email, branch_id, status,
                               consultant_name, note, finished_at, archived_at, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      /* PR-NHAP T8/H6: mọi em demo có email; J01 là HS cũ THIẾU email (không bật "Thiếu thông tin"). */
      .run(ctx.nextStudentCode(), s.name, normalizeName(s.name), s.dob ?? null,
           s.code === 'J01' ? null : `hv.${s.code.toLowerCase()}@demo.pisatracking.vn`,
           ctx.branchId.get(s.branch)!,
           s.status === 'finished' ? 'finished' : 'active',
           null, null, finishedAt, finishedAt, NOW);
    const sid = Number(info.lastInsertRowid);
    counts.students += 1;
    ctx.studentIdByCode?.set(s.code, sid);

    /* ---------------------------------------------------------------- 2. ghi danh */
    for (const e of s.enrollments) {
      const cid = ctx.classId.get(e.class);
      if (!cid) throw new Error(`Kịch bản ${s.code} nhắc tới lớp không có: ${e.class}`);
      conn
        .prepare(
          `INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, end_reason, created_at)
           VALUES (?,?,?,?,?,?,?)`,
        )
        .run(sid, cid, e.status === 'active' ? 'active' : e.status, e.from, e.to ?? null,
             e.handover ?? null, NOW);
      journey(sid, null, 'enrollment', e.from, `Vào lớp ${e.class}`, null);
      if (e.to) {
        /*
         * CHUYỂN LỚP VÀ KẾT THÚC LÀ HAI SỰ KIỆN KHÁC NHAU, và ghi chú bàn giao nằm ở sự
         * kiện chuyển lớp — đó là chỗ giáo viên mới đọc để biết em đang dở dang chuyện gì.
         */
        journey(
          sid, null, e.status === 'transferred' ? 'transfer' : 'finish', e.to,
          e.status === 'transferred' ? `Rời lớp ${e.class}` : `Kết thúc lớp ${e.class}`,
          e.handover ?? null,
        );
      }
    }

    /* ---------------------------------------------------------------- 3. từng lộ trình */
    /** Case đã đóng của CHÍNH em này, theo hạng mục — để case tái diễn nối vào đúng cái cũ. */
    const closedByTopic = new Map<string, number>();

    for (const cy of s.cycles) {
      const cycleId = insertCycle(ctx, sid, cy);
      counts.cycles += 1;
      journey(
        sid, cycleId, 'cycle_start', cy.startedAt,
        cy.route ? `Bắt đầu lộ trình ${cy.route}` : `Bắt đầu chương trình ${classProgramme(ctx, cy.classCode)}`,
        cy.target !== null && cy.target !== undefined ? `Target ${cy.target}` : null,
        { table: 'learning_cycles', id: cycleId },
      );

      /* --------------------------------------------------- 3a. lượt đánh giá và điểm */
      const attemptByNo = new Map<number, number>();
      for (const t of cy.tests) {
        const aid = insertAttempt(ctx, sid, cycleId, cy, t, counts);
        attemptByNo.set(t.no, aid);
        if (t.status === 'done') {
          journey(
            sid, cycleId, 'mock_result', weekEnd(t.week),
            `Kết quả ${testLabel(t)}`, scoreLine(t),
            { table: 'assessment_attempts', id: aid },
          );
        }
      }

      /* --------------------------------------------------- 3b. case và phương án */
      for (const c of cy.cases ?? []) {
        const caseId = insertCase(ctx, sid, cycleId, cy, c, attemptByNo, closedByTopic, counts);
        if (c.status === 'done') closedByTopic.set(c.topic, caseId);
      }

      /* --------------------------------------------------- 3c. tín hiệu từ điểm */
      for (const t of cy.tests) {
        const aid = attemptByNo.get(t.no);
        if (aid) academicSignals(ctx, sid, cycleId, aid, counts);
      }

      /* Lộ trình đã khép: ghi kết quả cuối, và nếu là kỳ thi thật thì nói rõ ra. */
      if (cy.status === 'completed' && cy.outcomeNote) {
        journey(
          sid, cycleId, cy.examMonth && cy.outcome !== 'unknown' ? 'exam_result' : 'finish',
          cy.endedAt ?? cy.startedAt,
          cy.outcome === 'reached' ? 'Đạt mục tiêu lộ trình'
            : cy.outcome === 'not_reached' ? 'Chưa đạt mục tiêu lộ trình'
            : 'Kết thúc lộ trình',
          cy.outcomeNote, { table: 'learning_cycles', id: cycleId },
        );
      }
    }
  }

  return counts;
}

/* ================================================================= chi tiết từng bảng */

function classProgramme(ctx: BuildCtx, classCode: string): string {
  const row = ctx.conn.prepare('SELECT programme_code FROM classes WHERE id = ?')
    .get(ctx.classId.get(classCode)) as any;
  const code = row?.programme_code as keyof typeof PROGRAMME_TEMPLATES | null;
  return code ? PROGRAMME_TEMPLATES[code].name : classCode;
}

function insertCycle(ctx: BuildCtx, sid: number, cy: CycleSeed): number {
  const { conn } = ctx;
  const programme = programmeOf(
    (conn.prepare('SELECT kind FROM classes WHERE id = ?').get(ctx.classId.get(cy.classCode)) as any)?.kind,
  );
  const info = conn
    .prepare(
      `INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score,
                                    start_period_id, exam_month, exam_period_id,
                                    baseline_score, baseline_source, baseline_note,
                                    started_at, ended_at, status, outcome, outcome_note, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(
      sid, cy.seq, cy.route ?? null, programme, cy.target ?? null,
      cy.startWeek ? ensurePeriod(cy.startWeek).id : null,
      cy.examMonth ?? null,
      cy.examWeek ? ensurePeriod(cy.examWeek).id : null,
      cy.baseline?.score ?? null, cy.baseline?.source ?? null, cy.baseline?.note ?? null,
      cy.startedAt, cy.endedAt ?? null,
      cy.status, cy.outcome ?? null, cy.outcomeNote ?? null, NOW,
    );
  return Number(info.lastInsertRowid);
}

function testLabel(t: TestSeed): string {
  return t.kind === 'mock' ? `MT${t.no}` : ATTEMPT_KIND_SHORT[t.kind as AttemptKind] ?? t.kind;
}

/** Chủ nhật của tuần — mốc "đã xong" của một lượt, và hạn gốc để tính hạn nhập điểm. */
function weekEnd(week: string): string {
  return addDays(week, 6);
}

function scoreLine(t: TestSeed): string | null {
  if (t.bands) {
    return Object.entries(t.bands).map(([k, v]) => `${k}: ${v}`).join(' · ');
  }
  if (t.ratios) {
    return Object.entries(t.ratios).map(([k, v]) => `${k}: ${v![0]}/${v![1]}`).join(' · ');
  }
  return null;
}

function insertAttempt(
  ctx: BuildCtx, sid: number, cycleId: number, cy: CycleSeed, t: TestSeed, counts: BuildCounts,
): number {
  const { conn } = ctx;
  const classIdOf = ctx.classId.get(cy.classCode)!;
  const period = ensurePeriod(t.week);
  /*
   * MỘT LƯỢT TRONG TƯƠNG LAI LUÔN Ở TRẠNG THÁI KẾ HOẠCH VÀ KHÔNG BAO GIỜ CÓ ĐIỂM.
   * Kịch bản có thể viết nhầm; chỗ này chặn lại thay vì để dữ liệu sai lọt vào bản demo.
   */
  const inFuture = t.week > DEMO_DATE;
  /*
   * "ĐÃ XONG" NGHĨA LÀ ĐỦ ĐIỂM MỌI KỸ NĂNG TRONG PHẠM VI YÊU CẦU — không phải "tuần đã trôi qua".
   *
   * Kịch bản khai `status: 'done'` để nói "đợt này đã diễn ra", nhưng một số kịch bản cố ý
   * chỉ có điểm vài kỹ năng (ví dụ J08 mới nhập 2/4). Tin theo lời khai thì màn hình ghi
   * "Đã xong" ngay cạnh câu "Có điểm 2/4 kỹ năng" — hai câu nói ngược nhau trên cùng một
   * thẻ. Nên ở đây tính lại từ chính số điểm trong kịch bản.
   */
  /* Bộ môn theo chương trình của lớp (seed dùng hằng số — FT 4 kỹ năng đánh giá, Pre FOU một ô `tong_hop`). */
  const boMon = boMonLich((conn.prepare('SELECT programme_code FROM classes WHERE id = ?').get(classIdOf) as any)?.programme_code);
  const scopeSkills = boMon.filter((k) => k !== t.skip);
  const scoredKeys = new Set<string>([
    ...Object.entries(t.bands ?? {}).filter(([, v]) => v !== undefined && v !== null).map(([k]) => k),
    ...Object.entries(t.ratios ?? {}).filter(([, v]) => !!v).map(([k]) => k),
  ]);
  const skillComplete = (skill: string) =>
    skill === 'writing'
      ? (scoredKeys.has('writing1') && scoredKeys.has('writing2')) || scoredKeys.has('writing')
      : scoredKeys.has(skill);
  const allScored = scopeSkills.length > 0 && scopeSkills.every(skillComplete);
  const status = inFuture ? 'planned' : t.status === 'done' && !allScored ? 'planned' : t.status;

  const info = conn
    .prepare(
      `INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id,
                                        planned_period_id, plan_source, status,
                                        target_at_attempt, note,
                                        deadline_override, deadline_override_by,
                                        deadline_override_at, deadline_override_reason,
                                        created_by, created_at)
       VALUES (?,?,?,?,?,?, 'manual', ?,?,?,?,?,?,?,?,?)`,
    )
    .run(cycleId, sid, t.no, t.kind, classIdOf, period.id, status,
         cy.target ?? null, t.note ?? null,
         t.deadlineOverride?.date ?? null,
         t.deadlineOverride ? ctx.userId.get(t.deadlineOverride.by) ?? ctx.adminId : null,
         t.deadlineOverride ? NOW : null,
         t.deadlineOverride?.reason ?? null,
         ctx.adminId, NOW);
  const aid = Number(info.lastInsertRowid);
  counts.attempts += 1;

  if (t.skip) {
    conn
      .prepare('INSERT INTO attempt_skill_skips (attempt_id, skill, reason, created_by, created_at) VALUES (?,?,?,?,?)')
      .run(aid, t.skip, 'Head chốt trước: đợt này không yêu cầu kỹ năng đó.', ctx.adminId, NOW);
    counts.skips += 1;
  }

  /*
   * BỐN DÒNG LỊCH KỸ NĂNG. Mặc định cả bốn cùng tuần của đợt; kịch bản nào khai `skillWeeks`
   * thì kỹ năng đó có tuần riêng và được đánh dấu 'manual' — một người đã chốt riêng cho nó.
   *
   * Trạng thái thi để 'scheduled', trừ kỹ năng đã có điểm trong chính kịch bản này: có điểm
   * thì chắc chắn đã thi. KHÔNG dựng sẵn trạng thái vắng ở đây — vắng là một xác nhận của
   * người, và bộ demo nào cần nó thì khai riêng.
   */
  for (const skill of boMon) {
    const ownWeek = t.skillWeeks?.[skill as keyof NonNullable<typeof t.skillWeeks>];
    const skillPeriod = ownWeek ? ensurePeriod(ownWeek) : period;
    const didSit = !inFuture && skillComplete(skill);
    conn
      .prepare(
        `INSERT INTO attempt_skills (attempt_id, skill, required, scope_reason, planned_period_id,
                                     plan_source, sit_status, created_at)
         VALUES (?,?,?,?,?,?,?,?)`,
      )
      .run(
        aid, skill, t.skip === skill ? 0 : 1,
        t.skip === skill ? 'Head chốt trước: đợt này không yêu cầu kỹ năng đó.' : null,
        skillPeriod.id, ownWeek ? 'manual' : 'auto',
        didSit ? 'sat' : 'scheduled', NOW,
      );
  }

  /*
   * EM VẮNG BUỔI THI (mục 10.6) — chỉ dựng khi kịch bản khai rõ.
   *
   * Vắng là một XÁC NHẬN CỦA NGƯỜI, có tên và có thời điểm; ô điểm trống không đủ để kết
   * luận. Nên ở đây ghi đủ `sit_by` và `sit_note` — nếu không, bộ kiểm tra bắt ngay một
   * trạng thái vắng không ai nhận đã xác minh.
   */
  if (t.absent) {
    const core = conn
      .prepare(
        `SELECT user_id FROM teacher_assignments
          WHERE class_id = ? AND is_core = 1 AND status = 'active' ORDER BY id LIMIT 1`,
      )
      .get(ctx.classId.get(cy.classCode)) as any;
    const who = ctx.userId.get(t.absent.by ?? '') ?? core?.user_id ?? ctx.adminId;
    conn
      .prepare(
        `UPDATE attempt_skills
            SET sit_status = 'absent', sit_by = ?, sit_at = ?, sit_note = ?,
                absence_move_count = ?, updated_at = ?
          WHERE attempt_id = ? AND skill = ?`,
      )
      .run(who, NOW, t.absent.note ?? 'GVCN xác minh học viên không tới buổi thi',
           t.absent.moveCount ?? 0, NOW, aid, t.absent.skill);

    /*
     * ĐỀ NGHỊ ĐANG CHỜ DUYỆT (PR-MT, T42 + K4-04): gửi hôm nay, hạn hết CHỦ NHẬT TUẦN GỬI; tuần đích là tuần kế tiếp của lịch, hoặc
     * tuần chưa bắt đầu gần nhất nếu tuần đó đã qua. Suy từ chính lịch và cùng hàm luật với máy chủ — không gõ tay.
     */
    if (t.absent.pending) {
      const cur = t.skillWeeks?.[t.absent.skill] ?? t.week;
      const keTiep = addDays(cur, 7);
      const to = ensurePeriod(keTiep > DEMO_DATE ? keTiep : addDays(mondayOfDate(DEMO_DATE), 7));
      conn
        .prepare(
          `INSERT INTO skill_move_requests (attempt_id, skill, move_no, from_period_id, to_period_id,
                                            reason, requested_by, requested_on, decide_by, status,
                                            idempotency_key, created_at)
           VALUES (?,?,?,?,?,?,?,?,?, 'pending', ?, ?)
           ON CONFLICT(idempotency_key) DO NOTHING`,
        )
        .run(
          aid, t.absent.skill, (t.absent.moveCount ?? 0) + 1,
          ensurePeriod(cur).id, to.id,
          t.absent.reason ?? 'HV ốm, gia đình đã báo trước',
          who, DEMO_DATE, hanDuyetDoiLan2(DEMO_DATE),
          `seed-move:${aid}:${t.absent.skill}`, NOW,
        );
    }
  }

  /*
   * TUẦN KẾ HOẠCH HOÀN TẤT của đợt = tuần MUỘN NHẤT trong các kỹ năng bắt buộc (mục 10.7).
   * Đợt tách tuần vì thế nằm ở tuần của phần thi cuối cùng, và bảng kết quả theo tuần đếm
   * nó đúng một lần ở đó.
   */
  const latest = conn
    .prepare(
      `SELECT ask.planned_period_id AS id FROM attempt_skills ask
         JOIN report_periods pr ON pr.id = ask.planned_period_id
        WHERE ask.attempt_id = ? AND ask.required = 1
        ORDER BY pr.week_start DESC LIMIT 1`,
    )
    .get(aid) as any;
  if (latest?.id && latest.id !== period.id) {
    conn.prepare('UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?').run(latest.id, aid);
  }

  if (inFuture) return aid;

  const enteredAt = past(t.enteredOn ?? weekEnd(t.week)) ?? weekEnd(t.week);
  const enteredIso = `${enteredAt}T09:00:00.000Z`;

  /* Fast Track: band từng ô nhập. Ô không có trong kịch bản = CHƯA NHẬP, không ghi dòng nào. */
  for (const [skill, band] of Object.entries(t.bands ?? {})) {
    if (band === undefined || band === null) continue;
    const raw = skill === 'listening' || skill === 'reading'
      ? rawFor(skill as 'listening' | 'reading', band) : null;
    const cr = skill === 'listening' || skill === 'reading' ? null : criteriaFor(band);
    conn
      .prepare(
        `INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total, c1, c2, c3, c4,
                                        band, result_date, entered_by, entered_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(aid, skill, raw, raw === null ? null : 40,
           cr?.[0] ?? null, cr?.[1] ?? null, cr?.[2] ?? null, cr?.[3] ?? null,
           band, enteredAt, ctx.adminId, enteredIso);
    counts.scores += 1;
  }

  /* Normal: điểm đạt / tổng điểm. Không quy về band, không quy về phần trăm. */
  for (const [skill, pair] of Object.entries(t.ratios ?? {})) {
    if (!pair) continue;
    conn
      .prepare(
        `INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total,
                                        band, result_date, entered_by, entered_at)
         VALUES (?,?,?,?,?,?,?,?)`,
      )
      .run(aid, skill, pair[0], pair[1], null, enteredAt, ctx.adminId, enteredIso);
    counts.scores += 1;
  }

  return aid;
}

/**
 * TÍN HIỆU HỌC THUẬT CỦA MỘT ĐỢT, và ba kết cục có thật của chúng.
 *
 * Mọi môn dưới kỳ vọng đều sinh một tín hiệu — đó là luật (mục 6.2). Nhưng một tín hiệu
 * không nằm mãi ở trạng thái chờ, nên bộ demo phải bày ra cả ba đường nó có thể đi:
 *
 *   linked   kịch bản có case cho hạng mục đó  → giáo viên đã xác minh và mở/nối case
 *   noted    đợt đã xa mà kịch bản không có case → giáo viên đã xem, thấy không cần mở case
 *   pending  đợt gần đây, chưa ai xem          → việc đang chờ, có hạn ba ngày
 *
 * Nếu để tất cả ở `pending` thì mở bản demo ra là một màn hình đỏ quá hạn, và người xem sẽ
 * học sai rằng trung tâm đang bỏ bê mọi học viên.
 */
function academicSignals(
  ctx: BuildCtx, sid: number, cycleId: number, attemptId: number, counts: BuildCounts,
) {
  const { conn } = ctx;
  const a = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  if (!a || a.status === 'cancelled') return;

  const scores = conn
    .prepare('SELECT skill, band, raw_score, raw_total FROM assessment_scores WHERE attempt_id = ?')
    .all(attemptId) as any[];
  if (!scores.length) return;

  const prog = a.class_id
    ? (conn
        .prepare(
          `SELECT p.scoring_mode AS mode FROM classes c
             LEFT JOIN programmes p ON p.code = c.programme_code WHERE c.id = ?`,
        )
        .get(a.class_id) as any)
    : null;
  const isRatio = prog?.mode === 'ratio';
  /*
   * PR-LT2a (N4): LỚP THƯỜNG không còn tín hiệu chờ xác minh. Giữa khoá của em ĐANG HỌC đi đường thật (Case tự tạo + PA Bổ trợ + Trao đổi với PH —
   * `refreshRegularOutcome`); Cuối khoá không sinh gì; lộ trình đã khép thì không mở Case mới.
   */
  if (isRatio) {
    const dangHoc = (conn.prepare('SELECT status FROM learning_cycles WHERE id = ?').get(cycleId) as any)?.status === 'active';
    /* Bài Giữa khoá đã XA (> 2 tuần trước ngày demo) mà kịch bản không có Case thì thôi — cùng ngưỡng "stale" cũ; không dựng nợ Case giả cho cả lịch sử. */
    const gan = addDays(weekStartOfRow(conn, a) ?? DEMO_DATE, 14) > DEMO_DATE;
    if (a.kind === 'progress' && dangHoc && gan) refreshRegularOutcome(loadPrincipal(ctx.adminId), attemptId);
    return;
  }

  /* Môn nào dưới kỳ vọng (Fast Track — band). */
  const expectation = expectationFor(a.target_at_attempt, a.attempt_no,
    (conn.prepare('SELECT route FROM learning_cycles WHERE id = ?').get(a.cycle_id) as any)?.route);
  const entry: Record<string, number | null> = {};
  for (const r of scores) entry[r.skill] = r.band;
  const skips = (conn
    .prepare('SELECT skill FROM attempt_skills WHERE attempt_id = ? AND required = 0')
    .all(attemptId) as any[]).map((r) => r.skill as string);
  const failing: string[] = failingEntrySkills(expectation, entry as any, skips);
  if (!failing.length) return;

  const detectedOn = weekStartOfRow(conn, a) ?? DEMO_DATE;
  /* Ngày ghi nhận tín hiệu = lúc điểm được nhập, không lùi về thứ Hai tuần thi. */
  const raisedOn = past(detectedOn) ?? detectedOn;
  /*
   * HAI TUẦN: quá mốc này thì giáo viên bộ môn chắc chắn đã xem — hạn xác minh chỉ có ba
   * ngày. Để ngưỡng quá dài thì mở bản demo ra là một màn hình đỏ quá hạn, và người xem sẽ
   * học sai rằng trung tâm đang bỏ bê mọi học viên (mục 18.2).
   *
   * Trường hợp QUÁ HẠN vẫn phải có, nhưng là vài ca có chủ đích trong kịch bản, không phải
   * hệ quả của một ngưỡng đặt bừa.
   */
  const stale = addDays(detectedOn, 14) <= DEMO_DATE;

  for (const skill of failing) {
    const category = categoryOf(skill);
    if (!category) continue;
    const signal = raiseSignal({
      actorUserId: ctx.adminId,
      studentId: sid, cycleId, attemptId, classId: a.class_id ?? null,
      skill, category,
      band: scores.find((r) => r.skill === skill)?.band ?? null,
      expectation, sosLevel: a.sos_level ?? null,
      detectedOn, raisedOn,
    });
    counts.signals += 1;
    if (signal.status !== 'pending') continue;

    const owner = conn
      .prepare('SELECT owner_user_id AS id FROM case_signals WHERE id = ?')
      .get(signal.id) as any;
    const linked = conn
      .prepare(
        `SELECT id FROM sos_cases
          WHERE student_id = ? AND COALESCE(cycle_id, 0) = ?
            AND category = ? ORDER BY id DESC LIMIT 1`,
      )
      .get(sid, cycleId, category) as any;

    if (linked) {
      conn
        .prepare(
          `UPDATE case_signals SET status = 'linked', case_id = ?, resolved_by = ?, resolved_at = ?,
                  resolution_note = ?, updated_at = ? WHERE id = ?`,
        )
        .run(linked.id, owner?.id ?? ctx.adminId, NOW,
             'Giáo viên bộ môn đã xác minh và đưa vào case của kỹ năng này.', NOW, signal.id);
    } else if (stale) {
      conn
        .prepare(
          `UPDATE case_signals SET status = 'noted', resolved_by = ?, resolved_at = ?,
                  resolution_note = ?, updated_at = ? WHERE id = ?`,
        )
        .run(owner?.id ?? ctx.adminId, NOW,
             'Đã xem lại bài của HV: lần này HV mất điểm ở một dạng bài lạ, không phải vấn đề kéo dài. '
             + 'Chưa cần mở case, sẽ theo dõi ở đợt sau.',
             NOW, signal.id);
    }
    /* Còn lại để nguyên `pending`: đó là việc đang chờ, và bản demo cần có nó. */
  }
}

/** Thứ Hai của tuần kế hoạch hoàn tất của một đợt — chỉ dùng trong lúc dựng bộ demo. */
function weekStartOfRow(conn: any, a: any): string | null {
  if (!a.planned_period_id) return null;
  const r = conn.prepare('SELECT week_start FROM report_periods WHERE id = ?').get(a.planned_period_id) as any;
  return r?.week_start ?? null;
}

function insertCase(
  ctx: BuildCtx, sid: number, cycleId: number, cy: CycleSeed, c: CaseSeed,
  attemptByNo: Map<number, number>, closedByTopic: Map<string, number>, counts: BuildCounts,
): number {
  const { conn } = ctx;
  const category = categoryOf(c.topic);
  const attemptId = c.fromTest ? attemptByNo.get(c.fromTest) ?? null : null;
  const originKind = c.originKind ?? (attemptId ? 'mock' : 'teacher_report');

  /*
   * ĐỊNH DANH CASE: một em × một hạng mục × một lộ trình = MỘT case.
   *
   * Hai ngoại lệ, và cả hai đều có chủ ý:
   *   · `parallel` — hai vấn đề khác nhau trong cùng một hạng mục, mở song song;
   *   · case TÁI DIỄN — case cũ đã đóng, mở case mới nối vào nó.
   * Cả hai đều để `dedup_key` trống, vì chúng cố tình KHÔNG phải cùng một bản ghi.
   */
  const previousCaseId = c.linksPreviousOf ? closedByTopic.get(c.linksPreviousOf) ?? null : null;
  /*
   * CASE TÁI DIỄN NHẬN LẠI KHOÁ CHỐNG TRÙNG, và case CŨ nhả khoá ra.
   *
   * Đây đúng là cách engine làm khi một case đã chốt mà em yếu lại: case cũ giữ nguyên kết
   * quả của nó nhưng thôi giữ chỗ, để case mới trở thành case đang có hiệu lực ở hạng mục
   * đó. Nếu case cũ giữ khoá thì case mới không tồn tại song song được, và lần yếu lại sau
   * nữa sẽ lặng lẽ ghi đè lên lịch sử.
   */
  if (previousCaseId) {
    conn.prepare('UPDATE sos_cases SET dedup_key = NULL, updated_at = ? WHERE id = ?')
      .run(NOW, previousCaseId);
  }
  const dedupKey = c.parallel ? null : `a:${sid}:${cycleId}:${category}`;

  /* PR-LT2a (T58): Case của LỚP THƯỜNG (lộ trình không route) không có mức SOS — kịch bản cũ ghi `sosLevel` thì bỏ. */
  const laThuong = (conn.prepare('SELECT route FROM learning_cycles WHERE id = ?').get(cycleId) as any)?.route == null;
  const sosLv = laThuong ? null : c.sosLevel ?? null;
  const ownerId = c.owner ? ctx.userId.get(c.owner) ?? null : null;
  const reporterId = c.reportedBy ? ctx.userId.get(c.reportedBy) ?? null : (ownerId ?? null);

  const info = conn
    .prepare(
      `INSERT INTO sos_cases (attempt_id, student_id, cycle_id, topic, category,
                              dedup_key, parallel, previous_case_id, owner_user_id, title,
                              origin_kind, detected_at, reported_by, summary, urgency, sos_level,
                              status, disposition, disposition_note, outcome, outcome_note,
                              closed_by, closed_at, created_at, tam)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(
      attemptId, sid, cycleId, c.topic, category,
      dedupKey, c.parallel ? 1 : 0, previousCaseId, ownerId, c.title ?? null,
      originKind, c.detectedAt, reporterId, c.summary, c.urgency ?? 'attention',
      sosLv,
      c.status, c.disposition ?? null, c.dispositionNote ?? null,
      c.outcome ?? null, c.outcomeNote ?? null,
      c.status === 'done' ? (ctx.userId.get(c.closedBy ?? '') ?? ownerId ?? ctx.adminId) : null,
      c.status === 'done' ? past(c.closedOn ?? c.detectedAt) : null,
      NOW, c.tam ? 1 : 0,
    );
  const caseId = Number(info.lastInsertRowid);
  counts.cases += 1;

  /*
   * PHÂN LOẠI VẤN ĐỀ, GHI NGAY CÙNG CASE (mục 6.4).
   *
   * Case không phân loại không vào được bảng phân tích của lớp lẫn trang Thực trạng, nên
   * một bộ demo thiếu phân loại sẽ bày ra hai màn hình rỗng. Mã phải thuộc đúng hạng mục —
   * sai thì dừng bộ dựng, vì một mã lạc hạng mục làm hỏng cả cột tổng hợp về sau.
   */
  if (!issuesForTopic(c.topic).some((i) => i.code === c.primaryCode)) {
    throw new Error(
      `Kịch bản sai: phân loại "${c.primaryCode}" không thuộc hạng mục "${c.topic}".`,
    );
  }
  conn
    .prepare(
      `INSERT INTO case_issues (case_id, role, taxonomy_code, skill, created_by, created_at)
       VALUES (?, 'primary', ?, ?, ?, ?)`,
    )
    .run(caseId, c.primaryCode, c.topic, reporterId ?? ownerId ?? ctx.adminId, NOW);

  /* Mốc MỞ, và mốc TÁI DIỄN ở mỗi lượt sau mà em vẫn yếu ở hạng mục này. */
  const milestone = (kind: string, aid: number | null, no: number | null, on: string) => {
    conn
      .prepare(
        `INSERT INTO case_milestones (case_id, kind, attempt_id, attempt_no, sos_level,
                                      occurred_on, created_by, created_at, dedup_key)
         VALUES (?,?,?,?,?,?,?,?,?)
         ON CONFLICT(dedup_key) DO NOTHING`,
      )
      .run(caseId, kind, aid, no, sosLv, on, ctx.adminId, NOW,
           `ms:${caseId}:${kind}:${no ?? 0}`);
    counts.milestones += 1;
  };
  milestone('opened', attemptId, c.fromTest ?? null, c.detectedAt);
  /*
   * MỐC TÁI PHÁT NẰM Ở CASE CŨ, trỏ sang chuyện vừa xảy ra.
   *
   * Mở hồ sơ ra đọc case cũ là thấy ngay "sau đó em yếu lại" — không phải đọc hết danh sách
   * case rồi tự nối hai cái với nhau bằng mắt.
   */
  if (previousCaseId) {
    conn
      .prepare(
        `INSERT INTO case_milestones (case_id, kind, attempt_id, attempt_no, sos_level,
                                      occurred_on, note, created_by, created_at, dedup_key)
         VALUES (?, 'recurrence', ?,?,?,?,?,?,?,?)
         ON CONFLICT(dedup_key) DO NOTHING`,
      )
      .run(previousCaseId, attemptId, c.fromTest ?? null, sosLv, c.detectedAt,
           `Tái diễn ở một case mới: ${c.title ?? category}`, ctx.adminId, NOW,
           `rec:${previousCaseId}:${caseId}`);
    counts.milestones += 1;
  }
  for (const no of c.repeatsAt ?? []) {
    const aid = attemptByNo.get(no) ?? null;
    const t = cy.tests.find((x) => x.no === no);
    if (aid && t) milestone('repeat', aid, no, weekEnd(t.week));
  }

  /* ---------------------------------------------------------------- phương án */
  const plans = c.plans ?? [];
  let prevPlanId: number | null = null;
  let prevSuperseded = false;
  for (const p of plans) {
    const performer = ctx.userId.get(p.performer ?? '') ?? ownerId ?? ctx.adminId;
    const recorder = ctx.userId.get(p.recordedBy ?? '') ?? performer;
    const pending = p.approval?.state === 'pending';
    const declined = p.approval?.state === 'declined';
    /*
     * CHU KỲ CHỈ CHẠY TỪ LÚC ĐƯỢC PHÉP LÀM.
     *
     * Đang chờ duyệt thì chưa bắt đầu, nên không có hạn làm và không có hẹn xem lại — thúc
     * người ta làm một việc Quản lý chưa đồng ý là thúc sai người. Bị từ chối thì phương án
     * đó dừng hẳn ở đó.
     */
    const running = !pending && !declined && p.status !== 'completed' && p.status !== 'cancelled';
    /*
     * CHU KỲ TÍNH TỪ NGÀY ĐƯỢC DUYỆT, không phải từ ngày đề xuất (mục 7.7).
     *
     * Thời gian Quản lý cầm hồ sơ là thời gian của Quản lý; tính nó vào chu kỳ của giáo viên
     * là bắt người ta chịu trách nhiệm cho một khoảng họ không được phép làm gì.
     */
    const effectiveStart = p.approval?.state === 'approved' && p.approval.on
      ? p.approval.on : p.cycleStart;
    /*
     * HAI MỐC KHÁC NHAU (mục 8.3), không còn gộp làm một con số:
     *   · HẠN GHI KẾT QUẢ — hết Thứ Ba sau kỳ hai tuần đầu (OV-12a).
     *   · PR-SOS (Q28-4): KHÔNG còn dự kiến kết thúc — PA thường `followup_due` NULL.
     */
    const updateDue = hanKyGhiKetQua(effectiveStart);
    const due = cycleDeadline(effectiveStart);
    const pinfo = conn
      .prepare(
        `INSERT INTO case_interventions (case_id, kind, description, performer_user_id, recorded_by,
                                         status, planned_date, started_date, completed_date,
                                         cycle_no, cycle_started_on, action_due, followup_due,
                                         needs_approval, approval_state, approval_due,
                                         approval_by, approval_at, approval_note,
                                         closed_reason, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        caseId, p.kind, p.description, performer, recorder,
        declined ? 'cancelled' : p.status,
        p.cycleStart,
        pending || declined ? null : past(p.startedOn ?? effectiveStart),
        past(p.completedOn),
        p.cycleNo ?? 1,
        pending || declined ? null : effectiveStart,
        /* PR-SOS (Q28-4): `followupDue` của kịch bản (ngày cần báo lại) nay là hạn ghi kết quả — giữ nhịp quá hạn / hôm nay / còn hạn của demo. */
        running ? (p.actionDue ?? p.followupDue ?? updateDue) : null,
        null,
        p.approval ? 1 : 0,
        p.approval?.state ?? null,
        p.approval?.due ?? null,
        p.approval?.by ? ctx.userId.get(p.approval.by) ?? null : null,
        past(p.approval?.on),
        p.approval?.note ?? null,
        /*
         * ĐỀ XUẤT BỊ TỪ CHỐI KHÔNG PHẢI "BỊ THAY THẾ".
         *
         * `closed_reason = 'superseded'` có nghĩa là có một phương án khác đã thay chỗ nó, và
         * bảng kết quả đọc cột đó để biết phương án nào bị thay. Một đề xuất bị Quản lý từ
         * chối thì `approval_state` đã nói rõ chuyện gì xảy ra; ghi thêm "bị thay thế" là kể
         * một câu chuyện không có thật.
         */
        p.closedReason ?? null,
        NOW,
      );
    const planId = Number(pinfo.lastInsertRowid);
    counts.interventions += 1;

    /*
     * PHƯƠNG ÁN BỊ THAY THẾ trỏ sang phương án đã thay nó — lịch sử đọc được cả hai chiều,
     * và bảng kết quả biết rằng nó KHÔNG phải một thành công.
     */
    if (prevPlanId && prevSuperseded) {
      conn.prepare('UPDATE case_interventions SET superseded_by = ? WHERE id = ?').run(planId, prevPlanId);
    }
    prevPlanId = planId;
    prevSuperseded = p.closedReason === 'superseded';

    for (const f of p.followups ?? []) {
      /* Không bao giờ ghi kết quả trước ngày phương án bắt đầu. */
      const on = f.on < effectiveStart ? effectiveStart : (past(f.on) ?? effectiveStart);
      conn
        .prepare(
          `INSERT INTO case_followups (case_id, intervention_id, observed_on, observer_user_id,
                                       outcome, note, next_step, cycle_no, cycle_due, late,
                                       metrics, created_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        )
        .run(caseId, planId, on, ctx.userId.get(f.by ?? '') ?? performer,
             f.outcome, f.note, f.nextStep, p.cycleNo ?? 1, due, on > due ? 1 : 0,
             f.metrics ? JSON.stringify(f.metrics) : null, NOW);
      counts.followups += 1;
    }
  }

  return caseId;
}

export { padCode };
