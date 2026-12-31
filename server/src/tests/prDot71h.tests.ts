/**
 * PHÉP KIỂM ĐỢT 71h (`docs/superpowers/specs/2026-12-30-dot-71-sua-loi-ra/ke-hoach.md`, nhóm 12 và 9): trang Lớp, hồ sơ HV.
 * Ca máy chủ cuộn lại sau khi chạy; web chạy thật bằng khung React giả của Đợt 40c-2.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { napWebThiThat, timPt } from './prDot40c2.tests.ts';

export async function runPrDot71hTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, classId, addDays } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  const { classOverview, classRoster }: any = await import('../classes/classes.ts');
  const { bangYThucLop }: any = await import('../yThuc/board.ts');
  const { gomTinLuot }: any = await import('../classes/tinLuotChuyen.ts');
  const baiTrenLop: any = await import('../students/baiTrenLop.ts');
  const cuoiKhoa: any = await import('../normal/cuoiKhoa.ts');
  const { hoanTacKyVong }: any = await import('../normal/kyVong.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐỢT 71h: trang Lớp, hồ sơ HV');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const HEAD = P.mbManager, FT = classId('MB FT 101') as number;

  // ---------------------------------------------------------------- nhóm 12
  check('71h-1 · đầu hồ sơ lớp: "HV có bậc" và "cần xử lý" bằng đúng hai tầng của tab Vi phạm, kể cả khi có HV chỉ mới có vi phạm chờ', thu(() => {
    const ds = all(`SELECT e.student_id AS id FROM enrollments e WHERE e.class_id = ? AND e.status = 'active'`, FT).map((x) => x.id);
    const sach = bangYThucLop(HEAD, FT).emLop.find((e: any) => ds.includes(e.studentId) && !e.bac).studentId; xoaNho();
    conn.prepare(`INSERT INTO violations (student_id, class_id, category, description, occurred_on, reported_on, reported_by, created_at, cycle_id)
      SELECT ?, ?, 'homework', 'Phép kiểm 71h', ?, ?, 1, ?, (SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active')`).run(sach, FT, TODAY, TODAY, `${TODAY}T03:00:00.000Z`, sach); xoaNho();
    for (const lop of all(`SELECT id FROM classes WHERE status != 'finished' AND branch_id = (SELECT branch_id FROM classes WHERE id = ?)`, FT).map((x) => x.id)) {
      const b = bangYThucLop(HEAD, lop); xoaNho(); const o = classOverview(HEAD, lop); xoaNho();
      const can = new Set(b.dongThoiGian.filter((x: any) => d.tangCuaDong(x) === 'can').map((x: any) => x.studentId));
      if (lop === FT) assert(can.has(sach), 'vi phạm mới ở Cần xử lý');
      bang([o.soHvCoBac, o.canhBaoYThuc], [b.emLop.filter((e: any) => e.bac > 0).length, can.size], `lớp ${lop}`);
    }
  }));

  check('71h-2 · lớp đã kết thúc: bảng HV đọc lộ trình học ở lớp này, không phải lộ trình mới; lớp đang chạy vẫn đọc lộ trình đang mở', thu(() => {
    const a = one(`SELECT a.student_id AS sid, a.cycle_id AS cu, c.target_score AS tg FROM assessment_attempts a JOIN learning_cycles c ON c.id = a.cycle_id AND c.status = 'active' AND c.target_score IS NOT NULL
      JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active' WHERE a.class_id = ? LIMIT 1`, FT);
    const cot = all('PRAGMA table_info(learning_cycles)').map((x) => x.name).filter((x) => !['id', 'seq', 'status', 'target_score'].includes(x)).join(', ');
    conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE id = ?`).run(a.cu);
    conn.prepare(`INSERT INTO learning_cycles (seq, status, target_score, ${cot}) SELECT seq + 1, 'active', target_score + 1, ${cot} FROM learning_cycles WHERE id = ?`).run(a.cu); xoaNho();
    const tg = () => { xoaNho(); return classRoster(HEAD, FT).find((r: any) => r.id === a.sid).cycle.target; };
    bang(tg(), a.tg + 1, 'đang chạy'); conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, FT); bang(tg(), a.tg, 'đã kết thúc');
  }));

  check('71h-3 · tin gộp có cả "Ngay hôm nay" và Nhận thông tin: bấm mở việc Nhận thông tin; tin chỉ có "Ngay hôm nay" giữ đường cũ', thu(() => {
    const hv = all(`SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' LIMIT 2`, FT).map((x) => x.id), dich = one('SELECT id FROM classes WHERE id != ? LIMIT 1', FT).id, luc = new Date().toISOString();
    const duong = (sid: number, coViec: boolean) => {
      const lenh = Number(conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, tao_luc) VALUES (?, ?, ?, 'chuyen_lop', 'giua_khoa', ?, 1, ?, 'cho', ?)`)
        .run(sid, FT, dich, TODAY, TODAY, luc).lastInsertRowid);
      const tin = (k: string, body: string) => conn.prepare(`INSERT INTO notifications (user_id, kind, title, body, dedup_key, created_at) VALUES (?, 'giao_viec', 'Việc mới', ?, ?, ?)`).run(P.admin.userId, body, k, luc);
      tin(`cl-ngay:${dich}:${lenh}`, 'A → B · Ngay hôm nay');
      let viec = 0;
      if (coViec) {
        viec = Number(conn.prepare(`INSERT INTO viec_nhan_tin (loai, class_id, han, tao_luc) VALUES ('chuyen_lop', ?, ?, ?)`).run(dich, TODAY, luc).lastInsertRowid);
        conn.prepare('INSERT INTO viec_nhan_tin_dong (viec_id, lenh_id) VALUES (?, ?)').run(viec, lenh);
        tin(`cl-nt:${viec}:${lenh}`, 'A → B');
      }
      gomTinLuot(HEAD.userId, `71h-${sid}`, sid, '2000-01-01', { nguon: FT, dich });
      return [one(`SELECT duong FROM notifications WHERE user_id = ? AND kind = 'cl_luot' ORDER BY id DESC LIMIT 1`, P.admin.userId).duong, viec];
    };
    const [d1, v1] = duong(hv[0], true); bang(d1, `/cong-viec?viec=nhan_tin:${v1}`, 'gộp');
    bang(duong(hv[1], false)[0], `/hoc-vien/lop/${dich}`, 'chỉ báo');
  }));

  check('71h-4 · Thiếu điểm ở đầu lớp: đếm riêng HV đã chuyển sang lớp khác', () => {
    const o = (ds: any[]) => d.tomTatThieuLop([{ tuan: '2026-01-05', dot: 'MT1', periodId: 1, hv: ds }], '2026-02-02');
    bang([o([{ id: 1, ten: 'a', lopNay: 'L2' }, { id: 2, ten: 'b' }]), o([{ id: 1, ten: 'a' }])].map((x) => [x.hv, x.chuyen]), [[2, 1], [1, 0]], 'số');
  });

  // ---------------------------------------------------------------- nhóm 9
  const { studentProfile }: any = await import('../students/profile.ts');
  const { cacLoTrinh, tongKetLoTrinh }: any = await import('../loTrinh/tongKet.ts');
  const { suKienHocVien }: any = await import('../students/suKien.ts');
  const { ensurePeriod, mondayOf }: any = await import('../platform/week.ts');
  const { examPlanOf }: any = await import('../fasttrack/cycles.ts');
  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e: any) { return e; } };
  const tuanSo = (w: string) => d.tuanLich(w, TODAY);

  check('71h-10 · đổi Tuần bắt đầu LT: hồ sơ, hàng lộ trình, Tổng kết ghi cùng một tuần; tuần sau ngày đóng thì giữ ngày mở', thu(() => {
    const c = one(`SELECT id, student_id AS sid FROM learning_cycles WHERE status = 'active' AND route IS NOT NULL AND student_id IN (SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active') LIMIT 1`, FT);
    const w = mondayOf(addDays(TODAY, -140)); conn.prepare('UPDATE learning_cycles SET start_period_id = ? WHERE id = ?').run(ensurePeriod(w).id, c.id); xoaNho();
    const hs = studentProfile(HEAD, c.sid); xoaNho();
    bang([hs.cycle.tuanDau, cacLoTrinh(HEAD, c.sid).find((x: any) => x.id === c.id).thoiGian], [w, `${tuanSo(w)} – nay`], 'đang học'); xoaNho();
    const b = one(`SELECT b.cycle_id AS id, b.bat_dau_ngay AS mo, b.dong_ngay AS dong FROM ban_chup_lo_trinh b JOIN learning_cycles c ON c.id = b.cycle_id WHERE c.status != 'active' AND b.dong_ngay IS NOT NULL ORDER BY c.route IS NULL LIMIT 1`);
    conn.prepare('UPDATE learning_cycles SET route = COALESCE(route, (SELECT route FROM learning_cycles WHERE id = ?)) WHERE id = ?').run(c.id, b.id);   // chỉ lộ trình Fast Track ghi theo Tuần bắt đầu LT (lớp thường: 71h-17)
    const dat = (x: string) => { conn.prepare('UPDATE learning_cycles SET start_period_id = ? WHERE id = ?').run(ensurePeriod(x).id, b.id); xoaNho(); const r = tongKetLoTrinh(P.admin, b.id).thoiGian; xoaNho(); return r.split(' – ')[0]; };
    const som = mondayOf(addDays(b.mo.slice(0, 10), -21));
    bang([dat(som), dat(mondayOf(addDays(b.dong.slice(0, 10), 14)))], [tuanSo(som), tuanSo(b.mo)], 'đã đóng');
  }));

  check('71h-16 · hồ sơ nói rõ lượt nào có tuyến Phối hợp SOS để chip SOS không mở vào "Không thấy"', thu(() => {
    const a = one(`SELECT a.id, a.student_id AS sid, a.cycle_id AS cy FROM assessment_attempts a JOIN sos_coordination_actions x ON x.attempt_id = a.id AND x.status != 'removed' WHERE a.class_id = ? LIMIT 1`, FT);
    const co = () => { xoaNho(); return studentProfile(HEAD, a.sid, a.cy).attempts.find((x: any) => x.id === a.id).coTuyen; }, truoc = co();
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_thu' WHERE attempt_id = ?`).run(a.id);
    bang([truoc, co()], [true, false], 'có tuyến');
  }));

  check('71h-11 · Hành trình: SOS không ghi ngày sớm hơn tuần thi của lượt', thu(() => {
    const ds = all(`SELECT a.id, a.student_id AS sid, a.cycle_id AS cy, rp.week_start AS thi FROM assessment_attempts a JOIN report_periods rp ON rp.id = a.planned_period_id JOIN learning_cycles c ON c.id = a.cycle_id AND c.status = 'active'
      JOIN sos_cases s ON s.attempt_id = a.id AND s.tam = 0 AND s.cycle_id = a.cycle_id WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' ORDER BY a.id`, FT);
    const l = ds.find((x) => { xoaNho(); return suKienHocVien(HEAD, x.sid, x.cy).moc.some((y: any) => y.khoa === `sos:${x.id}`); })!;
    assert(l, 'có lượt SOS để thử');
    conn.prepare('UPDATE sos_cases SET created_at = ? WHERE attempt_id = ?').run(`${addDays(l.thi, -40)}T03:00:00.000Z`, l.id); xoaNho();
    bang(suKienHocVien(HEAD, l.sid, l.cy).moc.find((x: any) => x.khoa === `sos:${l.id}`)?.ngay, l.thi, 'ngày');
  }));

  check('71h-12 · Ghi tiến độ cho lớp cũ: chỉ tới tuần HV rời lớp; xoá nhầm dòng ở tuần sau đó vẫn hoàn tác được', thu(() => {
    const b: any = baiTrenLop, e = one(`SELECT e.id, e.student_id AS sid FROM enrollments e WHERE e.class_id = ? AND e.status = 'active' AND (SELECT COUNT(*) FROM enrollments x WHERE x.student_id = e.student_id AND x.class_id = e.class_id) = 1 LIMIT 1`, FT);
    const nay = mondayOf(TODAY), roi = addDays(nay, -14), than = (tuan: string) => ({ classId: FT, skill: 'reading', tuan, nhanXet: 'Phép kiểm 71h' });
    const cu = b.themBaiTrenLop(P.admin, e.sid, than(nay)).id; xoaNho();
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE id = ?`).run(`${addDays(roi, 2)}T03:00:00.000Z`, e.id); xoaNho();
    bang(b.dsBaiTrenLop(P.admin, e.sid).lop.find((x: any) => x.classId === FT)?.denTuan, roi, 'tuần cuối'); xoaNho();
    bang([loiCua(() => b.themBaiTrenLop(P.admin, e.sid, than(nay)))?.status, loiCua(() => b.themBaiTrenLop(P.admin, e.sid, than(roi)))], [400, null], 'thêm'); xoaNho();
    bang(loiCua(() => b.suaBaiTrenLop(P.admin, cu, { ...than(nay), nhanXet: 'Sửa chữ' })), null, 'dòng cũ vẫn sửa được chữ'); xoaNho();
    b.xoaBaiTrenLop(P.admin, cu); xoaNho();
    bang(loiCua(() => b.themBaiTrenLop(P.admin, e.sid, than(nay))), null, 'hoàn tác');
  }));

  check('71h-13 · Kết quả đầu ra: hai Head cùng mở, người lưu sau được hỏi trước khi đè; bản lúc mở còn đúng, hoặc trang cũ không gửi, thì lưu thẳng', thu(() => {
    const lop = one(`SELECT c.id FROM classes c WHERE c.programme_code = 'BE' AND c.branch_id = (SELECT branch_id FROM classes WHERE id = ?) LIMIT 1`, FT).id;
    const ds = all(`SELECT DISTINCT student_id AS sid FROM lenh_chuyen_lop WHERE huong = 'fast_track' AND trang_thai IN ('cho', 'da_chuyen') UNION SELECT student_id FROM lo_trinh_tiep_theo WHERE huong = 'fast_track' AND da_ap_dung_luc IS NOT NULL`).map((x) => x.sid);
    const lenFt = (sid: number) => conn.prepare(`INSERT INTO lo_trinh_tiep_theo (student_id, class_id, huong, da_ap_dung_luc, updated_by, created_at, updated_at) VALUES (?, ?, 'fast_track', ?, 1, ?, ?) ON CONFLICT DO NOTHING`).run(sid, lop, `${TODAY}T03:00:00.000Z`, TODAY, TODAY);
    const lui = conn.prepare('SAVEPOINT x'), ve = conn.prepare('ROLLBACK TO x'); let sid = 0;
    for (const s of [...ds, ...all(`SELECT student_id AS sid FROM enrollments WHERE class_id = ? AND status = 'active'`, FT).map((x) => x.sid)]) {
      lui.run(); if (!ds.includes(s)) lenFt(s); xoaNho();
      const l = loiCua(() => cuoiKhoa.ghiKetLuanFt(P.admin, s, { dat: true })); ve.run(); xoaNho();
      if (!l) { sid = s; if (!ds.includes(s)) lenFt(s); break; }
    }
    assert(sid, 'có HV lên Fast Track để thử');
    const ghi = (p: any, b: object) => { xoaNho(); return loiCua(() => cuoiKhoa.ghiKetLuanFt(p, sid, b)); }, DAT = { dat: true, nguyenNhan: null, mon: [], ghiChu: null };
    assert(ghi(P.admin, { dat: null }) === null, 'về chưa chốt'); bang(ghi(P.admin, { dat: true, cu: null }), null, 'lần đầu');
    const k = { dat: false, nguyenNhan: 'hoc_sinh', mon: ['reading'], ghiChu: 'Nghỉ nhiều' }, e = ghi(HEAD, { ...k, cu: null });
    /* HV có MT0 đạt mốc thì không ghi Không đạt được (400): thử chiều ngược lại. */
    if (e?.status === 400) { console.log('    (71h-13: nhánh MT0 đạt mốc)'); bang(ghi(HEAD, { dat: true, cu: { dat: false, nguyenNhan: 'trung_tam', mon: ['reading'], ghiChu: null } }), null, 'cùng kết luận thì không hỏi'); return; }
    bang([e?.status, e?.details?.canXacNhan], [409, true], 'người sau');
    bang([one('SELECT ky_vong_dat AS v FROM lo_trinh_tiep_theo WHERE student_id = ? AND ky_vong_dat IS NOT NULL', sid).v, ghi(HEAD, { ...k, cu: DAT }), ghi(HEAD, { dat: true })], [1, null, null], 'không đè; đúng bản thì lưu; không gửi thì lưu');
  }));

  check('71h-17 · lộ trình lớp thường: vào giữa chừng thì khoảng tuần vẫn từ ngày mở, không từ Tuần bắt đầu của khoá', thu(() => {
    const c = one(`SELECT id, student_id AS sid, started_at AS mo FROM learning_cycles WHERE status = 'active' AND route IS NULL AND started_at IS NOT NULL LIMIT 1`);
    conn.prepare('UPDATE learning_cycles SET start_period_id = ? WHERE id = ?').run(ensurePeriod(mondayOf(addDays(c.mo.slice(0, 10), -35))).id, c.id); xoaNho();
    const tuan = cacLoTrinh(P.admin, c.sid).find((x: any) => x.id === c.id).thoiGian; xoaNho();
    bang([studentProfile(P.admin, c.sid, c.id).cycle.tuanDau, tuan], [c.mo, `${tuanSo(c.mo)} – nay`], 'lớp thường');
  }));

  check('71h-18 · hỏi trước khi đè Kết quả đầu ra: đúng người, giờ chốt và tên kỹ năng; chính mình chốt thì không hỏi; MT0 đã đạt mốc thì không hỏi', thu(() => {
    const lop = one(`SELECT c.id, c.programme_code AS ct FROM classes c WHERE c.programme_code = 'BE' AND c.branch_id = (SELECT branch_id FROM classes WHERE id = ?) LIMIT 1`, FT);
    const sid = one(`SELECT e.student_id AS sid FROM enrollments e WHERE e.class_id = ? AND e.status = 'active' AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id) AND NOT EXISTS (SELECT 1 FROM lo_trinh_tiep_theo l WHERE l.student_id = e.student_id) LIMIT 1`, FT).sid;
    conn.prepare(`INSERT INTO lo_trinh_tiep_theo (student_id, class_id, huong, da_ap_dung_luc, updated_by, created_at, updated_at) VALUES (?, ?, 'fast_track', ?, 1, ?, ?)`).run(sid, lop.id, `${TODAY}T03:00:00.000Z`, TODAY, TODAY);
    const cy = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id;
    const diem = (b: number) => { conn.prepare(`DELETE FROM assessment_scores WHERE attempt_id = ?`).run(mt0); for (const k of ['listening', 'reading', 'writing', 'speaking']) conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_by, entered_at) VALUES (?, ?, ?, 1, ?)`).run(mt0, k, b, TODAY); };
    conn.prepare(`DELETE FROM assessment_attempts WHERE student_id = ? AND kind = 'mt0'`).run(sid);
    const mt0 = Number(conn.prepare(`INSERT INTO assessment_attempts (student_id, cycle_id, class_id, kind, attempt_no, status, created_at, updated_at) VALUES (?, ?, ?, 'mt0', 0, 'completed', ?, ?)`).run(sid, cy, lop.id, TODAY, TODAY).lastInsertRowid);
    diem(2);
    const ghi = (p: any, b: object) => { xoaNho(); return loiCua(() => cuoiKhoa.ghiKetLuanFt(p, sid, b)); }, ten = (id: number) => one('SELECT full_name AS t FROM users WHERE id = ?', id).t;
    const K = { dat: false, nguyenNhan: 'trung_tam', mon: ['reading'] };
    bang(ghi(HEAD, { ...K, cu: null }), null, 'lần đầu');
    conn.prepare('UPDATE lo_trinh_tiep_theo SET updated_by = 1, updated_at = ? WHERE student_id = ?').run(`${TODAY}T23:59:00.000Z`, sid);   // người khác sửa cột khác của dòng
    const e = ghi(P.admin, { dat: true, cu: null }), h = one(`SELECT created_at AS l FROM audit_logs WHERE action = 'cuoi_khoa.ket_luan_ft' AND entity_id = ? ORDER BY id DESC LIMIT 1`, sid).l;
    assert(e?.status === 409 && e.message.includes(ten(HEAD.userId)) && e.message.includes(d.gioVnHm(h)) && e.message.includes(d.tenMonNgan(lop.ct, 'reading')), `câu hỏi: ${e?.message}`);
    bang(ghi(HEAD, { ...K, mon: ['reading', 'listening'], cu: null }), null, 'chính mình chốt');
    /* Hoàn tác lần chốt cả lớp: câu hỏi ghi giờ hoàn tác. */
    const g = { id: Number(conn.prepare(`INSERT INTO ghi_dao (loai, bang, doi_tuong_id, du_lieu, nguoi, luc) VALUES ('ky_vong.luu', 'classes', ?, ?, ?, ?)`).run(lop.id, JSON.stringify([{ k: 'sua', bang: 'lo_trinh_tiep_theo', truoc: [{ ...one('SELECT rowid AS __r, * FROM lo_trinh_tiep_theo WHERE student_id = ?', sid) }], sau: [{ ...one('SELECT rowid AS __r, * FROM lo_trinh_tiep_theo WHERE student_id = ?', sid) }] }]), HEAD.userId, new Date().toISOString()).lastInsertRowid) };
    conn.prepare(`UPDATE audit_logs SET created_at = '2026-01-01T01:11:00.000Z' WHERE action = 'cuoi_khoa.ket_luan_ft' AND entity_id = ?`).run(sid);
    hoanTacKyVong(HEAD, g.id); const ht = one(`SELECT created_at AS l FROM audit_logs WHERE action = 'cuoi_khoa.ky_vong_hoan_tac' ORDER BY id DESC LIMIT 1`).l, e2 = ghi(P.admin, { dat: true, cu: null });
    assert(e2?.status === 409 && e2.message.includes(`lúc ${d.gioVnHm(ht)}`), `giờ hoàn tác: ${e2?.message}`);
    diem(8); bang(ghi(P.admin, { dat: true, cu: { dat: true, nguyenNhan: null, mon: [], ghiChu: null, tuDong: true } }), null, 'MT0 đạt mốc: người dùng đang thấy Đạt');
  }));

  const chu = (x: any): string => (x == null || typeof x === 'boolean' ? '' : Array.isArray(x) ? x.map(chu).join('') : typeof x === 'object' ? chu(x.props?.children) : String(x));
  let web: Awaited<ReturnType<typeof napWebThiThat>> | null = null;
  let KQDR: any = null;
  const TK = { lop: { id: 1, code: 'L', loai: 'ft' }, dai: { hocVien: 3, datTarget: 1, chuaDat: 1, choKetQua: 0 }, dong: [
    { studentId: 1, ten: 'A', loTrinhId: 1, roiSom: false, ketLuan: 'reached', thiThat: { ovr: 7 } }, { studentId: 2, ten: 'B', loTrinhId: 2, roiSom: false, ketLuan: 'not_reached', thiThat: { ovr: 5 } },
    { studentId: 3, ten: 'C', loTrinhId: 3, roiSom: false, ketLuan: null, thiThat: { ovr: 6 } }, { studentId: 4, ten: 'D', loTrinhId: null, roiSom: true, ketLuan: null, thiThat: null }] };
  try {
    web = await napWebThiThat(async (_m, u) => ({ ma: 200, than: u.includes('ket-qua-dau-ra') ? KQDR : TK }), TODAY, ['classes/DauTrangLop.tsx:duongLopKe', 'classes/TabTongKetLop.tsx:TabTongKetLop', 'students/SuaCaLopPanel.tsx:chuBandO', 'yThuc/TangViPham.tsx:DongCan', 'yThuc/BangSosLop.tsx:useDotSos', 'students/hoSo/CanChuY.tsx:CanChuY', 'students/hoSo/DuongToiTarget.tsx:mocDuong', 'students/KetLuanKhoa.tsx:PanelKhongDat', 'classes/BangKqdrLopFt.tsx:HopChot', 'classes/BangKqdrLopFt.tsx:BangKqdrLopFt']
      .map((x) => { const [tep, ten] = x.split(':'); return `export { ${ten} } from './web/src/modules/${tep}';`; }).join('\n'));

    await checkAsync('71h-5 · nút ‹ ›: sang lớp kế giữ tab, cách xem, tuần; bỏ bộ lọc và panel của lớp cũ', async () => {
      const kq = await web!.mo((m) => ['?tab=hoc-vien&che-do=tien-do&tuan=2026-09-07&loc=thieu-3&viec=5', '?che-do=mock-test', ''].map((q) => m.duongLopKe(9, new URLSearchParams(q))))();
      bang(kq, ['/hoc-vien/lop/9?tab=hoc-vien&che-do=tien-do&tuan=2026-09-07', '/hoc-vien/lop/9?che-do=mock-test', '/hoc-vien/lop/9'], 'đường');
    });

    await checkAsync('71h-6 · Tổng kết lớp: các ô cộng đủ số HV của lớp, ô Khác và Rời sớm ghi tên khi rê chuột', async () => {
      const v = await web!.mo((m) => m.TabTongKetLop({ classId: 1 }))(), o = timPt(v, (y) => typeof y.props.nhan === 'string' && 'v' in y.props).map((y) => [y.props.nhan, y.props.v, y.props.ten ?? null]);
      bang(o, [['Học viên', 4, null], ['Đạt Target', 1, null], ['Chưa đạt', 1, null], ['Chờ kết quả', 0, null], ['Khác', 1, 'C'], ['Rời sớm', 1, 'D']], 'ô');
    });

    await checkAsync('71h-7 · Sửa thông tin cả lớp: điểm tròn hiện một số lẻ', async () => {
      bang(await web!.mo((m) => ['7', '6.5', '6 KCK', '', '140'].map(m.chuBandO))(), ['7.0', '6.5', '6.0 KCK', '', '140'], 'band; thang KET, PET giữ số nguyên');
    });

    await checkAsync('71h-8 · Cần xử lý: vi phạm mới của HV đang chờ Head chưa có hạn thì ghi "chờ Head"', async () => {
      const dong = async (o: object) => chu(await web!.mo((m) => m.DongCan({ ten: 'A', vp: [], phai: null, han: null, homNay: TODAY, nut: null, xem: true, toi: 1, onMo: null, dangMo: null, onMoVp() {}, ...o }))());
      bang([/chờ Head/.test(await dong({ choHead: true })), /chờ Head/.test(await dong({ choHead: false }))], [true, false], 'chữ');
    });

    await checkAsync('71h-9 · tab Tình hình học tập: SOS của HV chưa đủ điểm ghi "tạm" như bảng Mock Test', async () => {
      const chip = async (thieu: boolean) => timPt(await web!.mo((m) => m.useDotSos({}, TODAY, () => {}).oDot({ id: 1, fullName: 'A', timeline: [], standing: null }, { attemptId: 1, muc: 2, kn: [], overall: null, kyVong: null, thieu }, null, 'muc'))(), (y) => y.props.muc === 2)[0].props.tam;
      bang([await chip(true), await chip(false)], [true, false], 'tạm');
    });

    await checkAsync('71h-14 · Đường tới Target: tuần có ngày thi đã chốt vẫn là lịch sắp tới tới đúng ngày thi; chỉ có tuần thì như cũ', async () => {
      const thu5 = addDays(d.mondayOfDate(TODAY), 3), thi = async (ke: object, nay: string) => (await web!.mo((m) => m.mocDuong({ ratio: false, target: 6, baseline: null, thiThat: null, examPlan: ke }, [], nay))()).some((x: any) => x.khoa === 'thi');
      const ke = examPlanOf({ exam_date: thu5 }), tuan = { ...ke, ngay: undefined };
      bang([await thi(ke, addDays(thu5, -1)), await thi(ke, thu5), await thi(tuan, addDays(thu5, -1))], [false, true, true], 'đã thi');
    });

    await checkAsync('71h-19 · Kết quả đầu ra: Esc ở câu hỏi thì khung và chữ còn nguyên; "Giữ bản đó" thì đóng và tải lại; danh sách tải lại lúc đang mở vẫn gửi bản lúc mở', async () => {
      const S = web!.S as any, cu = S.api, CU = { dat: false, nguyenNhan: 'hoc_sinh', mon: [], ghiChu: 'Bản lúc mở', tutor: 3 }, MOI = { ...CU, ghiChu: 'Bản người khác' };
      let xong = 0, giu = false, gui: any[] = [], ban: any = CU;
      const luu = async (ve: () => Promise<any>) => { const v = await ve(); const b = v.props.chan?.chinh ?? timPt(v, (y) => chu(y) === 'Lưu' && !!y.props.onClick)[0]; b.props.onClick(); await new Promise((r) => setTimeout(r, 5)); await ve(); };
      const goChu = async (ve: () => Promise<any>) => timPt(await ve(), (y) => y.type === 'textarea')[0].props.onChange({ target: { value: 'Chữ của tôi' } });
      try {
        S.api = async (_m: string, _u: string, b: any) => { gui.push(b); throw Object.assign(new Error('Đã huỷ'), { status: 409, huy: true, details: { giu } }); };
        for (const [ten, ve] of [['hồ sơ', web!.mo((m) => m.PanelKhongDat({ studentId: 1, studentName: 'A', lop: 'L', ct: 'BE', monTruot: [], ban, onDong() {}, onXong() { xong++; } }))],
          ['bảng lớp', null]] as const) {
          const v = ve ?? web!.mo((m) => m.HopChot({ em: { id: 1, ten: 'A', mt0: null, kqdr: ban }, ct: 'BE', neo: null, onDong() {}, onXong() { xong++; } }));
          xong = 0; giu = false; gui = []; ban = CU;
          await goChu(v); ban = MOI; await luu(v); bang([xong, gui[0]?.cu, timPt(await v(), (y) => y.type === 'textarea')[0]?.props.value], [0, CU, 'Chữ của tôi'], `${ten}: Esc`);
          giu = true; await luu(v); bang(xong, 1, `${ten}: Giữ bản đó`);
        }
      } finally { S.api = cu; }
      const wa: any = await import('../../../web/src/lib/api.ts'), F = globalThis.fetch;
      try {
        globalThis.fetch = (async () => new Response(JSON.stringify({ error: 'Hỏi', details: { canXacNhan: true, ma: 'Hỏi', khong: 'Giữ bản đó' } }), { status: 409 })) as any;
        const thuHoi = async (tl: unknown) => { const go = wa.datHoiXacNhan(async () => tl); try { await wa.api.put('/x', {}); return null; } catch (e: any) { return [e.huy, !!e.details.giu]; } finally { go(); } };
        bang([await thuHoi(false), await thuHoi('giu')], [[true, false], [true, true]], 'Esc và nút "Giữ bản đó" khác nhau');
      } finally { globalThis.fetch = F; }
    });

    await checkAsync('71h-20 · hộp Chốt: đang gõ cho HV A mà bấm Chốt ở HV B thì hỏi trước; chọn bỏ thì hộp của B dựng mới, không mang chữ của A', async () => {
      const em = (id: number, ten: string) => ({ id, ten, lopCu: { id: 1, code: 'BE 1' }, final: null, finalDat: null, mt0: null, kqdr: null, case: [], banGiao: null, chotDuoc: true, moTay: true });
      KQDR = ({ bang: [{ ct: 'BE', lop: [{ id: 1, code: 'BE 1' }], dot: [{ vao: TODAY, hienToi: null, em: [em(1, 'A'), em(2, 'B')] }] }] });
      {
        const ve = web!.mo((m) => m.BangKqdrLopFt({ classId: 1 })), hop = async () => timPt(await ve(), (y) => !!y.props.em && 'ct' in y.props && !!y.props.onXong)[0];
        const hoi = async () => timPt(await ve(), (y) => typeof y.props.onBo === 'function' && !!y.props.nut)[0];
        const bam = async (i: number) => { const b = timPt(await ve(), (y) => typeof y.props.hangRieng === 'function')[0]; timPt(b.props.hangRieng(b.props.hang[i]), (y) => chu(y) === 'Chốt…' && !!y.props.onClick)[0].props.onClick({ currentTarget: {} }); };
        await bam(1); const a = await hop(); bang(a.props.em.id, 1, 'mở A');
        await bam(2); const b0 = await hop(); bang([b0.props.em.id, b0.key !== a.key, !!(await hoi())], [2, true, false], 'chưa gõ thì sang luôn, hộp dựng mới');
        b0.props.onDaSua?.(true); await bam(1); bang([(await hop()).props.em.id, !!(await hoi())], [2, true], 'đang gõ thì hỏi, hộp còn nguyên');
        (await hoi()).props.onO(); bang([(await hop()).props.em.id, !!(await hoi())], [2, false], 'Ở lại');
        await bam(1); (await hoi()).props.onBo(); bang([(await hop()).props.em.id, !!(await hoi())], [1, false], 'bỏ chữ'); b0.props.onXong(); bang((await hop())?.props.em.id, 1, 'lần lưu của B về muộn không đóng hộp của A');
      }
    });

    await checkAsync('71h-15 · khối Công việc: Chọn bước tiếp của người khác chỉ một dòng, bấm được; Bàn giao chưa xong tính một việc', async () => {
      const viec = { key: 'bt:1', loai: 'buoc-tiep', tang: 'tvv', cuaBan: false, chinh: 'Chọn bước tiếp', nguoi: { id: 2, ten: 'TVV' }, han: null, gio: null, mo: null };
      let bam = 0;
      const ve = (o: object) => web!.mo((m) => m.CanChuY({ viec: null, em: { id: 1, ten: 'A', lopId: 1, lop: 'L' }, gvcn: false, dai: null, buocTiep: null, homNay: TODAY, onLam() {}, onBanGiao() {}, onBuocTiep() { bam++; }, ...o }))();
      const so = (v: any) => timPt(v, (y) => 'so' in y.props).map((y) => y.props.so)[0] ?? 0, qua = (v: any) => timPt(v, (y) => 'b' in y.props)[0]?.props.b.so, dong = (v: any) => timPt(v, (y) => y.props['data-hd'] === 'hs-viec').length;
      const v = await ve({ viec: { cuaBan: [], nguoiKhac: [viec] }, buocTiep: { chon: null, coTheChon: true } });
      timPt(v, (y) => y.props.className === 'hs-v' && !!y.props.onClick)[0]?.props.onClick();
      const bg = (daXacNhan: boolean) => ve({ dai: { banGiao: { soMon: 4, daGhi: 1, mon: [], hanGvcn: null, daXacNhan }, nut: [], lopNguon: { id: 1, code: 'A' }, lopDich: null, loai: 'da' } });
      bang([so(v), dong(v), bam, so(await bg(false)), so(await bg(true))], [1, 1, 1, 1, 0], 'số, dòng, bấm, bàn giao dở, bàn giao xong');
      /* N590: viên đỏ chỉ đếm việc quá hạn, không việc nào quá hạn thì không vẽ. */
      bang([qua(v), qua(await ve({ viec: { cuaBan: [], nguoiKhac: [{ ...viec, han: addDays(TODAY, -1) }, { ...viec, key: 'bt:2', han: addDays(TODAY, 1) }] } }))], [0, 1], 'số quá hạn');
    });
  } finally { web?.don(); }
}
