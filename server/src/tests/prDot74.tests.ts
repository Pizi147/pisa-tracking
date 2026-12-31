/**
 * PHÉP KIỂM ĐỢT 74 (N574, chủ SP 30/12): bấm ô tròn trong Tuyến là hoàn thành việc con. Cờ `ht` của từng bước do máy chủ tính, khớp nút Hoàn thành ở khung của chính việc đó;
 * thiếu Kết quả thì `kq`; bấm lại là mở lại; bấm đôi không ghi hai lần. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { readFileSync } from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot74Tests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 74 · Ô tròn trong Tuyến (N574)');
  const intake: any = await import('../classes/intake.ts'), viol: any = await import('../yThuc/violations.ts'), xu: any = await import('../yThuc/xuLy.ts');
  const gv: any = await import('../worklist/giaoViec.ts'), ht: any = await import('../worklist/hoanThanh.ts'), th: any = await import('../yThuc/tinhHinh.ts');
  const tu: any = await import('../yThuc/tuyen.ts'), bp: any = await import('../yThuc/baoPhTvv.ts'), accounts: any = await import('../platform/accounts.ts'), mg: any = await import('../worklist/mgmttasks.ts'), mw: any = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const doc = <T = any>(fn: () => T): T => { xoaNho(); try { return chayTrongRequest('GET', fn); } finally { xoaNho(); } };
  const ghi = <T = any>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { ghi(fn); return 200; } catch (e: any) { return e?.status ?? 500; } };
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const gvcn = P.coreTeacher;
  const TVV = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).id as number;
  const tvv = loadPrincipal(TVV);
  let seq = 0;
  const em = () => {
    seq += 1;
    const ten = `D74 ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d74-${ten}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(TVV, sid);
    xoaNho();
    return sid;
  };
  /** Lần xử lý có việc Trao đổi với PH của TVV. */
  const xuLy = (sid = em()) => {
    const v = ghi(() => viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten: 'Thiếu bài', occurredOn: addDays(TODAY, -1) }).violation.id as number);
    const mid = ghi(() => xu.xacNhanXuLy(gvcn, sid, { violationIds: [v], performedOn: TODAY, performerName: null, note: 'Nhờ TVV báo PH' }).id as number);
    return { sid, mid, bp: one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', mid).id as number, k: { loai: 'vi_pham', khoa: String(mid) } };
  };
  const tuyen = (p: any, k: any): any => doc(() => tu.tuyenTheoKhoa(p, k));
  const buoc = (p: any, k: any, loai: string, id: number): any => tuyen(p, k)?.buoc.find((b: any) => b.viec?.loai === loai && b.viec.id === id);
  const KHONG_BP = ['mgmt', 'bao_ph', 'phoi_hop', 'tinh_hinh', 'meeting', 'nhan_tin'];
  /** Nút Hoàn thành ở khung của chính việc: không mở được khung = không bấm được. */
  const khung = (p: any, loai: string, id: number): { coThe: boolean; g: any } => {
    try {
      if (loai === 'mgmt') { const g = doc(() => mg.mgmtTaskDetail(p, id)); return { coThe: g.viewer.canXong, g }; }
      const g = doc(() => gv.xemGiaoViec(p, loai, id)); return { coThe: !!g.hoanThanh?.coThe, g: { ...g, chiGan: loai === 'bao_ph' && !!doc(() => bp.xemViecBaoPh(p, id)).ganTvv?.headGiu } };
    } catch { return { coThe: false, g: null }; }
  };
  const NGUOI: [string, any][] = [['admin', P.admin], ['head', P.mbManager], ['headKhac', P.cpManager], ['gvcn', gvcn], ['gvbm', P.subjectTeacher], ['s', P.sTeacher], ['tvv', tvv],
    ...all(`SELECT MIN(ur.user_id) u, r.key k FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id AND u.status = 'active' AND u.deleted_at IS NULL
      WHERE ur.status = 'active' AND r.key IN ('scheduler', 'cx', 'branch_director', 'lead_consultant') GROUP BY r.key, ur.branch_id`).map((r): [string, any] => [`${r.k}:${r.u}`, loadPrincipal(r.u)])];
  const khoaTat = () => [...all("SELECT id FROM discipline_measures WHERE status != 'nhap' ORDER BY id DESC LIMIT 25").map((r) => ({ loai: 'vi_pham', khoa: String(r.id) })),
    ...all('SELECT DISTINCT attempt_id id FROM sos_coordination_actions ORDER BY 1 DESC LIMIT 25').map((r) => ({ loai: 'phoi_hop', khoa: String(r.id) })),
    ...all('SELECT id FROM tinh_hinh_hoc_tap ORDER BY id DESC LIMIT 15').map((r) => ({ loai: 'tinh_hinh', khoa: String(r.id) })),
    ...all('SELECT MIN(id) id FROM lenh_chuyen_lop GROUP BY lop_nguon_id, ngay_ra_lenh ORDER BY 1 DESC LIMIT 10').map((r) => ({ loai: 'chuyen_lop_lo', khoa: String(r.id) })),
    ...all("SELECT id FROM viec_nhan_tin WHERE loai = 'doi_gv' ORDER BY id DESC LIMIT 5").map((r) => ({ loai: 'doi_gv', khoa: String(r.id) }))];
  /** Bước không có ô bấm dù khung bấm được (kế hoạch mục Luật 2): chưa sinh việc, đã bỏ, chờ duyệt bỏ, bước gộp nhiều HV, Head chỉ gán TVV, GVCN chọn bước SOS,
   *  dòng cũ "Chưa liên hệ được", Xếp lịch họp đã tự xong, việc của lần xử lý không còn hiệu lực. */
  const loaiTru = (b: any, g: any): string | null => (b.trangThai === 'cho' || b.trangThai === 'bo' ? 'trạng thái' : b.them?.choBo ? 'chờ duyệt bỏ' : (b.viec.cung?.length ?? 0) > 1 ? 'gộp' : g?.chiGan ? 'gán TVV'
    : g?.chonBuoc ? 'chọn bước' : /:l\d+$/.test(b.khoa) ? 'dòng cũ' : null);
  const soat = (dsKhoa: any[]) => {
    const dem = { bam: 0, khong: 0, loai: new Set<string>(), tru: {} as Record<string, number> }, sai: string[] = [];
    for (const [ten, p] of NGUOI) for (const k of dsKhoa) for (const b of tuyen(p, k)?.buoc ?? []) {
      if (!b.viec || !KHONG_BP.includes(b.viec.loai)) { if (b.ht) sai.push(`${ten} ${k.loai}:${k.khoa} ${b.khoa}: bước không có nút Hoàn thành mà có ô bấm`); continue; }
      const x = khung(p, b.viec.loai, b.viec.id), vi = loaiTru(b, x.g);
      const tuXong = b.viec.loai === 'meeting' && b.trangThai === 'xong' && one(`SELECT 1 x FROM meeting_phan a JOIN meeting_phan c ON c.phan = 'ket_qua' AND c.trang_thai = 'xong' AND (c.phoi_hop_id = a.phoi_hop_id OR c.xu_ly_id = a.xu_ly_id) WHERE a.id = ? AND a.phan = 'xep_lich'`, b.viec.id);
      const hetHan = b.viec.loai === 'bao_ph' && one(`SELECT 1 x FROM viec_bao_ph v JOIN discipline_measures m ON m.id = v.measure_id WHERE v.id = ? AND m.status NOT IN ('done', 'da_duyet')`, b.viec.id);
      const can = x.coThe && !b.viec.xem && !vi && !tuXong && !hetHan;
      if (vi) dem.tru[vi] = (dem.tru[vi] ?? 0) + 1;
      if (can) { dem.bam += 1; dem.loai.add(b.viec.loai); } else dem.khong += 1;
      if (!!b.ht !== can) sai.push(`${ten} ${k.loai}:${k.khoa} ${b.khoa} (${b.trangThai}): ô ${!!b.ht}, khung ${x.coThe}${vi ? `, trừ vì ${vi}` : ''}`);
    }
    assert(!sai.length, `${sai.length} bước lệch: ${sai.slice(0, 6).join(' | ')}`);
    return dem;
  };

  check('D74-1 · Mọi vai × mọi tuyến của dữ liệu mẫu: ô bấm được đúng khi người xem bấm được Hoàn thành ở khung của việc đó', thu(() => {
    const x = xuLy();
    ghi(() => mg.createMgmtTask(P.admin, { title: 'D74 việc con', due: addDays(TODAY, 3), chaLoai: 'bao_ph', chaId: x.bp, assigneeUserId: P.subjectTeacher.userId }));
    const d = soat([x.k, ...khoaTat()]);
    assert(d.bam > 20 && d.khong > 20, `mẫu quá ít: ${JSON.stringify(d)}`);
    for (const l of ['mgmt', 'bao_ph', 'phoi_hop', 'meeting']) assert(d.loai.has(l), `dữ liệu mẫu không có bước ${l} bấm được: ${[...d.loai]}`);
  }));

  check('D74-2 · Thiếu Kết quả bắt buộc thì `kq`; ghi rồi thì hết; xong vẫn bấm lại được; bấm đôi chỉ ghi một lần', thu(() => {
    const x = xuLy(), o = () => buoc(tvv, x.k, 'bao_ph', x.bp);
    bang([o().trangThai, o().ht], ['dang', { kq: true }], 'chưa có Kết quả');
    assert(ma(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: true })) === 400, 'máy chủ vẫn chặn khi thiếu Kết quả');
    ghi(() => ht.suaKhoiChu(tvv, 'bao_ph', x.bp, { khoi: 'ket_qua', noiDung: 'Đã báo PH', noiDungCu: null }));
    bang([o().trangThai, o().ht], ['dang', {}], 'có Kết quả');
    ghi(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: true }));
    const lan = () => one("SELECT COUNT(*) n FROM viec_bao_ph_lan WHERE viec_id = ?", x.bp).n as number, n = lan();
    assert(ghi(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: true })).daCo === true && lan() === n, 'bấm đôi không ghi lần hai');
    bang([o().trangThai, o().ht], ['xong', {}], 'xong rồi vẫn bấm lại được');
    ghi(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: false, nhanh: true }));
    bang([o().trangThai, o().ht], ['dang', {}], 'Hoàn tác');
  }));

  check('D74-3 · Người chỉ theo dõi, GV bộ môn, Head chi nhánh khác: không có ô bấm', thu(() => {
    const x = xuLy();
    ghi(() => gv.themTheoDoi(P.admin, 'bao_ph', x.bp, { userIds: [P.subjectTeacher.userId] }));
    assert(buoc(tvv, x.k, 'bao_ph', x.bp).ht, 'TVV bấm được');
    for (const [ten, p] of [['người theo dõi', P.subjectTeacher], ['GVCN', gvcn], ['Head chi nhánh khác', P.cpManager]] as [string, any][]) assert(!buoc(p, x.k, 'bao_ph', x.bp)?.ht, `${ten} không bấm được`);
  }));

  check('D74-4 · Người phụ trách lúc xong vẫn mở lại được từ Tuyến sau khi việc đổi người', thu(() => {
    const x = xuLy(), la = P.subjectTeacher;
    ghi(() => gv.doiPhuTrach(P.admin, 'bao_ph', x.bp, { userId: la.userId, phuTrachCu: null }));
    ghi(() => ht.suaKhoiChu(la, 'bao_ph', x.bp, { khoi: 'ket_qua', noiDung: 'Đã báo PH', noiDungCu: null }));
    ghi(() => ht.hoanThanhViec(la, 'bao_ph', x.bp, { xong: true }));
    ghi(() => gv.doiPhuTrach(P.admin, 'bao_ph', x.bp, { userId: TVV, phuTrachCu: la.userId }));
    assert(!buoc(la, x.k, 'bao_ph', x.bp)?.ht, 'chưa chốt người lúc xong');
    conn.prepare("INSERT INTO viec_xong_nguoi (khoa, nguoi, xong, cn) VALUES (?, ?, ?, (SELECT id FROM branches WHERE code = 'MB'))").run(`bao-ph:${x.bp}`, la.userId, TODAY);
    assert(khung(la, 'bao_ph', x.bp).coThe && !!buoc(la, x.k, 'bao_ph', x.bp)?.ht, 'người lúc xong');
  }));

  check('D74-5 · Việc con giao tay: người nhận và người giữ việc chính có ô bấm kèm bản đang xem; bấm hai người thì người sau nhận 409, một dòng lịch sử', thu(() => {
    const x = xuLy(), la = P.subjectTeacher;
    const id = ghi(() => mg.createMgmtTask(P.admin, { title: 'D74 con', due: addDays(TODAY, 3), chaLoai: 'bao_ph', chaId: x.bp, assigneeUserId: la.userId }).id as number);
    const pb = one('SELECT updated_at u FROM tasks WHERE id = ?', id).u;
    bang([la, tvv, P.admin].map((p) => buoc(p, x.k, 'mgmt', id)?.ht), [{ pb, cb: true }, { pb, cb: true }, { pb, cb: true }], 'ô bấm');
    conn.prepare("UPDATE tasks SET updated_at = '2026-01-01T00:00:00.000Z' WHERE id = ?").run(id);
    const cu = buoc(la, x.k, 'mgmt', id).ht.pb;
    ghi(() => mg.updateMgmtTask(la, id, { progress: 'done', phienBan: cu }));
    assert(ma(() => mg.updateMgmtTask(tvv, id, { progress: 'done', phienBan: cu })) === 409, 'người sau: 409');
    assert(one("SELECT COUNT(*) n FROM task_history WHERE task_id = ? AND field = 'progress' AND new_value = 'done'", id).n === 1, 'một dòng lịch sử');
    assert(buoc(la, x.k, 'mgmt', id).ht, 'xong rồi vẫn mở lại được');
  }));

  check('D74-10 · Việc con giao tay chưa bắt đầu mang cờ `cb`: Hoàn tác trên toast về đúng chưa bắt đầu, không thành Đang làm', thu(() => {
    const x = xuLy();
    const m = ghi(() => mg.createMgmtTask(P.mbManager, { title: 'D74 cb', chaLoai: 'bao_ph', chaId: x.bp, assigneeUserId: gvcn.userId, due: addDays(TODAY, 3) }).id as number);
    assert(buoc(gvcn, x.k, 'mgmt', m)?.ht?.cb === true, 'chưa bắt đầu: có cb');
    ghi(() => mg.updateMgmtTask(gvcn, m, { progress: 'done' }));
    assert(buoc(gvcn, x.k, 'mgmt', m)?.ht && !buoc(gvcn, x.k, 'mgmt', m).ht.cb, 'xong: không cb');
    ghi(() => mg.updateMgmtTask(gvcn, m, { progress: 'not_started', nhanh: true }));
    bang(one('SELECT progress FROM tasks WHERE id = ?', m).progress, 'not_started', 'Hoàn tác');
  }));

  check('D74-11 · Web: một đường ghi (`hoanThanhGv`, `/mgmt-tasks/:id/update` kèm `phienBan`), thẻ Chờ duyệt và khối chọn bước chỉ để xem, ô Kết quả là ô của khung việc', () => {
    const w = (f: string) => readFileSync(`web/src/modules/${f}`, 'utf8');
    const hook = w('congViec/hoanThanhBuoc.tsx'), khoi = w('yThuc/KhoiTuyen.tsx');
    assert(hook.includes('hoanThanhGv(') && !hook.includes('/hoan-thanh') && /\/update`[^;]*phienBan/.test(hook), 'đường ghi');
    assert(/<OKetQua /.test(hook) && hook.includes('thaoTacChung.suaChu'), 'ô Kết quả');
    assert(/<KhoiTuyen [^>]*chiXem/.test(w('duyet/TheYeuCau.tsx')) && /chiXem \|\| chon/.test(khoi), 'chỉ xem');
    assert(w('congViec/KhoiGiaoViec.tsx').includes('<HtViecNay.Provider'), 'bước của việc đang mở = nút đầu khung');
  });

  const tuyenN: any = await (await import('./prDot25d.tests.ts')).napVe('KhoiTuyen', 'yThuc');
  check('D74-13 · Tuyến của lớp (Chuyển lớp nhiều HV, Đổi GV: máy chủ trả `em` null) vẫn vẽ được, bước có cờ là nút, bước không có cờ chỉ để xem', () => {
    const b = (khoa: string, id: number, ht?: object) => ({ khoa, ten: `Bước ${khoa}`, trangThai: 'dang', chiTiet: null, nguoi: null, ngay: null, han: null, noiDung: null, coNoiDung: false, laToi: true, viec: { loai: 'nhan_tin', id }, ...(ht && { ht }) });
    const h: string = tuyenN.ve({ tuyen: { loai: 'doi_gv', khoa: '1', tieuDe: 'Đổi GV', em: null, xong: 0, tong: 2, soDang: 2, ketThuc: false, buoc: [b('A', 1, {}), b('B', 2)] } });
    assert(h.includes('aria-label="Hoàn thành Bước A"') && !h.includes('Hoàn thành Bước B'), h.slice(0, 600));
  });

  check('D74-6 · Việc con của việc giao tay (khung không có tuyến máy chủ): từng việc con mang cờ như khung của nó, cả khi mở từ việc con', thu(() => {
    const la = P.subjectTeacher, giao = (o: object) => ghi(() => mg.createMgmtTask(P.admin, { title: 'D74', due: addDays(TODAY, 3), ...o }).id as number);
    const cha = giao({ assigneeUserId: gvcn.userId }), a = giao({ parentTaskId: cha, assigneeUserId: la.userId }), b = giao({ parentTaskId: cha, assigneeUserId: tvv.userId });
    const chaPb = one('SELECT updated_at u FROM tasks WHERE id = ?', cha).u;
    for (const [ten, p] of [['admin', P.admin], ['gvcn', gvcn], ['la', la], ['tvv', tvv]] as [string, any][]) {
      const can = [a, b].map((i) => khung(p, 'mgmt', i).coThe);
      try { bang(doc(() => mg.mgmtTaskDetail(p, cha)).subtasks.map((s: any) => !!s.ht), can, `${ten} mở việc chính`); } catch (e: any) { if (e?.status !== 403) throw e; }
      let con: any = null;
      try { con = doc(() => mg.mgmtTaskDetail(p, a)).cha; } catch (e: any) { if (e?.status !== 403) throw e; }
      if (con) { bang(con.tuyen.con.map((s: any) => !!s.ht), can, `${ten} mở việc con`); bang(con.tuyen.ht ?? null, khung(p, 'mgmt', cha).coThe ? { pb: chaPb, cb: true } : null, `${ten}: bước Thực hiện của việc chính`); }
    }
  }));

  check('D74-7 · Xếp lịch họp đã tự xong theo Kết quả họp (N67) thì ô chỉ để xem; Kết quả họp mở lại rồi thì bấm được', thu(() => {
    const m = one(`SELECT k.id kq, x.id xl, a.attempt_id luot FROM meeting_phan k JOIN meeting_phan x ON x.phoi_hop_id = k.phoi_hop_id AND x.phan = 'xep_lich' JOIN sos_coordination_actions a ON a.id = k.phoi_hop_id
      WHERE k.phan = 'ket_qua' AND k.trang_thai = 'mo' AND a.status = 'pending' ORDER BY k.id LIMIT 1`);
    assert(m, 'dữ liệu mẫu cần một buổi họp SOS đủ hai phần còn mở');
    const k = { loai: 'phoi_hop', khoa: String(m.luot) }, o = (id: number) => buoc(P.admin, k, 'meeting', id);
    assert(o(m.kq)?.ht?.kq === true, `Kết quả họp trống: ${JSON.stringify(o(m.kq)?.ht)}`);
    ghi(() => ht.suaKhoiChu(P.admin, 'meeting', m.kq, { khoi: 'ket_qua', noiDung: 'HV hứa học đủ bài', noiDungCu: null }));
    ghi(() => ht.hoanThanhViec(P.admin, 'meeting', m.kq, { xong: true }));
    bang([o(m.xl)?.trangThai, o(m.xl)?.ht ?? null, !!o(m.kq)?.ht], ['xong', null, true], 'Kết quả họp xong');
    ghi(() => ht.hoanThanhViec(P.admin, 'meeting', m.kq, { xong: false, nhanh: true }));
    assert(o(m.xl)?.ht, 'mở lại Kết quả họp thì Xếp lịch bấm được');
  }));

  check('D74-8 · Lần xử lý đã thu hồi: việc của lần đó không có ô bấm; tình hình học tập: GVCN bấm được, cần Kết quả', thu(() => {
    const x = xuLy();
    conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ?").run(x.bp);
    assert(buoc(tvv, x.k, 'bao_ph', x.bp).ht, 'còn hiệu lực');
    conn.prepare("UPDATE discipline_measures SET status = 'thu_hoi' WHERE id = ?").run(x.mid);
    assert(!buoc(tvv, x.k, 'bao_ph', x.bp)?.ht, 'đã thu hồi');
    const id = ghi(() => th.guiTinhHinh(tvv, { chieu: "tvv_gvcn", studentIds: [x.sid], noiDung: "HV học thế nào" }).ids[0] as number), k = { loai: 'tinh_hinh', khoa: String(id) };
    bang([buoc(gvcn, k, 'tinh_hinh', id).ht, buoc(tvv, k, 'tinh_hinh', id).ht ?? null], [{ kq: true }, null], 'tình hình');
  }));

  check('D74-12 · Hai việc Trao đổi với PH của một HV cùng nguồn: mỗi dòng thêm mấy chữ đầu của nội dung (tình hình học tập) hoặc tên vi phạm; trùng cả chữ thì kèm ngày; việc đứng một mình thì không', thu(() => {
    const cv = (p: any) => doc(() => mw.myWork(p, { nguoi: 'toi' })).items as any[];
    const cua = (sid: number) => cv(tvv).filter((x) => x.group === 'bao_ph_yt' && x.studentId === sid).sort((a, b) => a.viecId - b.viecId).map((x) => x.phanBiet ?? null);
    const sid = em(), mot = em();
    ghi(() => th.guiTinhHinh(gvcn, { chieu: 'gv_tvv', studentIds: [sid, mot], noiDung: '**Writing** tiến bộ chậm' }));
    bang(cua(sid), [null], 'một việc');
    ghi(() => th.guiTinhHinh(gvcn, { chieu: 'gv_tvv', studentIds: [sid], noiDung: 'Nghỉ học hai buổi liền, HV nói bận việc gia đình nên chưa làm bài tập' }));
    const hai = cua(sid);
    assert(hai[0] === 'Writing tiến bộ chậm' && /^Nghỉ học hai buổi liền/.test(hai[1]) && hai[1].length <= 41 && hai[1].endsWith('…'), JSON.stringify(hai));
    bang(cua(mot), [null], 'HV khác');
    const mau = em(), dau = 'L: làm đủ bài, nghe tốt phần 1 và 2, cần luyện phần 3';
    for (const r of ['R: đọc chậm', 'R: đọc nhanh hơn tuần trước']) ghi(() => th.guiTinhHinh(gvcn, { chieu: 'gv_tvv', studentIds: [mau], noiDung: `${dau}\n${r}` }));
    bang(cua(mau), ['…R: đọc chậm', '…R: đọc nhanh hơn tuần trước'], 'mở đầu giống nhau: lấy từ chỗ khác');
    const v = em(), ngay = (n: number) => addDays(TODAY, n).split('-').reverse().map((x: string) => x.slice(-2)).join('/');
    const vp = [-1, -2].map((n, i) => ghi(() => viol.recordViolation(P.subjectTeacher, { studentId: v, category: i ? 'attendance' : 'homework', ten: i ? 'Đi muộn' : 'Thiếu bài', occurredOn: addDays(TODAY, n) }).violation.id as number));
    const [l1, l2] = vp.map((id) => ghi(() => xu.xacNhanXuLy(gvcn, v, { violationIds: [id], performedOn: TODAY, performerName: null, note: '' }).id as number));
    conn.prepare("UPDATE violations SET ten = 'Thiếu bài' WHERE id = ?").run(vp[1]);
    conn.prepare('UPDATE discipline_measures SET (kind, custom_name) = (SELECT kind, custom_name FROM discipline_measures WHERE id = ?) WHERE id = ?').run(l1, l2);
    bang(cua(v), [`Thiếu bài · ${ngay(-1)}`, `Thiếu bài · ${ngay(-2)}`], 'vi phạm cùng bậc, cùng tên');
    const w = readFileSync('web/src/modules/congViec/DanhSachViec.tsx', 'utf8');
    assert(/function chuO\(.{0,900}it\.phanBiet/s.test(w), 'web ghi chữ này ở ô Việc');
  }));

  check('D74-14 · HV chưa có TVV, Lead TVV đang giữ việc Trao đổi với PH: ô tròn của Lead bấm được như nút ở khung; Head giữ (chỉ gán TVV) thì ô chỉ để xem', thu(() => {
    const x = xuLy();
    const LEAD = ghi(() => accounts.createAccount(P.admin, { email: `d74.lead${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d74', fullName: 'Lead D74', roles: [{ role: 'lead_consultant', branches: ['MB'] }] }).userId as number), lead = loadPrincipal(LEAD);
    const dat = (luat: number | null) => { conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(x.sid); conn.prepare('UPDATE viec_bao_ph SET nguoi_luat = ? WHERE id = ?').run(luat, x.bp); };
    dat(LEAD);
    assert(khung(lead, 'bao_ph', x.bp).coThe && buoc(lead, x.k, 'bao_ph', x.bp).ganTvv, 'mốc: Lead có nút Hoàn thành ở khung và gán được TVV');
    bang(buoc(lead, x.k, 'bao_ph', x.bp).ht ?? null, { kq: true }, 'Lead đang giữ');
    dat(null);
    assert(doc(() => bp.xemViecBaoPh(P.mbManager, x.bp)).ganTvv?.headGiu, 'mốc: Head chỉ gán');
    bang(buoc(P.mbManager, x.k, 'bao_ph', x.bp).ht ?? null, null, 'Head chỉ gán TVV');
  }));

  const htN: any = await (await import('./prDot25d.tests.ts')).napVe('hoanThanhBuoc'), vcN: any = await (await import('./prDot25d.tests.ts')).napVe('MucViecCon');
  await checkAsync('D74-15 · Đóng ô Kết quả hoặc mở ô khác: chờ chữ lưu xong; mất mạng, quá dài, người khác vừa sửa thì giữ ô', async () => {
    const o = (gui: null | (() => Promise<string>), dang: Promise<string> | null = null) => { const luu = { current: dang }; return htN.choChuLuu(luu, { current: gui && (() => { const p = gui(); luu.current = p; p.catch(() => {}); }) }); };
    bang(await o(null), {}, 'không có gì chưa lưu');
    bang(await o(async () => 'chữ mới'), { chu: 'chữ mới' }, 'lưu xong');
    bang(await o(null, Promise.resolve('đang gửi')), { chu: 'đang gửi' }, 'đang gửi thì chờ');
    bang(await o(() => Promise.reject(new Error('mất mạng'))), null, 'mất mạng');
    bang(await htN.choChuLuu({ current: null }, { current: () => {} }), null, 'quá dài, hai người cùng sửa: ô không gửi');
    const w = readFileSync('web/src/modules/congViec/hoanThanhBuoc.tsx', 'utf8');
    assert(!/setMoKq\(null\)/.test(w), 'việc khác xong không được gỡ ô đang gõ');
    assert(!/key=\{thieu\}/.test(w), 'lưu xong ô không dựng lại');
  });

  check('D74-16 · Đang theo dõi: bước mở từ khung Chuyển lớp vẽ việc con theo bản vừa tải lại, không theo bản chụp lúc mở', () => {
    const con = (tienDo: string, pb: string) => ({ id: 5, ten: 'Gọi PH', nguoi: 'A', han: null, tienDo, ht: { pb } }), cha = (id: number, c: object, ten = 'Chuyển lớp') => ({ id, ten, con: [c], ht: { pb: 'cũ' } });
    const chup = cha(1, con('doing', 'cũ'));
    bang(vcN.ghepKhung(chup, { ...cha(1, con('done', 'mới')), ht: undefined }, null).con, [con('done', 'mới')], 'cùng khung: theo khối của việc');
    bang(vcN.ghepKhung(chup, { ...cha(1, con('done', 'mới')), ht: undefined }, null).ht ?? null, null, 'cờ của khung cũng theo bản mới');
    const khac = cha(2, con('doing', 'khác'), 'Lô khác');
    bang([vcN.ghepKhung(chup, khac, null).ten, vcN.ghepKhung(chup, khac, null).con], ['Chuyển lớp', chup.con], 'máy chủ chọn lô khác: giữ khung đang mở');
    bang(vcN.ghepKhung(chup, khac, [con('done', 'mới')]).con, [con('done', 'mới')], 'lô khác: việc con đọc lại của chính khung');
    bang(vcN.ghepKhung(null, khac, null).id, 2, 'không mở từ khung');
    bang(vcN.ghepKhung(chup, null, null), null, 'việc không thuộc khung nào');
  });

  check('D74-17 · Bước của việc đang mở: dòng cũ "Chưa liên hệ được" và bước gộp nhiều HV chỉ để xem; bước họp có khoá dòng Công việc', () => {
    bang([htN.khoaDongBuoc('5:xep_lich', 'meeting', 9), htN.khoaDongBuoc('5:ket_qua', 'meeting', 9), htN.khoaDongBuoc('vc:3', 'mgmt', 3), htN.khoaDongBuoc('x', 'bao_ph', 4)], ['meeting_xep_lich:9', 'meeting_ket_qua:9', 'mgmt:3', 'bao-ph:4'], 'khoá dòng');
    const b = (khoa: string, cung?: number[]) => ({ khoa, ten: `Bước ${khoa}`, trangThai: 'dang', viec: { loai: 'bao_ph', id: 1, ...(cung && { cung }) } });
    bang([b('bp:1'), b('bp:1:l2'), b('bp:1', [1, 2]), b('bp:1', [1])].map((x) => tuyenN.laNutDauKhung(x)), [true, false, false, true], 'bước nào thành nút');
  });

  check('D74-9 · Cờ chỉ ở đường đọc một tuyến; số câu đọc không tăng theo số bước', thu(() => {
    const x = xuLy();
    assert(doc(() => tu.dungTuyenLo(P.admin, [x.k]))[0].buoc.every((b: any) => !b.ht), 'danh sách nhiều tuyến không mang cờ');
    const cau = (p: any, k: any) => { tuyen(p, k); const n0 = soCauSql(); doc(() => tu.xemTuyen(p, k)); return soCauSql() - n0; };
    const la = P.subjectTeacher, them = (n: number) => { for (let i = 0; i < n; i++) ghi(() => mg.createMgmtTask(P.admin, { title: `D74 c${i}`, due: addDays(TODAY, 3), chaLoai: 'bao_ph', chaId: x.bp, assigneeUserId: la.userId })); };
    them(1); const mot = [cau(la, x.k), cau(tvv, x.k), cau(P.admin, x.k)];
    them(6); const bay = [cau(la, x.k), cau(tvv, x.k), cau(P.admin, x.k)];
    console.log(`     [đo] một tuyến, 1 việc con → 7 việc con: ${mot.join('/')} → ${bay.join('/')} câu (người nhận / TVV / Quản trị)`);
    bang(bay, mot, 'số câu');
  }));
}
