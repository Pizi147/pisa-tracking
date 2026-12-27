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

  for (const n of [1, 2]) check(`Đ55c-9a · ${n} vi phạm: báo PH không nâng bậc → không thẻ duyệt, một việc TVV, bậc giữ nguyên, lý do để trống được; chưa có bậc cũng dùng được; không họp, không đòi thư WL`, thu(() => {
    for (const bac of [0, 2, 3, 4]) {   // 3 = WL1, 4 = RP 2.1 + M
      const { sid, ids } = emVp(n, bac), m = khongNang(sid, ids);
      assert(!the(sid).length, `bậc ${bac}: có thẻ duyệt`);
      const v = viecTvv(sid);
      assert(v.length === 1 && v[0].measure_id === m.id && v[0].nhan === 'Không nâng bậc VP', `bậc ${bac}: ${JSON.stringify(v)}`);
      const e = em(sid);
      assert(e.bac === bac && !e.soMoi && !e.soBatBuoc && m.status === 'done', `bậc ${bac} → ${e.bac}, ${m.status}`);
      assert(!all('SELECT 1 FROM meeting_phan WHERE xu_ly_id = ?', m.id).length, `bậc ${bac}: sinh họp`);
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
}
