/**
 * N81 (chủ SP 29/11): việc chưa xong quá HẠN > 30 ngày — (1) thôi hiện ở Công việc (một chỗ lọc trong `myWork` + tab Đang theo dõi) · (2) việc chấm → ô điểm
 * "Đã huỷ · quá hạn chấm" (`huy_vang = 3`, lượt quét ngày `huyQuaHan30`) · (3) sổ nghĩa vụ (Phân tích) vẫn đếm "Chưa làm" · (4) ô vẫn mở / sửa được ·
 * (5) nhập điểm muộn → hết huỷ, tính bình thường. Mỗi ca dựng trạng thái trong một giao dịch rồi cuộn lại.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { LUOT_LO_TRINH_CUOI_SQL } from '../students/tamDung.ts';

export async function runPrQuaHan30Tests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const debt: any = await import('../worklist/scoreDebt.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const dem: any = await import('../ops/doiChieuSo.ts');
  const metrics: any = await import('../worklist/metrics.ts');
  const bc: any = await import('../phanTich/baoCao.ts');
  const so: any = await import('../phanTich/soNghiaVu.ts');
  const week: any = await import('../platform/week.ts');
  const oCho: any = await import('../fasttrack/conOCho.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN81 · việc quá hạn > 30 ngày: thôi hiện · ô chấm huỷ · Phân tích vẫn đếm · nhập muộn hết huỷ');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const HN = demoToday();
  const WS = d.mondayOfDate(HN), CU = d.addDaysIso(WS, -42);   // tuần thi 6 tuần trước: mốc trễ (hạn +9) ≈ 33 ngày trước
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  const lop = classId('MB FT 101');
  const QL = P.mbManager, gvL = P.lrTeacher;

  /** Một lượt Mock sạch của lớp: L ở tuần cũ (quá hạn chấm > 30 ngày), kỹ năng khác tuần này, chưa điểm. */
  const dung = (): { aid: number; sid: number } => {
    const { id: aid, student_id: sid } = one(
      `SELECT a.id, a.student_id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL AND ${LUOT_LO_TRINH_CUOI_SQL('a')}
        JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'
       WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0
         AND a.attempt_no = (SELECT MAX(x.attempt_no) FROM assessment_attempts x WHERE x.cycle_id = a.cycle_id AND x.kind = 'mock')
       ORDER BY a.id LIMIT 1`, lop);
    ss.ensureSkillRows(aid);
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'ket_qua_huy']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0,
      absent_from_no_show = 0, deadline_override = NULL, bo_task = NULL WHERE attempt_id = ?`).run(pid(WS), aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND skill = 'listening'`).run(pid(CU), aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL WHERE id = ?`).run(pid(WS), aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = NULL WHERE planned_period_id IN (?, ?) AND attempt_id != ?`).run(pid(WS), pid(CU), aid);
    oCho.capNhatConOCho([aid]);   // cờ còn ô chờ (mọi đường ghi lịch thật đều gọi)
    xoaNho();
    return { aid, sid };
  };
  const ky = (aid: number, s: string) => one('SELECT * FROM attempt_skills WHERE attempt_id = ? AND skill = ?', aid, s);
  const baiL = (aid: number) => so.tinhBai(aid).find((x: any) => x.kieu === 'listening');
  const viec = (p: any, kem = false) => { xoaNho(); const w = mw.myWork(p, { nguoi: 'tat-ca', ...(kem ? { kemQuaHan30: true } : {}) }) as any; xoaNho(); return (w.items ?? []) as any[]; };

  check('QH-0 · luật thuần: quaHan30 — quá hạn 31 ngày bỏ, 30 ngày còn, không hạn không bao giờ; lý do "quá hạn chấm"', () => {
    assert(d.quaHan30(d.addDaysIso(HN, -31), HN) && !d.quaHan30(d.addDaysIso(HN, -30), HN) && !d.quaHan30(null, HN) && !d.quaHan30(HN, HN), 'mốc 30 ngày');
    assert(d.lyDoHuy({ huyQuaHan: true, sit: 'cancelled' }) === 'quá hạn chấm' && d.lyDoHuy({ huyTay: true, sit: 'cancelled' }) === null, 'lý do huỷ');
  });

  check('QH-1 · việc chấm 31+ ngày: hàm đêm huỷ ô "quá hạn chấm" · hết nợ · Phân tích vẫn "Chưa làm" · ô vẫn sửa được', () => thu(() => {
    const { aid } = dung();
    const bai0 = baiL(aid);
    assert(bai0 && !bai0.xongLuc && !bai0.khongTinh && d.quaHan30(bai0.han, HN), `ô L quá hạn > 30 ngày trước quét: ${JSON.stringify(bai0)}`);
    xoaNho();
    const r = dem.doiChieuSo(HN, [], true);   // hàm đêm: chạy lượt huỷ quá hạn chấm
    assert(r.lap !== undefined, 'hàm đêm chạy');
    const ds = viec(gvL);
    const k = ky(aid, 'listening');
    assert(k.sit_status === 'cancelled' && k.huy_vang === 3, `ô L "Đã huỷ · quá hạn chấm": ${JSON.stringify(k)}`);
    assert(ky(aid, 'reading').sit_status === 'scheduled' && ky(aid, 'reading').huy_vang === 0, 'kỹ năng khác không đụng');
    assert(!ds.some((it) => it.group !== 'score' && it.urgency === 'overdue' && d.quaHan30(it.due, HN)), 'Công việc không còn việc quá hạn > 30 ngày (việc chấm: theo ô)');
    xoaNho();
    assert(!debt.scoreDebtCells(QL, HN, null, [lop]).some((c: any) => c.attemptId === aid && c.skill === 'listening'), 'hết nợ điểm (chấm / Lịch Test / badge)');
    const h = one(`SELECT * FROM attempt_schedule_history WHERE attempt_id = ? AND field = 'listening' ORDER BY id DESC LIMIT 1`, aid);
    assert(h.action === 'skill_huy_qua_han' && h.actor_user_id === null, `lịch sử ghi máy huỷ: ${JSON.stringify(h)}`);
    const bai = baiL(aid);
    assert(bai && !bai.xongLuc && bai.khongTinh === null && bai.han === bai0.han, `(3) sổ nghĩa vụ vẫn Chưa làm: ${JSON.stringify(bai)}`);
    const cell = attempts.attemptDetail(gvL, aid).cells.find((c: any) => c.skill === 'listening');
    assert(cell.progress === 'cancelled' && cell.canEdit && !cell.viec, `(4) ô mở / sửa được, không là việc: ${JSON.stringify({ p: cell.progress, e: cell.canEdit, v: cell.viec })}`);
    xoaNho();
    assert(absence.huyQuaHan30(HN) === 0, 'quét lại: không huỷ lần hai');
  }));

  check('QH-2 · nhập điểm muộn → hết huỷ, tính bình thường (sổ: đã xong); quét sau không huỷ lại', () => thu(() => {
    const { aid } = dung();
    xoaNho();
    assert(absence.huyQuaHan30(HN) >= 1 && ky(aid, 'listening').huy_vang === 3, 'đã huỷ quá hạn');
    attempts.saveScore(gvL, aid, 'listening', { rawScore: 30 }, HN);
    const k = ky(aid, 'listening');
    assert(k.sit_status === 'sat' && k.huy_vang === 0, `(5) nhận điểm, hết huỷ: ${JSON.stringify(k)}`);
    xoaNho();
    const bai = baiL(aid);
    assert(bai.xongLuc && bai.khongTinh === null, `sổ: ô đã xong (muộn): ${JSON.stringify(bai)}`);
    assert(absence.huyQuaHan30(HN) === 0 && ky(aid, 'listening').sit_status === 'sat', 'quét sau không huỷ lại');
  }));

  /* Tuyến quá hạn PR-B (spec 5.2): tuyến trong bảng luật quá hạn (`LUAT_QUA_HAN.khongAn30` — Trao đổi với PH…) KHÔNG ẩn sau 30 ngày; loại khác vẫn ẩn. */
  check('QH-3 · Trao đổi với PH (tuyến trong bảng luật quá hạn) quá hạn 31 ngày → VẪN hiện (PR-B); loại ngoài bảng luật quá hạn > 30 ngày thôi hiện; Phân tích (kemQuaHan30) có cả', () => thu(() => {
    const v = one(`SELECT b.id FROM viec_bao_ph b JOIN students s ON s.id = b.student_id AND s.status = 'active' WHERE b.trang_thai = 'mo' AND b.tra_lai_id IS NULL ORDER BY b.id LIMIT 1`);
    assert(v, 'seed có việc Trao đổi với PH mở');
    const khoa = `bao-ph:${v.id}`;
    const dat = (n: number) => conn.prepare('UPDATE viec_bao_ph SET han = ?, han_chon = NULL WHERE id = ?').run(d.addDaysIso(HN, -n), v.id);
    dat(30);
    const ai = Object.values(P).find((p: any) => viec(p).some((it) => it.key === khoa));
    assert(ai, 'có người thấy việc Trao đổi với PH quá hạn 30 ngày');
    dat(31);
    assert(viec(ai).some((it) => it.key === khoa), '31 ngày: vẫn hiện (bảng luật quá hạn)');
    assert(viec(ai, true).some((it) => it.key === khoa), 'Phân tích (kemQuaHan30) vẫn có');
    /* Chung mọi loại việc: danh sách mặc định = danh sách Phân tích trừ đúng việc quá hạn > 30 ngày. */
    const kem = viec(QL, true), mac = new Set(viec(QL).map((it) => it.key));
    const khongAn = new Set(['cause', 'ghi_nhan_xet', 'xem_nx_s', 'xac_nhan_pa', 'ghi_ket_qua_pa', ...Object.keys(d.LUAT_QUA_HAN).filter((k) => d.LUAT_QUA_HAN[k].khongAn30)]);
    const bo = kem.filter((it) => it.group !== 'score' && !khongAn.has(it.group) && it.urgency === 'overdue' && d.quaHan30(it.due, HN));
    assert(!bo.some((it) => mac.has(it.key)) && kem.filter((it) => !bo.includes(it)).every((it) => mac.has(it.key)), `QL: chỉ bỏ việc > 30 ngày (${bo.length} việc)`);
  }));

  check('QH-4 · Tổng quan QL "Cần xử lý": chỉ số việc có hạn bỏ mục quá hạn > 30 ngày (cùng quaHan30); Phân tích (kemQuaHan30) vẫn đếm', () => {
    for (const id of ['pa-can-cap-nhat', 'phoi-hop-qua-han']) {   // N90: 'case-xac-dinh-nguyen-nhan-qua-han' không bỏ (prChamTrung N90-2)
      xoaNho();
      const kem = metrics.metricSet(QL, id, { kemQuaHan30: true }), mac = metrics.metricSet(QL, id, {});
      const bo = kem.ids.filter((x: number) => !mac.ids.includes(x));
      assert(mac.ids.every((x: number) => kem.ids.includes(x)), `${id}: mặc định ⊆ Phân tích`);
      assert(bo.every((x: number) => { const h = kem.chiTiet?.get(x)?.han ?? []; return h.length && h.every((dd: string) => d.quaHan30(dd, HN)); }), `${id}: chỉ bỏ mục > 30 ngày`);
      assert(mac.ids.every((x: number) => { const h = mac.chiTiet?.get(x)?.han ?? []; return !h.length || !h.every((dd: string) => d.quaHan30(dd, HN)); }), `${id}: không còn mục > 30 ngày`);
    }
  });

  check('QH-5 · Báo cáo Phân tích: ô huỷ quá hạn chấm vẫn là "bài quá hạn" của GV (số không đổi trước / sau hàm đêm)', () => thu(() => {
    const { aid } = dung();
    const lay = () => { xoaNho(); const r = bc.baoCao(QL, { ct: 'ft', tu: CU, den: HN }); xoaNho(); return r.test; };
    const id = d.baiId(aid, 'listening');
    const truoc = lay();
    xoaNho();
    absence.huyQuaHan30(HN);
    assert(ky(aid, 'listening').huy_vang === 3, 'đã huỷ quá hạn');
    const sau = lay();
    assert(sau.quaHan === truoc.quaHan && truoc.quaHan > 0, `bài quá hạn không đổi: ${truoc.quaHan} → ${sau.quaHan}`);
    assert(bc.oBaoCao(QL, { ct: 'ft', tu: CU, den: HN, o: 'bai-qua-han' }).rows.some((r: any) => r.id === id), 'ô vẫn trong danh sách bài quá hạn');
  }));


  check('QH-6 · lớp đã kết thúc: không huỷ ô (Cuối khoá tính đủ môn); ô huỷ rồi lớp mới kết thúc → sổ vẫn "Chưa làm", không "khong-con-viec"', () => thu(() => {
    const { aid } = dung();
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(`${HN}T00:00:00.000Z`, lop);
    xoaNho();
    absence.huyQuaHan30(HN);
    assert(ky(aid, 'listening').sit_status === 'scheduled' && ky(aid, 'listening').huy_vang === 0, 'lớp kết thúc: ô giữ nguyên');
    conn.prepare(`UPDATE classes SET status = 'active', finished_at = NULL WHERE id = ?`).run(lop);
    xoaNho();
    absence.huyQuaHan30(HN);
    assert(ky(aid, 'listening').huy_vang === 3, 'lớp đang mở: huỷ');
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(`${HN}T00:00:00.000Z`, lop);
    xoaNho();
    const bai = baiL(aid);
    assert(bai && !bai.xongLuc && bai.khongTinh === null, `sổ vẫn Chưa làm sau khi lớp kết thúc: ${JSON.stringify(bai)}`);
  }));

  check('QH-7 · lượt chỉ còn ô quá hạn: huỷ KHÔNG chốt SOS / đổi Case / sinh PA, việc phối hợp, thông báo', () => thu(() => {
    const { aid } = dung();
    for (const [kn, o] of [['reading', { rawScore: 5 }], ['writing1', { band: 3 }], ['writing2', { band: 3 }], ['speaking', { band: 3 }]] as const) attempts.saveScore(QL, aid, kn, o, HN);
    const dem0 = () => one(`SELECT (SELECT COUNT(*) FROM sos_cases) c, (SELECT group_concat(id || ':' || COALESCE(sos_level, '') || ':' || status) FROM sos_cases) cs,
      (SELECT COUNT(*) FROM case_interventions) pa, (SELECT COUNT(*) FROM sos_coordination_actions) ph, (SELECT COUNT(*) FROM notifications) tb,
      (SELECT status || ':' || COALESCE(kck_at_attempt, '') FROM assessment_attempts WHERE id = ${aid}) luot`);
    const truoc = dem0();
    xoaNho();
    assert(absence.huyQuaHan30(HN) >= 1 && ky(aid, 'listening').huy_vang === 3, 'đã huỷ L');
    const sau = dem0();
    assert(JSON.stringify(truoc) === JSON.stringify(sau), `không đổi Case / PA / việc / thông báo / kết quả lượt: ${JSON.stringify([truoc, sau])}`);
    xoaNho();
    const kq = attempts.resultOf(one('SELECT * FROM assessment_attempts WHERE id = ?', aid));
    assert(kq.chot === false, `lượt chỉ thiếu ô huỷ quá hạn: vẫn tạm (chot = false): ${JSON.stringify(kq.chot)}`);
    attempts.refreshOutcome(QL, aid);   // lần refresh kế tiếp (người khác thao tác) cũng không chốt
    const sau2 = dem0();
    assert(JSON.stringify(truoc) === JSON.stringify(sau2), `refreshOutcome sau đó không đổi: ${JSON.stringify([truoc, sau2])}`);
  }));

  check('QH-8 · Writing chấm dở (W1 có điểm, W2 quá hạn) → huỷ cả Writing, điểm W1 giữ (ponytail)', () => thu(() => {
    const { aid } = dung();
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND skill IN ('listening', 'writing')`).run(pid(CU), aid);
    oCho.capNhatConOCho([aid]);
    attempts.saveScore(QL, aid, 'writing1', { band: 5 }, HN);
    xoaNho();
    absence.huyQuaHan30(HN);
    assert(ky(aid, 'writing').huy_vang === 3, 'Writing huỷ quá hạn');
    assert(one('SELECT band FROM assessment_scores WHERE attempt_id = ? AND skill = ?', aid, 'writing1')?.band === 5, 'điểm W1 giữ');
  }));

  check('QH-9 · Khôi phục ô huỷ quá hạn chưa có điểm → chặn "Nhập điểm để mở lại ô."', () => thu(() => {
    const { aid } = dung();
    xoaNho();
    absence.huyQuaHan30(HN);
    let e: any = null;
    try { absence.huyDiemKn(gvL, aid, 'listening', false); } catch (x) { e = x; }
    assert(e && /Nhập điểm để mở lại ô/.test(String(e.message ?? e)), `chặn: ${e?.message}`);
    assert(ky(aid, 'listening').huy_vang === 3, 'ô vẫn huỷ');
  }));

}
