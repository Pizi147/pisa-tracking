/**
 * PHÉP KIỂM Ghi nhanh Kết quả PA lô (CV-3b #2441, PTA 02/12 — chống hồi quy luồng nhập chính thay lưới cũ):
 *  · tick chỉ PA thường (`ghiNhanh` máy chủ); Tutor / Mini Test / kết quả cuối (`ghiNhanhDuoc` false) và HV đã lưu → không tick;
 *  · MỘT Tiến triển + MỘT nhận xét chung chép đúng vào TỪNG PA (kỳ, quyết định Giữ nguyên), chữ cắt khoảng trắng;
 *  · lỗi một phần: PA lỗi giữ lại kèm lý do, PA khác vẫn lưu; PA không còn → lỗi tại dòng; thử lại chỉ phần lỗi.
 * Chạy thật qua `cases.updateResult` (đường `POST /interventions/:id/result`) trong giao dịch huỷ.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrGhiNhanhTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  const cases: any = await import('../cases/cases.ts');
  const lkq: any = await import('../cases/luoiKetQua.ts');
  console.log('\nGhi nhanh Kết quả PA lô (CaseLo)');

  check('GN-1 · tick: chỉ việc ghiNhanh + có PA + chưa lưu; ghiNhanhDuoc: PA thường có, Tutor / Mini Test / kết quả cuối không', () => {
    const da = new Set(['c']);
    assert(d.tickGhiNhanhDuoc({ key: 'a', paId: 1, ghiNhanh: true }, da), 'PA thường phải tick được');
    assert(!d.tickGhiNhanhDuoc({ key: 'b', paId: 2, ghiNhanh: false }, da), 'ghiNhanh=false (Tutor…) tick được');
    assert(!d.tickGhiNhanhDuoc({ key: 'c', paId: 3, ghiNhanh: true }, da), 'HV đã lưu vẫn tick được');
    assert(!d.tickGhiNhanhDuoc({ key: 'd', paId: null, ghiNhanh: true }, da), 'không PA vẫn tick được');
    // N236: cột ô tick chỉ khi ≥ 2 HV còn ghi nhanh được (chưa lưu); một HV hai PA vẫn là một HV.
    const lo = [{ key: 'a', paId: 1, ghiNhanh: true, studentId: 1 }, { key: 'a2', paId: 5, ghiNhanh: true, studentId: 1 },
      { key: 'b', paId: 2, ghiNhanh: true, studentId: 2 }, { key: 'c', paId: 3, ghiNhanh: false, studentId: 3 }];
    assert(d.coOTickGhiNhanh(lo, new Set()), '2 HV ghi nhanh được mà không có ô tick');
    assert(!d.coOTickGhiNhanh(lo, new Set(['b'])), 'chỉ còn 1 HV ghi nhanh được mà vẫn có ô tick');
    assert(!d.coOTickGhiNhanh(lo, new Set(['a', 'a2', 'b'])), 'HV đều đã lưu mà vẫn có ô tick');
    assert(!d.coOTickGhiNhanh(lo.slice(0, 2), new Set()), 'một HV hai PA mà có ô tick');
    assert(d.ghiNhanhDuoc({ kind: 'self_study', soBuoi: null, lanCuoi: false }), 'Tự học không ghi nhanh được');
    assert(!d.ghiNhanhDuoc({ kind: 'self_study', soBuoi: null, lanCuoi: true }), 'kết quả cuối ghi nhanh được');
    assert(!d.ghiNhanhDuoc({ kind: 'bo_tro_mien_phi', soBuoi: 4, lanCuoi: false }), 'PA đếm buổi / Mini Test ghi nhanh được');
  });

  await checkAsync('GN-2 · thân gửi + lỗi một phần (hàm thuần): chung chép từng PA đúng kỳ; PA lỗi giữ lý do; PA không còn báo tại dòng', async () => {
    const pas = [11, 12, 13].map((id, i) => ({ id, kind: 'self_study', cycleNo: i + 1, performer: null, performerUserId: null, nhap: null }));
    const ds = [{ key: 'a', paId: 11 }, { key: 'b', paId: 12 }, { key: 'c', paId: 13 }, { key: 'z', paId: 99 }];
    const gui: { id: number; than: any }[] = [];
    /* Góp ý GV 03/12 B: MỘT lời gọi cả lô — máy chủ trả PA đã lưu + câu lỗi theo PA. */
    let goi = 0;
    const kq = await d.luuGhiNhanh(ds, pas, { outcome: 'partial', note: '  Cả nhóm có câu tổng quan  ', homNay: TODAY },
      async (items: { paId: number; than: any }[]) => { goi++; for (const x of items) if (x.paId !== 12) gui.push({ id: x.paId, than: x.than }); return { ok: items.filter((x) => x.paId !== 12).map((x) => x.paId), loi: { 12: 'lỗi mạng' } }; },
      'PA đổi', 'Không lưu được');
    assert(goi === 1, `số lời gọi: ${goi}`);
    assert(kq.ok.join() === 'a,c', `đã lưu: ${kq.ok}`);
    assert(kq.loi.b === 'lỗi mạng' && kq.loi.z === 'PA đổi' && !kq.loi.a, JSON.stringify(kq.loi));
    for (const g of gui) {
      assert(g.than.outcome === 'partial' && g.than.note === 'Cả nhóm có câu tổng quan' && g.than.decision === 'keep' && g.than.observedOn === TODAY, JSON.stringify(g.than));
      assert(g.than.ky === pas.find((p) => p.id === g.id)!.cycleNo, `kỳ sai PA ${g.id}: ${g.than.ky}`);
    }
  });

  /* Ba HV MB FT 101, mỗi em một Case Listening + PA Tự học đang chạy, tới kỳ hôm nay — như prCvM2b. */
  const NOW = new Date().toISOString();
  const mb = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
  const lop = (conn.prepare(`SELECT id FROM classes WHERE code = 'MB FT 101'`).get() as any).id as number;
  const taoPa = (i: number, topic = 'listening', lopHv = lop) => {
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?, ?, ?, ?, 'active', ?)`)
      .run(`PISA-GNL-${i}`, `Học viên Ghi nhanh lô ${i}`, `hoc vien ghi nhanh lo ${i}`, mb, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-07-27', ?)`).run(sid, lopHv, NOW);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, started_at, status, created_at) VALUES (?, 1, 'LT1', '2026-07-27', 'active', ?)`).run(sid, NOW);
    const c = cases.reportIssue(P.lrTeacher, { studentId: sid, topic, title: `Kỹ năng còn yếu (lô ${i})`, summary: 'HV bỏ sót số và tên riêng ở Section 2.',
      primaryCode: d.issuesForTopic(topic)[0].code, idempotencyKey: `gn-lo-${i}` }) as any;
    const r = cases.recordIntervention(P.lrTeacher, c.id, { kind: 'self_study', description: `Tự học Listening — nghe chép (lô ${i})`, performerSelf: true, status: 'started', startedDate: TODAY }) as any;
    const id = r.interventions.find((x: any) => x.kind === 'self_study').id as number;
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run(TODAY, id);
    return id;
  };
  const kqCua = (id: number) => conn.prepare('SELECT outcome, note FROM case_followups WHERE intervention_id = ? ORDER BY id').all(id) as any[];

  await checkAsync('GN-3 · chạy thật (POST ket-qua-lo): 3 PA cùng một Tiến triển + nhận xét chung; PA giả lỗi không ghi, thử lại chỉ PA đó; sửa riêng một HV sau đó', async () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      const ids = [taoPa(1), taoPa(2), taoPa(3)];
      const pas = lkq.luoiKetQua(P.lrTeacher, ids).ds;   // CÙNG đường đọc của web (`GET /interventions/luoi-ket-qua`)
      assert(pas.length === 3, `đọc PA: ${pas.length}`);
      const ds = ids.map((id, i) => ({ key: `k${i}`, paId: id, ghiNhanh: true }));
      const o = { outcome: 'partial', note: 'Cả nhóm nghe số tốt hơn, còn sót tên riêng', homNay: TODAY };
      let hong = ids[1];
      /* Lô thật qua `ghiKetQuaLo` (POST /interventions/ket-qua-lo); PA "hỏng" gửi thân sai (Tiến triển lạ) → máy chủ cuộn lại riêng PA đó. */
      const gui = async (items: any[]) => lkq.ghiKetQuaLo(P.lrTeacher, { ds: items.map((x) => (x.paId === hong ? { ...x, than: { ...x.than, outcome: 'khong_co' } } : x)) });
      const lan1 = await d.luuGhiNhanh(ds, pas, o, gui, 'PA đổi', 'Không lưu được');
      assert(lan1.ok.length === 2 && !!lan1.loi.k1, JSON.stringify(lan1));
      assert(kqCua(ids[0])[0]?.note === o.note && kqCua(ids[2])[0]?.outcome === 'partial' && !kqCua(ids[1]).length, 'PA lưu / PA lỗi sai');
      hong = -1;
      const lan2 = await d.luuGhiNhanh(ds.filter((x) => lan1.loi[x.key]), pas, o, gui, 'PA đổi', 'Không lưu được');
      assert(lan2.ok.join() === 'k1' && !Object.keys(lan2.loi).length && kqCua(ids[1])[0]?.note === o.note, JSON.stringify(lan2));
      /* Sửa riêng một HV sau đó: kết quả lần ghi của PA đó đổi, hai PA kia giữ chữ chung. */
      const f = conn.prepare('SELECT id FROM case_followups WHERE intervention_id = ? ORDER BY id DESC').get(ids[0]) as any;
      cases.suaKetQua(P.lrTeacher, f.id, { decision: 'keep', outcome: 'improved', note: 'Em này đã nghe đủ số và tên riêng', observedOn: TODAY });
      assert(kqCua(ids[0]).at(-1)?.outcome === 'improved' && kqCua(ids[0]).at(-1)?.note === 'Em này đã nghe đủ số và tên riêng', `sửa riêng chưa đổi: ${JSON.stringify(kqCua(ids[0]))}`);
      assert(kqCua(ids[1])[0]?.note === o.note && kqCua(ids[2])[0]?.note === o.note && kqCua(ids[2])[0]?.outcome === 'partial', 'sửa riêng đổi cả PA khác');
    } finally { conn.exec('ROLLBACK'); }
  });

  check('GN-5 · N259 (hàm thuần): ô tick theo TỪNG PA, chỉ gộp cùng lớp + cùng kỹ năng; PA khác nhóm có lý do', () => {
    const L = (key: string, sv: number, kn = 'L', lp = 1) => ({ key, paId: sv * 10 + kn.length, ghiNhanh: true, studentId: sv, classId: lp, kyNang: [kn] });
    const lo = [L('a', 1), L('aR', 1, 'R'), L('b', 2), L('cR', 3, 'R', 2)];
    const tk = (k: string) => d.oTickGhiNhanh(lo.find((x) => x.key === k), lo, new Set());
    assert(tk('a') && tk('b'), 'L cùng lớp 2 HV phải tick được');
    assert(!tk('aR') && !tk('cR'), 'R chỉ một HV mỗi lớp mà tick được');
    assert(d.coOTickGhiNhanh(lo, new Set()) && !d.coOTickGhiNhanh(lo, new Set(['b'])), 'cột ô tick theo nhóm sai');
    assert(!d.coOTickGhiNhanh([L('a', 1), L('b', 2, 'L', 2)], new Set()), 'hai HV khác lớp mà có ô tick');
    assert(d.lechNhomGhiNhanh(L('x', 9, 'L', 2), L('a', 1)) === 'khác lớp' && d.lechNhomGhiNhanh(L('x', 9, 'R'), L('a', 1)) === 'khác kỹ năng'
      && d.lechNhomGhiNhanh(L('x', 9), L('a', 1)) === null && d.lechNhomGhiNhanh(L('x', 9), null) === null, 'lý do khác nhóm sai');
  });

  await checkAsync('GN-6 · N259 chạy thật: máy chủ từ chối lô khác kỹ năng / khác lớp (không ghi PA nào); cùng nhóm vẫn ghi', async () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      const lop2 = (conn.prepare(`SELECT id FROM classes WHERE branch_id = ? AND id <> ? ORDER BY id LIMIT 1`).get(mb, lop) as any).id as number;
      const [l1, l2, r1, k1] = [taoPa(61), taoPa(62), taoPa(63, 'reading'), taoPa(64, 'listening', lop2)];
      const pas = lkq.luoiKetQua(P.lrTeacher, [l1, l2, r1, k1]).ds;
      const o = { outcome: 'partial', note: 'Cả nhóm nghe số tốt hơn', homNay: TODAY };
      const gui = (ids: number[]) => lkq.ghiKetQuaLo(P.lrTeacher, { ds: ids.map((paId) => ({ paId, than: d.thanGhiNhanh(pas.find((x: any) => x.id === paId), o) })) });
      for (const [ids, ten] of [[[l1, r1], 'khác kỹ năng'], [[l1, k1], 'khác lớp']] as const) {
        let loi = '';
        try { await gui([...ids]); } catch (e: any) { loi = e.message; }
        assert(/cùng lớp và cùng kỹ năng/.test(loi), `${ten}: máy chủ không chặn (${loi})`);
        assert(ids.every((id) => !kqCua(id).length), `${ten}: bị chặn mà vẫn ghi`);
      }
      const kq = await gui([l1, l2]);
      assert(kqCua(l1).length === 1 && kqCua(l2).length === 1, `cùng lớp + kỹ năng mà không ghi: ${JSON.stringify(kq)}`);
    } finally { conn.exec('ROLLBACK'); }
  });

  check('GN-7 · N259 ② web: PA đã ghi kỳ này mở theo việc Kết quả PA → khối gọn ✓ (không form rỗng); khung lô báo PA vừa ghi', () => {
    const cp = readFileSync(join(process.cwd(), 'web/src/modules/cases/CasePanel.tsx'), 'utf8');
    const lo = readFileSync(join(process.cwd(), 'web/src/modules/congViec/CaseLo.tsx'), 'utf8');
    assert(/if \(!dichMo \|\| !vw\.canEdit \|\| dichGhiXong\) return null;/.test(cp) && /data-pa-da-ghi/.test(cp), 'CasePanel chưa gập PA đã ghi');
    assert(/emXong && viecCua\(em\.group\) === 'ghi-ket-qua' \? 'da-ghi-ket-qua'/.test(lo), 'CaseLo chưa báo PA vừa ghi');
  });

  check('GN-8 · PR-45 (chủ SP 16/12): HV 2 PA cùng Case (cùng kỹ năng) → MỘT mục (một tab / một dòng / một ô tick); web gom theo Case, không theo việc PA', () => {
    const V = (key: string, sv: number, cs: number) => ({ key, studentId: sv, caseId: cs });
    const g = d.gomTheoCase([V('a1', 1, 10), V('a2', 1, 11), V('a3', 1, 10), V('b1', 2, 20), V('a4', 1, 11)]);
    assert(g.length === 3, `số mục sai: ${g.length}`);
    assert(g[0].map((x: any) => x.key).join() === 'a1,a3' && g[1].map((x: any) => x.key).join() === 'a2,a4', 'gom sai Case / sai thứ tự (PA tới trước phải đứng đầu)');
    assert(d.khoaCaseLo(V('x', 1, 10)) !== d.khoaCaseLo(V('y', 2, 10)) && d.khoaCaseLo({ key: 'k', studentId: 1, caseId: null }) === '1|k', 'khoá HV + Case sai');
    assert(d.gomTheoCase([{ key: 's', studentId: 1, caseId: 4, kn: 'Speaking' }, { key: 'r', studentId: 1, caseId: 1, kyNang: ['R'] }, { key: 'w', studentId: 1, caseId: 3, kn: 'Writing Task 1' }, { key: 'l', studentId: 1, caseId: 2, kyNang: ['L'] }]).map((g: any) => g[0].key).join('') === 'lrws', 'tab / dòng kỹ năng chưa theo L → R → W → S');
    const lo = readFileSync(join(process.cwd(), 'web/src/modules/congViec/CaseLo.tsx'), 'utf8');
    assert(/const nhomHv = \(sid: number \| null\) => gomTheoCase\(cuaHv\(sid\)\)/.test(lo) && /cacCase = em \? nhomHv\(em\.studentId\)/.test(lo), 'tab kỹ năng chưa gom theo Case');
    assert(/tick\.has\(khoaCaseLo\(x\)\) && tickGhiNhanhDuoc\(x, xong\)/.test(lo), 'ô tick chưa theo HV + kỹ năng');
    assert(/<NganCase key=\{kEm\}/.test(lo), 'thân Case dựng lại khi đổi PA trong cùng Case');
    assert(/const baoXong = \(them: string\[\]\) => \{ if \(ds\.every\(/.test(lo) && !/\n\s*onDaLam\(\);\r?\n\s*\};/.test(lo), 'lưu một PA / vài HV không được báo cả nhóm đã làm (✓ dòng nhóm)');
  });

  check('GN-4 · web còn nối đúng: CaseLo dùng tickGhiNhanhDuoc + coOTickGhiNhanh + luuGhiNhanh (không tự viết lại vòng lưu)', () => {
    const s = readFileSync(join(process.cwd(), 'web/src/modules/congViec/CaseLo.tsx'), 'utf8');
    assert(/tickGhiNhanhDuoc\(x, xong\)/.test(s) && /await luuGhiNhanh\(ds, pas,/.test(s), 'CaseLo chưa dùng hàm Ghi nhanh chung');
    assert(/coOTickGhiNhanh\(ds, xong\)/.test(s) && !/disabled=\{!tk\.length\}/.test(s), 'N236: ô tick HV phải ẩn (không ô xám) khi gộp không làm được');
  });
}
