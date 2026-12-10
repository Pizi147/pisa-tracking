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
}
