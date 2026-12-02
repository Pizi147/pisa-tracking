/**
 * PHÉP KIỂM TUTOR-LO (góp ý GV 03/12 mục B — `docs/superpowers/specs/2026-12-03-gop-y-gv-design.md`): Kết quả PA Tutor theo lô.
 *  · Công việc: việc "Ghi kết quả PA" của PA Tutor (không phải kết quả cuối, nháp gọn một dòng) tick được ở lô (`ghiNhanh`); nháp nhiều dòng Tutor → không.
 *  · Thân lô PA Tutor: chung Số buổi đã học (a), Nội dung (≥ 8) — MỘT dòng Tutor tên trống, số buổi = a; Tiến triển + Nhận xét chung; "b" điền sẵn.
 *    HV có nháp số buổi khác → "ghi riêng", không gửi.
 *  · Máy chủ `POST /interventions/ket-qua-lo`: MỘT lời gọi lưu cả lô (mỗi PA một savepoint — PA lỗi giữ lý do, PA khác vẫn lưu); ràng buộc Tutor giữ.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrTutorLoTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  const cases: any = await import('../cases/cases.ts');
  const lkq: any = await import('../cases/luoiKetQua.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const { xoaNho, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
  console.log('\nTUTOR-LO · Kết quả PA Tutor theo lô');

  check('TL-1 · hàm thuần: PA Tutor tick lô được (không lần cuối, nháp gọn); thân Tutor = a + một dòng tên trống + b điền sẵn; nháp số khác → ghi riêng', () => {
    assert(d.loTutorDuoc({ kind: 'tutor', lanCuoi: false }, null), 'PA Tutor không nháp phải tick được');
    assert(!d.loTutorDuoc({ kind: 'tutor', lanCuoi: true }, null), 'kết quả cuối Tutor không lô');
    assert(!d.loTutorDuoc({ kind: 'tutor', lanCuoi: false }, [{ tutor: 'A', nhanXet: 'x', soBuoi: 1 }, { tutor: 'B', nhanXet: 'y', soBuoi: 1 }]), 'nháp hai dòng Tutor không lô');
    assert(!d.loTutorDuoc({ kind: 'self_study', lanCuoi: false }, null), 'không phải Tutor');
    const pa = { id: 1, kind: 'tutor', cycleNo: 2, performer: null, performerUserId: null, nhap: null, buoiKy: 4 };
    const than = d.thanGhiNhanh(pa, { outcome: 'partial', note: 'Tiến bộ phần Task 1', homNay: TODAY, soBuoi: '3', noiDung: '  Luyện Task 1 biểu đồ cột  ' });
    assert(than.soBuoi === 3 && than.buoiDuKien === 4 && than.buoi.length === 1 && than.buoi[0].tutor === '' && than.buoi[0].soBuoi === 3
      && than.buoi[0].nhanXet === 'Luyện Task 1 biểu đồ cột' && than.ky === 2 && than.decision === 'keep' && than.tuLuoi === true, JSON.stringify(than));
    assert(d.kiemBuoiTutor(than.soBuoi, than.buoi) === null, 'thân Tutor phải qua ràng buộc dòng Tutor');
    const khong = d.thanGhiNhanh(pa, { outcome: 'partial', note: 'Em nghỉ cả kỳ', homNay: TODAY, soBuoi: '0', noiDung: '' });
    assert(khong.soBuoi === 0 && khong.buoi.length === 0, `a = 0 không dòng: ${JSON.stringify(khong)}`);
    assert(d.loiGhiRieng({ ...pa, nhap: { soBuoi: 2, buoi: [] } }, '3'), 'nháp số buổi khác phải "ghi riêng"');
    assert(!d.loiGhiRieng({ ...pa, nhap: { soBuoi: 3, buoi: [] } }, '3') && !d.loiGhiRieng(pa, '3'), 'nháp cùng số / không nháp: ghi được');
  });

  /* Ba HV MB FT 101, mỗi em một Case Writing + PA Tutor đang chạy, tới kỳ hôm nay. */
  const NOW = new Date().toISOString();
  const mb = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
  const lop = (conn.prepare(`SELECT id FROM classes WHERE code = 'MB FT 101'`).get() as any).id as number;
  let so = 0;
  const taoPa = (kind = 'tutor') => {
    const i = ++so;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?, ?, ?, ?, 'active', ?)`)
      .run(`PISA-TLO-${i}`, `Học viên Tutor lô ${i}`, `hoc vien tutor lo ${i}`, mb, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-07-27', ?)`).run(sid, lop, NOW);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, started_at, status, created_at) VALUES (?, 1, 'LT1', '2026-07-27', 'active', ?)`).run(sid, NOW);
    const c = cases.reportIssue(P.lrTeacher, { studentId: sid, topic: 'listening', title: `Nghe chi tiết còn yếu (Tutor lô ${i})`, summary: 'HV bỏ sót số và tên riêng ở Section 2.',
      primaryCode: d.issuesForTopic('listening')[0].code, idempotencyKey: `tlo-${i}` }) as any;
    const r = cases.recordIntervention(P.lrTeacher, c.id, kind === 'tutor'
      ? { kind: 'tutor', description: `Tutor Listening 2 buổi / tuần (lô ${i})`, performerName: 'Tutor ngoài', status: 'started', startedDate: TODAY }
      : { kind, description: `Tự học Listening — nghe chép (lô ${i})`, performerSelf: true, status: 'started', startedDate: TODAY }) as any;
    const id = r.interventions.find((x: any) => x.kind === kind).id as number;
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run(TODAY, id);
    return id;
  };
  const kqCua = (id: number) => conn.prepare('SELECT id, outcome, note, so_buoi, buoi_du_kien FROM case_followups WHERE intervention_id = ? ORDER BY id').all(id) as any[];
  const buoiCua = (fid: number) => conn.prepare('SELECT tutor_ten, tutor_id, so_buoi, nhan_xet FROM case_followup_buoi WHERE followup_id = ? ORDER BY buoi_so').all(fid) as any[];
  const O = { outcome: 'partial', note: 'Cả nhóm nghe số tốt hơn, còn sót tên riêng', homNay: TODAY, soBuoi: '2', noiDung: 'Luyện Section 2 nghe số, tên riêng' };

  check('TL-2 · Công việc: việc Ghi kết quả PA Tutor tick lô được (`ghiNhanh`); nháp hai dòng Tutor → không', () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      const [a, b] = [taoPa(), taoPa()];
      conn.prepare('UPDATE case_interventions SET nhap_ket_qua = ? WHERE id = ?').run(JSON.stringify({ outcome: '', note: '', luc: NOW, boi: 'x', soBuoi: 2,
        buoi: [{ tutor: 'A', nhanXet: 'Nội dung một', soBuoi: 1 }, { tutor: 'B', nhanXet: 'Nội dung hai', soBuoi: 1 }] }), b);
      xoaNho();
      const viec = (mywork.myWork(P.lrTeacher).items as any[]).flatMap((x) => [x, ...(x.con ?? [])]).filter((x) => x.paId === a || x.paId === b);
      assert(viec.find((x) => x.paId === a)?.ghiNhanh === true, `PA Tutor không nháp: ${JSON.stringify(viec.map((x) => [x.paId, x.ghiNhanh]))}`);
      assert(viec.find((x) => x.paId === b)?.ghiNhanh === false, 'PA Tutor nháp hai dòng phải không tick được');
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });

  await checkAsync('TL-3 · chạy thật: MỘT lời gọi lưu lô 2 Tutor + 1 Tự học — Tutor có a + một dòng tên trống; PA lỗi giữ lý do, PA khác vẫn lưu; ≤ trần câu', async () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      const ids = [taoPa(), taoPa(), taoPa('self_study')];
      xoaNho();
      const pas = lkq.luoiKetQua(P.lrTeacher, ids).ds;
      const ds = ids.map((id, i) => ({ key: `k${i}`, paId: id, ghiNhanh: true }));
      let goi = 0;
      /* Gửi lô như web: một lời gọi; PA thứ hai giả lỗi (Nội dung trống ở thân) → savepoint cuộn lại riêng PA đó. */
      const s0 = soCauSql();
      const kq = await d.luuGhiNhanh(ds, pas, O, async (items: any[]) => {
        goi++;
        return lkq.ghiKetQuaLo(P.lrTeacher, { ds: items.map((x) => (x.paId === ids[1] ? { ...x, than: { ...x.than, buoi: [{ tutor: '', soBuoi: 2, nhanXet: '' }] } } : x)) });
      }, 'PA đổi', 'Không lưu được');
      const cau = soCauSql() - s0;
      console.log(`    TL-3 đo: lô 3 PA (2 Tutor + 1 Tự học) ${cau} câu, MỘT lời gọi`);
      assert(goi === 1, `số lời gọi ${goi}`);
      assert(kq.ok.join() === 'k0,k2' && /Nội dung/.test(kq.loi.k1 ?? ''), JSON.stringify(kq));
      const f0 = kqCua(ids[0]);
      assert(f0.length === 1 && f0[0].so_buoi === 2 && f0[0].note === O.note && f0[0].outcome === 'partial', JSON.stringify(f0));
      const b0 = buoiCua(f0[0].id);
      assert(b0.length === 1 && b0[0].so_buoi === 2 && !b0[0].tutor_id && !String(b0[0].tutor_ten ?? '').trim() && b0[0].nhan_xet === O.noiDung, JSON.stringify(b0));
      assert(!kqCua(ids[1]).length, 'PA lỗi không được ghi gì');
      assert(kqCua(ids[2])[0]?.note === O.note, 'Tự học trong cùng lô phải lưu');
      assert(cau <= TRAN_GHI_LO.ketQuaLo3Pa, `trần ${cau}/${TRAN_GHI_LO.ketQuaLo3Pa}`);
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });

  check('TL-4 · máy chủ chặn: lô rỗng / quá 40 PA / thân sai → 400 trước khi ghi', () => {
    const ma = (fn: () => unknown) => { try { fn(); return 0; } catch (e: any) { return e?.status ?? -1; } };
    assert(ma(() => lkq.ghiKetQuaLo(P.lrTeacher, { ds: [] })) === 400, 'lô rỗng');
    assert(ma(() => lkq.ghiKetQuaLo(P.lrTeacher, { ds: Array.from({ length: 41 }, (_, i) => ({ paId: i + 1, than: {} })) })) === 400, 'quá 40');
    assert(ma(() => lkq.ghiKetQuaLo(P.lrTeacher, { ds: [{ paId: 'x', than: {} }] })) === 400, 'paId sai');
  });

  check('TL-5 · web: CaseLo — lô có PA Tutor hiện "Số buổi đã học" + "Nội dung"; gửi MỘT lời gọi `/interventions/ket-qua-lo`; HV không tick được có câu "ghi riêng"; chú thích paDongBo sửa', () => {
    const s = readFileSync(join(process.cwd(), 'web/src/modules/congViec/CaseLo.tsx'), 'utf8');
    assert(/Số buổi đã học/.test(s) && /'\/interventions\/ket-qua-lo'/.test(s) && /t\('ghi riêng'\)/.test(s), 'CaseLo chưa có phần Tutor / lời gọi lô');
    const pd = readFileSync(join(process.cwd(), 'shared/domain/paDongBo.ts'), 'utf8');
    assert(!/Bắt buộc: tutor/.test(pd), 'chú thích "Bắt buộc: tutor" sai (tên Tutor tuỳ chọn từ CRM 29/11)');
  });
}
