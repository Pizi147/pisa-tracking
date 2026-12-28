/**
 * PHÉP KIỂM Đợt 33c (N470): người theo dõi mặc định tính khi đọc.
 *  · 33c-1: MỌI việc đang mở × mọi người — panel và tab Đang theo dõi cho cùng kết quả, mỗi việc một dòng, mở dòng nào cũng đọc được.
 *  · 33c-2…6: đổi lớp / đổi TVV · đang giữ một bước · tự bỏ · quyền BPXL + ghi chú riêng TVV · tin "Có kết quả".
 * Mọi ghi trong giao dịch huỷ.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot33cTests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  const giao: any = await import('../worklist/giaoViec.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const sos: any = await import('../yThuc/sosCha.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const md: any = await import('../worklist/theoDoiMacDinh.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const perm: any = await import('../permissions.ts');
  const { loadPrincipal } = perm;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { demoToday: demo }: any = await import('../demoConfig.ts');
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { return e?.status ?? 500; } };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const mot = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const nay = new Date().toISOString(), hom = nay.slice(0, 10);
  console.log('\nĐợt 33c · người theo dõi (N470)');

  const vai = (k: string, cn?: number) => all(`SELECT DISTINCT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
      WHERE r.key = ? AND ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL ${cn ? `AND ur.branch_id = ${cn}` : ''} ORDER BY 1`, k).map((r) => r.u as number);
  const nguoi = [...new Set(['teacher', 'consultant', 'scheduler', 'manager', 'branch_director', 'office_admin'].flatMap((k) => vai(k)))];
  const [bpxl] = vai('scheduler', 1), qt = P.admin;
  const lopEm = (sid: number) => all(`SELECT class_id AS c FROM enrollments WHERE student_id = ? AND status = 'active'`, sid).map((r) => r.c as number);
  const gvbm = (sid: number) => (md.gvCuaLop(lopEm(sid)) as number[]).filter((u) => !lopEm(sid).some((c) => md.gvcnCuaLop(c) === u));

  /** Tab như web vẽ: khoá việc → số dòng chứa nó (dòng tuyến gom `viec`, việc đã gom không vẽ ở mục theo loại). */
  const tab = (uid: number) => {
    xoaNho();
    const p = loadPrincipal(uid), r = tuyen.voiTuyen(p, giao.viecTheoDoi(p)), gom = new Set<string>(r.tuyen.flatMap((x: any) => x.viec));
    const dem = new Map<string, number>(), le = r.nhom.flatMap((n: any) => [...n.mo, ...n.vuaXong]).filter((x: any) => !gom.has(`${x.loai}:${x.refId}`));
    for (const k of [...r.tuyen.flatMap((x: any) => [...new Set(x.viec as string[])]), ...le.map((x: any) => `${x.loai}:${x.refId}`)]) dem.set(k, (dem.get(k) ?? 0) + 1);
    return { p, dem, le, tuyen: r.tuyen as any[], co: (k: string) => dem.get(k) ?? 0, tuyenCo: (loai: string, khoa: unknown) => r.tuyen.filter((x: any) => x.loai === loai && x.khoa === String(khoa)).length };
  };
  /** Người theo dõi ở panel (id → nhãn vai), đọc bằng tài khoản Quản trị. Đợt 39d (N494): người hiện nhờ việc chính và người đang giữ một bước (`giu`) có tên ở panel mà tab không thêm dòng → bỏ ra khi so với tab. */
  const panel = (loai: string, id: number): Map<number, string> => {
    xoaNho();
    const ds = loai === 'sos' ? sos.chaCuaLuot([id], qt).get(id)?.theoDoi ?? [] : loai === 'van_hanh' ? mg.mgmtTaskDetail(qt, id).theoDoi : giao.xemGiaoViec(qt, loai, id).theoDoi;
    return new Map(ds.filter((x: any) => x.nguon !== 'viec_chinh' && !x.giu).map((x: any) => [x.id, x.vai]));
  };

  /** SOS đang mở ở chi nhánh 1 mà GVBM + TVV cùng theo dõi: chuyển Case của một GVBM và bước Trao đổi với PH của TVV sang GVCN (seed: ai cũng đang giữ một bước). */
  const sosMau = () => {
    for (const r of all(`SELECT DISTINCT x.attempt_id AS id, x.student_id AS sid, s.consultant_user_id AS tvv FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id
        JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.branch_id = 1
        WHERE x.status = 'pending' AND EXISTS (SELECT 1 FROM case_signals g JOIN sos_cases k ON k.id = g.case_id WHERE g.attempt_id = x.attempt_id AND g.status != 'withdrawn' AND k.status != 'done' AND k.tam = 0) ORDER BY 1`)) {
      const [gv] = gvbm(r.sid), gvcn = md.gvcnCuaLop(lopEm(r.sid)[0]);
      if (!gv || !gvcn || !r.tvv) continue;
      chay(`UPDATE sos_cases SET owner_user_id = ? WHERE owner_user_id = ? AND id IN (SELECT case_id FROM case_signals WHERE attempt_id = ?)`, gvcn, gv, r.id);
      chay(`UPDATE viec_bao_ph SET phu_trach_id = ? WHERE phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`, gvcn, r.id);
      const pn = panel('sos', r.id);
      if (pn.get(gv) === 'gv' && pn.get(r.tvv) === 'tvv') return { luot: r.id as number, sid: r.sid as number, tvv: r.tvv as number, gv };
    }
    throw new Error('không dựng được SOS cho GVBM + TVV theo dõi');
  };

  /** Việc Xếp lịch MT đang mở ở chi nhánh 1, đã giao cho một GV (Case có PA theo quy chế, chưa có MT kế). */
  const xepLich = (): number => {
    chay(`INSERT INTO case_interventions (case_id, kind, description, status, preset, moc_quy_che, created_at)
        SELECT sc.id, 'self_study', 'Đ33c PA bí mật', 'started', 1, 'until_next_mt', ? FROM sos_cases sc JOIN assessment_attempts a ON a.id = sc.attempt_id
         WHERE sc.status != 'done' AND COALESCE(a.kind, 'mock') = 'mock'`, nay);
    xoaNho();
    const id = [...giao.docViecLo('xep_lich_mt', all('SELECT id FROM case_interventions').map((r) => r.id))].find(([, v]: any) => v.mo && v.branchId === 1)?.[0] as number;
    assert(id, 'seed: không dựng được Xếp lịch MT');
    return id;
  };
  const giaoGv = (loai: string, id: number, cn: number) => giao.doiPhuTrach(loadPrincipal(vai('manager', cn)[0]), loai, id, { userId: vai('teacher', cn).at(-1), phuTrachCu: null });

  /** Giao mọi loại việc khung cho GV + dựng Đã thực hiện, Tình hình học tập, bị trả lại, Trao đổi với PH lẻ của HV có TVV. */
  const dung = () => {
    const moCua = (loai: string, sql: string) => [...giao.docViecLo(loai, all(sql).map((r) => r.id))].filter(([, v]: any) => v.mo && v.branchId).map(([id, v]: any) => [loai, id, v.branchId] as const);
    const ds = [...moCua('buoc_tiep', 'SELECT id FROM learning_cycles'), ...moCua('thi_that', 'SELECT id FROM learning_cycles'), ...moCua('bo_sung_ho_so', 'SELECT id FROM students'),
      ['xep_lich_mt', xepLich(), 1] as const, ...moCua('ban_giao', 'SELECT id FROM classes').slice(0, 2), ...moCua('chot_lo_trinh', 'SELECT id FROM classes').slice(0, 2)];
    for (const [l, id, cn] of ds) giaoGv(l, id, cn);
    const m = mot(`SELECT m.id, m.student_id AS sid, s.consultant_user_id AS tvv FROM discipline_measures m JOIN students s ON s.id = m.student_id WHERE m.status = 'cho_duyet' AND s.consultant_user_id IS NOT NULL LIMIT 1`);
    chay(`UPDATE discipline_measures SET status = 'da_duyet', quyet_luc = ? WHERE id = ?`, hom, m.id);
    const { sid, tvv } = sosMau(), lop = lopEm(sid)[0], vp = mot(`SELECT id FROM violations WHERE student_id = ? LIMIT 1`, m.sid)?.id;
    chay(`INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc, han, trang_thai) VALUES (?, ?, 'tvv_gvcn', 'Đ33c hỏi', ?, ?, ?, 'mo')`, sid, lop, tvv, nay, hom);
    if (vp) chay(`INSERT INTO vi_pham_tra_lai (student_id, violation_id, ly_do, nguoi_tra, tra_luc, nguoi_nhan, han, trang_thai) VALUES (?, ?, 'Đ33c', ?, ?, ?, ?, 'mo')`, m.sid, vp, vai('manager', 1)[0], nay, md.gvcnCuaLop(lopEm(m.sid)[0]), hom);
    chay(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, tinh_hinh_id, phu_trach_id, giao_boi) VALUES (?, 'Đ33c lẻ', ?, 'mo', ?, 9000033, ?, ?)`, sid, hom, nay, vai('teacher', 1).at(-1), vai('manager', 1)[0]);
    xoaNho();
    return ds;
  };
  /** Mọi việc đang mở của mọi loại có người theo dõi mặc định. */
  const moiViec = (khung: readonly (readonly [string, number, number])[]): [string, number][] => [
    ...khung.map(([l, id]) => [l, id] as [string, number]),
    ...all(`SELECT DISTINCT attempt_id AS id FROM sos_coordination_actions WHERE status = 'pending' AND attempt_id IS NOT NULL`).map((r) => ['sos', r.id] as [string, number]),
    ...[['bao_ph', 'viec_bao_ph'], ['tinh_hinh', 'tinh_hinh_hoc_tap'], ['tra_lai', 'vi_pham_tra_lai']].flatMap(([l, b]) => all(`SELECT id FROM ${b} WHERE trang_thai = 'mo'`).map((r) => [l, r.id] as [string, number])),
    ...all(`SELECT id FROM discipline_measures WHERE status = 'da_duyet'`).map((r) => ['da_thuc_hien', r.id] as [string, number]),
    ...all(`SELECT DISTINCT student_id AS id FROM violations WHERE chi_nhac = 0`).filter((r) => { xoaNho(); return giao.docViec('xu_ly', r.id).mo; }).map((r) => ['xu_ly', r.id] as [string, number]),
    ...all(`SELECT id FROM tasks WHERE tuyen_loai IS NOT NULL AND progress NOT IN ('done', 'stopped')`).map((r) => ['van_hanh', r.id] as [string, number]),
  ];
  const mo = (p: any, loai: string, id: number) => ma(() => (loai === 'van_hanh' ? mg.mgmtTaskDetail(p, id) : giao.xemGiaoViec(p, loai, id)));

  /* Ô MỚI của bảng N470: phải có ít nhất một việc thật trong phép quét. */
  const O_MOI = ['sos/gv', 'sos/tvv', 'xu_ly/tvv', 'da_thuc_hien/tvv', 'tra_lai/tvv', 'bao_ph/tvv', 'tinh_hinh/tvv', 'buoc_tiep/tvv', 'thi_that/tvv', 'bo_sung_ho_so/tvv', 'van_hanh/tvv', 'xep_lich_mt/bpxl'];
  check('33c-1 · quét mọi việc × mọi người: GVBM, TVV, BPXL ở panel ⇔ ĐÚNG một dòng ở tab; mở dòng nào cũng đọc được; đủ các ô mới, không vai nào vào ô không đổi', () => thu(() => {
    const viec = moiViec(dung()), tabs = new Map(nguoi.map((u) => [u, tab(u)])), lech: string[] = [], dem: Record<string, number> = {};
    for (const [loai, id] of viec) {
      const pn = panel(loai, id), k = `${loai}:${id}`;
      for (const u of nguoi) {
        const v = pn.get(u), x = tabs.get(u)!, n = x.co(k);
        if (v) dem[`${loai}/${v}`] = (dem[`${loai}/${v}`] ?? 0) + 1;
        if (v && ['gv', 'tvv', 'bpxl'].includes(v) && n !== 1) lech.push(`${k}: panel có ${v} ${u}, tab ${n} dòng`);
        if (n > 1) lech.push(`${k}: ${u} có ${n} dòng`);
        /* Việc chính (`van_hanh`): người giữ và người giữ việc con vào tab theo luật riêng (L04a). */
        if (!v && loai !== 'van_hanh' && x.le.some((d: any) => `${d.loai}:${d.refId}` === k)) lech.push(`${k}: tab có ${u}, panel không`);
      }
    }
    for (const [u, x] of tabs) {
      for (const r of x.le) if ((r.loai === 'van_hanh' || giao.LOAI_GIAO.includes(r.loai)) && !r.xem && mo(x.p, r.loai, r.refId) !== 200) lech.push(`${u} mở ${r.loai}:${r.refId}: ${mo(x.p, r.loai, r.refId)}`);
      for (const r of x.tuyen) for (const kh of r.lo?.map?.((l: any) => l.khoa) ?? [r.khoa]) { const m = ma(() => tuyen.dungTuyen(x.p, { loai: r.loai, khoa: kh })); if (m !== 200) lech.push(`${u} mở tuyến ${r.loai}:${kh}: ${m}`); }
    }
    assert(!lech.length, `${lech.length} lệch:\n${lech.slice(0, 30).join('\n')}`);
    const thieu = O_MOI.filter((o) => !dem[o]), la = Object.keys(dem).filter((o) => (o.endsWith('/bpxl') && !o.startsWith('xep_lich_mt')) || (o.endsWith('/tvv') && /^(xep_lich_mt|chot_lo_trinh|ban_giao)\//.test(o)));
    assert(!thieu.length && !la.length, `ô mới chưa có việc nào: ${thieu} · vai vào ô không đổi: ${la} · ${JSON.stringify(dem)}`);
  }));

  check('33c-2 · SOS: HV đổi lớp, đổi TVV thì người theo dõi đổi theo ngay ở cả panel và tab; GVBM lớp cũ không còn thấy', () => thu(() => {
    const x = sosMau(), coDu = (u: number) => [panel('sos', x.luot).has(u), tab(u).tuyenCo('phoi_hop', x.luot)] as const;
    assert(coDu(x.gv).join() === 'true,1' && coDu(x.tvv).join() === 'true,1', `trước: GVBM ${coDu(x.gv)} · TVV ${coDu(x.tvv)}`);
    const cu = md.gvCuaLop(lopEm(x.sid)) as number[];
    const lopMoi = all(`SELECT id FROM classes WHERE branch_id = 1 AND status = 'active' ORDER BY id`).map((r) => r.id as number)
      .find((c) => { const g = md.gvCuaLop([c]) as number[]; return !g.includes(x.gv) && g.some((u) => !cu.includes(u) && md.gvcnCuaLop(c) !== u); })!;
    assert(lopMoi, 'seed: không có lớp nào không do GVBM này dạy');
    const gvMoi = (md.gvCuaLop([lopMoi]) as number[]).find((u) => !cu.includes(u) && md.gvcnCuaLop(lopMoi) !== u)!;
    chay(`UPDATE enrollments SET class_id = ? WHERE student_id = ? AND status = 'active'`, lopMoi, x.sid);
    assert(coDu(x.gv).join() === 'false,0' && coDu(gvMoi).join() === 'true,1', `đổi lớp: GVBM cũ ${coDu(x.gv)} · GVBM mới ${coDu(gvMoi)}`);
    const tvvMoi = vai('consultant', 1).find((u) => u !== x.tvv)!;
    chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', tvvMoi, x.sid);
    assert(coDu(x.tvv).join() === 'false,0' && coDu(tvvMoi).join() === 'true,1', `đổi TVV: cũ ${coDu(x.tvv)} · mới ${coDu(tvvMoi)}`);
  }));

  check('33c-3 · đang giữ một bước của SOS (GVBM giữ Case, TVV giữ Trao đổi với PH) → không có thêm dòng theo dõi; panel vẫn có tên (N494 ④)', () => thu(() => {
    const x = sosMau();
    const n1 = chay(`UPDATE sos_cases SET owner_user_id = ? WHERE status != 'done' AND tam = 0 AND id IN (SELECT case_id FROM case_signals WHERE attempt_id = ? AND status != 'withdrawn')`, x.gv, x.luot).changes;
    const n2 = chay(`UPDATE viec_bao_ph SET phu_trach_id = NULL, trang_thai = 'mo' WHERE phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`, x.luot).changes;
    assert(n1 && n2, `không trả được bước: Case ${n1} · Trao đổi với PH ${n2}`);
    for (const [ten, u] of [['GVBM giữ Case', x.gv], ['TVV giữ Trao đổi với PH', x.tvv]] as const) {
      const t1 = tab(u);
      assert(sos.chaCuaLuot([x.luot], qt).get(x.luot).theoDoi.some((y: any) => y.id === u && y.giu) && t1.co(`sos:${x.luot}`) === 0, `${ten}: panel ${panel('sos', x.luot).get(u)} · tab ${t1.co(`sos:${x.luot}`)} dòng SOS`);
    }
  }));

  check('33c-3b · TVV giữ Trao đổi với PH của lần xử lý và đã giao Xếp lịch họp cho người khác (N287) → việc đã giao vẫn là một dòng; việc chỉ theo dõi mặc định thì không thành dòng rời', () => thu(() => {
    const m = mot(`SELECT m.id, m.student_id AS sid, s.consultant_user_id AS tvv FROM discipline_measures m JOIN students s ON s.id = m.student_id WHERE m.status = 'cho_duyet' AND s.consultant_user_id IS NOT NULL LIMIT 1`);
    const head = vai('manager', 1)[0], so = (sql: string, ...a: unknown[]) => Number(chay(sql, ...a).lastInsertRowid);
    chay(`UPDATE discipline_measures SET status = 'da_duyet', quyet_luc = ? WHERE id = ?`, hom, m.id);
    chay(`INSERT INTO viec_bao_ph (measure_id, student_id, nhan, han, trang_thai, tao_luc) VALUES (?, ?, 'Đ33c', ?, 'mo', ?)`, m.id, m.sid, hom, nay);
    const hop = so(`INSERT INTO meeting_phan (xu_ly_id, student_id, phan, branch_id, trang_thai, tao_luc, phu_trach_id, giao_boi) VALUES (?, ?, 'xep_lich', 1, 'mo', ?, ?, ?)`, m.id, m.sid, nay, vai('teacher', 1).at(-1), m.tvv);
    chay(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('meeting', ?, ?, 'tay', ?, ?)`, hop, m.tvv, m.tvv, nay);
    const tra = so(`INSERT INTO vi_pham_tra_lai (student_id, measure_id, ly_do, nguoi_tra, tra_luc, nguoi_nhan, han, trang_thai) VALUES (?, ?, 'Đ33c', ?, ?, ?, ?, 'mo')`, m.sid, m.id, head, nay, md.gvcnCuaLop(lopEm(m.sid)[0]), hom);
    const co = () => { const t = tab(m.tvv); return [t.tuyenCo('vi_pham', m.id), t.co(`meeting:${hop}`), t.co(`tra_lai:${tra}`)].join(); };
    assert(co() === '0,1,0', `đang giữ Trao đổi với PH: tuyến, việc đã giao, việc mặc định = ${co()}`);
    chay(`UPDATE viec_bao_ph SET phu_trach_id = ? WHERE measure_id = ?`, head, m.id);
    assert(co() === '1,1,1', `không giữ bước nào: ${co()}`);
  }));

  check('33c-4 · tự bỏ theo dõi rồi không tự hiện lại (SOS của GVBM / TVV, Xếp lịch MT của BPXL); bỏ cả tuyến từ tab cũng ẩn', () => thu(() => {
    const x = sosMau();
    for (const u of [x.gv, x.tvv]) {
      sos.boTheoDoiCha(loadPrincipal(u), x.luot, u);
      assert(!panel('sos', x.luot).has(u) && tab(u).co(`sos:${x.luot}`) === 0, `SOS: ${u} đã bỏ mà còn`);
      xoaNho(); sos.themTheoDoiCha(qt, x.luot, { userIds: [u] });
      assert(panel('sos', x.luot).has(u) && tab(u).tuyenCo('phoi_hop', x.luot) === 1, `SOS: ${u} thêm lại mà không thấy`);
      tuyen.boTheoDoiTuyen(loadPrincipal(u), { loai: 'phoi_hop', khoa: String(x.luot) });
      assert(tab(u).tuyenCo('phoi_hop', x.luot) === 0, `SOS: ${u} bỏ cả tuyến mà còn`);
    }
    const id = xepLich(), p = loadPrincipal(bpxl); giaoGv('xep_lich_mt', id, 1);
    assert(panel('xep_lich_mt', id).get(bpxl) === 'bpxl' && tab(bpxl).co(`xep_lich_mt:${id}`) === 1, 'BPXL chưa theo dõi Xếp lịch MT');
    giao.boTheoDoi(p, 'xep_lich_mt', id, bpxl);
    assert(!panel('xep_lich_mt', id).has(bpxl) && tab(bpxl).co(`xep_lich_mt:${id}`) === 0, 'BPXL đã bỏ mà còn');
  }));

  check('33c-8 · Đợt 60a ý 5: Trao đổi với PH của Chuyển lớp: GV lớp mới, GV lớp cũ có dòng và mở được; GV lớp cũ hết quyền xem HV thì không còn dòng', () => thu(() => {
    const b = all(`SELECT b.id, b.student_id AS sid, l.lop_nguon_id AS cu, l.lop_dich_id AS moi FROM viec_bao_ph b JOIN lenh_chuyen_lop l ON l.id = b.lenh_chuyen_id WHERE b.trang_thai = 'mo' AND l.lop_nguon_id != l.lop_dich_id ORDER BY 1`)
      .map((x) => ({ ...x, gv: (md.gvCuaLop([x.cu]) as number[]).find((u) => !(md.gvCuaLop([x.moi]) as number[]).includes(u)) })).find((x) => x.gv && loadPrincipal(x.gv).roleKeys.every((r: string) => r === 'teacher'));
    assert(b, 'seed: không có Trao đổi với PH của Chuyển lớp');
    chay(`UPDATE tasks SET tuyen_loai = NULL, tuyen_khoa = NULL WHERE tuyen_loai = 'chuyen_lop'`); chay('DELETE FROM viec_theo_doi WHERE user_id = ?', b.gv);
    const ngay = (n: number) => new Date(Date.parse(`${demo()}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
    chay(`UPDATE enrollments SET class_id = ?2, started_at = ?3, ended_at = ?4, status = 'transferred' WHERE student_id = ?1`, b.sid, b.cu, ngay(200), ngay(3));
    chay(`INSERT INTO enrollments (student_id, class_id, started_at, status, created_at) VALUES (?1, ?2, ?3, 'active', ?4)`, b.sid, b.moi, ngay(3), nay); xoaNho();
    const xem = (u: number) => [tab(u).co(`bao_ph:${b.id}`), mo(loadPrincipal(u), 'bao_ph', b.id)].join();
    for (const u of [b.gv, ...md.gvCuaLop([b.moi]) as number[]]) if (panel('bao_ph', b.id).get(u) === 'gv') assert(xem(u) === '1,200', `GV ${u}: ${xem(u)}`);
    assert(panel('bao_ph', b.id).get(b.gv) === 'gv', 'GV lớp cũ không ở khung');
    chay(`UPDATE enrollments SET ended_at = ? WHERE student_id = ? AND class_id = ?`, ngay(60), b.sid, b.cu); chay('UPDATE lenh_chuyen_lop SET han_gvcn = NULL WHERE student_id = ?', b.sid); xoaNho();   // phiếu bàn giao còn mở thì GV lớp cũ còn được xem (N68)
    assert(xem(b.gv) === '0,403', `GV lớp cũ quá 30 ngày: ${xem(b.gv)}`);
  }));

  check('33c-7 · Đợt 60a ý 5: bỏ theo dõi cả tuyến ở tab thì khung của mọi việc trong tuyến cũng hết tên; theo dõi lại thì tên về; người nhận tin giữ nguyên', () => thu(() => {
    dung();
    const lech: string[] = [], dem: Record<string, number> = {};
    /* Mọi tên ở ô Theo dõi, kể cả tên lấy từ việc chính SOS. Chuyển lớp, Đổi GV: việc chính là dòng riêng ở tab, người đó vẫn theo dõi nó nên tên từ việc chính ở lại. */
    let boChinh = false;
    const ten = (loai: string, id: number, u: number) => { xoaNho(); return (loai === 'sos' ? tuyen.dungTuyen(qt, { loai: 'phoi_hop', khoa: String(id) }).cha?.theoDoi ?? [] : loai === 'van_hanh' ? mg.mgmtTaskDetail(qt, id).theoDoi : giao.xemGiaoViec(qt, loai, id).theoDoi).some((x: any) => x.id === u && !(boChinh && x.nguon === 'viec_chinh')); };
    const tin = (k: string) => { xoaNho(); const [l, id] = k.split(':'); return [...(giao.nguoiCuaChinh([{ loai: l, id: Number(id) }]).get(k)?.ds ?? [])].map((x: any) => x.id).sort(); };
    for (const u of nguoi) for (const r of tab(u).tuyen.filter((x: any) => !x.ketThuc).slice(0, 6)) {
      boChinh = r.loai === 'chuyen_lop' || r.loai === 'doi_gv';
      const p = loadPrincipal(u), ks = (r.khoaLo ?? [r.khoa]).map((khoa: string) => ({ loai: r.loai, khoa }));
      const viec = (r.viec as string[]).map((v) => [v, v.split(':')[0], Number(v.split(':')[1])] as const).filter(([, l, id]) => ten(l, id, u));
      const nhan = viec.map(([v]) => tin(v));
      for (const k of ks) tuyen.boTheoDoiTuyen(p, k);
      const sau = tab(u);
      for (const [i, [v, l, id]] of viec.entries()) {
        dem[`${r.loai}/${l}`] = (dem[`${r.loai}/${l}`] ?? 0) + 1;
        if (!sau.co(v) && ten(l, id, u)) lech.push(`${r.loai}:${r.khoa} ${v}: tab hết, khung còn tên ${u}`);
        if (sau.co(v) && !ten(l, id, u)) lech.push(`${r.loai}:${r.khoa} ${v}: tab còn, khung hết tên ${u}`);
        if (JSON.stringify(tin(v)) !== JSON.stringify(nhan[i])) lech.push(`${v}: người nhận tin đổi`);
      }
      /* Về lại: nửa số người bấm Hoàn tác ở tab, nửa còn lại được thêm lại ở khung. */
      const [v0, l0, id0] = viec[0] ?? [];
      if (u % 2 && l0 === 'sos') sos.themTheoDoiCha(qt, id0, { userIds: [u] });
      else if (u % 2 && l0 && giao.LOAI_GIAO.includes(l0)) giao.themTheoDoi(qt, l0, id0, { userIds: [u] });
      else for (const k of ks) tuyen.theoDoiLaiTuyen(p, k);
      if (v0 && !tab(u).co(v0)) lech.push(`${v0}: theo dõi lại mà tab chưa có dòng của ${u}`);
      for (const [v, l, id] of viec) if (!ten(l, id, u)) lech.push(`${v}: theo dõi lại mà khung chưa có tên ${u}`);
    }
    assert(!lech.length, `${lech.length} lệch:\n${lech.slice(0, 40).join('\n')}`);
    assert(dem['phoi_hop/sos'] && dem['vi_pham/xu_ly'] && dem['vi_pham/bao_ph'], `thiếu ô: ${JSON.stringify(dem)}`);
  }));

  check('33c-5 · quyền: BPXL chỉ đọc Xếp lịch MT chi nhánh mình (không Case, điểm; không ghi được); Bàn giao vẫn 403; người ngoài chi nhánh không thấy; GVBM mở SOS không thấy ghi chú riêng của TVV', () => thu(() => {
    const id = xepLich(), p = loadPrincipal(bpxl), xem = () => ma(() => { xoaNho(); return giao.xemGiaoViec(p, 'xep_lich_mt', id); });
    assert(xem() === 403, `việc chưa giao ai: BPXL đọc được (${xem()})`);   // chưa giao thì chưa có người theo dõi
    giaoGv('xep_lich_mt', id, 1); xoaNho();
    const k = giao.xemGiaoViec(p, 'xep_lich_mt', id), chu = JSON.stringify(k);
    assert(!/Đ33c PA bí mật|"band"|"diem"|"score"|sosLevel|caseId|case_id/.test(chu) && k.khungChinh == null && k.viPham == null, `lộ Case / điểm: ${chu.slice(0, 600)}`);
    const v = giao.docViec('xep_lich_mt', id), ghi: Record<string, () => unknown> = {
      doiPhuTrach: () => giao.doiPhuTrach(p, 'xep_lich_mt', id, { userId: bpxl, phuTrachCu: v.pt }), hoanTacGiao: () => giao.hoanTacGiao(p, 'xep_lich_mt', id),
      suaHan: () => giao.suaHan(p, 'xep_lich_mt', id, { han: '2099-01-01', hanCu: null }), suaMoTa: () => giao.suaMoTa(p, 'xep_lich_mt', id, { moTa: 'x', moTaCu: k.moTa?.chu ?? null }),
      suaTen: () => giao.suaTen(p, 'xep_lich_mt', id, { ten: 'x', tenCu: null }), datKhan: () => giao.datKhan(p, 'xep_lich_mt', id, { khan: true, khanCu: false }),
      boNguoiKhac: () => giao.boTheoDoi(p, 'xep_lich_mt', id, vai('manager', 1)[0]), themNguoi: () => giao.themTheoDoi(p, 'xep_lich_mt', id, { userIds: [vai('teacher', 1)[0]] }) };
    for (const [ten, fn] of Object.entries(ghi)) assert(ma(fn) === 403, `BPXL ${ten}: ${ma(fn)}`);
    assert(!perm.can(p, 'case.view', { studentId: v.studentId }), 'BPXL xem được Case');
    const bg = [...giao.docViecLo('ban_giao', all('SELECT id FROM classes').map((r) => r.id))].find(([, b]: any) => b.mo && b.branchId === 1)![0];
    giaoGv('ban_giao', bg, 1);
    assert(ma(() => giao.xemGiaoViec(p, 'ban_giao', bg)) === 403 && tab(bpxl).co(`ban_giao:${bg}`) === 0, 'BPXL thấy Bàn giao');
    for (const u of nguoi) {
      const q = loadPrincipal(u); if (q.grants.some((g: any) => g.branchId === null || g.branchId === 1)) continue;
      assert(!panel('xep_lich_mt', id).has(u) && tab(u).co(`xep_lich_mt:${id}`) === 0 && ma(() => giao.xemGiaoViec(q, 'xep_lich_mt', id)) === 403, `người ngoài chi nhánh ${u} thấy Xếp lịch MT`);
    }
    const x = sosMau(), g = loadPrincipal(x.gv); chay(`UPDATE students SET note = 'Đ33c ghi chú riêng' WHERE id = ?`, x.sid); xoaNho();
    const ra = JSON.stringify([sos.chaCuaLuot([x.luot], g, { kemCase: true }).get(x.luot), tuyen.dungTuyen(g, { loai: 'phoi_hop', khoa: String(x.luot) }), tuyen.voiTuyen(g, giao.viecTheoDoi(g))]);
    assert(!ra.includes('Đ33c ghi chú riêng'), 'GVBM thấy ghi chú riêng của TVV');
  }));

  check('33c-6 · tin "Có kết quả" gửi như cũ (TVV vừa được thay việc = theo dõi nhận một tin), không ai nhận hai tin vì vừa theo dõi mặc định vừa có dòng', () => thu(() => {
    const x = all(`SELECT v.id, v.student_id AS sid, s.consultant_user_id AS tvv FROM viec_bao_ph v JOIN students s ON s.id = v.student_id JOIN discipline_measures m ON m.id = v.measure_id
        WHERE v.trang_thai = 'mo' AND s.consultant_user_id IS NOT NULL ORDER BY 1`).find((r) => gvbm(r.sid).some((u) => panel('bao_ph', r.id).get(u) === 'gv'));
    assert(x, 'seed: không có Trao đổi với PH của vi phạm');
    const id = x.id as number, giu = vai('teacher', 1).find((u) => !gvbm(x.sid).includes(u) && !lopEm(x.sid).some((c) => md.gvcnCuaLop(c) === u))!;
    giao.doiPhuTrach(loadPrincipal(vai('manager', 1)[0]), 'bao_ph', id, { userId: giu, phuTrachCu: null });
    const pn = panel('bao_ph', id), n0 = mot('SELECT COALESCE(MAX(id), 0) AS n FROM notifications').n;
    assert(pn.get(x.tvv) === 'tvv' && giao.laNguoiTheoDoi('bao_ph', id, x.tvv, 1), `người theo dõi: ${JSON.stringify([...pn])}`);
    bp.ghiKetQuaBaoPh(loadPrincipal(giu), { viecIds: [id], ketQua: 'da_bao', ghiChu: 'Đã gọi PH, PH đồng ý nhắc HV' }, { traVe: false });
    const tin = new Map(all('SELECT user_id AS u, COUNT(*) AS n FROM notifications WHERE id > ? GROUP BY 1', n0).map((r) => [r.u, r.n]));
    assert(tin.get(x.tvv) === 1 && [...tin.values()].every((n) => n === 1), `số tin mỗi người: ${JSON.stringify([...tin])}`);
  }));
}
