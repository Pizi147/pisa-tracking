/** PHÉP KIỂM ĐỢT 61, lô 10 và lô 11 (`docs/superpowers/specs/2026-12-29-dot-61/ke-hoach.md`, ý 76 đến 94). Mỗi ca cuộn lại (`thu`). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot61fTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t as any;
  console.log('\nĐợt 61 · lô 10, 11: Công việc hằng ngày, Hồ sơ, Danh sách, Phân tích');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const st: any = await import('../students/students.ts');
  const cy: any = await import('../fasttrack/cycles.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const ttl: any = await import('../classes/thongTinLop.ts');
  const lich: any = await import('../classes/schedule.ts');
  const week: any = await import('../platform/week.ts');
  const chaSvc: any = await import('../yThuc/sosCha.ts');
  const viecHv: any = await import('../students/viecHocVien.ts');
  const xongSvc: any = await import('../phanTich/viecDaXong.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { tx }: any = await import('../db.ts');

  const web = (f: string) => fs.readFileSync(path.join(REPO, 'web/src', f), 'utf8');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const TRA_LAI = new Error('trả lại');
  const thu = (fn: () => void) => () => { xoaNho(); try { tx(() => { fn(); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { xoaNho(); } };
  const loi = (fn: () => unknown): any => { try { fn(); } catch (e) { return e; } return null; };
  const HEAD = P.mbManager, GVCN = P.coreTeacher, ADMIN = P.admin;
  let soMau = 0;
  /** Một HV mới ở lớp FT mẫu. */
  const hvMoi = () => { soMau += 1; return intake.commitIntake(ADMIN, { classId: classId('MB FT 101'), rows: [{ fullName: `Dot Sau Mot F ${soMau}`, target: 7, dob: '2010-01-01', email: `dot61f.${soMau}@thu.vn` }], idempotencyKey: `dot61f-${soMau}` }).studentIds[0] as number; };

  // ---------------------------------------------------------------- ý 84 · hai người cùng sửa một form
  const hv = (id: number) => { const s = one('SELECT full_name, dob, email, phone, note FROM students WHERE id = ?', id); return [s.full_name, s.dob, s.email, s.phone]; };
  check('D61-84a · Hai người mở cùng một HV: người sau chỉ đổi email (form gửi đủ ô) thì tên, ngày sinh người trước vừa sửa còn nguyên', thu(() => {
    const id = hvMoi(), cu = { fullName: hv(id)[0], dob: hv(id)[1], email: hv(id)[2] };
    st.updateStudent(HEAD, id, { fullName: 'Ten Moi', dob: '2010-02-02', email: cu.email, phone: '0912345678', cu: { ...cu, phone: null } });
    st.updateStudent(ADMIN, id, { fullName: cu.fullName, dob: cu.dob, email: 'email.moi@thu.vn', cu });
    bang(hv(id), ['Ten Moi', '2010-02-02', 'email.moi@thu.vn', '0912345678'], 'bốn ô');
  }));
  check('D61-84b · Hai người đổi cùng một ô: người sau nhận 409 nói rõ ô, người sửa, giá trị; không ô nào được ghi; gửi lại với bản mới thì thay được', thu(() => {
    const id = hvMoi(), cu = { fullName: hv(id)[0], email: hv(id)[2] };
    st.updateStudent(HEAD, id, { fullName: 'Ten Mot', cu });
    const e = loi(() => st.updateStudent(ADMIN, id, { fullName: 'Ten Hai', email: 'khac@thu.vn', cu }));
    assert(e?.status === 409 && e.details.truong === 'fullName' && e.details.hien === 'Ten Mot' && e.message.includes('“Ten Mot”'), `409: ${e?.status} ${e?.message}`);
    bang([hv(id)[0], hv(id)[2]], ['Ten Mot', cu.email], 'chưa ghi gì');
    st.updateStudent(ADMIN, id, { fullName: 'Ten Hai', email: 'khac@thu.vn', cu: { ...cu, fullName: e.details.hien } });
    bang([hv(id)[0], hv(id)[2]], ['Ten Hai', 'khac@thu.vn'], 'thay có chủ ý');
  }));
  check('D61-84c · Hoàn tác chỉ trả ô mình đã đổi; ô đó người khác đổi tiếp thì không đè', thu(() => {
    const id = hvMoi(), cu = { fullName: hv(id)[0], email: hv(id)[2] };
    st.updateStudent(HEAD, id, { phone: '0912 345 678', cu: { phone: null } });
    st.updateStudent(ADMIN, id, { fullName: 'Ten Khac', cu });
    st.updateStudent(HEAD, id, { phone: null, cu: { phone: '0912 345 678' } });   // chữ như lúc gõ, máy chủ đã chuẩn hoá
    bang(hv(id), ['Ten Khac', '2010-01-01', cu.email, null], 'Hoàn tác số điện thoại');
    st.updateStudent(HEAD, id, { fullName: 'Ten Ba', cu: { fullName: 'Ten Khac' } });
    assert(loi(() => st.updateStudent(ADMIN, id, { fullName: cu.fullName, cu: { fullName: 'Ten Khac' } }))?.status === 409, 'Hoàn tác đè tên người khác vừa đổi');
  }));
  check('D61-84d · Web bản cũ (gửi đủ ô, không gửi giá trị lúc mở) trả ô người khác vừa sửa về cũ thì 409; chính mình trả lại thì được', thu(() => {
    const id = hvMoi(), [ten, dob, email] = hv(id);
    st.updateStudent(HEAD, id, { fullName: 'Ten Moi', dob, email });
    assert(loi(() => st.updateStudent(ADMIN, id, { fullName: ten, dob, email: 'x@thu.vn' }))?.status === 409, 'web cũ đè tên');
    bang(hv(id)[0], 'Ten Moi', 'tên còn');
    st.updateStudent(HEAD, id, { fullName: ten, dob, email });
    bang(hv(id)[0], ten, 'tự trả lại');
  }));
  check('D61-84e · Ghi chú, điểm đầu vào: người khác vừa đổi thì 409; đổi hai cụm khác nhau thì cả hai được lưu', thu(() => {
    const id = hvMoi(), dv = (l: number) => ({ overall: null, listening: l, reading: 4, writing1: null, writing2: null, writing: 4, speaking: 4 });
    const TVV = one(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id JOIN classes c ON c.branch_id = ur.branch_id WHERE r.key = 'consultant' AND u.status = 'active' AND c.id = ? LIMIT 1`, classId('MB FT 101')).id;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(TVV, id); xoaNho();
    const tvv = loadPrincipal(TVV);
    st.updateStudent(tvv, id, { note: 'Bản một', cu: { note: null } });
    assert(loi(() => st.updateStudent(tvv, id, { note: 'Bản hai', cu: { note: null } }))?.status === 409, 'Ghi chú bị đè');
    st.updateStudent(HEAD, id, { dauVao: dv(4), cu: { dauVao: '' } });
    st.updateStudent(ADMIN, id, { dauVaoGrammar: '35/50', cu: { dauVaoGrammar: null } });
    const e = loi(() => st.updateStudent(ADMIN, id, { dauVao: dv(5), cu: { dauVao: '' } }));
    assert(e?.status === 409 && e.details.truong === 'dauVao' && !e.message.includes('|'), `điểm đầu vào: ${e?.message}`);
    const c = one('SELECT baseline_listening AS l, baseline_grammar AS g FROM learning_cycles WHERE student_id = ?', id);
    bang([c.l, c.g], [4, '35/50'], 'cả hai cụm');
  }));
  check('D61-84f · Lộ trình (Target, Dự kiến thi, Tuần bắt đầu, Số lượng MT, Lộ trình, Môn): người khác vừa đổi đúng ô đó thì 409, cuộn lại; người không có quyền vẫn nhận 403', thu(() => {
    const id = hvMoi(), c = one('SELECT * FROM learning_cycles WHERE student_id = ?', id);
    const doi = (p: any, moi: number, cu: number) => cy.neuChuaAiDoi(c.id, { target: moi }, { target: cu }, () => cy.reviseTarget(p, c.id, { newTarget: moi, reason: 'thử' }));
    doi(HEAD, 6.5, 7);
    const e = loi(() => doi(HEAD, 8, 7));
    assert(e?.status === 409 && e.message.includes('6.5'), `Target: ${e?.message}`);
    bang(one('SELECT target_score AS x FROM learning_cycles WHERE id = ?', c.id).x, 6.5, 'Target còn bản người trước');
    assert(loi(() => doi(P.bcManager, 8, 7))?.status === 403, 'không quyền phải 403');
    cy.neuChuaAiDoi(c.id, { examDate: '2027-06-10' }, { examDate: c.exam_date ?? c.exam_month }, () => cy.updateCycle(HEAD, c.id, { examDate: '2027-06-10' }));
    assert(loi(() => cy.neuChuaAiDoi(c.id, { examDate: '2027-07-10' }, { examDate: c.exam_date ?? c.exam_month }, () => cy.updateCycle(HEAD, c.id, { examDate: '2027-07-10' })))?.message.includes('10/06/27'), 'Dự kiến thi');
    bang(one('SELECT exam_date AS x FROM learning_cycles WHERE id = ?', c.id).x, '2027-06-10', 'Dự kiến thi còn bản người trước');
  }));
  check('D61-84g · Thông tin lớp, lịch lớp, tài khoản, hồ sơ cá nhân: ô không đổi thì giữ bản người khác vừa lưu, cùng một ô thì 409', thu(() => {
    const lop = one(`SELECT id, note FROM classes WHERE code = 'MB FT 101'`);
    ttl.capNhatThongTinLop(HEAD, lop.id, { note: 'Một', cu: { note: lop.note } });
    ttl.capNhatThongTinLop(HEAD, lop.id, { so: '991', note: lop.note, cu: { so: '101', note: lop.note } });
    bang(one('SELECT code, note FROM classes WHERE id = ?', lop.id), { code: 'MB FT 991', note: 'Một' }, 'lớp');
    assert(loi(() => ttl.capNhatThongTinLop(HEAD, lop.id, { so: '992', cu: { so: '101' } }))?.status === 409, 'số lớp');
    const th = one(`SELECT id, progress_week_override AS g, final_week_override AS c, start_period_id AS k FROM classes WHERE programme_code NOT IN ('FT') AND tuan_giua_khoa IS NOT NULL AND tuan_cuoi_khoa > 6 AND status = 'active' AND moc_lap IS NULL AND branch_id = (SELECT branch_id FROM classes WHERE id = ?) LIMIT 1`, lop.id);
    {
      const cu = { startPeriodId: th.k, progressWeek: th.g, finalWeek: th.c }, g0 = lich.classProgress(th.id);
      lich.setClassProgress(HEAD, th.id, { ...cu, progressWeek: g0.progressWeek - 1, cu });
      lich.setClassProgress(HEAD, th.id, { ...cu, finalWeek: g0.finalWeek - 1, cu });
      const s = one('SELECT progress_week_override AS g, final_week_override AS c FROM classes WHERE id = ?', th.id);
      bang([s.g, s.c], [g0.progressWeek - 1, g0.finalWeek - 1], 'hai mốc');
      assert(loi(() => lich.setClassProgress(HEAD, th.id, { ...cu, progressWeek: 2, cu }))?.status === 409, 'mốc giữa khoá');
    }
    const u = one('SELECT full_name, phone, email FROM users WHERE id = ?', GVCN.userId);
    accounts.updateProfile(GVCN, { phone: '0912345678', cu: { phone: u.phone } });
    accounts.adminUpdateAccount(ADMIN, GVCN.userId, { fullName: 'Ten QT', phone: u.phone, cu: { fullName: u.full_name, phone: u.phone } });
    const s = one('SELECT full_name, phone FROM users WHERE id = ?', GVCN.userId);
    bang([s.full_name, s.phone], ['Ten QT', '0912345678'], 'tài khoản');
    assert(loi(() => accounts.updateProfile(GVCN, { fullName: 'Ten Toi', cu: { fullName: u.full_name } }))?.details?.truong === 'fullName', 'hồ sơ cá nhân');
  }));

  // ---------------------------------------------------------------- ý 76 · "Việc tiếp ›" sau khi lưu
  check('D61-76 · Lưu xong, dòng xuống cuối mục Hôm nay: "Việc tiếp ›" vẫn là việc đứng dưới chỗ cũ của nó, hết mục mới sang Tuần này', () => {
    const muc = (ds: string, xong: string) => [...[...ds].filter((k) => !xong.includes(k)), ...[...ds].filter((k) => xong.includes(k))];
    const vt = new Map([...'abcdxy'].map((k, i) => [k, i]));
    const ke = (tu: string, xong: string) => {
      const ve = [...muc('abcd', xong), ...muc('xy', xong)].map((key) => ({ key, nhom: 'tat-ca', mine: true }));
      const di = d.chenTheoViTri(ve, ve.find((x) => x.key === tu), (x: any) => vt.get(x.key), xong.includes(tu));
      return d.viecTiepTheo(di, tu, (x: any) => !xong.includes(x.key), () => true)?.key ?? null;
    };
    bang([ke('b', ''), ke('b', 'b'), ke('c', 'bc'), ke('d', 'bcd'), ke('b', 'bd')], ['c', 'c', 'd', 'x', 'c'], 'việc tiếp');
    assert(web('modules/congViec/HoTroHocVienTab.tsx').includes('vt, !!chon && xong.has(chon.key))'), 'trang Công việc chưa tính từ chỗ cũ');
  });

  // ---------------------------------------------------------------- ý 77 · tên dòng chấm nhiều lượt
  check('D61-77 · Dòng chấm một lớp nhiều lượt MT: dòng, đầu panel, tin cùng ghi đủ các lượt theo thứ tự số; dòng gộp hai kỹ năng không còn "MT" trống số', () => {
    const it = (o: any) => ({ key: 'score:1', group: 'score', kind: 'mock', classCode: 'MB FT 101', studentId: null, studentName: 'Lớp', tieuDe: 'Nhập điểm Listening', contextLabel: 'W4 DEC', luot: 'mt:5', attemptNo: 5, ...o });
    const a = it({ luotNhan: 'MT1, MT4, MT5' }), b = it({ key: 'score:2', tieuDe: 'Nhập điểm Reading', luotNhan: 'MT4, MT10', attemptNo: 4, luot: 'mt:4' }), c = it({ key: 'score:3', luotNhan: 'MT5' });
    const dau = (x: any) => d.tenViecDu(x).dau;
    bang([dau(a), dau(c), dau({ ...a, con: [a, b] }), dau({ ...a, con: [c, c] })], ['MT1, MT4, MT5', 'MT5', 'MT1, MT4, MT5, MT10', 'MT5'], 'dòng');
    bang(d.tenTinDong(a), 'Chấm Test · MT1, MT4, MT5 · W4 DEC · Listening · MB FT 101', 'tin');
    assert(web('modules/congViec/PanelNhapDiemTuan.tsx').includes('tenViecDu(it).dau ?? demBai?.mt'), 'đầu panel đọc cùng hàm');
  });

  // ---------------------------------------------------------------- ý 78, 79 · dòng Công việc
  check('D61-78 · Đổi người trong panel hay trên dòng khi panel đang mở: danh sách đọc lại ngay (một chỗ: `BaoDaGiao`)', () => {
    const tab = web('modules/congViec/HoTroHocVienTab.tsx'), o = web('modules/congViec/OPtGhiDe.tsx');
    assert(/giaoDi\.current\.set\(chon\.key, chon\); reload\(\);/.test(tab) && /BaoDaGiao\.Provider value=\{viec \? reload : null\}/.test(tab), 'trang Công việc');
    bang(o.match(/baoDaGiao\?\.\(\)/g)?.length, 3, 'đổi, Hoàn tác, người khác vừa đổi (K2-L11)');
  });
  check('D61-79 · Dòng chấm hai kỹ năng của một HV ghi tên; Đã xong: Xác nhận PA, Thêm PA ghi lượt, tuần, kỹ năng như Mô tả Case', thu(() => {
    assert(web('modules/congViec/DanhSachViec.tsx').includes('(!diem || it.con![0].studentId !== null)'), 'dòng chấm một HV');
    const c = one(`SELECT sc.id, s.branch_id AS cn, a.attempt_no AS lan FROM sos_cases sc JOIN students s ON s.id = sc.student_id JOIN assessment_attempts a ON a.id = sc.attempt_id JOIN classes l ON l.id = a.class_id AND l.branch_id = s.branch_id
      WHERE sc.topic = 'reading' AND a.kind = 'mock' AND sc.owner_user_id IS NOT NULL AND EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.preset = 1 AND iv.kind != 'bo_tro') ORDER BY sc.id LIMIT 1`);
    assert(c, 'mẫu thiếu Case');
    conn.prepare('UPDATE case_interventions SET confirmed_at = ? WHERE case_id = ? AND preset = 1').run(`${TODAY}T03:00:00.000Z`, c.id);
    conn.prepare('UPDATE sos_cases SET han_xac_nhan = ? WHERE id = ?').run(TODAY, c.id); xoaNho();
    const x = [...xongSvc.viecXongCn({ cns: [c.cn], khung: 'ft', tu: addDays(TODAY, -30), cuoi: addDays(TODAY, 30), homNay: '2099-12-31' }).values()].flat().find((v: any) => v.key === `xnpa-case:${c.id}`) as any;
    bang([x?.contextLabel, x?.kyNang], [`MT${c.lan}`, ['R']], 'Xác nhận PA');
  }));

  // ---------------------------------------------------------------- ý 82 · một việc một mã MT
  check('D61-82 · Case mở từ MT1, MT2 chưa đạt tiếp: khối Công việc ở hồ sơ HV ghi MT2, như Công việc và panel', () => {
    const cs = { id: 999001, status: 'open', ownerId: HEAD.userId, plans: [], sos: { awaitingCause: true, dueOn: TODAY }, luot: { dot: 'MT2' },
      attempts: [{ attemptNo: 1, attemptKind: 'mock', week: '2026-07-06', tenBai: null }, { attemptNo: 2, attemptKind: 'mock', week: '2026-08-03', tenBai: null }] };
    const sid = one(`SELECT e.student_id AS id FROM enrollments e WHERE e.class_id = ? AND e.status = 'active' ORDER BY e.student_id LIMIT 1`, classId('MB FT 101')).id;
    const doc = (c: any) => { xoaNho(); const v = viecHv.viecCuaHocVien(HEAD, sid, { rows: [{ label: 'Speaking', category: 'speaking', cases: [c] }] }, { trangThaiEm: 'active', lopId: classId('MB FT 101'), chuongTrinh: null, yThuc: null, miniTest: null, dai: null } as any);
      return [...v.cuaBan, ...v.nguoiKhac].find((x: any) => x.key === 'cause:999001')?.goc; };
    bang(doc(cs), { contextLabel: 'MT2', tuanThi: '2026-08-03', kyNang: ['S'] }, 'hai lượt');
    bang(doc({ ...cs, luot: null }), { contextLabel: 'MT1', tuanThi: '2026-07-06', kyNang: ['S'] }, 'không biết lượt');
  });

  // ---------------------------------------------------------------- ý 87, 88, 89 · số SOS và Case ở Danh sách
  const sosSvc: any = await import('../classes/hocVienSos.ts');
  check('D61-87 · Danh sách: Admin đếm SOS cùng tập với Head (cả HV lớp thường), kèm dấu tạm; góc Đang SOS vẫn không mở cho Admin', thu(() => {
    const ad = loadPrincipal((accounts.createAccount(ADMIN, { email: `dot61f.admin${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot61f', fullName: 'Admin Dot Sau Mot F', roles: [{ role: 'office_admin', branches: ['MB'] }] }) as any).userId); xoaNho();
    const f = { phamVi: 'chi-nhanh', branchId: one("SELECT id FROM branches WHERE code = 'MB'").id };
    const cua = (p: any) => { xoaNho(); return sosSvc.demSos(p, f).rows.map((r: any) => [r.studentId, r.sosLevel, r.tam]); };
    const head = cua(HEAD);
    assert(head.length > 2, 'mẫu thiếu HV SOS');
    bang(cua(ad), head, 'Admin khác Head');
    assert(loi(() => sosSvc.dangSos(ad, f))?.status === 403, 'Admin mở được Đang SOS');
  }));
  check('D61-88 · Đang SOS: Case còn mở từ MT trước của kỹ năng đang SOS vẫn được đếm; Case của kỹ năng khác, Case đã xong, Case tạm thì không', thu(() => {
    const f = { phamVi: 'chi-nhanh', branchId: one("SELECT id FROM branches WHERE code = 'MB'").id };
    const doc = (sid?: number) => { xoaNho(); const r = sosSvc.dangSos(HEAD, f).rows; return sid ? r.find((x: any) => x.studentId === sid) : r; };
    const r0 = doc().find((x: any) => x.ft && !x.tam && x.cases.some((c: any) => !c.done && x.kyNang.includes(c.topic)));
    assert(r0, 'mẫu thiếu HV SOS có Case');
    const c = r0.cases.find((x: any) => !x.done && r0.kyNang.includes(x.topic));
    /* Case mở từ lượt trước: gắn lượt khác của chính HV, không có mốc trượt lại ở lượt này. */
    const cu = one('SELECT id FROM assessment_attempts WHERE student_id = ? AND id != ? ORDER BY id LIMIT 1', r0.studentId, r0.attemptId)?.id ?? null;
    conn.prepare('UPDATE sos_cases SET attempt_id = ? WHERE id = ?').run(cu, c.id);
    conn.prepare("DELETE FROM case_milestones WHERE case_id = ? AND attempt_id = ?").run(c.id, r0.attemptId);
    const co = () => doc(r0.studentId).cases.some((x: any) => x.id === c.id);
    assert(co(), 'mất Case mở từ lượt trước');
    conn.prepare('UPDATE sos_cases SET tam = 1 WHERE id = ?').run(c.id); assert(!co(), 'Case tạm vào số đếm');
    conn.prepare("UPDATE sos_cases SET tam = 0, status = 'done' WHERE id = ?").run(c.id); assert(!co(), 'Case lượt trước đã xong');
  }));
  check('D61-89 · Danh sách và Đang SOS vẽ mức SOS tạm như Hồ sơ Lớp (viền đứt, chữ "tạm")', () => {
    const w = web('modules/students/DanhSachHvLop.tsx');
    bang([w.match(/tam=\{s\.tam\}/g)?.length, w.includes('<NhanS muc={r.sosLevel} tam={r.tam} />')], [2, true], 'chip');
  });

  // ---------------------------------------------------------------- ý 86 · mức SOS sau khi sửa điểm
  check('D61-86 · Sửa điểm cho một kỹ năng thành đạt, Case còn giữ: mức SOS ở Hành trình, tuyến SOS chỉ tính kỹ năng còn dưới kỳ vọng, như đầu hồ sơ', thu(() => {
    const a = one(`SELECT attempt_id AS id FROM case_signals g WHERE status = 'linked' AND expectation IS NOT NULL AND EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = g.attempt_id AND s.skill = g.skill AND s.band < g.expectation)
      GROUP BY attempt_id HAVING COUNT(*) > 1 ORDER BY attempt_id LIMIT 1`)?.id;
    assert(a, 'mẫu thiếu lượt có hai Case');
    const tin = all("SELECT id, skill, expectation AS kv FROM case_signals WHERE attempt_id = ? AND status = 'linked' ORDER BY id", a), muc = () => one(`SELECT ${chaSvc.sosLuotSql('a')} AS m FROM assessment_attempts a WHERE a.id = ?`, a).m;
    tin.forEach((x, i) => conn.prepare('UPDATE case_signals SET sos_level = ? WHERE id = ?').run(i ? 2 : 3, x.id));
    bang(muc(), 3, 'trước khi sửa điểm');
    conn.prepare('UPDATE assessment_scores SET band = ? WHERE attempt_id = ? AND skill = ?').run(tin[0].kv, a, tin[0].skill);
    bang(muc(), 2, 'sau khi sửa điểm');
  }));
}
