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
  const i18n: any = await import('../../../shared/i18n/index.ts');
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
    const m = xu.xacNhanXuLy(ai, sid, { violationIds: [vp], performedOn: TODAY, performerName: null, note: 'Hẹn meeting phụ huynh' }); xoaNho();
    return { sid, mid: m.id as number, kq: one("SELECT * FROM meeting_phan WHERE xu_ly_id = ? AND phan = 'ket_qua'", m.id) };
  };
  const giuViec = (loai: string, id: number) => (doc(() => gv.docViec(loai, id)).phuTrach as number[]).join();
  const viecCua = (uid: number, key: string) => (doc(() => myWork(loadPrincipal(uid), {})).items as any[]).filter((i) => i.key === key).length;

  // ------------------------------------------------------------------ Việc 8: họp vi phạm về CX toàn hệ thống trước
  for (const [khi, dung, giu] of [['CX toàn hệ thống + CX chi nhánh + GĐCN', ['cx:', 'cx:MB', 'branch_director:MB'], 'cx:'], ['CX chi nhánh + GĐCN', ['cx:MB', 'branch_director:MB'], 'cx:MB'],
    ['chỉ GĐCN', ['branch_director:MB'], 'branch_director:MB'], ['không ai', [], null]] as const) check(`Đ55c-8a · chi nhánh có ${khi}: Kết quả meeting vi phạm về ${giu ?? 'Head'}; bước chưa sinh, chuông, Công việc cùng người`, thu(() => {
    xoaVai('cx', 'branch_director');
    const ds: Record<string, any> = Object.fromEntries(dung.map((v) => [v, nguoi(v.split(':')[0], v.split(':')[1] || null)]));
    const u = giu ? ds[giu].userId as number : headCua(MB) as number;
    const cho = emMoi(); ghiVp(cho); xu.khaiBac(gvcn, cho, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' });
    const xem = doc(() => gv.vaiMeetingXemTruoc('ket_qua', MB, true));
    assert((xem?.ids ?? []).join() === (giu ? String(u) : ''), `xem trước: ${JSON.stringify(xem)}`);
    const n0 = one('SELECT MAX(id) m FROM notifications').m, x = lanHop();
    assert(giuViec('meeting', x.kq.id) === String(u), `giữ: ${giuViec('meeting', x.kq.id)} ≠ ${u}`);
    assert(all(`SELECT user_id u FROM notifications WHERE id > ? AND title LIKE 'Việc mới%Kết quả meeting%' AND entity_id = ?`, n0, x.sid).map((r) => r.u).join() === String(u), 'chuông Việc mới đúng một người');
    for (const p of Object.values(ds)) assert(viecCua(p.userId, `meeting_ket_qua:${x.kq.id}`) === Number(p.userId === u), `Công việc của ${p.userId}`);
    const td = giu ? JSON.stringify(doc(() => gv.viecTheoDoi(loadPrincipal(u)))) : '';
    assert(!td.includes(`"loai":"meeting","refId":${x.kq.id},`), 'người giữ không theo dõi thêm chính việc đó');
    assert(giu !== null || doc(() => gv.xemGiaoViec(P.admin, 'meeting', x.kq.id)), 'mở được');
  }));
  check('Đ55c-8b · nhiều CX toàn hệ thống: chia người ít việc hơn; việc đang mở giữ người; hết vai thì sang CX toàn hệ thống còn lại; meeting SOS không về CX toàn hệ thống', thu(() => {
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
  check('Đ55c-8c · CX toàn hệ thống mở và ghi được kết quả meeting ở mọi chi nhánh', thu(() => {
    xoaVai('cx', 'branch_director');
    const cx = nguoi('cx', null);
    const lop = ['MB FT 101', 'BC FT 205', 'HD FT 302', 'UB FT 401'];
    for (const l of lop) {
      const x = lanHop(l);
      assert(giuViec('meeting', x.kq.id) === String(cx.userId) && viecCua(cx.userId, `meeting_ket_qua:${x.kq.id}`) === 1, `${l}: giữ`);
      assert(doc(() => gv.xemGiaoViec(cx, 'meeting', x.kq.id)), `${l}: mở`);
      doc(() => gv.xongPhanMeeting(cx, x.kq.id, { ketQua: 'Đã meeting với PH' }));
      assert(one('SELECT trang_thai t, xong_boi b FROM meeting_phan WHERE id = ?', x.kq.id).b === cx.userId, `${l}: ghi`);
    }
  }));

  // ------------------------------------------------------------------ Việc 9: "Báo PH, không nâng bậc" không qua Head khi chưa đủ 3 vi phạm / 2 tuần
  const tt: any = await import('../yThuc/trangThai.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const { trangThaiYThuc } = tt;
  const em = (sid: number) => doc(() => trangThaiYThuc([sid], TODAY)).get(sid) as any;
  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } finally { xoaNho(); } };
  const the = (sid: number) => all("SELECT * FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND hoc_vien_id = ?", sid);
  const viecTvv = (sid: number) => all("SELECT * FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo'", sid);
  const khongNang = (sid: number, ids: number[], v: any = {}, p = gvcn) => { const m = xu.xacNhanXuLy(p, sid, { violationIds: ids, khongNang: true, note: '', bacDaThay: em(sid).bac, ...v }); xoaNho(); return m; };
  /** HV có `n` vi phạm chờ, bậc khai `bac` (0 = chưa có bậc). */
  const emVp = (n: number, bac = 0) => { const sid = emMoi(); if (bac) { xu.khaiBac(gvcn, sid, { bac, ghiChu: 'theo hồ sơ cũ' }); xoaNho(); } return { sid, ids: Array.from({ length: n }, (_, i) => ghiVp(sid, `Không làm bài ${i + 1}`)) }; };

  for (const n of [1, 2]) check(`Đ55c-9a · ${n} vi phạm: báo PH không nâng bậc → không thẻ duyệt, một việc TVV, bậc giữ nguyên, lý do để trống được; chưa có bậc cũng dùng được; không meeting, không đòi thư WL`, thu(() => {
    for (const bac of [0, 2, 3, 4]) {   // 3 = WL1, 4 = RP 2.1 + M
      const { sid, ids } = emVp(n, bac), m = khongNang(sid, ids);
      assert(!the(sid).length, `bậc ${bac}: có thẻ duyệt`);
      const v = viecTvv(sid);
      assert(v.length === 1 && v[0].measure_id === m.id && v[0].nhan === 'Không nâng bậc VP', `bậc ${bac}: ${JSON.stringify(v)}`);
      const e = em(sid);
      assert(e.bac === bac && !e.soMoi && !e.soBatBuoc && m.status === 'done', `bậc ${bac} → ${e.bac}, ${m.status}`);
      assert(!all('SELECT 1 FROM meeting_phan WHERE xu_ly_id = ?', m.id).length, `bậc ${bac}: sinh meeting`);
      assert(doc(() => xu.yThucHocVien(gvcn, sid)).dongThoiGian.some((x: any) => x.loai === 'xu-ly' && x.id === m.id && x.nhan === 'Không nâng bậc VP'), 'có trong Lịch sử');
    }
  }));
  check('Đ55c-9b · đủ 3 vi phạm / 2 tuần: máy chủ không nhận đường không qua Head; gửi Head như luật cũ → thẻ duyệt, chưa có việc TVV', thu(() => {
    const { sid, ids } = emVp(3, 2);
    const e = loiCua(() => khongNang(sid, ids));
    assert(e?.status === 409 && e.details?.duBa === true, `${e?.status} ${e?.message}`);
    const e1 = loiCua(() => khongNang(sid, ids.slice(0, 1)));
    assert(e1?.status === 409, 'tích một trong ba vi phạm vẫn là đủ ba');
    assert(loiCua(() => khongNang(sid, ids, {}, P.mbManager))?.status === 409, 'Head cũng đi đường cũ');
    assert(!viecTvv(sid).length && em(sid).soBatBuoc === 3, 'không ghi gì');
    assert(loiCua(() => xu.deXuat(gvcn, sid, { kind: 'report_2', violationIds: ids, note: '' }))?.status === 400, 'lý do vẫn bắt buộc');
    const m = xu.deXuat(gvcn, sid, { kind: 'report_2', violationIds: ids, note: 'HV đã hứa sửa, xin giữ bậc' }); xoaNho();
    xu.guiDeXuat(gvcn, m.id); xoaNho();
    assert(the(sid).length === 1 && the(sid)[0].trang_thai === 'cho' && !viecTvv(sid).length, 'thẻ duyệt, chưa việc TVV');
  }));
  check('Đ55c-9c · vi phạm thứ ba ghi lúc đang mở form → máy chủ báo lại, không ghi gì; form giữ chữ và chuyển sang gửi Head', thu(() => {
    const { sid, ids } = emVp(2, 1);
    ghiVp(sid, 'Vi phạm thứ ba');
    const e = loiCua(() => khongNang(sid, ids));
    assert(e?.status === 409 && e.details?.duBa === true && /3 vi phạm/.test(e.message), `${e?.status} ${e?.message}`);
    assert(!viecTvv(sid).length && !the(sid).length, 'không ghi gì');
    const w = web('modules/yThuc/XacNhanXuLyPanel.tsx'), k = w.slice(w.indexOf('details?.duBa'), w.indexOf('details?.duBa') + 320);
    assert(k.includes('reload()') && !/setMoTa\(''\)/.test(k), 'form nạp lại, không xoá chữ');
  }));
  check('Đ55c-9d · Hoàn tác thu việc TVV, vi phạm về chờ xử lý; Thu hồi được; gửi lại cùng khoá không sinh lần thứ hai; GV không giữ việc bị chặn', thu(() => {
    const { sid, ids } = emVp(2);
    assert(loiCua(() => khongNang(sid, ids, {}, P.subjectTeacher))?.status === 403, 'GV bộ môn');
    const m = khongNang(sid, ids, { idempotencyKey: 'd55c-9d' }), m2 = khongNang(sid, ids, { idempotencyKey: 'd55c-9d' });
    assert(m.id === m2.id && viecTvv(sid).length === 1, 'gửi lại cùng khoá');
    xu.hoanTacXuLy(gvcn, m.id); xoaNho();
    assert(!viecTvv(sid).length && em(sid).soMoi === 2, `${viecTvv(sid).length} việc, ${em(sid).soMoi} chờ`);
    const l = khongNang(sid, ids);
    xu.thuHoiXuLy(gvcn, l.id, { lyDo: 'Ghi nhầm học viên', baoLai: false }); xoaNho();
    assert(!viecTvv(sid).length && em(sid).soMoi === 2 && em(sid).bac === 0, 'thu hồi: việc TVV rời, vi phạm về chờ');
  }));
  check('Đ55c-9e · thẻ "Không nâng bậc VP" gửi Head trước bản này: vẫn chờ Head, duyệt xong mới có việc TVV', thu(() => {
    const { sid, ids } = emVp(1, 2);
    const m = xu.deXuat(gvcn, sid, { kind: 'report_2', violationIds: ids, note: 'HV đã hứa sửa, xin giữ bậc' }); xoaNho();
    xu.guiDeXuat(gvcn, m.id); xoaNho();
    assert(the(sid)[0]?.trang_thai === 'cho' && !viecTvv(sid).length, 'chờ Head');
    xu.chotDeXuatYThuc(m.id, TODAY, P.mbManager.userId); xoaNho();
    assert(viecTvv(sid).length === 1, 'duyệt xong có việc TVV');
  }));
  check('Đ55c-9f · câu máy ghi của lần không nâng bậc không bị đọc thành chữ người gõ; quyết định ghi "Không nâng bậc VP"', thu(() => {
    const { sid, ids } = emVp(2), m = khongNang(sid, ids);
    const r = one('SELECT * FROM discipline_measures WHERE id = ?', m.id);
    assert(r.note.startsWith('**Không nâng bậc VP** · '), r.note);
    assert(doc(() => tt.quyetBac(r)) === 'Không nâng bậc VP', 'quyết định');
    assert(bp.ghiChuNguoiGo(r, ['Không làm bài 1', 'Không làm bài 2']) === '', bp.ghiChuNguoiGo(r, []));
  }));

  // ------------------------------------------------------------------ Việc 7: Mô tả một câu, rõ cần làm gì
  const khoi = (p: any, loai: string, id: number) => doc(() => gv.xemGiaoViec(p, loai, id));
  const duyet: any = await import('../duyet/yeuCau.ts');
  const { chuTron } = d;
  const pTvv = () => loadPrincipal(TVV);
  const W2 = d.mondayOfDate(addDays(TODAY, 7)) as string, maTuan = d.tuanLich(W2, TODAY) as string;
  check('Đ55c-7a · mỗi loại việc báo PH một câu: ai báo gì với PH; trường nào không có thì bỏ vế đó', () => {
    const cau = (o: any, ai?: string) => d.cauBaoPh(o, TODAY, ai);
    for (const [co, muon] of [
      [cau({ loai: 'sos', luot: 2 }), 'TVV báo PH điểm MT2 của con và những gì trung tâm đang hỗ trợ.'], [cau({ loai: 'sos' }), 'TVV báo PH điểm của con và những gì trung tâm đang hỗ trợ.'],
      [cau({ loai: 'meeting', luot: 3 }), 'TVV báo PH điểm MT3 của con, kết quả meeting và những gì trung tâm đang hỗ trợ.'],
      [cau({ loai: 'test', luot: 1, nhan: 'Kết quả Progress' }), 'TVV báo PH kết quả Progress của con.'],
      [cau({ loai: 'test', nhan: 'Kết quả Final · Chuyển lớp', lop: 'MB FT 101', tuan: W2 }), `TVV báo PH kết quả Final của con và việc chuyển sang lớp MB FT 101 từ ${maTuan}.`],
      [cau({ loai: 'vi_pham', kind: 'report_2' }), 'TVV báo PH các vi phạm của con, xử lý lần này: RP 1.2.'],
      [cau({ loai: 'vi_pham', kind: 'report_4_meeting' }), 'TVV báo PH các vi phạm của con, xử lý lần này: RP 2.1, có meeting với CX. CVXL xếp lịch meeting.'],
      [cau({ loai: 'vi_pham', kind: 'meeting_cx' }), 'TVV báo PH các vi phạm của con, xử lý lần này: meeting với CX. CVXL xếp lịch meeting.'],
      [cau({ loai: 'vi_pham', kind: 'other', ten: 'Meeting với PH tại trung tâm' }), 'TVV báo PH các vi phạm của con, xử lý lần này: Meeting với PH tại trung tâm.'],
      [cau({ loai: 'vi_pham', kind: 'other', ten: 'Không nâng bậc VP' }), 'TVV báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.**'],
      [cau({ loai: 'vi_pham', kind: 'report_2', khongNang: 1 }), 'TVV báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.**'],
      [cau({ loai: 'vi_pham', kind: 'report_4_meeting', khongNang: 1 }), 'TVV báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.**'],
      [cau({ loai: 'vi_pham' }), 'TVV báo PH các vi phạm của con.'], [cau({ loai: 'vi_pham', kind: 'report_2', them: 1 }), 'TVV báo PH các vi phạm mới thêm của con.'],
      [cau({ loai: 'vi_pham', kind: 'report_2', lai: 1 }), 'TVV báo lại PH: RP 1.2 đã thu hồi.'], [cau({ loai: 'vi_pham', kind: 'report_2', khongNang: 1, lai: 1 }), 'TVV báo lại PH: lần nhắc nhở đã thu hồi.'],
      [cau({ loai: 'chuyen_lop', nhan: 'Chuyển lớp', lop: 'MB FT 101', tuan: W2 }), `TVV báo PH: con chuyển sang lớp MB FT 101 từ ${maTuan}.`], [cau({ loai: 'chuyen_lop', nhan: 'Chuyển lớp' }), 'TVV báo PH: con chuyển lớp.'],
      [cau({ loai: 'chuyen_lop', nhan: 'Báo lại · Chuyển lớp', lop: 'MB FT 101', tuan: W2 }), `TVV báo lại PH: con chuyển sang lớp MB FT 101 từ ${maTuan}.`], [cau({ loai: 'chuyen_lop', nhan: 'Báo lại · Huỷ chuyển lớp', lop: 'MB FT 101', tuan: W2 }), 'TVV báo lại PH: con không chuyển lớp nữa.'],
      [cau({ loai: 'tinh_hinh' }), 'TVV báo PH tình hình học tập GV đã gửi.'], [cau({ loai: 'nhac_nho' }), 'TVV báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.**'],
      [cau({ loai: 'sos', luot: 2 }, 'Lead TVV'), 'Lead TVV báo PH điểm MT2 của con và những gì trung tâm đang hỗ trợ.'],
    ]) { assert(co === muon, `"${co}" thay vì "${muon}"`); assert(!/undefined|null|  |:\s*\.|,\s*\./.test(co), `câu cụt: ${co}`); for (const en of [co, chuTron(co)].map((x) => i18n.dichMau('en', x))) assert(!/[ăâđêôơưàáảãạèéẻẽẹìíỉĩịòóỏõọùúủũụỳýỷỹỵ]/i.test(en.replace(/Meeting với PH tại trung tâm/, '')), `bản Anh: ${co} → ${en}`); }
  });
  /** Câu ở mọi chỗ TVV gặp việc: khung việc, danh sách (chữ rê chuột), Tuyến, chuông. */
  const moiCho = (vid: number, khi: string, cau: string, n0?: number) => {
    const co = khoi(pTvv(), 'bao_ph', vid).moTaTuDong as string;
    assert(co === cau, `${khi} khung việc: "${co}" thay vì "${cau}"`);
    const it = (doc(() => myWork(pTvv(), {})).items as any[]).find((x) => x.key === `bao-ph:${vid}`);
    assert(it?.reason === chuTron(cau), `${khi} danh sách: ${it?.reason}`);
    const v = doc(() => bp.xemViecBaoPh(pTvv(), vid)), t2 = doc(() => tuyen.tuyenTheoKhoa(pTvv(), tuyen.khoaBaoPh(v)));
    const b = t2.buoc.find((x: any) => x.viec?.loai === 'bao_ph' && x.viec.id === vid);
    assert(b?.noiDung === cau, `${khi} Tuyến: ${JSON.stringify(b)}`);
    if (n0 !== undefined) { const c = one("SELECT body FROM notifications WHERE id > ? AND user_id = ? AND dedup_key LIKE 'bao-ph-moi:%' ORDER BY id DESC", n0, TVV); assert(c?.body === chuTron(cau), `${khi} chuông: ${c?.body}`); }
    return it;
  };
  const tbMax = () => (one('SELECT MAX(id) m FROM notifications').m ?? 0) as number;
  check('Đ55c-7b · khung việc, danh sách, Tuyến, chuông của TVV cùng một câu: nâng bậc · RP 2.1 có meeting · không nâng (lưu thẳng, Head duyệt, Head áp thẳng)', thu(() => {
    const nang = emVp(1), n1 = tbMax(), m1 = xu.xacNhanXuLy(gvcn, nang.sid, { violationIds: nang.ids, performedOn: TODAY, note: '' }); xoaNho();
    const it = moiCho(viecTvv(nang.sid)[0].id, 'nâng', 'TVV báo PH các vi phạm của con, xử lý lần này: RP 1.1.', n1);
    assert(d.tenViecDu(it).nhat === 'RP 1.1' && m1.id, d.chuDuTen(d.tenViecDu(it)));
    const n2 = tbMax(), h = lanHop();
    moiCho(viecTvv(h.sid)[0].id, 'meeting', 'TVV báo PH các vi phạm của con, xử lý lần này: RP 2.1, có meeting với CX. CVXL xếp lịch meeting.', n2);
    conn.prepare('DELETE FROM meeting_phan WHERE xu_ly_id = ?').run(h.mid); xoaNho();   // lần cũ, có trước việc họp (N282): không có họp thật thì câu không nhắc
    moiCho(viecTvv(h.sid)[0].id, 'RP 2.1 cũ không có việc meeting', 'TVV báo PH các vi phạm của con, xử lý lần này: RP 2.1.');
    const KN = 'TVV báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.**';
    const a = emVp(2), n3 = tbMax(); khongNang(a.sid, a.ids);
    const b = emVp(1, 2), mb = xu.deXuat(gvcn, b.sid, { kind: 'report_2', violationIds: b.ids, note: 'HV đã hứa sửa, xin giữ bậc' }); xoaNho();
    const itA = moiCho(viecTvv(a.sid)[0].id, 'không nâng', KN, n3);
    xu.guiDeXuat(gvcn, mb.id); xoaNho();
    const y = the(b.sid)[0].id as number; doc(() => duyet.duyetYeuCau(P.mbManager, y, {}));
    const itB = moiCho(viecTvv(b.sid)[0].id, 'Head duyệt không nâng', KN);
    assert(khoi(pTvv(), 'bao_ph', viecTvv(b.sid)[0].id).viecChinh.bac === 'Không nâng bậc VP', 'nhãn bậc đầu khung không cãi câu "không report"');
    const c = emVp(1, 2), mc = xu.deXuat(P.mbManager, c.sid, { kind: 'report_2', violationIds: c.ids, note: 'Giữ bậc, đã trao đổi' }); xoaNho(); xu.guiDeXuat(P.mbManager, mc.id); xoaNho();
    const itC = moiCho(viecTvv(c.sid)[0].id, 'Head áp thẳng', KN);
    for (const x of [itA, itB, itC]) assert(d.tenViecDu(x).nhat === 'Không nâng bậc VP', `dòng dưới: ${d.chuDuTen(d.tenViecDu(x))}`);
  }));
  check('Đ55c-7c · SOS: câu ở khung việc, danh sách, Tuyến; Mô tả việc chính dòng TVV nói báo điểm và đang hỗ trợ; Mô tả việc chính vi phạm theo cách xử lý đã chọn', thu(() => {
    const v = one(`SELECT v.id, v.student_id sid, a.id luot, a.attempt_no no FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id AND x.kind = 'talk_family' JOIN assessment_attempts a ON a.id = x.attempt_id JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND s.archived_at IS NULL AND s.branch_id = ? ORDER BY v.id`, MB);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(TVV, v.sid); conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = NULL WHERE id = ?').run(v.id);
    conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'bo' WHERE student_id = ? AND id != ? AND trang_thai = 'mo'").run(v.sid, v.id); xoaNho();
    moiCho(v.id, 'SOS', `TVV báo PH điểm MT${v.no} của con và những gì trung tâm đang hỗ trợ.`);
    const s = doc(() => ph.moTaSosTuDong([v.luot])).get(v.luot) as string;
    assert(s.split('\n').includes('- **TVV:** báo PH điểm của con và những gì đang hỗ trợ.'), s);
    const dong = (sid: number) => (khoi(P.admin, 'xu_ly', sid).moTaTuDong as string).split('\n').find((x) => x.startsWith('- **TVV:**'));
    const a = emVp(2, 1); assert(dong(a.sid) === '- **TVV:** báo PH các vi phạm của con, xử lý lần này: RP 1.2.', `chưa xử lý: ${dong(a.sid)}`);
    khongNang(a.sid, a.ids); assert(dong(a.sid) === '- **TVV:** báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.**', `không nâng: ${dong(a.sid)}`);
    const h = lanHop(); assert(dong(h.sid) === '- **TVV:** báo PH các vi phạm của con, xử lý lần này: RP 2.1, có meeting với CX.', `có meeting: ${dong(h.sid)}`);
    const ng = [addDays(TODAY, -1)];
    assert(/TVV:\*\* báo PH .*Chỉ nhắc nhở/.test(d.moTaDangTich(ng, 'Không nâng bậc VP', 'other', 'giu')) && /xử lý lần này: RP 1\.2\./.test(d.moTaDangTich(ng, 'RP 1.2', 'report_2')), 'form Xử lý xem trước theo cách đang chọn');
    const vc = khoi(P.admin, 'bao_ph', one("SELECT id FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo'", a.sid).id).viecChinh;
    assert(vc.moTa.includes('- **TVV:** báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.**'), vc.moTa);
  }));
  check('Đ55c-7d · chữ người gõ thắng câu máy; BPXL không thấy bậc, số vi phạm; hai việc của một HV (N572): mỗi khung một câu kèm chữ GVCN của lần đó', thu(() => {
    const a = emVp(2); xu.xacNhanXuLy(gvcn, a.sid, { violationIds: a.ids.slice(0, 1), performedOn: TODAY, note: 'Nhắc HV nộp bài đúng hạn' }); xoaNho();
    const vid = viecTvv(a.sid)[0].id as number;
    const it2 = xu.xacNhanXuLy(gvcn, a.sid, { violationIds: a.ids.slice(1), khongNang: true, note: '', taoMoi: true, bacDaThay: em(a.sid).bac }); xoaNho();
    const [c1, c2] = [vid, one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', it2.id).id as number].map((id) => khoi(pTvv(), 'bao_ph', id));
    assert(it2.id && c1.moTaTuDong === 'TVV báo PH các vi phạm của con, xử lý lần này: RP 1.1.' && c1.viecChinh.moTa === 'Nhắc HV nộp bài đúng hạn' && c2.moTaTuDong === 'TVV báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.**' && c2.viecChinh.moTa !== c1.viecChinh.moTa,
      JSON.stringify([c1, c2].map((x) => [x.moTaTuDong, x.viecChinh.moTa])));
    doc(() => gv.suaMoTa(P.admin, 'bao_ph', vid, { moTa: 'Gọi mẹ sau 18h', moTaCu: null }));
    assert(khoi(pTvv(), 'bao_ph', vid).moTa.noiDung === 'Gọi mẹ sau 18h', 'chữ người gõ');
    const h = lanHop(), xep = one("SELECT id FROM meeting_phan WHERE xu_ly_id = ? AND phan = 'xep_lich'", h.mid).id;
    assert(khoi(P.admin, 'meeting', xep).moTaTuDong === 'CVXL xếp lịch để CX/GĐCN meeting với PH về vi phạm.', 'BPXL');
  }));

  // ------------------------------------------------------------------ N526: lần không nâng là đã xử lý, không đếm vào 3 / 2 tuần · N525: không nâng thì không họp · nhãn bậc theo quyết định đã ghi
  const duBa = (sid: number) => doc(() => xu.yThucHocVien(gvcn, sid)).duBa as boolean;
  const baoXong = (sid: number) => { conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE student_id = ?").run(sid); xoaNho(); };
  check('Đ55c-11a · vi phạm đã "Báo PH, không nâng bậc" là đã xử lý (N526): cái thứ ba vẫn báo PH ngay, không qua Head; thu hồi lần đó thì đếm lại; ba cái còn chờ vẫn qua Head', thu(() => {
    const { sid, ids } = emVp(1);
    khongNang(sid, ids); baoXong(sid);
    const b = ghiVp(sid, 'Vi phạm thứ hai'); assert(!duBa(sid), 'mới hai'); khongNang(sid, [b], { bacDaThay: 0 }); baoXong(sid);
    const c = ghiVp(sid, 'Vi phạm thứ ba'), e = em(sid);
    assert(!duBa(sid) && e.soBatBuoc === 0 && e.soMoi === 1 && !e.theoLuat, JSON.stringify([duBa(sid), e.soBatBuoc, e.soMoi, e.theoLuat]));
    khongNang(sid, [c], { bacDaThay: 0 }); assert(viecTvv(sid).length === 1 && em(sid).soMoi === 0, 'cái thứ ba: việc TVV ngay, không thẻ Head');
    baoXong(sid); for (let i = 4; i <= 6; i++) ghiVp(sid, `Vi phạm ${i}`);
    assert(duBa(sid) && em(sid).soBatBuoc === 3, `ba cái mới còn chờ: ${em(sid).soBatBuoc}`);
    const t = emVp(1), lan = khongNang(t.sid, t.ids); conn.prepare("UPDATE discipline_measures SET status = 'thu_hoi' WHERE id = ?").run(lan.id); baoXong(t.sid);
    ghiVp(t.sid, 'Vi phạm thứ hai'); ghiVp(t.sid, 'Vi phạm thứ ba'); assert(duBa(t.sid), 'thu hồi lần không nâng: vi phạm cũ đếm lại');
  }));
  check('Đ55c-11b · lần "không nâng" còn chờ TVV: vi phạm ghi thêm tự vào lần đó như lần thường, kể cả cái thứ ba (N526)', thu(() => {
    const { sid, ids } = emVp(1), m = khongNang(sid, ids);
    const trongLan = () => all('SELECT violation_id v FROM measure_violations WHERE measure_id = ?', m.id).length;
    ghiVp(sid, 'Vi phạm thứ hai'); assert(trongLan() === 2, `thứ hai vào lần: ${trongLan()}`);
    ghiVp(sid, 'Vi phạm thứ ba');
    assert(trongLan() === 3 && em(sid).soMoi === 0 && !duBa(sid), `thứ ba vào lần: ${trongLan()} · ${em(sid).soMoi}`);
    const n = emVp(1), k = xu.xacNhanXuLy(gvcn, n.sid, { violationIds: n.ids, performedOn: TODAY, note: '' }); xoaNho();
    ghiVp(n.sid, 'Vi phạm thứ hai'); ghiVp(n.sid, 'Vi phạm thứ ba'); assert(all('SELECT 1 FROM measure_violations WHERE measure_id = ?', k.id).length === 3, 'lần nâng bậc: tự vào như cũ');
  }));
  check('Đ55c-11c · không nâng bậc thì không sinh meeting, kể cả HV đang RP 2.1 (Head duyệt, Head áp thẳng); nâng lên RP 2.1 vẫn meeting; câu, thẻ duyệt, Tuyến không nhắc meeting', thu(() => {
    const hop = (id: number) => all('SELECT id FROM meeting_phan WHERE xu_ly_id = ?', id).length;
    assert(hop(lanHop().mid) === 2, 'nâng lên RP 2.1: hai phần meeting');
    for (const thang of [false, true]) {
      const a = emVp(1, 4), p = thang ? P.mbManager : gvcn, m = xu.deXuat(p, a.sid, { kind: 'report_4_meeting', violationIds: a.ids, note: 'HV đã hứa sửa, xin giữ bậc' }); xoaNho();
      xu.guiDeXuat(p, m.id); xoaNho();
      if (!thang) {
        const y = the(a.sid)[0], t0 = doc(() => tuyen.dungTuyen(gvcn, { loai: 'vi_pham', khoa: String(m.id) }));
        assert(!t0.buoc.some((b: any) => b.khoa.startsWith('meeting:')), `Tuyến chờ Head: ${t0.buoc.map((b: any) => b.ten)}`);
        const neu = doc(() => duyet.theCuaDoiTuong('discipline_measure', [m.id]))[0].neuDuyet as string; assert(neu === 'Xử lý xong ngay · TVV nhận việc báo PH.', `thẻ: ${neu}`);
        doc(() => duyet.duyetYeuCau(P.mbManager, y.id, {}));
      }
      assert(one('SELECT status s FROM discipline_measures WHERE id = ?', m.id).s === 'done' && hop(m.id) === 0, `${thang ? 'áp thẳng' : 'Head duyệt'}: ${hop(m.id)} phần meeting`);
      const k = khoi(pTvv(), 'bao_ph', viecTvv(a.sid)[0].id);
      assert(k.moTaTuDong === 'TVV báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.**' && !/CVXL|CX/.test(d.moTaViPham([{ ngay: TODAY }], 'RP 2.1 + M', null, 'report_4_meeting', 1)), k.moTaTuDong);
      const cx = all("SELECT user_id u FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND nguon = 'cx'", viecTvv(a.sid)[0].id); assert(!cx.length, 'không meeting thì CX không theo dõi');
    }
  }));
  check('Đ55c-11d · nhãn ở dòng Bậc đọc quyết định đã ghi: khai lại bậc sau đó không làm lần đã nâng thành "Không nâng bậc VP"; đổi bậc xuống không là "Chỉ nhắc nhở"', thu(() => {
    const { sid, ids } = emVp(1), m = xu.xacNhanXuLy(gvcn, sid, { violationIds: ids, performedOn: TODAY, note: '' }); xoaNho();
    const r = () => one('SELECT * FROM discipline_measures WHERE id = ?', m.id);
    assert(doc(() => tt.quyetBac(r())) === 'Nâng bậc', 'lúc lưu');
    conn.prepare("INSERT INTO y_thuc_khai_bac (student_id, chuoi_cycle_id, bac, ghi_chu, khai_boi, khai_luc) SELECT student_id, cycle_id, 3, 'hồ sơ cũ', ?, '2020-01-01T00:00:00Z' FROM discipline_measures WHERE id = ?").run(gvcn.userId, m.id);
    assert(doc(() => tt.quyetBac(r())) === 'Nâng bậc', `khai lại: ${doc(() => tt.quyetBac(r()))}`);
    const b = emVp(1, 2), k = xu.deXuat(P.mbManager, b.sid, { kind: 'report_2', violationIds: b.ids, note: 'Giữ bậc, đã trao đổi' }); xoaNho(); xu.guiDeXuat(P.mbManager, k.id); xoaNho();
    assert(doc(() => tt.quyetBac(one('SELECT * FROM discipline_measures WHERE id = ?', k.id))) === 'Không nâng bậc VP', 'Head áp không nâng');
    const c = emVp(1, 1), l = xu.xacNhanXuLy(gvcn, c.sid, { violationIds: c.ids, performedOn: TODAY, note: 'Đã nhắc HV sau giờ học' }); xoaNho();
    assert(l.kind === 'report_2', l.kind);
    doc(() => xu.suaLanXuLy(gvcn, l.id, { violationIds: c.ids, capNhatLuc: l.capNhatLuc, kind: 'report_5' }));
    const y = the(c.sid)[0]; doc(() => duyet.duyetYeuCau(P.mbManager, y.id, {}));
    const v = viecTvv(c.sid)[0]; assert(/xử lý lần này: RP 2\.2\.$/.test(khoi(pTvv(), 'bao_ph', v.id).moTaTuDong), khoi(pTvv(), 'bao_ph', v.id).moTaTuDong);
  }));
}
