/**
 * PHÉP KIỂM TEP-XU-LY (N116 ③, chủ SP 02/12 mockup v31 a3 / a3c): lần xử lý có khối "Tệp đính kèm" riêng —
 *  · tệp các vi phạm trong đợt TỰ GỘP (tham chiếu, không chép dòng / tệp), người ghi bỏ bớt được (`discipline_measures.tep_bo`);
 *  · tệp riêng của lần xử lý = kho `discipline_measure` sẵn có;
 *  · quyền như thêm tệp của lần xử lý; BPXL không thấy (N57 / N63 ⑤);
 *  · Hoàn tác / xoá HV / thùng rác giữ đúng; đọc tệp = MỘT câu.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrTepXuLyTests(t: YThucTestKit) {
  const { checkAsync, check, assert, conn, TODAY, P, classId } = t;
  console.log('\nTEP-XU-LY · khối Tệp đính kèm của lần xử lý (N116)');

  const thu = async (fn: () => void | Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const intake = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const att: any = await import('../platform/attachments.ts');
  const kp: any = await import('../platform/khoiPhucRac.ts');
  const xoaHV: any = await import('../students/xoaHocVien.ts');
  const { soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const { TRAN_TEP_XU_LY } = await import('./tocDoDuong.ts') as any;
  const { themCotPrTepXuLy } = await import('../migrate/prTepXuLy.ts');
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const maLoi = (fn: () => unknown): number | string => { try { fn(); return 'không ném'; } catch (e: any) { return e?.status ?? String(e?.message ?? e); } };
  const gvbm = P.w1Teacher; const gvcn = P.coreTeacher; const ql = P.mbManager;
  const bpxl = loadPrincipal(accounts.createAccount(P.admin, { email: `tepxl.bpxl${accounts.EMAIL_SUFFIX}`, password: 'matkhau-tepxl', fullName: 'BPXL TEPXL', roles: [{ role: 'scheduler', branches: ['MB'] }] }).userId);
  let dem = 0;
  const moiEm = (): number => {
    const ten = `TEPXL HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `tepxl-${ten}` } as any);
    const st = conn.prepare('SELECT id FROM students WHERE full_name = ?').get(ten) as any;
    const cy = conn.prepare("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'").get(st.id) as any;
    boLichTuTao(conn, cy.id);
    return st.id as number;
  };
  const vp = (sid: number, i: number): number => viol.recordViolation(gvbm, { studentId: sid, category: 'homework', ten: `Không nộp BTVN ${i}`,
    occurredOn: new Date(Date.parse(TODAY) - i * 864e5).toISOString().slice(0, 10) }).violation.id;
  const lk = (who: any, ownerType: string, ownerId: number, ten: string) => att.addLink(who, { ownerType, ownerId, url: `https://example.com/${ten}`, displayName: ten });
  /** Em có 2 vi phạm, mỗi vi phạm một tệp (liên kết — không chạm kho). */
  const dung = () => {
    const sid = moiEm(); const v1 = vp(sid, 1); const v2 = vp(sid, 2);
    const t1 = lk(gvbm, 'violation', v1, 'anh-v1'); const t2 = lk(gvbm, 'violation', v2, 'anh-v2');
    return { sid, v1, v2, t1: t1.id as number, t2: t2.id as number };
  };
  const xacNhan = (sid: number, ids: number[], tepBo?: number[]) =>
    xu.xacNhanXuLy(gvcn, sid, { violationIds: ids, performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gọi điện và gửi report cho gia đình', ...(tepBo ? { tepBo } : {}) });
  const tomTep = (r: { tep: any[]; tepGop: any[] }) => ({
    gop: r.tepGop.map((x) => `${x.displayName}${x.bo ? ':bo' : ''}`).sort().join(','), rieng: r.tep.map((x) => x.displayName).join(','),
  });

  check('TEPXL-1 · migrate thêm discipline_measures.tep_bo, chạy lặp không báo gì; DB dựng từ schema.sql không đổi', () => {
    const a: string[] = []; themCotPrTepXuLy(conn, a);
    assert(a.length === 0, a.join(' | '));
    assert(hang(`SELECT name FROM pragma_table_info('discipline_measures') WHERE name = 'tep_bo'`).length === 1, 'thiếu cột tep_bo');
  });

  await checkAsync('TEPXL-2 · xác nhận xử lý: tệp các vi phạm tự gộp (không chép dòng), bỏ được một tệp; tệp riêng thêm vào lần xử lý', () => thu(() => {
    const x = dung();
    const truoc = hang('SELECT COUNT(*) n FROM attachments')[0].n;
    const m = xacNhan(x.sid, [x.v1, x.v2], [x.t2]);
    assert(JSON.stringify(m.tepBo) === JSON.stringify([x.t2]), `tepBo ${JSON.stringify(m.tepBo)}`);
    assert(hang('SELECT COUNT(*) n FROM attachments')[0].n === truoc, 'không chép dòng tệp');
    lk(gvcn, 'discipline_measure', m.id, 'bien-ban');
    const r = xu.tepCuaXuLy(m.id, m.tepBo);
    const tt = tomTep(r);
    assert(tt.gop === 'anh-v1,anh-v2:bo' && tt.rieng === 'bien-ban', JSON.stringify(tt));
    assert(r.tepGop.every((f: any) => f.ownerType === 'violation' && /^https:/.test(f.href)), 'tệp gộp trỏ về tệp vi phạm');
    /* Không gửi tepBo = gộp đủ. */
    const y = dung();
    assert(xacNhan(y.sid, [y.v1]).tepBo.length === 0, 'mặc định gộp đủ');
  }));

  await checkAsync('TEPXL-3 · tepBo chỉ nhận tệp của vi phạm trong đợt — tệp vi phạm khác / tệp riêng → 400, không lưu gì', () => thu(() => {
    const x = dung();
    assert(maLoi(() => xacNhan(x.sid, [x.v1], [x.t2])) === 400, 't2 thuộc vi phạm ngoài đợt');
    assert(hang('SELECT 1 FROM discipline_measures WHERE student_id = ?', x.sid).length === 0, 'lỗi thì không lưu lần xử lý');
    const m = xacNhan(x.sid, [x.v1, x.v2]);
    const rieng = lk(gvcn, 'discipline_measure', m.id, 'rieng');
    assert(maLoi(() => xu.suaTepBo(gvcn, m.id, { tepBo: [rieng.id] })) === 400, 'tệp riêng không "bỏ" — gỡ bằng xoá tệp');
    assert(maLoi(() => xu.suaTepBo(gvcn, m.id, { tepBo: 'x' })) === 400, 'không phải mảng');
  }));

  await checkAsync('TEPXL-4 · sửa danh sách bỏ: GVCN / Head được, nhật ký trước → sau; GVBM / BPXL 403; lần đã thu hồi 400', () => thu(() => {
    const x = dung();
    const m = xacNhan(x.sid, [x.v1, x.v2]);
    const kq = xu.suaTepBo(gvcn, m.id, { tepBo: [x.t1, x.t1] });
    assert(JSON.stringify(kq.tepBo) === JSON.stringify([x.t1]) && tomTep(kq).gop === 'anh-v1:bo,anh-v2', JSON.stringify(tomTep(kq)));
    const nk = hang(`SELECT before_json, after_json FROM audit_logs WHERE action = 'discipline.edit_files' AND entity_id = ?`, m.id);
    assert(nk.length === 1 && JSON.parse(nk[0].before_json).tepBo.length === 0 && JSON.parse(nk[0].after_json).tepBo[0] === x.t1, JSON.stringify(nk));
    assert(xu.suaTepBo(ql, m.id, { tepBo: [] }).tepBo.length === 0, 'Head khôi phục (Hoàn tác = gửi lại danh sách cũ)');
    assert(maLoi(() => xu.suaTepBo(gvbm, m.id, { tepBo: [x.t1] })) === 403, 'GVBM');
    assert(maLoi(() => xu.suaTepBo(bpxl, m.id, { tepBo: [x.t1] })) === 403, 'BPXL');
    xu.thuHoiXuLy(ql, m.id, { lyDo: 'Ghi nhầm' });
    assert(maLoi(() => xu.suaTepBo(ql, m.id, { tepBo: [x.t1] })) === 400, 'đã thu hồi chỉ xem');
  }));

  await checkAsync('TEPXL-5 · tham chiếu sống: vi phạm rời lần xử lý → tệp rời khối; gỡ tệp vi phạm → rời, khôi phục → về, giữ dấu bỏ', () => thu(async () => {
    const x = dung();
    const m = xacNhan(x.sid, [x.v1, x.v2], [x.t1]);
    xu.suaViPhamXuLy(ql, m.id, { violationIds: [x.v1] });
    assert(tomTep(xu.tepCuaXuLy(m.id, xu.xemXuLy(ql, m.id).tepBo)).gop === 'anh-v1:bo', 'v2 rời đợt');
    const g = await att.removeAttachment(gvbm, x.t1);
    assert(xu.tepCuaXuLy(m.id, [x.t1]).tepGop.length === 0, 'gỡ tệp vi phạm → rời khối');
    kp.khoiPhucRac(ql, g.thungRacId);
    assert(tomTep(xu.tepCuaXuLy(m.id, xu.xemXuLy(ql, m.id).tepBo)).gop === 'anh-v1:bo', 'khôi phục → về, vẫn bỏ');
  }));

  await checkAsync('TEPXL-6 · Hoàn tác xử lý: tệp riêng gỡ, tệp vi phạm GIỮ; xoá HV → thùng rác → khôi phục: dấu bỏ giữ', () => thu(() => {
    const x = dung();
    const m = xacNhan(x.sid, [x.v1, x.v2], [x.t2]);
    lk(gvcn, 'discipline_measure', m.id, 'rieng');
    xu.hoanTacXuLy(gvcn, m.id);
    assert(hang(`SELECT 1 FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ?`, m.id).length === 0, 'tệp riêng gỡ');
    assert(hang(`SELECT 1 FROM attachments WHERE id IN (?, ?)`, x.t1, x.t2).length === 2, 'tệp vi phạm giữ');
    const m2 = xacNhan(x.sid, [x.v1, x.v2], [x.t2]);
    const ma = hang('SELECT student_code FROM students WHERE id = ?', x.sid)[0].student_code;
    const r = xoaHV.xoaHocVien(P.admin, x.sid, { maXacNhan: ma });
    assert(hang('SELECT 1 FROM discipline_measures WHERE id = ?', m2.id).length === 0, 'xoá HV gỡ lần xử lý');
    kp.khoiPhucRac(P.admin, r.thungRacId);
    const v = xu.xemXuLy(ql, m2.id);
    assert(JSON.stringify(v.tepBo) === JSON.stringify([x.t2]) && tomTep(xu.tepCuaXuLy(m2.id, v.tepBo)).gop === 'anh-v1,anh-v2:bo', JSON.stringify(v.tepBo));
  }));

  await checkAsync('TEPXL-7 · tệp vi phạm khi mở panel tạo: GVCN đọc được tệp các vi phạm đã chọn (MỘT câu); vi phạm em khác bỏ qua; BPXL 403', () => thu(() => {
    const x = dung(); const y = dung();
    const ds = xu.tepViPham(gvcn, x.sid, [x.v1, x.v2, y.v1]);
    assert(ds.map((f: any) => f.displayName).sort().join() === 'anh-v1,anh-v2', JSON.stringify(ds.map((f: any) => f.displayName)));
    assert(maLoi(() => xu.tepViPham(bpxl, x.sid, [x.v1])) === 403, 'BPXL không xem Ý thức');
    assert(maLoi(() => xu.tepViPham(gvcn, x.sid, [])) === 400, 'rỗng');
  }));

  await checkAsync('TEPXL-9 · HTTP: POST xu-ly nhận tepBo · GET kemTep trả tep + tepGop · PATCH tep-bo · GET tep-vi-pham; BPXL 403', async () => {
    const { createApp } = await import('../app.ts');
    const { createSession } = await import('../auth.ts');
    const server = createApp().listen(0);
    const port = (server.address() as any).port as number;
    const call = async (who: any, method: string, url: string, body?: unknown) => {
      const res = await fetch(`http://127.0.0.1:${port}/api${url}`, { method, headers: { 'content-type': 'application/json', cookie: `pisa_demo_session=${createSession(who.userId)}` },
        body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: res.status, json: await res.json().catch(() => null) as any };
    };
    try {
      const x = dung();
      const tv = await call(gvcn, 'GET', `/students/${x.sid}/y-thuc/tep-vi-pham?ids=${x.v1},${x.v2}`);
      assert(tv.status === 200 && tv.json.length === 2, JSON.stringify(tv));
      assert((await call(bpxl, 'GET', `/students/${x.sid}/y-thuc/tep-vi-pham?ids=${x.v1}`)).status === 403, 'BPXL tep-vi-pham');
      const m = await call(gvcn, 'POST', `/students/${x.sid}/y-thuc/xu-ly`, { violationIds: [x.v1, x.v2], performedOn: TODAY, note: 'Đã gọi điện cho gia đình', tepBo: [x.t2] });
      assert(m.status === 200 && m.json.tepBo[0] === x.t2, JSON.stringify(m.json?.tepBo ?? m));
      const doc = await call(gvcn, 'GET', `/y-thuc/xu-ly/${m.json.id}?kemTep=1`);
      assert(doc.status === 200 && doc.json.tep.length === 0 && tomTep(doc.json).gop === 'anh-v1,anh-v2:bo', JSON.stringify(doc.json && tomTep(doc.json)));
      assert((await call(bpxl, 'GET', `/y-thuc/xu-ly/${m.json.id}?kemTep=1`)).status === 403, 'BPXL đọc lần xử lý');
      const sua = await call(gvcn, 'PATCH', `/discipline-measures/${m.json.id}/tep-bo`, { tepBo: [] });
      assert(sua.status === 200 && sua.json.tepBo.length === 0 && sua.json.tepGop.every((f: any) => !f.bo), JSON.stringify(sua));
      assert((await call(bpxl, 'PATCH', `/discipline-measures/${m.json.id}/tep-bo`, { tepBo: [] })).status === 403, 'BPXL sửa');
    } finally { server.close(); }   // em thử chỉ thuộc tệp này (tệp độc lập)
  });

  await checkAsync('TEPXL-8 · tốc độ: tệp của lần xử lý MỘT câu; tệp vi phạm khi mở panel ≤ trần', () => thu(() => {
    const x = dung();
    const m = xacNhan(x.sid, [x.v1, x.v2], [x.t1]);
    const doCau = (fn: () => unknown) => { let c = 0; chayTrongRequest('GET', () => { const c0 = soCauSql(); fn(); c = soCauSql() - c0; }); return c; };
    const a = doCau(() => xu.tepCuaXuLy(m.id, m.tepBo));
    const b = doCau(() => xu.tepViPham(gvcn, x.sid, [x.v1, x.v2]));
    const cu = doCau(() => att.listAttachments(gvcn, 'discipline_measure', m.id));   // đường cũ của kemTep (chỉ tệp riêng)
    console.log(`    đo: tệp lần xử lý ${a} câu (đường cũ ${cu}) · tệp vi phạm ${b} câu`);
    assert(a < cu, `đọc tệp gộp + riêng (${a}) phải ít câu hơn đường cũ chỉ tệp riêng (${cu})`);
    assert(a <= TRAN_TEP_XU_LY.doc && b <= TRAN_TEP_XU_LY.viPham, `đọc ${a} câu (trần ${TRAN_TEP_XU_LY.doc}) · tệp vi phạm ${b} câu (trần ${TRAN_TEP_XU_LY.viPham})`);
  }));
  await checkAsync('TEPXL-LO · lô Xác nhận xử lý: bảng lô trả id vi phạm trong đợt; `tepBo` theo từng HV lưu đúng HV; tệp ngoài đợt → chỉ HV đó lỗi', () => thu(async () => {
    const lo: any = await import('../yThuc/lo.ts');
    const cid = classId('MB FT 101');
    const ba = () => { const x = dung(); const v3 = vp(x.sid, 3); return { ...x, v3 }; };
    const a = ba(); const b = ba(); const c = dung();
    const bang = lo.loYThucLop(gvcn, cid);
    const emA = bang.em.find((e: any) => e.studentId === a.sid);
    assert(JSON.stringify([...emA.xuLy.ids].sort()) === JSON.stringify([a.v1, a.v2, a.v3].sort()), `ids đợt: ${JSON.stringify(emA.xuLy.ids)}`);
    const r = lo.loXuLy(gvcn, cid, { em: [{ studentId: a.sid, tepBo: [a.t2] }, { studentId: b.sid, tepBo: [c.t1] }], performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gọi điện cho gia đình' });
    const kq = new Map(r.em.map((x: any) => [x.studentId, x]));
    assert((kq.get(a.sid) as any)?.ok && (kq.get(b.sid) as any)?.ok === false, JSON.stringify(r.em));
    const m = hang(`SELECT tep_bo FROM discipline_measures WHERE student_id = ?`, a.sid);
    assert(m.length === 1 && JSON.parse(m[0].tep_bo).join() === String(a.t2), `tep_bo A: ${JSON.stringify(m)}`);
    assert(hang(`SELECT 1 FROM discipline_measures WHERE student_id = ?`, b.sid).length === 0, 'B lỗi không lưu');
  }));
}
