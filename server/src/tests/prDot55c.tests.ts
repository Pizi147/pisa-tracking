/**
 * Đợt 55c (N524, chủ SP 27/12): mở khung việc thì tên người còn hai chữ · Mô tả một câu rõ cần làm gì · họp RP 2.1 về CX toàn hệ thống trước ·
 * "Báo PH, không nâng bậc" không qua Head khi chưa đủ 3 vi phạm / 2 tuần · hai lỗi khối Case. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { readFileSync } from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot55cTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 55c · N524: tên hai chữ, mô tả rõ việc, CX toàn hệ thống, báo PH không nâng bậc');
  const d: any = await import('../../../shared/domain/index.ts');
  const web = (x: string) => readFileSync(`web/src/${x}`, 'utf8');

  // ------------------------------------------------------------------ Việc 6: tên hai chữ khi mở khung việc
  check('Đ55c-6a · đang mở khung việc: tên rút hai chữ ở mọi bề rộng danh sách; dòng dưới vẫn chỉ rút khi hẹp; đóng khung: tên đủ', () => {
    /** Bỏ mọi khối `@container {…}` / `@media {…}`: phần còn lại là luật áp ở mọi bề rộng. */
    const ngoaiBeRong = (css: string) => { let ra = '', sau = 0, chan = false; for (const dong of css.split('\n')) {
      if (!chan && /^\s*@(container|media)/.test(dong)) { chan = true; sau = 0; }
      if (!chan) { ra += `${dong}\n`; continue; }
      sau += (dong.match(/\{/g) ?? []).length - (dong.match(/\}/g) ?? []).length;
      if (sau <= 0) chan = false;
    } return ra; };
    const css = web('index.css'), moi = ngoaiBeRong(css.replace(/\/\*[\s\S]*?\*\//g, ''));
    assert(/\.co-pn \.cvA-v \.ten-du \{ display: none; \}/.test(moi) && /\.co-pn \.cvA-v \.ten-gon \{ display: inline; \}/.test(moi), 'tên còn theo bề rộng danh sách');
    assert(/@container \(max-width: 560px\) \{\s*\.co-pn \.cvA-v \.cv-kt > \.cv-tuan/.test(css), 'dòng dưới chỉ rút khi danh sách hẹp');
    assert(/\n\s*\.ten-gon \{ display: none; \}/.test(moi) && !/^\s*\.cvA-v \.ten-/m.test(css), 'đóng khung: tên đủ');
  });
  check('Đ55c-6b · mọi tên người ở dòng việc đi qua TenGon; chú thích trong ngoặc của tên nhân viên không giữ tên dài', () => {
    for (const [ca, gon] of [['Lê Bảo An (part time)', 'Bảo An'], ['Nguyễn Thị Hà (tạm nghỉ)', 'Nguyễn Hà'], ['Lê Bảo An', 'Bảo An'], ['3 người', '3 người'], ['Chưa có TVV', 'Chưa có TVV']]) assert(d.tenGon(ca) === gon, `${ca} → ${d.tenGon(ca)}`);
    assert(/<TenGon ten=\{y\.hocVien/.test(web('modules/duyet/YeuCauCuaToi.tsx')), 'Yêu cầu của tôi còn in thẳng tên HV');
  });

  // ------------------------------------------------------------------ Việc 10: hai lỗi khối Case
  check('Đ55c-10a · bước Phương án chỉ ✓ khi có PA đã chạy; Case đóng mà PA chưa bắt đầu / còn chờ xác nhận → chờ', () => {
    const tt = (canDong: boolean, ds: any[], o: any = {}) => d.ttBuocPa({ canDong, ds, cho: false, dangLam: false, ...o });
    const chua = { chuaChay: true }, choXn = { awaitingConfirmation: true }, chay = { status: 'started' };
    for (const [ten, co, can] of [
      ['đóng, PA duy nhất chưa bắt đầu', tt(false, [chua]), 'cho'], ['đóng, PA còn chờ xác nhận', tt(false, [choXn]), 'cho'], ['đóng, không PA', tt(false, []), 'cho'],
      ['đóng, có PA đã chạy', tt(false, [chua, chay]), 'xong'], ['mở, PA đang chạy, hết chờ', tt(true, [chay]), 'xong'], ['mở, còn PA chờ', tt(true, [chay, choXn], { cho: true }), 'dang'],
      ['mở, chỉ PA chưa bắt đầu', tt(true, [chua]), 'dang'], ['mở, chỉ PA chờ xác nhận', tt(true, [choXn], { cho: true }), 'cho'], ['mở, đang làm bước này', tt(true, [], { dangLam: true }), 'dang'],
    ]) assert(co === can, `${ten}: ${co}`);
    const cp = web('modules/cases/CasePanel.tsx');
    assert(/const ttPa = ttBuocPa\(/.test(cp), 'CasePanel dùng ttBuocPa');
    assert(/const ttKq = !dsKq\.length \? 'cho' : !canDong \? 'xong'/.test(cp), 'bước Kết quả trống mà vẫn ✓');
  });
  check('Đ55c-10b · PA loại lạ hiện "Khác", không hiện mã; loại có tên giữ nguyên', () => {
    assert(d.tenLoaiPa('teacher_change_request') === 'Khác' && d.INTERVENTION_KIND_LABEL.teacher_change_request === 'Khác', d.tenLoaiPa('teacher_change_request'));
    assert(d.tenLoaiPa('tutor') === 'Kèm 1-1 với GV' && d.tenLoaiPa('bo_tro') === 'Bổ trợ', 'loại có tên');
  });

  // ------------------------------------------------------------------ đồ dùng chung cho các ca ghi
  const gv: any = await import('../worklist/giaoViec.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { myWork } = await import('../worklist/mywork.ts') as any;
  const { headCua } = await import('../worklist/nguoiNhan.ts') as any;
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const doc = <T = any>(fn: () => T): T => { xoaNho(); const x = fn(); xoaNho(); return x; };
  const gvcn = P.coreTeacher;
  const MB = one("SELECT id FROM branches WHERE code = 'MB'").id as number;
  const TVV = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id`, MB).id as number;
  let seq = 0;
  /** Tài khoản thử; `cn` null = toàn hệ thống. */
  const nguoi = (role: string, cn: string | null): any => {
    seq += 1;
    const id = accounts.createAccount(P.admin, { email: `dot55c.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot55c', fullName: `Thu D55c ${seq}`, roles: [{ role, branches: cn ? [cn] : [] }] }).userId as number;
    xoaNho();
    return loadPrincipal(id);
  };
  const xoaVai = (...vai: string[]) => { conn.prepare(`UPDATE user_roles SET status = 'revoked' WHERE status = 'active' AND role_id IN (SELECT id FROM roles WHERE key IN (${vai.map((v) => `'${v}'`).join()}))`).run(); xoaNho(); };
  const emMoi = (lop = 'MB FT 101') => {
    seq += 1;
    const tenHv = `D55c ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId(lop), rows: [{ fullName: tenHv, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d55c-${tenHv}` } as any);
    const sid = one('SELECT id FROM students WHERE full_name = ?', tenHv).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    if (lop.startsWith('MB')) conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(TVV, sid);
    xoaNho();
    return sid;
  };
  const ghiVp = (sid: number, ten = 'Không làm bài D55c', p = P.admin) => { const id = viol.recordViolation(p, { studentId: sid, category: 'homework', ten, occurredOn: addDays(TODAY, -1) }).violation.id as number; xoaNho(); return id; };
  /** Lần xử lý RP 2.1 có họp: khai WL1 trước để bậc kế là RP 2.1 + M. */
  const lanHop = (lop?: string) => {
    const sid = emMoi(lop), vp = ghiVp(sid), ai = lop ? P.admin : gvcn;
    xu.khaiBac(ai, sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' }); xoaNho();
    const m = xu.xacNhanXuLy(ai, sid, { violationIds: [vp], performedOn: TODAY, performerName: null, note: 'Hẹn họp phụ huynh' }); xoaNho();
    return { sid, mid: m.id as number, kq: one("SELECT * FROM meeting_phan WHERE xu_ly_id = ? AND phan = 'ket_qua'", m.id) };
  };
  const giuViec = (loai: string, id: number) => (doc(() => gv.docViec(loai, id)).phuTrach as number[]).join();
  const viecCua = (uid: number, key: string) => (doc(() => myWork(loadPrincipal(uid), {})).items as any[]).filter((i) => i.key === key).length;

  // ------------------------------------------------------------------ Việc 8: họp vi phạm về CX toàn hệ thống trước
  for (const [khi, dung, giu] of [['CX toàn hệ thống + CX chi nhánh + GĐCN', ['cx:', 'cx:MB', 'branch_director:MB'], 'cx:'], ['CX chi nhánh + GĐCN', ['cx:MB', 'branch_director:MB'], 'cx:MB'],
    ['chỉ GĐCN', ['branch_director:MB'], 'branch_director:MB'], ['không ai', [], null]] as const) check(`Đ55c-8a · chi nhánh có ${khi}: Kết quả họp vi phạm về ${giu ?? 'Head'}; bước chưa sinh, chuông, Công việc cùng người`, thu(() => {
    xoaVai('cx', 'branch_director');
    const ds: Record<string, any> = Object.fromEntries(dung.map((v) => [v, nguoi(v.split(':')[0], v.split(':')[1] || null)]));
    const u = giu ? ds[giu].userId as number : headCua(MB) as number;
    const cho = emMoi(); ghiVp(cho); xu.khaiBac(gvcn, cho, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' });
    const xem = doc(() => gv.vaiMeetingXemTruoc('ket_qua', MB, true));
    assert((xem?.ids ?? []).join() === (giu ? String(u) : ''), `xem trước: ${JSON.stringify(xem)}`);
    const n0 = one('SELECT MAX(id) m FROM notifications').m, x = lanHop();
    assert(giuViec('meeting', x.kq.id) === String(u), `giữ: ${giuViec('meeting', x.kq.id)} ≠ ${u}`);
    assert(all(`SELECT user_id u FROM notifications WHERE id > ? AND title LIKE 'Việc mới%Kết quả họp%' AND entity_id = ?`, n0, x.sid).map((r) => r.u).join() === String(u), 'chuông Việc mới đúng một người');
    for (const p of Object.values(ds)) assert(viecCua(p.userId, `meeting_ket_qua:${x.kq.id}`) === Number(p.userId === u), `Công việc của ${p.userId}`);
    const td = giu ? JSON.stringify(doc(() => gv.viecTheoDoi(loadPrincipal(u)))) : '';
    assert(!td.includes(`"loai":"meeting","refId":${x.kq.id},`), 'người giữ không theo dõi thêm chính việc đó');
    assert(giu !== null || doc(() => gv.xemGiaoViec(P.admin, 'meeting', x.kq.id)), 'mở được');
  }));
  check('Đ55c-8b · nhiều CX toàn hệ thống: chia người ít việc hơn; việc đang mở giữ người; hết vai thì sang CX toàn hệ thống còn lại; họp SOS không về CX toàn hệ thống', thu(() => {
    xoaVai('cx', 'branch_director');
    const cn = nguoi('cx', 'MB'), cu = lanHop();
    assert(giuViec('meeting', cu.kq.id) === String(cn.userId), 'dựng: CX chi nhánh giữ');
    const a = nguoi('cx', null), b = nguoi('cx', null);
    assert(giuViec('meeting', cu.kq.id) === String(cn.userId), 'CX toàn hệ thống vào sau: việc đang mở giữ người');
    const x = lanHop(), y = lanHop();
    assert(giuViec('meeting', x.kq.id) === String(a.userId) && giuViec('meeting', y.kq.id) === String(b.userId), 'chia đều');
    conn.prepare("UPDATE user_roles SET status = 'revoked' WHERE user_id = ?").run(a.userId);
    assert(giuViec('meeting', x.kq.id) === String(b.userId), 'hết vai → CX toàn hệ thống còn lại');
    assert(gv.chonNguoiLuat('ket_qua', MB, x.sid, false) === cn.userId, 'SOS: CX chi nhánh');
    conn.prepare("UPDATE user_roles SET status = 'revoked' WHERE user_id = ?").run(cn.userId); xoaNho();
    assert(gv.chonNguoiLuat('ket_qua', MB, x.sid, false) === null, 'SOS: CX toàn hệ thống không nhận');
  }));
  check('Đ55c-8c · CX toàn hệ thống mở và ghi được kết quả họp ở mọi chi nhánh', thu(() => {
    xoaVai('cx', 'branch_director');
    const cx = nguoi('cx', null);
    const lop = ['MB FT 101', 'BC FT 205', 'HD FT 302', 'UB FT 401'];
    for (const l of lop) {
      const x = lanHop(l);
      assert(giuViec('meeting', x.kq.id) === String(cx.userId) && viecCua(cx.userId, `meeting_ket_qua:${x.kq.id}`) === 1, `${l}: giữ`);
      assert(doc(() => gv.xemGiaoViec(cx, 'meeting', x.kq.id)), `${l}: mở`);
      doc(() => gv.xongPhanMeeting(cx, x.kq.id, { ketQua: 'Đã gặp PH' }));
      assert(one('SELECT trang_thai t, xong_boi b FROM meeting_phan WHERE id = ?', x.kq.id).b === cx.userId, `${l}: ghi`);
    }
  }));
}
