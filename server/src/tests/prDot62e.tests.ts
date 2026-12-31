/**
 * PHÉP KIỂM ĐỢT 62e (N539 ⑫ ⑬ ⑲ ㉑ ㉒ ㉕ ㉖): hộp dời MT, Hoàn tác Bước tiếp, đếm đúng người nhận tin, kỳ mặc định của Phân tích, chương trình tự đặt.
 * Mỗi ca chạy trong giao dịch cuộn lại (`thu`).
 */
import { readFileSync } from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';
import { tieuChiThu } from '../seed/tieuChiThu.ts';

export async function runPrDot62eTests(t: any) {
  const batAdmin = (await import('./tatAdminMau.ts')).tatAdminMau(t.conn);   // Đợt 70: Admin thử ở prDot70
  try { await than(t); } finally { batAdmin(); }
}
async function than(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 62e · tin báo, hộp, Phân tích');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const week: any = await import('../platform/week.ts');
  const ngu: any = await import('../platform/nguCanhRequest.ts');
  const sysconfig: any = await import('../platform/sysconfig.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const cycles: any = await import('../fasttrack/cycles.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const rg: any = await import('../normal/regular.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const cha: any = await import('../yThuc/sosCha.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const qh: any = await import('../worklist/quaHan.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao, luotThu } = await import('./luotThu.ts');
  const i18n: any = await import('../../../shared/i18n/index.ts');
  const { xoaNho } = ngu;

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const lam = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  /** Như request thật của người `u` (chuông trừ người bấm). */
  const nhu = <T>(u: number, fn: () => T): T => { xoaNho(); const kq = ngu.chayTrongRequest('POST', () => { ngu.datNguoiLam(u); return fn(); }); xoaNho(); return kq as T; };
  const ma = (tep: string) => readFileSync(tep, 'utf8').replace(/\r\n/g, '\n');
  const HEAD = P.mbManager, NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string;
  const W = (n: number) => addDays(T2, 7 * n) as string;
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let so = 0;
  const nguoi = (role = 'teacher') => accounts.createAccount(P.admin, { email: `d62e.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d62e', fullName: `Thử D62E ${so}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  const mocTin = () => get('SELECT COALESCE(MAX(id), 0) m FROM notifications').m as number;
  const tin = (moc: number, u?: number) => all(`SELECT user_id u, title, dedup_key k, duong FROM notifications WHERE id > ?1 AND (?2 IS NULL OR user_id = ?2) ORDER BY user_id, id`, moc, u ?? null);
  const nhan = (moc: number, k: RegExp) => [...new Set(tin(moc).filter((x) => k.test(x.k)).map((x) => x.u as number))].sort((a, b) => a - b);
  const xep = (ds: (number | null)[]) => [...new Set(ds.filter((x): x is number => !!x))].sort((a, b) => a - b);
  const doc = (u: number) => chay('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL', NOW, u);
  const lop = (kind: string, bat: string) => intake.createClass(P.admin, { code: `MB ${kind} ${9700 + ++so}`, branchId: MB, kind, isFastTrack: kind === 'FT', route: kind === 'FT' ? 'LT1' : null, startDate: bat, startPeriodId: pid(bat) }).id as number;
  const gan = (l: number, u: number, skill: string | null) => chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-01-01', 'active', ?)`, u, l, skill, skill ? 0 : 1, NOW);

  // ---------------------------------------------------------------- ⑫ · hộp Dời MT, hộp Mở lại lớp
  check('62e-12 · hộp "Dời MT theo?": HV có MT dời thì kể mọi MT đứng yên đang có tuần (có điểm, đã qua, xếp tay), không kể MT dời, MT huỷ; không MT nào dời thì như cũ', thu(() => {
    const l = lop('FT', W(1));
    const sid = lam(() => intake.commitIntake(P.admin, { classId: l, rows: [{ fullName: 'Thu D62E doi MT', target: 6.5, startWeek: W(1), email: emailThu(), dob: '2010-01-01' }] })).studentIds[0];
    const cy = get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id as number;
    const luot = (n: number) => get(`SELECT id FROM assessment_attempts WHERE cycle_id = ? AND kind = 'mock' AND attempt_no = ?`, cy, n).id as number;
    const dat = (n: number, w: string, nguon = 'auto') => { chay('UPDATE assessment_attempts SET planned_period_id = ?, plan_source = ? WHERE id = ?', pid(w), nguon, luot(n)); chay('UPDATE attempt_skills SET planned_period_id = ?, plan_source = ? WHERE attempt_id = ?', pid(w), nguon, luot(n)); };
    const xem = (w: string) => { const x = lam(() => cycles.xemMtSeDoi(P.admin, cy, w)) as any[]; return [x.filter((m) => !m.giu).map((m) => m.mt), x.filter((m) => m.giu).map((m) => m.mt)]; };
    bang(xem(W(3)), [[1, 2, 3], []], 'mọi MT dời');
    chay(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?, 'listening', 6, ?)`, luot(1), NOW);
    bang(xem(W(3)), [[2, 3], [1]], 'MT1 có điểm');
    dat(1, W(-2)); chay('DELETE FROM assessment_scores WHERE attempt_id = ?', luot(1));
    bang(xem(W(3)), [[2, 3], [1]], 'MT1 đã qua');
    dat(2, W(13), 'manual');
    bang(xem(W(3)), [[3], [1, 2]], 'MT2 xếp tay');
    dat(3, W(17), 'manual');
    bang(xem(W(3)), [[], [2, 3]], 'không MT nào dời: chỉ MT xếp tay, để nối vào câu Đã lưu');
  }));
  check('62e-12b · hộp dời MT một dòng "MT1 giữ nguyên", hộp Mở lại lớp một dòng "HV không tự học lại", có bản Anh', () => {
    const hop = ma('web/src/ui/HopDoiMt.tsx'), mo = ma('web/src/modules/classes/XoaKetThucLopPanel.tsx');
    bang([(hop.match(/\{giu && \(/g) ?? []).length, /t\('\{ds\} giữ nguyên', \{ ds: giu \}\)/.test(hop), hop.includes('xếp tay, giữ nguyên')], [1, true, false], 'hộp dời MT');
    const p = mo.slice(mo.indexOf('export function MoLaiLopPanel'));
    bang((p.match(/t\('HV không tự học lại'\)/g) ?? []).length, 1, 'hộp Mở lại lớp');
    for (const f of ['HV không tự học lại', '{ds} giữ nguyên']) assert(i18n.dichSang('en', f, { ds: 'MT1' }) !== i18n.dichSang('vi', f, { ds: 'MT1' }), `thiếu bản Anh: ${f}`);
  });

  // ---------------------------------------------------------------- ⑬ · Hoàn tác Bước tiếp ở khung Thi thật
  check('62e-13 · khung Thi thật ở hồ sơ HV: mở lại sau khi lưu vẫn có Hoàn tác khi Học tiếp giữ lớp hoặc Lộ trình mới; hẹn thì vẫn "Huỷ hẹn"', () => {
    const k = ma('web/src/modules/students/hoSo/KhungThiThat.tsx');
    const m = /\{b\.veCu \? nutVeCu : (!b\.hen && [^\n]*?) && <button[^\n]*x\.hoanTac\(\)/.exec(k);
    assert(m, 'không thấy nút');
    const hien = (b: object) => !!new Function('b', `return ${m![1]}`)({ hen: null, coTheChon: true, daoDoiLop: null, hoanTacDuoc: true, chon: null, ...b });
    bang([hien({ chon: 'hoc_tiep' }), hien({ chon: 'lo_trinh_moi' }), hien({ chon: 'hoc_tiep', hoanTacDuoc: false, daoDoiLop: '7' })], [true, true, true], 'có nút');
    bang([hien({ chon: 'hoc_tiep', hoanTacDuoc: false }), hien({ chon: 'lo_trinh_moi', coTheChon: false }), hien({ chon: 'lo_trinh_moi', hen: W(2) })], [false, false, false], 'không nút');
  });

  // ---------------------------------------------------------------- ⑲ · Thu hồi lần xử lý đã giao họp
  const hvFt = (tvv: number) => {
    const ten = `Thu D62E ${++so}`, l = classId('MB FT 101');
    lam(() => intake.commitIntake(P.admin, { classId: l, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }] }));
    const sid = get('SELECT id FROM students WHERE full_name = ?', ten).id as number, cy = get("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id as number;
    boLichTuTao(conn, cy); chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', tvv, sid); xoaNho();
    return { sid, cy, l, ten };
  };
  check('62e-19 · thu hồi lần xử lý có meeting CHƯA xếp lịch: BPXL, người giữ Kết quả meeting mỗi người một tin huỷ, TVV vẫn có tin; Hoàn tác gỡ, thu hồi lại báo lại; đã có kết quả meeting thì thôi', thu(() => {
    const G = P.coreTeacher, x = hvFt(nguoi('consultant'));
    const vp = lam(() => viol.recordViolation(P.subjectTeacher, { studentId: x.sid, category: 'homework', ten: 'Không làm bài D62E', occurredOn: addDays(TODAY, -1) })).violation.id;
    lam(() => xu.khaiBac(G, x.sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' }));
    const mid = nhu(G.userId, () => xu.xacNhanXuLy(G, x.sid, { violationIds: [vp], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV' })).id as number;
    const phan = all('SELECT id, phan FROM meeting_phan WHERE xu_ly_id = ? ORDER BY phan DESC', mid);
    bang(phan.map((r) => r.phan), ['xep_lich', 'ket_qua'], 'dựng: hai phần meeting');
    const giu = phan.map((r) => lam(() => gv.docViecBinhLuan(null, 'meeting', r.id)).pt[0] as number);
    const moc = mocTin(), thuHoi = () => nhu(G.userId, () => xu.thuHoiXuLy(G, mid, { lyDo: 'GVCN ghi nhầm bậc xử lý cho HV', baoLai: false }));
    thuHoi();
    bang(nhan(moc, /^hop-bo:yt:/), xep(giu), 'người nhận tin huỷ');
    assert(tin(moc).filter((r) => r.k.startsWith('hop-bo:')).every((r) => r.title === `Huỷ meeting · ${x.ten}`), JSON.stringify(tin(moc)));
    nhu(G.userId, () => xu.hoanTacThuHoi(G, mid));
    bang(nhan(moc, /^hop-bo:/), [], 'Hoàn tác gỡ');
    thuHoi();
    bang(nhan(moc, /^hop-bo:/), xep(giu), 'thu hồi lần nữa');
    nhu(G.userId, () => xu.hoanTacThuHoi(G, mid));
    chay(`UPDATE meeting_phan SET trang_thai = 'xong', ket_qua = 'Đã meeting', xong_luc = ? WHERE id = ?`, NOW, phan[1].id);
    lam(() => gv.baoHopBo('xu_ly_id', mid, true));
    bang(nhan(moc, /^hop-bo:/), [], 'đã có kết quả meeting');
  }));

  // ---------------------------------------------------------------- ㉑ · Chuyển lớp, đổi GV
  check('62e-21a · TVV ghi xong một HV chuyển lớp: chỉ người ra quyết định, GVCN và GV lớp mới, GVCN lớp cũ, người tự thêm theo dõi; việc chính tự xong cũng vậy', thu(() => {
    const [tvv, cuCn, cuGv, moiCn, moiGv, khacCn, tay] = [nguoi('consultant'), nguoi(), nguoi(), nguoi(), nguoi(), nguoi(), nguoi()];
    nguoi('cx'); nguoi('branch_director');
    const [nguon, dich, khac] = [lop('FOU', W(-7)), lop('BE', W(0)), lop('BE', W(0))];
    gan(nguon, cuCn, null); gan(nguon, cuGv, 'listening'); gan(dich, moiCn, null); gan(dich, moiGv, 'reading'); gan(khac, khacCn, null); xoaNho();
    const ss = lam(() => intake.commitIntake(P.admin, { classId: nguon, taoViec: false, rows: [1, 2].map((i) => ({ fullName: `Thu D62E CL${i}`, startWeek: W(-7), email: emailThu(), dob: '2012-01-01' })) })).studentIds as number[];
    chay(`UPDATE students SET consultant_user_id = ? WHERE id IN (${ss.join()})`, tvv); xoaNho();
    const r = lam(() => lenh.raLenh(HEAD, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: ss.map((studentId, i) => ({ studentId, huong: 'len_lop', toClassId: i ? khac : dich, tuan: d.tuanChonDuoc(TODAY)[0] })) }));
    bang(r.failed ?? [], [], 'ra lệnh');
    const viec = ss.map((s) => get(`SELECT id FROM viec_bao_ph WHERE student_id = ? AND lenh_chuyen_id IS NOT NULL AND trang_thai = 'mo'`, s).id as number);
    const chinh = get(`SELECT id FROM tasks WHERE tuyen_loai = 'chuyen_lop' ORDER BY id DESC LIMIT 1`).id as number;
    chay(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('bao_ph', ?, ?, 'tay', ?, ?)`, viec[0], tay, tay, NOW); xoaNho();
    const ghi = (id: number) => nhu(tvv, () => bp.ghiKetQuaBaoPh(loadPrincipal(tvv), { viecIds: [id], ketQua: 'da_bao', ghiChu: 'Đã báo PH lớp mới' }, { traVe: false }));
    let moc = mocTin(); ghi(viec[0]);
    bang(nhan(moc, /./), xep([HEAD.userId, moiCn, moiGv, cuCn, tay]), 'HV 1');
    /* Mọi việc con khác xong trước: lần ghi này làm việc chính tự xong. */
    chay(`UPDATE viec_nhan_tin SET trang_thai = 'xong', xong_luc = ? WHERE trang_thai = 'mo' AND id IN (SELECT viec_id FROM viec_nhan_tin_dong WHERE lenh_id IN (SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ?))`, NOW, nguon);
    chay('UPDATE lenh_chuyen_lop SET han_gvbm = NULL, han_gvcn = NULL WHERE lop_nguon_id = ?', nguon);
    moc = mocTin(); ghi(viec[1]);
    const cho = get('SELECT progress FROM tasks WHERE id = ?', chinh).progress;
    assert(cho === 'done', `dựng: việc chính phải tự xong, đang ${cho}`);
    bang(nhan(moc, /^gv:van_hanh:/), xep([HEAD.userId, moiCn, moiGv, khacCn, cuCn]), 'việc chính');
    bang(nhan(moc, /./), xep([HEAD.userId, moiCn, moiGv, khacCn, cuCn]), 'HV 2, mọi tin');
  }));
  check('62e-21b · huỷ lịch đổi GV: tin "Đã huỷ" chỉ tới người từng nhận tin về lần đổi đó, đã đọc hay chưa; GV khác của lớp, GĐCN, CX không có tin', thu(() => {
    const [cn, cu, moi, khac] = [nguoi(), nguoi(), nguoi(), nguoi()];
    nguoi('cx'); nguoi('branch_director');
    const l = lop('BE', W(-3)); gan(l, cn, null); gan(l, cn, 'speaking'); gan(l, cu, 'listening'); gan(l, khac, 'reading'); xoaNho();
    lam(() => intake.commitIntake(P.admin, { classId: l, taoViec: false, rows: [{ fullName: 'Thu D62E GV', startWeek: W(-3), email: emailThu(), dob: '2012-01-01' }] }));
    const moc = mocTin();
    nhu(HEAD.userId, () => pc.luuPhanCong(HEAD, { lop: [{ classId: l, slots: [{ userId: cn, skill: null, isCore: true }, { userId: cn, skill: 'speaking', isCore: false }, { userId: moi, skill: 'listening', isCore: false }, { userId: khac, skill: 'reading', isCore: false }], banGiao: { listening: true } }], hieuLuc: { loai: 'tuan', tuanId: pid(W(2)) } }));
    const lanDoi = nhan(moc, /^(doi-gv|sap_day|thoi_day|gv:van_hanh|gv:nhan_tin):/);
    assert(lanDoi.includes(moi) && !lanDoi.includes(khac) && !lanDoi.includes(cn), `dựng: ${lanDoi} · ${JSON.stringify(tin(moc))}`);
    const chinh = get(`SELECT id FROM tasks WHERE tuyen_loai = 'doi_gv' ORDER BY id DESC LIMIT 1`).id as number;
    doc(moi);
    const m2 = mocTin();
    nhu(HEAD.userId, () => pc.huyCho(HEAD, all(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`, l).map((x) => x.id)));
    bang(get('SELECT progress p FROM tasks WHERE id = ?', chinh).p, 'stopped', 'việc chính');
    bang(nhan(m2, /:dung:/), xep(lanDoi.filter((u) => u !== HEAD.userId)), 'người nhận');
    const chu = all(`SELECT title t FROM notifications WHERE id > ? AND dedup_key LIKE '%:dung:%'`, m2).map((x) => x.t); assert(chu.length > 0 && chu.every((x) => x.startsWith('Đã huỷ · ')), `Đợt 63b: tin huỷ lịch mở đầu "Đã huỷ": ${chu}`);
  }));

  // ---------------------------------------------------------------- ㉒ · Đã bỏ theo dõi tuyến SOS
  const sosMau = () => {
    const [tvv, gdcn] = [nguoi('consultant'), nguoi('branch_director')], x = hvFt(tvv);
    const id = luotThu(conn, attempts.createAttempt, P.admin, { studentId: x.sid, cycleId: x.cy, classId: x.l, no: 1, periodId: pid(W(0)) }).id as number;
    for (const k of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) lam(() => attempts.saveScore(P.admin, id, k, { ...(k === 'listening' || k === 'reading' ? { band: 6.5 } : { criteria: tieuChiThu(k === 'speaking' ? 3 : 6.5) }), lyDo: 'Phép kiểm' }));
    const buoc = all(`SELECT id, kind FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending' ORDER BY id`, id);
    const c = lam(() => cha.chaCuaLuot([id])).get(id);
    return { ...x, id, tvv, gdcn, buoc, chinh: c.phuTrach.id as number, theoDoi: c.theoDoi.map((y: any) => y.id as number) as number[] };
  };
  const cuaTuyen = /^(gv:(sos|phoi_hop|bao_ph|meeting|van_hanh)|qua-han|sos|hop-bo):/;
  const buocGv = (x: any) => x.buoc.filter((b: any) => !d.laViecTvvBaoPh(b.kind) && !d.laMeetingCx(b.kind));
  const viecPh = (x: any) => get(`SELECT b.id FROM viec_bao_ph b JOIN sos_coordination_actions a ON a.id = b.phoi_hop_id WHERE a.attempt_id = ? AND b.trang_thai = 'mo'`, x.id).id as number;
  for (const [ten, bo] of [['ở Đang theo dõi (cả tuyến)', (u: number, x: any) => tuyen.boTheoDoiTuyen(loadPrincipal(u), { loai: 'phoi_hop', khoa: String(x.id) })],
    ['ở khung việc chính', (u: number, x: any) => cha.boTheoDoiCha(loadPrincipal(u), x.id, u)]] as const) {
    check(`62e-22 · bỏ theo dõi tuyến SOS ${ten}: không còn tin nào của tuyến và việc con (báo PH, meeting, bước GVCN, quá hạn, việc chính xong); người không bỏ vẫn nhận`, thu(() => {
      const x = sosMau();
      assert(x.theoDoi.includes(x.gdcn) && x.theoDoi.includes(HEAD.userId) && x.chinh !== HEAD.userId, `dựng: theo dõi ${x.theoDoi}, chính ${x.chinh}`);
      lam(() => bo(x.gdcn, x));
      const moc = mocTin();
      /* Quá hạn: người nhận báo là Head; ở đây cho Head bỏ luôn ở cuối. */
      nhu(x.tvv, () => bp.ghiKetQuaBaoPh(loadPrincipal(x.tvv), { viecIds: [viecPh(x)], ketQua: 'da_bao', ghiChu: 'Đã gọi PH, PH đồng ý' }, { traVe: false }));
      assert(nhan(moc, cuaTuyen).includes(HEAD.userId), `Head phải còn nhận: ${JSON.stringify(tin(moc))}`);
      bang(tin(moc, x.gdcn), [], 'báo PH xong');
      const hop = all(`SELECT m.id FROM meeting_phan m JOIN sos_coordination_actions a ON a.id = m.phoi_hop_id WHERE a.attempt_id = ? AND m.trang_thai = 'mo' ORDER BY m.phan DESC`, x.id);
      for (const m of hop) nhu(HEAD.userId, () => gv.xongPhanMeeting(HEAD, m.id, { ketQua: 'Đã meeting với HV' }));
      for (const b of buocGv(x)) nhu(x.chinh, () => ph.confirmCoordination(loadPrincipal(x.chinh), b.id, { performedOn: TODAY, note: 'Đã trao đổi với HV, HV đồng ý kế hoạch' }));
      const giuHop = hop.some((m) => lam(() => gv.docViecBinhLuan(null, 'meeting', m.id)).pt.includes(x.gdcn));
      assert(!giuHop, 'dựng: GĐCN không giữ meeting');
      bang(lam(() => cha.chaCuaLuot([x.id])).get(x.id).xongLuc != null, true, 'dựng: việc chính tự xong');
      bang(tin(moc, x.gdcn), [], 'meeting, bước GVCN, việc chính xong');
      assert(tin(moc, HEAD.userId).length > 0 || tin(moc, x.tvv).some((r) => /xong/i.test(r.title)), 'người không bỏ vẫn có tin');
    }));
  }
  check('62e-22b · bỏ theo dõi rồi mà đang giữ việc con thì vẫn nhận tin việc đó; theo dõi lại thì có tin; quá hạn 7 ngày không báo, không tự thêm theo dõi người đã bỏ', thu(() => {
    const x = sosMau(), K = { loai: 'phoi_hop', khoa: String(x.id) }, viec = viecPh(x);
    lam(() => tuyen.boTheoDoiTuyen(loadPrincipal(x.gdcn), K));
    chay('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?', x.gdcn, viec); xoaNho();
    let moc = mocTin();
    const bao = () => nhu(HEAD.userId, () => gv.baoTheoDoi('bao_ph', viec, HEAD.userId, { suKien: 'ket_qua', tieuDe: 'Trao đổi với PH', khoa: moc, studentId: x.sid, them: [x.gdcn, x.tvv] }));
    bao(); bang(tin(moc, x.gdcn).length, 1, 'đang giữ việc con');
    chay('UPDATE viec_bao_ph SET phu_trach_id = NULL WHERE id = ?', viec); xoaNho();
    moc = mocTin(); bao(); bang(tin(moc, x.gdcn).length, 0, 'thôi giữ');
    lam(() => tuyen.theoDoiLaiTuyen(loadPrincipal(x.gdcn), K));
    moc = mocTin() + 1; bao(); bang(tin(mocTin() - 5, x.gdcn).length > 0, true, 'theo dõi lại');
    const bg = buocGv(x)[0];
    lam(() => tuyen.boTheoDoiTuyen(HEAD, K));
    chay('UPDATE sos_coordination_actions SET phu_trach_id = ? WHERE id = ?', x.chinh, bg.id);
    chay(`INSERT INTO nghia_vu (loai, kieu, khoa, nguoi, chi_nhanh, hoc_vien, han, cap_nhat) VALUES ('viec', 'phoi_hop_sos', ?, ?, ?, ?, ?, ?)`, `viec:phoi_hop_viec:${bg.id}`, x.chinh, MB, x.sid, addDays(TODAY, -10), NOW); xoaNho();
    moc = mocTin(); lam(() => qh.quaHanChiNhanh(MB, TODAY));
    bang(tin(moc, HEAD.userId).filter((r) => r.k.startsWith(`qua-han:phoi_hop:${bg.id}`)).length, 0, 'quá hạn');
    bang(all(`SELECT 1 FROM viec_theo_doi WHERE loai = 'phoi_hop' AND ref_id = ? AND user_id = ? AND nguon = 'qua_han'`, bg.id, HEAD.userId).length, 0, 'không tự thêm theo dõi');
  }));

  // ---------------------------------------------------------------- ㉕ · Phân tích › Thi thật mở theo tháng
  check('62e-25 · Phân tích: Thi thật mở mặc định các tuần của tháng, cùng kỳ Chi nhánh; Test + SOS vẫn 3 tháng; kỳ chọn tay ghi ở đường dẫn, không bị thay', () => {
    const pt = ma('web/src/modules/phanTich/PhanTich.tsx'), m = /const mdPt = ([\s\S]*?);/.exec(pt);
    assert(m, 'mdPt');
    const md = (goc: string) => new Function('goc', 'homNay', 'khoangChiNhanhMacDinh', 'khoangSosMacDinh', 'khoangPhanTichMacDinh', `return ${m![1]}`)(goc, '2026-10-14', d.khoangChiNhanhMacDinh, d.khoangSosMacDinh, d.khoangPhanTichMacDinh);
    const thang = d.khoangChiNhanhMacDinh('2026-10-14');
    bang([md('ket-qua-thi'), md('bao-cao')], [thang, thang], 'theo tháng');
    bang([md('tong-hop'), md('giao-vien')], [d.khoangSosMacDinh('2026-10-14'), d.khoangPhanTichMacDinh('2026-10-14')], 'tab khác giữ');
    const tay = d.khoangPhanTichMacDinh('2026-10-14'), url = d.thamSoKhoang(tay, '2026-10-14', thang);
    bang([d.khoangTuUrl(new URLSearchParams(url), '2026-10-14', thang).tu, d.khoangTuUrl(new URLSearchParams(''), '2026-10-14', thang).tu], [tay.tu, thang.tu], 'chọn tay hai tuần vẫn nhớ');
    assert((d.GOC_NHIN as readonly string[]).includes('ket-qua-thi'), 'mã tab');
  });

  // ---------------------------------------------------------------- ㉖ · Chương trình tự đặt không báo PH
  check('62e-26 · chương trình tự đặt: HV trượt bài đầu, giữa, cuối đều không việc Báo PH, không tin cho TVV; BE đặt tên bài riêng thì vẫn có; việc đang mở từ trước ẩn khỏi Công việc, còn dòng cũ', thu(() => {
    lam(() => sysconfig.saveProgramme(P.admin, { code: 'TUDO', name: 'Chương trình thử', skills: ['listening', 'reading'], weeks: 12, progressWeek: 6, finalWeek: 12, nguongDat: 70, status: 'active', taoMoi: true }));
    lam(() => sysconfig.saveProgramme(P.admin, { code: 'TUDO2', name: 'Chương trình thử 2', skills: ['listening', 'reading'], weeks: 12, nguongDat: 70, status: 'active', taoMoi: true,
      bai: [{ ten: 'Unit 1', tuan: 6 }, { ten: 'Unit 2', tuan: 8 }, { ten: 'Cuối kỳ', tuan: 12 }] }));
    const chayLop = (kind: string) => {
      const tvv = nguoi('consultant'), l = lop(kind, W(-4)), moc = mocTin();
      if (kind === 'BE') chay('UPDATE classes SET bai_test = ? WHERE id = ?', JSON.stringify({ bai: [{ k: 'progress', ten: 'Unit 1' }, { k: 'final', ten: 'Cuối kỳ' }] }), l);
      const sid = lam(() => intake.commitIntake(P.admin, { classId: l, taoViec: false, rows: [{ fullName: `Thu D62E ${kind}`, startWeek: W(-4), email: emailThu(), dob: '2012-01-01' }] })).studentIds[0] as number;
      chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', tvv, sid); xoaNho();
      const bai = all(`SELECT id, kind FROM assessment_attempts WHERE student_id = ? AND status != 'cancelled' ORDER BY id`, sid);
      for (const b of bai) for (const k of all('SELECT skill FROM attempt_skills WHERE attempt_id = ?', b.id)) lam(() => rg.saveRegularScore(P.admin, b.id, k.skill, { score: 5, total: 25 }, TODAY));
      return { tvv, sid, bai, moc, viec: () => all('SELECT id, trang_thai FROM viec_bao_ph WHERE student_id = ?', sid), cv: () => (lam(() => (myWork(loadPrincipal(tvv), {}) as any).items) as any[]).filter((i) => i.studentId === sid && /^bao-ph:/.test(i.key)) };
    };
    const be = chayLop('BE'), td = chayLop('TUDO'), td2 = chayLop('TUDO2');
    assert(be.viec().length === 1 && be.cv().length === 1 && tin(be.moc, be.tvv).length > 0, `BE: ${JSON.stringify(be.viec())}`);
    bang([td.bai.map((b) => b.kind), td.viec(), td.cv(), tin(td.moc, td.tvv)], [['progress', 'final'], [], [], []], 'tự đặt, Progress và Final');
    bang([td2.bai.map((b) => b.kind).sort(), td2.viec(), td2.cv(), tin(td2.moc, td2.tvv)], [['checkpoint', 'checkpoint', 'final'], [], [], []], 'tự đặt, bài đặt tên');
    /* Việc sinh từ bản trước: dòng nguồn + việc còn mở. */
    const nguon = Number(chay(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'bao_ph_tvv', 1, 'pending', ?)`, td.bai[0].id, td.sid, NOW).lastInsertRowid);
    const v = Number(chay(`INSERT INTO viec_bao_ph (phoi_hop_id, student_id, nhan, han, trang_thai, tao_luc) VALUES (?, ?, 'Kết quả Unit 1', ?, 'mo', ?)`, nguon, td.sid, addDays(TODAY, 3), NOW).lastInsertRowid);
    xoaNho();
    bang([td.cv(), get('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', v).t], [[], 'mo'], 'việc cũ ẩn, còn dòng');
    chay('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?', td.tvv, v); xoaNho();
    bang(td.cv(), [], 'việc cũ giao tay cũng ẩn');
  }));

  // ---------------------------------------------------------------- N552 · đổi kỹ năng trong khung Case
  const lt: any = await import('../../../web/src/modules/congViec/vuaXong.ts');
  check('N552 · đổi kỹ năng: mở đúng dòng của Case đó (chưa xong trước, đã xong sau, HV trong dòng nhóm cũng thấy); ✓ và Hoàn tác theo máy chủ, không đụng dòng gốc', () => {
    const dong = (key: string, group: string, caseId: number | null, mine = true, con?: any[]) => ({ key, group, caseId, mine, con });
    const R = dong('xnpa:83', 'xac_nhan_pa', 94), L = dong('xnpa:82', 'xac_nhan_pa', 93), W = dong('ghi_nhan_xet:96', 'ghi_nhan_xet', 96);
    const nhom = dong('gop:mo-ta', 'ghi_nhan_xet', 96, true, [W]), cha = dong('sos_cha:152', 'phoi_hop_sos', null, true, [dong('phoi_hop_viec:31', 'phoi_hop_sos', null)]);
    const khac = dong('ghi_ket_qua:1', 'ghi_ket_qua_pa', 93, false), ds = [cha, khac, nhom, W, L, R];
    const k = (x: any) => x?.key ?? null;
    bang([k(lt.dongMoCase(ds, [], 93)), k(lt.dongMoCase(ds, [], 96)), k(lt.dongMoCase(ds, [], 95)), k(lt.dongMoCase([R], [L], 93)), k(lt.dongMoCase([khac], [], 93))],
      ['xnpa:82', 'ghi_nhan_xet:96', null, 'xnpa:82', 'ghi_ket_qua:1'], 'dòng mở');
    bang([lt.dongCuaViecKhac(ds, 93).map(k), lt.dongCuaViecKhac(ds, 'sos_cha:152').map(k), lt.dongCuaViecKhac(ds, 95)], [['ghi_ket_qua:1', 'xnpa:82'], ['sos_cha:152'], []], 'dòng ghi ✓');
  });
  check('N552 · nối đủ chỗ: chip kỹ năng, Case mở từ Tuyến / việc chính SOS, việc chính SOS mở từ Case, khung nhiều HV; chỗ không có danh sách giữ như cũ', () => {
    const ng = ma('web/src/modules/students/NganCase.tsx'), pv = ma('web/src/modules/congViec/PanelViec.tsx'), cv = ma('web/src/modules/congViec/HoTroHocVienTab.tsx'), lo = ma('web/src/modules/congViec/CaseLo.tsx'), vk = ma('web/src/modules/congViec/CaseKhacViec.tsx');
    assert(/onDoiCase=\{\(id\) => \{ if \(id === p\.caseId\) setDoi\(null\); else if \(!kv\?\.mo\(id, p\.tuSos\)\) setDoi\(id\); \}\}/.test(ng), 'chip: có dòng thì mở dòng, không thì đổi tại chỗ');
    assert(/khac && kv \? \{ onChanged: \(\) => kv\.lam\(doi\) \}/.test(ng) && /onDaLam=\{\(\) => \(kv \? kv\.lam\(khoaSos\) : p\.onChanged\?\.\(\)\)\}/.test(ng), 'lưu ở Case khác / việc chính SOS không ghi ✓ cho việc gốc');
    assert(/if \(caseKhac && kv\) kv\.lam\(Number\(caseKhac\)\);/.test(pv) && /else if \(kv\) kv\.lam\(id\);/.test(pv), 'Case từ Tuyến');
    assert(/<CaseKhacViec\.Provider value=\{caseKhacViec\}>/.test(cv), 'trang Công việc cấp');
    assert(/MoCaseTaiCho\.Provider value=\{moCaseLo\}/.test(lo), 'khung nhiều HV');
    assert(/if \(!k \|\| cua == null\) return <>\{children\}<\/>;/.test(vk) && ['ViecVuaLuu', 'BaoHoanTac', 'BaoDoiViec', 'BaoDaGiao'].every((x) => vk.includes(`<${x}.Provider`)), 'chặn báo nhầm về việc gốc');
  });
}
