/**
 * PHÉP KIỂM N220 (chủ SP 14/12): bình luận theo HỆ VIỆC (việc chính + mọi việc con), như base.vn. Mỗi việc giữ khu riêng; ai phụ trách / giao / theo dõi (gồm "@")
 * BẤT KỲ việc nào trong hệ thì đọc + viết ở MỌI khu của hệ. Người ngoài hệ 403. Chỉ mở bình luận — không mở xem / sửa việc, "@" không thành đường leo quyền.
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN220Tests(t: any) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  console.log('\nN220 · bình luận theo hệ việc');

  const bl: any = await import('../worklist/binhLuan.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const { TRAN_BINH_LUAN } = await import('./tocDoDuong.ts');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { return e.status ?? 500; } finally { xoaNho(); } };
  const dem = (fn: () => unknown) => { xoaNho(); const c0 = soCauSql(); fn(); const n = soCauSql() - c0; xoaNho(); return n; };
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let so = 0;
  const tk = (vai = 'consultant', branches: string[] = ['MB']) => {
    so += 1;
    return loadPrincipal(accounts.createAccount(P.admin, {
      email: `n220.${so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n220', fullName: `N220 ${so}`, roles: [{ role: vai, branches }] }).userId as number);
  };
  const taoViec = (o: Record<string, unknown>, p: any = P.mbManager) => { const v = mg.createMgmtTask(p, { title: `N220 việc ${++so}`, branchId: MB, ...o }); xoaNho(); return v.id as number; };
  type Khu = [string, number];
  /** Mỗi người × mỗi khu × đọc + viết (+ trả lời dòng đầu) = 200. */
  const moHet = (nguoi: Record<string, any>, khu: Record<string, Khu>) => {
    const sai: string[] = [];
    for (const [tenK, [loai, id]] of Object.entries(khu)) {
      for (const [tenN, p] of Object.entries(nguoi)) {
        const doc = ma(() => bl.dsBinhLuan(p, loai, id));
        const viet = ma(() => bl.vietBinhLuan(p, loai, id, { noiDung: `${tenN} viết ở ${tenK}` }));
        if (doc !== 200 || viet !== 200) sai.push(`${tenN} @ ${tenK}: đọc ${doc} · viết ${viet}`);
      }
      const goc = get('SELECT MIN(id) AS i FROM viec_binh_luan WHERE loai = ? AND ref_id = ?', loai, id)?.i;
      const [tenN, p] = Object.entries(nguoi).at(-1)!;
      if (goc && ma(() => bl.vietBinhLuan(p, loai, id, { noiDung: 'trả lời', traLoiId: goc })) !== 200) sai.push(`${tenN} trả lời @ ${tenK}`);
    }
    assert(!sai.length, sai.join(' | '));
  };
  const dongHet = (p: any, ten: string, khu: Record<string, Khu>) => {
    const sai: string[] = [];
    for (const [tenK, [loai, id]] of Object.entries(khu)) {
      const doc = ma(() => bl.dsBinhLuan(p, loai, id)), viet = ma(() => bl.vietBinhLuan(p, loai, id, { noiDung: 'x' })), ds = ma(() => bl.nguoiNhac(p, loai, id));
      const ngoaiCong = loai === 'sos' ? 404 : 403;   // việc chính SOS giữ cổng tuyến cũ: ngoài quyền = 404
      if (doc !== ngoaiCong || viet !== ngoaiCong || ds !== ngoaiCong) sai.push(`${ten} @ ${tenK}: đọc ${doc} · viết ${viet} · "@" ${ds}`);
    }
    assert(!sai.length, sai.join(' | '));
  };

  /* Cây việc tay: cha (a, theo dõi w) → c1 (b) → cháu (d) · c2 (c). Cây khác: (n). */
  const cayTay = () => {
    const [a, b, c, dd, w, n] = [tk(), tk(), tk(), tk(), tk(), tk()];
    const cha = taoViec({ assigneeUserId: a.userId, theoDoiIds: [w.userId] });
    const c1 = taoViec({ parentTaskId: cha, assigneeUserId: b.userId });
    const c2 = taoViec({ parentTaskId: cha, assigneeUserId: c.userId });
    const chau = taoViec({ parentTaskId: cha, assigneeUserId: dd.userId });
    conn.prepare('UPDATE tasks SET parent_task_id = ? WHERE id = ?').run(c1, chau);   // PR-47 ① tuyến hai tầng: việc cháu CŨ (có từ trước)
    const khac = taoViec({ assigneeUserId: n.userId });
    const khu: Record<string, Khu> = { cha: ['van_hanh', cha], c1: ['van_hanh', c1], c2: ['van_hanh', c2], chau: ['van_hanh', chau] };
    return { a, b, c, dd, w, n, cha, c1, c2, chau, khac, khu };
  };

  check('N220-1 · cây việc tay: phụ trách / giao / theo dõi một việc → đọc + viết + trả lời mọi khu; hệ khác 403; mỗi khu giữ riêng', () => thu(() => {
    const k = cayTay();
    moHet({ a: k.a, b: k.b, c: k.c, chau: k.dd, theoDoi: k.w, nguoiGiao: P.mbManager }, k.khu);
    dongHet(k.n, 'người ngoài hệ', k.khu);
    dongHet(k.a, 'người hệ này', { heKhac: ['van_hanh', k.khac] });
    const o = (id: number) => all('SELECT noi_dung FROM viec_binh_luan WHERE loai = ? AND ref_id = ?', 'van_hanh', id).map((r) => r.noi_dung as string);
    assert(o(k.c2).every((s) => !s.endsWith(' c1')) && o(k.c2).some((s) => s === 'b viết ở c2'), `khu c2 riêng: ${o(k.c2)}`);
    /* Mất vai ở chi nhánh → ra khỏi hệ. */
    conn.prepare(`UPDATE user_roles SET status = 'revoked' WHERE user_id = ?`).run(k.c.userId);
    dongHet(loadPrincipal(k.c.userId), 'hết vai', { cha: k.khu.cha, c1: k.khu.c1 });
  }));

  check('N220-2 · người thấy bước trong Tuyến đọc đủ việc kia (N267), không ghi; người chỉ-bình-luận "@" không thêm được Theo dõi; "@" người ngoài → 400, không lưu', () => thu(() => {
    const k = cayTay();
    /* PR-35b (N152 · N267, chủ SP 17/12 "Đọc và trả lời được hết"): c thấy bước c1 trong Tuyến của việc chính → mở c1 chỉ đọc, đủ nội dung; không cờ ghi. */
    const d = mg.mgmtTaskDetail(k.c, k.c1);
    assert(d.id === k.c1 && !Object.entries(d.viewer).some(([x, v]) => x.startsWith('can') && x !== 'canNhanBan' && v === true) && d.viewer.canNhanBan && d.coTheSuaKetQua === false, 'c xem c1 chỉ đọc, nhân bản được (N639)');
    assert(ma(() => bl.dsBinhLuan(k.c, 'van_hanh', k.c1)) === 200, 'và bình luận được');
    const soTd = () => get('SELECT COUNT(*) AS n FROM viec_theo_doi').n as number;
    const soBl = () => get('SELECT COUNT(*) AS n FROM viec_binh_luan').n as number;
    const [td0, bl0] = [soTd(), soBl()];
    assert(ma(() => bl.vietBinhLuan(k.c, 'van_hanh', k.c1, { noiDung: 'x', nhac: [k.n.userId] })) === 400, '"@" người ngoài hệ → 400');
    assert(soTd() === td0 && soBl() === bl0, 'không lưu gì');
    const r = bl.vietBinhLuan(k.c, 'van_hanh', k.c1, { noiDung: 'x', nhac: [k.a.userId, k.dd.userId] }); xoaNho();
    assert(r.daThem.length === 0 && soTd() === td0, `"@" người trong hệ: chỉ chuông (${JSON.stringify(r.daThem)})`);
    const ds = bl.nguoiNhac(k.c, 'van_hanh', k.c1).map((x: any) => x.id as number); xoaNho();
    assert(ds.includes(k.a.userId) && ds.includes(k.b.userId) && ds.includes(k.dd.userId) && !ds.includes(k.n.userId) && !ds.includes(k.c.userId), `danh sách "@" của người chỉ-bình-luận: ${ds}`);
    /* Người XEM được việc vẫn "@" người ngoài như cũ (N197): vào Theo dõi → từ đó là người trong hệ. */
    const r2 = bl.vietBinhLuan(k.b, 'van_hanh', k.c1, { noiDung: 'x', nhac: [k.n.userId] }); xoaNho();
    assert(r2.daThem.length === 1 && soTd() === td0 + 1, 'người làm việc "@" thêm Theo dõi như cũ');
    assert(ma(() => bl.dsBinhLuan(k.n, 'van_hanh', k.c2)) === 200, 'người vừa được "@" bình luận được ở khu khác trong hệ');
  }));

  check('N220-3 · hệ SOS: người ở một việc (việc con tay · theo dõi một phần phối hợp · BPXL Xếp lịch họp) đọc + viết mọi khu của lượt; người ngoài 403', () => thu(() => {
    const luot = get(`SELECT x.attempt_id AS id FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id
        JOIN assessment_attempts a ON a.id = x.attempt_id JOIN students s ON s.id = a.student_id WHERE s.branch_id = ? ORDER BY x.attempt_id LIMIT 1`, MB)?.id as number
      ?? get(`SELECT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id JOIN students s ON s.id = a.student_id
        WHERE s.branch_id = ? ORDER BY x.attempt_id LIMIT 1`, MB)?.id as number;
    assert(luot, 'seed: cần một lượt SOS ở MB');
    /* GV không lớp: không vai nào đọc được việc của lượt — chỉ vào được nhờ hệ (TVV chi nhánh vốn đã đọc được). */
    const [x, y, bpxl, ngoai] = [tk('teacher'), tk('teacher'), tk('scheduler'), tk('teacher')];
    const phoiHop = all(`SELECT id FROM sos_coordination_actions WHERE attempt_id = ? ORDER BY id`, luot).map((r) => r.id as number)
      .filter((id) => ma(() => gv.docViecBinhLuan(P.admin, 'phoi_hop', id)) === 200);
    assert(phoiHop.length, 'seed: lượt SOS cần việc Phối hợp');
    let meeting = all(`SELECT mp.id, mp.phan FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE x.attempt_id = ? ORDER BY mp.id`, luot);
    if (!meeting.length) {
      conn.prepare(`INSERT INTO meeting_phan (phoi_hop_id, phan, branch_id, trang_thai, tao_luc, student_id) VALUES (?1, 'xep_lich', ?2, 'mo', ?3, (SELECT student_id FROM sos_coordination_actions WHERE id = ?1)), (?1, 'ket_qua', ?2, 'mo', ?3, (SELECT student_id FROM sos_coordination_actions WHERE id = ?1))`).run(phoiHop[0], MB, new Date().toISOString());
      meeting = all(`SELECT id, phan FROM meeting_phan WHERE phoi_hop_id = ? ORDER BY id`, phoiHop[0]);
    }
    const con = taoViec({ chaLoai: 'sos', chaId: luot, assigneeUserId: x.userId }, P.admin);
    conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc) VALUES ('phoi_hop', ?, ?, 'tay', ?)`).run(phoiHop[0], y.userId, new Date().toISOString());
    conn.prepare(`UPDATE meeting_phan SET phu_trach_id = ? WHERE id = ?`).run(bpxl.userId, meeting.find((m) => m.phan === 'xep_lich')!.id);
    xoaNho();
    const khu: Record<string, Khu> = { viecChinh: ['sos', luot], conTay: ['van_hanh', con], ...Object.fromEntries(phoiHop.map((id) => [`phoiHop${id}`, ['phoi_hop', id] as Khu])),
      ...Object.fromEntries(meeting.map((m) => [`meeting_${m.phan}${m.id}`, ['meeting', m.id] as Khu])),
      ...Object.fromEntries(all(`SELECT v.id FROM viec_bao_ph v JOIN sos_coordination_actions a ON a.id = v.phoi_hop_id WHERE a.attempt_id = ?`, luot).map((r) => [`baoPh${r.id}`, ['bao_ph', r.id] as Khu])) };
    moHet({ conTay: x, theoDoiPhoiHop: y, bpxlXepLich: bpxl }, khu);
    dongHet(ngoai, 'người ngoài hệ', khu);
    assert(ma(() => gv.xemGiaoViec(x, 'phoi_hop', phoiHop[0])) === 403, 'bình luận được nhưng không mở được khối việc Phối hợp');
    /* Số câu: người mới được mở nhờ hệ (cổng cũ trượt rồi mới dựng hệ) — đọc / viết / "@". */
    const [a, b, c] = [dem(() => bl.dsBinhLuan(bpxl, 'phoi_hop', phoiHop[0])), dem(() => bl.vietBinhLuan(bpxl, 'phoi_hop', phoiHop[0], { noiDung: 'đo' })), dem(() => bl.nguoiNhac(bpxl, 'phoi_hop', phoiHop[0]))];
    console.log(`    đo N220 (SOS, nhờ hệ): đọc ${a} · viết ${b} · "@" ${c} câu`);
    assert(a <= TRAN_BINH_LUAN.he.doc && b <= TRAN_BINH_LUAN.he.viet && c <= TRAN_BINH_LUAN.he.nguoi, `đọc ${a} · viết ${b} · "@" ${c} > trần`);
  }));

  check('N220-4 · hệ Chuyển lớp: GVCN nguồn / đích · BPXL Nhận thông tin · người làm việc con tay đọc + viết mọi khu (việc chính, Bàn giao, Trao đổi với PH, Nhận thông tin); người ngoài 403', () => thu(() => {
    const gvs = [tk('teacher'), tk('teacher'), tk('teacher')];
    const lop = (kind: string, tuanHienTai: number) => {
      so += 1;
      const bat = d.mondayOfDate(addDays(TODAY, -7 * (tuanHienTai - 1)));
      return intake.createClass(P.admin, { code: `MB-N220${so}`, branchId: MB, kind, isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
    };
    const nguon = lop('FOU', 8), dich = lop('BE', 1);
    [nguon, dich].forEach((l, i) => conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, NULL, 1, '2026-01-01', 'active', ?)`)
      .run(gvs[i].userId, l, new Date().toISOString()));
    const now = new Date().toISOString();
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES ('PISA-N220', 'Hoc vien N220', 'hoc vien n220', ?, 'active', ?)`).run(MB, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, nguon, TODAY, now);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', ?, 'active', ?)`).run(sid, TODAY, now);
    xoaNho();
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [{ studentId: sid, huong: 'len_lop', toClassId: dich, tuan: d.tuanChonDuoc(TODAY)[0] }] });
    assert(r.ok.length === 1, JSON.stringify(r.failed));
    xoaNho();
    const lid = get('SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', sid).id as number;
    const khung = get(`SELECT id FROM tasks WHERE tuyen_loai = 'chuyen_lop' AND tuyen_khoa = ?`, lid)?.id as number;
    const bp = get('SELECT id FROM viec_bao_ph WHERE lenh_chuyen_id = ?', lid)?.id as number;
    const nt = get('SELECT viec_id AS id FROM viec_nhan_tin_dong WHERE lenh_id = ?', lid)?.id as number;
    assert(khung && bp && nt, JSON.stringify({ khung, bp, nt }));
    const [z, bpxl, ngoai] = [tk('teacher'), tk('scheduler'), tk('teacher')];
    const con = taoViec({ parentTaskId: khung, assigneeUserId: z.userId });
    conn.prepare('UPDATE viec_nhan_tin SET phu_trach_id = ? WHERE id = ?').run(bpxl.userId, nt);
    xoaNho();
    const khu: Record<string, Khu> = { viecChinh: ['van_hanh', khung], conTay: ['van_hanh', con], banGiao: ['ban_giao', nguon], baoPh: ['bao_ph', bp], nhanTin: ['nhan_tin', nt] };
    moHet({ gvcnNguon: gvs[0], gvcnDich: gvs[1], conTay: z, bpxlNhanTin: bpxl }, khu);
    dongHet(ngoai, 'người ngoài hệ', khu);
    dongHet(gvs[2], 'GV không liên quan', khu);
    /* Việc chính thì z / bpxl vốn đã xem được (PR ① L04a: người giữ việc con / có bước = theo dõi mặc định) — kiểm ở hai việc con còn lại. */
    const noiDung = [ma(() => gv.xemGiaoViec(z, 'bao_ph', bp)), ma(() => gv.xemGiaoViec(z, 'nhan_tin', nt)), ma(() => gv.xemGiaoViec(bpxl, 'bao_ph', bp))];
    assert(noiDung.every((x) => x === 403), `không mở nội dung việc kia: ${noiDung}`);
    const [a, b] = [dem(() => bl.dsBinhLuan(bpxl, 'bao_ph', bp)), dem(() => bl.vietBinhLuan(bpxl, 'bao_ph', bp, { noiDung: 'đo' }))];
    console.log(`    đo N220 (Chuyển lớp, nhờ hệ): đọc ${a} · viết ${b} câu`);
    assert(a <= TRAN_BINH_LUAN.he.doc && b <= TRAN_BINH_LUAN.he.viet, `đọc ${a} · viết ${b} > trần`);
    /* Bàn giao là việc CHUNG của lớp nguồn: lần chuyển thứ hai (khung khác) cũng là một hệ chứa nó — người hệ nào cũng bình luận được ở đó, hai hệ không thông nhau. */
    conn.prepare('UPDATE lenh_chuyen_lop SET ngay_ra_lenh = ? WHERE id = ?').run(addDays(TODAY, -30), lid);
    const sid2 = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES ('PISA-N220B', 'Hoc vien N220 B', 'hoc vien n220 b', ?, 'active', ?)`).run(MB, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid2, nguon, TODAY, now);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', ?, 'active', ?)`).run(sid2, TODAY, now);
    xoaNho();
    const r2 = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [{ studentId: sid2, huong: 'len_lop', toClassId: dich, tuan: d.tuanChonDuoc(TODAY)[0] }] });
    assert(r2.ok.length === 1, JSON.stringify(r2.failed));
    xoaNho();
    const lid2 = get('SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', sid2).id as number;
    const khung2 = get(`SELECT id FROM tasks WHERE tuyen_loai = 'chuyen_lop' AND tuyen_khoa = ?`, lid2)?.id as number;
    assert(khung2 && khung2 !== khung, `cần khung thứ hai: ${khung} · ${khung2}`);
    const z2 = tk('teacher');
    taoViec({ parentTaskId: khung2, assigneeUserId: z2.userId });
    moHet({ conTayHe1: z, conTayHe2: z2 }, { banGiaoChung: ['ban_giao', nguon] });
    dongHet(z, 'người hệ 1', { viecChinhHe2: ['van_hanh', khung2] });
    dongHet(z2, 'người hệ 2', { viecChinh: ['van_hanh', khung], baoPh: ['bao_ph', bp] });
  }));
}
