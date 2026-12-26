/**
 * Đợt 46: lỗi có sẵn quanh Công việc. Tệp chạy trên DB riêng, mỗi ca trong giao dịch cuộn lại; phần web soi hàm thuần và nguồn.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot46Tests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, TODAY, P, addDays } = t as any;
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const giao: any = await import('../worklist/giaoViec.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { createApp } = await import('../app.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐỢT 46 — lỗi còn lại quanh Công việc');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const them = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const ma = (fn: () => unknown): number => { try { fn(); return 0; } catch (e: any) { return e?.status ?? -1; } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const cn = (code: string) => one('SELECT id FROM branches WHERE code = ?', code).id as number;
  const MB = cn('MB'), CP = cn('CP'), QL = P.mbManager, NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string;
  let so = 0;
  const lop = (b = MB) => { const start = addDays(T2, -70); return intake.createClass(P.admin, { code: `${b === MB ? 'MB' : 'CP'} D46-${++so}`, branchId: b, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number; };
  const viecCua = (p: any) => { xoaNho(); return mywork.myWork(p, { nguoi: 'tat-ca' }).items as any[]; };

  // ---------------------------------------------------------------- Ý 1, 2: việc `moc:` "Xếp lịch MTn"
  /** PA theo quy chế "đến MT kế" ở MB FT 101 mà lộ trình thiếu MT (như D36a-7) → việc `moc:`. */
  const dungMoc = () => {
    const iv = one(`SELECT iv.id, a.cycle_id cy, a.attempt_no n, a.student_id sid, s.full_name ten FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN assessment_attempts a ON a.id = sc.attempt_id
      JOIN students s ON s.id = a.student_id JOIN learning_cycles lc ON lc.id = a.cycle_id AND lc.status = 'active' JOIN classes c ON c.id = a.class_id
      WHERE iv.preset = 1 AND iv.status = 'started' AND sc.status != 'done' AND c.code = 'MB FT 101' ORDER BY iv.id LIMIT 1`);
    assert(iv, 'bộ thử thiếu PA quy chế đang chạy ở MB FT 101');
    conn.prepare(`UPDATE case_interventions SET moc_quy_che = 'until_next_mt', followup_due = NULL WHERE id = ?`).run(iv.id);
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE cycle_id = ? AND attempt_no > ?`).run(iv.cy, iv.n);
    conn.prepare('UPDATE learning_cycles SET so_mt = 20 WHERE id = ?').run(iv.cy);
    return { ...iv, key: `moc:${iv.id}` } as { id: number; cy: number; n: number; sid: number; ten: string; key: string };
  };
  const doiLop = (sid: number, lopMoi: number | null) => {
    conn.prepare(`UPDATE enrollments SET status = 'ended', ended_at = ? WHERE student_id = ? AND status = 'active'`).run(TODAY, sid);
    if (!lopMoi) return;
    them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, lopMoi, TODAY, NOW);
    conn.prepare('UPDATE students SET branch_id = (SELECT branch_id FROM classes WHERE id = ?) WHERE id = ?').run(lopMoi, sid);   // như `luatLoTrinh.ts` khi đổi chi nhánh
  };
  const dongMoc = (p: any, key: string) => viecCua(p).find((x) => x.key === key);

  check('D46-1 · HV đổi chi nhánh khi PA chờ MT kế → "Xếp lịch MTn" sang Head của lớp đang học (Công việc, panel, Bỏ qua); Head cũ hết', thu(() => {
    const v = dungMoc(), L = lop(CP);
    const cu = dongMoc(QL, v.key);
    assert(cu?.mine && cu.classCode === 'MB FT 101', `trước khi đổi: ${JSON.stringify(cu)}`);
    doiLop(v.sid, L);
    const moi = dongMoc(P.cpManager, v.key);
    assert(!dongMoc(QL, v.key), 'Head chi nhánh cũ vẫn giữ');
    assert(moi?.mine && moi.ownerId === headCua(CP) && moi.classId === L, `Head mới: ${JSON.stringify(moi)}`);
    xoaNho();
    assert(giao.xemGiaoViec(P.cpManager, 'xep_lich_mt', v.id).phuTrach.some((x: any) => x.id === headCua(CP)), 'panel chưa ở Head mới');
    assert(ma(() => { xoaNho(); mywork.boQuaViec(QL, v.key, true); }) === 403, 'Head cũ vẫn Bỏ qua được');
    mywork.boQuaViec(P.cpManager, v.key, true);
    assert(!dongMoc(P.cpManager, v.key), 'Head mới Bỏ qua không được');
  }));

  check('D46-2 · cùng chi nhánh: việc ở Head cũ, lớp ghi là lớp HV đang học (Đợt 39a-3); không còn lớp đang học thì ghi lớp của MT', thu(() => {
    const v = dungMoc(), L = lop();
    for (const [ten, l, id] of [['đổi lớp cùng chi nhánh', L, L], ['không còn lớp', null, one("SELECT id FROM classes WHERE code = 'MB FT 101'").id]] as [string, number | null, number][]) {
      doiLop(v.sid, l);
      const x = dongMoc(QL, v.key);
      assert(x?.mine && x.classId === id && x.classCode === one('SELECT code FROM classes WHERE id = ?', id).code && !dongMoc(P.cpManager, v.key), `${ten}: ${JSON.stringify(x)}`);
    }
  }));

  check('D46-3 · tên việc "Xếp lịch MTn · Tên HV" (cùng khuôn việc HV thiếu MT), mẩu phụ không lặp tên', thu(() => {
    const v = dungMoc(), x = dongMoc(QL, v.key);
    assert(x?.tieuDe === `Xếp lịch MT${v.n + 1} · ${v.ten}` && x.phu === `Xếp lịch MT${v.n + 1}`, JSON.stringify([x?.tieuDe, x?.phu]));
    mywork.boQuaViec(QL, v.key, true); xoaNho();
    assert(mywork.myWork(QL, { nguoi: 'tat-ca' }).daBoQua.some((b: any) => b.key === v.key && b.tieuDe === x.tieuDe), 'mục Đã bỏ qua khác tên');
  }));

  // ---------------------------------------------------------------- Ý 9: bước báo PH của HV chưa có TVV
  const nguoi = (role: string) => accounts.createAccount(P.admin, { email: `d46.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d46', fullName: `Thử D46 ${so}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  /** Chi nhánh không có Lead TVV → Head giữ việc của HV chưa có TVV. */
  const boLead = () => { conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE branch_id = ? AND role_id = (SELECT id FROM roles WHERE key = 'lead_consultant')`).run(MB); xoaNho(); };
  const em = (LOP: number, tvv: number | null = null) => {
    const sid = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at, consultant_user_id) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D46-${++so}`, `Học viên D46 ${so}`, `hoc vien d46 ${so}`, MB, NOW, tvv);
    them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, LOP, addDays(T2, -70), NOW);
    return sid;
  };
  const viec = (o: Record<string, unknown>) => {
    const cot = { nhan: 'Report 1', han: addDays(TODAY, 3), trang_thai: 'mo', tao_luc: NOW, ...o };
    return them(`INSERT INTO viec_bao_ph (${Object.keys(cot).join(', ')}) VALUES (${Object.keys(cot).map(() => '?').join(', ')})`, ...Object.values(cot));
  };
  const viPham = (LOP: number, sid: number, o: Record<string, unknown> = {}) => {
    const mid = them(`INSERT INTO discipline_measures (student_id, class_id, kind, status, performed_on, created_at, created_by) VALUES (?,?, 'report_1', 'done', ?, ?, ?)`, sid, LOP, TODAY, NOW, QL.userId);
    return { mid, id: viec({ student_id: sid, measure_id: mid, ...o }) };
  };
  const HEAD = headCua(MB)!, tenHead = one('SELECT full_name t FROM users WHERE id = ?', HEAD).t as string;
  const xem = (u: number, loai: string, khoa: number) => { xoaNho(); return tuyen.dungTuyen(loadPrincipal(u), { loai, khoa: String(khoa) }); };
  const buocPh = (x: any) => x.buoc.filter((b: any) => String(b.khoa).startsWith('bao_ph'));
  const gon = (b: any) => [b.ten, b.nguoi, b.laToi].join(' | ');

  check('D46-4 · HV chưa có TVV, Head giữ việc: Tuyến ghi "TVV trao đổi với PH · Chưa có TVV"; TVV nghỉ ghi "TVV đã nghỉ"; Head vẫn đọc và mở được bước', thu(() => {
    boLead();
    const L = lop(), a = viPham(L, em(L)), nghi = nguoi('consultant'), b = viPham(L, em(L, nghi));
    conn.prepare(`UPDATE users SET status = 'deleted' WHERE id = ?`).run(nghi);
    for (const [v, ten] of [[a, 'Chưa có TVV'], [b, 'TVV đã nghỉ']] as [typeof a, string][]) {
      const x = xem(HEAD, 'vi_pham', v.mid), [ph, ...du] = buocPh(x);
      assert(!du.length && gon(ph) === `TVV trao đổi với PH | ${ten} | false`, `${ten}: ${JSON.stringify(x.buoc.map(gon))}`);
      assert(ph.viec?.id === v.id && x.dangO?.nguoi === ten && !x.dangO.laToi && x.dangO.ten === ph.ten, `bước đang ở: ${JSON.stringify(x.dangO)}`);
    }
  }));

  check('D46-5 · như cũ: Head được giao tay (Bạn), Lead TVV giữ, TVV của HV, việc Head đã báo xong (tên Head)', thu(() => {
    boLead();
    const L = lop(), TVV = nguoi('consultant'), LEAD = nguoi('lead_consultant');
    const tay = viPham(L, em(L), { phu_trach_id: HEAD, giao_boi: HEAD, giao_luc: NOW }), lead = viPham(L, em(L), { nguoi_luat: LEAD }), co = viPham(L, em(L, TVV)), xong = viPham(L, em(L), { trang_thai: 'xong' });
    them(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'da_bao', ?, 'Đã gọi', ?, ?)`, xong.id, TODAY, HEAD, NOW);
    const ten = (u: number) => one('SELECT full_name t FROM users WHERE id = ?', u).t as string;
    for (const [v, mong] of [[tay, `TVV trao đổi với PH | ${tenHead} | true`], [lead, `Lead TVV trao đổi với PH | ${ten(LEAD)} | false`], [co, `TVV trao đổi với PH | ${ten(TVV)} | false`], [xong, `TVV trao đổi với PH | ${tenHead} | true`]] as [typeof tay, string][])
      assert(buocPh(xem(HEAD, 'vi_pham', v.mid)).map(gon).join() === mong, `${mong}: ${JSON.stringify(buocPh(xem(HEAD, 'vi_pham', v.mid)).map(gon))}`);
  }));

  check('D46-6 · tuyến cả lô Chuyển lớp: HV chưa có TVV đứng một bước riêng, không trộn với HV Head tự nhận', thu(() => {
    boLead();
    const L = lop(), M = lop();
    const lenh = (sid: number) => them(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, tao_luc) VALUES (?,?,?, 'chuyen_lop', 'giua-khoa', ?, ?, ?, 'cho', ?)`,
      sid, L, M, addDays(T2, 7), QL.userId, TODAY, NOW);
    const ids = [{}, {}, { phu_trach_id: HEAD, giao_boi: HEAD, giao_luc: NOW }].map((o) => { const sid = em(L), l = lenh(sid); viec({ student_id: sid, nhan: 'Chuyển lớp', lenh_chuyen_id: l, ...o }); return l; });
    const ds = buocPh(xem(HEAD, 'chuyen_lop_lo', ids[0]));
    assert(ds.map(gon).sort().join(' ; ') === [`TVV trao đổi với PH | Chưa có TVV | false`, `TVV trao đổi với PH | ${tenHead} | true`].sort().join(' ; '), JSON.stringify(ds.map(gon)));
  }));

  // ---------------------------------------------------------------- web
  /* Hàm web chạy thật: gói bằng esbuild (tệp .tsx, máy chủ không nạp thẳng được). */
  const goc = fileURLToPath(new URL('../../../../', import.meta.url));
  const { build } = await import('esbuild');
  const napWeb = async (tep: string): Promise<any> => {
    const goi = await build({ entryPoints: [`${goc}web/src/modules/${tep}`], bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', alias: { '@shared': `${goc}shared` }, loader: { '.css': 'empty', '.woff2': 'empty', '.svg': 'empty' },
      logLevel: 'silent', banner: { js: `import { createRequire as taoYeuCau } from 'node:module'; const require = taoYeuCau(${JSON.stringify(import.meta.url)});` } });
    return import(`data:text/javascript;base64,${Buffer.from(goi.outputFiles[0].contents).toString('base64')}`);
  };
  const { xepTin } = await napWeb('congViec/DanhSachViec.tsx');

  check('D46-7 · dòng Chuyển lớp / Đổi GV: tuần đứng đầu dòng, đủ các tuần, không còn "vào" · "từ" · "from" cụt (cả bản Anh)', () => {
    const ca: [string, string][] = [
      ['Chuyển lớp · vào W3 SEP, W4 SEP', 'W3 SEP, W4 SEP · Chuyển lớp'], ['Class transfer · from W3 SEP, W4 SEP', 'W3 SEP, W4 SEP · Class transfer'], ['Class transfer · from W3 SEP', 'W3 SEP · Class transfer'],
      ['Đổi GV · Writing, Speaking · từ W3 SEP', 'W3 SEP · Đổi GV · Writing, Speaking'], ['Teacher change · Writing · from W3 SEP', 'W3 SEP · Teacher change · Writing']];
    for (const [vao, mong] of ca) assert(xepTin([vao], false, 'W3 SEP').join(' · ') === mong, `${vao} → ${xepTin([vao], false, 'W3 SEP').join(' · ')}`);
  });

  check('D46-8 · gõ "MT0" ở ô tìm Công việc: việc Nhập điểm L R W của MT0 cũng ra; bài khác không ra', () => {
    const viecDiem = (kind: string, skill: string) => mywork.gomBaiNhapDiem(P.admin, TODAY, () => null, [{ classId: null, classCode: null, attemptNo: 0, kind, attemptId: 1, studentId: 1, studentName: 'Học viên D46', skill, deadline: null, ownerId: 1, overdue: false, periodId: 1, weekStart: T2 }])[0];
    for (const kn of ['listening', 'reading', 'writing1']) assert(d.khopTimViec(viecDiem('mt0', kn), 'mt0'), `MT0 ${kn} không ra`);
    for (const k of ['mock', 'final']) assert(!d.khopTimViec(viecDiem(k, 'reading'), 'mt0'), `${k} không được ra`);
  });

  const web = (tep: string) => readFileSync(`${goc}web/src/modules/${tep}`, 'utf8');
  check('D46-9 · đang lọc lớp + chữ tìm → Lưu trữ mang cả hai và máy chủ nhận; lớp hết việc vẫn có tên ở ô lọc', () => {
    const cv = web('congViec/HoTroHocVienTab.tsx'), lt = web('students/LuuTruPage.tsx');
    const khoi = cv.slice(cv.indexOf('const duongLuuTru'), cv.indexOf('return `/hoc-vien/luu-tru?'));
    for (const x of ["s.set('q', q.trim())", "s.set('lopViec', String(lopLoc))", "s.set('maLop', maLopLoc)"]) assert(khoi.includes(x), `đường sang Lưu trữ thiếu ${x}`);
    assert(lt.includes("s.set('lop', params.get('lopViec')!)") && /tuCv[\s\S]{0,200}navigate\(-1\)/.test(lt), 'Lưu trữ không lọc theo lớp, hoặc Quay lại không về đúng địa chỉ cũ');
    assert(/^const maLopNho = new Map/m.test(cv) && cv.includes('maLopNho.get(lopLoc) ?? lopCuaCacViec(taiDx.ds ?? [])') && cv.includes("maCu={maLopLoc ?? t('Một lớp')}"), 'lớp hết việc: ô lọc về "—"');
  });

  check('D46-10 · nhóm Chuyển lớp: "đã xong" cả dòng chỉ báo khi mọi HV xong, còn lại thì tải lại danh sách', () => {
    const pn = web('congViec/PanelBaoPhNhieu.tsx');
    const goi = [...pn.matchAll(/\bonDaLam\(\)/g)].map((m) => pn.slice(pn.lastIndexOf('\n', m.index) + 1, m.index).trim());
    assert(goi.length === 1 && goi[0].startsWith('if (!moLai && vuaXong.length && conMo.every('), `gọi "đã xong" ngoài baoLo: ${goi.join(' ; ')}`);
    assert(/baoDoi\(\{[^}]*taiLai: true, moLai \}\)/.test(pn), 'còn HV mở mà không tải lại danh sách');
  });

  await checkAsync('D46-11 · nhóm Chuyển lớp: HV có TVV đã nghỉ mang lý do "da_nghi", HV chưa có TVV "chua_co"; panel ghi đúng chữ', async () => {
    boLead();
    const L = lop(), nghi = nguoi('consultant'), ds = [em(L), em(L, nghi)];
    conn.prepare(`UPDATE users SET status = 'deleted' WHERE id = ?`).run(nghi);
    const lenh = (sid: number) => them(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, tao_luc) VALUES (?,?,?, 'chuyen_lop', 'giua-khoa', ?, ?, ?, 'cho', ?)`, sid, L, lop(), addDays(T2, 7), QL.userId, TODAY, NOW);
    const ids = ds.map((sid) => viec({ student_id: sid, nhan: 'Chuyển lớp', lenh_chuyen_id: lenh(sid) }));
    xoaNho();
    const may = createApp().listen(0);
    try {
      const g = `http://127.0.0.1:${(may.address() as any).port}/api`;
      const cookie = (await fetch(`${g}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: HEAD }) })).headers.get('set-cookie')!.split(';')[0];
      const x = (await (await fetch(`${g}/y-thuc/bao-ph-lo?ids=${ids.join()}`, { headers: { cookie } })).json()) as Record<string, any>;
      assert(ids.map((id) => x[id]?.ganTvv).join() === 'chua_co,da_nghi', JSON.stringify(ids.map((id) => x[id]?.ganTvv)));
    } finally { may.close(); }
    assert(web('congViec/PanelBaoPhNhieu.tsx').includes("em.ganTvv === 'da_nghi' ? t('TVV đã nghỉ') : t('Chưa có TVV')"), 'panel vẫn ghi cứng "Chưa có TVV"');
  });
}
