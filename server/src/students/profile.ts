import { db, docTruoc, theoLo } from '../db.ts';
import { tachMaNhom } from '../cases/cases.ts';
import { datNho } from '../platform/nguCanhRequest.ts';
import { tuanDauLt, khongKyVong, laMtThem, daHuyThat, khongCoTest, xepLuot, monHocCua, ASSESSED_SKILLS, ROUTE_KHAC, tenKhac, BASELINE_SOURCE_LABEL, CYCLE_OUTCOME_LABEL, ENTRY_SKILLS, kyNangHuy, kyNangSosMt0, ketLuanKyVong, ASSESSED_SKILL_LABEL, INTERVENTION_KIND_LABEL, PERMISSIONS, caseHeadline, issueLabel, caseCategoryLabel, categoryOf, nhanLoTrinhMt, tenRoute, cauTomTat, ketQuaTestGanNhat, oHocThuat, oSapToi, oYThuc, trangThaiLichThi, tachNhanLichThi, bacHoacNgoaiThang, nhanLoaiXuLy, programmeOf, tenBacKe, tenMonNgan, mocKeTiep, LUOT_DA_XOA_SQL, LUOT_HUY_HET_SQL, studyWeekOf, tenMon, tuanHocTai, tuanLich, type AssessedSkill, type InterventionKind, kyNangXongThieu, kyThiCuaChuongTrinh, ketQuaKyThi, nhanBaiThuong, ATTEMPT_KIND_SHORT, laChuongTrinhGoc, laLienTuc, type ProgrammeCode, coONhapLienHe, docLayLai, duocDoiKck, chuMon, chuMonCt, type LienHe, locLienHe, boMonTheoLuot, daGhiLuot, huyVangKn, XEM_TOI_KHI_XONG, gopGvKyNang, khongChiaMon, monBanGiao } from '../../../shared/domain/index.ts';
import { outcomeGroup } from '../cases/effectiveness.ts';
import { demoToday } from '../demoConfig.ts';
import { soHanGio } from '../../../shared/domain/hienThiNgay.ts';
import { addDays, diffDays, notFound } from '../util.ts';
import { boVaiBpxl, can, scoreEditPath, chiXemLopCu, chiXemCaCn, chiXemLopDen, laAdminCua, napTruocPhamVi, require_, vaiPhVoiEm, vaiVoiEm, xemGhiChuHv, type Principal } from '../permissions.ts';
import { diemCuaLuot, entryBandsOf, kckCuaLuot, routeCuaLuot, scoresOf, skipsOf, tuanVangCu } from '../fasttrack/attempts.ts';
import { choSuaLichTest, laBpxlXepLich } from '../platform/moSuaLichTest.ts';
import { assessedBands, boTaskTrong, evaluateAttempt, expectationFor, type EntryBands } from '../fasttrack/scoring.ts';
import { evaluateRegular, isRatioClass, kemTenBai, tenBaiLop, nguongDatLop, isRatioCycle, programmeByCode, programmeCodeOfCycle, programmeOfClass } from '../normal/regular.ts';
import { cycleById, cyclesOf, currentCycle, duocDoiTarget, examPlanOf, targetRevisions } from '../fasttrack/cycles.ts';
import { docBangKyNang, ghiDuocPaMany, parseMetrics, skillSupportBoard } from '../cases/cases.ts';
import { missingForStudent } from '../classes/schedule.ts';
import { lopHocCua } from '../classes/loTrinhTiep.ts';
import { daiHocVien, lopTruocCua } from '../classes/daiChuyenLop.ts';
import { cuoiKhoaTheoHocVien, docCuoiKhoaHv, emConMiniTest, emLenFtTu, miniTestCuaHocVien, quyenGhiMiniTest, type EmCuoiKhoa } from '../normal/cuoiKhoa.ts';
import { mt0TheoLop } from '../normal/kyVong.ts';
import { LUOT_XEM_DUOC } from '../yThuc/sosCha.ts';
import { ensurePeriod, mondayOf } from '../platform/week.ts';
import { boTaskCuaDong, lichGopCua, loadSkillRows, monLuotSql, tuanTheoId } from '../fasttrack/skillSchedule.ts';
import { boMonThuong, duocDoiLoTrinh, duocDoiMon } from '../fasttrack/monDangKy.ts';
import { VE_LO_TRINH_CU, activeClassOf, canManageDiscipline, xemYThucHv } from '../yThuc/access.ts';
import { dongHocVien, khoangTamDung } from './tamDung.ts';
import { docViecCuaHocVien, viecCuaHocVien } from './viecHocVien.ts';
import { coKetQuaThi, trangThaiBuocTiep } from '../loTrinh/buocTiep.ts';
import { coTheNhapThiThat, sauThiCuaEm } from '../loTrinh/thiThat.ts';
import { thiThatCuaCycle } from '../loTrinh/banChup.ts';
import { coDauVao, dsTvv } from './students.ts';
import { dauVaoCua, luotDauVao } from '../loTrinh/dauVao.ts';
import { laGvLopDangHoc } from '../duyet/deXuatSua.ts';
import { docTrangThai, trangThaiYThuc } from '../yThuc/trangThai.ts';

/**
 * HỒ SƠ HỌC VIÊN — phần trả lời câu hỏi "em này đang thế nào" trong khoảng ba mươi giây.
 *
 * Mọi con số ở đây đều SUY RA từ dữ liệu đã có, không có ô nào để gõ tay. Người dùng không
 * bao giờ phải tự nhập "mức tiến bộ" hay "mức rủi ro" — nhập tay thì hai tháng sau không
 * ai biết con số đó dựa trên cái gì.
 *
 * Ba nguyên tắc xuyên suốt:
 *   1. THIẾU CĂN CỨ THÌ GHI "CHƯA RÕ", không dựng số thay thế.
 *   2. MỌI SO SÁNH PHẢI CÙNG THANG VÀ CÙNG LỘ TRÌNH. Điểm lộ trình trước không nói gì
 *      về Target lộ trình sau.
 *   3. KHÔNG DỰNG NHÃN TỔNG HỢP kiểu "đang ổn / có nguy cơ" khi chưa có quy tắc được
 *      chốt. Chỉ nói hai điều tách bạch: SO VỚI CHECKPOINT và CẦN CHÚ Ý.
 */

type SkillPoint = {
  kind: 'baseline' | 'official' | 'checkin';
  label: string;
  /** Mã tuần của lượt MT, ví dụ "W2 SEP 2026". Điểm đầu vào thì không có tuần. */
  week: string | null;
  band: number | null;
  detail: string | null;
};

function cycleLabel(c: any): string {
  if (c.route) return tenRoute(c)!;
  const prog = programmeByCode(c.programme_code)
    ?? (isRatioCycle(c) ? programmeByCode(programmeCodeOfCycle(c.id)) : null);
  return prog ? prog.name : `Lộ trình ${c.seq}`;
}


/**
 * Kết luận một lượt đánh giá bằng ĐÚNG bộ máy của loại lớp đó.
 *
 * Lớp thường chấm theo tỷ lệ điểm đạt/tổng điểm, không có band và không có Target IELTS. Đưa
 * lượt của lớp thường qua bộ máy FT thì mọi kỹ năng đều "chưa có band" và hồ sơ hiện ra
 * một bảng trống — sai mà trông như thiếu dữ liệu.
 */
const ctCuaLuot = (attempt: any) => (attempt.class_id ? programmeOfClass(attempt.class_id) : programmeByCode(attempt.cy_programme_code));
const chamTyLe = (attempt: any, prog: ReturnType<typeof programmeOfClass>): prog is NonNullable<typeof prog> => attempt.kind !== 'mt0' && prog?.scoringMode === 'ratio';   // PR-MT0: MT0 ở lớp thường vẫn band
const docDiemTyLe = (attemptId: number) => db().prepare('SELECT skill, raw_score, raw_total, no_show_cu FROM assessment_scores WHERE attempt_id = ?')
  .all(attemptId) as any[];
/** `pre`: danh sách gọi cho NHIỀU lượt nạp sẵn điểm / phạm vi / chương trình bằng vài câu (không hỏi lại theo từng lượt). */
/** `kyNang`: dòng `attempt_skills` đã nạp (OV-1c, xét chốt); bỏ trống → `loadSkillRows` (nhớ trong request GET). */
export function typedResult(attempt: any, pre?: { scores: any[]; skips: AssessedSkill[]; prog: ReturnType<typeof programmeOfClass> },
  kyNang?: Parameters<typeof kyNangXongThieu>[0]) {
  /* LECH-KHONG-LOP (`maCtCuaLuot`): lượt không lớp theo chương trình lộ trình — dòng cần `cy_programme_code` (thiếu = band như cũ). */
  const prog = pre ? pre.prog : ctCuaLuot(attempt);
  if (chamTyLe(attempt, prog)) {
    const rows = pre?.scores ?? docDiemTyLe(attempt.id);
    const lich = kyNang ?? lichGopCua([attempt.id]).get(attempt.id);
    const r = evaluateRegular(boMonTheoLuot(prog.skills, daGhiLuot(lich, rows), attempt.bo_mon), rows, prog.code, nguongDatLop(attempt.class_id, prog.code), attempt.created_at, lich as any);   // P13: bộ môn theo lượt
    return { mode: 'ratio' as const, ratio: r, ft: null };
  }
  const scores = pre?.scores ?? scoresOf(attempt.id);
  const r = evaluateAttempt(khongKyVong(attempt) ? null : attempt.target_at_attempt, attempt.attempt_no,   // PR-MT0: không kỳ vọng
    entryBandsOf(scores), pre?.skips ?? skipsOf(attempt.id), routeCuaLuot(attempt),
    kyNangXongThieu(kyNang ?? loadSkillRows([attempt.id]).get(attempt.id) ?? [], scores), kckCuaLuot(attempt), attempt.created_at);
  return { mode: 'ielts' as const, ratio: null, ft: r };
}

/**
 * ĐIỂM HIỆN TẠI theo TỪNG KỸ NĂNG.
 *
 * Cố tình KHÔNG ghép bốn kỹ năng mới nhất từ bốn lượt khác nhau thành một Overall: bốn
 * con số của bốn buổi khác nhau cộng lại không phải là một bài thi. Overall chỉ có khi
 * một lượt duy nhất có đủ bốn kỹ năng.
 */
function currentBands(attempts: any[]) {
  const per: Partial<Record<AssessedSkill, { band: number; attemptNo: number; week: string | null }>> = {};
  for (const a of attempts) {
    if (a.status === 'cancelled') continue;
    const bands = assessedBands(entryBandsOf(scoresOf(a.id)), boTaskTrong(skipsOf(a.id)));   // P8: chỉ học một task → Writing = task đó
    for (const s of ASSESSED_SKILLS) {
      if (per[s]) continue;                              // đã có lượt mới hơn
      const b = bands[s];
      if (b === null || b === undefined) continue;
      per[s] = { band: b, attemptNo: a.attempt_no, week: a.period_code ?? null };
    }
  }
  return per;
}

/**
 * VỊ TRÍ SO VỚI CHECKPOINT — dựa trên kỳ vọng ĐÃ CHỐT của chính lượt đó, không nội suy
 * theo tuần. "Tuần này lẽ ra phải được 6.0" là một con số bịa; kỳ vọng chỉ tồn tại ở
 * đúng các mốc MT.
 * TURSO-LOG-1311: `daTinh` = kết quả lượt hồ sơ vừa tính (`studentProfile`, cùng lượt) — trước tính lại, mỗi lượt một câu lịch kỹ năng.
 */
function checkpointView(attempts: any[], daTinh?: ReadonlyMap<number, ReturnType<typeof typedResult>>) {
  for (const a of attempts) {
    if (a.status === 'cancelled') continue;
    const t = daTinh?.get(a.id) ?? typedResult(a);
    if (t.mode === 'ratio') {
      const r = t.ratio!;
      if (r.failedCount === null) continue;
      return {
        attemptNo: a.attempt_no, kind: a.kind, mode: 'ratio' as const,
        week: a.period_code ?? null,
        coverage: `${r.scored}/${r.required}`,
        provisional: r.provisional,
        status: r.failedCount === 0 ? 'met' : 'below',
        expectation: null,
        skills: r.skills.map((s) => ({
          skill: s.skill, label: s.label, band: null, ratio: s.ratio,
          score: s.score, total: s.total,
          verdict: s.outcome === 'pass' ? true : s.outcome === 'fail' ? false : null,
        })),
      };
    }
    const r = t.ft!;
    if (r.sosLevel === null) {
      // Đủ điểm mà thiếu Target là một tình trạng RIÊNG, phải nói ra chứ không im lặng.
      if (r.complete && r.expectation === null) {
        return {
          attemptNo: a.attempt_no, kind: a.kind, mode: 'ielts' as const,
          week: a.period_code ?? null,
          coverage: `${r.scoredRequired}/${r.required.length}`,
          provisional: false, status: 'no_target' as const, expectation: null,
          skills: ASSESSED_SKILLS.map((s) => ({
            skill: s, label: ASSESSED_SKILL_LABEL[s], band: r.bands[s], ratio: null,
            score: null, total: null, verdict: null,
          })),
        };
      }
      continue;
    }
    const required = r.verdicts.filter((v) => v.required && v.band !== null);
    const allAbove = required.length > 0 && required.every((v) => v.band !== null && r.expectation !== null && v.band > r.expectation);
    return {
      attemptNo: a.attempt_no, kind: a.kind, mode: 'ielts' as const,
      week: a.period_code ?? null,
      coverage: `${r.scoredRequired}/${r.required.length}`,
      provisional: r.provisional,
      status: r.failedCount === 0 ? (allAbove ? 'above' : 'met') : 'below',
      expectation: r.expectation,
      skills: ASSESSED_SKILLS.map((s) => {
        const v = r.verdicts.find((x) => x.skill === s)!;
        return {
          skill: s, label: ASSESSED_SKILL_LABEL[s], band: v.band, ratio: null,
          score: null, total: null, verdict: v.passed,
        };
      }),
    };
  }
  return null;
}

/**
 * BIỂU ĐỒ TIẾN BỘ GỌN (mục 7.12.A).
 *
 * Một chuỗi điểm cho MỖI kỹ năng, để giao diện chỉ việc vẽ. Bốn quy tắc đã chốt, và ba
 * trong bốn là quy tắc về những thứ KHÔNG được làm:
 *
 * 1. MỘT THANG ĐIỂM MỘT LOẠT. Lớp Fast Track vẽ band 0–9 cùng đường kỳ vọng của từng mốc;
 *    lớp thường vẽ ĐIỂM GỐC dạng 13/30, tỷ lệ chỉ để đọc cho dễ. Hai bài khác đề khác thang
 *    không phải là hai điểm so được thẳng với nhau, nên không quy hết về phần trăm rồi vẽ
 *    một đường mượt.
 * 2. ĐIỂM CHÍNH THỨC VÀ ĐIỂM CÔ TỰ CHẤM LÀ HAI LOẠI. Chúng nằm cùng một biểu đồ nhưng
 *    KHÔNG nối chung một đường, và mang ký hiệu khác nhau.
 * 3. DƯỚI HAI ĐIỂM THÌ KHÔNG CÓ XU HƯỚNG. Một điểm duy nhất là một điểm, không phải một
 *    đường đi lên hay đi xuống. Trường hợp đó trả về `enough: false` để màn hình nói thẳng
 *    "chưa đủ dữ liệu".
 * 4. LỘ TRÌNH NÀO VẼ LỘ TRÌNH ẤY. Đổi chương trình là đổi thang điểm; hai giai đoạn tách
 *    nhau bằng chính bộ chọn lộ trình ở đầu trang, không trộn vào một biểu đồ.
 */
const docDiemTuCham = (caseIds: readonly number[]) => (caseIds.length ? db()
    .prepare(
      `SELECT observed_on, metrics FROM case_followups
        WHERE metrics IS NOT NULL AND case_id IN (${caseIds.map(() => '?').join(',')})
        ORDER BY observed_on`,
    )
    .all(...caseIds) as any[] : []);
const docDaiPa = (caseIds: readonly number[]) => (caseIds.length ? db()
    .prepare(
      `SELECT iv.id, iv.case_id, iv.kind, iv.description, iv.status, iv.approval_state,
              iv.started_date, iv.cycle_started_on, iv.completed_date, iv.followup_due,
              sc.category, sc.topic, sc.status AS case_status,
              (SELECT fu.outcome FROM case_followups fu
                WHERE fu.intervention_id = iv.id AND fu.outcome IS NOT NULL
                ORDER BY fu.observed_on DESC, fu.id DESC LIMIT 1) AS final_outcome
         FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
        WHERE iv.case_id IN (${caseIds.map(() => '?').join(',')})
          AND iv.status != 'cancelled'
        ORDER BY iv.id`,
    )
    .all(...caseIds) as any[] : []);
const docMocPa = (caseIds: readonly number[]) => (caseIds.length ? db()
    .prepare(
      `SELECT fu.observed_on, fu.outcome, fu.case_id, fu.intervention_id,
              sc.category, sc.topic
         FROM case_followups fu JOIN sos_cases sc ON sc.id = fu.case_id
        WHERE fu.case_id IN (${caseIds.map(() => '?').join(',')}) AND fu.outcome IS NOT NULL
        ORDER BY fu.observed_on`,
    )
    .all(...caseIds) as any[] : []);
function progressOf(
  attempts: any[],
  ratio: boolean,
  caseIds: number[],
  /** Mã chương trình của lộ trình (MH2: FOU G+V/P). */
  ct: string | null = null,
) {
  const conn = db();

  /* ---------------------------------------------- điểm chính thức, cũ → mới */
  const asc = [...attempts].reverse();
  type Point = {
    kind: 'official' | 'teacher';
    at: string | null; label: string;
    value: number | null; total: number | null; expectation: number | null;
  };
  const bySkill = new Map<string, Point[]>();
  const push = (skill: string, pt: Point) => {
    const cur = bySkill.get(skill) ?? [];
    cur.push(pt);
    bySkill.set(skill, cur);
  };

  for (const a of asc) {
    const label = ratio
      ? a.tenBai ?? nhanBaiThuong(a.kind, a.attemptNo)
      : `MT${a.attemptNo}`;
    if (ratio) {
      for (const sk of a.skills ?? []) {
        if (sk.score === null) continue;
        push(sk.skill, {
          kind: 'official', at: a.weekStart ?? null, label,
          value: sk.score, total: sk.total ?? null, expectation: null,
        });
      }
    } else {
      for (const sk of ASSESSED_SKILLS) {
        const band = a.bands?.[sk] ?? null;
        if (band === null) continue;
        push(sk, {
          kind: 'official', at: a.weekStart ?? null, label,
          value: band, total: null, expectation: a.expectation ?? null,
        });
      }
    }
  }

  /* ------------------------------------ điểm cô tự chấm, lấy từ các lần cập nhật Case */
  if (caseIds.length) {
    const rows = docDiemTuCham(caseIds);
    for (const r of rows) {
      /* N547 ③: lần chấm có band chung thì chỉ vẽ band đó (số câu / 40 và bốn tiêu chí là cách ra band). */
      const ds = parseMetrics(r.metrics) ?? [], coBand = ds.some((m) => !m.component && (m.band != null || m.total == null));
      for (const m of ds) {
        if (coBand && m.component) continue;
        /* Writing1/Writing2 của lớp Fast Track cùng thuộc đường Writing khi vẽ. */
        const skill = m.skill === 'writing1' || m.skill === 'writing2' ? 'writing' : m.skill;
        push(skill, {
          kind: 'teacher', at: r.observed_on, label: 'Cô đánh giá',
          value: m.band ?? m.score, total: m.band != null ? null : m.total ?? null, expectation: null,
        });
      }
    }
  }

  const skills = [...bySkill.entries()].map(([skill, points]) => {
    points.sort((x, y) => ((x.at ?? '') < (y.at ?? '') ? -1 : (x.at ?? '') > (y.at ?? '') ? 1 : 0));
    const official = points.filter((pt) => pt.kind === 'official');
    return {
      skill,
      label: ratio ? tenMon(ct, skill) : ASSESSED_SKILL_LABEL[skill as AssessedSkill] ?? caseCategoryLabel(skill),
      points,
      officialCount: official.length,
      /* Hai điểm chính thức trở lên mới nói được là lên hay xuống. */
      enough: official.length >= 2,
    };
  });
  /* Thứ tự cố định L·R·W·S để mắt quen chỗ, không đổi theo dữ liệu em nào nhiều điểm hơn. */
  const order = ['listening', 'reading', 'writing', 'speaking', 'tong_hop'];
  skills.sort((x, y) => order.indexOf(x.skill) - order.indexOf(y.skill));

  /*
   * KHOẢNG THỰC HIỆN PHƯƠNG ÁN, vẽ ở DẢI DƯỚI cùng trục thời gian với đường điểm (mục 4.4).
   *
   * Đây là thứ biến một biểu đồ điểm thành một biểu đồ ĐỌC ĐƯỢC: nhìn thấy em tụt ở MT2 rồi
   * có một khoảng tutor chạy suốt tháng 9 là một câu chuyện; nhìn thấy mỗi hai cái chấm thì
   * không.
   *
   * Nhưng đúng là KHÔNG kết luận hộ. Phần mềm chỉ bày ra hai thứ nằm cạnh nhau trên trục
   * thời gian; nó không viết "nhờ tutor nên tăng một band", vì thứ tự thời gian không phải
   * là quan hệ nhân quả và không ai đo được cái phản chứng.
   *
   * Nhóm THEO CASE để nhiều phương án không đổ thành một rừng vạch — một Case là một dải.
   */
  const bands = new Map<string, any[]>();
  if (caseIds.length) {
    const rows = docDaiPa(caseIds);
    for (const r of rows) {
      const cat = r.category ?? categoryOf(r.topic);
      if (!cat) continue;
      /* W1 và W2 của Fast Track cùng thuộc đường Writing khi vẽ, như điểm cô tự chấm. */
      const skill = cat === 'writing1' || cat === 'writing2' ? 'writing' : cat;
      const from = r.started_date ?? r.cycle_started_on ?? null;
      /* Chưa bắt đầu thì chưa có khoảng nào để vẽ — không lấy ngày lập kế hoạch làm ngày làm. */
      if (!from) continue;
      const list = bands.get(skill) ?? [];
      const running = r.status !== 'completed';
      list.push({
        id: r.id, caseId: r.case_id, kind: r.kind,
        kindLabel: tenKhac(r) ?? INTERVENTION_KIND_LABEL[r.kind as InterventionKind] ?? r.kind,
        description: r.description ?? null,
        from,
        /* Chưa xong thì dải kéo tới ngày dự kiến kết thúc, và giao diện vẽ nó mở đuôi. */
        to: r.completed_date ?? null,
        expectedTo: r.followup_due ?? null,
        running,
        /* Đang chờ Quản lý trả lời thì chu kỳ thực hiện CHƯA bắt đầu — vẽ khác hẳn. */
        pending: r.approval_state === 'pending',
        /*
         * KẾT QUẢ CUỐI của phương án, theo đúng cách đếm của mục 15.3 — để dải màu nói được
         * "đã xong và ăn thua" khác "đã xong mà không ăn thua". Phương án còn chạy thì chưa
         * có kết quả cuối, dù các chu kỳ giữa chừng đã ghi gì đi nữa.
         */
        outcome: running ? null : (r.final_outcome ?? null),
        result: running ? 'running' : outcomeGroup(r.final_outcome),
      });
      bands.set(skill, list);
    }
  }

  /*
   * CÁC LẦN ĐÁNH GIÁ HỖ TRỢ — mốc nhỏ trên chính dải phương án (mục 4.4). Đây là những lần
   * một người thật nhìn lại và ghi kết quả, nên nó là tin tức; `updated_at` của bản ghi thì
   * không.
   */
  const marks = new Map<string, any[]>();
  if (caseIds.length) {
    const rows = docMocPa(caseIds);
    for (const r of rows) {
      const cat = r.category ?? categoryOf(r.topic);
      if (!cat) continue;
      const skill = cat === 'writing1' || cat === 'writing2' ? 'writing' : cat;
      const list = marks.get(skill) ?? [];
      list.push({
        on: r.observed_on, outcome: r.outcome, caseId: r.case_id,
        /* Chấm phải rơi đúng thanh của phương án sinh ra nó, không rơi bừa lên thanh cùng case. */
        interventionId: r.intervention_id ?? null,
      });
      marks.set(skill, list);
    }
  }

  for (const sk of skills) {
    (sk as any).plans = bands.get(sk.skill) ?? [];
    (sk as any).reviews = marks.get(sk.skill) ?? [];
  }

  return { mode: ratio ? ('ratio' as const) : ('ielts' as const), skills };
}

/**
 * CÂU TÓM TẮT + BỐN Ô (PR-VAI-b Task 3, T72, K3-03) — mọi số từ CÙNG `board`, `viec`, `trangThaiYThuc`, `attempts`, `nextCheckpoint` đã nạp,
 * không câu SQL nào thêm. Mỗi ô một nguồn (Q7): Kết quả = `ketQuaTestGanNhat` · Học thuật = hàng Case mở của bảng kỹ năng ·
 * Ý thức = `trangThaiYThuc` · Sắp tới = mốc kế tiếp.
 */
function boOVaCau(i: {
  s: any; selected: any; attempts: any[]; board: { rows: any[]; chuongTrinh: string | null };
  viec: { cuaBan: any[]; nguoiKhac: any[] }; yThucEm: any; dai: any; thongTin: any; nextRow: any;
  cuoiKhoaDang: boolean; khoaHienTai: { tuanKetThuc: string | null } | null; today: string; huong: string | null;
  /** OV-11d (HV-11): em có lệnh / lộ trình Lên FT — Sắp tới ưu tiên MT0 (`mt0Ke`), không "xét lên {bậc kế}". */
  lenFt?: boolean; mt0Ke?: { id: number; tuan: string | null; soPhan: number } | null;
}) {
  const { s, selected, attempts, board, viec, yThucEm: em, dai, today } = i;
  const ct = board.chuongTrinh;
  const kck = !!selected?.khong_cam_ket;
  const kq = ketQuaTestGanNhat(attempts, today);
  const a = kq ? attempts.find((x) => x.id === kq.attemptId) : null;
  const ratio = a?.mode === 'ratio';
  const dauDot = (x: any) => (x.mode === 'ratio' ? x.tenBai ?? nhanBaiThuong(x.kind, x.attemptNo) : `MT${x.attemptNo}`);
  const tenKn = new Map(board.rows.filter((r) => !r.tuLopTruoc).map((r) => [r.category as string, r.label as string]));   // PR-UXF-b (R5-5): nhóm "Case bàn giao" không đè tên hàng chuẩn
  const vi = em?.viPham ? [...em.viPham.values()] as any[] : [];
  const quaHanYt = Math.max(0, ...vi.map((t) => t.quaHanNgay ?? 0)) || null;
  /* PR-UXF-b (Q14): MỘT số vi phạm còn mở — ô Ý thức (`soMo`) và panel Tạm dừng ("n vi phạm Ý thức đang chờ xử lý") cùng đọc nó. */
  const soViPhamMo = vi.filter((t) => t.t !== 'da_xu_ly' && !t.dung).length;   // Lưu trữ (26/11): vi phạm Dừng không còn mở
  const deXuatCho = em?.deXuat?.status === 'cho_duyet' ? nhanLoaiXuLy(em.deXuat.kind, em.deXuat.customName) : null;
  const keTiep = em?.keTiep ? nhanLoaiXuLy(em.keTiep.kind) : null;

  const tomTat = cauTomTat({
    dacBiet: s.status === 'finished' ? { loai: 'ket-thuc' }
      : s.status === 'inactive' ? { loai: 'tam-dung', tu: i.thongTin.tamDung?.tu ?? today }
      : dai?.loai === 'sap' && dai.lopDich ? { loai: 'sap-chuyen', lop: dai.lopDich.code, tuan: dai.tuan }
      : kck ? { loai: 'kck' } : null,
    ketQua: a && kq ? {
      dau: dauDot(a), ratio, sos: kq.sos, dat: kq.dat, overall: a.overall ?? null, kck, kckDuoi: kq.kckDuoi,
      soDat: !ratio ? 0 : a.nguongDat === 0 ? null : (a.skills ?? []).filter((x: any) => x.outcome === 'pass').length, soMon: a.required,
      monTruot: ratio ? (a.skills ?? []).filter((x: any) => x.outcome === 'fail').map((x: any) => tenMonNgan(ct, x.skill)) : [],
      phanTram: kq.phanTram, coDiem: kq.coDiem, chot: kq.chot,
    } : null,
    hoTro: board.rows.filter((r) => r.cases.some((c: any) => c.status !== 'done' && c.trangThaiV4?.k !== 'tam')).map((r) => r.label as string),   // OV-13a: Case tạm chưa là "đang hỗ trợ"
    /* Q31-8: câu như nhau với mọi người xem — không theo thứ tự "của bạn trước" (việc trùng hạn), mà hạn sớm → không hạn → khoá việc. */
    viec: [...viec.cuaBan, ...viec.nguoiKhac].sort((a, b) => soHanGio(a.han, a.gio, b.han, b.gio)
      || a.key.localeCompare(b.key, 'en', { numeric: true })).map((v) => ({ loai: v.loai, chu: v.chu, khoa: v.khoa, bien: v.bien, quaHanNgay: v.quaHanNgay, kyNangTen: v.kyNang ? tenKn.get(v.kyNang) ?? null : null })),
    yThuc: em && !em.tamDung ? { nhom: em.nhom ?? null, keTiep, han: em.han ?? null, quaHanNgay: quaHanYt, deXuat: deXuatCho } : null,
    homNay: today,
  });

  const nextA = i.nextRow ? attempts.find((x) => x.id === i.nextRow.id) : null;
  const luotFinal = attempts.find((x) => x.kind === 'final' && x.status !== 'cancelled' && x.scored > 0);
  const daCuoiKhoa = i.cuoiKhoaDang && !nextA && !!luotFinal;
  const pc = programmeOf(ct);
  const o = {
    /** Ô Kết quả: lượt + kỹ năng dưới kỳ vọng (mỗi mã một liên kết, G5) · KCK · hướng Cuối khoá. */
    ketQua: {
      kq, kck, ratio, overall: (a?.overall ?? null) as number | null,
      /* G5: mỗi mã liên kết tới lượt sinh ra điểm của CHÍNH kỹ năng đó (`bandAttemptId`), không phải lượt của ô. */
      duoi: board.rows.filter((r) => r.missed === true).map((r) => ({ ngan: (r.short ?? r.label) as string, kn: r.category as string, attemptId: (r.bandAttemptId ?? null) as number | null })),
      huong: ratio && a?.kind === 'final' ? i.huong : null,
    },
    hocThuat: oHocThuat(board.rows, s.status === 'inactive' ? i.thongTin.tamDung?.tu ?? null : null, today),
    yThuc: oYThuc(em ? {
      bacTen: bacHoacNgoaiThang(em.bac, em.xuLy, em.rf),
      nhom: em.nhom ?? null, soBatBuoc: em.soBatBuoc ?? 0, keTiep, han: em.han ?? null, quaHanNgay: quaHanYt, deXuat: deXuatCho,
      soMo: soViPhamMo, tamDung: !!em.tamDung || s.status === 'inactive',
    } : null, today),
    sapToi: ((st) => ({ ...st, attemptId: st.thi ? null : i.mt0Ke?.id ?? nextA?.id ?? null }))(oSapToi({
        ketLuan: s.status === 'finished' ? (selected?.outcome ? CYCLE_OUTCOME_LABEL[selected.outcome as keyof typeof CYCLE_OUTCOME_LABEL] ?? 'Kết thúc học' : 'Kết thúc học') : null,
        sauCuoiKhoa: daCuoiKhoa && !i.lenFt ? { tuanKetThuc: i.khoaHienTai?.tuanKetThuc ?? null, tenBai: luotFinal.tenBai } : null,   // OV-11d: đã chốt Lên FT — không còn "chờ Quản lý quyết định"
        next: i.mt0Ke ? { dau: 'MT0', attemptNo: 0, tuan: i.mt0Ke.tuan, soPhan: i.mt0Ke.soPhan, final: false, kyVong: null }
          : nextA ? {
          dau: dauDot(nextA), attemptNo: nextA.attemptNo, tuan: nextA.weekStart ?? null, soPhan: nextA.required, final: nextA.kind === 'final',
          kyVong: nextA.mode === 'ratio' ? null : expectationFor(selected?.target_score ?? null, nextA.attemptNo, selected?.route ?? null, i.nextRow?.created_at ?? null),   // QTV2-BAND: bản lúc tạo lượt
        } : null,
        ratio: i.mt0Ke ? false : !!nextA ? nextA.mode === 'ratio' : i.cuoiKhoaDang, kck: i.mt0Ke ? false : kck,
        bacKe: !i.lenFt && pc && pc !== 'FT' && laChuongTrinhGoc(pc) ? tenBacKe(pc as ProgrammeCode) : null, homNay: today,
        tamDung: s.status === 'inactive',
        thi: selected?.route ? trangThaiLichThi(selected, examPlanOf(selected), today) : null,
      })),
  };
  return { tomTat, o, soViPhamMo };
}

/**
 * DÒNG THÔNG TIN ĐẦU HỒ SƠ (PR-VAI-b Task 1, mockup 24 A/C/D1) — "em là ai":
 *   FT          MB FT 101 · LT1 · target 6.5 · tuần học 9 · dự kiến thi 06/2027 · GVCN …
 *   lớp thường  MB FOU 15 · FOU · tuần học 7/10 · Cuối khoá W4 OCT · Target 5.5 · thi IELTS dự kiến 06/2027 · GVCN …   (PR-NT 04/10)
 * FT đếm tuần học bằng `tuanHocTai` (PR-S6F-b D17 — một hàm cho đầu hồ sơ, chương Hành trình, panel Chuyển lớp / Lên lớp): bỏ tuần Tạm dừng; em đang dừng thì số dừng ở tuần trước tuần dừng.
 */
function dongThongTin(i: {
  s: any; current: any; khoa: { ma: string; tuanHienTai: number | null; tongTuan: number | null; tuanKetThuc: string | null } | null;
  gvcn: string | null; dangChay: any; today: string; startWeekSel: { cycleId: number; weekStart: string | null } | null;
  /** Kế hoạch thi đã tính của lộ trình đang xem — dùng lại khi trùng lộ trình đang chạy (không hỏi lại tuần thi). */
  keSel: { cycleId: number; ke: ReturnType<typeof examPlanOf> } | null;
  /** Tuần bài Cuối khoá đã xếp lịch của lớp đang học (cùng nguồn ô Sắp tới) — lớp thường ưu tiên tuần này, chưa có bài thì tuần kết thúc lớp. */
  tuanCuoiKhoa?: string | null; /** Lớp của lượt Final đó (đọc tên bài). */ lopId?: number | null;
}) {
  const { s, current, khoa, dangChay, today } = i;
  const dung = khoangTamDung([s.id])[s.id] ?? [];
  const dangDung = s.status === 'inactive' ? dung.find((k) => k.den === null) ?? null : null;
  const boi = dangDung?.boiId
    ? (db().prepare('SELECT full_name FROM users WHERE id = ?').get(dangDung.boiId) as any)?.full_name ?? null
    : null;
  const tamDung = dangDung ? { tu: dangDung.tu, lyDo: dangDung.lyDo, boi } : null;
  /* UI-CHART-D: mọi khoảng Tạm dừng (cả đã quay lại) — dải xám "Tạm dừng" trên chart D, không nối điểm qua khoảng dừng. */
  const khoangDung = dung.map(({ tu, den }) => ({ tu, den }));
  if (!current) return { lop: null, lopId: null, loTrinh: null, target: null, kck: false, tuanHoc: null, thiDuKien: null, thiIelts: null, gvcn: null, tamDung, khoangDung };

  let tuanHoc: { tuan: number | null; tong: number | null; dangDung: boolean } | null = null;
  let thiDuKien: { nhan: string; gt: string } | null = null;
  /* PR-NT (04/10): lớp thường cũng có Dự kiến thi IELTS — cùng công thức nhãn với FT (tháng / ngày / mã tuần). */
  const nhanThi = (cy: any) => {
    const ke = i.keSel && i.keSel.cycleId === cy.id ? i.keSel.ke : examPlanOf(cy);
    return ke.confidence === 'none' ? null
      : ke.confidence === 'month' ? ke.label   // OV-11d (CA2-9): "JAN 2027" — cùng `examPlanOf` với Học viên & Lớp
      : cy.exam_date ? ke.label : tuanLich(ke.weekStart, today);
  };
  let thiIelts: string | null = null;
  if (khoa) {
    if (khoa.tuanHienTai !== null && khoa.tuanHienTai >= 1) {
      /* OV-6b2: lớp liên tục (không số tuần) — "tuần học n", không "/tổng". */
      tuanHoc = khoa.tongTuan ? { tuan: Math.min(khoa.tuanHienTai, khoa.tongTuan), tong: khoa.tongTuan, dangDung: !!dangDung }
        : { tuan: khoa.tuanHienTai, tong: null, dangDung: !!dangDung };
    }
    const tuanCk = i.tuanCuoiKhoa ?? khoa.tuanKetThuc;
    /* Đợt 6: không còn lượt Final ở lớp đang học → tuần kết thúc lớp mang nhãn "Cuối khoá", không gán "Final Test". */
    if (tuanCk) thiDuKien = { nhan: i.tuanCuoiKhoa ? tenBaiLop(i.lopId, 'final', null) ?? ATTEMPT_KIND_SHORT.final : 'Cuối khoá', gt: tuanLich(tuanCk, today) };
    if (dangChay) thiIelts = nhanThi(dangChay);
  } else if (dangChay) {
    const batDau = dangChay.start_period_id
      ? (i.startWeekSel && i.startWeekSel.cycleId === dangChay.id ? i.startWeekSel.weekStart
        : (db().prepare('SELECT week_start FROM report_periods WHERE id = ?').get(dangChay.start_period_id) as any)?.week_start ?? null)
      : dangChay.started_at ?? null;
    /* Đang dừng: tuần học đứng ở tuần ngay trước tuần Tạm dừng (mockup 24 D1 "tuần học 14 · đang dừng"); dừng ngay tuần đầu → "đang dừng". */
    const th = batDau ? tuanHocTai(batDau, today, dung) : null;
    if (th) tuanHoc = { tuan: th.tuan, tong: null, dangDung: th.dangDung };
    /* LT-SV: một hàm trạng thái + một hàm nhãn ("Chưa chốt ngày thi 11/2026", "Thi 21/11 · còn 9 ngày"…) — không còn "dự kiến thi" cho mọi mức. */
    const lich = trangThaiLichThi(dangChay, i.keSel && i.keSel.cycleId === dangChay.id ? i.keSel.ke : examPlanOf(dangChay), today);
    if (lich.trangThai !== 'chua-co') thiDuKien = tachNhanLichThi(lich, today);
  }
  const ktDang = dangChay && !dangChay.route ? kyThiCuaChuongTrinh(dangChay.programme_code) : null;
  return {
    lop: current.class_code as string, lopId: current.class_id as number,
    /* FT: lộ trình LT1/RF… · lớp thường: mã chương trình. */
    loTrinh: khoa ? khoa.ma : dangChay ? tenRoute(dangChay) : null,
    /* OV-9: Target và dấu KCK tách — "6.5 · KCK", KCK chưa có Target "— · KCK". */
    target: (dangChay?.target_score as number | null | undefined) ?? null, kck: !!dangChay?.khong_cam_ket,
    tuanHoc, thiDuKien, thiIelts, lopThuong: !!khoa, gvcn: i.gvcn, tamDung, khoangDung,
    /* P13 KET-PET: Target điểm Cambridge (không định dạng band) + kết quả thi thật (Overall · Grade · CEFR, tính khi hiện). */
    ...(ktDang ? { kyThi: { ten: ktDang.ten, min: ktDang.min, max: ktDang.max }, thiThat: ketQuaKyThi(ktDang, { ...dangChay, target_score: dangChay.thi_that_target ?? dangChay.target_score }) } : {}),
  };
}

export function studentProfile(p: Principal, studentId: number, wantCycleId?: number | null, attemptId?: number | null) {
  const conn = db();
  docTruoc([() => dongHocVien(studentId), () => napTruocPhamVi([studentId])]);   // Đợt 86: phạm vi của HV đi cùng dòng HV, khỏi ba lượt kiểm quyền
  const s = dongHocVien(studentId);
  if (!s) throw notFound('Không tìm thấy học viên');
  require_(p, PERMISSIONS.STUDENT_VIEW, { studentId }, 'Học viên này nằm ngoài phạm vi bạn được xem.');

  /* Đợt 20 Việc 3 (N387): câu không chờ nhau đi chung lượt mạng, hai lô theo thứ tự dữ liệu cần: lô đầu là thứ lô sau cần (lộ trình, ghi danh) và câu một lượt, chuỗi nhiều lượt vào lô sau. Mỗi mục là đúng hàm mà thân hàm dưới gọi, với đúng tham số đó. */
  const docGhiDanh = () => conn
    .prepare(
      `SELECT e.*, c.code AS class_code, c.kind AS class_kind, c.lich_mt, c.route, c.status AS class_status, c.is_fast_track, b.name AS branch_name,
              rp.week_start AS class_start_week, c.programme_code AS class_programme_code, c.moc_lap AS class_moc_lap
         FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN branches b ON b.id = c.branch_id
         LEFT JOIN report_periods rp ON rp.id = c.start_period_id
        WHERE e.student_id = ? ORDER BY e.started_at DESC, e.id DESC`,
    )
    .all(studentId) as any[];
  const docTvv = () => conn.prepare('SELECT id, full_name AS ten FROM users WHERE id = ?').get(s.consultant_user_id) as any;
  const docTvvChon = () => (can(p, PERMISSIONS.STUDENT_EDIT, { studentId }) || can(p, PERMISSIONS.STUDENT_EDIT_INFO, { studentId }) ? dsTvv(studentId) : null);
  const docDeXuat = () => conn.prepare(`SELECT id, nguoi_xin, ly_do, du_lieu FROM yeu_cau_duyet
        WHERE loai = 'sua_thong_tin' AND doi_tuong_loai = 'student:target' AND doi_tuong_id = ? AND trang_thai = 'cho' ORDER BY id DESC LIMIT 1`).get(studentId) as any;
  const docYThuc = () => (xemYThucHv(p, studentId) ? trangThaiYThuc([studentId], demoToday()).get(studentId) ?? null : null);
  docTruoc([() => cyclesOf(studentId), docGhiDanh, () => s.consultant_user_id && docTvv(), docDeXuat, () => khoangTamDung([studentId])]);

  const allCycles = cyclesOf(studentId);
  /* N198: nhãn lộ trình FT theo thứ tự cùng loại (đếm trên danh sách đã nạp, không thêm câu). */
  const nhanLtCua = (c: any): string | null => c.route
    ? nhanLoTrinhMt({ route: c.route, routeTen: c.route_ten, thuTu: allCycles.filter((x: any) => x.route === c.route && x.route_ten === c.route_ten && x.id <= c.id).length }) || null
    : null;
  /*
   * R7 (PR-Qb): mở đúng đợt — `?dot=` chỉ ĐỔI lộ trình khi chưa ai chỉ định `cycleId` tường minh.
   * Đợt của học viên KHÁC bị bỏ qua thay vì lộ dữ liệu của em đó (không throw — về lộ trình đang chạy như bình thường).
   */
  const wantCycleFromAttempt = !wantCycleId && attemptId
    ? (conn.prepare('SELECT cycle_id FROM assessment_attempts WHERE id = ? AND student_id = ?').get(attemptId, studentId) as any)?.cycle_id ?? null
    : null;
  const selected = (wantCycleId ? cycleById(wantCycleId) : null)
    ?? (wantCycleFromAttempt ? cycleById(wantCycleFromAttempt) : null)
    ?? currentCycle(studentId)
    ?? allCycles[allCycles.length - 1]
    ?? null;
  if (selected && selected.student_id !== studentId) throw notFound('Lộ trình không thuộc học viên này');

  // NGÂN SÁCH TRUY VẤN (sửa sau rà #75, vấn đề 5): widen JOIN có sẵn để lấy tuần bắt đầu của lớp
  // — tránh gọi riêng `classProgressMany`/`isRatioClass` (bốn câu SQL cho một lớp) ở khối "khoa" dưới.
  const enrollments = docGhiDanh();
  const current = enrollments.find((e) => e.status === 'active') ?? null;
  /* Đợt 50b-2: chương trình của lộ trình đọc theo lớp HV học nó (bản chụp), Quản trị sửa chương trình cho lớp mở sau thì hồ sơ cũ không đổi. */
  const ctLoTrinh = (ma: string | null | undefined) => { const lop = enrollments.find((e) => e.class_programme_code === ma); return lop ? programmeOfClass(lop.class_id) : programmeByCode(ma); };
  const khongTestLt = khongCoTest({ moc_lap: ctLoTrinh(selected?.programme_code)?.lapMoiTuan });   // Đợt 50a
  /* TOC-4: `activeClassOf` (ghi danh `active`, id lớn nhất) tính từ dòng vừa đọc — khỏi một câu. */
  for (const c of allCycles as any[]) datNho(`chu-ky:${c.id}`, { route: c.route, khong_cam_ket: c.khong_cam_ket, status: c.status, programme_code: c.programme_code });   // `chuKyHoc`: khỏi một câu
  datNho(`lop-dang-hoc:${studentId}`, enrollments.filter((e) => e.status === 'active').sort((a, b) => b.id - a.id)[0]?.class_id ?? null);
  /* PR-VAI-b (KIỂM 5): Tạm dừng chuyển ghi danh sang `paused` nhưng em GIỮ lớp — đầu hồ sơ (lớp · GVCN · khoá) đọc ghi danh đó, không "Chưa xếp lớp". */
  const lopDangGiu = current ?? (s.status === 'inactive' ? enrollments.find((e) => e.status === 'paused') ?? null : null);

  /* RA-2511 (N57 / N63 ⑤): BPXL mở hồ sơ được nhưng KHÔNG có Case / PA (như `kiemXemCase`) — `cases`, PA trong `progress`, Mini Test rỗng. */
  const xemCase = can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: activeClassOf(studentId) ?? null, studentId });
  /* OV-13m: lộ trình FT mới nhất — chỉ chạy câu Bước tiếp khi đã có kết quả thi thật / đã chọn (đa số hồ sơ không tốn thêm câu nào). */
  const cuoiFt = (() => { const c = [...allCycles].sort((a: any, b: any) => b.seq - a.seq)[0] as any; return c?.route ? c : null; })();
  /* OV-13q: "Đã thi · chờ kết quả" / "chờ bước tiếp" — chỉ hỏi khi lộ trình FT mới nhất có thể đã thi (đa số hồ sơ không tốn thêm câu nào). */
  const coTheDaThi = !!cuoiFt && !cuoiFt.buoc_tiep && !s.archived_at && (coKetQuaThi(cuoiFt)
    || (cuoiFt.thi_that_ngay ?? cuoiFt.exam_date ?? cuoiFt.ended_at ?? '9999') < demoToday());   // LT-SV: tuần / tháng không phải ngày thi
  /** Mọi lượt của lộ trình; MT thêm mang sẵn điểm trong cùng câu, không thêm câu cho hồ sơ (CT-9). */
  const docLuotCa = () => selected
    ? conn
      .prepare(
        `SELECT a.*, c.code AS class_code, c.programme_code AS lop_ct, pr.code AS period_code, pr.week_start, pr.week_end AS period_end, (SELECT cy.route FROM learning_cycles cy WHERE cy.id = a.cycle_id) AS route, (SELECT cy.khong_cam_ket FROM learning_cycles cy WHERE cy.id = a.cycle_id) AS cy_kck,
                ${LUOT_HUY_HET_SQL('a')} AS huyHet, ${LUOT_XEM_DUOC} AS co_tuyen,
                CASE WHEN a.kind = 'mtp' THEN (SELECT json_group_object(sc.skill, sc.band) FROM assessment_scores sc WHERE sc.attempt_id = a.id AND sc.band IS NOT NULL) END AS diem_mtp,
                CASE WHEN a.kind = 'mtp' THEN (SELECT k.bo_task FROM attempt_skills k WHERE k.attempt_id = a.id AND k.skill = 'writing') END AS bo_task_mtp
           FROM assessment_attempts a
           LEFT JOIN classes c ON c.id = a.class_id
           LEFT JOIN report_periods pr ON pr.id = a.planned_period_id
          WHERE a.cycle_id = ? ${selected.route ? '' : `AND a.kind != 'mt0'`} AND NOT ${LUOT_DA_XOA_SQL('a')} ORDER BY a.attempt_no DESC`,   /* PR-MT0: bảng lớp thường không có MT0; Đợt 12: MT đã xoá không ở hồ sơ */
      )
      .all(selected.id) as any[]
    : [];
  const docLuot = () => docLuotCa().filter((a) => !laMtThem(a));
  const docCase = () => !xemCase ? [] as any[] : conn
    .prepare(
      `SELECT sc.*, cy.seq AS cycle_seq, cy.route, cy.programme_code AS cy_ct, u.full_name AS reporter_name,
              (SELECT COUNT(*) FROM case_interventions ci WHERE ci.case_id = sc.id AND ci.status != 'cancelled') AS iv_count,
              (SELECT MIN(followup_due) FROM case_interventions ci
                WHERE ci.case_id = sc.id AND ci.status != 'cancelled' AND ci.followup_due IS NOT NULL
                  AND NOT (ci.preset = 1 AND ci.confirmed_at IS NULL)
                  AND NOT EXISTS (SELECT 1 FROM case_followups f WHERE f.intervention_id = ci.id)) AS next_due,
              (SELECT ci.description FROM case_interventions ci WHERE ci.case_id = sc.id
                ORDER BY COALESCE(ci.completed_date, ci.started_date, ci.created_at) DESC LIMIT 1) AS last_iv,
              (SELECT ip.taxonomy_code || '|' || ip.taxonomy_version FROM case_issues ip
                WHERE ip.case_id = sc.id AND ip.role = 'primary' ORDER BY ip.id LIMIT 1) AS primary_ref,
              a.attempt_no AS attempt_no, a.kind AS attempt_kind, a.class_id AS attempt_class
         FROM sos_cases sc
         LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
         LEFT JOIN learning_cycles cy ON cy.id = sc.cycle_id
         LEFT JOIN users u ON u.id = sc.reported_by
        WHERE sc.student_id = ? ORDER BY (sc.status != 'done') DESC, sc.detected_at DESC, sc.id DESC`,
    )
    .all(studentId) as any[];
  /** Mọi người dạy lớp đang học; GVCN = dòng `isCore` đầu tiên theo id. */
  const docGv = () => (lopDangGiu
    ? (conn.prepare(
      `SELECT t.user_id, u.full_name, t.skill, t.is_core FROM teacher_assignments t JOIN users u ON u.id = t.user_id
        WHERE t.class_id = ? AND t.status = 'active' ORDER BY t.id`,
    ).all(lopDangGiu.class_id) as any[]).map((r) => ({ userId: r.user_id as number, ten: r.full_name as string, skill: r.skill as string | null, isCore: !!r.is_core }))
    : []);
  const docLopTruoc = () => (selected ? lopTruocCua(p, studentId, { tu: String(selected.started_at ?? '').slice(0, 10), den: selected.ended_at ? String(selected.ended_at).slice(0, 10) : null,
    nay: selected.id === ([...allCycles].reverse().find((c: any) => c.status === 'active') ?? allCycles[allCycles.length - 1])?.id }, lopDangGiu?.class_id ?? null)
    : { lopTruoc: [], moiVao: null });
  const docThiThatTruoc = () => conn.prepare(`SELECT ngay_thi, thi_that_l, thi_that_r, thi_that_w, thi_that_s, thi_that_khong_thi, outcome_score, target
            FROM thi_that_lich_su WHERE cycle_id = ? ORDER BY ngay_thi, id`).all(selected!.id) as any[];
  /* SUA-LUU-TRU + N363 (Đợt 24d): HV đã lưu trữ hoặc lộ trình đã kết thúc — đúng hàm máy chủ (`coTheNhapThiThat`: cả GVCN, GV lớp cuối).
     Lộ trình đang học: chỉ thêm Admin chi nhánh (RA-2511 Q4; vai khác đã có mục qua `canEdit` / `coTheSuaThem`), không thêm câu. */
  const docNhapThiThat = () => !!selected && (!!selected.route || !!kyThiCuaChuongTrinh(selected.programme_code))
    && (s.archived_at || selected.status !== 'active' ? coTheNhapThiThat(p, selected) : laAdminCua(p, { studentId }));
  const docSauThi = () => (coTheDaThi ? sauThiCuaEm(p, studentId, demoToday()) : null);
  const docBuocTiep = () => (cuoiFt && (coKetQuaThi(cuoiFt) || cuoiFt.buoc_tiep) ? trangThaiBuocTiep(p, cuoiFt.id) : null);
  const docLopHoc = () => lopHocCua(p, studentId, current, ((enrollments.find((e) => e.status === 'paused' || e.status === 'active') ?? enrollments.find((e) => e.status === 'completed'))?.class_status ?? 'finished') !== 'finished', enrollments);
  const docCaseCuaLuot = (idLuot: readonly number[]) => conn
      .prepare(`SELECT id, attempt_id, sos_level, status, urgency FROM sos_cases WHERE attempt_id IN (${idLuot.map(() => '?').join(',')})`)
      .all(...idLuot) as any[];
  const docLich = (idLuot: readonly number[]) => {
    const out: any[] = [];
    theoLo([...idLuot], (lo, ph) => { out.push(...conn.prepare(`SELECT attempt_id, skill, required, sit_status, absence_move_count, huy_vang, bo_task, scope_reason, ${monLuotSql('attempt_skills')} AS mon_luot,
                                         (SELECT rp.week_start FROM report_periods rp WHERE rp.id = attempt_skills.planned_period_id) AS tuan FROM attempt_skills WHERE attempt_id IN (${ph})`)
        .all(...lo) as any[]); });
    return out;
  };
  /* Cuối khoá lớp thường (`docCuoiKhoa`) và tuần kết thúc: đúng điều kiện nơi dùng. */
  const lopTyLe = current && !current.is_fast_track && !laLienTuc({ moc_lap: current.class_moc_lap }) && isRatioClass(current.class_id) ? current : null;
  const docCk: (() => unknown)[] = !lopTyLe ? [] : [...docCuoiKhoaHv(lopTyLe.class_id, [studentId]),
    ...(['FOU', 'BE', 'ELE'].includes(lopTyLe.class_programme_code) ? [() => emLenFtTu(studentId, lopTyLe.class_id), () => mt0TheoLop([{ sid: studentId, lop: lopTyLe.class_id, ct: lopTyLe.class_programme_code }])] : [])];
  /** Tuần cuối của lộ trình lớp thường: tuần bắt đầu + số tuần chương trình. */
  const tuanCuoi = () => {
    if (!selected) return null;
    const tpl = ctLoTrinh(selected.programme_code ?? programmeCodeOfCycle(selected.id));
    if (!isRatioCycle(selected) || !tpl?.weeks || !selected.start_period_id) return null;
    const start = tuanTheoId([selected.start_period_id]).get(selected.start_period_id);
    if (!start?.week_start) return null;
    const d = new Date(`${start.week_start}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + (tpl.weeks - 1) * 7);
    return ensurePeriod(d.toISOString().slice(0, 10));
  };
  const cuaLuot = (fn: (ids: number[]) => unknown) => () => { const ids = docLuot().map((a) => a.id as number); if (ids.length) fn(ids); };
  const cuaCase = (fn: (ids: readonly number[]) => unknown) => () => fn(docCase().map((c) => c.id as number));
  /** Đợt 44: nút "+ MT" ở thẻ Điểm — cùng luật máy chủ `xepMoi`, lộ trình Fast Track đang chạy. */
  const xepMt = () => !!selected?.route && selected.status === 'active' && !s.archived_at && choSuaLichTest(p, { classId: activeClassOf(studentId), studentId });
  /** Lượt có kỹ năng từng dời do vắng, đúng thứ tự `lichCua` bên dưới. */
  const coVang = (lich: readonly any[]) => [...new Set(lich.map((r) => r.attempt_id as number))].filter((id) => lich.some((r) => r.attempt_id === id && r.absence_move_count > 0));
  docTruoc([docLuot, xepMt, docCase, cuaLuot(docCaseCuaLuot), cuaLuot((ids) => tuanVangCu(coVang(docLich(ids)))), cuaLuot(diemCuaLuot),
    () => { for (const a of docLuot()) if (chamTyLe(a, ctCuaLuot({ ...a, cy_programme_code: selected!.programme_code }))) docDiemTyLe(a.id); }, docYThuc, docTvvChon, () => daiHocVien(p, studentId), docGv, docLopTruoc, docNhapThiThat, docSauThi, docBuocTiep, docLopHoc, docCuoiKhoa, () => xemCase && miniTestCuaHocVien([studentId]), () => selected?.start_period_id && tuanTheoId([selected.start_period_id]),
    () => selected?.route && docThiThatTruoc(), () => selected && targetRevisions(selected.id), cuaCase(docDiemTuCham), cuaCase(docDaiPa), cuaCase(docMocPa),
    ...docBangKyNang(p, studentId, selected?.id ?? null), ...docTrangThai([studentId]).map((f) => () => { if (xemYThucHv(p, studentId)) f(); }), ...docCk, tuanCuoi, ...(s.status === 'active' ? docViecCuaHocVien(p, studentId, current?.class_id ?? null) : [])]);

  // --------------------------------------------------------- lượt đánh giá của lộ trình
  const luotCa = docLuotCa(), attemptRows = xepLuot(luotCa.filter((a) => !laMtThem(a)).reverse()).reverse();
  for (const a of attemptRows) a.cy_programme_code = selected!.programme_code;   // LECH-KHONG-LOP: mọi lượt thuộc `selected` — `typedResult` chấm lượt không lớp theo lộ trình

  const caseByAttempt = new Map<number, any>();
  if (attemptRows.length) {
    const ids = attemptRows.map((a) => a.id);
    for (const r of docCaseCuaLuot(ids)) caseByAttempt.set(r.attempt_id, r);
  }
  /*
   * PR-HSM (F8, K4-33): nhãn "dời S" / "huỷ phần" ở bảng Mock Test — MỘT câu cả lô trên lịch từng kỹ năng.
   * PR-Dọn (Task 9a): CÙNG câu đó (bỏ lọc `required`) nạp sẵn phạm vi kỹ năng (`skipsOf`), và MỘT câu nạp điểm (`scoresOf`) cho mọi
   * lượt — trong request GET đặt vào bộ nhớ đúng khoá hai hàm đó dùng (`bo-mon:`, `diem:`), thay vì hai câu cho MỖI lượt. Lượt không có
   * dòng lịch nào (dữ liệu cũ) không nạp sẵn phạm vi: `skipsOf` tự đọc bảng cũ như trước.
   */
  const kyNangCua = new Map<number, any[]>();
  const lichCua = new Map<number, any[]>();
  if (attemptRows.length) {
    const ids = attemptRows.map((a) => a.id);
    for (const r of docLich(ids)) lichCua.set(r.attempt_id, [...(lichCua.get(r.attempt_id) ?? []), r]);
    diemCuaLuot(ids);   // TD2-a: nạp sẵn khoá `diem:` của `scoresOf` (một lần đọc dùng chung với `loadBundle`)
    for (const [id, rows] of lichCua) {
      const batBuoc = rows.filter((r) => r.required === 1).map(({ required: _, ...r }) => r);
      if (batBuoc.length) kyNangCua.set(id, batBuoc);
      datNho(`bo-mon:${id}`, [...rows.filter((r) => !r.required).map((r) => r.skill), ...boTaskCuaDong(rows)] as AssessedSkill[]);   // cùng luật `skipsOf` (P8 task bỏ, D7 môn bỏ)
    }
  }

  /* UI-HO-SO-HV (LUAT-NX-MT 7.4): tuần cũ của kỹ năng đã dời do vắng — ô điểm / hành trình ghi "vắng W3 SEP" (`chuDoiVang`). Một câu cho mọi lượt. */
  const vangCu = new Map<number, Record<string, string>>();
  for (const [k, v] of tuanVangCu(coVang([...lichCua.values()].flat()))) {   // chỉ lượt có kỹ năng từng dời — không thêm câu cho em không vắng
    const id = k.split(':', 1)[0], kn = k.slice(id.length + 1);   // môn tự đặt `m:<tên>` có dấu ":"
    vangCu.set(Number(id), { ...(vangCu.get(Number(id)) ?? {}), [kn]: v });
  }
  const typedCua = new Map<number, ReturnType<typeof typedResult>>();
  const attempts = attemptRows.map((a) => {
    const t = typedResult(a, undefined, lichCua.get(a.id) ?? []);
    typedCua.set(a.id, t);
    const c = caseByAttempt.get(a.id) ?? null;
    const base = {
      id: a.id, attemptNo: a.attempt_no, kind: a.kind, status: a.status, lichSu: !!a.lich_su, planSource: a.plan_source ?? null, ...kemTenBai(a.class_id, a.kind, a.attempt_no),
      classCode: a.class_code, periodCode: a.period_code, weekStart: a.week_start ?? null,
      /* N383: tuần của từng kỹ năng thi ở tuần KHÁC tuần của lượt (kỹ năng cùng tuần không ghi). */
      tuanKyNang: Object.fromEntries((kyNangCua.get(a.id) ?? []).filter((k) => k.sit_status !== 'cancelled' && k.tuan && k.tuan !== a.week_start).map((k) => [k.skill, k.tuan])) as Record<string, string>,
      mode: t.mode,
      /* K6-L01: lượt có tuyến Phối hợp SOS để mở. */ coTuyen: !!a.co_tuyen,
      caseId: c?.id ?? null, caseStatus: c?.status ?? null,
      /* PR-HSM (K4-33): kỹ năng từng dời do vắng / đang vắng · có phần bị huỷ mà lượt chưa huỷ. */
      doiKyNang: (kyNangCua.get(a.id) ?? []).filter((k) => k.absence_move_count > 0 || k.sit_status === 'absent').map((k) => k.skill as string),
      huyPhan: a.status !== 'cancelled' && (kyNangCua.get(a.id) ?? []).some(daHuyThat),
      ...huyVangKn(kyNangCua.get(a.id), scoresOf(a.id)),   // N314: bảng Mock Test nói rõ huỷ / vắng
      vangCu: vangCu.get(a.id) ?? null,
    };
    if (t.mode === 'ratio') {
      const r = t.ratio!;
      return {
        ...base, expectation: null, bands: null, overall: null, evaluable: null,
        skills: r.skills, scored: r.scored, required: r.required,
        complete: r.complete, provisional: r.provisional,
        sosLevel: r.sosLevel, scopeNote: null, tyLeTong: r.tyLeTong, nguongDat: r.passThreshold, mocNguong: r.mocNguong,   // UI-CHART-D: vạch "Đạt từ 70 %" của chart lớp thường   // PR-LT2a (T58): web dựng chữ kết quả qua nhanKetQuaThuong, không đọc sosLevel
      };
    }
    const r = t.ft!;
    /* PR-MT0 (T5): MT0 không có kỳ vọng / mức SOS — chỉ chip `W 4.0 SOS` (band ≤ Target − 2.0) để nhìn. */
    const mt0 = a.kind === 'mt0';
    /* UI-CHART-D: band từng ô nhập (W1 / W2 tách) + nhận xét bài MT của kỹ năng — chart D / nút Bảng đọc đủ MỌI lượt (`points` bảng kỹ năng chỉ 4 lượt cuối).
       Đọc từ điểm đã nạp sẵn (`diemCuaLuot`), không thêm câu SQL. Speaking chấm chéo chưa có nhận xét người chấm → nhận xét GV phụ trách (OV-13k). */
    const diem = scoresOf(a.id);
    return {
      ...base, expectation: r.expectation, bands: r.bands, overall: r.overall, evaluable: r.evaluable, skills: null, khongDuBoMon: r.khongDuBoMon,
      diemKn: Object.fromEntries(diem.map((x) => [x.skill, x.band])),
      nhanXet: Object.fromEntries(diem.flatMap((x) => { const nx = x.comment ?? (x.skill === 'speaking' ? x.nhan_xet_phu_trach : null); return nx ? [[x.skill, nx]] : []; })),
      scored: r.scoredRequired, required: r.required.length,
      complete: r.complete, chot: r.chot, provisional: r.provisional,
      sosLevel: r.sosLevel, kckDuoi: r.kckDuoi, scopeNote: r.scopeNote, truot: r.verdicts.filter((v) => v.passed === false).map((v) => v.skill),   // Đợt 43a: thanh SOS các đợt trước
      ...(mt0 ? { sosMt0: kyNangSosMt0(r.bands, a.target_at_attempt ?? null, a.lop_ct, kyNangHuy(lichCua.get(a.id))) } : {}),
    };
  });

  // --------------------------------------------------------- điểm xuất phát
  let baseline: any = null;
  if (selected) {
    if (selected.baseline_attempt_id) {
      const a = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(selected.baseline_attempt_id) as any;
      const t = a ? typedResult(a) : null;
      baseline = {
        source: selected.baseline_source,
        sourceLabel: BASELINE_SOURCE_LABEL[selected.baseline_source as keyof typeof BASELINE_SOURCE_LABEL]
          ?? selected.baseline_source,
        score: t?.ft?.overall ?? null,
        /* F09 / N144: MT0 / MT liên kết có sẵn ô W1 / W2 của lượt — trả kèm (điểm đã nạp, `scoresOf` nhớ theo request). */
        bands: t?.ft?.bands ? { ...t.ft.bands, ...((e) => ({ writing1: e.writing1 ?? null, writing2: e.writing2 ?? null }))(entryBandsOf(scoresOf(a.id))) } : null,
        grammar: selected.baseline_grammar ?? null,
        attemptId: a?.id ?? null, attemptNo: a?.attempt_no ?? null,
        note: selected.baseline_note,
      };
    } else if (coDauVao(selected)) {   // F09: lớp thường có thể chỉ có band L R S / Grammar, không Overall
      baseline = {
        source: selected.baseline_source,
        sourceLabel: BASELINE_SOURCE_LABEL[selected.baseline_source as keyof typeof BASELINE_SOURCE_LABEL]
          ?? selected.baseline_source,
        score: selected.baseline_score ?? null, attemptId: null, attemptNo: null,
        /* PR-OV2b: band từng kỹ năng gõ tay (Sửa thông tin / Thêm học viên) — ô Điểm đầu vào điền sẵn. F09: + W1 / W2 (W gộp cũ: hai ô null). */
        bands: [selected.baseline_listening, selected.baseline_reading, selected.baseline_writing, selected.baseline_speaking, selected.baseline_writing1, selected.baseline_writing2].some((x: any) => x != null)
          ? { listening: selected.baseline_listening ?? null, reading: selected.baseline_reading ?? null, writing: selected.baseline_writing ?? null, speaking: selected.baseline_speaking ?? null,
              writing1: selected.baseline_writing1 ?? null, writing2: selected.baseline_writing2 ?? null }
          : null,
        grammar: selected.baseline_grammar ?? null,
        note: selected.baseline_note,
      };
    }
  }

  /* N153 ④, N539 ㉓: hàng "Đầu vào" — CÙNG hàm `dauVaoCua` với danh sách lớp (MT0 có điểm trước, rồi MT liên kết, rồi cột `baseline_*`). `nhap` = số nhập tay đang lưu, cho ô Sửa thông tin. */
  if (selected) {
    const mt0 = selected.route ? attemptRows.find((a) => a.kind === 'mt0' && a.status !== 'cancelled' && scoresOf(a.id).some((r: any) => r.band != null)) : undefined;
    const lt = { ...selected, mt0_dau_vao: mt0?.id ?? null }, luot = luotDauVao(lt), dv = dauVaoCua(lt, luot ? entryBandsOf(scoresOf(luot)) : undefined);
    if (dv?.mt0 && baseline?.attemptId !== mt0.id) {
      const { overall, grammar, mt0: _, ...bands } = dv;
      baseline = { source: 'mt0', sourceLabel: BASELINE_SOURCE_LABEL.mt0, score: overall, bands, grammar, attemptId: mt0.id, attemptNo: mt0.attempt_no, note: null,
        nhap: { attemptId: baseline?.attemptId ?? null, score: baseline?.score ?? null, bands: baseline?.bands ?? null } };
    }
    if (baseline) baseline.dauVao = dv;
  }

  const per = currentBands(attemptRows);
  const target = selected?.target_score ?? null;

  const today = demoToday();
  const examPlan = examPlanOf(selected);

  // Mốc tiếp theo (K2-31): lượt planned, không lịch sử, từ tuần này, sớm nhất — cùng `mocKeTiep` với danh sách lớp, FT và lớp thường
  // (OV-11d CA2-2: lớp thường không còn hiện bài đã qua tuần — bài qua tuần thiếu điểm nằm ở ô Kết quả).
  const nextRow = mocKeTiep(attemptRows.map((a) => ({ ...a, weekStart: a.week_start ?? null })), today);

  // --------------------------------------------------------- đường đi từng kỹ năng
  /*
   * "Ghi nhận của giáo viên" ĐÃ BỎ HẲN Ở VÒNG 4. Đường đi từng kỹ năng nay chỉ dựng từ
   * ĐIỂM ĐẦU VÀO và ĐIỂM CÁC LƯỢT MT — một nguồn số liệu duy nhất, không còn hai đường
   * chấm điểm song song để các bảng đá nhau.
   */
  const trajectory = (isRatioCycle(selected ?? {}) ? [] : ASSESSED_SKILLS).map((skill) => {
    const points: SkillPoint[] = [];
    if (baseline?.bands?.[skill] !== null && baseline?.bands?.[skill] !== undefined) {
      points.push({ kind: 'baseline', label: 'Điểm đầu vào', week: null, band: baseline.bands[skill], detail: baseline.sourceLabel });
    }
    for (const a of [...attemptRows].sort((x, y) => x.attempt_no - y.attempt_no)) {
      if (a.status === 'cancelled') continue;
      if (a.id === baseline?.attemptId) continue;   // PR-MT0: MT0 đã là điểm đầu vào — không lặp thành điểm MT0
      const b = assessedBands(entryBandsOf(scoresOf(a.id)), boTaskTrong(skipsOf(a.id)))[skill];
      if (b === null || b === undefined) continue;
      points.push({
        kind: 'official', label: `MT${a.attempt_no}`,
        week: a.period_code ?? null, band: b, detail: null,
      });
    }
    return {
      skill, label: ASSESSED_SKILL_LABEL[skill], points,
      target,
      gapToTarget: target !== null && per[skill] ? Math.round((target - per[skill]!.band) * 10) / 10 : null,
      gain: baseline?.bands?.[skill] !== null && baseline?.bands?.[skill] !== undefined && per[skill]
        ? Math.round((per[skill]!.band - baseline.bands[skill]) * 10) / 10 : null,
      current: per[skill] ?? null,
    };
  });

  // --------------------------------------------------------- vấn đề đang theo dõi
  const caseRows = docCase();

  const cases = caseRows.map((c) => ({
    id: c.id, status: c.status, sosLevel: c.sos_level, urgency: c.urgency,
    originKind: c.origin_kind, detectedAt: c.detected_at, summary: c.summary,
    headline: caseHeadline({
      summary: c.summary, originKind: c.origin_kind, sosLevel: c.sos_level, attemptNo: c.attempt_no,
      attemptKind: c.attempt_kind ?? null, tenBai: tenBaiLop(c.attempt_class, c.attempt_kind, c.attempt_no),
    }),
    attemptId: c.attempt_id, attemptNo: c.attempt_no,
    reporterName: c.reporter_name, disposition: c.disposition,
    cycleId: c.cycle_id, cycleSeq: c.cycle_seq, route: c.route,
    // Vấn đề của lộ trình TRƯỚC vẫn hiện, nhưng dán nhãn rõ — không dời sang lộ trình mới
    // cho tiện hiển thị, vì như thế là viết lại lịch sử.
    carriedOver: !!(selected && c.cycle_id && c.cycle_id !== selected.id),
    primaryCode: tachMaNhom(c.primary_ref).ma, primaryLabel: tachMaNhom(c.primary_ref).ma ? issueLabel(tachMaNhom(c.primary_ref).ma, tachMaNhom(c.primary_ref).pb, c.goc_programme_code ?? c.cy_ct ?? null) : null,   // CAU-HINH-CASE-SOS: tên theo bên của Case
    interventionCount: c.iv_count, lastIntervention: c.last_iv,
    nextDue: c.next_due, dueOverdue: !!(c.next_due && c.next_due < today && c.status !== 'done'),
  }));
  const openCases = cases.filter((c) => c.status !== 'done');

  // Đọc MỘT LẦN, dùng lại cho cả `programme` lẫn khối `khoa` dưới — tránh gọi lại `programmeOfClass`
  // (và qua đó `isRatioClass`) hai lần cho cùng một lớp (sửa sau rà #75, vấn đề 5).
  const progHienTai = lopDangGiu ? programmeOfClass(lopDangGiu.class_id) : null;
  const gvHienTai = docGv(), gvcnHienTai = gvHienTai.find((x) => x.isCore)?.ten ?? null;
  const khoaHienTai = progHienTai?.scoringMode === 'ratio' && lopDangGiu
    ? {
      ma: progHienTai.code,
      tuanHienTai: studyWeekOf(lopDangGiu.class_start_week, mondayOf(today)),
      tongTuan: progHienTai.weeks,
      tuanKetThuc: lopDangGiu.class_start_week && progHienTai.weeks ? addDays(lopDangGiu.class_start_week, (progHienTai.weeks - 1) * 7) : null,
    }
    : null;
  /* P8 Môn học + LO-TRINH-THEO-HV: bốn vai đổi được (QL · Quản trị · GVCN lớp đang học · TVV) — lộ trình FT đang chạy; lộ trình thêm Admin ([XM 2]). */
  const ftChay = !!selected?.route && selected.status === 'active';
  const doiMonLt = ftChay && duocDoiMon(p, { studentId });
  const doiLt = ftChay && (doiMonLt || duocDoiLoTrinh(p, { studentId }));
  const startWeekSel = selected?.start_period_id
    ? (() => { const t = tuanTheoId([selected.start_period_id]).get(selected.start_period_id); return t ? { week_start: t.week_start, code: t.code } : null; })()   // TOC-DO-2511
    : null;
  const miniTest = (() => {
    const mt = xemCase ? miniTestCuaHocVien([studentId]).get(studentId) : undefined;
    if (!mt) return null;
    /* PA còn mở + CHÍNH Case của nó (không lấy MIN hai cột riêng — lệch Case thì form mở sai chỗ, không có ô Mini Test).
       Đợt 11 · Việc 7: PA GIỮ Mini Test (thứ tự như `PA_GIU_MINI_TEST`) — cùng form với việc ở Công việc. */
    const iv = db().prepare(
      `SELECT case_id, CASE WHEN status IN ('planned', 'started') THEN id END AS pa_id
         FROM case_interventions WHERE nhom_bo_tro = ?
        ORDER BY status NOT IN ('planned', 'started'), performer_user_id IS NULL, id LIMIT 1`,
    ).get(mt.nhom) as any;
    const pa = iv?.pa_id ? db().prepare(`SELECT iv.*, sc.topic, sc.owner_user_id FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.id = ?`).get(iv.pa_id) as any : null;
    /* `gv` = người giữ việc Ghi Mini Test (`nguoiGiuMiniTest` qua `emConMiniTest`, cùng Công việc / bảng lớp): Người dạy (GV-CU-BO-TRO), không có thì GVCN lớp đang học. */
    const gv = mt.tyLe === null ? emConMiniTest([studentId]).get(studentId)?.gv ?? null : null;
    /* GV-CU-BO-TRO: cờ nút = CÙNG hàm với nút Ghi kết quả ở Ngăn Case (`ghiDuocPaMany` — gồm cổng xem Case) → nút hiện là lưu được, không 403. */
    const ghiPa = !!pa && ghiDuocPaMany(p, [{ ...pa, class_id: activeClassOf(studentId) ?? null, eff_student_id: studentId }]).get(pa.id) === true;
    /* Rà #2542 (N131 ③): Mini Test đã ghi qua lần ghi CUỐI Kết quả PA → sửa ở đó (PA của lần ghi); ghi kiểu cũ (`PUT /mini-test`, không lần ghi) → sửa tại chỗ. */
    const lanCuoi = mt.tyLe !== null ? db().prepare(`SELECT f.case_id, f.intervention_id FROM case_followups f JOIN case_interventions iv ON iv.id = f.intervention_id
        WHERE iv.nhom_bo_tro = ? AND f.mini_test_id = ? ORDER BY f.id DESC LIMIT 1`).get(mt.nhom, mt.id) as any : null;
    const ghiMt = !mt.khongLam && quyenGhiMiniTest(p, { id: mt.id, student_id: studentId, nhom_bo_tro: mt.nhom });
    return { ...mt, caseId: iv?.case_id ?? null, paId: iv?.pa_id ?? null, gv, coTheGhi: mt.tyLe === null && !mt.khongLam && ghiPa,
      suaKq: lanCuoi ? { caseId: lanCuoi.case_id as number, paId: lanCuoi.intervention_id as number } : null,
      coTheSua: mt.tyLe !== null && ghiMt,   // OV-7a
      /* N324: người ghi được Mini Test mà không ghi được Kết quả PA (Admin) → ô nhập tại chỗ, không mở form PA (lưu sẽ 403). */
      nhapTaiCho: ghiMt && laAdminCua(p, { studentId, classId: activeClassOf(studentId) ?? undefined }) && !can(p, PERMISSIONS.REQUEST_APPROVE, { studentId }) };
  })();
  const dai = daiHocVien(p, studentId);
  /*
   * PR-VAI-b (Q5): bảng kỹ năng dựng MỘT lần ở đây, dùng chung cho việc của em (thanh việc), câu tóm tắt và bốn ô — không hai nguồn
   * "việc gấp nhất". R3-T1 (rà 24/11): trả kèm (`bangKyNang`) — web vẽ bảng từ đây, không GET `/skill-board` riêng (+~28 câu mỗi lần mở / sau mỗi việc).
   */
  /* Luôn dựng (kể cả chưa có lộ trình) — `skillSupportBoard` kiểm quyền theo lớp đang học thật (`activeClassOf`, K2-6e): GV chỉ dạy lớp cũ bị chặn cả hồ sơ. */
  const board = skillSupportBoard(p, studentId, selected?.id ?? null) as { rows: any[]; chuongTrinh: string | null };
  const yThucEm = docYThuc();   // N63 ⑤: BPXL không thấy Ý thức
  const sauThi = docSauThi();
  /* P1-04: "Bổ sung hồ sơ thiếu" — cùng điều kiện `viecHoSoTvv` (em chưa lưu trữ, lớp đang học còn mở; lộ trình đang chạy; 4 trường) từ dòng đã nạp, 0 câu. */
  const cyChay = allCycles.find((c: any) => c.status === 'active') ?? null;
  const thieuHs = !s.archived_at && current?.class_status === 'active' ? missingForStudent({
    cycle: cyChay ? { start_period_id: cyChay.start_period_id, target_score: cyChay.target_score, khong_cam_ket: cyChay.khong_cam_ket, so_mt: cyChay.so_mt } : null,
    student: { dob: s.dob, email: s.email }, isFastTrack: !!current.is_fast_track,
  }).map((m) => m.label) : [];
  const viec = viecCuaHocVien(p, studentId, board, {
    choBuocTiep: !!cuoiFt && !cuoiFt.buoc_tiep && coKetQuaThi(cuoiFt), sauThi,
    boSung: { tvv: s.consultant_user_id ?? null, thieu: thieuHs },
    trangThaiEm: s.status, lopId: current?.class_id ?? null, chuongTrinh: board.chuongTrinh, yThuc: yThucEm, miniTest, dai,
  });
  const thongTin = Object.assign(dongThongTin({ keSel: selected ? { cycleId: selected.id, ke: examPlan } : null, startWeekSel: selected ? { cycleId: selected.id, weekStart: startWeekSel?.week_start ?? null } : null, s, current: lopDangGiu, khoa: khoaHienTai, gvcn: gvcnHienTai, dangChay: allCycles.find((c) => c.status === 'active') ?? null /* = nhánh dangHoc của loTrinhTinhTuan (Q11); không có lộ trình chạy thì không có dòng tuần học */, today,
    lopId: lopDangGiu?.class_id ?? null,
    tuanCuoiKhoa: attemptRows.filter((a) => a.kind === 'final' && a.status !== 'cancelled' && a.week_start && a.class_id === lopDangGiu?.class_id)
      .map((a) => a.week_start as string).sort()[0] ?? null }),
    /** Người xem mở được trang lớp đó (cùng quyền `classOverview`) — không thì tên lớp chỉ là chữ, không link dẫn tới 403. */
    { moLop: !!lopDangGiu && can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: lopDangGiu.class_id }),
      /** 43a (N477 mục 6a): GVCN và GV từng môn của lớp đang học. */
      ...(lopDangGiu ? { gv: gopGvKyNang(gvHienTai, khongChiaMon(progHienTai?.code) ? []
        : monBanGiao(progHienTai?.code, boMonThuong(progHienTai?.code)).map((ma) => ({ ma, ngan: tenMonNgan(progHienTai?.code, ma) }))) } : {}) });
  const cuoiKhoaEm = docCuoiKhoa();
  function docCuoiKhoa() {
    /* MỘT câu: lớp đang học + lớp thường vừa rời (nếu có). PR-S5F-a: vừa chuyển (lên lớp / học lại / sang FT) mà lớp đang học chưa có điểm Cuối khoá
       → vẫn thấy % Cuối khoá của lớp thường vừa rời (hộp Kết luận khoá; kỳ vọng đầu ra BE/ELE — Quản lý đánh dấu được cả sau khi em đã sang FT). */
    /* TOC-4: lọc từ `enrollments` đã đọc (trước một câu riêng) — cùng điều kiện + thứ tự: đang học trước, `ended_at` giảm (NULL cuối), id giảm. */
    const giam = (x: string | null, y: string | null) => (x === y ? 0 : x === null ? 1 : y === null ? -1 : y < x ? -1 : 1);
    const ds = enrollments.filter((e) => e.status === 'active' || (e.status === 'transferred' && e.is_fast_track === 0))
      .sort((a, b) => Number(b.status === 'active') - Number(a.status === 'active') || giam(a.ended_at, b.ended_at) || b.id - a.id)
      .slice(0, 2)
      .map((e) => ({ class_id: e.class_id, status: e.status, code: e.class_code, programme_code: e.class_programme_code, is_fast_track: e.is_fast_track, moc_lap: e.class_moc_lap }));
    const dangHoc = ds.find((r) => r.status === 'active');
    if (!dangHoc) return null;
    /* PR-KV: BE/ELE — gợi ý kỳ vọng đầu ra theo MT0 (điền sẵn kỹ năng ở "Không đạt"), cùng hàm với panel cả lớp. */
    const kem = (r: any, x: EmCuoiKhoa | null, daChuyen: boolean) => {
      if (!x) return null;
      const mt0 = () => mt0TheoLop([{ sid: studentId, lop: r.class_id, ct: r.programme_code }]), coKyVong = ['FOU', 'BE', 'ELE'].includes(r.programme_code);
      if (coKyVong) docTruoc([mt0, () => emLenFtTu(studentId, r.class_id)]);   // Đợt 86: hai câu không chờ nhau
      const kyVongMt0 = coKyVong ? mt0().get(studentId)?.goiY ?? null : null;
      return {
      ...x, ct: r.programme_code ?? null, lop: r.code ?? null, daChuyen, kyVongMt0,
      /* KY-VONG-MT0 (chủ SP 14/11): MT0 đạt mốc, QL chưa chốt → hộp Kết luận khoá ghi "Đạt" (cùng `emKyVong`). */
      ketLuanFt: ketLuanKyVong(x.ketLuanFt, kyVongMt0),
      /* OV-11d (HV-17): dòng Kết quả đầu ra chỉ cho em có lệnh / lộ trình Lên FT từ lớp này (cùng nguồn `ghiKetLuanFt`) — kể cả Final chưa có điểm. */
      lenFt: coKyVong && emLenFtTu(studentId, r.class_id),
      };
    };
    /* OV-6b2: lớp liên tục không có Cuối khoá. */
    const dang = !dangHoc.is_fast_track && !laLienTuc(dangHoc) && isRatioClass(dangHoc.class_id) ? cuoiKhoaTheoHocVien(dangHoc.class_id, [studentId]).get(studentId) ?? null : null;
    /* bài Final Test của lớp đang học đã có điểm — hoặc em đã chốt Lên FT từ lớp này (OV-11d: dòng KQĐR của lớp đang học, dù Final chưa điểm) */
    if (dang && (dang.scored > 0 || emLenFtTu(studentId, dangHoc.class_id))) return kem(dangHoc, dang, false);
    const cu = ds.find((r) => r.status === 'transferred');
    const x = cu && isRatioClass(cu.class_id) ? cuoiKhoaTheoHocVien(cu.class_id, [studentId], { daRoi: true }).get(studentId) ?? null : null;
    return x && x.scored > 0 ? kem(cu, x, true) : kem(dangHoc, dang, false);
  }
  /* OV-11d (HV-11): em đã chốt Lên FT từ lớp thường — mốc kế tiếp là MT0 (bảng lớp thường không có MT0, PR-MT0) — cùng `mocKeTiep`. */
  const mt0Ke = cuoiKhoaEm?.lenFt && selected && !selected.route
    ? mocKeTiep((conn.prepare(`SELECT a.*, pr.week_start, ${LUOT_HUY_HET_SQL('a')} AS huyHet,
          (SELECT COUNT(*) FROM attempt_skills k WHERE k.attempt_id = a.id AND k.required = 1) AS so_phan
        FROM assessment_attempts a LEFT JOIN report_periods pr ON pr.id = a.planned_period_id WHERE a.cycle_id = ? AND a.kind = 'mt0'`).all(selected.id) as any[])
        .map((a) => ({ ...a, weekStart: a.week_start ?? null })), today)
    : null;
  const dau = boOVaCau({
    s, selected, attempts, board, viec, yThucEm, dai, thongTin, nextRow, cuoiKhoaDang: progHienTai?.scoringMode === 'ratio', khoaHienTai, today, huong: cuoiKhoaEm?.goiY?.nhanHuong ?? null,
    lenFt: !!cuoiKhoaEm?.lenFt, mt0Ke: mt0Ke ? { id: mt0Ke.id as number, tuan: (mt0Ke.week_start ?? null) as string | null, soPhan: Number(mt0Ke.so_phan) || 0 } : null,
  });

  return {
    bangKyNang: board,
    id: s.id, studentCode: s.student_code, fullName: s.full_name, dob: s.dob, email: s.email ?? null,
    status: s.status, finishedAt: s.finished_at, archivedAt: s.archived_at, henQuayLai: (s.hen_quay_lai_tuan ?? null) as string | null,
    consultantName: s.consultant_name,
    ...(xemGhiChuHv(p, studentId) ? { note: s.note } : {}),   // N412 a5: vai khác không nhận trường này
    /** OV-10b: liên hệ — mọi vai xem được (dòng Liên hệ đầu hồ sơ), không bắt buộc. */
    lienHe: locLienHe({ phone: s.phone ?? null, parentName: s.parent_name ?? null, parentRelation: s.parent_relation ?? null, parentPhone: s.parent_phone ?? null } satisfies LienHe, vaiPhVoiEm(p, studentId)),   // PR-27 A1
    /** PR-OV2b: TVV = người (`consultant_user_id`); `consultantName` là chữ cũ, chỉ để đọc ("Ghi cũ: …"). */
    tvv: s.consultant_user_id ? docTvv() ?? null : null,
    /** Ô chọn TVV — chỉ khi người xem sửa được thông tin. */
    tvvChon: docTvvChon(),
    currentClass: current
      ? {
        id: current.class_id, code: current.class_code, kind: current.class_kind,
        branchName: current.branch_name,
        /* Chương trình của LỚP, và GVCN — hai thứ đầu hồ sơ phải nói ngay (mục 6.2 A). */
        programme: progHienTai?.name ?? null,
        coreTeacher: gvcnHienTai,
        /*
         * KHOÁ ĐANG HỌC (Q18, PR-Qb) — chỉ lớp thường có, FT không có "tuần học của khoá" cố định.
         * Cùng cách tính `tuanKetThuc` với `hocVienLop.ts` (PR-Qa): tuần bắt đầu + (tổng tuần − 1) × 7 ngày.
         * Tính thẳng từ `progHienTai` + `class_start_week` (đã lấy sẵn ở JOIN của `enrollments` phía
         * trên) — KHÔNG gọi `isRatioClass`/`classProgressMany` riêng (bốn câu SQL thừa cho một lớp).
         */
        khoa: khoaHienTai,
      }
      : null,
    /*
     * DẢI HÀNH TRÌNH NGẮN (mục 6.2 A): các chương trình em đã đi qua, theo đúng thứ tự.
     *
     * Cố ý là một DẢI CHỮ, không phải một timeline lớn: nó chỉ để nhận biết "em này đã qua
     * FOU rồi BE, giờ đang FT", chứ không phải chỗ đọc lịch sử. Lịch sử đầy đủ nằm ở tab
     * Hành trình học tập phía dưới.
     */
    journeyStrip: allCycles.map((c) => ({
      id: c.id,
      label: c.route === ROUTE_KHAC ? cycleLabel(c) : programmeByCode(c.programme_code)?.name
        ?? (c.route ? `Fast Track ${c.route}` : cycleLabel(c)),
      current: c.status === 'active',
      startedAt: c.started_at, endedAt: c.ended_at,
      outcome: c.outcome ?? null,
    })),
    enrollments: enrollments.map((e) => ({
      id: e.id, classId: e.class_id, classCode: e.class_code, branchName: e.branch_name,
      status: e.status, startedAt: e.started_at, endedAt: e.ended_at, endReason: e.end_reason,
    })),
    cycles: allCycles.map((c) => ({
      id: c.id, seq: c.seq, route: c.route, label: cycleLabel(c), target: c.target_score, khongCamKet: !!c.khong_cam_ket,
      examPlan: examPlanOf(c), startedAt: c.started_at, endedAt: c.ended_at, status: c.status,
      outcome: c.outcome, ratio: isRatioCycle(c),
    })),
    cycle: selected
      ? {
        id: selected.id, studentId, seq: selected.seq, route: selected.route, label: cycleLabel(selected),
        programmeCode: selected.programme_code, ratio: isRatioCycle(selected), ...(khongTestLt ? { khongCoTest: true } : {}),
        /* P8 (N13, N22 ④): môn đăng ký — chỉ lộ trình FT (null = đủ môn); `monHoc` = "L · R · W2 · S" khi thiếu môn (dòng đầu hồ sơ, k7). */
        ...(selected.route ? { monDangKy: selected.mon_dang_ky ? JSON.parse(selected.mon_dang_ky) as string[] : null, monHoc: selected.mon_dang_ky ? chuMon(selected.mon_dang_ky) : null,
          /* LO-TRINH-THEO-HV: ô "Lộ trình đang học" chọn được — cùng bốn vai Môn học; danh sách LT1 · LT2 · RF ở web, máy chủ kiểm danh mục khi lưu (mở hồ sơ không thêm câu). */
          coTheDoiMon: doiMonLt, coTheDoiLoTrinh: doiLt } : {}),
        /* N155 (chủ SP 08/12): lộ trình lớp thường cũng có môn đăng ký — môn của chương trình (`monLop`), NULL = đủ môn. */
        ...(!selected.route ? { monDangKy: selected.mon_dang_ky ? JSON.parse(selected.mon_dang_ky) as string[] : null,
          monHoc: khongTestLt ? monHocCua(selected.mon_dang_ky, boMonThuong(selected.programme_code)).map((k) => tenMonNgan(selected.programme_code, k)).join(' · ') || null
            : selected.mon_dang_ky ? chuMonCt(selected.mon_dang_ky, boMonThuong(selected.programme_code), selected.programme_code) : null,
          monLop: boMonThuong(selected.programme_code).map((k) => ({ k, nhan: tenMonNgan(selected.programme_code, k) })), coTheDoiMon: selected.status === 'active' && duocDoiMon(p, { studentId }) } : {}),
        /** P13 KET-PET: kỳ thi Cambridge của lộ trình (KET / PET) — Target + thi thật theo thang này; null = không kỳ thi. */
        kyThi: !selected.route ? kyThiCuaChuongTrinh(selected.programme_code) : null,
        target, khongCamKet: !!selected.khong_cam_ket, examPlan, tuanDau: tuanDauLt(selected.route, startWeekSel?.week_start, selected.started_at, selected.ended_at), startedAt: selected.started_at, endedAt: selected.ended_at,
        /** N239: Số lượng MT HV mua — null = mặc định lộ trình, 0 = nhập HV để trống (thiếu thông tin). */
        soMt: selected.so_mt ?? null,
        status: selected.status,
        /* N198: "LT1" / "RF 2" — nhãn đặt trước MT ở bảng MT hồ sơ HV ("LT1 · MT2"); lớp thường = null. */
        nhanLt: nhanLtCua(selected),
        /*
         * ĐẾM NGƯỢC CHỈ KHI ĐÃ CÓ TUẦN THI. Biết mỗi tháng mà vẫn hiện "còn 134 ngày" là
         * bịa ra một độ chính xác không có thật, và người đọc sẽ tin con số đó.
         */
        daysToExam: examPlan.weekStart ? diffDays(examPlan.weekStart, today) : null,
        /*
         * TUẦN BẮT ĐẦU HỌC và DỰ KIẾN THI — hai trường của vòng 4 (mục 7.5).
         * Tuần bắt đầu là mốc gốc sinh ra lịch MT mặc định; dự kiến thi chỉ có với lớp FT.
         */
        startPeriodId: selected.start_period_id ?? null,
        startWeek: startWeekSel,
        examMonth: selected.exam_month ?? null,
        /* PR-NT: ô Dự kiến thi của Thông tin HV lớp thường nạp sẵn ngày (T9) — tháng thì lấy `examMonth`. */
        examDate: selected.exam_date ?? null,
        examPeriodId: selected.exam_period_id ?? null,
        /*
         * LỚP NORMAL KHÔNG CÓ KẾ HOẠCH THI IELTS; cái tương đương là TUẦN KẾT THÚC CHƯƠNG
         * TRÌNH (mục 5.3).
         *
         * SUY RA từ tuần bắt đầu cộng độ dài chương trình, KHÔNG lưu thành một cột thứ hai:
         * hai nguồn cho cùng một ngày thì sớm muộn chúng lệch nhau, và lúc đó không ai biết
         * cột nào đúng. Foundation 8 tuần bắt đầu tuần 27/07 thì kết thúc tuần thứ 8.
         */
        programmeName: programmeByCode(
          selected.programme_code ?? programmeCodeOfCycle(selected.id),
        )?.name ?? null,
        endWeek: tuanCuoi(),
        /* Lịch MT hệ thống đề xuất, và những lượt người đã chốt tay thì ghi rõ là giữ nguyên. */
        baseline,
        outcome: selected.outcome
          ? {
            outcome: selected.outcome,
            label: CYCLE_OUTCOME_LABEL[selected.outcome as keyof typeof CYCLE_OUTCOME_LABEL],
            score: selected.outcome_score, attemptId: selected.outcome_attempt_id, note: selected.outcome_note,
          }
          : null,
        /* UI-CHART-D: kết quả thi thật của lộ trình FT (cột cuối chart D, hàng Thi thật bảng Mock Test) — OVR cùng `thiThatCuaCycle` với Tổng kết;
           Target lúc nhập (P12). Chỉ có ngày (đã thi, chờ kết quả) → điểm null. Chưa thi / dữ liệu cũ chỉ có kết luận tay → null. */
        thiThat: selected.route && (selected.thi_that_ngay || selected.thi_that_khong_thi || [selected.thi_that_l, selected.thi_that_r, selected.thi_that_w, selected.thi_that_s].some((x) => x != null))
          ? {
            ngay: selected.thi_that_ngay ?? null, l: selected.thi_that_l ?? null, r: selected.thi_that_r ?? null, w: selected.thi_that_w ?? null, s: selected.thi_that_s ?? null,
            khongThi: !!selected.thi_that_khong_thi, target: selected.thi_that_target ?? target,
            coKq: coKetQuaThi(selected),   // RA-2511: một luật "đã có KQ thi thật" cho web (`CO_KET_QUA_THI_SQL`)
            layLai: docLayLai(selected.thi_that_lay_lai),   // THI-LAI-1-KN: kỹ năng lấy điểm lần trước (+ ngày thi lần đó)
            ovr: thiThatCuaCycle({ laFt: true, target, khongCamKet: !!selected.khong_cam_ket, l: selected.thi_that_l ?? null, r: selected.thi_that_r ?? null, w: selected.thi_that_w ?? null,
              s: selected.thi_that_s ?? null, khongThi: !!selected.thi_that_khong_thi, outcome: selected.outcome ?? null, outcomeScore: selected.outcome_score ?? null }).ovr,
          }
          : null,
        /* N254 (PTA 16/12): KQ thi thật đã vào lịch sử khi chọn Học tiếp — vẫn là một hàng "Thi thật" của bảng Mock Test (đúng chỗ theo ngày thi). */
        thiThatTruoc: selected.route ? docThiThatTruoc().map((h) => ({
          ngay: h.ngay_thi ?? null, l: h.thi_that_l ?? null, r: h.thi_that_r ?? null, w: h.thi_that_w ?? null, s: h.thi_that_s ?? null,
          ovr: h.outcome_score ?? null, target: h.target ?? null, khongThi: !!h.thi_that_khong_thi })) : [],
        targetRevisions: targetRevisions(selected.id).map((r) => ({
          id: r.id, oldTarget: r.old_target, newTarget: r.new_target, oldKck: !!r.old_khong_cam_ket, newKck: !!r.new_khong_cam_ket,
          effectiveFrom: r.effective_from, reason: r.reason, actorName: r.actor_name,
        })),
      }
      : null,
    current: {
      perSkill: per,
      /*
       * Overall chỉ lấy từ MỘT lượt có đủ bốn kỹ năng. Không ghép bốn kỹ năng mới nhất
       * của bốn lượt khác nhau — bốn buổi khác nhau cộng lại không thành một bài thi.
       */
      overall: attempts.find((a) => a.mode === 'ielts' && a.overall !== null)?.overall ?? null,
      overallFrom: attempts.find((a) => a.mode === 'ielts' && a.overall !== null)?.attemptNo ?? null,
    },
    checkpoint: checkpointView(attemptRows, typedCua),
    nextCheckpoint: nextRow
      ? {
        id: nextRow.id, attemptNo: nextRow.attempt_no, kind: nextRow.kind,
        periodCode: nextRow.period_code, weekStart: nextRow.week_start,
      }
      : null,
    /*
     * BADGE "THIẾU THÔNG TIN" (mục 7.5) — gom mọi thứ còn thiếu vào MỘT nhãn, hiện ngay
     * trên thẻ tên để đúng vai có trách nhiệm nhìn thấy mà không phải đi tìm.
     */
    missing: missingForStudent({
      cycle: selected
        ? {
          start_period_id: selected.start_period_id,
          exam_month: selected.exam_month,
          target_score: selected.target_score,
          khong_cam_ket: selected.khong_cam_ket,
          so_mt: selected.so_mt,
          baseline: selected.baseline_attempt_id !== null || selected.baseline_score !== null,
        }
        : null,
      student: { dob: s.dob, email: s.email },
      isFastTrack: !isRatioCycle(selected ?? {}),
    }),
    concerns: {
      openCases: openCases.length,
      carriedOver: openCases.filter((c) => c.carriedOver).length,
      activeInterventions: openCases.reduce((n, c) => n + (c.interventionCount ?? 0), 0),
      dueOverdue: openCases.filter((c) => c.dueOverdue).length,
    },
    trajectory,
    attempts,
    /** Đợt 44: MT thêm (MT4.1) của lộ trình đang xem, chấm mờ ở thẻ Điểm từng kỹ năng — riêng, không vào `attempts` (không là lần đo, không kỳ vọng). */
    mtThem: luotCa.filter((a) => laMtThem(a) && a.status !== 'cancelled').reverse().map((a) => {
      const o = JSON.parse(a.diem_mtp) as EntryBands, bo = a.bo_task_mtp ? [a.bo_task_mtp as string] : [], co = Object.entries({ ...o, ...assessedBands(o, a.bo_task_mtp) }).filter(([, v]) => v !== null);
      /* Đợt 61: cùng luật `xoaLuot` (đã có điểm mà không sửa được điểm thì không bỏ được). ponytail: không tra điểm đang cất chờ khôi phục, thêm một câu mỗi lượt; hiếm, máy chủ vẫn chặn lúc bấm. */
      const khoaBo = co.length > 0 && xepMt() && (laBpxlXepLich(p, { classId: a.class_id, studentId }) || Object.entries(o).some(([k, v]) => v !== null && !scoreEditPath(p, a.class_id, k, { lich_su: a.lich_su ?? 0, kind: a.kind, id: a.id })));
      return { id: a.id as number, nhan: `MT${a.attempt_no}`, ...(khoaBo ? { khoaBo } : {}), tuan: (a.week_start ?? null) as string | null, diem: Object.fromEntries(co) as Partial<Record<string, number>>, overall: evaluateAttempt(null, a.attempt_no, o, bo as AssessedSkill[]).overall };
    }),
    progress: progressOf(attempts, isRatioCycle(selected ?? {}), cases.map((c: any) => c.id),
      selected ? selected.programme_code ?? programmeCodeOfCycle(selected.id) : null),
    cases,
    /* N63 ⑤ (rà PTA #1950 P2-d): xem Ý thức của em — cùng cổng `yThuc/access.ts` (BPXL kiêm GV lớp khác: theo vai GV). Ngoài `viewer` (cờ ghi). */
    xemYThuc: xemYThucHv(p, studentId),
    viewer: (() => {
      /*
       * K2-6e (Q16) — MỘT NGUỒN "lớp đang học": `activeClassOf` (bảng `enrollments`, xếp theo `id DESC`), không phải
       * `current` ở trên (xếp theo `started_at DESC`) — hai cách xếp lệch NHAU THẬT khi em chuyển lớp cùng ngày. `current`
       * vẫn giữ nguyên cho phần hiển thị (ngày bắt đầu, mã lớp…) — chỉ hai quyền dưới đây đổi nguồn.
       */
      const lopDangHoc = activeClassOf(studentId);
      const moLop = (id: number | undefined) => { const e = id ? enrollments.find((x) => x.class_id === id) : undefined; return e && can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: e.class_id }) ? { id: e.class_id as number, code: e.class_code as string } : null; };
      let lopVe: { id: number; code: string } | null = null;
      for (const id of [lopDangGiu?.class_id, chiXemLopCu(p, studentId, lopDangHoc)?.lopId, ...[...enrollments].sort((a, b) => Number(a.end_reason === VE_LO_TRINH_CU) - Number(b.end_reason === VE_LO_TRINH_CU)).map((e) => e.class_id as number)]) if ((lopVe = moLop(id))) break;
      return {
        /** 43a (N477 mục 6d): lớp nút Quay lại về: lớp đang học (Tạm dừng: lớp giữ chỗ), GV lớp cũ thì lớp mình dạy, rồi các lớp đã học (lớp đã rời để về lộ trình cũ đứng cuối, N558). */
        lopVe,
        canEdit: can(p, PERMISSIONS.STUDENT_EDIT, { studentId }),
        /** PR-OV2b: Admin / TVV / CX (`student.edit_info`) — ⋯ Sửa thông tin, chỉ các ô thông tin. */
        coTheSuaThongTin: can(p, PERMISSIONS.STUDENT_EDIT, { studentId }) || can(p, PERMISSIONS.STUDENT_EDIT_INFO, { studentId }),
        /** Theo LỘ TRÌNH ĐANG XEM (`?cycleId`), không phải cờ chung của HV. */
        coTheNhapThiThat: docNhapThiThat(),
        /** OV-10b: ô nhập Liên hệ ở Sửa thông tin — QL, Quản trị, TVV, CX, Admin; GV không thấy (máy chủ vẫn nhận theo `student.edit_info`). */
        nhapLienHe: coONhapLienHe(vaiVoiEm(p, studentId)) && (can(p, PERMISSIONS.STUDENT_EDIT, { studentId }) || can(p, PERMISSIONS.STUDENT_EDIT_INFO, { studentId })),
        /** N412 a4: nút Ghi chú + ô Ghi chú ở Sửa thông tin — TVV, Lead TVV ở chi nhánh em. */
        ghiChu: xemGhiChuHv(p, studentId),
        /* PR-DUYET (T44): target / lộ trình — Quản lý. GV của lớp không có quyền này thì gửi "Đề xuất sửa". */
        canEditCycle: can(p, PERMISSIONS.CYCLE_EDIT, { studentId }),
        /** N499 ①: ô Target sửa thẳng — cùng hàm máy chủ `reviseTarget` (QL, TVV, CX, Admin chi nhánh em). */
        doiTarget: duocDoiTarget(p, { studentId }),
        /** QUYEN-CN: ô tích KCK — cùng luật máy chủ (`loiDoiTarget`): QL / Quản trị hoặc vai TVV ở CHI NHÁNH EM. */
        doiKck: duocDoiKck(vaiVoiEm(p, studentId), can(p, PERMISSIONS.CYCLE_EDIT, { studentId })),
        /* OV-8b: TVV / CX — Target sửa thẳng (có lý do), Kết quả thi thật (`student.edit_more`). */
        coTheSuaThem: can(p, PERMISSIONS.STUDENT_EDIT_MORE, { studentId }),
        /** [XM-C1] (chủ SP 13/11): ô Tuần bắt đầu ở Sửa thông tin — cùng luật máy chủ `updateCycle`: QL, Quản trị, GVCN, TVV, CX (N52), Admin chi nhánh em. */
        doiTuanBatDau: duocDoiMon(p, { studentId }),
        /* OV-11d (HV-2): cùng hàm máy chủ `guiDeXuatSua` — GV có phân công ở lớp em đang học; Admin / TVV / CX / QL không có nút. */
        coTheDeXuatSua: !can(p, PERMISSIONS.CYCLE_EDIT, { studentId }) && !can(p, PERMISSIONS.STUDENT_EDIT_MORE, { studentId }) && laGvLopDangHoc(p, studentId),
        canPlanWeek: can(p, PERMISSIONS.PLAN_WEEK, { studentId }),
        xepMt: xepMt(),
        canReport: can(p, PERMISSIONS.SOS_REPORT, { classId: lopDangHoc, studentId }),
        /* RB-6 (PR-S1): quyền chốt Case tính theo MÔN của từng Case — xem `canClose` trên từng thẻ Case, không có cờ chung ở đây. */
        /* Ý thức & Phối hợp (PR-K): ghi vi phạm — mọi GV dạy lớp em đang học (V01, C02 không áp cho Ý thức); xử lý — GVCN của lớp + Quản lý. */
        canRecordViolation: can(p, PERMISSIONS.VIOLATION_RECORD, { classId: lopDangHoc, studentId }),
        canManageDiscipline: canManageDiscipline(p, studentId),
        /* PR-XOA → OV-12a: ⋮ › Xoá học viên — Quản lý / Quản trị của em (máy chủ kiểm lại ở `xoaHocVien`). */
        coTheXoa: can(p, PERMISSIONS.CYCLE_EDIT, { studentId }),
        /* PR-LT2b (T49): đánh dấu kỳ vọng đầu ra + sửa Mini Test — chỉ Quản lý (`request.approve`). */
        coTheKetLuan: can(p, PERMISSIONS.REQUEST_APPROVE, { studentId }),
        /* PR-VAI-b (V1/K3-47): dải "n yêu cầu chờ bạn duyệt" — cùng quyền hộp Chờ duyệt (`P_DUYET` = `request.approve`); web chỉ gọi `/yeu-cau?studentId=` khi có. */
        coTheDuyet: can(p, PERMISSIONS.REQUEST_APPROVE, { studentId }),
        /* N48 (③ K9f): người xem vào CHỈ nhờ ngoại lệ GV / GVCN lớp cũ (30 ngày từ ngày rời) — nhãn "Lớp cũ · chỉ xem" + dải "tới bao giờ · ai làm"; mọi quyền ghi đã tắt
           theo lớp đang học (máy chủ). Lấy từ ghi danh đã đọc (0 câu, trừ một câu `lopCuXem` khi quyền thật không cho). */
        lopCu: (() => {
          const x = chiXemLopCu(p, studentId, lopDangHoc);
          if (!x) return null;
          const cu = enrollments.find((e) => e.class_id === x.lopId && (e.status === 'transferred' || e.status === 'completed'));
          /* Còn bàn giao mở thì chưa có ngày hết hạn — không trả ngày giả 31/12/9999. */
          return { den: x.den === XEM_TOI_KHI_XONG ? null : x.den, lopCu: cu?.class_code ?? null, tu: cu?.ended_at ? String(cu.ended_at).slice(0, 10) : null, lopMoi: current?.class_code ?? null, gvcn: gvcnHienTai };
        })(),
        /** N295 ㉖: vào xem CHỈ nhờ là GVCN lớp sắp vào — nhãn "Sắp vào {lớp} · chỉ xem" (tuần, người quyết định: dải Sắp chuyển). */
        lopDen: chiXemLopDen(p, studentId, lopDangHoc)?.lop ?? null,
        /** N368 ④: vào xem CHỈ nhờ cùng chi nhánh — nhãn "Chỉ xem". */
        chiXemCaCn: chiXemCaCn(p, studentId, lopDangHoc),
      };
    })(),
    /** PR-VAI-b: đầu hồ sơ "hiểu trong 30 giây" (mockup 24) — em là ai · em đang thế nào · bốn ô · việc của bạn. */
    dauHoSo: {
      /** 43a (N477 mục 6f): lớp trước cùng lộ trình đang xem · nhãn Mới vào của lớp đang học. */
      ...docLopTruoc(),
      thongTin, viec, tomTat: dau.tomTat, o: dau.o, soViPhamMo: dau.soViPhamMo,
      /** Kỹ năng dưới kỳ vọng ở đợt gần nhất (tên ngắn) — dựng từ CÙNG bảng kỹ năng bên dưới, hai chỗ không nói ngược nhau (mục 4.1). */
      duoi: board.rows.filter((r) => r.missed === true).map((r) => (r.short ?? r.label) as string),
    },
    /* N224: em Lưu trữ (Tạm dừng / Kết thúc học) cùng hàm quyền máy chủ; lớp cũ = ghi danh như `thongTinQuayLai` (đang dừng trước, rồi đã xong). */
    lopHoc: docLopHoc(),
    /** OV-11d (HV-1): đề xuất sửa Target đang chờ Quản lý duyệt — Sửa thông tin hiện "Đang chờ duyệt: 7.0", người gửi Sửa đề xuất (không gửi trùng). */
    deXuatTarget: (() => {
      const r = docDeXuat();
      if (!r) return null;
      let moi: string | number | undefined;
      try { moi = (JSON.parse(r.du_lieu ?? '{}') as { moi?: string | number })?.moi; } catch { moi = undefined; }   // dữ liệu hỏng không làm hỏng cả hồ sơ
      const cuaToi = r.nguoi_xin === p.userId;
      return { id: r.id as number, moi: moi == null ? '' : String(moi), lyDo: cuaToi ? (r.ly_do ?? '') as string : '', cuaToi };   // lý do chỉ người gửi (để Sửa đề xuất)
    })(),
    /** PR-CT: dải "Sắp chuyển / Đã chuyển" ngay dưới dòng thông tin đầu trang (mockup 20 — E). */
    dai,
    /** OV-13q: lộ trình FT mới nhất "Đã thi · chờ kết quả" / "Đã xong · chờ bước tiếp" + hạn + nút (Gia hạn) — nhãn đầu hồ sơ. */
    sauThi,
    /** OV-13m: Bước tiếp sau thi của lộ trình FT mới nhất ("Đã xong" ở đầu hồ sơ, Quay lại học sau Tạm dừng) — null khi không có mục. */
    buocTiep: (() => {
      return docBuocTiep();
    })(),
    /** PR-LT2b: % Cuối khoá, hướng gợi ý, kết luận kỳ vọng đầu ra của lớp thường ĐANG học (null với FT / chưa có lớp). */
    /** PR-LT2b (M-05): Mini Test của em (lộ trình mới) + Case/PA để mở form Ghi kết quả cuối. */
    miniTest,
    cuoiKhoa: cuoiKhoaEm,
  };
}

export { ENTRY_SKILLS };
