/**
 * PHÉP KIỂM ĐỢT 75b: N580 (khai cấp bậc lần đầu thấp hơn bậc đang có thì qua Head) · N579 (TVV cũ còn việc Trao đổi với PH thì xem được hồ sơ HV).
 * Tên trong ca là tên giả. Màn dựng bằng component thật, dữ liệu từ hàm máy chủ thật.
 */
import { moDomGia } from './domGia.ts';

export async function runPrDot75bTests({ check, checkAsync, assert, conn, P, TODAY, addDays }: any) {
  console.log('\nĐợt 75b · Khai bậc thấp hơn qua Head, TVV cũ xem hồ sơ HV');
  const accounts: any = await import('../platform/accounts.ts'), intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts');
  const viol: any = await import('../yThuc/violations.ts'), xu: any = await import('../yThuc/xuLy.ts'), lo: any = await import('../yThuc/lo.ts'), tt: any = await import('../yThuc/trangThai.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const loi = (fn: () => unknown): any => { try { lam(fn); return null; } catch (e) { return e; } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const thuA = (fn: () => Promise<void>) => async () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); await fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const NOW = new Date().toISOString(), MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, T2 = week.mondayOf(TODAY) as string;
  let so = 0;
  const nguoi = (role: string, cn = 'MB') => lam(() => accounts.createAccount(P.admin, { email: `d75b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d75b', fullName: `Người D75B ${so}`, roles: [{ role, branches: [cn] }] })).userId as number;
  const lop = (gvcn = nguoi('teacher'), branchId = MB) => {
    const id = lam(() => intake.createClass(P.admin, { code: `${branchId === MB ? 'MB' : 'CP'} D75B-${++so}`, branchId, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: T2, startPeriodId: week.ensurePeriod(T2).id })).id as number;
    chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-01-01','active',?)`, gvcn, id, NOW);
    xoaNho();
    return id;
  };
  const em = (l: number, tvv: number | null = null, cn = MB) => {
    const t = `Học viên D75B ${++so}`, bd = addDays(T2, -70);
    const sid = chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D75B-${so}`, t, t.toLowerCase(), cn, tvv, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, bd, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(bd).id, bd, NOW);
    xoaNho();
    return sid;
  };

  // ---------------------------------------------------------------- N580
  const ghi = (sid: number) => lam(() => viol.recordViolation(P.admin, { studentId: sid, category: 'homework', ten: `Không làm bài D75B ${++so}`, occurredOn: addDays(TODAY, -1 - one('SELECT COUNT(*) n FROM violations WHERE student_id = ?', sid).n) })).violation.id as number;
  const xuLy = (g: any, sid: number, vp = ghi(sid)) => lam(() => xu.xacNhanXuLy(g, sid, { violationIds: [vp], performedOn: TODAY, taoMoi: true })).id as number;
  /** HV có bậc 2 (RP 1.1, RP 1.2) nhờ hai lần xử lý, chưa khai. Vi phạm ghi hết trước lần đầu (ghi sau thì vào luôn lần vừa xử lý, N384); `du` = vi phạm để dành. */
  const dung = (l0?: { gvcn: number; l: number }, n = 2) => {
    const gvcn = l0?.gvcn ?? nguoi('teacher'), l = l0?.l ?? lop(gvcn), sid = em(l), g = loadPrincipal(gvcn), vp = Array.from({ length: n + 1 }, () => ghi(sid)), lan = vp.slice(0, n).map((v) => xuLy(g, sid, v));
    return { gvcn, l, sid, g, lan, du: vp[n] };
  };
  const E = (sid: number) => lam(() => tt.trangThaiYThuc([sid]).get(sid)), bac = (sid: number) => E(sid).bac as number;
  const the = (sid: number) => one(`SELECT id, trang_thai t, du_lieu d FROM yeu_cau_duyet WHERE loai = 'sua_khai_bac' AND hoc_vien_id = ? ORDER BY id DESC`, sid);
  const quet = () => lam(() => yc.quetYeuCau());
  const LY = 'Hồ sơ giấy chỉ có RP1', head = P.mbManager;
  const gui = (x: any, b = 1) => lam(() => xu.khaiBac(x.g, x.sid, { bac: b, ghiChu: LY }));

  check('75b-1 · N580: GVCN khai thấp hơn bậc đang có: gửi Head, bậc cũ giữ, có dấu đang chờ, không tự đóng khi quét; thiếu lý do thì chưa gửi và không để lại gì', thu(() => {
    const x = dung(); bang([bac(x.sid), E(x.sid).khai], [2, null], 'dựng');
    const e = loi(() => xu.khaiBac(x.g, x.sid, { bac: 1 })); assert(e?.status === 400 && /lý do/.test(e.message), `thiếu lý do: ${e?.message}`);
    bang([one('SELECT COUNT(*) n FROM y_thuc_khai_bac WHERE student_id = ?', x.sid).n, !!the(x.sid)], [0, false], 'thiếu lý do: không ghi gì');
    const r = gui(x); bang([r.guiDuyet, r.yeuCauId], [true, the(x.sid).id], 'trả lời');
    quet(); const k = E(x.sid); bang([k.bac, the(x.sid).t, k.khai?.cho?.bac, k.khai?.cho?.nguoiXin], [2, 'cho', 1, x.gvcn], 'đang chờ');
    const h = lam(() => xu.yThucHocVien(x.g, x.sid)); bang([h.bac, h.coTheKhai, h.canSuaKhai, h.suaKhaiCanDuyet, h.khai.cho.bac], [2, false, true, true, 1], 'hồ sơ');
    lam(() => yc.duyetYeuCau(head, r.yeuCauId)); bang([bac(x.sid), the(x.sid).t, E(x.sid).khai?.bac], [1, 'duyet', 1], 'Head duyệt');
    xuLy(x.g, x.sid, x.du); bang(bac(x.sid), 2, 'lần xử lý sau đi tiếp từ bậc Head duyệt');
  }));
  check('75b-2 · N580: Head từ chối, GVCN rút, thu hồi hoặc thêm lần xử lý lúc chờ: bậc vẫn theo lần xử lý, HV về chưa khai; Hoàn tác rút và Huỷ quyết định đưa thẻ về chờ; khai lại được', thu(() => {
    const a = dung(); let r = gui(a); lam(() => yc.tuChoiYeuCau(head, r.yeuCauId, 'Hồ sơ trên web đúng rồi'));
    bang([bac(a.sid), E(a.sid).khai, lam(() => xu.yThucHocVien(a.g, a.sid)).coTheKhai], [2, null, true], 'từ chối');
    lam(() => xu.thuHoiXuLy(a.g, a.lan[1], { lyDo: 'Bấm nhầm bậc này' })); bang(bac(a.sid), 1, 'thu hồi sau khi bị từ chối: bậc về đúng');
    const b = dung(); r = gui(b); lam(() => yc.rutYeuCau(b.g, r.yeuCauId)); bang([bac(b.sid), E(b.sid).khai], [2, null], 'rút');
    lam(() => yc.boRutYeuCau(b.g, r.yeuCauId)); quet(); bang([bac(b.sid), the(b.sid).t, E(b.sid).khai?.cho?.id], [2, 'cho', r.yeuCauId], 'Hoàn tác rút');
    lam(() => lo.hoanTacCapBacEm(b.g, b.sid, { ycId: r.yeuCauId })); bang([the(b.sid).t, E(b.sid).khai], ['tu_dong', null], 'Hoàn tác ở toast = rút');
    bang(lam(() => xu.khaiBac(b.g, b.sid, { bac: 4 })).guiDuyet ?? false, false, 'rút rồi khai cao hơn: lưu ngay'); bang([bac(b.sid), E(b.sid).khai?.bac, E(b.sid).khai?.cho], [4, 4, null], 'khai lại');
    const c = dung(); r = gui(c); lam(() => xu.thuHoiXuLy(c.g, c.lan[1], { lyDo: 'Bấm nhầm bậc này' })); quet(); bang([bac(c.sid), the(c.sid).t, E(c.sid).khai], [1, 'tu_dong', null], 'thu hồi lúc chờ');
    const d = dung(undefined, 1); r = gui(d, 0); bang([bac(d.sid), the(d.sid).t], [1, 'cho'], 'khai Chưa có xử lý vi phạm'); xuLy(d.g, d.sid, d.du); quet(); bang([bac(d.sid), the(d.sid).t, E(d.sid).khai], [2, 'tu_dong', null], 'thêm lần xử lý lúc chờ');
    const f = dung(); r = gui(f); lam(() => yc.duyetYeuCau(head, r.yeuCauId)); chay(`UPDATE discipline_measures SET created_at = '2026-09-01T01:00:00.000Z' WHERE student_id = ?`, f.sid); lam(() => yc.huyQuyetDinh(head, r.yeuCauId)); quet(); bang([bac(f.sid), the(f.sid).t], [2, 'cho'], 'Huỷ quyết định');
    chay('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?', addDays(TODAY, -1), r.yeuCauId); quet(); bang([bac(f.sid), E(f.sid).khai?.bac], [1, 1], 'quá hạn: chốt theo GVCN');
  }));
  check('75b-3 · N580: khai bằng hoặc cao hơn lưu ngay như cũ; Head, Quản trị khai thấp hơn có hiệu lực ngay; Head lưu trong lúc GVCN đang chờ thì theo Head', thu(() => {
    const a = dung(), b = dung(), c = dung(), d = dung(), e = dung();
    for (const [x, k] of [[a, 2], [b, 4]] as const) { const r = lam(() => xu.khaiBac(x.g, x.sid, { bac: k })); bang([r.guiDuyet ?? false, bac(x.sid), !!the(x.sid)], [false, k, false], `khai ${k}`); }
    for (const [x, p] of [[c, head], [d, P.admin]] as const) { const r = lam(() => xu.khaiBac(p, x.sid, { bac: 1 })); bang([r.guiDuyet ?? false, bac(x.sid), !!the(x.sid)], [false, 1, false], 'Head, Quản trị'); }
    gui(e); lam(() => xu.suaKhaiBac(head, e.sid, { bac: 2, bacDangCo: 2 })); quet();
    bang([bac(e.sid), the(e.sid).t, E(e.sid).khai?.bac], [2, 'tu_dong', 2], 'Head giữ bậc đang có là chốt');
  }));
  check('75b-4 · N580: khai cả lớp: HV thấp hơn chờ Head, HV khác lưu ngay; thiếu lý do thì chỉ HV thấp hơn báo lỗi; Hoàn tác cả lớp về như trước', thu(() => {
    const x = dung(), y = dung({ gvcn: x.gvcn, l: x.l }), z = em(x.l);
    const vao = (them = {}) => ({ em: [{ studentId: x.sid, bac: 1, luc: null, bacDangCo: 2 }, { studentId: y.sid, bac: 4, luc: null, bacDangCo: 2 }, { studentId: z, bac: 1, luc: null, bacDangCo: 0 }], thang: null, ...them });
    const thieu = lam(() => lo.loCapBac(x.g, x.l, { em: vao().em.slice(0, 1) })).em[0]; assert(!thieu.ok && /lý do/.test(thieu.loi.chu), `thiếu lý do: ${JSON.stringify(thieu)}`);
    const r = lam(() => lo.loCapBac(x.g, x.l, vao({ ghiChu: LY }))).em;
    bang(r.map((k: any) => [k.ok, !!k.guiDuyet]), [[true, true], [true, false], [true, false]], 'từng HV'); quet();
    bang([bac(x.sid), bac(y.sid), bac(z), the(x.sid).t], [2, 4, 1, 'cho'], 'bậc');
    const dong = lam(() => lo.loYThucLop(x.g, x.l)).em.find((k: any) => k.studentId === x.sid); bang([dong.bac, dong.capBac.cho?.bac], [2, 1], 'dòng của HV đang chờ');
    const h = lam(() => lo.loHoanTacCapBac(x.g, x.l, { em: r.map((k: any) => (k.guiDuyet ? { studentId: k.studentId, ycId: k.ycId } : { studentId: k.studentId, bac: k.bac, truoc: k.truoc ?? null })) })).em;
    bang(h.map((k: any) => k.ok), [true, true, true], 'Hoàn tác'); bang([x.sid, y.sid, z].map((s) => [bac(s), E(s).khai]), [[2, null], [2, null], [0, null]], 'về như trước');
  }));
  await checkAsync('75b-5 · N580 màn: chọn bậc thấp hơn thì ô ghi chú thành Lý do sửa bắt buộc, nút thành Gửi Head duyệt, chữ đang gõ giữ; bằng hoặc cao hơn thì như cũ', thuA(async () => {
    const x = dung(), guiDi: any[] = [];
    const api = (m: string, url: string, b?: any) => {
      const u = url.split('?')[0];
      try {
        return lam(() => (u === `/students/${x.sid}/y-thuc` ? { ...xu.yThucHocVien(x.g, x.sid), tuyen: null, daXoa: [] }
          : u === `/students/${x.sid}/y-thuc/khai-bac` ? (guiDi.push([m, b]), xu.khaiBac(x.g, x.sid, b)) : []));
      } catch (e: any) { return { ma: e.status ?? 500, than: { error: e.message } }; }
    };
    const g = await moDomGia(`export { KhaiBacPanel } from './modules/yThuc/KhaiBacPanel.tsx';`, { api, toi: x.gvcn });
    await g.ve('KhaiBacPanel', { studentId: x.sid, onClose: () => {} }); await g.yen(30);
    const chip = async (ten: string) => { const o = g.doc.body.querySelectorAll('button').find((b: any) => b.textContent.replace(/\s/g, ' ') === ten); await g.phat(o, 'click'); };
    const nut = () => g.doc.body.querySelectorAll('button').map((b: any) => b.textContent as string);
    await g.go(g.doc.body.querySelectorAll('textarea')[0], 'thiếu');
    await chip('RP 1.1'); assert(nut().includes('Gửi Head duyệt') && g.chu().includes('Lý do sửa'), `thấp hơn: ${g.chu().slice(0, 600)}`);
    bang(g.doc.body.querySelectorAll('textarea')[0].value, 'thiếu', 'chữ đang gõ');
    await g.bam('Gửi Head duyệt'); await g.yen(20); bang(guiDi.length, 0, 'lý do ngắn thì chưa gửi');
    await chip('RP 1.2'); assert(nut().includes('Xác nhận') && !nut().includes('Gửi Head duyệt'), `bằng: ${nut()}`);
    await chip('RP 1.1'); await g.go(g.doc.body.querySelectorAll('textarea')[0], LY); await g.bam('Gửi Head duyệt'); await g.yen(30);
    bang([guiDi.length, guiDi[0]?.[1].bac, the(x.sid)?.t], [1, 1, 'cho'], 'đã gửi'); assert(g.chu().includes('Đã gửi Head duyệt'), `câu báo: ${g.chu().slice(-300)}`);
  }));

  // ---------------------------------------------------------------- Sửa sau rà N580, N579 (31/12)
  /** Màn Sửa cấp bậc mở từ hồ sơ (`sua: true`), API nối thẳng hàm máy chủ. */
  const moSua = async (x: any) => {
    const goi: any[] = [];
    const api = (m: string, url: string, b?: any) => {
      const u = url.split('?')[0], r = u.match(/^\/yeu-cau\/(\d+)\/rut$/);
      try {
        return lam(() => (u === `/students/${x.sid}/y-thuc` ? { ...xu.yThucHocVien(x.g, x.sid), tuyen: null, daXoa: [] } : r ? yc.rutYeuCau(x.g, Number(r[1]))
          : u === `/students/${x.sid}/y-thuc/khai-bac` ? (goi.push([m, b.bac]), m === 'PUT' ? xu.suaKhaiBac(x.g, x.sid, b) : xu.khaiBac(x.g, x.sid, b)) : []));
      } catch (e: any) { return { ma: e.status ?? 500, than: { error: e.message } }; }
    };
    const g = await moDomGia(`export { KhaiBacPanel } from './modules/yThuc/KhaiBacPanel.tsx';`, { api, toi: x.gvcn });
    await g.ve('KhaiBacPanel', { studentId: x.sid, sua: true, onClose: () => {} }); await g.yen(30);
    const chip = async (ten: string) => { await g.phat(g.doc.body.querySelectorAll('button').find((b: any) => b.textContent.replace(/\s/g, ' ') === ten), 'click'); };
    const nut = () => g.doc.body.querySelectorAll('button').map((b: any) => b.textContent as string);
    return { g, goi, chip, nut };
  };
  await checkAsync('75b-10 · rà P2 màn: mở Sửa cấp bậc, Rút rồi chọn bậc cao hơn: lưu được ngay, không phải đóng mở panel', thuA(async () => {
    const x = dung(); gui(x); const { g, goi, chip, nut } = await moSua(x);
    await g.bam('Rút'); await g.yen(30); bang([the(x.sid).t, E(x.sid).khai], ['tu_dong', null], 'đã rút');
    await chip('RP 2.1 + M'); assert(nut().includes('Xác nhận'), `nút: ${nut()}`); await g.bam('Xác nhận'); await g.yen(30);
    bang([goi, bac(x.sid), E(x.sid).khai?.bac], [[['POST', 4]], 4, 4], 'lưu ngay');
  }));
  await checkAsync('75b-11 · rà P2 màn: Head từ chối lúc panel đang mở: lần bấm đầu báo và tải lại, chọn lại là lưu được', thuA(async () => {
    const x = dung(), r = gui(x); const { g, goi, chip } = await moSua(x);
    lam(() => yc.tuChoiYeuCau(head, r.yeuCauId, 'Hồ sơ trên web đúng rồi'));
    await chip('RP 2.1 + M'); await g.bam('Lưu'); await g.yen(30); bang(bac(x.sid), 2, 'chưa lưu');
    await chip('RP 2.1 + M'); await g.bam('Xác nhận'); await g.yen(30); bang([goi, bac(x.sid)], [[['PUT', 4], ['POST', 4]], 4], 'lưu được');
  }));
  await checkAsync('75b-12 · rà P3 màn: đang chờ Head, chọn bậc bằng hoặc cao hơn bậc đang có: nút Lưu, không đòi lý do; dải đang chờ và nút Rút giữ; chọn thấp hơn thì vẫn Gửi Head duyệt', thuA(async () => {
    const x = dung(); gui(x); const { g, goi, chip, nut } = await moSua(x);
    assert(nut().includes('Gửi Head duyệt') && nut().includes('Rút'), `mở: ${nut()}`);
    await chip('RP 2.1 + M'); assert(nut().includes('Lưu') && !nut().includes('Gửi Head duyệt') && nut().includes('Rút'), `cao hơn: ${nut()}`);
    await chip('RP 1.2'); await g.go(g.doc.body.querySelectorAll('textarea')[0], ''); await g.bam('Lưu'); await g.yen(30);
    bang([goi, bac(x.sid), E(x.sid).khai?.bac, the(x.sid).t], [[['PUT', 2]], 2, 2, 'tu_dong'], 'lưu ngay');
  }));
  check('75b-13 · rà P3: thẻ đang chờ đã lệch bậc (vừa thu hồi, thêm lần xử lý) mà web chưa quét: HV là chưa khai ngay, khai lại được', thu(() => {
    const x = dung(); gui(x); lam(() => xu.thuHoiXuLy(x.g, x.lan[1], { lyDo: 'Bấm nhầm bậc này' }));
    bang([the(x.sid).t, bac(x.sid), E(x.sid).khai, E(x.sid).tungKhai, lam(() => xu.yThucHocVien(x.g, x.sid)).coTheKhai], ['cho', 1, null, false, true], 'thẻ lệch');
    bang(lam(() => xu.khaiBac(x.g, x.sid, { bac: 4 })).guiDuyet ?? false, false, 'khai lại'); quet(); bang([bac(x.sid), the(x.sid).t], [4, 'tu_dong'], 'thẻ cũ tự đóng');
  }));
  check('75b-14 · rà P3: đang chờ Head mà GVCN chọn bậc bằng hoặc cao hơn: đóng thẻ, lưu ngay, không cần lý do; Hoàn tác đưa thẻ về chờ y như cũ; thấp hơn vẫn thay nội dung thẻ', thu(() => {
    for (const k of [2, 4]) {
      const x = dung(), r = gui(x), truoc = one('SELECT * FROM yeu_cau_duyet WHERE id = ?', r.yeuCauId), kq = lam(() => xu.suaKhaiBac(x.g, x.sid, { bac: k, bacCu: 0, bacDangCo: 2 }));
      quet(); bang([kq.guiDuyet ?? false, bac(x.sid), E(x.sid).khai?.bac, E(x.sid).khai?.cho, the(x.sid).t], [false, k, k, null, 'tu_dong'], `chọn ${k}`);
      lam(() => lo.hoanTacCapBacEm(x.g, x.sid, { bac: k })); quet();
      bang([one('SELECT * FROM yeu_cau_duyet WHERE id = ?', r.yeuCauId), bac(x.sid), E(x.sid).khai?.cho?.id], [truoc, 2, r.yeuCauId], `Hoàn tác ${k}`);
      lam(() => yc.duyetYeuCau(head, r.yeuCauId)); bang(bac(x.sid), 1, 'Head vẫn duyệt được');
    }
    const y = dung(), r = gui(y), g2 = lam(() => xu.suaKhaiBac(y.g, y.sid, { bac: 0, ghiChu: LY, bacCu: 0, bacDangCo: 2 })); bang([g2.yeuCauId, E(y.sid).khai?.cho?.bac, bac(y.sid)], [r.yeuCauId, 0, 2], 'thấp hơn');
    /* GVCN mới đóng thẻ của GVCN cũ: người gửi có một tin; Hoàn tác vẫn trả thẻ. */
    const m = nguoi('teacher'); chay('UPDATE teacher_assignments SET user_id = ? WHERE class_id = ?', m, y.l); const gm = loadPrincipal(m); lam(() => xu.suaKhaiBac(gm, y.sid, { bac: 4, bacCu: 0, bacDangCo: 2 }));
    bang([the(y.sid).t, one(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key = ?`, y.gvcn, `duyet_ket_qua:${r.yeuCauId}`).n], ['tu_dong', 1], 'thẻ của GVCN cũ');
    lam(() => lo.hoanTacCapBacEm(gm, y.sid, { bac: 4 })); bang([the(y.sid).t, bac(y.sid)], ['cho', 2], 'Hoàn tác thẻ của GVCN cũ');
    /* Sau lần lưu ngay lại gửi thẻ mới: Hoàn tác lần đầu báo rõ, không đè thẻ mới. */
    lam(() => xu.suaKhaiBac(gm, y.sid, { bac: 4, bacCu: 0, bacDangCo: 2 })); lam(() => xu.suaKhaiBac(gm, y.sid, { bac: 1, ghiChu: LY, bacCu: 4, bacDangCo: 4 }));
    bang([loi(() => lo.hoanTacCapBacEm(gm, y.sid, { bac: 4 }))?.status, E(y.sid).khai?.cho?.bac], [400, 1], 'đã có thẻ mới');
  }));
  check('75b-15 · rà P3 cả lớp: HV đang chờ chọn bậc cao hơn thì lưu ngay, không đòi lý do, Hoàn tác trả thẻ', thu(() => {
    const x = dung(); const r = gui(x), dong = (s: number) => lam(() => lo.loYThucLop(x.g, x.l)).em.find((k: any) => k.studentId === s);
    bang([dong(x.sid).capBac.khai, dong(x.sid).capBac.cho?.id], [null, r.yeuCauId], 'dòng đang chờ: chưa khai, có thẻ');
    const kq = lam(() => lo.loCapBac(x.g, x.l, { em: [{ studentId: x.sid, bac: 4, luc: dong(x.sid).capBac.luc, bacDangCo: 2 }] })).em[0]; bang([kq.ok, !!kq.guiDuyet, bac(x.sid), the(x.sid).t], [true, false, 4, 'tu_dong'], `cả lớp ${JSON.stringify(kq.loi ?? null)}`);
    const h = lam(() => lo.loHoanTacCapBac(x.g, x.l, { em: [{ studentId: x.sid, bac: 4, truoc: kq.truoc ?? null }] })).em[0]; bang([h.ok, the(x.sid).t, bac(x.sid)], [true, 'cho', 2], `Hoàn tác ${JSON.stringify(h.loi ?? null)}`);
  }));
  check('75b-17 · rà P3: Head khai cả lớp, để trống ghi chú: HV thấp hơn bậc đang có vẫn có câu tự điền', thu(() => {
    const y = dung(), x = y; lam(() => lo.loCapBac(head, x.l, { em: [{ studentId: y.sid, bac: 1, luc: null, bacDangCo: 2 }] })); bang([bac(y.sid), E(y.sid).khai?.ghiChu], [1, `Xác nhận theo lớp ${one('SELECT code c FROM classes WHERE id = ?', x.l).c}`], 'Head để trống ghi chú');
  }));

  // ---------------------------------------------------------------- N579 (gọi API thật: máy chủ cuộn lại giao dịch bỏ dở nên các ca này ghi thẳng, tệp có bản dữ liệu riêng)
  const { createApp }: any = await import('../app.ts');
  const { readFileSync }: any = await import('node:fs');
  const CP = one(`SELECT id FROM branches WHERE code = 'CP'`).id as number;
  const may = createApp().listen(0), goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
  const vao = async (userId: number) => (await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) })).headers.get('set-cookie')?.split(';')[0] ?? '';
  const goi = async (cookie: string, method: string, url: string, body?: unknown) => {
    xoaNho(); const r = await fetch(goc + url, { method, headers: { cookie, ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const chu = await r.text(); xoaNho(); let than: any = null; try { than = JSON.parse(chu); } catch { /* không phải JSON */ }
    return { ma: r.status, chu, than };
  };
  /** HV ở lớp chi nhánh CP, TVV mới ở CP; TVV cũ (MB) còn giữ việc Trao đổi với PH của lần xử lý. `kia` = HV khác cùng lớp, không việc nào của TVV cũ. */
  const dungBp = () => {
    const cu = nguoi('consultant'), khac = nguoi('consultant'), moi = nguoi('consultant', 'CP'), gvcn = nguoi('teacher', 'CP'), l = lop(gvcn, CP), sid = em(l, moi, CP), kia = em(l, moi, CP), g = loadPrincipal(gvcn);
    chay(`UPDATE students SET phone = '0900000751', parent_name = 'PH D75B', parent_relation = 'Mẹ', parent_phone = '0900000752' WHERE id = ?`, sid);
    const m = xuLy(g, sid); xuLy(g, kia);
    const viec = one(`SELECT id FROM viec_bao_ph WHERE measure_id = ? AND trang_thai = 'mo'`, m).id as number;
    chay('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?', cu, viec); xoaNho();
    chay('UPDATE learning_cycles SET exam_date = ? WHERE student_id = ?', addDays(TODAY, 40), sid);
    const vp = one('SELECT violation_id v FROM measure_violations WHERE measure_id = ?', m).v as number, ct = one('SELECT id FROM learning_cycles WHERE student_id = ?', sid).id as number;
    return { cu, khac, moi, gvcn, l, sid, kia, m, viec, vp, ct };
  };
  const DOC = (x: any) => [`/students/${x.sid}`, `/students/${x.sid}/violations`, `/students/${x.sid}/y-thuc?pham-vi=tat-ca`, `/students/${x.sid}/lo-trinh`, `/students/${x.sid}/phoi-hop-sos`, `/students/${x.sid}/skill-board`,
    `/students/${x.sid}/s-expert`, `/students/${x.sid}/bai-tren-lop`, `/students/${x.sid}/case-topics`, `/students/${x.sid}/hanh-trinh`, `/students/${x.sid}/su-kien`, `/cycles/${x.ct}`, `/cycles/${x.ct}/tuan-day`, `/violations/${x.vp}`, `/y-thuc/xu-ly/${x.m}`];
  const maCua = async (ck: string, ds: string[]) => { const r: string[] = []; for (const u of ds) r.push(`${(await goi(ck, 'GET', u)).ma} ${u.replace(/\d+/g, 'n')}`); return r; };
  const deu = (r: string[], ma: number, ten: string) => assert(r.every((x) => x.startsWith(`${ma} `)), `${ten}, cần ${ma} hết: ${r.filter((x) => !x.startsWith(`${ma} `)).join(' · ')}`);
  try {
    await checkAsync('75b-6 · N579: TVV cũ còn việc Trao đổi với PH mở: đọc được mọi phần của hồ sơ HV đó, nhãn Chỉ xem, không cờ sửa nào; TVV khác, HV khác, vai khác: 403', async () => {
      const x = dungBp(), ck = await vao(x.cu); deu(await maCua(ck, DOC(x)), 200, 'TVV cũ');
      const h = (await goi(ck, 'GET', `/students/${x.sid}`)).than; bang([h.viewer.chiXemCaCn, h.lienHe?.phone], [true, '0900000751'], 'nhãn Chỉ xem, SĐT HV');
      const bat = Object.entries(h.viewer).filter(([k, v]) => v === true && /^(can|coThe|duoc|nhap|doi|sua|them|xoa)/i.test(k)).map(([k]) => k); assert(!bat.length, `cờ sửa còn bật: ${bat}`);
      const y = (await goi(ck, 'GET', `/students/${x.sid}/y-thuc`)).than; bang([y.canManage, y.canRecord, y.coTheKhai, y.canSuaKhai, y.qlApThang, y.moHopDuyet], [false, false, false, false, false, false], 'cờ Ý thức');
      deu(await maCua(await vao(x.khac), DOC(x)), 403, 'TVV khác');
      const kia = { ...x, sid: x.kia, ct: one('SELECT id FROM learning_cycles WHERE student_id = ?', x.kia).id, m: one('SELECT id FROM discipline_measures WHERE student_id = ?', x.kia).id, vp: one('SELECT id FROM violations WHERE student_id = ?', x.kia).id };
      deu(await maCua(ck, DOC(kia)), 403, 'HV khác cùng lớp');
      for (const role of ['teacher', 'scheduler', 'office_admin', 'cx']) { const u = nguoi(role); chay('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?', u, x.viec); bang((await goi(await vao(u), 'GET', `/students/${x.sid}`)).ma, 403, `vai ${role} giữ việc`); }
      bang((await goi(ck, 'GET', `/students/${x.sid}`)).ma, 403, 'việc đã giao người khác');
      /* Việc giao tay cho TVV chưa từng phụ trách HV: làm được việc, không mở được hồ sơ. TVV đang đứng tên HV thì giao tay vẫn xem được. */
      const tay = (u: number, tvv: number) => { chay('UPDATE viec_bao_ph SET phu_trach_id = ?, giao_boi = ? WHERE id = ?', u, x.gvcn, x.viec); chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', tvv, x.sid); };
      tay(x.khac, x.moi); deu(await maCua(await vao(x.khac), DOC(x)), 403, 'TVV khác được giao tay');
      tay(x.cu, x.cu); bang((await goi(ck, 'GET', `/students/${x.sid}`)).ma, 200, 'TVV còn đứng tên HV, việc giao tay');
    });
    await checkAsync('75b-7 · N579: việc xong, bỏ hoặc giao người khác thì hết quyền xem ngay ở mọi đường; mở lại thì xem được lại; TVV cũ hết vai thì không', async () => {
      const x = dungBp(), ck = await vao(x.cu), ma = async () => (await goi(ck, 'GET', `/students/${x.sid}`)).ma;
      const xong = await goi(ck, 'POST', `/giao-viec/bao_ph/${x.viec}/hoan-thanh`, { xong: true, ketQua: 'Đã gọi PH, PH hẹn nhắc HV nộp bài.' });
      if (xong.ma !== 200) { await goi(ck, 'PUT', `/giao-viec/bao_ph/${x.viec}/chu`, { khoi: 'ket_qua', noiDung: 'Đã gọi PH, PH hẹn nhắc HV nộp bài.', noiDungCu: null }); const l2 = await goi(ck, 'POST', `/giao-viec/bao_ph/${x.viec}/hoan-thanh`, { xong: true }); bang(l2.ma, 200, `Hoàn thành: ${l2.chu.slice(0, 200)}`); }
      bang(one('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', x.viec).t, 'xong', 'đã xong'); deu(await maCua(ck, DOC(x)), 403, 'việc xong');
      bang([(await goi(ck, 'POST', `/giao-viec/bao_ph/${x.viec}/hoan-thanh`, { xong: false })).ma, await ma()], [200, 200], 'mở lại');
      const dat = (sql: string, ...a: unknown[]) => { chay(sql, ...a); xoaNho(); };
      dat(`UPDATE viec_bao_ph SET trang_thai = 'bo' WHERE id = ?`, x.viec); deu(await maCua(ck, DOC(x)), 403, 'việc bỏ');
      dat(`UPDATE viec_bao_ph SET trang_thai = 'mo', phu_trach_id = ? WHERE id = ?`, x.moi, x.viec); deu(await maCua(ck, DOC(x)), 403, 'giao người khác');
      dat('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?', x.cu, x.viec); bang(await ma(), 200, 'giao lại');
      dat(`UPDATE user_roles SET status = 'revoked' WHERE user_id = ?`, x.cu); assert([401, 403].includes(await ma()), 'hết vai TVV');
    });
    await checkAsync('75b-8 · N579: mọi đường ghi, danh sách, tìm, xuất Excel trả lời TVV cũ y như TVV không giữ việc nào; dữ liệu không đổi', async () => {
      const x = dungBp(), ck = await vao(x.cu), ck2 = await vao(x.khac), n = one('SELECT full_name n FROM students WHERE id = ?', x.sid).n as string;
      const than: Record<string, unknown> = { fullName: 'Đổi tên D75B', note: 'x', bac: 4, ghiChu: 'Hồ sơ giấy ghi WL1', lyDo: 'Thử ghi D75B', violationIds: [x.vp], kind: 'wl1', status: 'paused', targetScore: 7, toClassId: x.l, tuan: T2, skill: 'reading', nhanXet: 'x', maXacNhan: 'x' };
      const duong = [...readFileSync('server/src/routes/index.ts', 'utf8').matchAll(/^api\.(post|put|patch|delete)\('(\/(?:students|cycles|violations|discipline-measures)\/:id[^']*)'/gm)].map((r: any) => [r[1].toUpperCase(), r[2]] as const);
      assert(duong.length > 50, `đọc được ${duong.length} đường ghi`);
      const chup = () => JSON.stringify(['students', 'learning_cycles', 'violations', 'discipline_measures', 'enrollments', 'yeu_cau_duyet', 'y_thuc_khai_bac'].map((b) => all(`SELECT * FROM ${b} WHERE ${b === 'students' ? 'id' : b === 'yeu_cau_duyet' ? 'hoc_vien_id' : 'student_id'} = ?`, x.sid)));
      const truoc = chup(), lech: string[] = [];
      for (const [m, u] of duong) {
        const url = u.replace(':id', String(u.startsWith('/students') ? x.sid : u.startsWith('/cycles') ? x.ct : u.startsWith('/violations') ? x.vp : x.m)).replace(/:\w+/g, '1');
        const [a, b] = [await goi(ck, m, url, than), await goi(ck2, m, url, than)];
        if (a.ma !== b.ma || a.ma < 400) lech.push(`${m} ${u}: ${a.ma} | ${b.ma} ${a.chu.slice(0, 80)}`);
      }
      assert(!lech.length, lech.join('\n      ')); assert(chup() === truoc, 'dữ liệu HV đổi');
      for (const [m, u, b] of [['PATCH', `/students/${x.sid}`, { phone: '0911111111' }], ['PATCH', `/students/${x.sid}`, { fullName: 'Đổi tên D75B' }], ['POST', `/students/${x.sid}/y-thuc/khai-bac`, { bac: 4 }], ['POST', `/students/${x.sid}/bai-tren-lop`, { ...than, classId: x.l }],
        ['PATCH', `/violations/${x.vp}`, than], ['DELETE', `/violations/${x.vp}`, undefined]] as const) { const r = await goi(ck, m, u, b); assert(r.ma === 403, `${m} ${u}: ${r.ma} ${r.chu.slice(0, 120)}`); }
      const xl = await goi(ck, 'POST', '/hoc-vien-lop/xuat', {}); assert(!xl.chu.includes(n), 'xuất Excel lộ HV');
      for (const u of ['/students', '/students?gon=1', '/hoc-vien-lop', '/hoc-vien-lop/ids', `/tim/hoc-vien?q=${encodeURIComponent(n)}`, `/students?q=${encodeURIComponent(n)}`]) { const r = await goi(ck, 'GET', u); assert(!r.chu.includes(n), `${u}: lộ HV`); }
      deu(await maCua(ck, [`/classes/${x.l}/overview`, `/students/${x.sid}/lich-su-sua`, `/students/${x.sid}/handover`, `/students/${x.sid}/xoa`]), 403, 'đường không mở');
    });
    await checkAsync('75b-16 · rà P3: quyền xem của N579 chỉ cho hồ sơ HV: danh sách kỹ năng của lớp cũ, Phân tích kỹ năng vẫn coi là không mở được hồ sơ; GV cùng chi nhánh như cũ', thuA(async () => {
      const { hvXemDuoc }: any = await import('../phanTich/kyNangPa.ts'), { can, moXemCaCn }: any = await import('../permissions.ts'), { PERMISSIONS }: any = await import('../../../shared/domain/index.ts');
      const x = dungBp(), gv = loadPrincipal(nguoi('teacher', 'CP')), cu = loadPrincipal(x.cu);
      bang([[...lam(() => hvXemDuoc(cu, [x.sid, x.kia]))], [...lam(() => hvXemDuoc(gv, [x.sid, x.kia]))]], [[], [x.sid, x.kia]], 'mở được hồ sơ');
      assert(lam(() => can(moXemCaCn(cu), PERMISSIONS.STUDENT_VIEW, { studentId: x.sid })), 'hồ sơ HV vẫn mở');
    }));
    await checkAsync('75b-9 · N579: một câu cho cả request, không theo số HV; quyền khác và người không bật cờ đọc không đổi', thuA(async () => {
      const { can, moXemCaCn, khongQuyenTam, boLopCu }: any = await import('../permissions.ts'), { PERMISSIONS }: any = await import('../../../shared/domain/index.ts'), { chayTrongRequest, soCauSql }: any = await import('../platform/nguCanhRequest.ts');
      const x = dungBp(), p = loadPrincipal(x.cu), mo = moXemCaCn(p), hoi = (q: string, ctx: any, ai: any) => lam(() => can(ai, q, ctx));
      assert(hoi(PERMISSIONS.STUDENT_VIEW, { studentId: x.sid }, mo) && hoi(PERMISSIONS.ATTEMPT_VIEW, { studentId: x.sid, classId: x.l }, mo), 'có cờ: mở');
      for (const [t, ai] of [['không cờ', p], ['quyền ghi', khongQuyenTam(mo)], ['danh sách', boLopCu(mo)]] as const) assert(!hoi(PERMISSIONS.STUDENT_VIEW, { studentId: x.sid }, ai), t);
      assert(!hoi(PERMISSIONS.STUDENT_VIEW, { classId: x.l }, mo) && !hoi(PERMISSIONS.STUDENT_VIEW, { branchId: CP }, mo), 'chỉ theo HV');
      const khac = Object.values(PERMISSIONS).filter((q: any) => q !== PERMISSIONS.STUDENT_VIEW && q !== PERMISSIONS.ATTEMPT_VIEW && hoi(q, { studentId: x.sid }, mo)); assert(!khac.length, `quyền khác: ${khac}`);
      const { vaiPhVoiEm }: any = await import('../permissions.ts'), kia = em(x.l, x.moi, CP);
      bang([mo, p, moXemCaCn(loadPrincipal(x.khac))].map((ai) => lam(() => vaiPhVoiEm(ai, x.sid))).concat([lam(() => vaiPhVoiEm(mo, kia))]), [['consultant'], [], [], []], 'thấy số PH: chỉ TVV còn việc, chỉ HV đó, chỉ đường đọc');
      const hv = [x.sid, ...Array.from({ length: 12 }, () => em(x.l, x.moi, CP))];
      const { napTruocPhamVi }: any = await import('../permissions.ts');
      const dem = (ds: number[]) => chayTrongRequest('GET', () => { napTruocPhamVi(ds); const c = soCauSql(); for (const s of ds) can(mo, PERMISSIONS.STUDENT_VIEW, { studentId: s }); return soCauSql() - c; });
      bang([dem(hv.slice(0, 1)), dem(hv)], [1, 1], 'số câu 1 HV, 13 HV');
    }));
  } finally { await new Promise((r) => may.close(r)); }
}
