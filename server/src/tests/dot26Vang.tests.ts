/**
 * PHÉP KIỂM ĐỢT 26 (N410, mockup `thiet-ke/v65/ghi-vang.html`) — ghi vắng bằng dấu "-":
 *  V1 `vangSeRa` nói trước ĐÚNG kết quả ghi thật; máy chủ gắn `vangRa` cho người ghi được, không cho người chỉ xem · `oVang` ô trống ở tuần mới.
 * Mỗi ca dựng trạng thái bằng hàm máy chủ thật trong một giao dịch rồi cuộn lại.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { LUOT_LO_TRINH_CUOI_SQL } from '../students/tamDung.ts';

export async function runDot26VangTests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐợt 26 · ghi vắng bằng dấu "-" (N410)');

  /* W1 NOV 2026 (02–08/11) là tuần thi; TRONG / BU / QUA = thứ Tư của W, W+1, W+2. */
  const WS = '2026-11-02', W1S = '2026-11-09', W2S = '2026-11-16', W3S = '2026-11-23';
  const TRONG = '2026-11-04', BU = '2026-11-11', QUA = '2026-11-18';

  check('D26-1a · vangSeRa: chưa có tuần → null · lớp đã kết thúc → không dự thi · lớp thường dời mãi · Mock lần 2 huỷ; chữ nút nói trước kết quả', () => {
    const v = (o: object) => d.vangSeRa({ thuong: false, lan: 0, tuanThi: WS, homNay: TRONG, ketThuc: false, ...o });
    const ca: Array<[object, unknown]> = [
      [{ tuanThi: null }, null],
      [{}, { kq: 'doi', tuanMoi: W1S }],
      [{ lan: 1 }, { kq: 'huy', tuanMoi: null }],
      [{ homNay: QUA }, { kq: 'khong-du-thi', tuanMoi: null }],
      [{ ketThuc: true }, { kq: 'khong-du-thi', tuanMoi: null }],
      [{ thuong: true, lan: 3 }, { kq: 'doi', tuanMoi: W1S }],
      [{ thuong: true, homNay: QUA }, { kq: 'khong-du-thi', tuanMoi: null }],
      [{ thuong: true, ketThuc: true }, { kq: 'khong-du-thi', tuanMoi: null }],
    ];
    for (const [vao, ra] of ca) assert(JSON.stringify(v(vao)) === JSON.stringify(ra), `${JSON.stringify(vao)} → ${JSON.stringify(v(vao))}`);
    assert(d.chuNutVang(v({}), TRONG) === 'Vắng → W2 NOV' && d.chuNutVang(v({ lan: 1 }), TRONG) === 'Vắng → huỷ bài'
      && d.chuNutVang(v({ homNay: QUA }), QUA) === 'Vắng → huỷ bài' && d.chuNutVang(null, TRONG) === 'Vắng', 'chữ nút');
  });

  check('D26-1b · oVang: tuần mới = ô trống + "vắng W…", tuần có dấu = "-" + "→ W…"; vắng nối W → W+1 → W+2 xem ở W+1 và W+2', () => {
    const o = (x: object) => JSON.stringify(d.oVang({ noShow: true, khongDuThi: false, movedFromStart: WS, weekStart: W1S, tuanXem: W1S, ...x }));
    assert(o({ noShow: false, movedFromStart: null }) === JSON.stringify({ hienDau: false, duoi: null }), `không vắng ${o({ noShow: false })}`);
    assert(o({ khongDuThi: true, movedFromStart: WS, weekStart: WS }) === JSON.stringify({ hienDau: true, duoi: null }), 'không dự thi');
    assert(o({ tuanXem: WS }) === JSON.stringify({ hienDau: true, duoi: { chieu: 'den', tuan: W1S } }), `xem tuần cũ ${o({ tuanXem: WS })}`);
    assert(o({}) === JSON.stringify({ hienDau: false, duoi: { chieu: 'tu', tuan: WS } }), `xem tuần mới ${o({})}`);
    /* Vắng nối: dòng điểm chỉ giữ dấu của lần cuối (W+1 → W+2). */
    const noi = { movedFromStart: W1S, weekStart: W2S };
    assert(o({ ...noi, tuanXem: W1S }) === JSON.stringify({ hienDau: true, duoi: { chieu: 'den', tuan: W2S } }), 'nối, xem W+1');
    assert(o({ ...noi, tuanXem: W2S }) === JSON.stringify({ hienDau: false, duoi: { chieu: 'tu', tuan: W1S } }), 'nối, xem W+2');
  });
  if (!conn) return;

  const attempts: any = await import('../fasttrack/attempts.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const regular: any = await import('../normal/regular.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const week: any = await import('../platform/week.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  const W = pid(WS), W1 = pid(W1S), W2 = pid(W2S), W3 = pid(W3S);
  const QL = P.mbManager;
  const FT = classId('MB FT 101'), FOU = classId('MB FOU 12');
  const ky = (aid: number, s: string) => one(
    `SELECT k.*, rp.week_start FROM attempt_skills k LEFT JOIN report_periods rp ON rp.id = k.planned_period_id WHERE k.attempt_id = ? AND k.skill = ?`, aid, s);

  let dem = 0;
  /** Bài Giữa khoá (hoặc Cuối khoá) của một HV mới ở MB FOU 12, bốn môn ở tuần W. */
  const baiThuong = (kind = 'progress') => {
    const tag = `D26-T${++dem}`;
    const now = new Date().toISOString();
    const branch = one('SELECT branch_id b FROM classes WHERE id = ?', FOU).b;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-${tag}`, `Học viên ${tag}`, `hoc vien ${tag.toLowerCase()}`, branch, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-10-05', ?)`).run(sid, FOU, now);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', '2026-10-05', 'active', ?)`)
      .run(sid, now).lastInsertRowid);
    const aid = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,1,?,?,?, 'planned', ?)`)
      .run(cy, sid, kind, FOU, W, now).lastInsertRowid);
    ss.ensureSkillRows(aid);
    xoaNho();
    return { sid, aid };
  };
  const luotMt = all(
    `SELECT a.id, a.student_id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL AND ${LUOT_LO_TRINH_CUOI_SQL('a')}
      JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'
     WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0
       AND a.attempt_no = (SELECT MAX(x.attempt_no) FROM assessment_attempts x WHERE x.cycle_id = a.cycle_id AND x.kind = 'mock')
     ORDER BY a.id LIMIT 1`, FT)[0] as { id: number; student_id: number };
  /** Lượt MT sạch: bốn kỹ năng ở tuần W, chưa điểm, chưa vắng; lượt khác rời các tuần dựng ca. */
  const luotSach = () => {
    const aid = luotMt.id;
    ss.ensureSkillRows(aid);
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'ket_qua_huy']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0,
      absent_from_no_show = 0, deadline_override = NULL WHERE attempt_id = ?`).run(W, aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL WHERE id = ?`).run(W, aid);
    conn.prepare('UPDATE attempt_skills SET planned_period_id = NULL WHERE planned_period_id IN (?, ?, ?, ?) AND attempt_id != ?').run(W, W1, W2, W3, aid);
    xoaNho();
    return aid;
  };
  const ketThucLop = (cid: number) => { conn.prepare(`UPDATE classes SET status = 'finished' WHERE id = ?`).run(cid); xoaNho(); };

  const oThuong = (p: any, aid: number, s: string, today: string) => {
    xoaNho();
    return regular.regularSheet(p, FOU, undefined, today).rows.find((r: any) => r.attemptId === aid)?.skillSchedule.find((x: any) => x.skill === s);
  };
  const oMock = (p: any, aid: number, s: string, today: string) => {
    xoaNho();
    return attempts.classScoreSheet(p, FT, ky(aid, s).planned_period_id, today).rows.find((r: any) => r.attemptId === aid)?.cells.find((c: any) => c.skill === s);
  };
  const oKh = (p: any, thuong: boolean, sid: number, s: string, today: string) => {
    xoaNho();
    const h = (thuong ? kh.luoiThuong(p, FOU, today) : kh.luoiFT(p, FT, today)).hang.find((x: any) => x.studentId === sid);
    const aid = thuong ? null : luotMt.id;
    return thuong ? h.dot.progress.kn[s] : (Object.values(h.dot) as any[]).find((x) => x.attemptId === aid)?.kn[s];
  };

  check('D26-1c · lớp thường: `vangRa` của ô (Nhập điểm, Kế hoạch Test) = kết quả ghi thật — lần 1, lần 2 vẫn dời, tuần thi đã qua 2 tuần, lớp đã kết thúc', () => thu(() => {
    const thuc = (b: { sid: number; aid: number }, s: string, today: string) => {
      const truoc = { o: oThuong(QL, b.aid, s, today)?.vangRa, k: oKh(QL, true, b.sid, s, today)?.vangRa };
      const r = regular.reportRegularNoShow(QL, b.aid, s, true, today);
      const that = r.khongDuThi ? { kq: 'khong-du-thi', tuanMoi: null } : { kq: r.moved ? 'doi' : '?', tuanMoi: ky(b.aid, s).week_start };
      assert(JSON.stringify(truoc.o) === JSON.stringify(that) && JSON.stringify(truoc.k) === JSON.stringify(that), `${s} ${today}: nói ${JSON.stringify(truoc)} · thật ${JSON.stringify(that)}`);
      return that.kq + (that.tuanMoi ?? '');
    };
    const b = baiThuong();
    assert(thuc(b, 'listening', TRONG) === `doi${W1S}`, 'lần 1');
    assert(thuc(b, 'listening', BU) === `doi${W2S}`, 'lần 2 vẫn dời');
    assert(thuc(b, 'reading', QUA) === 'khong-du-thi', 'tuần thi đã qua 2 tuần');
    const c = baiThuong();
    ketThucLop(FOU);
    const n = oThuong(QL, c.aid, 'listening', TRONG)?.vangRa;
    const r = regular.reportRegularNoShow(QL, c.aid, 'listening', true, TRONG);
    assert(r.khongDuThi === true && n?.kq === 'khong-du-thi', `lớp đã kết thúc: ${JSON.stringify(n)}`);
  }));

  check('D26-1d · Mock: `vangRa` (Nhập điểm, Kế hoạch Test) = kết quả ghi thật — lần 1 dời, lần 2 huỷ và bài thật sự huỷ, MT cũ, lớp đã kết thúc; "Vắng" của Kế hoạch Test (baoVang) cùng luật', () => thu(() => {
    const thuc = (aid: number, s: string, today: string, bao = false) => {
      const truoc = { o: oMock(QL, aid, s, today)?.vangRa, k: oKh(QL, false, luotMt.student_id, s, today)?.vangRa };
      if (bao) absence.baoVang(QL, aid, s, null, today); else attempts.saveScore(QL, aid, s, { noShow: true }, today);
      const k = ky(aid, s);
      const sc = one('SELECT no_show_cu FROM assessment_scores WHERE attempt_id = ? AND skill = ?', aid, s);
      const that = sc.no_show_cu ? { kq: 'khong-du-thi', tuanMoi: null } : k.sit_status === 'cancelled' ? { kq: 'huy', tuanMoi: null } : { kq: 'doi', tuanMoi: k.week_start };
      assert(JSON.stringify(truoc.o) === JSON.stringify(that) && JSON.stringify(truoc.k) === JSON.stringify(that), `${s} ${today}: nói ${JSON.stringify(truoc)} · thật ${JSON.stringify(that)}`);
      return that.kq + (that.tuanMoi ?? '');
    };
    const a = luotSach();
    assert(thuc(a, 'listening', TRONG) === `doi${W1S}`, 'lần 1');
    assert(d.chuNutVang(oMock(QL, a, 'listening', BU).vangRa, BU) === 'Vắng → huỷ bài', 'nút lần 2');
    assert(thuc(a, 'listening', BU) === 'huy' && ky(a, 'listening').huy_vang === 1, 'lần 2 huỷ thật');
    assert(thuc(a, 'reading', TRONG, true) === `doi${W1S}` && thuc(a, 'reading', BU, true) === 'huy', 'nút Vắng ở Kế hoạch Test');
    assert(thuc(a, 'speaking', QUA) === 'khong-du-thi', 'MT cũ');
    const b = luotSach();
    ketThucLop(FT);
    const n = oMock(QL, b, 'listening', TRONG)?.vangRa;
    attempts.saveScore(QL, b, 'listening', { noShow: true }, TRONG);
    assert(n?.kq === 'khong-du-thi' && one(`SELECT no_show_cu c FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, b).c === 1, `lớp đã kết thúc: ${JSON.stringify(n)}`);
  }));

  check('D26-1e · người chỉ xem, ô đã có điểm, ô đã huỷ / đã ghi vắng ở chính tuần này: không có `vangRa` (không gửi khoá rỗng)', () => thu(() => {
    const a = luotSach();   // dọn lịch các tuần dựng ca trước, rồi mới dựng bài lớp thường
    const b = baiThuong();
    let xem = 0, nhap = 0;
    for (const p of [QL, P.normalSubjectTeacher, P.normalCoreTeacher]) {
      for (const s of ['listening', 'reading', 'writing', 'speaking']) {
        const o = oThuong(p, b.aid, s, TRONG);
        assert('vangRa' in o === o.canEdit, `lớp thường ${s}: canEdit ${o.canEdit} · vangRa ${JSON.stringify(o.vangRa)}`);
        if (o.canEdit) nhap++; else xem++;
      }
    }
    for (const p of [QL, P.lrTeacher, P.sTeacher]) {
      xoaNho();
      for (const c of attempts.classScoreSheet(p, FT, W, TRONG).rows.find((r: any) => r.attemptId === a).cells) {
        assert('vangRa' in c === c.canEdit, `Mock ${c.skill}: canEdit ${c.canEdit} · vangRa ${JSON.stringify(c.vangRa)}`);
        if (c.canEdit) nhap++; else xem++;
      }
    }
    assert(xem > 0 && nhap > 0, `phép kiểm không nhạy: chỉ xem ${xem}, nhập được ${nhap}`);
    /* Kế hoạch Test: GV bộ môn xem được lưới, không ghi vắng được ở đó. */
    assert(!('vangRa' in oKh(P.subjectTeacher, false, luotMt.student_id, 'listening', TRONG)), 'GV bộ môn ở Kế hoạch Test');
    regular.saveRegularScore(QL, b.aid, 'listening', { score: 30, total: 40 }, TRONG);
    assert(!('vangRa' in oThuong(QL, b.aid, 'listening', TRONG)) && !('vangRa' in oKh(QL, true, b.sid, 'listening', TRONG)), 'đã có điểm');
    regular.reportRegularNoShow(QL, b.aid, 'reading', true, QUA);
    assert(!('vangRa' in oThuong(QL, b.aid, 'reading', QUA)), 'đã ghi không dự thi ở chính tuần này');
    regular.reportRegularNoShow(QL, b.aid, 'writing', true, TRONG);
    assert(!('vangRa' in oThuong(QL, b.aid, 'writing', TRONG)), 'dời sang tuần chưa tới: gõ "-" là vô hại, không hứa dời tiếp');
    assert(oThuong(QL, b.aid, 'writing', BU).vangRa?.tuanMoi === W2S, 'tới tuần mới thì vắng tiếp được');
    absence.huyDiemKn(QL, a, 'listening', true, null, TRONG);
    assert(!('vangRa' in oMock(QL, a, 'listening', TRONG)) && !('vangRa' in oKh(QL, false, luotMt.student_id, 'listening', TRONG)), 'đã huỷ');
  }));
}
