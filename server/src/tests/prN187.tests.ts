/**
 * PHÉP KIỂM N187 (chủ SP 10/12): ② dòng Bậc của Mô tả việc vi phạm ghi kèm quyết định trong ngoặc (Nâng bậc · Không nâng bậc · Vượt bậc · Ngoài thang · Thu hồi —
 * so với bậc NGAY TRƯỚC lần đó) ở Đã thực hiện · Lần xử lý bị trả lại · Trao đổi với PH (khối việc + panel TVV cùng chữ) · ③ nguồn dịch `giao_viec_mo_ta`
 * (đọc đúng chữ web thấy, quyền = đọc việc) + `chuGv` · ① panel trả lại cả lần sửa tại chỗ qua `PUT /discipline-measures/:id/lan` (không link sang tab Ý thức).
 */
import fs from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN187Tests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nN187 · quyết định bậc trong Mô tả · Dịch Mô tả · trả lại cả lần sửa tại chỗ');

  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const tt: any = await import('../yThuc/trangThai.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const dich: any = await import('../dich/dich.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { return e.status ?? 500; } finally { xoaNho(); } };
  const gvcn = P.coreTeacher;
  const lop = classId('MB FT 101');
  const tvv = loadPrincipal(accounts.createAccount(P.admin, {
    email: `n187.tvv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n187-tvv', fullName: 'N187 TVV', roles: [{ role: 'consultant', branches: ['MB'] }],
  }).userId as number);
  const gvKhac = loadPrincipal(accounts.createAccount(P.admin, {
    email: `n187.gv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n187-gv', fullName: 'N187 GV', roles: [{ role: 'teacher', branches: ['MB'] }],
  }).userId as number);
  let dem = 0;
  const moiEm = (): number => {
    const ten = `N187 HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n187-${ten}` } as any);
    const st = mot('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, st.id);
    return st.id as number;
  };
  const viPham = (sid: number, ngay: number, ten = 'Nói chuyện riêng trong giờ') =>
    viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'conduct', ten, occurredOn: addDays(TODAY, ngay) }).violation.id as number;
  const xuLy = (sid: number, vids: number[]) => {
    const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: vids, performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học, HV hứa sửa' });
    xoaNho();
    return { mid: m.id as number, bp: mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m.id).id as number };
  };
  const bac = (mt: string | null | undefined) => (mt ?? '').split('\n')[0].split(' · ')[0];   // N313 ①: bậc đứng đầu dòng một "**bậc** · n vi phạm · ngày"

  check('N187-1 · quyetBac (N525: theo quyết định đã ghi) — lưu thẳng Nâng bậc; thẻ gửi Head Không nâng bậc / Vượt bậc, thẻ cũ không ghi cách = không nâng; ngoài thang; thu hồi; nhãn đã nói thu hồi thì không lặp', () => {
    const sid = moiEm();
    const x = xuLy(sid, [viPham(sid, -2)]);
    const m = mot('SELECT id, student_id, kind, status FROM discipline_measures WHERE id = ?', x.mid);
    assert(m.kind === 'report_1' && tt.quyetBac(m) === 'Nâng bậc', `lần đầu: ${m.kind} ${tt.quyetBac(m)}`); xoaNho();
    conn.exec('SAVEPOINT n187_1');
    const theoThe = (duLieu: object) => {
      conn.prepare(`INSERT INTO yeu_cau_duyet (loai, phan_loai, doi_tuong_loai, doi_tuong_id, hoc_vien_id, nguoi_xin, ly_do, trang_thai, tao_luc, du_lieu) VALUES ('y_thuc', 'nghiep_vu', 'discipline_measure', ?, ?, ?, 'thử', 'duyet', ?, ?)`)
        .run(x.mid, sid, gvcn.userId, `${TODAY}T00:00:00Z`, JSON.stringify(duLieu)); xoaNho();
      return tt.quyetBac(m);
    };
    const ra = [theoThe({ cach: 'khong_nang' }), theoThe({ cach: 'vuot' }), theoThe({ kind: 'report_1' }), tt.quyetBac({ ...m, kind: 'suspension' }), tt.quyetBac({ ...m, status: 'thu_hoi' })].join(' · ');
    conn.exec('ROLLBACK TO n187_1; RELEASE n187_1'); xoaNho();
    assert(ra === 'Không nâng bậc VP · Vượt bậc · Không nâng bậc VP · Ngoài thang · Thu hồi', ra);
    assert(tt.nhanCoQuyetBac('RP 1.1 đã thu hồi', { ...m, status: 'thu_hoi' }) === 'RP 1.1 đã thu hồi' && tt.nhanCoQuyetBac('RP 1.1', m) === 'RP 1.1 (Nâng bậc)', 'không lặp chữ thu hồi');
    xoaNho();
  });

  check('N187-2 · Mô tả: Đã thực hiện có "(Nâng bậc)" ở dòng Bậc; Trao đổi với PH · Lần xử lý bị trả lại một dòng (PR-C), chữ GVCN ở Mô tả việc chính; Xử lý vi phạm vẫn "(bậc kế)"', () => {
    const sid = moiEm();
    const a = viPham(sid, -3);
    const x = xuLy(sid, [a]);
    const dt = gv.xemGiaoViec(gvcn, 'da_thuc_hien', x.mid); xoaNho();
    assert(/^\*\*.+\*\* \(Nâng bậc\)$/.test(bac(dt.moTaTuDong)), `Đã thực hiện: ${bac(dt.moTaTuDong)}`);
    const kb = gv.xemGiaoViec(gvcn, 'bao_ph', x.bp); xoaNho();
    assert(kb.moTaTuDong === 'TVV báo PH các vi phạm của con, xử lý lần này: RP 1.1.' && kb.viecChinh.moTa === 'Nhắc nhở HV sau giờ học, HV hứa sửa', `Trao đổi với PH: ${kb.moTaTuDong} | ${kb.viecChinh.moTa}`);
    const r = tl.traLai(tvv, { measureId: x.mid, lyDo: 'Ghi rõ lần xử lý này gồm những vi phạm nào' }).id as number; xoaNho();
    const kt = gv.xemGiaoViec(gvcn, 'tra_lai', r); xoaNho();
    assert(kt.moTaTuDong === 'GVCN sửa lần xử lý bị trả lại, gửi lại TVV.', `trả lại cả lần: ${kt.moTaTuDong}`);
    const em2 = moiEm(); viPham(em2, -1);   // N384: HV khác, chưa có lần nào — vi phạm mới của HV này tự vào lần còn chờ TVV, không có việc Xử lý vi phạm
    const kx = gv.xemGiaoViec(gvcn, 'xu_ly', em2); xoaNho();
    assert(!kx.moTaTuDong || / \(bậc kế\)$/.test(bac(kx.moTaTuDong)), `Xử lý vi phạm: ${bac(kx.moTaTuDong)}`);
    /* ③ → N313: Mô tả lập sẵn không kể chữ GV — `chuGv` chỉ còn ghi chú GVCN người gõ (cũng là dòng Ghi chú GVCN); không có thì không. */
    assert(JSON.stringify(dt.chuGv) === JSON.stringify(['Nhắc nhở HV sau giờ học, HV hứa sửa']) && dt.moTaTuDong.endsWith('\n- **Ghi chú GVCN:** Nhắc nhở HV sau giờ học, HV hứa sửa'), `chuGv: ${JSON.stringify(dt.chuGv)} | ${dt.moTaTuDong}`);
    assert(kx.chuGv === undefined, `Xử lý vi phạm không chuGv: ${JSON.stringify(kx.chuGv)}`);
  });

  await checkAsync('N187-3 · nguồn dịch giao_viec_mo_ta: đọc đúng chữ web thấy (Mô tả đã lưu, không thì lập sẵn), giao_viec_mo_ta_chinh: Mô tả việc chính · người không đọc được việc → 403 · loại lạ → 400', async () => {
    const sid = moiEm();
    const x = xuLy(sid, [viPham(sid, -2)]);
    const doc = dich.NGUON_DICH.giao_viec_mo_ta.doc;
    const k = gv.xemGiaoViec(gvcn, 'da_thuc_hien', x.mid); xoaNho();
    const d1 = doc(gvcn, x.mid, 'da_thuc_hien', null); xoaNho();
    assert(d1.chu === k.moTaTuDong && d1.studentId === sid, `chữ: ${d1.chu}`);
    assert(ma(() => doc(gvKhac, x.mid, 'da_thuc_hien', null)) === 403, 'GV ngoài → 403');
    /* PR-C: Trao đổi với PH — Mô tả một dòng; chữ GVCN dịch ở ô Mô tả việc chính. */
    const bpView = gv.xemGiaoViec(P.admin, 'bao_ph', x.bp); xoaNho();
    const d2 = doc(P.admin, x.bp, 'bao_ph', null); xoaNho();
    const d3 = dich.NGUON_DICH.giao_viec_mo_ta_chinh.doc(P.admin, x.bp, 'bao_ph', null); xoaNho();
    assert(d2.chu === bpView.moTaTuDong && d3.chu === 'Nhắc nhở HV sau giờ học, HV hứa sửa', `bao_ph: ${d2.chu} | ${d3.chu}`);
    let loi = 0;
    try { await dich.dich(gvcn, { bang: 'giao_viec_mo_ta', cot: 'khong_co', id: x.mid, den: 'en' }); } catch (e: any) { loi = e.status; }
    assert(loi === 400, `loại lạ: ${loi}`);
    xoaNho();
  });

  check('N187-4 · web: trả lại cả lần sửa tại chỗ — PUT /discipline-measures/:id/lan kèm traLaiId + capNhatLuc, Hoàn tác lan/hoan-tac; bỏ link "Mở tab Ý thức của HV"', () => {
    const s = fs.readFileSync('web/src/modules/congViec/PanelTraLai.tsx', 'utf8');
    assert(s.includes('api.put(`/discipline-measures/${mid}/lan`') && s.includes('traLaiId: id, capNhatLuc: lan.capNhatLuc') && s.includes('/lan/hoan-tac')
      && !s.includes('Mở tab Ý thức của HV'), 'PanelTraLai');
  });
}
