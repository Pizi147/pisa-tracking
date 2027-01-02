/**
 * PHÉP KIỂM sửa việc ĐÃ XONG (chủ SP 09/12 trưa, PTA #2816 #2817):
 *  · bỏ hoàn thành = về đang làm — hạn còn thì giữ, đã qua → hôm nay + 3 (cột hạn + lịch sử hạn);
 *  · sửa việc đã xong / bỏ hoàn thành → chuông người theo dõi + người giữ việc (trừ người sửa) "A đã sửa … · việc";
 *    cùng người cùng việc trong khung 30 phút → MỘT chuông (cập nhật chữ, về chưa đọc); việc đang làm thì không chuông "sửa".
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrSuaViecXongTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays } = t as any;
  const gv: any = await import('../worklist/giaoViec.ts');
  const ht: any = await import('../worklist/hoanThanh.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const vx: any = await import('../phanTich/viecDaXong.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nSửa việc đã xong: bỏ hoàn thành dời hạn đã qua, chuông "A đã sửa … · việc" gộp 30 phút');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const CN_EM = `COALESCE((SELECT c.branch_id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = s.id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1), s.branch_id)`;
  const baoPhMo = () => get(`SELECT v.id FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND s.archived_at IS NULL AND v.tra_lai_id IS NULL
    AND ${CN_EM} = ? ORDER BY v.id LIMIT 1`, MB)?.id as number;
  /* Người theo dõi: GV đang có vai ở MB (khác Admin). */
  const nguoiMb = () => get(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
    WHERE ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL AND ur.branch_id = ? AND r.key = 'teacher' AND ur.user_id != ? ORDER BY ur.user_id LIMIT 1`, MB, P.admin.userId).id as number;
  const chuongSua = (loai: string, id: number, uid: number) => all(`SELECT title, read_at FROM notifications WHERE user_id = ? AND dedup_key GLOB ?`, uid, `gv:${loai}:${id}:sua:*`);
  const xongVoiKq = (id: number) => {
    ht.suaKhoiChu(P.admin, 'bao_ph', id, { khoi: 'ket_qua', noiDung: 'Đã gọi mẹ HV, mẹ hứa nhắc HV nộp bài.', noiDungCu: gv.xemGiaoViec(P.admin, 'bao_ph', id).ketQua?.noiDung ?? null });
    ht.hoanThanhViec(P.admin, 'bao_ph', id, { xong: true });
  };

  check('SVX-1 · bỏ hoàn thành: hạn đã qua → hôm nay + 3 (+ lịch sử hạn) · chuông "A đã mở lại" (N273 c16) cho người phụ trách (N273 c3)', () => thu(() => {
    const id = baoPhMo();
    assert(id, 'seed: cần việc Trao đổi với PH mở ở MB');
    const td = nguoiMb();
    conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?').run(td, id);   // N273 c3: chuông sửa / mở lại chỉ người phụ trách (người theo dõi không)
    xongVoiKq(id);
    conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ?').run(addDays(TODAY, -5), id);
    const k = ht.hoanThanhViec(P.admin, 'bao_ph', id, { xong: false });
    assert(k.hoanThanh.xong === false && k.mo, 'bỏ hoàn thành không về đang làm');
    const han = get('SELECT han_chon FROM viec_bao_ph WHERE id = ?', id).han_chon;
    assert(han === addDays(TODAY, 3), `hạn đã qua chưa dời về hôm nay + 3: ${han}`);
    assert(k.han === han && k.hanChon === han, `panel không nhận hạn mới: ${k.han}`);
    assert(get(`SELECT 1 c FROM viec_han_lan WHERE loai = 'bao_ph' AND viec_id = ? AND han_moi = ?`, id, addDays(TODAY, 3)), 'thiếu lịch sử hạn');
    const c = chuongSua('bao_ph', id, td);
    assert(c.length === 1 && c[0].title.startsWith(`${P.admin.fullName} đã mở lại · `), `chuông bỏ hoàn thành: ${JSON.stringify(c)}`);
    assert(chuongSua('bao_ph', id, P.admin.userId).length === 0, 'người sửa nhận chuông của chính mình');
  }));

  check('SVX-2 · bỏ hoàn thành: hạn còn thì giữ nguyên', () => thu(() => {
    const id = baoPhMo();
    xongVoiKq(id);
    const con = addDays(TODAY, 6);
    conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ?').run(con, id);
    ht.hoanThanhViec(P.admin, 'bao_ph', id, { xong: false });
    assert(get('SELECT han_chon FROM viec_bao_ph WHERE id = ?', id).han_chon === con, 'hạn còn bị đổi');
  }));

  check('SVX-3 · sửa Kết quả việc đã xong → chuông; sửa lần hai trong 30 phút gộp MỘT chuông (chữ mới, về chưa đọc); việc đang làm không chuông "sửa"', () => thu(() => {
    const id = baoPhMo();
    const td = nguoiMb();
    conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?').run(td, id);   // N273 c3: chuông sửa chỉ người phụ trách
    ht.suaKhoiChu(P.admin, 'bao_ph', id, { khoi: 'ket_qua', noiDung: 'Ghi dở lúc đang làm.', noiDungCu: gv.xemGiaoViec(P.admin, 'bao_ph', id).ketQua?.noiDung ?? null });
    assert(chuongSua('bao_ph', id, td).length === 0, 'việc đang làm mà có chuông "sửa"');
    ht.hoanThanhViec(P.admin, 'bao_ph', id, { xong: true });
    ht.suaKhoiChu(P.admin, 'bao_ph', id, { khoi: 'ket_qua', noiDung: 'Sửa sau khi xong lần một.', noiDungCu: 'Ghi dở lúc đang làm.' });
    let c = chuongSua('bao_ph', id, td);
    assert(c.length === 1 && c[0].title.startsWith(`${P.admin.fullName} đã sửa kết quả · `), `chuông sửa kết quả: ${JSON.stringify(c)}`);
    conn.prepare(`UPDATE notifications SET read_at = ? WHERE user_id = ? AND dedup_key GLOB ?`).run(TODAY, td, `gv:bao_ph:${id}:sua:*`);
    gv.suaMoTa(P.admin, 'bao_ph', id, { moTa: 'Mô tả sửa sau khi xong.', moTaCu: gv.xemGiaoViec(P.admin, 'bao_ph', id).moTa?.noiDung ?? null });
    c = chuongSua('bao_ph', id, td);
    /* S8 (PTA 09/12): chuông gộp giữ đủ việc đã làm trong khung, không đè chữ cũ; lặp lại một việc không ghi hai lần. */
    /* N637 (Đợt 96): mô tả có tin riêng, không gộp vào tin sửa kết quả. */
    assert(c.length === 1 && c[0].title.startsWith(`${P.admin.fullName} đã sửa kết quả · `) && c[0].read_at !== null, `sửa mô tả đụng tin sửa kết quả: ${JSON.stringify(c)}`);
    assert(get(`SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND dedup_key GLOB ?`, td, `gv:bao_ph:${id}:doi:*`).n === 1, 'sửa mô tả: một tin');
    ht.suaKhoiChu(P.admin, 'bao_ph', id, { khoi: 'ket_qua', noiDung: 'Sửa lần ba.', noiDungCu: 'Sửa sau khi xong lần một.' });
    c = chuongSua('bao_ph', id, td);
    assert(c.length === 1 && c[0].title.startsWith(`${P.admin.fullName} đã sửa kết quả · `) && c[0].read_at === null, `lần sửa thứ hai không gộp / không về chưa đọc / lặp "sửa kết quả" ghi hai lần: ${JSON.stringify(c)}`);
  }));

  check('SVX-5 · việc đã xong sửa như lúc đang làm (chủ SP 09/12 chiều): Theo dõi · Hạn · Phụ trách — việc vẫn xong, báo đổi; việc đã bỏ thì không', () => thu(() => {
    const id = baoPhMo();
    xongVoiKq(id);
    const k = gv.xemGiaoViec(P.admin, 'bao_ph', id);
    assert(!k.mo && k.coTheSuaTheoDoi && k.coTheSuaHan && k.coTheDoiNguoi, `cờ việc đã xong: ${JSON.stringify({ mo: k.mo, td: k.coTheSuaTheoDoi, han: k.coTheSuaHan, nguoi: k.coTheDoiNguoi })}`);
    const td = nguoiMb();
    const k2 = gv.themTheoDoi(P.admin, 'bao_ph', id, { userIds: [td] });
    assert(k2.theoDoi.some((x: any) => x.id === td), 'thêm theo dõi việc đã xong không lưu');
    const moi = addDays(TODAY, 9);
    gv.suaHan(P.admin, 'bao_ph', id, { han: moi, hanCu: k.hanChon });
    const r = get('SELECT han_chon, trang_thai FROM viec_bao_ph WHERE id = ?', id);
    assert(r.han_chon === moi && r.trang_thai === 'xong', `sửa hạn việc đã xong: ${JSON.stringify(r)}`);
    const pt = get('SELECT phu_trach_id u FROM viec_bao_ph WHERE id = ?', id).u as number;
    /* N637 (Đợt 96) thay N273 c3 ở các ô hạn, mô tả, người phụ trách: người theo dõi cũng nhận, mỗi lần đổi một tin. */
    const nhanDoi = (u: number) => get(`SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND dedup_key GLOB ?`, u, `gv:bao_ph:${id}:doi:*`).n;
    assert(nhanDoi(td) === 1 && (!pt || pt === P.admin.userId || nhanDoi(pt) === 1) && !chuongSua('bao_ph', id, td).length, 'sửa hạn việc đã xong: một tin báo đổi');
    gv.doiPhuTrach(P.admin, 'bao_ph', id, { userId: td, phuTrachCu: get('SELECT phu_trach_id u FROM viec_bao_ph WHERE id = ?', id).u });
    const r2 = get('SELECT phu_trach_id, trang_thai FROM viec_bao_ph WHERE id = ?', id);
    assert(r2.phu_trach_id === td && r2.trang_thai === 'xong', `đổi phụ trách việc đã xong: ${JSON.stringify(r2)}`);
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo' WHERE id = ?`).run(id);
    let ma = 200; try { gv.suaHan(P.admin, 'bao_ph', id, { han: addDays(TODAY, 12), hanCu: moi }); } catch (e: any) { ma = e?.status ?? 500; }
    assert(ma === 400, `sửa hạn việc đã bỏ: ${ma}`);
    assert(gv.xemGiaoViec(P.admin, 'bao_ph', id).coTheSuaHan === false, 'việc đã bỏ vẫn bật Sửa hạn');
  }));

  check('SVX-4 · việc tay: Hoàn thành rồi về Đang làm — hạn đã qua → hôm nay + 3 · chuông "đã mở lại" (N273 c16)', () => thu(() => {
    const t0 = get(`SELECT id, updated_at, assignee_user_id u FROM tasks WHERE progress NOT IN ('done','stopped') AND kind = 'branch_ops' AND branch_id = ? AND assignee_user_id IS NOT NULL AND assignee_user_id != ? ORDER BY id LIMIT 1`, MB, P.admin.userId);
    assert(t0, 'seed: cần việc Vận hành đang mở ở MB');
    const td = nguoiMb();
    gv.themTheoDoiDong('van_hanh', t0.id, [td], 'tay', P.admin.userId, MB);
    conn.prepare('UPDATE tasks SET due_date = ? WHERE id = ?').run(addDays(TODAY, -4), t0.id);
    mg.updateMgmtTask(P.admin, t0.id, { progress: 'done' });
    mg.updateMgmtTask(P.admin, t0.id, { progress: 'doing' });
    assert(get('SELECT due_date FROM tasks WHERE id = ?', t0.id).due_date === addDays(TODAY, 3), 'hạn việc tay đã qua chưa dời về hôm nay + 3');
    const c = chuongSua('van_hanh', t0.id, t0.u);
    assert(c.length === 1 && c[0].title.startsWith(`${P.admin.fullName} đã mở lại · `), `chuông việc tay: ${JSON.stringify(c)}`);
    assert(!chuongSua('van_hanh', t0.id, td).length, 'người theo dõi không nhận "mở lại" (N273 c3)');
  }));
  check('SVX-6 · dòng "Trao đổi với PH" đã xong mang viecId → bấm mở panel tại chỗ (không sang hồ sơ HV)', () => thu(() => {
    const id = get(`SELECT v.id FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND v.phoi_hop_id IS NULL AND s.archived_at IS NULL AND v.tra_lai_id IS NULL
      AND ${CN_EM} = ? ORDER BY v.id LIMIT 1`, MB)?.id as number;
    assert(id, 'seed: cần việc Trao đổi với PH (không từ Phối hợp SOS) mở ở MB');
    xongVoiKq(id);
    conn.prepare(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_luc) SELECT ?, 'da_bao', ?, ? WHERE NOT EXISTS (SELECT 1 FROM viec_bao_ph_lan WHERE viec_id = ? AND ket_qua = 'da_bao')`).run(id, TODAY, `${TODAY}T03:00:00.000Z`, id);
    const cn = get('SELECT s.branch_id b FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.id = ?', id).b;
    const x = ((vx.viecXongCn({ cns: [cn], khung: 'ft', tu: '2000-01-01', cuoi: '2100-01-01', homNay: TODAY }).get(cn) ?? []) as any[]).find((r) => r.key === `bao-ph:${id}`);
    assert(x && x.group === 'bao_ph_yt' && x.viecId === id, `dòng đã xong: ${JSON.stringify(x && { group: x.group, viecId: x.viecId })}`);
  }));
  check('SVX-7 · việc chính "SOS · HV" tôi Hoàn thành có trong Đã hoàn thành · `khoa=` tra đúng một việc (link chuông / F5 tới việc đã xong)', () => thu(() => {
    const a = get(`SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id WHERE COALESCE(a.kind, 'mock') = 'mock' AND s.archived_at IS NULL ORDER BY a.id LIMIT 1`).id as number;
    conn.prepare(`INSERT INTO viec_sos_cha (attempt_id, xong_luc, xong_boi) VALUES (?1, ?2, ?3) ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = ?2, xong_boi = ?3`).run(a, `${TODAY}T03:00:00.000Z`, P.admin.userId);
    const r = vx.daXongCua(P.admin, { khoa: `sos_cha:${a}` });
    assert(r.ds.length === 1 && r.ds[0].group === 'phoi_hop_sos' && r.ds[0].attemptId === a && r.ds[0].xong === TODAY, `việc chính đã xong: ${JSON.stringify(r.ds)}`);
    assert(vx.daXongCua(P.admin, { khoa: 'sos_cha:999999999' }).ds.length === 0, '`khoa` lạ vẫn trả việc');
    /* Meeting đã xong mang phoiHopId (SOS) / xuLyId (vi phạm, N282) → panel Meeting tại chỗ (không sang hồ sơ HV). */
    const mp = get(`SELECT id, phan, phoi_hop_id, xu_ly_id FROM meeting_phan ORDER BY id LIMIT 1`);
    conn.prepare(`UPDATE meeting_phan SET trang_thai = 'xong', xong_luc = ?, phu_trach_id = ?, han_chon = ? WHERE id = ?`).run(`${TODAY}T03:00:00.000Z`, P.admin.userId, TODAY, mp.id);
    const khoaMp = `${mp.phan === 'xep_lich' ? 'meeting_xep_lich' : 'meeting_ket_qua'}:${mp.id}`;
    const m = vx.daXongCua(P.admin, { khoa: khoaMp }).ds;
    assert(m.length === 1 && (mp.xu_ly_id ? m[0].xuLyId === mp.xu_ly_id : m[0].phoiHopId === mp.phoi_hop_id), `Meeting đã xong thiếu phoiHopId / xuLyId (N282): ${JSON.stringify(m.map((x: any) => ({ key: x.key, ph: x.phoiHopId })))}`);
  }));

  /* S9 PR 1 (PTA chốt 09/12): hạng mục việc chính · GĐCN theo dõi việc giao tay (L04) · Mô tả việc tay = trường `note`. */
  const tc: any = await import('../worklist/tuyenChinh.ts');
  check('S9-1 · hạng mục việc chính: HV mới → Phân công · lộ trình mới → Lộ trình · lớp mới Phân công · chuyển / quay lại / tạm dừng / dừng học → Chuyển lớp', () => {
    const h = tc.HANG_MUC;
    assert(h.hv_moi === 'phan-cong' && h.lo_trinh_moi === 'lo-trinh' && h.lop_moi === 'phan-cong' && h.doi_gv === 'phan-cong', `hạng mục: ${JSON.stringify(h)}`);
    assert(['chuyen_lop', 'quay_lai', 'tam_dung', 'dung_hoc'].every((k) => h[k] === 'chuyen-lop'), `hạng mục Chuyển lớp: ${JSON.stringify(h)}`);
  });
  const gvMb = () => all(`SELECT DISTINCT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
    WHERE ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL AND ur.branch_id = ? AND r.key = 'teacher' AND ur.user_id != ? ORDER BY ur.user_id LIMIT 2`, MB, P.admin.userId).map((r) => r.id as number);
  const lamGdcn = (u: number) => conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', '2099-01-01T00:00:00Z' FROM roles WHERE key = 'branch_director'`).run(u, MB);
  check('S9-2 · việc giao tay: GĐCN chi nhánh người phụ trách vào Theo dõi (không chuông giao), bỏ được như người khác', () => thu(() => {
    const [pt, gd] = gvMb();
    assert(pt && gd, 'seed: cần 2 GV ở MB');
    lamGdcn(gd); xoaNho();
    const v = mg.createMgmtTask(P.admin, { title: 'S9-2 việc tay', branchId: MB, assigneeUserId: pt });
    const td = (x: any) => x.theoDoi.map((y: any) => y.id) as number[];
    assert(td(v).includes(gd) && td(v).includes(P.admin.userId), `GĐCN chưa theo dõi: ${JSON.stringify(v.theoDoi)}`);
    assert(all(`SELECT 1 FROM notifications WHERE user_id = ? AND dedup_key GLOB ?`, gd, `gv:van_hanh:${v.id}:*`).length === 0, 'GĐCN nhận chuông giao việc');
    const sau = mg.editMgmtTask(P.admin, v.id, { theoDoiIds: td(v).filter((u) => u !== gd), phienBan: v.updatedAt });
    assert(!td(sau).includes(gd), `bỏ GĐCN không được: ${JSON.stringify(sau.theoDoi)}`);
    /* GĐCN tự là người phụ trách: không tự theo dõi việc của mình. */
    const v2 = mg.createMgmtTask(P.admin, { title: 'S9-2 GĐCN phụ trách', branchId: MB, assigneeUserId: gd });
    assert(!td(v2).includes(gd), 'GĐCN phụ trách vẫn vào Theo dõi');
  }));
  check('S9-3 · Mô tả việc tay qua API = trường `note` (không phải `description`) — lưu và đọc lại', () => thu(() => {
    const v = mg.createMgmtTask(P.admin, { title: 'S9-3 việc tay', branchId: MB, note: 'Gọi PH trước thứ Sáu' });
    assert(mg.mgmtTaskDetail(P.admin, v.id).note === 'Gọi PH trước thứ Sáu', `note: ${v.note}`);
  }));
  /* PR-10 (K2-02): Hoàn tác NGAY trên toast ≠ Bỏ hoàn thành — về nguyên trạng: hạn giữ nguyên, không chuông "bỏ hoàn thành". Bấm lại nút (không `nhanh`) vẫn như cũ (SVX-1, SVX-4). */
  const sc: any = await import('../yThuc/sosCha.ts');
  check('hoanTacHoanThanhSos · việc chính SOS quá hạn: Hoàn thành rồi Hoàn tác ngay → hạn giữ nguyên, không chuông; bấm "Bỏ hoàn thành" thật vẫn dời hạn + chuông', () => thu(() => {
    const luot = get(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
        JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.branch_id = ?
        LEFT JOIN viec_sos_cha vc ON vc.attempt_id = a.id WHERE vc.xong_luc IS NULL AND COALESCE(a.kind, 'mock') = 'mock' ORDER BY x.attempt_id LIMIT 1`, MB)?.id as number;
    assert(luot, 'seed: cần lượt SOS ở MB, việc chính chưa Hoàn thành');
    const td = nguoiMb();
    sc.themTheoDoiCha(P.admin, luot, { userIds: [td] });
    const qua = addDays(TODAY, -5);
    conn.prepare(`INSERT INTO viec_sos_cha (attempt_id, han_chon) VALUES (?1, ?2) ON CONFLICT(attempt_id) DO UPDATE SET han_chon = ?2`).run(luot, qua);
    xoaNho();
    sc.hoanThanhCha(P.admin, luot, {});
    const c = sc.hoanThanhCha(P.admin, luot, { hoanTac: true, nhanh: true });
    assert(c.trangThai !== 'xong', 'Hoàn tác không mở lại việc chính');
    assert(get('SELECT han_chon FROM viec_sos_cha WHERE attempt_id = ?', luot).han_chon === qua, `Hoàn tác nhanh dời hạn: ${get('SELECT han_chon FROM viec_sos_cha WHERE attempt_id = ?', luot).han_chon}`);
    assert(chuongSua('sos', luot, td).length === 0, `Hoàn tác nhanh gửi chuông: ${JSON.stringify(chuongSua('sos', luot, td))}`);
    sc.hoanThanhCha(P.admin, luot, {});
    sc.hoanThanhCha(P.admin, luot, { hoanTac: true });
    assert(get('SELECT han_chon FROM viec_sos_cha WHERE attempt_id = ?', luot).han_chon === addDays(TODAY, 3), 'Bỏ hoàn thành thật không dời hạn');
    assert(chuongSua('sos', luot, td).length === 1, 'Bỏ hoàn thành thật không chuông');
  }));
  check('hoanTacHoanThanhViec · Trao đổi với PH + việc tay quá hạn: Hoàn tác ngay → hạn giữ nguyên, không chuông "bỏ hoàn thành"', () => thu(() => {
    const id = baoPhMo();
    const td = nguoiMb();
    gv.themTheoDoiDong('bao_ph', id, [td], 'tay', P.admin.userId, MB);
    xongVoiKq(id);
    const qua = addDays(TODAY, -5);
    conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ?').run(qua, id);
    const k = ht.hoanThanhViec(P.admin, 'bao_ph', id, { xong: false, nhanh: true });
    assert(k.mo && k.hoanThanh.xong === false, 'Hoàn tác không về đang làm');
    assert(get('SELECT han_chon FROM viec_bao_ph WHERE id = ?', id).han_chon === qua, 'Hoàn tác nhanh dời hạn Trao đổi với PH');
    assert(chuongSua('bao_ph', id, td).length === 0, `Hoàn tác nhanh gửi chuông: ${JSON.stringify(chuongSua('bao_ph', id, td))}`);
    const t0 = get(`SELECT id FROM tasks WHERE progress NOT IN ('done','stopped') AND kind = 'branch_ops' AND branch_id = ? AND assignee_user_id IS NOT NULL ORDER BY id LIMIT 1`, MB);
    gv.themTheoDoiDong('van_hanh', t0.id, [td], 'tay', P.admin.userId, MB);
    conn.prepare('UPDATE tasks SET due_date = ? WHERE id = ?').run(qua, t0.id);
    mg.updateMgmtTask(P.admin, t0.id, { progress: 'done' });
    const n0 = all('SELECT id FROM notifications WHERE user_id = ?', td).length;
    mg.updateMgmtTask(P.admin, t0.id, { progress: 'doing', nhanh: true });
    assert(get('SELECT due_date FROM tasks WHERE id = ?', t0.id).due_date === qua, 'Hoàn tác nhanh dời hạn việc tay');
    assert(all('SELECT id FROM notifications WHERE user_id = ?', td).length === n0 - 1, 'Hoàn tác nhanh việc tay gửi chuông, hoặc còn tin đã xong');   // Đợt 61 ý 60: tin "đã xong" chưa đọc được thu
  }));
}
