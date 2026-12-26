/**
 * PR-E (N298 ⑤, N300, N303): thêm / bớt vi phạm, nhắc nhở vào lần chưa hoàn tất (`them` / `bo`) + Hoàn tác · lần chờ Head, lần đề xuất đổi bậc · cờ Khôi phục
 * ở dòng Lịch sử · kết quả họp · việc Xếp lịch họp không mang tên bậc. Kế hoạch `docs/superpowers/specs/2026-12-19-tuyen-vi-pham/ke-hoach-pr-e.md`.
 * Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { existsSync, readFileSync } from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrETests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const board: any = await import('../yThuc/board.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const tt: any = await import('../yThuc/trangThai.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { createApp } = await import('../app.ts') as any;
  const { xoaNho, chayTrongRequest, soCauSql } = await import('../platform/nguCanhRequest.ts') as any;
  console.log('\nPR-E · một panel lần xử lý');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const doc = <T,>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const loi = (fn: () => unknown): string => { try { xoaNho(); fn(); return '200'; } catch (e: any) { if (e?.status) return `${e.status} ${e.message}`; throw e; } finally { xoaNho(); } };
  const gvcn = P.coreTeacher, gvbm = P.subjectTeacher, lop = classId('MB FT 101');
  let seq = 0;
  const em = (): number => {
    const ten = `PRE HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `pre-${seq}` } as any);
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    const tvv = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).id as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid);
    xoaNho();
    return sid;
  };
  const ghi = (sid: number, o: { chiNhac?: boolean; lui?: number } = {}): number => doc(() => viol.recordViolation(gvbm, { studentId: sid, category: 'homework',
    ten: `PRE ${o.chiNhac ? 'nhắc' : 'lỗi'} ${++seq}`, occurredOn: addDays(TODAY, -(o.lui ?? 1)), chiNhac: o.chiNhac }).violation.id as number);
  const xuLy = (sid: number, ids: number[]): number => doc(() => xu.xacNhanXuLy(gvcn, sid, { violationIds: ids, note: 'HV đã cam kết làm bài đủ' }).id as number);
  const sua = (mid: number, v: object, p = gvcn) => doc(() => xu.suaViPhamXuLy(p, mid, v));
  const vp = (mid: number) => all('SELECT violation_id v FROM measure_violations WHERE measure_id = ? ORDER BY 1', mid).map((r) => r.v as number).join();
  const bo = (...a: number[]) => [...a].sort((x, y) => x - y).join();
  const tinh = (sid: number, v: number) => doc(() => JSON.stringify(tt.trangThaiYThuc([sid], TODAY).get(sid).viPham.get(v) ?? null));
  const dong = (p: any, sid: number) => doc(() => xu.yThucHocVien(p, sid, { phamVi: 'tat-ca' }).dongThoiGian as any[]);
  const lan = (p: any, sid: number, mid: number) => dong(p, sid).find((r) => r.loai === 'xu-ly' && r.id === mid);
  const lichSu = (v: number) => one("SELECT COUNT(*) n FROM violation_history WHERE violation_id = ? AND field = 'measure'", v).n as number;
  const baoPh = (sid: number, viecId: number) => doc(() => bp.ghiKetQuaBaoPh(loadPrincipal(one('SELECT consultant_user_id u FROM students WHERE id = ?', sid).u), { viecIds: [viecId], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã báo mẹ HV về lần xử lý.' }));
  const bac3 = (sid: number) => doc(() => xu.khaiBac(gvcn, sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' }));

  check('PRE-1 · `them` / `bo` tính trên danh sách đang có: hai người cùng thêm không mất mục của nhau; bỏ hết vi phạm thật → chặn; mục đã có / không có → bỏ qua', thu(() => {
    const sid = em(), a = ghi(sid);
    const b = ghi(sid), c = ghi(sid), n = ghi(sid, { chiNhac: true }), m = xuLy(sid, [a]);   // N384: ghi trước lần xử lý — ghi sau thì tự vào lần
    sua(m, { them: [b] }); sua(m, { them: [c, n] }, P.mbManager);
    assert(vp(m) === bo(a, b, c, n), `đủ bốn mục: ${vp(m)}`);
    const truoc = lichSu(b); sua(m, { them: [b], bo: [999999] });
    assert(vp(m) === bo(a, b, c, n) && lichSu(b) === truoc, 'thêm mục đã có, bỏ mục không có: không đổi gì');
    sua(m, { bo: [b, c] });
    assert(/còn ít nhất 1 vi phạm/.test(loi(() => sua(m, { bo: [a] }))) && vp(m) === bo(a, n), 'chỉ còn nhắc nhở → chặn');
    sua(m, { violationIds: [a] }); assert(vp(m) === bo(a), 'cách gửi cả danh sách vẫn chạy');
    assert(loi(() => sua(m, { them: [b] }, P.cpManager)).startsWith('403'), 'Head chi nhánh khác: chặn');
  }));

  check('PRE-2 · danh sách thêm (`chuaXuLy`): có vi phạm + nhắc nhở (nhắc nhở cũ không có việc: không ở "đang chờ", N479), không có nhắc nhở đã rút, mục đã vào lần khác; gửi nhắc nhở đã rút → 400', thu(() => {
    const sid = em(), a = ghi(sid), khac = em(), k = ghi(khac);
    const b = ghi(sid), n = ghi(sid, { chiNhac: true }), r = ghi(sid, { chiNhac: true }), cu = ghi(sid), m = xuLy(sid, [a]);   // N384: ghi trước lần xử lý
    conn.prepare('UPDATE violations SET cycle_id = (SELECT id FROM learning_cycles WHERE student_id = ?) WHERE id = ?').run(khac, cu);
    conn.prepare('UPDATE violations SET rut_luc = ? WHERE id = ?').run(new Date().toISOString(), r);
    const ds = () => doc(() => xu.xemXuLy(gvcn, m).chuaXuLy as any[]);
    assert(bo(...ds().map((x) => x.id)) === bo(b, n) && ds().every((x) => !!x.dangCho === (x.id === b)), JSON.stringify(ds().map((x) => [x.id, x.dangCho])));
    assert(/đã rút/.test(loi(() => sua(m, { them: [r] }))), 'nhắc nhở đã rút');
    assert(/không thuộc học viên này/.test(loi(() => sua(m, { them: [k] }))), 'vi phạm của HV khác');
    assert(/lộ trình đã kết thúc/.test(loi(() => sua(m, { them: [cu] }))), 'vi phạm của lộ trình khác');
    sua(m, { them: [n] });
    assert(bo(...ds().map((x) => x.id)) === bo(b), 'đã thêm thì rời danh sách');
    assert(!dong(gvcn, sid).find((x) => x.loai === 'vi-pham' && x.id === n).dangCho, 'nhắc nhở rời "Vi phạm đang chờ"');
  }));

  check('PRE-3 · Hoàn tác "thêm vào lần": mục về đúng trạng thái trước (mới · chỉ ghi nhận · nhắc nhở); bỏ ra thường vẫn về cụm chờ', thu(() => {
    const sid = em(), a = ghi(sid);
    const moi = ghi(sid), gn = ghi(sid), n = ghi(sid, { chiNhac: true }), m = xuLy(sid, [a]);   // N384: ghi trước lần xử lý
    conn.prepare('UPDATE violations SET ghi_nhan_luc = ?, phan_hoi_ngay = ? WHERE id = ?').run(new Date(Date.now() - 1000).toISOString(), TODAY, gn);
    const cot = () => JSON.stringify(all('SELECT id, khoi_phuc_luc, phan_hoi_ngay, ghi_nhan_luc, rut_luc FROM violations WHERE id IN (?,?,?) ORDER BY id', moi, gn, n));
    const tr = [moi, gn].map((v) => tinh(sid, v)).join('|'), c0 = cot();
    sua(m, { them: [moi, gn, n] });
    sua(m, { bo: [moi, gn, n], hoanTac: true });
    assert(vp(m) === bo(a) && cot() === c0, `cột về như trước:\n${c0}\n${cot()}`);
    assert([moi, gn].map((v) => tinh(sid, v)).join('|') === tr, `trạng thái: ${tr} → ${[moi, gn].map((v) => tinh(sid, v)).join('|')}`);
    sua(m, { them: [moi] }); sua(m, { bo: [moi] });
    assert(!!one('SELECT khoi_phuc_luc k FROM violations WHERE id = ?', moi).k, 'bỏ ra thường: về cụm chờ (N158)');
    /* người khác gửi cờ Hoàn tác cho mục không phải mình vừa thêm → như bỏ ra thường */
    sua(m, { them: [n] }); sua(m, { bo: [n], hoanTac: true }, P.mbManager);
    assert(!!one('SELECT khoi_phuc_luc k FROM violations WHERE id = ?', n).k, 'cờ Hoàn tác của người khác không tính');
  }));

  check('PRE-4 · TVV đã báo PH (còn họp): thêm → một việc báo PH bổ sung; Hoàn tác → việc bổ sung đóng, không còn việc rỗng; thêm lại rồi bỏ bớt một → việc còn đúng mục còn lại', thu(() => {
    const sid = em(); bac3(sid);
    const a = ghi(sid), b = ghi(sid), n = ghi(sid, { chiNhac: true }), m = xuLy(sid, [a]);   // N384: ghi trước lần xử lý
    baoPh(sid, one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m).id);
    const l = lan(gvcn, sid, m);
    assert(l.baoPh?.trangThai === 'xong' && l.hopMo && l.dangCho, 'đã báo PH, chưa họp = chưa hoàn tất');
    const mo = () => all("SELECT id, vi_pham_them v FROM viec_bao_ph WHERE bao_lai_cua = ? AND trang_thai = 'mo'", m);
    sua(m, { them: [b, n] });
    assert(mo().length === 1 && bo(...JSON.parse(mo()[0].v)) === bo(b, n), JSON.stringify(mo()));
    sua(m, { bo: [b, n], hoanTac: true });
    assert(mo().length === 0 && vp(m) === bo(a), `việc bổ sung mất: ${JSON.stringify(mo())}`);
    sua(m, { them: [b, n] }); sua(m, { bo: [n] });
    assert(mo().length === 1 && mo()[0].v === JSON.stringify([b]), JSON.stringify(mo()));
  }));

  check('PRE-5 · lần chờ Head: thêm vi phạm + nhắc nhở được, Head duyệt thì theo lần; lần ĐỀ XUẤT đổi bậc đang chờ cũng thêm được, lần cũ vẫn khoá', thu(() => {
    const sid = em(), a = ghi(sid), m = xuLy(sid, [a]);
    doc(() => xu.suaLanXuLy(gvcn, m, { violationIds: [a], kind: 'report_2', note: 'Đổi sang RP 1.2 vì HV tái phạm', capNhatLuc: one('SELECT COALESCE(updated_at, created_at) u FROM discipline_measures WHERE id = ?', m).u }));
    const dx = one('SELECT id FROM discipline_measures WHERE thay_cho = ?', m)?.id as number;
    assert(dx && one('SELECT status s FROM discipline_measures WHERE id = ?', dx).s === 'cho_duyet', 'có đề xuất đổi bậc đang chờ');
    const b = ghi(sid), n = ghi(sid, { chiNhac: true });
    const v = doc(() => xu.xemXuLy(gvcn, dx));
    assert(v.coTheSua && bo(...v.chuaXuLy.map((x: any) => x.id)) === bo(b, n), `mở lần đề xuất: ${v.coTheSua} ${v.chuaXuLy.map((x: any) => x.id)}`);
    assert(loi(() => sua(m, { them: [b] })).startsWith('400'), 'lần cũ: vẫn khoá khi đề xuất đang chờ');
    assert(doc(() => xu.xemXuLy(gvcn, m)).thayThe?.id === dx, 'lần cũ: có `thayThe` → web ẩn khối thêm');
    sua(dx, { them: [b, n] });
    assert(vp(dx) === bo(a, b, n), vp(dx));
    const h0 = lichSu(b);
    doc(() => yc.duyetYeuCau(P.mbManager, one("SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? ORDER BY id DESC", dx).id));
    assert(one('SELECT status s FROM discipline_measures WHERE id = ?', dx).s === 'done' && vp(dx) === bo(a, b, n), 'Head duyệt: giữ đủ mục');
    assert(h0 === 1 && lichSu(b) === 1, `lịch sử vi phạm không ghi hai lần: ${h0} → ${lichSu(b)}`);
  }));

  check('PRE-6 · N300 `coTheKhoiPhuc` ở dòng Lịch sử: chỉ lần đã thu hồi; GVCN, Head, QT có; GV bộ môn, TVV không; khớp quyền Khôi phục của máy chủ', thu(() => {
    const sid = em(), a = ghi(sid), m = xuLy(sid, [a]);
    const tvv = loadPrincipal(one('SELECT consultant_user_id u FROM students WHERE id = ?', sid).u);
    assert(!lan(gvcn, sid, m).coTheKhoiPhuc, 'lần đang xong: không có');
    doc(() => xu.thuHoiXuLy(gvcn, m, { lyDo: 'Ghi nhầm học viên' }));
    for (const [ten, p, dung] of [['GVCN', gvcn, true], ['Head', P.mbManager, true], ['QT', P.admin, true], ['GVBM', gvbm, false], ['TVV', tvv, false]] as const) {
      assert(!!lan(p, sid, m)?.coTheKhoiPhuc === dung, `${ten}: ${lan(p, sid, m)?.coTheKhoiPhuc}`);
      if (!dung) assert(loi(() => xu.khoiPhucThuHoi(p, m)).startsWith('403'), `${ten}: máy chủ cũng chặn`);
    }
    const oLop = doc(() => board.bangYThucLop(gvcn, lop).dongThoiGian ?? board.bangYThucLop(gvcn, lop).dong) as any[];
    assert(oLop.find((r: any) => r.loai === 'xu-ly' && r.id === m)?.coTheKhoiPhuc, 'hồ sơ lớp cũng có');
    doc(() => xu.khoiPhucThuHoi(gvcn, m));
    assert(!lan(gvcn, sid, m).coTheKhoiPhuc, 'khôi phục rồi: hết');
  }));

  check('PRE-7 · N298 ⑤ kết quả họp ở dòng của lần (ngày · nội dung · người ghi); chưa họp → không có; BPXL không đọc được · việc Xếp lịch họp không tên bậc, việc ghi kết quả có', thu(() => {
    const sid = em(); bac3(sid);
    const a = ghi(sid), m = xuLy(sid, [a]);
    const [xep, kq] = all('SELECT * FROM meeting_phan WHERE xu_ly_id = ? ORDER BY phan DESC', m);
    assert(!('ketQuaHop' in lan(gvcn, sid, m)), 'chưa họp');
    /* Dòng Công việc: quét mọi trường chữ của việc Xếp lịch họp. */
    const viec = (id: string) => { const g = id.startsWith('meeting_xep') ? xep : kq;
      const u = gv.nguoiMeeting(g.phan, g.branch_id, g.nguoi_luat, one('SELECT consultant_user_id u FROM students WHERE id = ?', sid).u, g.xu_ly_id != null).u as number;
      return doc(() => mw.myWork(loadPrincipal(u)).groups.flatMap((q: any) => q.items)).find((q: any) => q.key === id); };
    const x = viec(`meeting_xep_lich:${xep.id}`);
    assert(x && !/report|meeting \+|RP ?\d|WL|warning|thôi học/i.test(JSON.stringify({ ...x, key: '', group: '' }).replace(/Meeting CX\/GĐCN/g, '')), `xếp lịch lộ bậc: ${JSON.stringify(x)}`);
    doc(() => gv.xongPhanMeeting(P.admin, xep.id, { ngayGio: `${TODAY} 09:00`, ketQua: 'Hẹn PH sáng nay' }));
    const k = viec(`meeting_ket_qua:${kq.id}`);
    assert(k?.bac && /^RP 2\.1 \+ M/.test(k.bac), `ghi kết quả có bậc: ${JSON.stringify(k)}`);
    doc(() => gv.xongPhanMeeting(P.admin, kq.id, { ketQua: 'PH đồng ý kèm HV làm bài mỗi tối' }));
    const r = lan(gvcn, sid, m).ketQuaHop;
    assert(r?.noiDung === 'PH đồng ý kèm HV làm bài mỗi tối' && r.nguoi && String(r.ngay).startsWith(TODAY), JSON.stringify(r));
    const bpxl = all("SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.status = 'active' AND r.key = 'scheduler'").map((y) => loadPrincipal(y.u)).find((p: any) => p.roleKeys.every((q: string) => q === 'scheduler'));
    assert(bpxl, 'có tài khoản chỉ BPXL');
    let chu = ''; try { chu = JSON.stringify(dong(bpxl, sid)); } catch (e: any) { assert(e.status === 403, String(e)); }
    assert(!chu.includes('kèm HV làm bài mỗi tối'), 'BPXL không đọc được nội dung họp');
  }));

  check('PRE-10 · Nhật ký của lần giữ đủ Đã thu hồi · Đã khôi phục (ai · lúc · lý do), kể cả thu hồi lại; Hoàn tác ngay sau khi bấm không để dòng; Head huỷ quyết định cũng có dòng', thu(() => {
    const sid = em(), a = ghi(sid), m = xuLy(sid, [a]);
    const nk = (p = gvcn) => doc(() => xu.xemXuLy(p, m).nhatKyThuHoi as any[]);
    const viec = () => nk().map((x) => x.viec).join();
    const thuHoi = (lyDo: string) => doc(() => xu.thuHoiXuLy(gvcn, m, { lyDo }));
    const the = () => one("SELECT id FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_id = ? ORDER BY id DESC", m).id;
    assert(viec() === '', `chưa thu hồi: ${viec()}`);
    thuHoi('Ghi nhầm học viên'); doc(() => xu.hoanTacThuHoi(gvcn, m));
    assert(viec() === '', `Hoàn tác thu hồi không để dòng: ${viec()}`);
    thuHoi('Ghi nhầm lần thứ nhất');
    doc(() => xu.khoiPhucThuHoi(P.mbManager, m)); doc(() => xu.hoanTacKhoiPhucThuHoi(P.mbManager, m));
    assert(viec() === 'thu_hoi', `Hoàn tác khôi phục không để dòng: ${viec()}`);
    doc(() => xu.khoiPhucThuHoi(P.mbManager, m));
    const [x, y] = nk(gvbm);
    assert(x.viec === 'thu_hoi' && x.nguoi === gvcn.fullName && x.lyDo === 'Ghi nhầm lần thứ nhất' && x.luc, JSON.stringify(x));
    assert(y.viec === 'khoi_phuc' && y.nguoi === P.mbManager.fullName && y.lyDo === null && y.luc >= x.luc, JSON.stringify(y));
    thuHoi('Ghi nhầm lần thứ hai');
    doc(() => yc.huyQuyetDinh(P.mbManager, the()));
    assert(viec() === 'thu_hoi,khoi_phuc,thu_hoi,khoi_phuc' && nk()[3].nguoi === P.mbManager.fullName, `Head huỷ quyết định: ${viec()}`);
    doc(() => yc.boHuyQuyetDinh(P.mbManager, the()));
    assert(viec() === 'thu_hoi,khoi_phuc,thu_hoi', `Hoàn tác huỷ quyết định: ${viec()}`);
    doc(() => xu.khoiPhucThuHoi(gvcn, m));
    assert(viec() === 'thu_hoi,khoi_phuc,thu_hoi,khoi_phuc' && nk()[3].nguoi === gvcn.fullName, `khôi phục lại sau đó, không lặp dòng: ${viec()}`);
  }));

  check('PRE-11 · hồ sơ lớp: số câu SQL không tăng theo số lần đã thu hồi (GVCN, GV bộ môn, TVV, Head, QT)', thu(() => {
    const lanXl = [1, 2, 3, 4].map(() => { const sid = em(); return xuLy(sid, [ghi(sid)]); });
    const tvv = loadPrincipal(one('SELECT s.consultant_user_id u FROM students s JOIN discipline_measures m ON m.student_id = s.id WHERE m.id = ?', lanXl[0]).u);
    const ai = { GVCN: gvcn, GVBM: gvbm, TVV: tvv, Head: P.mbManager, QT: P.admin } as Record<string, any>;
    const dem = () => Object.fromEntries(Object.entries(ai).map(([k, p]) => { const t0 = soCauSql(); xoaNho(); chayTrongRequest('GET', () => board.bangYThucLop(p, lop)); return [k, soCauSql() - t0]; }));
    doc(() => xu.thuHoiXuLy(gvcn, lanXl[0], { lyDo: 'Ghi nhầm học viên' }));
    const mot = dem();
    for (const m of lanXl.slice(1)) doc(() => xu.thuHoiXuLy(gvcn, m, { lyDo: 'Ghi nhầm học viên' }));
    const bon = dem();
    for (const k of Object.keys(ai)) assert(bon[k] <= mot[k], `${k}: 1 lần ${mot[k]} câu · 4 lần ${bon[k]} câu`);
  }));

  await checkAsync('PRE-8 · HTTP: PATCH …/vi-pham nhận `them` / `bo` / `hoanTac`', async () => {
    const r = one(`SELECT m.id, m.student_id sid, (SELECT COUNT(*) FROM measure_violations v WHERE v.measure_id = m.id) n FROM discipline_measures m WHERE m.status = 'done' ORDER BY m.id LIMIT 1`);
    assert(r, 'có lần xử lý trong dữ liệu thử');
    const may = createApp().listen(0);
    try {
      const goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
      const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: P.admin.userId }) });
      const h = { 'content-type': 'application/json', cookie: (s.headers.get('set-cookie') ?? '').split(';')[0] };
      const goi = async (b: object) => { const x = await fetch(`${goc}/discipline-measures/${r.id}/vi-pham`, { method: 'PATCH', headers: h, body: JSON.stringify(b) }); return { s: x.status, j: await x.json() as any }; };
      const k = await goi({ bo: [999999], hoanTac: true });
      assert(k.s === 200 && k.j.viPham?.length === r.n, `không đổi gì: ${k.s} ${JSON.stringify(k.j).slice(0, 200)}`);
      const q = await goi({ them: [999999] });
      assert(q.s === 400 && /không thuộc học viên này/.test(JSON.stringify(q.j)), `${q.s} ${JSON.stringify(q.j).slice(0, 200)}`);
    } finally { may.close(); }
  });

  check('PRE-9 · web: một panel cho một lần xử lý (không còn XemXuLyPanel), khối thêm ẩn khi khoá đổi bậc, Khôi phục ở dòng Lịch sử một đường, "Dự kiến" thay "chờ Head", form xử lý không "Thôi"', () => {
    const doc = (f: string) => readFileSync(`web/src/modules/${f}`, 'utf8').replace(/\r\n/g, '\n');
    assert(!existsSync('web/src/modules/yThuc/XemXuLyPanel.tsx'), 'XemXuLyPanel đã xoá');
    for (const f of ['yThuc/panelYThuc.tsx', 'yThuc/XacNhanXuLyPanel.tsx', 'congViec/PanelViec.tsx']) assert(doc(f).includes('<XuLyDaXong '), `${f} mở cùng một panel`);
    const p = doc('yThuc/XuLyDaXong.tsx');
    assert(p.includes('const suaVp = !!m?.coTheSua && !m.thayThe;') && p.includes('{m && suaVp && <GopViPham'), 'khoá đổi bậc thì ẩn khối thêm');
    assert(p.includes("rutDuoc && <button") && p.includes('m?.coTheThuHoi && <button') && p.includes('m?.coTheKhoiPhuc && <button'), 'đủ Rút đề xuất · Thu hồi · Khôi phục');
    /* Đợt 40b: dòng Lịch sử và Đang chờ của hai hồ sơ ở `TangViPham.tsx`. */
    const tang = doc('yThuc/TangViPham.tsx');
    assert(tang.includes('x.coTheKhoiPhuc && <NutKhoiPhucLan') && tang.includes('<KetQuaHopDong') && tang.includes('<BadgeDuKien nhan={x.nhan} />'), 'Khôi phục + kết quả họp + badge Dự kiến ở dòng');
    for (const f of ['yThuc/StudentYThucSection.tsx', 'yThuc/ClassYThucCard.tsx']) assert(doc(f).includes('useKhoiPhucLan(') && doc(f).includes('<NutDongLs '), `${f}: Khôi phục một đường`);
    assert(!doc('yThuc/XacNhanXuLyPanel.tsx').includes("t('Thôi')"), 'form xử lý chỉ còn Đóng');
  });
}
