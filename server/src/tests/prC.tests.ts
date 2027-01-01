/**
 * PR-C (N293, N294, N295, N280): một khuôn panel cho mọi loại việc — phần máy chủ: Mô tả việc chính (quyền, đúng lần xử lý), BPXL không nhận nội dung vi phạm,
 * một dòng Mô tả mặc định, lịch họp không mất khi Hoàn thành lại, Đã rút, ngày báo PH, mở lại rồi Hoàn tác. Khuôn phía web: `scripts/kiem-khuon-panel.mjs`.
 * Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { hopDaHuy } from './hopDaHuy.ts';
import fs from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrCTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const ht: any = await import('../worklist/hoanThanh.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const th: any = await import('../yThuc/tinhHinh.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const vx: any = await import('../phanTich/viecDaXong.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const sc: any = await import('../yThuc/sosCha.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const attachments: any = await import('../platform/attachments.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { LUOT_SAU_THI_SQL } = await import('../students/tamDung.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  console.log('\nPR-C · N293: một khuôn panel — Mô tả việc chính, BPXL, Đã rút, lịch meeting');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const doc = <T = any>(fn: () => T): T => { xoaNho(); const x = fn(); xoaNho(); return x; };
  const gvcn = P.coreTeacher;
  const TVV = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).id as number;
  let seq = 0;
  const nguoi = (role: string) => {
    seq += 1;
    const id = accounts.createAccount(P.admin, { email: `prc.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-prc', fullName: `Thu PRC ${seq}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
    xoaNho();
    return loadPrincipal(id);
  };
  const ghiVp = (sid: number, ten = 'Không làm bài PRC') => { const id = viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten, occurredOn: addDays(TODAY, -1) }).violation.id as number; xoaNho(); return id; };
  const emMoi = () => {
    seq += 1;
    const ten = `PRC ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `prc-${ten}` } as any);
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(TVV, sid);
    xoaNho();
    return sid;
  };
  const xuLy = (sid: number, ids: number[], note: string) => { const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: ids, performedOn: TODAY, performerName: null, note }); xoaNho(); return { mid: m.id as number, bp: one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m.id).id as number }; };
  const CHU = 'Nhắc nhở HV sau giờ học, HV hứa sửa';
  /** N384: mục ghi lúc lần `mid` còn việc mở thì tự vào lần đó — GVCN bỏ ra để mục về hàng chờ. */
  const ghiCho = (sid: number, mid: number, ten: string) => {
    const cu = all('SELECT violation_id v FROM measure_violations WHERE measure_id = ?', mid).map((r) => r.v), id = ghiVp(sid, ten);
    doc(() => xu.suaViPhamXuLy(gvcn, mid, { violationIds: cu }));
    return id;
  };
  const lan1 = (note = CHU) => { const sid = emMoi(); return { sid, ...xuLy(sid, [ghiVp(sid)], note) }; };
  /** Report 4 + Meeting: hai phần Meeting vi phạm. */
  const lanHop = () => { const sid = emMoi(); const vp = ghiVp(sid); xu.khaiBac(gvcn, sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' }); xoaNho(); const x = { sid, ...xuLy(sid, [vp], CHU) };
    const [xep, kq] = all('SELECT * FROM meeting_phan WHERE xu_ly_id = ? ORDER BY phan DESC', x.mid); return { ...x, xep, kq }; };
  const khoi = (p: any, loai: string, id: number) => doc(() => gv.xemGiaoViec(p, loai, id));
  const chinh = (p: any, x: { bp: number }) => khoi(p, 'bao_ph', x.bp).viecChinh;
  const sua = (p: any, x: { bp: number }, moi: string, cu: string) => ht.suaKhoiChu(p, 'bao_ph', x.bp, { khoi: 'mo_ta_chinh', noiDung: moi, noiDungCu: cu });
  const note = (mid: number) => one('SELECT note FROM discipline_measures WHERE id = ?', mid).note as string | null;
  const tvv = loadPrincipal(TVV);

  // ------------------------------------------------------------------ Mô tả việc chính
  check('PRC-1 · Sửa Mô tả việc chính của vi phạm tại việc con: GVCN, Head, QT được; TVV, CX, BPXL, GV bộ môn 403; trùng → 409', thu(() => {
    const x = lan1();
    const bpxl = nguoi('scheduler'), cx = nguoi('cx');
    assert(chinh(tvv, x).moTa === CHU && chinh(tvv, x).coTheSua === false && chinh(gvcn, x).coTheSua === true, JSON.stringify(chinh(tvv, x)));
    for (const [ten, p] of [['TVV', tvv], ['CX', cx], ['BPXL', bpxl], ['GV bộ môn', P.subjectTeacher]] as const) assert(ma(() => sua(p, x, 'Chữ lạ', CHU)) === 403, `${ten} → 403, được ${ma(() => sua(p, x, 'Chữ lạ', CHU))}`);
    assert(ma(() => sua(gvcn, x, 'Chữ mới', 'chữ cũ sai')) === 409, 'trùng → 409');
    assert(note(x.mid) === CHU, 'chưa ai đè chữ');
    let cu = CHU;
    for (const [ten, p] of [['GVCN', gvcn], ['Head', P.mbManager], ['QT', P.admin]] as const) { const moi = `Chữ của ${ten} cho lần này`; const r = doc(() => sua(p, x, moi, cu)); assert(r.viecChinh.moTa === moi && note(x.mid) === moi, `${ten}: ${r.viecChinh.moTa} | ${note(x.mid)}`); cu = moi; }
    const doiVe = doc(() => sua(gvcn, x, '', cu));
    assert(doiVe.viecChinh.tuDong === true && !/undefined/.test(doiVe.viecChinh.moTa), `trống = về câu máy: ${doiVe.viecChinh.moTa}`);
  }));

  check('PRC-2 · Một chữ, ba nơi: hồ sơ (note), việc Xử lý đã xong, việc con — sửa ở đâu cũng ra cùng chữ; Hoàn tác về chữ cũ; lịch sử một dòng; không lẫn dòng Bậc', thu(() => {
    const x = lan1();
    const ba = () => [note(x.mid), khoi(gvcn, 'xu_ly', x.sid).moTa?.noiDung, chinh(tvv, x).moTa];
    const deu = (chu: string, khi: string) => assert(ba().every((c) => c === chu), `${khi}: ${JSON.stringify(ba())}`);
    deu(CHU, 'ban đầu');
    const dem = () => all("SELECT 1 FROM viec_giao_lan WHERE loai = 'xu_ly' AND ref_id = ? AND truong = 'mo_ta'", x.sid).length;
    const k = khoi(gvcn, 'xu_ly', x.sid);
    assert(k.lanMoTa === x.mid && k.coTheSuaMoTa === true, JSON.stringify({ l: k.lanMoTa, s: k.coTheSuaMoTa }));
    const n0 = dem();
    doc(() => ht.suaKhoiChu(gvcn, 'xu_ly', x.sid, { khoi: 'mo_ta', noiDung: 'Sửa tại việc đã xong', noiDungCu: CHU, lan: x.mid }));
    deu('Sửa tại việc đã xong', 'sửa ở việc chính');
    assert(dem() === n0 + 1 && !/Bậc/.test(note(x.mid)!), `lịch sử ${n0} → ${dem()}`);
    doc(() => ht.suaKhoiChu(gvcn, 'xu_ly', x.sid, { khoi: 'mo_ta', noiDung: CHU, noiDungCu: 'Sửa tại việc đã xong', lan: x.mid }));
    deu(CHU, 'Hoàn tác');
    doc(() => sua(gvcn, x, 'Sửa tại việc con', CHU));
    deu('Sửa tại việc con', 'sửa ở việc con');
    /* Chữ cũ che (`viec_mo_ta` của việc đã xong, trước PR-C): vẫn đọc ra ở ba nơi; sửa thì dọn chữ che. */
    conn.prepare("INSERT INTO viec_mo_ta (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('xu_ly', ?, 'Chữ che cũ', ?, ?)").run(x.sid, gvcn.userId, new Date().toISOString());
    assert(chinh(tvv, x).moTa === 'Chữ che cũ' && khoi(gvcn, 'xu_ly', x.sid).moTa.noiDung === 'Chữ che cũ', 'chữ che đọc ra như trước PR-C');
    doc(() => sua(gvcn, x, 'Chữ vừa lưu', 'Chữ che cũ'));
    deu('Chữ vừa lưu', 'chữ vừa lưu không bị chữ cũ che');
    assert(ma(() => ht.suaKhoiChu(gvcn, 'xu_ly', x.sid, { khoi: 'mo_ta', noiDung: 'A', noiDungCu: CHU, lan: x.mid })) === 409, 'người khác vừa sửa → 409');
    const y = lan1();
    assert(ma(() => ht.suaKhoiChu(gvcn, 'xu_ly', x.sid, { khoi: 'mo_ta', noiDung: 'A', noiDungCu: CHU, lan: y.mid })) === 400, 'lần của HV khác → từ chối');
  }));

  check('PRC-3 · Sửa lần CŨ: chữ lần mới còn nguyên; việc Xử lý đang mở (vi phạm mới) giữ Mô tả của nó', thu(() => {
    const x = lan1('Chữ của lần một đây');
    const y = { sid: x.sid, ...xuLy(x.sid, [ghiCho(x.sid, x.mid, 'Đi muộn PRC')], 'Chữ của lần hai đây') };
    doc(() => sua(gvcn, x, 'Lần một đã sửa', 'Chữ của lần một đây'));
    assert(note(x.mid) === 'Lần một đã sửa' && note(y.mid) === 'Chữ của lần hai đây' && chinh(tvv, y).moTa === 'Chữ của lần hai đây' && chinh(tvv, x).moTa === 'Lần một đã sửa', `${note(x.mid)} | ${note(y.mid)}`);
    assert(khoi(gvcn, 'xu_ly', x.sid).moTa.noiDung === 'Chữ của lần hai đây', 'việc đã xong đọc lần mới nhất');
    /* Vi phạm mới → việc Xử lý mở lại (chưa có dòng `viec_xu_ly` của đợt này). */
    ghiCho(x.sid, y.mid, 'Nói chuyện PRC');
    assert(khoi(gvcn, 'xu_ly', x.sid).mo === true && !khoi(gvcn, 'xu_ly', x.sid).lanMoTa, 'việc mở: Mô tả của việc, không phải của lần');
    doc(() => sua(gvcn, x, 'Lần một sửa khi việc đang mở', 'Lần một đã sửa'));
    assert(chinh(tvv, x).moTa === 'Lần một sửa khi việc đang mở', chinh(tvv, x).moTa);
    doc(() => gv.suaMoTa(gvcn, 'xu_ly', x.sid, { moTa: 'Mô tả đợt đang mở', moTaCu: '' }));
    assert(note(x.mid) === 'Lần một sửa khi việc đang mở' && note(y.mid) === 'Chữ của lần hai đây', 'việc mở lưu `viec_mo_ta`, note các lần nguyên');
    doc(() => sua(gvcn, y, 'Lần hai sửa khi việc đang mở', 'Chữ của lần hai đây'));
    assert(khoi(gvcn, 'xu_ly', x.sid).moTa.noiDung === 'Mô tả đợt đang mở' && chinh(tvv, y).moTa === 'Lần hai sửa khi việc đang mở', 'Mô tả đợt đang mở còn nguyên');
  }));

  check('PRC-4 · Đợt sau "Chỉ ghi nhận" có gõ chữ: việc TVV của lần trước không hiện chữ đợt sau, sửa lần trước không xoá chữ đợt sau; không gõ chữ thì lần trước vẫn chữ của mình', thu(() => {
    for (const coChu of [true, false]) {
      const x = lan1();
      ghiCho(x.sid, x.mid, 'Quên sách PRC');
      if (coChu) doc(() => gv.suaMoTa(gvcn, 'xu_ly', x.sid, { moTa: 'Chữ đợt ghi nhận', moTaCu: '' }));
      conn.prepare("UPDATE discipline_measures SET created_at = datetime(created_at, '-1 day') WHERE id = ?").run(x.mid);
      doc(() => xu.chiGhiNhan(gvcn, x.sid));
      assert(chinh(tvv, x).moTa === CHU, `${coChu}: ${chinh(tvv, x).moTa}`);
      doc(() => sua(gvcn, x, 'Lần một sửa sau', CHU));
      assert(chinh(tvv, x).moTa === 'Lần một sửa sau', chinh(tvv, x).moTa);
      if (coChu) assert(one("SELECT noi_dung n FROM viec_mo_ta WHERE loai = 'xu_ly' AND ref_id = ?", x.sid)?.n === 'Chữ đợt ghi nhận', 'chữ đợt ghi nhận còn nguyên');
    }
  }));

  check('PRC-5 · Ai sửa được việc Xử lý đã xong trước PR-C vẫn sửa được: người phụ trách được giao (CX), người đã giao, Head, QT; chờ đổi bậc thì khoá ở cả hai nơi; Head từ chối → sửa lại được, chữ còn nguyên', thu(() => {
    const cx = nguoi('cx');
    const sid = emMoi(); const vp = ghiVp(sid);
    doc(() => gv.doiPhuTrach(P.mbManager, 'xu_ly', sid, { userId: cx.userId, phuTrachCu: null }));
    const x = { sid, ...xuLy(sid, [vp], CHU) };
    let cu = CHU;
    for (const [ten, p] of [['CX được giao', cx], ['Head (người giao)', P.mbManager], ['QT', P.admin]] as const) {
      assert(khoi(p, 'xu_ly', sid).coTheSuaMoTa === true, `${ten}: cờ sửa`);
      doc(() => ht.suaKhoiChu(p, 'xu_ly', sid, { khoi: 'mo_ta', noiDung: `${ten} sửa chữ này`, noiDungCu: cu, lan: x.mid })); cu = `${ten} sửa chữ này`;
    }
    /* Đổi bậc chờ Head duyệt. */
    const luc = one('SELECT updated_at u FROM discipline_measures WHERE id = ?', x.mid).u;
    doc(() => xu.suaLanXuLy(gvcn, x.mid, { violationIds: [vp], capNhatLuc: luc, kind: 'report_2', note: 'Đổi sang RP 1.2 vì HV tái phạm nhiều lần' }));
    const yId = one(`SELECT y.id FROM yeu_cau_duyet y JOIN discipline_measures m ON m.id = y.doi_tuong_id WHERE y.loai = 'y_thuc' AND m.thay_cho = ? AND y.trang_thai = 'cho'`, x.mid).id;
    const vc = chinh(gvcn, x);
    assert(vc.coTheSua === false && /duyệt/.test(vc.khoa) && vc.moTa === cu, JSON.stringify(vc));
    assert(ma(() => sua(gvcn, x, 'Chen ngang', cu)) >= 400 && note(x.mid) === cu, 'máy chủ từ chối ở việc con');
    assert(ma(() => ht.suaKhoiChu(gvcn, 'xu_ly', sid, { khoi: 'mo_ta', noiDung: 'Chen ngang', noiDungCu: cu, lan: x.mid })) >= 400 && note(x.mid) === cu, 'máy chủ từ chối ở việc đã xong');
    doc(() => yc.tuChoiYeuCau(P.mbManager, yId, 'Giữ bậc cũ, chưa cần lên RP 1.2'));
    assert(chinh(gvcn, x).coTheSua === true && chinh(gvcn, x).moTa === cu && khoi(gvcn, 'xu_ly', sid).coTheSuaMoTa === true, JSON.stringify(chinh(gvcn, x)));
    doc(() => sua(gvcn, x, 'Sửa sau khi Head từ chối', cu));
    assert(note(x.mid) === 'Sửa sau khi Head từ chối', String(note(x.mid)));
  }));

  // ------------------------------------------------------------------ BPXL + họp
  check('PRC-6 · CVXL xếp lịch meeting vi phạm: khối việc, tuyến không có tên vi phạm, bậc; N606: chữ GVCN chỉ ở Mô tả việc chính, tuyến không có; Kết quả meeting (GĐCN / CX) có đủ', thu(() => {
    const x = lanHop();
    const bpxl = nguoi('scheduler');
    conn.prepare('UPDATE meeting_phan SET phu_trach_id = ? WHERE id = ?').run(bpxl.userId, x.xep.id);
    const k = khoi(bpxl, 'meeting', x.xep.id);
    const ty = doc(() => tuyen.dungTuyen(bpxl, { loai: 'vi_pham', khoa: String(x.mid) }));
    for (const [ten, o] of [['khối việc', { ...k, viecChinh: null }], ['tuyến', ty]] as const) {
      const chu = JSON.stringify(o);
      for (const cam of ['Không làm bài PRC', 'RP 2.1', 'RP 2.1', CHU]) assert(!chu.includes(cam), `${ten} lộ "${cam}"`);
    }
    assert(k.viecChinh?.moTa === CHU && !k.viecChinh.coTheSua && !k.viecChinh.bac && !k.viecChinh.tep.length && k.viPham === null && k.moTaTuDong === 'CVXL xếp lịch để CX/GĐCN meeting với PH về vi phạm.', JSON.stringify([k.viecChinh, k.viPham, k.moTaTuDong]));
    const q = khoi(P.admin, 'meeting', x.kq.id);
    assert(q.viecChinh?.loai === 'xu_ly' && q.viecChinh.moTa === CHU && q.viPham.length === 1 && q.viecChinh.bac && /^(CX|GĐCN|Head) meeting với PH về 1 vi phạm, xử lý RP 2\.1 \+ M, ghi kết quả meeting\.$/.test(q.moTaTuDong), JSON.stringify([q.viecChinh, q.moTaTuDong]));
  }));

  check('PRC-7 · N297: Hoàn thành không gửi giờ → giữ `ngay_gio` đã có; sửa Kết quả việc meeting ĐÃ XONG → mỗi người MỘT tin "Đổi kết quả" (TVV, GVCN, người giữ Kết quả meeting; không gửi người sửa); chưa xong → không tin', thu(() => {
    const x = lanHop();
    const tin = () => all("SELECT user_id u FROM notifications WHERE title LIKE 'Đổi kết quả%' OR title LIKE '%Lịch meeting%'");
    const n0 = tin().length;
    doc(() => ht.suaKhoiChu(P.admin, 'meeting', x.xep.id, { khoi: 'ket_qua', noiDung: 'Thứ 5 tuần sau, 9h, phòng 2', noiDungCu: '' }));
    assert(tin().length === n0, 'chưa xong: không tin');
    conn.prepare('UPDATE meeting_phan SET ngay_gio = ? WHERE id = ?').run(`${addDays(TODAY, 5)} 09:00`, x.xep.id);
    doc(() => ht.hoanThanhViec(P.admin, 'meeting', x.xep.id, { xong: true }));
    const gio = () => one('SELECT ngay_gio g FROM meeting_phan WHERE id = ?', x.xep.id).g;
    assert(gio() === `${addDays(TODAY, 5)} 09:00`, `Hoàn thành giữ giờ cũ: ${gio()}`);
    doc(() => ht.hoanThanhViec(P.admin, 'meeting', x.xep.id, { xong: false }));
    doc(() => ht.hoanThanhViec(P.admin, 'meeting', x.xep.id, { xong: true }));
    assert(gio() === `${addDays(TODAY, 5)} 09:00`, `Hoàn thành lại giữ giờ: ${gio()}`);
    const giuKq = khoi(P.admin, 'meeting', x.kq.id).phuTrach.map((n: any) => n.id);
    const id0 = one('SELECT MAX(id) m FROM notifications').m;
    doc(() => ht.suaKhoiChu(P.admin, 'meeting', x.xep.id, { khoi: 'ket_qua', noiDung: 'Dời sang thứ 6, 14h, phòng 3', noiDungCu: 'Thứ 5 tuần sau, 9h, phòng 2' }));
    const moi = (tu: number) => all('SELECT user_id u, title, body FROM notifications WHERE id > ?', tu);
    const ds = moi(id0);
    for (const u of [TVV, gvcn.userId, ...giuKq].filter((i) => i !== P.admin.userId)) assert(ds.filter((r) => r.u === u).length === 1, `người ${u} nhận đúng một tin: ${JSON.stringify(ds)}`);
    assert(ds.every((r) => r.title.startsWith('Đổi kết quả') && /thứ 6, 14h/.test(r.body) && r.u !== P.admin.userId), JSON.stringify(ds));
    /* Phần Kết quả họp đã xong: cùng một tin. */
    doc(() => ht.suaKhoiChu(P.admin, 'meeting', x.kq.id, { khoi: 'ket_qua', noiDung: 'PH đồng ý kèm thêm', noiDungCu: '' }));
    doc(() => ht.hoanThanhViec(P.admin, 'meeting', x.kq.id, { xong: true }));
    const id1 = one('SELECT MAX(id) m FROM notifications').m;
    doc(() => ht.suaKhoiChu(P.admin, 'meeting', x.kq.id, { khoi: 'ket_qua', noiDung: 'PH xin học bù', noiDungCu: 'PH đồng ý kèm thêm' }));
    for (const u of [TVV, gvcn.userId]) assert(moi(id1).filter((r) => r.u === u && r.title.startsWith('Đổi kết quả') && r.body.includes('PH xin học bù')).length === 1, `sửa kết quả meeting: ${JSON.stringify(moi(id1))}`);
  }));

  // ------------------------------------------------------------------ một dòng Mô tả mặc định
  check('PRC-8 · Mọi loại việc tự giao có dòng Mô tả mặc định, không chữ máy thừa (undefined / null / hai dấu chấm)', () => {
    const dem: Record<string, number> = {};
    for (const [b, loai] of Object.entries(gv.LOAI_CUA_BANG) as [string, string][]) {
      if (loai === 'van_hanh') continue;
      for (const r of all(`SELECT id FROM ${b} ORDER BY id DESC LIMIT 25`)) {
        let k: any; try { k = khoi(P.admin, loai, r.id); } catch { continue; }
        dem[loai] = (dem[loai] ?? 0) + 1;
        const chu = k.moTa?.noiDung ?? k.moTaTuDong;
        assert(loai === 'xu_ly' || loai === 'da_thuc_hien' || (typeof chu === 'string' && chu.trim()), `${loai}:${r.id} không có Mô tả`);
        if (k.moTaTuDong) assert(!/undefined|null|NaN|\.\.$/.test(k.moTaTuDong), `${loai}:${r.id}: ${k.moTaTuDong}`);
      }
    }
    console.log(`      (đã soi: ${JSON.stringify(dem)})`);
    assert((dem.bao_ph ?? 0) > 0 && (dem.phoi_hop ?? 0) > 0, 'có dữ liệu để soi');
  });

  // ------------------------------------------------------------------ Ngày báo PH · Đã rút
  const kq = (id: number, chu = 'Đã gọi mẹ HV, PH đồng ý nhắc con') => doc(() => ht.suaKhoiChu(tvv, 'bao_ph', id, { khoi: 'ket_qua', noiDung: chu, noiDungCu: khoi(tvv, 'bao_ph', id).ketQua?.noiDung ?? '' }));
  const bpDong = (id: number) => one('SELECT trang_thai t, han_chon h, bo_ly_do l FROM viec_bao_ph WHERE id = ?', id);
  const ngayLan = (id: number) => one('SELECT ngay FROM viec_bao_ph_lan WHERE viec_id = ? ORDER BY id DESC LIMIT 1', id)?.ngay;

  check('PRC-9 · Ngày báo PH: Hoàn thành không gửi ngày → hôm nay; việc cũ giữ ngày đã ghi; Mở lại rồi Hoàn tác → ngày cũ; Hoàn thành mới → hôm nay', thu(() => {
    const x = lan1(); kq(x.bp);
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: true }));
    assert(ngayLan(x.bp) === TODAY, String(ngayLan(x.bp)));
    const cu = addDays(TODAY, -3);
    conn.prepare('UPDATE viec_bao_ph_lan SET ngay = ? WHERE viec_id = ?').run(cu, x.bp);
    assert(JSON.stringify(doc(() => bp.xemViecBaoPh(tvv, x.bp))).includes(cu), 'việc cũ hiện ngày đã ghi');
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: false }));
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: true, nhanh: true, ngay: cu }));
    assert(ngayLan(x.bp) === cu && bpDong(x.bp).t === 'xong', `Hoàn tác mở lại: ${ngayLan(x.bp)}`);
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: false }));
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: true }));
    assert(ngayLan(x.bp) === TODAY, `Hoàn thành mới: ${ngayLan(x.bp)}`);
    doc(() => bp.ghiKetQuaBaoPh(tvv, { viecIds: [lan1().bp], ketQua: 'da_bao', ghiChu: 'Form bảng Phối hợp không gửi ngày' }));
    assert(one('SELECT ngay FROM viec_bao_ph_lan ORDER BY id DESC LIMIT 1').ngay === TODAY, 'form TVV ở bảng Phối hợp: hôm nay');
  }));

  check('PRC-10 · Đã rút (bốn mã): Hoàn thành, ghi ở bảng Phối hợp đều 400, việc vẫn `bo`, không thêm lần báo, không tin; panel `daRut` đủ nội dung; người bỏ tay thì vẫn ghi lại được', thu(() => {
    for (const lyDo of ['system_bo_sung_rut', 'system_huy', 'system_rut', 'system_rut_tinh_hinh', 'nguoi_bo']) {
      const x = lan1(); kq(x.bp);
      const y = xuLy(x.sid, [ghiCho(x.sid, x.mid, 'Đi muộn PRC')], 'Lần hai nhắc HV đi đúng giờ');
      conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = ? WHERE id = ?").run(lyDo, x.bp);
      const lan = () => all('SELECT 1 FROM viec_bao_ph_lan WHERE viec_id = ?', x.bp).length;
      const k = khoi(P.admin, 'bao_ph', x.bp);
      const id0 = one('SELECT MAX(id) m FROM notifications').m;
      if (lyDo === 'nguoi_bo') {
        assert(!k.hoanThanh.daRut && ma(() => ht.hoanThanhViec(P.admin, 'bao_ph', x.bp, { xong: true })) === 200 && bpDong(x.bp).t === 'xong', 'người bỏ → ghi lại được');
        continue;
      }
      assert(k.hoanThanh.daRut === true && k.hoanThanh.coThe === false && k.ketQua?.noiDung && k.moTaTuDong, `${lyDo}: ${JSON.stringify(k.hoanThanh)}`);
      assert(ma(() => ht.hoanThanhViec(P.admin, 'bao_ph', x.bp, { xong: true })) === 400, `${lyDo}: Hoàn thành`);
      assert(ma(() => bp.ghiKetQuaBaoPh(P.admin, { viecIds: [x.bp], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã báo PH qua điện thoại' })) === 400, `${lyDo}: bảng Phối hợp`);
      assert(bpDong(x.bp).t === 'bo' && lan() === 0 && one('SELECT MAX(id) m FROM notifications').m === id0, `${lyDo}: việc không đổi`);
      /* Việc còn lại xong, việc rút giữ `bo`. */
      kq(y.bp);
      doc(() => ht.hoanThanhViec(tvv, 'bao_ph', y.bp, { xong: true }));
      assert(bpDong(y.bp).t === 'xong' && bpDong(x.bp).t === 'bo' && lan() === 0, `${lyDo}: việc còn lại ${JSON.stringify([bpDong(y.bp), bpDong(x.bp)])}`);
    }
  }));

  check('PRC-11 · GV rút tình hình học tập → việc TVV "Đã rút"; GV Hoàn tác rút → làm tiếp, Hoàn thành được; đã xong rồi mới rút → vẫn xong', thu(() => {
    const sid = emMoi();
    const [id] = th.guiTinhHinh(P.subjectTeacher, { chieu: 'gv_tvv', studentIds: [sid], noiDung: 'HV vắng nhiều, cần báo PH' }).ids;
    xoaNho();
    const b = one('SELECT id FROM viec_bao_ph WHERE tinh_hinh_id = ?', id).id as number;
    kq(b);
    doc(() => th.rutTinhHinh(P.subjectTeacher, id));
    assert(khoi(tvv, 'bao_ph', b).hoanThanh.daRut === true && ma(() => ht.hoanThanhViec(tvv, 'bao_ph', b, { xong: true })) === 400, 'rút → chặn');
    doc(() => th.boRutTinhHinh(P.subjectTeacher, id));
    assert(!khoi(tvv, 'bao_ph', b).hoanThanh.daRut && ma(() => ht.hoanThanhViec(tvv, 'bao_ph', b, { xong: true })) === 200 && bpDong(b).t === 'xong', 'Hoàn tác rút → làm tiếp');
    assert(!khoi(tvv, 'bao_ph', b).hoanThanh.daRut, 'việc đã xong không thành Đã rút');
  }));

  // ------------------------------------------------------------------ Mở lại rồi Hoàn tác
  const bangCua = (loai: string) => Object.entries(gv.LOAI_CUA_BANG).find(([, l]) => l === loai)![0];
  /** Một việc Phối hợp của GVCN ở lượt chưa có SOS. */
  const hopSos = () => {
    const sid = emMoi();
    const att = one(`SELECT a.id FROM assessment_attempts a WHERE a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')} AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id) LIMIT 1`).id;
    return Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'gvcn_meeting', 1, 'pending', ?)`).run(att, sid, new Date().toISOString()).lastInsertRowid);
  };
  check('PRC-12 · Mở lại rồi Hoàn tác, mọi loại có nút trạng thái: về xong, đúng hạn cũ (hạn đã qua cũng về), chuông không còn tin "mở lại"', thu(() => {
    const qua = addDays(TODAY, -2);
    const x = lan1(), h = lanHop(), sos = hopSos();
    const [tt] = th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [x.sid], noiDung: 'HV học trên lớp thế nào?' }).ids;
    const nt = one("SELECT id FROM viec_nhan_tin WHERE trang_thai = 'mo' LIMIT 1")?.id;
    const ds: [string, number, any][] = [['bao_ph', x.bp, tvv], ['phoi_hop', sos, gvcn], ['tinh_hinh', tt, gvcn], ['meeting', h.xep.id, P.admin], ['meeting', h.kq.id, P.admin], ...(nt ? [['nhan_tin', nt, P.admin] as [string, number, any]] : [])];
    assert(ds.length >= 5, 'đủ loại');
    for (const [loai, id, p] of ds) {
      doc(() => ht.suaKhoiChu(p, loai, id, { khoi: 'ket_qua', noiDung: 'Đã làm xong, ghi kết quả đầy đủ', noiDungCu: khoi(p, loai, id).ketQua?.noiDung ?? '' }));
      conn.prepare(`UPDATE ${bangCua(loai)} SET ${all(`PRAGMA table_info(${bangCua(loai)})`).some((c) => c.name === 'han_chon') ? 'han_chon' : 'han'} = ? WHERE id = ?`).run(qua, id);
      doc(() => ht.hoanThanhViec(p, loai, id, { xong: true }));
      const truoc = khoi(P.admin, loai, id);
      assert(truoc.hoanThanh.xong && truoc.han === qua, `${loai}:${id} xong, hạn ${truoc.han}`);
      doc(() => ht.hoanThanhViec(P.admin, loai, id, { xong: false }));
      const mo = khoi(P.admin, loai, id);
      assert(!mo.hoanThanh.xong, `${loai}: mở lại`);
      doc(() => ht.hoanThanhViec(P.admin, loai, id, { xong: true, nhanh: true, ...(loai === 'bao_ph' && { ngay: TODAY }) }));
      const sau = khoi(P.admin, loai, id);
      assert(sau.hoanThanh.xong && sau.han === qua, `${loai}:${id} Hoàn tác: xong ${sau.hoanThanh.xong} · hạn ${qua} → ${mo.han} → ${sau.han}`);
      assert(!all("SELECT title, body FROM notifications WHERE body LIKE '%mở lại%' OR title LIKE '%mở lại%'").some((n) => `${n.title} ${n.body}`.includes(sau.tieuDe)), `${loai}: tin "mở lại" đã rút`);
    }
  }));

  check('PRC-13 · Mở lại, tự đổi hạn rồi mới Hoàn tác → giữ hạn người dùng vừa chọn; việc chính SOS: Hoàn tác Mở lại về đúng hạn cũ', thu(() => {
    const qua = addDays(TODAY, -2), x = lan1(); kq(x.bp);
    conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ?').run(qua, x.bp);
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: true }));
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: false }));
    doc(() => gv.suaHan(tvv, 'bao_ph', x.bp, { han: addDays(TODAY, 9), hanCu: khoi(tvv, 'bao_ph', x.bp).hanChon }));
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: true, nhanh: true, ngay: TODAY }));
    assert(khoi(tvv, 'bao_ph', x.bp).han === addDays(TODAY, 9), khoi(tvv, 'bao_ph', x.bp).han);
    const luot = all("SELECT DISTINCT attempt_id a FROM sos_coordination_actions WHERE attempt_id IS NOT NULL").map((r) => r.a as number).find((i) => doc(() => sc.chaCuaLuot([i], P.admin).get(i)))!;
    const cha = () => doc(() => sc.chaCuaLuot([luot], P.admin).get(luot));
    assert(luot, 'có việc chính SOS');
    conn.prepare('INSERT INTO viec_sos_cha (attempt_id, han_chon) VALUES (?1, ?2) ON CONFLICT(attempt_id) DO UPDATE SET han_chon = ?2').run(luot, qua);
    if (cha().trangThai === 'mo') doc(() => sc.hoanThanhCha(P.admin, luot, {}));
    doc(() => sc.hoanThanhCha(P.admin, luot, { hoanTac: true }));
    assert(cha().han === addDays(TODAY, 3), `mở lại dời hạn: ${cha().han}`);
    doc(() => sc.hoanThanhCha(P.admin, luot, { nhanh: true }));
    assert(cha().trangThai !== 'mo' && cha().han === qua, `Hoàn tác: ${cha().trangThai} ${cha().han}`);
  }));

  // ------------------------------------------------------------------ N296: panel việc con không pha phần của bước khác
  check('PRC-14 · N296: việc TVV (mới · xong · báo lại · bổ sung · chỉ ghi nhận không chữ · hai việc) và việc meeting vi phạm có Mô tả việc chính + danh sách vi phạm', thu(() => {
    const co = (ten: string, k: any, n: number) => assert(k.viecChinh?.loai === 'xu_ly' && k.viecChinh.moTa && k.viecChinh.bac && k.viPham?.length === n && k.viPham.every((x: any) => x.ten && x.nguoiGhi), `${ten}: ${JSON.stringify([k.viecChinh, k.viPham])}`);
    const x = lan1(); co('TVV mới', khoi(tvv, 'bao_ph', x.bp), 1);
    kq(x.bp); doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: true })); co('TVV xong', khoi(tvv, 'bao_ph', x.bp), 1);
    const them = ghiVp(x.sid, 'Đi muộn PRC');
    const con = (vp: string | null) => Number(conn.prepare(`INSERT INTO viec_bao_ph (measure_id, bao_lai_cua, vi_pham_them, student_id, nhan, han, trang_thai, tao_luc) VALUES (NULL, ?, ?, ?, 'RP 1.1', ?, 'mo', ?)`)
      .run(x.mid, vp, x.sid, TODAY, new Date().toISOString()).lastInsertRowid);
    const bl = con(null), bs = con(JSON.stringify([them]));
    co('báo lại', khoi(tvv, 'bao_ph', bl), 1);
    co('bổ sung', khoi(tvv, 'bao_ph', bs), 1);
    assert(khoi(tvv, 'bao_ph', bs).viPham[0].id === them, 'bổ sung: chỉ vi phạm thêm');
    const sid = emMoi(); const y = xuLy(sid, [ghiVp(sid), ghiVp(sid, 'Quên sách PRC')], ''); co('GVCN không viết chữ', khoi(tvv, 'bao_ph', y.bp), 2);
    const h = lanHop(); co('meeting vi phạm', khoi(P.admin, 'meeting', h.kq.id), 1);
    /* Hai lần xử lý = hai việc (N572): mỗi khung vi phạm của lần mình. */
    const z = xuLy(sid, [ghiCho(sid, y.mid, 'Đi muộn PRC')], CHU);
    co('việc thứ hai', khoi(tvv, 'bao_ph', z.bp), 1); co('việc thứ nhất', khoi(tvv, 'bao_ph', y.bp), 2);
  }));

  check('PRC-15 · N296: chữ GV gửi tình hình là Mô tả việc chính của việc TVV, chỉ đọc (sửa qua việc con → chặn cả QT)', thu(() => {
    const sid = emMoi();
    const [id] = th.guiTinhHinh(P.subjectTeacher, { chieu: 'gv_tvv', studentIds: [sid], noiDung: 'HV vắng nhiều, cần báo PH' }).ids;
    xoaNho();
    const b = one('SELECT id FROM viec_bao_ph WHERE tinh_hinh_id = ?', id).id as number;
    for (const p of [tvv, P.admin]) {
      const c = khoi(p, 'bao_ph', b).viecChinh;
      assert(c?.loai === 'tinh_hinh' && c.moTa === 'HV vắng nhiều, cần báo PH' && c.coTheSua === false, JSON.stringify(c));
      assert(ma(() => sua(p, { bp: b }, 'Chữ khác hẳn', 'HV vắng nhiều, cần báo PH')) === 403, 'sửa chữ GV → 403');
    }
    assert(one('SELECT noi_dung n FROM tinh_hinh_hoc_tap WHERE id = ?', id).n === 'HV vắng nhiều, cần báo PH', 'chữ GV còn nguyên');
  }));

  check('PRC-16 · N296: đổi lịch meeting → panel việc TVV không có phần riêng ngoài khối Tuyến; tin và Nhật ký việc meeting vẫn ghi', thu(() => {
    const h = lanHop();
    const ghi = (chu: string) => doc(() => ht.suaKhoiChu(P.admin, 'meeting', h.xep.id, { khoi: 'ket_qua', noiDung: chu, noiDungCu: khoi(P.admin, 'meeting', h.xep.id).ketQua?.noiDung ?? '' }));
    ghi('Meeting 09:00 thứ hai, phòng 3'); doc(() => ht.hoanThanhViec(P.admin, 'meeting', h.xep.id, { xong: true }));
    const id0 = one('SELECT MAX(id) m FROM notifications').m;
    ghi('Meeting 15:00 thứ năm, phòng 5');
    assert(all('SELECT 1 FROM notifications WHERE id > ? AND user_id = ?', id0, TVV).length === 1, 'TVV nhận tin Đổi kết quả');
    assert(khoi(P.admin, 'meeting', h.xep.id).lichSu.some((l: any) => `${l.moi}`.includes('15:00')), 'Nhật ký việc meeting');
    const { tuyen: _t, ...than } = khoi(tvv, 'bao_ph', h.bp);
    /* Cấm cả câu, không cấm riêng giờ: khối có mốc `luc`, chạy đúng phút :09:00 / :15:00 thì trùng. */
    for (const cam of ['Meeting 15:00 thứ năm', 'Meeting 09:00 thứ hai']) assert(!JSON.stringify(than).includes(cam), `khối việc TVV lộ ${cam}`);
  }));

  // ------------------------------------------------------------------ lỗi bấm thử
  check('PRC-19 · Mở lại lần hai (hạn chưa qua, không dời) rồi Hoàn tác → giữ hạn đang có, không về hạn cũ của lần mở đầu', thu(() => {
    const qua = addDays(TODAY, -2), x = lan1(), sos = hopSos(); kq(x.bp);
    doc(() => ht.suaKhoiChu(gvcn, 'phoi_hop', sos, { khoi: 'ket_qua', noiDung: 'Đã trao đổi', noiDungCu: '' }));
    const cho = () => { const t = Date.now(); while (Date.now() - t < 3); };
    for (const [loai, id] of [['bao_ph', x.bp], ['phoi_hop', sos]] as const) {
      const bam = (xong: boolean, nhanh = false) => { cho(); doc(() => ht.hoanThanhViec(P.admin, loai, id, { xong, ...(nhanh && { nhanh }), ...(xong && loai === 'bao_ph' && { ngay: TODAY }) })); };
      conn.prepare(`UPDATE ${bangCua(loai)} SET han_chon = ? WHERE id = ?`).run(qua, id);
      bam(true); bam(false); bam(true); bam(false);
      assert(khoi(P.admin, loai, id).han === addDays(TODAY, 3), `${loai}: mở lại dời hạn một lần`);
      bam(true, true);
      assert(khoi(P.admin, loai, id).han === addDays(TODAY, 3), `${loai}: Hoàn tác lần hai giữ hạn, được ${khoi(P.admin, loai, id).han}`);
    }
  }));

  check('PRC-20 · "Chờ GV sửa" → TVV bấm Hoàn thành → Hoàn tác: yêu cầu trả lại mở lại đúng hạn, GV còn một tin; bấm Đang làm thường thì không mở lại; người làm ở "Đã hoàn thành" là TVV', thu(() => {
    const x = lan1(); kq(x.bp);
    const vid = one('SELECT violation_id v FROM measure_violations WHERE measure_id = ?', x.mid).v;
    const t = doc(() => tl.traLai(tvv, { violationId: vid, lyDo: 'PH nói HV có nộp bài' }));
    const dong = () => one('SELECT trang_thai t, han h, ket_qua k FROM vi_pham_tra_lai WHERE id = ?', t.id);
    const tin = () => all('SELECT user_id u FROM notifications WHERE dedup_key = ?', `tra-lai:${t.id}`).map((r) => r.u);
    const truoc = dong(), tin0 = tin().join();
    assert(truoc.t === 'mo' && tin0, 'đã trả lại, GV có tin');
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: true, ngay: TODAY }));
    assert(dong().t === 'xong' && dong().k === 'tvv_da_bao', JSON.stringify(dong()));
    const daXong = doc(() => vx.viecXongCua(P.subjectTeacher, { tu: TODAY, den: TODAY })).find((v: any) => v.key === `yt_tra_lai:${t.id}`);
    assert(!daXong || daXong.nguoiXong === tvv.fullName, `người làm: ${daXong?.nguoiXong}`);
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: false, nhanh: true }));
    assert(dong().t === 'mo' && dong().h === truoc.h && dong().k === null && tin().join() === tin0, `Hoàn tác: ${JSON.stringify(dong())} tin ${tin()} / ${tin0}`);
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: true, ngay: TODAY }));
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: false }));
    assert(dong().t === 'xong', 'Đang làm thường: không mở lại yêu cầu');
  }));

  check('PRC-21 · N296 ③: danh sách vi phạm ở việc meeting GĐCN / CX chỉ đọc, ở việc TVV trả lại được; bước đã huỷ không đếm vào n/m', thu(() => {
    const h = lanHop();
    assert(khoi(P.admin, 'meeting', h.kq.id).viPham.every((v: any) => v.coTheTraLai === false), 'việc meeting chỉ đọc');
    assert(khoi(tvv, 'bao_ph', h.bp).viPham.some((v: any) => v.coTheTraLai === true), 'việc TVV trả lại được');
    const dem = () => { const t = doc(() => tuyen.dungTuyen(tvv, tuyen.khoaCuaViec('bao_ph', h.bp))); return { tong: t.tong, dung: t.buoc.filter((b: any) => !(b.cha && b.cungLuc) && b.trangThai !== 'bo').length, bo: t.buoc.filter((b: any) => b.trangThai === 'bo').length }; };
    hopDaHuy(conn, h.xep.id, P.admin.userId);
    const s = dem();
    assert(s.bo >= 1 && s.tong === s.dung, JSON.stringify(s));
  }));

  check('PRC-22 · tin "TVV đã báo PH vi phạm" mở thẳng việc, GVCN đọc được; "Việc tiếp" còn chữ chưa gửi thì hỏi như Đóng', thu(() => {
    const x = lan1(); kq(x.bp);
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: true, ngay: TODAY }));
    const tin = all('SELECT user_id u, duong FROM notifications WHERE dedup_key = ?', `bao-ph-vp:${x.bp}`);
    assert(tin.length === 1 && tin[0].duong === `/cong-viec?theo-doi=bao_ph:${x.bp}`, JSON.stringify(tin));
    assert(khoi(gvcn, 'bao_ph', x.bp).id === x.bp, 'GVCN mở được việc');
    assert(/roi\(e\.currentTarget, \(\) => boChuRoi\(onClick\)\)/.test(fs.readFileSync('web/src/ui/KhungPanel.tsx', 'utf8')), 'NutTiep hỏi giữ chữ');
  }));

  check('PRC-23 · Đợt 3 · e: Kết quả meeting chưa ghi Kết quả → Hoàn thành 400 "Còn thiếu Kết quả."; ghi rồi thì xong; đầu panel có giờ meeting của phần Xếp lịch', thu(() => {
    const x = lanHop();
    conn.prepare('UPDATE meeting_phan SET ngay_gio = ? WHERE id = ?').run(`${addDays(TODAY, 2)} 09:30`, x.xep.id);
    const g = khoi(P.admin, 'meeting', x.kq.id).meeting;
    assert(g.phan === 'ket_qua' && g.gioHop === `${addDays(TODAY, 2)} 09:30`, `gioHop: ${JSON.stringify(g)}`);
    assert(doc(() => ht.hoanThanhViec(P.admin, 'meeting', x.xep.id, { xong: true })).hoanThanh.xong, 'Xếp lịch không cần Kết quả');
    let loi: any = null;
    try { doc(() => ht.hoanThanhViec(P.admin, 'meeting', x.kq.id, { xong: true })); } catch (e) { loi = e; }
    assert(loi?.status === 400 && /Còn thiếu Kết quả/.test(String(loi.message)), `chưa có Kết quả phải 400: ${loi?.status} ${loi?.message}`);
    assert(one('SELECT trang_thai t FROM meeting_phan WHERE id = ?', x.kq.id).t === 'mo', 'chặn thì việc vẫn mở');
    doc(() => ht.suaKhoiChu(P.admin, 'meeting', x.kq.id, { khoi: 'ket_qua', noiDung: 'PH đồng ý kèm thêm', noiDungCu: '' }));
    assert(doc(() => ht.hoanThanhViec(P.admin, 'meeting', x.kq.id, { xong: true })).hoanThanh.xong, 'có Kết quả thì Hoàn thành được');
  }));

  check('PRC-17 · N294 ①: "Hoàn thành luôn?" chỉ hỏi khi vừa gõ Kết quả, chữ đã lưu, hoàn thành được', () => {
    const du = { vuaGo: true, coThe: true, xong: false, daRut: false, ketQua: 'PH đã rõ' };
    assert(d.nenHoiHoanThanh(du), 'đủ điều kiện → hỏi');
    for (const x of [{ vuaGo: false }, { coThe: false }, { xong: true }, { daRut: true }, { ketQua: null }, { ketQua: '  ' }])
      assert(!d.nenHoiHoanThanh({ ...du, ...x }), `không hỏi: ${JSON.stringify(x)}`);
  });

  for (const [ten, nenHoi, tra, htDuoc, mong, roi] of [
    ['không cần hỏi → rời ngay', false, null, true, '', true],
    ['bỏ hộp → ở lại', true, null, true, 'hoi', false],
    ['Chỉ lưu → rời, không hộp việc chính', true, 'luu', true, 'hoi', true],
    ['Hoàn thành hỏng → ở lại, không hộp việc chính', true, 'ht', false, 'hoi ht', false],
    ['Hoàn thành → hộp việc chính → rời', true, 'ht', true, 'hoi ht chinh', true],
  ] as const) {
    const nk: string[] = [];
    const kq = await d.gacRoiViec({ nenHoi, hoi: async () => { nk.push('hoi'); return tra; }, hoanThanh: async () => { nk.push('ht'); return htDuoc; }, doiViecChinh: async () => { nk.push('chinh'); } });
    check(`PRC-18 · N295 ㉑ hai hộp lần lượt: ${ten}`, () => assert(nk.join(' ') === mong && kq === roi, `${nk.join(' ')} → ${kq}`));
  }
}
