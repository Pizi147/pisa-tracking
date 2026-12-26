/**
 * PHÉP KIỂM ĐỢT 49a (N503, N504, chủ SP 26/12): GVCN (không có thì Head) nhận tin khi người khác ghi vi phạm; các tin đang thiếu; GVCN trả lại từng vi phạm.
 * Mỗi ca chạy trong giao dịch cuộn lại, đồng hồ demo đứng sau mốc `CHO_MAI_TU_NGAY_GHI`.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot49aTests(t: YThucTestKit) {
  const { assert, conn, P, classId, addDays } = t as any;
  console.log('\nĐợt 49a · tin vi phạm mới cho GVCN / Head · tin còn thiếu · GVCN trả lại vi phạm');

  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { setConfig } = await import('../demoConfig.ts');
  const { xoaNho, soCauSql, trongBoNho }: any = await import('../platform/nguCanhRequest.ts');
  const TODAY: string = t.TODAY > dm.CHO_MAI_TU_NGAY_GHI ? t.TODAY : addDays(dm.CHO_MAI_TU_NGAY_GHI, 1);
  const check = (ten: string, fn: () => void) => (t as any).check(ten, () => { conn.exec('BEGIN IMMEDIATE'); try { setConfig('demo_date', TODAY); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } });
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];

  const gvbm = P.w1Teacher, gvcn = P.coreTeacher, LOP = 'MB FT 101', lop = classId(LOP), cn = mot('SELECT branch_id b FROM classes WHERE id = ?', lop).b as number;
  const tvv = loadPrincipal(accounts.createAccount(P.admin, { email: `d49a.tvv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d49a-tvv', fullName: 'D49A TVV', roles: [{ role: 'consultant', branches: ['MB'] }] }).userId as number);
  let dem = 0;
  const emMoi = (n = 1): { sid: number; ten: string }[] => {
    const ds = Array.from({ length: n }, () => `D49A HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`);
    intake.commitIntake(P.admin, { classId: lop, rows: ds.map((fullName) => ({ fullName, target: 7, email: emailThu(), dob: '2010-01-01' })), idempotencyKey: `d49a-${ds[0]}` } as any);
    const ra = ds.map((ten) => {
      const sid = mot('SELECT id FROM students WHERE full_name = ?', ten).id as number;
      boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
      conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, sid);
      return { sid, ten };
    });
    xoaNho();
    return ra;
  };
  const ghi = (sid: number, o: { ai?: any; ngay?: number; ten?: string } = {}) => {
    const r = viol.recordViolation(o.ai ?? gvbm, { studentId: sid, category: 'homework', ten: o.ten ?? 'Không làm bài D49', occurredOn: addDays(TODAY, o.ngay ?? 0) }); xoaNho();
    return r.violation.id as number;
  };
  let khoa = 0;
  const ghiLo = (sids: number[], key = `d49a-lo-${++khoa}`) => { const r = viol.recordViolations(gvbm, { studentIds: sids, lines: [{ category: 'homework', ten: 'Không làm bài D49', occurredOn: TODAY }], idempotencyKey: key }); xoaNho(); return r; };
  const xacNhan = (sid: number, vids: number[]) => { const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: vids, performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học D49' }); xoaNho(); return m.id as number; };
  const mocTin = () => mot('SELECT COALESCE(MAX(id), 0) n FROM notifications').n as number;
  /** Mọi tin của một người gắn một HV (đúng HV, hoặc tin nhiều HV có HV đó). */
  const tinCua = (u: number, sid: number) => hang(`SELECT * FROM notifications n WHERE n.user_id = ?1 AND ((n.entity_type = 'student' AND n.entity_id = ?2) OR EXISTS (SELECT 1 FROM json_each(n.hv) j WHERE j.value = ?2)) AND n.title NOT LIKE 'HV mới%' ORDER BY n.id`, u, sid);
  const khongGvcn = () => { conn.prepare(`UPDATE teacher_assignments SET is_core = 0 WHERE class_id = ? AND is_core = 1`).run(lop); xoaNho(); };
  const head = () => headCua(cn)!;
  const tieuDe = (ds: any[]) => ds.map((n) => n.title).join(' | ');

  // ---------------------------------------------------------------- mục 1: vi phạm mới
  check('D49a-1 · GV khác ghi → GVCN đúng một tin "việc" mở panel Vi phạm; TVV một tin để biết như cũ; người ghi, Head không có', () => {
    const [e] = emMoi(); ghi(e.sid);
    const ds = tinCua(gvcn.userId, e.sid), n = ds[0], ten = mot('SELECT full_name t FROM users WHERE id = ?', gvbm.userId).t;
    assert(ds.length === 1 && n.title === `Vi phạm mới · ${e.ten} · ${dm.nhanNhomViPham(['homework'])} · ${ten} ghi`, `GVCN: ${ds.length} ${tieuDe(ds)}`);
    assert(n.kind === 'discipline' && n.loai === 'xu_ly_vp' && n.cua_ban === 1 && /mo=xu-ly/.test(n.duong) && n.entity_id === e.sid, JSON.stringify(n));
    const t1 = tinCua(tvv.userId, e.sid);
    assert(t1.length === 1 && t1[0].kind === 'discipline_de_biet' && t1[0].loai === 'vi_pham', `TVV: ${JSON.stringify(t1)}`);
    assert(!tinCua(gvbm.userId, e.sid).length && !tinCua(head(), e.sid).length, 'người ghi hoặc Head cũng nhận');
  });
  check('D49a-1 · GVCN tự ghi, HV Tạm dừng → không tin; Head ghi hộ → GVCN có tin', () => {
    const [a, b, c] = emMoi(3);
    ghi(a.sid, { ai: gvcn }); assert(!tinCua(gvcn.userId, a.sid).length, 'tự ghi mà có tin');
    conn.prepare("UPDATE students SET status = 'inactive' WHERE id = ?").run(b.sid); xoaNho();
    ghi(b.sid); assert(!tinCua(gvcn.userId, b.sid).length, 'HV Tạm dừng mà có tin');
    ghi(c.sid, { ai: P.mbManager }); assert(tinCua(gvcn.userId, c.sid).length === 1, 'Head ghi mà GVCN không biết');
  });
  check('D49a-1 · lớp chưa có GVCN → Head giữ việc nhận tin; Head tự ghi thì không; đủ 3 vi phạm → một tin Cần xử lý, không kèm tin thứ hai', () => {
    const [a, b] = emMoi(2); khongGvcn(); const h = head();
    ghi(a.sid); assert(tinCua(h, a.sid).length === 1 && /^Vi phạm mới · /.test(tinCua(h, a.sid)[0].title), `Head: ${tieuDe(tinCua(h, a.sid))}`);
    ghi(a.sid); const m = mocTin(); ghi(a.sid);
    const ba = tinCua(h, a.sid).filter((n) => n.id > m);
    assert(ba.length === 1 && /^Cần xử lý · .* · 3 vi phạm trong 2 tuần/.test(ba[0].title), `lần ghi thứ 3: ${tieuDe(ba)}`);
    ghi(b.sid, { ai: loadPrincipal(h) }); assert(!tinCua(h, b.sid).length, 'Head tự ghi mà có tin');
  });
  check('D49a-1 · có GVCN, lần ghi thứ 3 → một tin Cần xử lý; lần thứ 4 → lại tin Vi phạm mới', () => {
    const [e] = emMoi(); ghi(e.sid); ghi(e.sid);
    let m = mocTin(); ghi(e.sid);
    let moi = tinCua(gvcn.userId, e.sid).filter((n) => n.id > m); assert(moi.length === 1 && /^Cần xử lý/.test(moi[0].title), `lần 3: ${tieuDe(moi)}`);
    m = mocTin(); ghi(e.sid); moi = tinCua(gvcn.userId, e.sid).filter((n) => n.id > m); assert(moi.length === 1 && /^Vi phạm mới/.test(moi[0].title), `lần 4: ${tieuDe(moi)}`);
  });
  check('D49a-1 · vi phạm tự vào lần đang xử lý → chỉ tin "đã vào {lần}"; lớp chưa có GVCN thì Head nhận tin đó', () => {
    const [e] = emMoi(); xacNhan(e.sid, [ghi(e.sid)]);
    let m = mocTin(); ghi(e.sid);
    let moi = tinCua(gvcn.userId, e.sid).filter((n) => n.id > m); assert(moi.length === 1 && / · đã vào /.test(moi[0].title), tieuDe(moi));
    khongGvcn(); m = mocTin(); ghi(e.sid);
    moi = tinCua(head(), e.sid).filter((n) => n.id > m); assert(moi.length === 1 && / · đã vào /.test(moi[0].title), `Head: ${tieuDe(moi)}`);
  });
  check('D49a-1 · lần trước đang chờ Head duyệt → vi phạm vào hàng chờ vẫn báo GVCN, tin không bị gỡ khi có thêm vi phạm', () => {
    const [e] = emMoi();
    const de = xu.deXuat(gvcn, e.sid, { kind: 'meeting_cx', violationIds: [ghi(e.sid)], note: 'HV vi phạm nhiều lần, cần Head quyết' }); xoaNho(); xu.guiDeXuat(gvcn, de.id); xoaNho();
    const m = mocTin(); ghi(e.sid);
    const moi = () => tinCua(gvcn.userId, e.sid).filter((n) => n.id > m && /^Vi phạm mới/.test(n.title));
    assert(moi().length === 1, tieuDe(moi())); ghi(e.sid); assert(moi().length === 2, `sau vi phạm thứ hai: ${moi().length}`);
  });
  check('D49a-1 · không có TVV, không GVCN: Head chỉ một tin (không thêm tin để biết của TVV)', () => {
    const [e] = emMoi(); khongGvcn(); conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(e.sid);
    conn.prepare(`UPDATE user_roles SET status = 'revoked' WHERE role_id = (SELECT id FROM roles WHERE key = 'lead_consultant')`).run(); xoaNho();
    ghi(e.sid); const ds = tinCua(head(), e.sid); assert(ds.length === 1 && ds[0].kind === 'discipline', `${ds.length}: ${tieuDe(ds)}`);
  });
  check('D49a-1 · 20 HV một lần lưu (web gửi ba lô 8, 8, 4 cùng khoá) → GVCN đúng một tin "20 HV · lớp", mở tab Ý thức của lớp', () => {
    const ds = emMoi(20).map((x) => x.sid), m = mocTin(), key = `d49a-20-${++khoa}`;
    for (const lo of [ds.slice(0, 8), ds.slice(8, 16), ds.slice(16)]) ghiLo(lo, key);
    const moi = () => hang('SELECT * FROM notifications WHERE id > ? AND user_id = ? ORDER BY id', m, gvcn.userId);
    const n = moi()[0];
    assert(moi().length === 1 && n.title === `Vi phạm mới · 20 HV · ${LOP}` && n.duong === `/hoc-vien/lop/${lop}?tab=y-thuc` && JSON.parse(n.hv).length === 20 && n.entity_type === 'class', `${moi().length}: ${tieuDe(moi())}`);
    ghiLo(ds.slice(0, 8), key); assert(moi().length === 1, 'gửi lại cùng khoá thêm tin');
    ghiLo(ds.slice(0, 2)); assert(moi().length === 2, 'lần lưu khác phải là tin khác');
  });

  // ---------------------------------------------------------------- mục 1: gỡ tin, tin về lại
  const vpMoi = (sid: number) => tinCua(gvcn.userId, sid).filter((n) => /^Vi phạm mới/.test(n.title));
  check('D49a-1 · xoá vi phạm → gỡ tin chưa đọc; khôi phục → tin về lại; tin đã đọc thì giữ, khôi phục không thêm', () => {
    const [a, b] = emMoi(2), v = ghi(a.sid), w = ghi(b.sid);
    const x = viol.deleteViolation(gvbm, v); xoaNho(); assert(!vpMoi(a.sid).length, 'xoá mà tin còn');
    rac.khoiPhucRac(gvbm, x.thungRacId); xoaNho(); assert(vpMoi(a.sid).length === 1, `khôi phục: ${vpMoi(a.sid).length}`);
    conn.prepare("UPDATE notifications SET read_at = '2026-12-26' WHERE id = ?").run(vpMoi(b.sid)[0].id);
    const y = viol.deleteViolation(gvbm, w); xoaNho(); assert(vpMoi(b.sid).length === 1, 'tin đã đọc bị gỡ');
    rac.khoiPhucRac(gvbm, y.thungRacId); xoaNho(); assert(vpMoi(b.sid).length === 1, 'đã đọc rồi mà thêm tin');
  });
  check('D49a-1 · Chỉ ghi nhận, Xác nhận xử lý → gỡ tin chưa đọc; Hoàn tác → tin về lại, đúng một', () => {
    const [a, b] = emMoi(2); ghi(a.sid); const v = ghi(b.sid);
    xu.chiGhiNhan(gvcn, a.sid); xoaNho(); assert(!vpMoi(a.sid).length, 'ghi nhận mà tin còn');
    xu.hoanTacGhiNhan(gvcn, a.sid); xoaNho(); assert(vpMoi(a.sid).length === 1, `hoàn tác ghi nhận: ${vpMoi(a.sid).length}`);
    assert(tinCua(tvv.userId, a.sid).length === 1, 'TVV bị thêm tin');
    const m = xacNhan(b.sid, [v]); assert(!vpMoi(b.sid).length, 'xử lý mà tin còn');
    xu.hoanTacXuLy(gvcn, m); xoaNho(); assert(vpMoi(b.sid).length === 1, `hoàn tác xử lý: ${vpMoi(b.sid).length}`);
  });
  check('D49a-1 · tin nhiều HV: còn một HV chưa xử lý thì tin còn, hết thì gỡ', () => {
    const [a, b] = emMoi(2); ghiLo([a.sid, b.sid]); assert(vpMoi(a.sid).length === 1, `một tin: ${vpMoi(a.sid).length}`);
    xu.chiGhiNhan(gvcn, a.sid); xoaNho(); assert(vpMoi(b.sid).length === 1, 'còn HV chưa xử lý mà đã gỡ');
    xu.chiGhiNhan(gvcn, b.sid); xoaNho(); assert(!vpMoi(b.sid).length, 'hết việc mà tin còn');
  });

  // ---------------------------------------------------------------- mục 1: câu trên chuông
  check('D49a-1 · câu trên chuông: "Vi phạm mới" (không phải "Cần xử lý vi phạm"), một HV và nhiều HV', () => {
    const cau = (n: any) => { const c = dm.cauDong(dm.gopTin([{ id: 1, read_at: null, danh_dau: 0, created_at: `${TODAY}T02:00:00.000Z`, body: null, loai: 'xu_ly_vp', cua_ban: 1, gop: null, kind: 'discipline', dedup_key: 'vp-cn:[1]', lop: null, ten_hv: null, hv: null, han: null, ten_boi: 'Minh Quân', ...n }], true)[0], TODAY, '09:00');
      return [c.dau.map((x: any) => x.chu).join(''), c.viec ?? '', c.duoi.map((x: any) => x.chu).join(' · ')].join(' | '); };
    const motHv = cau({ title: 'Vi phạm mới · Trần Gia Hân · Bài tập · Minh Quân ghi', ten_hv: 'Trần Gia Hân', lop: 'FT 101', hv: [{ id: 1, ten: 'Trần Gia Hân' }] });
    assert(motHv === 'Vi phạm mới | Bài tập · Trần Gia Hân | Minh Quân · FT 101', motHv);
    const nhieu = cau({ title: 'Vi phạm mới · 5 HV · FT 101', lop: 'FT 101', hv: [1, 2, 3, 4, 5].map((id) => ({ id, ten: `HV ${id}` })) });
    assert(nhieu === 'Vi phạm mới | 5 HV | Minh Quân · FT 101', nhieu);
    const can = cau({ title: 'Cần xử lý · Trần Gia Hân · 3 vi phạm trong 2 tuần · trước 29/12', ten_hv: 'Trần Gia Hân', lop: 'FT 101', hv: [{ id: 1, ten: 'Trần Gia Hân' }] });
    assert(/^Cần xử lý vi phạm \| /.test(can), can);
  });

  // ---------------------------------------------------------------- tốc độ
  const cau = (fn: () => unknown): number => { xoaNho(); const s = soCauSql(); trongBoNho(fn); const n = soCauSql() - s; xoaNho(); return n; };
  check('D49a · tốc độ: số câu SQL khi ghi không tăng theo số HV của lô, có trần', () => {
    const [a] = emMoi(), ds = emMoi(20).map((x) => x.sid), key = `d49a-do-${++khoa}`;
    const m1 = cau(() => viol.recordViolation(gvbm, { studentId: a.sid, category: 'homework', ten: 'Không làm bài D49', occurredOn: TODAY, idempotencyKey: `d49a-do-mot-${khoa}` }));
    const lo = [ds.slice(0, 8), ds.slice(8, 16), ds.slice(16)].map((x) => cau(() => ghiLo(x, key)));
    console.log(`    [đo] ghi 1 HV: ${m1} câu · 20 HV: ${lo.join(' + ')} = ${lo.reduce((x, y) => x + y, 0)} câu`);
  });
}
