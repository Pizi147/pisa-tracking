/**
 * PHÉP KIỂM PR-41 · N254 (chủ SP 16/12): Học tiếp có đủ lựa chọn như Lộ trình mới.
 *  · Bắt đầu = Thứ Hai tuần sau → chưa đổi gì (KQ, Target, Số MT, lịch sử thi); tới tuần đó `batDauHenDenHan` áp Học tiếp đúng tuần, lộ trình không đổi, MT cũ còn.
 *  · Huỷ hẹn = không đổi gì; Hoàn tác sau khi áp = Target / Số MT / KQ về như trước.
 *  · Số lượng MT (N239) của Học tiếp: lưu, Hoàn tác trả, sai → 400.
 *  · Hẹn tới hạn mà không áp được → lựa chọn gỡ, không thử lại mãi.
 * Mỗi ca cuộn lại (`thu`).
 */
import { emailThu } from '../seed/emailThu.ts';
import fs from 'node:fs';
import { giuHocTiep } from '../../../shared/domain/ketQuaThi.ts';

export async function runPrN254Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; classId: (c: string) => number; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const thiThat: any = await import('../loTrinh/thiThat.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const permissions: any = await import('../permissions.ts');
  const { updateCycle } = await import('../fasttrack/cycles.ts');
  const classes: any = await import('../classes/classes.ts');
  const profile: any = await import('../students/profile.ts');
  const dcfg: any = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nPR-41 · N254 Học tiếp: Bắt đầu hẹn tuần, Số lượng MT, dòng Thi thật ở hồ sơ lớp');

  const QL = P.mbManager;
  const LOP = classId('MB FT 101');
  const tuanNay = week.mondayOf(TODAY);
  const hen = week.mondayOf(t.addDays(TODAY, 7));
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const loi = (fn: () => unknown): { status: number; msg: string } => {
    try { fn(); return { status: 0, msg: '' }; } catch (e: any) { return { status: e?.status ?? -1, msg: String(e?.message ?? e) }; }
  };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  let dem = 0;
  /** Em mới ở MB FT 101, Target 7, đã có KQ thi thật (chờ Bước tiếp). */
  const emCoKq = () => {
    const r = intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: `N254 HV ${++dem}`, target: 6.5, startWeek: tuanNay, email: emailThu(), dob: '2010-01-01' }] });
    assert(r.added === 1, `thêm HV: ${JSON.stringify(r.failed)}`);
    const sid = r.studentIds[0] as number;
    const cy = get('SELECT id FROM learning_cycles WHERE student_id = ?', sid).id as number;
    conn.prepare('UPDATE learning_cycles SET target_score = 7, khong_cam_ket = 0 WHERE id = ?').run(cy);
    thiThat.datKetQuaThiThat(QL, cy, { ngayThi: TODAY, l: 6, r: 6, w: 6, s: 6 });
    xoaNho();
    return { sid, cy };
  };
  const lt = (cy: number) => get(`SELECT target_score, so_mt, thi_that_l, buoc_tiep, buoc_tiep_hen, exam_month, status,
    (SELECT COUNT(*) FROM thi_that_lich_su WHERE cycle_id = ?) AS ls, (SELECT COUNT(*) FROM learning_cycles x WHERE x.student_id = c.student_id) AS soLt,
    (SELECT COUNT(*) FROM assessment_attempts a WHERE a.cycle_id = ? AND a.status != 'cancelled') AS soMtCo FROM learning_cycles c WHERE id = ?`, cy, cy, cy);
  const toiHen = () => {
    const cu = dcfg.getConfig('demo_date');
    try { dcfg.setConfig('demo_date', hen); xoaNho(); return bt.batDauHenDenHan(hen) as number; } finally { dcfg.setConfig('demo_date', cu); xoaNho(); }
  };

  check('N254-1 · Học tiếp HẸN tuần sau: chưa đổi gì; tới Thứ Hai đó áp Target / Số MT / Thi tiếp, KQ vào lịch sử, cùng lộ trình, MT cũ còn; quét lần hai không làm gì', () => thu(() => {
    const { cy } = emCoKq();
    const truoc = lt(cy);
    const thang = hen.slice(0, 7);
    const mtCua = () => conn.prepare(`SELECT a.id, a.attempt_no AS so, a.target_at_attempt AS kv, p.week_start AS tuan FROM assessment_attempts a LEFT JOIN report_periods p ON p.id = a.planned_period_id
      WHERE a.cycle_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' ORDER BY a.attempt_no`).all(cy) as any[];
    const mtTruoc = mtCua();
    assert(mtTruoc.length < 5, `seed: lộ trình có ít hơn 5 MT (${mtTruoc.length})`);
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep', batDau: hen, mucTieu: '7.5', soMt: 5, thiTiep: thang });
    xoaNho();
    let x = lt(cy);
    assert(x.buoc_tiep === 'hoc_tiep' && x.buoc_tiep_hen === hen && x.target_score === 7 && x.so_mt === truoc.so_mt && x.thi_that_l === 6 && x.ls === 0,
      `hẹn — chưa đổi gì: ${JSON.stringify(x)}`);
    const s = bt.trangThaiBuocTiep(QL, cy);
    assert(s.hen === hen && s.chiTiet?.tuan === hen && s.chiTiet.vao?.soMt === 5, `trạng thái hẹn: ${JSON.stringify({ hen: s.hen, ct: s.chiTiet })}`);
    assert(toiHen() === 1, 'tới tuần hẹn: áp 1 lộ trình');
    x = lt(cy);
    assert(x.buoc_tiep === 'hoc_tiep' && x.buoc_tiep_hen === null && x.target_score === 7.5 && x.so_mt === 5 && x.thi_that_l === null && x.ls === 1 && x.exam_month === thang,
      `sau khi áp: ${JSON.stringify(x)}`);
    assert(x.soLt === truoc.soLt && x.status === 'active' && x.soMtCo >= truoc.soMtCo, `cùng lộ trình, MT cũ còn: ${JSON.stringify({ truoc, x })}`);
    /* PTA soi ảnh 16/12: Số lượng MT 5 = TỔNG 5 MT (N239), MT mới từ tuần hẹn. N262: MT chưa có điểm (cũ + mới) kỳ vọng theo Target mới 7.5. */
    const mtSau = mtCua();
    const moi = mtSau.filter((a) => !mtTruoc.some((b) => b.id === a.id));
    assert(mtSau.length === 5 && mtSau.map((a) => a.so).join() === '1,2,3,4,5', `đúng 5 MT: ${JSON.stringify(mtSau)}`);
    assert(mtSau.every((a) => a.kv === 7.5), `N262 · MT chưa có điểm kỳ vọng 7.5: ${JSON.stringify(mtSau)}`);
    assert(moi.length === 5 - mtTruoc.length && moi.every((a) => a.kv === 7.5 && a.tuan >= hen), `MT mới kỳ vọng 7.5, từ tuần hẹn ${hen}: ${JSON.stringify(moi)}`);
    assert(bt.trangThaiBuocTiep(QL, cy).chiTiet?.tuan === hen, 'ô Bắt đầu đã lưu ghi tuần đã áp');
    assert(toiHen() === 0 && lt(cy).ls === 1, 'quét lần hai không làm lại');
  }));

  check('N254-2 · Huỷ hẹn Học tiếp: về chờ chọn, không đổi gì · Hoàn tác sau khi áp: Target / Số MT / KQ về như trước', () => thu(() => {
    const a = emCoKq();
    bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep', batDau: hen, mucTieu: '7.5', soMt: 5 });
    xoaNho();
    const vao = bt.trangThaiBuocTiep(QL, a.cy).chiTiet.vao;
    bt.boChonBuocTiep(QL, a.cy);
    xoaNho();
    let x = lt(a.cy);
    assert(x.buoc_tiep === null && x.buoc_tiep_hen === null && x.target_score === 7 && x.so_mt === null && x.thi_that_l === 6 && x.ls === 0, `Huỷ hẹn: ${JSON.stringify(x)}`);
    /* Hoàn tác Huỷ hẹn (panel gửi lại `vao` đã lưu) → đúng hẹn cũ, vẫn chưa đổi gì. */
    bt.chonBuocTiep(QL, a.cy, vao);
    xoaNho();
    x = lt(a.cy);
    assert(x.buoc_tiep === 'hoc_tiep' && x.buoc_tiep_hen === hen && x.target_score === 7 && x.thi_that_l === 6 && bt.trangThaiBuocTiep(QL, a.cy).chiTiet.vao?.soMt === 5,
      `Hoàn tác Huỷ hẹn: ${JSON.stringify(x)}`);
    bt.boChonBuocTiep(QL, a.cy);
    xoaNho();
    assert(toiHen() === 0, 'đã huỷ hẹn → tới tuần không áp gì');
    bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep', batDau: hen, mucTieu: '7.5', soMt: 5 });
    xoaNho();
    toiHen();
    bt.boChonBuocTiep(QL, a.cy);
    xoaNho();
    x = lt(a.cy);
    assert(x.buoc_tiep === null && x.target_score === 7 && x.so_mt === null && x.thi_that_l === 6 && x.ls === 0, `Hoàn tác sau khi áp: ${JSON.stringify(x)}`);
  }));

  check('N254-6 · Hẹn rồi sửa ô (N251): Hoàn tác ô (?sua=1) chỉ lùi lần sửa; Huỷ hẹn bỏ cả hẹn — về lựa chọn TRƯỚC hẹn (chờ chọn / Kết thúc)', () => thu(() => {
    const { cy } = emCoKq();
    const henTiep = (them: object) => { bt.chonBuocTiep(QL, cy, { ...bt.trangThaiBuocTiep(QL, cy).chiTiet.vao, ...them, sua: true }); xoaNho(); };
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep', batDau: hen, soMt: 5 });
    xoaNho();
    henTiep({ mucTieu: '7.5' });
    henTiep({ mucTieu: '8' });
    bt.boChonBuocTiep(QL, cy, true);
    xoaNho();
    let s = bt.trangThaiBuocTiep(QL, cy);
    assert(s.hen === hen && s.chiTiet.vao.mucTieu === '7.5', `Hoàn tác ô: ${JSON.stringify(s.chiTiet.vao)}`);
    bt.boChonBuocTiep(QL, cy);
    xoaNho();
    let x = lt(cy);
    assert(x.buoc_tiep === null && x.buoc_tiep_hen === null && x.target_score === 7 && x.thi_that_l === 6, `Huỷ hẹn sau sửa → chờ chọn: ${JSON.stringify(x)}`);
    bt.chonBuocTiep(QL, cy, { chon: 'ket_thuc', lyDo: 'N254' });
    xoaNho();
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep', batDau: hen });
    xoaNho();
    henTiep({ soMt: 6 });
    bt.boChonBuocTiep(QL, cy);
    xoaNho();
    x = lt(cy);
    assert(x.buoc_tiep === 'ket_thuc' && x.buoc_tiep_hen === null, `Huỷ hẹn sau sửa → về Kết thúc: ${JSON.stringify(x)}`);
  }));

  check('N254-3 · Học tiếp Ngay bây giờ + Số lượng MT: lưu 4, Hoàn tác về trống; 25 → 400, không ghi', () => thu(() => {
    const { cy } = emCoKq();
    const r = loi(() => bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep', soMt: 25 }));
    assert(r.status === 400 && lt(cy).buoc_tiep === null, `Số MT sai: ${JSON.stringify(r)}`);
    xoaNho();
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep', soMt: 4 });
    xoaNho();
    assert(lt(cy).so_mt === 4 && bt.trangThaiBuocTiep(QL, cy).soMt === 4, 'Số MT Học tiếp lưu');
    assert(bt.trangThaiBuocTiep(QL, cy).chiTiet?.tuan === tuanNay, 'Ngay bây giờ: ô Bắt đầu đã lưu ghi tuần này');
    bt.boChonBuocTiep(QL, cy);
    xoaNho();
    assert(lt(cy).so_mt === null, 'Hoàn tác Số MT');
  }));

  check('N254-4 · Hẹn tới hạn mà không áp được (lộ trình đã đóng giữa chừng) → lựa chọn gỡ một lần, KQ giữ, không thử lại', () => thu(() => {
    const { cy } = emCoKq();
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep', batDau: hen });
    xoaNho();
    conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE id = ?`).run(cy);
    assert(toiHen() === 0, 'không áp được → không đếm');
    const x = lt(cy);
    assert(x.buoc_tiep === null && x.buoc_tiep_hen === null && x.thi_that_l === 6 && x.ls === 0, `gỡ lựa chọn: ${JSON.stringify(x)}`);
  }));

  check('N254-5 · hồ sơ lớp: em Học tiếp có dòng "Thi thật" (KQ thi gần nhất, Target lúc thi); em chưa Học tiếp không có; Hoàn tác → mất dòng · hồ sơ HV giữ hàng Thi thật ở bảng MT', () => thu(() => {
    const lop = (sid: number) => (classes.classRoster(QL, LOP) as any[]).find((r) => r.id === sid);
    const a = emCoKq();
    assert(lop(a.sid) && !('thiThat' in lop(a.sid)), 'chờ bước tiếp: chưa có dòng');
    bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep', mucTieu: '7.5' });
    xoaNho();
    /* Hồ sơ HV (PTA 16/12): KQ đã vào lịch sử vẫn là một hàng "Thi thật" của bảng Mock Test. */
    const tr = profile.studentProfile(QL, a.sid, a.cy).cycle?.thiThatTruoc;
    assert(tr?.length === 1 && tr[0].l === 6 && tr[0].ngay === TODAY && tr[0].target === 7, `hồ sơ HV giữ dòng Thi thật: ${JSON.stringify(tr)}`);
    const tt = lop(a.sid).thiThat;
    assert(tt && tt.l === 6 && tt.w === 6 && tt.ngay === TODAY && tt.target === 7 && !tt.khongThi && tt.sau === 0, `dòng Thi thật: ${JSON.stringify(tt)}`);
    /* Thi lại trong cùng lộ trình → KQ trên lộ trình là gần nhất. */
    thiThat.datKetQuaThiThat(QL, a.cy, { ngayThi: TODAY, l: 7, r: 7, w: 7, s: 7 });
    xoaNho();
    assert(lop(a.sid).thiThat?.l === 7, `thi lại: ${JSON.stringify(lop(a.sid).thiThat)}`);
  }));
  check('N254-5b · Hoàn tác Học tiếp → hồ sơ lớp mất dòng "Thi thật"', () => thu(() => {
    const a = emCoKq();
    bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep' });
    xoaNho();
    bt.boChonBuocTiep(QL, a.cy);
    xoaNho();
    const r = (classes.classRoster(QL, LOP) as any[]).find((x) => x.id === a.sid);
    assert(r && !('thiThat' in r), `sau Hoàn tác: ${JSON.stringify(r?.thiThat)}`);
  }));
  const sosCha: any = await import('../yThuc/sosCha.ts');
  check('N254-8 · Học tiếp hiện lại việc Phối hợp SOS: hạn dòng phối hợp / việc chính GVCN / việc TVV báo PH tính lại từ ngày Học tiếp (không quá hạn) · Hoàn tác trả hạn cũ', () => thu(() => {
    const { sid, cy } = emCoKq();
    const luot = get(`SELECT id FROM assessment_attempts WHERE cycle_id = ? ORDER BY attempt_no LIMIT 1`, cy).id as number;
    const cu = `${t.addDays(TODAY, -20)}T03:00:00Z`;
    const x = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, created_at) VALUES (?, ?, 'talk_student', ?)`).run(luot, sid, cu).lastInsertRowid);
    const v = Number(conn.prepare(`INSERT INTO viec_bao_ph (student_id, nhan, han, tao_luc, phoi_hop_id) VALUES (?, 'Meeting', ?, ?, ?)`).run(sid, t.addDays(TODAY, -16), cu, x).lastInsertRowid);
    const hanCha = () => { xoaNho(); return sosCha.chaCuaLuot([luot]).get(luot)?.han as string; };   // N479: chưa sửa tay thì không ghi, tự theo bước muộn nhất
    const chaCu = hanCha();
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep' });
    xoaNho();
    const han = () => ({ sca: get('SELECT han_chon AS h FROM sos_coordination_actions WHERE id = ?', x).h, cha: hanCha(),
      ph: get('SELECT han_chon AS h FROM viec_bao_ph WHERE id = ?', v).h });
    const sau = han();
    assert(sau.sca >= TODAY && sau.cha >= TODAY && sau.ph >= TODAY, `hạn mới từ ngày Học tiếp: ${JSON.stringify(sau)}`);
    bt.boChonBuocTiep(QL, cy);
    xoaNho();
    const lai = han();
    assert(lai.sca === null && chaCu < TODAY && lai.cha === chaCu && lai.ph === null, `Hoàn tác trả hạn cũ: ${JSON.stringify(lai)}`);
    assert(!get(`SELECT 1 AS c FROM viec_han_lan WHERE loai LIKE 'hoc_tiep:%' AND viec_id IN (?, ?, ?)`, x, luot, v), 'Hoàn tác bỏ nhật ký');
  }));
  check('N254-9 · Học tiếp đổi Target + tăng Số MT: MT chưa có điểm theo Target mới (N262) · MT mới số nối tiếp, từ tuần bắt đầu Học tiếp, sau mọi MT cũ', () => thu(() => {
    const { cy } = emCoKq();
    const mt = () => conn.prepare(`SELECT a.id, a.attempt_no, a.target_at_attempt AS kv, p.week_start AS tuan FROM assessment_attempts a LEFT JOIN report_periods p ON p.id = a.planned_period_id
      WHERE a.cycle_id = ? AND a.status != 'cancelled' ORDER BY a.attempt_no`).all(cy) as any[];
    /* Lần học trước: MT cũ ở các tuần đã qua (lịch mặc định cách tuần bắt đầu lộ trình — MT mới theo lịch đó sẽ rơi vào tuần đã qua). */
    const n0 = mt().length;
    for (const a of mt()) conn.prepare('UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?').run(week.ensurePeriod(t.addDays(tuanNay, -7 * (n0 - a.attempt_no + 2))).id, a.id);
    conn.prepare('UPDATE learning_cycles SET start_period_id = ? WHERE id = ?').run(week.ensurePeriod(t.addDays(tuanNay, -7 * (n0 + 10))).id, cy);
    const truoc = mt();
    assert(truoc.length > 0, 'có MT sẵn');
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep', mucTieu: '8', soMt: truoc.length + 1 });
    xoaNho();
    const sau = mt();
    assert(sau.every((x) => x.kv === 8), `N262 · MT chưa có điểm kỳ vọng 8: ${JSON.stringify(sau)}`);
    const moi = sau.filter((x) => !truoc.some((a) => a.id === x.id));
    const tuanCu = truoc.reduce((m, a) => (a.tuan > m ? a.tuan : m), '');
    assert(moi.length === 1 && moi[0].attempt_no === truoc.length + 1 && moi[0].kv === 8, `MT mới: ${JSON.stringify(moi)}`);
    assert(moi[0].tuan === tuanNay && moi[0].tuan > tuanCu, `MT mới ở tuần bắt đầu Học tiếp ${tuanNay}, sau MT cũ (${tuanCu}): ${moi[0].tuan}`);
  }));
  check('N254-7 · sửa ô Học tiếp đã áp (hẹn): tuần Bắt đầu giữ, Hoàn tác ô giữ tuần · sửa ô khi người khác vừa đổi lựa chọn → 409, không lật lại', () => thu(() => {
    const { cy } = emCoKq();
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep', batDau: hen });
    xoaNho();
    assert(toiHen() === 1, 'áp hẹn');
    const vao = bt.trangThaiBuocTiep(QL, cy).chiTiet?.vao;
    assert(vao && vao.batDau === undefined, `đã áp: vao không còn tuần hẹn: ${JSON.stringify(vao)}`);
    bt.chonBuocTiep(QL, cy, { ...vao, mucTieu: '8', sua: true });
    xoaNho();
    assert(lt(cy).target_score === 8 && bt.trangThaiBuocTiep(QL, cy).chiTiet?.tuan === hen, `sửa Target: tuần giữ ${JSON.stringify(bt.trangThaiBuocTiep(QL, cy).chiTiet)}`);
    bt.boChonBuocTiep(QL, cy, true);
    xoaNho();
    assert(lt(cy).target_score === 7 && lt(cy).buoc_tiep === 'hoc_tiep' && bt.trangThaiBuocTiep(QL, cy).chiTiet?.tuan === hen, 'Hoàn tác ô: về Target cũ, tuần giữ');
    bt.chonBuocTiep(QL, cy, { chon: 'ket_thuc' });
    xoaNho();
    const r = loi(() => bt.chonBuocTiep(QL, cy, { ...vao, mucTieu: '8', sua: true }));
    assert(r.status === 409 && lt(cy).buoc_tiep === 'ket_thuc', `panel cũ sửa ô sau khi người khác chọn Kết thúc: ${JSON.stringify(r)}`);
  }));
  check('N254-11 · nút Đổi: lưu lại Học tiếp mà không gõ gì → Target / kỹ năng / Số MT giữ số đang hiện (giữ lớp, đổi lớp, sửa tại chỗ); gõ ô nào chỉ ô đó đổi', () => {
    const lop2 = get(`SELECT id FROM classes WHERE branch_id = (SELECT branch_id FROM classes WHERE id = ?) AND is_fast_track = 1 AND id != ? AND status = 'active' ORDER BY id LIMIT 1`, LOP, LOP).id as number;
    const loiCa: string[] = [];
    for (const doiLop of [false, true]) for (const sua of doiLop ? [false] : [false, true]) thu(() => {
      const { cy } = emCoKq();
      bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep', mucTieu: '7.5', monDangKy: ['listening', 'reading'], soMt: 5, ...(doiLop ? { lopMoiId: lop2 } : {}) });
      xoaNho();
      const nay = () => { const b = bt.trangThaiBuocTiep(QL, cy); return { b, chu: JSON.stringify([b.target, b.monDangKy, b.soMt, b.lopNay.id]) }; };
      const truoc = nay();
      if (truoc.b.chiTiet.suaDuoc === doiLop) loiCa.push(`suaDuoc sai khi doiLop=${doiLop}`);
      const lai = (o: object) => { bt.chonBuocTiep(QL, cy, { ...giuHocTiep(nay().b), chon: 'hoc_tiep', ...(sua ? { sua: true } : {}), ...o }); xoaNho(); };
      lai({ ghiChu: 'Đổi, không gõ ô nào' });
      if (nay().chu !== truoc.chu) loiCa.push(`doiLop=${doiLop} sua=${sua}: ${truoc.chu} → ${nay().chu}`);
      lai({ mucTieu: '8' });
      if (nay().chu !== truoc.chu.replace(truoc.b.target, '8.0')) loiCa.push(`gõ Target, doiLop=${doiLop} sua=${sua}: ${nay().chu}`);
    });
    assert(!Object.keys(giuHocTiep({ chon: 'hoc_tiep', target: '7', soMt: 4, chiTiet: { vao: {} } })).length && !Object.keys(giuHocTiep({ chon: 'hoc_tiep', hen, target: '7', chiTiet: { vao: { mucTieu: '8' } } })).length
      && !Object.keys(giuHocTiep({ chon: 'tam_dung', target: '7', chiTiet: { vao: { mucTieu: '8' } } })).length, 'lần trước không đặt ô, còn hẹn, hoặc lựa chọn khác: không gửi thêm');
    assert(!loiCa.length, loiCa.join(' · '));
  });
  check('N254-12 · Đổi mà không gõ rồi Hoàn tác tới hết: Target / kỹ năng / Số MT về số trước Học tiếp, lớp như Hoàn tác khi không qua Đổi (giữ lớp, đổi lớp, sửa tại chỗ)', () => {
    const lop2 = get(`SELECT id FROM classes WHERE branch_id = (SELECT branch_id FROM classes WHERE id = ?) AND is_fast_track = 1 AND id != ? AND status = 'active' ORDER BY id LIMIT 1`, LOP, LOP).id as number;
    const loiCa: string[] = [];
    for (const doiLop of [false, true]) for (const sua of doiLop ? [false] : [false, true]) thu(() => {
      const { cy } = emCoKq();
      const nay = () => { xoaNho(); const b = bt.trangThaiBuocTiep(QL, cy); return { b, chu: JSON.stringify([b.target, b.monDangKy, b.soMt, b.lopNay?.id]) }; };
      const goc = nay().chu;
      bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep', mucTieu: '7.5', monDangKy: ['listening', 'reading'], soMt: 5, ...(doiLop ? { lopMoiId: lop2 } : {}) });
      const lan1 = nay().chu;
      conn.exec('SAVEPOINT kd'); bt.boChonBuocTiep(QL, cy); const khongDoi = nay().chu; conn.exec('ROLLBACK TO kd');
      bt.chonBuocTiep(QL, cy, { ...giuHocTiep(nay().b), chon: 'hoc_tiep', ghiChu: 'Đổi', ...(sua ? { sua: true } : {}) });
      bt.boChonBuocTiep(QL, cy, true);
      if (nay().chu !== lan1) loiCa.push(`Hoàn tác lần Đổi, doiLop=${doiLop} sua=${sua}: ${lan1} → ${nay().chu}`);
      for (let i = 0; i < 3 && nay().b.chon; i++) bt.boChonBuocTiep(QL, cy);
      const so3 = (x: string) => JSON.stringify(JSON.parse(x).slice(0, 3));
      if (nay().b.chon || nay().chu !== khongDoi || so3(nay().chu) !== so3(goc)) loiCa.push(`Hoàn tác hết, doiLop=${doiLop} sua=${sua}: ${goc} → ${nay().chu}, không qua Đổi ${khongDoi} (${nay().b.chon})`);
    });
    assert(!loiCa.length, loiCa.join(' · '));
  });
  check('N254-13 · panel Bước tiếp sửa một ô sau khi Target / kỹ năng / Số MT đã sửa ở chỗ khác: ô không đụng giữ số đang hiện', () => thu(() => {
    const { cy } = emCoKq();
    const nay = () => { xoaNho(); return bt.trangThaiBuocTiep(QL, cy); };
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep', mucTieu: '7.5', monDangKy: ['listening', 'reading'], soMt: 5 });
    updateCycle(QL, cy, { targetScore: '8', lyDo: 'Sửa ở hồ sơ' });
    conn.prepare(`UPDATE learning_cycles SET mon_dang_ky = '["listening","speaking"]', so_mt = 6 WHERE id = ?`).run(cy);
    const b = nay(), chu = (x: any) => JSON.stringify([x.target, x.monDangKy, x.soMt]);
    const cu = (() => { conn.exec('SAVEPOINT cu'); bt.chonBuocTiep(QL, cy, { ...b.chiTiet.vao, thiTiep: hen.slice(0, 7), sua: true }); const r = chu(nay()); conn.exec('ROLLBACK TO cu'); xoaNho(); return r; })();
    bt.chonBuocTiep(QL, cy, { ...b.chiTiet.vao, ...giuHocTiep(b), thiTiep: hen.slice(0, 7), sua: true });
    assert(chu(nay()) === chu(b), `${chu(b)} → ${chu(nay())} (không kèm số đang hiện: ${cu})`);
    console.log(`      (đo: gửi lại lựa chọn cũ không kèm số đang hiện ${chu(b)} → ${cu})`);
    const web = fs.readFileSync('web/src/modules/students/PanelBuocTiep.tsx', 'utf8');
    assert(web.includes('...b.chiTiet?.vao, ...giuHocTiep(b), ...phu'), 'PanelBuocTiep.suaO phải gửi kèm số đang hiện');
  }));
  check('D25b-15 · Học tiếp đã áp từ tuần trước, lưu lại Học tiếp mà không chọn tuần (không phải sửa ô): tuần Bắt đầu giữ; từ Kết thúc chọn Học tiếp thì lấy tuần mới', () => thu(() => {
    const { cy } = emCoKq();
    const tuan = () => bt.trangThaiBuocTiep(QL, cy).chiTiet?.tuan;
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep' }); xoaNho();
    assert(tuan() === tuanNay, `đã áp tuần này: ${tuan()}`);
    const cu = t.addDays(tuanNay, -14);
    conn.prepare(`UPDATE learning_cycles SET buoc_tiep_json = json_set(buoc_tiep_json, '$.batDauTuan', ?) WHERE id = ?`).run(cu, cy); xoaNho();
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep', mucTieu: '8' }); xoaNho();
    assert(lt(cy).target_score === 8 && tuan() === cu, `lưu lại: tuần ${tuan()}, cần ${cu}`);
    bt.chonBuocTiep(QL, cy, { chon: 'ket_thuc' }); xoaNho();
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep' }); xoaNho();
    assert(tuan() === tuanNay, `từ Kết thúc chọn Học tiếp: ${tuan()}`);
  }));
  check('N254-10 · N257 chuông Học tiếp: QL chọn → TVV của HV + GVCN lớp nhận (một lần), QL không · sửa ô / Hoàn tác không báo lại · TVV tự chọn → chỉ GVCN nhận', () => thu(() => {
    const { loadPrincipal } = permissions;
    const { sid, cy } = emCoKq();
    const tvv = get(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN classes l ON l.branch_id = ur.branch_id
      WHERE r.key = 'consultant' AND l.id = ? ORDER BY ur.user_id LIMIT 1`, LOP)?.id as number;
    assert(tvv, 'seed thiếu TVV chi nhánh MB');
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid);
    const gvcn = get(`SELECT user_id AS id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' LIMIT 1`, LOP).id as number;
    const tin = (u: number) => get(`SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND kind = 'hoc_tiep' AND entity_id = ?`, u, sid).n as number;
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep', batDau: hen });
    xoaNho();
    assert(tin(tvv) === 1 && tin(gvcn) === 1 && tin(QL.userId) === 0, `QL chọn: tvv ${tin(tvv)} gvcn ${tin(gvcn)} ql ${tin(QL.userId)}`);
    assert(/^Bắt đầu W/.test(get(`SELECT body FROM notifications WHERE user_id = ? AND kind = 'hoc_tiep'`, gvcn).body ?? ''), 'thân tin ghi tuần bắt đầu');
    conn.prepare(`DELETE FROM notifications WHERE kind = 'hoc_tiep'`).run();
    bt.chonBuocTiep(QL, cy, { ...bt.trangThaiBuocTiep(QL, cy).chiTiet.vao, mucTieu: '8', sua: true });
    xoaNho();
    bt.boChonBuocTiep(QL, cy, true);
    xoaNho();
    assert(tin(tvv) === 0 && tin(gvcn) === 0, 'sửa ô / Hoàn tác ô không báo lại');
    bt.boChonBuocTiep(QL, cy);
    xoaNho();
    const P_TVV = loadPrincipal(tvv);
    bt.chonBuocTiep(P_TVV, cy, { chon: 'hoc_tiep' });
    xoaNho();
    assert(tin(tvv) === 0 && tin(gvcn) === 1, `TVV tự chọn: tvv ${tin(tvv)} gvcn ${tin(gvcn)}`);
  }));
}
