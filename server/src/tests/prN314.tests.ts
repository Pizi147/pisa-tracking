/**
 * PHÉP KIỂM N314 (chủ SP 21/12): kỹ năng BỊ HUỶ nói rõ là huỷ; "–" chỉ cho chưa có điểm.
 *   N314-1 — chữ dùng chung `chuBiHuy` (gộp theo lý do) + `nhanDocTheSos` nối "bị huỷ …".
 *   N314-2 — mô tả SOS lập sẵn có dòng "Bị huỷ n kỹ năng"; kỹ năng chưa có điểm không bị ghi là huỷ; lượt chưa chốt không ghi "Điểm đã chốt".
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrN314Tests(t: YThucTestKit) {
  const { check, assert, conn } = t as any;
  console.log('\nN314 · kỹ năng bị huỷ nói rõ là huỷ');
  const d: any = await import('../../../shared/domain/index.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');

  check('N314-1 · chuBiHuy gộp theo lý do; nhanDocTheSos nêu kỹ năng huỷ', () => {
    const huy = [{ kn: 'L', ma: 2 }, { kn: 'R', ma: 1 }, { kn: 'W', ma: 1 }];
    assert(d.chuBiHuy(huy) === 'L (huỷ tay) · R, W (vắng 2 lần)', d.chuBiHuy(huy));
    assert(d.chuBiHuy([{ kn: 'S', ma: 3 }]) === 'S (quá hạn chấm)', 'quá hạn');
    assert(d.chuBiHuy([{ kn: 'S', ma: 0 }]) === 'S (Head từ chối dời)', 'mã cũ');
    const the = { luot: 'MT5', ovr: null, moc: 6.5, truot: ['S'], tam: false, huy };
    assert(d.nhanDocTheSos(the).includes('bị huỷ L (huỷ tay) · R, W (vắng 2 lần)'), d.nhanDocTheSos(the));
    assert(!d.nhanDocTheSos({ ...the, huy: undefined }).includes('huỷ'), 'không huỷ thì không chữ');
  });

  check('N314-2 · mô tả SOS, nội dung báo PH và thẻ cùng nói kỹ năng huỷ; chưa có điểm thì không', () => {
    /* Lượt SOS có việc con, đủ 4 kỹ năng, đã chốt. */
    const id = (conn.prepare(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
        WHERE x.status != 'removed' AND a.status != 'cancelled' AND a.kind = 'mock'
          AND (SELECT COUNT(*) FROM attempt_skills s WHERE s.attempt_id = a.id AND s.required = 1) = 4 LIMIT 1`).get() as any).id as number;
    conn.exec('SAVEPOINT n314');
    try {
      for (const [k, ma] of [['listening', 2], ['reading', 1]] as const) {
        conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = ?').run(id, k);
        conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = ? WHERE attempt_id = ? AND skill = ?`).run(ma, id, k);
      }
      xoaNho();
      const s = ph.moTaSosTuDong([id]).get(id) as string;
      assert(/^- \*\*Bị huỷ 2 kỹ năng:\*\* L \(huỷ tay\) · R \(vắng 2 lần\)/m.test(s), s);
      /* Đổi R thành chưa có điểm: không còn trong câu huỷ. */
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'scheduled', huy_vang = 0 WHERE attempt_id = ? AND skill = 'reading'`).run(id);
      xoaNho();
      const s2 = ph.moTaSosTuDong([id]).get(id) as string;
      assert(/^- \*\*Bị huỷ 1 kỹ năng:\*\* L \(huỷ tay\)$/m.test(s2) && !s2.includes('Điểm đã chốt'), s2);
    } finally { conn.exec('ROLLBACK TO n314; RELEASE n314'); xoaNho(); }
  });
}
