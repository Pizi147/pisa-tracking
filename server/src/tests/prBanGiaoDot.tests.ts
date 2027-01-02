/**
 * PHÉP KIỂM BAN-GIAO-DOT (chủ SP 26/11, ảnh panel "Bàn giao · CP FT 130"): đợt bàn giao mới không kéo theo em đã xác nhận xong ở đợt trước — panel, việc
 * Bàn giao (Công việc), dải hồ sơ lớp cùng một hàm `dotBanGiao`. Mọi ca chạy trong giao dịch cuộn lại.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrBanGiaoDotTests(t: YThucTestKit) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const bg: any = await import('../classes/banGiao.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const dai: any = await import('../classes/daiChuyenLop.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const nn: any = await import('../worklist/nguoiNhan.ts');
  console.log('\nBAN-GIAO-DOT · Đợt bàn giao không kéo HV đợt cũ');

  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];

  // ------------------------------------------------------------------ 1 · hàm thuần
  check('BGD-1 · dotBanGiao gom theo TUẦN CHUYỂN: đợt đã xác nhận hết không hiện; còn chờ thì cả đợt; nhiều đợt chờ cùng hiện; mở thẳng HV đợt cũ → thêm đợt đó; hết chờ → đợt mới nhất', () => {
    const l = (id: number, tuan: string, xn: string | null = null) => ({ id, tuan_bat_dau: tuan, xac_nhan_luc: xn });
    const ids = (ds: any[], chon?: number) => d.dotBanGiao(ds, chon).map((x: any) => x.id).join();
    /* Ảnh chủ SP: em chuyển W3 NOV (đã xác nhận) + 5 em W1 DEC (chưa xác nhận). */
    const anh = [l(1, '2026-11-16', '2026-11-17T02:35:00Z'), ...[2, 3, 4, 5, 6].map((i) => l(i, '2026-11-30'))];
    assert(ids(anh) === '2,3,4,5,6', `ảnh chủ SP: ${ids(anh)}`);
    /* Cùng tuần chuyển, ra lệnh rải nhiều ngày, một em đã xác nhận → vẫn cùng đợt (5/6 — không theo ngày ra lệnh / giờ UTC). */
    assert(ids([...anh, l(7, '2026-11-30', '2026-11-20T01:00:00Z')]) === '2,3,4,5,6,7', 'cùng tuần chuyển đã xác nhận');
    /* "Ngay hôm nay" giữa tuần cùng đợt với Thứ Hai tuần đó. */
    assert(ids([l(1, '2026-12-02'), l(2, '2026-11-30', '2026-11-26T01:00:00Z'), l(3, '2026-11-23', '2026-11-20T01:00:00Z')]) === '1,2', 'chuyển giữa tuần');
    /* Lệnh cũ còn chờ (bị quên) → đợt đó vẫn hiện, không trộn em đã xong của đợt khác. */
    assert(ids([l(1, '2026-10-26'), l(2, '2026-10-26', '2026-10-27T01:00:00Z'), l(3, '2026-11-16', '2026-11-17T01:00:00Z'), l(4, '2026-11-30')]) === '1,2,4', 'nhiều đợt chờ');
    assert(ids(anh, 1) === '1,2,3,4,5,6', 'mở thẳng HV đợt cũ → thêm đúng đợt đó');
    assert(ids([l(1, '2026-11-16', 'x'), l(2, '2026-11-30', 'x'), l(3, '2026-11-30', 'x')]) === '2,3', 'hết chờ → đợt mới nhất');
    assert(d.dotBanGiao([]).length === 0, 'rỗng');
  });

  // ------------------------------------------------------------------ dựng: lớp nguồn + 1 em đợt cũ (đã xác nhận) + 3 em đợt mới
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const TUAN = d.tuanChonDuoc(TODAY) as string[];
  const GV = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 4`, MB).map((r) => loadPrincipal(r.user_id));
  let seq = 0;
  const dung = () => {
    const lop = (kind: string, tuanHienTai: number) => {
      seq += 1;
      const bat = d.mondayOfDate(addDays(TODAY, -7 * (tuanHienTai - 1)));
      return intake.createClass(P.admin, { code: `MB-BGD${seq}`, branchId: MB, kind, isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
    };
    const nguon = lop('FOU', 8); const dich = lop('BE', 1);
    const gan = (l: number, u: number, skill: string | null, core: boolean) => conn.prepare(
      `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-01-01', 'active', ?)`,
    ).run(u, l, skill, core ? 1 : 0, new Date().toISOString());
    gan(nguon, GV[0].userId, null, true); gan(nguon, GV[1].userId, 'listening', false); gan(dich, GV[3].userId, null, true);
    const em = () => {
      seq += 1;
      const now = new Date().toISOString();
      const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
        .run(`PISA-BGD${seq}`, `Hoc vien BGD${seq}`, `hoc vien bgd${seq}`, MB, now).lastInsertRowid);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, nguon, TODAY, now);
      conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', ?, 'active', ?)`).run(sid, TODAY, now);
      return sid;
    };
    const ra = (sids: number[]) => {
      const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: sids.map((studentId) => ({ studentId, huong: 'len_lop', toClassId: dich, tuan: TUAN[0] })) });
      assert(r.ok.length === sids.length, JSON.stringify(r.failed));
      return sids.map((s) => get('SELECT * FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', s).id as number);
    };
    const gvcn = loadPrincipal(GV[0].userId);
    /* Đợt cũ: chuyển hai tuần trước tuần chuyển của đợt mới, đã chuyển, GVCN đã xác nhận. */
    const [cu] = ra([em()]);
    bg.xacNhanBanGiao(gvcn, cu, 'HV chăm, ngại nói trước lớp. Mẹ theo sát.');
    conn.prepare(`UPDATE lenh_chuyen_lop SET ngay_ra_lenh = ?, tuan_bat_dau = ?, trang_thai = 'da_chuyen' WHERE id = ?`).run(addDays(TODAY, -20), addDays(TUAN[0], -14), cu);
    const moi = ra([em(), em(), em()]);
    xoaNho();
    return { nguon, dich, cu, moi, gvcn, gvbm: loadPrincipal(GV[1].userId), gvDich: loadPrincipal(GV[3].userId) };
  };
  const viecGvcn = (x: ReturnType<typeof dung>) => bg.viecBanGiao(x.gvcn.userId).find((v: any) => v.lopId === x.nguon && v.loai === 'gvcn');
  const viecCv = (who: any, lop: number) => ((myWork(who) as any).items ?? []).filter((i: any) => i.group === 'ban_giao' && i.classId === lop);
  const pr = (x: ReturnType<typeof dung>) => ({ phase: 'running', finalWeekStart: null, startWeekStart: get('SELECT start_date FROM classes WHERE id = ?', x.nguon).start_date, totalWeeks: 8 });

  check('N273 c12 (Q2) · HV rời lớp ngay trong tuần vào lớp → lệnh không phiếu (han_gvcn rỗng) dù tích Tạo Bàn giao; khác tuần → có phiếu', () => thu(() => {
    const x = dung();
    const now = new Date().toISOString();
    const emVao = (vao: string) => {
      seq += 1;
      const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
        .run(`PISA-BGD${seq}`, `Hoc vien BGD${seq}`, `hoc vien bgd${seq}`, MB, now).lastInsertRowid);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, x.nguon, vao, now);
      conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', ?, 'active', ?)`).run(sid, vao, now);
      return sid;
    };
    const a = emVao(addDays(TUAN[0], 2)), b = emVao(TODAY);
    const r = lenh.raLenh(P.mbManager, { lopNguonId: x.nguon, boiCanh: 'cuoi-khoa', tuanChung: null,
      dongs: [{ studentId: a, huong: 'len_lop', toClassId: x.dich, tuan: TUAN[0], banGiao: true }, { studentId: b, huong: 'len_lop', toClassId: x.dich, tuan: TUAN[0], banGiao: true }] });
    assert(r.ok.length === 2, JSON.stringify(r.failed));
    const han = (s: number) => get('SELECT han_gvcn FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', s).han_gvcn;
    assert(han(a) === null, `cùng tuần vào lớp → không phiếu: ${han(a)}`);
    assert(han(b) !== null, 'khác tuần → có phiếu');
  }));

  // ------------------------------------------------------------------ 2 · đợt
  check('BGD-2 · HV xác nhận ở đợt trước không vào đợt mới: panel 3 HV · 0/3, việc GVCN "0/3", Công việc, dải hồ sơ lớp cùng số; hồ sơ HV cũ vẫn đọc được phiếu', () => thu(() => {
    const x = dung();
    const ph = bg.phieuBanGiao(x.gvcn, { lopNguonId: x.nguon });
    assert(ph.ds.length === 3 && !ph.ds.some((e: any) => e.lenhId === x.cu), `panel: ${ph.ds.map((e: any) => e.lenhId)}`);
    assert(ph.tong === 3 && ph.daXacNhan === 0, `panel đếm ${ph.daXacNhan}/${ph.tong}`);
    const v = viecGvcn(x);
    assert(v && v.n === ph.tong && v.daXacNhan === ph.daXacNhan, `việc ${v?.daXacNhan}/${v?.n}`);
    const cv = viecCv(x.gvcn, x.nguon);
    assert(cv.length === 1 && cv[0].count === 3 && cv[0].contextLabel.startsWith('→ '), JSON.stringify(cv.map((i: any) => i.contextLabel)));
    const dl = dai.daiLop(x.gvcn, x.nguon, { pr: pr(x), ft: false, ct: 'FOU' });
    assert(dl.banGiao && dl.banGiao.tong === 3 && dl.banGiao.daXacNhan === 0, `dải ${JSON.stringify(dl.banGiao)}`);
    /* Dữ liệu cũ giữ: đọc một phiếu theo lệnh (hồ sơ HV) vẫn ra phiếu đã xác nhận. */
    const motPhieu = bg.phieuBanGiao(x.gvcn, { lenhId: x.cu });
    assert(motPhieu.ds.length === 1 && motPhieu.ds[0].xacNhan, 'hồ sơ HV cũ: phiếu đã xác nhận còn đọc được');
    /* Xác nhận một em đợt mới: vẫn trong đợt, đếm 1/3 ở mọi nơi. */
    bg.xacNhanBanGiao(x.gvcn, x.moi[0], 'HV chăm, ngại nói trước lớp. Mẹ theo sát.');
    xoaNho();
    const ph2 = bg.phieuBanGiao(x.gvcn, { lopNguonId: x.nguon });
    assert(ph2.tong === 3 && ph2.daXacNhan === 1 && viecGvcn(x).daXacNhan === 1 && viecGvcn(x).n === 3, `sau xác nhận ${ph2.daXacNhan}/${ph2.tong}`);
  }));

  check('BGD-3 · phía ĐÍCH: GV lớp chuyển đến vẫn đọc phiếu HV đợt cũ sau khi lớp nguồn ra đợt mới (không 403)', () => thu(() => {
    const x = dung();
    const ph = bg.phieuBanGiao(x.gvDich, { lopNguonId: x.nguon });
    assert(ph.ds.length === 1 && ph.ds[0].lenhId === x.cu && ph.ds[0].xacNhan, `đích: ${ph.ds.map((e: any) => e.lenhId)}`);
  }));

  check('BGD-4 · mở thẳng HV đợt cũ (Sửa phiếu đã xác nhận): panel thêm đúng đợt đó, chia khối theo tuần, đợt mới trên cùng, a/b từng đợt', () => thu(() => {
    const x = dung();
    const ph = bg.phieuBanGiao(x.gvcn, { lopNguonId: x.nguon, chon: x.cu });
    assert(ph.ds.length === 4 && ph.ds.at(-1).lenhId === x.cu && ph.ds[0].dot > ph.ds.at(-1).dot, `thứ tự: ${ph.ds.map((e: any) => e.dot)}`);
    assert(JSON.stringify(ph.dot.map((k: any) => [k.daXacNhan, k.tong])) === '[[0,3],[1,1]]', JSON.stringify(ph.dot));
    assert(ph.ds.find((e: any) => e.lenhId === x.cu).suaDuoc, 'HV đợt cũ: Sửa được');
  }));

  check('BGD-5 · hai đợt còn chờ (lệnh cũ bị quên): cả hai đợt hiện, đếm từng đợt; việc GVCN = panel', () => thu(() => {
    const x = dung();
    conn.prepare('UPDATE lenh_chuyen_lop SET xac_nhan_luc = NULL, tu_dien = NULL WHERE id = ?').run(x.cu);
    xoaNho();
    const ph = bg.phieuBanGiao(x.gvcn, { lopNguonId: x.nguon });
    assert(ph.tong === 4 && ph.dot.length === 2 && ph.dot[0].tong === 3 && ph.dot[1].tong === 1, JSON.stringify(ph.dot));
    const v = viecGvcn(x);
    assert(v.n === 4 && v.daXacNhan === 0, `việc ${v.daXacNhan}/${v.n}`);
  }));

  check('BGD-6 · dải "Đã chuyển ≤ 14 ngày" (hết đợt chờ) = panel mở không chọn HV: chỉ đợt mới nhất', () => thu(() => {
    const x = dung();
    for (const id of x.moi) bg.xacNhanBanGiao(x.gvcn, id, 'HV chăm, ngại nói trước lớp. Mẹ theo sát.');
    conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'da_chuyen', tuan_bat_dau = ? WHERE id IN (${x.moi.join(',')})`).run(addDays(TUAN[0], -7));
    xoaNho();
    const dl = dai.daiLop(x.gvcn, x.nguon, { pr: pr(x), ft: false, ct: 'FOU' });
    const ph = bg.phieuBanGiao(x.gvcn, { lopNguonId: x.nguon });
    assert(!dl.banGiao && dl.daChuyen && dl.daChuyen.tong === 3 && dl.daChuyen.tong === ph.tong && dl.daChuyen.daXacNhan === ph.daXacNhan, `dải ${JSON.stringify(dl.daChuyen)} · panel ${ph.daXacNhan}/${ph.tong}`);
    assert(!viecGvcn(x), 'hết việc GVCN');
  }));

  // ------------------------------------------------------------------ N80 · N83 (chủ SP 28/11 · 30/11): mỗi GVBM một việc riêng; việc ở GV giữ môn lúc ra lệnh
  const { setConfig } = await import('../demoConfig.ts');
  const { tinhViecChiNhanh } = await import('../phanTich/soNghiaVu.ts');
  const datNgay = (n: string) => { setConfig('demo_date', n); xoaNho(); };
  const NX = 'HV chăm, ngại nói trước lớp. Mẹ theo sát.';
  const viecBm = (x: ReturnType<typeof dung>, u = x.gvbm.userId) => bg.viecBanGiao(u).filter((v: any) => v.lopId === x.nguon && v.loai === 'gvbm');
  const soBm = (x: ReturnType<typeof dung>) => tinhViecChiNhanh(MB).filter((r: any) => r.khoa.includes(`ban_giao_mon:${x.nguon}:`));

  check('N80 · từ mốc 01/12/2026, GVCN xác nhận KHÔNG thay phần GVBM: việc GVCN rời, việc GVBM môn L còn (Công việc, panel môn) tới khi GVBM ghi; sổ nghĩa vụ đúng MỘT dòng', () => thu(() => {
    const x = dung();
    try {
      datNgay(bg.MOC_GVBM_SAU_XAC_NHAN);
      /* Lệnh ra quanh mốc (hạn tháng 9 của bộ dựng đã quá 30 ngày → N81 ẩn khỏi Công việc). */
      conn.prepare(`UPDATE lenh_chuyen_lop SET han_gvbm = ?, han_gvcn = ? WHERE id IN (${x.moi.join(',')})`).run(addDays(bg.MOC_GVBM_SAU_XAC_NHAN, 3), addDays(bg.MOC_GVBM_SAU_XAC_NHAN, 5));
      for (const id of x.moi) bg.xacNhanBanGiao(x.gvcn, id, NX);
      xoaNho();
      assert(!viecGvcn(x), 'GVCN xác nhận xong → hết việc GVCN');
      const v = viecBm(x);
      assert(v.length === 1 && v[0].n === 3 && v[0].daGhi === 0, `việc GVBM sau xác nhận: ${JSON.stringify(v)}`);
      assert(viecCv(x.gvbm, x.nguon).length === 1, 'Công việc của GVBM còn MỘT việc Bàn giao');
      const ph = bg.phieuBanGiao(x.gvbm, { lopNguonId: x.nguon, mon: 'listening' });
      assert(ph.ds.length === 3, `panel môn L: ${ph.ds.length} HV`);
      const mo = soBm(x);
      assert(mo.length === 1 && !mo[0].xongLuc && mo[0].nguoi === x.gvbm.userId, `sổ trước khi ghi: ${JSON.stringify(mo)}`);
      for (const id of x.moi) bg.ghiMon(x.gvbm, id, 'listening', 'Nghe ổn, cần luyện thêm bài dài.');
      bg.ghiMon(x.gvbm, x.moi[0], 'listening', 'Nghe ổn, sửa lại câu.');   // sửa câu sau đó không báo lại
      xoaNho();
      assert(!viecBm(x).length && !viecCv(x.gvbm, x.nguon).length, 'ghi đủ → việc GVBM rời');
      /* PTA 30/11: câu GVBM sau xác nhận = "bổ sung" (phiếu GVCN không mở lại). N206 Q5 (PTA 13/12): không tin "Cập nhật bàn giao". */
      assert(x.moi.every((id) => get('SELECT xac_nhan_luc FROM lenh_chuyen_lop WHERE id = ?', id).xac_nhan_luc), 'phiếu vẫn đã xác nhận');
      assert(!all(`SELECT 1 FROM notifications WHERE dedup_key LIKE 'ban_giao_bo_sung:%'`).length, 'còn tin Cập nhật bàn giao');
      const xong = soBm(x);
      assert(xong.length === 1 && !!xong[0].xongLuc && xong[0].nguoi === x.gvbm.userId, `sổ sau khi ghi: ${JSON.stringify(xong)}`);
    } finally { datNgay(TODAY); }
  }));

  check('N80 · trước mốc: GVCN xác nhận → việc GVBM rời như cũ (deploy không bật lại việc của lệnh đã xác nhận)', () => thu(() => {
    const x = dung();
    for (const id of x.moi) bg.xacNhanBanGiao(x.gvcn, id, NX);
    xoaNho();
    assert(!viecBm(x).length && !viecCv(x.gvbm, x.nguon).length, `việc GVBM: ${JSON.stringify(viecBm(x))}`);
  }));

  check('④c (PTA 03/12) · GVCN / Head MỞ LẠI phiếu đã xác nhận: về chưa xác nhận (nhận xét giữ, tự điền đọc sống), việc GVCN hiện lại, việc GVBM KHÔNG sinh lại — cả sau khi xác nhận lại; GVBM / GV lớp đích bị chặn; nhật ký + Hành trình cũ giữ', () => thu(() => {
    const x = dung();
    for (const id of x.moi) bg.xacNhanBanGiao(x.gvcn, id, NX);
    xoaNho();
    assert(!viecGvcn(x) && !viecBm(x).length, 'trước khi mở lại: hết việc GVCN + GVBM');
    const id = x.moi[0];
    const loi = (who: any) => { try { bg.moLaiBanGiao(who, id); return null; } catch (e: any) { return e; } };
    const loiHt = (who: any) => { try { bg.hoanTacMoLaiBanGiao(who, id); return null; } catch (e: any) { return e; } };
    for (const [ten, who] of [['GVBM', x.gvbm], ['GVCN lớp đích', x.gvDich]] as const) { const e = loi(who); assert(e?.status === 403, `${ten}: ${e?.status} ${e?.message}`); }
    bg.moLaiBanGiao(x.gvcn, id);
    xoaNho();
    const r = get('SELECT xac_nhan_luc, xac_nhan_boi, nhan_xet_chung, tu_dien FROM lenh_chuyen_lop WHERE id = ?', id);
    const td = JSON.parse(r.tu_dien);
    assert(!r.xac_nhan_luc && !r.xac_nhan_boi && r.nhan_xet_chung === NX && !!td.xacNhanCu && !td.tuDien, `sau mở lại: ${JSON.stringify(r)}`);
    const v = viecGvcn(x);
    assert(!!v && v.daXacNhan === 2 && v.n === 3, `việc GVCN hiện lại: ${JSON.stringify(v)}`);
    assert(!viecBm(x).length && !viecCv(x.gvbm, x.nguon).length, `không sinh lại việc GVBM: ${JSON.stringify(viecBm(x))}`);
    const em = bg.phieuBanGiao(x.gvcn, { lenhId: id }).ds.find((e: any) => e.lenhId === id);
    assert(!!em && !em.xacNhan && !em.tuDienDaChup && !!em.tuDien && em.nhanXetChung === NX, `phiếu: ${JSON.stringify(em && { xn: em.xacNhan, chup: em.tuDienDaChup, nx: em.nhanXetChung })}`);
    assert(get(`SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'ban_giao.mo_lai' AND before_json LIKE ?`, `%"lenhId":${id}%`).n === 1, 'nhật ký mở lại');
    assert(get('SELECT COUNT(*) AS n FROM journey_events WHERE dedup_key LIKE ?', `ban_giao:${id}:mo_lai:%`).n === 1, 'Hành trình cũ giữ (đổi khoá)');
    /* Rà PTA #2578 ①: bản đã xác nhận giữ nguyên (chụp tự điền + nhận xét) — trong tu_dien.moLai và nhật ký. ②: hạn GVCN không còn quá hạn. */
    const truoc = JSON.parse(td.moLai.tuDien);
    assert(!!truoc.tuDien && td.moLai.nhanXet === NX && td.moLai.xacNhanBoi === x.gvcn.userId, `bản cũ giữ: ${JSON.stringify(td.moLai).slice(0, 200)}`);
    assert(JSON.parse(get(`SELECT before_json FROM audit_logs WHERE action = 'ban_giao.mo_lai' ORDER BY id DESC LIMIT 1`).before_json).tuDien === td.moLai.tuDien, 'nhật ký before có bản chụp');
    assert(get('SELECT han_gvcn FROM lenh_chuyen_lop WHERE id = ?', id).han_gvcn >= d.hanBanGiao(TODAY).gvcn, 'hạn GVCN ≥ hôm nay + hạn bàn giao');
    /* ⑤ Hoàn tác ngắn: chỉ người vừa mở lại; trả đúng bản đã xác nhận + Hành trình. */
    assert(loiHt(P.mbManager)?.status === 403, 'người khác không hoàn tác');
    bg.hoanTacMoLaiBanGiao(x.gvcn, id);
    xoaNho();
    const h = get('SELECT xac_nhan_luc, xac_nhan_boi, tu_dien, nhan_xet_chung FROM lenh_chuyen_lop WHERE id = ?', id);
    assert(h.xac_nhan_luc === td.moLai.xacNhanLuc && h.xac_nhan_boi === x.gvcn.userId && !!JSON.parse(h.tu_dien).tuDien && h.nhan_xet_chung === NX, `hoàn tác: ${JSON.stringify(h).slice(0, 200)}`);
    assert(get('SELECT COUNT(*) AS n FROM journey_events WHERE dedup_key = ?', `ban_giao:${id}`).n === 1, 'hoàn tác: Hành trình về khoá cũ');
    assert(!viecGvcn(x) && loiHt(x.gvcn)?.status === 409, 'hoàn tác: hết việc GVCN; hoàn tác lần hai 409');
    bg.moLaiBanGiao(x.gvcn, id);
    xoaNho();
    assert(loi(x.gvcn)?.status === 409, 'mở lại phiếu chưa xác nhận → 409');
    /* Xác nhận lại: ngày xác nhận đầu giữ → vẫn không việc GVBM; Hành trình ghi sự kiện mới. */
    bg.xacNhanBanGiao(x.gvcn, id, NX);
    xoaNho();
    assert(!viecGvcn(x) && !viecBm(x).length, 'xác nhận lại: hết việc, không việc GVBM');
    assert(!!JSON.parse(get('SELECT tu_dien FROM lenh_chuyen_lop WHERE id = ?', id).tu_dien).xacNhanCu, 'xacNhanCu giữ qua xác nhận lại');
    assert(get('SELECT COUNT(*) AS n FROM journey_events WHERE dedup_key = ?', `ban_giao:${id}`).n === 1, 'Hành trình: sự kiện xác nhận lại');
    /* Head (Quản lý lớp nguồn) mở lại được. */
    bg.moLaiBanGiao(P.mbManager, id);
    assert(!get('SELECT xac_nhan_luc FROM lenh_chuyen_lop WHERE id = ?', id).xac_nhan_luc, 'Head mở lại');
    /* Rà PTA #2578 ③ (N128 ①): HV không còn học → 400, không mở lại. */
    bg.xacNhanBanGiao(x.gvcn, id, NX);
    conn.prepare(`UPDATE students SET status = 'inactive' WHERE id = (SELECT student_id FROM lenh_chuyen_lop WHERE id = ?)`).run(id);
    const e4 = loi(x.gvcn);
    assert(e4?.status === 400 && /không còn học/.test(e4.message) && !!get('SELECT xac_nhan_luc FROM lenh_chuyen_lop WHERE id = ?', id).xac_nhan_luc, `HV tạm dừng: ${e4?.status} ${e4?.message}`);
  }));

  check('N260 (chủ SP 16/12) · GVCN xác nhận → Head CN lớp nguồn nhận chuông; Mở lại thu hồi tin Head, tin gộp ghi "mở lại" (không "bỏ xác nhận"); Hoàn tác Mở lại thu hồi tin "mở lại" + Head nhận lại tin', () => thu(() => {
    const x = dung();
    const id = x.moi[0];
    const head = nn.headCua(get('SELECT branch_id FROM classes WHERE id = ?', x.nguon).branch_id);
    assert(head && head !== x.gvcn.userId, 'tiền đề: lớp có Head khác GVCN');
    const tinXn = () => all('SELECT user_id, title, duong FROM notifications WHERE dedup_key = ?', `ban_giao_xn:${id}`);
    const tinMoLai = () => all(`SELECT title FROM notifications WHERE dedup_key GLOB ? AND title LIKE '%bàn giao%'`, `gv:ban_giao:${x.nguon}:sua:*`);
    bg.xacNhanBanGiao(x.gvcn, id, NX);
    let t = tinXn();
    assert(t.length === 1 && t[0].user_id === head && /đã xác nhận bàn giao/.test(t[0].title) && t[0].duong === `/cong-viec?viec=ban_giao:${x.nguon}`, `tin Head: ${JSON.stringify(t)}`);
    bg.moLaiBanGiao(x.gvcn, id);
    assert(!tinXn().length, 'Mở lại chưa thu hồi tin xác nhận của Head');
    assert(tinMoLai().every((r) => /mở lại bàn giao/.test(r.title) && !/bỏ xác nhận/.test(r.title)), `tin mở lại: ${JSON.stringify(tinMoLai())}`);
    bg.hoanTacMoLaiBanGiao(x.gvcn, id);
    assert(!tinMoLai().some((r) => /mở lại bàn giao/.test(r.title)), `Hoàn tác chưa thu hồi tin mở lại: ${JSON.stringify(tinMoLai())}`);
    t = tinXn();
    assert(t.length === 1 && t[0].user_id === head, `Hoàn tác: Head chưa nhận lại tin: ${JSON.stringify(t)}`);
  }));

  check('N83 · đổi GV L SAU khi ra lệnh (GV cũ còn dạy): việc bàn giao L của các lệnh đó ở GV cũ (ghi được), GV mới không nhận; sổ xong đứng tên GV cũ', () => thu(() => {
    const x = dung();
    const moc = addDays(TODAY, 1);
    const gvMoi = GV[2].userId;
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id = ? AND skill = 'listening' AND status = 'active'`).run(moc, x.nguon, x.gvbm.userId);
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, 'listening', 0, ?, 'active', ?)`)
      .run(gvMoi, x.nguon, moc, new Date().toISOString());
    try {
      datNgay(moc);
      const v = viecBm(x);
      assert(v.length === 1 && v[0].n === 3, `GV cũ phải giữ việc: ${JSON.stringify(v)}`);
      assert(!viecBm(x, gvMoi).length, `GV mới không nhận việc lệnh cũ: ${JSON.stringify(viecBm(x, gvMoi))}`);
      const cu = loadPrincipal(x.gvbm.userId);
      for (const id of x.moi) bg.ghiMon(cu, id, 'listening', 'Nghe ổn, cần luyện thêm bài dài.');
      xoaNho();
      assert(!viecBm(x).length, 'GV cũ ghi đủ → việc rời');
      const xong = soBm(x);
      assert(xong.length === 1 && !!xong[0].xongLuc && xong[0].nguoi === x.gvbm.userId, `sổ: ${JSON.stringify(xong)}`);
    } finally { datNgay(TODAY); }
  }));

  check('N83 · đổi GVCN SAU khi ra lệnh (GVCN cũ còn dạy): phiếu các lệnh đó ở GVCN cũ (việc, panel chỉ lệnh của mình, xác nhận được); GVCN mới chỉ lệnh ra từ ngày nhận lớp', () => thu(() => {
    const x = dung();
    const moc = addDays(TODAY, 1);
    const cnMoi = GV[2].userId;
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id = ? AND is_core = 1 AND status = 'active'`).run(moc, x.nguon, x.gvcn.userId);
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, NULL, 1, ?, 'active', ?)`)
      .run(cnMoi, x.nguon, moc, new Date().toISOString());
    try {
      datNgay(moc);
      const cn = (u: number) => bg.viecBanGiao(u).find((v: any) => v.lopId === x.nguon && v.loai === 'gvcn');
      assert(cn(x.gvcn.userId)?.n === 3, `GVCN cũ giữ phiếu 3 lệnh: ${JSON.stringify(cn(x.gvcn.userId))}`);
      assert(!cn(cnMoi), `GVCN mới không nhận lệnh cũ: ${JSON.stringify(cn(cnMoi))}`);
      /* Lệnh ra SAU ngày đổi → GVCN mới; GVCN cũ không thấy lệnh đó ở việc / panel. */
      const em = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES ('PISA-BGD-N83', 'Hoc vien BGD N83', 'hoc vien bgd n83', ?, 'active', ?)`).run(MB, new Date().toISOString()).lastInsertRowid);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(em, x.nguon, TODAY, new Date().toISOString());
      conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', ?, 'active', ?)`).run(em, TODAY, new Date().toISOString());
      const r = lenh.raLenh(P.mbManager, { lopNguonId: x.nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [{ studentId: em, huong: 'len_lop', toClassId: x.dich, tuan: TUAN[0] }] });
      assert(r.ok.length === 1, JSON.stringify(r.failed));
      const moi = get('SELECT id, ngay_ra_lenh FROM lenh_chuyen_lop WHERE student_id = ?', em);
      assert(moi.ngay_ra_lenh === moc, `ngày ra lệnh = ngày nghiệp vụ: ${moi.ngay_ra_lenh}`);
      xoaNho();
      assert(cn(cnMoi)?.n === 1 && cn(x.gvcn.userId)?.n === 3, `chia phiếu: mới ${cn(cnMoi)?.n} · cũ ${cn(x.gvcn.userId)?.n}`);
      const cu = loadPrincipal(x.gvcn.userId);
      const ph = bg.phieuBanGiao(cu, { lopNguonId: x.nguon });
      assert(ph.ds.length === 3 && !ph.ds.some((e: any) => e.lenhId === moi.id), `panel GVCN cũ: ${ph.ds.map((e: any) => e.lenhId)}`);
      bg.xacNhanBanGiao(cu, x.moi[0], NX);
      assert(!!get('SELECT xac_nhan_luc FROM lenh_chuyen_lop WHERE id = ?', x.moi[0]).xac_nhan_luc, 'GVCN cũ xác nhận được lệnh của mình');
      let loi: any = null;
      try { bg.xacNhanBanGiao(cu, moi.id, NX); } catch (e) { loi = e; }
      assert(loi?.status === 403, `GVCN cũ xác nhận lệnh của GVCN mới phải 403: ${loi?.status}`);
    } finally { datNgay(TODAY); }
  }));
  // ------------------------------------------------------------------ L05 c7 (PTA chốt 09/12): ✕ từng môn khỏi bàn giao của một em
  check('L05c7 · ✕ môn: GVCN / QL bỏ được, GVBM 403; việc GVBM bớt đúng em, hết em thì hết việc, Khôi phục thì hiện lại; phiếu đã xác nhận vẫn ✕ (đếm lại "GVBM chưa bàn giao"); nhật ký; không chuông', () => thu(() => {
    const x = dung();
    try {
      datNgay(bg.MOC_GVBM_SAU_XAC_NHAN);
      conn.prepare(`UPDATE lenh_chuyen_lop SET han_gvbm = ?, han_gvcn = ? WHERE id IN (${x.moi.join(',')})`).run(addDays(bg.MOC_GVBM_SAU_XAC_NHAN, 3), addDays(bg.MOC_GVBM_SAU_XAC_NHAN, 5));
      for (const id of x.moi) bg.xacNhanBanGiao(x.gvcn, id, NX);
      xoaNho();
      const sid = (id: number) => get('SELECT student_id FROM lenh_chuyen_lop WHERE id = ?', id).student_id as number;
      const loiBo = (who: any, id: number, mon = 'listening', bo = true) => { try { bg.boMonBanGiao(who, id, mon, bo); return null; } catch (e: any) { return e?.status ?? 500; } };
      assert(viecBm(x)[0]?.n === 3, `trước: ${JSON.stringify(viecBm(x))}`);
      assert(loiBo(x.gvbm, x.moi[0]) === 403, 'GVBM không bỏ được môn');
      assert(loiBo(x.gvcn, x.moi[0], 'khong-co') === 400, 'môn không có → 400');
      const chuong0 = (get('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ?', x.gvbm.userId)).n as number;

      bg.boMonBanGiao(x.gvcn, x.moi[0], 'listening', true);
      bg.boMonBanGiao(x.gvcn, x.moi[0], 'listening', true);   // bấm lại: không đổi, không ghi thêm
      xoaNho();
      const v1 = viecBm(x);
      assert(v1.length === 1 && v1[0].n === 2 && !v1[0].emIds.includes(sid(x.moi[0])), `✕ em 1 → còn 2 em: ${JSON.stringify(v1)}`);
      const e1 = bg.phieuBanGiao(x.gvcn, { lenhId: x.moi[0] }).ds[0];
      assert(!e1.mon.some((m: any) => m.ma === 'listening') && e1.monBo.map((m: any) => m.ma).join() === 'listening', `phiếu: ${JSON.stringify({ mon: e1.mon.map((m: any) => m.ma), bo: e1.monBo })}`);
      assert(!JSON.parse(get('SELECT tu_dien FROM lenh_chuyen_lop WHERE id = ?', x.moi[0]).tu_dien).gvbmChuaBanGiao.includes(d.tenMonNgan('FOU', 'listening')), 'phiếu đã chụp: "GVBM chưa bàn giao" bỏ môn đã ✕');
      const nk = all(`SELECT action FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action LIKE 'ban_giao.%_mon'`, sid(x.moi[0])).map((r) => r.action);
      assert(nk.filter((a) => a === 'ban_giao.bo_mon').length === 1, `nhật ký một dòng: ${nk}`);
      assert(!(dai.daiHocVien(x.gvbm, sid(x.moi[0]))?.nut ?? []).includes('ban-giao-mon'), 'hồ sơ HV: GVBM không còn nút Bàn giao môn của em đã ✕');

      bg.boMonBanGiao(P.mbManager, x.moi[1], 'listening', true);   // QL bỏ được
      bg.boMonBanGiao(x.gvcn, x.moi[2], 'listening', true);
      xoaNho();
      assert(!viecBm(x).length && !viecCv(x.gvbm, x.nguon).length, `hết em → hết việc GVBM: ${JSON.stringify(viecBm(x))}`);

      bg.boMonBanGiao(x.gvcn, x.moi[1], 'listening', false);   // Khôi phục / Hoàn tác
      xoaNho();
      const v2 = viecBm(x);
      assert(v2.length === 1 && v2[0].n === 1 && v2[0].emIds[0] === sid(x.moi[1]), `Khôi phục → việc hiện lại 1 em: ${JSON.stringify(v2)}`);
      assert(all(`SELECT action FROM audit_logs WHERE entity_id = ? AND action = 'ban_giao.khoi_phuc_mon'`, sid(x.moi[1])).length === 1, 'nhật ký Khôi phục');
      assert(get('SELECT mon_bo FROM lenh_chuyen_lop WHERE id = ?', x.moi[1]).mon_bo === null, 'khôi phục hết → mon_bo NULL');
      assert((get('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ?', x.gvbm.userId)).n === chuong0, 'không chuông cho GVBM');

      lenh.huyLenh(P.mbManager, x.moi[2], 'thử huỷ');
      if (get('SELECT trang_thai FROM lenh_chuyen_lop WHERE id = ?', x.moi[2]).trang_thai === 'huy') assert(loiBo(x.gvcn, x.moi[2], 'listening', false) === 400, 'lệnh huỷ → 400');
    } finally { datNgay(TODAY); }
  }));
}
