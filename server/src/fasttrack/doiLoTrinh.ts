/**
 * ĐỔI LỘ TRÌNH CỦA EM (LO-TRINH-THEO-HV, chủ SP 11/11: "Lộ trình là theo HV, KHÔNG PHẢI THEO LỚP… luật liên quan đến MT các thứ thì vẫn là
 * theo lộ trình của học viên") — LT1 · LT2 · RF của lộ trình FT đang chạy, ô "Lộ trình đang học" ở Sửa thông tin.
 *
 *   quyền     `duocDoiLoTrinh` — QL · Quản trị (chi nhánh em) · GVCN lớp em đang học · TVV chi nhánh em (bốn vai đổi Môn học) + Admin chi nhánh em ([XM 2]).
 *   đứng yên  lượt đã có điểm / đã xong: lịch giữ, kỳ vọng + SOS giữ theo lộ trình lúc thi (`route_at_attempt`); lượt QL xếp tay (`manual`) giữ.
 *   theo mới  lượt hệ thống tự xếp chưa có điểm: dời theo lịch MT lộ trình mới (cùng lõi đổi tuần bắt đầu, KHÔNG về tuần đã qua); thiếu thì tạo;
 *             thừa (lộ trình mới ít MT hơn, chưa có dấu gì) huỷ — đổi lại sau thì mở lại đúng lượt đã huỷ.
 *   giữ       Môn học, Target, điểm đầu vào, Case (thêm mốc "Sang lộ trình …").
 *   ghi       Hành trình + nhật ký `cycle.update` (Lịch sử sửa "Lộ trình"); Hoàn tác qua `ghi_dao` (mọi dòng còn y như sau lúc đổi).
 *   chặn      lớp thường (đổi chương trình = Chuyển lớp) · "Khác" (Lộ trình mới) · lộ trình đã đóng · trùng.
 */
import { chenNhieuDong, db, theoLo, tx } from '../db.ts';
import { badRequest, conflict, forbidden, notFound, nowIso } from '../util.ts';
import type { Principal } from '../permissions.ts';
import { addJourney, writeAudit } from '../platform/audit.ts';
import { activeRouteCodes } from '../platform/sysconfig.ts';
import { GhiDao, daoLai, luuGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { apLichMacDinh, lichMtCua } from '../classes/schedule.ts';
import { chuyenCaseSangLoTrinh } from '../cases/systemClose.ts';
import { huyLuotChuaDiem } from './mt0.ts';
import { duocDoiLoTrinh } from './monDangKy.ts';
import { demoToday } from '../demoConfig.ts';
import { CO_DIEM_SQL, ROUTE_KHAC, tuanLich, tenRoute } from '../../../shared/domain/index.ts';
import type { DongDao } from '../duyet/loaiYeuCau.ts';
import { mondayOf } from '../platform/week.ts';
import { xaMoc } from '../cases/sosAuto.ts';
import { ghiSoLuot } from '../phanTich/soNghiaVu.ts';

export type TomTatDoiLoTrinh = { cu: string; moi: string; doi: string[]; tao: string[]; huy: string[]; giu: number };

const TRONG = 'IN (SELECT value FROM json_each(?))';
const LUOT = `attempt_id IN (SELECT id FROM assessment_attempts WHERE cycle_id ${TRONG})`;
/** Đợt 54: PA đang chạy của các HV (`sids`: JSON), dời MT thì mốc và hạn đi theo (`xaMoc` gọi cuối vùng chụp). */
export const MOC_PA = (sids: string): DongDao => ({ bang: 'case_interventions', dk: `status = 'started' AND case_id IN (SELECT id FROM sos_cases WHERE student_id ${TRONG})`, args: [sids], k: 'sua' });
/** Bảng + điều kiện đổi lộ trình chạm — MỘT nguồn cho Hoàn tác (Sửa thông tin) và Huỷ quyết định (đề xuất "lộ trình" ở Chờ duyệt). */
export function dongDaoDoiLoTrinh(cycleId: number, studentId: number): DongDao[] {
  return dongDaoLoTrinhNhieu([cycleId], [studentId]);
}
/** N351: cùng các dòng, cho nhiều lộ trình (Sửa cả lớp, khai giảng lớp FT). */
export function dongDaoLoTrinhNhieu(cycleIds: readonly number[], studentIds: readonly number[]): DongDao[] {
  const cy = JSON.stringify(cycleIds), sid = JSON.stringify(studentIds);
  return [
    { bang: 'learning_cycles', dk: `id ${TRONG}`, args: [cy], k: 'sua' },
    { bang: 'assessment_attempts', dk: `cycle_id ${TRONG}`, args: [cy], k: 'ca' },
    { bang: 'attempt_skills', dk: LUOT, args: [cy], k: 'ca' },
    { bang: 'attempt_schedule_history', dk: LUOT, args: [cy], k: 'them' },
    { bang: 'case_milestones', dk: `case_id IN (SELECT id FROM sos_cases WHERE cycle_id ${TRONG})`, args: [cy], k: 'them' },
    MOC_PA(sid),
    { bang: 'journey_events', dk: `student_id ${TRONG}`, args: [sid], k: 'them' },
  ];
}

/**
 * Đợt 53c: hạn chấm (`nghia_vu`) ghi trước COMMIT của lần đổi nên bản chụp không có. Gọi sau `daoLai`: tính lại hạn của đúng các lượt vừa trả về (lượt vừa xoá thì dòng sổ đã đi theo, Đợt 55b).
 * Không chụp `nghia_vu` vào bản ghi: sổ được hàm đêm và thao tác khác ghi lại, chụp thì Hoàn tác bị từ chối oan.
 */
export function ghiSoTheoDao(g: BanGhiDao): void {
  const muc = JSON.parse(g.du_lieu) as { bang: string; truoc: { id: number; attempt_id: number; __r: number }[]; sau: { id: number; attempt_id: number }[] }[];
  ghiSoLuot(muc.flatMap((m) => (m.bang === 'assessment_attempts' ? m.truoc.map((d) => d.__r) : m.bang === 'attempt_skills' ? m.sau.map((d) => d.attempt_id) : [])));
}

/** Lộ trình chọn được ở ô (thứ tự danh mục): lộ trình FT đang dùng, trừ "Khác" (cần tên — Lộ trình mới). */
const loTrinhChonDuoc = (): string[] => activeRouteCodes().filter((c) => c !== ROUTE_KHAC);

/** Kiểm lộ trình đích của lộ trình `c` (400 nói rõ) → mã đã chuẩn hoá. Một luật cho đổi thẳng, Duyệt và lúc GV gửi đề xuất. */
export function kiemLoTrinhMoi(c: { route: string | null; status: string }, route: unknown,
  /** N317 ⑥: Sửa thông tin cho sửa NHÃN lộ trình đã kết thúc; Duyệt / đề xuất GV không truyền. */
  o: { choDong?: boolean } = {}): string {
  if (!c.route) throw badRequest('Lớp thường đi theo chương trình — đổi bằng Chuyển lớp.');
  if (c.status !== 'active' && !o.choDong) throw badRequest('Lộ trình đã kết thúc — không đổi lộ trình.');
  const moi = String(route ?? '').trim();
  if (moi === ROUTE_KHAC) throw badRequest('Lộ trình "Khác" mở ở Bước tiếp › Lộ trình mới.');
  if (!loTrinhChonDuoc().includes(moi)) throw badRequest('Chọn một lộ trình còn dùng.');
  if (moi === c.route) throw badRequest('Lộ trình mới trùng lộ trình hiện tại.');
  return moi;
}

/**
 * LÕI (không kiểm quyền, chạy TRONG `tx` của nơi gọi): đổi `route` + lịch MT theo lộ trình mới. Dùng chung cho Sửa thông tin (`doiLoTrinh`) và
 * `updateCycle` (Duyệt / Huỷ quyết định đề xuất "lộ trình").
 */
export function apDoiLoTrinh(actorUserId: number | null, cycleId: number, route: unknown,
  /** `nhatKy: false` — nơi gọi tự ghi nhật ký cả dòng (`updateCycle`), khỏi hai dòng "Lộ trình" ở Lịch sử sửa. */
  o: { lyDo?: string | null; nhatKy?: boolean } = {}): TomTatDoiLoTrinh {
  const conn = db();
  const c = conn.prepare('SELECT id, student_id, route, route_ten, status FROM learning_cycles WHERE id = ?').get(cycleId) as any;
  if (!c) throw notFound('Không tìm thấy lộ trình');
  const moi = kiemLoTrinhMoi(c, route);
  const cu = tenRoute(c)!;   // N381: chữ hiện (tóm tắt, Hành trình); mã lưu vẫn là `c.route`
  const homNay = demoToday();
  const tuanNay = mondayOf(homNay);
  const now = nowIso();
  const lyDo = `Đổi lộ trình ${cu} → ${moi}`;

  /* Lượt đã có điểm / đã xong giữ lộ trình lúc thi — kỳ vọng, SOS, hỗ trợ học thuật không đổi theo lộ trình mới. N199: lượt đã tới tuần test (chờ điểm,
     `o_cho_tu` trước tuần này) cũng là bài của lộ trình cũ — lõi lịch bên dưới đã không dời nó (`khongVeQua`). */
  conn.prepare(`UPDATE assessment_attempts AS a SET route_at_attempt = ? WHERE a.cycle_id = ? AND a.route_at_attempt IS NULL AND a.status != 'cancelled'
                  AND (a.status = 'done' OR ${CO_DIEM_SQL('a')} OR (a.o_cho_tu > '' AND a.o_cho_tu < ?))`).run(c.route, cycleId, tuanNay);
  const giu = (conn.prepare(`SELECT COUNT(*) n FROM assessment_attempts WHERE cycle_id = ? AND kind = 'mock' AND status != 'cancelled' AND route_at_attempt IS NOT NULL`)
    .get(cycleId) as any).n as number;
  conn.prepare(`UPDATE learning_cycles SET route = ?, route_ten = NULL WHERE id = ?`).run(moi, cycleId);

  const lop = conn.prepare(`SELECT c.lich_mt, c.route FROM enrollments e JOIN classes c ON c.id = e.class_id
                             WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1`).get(c.student_id) as any;
  const soMt = lichMtCua(lop, moi).length;
  /* Đổi qua lại (RF → LT → RF…): lượt chính lần đổi trước huỷ, nay nằm trong số MT mới, chưa có lượt cùng số còn hiệu lực, tuần chưa qua → mở lại để lõi xếp
     tuần. Tuần đã qua thì để huỷ (không dựng lượt quá hạn) — QL Khôi phục / "+ MT" nếu cần. */
  const moLai = (conn.prepare(
    `SELECT a.id FROM assessment_attempts a LEFT JOIN report_periods p ON p.id = a.planned_period_id
      WHERE a.cycle_id = ? AND a.kind = 'mock' AND a.status = 'cancelled' AND a.attempt_no <= ? AND a.cancel_reason LIKE 'Đổi lộ trình %'
        AND (p.week_start IS NULL OR p.week_start >= ?)
        AND NOT EXISTS (SELECT 1 FROM assessment_attempts b WHERE b.cycle_id = a.cycle_id AND b.kind = 'mock' AND b.attempt_no = a.attempt_no AND b.status != 'cancelled')`)
    .all(cycleId, soMt, tuanNay) as any[]).map((r) => r.id as number);
  theoLo(moLai, (lo, ph) => {
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', cancel_reason = NULL, cancelled_at = NULL, updated_at = ? WHERE id IN (${ph})`).run(now, ...lo);
  });
  chenNhieuDong('INSERT INTO attempt_schedule_history (attempt_id, action, reason, actor_user_id, created_at)', moLai.map((id) => [id, 'reopened', lyDo, actorUserId, now]));

  /* Cùng lõi đổi tuần bắt đầu (K2-33): lượt `auto` chưa điểm dời theo lịch mới — trừ tuần đã qua (chủ SP 10/11); số còn thiếu thì tạo. */
  const kq = apLichMacDinh(cycleId, actorUserId, { theoMoc: true, khongVeQua: true });

  /* Thừa: lượt tự xếp số > số MT của lộ trình mới, chưa có dấu gì (điểm, "-"), không kỹ năng nào xếp tay, tuần chưa qua (tuần đã qua có thể đã thi, chưa nhập). */
  const thua = conn.prepare(
    `SELECT a.id, a.attempt_no FROM assessment_attempts a LEFT JOIN report_periods p ON p.id = a.planned_period_id
      WHERE a.cycle_id = ? AND a.kind = 'mock' AND a.status = 'planned' AND a.plan_source = 'auto' AND a.attempt_no > ?
        AND (p.week_start IS NULL OR p.week_start >= ?)
        AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id)
        AND NOT EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = a.id AND k.plan_source != 'auto')
      ORDER BY a.attempt_no`).all(cycleId, soMt, tuanNay) as any[];
  huyLuotChuaDiem(actorUserId as number, thua.map((r) => r.id), lyDo);

  const tom: TomTatDoiLoTrinh = {
    cu, moi, giu,
    doi: kq.moved.map((x) => `MT${x.attemptNo} ${tuanLich(x.weekStart, homNay)}`),
    tao: kq.created.map((x) => `MT${x.attemptNo} ${tuanLich(x.weekStart, homNay)}`),
    huy: thua.map((r) => `MT${r.attempt_no}`),
  };
  chuyenCaseSangLoTrinh(actorUserId, c.student_id, cycleId, cycleId, moi, homNay);   // Case giữ, thêm mốc (K5-60)
  addJourney({
    studentId: c.student_id, cycleId, eventType: 'cycle_start', eventDate: homNay, title: lyDo,
    detail: [cauTomTat(tom), o.lyDo?.trim() || null].filter(Boolean).join(' — ') || null,
    refTable: 'learning_cycles', refId: cycleId, createdBy: actorUserId,
  });
  if (o.nhatKy !== false) writeAudit({ actorUserId, action: 'cycle.update', entityType: 'learning_cycle', entityId: cycleId, before: { route: c.route, route_ten: c.route_ten }, after: { route: moi } });
  return tom;
}

/** "MT2 dời W1 DEC · MT3 tạo W2 JAN · MT3 huỷ · 1 MT đã có điểm giữ" — câu Hành trình + toast. */
export function cauTomTat(t: TomTatDoiLoTrinh): string {
  return [
    t.doi.length ? `${t.doi.join(', ')} dời theo lịch mới` : null,
    t.tao.length ? `thêm ${t.tao.join(', ')}` : null,
    t.huy.length ? `huỷ ${t.huy.join(', ')} chưa thi` : null,
    t.giu ? `${t.giu} MT đã có điểm giữ kỳ vọng cũ` : null,
  ].filter(Boolean).join(' · ');
}

const LOAI_DAO = 'lo_trinh.doi';
const CHI_DOI_LO_TRINH = 'Chỉ Head, Admin, GVCN hoặc TVV của HV đổi được lộ trình.';

/** Sửa thông tin › ô "Lộ trình đang học": kiểm quyền, đổi + chụp `ghi_dao` cùng giao dịch. Trả tóm tắt + id bản ghi Hoàn tác. */
export function doiLoTrinh(p: Principal, cycleId: number, body: { route?: unknown; lyDo?: unknown }): TomTatDoiLoTrinh & { dao: number; cau: string } {
  const conn = db();
  const c = conn.prepare('SELECT id, student_id, status FROM learning_cycles WHERE id = ?').get(cycleId) as any;
  if (!c) throw notFound('Không tìm thấy lộ trình');
  if (!duocDoiLoTrinh(p, { studentId: c.student_id })) throw forbidden(CHI_DOI_LO_TRINH);
  const lyDo = typeof body.lyDo === 'string' ? body.lyDo.slice(0, 2000) : null;
  if (c.status !== 'active') return doiNhanLoTrinhDong(p.userId, c, body.route);
  return tx(() => {
    const g = new GhiDao(conn);
    const ds = dongDaoDoiLoTrinh(cycleId, c.student_id);
    for (const d of ds) if (d.k !== 'them') g.sua(d.bang, d.dk, ...d.args);
    const tom = ds.filter((d) => d.k !== 'sua')
      .reduce<() => TomTatDoiLoTrinh>((f, d) => () => g.theoDoi(d.bang, d.dk, d.args, f), () => { const r = apDoiLoTrinh(p.userId, cycleId, body.route, { lyDo }); xaMoc(); return r; })();
    g.boKhongDoi('assessment_attempts');
    g.boKhongDoi('attempt_skills');
    g.boKhongDoi('case_interventions');
    const dao = luuGhiDao(conn, { loai: LOAI_DAO, bang: 'learning_cycles', id: cycleId, nguoi: p.userId, ghi: g });
    return { ...tom, dao, cau: cauTomTat(tom) };
  });
}

/**
 * N317 ⑥ — lộ trình FT ĐÃ KẾT THÚC ghi nhầm (khai LT2, đúng là LT1): chỉ sửa NHÃN ở lộ trình + bản chụp. Không dời lịch, không tạo / huỷ MT, kỳ vọng và SOS
 * đã tính lúc thi giữ (N182: lộ trình đã đóng không sinh gì mới). Hoàn tác dùng chung `hoanTacDoiLoTrinh` (cùng `LOAI_DAO`).
 */
function doiNhanLoTrinhDong(actorUserId: number, c: { id: number; student_id: number }, route: unknown): TomTatDoiLoTrinh & { dao: number; cau: string } {
  const conn = db();
  return tx(() => {
    const cy = conn.prepare('SELECT route, route_ten, status FROM learning_cycles WHERE id = ?').get(c.id) as any;
    const moi = kiemLoTrinhMoi(cy, route, { choDong: true });
    const cu = tenRoute(cy)!;
    const g = new GhiDao(conn);
    g.sua('learning_cycles', 'id = ?', c.id);
    g.sua('ban_chup_lo_trinh', 'cycle_id = ?', c.id);
    g.theoDoi('journey_events', 'student_id = ?', [c.student_id], () => {
      conn.prepare('UPDATE learning_cycles SET route = ?, route_ten = NULL WHERE id = ?').run(moi, c.id);
      conn.prepare('UPDATE ban_chup_lo_trinh SET route = ? WHERE cycle_id = ?').run(moi, c.id);
      addJourney({
        studentId: c.student_id, cycleId: c.id, eventType: 'cycle_start', eventDate: demoToday(), title: `Sửa lộ trình đã kết thúc: ${cu} → ${moi}`,
        detail: null, refTable: 'learning_cycles', refId: c.id, createdBy: actorUserId,
      });
    });
    writeAudit({ actorUserId, action: 'cycle.update', entityType: 'learning_cycle', entityId: c.id, before: { route: cy.route, route_ten: cy.route_ten }, after: { route: moi } });
    const dao = luuGhiDao(conn, { loai: LOAI_DAO, bang: 'learning_cycles', id: c.id, nguoi: actorUserId, ghi: g });
    return { cu, moi, doi: [], tao: [], huy: [], giu: 0, dao, cau: '' };
  });
}

/** Hoàn tác lần đổi `dao` (toast 10 s; sau đó vẫn đổi lại được bằng chính ô chọn). Quyền như lúc đổi. */
export function hoanTacDoiLoTrinh(p: Principal, cycleId: number, daoId: unknown): { route: string } {
  const conn = db();
  const c = conn.prepare('SELECT id, student_id, route FROM learning_cycles WHERE id = ?').get(cycleId) as any;
  if (!c) throw notFound('Không tìm thấy lộ trình');
  if (!duocDoiLoTrinh(p, { studentId: c.student_id })) throw forbidden(CHI_DOI_LO_TRINH);
  return tx(() => {
    const g = conn.prepare(`SELECT * FROM ghi_dao WHERE id = ? AND loai = ? AND bang = 'learning_cycles' AND doi_tuong_id = ?`)
      .get(Number(daoId), LOAI_DAO, cycleId) as BanGhiDao | undefined;
    if (!g) throw notFound('Không còn bản ghi để hoàn tác.');
    const cu = (JSON.parse(g.du_lieu) as { bang: string; truoc: any[] }[]).find((m) => m.bang === 'learning_cycles')?.truoc[0] as { route?: string; route_ten?: string | null } | undefined;
    if (!cu?.route) throw conflict('Không hoàn tác được — chọn lại lộ trình cũ ở ô.');
    daoLai(conn, g, p.userId);
    ghiSoTheoDao(g);
    writeAudit({ actorUserId: p.userId, action: 'cycle.update', entityType: 'learning_cycle', entityId: cycleId, before: { route: c.route }, after: { route: cu.route, route_ten: cu.route_ten ?? null, _hoan: true } });
    return { route: cu.route };
  });
}
