/**
 * PHÉP KIỂM ĐỢT 71h2 (`docs/superpowers/specs/2026-12-30-dot-71-sua-loi-ra/ke-hoach.md` nhóm 11 và 71h ở "Thêm từ lượt rà mã Đợt 67"): Ý thức, Trao đổi với PH.
 * K9-L09 khôi phục lần xử lý · K9-L11 ô Mô tả cho TVV · K9-L15 Ngoài thang · K9-L17 ô chọn HV · K9-L18 khung sau khi lưu · K9-L19 Hoàn tác khi rút, khôi phục ·
 * tin chuyển ngay của BPXL · tin "Cập nhật" của TVV khi đổi tuần. Tên trong ca là tên giả. Màn dựng bằng component thật, dữ liệu từ hàm máy chủ thật.
 */
import { moDomGia } from './domGia.ts';

export async function runPrDot71h2Tests({ check, checkAsync, assert, conn, P, TODAY, addDays }: any) {
  console.log('\nĐợt 71h2 · Ý thức, Trao đổi với PH');
  const accounts: any = await import('../platform/accounts.ts'), intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts'), ht: any = await import('../classes/hoanTacLenh.ts'), lpb: any = await import('../classes/lienPhongBan.ts');
  const viol: any = await import('../yThuc/violations.ts'), xu: any = await import('../yThuc/xuLy.ts'), gvs: any = await import('../worklist/giaoViec.ts'), tuyen: any = await import('../yThuc/tuyen.ts');
  const yc: any = await import('../duyet/yeuCau.ts'), rac: any = await import('../platform/khoiPhucRac.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho, voiXacNhan, soCauSql, chayTrongRequest, datNguoiLam }: any = await import('../platform/nguCanhRequest.ts');
  const { ngayNgan }: any = await import('../../../shared/domain/display.ts');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const loi = (fn: () => unknown): any => { try { lam(fn); return null; } catch (e) { return e; } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const thuA = (fn: () => Promise<void>) => async () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); await fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const NOW = new Date().toISOString(), MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const T2 = week.mondayOf(TODAY) as string, HAI = addDays(T2, 14), BA = addDays(T2, 21);
  let so = 0;
  const nguoi = (role: string) => lam(() => accounts.createAccount(P.admin, { email: `d71h2.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d71h2', fullName: `Người D71H ${so}`, roles: [{ role, branches: ['MB'] }] })).userId as number;
  const lop = (gvcn = nguoi('teacher'), bpxl?: number) => {
    const id = lam(() => intake.createClass(P.admin, { code: `MB D71H-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: T2, startPeriodId: week.ensurePeriod(T2).id })).id as number;
    chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-01-01','active',?)`, gvcn, id, NOW);
    if (bpxl) { conn.prepare('DELETE FROM lop_xep_lich WHERE class_id = ?').run(id); chay('INSERT INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?,?,?)', id, bpxl, NOW); }
    xoaNho();
    return id;
  };
  const em = (l: number, tvv: number | null = null) => {
    const t = `Học viên D71H ${++so}`, bd = addDays(T2, -70);
    const sid = chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D71H-${so}`, t, t.toLowerCase(), MB, tvv, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, bd, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(bd).id, bd, NOW);
    xoaNho();
    return sid;
  };
  const ten = (sid: number) => one('SELECT full_name n FROM students WHERE id = ?', sid).n as string;

  // ---------------------------------------------------------------- Ý thức: dựng
  const dungYt = () => { const gvcn = nguoi('teacher'), tvv = nguoi('consultant'), l = lop(gvcn), sid = em(l, tvv); return { g: loadPrincipal(gvcn), gvcn, tvv, l, sid }; };
  const ghi = (sid: number, n = 1, them = {}) => Array.from({ length: n }, (_, i) => lam(() => viol.recordViolation(P.admin, { studentId: sid, category: 'homework', ten: `Không làm bài D71H ${++so}`, occurredOn: addDays(TODAY, -1 - i), ...them })).violation.id as number);
  const xuLy = (x: { g: any; sid: number }, ids: number[], them = {}) => lam(() => xu.xacNhanXuLy(x.g, x.sid, { violationIds: ids, performedOn: TODAY, taoMoi: true, ...them }));

  // ---------------------------------------------------------------- K9-L09
  check('71h2-1 · K9-L09: khôi phục lần đã thu hồi mà vi phạm đã ở lần mới: báo ngay lần nào, ngày nào, không hỏi trước; vi phạm chưa ở lần nào thì vẫn hỏi như cũ', thu(() => {
    const x = dungYt(), v = ghi(x.sid), m = xuLy(x, v);
    lam(() => xu.thuHoiXuLy(x.g, m.id, { lyDo: 'Bấm nhầm bậc này' }));
    const m2 = xuLy(x, v);
    for (const fn of [() => xu.khoiPhucThuHoi(x.g, m.id), () => voiXacNhan(() => xu.khoiPhucThuHoi(x.g, m.id))]) {
      const e = loi(fn); bang([e?.status, e?.message], [400, `Vi phạm này đã ở lần RP 1.1 ngày ${ngayNgan(TODAY)}. Thu hồi lần đó trước.`], 'câu báo');
    }
    lam(() => xu.thuHoiXuLy(x.g, m2.id, { lyDo: 'Bấm nhầm bậc này' }));
    lam(() => xu.khoiPhucThuHoi(x.g, m.id)); bang(one('SELECT status s FROM discipline_measures WHERE id = ?', m.id).s, 'done', 'thu hồi lần mới rồi thì khôi phục được');
    const y = dungYt(), a = ghi(y.sid), l1 = xuLy(y, a); lam(() => xu.thuHoiXuLy(y.g, l1.id, { lyDo: 'Bấm nhầm bậc này' })); xuLy(y, ghi(y.sid));
    bang([loi(() => xu.khoiPhucThuHoi(y.g, l1.id))?.status, loi(() => voiXacNhan(() => xu.khoiPhucThuHoi(y.g, l1.id)))], [409, null], 'vi phạm khác: hỏi, đồng ý thì khôi phục');
  }));

  // ---------------------------------------------------------------- K9-L11
  check('71h2-2 · K9-L11: Mô tả cho TVV ngắn mấy cũng lưu, cả khi sửa lại; Lý do gửi Head vẫn cần 8 ký tự', thu(() => {
    const x = dungYt(), m = xuLy(x, ghi(x.sid), { note: 'đã gọi' });
    bang(one('SELECT note n FROM discipline_measures WHERE id = ?', m.id).n, 'đã gọi', 'tạo');
    lam(() => xu.suaXuLy(x.g, m.id, { note: 'gọi 2x' })); bang(one('SELECT note n FROM discipline_measures WHERE id = ?', m.id).n, 'gọi 2x', 'sửa');
    const y = dungYt(), v = ghi(y.sid);
    assert(/ít nhất 8 ký tự/.test(loi(() => xu.deXuat(y.g, y.sid, { kind: 'meeting_cx', violationIds: v, note: 'đã gọi', taoMoi: true }))?.message ?? ''), 'Lý do gửi Head');
  }));

  // ---------------------------------------------------------------- màn
  /** Máy chủ thật sau `fetch` giả; `gui` = các lượt ghi. */
  const mayChu = (p: any, them: (m: string, u: string, b: any) => any = () => undefined) => {
    const gui: [string, string, any][] = [];
    const api = (m: string, url: string, b?: any) => {
      if (m !== 'GET') gui.push([m, url, b]);
      const u = url.split('?')[0], k = them(m, url, b);
      if (k !== undefined) return k;
      try {
        return lam(() => {
          let r: RegExpExecArray | null;
          if ((r = /^\/students\/(\d+)\/y-thuc$/.exec(u))) { const s = Number(r[1]), v = xu.yThucHocVien(p, s, { phamVi: 'tat-ca' }); return { ...v, tuyen: null, daXoa: rac.viPhamDaXoa(p, s, null) }; }
          if ((r = /^\/y-thuc\/xu-ly\/(\d+)$/.exec(u)) && m === 'GET') return { ...xu.xemXuLy(p, Number(r[1])), tuyen: tuyen.tuyenTheoKhoa(p, { loai: 'vi_pham', khoa: r[1] }) };
          if ((r = /^\/giao-viec\/([\w-]+)\/(\d+)$/.exec(u)) && m === 'GET') return gvs.xemGiaoViec(p, gvs.docLoai(r[1]), Number(r[2]));
          if ((r = /^\/students\/(\d+)\/y-thuc\/xu-ly$/.exec(u))) return xu.xacNhanXuLy(p, Number(r[1]), b);
          if ((r = /^\/yeu-cau\/(\d+)\/rut$/.exec(u))) return yc.rutYeuCau(p, Number(r[1]));
          if ((r = /^\/yeu-cau\/(\d+)\/rut\/hoan-tac$/.exec(u))) return yc.boRutYeuCau(p, Number(r[1]));
          if ((r = /^\/thung-rac\/(\d+)\/khoi-phuc$/.exec(u))) return rac.khoiPhucRac(p, Number(r[1]));
          if ((r = /^\/violations\/(\d+)$/.exec(u)) && m === 'DELETE') return viol.deleteViolation(p, Number(r[1]), Number(new URLSearchParams(url.split('?')[1]).get('rac')) || undefined);
          return [];
        });
      } catch (e: any) { return { ma: e.status ?? 500, than: { error: e.message, details: e.details } }; }
    };
    return { api, gui };
  };
  const xlPanel = async (x: { g: any; sid: number }, props: any = {}) => {
    const mc = mayChu(x.g), g = await moDomGia(`export { XacNhanXuLyPanel } from './modules/yThuc/XacNhanXuLyPanel.tsx';`, { api: mc.api });
    await g.ve('XacNhanXuLyPanel', { studentId: x.sid, onClose: () => {}, ...props }); await g.yen(30);
    return { ...g, gui: mc.gui };
  };
  const nut = (g: any) => g.doc.body.querySelectorAll('button').map((b: any) => b.textContent as string);

  await checkAsync('71h2-3 · K9-L15: bấm Ngoài thang không chọn sẵn loại nào; hai nút chân đều ghi Gửi Head duyệt; chưa chọn loại thì chưa gửi; Vượt bậc vẫn chọn sẵn bậc liền sau', thuA(async () => {
    const x = dungYt(), v = ghi(x.sid), g = await xlPanel(x, { tickThem: v, onTiep: () => {} });
    assert(nut(g).includes('Lưu · việc tiếp ›'), `mặc định: ${nut(g)}`);
    await g.bam('Ngoài thang');
    const chon = () => g.doc.body.querySelectorAll('button').filter((b: any) => b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-checked') === 'true').map((b: any) => b.textContent as string);
    assert(!chon().some((c: string) => /WL ?3|Warning letter 3/i.test(c)), `chọn sẵn: ${chon()}`);
    assert(nut(g).includes('Gửi Head duyệt · việc tiếp ›') && !nut(g).includes('Lưu · việc tiếp ›'), `nút: ${nut(g)}`);
    const o = g.doc.body.querySelectorAll('textarea')[0]; await g.go(o, 'Cần họp với phụ huynh');
    await g.bam('Gửi Head duyệt · việc tiếp ›'); await g.yen(20);
    bang(g.gui.length, 0, 'chưa chọn loại thì chưa gửi');
    await g.bam('Vượt bậc'); assert(chon().some((c: string) => /RP|WL/.test(c)), `Vượt bậc: ${chon()}`);
  }));
  await checkAsync('71h2-4 · K9-L11 màn: gõ 6 ký tự vào Mô tả cho TVV rồi Lưu là lưu; K9-L18: ngay sau khi lưu khung còn Phụ trách, Hạn; vi phạm bỏ tích nằm ở khối Đã ghi nhận', thuA(async () => {
    const x = dungYt(), v = ghi(x.sid, 3), g = await xlPanel(x, { tickThem: v });
    for (const i of [1, 2]) await g.tich(g.doc.body.querySelectorAll('input').filter((o: any) => o.type === 'checkbox')[i]);
    await g.go(g.doc.body.querySelectorAll('textarea')[0], 'đã gọi');
    await g.bam(/^\|Lưu xử lý/); await g.yen(60);
    bang(g.gui.map((r: any) => [r[0], r[2]?.note, r[2]?.violationIds?.length]), [['POST', 'đã gọi', 1]], 'lượt gửi');
    const chu = g.chu(); assert(chu.includes('Phụ trách') && chu.includes('Hạn'), `mất khối việc: ${chu.slice(0, 700)}`);
    assert(g.go1('[aria-label="Đã ghi nhận"]') && !g.go1('[aria-label="Vi phạm mới"]'), `tên khối: ${chu.slice(0, 900)}`);
  }));
  await checkAsync('71h2-5 · K9-L17: ô chọn HV không hiện số 0 cạnh nhóm chỉ có dòng Cả lớp', thuA(async () => {
    const x = dungYt(), ds = [x.sid, ...Array.from({ length: 8 }, () => em(x.l))].map((id) => ({ id, name: ten(id), code: null, dob: null }));
    const g = await moDomGia(`export { RecordViolationPanel } from './modules/yThuc/RecordViolationPanel.tsx';
      try { localStorage.setItem('pisa-gan-day:7:nhan_vien:ds:Học viên', ${JSON.stringify(JSON.stringify(ds.map((s) => ({ id: s.id, ten: s.name }))))}); } catch {}`, { api: () => [] });
    await g.ve('RecordViolationPanel', { open: true, onClose: () => {}, studentId: x.sid, students: ds, classId: x.l });
    const o = g.doc.body.querySelector('input'); o.focus(); await g.phat(o, 'click'); await g.yen(10);
    const nhom = g.doc.body.querySelectorAll('.oc-nhom').map((n: any) => n.textContent.trim());
    assert(nhom.some((n: string) => n.startsWith('Lớp này')), `dựng: ${nhom} | ${g.chu().slice(0, 400)}`);
    assert(!nhom.some((n: string) => /(^|\s)0$/.test(n)), `còn số 0: ${nhom}`);
  }));
  await checkAsync('71h2-6 · K9-L19: Rút sửa bậc, Khôi phục vi phạm đã xoá có Hoàn tác, bấm là về như trước; Rút đề xuất cũng vậy (Đợt 76a), máy chủ báo chưa đảo được thì không hứa Hoàn tác', thuA(async () => {
    const mo = async (x: any, nguon: string, tenKhoi: string, props: any, them?: any) => {
      const mc = mayChu(x.g, them), g = await moDomGia(nguon, { api: mc.api, toi: x.gvcn });
      await g.ve(tenKhoi, { studentId: x.sid, onClose: () => {}, ...props }); await g.yen(30);
      return { ...g, gui: mc.gui };
    };
    const the = (sid: number) => one(`SELECT id, trang_thai t FROM yeu_cau_duyet WHERE hoc_vien_id = ? ORDER BY id DESC`, sid);
    const hoan = async (g: any) => { const b = nut(g).findIndex((n: string) => /^Hoàn tác/.test(n)); assert(b >= 0, `không có Hoàn tác: ${g.chu().slice(-300)}`); await g.bam(/^\|Hoàn tác/); await g.yen(30); };
    /* Rút đề xuất ở khung lần xử lý. */
    const x = dungYt(); lam(() => xu.deXuat(x.g, x.sid, { kind: 'meeting_cx', violationIds: ghi(x.sid), note: 'Cần họp với phụ huynh', taoMoi: true }));
    const lan = one('SELECT id FROM discipline_measures WHERE student_id = ? ORDER BY id DESC', x.sid).id; lam(() => xu.guiDeXuat(x.g, lan, { taoMoi: true }));
    const rutDx = async (them?: any) => { const g = await mo(x, `export { XuLyDaXong } from './modules/yThuc/XuLyDaXong.tsx';`, 'XuLyDaXong', { lan, lop: null }, them); await g.bam('Rút đề xuất'); await g.bam('Rút đề xuất'); await g.yen(30); return g; };
    const g = await rutDx((_m: string, u: string) => (/\/rut$/.test(u) ? { ok: true, coTheHoanTac: false } : undefined)); assert(g.chu().includes('Đã rút đề xuất') && !nut(g).some((n: string) => /^Hoàn tác/.test(n)), 'chưa đảo được thì không có Hoàn tác');
    /* Đợt 76a: máy chủ thật đảo được lần rút đề xuất, bấm là về như trước. */
    const chup = () => JSON.stringify([all('SELECT * FROM discipline_measures WHERE student_id = ? ORDER BY id', x.sid), all('SELECT * FROM violations WHERE student_id = ? ORDER BY id', x.sid), all('SELECT * FROM measure_violations WHERE measure_id = ? ORDER BY violation_id', lan), all('SELECT * FROM yeu_cau_duyet WHERE hoc_vien_id = ? ORDER BY id', x.sid)]);
    const truoc = chup(), co = await rutDx(); bang([the(x.sid).t, one('SELECT COUNT(*) n FROM discipline_measures WHERE id = ?', lan).n], ['tu_dong', 0], 'đã rút');
    await hoan(co); bang(co.gui.map((r: any) => r[1].split('/').pop()), ['rut', 'hoan-tac'], 'đường gọi'); bang(the(x.sid).t, 'cho', 'Hoàn tác rút đề xuất'); assert(chup() === truoc, 'chưa về như trước');
    /* Rút sửa bậc. */
    const y = dungYt(); lam(() => xu.khaiBac(y.g, y.sid, { bac: 4 })); lam(() => xu.suaKhaiBac(y.g, y.sid, { bac: 1, ghiChu: 'Hồ sơ giấy chỉ có RP1', bacCu: 4, bacDangCo: 4 }));
    const h = await mo(y, `export { KhaiBacPanel } from './modules/yThuc/KhaiBacPanel.tsx';`, 'KhaiBacPanel', { sua: true });
    await h.bam('Rút'); await h.yen(30); bang(the(y.sid).t, 'tu_dong', 'đã rút sửa bậc');
    await hoan(h); bang(the(y.sid).t, 'cho', 'Hoàn tác rút sửa bậc'); assert(h.chu().includes('Đã gửi Head duyệt'), 'dải đang chờ hiện lại');
    /* Khôi phục vi phạm đã xoá ở hồ sơ HV. */
    const z = dungYt(), [v] = ghi(z.sid); lam(() => viol.deleteViolation(z.g, v));
    const con = () => one('SELECT COUNT(*) n FROM violations WHERE student_id = ?', z.sid).n;
    const k = await mo(z, `export { StudentYThucSection } from './modules/yThuc/StudentYThucSection.tsx';`, 'StudentYThucSection', { studentId: z.sid });
    if (!k.tim('button', 'Khôi phục').length) await k.bam(/Lịch sử/);
    await k.bam('Khôi phục'); await k.yen(30); bang(con(), 1, 'đã khôi phục');
    await hoan(k); bang(con(), 0, 'Hoàn tác khôi phục');
    /* Người xoá không còn sửa được vi phạm: khôi phục được, không có Hoàn tác (rà mã P3). */
    chay(`UPDATE teacher_assignments SET is_core = 0, skill = 'reading' WHERE user_id = ?`, z.gvcn); z.g = loadPrincipal(z.gvcn);
    const k3 = await mo(z, `export { StudentYThucSection } from './modules/yThuc/StudentYThucSection.tsx';`, 'StudentYThucSection', { studentId: z.sid });
    if (!k3.tim('button', 'Khôi phục').length) await k3.bam(/Lịch sử/);
    await k3.bam('Khôi phục'); await k3.yen(30); bang(con(), 1, 'khôi phục lần nữa'); assert(!nut(k3).some((n: string) => /^Hoàn tác/.test(n)), `còn nút: ${nut(k3)}`);
  }));

  // ---------------------------------------------------------------- 71h · tin chuyển ngay của BPXL
  const vao = (A: number, sids: number[], dich: number, tuan: string) => ({ lopNguonId: A, boiCanh: 'giua-khoa', tuanChung: null, dongs: sids.map((studentId) => ({ studentId, huong: 'chuyen_lop', toClassId: dich, tuan, lyDo: 'Thử' })) });
  const ra = (A: number, sids: number[], dich: number, tuan: string, them = {}) => {
    const r = lam(() => ht.raLenhCoHoanTac(P.mbManager, sids.length === 1 ? sids[0] : sids, A, () => lenh.raLenh(P.mbManager, { ...vao(A, sids, dich, tuan), ...them })));
    assert(r.ok.length === sids.length, JSON.stringify(r.failed));
    return r.dao as number;
  };
  const hoanTac = (dao: number) => lam(() => ht.hoanTacLenhTuanSau(P.mbManager, one('SELECT * FROM ghi_dao WHERE id = ?', dao)));
  check('71h2-7 · 71h: HV rời lớp B khi việc Nhận thông tin còn mở, BPXL xong việc đó, HV về lại B "Ngay": BPXL có tin, hộp trước khi lưu ghi đúng tên', thu(() => {
    const bpxl = nguoi('scheduler'), A = lop(), B = lop(undefined, bpxl), C = lop(), a = em(A), b = em(A);
    ra(A, [a], B, HAI); ra(A, [b], B, HAI); ra(A, [a], C, HAI);
    const v = one(`SELECT v.id, v.trang_thai t, d.mau FROM viec_nhan_tin v JOIN viec_nhan_tin_dong d ON d.viec_id = v.id JOIN lenh_chuyen_lop l ON l.id = d.lenh_id WHERE l.student_id = ? AND v.class_id = ?`, a, B); bang([v.t, v.mau], ['mo', 'x'], 'dựng: HV đã rời bảng');
    chay(`UPDATE viec_nhan_tin SET trang_thai = 'xong', xong_luc = ?, xong_boi = ? WHERE id = ?`, NOW, bpxl, v.id);
    chay('DELETE FROM notifications WHERE user_id = ?', bpxl);
    const hop = lam(() => lpb.seGiaoChuyenLop(a, { id: A, ft: true, vao: addDays(T2, -70) }, { id: B, branch_id: MB }, { huong: 'chuyen_lop', boiCanh: 'giua-khoa', homNay: TODAY, boi: P.mbManager.userId }));
    bang(hop.tinNgay, one('SELECT full_name n FROM users WHERE id = ?', bpxl).n, 'hộp trước khi lưu');
    ra(A, [a], B, TODAY);
    bang(all(`SELECT dedup_key k FROM notifications WHERE user_id = ? AND dedup_key LIKE 'cl-ngay:%'`, bpxl).length, 1, 'tin của BPXL');
  }));

  // ---------------------------------------------------------------- 71h · TVV đã đọc tin rồi đổi tuần
  const tin = (u: number) => all(`SELECT id, title, body, read_at r, dedup_key k, duong FROM notifications WHERE user_id = ? ORDER BY id`, u).filter((n) => /bao-ph-moi:/.test(n.k + (n.body ?? '')));
  const doc = (u: number) => chay('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL', NOW, u);
  const chuaDoc = (u: number) => tin(u).filter((n) => !n.r);
  const { tuanLich }: any = await import('../../../shared/domain/hienThiNgay.ts');
  check('71h2-8 · 71h, N543 ③: TVV đã đọc tin rồi Head đổi tuần, đổi lớp: đúng một tin "Cập nhật" ghi lớp, tuần mới; chưa đọc thì tin cũ tự sửa, không thêm; Hoàn tác thì gỡ', thu(() => {
    const tvv = nguoi('consultant'), A = lop(), B = lop(), C = lop(), s = em(A, tvv), W = (n: string) => tuanLich(n, TODAY) as string;
    ra(A, [s], B, HAI); bang(chuaDoc(tvv).length, 1, 'tin đầu');
    ra(A, [s], B, BA); bang(tin(tvv).length, 1, 'chưa đọc: không thêm tin'); assert(chuaDoc(tvv)[0].body.includes(W(BA)), 'chưa đọc: tin cũ ghi tuần mới');
    doc(tvv); const dao = ra(A, [s], B, HAI);
    const m = chuaDoc(tvv); bang(m.map((n) => n.title), [`Cập nhật · Trao đổi với PH · ${ten(s)}`], 'đã đọc: một tin Cập nhật'); assert(m[0].body.includes(W(HAI)) && /viec=bao-ph:|bao_ph/.test(m[0].duong), JSON.stringify(m[0]));
    hoanTac(dao); bang(chuaDoc(tvv), [], 'Hoàn tác: về đúng điều đã đọc nên không còn tin');
    ra(A, [s], B, HAI); ra(A, [s], C, HAI); const c = chuaDoc(tvv); bang(c.length, 1, 'đổi hai lần: vẫn một tin'); assert(c[0].body.includes(one('SELECT code c FROM classes WHERE id = ?', C).c), 'ghi lớp mới nhất');
    doc(tvv); ra(A, [s], B, BA); bang(chuaDoc(tvv).length, 1, 'đọc tin Cập nhật rồi đổi tiếp: có tin nữa');
    doc(tvv); const n0 = tin(tvv).length; ra(A, [s], B, BA); bang(tin(tvv).length, n0, 'lưu lại không đổi gì: không tin');
    const l = one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, s).id; ra(A, [s], B, HAI); lam(() => lenh.huyLenh(P.mbManager, l, null));
    assert(!chuaDoc(tvv).some((n) => n.title.startsWith('Cập nhật') && one(`SELECT trang_thai t FROM viec_bao_ph WHERE student_id = ? ORDER BY id`, s).t === 'mo'), 'huỷ: việc đã đóng');
  }));
  check('71h2-9 · 71h: đổi tuần cả nhóm HV: TVV một tin cho cả nhóm; bấm từng HV trong một lượt cũng một tin; người giữ việc là người vừa đổi thì không có tin; số câu không theo số HV', thu(() => {
    const tvv = nguoi('consultant'), A = lop(), B = lop(), ds = [em(A, tvv), em(A, tvv), em(A, tvv)];
    ra(A, ds, B, HAI); doc(tvv); ra(A, ds, B, BA);
    const m = chuaDoc(tvv); bang(m.map((n) => n.title), ['Trao đổi với PH · 3 HV'], 'một tin'); bang(JSON.parse(m[0].body).ds.length, 3, 'ba dòng');
    { const L = lop(), t = nguoi('consultant'), hv = [em(L, t), em(L, t)]; ra(L, hv, B, HAI); bang(chuaDoc(t).length, 1, 'tin chung'); ra(L, [hv[1]], B, BA); bang(chuaDoc(t).filter((x) => x.k.includes(':doi')).length, 0, 'tin chung chưa đọc: chỉ sửa chữ'); }
    doc(tvv); for (const s of ds) ra(A, [s], B, HAI, { luot: 'luot-d71h2-1' });
    const n = chuaDoc(tvv); bang(n.map((x) => [x.title, JSON.parse(x.body).ds.length]), [['Trao đổi với PH · 3 HV', 3]], 'từng HV, một lượt');
    const s = em(A, tvv); ra(A, [s], B, HAI); chay(`UPDATE viec_bao_ph SET phu_trach_id = ? WHERE student_id = ?`, P.mbManager.userId, s); doc(tvv); chayTrongRequest('POST', () => { datNguoiLam(P.mbManager.userId); return ra(A, [s], B, BA); });
    bang([chuaDoc(tvv).length, tin(P.mbManager.userId).filter((x) => x.k.endsWith(':doi')).length], [0, 0], 'người vừa đổi');
    const dem = (k: number, daDoc = true) => { const t = nguoi('consultant'), L = lop(), hv = Array.from({ length: k }, () => em(L, t)); ra(L, hv, B, HAI); if (daDoc) doc(t); xoaNho(); const c = soCauSql(); ra(L, hv, B, BA); return soCauSql() - c; };
    const [it, nhieu, it0, nhieu0] = [dem(3), dem(12), dem(3, false), dem(12, false)]; console.log(`    · đổi tuần, đã đọc | chưa đọc: 3 HV ${it} | ${it0} câu, 12 HV ${nhieu} | ${nhieu0} câu`);
    assert(it - it0 === nhieu - nhieu0 && it - it0 <= 2, `phần tin Cập nhật tốn thêm: 3 HV ${it - it0}, 12 HV ${nhieu - nhieu0}`);
  }));
  /* Sửa sau rà mã. */
  const lenhCua = (s: number) => one('SELECT MAX(id) id FROM lenh_chuyen_lop WHERE student_id = ?', s).id as number;
  check('71h2-10 · rà P2-1: TVV đã đọc cả tin "Cập nhật" rồi Head Hoàn tác lần đổi tuần: có một tin Cập nhật ghi tuần cũ; chưa đọc tin Cập nhật thì chỉ gỡ', thu(() => {
    const tvv = nguoi('consultant'), A = lop(), B = lop(), ds = [em(A, tvv), em(A, tvv), em(A, tvv)], W = (n: string) => tuanLich(n, TODAY) as string;
    ra(A, ds, B, HAI); doc(tvv); const dao = ra(A, ds, B, BA); doc(tvv); hoanTac(dao);
    const m = chuaDoc(tvv); bang(m.map((n) => n.title), ['Trao đổi với PH · 3 HV'], 'một tin'); const d = JSON.parse(m[0].body).ds; assert(d.length === 3 && d.every((x: any) => String(Object.values(x.tin)[0]).includes(W(HAI))), JSON.stringify(d));
    const t2 = nguoi('consultant'), A2 = lop(), s = [em(A2, t2), em(A2, t2)]; ra(A2, s, B, HAI); doc(t2); const d2 = ra(A2, s, B, BA); hoanTac(d2); bang(chuaDoc(t2), [], 'chưa đọc tin Cập nhật: gỡ');
  }));
  check('71h2-11 · rà P2-2: đổi tuần cả nhóm rồi huỷ hết (hoặc đổi sang Ngay hôm nay): tin Cập nhật gộp chưa đọc gỡ; huỷ một HV thì chỉ bớt HV đó', thu(() => {
    const doi = (tvv: number) => chuaDoc(tvv).filter((n) => String(n.k).startsWith('cl-luot:') || String(n.k).endsWith(':doi')).map((n) => (n.k.startsWith('cl-luot:') ? JSON.parse(n.body).ds.length : 1));
    const dungDoi = () => { const tvv = nguoi('consultant'), A = lop(), B = lop(), ds = [em(A, tvv), em(A, tvv), em(A, tvv)]; ra(A, ds, B, HAI); doc(tvv); ra(A, ds, B, BA); bang(doi(tvv), [3], 'dựng'); return { tvv, A, B, ds }; };
    const x = dungDoi(); lam(() => lenh.huyLenh(P.mbManager, lenhCua(x.ds[0]), null)); bang(doi(x.tvv), [2], 'huỷ một HV');
    for (const s of x.ds.slice(1)) lam(() => lenh.huyLenh(P.mbManager, lenhCua(s), null)); bang(doi(x.tvv), [], 'huỷ hết');
    const y = dungDoi(); lam(() => lenh.raLenh(P.mbManager, vao(y.A, y.ds, y.B, TODAY))); bang(doi(y.tvv), [], 'đổi sang Ngay hôm nay');
    const z = dungDoi(); lam(() => lenh.raLenh(P.mbManager, { ...vao(z.A, z.ds, z.B, BA), dongs: vao(z.A, z.ds, z.B, BA).dongs.map((d) => ({ ...d, banGiao: false })) })); bang(doi(z.tvv), [], 'bỏ Cần bàn giao');
  }));
  check('71h2-12 · rà P2-3: hai HV hai tuần khác nhau trong một tin đã đọc: đổi HV này sang đúng tuần của HV kia vẫn có tin Cập nhật', thu(() => {
    const tvv = nguoi('consultant'), A = lop(), B = lop(), [s1, s2] = [em(A, tvv), em(A, tvv)], BON = addDays(T2, 28);
    ra(A, [s1, s2], B, HAI); doc(tvv);
    ra(A, [s1], B, BA, { luot: 'luot-d71h2-3' }); ra(A, [s2], B, BON, { luot: 'luot-d71h2-3' }); bang(chuaDoc(tvv).map((n) => JSON.parse(n.body).ds.length), [2], 'dựng: một tin hai HV hai tuần'); doc(tvv);
    ra(A, [s1], B, BON); const m = chuaDoc(tvv); bang(m.length, 1, 'có tin'); assert(m[0].body.includes(tuanLich(BON, TODAY)) && m[0].title.includes(ten(s1)), JSON.stringify(m[0]));
  }));
  check('71h2-13 · rà P3: câu chặn khôi phục gọi đúng tên lần không nâng bậc', thu(() => {
    const x = dungYt(), v = ghi(x.sid), m = xuLy(x, v); lam(() => xu.thuHoiXuLy(x.g, m.id, { lyDo: 'Bấm nhầm bậc này' })); const m2 = xuLy(x, v);
    chay(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, after_json, created_at) VALUES (?, 'discipline.apply', 'discipline_measure', ?, '{"cach":"khong_nang"}', ?)`, P.admin.userId, m2.id, NOW);
    bang(loi(() => xu.khoiPhucThuHoi(x.g, m.id))?.message, `Vi phạm này đã ở lần Không nâng bậc VP ngày ${ngayNgan(TODAY)}. Thu hồi lần đó trước.`, 'câu');
  }));
  check('71h2-14 · rà P3: Hoàn tác khôi phục vi phạm: mục Đã xoá giữ người xoá, giờ xoá cũ (30 ngày không tính lại); mã mục của HV khác, người khác thì xoá như thường; người không sửa được thì máy chủ không cho Hoàn tác', thu(() => {
    const x = dungYt(), [v] = ghi(x.sid), r = lam(() => viol.deleteViolation(x.g, v)).thungRacId, XOA = new Date(Date.now() - 20 * 864e5).toISOString();   // giờ thật, như `ghiThungRac`
    chay('UPDATE thung_rac SET xoa_luc = ? WHERE id = ?', XOA, r);
    const muc = () => { const m = lam(() => rac.viPhamDaXoa(P.admin, x.sid, null)); return m.map((y: any) => [y.xoaBoi, y.xoaLuc]); }, truoc = muc(); bang(truoc.map((y: any) => y[1]), [XOA], 'dựng: có mục Đã xoá');
    const k = lam(() => rac.khoiPhucRac(P.admin, r)); bang(k.xoaLaiDuoc, true, 'Quản trị xoá lại được');
    const n = lam(() => viol.deleteViolation(P.admin, k.doiTuongId, r)).thungRacId; bang(muc(), truoc, 'mục Đã xoá y như trước');
    const k2 = lam(() => rac.khoiPhucRac(P.admin, n)); lam(() => viol.deleteViolation(x.g, k2.doiTuongId, n)); assert(muc()[0][1] !== XOA, 'người khác xoá sau đó: lần xoá mới');
    /* Rà lần ba P3-4: chỉ trong hạn Hoàn tác. */
    const z = dungYt(), [u] = ghi(z.sid), rz = lam(() => viol.deleteViolation(z.g, u)).thungRacId; chay('UPDATE thung_rac SET xoa_luc = ? WHERE id = ?', XOA, rz); const kz = lam(() => rac.khoiPhucRac(P.admin, rz));
    chay('UPDATE thung_rac SET khoi_phuc_luc = ? WHERE id = ?', new Date(Date.now() - 864e5).toISOString(), rz); lam(() => viol.deleteViolation(P.admin, kz.doiTuongId, rz)); assert(lam(() => rac.viPhamDaXoa(P.admin, z.sid, null))[0].xoaLuc !== XOA, 'khôi phục từ hôm trước: lần xoá mới');
    const y = dungYt(), [w] = ghi(y.sid), ry = lam(() => viol.deleteViolation(y.g, w)).thungRacId; chay(`UPDATE teacher_assignments SET is_core = 0, skill = 'reading' WHERE user_id = ?`, y.gvcn);
    bang(lam(() => rac.khoiPhucRac(loadPrincipal(y.gvcn), ry)).xoaLaiDuoc, false, 'người xoá không còn là GVCN');
  }));
}
