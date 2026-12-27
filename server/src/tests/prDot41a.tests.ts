/**
 * Đợt 41a (N480 ⑥, N484, N494 ⑥, N517 ⑤): bài test quá 30 ngày từ tuần thi mà chưa có điểm. Mỗi ca trong giao dịch cuộn lại.
 */
import { readFileSync } from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot41aTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, classId } = t as any;
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const oCho: any = await import('../fasttrack/conOCho.ts');
  const dem: any = await import('../ops/doiChieuSo.ts');
  const debt: any = await import('../worklist/scoreDebt.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const so: any = await import('../phanTich/soNghiaVu.ts');
  const week: any = await import('../platform/week.ts');
  const CHAM: any = await import('../cham/demChamTest.ts');
  const THIEU: any = await import('../cham/thieuDiem.ts');
  const DL: any = await import('../cham/diemTheoLuot.ts');
  const KHT: any = await import('../keHoach/keHoachTest.ts');
  const DS30: any = await import('../cham/baiQuaHan30.ts');
  console.log('\nĐỢT 41a — bài test quá 30 ngày chưa có điểm');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const HN = demoToday();
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  /** Thứ Hai gần nhất đã quá mốc ở ngày `hn` (37 – 43 ngày trước). */
  const QUA = d.mondayOfDate(d.addDaysIso(HN, -37)) as string;
  const o = (aid: number, kn: string) => one('SELECT * FROM attempt_skills WHERE attempt_id = ? AND skill = ?', aid, kn);
  /** Lượt sạch của lớp: mọi kỹ năng thi tuần `tuan`, chưa có điểm. */
  const sach = (aid: number, tuan: string) => {
    ss.ensureSkillRows(aid);
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'ket_qua_huy']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0,
      deadline_override = NULL, bo_task = NULL WHERE attempt_id = ?`).run(pid(tuan), aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL WHERE id = ?`).run(pid(tuan), aid);
    oCho.capNhatConOCho([aid]);
    xoaNho();
    return aid;
  };
  const luotCua = (lop: string, loai: string, n = 1): number[] => all(`SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
      JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'
    WHERE a.class_id = ? AND a.kind = ? AND a.status != 'cancelled' ORDER BY a.id LIMIT ?`, classId(lop), loai, n).map((r) => r.id);
  const ketThucLop = (lop: string, truoc = 1) => { conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(`${d.addDaysIso(HN, -truoc)}T00:00:00.000Z`, classId(lop)); xoaNho(); };
  const dauCua = (lop: string) => one(`SELECT COUNT(DISTINCT k.attempt_id) n FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id WHERE k.huy_vang = 3 AND a.class_id = ?`, classId(lop)).n as number;

  // ---------------------------------------------------------------- Việc 1: mốc
  check('D41a-1 · mốc: quá 30 ngày từ Chủ nhật tuần thi, và đã hết hạn chấm Head dời', () => {
    const q = (tuan: string | null | undefined, hn: string, han?: string | null) => d.baiQuaHan30({ tuan, han }, hn);
    assert(!q('2026-11-16', '2026-12-22') && q('2026-11-16', '2026-12-23'), 'tuần 16/11: 22/12 còn, 23/12 rời');
    assert(!q('2026-11-16', '2026-12-30', '2026-12-30') && q('2026-11-16', '2026-12-31', '2026-12-30'), 'hạn dời 30/12: còn hết 30/12');
    assert(q('2026-11-16', '2026-12-23', null) && !q(null, '2026-12-31') && !q(undefined, '2026-12-31', '2026-01-01'), 'không hạn vẫn đếm; không tuần thì không bao giờ');
  });

  check('D41a-2 · lớp thường đã kết thúc, Final thiếu Writing: 37 ngày thì đánh dấu, 36 ngày thì chưa; bài cách quãng hạn dời không đánh dấu', () => {
    const LOP = 'MB FOU 12';
    const thuTuan = (tuan: string, hn: string, han: string | null = null) => {
      let kq = 0;
      thu(() => {
        const [aid] = luotCua(LOP, 'final');
        assert(aid, 'seed: MB FOU 12 có Final');
        sach(aid, tuan);
        if (han) conn.prepare(`UPDATE attempt_skills SET deadline_override = ? WHERE attempt_id = ?`).run(han, aid);
        ketThucLop(LOP);
        absence.huyQuaHan30(hn, 500);
        kq = o(aid, 'writing').huy_vang;
      })();
      return kq;
    };
    assert(thuTuan(QUA, d.addDaysIso(QUA, 37)) === 3, '37 ngày: phải đánh dấu');
    assert(thuTuan(QUA, d.addDaysIso(QUA, 36)) === 0, '36 ngày: chưa');
    assert(thuTuan(QUA, d.addDaysIso(QUA, 37), d.addDaysIso(QUA, 40)) === 0, 'Head dời hạn xa hơn: chờ');
  });

  check('D41a-3 · 60 lượt quá mốc: hàm đêm lượt 1 đánh dấu 50, lượt 2 đủ 60, lượt 3 không đổi', thu(() => {
    const du = all(`SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
      WHERE a.status != 'cancelled' AND a.lich_su = 0 AND a.class_id IS NOT NULL AND a.kind IN ('mock', 'progress', 'final') ORDER BY a.id LIMIT 200`).map((r) => r.id as number);
    for (const id of du) sach(id, QUA);
    const ds = [...so.tinhBaiNhieu(du)].filter(([, bai]: any) => bai.some((b: any) => !b.khongTinh)).map(([id]: any) => id as number).slice(0, 60);
    assert(ds.length === 60, `seed đủ 60 lượt: ${ds.length}`);
    const chon = JSON.stringify(ds);
    conn.prepare(`UPDATE assessment_attempts SET o_cho_tu = NULL WHERE id NOT IN (SELECT value FROM json_each(?))`).run(chon);
    xoaNho();
    const coDau = () => one(`SELECT COUNT(DISTINCT attempt_id) n FROM attempt_skills WHERE huy_vang = 3 AND attempt_id IN (SELECT value FROM json_each(?))`, chon).n;
    dem.doiChieuSo(HN, [], true); assert(coDau() === 50, `lượt 1: ${coDau()}`);
    xoaNho(); dem.doiChieuSo(HN, [], false); assert(coDau() === 60, `lượt 2: ${coDau()}`);
    xoaNho(); assert(absence.huyQuaHan30(HN) === 0, 'lượt 3 còn đổi');
  }));

  check('D41a-3b · từ 0 giờ, trước hàm đêm: Công việc, nợ điểm, danh sách lớp, Test đều bỏ bài quá mốc, và không đổi khi hàm đêm chạy xong', () => {
    const { demChamTestCua } = CHAM, LOP = 'MB FT 101', gv = P.lrTeacher;
    thu(() => {
      const [aid] = luotCua(LOP, 'mock');
      sach(aid, QUA);
      const dem1 = () => {
        xoaNho(); const viec = (mw.myWork(gv, {}) as any);
        const dong = (viec.items as any[]).filter((it) => it.group === 'score' && it.classId === classId(LOP)).map((it) => `${it.key}:${it.count ?? it.n ?? ''}:${it.detail ?? ''}`).sort().join('|');
        xoaNho(); const no = debt.scoreDebtCells(P.mbManager, HN, null, [classId(LOP)]).filter((c: any) => c.attemptId === aid).length;
        xoaNho(); const test = demChamTestCua(gv, { classIds: [classId(LOP)], homNay: HN }).tong;
        xoaNho(); const td = THIEU.thieuDiem(P.mbManager, { classId: classId(LOP) }, HN).ds.reduce((n: number, x: any) => n + x.hv.length, 0);
        xoaNho(); const hang = (attempts.listAttempts(gv, { classId: classId(LOP) }).rows as any[]).find((a) => a.id === aid);
        return { dong, chamTest: viec.chamTest?.tong, no, test, td, minh: hang.myPendingDetail.length, tre: hang.overdueSkills };
      };
      const truoc = dem1();
      assert(truoc.no === 0 && truoc.minh === 0 && truoc.tre === 0, `còn nợ bài quá mốc: ${JSON.stringify(truoc)}`);
      absence.huyQuaHan30(HN, 500);
      assert(o(aid, 'listening').huy_vang === 3, 'hàm đêm chưa đánh dấu');
      const sau = dem1();
      assert(JSON.stringify(truoc) === JSON.stringify(sau), `số đổi khi hàm đêm chạy: ${JSON.stringify([truoc, sau])}`);
    })();
  });
  check('D41a-17 · bài đặt tên riêng, HV đã nghỉ, lượt dời vì vắng, lớp đã kết thúc: danh sách trước hàm đêm = ô hàm đêm đánh dấu, không trùng Thiếu điểm', thu(() => {
    const { dsBaiQuaHan30 } = DS30, FOU = classId('MB FOU 12'), [a, b, c, e] = luotCua('MB FOU 12', 'progress', 4);
    conn.prepare('UPDATE classes SET bai_test = ? WHERE id = ?').run(JSON.stringify({ bai: [{ k: 'progress', ten: 'Giữa kỳ' }, { k: 'final', ten: 'Cuối kỳ' }] }), FOU);
    for (const id of [a, b, c, e]) sach(id, QUA);
    /* a: tên riêng · b: Nghe vắng, dời sang tuần trước · c: HV nghỉ TRƯỚC tuần thi · e: HV nghỉ sau tuần thi. */
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, absence_move_count = 1 WHERE attempt_id = ? AND skill = 'listening'`).run(pid(d.mondayOfDate(d.addDaysIso(HN, -7))), b);
    const nghi = (id: number, ngay: string) => conn.prepare(`UPDATE students SET status = 'archived', archived_at = ? WHERE id = (SELECT student_id FROM assessment_attempts WHERE id = ?)`).run(`${ngay}T03:00:00.000Z`, id);
    nghi(c, d.addDaysIso(QUA, -10)); nghi(e, d.addDaysIso(QUA, 14)); oCho.capNhatConOCho([a, b, c, e]); xoaNho();
    const doc = () => { xoaNho(); return dsBaiQuaHan30(P.mbManager, { classId: FOU }, true, HN).rows as any[]; };
    const khoa = (ds: any[]) => ds.map((x) => `${x.attemptId}:${x.skill}`).sort().join();
    const truoc = doc(), cua = (id: number) => truoc.filter((x) => x.attemptId === id);
    assert(cua(a).length === 4 && cua(a).every((x) => x.luot === 'Giữa kỳ'), `tên riêng: ${cua(a).map((x) => x.luot)}`);
    assert(cua(b).map((x) => x.skill).sort().join() === 'reading,speaking,writing', `môn đã dời không tính: ${cua(b).map((x) => x.skill)}`);
    assert(!cua(c).length, `HV nghỉ trước tuần thi: ${cua(c).length}`);
    const td = (THIEU.thieuDiem(P.mbManager, { classId: FOU }, HN).ds as any[]);
    assert(!td.some((x) => x.tuan === QUA), 'trùng khối Thiếu điểm');
    ketThucLop('MB FOU 12');
    const ketThuc = doc();
    absence.huyQuaHan30(HN, 500);
    const dau = all(`SELECT k.attempt_id || ':' || k.skill x FROM attempt_skills k JOIN assessment_attempts t ON t.id = k.attempt_id WHERE t.class_id = ? AND k.huy_vang = 3 AND k.sit_status = 'cancelled'`, FOU).map((r) => r.x).sort().join();
    assert(khoa(doc()) === dau, `danh sách khác ô đã đánh dấu\n ${khoa(doc())}\n ${dau}`);
    assert(khoa(truoc) === dau, `trước hàm đêm khác sau\n ${khoa(truoc)}\n ${dau}`);
    assert(ketThuc.length <= truoc.length, 'lớp kết thúc không thêm ô');
  }));

  check('D41a-18 · lớp thường: môn đã ghi "-" (HV không làm bài) thì không bao giờ thành "chưa chấm"; môn trống cùng lượt thì có', thu(() => {
    const [a, b] = luotCua('MB FOU 12', 'progress', 2);
    for (const id of [a, b]) {
      sach(id, QUA);
      conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, no_show_period_id) VALUES (?, 'reading', ?)`).run(id, pid(QUA));
      oCho.capNhatConOCho([id]);
    }
    conn.prepare(`UPDATE attempt_skills SET required = 0 WHERE attempt_id = ? AND skill != 'reading'`).run(b); oCho.capNhatConOCho([b]);
    ketThucLop('MB FOU 12');
    const doc = () => { xoaNho(); return (DS30.dsBaiQuaHan30(P.mbManager, { classId: classId('MB FOU 12') }, true, HN).rows as any[]).filter((x) => [a, b].includes(x.attemptId)).map((x) => `${x.attemptId === a ? 'a' : 'b'}:${x.skill}`).sort().join(); };
    const truoc = doc(); absence.huyQuaHan30(HN, 500);
    assert(o(a, 'reading').huy_vang === 0 && o(b, 'reading').huy_vang === 0, `ô "-" bị đánh dấu: ${o(a, 'reading').huy_vang} ${o(b, 'reading').huy_vang}`);
    assert(o(a, 'writing').huy_vang === 3 && truoc === doc() && !/reading/.test(truoc), `${truoc} | ${doc()}`);
  }));

  // ---------------------------------------------------------------- Việc 2: còn ô "chưa chấm" thì chưa có kết quả
  const regular: any = await import('../normal/regular.ts');
  const cuoiKhoa: any = await import('../normal/cuoiKhoa.ts');
  const tongKet: any = await import('../loTrinh/tongKet.ts');
  const banChup: any = await import('../loTrinh/banChup.ts');
  const profile: any = await import('../students/profile.ts');
  const hanhTrinh: any = await import('../students/hanhTrinh.ts');
  const phanTich: any = await import('../classes/phanTichLop.ts');
  const kyVong: any = await import('../normal/kyVong.ts');
  const hoanTat: any = await import('../fasttrack/hoanTat.ts');
  const BA = ['listening', 'reading', 'speaking'], BON = [...BA, 'writing'];

  check('D41a-4 · Progress 4 môn, ba môn đạt, Writing "chưa chấm" → chưa đủ, chưa có kết quả; huỷ thật thì tính trên ba môn như cũ', () => {
    const diem = BA.map((skill) => ({ skill, raw_score: 30, raw_total: 40 }));
    const kq = (ma: number) => regular.evaluateRegular(BON, diem, 'FOU', 0.7, null, [{ skill: 'writing', sit_status: 'cancelled', huy_vang: ma, required: 1 }]);
    assert(kq(3).complete === false && kq(3).sosLevel === null && !kq(3).daHuy.length && !kq(3).huyChuaDiem.length, `dấu 3: ${JSON.stringify(kq(3))}`);
    assert(kq(2).complete === true && kq(2).daHuy.join() === 'writing' && kq(2).huyChuaDiem.join() === 'writing', `huỷ tay: ${JSON.stringify(kq(2))}`);
    assert(d.kyNangXongThieu([{ skill: 'writing', required: 1, sit_status: 'cancelled', absence_move_count: 0, huy_vang: 3 }], []).length === 0, 'Fast Track: dấu 3 không phải phần thiếu cuối cùng');
  });

  check('D41a-5 · cùng một bài: hồ sơ HV, Hành trình, bản chụp, Tổng kết, Cuối khoá, Phân tích lớp, lưới, trạng thái đủ điểm đều nói "chưa đủ"', thu(() => {
    const LOP = 'MB FOU 12', lop = classId(LOP);
    const [aid] = luotCua(LOP, 'progress');
    const a = one('SELECT * FROM assessment_attempts WHERE id = ?', aid);
    sach(aid, QUA);
    for (const k of BA) regular.saveRegularScore(P.admin, aid, k, { score: 36, total: 40 }, HN);
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE cycle_id = ? AND id != ?`).run(a.cycle_id, aid);
    const dat = (ma: number) => conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = ? WHERE attempt_id = ? AND skill = 'writing'`).run(ma, aid);
    const doc = (): Record<string, unknown> => {
      const ra: Record<string, unknown> = {}, goi = (ten: string, fn: () => unknown) => { xoaNho(); ra[ten] = fn(); };
      goi('hồ sơ HV', () => { const x = profile.studentProfile(P.admin, a.student_id); const l = JSON.parse(JSON.stringify(x), (_k, v) => v); const tim = (o: any): any => { if (!o || typeof o !== 'object') return null; if (o.id === aid && 'complete' in o) return o; for (const v of Object.values(o)) { const r = tim(v); if (r) return r; } return null; }; return tim(l)?.complete; });
      goi('bản chụp', () => { conn.exec('SAVEPOINT bc'); banChup.ghiBanChup(conn, [a.cycle_id], { lyDo: 'ket_thuc', ngay: HN }); const r = one('SELECT ket_qua, ty_le_tong FROM ban_chup_luot WHERE attempt_id = ? ORDER BY id DESC LIMIT 1', aid); conn.exec('ROLLBACK TO bc'); conn.exec('RELEASE bc'); return r.ty_le_tong !== null; });
      goi('bản chụp làm mới', () => { conn.exec('SAVEPOINT bc'); conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?`).run(HN, a.cycle_id); banChup.ghiBanChup(conn, [a.cycle_id], { lyDo: 'ket_thuc', ngay: HN }); xoaNho(); banChup.lamMoiDiemBanChup(conn, [aid]); const r = one('SELECT ty_le_tong FROM ban_chup_luot WHERE attempt_id = ? ORDER BY id DESC LIMIT 1', aid); conn.exec('ROLLBACK TO bc'); conn.exec('RELEASE bc'); return r.ty_le_tong !== null; });
      goi('Tổng kết', () => !!tongKet.cacLoTrinh(P.admin, a.student_id).find((x: any) => x.id === a.cycle_id)?.ketQua);
      goi('Cuối khoá', () => cuoiKhoa.tyLeTongLo([aid]).get(aid).du);
      goi('kết quả lượt', () => regular.regularResultOf(aid).complete);
      goi('Phân tích lớp', () => { const b = phanTich.napBaiLop([lop]); const x = (b.bai.get(lop) ?? []).find((y: any) => y.id === aid); return x ? phanTich.danhGiaMon(x, b.bundle.scores.get(aid) ?? [], b.prog.get(lop), [], b.bundle.skillRows.get(aid))?.tyLeTong !== null : 'không có'; });
      goi('lưới', () => regular.regularSheet(P.admin, lop).rows.find((r: any) => r.attemptId === aid)?.result?.complete);
      goi('đủ điểm', () => hoanTat.dotHoanTat(aid, HN).hoanTat);
      goi('Hành trình', () => { hanhTrinh.hanhTrinhHocVien(P.admin, a.student_id, null); return 'đọc được'; });
      return ra;
    };
    dat(3); const ba = doc();
    for (const [ten, v] of Object.entries(ba)) if (ten !== 'Hành trình') assert(v === false, `${ten}: ${JSON.stringify(ba)}`);
    dat(2); const hai = doc();
    for (const [ten, v] of Object.entries(hai)) if (ten !== 'Hành trình') assert(v === true, `huỷ thật, ${ten}: ${JSON.stringify(hai)}`);
  }));

  check('D41a-6 · MT0 thiếu Writing "chưa chấm": như ô chưa có điểm, không phải kỹ năng Đã huỷ', thu(() => {
    const huy = (ma: number) => d.kyNangHuy([{ skill: 'writing', sit_status: 'cancelled', huy_vang: ma }]);
    assert(!huy(3).length && huy(2).join() === 'writing' && huy(1).join() === 'writing', 'kyNangHuy');
    const bang = { listening: 6, reading: 6, speaking: 6, writing: null };
    assert(d.goiYKyVong('BE', bang, huy(2))?.overall === null && JSON.stringify(d.goiYKyVong('BE', bang, huy(3))) === JSON.stringify(d.goiYKyVong('BE', bang, [])), 'gợi ý kỳ vọng');
    const [mid] = luotCua('MB FOU 12', 'progress');
    assert(mid, 'seed: MB FOU 12 có Progress');
    conn.prepare(`UPDATE assessment_attempts SET kind = 'mt0', attempt_no = 0 WHERE id = ?`).run(mid);
    const m = one('SELECT a.*, c.programme_code FROM assessment_attempts a JOIN classes c ON c.id = a.class_id WHERE a.id = ?', mid);
    sach(mid, QUA);
    for (const k of ['listening', 'reading', 'speaking']) conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, band) VALUES (?, ?, 6)').run(mid, k);
    const doc = (ma: number | null) => {
      conn.prepare(`UPDATE attempt_skills SET sit_status = ?, huy_vang = ? WHERE attempt_id = ? AND skill = 'writing'`).run(ma === null ? 'scheduled' : 'cancelled', ma ?? 0, m.id);
      conn.prepare(`DELETE FROM assessment_scores WHERE attempt_id = ? AND skill LIKE 'writing%'`).run(m.id);
      xoaNho(); const x = kyVong.mt0TheoLop([{ sid: m.student_id, lop: m.class_id, ct: m.programme_code }]).get(m.student_id); xoaNho(); return JSON.stringify(x);
    };
    assert(doc(3) === doc(null), `Kỳ vọng: ${doc(3)} khác ${doc(null)}`);
  }));
  // ---------------------------------------------------------------- Việc 3: chấm bù khi HV đã có bài sau
  const hoanTac: any = await import('../fasttrack/hoanTacDiem.ts');
  /** Mọi hệ quả SOS / Case / PA / việc của HV: đếm dòng (không so nội dung). */
  const heQua = (sid: number) => JSON.stringify([
    ...['sos_cases', 'case_signals', 'case_interventions', 'tasks', 'notifications'].map((b) => all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?`, b).length
      ? `${b}:${one(`SELECT COUNT(*) n FROM ${b}`).n}` : `${b}:-`),
    all('SELECT id, status, sos_level FROM sos_cases WHERE student_id = ? ORDER BY id', sid),
  ]);
  /** Hai MT cùng HV ở MB FT 101, HV chưa có Case; `sauCoDiem`: MT sau đã đủ điểm đạt. */
  const haiMt = (sauCoDiem: boolean) => {
    const LOP = classId('MB FT 101');
    const [x] = all(`SELECT a.student_id sid, MIN(a.id) mot, MAX(a.id) hai FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
        JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
      WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' GROUP BY a.student_id, a.cycle_id HAVING COUNT(*) >= 2 ORDER BY 1 LIMIT 1`, LOP);
    assert(x, 'seed: MB FT 101 có HV hai lượt MT');
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE student_id = ? AND kind = 'mock' AND id NOT IN (?, ?)`).run(x.sid, x.mot, x.hai);
    sach(x.mot, QUA); sach(x.hai, d.addDaysIso(d.mondayOfDate(HN), -7));
    for (const a of [x.mot, x.hai]) conn.prepare('UPDATE assessment_attempts SET target_at_attempt = 6 WHERE id = ?').run(a);
    conn.prepare(`UPDATE sos_cases SET status = 'done' WHERE student_id = ?`).run(x.sid);
    if (sauCoDiem) for (const k of ['listening', 'reading', 'speaking', 'writing1', 'writing2']) conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, band, nhap_dau_ngay) VALUES (?, ?, 7, ?)').run(x.hai, k, HN);
    oCho.capNhatConOCho([x.mot, x.hai]); xoaNho();
    absence.huyQuaHan30(HN, 500);
    assert(o(x.mot, 'listening').huy_vang === 3, 'chưa đánh dấu');
    xoaNho();
    return x as { sid: number; mot: number; hai: number };
  };
  const luuL = (aid: number, o2: any = {}) => { xoaNho(); return attempts.saveScore(P.admin, aid, 'listening', { rawScore: 10, ...o2 }, HN); };

  check('D41a-7 · MT2 thiếu Listening quá mốc, MT3 đã có điểm: chấm bù dưới kỳ vọng → điểm lưu, tuần thi giữ, không SOS / Case; Hoàn tác trả lại "chưa chấm"', thu(() => {
    const x = haiMt(true), truoc = heQua(x.sid), tuan = o(x.mot, 'listening').planned_period_id;
    const kq = luuL(x.mot, { tuanThi: d.mondayOfDate(HN) });
    const s = one(`SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, x.mot);
    assert(s.raw_score === 10 && s.band < 6, `điểm: ${JSON.stringify(s)}`);
    assert(o(x.mot, 'listening').planned_period_id === tuan && o(x.mot, 'listening').huy_vang !== 3 && o(x.mot, 'listening').sit_status !== 'cancelled', 'tuần thi / dấu');
    assert(heQua(x.sid) === truoc, `lưu: hệ quả đổi ${truoc} → ${heQua(x.sid)}`);
    assert(kq.dao, 'không có Hoàn tác');
    xoaNho(); hoanTac.hoanTacSuaDiem(P.admin, kq.dao);
    const lai = one(`SELECT band FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, x.mot);
    assert((lai?.band ?? null) === null && o(x.mot, 'listening').huy_vang === 3 && o(x.mot, 'listening').sit_status === 'cancelled', 'Hoàn tác: phải về "chưa chấm"');
    assert(heQua(x.sid) === truoc, 'Hoàn tác: hệ quả đổi');
    luuL(x.mot);
    xoaNho(); attempts.saveScore(P.admin, x.mot, 'listening', { rawScore: 12, lyDo: 'nhập nhầm' }, HN);
    assert(heQua(x.sid) === truoc, 'sửa lại điểm chấm bù: hệ quả đổi');
    xoaNho(); attempts.saveScore(P.admin, x.mot, 'listening', { rawScore: null, lyDo: 'nhập nhầm' }, HN);
    assert(heQua(x.sid) === truoc, 'xoá điểm chấm bù: hệ quả đổi');
  }));

  check('D41a-8 · chưa có MT sau: chấm bù dưới kỳ vọng → SOS như thường', thu(() => {
    const x = haiMt(false), truoc = heQua(x.sid);
    luuL(x.mot);
    assert(heQua(x.sid) !== truoc, 'không sinh gì dù chưa có MT sau');
  }));

  check('D41a-19 · điểm chấm muộn đã mở Case (luật cũ, hoặc lúc chưa có MT sau), nay HV có MT sau: sửa lên đạt thì Case đóng theo, Hoàn tác thì Case về như cũ', thu(() => {
    const x = haiMt(false);
    luuL(x.mot);
    const ca = () => { xoaNho(); return JSON.stringify(all(`SELECT id, status FROM sos_cases WHERE attempt_id = ? AND topic = 'listening' ORDER BY id`, x.mot)); }, mo = ca();
    assert(/"status":"(?!done)/.test(mo), `dựng: chưa có Case mở ${mo}`);
    for (const k of ['listening', 'reading', 'speaking', 'writing1', 'writing2']) conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, band, nhap_dau_ngay) VALUES (?, ?, 7, ?)').run(x.hai, k, HN);
    oCho.capNhatConOCho([x.hai]); xoaNho();
    const kq = attempts.saveScore(P.admin, x.mot, 'listening', { rawScore: 36, lyDo: 'chấm nhầm' }, HN);
    assert(!/"status":"(?!done)/.test(ca()), `sửa lên đạt mà Case còn mở: ${ca()}`);
    if (kq.dao) { xoaNho(); hoanTac.hoanTacSuaDiem(P.admin, kq.dao); assert(ca() === mo, `Hoàn tác: ${mo} → ${ca()}`); }
  }));

  check('D41a-9 · MT cũ có Listening chấm từ trong hạn, nay sửa: như trước phiếu này (không tính là chấm bù)', thu(() => {
    const x = haiMt(true);
    conn.prepare(`UPDATE attempt_skills SET sit_status = 'scheduled', huy_vang = 0 WHERE attempt_id = ? AND skill = 'listening'`).run(x.mot);
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, raw_score, band, nhap_dau_ngay) VALUES (?, 'listening', 30, 7, ?)`).run(x.mot, d.addDaysIso(QUA, 7));
    xoaNho();
    const a = one('SELECT * FROM assessment_attempts WHERE id = ?', x.mot);
    assert(!attempts.chamBuBaiCu(a, ['listening'], HN) && attempts.chamBuBaiCu(a, ['reading'], HN), 'chỉ ô nhập lần đầu sau mốc mới là chấm bù');
    conn.prepare('UPDATE assessment_scores SET nhap_dau_ngay = NULL WHERE attempt_id = ?').run(x.mot); xoaNho();
    assert(!attempts.chamBuBaiCu(a, ['listening'], HN), 'điểm không có ngày nhập = nhập từ trước');
  }));

  check('D41a-9b · N517 ⑤: chấm bù Progress khi HV đã có điểm Final → chỉ ghi điểm, Hoàn tác trả lại dấu; chưa có Final → mở Case như thường', () => {
    const lam = (coFinal: boolean) => {
      let ra: any;
      thu(() => {
        const LOP = 'MB FOU 12';
        const [aid] = luotCua(LOP, 'progress');
        const a = one('SELECT * FROM assessment_attempts WHERE id = ?', aid);
        sach(aid, QUA);
        for (const k of BA) regular.saveRegularScore(P.admin, aid, k, { score: 38, total: 40 }, HN);
        conn.prepare(`UPDATE sos_cases SET status = 'done' WHERE student_id = ?`).run(a.student_id);
        const f = one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND cycle_id = ? AND kind = 'final' AND status != 'cancelled'`, a.student_id, a.cycle_id);
        assert(f, 'seed: có Final cùng lộ trình');
        conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ?').run(f.id);
        if (coFinal) conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total, nhap_dau_ngay) VALUES (?, 'listening', 30, 40, ?)`).run(f.id, HN);
        oCho.capNhatConOCho([aid]); xoaNho(); absence.huyQuaHan30(HN, 500); xoaNho();
        assert(o(aid, 'writing').huy_vang === 3, 'chưa đánh dấu');
        const truoc = heQua(a.student_id), tuan = o(aid, 'writing').planned_period_id;
        const kq = regular.saveRegularScore(P.admin, aid, 'writing', { score: 5, total: 40 }, HN);
        ra = { doi: heQua(a.student_id) !== truoc, tuan: o(aid, 'writing').planned_period_id === tuan, dao: !!kq.dao };
        assert(one(`SELECT raw_score FROM assessment_scores WHERE attempt_id = ? AND skill = 'writing'`, aid).raw_score === 5, 'điểm không lưu');
        xoaNho(); hoanTac.hoanTacSuaDiem(P.admin, kq.dao);
        assert(o(aid, 'writing').huy_vang === 3 && (one(`SELECT raw_score FROM assessment_scores WHERE attempt_id = ? AND skill = 'writing'`, aid)?.raw_score ?? null) === null, 'Hoàn tác');
        if (coFinal) assert(heQua(a.student_id) === truoc, 'Hoàn tác: hệ quả đổi');
      })();
      return ra;
    };
    const co = lam(true), chua = lam(false);
    assert(!co.doi && co.tuan && co.dao, `có Final: ${JSON.stringify(co)}`);
    assert(chua.doi && chua.tuan && chua.dao, `chưa có Final: ${JSON.stringify(chua)}`);
  });
  check('D41a-20 · N484 ③: chấm bù xong rồi sửa ô KHÁC chấm trong hạn của cùng MT → ô chấm bù vẫn không SOS, không Case; ô trong hạn tính như khi chưa chấm bù', thu(() => {
    const x = haiMt(true);
    conn.prepare(`UPDATE attempt_skills SET sit_status = 'sat', huy_vang = 0 WHERE attempt_id = ? AND skill != 'listening'`).run(x.mot);
    for (const k of ['reading', 'speaking', 'writing1', 'writing2']) conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, raw_score, band, nhap_dau_ngay) VALUES (?, ?, ?, 7, ?)').run(x.mot, k, k === 'reading' ? 33 : null, d.addDaysIso(QUA, 7));
    conn.prepare('UPDATE assessment_attempts SET target_at_attempt = 7 WHERE id = ?').run(x.mot);   // Overall 6.0: chưa đạt
    conn.prepare('DELETE FROM case_signals WHERE attempt_id = ?').run(x.mot);
    xoaNho(); luuL(x.mot);
    const truoc = heQua(x.sid), sua = (raw: number) => { xoaNho(); return attempts.saveScore(P.admin, x.mot, 'reading', { rawScore: raw, lyDo: 'nhập nhầm' }, HN); };
    sua(34);
    assert(heQua(x.sid) === truoc, `sửa Reading: hệ quả đổi ${truoc} → ${heQua(x.sid)}`);
    const coCase = (k: string) => one(`SELECT COUNT(*) n FROM case_signals WHERE attempt_id = ? AND skill = ?`, x.mot, k).n as number;
    sua(10);
    assert(coCase('listening') === 0 && coCase('reading') === 1, `Reading xuống dưới kỳ vọng: tín hiệu L ${coCase('listening')}, R ${coCase('reading')}`);
  }));

  check('D41a-21 · N517 ⑤: chấm bù Progress khi đã có điểm Final, rồi sửa môn khác chấm trong hạn → môn chấm bù vẫn không Case', thu(() => {
    const [aid] = luotCua('MB FOU 12', 'progress'), a = one('SELECT * FROM assessment_attempts WHERE id = ?', aid);
    sach(aid, QUA);
    for (const k of BA) conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total, nhap_dau_ngay) VALUES (?, ?, 38, 40, ?)').run(aid, k, d.addDaysIso(QUA, 7));
    conn.prepare(`UPDATE sos_cases SET status = 'done' WHERE student_id = ?`).run(a.student_id);
    const f = one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND cycle_id = ? AND kind = 'final' AND status != 'cancelled'`, a.student_id, a.cycle_id);
    conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ?').run(f.id);
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total, nhap_dau_ngay) VALUES (?, 'listening', 30, 40, ?)`).run(f.id, HN);
    oCho.capNhatConOCho([aid]); xoaNho(); absence.huyQuaHan30(HN, 500); xoaNho();
    regular.saveRegularScore(P.admin, aid, 'writing', { score: 5, total: 40 }, HN);
    const truoc = heQua(a.student_id);
    xoaNho(); regular.saveRegularScore(P.admin, aid, 'reading', { score: 37, total: 40, lyDo: 'nhập nhầm' }, HN);
    assert(one(`SELECT raw_score r FROM assessment_scores WHERE attempt_id = ? AND skill = 'reading'`, aid).r === 37, 'chưa lưu Reading');
    assert(heQua(a.student_id) === truoc, `hệ quả đổi ${truoc} → ${heQua(a.student_id)}`);
  }));

  check('D41a-22 · W1 chấm trong hạn đang có Case, W2 chấm muộn đạt (lúc chưa có MT sau): Huỷ điểm Writing thì tín hiệu W1 rút như thường', thu(() => {
    const x = haiMt(false), NGAY = d.addDaysIso(QUA, 7);
    conn.prepare('UPDATE assessment_attempts SET target_at_attempt = 7 WHERE id = ?').run(x.mot);
    conn.prepare('DELETE FROM case_signals WHERE attempt_id = ?').run(x.mot);
    conn.prepare(`UPDATE attempt_skills SET sit_status = 'sat', huy_vang = 0 WHERE attempt_id = ?`).run(x.mot);
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, c1, c2, c3, c4, band, nhap_dau_ngay) VALUES (?, 'writing1', 3, 3, 3, 3, 3, ?)`).run(x.mot, NGAY);
    xoaNho(); attempts.saveScore(P.admin, x.mot, 'writing2', { criteria: [7, 7, 7, 7] }, HN);
    const con = () => all(`SELECT skill FROM case_signals WHERE attempt_id = ? AND status = 'linked'`, x.mot).map((r) => r.skill).join();
    assert(con() === 'writing1', `dựng: ${con()}`);
    for (const k of ['listening', 'reading', 'speaking', 'writing1', 'writing2']) conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, band, nhap_dau_ngay) VALUES (?, ?, 7, ?)').run(x.hai, k, HN);
    xoaNho(); absence.huyDiemKn(P.admin, x.mot, 'writing', true, 'nhập nhầm');
    assert(con() === '', `điểm W1 đã huỷ mà tín hiệu còn: ${con()}`);
  }));
  check('D41a-23 · đầu hồ sơ lớp "n / m có điểm đủ": bài thiếu một môn vẫn là chưa đủ sau khi hàm đêm đánh dấu "chưa chấm"; môn huỷ thật thì đủ', thu(() => {
    const { tomTatLuotCuaLop } = DL, LOP = classId('MB FOU 12'), [aid] = luotCua('MB FOU 12', 'final');
    sach(aid, QUA);
    for (const k of BA) conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total, nhap_dau_ngay) VALUES (?, ?, 38, 40, ?)').run(aid, k, HN);
    oCho.capNhatConOCho([aid]); ketThucLop('MB FOU 12');
    const du = () => { xoaNho(); return (tomTatLuotCuaLop(LOP, HN) as any[]).find((l) => l.ma === 'thuong:final').duDiem as number; };
    const truoc = du(); absence.huyQuaHan30(HN, 500);
    assert(o(aid, 'writing').huy_vang === 3, 'chưa đánh dấu');
    assert(du() === truoc, `đủ điểm ${truoc} → ${du()}`);
    conn.prepare(`UPDATE attempt_skills SET huy_vang = 2 WHERE attempt_id = ? AND skill = 'writing'`).run(aid);
    assert(du() === truoc + 1, `huỷ thật: ${truoc} → ${du()}`);
  }));

  check('D41a-24 · MT mọi môn "chưa chấm": bộ đếm MT vẫn tính lượt, tệp Kế hoạch Test ghi tuần thi, không ghi "Đã huỷ"', thu(() => {
    const x = haiMt(true), tinh = () => one(`SELECT ${d.LUOT_MT_TINH_SQL('a')} v FROM assessment_attempts a WHERE a.id = ?`, x.mot).v as number;
    const ten = one('SELECT full_name t FROM students WHERE id = ?', x.sid).t;
    assert(tinh() === 1, 'bộ đếm MT bỏ mất lượt chưa chấm');
    const xuat = () => { xoaNho(); const r = KHT.xuatKeHoach(P.admin, { branchId: null, classIds: [classId('MB FT 101')], xemTruoc: true }); return String(r.sheets[0].aoa.find((h: any[]) => h[1] === ten)[2 + one('SELECT attempt_no n FROM assessment_attempts WHERE id = ?', x.mot).n]); };
    assert(/^W\d [A-Z]{3}\/\d{4}$/.test(xuat()), xuat());
    conn.prepare('UPDATE attempt_skills SET huy_vang = 2 WHERE attempt_id = ?').run(x.mot);
    assert(tinh() === 0 && xuat() === 'Đã huỷ', `huỷ thật: ${tinh()} ${xuat()}`);
  }));
  check('D41a-27 · chấm bù Final khi HV đã lên lớp: Hoàn tác gỡ cả Case, buổi bổ trợ, Mini Test, việc TVV, tin mà lần chấm sinh ra', thu(() => {
    const [aid] = luotCua('MB FOU 12', 'final'), sid = one('SELECT student_id s FROM assessment_attempts WHERE id = ?', aid).s, BE = classId('MB BE 08');
    const BANG = ['assessment_scores', 'attempt_skills', 'sos_cases', 'case_interventions', 'mini_test', 'case_milestones', 'sos_case_history', 'case_signals', 'sos_coordination_actions', 'viec_bao_ph', 'viec_theo_doi',
      'viec_giao_lan', 'viec_han_lan', 'journey_events', 'notifications'];
    const chup = () => new Map(BANG.map((b) => [b, JSON.stringify(all(`SELECT * FROM ${b} ORDER BY rowid`))]));
    sach(aid, QUA);
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND status = 'active'`).run(HN, sid);
    const cu = one('SELECT * FROM learning_cycles WHERE id = (SELECT cycle_id FROM assessment_attempts WHERE id = ?)', aid);
    conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE student_id = ? AND status = 'active'`).run(HN, sid);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, programme_code, status, started_at, created_at) VALUES (?, ?, 'BE', 'active', ?, ?)`).run(sid, cu.seq + 50, HN, HN);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', ?, ?)`).run(sid, BE, HN, HN);
    for (const [diem, viec] of [[26, 'mini_test'], [14, 'viec_bao_ph']] as const) {
      conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ?').run(aid);
      for (const k of BA) conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total, nhap_dau_ngay) VALUES (?, ?, ?, 40, ?)').run(aid, k, diem, HN);
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = 3 WHERE attempt_id = ? AND skill = 'writing'`).run(aid); oCho.capNhatConOCho([aid]); xoaNho();
      const truoc = chup();
      const r = regular.saveRegularScore(P.admin, aid, 'writing', { score: diem, total: 40 }, HN) as any;
      assert(r.dao && chup().get(viec) !== truoc.get(viec), `${diem}/40: chấm xong phải sinh ${viec}`);
      hoanTac.hoanTacSuaDiem(P.admin, r.dao);
      const sau = chup(), lech = BANG.filter((b) => sau.get(b) !== truoc.get(b));
      assert(!lech.length, `${diem}/40: còn lại ${lech.join(', ')}`);
    }
  }));
  // ---------------------------------------------------------------- Việc 5: chữ và hình của ô
  check('D41a-13 · ô quá 30 ngày: "chưa chấm" ở mọi nơi, không tính là huỷ; nút chính là Nhập điểm', () => {
    assert(d.lyDoHuyTuMa(3) === 'chưa chấm' && d.lyDoHuyTuMa(2) !== 'chưa chấm', d.lyDoHuyTuMa(3));
    assert(!d.dongBiHuy({ huy: [{ k: 'l', ma: 3 }] }) && d.dongBiHuy({ huy: [{ k: 'l', ma: 3 }, { k: 's', ma: 2 }] }).nhan.includes('1'), 'thẻ SOS: chỉ đếm môn huỷ thật');
    const tt = (huyQuaHan: boolean) => d.trangThaiTT({ batBuoc: true, tuanBatDau: QUA, coDiem: false, sit: 'cancelled', choDuyet: false, lichSu: false, homNay: HN, huyQuaHan });
    assert(tt(true) === 'dang-thi' && tt(false) === 'da-huy', `${tt(true)} ${tt(false)}`);
    const q = { nhapDiem: true, quanLy: true, gvcn: false, laFt: false, dotHoanTat: false, han: true };
    const m = d.thaoTacKyNang(tt(true), { ...q, chuaCham: true });
    assert(m.chinh === 'nhap-diem' && !m.menu.some((x: string) => ['bao-vang', 'huy-diem', 'doi-han', 'khoi-phuc-kn'].includes(x)), JSON.stringify(m));
    const kn = (huyQuaHan: boolean) => ({ listening: { batBuoc: true, trangThai: 'da-huy', tuan: QUA, sit: 'cancelled', ...(huyQuaHan ? { huyQuaHan } : { huyTay: true }) } });
    const omt = (h: boolean) => d.oMt({ so: 1, attemptId: 1, kn: kn(h), cu: false }, HN);
    assert(omt(true).viec?.includes('chưa chấm') && omt(true).kieu === 'cho-cham-cu' && !omt(false).viec?.includes('chưa chấm'), JSON.stringify([omt(true), omt(false)]));
    assert(d.chipDongKyNang(kn(true).listening, HN)?.chu === 'chưa chấm' && d.chipDongKyNang(kn(true).listening, HN)?.tone === 'muted', 'chip dòng kỹ năng');
  });

  // ---------------------------------------------------------------- Việc 4: ai còn chấm được ô "chưa chấm"
  const quyen: any = await import('../permissions.ts');
  const { createApp } = await import('../app.ts');
  const { createSession, SESSION_COOKIE } = await import('../auth.ts');
  const may = createApp().listen(0);
  /** Gọi thẳng API bằng phiên của người dùng, trong giao dịch cuộn lại. */
  const goi = async (uid: number, url: string, method = 'GET', than?: object) => {
    xoaNho();
    const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { method, headers: { cookie: `${SESSION_COOKIE}=${createSession(uid)}`, 'content-type': 'application/json' }, ...(than ? { body: JSON.stringify(than) } : {}) });
    return { ma: r.status, d: await r.json().catch(() => null) as any };
  };
  /* Ghi thật vào bản chép DB riêng của tệp: đường API cuộn lại mọi giao dịch bỏ dở nên không bọc BEGIN như các ca trên. */
  const thuA = (fn: () => Promise<void>) => async () => { xoaNho(); await fn(); xoaNho(); };
  const vai = (k: string) => one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id AND u.status = 'active' WHERE r.key = ? AND ur.status = 'active' ORDER BY ur.id LIMIT 1`, k)?.id as number;
  /** GV còn dạy ở MB, không phân công lớp `lop`, không là GV Speaking. */
  const gvNgoai = (lop: number, n: number): number[] => all(`SELECT DISTINCT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id AND r.key = 'teacher'
      JOIN classes c ON c.id = ? AND ur.branch_id = c.branch_id WHERE u.status = 'active' AND NOT EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.user_id = u.id AND t.class_id = c.id)
        AND NOT EXISTS (SELECT 1 FROM user_roles x JOIN roles y ON y.id = x.role_id AND y.key != 'teacher' WHERE x.user_id = u.id AND x.status = 'active') ORDER BY u.id`, lop).map((r) => r.id as number)
    .filter((id) => !quyen.laGvSpeaking(quyen.loadPrincipal(id))).slice(0, n);
  const ma2 = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? -1; } };
  /** Mở lượt theo quyền chấm (GET của trang Hồ sơ HV còn cho GV cùng chi nhánh XEM — N368 ④ — nên hỏi thẳng cổng). */
  const moLuot = (uid: number, aid: number) => ma2(() => attempts.cuaLuot(quyen.loadPrincipal(uid), aid));
  const dauBa = (aid: number, kn: string[]) => { for (const k of kn) conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = 3 WHERE attempt_id = ? AND skill = ?`).run(aid, k); oCho.capNhatConOCho([aid]); xoaNho(); };
  check('D41a-13b · máy chủ trả ô "chưa chấm" (`huyQuaHan`) cho lưới MT và lớp thường; ô huỷ tay thì không', thu(() => {
    const [a] = luotCua('MB FT 102', 'mock');
    sach(a, QUA); dauBa(a, ['listening', 'reading', 'writing']);
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, nhap_dau_ngay) VALUES (?, 'writing1', 6, ?)`).run(a, HN);
    conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = 2 WHERE attempt_id = ? AND skill = 'reading'`).run(a);
    const c = Object.fromEntries(attempts.attemptDetail(P.admin, a).cells.map((x: any) => [x.skill, x]));
    assert(c.listening.huyQuaHan && c.writing2.huyQuaHan && !c.reading.huyQuaHan && !c.speaking.huyQuaHan, JSON.stringify(Object.values(c).map((x: any) => [x.skill, x.progress, x.huyQuaHan])));
    assert(c.writing1.band === 6, 'W1 giữ điểm');
  }));
  /** Lớp đổi GV `mon` sau tuần QUA: người cũ (dòng đã kết thúc) và GVCN cũ. */
  const doiGv = (lop: number, mon: string, cu: number, gvcnCu: number) => {
    const den = d.addDaysIso(QUA, 9), tu = d.addDaysIso(QUA, 10);
    conn.prepare('UPDATE assessment_attempts SET o_cho_tu = NULL WHERE class_id = ?').run(lop);   // GV cũ hết bài trong hạn: `phanCongCu` rỗng
    conn.prepare(`UPDATE teacher_assignments SET effective_from = ? WHERE class_id = ? AND status = 'active'`).run(tu, lop);
    conn.prepare(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, status, effective_from, effective_to, created_at) VALUES (?, ?, ?, 0, 'ended', '2026-01-05', ?, '2026-01-05')`).run(lop, cu, mon, den);
    conn.prepare(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, status, effective_from, effective_to, created_at) VALUES (?, ?, NULL, 1, 'ended', '2026-01-05', ?, '2026-01-05')`).run(lop, gvcnCu, den);
  };
  try {
    await checkAsync('D41a-10 · GV cũ (gọi thẳng API): chỉ đúng ô "chưa chấm" mình giữ lúc thi; chấm xong hết quyền, còn Hoàn tác; Vắng / Huỷ điểm không mở', thuA(async () => {
      const LOP = classId('MB FT 101'), [a, b, c] = luotCua('MB FT 101', 'mock', 3), [cu, gvcnCu] = gvNgoai(LOP, 2), la = all(`SELECT DISTINCT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id AND r.key = 'teacher' JOIN users u ON u.id = ur.user_id AND u.status = 'active'
        WHERE ur.status = 'active' AND NOT EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.user_id = u.id AND t.class_id = ?)`, LOP).map((x) => x.id).find((x) => { const q = quyen.loadPrincipal(x); return x !== cu && x !== gvcnCu && !quyen.laGvSpeaking(q) && q.roleKeys.every((k: string) => k === 'teacher'); });
      assert(a && b && c && la, `seed: ba lượt, ba GV ngoài lớp: ${JSON.stringify([a, b, c, cu, gvcnCu, la])}`);
      doiGv(LOP, 'reading', cu, gvcnCu);
      sach(a, QUA); sach(b, d.addDaysIso(QUA, 14)); sach(c, QUA);
      for (const x of [a, b, c]) dauBa(x, ['listening', 'reading', 'writing', 'speaking']);
      conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, raw_score, band, nhap_dau_ngay) VALUES (?, 'reading', 30, 7, ?)`).run(c, HN);
      const luu = (uid: number, aid: number, kn: string, than: object = { rawScore: 30 }) => goi(uid, `/attempts/${aid}/scores/${kn}`, 'PUT', than);
      const ds: [string, number, number][] = [['ô kỹ năng khác', (await luu(cu, a, 'listening')).ma, 403], ['lượt thi sau ngày đổi GV', (await luu(cu, b, 'reading')).ma, 403], ['ô đã có điểm', (await luu(cu, c, 'reading')).ma, 403],
        ['mở lượt khác', moLuot(cu, b), 403], ['bảng cả lớp', ma2(() => attempts.classScoreSheet(quyen.loadPrincipal(cu), LOP, 'mock')), 403], ['GVCN cũ', (await luu(gvcnCu, a, 'reading')).ma, 403], ['GVCN cũ mở', moLuot(gvcnCu, a), 403], ['GV cũ mở', moLuot(cu, a), 200],
        ['GV không liên quan', (await luu(la, a, 'reading')).ma, 403], ['GV không liên quan mở', moLuot(la, a), 403]];
      for (const [ten, uid] of [['TVV', vai('consultant')], ['BPXL', vai('scheduler')], ['CX', vai('cx')]] as const) ds.push([ten, (await luu(uid, a, 'reading')).ma, 403]);
      ds.push(['GV cũ ghi Vắng', (await luu(cu, a, 'reading', { noShow: true })).ma, 403], ['GV cũ Huỷ điểm', (await goi(cu, `/attempts/${a}/skills/reading/huy-diem`, 'POST', { huy: true, lyDo: 'thử' })).ma, 403]);
      const xem = await goi(cu, `/attempts/${a}`);
      ds.push(['GV cũ xem lượt', xem.ma, 200]);
      assert(ds.every(([, co, muon]) => (muon === 403 ? co === 403 || co === 404 : co === muon)), JSON.stringify(ds.filter(([, co, muon]) => co !== muon)));
      const sua = xem.d.cells.filter((x: any) => x.canEdit).map((x: any) => x.skill);
      assert(sua.join() === 'reading', `ô sửa được: ${sua}`);
      const kq = await luu(cu, a, 'reading');
      assert(kq.ma === 200 && kq.d.dao, `lưu: ${JSON.stringify([kq.ma, kq.d?.error ?? kq.d?.dao])}`);
      assert((await luu(cu, a, 'reading', { rawScore: 20, lyDo: 'sửa' })).ma === 403 && moLuot(cu, a) === 403, 'chấm xong mà vẫn còn quyền');
      assert((await goi(cu, '/diem/hoan-tac', 'POST', { dao: kq.d.dao })).ma === 200 && o(a, 'reading').huy_vang === 3, 'Hoàn tác của chính người vừa lưu');
      assert((await luu(cu, a, 'reading')).ma === 200, 'Hoàn tác xong chấm lại được');
    }));

    await checkAsync('D41a-10b · lớp thường: GV cũ mở đúng lượt, chỉ nhập môn mình giữ, không thấy Case; chấm xong hết quyền', thuA(async () => {
      const LOP = classId('MB FOU 12'), [a, b] = luotCua('MB FOU 12', 'progress', 2), [cu, gvcnCu] = gvNgoai(LOP, 2);
      doiGv(LOP, 'writing', cu, gvcnCu);
      sach(a, QUA); sach(b, d.addDaysIso(QUA, 14)); dauBa(a, BON); dauBa(b, BON);
      const luu = (uid: number, aid: number, kn: string) => goi(uid, `/regular/attempts/${aid}/scores/${kn}`, 'PUT', { score: 30, total: 40 });
      const xem = await goi(cu, `/regular/attempts/${a}`);
      assert(xem.ma === 200 && xem.d.dong.skillSchedule.filter((x: any) => x.canEdit).map((x: any) => x.skill).join() === 'writing' && !xem.d.dong.cases.length, `xem: ${xem.ma} ${JSON.stringify(xem.d?.dong?.skillSchedule?.map((x: any) => [x.skill, x.canEdit]))}`);
      const ma = [(await luu(cu, a, 'reading')).ma, (await luu(cu, b, 'writing')).ma, (await luu(gvcnCu, a, 'writing')).ma];
      assert(ma.every((x) => x === 403), `phải bị chặn: ${ma}`);
      const kq = await luu(cu, a, 'writing');
      assert(kq.ma === 200 && kq.d.dao && (await luu(cu, a, 'writing')).ma === 403, `lưu: ${kq.ma} ${kq.d?.error}`);
    }));

    await checkAsync('D41a-11 · GV Speaking, MT0 lớp thường kết thúc 60 ngày: ô S "chưa chấm" thì chấm được; Writing và S đã có điểm thì không', thuA(async () => {
      const LOP = classId('MB FOU 12'), [a, b] = luotCua('MB FOU 12', 'progress', 2);
      const sp = all(`SELECT DISTINCT us.user_id id FROM user_skills us JOIN users u ON u.id = us.user_id AND u.status = 'active' WHERE us.skill = 'speaking'
        AND NOT EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.user_id = u.id AND t.class_id = ?)`, LOP).map((r) => r.id).find((id) => { const q = quyen.loadPrincipal(id); return quyen.laGvSpeaking(q) && q.roleKeys.every((k: string) => k === 'teacher'); });
      assert(sp, 'seed: có GV Speaking ngoài lớp');
      for (const x of [a, b]) { conn.prepare(`UPDATE assessment_attempts SET kind = 'mt0', attempt_no = 0 WHERE id = ?`).run(x); sach(x, QUA); dauBa(x, BON); }
      conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, nhap_dau_ngay) VALUES (?, 'speaking', 6, ?)`).run(b, HN);
      ketThucLop('MB FOU 12', 60);
      const luu = (aid: number, kn: string) => goi(sp, `/attempts/${aid}/scores/${kn}`, 'PUT', { band: 6 });
      const ma = [(await luu(a, 'writing1')).ma, (await luu(b, 'speaking')).ma, (await goi(sp, `/attempts/${b}`)).ma, (await goi(sp, `/attempts/${a}`)).ma];
      assert(ma.join() === '403,403,403,200', `Writing, S có điểm, xem lượt khác, xem lượt: ${ma}`);
      const kq = await luu(a, 'speaking');
      assert(kq.ma === 200 && (await luu(a, 'speaking')).ma === 403, `S: ${kq.ma} ${kq.d?.error}`);
    }));

    check('D41a-16 · web: Hoàn tác, gõ "-" tải lại màn thật (không `forEach(invalidate)`: số thứ tự lọt vào `luc` nên khối đang mở bỏ qua)', () => {
      const goc = 'web/src/modules/', xem = ['cham/thongBaoVang.ts', 'cham/LuoiThuong.tsx', 'fasttrack/ScoreEntry.tsx'].filter((f) => /(forEach|map)\(invalidate\w*\)/.test(readFileSync(goc + f, 'utf8')));
      assert(!xem.length, xem.join());
    });

    await checkAsync('D41a-14 · danh sách "Bài quá 30 ngày": đúng phạm vi từng vai, `n` = số dòng; chấm xong bớt 1, Hoàn tác về như cũ; gồm ô hàm đêm chưa kịp đánh dấu', thuA(async () => {
      const FT = classId('MB FT 101'), FOU = classId('MB FOU 12'), [a] = luotCua('MB FT 101', 'mock'), [b, b2] = luotCua('MB FOU 12', 'progress', 2);
      const cu = one(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND status = 'ended' AND skill = 'reading' AND effective_from = '2026-01-05'`, FT).u;   // D41a-10 đã đổi GV Reading
      sach(a, QUA); sach(b, QUA); sach(b2, QUA); dauBa(a, ['listening', 'reading', 'writing', 'speaking']); dauBa(b, BON);
      const hoi = async (uid: number, q = '') => { const r = await goi(uid, `/cham/qua-30-ngay?rows=1${q}`); assert(r.ma === 200 && r.d.n === r.d.rows.length && r.d.nFt === r.d.rows.filter((x: any) => x.khung === 'ft').length, `${uid}: ${r.ma} n ${r.d?.n} / ${r.d?.rows?.length}`); return r.d.rows as any[]; };
      const cua = (ds: any[], aid: number) => ds.filter((x) => x.attemptId === aid).map((x) => x.skill).join();
      const ql = await hoi(P.mbManager.userId);
      assert(cua(ql, a) === 'listening,reading,writing1,writing2,speaking' && cua(ql, b) === 'listening,reading,writing,speaking' && ql.every((x) => x.sua), `Head: ${cua(ql, a)} | ${cua(ql, b)}`);
      assert(cua(ql, b2) === 'listening,reading,writing,speaking', `ô quá mốc chưa đánh dấu cũng có: ${cua(ql, b2)}`);
      const cn = one('SELECT branch_id b FROM classes WHERE id = ?', FT).b, khacCn = all(`SELECT id FROM users WHERE status = 'active'`).map((r) => quyen.loadPrincipal(r.id)).find((p: any) => p.grants.length && p.grants.every((g: any) => g.roleKey === 'manager' && g.branchId && g.branchId !== cn));
      if (khacCn) assert(!(await hoi(khacCn.userId)).some((x) => [a, b, b2].includes(x.attemptId)), 'Head chi nhánh khác');
      assert(!(await hoi(P.admin.userId, `&branchId=${all('SELECT id FROM branches WHERE id != ?', cn)[0].id}`)).some((x) => [a, b].includes(x.attemptId)), 'lọc chi nhánh');
      const gvcn = one(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, FOU).u, l = await hoi(gvcn);
      assert(cua(l, b) === 'listening,reading,writing,speaking' && l.every((x) => x.classId === FOU || quyen.loadPrincipal(gvcn).assignments.some((t: any) => t.classId === x.classId)), 'GVCN: mọi kỹ năng lớp mình, không lớp khác');
      assert(cua(await hoi(cu), a) === 'reading', `GV cũ: ${cua(await hoi(cu), a)}`);
      for (const v of ['consultant', 'scheduler', 'cx']) assert(!(await hoi(vai(v))).length, `${v} không có danh sách`);
      const day = quyen.loadPrincipal(gvcn).assignments.find((x: any) => x.isCore && x.classId === FOU);
      assert(day && (await hoi(gvcn, '&khoi=1')).every((x) => quyen.isCoreTeacherOf(quyen.loadPrincipal(gvcn), x.classId)) && !(await hoi(cu, '&khoi=1')).length, 'mở từ khối Thiếu điểm: chỉ lớp chủ nhiệm');
      const truoc = ql.length, kq = await goi(cu, `/attempts/${a}/scores/reading`, 'PUT', { rawScore: 30 });
      assert(kq.ma === 200 && (await hoi(P.mbManager.userId)).length === truoc - 1 && !(await hoi(cu)).some((x) => x.attemptId === a), 'chấm xong bớt 1');
      assert((await goi(cu, '/diem/hoan-tac', 'POST', { dao: kq.d.dao })).ma === 200 && (await hoi(P.mbManager.userId)).length === truoc, 'Hoàn tác về như cũ');
      /* D41a-15: không nằm trong khối Thiếu điểm. */
      const td = (await goi(P.mbManager.userId, '/cham/thieu-diem')).d.ds;
      assert(!td.some((x: any) => [FT, FOU].includes(x.classId) && x.tuan === QUA), 'bài quá 30 ngày còn trong Thiếu điểm');
    }));

    await checkAsync('D41a-12 · GV cũ đã hết vai GV ở chi nhánh → 403; ô trong hạn của GV cũ và mọi đường khác không đổi', thuA(async () => {
      const LOP = classId('MB FT 102'), [a] = luotCua('MB FT 102', 'mock'), [cu, gvcnCu] = gvNgoai(LOP, 2);
      doiGv(LOP, 'reading', cu, gvcnCu); sach(a, QUA); dauBa(a, ['listening', 'reading', 'writing', 'speaking']);
      assert(quyen.scoreEditPath(quyen.loadPrincipal(cu), LOP, 'reading', { lich_su: 0, kind: 'mock', id: a }) === null, 'đường không phải lưu điểm mà vẫn mở');
      conn.prepare(`UPDATE user_roles SET branch_id = (SELECT id FROM branches WHERE id != (SELECT branch_id FROM classes WHERE id = ?) LIMIT 1) WHERE user_id = ?`).run(LOP, cu);
      assert((await goi(cu, `/attempts/${a}/scores/reading`, 'PUT', { rawScore: 30 })).ma === 403, 'GV đã sang chi nhánh khác');
    }));

    for (const xong of [false, true]) await checkAsync(`D41a-25 · GV cũ giữ cả W1 và W2 "chưa chấm", lớp ${xong ? 'đã kết thúc' : 'đang học'}: chấm W1 xong vẫn chấm được W2 ngay, W2 còn trong danh sách`, thuA(async () => {
      const LOP = classId(xong ? 'MB FT 103' : 'MB FT 105'), [a] = luotCua(xong ? 'MB FT 103' : 'MB FT 105', 'mock'), [cu, gvcnCu] = gvNgoai(LOP, 2);
      assert(a && cu, `seed: ${a} ${cu}`);
      doiGv(LOP, 'writing1', cu, gvcnCu);
      conn.prepare(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, status, effective_from, effective_to, created_at) VALUES (?, ?, 'writing2', 0, 'ended', '2026-01-05', ?, '2026-01-05')`).run(LOP, cu, d.addDaysIso(QUA, 9));
      sach(a, QUA); dauBa(a, ['listening', 'reading', 'writing', 'speaking']);
      if (xong) ketThucLop('MB FT 103', 5);
      const ds = async () => (await goi(cu, '/cham/qua-30-ngay?rows=1')).d.rows.filter((x: any) => x.attemptId === a).map((x: any) => `${x.skill}:${x.sua}`).join();
      const luu = (kn: string) => goi(cu, `/attempts/${a}/scores/${kn}`, 'PUT', { criteria: [6, 6, 6, 6] });
      const truoc = await ds(), w1 = await luu('writing1'), giua = await ds(), w2 = await luu('writing2');
      assert(truoc === 'writing1:true,writing2:true' && w1.ma === 200, `W1: ${truoc} ${w1.ma} ${w1.d?.error}`);
      assert(giua === 'writing2:true' && w2.ma === 200, `W2: danh sách "${giua}", lưu ${w2.ma} ${w2.d?.error}`);
    }));

    await checkAsync('D41a-26 · MT của lộ trình đã kết thúc (N198, N363): dòng nào danh sách cho chấm thì máy chủ cũng nhận, dòng nào máy chủ chặn thì chỉ xem', thuA(async () => {
      const LOP = classId('MB FT 102'), [a] = luotCua('MB FT 102', 'mock');
      assert(a, 'seed: MB FT 102 có MT');
      sach(a, QUA); dauBa(a, ['listening', 'reading', 'writing', 'speaking']);
      conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = (SELECT cycle_id FROM assessment_attempts WHERE id = ?)`).run(d.addDaysIso(QUA, 20), a);
      const sp = all(`SELECT DISTINCT us.user_id id FROM user_skills us JOIN users u ON u.id = us.user_id AND u.status = 'active' WHERE us.skill = 'speaking'
        AND NOT EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.user_id = u.id AND t.class_id = ?)`, LOP).map((r) => r.id as number);
      const cn = one('SELECT branch_id b FROM classes WHERE id = ?', LOP).b, cung = sp.find((id) => { const q = quyen.loadPrincipal(id); return quyen.laGvSpeaking(q) && q.grants.some((g: any) => g.roleKey === 'teacher' && g.branchId === cn) && q.roleKeys.every((k: string) => k === 'teacher'); });
      assert(cung, 'seed: có GV Speaking cùng chi nhánh, không dạy lớp');
      const sai: string[] = [];
      for (const [ten, uid] of [['GV Speaking', cung], ['Head', P.mbManager.userId], ['QT', P.admin.userId]] as [string, number][]) {
        const dong = (await goi(uid, '/cham/qua-30-ngay?rows=1')).d.rows.find((x: any) => x.attemptId === a && x.skill === 'speaking');
        const ma = (await goi(uid, `/attempts/${a}/scores/speaking`, 'PUT', { band: 6, examinerUserId: cung })).ma;
        if (!dong || dong.sua !== (ma === 200)) sai.push(`${ten}: danh sách ${dong?.sua}, lưu ${ma}`);
        if (ma === 200) { conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ?').run(a); dauBa(a, ['speaking']); }
      }
      assert(!sai.length, sai.join(' | '));
    }));
  } finally { may.close(); }
}
