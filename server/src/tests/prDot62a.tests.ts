/**
 * Đợt 62a (N539 ① ⑨ ⑩ ⑪ ⑳): Tạm dừng thì mọi việc đang mở của HV thôi luôn, Quay lại học không mở lại việc cũ, Hoàn tác Tạm dừng trả đủ từng dòng.
 * Mỗi ca ghi trong giao dịch rồi cuộn lại.
 */
export async function runPrDot62aTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const st: any = await import('../students/students.ts'), thv: any = await import('../students/trangThaiHv.ts'), lenh: any = await import('../classes/lenhChuyen.ts');
  const hl: any = await import('../students/hangLoat.ts'), gv: any = await import('../worklist/giaoViec.ts'), yt: any = await import('../yThuc/trangThai.ts');
  const att: any = await import('../fasttrack/attempts.ts');
  const intake: any = await import('../classes/intake.ts'), lich: any = await import('../classes/schedule.ts'), { mondayOf, ensurePeriod: tuanCua } = await import('../platform/week.ts') as any;
  const { myWork } = await import('../worklist/mywork.ts') as any;
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { tuanChonDuoc } = await import('../../../shared/domain/index.ts');
  console.log('\nĐợt 62a · Tạm dừng, Quay lại học');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const thu = <T>(fn: () => T) => (): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const them = (bang: string, o: Record<string, unknown>) => Number(conn.prepare(`INSERT INTO ${bang} (${Object.keys(o).join(', ')}) VALUES (${Object.keys(o).map(() => '?').join(', ')})`).run(...Object.values(o)).lastInsertRowid);
  /* Nhật ký, lịch sử chỉ thêm dòng: không so. */
  const LICH_SU = ['audit_logs', 'ghi_dao', 'sos_case_history', 'task_history', 'viec_giao_lan', 'attempt_schedule_history', 'viec_han_lan', 'nghia_vu', 'ban_chup_lo_trinh', 'ban_chup_luot'];
  const bang = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => !LICH_SU.includes(b));
  const chup = () => new Map(bang.map((b) => [b, all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`).map((d) => { for (const c of ['updated_at', 'sua_luc']) if (c in d) d[c] = 0; return JSON.stringify(d); })]));
  const nhuCu = (truoc: Map<string, string[]>, ten: string) => {
    const nay = chup(), d = bang.flatMap((x) => { const a = new Set(truoc.get(x)), b = new Set(nay.get(x)); return [...truoc.get(x)!.filter((r) => !b.has(r)).map((r) => `${x} − ${r.slice(0, 300)}`), ...nay.get(x)!.filter((r) => !a.has(r)).map((r) => `${x} + ${r.slice(0, 300)}`)]; });
    assert(!d.length, `${ten}: khác ${d.length} dòng:\n      ${d.slice(0, 10).join('\n      ')}`);
  };
  const lop = (code: string) => one('SELECT id FROM classes WHERE code = ?', code).id as number;
  const NOW = () => new Date().toISOString();
  const HV = 'Thử Sáu Hai A';
  const HEAD = P.mbManager;

  /** HV có đủ loại việc mở. `ngay`: vừa sang lớp mới (Bàn giao còn mở); không thì có quyết định chuyển lớp chờ tuần sau. */
  const dung = (kieu: 'cho' | 'ngay') => {
    const nguon = lop('MB FT 101'), den = lop('MB FT 102');
    const sid = one(`SELECT s.id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' AND s.archived_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id AND l.trang_thai = 'cho')
      ORDER BY (SELECT COUNT(*) FROM sos_cases c WHERE c.student_id = s.id AND c.status != 'done') DESC, s.id LIMIT 1`, nguon).id as number;
    const ban = one(`SELECT s.id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' AND s.archived_at IS NULL AND s.id != ? ORDER BY s.id LIMIT 1`, nguon, sid).id as number;
    conn.prepare('UPDATE students SET full_name = ? WHERE id = ?').run(HV, sid);
    const gvcn = one(`SELECT user_id AS u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, nguon).u as number;
    const cn = one('SELECT branch_id AS b FROM classes WHERE id = ?', nguon).b as number, luot = one('SELECT MAX(id) AS id FROM assessment_attempts WHERE student_id = ?', sid).id as number;
    const cua = one(`SELECT sc.id FROM sos_cases sc WHERE sc.student_id = ? AND sc.status != 'done' ORDER BY id LIMIT 1`, sid).id as number;
    const pa = one('SELECT MIN(id) AS id FROM case_interventions WHERE case_id = ?', cua).id as number | null;
    const luc = NOW(), qua = addDays(TODAY, -3);
    them('sos_coordination_actions', { attempt_id: luot, student_id: sid, kind: 'gvcn_meeting', status: 'pending', created_at: luc, updated_at: luc });
    them('viec_bao_ph', { student_id: sid, nhan: 'thử', han: TODAY, trang_thai: 'mo', tao_luc: luc });
    them('tinh_hinh_hoc_tap', { student_id: sid, class_id: nguon, chieu: 'tvv_gvcn', noi_dung: 'thử', nguoi_gui: P.admin.userId, tao_luc: luc, han: TODAY, trang_thai: 'mo' });
    const vp = them('violations', { student_id: sid, class_id: nguon, category: 'khac', occurred_on: qua, reported_on: qua, reported_by: gvcn, description: 'thử', yeu_cau_xu_ly: 1, created_at: luc });
    const viec = (ten: string, hv: number[], o: Record<string, unknown> = {}) => {
      const id = them('tasks', { code: `CV-62${Math.random()}`, title: ten, kind: 'branch_ops', task_type: 'long_term', branch_id: cn, assignee_user_id: gvcn, due_date: TODAY, progress: 'not_started', source_type: 'tay', created_by: HEAD.userId, created_at: luc, class_id: nguon, ...o });
      for (const h of hv) them('task_students', { task_id: id, student_id: h, created_at: luc });
      return id;
    };
    viec('Việc riêng', [sid]);
    const chung = viec('Việc hai HV', [sid, ban]);
    const cha = viec('Việc cha không gắn HV', []); viec('Việc con gắn HV', [sid], { parent_task_id: cha });
    const tuyen = viec(`HV mới · ${HV}`, [sid], { tuyen_loai: 'hv_moi', tuyen_khoa: 990062, source_type: 'tuyen' }); viec(`GVCN nhận thông tin · ${HV}`, [sid], { parent_task_id: tuyen, source_type: 'tuyen' });
    const the = (loai: string, dtl: string, dti: number) => them('yeu_cau_duyet', { loai, phan_loai: 'hoc-thuat', doi_tuong_loai: dtl, doi_tuong_id: dti, hoc_vien_id: sid, lop_id: nguon, chi_nhanh_id: cn, nguoi_xin: gvcn, du_lieu: '{}', han_duyet: addDays(TODAY, 3), trang_thai: 'cho', tao_luc: luc });
    the('khong_theo_doi', 'sos_case', cua); if (pa) the('xin_y_kien', 'intervention', pa);
    const r = lenh.raLenh(P.admin, { lopNguonId: nguon, boiCanh: 'giua-khoa', tuanChung: kieu === 'ngay' ? TODAY : tuanChonDuoc(TODAY)[0], dongs: [{ studentId: sid, huong: 'chuyen_lop', toClassId: den, lyDo: 'Thử 62a' }] }); xoaNho();
    const l = one(`SELECT * FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1`, sid);
    assert(l && l.han_gvcn && l.trang_thai === (kieu === 'ngay' ? 'da_chuyen' : 'cho'), `tiền đề: quyết định có Bàn giao ${JSON.stringify(r.failed)}`);
    /* Đổi GV ở lớp HV đang học: phiếu Bàn giao đổi GV còn mở. */
    const lopNay = kieu === 'ngay' ? den : nguon, moi = one(`SELECT user_id AS u FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND user_id != ? LIMIT 1`, lopNay, gvcn).u as number;
    const doi = them('doi_phan_cong', { class_id: lopNay, khoa: 'reading', nguoi_cu: gvcn, nguoi_moi: moi, hieu_luc: TODAY, trang_thai: 'da_ap', tao_boi: HEAD.userId, tao_luc: luc });
    const bg = them('ban_giao_gv', { class_id: lopNay, nguoi_cu: gvcn, nguoi_lam: gvcn, hieu_luc: TODAY, han: addDays(TODAY, 3), trang_thai: 'mo', tao_luc: luc, tao_boi: HEAD.userId });
    them('ban_giao_gv_mon', { ban_giao_id: bg, mon: 'reading', nguoi_moi: moi, doi_id: doi, trang_thai: 'mo' });
    xoaNho();
    return { sid, ban, nguon, den, vp, chung, lenhId: l.id as number, bg, cua };
  };
  /* Dòng việc (mọi vai: Tất cả của Quản trị, Của tôi của từng người trong chi nhánh, Đang theo dõi) có tên hoặc id HV. */
  const nguoiCn = all(`SELECT DISTINCT ur.user_id AS u FROM user_roles ur JOIN users x ON x.id = ur.user_id AND x.status = 'active' WHERE ur.status = 'active' AND ur.branch_id = ?`, one(`SELECT id FROM branches WHERE code = 'MB'`).id).map((r) => r.u as number);
  /* Tính từ hồ sơ hiện tại của HV đang học, không phải việc bỏ dở. */
  const HIEN_TAI = /^(khai_bac|moc|mt-thi|thieu-mt|mt-trung|xep-lai-vang|kyvong|chotft|bc-ph|score)/;
  const viecCua = (sid: number): string[] => {
    const ra = new Set<string>();
    const xet = (ai: string, p: any, o: any) => {
      xoaNho();
      const di = (x: any) => {
        for (const c of [...(x.con ?? []), ...(x.ds ?? [])]) di(c);
        const { con, ds, ...rieng } = x;
        if (!HIEN_TAI.test(String(x.key)) && (x.studentId === sid || JSON.stringify(rieng).includes(HV) || (x.emIds ?? []).includes(sid))) ra.add(`${ai}|${x.key}`);
      };
      for (const x of myWork(p, o).items) di(x);
      xoaNho();
      for (const n of gv.viecTheoDoi(p).nhom) for (const d of n.mo) if (JSON.stringify(d).includes(HV)) ra.add(`${ai}|theo-doi:${n.loai}:${d.id}`);
    };
    xet('*', P.admin, { nguoi: 'tat-ca' });
    for (const u of nguoiCn) xet(String(u), loadPrincipal(u), { nguoi: 'toi' });
    xoaNho();
    return [...ra].sort();
  };
  const khongCon = (sid: number, luc: string) => { const v = viecCua(sid); assert(!v.length, `${luc}: còn ${v.length} việc:\n      ${v.slice(0, 20).join('\n      ')}`); };
  const dungHv = (sid: number, date = TODAY) => { thv.doiTrangThai(HEAD, sid, { status: 'inactive', date, reason: 'Thử 62a' }); xoaNho(); };

  for (const kieu of ['cho', 'ngay'] as const) {
    check(`62a-2 · [M] HV đủ loại việc mở (${kieu === 'cho' ? 'quyết định chuyển lớp chờ' : 'vừa chuyển lớp'}): Tạm dừng, Quay lại không còn việc nào; Hoàn tác Quay lại rồi Hoàn tác Tạm dừng trả đủ từng dòng`, thu(() => {
      const o = dung(kieu), viec0 = viecCua(o.sid);
      const loai = new Set(viec0.map((x) => x.split('|')[1].split(':')[0]));
      assert(['ban_giao_gv', 'yt_xu_ly'].every((l) => loai.has(l)) && viec0.length > 15, `tiền đề: HV nhiều loại việc (${viec0.length}: ${[...loai].join()})`);
      const truoc = chup();
      dungHv(o.sid); khongCon(o.sid, 'Tạm dừng');
      assert(one('SELECT COUNT(*) AS n FROM task_students WHERE task_id = ? AND student_id = ?', o.chung, o.ban).n === 1 && one('SELECT progress AS p FROM tasks WHERE id = ?', o.chung).p === 'not_started', 'việc còn HV khác thì giữ');
      const dangDung = chup();
      thv.quayLaiHoc(HEAD, o.sid, { cach: 'hoc_tiep' }); khongCon(o.sid, 'Quay lại học');
      const luc = thv.hoanTacQuayLai(HEAD, o.sid); xoaNho();
      assert(luc.status === 'inactive', 'Hoàn tác Quay lại: HV về Tạm dừng'); nhuCu(dangDung, 'Hoàn tác Quay lại'); khongCon(o.sid, 'Hoàn tác Quay lại');
      st.hoanTacTamDung(HEAD, o.sid); xoaNho();
      nhuCu(truoc, 'Hoàn tác Tạm dừng');
      const sau = viecCua(o.sid); assert(JSON.stringify(sau) === JSON.stringify(viec0), `việc sau Hoàn tác khác: ${viec0.filter((x) => !sau.includes(x)).join()} | ${sau.filter((x) => !viec0.includes(x)).join()}`);
    }));
  }
  check('62a-2b · Quay lại bằng Lộ trình mới, hoặc sang lớp khác: không việc cũ nào sống lại; Hoàn tác hai bước trả đủ', () => {
    for (const o of [{ cach: 'lo_trinh_moi', taoViec: false }, { cach: 'hoc_tiep', lopMoiId: lop('MB FT 102') }]) thu(() => {
      const x = dung('cho'), truoc = chup();
      dungHv(x.sid); thv.quayLaiHoc(HEAD, x.sid, o); khongCon(x.sid, JSON.stringify(o));
      thv.hoanTacQuayLai(HEAD, x.sid); xoaNho(); st.hoanTacTamDung(HEAD, x.sid); xoaNho();
      nhuCu(truoc, JSON.stringify(o));
    })();
  });
  check('62a-4 · Case đã thôi vì Tạm dừng vẫn đọc được ở hồ sơ sau khi quay lại, không vào Thùng rác', thu(() => {
    const o = dung('cho'), rac = one('SELECT COUNT(*) AS n FROM thung_rac').n, so = one('SELECT COUNT(*) AS n FROM sos_cases WHERE student_id = ?', o.sid).n;
    dungHv(o.sid); thv.quayLaiHoc(HEAD, o.sid, { cach: 'hoc_tiep' }); xoaNho();
    assert(one('SELECT COUNT(*) AS n FROM thung_rac').n === rac && one('SELECT COUNT(*) AS n FROM sos_cases WHERE student_id = ?', o.sid).n === so, 'Case còn nguyên trong bảng');
    const c = one('SELECT status, system_close_reason AS ly FROM sos_cases WHERE id = ?', o.cua);
    assert(c.status === 'done' && c.ly === 'luu_tru', `Case: ${JSON.stringify(c)}`);
  }));
  check('62a-1 · Vi phạm chưa xử lý trước lần quay lại dừng hẳn: khác ngày, cùng ngày, và khi quay lại bằng Lộ trình mới; vi phạm mới tính bình thường', () => {
    for (const [ngayDung, cach] of [[-3, 'hoc_tiep'], [0, 'hoc_tiep'], [0, 'lo_trinh_moi'], [-3, 'lo_trinh_moi']] as const) thu(() => {
      const o = dung('cho');
      const vp = (id: number) => { xoaNho(); return yt.trangThaiYThuc([o.sid]).get(o.sid).viPham.get(id); };
      if (ngayDung) conn.prepare('UPDATE violations SET occurred_on = ?1, reported_on = ?1, created_at = ?2 WHERE id = ?3').run(addDays(TODAY, ngayDung - 2), `${addDays(TODAY, ngayDung - 2)}T03:00:00.000Z`, o.vp);
      assert(['can_xu_ly', 'qua_han'].includes(vp(o.vp).t), 'tiền đề: vi phạm bắt buộc xử lý');
      dungHv(o.sid, addDays(TODAY, ngayDung)); thv.quayLaiHoc(HEAD, o.sid, { cach });
      assert(vp(o.vp).t === 'da_ghi_nhan', `${ngayDung} ${cach}: vi phạm cũ ${JSON.stringify(vp(o.vp))}`);
      const cy = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active' ORDER BY seq DESC LIMIT 1`, o.sid).id;
      const moi = them('violations', { student_id: o.sid, cycle_id: cy, class_id: o.nguon, category: 'khac', occurred_on: TODAY, reported_on: TODAY, reported_by: HEAD.userId, description: 'mới', yeu_cau_xu_ly: 1, created_at: new Date(Date.now() + 5).toISOString() });
      assert(['can_xu_ly', 'qua_han'].includes(vp(moi).t), `${ngayDung} ${cach}: vi phạm mới ${JSON.stringify(vp(moi))}`);
    })();
  });
  check('62a-5 · Điểm cũ lưu lại, sửa xuống sau khi quay lại: không Case, không việc SOS; điểm mới dưới kỳ vọng: sinh Case bình thường', () => {
    const mo = (sid: number) => { xoaNho(); return { ca: all(`SELECT id, topic FROM sos_cases WHERE student_id = ? AND status != 'done'`, sid), ph: all(`SELECT id, kind FROM sos_coordination_actions WHERE student_id = ? AND status = 'pending'`, sid) }; };
    for (const kieu of ['cu', 'moi'] as const) thu(() => {
      /* MT đủ điểm gần nhất của HV đang học, có một ô Reading / Listening đạt và chưa từng có Case của kỹ năng đó. */
      const o = one(`SELECT a.student_id AS sid, a.id, x.skill FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
          JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active' JOIN classes c ON c.id = a.class_id AND c.status = 'active' AND c.code LIKE 'MB FT %'
          JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.status = 'active' JOIN assessment_scores x ON x.attempt_id = a.id AND x.skill IN ('reading', 'listening')
        WHERE a.kind = 'mock' AND a.status = 'done' AND a.lich_su = 0 AND COALESCE(a.kck_at_attempt, 0) = 0 AND NOT EXISTS (SELECT 1 FROM sos_cases sc WHERE sc.student_id = s.id AND sc.topic = x.skill)
          AND NOT EXISTS (SELECT 1 FROM assessment_attempts b JOIN assessment_scores y ON y.attempt_id = b.id WHERE b.student_id = s.id AND b.kind = 'mock' AND b.attempt_no > a.attempt_no)
        ORDER BY a.id DESC LIMIT 1`) as { sid: number; id: number; skill: string } | undefined;
      assert(o, 'tiền đề: có HV');
      const a = o.id, k = o.skill;
      conn.prepare('UPDATE assessment_scores SET nhap_dau_ngay = ? WHERE attempt_id = ?').run(addDays(TODAY, -10), a);
      dungHv(o.sid, addDays(TODAY, -3)); thv.quayLaiHoc(HEAD, o.sid, { cach: 'hoc_tiep' }); xoaNho();
      const t0 = mo(o.sid); assert(!t0.ca.length && !t0.ph.length, `tiền đề: quay lại không còn gì ${JSON.stringify(t0)}`);
      if (kieu === 'moi') conn.prepare('UPDATE assessment_scores SET nhap_dau_ngay = ? WHERE attempt_id = ? AND skill = ?').run(TODAY, a, k);   // ô này có điểm lần đầu sau khi quay lại
      xoaNho(); att.saveScore(P.admin, a, k, { rawScore: 8, lyDo: 'nhập nhầm' }, TODAY);
      const t = mo(o.sid);
      if (kieu === 'cu') assert(!t.ca.length && !t.ph.length, `điểm cũ mở việc: ${JSON.stringify(t)}`);
      else assert(t.ca.some((c: any) => c.topic === k) && t.ca.length === 1, `điểm mới: đúng một Case ${JSON.stringify(t)}`);
    })();
  });
  check('62a-7 · HV vào lớp thường từ tuần sau: không có bài thi của tuần trước tuần vào; bài từ tuần vào trở đi vẫn có', thu(() => {
    const cls = one(`SELECT c.id FROM classes c JOIN programmes g ON g.code = c.programme_code WHERE c.status = 'active' AND c.programme_code IN ('FOU', 'BE', 'ELE') AND c.start_period_id IS NOT NULL ORDER BY c.id LIMIT 1`).id as number;
    const nay = mondayOf(TODAY), pr = lich.classProgress(cls);
    conn.prepare('UPDATE classes SET start_period_id = ? WHERE id = ?').run(tuanCua(addDays(nay, -7 * (pr.progressWeek - 1))).id, cls); xoaNho();
    assert(lich.classProgress(cls).progressWeekStart === nay, 'tiền đề: Progress tuần này');
    const bai = (tu: string) => {
      const r = intake.commitIntake(P.admin, { classId: cls, rows: [{ fullName: `Thử Sáu Hai ${tu}`, startWeek: tu, email: `d62a-${tu}@vi-du.test`, dob: '2010-01-01' }] }); xoaNho();
      assert(r.added === 1, `Thêm HV: ${JSON.stringify(r)}`);
      return all(`SELECT a.kind FROM assessment_attempts a WHERE a.student_id = ? AND a.status != 'cancelled' ORDER BY a.kind`, r.studentIds[0]).map((x) => x.kind).join();
    };
    assert(bai(nay) === 'final,progress', 'vào tuần này: đủ hai bài');
    assert(bai(addDays(nay, 7)) === 'final', 'vào tuần sau: chỉ Final');
  }));
}
