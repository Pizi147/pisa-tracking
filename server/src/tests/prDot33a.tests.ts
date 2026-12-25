/**
 * PHÉP KIỂM ĐỢT 33a (`docs/superpowers/specs/2026-12-25-gop-y-buoi-hop/ke-hoach.md` mục 33a): N473 GV thấy việc Trao đổi với PH của HV mình dạy (chỉ xem) ·
 * N471 Test mở đúng tuần, đúng phạm vi theo vai · N472 bỏ trang quản lý Tutor (migrate, quyền, ô Người dạy, Thùng rác cũ). Lưu Kết quả PA với người dạy là tutor: `prTu` TU-3a, `prTutor2`.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot33aTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t;
  if (!conn) return;
  console.log('\nĐợt 33a (N471, N473) — việc nhỏ cho GV');
  const { studentProfile } = await import('../students/profile.ts');
  const { loadPrincipal, laGvSpeaking } = await import('../permissions.ts');
  const cham: any = await import('../cham/canCham.ts');
  const { mondayOf, ensurePeriod } = await import('../platform/week.ts');
  const { createApp } = await import('../app.ts');
  const { createSession, SESSION_COOKIE } = await import('../auth.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const token = new Map<number, string>();
  const may = createApp().listen(0);
  const goi = async (uid: number, url: string, than?: object) => {
    if (!token.has(uid)) token.set(uid, createSession(uid));
    const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { method: than ? 'POST' : 'GET',
      headers: { cookie: `${SESSION_COOKIE}=${token.get(uid)}`, 'content-type': 'application/json' }, ...(than ? { body: JSON.stringify(than) } : {}) });
    return { ma: r.status, d: await r.json().catch(() => null) as any };
  };

  try {
    // ---------------------------------------------------------------- N473
    /* Việc của TVV đang mở, HV đang học ở lớp có GVBM; GV khác cùng chi nhánh không dạy lớp đó. */
    const v = one(`SELECT v.id, v.student_id AS sid, e.class_id AS lop, c.branch_id AS cn, s.consultant_user_id AS tvv,
        (SELECT a.user_id FROM teacher_assignments a WHERE a.class_id = e.class_id AND a.skill IS NOT NULL AND a.status = 'active' ORDER BY a.id LIMIT 1) AS gv
      FROM viec_bao_ph v JOIN students s ON s.id = v.student_id JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
      WHERE v.trang_thai = 'mo' AND s.status = 'active' AND s.consultant_user_id IS NOT NULL AND v.phu_trach_id IS NULL AND gv IS NOT NULL ORDER BY v.id LIMIT 1`);
    const gvNgoai = v && one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id AND u.status = 'active'
      WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND ur.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ?) ORDER BY 1 LIMIT 1`, v.cn, v.lop)?.id;
    const baoPh = (uid: number) => {
      xoaNho();
      const viec = (studentProfile(loadPrincipal(uid), v.sid) as any).dauHoSo.viec;
      const loc = (ds: any[]) => ds.filter((x) => String(x.key).startsWith('bao-ph:'));
      return { cua: loc(viec.cuaBan), khac: loc(viec.nguoiKhac) };
    };

    check('33A-1 · GV đang dạy lớp của HV thấy việc Trao đổi với PH ở "người khác", đúng các dòng TVV giữ; TVV vẫn là người giữ', () => {
      assert(v && gvNgoai, 'seed: cần việc Trao đổi với PH mở của HV có TVV, có GVBM, có GV không dạy lớp');
      const gv = baoPh(v.gv), tvv = baoPh(v.tvv);
      assert(tvv.cua.length > 0 && !tvv.khac.length, `TVV: ${JSON.stringify(tvv)}`);
      assert(!gv.cua.length && gv.khac.map((x) => x.key).join() === tvv.cua.map((x) => x.key).join(), `GV: ${JSON.stringify(gv)}`);
    });

    check('33A-2 · GV không dạy lớp của HV: không dòng Trao đổi với PH; "Việc của tôi" của GV không thêm việc này', () => {
      const x = (() => { try { return baoPh(gvNgoai); } catch (e: any) { assert(e.status === 403 || e.status === 404, String(e)); return { cua: [], khac: [] }; } })();
      assert(!x.cua.length && !x.khac.length, JSON.stringify(x));
    });

    await checkAsync('33A-3 · GV mở panel: 200, chỉ xem; ghi kết quả 403; hồ sơ và panel không có Ghi chú riêng của TVV', async () => {
      const DAU = 'GHI-CHU-RIENG-TVV-33A';
      const cu = one('SELECT note FROM students WHERE id = ?', v.sid).note;
      conn.prepare('UPDATE students SET note = ? WHERE id = ?').run(DAU, v.sid);
      try {
        const panel = await goi(v.gv, `/y-thuc/bao-ph/${v.id}`), hoSo = await goi(v.gv, `/students/${v.sid}`), tvv = await goi(v.tvv, `/students/${v.sid}`);
        assert(panel.ma === 200 && panel.d.coTheGhi === false, `panel ${panel.ma} ${panel.d?.coTheGhi}`);
        assert(hoSo.ma === 200 && !JSON.stringify([panel.d, hoSo.d]).includes(DAU), 'lộ Ghi chú riêng của TVV');
        assert(JSON.stringify(tvv.d).includes(DAU), 'TVV phải thấy Ghi chú (phép so có nghĩa)');
        const ghi = await goi(v.gv, '/y-thuc/bao-ph/ghi', { viecIds: [v.id], ketQua: 'da_bao', ghiChu: 'thử', ngay: TODAY });
        assert(ghi.ma === 403, `GV ghi kết quả: ${ghi.ma} ${JSON.stringify(ghi.d)}`);
        assert(one('SELECT trang_thai AS t FROM viec_bao_ph WHERE id = ?', v.id).t === 'mo', 'việc bị đổi');
      } finally { conn.prepare('UPDATE students SET note = ? WHERE id = ?').run(cu, v.sid); }
    });

    // ---------------------------------------------------------------- N471
    const NAY = mondayOf(TODAY), tuanNay = ensurePeriod(TODAY).id, TRUOC = addDays(NAY, -7);
    /* GV chỉ dạy L R W: tài khoản chỉ có vai GV, có phân công môn, không môn nào là S, không có kỹ năng S. */
    const gvThuan = all(`SELECT DISTINCT a.user_id AS id FROM teacher_assignments a JOIN users u ON u.id = a.user_id AND u.status = 'active' WHERE a.status = 'active' ORDER BY 1`)
      .map((r) => loadPrincipal(r.id)).filter((p) => p.roleKeys.every((k) => k === 'teacher'));
    const mon = (p: any) => p.assignments.map((a: any) => a.skill).filter(Boolean);
    const lrw = gvThuan.find((p) => mon(p).length && !mon(p).includes('speaking') && !laGvSpeaking(p, TODAY));
    const s = gvThuan.find((p) => laGvSpeaking(p, TODAY));
    const lich = async (p: any, q = '') => { const r = await goi(p.userId, `/cham/lich-test${q}`); assert(r.ma === 200, `${q}: ${r.ma}`); return r.d; };

    await checkAsync('33A-4 · mở Test từ menu: GV S → tuần này, Tất cả; GV chỉ L R W → tuần trước, Lớp tôi dạy; Head, TVV, CX, Admin, QT → tuần này', async () => {
      assert(s && lrw, 'seed: cần GV Speaking và GV chỉ dạy L R W');
      const a = await lich(s), b = await lich(lrw);
      assert(a.tuan.weekStart === NAY && a.phamVi === 'tat-ca', `GV S: ${a.tuan.weekStart} ${a.phamVi}`);
      assert(b.tuan.weekStart === TRUOC && b.phamVi === 'cua-toi' && b.laTuanNay === false, `GV L R W: ${b.tuan.weekStart} ${b.phamVi}`);
      for (const k of ['manager', 'consultant', 'cx', 'office_admin', 'system_admin']) {
        const uid = one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id AND u.status = 'active'
          WHERE r.key = ? AND ur.status = 'active' AND NOT EXISTS (SELECT 1 FROM user_roles x WHERE x.user_id = ur.user_id AND x.role_id != ur.role_id) ORDER BY ur.id LIMIT 1`, k)?.id;
        assert(uid, `seed thiếu ${k}`);
        assert((await lich({ userId: uid })).tuan.weekStart === NAY, `${k}: không mở tuần này`);
      }
    });

    await checkAsync('33A-5 · link ghi tuần thắng: chọn tuần này ở lại tuần này; link theo lớp giữ tuần này, phạm vi cũ; phạm vi trên link thắng', async () => {
      assert((await lich(lrw, `?periodId=${tuanNay}`)).tuan.weekStart === NAY, 'GV L R W chọn tuần này bị kéo về tuần trước');
      const lop = lrw!.assignments[0].classId, lopS = s!.assignments[0].classId;
      assert((await lich(lrw, `?classId=${lop}`)).tuan.weekStart === NAY, 'link lớp của GV L R W đổi tuần');
      assert((await lich(s, `?classId=${lopS}`)).phamVi === 'cua-toi', 'link lớp của GV S đổi phạm vi');
      assert((await lich(s, '?phamVi=cua-toi')).phamVi === 'cua-toi', 'phạm vi trên link');
    });

    check('33A-6 · ô "Quá hạn chấm" cùng phạm vi với trang: không gửi phạm vi = gửi đúng phạm vi mặc định của trang', () => {
      for (const p of [s!, lrw!, P.mbManager]) {
        const pv = cham.lichTest(p, tuanNay, null, TODAY).phamVi;
        const o = (x: object) => JSON.stringify(cham.oQuaHanCham(p, x, TODAY));
        assert(o({}) === o({ phamVi: pv }), `${p.userId}: ô quá hạn lệch trang (${pv})`);
      }
    });

    // ---------------------------------------------------------------- N472
    const { migratePrDot33a } = await import('../migrate/prDot33a.ts');
    const { MO_TA_QUYEN } = await import('../../../shared/domain/nhomQuyen.ts');
    const { khuVucHienThi } = await import('../../../shared/domain/dieuHuong.ts');
    const { ROLES } = await import('../../../shared/domain/people.ts');
    const { navOf } = await import('../platform/nav.ts');
    const { BoChup, ghiThungRac } = await import('../platform/thungRac.ts');
    const { khoiPhucRac } = await import('../platform/khoiPhucRac.ts');
    const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
    const loi = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
    const boQuyen = () => JSON.stringify(all('SELECT r.key AS vai, p.key AS quyen FROM role_permissions rp JOIN roles r ON r.id = rp.role_id JOIN permissions p ON p.id = rp.permission_id ORDER BY 1, 2'));
    const BANG = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string);
    const chup = () => BANG.map((b) => `${b} ${JSON.stringify(all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`))}`);
    /** Dựng lại DB trước đợt này: vai Head tutor + hai quyền, cấp cho Head tutor, Quản trị, Head, CX và một quyền riêng. */
    const dungCu = () => {
      const vai = Number(conn.prepare("INSERT INTO roles (key, name_vi) VALUES ('head_tutor', 'Head tutor')").run().lastInsertRowid);
      const quyen = ['tutor.view', 'tutor.manage'].map((k) => Number(conn.prepare('INSERT INTO permissions (key, name_vi) VALUES (?, ?)').run(k, k).lastInsertRowid));
      const cap = (k: string, q: number) => conn.prepare('INSERT INTO role_permissions (role_id, permission_id) SELECT id, ? FROM roles WHERE key = ?').run(q, k);
      for (const k of ['head_tutor', 'system_admin']) for (const q of quyen) cap(k, q);
      for (const k of ['manager', 'cx']) cap(k, quyen[0]);
      conn.prepare("INSERT INTO user_permissions (user_id, permission_id, created_at) VALUES (?, ?, '2026-01-01T00:00:00.000Z')").run(P.mbManager.userId, quyen[1]);
      return vai;
    };
    const ganVai = (vai: number, uid: number, status: string) => conn.prepare("INSERT INTO user_roles (user_id, role_id, status, created_at) VALUES (?, ?, ?, '2026-01-01T00:00:00.000Z')").run(uid, vai, status);

    check('33A-7 · migrate: gỡ vai Head tutor + tutor.view / tutor.manage; mọi bảng khác y như trước (chỉ khác đúng tutor.*); lần hai không đổi thêm', () => thu(() => {
      const truoc = chup(), quyen = boQuyen();
      dungCu();
      assert(boQuyen() !== quyen, 'dựng bộ quyền cũ');
      const ap: string[] = [];
      migratePrDot33a(conn, ap);
      assert(ap.length === 1 && boQuyen() === quyen, `bộ quyền còn khác: ${ap}`);
      const sau = chup();
      assert(!sau.some((x, i) => x !== truoc[i]), `bảng còn khác: ${sau.filter((x, i) => x !== truoc[i]).map((x) => x.split(' ')[0])}`);
      migratePrDot33a(conn, ap);
      assert(ap.length === 1 && !chup().some((x, i) => x !== sau[i]), 'lần hai đổi thêm');
    }));

    check('33A-8 · migrate: còn người giữ vai Head tutor → dừng, nêu mã + tên, chưa đổi gì; vai chỉ còn dòng đã kết thúc → giữ dòng vai "đã bỏ" để đọc lịch sử', () => {
      const u = one('SELECT code, full_name AS ten FROM users WHERE id = ?', P.lrTeacher.userId);
      thu(() => {
        ganVai(dungCu(), P.lrTeacher.userId, 'active');
        const truoc = chup(), ap: string[] = [];
        const e = loi(() => migratePrDot33a(conn, ap));
        assert(e?.message.includes(`${u.code} ${u.ten}`), `phải dừng và báo: ${e?.message}`);
        assert(!ap.length && !chup().some((x, i) => x !== truoc[i]), 'dừng mà đã đổi dữ liệu');
      });
      thu(() => {
        ganVai(dungCu(), P.lrTeacher.userId, 'ended');
        const ap: string[] = [];
        migratePrDot33a(conn, ap); migratePrDot33a(conn, ap);
        const r = one("SELECT r.status AS vai, ur.status AS gan FROM roles r JOIN user_roles ur ON ur.role_id = r.id WHERE r.key = 'head_tutor'");
        assert(ap.length === 1 && r?.vai === 'retired' && r.gan === 'retired', JSON.stringify([ap, r]));
        assert(!one("SELECT 1 x FROM permissions WHERE key LIKE 'tutor.%'"), 'còn quyền tutor.*');
      });
    });

    check('33A-9 · không vai nào còn quyền hay mục Tutor; trang Vai trò không có "Chưa xếp nhóm"', () => {
      const la = all('SELECT key FROM permissions').map((x) => x.key).filter((k) => !(k in MO_TA_QUYEN));
      assert(!la.length, `quyền chưa xếp nhóm: ${la}`);
      assert(!(ROLES as readonly string[]).includes('head_tutor') && !one("SELECT 1 x FROM roles WHERE key = 'head_tutor' AND status = 'active'"), 'còn vai Head tutor');
      for (const { id } of all(`SELECT MIN(ur.user_id) AS id FROM user_roles ur WHERE ur.status = 'active' GROUP BY ur.role_id`)) {
        xoaNho();
        const muc = khuVucHienThi(navOf(loadPrincipal(id)) as any).map((k: any) => k.key);
        assert(!muc.includes('tutor'), `người dùng ${id}: ${muc}`);
      }
    });

    await checkAsync('33A-10 · đường máy chủ của trang Tutor 404 kể cả Quản trị; ô Người dạy (/tutors/chon?paId) còn chạy, có cả tutor lẫn GV', async () => {
      for (const u of ['/tutors', '/tutors/1', '/tutors/xuat-buoi', '/tutors/ten-go-tay']) assert((await goi(P.admin.userId, u)).ma === 404, `${u} còn sống`);
      assert((await goi(P.admin.userId, '/tutors/tai-len', { rows: [], luu: false })).ma === 404, 'tải danh sách còn sống');
      const pa = one(`SELECT i.id FROM case_interventions i JOIN sos_cases c ON c.id = i.case_id JOIN enrollments e ON e.student_id = c.student_id AND e.status = 'active' WHERE i.kind = 'tutor' AND i.status = 'started' ORDER BY i.id LIMIT 1`).id;
      const r = await goi(P.admin.userId, `/tutors/chon?paId=${pa}`);
      assert(r.ma === 200 && ['tutor', 'gv'].every((l) => r.d.ds.some((x: any) => x.loai === l)), `${r.ma} ${JSON.stringify(r.d)?.slice(0, 200)}`);
    });

    check('33A-11 · Thùng rác cũ: tutor + nhận xét khôi phục về y như trước; Quản trị mọi mục, Head chỉ tutor mình đã xoá; GV, CX 403; lần hai 409', () => thu(() => {
      const BO = new Set(['thung_rac', 'audit_logs', 'notifications', 'ghi_dao', 'demo_config']);
      const chupKhac = () => chup().filter((x) => !BO.has(x.split(' ')[0]));
      const id = Number(conn.prepare(`INSERT INTO tutors (ten, sdt, chi_online, ky_nang, created_at) VALUES ('Tutor 33a', '0911222333', 1, 'L', '2026-01-01T00:00:00.000Z')`).run().lastInsertRowid);
      const nx = Number(conn.prepare(`INSERT INTO tutor_nhan_xet (tutor_id, ket_luan, noi_dung, nguoi_id, luc) VALUES (?, 'on', 'Dạy đều.', ?, '2026-01-02T00:00:00.000Z')`).run(id, P.admin.userId).lastInsertRowid);
      const goc = chupKhac();
      /* Mục Thùng rác đúng như trang Tutor cũ đã ghi. */
      const xoaNhanXet = () => { const c = new BoChup(conn); c.ghiGoc('tutors', id); c.chay('DELETE FROM tutor_nhan_xet WHERE id = ?', nx);
        return ghiThungRac(conn, { loai: 'nhan_xet_tutor', doiTuongId: nx, nhan: 'Nhận xét tutor Tutor 33a', nguoi: P.mbManager.userId, chup: c }); };
      const xoaTutor = () => { const c = new BoChup(conn); c.chay('DELETE FROM tutor_nhan_xet WHERE tutor_id = ?', id); c.chay('DELETE FROM tutors WHERE id = ?', id);
        return ghiThungRac(conn, { loai: 'tutor', doiTuongId: id, nhan: 'Tutor Tutor 33a', nguoi: P.mbManager.userId, chup: c }); };
      const cx = loadPrincipal(one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'cx' AND ur.status = 'active' LIMIT 1`).id);
      const thuRac = (rac: number, chan: any[], duoc: any) => {
        for (const p of chan) assert(loi(() => khoiPhucRac(p, rac))?.status === 403, `người ${p.userId} phải 403`);
        xoaNho(); khoiPhucRac(duoc, rac);
        const khac = chupKhac().filter((x, i) => x !== goc[i]).map((x) => x.split(' ')[0]);
        assert(!khac.length, `còn khác sau khôi phục: ${khac}`);
        assert(loi(() => khoiPhucRac(duoc, rac))?.status === 409, 'lần hai 409');
      };
      thuRac(xoaNhanXet(), [P.lrTeacher, cx, P.mbManager], P.admin);
      thuRac(xoaTutor(), [P.lrTeacher, cx, P.cpManager], P.mbManager);
      thuRac(xoaTutor(), [], P.admin);
    }));
  } finally { may.close(); }
}
