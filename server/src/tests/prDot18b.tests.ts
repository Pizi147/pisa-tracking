/**
 * PHÉP KIỂM ĐỢT 18b (N384, N386, chủ SP 23/12) — máy chủ vi phạm: mục mới tự vào lần xử lý còn dở, tối đa 8 mục một lần, tạo được lần mới khi lần kia còn dở.
 * Luật 5–16 ở `docs/superpowers/specs/2026-12-23-tuan-that-vi-pham-8/ke-hoach.md`.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot18bTests(t: YThucTestKit) {
  const { assert, conn, P, classId, addDays } = t as any;
  console.log('\nĐợt 18b · mục mới tự vào lần còn dở · tối đa 8 mục · tạo lần mới khi lần kia còn dở');

  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const cyc: any = await import('../fasttrack/cycles.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const nc: any = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const lo: any = await import('../yThuc/lo.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const tt: any = await import('../yThuc/trangThai.ts');
  const nn: any = await import('../yThuc/nhacNho.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { setConfig } = await import('../demoConfig.ts');
  const { xoaNho, soCauSql, trongBoNho } = nc;
  /* Việc nhắc nhở, tin vi phạm của TVV chỉ áp cho mục ghi từ mốc này → đồng hồ demo đứng sau mốc, trong chính giao dịch cuộn lại (như `nhacNho.tests.ts`). */
  const TODAY: string = t.TODAY > dm.CHO_MAI_TU_NGAY_GHI ? t.TODAY : addDays(dm.CHO_MAI_TU_NGAY_GHI, 1);
  const check = (ten: string, fn: () => void) => (t as any).check(ten, () => { conn.exec('BEGIN IMMEDIATE'); try { setConfig('demo_date', TODAY); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } });
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const loi = (fn: () => unknown): { status: number; chu: string; details: any } => {
    try { fn(); return { status: 200, chu: '', details: null }; } catch (e: any) { return { status: e.status ?? 500, chu: String(e.message), details: e.details }; } finally { xoaNho(); }
  };
  const gvbm = P.w1Teacher, gvcn = P.coreTeacher, head = P.mbManager;
  const lop = classId('MB FT 101');
  const tvv = loadPrincipal(accounts.createAccount(P.admin, { email: `d18b.tvv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d18b-tvv', fullName: 'D18B TVV',
    roles: [{ role: 'consultant', branches: ['MB'] }] }).userId as number);
  let dem = 0;
  const moiEm = (): number => {
    const ten = `D18B HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d18b-${ten}` } as any);
    const st = mot('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, st.id);
    xoaNho();
    return st.id as number;
  };
  type Ghi = { ngay?: number; nhac?: boolean; ai?: any; cycleId?: number };
  const ghi = (sid: number, o: Ghi = {}) => {
    const r = viol.recordViolation(o.ai ?? gvbm, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, o.ngay ?? -1), chiNhac: !!o.nhac, cycleId: o.cycleId }); xoaNho();
    return { id: r.violation.id as number, vaoLan: r.vaoLan };
  };
  const vp = (sid: number, o: Ghi = {}) => ghi(sid, o).id;
  const NOTE = 'Nhắc nhở HV sau giờ học, HV hứa sửa';
  const xacNhan = (sid: number, vids: number[], o: object = {}) => { const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: vids, performedOn: TODAY, performerName: null, note: NOTE, ...o }); xoaNho(); return m.id as number; };
  const nhap = (sid: number, vids: number[], kind = 'meeting_cx', o: object = {}, ai = gvcn) => { const m = xu.deXuat(ai, sid, { kind, violationIds: vids, note: 'HV vi phạm nhiều lần, cần Head quyết', ...o }); xoaNho(); return m.id as number; };
  const gui = (mid: number, o?: object) => { xu.guiDeXuat(gvcn, mid, o); xoaNho(); return mid; };
  const the = (mid: number) => mot(`SELECT id, trang_thai FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? ORDER BY id DESC`, mid);
  const duyet = (mid: number) => { yc.duyetYeuCau(head, the(mid).id); xoaNho(); };
  const tuChoi = (mid: number) => { yc.tuChoiYeuCau(head, the(mid).id, 'Chưa đủ căn cứ để duyệt lần này'); xoaNho(); };
  const lan = (mid: number) => mot('SELECT * FROM discipline_measures WHERE id = ?', mid);
  const vpLan = (mid: number) => hang('SELECT violation_id AS v FROM measure_violations WHERE measure_id = ? ORDER BY violation_id', mid).map((r) => r.v as number);
  const trong = (mid: number, ...ids: number[]) => ids.every((x) => vpLan(mid).includes(x));
  const em = (sid: number) => { xoaNho(); const e = tt.trangThaiYThuc([sid]).get(sid); xoaNho(); return e; };
  const viecPh = (mid: number) => mot('SELECT id, trang_thai, han FROM viec_bao_ph WHERE measure_id = ?', mid);
  const bs = (mid: number) => hang('SELECT * FROM viec_bao_ph WHERE bao_lai_cua = ? AND vi_pham_them IS NOT NULL ORDER BY id', mid);
  const daBao = (viecId: number) => { bp.ghiKetQuaBaoPh(tvv, { viecIds: [viecId], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã báo mẹ HV về lần xử lý.' }); xoaNho(); };
  const tinTu = (moc: number, uid: number) => hang('SELECT id, title, dedup_key AS k, duong FROM notifications WHERE id > ? AND user_id = ? ORDER BY id', moc, uid);
  const mocTin = () => mot('SELECT COALESCE(MAX(id), 0) n FROM notifications').n as number;
  const demCau = (fn: () => unknown): number => { xoaNho(); const s = soCauSql(); trongBoNho(fn); const n = soCauSql() - s; xoaNho(); return n; };
  /** Lần đã xong, việc Trao đổi với PH còn mở. */
  const lanMo = (sid: number, n = 1) => xacNhan(sid, Array.from({ length: n }, (_, i) => vp(sid, { ngay: -3 - i })));
  /** Lần có họp: TVV đã báo PH, phần họp còn mở. */
  const lanConHop = (sid: number) => { const m = gui(nhap(sid, [vp(sid, { ngay: -3 })])); duyet(m); daBao(viecPh(m).id); return m; };

  // ---------------------------------------------------------------- Việc 3 · mục mới tự vào lần

  check('18b-1 · Luật 6: lần Head đã duyệt · đã chốt còn chờ TVV · đã chốt còn họp → vi phạm và nhắc nhở mới tự vào; bậc, hạn, trạng thái giữ; không việc Xử lý vi phạm, không việc nhắc nhở riêng', () => {
    const daDuyetCu = (sid: number) => { const m = gui(nhap(sid, [vp(sid, { ngay: -3 })])); conn.prepare(`UPDATE discipline_measures SET status = 'da_duyet', quyet_luc = ? WHERE id = ?`).run(new Date().toISOString(), m); xoaNho(); return m; };
    for (const [ten, dung] of [['đã duyệt', daDuyetCu], ['chờ TVV', lanMo], ['còn họp', lanConHop]] as const) {
      const sid = moiEm(), m = dung(sid), truoc = lan(m), han = viecPh(m)?.han, bac = em(sid).bac;
      const a = ghi(sid), b = ghi(sid, { nhac: true });
      assert(trong(m, a.id, b.id), `${ten}: ${vpLan(m)} thiếu ${a.id}, ${b.id}`);
      assert(a.vaoLan?.id === m && a.vaoLan.nhan === dm.nhanLoaiXuLy(truoc.kind) && b.vaoLan?.id === m, `${ten}: kết quả ghi ${JSON.stringify(a.vaoLan)}`);
      const sau = lan(m), e = em(sid);
      assert(sau.kind === truoc.kind && sau.status === truoc.status && sau.performed_on === truoc.performed_on && viecPh(m)?.han === han && e.bac === bac, `${ten}: lần đổi bậc / hạn / trạng thái`);
      assert(!e.conViecXuLy && e.soMoi === 0 && e.soBatBuoc === 0, `${ten}: sinh việc Xử lý vi phạm`);
      nn.nhacNhoDem(mot('SELECT branch_id FROM students WHERE id = ?', sid).branch_id, addDays(TODAY, 5)); xoaNho();
      assert(!mot('SELECT 1 FROM viec_bao_ph WHERE nhac_nho_id = ?', b.id), `${ten}: nhắc nhở đã vào lần vẫn sinh việc riêng`);
      const nk = mot(`SELECT after_json AS s FROM audit_logs WHERE action = 'discipline.edit' AND entity_id = ? ORDER BY id DESC`, m);
      assert(JSON.parse(nk.s).tuVao === true, `${ten}: nhật ký ${nk?.s}`);
      assert(lan(m).updated_at !== truoc.updated_at, `${ten}: updated_at`);
    }
  });

  check('18b-2 · Luật 7: lần chờ Head, chờ đổi bậc → mục mới ở hàng chờ; Head duyệt / từ chối → vẫn ở hàng chờ, lần không đổi, GVCN có lại việc Xử lý vi phạm', () => {
    const choDoi = (sid: number) => {
      const m = lanMo(sid), l = lan(m);
      xu.suaLanXuLy(gvcn, m, { violationIds: vpLan(m), capNhatLuc: l.updated_at ?? l.created_at, kind: 'report_2', note: 'Đổi sang RP2 vì HV tái phạm nhiều lần' }); xoaNho();
      return mot(`SELECT id FROM discipline_measures WHERE thay_cho = ? AND status = 'cho_duyet'`, m).id as number;
    };
    for (const [ten, dung] of [['chờ Head', (sid: number) => gui(nhap(sid, [vp(sid, { ngay: -3 })]))], ['chờ đổi bậc', choDoi]] as const) {
      for (const [quyet, lam] of [['duyệt', duyet], ['từ chối', tuChoi]] as const) {
        const sid = moiEm(), m = dung(sid), cu = vpLan(m), goc = lan(m).thay_cho as number | null;
        const lanDo = em(sid).lanDo;
        assert(lanDo?.id === m && lanDo.choHead === true && lanDo.status === 'cho_duyet' && lanDo.soMuc === cu.length, `${ten}: lanDo ${JSON.stringify(lanDo)}`);
        const a = ghi(sid), b = ghi(sid, { nhac: true });
        const oCho = () => !mot(`SELECT 1 FROM measure_violations mv JOIN discipline_measures x ON x.id = mv.measure_id WHERE mv.violation_id IN (?, ?) AND x.status NOT IN ('nhap', 'rut')`, a.id, b.id);
        assert(!a.vaoLan && !b.vaoLan && oCho(), `${ten}: mục mới không ở hàng chờ`);
        assert(!em(sid).conViecXuLy, `${ten}: GVCN chưa có việc khi đang chờ Head`);
        lam(m);
        /* Từ chối đổi bậc: đề xuất bỏ các mục của nó, lần gốc giữ nguyên. */
        assert(oCho() && vpLan(goc && quyet === 'từ chối' ? goc : m).join() === cu.join(), `${ten} · ${quyet}: máy tự đưa mục vào`);
        assert(em(sid).conViecXuLy, `${ten} · ${quyet}: GVCN không có lại việc Xử lý vi phạm`);
      }
    }
  });

  check('18b-3 · Lần đã xong hẳn · đã thu hồi → mục mới ở hàng chờ; lộ trình cũ: không vào lần, không ở hàng chờ', () => {
    const s1 = moiEm(), m1 = lanMo(s1); daBao(viecPh(m1).id);
    assert(em(s1).lanDo === null, 'lần xong hẳn không còn dở');
    assert(!ghi(s1).vaoLan && vpLan(m1).length === 1 && em(s1).soMoi === 1, 'xong hẳn');
    const s2 = moiEm(), m2 = lanMo(s2); xu.thuHoiXuLy(head, m2, { lyDo: 'Ghi nhầm học viên', baoLai: false }); xoaNho();
    assert(em(s2).lanDo === null && !ghi(s2).vaoLan && vpLan(m2).length === 1, 'thu hồi');
    const s3 = moiEm(), cy = em(s3).cycleId;
    cyc.createCycle(head, { studentId: s3, route: 'RF', targetScore: 7, startedAt: TODAY } as any);
    conn.prepare(`UPDATE learning_cycles SET reset_bac_y_thuc = 1 WHERE student_id = ? AND status = 'active'`).run(s3); xoaNho();
    const m3 = lanMo(s3), g = ghi(s3, { ai: head, cycleId: cy });
    assert(!g.vaoLan && !trong(m3, g.id), 'mục lộ trình cũ vào lần của lộ trình mới');
    assert(em(s3).viPham.get(g.id)?.loTrinhCu !== false && em(s3).soMoi === 0, 'mục lộ trình cũ không ở hàng chờ');
  });

  check('18b-4 · GV bộ môn ghi được vào lần, không sửa được lần qua API; đủ 8 → mục dư ở hàng chờ; ghi 10 dòng một lần: vào theo thứ tự tới đủ 8; gửi lại cùng khoá không thêm', () => {
    const sid = moiEm(), m = lanMo(sid, 2), a = vp(sid);
    assert(trong(m, a) && loi(() => xu.suaViPhamXuLy(gvbm, m, { bo: [a] })).status === 403, 'quyền sửa lần');
    const vao = { studentIds: [sid], lines: Array.from({ length: 10 }, (_, i) => ({ category: 'conduct', ten: `Dòng ${i + 1}`, occurredOn: TODAY })), idempotencyKey: `d18b-khoa-${sid}` };
    const r = viol.recordViolations(gvbm, vao); xoaNho();
    const ids = r.ok[0].ids as number[];
    assert(r.ok[0].vaoLan?.id === m && vpLan(m).length === 8 && trong(m, ...ids.slice(0, 5)) && !ids.slice(5).some((x) => trong(m, x)), `10 dòng: ${vpLan(m)} / ${ids}`);
    const r2 = viol.recordViolations(gvbm, vao); xoaNho();
    assert(r2.ok[0].ids.join() === ids.join() && vpLan(m).length === 8, 'gửi lại cùng khoá');
    assert(!ghi(sid).vaoLan && vpLan(m).length === 8 && em(sid).lanDo?.soMuc === 8, 'lần đủ 8 không nhận thêm');
  });

  check('18b-5 · Hai người ghi cùng lúc: số mục đọc lại trong giao dịch, không quá 8; lần vừa thu hồi → mục ở hàng chờ, ghi vẫn được (luật 9)', () => {
    const sid = moiEm(), m = lanMo(sid, 7);
    trongBoNho(() => {
      tt.trangThaiYThuc([sid]);   // người này đã đọc: lần có 7 mục
      const x = conn.prepare(`INSERT INTO violations (student_id, cycle_id, class_id, category, occurred_on, reported_on, reported_by, ten, description, created_at) SELECT student_id, cycle_id, class_id, category, occurred_on, reported_on, reported_by, ten, description, created_at FROM violations WHERE id = ?`).run(vpLan(m)[0]).lastInsertRowid;
      conn.prepare('INSERT INTO measure_violations (measure_id, violation_id, added_by, added_at) VALUES (?,?,?,?)').run(m, x, gvcn.userId, new Date().toISOString());   // người kia vừa ghi mục thứ 8
      const r = viol.recordViolation(gvbm, { studentId: sid, category: 'conduct', ten: 'Ghi cùng lúc', occurredOn: TODAY });
      assert(r.violation.id && !r.vaoLan && vpLan(m).length === 8, `quá 8: ${vpLan(m).length}`);
    });
    const s2 = moiEm(), m2 = lanMo(s2);
    trongBoNho(() => {
      tt.trangThaiYThuc([s2]);
      conn.prepare(`UPDATE discipline_measures SET status = 'thu_hoi' WHERE id = ?`).run(m2);
      const r = viol.recordViolation(gvbm, { studentId: s2, category: 'conduct', ten: 'Ghi cùng lúc', occurredOn: TODAY });
      assert(r.violation.id && !r.vaoLan && vpLan(m2).length === 1, 'lần vừa thu hồi');
    });
    xoaNho();
  });

  check('18b-6 · Ghi cho 8 HV, 4 HV có lần còn dở → đúng từng HV; HV không có lần: không thêm câu nào, cả lần gửi thêm đúng 1 câu đọc', () => {
    const co = [1, 2, 3, 4].map(() => moiEm()), khong = [1, 2, 3, 4].map(() => moiEm());
    const m = co.map((s) => lanMo(s));
    const r = viol.recordViolations(gvbm, { studentIds: [...co, ...khong], lines: [{ category: 'conduct', ten: 'Cả nhóm nói chuyện', occurredOn: TODAY }], idempotencyKey: `d18b-nhom-${co[0]}` }); xoaNho();
    const theo = new Map<number, any>(r.ok.map((x: any) => [x.studentId, x]));
    co.forEach((s, i) => assert(theo.get(s).vaoLan?.id === m[i] && trong(m[i], theo.get(s).ids[0]), `HV có lần ${i}`));
    khong.forEach((s) => assert(!theo.get(s).vaoLan && em(s).soMoi === 1, 'HV không có lần'));
    /* Câu đọc của `tuVaoLan`: đếm đúng câu có dấu `tu-vao-lan`. */
    const { prepare } = conn; const cau: string[] = [];
    const nghe = (fn: () => void) => { cau.length = 0; conn.prepare = function (s: string) { cau.push(s); return prepare.call(this, s); }; try { fn(); } finally { conn.prepare = prepare; xoaNho(); } };
    let k = 0; const nhomGhi = (ids: number[]) => viol.recordViolations(gvbm, { studentIds: ids, lines: [{ category: 'conduct', ten: 'Đếm câu', occurredOn: TODAY }], idempotencyKey: `d18b-dem-${ids[0]}-${++k}` });
    nghe(() => nhomGhi(khong)); assert(cau.length > 0 && !cau.some((s) => s.includes('tu-vao-lan')), 'không có lần mà vẫn đọc');
    nghe(() => nhomGhi([...co, ...khong])); assert(cau.filter((s) => s.includes('tu-vao-lan')).length === 1, `số câu đọc: ${cau.filter((s) => s.includes('tu-vao-lan')).length}`);
    const s4 = demCau(() => nhomGhi(khong.slice(0, 1))), s5 = demCau(() => nhomGhi(khong.slice(1, 2)));
    assert(s4 === s5, `câu mỗi HV không lần: ${s4} / ${s5}`);
  });

  check('18b-7 · Mỗi người đúng một tin: TVV "Nội dung mới", GVCN "Vi phạm mới · {HV} · đã vào {lần}" mở lần đó; người ghi không nhận; hàng chờ → tin như cũ', () => {
    const sid = moiEm(), m = lanMo(sid), ten = mot('SELECT full_name t FROM students WHERE id = ?', sid).t;
    for (const nhac of [false, true]) {
      const moc = mocTin(); vp(sid, { nhac });
      const cv = tinTu(moc, gvcn.userId), tv = tinTu(moc, tvv.userId);
      assert(cv.length === 1 && cv[0].title === `${nhac ? 'Nhắc nhở' : 'Vi phạm'} mới · ${ten} · đã vào ${dm.nhanLoaiXuLy(lan(m).kind)}` && String(cv[0].duong).includes(`theo-doi=bao_ph:${viecPh(m).id}`), `GVCN: ${JSON.stringify(cv)}`);
      assert(tv.length === 1 && tv[0].title.startsWith('Nội dung mới · '), `TVV: ${JSON.stringify(tv)}`);
      assert(!tinTu(moc, gvbm.userId).length, 'người ghi nhận tin');
    }
    const moc = mocTin(); vp(sid, { ai: gvcn });
    assert(!tinTu(moc, gvcn.userId).length && tinTu(moc, tvv.userId).length === 1, 'GVCN tự ghi');
    /* Lần còn họp, TVV đã báo PH: việc bổ sung mới sinh, TVV không kèm tin "Vi phạm mới". */
    const s2 = moiEm(), m2 = lanConHop(s2), moc2 = mocTin(), v2 = vp(s2);
    assert(bs(m2).length === 1 && JSON.parse(bs(m2)[0].vi_pham_them).join() === String(v2), 'việc bổ sung N159');
    assert(tinTu(moc2, tvv.userId).length <= 1 && !tinTu(moc2, tvv.userId).some((x) => x.k.startsWith('vp-tvv:')), `TVV việc bổ sung: ${JSON.stringify(tinTu(moc2, tvv.userId))}`);
    const s3 = moiEm(), moc3 = mocTin(); vp(s3);
    assert(tinTu(moc3, tvv.userId).filter((x) => x.k.startsWith('vp-tvv:')).length === 1 && !tinTu(moc3, gvcn.userId).length, 'hàng chờ: tin như nay');
  });

  check('18b-8 · Xoá vi phạm vừa vào lần → gỡ tin "Nội dung mới" chưa đọc, rời việc bổ sung; Khôi phục trả đủ', () => {
    const sid = moiEm(), m = lanMo(sid), moc = mocTin(), a = vp(sid);
    const x = viol.deleteViolation(gvbm, a); xoaNho();
    assert(!trong(m, a) && !tinTu(moc, tvv.userId).length, `còn tin: ${JSON.stringify(tinTu(moc, tvv.userId))}`);
    rac.khoiPhucRac(gvbm, x.thungRacId); xoaNho();
    assert(trong(m, a) && tinTu(moc, tvv.userId).length === 1, 'Khôi phục trả lại mục + tin');
    const s2 = moiEm(), m2 = lanConHop(s2), b = vp(s2), c = vp(s2, { nhac: true });
    const them = () => { const r = bs(m2)[0]; return `${r.trang_thai}:${JSON.parse(r.vi_pham_them).join()}`; };
    assert(them() === `mo:${b},${c}`, `việc bổ sung: ${them()}`);
    const x1 = viol.deleteViolation(gvbm, b); xoaNho(); assert(them() === `mo:${c}`, `xoá một: ${them()}`);
    const x2 = viol.deleteViolation(gvbm, c); xoaNho(); assert(bs(m2)[0].trang_thai === 'bo' && bs(m2)[0].bo_ly_do === 'system_bo_sung_rut', 'xoá hết → đóng');
    rac.khoiPhucRac(gvbm, x2.thungRacId); xoaNho(); assert(them() === `mo:${c}`, `khôi phục một: ${them()}`);
    rac.khoiPhucRac(gvbm, x1.thungRacId); xoaNho(); assert(them() === `mo:${b},${c}` && trong(m2, b, c), `khôi phục đủ: ${them()}`);
  });

  check('18b-9 · GVCN bỏ mục tự vào ra khỏi lần → về hàng chờ, không tự vào lại khi ghi tiếp', () => {
    const sid = moiEm(), m = lanMo(sid), a = vp(sid);
    xu.suaViPhamXuLy(gvcn, m, { bo: [a] }); xoaNho();
    assert(!trong(m, a) && em(sid).soMoi === 1, 'về hàng chờ');
    const b = vp(sid);
    assert(trong(m, b) && !trong(m, a), 'mục đã bỏ tự vào lại');
  });

  // ---------------------------------------------------------------- Việc 4 · tối đa 8 mục

  const QUA_8 = 'Mỗi lần xử lý tối đa 8 vi phạm.';
  const nhieu = (sid: number, n: number, o: Ghi = {}) => Array.from({ length: n }, (_, i) => vp(sid, { ngay: -1 - (i % 5), ...o }));
  const luc = (m: number) => { const l = lan(m); return l.updated_at ?? l.created_at; };
  /** Mục ở hàng chờ dù HV đang có lần còn dở (ghi thẳng vào bảng, như mục có từ trước Đợt 18). */
  const mucCho = (sid: number, n = 1, nhac = 0) => Array.from({ length: n }, () => Number(conn.prepare(`INSERT INTO violations (student_id, cycle_id, class_id, category, occurred_on, reported_on, reported_by, ten, description, created_at, chi_nhac)
      SELECT ?1, (SELECT id FROM learning_cycles WHERE student_id = ?1 AND status = 'active'), ?2, 'conduct', ?3, ?3, ?4, 'Mục chờ', '', ?5, ?6`).run(sid, lop, TODAY, gvbm.userId, new Date().toISOString(), nhac).lastInsertRowid));
  const them9 = (m: number, ids: number[]) => { const at = conn.prepare('INSERT INTO measure_violations (measure_id, violation_id, added_by, added_at) VALUES (?,?,?,?)'); for (const v of ids) at.run(m, v, gvcn.userId, '2026-01-01T00:00:00.000Z'); xoaNho(); };

  check('18b-10 · Luật 13: tạo lần, gửi đề xuất, gửi nháp: 8 mục (cả nhắc nhở) lưu được, 9 mục báo lỗi', () => {
    const sid = moiEm(), v = [...nhieu(sid, 7), ...nhieu(sid, 2, { nhac: true })];
    const r = loi(() => xacNhan(sid, v)); assert(r.status === 400 && r.chu === QUA_8, `xác nhận 9: ${JSON.stringify(r)}`);
    assert(loi(() => nhap(sid, v)).chu === QUA_8, 'đề xuất 9');
    const n = nhap(sid, v.slice(0, 8)); them9(n, [v[8]]);
    assert(loi(() => xu.guiDeXuat(gvcn, n)).chu === QUA_8, 'gửi nháp 9');
    assert(vpLan(xacNhan(sid, v.slice(0, 8))).length === 8, '8 mục lưu được');
  });

  check('18b-11 · Luật 13, 14: Thêm, Sửa vi phạm, Sửa cả lần, đổi bậc quá 8 → lỗi; lần cũ 9 mục: bỏ một, sửa ghi chú được, thêm thì lỗi', () => {
    const sid = moiEm(), m = lanMo(sid, 8), [a, b] = mucCho(sid, 2);
    for (const [ten, fn] of [['Thêm', () => xu.suaViPhamXuLy(gvcn, m, { them: [a] })], ['cả danh sách', () => xu.suaViPhamXuLy(gvcn, m, { violationIds: [...vpLan(m), a] })],
      ['Sửa cả lần', () => xu.suaLanXuLy(gvcn, m, { violationIds: [...vpLan(m), a], capNhatLuc: luc(m) })],
      ['đổi bậc', () => xu.suaLanXuLy(gvcn, m, { violationIds: [...vpLan(m), a], capNhatLuc: luc(m), kind: 'report_2', note: 'Đổi sang RP2 vì HV tái phạm nhiều lần' })],
      ['cờ Hoàn tác giả', () => xu.suaViPhamXuLy(gvcn, m, { them: [a], hoanTac: true })]] as const) {
      const r = loi(fn); assert(r.status === 400 && r.chu === QUA_8 && vpLan(m).length === 8, `${ten}: ${JSON.stringify(r)}`);
    }
    them9(m, [a]);
    xu.suaLanXuLy(gvcn, m, { violationIds: vpLan(m), capNhatLuc: luc(m), note: 'Gặp riêng HV, HV đã nhận lỗi và hứa sửa' }); xoaNho();
    assert(lan(m).note.startsWith('Gặp riêng') && vpLan(m).length === 9, 'sửa ghi chú lần 9 mục');
    assert(loi(() => xu.suaViPhamXuLy(gvcn, m, { them: [b] })).chu === QUA_8, 'lần 9 mục thêm');
    assert(loi(() => xu.suaViPhamXuLy(gvcn, m, { them: [b], bo: [a] })).status === 400, 'lần 9 mục: đổi một lấy một vẫn quá 8');
    const x = vpLan(m)[0]; xu.suaViPhamXuLy(gvcn, m, { bo: [x] }); xoaNho();
    assert(vpLan(m).length === 8, 'bỏ một');
  });

  check('18b-12 · Luật 14: lần 8 mục, bỏ một, người khác ghi mục mới vào, Hoàn tác bỏ → 9 mục, không lỗi (Sửa vi phạm và Sửa cả lần)', () => {
    const sid = moiEm(), m = lanMo(sid, 8), x = vpLan(m)[0];
    xu.suaViPhamXuLy(gvcn, m, { bo: [x] }); xoaNho();
    const moi = vp(sid); assert(trong(m, moi) && vpLan(m).length === 8, 'mục mới vào chỗ trống');
    xu.suaViPhamXuLy(gvcn, m, { them: [x], hoanTac: true }); xoaNho();
    assert(vpLan(m).length === 9 && trong(m, x, moi), `sau Hoàn tác: ${vpLan(m).length}`);
    const s2 = moiEm(), m2 = lanMo(s2, 8), y = vpLan(m2)[0];
    xu.suaLanXuLy(gvcn, m2, { violationIds: vpLan(m2).slice(1), capNhatLuc: luc(m2) }); xoaNho();
    xu.hoanTacSuaLan(gvcn, m2); xoaNho();
    assert(vpLan(m2).length === 8 && trong(m2, y), 'Hoàn tác sửa cả lần');
  });

  check('18b-13 · Chọn sẵn: 10 mục chờ → đúng 8 mục cũ nhất theo ngày xảy ra (panel và macDinhTick), phần dư ở cũ hơn', () => {
    const ds = Array.from({ length: 10 }, (_, i) => ({ id: 100 + i, t: 'can_xu_ly' as const, occurredOn: addDays(TODAY, -((i * 3) % 10)) }));
    const cu = [...ds].sort((a, b) => a.occurredOn.localeCompare(b.occurredOn) || a.id - b.id).map((x) => x.id);
    const r = dm.macDinhTick(ds, TODAY);
    assert([...r.tick].sort().join() === cu.slice(0, 8).sort().join() && [...r.cuHon].sort().join() === cu.slice(8).sort().join(), JSON.stringify(r));
    const sid = moiEm(), v = Array.from({ length: 10 }, (_, i) => vp(sid, { ngay: -(i % 10) }));
    const h = xu.yThucHocVien(gvcn, sid); xoaNho();
    assert(h.macDinh.tick.length === 8 && !h.macDinh.tick.includes(v[0]) && !h.macDinh.tick.includes(v[1]), `panel: ${h.macDinh.tick} / ${v}`);
    assert(vpLan(xacNhan(sid, h.macDinh.tick)).length === 8, 'lưu được đúng bộ chọn sẵn');
  });

  check('18b-14 · N325: việc nhắc nhở của TVV tối đa 8 mục; mục thứ 9 ở lại chờ, xong việc thì vào việc sau; mục trả về do Hoàn tác không tính giới hạn', () => {
    const sid = moiEm(), cn = mot('SELECT branch_id FROM students WHERE id = ?', sid).branch_id;
    const mo = () => hang(`SELECT id, nhac_nho_id AS vp FROM viec_bao_ph WHERE student_id = ? AND nhac_nho_id IS NOT NULL AND trang_thai = 'mo' ORDER BY nhac_nho_id`, sid);
    const nhac = nhieu(sid, 10, { nhac: true });
    nn.nhacNhoDem(cn, addDays(TODAY, 4)); xoaNho();
    assert(mo().map((r) => r.vp).join() === nhac.slice(0, 8).join(), `đêm: ${mo().map((r) => r.vp)}`);
    const n11 = vp(sid, { nhac: true });
    assert(mo().length === 8 && !mo().some((r) => r.vp === n11), 'mục mới vào việc đã đủ 8');
    const m = xacNhan(sid, [vp(sid), nhac[0]]);   // một nhắc nhở rời việc vào lần xử lý → việc còn 7, mục chờ cũ nhất vào chỗ trống
    assert(mo().length === 8 && mo().some((r) => r.vp === nhac[8]), `chỗ trống: ${mo().map((r) => r.vp)}`);
    xu.suaViPhamXuLy(gvcn, m, { bo: [nhac[0]] }); xoaNho();
    assert(mo().length === 9 && mo().some((r) => r.vp === nhac[0]), 'mục trả về vẫn về việc cũ');
    bp.ghiKetQuaBaoPh(tvv, { viecIds: mo().map((r) => r.id), ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã báo mẹ HV các nhắc nhở.' }); xoaNho();
    nn.nhacNhoDem(cn, addDays(TODAY, 4)); xoaNho();
    assert(mo().map((r) => r.vp).join() === [nhac[9], n11].join(), `việc sau: ${mo().map((r) => r.vp)}`);
  });

  // ---------------------------------------------------------------- Việc 5 · tạo lần mới khi lần kia còn dở

  const MOI = { taoMoi: true };
  const choHead = (sid: number, kind = 'report_2') => gui(nhap(sid, [vp(sid, { ngay: -4 })], kind));
  const chan = (id: number, fn: () => unknown, ten: string) => { const r = loi(fn); assert(r.status === 409 && r.details?.lanDangDi === id, `${ten}: ${JSON.stringify(r)}`); };

  check('18b-15 · Lần chờ Head: không `taoMoi` → 409 kèm id lần mới nhất ở cả ba cửa; có `taoMoi` → lưu, bậc máy chủ tính, lần kia không đổi', () => {
    const sid = moiEm(), a = choHead(sid), v = vp(sid), ke = em(sid).keTiep.kind;
    chan(a, () => xacNhan(sid, [v]), 'xác nhận'); chan(a, () => nhap(sid, [v]), 'đề xuất'); chan(a, () => nhap(sid, [v], 'meeting_cx', {}, head), 'Head đề xuất');
    chan(a, () => xacNhan(sid, [v], { taoMoi: 'true' }), 'taoMoi không phải true');
    const m = xacNhan(sid, [v], MOI);
    assert(lan(m).kind === ke && lan(m).status === 'done' && lan(a).status === 'cho_duyet' && vpLan(a).length === 1 && !trong(a, v), 'lần mới / lần kia');
    const s2 = moiEm(), a2 = choHead(s2), n = nhap(s2, [vp(s2)], 'meeting_cx', MOI);
    chan(a2, () => gui(n), 'gửi nháp'); gui(n, MOI);
    assert(the(a2).trang_thai === 'cho' && the(n).trang_thai === 'cho' && the(a2).id !== the(n).id, `hai thẻ Head: ${JSON.stringify([the(a2), the(n)])}`);
    const e = em(s2); assert(e.lanDangDi.id === n && e.lanDo.id === n && e.coChoDuyet && !e.conViecXuLy, `lần mới nhất: ${JSON.stringify(e.lanDangDi)}`);
    const s3 = moiEm(), a3 = choHead(s3), n3 = nhap(s3, [vp(s3)], 'meeting_cx', MOI, head);
    chan(a3, () => xu.guiDeXuat(head, n3), 'Head áp thẳng'); xu.guiDeXuat(head, n3, MOI); xoaNho();
    assert(lan(n3).status === 'done' && lan(a3).status === 'cho_duyet', 'Head áp thẳng, lần kia vẫn chờ');
  });

  check('18b-16 · Hai lần cùng chờ Head: duyệt theo cả hai thứ tự → bậc cuối là bậc cao nhất, không lỗi; từ chối một → mục về hàng chờ, thẻ kia không đổi', () => {
    for (const dao of [false, true]) {
      const sid = moiEm(), a = choHead(sid), b = gui(nhap(sid, [vp(sid)], 'report_5', MOI), MOI);
      for (const m of dao ? [b, a] : [a, b]) duyet(m);
      assert(lan(a).status === 'done' && lan(b).status === 'done' && em(sid).bac === 5, `đảo ${dao}: bậc ${em(sid).bac}`);
    }
    const sid = moiEm(), a = choHead(sid), v = vp(sid), b = gui(nhap(sid, [v], 'report_5', MOI), MOI);
    const cu = vpLan(a);
    tuChoi(b);
    const e = em(sid);
    assert(lan(a).status === 'cho_duyet' && the(a).trang_thai === 'cho' && vpLan(a).join() === cu.join() && !trong(a, v), 'thẻ kia đổi');
    assert(e.lanDo.id === a && !['da_xu_ly', 'cho_duyet'].includes(e.viPham.get(v).t), `mục về hàng chờ: ${JSON.stringify(e.viPham.get(v))}`);
    duyet(a); assert(em(sid).conViecXuLy, 'Head trả lời xong → GVCN có lại việc');
  });

  check('18b-17 · Lần đã chốt còn chờ TVV (đủ 8) + lần mới: hai việc Trao đổi với PH, xong việc nào đóng việc đó; Hoàn tác lần mới → mục về hàng chờ, lần cũ không đổi', () => {
    const sid = moiEm(), a = lanMo(sid, 8), v = vp(sid);
    assert(!trong(a, v), 'lần đủ 8');
    const b = xacNhan(sid, [v], MOI);
    assert(em(sid).lanDo.id === b, 'mới nhất chưa đủ 8');
    daBao(viecPh(b).id);
    assert(viecPh(b).trang_thai === 'xong' && viecPh(a).trang_thai === 'mo' && em(sid).lanDo.id === a, 'xong việc nào đóng việc đó');
    const s2 = moiEm(), a2 = lanMo(s2, 8), v2 = vp(s2), b2 = xacNhan(s2, [v2], MOI);
    xu.hoanTacXuLy(gvcn, b2); xoaNho();
    const e = em(s2);
    assert(e.viPham.get(v2).t !== 'da_xu_ly' && e.soMoi === 1 && !trong(a2, v2) && vpLan(a2).length === 8 && viecPh(a2).trang_thai === 'mo' && e.lanDo.id === a2, `Hoàn tác lần mới: ${JSON.stringify(e.viPham.get(v2))}`);
  });

  check('18b-18 · Luật 16: xử lý theo lớp bỏ qua HV có lần còn dở (cả lần đã chốt chờ TVV), ghi lý do', () => {
    const sid = moiEm(), a = lanMo(sid, 8), v = vp(sid), nhan = dm.nhanLoaiXuLy(lan(a).kind), chu = `có lần ${nhan} chưa xong, mở riêng HV để chọn`;
    const dong = lo.loYThucLop(gvcn, lop).em.find((x: any) => x.studentId === sid); xoaNho();
    assert(!dong.xuLy.duoc && dong.xuLy.lyDo.chu === chu, `bảng: ${JSON.stringify(dong.xuLy.lyDo)}`);
    const kq = lo.loXuLy(gvcn, lop, { em: [{ studentId: sid }], performedOn: TODAY, note: NOTE }); xoaNho();
    assert(!kq.em[0].ok && kq.em[0].loi.chu === chu && !mot('SELECT 1 FROM measure_violations WHERE violation_id = ?', v), JSON.stringify(kq));
  });
}
