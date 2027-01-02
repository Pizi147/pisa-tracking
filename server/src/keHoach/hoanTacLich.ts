/**
 * R2 C2 (rà 24/11, luật "không khoá cứng"): HOÀN TÁC LẦN XẾP LỊCH TEST NHIỀU EM — Xếp lịch Test (lô một lớp), Xếp nhiều MT (lô nhiều lớp), Xếp theo học viên
 * (`/dot`, `/xep-moi` từng em khi web xin `hoanTac`). Lần lưu chụp mọi dòng lịch / điểm / sổ của các em đó (`ghi_dao`, như Chuyển lớp "Ngay hôm nay"),
 * Hoàn tác = trả về y như trước lần lưu (lượt vừa tạo mất, tuần cũ về, điểm thi lại về). Có ai đổi tiếp sau đó → 409, không đảo nửa chừng.
 *
 *   quyền   như xếp lịch (`requireSuaLichTest`) ở lớp / em của bản ghi.
 *   N15     Hoàn tác trong `HOAN_TAC_PHUT` phút sau lưu không hỏi khoá cuối tuần (đảo đúng lần vừa lưu); quá hạn → 409, sửa từng ô.
 *   giữ     nhật ký (`audit_logs`) — Lịch sử sửa thấy cả lần lưu lẫn lần Hoàn tác.
 */
import { chayHenNgay, db, ghiGop, tx } from '../db.ts';
import { badRequest, conflict, forbidden, notFound, nowIso } from '../util.ts';
import type { Principal } from '../permissions.ts';
import { GhiDao, HOAN_TAC_PHUT, chayCoChup, daoLai, luuGhiDao, type BanGhiDao, type DongChup } from '../platform/ghiDao.ts';
export { HOAN_TAC_PHUT };
import { duocBoKyNang, requireSuaLichTest } from '../platform/moSuaLichTest.ts';
import { writeAudit } from '../platform/audit.ts';
import { luotChiGhiDiem, refreshOutcome, resultOf } from '../fasttrack/attempts.ts';
import { assessedSkillOf } from '../fasttrack/scoring.ts';
import { demoToday } from '../demoConfig.ts';
import { capNhatTinVang } from './tinVang.ts';
import { lamMoiDiemBanChup } from '../loTrinh/banChup.ts';
import { CO_VIEC_SOS, chupSosKem, daoSosKem } from './hoanTacSos.ts';
import { dongBanCat } from '../fasttrack/ketQuaHuy.ts';
import { MOC_PA } from '../fasttrack/doiLoTrinh.ts';
import { mocPaTheoDao } from '../fasttrack/skillSchedule.ts';
import { LY_DO_VE_TAM, laMtThem } from '../../../shared/domain/index.ts';

const LOAI = 'ke_hoach.lich';

const PLAN_MSG = 'Chỉ Head hoàn tác được lịch Test.';

/** Bảng cha trước bảng con. Một tham số JSON cho cả lô (không vướng trần ~900 tham số của Turso). */
function dongLich(sids: readonly number[], /** Phần SOS chụp riêng (`chupSosKem`) đã có PA. */ coSos = false): DongChup[] {
  const j = JSON.stringify([...new Set(sids)]);
  const em = 'IN (SELECT value FROM json_each(?))';
  const luot = `attempt_id IN (SELECT id FROM assessment_attempts WHERE student_id ${em})`;
  return [
    { bang: 'assessment_attempts', dk: `student_id ${em}`, args: [j], k: 'ca' },
    { bang: 'learning_cycles', dk: `student_id ${em} AND status = 'active'`, args: [j], k: 'sua' },   // N340: đầu vào trỏ MT0 vừa xếp
    { bang: 'attempt_skills', dk: luot, args: [j], k: 'ca' },
    { bang: 'attempt_skill_skips', dk: luot, args: [j], k: 'ca' },
    { bang: 'assessment_scores', dk: luot, args: [j], k: 'ca' },
    { bang: 'skill_move_requests', dk: luot, args: [j], k: 'ca' },
    { bang: 'attempt_schedule_history', dk: luot, args: [j], k: 'them' },
    { bang: 'journey_events', dk: `student_id ${em}`, args: [j], k: 'them' },
    { bang: 'nghia_vu', dk: `hoc_vien ${em}`, args: [j], k: 'ca' },
    { bang: 'notifications', dk: `entity_type = 'assessment_attempt' AND entity_id IN (SELECT id FROM assessment_attempts WHERE student_id ${em})`, args: [j], k: coSos ? 'them' : 'ca' },   // Đợt 63c: dời lần hai trong ngày ghi đè tin lần một; có phần SOS thì `dongSos` đã chụp
    ...(coSos ? [] : [MOC_PA(j)]),   // Đợt 54: dời MT thì mốc, hạn PA đi theo
  ];
}

/**
 * Chạy lần xếp `fn` có chụp để Hoàn tác (không mở giao dịch). `doi` = lớp hoặc em
 * (`/dot`, `/xep-moi`). `daLuu(kq)` false → không lưu bản chụp. Trả kết quả + `dao`.
 */
export function xepCoHoanTac<T extends object>(p: Principal, doi: { bang: 'classes' | 'students'; id: number }, sids: readonly number[], fn: () => T,
  daLuu: (kq: T) => boolean = () => true, coSos = false): T & { dao?: number } {
  const conn = db();
  const { kq, g } = chupLich(conn, dongLich(sids, coSos), fn);
  if (!daLuu(kq) || g.rong) return kq;
  return { ...kq, dao: luuGhiDao(conn, { loai: LOAI, bang: doi.bang, id: doi.id, nguoi: p.userId, ghi: g }) };
}
function chupLich<T>(conn: any, ds: DongChup[], fn: () => T): { kq: T; g: GhiDao } {
  const { kq, g } = chayCoChup(conn, ds, fn);
  /* Khôi phục kỹ năng XOÁ dòng bảng cũ này → đảo chèn lại (PTA 26/12: trước đây 409). Chỉ bảng này của `dongLich` có dòng bị xoá; lần lưu không khôi phục thì không thêm câu nào. */
  if (g.muc.some((m) => m.k === 'sua' && m.bang === 'attempt_skill_skips')) g.xoaThat('attempt_skill_skips');
  /* Đợt 53c: MT đã huỷ (Đợt 44: cả MT thêm đã bỏ) được dùng lại số (`hoiSinhLuot`) thì dòng kỹ năng, ô "-" cũ bị xoá rồi dựng lại; không tính là xoá thì Hoàn tác luôn 409. */
  if (g.muc.some((m) => m.k === 'sua' && m.bang === 'assessment_attempts' && m.truoc.some((d) => d.status === 'cancelled' || laMtThem(d)))) for (const b of ['attempt_skills', 'assessment_scores']) g.xoaThat(b);
  return { kq, g };
}

/**
 * Lô nhiều HV (Xếp hàng loạt), Đợt 53c: chụp lịch của MỘT HV trong chính giao dịch của HV đó, như phần SOS (`chupSosMotEm`). Chụp cả lô một lần thì người khác sửa lịch, điểm của HV
 * trước lúc máy còn lưu HV sau lẫn vào bản chụp, Hoàn tác ghi đè mất. `fn` ném lỗi → HV đó cuộn lại, không vào bản chụp. Xong lô: `luu` gộp thành một bản ghi.
 */
export function chupLichLo(p: Principal, classId: number) {
  const ds: GhiDao[] = [];   // `db()` hỏi trong từng hàm: lô chạy trong `ghiGop` nên kết nối khác lúc tạo
  return {
    /** `coSos`: `fn` tự chụp phần SOS (Thi lại), PA chỉ nằm ở bản đó. Nằm cả hai bản thì lịch trả PA trước, phần SOS tưởng có người sửa PA nên giữ Case đóng. */
    motEm(sid: number, fn: () => void, coSos: boolean): void {
      ds.push(tx(() => { const { g } = chupLich(db(), dongLich([sid], coSos), () => { fn(); chayHenNgay(); }); g.chot(); return g; }));
    },
    luu(): number | undefined {
      const conn = db(), g = GhiDao.gop(conn, ds, dongLich([]).map((d) => d.bang));
      return g.rong ? undefined : luuGhiDao(conn, { loai: LOAI, bang: 'classes', id: classId, nguoi: p.userId, ghi: g, daChot: true });
    },
  };
}

/** `/dot`, `/xep-moi` một em: chỉ chụp khi web xin (`hoanTac: true` — Xếp theo học viên); ô lẻ không tốn thêm câu nào. `attemptId` → em của lượt. */
export const emCoHoanTac = <T>(...a: Parameters<typeof motEmCoHoanTac<T>>): T & { dao?: number } => ghiGop(() => motEmCoHoanTac(...a));   // Đợt 28a: cả lần lưu đi giao dịch gộp
function motEmCoHoanTac<T>(p: Principal, bat: unknown, em: { studentId?: number | null; attemptId?: number | null; chupSos?: boolean }, fn: () => T): T & { dao?: number } {
  type R = T & { dao?: number };
  if (bat !== true) return fn() as R;
  /* N541 ⑤: lượt đang có việc SOS thì dời lịch có thể làm SOS về tạm, rút việc → chụp cả phần SOS. */
  const luot = em.studentId ? null : db().prepare(`SELECT student_id, ${CO_VIEC_SOS} AS sos FROM assessment_attempts a WHERE id = ?`).get(em.attemptId) as { student_id: number; sos: number } | undefined;
  const sid = em.studentId ?? luot?.student_id, chupSos = em.chupSos || !!luot?.sos;
  if (!sid) return fn() as R;
  /* Đợt 28a: lịch và bản ghi Hoàn tác cùng một giao dịch (trước: bản ghi lưu sau COMMIT, mất kết nối ở đó thì lịch đã đổi mà báo lỗi). Phần hẹn trước COMMIT chạy trong vùng chụp. */
  const xep = () => xepCoHoanTac(p, { bang: 'students', id: sid }, [sid], () => { const r = fn(); chayHenNgay(); return r as T & object; }, undefined, chupSos);
  return tx(() => (chupSos ? chupSosKem(p, sid, xep) : xep()));   // Đợt 35d: Xoá kỹ năng có thể làm máy chốt lượt, mở Case SOS
}

/** Đợt 71e (K8-L17): xếp cả lớp loại thường — chụp lịch mọi HV đang học của lớp, một giao dịch; không tạo gì thì không lưu bản chụp.
 *  ponytail: HV chưa có lộ trình thì lộ trình vừa mở ở lại sau Hoàn tác (rỗng, lần xếp sau dùng lại); cần dọn cả nó thì chụp `learning_cycles` kiểu 'ca'. */
export const lopCoHoanTac = <T extends { created: number }>(p: Principal, classId: number, fn: () => T): T & { dao?: number } => ghiGop(() => tx(() => {
  const hv = (db().prepare(`SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active'`).all(classId) as { student_id: number }[]).map((r) => r.student_id);
  return xepCoHoanTac(p, { bang: 'classes', id: classId }, hv, () => { const r = fn(); chayHenNgay(); return r; }, (r) => r.created > 0);
}));

/** PTA rà 25/12: bản ghi trả lại điểm đã xoá thì người Hoàn tác phải xoá được điểm đó (`duocBoKyNang`) — BPXL không đảo được lần xoá của Head / Admin. Người vừa Thi lại tự hoàn tác được. */
function kiemQuyenTraDiem(p: Principal, g: BanGhiDao): void {
  if (g.nguoi === p.userId) return;
  const luot = [...new Set((JSON.parse(g.du_lieu) as { k: string; bang: string; truoc: any[]; sau: any[] }[]).filter((m) => m.k === 'sua' && m.bang === 'assessment_scores')
    .flatMap((m) => m.truoc.filter((t, i) => coDiem(t) && !coDiem(m.sau[i])).map((t) => t.attempt_id as number)))];
  if (!luot.length) return;
  const ds = db().prepare('SELECT DISTINCT class_id, student_id FROM assessment_attempts WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(luot)) as { class_id: number | null; student_id: number }[];
  if (ds.some((a) => !duocBoKyNang(p, { classId: a.class_id, studentId: a.student_id }))) throw forbidden('Lần lưu này xoá kỹ năng đã có điểm: chỉ Head, Admin hoàn tác được.');
}
const coDiem = (d: any) => (d?.band ?? d?.raw_score ?? null) !== null;

/** Lần lưu có Xoá kỹ năng ĐÃ CÓ ĐIỂM (hộp MT, đã đồng ý xoá cả điểm): lượt → các ô mất điểm. Thi lại (điểm xoá mà kỹ năng vẫn trong đợt) không vào đây. */
function oBiXoaDiem(g: BanGhiDao): Map<number, string[]> {
  const sua = (JSON.parse(g.du_lieu) as { k: string; bang: string; truoc: any[]; sau: any[] }[]).filter((m) => m.k === 'sua');
  const doi = (bang: string, khi: (t: any, s: any) => boolean) => sua.filter((m) => m.bang === bang).flatMap((m) => m.truoc.filter((t, i) => khi(t, m.sau[i])));
  const boKn = new Set(doi('attempt_skills', (t, x) => !!t.required && !x.required).map((k) => `${k.attempt_id}:${k.skill}`));
  const ra = new Map<number, string[]>();
  for (const d of doi('assessment_scores', (t, x) => coDiem(t) && !coDiem(x))) if (boKn.has(`${d.attempt_id}:${assessedSkillOf(d.skill)}`)) ra.set(d.attempt_id, [...(ra.get(d.attempt_id) ?? []), d.skill]);
  return ra;
}

/** Các lượt có kỹ năng mà lần lưu đổi (lượt lần lưu tạo ra không tính: đảo xong thì mất). */
const luotDoiLich = (g: BanGhiDao): Set<number> => new Set((JSON.parse(g.du_lieu) as { k: string; bang: string; truoc: any[] }[])
  .filter((m) => m.k !== 'tao' && m.bang === 'attempt_skills').flatMap((m) => m.truoc.map((d) => Number(d.attempt_id))));

/** Lượt chốt mà bước, Case còn "SOS về tạm", hoặc hết chốt mà còn bước đang chờ. */
const viecLechLich = (id: number): boolean => {
  const a = db().prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(id) as any, buoc = 'EXISTS (SELECT 1 FROM sos_coordination_actions WHERE attempt_id = ?1 AND preset = 1 AND status';
  return !!a && !!(db().prepare(`SELECT ${resultOf(a).chot ? `${buoc} = 'removed' AND remove_reason_code = '${LY_DO_VE_TAM}') OR EXISTS (SELECT 1 FROM sos_cases WHERE attempt_id = ?1 AND tam = 1 AND chon_sos IS NULL AND status != 'done')` : `${buoc} = 'pending')`} AS lech`).get(id) as { lech: number }).lech;
};

/** POST /ke-hoach-test/hoan-tac { dao: id | id[] } — đảo các lần lưu (lần sau trước) trong MỘT giao dịch: tất cả hoặc không. */
export const hoanTacXep = (...a: Parameters<typeof hoanTacXepGoc>): ReturnType<typeof hoanTacXepGoc> => ghiGop(() => hoanTacXepGoc(...a));   // Đợt 53: gộp lượt mạng
function hoanTacXepGoc(p: Principal, daoVao: unknown, homNayIso = nowIso()): { ok: true; so: number } {
  const conn = db();
  const ids = [...new Set((Array.isArray(daoVao) ? daoVao : [daoVao]).map(Number))];
  if (!ids.length || ids.length > 500 || ids.some((x) => !Number.isInteger(x) || x <= 0)) throw badRequest('Danh sách hoàn tác không hợp lệ.');
  const ds = conn.prepare(`SELECT * FROM ghi_dao WHERE loai = ? AND id IN (SELECT value FROM json_each(?)) ORDER BY id DESC`).all(LOAI, JSON.stringify(ids)) as BanGhiDao[];
  if (ds.length !== ids.length) throw notFound('Không còn bản ghi để hoàn tác.');
  for (const g of ds) {
    const ctx = g.bang === 'classes' ? { classId: g.doi_tuong_id } : { studentId: g.doi_tuong_id };
    if (g.bang === 'classes' || g.nguoi !== p.userId) requireSuaLichTest(p, ctx, PLAN_MSG);   // kiểm quyền TRƯỚC khi ghi; GVCN dời MT tuần đã qua của một HV tự hoàn tác được lần của mình
    kiemQuyenTraDiem(p, g);
    if (Date.parse(homNayIso) - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000) throw conflict(`Đã quá ${HOAN_TAC_PHUT} phút — không hoàn tác cả lần lưu được, sửa từng ô ở Kế hoạch Test.`);
  }
  return tx(() => {
    conn.pragma('defer_foreign_keys = ON');   // dòng thêm (lượt mới) xoá trước, khoá ngoại kiểm lúc chốt
    for (const g of ds) {
      const oXoa = oBiXoaDiem(g), chiGhi = new Map([...oXoa].map(([id, o]) => [id, luotChiGhiDiem(id, o)]));   // N363: hỏi TRƯỚC khi đảo
      daoLai(conn, g, p.userId);
      const dau = (JSON.parse(g.du_lieu) as { bang: string; truoc: any[] }[]).filter((m) => m.bang === 'assessment_scores').flatMap((m) => m.truoc.filter((d) => d.no_show_settled_at).map((d) => d.__r as number));
      /* Tin vắng đã chụp (chuông của lượt); người khác đã làm nó đổi tiếp thì tính lại theo dấu "-" vừa về. */
      if (dau.length) for (const v of conn.prepare(`SELECT a.class_id AS lop, substr(r.week_start, 1, 10) AS tuan, json_group_array(DISTINCT a.id) AS luot FROM assessment_scores s JOIN assessment_attempts a ON a.id = s.attempt_id
          JOIN report_periods r ON r.id = s.no_show_period_id WHERE s.id IN (SELECT value FROM json_each(?)) AND a.kind IN ('mock', 'mtp') GROUP BY 1, 2`).all(JSON.stringify(dau)) as { lop: number; tuan: string; luot: string }[]) capNhatTinVang(v.lop, v.tuan, demoToday(), JSON.parse(v.luot));
      const traDu = daoSosKem(p, g.id);
      if (!traDu) mocPaTheoDao(g);   // Đợt 54: Case phải giữ vì đã có người làm thì PA không về theo bản chụp
      /* Đợt 35d: điểm vừa về → bản cất của ô hết hiệu lực. Phần SOS đã trả đủ từ bản chụp thì KHÔNG xét lại (xét lại lượt cũ kéo Case đang theo lượt mới về); có phần phải giữ thì xét theo điểm vừa về. */
      if (oXoa.size) lamMoiDiemBanChup(conn, [...oXoa.keys()]);
      for (const [id, o] of oXoa) {
        for (const k of o) dongBanCat(conn, id, k, 'Hoàn tác');
        if (!traDu) refreshOutcome(p, id, false, chiGhi.get(id));
      }
      /* N541 ⑤: phần SOS phải giữ một phần (đã có người làm) nên việc còn lệch với lịch vừa về → xét lại lượt. Không lệch thì thôi: xét lại sinh Case mới cạnh Case người ta đã ghi. */
      if (!traDu) for (const id of luotDoiLich(g)) if (!oXoa.has(id) && viecLechLich(id)) refreshOutcome(p, id);
      writeAudit({ actorUserId: p.userId, action: 'ke_hoach.hoan_tac', entityType: g.bang === 'classes' ? 'class' : 'student', entityId: g.doi_tuong_id,
        after: { dao: g.id, _hoan: true, _nguon: 'Hoàn tác xếp lịch Test' } });
    }
    return { ok: true as const, so: ds.length };
  });
}
