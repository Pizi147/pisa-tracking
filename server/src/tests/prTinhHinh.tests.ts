/**
 * PHÉP KIỂM TINH-HINH (chủ SP 12/11, đặc tả `docs/superpowers/specs/2026-11-12-tinh-hinh-hoc-tap/dac-ta.md`):
 *  · "Chỉ nhắc nhở" ngoài luật 3 vi phạm / 2 tuần, bậc, việc, số vi phạm (N479: chỉ còn dòng cũ; đổi được thành vi phạm, không đổi ngược).
 *  · Khác mặc định (Không nâng · Vượt bậc · Ngoài thang) → QL duyệt; lần chờ KHÔNG sinh việc TVV (N1 sửa 12/11); duyệt / quá hạn tự chốt → sinh việc.
 *  · GV báo tình hình → việc TVV "Trao đổi với PH · Tình hình học tập"; TVV hỏi GVCN hạn 3 ngày → GVCN trả lời; quyền máy chủ.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { readFileSync } from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrTinhHinhTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nTINH-HINH · nhắc nhở · chọn cách xử lý + tự chốt · tình hình học tập GV ↔ TVV');

  const thu = async (fn: () => void | Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const th: any = await import('../yThuc/tinhHinh.ts');
  const { trangThaiYThuc } = await import('../yThuc/trangThai.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const require_board: any = await import('../yThuc/board.ts');
  const shared: any = await import('../../../shared/domain/index.ts');
  const att: any = await import('../platform/attachments.ts');
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const gvbm = P.w1Teacher; const gvcn = P.coreTeacher; const ql = P.mbManager;
  let dem = 0;
  const tvv = (() => {
    const uid = accounts.createAccount(P.admin, { email: `tinhhinh.tvv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-tinhhinh', fullName: 'TVV TINHHINH', roles: [{ role: 'consultant', branches: ['MB'] }] }).userId as number;
    return loadPrincipal(uid);
  })();
  const moiEm = (): number => {
    const ten = `TINHHINH HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `tinhhinh-${ten}` } as any);
    const st = conn.prepare('SELECT id FROM students WHERE full_name = ?').get(ten) as any;
    const cy = conn.prepare("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'").get(st.id) as any;
    boLichTuTao(conn, cy.id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, st.id);
    return st.id as number;
  };
  const ghi = (sid: number, ngay: number, chiNhac = false) =>
    viol.recordViolation(gvbm, { studentId: sid, category: 'homework', ten: `Không làm bài tập ${ngay}`, occurredOn: addDays(TODAY, -ngay), chiNhac }).violation.id as number;
  const em = (sid: number) => { xoaNho(); return trangThaiYThuc([sid]).get(sid)!; };
  const theYc = (mid: number) => hang(`SELECT * FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? ORDER BY id DESC`, mid)[0];
  const viecCuaXl = (mid: number) => hang('SELECT * FROM viec_bao_ph WHERE measure_id = ?', mid);
  const guiDx = (sid: number, kind: string, vIds: number[]) => {
    const nhap = xu.deXuat(gvcn, sid, { kind, violationIds: vIds, note: 'Lý do đề xuất đủ dài để gửi Head' });
    att.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });   // N146: nâng WL cần bằng chứng
    xu.guiDeXuat(gvcn, nhap.id);
    return nhap.id as number;
  };

  await checkAsync('TH-1 · 3 nhắc nhở trong 2 tuần: không bắt buộc, không vào trạng thái / việc; 3 vi phạm thì có', () => thu(() => {
    const sid = moiEm();
    for (const d of [1, 2, 3]) ghi(sid, d, true);
    const e = em(sid);
    assert(e.soBatBuoc === 0 && e.soMoi === 0 && e.dsViPham.length === 0 && e.nhom === null, JSON.stringify({ bb: e.soBatBuoc, moi: e.soMoi, n: e.dsViPham.length }));
    const v = viol.violationsOfStudents([sid]);
    assert(v.length === 3 && v.every((x: any) => x.chiNhac && x.nhanTrangThai === 'Nhắc nhở' && !x.han), 'dòng thời gian vẫn có nhắc nhở');
    const sid2 = moiEm();
    for (const d of [1, 2, 3]) ghi(sid2, d);
    assert(em(sid2).soBatBuoc === 3, 'vi phạm thường vẫn bắt buộc');
  }));

  await checkAsync('TH-2 · Đổi Nhắc nhở → Vi phạm tính luật lại; vi phạm không đổi thành nhắc nhở được (N479)', () => thu(() => {
    const sid = moiEm();
    const ids = [1, 2, 3].map((d) => ghi(sid, d, true));
    viol.editViolation(gvcn, ids[0], { chiNhac: false }); viol.editViolation(gvcn, ids[1], { chiNhac: false }); viol.editViolation(gvcn, ids[2], { chiNhac: false });
    assert(em(sid).soBatBuoc === 3, 'đổi lại vi phạm → bắt buộc');
    xu.xacNhanXuLy(gvcn, sid, { violationIds: ids, performedOn: TODAY, note: 'Đã đưa RP 1.1 cho HV' });
    let loi = '';
    try { viol.editViolation(gvcn, ids[0], { chiNhac: true }); } catch (e: any) { loi = e.message; }
    assert(/Đã bỏ "Chỉ nhắc nhở"/.test(loi), loi);
  }));

  await checkAsync('TH-3 · Vượt bậc (bậc 0 → WL1) gửi QL: chưa sinh việc TVV; Duyệt → sinh việc, thẻ ghi "Vượt bậc"', () => thu(() => {
    const sid = moiEm();
    const mid = guiDx(sid, 'wl_1', [ghi(sid, 1)]);
    assert(viecCuaXl(mid).length === 0, 'chờ QL: chưa có việc TVV');
    assert(JSON.parse(theYc(mid).du_lieu).cach === 'vuot', theYc(mid).du_lieu);
    yc.duyetYeuCau(ql, theYc(mid).id);
    const v = viecCuaXl(mid);
    assert(v.length === 1 && v[0].trang_thai === 'mo', 'duyệt → việc TVV');
    assert(hang('SELECT status FROM discipline_measures WHERE id = ?', mid)[0].status === 'done', 'N278 ②: duyệt = xong');
  }));

  await checkAsync('TH-4 · Quá hạn 5 ngày QL chưa duyệt → tự chốt theo GVCN (tu_dong), sinh việc TVV một lần; quét lại không sinh thêm', () => thu(() => {
    const sid = moiEm();
    const mid = guiDx(sid, 'wl_1', [ghi(sid, 1)]);
    const han = theYc(mid).han_duyet as string;
    xu.quetYThucHetHan(conn, han);
    assert(theYc(mid).trang_thai === 'cho', 'đúng ngày hạn: chưa chốt');
    assert(xu.quetYThucHetHan(conn, addDays(han, 1)) >= 1, 'sau hạn: chốt');
    const y = theYc(mid);
    assert(y.trang_thai === 'tu_dong' && /giữ quyết định GVCN/.test(y.ly_do_dong), JSON.stringify(y));
    assert(viecCuaXl(mid).length === 1 && hang('SELECT status FROM discipline_measures WHERE id = ?', mid)[0].status === 'done', 'chốt → xong + việc');
    xu.quetYThucHetHan(conn, addDays(han, 2));
    assert(viecCuaXl(mid).length === 1 && theYc(mid).trang_thai === 'tu_dong', 'quét lại không đổi');
  }));

  await checkAsync('TH-5 · Từ chối khác mặc định: không việc TVV; mặc định (Nâng 1 bậc) vẫn sinh việc ngay', () => thu(() => {
    const sid = moiEm();
    const mid = guiDx(sid, 'wl_1', [ghi(sid, 1)]);
    yc.tuChoiYeuCau(ql, theYc(mid).id, 'Chưa đủ căn cứ vượt bậc');
    assert(viecCuaXl(mid).length === 0, 'từ chối: không việc');
    const sid2 = moiEm();
    const x = xu.xacNhanXuLy(gvcn, sid2, { violationIds: [ghi(sid2, 1)], performedOn: TODAY, note: 'Đã đưa RP 1.1 cho HV' });
    assert(viecCuaXl(x.id).length === 1, 'mặc định: việc TVV ngay');
  }));

  await checkAsync('TH-6 · GV báo tình hình → việc TVV "Trao đổi với PH · Tình hình học tập"; TVV ghi Đã báo PH → xong, về GV; Rút sau khi có kết quả → 400', () => thu(() => {
    const sid = moiEm();
    const { ids: [id] } = th.guiTinhHinh(gvbm, { chieu: 'gv_tvv', studentIds: [sid], noiDung: 'HV nghỉ 3 buổi Writing, bài W2 tụt' });
    xoaNho();
    const viec = ((myWork(tvv, {}) as any).items as any[]).find((x) => x.studentId === sid && x.group === 'bao_ph_yt');
    assert(viec && /Tình hình học tập/.test(viec.tieuDe), JSON.stringify(viec));
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [viec.viecId], ketQua: 'da_bao', ghiChu: 'Đã báo mẹ, mẹ nhắc HV đi học đủ' });
    const v = th.tinhHinhCuaEm(gvbm, [sid])[0];
    assert(v.trangThai === 'xong' && v.baoPh.lan.ketQua === 'da_bao' && /mẹ nhắc/.test(v.baoPh.lan.noiDung), JSON.stringify(v));
    let loi = '';
    try { th.rutTinhHinh(gvbm, id); } catch (e: any) { loi = e.message; }
    assert(/kết quả/.test(loi), loi);
  }));

  await checkAsync('TH-7 · Rút khi chưa có kết quả → việc TVV "Đã bỏ"; Hoàn tác ngay sau gửi → xoá hẳn', () => thu(() => {
    const sid = moiEm();
    const { ids: [a] } = th.guiTinhHinh(gvbm, { chieu: 'gv_tvv', studentIds: [sid], noiDung: 'HV tiến bộ rõ ở Speaking' });
    th.rutTinhHinh(gvbm, a);
    assert(hang('SELECT trang_thai FROM viec_bao_ph WHERE tinh_hinh_id = ?', a)[0].trang_thai === 'bo', 'rút → bỏ việc');
    const { ids: [b] } = th.guiTinhHinh(gvbm, { chieu: 'gv_tvv', studentIds: [sid], noiDung: 'Gửi nhầm HV, hoàn tác ngay' });
    assert(th.rutTinhHinh(gvbm, b, { hoanTac: true }).xoa === true, 'hoàn tác');
    assert(!hang('SELECT 1 FROM tinh_hinh_hoc_tap WHERE id = ?', b).length && !hang('SELECT 1 FROM viec_bao_ph WHERE tinh_hinh_id = ?', b).length, 'xoá hẳn');
  }));

  await checkAsync('TH-7b (S4 đề xuất 10) · Rút rồi Hoàn tác → về chờ, việc TVV mở lại, có nhật ký; người khác / đã quá 2 phút → 400; web rút thẳng không window.confirm', () => thu(() => {
    const sid = moiEm();
    const { ids: [a] } = th.guiTinhHinh(gvbm, { chieu: 'gv_tvv', studentIds: [sid], noiDung: 'HV vắng 2 buổi Reading liền' });
    th.rutTinhHinh(gvbm, a);
    let loi = '';
    try { th.boRutTinhHinh(tvv, a); } catch (e: any) { loi = e.message; }
    assert(/Không hoàn tác được/.test(loi), `người khác: ${loi}`);
    th.boRutTinhHinh(gvbm, a);
    assert(hang('SELECT trang_thai, rut_boi FROM tinh_hinh_hoc_tap WHERE id = ?', a)[0].trang_thai === 'mo' && hang('SELECT rut_boi FROM tinh_hinh_hoc_tap WHERE id = ?', a)[0].rut_boi === null, 'về chờ');
    const bpv = hang('SELECT trang_thai, bo_ly_do FROM viec_bao_ph WHERE tinh_hinh_id = ?', a)[0];
    assert(bpv.trang_thai === 'mo' && bpv.bo_ly_do === null, `việc TVV mở lại: ${JSON.stringify(bpv)}`);
    assert(th.tinhHinhCuaEm(gvbm, [sid])[0].trangThai === 'mo', 'xem lại: chờ');
    assert(hang(`SELECT 1 FROM audit_logs WHERE action = 'tinh_hinh.bo_rut' AND entity_id = ?`, a).length === 1, 'nhật ký');
    th.rutTinhHinh(gvbm, a);
    conn.prepare(`UPDATE tinh_hinh_hoc_tap SET rut_luc = '2020-01-01T00:00:00.000Z' WHERE id = ?`).run(a);
    loi = '';
    try { th.boRutTinhHinh(gvbm, a); } catch (e: any) { loi = e.message; }
    assert(/Không hoàn tác được/.test(loi), `quá 2 phút: ${loi}`);
    for (const f of ['ClassYThucCard.tsx', 'StudentYThucSection.tsx']) {
      const s = readFileSync(`web/src/modules/yThuc/${f}`, 'utf8');
      assert(!s.includes('Rút tình hình này?') && s.includes('/rut/hoan-tac'), f);
    }
  }));

  await checkAsync('TH-9 · Mốc dưới tên HV (bảng lớp) = thang của HV (hồ sơ HV) — cùng một hàm; HV đã xử lý, không còn việc chờ vẫn có mốc', () => thu(() => {
    const board: any = require_board;
    const sid = moiEm();
    xu.xacNhanXuLy(gvcn, sid, { violationIds: [ghi(sid, 1)], performedOn: TODAY, note: 'Đã đưa RP 1.1 cho HV' });
    xoaNho();
    const lop = board.bangYThucLop(gvcn, classId('MB FT 101'));
    const e = lop.emLop.find((x: any) => x.studentId === sid);
    const hv = xu.yThucHocVien(gvcn, sid);
    assert(e && e.bac === hv.bac && e.bac === 1 && e.bacNhan === hv.bacNhan, JSON.stringify({ e, bac: hv.bac }));
    const { nhanMocViPham } = shared;
    /* N126 ③ (chủ SP 02/12, thay GD-4d): nhãn bậc NGẮN ở mọi chỗ trên web — RP1 · RP2 · WL1 · RP4+M · RP5 · WL2 · RP7. */
    assert(nhanMocViPham(1) === 'RP 1.1' && nhanMocViPham(3) === 'WL1' && nhanMocViPham(4) === 'RP 2.1 + M' && nhanMocViPham(0) === null,
      [1, 3, 4].map((b) => nhanMocViPham(b)).join(' | '));
    /* N126 ③: chữ ngoài tên bậc giữ; bản Anh "Report 4 + Meeting CX/BD" cũng ngắn; `bacDu` (nơi quyết) nay cũng ngắn — văn bản PH đọc dùng nhãn máy chủ, không qua hàm này. */
    const { bacNgan, bacDu } = shared;
    assert(bacNgan('Đã xử lý · Report 1') === 'Đã xử lý · RP 1.1' && bacNgan('Report 4 + Meeting CX/GĐCN') === 'RP 2.1 + M' && bacNgan('Report 4 + Meeting CX/BD') === 'RP 2.1 + M'
      && bacNgan('WL 2') === 'WL2' && bacNgan('Report 12') === 'RP 3.6' && bacDu('Bậc kế WL 1') === 'Bậc kế WL1' && bacDu('Report 7') === 'RP\u00A03.1' && bacNgan(bacNgan('Report 2')) === 'RP 1.2',
      `${bacNgan('Report 4 + Meeting CX/GĐCN')} | ${bacDu('Bậc kế WL 1')}`);
    for (const x of lop.emLop) assert(x.bac === xu.yThucHocVien(gvcn, x.studentId).bac, `HV ${x.studentId}`);
  }));

  await checkAsync('TH-8 · TVV hỏi GVCN: hạn 3 ngày, việc GVCN; hỏi trùng → 409; GVBM không trả lời được; GVCN trả lời → TVV đọc; TVV không gửi chiều GV', () => thu(() => {
    const sid = moiEm();
    const { ids: [id] } = th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [sid], noiDung: 'PH hỏi HV có theo kịp Writing không' });
    assert(hang('SELECT han FROM tinh_hinh_hoc_tap WHERE id = ?', id)[0].han === addDays(TODAY, 2), 'hạn = hỏi + 2');
    xoaNho();
    assert(((myWork(gvcn, {}) as any).items as any[]).some((x) => x.key === `yt_hoi_tinh_hinh:${id}` && x.mine), 'việc GVCN');
    let loi = '';
    try { th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [sid], noiDung: 'Hỏi lần nữa cho chắc nhé' }); } catch (e: any) { loi = String(e.status ?? e.message); }
    assert(/409|đang hỏi/.test(loi), loi);
    let cam = false;
    try { th.traLoiTinhHinh(gvbm, id, { traLoi: 'GVBM trả lời thay' }); } catch { cam = true; }
    assert(cam, 'GVBM không trả lời');
    th.traLoiTinhHinh(gvcn, id, { traLoi: 'Cô Writing nói HV theo kịp, cần thêm Task 2' });
    const v = th.tinhHinhCuaEm(tvv, [sid])[0];
    assert(v.trangThai === 'mo' && v.buoc === 'bao_ph' && /Task 2/.test(v.traLoi), JSON.stringify(v));   // Đợt 42e (N494 mục 6 ⑩): trả lời xong là tới bước TVV báo PH
    let camTvv = false;
    try { th.guiTinhHinh(tvv, { chieu: 'gv_tvv', studentIds: [sid], noiDung: 'TVV gửi chiều GV thử' }); } catch { camTvv = true; }
    assert(camTvv, 'TVV không có quyền chiều gv_tvv');
  }));

  await checkAsync('TH-11 (F05 audit 13/11) · gửi → Rút → gửi lại cùng chữ trong 2 phút: bản MỚI đang mở + việc mới; gửi lại khi chưa rút vẫn trả bản cũ; cả hai chiều + lô', () => thu(() => {
    const [s1, s2] = [moiEm(), moiEm()];
    const A = 'HV nghỉ 2 buổi Reading liên tiếp';
    const { ids: [a1, a2] } = th.guiTinhHinh(gvbm, { chieu: 'gv_tvv', studentIds: [s1, s2], noiDung: A });
    const { ids: lai } = th.guiTinhHinh(gvbm, { chieu: 'gv_tvv', studentIds: [s1, s2], noiDung: A });
    assert(JSON.stringify(lai) === JSON.stringify([a1, a2]), `bấm đôi / thử lại: ${JSON.stringify(lai)}`);
    th.rutTinhHinh(gvbm, a1);
    const { ids: [b1, b2] } = th.guiTinhHinh(gvbm, { chieu: 'gv_tvv', studentIds: [s1, s2], noiDung: A });
    assert(b1 !== a1 && b2 === a2, `sau Rút HV 1: ${JSON.stringify({ a1, b1, a2, b2 })}`);
    assert(hang('SELECT trang_thai FROM tinh_hinh_hoc_tap WHERE id = ?', b1)[0].trang_thai === 'mo', 'bản mới đang mở');
    assert(hang("SELECT 1 FROM viec_bao_ph WHERE tinh_hinh_id = ? AND trang_thai = 'mo'", b1).length === 1, 'việc TVV mới');
    assert(hang('SELECT trang_thai FROM tinh_hinh_hoc_tap WHERE id = ?', a1)[0].trang_thai === 'rut', 'bản rút giữ lịch sử');
    const Q = 'PH hỏi HV có theo kịp Listening không';
    const { ids: [q1] } = th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [s1], noiDung: Q });
    th.rutTinhHinh(tvv, q1);
    const { ids: [q2] } = th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [s1], noiDung: Q });
    assert(q2 !== q1 && hang('SELECT trang_thai FROM tinh_hinh_hoc_tap WHERE id = ?', q2)[0].trang_thai === 'mo', `tvv_gvcn: ${q1} → ${q2}`);
    xoaNho();
    assert(((myWork(gvcn, {}) as any).items as any[]).some((x) => x.key === `yt_hoi_tinh_hinh:${q2}`), 'việc GVCN cho câu hỏi lại');
    th.traLoiTinhHinh(gvcn, q2, { traLoi: 'HV theo kịp, cần luyện thêm Part 3' });
    const { ids: [q3] } = th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [s1], noiDung: Q });
    assert(q3 === q2, `thử lại sau khi GVCN đã trả lời: không sinh câu thứ hai (${q2} → ${q3})`);
  }));

  const fs = await import('node:fs');
  const doc = (p: string) => fs.readFileSync(new URL(`../../../../${p}`, import.meta.url), 'utf8');
  await checkAsync('TH-12 (F04) · Hoàn tác lô đọc kết quả từng HV: 3 HV, 1 lỗi → "2/3" + tên HV chưa rút; hộp dùng hàm này', async () => {
    const lo: any = await import('../../../web/src/modules/yThuc/hoanTacLo.ts');
    const daGui: string[] = [];
    const post = async (u: string) => { daGui.push(u); if (u.includes('/2/')) throw new Error('Đã có kết quả — không rút được.'); return {}; };
    const kq = await lo.hoanTacLo([{ id: 1, ten: 'An' }, { id: 2, ten: 'Bình' }, { id: 3, ten: 'Chi' }], post);
    assert(kq.xong === 2 && kq.tong === 3 && kq.loi.length === 1 && kq.loi[0].ten === 'Bình' && /kết quả/.test(kq.loi[0].loi), JSON.stringify(kq));
    assert(daGui.length === 3 && daGui.every((u) => /\/rut$/.test(u)), JSON.stringify(daGui));
    const s = doc('web/src/modules/yThuc/TinhHinh.tsx');
    assert(/hoanTacLo\(/.test(s) && !/Promise\.allSettled/.test(s), 'HopTinhHinh còn Promise.allSettled bỏ kết quả');
  });

  check('N126 ⑪ · một việc không ghi hai lần cùng một chữ ("Tình hình học  Tình hình học tập"); "vào {tuần}" không cụt', () => {
    const chu = (it: any) => shared.chuDuTen(shared.tenViecDu({ key: 'x:1', studentName: 'Lê An', ...it }));
    assert(chu({ group: 'yt_hoi_tinh_hinh', tieuDe: 'Tình hình học tập · Lê An', contextLabel: 'Tình hình học tập' }) === 'Tình hình học tập', 'tình hình học tập');
    assert(chu({ group: 'meeting_xep_lich', tieuDe: 'Xếp lịch meeting CX/GĐCN · Lê An', phu: 'MT2' }) === 'Xếp lịch meeting với HV · SOS · MT2', 'xếp lịch meeting');
    const s = doc('web/src/modules/congViec/DanhSachViec.tsx');
    /* ⑪ (rà 10 vai × mọi nhóm): "vào W4 SEP" không bị tách tuần thành mẩu cụt "vào" (dòng Nhận thông tin · Chuyển lớp). */
    assert(s.includes('const vao = /^(?:vào|từ|from) (W[1-5] [A-Z]{3}(?: \\d{4})?(?:, W[1-5]'), 'xepTin tách "vào {tuần}" thành mẩu cụt / lặp tuần');
  });

  check('N126 ⑱ · không nút / icon gọi PH ở khối Trao đổi với PH (panel TVV, bảng phối hợp): số PH là chữ, không `tel:`, không 📞', () => {
    for (const f of ['web/src/modules/congViec/PanelBaoPhTvv.tsx', 'web/src/modules/yThuc/BangPhoiHop.tsx']) {
      const s = doc(f);
      assert(!/href=\{`tel:/.test(s) && !s.includes('📞'), `${f} còn nút gọi PH`);
    }
  });

  check('N126 ④ · panel Xử lý: không chữ "ghi" cạnh tên người ghi; không nhãn "Quá hạn" lặp từng dòng vi phạm (hạn ở đầu panel)', () => {
    for (const f of ['web/src/modules/yThuc/XacNhanXuLyPanel.tsx', 'web/src/modules/yThuc/KhoiDuyetYThuc.tsx']) {
      const s = doc(f);
      assert(!s.includes("t('{ten} ghi'") && !s.includes("t('ghi')"), `${f} còn chữ "ghi"`);
    }
    /* Vi phạm bộ B (mockup v35): dòng chỉ còn nhãn nhỏ (bắt buộc · → Lịch sử · đã trả lại), không NhanViPham trạng thái. */
    assert(!/<NhanViPham|t\('Quá hạn'\)/.test(doc('web/src/modules/yThuc/XacNhanXuLyPanel.tsx')), 'dòng vi phạm còn nhãn Quá hạn');
    /* N278 ② (PR-70): tuyến dự kiến trong panel không còn bước "Thực hiện xử lý" sau Head duyệt (thay N112 / bảng lệch #14). */
    assert(!doc('web/src/modules/yThuc/XacNhanXuLyPanel.tsx').includes("t('Thực hiện xử lý')"), 'còn bước Thực hiện xử lý');
  });

  check('TH-13 (F03) · đang gửi: ô chữ khoá (readOnly) ở hộp + panel; panel "Đã trả lời" hiện chữ ĐÃ GỬI, không phải chữ đang có; Đóng khi đang gửi không đóng', () => {
    const s = doc('web/src/modules/yThuc/TinhHinh.tsx');
    assert(/readOnly=\{luu\}/.test(s), 'hộp: ô chữ chưa khoá khi đang gửi');
    const panel = s.slice(s.indexOf('export function PanelHoiTinhHinh'));
    /* PR-C (N293): panel GVCN = thân chung — câu trả lời là ô Kết quả chung (khoá khi đang lưu, xem thì vẽ chữ máy chủ, Đóng khi còn chữ chưa lưu thì hỏi). */
    const oc = doc('web/src/modules/congViec/KhoiGiaoViec.tsx');
    assert(/<ThanViec gv=\{gv\}/.test(panel) && !/<textarea|<OSoan/.test(panel), 'panel: ô nhập riêng ngoài thân chung');
    assert(/readOnly=\{tt\?\.k === 'dang'\}/.test(oc) && /const hien = chu \|\| \(macDinh \? dichCauMay\(macDinh\) : null\) \|\| null;/.test(oc) && /useBaoDangSua\(\(sua && doi\)/.test(oc), 'ô Kết quả chung: khoá khi đang lưu, vẽ chữ đã lưu, Đóng thì hỏi');
    assert(/const ngoai = \(\) => \{ if \(luu\) return;/.test(s), 'hộp: Đóng / Esc khi đang gửi');
  });

  check('TH-14 (F06) · Sửa kết quả PA cũ: đổi ô → báo panel ngoài hỏi "Bỏ chữ?"; chưa đổi → không hỏi (so với giá trị lúc mở)', () => {
    const s = doc('web/src/modules/cases/CapNhatTuan.tsx');
    assert(/useBaoDangSua\(daSua\)/.test(s) && !/useBaoDangSua\(!sua && daSua\)/.test(s), 'nhánh Sửa bị loại khỏi useBaoDangSua');
    assert(/const daSua = sua \? chupSua !== gocSua/.test(s), 'daSua của Sửa phải so với giá trị lúc mở');
  });

  await checkAsync('TH-10 · N138 Mô tả xử lý ≤ trần kỹ thuật 10 000: quá → 400 không lưu; 2 000 lưu được', () => thu(() => {
    const sid = moiEm();
    const v1 = ghi(sid, 1);
    let ma = 0;
    try { xu.xacNhanXuLy(gvcn, sid, { violationIds: [v1], performedOn: TODAY, note: 'x'.repeat(10_001) }); } catch (e: any) { ma = e.status; }
    assert(ma === 400 && !hang('SELECT id FROM discipline_measures WHERE student_id = ?', sid).length, `ma=${ma}`);
    xu.xacNhanXuLy(gvcn, sid, { violationIds: [v1], performedOn: TODAY, note: 'x'.repeat(2000) });
    assert(hang('SELECT id FROM discipline_measures WHERE student_id = ?', sid).length === 1, 'lưu 2 000');
  }));
}
