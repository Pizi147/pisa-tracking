/**
 * N83, sửa bởi N359 (chủ SP 23/12) — Báo cáo PH: người nhập mỗi phần = người giữ NHIỀU TUẦN NHẤT trong tháng của đợt; bằng nhau → GV mới;
 * đợt Progress / Final / QL thêm → người giữ ở ngày mở đợt (PTA 30/11). Một hàm (`nguoiPhanDot`) cho tab, quyền viết, việc GV, Sắp tới, xuất.
 */
export async function runPrN83BcTests(t: { check: any; assert: any; assertThrows: any; conn: any; P: any; classId: (c: string) => number }) {
  const { check, assert, assertThrows, conn, P, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const xbc: any = await import('../classes/xuatBaoCaoPh.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const cfg: any = await import('../demoConfig.ts');
  const cdg: any = await import('../classes/chuDaGhi.ts');
  const ghiDe: any = await import('../worklist/ghiDe.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN83 — Báo cáo PH: GV cũ / GV mới theo số tuần giữ trong tháng');
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const tuanThang = (ym: string) => Array.from({ length: 6 }, (_, i) => d.addDaysIso(d.mondayOfDate(`${ym}-01`), 7 * i))
    .filter((t2: string) => { const o = d.owningMonthOf(t2); return `${o.year}-${String(o.month).padStart(2, '0')}` === ym; });

  check('N83-1 · hàm thuần: tháng 4 tuần 3–1 → GV cũ; 2–2 → GV mới; 1–3 → GV mới; Progress theo ngày mở; không ai → người đang giữ', () => {
    const ym = '2026-11';
    const w = tuanThang(ym);
    assert(w.join() === '2026-11-02,2026-11-09,2026-11-16,2026-11-23', 'tuần tháng 11: ' + w.join());
    const dot = { loai: 'thang', ma: `thang:${ym}`, mo: `${ym}-20`, han: `${ym}-30` };
    const doi = (i: number) => [
      { classId: 1, userId: 10, ten: 'Cũ', k: 'speaking', tu: '2026-09-01', den: w[i] },
      { classId: 1, userId: 20, ten: 'Mới', k: 'speaking', tu: w[i], den: null },
    ];
    const ai = (i: number) => bc.nguoiPhanDot(doi(i), dot, '2026-11-30').get('speaking').map((x: any) => x.id).join();
    assert(ai(3) === '10', '3–1 → GV cũ: ' + ai(3));
    assert(ai(2) === '20', '2–2 → GV mới: ' + ai(2));
    assert(ai(1) === '20', '1–3 → GV mới: ' + ai(1));
    /* tháng 5 tuần: 3–2 → GV cũ, 2–3 → GV mới */
    const ym5 = ['2026-08', '2026-09', '2026-10', '2026-12', '2027-01'].find((m) => tuanThang(m).length === 5)!;
    const w5 = tuanThang(ym5);
    const ai5 = (i: number) => bc.nguoiPhanDot([
      { classId: 1, userId: 10, ten: 'Cũ', k: 'chung', tu: '2026-01-01', den: w5[i] },
      { classId: 1, userId: 20, ten: 'Mới', k: 'chung', tu: w5[i], den: null },
    ], { loai: 'thang', ma: `thang:${ym5}`, mo: `${ym5}-20`, han: `${ym5}-28` }, '2027-02-01').get('chung').map((x: any) => x.id).join();
    assert(ai5(3) === '10' && ai5(2) === '20', `tháng 5 tuần ${ym5}: 3–2 cũ, 2–3 mới`);
    /* Progress: đổi đúng thứ Hai tuần thi → GV mới; đổi tuần sau → GV cũ (người chấm) */
    const pr = { loai: 'progress', ma: 'progress:2026-11-16', mo: '2026-11-16', han: '2026-11-24' };
    const ai2 = (moc: string) => bc.nguoiPhanDot([
      { classId: 1, userId: 10, ten: 'Cũ', k: 'listening', tu: '2026-09-01', den: moc },
      { classId: 1, userId: 20, ten: 'Mới', k: 'listening', tu: moc, den: null },
    ], pr, '2026-11-30').get('listening').map((x: any) => x.id).join();
    assert(ai2('2026-11-16') === '20' && ai2('2026-11-23') === '10', 'Progress theo tuần thi');
    /* lớp chưa ai giữ trong tháng (nhận lớp sau tháng) → người đang giữ */
    assert(bc.nguoiPhanDot([{ classId: 1, userId: 30, ten: 'Sau', k: 'reading', tu: '2026-12-07', den: null }], { ...dot, han: '2026-11-30' }, '2026-12-10').get('reading')[0].id === 30, 'không ai → đang giữ');
    /* rà #2353 P2-2: không ai ở ngày mở → người giữ ở HẠN đợt trước người đang giữ hôm nay */
    const han = bc.nguoiPhanDot([
      { classId: 1, userId: 40, ten: 'Hạn', k: 'listening', tu: '2026-11-18', den: '2026-12-01' }, { classId: 1, userId: 41, ten: 'Nay', k: 'listening', tu: '2026-12-01', den: null },
    ], { loai: 'progress', ma: 'progress:2026-11-16', mo: '2026-11-16', han: '2026-11-24' }, '2026-12-10').get('listening').map((x: any) => x.id).join();
    assert(han === '40', 'không ai ngày mở → người giữ ở hạn: ' + han);
    /* hai GV cùng phần cùng lúc: cả hai */
    assert(bc.nguoiPhanDot([
      { classId: 1, userId: 10, ten: 'A', k: 'speaking', tu: '2026-01-01', den: null }, { classId: 1, userId: 20, ten: 'B', k: 'speaking', tu: '2026-01-01', den: null },
    ], dot, '2026-11-30').get('speaking').length === 2, 'hai GV cùng phần');
  });

  check('N359-1 · đợt tháng: nhiều tuần nhất; bằng nhau → người giữ tuần muộn hơn; dạy song song cả tháng → cả hai; không ai → như cũ', () => {
    const chay = (ym: string, ds: [number, number, number | null][]) => {   // [người, từ tuần thứ, tới trước tuần thứ (null = còn dạy)]
      const w = tuanThang(ym);
      return bc.nguoiPhanDot(ds.map(([id, tu, den]) => ({ classId: 1, userId: id, ten: String(id), k: 'speaking', tu: w[tu] ?? d.addDaysIso(w[w.length - 1], 7), den: den === null ? null : w[den] })),
        { loai: 'thang', ma: `thang:${ym}`, mo: `${ym}-20`, han: `${ym}-28` }, '2027-02-01').get('speaking').map((x: any) => x.id).join();
    };
    const t4 = '2026-11', t5 = ['2026-08', '2026-09', '2026-10', '2026-12', '2027-01'].find((m) => tuanThang(m).length === 5)!;
    const ca: [string, string, [number, number, number | null][], string][] = [
      ['4 tuần 3–1', t4, [[1, 0, 3], [2, 3, null]], '1'],
      ['4 tuần 2–2', t4, [[1, 0, 2], [2, 2, null]], '2'],
      ['4 tuần 1–3', t4, [[1, 0, 1], [2, 1, null]], '2'],
      ['5 tuần 2–2–1', t5, [[1, 0, 2], [2, 2, 4], [3, 4, null]], '2'],
      ['5 tuần 2–trống–1–1', t5, [[1, 0, 2], [2, 3, 4], [3, 4, null]], '1'],
      ['song song cả tháng', t4, [[1, 0, null], [2, 0, null]], '1,2'],
      ['A cả tháng, B cùng dạy từ tuần 2', t4, [[1, 0, null], [2, 1, null]], '1'],
      ['không ai trong tháng', t4, [[1, 9, null]], '1'],
    ];
    const sai = ca.map(([ten, ym, ds, muon]) => [ten, chay(ym, ds), muon]).filter(([, a, b]) => a !== b);
    assert(!sai.length, sai.map((x) => `${x[0]}: ra ${x[1]}, cần ${x[2]}`).join(' · '));
  });

  /* Tích hợp: lớp FT MB, phần S — dòng cũ kết thúc ở tuần i của tháng đợt, GV khác nhận từ tuần đó. */
  const lop = classId('MB FT 101');
  const dongS = conn.prepare(`SELECT id, user_id FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND skill = 'speaking' AND is_core = 0`).get(lop) as any;
  const moi = conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
    WHERE r.key = 'teacher' AND b.code = 'MB' AND ur.user_id != ? AND ur.status = 'active' ORDER BY ur.user_id LIMIT 1`).get(dongS?.user_id ?? 0) as any;
  const doiS = (moc: string) => {
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE id = ?`).run(moc, dongS.id);
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?, ?, 'speaking', 0, ?, 'active', ?)`)
      .run(moi.id, lop, moc, new Date().toISOString());
    xoaNho();
  };

  check('N83-2 · tích hợp: đổi GV S giữa tháng — tab, quyền viết, việc GV (GV cũ đã rời vẫn có), GV mới không viết đợt GV cũ; 2–2 → GV mới', () => {
    assert(dongS && moi, 'tiền đề: lớp MB FT 101 có GV S + một GV MB khác');
    const dot = bc.dotCuaLop(bc.docLop(lop)).ds.find((x: any) => x.loai === 'thang');
    assert(dot, 'tiền đề: có đợt tháng');
    const w = tuanThang(dot.ma.slice(6));
    const chiS = !conn.prepare(`SELECT 1 FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND status = 'active' AND id != ?`).get(lop, dongS.user_id, dongS.id);
    assert(chiS, 'tiền đề: GV S lớp MB FT 101 chỉ dạy S ở lớp (để thử GV đã rời lớp)');
    for (const i of [w.length - 1, 2, 1]) {
      thu(() => {
        doiS(w[i]);
        const cu = loadPrincipal(dongS.user_id), mo = loadPrincipal(moi.id);
        const giuCu = i >= 3;
        const gv = bc.trangBaoCaoPh(P.mbManager, lop, dot.ma).phan.find((x: any) => x.khoa === 'speaking').gv.map((x: any) => x.id);
        assert(gv.join() === String(giuCu ? cu.userId : mo.userId), `tuần đổi ${i}: cột S ${gv.join()}`);
        assert(bc.quyenBc(cu, bc.docLop(lop)).cuaToi(dot).has('speaking') === giuCu && bc.quyenBc(mo, bc.docLop(lop)).cuaToi(dot).has('speaking') === !giuCu, `quyền viết tuần ${i}`);
        const viecCu = xbc.viecBaoCaoPhGv([{ userId: cu.userId, assignments: cu.assignments, lopCu: cu.lopPcHet }], dot.mo).filter((v: any) => v.classId === lop && v.dot === dot.ma);
        const viecMoi = xbc.viecBaoCaoPhGv([{ userId: mo.userId, assignments: mo.assignments, lopCu: mo.lopPcHet }], dot.mo).filter((v: any) => v.classId === lop && v.dot === dot.ma);
        assert(viecCu.some((v: any) => v.phan.includes('speaking')) === giuCu && viecMoi.some((v: any) => v.phan.includes('speaking')) === !giuCu,
          `việc GV tuần ${i}: cũ ${JSON.stringify(viecCu)} mới ${JSON.stringify(viecMoi)}`);
        const em = bc.trangBaoCaoPh(P.mbManager, lop, dot.ma).em.find((e: any) => !e.khong.speaking);
        const nguoiKhong = giuCu ? mo : cu;
        if (em) assertThrows(() => bc.luuBaoCaoPh(nguoiKhong, lop, { dot: dot.ma, phan: 'speaking', studentId: em.id, muc: {}, chu: 'Ổn' }), /không được phân công/, 'người không nhập bị chặn');
        if (em) bc.luuBaoCaoPh(giuCu ? cu : mo, lop, { dot: dot.ma, phan: 'speaking', studentId: em.id, muc: {}, chu: 'Ổn' });
        if (giuCu) {
          /* GV cũ đã rời lớp (không còn phân công nào): vẫn xem tab + có dòng Công việc; không viết phần khác */
          const qc = bc.quyenBc(cu, bc.docLop(lop));
          assert(!qc.xem && qc.gvCu().get(dot.ma)?.has('speaking'), 'rà #2353: GV cũ KHÔNG xem cả lớp, chỉ đợt + phần mình còn viết');
          assert(!bc.quyenBc(cu, bc.docLop(lop)).cuaToi(dot).has('listening'), 'GV cũ không viết phần khác');
          if (em) assertThrows(() => bc.luuBaoCaoPh(cu, lop, { dot: dot.ma, phan: 'listening', studentId: em.id, muc: {}, chu: 'x' }), /không được phân công/, 'GV cũ phần khác bị chặn');
          cfg.setConfig('bc_ph_viec_gv_tu', dot.mo); xoaNho();   // mốc bật việc GV trước hạn đợt (seed bật = hôm nay)
          assert(mw.myWork(cu).items.some((x: any) => x.group === 'bao_cao_ph' && x.classId === lop), 'Công việc GV cũ có Báo cáo PH');
        }
      });
    }
  });

  check('N83-5 · rà #2353 P1-1: GV đã rời lớp — chỉ đợt + phần mình còn viết: đợt khác / phần khác / Bạn đã ghi không ?dot= → 403; Bạn đã ghi chỉ kỹ năng mình; viết đủ (người khác) → hết quyền', () => thu(() => {
    const ds = bc.dotCuaLop(bc.docLop(lop)).ds;
    const dot = ds.find((x: any) => x.loai === 'thang');
    const w = tuanThang(dot.ma.slice(6));
    doiS(w[w.length - 1]);
    const cu = loadPrincipal(dongS.user_id);
    const khac = ds.find((x: any) => x.ma !== dot.ma && !bc.quyenBc(cu, bc.docLop(lop)).gvCu().has(x.ma));
    const tr = bc.trangBaoCaoPh(cu, lop, dot.ma);
    assert(tr.dsDot.every((x: any) => bc.quyenBc(cu, bc.docLop(lop)).gvCu().has(x.ma)) && !tr.dsSapMo.length && !tr.dsBo.length, 'trang: chỉ đợt mình còn viết');
    if (khac) assertThrows(() => bc.trangBaoCaoPh(cu, lop, khac.ma), /đợt báo cáo mình còn phải viết/, 'đợt khác 403');
    assertThrows(() => bc.phanBaoCaoPh(cu, lop, dot.ma, 'listening'), /phần mình viết/, 'phần khác 403');
    assert(bc.phanBaoCaoPh(cu, lop, dot.ma, 'speaking').em.length > 0, 'phần mình đọc được');
    assertThrows(() => cdg.chuDaGhiLop(cu, lop, {}), /ngoài phạm vi/, 'Bạn đã ghi không ?dot= → 403');
    assertThrows(() => cdg.chuDaGhiLop(cu, lop, { tu: d.addDaysIso(dot.han, -30), den: dot.han }), /ngoài phạm vi/, 'Bạn đã ghi ?tu=&den= → 403');
    if (khac) assertThrows(() => cdg.chuDaGhiLop(cu, lop, { dot: khac.ma }), /ngoài phạm vi/, 'Bạn đã ghi đợt khác → 403');
    const r = cdg.chuDaGhiLop(cu, lop, { dot: dot.ma });
    assert(r.em.every((e: any) => !e.chung.length && Object.keys(e.kyNang).every((k) => k === 'speaking')), 'Bạn đã ghi: chỉ kỹ năng S, không Chung');
    /* QL viết đủ phần S mọi em → GV cũ (không sửa gì) hết quyền lớp cũ */
    const em = bc.trangBaoCaoPh(P.mbManager, lop, dot.ma).em.filter((e: any) => !e.bo && !e.khong.speaking);
    for (const e of em) bc.luuBaoCaoPh(P.mbManager, lop, { dot: dot.ma, phan: 'speaking', studentId: e.id, muc: {}, chu: 'Ổn' });
    xoaNho();
    const sau = loadPrincipal(dongS.user_id);
    assert(!bc.quyenBc(sau, bc.docLop(lop)).gvCu().has(dot.ma), 'xong phần → đợt rời quyền GV cũ');
    assertThrows(() => bc.trangBaoCaoPh(sau, lop, dot.ma), /ngoài phạm vi|mình còn phải viết/, 'xong phần → GV cũ 403 ở đợt đó');
  }));

  check('N83-6 · Đợt 14 (bấm thử 23/12): GV cũ còn phần S được giao thêm phần của GV khác ở lớp cũ → mở, viết được đúng đợt + phần đó; phần khác vẫn 403', () => thu(() => {
    const dot = bc.dotCuaLop(bc.docLop(lop)).ds.find((x: any) => x.loai === 'thang'), w = tuanThang(dot.ma.slice(6));
    doiS(w[w.length - 1]);
    cfg.setConfig('bc_ph_viec_gv_tu', dot.mo); xoaNho();
    const cot = bc.trangBaoCaoPh(P.mbManager, lop, dot.ma).phan, gvL = cot.find((x: any) => x.khoa === 'listening').gv[0];
    assert(gvL && gvL.id !== dongS.user_id, 'tiền đề: phần L có GV khác');
    const cuaL = cot.filter((x: any) => x.gv.some((g: any) => g.id === gvL.id)).map((x: any) => x.khoa), ngoai = cot.map((x: any) => x.khoa).find((k: string) => k !== 'speaking' && !cuaL.includes(k));
    ghiDe.doiGhiDe(P.mbManager, 'bc_ph', { khoa: `bc-ph:${gvL.id}:${lop}:${dot.ma}`, userId: dongS.user_id, phuTrachCu: null }); xoaNho();
    const cu = loadPrincipal(dongS.user_id);
    assert(bc.quyenBc(cu, bc.docLop(lop)).gvCu().get(dot.ma)?.has('speaking'), 'tiền đề: GV cũ còn phần S của mình');
    for (const k of ['speaking', ...cuaL]) assert(bc.phanBaoCaoPh(cu, lop, dot.ma, k).viet, `${k}: GV cũ viết được`);
    if (ngoai) assertThrows(() => bc.phanBaoCaoPh(cu, lop, dot.ma, ngoai), /phần mình viết/, 'phần không được giao vẫn 403');
  }));

  const homNayGoc = cfg.getConfig('demo_date');
  check('N83-4 · lớp liên tục (KET / PET, đợt tháng): đổi GV giữa tháng — cùng luật ≥ 3 tuần', () => { try { thu(() => {
    /* đợt tháng lớp liên tục chỉ từ mốc bật (12/2026) → xem ở ngày 25 tháng mốc */
    cfg.setConfig('demo_date', `${bc.MOC_BC_THANG_LIEN_TUC.slice(0, 7)}-25`); xoaNho();
    const pet = (conn.prepare(`SELECT c.id FROM classes c WHERE c.status = 'active' AND c.programme_code IN ('KET', 'PET') ORDER BY c.id`).all() as any[])
      .find((c) => bc.dotCuaLop(bc.docLop(c.id))?.ds.some((x: any) => x.loai === 'thang'));
    assert(pet, 'tiền đề: seed có lớp liên tục (KET / PET) có đợt tháng');
    const dot = bc.dotCuaLop(bc.docLop(pet.id)).ds.find((x: any) => x.loai === 'thang');
    const r = conn.prepare(`SELECT id, user_id, skill FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND is_core = 0 AND skill IS NOT NULL ORDER BY id LIMIT 1`).get(pet.id) as any;
    const khac = conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.user_id != ? ORDER BY ur.user_id LIMIT 1`).get(r.user_id) as any;
    const w = tuanThang(dot.ma.slice(6));
    for (const [i, giuCu] of [[w.length - 1, true], [1, false]] as const) {
      conn.exec('SAVEPOINT n83');
      conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE id = ?`).run(w[i], r.id);
      conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?, ?, ?, 0, ?, 'active', ?)`)
        .run(khac.id, pet.id, r.skill, w[i], new Date().toISOString());
      xoaNho();
      const gv = bc.trangBaoCaoPh(P.mbManager, pet.id, dot.ma).phan.find((x: any) => x.khoa === r.skill)?.gv.map((x: any) => x.id) ?? [];
      assert(gv.join() === String(giuCu ? r.user_id : khac.id), `KET/PET tuần đổi ${i}: ${gv.join()}`);
      conn.exec('ROLLBACK TO n83'); conn.exec('RELEASE n83'); xoaNho();
    }
  }); } finally { cfg.setConfig('demo_date', homNayGoc); xoaNho(); } });

  check('N83-3 · GV cũ không thấy lớp khác; GV đã nghỉ (hết vai) không giữ phần — về GV đang giữ (N69)', () => thu(() => {
    const dot = bc.dotCuaLop(bc.docLop(lop)).ds.find((x: any) => x.loai === 'thang');
    const w = tuanThang(dot.ma.slice(6));
    doiS(w[w.length - 1]);
    const cu = loadPrincipal(dongS.user_id);
    const lopKhac = conn.prepare(`SELECT c.id, c.branch_id FROM classes c WHERE c.programme_code = 'FT' AND c.status = 'active' AND c.id != ?
      AND NOT EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = c.id AND ta.user_id = ?) LIMIT 1`).get(lop, cu.userId) as any;
    if (lopKhac) assert(!bc.quyenBc(cu, lopKhac).xem, 'GV cũ không xem lớp không dạy');
    conn.prepare(`UPDATE user_roles SET status = 'revoked' WHERE user_id = ?`).run(cu.userId);
    xoaNho();
    const gv = bc.trangBaoCaoPh(P.mbManager, lop, dot.ma).phan.find((x: any) => x.khoa === 'speaking').gv.map((x: any) => x.id);
    assert(gv.join() === String(moi.id), 'GV nghỉ → GV đang giữ: ' + gv.join());
  }));
}
