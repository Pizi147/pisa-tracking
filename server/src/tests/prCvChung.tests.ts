/**
 * PHÉP KIỂM PR CV-CHUNG (lỗi web cẩm nang 03/12 — khung Công việc chung):
 *  · hạn việc con máy sinh của SOS: người nhận theo luật (BPXL Xếp lịch họp · TVV Trao đổi với PH) chỉ "Đề nghị hạn mới" (PTA 02/12, N119 ②);
 *    GVCN (giữ việc chính) · Head đổi thẳng (N119 ③); Lead BPXL / Lead TVV đổi thẳng (N133); việc không thuộc SOS giữ như cũ.
 *  · Thi thật: hạn ở panel = hạn dòng Công việc (`hanKqThiThat`).
 *  · Tuyến trả lại vi phạm: người trả không phải "Bạn" ở bước GV sửa.
 *  · Khẩn lên đầu mục của việc tay (N427: xếp như mọi mục, `soSanhDongViec`) · chuông dùng tên tab Công việc ("Vận hành").
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrCvChungTests(t: YThucTestKit) {
  const { check, assert, conn, TODAY, P, addDays, classId } = t as any;
  console.log('\nCV-CHUNG · hạn việc con SOS, Thi thật, Tuyến trả lại, Khẩn, tên nhóm chuông');
  const gv: any = await import('../worklist/giaoViec.ts');
  const nn: any = await import('../worklist/nguoiNhan.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const tt: any = await import('../loTrinh/thiThat.ts');
  const ty: any = await import('../yThuc/tuyen.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const intake: any = await import('../classes/intake.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown) => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const khoi = (p: any, loai: string, id: number) => { xoaNho(); return gv.xemGiaoViec(p, loai, id); };
  const nguoi = (uid: number) => loadPrincipal(uid);
  let soTk = 0;
  const taiKhoan = (role: string, cn: string[] | null) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `cvc.${role}.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-cvc-${role}`, fullName: `CVC ${role}`, roles: [{ role, branches: cn ?? [] }],
  }).userId as number);

  check('CVC-1 · Xếp lịch họp (việc con SOS máy sinh — N167): BPXL người phụ trách theo luật sửa hạn thẳng (lịch sử); Head / Lead BPXL đổi thẳng', () => thu(() => {
    const r = mot(`SELECT mp.id FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE mp.phan = 'xep_lich' AND mp.trang_thai = 'mo'
      AND x.attempt_id IS NOT NULL ORDER BY mp.id LIMIT 1`);
    assert(r, 'seed: cần phần Xếp lịch họp đang mở của lượt SOS');
    const g0 = khoi(P.admin, 'meeting', r.id);
    const bpxl = g0.macDinh[0]?.id;
    assert(bpxl, `Xếp lịch họp chưa có BPXL theo luật: ${JSON.stringify(g0.macDinh)}`);
    const b = khoi(nguoi(bpxl), 'meeting', r.id);
    assert(b.coTheSuaHan === true && b.deNghiHan === false, `BPXL: sửa ${b.coTheSuaHan} · đề nghị ${b.deNghiHan}`);
    assert(ma(() => gv.suaHan(nguoi(bpxl), 'meeting', r.id, { han: addDays(TODAY, 9), hanCu: g0.hanChon })) === 200, 'BPXL không sửa được hạn Xếp lịch họp');
    assert(khoi(P.admin, 'meeting', r.id).lichSu.some((l: any) => l.truong === 'han' && l.moi === addDays(TODAY, 9)), 'lịch sử hạn của BPXL');
    const head = nguoi(nn.headCua(g0.branchId));
    const h = khoi(head, 'meeting', r.id);
    assert(h.coTheSuaHan === true && h.deNghiHan === false, `Head: sửa ${h.coTheSuaHan} · đề nghị ${h.deNghiHan}`);
    const lead = taiKhoan('scheduler', null);
    const l = khoi(lead, 'meeting', r.id);
    assert(l.coTheSuaHan === true && l.deNghiHan === false, `Lead BPXL (N133): sửa ${l.coTheSuaHan} · đề nghị ${l.deNghiHan}`);
  }));

  check('CVC-2 · Trao đổi với PH của lượt SOS (máy sinh — N167): TVV theo luật · GVCN · Lead TVV đổi thẳng; người nhận giao tay vẫn chỉ đề nghị (N119); việc vi phạm TVV đổi thẳng', () => thu(() => {
    const r = mot(`SELECT v.id, v.student_id AS sid FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id JOIN students s ON s.id = v.student_id
      WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL AND s.consultant_user_id IS NOT NULL AND x.attempt_id IS NOT NULL ORDER BY v.id LIMIT 1`);
    assert(r, 'seed: cần việc Trao đổi với PH của lượt SOS đang mở, em có TVV');
    const g0 = khoi(P.admin, 'bao_ph', r.id);
    const tvv = nguoi(g0.macDinh[0].id);
    const k = khoi(tvv, 'bao_ph', r.id);
    assert(k.coTheSuaHan === true && k.deNghiHan === false, `TVV: sửa ${k.coTheSuaHan} · đề nghị ${k.deNghiHan}`);
    assert(ma(() => gv.chanDeNghiHan(tvv, 'bao_ph', r.id)) === 200, 'đường cũ /y-thuc/bao-ph/:id/han chặn TVV theo luật');
    const gvcnId = mot(`SELECT ta.user_id AS u FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active'
      WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1`, r.sid)?.u;
    if (gvcnId) {
      const c = khoi(nguoi(gvcnId), 'bao_ph', r.id);
      assert(c.coTheSuaHan === true && c.deNghiHan === false, `GVCN: sửa ${c.coTheSuaHan} · đề nghị ${c.deNghiHan}`);
    }
    const cn = mot('SELECT code FROM branches WHERE id = ?', g0.branchId).code;
    const lead = taiKhoan('lead_consultant', [cn]);
    const l = khoi(lead, 'bao_ph', r.id);
    assert(l.deNghiHan === false, `Lead TVV (N133) phải đổi thẳng: đề nghị ${l.deNghiHan}`);
    /* N119 ② giữ cho việc giao tay: TVV giao cho TVV khác → người nhận chỉ đề nghị (403 khi sửa). */
    const tv3 = taiKhoan('consultant', [cn]);
    gv.doiPhuTrach(tvv, 'bao_ph', r.id, { userId: tv3.userId, phuTrachCu: null });
    const k3 = khoi(tv3, 'bao_ph', r.id);
    assert(k3.coTheSuaHan === false && k3.deNghiHan === true, `người nhận giao tay: sửa ${k3.coTheSuaHan} · đề nghị ${k3.deNghiHan}`);
    assert(ma(() => gv.chanDeNghiHan(tv3, 'bao_ph', r.id)) === 403, 'người nhận giao tay không bị chặn sửa hạn');
    /* Việc không thuộc SOS (vi phạm): TVV theo luật đổi thẳng như cũ. */
    const vp = mot(`SELECT v.id FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND v.phoi_hop_id IS NULL AND v.measure_id IS NOT NULL
      AND v.phu_trach_id IS NULL AND s.consultant_user_id IS NOT NULL ORDER BY v.id LIMIT 1`);
    if (vp) {
      const tv2 = nguoi(khoi(P.admin, 'bao_ph', vp.id).macDinh[0].id);
      const k2 = khoi(tv2, 'bao_ph', vp.id);
      assert(k2.coTheSuaHan === true && k2.deNghiHan === false, `TVV việc vi phạm: sửa ${k2.coTheSuaHan} · đề nghị ${k2.deNghiHan}`);
    }
  }));

  check('CVC-3 · Thi thật: hạn panel = hạn dòng Công việc (`hanKqThiThat`) — trước đây panel "Chưa có hạn"', () => thu(() => {
    const ds = tt.loTrinhChoKetQuaThi(TODAY);
    assert(ds.length, 'seed: cần lộ trình chờ KQ thi thật');
    const { c, s } = ds[0];
    const k = khoi(P.admin, 'thi_that', c.id);
    assert(k.han && k.han === d.hanKqThiThat(s.ngayThi), `panel hạn ${k.han} ≠ dòng ${d.hanKqThiThat(s.ngayThi)}`);
  }));

  check('CVC-5 · Tuyến trả lại vi phạm: người trả (TVV) không phải "Bạn" ở bước GV sửa; GV nhận là "Bạn" (#2607 lệch 1)', () => thu(() => {
    const ten = `CVC HV ${Math.random().toString(36).slice(2, 7)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `cvc-${ten}` } as any);
    const sid = mot('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    const tvv = taiKhoan('consultant', ['MB']);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, sid);
    const v = viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, -1) }).violation.id as number;
    xu.xacNhanXuLy(P.coreTeacher, sid, { violationIds: [v], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học' });
    const id = tl.traLai(tvv, { violationId: v, lyDo: 'Ghi rõ HV nói chuyện lúc nào' }).id as number;
    const k = ty.khoaCuaViec('tra_lai', id);
    xoaNho();
    const b = ty.dungTuyen(tvv, k).buoc.find((x: any) => x.khoa === `tl${id}`);
    assert(b && b.trangThai === 'dang' && b.laToi === false, `người trả: ${JSON.stringify(b && { tt: b.trangThai, laToi: b.laToi, nguoi: b.nguoi })}`);
    xoaNho();
    const nhan = mot('SELECT COALESCE(phu_trach_id, nguoi_nhan) AS u FROM vi_pham_tra_lai WHERE id = ?', id).u as number;
    const b2 = ty.dungTuyen(nguoi(nhan), k).buoc.find((x: any) => x.khoa === `tl${id}`);
    assert(b2?.laToi === true, `GV ghi (người nhận) không thấy "Bạn": ${JSON.stringify(b2)}`);
  }));

  /* N427 (chủ SP 24/12): bỏ mục "Việc được giao" và cách xếp riêng theo nhóm Head sắp — việc tay nằm trong mục nhỏ của nó, xếp như mọi mục. */
  check('CVC-6 · Khẩn lên đầu mục của việc tay; mỗi mục nhỏ một khối theo thứ tự Quản trị sắp, Khác cuối; chuông dùng tên tab "Vận hành"', () => {
    const v = (key: string, o: any = {}) => ({ key, group: 'mgmt', urgency: 'normal', due: null, ...o });
    const gt = { id: 1, ten: 'Giáo trình', thuTu: 0 };
    const muc = d.chiaMucTab([v('d'), v('c', { khan: true }), v('b', { nhomViec: { id: 2, ten: 'Tutor', thuTu: 1 } }), v('a', { nhomViec: gt }), v('e', { nhomViec: gt, khan: true })]);
    assert(muc.map((m: any) => `${m.label}:${m.items.map((x: any) => x.key).join('')}`).join(' ') === 'Giáo trình:ea Tutor:b Khác:cd', JSON.stringify(muc.map((m: any) => [m.label, m.items.map((x: any) => x.key)])));
    const tab = d.gomViecTheoTab([{ key: 'm', group: 'mgmt', urgency: 'normal', mine: true, studentId: null, con: null }] as any);
    assert(tab.length === 1 && tab[0].ten === d.nhanTabCv(tab[0].tab) && tab[0].ten !== 'Việc quản lý', JSON.stringify(tab.map((x: any) => x.ten)));
  });

  check('CVC-7 · N135: mọi mục Khẩn → quá hạn → hạn sớm → cùng hạn theo lớp → HV (Chấm bài, Phối hợp SOS, việc tay)', () => {
    const k = (ds: any[]) => ds.map((x: any) => x.key).join(' ');
    /* Chấm bài · Mock Test (ảnh chủ SP 03/12): hạn 02/12 không được nằm giữa hai dòng 09/12 vì xếp theo lớp. */
    const cham = [{ key: 'a9', group: 'score', urgency: 'normal', due: '2026-12-09', classCode: 'CP FT 101' }, { key: 'b2', group: 'score', urgency: 'normal', due: '2026-12-02', classCode: 'CP FT 137' },
      { key: 'c9', group: 'score', urgency: 'normal', due: '2026-12-09', classCode: 'CP FT 120' }, { key: 'q', group: 'score', urgency: 'overdue', due: '2026-11-30', classCode: 'CP FT 140' }];
    assert(k([...cham].sort(d.soSanhDongViec)) === 'q b2 a9 c9', `Chấm bài: ${k([...cham].sort(d.soSanhDongViec))}`);
    /* Phối hợp SOS: Khẩn đầu dù hạn xa; cùng hạn cùng lớp → tên HV. */
    const sos = [{ key: 'x', urgency: 'normal', due: '2026-12-05', classCode: 'MB FT 101', studentName: 'Vũ An' }, { key: 'y', urgency: 'normal', due: '2026-12-05', classCode: 'MB FT 101', studentName: 'Lê Bình' },
      { key: 'z', urgency: 'normal', due: '2026-12-20', classCode: 'MB FT 105', khan: true }, { key: 'w', urgency: 'normal', due: null, classCode: 'MB FT 100' }];
    assert(k([...sos].sort(d.soSanhDongViec)) === 'z x y w', `Phối hợp SOS: ${k([...sos].sort(d.soSanhDongViec))}`);
    /* N427: việc tay trong một mục xếp như mọi mục (trước: hạn rồi nhóm Head sắp). */
    const giao = [{ key: 'g1', due: '2026-12-10', urgency: 'normal' }, { key: 'g2', due: '2026-12-03', urgency: 'normal' }, { key: 'g4', due: '2026-12-20', urgency: 'normal', khan: true }].map((x) => ({ ...x, group: 'mgmt', nhomViec: { id: 1, ten: 'Giáo trình', thuTu: 0 } }));
    assert(k(d.chiaMucTab(giao)[0].items) === 'g4 g2 g1', `việc tay: ${k(d.chiaMucTab(giao)[0].items)}`);
  });
}
