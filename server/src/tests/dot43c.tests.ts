/**
 * ĐỢT 43c (`docs/superpowers/specs/2026-12-26-sau-v75/42e-khung-viec-vua-sinh.md` Việc 8 đến 13, N494 mục 8 ②, N499 ⑧): chuyển lớp, đổi GV, sự kiện HV, cuối khoá, tạo lớp, duyệt
 * trả việc chính vừa giao (`viecSinh`) để web mở khung ngay; kỳ vọng, đợt báo cáo, đổi người xếp lịch, điểm ra SOS chỉ có "Xem việc".
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runDot43cTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: any; classId: any }) {
  const { checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 43c — khung việc vừa giao: việc chính của chuyển lớp, đổi GV, sự kiện HV, duyệt');
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const tc: any = await import('../worklist/tuyenChinh.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { xoaNho, soCauSql, chayTrongRequest, datNguoiLam, ghiVuaSinh, layVuaSinh } = await import('../platform/nguCanhRequest.ts') as any;
  const { TRAN_VIEC_CHINH_SINH } = await import('./tocDoDuong.ts') as any;
  const LOP = classId('MB FT 101'), DEN = classId('MB FT 102'), QL = P.mbManager;
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const MB = one("SELECT id FROM branches WHERE code = 'MB'").id as number;
  const SAU = d.mondayOfDate(addDays(TODAY, 7));
  let dem = 0;
  const moiEm = (lop = LOP): number => {
    const ten = `D43C HV ${++dem}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d43c-${dem}`, taoViec: false } as any);
    xoaNho();
    return one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
  };
  /** HTTP thật: máy chủ cuộn giao dịch treo ở đầu mỗi lời gọi nên không bọc giao dịch; tệp chạy trên bản DB riêng. */
  const { createApp } = await import('../app.ts');
  const may = createApp().listen(0), goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
  const ck = new Map<number, string>();
  const goi = async (p: any, url: string, body: unknown = {}, method = 'POST', ma = 200): Promise<any> => {
    if (!ck.has(p.userId)) ck.set(p.userId, (await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: p.userId }) })).headers.get('set-cookie')!.split(';')[0]!);
    const r = await fetch(goc + url, { method, headers: { 'content-type': 'application/json', cookie: ck.get(p.userId)! }, ...(method === 'GET' ? {} : { body: JSON.stringify(body) }) });
    const j: any = await r.json();
    assert(r.status === ma, `${url}: ${r.status} ${JSON.stringify(j).slice(0, 300)}`);
    return j;
  };
  const chinh = (loai: string) => one('SELECT id, title, due_date, assignee_user_id u FROM tasks WHERE tuyen_loai = ? ORDER BY id DESC LIMIT 1', loai);
  const chuyen = (sid: number, o = {}) => goi(QL, `/students/${sid}/transfer`, { toClassId: DEN, tuan: SAU, lyDo: 'Phép kiểm 43c', mucTieu: 7, ...o });

  // ------------------------------------------------------------------ Việc 8, đường ghi trả việc chính
  const [a, b, c] = [moiEm(), moiEm(), moiEm()];
  await checkAsync('43c-8a · Chuyển 1 HV có bàn giao: 1 phần tử `mgmt` = việc chính Chuyển lớp của lần đó, đúng người, hạn, HV', async () => {
    const r = await chuyen(a), v = chinh('chuyen_lop');
    assert(r.viecSinh.length === 1, JSON.stringify(r.viecSinh));
    const x = r.viecSinh[0];
    assert(x.loai === 'mgmt' && x.id === v.id && x.ten === v.title && x.han === v.due_date && x.laToi && x.nguoi === QL.fullName && x.em?.id === a, JSON.stringify([x, v]));
  });
  await checkAsync('43c-8b · HV thứ hai cùng lớp, cùng ngày: cùng việc chính đó, không việc mới, không gắn một HV', async () => {
    const cu = chinh('chuyen_lop').id, r = await chuyen(b);
    assert(chinh('chuyen_lop').id === cu && r.viecSinh.length === 1 && r.viecSinh[0].id === cu && r.viecSinh[0].em === null && r.viecSinh[0].ten.includes('2 HV'), JSON.stringify(r.viecSinh));
  });
  await checkAsync('43c-8c · "Chỉ chuyển lớp" (không giao việc), dù lớp đã có việc chính của HV khác: []', async () => {
    const r = await chuyen(c, { banGiao: false });
    assert(Array.isArray(r.viecSinh) && r.viecSinh.length === 0, JSON.stringify(r.viecSinh));
  });
  await checkAsync('43c-8d · TVV cho Quay lại học: có việc; người không xem được việc thì []', async () => {
    const tvv = loadPrincipal(accounts.createAccount(P.admin, { email: `d43c.tvv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot43c', fullName: 'TVV D43C', roles: [{ role: 'consultant', branches: ['MB'] }] }).userId);
    const sid = moiEm();
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, sid);
    await goi(QL, `/students/${sid}/status`, { status: 'inactive', reason: 'Bận việc nhà' });
    const xem = await goi(tvv, `/students/${sid}/quay-lai`, undefined, 'GET');
    const r = await goi(tvv, `/students/${sid}/quay-lai`, { huong: 'lop_cu', classId: xem.lopCu?.id ?? LOP, taoViec: true });
    const v = chinh('quay_lai');
    assert(v && r.viecSinh.length === 1 && r.viecSinh[0].id === v.id && r.viecSinh[0].laToi, JSON.stringify([v, r.viecSinh]));
    const la = P.cpManager;
    const kin = chayTrongRequest('POST', () => { datNguoiLam(la.userId); ghiVuaSinh([v.id]); return tc.viecChinhVuaSinh(la); });
    assert(kin.length === 0, `người chi nhánh khác: ${JSON.stringify(kin)}`);
  });
  await checkAsync('43c-8e · Id của giao dịch đã cuộn lại (HV lỗi trong lô) không ra ô chết; ghi trùng thì một ô; ngoài request: []', async () => {
    const v = chinh('chuyen_lop').id;
    const r = chayTrongRequest('POST', () => { datNguoiLam(QL.userId); ghiVuaSinh([v, 99_999_999]); ghiVuaSinh([v]); assert(layVuaSinh().length === 2, 'ghi trùng'); return tc.viecChinhVuaSinh(QL); });
    assert(r.length === 1 && r[0].id === v, JSON.stringify(r));
    ghiVuaSinh([v]);
    assert(tc.viecChinhVuaSinh(QL).length === 0, 'ngoài request');
  });
  await checkAsync('43c-8f · Chốt cả lớp nhiều HV: một việc chính; HV lỗi báo riêng', async () => {
    const [x, y] = [moiEm(DEN), moiEm(DEN)];
    const r = await goi(QL, `/classes/${DEN}/transition`, { tuanChung: SAU, dongs: [x, y, 99_999_999].map((studentId) => ({ studentId, huong: 'chuyen_lop', toClassId: LOP, tuan: SAU, lyDo: 'Phép kiểm 43c', mucTieu: 7 })) });
    assert(r.failed.length === 1 && r.viecSinh.length === 1 && r.viecSinh[0].id === chinh('chuyen_lop').id && r.viecSinh[0].ten.includes('2 HV'), JSON.stringify(r).slice(0, 500));
  });
  await checkAsync('43c-8g · Đổi GV có bàn giao: việc chính Đổi GV; đổi thêm môn khi việc còn mở: vẫn việc đó', async () => {
    const o = all(`SELECT ta.skill, ta.user_id u FROM teacher_assignments ta WHERE ta.class_id = ? AND ta.status = 'active' AND ta.skill IS NOT NULL AND ta.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ta.class_id AND is_core = 1 AND status = 'active') ORDER BY ta.id LIMIT 2`, LOP);
    const slot = (skill: string, u: number) => all(`SELECT skill, user_id, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, LOP)
      .map((r) => ({ userId: r.skill === skill && !r.is_core ? u : r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
    const doi = async (x: any) => {
      const u = one(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id AND u.status = 'active' WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND ur.user_id != ? LIMIT 1`, MB, x.u).u;
      return goi(QL, '/phan-cong/luu', { lop: [{ classId: LOP, slots: slot(x.skill, u), banGiao: { [x.skill]: true } }], hieuLuc: { loai: 'hom-nay' } });
    };
    const r1 = await doi(o[0]), v = chinh('doi_gv');
    assert(v && r1.viecSinh.length === 1 && r1.viecSinh[0].id === v.id && r1.viecSinh[0].em === null, JSON.stringify([v, r1]).slice(0, 500));
    const r2 = await doi(o[1]);
    assert(chinh('doi_gv').id === v.id && r2.viecSinh.length === 1 && r2.viecSinh[0].id === v.id, JSON.stringify(r2).slice(0, 500));
  });
  await checkAsync('43c-8h · Thêm HV, tạo lớp có giao việc: việc chính; bỏ tích: []', async () => {
    const them = (taoViec: boolean) => goi(QL, '/intake/commit', { classId: LOP, rows: [{ fullName: `D43C HV ${++dem}`, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d43c-${dem}`, taoViec });
    const co = await them(true), khong = await them(false);
    assert(co.viecSinh.length === 1 && co.viecSinh[0].id === chinh('hv_moi').id && khong.viecSinh.length === 0, JSON.stringify([co.viecSinh, khong.viecSinh]));
  });
  await checkAsync('43c-8i · 1 và 4 việc chính: +1 câu đọc cho cả lô (cộng cổng xem mỗi việc), không việc thì 0 câu', async () => {
    const ids = all("SELECT id FROM tasks WHERE tuyen_loai IS NOT NULL ORDER BY id DESC LIMIT 4").map((r) => r.id);
    const dem1 = (ds: number[]) => chayTrongRequest('POST', () => { datNguoiLam(QL.userId); ghiVuaSinh(ds); const c0 = soCauSql(); const r = tc.viecChinhVuaSinh(QL); assert(r.length === ds.length, `${r.length}/${ds.length}`); return soCauSql() - c0; });
    const [k, m, n] = [dem1([]), dem1(ids.slice(0, 1)), dem1(ids)];
    console.log(`    đo 43c-8i: 0 việc ${k} câu · 1 việc ${m} · ${ids.length} việc ${n}`);
    assert(k === 0 && m <= TRAN_VIEC_CHINH_SINH.mot && n <= TRAN_VIEC_CHINH_SINH.bon, `${k} · ${m} · ${n}`);
  });

  // ------------------------------------------------------------------ Việc 11, duyệt
  await checkAsync('43c-11a · Head duyệt thẻ xử lý vi phạm: có Trao đổi với PH; duyệt đề xuất chuyển lớp: việc chính Chuyển lớp; duyệt thẻ xoá Case: []', async () => {
    const viol: any = await import('../yThuc/violations.ts'), xu: any = await import('../yThuc/xuLy.ts');
    const the = (sid: number) => one("SELECT id, loai FROM yeu_cau_duyet WHERE hoc_vien_id = ? AND trang_thai = 'cho' ORDER BY id DESC LIMIT 1", sid);
    const guiHead = async () => {
      const sid = moiEm(), vid = viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten: 'Không làm bài', occurredOn: addDays(TODAY, -1) }).violation.id;
      xoaNho(); const m = xu.deXuat(P.coreTeacher, sid, { kind: 'meeting_cx', violationIds: [vid], note: 'Họp phụ huynh về việc học' }).id;
      xoaNho(); xu.guiDeXuat(P.coreTeacher, m); xoaNho();
      return sid;
    };
    const s1 = await guiHead(), t1 = the(s1);
    assert(t1?.loai === 'y_thuc', `tiền đề: thẻ ${JSON.stringify(t1)}`);
    const r = await goi(QL, `/yeu-cau/${t1.id}/duyet`, {});
    assert(r.viecSinh.some((v: any) => v.loai === 'bao_ph' && v.em.id === s1), JSON.stringify(r.viecSinh));
    const s2 = moiEm();
    await goi(P.coreTeacher, `/students/${s2}/de-xuat-chuyen-lop`, { toClassId: DEN, tuan: SAU, lyDo: 'HV xin học ca tối' });
    const r2 = await goi(QL, `/yeu-cau/${the(s2).id}/duyet`, { duLieu: { lopDichId: DEN, tuan: SAU, lyDo: 'HV xin học ca tối', mucTieu: 7 } });
    assert(r2.viecSinh.length === 1 && r2.viecSinh[0].id === one("SELECT e.task_id id FROM task_students e JOIN tasks t ON t.id = e.task_id WHERE t.tuyen_loai = 'chuyen_lop' AND e.student_id = ?", s2).id, JSON.stringify(r2.viecSinh));
    const cs: any = await import('../cases/cases.ts'), g = P.lrTeacher;
    const ca = one(`SELECT c.id, c.owner_user_id u FROM sos_cases c JOIN students s ON s.id = c.student_id WHERE s.branch_id = ? AND c.owner_user_id = ? AND EXISTS (SELECT 1 FROM case_interventions i WHERE i.case_id = c.id) AND c.status NOT IN ('closed', 'resolved') ORDER BY c.id DESC LIMIT 1`, MB, g.userId);
    assert(ca, 'tiền đề: Case của GV');
    conn.prepare(`UPDATE case_interventions SET preset = 1 WHERE case_id = ?`).run(ca.id); xoaNho(); cs.xoaCase(g, ca.id); xoaNho();
    const xoa = one("SELECT id FROM yeu_cau_duyet WHERE loai = 'xin_xoa' AND trang_thai = 'cho' ORDER BY id DESC LIMIT 1");
    assert(xoa, 'tiền đề: thẻ xin xoá');
    const r3 = await goi(QL, `/yeu-cau/${xoa.id}/duyet`, {});
    assert(r3.viecSinh.length === 0, JSON.stringify(r3.viecSinh));
  });
  may.close();
}
