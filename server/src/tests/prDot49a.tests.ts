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
  const cycles: any = await import('../fasttrack/cycles.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const baoPh: any = await import('../yThuc/baoPhTvv.ts');
  const giaoViec: any = await import('../worklist/giaoViec.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { trangThaiYThuc: trangThai }: any = await import('../yThuc/trangThai.ts');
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
  check('D49a-1 · 20 HV một lần lưu (web gửi ba lô 8, 8, 4 cùng khoá) → GVCN đúng một tin "20 HV · lớp", mở tab Ý thức của lớp; TVV cũng một tin', () => {
    const ds = emMoi(20).map((x) => x.sid), m = mocTin(), key = `d49a-20-${++khoa}`;
    for (const lo of [ds.slice(0, 8), ds.slice(8, 16), ds.slice(16)]) ghiLo(lo, key);
    const moi = () => hang('SELECT * FROM notifications WHERE id > ? AND user_id = ? ORDER BY id', m, gvcn.userId);
    const n = moi()[0];
    assert(moi().length === 1 && n.title === `Vi phạm mới · 20 HV · ${LOP}` && n.duong === `/hoc-vien/lop/${lop}?tab=y-thuc` && JSON.parse(n.hv).length === 20 && n.entity_type === 'class', `${moi().length}: ${tieuDe(moi())}`);
    const tv = hang(`SELECT title, hv, entity_type, duong FROM notifications WHERE id > ? AND user_id = ? AND dedup_key LIKE 'vp-tvv:%'`, m, tvv.userId);   // N631: một lần bấm là một tin, cả với TVV
    assert(tv.length === 1 && /^Vi phạm mới · 20 HV · .+ ghi$/.test(tv[0].title) && JSON.parse(tv[0].hv).length === 20 && tv[0].entity_type === 'class', `TVV: ${tieuDe(tv)}`);
    ghiLo(ds.slice(0, 8), key); assert(moi().length === 1, 'gửi lại cùng khoá thêm tin');
    /* Đợt 92 (PTA): nối theo khoá gửi, không theo ngày hay lớp; tin trước đã đọc thì giữ nguyên. */
    const tatTvv = () => hang(`SELECT * FROM notifications WHERE id > ? AND user_id = ? AND dedup_key LIKE 'vp-tvv:%' ORDER BY id`, m, tvv.userId);
    conn.prepare('UPDATE notifications SET read_at = ? WHERE id > ?').run('2026-01-01T00:00:00.000Z', m); const truoc = JSON.stringify(tatTvv());
    ghiLo(ds.slice(0, 2)); assert(moi().length === 2, 'lần lưu khác phải là tin khác');
    assert(tatTvv().length === 2 && JSON.stringify(tatTvv().slice(0, 1)) === truoc && JSON.parse(tatTvv()[1].hv).length === 2 && !tatTvv()[1].read_at, `TVV, lần lưu khác: ${tieuDe(tatTvv())}`);
  });

  check('D49a-1 · Đợt 92: tên vi phạm người dùng gõ bắt đầu bằng "{": lô sau vẫn lưu, tin đủ HV và giữ chữ của HV đầu; tin một HV vẫn hiện tên đó', () => {
    const ds = emMoi(3).map((x) => x.sid), m = mocTin(), key = `d49a-ngoac-${++khoa}`, ten = '{Chép bài} của bạn';
    for (const lo of [ds.slice(0, 1), ds.slice(1)]) {
      const r = viol.recordViolations(gvbm, { studentIds: lo, lines: [{ category: 'homework', ten, occurredOn: TODAY }], idempotencyKey: key }); xoaNho();
      assert(!r.loi.length, JSON.stringify(r.loi));
      if (lo.length === 1) { const n = hang(`SELECT body FROM notifications WHERE id > ? AND user_id = ?`, m, tvv.userId)[0]; assert(n.body === ten, `tin một HV: ${n.body}`); }
    }
    for (const u of [gvcn.userId, tvv.userId]) {
      const t = hang(`SELECT title, hv, body FROM notifications WHERE id > ? AND user_id = ?`, m, u);
      assert(t.length === 1 && JSON.parse(t[0].hv).length === 3 && ds.every((s) => JSON.parse(t[0].body).rieng[s] === ten), JSON.stringify(t));
    }
    const cau = dm.cauDong({ n: { id: 1, kind: 'discipline_de_biet', loai: 'vi_pham', title: 'Vi phạm mới · Nguyễn Văn Á · Bài tập · Trần Thị Bé ghi', body: ten, hv: [{ id: 1, ten: 'Nguyễn Văn Á' }], dedup_key: 'vp-tvv:[1]', created_at: TODAY } as any, hv: [{ khoa: '1', ten: 'Nguyễn Văn Á' }], traiDuoc: false }, TODAY, '09:00');
    assert(JSON.stringify(cau).includes('{Chép bài}'), `chuông giấu tên vi phạm: ${JSON.stringify(cau)}`);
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
  check('D49a-1 · GVCN xử lý một vi phạm, bỏ vi phạm kia ra (Đã ghi nhận) → tin của cả hai đều gỡ; đề xuất gửi Head cũng vậy', () => {
    const [a, b] = emMoi(2), v = ghi(a.sid); ghi(a.sid); xacNhan(a.sid, [v]); assert(!vpMoi(a.sid).length, `còn: ${tieuDe(vpMoi(a.sid))}`);
    const w = ghi(b.sid); ghi(b.sid); const de = xu.deXuat(gvcn, b.sid, { kind: 'meeting_cx', violationIds: [w], note: 'HV vi phạm nhiều lần, cần Head quyết' }); xoaNho(); xu.guiDeXuat(gvcn, de.id); xoaNho();
    const con = trangThai([b.sid]).get(b.sid).soMoi; assert(vpMoi(b.sid).length === con, `gửi Head: còn ${con} vi phạm chờ, tin: ${tieuDe(vpMoi(b.sid))}`);
  });
  check('D49a-1 · tin nhiều HV: còn một HV chưa xử lý thì tin còn, hết thì gỡ', () => {
    const [a, b] = emMoi(2); ghiLo([a.sid, b.sid]); assert(vpMoi(a.sid).length === 1, `một tin: ${vpMoi(a.sid).length}`);
    xu.chiGhiNhan(gvcn, a.sid); xoaNho(); assert(vpMoi(b.sid).length === 1, 'còn HV chưa xử lý mà đã gỡ');
    xu.chiGhiNhan(gvcn, b.sid); xoaNho(); assert(!vpMoi(b.sid).length, 'hết việc mà tin còn');
  });

  check('D49a-1 · tin đã đọc, GV xoá rồi ghi lại (máy dùng lại id vi phạm) → tin mới chưa đọc cho cả GVCN và TVV', () => {
    const [e] = emMoi(), v = ghi(e.sid);
    conn.prepare('UPDATE notifications SET read_at = ? WHERE entity_type = ? AND entity_id = ?').run(TODAY, 'student', e.sid);
    viol.deleteViolation(gvbm, v); xoaNho(); assert(ghi(e.sid) === v, 'ca này cần id dùng lại');
    for (const u of [gvcn.userId, tvv.userId]) assert(tinCua(u, e.sid).some((n) => n.read_at === null), `người ${u}: tin vẫn là đã đọc`);
  });

  // ---------------------------------------------------------------- mục 1: câu trên chuông
  check('D49a-1 · câu trên chuông: "Vi phạm mới" (không phải "Cần xử lý vi phạm"), một HV và nhiều HV', () => {
    const cau = (n: any) => { const c = dm.cauDong(dm.dongTinChuong([{ id: 1, read_at: null, danh_dau: 0, created_at: `${TODAY}T02:00:00.000Z`, body: null, loai: 'xu_ly_vp', cua_ban: 1, gop: null, kind: 'discipline', dedup_key: 'vp-cn:[1]', lop: null, ten_hv: null, hv: null, han: null, ten_boi: 'Minh Quân', ...n }])[0], TODAY, '09:00');
      return [c.dau.map((x: any) => x.chu).join(''), c.duoi.map((x: any) => x.chu).join(' · ')].join(' | '); };
    const motHv = cau({ title: 'Vi phạm mới · Trần Gia Hân · Bài tập · Minh Quân ghi', ten_hv: 'Trần Gia Hân', lop: 'FT 101', hv: [{ id: 1, ten: 'Trần Gia Hân' }] });
    assert(motHv === 'Minh Quân ghi vi phạm của Gia Hân | FT 101 · Bài tập', motHv);
    const nhieu = cau({ title: 'Vi phạm mới · 5 HV · FT 101', lop: 'FT 101', hv: [1, 2, 3, 4, 5].map((id) => ({ id, ten: `HV ${id}` })) });
    assert(nhieu === 'Minh Quân ghi vi phạm của HV 1, HV 2 và 3 HV | FT 101', nhieu);
    const can = cau({ title: 'Cần xử lý · Trần Gia Hân · 3 vi phạm trong 2 tuần · trước 29/12', ten_hv: 'Trần Gia Hân', lop: 'FT 101', hv: [{ id: 1, ten: 'Trần Gia Hân' }] });
    assert(can === 'Minh Quân ghi vi phạm của Gia Hân, cần bạn xử lý | FT 101 · 3 vi phạm trong 2 tuần · hạn 29/12/26', can);
  });

  // ---------------------------------------------------------------- mục 2: các tin đang thiếu
  const attempts: any = await import('../fasttrack/attempts.ts');
  const week: any = await import('../platform/week.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const tqh: any = await import('../yThuc/tuyenQuaHan.ts');
  const { luotThu } = await import('./luotThu.ts');
  const { tieuChiThu } = await import('../seed/tieuChiThu.ts');
  const theoKhoa = (u: number, dau: string) => hang('SELECT * FROM notifications WHERE user_id = ? AND substr(dedup_key, 1, length(?)) = ? ORDER BY id', u, dau, dau);
  const mt = (sid: number, no = 1) => {
    const cyc = mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id;
    const a = luotThu(conn, attempts.createAttempt, P.admin, { studentId: sid, cycleId: cyc, classId: lop, no, periodId: week.ensurePeriod(t2(TODAY)).id }); xoaNho();
    return a.id as number;
  };
  const t2 = (iso: string) => addDays(iso, -((new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7));
  /** Head nhập bốn bài kia trước, `p` nhập Writing Task 1 cuối cùng: lượt chốt đúng ở lần lưu của `p`. */
  const w1 = (p: any, aid: number, band = 3) => {
    if (!mot("SELECT 1 x FROM assessment_scores WHERE attempt_id = ? AND skill = 'speaking'", aid)) for (const k of ['listening', 'reading', 'writing2', 'speaking']) {
      attempts.saveScore(P.mbManager, aid, k, k === 'listening' || k === 'reading' ? { band } : { criteria: tieuChiThu(band) }, TODAY); xoaNho(); }
    attempts.saveScore(p, aid, 'writing1', { criteria: tieuChiThu(band) }, TODAY); xoaNho();
  };
  const KM = `case-mt:${lop}:`, boTinMt = () => conn.prepare("DELETE FROM notifications WHERE dedup_key GLOB 'case-mt:*'").run();   // tin của dữ liệu mẫu

  check('D49a-2a · MT có SOS sinh Case → GV bộ môn giữ Case mỗi lần một tin (N629): HV sau là tin riêng, tin trước giữ nguyên; lưu lại điểm không thêm gì; GVCN không có tin này', () => {
    boTinMt(); const ql = P.mbManager, [a, b, c] = emMoi(3), la = mt(a.sid);
    w1(ql, la);
    const chu = mot("SELECT owner_user_id u FROM sos_cases WHERE student_id = ? AND topic = 'writing1' AND status != 'done'", a.sid)?.u;
    assert(chu === gvbm.userId, `chủ Case: ${chu}`);
    const tin = () => theoKhoa(gvbm.userId, KM);
    assert(tin().length === 1 && tin()[0].title === `Việc mới · Case SOS · MT1 · ${a.ten} · ${LOP}` && tin()[0].duong === `/cong-viec?nhom=case-hoc-thuat&lop=${lop}` && tin()[0].loai === 'viec_moi' && tin()[0].cua_ban === 1, JSON.stringify(tin()));
    w1(ql, la); assert(tin().length === 1 && JSON.parse(tin()[0].hv).length === 1, 'lưu lại điểm mà tin đổi');
    const dau = tin()[0].id, cua = (sid: number) => tin().filter((n) => JSON.parse(n.hv).join() === String(sid));
    w1(ql, mt(b.sid)); assert(tin().length === 2 && cua(a.sid)[0]?.id === dau && cua(b.sid)[0]?.title === `Việc mới · Case SOS · MT1 · ${b.ten} · ${LOP}`, JSON.stringify(tin()));
    conn.prepare('UPDATE notifications SET read_at = ? WHERE id = ?').run(TODAY, dau);
    w1(ql, mt(c.sid)); assert(tin().length === 3 && cua(a.sid)[0].read_at === TODAY && cua(c.sid)[0].read_at === null, `đã đọc rồi có HV mới: ${JSON.stringify(tin())}`);
    assert(!theoKhoa(gvcn.userId, KM).length, 'GVCN đã có tin SOS mà thêm tin');
  });
  check('D49a-2a · GV tự nhập điểm Case của mình → không tin; MT đạt → không tin; câu trên chuông', () => {
    boTinMt(); const [a, b] = emMoi(2);
    w1(gvbm, mt(a.sid)); assert(mot("SELECT 1 x FROM sos_cases WHERE student_id = ? AND status != 'done'", a.sid) && !theoKhoa(gvbm.userId, KM).length, 'tự nhập mà có tin');
    w1(P.mbManager, mt(b.sid), 8); assert(!theoKhoa(gvbm.userId, KM).length, 'đạt mà có tin');
    const c = dm.cauDong(dm.dongTinChuong([{ id: 1, read_at: null, danh_dau: 0, created_at: `${TODAY}T02:00:00.000Z`, body: null, loai: 'viec_moi', cua_ban: 1, gop: null, kind: 'giao_viec', dedup_key: `${KM}1`, lop: null, ten_hv: null,
      hv: [{ id: 1, ten: 'An' }, { id: 2, ten: 'Bình' }, { id: 3, ten: 'Chi' }], entity_type: 'class', entity_id: lop, student_id: null, boi: 1, ten_boi: 'Head', title: `Việc mới · Case SOS · MT1 · 3 HV · ${LOP}` }])[0], TODAY, '10:00');
    assert(c.dau.map((x: any) => x.chu).join('') === 'Head giao bạn Case SOS của An, Bình, Chi' && c.duoi.map((x: any) => x.chu).join() === `${LOP},MT1`, JSON.stringify(c));
  });

  const DONG = 'bao-ph-dong:';
  check('D49a-2b · thu hồi lần xử lý khi TVV đang giữ việc Trao đổi với PH → TVV một tin để biết; Head huỷ thu hồi → gỡ tin', () => {
    const [e] = emMoi(), mid = xacNhan(e.sid, [ghi(e.sid)]);
    assert(mot('SELECT trang_thai t FROM viec_bao_ph WHERE measure_id = ?', mid).t === 'mo', 'việc chưa mở');
    xu.thuHoiXuLy(P.mbManager, mid, { lyDo: 'Ghi nhầm lần xử lý', baoLai: false }); xoaNho();
    const ds = theoKhoa(tvv.userId, DONG);
    assert(ds.length === 1 && ds[0].loai === 'vp_doi' && ds[0].cua_ban === 0 && ds[0].title.startsWith('Xử lý đã thu hồi · ') && ds[0].title.includes(e.ten), JSON.stringify(ds));
    xu.huyThuHoiYThuc(P.mbManager, mid); xoaNho(); assert(!theoKhoa(tvv.userId, DONG).length, 'huỷ thu hồi mà tin còn');
  });
  check('D49a-2b · PH đã được báo rồi mới thu hồi → TVV một tin; có tích Báo lại PH → chỉ tin của việc Báo lại PH; GVCN bỏ vi phạm đã báo PH → TVV một tin, Hoàn tác thì gỡ', () => {
    const bp: any = baoPh; const [a, b, c] = emMoi(3);
    const xong = (sid: number, n: number) => { const v = Array.from({ length: n }, () => ghi(sid)), mid = xacNhan(sid, v), id = mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', mid).id;
      bp.ghiKetQuaBaoPh(tvv, { viecIds: [id], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã gọi mẹ HV', xuLyLuc: bp.xemViecBaoPh(tvv, id).xuLyLuc }); xoaNho(); return { v, mid }; };
    xu.thuHoiXuLy(P.mbManager, xong(a.sid, 1).mid, { lyDo: 'Ghi nhầm lần xử lý', baoLai: false }); xoaNho(); assert(theoKhoa(tvv.userId, DONG).length === 1, 'đã báo PH mà không có tin');
    xu.thuHoiXuLy(P.mbManager, xong(b.sid, 1).mid, { lyDo: 'Ghi nhầm lần xử lý', baoLai: true }); xoaNho(); assert(theoKhoa(tvv.userId, DONG).length === 1, 'có việc Báo lại PH mà thêm tin');
    const x = xong(c.sid, 2); xu.suaLanXuLy(gvcn, x.mid, { violationIds: [x.v[0]], capNhatLuc: mot('SELECT COALESCE(updated_at, created_at) l FROM discipline_measures WHERE id = ?', x.mid).l, performedOn: TODAY, note: 'Nhắc nhở HV sau giờ học D49' }); xoaNho();
    const s = theoKhoa(tvv.userId, `sua-lan:${x.mid}:`); assert(s.length === 1 && s[0].loai === 'vp_doi' && s[0].cua_ban === 0, JSON.stringify(s));
    xu.hoanTacSuaLan(gvcn, x.mid); xoaNho(); assert(!theoKhoa(tvv.userId, `sua-lan:${x.mid}:`).length, 'Hoàn tác mà tin còn');
  });

  check('D49a-2d · máy rút vi phạm vì GV không phản hồi → GV đã ghi một tin để biết; TVV vẫn một tin như cũ', () => {
    const [e] = emMoi(), v = ghi(e.sid), v2 = ghi(e.sid); xacNhan(e.sid, [v, v2]);
    const id = tl.traLai(tvv, { violationId: v, lyDo: 'Ghi rõ HV thiếu bài nào trong tuần' }).id; xoaNho();
    conn.prepare('UPDATE vi_pham_tra_lai SET han = ? WHERE id = ?').run(addDays(TODAY, -5), id);
    tqh.tuyenQuaHanChiNhanh(cn, TODAY); xoaNho();
    const ds = theoKhoa(gvbm.userId, `vp-rut:${v}`);
    assert(ds.length === 1 && ds[0].loai === 'vp_doi' && ds[0].cua_ban === 0 && ds[0].title.includes(e.ten), JSON.stringify(ds));
    assert(theoKhoa(tvv.userId, `tra-lai-kq:${id}`).length === 1, 'TVV');
  });

  check('D49a-2e · người khác xoá vi phạm → GV đã ghi một tin để biết; khôi phục thì gỡ; tự xoá thì không', () => {
    const [a, b] = emMoi(2), v = ghi(a.sid), x = viol.deleteViolation(gvcn, v); xoaNho();
    const tin = () => theoKhoa(gvbm.userId, 'vp-xoa:');
    assert(tin().length === 1 && tin()[0].loai === 'vp_doi' && tin()[0].cua_ban === 0 && tin()[0].title === `Vi phạm đã xoá · ${a.ten}`, JSON.stringify(tin()));
    rac.khoiPhucRac(gvcn, x.thungRacId); xoaNho(); assert(!tin().length, 'khôi phục mà tin còn');
    viol.deleteViolation(gvbm, ghi(b.sid)); xoaNho(); assert(!tin().length, 'tự xoá mà có tin');
  });

  // ---------------------------------------------------------------- mục 3: GVCN trả lại từng vi phạm (N504)
  const ma = (fn: () => unknown): { ma: number; chu: string } => { try { fn(); return { ma: 200, chu: '' }; } catch (e: any) { return { ma: e?.status ?? 500, chu: String(e?.message ?? e) }; } finally { xoaNho(); } };
  const LY = 'Ghi rõ HV thiếu bài nào trong tuần', soTra = () => mot('SELECT COUNT(*) n FROM vi_pham_tra_lai').n as number;
  const traLai = (p: any, violationId: number) => { const r = tl.traLai(p, { violationId, lyDo: LY }); xoaNho(); return r; };
  const co = (p: any, sid: number): Map<number, any> => { xoaNho(); return new Map((giaoViec.xemGiaoViec(p, 'xu_ly', sid).viPham ?? []).map((x: any) => [x.id, x])); };
  const vaiMoi = (role: string) => loadPrincipal(accounts.createAccount(P.admin, { email: `d49a.${role}${++khoa}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d49a-vai', fullName: `D49A ${role}`, roles: [{ role, branches: role === 'cx' ? [] : ['MB'] }] }).userId as number);
  const gvcnKhac = () => { const r = mot(`SELECT ta.user_id u, ta.class_id c FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE ta.is_core = 1 AND ta.status = 'active' AND ta.user_id NOT IN (?, ?) AND c.id != ? AND c.branch_id = ?
      AND NOT EXISTS (SELECT 1 FROM teacher_assignments x WHERE x.user_id = ta.user_id AND x.class_id = ?) LIMIT 1`, gvcn.userId, gvbm.userId, lop, cn, lop); return { p: loadPrincipal(r.u), lop: r.c as number }; };

  check('D49a-3 · GVCN trả lại vi phạm GV khác ghi → GV đó một tin việc; panel Vi phạm của GVCN có nút, trả rồi thì hiện "đã trả lại"; bấm hai lần không thêm', () => {
    const [e] = emMoi(), v = ghi(e.sid);
    assert(co(gvcn, e.sid).get(v)?.coTheTraLai === true, 'GVCN không có nút');
    const r = traLai(gvcn, v);
    assert(r.phuTrach.map((x: any) => x.id).join() === String(gvbm.userId) && r.coTheRut === true && r.hoanTacDuoc === true && r.coTheLam === false, JSON.stringify({ ...r, viPham: null }));
    const tin = theoKhoa(gvbm.userId, `tra-lai:${r.id}`);
    assert(tin.length === 1 && tin[0].cua_ban === 1 && tin[0].title.startsWith(`Vi phạm bị trả lại · ${e.ten}`), JSON.stringify(tin));
    const x = co(gvcn, e.sid).get(v); assert(x.coTheTraLai === false && x.traLai?.id === r.id, JSON.stringify(x));
    const n = soTra(); assert(traLai(gvcn, v).id === r.id && soTra() === n, 'bấm hai lần thêm yêu cầu');
  });
  check('D49a-3 · vi phạm GVCN tự ghi, hoặc người ghi đã nghỉ → không nút, 403 nói lý do, không ghi gì; cả lần xử lý → 403', () => {
    const [a, b, c] = emMoi(3), tu = ghi(a.sid, { ai: gvcn }), khac = ghi(a.sid), nghi = vaiMoi('teacher');
    const cu = ghi(b.sid); conn.prepare('UPDATE violations SET reported_by = ? WHERE id = ?').run(nghi.userId, cu); conn.prepare("UPDATE users SET status = 'inactive' WHERE id = ?").run(nghi.userId); xoaNho();
    const ds = co(gvcn, a.sid); assert(!ds.get(tu)?.coTheTraLai && ds.get(khac).coTheTraLai === true && !tl.traLaiCuaViPham(gvcn, tu, { consultant_user_id: tvv.userId, student_id: a.sid }).coThe, 'cờ từng vi phạm');
    assert(co(gvcn, b.sid).get(cu).coTheTraLai === false, 'người ghi đã nghỉ mà có nút');
    const n = soTra(), x = ma(() => tl.traLai(gvcn, { violationId: tu, lyDo: LY })), y = ma(() => tl.traLai(gvcn, { violationId: cu, lyDo: LY }));
    assert(x.ma === 403 && /bạn ghi/.test(x.chu) && y.ma === 403 && /không còn/.test(y.chu), JSON.stringify([x, y]));
    const mid = xacNhan(c.sid, [ghi(c.sid)]);
    assert(ma(() => tl.traLai(gvcn, { measureId: mid, lyDo: LY })).ma === 403 && soTra() === n, 'cả lần xử lý');
    assert(ma(() => tl.traLai(tvv, { measureId: mid, lyDo: LY })).ma === 200, 'TVV trả cả lần như cũ');
  });
  check('D49a-3 · GV bộ môn, Admin, BPXL, GVCN lớp khác, GVCN lớp cũ → 403, không ghi gì; TVV, CX, Head trả được như cũ', () => {
    const [e] = emMoi(), v = ghi(e.sid), n = soTra(), k = gvcnKhac();
    for (const [ten, p] of [['GV bộ môn', gvbm], ['Admin', vaiMoi('office_admin')], ['BPXL', vaiMoi('scheduler')], ['GVCN lớp khác', k.p]] as const) assert(ma(() => tl.traLai(p, { violationId: v, lyDo: LY })).ma === 403, ten);
    for (const [ten, p] of [['TVV', tvv], ['CX', vaiMoi('cx')], ['Head', P.mbManager]] as const) { const r = traLai(p, v); assert(r.phuTrach[0].id === gvbm.userId, ten); tl.hoanTacTraLai(p, r.id); xoaNho(); }
    conn.prepare("UPDATE enrollments SET class_id = ? WHERE student_id = ? AND status = 'active'").run(k.lop, e.sid); xoaNho();
    assert(ma(() => tl.traLai(gvcn, { violationId: v, lyDo: LY })).ma === 403, 'GVCN lớp cũ'); assert(soTra() === n, 'có yêu cầu bị ghi');
  });
  check('D49a-3 · GVCN chỉ rút yêu cầu mình gửi; GV đã đọc thì có tin "GVCN đã rút"; Hoàn tác 60 giây xoá hẳn; TVV rút được yêu cầu của GVCN', () => {
    const [a, b] = emMoi(2), v = ghi(a.sid), cua = traLai(tvv, ghi(b.sid));
    assert(tl.xemTraLai(gvcn, cua.id).coTheRut === false && ma(() => tl.rutTraLai(gvcn, cua.id)).ma === 403, 'rút yêu cầu của TVV');
    let r = traLai(gvcn, v); conn.prepare('UPDATE notifications SET read_at = ? WHERE dedup_key = ?').run(TODAY, `tra-lai:${r.id}`);
    tl.rutTraLai(gvcn, r.id); xoaNho();
    const tin = theoKhoa(gvbm.userId, `tra-lai-kq:${r.id}`); assert(tin.length === 1 && tin[0].title.startsWith('GVCN đã rút yêu cầu · ') && tin[0].loai === 'khac' && !tin[0].cua_ban, JSON.stringify(tin));
    r = traLai(gvcn, v); tl.hoanTacTraLai(gvcn, r.id); xoaNho(); assert(!mot('SELECT 1 x FROM vi_pham_tra_lai WHERE id = ?', r.id) && !theoKhoa(gvbm.userId, `tra-lai:${r.id}`).length, 'Hoàn tác');
    r = traLai(gvcn, v); tl.rutTraLai(tvv, r.id); xoaNho(); assert(mot('SELECT trang_thai t FROM vi_pham_tra_lai WHERE id = ?', r.id).t === 'rut', 'TVV rút');
  });
  check('D49a-3 · GV giữ nguyên / xoá → GVCN đã trả một tin, mở được yêu cầu (không mở việc của TVV); GVCN không tự trả lời thay GV', () => {
    const [a, b] = emMoi(2), v = ghi(a.sid); xacNhan(a.sid, [v]);
    const r = traLai(gvcn, v);
    assert(ma(() => tl.giuNguyenTraLai(gvcn, r.id, { traLoi: 'HV đúng là thiếu bài' })).ma === 403, 'GVCN tự trả lời');
    tl.giuNguyenTraLai(gvbm, r.id, { traLoi: 'HV thiếu bài đọc số 3' }); xoaNho();
    const tin = theoKhoa(gvcn.userId, `tra-lai-kq:${r.id}`);
    assert(tin.length === 1 && tin[0].title.startsWith('GV đã trả lời · ') && tin[0].duong === `/cong-viec?theo-doi=tra_lai:${r.id}`, JSON.stringify(tin));
    assert(!theoKhoa(tvv.userId, `tra-lai-kq:${r.id}`).length, 'TVV không trả mà có tin');
    const w = ghi(b.sid), s = traLai(gvcn, w); viol.deleteViolation(gvbm, w); xoaNho(); assert(theoKhoa(gvcn.userId, `tra-lai-kq:${s.id}`).length === 1, 'xoá mà không tin');
  });
  check('D49a-3 · mọi vi phạm chờ của HV đang bị trả lại → việc Vi phạm còn đó nhưng không quá hạn; còn một vi phạm chưa trả → tính hạn như cũ', () => {
    const [e] = emMoi(), v = ghi(e.sid), w = ghi(e.sid), sau = addDays(TODAY, 12);
    const viec = (ngay: string) => { setConfig('demo_date', ngay); xoaNho(); const x = (mywork.myWork(gvcn, {}).items as any[]).find((i) => i.key === `yt_xu_ly:${e.sid}`); setConfig('demo_date', TODAY); xoaNho(); return x; };
    assert(viec(sau)?.urgency === 'overdue', `chưa trả: ${JSON.stringify(viec(sau))}`);
    const r = traLai(gvcn, v); assert(viec(sau)?.urgency === 'overdue', 'mới trả một trong hai');
    const s = traLai(gvcn, w); let x = viec(sau); assert(x && x.urgency === 'normal' && x.due === null && x.statusLabel === 'Chờ GV sửa', `trả hết: ${JSON.stringify(x)}`);
    setConfig('demo_date', sau); xoaNho(); assert(giaoViec.xemGiaoViec(gvcn, 'xu_ly', e.sid).tamDung === true, 'panel còn tô quá hạn'); setConfig('demo_date', TODAY); xoaNho();
    giaoViec.suaHan(gvcn, 'xu_ly', e.sid, { han: addDays(TODAY, 2), hanCu: null }); xoaNho();
    x = viec(sau); assert(x?.urgency === 'normal', `hạn đặt tay: ${JSON.stringify(x)}`);
  });
  check('D49a-3 · GV gửi lại sau khi hạn đã qua → GVCN có 3 ngày tính cả ngày gửi (như Trao đổi với PH), mọi nơi cùng hạn; hạn cũ muộn hơn thì giữ; vi phạm chưa trả vẫn theo hạn của nó', () => {
    const [a, b, c, d] = emMoi(4), tre = addDays(TODAY, 12), moi = addDays(tre, 2);
    /* Bản chính: "hôm nay" và đồng hồ là một → giả cả hai. */
    const Goc = Date, o = (ngay: string, fn: () => void) => {
      const lech = Goc.parse(`${ngay}T03:00:00.000Z`) - Goc.now();
      (globalThis as any).Date = class extends Goc { constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(Goc.now() + lech); } static now() { return Goc.now() + lech; } };
      setConfig('demo_date', ngay); xoaNho(); try { fn(); } finally { globalThis.Date = Goc; setConfig('demo_date', TODAY); xoaNho(); }
    };
    const viec = (sid: number): any => { xoaNho(); return (mywork.myWork(gvcn, {}).items as any[]).find((i) => i.key === `yt_xu_ly:${sid}`); };
    const dong = (id: number) => { tl.giuNguyenTraLai(gvbm, id, { traLoi: 'HV thiếu bài đọc số 3' }); xoaNho(); };
    const chot = (id: number) => mot('SELECT han_xu_ly h FROM violations WHERE id = ?', id).h as string | null;
    /* Trả hết hai vi phạm; GV gửi lại một, một còn ở GV: không đỏ ngay. */
    const v = ghi(a.sid), w = ghi(a.sid), r = traLai(gvcn, v), s = traLai(gvcn, w);
    o(tre, () => {
      dong(r.id); let x = viec(a.sid); assert(x.due === moi && x.urgency !== 'overdue' && x.statusLabel !== 'Chờ GV sửa', `gửi lại một: ${JSON.stringify(x)}`);
      dong(s.id); x = viec(a.sid); const p: any = giaoViec.xemGiaoViec(gvcn, 'xu_ly', a.sid);
      assert(x.due === moi && p.han === moi && p.tamDung === false && chot(v) === moi && chot(w) === moi, `gửi lại hết: ${x.due} ${p.han} ${chot(v)} ${chot(w)}`);
    });
    o(addDays(moi, 1), () => assert(viec(a.sid).urgency === 'overdue', 'hết 3 ngày vẫn phải quá hạn'));
    /* Gửi lại ngay trong ngày: hạn cũ muộn hơn → giữ. */
    const y = ghi(b.sid), cu = viec(b.sid).due; o(TODAY, () => dong(traLai(gvcn, y).id)); assert(viec(b.sid).due === cu && chot(y) === cu && cu > addDays(TODAY, 2), `rút ngắn hạn: ${cu} → ${viec(b.sid).due}`);
    /* Một vi phạm chưa trả: hạn của nó vẫn tính. */
    ghi(c.sid); const z = traLai(gvcn, ghi(c.sid)); o(tre, () => { dong(z.id); assert(viec(c.sid).urgency === 'overdue', 'vi phạm chưa trả mất hạn'); });
    /* Hạn đặt tay đã qua: cũng thành 3 ngày; đặt lại sớm hơn sau đó thì theo người đặt; Hoàn tác trả hạn đặt tay cũ. */
    const t = traLai(gvcn, ghi(d.sid)); giaoViec.suaHan(gvcn, 'xu_ly', d.sid, { han: addDays(TODAY, 2), hanCu: null }); xoaNho();
    o(tre, () => {
      tl.giuNguyenTraLai(gvbm, t.id, { traLoi: 'HV thiếu bài đọc số 3' }); xoaNho(); assert(viec(d.sid).due === moi, `hạn đặt tay: ${viec(d.sid).due}`);
      tl.hoanTacTraLai(gvbm, t.id); xoaNho(); assert(mot('SELECT han_chon h FROM viec_xu_ly WHERE id = ?', d.sid).h === addDays(TODAY, 2) && viec(d.sid).statusLabel === 'Chờ GV sửa', 'Hoàn tác');
      dong(t.id); giaoViec.suaHan(gvcn, 'xu_ly', d.sid, { han: addDays(tre, 1), hanCu: moi }); xoaNho(); assert(viec(d.sid).due === addDays(tre, 1), `đặt sớm hơn: ${viec(d.sid).due}`);
    });
  });

  // ---------------------------------------------------------------- rà đợt gộp 26/12
  const TIN_LAN = `(n.dedup_key LIKE 'tra-lai-kq:%' OR n.dedup_key LIKE 'bao-ph-dong:%')`;
  const tinLan = (u: number, sid: number, tu: number) => hang(`SELECT n.dedup_key k, n.title FROM notifications n WHERE n.user_id = ? AND n.entity_id IN (SELECT ?2 UNION SELECT id FROM discipline_measures WHERE student_id = ?2) AND n.id > ?3 AND ${TIN_LAN} ORDER BY n.id`, u, sid, tu);
  check('D49a-4 · TVV trả cả lần xử lý, lần đó bị thu hồi → TVV đúng một tin (kết quả trả lại); CX trả thì TVV vẫn có tin để biết', () => {
    const [a, b] = emMoi(2), ma1 = xacNhan(a.sid, [ghi(a.sid)]); let m = mocTin();
    tl.traLai(tvv, { measureId: ma1, lyDo: LY }); xoaNho();
    xu.thuHoiXuLy(gvcn, ma1, { lyDo: 'Ghi nhầm lần xử lý', baoLai: false }); xoaNho();
    assert(mot('SELECT status s FROM discipline_measures WHERE id = ?', ma1).s === 'thu_hoi', 'GVCN chưa thu hồi được');
    let ds = tinLan(tvv.userId, a.sid, m); assert(ds.length === 1 && ds[0].k.startsWith('tra-lai-kq:'), JSON.stringify(ds));
    const mb = xacNhan(b.sid, [ghi(b.sid)]); m = mocTin();
    tl.traLai(vaiMoi('cx'), { measureId: mb, lyDo: LY }); xoaNho();
    xu.thuHoiXuLy(gvcn, mb, { lyDo: 'Ghi nhầm lần xử lý', baoLai: false }); xoaNho();
    ds = tinLan(tvv.userId, b.sid, m); assert(ds.length === 1 && ds[0].k.startsWith('bao-ph-dong:'), `CX trả: ${JSON.stringify(ds)}`);
    const kq = hang(`SELECT dedup_key k FROM notifications WHERE user_id = ? AND id > ? AND entity_id = ? AND title LIKE '%Có kết quả%'`, tvv.userId, m, b.sid);
    assert(!kq.length, `TVV hai tin cho một lần thu hồi: ${JSON.stringify(kq)}`);
  });
  check('D49a-4 · yêu cầu trả lại đã có kết quả từ trước, về sau lần xử lý mới bị thu hồi → TVV vẫn nhận tin thu hồi', () => {
    const [e] = emMoi(), v = ghi(e.sid), mid = xacNhan(e.sid, [v]), r = traLai(tvv, v);
    tl.giuNguyenTraLai(gvbm, r.id, { traLoi: 'HV thiếu bài đọc số 3' }); xoaNho(); const m = mocTin();
    xu.thuHoiXuLy(P.mbManager, mid, { lyDo: 'Ghi nhầm lần xử lý', baoLai: false }); xoaNho();
    const ds = tinLan(tvv.userId, e.sid, m); assert(ds.length === 1 && ds[0].k.startsWith('bao-ph-dong:'), JSON.stringify(ds));
  });
  check('D49a-4 · lần xử lý chỉ một vi phạm, TVV trả lại, GV im lặng → đêm máy rút, lần xử lý huỷ: TVV đúng một tin', () => {
    const [e] = emMoi(), v = ghi(e.sid), mid = xacNhan(e.sid, [v]), m = mocTin(), r = traLai(tvv, v);
    conn.prepare('UPDATE vi_pham_tra_lai SET han = ? WHERE id = ?').run(addDays(TODAY, -5), r.id);
    tqh.tuyenQuaHanChiNhanh(cn, TODAY); xoaNho();
    assert(mot('SELECT status s FROM discipline_measures WHERE id = ?', mid).s === 'huy', 'lần xử lý chưa huỷ');
    const ds = tinLan(tvv.userId, e.sid, m); assert(ds.length === 1 && ds[0].k === `tra-lai-kq:${r.id}`, JSON.stringify(ds));
  });
  check('D49a-5 · vi phạm của lộ trình cũ: người khác xoá thì không gửi tin; không trả lại được (403 "chỉ xem"), không nút', () => {
    const [e] = emMoi(), v = ghi(e.sid), w = ghi(e.sid), s = { consultant_user_id: tvv.userId, student_id: e.sid };
    assert(tl.traLaiCuaViPham(tvv, v, s).coThe === true, 'lộ trình đang học phải trả được');
    cycles.createCycle(P.mbManager, { studentId: e.sid, route: 'RF', targetScore: 7, startedAt: TODAY });
    conn.prepare(`UPDATE learning_cycles SET reset_bac_y_thuc = 1 WHERE student_id = ? AND status = 'active'`).run(e.sid); xoaNho();
    const n = soTra(), x = ma(() => tl.traLai(tvv, { violationId: v, lyDo: LY }));
    assert(x.ma === 403 && /lộ trình cũ/.test(x.chu) && soTra() === n, JSON.stringify(x));
    assert(tl.traLaiCuaViPham(tvv, v, s).coThe === false && tl.traLaiCuaViPham(gvcn, v, s).coThe === false, 'còn nút Trả lại');
    viol.deleteViolation(P.mbManager, w); xoaNho(); assert(!theoKhoa(gvbm.userId, `vp-xoa:${w}`).length, 'xoá mục lộ trình cũ mà có tin');
  });
  check('D49a-6 · đủ 3 vi phạm, GVCN đã đọc tin, GV xoá rồi ghi lại trong ngày → tin Cần xử lý về lại chưa đọc', () => {
    const [e] = emMoi(); ghi(e.sid); ghi(e.sid); const v = ghi(e.sid), tin = () => theoKhoa(gvcn.userId, `yt-bat-buoc:${e.sid}:`);
    assert(tin().length === 1, tieuDe(tin())); conn.prepare('UPDATE notifications SET read_at = ? WHERE id = ?').run(TODAY, tin()[0].id);
    viol.deleteViolation(gvbm, v); xoaNho(); ghi(e.sid);
    assert(tin().length === 1 && tin()[0].read_at === null, JSON.stringify(tin()));
  });

  // ---------------------------------------------------------------- tốc độ
  const cau = (fn: () => unknown): number => { xoaNho(); const s = soCauSql(); trongBoNho(fn); const n = soCauSql() - s; xoaNho(); return n; };
  check('D49a · tốc độ: số câu SQL khi ghi không tăng theo số HV của lô, có trần', () => {
    const [a] = emMoi(), ds = emMoi(20).map((x) => x.sid), key = `d49a-do-${++khoa}`;
    const m1 = cau(() => viol.recordViolation(gvbm, { studentId: a.sid, category: 'homework', ten: 'Không làm bài D49', occurredOn: TODAY, idempotencyKey: `d49a-do-mot-${khoa}` }));
    const lo = [ds.slice(0, 8), ds.slice(8, 16), ds.slice(16)].map((x) => cau(() => ghiLo(x, key)));
    console.log(`    [đo] ghi 1 HV: ${m1} câu · 20 HV: ${lo.join(' + ')} = ${lo.reduce((x, y) => x + y, 0)} câu`);
    const gv: any = giaoViec, [e] = emMoi(); for (let i = 0; i < 3; i += 1) ghi(e.sid);
    const panel = (p: any) => cau(() => gv.xemGiaoViec(p, 'xu_ly', e.sid));
    const lai = traLai(gvcn, ghi(e.sid)).id;
    console.log(`    [đo] GV giữ nguyên, gửi lại: ${cau(() => tl.giuNguyenTraLai(gvbm, lai, { traLoi: 'HV thiếu bài đọc số 3' }))} câu`);
    const lm = mt(a.sid); for (const k of ['listening', 'reading', 'writing2', 'speaking']) { attempts.saveScore(P.mbManager, lm, k, k === 'listening' || k === 'reading' ? { band: 3 } : { criteria: tieuChiThu(3) }, TODAY); xoaNho(); }
    const chot = cau(() => attempts.saveScore(P.mbManager, lm, 'writing1', { criteria: tieuChiThu(3) }, TODAY));
    console.log(`    [đo] panel Vi phạm (3 vi phạm): GVCN ${panel(gvcn)} · TVV ${panel(tvv)} · Head ${panel(P.mbManager)} câu · lưu điểm làm MT chốt SOS (5 Case): ${chot} câu`);
  });
}
