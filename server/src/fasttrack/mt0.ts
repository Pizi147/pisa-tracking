/**
 * MT0 MÁY CHỦ (PR-MT0, đặc tả T5, T5b) — luật thuần ở `shared/domain/mt0.ts`; file này tạo / mở lại / huỷ / nối / đọc MT0 theo lô.
 * MT0 = `assessment_attempts` `kind = 'mt0'`, `attempt_no = 0`, gắn khoá lớp thường đang chạy (`route IS NULL`). Không bao giờ xoá dòng
 * hay điểm: huỷ = `status = 'cancelled'`, mở lại được. Mọi hàm ghi chạy TRONG `tx` của thao tác gây ra nó; số câu SQL không tăng theo số em.
 */
import { O_CHO_TU_SQL, capNhatConOCho } from './conOCho.ts';
import { chenNhieuDong, db, theoLo } from '../db.ts';
import { DA_HUY_THAT_SQL,
  ASSESSED_SKILLS, MOC_FINAL_ROI_MT0, coMt0, finalRoiMt0, hanChamFinalLenFt, lenFtSom, ngayVN, skillShort, hanChamMt0, kyNangHuy, kyNangSosMt0, trangThaiMt0, tuanLich, tuanMt0,
  type AssessedSkill, type Huong, type ProgrammeCode, type TrangThaiMt0,
} from '../../../shared/domain/index.ts';
import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { nhoTheoBang } from '../platform/nguCanhRequest.ts';
import { ensurePeriods, mondayOf } from '../platform/week.ts';
import { tuanFinalCacLop } from '../classes/schedule.ts';
import { assessedBands } from './scoring.ts';


/** Tuần sớm nhất / muộn nhất của các kỹ năng Final còn thi, theo khoá. Một câu mỗi lô. */
export function tuanFinalCuaKhoa(cycleIds: readonly number[]): Map<number, { classId: number | null; dau: string; cuoi: string }> {
  const out = new Map<number, { classId: number | null; dau: string; cuoi: string }>();
  theoLo([...new Set(cycleIds)], (lo, ph) => {
    for (const r of db().prepare(
      `SELECT f.cycle_id, f.class_id, MIN(pr.week_start) AS dau, MAX(pr.week_start) AS cuoi
         FROM assessment_attempts f JOIN attempt_skills k ON k.attempt_id = f.id AND k.required = 1 AND k.sit_status != 'cancelled'
         JOIN report_periods pr ON pr.id = k.planned_period_id
        WHERE f.kind = 'final' AND f.status != 'cancelled' AND f.cycle_id IN (${ph}) GROUP BY f.id`,
    ).all(...lo) as any[]) out.set(r.cycle_id, { classId: r.class_id ?? null, dau: r.dau, cuoi: r.cuoi });
  });
  return out;
}

/** Đặt tuần cho MT0 máy xếp (lượt + mọi kỹ năng), mỗi tuần đích một cặp câu. Trả các tuần đã đặt. Trong `tx`. */
function datTuanMt0(ds: readonly { id: number; tuan: string }[]): ReturnType<typeof ensurePeriods> {
  const now = nowIso();
  const ky = ensurePeriods([...new Set(ds.map((x) => x.tuan))]);
  if (!ds.length) return ky;
  for (const [tuan, k] of ky) {
    theoLo(ds.filter((x) => x.tuan === tuan).map((x) => x.id), (lo, ph) => {
      db().prepare(`UPDATE attempt_skills SET planned_period_id = ?, updated_at = ? WHERE attempt_id IN (${ph})`).run(k.id, now, ...lo);
      db().prepare(`UPDATE assessment_attempts SET planned_period_id = ?, updated_at = ? WHERE id IN (${ph})`).run(k.id, now, ...lo);
    });
  }
  capNhatConOCho(ds.map((x) => x.id));   // TD7b
  return ky;
}

/** MT0 còn chờ, chưa điểm, chưa ai dời tay (mọi kỹ năng `plan_source = 'auto'`). */
const MT0_MAY_XEP_SQL = `m.kind = 'mt0' AND m.status = 'planned'
  AND NOT EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = m.id AND k.plan_source != 'auto')
  AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = m.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL))`;

/** N347: tuần vào FT của HV có MT0 `m` — quyết định Lên FT đang chờ ở lớp của MT0, hoặc đầu lộ trình FT khi HV đã sang. Không có → null. */
export const TUAN_VAO_FT_SQL = (m: string): string => `COALESCE(
  (SELECT l.tuan_bat_dau FROM lenh_chuyen_lop l WHERE l.student_id = ${m}.student_id AND l.trang_thai = 'cho' AND l.huong = 'fast_track' AND l.lop_nguon_id = ${m}.class_id),
  (SELECT sp.week_start FROM learning_cycles cv JOIN report_periods sp ON sp.id = cv.start_period_id WHERE cv.id = ${m}.cycle_id AND cv.route IS NOT NULL))`;

/**
 * PR-MT0 (chủ SP chốt Q2 = A) + N335: Final của khoá lớp thường đổi tuần (một HV hoặc mốc cả lớp) → MT0 máy xếp đi theo (kể cả MT0 đã theo HV sang lộ trình
 * FT): lớp luật mới = `tuanMt0`, không kéo về tuần đã qua, tuần thi đã qua thì giữ; lớp Final trước 04/01/2027 = tuần ĐẦU của Final. `lopCu` = tuần Final của lớp
 * trước khi dời: quyết định vốn vào SAU Final mà Final dời tới đúng hoặc qua tuần vào → tuần sau Final mới; HV lên sớm thì giữ. Không có MT0 → một câu đọc. Trong `tx`.
 */
export function mt0TheoFinal(actorUserId: number | null, cycleIds: readonly number[], lopCu: string | null = null): number[] {
  const mt0: { id: number; cycle_id: number; class_id: number | null; daSang: number; vao: string | null; ky: string }[] = [];
  theoLo(cycleIds, (lo, ph) => {
    mt0.push(...db().prepare(
      `SELECT m.id, cy.id AS cycle_id, m.class_id, m.cycle_id != cy.id AS daSang, ${TUAN_VAO_FT_SQL('m')} AS vao,
              (SELECT GROUP_CONCAT(DISTINCT pr.week_start) FROM attempt_skills k JOIN report_periods pr ON pr.id = k.planned_period_id WHERE k.attempt_id = m.id) AS ky
         FROM learning_cycles cy JOIN assessment_attempts m ON m.student_id = cy.student_id
          AND (m.cycle_id = cy.id OR m.class_id = (SELECT f.class_id FROM assessment_attempts f WHERE f.cycle_id = cy.id AND f.kind = 'final' AND f.status != 'cancelled'))
        WHERE cy.id IN (${ph}) AND ${MT0_MAY_XEP_SQL}`,
    ).all(...lo) as any[]);
  });
  if (!mt0.length) return [];
  const final = tuanFinalCuaKhoa(mt0.map((m) => m.cycle_id));
  const lop = tuanFinalCacLop(mt0.flatMap((m) => m.class_id ?? []));
  const nay = mondayOf(demoToday());
  const doi = mt0.flatMap((m) => {
    const f = final.get(m.cycle_id), tuanFinalLop = lop.get(m.class_id ?? 0) ?? null;
    if (!f) return [];
    if (!finalRoiMt0(tuanFinalLop)) return m.daSang || m.ky === f.dau ? [] : [{ id: m.id, tuan: f.dau }];
    let tuanVao = m.vao;
    if (lenFtSom(tuanVao, tuanFinalLop!)) {
      if (!(lopCu && !lenFtSom(tuanVao, lopCu)) && !(m.ky >= mondayOf(tuanVao!))) return [];
      tuanVao = null;
    }
    const tuan = tuanMt0({ tuanFinalLop, tuanFinalCuoi: f.cuoi, tuanVao })!;
    return m.ky === tuan || tuan < nay || m.ky < nay ? [] : [{ id: m.id, tuan }];
  });
  const now = nowIso(), ma = datTuanMt0(doi);
  chenNhieuDong('INSERT INTO attempt_schedule_history (attempt_id, action, field, new_value, reason, actor_user_id, created_at)',
    doi.map((x) => [x.id, 'week_set', 'planned_period', ma.get(x.tuan)!.code, 'Theo tuần Final Test', actorUserId, now]));
  return doi.map((x) => x.id);
}

/**
 * Mỗi lớp luật N335 có HV lên FT → ngày (giờ VN) đầu tiên có HV được chốt (dòng lịch sử MT0 tạo / chọn lại). MT0 xếp tay (N340) chỉ tính khi HV có hướng Lên FT
 * hoặc đã sang lộ trình FT, ngày = lúc chọn hướng. HV lên FT sớm (MT0 không sau tuần Final) không tính (N347). Một câu cho mọi lớp, nhớ trong request.
 */
const ngayChotLenFt = () => nhoTheoBang(['assessment_attempts', 'attempt_schedule_history', 'report_periods', 'lo_trinh_tiep_theo', 'learning_cycles'], 'n335-chot-len-ft', () => new Map((db().prepare(
  `SELECT lop, MIN(CASE WHEN tay THEN MAX(COALESCE(luc, ''), COALESCE(chon, '')) ELSE luc END) AS luc FROM (
     SELECT m.class_id AS lop, m.plan_source = 'manual' AS tay, COALESCE(lt.updated_at, cy.created_at) AS chon,
            (SELECT MAX(h.created_at) FROM attempt_schedule_history h WHERE h.attempt_id = m.id AND h.action IN ('created', 'reopened')) AS luc,
            (SELECT p.week_start FROM report_periods p WHERE p.id = m.planned_period_id) AS tuan,
            (SELECT MIN(p.week_start) FROM assessment_attempts f JOIN report_periods p ON p.id = f.planned_period_id
              WHERE f.class_id = m.class_id AND f.kind = 'final' AND f.status != 'cancelled') AS final
       FROM assessment_attempts m JOIN learning_cycles cy ON cy.id = m.cycle_id
       LEFT JOIN lo_trinh_tiep_theo lt ON lt.student_id = m.student_id AND lt.class_id = m.class_id AND lt.huong = 'fast_track'
      WHERE m.kind = 'mt0' AND m.status != 'cancelled' AND m.class_id IS NOT NULL AND (m.plan_source != 'manual' OR lt.huong IS NOT NULL OR cy.route IS NOT NULL))
    WHERE final >= ? AND COALESCE(tuan, '9') > final GROUP BY lop`).all(MOC_FINAL_ROI_MT0) as { lop: number; luc: string | null }[]).map((r) => [r.lop, ngayVN(r.luc ?? '')])));
/**
 * N335: bài Final này theo hạn chấm thứ Hai (`cham_final_len_ft`) không — lớp có HV lên FT, cả lớp một hạn. Head chốt sau thứ Hai đó thì giữ hạn thứ Tư,
 * việc không thành Muộn ngay khi Head bấm. Bài khác Final / tuần thi trước mốc: 0 câu.
 */
export function finalLenFt(a: { kind?: string | null; class_id?: number | null }, tuanThi: string | null | undefined): boolean {
  if (a.kind !== 'final' || !a.class_id || !finalRoiMt0(tuanThi)) return false;
  const ngay = ngayChotLenFt().get(a.class_id);
  return ngay !== undefined && ngay <= hanChamFinalLenFt(tuanThi!);
}

/** Tuần máy xếp MT0 mới (và chữ "tự xếp …" ở xem trước Chuyển lớp): `tuanMt0`; luật mới chốt muộn, tuần đó đã qua → tuần này (`nay` = thứ Hai tuần này, nơi gọi đọc một lần). */
export function tuanMt0May(tuanFinalLop: string | null, tuanFinalCuoi: string | null, nay: string, tuanVao: string | null = null): string | null {
  const tuan = tuanMt0({ tuanFinalLop, tuanFinalCuoi, tuanVao });
  return tuan && finalRoiMt0(tuanFinalLop) && tuan < nay ? nay : tuan;
}

export type DongMt0 = {
  studentId: number; classId: number; ma: ProgrammeCode | null; huong: Huong; mucTieu: number | null;
  /** N347: quyết định vừa ghi đổi tuần vào FT (hoặc là quyết định đầu tiên) → MT0 máy xếp đang chờ dời theo. */ doiTuan?: boolean;
  /** N347 ④: trong cửa sổ Chốt lộ trình mà bỏ "Theo luồng" → chỉ dời MT0 đang có: không tạo, không mở lại (`mo` = khôi phục quyết định thì mở lại). */ chiDoi?: boolean; mo?: boolean;
};

/**
 * ĐỒNG BỘ MT0 sau khi ghi hướng Lộ trình tiếp theo (một em hoặc cả lớp) — gọi TRONG `tx`.
 * Lên FT (FOU/BE/ELE): chưa có → tạo ở tuần `tuanMt0` của HV (N335, theo tuần vào FT của quyết định đang chờ N347; tuần đó đã qua → tuần này); đã huỷ → mở lại;
 * chưa điểm → cập nhật Target, tuần vào đổi thì dời theo (dời tay, tuần thi đã qua: giữ).
 * Hướng khác: MT0 chưa điểm → huỷ ("Bỏ hướng Lên FT"), trừ khi quyết định Lên FT còn chờ; có điểm → giữ (trạng thái suy ra "không dùng").
 */
export function dongBoMt0(actorUserId: number, dongs: readonly DongMt0[]): void {
  if (!dongs.length) return;
  const conn = db();
  const now = nowIso();
  const sids = dongs.map((d) => d.studentId);
  /* Khoá lớp thường đang chạy + MT0 của khoá đó (kể cả đã huỷ) + có điểm chưa — MỘT câu mỗi lô. */
  const khoa = new Map<number, { cycleId: number; target: number | null; lenh: { lop: number; vao: string } | null; mt0: { id: number; status: string; coDiem: boolean; classId: number | null; doiTay: boolean; xepTay: boolean; tuan: string | null } | null }>();
  theoLo(sids, (lo, ph) => {
    for (const r of conn.prepare(
      `SELECT cy.id AS cycle_id, cy.student_id, cy.target_score, a.id AS mt0_id, a.status, a.class_id, a.plan_source, l.lop_nguon_id, l.tuan_bat_dau,
              (SELECT p.week_start FROM report_periods p WHERE p.id = a.planned_period_id) AS tuan,
              EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL)) AS co_diem,
              EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = a.id AND k.plan_source != 'auto') AS doi_tay
         FROM learning_cycles cy LEFT JOIN assessment_attempts a ON a.cycle_id = cy.id AND a.kind = 'mt0'
         LEFT JOIN lenh_chuyen_lop l ON l.student_id = cy.student_id AND l.trang_thai = 'cho' AND l.huong = 'fast_track'
        WHERE cy.status = 'active' AND cy.route IS NULL AND cy.student_id IN (${ph})`,
    ).all(...lo) as any[]) {
      khoa.set(r.student_id, {
        cycleId: r.cycle_id, target: r.target_score ?? null, lenh: r.lop_nguon_id ? { lop: r.lop_nguon_id, vao: r.tuan_bat_dau } : null,
        mt0: r.mt0_id ? { id: r.mt0_id, status: r.status, coDiem: !!r.co_diem, classId: r.class_id ?? null, doiTay: !!r.doi_tay, xepTay: r.plan_source === 'manual', tuan: r.tuan ?? null } : null,
      });
    }
  });

  const tao: (DongMt0 & { cycleId: number; target: number | null })[] = [];
  const moLai: number[] = [];
  /** MT0 mở lại mà em đã sang lớp khác (chuyển giữ khoá — MT0 bị huỷ "Chuyển lớp") → theo lớp mới, tuần Final lớp mới. */
  const doiLop: { id: number; classId: number; cycleId: number }[] = [];
  /** N335: mở lại ở cùng lớp, chưa ai dời tay → xếp lại tuần (Final có thể đã đổi trong lúc huỷ). Lớp luật cũ giữ tuần đang có. */
  const xepLai: { id: number; classId: number; cycleId: number }[] = [];
  /** N347: MT0 đang chờ, tuần vào FT vừa đổi. */
  const theoVao: { id: number; classId: number; cycleId: number; tuan: string | null }[] = [];
  const nay = mondayOf(demoToday());
  const huy: number[] = [];
  const doiTarget = new Map<number | null, number[]>();
  for (const d of dongs) {
    const k = khoa.get(d.studentId);
    if (!k) continue;   // dữ liệu cũ chưa có khoá lớp thường đang chạy — bỏ qua, không lỗi
    const target = d.mucTieu ?? k.target;
    if (coMt0(d.ma, d.huong)) {
      if (d.chiDoi && (!k.mt0 || (k.mt0.status === 'cancelled' && !d.mo))) continue;
      if (!k.mt0) { tao.push({ ...d, cycleId: k.cycleId, target }); continue; }
      if (d.doiTuan && k.mt0.status === 'planned' && !k.mt0.coDiem && !k.mt0.doiTay && (k.mt0.tuan ?? nay) >= nay) theoVao.push({ id: k.mt0.id, classId: d.classId, cycleId: k.cycleId, tuan: k.mt0.tuan });
      if (k.mt0.status === 'cancelled') {
        moLai.push(k.mt0.id);
        const dong = { id: k.mt0.id, classId: d.classId, cycleId: k.cycleId };
        if (!k.mt0.coDiem && k.mt0.classId !== d.classId) doiLop.push(dong);
        else if (!k.mt0.coDiem && !k.mt0.doiTay) xepLai.push(dong);
      }
      if (!k.mt0.coDiem) doiTarget.set(target, [...(doiTarget.get(target) ?? []), k.mt0.id]);
    } else if (k.mt0 && k.mt0.status !== 'cancelled' && !k.mt0.coDiem && !k.mt0.xepTay && k.lenh?.lop !== d.classId) {   // N340: MT0 người xếp tay thì máy không huỷ
      huy.push(k.mt0.id);
    }
  }

  if (huy.length) huyLuotChuaDiem(actorUserId, huy, 'Bỏ hướng Lên FT');
  if (moLai.length) {
    theoLo(moLai, (lo, ph) => {
      conn.prepare(`UPDATE assessment_attempts SET status = 'planned', cancel_reason = NULL, cancelled_at = NULL, updated_at = ? WHERE id IN (${ph})`).run(now, ...lo);
    });
    chenNhieuDong('INSERT INTO attempt_schedule_history (attempt_id, action, reason, actor_user_id, created_at)',
      moLai.map((id) => [id, 'reopened', 'Chọn lại Lên FT', actorUserId, now]));
  }
  for (const [target, ids] of doiTarget) {
    theoLo(ids, (lo, ph) => {
      conn.prepare(`UPDATE assessment_attempts SET target_at_attempt = ? WHERE id IN (${ph})`).run(target, ...lo);
    });
  }
  const canTuan = [...tao, ...doiLop, ...xepLai, ...theoVao];
  if (!canTuan.length) return;

  /* Tuần Final của lớp + tuần Final của từng HV (thi bù muộn) — mỗi thứ một câu cho cả lô. Lớp chưa có tuần Cuối khoá → MT0 chưa xếp. */
  const tuanFinalLop = tuanFinalCacLop(canTuan.map((x) => x.classId));
  const final = tuanFinalCuaKhoa(canTuan.map((x) => x.cycleId));
  const vaoCua = new Map([...khoa.values()].flatMap((k) => (k.lenh ? [[k.cycleId, k.lenh] as const] : [])));
  const tuanCua = (x: { classId: number; cycleId: number }): string | null => {
    const f = final.get(x.cycleId), l = vaoCua.get(x.cycleId);
    return tuanMt0May(tuanFinalLop.get(x.classId) ?? null, f && f.classId === x.classId ? f.cuoi : null, nay, l?.lop === x.classId ? l.vao : null);
  };
  const xep = (ds: readonly { id: number; classId: number; cycleId: number; tuan?: string | null }[]) =>
    ds.flatMap((x) => { const tuan = tuanCua(x); return tuan && tuan !== x.tuan && finalRoiMt0(tuanFinalLop.get(x.classId)) ? [{ id: x.id, tuan }] : []; });
  const doi = xep(theoVao), kyDoi = datTuanMt0([...xep(xepLai), ...doi]);
  chenNhieuDong('INSERT INTO attempt_schedule_history (attempt_id, action, field, new_value, reason, actor_user_id, created_at)',
    doi.map((x) => [x.id, 'week_set', 'planned_period', kyDoi.get(x.tuan)!.code, 'Theo tuần vào Fast Track', actorUserId, now]));
  const ky = ensurePeriods([...new Set([...tao, ...doiLop].map(tuanCua).filter((x): x is string => !!x))]);
  const kyCua = (x: { classId: number; cycleId: number }) => { const t = tuanCua(x); return t ? ky.get(t) ?? null : null; };
  /* Một UPDATE mỗi lớp đích × tuần (thường một), không theo số em. */
  const nhom = new Map<string, { lop: number; pid: number | null; ids: number[] }>();
  for (const x of doiLop) {
    const pid = kyCua(x)?.id ?? null, k = `${x.classId}:${pid}`;
    if (!nhom.has(k)) nhom.set(k, { lop: x.classId, pid, ids: [] });
    nhom.get(k)!.ids.push(x.id);
  }
  for (const { lop, pid, ids } of nhom.values()) {
    theoLo(ids, (lo, ph) => {
      conn.prepare(`UPDATE assessment_attempts SET class_id = ?, planned_period_id = ?, plan_source = 'auto', updated_at = ? WHERE id IN (${ph})`).run(lop, pid, now, ...lo);
      conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, plan_source = 'auto', updated_at = ? WHERE attempt_id IN (${ph})`).run(pid, now, ...lo);
    });
    capNhatConOCho(ids);   // TD7b: MT0 đổi lớp đích + tuần
  }
  if (!tao.length) return;
  chenNhieuDong(
    `INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, plan_source, status, target_at_attempt, created_by, created_at)`,
    tao.map((d) => [d.cycleId, d.studentId, 0, 'mt0', d.classId, kyCua(d)?.id ?? null, 'auto', 'planned', d.target, actorUserId, now]),
  );
  /* INSERT nhiều dòng không trả id → đọc lại MỘT câu theo khoá (UNIQUE cycle_id, attempt_no). */
  const moi: { id: number; cycle_id: number; student_id: number; planned_period_id: number | null }[] = [];
  theoLo(tao.map((d) => d.cycleId), (lo, ph) => {
    moi.push(...conn.prepare(`SELECT id, cycle_id, student_id, planned_period_id FROM assessment_attempts WHERE kind = 'mt0' AND cycle_id IN (${ph})`).all(...lo) as any[]);
  });
  chenNhieuDong(
    'INSERT INTO attempt_skills (attempt_id, skill, required, planned_period_id, plan_source, sit_status, created_at)',
    moi.flatMap((a) => ASSESSED_SKILLS.map((k) => [a.id, k, 1, a.planned_period_id, 'auto', 'scheduled', now])),
  );
  capNhatConOCho(moi.map((a) => a.id));   // TD7b: MT0 mới
  chenNhieuDong('INSERT INTO attempt_schedule_history (attempt_id, action, actor_user_id, created_at)',
    moi.map((a) => [a.id, 'created', actorUserId, now]));
  const tuanTheoKy = new Map([...ky.values()].map((p) => [p.id, p.weekStart]));
  chenNhieuDong(
    'INSERT INTO journey_events (student_id, cycle_id, event_type, event_date, title, ref_table, ref_id, dedup_key, created_by, created_at)',
    moi.map((a) => {
      const tuan = a.planned_period_id ? tuanTheoKy.get(a.planned_period_id) ?? null : null;
      return [a.student_id, a.cycle_id, 'mock_scheduled', tuan ?? demoToday(), tuan ? `MT0 · ${tuanLich(tuan)}` : 'MT0',
        'assessment_attempts', a.id, `mt0:${a.id}:tao`, actorUserId, now];
    }),
  );
}

/** Huỷ các lượt (MT0, Mock — chưa điểm, nơi gọi đã lọc) với lý do; ghi lịch sử. Trong `tx`. Không xoá gì. */
export function huyLuotChuaDiem(actorUserId: number | null, ids: readonly number[], lyDo: string): void {
  if (!ids.length) return;
  const now = nowIso();
  theoLo(ids, (lo, ph) => {
    db().prepare(`UPDATE assessment_attempts SET status = 'cancelled', cancel_reason = ?, cancelled_at = ?, updated_at = ? WHERE id IN (${ph})`)
      .run(lyDo, now, now, ...lo);
  });
  chenNhieuDong('INSERT INTO attempt_schedule_history (attempt_id, action, reason, actor_user_id, created_at)',
    ids.map((id) => [id, 'cancelled', lyDo, actorUserId, now]));
}

/** N182 mở rộng (chủ SP 09/12, ca HV 479): lý do huỷ MT khi lộ trình kết thúc — `moLaiMtLoTrinh` chỉ mở lại lượt mang đúng lý do này. */
export const LY_DO_HUY_KET_THUC_LT = 'Kết thúc lộ trình';
const CHUA_DIEM_SQL = `NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL))`;

/**
 * N182 mở rộng: lộ trình kết thúc (mọi đường — `ghiBanChup`) → MT (Mock / MT0) chưa có điểm nào của nó huỷ "Kết thúc lộ trình": không còn chiếm tuần
 * (N130) hay sinh việc ở lộ trình mới. Lượt có điểm giữ (là kết quả của lộ trình cũ). Trong `tx`; theo lô. Trả id đã huỷ.
 * N199 (chủ SP 10/12): chỉ lượt tuần test CHƯA TỚI (ô chờ sớm nhất sau ngày kết thúc, hoặc chưa xếp tuần) — lượt đã tới tuần là "đã test, chờ điểm",
 * giữ ở lộ trình cũ (GV vẫn nhập, `choDiemLtDong`). Gọi sau khi `ended_at` đã ghi (thiếu thì huỷ như trước N199) — không đọc thêm ngày.
 */
export function huyMtLoTrinhDong(actorUserId: number | null, cycleIds: readonly number[]): number[] {
  const ids: number[] = [];
  /* Cờ chưa tính (`''`) → tính tại chỗ (`O_CHO_TU_SQL`), không đoán: đoán "chưa tới" là huỷ bài đã test. */
  theoLo(cycleIds, (lo, ph) => {
    for (const r of db().prepare(`SELECT a.id FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id
        WHERE a.cycle_id IN (${ph}) AND a.kind IN ('mock', 'mt0', 'mtp') AND a.status = 'planned' AND ${CHUA_DIEM_SQL}
          AND COALESCE(CASE WHEN a.o_cho_tu = '' THEN ${O_CHO_TU_SQL} ELSE a.o_cho_tu END > COALESCE(cy.ended_at, ''), 1)`)
      .all(...lo) as any[]) ids.push(r.id as number);
  });
  huyLuotChuaDiem(actorUserId, ids, LY_DO_HUY_KET_THUC_LT);
  return ids;
}

/** Lộ trình mở lại (Hoàn tác Bước tiếp / Kết thúc học, Học lại chạy tiếp) → MT đã huỷ "Kết thúc lộ trình" của nó về như trước. Trong `tx`. */
export function moLaiMtLoTrinh(actorUserId: number | null, cycleIds: readonly number[], lyDo: string): number[] {
  const ids: number[] = [];
  theoLo(cycleIds, (lo, ph) => {
    for (const r of db().prepare(`SELECT id FROM assessment_attempts WHERE cycle_id IN (${ph}) AND status = 'cancelled' AND cancel_reason = ?`)
      .all(...lo, LY_DO_HUY_KET_THUC_LT) as any[]) ids.push(r.id as number);
  });
  if (!ids.length) return ids;
  const now = nowIso();
  theoLo(ids, (lo, ph) => {
    db().prepare(`UPDATE assessment_attempts SET status = 'planned', cancel_reason = NULL, cancelled_at = NULL, updated_at = ? WHERE id IN (${ph})`).run(now, ...lo);
  });
  chenNhieuDong('INSERT INTO attempt_schedule_history (attempt_id, action, reason, actor_user_id, created_at)',
    ids.map((id) => [id, 'reopened', lyDo, actorUserId, now]));
  return ids;
}

/**
 * CHỐT Ở CHUYỂN LỚP / CHUYỂN TIẾP LỚP (T5b) — gọi TRONG `tx`, SAU khi mở lộ trình mới. `cuCycleId` = khoá lớp thường vừa đóng (hoặc giữ).
 * `ftCycleId` có: MT0 chưa huỷ của khoá cũ chuyển `cycle_id` sang lộ trình FT (giữ `class_id` = lớp thường — GV lớp cũ vẫn nhập điểm);
 * lộ trình FT chưa có điểm đầu vào → đầu vào = MT0 (`baseline_source = 'mt0'`). `ftCycleId` null: MT0 chưa điểm → huỷ `lyDo`; có điểm →
 * ở lại khoá cũ ("MT0 · không dùng"). Theo lô: số câu không tăng theo số em.
 */
export function noiMt0VaoFt(
  actorUserId: number, items: readonly { sid: number; cuCycleId: number | null; ftCycleId: number | null; ngay: string }[],
  lyDoHuy = 'Không lên FT',
): void {
  const co = items.filter((x) => x.cuCycleId);
  if (!co.length) return;
  const conn = db();
  const now = nowIso();
  const mt0 = new Map<number, { id: number; coDiem: boolean; xepTay: boolean; con: boolean }>();
  theoLo(co.map((x) => x.cuCycleId!), (lo, ph) => {
    for (const r of conn.prepare(
      `SELECT a.id, a.cycle_id, a.plan_source,
              EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL)) AS co_diem,
              ${MT0_CON_SQL('a.id')} AS con
         FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.route IS NULL   -- chỉ MT0 còn ở khoá lớp thường
        WHERE a.kind = 'mt0' AND a.status != 'cancelled' AND a.cycle_id IN (${ph})`,
    ).all(...lo) as any[]) mt0.set(r.cycle_id, { id: r.id, coDiem: !!r.co_diem, xepTay: r.plan_source === 'manual', con: !!r.con });
  });
  const noi = co.flatMap((x) => {
    const m = mt0.get(x.cuCycleId!);
    return m && x.ftCycleId ? [{ ...x, ftCycleId: x.ftCycleId, mt0Id: m.id, con: m.con }] : [];
  });
  huyLuotChuaDiem(actorUserId, co.flatMap((x) => {
    const m = mt0.get(x.cuCycleId!);
    return m && !x.ftCycleId && !m.coDiem && !m.xepTay ? [m.id] : [];
  }), lyDoHuy);
  if (!noi.length) return;
  /* Một câu mỗi lô: CASE id → lộ trình mới (3 tham số / em). */
  theoLo(noi, (lo) => {
    conn.prepare(`UPDATE assessment_attempts SET cycle_id = CASE id ${lo.map(() => 'WHEN ? THEN ?').join(' ')} END, updated_at = ?
                   WHERE id IN (${lo.map(() => '?').join(',')})`)
      .run(...lo.flatMap((x) => [x.mt0Id, x.ftCycleId]), now, ...lo.map((x) => x.mt0Id));
    const dv = lo.filter((x) => x.con);   // MT0 đã xoá không làm đầu vào; khôi phục thì nối (`dauVaoTuMt0`)
    if (dv.length) conn.prepare(`UPDATE learning_cycles SET baseline_attempt_id = CASE id ${dv.map(() => 'WHEN ? THEN ?').join(' ')} END, baseline_source = 'mt0'
                   WHERE id IN (${dv.map(() => '?').join(',')}) AND baseline_attempt_id IS NULL AND baseline_score IS NULL`)
      .run(...dv.flatMap((x) => [x.ftCycleId, x.mt0Id]), ...dv.map((x) => x.ftCycleId));
    /* PR-LCa (LCa-3): MT0 chưa điểm mang Target của lộ trình FT vừa mở (KCK: `datKck` xoá sau). */
    conn.prepare(`UPDATE assessment_attempts SET target_at_attempt = (SELECT cy.target_score FROM learning_cycles cy WHERE cy.id = assessment_attempts.cycle_id)
                   WHERE id IN (${lo.map(() => '?').join(',')})
                     AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = assessment_attempts.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL))`)
      .run(...lo.map((x) => x.mt0Id));
  }, 250);
  chenNhieuDong(
    'INSERT INTO journey_events (student_id, cycle_id, event_type, event_date, title, ref_table, ref_id, dedup_key, created_by, created_at)',
    noi.map((x) => [x.sid, x.ftCycleId, 'mock_scheduled', x.ngay, 'MT0 · mốc đầu vào', 'assessment_attempts', x.mt0Id, `mt0:${x.mt0Id}:noi`, actorUserId, now]),
    ' ON CONFLICT DO NOTHING',
  );
}

/** MT0 chưa bị xoá — "Xoá MT0" bỏ cả 4 kỹ năng, dòng lượt vẫn còn. Lượt không có dòng kỹ năng nào (dữ liệu cũ) là chưa xoá. */
const MT0_CON_SQL = (id: string) => `COALESCE((SELECT MAX(k.required) FROM attempt_skills k WHERE k.attempt_id = ${id}), 1)`;

/**
 * N340: MT0 ở lộ trình FT ↔ đầu vào, cùng luật `noiMt0VaoFt` (N264): HV chưa có đầu vào → MT0 thành đầu vào, đã có thì giữ; MT0 đã xoá → đầu vào đang trỏ
 * tới nó về trống. Trong `tx`.
 */
export function dauVaoTuMt0(attemptId: number): void {
  const conn = db(), lt = `id = (SELECT cycle_id FROM assessment_attempts WHERE id = ?)`;
  if ((conn.prepare(`SELECT ${MT0_CON_SQL('?')} AS con`).get(attemptId) as any).con) {
    conn.prepare(`UPDATE learning_cycles SET baseline_attempt_id = ?, baseline_source = 'mt0'
                   WHERE ${lt} AND route IS NOT NULL AND baseline_attempt_id IS NULL AND baseline_score IS NULL`).run(attemptId, attemptId);
  } else conn.prepare(`UPDATE learning_cycles SET baseline_attempt_id = NULL, baseline_source = NULL WHERE ${lt} AND baseline_attempt_id = ?`).run(attemptId, attemptId);
}

/** Lượt của lộ trình FT khi em về lớp thường (PR-CL B4) — MỘT kế hoạch cho xem trước (`xemChuyenLop.veThuong`) và thi hành (`veLopThuong`). */
export type KeHoachVeThuong = {
  /** MT0 sẽ xử lý: có điểm → về khoá thường trước ("MT0 · không dùng"); chưa điểm → huỷ. null: không có MT0, hoặc có điểm mà em vào thẳng FT (để nguyên). */
  mt0: { id: number; coDiem: boolean; kyNang: string[] } | null;
  khoaTruocId: number | null;
  mockHuy: { id: number; ten: string }[];
  /** "MT0 L", "MT3 L"… — điểm đã có, giữ nguyên. */
  giuDiem: string[];
};

const THU_TU_KY = ['listening', 'reading', 'writing1', 'writing2', 'writing', 'speaking'];

/**
 * MỘT câu cho một lộ trình FT: lượt chưa huỷ + kỹ năng đã có điểm + khoá lớp thường ngay trước (`seq` nhỏ hơn, `route IS NULL`). Mock "chưa có điểm"
 * = `planned` và không kỹ năng nào có điểm; lượt có điểm (kể cả một phần) giữ nguyên.
 */
export function keHoachVeThuong(ft: { id: number; student_id: number; seq: number }): KeHoachVeThuong {
  const rows = db().prepare(
    `SELECT a.id, a.kind, a.attempt_no, a.status,
            (SELECT group_concat(s.skill) FROM assessment_scores s WHERE s.attempt_id = a.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL)) AS ky,
            (SELECT k.id FROM learning_cycles k WHERE k.student_id = ? AND k.route IS NULL AND k.seq < ? ORDER BY k.seq DESC LIMIT 1) AS khoa_truoc
       FROM assessment_attempts a WHERE a.cycle_id = ? AND a.status != 'cancelled' ORDER BY a.attempt_no, a.id`,
  ).all(ft.student_id, ft.seq, ft.id) as any[];
  const khoaTruocId = (rows[0]?.khoa_truoc ?? null) as number | null;
  const kyCua = (r: any) => String(r.ky ?? '').split(',').filter(Boolean).sort((a, b) => THU_TU_KY.indexOf(a) - THU_TU_KY.indexOf(b));
  const tenCua = (r: any) => (r.kind === 'mt0' ? 'MT0' : `MT${r.attempt_no}`);
  const coDiem = (r: any) => !!r.ky;
  const m = rows.find((r) => r.kind === 'mt0');
  const mt0 = m && (!coDiem(m) || khoaTruocId) ? { id: m.id as number, coDiem: coDiem(m), kyNang: kyCua(m).map(skillShort) } : null;
  return {
    mt0, khoaTruocId,
    mockHuy: rows.filter((r) => r.kind !== 'mt0' && r.status === 'planned' && !coDiem(r)).map((r) => ({ id: r.id as number, ten: tenCua(r) })),
    giuDiem: rows.flatMap((r) => kyCua(r).map((k) => `${tenCua(r)} ${skillShort(k)}`)),
  };
}

/**
 * FT → LỚP THƯỜNG khi thi hành (PR-CL B4, đặc tả 08/10 §1) — HAI bước trong tx của `apDungMotDong`, quanh bản chụp lộ trình FT (R-C1: bản chụp = trạng thái
 * lúc đóng). Bước 1 (`huyKhiVeThuong`, TRƯỚC bản chụp): MT0 chưa điểm + Mock chưa điểm → huỷ "Học lại lớp thường". Bước 2 (`doiMt0KhiVeThuong`, SAU
 * bản chụp — bản chụp FT còn đầu vào + dòng MT0 có điểm): MT0 có điểm → về khoá thường trước (khoá đã đóng → "MT0 · không dùng"); lộ trình FT bỏ đầu vào MT0.
 * Không xoá dòng hay điểm nào. Không giới hạn thời gian (D3). Cả hai bước ≤ 4 câu ghi, không tham số đặt tên.
 */
export function huyKhiVeThuong(actorUserId: number, k: KeHoachVeThuong): void {
  huyLuotChuaDiem(actorUserId, [...(k.mt0 && !k.mt0.coDiem ? [k.mt0.id] : []), ...k.mockHuy.map((x) => x.id)], 'Học lại lớp thường');
}
export function doiMt0KhiVeThuong(ftCycleId: number, k: KeHoachVeThuong): void {
  if (!k.mt0) return;
  const conn = db();
  if (k.mt0.coDiem) conn.prepare('UPDATE assessment_attempts SET cycle_id = ?, updated_at = ? WHERE id = ?').run(k.khoaTruocId, nowIso(), k.mt0.id);
  conn.prepare('UPDATE learning_cycles SET baseline_attempt_id = NULL, baseline_source = NULL WHERE id = ? AND baseline_attempt_id = ?').run(ftCycleId, k.mt0.id);
}

/**
 * MT0-THEO-EM (chủ SP 06/11): MT0 là điểm của em — lớp FT em đang học (lớp đã kết thúc: em từng học) HIỆN MT0 đã nối vào lộ trình FT của em
 * (`noiMt0VaoFt`). `class_id` của MT0 giữ lớp thường cũ: chấm, hạn, trễ, quyền, việc, nợ, Phân tích vẫn theo lớp cũ — lớp FT chỉ hiện.
 * Trả cột `id` (lượt) + `lop` (lớp FT); `ph` = chỗ tham số các lớp.
 */
export const MT0_THEO_EM_SQL = (ph: string) => `SELECT DISTINCT m.id, e.class_id AS lop FROM enrollments e
  JOIN classes c ON c.id = e.class_id AND c.route IS NOT NULL
  JOIN assessment_attempts m ON m.student_id = e.student_id AND m.kind = 'mt0' AND m.status != 'cancelled'
  JOIN learning_cycles cy ON cy.id = m.cycle_id AND cy.route IS NOT NULL
 WHERE e.class_id IN (${ph}) AND (e.status = 'active' OR c.status = 'finished')`;

/**
 * MT-CU-CHUYEN-LOP (chủ SP 02/12): MT của em thi ở lớp FT CŨ (FT → FT giữ lộ trình; lượt đã thi ở lại `class_id` lớp lúc thi — N71) hiện ở lớp FT em
 * đang học: chỉ xem — việc, hạn, nợ, quyền nhập vẫn theo lớp lúc thi. Nơi dùng còn lọc `LUOT_HIEN_TAI_SQL` (lộ trình mới nhất).
 */
export const MT_THEO_EM_SQL = (ph: string) => `SELECT a.id, e.class_id AS lop FROM enrollments e
  JOIN classes c ON c.id = e.class_id AND c.route IS NOT NULL AND c.status = 'active'
  JOIN assessment_attempts a ON a.student_id = e.student_id AND a.kind IN ('mock', 'mtp') AND a.status != 'cancelled' AND a.class_id != e.class_id
 WHERE e.class_id IN (${ph}) AND e.status = 'active'`;

export type Mt0View = {
  attemptId: number; tuan: string | null; maTuan: string | null; han: string | null;
  trangThai: TrangThaiMt0; coDiem: boolean; sos: { skill: AssessedSkill; band: number }[];
};

/** Tuần đầu của một lượt theo các kỹ năng còn phải làm (câu con SQL, `a` = bí danh `assessment_attempts`). */
export const TUAN_LUOT_SQL = (a: string): string => `(SELECT MIN(pr.week_start) FROM attempt_skills k JOIN report_periods pr ON pr.id = k.planned_period_id
                WHERE k.attempt_id = ${a}.id AND k.required = 1 AND k.sit_status != 'cancelled')`;

/**
 * N383: tuần thi của ĐÚNG kỹ năng ở lượt `luot` (biểu thức SQL id lượt) — W1 / W2 thi cùng Writing; kỹ năng không có dòng lịch hoặc chưa có tuần → `cuaLuot`.
 * `cot` = cột của `report_periods` cần đọc. `function` (không `const`): các tệp nhập vòng gọi nó lúc nạp module.
 */
export function tuanKnSql(luot: string, kyNang: string, cuaLuot: string, cot: 'id' | 'week_start' | 'code' = 'week_start'): string {
  return `COALESCE((SELECT rpk.${cot} FROM attempt_skills kk JOIN report_periods rpk ON rpk.id = kk.planned_period_id
                WHERE kk.attempt_id = ${luot} AND kk.skill = CASE WHEN ${kyNang} IN ('writing1', 'writing2') THEN 'writing' ELSE ${kyNang} END), ${cuaLuot})`;
}

/** MT0 chưa huỷ (mới nhất) của mỗi em — MỘT câu lượt + MỘT câu điểm mỗi lô. */
export function mt0TheoHocVien(sids: readonly number[]): Map<number, Mt0View> {
  const out = new Map<number, Mt0View>();
  if (!sids.length) return out;
  const conn = db();
  const rows: any[] = [];
  theoLo(sids, (lo, ph) => {
    rows.push(...conn.prepare(
      `SELECT a.id, a.student_id, a.status, a.target_at_attempt, a.deadline_override, cy.route, cy.status AS cy_status, lt.huong, c.programme_code,
              (SELECT GROUP_CONCAT(k.skill) FROM attempt_skills k WHERE k.attempt_id = a.id AND ${DA_HUY_THAT_SQL('k')}) AS huy,
              ${TUAN_LUOT_SQL('a')} AS tuan
         FROM assessment_attempts a
         JOIN learning_cycles cy ON cy.id = a.cycle_id
         LEFT JOIN classes c ON c.id = a.class_id
         LEFT JOIN lo_trinh_tiep_theo lt ON lt.student_id = a.student_id AND lt.class_id = a.class_id
        WHERE a.kind = 'mt0' AND a.status != 'cancelled' AND a.student_id IN (${ph})
        ORDER BY a.id`,
    ).all(...lo) as any[]);
  });
  const diem = new Map<number, Record<string, number | null>>();
  theoLo(rows.map((r) => r.id as number), (lo, ph) => {
    for (const s of conn.prepare(`SELECT attempt_id, skill, band FROM assessment_scores WHERE attempt_id IN (${ph})`).all(...lo) as any[]) {
      const m = diem.get(s.attempt_id) ?? {};
      m[s.skill] = s.band;
      diem.set(s.attempt_id, m);
    }
  });
  for (const r of rows) {
    const e = diem.get(r.id) ?? {};
    const bands = assessedBands(e as any);
    const tuan = r.tuan ? String(r.tuan).slice(0, 10) : null;
    out.set(r.student_id, {
      attemptId: r.id, tuan, maTuan: tuan ? tuanLich(tuan) : null,
      han: r.deadline_override ?? (tuan ? hanChamMt0(tuan) : null),
      trangThai: trangThaiMt0({ status: r.status, trongLoTrinhFt: !!r.route, huongFt: !r.huong || r.huong === 'chua_quyet' || r.huong === 'fast_track', khoaDaDong: r.cy_status !== 'active' }),
      coDiem: Object.values(e).some((b) => b !== null && b !== undefined),
      sos: kyNangSosMt0(bands, r.target_at_attempt ?? null, r.programme_code, kyNangHuy(r.huy)),
    });
  }
  return out;
}


/* PR-LCb: việc Quản lý "Chốt lên FT" đã gộp vào "Chốt lộ trình" — `lopChoChotLoTrinh` (classes/lenhChuyen.ts). */
