/**
 * PHÉP KIỂM ĐỢT 16a (N374 – N376): Công việc mỗi HV một dòng. Chỉ việc Case, việc cả lớp (Nhập điểm) và báo PH Chuyển lớp cùng lớp mới, cùng tuần vào còn chung dòng;
 * link khoá gộp cũ vẫn mở đúng việc; số ở tab không đổi. Ca chạm DB chạy trong giao dịch cuộn lại.
 */
import * as d from '../../../shared/domain/index.ts';
import { loadPrincipal } from '../permissions.ts';
import { xoaNho } from '../platform/nguCanhRequest.ts';
import { GROUP_META, myWork } from '../worklist/mywork.ts';

export async function runPrDot16aTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  console.log('\nĐợt 16a · Khoá gộp, link cũ, số đếm (N374 – N376)');

  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const v = (o: any): any => ({
    key: 'x', group: 'bao_ph_yt', urgency: 'normal', due: TODAY, studentId: 1, studentName: 'An', classId: 10, classCode: 'MB FOU 15', ownerId: 7, khung: 'thuong',
    contextLabel: null, count: null, href: '/', actionLabel: 'Mở', tieuDe: 'Việc', ...o,
  });
  const gop = (ds: any[]) => d.gopViecTheoLop(ds, (g) => g) as any[];
  const haiHv = (o: any) => gop([v({ key: 'a', ...o }), v({ key: 'b', studentId: 2, studentName: 'Bình', ...o })]);
  const cl = (o: any = {}) => ({ loaiBaoPh: 'chuyen_lop', nhomChuyenLop: { lopId: 10, ma: 'MB FOU 15', tuan: '2026-09-21', huy: false, ...o } });

  check('16a-1 · hai HV cùng lớp, cùng người, cùng hạn: chỉ nhóm Case và Nhập điểm chung dòng; mọi nhóm khác (kể cả nhóm thêm sau này) mỗi HV một dòng', () => {
    const chung = new Set(['cause', 'ghi_nhan_xet', 'xem_nx_s', 'nhan_case', 'no_plan', 'xac_nhan_pa', 'ghi_ket_qua_pa', 'mini_test', 'score']);
    const sai = [...Object.keys(GROUP_META), 'nhom_them_sau'].filter((group) => (haiHv({ group }).length === 1) !== chung.has(group));
    assert(!sai.length, `sai luật gộp: ${sai.join(', ')}`);
    const loaiSai = ['vi_pham', 'tinh_hinh', 'sos', 'meeting', 'test', 'nhac_nho', 'chuyen_lop'].filter((loaiBaoPh) => haiHv({ loaiBaoPh }).length !== 2);
    assert(!loaiSai.length, `Trao đổi với PH không kèm lớp mới phải tách: ${loaiSai.join(', ')}`);
    assert(gop([v({ key: 'mt-thi:1', group: 'missing_data' }), v({ key: 'mt-thi:2', group: 'missing_data', studentId: 2 })]).length === 2, 'MT sau ngày thi: mỗi HV một dòng');
  });

  check('16a-2 · báo PH Chuyển lớp: cùng lớp mới + cùng tuần vào → một dòng; khác tuần, khác lớp, báo huỷ, khác người giữ → dòng riêng', () => {
    assert(haiHv(cl()).length === 1, 'cùng lớp, cùng tuần: một dòng');
    assert(d.khoaGopCua(v(cl())) === 'gop:chuyen-lop:bao_ph_yt:10:u7|lchuyen_lop|t2026-09-21', `khoá: ${d.khoaGopCua(v(cl()))}`);
    const voi = (o: any) => gop([v({ key: 'a', ...cl() }), v({ key: 'b', studentId: 2, ...cl(), ...o })]).length;
    assert(voi(cl({ tuan: '2026-09-28' })) === 2, 'khác tuần');
    assert(voi({ classId: 11 }) === 2, 'khác lớp mới');
    assert(voi(cl({ huy: true })) === 2, 'một báo huỷ, một báo chuyển');
    assert(haiHv(cl({ huy: true })).length === 2, 'hai báo huỷ: mỗi HV một dòng');
    assert(voi({ ownerId: 8 }) === 2, 'khác người giữ');
  });

  /* Dựng lệnh chuyển lớp thật như prLpb0: lớp nguồn FOU tuần 8, lớp đích BE, TVV một người. */
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const TUAN = d.tuanChonDuoc(TODAY) as string[];
  const nguoiVai = (vai: string, n: number) => (conn.prepare(`SELECT DISTINCT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id
     WHERE r.key = ? AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT ?`).all(vai, MB, n) as any[]).map((r) => r.u as number);
  const [TVV, TVV2] = nguoiVai('consultant', 2);
  const GV = nguoiVai('teacher', 2);
  let seq = 0;
  const lop = (kind: string, tuan: number) => {
    seq += 1;
    const bat = d.mondayOfDate(addDays(TODAY, -7 * (tuan - 1)));
    const id = intake.createClass(P.admin, { code: `MB-D16A${seq}`, branchId: MB, kind, isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-01-01','active',?)`).run(GV[seq % 2], id, TODAY);
    return id;
  };
  const em = (lopId: number, tvv = TVV) => {
    seq += 1;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at, consultant_user_id) VALUES (?,?,?,?, 'active', ?, ?)`)
      .run(`PISA-D16A${seq}`, `Hoc vien D16A${seq}`, `hoc vien d16a${seq}`, MB, TODAY, tvv).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, lopId, TODAY, TODAY);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', ?, 'active', ?)`).run(sid, TODAY, TODAY);
    return sid;
  };
  const ra = (nguon: number, dich: number, sids: number[], tuan = TUAN[0]) => {
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: sids.map((studentId) => ({ studentId, huong: 'len_lop', toClassId: dich, tuan })) });
    assert(r.ok.length === sids.length, JSON.stringify(r.failed));
    xoaNho();
  };
  const viecCua = (sid: number) => get(`SELECT * FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo' ORDER BY id DESC LIMIT 1`, sid);
  const dongCua = (u: number, sids: number[]) => {
    xoaNho();
    return ((myWork(loadPrincipal(u), {}) as any).dong as any[]).map((x) => ({ ...x, em: (x.con ?? [x]).map((c: any) => c.studentId).filter((s: number) => sids.includes(s)) })).filter((x) => x.em.length);
  };
  /** 5 HV: a, b cùng tuần · c tuần sau · e, f đã báo rồi huỷ lệnh. */
  const dungChuyen = () => {
    const nguon = lop('FOU', 8), dich = lop('BE', 1);
    const [a, b, c, e, f] = [1, 2, 3, 4, 5].map(() => em(nguon));
    ra(nguon, dich, [a, b, e, f]); ra(nguon, dich, [c], TUAN[1]);
    for (const s of [e, f]) {
      bp.ghiKetQuaBaoPh(loadPrincipal(TVV), { viecIds: [viecCua(s).id], ketQua: 'da_bao', ghiChu: 'Đã báo PH lớp mới' });
      lenh.huyLenh(P.mbManager, get('SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', s).id, null);
    }
    xoaNho();
    return { dich, a, b, c, e, f, tat: [a, b, c, e, f] };
  };

  check('16a-3 · Công việc của TVV: 2 HV vào cùng tuần một dòng, HV tuần khác và 2 HV báo huỷ mỗi HV một dòng', thu(() => {
    const x = dungChuyen();
    assert(viecCua(x.e).lenh_mau === 'huy', 'dựng: việc báo huỷ');
    const ds = dongCua(TVV, x.tat);
    assert(ds.length === 4 && ds.some((g) => g.em.sort().join() === [x.a, x.b].sort().join()), `dòng: ${JSON.stringify(ds.map((g) => [g.key, g.em]))}`);
    const ha = ds.find((g) => g.em.includes(x.c)).nhomChuyenLop;
    assert(ha.tuan === d.mondayOfDate(TUAN[1]) && ha.huy === false && ds.find((g) => g.em.includes(x.e)).nhomChuyenLop.huy === true, JSON.stringify(ha));
  }));

  check('16a-4 · việc Chuyển lớp ĐƯỢC GIAO gộp cùng luật với việc theo luật', thu(() => {
    const x = dungChuyen();
    const theoLuat = dongCua(TVV, x.tat).map((g) => [g.group, g.classId, g.em.sort().join(), JSON.stringify(g.nhomChuyenLop)].join('|')).sort();
    for (const s of x.tat) gv.doiPhuTrach(P.mbManager, 'bao_ph', viecCua(s).id, { userId: TVV2, phuTrachCu: null });
    const giao = dongCua(TVV2, x.tat).map((g) => [g.group, g.classId, g.em.sort().join(), JSON.stringify(g.nhomChuyenLop)].join('|')).sort();
    assert(giao.length === 4 && giao.join('\n') === theoLuat.join('\n'), `theo luật:\n${theoLuat.join('\n')}\nđược giao:\n${giao.join('\n')}`);
  }));
}
