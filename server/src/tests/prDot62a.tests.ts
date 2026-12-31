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
  const bg: any = await import('../classes/banGiao.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const luat: any = await import('../classes/luatLoTrinh.ts');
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
  const chup = () => new Map(bang.map((b) => [b, all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`).map((d) => { for (const c of ['updated_at', 'sua_luc']) if (c in d) d[c] = 0; if (b === 'viec_bao_ph' && d.bo_ly_do === 'system_luu_tru') d.bo_luc = 0; return JSON.stringify(d); })]));   // Hoàn tác Quay lại: việc báo PH vừa mở lại đóng lần nữa, giờ đóng mới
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
    them('sos_coordination_actions', { attempt_id: luot, student_id: sid, kind: 'talk_family', preset: 1, status: 'removed', remove_reason_code: 'cho_duyet_bo', remove_reason_text: 'thử', removed_at: luc, created_at: luc, updated_at: luc });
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
  /** `lenhCho`: quyết định chuyển lớp còn chờ sau khi quay lại → chỉ còn đúng việc báo PH của nó (Đợt 76b, N581 câu 28). */
  const khongCon = (sid: number, luc: string, lenhCho?: number) => {
    const v = viecCua(sid).filter((x) => !lenhCho || !/\|(bao-ph|theo-doi:bao_ph):/.test(x));
    if (lenhCho) assert(JSON.stringify(all(`SELECT lenh_chuyen_id AS l FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo'`, sid)) === JSON.stringify([{ l: lenhCho }]), `${luc}: đúng một việc báo PH của quyết định đang chờ`);
    assert(!v.length, `${luc}: còn ${v.length} việc:\n      ${v.slice(0, 20).join('\n      ')}`);
  };
  const dungHv = (sid: number, date = TODAY) => { thv.doiTrangThai(HEAD, sid, { status: 'inactive', date, reason: 'Thử 62a' }); xoaNho(); };

  for (const kieu of ['cho', 'ngay'] as const) {
    check(`62a-2 · [M] HV đủ loại việc mở (${kieu === 'cho' ? 'quyết định chuyển lớp chờ' : 'vừa chuyển lớp'}): Tạm dừng, Quay lại không còn việc nào ngoài việc báo PH của quyết định chờ; Hoàn tác Quay lại rồi Hoàn tác Tạm dừng trả đủ từng dòng`, thu(() => {
      const o = dung(kieu), viec0 = viecCua(o.sid);
      const loai = new Set(viec0.map((x) => x.split('|')[1].split(':')[0]));
      assert(['ban_giao_gv', 'yt_xu_ly'].every((l) => loai.has(l)) && viec0.length > 15, `tiền đề: HV nhiều loại việc (${viec0.length}: ${[...loai].join()})`);
      const truoc = chup();
      dungHv(o.sid); khongCon(o.sid, 'Tạm dừng');
      assert(one('SELECT COUNT(*) AS n FROM task_students WHERE task_id = ? AND student_id = ?', o.chung, o.ban).n === 1 && one('SELECT progress AS p FROM tasks WHERE id = ?', o.chung).p === 'not_started', 'việc còn HV khác thì giữ');
      assert(!one(`SELECT 1 FROM sos_coordination_actions WHERE student_id = ? AND remove_reason_code = 'cho_duyet_bo'`, o.sid), 'bước SOS còn ghi Chờ duyệt bỏ');
      const dangDung = chup();
      thv.quayLaiHoc(HEAD, o.sid, { cach: 'hoc_tiep' }); khongCon(o.sid, 'Quay lại học', kieu === 'cho' ? o.lenhId : undefined);
      const luc = thv.hoanTacQuayLai(HEAD, o.sid); xoaNho();
      assert(luc.status === 'inactive', 'Hoàn tác Quay lại: HV về Tạm dừng'); nhuCu(dangDung, 'Hoàn tác Quay lại'); khongCon(o.sid, 'Hoàn tác Quay lại');
      st.hoanTacTamDung(HEAD, o.sid); xoaNho();
      nhuCu(truoc, 'Hoàn tác Tạm dừng');
      const sau = viecCua(o.sid); assert(JSON.stringify(sau) === JSON.stringify(viec0), `việc sau Hoàn tác khác: ${viec0.filter((x) => !sau.includes(x)).join()} | ${sau.filter((x) => !viec0.includes(x)).join()}`);
    }));
  }
  check('62a-2b · Quay lại bằng Lộ trình mới, hoặc sang lớp khác: không việc cũ nào sống lại, trừ việc báo PH của quyết định còn chờ; Hoàn tác hai bước trả đủ', () => {
    for (const o of [{ cach: 'lo_trinh_moi', taoViec: false }, { cach: 'hoc_tiep', lopMoiId: lop('MB FT 102') }]) thu(() => {
      const x = dung('cho'), truoc = chup();
      dungHv(x.sid); thv.quayLaiHoc(HEAD, x.sid, o); khongCon(x.sid, JSON.stringify(o), one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, x.sid)?.id);
      thv.hoanTacQuayLai(HEAD, x.sid); xoaNho(); st.hoanTacTamDung(HEAD, x.sid); xoaNho();
      nhuCu(truoc, JSON.stringify(o));
    })();
  });
  check('62a-6 · Bàn giao đã xác nhận trước khi nghỉ: quay lại học không còn việc (kể cả môn GV chưa ghi), phiếu còn nguyên, không mở lại thành phiếu không ai thấy', thu(() => {
    const o = dung('ngay');
    conn.prepare('UPDATE lenh_chuyen_lop SET xac_nhan_luc = ?, xac_nhan_boi = ? WHERE id = ?').run(NOW(), HEAD.userId, o.lenhId);
    dungHv(o.sid); thv.quayLaiHoc(HEAD, o.sid, { cach: 'hoc_tiep' }); khongCon(o.sid, 'Quay lại học');
    let ma = 0; try { bg.moLaiBanGiao(P.admin, o.lenhId); } catch (e: any) { ma = e.status; }
    assert(ma === 400 && one('SELECT xac_nhan_luc AS x FROM lenh_chuyen_lop WHERE id = ?', o.lenhId).x, `mở lại: ${ma}`);
  }));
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
      if (!o) throw new Error('tiền đề: có HV');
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
  /** HV lớp Fast Track có TVV, không quyết định chuyển lớp; người cần biết: TVV, GV của lớp, Head, GĐCN chi nhánh, BPXL. */
  const hvTin = (n: number) => {
    const cid = lop('MB FT 101'), cn = one('SELECT branch_id AS b FROM classes WHERE id = ?', cid).b as number;
    const ds = all(`SELECT s.id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' AND s.archived_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id AND l.trang_thai = 'cho') ORDER BY s.id LIMIT ?`, cid, n).map((r) => r.id as number);
    const vai = (k: string) => one(`SELECT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users x ON x.id = ur.user_id AND x.status = 'active' WHERE r.key = ? AND ur.status = 'active' AND ur.branch_id = ? LIMIT 1`, k, cn)?.u as number;
    if (!vai('branch_director')) {   // bộ dữ liệu mẫu không có GĐCN: gán một người chưa liên quan
      const u = one(`SELECT id FROM users WHERE status = 'active' AND id NOT IN (SELECT user_id FROM teacher_assignments WHERE status = 'active') AND id NOT IN (SELECT user_id FROM user_roles WHERE status = 'active' AND (branch_id = ? OR branch_id IS NULL)) LIMIT 1`, cn);
      assert(u, 'tiền đề: có người để gán GĐCN');
      conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', '2026-01-01T00:00:00Z' FROM roles WHERE key = 'branch_director'`).run(u.id, cn); xoaNho();
    }
    const tvv = vai('consultant'), gdcn = vai('branch_director'), head = vai('manager');
    for (const id of ds) conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, id);
    const gv = all(`SELECT DISTINCT user_id AS u FROM teacher_assignments ta JOIN users x ON x.id = ta.user_id AND x.status = 'active' WHERE ta.class_id = ? AND ta.status = 'active'`, cid).map((r) => r.u as number);
    assert(ds.length === n && tvv && gdcn && head && gv.length > 1, `tiền đề ${JSON.stringify({ ds, tvv, gdcn, head, gv })}`);
    return { cid, ds, can: [...new Set([tvv, gdcn, head, ...gv])], tvv, gdcn, head, gv };
  };
  const mocTin = () => one('SELECT COALESCE(MAX(id), 0) AS n FROM notifications').n as number;
  const tinTu = (moc: number) => all('SELECT id, user_id AS u, title, dedup_key AS k, read_at AS doc FROM notifications WHERE id > ? ORDER BY id', moc);
  const motTin = (moc: number, can: number[], bam: number, chu: string, ten: string) => {
    const ds = tinTu(moc);
    for (const u of can.filter((x) => x !== bam)) { const t = ds.filter((x) => x.u === u); assert(t.length === 1 && t[0].title.startsWith(chu), `${ten} · người ${u}: ${JSON.stringify(t)}`); }
    assert(!ds.some((x) => x.u === bam), `${ten}: người bấm nhận tin`);
    const dem = new Map<number, number>(); for (const x of ds) dem.set(x.u, (dem.get(x.u) ?? 0) + 1);
    assert([...dem.values()].every((n) => n === 1), `${ten}: có người nhận hơn một tin ${JSON.stringify(ds)}`);
  };
  check('62a-9 · Tạm dừng, Quay lại học (mọi cách): TVV, GVCN, GV bộ môn, Head, GĐCN mỗi người đúng một tin, người bấm không nhận; Hoàn tác gỡ tin chưa đọc, giữ tin đã đọc', () => {
    for (const cach of [{ cach: 'hoc_tiep' }, { cach: 'lo_trinh_moi', taoViec: false }, { cach: 'hoc_tiep', lopMoiId: lop('MB FT 102') }]) thu(() => {
      const o = hvTin(1), sid = o.ds[0], p = loadPrincipal(o.head) as any, ten = JSON.stringify(cach);
      conn.prepare(`UPDATE sos_cases SET owner_user_id = ? WHERE student_id = ? AND status != 'done'`).run(o.gv[0], sid);
      let m = mocTin();
      thv.doiTrangThai(p, sid, { status: 'inactive', date: TODAY, reason: 'thử' }); xoaNho();
      motTin(m, o.can, o.head, 'Tạm dừng · ', `${ten} Tạm dừng`);
      m = mocTin(); thv.quayLaiHoc(p, sid, cach); xoaNho();
      const gvMoi = cach.lopMoiId ? all(`SELECT DISTINCT user_id AS u FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, cach.lopMoiId).map((r) => r.u as number) : o.gv;
      motTin(m, [...new Set([o.tvv, o.gdcn])], o.head, cach.cach === 'hoc_tiep' ? 'Quay lại học · ' : 'Lộ trình mới · ', `${ten} Quay lại`);
      assert(gvMoi.every((u) => tinTu(m).filter((x) => x.u === u).length === 1), `${ten}: GV của lớp ${JSON.stringify(tinTu(m))}`);
      conn.prepare('UPDATE notifications SET read_at = ? WHERE id > ? AND user_id = ?').run(NOW(), m, o.tvv);
      thv.hoanTacQuayLai(p, sid); xoaNho();
      const con = tinTu(m); assert(con.every((x) => x.u === o.tvv) && (cach.lopMoiId || con.length === 1), `${ten} Hoàn tác: ${JSON.stringify(con)}`);
    })();
  });
  check('62a-9b · Hàng loạt: Tạm dừng 3 HV, Quay lại 3 HV (một lượt) mỗi người một tin "3 HV"; HV cuối hoàn tác thì gỡ', thu(() => {
    const o = hvTin(3), p = P.admin; let m = mocTin();
    hl.chay(p, { viec: 'tam-dung', studentIds: o.ds, date: TODAY }); xoaNho();
    motTin(m, o.can, p.userId, 'Tạm dừng · 3 HV', 'lô Tạm dừng');
    m = mocTin();
    for (const id of o.ds) { thv.quayLaiHoc(p, id, { cach: 'hoc_tiep', luot: 'luot-thu-62a' }); xoaNho(); }
    motTin(m, o.can, p.userId, 'Quay lại học · 3 HV', 'lượt Quay lại');
    for (const id of o.ds) { thv.hoanTacQuayLai(p, id); xoaNho(); }
    assert(!tinTu(m).length, `Hoàn tác cả lượt: ${JSON.stringify(tinTu(m))}`);
  }));
  check('62a-9c · Bảo lưu cả lớp, xếp lớp cho HV Tạm dừng: cũng báo đủ người, mỗi người một tin', thu(() => {
    const o = hvTin(2), p = P.admin; let m = mocTin();
    luat.apDungBaoLuuCaLop(p, { fromClassId: o.cid, ngay: TODAY, dongs: o.ds.map((sid) => ({ sid, lyDo: 'thử' })) }); xoaNho();
    motTin(m, o.can, p.userId, 'Tạm dừng · 2 HV', 'bảo lưu cả lớp');
    m = mocTin(); const den = lop('MB FT 102');
    thv.xepLopCoHoanTac(p, o.ds[0], den, () => st.transferStudent(p, o.ds[0], den, TODAY, 'thử', { note: 'thử' })); xoaNho();
    motTin(m, [o.tvv, o.gdcn], p.userId, 'Quay lại học · ', 'xếp lớp');
    thv.hoanTacQuayLai(p, o.ds[0]); xoaNho();
    assert(!tinTu(m).length, `Hoàn tác xếp lớp: ${JSON.stringify(tinTu(m))}`);
  }));
  /* ---- Sửa sau rà bản gộp Đợt 62 ---- */
  check('62a-R1 · Bước tiếp Tạm dừng, đổi sang Lộ trình mới (ngay, hoặc hẹn tuần sau), Hoàn tác, Hoàn tác tiếp Tạm dừng: về đúng lần Tạm dừng cũ, việc cũ mở lại đủ', () => {
    for (const them of [{}, { batDau: addDays(mondayOf(TODAY), 7) }]) thu(() => {
      const x = dung('cho'), cy = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active' ORDER BY seq DESC LIMIT 1`, x.sid).id as number;
      conn.prepare('UPDATE learning_cycles SET thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6, thi_that_ngay = ? WHERE id = ?').run(addDays(TODAY, -2), cy); xoaNho();
      const nhatKy = ['journey_events', 'notifications'], khac = (ten: string, a: Map<string, string[]>) => { for (const b of nhatKy) a.delete(b); return a; };
      const truoc = khac('', chup());
      bt.chonBuocTiep(HEAD, cy, { chon: 'tam_dung', date: TODAY }); xoaNho(); khongCon(x.sid, 'Bước tiếp Tạm dừng');
      const dangDung = khac('', chup()), mocDung = all(`SELECT id, event_type FROM journey_events WHERE student_id = ? AND event_type IN ('pause', 'resume') ORDER BY id`, x.sid);
      bt.chonBuocTiep(HEAD, cy, { chon: 'lo_trinh_moi', route: 'LT2', taoViec: false, ...them }); xoaNho();
      bt.boChonBuocTiep(HEAD, cy); xoaNho();
      const soVoi = (a: Map<string, string[]>, ten: string) => { const nay = chup(), d = [...a.keys()].flatMap((b) => { const A = new Set(a.get(b)), N = new Set(nay.get(b)); return [...a.get(b)!.filter((r) => !N.has(r)).map((r) => `${b} − ${r.slice(0, 260)}`), ...nay.get(b)!.filter((r) => !A.has(r)).map((r) => `${b} + ${r.slice(0, 260)}`)]; }); assert(!d.length, `${JSON.stringify(them)} ${ten}: khác ${d.length} dòng:\n      ${d.slice(0, 8).join('\n      ')}`); };
      soVoi(dangDung, 'Hoàn tác Lộ trình mới');
      const moc = all(`SELECT id, event_type FROM journey_events WHERE student_id = ? AND event_type IN ('pause', 'resume') ORDER BY id`, x.sid);
      assert(JSON.stringify(moc) === JSON.stringify(mocDung), `mốc: ${JSON.stringify([mocDung, moc])}`);
      bt.boChonBuocTiep(HEAD, cy); xoaNho();
      soVoi(truoc, 'Hoàn tác Tạm dừng');
    })();
  });
  check('62a-R2 · HV quay lại học từ trước Đợt 62, SOS và Case còn mở: GV lưu lại ô điểm cũ thì bước SOS, Case (cả Case tạm) giữ nguyên', () => {
    const MO = (id: number) => all(`SELECT 'b' AS k, id FROM sos_coordination_actions WHERE attempt_id = ?1 AND status = 'pending' UNION ALL SELECT 'c', id FROM sos_cases WHERE attempt_id = ?1 AND status != 'done' ORDER BY 1, 2`, id);
    for (const tam of [false, true]) thu(() => {
      const o = one(`SELECT a.id, a.student_id AS sid, a.class_id AS cid, x.skill, x.raw_score AS raw FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
          JOIN sos_cases sc ON sc.attempt_id = a.id AND sc.status != 'done' AND sc.tam = 0 AND sc.chon_sos IS NULL JOIN case_signals g ON g.case_id = sc.id AND g.attempt_id = a.id AND g.status = 'linked'
          JOIN assessment_scores x ON x.attempt_id = a.id AND x.skill = g.skill AND x.skill IN ('reading', 'listening') AND x.raw_score IS NOT NULL
        WHERE a.kind = 'mock' AND a.status = 'done' AND a.lich_su = 0 AND EXISTS (SELECT 1 FROM sos_coordination_actions p WHERE p.attempt_id = a.id AND p.preset = 1 AND p.status = 'pending')
          AND NOT EXISTS (SELECT 1 FROM assessment_attempts b JOIN assessment_scores y ON y.attempt_id = b.id WHERE b.student_id = s.id AND b.kind = 'mock' AND b.attempt_no > a.attempt_no) ORDER BY a.id DESC LIMIT 1`) as any;
      assert(o, 'tiền đề: có lượt SOS đang chạy');
      const luu = () => { xoaNho(); att.saveScore(P.admin, o.id, o.skill, { rawScore: o.raw, lyDo: 'lưu lại' }, TODAY); xoaNho(); att.saveScore(P.admin, o.id, o.skill, { rawScore: Math.max(0, o.raw - 1), lyDo: 'nhập nhầm' }, TODAY); xoaNho(); };
      if (tam) {   // xoá một ô khác: lượt chưa đủ điểm, Case thành Case tạm
        conn.prepare(`UPDATE sos_cases SET tam = 1, han_xac_nhan = NULL WHERE attempt_id = ? AND status != 'done'`).run(o.id);
        conn.prepare(`UPDATE case_interventions SET status = 'cancelled' WHERE case_id IN (SELECT id FROM sos_cases WHERE attempt_id = ? AND status != 'done')`).run(o.id);
        conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_ve_tam' WHERE attempt_id = ?`).run(o.id);
        conn.prepare(`DELETE FROM assessment_scores WHERE attempt_id = ? AND skill IN ('writing_task1', 'writing_task2', 'speaking', 'writing')`).run(o.id);
        conn.prepare(`UPDATE sos_cases SET status = 'done' WHERE attempt_id = ? AND topic != ?`).run(o.id, o.skill);
      }
      luu(); const truoc = MO(o.id); assert(truoc.some((r) => r.k === 'c') && (tam || truoc.some((r) => r.k === 'b')), `tiền đề ${tam}: ${JSON.stringify(truoc)}`);
      conn.prepare('UPDATE assessment_scores SET nhap_dau_ngay = ? WHERE attempt_id = ?').run(addDays(TODAY, -20), o.id);
      for (const [k, n] of [['pause', -12], ['resume', -5]] as const) them('journey_events', { student_id: o.sid, event_type: k, event_date: addDays(TODAY, n), title: 'thử', created_at: `${addDays(TODAY, n)}T03:00:00.000Z` });
      luu();
      assert(JSON.stringify(MO(o.id)) === JSON.stringify(truoc), `${tam ? 'Case tạm' : 'SOS đang chạy'}: ${JSON.stringify(truoc)} → ${JSON.stringify(MO(o.id))}`);
    })();
  });
  check('62a-R3 · Việc con giao tay trong panel SOS, Phối hợp, Trao đổi với PH, Tình hình (không gắn HV), kèm con cháu: Tạm dừng thì dừng, Hoàn tác trả đủ; việc con của dòng nhắc cả lớp giữ', thu(() => {
    const x = dung('cho'), khoa = (bangCha: string) => one(`SELECT MAX(id) AS id FROM ${bangCha} WHERE student_id = ?`, x.sid).id as number;
    const cn = one('SELECT branch_id AS b FROM classes WHERE id = ?', x.nguon).b;
    const viec = (loai: string | null, id: number | null, cha: number | null = null, prog = 'not_started') => them('tasks', { code: `CV-R3${Math.random()}`, title: `Việc con ${loai}`, kind: 'branch_ops', task_type: 'long_term', branch_id: cn, assignee_user_id: HEAD.userId, due_date: TODAY, progress: prog, source_type: 'tay', created_by: P.admin.userId, created_at: NOW(), cha_loai: loai, cha_id: id, parent_task_id: cha });
    const luot = one('SELECT MAX(id) AS id FROM assessment_attempts WHERE student_id = ?', x.sid).id as number;
    const ds = [viec('sos', luot, null, 'in_progress'), viec('phoi_hop', khoa('sos_coordination_actions')), viec('bao_ph', khoa('viec_bao_ph')), viec('tinh_hinh', khoa('tinh_hinh_hoc_tap'))];
    ds.push(viec(null, null, ds[0])); ds.push(viec(null, null, ds[4]));
    const giu = [viec('khoa', luot), viec('khoa', x.sid), viec('sos', one('SELECT MAX(id) AS id FROM assessment_attempts WHERE student_id = ?', x.ban).id)];
    const tt = (ids: number[]) => all(`SELECT progress AS p FROM tasks WHERE id IN (${ids.join()}) ORDER BY id`).map((r) => r.p).join();
    const truoc = chup(); dungHv(x.sid);
    assert(tt(ds) === Array(6).fill('stopped').join(), `Tạm dừng: ${tt(ds)}`); assert(tt(giu) === 'not_started,not_started,not_started', `việc khác: ${tt(giu)}`);
    thv.quayLaiHoc(HEAD, x.sid, { cach: 'hoc_tiep' }); assert(tt(ds) === Array(6).fill('stopped').join(), `Quay lại: ${tt(ds)}`);
    thv.hoanTacQuayLai(HEAD, x.sid); xoaNho(); st.hoanTacTamDung(HEAD, x.sid); xoaNho(); nhuCu(truoc, 'Hoàn tác');
  }));
  check('62a-R4 · Việc chung hai HV, dừng vì cả hai Tạm dừng: Hoàn tác HV thứ nhất thì việc (và việc con) chạy lại như trước; người dừng tay thì giữ dừng; Hoàn tác nốt HV kia trả đủ', () => {
    for (const tay of [false, true]) thu(() => {
      const x = dung('cho'), tt = (id: number) => one('SELECT progress AS p, stop_reason AS r, review_on AS n FROM tasks WHERE id = ?', id);
      conn.prepare(`UPDATE tasks SET progress = 'waiting', review_on = ? WHERE id = ?`).run(addDays(TODAY, 4), x.chung);
      const con = them('tasks', { code: 'CV-R4', title: 'Con của việc chung', kind: 'branch_ops', task_type: 'long_term', assignee_user_id: HEAD.userId, due_date: TODAY, progress: 'in_progress', source_type: 'tay', created_by: P.admin.userId, created_at: NOW(), parent_task_id: x.chung });
      const truoc = chup(), cu = JSON.stringify([tt(x.chung), tt(con)]);
      dungHv(x.sid); assert(JSON.stringify([tt(x.chung), tt(con)]) === cu, 'còn HV kia thì việc chạy');
      dungHv(x.ban); assert(tt(x.chung).p === 'stopped' && tt(con).p === 'stopped', 'hết HV thì dừng');
      if (tay) conn.prepare(`UPDATE tasks SET stop_reason = 'Không cần nữa' WHERE id = ?`).run(x.chung);
      st.hoanTacTamDung(HEAD, x.sid); xoaNho();
      assert(one('SELECT COUNT(*) AS n FROM task_students WHERE task_id = ? AND student_id = ?', x.chung, x.sid).n === 1, 'HV có tên lại');
      if (tay) { assert(tt(x.chung).p === 'stopped', 'người dừng thì giữ'); return; }
      assert(JSON.stringify([tt(x.chung), tt(con)]) === cu, `Hoàn tác HV thứ nhất: ${cu} → ${JSON.stringify([tt(x.chung), tt(con)])}`);
      st.hoanTacTamDung(HEAD, x.ban); xoaNho(); nhuCu(truoc, 'Hoàn tác cả hai');
    })();
  });
  check('62a-R4b · Hai HV cùng một việc Nhận thông tin Chuyển lớp, cả hai Tạm dừng: Hoàn tác HV thứ nhất thì việc mở lại', thu(() => {
    const o = hvTin(2), den = lop('MB FT 102');
    lenh.raLenh(P.admin, { lopNguonId: o.cid, boiCanh: 'giua-khoa', tuanChung: tuanChonDuoc(TODAY)[0], dongs: o.ds.map((studentId) => ({ studentId, huong: 'chuyen_lop', toClassId: den, lyDo: 'Thử R4b' })) }); xoaNho();
    const nt = () => all(`SELECT v.id, v.trang_thai AS t FROM viec_nhan_tin v WHERE v.id IN (SELECT d.viec_id FROM viec_nhan_tin_dong d JOIN lenh_chuyen_lop l ON l.id = d.lenh_id WHERE l.student_id = ?) ORDER BY v.id`, o.ds[0]);
    const cu = JSON.stringify(nt()), truoc = chup(); assert(nt().some((v) => v.t === 'mo'), `tiền đề: ${cu}`);
    for (const id of o.ds) dungHv(id);
    assert(nt().every((v) => v.t === 'bo'), 'hết HV thì việc bỏ');
    st.hoanTacTamDung(HEAD, o.ds[0]); xoaNho(); assert(JSON.stringify(nt()) === cu, `Hoàn tác HV thứ nhất: ${JSON.stringify(nt())}`);
    st.hoanTacTamDung(HEAD, o.ds[1]); xoaNho(); nhuCu(truoc, 'Hoàn tác cả hai');
  }));
  check('62a-R5 · Hàng loạt Học lại (lộ trình cũ chạy tiếp, lộ trình mới ở lớp cũ, sang lớp khác): TVV, GĐCN mỗi người đúng một tin "2 HV", GV và Head không nhận tin trùng; Hoàn tác thì gỡ', () => {
    for (const kieu of ['chay_tiep', 'lo_trinh_moi', 'lop_khac'] as const) thu(() => {
      const o = hvTin(2), p = P.admin;
      hl.chay(p, { viec: 'ket-thuc', studentIds: o.ds, date: TODAY, huyLenh: true }); xoaNho();
      if (kieu === 'lo_trinh_moi') conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE status = 'abandoned' AND student_id IN (${o.ds.join()})`).run();
      const den = one(`SELECT id FROM classes WHERE status = 'active' AND is_fast_track = 0 AND programme_code IS NOT NULL AND branch_id = (SELECT branch_id FROM classes WHERE id = ?) ORDER BY id LIMIT 1`, o.cid).id as number;
      const m = mocTin(), r = hl.chay(p, { viec: 'hoc-lai', studentIds: o.ds, ...(kieu === 'lop_khac' ? { lopMoiId: den } : {}) }); xoaNho();
      assert(r.ok.length === 2, `${kieu}: ${JSON.stringify(r)}`);
      const ds = tinTu(m);
      for (const u of [o.tvv, o.gdcn]) { const t = ds.filter((x) => x.u === u); assert(t.length === 1 && t[0].title.startsWith('Quay lại học · 2 HV'), `${kieu} · người ${u}: ${JSON.stringify(t)}`); }
      assert(!ds.some((x) => x.u === p.userId), `${kieu}: người bấm nhận tin`);
      /* Người đã có việc hay tin "chuyển vào lớp" của từng HV thì không thêm tin gộp; người khác đúng một tin gộp. */
      const theo = new Map<number, string[]>(); for (const x of ds) theo.set(x.u, [...(theo.get(x.u) ?? []), x.title]);
      for (const [u, t] of theo) { const gop = t.filter((c) => c.startsWith('Quay lại học · 2 HV')).length; assert(gop === (t.some((c) => /^Việc mới · |chuyển vào lớp/.test(c)) ? 0 : 1) && (!gop || t.length === 1), `${kieu} · người ${u}: ${JSON.stringify(t)}`); }
      hl.chay(p, { viec: 'hoan-tac-hoc-lai', studentIds: o.ds }); xoaNho();
      assert(!tinTu(m).some((x) => x.u === o.tvv || x.u === o.gdcn), `${kieu} Hoàn tác: ${JSON.stringify(tinTu(m))}`);
    })();
  });
  check('62a-8 · Hộp Quay lại học: HV Fast Track nghỉ từ hai tuần, người xếp được MT mới có mốc nghỉ để nhắc MT thêm; mô tả việc cũng từ hai tuần', () => {
    for (const [ngay, mong] of [[-14, true], [-13, false]] as const) thu(() => {
      const o = hvTin(1), sid = o.ds[0], tu = addDays(TODAY, ngay);
      dungHv(sid, tu);
      const doc = (p: any) => thv.thongTinQuayLai(p, sid).nghiTu;
      assert(doc(HEAD) === tu, `Head: ${doc(HEAD)}`); xoaNho();
      const gv = loadPrincipal(o.gv.find((u) => !loadPrincipal(u)!.roleKeys.some((k: string) => k !== 'teacher'))!);
      assert(doc(gv) === null, `GV không xếp MT: ${doc(gv)}`); xoaNho();
      thv.quayLaiHoc(HEAD, sid, { cach: 'hoc_tiep', taoViec: true });
      const note = one(`SELECT note FROM tasks WHERE tuyen_loai = 'quay_lai' AND tuyen_khoa = ? ORDER BY id DESC LIMIT 1`, sid).note as string;
      assert(/xem có cần MT/.test(note) === mong, `nghỉ ${-ngay} ngày: ${note}`);
    })();
  });
}
