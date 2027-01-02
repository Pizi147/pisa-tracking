/**
 * ĐỢT 43b-1 (`docs/superpowers/specs/2026-12-26-sau-v75/43b-chuyen-lop.md` mục 4; 43b thay N140 ở chuyển lớp, đổi GV): Case, PA sang GV mới ĐÚNG NGÀY, không chờ GV cũ ghi kỳ
 * cuối, không phải bấm Tiếp tục / Dừng hẳn. GV nghỉ, mất vai và 26 Case đang treo giữ luật cũ (N140, N219, N325).
 * Chạy đúng đường thật: `chuyenNgayCoHoanTac` + `raLenh` · `chotCaLop` · `luuPhanCong` · `hoanTacChuyenNgay` · `quetLenhDenHan`.
 */
import fs from 'node:fs';
import path from 'node:path';

export async function runPrDot43bTests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  if (!conn) return;
  console.log('\nĐợt 43b — Case sang GV mới đúng ngày');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const own: any = await import('../cases/owner.ts');
  const hcl: any = await import('../cases/hanChuyenLop.ts');
  const bg: any = await import('../classes/banGiao.ts');
  const cases: any = await import('../cases/cases.ts');
  const ss: any = await import('../cases/sosState.ts');
  const nhanSvc: any = await import('../cases/nhanCase.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const pcg: any = await import('../classes/phanCongGv.ts');
  const soNv: any = await import('../phanTich/soNghiaVu.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const QL = P.mbManager;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const [A, B, C] = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY ur.user_id LIMIT 3`, MB)
    .map((r) => r.user_id as number);
  const ten = (u: number) => get('SELECT full_name n FROM users WHERE id = ?', u).n as string;
  const NOW = new Date().toISOString();
  const T1 = '2026-11-23', T2 = '2026-11-25', BD = '2026-10-20';
  const HAN = d.hanKyGhiKetQua(BD, T1) as string;   // hạn kỳ của A
  const NGAY_GOC = getConfig('demo_date');
  const ngay = (n: string) => { setConfig('demo_date', n); xoaNho(); };
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { ngay(T1); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); xoaNho(); }
  };
  let so = 0;
  type O = [skill: string | null, gv: number];   // null = GVCN · 'W' = ô Writing của lớp (FT: Task 1)
  const oW = (id: number, s: string | null) => (s !== 'W' ? s : get('SELECT kind k FROM classes WHERE id = ?', id).k === 'FT' ? 'writing1' : 'writing');
  const lop = (o: O[] = [], kind = 'FT') => {
    const bat = kind === 'FT' ? '2026-09-07' : '2026-10-05';
    const id = (intake.createClass(P.admin, { code: `MB 43B-${++so}`, branchId: MB, kind, isFastTrack: kind === 'FT', route: kind === 'FT' ? 'LT1' : null, startDate: bat,
      startPeriodId: week.ensurePeriod(bat).id }) as any).id as number;
    for (const [s, gv] of o) conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-09-01', 'active', ?)`)
      .run(gv, id, oW(id, s), s ? 0 : 1, NOW);
    return id;
  };
  const W = (gv: number): O[] => [['W', gv]];
  const themPa = (cid: number, u: number, kind = 'tutor') => Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, action_due, created_at)
    VALUES (?, ?, ?, 'started', ?, ?, ?, ?)`).run(cid, kind, kind === 'tutor' ? 'Học Tutor' : 'Bổ trợ', u, BD, HAN, NOW).lastInsertRowid);
  type Hv = { sid: number; cid: number; pa: number; khoa: string };
  const themCase = (sid: number, khoa: string | null, cat: string, chu = A): { cid: number; pa: number } => {
    const cyc = get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id;
    const cid = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, owner_user_id, status, created_at, origin_kind, dedup_key)
      VALUES (?, ?, ?, ?, ?, 'in_progress', ?, 'teacher_report', ?)`).run(sid, cyc, cat, cat, chu, NOW, khoa).lastInsertRowid);
    return { cid, pa: themPa(cid, chu) };
  };
  const hvTron = (lopId: number, ma?: string) => {
    const t1 = `Học viên Giả 43B ${++so}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-43B-${so}`, t1, util.normalizeName(t1), MB, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-10-05', ?)`).run(sid, lopId, NOW);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, ?, ?, 6, '2026-10-05', 'active', ?)`)
      .run(sid, ma ? null : 'LT1', ma ?? 'FT', NOW);
    return sid;
  };
  /** HV đang học `lopId`, một Case Writing của A có PA Tutor hạn `HAN` chưa ghi. */
  const hv = (lopId: number, ma?: string): Hv => {
    const sid = hvTron(lopId, ma), khoa = `43b:${sid}`;
    return { sid, ...themCase(sid, khoa, ma ? 'writing' : 'writing1'), khoa };
  };
  /** Head chuyển MỘT HV "Ngay hôm nay" → `dao`. `banGiao` = ô Tạo bàn giao. */
  const chuyen = (x: { sid: number }, den: number, n: string, banGiao = true): number => {
    ngay(n);
    const enr = llt.lopHienTaiCua(x.sid);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, llt.lopDichHopLe(den, enr.class_id), n, llt.tuCuoiKhoaCua(enr, n, undefined));
    const r = htcn.chuyenNgayCoHoanTac(QL, x.sid, [enr.class_id, den], () => lenh.raLenh(QL, { lopNguonId: enr.class_id, boiCanh, tuanChung: n,
      dongs: [lenh.dongTuBody({ studentId: x.sid, huong, toClassId: den, lyDo: 'Phép kiểm 43b', mucTieu: 6, banGiao })] }), (k: any) => k.daChuyen.includes(x.sid));
    assert(r.dao && get(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c === den, `tiền đề: chuyển ngay — ${JSON.stringify(r).slice(0, 300)}`);
    xoaNho();
    return r.dao;
  };
  const lui = (id: number, dao: number, loai: 'students' | 'classes' = 'students') => { xoaNho(); htcn.hoanTacChuyenNgay(QL, id, dao, loai); xoaNho(); };

  const giuDs = (cid: number) => all(`SELECT * FROM viec_han_lan WHERE loai IN ('cho_chuyen', 'cho_khep', 'cho_nhan') AND viec_id = ?`, cid);
  const giu = (cid: number) => giuDs(cid)[0];
  const cs = (cid: number) => get('SELECT owner_user_id u, dedup_key k, status FROM sos_cases WHERE id = ?', cid);
  const paCua = (id: number) => get('SELECT performer_user_id u, action_due h, status FROM case_interventions WHERE id = ?', id);
  const lanChuyen = (cid: number) => all(`SELECT loai, viec_id, han_cu, han_moi, nguoi_cu, ngay FROM viec_han_lan WHERE loai LIKE 'chuyen_lop:%'
    AND (viec_id = ?1 OR viec_id IN (SELECT id FROM case_interventions WHERE case_id = ?1)) ORDER BY id`, cid);
  const doiChu = (cid: number) => all(`SELECT old_value cu, new_value moi, actor_user_id boi FROM sos_case_history WHERE case_id = ? AND field = 'owner_user_id' ORDER BY id`, cid);

  const hocVien: any = await import('../students/students.ts');
  /* ——— Việc 1 */
  check('43b-1a · giaoCaseLo: cả lô về B, PA Bổ trợ ở lại A, mỗi Case một dòng lịch sử + một mốc; Case vừa đổi tay sang C giữ C; số câu không theo số Case', thu(() => {
    const X = lop(W(A));
    const mot = () => { const x = hv(X); return { ...x, bt: themPa(x.cid, A, 'bo_tro') }; };
    const ds = [mot(), mot(), mot()];
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(C, ds[2].cid);
    const kq = hcl.giaoCaseLo(ds.map((x) => ({ caseId: x.cid, cu: A, moi: B })), QL.userId, NOW);
    assert(JSON.stringify([...kq].sort((a, b) => a - b)) === JSON.stringify([ds[0].cid, ds[1].cid]), `Case đổi được: ${JSON.stringify(kq)}`);
    for (const x of ds.slice(0, 2)) {
      assert(cs(x.cid).u === B && paCua(x.pa).u === B && paCua(x.bt).u === A, `Case, PA Tutor về B, Bổ trợ ở A: ${JSON.stringify([cs(x.cid), paCua(x.pa), paCua(x.bt)])}`);
      assert(JSON.stringify(doiChu(x.cid)) === JSON.stringify([{ cu: String(A), moi: String(B), boi: QL.userId }]), `lịch sử chủ: ${JSON.stringify(doiChu(x.cid))}`);
      const moc = lanChuyen(x.cid).filter((r) => r.loai === 'chuyen_lop:moc');
      assert(moc.length === 1 && moc[0].nguoi_cu === A && moc[0].ngay === T1, `mốc: ${JSON.stringify(moc)}`);
      const ls = all(`SELECT new_value v FROM sos_case_history WHERE case_id = ? AND field = 'pa_performer'`, x.cid);
      assert(ls.length === 1 && ls[0].v.startsWith(`${ten(A)} → ${ten(B)}`), `lịch sử PA: ${JSON.stringify(ls)}`);
    }
    assert(cs(ds[2].cid).u === C && paCua(ds[2].pa).u === A && !doiChu(ds[2].cid).length && !lanChuyen(ds[2].cid).length, 'Case đã sang C: không đụng');
    const dem = (n: number) => {
      const v = Array.from({ length: n }, () => hv(X)), c0 = soCauSql();
      hcl.giaoCaseLo(v.map((x) => ({ caseId: x.cid, cu: A, moi: B })), QL.userId, NOW);
      return soCauSql() - c0;
    };
    const [m, b] = [dem(1), dem(4)];
    console.log(`    (đo: giaoCaseLo 1 Case ${m} câu · 4 Case ${b} câu)`);
    assert(m === b, `số câu theo số Case: ${m} → ${b}`);
  }));

  check('43b-1b · giaoChuCase giữ nguyên cách dùng cũ', thu(() => {
    const X = lop(W(A)), x = hv(X);
    assert(hcl.giaoChuCase(x.cid, C, B, null, NOW) === false && cs(x.cid).u === A, 'chủ khác → false, không ghi');
    assert(hcl.giaoChuCase(x.cid, A, B, null, NOW) === true && cs(x.cid).u === B, 'đúng chủ → đổi');
  }));

  /* ——— Việc 2 */
  const quet = () => { xoaNho(); hcl.banGiaoCaseCho(); xoaNho(); };
  const viecCua = (u: number, cid: number) => { xoaNho(); return (myWork(loadPrincipal(u), {}).items as any[]).filter((it) => it.caseId === cid).map((it) => it.key as string); };
  const suaDuoc = (u: number, cid: number) => { xoaNho(); return cases.suaDuocCase(loadPrincipal(u), cases.loadCase(cid)) as boolean; };
  const soKq = (sid: number) => { xoaNho(); return (soNv.tinhViecChiNhanh(MB) as any[]).filter((r) => r.kieu === 'ghi_ket_qua_pa' && r.hocVien === sid && !r.xongLuc); };
  /** Kỳ chưa ghi, đã tới hạn, tính cho ai (`Chưa làm`). */
  const chuaLam = (sid: number, homNay: string) => soKq(sid).filter((r) => r.khongTinh == null && r.han < homNay).map((r) => [r.nguoi, r.han]);
  const chuongNhan = (cid: number) => all(`SELECT * FROM notifications WHERE dedup_key LIKE ?`, `case_nhan:${cid}:%`).length;
  const hanMoi = (n: string) => d.hanTuNgay(n, d.paKyCua({ started_date: BD, cycle_started_on: null, so_buoi: null, followup_due: null, preset: 0, closed_reason: null, moc_quy_che: null, ky_4_tuan_tu: null })) as string;
  /** Case, PA ở hẳn `u`: không dòng giữ, không chuông "Nhận Case", khoá chống trùng đúng. */
  const oHan = (x: Hv, u: number, luc: string, khoa = x.khoa) => assert(cs(x.cid).u === u && paCua(x.pa).u === u && !giuDs(x.cid).length && cs(x.cid).k === khoa && cs(x.cid).status !== 'done' && !chuongNhan(x.cid),
    `${luc}: Case phải ở hẳn ${u} — ${JSON.stringify([cs(x.cid), paCua(x.pa), giuDs(x.cid), chuongNhan(x.cid)])}`);
  /** Chờ lớp có GV: ở A, MỘT dòng cờ `co`, không người nhận; A còn làm được. */
  const choGv = (x: Hv, luc: string, co = 1) => assert(cs(x.cid).u === A && paCua(x.pa).u === A && giuDs(x.cid).length === 1 && giu(x.cid).loai === 'cho_chuyen' && giu(x.cid).mac_dinh === co && giu(x.cid).nguoi_moi === null && !!cs(x.cid).k
    && suaDuoc(A, x.cid) && !suaDuoc(B, x.cid), `${luc}: phải chờ GV ở A — ${JSON.stringify([cs(x.cid), giuDs(x.cid)])}`);
  const khoaNay = (sid: number, cat = 'writing') => d.caseDedupKey({ category: cat, studentId: sid, cycleId: get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id });
  /* So CẢ DB (kể cả chuông) trước / sau Hoàn tác. */
  const BO = new Set(['audit_logs', 'ghi_dao', 'moc_he_thong', 'demo_config', 'viec_xong_nguoi']);
  const bang = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => !BO.has(b));
  const chup = () => new Map(bang.map((b) => [b, JSON.stringify(all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`))]));
  const giongTruoc = (truoc: Map<string, string>, luc: string, boQua: readonly string[] = []) => {
    const sau = chup(), khac = bang.filter((b) => truoc.get(b) !== sau.get(b) && !boQua.includes(b));
    assert(!khac.length, `${luc}: còn khác ở ${khac.map((b) => { const [a, z] = [truoc.get(b)!, sau.get(b)!].map((s) => (JSON.parse(s) as unknown[]).map((r) => JSON.stringify(r)));
      return `${b}: ${a.filter((r) => !z.includes(r))} → ${z.filter((r) => !a.includes(r))}`.slice(0, 700); }).join('\n        ')}`);
  };
  /* Hoàn tác lượt lưu phân công giữ lại nhật ký việc Đổi GV (đóng, không xoá) — có từ trước 43b, xem 43b-2p. */
  const VIEC_DOI_GV = ['tasks', 'task_history', 'viec_theo_doi', 'viec_nhan_tin', 'viec_nhan_tin_dong'];
  /** Head lưu phân công (hôm nay, hoặc từ tuần `tuan`) — nguyên bức tranh `o` của một hay nhiều lớp. */
  const luuNhieu = (ds: [number, O[]][], tuan?: string): number => {
    xoaNho();
    const r = pcg.luuPhanCong(QL, { lop: ds.map(([id, o]) => ({ classId: id, slots: o.map(([skill, userId]) => ({ userId, skill: oW(id, skill), isCore: !skill })) })), ...(tuan ? { hieuLuc: { loai: 'tuan', tuanId: week.ensurePeriod(tuan).id } } : {}) });
    xoaNho();
    return r.lo;
  };
  const luu = (id: number, o: O[], tuan?: string) => luuNhieu([[id, o]], tuan);
  const luiLuu = (lo: number) => { xoaNho(); pcg.hoanTacLuu(QL, { lo }); xoaNho(); };

  for (const bg of [true, false]) {
    const kieu = bg ? 'có tạo bàn giao' : 'không tạo bàn giao';
    check(`43b-2a · A → B giữa kỳ, ${kieu}: Case + PA về B ngay hôm chuyển, hạn tính từ hôm đó, không dòng chờ; A hết việc, B có; kỳ dở không tính thiếu cho ai`, thu(() => {
      const X = lop(W(A)), Y = lop(W(B)), x = hv(X);
      chuyen(x, Y, T1, bg);
      oHan(x, B, 'sau chuyển');
      assert(paCua(x.pa).h === hanMoi(T1), `hạn mới: ${paCua(x.pa).h} ≠ ${hanMoi(T1)}`);
      const l = lanChuyen(x.cid).filter((r) => r.loai === 'chuyen_lop:action_due');
      assert(l.length === 1 && l[0].han_cu === HAN && l[0].nguoi_cu === A && l[0].ngay === T1, `dòng đổi hạn: ${JSON.stringify(l)}`);
      assert(suaDuoc(B, x.cid) && !suaDuoc(A, x.cid), 'B sửa được, A chỉ xem');
      const h = paCua(x.pa).h;
      ngay(h);
      assert(!viecCua(A, x.cid).length && viecCua(B, x.cid).includes(`action:${x.pa}`), `việc: A ${viecCua(A, x.cid)} · B ${viecCua(B, x.cid)}`);
      assert(!chuaLam(x.sid, h).length, `không "Chưa làm": ${JSON.stringify(chuaLam(x.sid, h))}`);
    }));
    check(`43b-2b · A quá hạn rồi HV mới chuyển, ${kieu}: đúng một "Chưa làm" của A; A hết việc; B không bị đòi kỳ đó`, thu(() => {
      const X = lop(W(A)), Y = lop(W(B)), x = hv(X), n = d.addDaysIso(HAN, 1);
      chuyen(x, Y, n, bg);
      oHan(x, B, 'sau chuyển');
      assert(JSON.stringify(chuaLam(x.sid, n)) === JSON.stringify([[A, HAN]]), `Chưa làm: ${JSON.stringify(chuaLam(x.sid, n))}`);
      assert(!viecCua(A, x.cid).length && paCua(x.pa).h > n, `A còn việc ${viecCua(A, x.cid)}; hạn của B ${paCua(x.pa).h}`);
    }));
    check(`43b-2c · A → B → A, ${kieu}: Case về A, hạn tính từ ngày về; Hoàn tác từng lần: cả DB y như trước`, thu(() => {
      const X = lop(W(A)), Y = lop(W(B)), x = hv(X);
      const goc = chup(), d1 = chuyen(x, Y, T1, bg), giua = chup(), d2 = chuyen(x, X, T2, bg);
      oHan(x, A, 'về A');
      assert(paCua(x.pa).h === hanMoi(T2), `hạn: ${paCua(x.pa).h}`);
      lui(x.sid, d2); giongTruoc(giua, 'Hoàn tác lần 2');
      lui(x.sid, d1); giongTruoc(goc, 'Hoàn tác lần 1');
    }));
    check(`43b-2d · Lớp mới chưa có GV, ${kieu}: Case ở A (một dòng cờ 1), A vẫn ghi được, vẫn có việc; xếp B → quét một lượt là sang B, không cần kỳ cuối; Hoàn tác lần chuyển trả nguyên`, thu(() => {
      const X = lop(W(A)), Y = lop(), x = hv(X);
      const goc = chup(), d1 = chuyen(x, Y, T1, bg);
      choGv(x, 'sau chuyển');
      quet(); choGv(x, 'quét');
      lui(x.sid, d1); giongTruoc(goc, 'Hoàn tác');
      chuyen(x, Y, T1, bg);
      ngay(HAN); assert(viecCua(A, x.cid).includes(`action:${x.pa}`), `A còn việc: ${viecCua(A, x.cid)}`);
      ngay(T2);
      luu(Y, W(B)); quet();
      oHan(x, B, 'B có GV');
      assert(lanChuyen(x.cid).every((r) => r.ngay === T2) && paCua(x.pa).h === hanMoi(T2), `đổi người đúng ngày Case sang: ${JSON.stringify(lanChuyen(x.cid))}`);
    }));
    check(`43b-2g · (N261) lớp nguồn có 2 HV đi 2 lớp, ${kieu}: mỗi Case về đúng GV lớp mình`, thu(() => {
      const X = lop(W(A)), Y = lop(W(B)), Z = lop(W(C)), x = hv(X), y = hv(X), o = hv(X);
      chuyen(x, Y, T1, bg); chuyen(y, Z, T1, bg);
      oHan(x, B, 'HV 1'); oHan(y, C, 'HV 2'); oHan(o, A, 'HV ở lại');
    }));
  }

  check('43b-2d2 · Lớp mới có GVCN mà thiếu GV Writing: GVCN nhận ngay (32f-6)', thu(() => {
    const X = lop(W(A)), Y = lop([[null, B]]), x = hv(X);
    chuyen(x, Y, T1);
    oHan(x, B, 'GVCN nhận');
  }));

  check('43b-2d3 · A quá hạn trong lúc chờ lớp có GV: kỳ đó của A, B nhận từ ngày được xếp', thu(() => {
    const X = lop(W(A)), Y = lop(), x = hv(X), n = d.addDaysIso(HAN, 1);
    chuyen(x, Y, T1);
    ngay(n);
    luu(Y, W(B)); quet();
    oHan(x, B, 'B có GV');
    assert(JSON.stringify(chuaLam(x.sid, n)) === JSON.stringify([[A, HAN]]), `Chưa làm: ${JSON.stringify(chuaLam(x.sid, n))}`);
  }));

  check('43b-2e · Hẹn thứ Hai 30/11: trước đó Case ở A, không dòng chờ; tới ngày quét là B', thu(() => {
    const X = lop(W(A)), Y = lop(W(B)), x = hv(X);
    const enr = llt.lopHienTaiCua(x.sid), n = '2026-11-30';
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, llt.lopDichHopLe(Y, enr.class_id), n, llt.tuCuoiKhoaCua(enr, n, undefined));
    lenh.raLenh(QL, { lopNguonId: X, boiCanh, tuanChung: n, dongs: [lenh.dongTuBody({ studentId: x.sid, huong, toClassId: Y, lyDo: 'Phép kiểm 43b', mucTieu: 6, tuan: n })] });
    quet();
    oHan(x, A, 'trước ngày hẹn');
    ngay(n); lenh.quetLenhDenHan(); xoaNho();
    oHan(x, B, 'tới ngày hẹn');
    assert(lanChuyen(x.cid).every((r) => r.ngay === n), `mốc: ${JSON.stringify(lanChuyen(x.cid))}`);
  }));

  const chot = (v: Hv, tu: number, den: number, n: string, huong = 'hoc_lai'): number => {
    ngay(n);
    const r = htcn.chotCaLop(QL, tu, { tuanChung: null, dongs: [{ studentId: v.sid, huong, toClassId: den, tuan: n, lyDo: 'Phép kiểm 43b' }] });
    assert(r.dao && r.daChuyen.includes(v.sid), `tiền đề: chốt — ${JSON.stringify(r).slice(0, 300)}`);
    xoaNho();
    return r.dao;
  };
  check('43b-2h · Cuối khoá cả lớp (`chotCaLop`) A → B → A và sang lớp chưa có GV: Case sang ngay, khoá theo lộ trình mới; Hoàn tác từng lần y như trước', thu(() => {
    const X = lop(W(A), 'BE'), Y = lop(W(B), 'BE'), Z = lop([], 'BE'), x = hv(X, 'BE'), y = hv(X, 'BE');
    hv(X, 'BE'); hv(Y, 'BE'); hv(Z, 'BE');   // lớp còn HV khác, không tự kết thúc
    const goc = chup(), d1 = chot(x, X, Y, T1);
    oHan(x, B, 'cả lớp sang B', khoaNay(x.sid));
    assert(paCua(x.pa).h === hanMoi(T1), `hạn: ${paCua(x.pa).h}`);
    const giua = chup(), d2 = chot(x, Y, X, T2);
    oHan(x, A, 'cả lớp về A', khoaNay(x.sid));
    lui(Y, d2, 'classes'); giongTruoc(giua, 'Hoàn tác lần 2');
    lui(X, d1, 'classes'); giongTruoc(goc, 'Hoàn tác lần 1');
    chot(y, X, Z, T1);
    choGv(y, 'lớp chưa có GV');
    assert(giu(y.cid).han_cu === khoaNay(y.sid), `khoá cất ở dòng giữ: ${giu(y.cid).han_cu}`);
    luu(Z, W(C)); quet();
    oHan(y, C, 'Z có GV', khoaNay(y.sid));
  }));

  check('43b-2i · A nghỉ, mất vai: giữ y luật cũ — Case ở A tới hết kỳ cuối (Head làm thay), dòng cờ 0, xong kỳ cuối mới mời B', thu(() => {
    const X = lop([['W', A], [null, B]]), x = hv(X);
    conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`).run(A);
    xoaNho(); own.chuyenViecNguoiNghi(A, P.admin.userId, NOW, { chiNhanhIds: [MB] }); quet();
    assert(cs(x.cid).u === A && giu(x.cid)?.loai === 'cho_chuyen' && giu(x.cid).mac_dinh === 0, `giữ ở A: ${JSON.stringify([cs(x.cid), giuDs(x.cid)])}`);
    conn.prepare(`UPDATE case_interventions SET action_due = date(action_due, '+28 days') WHERE id = ?`).run(x.pa);
    quet();
    assert(cs(x.cid).u === A && giu(x.cid)?.loai === 'cho_nhan' && giu(x.cid).nguoi_moi === B && giu(x.cid).mac_dinh === 0 && chuongNhan(x.cid) === 1, `chờ B nhận: ${JSON.stringify(giuDs(x.cid))}`);
  }));

  check('43b-2k · Case đang treo từ trước (dòng cờ 0): vẫn chờ kỳ cuối rồi mời nhận, Tiếp tục mới sang', thu(() => {
    const X = lop(W(B)), x = hv(X);
    own.henChuyenCase([{ caseId: x.cid, nguoiCu: A, moc: T1 }], null);
    quet();
    assert(cs(x.cid).u === A && giu(x.cid)?.loai === 'cho_chuyen' && giu(x.cid).mac_dinh === 0, `chờ kỳ cuối: ${JSON.stringify(giuDs(x.cid))}`);
    conn.prepare(`UPDATE case_interventions SET action_due = date(action_due, '+28 days') WHERE id = ?`).run(x.pa);
    xoaNho(); ss.dongBoTrangThaiCase(x.cid); xoaNho();
    assert(cs(x.cid).u === A && giu(x.cid)?.loai === 'cho_nhan' && giu(x.cid).nguoi_moi === B, `chờ nhận: ${JSON.stringify(giuDs(x.cid))}`);
    nhanSvc.nhanCase(loadPrincipal(B), x.cid, { chon: 'tiep_tuc' }); xoaNho();
    assert(cs(x.cid).u === B && !giuDs(x.cid).length && cs(x.cid).k === x.khoa, `B nhận: ${JSON.stringify(cs(x.cid))}`);
  }));

  for (const loai of ['cho_chuyen', 'cho_nhan']) {
    check(`43b-2m · Case đang treo (${loai}, cờ 0) mà HV chuyển tiếp: sang thẳng GV lớp mới, chuông cũ gỡ; Hoàn tác → dòng treo cũ y nguyên`, thu(() => {
      const X = lop(W(B)), Z = lop(W(C)), x = hv(X), n = d.addDaysIso(HAN, 8);
      own.henChuyenCase([{ caseId: x.cid, nguoiCu: A, moc: T1 }], null);
      if (loai === 'cho_nhan') { conn.prepare(`UPDATE case_interventions SET action_due = date(action_due, '+28 days') WHERE id = ?`).run(x.pa); quet(); }
      assert(giu(x.cid)?.loai === loai, `tiền đề: ${JSON.stringify(giuDs(x.cid))}`);
      /* So đúng Case này: tới ngày `n` việc quá hạn khác của DB mẫu cũng tự chạy. */
      const canh = () => JSON.stringify([giuDs(x.cid), cs(x.cid), paCua(x.pa), lanChuyen(x.cid), all(`SELECT id, user_id, title, read_at FROM notifications WHERE dedup_key LIKE ?`, `case_nhan:${x.cid}:%`), doiChu(x.cid)]);
      const goc = canh(), dao = chuyen(x, Z, n);
      oHan(x, C, 'chuyển tiếp');
      const cua = chuaLam(x.sid, n);
      assert(loai === 'cho_nhan' ? !cua.length : JSON.stringify(cua) === JSON.stringify([[A, HAN]]), `Chưa làm của A: ${JSON.stringify(cua)}`);
      lui(x.sid, dao);
      assert(canh() === goc, `Hoàn tác: ${goc} → ${canh()}`);
    }));
  }
  check('43b-2m2 · A đã xong kỳ cuối, kỳ kế quá hạn trong lúc chờ B nhận rồi HV chuyển tiếp: kỳ khoảng chờ không tính cho ai', thu(() => {
    const X = lop(W(B)), Z = lop(W(C)), x = hv(X);
    own.henChuyenCase([{ caseId: x.cid, nguoiCu: A, moc: T1 }], null);
    conn.prepare(`UPDATE case_interventions SET action_due = date(action_due, '+28 days') WHERE id = ?`).run(x.pa);
    quet();
    const ke = paCua(x.pa).h, n = d.addDaysIso(ke, 1);
    chuyen(x, Z, n);
    oHan(x, C, 'chuyển tiếp');
    assert(!chuaLam(x.sid, n).length, `Chưa làm: ${JSON.stringify(chuaLam(x.sid, n))}`);
  }));

  check('43b-2n · Người nhận chọn tay (`receiverUserId`): Case đi thẳng A → C, không qua GV lớp mới', thu(() => {
    const X = lop(W(A)), Y = lop(W(B)), x = hv(X);
    llt.apDungMotDong(QL, { sid: x.sid, toClassId: Y, ngay: T1, lyDo: 'Phép kiểm 43b', boiCanh: 'giua-khoa', nguoiNhan: { [x.cid]: C } }); xoaNho();
    oHan(x, C, 'chọn tay');
    assert(doiChu(x.cid).length === 1 && lanChuyen(x.cid).filter((r) => r.loai === 'chuyen_lop:moc').length === 1, `một lần đổi chủ: ${JSON.stringify(doiChu(x.cid))}`);
  }));

  check('43b-2p · Đổi GV hôm nay: Case + PA sang B ngay; Hoàn tác lượt lưu trả nguyên; A → B → A trong ngày: Case ở A; lưu một lượt hai lớp cũng vậy', thu(() => {
    const X = lop(W(A)), Y = lop(W(A)), x = hv(X), y = hv(Y);
    const T = lop(W(A)); hvTron(T);
    const nen = chup(); luiLuu(luu(T, W(B)));
    const sau = chup(), khac = bang.filter((b) => nen.get(b) !== sau.get(b));
    assert(khac.every((b) => VIEC_DOI_GV.includes(b)), `lớp không Case, Hoàn tác: ${khac}`);
    const goc = chup(), lo = luu(X, W(B));
    oHan(x, B, 'B nhận lớp'); oHan(y, A, 'lớp kia');
    luiLuu(lo); giongTruoc(goc, 'Hoàn tác lưu', VIEC_DOI_GV);
    luu(X, W(B)); luu(X, W(A));
    oHan(x, A, 'A → B → A');
    const giua = chup(), lo2 = luuNhieu([[X, W(B)], [Y, W(C)]]);
    oHan(x, B, 'lưu 2 lớp'); oHan(y, C, 'lưu 2 lớp');
    luiLuu(lo2); giongTruoc(giua, 'Hoàn tác lưu 2 lớp', [...VIEC_DOI_GV, 'notifications']);   // tin nhận / thôi lớp của lượt lưu trước ghi lại giờ — như trước 43b
  }));

  check('43b-2q · Ô GV để trống (câu ⑤): Case ở A chờ GV đúng môn, GVCN không nhận thay; A về lại → hết chờ; xếp B → sang B; Hoàn tác trả nguyên', thu(() => {
    const CN: O[] = [[null, C], ['listening', C]], X = lop([...CN, ['W', A]]), Y = lop(W(A)), x = hv(X), y = hv(Y);
    const goc = chup(), lo = luu(X, CN);
    choGv(x, 'để trống', 2);
    quet(); choGv(x, 'quét', 2);
    luiLuu(lo); giongTruoc(goc, 'Hoàn tác', VIEC_DOI_GV);
    luu(X, CN); luu(X, [...CN, ['W', A]]); quet();
    oHan(x, A, 'A dạy lại');
    luu(X, CN); luu(X, [...CN, ['W', B]]); quet();
    oHan(x, B, 'xếp B');
    const g2 = chup(), lo2 = luuNhieu([[X, CN], [Y, []]]);
    assert(giu(y.cid)?.mac_dinh === 2 && giu(x.cid)?.mac_dinh === 2, `lưu nhiều lớp: ${JSON.stringify([giuDs(x.cid), giuDs(y.cid)])}`);
    luiLuu(lo2); giongTruoc(g2, 'Hoàn tác lưu 2 lớp', [...VIEC_DOI_GV, 'notifications']);
  }));

  check('43b-2r · Chuyển 1 Case và 4 Case tốn cùng số câu', thu(() => {
    const dem = (them: number) => {
      const X = lop(W(A)), Y = lop(W(B)), x = hv(X);
      for (let i = 0; i < them; i++) themCase(x.sid, null, 'writing1');
      return chayTrongRequest('POST', () => { const c0 = soCauSql(); chuyen(x, Y, T1); return soCauSql() - c0; });   // nhớ câu đọc như request thật
    };
    dem(0);
    const [m, b] = [dem(0), dem(3)];
    console.log(`    (đo: chuyển ngay 1 Case ${m} câu · 4 Case ${b} câu)`);
    assert(b <= m, `số câu theo số Case: ${m} → ${b}`);
  }));
  const treo = (await import('./treoCu.ts')).treoCu(conn, hcl, xoaNho);
  /* ------------------------------------------------------------------ Việc 3 · số trong tin nhận lớp và hộp Lưu */
  const tinLop = (u: number, tu: number) => all(`SELECT title FROM notifications WHERE user_id = ? AND kind = 'phan_cong_moi' AND id > ? ORDER BY id`, u, tu).map((r) => r.title as string);
  const tinCuoi = () => get('SELECT COALESCE(MAX(id), 0) n FROM notifications').n as number;
  const slot = (id: number, o: O[]) => ({ classId: id, slots: o.map(([skill, userId]) => ({ userId, skill: oW(id, skill), isCore: !skill })) });
  const hop = (ds: [number, O[]][]) => { xoaNho(); const r = pcg.xemTruocLuu(QL, { lop: ds.map(([id, o]) => slot(id, o)) }); xoaNho(); return d.casePaLuuPc(r.lop.flatMap((l: any) => l.cap), r.lop.flatMap((l: any) => l.nhanThem)); };
  const ma = (id: number) => get('SELECT code c FROM classes WHERE id = ?', id).c as string;

  check('43b-3a · Đổi GV hôm nay: hộp Lưu, tin nhận lớp và Case thật cùng số (PA Bổ trợ ở lại A); B một tin, không lời mời; Hoàn tác trả nguyên; A → B → A thì về A', thu(() => {
    const X = lop(W(A)), x = hv(X), y = hv(X);
    themPa(x.cid, A, 'bo_tro');
    const goc = chup(), t0 = tinCuoi();
    assert(JSON.stringify(hop([[X, W(B)]])) === JSON.stringify([{ ai: B, soCase: 2, soPa: 2 }]), `hộp: ${JSON.stringify(hop([[X, W(B)]]))}`);
    giongTruoc(goc, 'xem trước không ghi');
    const lo = luu(X, W(B));
    oHan(x, B, 'x'); oHan(y, B, 'y');
    assert(JSON.stringify(tinLop(B, t0)) === JSON.stringify([`Bạn nhận ${ma(X)} · W1 · 2 Case · 2 PA`]), `tin: ${JSON.stringify(tinLop(B, t0))}`);
    assert(!chuongNhan(x.cid) && !chuongNhan(y.cid), 'không lời mời từng Case');
    luiLuu(lo); giongTruoc(goc, 'Hoàn tác lưu', VIEC_DOI_GV);
    luu(X, W(B)); luu(X, W(A));
    oHan(x, A, 'A → B → A'); oHan(y, A, 'A → B → A');
  }));

  check('43b-3b · Hộp và tin đếm cả Case đang chờ lớp có GV, Case treo của người khác (kèm PA); lưu hai lớp mỗi lớp một tin đúng số', thu(() => {
    const X = lop(W(A)), Y = lop([[null, A]]), Z = lop(W(C)), x = hv(X), y = hv(X), z = hv(X);
    chuyen(y, Y, T1); oHan(y, A, 'GVCN lớp Y');
    luu(Y, []); choGv(y, 'Y chưa có GV', 1);
    chuyen(z, Z, T1); treo(z.cid, A, T1);
    const t0 = tinCuoi();
    const h = hop([[X, W(B)], [Y, W(B)], [Z, W(B)]]);
    assert(JSON.stringify(h) === JSON.stringify([{ ai: B, soCase: 3, soPa: 3 }]), `hộp: ${JSON.stringify(h)}`);
    luuNhieu([[X, W(B)], [Y, W(B)], [Z, W(B)]]);
    for (const v of [x, y, z]) oHan(v, B, 'B nhận');
    assert(JSON.stringify(tinLop(B, t0)) === JSON.stringify([X, Y, Z].map((l) => `Bạn nhận ${ma(l)} · W1 · 1 Case · 1 PA`)), `tin: ${JSON.stringify(tinLop(B, t0))}`);
  }));

  check('43b-3c · Hẹn từ tuần sau: trước ngày đó Case ở A, chưa tin; tới ngày thì sang B, tin đúng số', thu(() => {
    const X = lop(W(A)), x = hv(X), t0 = tinCuoi();
    luu(X, W(B), '2026-11-30');
    quet(); oHan(x, A, 'trước ngày hẹn'); assert(!tinLop(B, t0).some((t) => /Case/.test(t)), 'chưa tới ngày mà báo số Case');
    ngay('2026-11-30'); pcg.apDoiDenHan('2026-11-30'); xoaNho();
    oHan(x, B, 'tới ngày');
    assert(JSON.stringify(tinLop(B, t0)) === JSON.stringify([`Bạn nhận ${ma(X)} · W1 · 1 Case · 1 PA`]), `tin: ${JSON.stringify(tinLop(B, t0))}`);
  }));
  /* ------------------------------------------------------------------ Việc 4 · tin "Nhận Case · n HV", N629: mỗi lần chuyển một tin mỗi GV */
  const tinNhan = (u: number) => all(`SELECT title, body, kind, entity_type et, entity_id ei, duong, loai, cua_ban cb, hv, read_at doc, dedup_key k FROM notifications WHERE user_id = ? AND dedup_key LIKE 'nhan_case:%' AND entity_id IN (SELECT id FROM classes WHERE code LIKE 'MB 43B-%') ORDER BY id`, u);
  const docHet = () => { conn.prepare(`UPDATE notifications SET read_at = ? WHERE read_at IS NULL`).run(NOW); xoaNho(); };
  const tieuDe = (u: number) => tinNhan(u).map((t) => t.title as string);

  check('43b-4a · 3 HV (4 Case) sang lớp của B lần lượt cùng ngày: mỗi lần một tin (N629), tin trước giữ nguyên, đã đọc không bật lại; Hoàn tác thứ tự nào cũng được, chỉ gỡ tin của HV đó; HV không Case không tin', thu(() => {
    const X = lop(W(A)), Y = lop(W(B)), ds = [hv(X), hv(X), hv(X)], tron = hvTron(X);
    themCase(ds[0].sid, null, 'writing1');
    const goc = chup();
    const dao = ds.map((x, i) => {
      const id = chuyen(x, Y, T1);
      const t = tinNhan(B);
      assert(t.length === i + 1 && t.every((y, k) => y.title === 'Nhận Case · 1 HV' && y.hv === JSON.stringify([ds[k].sid]) && (y.doc === null) === (k === i)), `HV ${i + 1}: ${JSON.stringify(t)}`);
      docHet();
      return id;
    });
    const t = tinNhan(B)[0], tenA = get('SELECT full_name n FROM users WHERE id = ?', A).n;
    assert(t.body === `${ma(Y)} · từ ${tenA}` && t.kind === 'case_giao' && t.et === 'class' && t.ei === Y && t.duong === `/hoc-vien/lop/${Y}` && t.loai === 'viec_moi' && t.cb === 1 && t.k.startsWith(`nhan_case:${Y}:${B}:${T1}:`), `tin: ${JSON.stringify(t)}`);
    const d0 = chuyen({ sid: tron }, Y, T1);
    assert(tinNhan(B).length === 3 && tinNhan(B).every((y) => y.doc !== null), 'HV không Case: không thêm tin');
    lui(tron, d0);
    const con = () => tinNhan(B).map((y) => JSON.parse(y.hv)[0]).join();
    lui(ds[2].sid, dao[2]); assert(con() === [ds[0].sid, ds[1].sid].join(), `Hoàn tác HV cuối: ${tieuDe(B)}`);
    lui(ds[0].sid, dao[0]); assert(con() === String(ds[1].sid), `Hoàn tác HV đầu trước: ${tieuDe(B)}`);
    lui(ds[1].sid, dao[1]); assert(!tinNhan(B).length, `Hoàn tác hết: ${tieuDe(B)}`);
    giongTruoc(goc, 'Hoàn tác hết', ['notifications']);
  }));

  check('43b-4b · Cả lớp cuối khoá một lượt: mỗi GV lớp mới một tin đúng số HV; Hoàn tác cả lượt: hết tin', thu(() => {
    const X = lop(W(A), 'FOU'), Y = lop(W(B), 'FOU'), ds = [hv(X, 'FOU'), hv(X, 'FOU'), hv(X, 'FOU')];
    hv(X, 'FOU');   // lớp còn HV khác, không tự kết thúc
    ngay(T1);
    const dao = htcn.chotCaLop(QL, X, { tuanChung: null, dongs: ds.map((x) => ({ studentId: x.sid, huong: 'hoc_lai', toClassId: Y, tuan: T1, lyDo: 'Phép kiểm 43b' })) }).dao; xoaNho();
    assert(tieuDe(B).join() === 'Nhận Case · 3 HV', `tin: ${JSON.stringify(tinNhan(B))}`);
    lui(X, dao, 'classes');
    assert(!tinNhan(B).length, `Hoàn tác: ${tieuDe(B)}`);
  }));

  check('43b-4c · Lớp chưa có GV: không tin; Case sang lúc lưu phân công thì chỉ tin nhận lớp; sang lúc quét thì có tin. Người bấm nhận Case của chính mình: không tin. A → B → A: A có tin, đếm theo hiện tại', thu(() => {
    const X = lop(W(A)), Y = lop(), Z = lop(), x = hv(X), y = hv(X);
    chuyen(x, Y, T1); chuyen(y, Z, T1);
    assert(![Y, Z].some((l) => all('SELECT 1 FROM notifications WHERE dedup_key LIKE ?', `nhan_case:${l}:%`).length), 'chưa có GV');
    luu(Y, W(B));
    oHan(x, B, 'lưu phân công'); assert(!tinNhan(B).length, 'lưu phân công: tin nhận lớp đã nói');
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, 'writing1', 0, '2026-09-01', 'active', ?)`).run(C, Z, NOW);
    quet();
    oHan(y, C, 'quét'); assert(tieuDe(C).join() === 'Nhận Case · 1 HV', `quét: ${tieuDe(C)}`);
    conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', ? FROM roles WHERE key = 'teacher'`).run(QL.userId, MB, NOW); xoaNho();
    const V = lop(W(QL.userId)), v = hv(X);
    chuyen(v, V, T1);
    assert(cs(v.cid).u === QL.userId && !tinNhan(QL.userId).length, 'chính người bấm');
    chuyen(y, X, T1);
    assert(tieuDe(A).join() === 'Nhận Case · 1 HV' && tinNhan(A)[0].body.endsWith(`từ ${get('SELECT full_name n FROM users WHERE id = ?', C).n}`), `về A: ${JSON.stringify(tinNhan(A))}`);
  }));
  check('43b-2s · Chuyển lùi ngày (gần, xa): hạn của B đếm từ hôm nay, B không nhận hạn đã qua', thu(() => {
    for (const [n, tu] of [['2026-11-16', T1], ['2026-10-12', T1]] as const) {
      const X = lop(W(A)), Y = lop(W(B)), x = hv(X);
      conn.prepare('UPDATE enrollments SET started_at = ? WHERE student_id = ?').run('2026-09-07', x.sid); xoaNho();
      hocVien.transferStudent(QL, x.sid, Y, n, 'Phép kiểm 43b', { note: 'Phép kiểm 43b' }); xoaNho();
      assert(cs(x.cid).u === B && paCua(x.pa).h === hanMoi(tu), `chuyển từ ${n}: ${JSON.stringify([cs(x.cid), paCua(x.pa)])} ≠ ${hanMoi(tu)}`);
    }
  }));

  /* PTA rà PR 3629: `kyMoiKhiDoiLop` chạy sau từng tính lại hạn của người nhận theo ngày lùi — kỳ 2 tuần không lộ, kỳ 4 tuần thì B nhận PA đã quá hạn. */
  const hanSvc: any = await import('../../../shared/domain/hanMacDinh.ts');
  const chSvc: any = await import('../platform/cauHinh.ts');
  const bonTuan = (fn: () => void) => () => {
    try {
      thu(() => {
        conn.exec(`DELETE FROM cau_hinh_phien_ban WHERE loai = 'han_mac_dinh'`);
        /* Ba bản hạn như DB thật; 17:00 UTC hôm trước = 00:00 giờ VN ngày hiệu lực. */
        for (const [luc, kyTuan] of [['2026-12-22', 2], ['2026-12-26', 4]] as const) conn.prepare(`INSERT INTO cau_hinh_phien_ban (loai, du_lieu, tao_luc) VALUES ('han_mac_dinh', ?, ?)`)
          .run(JSON.stringify({ ...hanSvc.HAN_MAC_DINH_GOC, ghi_kq_pa: { kyTuan, thu: 5 } }), `${luc}T17:00:00.000Z`);
        chSvc.xoaNhoHan(); fn();
      })();
    } finally { chSvc.xoaNhoHan(); xoaNho(); }
  };
  /** HV có PA bắt đầu 28/12/26, hạn kỳ đang chạy `han`. */
  const hv4 = (lopId: number, han: string, ma?: string) => {
    const x = hv(lopId, ma);
    conn.prepare('UPDATE case_interventions SET started_date = ?, action_due = ? WHERE id = ?').run('2026-12-28', han, x.pa); xoaNho();
    return x;
  };
  check('43b-2t · PA kỳ 4 tuần, chuyển một HV lùi ngày: hạn của B đếm từ hôm nay, không từ ngày lùi; Case ở nguyên GV vẫn đếm từ ngày vào lớp', bonTuan(() => {
    for (const [nay, tu, han, mong] of [['2027-02-24', '2027-01-20', '2027-02-25', '2027-03-25'], ['2027-01-20', '2027-01-11', '2027-01-28', '2027-02-18']] as const) for (const den of nay === '2027-01-20' ? [B, A] : [B]) {
      ngay(nay);
      const X = lop(W(A)), Y = lop(W(den)), x = hv4(X, han);
      hocVien.transferStudent(QL, x.sid, Y, tu, 'Phép kiểm 43b', { note: 'Phép kiểm 43b' }); xoaNho();
      assert(cs(x.cid).u === den && paCua(x.pa).h === (den === B ? mong : '2027-02-11'), `${nay}, chuyển từ ${tu}, ${den === B ? 'sang B' : 'ở nguyên A'}: ${JSON.stringify([cs(x.cid), paCua(x.pa)])}`);
    }
  }));
  check('43b-2t2 · PA kỳ 4 tuần, lệnh hẹn thi hành trễ (một HV, cả lớp cuối khoá): hạn của B đếm từ hôm thi hành', bonTuan(() => {
    for (const kieu of ['một HV', 'cả lớp'] as const) {
      ngay('2027-01-20');
      const ma = kieu === 'cả lớp' ? 'BE' : undefined, X = lop(W(A), ma), Y = lop(W(B), ma), x = hv4(X, '2027-02-25', ma), n = '2027-01-25';
      hv(X, ma); hv(Y, ma);
      const enr = llt.lopHienTaiCua(x.sid);
      const { boiCanh, huong } = ma ? { boiCanh: 'cuoi-khoa', huong: 'hoc_lai' } : llt.huongChuyenMotEm(enr, llt.lopDichHopLe(Y, enr.class_id), n, llt.tuCuoiKhoaCua(enr, n, undefined));
      lenh.raLenh(QL, { lopNguonId: X, boiCanh, tuanChung: n, dongs: [lenh.dongTuBody({ studentId: x.sid, huong, toClassId: Y, lyDo: 'Phép kiểm 43b', mucTieu: 6, tuan: n })] });
      ngay('2027-02-10'); lenh.quetLenhDenHan(); xoaNho();
      assert(cs(x.cid).u === B && paCua(x.pa).h === '2027-03-11', `${kieu}: ${JSON.stringify([cs(x.cid), paCua(x.pa), get('SELECT trang_thai, loi FROM lenh_chuyen_lop WHERE student_id = ?', x.sid)])}`);
    }
  }));

  /* ------------------------------------------------------------------ Việc 5 · Case ghi nhận từ ai, kỳ lúc chuyển, chờ phân công GV */
  const xem = (cid: number, u = QL.userId) => { xoaNho(); const r: any = cases.caseDetail(u === QL.userId ? QL : loadPrincipal(u), cid); xoaNho(); return { bg: r.banGiao, tu: r.nhanTu, ky: r.kyChuyen, mon: r.choGvMon, sua: r.viewer.canEdit }; };
  const tenCua = (u: number) => get('SELECT full_name n FROM users WHERE id = ?', u).n as string;
  const giong = (a: unknown, b: unknown, luc: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${luc}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

  check('43b-5a · Chuyển lớp giữa kỳ: "Nhận từ A · 23/11 · Chuyển lớp", kỳ dở không là nợ; về lại A: nhận từ B, còn đủ hai kỳ; Case chưa chuyển: không có gì', thu(() => {
    const X = lop(W(A)), Y = lop(W(B)), x = hv(X);
    giong(xem(x.cid), { bg: null, tu: null, ky: [], mon: false, sua: true }, 'chưa chuyển');
    chuyen(x, Y, T1);
    const k1 = { paId: x.pa, han: HAN, ngay: T1, ten: tenCua(A), no: false, vi: 'chuyen-lop' };
    giong(xem(x.cid), { bg: null, tu: { ten: tenCua(A), ngay: T1, vi: 'chuyen-lop' }, ky: [k1], mon: false, sua: true }, 'A → B');
    const h2 = paCua(x.pa).h;
    chuyen(x, X, T2);
    const sau = xem(x.cid);
    giong(sau.tu, { ten: tenCua(B), ngay: T2, vi: 'chuyen-lop' }, 'về A');
    giong(sau.ky, [k1, { paId: x.pa, han: h2, ngay: T2, ten: tenCua(B), no: false, vi: 'chuyen-lop' }].filter((k) => k.han !== paCua(x.pa).h || k === k1), 'hai kỳ');
    hcl.giaoChuCase(x.cid, A, C, QL.userId, '2026-11-26T03:00:00.000Z'); conn.prepare(`DELETE FROM viec_han_lan WHERE loai = 'chuyen_lop:moc' AND viec_id = ? AND luc = '2026-11-26T03:00:00.000Z'`).run(x.cid);
    giong(xem(x.cid).tu, null, 'đổi người phụ trách tay sau đó: người giữ không nhận từ mốc cũ');
  }));

  check('43b-5b · A quá hạn rồi HV mới chuyển: kỳ đó là nợ của A; đổi GV cùng lớp: "Đổi GV"', thu(() => {
    const X = lop(W(A)), Y = lop(W(B)), x = hv(X), y = hv(X);
    ngay('2026-12-02'); chuyen(x, Y, '2026-12-02');
    giong(xem(x.cid).ky, [{ paId: x.pa, han: HAN, ngay: '2026-12-02', ten: tenCua(A), no: true, vi: 'chuyen-lop' }], 'nợ');
    ngay(T1); luu(X, W(C));
    const r = xem(y.cid);
    giong([r.tu, r.ky], [{ ten: tenCua(A), ngay: T1, vi: 'doi-gv' }, [{ paId: y.pa, han: HAN, ngay: T1, ten: tenCua(A), no: false, vi: 'doi-gv' }]], 'đổi GV');
  }));

  check('43b-5c · Lớp mới chưa có GV: "Chờ phân công GV", A vẫn sửa được; GVCN nhận thay: có dấu thiếu GV môn; Case treo từ trước vẫn như cũ; số câu đọc không theo số dòng (Case chờ thêm tối đa 2 câu tìm lớp HV, có từ trước)', thu(() => {
    const X = lop(W(A)), Y = lop(), Z = lop([[null, C], ['listening', C]]), x = hv(X), z = hv(X), t = hv(X);
    const cau = (cid: number) => { xoaNho(); return chayTrongRequest('GET', () => { const c0 = soCauSql(); cases.caseDetail(QL, cid); return soCauSql() - c0; }); };
    const c0 = cau(x.cid);
    chuyen(x, Y, T1);
    const r = xem(x.cid, A);
    giong([r.bg, r.tu, r.sua], [{ trangThai: 'cho_gv', nguoiCu: tenCua(A), lop: ma(Y), mon: 'writing1' }, null, true], 'chờ GV');
    chuyen(z, Z, T1);
    giong([xem(z.cid).bg, xem(z.cid).mon], [null, true], 'GVCN giữ thay');
    chuyen(t, lop(W(B)), T1); treo(t.cid, A, T1);
    assert(xem(t.cid).bg?.trangThai === 'giu', `treo: ${JSON.stringify(xem(t.cid))}`);
    assert([x, z, t].every((v) => cau(v.cid) <= c0 + 2), `số câu: ${c0} → ${[x, z, t].map((v) => cau(v.cid))}`);
  }));
  /* ------------------------------------------------------------------ Việc 6 · ba lỗi quanh chuyển lớp */
  const ktLop: any = await import('../classes/xoaKetThucLop.ts');
  const xoaTk: any = await import('../platform/xoaTaiKhoan.ts');
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts') as any;
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const loiCua = (fn: () => unknown): any => { xoaNho(); try { fn(); return null; } catch (e: any) { return e; } finally { xoaNho(); } };

  check('43b-6a · Admin kết thúc lớp có HV hẹn chuyển tới từ chi nhánh khác: báo ngay, đúng tên Head phải nhờ, không hỏi, không ghi; người có quyền cả hai: hỏi như cũ', thu(() => {
    const cp = get(`SELECT b.id, b.code FROM branches b WHERE b.code != 'MB' ORDER BY b.id LIMIT 1`);
    const ad = loadPrincipal(get(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'office_admin' AND ur.branch_id = ? AND ur.status = 'active'
      AND ur.user_id NOT IN (SELECT x.user_id FROM user_roles x WHERE x.branch_id = ? OR x.branch_id IS NULL) ORDER BY 1 LIMIT 1`, MB, cp.id).id);
    const X = lop(W(A)), Y = lop(W(B)), Z = lop(W(C)), x = hv(X), y = hv(Z);
    const hen = (v: { sid: number }, tu: number) => {
      const r: any = lenh.raLenh(P.admin, { lopNguonId: tu, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: v.sid, huong: 'chuyen_lop', toClassId: Y, tuan: '2026-12-07', lyDo: 'Phép kiểm 43b' }] });
      assert(r.ok.includes(v.sid), `tiền đề: hẹn chuyển — ${JSON.stringify(r)}`); xoaNho();
    };
    hen(y, Z);
    const e0 = loiCua(() => ktLop.ketThucLop(ad, Y));
    assert(e0?.status === 409 && e0.details?.canXacNhan, `cùng chi nhánh: hỏi như cũ — ${e0?.status} ${e0?.message}`);
    hen(x, X);
    conn.prepare('UPDATE classes SET branch_id = ? WHERE id = ?').run(cp.id, X); xoaNho();
    const goc = chup(), e = loiCua(() => ktLop.ketThucLop(ad, Y)), head = ten(headCua(cp.id)!);
    assert(e?.status === 400 && e.message === `1 HV hẹn chuyển từ ${ma(X)} sang lớp này. Nhờ ${head} huỷ trước.`, `báo: ${e?.status} ${e?.message}`);
    giongTruoc(goc, 'chưa ghi gì');
    conn.prepare(`UPDATE lenh_chuyen_lop SET boi_canh = 'cuoi-khoa', nguoi_ra_lenh = ? WHERE student_id = ? AND trang_thai = 'cho'`).run(QL.userId, x.sid);
    assert(loiCua(() => ktLop.ketThucLop(ad, Y))?.message.includes(`Nhờ ${ten(QL.userId)} huỷ trước`), 'Head chốt: nhờ đúng Head đó');
    const q = loiCua(() => ktLop.ketThucLop(P.admin, Y));
    assert(q?.status === 409 && q.details?.canXacNhan, `đủ quyền: hỏi như cũ — ${q?.status} ${q?.message}`);
  }));

  check('43b-6b · Case đang chờ B nhận, GV cũ A nghỉ rồi được khôi phục ngay: vẫn chờ B, đúng hạn, người mời như cũ, một chuông; Case A đang giữ chờ kỳ cuối vẫn như cũ', thu(() => {
    const X = lop(W(A)), x = hv(X), y = hv(X);
    for (const v of [x, y]) { chuyen(v, lop([['W', B], [null, C]]), T1); treo(v.cid, A, T1); }
    conn.prepare(`UPDATE case_interventions SET action_due = date(action_due, '+14 days') WHERE id = ?`).run(x.pa); xoaNho(); ss.dongBoTrangThaiCase(x.cid); xoaNho();   // A ghi xong kỳ cuối
    const cu = giu(x.cid), giuY = giu(y.cid);
    assert(cu.loai === 'cho_nhan' && cu.nguoi_moi === B && chuongNhan(x.cid) === 1 && giuY.loai === 'cho_chuyen', `tiền đề: ${JSON.stringify([cu, giuY])}`);
    ngay(T2);
    xoaNho(); voiXacNhan(() => xoaTk.xoaTaiKhoan(P.admin, A)); quet();
    assert(giu(x.cid)?.loai === 'cho_nhan' && giu(x.cid).luc !== cu.luc, `tiền đề: lời mời viết lại lúc A nghỉ — ${JSON.stringify(giu(x.cid))}`);
    xoaNho(); xoaTk.khoiPhucTaiKhoan(P.admin, A); quet();
    const bo = (r: any) => { const { id: _, ...k } = r ?? {}; return JSON.stringify(k); };
    assert(bo(giu(x.cid)) === bo(cu) && giuDs(x.cid).length === 1 && chuongNhan(x.cid) === 1 && cs(x.cid).u === A, `khôi phục: ${JSON.stringify([giu(x.cid), cu, chuongNhan(x.cid)])}`);
    assert(giu(y.cid)?.loai === 'cho_chuyen' && giu(y.cid).nguoi_moi === giuY.nguoi_moi && giu(y.cid).ngay === giuY.ngay, `còn kỳ cuối: ${JSON.stringify([giu(y.cid), giuY])}`);
  }));

  /* ================= 43b-2 (PR 2) · ba lỗi 43b-1 để lại */
  /** Case của `x` sinh từ một lượt Test ở lớp `lopId`. */
  const tuLuot = (x: Hv, lopId: number) => {
    const cy = get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, x.sid).id;
    const at = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?, ?, 1, 'mock', ?, ?, 'completed', ?)`)
      .run(cy, x.sid, lopId, week.ensurePeriod('2026-10-12').id, NOW).lastInsertRowid);
    conn.prepare('UPDATE sos_cases SET attempt_id = ? WHERE id = ?').run(at, x.cid); xoaNho();
  };
  check('43b-7a · Đổi GV ở lớp HV ĐANG học: Case có lượt Test ở lớp cũ sang GV mới (hộp, tin đúng số, Hoàn tác trả nguyên; lưu lẻ, lưu hai lớp, để trống ô như nhau); đổi GV ở lớp cũ không kéo Case của HV đã đi', thu(() => {
    const X = lop(W(A)), Y = lop(W(A)), x = hv(X), y = hv(X);
    tuLuot(x, X); tuLuot(y, X);
    chuyen(x, Y, T1); oHan(x, A, 'A dạy cả hai lớp');
    luiLuu(luu(Y, W(B)));   // sổ nghĩa vụ của lượt Test dựng tay ghi lần đầu ở đây, không tính vào phép so
    const goc = chup(), t0 = tinCuoi();
    assert(JSON.stringify(hop([[Y, W(B)]])) === JSON.stringify([{ ai: B, soCase: 1, soPa: 1 }]), `hộp: ${JSON.stringify(hop([[Y, W(B)]]))}`);
    let lo = luu(Y, W(B));
    oHan(x, B, 'đổi GV lớp đang học'); oHan(y, A, 'HV ở lại lớp cũ');
    assert(JSON.stringify(tinLop(B, t0)) === JSON.stringify([`Bạn nhận ${ma(Y)} · W1 · 1 Case · 1 PA`]), `tin: ${JSON.stringify(tinLop(B, t0))}`);
    luiLuu(lo); giongTruoc(goc, 'Hoàn tác', VIEC_DOI_GV);
    lo = luu(X, W(C)); oHan(x, A, 'đổi GV lớp cũ: Case ở GV đang dạy HV'); oHan(y, C, 'HV còn học lớp cũ'); luiLuu(lo);
    lo = luuNhieu([[X, W(C)], [Y, W(B)]]); oHan(x, B, 'lưu hai lớp'); oHan(y, C, 'lưu hai lớp'); luiLuu(lo);
    luu(Y, []); choGv(x, 'để trống ô', 2);
    luu(Y, W(B)); oHan(x, B, 'xếp người kế');
  }));
  check('43b-7b · Case đang treo từ trước có lượt Test ở lớp cũ: đổi GV lớp đang học không đụng tới; Case chưa có người vẫn theo lớp của lượt', thu(() => {
    const X = lop(W(A)), Y = lop(W(B)), x = hv(X), z = hv(X);
    tuLuot(x, X); tuLuot(z, X);
    chuyen(x, Y, T1); treo(x.cid, A, T1);
    const cu = JSON.stringify([giuDs(x.cid), cs(x.cid), paCua(x.pa)]);
    luu(Y, W(C));
    assert(JSON.stringify([giuDs(x.cid), cs(x.cid), paCua(x.pa)]) === cu, `Case treo bị đụng: ${cu} → ${JSON.stringify([giuDs(x.cid), cs(x.cid), paCua(x.pa)])}`);
    chuyen(z, Y, T1); conn.prepare('UPDATE sos_cases SET owner_user_id = NULL WHERE id = ?').run(z.cid); xoaNho();
    assert(own.caseThieuChuLop(X).includes(z.cid) && !own.caseThieuChuLop(Y).includes(z.cid), 'Case chưa có người: lớp của lượt, như cũ');
  }));
  check('43b-7c · Case ở nguyên GV, chuyển lùi xa: hạn tính lại mà đã qua thì lấy kỳ kế tiếp, không ai thành "Chưa làm"; kỳ đang nợ giữ hạn cũ', bonTuan(() => {
    for (const [nay, tu, han, mong] of [['2027-02-24', '2027-01-20', '2027-02-25', '2027-03-18'], ['2027-02-18', '2027-01-20', '2027-02-25', '2027-02-18'], ['2027-04-20', '2027-01-20', '2027-04-22', '2027-05-13'],
      ['2027-02-24', '2027-01-20', '2027-02-18', '2027-02-18']] as const) {
      ngay(nay);
      const X = lop(W(A)), Y = lop(W(A)), x = hv4(X, han);
      hocVien.transferStudent(QL, x.sid, Y, tu, 'Phép kiểm 43b', { note: 'Phép kiểm 43b' }); xoaNho();
      assert(cs(x.cid).u === A && paCua(x.pa).h === mong, `${nay}, chuyển từ ${tu}, hạn ${han}: ${JSON.stringify([cs(x.cid), paCua(x.pa)])} ≠ ${mong}`);
      if (mong >= nay) assert(!chuaLam(x.sid, nay).length, `${nay}: ${JSON.stringify(chuaLam(x.sid, nay))}`);
    }
  }));

  // ---------------------------------------------------------------- 43b-2 Việc 7: hiện Case đổi GV
  check('43b-7d · "Khi chuyển, web sẽ" và Hướng dẫn GV không còn nói GV cũ làm nốt kỳ cuối; Case tự đóng giữ nguyên chữ', () => {
    const nen = { nguonFt: true, dichFt: true, khoa: 'giu', routeNguon: 'LT1', routeDich: 'LT1', maNguon: null, mt0: null, target: null, veThuong: null, soCase: 2, dongCase: null, doiChiNhanh: false };
    const k = (o: any) => d.dongKhiChuyen({ ...nen, ...o }).khiChuyen as string[];
    assert(JSON.stringify(k({})) === JSON.stringify(['Giữ lộ trình FT LT1', 'MT chưa làm bài chuyển sang lớp mới']), JSON.stringify(k({})));
    assert(k({ nguonFt: false, maNguon: 'FOU', dongCase: 'ft' }).includes('2 Case đang mở: tự đóng “Lên FT”'), 'Lên FT');
    assert(k({ dichFt: false, dongCase: 'normal' }).includes('2 Case FT: GV cũ làm nốt kỳ cuối rồi tự đóng'), 'FT → thường');
    const hd = fs.readFileSync(path.join(process.cwd(), 'shared/huongDan/gv.ts'), 'utf8');
    assert(!/kỳ cuối của Case|xong kỳ cuối/.test(hd), `Hướng dẫn GV: ${/.*(?:kỳ cuối của Case|xong kỳ cuối).*/.exec(hd)?.[0]?.trim()}`);
  });
  check('43b-7e · Xem trước chuyển lớp kể từng Case đổi GV: người cũ, người mới; lớp chưa có ai thì trống người mới; Case ở nguyên GV hoặc tự đóng không kể; đúng như lúc chuyển', thu(() => {
    const X = lop(W(A)), Y = lop(W(B)), Z = lop(), x = hv(X);
    const nghe = themCase(x.sid, null, 'listening', A);
    const xem = (den: number) => { xoaNho(); return llt.xemChuyenLop(QL, x.sid, den).caseDoiGv as any[]; };
    const w = (moi: number | null) => ({ mon: 'writing1', ct: 'FT', cu: ten(A), moi: moi && ten(moi) });
    assert(JSON.stringify(xem(Z)) === JSON.stringify([w(null), { mon: 'listening', ct: 'FT', cu: ten(A), moi: null }]), `lớp chưa có ai: ${JSON.stringify(xem(Z))}`);
    assert(JSON.stringify(xem(Y)) === JSON.stringify([w(B), { mon: 'listening', ct: 'FT', cu: ten(A), moi: null }]), `đổi GV: ${JSON.stringify(xem(Y))}`);
    assert(!xem(lop([['W', A], [null, A]])).length, 'cùng GV: không kể');
    const thuong = lop([['W', B]], 'FOU');
    assert(!xem(thuong).length, `về lớp thường, Case FT tự đóng: ${JSON.stringify(xem(thuong))}`);
    conn.prepare('UPDATE sos_cases SET tam = 1 WHERE id = ?').run(nghe.cid);   // PTA rà #3640 ④: Case tạm chưa là việc (N271)
    assert(JSON.stringify(xem(Z)) === JSON.stringify([w(null)]) && llt.xemChuyenLop(QL, x.sid, Z).caseMo.length === 2, `Case tạm không kể, caseMo như cũ: ${JSON.stringify(xem(Z))}`);
    conn.prepare('UPDATE sos_cases SET tam = 0 WHERE id = ?').run(nghe.cid);
    chuyen(x, Y, T1);
    assert(cs(x.cid).u === B && cs(nghe.cid).u === A, `chuyển thật: ${JSON.stringify([cs(x.cid), cs(nghe.cid)])}`);
  }));

  check('43b-7f · Xem trước chuyển lớp nói đúng người giữ Case sau khi chuyển thật: chủ còn dạy môn đó ở lớp mới (kể cả ô Writing chung) thì ở nguyên; chỉ có GVCN; chưa có ai', thu(() => {
    const ca: [string, O[], number | null][] = [   // null = ở nguyên B
      ['A ở Writing Task 1, B ở Writing chung', [['W', A], ['writing', B]], null],
      ['A và B cùng Writing Task 1', [['W', A], ['W', B]], null],
      ['B là GVCN, A dạy Writing Task 1', [['W', A], [null, B]], A],
      ['lớp chỉ có GVCN', [[null, C]], C],
      ['lớp chưa có ai', [], null],
    ];
    for (const [nhan, o, moi] of ca) {
      const x = hv(lop(W(B))), Y = lop(o);
      conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(B, x.cid);
      xoaNho();
      const xem = llt.xemChuyenLop(QL, x.sid, Y).caseDoiGv as any[], cho = moi ? [{ mon: 'writing1', ct: 'FT', cu: ten(B), moi: ten(moi) }] : o.length ? [] : [{ mon: 'writing1', ct: 'FT', cu: ten(B), moi: null }];
      assert(JSON.stringify(xem) === JSON.stringify(cho), `${nhan}, xem trước: ${JSON.stringify(xem)}`);
      chuyen(x, Y, T1);
      assert(cs(x.cid).u === (moi ?? B), `${nhan}, chuyển thật: ${cs(x.cid).u}`);
    }
  }));

  // ---------------------------------------------------------------- 43b-2 Việc 8: panel Bàn giao 720
  check('43b-8 · Panel Bàn giao: một khung 720, mỗi HV một hàng mở được, chữ còn thiếu không tô vàng', () => {
    const doc = (f: string) => fs.readFileSync(path.join(process.cwd(), 'web/src/modules/classes', f), 'utf8');
    for (const f of ['BanGiaoGvPanel.tsx', 'BanGiaoPanel.tsx']) {
      const s = doc(f);
      assert(!/ rong=/.test(s), `${f}: còn đặt bề rộng riêng`);
      assert(/<HangHvBanGiao/.test(s) && !/CotDsHv|DsEmBanGiao/.test(s), `${f}: còn cột danh sách HV bên trái`);
      assert(!/text-soon/.test(s), `${f}: còn chữ vàng ngoài "Cần làm lại"`);
    }
    assert(!/lg:grid-cols-2/.test(doc('BanGiaoGvPanel.tsx')), 'hai ô môn còn nằm cạnh nhau');
  });
  // ---------------------------------------------------------------- 43b-2 Việc 9: ô áp chung ở hàng Chọn tất cả
  check('43b-9 · Chốt lộ trình: ô áp chung lấy Bước tiếp chung của các HV đã tích; khác nhau hoặc chưa tích ai thì rỗng (Lớp mới, Tuần khoá)', () => {
    const k = (...x: (string | null)[]) => d.huongChung(x);
    assert(k('len_lop', 'len_lop') === 'len_lop' && k('len_lop', 'dung') === '' && k() === '' && k('', '') === '' && k(null, 'len_lop') === '' && k(null) === '', 'huongChung');
    /* PTA rà #3640: ✕ ở ô Lớp mới chung bỏ lớp; đổi Bước tiếp không làm HV đã đúng hướng mất lớp; chỉ ghi ô vừa đổi, lớp phải hợp hướng của HV. */
    const x = { huong: 'len_lop', lop: 5 }, ap = (o: object, hop = true) => JSON.stringify(d.suaApChung(o, x, () => hop));
    assert(ap({ lop: null }) === '{"lop":null}' && ap({ lop: 9 }) === '{"lop":9}' && ap({ lop: 9 }, false) === '{}', 'ô Lớp mới chung');
    assert(ap({ huong: 'len_lop' }) === '{"huong":"len_lop"}' && ap({ huong: 'hoc_lai' }) === '{"huong":"hoc_lai","lop":null}' && ap({ huong: '' }) === '{}', 'ô Bước tiếp chung');
    assert(ap({ tuan: '2026-09-21' }) === '{"tuan":"2026-09-21"}' && ap({ tuan: '' }) === '{}' && ap({ kv: 1 }) === '{}', 'ô Tuần chung');
    const s = fs.readFileSync(path.join(process.cwd(), 'web/src/modules/classes/CuoiKhoaLop.tsx'), 'utf8');
    assert(/apNgay\(\{ huong: k \}\)/.test(s) && /suaApChung\(p0, r\.x/.test(s) && /value=\{lopChung\} maCu=\{lopCua\.get\(lopChung \?\? 0\)\?\.code\}/.test(s), 'ô chung: chưa dùng suaApChung, hoặc lớp chi nhánh khác hiện "—"');
    assert(/const huongAp = huongChung\(/.test(s) && !/ap\.huong \|\|/.test(s), 'ô áp chung còn lấy bước của HV đầu');
    assert(/className=\{`ck-ct/.test(s), 'chưa có hàng Chọn tất cả trong bảng');
  });

  check('43b-8b · Phiếu bàn giao còn mở mà HV đã sang lớp: nói Case nào đã sang ai, từ ngày nào; Case ở nguyên người cũ thì không nói', thu(() => {
    const X = lop([...W(A), [null, A]]), Y = lop(W(B)), x = hv(X), nghe = themCase(x.sid, null, 'listening', A);
    const phieu = () => { xoaNho(); return bg.phieuBanGiao(QL, { lopNguonId: X }).ds.find((e: any) => e.studentId === x.sid)?.tuDien.caseMo as any[]; };
    chuyen(x, Y, T1);
    const c = phieu();
    assert(JSON.stringify(c.find((o) => o.id === x.cid)?.sang) === JSON.stringify({ ten: ten(B), tu: T1 }) && !c.find((o) => o.id === nghe.cid).sang, JSON.stringify(c));
  }));
}
