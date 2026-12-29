/**
 * PHÉP KIỂM ĐỢT 54 (`docs/superpowers/specs/2026-12-26-dot-54/ke-hoach.md`, N517): bốn luật chủ SP chốt 26/12 đêm. Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrDot54Tests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 54 · bốn luật chốt 26/12');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const them = (sql: string, ...a: unknown[]) => Number(chay(sql, ...a).lastInsertRowid);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  /** Giờ VN `HH:MM` của ngày `d` → mốc UTC như cột lưu. */
  const utc = (d: string, gio: string) => new Date(`${d}T${gio}:00+07:00`).toISOString();
  const HQ = addDays(TODAY, -1);

  // ---------------------------------------------------------------- Việc 4 · xong sau giờ hạn là trễ
  const nv: any = await import('../phanTich/soNghiaVu.ts');
  const dem: any = await import('../phanTich/demNghiaVu.ts');
  const dx: any = await import('../phanTich/viecDaXong.ts');
  const vh: any = await import('../phanTich/vanHanh.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const MOI_NGUOI = all('SELECT id FROM users').map((r) => r.id as number);
  const em = one(`SELECT s.id AS hv, s.branch_id AS cn, e.class_id AS lop, ta.user_id AS gvcn, s.consultant_user_id AS tvv FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
    JOIN classes c ON c.id = e.class_id AND c.branch_id = s.branch_id JOIN teacher_assignments ta ON ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' AND ta.effective_to IS NULL
    WHERE s.status = 'active' AND s.consultant_user_id IS NOT NULL ORDER BY s.id LIMIT 1`);
  const SOM = utc(addDays(HQ, -2), '08:00');
  type Loai = { loai: string; id: number; cn: number; khoa: string; /** Khoá sổ nghĩa vụ; vắng = việc không vào sổ. */ so?: string; dat: (luc: string, ngay: string) => void };
  const lenh = (boiCanh: string, hv = em.hv, trangThai = 'da_thi_hanh') => them(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, tao_luc, han_gvcn, han_gvbm)
    VALUES (?, ?, 'dung', ?, ?, ?, ?, ?, ?, ?, ?)`, hv, em.lop, boiCanh, HQ, em.gvcn, HQ, trangThai, SOM, HQ, HQ);
  /** Khung của đợt: dòng bảng phụ mang hạn đặt tay. */
  const khung = (bangKhung: string, id: number) => { chay(`DELETE FROM ${bangKhung} WHERE id = ?`, id); chay(`INSERT INTO ${bangKhung} (id, trang_thai, han_chon, tao_luc) VALUES (?, 'mo', ?, ?)`, id, HQ, SOM); };
  const loTrinh = () => {
    const c = one(`SELECT c.id, c.student_id AS hv, s.branch_id AS cn FROM learning_cycles c JOIN students s ON s.id = c.student_id
      WHERE s.consultant_user_id IS NOT NULL AND s.branch_id IS NOT NULL AND c.route IS NOT NULL AND s.status = 'active' ORDER BY c.id LIMIT 1`);
    chay(`DELETE FROM journey_events WHERE cycle_id = ? AND event_type IN ('cycle_outcome', 'buoc_tiep')`, c.id);
    chay('DELETE FROM thi_that_lich_su WHERE cycle_id = ?', c.id);
    chay(`UPDATE learning_cycles SET thi_that_ngay = ?, exam_date = ?, thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6, buoc_tiep = 'tam_dung', buoc_tiep_luc = ? WHERE id = ?`, addDays(HQ, -3), addDays(HQ, -3), HQ, c.id);
    khung('viec_buoc_tiep', c.id); khung('viec_thi_that', c.id);
    return c;
  };
  const suKien = (c: any, loai: string, luc: string, ngay: string) => { chay('DELETE FROM journey_events WHERE cycle_id = ? AND event_type = ?', c.id, loai);
    chay(`INSERT INTO journey_events (student_id, cycle_id, event_type, event_date, title, created_at) VALUES (?, ?, ?, ?, 'x', ?)`, c.hv, c.id, loai, ngay, luc); };
  /** Lần thi trước của lộ trình Học tiếp: cột lộ trình về "chưa thi", bản chụp ở `thi_that_lich_su`. */
  const hocTiep = () => {
    const c = loTrinh();
    const cot = JSON.stringify(one('SELECT thi_that_ngay, exam_date, thi_that_l, thi_that_r, thi_that_w, thi_that_s FROM learning_cycles WHERE id = ?', c.id));
    const h = them(`INSERT INTO thi_that_lich_su (cycle_id, student_id, thi_that_khong_thi, khong_cam_ket, cot_json, chon_luc, chon_boi, created_at) VALUES (?, ?, 0, 0, ?, ?, ?, ?)`, c.id, c.hv, cot, HQ, em.gvcn, utc(HQ, '23:00'));
    chay(`UPDATE learning_cycles SET thi_that_ngay = NULL, exam_date = NULL, thi_that_l = NULL, thi_that_r = NULL, thi_that_w = NULL, thi_that_s = NULL, buoc_tiep = 'hoc_tiep', buoc_tiep_luc = ?, buoc_tiep_json = ? WHERE id = ?`,
      HQ, JSON.stringify({ hocTiep: h }), c.id);
    suKien(c, 'cycle_outcome', utc(HQ, '09:00'), HQ);
    return { ...c, h };
  };
  /** Mỗi loại việc đặt được giờ hạn: dựng một việc đã xong, hạn hôm qua. */
  const LOAI: Record<string, () => Loai> = {
    bao_ph: () => {
      const id = them(`INSERT INTO viec_bao_ph (student_id, nhan, trang_thai, han, han_chon, tao_luc) VALUES (?, 'Thử', 'xong', ?, ?, ?)`, em.hv, HQ, HQ, SOM);
      return { loai: 'bao_ph', id, cn: em.cn, khoa: `bao-ph:${id}`, so: `bao-ph:${id}`,
        dat: (luc, ngay) => { chay('DELETE FROM viec_bao_ph_lan WHERE viec_id = ?', id); chay(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_luc) VALUES (?, 'da_bao', ?, ?)`, id, ngay, luc); } };
    },
    phoi_hop: () => {
      const x = one(`SELECT x.id, s.branch_id AS cn FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
        WHERE x.status = 'pending' AND x.kind IN (SELECT value FROM json_each(?)) AND s.branch_id IS NOT NULL ORDER BY x.id LIMIT 1`,
      JSON.stringify(d.maViecCoHan().filter((k: string) => !d.laViecTvvBaoPh(k) && !d.laMeetingCx(k))));
      return { loai: 'phoi_hop', id: x.id, cn: x.cn, khoa: `phoi-hop-giao-xong:${x.id}`, so: `phoi_hop_viec:${x.id}`, dat: (luc, ngay) => {
        chay(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ?, han_chon = ?, phu_trach_id = ? WHERE id = ?`, ngay, HQ, em.gvcn, x.id);
        chay(`DELETE FROM audit_logs WHERE entity_type = 'sos_coordination_action' AND entity_id = ?`, x.id);
        chay(`INSERT INTO audit_logs (action, entity_type, entity_id, before_json, created_at) VALUES ('sos_coordination.confirm', 'sos_coordination_action', ?, '{"status":"pending"}', ?)`, x.id, luc);
      } };
    },
    tinh_hinh: () => {
      const id = them(`INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc, han, trang_thai) VALUES (?, ?, 'tvv_gvcn', 'x', ?, ?, ?, 'xong')`, em.hv, em.lop, em.tvv, SOM, HQ);
      return { loai: 'tinh_hinh', id, cn: em.cn, khoa: `yt_hoi_tinh_hinh:${id}`, so: `yt_hoi_tinh_hinh:${id}`, dat: (luc) => chay('UPDATE tinh_hinh_hoc_tap SET tra_loi_luc = ? WHERE id = ?', luc, id) };
    },
    ...Object.fromEntries((['xep_lich', 'ket_qua'] as const).map((phan) => [`meeting · ${phan}`, () => {
      const id = them(`INSERT INTO meeting_phan (phan, trang_thai, han_chon, nguoi_luat, tao_luc, student_id) VALUES (?, 'xong', ?, ?, ?, ?)`, phan, HQ, em.tvv, SOM, em.hv);
      return { loai: 'meeting', id, cn: em.cn, khoa: `meeting_${phan}:${id}`, so: `meeting_${phan}:${id}`, dat: (luc: string) => chay('UPDATE meeting_phan SET xong_luc = ? WHERE id = ?', luc, id) };
    }])),
    tra_lai: () => {
      const v = one('SELECT id, student_id AS hv FROM violations ORDER BY id LIMIT 1');
      const cn = one('SELECT branch_id AS cn FROM students WHERE id = ?', v.hv).cn;
      const id = them(`INSERT INTO vi_pham_tra_lai (student_id, violation_id, ly_do, nguoi_tra, tra_luc, han, nguoi_nhan, trang_thai) VALUES (?, ?, 'x', ?, ?, ?, ?, 'xong')`, v.hv, v.id, em.tvv, SOM, HQ, em.gvcn);
      return { loai: 'tra_lai', id, cn, khoa: `yt_tra_lai:${id}`, so: `yt_tra_lai:${id}`, dat: (luc) => chay('UPDATE vi_pham_tra_lai SET xong_luc = ? WHERE id = ?', luc, id) };
    },
    xu_ly: () => {
      const v = one(`SELECT v.id, v.student_id AS hv, c.branch_id AS cn FROM violations v JOIN classes c ON c.id = v.class_id
        JOIN teacher_assignments ta ON ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' AND ta.effective_to IS NULL WHERE v.phan_hoi_ngay IS NULL ORDER BY v.id LIMIT 1`);
      return { loai: 'xu_ly', id: v.hv, cn: v.cn, khoa: `yt-xong:${v.hv}:${HQ}`, so: `yt_xu_ly:${v.hv}:${HQ}`, dat: (luc, ngay) => {
        chay('UPDATE violations SET phan_hoi_ngay = ?, han_xu_ly = ? WHERE id = ?', ngay, HQ, v.id);
        chay(`DELETE FROM audit_logs WHERE entity_type = 'violation' AND entity_id = ?`, v.id);
        chay(`INSERT INTO audit_logs (action, entity_type, entity_id, created_at) VALUES ('violation.khong_xu_ly', 'violation', ?, ?)`, v.id, luc);
      } };
    },
    nhan_tin: () => {
      const id = them(`INSERT INTO viec_nhan_tin (loai, class_id, branch_id, trang_thai, han, nguoi_luat, tao_luc) VALUES ('nhan_lop', ?, ?, 'xong', ?, ?, ?)`, em.lop, em.cn, HQ, em.gvcn, SOM);
      return { loai: 'nhan_tin', id, cn: em.cn, khoa: `nhan_tin:${id}`, so: `nhan_tin:${id}`, dat: (luc) => chay('UPDATE viec_nhan_tin SET xong_luc = ? WHERE id = ?', luc, id) };
    },
    ban_giao: () => {
      const l = lenh('giua-khoa'); khung('viec_ban_giao', em.lop);
      return { loai: 'ban_giao', id: em.lop, cn: em.cn, khoa: `ban-giao-xong:gvcn:${l}`, dat: (luc) => chay('UPDATE lenh_chuyen_lop SET xac_nhan_luc = ? WHERE id = ?', luc, l) };
    },
    ban_giao_mon: () => {
      const l = lenh('giua-khoa');
      const b = them(`INSERT INTO ban_giao_mon (lenh_id, mon, noi_dung, nguoi_ghi, ghi_luc) VALUES (?, 'listening', 'x', ?, ?)`, l, em.gvcn, SOM);
      chay('DELETE FROM viec_ban_giao_mon WHERE lop_id = ?', em.lop);
      const id = them(`INSERT INTO viec_ban_giao_mon (lop_id, mon, trang_thai, han_chon, phu_trach_id, tao_luc) VALUES (?, 'listening', 'mo', ?, ?, ?)`, em.lop, HQ, em.gvcn, SOM);
      return { loai: 'ban_giao_mon', id, cn: em.cn, khoa: `ban-giao-xong:gvbm:${b}:listening`, dat: (luc) => chay('UPDATE ban_giao_mon SET ghi_luc = ? WHERE id = ?', luc, b) };
    },
    ban_giao_gv: () => {
      const id = them(`INSERT INTO ban_giao_gv (class_id, nguoi_cu, nguoi_lam, hieu_luc, han, trang_thai, tao_luc, tao_boi, xong_boi) VALUES (?, ?, ?, ?, ?, 'xong', ?, ?, ?)`, em.lop, em.gvcn, em.gvcn, HQ, HQ, SOM, em.gvcn, em.gvcn);
      return { loai: 'ban_giao_gv', id, cn: em.cn, khoa: `ban-giao-xong:gv:${id}`, so: `ban_giao_gv:${id}`, dat: (luc) => chay('UPDATE ban_giao_gv SET xong_luc = ? WHERE id = ?', luc, id) };
    },
    buoc_tiep: () => { const c = loTrinh(); suKien(c, 'cycle_outcome', utc(HQ, '09:00'), HQ); return { loai: 'buoc_tiep', id: c.id, cn: c.cn, khoa: `buoc_tiep:${c.id}`, so: `buoc_tiep:${c.id}`, dat: (luc, ngay) => suKien(c, 'buoc_tiep', luc, ngay) }; },
    thi_that: () => { const c = loTrinh(); return { loai: 'thi_that', id: c.id, cn: c.cn, khoa: `thi_that:${c.id}`, so: `thi_that:${c.id}`, dat: (luc, ngay) => suKien(c, 'cycle_outcome', luc, ngay) }; },
    'buoc_tiep · Học tiếp': () => { const c = hocTiep(); return { loai: 'buoc_tiep', id: c.id, cn: c.cn, khoa: `buoc_tiep:${c.id}@${c.h}`, so: `buoc_tiep:${c.id}@${c.h}`, dat: (luc) => chay('UPDATE thi_that_lich_su SET created_at = ? WHERE id = ?', luc, c.h) }; },
    'thi_that · Học tiếp': () => { const c = hocTiep(); return { loai: 'thi_that', id: c.id, cn: c.cn, khoa: `thi_that:${c.id}@${c.h}`, so: `thi_that:${c.id}@${c.h}`, dat: (luc, ngay) => suKien(c, 'cycle_outcome', luc, ngay) }; },
    chot_lo_trinh: () => {
      const l = all(`SELECT student_id AS hv FROM enrollments WHERE class_id = ? AND status = 'active'`, em.lop).map((r) => lenh('cuoi-khoa', r.hv, 'cho'));
      khung('viec_chot_lo_trinh', em.lop);
      return { loai: 'chot_lo_trinh', id: em.lop, cn: em.cn, khoa: `chotft:${em.lop}`, dat: (luc) => l.forEach((id) => chay('UPDATE lenh_chuyen_lop SET tao_luc = ? WHERE id = ?', luc, id)) };
    },
    van_hanh: () => {
      const m = one(`SELECT id FROM tasks WHERE kind = 'branch_ops' AND parent_task_id IS NULL AND tuyen_loai IS NULL ORDER BY id LIMIT 1`);
      return { loai: 'van_hanh', id: m.id, cn: em.cn, khoa: `mgmt:${m.id}`, dat: (luc) => chay(`UPDATE tasks SET assignee_user_id = ?, progress = 'done', due_date = ?, completed_at = ? WHERE id = ?`, em.gvcn, HQ, luc, m.id) };
    },
    sos: () => {
      const a = one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND id NOT IN (SELECT attempt_id FROM viec_sos_cha) ORDER BY id LIMIT 1`, em.hv);
      chay('INSERT INTO viec_sos_cha (attempt_id, han_chon, xong_boi) VALUES (?, ?, ?)', a.id, HQ, em.gvcn);
      return { loai: 'sos', id: a.id, cn: em.cn, khoa: `sos_cha:${a.id}`, dat: (luc) => chay('UPDATE viec_sos_cha SET xong_luc = ? WHERE attempt_id = ?', luc, a.id) };
    },
  };
  const gioHan = (l: Loai, gio: string | null) => { chay('DELETE FROM viec_han_gio WHERE loai = ? AND ref_id = ?', l.loai, l.id);
    if (gio) chay('INSERT INTO viec_han_gio (loai, ref_id, ngay, gio, luc) VALUES (?, ?, ?, ?, ?)', l.loai, l.id, HQ, gio, SOM); };
  /** [Đã hoàn thành, sổ nghĩa vụ, Phân tích Vận hành, số Làm muộn của mọi người trong chi nhánh] — sổ là nguồn của Phân tích GV, Hồ sơ GV, Tổng quan. */
  const doc = (l: Loai): { dung?: boolean; so?: string; vanHanh?: string; muon?: number } => {
    xoaNho();
    const x = dx.viecXongCua(P.admin, { tu: addDays(HQ, -3), den: TODAY }, MOI_NGUOI).find((v: any) => v.key === l.khoa);
    assert(x, `không thấy việc đã xong ${l.khoa}`);
    if (!l.so) return { dung: x.dung };
    xoaNho(); nv.ghiSoViecChiNhanh(l.cn); xoaNho();
    const khoa = nv.khoaViec(l.so);
    const r = one(`SELECT ${dem.COT_DOC} FROM nghia_vu WHERE khoa = ?`, khoa);
    assert(r, `không thấy trong sổ: ${khoa}`);
    const ky = { tu: addDays(HQ, -6), den: TODAY };
    const v = r.nguoi == null ? null : vh.viecVanHanh(P.admin, { cn: l.cn, ...ky, nguoi: r.nguoi }).rows.find((y: any) => y.khoa === khoa);
    const muon = [...dem.demTheoNguoi({ chiNhanh: l.cn, ...ky, loai: 'viec', homNay: TODAY }).values()].reduce((s: number, y: any) => s + y.muon, 0) as number;
    const gvThay = r.nguoi != null && dem.dongCuaNguoi({ chiNhanh: l.cn, ...ky, loai: 'viec', homNay: TODAY, nguoi: r.nguoi }).some((y: any) => y.khoa === khoa);
    return { dung: x.dung, so: dem.trangThai({ han: r.han, hanGoc: r.han_goc, tuan: r.tuan, xongLuc: r.xong_luc }, TODAY), vanHanh: v?.trangThai, muon: gvThay ? muon : undefined };
  };
  for (const [ten, dung] of Object.entries(LOAI)) check(`54-4a · ${ten}: hạn 14:00, xong 13:59 và 14:00 là đúng, 14:01 là trễ, ở mọi nơi đếm; không đặt giờ thì hết ngày mới trễ; ghi bù hôm sau chỉ so ngày`, thu(() => {
    const l = dung();
    const kq = (gio: string | null, luc: string, ngay = HQ) => { gioHan(l, gio); l.dat(luc, ngay); return doc(l); };
    const som = kq('14:00', utc(HQ, '13:59')), vua = kq('14:00', utc(HQ, '14:00')), tre = kq('14:00', utc(HQ, '14:01')), het = kq(null, utc(HQ, '23:58'));
    const DUNG = l.so ? { dung: true, so: 'dung', vanHanh: 'dung' } : { dung: true };
    const nhin = ({ muon: _m, ...x }: any) => x;
    bang([nhin(som), nhin(vua), nhin(het)], [DUNG, DUNG, DUNG], '13:59, 14:00, không giờ');
    bang(nhin(tre), l.so ? { dung: false, so: 'muon', vanHanh: 'muon' } : { dung: false }, '14:01');
    if (som.muon != null) bang(tre.muon! - som.muon, 1, 'Phân tích GV, Hồ sơ GV: thêm một Làm muộn');
    if (['bao_ph', 'buoc_tiep', 'thi_that', 'phoi_hop', 'xu_ly'].includes(ten)) bang(nhin(kq('14:00', utc(TODAY, '00:30'))), DUNG, 'làm trong ngày hạn, hôm sau mới ghi');
  }));
  check('54-4b · danh sách trên đủ mọi loại việc đặt được giờ (loại mới mà chưa có phép thì đỏ)', () => {
    /* Không có mục Đã xong, không vào sổ: Bổ sung hồ sơ, Xếp lịch MT (tính khi đọc). "Đã thực hiện" bỏ từ N278 ②. */
    const KHONG_DEM = ['bo_sung_ho_so', 'xep_lich_mt', 'da_thuc_hien'];
    const co = new Set(Object.keys(LOAI).map((k) => k.split(' · ')[0]));
    bang([...gv.LOAI_GIAO, 'van_hanh', 'sos'].filter((l: string) => !co.has(l) && !KHONG_DEM.includes(l)), [], 'loại chưa có phép');
  });

  // ---------------------------------------------------------------- Việc 3 · rút yêu cầu trả lại cũng cho 3 ngày
  const { classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { setConfig } = await import('../demoConfig.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const NGAY = TODAY > d.CHO_MAI_TU_NGAY_GHI ? TODAY : addDays(d.CHO_MAI_TU_NGAY_GHI, 1);
  const o = (ngay: string, fn: () => void) => {   // bản chính: "hôm nay" và đồng hồ là một → giả cả hai
    const Goc = Date, lech = Goc.parse(`${ngay}T03:00:00.000Z`) - Goc.now();
    (globalThis as any).Date = class extends Goc { constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(Goc.now() + lech); } static now() { return Goc.now() + lech; } };
    setConfig('demo_date', ngay); xoaNho(); try { fn(); } finally { globalThis.Date = Goc; setConfig('demo_date', TODAY); xoaNho(); }
  };
  let soHv = 0;
  const lop = classId('MB FT 101'), gvcn = P.coreTeacher, gvbm = P.w1Teacher;
  const vaiMoi = (role: string) => loadPrincipal(accounts.createAccount(P.admin, { email: `d54.${role}${++soHv}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot54', fullName: `Thử D54 ${soHv}`, roles: [{ role, branches: ['MB'] }] }).userId);
  const hvMoi = (tvv: any) => {
    const ten = `Thử D54 HV ${++soHv}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d54-${soHv}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id);
    chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', tvv.userId, sid); xoaNho();
    return sid;
  };
  const ghiVp = (sid: number) => { const r = viol.recordViolation(gvbm, { studentId: sid, category: 'homework', ten: 'Không làm bài D54', occurredOn: NGAY }); xoaNho(); return r.violation.id as number; };
  const traLai = (p: any, x: object) => { const r = tl.traLai(p, { ...x, lyDo: 'Ghi rõ HV thiếu bài nào trong tuần' }); xoaNho(); return r.id as number; };
  /** Hạn việc Vi phạm của GVCN ở Công việc, hạn chốt của từng vi phạm, hạn đặt tay. */
  const hanVp = (sid: number) => { xoaNho(); return [(mywork.myWork(gvcn, {}).items as any[]).find((i) => i.key === `yt_xu_ly:${sid}`)?.due ?? null,
    all('SELECT han_xu_ly h FROM violations WHERE student_id = ? ORDER BY id', sid).map((r) => r.h), one('SELECT han_chon h FROM viec_xu_ly WHERE id = ?', sid)?.h ?? null]; };
  check('54-3a · hạn đã qua: TVV rút hoặc GVCN rút thì hạn việc Vi phạm = hôm nay + 2, kể cả hạn đặt tay; vi phạm khác của HV giữ hạn của nó', thu(() => {
    const tvv = vaiMoi('consultant'), tre = addDays(NGAY, 12), moi = addDays(tre, 2);
    for (const [ten, tra] of [['TVV rút', tvv], ['GVCN rút', gvcn]] as const) for (const tay of [false, true]) {
      let sid = 0, id = 0;
      o(NGAY, () => { sid = hvMoi(tvv); id = traLai(tra, { violationId: ghiVp(sid) }); if (tay) { gv.suaHan(gvcn, 'xu_ly', sid, { han: addDays(NGAY, 2), hanCu: null }); xoaNho(); } });
      o(tre, () => { tl.rutTraLai(tra, id); bang(hanVp(sid), [moi, [moi], tay ? moi : null], `${ten}${tay ? ' · hạn đặt tay' : ''}`); });
      o(addDays(moi, 1), () => { xoaNho(); bang((mywork.myWork(gvcn, {}).items as any[]).find((i) => i.key === `yt_xu_ly:${sid}`)?.urgency, 'overdue', `${ten}: hết 3 ngày vẫn quá hạn`); });
    }
  }));
  check('54-3b · hạn còn xa thì giữ nguyên; Hoàn tác trả lại trong 60 giây thì hạn về y như trước, không cộng', thu(() => o(NGAY, () => {
    const tvv = vaiMoi('consultant'), sid = hvMoi(tvv), v = ghiVp(sid), cu = hanVp(sid);
    assert(cu[0] > addDays(NGAY, 2), `hạn gốc phải xa hơn 3 ngày: ${cu[0]}`);
    let id = traLai(tvv, { violationId: v }); tl.rutTraLai(tvv, id);
    bang(hanVp(sid)[0], cu[0], 'rút khi hạn còn xa');
    const sid2 = hvMoi(tvv), w = ghiVp(sid2); gv.suaHan(gvcn, 'xu_ly', sid2, { han: addDays(NGAY, 1), hanCu: null });
    const truoc = hanVp(sid2); id = traLai(gvcn, { violationId: w }); tl.hoanTacTraLai(gvcn, id);
    bang(hanVp(sid2), truoc, 'Hoàn tác trả lại');
  })));
  check('54-3c · rút yêu cầu trả lại cả lần xử lý, hay một vi phạm đã xử lý xong: không dời hạn việc Vi phạm khác của HV', thu(() => {
    const tvv = vaiMoi('consultant'), tre = addDays(NGAY, 12);
    let sid = 0, ca = 0, mot = 0;
    o(NGAY, () => {
      sid = hvMoi(tvv); const v = ghiVp(sid), u = ghiVp(sid);
      const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: [v, u], performedOn: NGAY, performerName: null, note: 'Nhắc nhở HV sau giờ học D54' }).id; xoaNho();
      const w = ghiVp(sid); assert(w, 'vi phạm chờ xử lý'); chay('DELETE FROM viec_xu_ly WHERE id = ?', sid); chay(`INSERT INTO viec_xu_ly (id, student_id, trang_thai, han_chon, tao_luc) VALUES (?, ?, 'mo', ?, ?)`, sid, sid, addDays(NGAY, 2), utc(NGAY, '10:00')); xoaNho();
      ca = traLai(tvv, { measureId: m });
    });
    o(tre, () => {
      let truoc = hanVp(sid); tl.rutTraLai(tvv, ca); bang(hanVp(sid), truoc, 'cả lần xử lý');
      mot = traLai(tvv, { violationId: one('SELECT MIN(id) i FROM violations WHERE student_id = ?', sid).i }); truoc = hanVp(sid);
      chay(`UPDATE viec_xu_ly SET trang_thai = 'mo' WHERE id = ?`, sid);   // HV còn vi phạm khác đang chờ, hạn đặt tay đã qua
      tl.rutTraLai(tvv, mot); bang(hanVp(sid), truoc, 'vi phạm đã xử lý');
    });
  }));

  // ---------------------------------------------------------------- Việc 1 · dời MT thì hạn PA đi theo
  const { chayHenNgay, tx } = await import('../db.ts');
  const { chenPa }: any = await import('../cases/taoPa.ts');
  const week: any = await import('../platform/week.ts');
  const cauHinh: any = await import('../platform/cauHinh.ts');
  const { HAN_MAC_DINH_GOC } = await import('../../../shared/domain/hanMacDinh.ts');
  const att: any = await import('../fasttrack/attempts.ts');
  const abs: any = await import('../fasttrack/absence.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const htl: any = await import('../keHoach/hoanTacLich.ts');
  const cyc: any = await import('../fasttrack/cycles.ts');
  const dlt: any = await import('../fasttrack/doiLoTrinh.ts');
  const sch: any = await import('../classes/schedule.ts');
  const scl: any = await import('../classes/suaCaLop.ts');
  const scf: any = await import('../platform/sysconfig.ts');
  const htd: any = await import('../fasttrack/hoanTacDiem.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  const students: any = await import('../students/students.ts');
  const dsNgay: any = await import('../ops/doiChieuSo.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const yeuCau: any = await import('../duyet/yeuCau.ts');
  const N0 = '2027-01-05', T1 = '2027-01-04', KN = ['listening', 'reading', 'writing', 'speaking'];   // thứ Ba, tuần của T1
  const W = (k: number) => addDays(T1, 7 * k), CN = (k: number) => addDays(T1, 7 * k + 6);
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  /** PA mới kỳ 4 tuần (cấu hình hiện hành). */
  const ky4 = () => { chay(`DELETE FROM cau_hinh_phien_ban WHERE loai = 'han_mac_dinh'`); them(`INSERT INTO cau_hinh_phien_ban (loai, du_lieu, tao_luc) VALUES ('han_mac_dinh', ?, '2026-12-26T17:00:00.000Z')`, JSON.stringify({ ...HAN_MAC_DINH_GOC, ghi_kq_pa: { kyTuan: 4, thu: 5 } })); cauHinh.xoaNhoHan(); };
  const CUON = new Error('cuộn lại');
  /** Mở giao dịch bằng `tx` như máy chủ thật: việc hẹn trước COMMIT chỉ chạy khi gọi `xong` (một lần lưu). */
  const that = (fn: () => void) => () => { try { tx(() => { o(N0, () => { ky4(); fn(); }); throw CUON; }); } catch (e) { if (e !== CUON) throw e; } finally { cauHinh.xoaNhoHan(); xoaNho(); } };
  const xong = <T>(kq: T): T => { chayHenNgay(); xoaNho(); return kq; };
  /** HV lớp FT với lịch MT cho trước (số MT → tuần thứ k). */
  const hvMt = (luot: Record<number, number>, lopId = lop) => {
    const ten = `Thử D54 HV ${++soHv}`;
    intake.commitIntake(P.admin, { classId: lopId, rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d54-${soHv}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    const cy = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id as number;
    boLichTuTao(conn, cy);
    const mt: Record<number, number> = {};
    for (const [no, k] of Object.entries(luot)) mt[+no] = att.createAttempt(P.admin, { studentId: sid, cycleId: cy, attemptNo: +no, periodId: pid(W(k)) }).id;
    xong(0);
    return { sid, cy, mt };
  };
  type Hv = ReturnType<typeof hvMt>;
  /** PA quy chế "đến MT kế" sinh từ MT `tu`, bắt đầu tuần này; mốc, hạn đúng theo lịch đang có. */
  const paMt = (h: Hv, tu = 1, x: Record<string, unknown> = {}, topic = 'reading') => {
    const cid = them(`INSERT INTO sos_cases (attempt_id, student_id, cycle_id, topic, category, status, sos_level, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'in_progress', 1, ?, ?)`,
      h.mt[tu], h.sid, h.cy, topic, topic, SOM, SOM);
    chay(`INSERT INTO case_milestones (case_id, kind, attempt_id, attempt_no, occurred_on, created_at) VALUES (?, 'opened', ?, ?, ?, ?)`, cid, h.mt[tu], tu, N0, SOM);
    const [id] = chenPa(conn, [{ caseId: cid, kind: 'self_study', description: 'Làm lại đề.', status: 'started', startedDate: N0, cycleStartedOn: N0, actionDue: null, recordedBy: gvbm.userId }]);
    const cot: Record<string, unknown> = { ky_4_tuan_tu: null, preset: 1, moc_quy_che: 'until_next_mt', confirmed_at: `${N0}T03:00:00.000Z`, ...x };
    chay(`UPDATE case_interventions SET ${Object.keys(cot).map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, ...Object.values(cot), id);
    if (!('followup_due' in x)) sosAuto.dienMocQuyChe({ caseIds: [cid] });
    const r = one('SELECT followup_due f, action_due a FROM case_interventions WHERE id = ?', id);
    if (!r.a) chay('UPDATE case_interventions SET action_due = ? WHERE id = ?', hanDung(r.f), id);
    xoaNho();
    return id as number;
  };
  /** Hạn đúng luật của PA bắt đầu N0, mốc `moc`, chưa ghi kỳ nào. */
  const hanDung = (moc: string | null, sau: string | null = null) => d.hanKyGhiKetQua(N0, sau, null, moc) as string;
  const mocHan = (id: number) => { const r = one('SELECT followup_due f, action_due a FROM case_interventions WHERE id = ?', id); return [r.f, r.a]; };
  const dot = (k: number) => KN.map((skill) => ({ skill, periodId: pid(W(k)) }));
  /** Head dời một lượt ở hộp MT, xin Hoàn tác (như web). */
  const doi = (h: Hv, no: number, k: number, them2: object = {}) => xong(htl.emCoHoanTac(P.mbManager, true, { attemptId: h.mt[no] }, () => kh.luuDot(P.mbManager, { attemptId: h.mt[no], kyNang: dot(k), force: true, ...them2 }))).dao as number;
  const hoanTac = (dao: unknown) => xong(htl.hoanTacXep(P.mbManager, dao));
  const TB = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => !['audit_logs', 'ghi_dao', 'demo_config', 'moc_he_thong', 'report_periods'].includes(b));
  const chup = (ds = TB) => new Map(ds.map((b) => [b, all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`).map((r) => JSON.stringify(r))]));
  const nhuCu = (truoc: Map<string, string[]>, ten: string) => {
    const sau = chup([...truoc.keys()]), khac = [...truoc].flatMap(([b, cu]) => { const c = new Set(cu), n = new Set(sau.get(b)); return [...cu.filter((x) => !n.has(x)).map((x) => `${b} − ${x.slice(0, 400)}`), ...sau.get(b)!.filter((x) => !c.has(x)).map((x) => `${b} + ${x.slice(0, 400)}`)]; });
    assert(!khac.length, `${ten}: còn khác (${khac.length}):\n      ${khac.slice(0, 6).join('\n      ')}`);
  };

  check('54-1a · Head dời MT kế muộn, dời sớm: mốc PA = Chủ nhật tuần mới, hạn theo mốc; PA của HV khác, PA sinh ở lượt khác giữ nguyên', that(() => {
    const h = hvMt({ 1: -1, 2: 7, 3: 12 }), k = hvMt({ 1: -1, 2: 7 }), id = paMt(h), ke = paMt(h, 2, {}, 'listening'), khac = paMt(k);
    bang(mocHan(id), [CN(7), hanDung(CN(7))], 'tiền đề'); const cu = [mocHan(ke), mocHan(khac)];
    for (const tuan of [9, 6, 10, 5]) { doi(h, 2, tuan); bang(mocHan(id), [CN(tuan), hanDung(CN(tuan))], `MT2 sang tuần ${tuan}`); bang([mocHan(ke), mocHan(khac)], cu, 'PA khác'); }
    assert(new Set([9, 6, 10, 5].map((t2) => hanDung(CN(t2)))).size > 1, 'tiền đề: hạn có đổi theo mốc');
    doi(h, 3, 14); bang(mocHan(id), [CN(5), hanDung(CN(5))], 'dời MT3 không đụng PA đến MT2'); bang(mocHan(ke)[0], CN(14), 'PA đến MT3 theo MT3');
  }));
  check('54-1b · PA đã ghi kỳ giữa: hạn mới không lùi về kỳ đã ghi; PA xong, PA đã đạt chờ Kết quả cuối, PA được thay, PA chờ xác nhận: không đụng', that(() => {
    const h = hvMt({ 1: -1, 2: 11 }), id = paMt(h);
    const k1 = hanDung(CN(11)); chay('UPDATE case_interventions SET cycle_started_on = ?, action_due = ? WHERE id = ?', k1, hanDung(CN(11), k1), id);
    const yen = [paMt(h, 1, { status: 'completed', followup_due: CN(11) }, 'listening'), paMt(h, 1, { moc_quy_che: 'dat_ky_vong', followup_due: N0 }, 'speaking'),
      paMt(h, 1, { closed_reason: 'superseded', followup_due: CN(11) }, 'writing1'), paMt(h, 1, { status: 'planned', followup_due: null }, 'writing2')], cu = yen.map(mocHan);
    const r = one('SELECT * FROM case_interventions WHERE id = ?', id);
    doi(h, 2, 5); bang(mocHan(id), [CN(5), d.hanKhiDoiMoc(r, { ...r, followup_due: CN(5) }, N0)], 'dời sớm'); assert(mocHan(id)[1] > k1, 'hạn sau kỳ đã ghi');
    bang(yen.map(mocHan), cu, 'PA không chạy');
  }));
  check('54-1c · Hoàn tác từng lần dời (dời ba lần liên tiếp): mọi bảng về đúng như trước mỗi lần, kể cả PA có mốc lệch từ trước', that(() => {
    for (const lech of [false, true]) {
      const h = hvMt({ 1: -1, 2: 7, 3: 14 }), id = paMt(h, 1, lech ? { followup_due: CN(3), action_due: hanDung(CN(3)) } : {}); xong(0);
      const ds = [9, 5, 11].map((k) => { const truoc = chup(); return { k, truoc, dao: doi(h, 2, k) }; });
      bang(mocHan(id)[0], CN(11), 'tiền đề: mốc theo lần dời cuối');
      for (const x of ds.reverse()) { hoanTac(x.dao); nhuCu(x.truoc, `Hoàn tác lần dời sang tuần ${x.k}${lech ? ' (mốc lệch)' : ''}`); }
    }
  }));
  check('54-1d · không quét lại dữ liệu cũ: hàm đêm chạy hai lần, dời lượt khác, vắng rồi bỏ vắng, xoá lịch rồi xếp lại đúng tuần, huỷ rồi khôi phục: PA có mốc lệch giữ nguyên', that(() => {
    const h = hvMt({ 1: -1, 2: 1, 3: 9 }), id = paMt(h, 1, { followup_due: CN(3), action_due: hanDung(CN(3)) }), cu = mocHan(id);
    const PA = () => all(`SELECT id, followup_due, action_due FROM case_interventions WHERE moc_quy_che = 'until_next_mt' AND followup_due IS NOT NULL ORDER BY id`);
    const truoc = PA(); for (const _ of [1, 2]) { xong(dsNgay.doiChieuSo(N0, [], true)); bang(PA(), truoc, 'hàm đêm'); }
    doi(h, 3, 10); bang(mocHan(id), cu, 'dời MT3');
    xong(kh.luuDot(P.mbManager, { attemptId: h.mt[2], kyNang: KN.map((skill) => ({ skill, bo: true })) }));
    bang(mocHan(id), cu, 'xoá lịch MT2'); xong(kh.luuDot(P.mbManager, { attemptId: h.mt[2], kyNang: KN.map((skill) => ({ skill, bo: false, periodId: pid(W(1)) })), force: true })); bang(mocHan(id), cu, 'xếp lại đúng tuần cũ');
    xong(att.huyLuot(P.mbManager, h.mt[2], { lyDo: 'Thử huỷ' })); bang(mocHan(id), cu, 'huỷ MT2'); xong(att.reopenAttempt(P.mbManager, h.mt[2])); bang(mocHan(id), cu, 'khôi phục MT2');
    doi(h, 2, 6); bang(mocHan(id)[0], CN(6), 'dời chính MT2 thì theo');
  }));
  check('54-1e · MT kế huỷ: PA giữ mốc; xếp lại tuần khác thì theo', that(() => {
    const h = hvMt({ 1: -1, 2: 7 }), id = paMt(h), cu = mocHan(id);
    xong(att.huyLuot(P.mbManager, h.mt[2], { lyDo: 'Thử huỷ' })); bang(mocHan(id), cu, 'huỷ');
    xong(kh.xepMoi(P.mbManager, { studentId: h.sid, attemptNo: 2, tuan: Object.fromEntries(KN.map((k) => [k, pid(W(10))])), force: true })); bang(mocHan(id), [CN(10), hanDung(CN(10))], 'xếp lại');
    const cuNhat = one('SELECT MIN(id) i FROM ket_qua_huy WHERE attempt_id = ?', h.mt[2]).i; xong(att.huyLuot(P.mbManager, h.mt[2], { lyDo: 'Thử huỷ' }));
    xong(att.reopenAttempt(P.mbManager, h.mt[2], { banId: cuNhat })); bang(mocHan(id), cu, 'khôi phục bản huỷ đầu: về tuần cũ');
  }));
  check('54-1f · MT dời vì vắng: PA đang khớp lịch đi theo, bỏ vắng thì về đúng mốc và hạn cũ; PA có mốc lệch từ trước không bị kéo', that(() => {
    for (const lech of [false, true]) {
      const h = hvMt({ 1: -1, 2: 0 }), id = paMt(h, 1, lech ? { followup_due: CN(3), action_due: hanDung(CN(3)) } : {}), cu = mocHan(id);
      xong(abs.baoVang(P.mbManager, h.mt[2], 'reading', 'HV ốm'));
      const w = one('SELECT p.week_start w FROM assessment_attempts a JOIN report_periods p ON p.id = a.planned_period_id WHERE a.id = ?', h.mt[2]).w.slice(0, 10);
      assert(w > W(0), `tiền đề: vắng thì MT2 sang tuần sau: ${w}`);
      bang(mocHan(id)[0], lech ? cu[0] : addDays(w, 6), `vắng${lech ? ' (mốc lệch)' : ''}`);
      xong(att.saveScore(P.mbManager, h.mt[2], 'reading', { noShow: false })); bang(mocHan(id), cu, `bỏ vắng${lech ? ' (mốc lệch)' : ''}`);
    }
  }));
  /** Các lần lưu khác làm MT kế đổi tuần, mỗi lần kèm đường Hoàn tác của nó. */
  const CO_LICH = `SELECT a.id, a.attempt_no no, p.week_start w FROM assessment_attempts a JOIN report_periods p ON p.id = a.planned_period_id WHERE a.cycle_id = ? AND a.kind = 'mock' AND a.status = 'planned' ORDER BY a.attempt_no`;
  /** HV mới, giữ lịch MT tự tạo theo lộ trình. */
  const hvTuTao = () => {
    const ten = `Thử D54 HV ${++soHv}`;
    const lopMoi = intake.createClass(P.admin, { code: `MB FT D54-${soHv}`, branchId: one(`SELECT id FROM branches WHERE code = 'MB'`).id, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: W(1), startPeriodId: pid(W(1)) }).id as number;
    intake.commitIntake(P.admin, { classId: lopMoi, rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01', startWeek: W(1) }], idempotencyKey: `d54-${soHv}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number, cy = one(`SELECT id, route FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid);
    xong(0); const ds = all(CO_LICH, cy.id); assert(ds.length >= 2, `tiền đề: lịch MT tự tạo ${JSON.stringify(ds)}`);
    return { sid, cy: cy.id as number, route: cy.route as string, lop: lopMoi, mt: Object.fromEntries(ds.map((x) => [x.no, x.id])) as Record<number, number> };
  };
  type HvT = ReturnType<typeof hvTuTao>;
  /** Lộ trình khác có lịch MT2 khác. */
  const tuyenKhac = (r: string) => { const m2 = (x: string) => sch.lichMtCua(null, x)[1]; const x = (scf.activeRouteCodes() as string[]).find((y) => m2(y) && m2(y) !== m2(r)); assert(x, 'tiền đề: có lộ trình lịch MT2 khác'); return x!; };
  const DUONG: Record<string, (h: HvT) => () => void> = {
    'Sửa thông tin, Dời MT theo': (h) => { const r = xong(cyc.updateCycleCoHoanTac(P.admin, h.cy, { startWeek: W(4), doiMt: true })); return () => cyc.hoanTacTuanBatDau(P.admin, h.cy, r.dao); },
    'Sửa cả lớp, Dời MT theo': (h) => { const r = xong(scl.luuSuaCaLop(P.admin, h.lop, { rows: [{ studentId: h.sid, startWeek: W(4) }], doiMt: true }));
      return () => scl.luuSuaCaLop(P.admin, h.lop, { rows: [{ studentId: h.sid, startWeek: W(1), cu: { startWeek: W(4) } }], hoanTac: true, daoMt: r.daoMt }); },
    'Đổi khai giảng lớp': (h) => { const r = xong(sch.setClassProgress(P.admin, h.lop, { startPeriodId: pid(W(4)), doiMt: true })); return () => sch.setClassProgress(P.admin, h.lop, { startPeriodId: pid(W(1)), dao: r.dao }); },
    'Đổi lộ trình': (h) => { const r = xong(dlt.doiLoTrinh(P.admin, h.cy, { route: tuyenKhac(h.route) })); return () => dlt.hoanTacDoiLoTrinh(P.admin, h.cy, r.dao); },
    'Duyệt đề xuất đổi lộ trình': (h) => {
      const id = Number(chay(`INSERT INTO yeu_cau_duyet (loai, phan_loai, doi_tuong_loai, doi_tuong_id, hoc_vien_id, nguoi_xin, trang_thai, du_lieu, tao_luc) VALUES ('sua_thong_tin', 'hoc_vien', 'student:lo-trinh', ?, ?, ?, 'cho', ?, ?)`, h.sid, h.sid, gvbm.userId,
        JSON.stringify({ truong: 'lo-trinh', cu: h.route, moi: tuyenKhac(h.route) }), utc(N0, '08:00')).lastInsertRowid);
      xong(yeuCau.duyetYeuCau(P.admin, id, {})); return () => yeuCau.huyQuyetDinh(P.admin, id); },
    'Xếp nhiều HV': (h) => { const r = xong(kh.xepHangLoat(P.admin, { classId: h.lop, attemptNo: 2, studentIds: [h.sid], tuan: Object.fromEntries(KN.map((k) => [k, pid(addDays(one(CO_LICH.replace('ORDER BY', 'AND a.attempt_no = 2 ORDER BY'), h.cy).w, 7))])), force: true }));
      return () => htl.hoanTacXep(P.admin, r.dao); },
  };
  for (const [ten, lam] of Object.entries(DUONG)) for (const lech of [false, true]) check(`54-1g · ${ten}${lech ? ' (PA có mốc lệch)' : ''}: MT kế đổi tuần thì mốc PA đổi theo; Hoàn tác trả đúng mốc, hạn cũ`, (ten === 'Xếp nhiều HV' ? (fn: () => void) => () => { try { thu(() => o(N0, () => { ky4(); fn(); }))(); } finally { cauHinh.xoaNhoHan(); } } : that)(() => {
    const h = hvTuTao(), id = paMt(h as any, 1, lech ? { followup_due: CN(2), action_due: hanDung(CN(2)) } : {}); xong(0);
    const w2 = () => one(CO_LICH.replace('ORDER BY', 'AND a.attempt_no = 2 ORDER BY'), h.cy)?.w?.slice(0, 10), cu = mocHan(id), wCu = w2();
    const hoan = lam(h); xoaNho();
    assert(w2() !== wCu, `tiền đề: MT2 đổi tuần ${wCu}`); bang(mocHan(id)[0], addDays(w2(), 6), 'mốc theo');
    xong(hoan()); bang([w2(), ...mocHan(id)], [wCu, ...cu], 'Hoàn tác');
  }));
  check('54-1h (N539 ①) · Tạm dừng rồi Quay lại học dời lịch MT: PA đã thôi, mốc và hạn đứng yên; Hoàn tác hai bước trả PA với đúng mốc, hạn cũ', that(() => {
    for (const lech of [false, true]) {
      const h = hvMt({ 1: -1, 2: 5 }), id = paMt(h, 1, lech ? { followup_due: CN(3), action_due: hanDung(CN(3)) } : {}), cu = mocHan(id);
      const sau = W(3);
      xong(thv.doiTrangThai(P.mbManager, h.sid, { status: 'inactive', date: N0, reason: 'Thử D54' }));
      const { setConfig: dat } = { setConfig }; dat('demo_date', sau); xoaNho();
      xong(thv.quayLaiHoc(P.mbManager, h.sid, { cach: 'hoc_tiep' }));
      bang([mocHan(id), one('SELECT c.status AS s FROM case_interventions iv JOIN sos_cases c ON c.id = iv.case_id WHERE iv.id = ?', id).s], [cu, 'done'], `quay lại${lech ? ' (mốc lệch)' : ''}`);
      thv.hoanTacQuayLai(P.mbManager, h.sid); xong(0);
      dat('demo_date', N0); xoaNho(); students.hoanTacTamDung(P.mbManager, h.sid); xong(0);
      bang([mocHan(id), one('SELECT c.status != ? AS mo FROM case_interventions iv JOIN sos_cases c ON c.id = iv.case_id WHERE iv.id = ?', 'done', id).mo], [cu, 1], `Hoàn tác${lech ? ' (mốc lệch)' : ''}`);
    }
  }));
  check('54-1i · Bỏ vắng rồi Hoàn tác: MT sang lại tuần sau, mốc và hạn PA theo đúng', that(() => {
    const h = hvMt({ 1: -1, 2: 0 }), id = paMt(h); xong(abs.baoVang(P.mbManager, h.mt[2], 'reading', 'HV ốm'));
    const cu = mocHan(id), r = xong(att.saveScore(P.mbManager, h.mt[2], 'reading', { noShow: false }));
    assert(mocHan(id)[0] !== cu[0] && r.goVang?.dao, `tiền đề: mốc về tuần cũ, có Hoàn tác: ${JSON.stringify([mocHan(id), r.goVang])}`);
    xong(htd.hoanTacSuaDiem(P.mbManager, r.goVang.dao)); bang(mocHan(id), cu, 'Hoàn tác');
  }));
  check('54-1k · Xoá một kỹ năng làm MT kế sớm lên: mốc theo; Hoàn tác về đủ, kể cả khi Case đã có người bình luận nên phần Case phải giữ', that(() => {
    for (const co of [false, true]) {
      const h = hvMt({ 1: -1, 2: 7 }); xong(kh.luuDot(P.mbManager, { attemptId: h.mt[2], kyNang: [{ skill: 'speaking', periodId: pid(W(9)) }], force: true }));
      const id = paMt(h), cu = mocHan(id), ca = one('SELECT case_id c FROM case_interventions WHERE id = ?', id).c; bang(cu[0], CN(9), 'tiền đề');
      const dao = xong(htl.emCoHoanTac(P.mbManager, true, { attemptId: h.mt[2], chupSos: true }, () => kh.luuDot(P.mbManager, { attemptId: h.mt[2], kyNang: [{ skill: 'speaking', bo: true }] }))).dao;
      bang(mocHan(id)[0], CN(7), 'xoá Speaking');
      if (co) chay(`INSERT INTO viec_binh_luan (loai, ref_id, noi_dung, nguoi_id, tao_luc) VALUES ('case', ?, 'Đã gọi PH', ?, ?)`, ca, gvbm.userId, utc(N0, '23:59'));
      hoanTac(dao); bang(mocHan(id), cu, `Hoàn tác${co ? ' (Case có bình luận)' : ''}`);
    }
  }));

  // ---------------------------------------------------------------- Việc 2 · Chốt Case khi còn PA đang chạy thì qua Head
  const cases: any = await import('../cases/cases.ts');
  const khoiPhuc: any = await import('../platform/khoiPhucRac.ts');
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const { KHOA_TU_DUYET } = await import('../migrate/prDot10Han.ts');
  const HEAD = P.mbManager, GV = P.lrTeacher, KL = 'HV nghe số đúng nhiều hơn', KET = { outcome: 'improved', note: KL };
  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  const that2 = (fn: () => void) => () => { try { tx(() => { fn(); throw CUON; }); } catch (e) { if (e !== CUON) throw e; } finally { xoaNho(); } };
  let soCase = 0;
  const caseGv = (topic = 'listening', p: any = GV) => {
    const sid = hvMt({ 1: 6 }).sid;
    const id = xong(cases.reportIssue(p, { studentId: sid, topic, primaryCode: d.issuesForTopic(topic)[0].code, title: 'Thử D54', summary: 'HV bỏ sót số ở Section 2.', idempotencyKey: `d54-c-${++soCase}` })).id as number;
    return { sid, id };
  };
  const them1Pa = (caseId: number, x: object = {}, p: any = GV) => {
    cases.recordIntervention(p, caseId, { kind: 'self_study', description: 'Tự học nghe chép 15 phút', status: 'started', startedDate: TODAY, ...x }); xong(0);
    return one('SELECT MAX(id) id FROM case_interventions WHERE case_id = ?', caseId).id as number;
  };
  /** PA quy chế đang chạy, mốc hôm qua: lần ghi tới là kết quả cuối. */
  const paCuoi = (caseId: number) => { const id = them1Pa(caseId); chay(`UPDATE case_interventions SET preset = 1, confirmed_at = ?, followup_due = ?, action_due = ?, moc_quy_che = 'one_month' WHERE id = ?`, `${TODAY}T01:00:00.000Z`, addDays(TODAY, -1), addDays(TODAY, -1), id); return id; };
  const ca = (id: number) => one('SELECT * FROM sos_cases WHERE id = ?', id);
  const paCua = (id: number) => all('SELECT id, status, closed_reason FROM case_interventions WHERE case_id = ? ORDER BY id', id).map((r) => [r.status, r.closed_reason]);
  const the = (id: number) => all(`SELECT * FROM yeu_cau_duyet WHERE loai = 'ket_thuc_case' AND doi_tuong_loai = 'sos_case' AND doi_tuong_id = ? ORDER BY id`, id);
  const xin = (id: number, x: object = {}, p: any = GV) => xong(voiXacNhan(() => cases.closeCaseOutcome(p, id, { ...KET, ...x })));
  const ghiCuoi = (paId: number, x: object = {}, p: any = GV) => { xong(cases.updateResult(p, paId, { outcome: 'partial', note: KL, cuoi: { ket: 'ket_thuc' }, ...x }, { boQuaKy: true })); return one('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?', paId).id as number; };
  const haiPa = () => { const c = caseGv(); return { ...c, pa: [them1Pa(c.id), them1Pa(c.id)] }; };

  check('54-2a · GV chốt Case còn PA đang chạy: hỏi, rồi một thẻ chờ Head; Case, PA không đổi; bấm hai lần vẫn một thẻ', that2(() => {
    const { id } = haiPa(), truoc = chup(TB.filter((b) => !['yeu_cau_duyet', 'notifications'].includes(b)));
    const e = loiCua(() => cases.closeCaseOutcome(GV, id, KET));
    bang([e?.status, e?.message, e?.details?.canXacNhan, e?.details?.nut, the(id).length], [409, 'Còn 2 PA đang chạy, cần Head duyệt', true, 'Xin chốt Case', 0], 'hộp hỏi');
    const ct = xin(id); xin(id);
    nhuCu(truoc, 'Case, PA không đổi');
    bang(the(id).map((y) => [y.trang_thai, y.nguoi_xin, y.ly_do, JSON.parse(y.du_lieu)]), [['cho', GV.userId, KL, { outcome: 'improved', note: KL, closedOn: TODAY }]], 'một thẻ');
    bang([ct.status !== 'done', ct.yeuCauKetThuc?.id, ct.yeuCauKetThuc?.nguoiXinId], [true, the(id)[0].id, GV.userId], 'trả cho web');
    const khac = loiCua(() => xin(id, { note: 'Kết luận khác hẳn lần trước' }));
    bang([khac?.status, the(id).length, JSON.parse(the(id)[0].du_lieu).note], [409, 1, KL], 'gửi nội dung khác: báo đang chờ, không đè');
    const tin = all('SELECT user_id u, title FROM notifications WHERE dedup_key = ?', `duyet-yt:${the(id)[0].id}`);
    assert(tin.some((x) => x.u === HEAD.userId && /Duyệt chốt Case · /.test(x.title)) && tin.length === new Set(tin.map((x) => x.u)).size, `tin cho Head: ${JSON.stringify(tin)}`);
    const w = caseGv(); them1Pa(w.id);
    bang([loiCua(() => xin(w.id, {}, P.w1Teacher))?.status, the(w.id).length], [403, 0], 'GV không kết thúc được Case: 403, không có thẻ');
    bang([loiCua(() => xin(w.id, { note: 'ngắn' }))?.status, loiCua(() => xin(w.id, { closedOn: addDays(TODAY, 1) }))?.status, the(w.id).length], [400, 400, 0], 'vẫn kiểm như cũ');
  }));

  check('54-2b · Head duyệt: mọi bảng như Head tự khép, nhật ký ghi người xin; GV, Head chi nhánh khác không duyệt được', that2(() => {
    const { id, pa } = haiPa();
    const doiPaThe = () => all(`SELECT * FROM yeu_cau_duyet WHERE loai != 'ket_thuc_case' ORDER BY id`).map((r) => JSON.stringify({ ...r, xu_ly_luc: null }));
    const BO = ['updated_at', 'outcome_at', 'created_at', '__r', 'id', 'luc', 'tao_luc'];
    const anh = () => JSON.stringify([...chup(TB.filter((b) => !['yeu_cau_duyet', 'notifications'].includes(b)))].map(([b, ds]) => [b, ds.map((x) => { const r = JSON.parse(x); for (const k of BO) delete r[k]; return r; })]).concat([['the', doiPaThe()]]));
    xong(cases.updateResult(GV, pa[1], { decision: 'xin_ket_thuc', outcome: 'worse', note: KL, decisionNote: 'HV đổi lịch, ngừng PA này.' }, { boQuaKy: true }));
    const LUI = new Error('lùi'); let a = '';
    try { tx(() => { xin(id, {}, HEAD); a = anh(); throw LUI; }); } catch (e) { if (e !== LUI) throw e; } xoaNho();
    bang(ca(id).status !== 'done', true, 'tiền đề');
    xin(id); const y = the(id)[0].id;
    bang([loiCua(() => yeuCau.duyetYeuCau(GV, y))?.status, loiCua(() => yeuCau.duyetYeuCau(P.cpManager, y))?.status, ca(id).status !== 'done'], [403, 403, true], 'không đủ quyền');
    const kq = xong(yeuCau.duyetYeuCau(HEAD, y));
    bang([ca(id).status, ca(id).outcome, ca(id).outcome_by, ca(id).closed_at, paCua(id), the(id)[0].trang_thai, kq.coTheHuy],
      ['done', 'improved', HEAD.userId, TODAY, [['cancelled', 'case_hoan_thanh'], ['cancelled', 'case_hoan_thanh']], 'duyet', true], 'duyệt');
    assert(anh() === a, 'mọi bảng như Head tự khép');
    bang(JSON.parse(one(`SELECT after_json a FROM audit_logs WHERE action = 'case.outcome' AND entity_id = ? ORDER BY id DESC LIMIT 1`, id).a).nguoiXin, GV.userId, 'nhật ký ghi người xin');
  }));

  check('54-2c · Từ chối, rút, Hoàn tác rút: Case, PA không đổi gì', that2(() => {
    const ngoai = TB.filter((b) => !['yeu_cau_duyet', 'notifications'].includes(b));
    const a = haiPa(); xin(a.id); let truoc = chup(ngoai);
    xong(yeuCau.tuChoiYeuCau(HEAD, the(a.id)[0].id, 'Chạy thêm một kỳ nữa')); nhuCu(truoc, 'từ chối'); bang(the(a.id)[0].trang_thai, 'tu_choi', 'từ chối');
    xin(a.id); bang(the(a.id).map((y) => y.trang_thai), ['tu_choi', 'cho'], 'gửi lại sau khi bị từ chối');
    const y = the(a.id)[1].id;
    bang(loiCua(() => yeuCau.rutYeuCau(P.w1Teacher, y))?.status, 403, 'người khác không rút được');
    xong(yeuCau.rutYeuCau(GV, y)); nhuCu(truoc, 'rút'); bang(the(a.id)[1].trang_thai, 'tu_dong', 'rút');
    xong(yeuCau.boRutYeuCau(GV, y)); nhuCu(truoc, 'hoàn tác rút'); bang(the(a.id)[1].trang_thai, 'cho', 'hoàn tác rút');
    bang(loiCua(() => yeuCau.rutYeuCau(GV, y)), null, 'rút lại được'); xong(0);
    truoc = chup(ngoai); xin(a.id); nhuCu(truoc, 'gửi lại sau rút');
  }));

  check('54-2d · Huỷ quyết định trả đủ Case, PA, thẻ của PA, tin; Hoàn tác huỷ thì khép lại; Mở lại Case rồi thì nói rõ', that2(() => {
    const { id, pa } = haiPa();
    xong(cases.updateResult(GV, pa[1], { decision: 'xin_ket_thuc', outcome: 'worse', note: KL, decisionNote: 'HV đổi lịch, ngừng PA này.' }, { boQuaKy: true }));
    yeuCau.taoYeuCau(conn, { loai: 'khong_theo_doi', doiTuongLoai: 'sos_case', doiTuongId: id, hocVienId: ca(id).student_id, nguoiXin: GV.userId, lyDo: 'HV chuyển trường', duLieu: { reasonCode: 'other' } });
    xin(id); const y = the(id)[0].id, truoc = chup();
    xong(yeuCau.duyetYeuCau(HEAD, y));
    chay(`UPDATE moc_he_thong SET luc = NULL WHERE khoa = 'quet:yeu-cau'`); xoaNho(); yeuCau.quetYeuCau(); xong(0);   // ngoài đời lượt quét chạy ở lần đọc kế
    const duyet = chup();
    bang(all(`SELECT trang_thai t FROM yeu_cau_duyet WHERE doi_tuong_loai = 'intervention' AND doi_tuong_id = ?`, pa[1]).map((r) => r.t), ['tu_dong'], 'thẻ của PA đóng theo');
    xong(yeuCau.huyQuyetDinh(HEAD, y));
    bang(one('SELECT loi_tu_duyet l FROM yeu_cau_duyet WHERE id = ?', y).l, d.HEAD_DA_HUY, 'không tự duyệt lại'); chay('UPDATE yeu_cau_duyet SET loi_tu_duyet = NULL WHERE id = ?', y);
    nhuCu(truoc, 'huỷ quyết định');
    chay('UPDATE yeu_cau_duyet SET loi_tu_duyet = ? WHERE id = ?', d.HEAD_DA_HUY, y);
    xong(yeuCau.boHuyQuyetDinh(HEAD, y)); nhuCu(duyet, 'hoàn tác huỷ');
    xong(cases.moLaiCase(HEAD, id));
    bang([paCua(id).map((r) => r[0]), all(`SELECT trang_thai t FROM yeu_cau_duyet WHERE doi_tuong_loai = 'intervention' AND doi_tuong_id = ?`, pa[1]).map((r) => r.t)], [['started', 'started'], ['cho']], 'Mở lại Case sau khi duyệt trả PA, thẻ');
    const e = loiCua(() => yeuCau.huyQuyetDinh(HEAD, y));
    assert(e?.status === 409 && /Case đã được mở lại/.test(e.message), `Case đã mở lại: ${e?.message}`);
  }));

  check('54-2k · Head duyệt "Không cần theo dõi" lúc thẻ Chốt Case đang chờ: thẻ đóng ngay; Huỷ quyết định trả lại', that2(() => {
    const { id } = haiPa(); xin(id);
    const k = yeuCau.taoYeuCau(conn, { loai: 'khong_theo_doi', doiTuongLoai: 'sos_case', doiTuongId: id, hocVienId: ca(id).student_id, nguoiXin: GV.userId, lyDo: 'HV chuyển trường', duLieu: { reasonCode: 'other' } });
    xong(yeuCau.duyetYeuCau(HEAD, k)); bang([ca(id).status, the(id)[0].trang_thai], ['done', 'tu_dong'], 'duyệt');
    xong(yeuCau.huyQuyetDinh(HEAD, k)); bang([ca(id).status !== 'done', the(id)[0].trang_thai, paCua(id).map((r) => r[0])], [true, 'cho', ['started', 'started']], 'huỷ');
  }));

  check('54-2e · Quá hạn thì tự làm theo người gửi; Huỷ quyết định sau đó thẻ chờ Head, không tự duyệt lại', that2(() => {
    const { id } = haiPa(); xin(id); const y = the(id)[0].id;
    const quet = () => { chay(`UPDATE moc_he_thong SET luc = NULL WHERE khoa = 'quet:yeu-cau'`); xoaNho(); yeuCau.quetYeuCau(); xong(0); };
    chay(`UPDATE yeu_cau_duyet SET han_duyet = NULL WHERE trang_thai = 'cho' AND id != ?`, y); chay('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?', addDays(TODAY, -1), y);
    chay(`INSERT INTO demo_config (key, value) VALUES ('${KHOA_TU_DUYET}', '2020-01-01') ON CONFLICT(key) DO UPDATE SET value = excluded.value`); quet();
    bang([ca(id).status, the(id)[0].trang_thai, the(id)[0].tra_loi, ca(id).outcome_by, paCua(id).map((r) => r[1])], ['done', 'duyet', d.LY_DO_TU_DUYET, null, ['case_hoan_thanh', 'case_hoan_thanh']], 'quá hạn');
    xong(yeuCau.huyQuyetDinh(HEAD, y)); quet();
    bang([ca(id).status !== 'done', the(id)[0].trang_thai, paCua(id).map((r) => r[0])], [true, 'cho', ['started', 'started']], 'huỷ rồi quét lại');
  }));

  check('54-2f · Không chặn: không còn PA đang chạy, PA chờ duyệt chưa chạy, Head; Case khép đường khác thì thẻ tự đóng, mở lại thì thẻ chờ với hạn mới', that2(() => {
    const a = caseGv(); xin(a.id); bang([ca(a.id).status, the(a.id).length], ['done', 0], 'Case không PA');
    const b = caseGv(); them1Pa(b.id, { kind: 'other_proposal', ghiRoKhac: 'Gặp tâm lý', description: 'Gặp chuyên viên hai buổi' });
    bang(paCua(b.id).map((r) => r[0]), ['planned'], 'tiền đề: PA chờ duyệt'); xin(b.id); bang([ca(b.id).status, the(b.id).length], ['done', 0], 'PA chờ duyệt');
    const c = haiPa(); xin(c.id, {}, HEAD); bang([ca(c.id).status, the(c.id).length], ['done', 0], 'Head');
    const e = haiPa(); xin(e.id); const y = the(e.id)[0].id;
    chay('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?', addDays(TODAY, -2), y);
    chay(`INSERT INTO demo_config (key, value) VALUES ('${KHOA_TU_DUYET}', '2020-01-01') ON CONFLICT(key) DO UPDATE SET value = excluded.value`);
    xin(e.id, {}, HEAD); bang([ca(e.id).status, the(e.id)[0].trang_thai], ['done', 'tu_dong'], 'Head tự khép: thẻ đóng');
    xong(cases.moLaiCase(HEAD, e.id));
    bang([the(e.id)[0].trang_thai, the(e.id)[0].han_duyet >= TODAY, paCua(e.id).map((r) => r[0])], ['cho', true, ['started', 'started']], 'mở lại');
    /* PA khép hết trong lúc chờ, GV rút rồi hoàn thành thẳng. */
    chay(`UPDATE case_interventions SET status = 'completed', closed_reason = 'done' WHERE case_id = ?`, e.id); xoaNho();
    xong(yeuCau.rutYeuCau(GV, y)); xin(e.id); bang([ca(e.id).status, the(e.id).length], ['done', 1], 'hết PA chạy');
  }));

  check('54-2g · Xoá Case rồi Khôi phục: thẻ về chờ, hạn mới nếu đã qua', that2(() => {
    const { id } = haiPa(); xin(id); const truoc = chup(TB.filter((b) => b !== 'thung_rac'));
    const r = xong(cases.xoaCase(HEAD, id));
    bang(the(id).map((y) => y.trang_thai), ['tu_dong'], 'xoá: thẻ đóng');
    xong(khoiPhuc.khoiPhucRac(HEAD, r.thungRacId)); nhuCu(truoc, 'khôi phục');
  }));

  check('54-2h · Kết quả cuối kèm Chốt Case: một PA thì khép ngay; còn PA khác chạy thì kết quả lưu, Case chờ Head; Hoàn tác trả đủ', that2(() => {
    const m = caseGv(), p1 = paCuoi(m.id); ghiCuoi(p1); bang([ca(m.id).status, the(m.id).length], ['done', 0], 'một PA');
    const c = caseGv(), k1 = paCuoi(c.id); them1Pa(c.id);
    const bo = (x: Map<string, string[]>) => { x.set('case_interventions', x.get('case_interventions')!.map((r) => JSON.stringify({ ...JSON.parse(r), updated_at: null, nhap_ket_qua: null }))); x.set('sos_cases', x.get('sos_cases')!.map((r) => JSON.stringify({ ...JSON.parse(r), updated_at: null }))); return x; };
    const truoc = bo(chup()), f = ghiCuoi(k1);
    bang([ca(c.id).status !== 'done', paCua(c.id), the(c.id).map((y) => [y.trang_thai, JSON.parse(y.du_lieu)])],
      [true, [['completed', 'het_moc'], ['started', null]], [['cho', { outcome: 'improved', note: KL, closedOn: TODAY, followupId: f }]]], 'hai PA');
    bang(cases.moSuaKetQua(GV, f).giaTri.cuoi, { ket: 'ket_thuc', muc: 'improved' }, 'form Sửa điền sẵn');
    assert(/Chờ duyệt/.test(loiCua(() => cases.xoaKetQuaPa(HEAD, f))?.message ?? ''), 'xoá kết quả khi thẻ còn chờ: rút trước');
    xong(cases.hoanTacKetQua(GV, f));
    const sau = bo(chup()); for (const [b, cu] of truoc) { const n = sau.get(b)!; assert(JSON.stringify(cu) === JSON.stringify(n), `hoàn tác: ${b} còn khác\n${n.filter((x) => !cu.includes(x)).slice(0, 3).join('\n')}\n− ${cu.filter((x) => !n.includes(x)).slice(0, 3).join('\n')}`); }
    /* Head duyệt rồi: đổi lựa chọn, hoàn tác thì hỏi mở lại Case như Case đã hoàn thành. */
    const f2 = ghiCuoi(k1); xong(yeuCau.duyetYeuCau(HEAD, the(c.id)[0].id)); bang([ca(c.id).status, paCua(c.id)], ['done', [['completed', 'het_moc'], ['cancelled', 'case_hoan_thanh']]], 'duyệt');
    bang(loiCua(() => cases.hoanTacKetQua(GV, f2))?.details?.canXacNhan, true, 'hỏi mở lại');
    xong(voiXacNhan(() => cases.hoanTacKetQua(GV, f2)));
    bang([ca(c.id).status !== 'done', paCua(c.id).map((r) => r[0]), the(c.id).filter((y) => y.trang_thai === 'cho').length], [true, ['started', 'started'], 0], 'mở lại rồi hoàn tác');
    /* Head duyệt rồi Huỷ quyết định: hoàn tác lần ghi thì thẻ nó gửi cũng đóng, không để Head duyệt một kết quả đã mất. */
    const f3 = ghiCuoi(k1), y3 = the(c.id).at(-1).id; xong(yeuCau.duyetYeuCau(HEAD, y3)); xong(yeuCau.huyQuyetDinh(HEAD, y3)); bang(the(c.id).at(-1).trang_thai, 'cho', 'tiền đề');
    xong(cases.hoanTacKetQua(GV, f3)); bang([the(c.id).at(-1).trang_thai, paCua(c.id).map((r) => r[0])], ['tu_dong', ['started', 'started']], 'huỷ quyết định rồi hoàn tác');
  }));

  check('54-2i · Sửa kết quả cuối đang chờ Head: đổi chữ, đổi mức thì thẻ theo; sang Tiếp tục theo dõi thì thẻ mất; Hoàn tác lần sửa trả thẻ cũ; sửa để lách không được', that2(() => {
    const c = caseGv(), k1 = paCuoi(c.id); them1Pa(c.id);
    let f = ghiCuoi(k1); const y0 = the(c.id)[0].id;
    const sua = (x: object) => { xong(cases.suaKetQua(GV, f, { outcome: 'partial', note: KL, cuoi: { ket: 'ket_thuc' }, ...x })); f = one('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?', k1).id; };
    const duLieu = () => the(c.id).filter((y) => y.trang_thai === 'cho').map((y) => { const x = JSON.parse(y.du_lieu); return [x.outcome, x.note, x.followupId === f, y.ly_do]; });
    sua({ note: 'HV nghe số đúng gần hết' }); bang([duLieu(), the(c.id)[0].id], [[['improved', 'HV nghe số đúng gần hết', true, 'HV nghe số đúng gần hết']], y0], 'đổi chữ');
    sua({ note: KL, outcome: 'improved' }); bang([duLieu(), ca(c.id).status !== 'done'], [[['much_better', KL, true, KL]], true], 'đổi mức: vẫn một thẻ chờ');
    sua({ outcome: 'improved', cuoi: { ket: 'theo_doi', moTa: 'Nghe được số, còn sót tên riêng ở Section 2.', paMoi: { kind: 'tutor', description: 'Học Tutor hai buổi mỗi tuần' } } });
    bang([duLieu(), paCua(c.id).map((r) => r[0])], [[], ['completed', 'started', 'started']], 'sang Tiếp tục theo dõi');
    xong(cases.hoanTacSuaKetQua(GV, k1)); f = one('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?', k1).id;
    bang([duLieu(), paCua(c.id).map((r) => r[0])], [[['much_better', KL, true, KL]], ['completed', 'started']], 'hoàn tác lần sửa');
    /* GVCN đã xin trước: lần ghi cuối chọn Chốt Case giữ thẻ đó; hoàn tác lần ghi không đụng thẻ. */
    const g = caseGv(), k2 = paCuoi(g.id); them1Pa(g.id); xin(g.id, { note: 'Xin kết thúc từ khối Kết luận' }); const cu = JSON.stringify(the(g.id));
    const f3 = ghiCuoi(k2); bang(JSON.stringify(the(g.id)), cu, 'thẻ có trước giữ nguyên'); xong(cases.hoanTacKetQua(GV, f3)); bang(JSON.stringify(the(g.id)), cu, 'hoàn tác không đụng thẻ có trước');
  }));

  check('54-2j · Thẻ Chốt Case ở Chờ duyệt: tên, kết quả, kết luận, hệ quả; bản Anh đủ', that2(() => {
    const { id } = haiPa(); xin(id);
    const t2 = yeuCau.hopChoDuyet(HEAD, {}).the.find((x: any) => x.id === the(id)[0].id), chu = JSON.stringify(t2);
    assert(/^Chốt Case · /.test(t2.tieuDe) && chu.includes(KL) && chu.includes('Tiến bộ một phần') && t2.neuDuyet === '2 PA đang chạy sẽ dừng, Case hoàn thành', chu);
    xong(yeuCau.tuChoiYeuCau(HEAD, t2.id, 'Chạy thêm một kỳ nữa'));
  }));
}
