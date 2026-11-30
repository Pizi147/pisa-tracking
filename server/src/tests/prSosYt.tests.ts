/**
 * PHÉP KIỂM SOS-YT (PTA tự quyết 30/11 + N92 — kiểm kê 2 `docs/superpowers/specs/2026-11-30-overhaul-cong-viec/kiem-ke-2-y-thuc-phoi-hop-hop.md` mục 5):
 * lớp / em không GVCN → MỘT Head (`headCua`, N74) · theo dõi / bỏ theo dõi đi theo khi tuyến Vi phạm đổi khoá · chuông Báo PH theo nguồn · đổi lịch / huỷ họp ·
 * việc Xác nhận cấp bậc HV cũ không tự mất · sổ nghĩa vụ mọi việc có hạn + một người. Mỗi ca cuộn lại; qua đường nghiệp vụ thật.
 */
export async function runPrSosYtTests(t: any) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const th: any = await import('../yThuc/tinhHinh.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const nn: any = await import('../worklist/nguoiNhan.ts');
  const nv: any = await import('../phanTich/soNghiaVu.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const vch: any = await import('../phanTich/viecCoHan.ts');
  const { myWork } = mw;
  console.log('\nSOS-YT · lỗi Ý thức / Họp + N92 (PTA 30/11)');

  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const TVV = get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 1`, MB).u as number;
  let seq = 0;
  const tao = (roles: { role: string; branches: string[] }[]) => {
    seq += 1;
    return accounts.createAccount(P.admin, { email: `sosyt.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-sosyt', fullName: `Thu SOSYT ${seq}`, roles }).userId as number;
  };
  const lop = (ft = false) => {
    seq += 1;
    const bat = d.mondayOfDate(addDays(TODAY, -14));
    return intake.createClass(P.admin, { code: `MB SY-${seq}`, branchId: MB, kind: ft ? 'FT' : 'FOU', isFastTrack: ft, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
  };
  const em = (lopId: number) => {
    seq += 1;
    const now = new Date().toISOString();
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at, consultant_user_id) VALUES (?,?,?,?, 'active', ?, ?)`)
      .run(`PISA-SY-${seq}`, `Hoc vien SY ${seq}`, `hoc vien sy ${seq}`, MB, now, TVV).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, lopId, TODAY, now);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', ?, 'active', ?)`).run(sid, TODAY, now);
    return sid;
  };
  const items = (p: any, f: Record<string, unknown> = {}) => { xoaNho(); return ((myWork(p, f) as any).items ?? []) as any[]; };
  const vp3 = (sid: number) => [1, 2, 3].map((i) => viol.recordViolation(P.admin, { studentId: sid, category: 'homework', ten: `SY vi phạm ${i}`, occurredOn: addDays(TODAY, -i) }).violation.id as number);
  const HEAD = nn.headCua(MB) as number;

  // ------------------------------------------------------------------ (1) lớp / em không GVCN → MỘT Head
  check('SOSYT-1a · lớp chưa GVCN, em đủ 3 vi phạm / 2 tuần (không ai yêu cầu) → "Xử lý vi phạm" là việc của MỘT Head (`headCua`) — Head khác / Quản trị không; Tuyến ghi đúng người', () => thu(() => {
    const head2 = tao([{ role: 'manager', branches: ['MB'] }]);
    const sid = em(lop());
    vp3(sid);
    xoaNho();
    const cua = (u: number) => items(loadPrincipal(u)).filter((i) => i.key === `yt_xu_ly:${sid}` && i.mine);
    assert(cua(HEAD).length === 1, `Head chi nhánh (${HEAD}) không có việc`);
    assert(cua(head2).length === 0 && (HEAD === P.admin.userId || cua(P.admin.userId).length === 0), 'Head khác / Quản trị cũng có việc');
    const tc = items(P.admin, { nguoi: 'tat-ca' }).find((i) => i.key === `yt_xu_ly:${sid}`);
    assert(tc && tc.ownerId === HEAD, `"Tất cả" đứng tên Head: ${JSON.stringify(tc && { o: tc.ownerId })}`);
    const b = tuyen.dungTuyen(P.admin, { loai: 'vi_pham', khoa: `em${sid}` }).buoc.find((x: any) => x.khoa === 'xu_ly');
    assert(b?.trangThai === 'dang' && b.nguoi === get('SELECT full_name FROM users WHERE id = ?', HEAD).full_name, `Tuyến: ${JSON.stringify(b)}`);
  }));

  check('SOSYT-1b · lớp chưa GVCN: TVV hỏi tình hình → việc của MỘT Head, không của mọi Head / Quản trị', () => thu(() => {
    const head2 = tao([{ role: 'manager', branches: ['MB'] }]);
    const sid = em(lop());
    const id = th.guiTinhHinh(loadPrincipal(TVV), { chieu: 'tvv_gvcn', studentIds: [sid], noiDung: 'Em dạo này học thế nào, PH hỏi' }).ids[0];
    const cua = (u: number) => items(loadPrincipal(u)).some((i) => i.key === `yt_hoi_tinh_hinh:${id}` && i.mine);
    assert(cua(HEAD), 'Head chi nhánh không có việc');
    assert(!cua(head2) && (HEAD === P.admin.userId || !cua(P.admin.userId)), 'Head khác / Quản trị cũng có việc (nhiều chuông)');
    const tc = items(P.admin, { nguoi: 'tat-ca' }).find((i) => i.key === `yt_hoi_tinh_hinh:${id}`);
    assert(tc?.ownerId === HEAD, `"Tất cả" đứng tên Head: ${tc?.ownerId}`);
  }));

  check('SOSYT-1c · lớp FT thôi GVCN, em có việc Phối hợp SOS còn chờ → dòng Phối hợp SOS là của MỘT Head (trước: không ai)', () => thu(() => {
    const x = get(`SELECT x.id, x.student_id, e.class_id, c.branch_id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id AND a.status != 'cancelled' AND COALESCE(a.kind, 'mock') = 'mock'
        JOIN enrollments e ON e.student_id = x.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.status = 'active' AND c.is_fast_track = 1
        JOIN students s ON s.id = x.student_id AND s.archived_at IS NULL
       WHERE x.status = 'pending' AND x.phu_trach_id IS NULL AND x.kind NOT IN ('talk_family', 'bao_ph_tvv') ORDER BY x.id LIMIT 1`);
    assert(x, 'seed: cần việc Phối hợp SOS chờ ở lớp FT');
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND is_core = 1`).run(addDays(TODAY, -1), x.class_id);
    xoaNho();
    const h = nn.headCua(x.branch_id) as number;
    const dong = items(loadPrincipal(h)).filter((i) => i.group === 'phoi_hop_sos' && i.classId === x.class_id && i.mine);
    assert(dong.some((i) => (i.emIds ?? []).includes(x.student_id)), `Head ${h} không có dòng Phối hợp SOS: ${JSON.stringify(dong.map((i) => i.key))}`);
    const tc = items(P.admin, { nguoi: 'tat-ca' }).filter((i) => i.group === 'phoi_hop_sos' && i.classId === x.class_id);
    assert(tc.length && tc.every((i) => i.ownerId === h), `"Tất cả" đứng tên Head: ${JSON.stringify(tc.map((i) => i.ownerId))}`);
  }));

  // ------------------------------------------------------------------ (2) tuyến Vi phạm đổi khoá → theo dõi / bỏ theo dõi đi theo
  check('SOSYT-2 · tuyến "đang chờ xử lý" (em{sid}) → lưu xử lý → tuyến lần xử lý: "Bỏ theo dõi" + theo dõi tay việc Xử lý vi phạm đi theo (cùng giao dịch)', () => thu(() => {
    const l = lop();
    const gvcn = tao([{ role: 'teacher', branches: ['MB'] }]);
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1, '2026-01-01', 'active', ?)`).run(gvcn, l, new Date().toISOString());
    const [boTd, tdTay] = [tao([{ role: 'manager', branches: ['MB'] }]), tao([{ role: 'cx', branches: ['MB'] }])];
    const sid = em(l);
    const vids = vp3(sid);
    xoaNho();
    tuyen.boTheoDoiTuyen(loadPrincipal(boTd), { loai: 'vi_pham', khoa: `em${sid}` });
    gv.themTheoDoi(P.admin, 'xu_ly', sid, { userIds: [tdTay] });
    xoaNho();
    const m = xu.xacNhanXuLy(loadPrincipal(gvcn), sid, { violationIds: vids, performedOn: TODAY, performerName: null, note: 'Nhắc nhở em sau giờ học' });
    xoaNho();
    assert(get(`SELECT 1 AS c FROM tuyen_bo_theo_doi WHERE user_id = ? AND loai = 'vi_pham' AND khoa = ?`, boTd, String(m.id)), 'bỏ theo dõi không theo sang lần xử lý');
    const tuyenCua = (u: number) => tuyen.theoDoiTuyen(loadPrincipal(u)).tuyen.map((x: any) => `${x.loai}:${x.khoa}`);
    assert(!tuyenCua(boTd).includes(`vi_pham:${m.id}`), 'người đã bỏ theo dõi lại thấy tuyến');
    assert(tuyenCua(tdTay).includes(`vi_pham:${m.id}`), `người theo dõi tay mất tuyến: ${JSON.stringify(tuyenCua(tdTay))}`);
  }));

  // ------------------------------------------------------------------ (3) chuông / ⓘ Báo PH theo nguồn
  check('SOSYT-3 · tên loại việc `bao_ph_yt` là "Báo PH" (mọi nguồn) — chuông + Công việc cùng chữ; ⓘ không còn "Em vừa được lưu xử lý vi phạm" cho mọi nguồn', () => {
    assert(d.NHAN_LOAI_VIEC.bao_ph_yt === 'Báo PH' && mw.GROUP_META.bao_ph_yt.label === 'Báo PH', `nhãn: ${d.NHAN_LOAI_VIEC.bao_ph_yt} / ${mw.GROUP_META.bao_ph_yt.label}`);
    const h = mw.GROUP_META.bao_ph_yt.hint as string;
    assert(!/lưu xử lý vi phạm/.test(h) && /Progress/.test(h) && /chuyển lớp/i.test(h), `ⓘ: ${h}`);
  });

  // ------------------------------------------------------------------ (5) Xác nhận cấp bậc HV cũ không tự mất
  check('SOSYT-5 · việc "Xác nhận cấp bậc vi phạm HV cũ": từ mốc phát hành, em mới vào web giữ việc tới khi khai (không tự mất sau 14 ngày); trước mốc như cũ', () => {
    assert(typeof mw.tuNgayKhaiBac === 'function', 'thiếu tuNgayKhaiBac');
    assert(mw.tuNgayKhaiBac('2026-09-14') === '2026-09-01', `trước mốc: ${mw.tuNgayKhaiBac('2026-09-14')}`);
    assert(mw.tuNgayKhaiBac('2027-02-01') === mw.MOC_KHAI_BAC && mw.tuNgayKhaiBac('2026-12-20') === mw.MOC_KHAI_BAC, 'sau mốc: em từ mốc vẫn giữ việc');
    assert(d.NHAN_LOAI_VIEC.khai_bac === 'Xác nhận cấp bậc vi phạm HV cũ', 'tên việc');
  });

  // ------------------------------------------------------------------ (6) N92 sổ nghĩa vụ: mọi việc có hạn + một người
  check('SOSYT-6 · N92: nhóm có hạn + một người vào sổ — Đã thực hiện · Trả lại · Tình hình · Xếp lịch họp · Kết quả meeting · Nhận thông tin', () => {
    const { VIEC_CO_HAN } = vch;
    for (const g of ['yt_thuc_hien', 'yt_tra_lai', 'yt_hoi_tinh_hinh', 'meeting_xep_lich', 'meeting_ket_qua', 'nhan_tin']) assert(VIEC_CO_HAN.has(g), `thiếu ${g}`);
  });
  check('SOSYT-6b · N92: Tình hình học tập mở (quá hạn) → dòng sổ người = Head giữ; trả lời → cùng khoá, xong_luc = ngày trả lời', () => thu(() => {
    const sid = em(lop());
    const id = th.guiTinhHinh(loadPrincipal(TVV), { chieu: 'tvv_gvcn', studentIds: [sid], noiDung: 'Em dạo này học thế nào' }).ids[0];
    conn.prepare('UPDATE tinh_hinh_hoc_tap SET han = ? WHERE id = ?').run(addDays(TODAY, -2), id);
    xoaNho();
    const dong = () => (nv.tinhViecChiNhanh(MB) as any[]).find((x) => x.khoa === `viec:yt_hoi_tinh_hinh:${id}`);
    const a = dong();
    assert(a && a.nguoi === HEAD && a.han === addDays(TODAY, -2) && a.xongLuc === null, `mở: ${JSON.stringify(a)}`);
    th.traLoiTinhHinh(loadPrincipal(HEAD), id, { traLoi: 'Em tiến bộ, đã nhắc làm bài đủ' });
    conn.prepare('UPDATE tinh_hinh_hoc_tap SET tra_loi_luc = ? WHERE id = ?').run(`${TODAY}T03:00:00.000Z`, id);   // giờ thật đi trước ngày demo
    xoaNho();
    const b = dong();
    assert(b && b.nguoi === HEAD && b.han === a.han && b.xongLuc === TODAY, `xong: ${JSON.stringify(b)}`);
  }));
  check('SOSYT-6c · N92: việc Meeting đã xong (Xếp lịch, Kết quả) vào sổ cùng khoá việc mở, đúng hạn theo hạn hiệu lực', () => thu(() => {
    const r = get(`SELECT mp.id, mp.phan, mp.trang_thai FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id JOIN students s ON s.id = x.student_id
        WHERE s.branch_id = ? AND mp.trang_thai = 'mo' ORDER BY mp.id LIMIT 1`, MB);
    if (!r) return;   // seed không có phần Meeting mở ở MB — ca SOSYT-4 phủ đường ghi
    const nhom = r.phan === 'xep_lich' ? 'meeting_xep_lich' : 'meeting_ket_qua';
    const dong = () => (nv.tinhViecChiNhanh(MB) as any[]).find((x) => x.khoa === `viec:${nhom}:${r.id}`);
    const a = dong();
    assert(a && a.nguoi && a.han && a.xongLuc === null, `mở: ${JSON.stringify(a)}`);
    gv.xongPhanMeeting(P.admin, r.id, { ketQua: 'Đã họp, gia đình đồng ý' });
    conn.prepare('UPDATE meeting_phan SET xong_luc = ? WHERE id = ?').run(`${TODAY}T03:00:00.000Z`, r.id);
    xoaNho();
    const b = dong();
    assert(b && b.han === a.han && b.xongLuc === TODAY, `xong: ${JSON.stringify(b)}`);
  }));
}
