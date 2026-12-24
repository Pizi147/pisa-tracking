/**
 * PHÉP KIỂM N430 (chủ SP 24/12) — hạn việc máy tạo cho BPXL = Chủ nhật của tuần giao việc, ít nhất 3 ngày (`hanChuNhat`).
 *  · HB-1…HB-4: Nhận thông tin · Chuyển lớp (lúc ra lệnh, HV thêm / rời / đổi tuần, hạn tự chọn, hộp xem trước).
 *  · HB-5: Nhận thông tin · Đổi GV.
 * Hạn của vai khác giữ N333: Trao đổi với PH và Bàn giao vẫn theo Chủ nhật trước tuần vào.
 */

export async function runHanBpxlTests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const dm: any = await import('../demoConfig.ts');
  const ch: any = await import('../platform/cauHinh.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const week: any = await import('../platform/week.ts');
  const intake: any = await import('../classes/intake.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const tr: any = await import('../classes/transition.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  console.log('\nN430 — hạn việc của BPXL');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const nhieu = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const ngay = (n: string) => { dm.setConfig('demo_date', n); xoaNho(); ch.xoaNhoHan(); };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); ch.xoaNhoHan(); } };

  /** T2 28/12/26 → CN 03/01/27 và hạn theo bảng Luật của N430. */
  const LUAT = [['2026-12-28', '2027-01-03'], ['2026-12-29', '2027-01-03'], ['2026-12-30', '2027-01-03'], ['2026-12-31', '2027-01-03'],
    ['2027-01-01', '2027-01-04'], ['2027-01-02', '2027-01-05'], ['2027-01-03', '2027-01-06']] as const;
  const [T2, T3, T4, T5, T6, T7, CN] = LUAT.map((x) => x[0]);
  const hanLuat = (n: string) => LUAT.find((x) => x[0] === n)![1];
  const W1801 = '2027-01-18', W2501 = '2027-01-25';   // tuần vào cách 3 tuần
  const MB = mot(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const GV = nhieu(`SELECT DISTINCT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY 1 LIMIT 3`, MB).map((r) => r.u as number);
  const TVV = mot(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY 1 LIMIT 1`, MB).u as number;
  let stt = 0;
  const lopMoi = (kind: string, bat: string, gv: number) => {
    stt += 1;
    const id = intake.createClass(P.admin, { code: `MB-HB${stt}`, branchId: MB, kind, isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-01-01','active',?)`).run(gv, id, `${T2}T03:00:00.000Z`);
    return id;
  };
  const hv = (l: number) => {
    stt += 1;
    const luc = `${T2}T03:00:00.000Z`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at, consultant_user_id) VALUES (?,?,?,?,'active',?,?)`)
      .run(`PISA-HB${stt}`, `Hoc vien HB${stt}`, `hoc vien hb${stt}`, MB, luc, TVV).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?,'active','2026-11-09',?)`).run(sid, l, luc);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?,1,NULL,'FOU','2026-11-09','active',?)`).run(sid, luc);
    return sid;
  };
  const dung = () => { const o = { nguon: lopMoi('FOU', '2026-11-09', GV[0]), dich: lopMoi('BE', '2026-12-28', GV[1]), dich2: lopMoi('BE', '2026-12-28', GV[2]) }; xoaNho(); return o; };
  const ra = (nguon: number, ds: { sid: number; dich: number; tuan: string }[]) => {
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: ds.map((x) => ({ studentId: x.sid, huong: 'len_lop', toClassId: x.dich, tuan: x.tuan })) });
    assert(r.ok.length === ds.length, JSON.stringify(r.failed)); xoaNho();
  };
  const lenhCua = (sid: number) => mot('SELECT * FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', sid);
  const hanPh = (sid: number) => mot('SELECT COALESCE(han_chon, han) h FROM viec_bao_ph WHERE student_id = ? ORDER BY id DESC LIMIT 1', sid)?.h;
  /** Hạn đang hiện của các việc Nhận thông tin của lớp. */
  const hanNt = (l: number) => nhieu(`SELECT COALESCE(han_chon, han) h FROM viec_nhan_tin WHERE class_id = ? AND trang_thai != 'bo' ORDER BY id`, l).map((r) => r.h);

  /* ------------------------------------------------------------------ Việc 1 · Nhận thông tin · Chuyển lớp */
  check('HB-1 · ra lệnh "Từ tuần" cách 3 tuần vào T2, T5, T6, T7, CN → BPXL hạn CN, CN, T2, T3, T4; Trao đổi với PH và Bàn giao vẫn Chủ nhật trước tuần vào', thu(() => {
    for (const n of [T2, T5, T6, T7, CN]) {
      ngay(n);
      const { nguon, dich } = dung(), s = hv(nguon);
      ra(nguon, [{ sid: s, dich, tuan: W1801 }]);
      bang([hanNt(dich), hanPh(s), lenhCua(s).han_gvcn], [[hanLuat(n)], '2027-01-17', '2027-01-17'], `ra lệnh ${n}`);
    }
  }));
  check('HB-2 · việc mở từ T3, T6 thêm HV cùng lớp đến → T2 tuần sau; HV đó rời, HV đầu dời tuần vào → giữ; HV rời về lại → theo ngày về', thu(() => {
    ngay(T3);
    const { nguon, dich, dich2 } = dung(), [a, b] = [hv(nguon), hv(nguon)];
    ra(nguon, [{ sid: a, dich, tuan: W1801 }]);
    bang(hanNt(dich), ['2027-01-03'], 'T3');
    ngay(T6);
    ra(nguon, [{ sid: b, dich, tuan: W1801 }]);
    bang(hanNt(dich), ['2027-01-04'], 'thêm HV');
    ngay(T7);
    ra(nguon, [{ sid: b, dich: dich2, tuan: W1801 }]);
    bang([hanNt(dich), hanNt(dich2)], [['2027-01-04'], ['2027-01-05']], 'HV sang lớp khác');
    ra(nguon, [{ sid: a, dich, tuan: W2501 }]);
    bang(hanNt(dich), ['2027-01-04'], 'HV đầu dời tuần');
    ngay(CN);
    ra(nguon, [{ sid: b, dich, tuan: W1801 }]);
    bang(hanNt(dich), ['2027-01-06'], 'HV về lại');
  }));
  check('HB-2b · việc cũ (hạn theo tuần vào): thêm HV → hạn theo ngày thêm; lưu lại không đổi gì → giữ hạn cũ', thu(() => {
    ngay(T4);
    const { nguon, dich } = dung(), [a, b] = [hv(nguon), hv(nguon)];
    ra(nguon, [{ sid: a, dich, tuan: W1801 }]);
    conn.prepare('UPDATE viec_nhan_tin SET han = ? WHERE class_id = ?').run('2027-01-17', dich);
    ra(nguon, [{ sid: a, dich, tuan: W1801 }]);
    bang(hanNt(dich), ['2027-01-17'], 'việc cũ');
    ra(nguon, [{ sid: b, dich, tuan: W1801 }]);
    bang(hanNt(dich), ['2027-01-03'], 'thêm HV');
  }));
  check('HB-3 · BPXL đã tự chọn hạn: thêm HV không đổi hạn đang hiện', thu(() => {
    ngay(T3);
    const { nguon, dich } = dung(), [a, b] = [hv(nguon), hv(nguon)];
    ra(nguon, [{ sid: a, dich, tuan: W1801 }]);
    conn.prepare('UPDATE viec_nhan_tin SET han_chon = ? WHERE class_id = ?').run('2027-01-12', dich);
    ngay(T6);
    ra(nguon, [{ sid: b, dich, tuan: W1801 }]);
    bang([hanNt(dich), mot('SELECT han h FROM viec_nhan_tin WHERE class_id = ?', dich).h], [['2027-01-12'], '2027-01-04'], 'hạn tự chọn');
  }));
  check('HB-4 · hộp việc sẽ giao = hạn máy chủ lưu: chuyển lẻ và Cuối khoá, việc mới và việc đang mở, tự chọn hạn; ngày T4 và T7', thu(() => {
    const nt = (ds: any[]) => ds.filter((v) => v.vai === 'BPXL').map((v) => v.han);
    const ph = (ds: any[]) => ds.filter((v) => v.viec === 'Trao đổi với PH').map((v) => v.han);
    for (const n of [T4, T7]) {
      ngay(n);
      const { nguon, dich } = dung(), [a, b, c] = [hv(nguon), hv(nguon), hv(nguon)];
      const le = (sid: number) => { xoaNho(); const x = llt.xemChuyenLop(P.mbManager, sid, dich).seGiao.viecGiao[W1801]; xoaNho(); return x; };
      const ca = (sid: number) => {
        xoaNho();
        const kh = tr.transitionPlan(P.mbManager, nguon), lop = kh.candidates.find((x: any) => x.id === dich); xoaNho();
        assert(lop, 'lớp đến có trong danh sách');
        return d.viecChotLop(kh.nguonGiao, [{ sid, huong: 'len_lop', tuan: W1801, lop }], n) as any[];
      };
      const so = (ai: string, sid: number) => {
        const [x, y] = [le(sid), ca(sid)];
        ra(nguon, [{ sid, dich, tuan: W1801 }]);
        bang([nt(x), nt(y), ph(x), ph(y)], [hanNt(dich), hanNt(dich), [hanPh(sid)], [hanPh(sid)]], `${n} · ${ai}`);
        bang(hanPh(sid), '2027-01-17', `${n} · ${ai} · PH`);
      };
      so('việc mới', a);
      bang(hanNt(dich), [hanLuat(n)], `${n} · hạn lưu`);
      conn.prepare('UPDATE viec_nhan_tin SET han = ? WHERE class_id = ?').run('2027-01-17', dich);
      const giu = (sid: number) => { xoaNho(); const x = llt.xemChuyenLop(P.mbManager, sid, dich).seGiao; xoaNho(); return [x.hanNhanTin, nt(x.viecGiao[W2501])]; };
      bang(giu(a), ['2027-01-17', []], `${n} · HV đã ở trong việc, đổi tuần: khối ghi hạn đang có, không việc mới`);
      so('vào việc cũ đang mở', b);
      bang(hanNt(dich), [hanLuat(n)], `${n} · việc cũ nhận HV`);
      conn.prepare('UPDATE viec_nhan_tin SET han_chon = ? WHERE class_id = ?').run('2027-01-12', dich);
      so('vào việc đã tự chọn hạn', c);
      bang(hanNt(dich), ['2027-01-12'], `${n} · tự chọn`);
    }
  }));

  /* ------------------------------------------------------------------ Việc 2 · Nhận thông tin · Đổi GV */
  check('HB-5 · đổi GV "Từ tuần" cách 3 tuần vào T4 → BPXL Chủ nhật tuần này, Bàn giao Chủ nhật trước tuần dạy; T7 thêm cặp → T3 tuần sau; đổi mốc, bỏ cặp → giữ; hộp Lưu ra cùng hạn', thu(() => {
    ngay(T4);
    const l = lopMoi('BE', '2026-11-09', GV[0]), QL = P.mbManager, tuan = (n: string) => ({ loai: 'tuan', tuanId: week.ensurePeriod(n).id });
    for (const k of ['listening', 'reading']) conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,0,'2026-01-01','active',?)`).run(GV[0], l, k, `${T2}T03:00:00.000Z`);
    hv(l);
    const slots = (skill: string) => nhieu(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, l).map((r) => ({ userId: r.skill === skill ? GV[1] : r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
    const luu = (skill: string, vao: string) => {
      const lop = [{ classId: l, slots: slots(skill) }]; xoaNho();
      const x = pc.xemTruocLuu(QL, { lop }).lop[0]; xoaNho();
      const hop = d.viecLuuPc(x.cap.map((c: any) => ({ ...c, bpxl: x.bpxl, head: x.head, giao: true })), vao, dm.demoToday(), String).map((v: any) => [v.vai, v.han]);
      const r = pc.luuPhanCong(QL, { lop, hieuLuc: tuan(vao) }); xoaNho();
      return { hop, lo: r.lo };
    };
    const hanBg = () => nhieu('SELECT han FROM ban_giao_gv WHERE class_id = ? ORDER BY id', l).map((r) => r.han);
    const x = luu('listening', W1801);
    bang([hanNt(l), hanBg(), x.hop], [['2027-01-03'], ['2027-01-17'], [['', '2027-01-17'], ['BPXL', '2027-01-03']]], 'T4');
    pc.doiMocCho(QL, nhieu(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`, l).map((r) => r.id), tuan(W2501)); xoaNho();
    bang(hanNt(l), ['2027-01-03'], 'đổi mốc hiệu lực');
    ngay(T7);
    const y = luu('reading', W1801);
    bang([hanNt(l), y.hop], [['2027-01-05'], [['', '2027-01-17'], ['BPXL', '2027-01-05']]], 'T7 thêm cặp');
    pc.hoanTacLuu(QL, { lo: y.lo }); xoaNho();
    bang(hanNt(l), ['2027-01-05'], 'cặp thứ hai rời');
  }));
}
