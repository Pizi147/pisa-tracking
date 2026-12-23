/**
 * PHÉP KIỂM ĐỢT 18c (N384, N386, N388) — web vi phạm: hộp hỏi khi HV có lần xử lý còn dở, trần 8 mục ở mọi chỗ chọn; hai chỗ còn tuần gốc của Đợt 18a.
 * Luật 5–16 ở `docs/superpowers/specs/2026-12-23-tuan-that-vi-pham-8/ke-hoach.md`; phần máy chủ của vi phạm ở `prDot18b.tests.ts`.
 */
import fs from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot18cTests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  console.log('\nĐợt 18c · hộp hỏi khi lần xử lý còn dở · trần 8 mục trên web · tuần thi thật ở tab Đã xong, phiếu lớp thường');
  const { choCon, tranChon, tichSan } = await import('../../../web/src/modules/yThuc/chonLan.ts') as any;
  const doc = (f: string) => fs.readFileSync(`web/src/modules/${f}`, 'utf8').replace(/\r\n/g, '\n');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`);
  /** n mục, id 1..n, id lớn = xảy ra sau; xếp mới → cũ như trên màn. */
  const muc = (n: number) => Array.from({ length: n }, (_, i) => ({ id: n - i, occurredOn: `2026-12-${String(n - i).padStart(2, '0')}` }));

  check('18c-1 · chỗ còn của lần = 8 − số mục; lần cũ quá 8 → 0; hộp: lần đủ 8 thì chọn tới 8 cho lần mới', () => {
    bang([0, 3, 7, 8, 11].map(choCon), [8, 5, 1, 0, 0], 'choCon');
    bang([3, 6, 8, 11].map(tranChon), [5, 2, 8, 8], 'tranChon');
  });
  check('18c-2 · tích sẵn: mục vừa bấm trước, rồi mục cũ nhất, tới khi đủ chỗ', () => {
    bang(tichSan(muc(4), [], 2), [1, 2], 'cũ nhất trước');
    bang(tichSan(muc(4), [4], 2), [4, 1], 'mục vừa bấm trước');
    bang(tichSan(muc(12), [12, 11], 8), [11, 12, 1, 2, 3, 4, 5, 6], 'tối đa 8');
    bang(tichSan(muc(10), muc(10).map((x) => x.id), 8), [1, 2, 3, 4, 5, 6, 7, 8], 'bấm quá 8 → giữ mục cũ nhất');
    bang(tichSan(muc(3), [99], 8), [1, 2, 3], 'mục vừa bấm không còn trong hàng chờ → bỏ');
    bang(tichSan([{ id: 7, occurredOn: '2026-12-01' }, { id: 5, occurredOn: '2026-12-01' }], [], 1), [5], 'cùng ngày → ghi trước đứng trước');
  });

  check('18c-3 · panel Xử lý vi phạm: không tự mở lần đang đi; hộp hỏi theo `lanDo`; `taoMoi` đi ở cả ba đường', () => {
    const s = doc('yThuc/XacNhanXuLyPanel.tsx');
    assert(!/d\.lanDangDi && !daLuu/.test(s), 'còn nhánh tự mở lần đang đi');
    assert(/<HopLanDangDo/.test(s) && /d\.lanDo/.test(s), 'chưa có hộp hỏi theo lanDo');
    for (const duong of ['/y-thuc/xu-ly`, {', '/y-thuc/de-xuat`, {', '/gui`, {']) {
      const i = s.indexOf(duong);
      assert(i > 0 && /taoMoi/.test(s.slice(i, i + 420)), `${duong} không gửi taoMoi`);
    }
  });
  check('18c-3b · hộp hỏi in thẳng mã tuần máy chủ gửi (`lanDo.tuan` đã là "W3 DEC"); ngày không gãy dòng', () => {
    const s = doc('yThuc/HopLanDangDo.tsx');
    assert(!/tuanLich\(lan\.tuan/.test(s) && /\{lan\.tuan\}/.test(s), 'tính lại mã tuần → ra "—"');
    assert(/<time className=\{`[^`]*whitespace-nowrap/.test(s), 'ngày gãy dòng');
  });
  check('18c-4 · "Lưu và xử lý" mang `vaoLan` tới panel ở cả năm nơi mở', () => {
    for (const f of ['classes/thaoTacDongHocVien.tsx', 'congViec/NutTask.tsx', 'yThuc/panelYThuc.tsx']) {
      const s = doc(f);
      for (const x of s.match(/onXuLy=\{\([^\n]*/g) ?? []) assert(/vaoLan/.test(x), `${f}: onXuLy bỏ vaoLan`);
      for (const x of s.match(/<XacNhanXuLyPanel[^>]*tickThem[^>]*/g) ?? ['']) assert(/vaoLan=/.test(x), `${f}: panel không nhận vaoLan`);
    }
    /* Hai nơi này mở như việc, không có form ghi → không có lần vừa vào. */
    for (const f of ['congViec/PanelViec.tsx', 'students/DanhSachHvLop.tsx']) assert(!/RecordViolationPanel/.test(doc(f)), `${f}: có form ghi, phải truyền vaoLan`);
  });
  check('18c-5 · Hoàn tác "Bỏ khỏi lần" gửi `hoanTac` — lần cũ quá 8 vẫn trả đủ (luật 14)', () => {
    assert(/datVp\(\{ them: \[v\.id\], hoanTac: true \}\)/.test(doc('yThuc/XuLyDaXong.tsx')), 'thiếu cờ hoanTac');
  });
  check('18c-6 · phiếu lớp thường không in tuần gốc, vẫn ghi "vắng" (N204 sửa bởi N383)', () => {
    const s = doc('fasttrack/LuotThuongPage.tsx');
    assert(!/Lịch gốc|tuanLich\(s\.movedFromStart/.test(s), 'còn in tuần gốc');
    assert(/t\('vắng'\)/.test(s), 'mất chữ "vắng"');
  });

  // ---------------------------------------------------------------- Tab Đã xong: tuần thi của đúng kỹ năng
  const { viecXongCn } = await import('../phanTich/viecDaXong.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { ensurePeriod } = await import('../platform/week.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  check('18c-7 · Case của lượt có hai tuần thi: tab Đã xong và lúc còn mở in cùng một tuần', () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      const W2 = '2026-11-02', W4 = '2026-11-16', lop = classId('MB FT 101');
      const p2 = ensurePeriod(W2).id as number, p4 = ensurePeriod(W4).id as number;
      const mau = conn.prepare(`SELECT sc.* FROM sos_cases sc JOIN assessment_attempts a ON a.id = sc.attempt_id AND a.kind = 'mock' AND a.class_id = ? AND a.status != 'cancelled'
          JOIN students s ON s.id = sc.student_id AND s.status = 'active' AND s.archived_at IS NULL
         WHERE sc.tam = 0 AND sc.kck = 0 ORDER BY sc.id LIMIT 1`).get(lop) as any;
      assert(mau, 'seed không có Case của lượt MT');
      const chen = (b: string, cot: Record<string, unknown>) => Number(conn.prepare(`INSERT INTO ${b} (${Object.keys(cot).join(', ')}) VALUES (${Object.keys(cot).map(() => '?').join(', ')})`).run(...Object.values(cot) as any[]).lastInsertRowid);
      for (const [k, p] of [['writing', p2], ['speaking', p4]] as const) {
        conn.prepare('DELETE FROM attempt_skills WHERE attempt_id = ? AND skill = ?').run(mau.attempt_id, k);
        chen('attempt_skills', { attempt_id: mau.attempt_id, skill: k, required: 1, sit_status: 'scheduled', planned_period_id: p, created_at: '2026-11-01T00:00:00.000Z', updated_at: '2026-11-01T00:00:00.000Z' });
      }
      conn.prepare('UPDATE assessment_attempts SET planned_period_id = ?, tuan_goc_id = ? WHERE id = ?').run(p4, p2, mau.attempt_id);
      const { id: _, ...cot } = mau;
      const cn = (conn.prepare('SELECT branch_id AS b FROM classes WHERE id = ?').get(lop) as any).b as number;
      for (const [topic, tuan] of [['writing1', W2], ['writing2', W2], ['speaking', W4]] as const) {
        const id = chen('sos_cases', { ...cot, topic, status: 'open', disposition: null, dedup_key: null, sos_level: 2, detected_at: '2026-11-18', han_xac_nhan: '2026-11-20', mo_ta_luc: null, owner_user_id: P.lrTeacher.userId });
        chen('case_interventions', { case_id: id, kind: 'self_study', status: 'planned', preset: 1, description: 'PA quy chế', created_at: '2026-11-18T00:00:00.000Z' });
        xoaNho();
        const mo = (myWork(P.mbManager, { nguoi: 'tat-ca' }) as any).items.find((x: any) => x.caseId === id);
        assert(mo?.tuanThi === tuan, `${topic} lúc còn mở: ${mo?.tuanThi}, cần ${tuan}`);
        conn.prepare("UPDATE sos_cases SET mo_ta_luc = '2026-11-19' WHERE id = ?").run(id);
        chen('case_issues', { case_id: id, role: 'primary', taxonomy_code: 'khac', created_at: '2026-11-19T00:00:00.000Z' });
        xoaNho();
        const xong = viecXongCn({ cns: [cn], khung: 'ft', tu: '2026-11-01', cuoi: '2026-12-31', homNay: '2026-12-31' }).get(cn)!.find((x: any) => x.caseId === id && x.tuanThi !== undefined) as any;
        assert(xong?.tuanThi === tuan, `${topic} ở tab Đã xong: ${xong?.tuanThi}, cần ${tuan}`);
      }
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });
}
