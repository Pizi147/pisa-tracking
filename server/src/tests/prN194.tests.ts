/**
 * PHÉP KIỂM N194 (chủ SP 10/12): Bình luận + Trả lời trong việc — quyền = quyền đọc việc (người ngoài 403), trả lời MỘT tầng (trả lời một trả lời vẫn vào
 * luồng gốc, "↳ tên"), sửa chỉ người viết, xoá mềm + khôi phục (người viết · Quản trị), chuông đúng người (trừ người viết), độ dài / rỗng, trần câu.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN194Tests(t: YThucTestKit) {
  const { check, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nN194 · bình luận + trả lời trong việc');

  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const bl: any = await import('../worklist/binhLuan.ts');
  const cases: any = await import('../cases/cases.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { TRAN_BINH_LUAN } = await import('./tocDoDuong.ts');
  const { TRAN_CHU_DAI }: any = await import('../../../shared/domain/index.ts');
  const { xoaNho, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { return e.status ?? 500; } finally { xoaNho(); } };
  const gvcn = P.coreTeacher;
  const lop = classId('MB FT 101');
  const tvv = loadPrincipal(accounts.createAccount(P.admin, {
    email: `n194.tvv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n194-tvv', fullName: 'N194 TVV', roles: [{ role: 'consultant', branches: ['MB'] }],
  }).userId as number);
  const ngoai = loadPrincipal(accounts.createAccount(P.admin, {
    email: `n194.gv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n194-gv', fullName: 'N194 GV ngoài', roles: [{ role: 'teacher', branches: ['MB'] }],
  }).userId as number);
  const ten = `N194 HV ${Math.random().toString(36).slice(2, 6)}`;
  intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n194-${ten}` } as any);
  const sid = mot('SELECT id FROM students WHERE full_name = ?', ten).id as number;
  boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
  conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, sid);
  const vid = viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, -2) }).violation.id;
  const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: [vid], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học' });
  xoaNho();
  const id = mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m.id).id as number;   // việc Trao đổi với PH — TVV phụ trách
  const ds = (p: any) => { const r = bl.dsBinhLuan(p, 'bao_ph', id); xoaNho(); return r; };
  const viet = (p: any, noiDung: string, traLoiId?: number) => { const r = bl.vietBinhLuan(p, 'bao_ph', id, { noiDung, traLoiId }); xoaNho(); return r; };
  const chuong = (uid: number) => (mot(`SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND dedup_key LIKE 'gv:bao_ph:${id}:binh_luan:%'`, uid)).n as number;

  let goc: any, tra1: any;
  check('N194-1 · quyền = quyền đọc việc: người ngoài việc 403 (đọc + viết); phụ trách + GVCN đọc / viết; loại lạ 400', () => {
    assert(ds(tvv).length === 0, 'việc mới: chưa có bình luận');
    assert(ma(() => bl.dsBinhLuan(ngoai, 'bao_ph', id)) === 403 && ma(() => bl.vietBinhLuan(ngoai, 'bao_ph', id, { noiDung: 'x' })) === 403, 'người ngoài → 403');
    assert(ma(() => bl.docLoaiBinhLuan('khong_co')) === 400, 'loại lạ → 400');
    xoaNho(); let c0 = soCauSql();
    goc = bl.vietBinhLuan(tvv, 'bao_ph', id, { noiDung: 'PH chỉ nghe máy sau 20:00 — em gọi tối nay.' });
    const cauViet = soCauSql() - c0;
    xoaNho(); c0 = soCauSql();
    const doc = bl.dsBinhLuan(gvcn, 'bao_ph', id);
    const cauDoc = soCauSql() - c0;
    console.log(`    đo N194: đọc ${cauDoc} câu · viết ${cauViet} câu`);
    assert(cauDoc <= TRAN_BINH_LUAN.doc && cauViet <= TRAN_BINH_LUAN.viet, `đọc ${cauDoc} · viết ${cauViet} câu > trần`);
    assert(doc.length === 1 && doc[0].noiDung.startsWith('PH chỉ nghe') && doc[0].nguoi.vai === 'consultant' && !doc[0].cuaToi && !doc[0].xoaDuoc, JSON.stringify(doc[0]));
    assert(goc.cuaToi && goc.xoaDuoc && goc.chaId === null, 'dòng vừa viết: của tôi, xoá được, gốc');
    assert(chuong(gvcn.userId) === 0, 'PR-TB2 XM-1: người theo dõi (GVCN mặc định) không chuông bình luận thường — chỉ khi được trả lời (N194-2)');
  });

  check('N194-2 · trả lời MỘT tầng: trả lời một trả lời vẫn vào luồng gốc + "↳ tên"; chuông người viết gốc + dòng được trả lời, không báo chính mình', () => {
    const c0 = chuong(tvv.userId), g0 = chuong(gvcn.userId);
    tra1 = viet(gvcn, 'Ok em, nhắc PH em cần đi học bù thứ Bảy.', goc.id);
    assert(tra1.chaId === goc.id && tra1.traLoi === null, `trả lời gốc: ${JSON.stringify(tra1)}`);
    assert(chuong(tvv.userId) === c0 + 1 && chuong(gvcn.userId) === g0, `chuông: TVV +${chuong(tvv.userId) - c0} · GVCN (người viết) +${chuong(gvcn.userId) - g0}`);
    const tra2 = viet(tvv, 'Dạ em nhắc rồi ạ.', tra1.id);
    assert(tra2.chaId === goc.id && tra2.traLoi === gvcn.fullName, `trả lời trả lời: ${JSON.stringify(tra2)}`);
    assert(chuong(gvcn.userId) === g0 + 1, 'GVCN (người viết dòng được trả lời) nhận chuông');
    assert(ma(() => bl.vietBinhLuan(tvv, 'bao_ph', id, { noiDung: 'x', traLoiId: 999999 })) === 404, 'trả lời dòng không có → 404');
    assert(ma(() => bl.vietBinhLuan(tvv, 'bao_ph', id, { noiDung: '   ' })) === 400, 'rỗng → 400');
    assert(ma(() => bl.vietBinhLuan(tvv, 'bao_ph', id, { noiDung: 'a'.repeat(TRAN_CHU_DAI + 1) })) === 400, 'quá dài → 400');
    const duong = mot(`SELECT duong FROM notifications WHERE user_id = ? AND dedup_key LIKE 'gv:bao_ph:${id}:binh_luan:%' ORDER BY id DESC LIMIT 1`, gvcn.userId).duong;
    assert(duong === `/cong-viec?theo-doi=bao_ph:${id}&bl=${tra2.id}`, `chuông mở đúng dòng: ${duong}`);
  });

  check('N194-3 · sửa chỉ người viết; xoá mềm (người viết · Quản trị) — gốc xoá còn trả lời → dòng "đã xoá"; khôi phục (Hoàn tác) trả lại chữ', () => {
    assert(ma(() => bl.suaBinhLuan(gvcn, goc.id, { noiDung: 'sửa hộ' })) === 403, 'người khác sửa → 403');
    const s = bl.suaBinhLuan(tvv, goc.id, { noiDung: 'PH chỉ nghe máy sau 20:30.' }); xoaNho();
    assert(s.noiDung === 'PH chỉ nghe máy sau 20:30.' && !!s.suaLuc, 'sửa: chữ mới + đã sửa');
    assert(ma(() => bl.xoaBinhLuan(gvcn, goc.id, true)) === 403, 'GVCN xoá của TVV → 403');
    const x = bl.xoaBinhLuan(P.admin, goc.id, true); xoaNho();
    assert(x.noiDung === null && !x.xoaDuoc, 'Quản trị xoá được');
    const sau = ds(gvcn);
    assert(sau.length === 3 && sau[0].id === goc.id && sau[0].noiDung === null, `gốc còn trả lời → dòng đã xoá: ${JSON.stringify(sau.map((d: any) => [d.id, d.noiDung]))}`);
    assert(ma(() => bl.suaBinhLuan(tvv, goc.id, { noiDung: 'x' })) === 409, 'sửa dòng đã xoá → 409');
    assert(ma(() => bl.vietBinhLuan(gvcn, 'bao_ph', id, { noiDung: 'x', traLoiId: goc.id })) === 409, 'trả lời dòng đã xoá → 409');
    const kp = bl.xoaBinhLuan(tvv, goc.id, false); xoaNho();
    assert(kp.noiDung === 'PH chỉ nghe máy sau 20:30.', 'khôi phục trả chữ');
    bl.xoaBinhLuan(gvcn, tra1.id, true); xoaNho();
    assert(ds(tvv).length === 2, 'trả lời đã xoá không còn trong danh sách');
  });

  /* ---------------- N197: nhắc người ("@") ---------------- */
  const nhacBao = (uid: number) => (mot(`SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND dedup_key LIKE 'bl:nhac:%' AND title LIKE '%nhắc bạn trong bình luận%'`, uid)).n as number;
  const theoDoi = (uid: number) => mot(`SELECT nguon, them_boi FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ?`, id, uid);
  const cp = loadPrincipal(accounts.createAccount(P.admin, {
    email: `n197.cp${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n197-cp', fullName: 'N197 GV CP', roles: [{ role: 'teacher', branches: ['CP'] }],
  }).userId as number);
  const khoa = loadPrincipal(accounts.createAccount(P.admin, {
    email: `n197.khoa${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n197-khoa', fullName: 'N197 GV khoá', roles: [{ role: 'teacher', branches: ['MB'] }],
  }).userId as number);
  conn.prepare(`UPDATE users SET status = 'disabled' WHERE id = ?`).run(khoa.userId);
  xoaNho();
  let blNhac: any;

  check('N197-1 · danh sách "@": tài khoản hoạt động ở chi nhánh việc, trừ mình — có GV MB chưa xem được, không có GV CP / tài khoản khoá; trần câu', () => {
    xoaNho(); const c0 = soCauSql();
    const ns = bl.nguoiNhac(tvv, 'bao_ph', id);
    const cau = soCauSql() - c0; xoaNho();
    const co = (u: number) => ns.some((n: any) => n.id === u);
    assert(co(ngoai.userId) && co(gvcn.userId) && !co(tvv.userId) && !co(cp.userId) && !co(khoa.userId), JSON.stringify(ns.map((n: any) => n.id)));
    console.log(`    đo N197: danh sách "@" ${cau} câu`);
    assert(cau <= TRAN_BINH_LUAN.nguoi, `danh sách "@" ${cau} câu > trần`);   // cổng đọc việc + MỘT câu danh sách
    assert(ma(() => bl.nguoiNhac(cp, 'bao_ph', id)) === 403, 'người ngoài không lấy được danh sách');
  });

  check('N197-2 · nhắc người xem được (GVCN): chỉ chuông "nhắc bạn", không thêm theo dõi, không chuông bình luận thường trùng', () => {
    const n0 = nhacBao(gvcn.userId);
    const r = viet(tvv, '@GVCN xem giúp em lịch học bù.') as any;
    const c0 = chuong(gvcn.userId);
    const r2 = bl.vietBinhLuan(tvv, 'bao_ph', id, { noiDung: '<b>@GVCN</b> nhắc lại ạ', nhac: [gvcn.userId] }); xoaNho();
    assert(r.daThem.length === 0 && r2.daThem.length === 0, 'không ai vào theo dõi');
    assert(nhacBao(gvcn.userId) === n0 + 1, 'GVCN nhận một chuông nhắc');
    assert(chuong(gvcn.userId) === c0, `GVCN: dòng có nhắc không thêm chuông thường (+${chuong(gvcn.userId) - c0})`);
    assert(!theoDoi(gvcn.userId) || theoDoi(gvcn.userId).nguon !== 'tag', 'không dòng theo dõi tag');
  });

  check('N197-3 · nhắc người CHƯA xem được → vào Theo dõi (tag) + xem được việc + Nhật ký; Hoàn tác bỏ đúng dòng, giữ bình luận', () => {
    assert(ma(() => bl.dsBinhLuan(ngoai, 'bao_ph', id)) === 403, 'trước: chưa xem được');
    blNhac = bl.vietBinhLuan(tvv, 'bao_ph', id, { noiDung: '<b>@N194 GV ngoài</b> nhờ thầy dạy bù', nhac: [ngoai.userId] }); xoaNho();
    assert(blNhac.daThem.length === 1 && blNhac.daThem[0].id === ngoai.userId && blNhac.daThem[0].ten === 'N194 GV ngoài', JSON.stringify(blNhac.daThem));
    const td = theoDoi(ngoai.userId);
    assert(td?.nguon === 'tag' && td.them_boi === tvv.userId, JSON.stringify(td));
    assert(ds(ngoai).length > 0, 'sau: người được nhắc xem được bình luận');
    assert(nhacBao(ngoai.userId) === 1, 'người được nhắc nhận chuông');
    const duong = mot(`SELECT duong FROM notifications WHERE user_id = ? AND dedup_key = ?`, ngoai.userId, `bl:nhac:${blNhac.id}:${ngoai.userId}`).duong;
    assert(duong === `/cong-viec?theo-doi=bao_ph:${id}&bl=${blNhac.id}`, duong);
    assert(mot(`SELECT COUNT(*) AS n FROM viec_giao_lan WHERE loai = 'bao_ph' AND ref_id = ? AND truong = 'theo_doi' AND moi = ? AND boi = ?`, id, String(ngoai.userId), tvv.userId).n === 1, 'Nhật ký: thêm theo dõi');
    assert(ma(() => bl.boNhac(gvcn, blNhac.id, { userIds: [ngoai.userId] })) === 403, 'người khác không Hoàn tác được');
    bl.boNhac(tvv, blNhac.id, { userIds: [ngoai.userId] }); xoaNho();
    assert(!theoDoi(ngoai.userId), 'Hoàn tác: bỏ dòng theo dõi');
    assert(ma(() => bl.dsBinhLuan(ngoai, 'bao_ph', id)) === 403, 'Hoàn tác: hết xem được');
    assert(ds(tvv).some((d: any) => d.id === blNhac.id), 'bình luận giữ nguyên');
    bl.boNhac(tvv, blNhac.id, { userIds: [ngoai.userId] }); xoaNho();   // lặp lại không lỗi
  });

  check('N197-4 · khác chi nhánh / tài khoản khoá → 400 (không lưu gì); sửa thêm người MỚI → áp cho người mới; người theo dõi nhắc được', () => {
    const n0 = (mot(`SELECT COUNT(*) AS n FROM viec_binh_luan WHERE loai = 'bao_ph' AND ref_id = ?`, id)).n;
    assert(ma(() => bl.vietBinhLuan(tvv, 'bao_ph', id, { noiDung: 'x', nhac: [cp.userId] })) === 400, 'khác chi nhánh → 400');
    assert(ma(() => bl.vietBinhLuan(tvv, 'bao_ph', id, { noiDung: 'x', nhac: [khoa.userId] })) === 400, 'tài khoản khoá → 400');
    assert(ma(() => bl.vietBinhLuan(tvv, 'bao_ph', id, { noiDung: 'x', nhac: 'abc' })) === 400 && ma(() => bl.vietBinhLuan(tvv, 'bao_ph', id, { noiDung: 'x', nhac: [0] })) === 400, 'nhac sai → 400');
    assert((mot(`SELECT COUNT(*) AS n FROM viec_binh_luan WHERE loai = 'bao_ph' AND ref_id = ?`, id)).n === n0, 'không lưu bình luận');
    const s = bl.suaBinhLuan(tvv, blNhac.id, { noiDung: '<b>@N194 GV ngoài</b> nhờ thầy dạy bù thứ Bảy', nhac: [ngoai.userId] }); xoaNho();
    assert(s.daThem.length === 0, 'sửa: người đã nhắc trước không áp lại');
    const g = loadPrincipal(accounts.createAccount(P.admin, {
      email: `n197.gv2${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n197-gv2', fullName: 'N197 GV hai', roles: [{ role: 'teacher', branches: ['MB'] }],
    }).userId as number);
    xoaNho();
    const s2 = bl.suaBinhLuan(tvv, blNhac.id, { noiDung: s.noiDung + ' <b>@N197 GV hai</b>', nhac: [ngoai.userId, g.userId] }); xoaNho();
    assert(s2.daThem.length === 1 && s2.daThem[0].id === g.userId && theoDoi(g.userId)?.nguon === 'tag', 'sửa: người mới vào theo dõi');
    assert(nhacBao(ngoai.userId) === 1 && nhacBao(g.userId) === 1, 'không chuông lại người cũ');
    const r = bl.vietBinhLuan(g, 'bao_ph', id, { noiDung: 'Người theo dõi nhắc GVCN', nhac: [gvcn.userId] }); xoaNho();
    assert(r.id > 0, 'người theo dõi viết + nhắc được');
  });

  check('N197-5 · Case: chỉ nhắc người đã xem được Case — người ngoài 400, không thêm theo dõi', () => {
    const c = cases.reportIssue(gvcn, { studentId: sid, idempotencyKey: `n197-case-${sid}`, topic: 'listening', primaryCode: d.issuesForTopic('listening')[0].code,
      title: 'Case N197', summary: 'HV nghe sai nhiều câu ở bài tuần này.' }); xoaNho();
    const cid = c.id ?? c.case?.id;
    assert(ma(() => bl.vietBinhLuan(gvcn, 'case', cid, { noiDung: 'x', nhac: [cp.userId] })) === 400, 'người không xem được Case → 400');
    const ns = bl.nguoiNhac(gvcn, 'case', cid); xoaNho();
    assert(!ns.some((n: any) => n.id === cp.userId || n.id === gvcn.userId), JSON.stringify(ns));
    const nguoiXem = ns[0];
    if (nguoiXem) {
      const r = bl.vietBinhLuan(gvcn, 'case', cid, { noiDung: 'nhờ xem', nhac: [nguoiXem.id] }); xoaNho();
      assert(r.daThem.length === 0, 'Case: không thêm theo dõi');
    }
  });

  check('Chủ SP 17/12 · chuông bình luận: TVV phụ trách THEO LUẬT (cột rỗng) nhận tin, link `?viec=bao-ph:&bl=`; người theo dõi không nhận', () => {
    assert(mot('SELECT phu_trach_id FROM viec_bao_ph WHERE id = ?', id).phu_trach_id === null, 'việc chưa giao tay: phụ trách theo luật');
    const t0 = chuong(tvv.userId), g0 = chuong(gvcn.userId);
    const b = viet(gvcn, 'PH hẹn gọi lại sáng mai.');
    assert(chuong(tvv.userId) === t0 + 1, `TVV phụ trách theo luật: +${chuong(tvv.userId) - t0} (trước: 0 — nhóm "bo")`);
    assert(chuong(gvcn.userId) === g0, 'người viết không nhận');
    const duong = mot(`SELECT duong FROM notifications WHERE user_id = ? AND dedup_key = ?`, tvv.userId, `gv:bao_ph:${id}:binh_luan:${b.id}`).duong;
    assert(duong === `/cong-viec?viec=bao-ph:${id}&bl=${b.id}`, `link phụ trách mở việc của mình: ${duong}`);
    const g1 = chuong(gvcn.userId);
    viet(tvv, 'Dạ em gọi rồi.');
    assert(chuong(gvcn.userId) === g1, 'PR-TB2 XM-1: người theo dõi (GVCN mặc định) không chuông bình luận thường');
  });
}
