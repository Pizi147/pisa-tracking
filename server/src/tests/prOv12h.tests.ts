/**
 * PHÉP KIỂM PR-OV12h — luật nhỏ trước khi GV nước ngoài dùng (chủ SP 14/10):
 *   (1) BỎ Nhắc: route Nhắc → 404, `/my-work` không còn `nhac` trên dòng, web không còn gọi đường Nhắc;
 *   (2) Kết quả PA từng em: ghi kết quả một em không đổi PA em khác (kể cả mang cùng mã nhóm bổ trợ);
 *   (3) PA Tutor: "Số buổi kỳ này" n → bắt buộc n dòng [Tên tutor · Nhận xét buổi]; thiếu → 400; đủ → lưu đúng n dòng, hiện ở lịch sử;
 *   (4) Meeting CX / GĐCN (Phối hợp SOS): hạn 5 ngày từ lúc tạo — quá hạn ở `/my-work`, dòng Cần xử lý của QL; xác nhận cần ghi chú ≥ 10 ký tự.
 * Mỗi ca cuộn lại (`thu`).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../db.ts';

export async function runPrOv12hTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  const cases: any = await import('../cases/cases.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const metrics: any = await import('../worklist/metrics.ts');
  const phoiHop: any = await import('../yThuc/phoiHop.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { createApp } = await import('../app.ts');
  const { createSession } = await import('../auth.ts');
  console.log('\nPR-OV12h · bỏ Nhắc · kết quả PA từng HV · Tutor theo buổi · meeting CX hạn 5 ngày');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const maLoi = (fn: () => unknown): number | string => { try { fn(); return 'không ném'; } catch (e: any) { return e?.status ?? String(e?.message ?? e); } };
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const GV = P.lrTeacher;
  /* TU-a: 3 ô "Tutor buổi này" bắt buộc ở mọi lần ghi mới. */
  const CO3 = { chuanBi: true, taiLieu: true, feedbackGv: true };
  const LOP = classId('MB FT 101');
  let seq = 0;
  const em = (): number => {
    seq += 1;
    const now = new Date().toISOString();
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at)
      VALUES (?,?,?, (SELECT branch_id FROM classes WHERE id = ?), 'active', ?)`).run(`PISA-OV12H-${seq}`, `Hoc vien OV12h ${seq}`, `hoc vien ov12h ${seq}`, LOP, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-07-27', ?)`).run(sid, LOP, now);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, started_at, status, created_at) VALUES (?, 1, 'LT1', '2026-07-27', 'active', ?)`).run(sid, now);
    return sid;
  };
  const caseVaPa = (sid: number, pa: Record<string, unknown>) => {
    const caseId = cases.reportIssue(GV, {
      studentId: sid, topic: 'listening', title: 'Nghe sót số liệu', summary: 'Section 1–2 sai 6/20 câu điền số, nhầm 15 và 50.',
      primaryCode: d.issuesForTopic('listening')[0].code, idempotencyKey: `ov12h-case-${sid}`,
    }).id as number;
    const r = cases.recordIntervention(GV, caseId, { status: 'started', startedDate: addDays(TODAY, -7), ...pa });
    return { caseId, ivId: Math.max(...r.interventions.map((i: any) => i.id)) as number };
  };

  // ------------------------------------------------------------------ (1) bỏ Nhắc
  const httpApp = createApp().listen(0);
  const port = (httpApp.address() as any).port as number;
  try {
    await checkAsync('OV12h-1a · route Nhắc (my-work/nhac, my-work/nhac-nhieu, yeu-cau/nhac-nhieu, lenh-chuyen/:id/nhac) → 404 với QL', async () => {
      for (const url of ['/my-work/nhac', '/my-work/nhac-nhieu', '/yeu-cau/nhac-nhieu', '/lenh-chuyen/1/nhac']) {
        const res = await fetch(`http://127.0.0.1:${port}/api${url}`, {
          method: 'POST', headers: { 'content-type': 'application/json', cookie: `pisa_demo_session=${createSession(P.mbManager.userId)}` },
          body: JSON.stringify({ key: 'score:1', ownerId: GV.userId, ids: [1], viec: [], mon: 'reading' }),
        });
        assert(res.status === 404, `${url}: ${res.status}`);
      }
    });
  } finally { httpApp.close(); }

  check('OV12h-1b · /my-work (QL · Của GV): không dòng nào mang `nhac`', () => {
    const w = mywork.myWork(P.mbManager, { nguoi: 'tat-ca' });
    assert(w.items.length > 0, 'QL phải thấy việc của GV');
    assert(!w.items.some((it: any) => 'nhac' in it), 'còn trường nhac');
  });

  check('OV12h-1c · web: không còn gọi đường Nhắc, không còn nút "Nhắc tất cả"', () => {
    const tep: string[] = [];
    const duyet = (dir: string) => { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) duyet(p); else if (/\.tsx?$/.test(f)) tep.push(p); } };
    duyet(join(ROOT, 'web', 'src'));
    const sai = tep.filter((p) => /\/nhac['`"]|nhac-nhieu|Nhắc tất cả|Xem và nhắc/.test(readFileSync(p, 'utf8')));
    assert(!sai.length, `còn Nhắc ở: ${sai.map((p) => p.slice(ROOT.length)).join(', ')}`);
    assert(!d.CAN_XU_LY.some((x: any) => /nhắc/i.test(x.nut)), 'Tổng quan còn nút "Xem và nhắc"');
  });

  // ------------------------------------------------------------------ (2) kết quả PA từng em
  check('OV12h-2 · ghi kết quả PA HV A không đổi PA HV B (cùng mã nhóm bổ trợ, cùng lịch)', () => thu(() => {
    const a = caseVaPa(em(), { kind: 'self_study', description: 'Tự học nghe chép 15 phút mỗi ngày' });
    const b = caseVaPa(em(), { kind: 'self_study', description: 'Tự học nghe chép 15 phút mỗi ngày' });
    conn.prepare(`UPDATE case_interventions SET kind = 'bo_tro', nhom_bo_tro = 'gk:ov12h' WHERE id IN (?, ?)`).run(a.ivId, b.ivId);
    const truoc = get('SELECT status, action_due, cycle_no FROM case_interventions WHERE id = ?', b.ivId);
    cases.updateResult(P.mbManager, a.ivId, { decision: 'keep', outcome: 'partial', note: 'HV A đúng 15/20 câu điền số', observedOn: TODAY });
    const sau = get('SELECT status, action_due, cycle_no FROM case_interventions WHERE id = ?', b.ivId);
    assert(get('SELECT COUNT(*) n FROM case_followups WHERE intervention_id = ?', b.ivId).n === 0, 'HV B nhận bản chép kết quả');
    assert(JSON.stringify(sau) === JSON.stringify(truoc), `PA HV B đổi: ${JSON.stringify(truoc)} → ${JSON.stringify(sau)}`);
    assert(get('SELECT COUNT(*) n FROM case_followups WHERE intervention_id = ?', a.ivId).n === 1, 'HV A phải có kết quả');
  }));

  // ------------------------------------------------------------------ (3) Tutor theo buổi
  check('OV12h-3 · Tutor: Số buổi kỳ này 2 → thiếu dòng / dòng trống → 400; đủ 2 dòng → lưu 2 dòng, hiện ở lịch sử, sửa thay dòng; 0 buổi → không dòng', () => thu(() => {
    const { caseId, ivId } = caseVaPa(em(), { kind: 'tutor', description: 'Tutor Listening 1-1', soBuoi: 6, performerName: 'Tutor ngoài' });
    const vao = (x: Record<string, unknown>) => ({ decision: 'keep', outcome: 'partial', note: 'Hai buổi tutor, đúng thêm 3 câu', observedOn: TODAY, soBuoi: 2, ...x });
    assert(maLoi(() => cases.updateResult(GV, ivId, vao({}))) === 400, 'không gửi dòng buổi phải 400');
    assert(maLoi(() => cases.updateResult(GV, ivId, vao({ buoi: [{ tutor: 'Ms Lan', nhanXet: 'Luyện số đếm, HV tiến bộ', ...CO3 }] }))) === 400, 'thiếu một dòng phải 400');
    assert(maLoi(() => cases.updateResult(GV, ivId, vao({ buoi: [{ tutor: 'Ms Lan', nhanXet: 'Luyện số đếm', ...CO3 }, { tutor: 'M', nhanXet: 'Luyện bản đồ', ...CO3 }] }))) === 400, 'tên tutor gõ tay 1 ký tự phải 400 (trống được — CRM 29/11)');
    assert(maLoi(() => cases.updateResult(GV, ivId, vao({ buoi: [{ tutor: 'Ms Lan', nhanXet: 'Luyện số đếm', ...CO3 }, { tutor: 'Mr Nam', nhanXet: '', ...CO3 }] }))) === 400, 'nhận xét trống phải 400');
    assert(get('SELECT COUNT(*) n FROM case_followups WHERE intervention_id = ?', ivId).n === 0, 'lỗi mà vẫn ghi');
    cases.updateResult(GV, ivId, vao({ buoi: [{ tutor: 'Ms Lan', nhanXet: 'Luyện số đếm, HV tiến bộ', ...CO3 }, { tutor: 'Mr Nam', nhanXet: 'Luyện bản đồ, còn sai hướng', ...CO3 }] }));
    const f = get('SELECT id FROM case_followups WHERE intervention_id = ? ORDER BY id DESC LIMIT 1', ivId);
    const dong = conn.prepare('SELECT buoi_so, tutor_ten, nhan_xet FROM case_followup_buoi WHERE followup_id = ? ORDER BY buoi_so').all(f.id) as any[];
    assert(dong.length === 2 && dong[0].tutor_ten === 'Ms Lan' && dong[1].buoi_so === 2 && dong[1].nhan_xet === 'Luyện bản đồ, còn sai hướng', `dòng: ${JSON.stringify(dong)}`);
    const ls = cases.caseDetail(GV, caseId).followups.find((x: any) => x.id === f.id);
    assert(ls?.buoi?.length === 2 && ls.buoi[1].tutor === 'Mr Nam', `lịch sử: ${JSON.stringify(ls?.buoi)}`);
    /* Sửa lần ghi (OV-7b, giữ lựa chọn = sửa chữ): thiếu dòng → 400; đủ → thay đúng 2 dòng. */
    assert(maLoi(() => cases.suaKetQua(GV, f.id, vao({ buoi: [{ tutor: 'Ms Lan', nhanXet: 'Sửa nhận xét buổi 1', ...CO3 }] }))) === 400, 'sửa thiếu dòng phải 400');
    cases.suaKetQua(GV, f.id, vao({ buoi: [{ tutor: 'Ms Lan', nhanXet: 'Sửa nhận xét buổi 1', ...CO3 }, { tutor: 'Mr Nam', nhanXet: 'Luyện bản đồ, còn sai hướng', ...CO3 }] }));
    const sau = conn.prepare('SELECT nhan_xet FROM case_followup_buoi WHERE followup_id = ? ORDER BY buoi_so').all(f.id) as any[];
    assert(sau.length === 2 && sau[0].nhan_xet === 'Sửa nhận xét buổi 1', `sau sửa: ${JSON.stringify(sau)}`);
    /* Kỳ 0 buổi (em nghỉ): không cần dòng. */
    cases.updateResult(GV, ivId, vao({ soBuoi: 0, note: 'Kỳ này HV nghỉ, chưa học tutor' }));
  }));

  check('OV12h-3c · Tutor KHÔNG có Số buổi lúc tạo: vẫn bắt buộc Số buổi kỳ này + đủ dòng; lần ghi cũ (không số buổi) sửa chữ giữ như trước', () => thu(() => {
    const { ivId } = caseVaPa(em(), { kind: 'tutor', description: 'Tutor Listening 1-1', performerName: 'Tutor ngoài' });
    assert(get('SELECT so_buoi FROM case_interventions WHERE id = ?', ivId).so_buoi === null, 'PA phải không có Số buổi');
    const kq = { decision: 'keep', outcome: 'partial', note: 'Một buổi tutor, đúng thêm 2 câu', observedOn: TODAY };
    assert(maLoi(() => cases.updateResult(GV, ivId, kq)) === 400, 'không Số buổi kỳ này phải 400');
    assert(maLoi(() => cases.updateResult(GV, ivId, { ...kq, soBuoi: 1 })) === 400, 'thiếu dòng buổi phải 400');
    cases.updateResult(GV, ivId, { ...kq, soBuoi: 1, buoi: [{ tutor: 'Ms Lan', nhanXet: 'Luyện số đếm, còn nhầm 15 và 50', ...CO3 }] });
    const f = get('SELECT id, so_buoi FROM case_followups WHERE intervention_id = ? ORDER BY id DESC LIMIT 1', ivId);
    assert(f.so_buoi === 1 && get('SELECT COUNT(*) n FROM case_followup_buoi WHERE followup_id = ?', f.id).n === 1, `lần ghi: ${JSON.stringify(f)}`);
    /* Lần ghi CŨ (trước OV-12h: không số buổi, không dòng) — sửa chữ không hỏi số buổi / dòng. */
    conn.prepare('UPDATE case_followups SET so_buoi = NULL WHERE id = ?').run(f.id);
    conn.prepare('DELETE FROM case_followup_buoi WHERE followup_id = ?').run(f.id);
    cases.suaKetQua(GV, f.id, { ...kq, note: 'Sửa chữ lần ghi cũ, HV tiến bộ phần số' });
    assert(get('SELECT note, so_buoi FROM case_followups WHERE intervention_id = ? ORDER BY id DESC LIMIT 1', ivId).note === 'Sửa chữ lần ghi cũ, HV tiến bộ phần số', 'sửa lần ghi cũ phải lưu');
  }));

  check('OV12h-3b · PA không phải Tutor: không đòi dòng buổi', () => thu(() => {
    const { ivId } = caseVaPa(em(), { kind: 'self_study', description: 'Tự học nghe chép', soBuoi: 6 });
    cases.updateResult(GV, ivId, { decision: 'keep', outcome: 'partial', note: 'Tự học đều, đúng thêm 2 câu', observedOn: TODAY, soBuoi: 2 });
  }));

  // ------------------------------------------------------------------ (4) meeting CX hạn 5 ngày
  /** Em mới ở MB FT 101 + lượt MT1 + một việc meeting CX tạo `ngayTao` — không dựa vào dữ liệu seed (bộ kiểm khác đổi). Việc phối hợp khác của lớp bỏ đi. */
  /* Tuyến quá hạn PR-B: Meeting CX/GĐCN không còn dòng "Xác nhận" của GVCN (hai phần Meeting là việc của người khác) — phép kiểm dòng GVCN dùng việc của GVCN (`gvcn_meeting`). */
  const meeting = (ngayTao: string, kind = 'cx_meeting_student') => {
    const sid = em();
    const cy = get('SELECT id FROM learning_cycles WHERE student_id = ?', sid).id;
    const aid = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, status, created_at) VALUES (?,?, 1, 'mock', ?, 'done', ?)`)
      .run(cy, sid, LOP, new Date().toISOString()).lastInsertRowid);
    /* N91: phần Meeting sinh ngay khi lên SOS (khoá ngoại vào việc phối hợp) — xoá trước. */
    conn.prepare('DELETE FROM meeting_phan WHERE phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE student_id IN (SELECT student_id FROM enrollments WHERE class_id = ?))').run(LOP);
    conn.prepare('DELETE FROM sos_coordination_actions WHERE student_id IN (SELECT student_id FROM enrollments WHERE class_id = ?)').run(LOP);
    const id = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?,?, ?, 1, 'pending', ?)`)
      .run(aid, sid, kind, `${ngayTao}T03:00:00.000Z`).lastInsertRowid);
    xoaNho();
    return { id, studentId: sid };
  };
  /** GVCN hiện tại của lớp (đọc lúc chạy — bộ kiểm trước có thể đổi phân công). */
  const gvcn = () => loadPrincipal(get(`SELECT user_id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' ORDER BY id LIMIT 1`, LOP).user_id);
  /* PHOI-HOP-V2: một dòng mỗi (lớp × việc) — khoá `phoi_hop_sos:{lớp}:{việc}`; lớp thử chỉ còn một việc. */
  /* N91: dòng việc chính "SOS · {HV}" (`sos_cha:`) không phải dòng lớp × việc — bỏ khỏi phép so dòng Phối hợp. */
  const dongPhoiHop = (p: any, o: any = {}) => mywork.myWork(p, o).items.find((it: any) => it.group === 'phoi_hop_sos' && it.classId === LOP && !String(it.key).startsWith('sos_cha:'));

  check('OV12h-4a · việc GVCN (SOS) tạo 9 ngày trước → GVCN thấy Phối hợp SOS quá hạn (hạn Chủ nhật tối thiểu 4 ngày, N479), QL thấy ở Của GV', () => thu(() => {
    meeting(addDays(TODAY, -9), 'gvcn_meeting');
    const it = dongPhoiHop(gvcn());
    assert(it, 'GVCN không thấy dòng Phối hợp SOS');
    assert(it.due === d.hanChuNhat(addDays(TODAY, -9), 4) && it.urgency === 'overdue', `hạn/khẩn: ${it.due} ${it.urgency}`);
    const ql = dongPhoiHop(P.mbManager, { nguoi: 'tat-ca' });
    assert(ql?.urgency === 'overdue' && ql.ownerId === gvcn().userId, `QL Của GV: ${JSON.stringify(ql && { u: ql.urgency, o: ql.ownerId })}`);
    const m = metrics.metricSet(P.mbManager, 'phoi-hop-qua-han', {});
    assert(m.ids.length >= 1, `chỉ số phoi-hop-qua-han: ${m.ids.length}`);
  }));

  check('OV12h-4b · việc GVCN (SOS) tạo 2 ngày trước → có hạn (+4), chưa quá hạn; việc phối hợp khác cũng hạn 5 ngày', () => thu(() => {
    const { studentId } = meeting(addDays(TODAY, -2), 'gvcn_meeting');
    const it = dongPhoiHop(gvcn());
    assert(it.due === addDays(TODAY, 2) && it.urgency !== 'overdue', `hạn/khẩn: ${it.due} ${it.urgency}`);
    const turns = phoiHop.coordinationOfStudent(gvcn(), studentId).rows;
    const a = turns.flatMap((x: any) => x.actions).find((x: any) => x.kind === 'gvcn_meeting');
    assert(a?.han === addDays(TODAY, 2) && a.quaHan === false, `hồ sơ HV: ${a?.han} ${a?.quaHan}`);
    conn.prepare(`UPDATE sos_coordination_actions SET kind = 'talk_student' WHERE id = ?`).run(a.id);
    xoaNho();
    /* N91 (chủ SP 30/11): việc SOS khác cũng có hạn 5 ngày từ lúc lên SOS (cấu hình không đặt hạn). */
    const tao = get('SELECT created_at FROM sos_coordination_actions WHERE id = ?', a.id).created_at;
    assert(dongPhoiHop(gvcn()).due === d.hanPhoiHop('talk_student', tao), `N91: việc khác hạn 5 ngày từ lúc lên SOS: ${dongPhoiHop(gvcn()).due}`);
  }));

  check('OV12h-4c · PHOI-HOP-V2: xác nhận meeting CX — nội dung gửi TVV tuỳ chọn (≥ 10 ký tự chuyển sang bước TVV); xong, hết quá hạn', () => thu(() => {
    const { id } = meeting(addDays(TODAY, -6));
    phoiHop.confirmCoordination(gvcn(), id, { performedOn: TODAY });
    xoaNho();
    assert(!dongPhoiHop(gvcn()), 'xong rồi vẫn còn việc');
    assert(metrics.metricSet(P.mbManager, 'phoi-hop-qua-han', {}).ids.length === 0, 'xong rồi vẫn báo quá hạn');
  }));

  // ------------------------------------------------------------------ (5) PHOI-HOP-V2 (chủ SP 11/11, mockup #1368)
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const viecTvv = (id: number) => conn.prepare('SELECT * FROM viec_bao_ph WHERE phoi_hop_id = ?').get(id) as any;
  const tvvMoi = (() => { let p: any = null; return () => p ??= (() => {
    /* AU-2111 R1: "TVV của em" phải có vai TVV ở chi nhánh của em (lớp LOP) — trước lấy TVV bất kỳ chi nhánh. */
    const acc: any = conn.prepare(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles ro ON ro.id = ur.role_id WHERE ro.key = 'consultant' AND u.status = 'active'
      AND (ur.branch_id IS NULL OR ur.branch_id = (SELECT branch_id FROM classes WHERE id = ?)) ORDER BY u.id LIMIT 1`).get(LOP);
    return loadPrincipal(acc.id);
  })(); })();

  check('PHV2-1 → YT-3 (N91 một mô hình) · Công việc GVCN: mỗi việc của HV là MỘT việc con `phoi_hop_viec:{id}` (không dòng lô lớp × việc), lồng dưới "SOS · {HV}" ở `dong`', () => thu(() => {
    const { id, studentId } = meeting(addDays(TODAY, -1), 'gvcn_meeting');
    const w = mywork.myWork(gvcn());
    assert(!w.items.some((x: any) => String(x.key).startsWith(`phoi_hop_sos:${LOP}:`)), 'còn dòng lô lớp × việc');
    const it = w.items.find((x: any) => x.key === `phoi_hop_viec:${id}`);
    assert(it && it.viecId === id && it.studentId === studentId && it.ten === 'GVCN meeting với HV' && it.phoiHop?.khoa === 'gvcn_meeting' && typeof it.chaSos === 'number', `việc con: ${JSON.stringify(it && { k: it.key, cha: it.chaSos, ten: it.ten })}`);
    const cha = w.dong.find((x: any) => x.key === `sos_cha:${it.chaSos}`);
    assert(cha && cha.con?.length === 1 && cha.con[0].key === it.key && cha.studentId === studentId && !w.dong.some((x: any) => x.key === it.key), `dòng việc chính lồng việc con: ${JSON.stringify(cha && { con: cha.con?.map((c: any) => c.key) })}`);
  }));

  check('PHV2-2 · GVCN xác nhận Meeting CX → việc TVV (hạn + 4, nhóm phoi_hop_tvv); TVV ghi ≥ 10 ký tự; N273 c4: Đưa lại / xác nhận lại giữ việc TVV mở + lần ghi', () => thu(() => {
    const { id, studentId } = meeting(addDays(TODAY, -1));
    const tvv = tvvMoi();
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, studentId);
    phoiHop.confirmCoordination(gvcn(), id, { performedOn: TODAY, note: 'Mời bố mẹ họp với GĐCN' });
    const v = viecTvv(id);
    assert(v && v.trang_thai === 'mo' && v.han === d.hanBaoPh(TODAY, 'meeting') && v.measure_id === null, `việc TVV: ${JSON.stringify(v)}`);
    xoaNho();
    const cua = mywork.myWork(tvv, {}).items.flatMap((x: any) => [x, ...(x.con ?? [])]).find((x: any) => x.key === `bao-ph:${v.id}`);
    assert(cua?.group === 'phoi_hop_tvv' && cua.mine, `TVV thấy: ${JSON.stringify(cua && { g: cua.group, m: cua.mine })}`);
    const a = phoiHop.coordinationOfClass(gvcn(), LOP, { includeDone: true }).rows.flatMap((x: any) => x.actions).find((x: any) => x.id === id);
    assert(a?.tvv?.viecId === v.id && a.tvv.trangThai === 'mo' && a.tvv.coTheGhi === false, `GVCN đọc ô ③: ${JSON.stringify(a?.tvv)}`);
    assert(maLoi(() => bp.ghiKetQuaBaoPh(tvv, { viecIds: [v.id], ketQua: 'da_bao', ghiChu: 'Đã gọi' })) === 400, 'Nội dung < 10 ký tự phải 400');
    conn.prepare(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'chua_lien_he', ?, ?, ?, ?)`).run(v.id, TODAY, 'Gọi mẹ hai lần không nghe máy', tvv.userId, new Date().toISOString());   // CV-M2: dữ liệu cũ (không ghi mới được)
    phoiHop.moLaiCoordination(gvcn(), id);
    /* N273 c4 (chủ SP 18/12): việc TVV sinh cùng dòng phối hợp, không theo bước xác nhận — Đưa lại không bỏ việc TVV. */
    assert(viecTvv(id).trang_thai === 'mo' && (conn.prepare('SELECT COUNT(*) n FROM viec_bao_ph_lan WHERE viec_id = ?').get(v.id) as any).n === 1, 'Đưa lại khi TVV đã ghi: việc TVV giữ mở, giữ lần ghi');
    phoiHop.confirmCoordination(gvcn(), id, { performedOn: TODAY });
    assert(viecTvv(id).trang_thai === 'mo' && viecTvv(id).id === v.id, 'xác nhận lại: vẫn chính việc TVV đó');
  }));

  check('PHV2-3 · N273 c4: Hoàn tác khi TVV chưa ghi → việc TVV giữ mở (không xoá, không bỏ); HV chưa có TVV → Head giữ việc (BAOPH-0), ghi được; GVCN không', () => thu(() => {
    const { id, studentId } = meeting(addDays(TODAY, -1));
    conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(studentId);
    phoiHop.confirmCoordination(gvcn(), id, { performedOn: TODAY });
    const id0 = viecTvv(id).id;
    phoiHop.moLaiCoordination(gvcn(), id);
    assert(viecTvv(id)?.id === id0 && viecTvv(id).trang_thai === 'mo', 'Hoàn tác khi chưa ghi: giữ chính dòng đó, vẫn mở (N273 c4)');
    phoiHop.confirmCoordination(gvcn(), id, { performedOn: TODAY });
    const v = viecTvv(id);
    assert(v.id === id0 && v.trang_thai === 'mo', 'xác nhận lại: vẫn CHÍNH dòng cũ');
    xoaNho();
    /* BAOPH-0 (N72 ⑤): em chưa có TVV → Head (đồng bộ N6), GVCN thôi giữ / thôi ghi. */
    const tim = (p: any) => mywork.myWork(p, {}).items.flatMap((x: any) => [x, ...(x.con ?? [])]).find((x: any) => x.key === `bao-ph:${v.id}`);
    assert(!tim(gvcn()), 'GVCN không còn giữ việc báo PH khi HV chưa có TVV');
    const head = loadPrincipal(bp.nguoiGiuBaoPh(studentId)[0]);
    xoaNho();
    const cua = tim(head);
    assert(cua?.group === 'phoi_hop_tvv' && cua.mine, `Head giữ việc báo PH khi HV chưa có TVV: ${JSON.stringify(cua && cua.group)}`);
    assert(!bp.coTheGhi(gvcn(), { consultant_user_id: null, student_id: studentId, phoi_hop_id: id }), 'GVCN không ghi được');
    bp.ghiKetQuaBaoPh(head, { viecIds: [v.id], ketQua: 'da_bao', ghiChu: 'Đã họp bố mẹ với GĐCN ngày 12/09' });
    assert(viecTvv(id).trang_thai === 'xong', 'Head ghi xong');
  }));

  check('PHV2-4 · rà PTA (1–2): Hoàn tác (= Đưa lại) chỉ sau lần chuyển Cần xử lý → Xong; Sửa việc đã xong / TVV ghi kết quả không Hoàn tác', () => {
    assert(d.hoanTacXacNhanDuoc('pending', false) === true, 'xác nhận lần đầu → có Hoàn tác');
    assert(d.hoanTacXacNhanDuoc('done', false) === false, 'Sửa việc đã xong → không Hoàn tác (mất ngày / người làm)');
    assert(d.hoanTacXacNhanDuoc('done', true) === false && d.hoanTacXacNhanDuoc('pending', true) === false, 'TVV ghi kết quả → không gọi mo-lai Meeting');
  });

  check('PHV2-5 · rà PTA (4, 10): Sửa Meeting đã xác nhận không sinh lại việc TVV; "Chưa liên hệ được" ghi nhanh được; mở lại xoá hạn chọn', () => thu(() => {
    const { id, studentId } = meeting(addDays(TODAY, -1));
    const tvv = tvvMoi();
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, studentId);
    phoiHop.confirmCoordination(gvcn(), id, { performedOn: TODAY });
    const v = viecTvv(id);
    conn.prepare(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'chua_lien_he', ?, ?, ?, ?)`).run(v.id, TODAY, 'Gọi máy', tvv.userId, new Date().toISOString());   // CV-M2: dữ liệu cũ (không ghi mới được)
    bp.boViecBaoPh(tvv, v.id, { lyDo: 'not_needed' });
    phoiHop.confirmCoordination(gvcn(), id, { performedOn: addDays(TODAY, -1), note: 'Sửa ngày gặp' });   // Sửa
    const sau = conn.prepare('SELECT id, trang_thai, bo_ly_do FROM viec_bao_ph WHERE phoi_hop_id = ?').all(id) as any[];
    assert(sau.length === 1 && sau[0].id === v.id && sau[0].trang_thai === 'bo' && sau[0].bo_ly_do === 'not_needed', `Sửa không sinh / mở lại việc TVV: ${JSON.stringify(sau)}`);
  }));

  check('B-6 (N24 ②) · ghi lần liên hệ trên việc Trao đổi với PH đã bỏ → mở lại / xong và xoá dấu bỏ (bo_ly_do, bo_boi, bo_luc)', () => thu(() => {
    const { id, studentId } = meeting(addDays(TODAY, -1));
    const tvv = tvvMoi();
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, studentId);
    phoiHop.confirmCoordination(gvcn(), id, { performedOn: TODAY });
    const v = viecTvv(id);
    const dong = () => conn.prepare('SELECT trang_thai, bo_ly_do, bo_ly_do_chu, bo_boi, bo_luc FROM viec_bao_ph WHERE id = ?').get(v.id) as any;
    bp.boViecBaoPh(tvv, v.id, { lyDo: 'not_needed' });
    assert(dong().trang_thai === 'bo' && dong().bo_ly_do === 'not_needed' && dong().bo_luc, 'tiền đề: đã bỏ');
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [v.id], ketQua: 'da_bao', ghiChu: 'Đã gọi mẹ HV, mẹ hứa nhắc HV học' });
    const s = dong();
    assert(s.trang_thai === 'xong' && s.bo_ly_do === null && s.bo_ly_do_chu === null && s.bo_boi === null && s.bo_luc === null, `dấu bỏ còn: ${JSON.stringify(s)}`);
  }));

  check('PHV2-5b · N273 c4: Đưa lại → xác nhận lại không đụng việc TVV — giữ hạn TVV đã chọn', () => thu(() => {
    const tvv = tvvMoi();
    const { id: id2, studentId: sid2 } = meeting(addDays(TODAY, -1));
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, sid2);
    phoiHop.confirmCoordination(gvcn(), id2, { performedOn: TODAY });
    conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE phoi_hop_id = ?').run('2020-01-01', id2);
    phoiHop.moLaiCoordination(gvcn(), id2);
    phoiHop.confirmCoordination(gvcn(), id2, { performedOn: TODAY });
    const w = viecTvv(id2);
    assert(w.trang_thai === 'mo' && w.han_chon === '2020-01-01' && w.han === d.hanBaoPh(TODAY, 'meeting'), `giữ: ${JSON.stringify({ t: w.trang_thai, hc: w.han_chon, h: w.han })}`);
  }));

  check('PHV2-6 · rà PTA (5): không xoá dòng việc TVV — Đưa lại giữ dòng "Đã bỏ" hệ thống; việc người dùng đã bỏ giữ lý do', () => thu(() => {
    const { id, studentId } = meeting(addDays(TODAY, -1));
    const tvv = tvvMoi();
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, studentId);
    phoiHop.confirmCoordination(gvcn(), id, { performedOn: TODAY });
    const v = viecTvv(id);
    bp.boViecBaoPh(tvv, v.id, { lyDo: 'handled_otherwise' });
    phoiHop.moLaiCoordination(gvcn(), id);
    const sau = viecTvv(id);
    assert(sau?.id === v.id && sau.trang_thai === 'bo' && sau.bo_ly_do === 'handled_otherwise', `giữ lý do người dùng: ${JSON.stringify(sau)}`);
    phoiHop.confirmCoordination(gvcn(), id, { performedOn: TODAY });
    assert(viecTvv(id).trang_thai === 'bo', 'việc người dùng đã bỏ không tự mở lại');
  }));

  /* SUA-QL-PHOIHOP (chủ SP 22/11, luật Phối hợp SOS 11/11): dòng gộp nhiều em của GVCN — QL / Quản trị ở góc nhìn QL thấy `lamThay` và làm thay được;
     Head chi nhánh khác, GVBM: 403, DB không đổi. */
  const { apGocNhin } = await import('../auth.ts');
  check('SQP-1 · QL + Quản trị (góc nhìn QL) làm thay dòng Phối hợp SOS gộp 2 HV; Head CP / GVBM 403', () => thu(() => {
    const a = meeting(addDays(TODAY, -1), 'gvcn_meeting');
    const sid2 = em(), cy2 = get('SELECT id FROM learning_cycles WHERE student_id = ?', sid2).id;
    const aid2 = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, status, created_at) VALUES (?,?, 1, 'mock', ?, 'done', ?)`)
      .run(cy2, sid2, LOP, new Date().toISOString()).lastInsertRowid);
    const id2 = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?,?, 'gvcn_meeting', 1, 'pending', ?)`)
      .run(aid2, sid2, new Date().toISOString()).lastInsertRowid);
    /* Quản trị kiêm QL chi nhánh MB, đang xem bằng góc nhìn Quản lý (như `auth.ts` dựng principal của phiên). */
    conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) VALUES (?, (SELECT id FROM roles WHERE key = 'manager'), (SELECT branch_id FROM classes WHERE id = ?), 'active', ?)`)
      .run(P.admin.userId, LOP, new Date().toISOString());
    xoaNho();
    const qt = apGocNhin(loadPrincipal(P.admin.userId), 'manager');
    assert(qt.gocNhin === 'manager' && qt.grants.every((g: any) => g.roleKey === 'manager'), 'góc nhìn QL');
    for (const [ten, p] of [['QL', P.mbManager], ['QT góc nhìn QL', qt]] as const) {
      /* YT-3 (N91): hai HV = hai việc con (mỗi HV một việc chính), không còn dòng gộp lớp × việc. */
      const ds = mywork.myWork(p, { nguoi: 'tat-ca' }).items.filter((x: any) => x.group === 'phoi_hop_sos' && x.classId === LOP && String(x.key).startsWith('phoi_hop_viec:'));
      assert(ds.length === 2 && ds.every((it: any) => !it.mine && it.ownerId === gvcn().userId && it.lamThay === true), `${ten} việc con: ${JSON.stringify(ds.map((it: any) => ({ k: it.key, m: it.mine, lt: it.lamThay })))}`);
      const rows = phoiHop.coordinationOfClass(p, LOP).rows;
      assert(rows.filter((r: any) => [a.studentId, sid2].includes(r.studentId)).length === 2 && rows.every((r: any) => r.canAct), `${ten} thấy 2 HV, làm được`);
    }
    const truoc = () => get('SELECT status, performed_by FROM sos_coordination_actions WHERE id = ?', id2);
    for (const [ten, p] of [['Head CP', P.cpManager], ['GVBM', P.subjectTeacher]] as const) {
      assert(maLoi(() => phoiHop.confirmCoordination(p, id2, { performedOn: TODAY, note: 'Đã họp với gia đình HV' })) === 403, `${ten} phải 403`);
      assert(maLoi(() => phoiHop.removeCoordination(p, id2, { reasonCode: 'not_needed' })) === 403, `${ten} Bỏ việc phải 403`);
      assert(truoc().status === 'pending', `${ten}: DB không đổi`);
    }
    assert(!mywork.lamThayCua(P.cpManager, [dongPhoiHop(P.mbManager, { nguoi: 'tat-ca' })])(dongPhoiHop(P.mbManager, { nguoi: 'tat-ca' })), 'Head CP: lamThay false');
    phoiHop.confirmCoordination(P.mbManager, a.id, { performedOn: TODAY, note: 'QL họp với gia đình HV' });
    phoiHop.confirmCoordination(qt, id2, { performedOn: TODAY, note: 'QT họp với gia đình HV' });
    assert(get('SELECT status, performed_by FROM sos_coordination_actions WHERE id = ?', a.id).performed_by === P.mbManager.userId, 'QL: người làm = QL');
    assert(truoc().status === 'done' && truoc().performed_by === P.admin.userId, `QT: ${JSON.stringify(truoc())}`);
    xoaNho();
    assert(!dongPhoiHop(P.mbManager, { nguoi: 'tat-ca' }), 'làm xong cả 2 HV: hết dòng');
  }));
}
