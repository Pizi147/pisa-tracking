/**
 * PR-70 (N278 ② ③, kế hoạch `docs/superpowers/specs/2026-12-18-crm-ra-soat/ke-hoach.md` 4.1b · 4.2 · 4.3, chủ SP 18/12 tối): vi phạm sau Head duyệt chỉ còn việc TVV —
 * Head duyệt = lần xử lý xong ngay (không việc "Thực hiện xử lý", không "Cùng lúc") · không cần duyệt thì không bước Head · Mô tả việc TVV theo GVCN ·
 * TVV Trả lại được cả khi Báo PH đã xong (Q2) + Hoàn tác · migrate bù lần `da_duyet`. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { emailThu } from '../seed/emailThu.ts';
import { migratePrN278z } from '../migrate/prN278z.ts';

export async function runPrN278zTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const attachments: any = await import('../platform/attachments.ts');
  const { myWork } = await import('../worklist/mywork.ts') as any;
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  console.log('\nPR-70 · N278 ② ③: sau Head duyệt chỉ việc TVV · Mô tả GVCN · Trả lại khi đã xong');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const gvcn = P.coreTeacher;
  let seq = 0;
  /** Em mới ở MB FT 101 (TVV chi nhánh MB) + một vi phạm. */
  const emMoi = () => {
    seq += 1;
    const ten = `N278z ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n278z-${ten}` } as any);
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    const tvv = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).id as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid);
    const vp = viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten: 'Không làm bài N278z', occurredOn: addDays(TODAY, -1) }).violation.id as number;
    return { sid, vp, tvv: loadPrincipal(tvv) };
  };
  /** Cần Head duyệt (khác mặc định): gửi đề xuất `kind` rồi Head duyệt (hoặc trả về khi `duyet` false). */
  const deXuatDuyet = (kind: string, note: string, duyet = true) => {
    const e = emMoi();
    const nhap = xu.deXuat(gvcn, e.sid, { kind, violationIds: [e.vp], note });
    attachments.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id);
    if (duyet) yc.duyetYeuCau(P.mbManager, one(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'`, nhap.id).id);
    xoaNho();
    return { ...e, mid: nhap.id as number };
  };
  const khoa = (p: any, mid: number) => { xoaNho(); const x = tuyen.dungTuyen(p, { loai: 'vi_pham', khoa: String(mid) }); xoaNho(); return x; };
  const viecBp = (mid: number) => one(`SELECT id, trang_thai FROM viec_bao_ph WHERE measure_id = ?`, mid);
  const kiemSauDuyet = (x: { sid: number; mid: number; tvv: any }, ten: string) => {
    const m = one('SELECT status, performed_on, quyet_luc FROM discipline_measures WHERE id = ?', x.mid);
    assert(m.status === 'done' && m.performed_on === TODAY && String(m.quyet_luc).slice(0, 10) === TODAY, `${ten}: Head duyệt = xong ngay, ngày thực hiện = ngày duyệt: ${JSON.stringify(m)}`);
    assert(viecBp(x.mid)?.trang_thai === 'mo', `${ten}: TVV có việc Trao đổi với PH`);
    const t1 = khoa(gvcn, x.mid);
    const ks = t1.buoc.map((b: any) => b.khoa);
    assert(!ks.includes('thuc_hien') && JSON.stringify(ks.slice(0, 4)) === JSON.stringify(['ghi', 'xu_ly', 'duyet', 'bao_ph']), `${ten}: tuyến GV ghi → GVCN → Head duyệt → TVV: ${ks}`);
    assert(!t1.buoc.some((b: any) => b.cungLuc), `${ten}: không nhóm Cùng lúc`);
    xoaNho();
    const viec = (myWork(gvcn, {}) as any).items as any[];
    assert(!viec.some((it) => it.key === `yt_thuc_hien:${x.mid}` || it.group === 'yt_thuc_hien' && it.studentId === x.sid), `${ten}: GVCN không có việc Thực hiện xử lý`);
    const tin = conn.prepare(`SELECT kind FROM notifications WHERE entity_type = 'discipline_measure' AND entity_id = ? AND user_id = ?`).all(x.mid, gvcn.userId) as any[];
    assert(!tin.some((n) => n.kind === 'yt_da_duyet') && tin.some((n) => n.kind === 'discipline_de_biet'), `${ten}: GVCN chỉ nhận tin Để biết: ${JSON.stringify(tin)}`);
  };

  check('N278z-1 · 4.3 (Q1): Head duyệt WL3 / Không nâng / Meeting CX → lần xử lý xong ngay, chỉ sinh việc TVV; tuyến 4 bước không Cùng lúc; GVCN không việc · không chuông Cần làm', thu(() => {
    kiemSauDuyet(deXuatDuyet('wl_3', 'HV vi phạm nhiều lần, cần Head quyết'), 'WL3');
    kiemSauDuyet(deXuatDuyet('meeting_cx', 'Mời PH lên họp với CX để trao đổi'), 'Meeting CX');
  }));

  check('N278z-2 · 4.3: Head quá 5 ngày chưa duyệt → tự chốt theo GVCN cũng xong ngay (không `da_duyet`)', thu(() => {
    const x = deXuatDuyet('wl_3', 'HV vi phạm nhiều lần, cần Head quyết', false);
    conn.prepare(`UPDATE yeu_cau_duyet SET han_duyet = ? WHERE loai = 'y_thuc' AND doi_tuong_id = ?`).run(addDays(TODAY, -1), x.mid);
    xu.quetYThucHetHan(conn, TODAY);
    xoaNho();
    kiemSauDuyet(x, 'tự chốt');
  }));

  check('N278z-3 · chủ SP "không cần duyệt thì đừng thêm phần duyệt": xử lý đúng bậc kế → tuyến GV ghi → GVCN → TVV, không bước / chữ Head ở đâu', thu(() => {
    const e = emMoi();
    const m = xu.xacNhanXuLy(gvcn, e.sid, { violationIds: [e.vp], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học' });
    const t1 = khoa(gvcn, m.id);
    const ks = t1.buoc.map((b: any) => b.khoa);
    assert(JSON.stringify(ks) === JSON.stringify(['ghi', 'xu_ly', 'bao_ph']), `bước: ${ks}`);
    assert(!t1.buoc.some((b: any) => /Head|duyệt/.test(`${b.ten} ${b.chiTiet ?? ''}`)), 'không chữ Head / duyệt');
    assert(!one(`SELECT 1 x FROM yeu_cau_duyet WHERE doi_tuong_loai = 'discipline_measure' AND doi_tuong_id = ?`, m.id), 'không thẻ Chờ duyệt');
  }));

  check('N278z-4 · 4.2: Mô tả việc chính ở việc TVV = mô tả GVCN sửa ở việc chính › ghi chú / lý do GVCN › câu lập sẵn; Mô tả việc con một dòng (PR-C)', thu(() => {
    const md = (x: { mid: number; tvv: any }) => {
      xoaNho();
      const id = viecBp(x.mid).id;
      const g = gv.xemGiaoViec(x.tvv, 'bao_ph', id);
      assert(/^TVV trao đổi với PH về 1 vi phạm, xử lý \S.*\.$/.test(g.moTaTuDong), `Mô tả việc con: ${g.moTaTuDong}`);
      return g.viecChinh.moTa as string;
    };
    /* (2) lý do GVCN (đề xuất "Không nâng" / WL3 có lý do riêng). */
    const x = deXuatDuyet('wl_3', 'GVCN đã gặp HV và PH, HV hứa sửa');
    const m2 = md(x);
    assert(m2 === 'GVCN đã gặp HV và PH, HV hứa sửa', `(2): ${m2}`);
    /* (1) GVCN sửa Mô tả ở việc chính Xử lý vi phạm (việc đã xong) → thắng ghi chú. */
    xoaNho();
    gv.suaMoTa(gvcn, 'xu_ly', x.sid, { moTa: 'Mô tả GVCN sửa: báo PH về việc không làm bài 3 buổi', moTaCu: 'GVCN đã gặp HV và PH, HV hứa sửa' });
    const m1 = md(x);
    assert(m1 === 'Mô tả GVCN sửa: báo PH về việc không làm bài 3 buổi', `(1): ${m1}`);
    /* (3) Mô tả trống → máy tự ghi "**bậc** · vi phạm" → câu lập sẵn, không dòng "Ghi chú GVCN" lặp. */
    const e = emMoi();
    const m = xu.xacNhanXuLy(gvcn, e.sid, { violationIds: [e.vp], performedOn: TODAY, performerName: null, note: '' });
    const m3 = md({ mid: m.id, tvv: e.tvv });
    assert(/^\*\*RP 1\.1\*\* · 1 vi phạm · \d\d\/\d\d\n- \*\*GVCN:\*\* xử lý vi phạm với HV\.\n- \*\*TVV:\*\* trao đổi với PH\.$/.test(m3) && !/Ghi chú GVCN/.test(m3), `(3): ${m3}`);   // N313 ①: câu lập sẵn; N509: + dòng từng vai
  }));

  check('N278z-5 · 4.1b (Q2): TVV Trả lại được cả khi Báo PH đã xong → Báo PH mở lại chờ GVCN sửa; Hoàn tác / Rút → về đã xong', thu(() => {
    const e = emMoi();
    const m = xu.xacNhanXuLy(gvcn, e.sid, { violationIds: [e.vp], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học' });
    const id = viecBp(m.id).id;
    xoaNho();
    bp.ghiKetQuaBaoPh(e.tvv, { viecIds: [id], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã báo mẹ HV qua điện thoại.' });
    assert(viecBp(m.id).trang_thai === 'xong', 'Báo PH đã xong');
    xoaNho();
    assert(bp.xemViecBaoPh(e.tvv, id).coTheTraLai === true, 'panel: nút Trả lại hiện khi đã xong');
    xoaNho();
    const r = tl.traLai(e.tvv, { measureId: m.id, lyDo: 'Ngày xử lý chưa đúng, nhờ GVCN xem lại' });
    assert(viecBp(m.id).trang_thai === 'mo', 'Trả lại → Báo PH mở lại');
    xoaNho();
    tl.hoanTacTraLai(e.tvv, r.id);
    assert(viecBp(m.id).trang_thai === 'xong', 'Hoàn tác → Báo PH về đã xong');
    xoaNho();
    const r2 = tl.traLai(e.tvv, { measureId: m.id, lyDo: 'Ngày xử lý chưa đúng, nhờ GVCN xem lại' });
    assert(viecBp(m.id).trang_thai === 'mo', 'trả lại lần hai → mở lại');
    xoaNho();
    tl.rutTraLai(e.tvv, r2.id);
    assert(viecBp(m.id).trang_thai === 'xong', 'Rút (bấm thử 19/12) → Báo PH về đã xong, không kẹt "đang làm"');
  }));

  check('N278z-6 · migrate bù (K22): lần `da_duyet` → `done` (ngày thực hiện = ngày duyệt), việc TVV giữ; chạy lại không đổi gì', thu(() => {
    const x = deXuatDuyet('wl_3', 'HV vi phạm nhiều lần, cần Head quyết');
    conn.prepare(`UPDATE discipline_measures SET status = 'da_duyet', performed_on = NULL, performed_by = NULL WHERE id = ?`).run(x.mid);
    const ra: string[] = [];
    migratePrN278z(conn, ra);
    const m = one('SELECT status, performed_on FROM discipline_measures WHERE id = ?', x.mid);
    assert(m.status === 'done' && m.performed_on === TODAY, JSON.stringify(m));
    assert(viecBp(x.mid)?.trang_thai === 'mo', 'việc TVV giữ');
    const ra2: string[] = [];
    migratePrN278z(conn, ra2);
    assert(!ra2.length, `chạy lại: ${ra2}`);
  }));
}
