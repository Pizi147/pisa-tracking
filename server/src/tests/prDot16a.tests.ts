/**
 * PHÉP KIỂM ĐỢT 16a (N374): Công việc mỗi HV một dòng. Chỉ việc Case, việc cả lớp (Nhập điểm) và báo PH Chuyển lớp cùng lớp mới, cùng tuần vào còn chung dòng;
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
  const moViec: any = await import('../worklist/moViec.ts');
  const accounts: any = await import('../platform/accounts.ts');
  console.log('\nĐợt 16a · Khoá gộp, link cũ, số đếm (N374)');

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

  check('16a-2 · báo PH Chuyển lớp: cùng lớp mới, cùng hạn → một dòng, kể cả khác tuần vào (Đợt 39a-3); khác hạn (N604), khác lớp, báo huỷ, khác người giữ → dòng riêng', () => {
    assert(haiHv(cl()).length === 1, 'cùng lớp, cùng tuần: một dòng');
    assert(d.khoaGopCua(v(cl())) === `gop:chuyen-lop:bao_ph_yt:10:u7|lchuyen_lop|h${TODAY}`, `khoá: ${d.khoaGopCua(v(cl()))}`);
    const voi = (o: any) => gop([v({ key: 'a', ...cl() }), v({ key: 'b', studentId: 2, ...cl(), ...o })]).length;
    assert(voi(cl({ tuan: '2026-09-28' })) === 1, 'khác tuần');
    assert(voi({ due: '2030-01-01' }) === 2, 'khác hạn');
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

  check('16a-3 · Công việc của TVV: HV cùng lớp mới, cùng hạn một dòng; HV vào tuần sau khác hạn là dòng riêng (N604); 2 HV báo huỷ mỗi HV một dòng', thu(() => {
    const x = dungChuyen();
    assert(viecCua(x.e).lenh_mau === 'huy', 'dựng: việc báo huỷ');
    const ds = dongCua(TVV, x.tat);
    const nhom = ds.find((g) => g.em.includes(x.c));
    assert(ds.length === 4 && nhom.em.join() === `${x.c}` && ds.find((g) => g.em.includes(x.a)).em.sort().join() === [x.a, x.b].sort().join(), `dòng: ${JSON.stringify(ds.map((g) => [g.key, g.em]))}`);
    const ha = nhom.nhomChuyenLop;
    assert(ha.tuan === d.mondayOfDate(TUAN[1]) && ha.huy === false && ds.find((g) => g.em.includes(x.e)).nhomChuyenLop.huy === true, JSON.stringify(ha));
  }));

  check('16a-4 · việc Chuyển lớp ĐƯỢC GIAO gộp cùng luật với việc theo luật', thu(() => {
    const x = dungChuyen();
    const theoLuat = dongCua(TVV, x.tat).map((g) => [g.group, g.classId, g.em.sort().join(), JSON.stringify(g.nhomChuyenLop)].join('|')).sort();
    for (const s of x.tat) gv.doiPhuTrach(P.mbManager, 'bao_ph', viecCua(s).id, { userId: TVV2, phuTrachCu: null });
    const giao = dongCua(TVV2, x.tat).map((g) => [g.group, g.classId, g.em.sort().join(), JSON.stringify(g.nhomChuyenLop)].join('|')).sort();
    assert(giao.length === 4 && giao.join('\n') === theoLuat.join('\n'), `theo luật:\n${theoLuat.join('\n')}\nđược giao:\n${giao.join('\n')}`);
  }));

  /* ---------------------------------------------------------------- link khoá gộp cũ */
  const { moViecTheoKhoa, timDongTheoKhoa } = moViec;
  const KHOA_CU: [string, any][] = [
    ['gop:bao-ph:bao_ph_yt:10:u7|lvi_pham', { group: 'bao_ph_yt', loaiBaoPh: 'vi_pham' }], ['gop:bao-ph:phoi_hop_tvv:10:u7|lmeeting', { group: 'phoi_hop_tvv', loaiBaoPh: 'meeting' }],
    ['gop:phoi-hop:phoi_hop_sos:10:u7', { group: 'phoi_hop_sos' }], ['gop:vi-pham:yt_xu_ly:10:u7', { group: 'yt_xu_ly' }], ['gop:vi-pham:yt_tra_lai:10:u7', { group: 'yt_tra_lai' }],
    ['gop:bao-ph:yt_hoi_tinh_hinh:10:u7', { group: 'yt_hoi_tinh_hinh' }], ['gop:thi-that:thi-that:10:u7', { group: 'thi_that' }], ['gop:thi-that:thi-that:10:u7', { group: 'buoc_tiep' }],
    ['gop:lich-mt:missing_data:10:u7', { group: 'missing_data' }], ['gop:phan-cong:no_owner:10:u7', { group: 'no_owner' }],
  ];

  check('16a-5 · link dòng gộp gửi trước Đợt 16: mỗi nhóm đã tách mở đúng HV gấp nhất của nhóm, đúng người giữ; nhóm / lớp / người khác không khớp', () => {
    for (const [khoa, o] of KHOA_CU) {
      const ds = gop([v({ key: 'khac-nguoi', ...o, ownerId: 8, due: '2026-01-01' }), v({ key: 'khac-lop', ...o, classId: 11, due: '2026-01-01' }),
        v({ key: 'sau', ...o, due: '2026-12-30' }), v({ key: 'gap', ...o, studentId: 2, due: '2026-12-01' })]);
      assert(timDongTheoKhoa(ds, khoa)?.key === 'gap', `${khoa} → ${timDongTheoKhoa(ds, khoa)?.key}`);
    }
    const mt = gop([v({ key: 'moc:1', group: 'missing_data', due: '2026-01-01' }), v({ key: 'mt-thi:2', group: 'missing_data', studentId: 2 })]);
    assert(timDongTheoKhoa(mt, 'gop:mt-thi:missing_data:10:u7|mt-thi')?.key === 'mt-thi:2', 'MT sau ngày thi');
    assert(timDongTheoKhoa(mt, 'gop:mt-thi:missing_data:10:u8|mt-thi') === undefined, 'khác người: không khớp');
  });

  check('16a-6 · mọi link Chuyển lớp cũ (không tuần, có tuần, cả việc được giao) mở đúng dòng của lớp mới; link Case trước N332 vẫn mở', () => {
    const ds = gop([v({ key: 'a', ...cl(), due: '2026-12-01' }), v({ key: 'b', studentId: 2, ...cl(), due: '2026-12-01' }), v({ key: 'c', studentId: 3, ...cl({ tuan: '2026-09-28' }), due: '2026-12-09' })]);
    const cu = 'gop:chuyen-lop:bao_ph_yt:10:u7|lchuyen_lop', t1 = `${cu}|h2026-12-01`;   // N604: HV khác hạn (c) là dòng riêng
    assert(ds.length === 2 && ds[0].key === t1 && ds[1].key === 'c', `dựng: ${ds.map((x) => x.key).join()}`);
    for (const k of ['gop:chuyen-lop:bao_ph_yt:10:u7|lchuyen_lop', 'gop:bao-ph:bao_ph_yt:10:u7|lchuyen_lop', `${cu}|t2026-09-21`, `${cu}|t2026-09-28`, `${cu}|h2026-11-01`]) assert(timDongTheoKhoa(ds, k)?.key === t1, `${k} → ${timDongTheoKhoa(ds, k)?.key}`);
    assert(timDongTheoKhoa(ds, 'b')?.key === 'b', 'khoá việc của một HV trong dòng gộp');
    const ca = gop([v({ key: 'r', group: 'cause', kyNang: ['R'], due: '2026-12-02' }), v({ key: 'l', group: 'cause', studentId: 2, kyNang: ['L'], due: '2026-12-01' })]);
    assert(timDongTheoKhoa(ca, 'gop:mo-ta:case:10:u7')?.key === 'l' && timDongTheoKhoa(ca, 'gop:mo-ta:case:10:u7|vcause|kR|m|p')?.key === 'r', 'link Case: khoá đúng thắng khoá cũ');
  });

  check('16a-7 · dữ liệu thật: Head mở link gộp cũ của người khác ra đúng một việc của nhóm; TVV mở link của mình; GV ngoài phạm vi vẫn bị chặn', thu(() => {
    const x = dungChuyen();
    const khoa = `gop:chuyen-lop:bao_ph_yt:${x.dich}:u${TVV}|lchuyen_lop`;
    for (const p of [P.mbManager, loadPrincipal(TVV)]) {
      xoaNho();
      const r: any = moViecTheoKhoa(p, khoa);
      assert(r.ownerId === TVV && r.classId === x.dich, `${r.key} · ${r.ownerId}`);
    }
    xoaNho();
    const theo = new Map<string, any[]>(), dongNay = (myWork(P.mbManager, { nguoi: 'tat-ca', tachCuaToi: true, timLink: true } as any) as any).dong as any[];
    for (const it of dongNay) {
      const k = it.con ? null : (d as any).khoaGopTruocDot16(it);
      if (k && !d.khoaGopCua(it) && it.ownerId) (theo.get(k) ?? theo.set(k, []).get(k)!).push(it);
    }
    const tach = [...theo].filter(([k, ds]) => ds.length > 1 && !dongNay.some((x) => x.key === k));   // khoá trùng đúng một dòng gộp hôm nay thì mở dòng đó
    assert(tach.length > 0, 'dữ liệu mẫu cần nhóm đã tách');
    for (const [k, ds] of tach) { xoaNho(); const r: any = moViecTheoKhoa(P.mbManager, k); assert(r.key === ds[0].key && r.ownerId === ds[0].ownerId, `${k}: ${r.key} ≠ ${ds[0].key}`); }
    const gvNgoai = loadPrincipal(accounts.createAccount(P.admin, { email: `d16a.gv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d16a-gv', fullName: 'D16A GV', roles: [{ role: 'teacher', branches: ['BC'] }] }).userId as number);
    for (const k of [khoa, tach[0][0]]) { xoaNho(); let ma = 0; try { moViecTheoKhoa(gvNgoai, k); } catch (e: any) { ma = e.status; } assert(ma === 403, `${k}: GV ngoài phạm vi ${ma}`); }
  }));

  /* ---------------------------------------------------------------- số đếm */
  check('16a-8 · mọi người có việc: số ở tab = số dòng (dòng Chuyển lớp n HV đếm n); không mất, không lặp việc; HV cùng lớp, cùng hạn đứng liền trong mục', thu(() => {
    const x = dungChuyen();
    let nhieu = 0;
    for (const u of [...new Set([TVV, P.coreTeacher.userId, ...(conn.prepare(`SELECT DISTINCT user_id u FROM user_roles WHERE status = 'active'`).all() as any[]).map((r) => r.u as number)])]) {
      xoaNho();
      const w = myWork(loadPrincipal(u), {}) as any, dong = w.dong as any[];
      assert(dong.flatMap((y) => d.laCuaDong(y)).map((y: any) => y.key).sort().join() === (w.items as any[]).map((y) => y.key).sort().join(), `người ${u}: mất / lặp việc`);
      const dem = (ds: any[]) => ds.reduce((m: Record<string, number>, y) => { if (!d.laViecChamCheo(y)) m[d.tabCuaViec(y)] = (m[d.tabCuaViec(y)] ?? 0) + (!y.con ? 1 : y.nhomChuyenLop ? y.con.length : d.donViDem([y]).length); return m; }, {});
      const nhin = d.dongNhinThay(dong);
      /* Dòng gộp Case (FT nhiều đợt SOS khác tuần) đếm theo `khoaDemCu` như trước Đợt 16: có thể > 1. */
      const la = nhin.filter((y: any) => y.con && !d.laChaSos(y) && !y.nhomChuyenLop && y.group !== 'score' && !y.key.includes(':case:'));
      assert(la.length === 0, `người ${u}: còn gộp ${la.map((y: any) => y.key).join()}`);
      const so = dem(d.donViDem(dong)), thay = dem(nhin);
      assert(JSON.stringify(so, Object.keys(so).sort()) === JSON.stringify(thay, Object.keys(thay).sort()), `người ${u}: tab ${JSON.stringify(so)} ≠ dòng ${JSON.stringify(thay)}`);
      for (const m of d.chiaMucTab(nhin)) {
        const da = new Set<string>(); let truoc = '';
        for (const y of m.items as any[]) { const k = `${d.laKhan(y)}|${y.urgency}|${y.classId}|${y.due}`; assert(k === truoc || !da.has(k), `người ${u} · ${m.key}: ${k} không đứng liền`); da.add(k); truoc = k; }
      }
      nhieu += dong.filter((y) => y.nhomChuyenLop && y.con).length;
    }
    assert(nhieu >= 1, 'cần một dòng Chuyển lớp nhiều HV');
    assert(d.donViDem(dongCua(TVV, x.tat)).length === 5, 'Chuyển lớp: 4 dòng, đếm 5 HV');
  }));
}
